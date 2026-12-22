// Shared rule helpers: keyword parsing, rune payment, combat damage assignment.
const kwCache = new Map();

function timing(t, k) {
  const head = /^(?:\s*\[[^\]]+\](?:\s*—)?\s*(?::rb_\w+:)*)*/.exec(t.replace(/\([^)]*\)/g, ''))[0];
  return new RegExp(String.raw`\[${k}\](?!\s*\[(?:>|&gt;)\])`).test(head) || (k === 'Reaction' && /\[Quick-Draw\]/.test(head));
}
// Keywords that change combat/movement. Unknown text is ignored (vanilla body).
// "Other friendly units here have [Assault]", "Your Mechs have [Deflect] and [Ganking]", "Friendly units have [Deflect]"
const KW_AURA = /(^|[.!\])]\s*)(?:While I'm at a battlefield, )?(Your other units here|Other friendly units here|Other friendly units|Friendly units here|Friendly units|Your units here|Your token units|Units here|Your ([A-Z][\w']*?)s(?: each)?) have ((?:\[[^\]]+\]|,|\s|and)+)(?:\.|$)/gi;
const kwAuraCache = new Map();
function kwAuras(text) {
  const t = (text || '').replace(/\([^)]*\)/g, '');
  if (kwAuraCache.has(t)) return kwAuraCache.get(t);
  const out = [];
  let m; KW_AURA.lastIndex = 0;
  const re = new RegExp(KW_AURA.source, 'gi');
  while ((m = re.exec(t))) {
    const who = m[2].toLowerCase();
    out.push({ kw: kw(m[4]), notSelf: /other/.test(who), here: /here/.test(who), tag: m[3] && !/^(unit|token unit)$/i.test(m[3]) ? m[3] : null, token: /token/.test(who), any: who === 'units here', atBf: /^While I'm at a battlefield/i.test(m[0].replace(/^[.!\]\s]+/, '')) });
  }
  kwAuraCache.set(t, out);
  return out;
}
function kw(text) {
  const t = text || '';
  if (kwCache.has(t)) return kwCache.get(t);
  const u = t.replace(/\[(?:Empowered|Level \d+)\]\s*\[(?:>|&gt;)\][^.]*\.?/g, '') // unconditional part
    .replace(/(^|[.!\]]\s*)(?:While|If|When|As long as)\b[^.]*(?:\.|$)/gi, '$1')
    .replace(KW_AURA, '$1'); // keywords given to other units (kwAuras): not this card's own
  const n = re => { const m = re.exec(u); return m ? (m[1] ? +m[1] : 1) : 0; };
  const k = {
    assault: n(/\[Assault(?: (\d+))?\]/), shield: n(/\[Shield(?: (\d+))?\]/),
    tank: /\[Tank\]/.test(u), ganking: /\[Ganking\]|^\s*Ganking\b/.test(u) /* Laurent Bladekeeper: "Ganking" without brackets */, deploy: /^\s*\[Deploy\]/.test(t), accelerate: /\[Accelerate\]/.test(t),
    onPlayDraw: n(/When you play me, draw (\d+)/i),
    // Ambush / "can be played to a battlefield": may enter directly where you already have units
    ambush: /\[Ambush\]|can be played to a battlefield/i.test(t),
    // Rengar, Trophy Hunter: "I can be played to a battlefield where there are enemy units"
    toEnemyBf: /can be played to a battlefield where there are enemy units|play me to an occupied enemy battlefield/i.test(t),
    // Sai Scout, Sneaky Deckhand, Miss Fortune: "You may play me to an open battlefield."
    toOpenBf: /play me to an open battlefield/i.test(t),
    temporary: /\[Temporary\]/.test(t) && !/Give (?:a|it|that)[^.]*\[Temporary\]/i.test(t),
    hunt: n(/\[Hunt(?: (\d+))?\]/),
    deathDraw: n(/\[Deathknell\]\s*\[(?:>|&gt;)\]\s*Draw (\d+)\./),
    backline: /\[Backline\]/.test(u), disarm: n(/\[Disarm(?: (\d+))?\]/), deflect: n(/\[Deflect(?: (\d+))?\]/),
    weaponmaster: /\[Weaponmaster\]/.test(t),
    // the card's own keyword, in its leading keyword block: Ember Monk, Noxus Saboteur, Teemo... only mention [Hidden]
    hidden: /^\s*(?:\[[^\]]+\](?:\s*\d+)?\s*(?:\([^)]*\))?\s*)*\[Hidden\]|(^|\n)Hidden \(/.test(t), quickDraw: /^[^.]*\[Quick-Draw\]/.test(t) && !/has \[Quick-Draw\]/.test(t), equip: /\[Equip\]/.test(t),
    // timing permission of the card itself: a leading [Reaction] / [Action] keyword (not an "[Action][>]" ability)
    reaction: timing(t, 'Reaction'), action: timing(t, 'Action'),
  };
  kwCache.set(t, k);
  return k;
}

// Spell effects the AI understands. Anything else is not cast by the AI.
function spellFx(text) {
  const t = (text || '').replace(/\([^)]*\)/g, '');
  let m;
  if (/Kill all units/i.test(t)) return { kind: 'wipe' };
  if ((m = /Deal (\d+) to all enemy units at a battlefield/i.exec(t))) return { kind: 'dmgAll', n: +m[1] };
  if ((m = /Kill an? (?:enemy )?unit(?: at a battlefield)?(?: with (\d+) :rb_might: or less)?/i.exec(t))) return { kind: 'kill', max: m[1] ? +m[1] : 99, bfOnly: /at a battlefield/i.test(m[0]) };
  if ((m = /Deal (\d+) to an? (?:enemy )?unit( at a battlefield)?/i.exec(t))) return { kind: 'dmg', n: +m[1], bfOnly: !!m[2] };
  if ((m = /^\s*Draw (\d+)\.?\s*$/i.exec(t))) return { kind: 'draw', n: +m[1] };
  return null;
}

// Effects resolved automatically when a card is played, in text order.
// who: 'self' (the player who played it) or 'opp'. Choices (discard, targets, ...) become prompts.
// Units/gear: only the "When you play me/this, ..." part counts. Spells: the whole text.
// ctx: { legion: another card was played this turn, xp: controller's XP } for [Legion] / [Level N] text.
const fxCache = new Map();
const UNIT = String.raw`(a|an|any|an enemy|a friendly|another friendly|another) unit( at a battlefield| at a base| in a base| here)?(?: with (\d+) :rb_might: or less)?`;
const TARGETED = [
  ['dmg', new RegExp(String.raw`\bdeal (\d+) to ` + UNIT, 'gi'), 1],
  ['kill', new RegExp(String.raw`\bkill ()` + UNIT, 'gi'), 1],
  ['stun', new RegExp(String.raw`\bstun ()` + UNIT, 'gi'), 1],
  ['might', new RegExp(String.raw`\bgive ` + UNIT + String.raw` ([+-]\d+) :rb_might: this turn`, 'gi'), 4],
  ['ready', new RegExp(String.raw`\bready ()` + UNIT, 'gi'), 1],
  ['hand', new RegExp(String.raw`\breturn ()` + UNIT + String.raw` to (?:its|their) owners?'?s?'? hands?`, 'gi'), 1],
  ['recall', new RegExp(String.raw`\brecall ()` + UNIT, 'gi'), 1],
];
// Cards whose text the generic parser can't read: their effects, written by hand (same format as playFx).
// Target ops: dmg kill stun might ready hand recall deck attach | assault shield tank double (this turn)
//   mark + duel (two units deal their Might to each other) | blink (banish, then played again: to 'any' battlefield,
//   'same' location or 'base') | moveTo (a friendly unit to a battlefield, ready: also readies it) | dmgSplash.
// Target filters: side enemy|friendly|any, where any|bf|base|combat|attacking, max (Might), dom (domain), opt (may skip).
const T = (op, o = {}) => ({ kind: 'target', who: 'self', op, n: 0, side: 'any', where: 'any', max: null, ...o });
const CARD_FX = {
  'Sprite Queen': [{ who: 'self', kind: 'token', name: 'Sprite', n: 1, ready: true }],
  'Mordekaiser, Dominating': [{ who: 'self', kind: 'may', text: 'Défausser 1 carte pour détruire une unité ou un équipement ?', cond: 'hand', fx: [{ who: 'self', kind: 'discard', n: 1 }, T('kill', { unitOrGear: 99 })] }],
  "An Offer You Can't Refuse": [T('kill', { gear: true, ctrlGold: true })],
  'Card Sharp': [{ who: 'self', kind: 'token', name: 'Gold', n: 1, ex: true }, { who: 'opp', kind: 'may', text: 'Créer un jeton Gold épuisé ? (l’adversaire en crée un de plus)', ai: false, fx: [{ who: 'opp', kind: 'token', name: 'Gold', n: 1, ex: true }, { who: 'self', kind: 'token', name: 'Gold', n: 1, ex: true }] }],
  'Ivern, Nurturer': [{ who: 'self', kind: 'pick', from: 'top', n: 3, filter: { types: ['Unit'] }, then: 'hand', petBuff: true }],
  'Cataclysm': [{ who: 'opp', kind: 'silence' }, T('moveTo', { side: 'friendly', occ: true })],
  'Undying Loyalty': [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'], maxE: 2, maxP: 1, tags: ['Bird', 'Cat', 'Dog', 'Poro'] }, then: 'playFree', cond: 'paidExtra' }, { who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'], maxE: 2, maxP: 1 }, then: 'playFree', cond: 'notPaidExtra' }],
  'Dancing Grenade': [T('dmg', { n: 2, gren: true })],
  'Shimmering Swimmer': [T('dmg', { n: 2, cond: 'paidExtra' })],
  'Zaun Punk': [T('kill', { gear: true, cond: 'paidExtra' })],
  'Safety Inspector': [{ who: 'self', kind: 'sacrifice', cond: 'notPaidExtra' }, { who: 'opp', kind: 'sacrifice' }],
  'Ruthless Strike': [T('dmg', { n: 3, nPaid: 5, where: 'bf' })],
  "The Waters' Wage": [{ who: 'self', kind: 'token', name: 'Gold', n: 3, ready: true, cond: 'hiddenMyTurn' }, { who: 'self', kind: 'token', name: 'Gold', n: 1, ex: true, cond: 'notHiddenMyTurn' }],
  'Corrupted Dragon': [],
  'Facebreaker': [T('stun', { side: 'friendly', where: 'bf', setMark: true }), T('stun', { side: 'enemy', where: 'bf', atMark: true })],
  'Heroic Charge': [T('might', { n: 1, side: 'friendly', setMark: true }), T('stun', { side: 'enemy', where: 'bf', atMark: true })],
  'Get Excited!': [{ who: 'self', kind: 'discard', n: 1, then: 'store' }, T('dmg', { n: 'stored', where: 'bf' })],
  'Shakedown': [T('mark', { side: 'enemy' }), { who: 'opp', kind: 'may', ai: false, text: 'Laisser l’adversaire piocher 2 ? Sinon votre unité subit 6 dégâts.', fx: [{ who: 'self', kind: 'draw', n: 2 }], elseFx: [T('dmg', { n: 6, onMark: true, noDefl: true })] }],
  'Stacked Deck': [{ who: 'self', kind: 'pick', from: 'top', n: 3, any: true, must: true, then: 'hand' }],
  'Called Shot': [{ who: 'self', kind: 'pick', from: 'top', n: 2, any: true, must: true, then: 'hand' }],
  'Teemo, Strategist': [{ who: 'self', kind: 'teemoReveal', ifHidden: true }],
  'Fading Memories': [T('tempo', { unitOrGear: 99, unitAtBf: true })],
  'Last Stand': [T('double', { side: 'friendly', tmp: true })],
  'Janna, Savior': [{ who: 'self', kind: 'healHere' }, T('recall', { side: 'enemy', where: 'here', atBf: true })],
  'Square Up': [T('assault', { n: 4 }), { who: 'self', kind: 'may', text: 'Défausser 1 pour relancer Square Up (Repeat) ?', cond: 'hand', ai: false, fx: [{ who: 'self', kind: 'discard', n: 1 }, T('assault', { n: 4 })] }],
  'Deadly Flourish': [T('dmg', { n: 3, side: 'enemy', deathGold: true })],
  'Grim Resolve': [T('might', { n: 3, side: 'friendly', winXp: 2 })],
  'Abandon': [{ who: 'self', kind: 'counter', toHand: true }, { who: 'self', kind: 'predict', n: 1 }],
  'Perfect Execution': [T('ready', { assault: 3 })],
  'Gust Monk': [{ who: 'self', kind: 'pick', from: 'anyTrash', any: true, must: true, then: 'banish', cond: 'paidExtra' }, T('assault', { n: 2, cond: 'paidExtra' })],
  'Decree of Focus': [T('might', { n: 4, side: 'friendly', focus: 'Fury' })],
  'Twilight Step': [T('recall', { max: 3, anyLoc: true })],
  'Fanfare': [{ who: 'self', kind: 'fanfare', n: 3 }],
  'Scorched Earth': [T('dmg', { n: 1, where: 'bf' }), ...[1, 2, 3, 4].map(() => T('dmg', { n: 1, where: 'bf', sameLoc: true, noBonus: true }))],
  'Avalanche': [{ kind: 'aoeAll', n: 3, scope: 'base', side: 'all' }],
  'Deathgrip': [T('mark', { side: 'friendly' }), T('deathgrip', { side: 'friendly', distinct: true }), { kind: 'draw', n: 1 }], // the unit to kill, the one that gets its Might
  'Back to Back': [T('might', { n: 2, side: 'friendly', distinct: true }), T('might', { n: 2, side: 'friendly', distinct: true })],
  'Bellows Breath': [1, 2, 3].map(() => T('dmg', { n: 1, opt: true, distinct: true, sameLoc: true })),
  'Block': [T('shield', { n: 3, tank: true })],
  'Blood Rush': [T('assault', { n: 2 })],
  'Bonds of Strength': [T('might', { n: 1, side: 'friendly', distinct: true }), T('might', { n: 1, side: 'friendly', distinct: true })],
  'Brawl': [T('assault', { n: 'might' })],
  'Cannon Barrage': [{ kind: 'aoeAll', n: 2, scope: 'combat', side: 'enemy' }],
  'Challenge': [T('mark', { side: 'friendly' }), T('duel', { side: 'enemy' })],
  // "As you play this, you may pay [Body] as an additional cost": +2 to the friendly unit before they hit each other
  'Rampage': [T('mark', { side: 'friendly' }), T('duel', { side: 'enemy', markMightPaid: 2 })],
  'Marching Orders': [T('mark', { side: 'friendly' }), T('duel', { side: 'enemy', where: 'bf' })],
  'Clash of Giants': [T('mark'), T('duel')],
  'Charm': [T('recall', { side: 'enemy', anyLoc: true })],
  'Cleave': [T('assault', { n: 3 })],
  'Crescent Strike': [T('dmgSplash', { n: 4, splash: 1, side: 'enemy', where: 'bf' })],
  'Cull the Weak': [{ kind: 'sacrifice', n: 1, who: 'opp' }, { kind: 'sacrifice', n: 1, who: 'self' }],
  'Death from Below': [T('kill', { where: 'bf' }), { who: 'self', kind: 'dfbMark' }],
  'Decree of Rage': [T('dmg', { n: 4, side: 'enemy', dom: 'Calm' })],
  'Decree of Unity': [T('kill', { side: 'enemy', dom: 'Chaos' })],
  'Decree of Insight': [T('might', { n: -5, side: 'enemy', dom: 'Body' })],
  'Defy': [{ kind: 'counter', maxE: 4, maxP: 1 }],
  'Hush': [{ kind: 'counter', minP: 2 }],
  'Not So Fast': [{ kind: 'counter', mine: true }],
  'Riposte': [{ kind: 'counter', store: true }, T('might', { side: 'friendly', n: 'stored' })],
  'En Garde': [T('might', { n: 1, side: 'friendly', alone: 1 })],
  'Thwonk!': [T('stun', { where: 'attacking' })],
  'Fight or Flight': [T('recall', { where: 'bf' })],
  'Flash': [T('recall', { side: 'friendly', where: 'bf', opt: true, distinct: true }), T('recall', { side: 'friendly', where: 'bf', opt: true, distinct: true })],
  'Flurry of Blades': [{ kind: 'aoeAll', n: 1, scope: 'bf', side: 'all' }],
  'For Demacia!': [{ kind: 'bfBuff', shield: 2, mine: true }],
  'Siphon Power, Viktor': [{ kind: 'bfBuff', friendly: 1, enemy: -1, floor1: true }],
  'Moonfall': [{ kind: 'bfBuff', enemy: -2, mine: true, pull: true }], // + "you may move up to one enemy unit there" first
  "Keeper's Verdict": [T('deck', { side: 'enemy', where: 'bf', ownerTop: true })], // its owner picks the top or the bottom
  'Dominus': [T('double', { dominus: true })], // + "Pay 2 Power: Ready me." this turn (action 'dominus')
  'On the Hunt': [{ kind: 'readyAll' }],
  'Raucous Anthem': [{ kind: 'readyAll' }, { kind: 'allMight', n: 3 }],
  'Piercing Light': [T('dmg', { n: 2, where: 'bf', distinct: true }), T('dmg', { n: 2, opt: true, distinct: true })],
  'Portal Rescue': [T('blink', { side: 'friendly', to: 'base' })],
  'Thrill of the Hunt': [T('blink', { side: 'friendly', to: 'any' })],
  'Temporal Breach': [T('blink', { to: 'same' })],
  'Ride the Wind': [T('moveTo', { side: 'friendly', ready: true })],
  'Hunker Down': [T('ready', { side: 'friendly', noMove: true }), { kind: 'draw', n: 1 }], // "It can't move this turn."
  'Right of Conquest': [{ kind: 'draw', n: 1, per: 'bfCtrl' }],
  'Show of Strength': [{ kind: 'draw', n: 0, per: 'mighty' }],
  'Singularity': [T('dmg', { n: 6, opt: true, distinct: true }), T('dmg', { n: 6, opt: true, distinct: true })],
  'Star-Crossed': [T('hand', { side: 'friendly' }), T('hand', { side: 'enemy' })],
  'Thermo Beam': [{ kind: 'killGearAll' }],
  'Unchecked Power': [{ kind: 'exhaustAll' }, { kind: 'aoeAll', n: 12, scope: 'bf', side: 'all' }],
  'Wind and Ghosts': [T('hand', { where: 'bf', banishMax: 3 })],
  'Invert Timelines': [{ kind: 'wheel', n: 4 }],
  'Shuriken Flip': [T('dmg', { n: 2, side: 'enemy', where: 'bf', opt: true }), T('moveTo', { side: 'friendly' })],
  'Ntofo Strikes': [T('shield', { n: 2, side: 'friendly', setMark: true }), T('dmg', { n: 'markShield', side: 'enemy' })],
  'Lightning Rush': [{ kind: 'pick', from: 'top', n: 3, then: 'hand', restTo: 'trash', any: true }],
  'Against the Odds': [T('might', { n: 2, side: 'friendly', where: 'bf', perEnemy: true })],
};
Object.assign(CARD_FX, {
  'Solari Chief': [T('stunOrKill', { side: 'enemy' })],
  // swap / move / pick from trash or the top of the deck (see game.js runFx 'pick')
  'Switcheroo': [T('mark', { where: 'bf' }), T('swap', { where: 'bf', sameLoc: true, distinct: true })],
  'Tideturner': [T('swapPlaces', { side: 'friendly', notSelf: true, opt: true })],
  'Fizz, Trickster': [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Spell'], maxE: 3 }, then: 'playFree', recycle: true, payPower: true }],
  'Bedeviling Stranger': [T('hand', { side: 'enemy', where: 'bf', crowd: 4, opt: true })],
  'Gem Jammer': [T('kwTurn', { kw: 'ganking' })],
  'Patched Porobot': [{ who: 'self', kind: 'draw', n: 1, cond: 'gear3' }],
  'Edge of Night': [T('attach', { side: 'friendly', where: 'here', ifHidden: true })],
  'Repulse': [{ who: 'self', kind: 'counter', mine: true }],
  'Time Warp': [{ who: 'self', kind: 'extraTurn' }],
  'Tomb-Raider Barbara': [T('kill', { gear: true, side: 'enemy', cond: 'runes7', disempFirst: true })],
  'Elder Dragon': [1, 2, 3].map(() => T('dmg', { n: 1, side: 'enemy', opt: true, distinct: true, diffLoc: true })),
  'Trifarian Captain': [{ who: 'self', kind: 'pick', from: 'top', n: 4, filter: { types: ['Unit', 'Gear'], maxE: 3, maxP: 1 }, then: 'hand' }],
  'Unyielding Spirit': [{ who: 'self', kind: 'noSpellDmg' }],
  'Kinkou Initiate': [{ who: 'self', kind: 'draw', n: 1, cond: 'otherMight5' }],
  'Acceptable Losses': [{ who: 'self', kind: 'sacGear' }],
  'Kennen, Keeper of Balance': [{ who: 'self', kind: 'may', text: 'Payer 2 énergie pour étourdir une unité ?', pay: { e: 2, p: [] }, fx: [T('stun', {})] }],
  'Turn to Dust': [T('tempo', { gear: true })],
  'Vanguard Captain': [{ who: 'self', kind: 'token', name: 'Recruit', n: 2, here: true, cond: 'legion' }],
  'Scrapyard Champion': [{ who: 'self', kind: 'discard', n: 2, cond: 'legion' }, { who: 'self', kind: 'draw', n: 2, cond: 'legion' }],
  'Hard Bargain': [{ who: 'self', kind: 'counterUnless', e: 2 }],
  'Mischievous Marai': [T('dmg', { n: 2, side: 'enemy', where: 'here', atBf: true })],
  "Emperor's Divide": [{ who: 'self', kind: 'bfRecall' }],
  'Evelynn, Entrancing': [T('moveTo', { side: 'enemy', to: 'here', opt: true, notHere: true, ifHidden: true })],
  'Annie, Stubborn': [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Spell'] }, then: 'hand' }],
  'Arise!': [{ who: 'self', kind: 'arise' }],
  'Stalwart Goatherd': [{ who: 'self', kind: 'may', text: 'Détruire un équipement de coût 4 ou moins ?', cond: 'anyGear', fx: [T('kill', { gear: true, maxE: 4 })] }],
  'Buhru Captain': [{ who: 'self', kind: 'may', text: 'Piocher 1 carte ? (Non : buffer cette unité)', fx: [{ who: 'self', kind: 'draw', n: 1 }], elseFx: [{ who: 'self', kind: 'buff', me: true }] }],
  'Herald of the Emperor': [T('setMight', { n: 5, side: 'friendly' })],
  'Dragon Form': [T('setMight', { n: 5 })],
  'Momentary Companion': [{ who: 'self', kind: 'selfTemp', cond: 'notMyTurn' }],
  'Poro Herder': [{ who: 'self', kind: 'buff', me: true, cond: 'poro' }, { who: 'self', kind: 'draw', n: 1, cond: 'poro' }],
  'Rebuttal': [{ who: 'self', kind: 'counter', maxE: 4, steal: true }], // may pay 1 Power to take the spell (new choices) instead
  'Relentless Pursuit': [T('moveTo', { side: 'friendly', markMoved: true, pursuit: true }), { who: 'self', kind: 'pursuit' }],
  'Shadow Dash': [T('moveTo', { side: 'enemy', toMine: true, dash: true })],
  'Void Assault': [T('moveTo', { side: 'friendly' }), T('moveTo', { side: 'enemy' })],
  'Aspiring Engineer': [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Gear'] }, then: 'hand' }],
  'Factory Recall': [T('hand', { gear: true })],
  'Poppy, Paragon': [T('ready', { self: true, cond: 'oppNear' }), { who: 'self', kind: 'xp', n: 3, cond: 'oppNear' }],
  'Tibbers, Annie': [{ who: 'self', kind: 'aoeAll', n: 3, scope: 'bf' }],
  'Cemetery Attendant': [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'] }, then: 'hand' }],
  'Downwell': [{ who: 'self', kind: 'massBounce', max: 99 }],
  'Kennen, Storm of Shuriken': [{ who: 'self', kind: 'burn', n: 2 }],
  'Lacerate': [T('lacerate', {})],
  'Ornn, Blacksmith': [{ who: 'self', kind: 'pick', from: 'top', n: 4, filter: { types: ['Gear'] }, then: 'hand' }],
  'Remember the Fallen': [1, 2, 3].map(() => ({ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit', 'Gear'], maxE: 3, maxP: 1 }, then: 'playFree' })),
  'Spectral Matron': [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'], maxE: 3, maxP: 1 }, then: 'playFree' }],
  'The Harrowing': [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'] }, then: 'playFree', payPower: true }],
  'Temptation': [T('moveTo', { side: 'enemy' })],
  // "You may pay ... as an additional cost to play me. When you play me, if you paid the additional cost, ..."
  'Pyke, Dockside Butcher': [T('ready', { self: true, cond: 'paidExtra' }), T('might', { n: 2, self: true, cond: 'paidExtra' })],
  'Blast Corps Cadet': [T('dmg', { n: 2, where: 'bf', cond: 'paidExtra' })],
  'Sea Monkey': [{ who: 'self', kind: 'buff', me: true, cond: 'paidExtra' }],
  'Akshan, Mischievous': [T('steal', { gear: true, side: 'enemy', cond: 'paidExtra' })],
  'Clockwork Keeper': [{ who: 'self', kind: 'draw', n: 1, cond: 'paidExtra' }],
  'Crescent Guardian': [T('ready', { self: true, cond: 'paidExtra' })], // the extra cost only once a spell was played this turn (game.js)
  'Imperial Decree': [{ who: 'self', kind: 'decree' }],
  'Tactical Retreat': [T('retreat', { side: 'friendly' })],
  'Alpha Strike': [T('alpha', { side: 'friendly' })],
  'Fox-Fire, Ahri': [{ who: 'self', kind: 'foxfire' }],
  'Stormbringer, Volibear': [T('storm', { side: 'friendly', where: 'base' })],
  'Hostile Takeover': [T('takeover', { side: 'enemy', where: 'bf' })],
  'Mirror Image': [T('mirror', {})],
  'Keeper of Masks': [{ who: 'self', kind: 'copiesOfMe', n: 2 }],
  "Dragon's Rage, Lee Sin": [T('moveTo', { side: 'enemy', markMoved: true }), T('duel', { side: 'enemy', atMark: true })],
  'Friendship': [T('might', { n: 1, perTags: ['Bird', 'Cat', 'Dog', 'Poro'] })],
  'Bullet Time, Miss Fortune': [{ who: 'self', kind: 'bulletTime' }],
  // reveal the top 2, play one of them for 2 Energy less, draw the other(s)
  'Void Rush': [{ who: 'self', kind: 'pick', from: 'top', n: 2, then: 'playDisc', disc: 2, restTo: 'hand' }],
  'Acceleration Gate': [{ who: 'self', kind: 'readyAny', n: 4 }],
  // ---- cards the card-by-card sweep found unread ----
  'Profiteer': [{ who: 'self', kind: 'profiteer' }],
  'Albus Ferros': [{ who: 'self', kind: 'albus' }],
  'Amateur Demolitionist': [{ who: 'self', kind: 'token', name: 'Bomb', n: 1 }],
  'Ziggs, Short-Fused': [{ who: 'self', kind: 'token', name: 'Bomb', n: 1 }],
  'Satchel Charge': [T('moveTo', { side: 'friendly' }), { who: 'self', kind: 'token', name: 'Bomb', n: 1 }],
  'Bard, Mercurial': [{ who: 'self', kind: 'may', text: 'Épuiser votre légende pour déplacer vos unités vers un champ de bataille libre ?', cond: 'legendReady', fx: [{ who: 'self', kind: 'bardMove' }] }],
  'Blast Cone': [T('moveTo', { side: 'enemy', opt: true })],
  'Blind Fury': [{ who: 'self', kind: 'blindFury' }],
  'Drakehound Packmaster': [{ who: 'self', kind: 'blindFury' }],
  'Brynhir Thundersong': [{ who: 'self', kind: 'muzzle' }],
  'Call to Battle': [T('moveTo', { side: 'friendly', toCtrl: true, markMoved: true }), { who: 'self', kind: 'callToBattle' }],
  'Cataclysmic Duel': [{ who: 'self', kind: 'cataclysm' }],
  'Clocktower Guardian': [{ who: 'self', kind: 'predict', n: 3 }],
  'Conscription': [{ who: 'self', kind: 'may', text: 'Dépenser 5 XP pour choisir n’importe quelle unité ennemie ?', cond: 'xp5', ai: true, fx: [{ who: 'self', kind: 'xp', n: -5 }, T('conscript', { side: 'enemy', where: 'bf' })], elseFx: [T('conscript', { side: 'enemy', where: 'bf', max: 3 })] }],
  'Convergent Mutation': [T('mark', { side: 'friendly' }), T('copyMight', { side: 'friendly' })],
  'Crumbling Sands': [{ who: 'self', kind: 'counter', cond: 'oppSpell2' }],
  'Cursed Sarcophagus': [{ who: 'self', kind: 'sarcoBanish' }],
  'Decree of Discord': [{ who: 'self', kind: 'decree5' }],
  'Demon Shade': [T('demonShade', { side: 'friendly' })],
  'Divine Judgment': [{ who: 'self', kind: 'judgment' }],
  'Double Trouble': [{ who: 'self', kind: 'pick', from: 'top', n: 3, filter: { types: ['Unit'] }, then: 'hand' }],
  'Dropboarder': [T('ready', { self: true, cond: 'gear2' })],
  'Endless Riches': [{ who: 'self', kind: 'riches' }],
  'Fae Dragon': [{ who: 'self', kind: 'buffN', n: 4 }],
  'Fate Weaver': [{ who: 'self', kind: 'pick', from: 'top', n: 4, filter: { types: ['Spell'], minE: 4 }, then: 'hand' }],
  'Firebrand Raider': [{ who: 'opp', kind: 'readyAll' }],
  'Frostcoat Cub': [T('might', { n: -2, cond: 'paidExtra' })],
  'Gentle Gemdragon': [{ who: 'self', kind: 'readyRunes', n: 2 }],
  'Heedless Resurrection': [T('kill', { side: 'friendly' }), { who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'], leKilled: true }, then: 'playFree', payPower: false }],
  'Here to Help': [{ who: 'self', kind: 'pick', from: 'hand', filter: { types: ['Unit'] }, then: 'playDisc', disc: 3, toCtrlBf: true }],
  'High Note': [T('might', { n: 'negExhausted' })],
  'Illaoi, Prophet of the Great Kraken': [{ who: 'self', kind: 'token', name: 'Tentacle', n: 1 }],
  'Jayce, Man of Progress': [{ who: 'self', kind: 'may', text: 'Détruire un de vos équipements pour jouer un équipement de votre main sans payer son énergie ?', cond: 'anyGearMine', ai: false, fx: [T('kill', { side: 'friendly', gear: true }), { who: 'self', kind: 'pick', from: 'hand', filter: { types: ['Gear'], maxE: 7 }, then: 'playFree', payPower: true }] }],
  'Kadregrin the Infernal': [{ who: 'self', kind: 'draw', n: 0, per: 'mighty' }],
  'Ki Barrier': [T('prevent', { amount: 7 })],
  "King's Edict": [{ who: 'self', kind: 'edict' }],
  'Kinkou Monk': [{ who: 'self', kind: 'buffN', n: 2, other: true }],
  'Lord Broadmane': [{ who: 'self', kind: 'allKw', kw: 'assault', n: 1, notSelf: true }],
  'Lotus Trap': [T('dblDmg')],
  'Masa, Crashing Thunder': [T('stun', { side: 'enemy', where: 'bf', cond: 'paidExtra' })],
  'Nami, Headstrong': [T('stun', { side: 'enemy', cond: 'paidExtra' })],
  'Morbid Return': [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'] }, then: 'hand' }],
  'Morgana, Vindictive': [T('dmg', { n: 'marked' })],
  'Mysterious Chronomancer': [{ who: 'self', kind: 'predict', n: 2 }],
  'Mystic Reversal': [{ who: 'self', kind: 'takeSpell' }],
  'Ocean Drake': [T('hand', { opt: true, notTag: 'Dragon', notSelf: true })],
  'Overt Operation': [{ who: 'self', kind: 'overt' }],
  'Party Favors': [{ who: 'self', kind: 'party' }],
  'Possession': [T('conscript', { side: 'enemy', where: 'bf' })],
  'Promising Future': ['opp', 'self'].map(who => ({ who, kind: 'pick', from: 'top', n: 5, then: 'playFree', payPower: true })),
  'Reinforce': [{ who: 'self', kind: 'pick', from: 'top', n: 5, filter: { types: ['Unit'] }, then: 'playDisc', disc: 5 }],
  'Wild Claw': [{ who: 'self', kind: 'pick', from: 'top', n: 5, filter: { types: ['Unit', 'Gear'] }, then: 'playDisc', disc: 5, thenEmp: true }],
  'Resonating Strike': [T('moveTo', { side: 'friendly', toCtrl: true, plusMight: 2 })],
  'Royal Entourage': [{ who: 'self', kind: 'entourage' }],
  'Runeblade Anvil': [{ who: 'self', kind: 'anvil' }],
  'Scrutinizing Sergeant': [{ who: 'self', kind: 'xp', n: 0, per: 'units' }],
  'Seraphine, Not Alone': [{ who: 'self', kind: 'token', name: 'Recruit', n: 1 }],
  'Shadows of the Past': [1, 2].map(() => ({ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'] }, then: 'hand' })),
  "Siren's Song": [T('moveTo', { side: 'enemy', movedThisTurn: true })],
  'Soulgorger': [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'] }, then: 'playFree', payPower: true }],
  'Spirit of the Forge': [{ who: 'self', kind: 'may', text: 'Renvoyer un de vos équipements en main (Spirit of the Forge se redresse et gagne sa valeur en force) ?', cond: 'anyGearMine', fx: [{ who: 'self', kind: 'forge' }] }],
  'Starhound': [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'], tags: ['Bird', 'Cat', 'Dog', 'Poro'] }, then: 'hand' }],
  'Stoic Ferryman': [T('moveTo', { side: 'friendly', where: 'here', notSelf: true, to: 'base', opt: true })],
  'Strike Down': [T('mark', { side: 'friendly', equipped: true }), T('strike', { side: 'enemy', detach: true })],
  'Suave Negotiator': [{ who: 'self', kind: 'draw', n: 1 }, { who: 'opp', kind: 'draw', n: 1 }],
  'Tricksy Tentacles': [{ who: 'self', kind: 'tentacles' }],
  'Whirlwind': [{ who: 'self', kind: 'whirlwind' }],
  'Wildclaw Shaman': [{ who: 'self', kind: 'may', text: 'Dépenser un buff pour buffer et redresser Wildclaw Shaman ?', cond: 'buffed', fx: [{ who: 'self', kind: 'spendBuff' }, { who: 'self', kind: 'buff', me: true }, T('ready', { self: true })] }],
  'Windsinger': [T('hand', { where: 'bf', max: 3, notSelf: true, opt: true })],
  'Zed, From the Shadows': [{ who: 'self', kind: 'may', text: 'Défausser 1 carte pour un jeton Shadow Clone ?', cond: 'hand', fx: [{ who: 'self', kind: 'discard', n: 1 }, { who: 'self', kind: 'token', name: 'Shadow Clone', n: 1 }] }],
  'Shadow@0': [T('stun', { side: 'enemy', where: 'attacking', atBf: true })], // "[Stun] an enemy unit attacking here"
  'Arcane Shift': [T('blink', { side: 'friendly', to: 'same' }), T('dmg', { n: 3, side: 'enemy', where: 'bf' })],
  'Chronobreak': [1, 2, 3, 4, 5, 6].map(() => T('blink', { side: 'friendly', to: 'same', opt: true, distinct: true, pay1: true })),
  'Counter Strike': [T('prevent'), { who: 'self', kind: 'draw', n: 1 }],
  'Curtain Call': [{ who: 'self', kind: 'mode', n: 1, unique: true, opts: [
    { label: 'Piocher 1', fx: [{ who: 'self', kind: 'draw', n: 1 }] },
    { label: 'Infliger 2 à une unité sur un champ de bataille', fx: [T('dmg', { n: 2, where: 'bf' })] },
    { label: 'Infliger 3 à une unité dans une base', fx: [T('dmg', { n: 3, where: 'base' })] },
    { label: 'Donner −4 force ce tour à une unité sur un champ de bataille', fx: [T('might', { n: -4, where: 'bf' })] }] }],
  'Danger Zone': [{ who: 'self', kind: 'allMight', n: 1, tag: 'Mech' }],
  'Death Mark': [{ who: 'self', kind: 'burn', n: 3 }, { who: 'self', kind: 'token', name: 'Shadow Clone', n: 1 }],
  'Defiant Dance': [T('might', { n: 2 }), T('might', { n: -2, distinct: true })],
  'Encore': [{ who: 'self', kind: 'mode', n: 2, opts: [
    { label: 'Infliger 2 à une unité', fx: [T('dmg', { n: 2 })] },
    { label: 'Jouer deux jetons Recruit 1 force', fx: [{ who: 'self', kind: 'token', name: 'Recruit', n: 2 }] },
    { label: "Jusqu'à deux unités +1 force ce tour", fx: [T('might', { n: 1, opt: true }), T('might', { n: 1, opt: true, distinct: true })] },
    { label: 'Regarder les 2 cartes du dessus, en piocher 1', fx: [{ who: 'self', kind: 'pick', from: 'top', n: 2, then: 'hand', any: true }] }] }],
  'Hexplosive Minefield': [{ who: 'self', kind: 'minefield' }],
  'Highlander, Yi': [T('retreat', { side: 'friendly' })],
  'Last Breath, Yasuo': [T('mark', { side: 'friendly' }), T('strike', { side: 'enemy', where: 'bf', readyMark: true })],
  'Last Caress': [{ who: 'self', kind: 'lastCaress' }],
  'Lilting Lullaby': [{ who: 'self', kind: 'counter', silence: true }],
  'Noxian Guillotine, Darius': [T('doom', { cond: 'notLegion' }), T('kill', { cond: 'legion' })],
  'Public Execution': [T('mark', { side: 'friendly' }), T('kill', { side: 'enemy', lessThanMark: true })],
  'Realm of Death': [T('mark', { side: 'friendly' }), T('duel', { side: 'enemy', markMight: 2, preMight: -2 })],
  'Showstopper, Sett': [T('moveTo', { side: 'friendly', where: 'base', buffFirst: true })],
  'Siphoning Strike': [T('dmg', { n: 4, where: 'bf', n7: 7, deathChannel: true })],
  'Zenith Blade, Leona': [T('stun', { side: 'enemy', where: 'bf', setMark: true }), T('moveTo', { side: 'friendly', to: 'atMark', opt: true })],
  "Shurelya's Requiem": [{ who: 'self', kind: 'readyAll' }],
  'Guerilla Warfare, Teemo': [1, 2].map(() => ({ who: 'self', kind: 'pick', from: 'trash', filter: { hidden: true }, then: 'hand' })).concat([{ who: 'self', kind: 'freeHide' }]),
  'Sanction': [T('empTurn', {})],
  'Tornado Warrior': [T('empTurn', { where: 'here', ifHidden: true, opt: true })],
  'Raging Firebrand': [{ who: 'self', kind: 'spellDisc', n: 5 }],
  'Wuju Apprentice': [{ who: 'self', kind: 'draw', n: 1, cond: 'xp6' }],
  'Gutter Guardian': [{ who: 'self', kind: 'add', cost: { e: 0, p: [null] }, cond: 'showedOff' }],
  'The Empyrean': [{ who: 'self', kind: 'predict', n: 'showPower', cond: 'showedOff' }, { who: 'self', kind: 'draw', n: 2, cond: 'showedOff' }],
  'Battle Preparations': [T('might', { n: 2 }), { who: 'self', kind: 'readyRunes', n: 2, cond: 'showedOff' }],
  'Rousing Display': [{ who: 'self', kind: 'token', name: 'Recruit', n: 2, cond: 'notShowedOff' }, { who: 'self', kind: 'token', name: 'Recruit', n: 4, cond: 'showedOff' }],
  'Primordial Roar': [T('dmg', { n: 'showMight', cond: 'showedOff' })],
  'Incorrigible Construct': [T('ready', { self: true, cond: 'showedOff' })],
  'Forgotten Relic': [{ who: 'self', kind: 'relicBurn' }],
  'Jayce, Brilliant Inventor': [T('ready', { unitOrGear: 99, exOnly: true, notSelf: true, opt: true })],
  'Elnuk Herd': [T('might', { n: 3, side: 'friendly', notSelf: true }), { who: 'self', kind: 'recycleSelf', ifHidden: true }],
  'Blitzcrank, Impassive': [T('moveTo', { side: 'enemy', to: 'here', opt: true, notHere: true })],
  'Walking Roost': [{ kind: 'token', who: 'opp', name: 'Bird', n: 1 }],
  'Chakram Dancer': [{ kind: 'allKw', kw: 'shield', n: 1, here: true, notSelf: true }],
  'Iridescent Avian': [], // its ability is in the table of abilities below
  // Origins
  'Retreat': [T('hand', { side: 'friendly' }), { who: 'self', kind: 'channel', n: 1, ex: true }],
  'Disintegrate': [T('dmg', { n: 3, where: 'bf', ifKill: [{ who: 'self', kind: 'draw', n: 1 }] })],
  'Hidden Blade': [T('kill', { where: 'bf', ctrlDraw: 2 })],
  'Meditation': [{ kind: 'draw', n: 1 }, { kind: 'draw', n: 1, cond: 'paidExtra' }],
  'Stand United': [{ kind: 'buff' }, { kind: 'buffPlus' }],
  'Confront': [{ kind: 'enterReady' }, { kind: 'draw', n: 1 }],
  'Mobilize': [{ kind: 'channel', n: 1, ex: true, elseDraw: 1 }],
  'Catalyst of Aeons': [{ kind: 'channel', n: 2, ex: true, elseDraw: 1 }],
  'Sabotage': [{ kind: 'pick', from: 'oppHand', filter: { notTypes: ['Unit'] }, then: 'recycle', reveal: true }],
  'Mindsplitter': [{ kind: 'pick', from: 'oppHand', then: 'discard', reveal: true }],
  'Peak Guardian': [{ kind: 'buff', me: true }, { kind: 'buffHere' }],
  'Scrapheap': [{ kind: 'draw', n: 1 }],
  // Proving Grounds, Spiritforged
  "Gentlemen's Duel": [T('might', { n: 3, side: 'friendly', setMark: true }), T('duel', { side: 'enemy' })],
  'Bushwhack': [{ kind: 'enterReady' }, { kind: 'token', name: 'Gold', n: 1, ex: true }],
  'Detonate': [T('kill', { gear: true, ctrlDraw: 2 })],
  'Angle Shot': [T('equipToggle', {}), { kind: 'draw', n: 1 }],
  'Sudden Storm': [T('dmg', { n: 2, where: 'bf', nAttacking: 4 })],
  'Pickpocket': [T('kill', { gear: true, opt: true, maxE: 1, ifKill: [{ who: 'self', kind: 'token', name: 'Gold', n: 1, ex: true }] })],
  'Guards!': [{ kind: 'token', name: 'Sand Soldier', n: 1 }, { kind: 'may', text: 'Payer 1 puissance Order pour redresser le Sand Soldier ?', pay: { e: 0, p: [['Order']] }, fx: [{ who: 'self', kind: 'readyToken', name: 'Sand Soldier' }] }],
  'Blood Money': [T('kill', { where: 'bf', max: 2, gold: true })],
  'Rally the Troops': [{ kind: 'rally' }, { kind: 'draw', n: 1 }],
  // Unleashed
  'Smite': [T('dmg', { n: 3, where: 'bf', smite: true })],
  'Monster Harpoon': [T('dmg', { n: 2, where: 'bf', nHidden: 4 })],
  'Combat Experience': [T('might', { n: 1, lv6: 3 })],
  'Smoke and Mirrors': [T('mark', { side: 'friendly' }), T('swapWithMark', { side: 'friendly', diffLoc: true }), { kind: 'draw', n: 1 }],
  // "Choose one —A.B." without bullets in the card data: the text parser only read the last mode
  // Udyr, Wildman: "Spend my buff: Choose one you've not chosen this turn —..."
  'Udyr, Wildman@0': [{ who: 'self', kind: 'mode', n: 1, turnUnique: true, opts: [
    { label: 'Infliger 2 à une unité sur un champ de bataille', fx: [T('dmg', { n: 2, where: 'bf' })] },
    { label: 'Étourdir une unité sur un champ de bataille', fx: [T('stun', { where: 'bf' })] },
    { label: 'Redresser Udyr', fx: [T('ready', { self: true })] },
    { label: 'Donner [Ganking] à Udyr ce tour', fx: [T('kwTurn', { side: 'friendly', self: true })] }] }],
  'Lost to the Sands': [{ who: 'self', kind: 'mode', n: 1, opts: [{ label: 'Infliger 4 à une unité sur un champ de bataille', fx: [T('dmg', { n: 4, where: 'bf' })] }, { label: 'Détruire un équipement', fx: [T('kill', { gear: true })] }] }],
  'Rocket Barrage': [{ who: 'self', kind: 'mode', n: 1, opts: [{ label: 'Infliger 4 à une unité dans une base', fx: [T('dmg', { n: 4, where: 'base' })] }, { label: 'Détruire un équipement', fx: [T('kill', { gear: true })] }] }],
  'Mesmerize': [{ who: 'self', kind: 'mode', n: 1, opts: [{ label: 'Renvoyer une unité alliée dans la main', fx: [T('hand', { side: 'friendly' })] }, { label: 'Donner −2 force ce tour à une unité ennemie', fx: [T('might', { n: -2, side: 'enemy' })] }] }],
  'Flurry of Feathers': [{ who: 'self', kind: 'mode', n: 1, opts: [{ label: 'Contrer un sort', fx: [{ kind: 'counter' }] }, { label: 'Jouer quatre jetons Bird 1 force avec [Deflect]', fx: [{ who: 'self', kind: 'token', name: 'Bird', n: 4 }] }] }],
  'Disposal Order': [{ kind: 'mode', n: 1, opts: [{ label: 'Recycler 3 cartes des défausses adverses', fx: [{ who: 'self', kind: 'recycleOppTrash', n: 3 }] }, { label: 'Piocher 1', fx: [{ who: 'self', kind: 'draw', n: 1 }] }] }],
  'Stare Down': [T('mark', { side: 'friendly' }), { kind: 'stareDown' }, { kind: 'xp', n: 1 }],
  'Insightful Investigator': [{ who: 'opp', kind: 'reveal' }, { kind: 'may', text: 'Dépenser 2 XP pour choisir une carte de sa main : il la défausse et pioche 1 ?', cond: 'xp2', fx: [{ who: 'self', kind: 'xp', n: -2 }, { who: 'self', kind: 'pick', from: 'oppHand', then: 'discardDraw' }] }],
  'Bone Skewer': [{ kind: 'boneSkewer' }],
  // Radiance
  'Consult the Heavens': [T('shield', { n: 2 }), { kind: 'predict', n: 1 }],
  'Burn Away': [T('banish', { unitOrGear: 3 }), { kind: 'burn', n: 2 }],
  'Improvised Projectile': [T('mark', { side: 'friendly', gear: true }), T('dmg', { where: 'bf', n: 'markE' })],
  'Rally for War': [{ kind: 'rallyWar' }],
  'Command: Attack': [{ kind: 'mode', n: 1, opts: [{ label: 'Déplacer un équipement [Deploy] allié vers un champ de bataille', fx: [{ who: 'self', kind: 'moveDeploy' }] }, { label: 'Regarder les 5 cartes du dessus : prendre un équipement', fx: [{ who: 'self', kind: 'pick', from: 'top', n: 5, filter: { types: ['Gear'] }, then: 'hand' }] }] }],
  // Vendetta
  'Consuming Curse': [T('dmg', { n: 2, where: 'bf', perTrashName: 1 })],
  'Clairvoyance': [{ kind: 'predict', n: 5 }, { kind: 'draw', n: 2 }],
  'Guttural Roar': [T('might', { n: 2, tgtEmp: 4 })],
  'Decree of Strength': [{ kind: 'pick', from: 'oppHand', filter: { dom: 'Mind' }, then: 'recycle', reveal: true }],
  'Vault Breaker': [T('assault', { n: 2, gank: true })],
  'Skyward Strike': [T('recall', { side: 'enemy', anyLoc: true }), T('stun', { side: 'enemy', cond: 'xp6' })],
  'Isolate': [T('recall', { side: 'enemy', where: 'bf', isolate: true })],
  'Existential Dread': [T('stun', { side: 'enemy', where: 'attacking', dread: true })],
  "Shadow's Call": [T('tempo', { side: 'friendly', noTemp: true }), { kind: 'draw', n: 2 }],
  'Ashe, Focused': [{ kind: 'pick', from: 'oppHand', then: 'asheBanish', reveal: true }],
});
const FROM_HAND = /^\s*If you played this from your hand,\s*/i;
function playFx(card, ctx = {}) {
  if (CARD_FX[card.name]) return CARD_FX[card.name].map((e, i) => ({ who: 'self', ...e, at: i }));
  const text = card.text || '';
  const lv = /\[Level (\d+)\]/i.exec(text);
  const key = card.type + '|' + text + '|' + (ctx.legion ? 1 : 0) + '|' + (lv && (ctx.xp || 0) >= +lv[1] ? 1 : 0) + '|' + (ctx.hand ? 1 : 0);
  if (fxCache.has(key)) return fxCache.get(key);
  // keyword headers with costs ("[Repeat] :rb_energy_1:", "[Flow] ...") are not effects
  const raw = text.replace(/\([^)]*\)/g, '').replace(/\[(Repeat|Flow|Equip|Empower|Deflect|Hidden|Action|Reaction|Accelerate|Ambush|Quick-Draw|Weaponmaster|Deploy|Ganking|Tank|Backline)\](\s*—)?\s*(:rb_(energy_\d+|rune_\w+):)*/gi, ' ');
  const risky = /\bif\b|\bmay\b|choose (one|two|three)|additional cost|for each|instead|unless|\bor\b(?! less)|\bto (give|deal|draw|play|ready|move|channel|buff|stun|kill|return|gain)\b/i; // "[do X] to [do Y]": a cost, left to the players
  let sentences = raw.split(/(?<=[.!])\s*/).reduce((a, x) => (/^(They|It|Then|We)\b/.test(x) && !/^Then,? if\b/i.test(x) && a.length ? (a[a.length - 1] += ' ' + x) : a.push(x), a), []);
  // dependent keywords: [Legion] needs another card played this turn, [Level N] needs N XP
  sentences = sentences.filter(x => {
    const l = /^\s*(?:\[[^\]]*\]\s*)*\[Level (\d+)\]/i.exec(x);
    if (l && (ctx.xp || 0) < +l[1]) return false;
    if (/^\s*(?:\[[^\]]*\]\s*)*\[Legion\]/i.test(x) && !ctx.legion) return false;
    if (FROM_HAND.test(x) && !ctx.hand) return false; // Back Off: no draw when played from hiding
    return true;
  }).map(x => x.replace(FROM_HAND, ''));
  const fx = [];
  if (card.type !== 'Spell') {
    if (/(^|[.\]]\s*)\[Vision\]/.test(text.replace(/\([^)]*\)/g, ''))) fx.push({ kind: 'predict', n: 1, who: 'self', at: -1 });
    sentences = sentences.filter(x => /^\s*(\[[^\]]*\]\s*(—\s*)?)*When you play (me|this),/i.test(x)).map(x => x.replace(/^[^,]*,/, ''));
  }
  // "Choose a unit. Deal 3 to it." -> "Deal 3 to a unit."
  sentences = sentences.map(x => { const y = x.replace(/^(\s*(?:then,?\s*)?)you may /i, '$1OPTX '); return y !== x && !risky.test(y) ? y : x; });
  let t = sentences.filter(x => !risky.test(x)).join(' ')
    .replace(/\[(Buff|Stun|Predict|Burn|Recall|Ready|Add)\]/gi, (m, w) => w.toLowerCase())
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(new RegExp(String.raw`choose ` + UNIT + String.raw`\.\s*(deal \d+ to|stun|kill|ready|return|recall|give) it\b`, 'gi'), (m, who, where = '', max, verb) => `${verb} ${who} unit${where}${max ? ` with ${max} :rb_might: or less` : ''}`);
  const add = (idx, e) => fx.push({ ...e, at: idx });
  let m;
  const re = /choose a player\. They discard (\d+)|(?:each |an )?opponents? (?:must )?discards? (\d+)|an opponent reveals their hand|they reveal their hand|each opponent must kill one of their units|\bdiscard (\d+)|\bdraw (\d+)(?! for each)/gi;
  while ((m = re.exec(t))) {
    const s = m[0].toLowerCase();
    if (m[1] || m[2]) add(m.index, { kind: 'discard', n: +(m[1] || m[2]), who: 'opp' });
    else if (s.includes('reveal')) add(m.index, { kind: 'reveal', who: 'opp' });
    else if (s.includes('kill one')) add(m.index, { kind: 'sacrifice', n: 1, who: 'opp' });
    else if (m[3]) add(m.index, { kind: 'discard', n: +m[3], who: 'self' });
    else if (m[4]) add(m.index, { kind: 'draw', n: +m[4], who: 'self' });
  }
  if ((m = /\bcounter a spell\./i.exec(t))) add(m.index, { kind: 'counter', who: 'self' });
  if ((m = /\bbuff (another|a) friendly unit|\bbuff me\b/i.exec(t))) add(m.index, { kind: 'buff', who: 'self', other: /another/i.test(m[0]), me: /buff me/i.test(m[0]) });
  for (const tk of tokensIn(t)) add(t.search(new RegExp(tk.name, 'i')), tk);
  for (const [op, rx, numAt] of TARGETED) {
    rx.lastIndex = 0;
    while ((m = rx.exec(t))) {
      const g = m.slice(1), who = (op === 'might' ? g[0] : g[1]).toLowerCase(), where = ((op === 'might' ? g[1] : g[2]) || '').trim();
      const max = op === 'might' ? g[2] : g[3];
      if (op === 'kill' && /\bkill all\b/i.test(t.slice(Math.max(0, m.index - 1), m.index + 9))) continue;
      add(m.index, {
        kind: 'target', who: 'self', op, n: op === 'dmg' ? +g[0] : op === 'might' ? +g[3] : 0,
        side: /enemy/.test(who) ? 'enemy' : /friendly/.test(who) ? 'friendly' : 'any', notSelf: /another/.test(who), // "another unit": any player's
        where: /battlefield/.test(where) ? 'bf' : /base/.test(where) ? 'base' : /here/.test(where) ? 'here' : 'any', max: max ? +max : null,
        ...(op === 'might' && /^,? to a minimum of 1\b/i.test(t.slice(rx.lastIndex)) ? { min: 1 } : {}),
      });
    }
  }
  if ((m = /\bkill an? (enemy )?gear\b/i.exec(t))) add(m.index, { kind: 'target', who: 'self', op: 'kill', gear: true, side: m[1] ? 'enemy' : 'any', where: 'any' });
  if ((m = /\bkill all units\b/i.exec(t))) add(m.index, { kind: 'wipe', who: 'self' });
  if ((m = /\bdeal (\d+) to all enemy units at a battlefield\b/i.exec(t))) add(m.index, { kind: 'aoe', n: +m[1], who: 'self' });
  if ((m = /\bgive friendly units ([+-]\d+) :rb_might: this turn/i.exec(t))) add(m.index, { kind: 'allMight', n: +m[1], who: 'self' });
  if ((m = /\bgive your other units( here)? ([+-]\d+) :rb_might: this turn/i.exec(t))) add(m.index, { kind: 'allMight', n: +m[2], who: 'self', notSelf: true, here: !!m[1] });
  if ((m = /\bgive enemy units( here)? ([+-−–]\d+) :rb_might: this turn(,? to a minimum of 1)?/i.exec(t))) add(m.index, { kind: 'allMight', n: -Math.abs(+m[2].replace(/[−–]/, '-')), who: 'self', enemy: true, here: !!m[1], min: m[3] ? 1 : null });
  // "deal 1 to each of up to 2 units", "deal 2 to up to two enemy units"
  if ((m = /\bdeal (\d+) to (?:each of )?up to (\w+) (enemy |friendly )?units?( at a battlefield| here| at the same location)?/i.exec(t))) {
    const k = NUM[m[2].toLowerCase()] || +m[2] || 1;
    for (let i = 0; i < k; i++) add(m.index + i / 10, { kind: 'target', who: 'self', op: 'dmg', n: +m[1], side: /enemy/i.test(m[3] || '') ? 'enemy' : /friendly/i.test(m[3] || '') ? 'friendly' : 'any', where: /battlefield/.test(m[4] || '') ? 'bf' : /here/.test(m[4] || '') ? 'here' : 'any', max: null, opt: true, distinct: true, sameLoc: /same location/.test(m[4] || '') });
  }
  if ((m = /\breturn all units with (\d+) :rb_might: or less to their owners'? hands/i.exec(t))) add(m.index, { kind: 'massBounce', max: +m[1], who: 'self' });
  if ((m = /\breturn another friendly unit and an enemy unit to their owners'? hands/i.exec(t))) {
    add(m.index, { kind: 'target', who: 'self', op: 'hand', n: 0, side: 'friendly', notSelf: true, where: 'any', max: null });
    add(m.index + 0.5, { kind: 'target', who: 'self', op: 'hand', n: 0, side: 'enemy', where: 'any', max: null });
  }
  // "choose an enemy unit (at a battlefield). We deal damage equal to our Mights to each other." (the unit itself duels)
  if ((m = /\bchoose an enemy unit( at a battlefield)?\.\s*We deal damage equal to our Mights to each other/i.exec(t))) add(m.index, { kind: 'target', who: 'self', op: 'duelSelf', n: 0, side: 'enemy', where: m[1] ? 'bf' : 'any', max: null });
  if ((m = /\bmove (?:a|an enemy) unit from a battlefield to its base/i.exec(t))) add(m.index, { kind: 'target', who: 'self', op: 'recall', n: 0, side: /enemy/.test(m[0]) ? 'enemy' : 'any', where: 'bf', max: null });
  if ((m = /\b[Rr]eady (?:another )?friendly ([A-Z][\w']+?)s?\b(?! unit)/.exec(t)) && !/^(unit|legend|gear|rune)/i.test(m[1])) add(m.index, { kind: 'target', who: 'self', op: 'ready', n: 0, side: 'friendly', notSelf: /another/.test(m[0]), tag: m[1], where: 'any', max: null });
  if ((m = /\bready a friendly legend\b/i.exec(t))) add(m.index, { kind: 'readyLegend', who: 'self' });
  if ((m = /\b(ready|buff) me\b/i.exec(t)) && m[1].toLowerCase() === 'ready') add(m.index, { kind: 'target', who: 'self', op: 'ready', n: 0, side: 'friendly', self: true, where: 'any', max: null });
  if ((m = /\bgive me ([+-]\d+) :rb_might: this turn/i.exec(t))) add(m.index, { kind: 'target', who: 'self', op: 'might', n: +m[1], side: 'friendly', self: true, where: 'any', max: null });
  if ((m = /\badd ((?::rb_(?:energy_\d+|rune_\w+):)+)/i.exec(t))) add(m.index, { kind: 'add', who: 'self', cost: parseCost(m[1]) });
  if ((m = /\bchannel (\d+) runes?( exhausted)?/i.exec(t))) add(m.index, { kind: 'channel', n: +m[1], ex: !!m[2], who: 'self' });
  if ((m = /\bgain (\d+) xp\b/i.exec(t))) add(m.index, { kind: 'xp', n: +m[1], who: 'self' });
  if ((m = /\bpredict(?: (\d+))?/i.exec(t))) add(m.index, { kind: 'predict', n: +(m[1] || 1), who: 'self' });
  if ((m = /\b(?:you )?score (\d+) points?/i.exec(t))) add(m.index, { kind: 'scorePt', n: +m[1], who: 'self' });
  if ((m = /\bdeal (\d+|damage equal to my Might) to all enemy units here/i.exec(t))) add(m.index, { kind: 'aoeEnemyHere', n: /\d/.test(m[1]) ? +m[1] : 'srcMight', who: 'self' });
  if ((m = /\bdeal damage equal to my Might to an enemy unit( here| at a battlefield| in a base)?/i.exec(t))) add(m.index, { kind: 'target', who: 'self', op: 'dmg', n: 'srcMight', side: 'enemy', where: /here/.test(m[1] || '') ? 'here' : /battlefield/.test(m[1] || '') ? 'bf' : /base/.test(m[1] || '') ? 'base' : 'any', max: null });
  if ((m = /\bburn (\d+)/i.exec(t))) add(m.index, { kind: 'burn', n: +m[1], who: 'self' });
  for (const e of fx) { const before = t.slice(0, Math.max(0, e.at)); if (before.lastIndexOf('OPTX') > before.lastIndexOf('.')) e.opt = true; }
  fx.sort((a, b) => a.at - b.at);
  // Falling Star, Icathian Rain: "Do this N times:" plays the whole effect again
  const rep = /^\s*Do this (\d+|two|three|four|five|six) times:/i.exec(text);
  let out = fx;
  if (rep && fx.length) {
    const n = /^\d+$/.test(rep[1]) ? +rep[1] : NUM[rep[1].toLowerCase()] || 1;
    out = [];
    for (let k = 0; k < n; k++) for (const e of fx) out.push({ ...e, at: e.at + k * 1000 });
  }
  fxCache.set(key, out);
  return out;
}
// Triggered abilities of a unit or gear: the effects of "When I attack, ...", "When I conquer, ...", "[Deathknell] — ..."
// (ev: attack | defend | conquer | hold | move | deathknell), read with the same parser as a spell.
const TRIGGER = {
  attack: /When I attack(?: or defend)?,\s*/i, defend: /When I (?:attack or )?defend,\s*/i, conquer: /When I conquer,\s*/i,
  hold: /When I hold,\s*/i, empowered: /When I become \[Empowered\],\s*/i, combatEnd: /When a combat that I was in ends,\s*/i, move: /When I move(?: to a battlefield)?,\s*/i,
  winCombat: /When I win a combat,\s*/i, playSpell: /When you play a spell,\s*/i, playUnit: /When you play (?:a|another) unit,\s*/i, playGear: /When you play a gear,\s*/i, stunEnemy: /When you stun an enemy unit,\s*/i, recycle: /When you recycle one or more cards,\s*/i, allyDies: /When (?:another|a) friendly unit dies,\s*/i, deathknell: /\[Deathknell\]\s*(?:—|\[(?:>|&gt;)\])?\s*/i,
};
const TRIG_FX = {
  'Demacian Illuminators': { allyDies: [{ who: 'self', kind: 'buff', batch: true }] }, // "one or more": once for units dying together
  'Ornn, Blacksmith': { hold: [{ who: 'self', kind: 'pick', from: 'top', n: 4, filter: { types: ['Gear'] }, then: 'hand' }] },
  'Ivern, Nurturer': { hold: [{ who: 'self', kind: 'pick', from: 'top', n: 3, filter: { types: ['Unit'] }, then: 'hand', petBuff: true }] },
  'Sprite Queen': { begin: [{ who: 'self', kind: 'token', name: 'Sprite', n: 1, ready: true }] },
  'Coalesced Energy': { endTurn: [{ who: 'self', kind: 'coalesce' }] },
  'Revna the Lorekeeper': { playSpell: [T('ready', { self: true, cond: 'spent4' })] },
  'Corrupted Dragon': { attack: [{ who: 'self', kind: 'may', text: 'Renvoyer à leur base les unités ennemies d’ici avec 5 de force ou moins ?', fx: [{ who: 'self', kind: 'sweepHere', max: 5 }] }] },
  'Dune Drake': { attack: [T('might', { n: 2, side: 'friendly', self: true, cond: 'readyEnemyHere' })] },
  'Ember Monk': { playHidden: [T('might', { n: 2, side: 'friendly', self: true })] },
  'Black Market Broker': { playHidden: [{ who: 'self', kind: 'token', name: 'Gold', n: 1, ex: true }] },
  'Chemtech Cask': { playSpell: [{ who: 'self', kind: 'may', text: 'Épuiser Chemtech Cask pour jouer un jeton Gold épuisé ?', cond: 'notMyTurn', exMe: true, fx: [{ who: 'self', kind: 'token', name: 'Gold', n: 1, ex: true }] }] },
  'Spirit Wheel': { chooseFriendly: [{ who: 'self', kind: 'may', text: 'Payer 1 énergie et épuiser Spirit Wheel pour piocher 1 ?', pay: { e: 1, p: [] }, exMe: true, fx: [{ who: 'self', kind: 'draw', n: 1 }] }] },
  'Kato the Arm': { move: [T('katoGive', { side: 'friendly', notSelf: true })] },
  'Fae Porter': { move: [{ who: 'self', kind: 'may', text: 'Payer 1 puissance Chaos pour déplacer une de vos unités ici ?', pay: { e: 0, p: [['Chaos']] }, fx: [T('moveTo', { side: 'friendly', notSelf: true, notHere: true, to: 'here' })] }] },
  'Iascylla': { hold: [T('moveTo', { side: 'enemy', notHere: true, to: 'here', opt: true })] },
  'Mask Mother': { discardMe: [{ who: 'self', kind: 'may', text: 'Payer 1 énergie pour donner +2 force à une unité alliée ce tour ?', pay: { e: 1, p: [] }, cond: 'unitsAny', fx: [T('might', { n: 2, side: 'friendly' })] }] },
  'Minah Swiftfoot': { move: [{ who: 'self', kind: 'mode', n: 1, opts: [
    { label: 'Chaque joueur défausse 1', fx: [{ who: 'self', kind: 'discard', n: 1 }, { who: 'opp', kind: 'discard', n: 1 }] },
    { label: 'Chaque joueur pioche 1', fx: [{ who: 'self', kind: 'draw', n: 1 }, { who: 'opp', kind: 'draw', n: 1 }] }] }] },
  'Noxian Demolitionist': { conquer: [T('kill', { gear: true, opt: true, maxE: 'srcMight' })] },
  'Runeblade Anvil': { deathknell: [{ who: 'self', kind: 'anvil' }] },
  'Armored Tusker': { move: [T('dmg', { n: 'srcShield', where: 'bf', opt: true })] },
  'Lucian, Merciless': { conquer: [T('ready', { self: true })] },
  'Clocktower Guardian': { hold: [{ who: 'self', kind: 'predict', n: 3 }], deathknell: [{ who: 'self', kind: 'pick', from: 'top', n: 1, then: 'playFree', payPower: true, restTo: 'banish' }] },
  'Dramatic Visionary': { deathknell: [{ who: 'self', kind: 'predict', n: 2 }] },
  'Ekko, Recurrent': { deathknell: [{ who: 'self', kind: 'recycleDead' }, { who: 'self', kind: 'readyRunes', n: 99 }] },
  'Glasc Mixologist': { deathknell: [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'], maxE: 3, maxP: 1 }, then: 'playFree' }] },
  "Kog'Maw, Caustic": { deathknell: [{ who: 'self', kind: 'aoeHere', n: 4 }] },
  'Lonely Poro': { deathknell: [{ who: 'self', kind: 'draw', n: 1, cond: 'diedAlone' }] },
  'Loyal Poro': { deathknell: [{ who: 'self', kind: 'draw', n: 1, cond: 'notAlone' }] },
  'Mournful Spirit': { deathknell: [T('kill', { where: 'here', opt: true }), T('kill', { where: 'here', gear: true, opt: true })] },
  'Rift Herald': { move: [{ who: 'self', kind: 'pick', from: 'top', n: 3, filter: { types: ['Unit'] }, then: 'hand' }], deathknell: [{ who: 'self', kind: 'pick', from: 'hand', filter: { types: ['Unit'] }, then: 'playFree', payPower: true }] },
  'Sprite Fountain': { deathknell: [{ who: 'self', kind: 'token', name: 'Sprite', n: 1, ready: true }] },
  'The Zero Drive': { deathknell: [{ who: 'self', kind: 'banishDead' }] },
  'Unsung Hero': { deathknell: [{ who: 'self', kind: 'draw', n: 2, cond: 'wasMighty' }] },
  // Bomb gear token ([Deploy]): when it dies, deal 2 to an enemy there and kill your other Bombs there
  'Forgefire Cape': { attack: [{ who: 'self', kind: 'aoeEnemyHere', n: 2 }], defend: [{ who: 'self', kind: 'aoeEnemyHere', n: 2 }] },
  'Hextech Gauntlets': { conquer: [{ who: 'self', kind: 'draw', n: 1, cond: 'excess3' }] },
  'Daisy!': { attack: [T('stun', { side: 'enemy', where: 'here', cond: 'fourTags' })] },
  'Bomb': { deathknell: [T('dmg', { n: 2, side: 'enemy', where: 'here' }), { who: 'self', kind: 'killBombsHere' }] },
  'Irresistible Faefolk': { move: [T('moveTo', { side: 'enemy', to: 'here', opt: true, notHere: true })] },
  // Origins (events: see CHAMP_FX; discardMe = this card is discarded from the hand)
  'Adaptatron': { conquer: [{ who: 'self', kind: 'may', text: 'Détruire un équipement pour buffer Adaptatron ?', cond: 'anyGear', fx: [T('kill', { gear: true }), { who: 'self', kind: 'buff', me: true }] }] },
  'Eclipse Herald': { stunEnemy: [T('ready', { side: 'friendly', self: true }), T('might', { n: 1, side: 'friendly', self: true })] },
  'Wraith of Echoes': { allyDies: [{ who: 'self', kind: 'draw', n: 1, once: true }] },
  'Scrapheap': { deathknell: [{ who: 'self', kind: 'draw', n: 1 }], discardMe: [{ who: 'self', kind: 'draw', n: 1 }] },
  'Treasure Trove': { deathknell: [{ who: 'self', kind: 'draw', n: 1 }, { who: 'self', kind: 'channel', n: 1, ex: true }] },
  'Flame Chompers': { discardMe: [{ who: 'self', kind: 'may', text: 'Payer 1 puissance Fury pour jouer Flame Chompers depuis la défausse ?', pay: { e: 0, p: [['Fury']] }, fx: [{ who: 'self', kind: 'playMe' }] }] },
  'Ava Achiever': { attack: [{ who: 'self', kind: 'may', text: 'Payer 1 puissance Mind pour jouer ici une carte [Hidden] de votre main, sans payer son coût ?', cond: 'hiddenInHand', pay: { e: 0, p: [['Mind']] }, fx: [{ who: 'self', kind: 'pick', from: 'hand', filter: { hidden: true }, then: 'playFree', here: true }] }] },
  'Mushroom Pouch': { begin: [{ who: 'self', kind: 'draw', n: 1, cond: 'hiddenAtBf' }] },
  'Dazzling Aurora': { endTurn: [{ who: 'self', kind: 'aurora' }] },
  'Fresh Beans': { playUnit: [{ who: 'self', kind: 'may', cond: 'showdown', exMe: true, text: 'Épuiser Fresh Beans pour piocher 1 ?', fx: [{ who: 'self', kind: 'draw', n: 1 }] }] },
  'Ephemeral Ward': { playUnit: [{ who: 'self', kind: 'killMe' }] },
  'Strigian Oracle': { exhausted: [{ who: 'self', kind: 'predict', n: 1 }] },
  'Raving Witness': { move: [{ who: 'self', kind: 'ravingWitness' }] },
  'Explosimian': { hold: [{ who: 'self', kind: 'bomb', n: 3 }] },
  'Reckless Innovator': { exhausted: [{ who: 'self', kind: 'mode', n: 1, opts: [{ label: 'Un jeton Gold épuisé', fx: [{ who: 'self', kind: 'token', name: 'Gold', n: 1, ex: true }] }, { label: 'Payer 1 puissance Chaos pour piocher 1', fx: [{ who: 'self', kind: 'may', text: 'Payer 1 puissance Chaos pour piocher 1 ?', pay: { e: 0, p: [['Chaos']] }, fx: [{ who: 'self', kind: 'draw', n: 1 }] }] }] }] },
  'Lulu, Whimsical': { move: [T('setMight', { n: 4, notSelf: true, opt: true })] },
  'Mechanical Bandit': { begin: [{ who: 'self', kind: 'bandit' }] },
  'Gravity Field': { deathknell: [{ who: 'self', kind: 'draw', n: 1 }] },
  'Fretful Feline': { readied: [T('might', { n: 2, side: 'friendly', self: true })] },
  'Kennen, Keeper of Balance': { attack: [{ who: 'self', kind: 'may', text: 'Payer 2 énergie pour étourdir une unité ?', pay: { e: 2, p: [] }, fx: [T('stun', {})] }] },
  'Kennen, Storm of Shuriken': { conquer: [{ who: 'self', kind: 'kennenFlow' }] },
  'Forgotten Relic': { begin: [{ who: 'self', kind: 'relicBurn' }] },
  'Blade Twirler': { move: [{ who: 'opp', kind: 'burn', n: 1, cond: 'firstMove' }] },
  'Forsaken Baccai': { begin: [T('might', { n: 1, side: 'friendly', self: true, cond: 'fewerRunes' })] },
  'Oasis Raider': { begin: [T('might', { n: 2, side: 'friendly', self: true, cond: 'fewerRunes' }), T('kwTurn', { side: 'friendly', self: true, cond: 'fewerRunes' })] },
  'Baccai Reaper': { attack: [{ who: 'self', kind: 'may', text: 'Payer 1 puissance Fury pour gagner [Assault 2] ce tour ?', pay: { e: 0, p: [['Fury']] }, fx: [T('assault', { n: 2, side: 'friendly', self: true })] }] },
  'Eclipse Dragon': { move: [{ who: 'self', kind: 'draw', n: 1, cond: 'runes4' }] },
  'Affectionate Poro': { combatEnd: [{ who: 'self', kind: 'draw', n: 1, cond: 'notHurt' }] },
  'Mournful Witness': { combatEnd: [{ who: 'self', kind: 'empowerSelf' }] },
  'Pakaa Protector': { move: [{ who: 'self', kind: 'pakaa' }] },
  'Apprentice Mage': { empowered: [{ who: 'self', kind: 'predict', n: 2 }] },
  'Tail-Cloaked Matriarch': { empowered: [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'], maxE: 3, maxP: 1 }, then: 'playFree' }] },
  'Kharox': { empowered: [{ who: 'opp', kind: 'burn', n: 3 }, { who: 'self', kind: 'pick', from: 'oppTrash', filter: { types: ['Unit'] }, then: 'playFree' }] },
  'Dame the Despoiler': { attack: [T('dame', { where: 'here', notSelf: true, needEmp: true })], defend: [T('dame', { where: 'here', notSelf: true, needEmp: true })] },
  'Zed, Without a Sound': { conquer: [{ who: 'self', kind: 'token', name: 'Shadow Clone', n: 1 }] },
  'Shadow Order Disciple': { move: [{ who: 'self', kind: 'may', text: 'Brûler 1 carte (le dessus de votre deck à la défausse) pour gagner +1 force ce tour ?', fx: [{ who: 'self', kind: 'burn', n: 1 }, T('might', { n: 1, side: 'friendly', self: true })] }] },
  'Karma, Channeler': { recycle: [{ who: 'self', kind: 'buff' }] },
  'Yeti Brawler': { conquer: [{ who: 'self', kind: 'token', name: 'Gold', n: 2, ex: true, cond: 'excess3' }] },
  'Blighted Battleaxe': { endTurn: [] }, // engine: endTurn (the gear is attached)
  'Enthusiastic Promoter': { hold: [{ who: 'self', kind: 'buffHere', all: true }] },
  'Scuttle Crab': { deathknell: [{ who: 'opp', kind: 'reveal' }, { who: 'self', kind: 'xp', n: 1 }] },
  'Icevale Archer': { attack: [{ who: 'self', kind: 'may', text: 'Payer 1 énergie pour donner -1 force à une unité ici ce tour ?', pay: { e: 1, p: [] }, fx: [T('might', { n: -1, where: 'here' })] }] },
  'Hwei, Brooding Painter': { move: [{ who: 'self', kind: 'draw', n: 1 }, { who: 'self', kind: 'discard', n: 1, then: 'hwei' }] },
  'Blue Sentinel': { hold: [{ who: 'self', kind: 'add', cost: { e: 0, p: [null] } }] },
  'Gutter Palace': { begin: [{ who: 'self', kind: 'gutter' }] },
  'Imposing Challenger': { move: [T('recall', { side: 'enemy', where: 'here', lessThanSrc: true, anyLoc: true, bfOnly: true, opt: true })] },
  'Blood Rose': { playUnit: [{ who: 'self', kind: 'may', text: 'Payer 1 énergie pour gagner 1 XP (Blood Rose) ?', pay: { e: 1, p: [] }, fx: [{ who: 'self', kind: 'xp', n: 1 }] }] },
  'Sinister Poro': { attack: [{ who: 'self', kind: 'may', text: 'Payer 1 énergie pour renvoyer une unité ennemie ici à sa base ?', pay: { e: 1, p: [] }, fx: [T('recall', { side: 'enemy', where: 'here' })] }] },
  'LeBlanc, Fragmented': { deathknell: [{ who: 'self', kind: 'draw', n: 1 }, { who: 'self', kind: 'draw', n: 1, cond: 'inBegin' }] },
  'Atakhan': { attack: [{ who: 'opp', kind: 'sacrifice', n: 1, here: true }] },
  'Guardian of the Passage': { hold: [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit', 'Gear'] }, then: 'hand' }] },
  'Apprentice Smith': { move: [{ who: 'self', kind: 'topIf', type: 'Gear' }] },
  'Overzealous Fan': { defend: [{ who: 'self', kind: 'may', text: 'Détruire Overzealous Fan pour renvoyer une unité attaquante à sa base ?', fx: [{ who: 'self', kind: 'killMe' }, T('recall', { side: 'enemy', where: 'here' })] }] },
  'Harpoon Squad': { moveFrom: [T('might', { n: 2, side: 'friendly', self: true, cond: 'fromBf' })] },
  'Last Rites': { conquer: [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'] }, then: 'playPaid' }], hold: [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'] }, then: 'playPaid' }] },
  'Altar of Memories': { allyDies: [{ who: 'self', kind: 'may', text: 'Épuiser Altar of Memories : piocher 1, puis remettre une carte de votre main sous votre deck ?', exMe: true, fx: [{ who: 'self', kind: 'draw', n: 1 }, { who: 'self', kind: 'pick', from: 'hand', any: true, then: 'toDeck' }] }] },
};
function triggerFx(card, ev) {
  const hand = TRIG_FX[card.name] || CHAMP_FX[card.name]; if (hand) return (hand[ev] || []).map(e => ({ ...e }));
  const t = (card.text || '').replace(/\([^)]*\)/g, ''), m = TRIGGER[ev] && TRIGGER[ev].exec(t);
  if (!m) return [];
  const gate = /\[(Empowered|Level (\d+))\]\s*\[(?:>|&gt;)\]\s*$/.exec(t.slice(0, m.index)); // "[Empowered][>] When I conquer, ..."
  if (gate) return triggerBody(card, t, m, ev).map(e => ({ ...e, ...(gate[2] ? { needLv: +gate[2] } : { needEmp: true }) }));
  return triggerBody(card, t, m, ev);
}
function triggerBody(card, t, m, ev) {
  const rest = t.slice(m.index + m[0].length).split(/(?<=[.!])\s+/);
  let body = rest[0];
  for (const x of rest.slice(1)) { if (/^(Then|It|They)\b/.test(x) && !/^Then,? if\b/i.test(x)) body += ' ' + x; else break; }
  return playFx({ type: 'Spell', name: card.name + '#' + ev, text: body });
}
// "I enter ready" (unconditional) — otherwise units enter exhausted
const entersReady = card => /(^|[.\]]\s*)I enter ready/.test((card.text || '').replace(/\([^)]*\)/g, ''));

const domOf = d => (d && d.domain || []).filter(x => x !== 'Colorless');

// Costs. A cost is { e: energy, p: [domain set or null (any)] } — one entry per Power symbol.
const RUNE_DOM = { fury: 'Fury', calm: 'Calm', mind: 'Mind', body: 'Body', chaos: 'Chaos', order: 'Order' };
function parseCost(str) {
  let e = 0; const p = [];
  for (const m of (str || '').matchAll(/:rb_(?:energy_(\d+)|rune_(\w+)):/g)) { if (m[1]) e += +m[1]; else p.push(RUNE_DOM[m[2]] ? [RUNE_DOM[m[2]]] : null); }
  return { e, p };
}
// cost written right after a keyword: "[Equip] :rb_rune_order:", "[Repeat] :rb_energy_1::rb_rune_mind:", "[Empower] ..."
// [Repeat] costs: "[Repeat] — :rb_energy_1: / :rb_rune_rainbow: / ..." (Curtain Call) is one repeat per cost, paid in order
function repeatCosts(text) {
  const m = /\[Repeat\]\s*(?:—\s*)?((?::rb_(?:energy_\d+|rune_\w+):|\s*\/\s*)+)/.exec(text || '');
  return m ? m[1].split('/').map(x => x.trim()).filter(Boolean).map(parseCost) : [];
}
// the part of an [Equip] / [Empower] cost that is not runes ("[Equip] — :rb_rune_chaos:, Recycle 2 cards from your trash"), or null
// "[Add] ... only to play spells": what an added resource may pay for ('spell', 'ug' = units or gear, 'gear', 'unit'), or null
function addOnly(text) {
  const t = text || '';
  return /only to play spells/i.test(t) ? 'spell' : /only to play units or gear/i.test(t) ? 'ug' : /only to play gear/i.test(t) ? 'gear' : /only to play units/i.test(t) ? 'unit' : null;
}
const PETS = ['Bird', 'Cat', 'Dog', 'Poro'];
function kwExtra(text, k) {
  const m = new RegExp(String.raw`\[${k}\]\s*—\s*([^(]*)\(`).exec(text || '');
  if (!m) return null;
  const t = m[1], x = {}, n = rx => +((rx.exec(t) || [])[1] || 0);
  if (/:rb_exhaust:/.test(t)) x.ex = true;
  if (/kill a friendly unit/i.test(t)) x.kill = true;
  if (/discard a spell/i.test(t)) x.disc = 'Spell'; else if (/discard 1/i.test(t)) x.disc = 'any';
  if (n(/recycle (\d+)/i)) x.rec = n(/recycle (\d+)/i);
  if (n(/spend (\d+) XP/i)) x.xp = n(/spend (\d+) XP/i);
  if (/ or exhaust a friendly unit/i.test(t)) x.orEx = true;
  const or = /^((?::rb_\w+:)+) or ((?::rb_\w+:)+)/.exec(t.trim()); if (or) x.or = parseCost(or[2]);
  return Object.keys(x).length ? x : null;
}
function kwCost(text, k) {
  const m = new RegExp(String.raw`\[${k}\]\s*(?:—\s*)?((?::rb_(?:energy_\d+|rune_\w+):)+)`).exec(text || '');
  return m ? parseCost(m[1]) : null;
}
// printed cost of a card: Energy + one Power of its domains per power symbol ([C]); domainless = any
function cardCost(d, accel) {
  const doms = domOf(d), P = () => (doms.length ? doms : null);
  const c = { e: (d.energy || 0) + (accel ? 1 : 0), p: Array.from({ length: (d.power || 0) + (accel ? 1 : 0) }, P) };
  return c;
}
const sumCost = (...cs) => cs.filter(Boolean).reduce((a, c) => ({ e: a.e + c.e, p: [...a.p, ...c.p] }), { e: 0, p: [] });
// Plan a payment. runes: [{iid, ex, dom}]; pool: {e, p:[domain|'any']}.
// Power: pool first, then recycle matching runes (exhausted ones first). Energy: pool, then exhaust ready runes.
// Returns {ex:[iid], rc:[iid], usedE, usedP:[pool indices]} or null.
function planCost(runes, pool, cost) {
  const ok = (set, dom) => !set || dom === 'any' || set.includes(dom);
  const usedP = [], rc = [];
  // most constrained power symbols first
  const req = cost.p.slice().sort((a, b) => (a ? a.length : 9) - (b ? b.length : 9));
  for (const set of req) {
    const i = (pool ? pool.p : []).findIndex((d, k) => !usedP.includes(k) && ok(set, d));
    if (i >= 0) { usedP.push(i); continue; }
    const r = runes.filter(r => !rc.includes(r.iid) && ok(set, r.dom)).sort((a, b) => (b.ex ? 1 : 0) - (a.ex ? 1 : 0))[0];
    if (!r) return null;
    rc.push(r.iid);
  }
  let needE = cost.e;
  const usedE = Math.min(pool ? pool.e : 0, needE); needE -= usedE;
  // a rune recycled for power can first be exhausted for energy (exhaust, then recycle)
  const left = runes.filter(r => !r.ex);
  if (left.length < needE) return null;
  // runes being recycled anyway first, then the most common domain (keep the rare ones for later power)
  const cnt = {}; for (const r of left) cnt[r.dom] = (cnt[r.dom] || 0) + 1;
  left.sort((a, b) => rc.includes(b.iid) - rc.includes(a.iid) || cnt[b.dom] - cnt[a.dom]);
  return { ex: left.slice(0, needE).map(r => r.iid), rc, usedE, usedP };
}
// legacy helper used by the AI: plan a card's printed cost (+ extra energy/power of its domains) from runes only
function planPay(runes, card, extraE = 0, extraP = 0) {
  const doms = domOf(card);
  const c = cardCost(card); c.e += extraE; for (let i = 0; i < extraP; i++) c.p.push(doms.length ? doms : null);
  return planCost(runes, null, c);
}

// Combat damage assignment: lethal damage in order, Tanks first, then the easiest kills.
// units: [{dmg, stun, tank, backline}] mutable; hp(u) = effective might in this role.
// Lethal damage is the unit's Might, at least 1 (a 0 Might unit needs 1). Tank first, Backline last.
const lethal = (u, hp) => Math.max(1, hp(u));
// ord: the assigning player's kill order (unit iids); Tank still first and Backline last, unlisted units after,
// cheapest to kill first. Each unit gets lethal damage before the next one gets any
function assign(dmg, units, hp, ord) {
  const rank = u => (u.tank ? 0 : u.backline ? 2 : 1), at = u => { const i = (ord || []).indexOf(u.c && u.c.iid); return i < 0 ? 1e3 : i; };
  const order = units.slice().sort((a, b) => rank(a) - rank(b) || at(a) - at(b) || (lethal(a, hp) - a.dmg) - (lethal(b, hp) - b.dmg));
  for (const u of order) {
    if (dmg <= 0) break;
    const need = lethal(u, hp) - u.dmg;
    if (need <= 0) continue;
    const give = Math.min(dmg, need);
    u.dmg += give; dmg -= give;
  }
}
// Resolve one combat. A = attackers, D = defenders. Returns {deadA, deadD} (mutates dmg).
function combat(A, D, hpA, hpD, ordA, ordD) { // ordA: the attacker's kill order among D, ordD: the defender's among A
  const dA = A.filter(u => !u.stun).reduce((t, u) => t + hpA(u), 0);
  const dD = D.filter(u => !u.stun).reduce((t, u) => t + hpD(u), 0);
  assign(dA, D, hpD, ordA);
  assign(dD, A, hpA, ordD);
  return { deadA: A.filter(u => u.dmg >= lethal(u, hpA)), deadD: D.filter(u => u.dmg >= lethal(u, hpD)) };
}

// "Play two 3 :rb_might: Mech unit tokens to your base." -> [{kind:'token', name, n, ready, ex, here}]
// Only base / "here" / unspecified locations are automatic; "to a battlefield" / "there" stay manual.
const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5 };
function tokensIn(text) {
  const out = [], re = /\bplays? (a|an|one|two|three|four|five|\d+) (ready )?(?:\d+ :rb_might: )?(Recruit|Mech|Sand Soldier|Bird|Sprite|Gold|Bomb|Tentacle|Shadow Clone) (?:unit|gear) tokens?((?: with +\S*(?: and +\[\S*)*)?)( exhausted)?( (?:to|into|in|at) your base| here| to a battlefield| to a single battlefield| there)?/gi;
  let m;
  while ((m = re.exec(text || ''))) {
    const loc = (m[6] || '').trim();
    if (/battlefield|there/.test(loc)) continue;
    const name = m[3].toLowerCase().replace(/\b\w/g, x => x.toUpperCase());
    out.push({ kind: 'token', who: 'self', name, n: NUM[m[1].toLowerCase()] || +m[1] || 1, ready: !!m[2], ex: !!m[5], here: loc === 'here' });
  }
  return out;
}
// Deathknell effects: draw is handled by kw().deathDraw; tokens here.
const deathTokens = text => { const m = /\[Deathknell\][^A-Za-z]*([^.]*\.)/.exec(text || ''); return m && !/\bif\b|\bmay\b/i.test(m[1]) ? tokensIn(m[1]) : []; };
// Tokens with no card in the official gallery: their art comes from the riftbound.org card database (drawn if it fails).
const SYNTH_TOKENS = [
  { id: 'tok-mech', name: 'Mech', might: 3, tags: ['Mech'], img: 'https://riftbound.org/storage/cards/ven/ven-t03.webp' },
  { id: 'tok-sand-soldier', name: 'Sand Soldier', might: 2, tags: ['Sand Soldier'], img: 'https://riftbound.org/storage/cards/sfd/sfd-t02.webp' },
  { id: 'tok-tentacle', name: 'Tentacle', might: 1, tags: ['Bilgewater'], img: 'https://riftbound.org/storage/cards/ven/ven-t06.webp' },
  { id: 'tok-shadow-clone', name: 'Shadow Clone', might: 0, tags: [], img: 'https://riftbound.org/storage/cards/ven/ven-t05.webp' },
  { id: 'tok-bomb', name: 'Bomb', type: 'Gear', might: null, tags: [], img: 'https://riftbound.org/storage/cards/rad/rad-t02.webp' },
  // fallbacks only: the official Recruit / Bird / Sprite / Gold cards are used when present
  { id: 'tok-recruit', name: 'Recruit', might: 1, tags: [] },
  { id: 'tok-bird', name: 'Bird', might: 1, tags: ['Bird'], text: '[Deflect]' },
  { id: 'tok-sprite', name: 'Sprite', might: 3, tags: [], text: '[Temporary]' },
  { id: 'tok-gold', name: 'Gold', type: 'Gear', might: null, tags: [], text: 'Kill this, :rb_exhaust:: [Reaction] — [Add] :rb_rune_rainbow:.' },
].map(c => ({ type: 'Unit', supertype: 'Token', domain: [], energy: null, power: null, text: '', img: '', rarity: 'Token', set: 'TOK', code: c.id, alt: false, landscape: false, ...c }));

// Activated abilities "<cost>, :rb_exhaust:: <effect>" (units, gear, legends). Costs other than Energy / Power /
// exhausting / killing this / spending XP are left to the player (the AI doesn't use those).
const abilCache = new Map();
function abilities(card) {
  const text = card.text || '';
  if (abilCache.has(text)) return abilCache.get(text);
  const out = [];
  const t = text.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ');
  const re = /((?:\[[^\]]*\](?:\[(?:>|&gt;)\])?\s*(?:—\s*)?)*)((?:[^.:\]]|:rb_\w+:)*?:rb_exhaust:)\s*:\s*((?:\[(?:Reaction|Action)\][^—]*—\s*)?)([^.]*\.(?:\s*(?:Then|It)\b[^.]*\.)*)/g;
  let m;
  while ((m = re.exec(t))) {
    const head = m[1] + m[3], costTxt = m[2], effect = m[4].trim();
    if (/\[Empowered\]/.test(m[1])) continue; // only while empowered: left to the player
    const lv = /\[Level (\d+)\]/.exec(m[1]);
    const cost = parseCost(costTxt);
    const fx = playFx({ type: 'Spell', name: (card.name || '') + '@' + out.length, text: effect });
    out.push({
      i: out.length, text: effect, cost, fx,
      kill: /Kill this/i.test(costTxt), xp: +((/Spend (\d+) XP/i.exec(costTxt) || [])[1] || 0),
      other: /Recycle|Discard|Exhaust (?:a|an|another)|Banish|Disempower|Return/i.test(costTxt), payOther: /^Discard 1,/i.test(costTxt.trim()) ? 'discard1' : null,
      reaction: /\[Reaction\]/.test(head), action: /\[Action\]/.test(head), level: lv ? +lv[1] : 0,
    });
  }
  // abilities without :rb_exhaust: ("Recycle 1 from your trash: ...", "Kill this: ...", ":rb_energy_1:: ..."): the card is not exhausted
  const re2 = /(?:^|[.\]—]\s*)((?:Recycle \d+ from your trash|Kill this|Discard \d+|Spend \d+ XP|:rb_(?:energy_\d+|rune_\w+):)(?:,?\s*(?:Recycle \d+ from your trash|Kill this|Discard \d+|Spend \d+ XP|:rb_(?:energy_\d+|rune_\w+):))*)\s*:\s+((?:\[(?:Reaction|Action)\]\s*—\s*)?)([^.]*\.(?:\s*(?:Then|It)\b[^.]*\.)*)/g;
  while ((m = re2.exec(t))) {
    const costTxt = m[1], effect = m[3].trim();
    out.push({
      i: out.length, text: effect, cost: parseCost(costTxt), fx: playFx({ type: 'Spell', name: (card.name || '') + '@' + out.length, text: effect }), noEx: true,
      kill: /Kill this/i.test(costTxt), xp: +((/Spend (\d+) XP/i.exec(costTxt) || [])[1] || 0), other: /Recycle|Discard/i.test(costTxt), payOther: /Recycle 1/i.test(costTxt) ? 'recycle1' : /Discard 1/i.test(costTxt) ? 'discard1' : null,
      reaction: /\[Reaction\]/.test(m[2]), action: /\[Action\]/.test(m[2]), level: 0,
    });
  }
  // "Spend my buff: ..." (Sett, Brawler; Udyr, Wildman): the unit's buff is the cost, it is not exhausted
  const re3 = /(?:^|[.\]—]\s*)Spend my buff:\s+((?:\[(?:Reaction|Action)\]\s*—\s*)?)([^.]*\.(?:\s*(?:Then|It)\b[^.]*\.)*)/g;
  while ((m = re3.exec(t))) {
    const effect = m[2].trim();
    out.push({ i: out.length, text: effect, cost: { e: 0, p: [] }, fx: playFx({ type: 'Spell', name: (card.name || '') + '@' + out.length, text: effect }), noEx: true, spendBuff: true,
      kill: false, xp: 0, other: false, payOther: null, reaction: /\[Reaction\]/.test(m[1]), action: /\[Action\]/.test(m[1]), level: 0 });
  }
  const ov = LEGEND_AB[card.name], fl = AB_FLAGS[card.name];
  const res = ov ? ov.map((o, i) => ({ i, kill: false, xp: 0, other: false, reaction: false, action: false, level: 0, ...o }))
    : fl ? out.map((a, i) => ({ ...a, ...(fl[i] || {}) })) : out;
  for (const a of res) if (ov) CARD_FX[card.name + '@' + a.i] = a.fx; // the AI plans abilities through playFx(name@i)
  abilCache.set(text, res);
  return res;
}
// Static Might bonuses: "Your units have +1 :rb_might:", "Other friendly units have +1 :rb_might: here.",
// "Your Mechs have +1 :rb_might:", "Your token units have +1", battlefields "Units here have +1".
const auraCache = new Map();
function auras(card) {
  const t = (card.text || '').replace(/\([^)]*\)/g, '');
  if (auraCache.has(t)) return auraCache.get(t);
  const out = [];
  for (const sent of t.split(/(?<=\.)\s+/)) {
    if (/\[Empowered\]|\bif\b|\bwhile\b/i.test(sent)) continue;
    const lv = /\[Level (\d+)\]/.exec(sent);
    let m;
    if ((m = /\b(Your|Other friendly|Friendly|Champion) (units|([A-Z][\w']*?)s|token units)( here)? have \+(\d+) :rb_might:( here)?/.exec(sent)))
      out.push({ n: +m[5], who: m[1] === 'Champion' ? 'any' : 'mine', notSelf: m[1] === 'Other friendly', here: !!(m[4] || m[6]), tag: m[3] && m[2] !== 'units' ? m[3] : null, token: m[2] === 'token units', champion: m[1] === 'Champion', level: lv ? +lv[1] : 0 });
    else if ((m = /^\s*Units here have \+(\d+) :rb_might:/.exec(sent))) out.push({ n: +m[1], who: 'any', here: true, level: 0 });
  }
  auraCache.set(t, out);
  return out;
}
// Battlefield abilities, by event: conquer / hold (the player who conquers or holds), defend (the defender),
// combat (the attacker), begin (start of the turn of a player with units here), beginAll (start of every turn),
// firstBegin (each player's first turn), hide (a card hidden here). 'may': optional, asked to the player
// (cond: when it can be used, pay: its cost, ai: false = the AI declines).
const SELF = o => ({ who: 'self', ...o });
const MAY = (text, fx, o = {}) => SELF({ kind: 'may', text, fx, ...o });
// Champion units whose abilities the generic parser can't read, by event (replaces the parsed triggers of that card).
// Events fired by game.js besides attack / defend / conquer / hold / move / winCombat / playSpell / allyDies / deathknell:
// begin (start of my turn), endTurn, enemyDies (an enemy unit dies), enemyDiesHere, discard (you discard), playToken,
// hide (you hide a card), playHidden (you play a card from face down), secondCard, oppTurnPlay (you play a card on an
// opponent's turn), firstWin (first combat won this turn), dieCombat, exhausted, otherExhausted, readied, allyMighty,
// showdown (a showdown begins here), oppMoves (an opponent moves to a battlefield other than mine), move1 / move2 /
// move3 (n-th move this turn), moveFrom (the location I left), attach (an Equipment is attached to me).
// once: once per turn. cond: see mayCond (game.js). needEmp: only while Empowered.
const ME = o => T(o.op, { side: 'friendly', self: true, ...o });
const ATK_DEF = fx => ({ attack: fx, defend: fx });
const CHAMP_FX = {
  'Jayce, Brilliant Inventor': { playGear: [T('ready', { unitOrGear: 99, exOnly: true, notSelf: true, opt: true, cond: 'firstGear' })] },
  'Gentle Gemdragon': { playUnit: [{ who: 'self', kind: 'readyRunes', n: 2, cond: 'ctxDragon' }] },
  'Mordekaiser, Dominating': { attack: [MAY('Défausser 1 carte pour détruire une unité ou un équipement ?', [SELF({ kind: 'discard', n: 1 }), T('kill', { unitOrGear: 99 })], { cond: 'hand' })] },
  'Mel, Defiant Soul': { empowered: [T('hand', { side: 'enemy', where: 'bf', max: 3, banishMax: 3 })] },
  'Vex, Mocking': { stunEnemy: [MAY('Déplacer Vex sur le champ de bataille de l’unité étourdie ?', [SELF({ kind: 'moveToCtx' })], { ai: false, cond: 'ctxAtBf' })] },
  'Akali, Brash': { move1: [SELF({ kind: 'add', cost: { e: 1, p: [null] } })], move2: [SELF({ kind: 'anvil' })] },
  'Akali, Deadly Weapon': { move: [T('dmg', { n: 1, nEmp: 2, where: 'bf', opt: true })] },
  'Ambessa, Respected and Feared': { attack: [T('kill', { side: 'enemy', where: 'here', lessThanSrc: true, needEmp: true })] },
  'Aphelios, Exalted': { attach: [SELF({ kind: 'mode', n: 1, unique: true, opts: [
    { label: 'Redresser 2 runes', fx: [SELF({ kind: 'readyRunes', n: 2 })] },
    { label: 'Canaliser 1 rune épuisée', fx: [SELF({ kind: 'channel', n: 1, ex: true })] },
    { label: 'Buffer une unité alliée', fx: [SELF({ kind: 'buff' })] }] })] },
  'Azir, Sovereign': { attack: [MAY('Déplacer vos jetons unités sur ce champ de bataille ?', [SELF({ kind: 'tokensHere' })], { cond: 'tokensElsewhere' })] },
  'Blitzcrank, Impassive': { hold: [SELF({ kind: 'meHand' })] },
  'Darius, Trifarian': { secondCard: [ME({ op: 'might', n: 2 }), ME({ op: 'ready' })] },
  'Diana, Lunari': { showdown: [MAY('Payer 1 énergie : Predict, puis révéler la carte du dessus (un sort va en main) ?', [SELF({ kind: 'predict', n: 1 }), SELF({ kind: 'ravenbloom' })], { pay: { e: 1, p: [] } })] },
  'Dr. Mundo, Expert': { begin: [SELF({ kind: 'recycleTrash', n: 3 })] },
  'Draven, Vanquisher': { winCombat: [SELF({ kind: 'token', name: 'Gold', n: 1, ex: true })], ...ATK_DEF([MAY('Payer 1 puissance Fury pour +2 force ce tour ?', [ME({ op: 'might', n: 2 })], { pay: { e: 0, p: [['Fury']] } })]) },
  'Draven, Audacious': { firstWin: [SELF({ kind: 'scorePt', once: true })], dieCombat: [{ who: 'opp', kind: 'scorePt' }] },
  'Evelynn, In Control': { hold: [SELF({ kind: 'scorePt', cond: 'hiddenMineHere' })] },
  'Evelynn, Consuming': { playHidden: [ME({ op: 'ready' }), ME({ op: 'might', n: 1 })] },
  'Fiora, Worthy': { allyMighty: [MAY('Payer 1 puissance Order pour redresser l’unité devenue Mighty ?', [SELF({ kind: 'readyIid' })], { pay: { e: 0, p: [['Order']] }, cond: 'iidEx' })] },
  'Illaoi, Prophet of the Great Kraken': { conquer: [SELF({ kind: 'token', name: 'Tentacle', n: 1 })], hold: [SELF({ kind: 'token', name: 'Tentacle', n: 1 })] },
  'Irelia, Fervent': { readied: [ME({ op: 'might', n: 1 })], chosen: [ME({ op: 'might', n: 1 })] }, // "When you choose or ready me"
  'Ivern, Friend to All': { conquer: [SELF({ kind: 'scorePt', cond: 'fourTags' })], hold: [SELF({ kind: 'scorePt', cond: 'fourTags' })] },
  'Jarvan IV, Martial Paragon': { conquer: [SELF({ kind: 'channel', n: 1, ex: true, cond: 'deployHere' })] },
  'Jarvan IV, Royal Heir': { attack: [T('moveTo', { side: 'friendly', to: 'here', opt: true, notHere: true })] },
  'Jax, Unrelenting': { attach: [MAY('Payer 1 énergie pour piocher 1 ?', [SELF({ kind: 'draw', n: 1 })], { pay: { e: 1, p: [] } })] },
  'Jayce, Hammer in Hand': { readied: [SELF({ kind: 'mode', n: 1, opts: [
    { label: '[Assault 2] ce tour', fx: [ME({ op: 'assault', n: 2 })] },
    { label: '[Deflect 2] ce tour', fx: [ME({ op: 'kwTurn', kwk: 'deflect' })] },
    { label: '[Ganking] ce tour', fx: [ME({ op: 'kwTurn' })] }] })] },
  'Jinx, Rebel': { discard: [ME({ op: 'ready' }), ME({ op: 'might', n: 1 })] },
  "Kai'Sa, Evolutionary": { conquer: [SELF({ kind: 'pick', from: 'trash', filter: { types: ['Spell'], ltPts: true }, then: 'playFree', recycle: true, payPower: true })] },
  'Katarina, Reckless': { hide: [ME({ op: 'ready' })], playHidden: [T('dmg', { n: 2, side: 'enemy' })] },
  "K'Sante, Dauntless": ATK_DEF([T('shield', { n: 'shield', side: 'friendly', where: 'here' })]),
  "Kha'Zix, Evolving Hunter": { attack: [MAY('Dépenser 3 XP pour infliger ma force à une unité ennemie ici ?', [SELF({ kind: 'xp', n: -3 }), T('dmg', { n: 'srcMight', side: 'enemy', where: 'here' })], { cond: 'xp3' })] },
  "Kha'Zix, Mutating Horror": ATK_DEF([ME({ op: 'might', n: 2, cond: 'enemyAlone' }), SELF({ kind: 'xp', n: 2, cond: 'enemyAlone' })]),
  'Lillia, Fae Fawn': { moveFrom: [SELF({ kind: 'token', name: 'Sprite', n: 1, here: true, tmp: true })] },
  'Lillia, Protector of Dreams': { playToken: [ME({ op: 'might', n: 1 })] },
  'Lucian, Gunslinger': { attack: [T('dmg', { n: 'srcAssault', side: 'enemy', where: 'here' })] },
  'Lux, Illuminated': { playSpell: [ME({ op: 'might', n: 3, cond: 'cost5' })] },
  'Miss Fortune, Captain': { move1: [T('ready', { side: 'friendly', notSelf: true, exOnly: true, opt: true })] },
  'Nami, Headstrong': { hold: [SELF({ kind: 'namiNext' })] },
  'Nasus, Guardian of Knowledge': { enemyDiesHere: [SELF({ kind: 'channel', n: 1, ex: true, once: true })] },
  'Pyke, Returned': { enemyDies: [SELF({ kind: 'token', name: 'Gold', n: 1, ex: true, once: true, cond: 'selfAtBf' })] },
  'Qiyana, Victorious': { conquer: [SELF({ kind: 'mode', n: 1, opts: [{ label: 'Piocher 1', fx: [SELF({ kind: 'draw', n: 1 })] }, { label: 'Canaliser 1 rune épuisée', fx: [SELF({ kind: 'channel', n: 1, ex: true })] }] })] },
  "Rek'Sai, Swarm Queen": { attack: [MAY('Révéler les 2 cartes du dessus de votre deck et en jouer une ?', [SELF({ kind: 'pick', from: 'top', n: 2, then: 'playPaid' })])] },
  'Rell, Magnetic': { attack: [SELF({ kind: 'pick', from: 'hand', filter: { types: ['Gear'], maxE: 2, equip: true }, then: 'playFree', attachSrc: true })] },
  'Renekton, Rage Fueled': { attack: [SELF({ kind: 'aoeEnemyHere', n: 2, cond: 'runes<=4' })] },
  'Riven, Broken Blade': { exhausted: [{ who: 'self', kind: 'mode', n: 1, turnUnique: true, opts: [ // "choose one that hasn't been chosen this turn"
    { label: 'Buffer Riven', fx: [SELF({ kind: 'buff', me: true })] },
    { label: 'Dépenser son buff : étourdir une unité ennemie', needBuff: true, fx: [SELF({ kind: 'spendBuff', me: true }), T('stun', { side: 'enemy' })] },
    { label: 'Dépenser son buff : redresser Riven', needBuff: true, fx: [SELF({ kind: 'spendBuff', me: true }), T('ready', { self: true })] }] }] },
  'Riven, Deserter': { otherExhausted: [ME({ op: 'might', n: 1 })] },
  'Riven, Shattered': { attack: [T('dmg', { n: 'perEquip2', side: 'enemy', where: 'here' })] },
  'Rumble, Hotheaded': { conquer: [{ who: 'self', kind: 'may', cond: 'rumble', text: 'Recycler une autre unité alliée pour jouer un Mech de votre défausse (coût réduit de sa force) ?', fx: [T('deck', { side: 'friendly', notSelf: true, store: true }), { who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'], tags: ['Mech'] }, then: 'playDisc', disc: 'stored' }] }] },
  'Seraphine, Not Alone': { exhausted: [SELF({ kind: 'token', name: 'Recruit', n: 1 })] },
  'Shen, Scourge of Shadows': { hold: [SELF({ kind: 'draw', n: 1, cond: 'oneOtherHere' })] },
  'Shen, Leader of the Kinkou Order': { hold: [SELF({ kind: 'scorePt', cond: 'oneOtherHere' })] },
  'Sivir, Ambitious': { conquer: [T('dmg', { n: 'excess', side: 'enemy', opt: true, cond: 'excess5' })] },
  'Sona, Harmonious': { endTurn: [SELF({ kind: 'readyRunes', n: 4, cond: 'selfAtBf' })] },
  'Swain, Visionary': { conquer: [SELF({ kind: 'scorePt', cond: 'swain' })] },
  'Teemo, Strategist': { defend: [SELF({ kind: 'teemoReveal' })] },
  'Tryndamere, Barbarian': { conquer: [SELF({ kind: 'scorePt', cond: 'excess5' })] },
  'Twisted Fate, Gambler': { attack: [SELF({ kind: 'tfRune' })] },
  'Vayne, Hunter': { conquer: [MAY('Payer 1 énergie pour reprendre Vayne en main ?', [SELF({ kind: 'meHand' })], { pay: { e: 1, p: [] }, ai: false })] },
  'Viktor, Innovator': { oppTurnPlay: [SELF({ kind: 'token', name: 'Recruit', n: 1 })] },
  'Viktor, Leader': { allyDies: [SELF({ kind: 'token', name: 'Recruit', n: 1, cond: 'deadNotRecruit' })] },
  'Volibear, Furious': { attack: [1, 2, 3, 4, 5].map(() => T('dmg', { n: 1, side: 'enemy', where: 'here' })) },
  'Volibear, Imposing': { oppMoves: [SELF({ kind: 'draw', n: 1 })] },
  'Warwick, Hunter': { attack: [SELF({ kind: 'killDamagedHere' })] },
  'Yasuo, Windrider': { move3: [SELF({ kind: 'scorePt' })] },
  'Yone, Blademaster': { conquer: [T('dmg', { n: 'srcMight', side: 'enemy', where: 'base', cond: 'wasOpen' })] },
  'Yuumi, Magical Cat': ATK_DEF([T('might', { n: 3, side: 'friendly', where: 'here', notSelf: true, tank: true })]),
  'Ziggs, Explosive': { defend: [MAY('Tuer un de vos équipements pour +2 force ce tour ?', [T('kill', { side: 'friendly', gear: true }), ME({ op: 'might', n: 2 })], { cond: 'anyGearMine' })] },
};
CARD_FX['Sett, Brawler'] = [{ kind: 'buff', me: true }]; // "When I'm played ..., buff me"
// Champion statics read by game.js (might, keywords, combat): see champMight / champKw there.

const BF_FX = {
  'Zaun Warrens': { conquer: [SELF({ kind: 'discard', n: 1 }), SELF({ kind: 'draw', n: 1 })] },
  'Seat of Power': { conquer: [SELF({ kind: 'draw', n: 0, per: 'bfCtrlOther' })] },
  'Sigil of the Storm': { conquer: [SELF({ kind: 'recycleRune' })] },
  'Minefield': { conquer: [SELF({ kind: 'burn', n: 2 })] },
  'Ruined Monastery': { conquer: [MAY('Défausser 1 carte et canaliser 1 rune épuisée ?', [SELF({ kind: 'discard', n: 1 }), SELF({ kind: 'channel', n: 1, ex: true })], { cond: 'hand' })] },
  "Targon's Peak": { conquer: [SELF({ kind: 'readyRunesEnd', n: 2 })] },
  'Treasure Hoard': { conquer: [MAY('Payer 1 énergie pour un jeton Gold épuisé ?', [SELF({ kind: 'token', name: 'Gold', n: 1, ex: true })], { pay: { e: 1, p: [] } })] },
  'Hall of Legends': { conquer: [MAY('Payer 1 énergie pour redresser votre légende ?', [SELF({ kind: 'readyLegend' })], { pay: { e: 1, p: [] } })] },
  'Protective Sands': { conquer: [MAY('Payer 1 énergie pour piocher 1 ?', [SELF({ kind: 'draw', n: 1 })], { pay: { e: 1, p: [] }, cond: 'runes<=4' })] },
  'Sunken Temple': { conquer: [MAY('Payer 1 énergie pour piocher 1 ?', [SELF({ kind: 'draw', n: 1 })], { pay: { e: 1, p: [] }, cond: 'mightyHere' })] },
  'Monastery of Hirana': { conquer: [MAY('Dépenser un buff pour piocher 1 ?', [SELF({ kind: 'spendBuff' }), SELF({ kind: 'draw', n: 1 })], { cond: 'buffed' })] },
  'The Candlelit Sanctum': { conquer: [SELF({ kind: 'predict', n: 2 })] },
  'Altar to Unity': { hold: [SELF({ kind: 'token', name: 'Recruit', n: 1 })] },
  'Amateur Recital': { hold: [T('recall', { where: 'bf', opt: true })] },
  'Cosmic Vista': { hold: [SELF({ kind: 'scorePt', cond: 'runeDeckEmpty' })] },
  'Grove of the God-Willow': { hold: [SELF({ kind: 'draw', n: 1 })] },
  'Hallowed Tomb': { hold: [SELF({ kind: 'champBack' })] },
  'Navori Fighting Pit': { hold: [SELF({ kind: 'buff', here: true })] },
  'Power Nexus': { hold: [MAY('Payer 4 puissance pour marquer 1 point ?', [SELF({ kind: 'scorePt' })], { pay: { e: 0, p: [null, null, null, null] } })] },
  "Reckoner's Arena": { hold: [SELF({ kind: 'unitsConquer' })] },
  'Shadow Temple': { hold: [SELF({ kind: 'burn', n: 3 })] },
  'Startipped Peak': { hold: [MAY('Canaliser 1 rune épuisée ?', [SELF({ kind: 'channel', n: 1, ex: true })])] },
  'The Papertree': { hold: [SELF({ kind: 'channel', n: 1, ex: true }), { who: 'opp', kind: 'channel', n: 1, ex: true }] },
  'The Grand Plaza': { hold: [SELF({ kind: 'winIf', units: 7 })] },
  "Reaver's Row": { defend: [T('recall', { side: 'friendly', where: 'here', opt: true })] },
  "Emperor's Dais": { conquer: [MAY('Payer 1 énergie : renvoyer une de vos unités ici dans votre main et jouer un Sand Soldier (2) ici ?', [T('hand', { side: 'friendly', where: 'here' }), SELF({ kind: 'token', name: 'Sand Soldier', n: 1, here: true })], { pay: { e: 1, p: [] }, cond: 'unitsHere', ai: false })] },
  "Firelights' Hideout": { conquer: [SELF({ kind: 'accelNext' })] },
  'Trapping Grounds': { conquer: [SELF({ kind: 'token', name: 'Bird', n: 1, cond: 'excess3' })] },
  'Veiled Temple': { conquer: [T('ready', { gear: true, side: 'friendly', exOnly: true, opt: true, detachAsk: true })] },
  'The Academy': { hold: [SELF({ kind: 'academy' })] },
  'Vaults of Helia': { hold: [SELF({ kind: 'vaults' })] },
  // events below: unitDies (a unit of p died here), bounce (a unit here went back to p's hand), playUnit / playUnitFirst /
  // playHereFirst (p played a unit / a unit or gear here), playSpell (p played a spell), chooseFriendly (p's spell chose a unit here)
  'Black Rose Sanctum': { unitDies: [SELF({ kind: 'token', name: 'Recruit', n: 1 })] },
  "Ripper's Bay": { bounce: [MAY('Payer 1 énergie pour canaliser 1 rune épuisée ?', [SELF({ kind: 'channel', n: 1, ex: true })], { pay: { e: 1, p: [] } })] },
  'Star Spring': { playUnitFirst: [T('recall', { side: 'friendly', where: 'here', opt: true })] },
  'Rakelstake': { playHereFirst: [SELF({ kind: 'predict', n: 1 })] },
  'Valley of Idols': { playUnit: [MAY('Payer 1 énergie pour buffer l’unité jouée ?', [SELF({ kind: 'buff', me: true })], { pay: { e: 1, p: [] } })] },
  'Abandoned Hall': { playSpell: [T('might', { n: 1, side: 'friendly', where: 'here', opt: true, cond: 'unitsHere' })] },
  'Forgotten Library': { playSpell: [SELF({ kind: 'predict', n: 1, cond: 'ctrlSpent4' })] },
  'The Dreaming Tree': { chooseFriendly: [SELF({ kind: 'draw', n: 1 })] },
  'Durand Memorial': { defend: [T('shield', { n: 0, tank: true, side: 'friendly', where: 'here' })] },
  'Fortified Position': { defend: [T('shield', { n: 2, side: 'friendly', where: 'here' })] },
  'Ravenbloom Conservatory': { defend: [SELF({ kind: 'ravenbloom' })] },
  'Threshold of the Gray': { combat: [SELF({ kind: 'add', cost: { e: 1, p: [] } }), { who: 'opp', kind: 'add', cost: { e: 1, p: [] } }] },
  'Frozen Fortress': { beginAll: [SELF({ kind: 'aoeHere', n: 1 })] },
  'Dusk Rose Lab': { begin: [MAY('Détruire une de vos unités ici pour piocher 1 ?', [T('kill', { side: 'friendly', where: 'here' }), SELF({ kind: 'draw', n: 1 })], { cond: 'unitsHere', ai: false })] },
  'Obelisk of Power': { firstBegin: [SELF({ kind: 'channel', n: 1 })] },
  "The Arena's Greatest": { firstBegin: [SELF({ kind: 'scorePt' })] },
  "Bandle Scouts' Academy": { hide: [SELF({ kind: 'token', name: 'Gold', n: 1, ex: true })] },
};

// Legends' passive abilities, by event (the legend's player): conquer, hold, winCombat, endTurn, begin, playSpell,
// playUnit, playHidden, stunEnemy, enemyDies. exMe: "you may exhaust me" (asked, the legend must be ready).
const LMAY = (text, fx, o = {}) => ({ who: 'self', kind: 'may', text, fx, exMe: true, ...o });
const LEGEND_FX = {
  'Rengar, Pridestalker': { playUnit: [T('might', { n: 1 })] },
  "Rek'Sai, Void Burrower": { conquer: [LMAY('Épuiser Rek\'Sai pour révéler les 2 cartes du dessus et en jouer une ?', [{ who: 'self', kind: 'pick', from: 'top', n: 2, then: 'playPaid' }])] },
  'Garen, Might of Demacia': { conquer: [{ who: 'self', kind: 'draw', n: 2, cond: 'units4here' }] },
  'Irelia, Blade Dancer': { conquer: [{ who: 'self', kind: 'may', text: 'Payer 1 énergie pour redresser Irelia ?', pay: { e: 1, p: [] }, cond: 'legendEx', fx: [{ who: 'self', kind: 'readyLegend' }] }] },
  'LeBlanc, Deceiver': { conquer: [LMAY('Défausser 1 carte et épuiser LeBlanc pour copier une unité ici ?', [{ who: 'self', kind: 'discard', n: 1 }, { who: 'self', kind: 'reflectHere' }], { cond: 'handUnitsHere' })],
    hold: [LMAY('Défausser 1 carte et épuiser LeBlanc pour copier une unité ici ?', [{ who: 'self', kind: 'discard', n: 1 }, { who: 'self', kind: 'reflectHere' }], { cond: 'handUnitsHere' })] },
  'Vex, Gloomist': { hold: [LMAY('Épuiser Vex pour piocher 1 ?', [{ who: 'self', kind: 'draw', n: 1 }])] },
  'Renata Glasc, Chem-Baroness': { hold: [LMAY('Épuiser Renata pour un jeton Gold épuisé ?', [{ who: 'self', kind: 'token', name: 'Gold', n: 1, ex: true }])] },
  'Poppy, Keeper of the Hammer': { hold: [{ who: 'self', kind: 'xp', n: 1 }] },
  'Draven, Glorious Executioner': { winCombat: [{ who: 'self', kind: 'draw', n: 1 }] },
  "Kha'Zix, Voidreaver": { winCombat: [{ who: 'self', kind: 'xp', n: 1 }] },
  'Annie, Dark Child': { endTurn: [{ who: 'self', kind: 'readyRunes', n: 2 }] },
  'Jinx, Loose Cannon': { begin: [{ who: 'self', kind: 'draw', n: 1, cond: 'hand<=1' }] },
  'Lux, Lady of Luminosity': { playSpell: [{ who: 'self', kind: 'draw', n: 1, cond: 'cost5' }] },
  'Nasus, Curator of the Sands': { playUnit: [LMAY('Épuiser Nasus pour redresser 2 runes ?', [{ who: 'self', kind: 'readyRunes', n: 2 }], { cond: 'cost7' })] },
  'Volibear, Relentless Storm': { playUnit: [LMAY('Épuiser Volibear pour canaliser 1 rune épuisée ?', [{ who: 'self', kind: 'channel', n: 1, ex: true }], { cond: 'mightyPlayed' })] },
  "Evelynn, Agony's Embrace": { playHidden: [{ who: 'self', kind: 'seq', cond: 'oncePerTurn', fx: [{ who: 'self', kind: 'draw', n: 1 }, { who: 'self', kind: 'discard', n: 1, cond: 'notMyTurn' }] }] },
  'Leona, Radiant Dawn': { stunEnemy: [{ who: 'self', kind: 'buff' }] },
  'Sivir, Battle Mistress': { enemyDies: [{ who: 'self', kind: 'readyLegend' }],
    recycleRune: [LMAY('Épuiser Sivir pour un jeton Gold épuisé ?', [{ who: 'self', kind: 'token', name: 'Gold', n: 1, ex: true }])] },
  'Ivern, Green Father': { conquer: [LMAY('Épuiser Ivern pour remplacer ce champ de bataille par Brush ?', [{ who: 'self', kind: 'brush' }])],
    hold: [LMAY('Épuiser Ivern pour remplacer ce champ de bataille par Brush ?', [{ who: 'self', kind: 'brush' }])] },
  'Jarvan IV, Exemplar of Demacia': { playGear: [LMAY('Épuiser Jarvan et payer 1 puissance pour déplacer une unité alliée ?', [T('moveTo', { side: 'friendly' })], { pay: { e: 0, p: [null] }, cond: 'deployGear' })] },
  'Fiora, Grand Duelist': { becomeMighty: [LMAY('Épuiser Fiora pour canaliser 1 rune épuisée ?', [{ who: 'self', kind: 'channel', n: 1, ex: true }])] },
  'Jhin, Virtuoso': { playSpell: [{ who: 'self', kind: 'may', text: 'Bannir ce sort avec Jhin ? (4 sorts bannis : ils vont à la défausse, canaliser 4 runes, piocher 1)', cond: 'spent4', fx: [{ who: 'self', kind: 'jhinMark' }] }] },
  'Sett, The Boss': { conquer: [{ who: 'self', kind: 'readyLegend', cond: 'legendEx' }] },
  'Vi, Piltover Enforcer': { conquer: [LMAY('Épuiser Vi pour redresser une unité ?', [T('ready', { side: 'friendly' })], { cond: 'excess3' })] },
  'Orianna, Lady of Clockwork': { mainStart: [{ who: 'self', kind: 'may', text: 'Payer 1 énergie pour animer un équipement (unité de force = son coût en énergie) ?', pay: { e: 1, p: [] }, cond: 'oriGear', fx: [T('animate', { gear: true, side: 'friendly' })] }] },
  'Yordle, Heart of the Tempest': { playNotHand: [{ who: 'self', kind: 'empowerMe', cond: 'legendNotEmp' }] },
  'Zed, Master of Shadows': { banishOwn: [{ who: 'self', kind: 'empowerMe', cond: 'legendNotEmp' }] },
  'Ambessa, Matriarch of War': { empowerOther: [{ who: 'self', kind: 'empowerMe', cond: 'legendNotEmp' }] },
  "Mel, Soul's Reflection": { empowerOther: [{ who: 'self', kind: 'empowerMe', cond: 'legendNotEmp' }] },
};
// Nasus / Dog: "a unit, gear, or activated ability with Energy cost 7 or more"
LEGEND_FX['Nasus, Curator of the Sands'].playGear = LEGEND_FX['Nasus, Curator of the Sands'].activate = LEGEND_FX['Nasus, Curator of the Sands'].playUnit;
LEGEND_FX['Dog, Curator of the Sands'] = LEGEND_FX['Nasus, Curator of the Sands'];
LEGEND_FX['Irelia, Blade Dancer'].chooseFriendly = [LMAY('Épuiser Irelia et payer 1 puissance pour redresser cette unité ?', [{ who: 'self', kind: 'readyIid' }], { pay: { e: 0, p: [null] }, cond: 'iidEx' })];

// Legends' activated abilities written by hand (Empower / Disempower costs, two choices, conditions).
// needEmp / notEmp: only while (not) Empowered; disemp: "Disempower me" is part of the cost; useIf: a condition;
// costLess: 'temporary' (Lillia: 1 Energy less per friendly unit with [Temporary]).
const EC = (e, p = 0) => ({ e, p: Array(p).fill(null) });
const LEGEND_AB = {
  'Riven, Deserter': [{ text: 'Exhaust a friendly unit: Ready a unit. Use this ability only once each turn.', cost: EC(0), noEx: true, once: true, payFx: true, fx: [T('exMark', { side: 'friendly', readyOnly: true }), T('ready', { exOnly: true })] }],
  'The Zero Drive': [{ text: 'Banish this: Play all units banished with this, ignoring their costs.', cost: { e: 3, p: [['Mind']] }, noEx: true, once: true, fx: [{ who: 'self', kind: 'zeroPlay' }] }],
  'Miss Fortune, Bounty Hunter': [{ text: 'Give a unit [Ganking] this turn.', cost: EC(0), fx: [T('kwTurn')] }],
  'Shen, Eye of Twilight': [{ text: 'Give a friendly unit [Tank] this turn.', cost: EC(0), action: true, fx: [T('shield', { n: 0, tank: true, side: 'friendly' })] }],
  'Yasuo, Unforgiven': [{ text: 'Move a friendly unit to or from its base.', cost: EC(2), fx: [T('moveTo', { side: 'friendly', to: 'toggle' })] }],
  'Jax, Grandmaster at Arms': [
    { text: 'Attach a detached Equipment you control to a unit you control.', cost: EC(1), fx: [T('mark', { gear: true, side: 'friendly', equip: 'detached' }), T('attachMark', { side: 'friendly' })] },
    { text: 'Attach an attached Equipment you control to a unit you control.', cost: EC(0), fx: [T('mark', { gear: true, side: 'friendly', equip: 'attached' }), T('attachMark', { side: 'friendly' })] }],
  "Kha'Zix, Voidreaver": [
    { text: '[Buff] a unit.', cost: EC(0), xp: 1, fx: [{ who: 'self', kind: 'buff' }] },
    { text: 'Move an exhausted friendly unit from a battlefield to its base.', cost: EC(0), xp: 2, fx: [T('moveTo', { side: 'friendly', where: 'bf', exOnly: true, to: 'base' })] }],
  "K'Sante, Pride of Nazumah": [{ text: 'Give a friendly unit [Assault] equal to its [Shield] this turn.', cost: EC(1), fx: [T('assault', { n: 'shield', side: 'friendly' })] }],
  'Teemo, Swift Scout': [{ text: 'Put a Teemo unit you own into your hand from your Champion Zone or the board.', cost: EC(1), fx: [{ who: 'self', kind: 'teemoHome' }] }],
  'Yordle, Heart of the Tempest': [{ text: 'Give a unit [Assault 2] this turn.', cost: EC(0), action: true, disemp: true, fx: [T('assault', { n: 2 })] }],
  'Yordle, Hexplosives Expert': [{ text: 'Play a Bomb gear token to a battlefield.', cost: EC(1, 1), fx: [{ who: 'self', kind: 'token', name: 'Bomb', n: 1 }] }],
  'Akali, Rogue Assassin': [{ text: "If it's your turn, move a friendly unit in a showdown to base and if I'm [Empowered], ready it.", cost: EC(0), action: true, useIf: 'myTurn', fx: [T('moveTo', { side: 'friendly', where: 'combat', to: 'base', readyIfEmp: true })] }],
  'Ekko, Boy Who Shattered Time': [
    { text: 'Empower me.', cost: EC(1), notEmp: true, fx: [{ who: 'self', kind: 'empowerMe' }] },
    { text: 'Reduce the cost of the next unit you play this turn by 2 Energy and 1 Power and give it "Kill me at end of turn."', cost: EC(0), disemp: true, fx: [{ who: 'self', kind: 'unitDisc', e: 2, p: 1 }] }],
  'Jayce, Defender of Tomorrow': [
    { text: 'Ready a gear.', cost: EC(1), fx: [T('ready', { gear: true, side: 'friendly' })] },
    { text: 'Ready 2 gear.', cost: EC(1), needEmp: true, fx: [T('ready', { gear: true, side: 'friendly' }), T('ready', { gear: true, side: 'friendly', distinct: true })] }],
  'Pyke, Bloodharbor Ripper': [{ text: "Return a friendly unit at a battlefield to its owner's hand. Play a Gold gear token exhausted.", cost: EC(1), fx: [T('hand', { side: 'friendly', where: 'bf' }), { who: 'self', kind: 'token', name: 'Gold', n: 1, ex: true }] }],
  'Cursed Sarcophagus': [{ text: 'Play a unit banished with this.', cost: EC(0), fx: [{ who: 'self', kind: 'pick', from: 'banish', filter: { types: ['Unit'], sarco: true }, then: 'playPaid' }] }],
  'Scrutinizing Scope': [{ text: 'Reveal the top card of your Main Deck: the opponent guesses its type; right, recycle it; wrong, draw it.', cost: EC(1), fx: [{ who: 'self', kind: 'scope' }] }],
  'Azir, Emperor of the Sands': [{ text: "Play a 2 Might Sand Soldier unit token to your base. Use only if you've played an Equipment this turn.", cost: EC(1), useIf: 'playedEquip', fx: [{ who: 'self', kind: 'token', name: 'Sand Soldier', n: 1, wm: true }] }],
};
// parsed abilities that only need a flag
const AB_FLAGS = {
  'Maduli the Gatekeeper': [{ useIf: 'weakBf', fx: [T('moveTo', { side: 'friendly', self: true, occ: true, weaker: true })] }],
  'Xerath, Freed': [{ useIf: 'selfAtBf' }],
  'Ultrasoft Poro': [{ useIf: 'selfAtBf' }],
  'Renata Glasc, Mastermind': [{ useIf: 'selfAtBf' }, { useIf: 'selfAtBf' }],
  'Ezreal, Dashing': [{ action: true, fx: [{ who: 'self', kind: 'selfBase' }] }],
  'Lux, Crownguard': [{ fx: [{ who: 'self', kind: 'add', cost: { e: 2, p: [] } }] }],
  'Mordekaiser, Iron Revenant': [{ payFx: true, fx: [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit', 'Gear'] }, then: 'banish', must: true }, { who: 'self', kind: 'add', cost: { e: 0, p: [null] } }] }],
  'Questionable Tome': [{ disemp: true, other: false }],
  'Hextech Disc': [{ disemp: true, other: false }],
  'Ziggs, Explosive': [{ fx: [{ who: 'self', kind: 'bomb', n: 1 }] }],
  // payFx: the first effect is the cost (the player chooses what pays); the ability is unusable when nothing can pay it
  'Assembly Rig': [{ payFx: true, fx: [{ who: 'self', kind: 'pick', from: 'trash', filter: { types: ['Unit'] }, then: 'recycleOwn', must: true }, { who: 'self', kind: 'token', name: 'Mech', n: 1 }] }],
  'Forgotten Signpost': [{ payFx: true, fx: [T('exMark', { side: 'friendly', readyOnly: true }), T('moveTo', { side: 'friendly', diffLoc: true, to: 'atMark' })] }],
  'Malzahar, Fanatic': [{ payFx: true, fx: [T('kill', { side: 'friendly', unitOrGear: 99, notSelf: true }), { who: 'self', kind: 'add', cost: { e: 0, p: [null, null] } }] }],
  'Sky Cruiser': [{ payFx: true, fx: [{ who: 'self', kind: 'pick', from: 'hand', filter: { types: ['Gear'] }, then: 'discard', must: true }, T('dmg', { n: 4, where: 'bf' })] }],
  'Whirling Twirligig': [{}, { payFx: true, fx: [T('kill', { gear: true, side: 'friendly' }), { who: 'self', kind: 'token', name: 'Recruit', n: 1 }] }, { payFx: true, fx: [T('kill', { side: 'friendly' }), { who: 'self', kind: 'token', name: 'Mech', n: 1 }] }],
  'Invigorating Bloom': [{ payFx: true, fx: [T('exMark', { side: 'friendly', readyOnly: true, minM: 5 }), { who: 'self', kind: 'draw', n: 1 }] }],
  'Garbage Grabber': [{ payFx: true, fx: [{ who: 'self', kind: 'recycleTrash', n: 3 }, { who: 'self', kind: 'draw', n: 1 }] }],
  'Runeblade Anvil': [{ kill: true }],
  'Sun Disc': [{ useIf: 'playedCard', fx: [{ who: 'self', kind: 'enterNext' }] }],
  'Pack of Wonders': [{ fx: [T('hand', { side: 'friendly', notSelf: true, unitOrGear: 99 })] }],
  'The Syren': [{ fx: [T('moveTo', { side: 'friendly', where: 'bf', to: 'base' })] }],
  'Caitlyn, Patrolling': [{ useIf: 'selfAtBf', fx: [T('dmg', { n: 'srcMight', where: 'bf' })] }],
  'Hungry Wolf': [{ useIf: 'chose1', once: true }],
  'Hextech Anomaly': [{ fx: [{ who: 'self', kind: 'convert', to: 'e' }] }],
  'Ancient Henge': [{ fx: [{ who: 'self', kind: 'convert', to: 'p' }] }],
  'Resplendent Rostrum': [{ fx: [{ who: 'self', kind: 'draw', n: 1 }, { who: 'self', kind: 'channel', n: 1, ex: true }, T('might', { n: 3, side: 'friendly' })] }],
  'Iridescent Avian': [{ fx: [T('buffOr2')] }],
  'Lillia, Bashful Bloom': [{ costLess: 'temporary' }],
  'Darius, Hand of Noxus': [{ useIf: 'playedCard' }],
  'Ezreal, Prodigal Explorer': [{ useIf: 'chose2' }],
  "Mel, Soul's Reflection": [{ disemp: true, other: false }],
  'Ambessa, Matriarch of War': [{ disemp: true, other: false }],
  'Zed, Master of Shadows': [{ disemp: true, other: false }],
  'Arena Bar': [{ fx: [{ who: 'self', kind: 'buff', exOnly: true }] }],
  'Unlicensed Armory': [{ fx: [T('armory', { side: 'friendly' })], payOther: 'discard1' }],
  'Ravenborn Tome': [{ fx: [{ who: 'self', kind: 'tome' }] }],
  'Treasure Trove': [{ fx: [], kill: true }],
  'Baited Hook': [{ fx: [T('kill', { side: 'friendly' }), { who: 'self', kind: 'pick', from: 'top', n: 5, filter: { types: ['Unit'], maxMightKilled: 1 }, then: 'playFree', toBanishFirst: true }] }],
  'Vi, Destructive': [{ fx: [T('might', { n: 1, side: 'friendly', self: true })], payOther: 'recycle1' }],
  'Forge of the Future': [{ fx: [{ who: 'self', kind: 'recycleAnyTrash', n: 4 }] }],
  'Temporal Portal': [{ fx: [{ who: 'self', kind: 'academy' }] }],
  'Ekko, Revolutionary': [{ fx: [T('blink', { side: 'friendly', self: true, to: 'base' })] }],
  'Angler Wyrm': [{ fx: [{ who: 'self', kind: 'anglerPull' }] }],
  'Transpositionist': [{ fx: [T('hand', { side: 'friendly', storeMight: true }), { who: 'self', kind: 'pick', from: 'hand', filter: { types: ['Unit'], ltStored: true }, then: 'playFree' }] }],
  "K'Sante, Pride of Nazumah": [{ fx: [T('assault', { side: 'friendly', n: 'shield' })] }],
  'Tools of Empire': [{ cost: { e: 0, p: [] }, fx: [T('might', { n: 2, nEmp: 4 })] }],
  'Platewyrm Egg': [{ fx: [{ who: 'self', kind: 'add', cost: { e: 1, p: [] }, empCost: { e: 2, p: [] } }] }],
  'Hextech Formula': [{ fx: [{ who: 'self', kind: 'empowerGear' }] }],
  'Glowstone': [{ cost: { e: 0, p: [] }, disemp: true, fx: [{ who: 'self', kind: 'glowstone' }] }],
  'Zed, Without a Sound': [{ action: true, fx: [T('swapPlaces', { side: 'friendly', named: 'Shadow Clone' })] }],
  'Vi, Hotheaded': [{ fx: [T('double', { side: 'friendly', self: true })] }],
  'Megatusk': [{ fx: [{ who: 'self', kind: 'gankHere' }] }],
  "Scryer's Bloom": [{ fx: [{ who: 'self', kind: 'predict', n: 2 }, { who: 'self', kind: 'draw', n: 1 }, { who: 'self', kind: 'xp', n: 1 }] }],
  'Gutter Palace': [{ fx: [{ who: 'self', kind: 'token', name: 'Bird', n: 1 }] }],
  'The List': [{ fx: [T('might', { n: -2, tagSrc: true })] }],
  'Azir, Ascendant': [{ fx: [T('swapPlaces', { side: 'friendly', notSelf: true })], once: true }],
};

// [Empowered] / [Level N] "I have ..." sentences: { emp, lv, might, kw, ready } ("[Level 3] I enter ready" too)
const statCache = new Map();
function statics(text) {
  const key = text || '';
  if (statCache.has(key)) return statCache.get(key);
  const out = [], t = key.replace(/\([^)]*\)/g, '');
  for (const m of t.matchAll(/\[(Empowered|Level (\d+))\]\s*\[(?:>|&gt;)\]\s*I (have|enter ready)([^.]*)\./g)) {
    const rest = m[4] || '', mt = /\+(\d+) :rb_might:/.exec(rest);
    out.push({ emp: m[1] === 'Empowered', lv: m[2] ? +m[2] : 0, might: mt && !/for each/.test(rest) ? +mt[1] : 0, kw: /\[/.test(rest) ? kw(rest) : null, ready: m[3] === 'enter ready' || /enter ready/.test(rest) });
  }
  statCache.set(key, out);
  return out;
}
// [Deploy] gear: "Friendly units here have [X]"
function deployKw(text) { const m = /Friendly units here have ((?:\[[^\]]+\]|\s|,|and)+)/.exec(text || ''); return m ? kw(m[1]) : null; }
// [Show Off] <what>: reveal a matching card from your hand (or choose a friendly card) for a bonus
function showOff(text) {
  const m = /\[Show Off\] (?:a |an )?([^.]*)\./.exec((text || '').replace(/\([^)]*\)/g, ''));
  if (!m) return null;
  const w = m[1];
  return /gear/i.test(w) ? 'Gear' : /\[Hidden\]/.test(w) ? 'hidden' : /Mech/.test(w) ? 'Mech' : /unit/i.test(w) ? 'Unit' : /:rb_energy_(\d+): or more/.test(w) ? 'e' + /:rb_energy_(\d+):/.exec(w)[1] : 'any';
}
// Deploy gear abilities, by event (its controller): play, conquer, hold, win (a combat here), attack (friendly units
// attack here), endTurn (end of your turn while you control this battlefield)
const DEPLOY_FX = {
  'Blossoming Dreamroot': { win: [SELF({ kind: 'draw', n: 1 })] },
  'Concert Poster': { play: [MAY('Payer 1 énergie pour un jeton Recruit dans votre base ?', [SELF({ kind: 'token', name: 'Recruit', n: 1 })], { pay: { e: 1, p: [] } })],
    conquer: [MAY('Payer 1 énergie pour un jeton Recruit dans votre base ?', [SELF({ kind: 'token', name: 'Recruit', n: 1 })], { pay: { e: 1, p: [] } })] },
  'Demacian Standard': { attack: [T('might', { n: 2, side: 'friendly', where: 'here' })], hold: [MAY('Reprendre Demacian Standard en main ?', [SELF({ kind: 'selfHand' })], { ai: false })] },
  'Detonation Amplifier': { play: [MAY('Détruire une autre de vos unités ou un équipement pour piocher 1 ?', [T('kill', { side: 'friendly', unitOrGear: 99, notSelf: true }), SELF({ kind: 'draw', n: 1 })], { ai: false })] },
  'Dockside Lock-Up': { play: [T('lockup', { where: 'here' })], hold: [SELF({ kind: 'lockupRelease' })] },
  'Hunting Blind': { play: [T('moveTo', { side: 'enemy', to: 'here', opt: true, notHere: true })] },
  'Pillaged Armory': { play: [SELF({ kind: 'buff' })], conquer: [SELF({ kind: 'buff' })] },
  'Portable Portal': { play: [MAY('Payer 1 puissance Body pour redresser une unité ici ?', [T('ready', { where: 'here' })], { pay: { e: 0, p: [['Body']] }, cond: 'unitsHereAny' })] },
  'Resource Extractor': { endTurn: [SELF({ kind: 'token', name: 'Gold', n: 1, ex: true })] },
  'The Ball': { play: [SELF({ kind: 'ballChoice' })] },
  'The Good Stuff': { hold: [SELF({ kind: 'selfHand' })] },
};

// "You may pay <cost> as an additional cost to play me"
function extraCost(text) {
  // "... to play me", "As you play this, ..." (not the [Accelerate] reminder text in parentheses)
  const m = /you may pay ((?::rb_(?:energy_\d+|rune_\w+):)+) as an additional cost/i.exec((text || '').replace(/\([^)]*\)/g, ''));
  return m ? parseCost(m[1]) : null;
}
// Optional additional costs that are not runes: { kind: discard | exhaust | buff | buffs, disc: Energy less, free: cost ignored, pDisc: Power less per buff }
function altCost(text) {
  const t = (text || '').replace(/\([^)]*\)/g, '');
  let m;
  if ((m = /you may discard a card as an additional cost\. If you do, reduce my cost by :rb_energy_(\d+):/i.exec(t))) return { kind: 'discard', disc: +m[1] };
  if (/As an additional cost to play this, you may exhaust a friendly unit/i.test(t)) return { kind: 'exhaust' };
  if (/As an additional cost to play this, exhaust a friendly unit/i.test(t)) return { kind: 'exhaust', must: true }; // must: unplayable without a ready unit
  if (/As an additional cost to play this, kill a friendly \[Mighty\] unit/i.test(t)) return { kind: 'killMighty', must: true };
  if (/you may spend a buff as an additional cost\. If you do, ignore this spell's cost/i.test(t)) return { kind: 'buff', free: true };
  if ((m = /You may spend (\d+) XP as an additional cost to play me\. If you do, I cost :rb_energy_(\d+): less/i.exec(t))) return { kind: 'xp', xp: +m[1], disc: +m[2] };
  if ((m = /This costs :rb_energy_(\d+): less if you choose a Bird, Cat, Dog, or Poro/i.exec(t))) return { kind: 'pet', disc: +m[1] }; // Undying Loyalty
  if (/than the killed unit|gear you returned/i.test(t)) return null; // Heedless Resurrection, Spirit of the Forge: the effect needs the card (CARD_FX)
  if (/As an additional cost to play this, you may discard 1\b/i.test(t)) return { kind: 'discard', disc: 0 }; // Ruthless Strike
  if ((m = /You may spend (\d+) XP as an additional cost to play me\./i.exec(t))) return { kind: 'xp', xp: +m[1], disc: 0 }; // Safety Inspector
  // kill / return one of my cards; disc: Energy off, by: the killed card's own cost off, many: any number, pDisc each
  if ((m = /you may (kill|return) (a|any number of) friendly (units? or gear|units?|gear)(?: to its owner's hand)? as an additional cost/i.exec(t))) {
    const l = /If you do, I cost :rb_energy_(\d+): less(?! for)/i.exec(t), each = /Reduce my cost by :rb_rune_(\w+): for each killed/i.exec(t);
    return { kind: 'sac', how: m[1].toLowerCase(), what: /or gear/i.test(m[3]) ? 'any' : /gear/i.test(m[3]) ? 'gear' : 'unit', disc: l ? +l[1] : 0, by: /less for each Energy it costs/i.test(t), many: /any number/i.test(m[2]), pDisc: each ? each[1] : null };
  }
  if ((m = /As an additional cost to play (?:me|this), (kill|return) a (?:friendly (unit|gear)\b|([A-Z]\w+(?:, (?:or )?[A-Z]\w+)+) you control)/.exec(t)))
    return { kind: 'sac', how: m[1], what: m[2] || 'unit', disc: 0, must: true, tags: m[3] ? m[3].split(/, (?:or )?/) : null };
  if ((m = /you may spend any number of buffs as an additional cost\. Reduce my cost by :rb_rune_(\w+): for each/i.exec(t))) return { kind: 'buffs', pDisc: m[1] };
  return null;
}

// Card data errors in the official gallery (Radiance): spells and gear typed as units / gear, "Equip" without brackets
const DATA_FIX = {
  'Consult the Heavens': { type: 'Spell' }, 'Supernova': { type: 'Spell' }, 'Burn Away': { type: 'Spell' }, 'Rally for War': { type: 'Spell' },
  'Command: Attack': { type: 'Spell' }, 'Ephemeral Ward': { type: 'Gear' }, 'Improvised Projectile': { type: 'Spell' }, 'Zero Point Inflection': { type: 'Gear' },
  'Nazuman Ntofo': { text: t => t.replace(/^Equip /, '[Equip] ') }, 'Jagged Cutlass': { text: t => t.replace(/^Equip /, '[Equip] ') }, 'Resplendent Rostrum': { type: 'Gear' },
};
const fixCard = c => { const f = c && DATA_FIX[c.name]; return f ? { ...c, ...(f.type ? { type: f.type } : {}), ...(f.text ? { text: f.text(c.text || '') } : {}) } : c; };

// Standard ban list (Radiance update effective November 23, 2026, plus earlier bans): coded in case they come back, never put in a deck
const BANNED = ['Riven, Broken Blade', "Zhonya's Hourglass", 'Stellacorn Herder', 'Nocturne, Horrifying', 'Rhasa the Sunderer',
  'Brynhir Thundersong', 'Dazzling Aurora', 'Baited Hook', "Emperor's Dais", 'Star Spring', 'Stacked Deck', "Reaver's Row"];

module.exports = { addOnly, PETS, kwExtra, BANNED, fixCard, kwAuras, altCost, CHAMP_FX, repeatCosts, statics, deployKw, showOff, DEPLOY_FX, LEGEND_FX, extraCost, BF_FX, abilities, auras, triggerFx, CARD_FX, parseCost, kwCost, cardCost, sumCost, planCost, tokensIn, deathTokens, SYNTH_TOKENS, kw, spellFx, planPay, combat, domOf, playFx, entersReady };
