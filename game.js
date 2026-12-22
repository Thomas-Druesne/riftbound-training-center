// Game state + reducer. Sandbox style: actions move cards, the players apply most rules themselves.
// Automated: rune payment ('play'), conquest on moving to an empty battlefield, combat resolution ('fight').
const R = require('./rules');
const SEATS = ['p1', 'p2'];
const ZONES = ['hand', 'main', 'runeDeck', 'runes', 'base', 'legend', 'champion', 'trash', 'banish'];
const HIDDEN_ZONES = ['main', 'runeDeck'];
const HISTORY_MAX = 60;

function newPlayer() {
  const z = {};
  for (const k of ZONES) z[k] = [];
  return { zones: z, score: 0, xp: 0, deckName: '', pool: newPool() };
}
// Rune pool: energy from runes exhausted by hand, power (by domain) from runes recycled by hand.
// 'play' spends it before paying the rest automatically. Emptied at the end of each turn.
const newPool = () => ({ e: 0, p: [] });
// pool.r: resources that only pay for some things (R.addOnly). withPool runs fn with those allowed for `kinds` in the pool, spent first
const POOL_FOR = { Spell: ['spell'], Unit: ['ug', 'unit'], Gear: ['ug', 'gear'] };
function withPool(s, p, kinds, fn) {
  const pool = s.players[p] && s.players[p].pool, r = pool && pool.r ? pool.r.filter(x => kinds.includes(x.k)) : [];
  if (!r.length) return fn();
  const E = r.reduce((t, x) => t + x.e, 0), Q = r.reduce((t, x) => t + x.p, 0);
  pool.r = pool.r.filter(x => !kinds.includes(x.k)); pool.e += E; pool.p = [...Array(Q).fill('any'), ...pool.p];
  const e0 = pool.e, n0 = pool.p.length, ret = fn();
  if (s.players[p].pool !== pool) return ret;
  let ue = Math.min(E, Math.max(0, e0 - pool.e)), uq = Math.min(Q, Math.max(0, n0 - pool.p.length));
  pool.e -= E - ue; pool.p.splice(0, Q - uq);
  for (const x of r) { const a = Math.min(x.e, ue), b = Math.min(x.p, uq); ue -= a; uq -= b; if (x.e - a || x.p - b) pool.r.push({ k: x.k, e: x.e - a, p: x.p - b }); }
  if (!pool.r.length) delete pool.r;
  return ret;
}
// the pool as a card of this type sees it (AI planning)
function poolFor(s, p, type) {
  const pool = s.players[p].pool || newPool(), r = (pool.r || []).filter(x => (POOL_FOR[type] || []).includes(x.k));
  return r.length ? { e: pool.e + r.reduce((t, x) => t + x.e, 0), p: [...r.flatMap(x => Array(x.p).fill('any')), ...pool.p] } : pool;
}

function newState() {
  return {
    phase: 'lobby', // lobby | playing
    seats: { p1: null, p2: null }, // { name, deckId }
    solo: false,
    players: { p1: newPlayer(), p2: newPlayer() },
    bfs: [],
    turn: 0, active: 'p1', first: 'p1',
    winScore: 8,
    log: [], history: [], seq: 0, iid: 0, rev: 0,
  };
}

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const other = p => (p === 'p1' ? 'p2' : 'p1');

function mk(s, cid, owner) { return { iid: 'c' + ++s.iid, cid, owner, ex: false, dmg: 0, buff: 0, tb: 0, st: false, fd: false, rev: false }; }

const animCache = new Map();
const cd = (s, c) => {
  let d = (s.cd && s.cd[c.cid]) || {};
  if (c.cpy && s.cd[c.cpy] && SEATS.some(p => s.players[p].zones.base.some(g => g.att === c.iid && g.spec))) d = s.cd[c.cpy]; // Shady Spectacles
  if (!c.anim || d.type !== 'Gear') return d;
  if (!animCache.has(d)) animCache.set(d, { ...d, type: 'Unit', might: d.energy || 0 });
  return animCache.get(d);
};
// effective might of a unit; role 'a' attacker (Assault), 'd' defender (Shield)
// equipment attached to a unit (gear stays listed in its controller's base, with att = unit iid)
const gearOn = (s, c) => SEATS.flatMap(p => s.players[p].zones.base.filter(g => g.att === c.iid && cd(s, g).type === 'Gear'));
const isMech = (s, c) => (cd(s, c).tags || []).includes('Mech') || (cd(s, c).type === 'Unit' && gearOn(s, c).some(g => cd(s, g).name === 'Experimental Hexplate'));
function kwOf(s, c) {
  const k = { ...R.kw(cd(s, c).text) };
  for (const g of gearOn(s, c)) {
    const x = R.kw(cd(s, g).name === 'Svellsongur' ? cd(s, c).text : cd(s, g).text); // Svellsongur has the unit's own text
    for (const n of ['assault', 'shield', 'hunt', 'deflect', 'disarm']) k[n] += x[n];
    for (const n of ['tank', 'ganking', 'backline']) k[n] = k[n] || x[n];
  }
  if (c.tg) k.ganking = true;
  const add = x => { if (!x) return; for (const n of ['assault', 'shield', 'deflect', 'disarm', 'hunt']) k[n] += x[n] || 0; for (const n of ['tank', 'ganking', 'backline']) k[n] = k[n] || x[n]; };
  for (const x of selfStatic(s, c).kw) add(x);
  if (s.bfs && cd(s, c).type === 'Unit') kwAuraOn(s, c, add);
  if (!k.ganking && c.owner && SEATS.some(q => s.players[q].zones.base.some(g => g.att && cd(s, g).name === "Shurelya's Requiem"))) {
    const p = c.owner, b = s.bfs.find(b => b.units[p].includes(c)), here = b ? b.units[p] : s.players[p].zones.base;
    if (here.some(u => gearOn(s, u).some(g => cd(s, g).name === "Shurelya's Requiem"))) k.ganking = true;
  }
  if (s.bfs && s.bfs.some(b => b.gear && (b.gear.p1.length || b.gear.p2.length))) {
    const b = s.bfs.find(b => b.units.p1.includes(c) || b.units.p2.includes(c)), side = b && (b.units.p1.includes(c) ? 'p1' : 'p2');
    if (b && b.gear) for (const g of b.gear[side]) add(R.deployKw(cd(s, g).text));
  }
  const L = c.owner && legendOf(s, c.owner), ln = L && cd(s, L).name;
  if (ln === 'Rumble, Mechanized Menace' && isMech(s, c)) k.shield += 1;
  if (ln === 'Lucian, Purifier') k.assault += gearOn(s, c).filter(g => /\[Equip\]/.test(cd(s, g).text || '')).length;
  if ((k.temporary || c.tmpT) && s.bfs && bfName(s, bfOf(s, c)) === 'Black Flame Altar') k.shield += 1;
  if (s.bfs) champKw(s, c, k);
  return k;
}
// keywords given by other cards ("Other friendly units here have [Assault]", "Your Mechs have [Deflect] and [Ganking]",
// "Friendly units have [Deflect]", battlefields "Units here have [Ganking]"); the cards below have their own code
const KW_OWN_CODE = new Set(['Lillia, Protector of Dreams', 'Rumble, Hotheaded', 'Taric, Protector', "Shurelya's Requiem", "Spirit's Refuge", 'Black Flame Altar', "Rek'Sai, Breacher", 'Windswept Hillock']);
function kwAuraOn(s, c, add) {
  const p = SEATS.find(q => s.players[q].zones.base.includes(c) || s.bfs.some(b => b.units[q].includes(c))); if (!p) return;
  const at = s.bfs.findIndex(b => b.units[p].includes(c)), d = cd(s, c);
  const srcs = [...s.players[p].zones.base.map(x => [x, -1]), ...s.bfs.flatMap((b, i) => b.units[p].map(x => [x, i])), ...(at >= 0 && s.bfs[at].card ? [[s.bfs[at].card, at, true]] : [])];
  for (const [src, loc, isBf] of srcs) {
    const sd = cd(s, src); if (KW_OWN_CODE.has(sd.name) || src.att) continue;
    for (const a of R.kwAuras(sd.text)) {
      if ((a.any && !isBf) || (isBf && !a.any) || (a.notSelf && src === c) || (a.here && loc !== at) || (a.atBf && loc < 0)) continue;
      if ((a.tag && !(d.tags || []).includes(a.tag)) || (a.token && !isToken(s, c))) continue;
      add(a.kw);
    }
  }
}
// [Empowered] / [Level N] "I have ..." of this card, for its owner's XP and its Empowered state
const NO_STATIC = { might: 0, kw: [], ready: false };
function selfStatic(s, c) {
  const L = R.statics(cd(s, c).text);
  if (!L.length) return NO_STATIC;
  const xp = (s.players && s.players[c.owner] && s.players[c.owner].xp) || 0, out = { might: 0, kw: [], ready: false };
  for (const x of L) { if ((x.emp && !c.emp) || (x.lv && xp < x.lv)) continue; out.might += x.might; if (x.kw) out.kw.push(x.kw); if (x.ready) out.ready = true; }
  return out;
}
// Deploy gear at a battlefield, per side
const gearAt = (s, b, p) => ((s.bfs[b] && s.bfs[b].gear) || {})[p] || [];
const bgear = (bf, p) => ((bf.gear || (bf.gear = { p1: [], p2: [] }))[p]);
// attacker / defender: units of the attacking / other player at the battlefield of the showdown
const roleOf = (s, p, bf) => (s.showdown && bf != null && s.showdown.bf === bf && combatAt(s, bf) ? (p === s.showdown.att ? 'a' : 'd') : null); // no roles in a non-combat showdown
function hp(s, c, role) {
  const d = cd(s, c), k = kwOf(s, c);
  const eq = gearOn(s, c).reduce((t, g) => t + (cd(s, g).might || 0) * (d.name === 'Gearhead' ? 2 : 1) + selfStatic(s, g).might + (cd(s, g).name === 'Brutalizer' && g.attT === s.turn ? 2 : 0), 0);
  const perGear = /I have \+(\d+) :rb_might: for each friendly gear/.exec(d.text || ''); // Ornn, Forge God
  const own = perGear ? +perGear[1] * SEATS.flatMap(q => s.players[q].zones.base).filter(g => g.owner === c.owner && cd(s, g).type === 'Gear').length : 0;
  const n = Math.max(0, (d.might || 0) + selfStatic(s, c).might + own + eq + (c.buff || 0) + (c.tb || 0) + auraBonus(s, c, d) + champMight(s, c, d) + (role === 'a' ? k.assault + (c.ta || 0) : role === 'd' ? k.shield + (c.ts || 0) : 0));
  return c.st && c.owner && nearName(s, c, other(c.owner), 'Leona, Zealot') ? Math.min(n, Math.max(1, n - 8)) : n; // "Stunned enemy units here have -8, to a minimum of 1"
}
// a unit named n controlled by q at c's battlefield (not c itself)
const nearName = (s, c, q, n) => { const b = bfOf(s, c); return b >= 0 && s.bfs[b].units[q].some(u => u !== c && cd(s, u).name === n); };
const onBoardNamed = (s, p, n) => unitsOf(s, p).some(u => cd(s, u).name === n);
const spentPower = (s, p) => { const x = (s.spentP || {})[p]; return x && x.turn === s.turn ? x.n : 0; };
// champions' own might: "My Might is increased by ...", "I have +N for each ...", "While ..., I have +N"
function champMight(s, c, d) {
  const p = c.owner; if (!p || !s.players[p]) return 0;
  let n = 0;
  if (c.buff > 0 && nearName(s, c, p, 'Lee Sin, Centered')) n += 2;
  n += cardMight(s, c, d, p);
  if (d.supertype !== 'Champion') return n;
  const b = bfOf(s, c);
  switch (d.name) {
    case 'Dr. Mundo, Expert': return n + s.players[p].zones.trash.length;
    case 'Draven, Showboat': return n + s.players[p].score;
    case 'Master Yi, Meditative': return n + (s.players[p].zones.runes.length >= 8 ? 4 : 0);
    case 'Sett, Kingpin': return n + (b >= 0 ? s.bfs[b].units[p].filter(u => u.buff > 0).length : 0);
    case 'Illaoi, Prophet of the Great Kraken': return n + unitsOf(s, p).filter(u => isToken(s, u)).length;
    case 'Seraphine, Not Alone': return n + unitsOf(s, p).filter(u => u !== c && u.ex).length;
    case 'Kennen, Keeper of Balance': return n + (b >= 0 && s.bfs[b].units[other(p)].some(u => u.st) ? 2 : 0);
    case 'Sivir, Mercenary': return n + (spentPower(s, p) >= 2 ? 2 : 0);
    case 'Kayle, Justified': return n + (c.emp ? 2 * (c.empN || 1) : 0);
    case 'Fiora, Peerless': { // one on one in a combat: double my Might
      const one = b >= 0 && ((s.showdown && s.showdown.bf === b) || s.fighting === b) && SEATS.every(q => s.bfs[b].units[q].filter(u => cd(s, u).type === 'Unit').length === 1);
      return n + (one ? (d.might || 0) + (c.buff || 0) + (c.tb || 0) : 0);
    }
    default: return n;
  }
}
// keywords that depend on the board (the parser leaves conditional keywords out), and combat damage rules
function champKw(s, c, k) {
  const d = cd(s, c), p = c.owner; if (!p || !s.players[p]) return;
  if (c.tdf === s.turn) k.deflect += c.tdn || 2; // Jayce, Hammer in Hand
  if (isToken(s, c) && d.type === 'Unit' && onBoardNamed(s, p, 'Lillia, Protector of Dreams')) k.tank = true;
  if ((d.tags || []).includes('Mech') && onBoardNamed(s, p, 'Rumble, Hotheaded')) k.assault += 1;
  if (nearName(s, c, p, 'Taric, Protector')) k.shield += 1;
  cardKw(s, c, k, d, p);
  if (d.supertype !== 'Champion') return;
  const b = bfOf(s, c);
  switch (d.name) {
    case 'Fiora, Victorious': if (!c._kw) { c._kw = 1; let m = 0; try { m = hp(s, c); } finally { delete c._kw; } if (m >= 5) { k.deflect += 1; k.ganking = true; k.shield += 1; } } break;
    case 'Sivir, Mercenary': if (spentPower(s, p) >= 2) k.ganking = true; break;
    case 'Galio, Indefatigable': case 'Ezreal, Dashing': case 'Graves, Blasting Through': k.noDmg = true; break;
    case 'Orianna, Exquisite': if (!(b >= 0 && (gearAt(s, b, p).length || s.bfs[b].units[p].some(u => gearOn(s, u).length)))) k.noDmg = true; break;
    case 'Caitlyn, Patrolling': case 'Soraka, Wanderer': k.last = true; break;
  }
}
// "at a battlefield with exactly one other unit you control"
const oneOther = (s, c, p) => { const b = bfOf(s, c); return b >= 0 && s.bfs[b].units[p].filter(u => u !== c && cd(s, u).type === 'Unit').length === 1; };
// Might of non-champion units that depends on the board
function cardMight(s, c, d, p) {
  let n = 0;
  const hh = gearOn(s, c).filter(g => cd(s, g).name === 'Hand Hammer').length; if (hh && oneOther(s, c, p)) n += 2 * hh;
  if (d.name === 'Spiderling') { const b0 = bfOf(s, c); if (b0 >= 0) n += s.bfs[b0].units[p].filter(u => u !== c && cd(s, u).name === d.name).length; }
  if (c.buff > 0 && d.name === 'Wizened Elder') n += 1;
  if (d.name === 'Trusty Ramhound') { const b0 = bfOf(s, c), here = b0 >= 0 ? s.bfs[b0].units[p] : s.players[p].zones.base; if (here.some(u => u !== c && cd(s, u).type === 'Unit')) n += 1; } // "While you have another unit here" // "While I'm buffed, I have an additional +1"
  if (d.name === 'Prepared Neophyte' && (s.spell4 || {})[p] === s.turn) n += 4; // spent 4+ Energy on a spell this turn
  if (d.name === 'Wily Newtfish' && (s.xpT || {})[p] === s.turn) n += 1; // gained XP this turn
  if (d.name === 'Petal Pixie') { const b0 = bfOf(s, c); if (b0 >= 0) n += s.bfs[b0].units[p].filter(u => u.tmpT || R.kw(cd(s, u).text).temporary).length; } // my [Temporary] units here
  if (d.name === 'Crimson Pigeons') { const b0 = bfOf(s, c), sd = s.showdown; if (b0 >= 0 && sd && sd.bf === b0 && sd.att === p && s.bfs[b0].units[p].some(u => u !== c && cd(s, u).type === 'Unit')) n += 2; } // attacking with another unit
  if (d.name === 'Overloaded Traveler') { const b0 = bfOf(s, c); if (b0 >= 0 && gearAt(s, b0, p).some(g => (cd(s, g).text || '').includes('[Deploy]'))) n += 1; }
  if (c.emp) n += 2 * unitsOf(s, p).filter(u => u.emp && cd(s, u).name === 'Aurok General').length; // "Your units that are [Empowered] have +2"
  if (d.type === 'Unit') n += s.players[p].zones.base.filter(g => g.emp && cd(s, g).name === 'Rage Amplifier').length; // Empowered: +2 instead of +1
  if (c.buff > 0 && (s.buffPlus || {})[p] === s.turn) n += 1; // Stand United: "Buffs give an additional +1 this turn"
  const b = bfOf(s, c); // attacking or defending alone: Wielder of Water +2, Mask of Foresight +1
  if (b >= 0 && ((s.showdown && s.showdown.bf === b) || s.fighting === b) && s.bfs[b].units[p].filter(u => cd(s, u).type === 'Unit').length === 1)
    n += (d.name === 'Wielder of Water' ? 2 : 0) + s.players[p].zones.base.filter(g => cd(s, g).name === 'Mask of Foresight').length;
  return n;
}
// keywords of non-champion units that depend on the board
function cardKw(s, c, k, d, p) {
  if (d.name === 'Disciple of Shen' && !oneOther(s, c, p)) k.shield -= 3; // its [Shield 3] is conditional
  if (d.name === 'Sacred Protector' && !oneOther(s, c, p)) k.noDmg = true;
  if (c.buff > 0) {
    if (d.name === 'Bilgewater Bully') k.ganking = true;
    if (!k.deflect && s.players[p].zones.base.some(g => cd(s, g).name === "Spirit's Refuge")) k.deflect = 1; // "Friendly buffed units have [Deflect]"
  }
  if (d.name === 'Ancient Warmonger') { const b0 = bfOf(s, c); k.assault += (b0 >= 0 ? s.bfs[b0].units[other(p)].filter(u => cd(s, u).type === 'Unit').length : 0) - 1; } // [Assault] = enemy units here (the text's own [Assault] is that number)
  if (d.name === 'Raging Soul' && (s.discT || {})[p] === s.turn) { k.assault += 1; k.ganking = true; } // discarded a card this turn
  if (d.name === 'Wily Newtfish' && (s.xpT || {})[p] === s.turn) k.ganking = true;
  if ((d.tags || []).includes('Mech') && unitsOf(s, p).some(u => cd(s, u).name === 'Clanging Sentry')) k.disarm = Math.max(k.disarm || 0, 1); // "Your Mechs have [Disarm]"
  if (d.name === 'Repair Specialist') k.assault += [...s.players[p].zones.base, ...s.bfs.flatMap((b, i) => gearAt(s, i, p))].filter(g => cd(s, g).type === 'Gear').length - 1; // [Assault] = gear I control
}
// damage that can't be dealt: Kayn (moved twice this turn), Ambessa, The Wolf (Empowered, outside combat)
function noHurt(s, c) {
  const d = cd(s, c);
  if (d.name === 'Kayn, Unleashed' && c.moves && c.moves.turn === s.turn && c.moves.n >= 2) return true;
  if (d.name === 'Ambessa, The Wolf' && c.emp) { const b = bfOf(s, c); return !(b >= 0 && ((s.showdown && s.showdown.bf === b) || s.fighting === b)); }
  return false;
}
// "I enter ready" under a condition
function champReady(s, p, c, d) {
  switch (d.name) {
    case 'Corrupted Dragon': return s.players[p].score < s.winScore - 3;
    case 'Lingering Animus': return (s.diedT || {})[p] === s.turn || (s.gearT || {})[p] === s.turn;
    case 'Leona, Zealot': return s.players[other(p)].score >= s.winScore - 3;
    case 'Vayne, Hunter': return s.bfs.some(b => b.ctrl === other(p));
    case 'Xin Zhao, Vigilant': return s.players[p].zones.base.filter(u => u !== c && cd(s, u).type === 'Unit').length >= 2;
    default: return false;
  }
}
const lethal = (s, c) => ((s.decree === s.turn || c.doom === s.turn) && (c.dmg || 0) > 0 ? 1 : Math.max(1, hp(s, c)));
// does the order of n combat damage among these wrapped units change who dies? Damage fills Tank units, then the
// others, then Backline: there is a choice only inside the group where it runs out, among two or more units
function dmgChoice(s, n, W) {
  for (const g of [0, 1, 2]) {
    if (n <= 0) return false;
    const us = W.filter(u => (u.tank ? 0 : u.backline ? 2 : 1) === g && lethal(s, u.c) > u.dmg), need = us.reduce((t, u) => t + lethal(s, u.c) - u.dmg, 0);
    if (n < need) return us.length > 1;
    n -= need;
  }
  return false;
}
// deal damage to a unit (prevention: "the next time it would be dealt damage this turn, prevent it")
function hurt(s, c, n) {
  if (n > 0) c.hurtT = s.turn;
  if (!(n > 0)) return 0;
  if (noHurt(s, c)) { log(s, `${name(s, c)} ne subit pas de dégâts.`); return 0; }
  if (c.dbl === s.turn) n *= 2; // Lotus Trap
  if (c.prevent === s.turn) { // Counter Strike: the next damage; Ki Barrier: the next N damage
    if (c.preventN) { const k = Math.min(n, c.preventN); n -= k; c.preventN -= k; if (!c.preventN) c.prevent = null; log(s, `${k} dégât${k > 1 ? 's' : ''} à ${name(s, c)} prévenu${k > 1 ? 's' : ''}.`); if (!n) return 0; }
    else { c.prevent = null; log(s, `Les dégâts à ${name(s, c)} sont prévenus.`); return 0; }
  }
  c.dmg = (c.dmg || 0) + n;
  return n;
}
// "Your spells and abilities deal 3 Bonus Damage" (Rabadon's Deathcrown on a unit you control)
const bonusDmg = (s, p, c) => (p && onBoardNamed(s, p, 'Annie, Fiery') ? 1 : 0) + (p ? 3 * unitsOf(s, p).reduce((t, u) => t + gearOn(s, u).filter(g => cd(s, g).name === "Rabadon's Deathcrown").length, 0) : 0) + (c && s.bfs[bfOf(s, c)] && bfName(s, bfOf(s, c)) === 'Void Gate' ? 1 : 0);
function auraBonus(s, c, d) {
  if (d.type !== 'Unit') return 0;
  let f = null;
  for (const p of SEATS) { if (s.players[p].zones.base.includes(c)) f = { p, bf: null }; s.bfs.forEach((b, i) => { if (b.units[p].includes(c)) f = { p, bf: i }; }); }
  if (!f) return 0;
  let n = 0;
  const xp = s.players[f.p].xp || 0;
  const srcs = [...s.players[f.p].zones.base.map(x => [x, null]), ...s.players[f.p].zones.legend.map(x => [x, null]), ...s.bfs.flatMap((b, i) => b.units[f.p].map(x => [x, i]))];
  for (const [src, at] of srcs) for (const a of R.auras(cd(s, src))) {
    if (a.who !== 'mine' || (a.level && xp < a.level) || (a.notSelf && src === c)) continue;
    if (a.here && (at == null || at !== f.bf)) continue;
    if ((a.tag && !(d.tags || []).includes(a.tag)) || (a.token && d.supertype !== 'Token')) continue;
    n += a.n;
  }
  const b = f.bf != null && s.bfs[f.bf].card;
  if (b) for (const a of R.auras(cd(s, b))) if (a.who === 'any' && (!a.champion || d.supertype === 'Champion')) n += a.n;
  const lg = legendOf(s, f.p) && cd(s, legendOf(s, f.p)).name, sd0 = s.showdown;
  if (lg === 'Master Yi, Wuju Bladesman' && sd0 && f.bf != null && sd0.bf === f.bf && sd0.att !== f.p && s.bfs[f.bf].units[f.p].length === 1) n += 2;
  if (lg === 'Master Yi, Wuju Master' && (s.players[f.p].xp || 0) >= 6) n += 1;
  // Ahri: an enemy unit attacking a battlefield I control gets -1 (to a minimum of 1)
  if (sd0 && f.bf != null && sd0.bf === f.bf && sd0.att === f.p && s.bfs[f.bf].ctrl === other(f.p)) { const al = legendOf(s, other(f.p)); if (al && cd(s, al).name === 'Ahri, Nine-Tailed Fox') n -= 1; }
  if (b) {
    const bn = cd(s, b).name, sd = s.showdown;
    if (bn === 'Kinkou Temple' && (kwOf(s, c).tank || c.tt)) n += 1;
    if (bn === 'Brush' && (d.tags || []).some(t => ['Bird', 'Cat', 'Dog', 'Poro', 'Ivern'].includes(t))) n += 1;
    if (bn === 'Forbidding Waste' && sd && sd.bf === f.bf && sd.att !== f.p && s.bfs[f.bf].units[f.p].length === 1) n -= 2;
  }
  return n;
}
const isToken = (s, c) => cd(s, c).supertype === 'Token' || !!c.reflect; // Reflection copies (LeBlanc, Mirror Image) too
function toTrash(s, c) {
  if (isToken(s, c)) return; // tokens (and Reflection copies) cease to exist outside the board
  Object.assign(c, { ex: false, dmg: 0, buff: 0, tb: 0, ta: 0, ts: 0, tt: false, st: false, fd: false, att: null, emp: false });
  s.players[c.owner].zones.trash.unshift(c);
}
// a permanent leaving the board: its equipment detaches (and stays in base)
function attached(s, p, g, u) { // "As this is attached to a unit"
  if (cd(s, g).name !== 'Shady Spectacles') return;
  g.spec = false; (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'target', op: 'copyMark', n: 0, side: 'friendly', where: 'any', max: null, notIid: u.iid, by: p, card: 'Shady Spectacles', src: g.iid });
  if (!s.fxRun) runFx(s);
}
function detach(s, c) { for (const g of gearOn(s, c)) g.att = null; c.att = null; }
// Scoring (rules 469-471): each battlefield scores at most once per player per turn.
// Final Point: conquering for the winning point requires having scored every battlefield this turn,
// otherwise the player draws a card instead. Hold is not restricted.
const scoredOf = (s, p) => ((s.scored || (s.scored = { p1: [], p2: [] }))[p]);
function conquer(s, b, p, open) {
  const bf = s.bfs[b], pl = s.players[p], nm = bf.card ? name(s, bf.card) : 'un champ de bataille', wasOpen = open != null ? open : bf.ctrl == null;
  bf.ctrl = p;
  { const ct = (s.conqT || (s.conqT = {}))[p]; s.conqT[p] = ct && ct.turn === s.turn ? ct : { turn: s.turn, list: [] }; s.conqT[p].list.push(b); } // Perched Grimwyrm
  for (const c of bf.units[p]) c.conqT = s.turn;
  const twiceC = bf.units[p].some(u => cd(s, u).name === 'Red Brambleback') ? 2 : 1; // "Your conquer effects for conquering here trigger an additional time"
  for (let j = 0; j < twiceC; j++) for (const c of bf.units[p].slice()) trigger(s, c, 'conquer', p, b, { wasOpen });
  bfTrigger(s, b, 'conquer', p);
  legendTrigger(s, p, 'conquer', { bf: b });
  for (const g of gearAt(s, b, p).slice()) deployTrigger(s, g, 'conquer', p, b);
  for (const c of bf.units[p].filter(c => c.pursuit === s.turn)) (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: `Ramener ${name(s, c)} dans votre base (Relentless Pursuit) ?`, fx: [{ who: 'self', kind: 'selfBase' }], ai: false, by: p, card: 'Relentless Pursuit', src: c.iid });
  if (auto(s, p)) for (const r of s.players[p].zones.trash.filter(c => cd(s, c).name === 'Super Mega Death Rocket!, Jinx'))
    (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: 'Défausser 1 carte pour reprendre Super Mega Death Rocket! en main ?', cond: 'hand', fx: [{ who: 'self', kind: 'discard', n: 1 }, { who: 'self', kind: 'fromTrashToHand' }], by: p, card: 'Super Mega Death Rocket!, Jinx', src: r.iid });
  if (!s.fxRun && s.fxQueue && s.fxQueue.length) runFx(s);
  const sc = scoredOf(s, p);
  if (sc.includes(b)) { log(s, `${seatName(s, p)} reprend ${nm} (déjà marqué ce tour : pas de point).`); return; }
  if (monument(s, b, p)) { log(s, `${seatName(s, p)} conquiert ${nm} : pas de point avant son 3e tour (Forgotten Monument).`); return; }
  sc.push(b);
  if (auto(s, p)) huntXp(s, b, p, 'conquête');
  if (pl.score >= s.winScore - 1 && !s.bfs.every((_, i) => sc.includes(i))) {
    const n = draw(s, p, 1);
    log(s, `⚔ ${seatName(s, p)} conquiert ${nm}. Point final : il faut avoir marqué chaque champ de bataille ce tour, ${seatName(s, p)} pioche ${n} carte à la place.`);
    return;
  }
  if (otterpus(s, p)) { const k = draw(s, p, 1); return log(s, `⚔ ${seatName(s, p)} conquiert ${nm} : Otterpus, il pioche ${k} au lieu de marquer.`); }
  if (!addScore(s, p, 1)) return;
  log(s, `⚔ ${seatName(s, p)} conquiert ${nm} (+1 point, total ${pl.score}).`);
  winCheck(s, p);
}
// Victory: at least the Victory Score and strictly more than the opponent
const noScore = (s, p) => s.bfs.some(b => b.units[other(p)].some(u => cd(s, u).name === 'Tianna Crownguard')); // "opponents can't score points"
function addScore(s, p, n) { // the points really gained
  if (noScore(s, p)) { log(s, `Tianna Crownguard : ${seatName(s, p)} ne marque pas.`); return 0; }
  s.players[p].score += n; ptsScored(s, p); return n;
}
function winCheck(s, p) {
  const me = s.players[p].score, op = s.players[other(p)].score;
  if (me >= s.winScore && me > op && !s.winner) { s.winner = p; log(s, `🏆 ${seatName(s, p)} atteint ${me} points et gagne la partie !`); }
}
// a battlefield is only controlled while its controller has units there; a hidden card there is lost with control
function syncCtrl(s) {
  for (const b of s.bfs) {
    if (b.ctrl && !b.units[b.ctrl].length) b.ctrl = null;
    const h = b.hidden && b.hidden[0];
    if (h && b.ctrl !== h.owner) for (const x of b.hidden.splice(0)) { toTrash(s, x); log(s, `La carte cachée de ${seatName(s, x.owner)} (${name(s, x)}) est révélée et défaussée : champ de bataille perdu.`); }
  }
}
function kill(s, f) {
  if (f.arr) { f.i = f.arr.indexOf(f.c); if (f.i < 0) return; } // f may be stale (earlier deaths in the same effect)
  // Guardian Angel (equipped): "If I would die, kill Guardian Angel instead. Heal me, exhaust me, and recall me." (mandatory)
  const ga = f.p && cd(s, f.c).type === 'Unit' && ['bf', 'base'].includes(f.zone) && gearOn(s, f.c).find(g => cd(s, g).name === 'Guardian Angel');
  if (ga) {
    const gf = find(s, ga.iid); if (gf) { gf.arr.splice(gf.i, 1); ga.att = null; toTrash(s, ga); }
    f.arr.splice(f.arr.indexOf(f.c), 1); Object.assign(f.c, { dmg: 0, ex: true }); s.players[f.p].zones.base.push(f.c); // indexOf, not f.i: in a base, removing the Angel shifted the unit
    log(s, `${name(s, f.c)} ne meurt pas : Guardian Angel est détruit à sa place, l’unité est soignée, épuisée et rappelée à la base.`);
    syncCtrl(s); return;
  }
  if (f.p && cd(s, f.c).type === 'Unit' && ['bf', 'base'].includes(f.zone) && champSave(s, f)) return;
  if (f.p && cd(s, f.c).type === 'Unit' && ['bf', 'base'].includes(f.zone)) {
    const back = why => { const i = f.arr.indexOf(f.c); if (i >= 0) f.arr.splice(i, 1); detach(s, f.c); Object.assign(f.c, { dmg: 0, ex: true }); s.players[f.p].zones.base.push(f.c); log(s, `${name(s, f.c)} ne meurt pas : rappelé épuisé à la base (${why}).`); syncCtrl(s); };
    // Zhonya's Hourglass: "The next time a friendly unit would die, kill this instead. Recall that unit exhausted."
    const zh = s.players[f.p].zones.base.find(g => cd(s, g).name === "Zhonya's Hourglass" && !g.att);
    if (zh) { const zb = s.players[f.p].zones.base; zb.splice(zb.indexOf(zh), 1); toTrash(s, zh); return back("Zhonya's Hourglass est détruit à sa place"); }
    // Unlicensed Armory: "The next time it dies this turn, you may pay :rb_rune_fury: to recall it exhausted instead."
    if (f.c.armory === s.turn) {
      delete f.c.armory;
      if (!auto(s, f.p)) log(s, `↳ Unlicensed Armory : ${seatName(s, f.p)} peut payer 1 puissance Fury pour rappeler ${name(s, f.c)} épuisé au lieu qu'il meure (à la main).`);
      else if (pay(s, f.p, { e: 0, p: [['Fury']] })) return back('Unlicensed Armory, 1 puissance Fury payée');
    }
  }
  if (f.c.retreat === s.turn && cd(s, f.c).type === 'Unit' && f.p) {
    f.arr.splice(f.i, 1); detach(s, f.c); const by = f.c.retreatBy || 'Tactical Retreat'; Object.assign(f.c, { dmg: 0, ex: true, retreat: null, retreatBy: null }); s.players[f.p].zones.base.push(f.c);
    log(s, `${name(s, f.c)} échappe à la mort : soigné, épuisé et rappelé à la base (${by}).`); return;
  }
  const L = f.p && ['bf', 'base'].includes(f.zone) && cd(s, f.c).type === 'Unit' && f.c.buff > 0 && legendOf(s, f.p);
  if (L && !L.ex && cd(s, L).name === 'Sett, The Boss' && auto(s, f.p) && pay(s, f.p, { e: 0, p: [null] })) {
    L.ex = true; f.arr.splice(f.i, 1); Object.assign(f.c, { buff: 0, dmg: 0, ex: true }); s.players[f.p].zones.base.push(f.c);
    log(s, `${name(s, f.c)} dépense son buff et est rappelé épuisé au lieu de mourir (Sett).`); return;
  }
  // Altar of Blood: a unit there about to die in combat leaves the fight at once (healed, exhausted, recalled); its
  // controller then pays 3 Power to keep it that way, or it dies after all
  if (s.fighting === f.bf && f.zone === 'bf' && f.p && cd(s, f.c).type === 'Unit' && bfName(s, f.bf) === 'Altar of Blood' && !f.c.altar) {
    const cost = { e: 0, p: [null, null, null] };
    if (!auto(s, f.p)) log(s, `↳ Altar of Blood : ${seatName(s, f.p)} peut payer 3 puissance pour soigner, épuiser et rappeler ${name(s, f.c)} au lieu qu'il meure (à la main).`);
    else if (R.planCost(runesOf(s, f.p), s.players[f.p].pool || newPool(), cost)) {
      f.arr.splice(f.i, 1); Object.assign(f.c, { dmg: 0, ex: true, altar: true }); s.players[f.p].zones.base.push(f.c);
      log(s, `${name(s, f.c)} échappe à la mort pour l'instant (Altar of Blood).`);
      (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: `Payer 3 puissance pour sauver ${name(s, f.c)} (soigné, épuisé, rappelé) ? Sinon il meurt.`, pay: cost, fx: [{ who: 'self', kind: 'altarKeep', iid: f.c.iid }], elseFx: [{ who: 'self', kind: 'killIid', iid: f.c.iid }], ai: (cd(s, f.c).energy || 0) >= 4, by: f.p, card: 'Altar of Blood', src: f.c.iid });
      return;
    }
  }
  if (f.c.altar) delete f.c.altar;
  f.c.lastHp = cd(s, f.c).type === 'Unit' ? hp(s, f.c) : 0;
  const wasBuff = f.c.buff > 0, wasSt = !!f.c.st;
  if (cd(s, f.c).type === 'Unit' && f.p && ['bf', 'base'].includes(f.zone)) { // "alone": no other friendly unit here, counting units that die with it
    const loc = f.zone === 'bf' ? f.bf : 'base';
    if (!s.deadNow || s.deadNow.rev !== s.rev) s.deadNow = { rev: s.rev, at: [] };
    const others = f.arr.filter(u => u !== f.c && cd(s, u).type === 'Unit').length + s.deadNow.at.filter(x => x.p === f.p && x.loc === loc).length;
    f.c.diedAlone = others === 0; s.deadNow.at.push({ p: f.p, loc });
  }
  if (cd(s, f.c).type === 'Unit') s.lastKill = { turn: s.turn, e: cd(s, f.c).energy || 0, p: cd(s, f.c).power || 0, m: f.c.lastHp };
  const dc = f.c.deathCh; delete f.c.deathCh;
  if (dc && dc.turn === s.turn) { const k = channel(s, dc.p, 1); s.players[dc.p].zones.runes.slice(z0(k)).forEach(r => (r.ex = true)); if (k) log(s, `${seatName(s, dc.p)} canalise 1 rune épuisée (Siphoning Strike).`); }
  const dg = f.c.deathGold; delete f.c.deathGold; delete f.c.winXp;
  if (dg && dg.turn === s.turn) makeTokens(s, dg.p, { name: 'Gold', n: 1, ex: true }, null, 'Deadly Flourish');
  const gearBf = cd(s, f.c).type === 'Gear' && f.p && !isToken(s, f.c) && (f.zone === 'bfgear' || (f.c.att && (find(s, f.c.att) || {}).zone === 'bf')); // Battlefield Armorer
  f.arr.splice(f.i, 1);
  const worn = cd(s, f.c).type === 'Unit' ? gearOn(s, f.c) : []; f.c.diedEmp = !!f.c.emp; // its Equipment's [Deathknell] is its own (Sacred Shears)
  detach(s, f.c);
  if (f.c.smite === s.turn && cd(s, f.c).type === 'Unit') { // Smite: "If it would die this turn, banish it instead."
    delete f.c.smite; Object.assign(f.c, { ex: false, dmg: 0, buff: 0, tb: 0, st: false, emp: false });
    if (!isToken(s, f.c)) s.players[f.c.owner].zones.banish.unshift(f.c);
    log(s, `${name(s, f.c)} est banni au lieu de mourir (Smite).`); syncCtrl(s); return;
  }
  if (cd(s, f.c).type === 'Gear' && f.p) (s.gearT || (s.gearT = {}))[f.p] = s.turn;
  toTrash(s, f.c);
  log(s, `☠ ${name(s, f.c)} est détruit.`);
  if (gearBf) for (const u of unitsOf(s, f.p).filter(u => cd(s, u).name === 'Battlefield Armorer')) (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: `Payer 1 énergie pour reprendre ${name(s, f.c)} en main ?`, pay: { e: 1, p: [] }, fx: [{ who: 'self', kind: 'trashHand' }], by: f.p, card: 'Battlefield Armorer', src: u.iid, ctxIid: f.c.iid });
  if (f.p && cd(s, f.c).type === 'Unit' && (f.zone === 'bf' || f.zone === 'base')) legendTrigger(s, other(f.p), 'enemyDies');
  const at = f.bf != null ? f.bf : null, own = f.p || f.c.owner;
  const twice = 1 + (mineOnBoard(s, own).some(u => cd(s, u).name === 'Karthus, Eternal') ? 1 : 0) + (at != null && gearAt(s, at, own).some(g => cd(s, g).name === 'Detonation Amplifier') ? 1 : 0);
  for (let i = 0; i < twice; i++) { if (!(cd(s, f.c).type === 'Gear' && /\[Equip\]/.test(cd(s, f.c).text || ''))) trigger(s, f.c, 'deathknell', own, at); for (const g of worn) trigger(s, g, 'deathknell', own, at, { wearer: f.c.iid }); }
  if (s.fighting != null && f.zone === 'bf') trigger(s, f.c, 'dieCombat', own, at);
  if (wasSt && at != null && f.p) for (const u of s.bfs[at].units[other(f.p)].filter(u => cd(s, u).name === 'Storm Raptor')) { const k = draw(s, other(f.p), 1); log(s, `${seatName(s, other(f.p))} pioche ${k} (Storm Raptor).`); }
  if (f.p && cd(s, f.c).type === 'Unit' && ['bf', 'base'].includes(f.zone)) { unitsEv(s, other(f.p), 'enemyDies'); if (at != null) unitsEv(s, other(f.p), 'enemyDiesHere', {}, u => bfOf(s, u) === at); }
  // Black Rose Sanctum: the first non-token unit of each player dying there each turn gives them a Recruit
  if (at != null && f.p && cd(s, f.c).type === 'Unit' && !isToken(s, f.c) && bfName(s, at) === 'Black Rose Sanctum' && (s.brs || (s.brs = {}))[f.p] !== s.turn) { s.brs[f.p] = s.turn; bfTrigger(s, at, 'unitDies', f.p); }
  if (f.p && cd(s, f.c).type === 'Unit') for (const u of mineOnBoard(s, f.p)) trigger(s, u, 'allyDies', f.p, null, { deadNotRecruit: !/Recruit/.test(cd(s, f.c).name || '') });
  if (f.p && cd(s, f.c).type === 'Unit' && ['bf', 'base'].includes(f.zone)) afterDeath(s, f.p, f.c, wasBuff, wasSt);
}
// A unit of q died: Vanguard Helm (it was buffed), Solari Shrine (it was a stunned enemy), Immortal Phoenix (killed by a spell)
function afterDeath(s, q, c, wasBuff, wasSt) {
  (s.diedT || (s.diedT = {}))[q] = s.turn;
  if (s.inBegin === s.turn && q === s.active) (s.diedBegin || (s.diedBegin = {}))[q] = s.turn; // Shadow Watcher
  const o = other(q), Q = s.fxQueue || (s.fxQueue = []), n0 = Q.length;
  if (s.inBegin === s.turn && q === s.active && (s.shard || {})[q] !== s.turn) { const g = s.players[q].zones.base.find(g => cd(s, g).name === 'Shard of Undoing'); if (g) { (s.shard || (s.shard = {}))[q] = s.turn; Q.push({ who: 'opp', kind: 'sacrifice', n: 1, by: q, card: 'Shard of Undoing', src: g.iid }); } }
  if (wasBuff) for (const g of s.players[q].zones.base.filter(g => cd(s, g).name === 'Vanguard Helm')) Q.push({ who: 'self', kind: 'buff', by: q, card: 'Vanguard Helm', src: g.iid });
  if (wasSt) for (const g of s.players[o].zones.base.filter(g => cd(s, g).name === 'Solari Shrine' && !g.ex)) Q.push({ who: 'self', kind: 'may', text: 'Épuiser Solari Shrine pour piocher 1 ?', exMe: true, fx: [{ who: 'self', kind: 'draw', n: 1 }], by: o, card: 'Solari Shrine', src: g.iid });
  const sp = s.curFx && s.curFx.spell ? s.curFx.by : null;
  if (sp) for (const ph of s.players[sp].zones.trash.filter(x => cd(s, x).name === 'Immortal Phoenix' && x !== c))
    Q.push({ who: 'self', kind: 'may', text: 'Payer 1 énergie et 1 puissance Fury pour jouer Immortal Phoenix depuis votre défausse ?', pay: { e: 1, p: [['Fury']] }, fx: [{ who: 'self', kind: 'playMe' }], by: sp, card: 'Immortal Phoenix', src: ph.iid });
  if (Q.length > n0 && !s.fxRun) runFx(s);
}
// "If another unit you control here would die, if it has less Might than me, instead heal it, exhaust it, and recall it" (Soraka);
// "Once each turn, if I would die, you may kill a friendly unit to heal me, exhaust me, and recall me instead" (Mordekaiser)
function champSave(s, f) {
  const c = f.c, p = f.p, here = f.zone === 'bf' ? s.bfs[f.bf].units[p] : s.players[p].zones.base;
  const back = why => { f.arr.splice(f.arr.indexOf(c), 1); detach(s, c); Object.assign(c, { dmg: 0, ex: true }); s.players[p].zones.base.push(c); log(s, `${name(s, c)} ne meurt pas : soigné, épuisé et rappelé à la base (${why}).`); syncCtrl(s); return true; };
  if (f.zone === 'bf' && here.some(u => u !== c && cd(s, u).name === 'Soraka, Wanderer' && hp(s, u) > hp(s, c))) return back('Soraka, Wanderer');
  if (cd(s, c).name === 'Mordekaiser, Twice Slain' && (s.champOnce || {})[c.iid + 'save'] !== s.turn) {
    const fod = unitsOf(s, p).filter(u => u !== c).sort((x, y) => isToken(s, y) - isToken(s, x) || hp(s, x) - hp(s, y))[0];
    if (!fod) return false;
    if (!auto(s, p)) { log(s, `↳ Mordekaiser, Twice Slain : vous pouvez tuer une unité alliée pour le sauver (à la main).`); return false; }
    (s.champOnce || (s.champOnce = {}))[c.iid + 'save'] = s.turn;
    const g = find(s, fod.iid); if (g) kill(s, g);
    return back(`Mordekaiser, ${name(s, fod)} meurt à sa place`);
  }
  return false;
}
const mineOnBoard = (s, p) => [...s.players[p].zones.base, ...s.players[p].zones.legend, ...s.bfs.flatMap(b => b.units[p])];
// A unit's triggered ability: its effects are queued like play effects (choices become prompts).
const BF_EV = { conquer: 'conquête', hold: 'tenir', defend: 'défense', combat: 'combat', begin: 'début de tour', beginAll: 'début de tour', firstBegin: 'premier tour', hide: 'carte cachée', unitDies: 'unité détruite', bounce: 'retour en main', playUnit: 'unité jouée', playUnitFirst: 'unité jouée', playHereFirst: 'carte jouée', playSpell: 'sort joué', chooseFriendly: 'sort sur une unité' };
const bfName = (s, b) => (s.bfs[b] && s.bfs[b].card ? cd(s, s.bfs[b].card).name : '');
// cards revealed from the top of a deck: both players see them (the client shows the last reveal once)
function showCards(s, p, cards, why) {
  for (const c of cards) if (cd(s, c).name === 'Undertitan' && c.owner === p) { const pl = s.players[p]; (pl.pool || (pl.pool = newPool())).e += 2; log(s, `Undertitan révélé : ${seatName(s, p)} ajoute 2 énergie à sa réserve.`); }
  s.shown = { by: p, cids: cards.map(c => c.cid), why: why || '', seq: ((s.shown && s.shown.seq) || 0) + 1 }; }
const ctrlNamed = (s, p, n) => s.bfs.some((b, i) => b.ctrl === p && bfName(s, i) === n);
const bfOf = (s, c) => s.bfs.findIndex(b => b.units.p1.includes(c) || b.units.p2.includes(c));
// a player's own turn number (1, 2, 3...): Forgotten Monument
const ownTurn = (s, p) => (p === s.first ? Math.ceil(s.turn / 2) : Math.floor(s.turn / 2));
const monument = (s, b, p) => bfName(s, b) === 'Forgotten Monument' && ownTurn(s, p) < 3;
// Battlefields that change what a card costs (paid in auto mode): Vaults of Helia, Ornn's Forge, Marai Spire,
// Mystic Vortex, Sandswept Tomb, Dragon Roost
// Orianna, Mechanical Marvel at a battlefield: once each turn, a gear costs 1 Energy and 1 Power less
const oriDisc = (s, p, d) => d.type === 'Gear' && (s.oriT || {})[p] !== s.turn && s.bfs.some(b => b.units[p].some(u => cd(s, u).name === 'Orianna, Mechanical Marvel'));
function bfCostMod(s, p, d, k, a, toBf, cost, o) {
  let e = cost.e, pw = cost.p.slice();
  if (!o.free && !o.fromHidden && d.name === 'Jhin, Meticulous Killer' && (s.spell4 || {})[p] === s.turn && e + pw.length > 1) { e = 0; pw = [['Mind']]; } // "you may play me for 1 Mind"
  if (!o.free && !o.fromHidden && d.name === "Hold 'Em" && (s.bfPlay || {})[p] === s.turn) e = Math.max(0, e - 2);
  if (!o.free && !o.fromHidden && oriDisc(s, p, d)) { e = Math.max(0, e - 1); pw = pw.slice(1); }
  const tok = d.supertype === 'Token';
  if (!o.free && d.type === 'Unit' && !tok && s.vaults && s.vaults.p === p && s.vaults.turn === s.turn) e++;
  if (!o.free && d.type === 'Gear' && !tok && ctrlNamed(s, p, "Ornn's Forge") && (s.ornn || {})[p] !== s.turn) e = Math.max(0, e - 1);
  if (o.repN && ctrlNamed(s, p, 'Marai Spire')) e = Math.max(0, e - o.repN);
  const sd = s.showdown;
  if (sd && bfName(s, sd.bf) === 'Mystic Vortex' && (k.reaction || o.fromHidden)) pw.push(null);
  if (d.type === 'Spell' && (Array.isArray(a.targets) ? a.targets : []).some(id => { const f = find(s, id); return f && f.zone === 'bf' && f.p === p && bfName(s, f.bf) === 'Sandswept Tomb'; })) pw = pw.slice(1);
  if (d.type === 'Unit' && toBf != null && bfName(s, toBf) === 'Dragon Roost' && (d.tags || []).includes('Dragon') && s.bfs[toBf].ctrl !== p) pw.push(null, null);
  return { ...cost, e, p: pw };
}
// a unit or gear played at battlefield b: Rakelstake, Star Spring, Valley of Idols
function bfPlayed(s, b, p, c, d) {
  const n = bfName(s, b), m = s.bfFirst || (s.bfFirst = {});
  const first = k => { const key = k + b + p; if (m[key] === s.turn) return false; m[key] = s.turn; return true; };
  if (n === 'Rakelstake' && first('rk')) bfTrigger(s, b, 'playHereFirst', p);
  if (d.type !== 'Unit') return;
  if (n === 'Star Spring' && !isToken(s, c) && first('ss')) bfTrigger(s, b, 'playUnitFirst', p, { notIid: c.iid });
  if (n === 'Valley of Idols') bfTrigger(s, b, 'playUnit', p, { src: c.iid });
}
// a unit leaving battlefield b by a move: Back-Alley Bar
function leftBf(s, c, b) {
  if (bfName(s, b) !== 'Back-Alley Bar' || cd(s, c).type !== 'Unit') return;
  if (!auto(s, c.owner)) return log(s, `↳ Back-Alley Bar : ${name(s, c)} gagne +1 force ce tour (à appliquer à la main).`);
  c.tb = (c.tb || 0) + 1; log(s, `${name(s, c)} gagne +1 force ce tour (Back-Alley Bar).`);
}
// A battlefield's ability: always written in the log; applied by the engine in auto mode, by hand otherwise.
function bfTrigger(s, b, ev, p, ctx = {}) {
  const bf = s.bfs[b]; if (!bf || !bf.card) return;
  const d = cd(s, bf.card), fx = (R.BF_FX[d.name] || {})[ev];
  if (!fx || !fx.length) return;
  const q = fx.map(e => ({ ...e, by: p, card: d.name, src: bf.card.iid, bfAt: b, ...ctx }));
  if (q.every(e => e.cond && e.cond !== 'oncePerTurn' && !mayCond(s, p, e))) return; // nothing can happen: no log line
  if (!auto(s, p)) { log(s, `↳ ${d.name} (${BF_EV[ev]}, ${seatName(s, p)}) : « ${d.text} » À appliquer à la main.`); return; }
  log(s, `↳ ${d.name} (${BF_EV[ev]}, ${seatName(s, p)}) : effet du champ de bataille.`);
  (s.fxQueue || (s.fxQueue = [])).push(...q);
  if (!s.fxRun) runFx(s);
}
// A [Deploy] gear's ability (R.DEPLOY_FX), like a battlefield's: applied in auto mode, written in the log otherwise
function deployTrigger(s, g, ev, p, b) {
  const d = cd(s, g), fx = ((R.DEPLOY_FX || {})[d.name] || {})[ev];
  if (!fx || !fx.length) return;
  if (!auto(s, p)) { log(s, `↳ ${d.name} : « ${d.text} » À appliquer à la main.`); return; }
  log(s, `↳ ${d.name} : capacité déclenchée.`);
  (s.fxQueue || (s.fxQueue = [])).push(...fx.map(e => ({ ...e, by: p, card: d.name, src: g.iid, bfAt: b })));
  if (!s.fxRun) runFx(s);
}
// holding a battlefield: the opponent's [Deploy] gear there is killed, mine triggers
function deployHold(s, b, p) {
  for (const g of gearAt(s, b, other(p)).slice()) { const f = find(s, g.iid); if (f) { log(s, `${name(s, g)} est détruit : ${seatName(s, p)} tient ce champ de bataille (Deploy).`); kill(s, f); } }
  for (const g of gearAt(s, b, p).slice()) deployTrigger(s, g, 'hold', p, b);
}
// A legend's passive ability: written in the log; applied by the engine in auto mode, by hand otherwise.
const legendOf = (s, p) => s.players[p].zones.legend[0];
function legendTrigger(s, p, ev, ctx = {}) {
  const L = legendOf(s, p); if (!L) return;
  const d = cd(s, L), fx = ((R.LEGEND_FX || {})[d.name] || {})[ev];
  if (!fx || !fx.length) return;
  const q = fx.map(e => ({ ...e, by: p, card: d.name, src: L.iid, bfAt: ctx.bf, ctxCost: ctx.cost, ctxMighty: ctx.mighty, ctxIid: ctx.iid, ctxDeploy: ctx.deploy, ctxSpent: ctx.spent }));
  const could = e => (!e.exMe || !L.ex) && (!e.cond || e.cond === 'oncePerTurn' || mayCond(s, p, e));
  if (!q.some(could)) return; // nothing would happen: no log line
  if (ctx.iid && ['playUnit', 'playGear'].includes(ev)) { const k = ev + ctx.iid + '|' + s.turn; if (s.legOnce === k) return; s.legOnce = k; } // one question per card played (Nasus)
  if (!auto(s, p)) { log(s, `↳ ${d.name} (légende) : « ${d.text} » À appliquer à la main.`); return; }
  log(s, `↳ ${d.name} (légende) : capacité déclenchée.`);
  (s.fxQueue || (s.fxQueue = [])).push(...q);
  if (!s.fxRun) runFx(s);
}
// can player p use this optional ("you may") effect now?
// "an occupied enemy battlefield" (weaker: whose enemy units have less total Might than the unit f)
const occBfs = (s, p, f, weaker) => s.bfs.map((b, i) => i).filter(i => { const us = s.bfs[i].units[other(p)].filter(u => cd(s, u).type === 'Unit'); return us.length && !(f.zone === 'bf' && f.bf === i) && (!weaker || us.reduce((t, u) => t + hp(s, u), 0) < hp(s, f.c)); });
function mayCond(s, p, e) {
  const here = e.bfAt != null && s.bfs[e.bfAt] ? s.bfs[e.bfAt].units[p].filter(c => cd(s, c).type === 'Unit') : [];
  switch (e.cond) {
    case 'hand': return s.players[p].zones.hand.length > 0;
    case 'ctrlSpent4': return e.bfAt != null && !!s.bfs[e.bfAt] && s.bfs[e.bfAt].ctrl === p && (e.ctxSpent || 0) >= 4;
    case 'runes<=4': return runesOf(s, p).length <= 4;
    case 'mightyHere': return here.some(c => hp(s, c) >= 5);
    case 'buffed': return unitsOf(s, p).some(c => c.buff > 0);
    case 'unitsHere': return here.length > 0;
    case 'gear3': return s.players[p].zones.base.filter(g => cd(s, g).type === 'Gear' && g.iid !== e.src).length >= 3;
    case 'runes7': return runesOf(s, p).length >= 7;
    case 'otherMight5': return unitsOf(s, p).filter(c => c.iid !== e.src).reduce((t, c) => t + hp(s, c), 0) >= 5;
    case 'poro': return unitsOf(s, p).some(c => c.iid !== e.src && (cd(s, c).tags || []).includes('Poro'));
    case 'legion': return !!e.legion;
    case 'oppNear': return s.players[other(p)].score >= s.winScore - 3;
    case 'notMyTurn': return s.active !== p;
    case 'runeDeckEmpty': return !s.players[p].zones.runeDeck.length;
    case 'paidExtra': return !!e.paidExtra;
    case 'notPaidExtra': return !e.paidExtra;
    case 'hiddenMyTurn': return e.hidBf != null && s.active === p;
    case 'notHiddenMyTurn': return !(e.hidBf != null && s.active === p);
    case 'weakBf': { const f = e.src && find(s, e.src); return !!f && occBfs(s, p, f, true).length > 0; }
    case 'ctxAtBf': { const f = e.ctxIid && find(s, e.ctxIid); return !!f && f.zone === 'bf'; }
    case 'ctxDragon': { const f = e.ctxIid && find(s, e.ctxIid); return !!f && (cd(s, f.c).tags || []).includes('Dragon'); }
    case 'firstGear': { const k = (s.gearN || {})[p]; return !!k && k.turn === s.turn && k.n === 1; }
    case 'units4here': return e.bfAt != null && s.bfs[e.bfAt].units[p].filter(c => cd(s, c).type === 'Unit').length >= 4;
    case 'legendEx': { const L = legendOf(s, p); return !!L && L.ex; }
    case 'handUnitsHere': return s.players[p].zones.hand.length > 0 && here.length > 0;
    case 'hand<=1': return s.players[p].zones.hand.length <= 1;
    case 'cost5': return (e.ctxCost || 0) >= 5;
    case 'cost7': return (e.ctxCost || 0) >= 7;
    case 'mightyPlayed': return !!e.ctxMighty;
    case 'oncePerTurn': { const k = 'once:' + e.card; if ((s.onceT || {})[k] === s.turn) return false; (s.onceT || (s.onceT = {}))[k] = s.turn; return true; }
    case 'xp6': return (s.players[p].xp || 0) >= 6;
    case 'showHidden': return s.players[p].zones.hand.some(c => R.kw(cd(s, c).text).hidden);
    case 'hasGear': return s.players[p].zones.base.some(g => cd(s, g).type === 'Gear' && /\[Equip\]/.test(cd(s, g).text || ''));
    case 'myTurn': return s.active === p;
    case 'showedOff': return !!e.showOff;
    case 'notLegion': return !e.legion;
    case 'legendReady': { const L = legendOf(s, p); return !!L && !L.ex; }
    case 'xp5': return (s.players[p].xp || 0) >= 5;
    case 'gear2': return s.players[p].zones.base.filter(g => cd(s, g).type === 'Gear').length >= 2;
    case 'anyGearMine': return s.players[p].zones.base.some(g => cd(s, g).type === 'Gear');
    case 'anyGear': return SEATS.some(q => s.players[q].zones.base.some(g => cd(s, g).type === 'Gear')) || s.bfs.some(b => b.gear && (b.gear.p1.length || b.gear.p2.length));
    case 'fromBf': return e.bfAt != null;
    case 'hiddenInHand': return s.players[p].zones.hand.some(c => R.kw(cd(s, c).text).hidden);
    case 'xp2': return (s.players[p].xp || 0) >= 2;
    case 'showdown': return !!s.showdown;
    case 'firstMove': { const f = e.src && find(s, e.src); return !!(f && f.c.moves && f.c.moves.turn === s.turn && f.c.moves.n === 1); }
    case 'fewerRunes': return runesOf(s, p).length < runesOf(s, other(p)).length;
    case 'runes4': return runesOf(s, p).length <= 4;
    case 'notHurt': { const f = e.src && find(s, e.src); return !!f && f.c.hurtT !== s.turn; }
    case 'rumble': return s.players[p].zones.trash.some(c => cd(s, c).type === 'Unit' && isMech(s, c)) && unitsOf(s, p).some(u => u.iid !== e.src);
    case 'inBegin': return s.inBegin === s.turn;
    case 'hiddenAtBf': return s.bfs.some(b => (b.hidden || []).some(h => h.owner === p));
    case 'oppSpell2': { const x = (s.spells || {})[other(p)]; return !!x && x.turn === s.turn && x.n >= 2; }
    case 'fourTags': { const tags = new Set(unitsOf(s, p).flatMap(c => cd(s, c).tags || [])); return ['Bird', 'Cat', 'Dog', 'Poro'].every(t => tags.has(t)); }
    case 'notShowedOff': return !e.showOff;
    case 'wasMighty': { const f = e.src && find(s, e.src); return !!f && (f.c.lastHp || 0) >= 5; }
    case 'diedAlone': case 'notAlone': { if (e.alone != null) return e.cond === 'diedAlone' ? e.alone : !e.alone; const n = (e.bfAt != null && s.bfs[e.bfAt] ? s.bfs[e.bfAt].units[p] : s.players[p].zones.base).filter(c => cd(s, c).type === 'Unit').length; return e.cond === 'diedAlone' ? n === 0 : n > 0; }
    case 'unitsAny': return unitsOf(s, p).length > 0;
    case 'unitsHereAny': return e.bfAt != null && !!s.bfs[e.bfAt] && SEATS.some(q => s.bfs[e.bfAt].units[q].some(c => cd(s, c).type === 'Unit'));
    case 'playedCard': return ((s.played || {})[p] || 0) > 0;
    case 'playedEquip': return (s.playedEq || {})[p] === s.turn;
    case 'chose2': { const k = (s.chose || {})[p]; return !!k && k.turn === s.turn && k.n >= 2; }
    case 'excess3': { const x = s.excess; return !!x && x.turn === s.turn && x.p === p && x.bf === e.bfAt && x.n >= 3; }
    case 'deployGear': return !!e.ctxDeploy;
    case 'spent4': return (e.ctxSpent || 0) >= 4;
    case 'iidEx': { const f = e.ctxIid && find(s, e.ctxIid); return !!f && ['base', 'bf'].includes(f.zone) && f.c.ex; }
    case 'legendNotEmp': { const L = legendOf(s, p); return !!L && !L.emp; }
    case 'hiddenMineHere': return e.bfAt != null && !!s.bfs[e.bfAt] && (s.bfs[e.bfAt].hidden || []).some(h => h.owner === p);
    case 'oneOtherHere': return here.filter(c => c.iid !== e.src).length === 1;
    case 'excess5': { const x = s.excess; return !!x && x.turn === s.turn && x.p === p && x.bf === e.bfAt && x.n >= 5; }
    case 'swain': { const t = (s.typesT || {})[p]; return !!t && t.turn === s.turn && ['Unit', 'Gear', 'Spell'].every(x => t.list.includes(x)); }
    case 'enemyAlone': return e.bfAt != null && !!s.bfs[e.bfAt] && s.bfs[e.bfAt].units[other(p)].filter(c => cd(s, c).type === 'Unit').length === 1;
    case 'deployHere': return e.bfAt != null && gearAt(s, e.bfAt, p).some(g => /\[Deploy\]/.test(cd(s, g).text || ''));
    case 'wasOpen': return !!e.wasOpen;
    case 'readyEnemyHere': return e.bfAt != null && !!s.bfs[e.bfAt] && s.bfs[e.bfAt].units[other(p)].some(c => cd(s, c).type === 'Unit' && !c.ex);
    case 'chose1': { const k = (s.chose || {})[p]; return !!k && k.turn === s.turn; }
    case 'selfAtBf': { const f = e.src && find(s, e.src); return !!f && f.zone === 'bf'; }
    case 'deadNotRecruit': return !!e.deadNotRecruit;
    case 'xp3': return (s.players[p].xp || 0) >= 3;
    case 'tokensElsewhere': return unitsOf(s, p).some(c => isToken(s, c) && bfOf(s, c) !== e.bfAt);
    case 'oriGear': { const all = [...s.players[p].zones.base, ...s.bfs.flatMap(b => b.units[p])]; return !all.some(c => c.anim) && s.players[p].zones.base.some(g => cd(s, g).type === 'Gear' && !isToken(s, g)); }
    default: return true;
  }
}
const EV = { attack: 'attaque', defend: 'défend', conquer: 'conquête', hold: 'tient', move: 'déplacement', deathknell: 'à sa mort (Deathknell)', winCombat: 'combat gagné', playSpell: 'sort joué', playUnit: 'unité jouée', allyDies: 'unité alliée détruite' };
function trigger(s, c, ev, p, bf, ctx = {}) {
  if (cd(s, c).type === 'Unit') for (const g of gearOn(s, c)) trigger(s, g, ev, p, bf, ctx); // gear only: no loop
  const d = cd(s, c), xp = (s.players[p] && s.players[p].xp) || 0;
  if (d.type === 'Legend' && ((R.LEGEND_FX || {})[d.name] || {})[ev]) return; // legendTrigger runs it: once, not twice
  if ((ev === 'hold' || ev === 'conquer') && !ctx.sky && d.type === 'Unit' && gearOn(s, c).some(g => cd(s, g).name === 'Skyfall of Areion')) trigger(s, c, ev === 'hold' ? 'conquer' : 'hold', p, bf, { ...ctx, sky: true });
  if (!ctx.svell && d.type === 'Unit' && gearOn(s, c).some(g => cd(s, g).name === 'Svellsongur')) trigger(s, c, ev, p, bf, { ...ctx, svell: true });
  let fx = R.triggerFx(d, ev).filter(e => !(e.needEmp && !c.emp && !(ev === 'deathknell' && c.diedEmp)) && !(e.needLv && xp < e.needLv));
  if (!fx.length) return;
  if (fx.every(e => e.cond && e.cond !== 'oncePerTurn' && e.kind !== 'may' && !mayCond(s, e.who === 'opp' ? other(p) : p, { ...e, src: c.iid, bfAt: bf, ...ctx, ...(ev === 'deathknell' && c.diedAlone != null ? { alone: c.diedAlone } : {}) }))) return; // nothing would happen
  if (fx.some(e => e.batch)) { const o = s.batchT || (s.batchT = {}), k = c.iid + ev; if (o[k] === s.rev) return; o[k] = s.rev; }
  if (fx.some(e => e.once)) { const o = s.champOnce || (s.champOnce = {}), k = c.iid + ev; if (o[k] === s.turn) return; o[k] = s.turn; }
  fx = fx.map(e => ({ ...e, ...ctx }));
  if (ev === 'move' && bf == null && /When I move to a battlefield/i.test(d.text || '')) return;
  log(s, `↳ ${d.name} (${EV[ev] || ev}) : capacité déclenchée.`);
  (s.fxQueue || (s.fxQueue = [])).push(...fx.map(e => ({ ...e, by: p, card: d.name, src: c.iid, bfAt: bf, ...(ev === 'deathknell' && c.diedAlone != null ? { alone: c.diedAlone } : {}) })));
  if (!s.fxRun) runFx(s);
}
const bfIdx = (s, c) => { const b = bfOf(s, c); return b < 0 ? null : b; };
function unitsEv(s, p, ev, ctx, keep) { for (const u of [...unitsOf(s, p), ...s.players[p].zones.base.filter(g => cd(s, g).type === 'Gear' && !g.att && !g.anim)]) if ((!keep || keep(u)) && R.triggerFx(cd(s, u), ev).length) trigger(s, u, ev, p, bfIdx(s, u), ctx); }
// c becomes Empowered: "When I become [Empowered]" (Apprentice Mage, Tail-Cloaked Matriarch, Kharox)
function empower(s, p, c, why) {
  if (c.emp) return; c.emp = true; log(s, `${name(s, c)} devient Empowered${why ? ` (${why})` : ''}.`);
  const f = find(s, c.iid); if (f && f.zone !== 'legend' && R.triggerFx(cd(s, c), 'empowered').length) trigger(s, c, 'empowered', p, bfIdx(s, c));
}
// [Empower] cost of f's card for p: Risen Altar, Baccai Sandspinner (3 less with 4 runes or fewer), 1 less per rune (Frostcoat Mother, Grumpy Rockbear)
// costs of [Equip] / [Empower] that are not runes: null when payable, an error text otherwise. bot: refuse to give up something valuable
function kwBlocked(s, p, c, kw, bot) {
  const x = R.kwExtra(cd(s, c).text, kw); if (!x) return null;
  const z = s.players[p].zones, N = cd(s, c).name;
  if (x.ex && c.ex) return `${N} doit être redressé pour être Empowered.`;
  if (x.kill) { const l = sacList(s, p, { what: 'unit' }, c); if (!l.length) return `${N} : il faut une unité alliée à détruire.`; if (bot && !isToken(s, l[0])) return N; }
  if (x.disc && !z.hand.some(h => x.disc === 'any' || cd(s, h).type === x.disc)) return `${N} : il faut ${x.disc === 'any' ? 'une carte' : 'un sort'} en main à défausser.`;
  if (x.disc && bot && z.hand.length < 3) return N;
  if (x.rec && z.trash.length < x.rec) return `${N} : il faut ${x.rec} cartes dans votre défausse.`;
  if (x.xp && (s.players[p].xp || 0) < x.xp) return `Il faut ${x.xp} XP.`;
  return null;
}
// pays an [Equip] / [Empower] cost (runes, then the rest); ids: the cards the player chose to pay with. An error text, or null
function kwPay(s, p, c, kw, cost, ids) {
  const blk = kwBlocked(s, p, c, kw); if (blk) return blk;
  const x = R.kwExtra(cd(s, c).text, kw) || {}, z = s.players[p].zones, N = name(s, c), W = seatName(s, p), pick = l => l.find(u => (ids || []).includes(u.iid));
  if (auto(s, p)) {
    const can = k => R.planCost(runesOf(s, p), poolFor(s, p, 'none'), k), idle = x.orEx ? unitsOf(s, p).filter(u => !u.ex && cd(s, u).type === 'Unit').sort((a, b) => hp(s, a) - hp(s, b)) : [];
    const u = pick(idle) || (!can(cost) && idle[0]);
    if (u) { u.ex = true; log(s, `${W} épuise ${name(s, u)} (coût de ${N}).`); }
    else { if (x.or && !can(cost)) cost = x.or; if (!withPool(s, p, cd(s, c).type === 'Unit' ? ['unit'] : ['gear'], () => pay(s, p, cost))) return `Pas assez de runes pour ${kw === 'Equip' ? 'équiper' : 'Empower'} (${costText(cost)}).`; }
  } else poolPay(s, p, cost);
  if (x.ex) c.ex = true;
  if (x.xp) { s.players[p].xp -= x.xp; log(s, `${W} dépense ${x.xp} XP (coût de ${N}).`); }
  if (x.rec) { for (let i = 0; i < x.rec; i++) z.main.push(z.trash.pop()); log(s, `${W} recycle ${x.rec} cartes de sa défausse (coût de ${N}).`); recycled(s, p, x.rec); }
  if (x.disc) {
    const l = z.hand.filter(h => x.disc === 'any' || cd(s, h).type === x.disc).sort((a, b) => (cd(s, a).energy || 0) - (cd(s, b).energy || 0)), h = pick(l) || l[0];
    z.hand.splice(z.hand.indexOf(h), 1); toTrash(s, h); log(s, `${W} défausse ${name(s, h)} (coût de ${N}).`); discarded(s, p, [h]);
  }
  if (x.kill) { const l = sacList(s, p, { what: 'unit' }, c, ids); log(s, `${W} détruit ${name(s, l[0])} (coût de ${N}).`); kill(s, find(s, l[0].iid)); syncCtrl(s); }
  return null;
}
function empCost(s, p, f) {
  const d = cd(s, f.c); let cost = R.kwCost(d.text, 'Empower') || { e: 0, p: [] };
  if (f.zone === 'bf' && bfName(s, f.bf) === 'Risen Altar' && f.p === p) cost = cost.e ? { ...cost, e: cost.e - 1 } : { ...cost, p: cost.p.slice(1) };
  const n = runesOf(s, p).length;
  if (d.name === 'Baccai Sandspinner' && n <= 4) cost = { ...cost, e: Math.max(0, cost.e - 3) };
  if (['Frostcoat Mother', 'Grumpy Rockbear'].includes(d.name)) cost = { ...cost, e: Math.max(0, cost.e - n) };
  return cost;
}
// Token instances: an official token card when one exists (Recruit, Bird, Sprite, Gold), otherwise a drawn one.
function tokenCid(s, nm) {
  const ids = Object.keys(s.cd).filter(id => s.cd[id].supertype === 'Token' && s.cd[id].name === nm);
  return ids.sort((a, b) => (a.startsWith('tok-') ? 1 : 0) - (b.startsWith('tok-') ? 1 : 0))[0] || null;
}
// e: {name, n, ready, ex}; bf: battlefield index or null (base)
function makeTokens(s, p, e, bf, why) {
  const atBf = n => s.bfs.some(b => b.units[p].some(u => cd(s, u).name === n)), d0 = s.cd[tokenCid(s, e.name)];
  if (d0 && d0.type === 'Unit' && (d0.might || 0) < 3 && atBf('Heimerdinger, Academy Instructor') && tokenCid(s, 'Mech')) { log(s, `Heimerdinger : ${e.n > 1 ? 'des jetons' : 'un jeton'} Mech à la place (${e.name}).`); e = { ...e, name: 'Mech' }; }
  if (d0 && d0.type === 'Unit' && atBf('Zilean, Time Mage') && (s.zilT || {})[p] !== s.turn) { (s.zilT || (s.zilT = {}))[p] = s.turn; e = { ...e, n: (e.n || 1) + 1 }; log(s, 'Zilean, Time Mage : un jeton de plus.'); }
  const cid = tokenCid(s, e.name);
  if (!cid) return 0;
  const unit = s.cd[cid].type === 'Unit';
  const dest = bf != null && s.bfs[bf] ? (unit ? s.bfs[bf].units[p] : bgear(s.bfs[bf], p)) : s.players[p].zones.base;
  const renata = unit && onBoardNamed(s, p, 'Renata Glasc, Industrialist');
  const rdy = unit && ((s.enterReady || {})[p] === s.turn || onBoardNamed(s, p, 'Magma Wurm') || raider(s));
  for (let i = 0; i < (e.n || 1); i++) { const c = mk(s, cid, p); c.ex = renata ? false : e.ex || (unit && !e.ready && !rdy); if (e.tmp) c.tmpT = true; dest.push(c); }
  log(s, `${seatName(s, p)} crée ${e.n > 1 ? e.n + ' jetons' : 'un jeton'} ${e.name}${bf != null && s.bfs[bf] ? ' sur le champ de bataille' : ' dans sa base'}${why ? ` (${why})` : ''}.`);
  if (bf != null && s.bfs[bf] && unit) arrive(s, bf, p, true);
  if (unit && (s.rally || {})[p] === s.turn) for (const u of dest.slice(-(e.n || 1))) buff(s, u);
  if (unit) unitsEv(s, p, 'playToken');
  return e.n;
}
// buff: +1 Might if the unit has no buff yet (a unit holds at most one buff)
// buffs p spent: Fae Dragon plays a Gold for each
function buffSpent(s, p, n) { const k = n * unitsOf(s, p).filter(u => cd(s, u).name === 'Fae Dragon').length; if (k) makeTokens(s, p, { name: 'Gold', n: k, ex: true }, null, 'Fae Dragon'); }
function buff(s, c) {
  if (!(c.buff > 0) || cd(s, c).name === 'Lee Sin, Ascetic') c.buff = (c.buff || 0) + 1; // "I can have any number of buffs"
  log(s, `${name(s, c)} reçoit un buff (+1 force).`);
  if (cd(s, c).name === 'Simian Ancestor' && c.ex) { c.ex = false; log(s, `${name(s, c)} est redressé.`); }
  const f = find(s, c.iid), q = f && f.p; // Mistfall: "When you buff a friendly unit, you may pay :rb_rune_body: and exhaust this to ready it."
  if (q && c.ex) for (const g of s.players[q].zones.base.filter(g => cd(s, g).name === 'Mistfall' && !g.ex))
    (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: `Payer 1 puissance Body et épuiser Mistfall pour redresser ${name(s, c)} ?`, pay: { e: 0, p: [['Body']] }, exMe: true, fx: [{ who: 'self', kind: 'readyIid' }], by: q, card: 'Mistfall', src: g.iid, ctxIid: c.iid });
}
// Nocturne, Horrifying: "When you look at cards from the top of your deck and see me, you may play me for :rb_rune_rainbow:."
// The look is asked first, then the effect goes on with the rest (true: the effect was re-queued).
function nocturne(s, p, top, e) {
  if (e.noct) return false;
  const n = top.find(c => cd(s, c).name === 'Nocturne, Horrifying'); if (!n) return false;
  s.fxQueue.unshift({ who: 'self', kind: 'may', text: 'Vous voyez Nocturne, Horrifying : le jouer pour 1 puissance ?', pay: { e: 0, p: [null] }, fx: [{ who: 'self', kind: 'playMe' }], by: p, card: 'Nocturne, Horrifying', src: n.iid }, { ...e, noct: true });
  return true;
}
// Pirate's Haven: "When you ready a friendly unit, give it +1 :rb_might: this turn."
function haven(s, p, c) { const k = s.players[p].zones.base.filter(g => cd(s, g).name === "Pirate's Haven").length; if (k) { c.tb = (c.tb || 0) + k; log(s, `${name(s, c)} gagne +${k} force ce tour (Pirate's Haven).`); } }
// cards discarded from p's hand: "If you've discarded a card this turn" (Raging Soul), "When you discard me" (Flame Chompers, Scrapheap)
function discarded(s, p, cards) {
  if (!cards.length) return;
  (s.discT || (s.discT = {}))[p] = s.turn;
  unitsEv(s, p, 'discard');
  for (const c of cards) if (R.triggerFx(cd(s, c), 'discardMe').length) trigger(s, c, 'discardMe', p, null);
}
// cards recycled by p (Karma, Channeler: "When you recycle one or more cards, buff a friendly unit")
function recycled(s, p, n) { if (n > 0) unitsEv(s, p, 'recycle'); }
// [Hunt N]: gain N XP when the unit conquers or holds
function huntXp(s, b, p, why) {
  const xp = s.bfs[b].units[p].reduce((t, c) => t + kwOf(s, c).hunt, 0);
  if (xp) { s.players[p].xp = (s.players[p].xp || 0) + xp; (s.xpT || (s.xpT = {}))[p] = s.turn; log(s, `${seatName(s, p)} gagne ${xp} XP (Hunt, ${why}).`); }
}
// unit arrives at a battlefield: empty of enemies -> conquer, otherwise a showdown is pending
// Rule 344: a battlefield contested by arriving units opens a showdown, a combat one when enemy units are there.
// Without enemy units it is a non-combat showdown (344.2): both players may still play [Action]/[Reaction] cards
// before the arriving player conquers (348.2).
function arrive(s, b, side, quiet) {
  const bf = s.bfs[b];
  if (!bf.units[other(side)].length && bf.ctrl === side) return;
  if (s.sdDone) s.sdDone = s.sdDone.filter(i => i !== b);
  openShowdown(s, b, side);
}
const combatAt = (s, b) => ['p1', 'p2'].every(q => s.bfs[b].units[q].some(c => cd(s, c).type === 'Unit'));
// Seats played by the AI: they pay and resolve their card effects automatically. Humans do it by hand.
const auto = (s, p) => !!(s.auto && s.auto[p]);
// Showdown (rules 341-348, 464): units of both players at a battlefield. The attacker gets Focus first;
// the player with Focus plays an [Action]/[Reaction] or passes. Two passes in a row -> combat damage.
function openShowdown(s, b, att) {
  if (s.showdown) return; // one at a time; the others open once this one is over
  const bf = s.bfs[b];
  s.showdown = { bf: b, att, focus: att, passes: 0, fresh: true, last: null };
  const where = bf.card ? name(s, bf.card) : 'le champ de bataille';
  if (!combatAt(s, b)) { // non-combat showdown (rule 344.2): no attack / defend triggers
    log(s, `⚑ Affrontement sans combat sur ${where} : ${seatName(s, att)} arrive. Chacun peut jouer des cartes [Action]/[Reaction], puis passer ; ensuite ${seatName(s, att)} conquiert.`);
    for (const c of bf.units[att].slice()) trigger(s, c, 'showdown', att, b);
    return;
  }
  log(s, `⚔ Affrontement sur ${where} : ${seatName(s, att)} attaque. Chacun peut jouer des cartes [Action]/[Reaction], puis passer.`);
  for (const c of bf.units[att].slice()) trigger(s, c, 'attack', att, b);
  for (const g of gearAt(s, b, att).slice()) deployTrigger(s, g, 'attack', att, b);
  for (const c of bf.units[other(att)].slice()) trigger(s, c, 'defend', other(att), b);
  for (const u of unitsOf(s, other(att)).filter(u => cd(s, u).name === 'Loyal Pup' && !bf.units[other(att)].includes(u)))
    (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: 'Déplacer Loyal Pup sur le champ de bataille défendu ?', fx: [{ who: 'self', kind: 'followMove', loc: b }], by: other(att), card: 'Loyal Pup', src: u.iid });
  bfTrigger(s, b, 'defend', other(att));
  bfTrigger(s, b, 'combat', att);
  for (const q of [att, other(att)]) for (const c of bf.units[q].slice()) trigger(s, c, 'showdown', q, b);
}
function closeShowdown(s) {
  const sd = s.showdown; s.showdown = null;
  const bf = s.bfs[sd.bf], both = bf.units[sd.att].some(c => cd(s, c).type === 'Unit') && bf.units[other(sd.att)].some(c => cd(s, c).type === 'Unit');
  (s.sdDone || (s.sdDone = [])).push(sd.bf);
  if (!auto(s, sd.att)) log(s, both ? '↳ Combat à résoudre à la main (dégâts, morts, contrôle). Le bouton ⚔ fait le calcul si vous le souhaitez.' : '↳ Fin de l’affrontement : contrôle et points à la main.');
  else if (both) { act(s, { type: 'fight', bf: sd.bf, att: sd.att }, sd.att); if (s.fightWait) { s.fightWait.then = s.fightWait.then || 'next'; return; } }
  else if (bf.units[sd.att].length && !bf.units[other(sd.att)].length) { syncCtrl(s); if (bf.ctrl !== sd.att) conquer(s, sd.bf, sd.att); }
  nextShowdown(s);
}
// another battlefield still contested: the active player attacks there next
function nextShowdown(s) {
  if (s.showdown) return;
  const i = s.bfs.findIndex((b, k) => !(s.sdDone || []).includes(k) && b.units.p1.some(c => cd(s, c).type === 'Unit') && b.units.p2.some(c => cd(s, c).type === 'Unit'));
  if (i >= 0) return openShowdown(s, i, s.active);
  // still contested without enemies (units arrived during another showdown)
  for (const [k, b] of s.bfs.entries()) {
    const q = ['p1', 'p2'].find(q => b.units[q].some(c => cd(s, c).type === 'Unit') && !b.units[other(q)].length);
    if (q && !(s.sdDone || []).includes(k) && b.ctrl !== q && auto(s, q)) return openShowdown(s, k, q);
  }
}
// Resolve the top of the stack. AI cards: full effects. Human cards: only what the opponent decides or reveals.
function resolveTop(s) {
  const c = s.chain.pop(), cb = c.cb, d = cd(s, c), p = cb.by;
  delete c.cb;
  if (cb.jhin) jhinBanish(s, c);
  else if (cb.flow || /Banish this\./.test(d.text || '')) { s.players[c.owner].zones.banish.unshift(c); legendTrigger(s, c.owner, 'banishOwn'); }
  else if (cb.recycle) s.players[c.owner].zones.main.push(c); else toTrash(s, c);
  log(s, `${d.name} (${seatName(s, p)}) se résout.`);
  let fx = R.playFx(d, { legion: cb.legion, xp: s.players[p].xp || 0, hand: cb.hand });
  if (cb.apply === false) fx = fx.filter(e => e.who === 'opp');
  else if (cb.repeat) fx = [...fx, ...Array.from({ length: +cb.repeat }, (_, k) => fx.map(e => ({ ...e, grp: k + 1 }))).flat()];
  (s.fxPre || (s.fxPre = {}))[c.iid] = (cb.targets || []).slice();
  if ((cb.targets || []).length) (s.fxDeclared || (s.fxDeclared = {}))[c.iid] = true;
  const sh = cb.show;
  const tome = cb.caster && (s.tome || {})[cb.caster] === s.turn; if (tome) delete s.tome[cb.caster]; // Ravenborn Tome: the next spell deals 1 Bonus Damage
  s.fxQueue = [...fx.map(e => ({ ...e, n: e.n === 'showMight' ? (sh ? sh.m : 0) : e.n === 'showPower' ? (sh ? sh.p : 0) : e.n, by: p, card: d.name, src: c.iid, preBf: cb.bf, ...(cb.hidBf != null ? { hidBf: cb.hidBf } : {}), showOff: !!sh, paidExtra: !!cb.paidExtra, spell: true, ...(tome ? { tome: 1 } : {}) })), ...(s.fxQueue || [])];
  const run0 = s.fxRun; s.fxRun = true; // the spell's effects first, then its "when you play a spell" triggers
  if (cb.caster) for (const u of mineOnBoard(s, cb.caster)) trigger(s, u, 'playSpell', cb.caster, bfIdx(s, u), { ctxCost: d.energy || 0 });
  s.fxRun = run0;
  runFx(s);
  if (s.chain.length) s.chain[s.chain.length - 1].cb.seen = false;
  // stack empty during a showdown: Focus goes to the other player (rule 346)
  if (!s.chain.length && s.showdown) { s.showdown.focus = other(s.showdown.last || p); s.showdown.passes = 0; }
  return null;
}
// Jhin: spells banished with him; at four, they go to the trash, channel 4 runes and draw 1
function jhinBanish(s, c) {
  const p = c.owner, z = s.players[p].zones;
  c.jhin = true; z.banish.unshift(c);
  legendTrigger(s, p, 'banishOwn');
  const js = z.banish.filter(x => x.jhin);
  if (js.length < 4) return log(s, `${name(s, c)} est banni avec Jhin (${js.length}/4).`);
  z.banish = z.banish.filter(x => !x.jhin);
  for (const x of js) { delete x.jhin; toTrash(s, x); }
  const k = channel(s, p, 4), n = draw(s, p, 1);
  log(s, `Jhin : 4 sorts bannis vont à la défausse, ${seatName(s, p)} canalise ${k} runes et pioche ${n}.`);
}
// the first effect of a payFx ability is its cost: is there something to pay it with?
function canPayFx(s, p, c, ab) {
  const e = ab.fx[0], z = s.players[p].zones, F = e.filter || {};
  if (e.kind === 'target') return candidates(s, p, { ...e, src: c.iid }).length > 0;
  if (e.kind === 'recycleTrash') return z.trash.length >= e.n;
  return z[e.from].some(x => !F.types || F.types.includes(cd(s, x).type));
}
// can p use this activated ability now (Empower state, "use only if")? an error text, or null
function abilityBlocked(s, p, c, ab) {
  if ((ab.needEmp || ab.disemp) && !c.emp) return 'Il faut être Empowered.';
  if (ab.notEmp && c.emp) return 'Déjà Empowered.';
  if (ab.payFx && !canPayFx(s, p, c, ab)) return 'Rien ne peut payer le coût de cette capacité.';
  if (ab.useIf && !mayCond(s, p, { cond: ab.useIf, src: c.iid })) return ({ weakBf: 'Aucun champ de bataille ennemi occupé par des unités plus faibles.', selfAtBf: 'Utilisable seulement sur un champ de bataille.', chose1: 'Utilisable après avoir choisi une unité ennemie ce tour.', playedEquip: 'Utilisable seulement si vous avez joué un équipement ce tour.', playedCard: 'Legion : jouez d’abord une carte ce tour.', chose2: 'Utilisable après avoir choisi deux fois des unités ou équipements ennemis ce tour.', myTurn: 'Utilisable seulement pendant votre tour.' })[ab.useIf] || 'Condition non remplie.';
  return null;
}
function abilityCost(s, p, ab) {
  if (ab.costLess !== 'temporary') return ab.cost;
  const n = unitsOf(s, p).filter(u => u.tmpT || R.kw(cd(s, u).text).temporary).length;
  return { ...ab.cost, e: Math.max(0, ab.cost.e - n) };
}
// Fiora: "when one of your units becomes [Mighty]"
// A card both players have seen stays revealed once back in a hand (returned from the board, the trash, the stack...);
// it becomes secret again only when it goes back into a deck.
function revealWatch(s) {
  const pub = [...(s.chain || []), ...s.bfs.flatMap(b => [...b.units.p1, ...b.units.p2, ...(b.gear ? [...(b.gear.p1 || []), ...(b.gear.p2 || [])] : [])])];
  for (const p of SEATS) { const z = s.players[p].zones; pub.push(...z.base, ...z.legend, ...z.champion, ...z.trash, ...z.banish); }
  for (const c of pub) if (c && !c.fd) c.pub = true;
  for (const p of SEATS) {
    const z = s.players[p].zones;
    for (const c of z.hand) if (c.pub) { c.rev = true; delete c.pub; }
    for (const c of [...z.main, ...z.runeDeck]) { c.rev = false; delete c.pub; }
  }
}
// state check: a unit whose damage reaches its Might dies (a Might loss after the damage: Thousand-Tailed Watcher).
// Seats in auto mode only: a manual player handles their damage counters by hand.
function deathWatch(s) {
  let any = false;
  for (const p of SEATS) if (auto(s, p)) for (const c of unitsOf(s, p)) if ((c.dmg || 0) > 0 && c.dmg >= lethal(s, c)) { const f = find(s, c.iid); if (f) { kill(s, f); any = true; } }
  if (any) syncCtrl(s);
}
// a prompt that nothing on the board can answer any more is dropped (Demacian Illuminators: every unit that could take
// the buff died in the same fight)
function staleWatch(s) {
  for (let q; (q = s.pending) && ['buff', 'sacrifice', 'target'].includes(q.kind);) {
    const live = id => { const f = find(s, id); return !!f && !['trash', 'hand', 'main', 'banish', 'runeDeck'].includes(f.zone); };
    const ok = q.kind === 'target' ? q.opts.some(live)
      : (q.kind === 'sacrifice' && q.bf != null ? s.bfs[q.bf].units[q.to] : unitsOf(s, q.to)).some(u => q.kind === 'sacrifice' ? cd(s, u).type === 'Unit' : (!q.opts || q.opts.includes(u.iid)) && u.iid !== q.exclude && (!q.exOnly || u.ex));
    if (ok) return;
    log(s, `${q.card} : plus aucun choix possible.`);
    s.pending = null; runFx(s);
  }
}
function mightyWatch(s) {
  const was = s.mighty || (s.mighty = {});
  for (const p of SEATS) {
    const now = unitsOf(s, p).filter(c => hp(s, c) >= 5).map(c => c.iid), before = was[p];
    was[p] = now;
    if (before && now.some(id => !before.includes(id))) legendTrigger(s, p, 'becomeMighty');
    if (before) for (const id of now.filter(id => !before.includes(id))) unitsEv(s, p, 'allyMighty', { ctxIid: id });
  }
}
function attWatch(s) { for (const p of SEATS) for (const g of s.players[p].zones.base) if (g.att !== (g.attW || null)) { g.attW = g.att || null; if (g.att) g.attT = s.turn; } }
function exWatch(s) {
  for (const p of SEATS) { const k = unitsOf(s, p).filter(c => c.exW === false && c.ex).length; const se = k >= 3 && unitsOf(s, p).find(u => cd(s, u).name === 'Seraphine, Inspiring');
    if (se && (s.seraOnce || (s.seraOnce = {}))[p] !== s.turn) { s.seraOnce[p] = s.turn; (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: 'Piocher 1 (Seraphine, Inspiring) ?', fx: [{ who: 'self', kind: 'draw', n: 1 }], by: p, card: 'Seraphine, Inspiring', src: se.iid }); } }
  for (const p of SEATS) for (const c of unitsOf(s, p)) {
    const was = c.exW; c.exW = !!c.ex;
    if (was == null || was === c.exW) continue;
    if (c.ex) { trigger(s, c, 'exhausted', p, bfIdx(s, c)); unitsEv(s, p, 'otherExhausted', {}, u => u !== c); }
    else trigger(s, c, 'readied', p, bfIdx(s, c));
  }
}
// units of p at the location of the effect's source card ("here")
function hereUnits(s, e, p) {
  const f = e.src && find(s, e.src), at = e.bfAt != null ? e.bfAt : f && f.zone === 'bf' ? f.bf : null;
  return (at != null ? s.bfs[at].units[p] : s.players[p].zones.base).filter(c => cd(s, c).type === 'Unit');
}
const unitsOf = (s, p) => [...s.players[p].zones.base, ...s.bfs.flatMap(b => b.units[p])].filter(c => cd(s, c).type === 'Unit');
// Resolve queued play effects in order; stop at the first one that needs a player's choice.
function runFx(s) {
  s.fxRun = true;
  try { runFxLoop(s); } finally { s.fxRun = false; s.curFx = null; }
  if (!s.pending && !(s.fxQueue && s.fxQueue.length)) { delete s.fxPre; delete s.fxDeclared; delete s.fxMark; delete s.fxHit; delete s.modeUsed; }
}
function runFxLoop(s) {
  while (s.fxQueue && s.fxQueue.length && !s.pending) {
    const e = s.fxQueue.shift(), to = e.who === 'self' ? e.by : other(e.by), T = seatName(s, to);
    s.curFx = e;
    if (e.ifHidden && !e.fromHidden) continue; // "when you play me from face down"
    if (e.cond && e.kind !== 'may' && !mayCond(s, to, e)) continue;
    if (e.kind === 'draw') { const n = draw(s, to, e.n + (e.per === 'bfCtrl' || e.per === 'bfCtrlOther' ? s.bfs.filter((b, i) => b.ctrl === to && !(e.per === 'bfCtrlOther' && i === e.bfAt)).length : e.per === 'mighty' ? unitsOf(s, to).filter(c => hp(s, c) >= 5).length : 0)); log(s, `${T} pioche ${n} (${e.card}).`); }
    else if (e.kind === 'reveal') { for (const c of s.players[to].zones.hand) c.rev = true; log(s, `${T} révèle sa main (${e.card}).`); }
    else if (e.kind === 'token' && e.name === 'Bomb' && e.bfAt == null) { s.fxQueue.unshift({ ...e, kind: 'bomb' }); continue; } // "to a battlefield": chosen
    else if (e.kind === 'token') {
      const n = makeTokens(s, to, e, e.here ? e.bfAt : null, e.card);
      // Azir, Emperor of the Sands: "Your Sand Soldiers have [Weaponmaster]" (each Sand Soldier token played, from any source)
      const wm = e.wm || (e.name === 'Sand Soldier' && legendOf(s, to) && cd(s, legendOf(s, to)).name === 'Azir, Emperor of the Sands');
      const tok = n && wm && unitsOf(s, to).filter(u => cd(s, u).name === 'Sand Soldier').sort((x, y) => +y.iid.slice(1) - +x.iid.slice(1))[0];
      if (tok) s.fxQueue.unshift({ who: 'self', kind: 'may', text: 'Équiper un de vos équipements au Sand Soldier (Weaponmaster) ?', cond: 'hasGear', fx: [{ who: 'self', kind: 'equipBest' }], by: e.by, card: e.card, src: tok.iid });
    }
    else if (e.kind === 'counter') { // counter the spell just below on the stack
      const t = s.chain && s.chain[s.chain.length - 1];
      if (!t) continue;
      const td = cd(s, t), tp = td.power || 0, te = td.energy || 0;
      if (unitsOf(s, t.cb.by).some(u => u.emp && cd(s, u).name === 'Mel, Newly Awakened')) { log(s, `${td.name} ne peut pas être contré (Mel, Newly Awakened).`); continue; }
      const mine = (t.cb.targets || []).some(id => { const f = find(s, id); return f && f.p === e.by; });
      if ((e.maxE != null && te > e.maxE) || (e.maxP != null && tp > e.maxP) || (e.minP != null && tp < e.minP) || (e.mine && !mine)) { log(s, `${e.card} : ${td.name} ne peut pas être contré ainsi.`); continue; }
      if (e.steal && !e.decided && t.cb.by !== to && R.planCost(runesOf(s, to), s.players[to].pool || newPool(), { e: 0, p: [null] })) {
        s.fxQueue.unshift({ who: 'self', kind: 'may', text: `Payer 1 puissance pour prendre le contrôle de ${td.name} et refaire ses choix ? (sinon il est contré)`, pay: { e: 0, p: [null] }, fx: [{ who: 'self', kind: 'steal' }], elseFx: [{ ...e, decided: true }], by: e.by, card: e.card, src: e.src });
        continue;
      }
      s.fxStore = te; if (e.silence) s.silence = { p: t.cb.by, turn: s.turn };
      s.chain.pop(); delete t.cb; if (e.toHand) { t.rev = true; s.players[t.owner].zones.hand.push(t); } else toTrash(s, t); log(s, `${name(s, t)} est contré${e.toHand ? ' et retourne en main' : ''} (${e.card})${e.silence ? ` : ${seatName(s, s.silence.p)} ne peut plus jouer de sorts ce tour` : ''}.`);
    }
    else if (e.kind === 'target') {
      let opts = candidates(s, to, e).filter(id => (e.noDefl || !deflectBlocked(s, to, id, e.src)) && !((e.op === 'duel' || e.op === 'deathgrip') && id === s.fxMark));
      // "different units" / "at the same location": compared with the units this card already chose
      const hit = (s.fxHit || {})[e.src + '#' + (e.grp || 0)];
      if (hit && e.distinct) opts = opts.filter(id => !hit.ids.includes(id));
      if (hit && e.sameLoc && hit.loc) opts = opts.filter(id => locOf(s, id) === hit.loc);
      if (hit && e.diffLoc) opts = opts.filter(id => !(hit.locs || []).includes(locOf(s, id)));
      if (!opts.length) { log(s, `${e.card} : aucune cible valide.`); continue; }
      const pre = s.fxPre && s.fxPre[e.src], k = pre ? pre.findIndex(id => opts.includes(id)) : -1;
      const lost = pre && k < 0 ? pre.findIndex(id => String(id).startsWith('gone:')) : -1;
      if (lost >= 0) { pre.splice(lost, 1); log(s, `${e.card} : sa cible n’est plus en jeu.`); continue; }
      // declared targets first; once they are used up an optional target is skipped; a single legal one is automatic
      const pick = k >= 0 ? pre.splice(k, 1)[0] : e.opt && (s.fxDeclared || {})[e.src] ? null : opts.length === 1 && !e.opt ? opts[0] : undefined;
      if (pick) { applyTarget(s, e, pick, to); continue; }
      if (pick === null) continue; // optional target, none declared
      s.pending = { kind: 'target', to, n: 1, by: e.by, card: e.card, fx: e, opts, opt: !!e.opt };
      log(s, `${T} choisit une cible (${e.card}).`);
    } else if (['aoe', 'bfBuff', 'bfRecall', 'foxfire', 'bulletTime', 'bomb', 'stareDown', 'boneSkewer', 'rallyWar'].includes(e.kind)) {
      const opts = s.bfs.map((b, i) => i).filter(i => { const hb = hiddenHere(s, e); return hb == null || i === hb; }).filter(i => ['bomb', 'boneSkewer'].includes(e.kind) || (e.kind === 'stareDown' ? stareN(s, i, to) > 0 : e.kind === 'rallyWar' ? s.bfs[i].units[other(to)].length > 0 : ['aoe', 'foxfire', 'bulletTime'].includes(e.kind) ? s.bfs[i].units[other(to)].length : e.mine || e.kind === 'bfRecall' ? s.bfs[i].units[to].length : s.bfs[i].units.p1.length + s.bfs[i].units.p2.length));
      if (!opts.length) continue;
      const pick = opts.includes(e.preBf) ? e.preBf : opts.length === 1 ? opts[0] : null;
      if (pick != null) { bfEffect(s, e, pick, to); continue; }
      s.pending = { kind: 'bf', to, n: 1, by: e.by, card: e.card, fx: e, opts };
      log(s, `${T} choisit un champ de bataille (${e.card}).`);
    } else if (e.kind === 'aoeAll') {
      const sides = e.side === 'enemy' ? [other(to)] : SEATS, hit = [];
      if (e.scope === 'base') for (const q of sides) hit.push(...s.players[q].zones.base);
      else s.bfs.forEach((b, i) => { if (e.scope === 'bf' || (s.showdown && s.showdown.bf === i)) for (const q of sides) hit.push(...b.units[q]); });
      const us = hit.filter(c => cd(s, c).type === 'Unit');
      for (const c of us) hurt(s, c, e.n + bonusDmg(s, e.by, c));
      log(s, `${e.card} inflige ${e.n} à ${us.length} unité${us.length > 1 ? 's' : ''}.`);
      for (const c of us) if (c.dmg >= lethal(s, c)) { const f = find(s, c.iid); if (f) kill(s, f); }
      syncCtrl(s);
    } else if (e.kind === 'massBounce') {
      const list = SEATS.flatMap(p => unitsOf(s, p)).filter(c => hp(s, c) <= e.max);
      for (const c of list) applyTarget(s, { op: 'hand', card: e.card }, c.iid, to);
    } else if (e.kind === 'readyLegend') { for (const c of s.players[to].zones.legend) c.ex = false; log(s, `La légende de ${T} est redressée (${e.card}).`); }
    else if (e.kind === 'add') {
      const pool = s.players[to].pool || (s.players[to].pool = newPool());
      const srcF = e.empCost && e.src && find(s, e.src), cst = srcF && srcF.c.emp ? e.empCost : e.cost; // Platewyrm Egg: more while Empowered
      const ko = srcA => srcA && R.addOnly(cd(s, srcA.c).text), k = ko(e.src && find(s, e.src));
      if (k) (pool.r || (pool.r = [])).push({ k, e: cst.e, p: cst.p.length });
      else { pool.e += cst.e; for (const x of cst.p) pool.p.push(x ? x[0] : 'any'); }
      log(s, `${T} ajoute ${costText(cst)} à sa réserve (${e.card}).`);
    } else if (e.kind === 'allKw') {
      for (const c of hereUnits(s, e, to).filter(c => !(e.notSelf && c.iid === e.src))) { if (e.kw === 'shield') c.ts = (c.ts || 0) + e.n; if (e.kw === 'assault') c.ta = (c.ta || 0) + e.n; }
      log(s, `${e.card} : les autres unités de ${T} ici gagnent [${e.kw === 'assault' ? 'Assault' : 'Shield'}${e.n > 1 ? ' ' + e.n : ''}] ce tour.`);
    } else if (e.kind === 'readyAll' || e.kind === 'exhaustAll') {
      for (const c of unitsOf(s, to)) { if (e.kind === 'readyAll' && c.ex && cantReady(s, c, to)) continue; if (e.kind === 'readyAll' && c.ex) haven(s, to, c); c.ex = e.kind === 'exhaustAll'; }
      log(s, `Les unités de ${T} sont ${e.kind === 'readyAll' ? 'redressées' : 'épuisées'} (${e.card}).`);
    } else if (e.kind === 'killGearAll') {
      for (const p of SEATS) for (const c of s.players[p].zones.base.filter(c => cd(s, c).type === 'Gear')) { const f = find(s, c.iid); if (f) kill(s, f); }
    } else if (e.kind === 'wheel') {
      for (const p of SEATS) { const xs = s.players[p].zones.hand.splice(0); for (const c of xs) toTrash(s, c); discarded(s, p, xs); draw(s, p, e.n); }
      log(s, `Chaque joueur défausse sa main et pioche ${e.n} (${e.card}).`);
    } else if (e.kind === 'wipe') {
      for (const f of SEATS.flatMap(p => unitsOf(s, p)).map(c => find(s, c.iid))) kill(s, f);
      syncCtrl(s);
    } else if (e.kind === 'allMight') {
      const side = e.enemy ? other(to) : to;
      const us = (e.here ? hereUnits(s, e, side) : unitsOf(s, side)).filter(c => !(e.notSelf && c.iid === e.src));
      for (const c of us.filter(u => !e.tag || (cd(s, u).tags || []).includes(e.tag))) { const n = e.min != null ? Math.max(e.n, Math.min(0, e.min - hp(s, c))) : e.n; c.tb = (c.tb || 0) + n; }
      log(s, `${e.enemy ? `Les unités adverses` : `Les ${e.notSelf ? 'autres ' : ''}unités de ${T}`}${e.here ? ' ici' : ''} gagnent ${e.n > 0 ? '+' : ''}${e.n} force ce tour (${e.card}).`);
    }
    else if (e.kind === 'channel') { const z = s.players[to].zones, k = channel(s, to, e.n); if (e.ex) z.runes.slice(z0(k)).forEach(r => (r.ex = true)); log(s, `${T} canalise ${k} rune${k > 1 ? 's' : ''}${e.ex ? ' épuisée' + (k > 1 ? 's' : '') : ''} (${e.card}).`); if (e.elseDraw && k < e.n) { const d0 = draw(s, to, e.elseDraw); log(s, `${T} pioche ${d0} (${e.card}).`); } }
    else if (e.kind === 'playMe') { // play this card from the trash, ignoring its cost (its may already paid the price)
      const f = e.src && find(s, e.src); if (!f || !['trash', 'main'].includes(f.zone)) continue;
      const err = playCard(s, to, { type: 'play', iid: e.src }, { fx: true, free: true, how: ` depuis sa défausse (${e.card})` }); if (err) log(s, `${e.card} : ${err}`);
    }
    else if (e.kind === 'followMove') { const f = e.src && find(s, e.src); if (f && ['base', 'bf'].includes(f.zone)) placeUnit(s, e.src, e.loc, { op: 'moveTo', card: e.card }); }
    else if (e.kind === 'readyToken') { const u = unitsOf(s, to).filter(x => cd(s, x).name === e.name && x.ex).pop(); if (u) { u.ex = false; log(s, `${name(s, u)} est redressé (${e.card}).`); } }
    else if (e.kind === 'rally') { (s.rally || (s.rally = {}))[to] = s.turn; log(s, `Les unités que ${T} joue ce tour reçoivent un buff (${e.card}).`); }
    else if (e.kind === 'killMe') { const f = e.src && find(s, e.src); if (f && ['base', 'bf'].includes(f.zone)) { kill(s, f); syncCtrl(s); } }
    else if (e.kind === 'topIf') { // Apprentice Smith: reveal the top card; a gear is drawn, anything else recycled
      const z = s.players[to].zones, c = z.main[0]; if (!c) continue;
      const ok = cd(s, c).type === e.type; z.main.shift(); (ok ? z.hand : z.main).push(c);
      log(s, `${T} révèle ${name(s, c)} : ${ok ? 'en main' : 'recyclé'} (${e.card}).`); if (!ok) recycled(s, to, 1);
    }
    else if (e.kind === 'buffPlus') { (s.buffPlus || (s.buffPlus = {}))[to] = s.turn; log(s, `Les buffs donnent +1 force de plus aux unités de ${T} ce tour (${e.card}).`); }
    else if (e.kind === 'enterReady') { (s.enterReady || (s.enterReady = {}))[to] = s.turn; log(s, `Les unités que ${T} joue ce tour arrivent prêtes (${e.card}).`); }
    else if (e.kind === 'tome') { (s.tome || (s.tome = {}))[to] = s.turn; log(s, `Le prochain sort de ${T} ce tour inflige 1 dégât bonus (${e.card}).`); }
    else if (e.kind === 'buffHere') { const me = e.src && find(s, e.src); if (me && me.zone === 'bf') for (const u of (e.all ? [...s.bfs[me.bf].units.p1, ...s.bfs[me.bf].units.p2] : s.bfs[me.bf].units[to]).filter(u => (e.all || u !== me.c) && cd(s, u).type === 'Unit')) buff(s, u); }
    else if (e.kind === 'enterNext') { (s.enterNext || (s.enterNext = {}))[to] = s.turn; log(s, `La prochaine unité que ${T} joue ce tour arrive prête (${e.card}).`); }
    else if (e.kind === 'fanfare') { s.fanfare = { p: to, turn: s.turn, n: (s.fanfare && s.fanfare.p === to && s.fanfare.turn === s.turn ? s.fanfare.n : 0) + e.n }; log(s, `${T} piochera 1 pour chacune des ${e.n} prochaines unités jouées ce tour (${e.card}).`); }
    else if (e.kind === 'healHere') { if (e.bfAt != null && s.bfs[e.bfAt]) { for (const u of s.bfs[e.bfAt].units[to]) u.dmg = 0; log(s, `Les unités de ${T} ici sont soignées (${e.card}).`); } }
    else if (e.kind === 'trashHand') { const f = e.ctxIid && find(s, e.ctxIid); if (f && f.zone === 'trash') { f.arr.splice(f.i, 1); f.c.rev = true; s.players[f.c.owner].zones.hand.push(f.c); log(s, `${name(s, f.c)} revient dans la main de son propriétaire (${e.card}).`); } }
    else if (e.kind === 'convert') { // Hextech Anomaly (Power into Energy), Ancient Henge (Energy into Power): any amount
      const cost = n => (e.to === 'e' ? { e: 0, p: Array(n).fill(null) } : { e: n, p: [] }), pool = s.players[to].pool || newPool(), opts = [];
      for (let n = 1; n <= 12 && R.planCost(runesOf(s, to), pool, cost(n)); n++) opts.push({ label: e.to === 'e' ? `${n} puissance → ${n} énergie` : `${n} énergie → ${n} puissance`, fx: [{ who: 'self', kind: 'convertN', n, to: e.to }] });
      if (!opts.length) { log(s, `${e.card} : ${T} n’a rien à convertir.`); continue; }
      s.fxQueue.unshift({ ...e, kind: 'mode', n: 1, opts });
    }
    else if (e.kind === 'convertN') {
      if (!charge(s, to, e.to === 'e' ? { e: 0, p: Array(e.n).fill(null) } : { e: e.n, p: [] })) continue;
      const pl = s.players[to]; if (!pl.pool) pl.pool = newPool();
      if (e.to === 'e') pl.pool.e += e.n; else for (let i = 0; i < e.n; i++) pl.pool.p.push('any');
      log(s, `${T} ajoute ${e.n} ${e.to === 'e' ? 'énergie' : 'puissance'} à sa réserve (${e.card}).`);
    }
    else if (e.kind === 'namiNext') { s.namiNext = { p: to, turn: s.turn }; log(s, `La prochaine unité que ${T} joue ce tour sera redressée et buffée (${e.card}).`); }
    else if (e.kind === 'ravingWitness') { // reveal the top card: a Mighty unit is drawn, anything else recycled
      const z = s.players[to].zones, top = z.main[0]; if (!top) continue;
      if (cd(s, top).type === 'Unit' && (cd(s, top).might || 0) >= 5) { draw(s, to, 1); log(s, `${T} révèle ${name(s, top)} (Mighty) et le pioche (${e.card}).`); }
      else { z.main.push(z.main.shift()); log(s, `${T} révèle ${name(s, top)} et le recycle (${e.card}).`); recycled(s, to, 1); }
    }
    else if (e.kind === 'bandit') { // each player reveals their top card; the lowest Energy cost (mine) is drawn, the rest recycled
      const tops = SEATS.map(q => ({ q, c: s.players[q].zones.main[0] })).filter(x => x.c), low = Math.min(...tops.map(x => cd(s, x.c).energy || 0));
      for (const x of tops) { const z = s.players[x.q].zones; if (x.q === to && (cd(s, x.c).energy || 0) === low) { draw(s, to, 1); log(s, `${T} révèle ${name(s, x.c)} et le pioche (${e.card}).`); } else { z.main.push(z.main.shift()); log(s, `${seatName(s, x.q)} révèle ${name(s, x.c)}, recyclé (${e.card}).`); } }
    }
    else if (e.kind === 'anglerPull') { // the opponent moves one of their units to my battlefield (their weakest one elsewhere)
      const me = e.src && find(s, e.src), o = other(to); if (!me || me.zone !== 'bf') { log(s, `${e.card} : il faut être sur un champ de bataille.`); continue; }
      const u = unitsOf(s, o).filter(u => bfOf(s, u) !== me.bf).sort((a, b) => hp(s, a) - hp(s, b))[0];
      if (u) placeUnit(s, u.iid, me.bf, { op: 'moveTo', card: e.card });
    }
    else if (e.kind === 'moveDeploy') { // Command: Attack: a friendly [Deploy] gear goes to a battlefield (where my units are, the most of them)
      const g = s.players[to].zones.base.find(x => cd(s, x).type === 'Gear' && !x.att && (cd(s, x).text || '').includes('[Deploy]'));
      const b = s.bfs.map((x, i) => i).sort((a, c) => s.bfs[c].units[to].length - s.bfs[a].units[to].length)[0];
      if (!g || b == null) { log(s, `${e.card} : aucun équipement [Deploy] à déplacer.`); continue; }
      const z = s.players[to].zones.base; z.splice(z.indexOf(g), 1); bgear(s.bfs[b], to).push(g); log(s, `${name(s, g)} est déplacé sur un champ de bataille (${e.card}).`);
    }
    else if (e.kind === 'relicBurn') { // Forgotten Relic: Burn 1; a unit burned gives a friendly unit +its Might
      const top = s.players[to].zones.main[0]; const k = burn(s, to, 1); log(s, `${T} brûle ${k} carte (${e.card}).`);
      if (k && top && cd(s, top).type === 'Unit' && (cd(s, top).might || 0) > 0) s.fxQueue.unshift({ who: 'self', kind: 'target', op: 'might', n: cd(s, top).might, side: 'friendly', by: e.by, card: e.card, src: e.src });
    }
    else if (e.kind === 'kennenFlow') { // a spell in my trash gets [Flow] equal to its cost this turn
      const sp = s.players[to].zones.trash.filter(x => cd(s, x).type === 'Spell' && R.playFx(cd(s, x)).length).sort((a, b) => (cd(s, b).energy || 0) - (cd(s, a).energy || 0))[0];
      if (sp) { sp.flowT = s.turn; log(s, `${name(s, sp)} gagne [Flow] ce tour (${e.card}).`); }
    }
    else if (e.kind === 'empowerSelf') { const f = e.src && find(s, e.src); if (f && ['base', 'bf'].includes(f.zone)) empower(s, to, f.c, e.card); }
    else if (e.kind === 'empowerGear') { // Hextech Formula: another gear of mine with [Empower]
      const g = [...s.players[to].zones.base, ...s.bfs.flatMap((b, i) => gearAt(s, i, to))].filter(x => x.iid !== e.src && !x.emp && cd(s, x).type === 'Gear' && (cd(s, x).text || '').includes('[Empower]')).sort((a, b) => (cd(s, b).energy || 0) - (cd(s, a).energy || 0))[0];
      if (g) empower(s, to, g, e.card); else log(s, `${e.card} : aucun équipement à rendre Empowered.`);
    }
    else if (e.kind === 'glowstone') { // the chosen player (the opponent) gains control of it, in their base
      const f = e.src && find(s, e.src); if (!f) continue; const o = other(to);
      f.arr.splice(f.i, 1); f.c.att = null; s.players[o].zones.base.push(f.c); log(s, `${seatName(s, o)} prend le contrôle de Glowstone (il explosera à la fin de son tour).`);
    }
    else if (e.kind === 'pakaa') { // reveal the top card: a unit is drawn, anything else goes to the trash and I get +2 Might
      const z = s.players[to].zones, top = z.main[0], me = e.src && find(s, e.src); if (!top) continue;
      if (cd(s, top).type === 'Unit') { draw(s, to, 1); log(s, `${T} révèle ${name(s, top)} et le pioche (${e.card}).`); }
      else { z.main.shift(); toTrash(s, top); if (me) me.c.tb = (me.c.tb || 0) + 2; log(s, `${T} révèle ${name(s, top)}, défaussé : ${e.card} gagne +2 force ce tour.`); }
    }
    else if (e.kind === 'constellation') { // Bottled Constellation: kill 3 other friendly units and/or gear, score 1
      const mine = [...unitsOf(s, to), ...s.players[to].zones.base.filter(g => cd(s, g).type === 'Gear' && g.iid !== e.src)].sort((a, b) => (isToken(s, b) - isToken(s, a)) || ((cd(s, a).energy || 0) - (cd(s, b).energy || 0))).slice(0, 3);
      if (mine.length < 3) continue;
      for (const c of mine) { const f = find(s, c.iid); if (f) kill(s, f); } syncCtrl(s);
      if (!addScore(s, to, 1)) continue; log(s, `${T} détruit 3 de ses permanents et marque 1 point (${e.card}).`); winCheck(s, to);
    }
    else if (e.kind === 'gutter') { // Gutter Palace: exactly 4 cards in hand and exactly 4 units at battlefields
      const n = s.bfs.reduce((t, b) => t + b.units[to].filter(u => cd(s, u).type === 'Unit').length, 0);
      if (s.players[to].zones.hand.length === 4 && n === 4 && !s.winner) { s.winner = to; log(s, `🏆 ${T} a exactement 4 cartes en main et 4 unités sur les champs de bataille : victoire (${e.card}) !`); }
    }
    else if (e.kind === 'gankHere') { const me = e.src && find(s, e.src); if (me && me.zone === 'bf') { for (const u of s.bfs[me.bf].units[to]) if (cd(s, u).type === 'Unit') u.tg = true; log(s, `Les unités de ${T} ici gagnent [Ganking] ce tour (${e.card}).`); } }
    else if (e.kind === 'recycleOppTrash') { // Disposal Order: up to 3 cards of the opponents' trashes, their owners recycle them
      const o = other(to), tr = s.players[o].zones.trash, pick = tr.slice().sort((a, b) => (cd(s, b).energy || 0) - (cd(s, a).energy || 0)).slice(0, e.n);
      for (const c of pick) { tr.splice(tr.indexOf(c), 1); s.players[o].zones.main.push(c); }
      if (pick.length) { log(s, `${seatName(s, o)} recycle ${pick.map(c => name(s, c)).join(', ')} de sa défausse (${e.card}).`); recycled(s, o, pick.length); }
    }
    else if (e.kind === 'recycleAnyTrash') { // Forge of the Future: recycle up to N cards from trashes (the opponent's first, then mine)
      let k = 0;
      for (const q of [other(to), to]) { const z = s.players[q].zones; while (k < e.n && z.trash.length) { z.main.push(z.trash.pop()); k++; } }
      if (k) { log(s, `${T} recycle ${k} carte${k > 1 ? 's' : ''} des défausses (${e.card}).`); recycled(s, to, k); }
    }
    else if (e.kind === 'aurora') { // Dazzling Aurora: reveal from the top until a unit, play it for free, recycle the rest
      const z = s.players[to].zones, i = z.main.findIndex(c => cd(s, c).type === 'Unit');
      if (i < 0) { log(s, `${e.card} : aucune unité dans le deck.`); continue; }
      const rest = z.main.splice(0, i), u = z.main[0];
      log(s, `${T} révèle ${rest.length + 1} carte${rest.length ? 's' : ''} : ${name(s, u)} (${e.card}).`);
      z.main.push(...rest); if (rest.length) recycled(s, to, rest.length);
      const err = playCard(s, to, { type: 'play', iid: u.iid }, { fx: true, free: true, how: ` grâce à ${e.card}` }); if (err) log(s, `${e.card} : ${err}`);
    }
    else if (e.kind === 'xp') { if (e.per === 'units') e.n = unitsOf(s, to).length; if (e.n > 0) (s.xpT || (s.xpT = {}))[to] = s.turn; s.players[to].xp = Math.max(0, (s.players[to].xp || 0) + e.n); log(s, `${T} gagne ${e.n} XP (${e.card}).`); }
    else if (e.kind === 'burn') { const k = burn(s, to, e.n); log(s, `${T} brûle ${k} carte${k > 1 ? 's' : ''} du dessus de son deck (${e.card}).`); }
    else if (e.kind === 'may') {
      if (!mayCond(s, to, e)) continue;
      if (e.exMe) { const f = e.src && find(s, e.src); if (!f || f.c.ex) continue; }
      if (e.pay && !R.planCost(runesOf(s, to), s.players[to].pool || newPool(), e.pay)) { log(s, `${e.card} : ${T} ne peut pas payer (${costText(e.pay)}).`); continue; }
      s.pending = { kind: 'confirm', to, n: 0, by: e.by, card: e.card, text: e.text, fx: e, ai: e.ai !== false };
      log(s, `${T} choisit d’utiliser ou non ${e.card}.`);
    }
    else if (e.kind === 'pick') {
      if (e.disc === 'stored') e.disc = s.fxStore || 0; // Rumble: the recycled unit's Might
      if (e.from === 'oppHand' && e.reveal) { for (const c of s.players[other(to)].zones.hand) c.rev = true; log(s, `${seatName(s, other(to))} révèle sa main (${e.card}).`); }
      if (e.from === 'top' && nocturne(s, to, s.players[to].zones.main.slice(0, e.n), e)) continue;
      const z = s.players[to].zones, pool = (e.from === 'oppHand' ? s.players[other(to)].zones.hand : e.from === 'oppTrash' ? s.players[other(to)].zones.trash : e.from === 'anyTrash' ? [...z.trash, ...s.players[other(to)].zones.trash] : e.from === 'top' ? z.main.slice(0, e.n) : e.from === 'hand' ? z.hand : e.from === 'banish' ? z.banish : z.trash).filter(c => c.iid !== e.src), F = e.filter || {};
      const powerOf = c => ({ e: 0, p: R.cardCost(cd(s, c)).p }); // "you must still pay its Power cost"
      const afford = c => !auto(s, to) || e.then === 'hand' || (e.then === 'playDisc' ? !!R.planCost(runesOf(s, to), s.players[to].pool || newPool(), { ...R.cardCost(cd(s, c)), e: Math.max(0, R.cardCost(cd(s, c)).e - e.disc) }) : e.then === 'playPaid' ? !!R.planCost(runesOf(s, to), s.players[to].pool || newPool(), R.cardCost(cd(s, c))) : !e.payPower || !!R.planCost(runesOf(s, to), s.players[to].pool || newPool(), powerOf(c)));
      const ok = c => { const d = cd(s, c); return afford(c) && (e.any || e.from === 'oppHand' || ['Unit', 'Gear', 'Spell'].includes(d.type)) && (!F.notTypes || !F.notTypes.includes(d.type)) && (!F.ltStored || (d.might || 0) < (s.fxStore || 0)) && (!F.dom || (d.domain || []).includes(F.dom)) && (!F.equip || /\[Equip\]/.test(d.text || '')) && (F.maxMightKilled == null || (d.might || 0) <= ((s.lastKill || {}).m || 0) + F.maxMightKilled) && (!F.hidden || R.kw(d.text).hidden) && (!F.ltPts || (d.energy || 0) < s.players[to].score) && (!F.types || F.types.includes(d.type)) && (F.maxE == null || (d.energy || 0) <= F.maxE) && (F.maxP == null || (d.power || 0) <= F.maxP) && (F.minE == null || (d.energy || 0) >= F.minE) && (!F.tags || F.tags.some(t => (d.tags || []).includes(t))) && (!F.sarco || c.sarco === e.src) && (!F.leKilled || (s.lastKill && s.lastKill.turn === s.turn && (d.energy || 0) <= s.lastKill.e && (d.power || 0) <= s.lastKill.p)); };
      const cards = pool.filter(ok).map(c => c.iid);
      if (!cards.length) { log(s, `${e.card} : aucune carte possible.`); if (e.from === 'top') for (const c of z.main.splice(0, e.n)) z.main.push(c); continue; }
      s.pending = { kind: 'pick', to, n: 1, by: e.by, card: e.card, cards, from: e.from, fx: e, opt: e.from !== 'oppHand' || e.then === 'oppPlayStun', top: e.from === 'top' ? pool.map(c => c.iid) : null };
      log(s, `${T} choisit une carte ${e.from === 'top' ? `parmi les ${pool.length} du dessus de son deck` : e.from === 'oppHand' ? 'dans la main adverse' : e.from === 'oppTrash' ? 'dans la défausse adverse' : e.from === 'hand' ? 'dans sa main' : e.from === 'banish' ? 'parmi ses cartes bannies' : 'dans sa défausse'} (${e.card}).`);
    }
    else if (e.kind === 'profiteer') { // disempower something of mine to empower something with [Empower]
      const mine = [...s.players[to].zones.legend, ...s.players[to].zones.base, ...s.bfs.flatMap(b => b.units[to])];
      const from = mine.find(c => c.emp), dest = mine.find(c => !c.emp && /\[Empower\]/.test(cd(s, c).text || '') && R.statics(cd(s, c).text).some(x => x.emp));
      if (!from || !dest) continue; from.emp = false; empower(s, to, dest); log(s, `${name(s, from)} n'est plus Empowered, ${name(s, dest)} le devient (${e.card}).`);
    }
    else if (e.kind === 'albus') { // spend any number of buffs: channel 1 exhausted rune per buff
      const us = unitsOf(s, to).filter(c => c.buff > 0); for (const c of us) c.buff = 0;
      const k = channel(s, to, us.length); s.players[to].zones.runes.slice(z0(k)).forEach(r => (r.ex = true));
      log(s, `${T} dépense ${us.length} buff${us.length > 1 ? 's' : ''} et canalise ${k} rune${k > 1 ? 's' : ''} épuisée${k > 1 ? 's' : ''} (${e.card}).`);
    }
    else if (e.kind === 'bardMove') { // exhaust the legend, move my base units to an open battlefield
      const L = legendOf(s, to), open = s.bfs.findIndex(b => !b.units.p1.length && !b.units.p2.length); if (!L || L.ex) continue;
      L.ex = true; if (open < 0) { log(s, `${e.card} : aucun champ de bataille libre.`); continue; }
      for (const c of s.players[to].zones.base.filter(c => cd(s, c).type === 'Unit').slice()) placeUnit(s, c.iid, open, { op: 'moveTo', card: e.card });
    }
    else if (e.kind === 'blindFury') { // reveal the top card of the opponent's deck, play it for free (mine to control)
      const oz = s.players[other(to)].zones, c = oz.main[0]; if (!c) continue;
      log(s, `${T} révèle ${name(s, c)} du deck adverse (${e.card}).`);
      if (!['Unit', 'Gear', 'Spell'].includes(cd(s, c).type)) { oz.main.push(oz.main.shift()); continue; }
      const err = playCard(s, to, { type: 'play', iid: c.iid }, { fx: true, free: true, how: ` grâce à ${e.card}` }); if (err) { oz.main.push(oz.main.shift()); log(s, `${e.card} : ${err}`); }
    }
    else if (e.kind === 'muzzle') { s.muzzle = { p: other(to), turn: s.turn }; log(s, `${seatName(s, other(to))} ne peut plus jouer de cartes ce tour (${e.card}).`); }
    else if (e.kind === 'callToBattle') { // the opponent moves one of their units to the same battlefield (their weakest)
      const m = s.fxMark && find(s, s.fxMark); if (!m || m.zone !== 'bf') continue;
      const u = unitsOf(s, other(to)).filter(c => !s.bfs[m.bf].units[other(to)].includes(c)).sort((a, b) => hp(s, a) - hp(s, b))[0];
      if (u) placeUnit(s, u.iid, m.bf, { op: 'moveTo', card: e.card });
    }
    else if (e.kind === 'cataclysm') { // each player keeps one unit (their strongest), the rest die
      for (const q of SEATS) { const us = unitsOf(s, q).sort((a, b) => hp(s, b) - hp(s, a)); for (const c of us.slice(1)) { const f = find(s, c.iid); if (f) kill(s, f); } }
      syncCtrl(s);
    }
    else if (e.kind === 'sarcoBanish') { const z = s.players[to].zones, us = z.trash.filter(c => cd(s, c).type === 'Unit'); z.trash = z.trash.filter(c => !us.includes(c)); for (const c of us) { c.sarco = e.src; z.banish.unshift(c); } log(s, `${us.length} unité${us.length > 1 ? 's' : ''} de la défausse ${us.length > 1 ? 'sont bannies' : 'est bannie'} (${e.card}).`); }
    else if (e.kind === 'decree5') { // enemy Order units, total Might 5 or less, back to hand (the strongest set)
      let left = 5; for (const c of unitsOf(s, other(to)).filter(c => (cd(s, c).domain || []).includes('Order')).sort((a, b) => hp(s, b) - hp(s, a))) if (hp(s, c) <= left) { left -= hp(s, c); applyTarget(s, { op: 'hand', card: e.card }, c.iid, to); }
    }
    else if (e.kind === 'judgment') { // each player keeps 2 units, 2 gear, 2 runes, 2 cards in hand; the rest is recycled
      for (const q of SEATS) {
        const z = s.players[q].zones, rec = c => { const f = find(s, c.iid); if (!f) return; f.arr.splice(f.i, 1); detach(s, c); if (isToken(s, c)) return; (cd(s, c).type === 'Rune' ? z.runeDeck : z.main).push(c); };
        unitsOf(s, q).sort((a, b) => hp(s, b) - hp(s, a)).slice(2).forEach(rec);
        z.base.filter(c => cd(s, c).type === 'Gear').slice(2).forEach(rec);
        z.runes.slice(2).forEach(rec); z.hand.slice(2).forEach(rec);
      }
      syncCtrl(s); log(s, `Chaque joueur garde 2 unités, 2 équipements, 2 runes et 2 cartes en main ; le reste est recyclé (${e.card}).`);
    }
    else if (e.kind === 'riches') { // banish hand and trash, Burn 7; cards from the trash become playable
      const z = s.players[to].zones; z.banish.unshift(...z.hand.splice(0), ...z.trash.splice(0)); burn(s, to, 7); s.riches = to;
      log(s, `${T} bannit sa main et sa défausse, brûle 7 cartes et peut jouer des cartes depuis sa défausse (${e.card}).`);
    }
    else if (e.kind === 'buffN') { const us = unitsOf(s, to).filter(c => !(c.buff > 0) && !(e.other && c.iid === e.src)).sort((a, b) => hp(s, b) - hp(s, a)).slice(0, e.n); for (const c of us) buff(s, c); }
    else if (e.kind === 'edict') { const c = unitsOf(s, other(to)).sort((a, b) => hp(s, a) - hp(s, b))[0]; if (c) { log(s, `${seatName(s, other(to))} choisit ${name(s, c)} (${e.card}).`); const f = find(s, c.iid); if (f) kill(s, f); syncCtrl(s); } }
    else if (e.kind === 'takeSpell') { // gain control of the spell below: its effects become mine, new choices
      const t = (s.chain || [])[(s.chain || []).length - 1]; if (!t) continue;
      t.cb.by = to; t.cb.targets = []; t.cb.seen = false; log(s, `${T} prend le contrôle de ${name(s, t)} (${e.card}).`);
    }
    else if (e.kind === 'overt') { for (const c of unitsOf(s, to)) { if (c.ex && c.buff > 0) { c.buff = 0; c.ex = false; } } for (const c of unitsOf(s, to)) buff(s, c); log(s, `${e.card} : unités redressées et buffées.`); }
    else if (e.kind === 'party') { for (const q of [to, other(to)]) draw(s, q, 1); log(s, `${seatName(s, other(to))} choisit Cartes : chacun pioche 1 (${e.card}).`); }
    else if (e.kind === 'entourage') { const L = legendOf(s, to); if (L && L.ex) { L.ex = false; log(s, `La légende de ${T} est redressée (${e.card}).`); } else { const OL = legendOf(s, other(to)); if (OL) { OL.ex = true; log(s, `La légende adverse est épuisée (${e.card}).`); } } }
    else if (e.kind === 'anvil') { const z = s.players[to].zones, c = z.main.shift(); if (!c) continue; c.anvil = to; z.banish.unshift(c); log(s, `${T} bannit ${name(s, c)} : jouable jusqu'à sa prochaine fin de tour (${e.card}).`); }
    else if (e.kind === 'scope') { const z = s.players[to].zones, c = z.main[0]; if (!c) continue; const right = cd(s, c).type === 'Unit'; log(s, `${seatName(s, other(to))} devine « unité » ; ${name(s, c)} est révélé.`); if (right) z.main.push(z.main.shift()); else z.hand.push(z.main.shift()); }
    else if (e.kind === 'forge') { // Spirit of the Forge: a gear back to hand, ready me, +its Energy cost
      const z = s.players[to].zones, g0 = z.base.filter(c => cd(s, c).type === 'Gear').sort((a, b) => (cd(s, b).energy || 0) - (cd(s, a).energy || 0))[0], me = find(s, e.src);
      if (!g0 || !me) continue; z.base.splice(z.base.indexOf(g0), 1); g0.att = null; z.hand.push(g0);
      me.c.ex = false; me.c.tb = (me.c.tb || 0) + (cd(s, g0).energy || 0); log(s, `${name(s, g0)} retourne en main : ${name(s, me.c)} se redresse et gagne +${cd(s, g0).energy || 0} force (${e.card}).`);
    }
    else if (e.kind === 'tentacles') { // enemy units at battlefields, total Might 8 or less, to their base
      let left = 8; for (const c of s.bfs.flatMap(b => b.units[other(to)]).filter(c => cd(s, c).type === 'Unit').sort((a, b) => hp(s, b) - hp(s, a))) if (hp(s, c) <= left) { left -= hp(s, c); placeUnit(s, c.iid, 'base', { op: 'moveTo', card: e.card }); }
    }
    else if (e.kind === 'whirlwind') { // each player returns the opponent's strongest unit
      for (const q of [to, other(to)]) { const c = unitsOf(s, other(q)).sort((a, b) => hp(s, b) - hp(s, a))[0]; if (c) applyTarget(s, { op: 'hand', card: e.card }, c.iid, q); }
    }
    else if (e.kind === 'steal') { // Rebuttal: the spell below is mine now, its choices made again when it resolves
      const t = s.chain && s.chain[s.chain.length - 1]; if (!t || !t.cb) continue;
      Object.assign(t.cb, { by: to, targets: [], seen: true }); delete t.cb.apply;
      log(s, `${T} prend le contrôle de ${name(s, t)} (${e.card}) : ses choix seront refaits.`);
    }
    else if (e.kind === 'pursuit') { // Relentless Pursuit: the moved unit may get an Equipment; "when I conquer, you may move me to my base" this turn
      const u = s.fxMark && find(s, s.fxMark); if (!u) continue;
      u.c.pursuit = s.turn;
      if (mayCond(s, to, { cond: 'hasGear' })) s.fxQueue.unshift({ who: 'self', kind: 'may', text: `Attacher un de vos équipements à ${name(s, u.c)} ?`, fx: [{ who: 'self', kind: 'equipBest', free: true }], by: e.by, card: e.card, src: u.c.iid });
    }
    else if (e.kind === 'silence') { s.silence = { p: to, turn: s.turn }; log(s, `${T} ne peut plus jouer de sorts ce tour (${e.card}).`); }
    else if (e.kind === 'coalesce') { const z = s.players[to].zones, n = z.runes.length; for (const r of z.runes) r.ex = false; z.runeDeck.push(...z.runes); z.runes = []; if (n) legendTrigger(s, to, 'recycleRune'); const k = channel(s, to, 4); for (const r of z.runes) r.ex = true; log(s, `${T} recycle ${n} rune${n > 1 ? 's' : ''} et en canalise ${k} épuisée${k > 1 ? 's' : ''} (${e.card}).`); }
    else if (e.kind === 'sweepHere') { if (e.bfAt == null || !s.bfs[e.bfAt]) continue; for (const id of s.bfs[e.bfAt].units[other(to)].filter(u => cd(s, u).type === 'Unit' && hp(s, u) <= e.max).map(u => u.iid)) placeUnit(s, id, 'base', { op: 'moveTo', card: e.card, by: to }); }
    else if (e.kind === 'moveToCtx') { const f = e.ctxIid && find(s, e.ctxIid), me = e.src && find(s, e.src); if (f && f.zone === 'bf' && me && ['base', 'bf'].includes(me.zone) && !(me.zone === 'bf' && me.bf === f.bf)) placeUnit(s, e.src, f.bf, { op: 'moveTo', card: e.card }); }
    else if (e.kind === 'stunCtx') { const f = e.ctxIid && find(s, e.ctxIid), g = e.src && find(s, e.src); if (f && ['base', 'bf'].includes(f.zone) && g && !g.c.ex) { g.c.ex = true; f.c.st = true; log(s, `${name(s, f.c)} est étourdi (${e.card}).`); legendTrigger(s, to, 'stunEnemy'); unitsEv(s, to, 'stunEnemy', { ctxIid: f.c.iid }); } }
    else if (e.kind === 'prefect') { for (const id of [e.src, e.ctxIid]) { const f = find(s, id); if (!f || !['base', 'bf', 'bfgear'].includes(f.zone)) continue; f.arr.splice(f.i, 1); detach(s, f.c); if (!isToken(s, f.c)) s.players[f.c.owner].zones.banish.unshift(f.c); log(s, `${name(s, f.c)} est banni (${e.card}).`); } syncCtrl(s); }
    else if (e.kind === 'zeroPlay') {
      const g = find(s, e.src); if (!g) continue;
      g.arr.splice(g.i, 1); g.c.att = null; s.players[g.c.owner].zones.banish.unshift(g.c); log(s, `${e.card} est banni.`);
      for (const c of SEATS.flatMap(q => s.players[q].zones.banish).filter(c => c.zd === e.src)) { delete c.zd; const err = playCard(s, to, { type: 'play', iid: c.iid }, { fx: true, free: true, how: ` grâce à ${e.card}` }); if (err) log(s, `${T} ne peut pas jouer ${name(s, c)} : ${err}`); }
    }
    else if (e.kind === 'selfBase') { const f = e.src && find(s, e.src); if (f && f.zone === 'bf') placeUnit(s, e.src, 'base', { op: 'moveTo', card: e.card }); }
    else if (e.kind === 'deckTop') { // Keeper's Verdict: its owner puts it on top instead
      for (const p of ['p1', 'p2']) { const z = s.players[p].zones.main, i = z.findIndex(c => c.iid === e.ctxIid); if (i >= 0) { z.unshift(...z.splice(i, 1)); log(s, `${name(s, z[0])} va sur le dessus du deck de son propriétaire (${e.card}).`); } }
    }
    else if (e.kind === 'readyAny') { // ready up to N: exhausted units first (strongest), then gear, then runes
      let k = e.n;
      const us = unitsOf(s, to).filter(c => c.ex).sort((a, b) => hp(s, b) - hp(s, a)), gs = s.players[to].zones.base.filter(c => c.ex && cd(s, c).type === 'Gear'), rs = s.players[to].zones.runes.filter(r => r.ex);
      for (const c of [...us, ...gs, ...rs]) { if (!k) break; c.ex = false; k--; }
      log(s, `${T} redresse ${e.n - k} carte${e.n - k > 1 ? 's' : ''} (${e.card}).`);
    }
    else if (e.kind === 'aoeEnemyHere') { // Forgefire Cape: 2 to every enemy unit here
      const b = e.bfAt != null && s.bfs[e.bfAt]; if (!b) continue;
      if (e.n === 'srcMight') { const me = e.src && find(s, e.src); e.n = me ? hp(s, me.c) : 0; }
      const en = b.units[other(to)].filter(c => cd(s, c).type === 'Unit'); if (!en.length) continue;
      for (const c of en) hurt(s, c, e.n + bonusDmg(s, to, c));
      log(s, `${e.card} inflige ${e.n} à chaque unité ennemie ici.`);
      for (const c of en) if (c.dmg >= lethal(s, c)) { const f = find(s, c.iid); if (f) kill(s, f); }
      syncCtrl(s);
    }
    else if (e.kind === 'dfbMark') { // Death from Below: it had 3 Might or less -> may be played again from the trash for 1 Power
      const id = ((s.fxHit || {})[e.src + '#0'] || { ids: [] }).ids[0], v = id && find(s, id), me = find(s, e.src);
      if (v && (v.c.lastHp || 0) <= 3 && me && me.zone === 'trash') { me.c.dfb = true; log(s, `${e.card} pourra être rejoué depuis la défausse pour 1 puissance.`); }
    }
    else if (e.kind === 'minefield') { // kill my Bombs now, play that many to one battlefield at end of turn
      const bombs = s.bfs.flatMap((b, i) => gearAt(s, i, to)).filter(g => cd(s, g).name === 'Bomb');
      for (const g of bombs) { const f = find(s, g.iid); if (f) kill(s, f); }
      s.minefield = { p: to, n: bombs.length, turn: s.turn };
      log(s, `${T} fait exploser ${bombs.length} Bomb${bombs.length > 1 ? 's' : ''} : autant en fin de tour (${e.card}).`);
    }
    else if (e.kind === 'lastCaress') { s.anyBf = { p: to, turn: s.turn }; log(s, `La prochaine unité de ${T} ce tour peut être jouée sur n'importe quel champ de bataille et sera buffée (${e.card}).`); }
    else if (e.kind === 'fromTrashToHand') { const f = e.src && find(s, e.src); if (f && f.zone === 'trash') { f.arr.splice(f.i, 1); s.players[to].zones.hand.push(f.c); log(s, `${T} reprend ${name(s, f.c)} en main (${e.card}).`); } }
    else if (e.kind === 'mode') { // "Choose one / two": the options whose targets exist
      let used = (s.modeUsed || (s.modeUsed = {}))[e.src] || [];
      if (e.turnUnique) { const mt = (s.modeTurn || {})[e.src]; used = mt && mt.turn === s.turn ? mt.ids : []; } // "one you've not chosen this turn" (Udyr, Riven)
      const me = e.src && find(s, e.src);
      const okOpt = (o, i) => !((e.unique || e.turnUnique) && used.includes(i)) && !(o.needBuff && !(me && me.c.buff > 0)) && o.fx.every(x => x.kind !== 'target' || x.opt || candidates(s, to, { ...x, src: e.src, bfAt: e.bfAt }).length);
      const opts = e.opts.map((o, i) => ({ i, label: o.label })).filter(o => okOpt(e.opts[o.i], o.i));
      if (!opts.length) { log(s, `${e.card} : aucun choix possible.`); continue; }
      s.pending = { kind: 'mode', to, n: Math.min(e.n || 1, opts.length), by: e.by, card: e.card, opts, fx: e };
      log(s, `${T} choisit ${(e.n || 1) > 1 ? 'deux effets' : 'un effet'} (${e.card}).`);
    }
    else if (e.kind === 'recycleDead') { const z = s.players[to].zones, f = e.src && find(s, e.src); if (f && f.zone === 'trash') { f.arr.splice(f.i, 1); z.main.push(f.c); log(s, `${name(s, f.c)} est recyclé (${e.card}).`); } }
    else if (e.kind === 'banishDead') { const f = find(s, e.wearer || e.src); if (f && f.zone === 'trash') { f.arr.splice(f.i, 1); if (e.wearer) f.c.zd = e.src; s.players[f.c.owner].zones.banish.unshift(f.c); log(s, `${name(s, f.c)} est banni (${e.card}).`); } }
    else if (e.kind === 'killBombsHere') { for (const g of gearAt(s, e.bfAt, to).filter(g => g.iid !== e.src && cd(s, g).name === 'Bomb')) { const f = find(s, g.iid); if (f) kill(s, f); } }
    else if (e.kind === 'selfHand') { const f = e.src && find(s, e.src); if (f && f.zone === 'bfgear') { f.arr.splice(f.i, 1); s.players[f.c.owner].zones.hand.push(f.c); log(s, `${name(s, f.c)} retourne dans la main (${e.card}).`); } }
    else if (e.kind === 'lockupRelease') { // Dockside Lock-Up: kill this to play the banished card, ignoring its cost
      const f = e.src && find(s, e.src), lk = f && f.c.lock && find(s, f.c.lock); if (!f) continue;
      kill(s, f);
      if (lk && lk.zone === 'banish') { const err = playCard(s, to, { type: 'play', iid: lk.c.iid }, { fx: true, free: true, how: ` grâce à ${e.card}` }); if (err) log(s, `${e.card} : ${err}`); }
    }
    else if (e.kind === 'ballChoice') { // The Ball: deal 2 to enemy units here if there are any, otherwise draw 1
      if (e.bfAt != null && s.bfs[e.bfAt].units[other(to)].some(c => cd(s, c).type === 'Unit')) s.fxQueue.unshift({ who: 'self', kind: 'aoe', n: 2, by: e.by, card: e.card, src: e.src, preBf: e.bfAt, bfAt: e.bfAt });
      else { const n = draw(s, to, 1); log(s, `${T} pioche ${n} (${e.card}).`); }
    }
    else if (e.kind === 'seq') s.fxQueue.unshift(...e.fx.map(x => ({ ...x, by: e.by, card: e.card, src: e.src, bfAt: e.bfAt })));
    else if (e.kind === 'readyIid') { const f = e.ctxIid && find(s, e.ctxIid); if (f && ['base', 'bf'].includes(f.zone) && !cantReady(s, f.c, f.p)) { if (f.c.ex && f.p === to) haven(s, to, f.c); f.c.ex = false; log(s, `${name(s, f.c)} est redressé (${e.card}).`); } }
    else if (e.kind === 'empowerMe') { const L = legendOf(s, to); if (L && !L.emp) { L.emp = true; log(s, `${name(s, L)} devient Empowered (${e.card}).`); } }
    else if (e.kind === 'unitDisc') { s.unitDisc = { p: to, turn: s.turn, e: e.e, n: e.p }; log(s, `La prochaine unité de ${T} ce tour coûte ${e.e} énergie et ${e.p} puissance de moins, et sera détruite en fin de tour (${e.card}).`); }
    else if (e.kind === 'teemoHome') {
      const z = s.players[to].zones, isT = c => cd(s, c).type === 'Unit' && /Teemo/.test(cd(s, c).name || '') && c.owner === to;
      const ch = z.champion.find(isT), u = !ch && SEATS.flatMap(q => unitsOf(s, q)).find(isT);
      if (ch) { z.champion.splice(z.champion.indexOf(ch), 1); z.hand.push(ch); log(s, `${T} reprend ${name(s, ch)} en main (${e.card}).`); }
      else if (u) applyTarget(s, { op: 'hand', card: e.card }, u.iid, to);
      else log(s, `${e.card} : aucun Teemo à reprendre.`);
    }
    else if (e.kind === 'brush') { // Ivern: that battlefield becomes the Brush battlefield token
      const b = e.bfAt != null && s.bfs[e.bfAt], cid = Object.keys(s.cd).find(id => s.cd[id].name === 'Brush' && s.cd[id].type === 'Battlefield');
      if (!b || !cid) { log(s, `${e.card} : Brush indisponible.`); continue; }
      const was = b.card ? name(s, b.card) : 'le champ de bataille';
      b.prev = b.prev || b.card; b.card = mk(s, cid, to);
      log(s, `${was} est remplacé par Brush (${e.card}).`);
    }
    else if (e.kind === 'jhinMark') { const t = (s.chain || []).find(x => x.iid === e.ctxIid); if (t) { t.cb.jhin = true; log(s, `${name(s, t)} sera banni avec Jhin.`); } }
    else if (e.kind === 'readyRunes') { let k = 0; for (const r of s.players[to].zones.runes) if (r.ex && k < e.n) { r.ex = false; k++; } if (k) log(s, `${T} redresse ${k} rune${k > 1 ? 's' : ''} (${e.card}).`); }
    else if (e.kind === 'reflectHere') { // LeBlanc: a ready Reflection copy of the best other unit there, with [Temporary]
      const at = e.bfAt != null ? s.bfs[e.bfAt].units[to] : null; if (!at) continue;
      const best = at.filter(c => cd(s, c).type === 'Unit').sort((a, b) => hp(s, b) - hp(s, a))[0]; if (!best) continue;
      const cp = mk(s, best.cid, to); Object.assign(cp, { reflect: true, tmpT: true, ex: false }); at.push(cp);
      log(s, `${T} crée une copie de ${name(s, best)} (${e.card}).`);
    }
    else if (e.kind === 'decree') { s.decree = s.turn; log(s, `Ce tour, toute unité qui subit des dégâts est détruite (${e.card}).`); }
    else if (e.kind === 'freeHide') { s.freeHide = { p: to, turn: s.turn }; log(s, `${T} peut cacher des cartes sans payer ce tour (${e.card}).`); }
    else if (e.kind === 'spellDisc') { s.spellDisc = { p: to, turn: s.turn, n: e.n }; log(s, `Le prochain sort de ${T} ce tour coûte ${e.n} énergie de moins (${e.card}).`); }
    else if (e.kind === 'copiesOfMe') {
      const f = e.src && find(s, e.src); if (!f) continue;
      for (let i = 0; i < e.n; i++) { const cp = mk(s, f.c.cid, to); cp.reflect = true; (e.bfAt != null && s.bfs[e.bfAt] ? s.bfs[e.bfAt].units[to] : s.players[to].zones.base).push(cp); }
      log(s, `${T} crée ${e.n} copies de ${name(s, f.c)} (${e.card}).`);
    }
    else if (e.kind === 'extraTurn') { s.extraTurn = to; log(s, `${T} jouera un tour supplémentaire (${e.card}).`); }
    else if (e.kind === 'noSpellDmg') { s.noSpellDmg = s.turn; log(s, `Les dégâts des sorts et capacités sont prévenus ce tour (${e.card}).`); }
    else if (e.kind === 'sacGear') {
      for (const q of SEATS) { const g = s.players[q].zones.base.filter(x => cd(s, x).type === 'Gear').sort((a, b) => (cd(s, a).might || 0) - (cd(s, b).might || 0))[0]; if (g) kill(s, find(s, g.iid)); }
      syncCtrl(s);
    }
    else if (e.kind === 'arise') {
      const n = s.players[to].zones.base.filter(g => cd(s, g).type === 'Gear' && /\[Equip\]/.test(cd(s, g).text || '')).length;
      if (!n) continue;
      makeTokens(s, to, { name: 'Sand Soldier', n }, null, e.card);
      s.players[to].zones.base.slice(-n).slice(-2).forEach(c => (c.ex = false));
    }
    else if (e.kind === 'selfTemp') { const f = e.src && find(s, e.src); if (f) { f.c.tmpT = true; log(s, `${name(s, f.c)} gagne [Temporary] (${e.card}).`); } }
    else if (e.kind === 'counterUnless') { // counter the spell below unless its controller pays
      const t = s.chain && s.chain[s.chain.length - 1]; if (!t) continue;
      const c2 = t.cb.by, cost = { e: e.e, p: [] };
      if (auto(s, c2) && R.planCost(runesOf(s, c2), s.players[c2].pool || newPool(), cost) && pay(s, c2, cost)) { log(s, `${seatName(s, c2)} paie ${e.e} énergie : ${name(s, t)} n’est pas contré (${e.card}).`); continue; }
      s.chain.pop(); delete t.cb; toTrash(s, t); log(s, `${name(s, t)} est contré (${e.card}).`);
    }
    else if (e.kind === 'recycleSelf') {
      if (e.ifHidden && !e.fromHidden) continue;
      const f = e.src && find(s, e.src); if (!f || f.isBf) continue;
      f.arr.splice(f.i, 1); detach(s, f.c); Object.assign(f.c, { ex: false, dmg: 0, buff: 0, tb: 0, st: false, emp: false, fd: false });
      s.players[f.c.owner].zones.main.push(f.c); log(s, `${name(s, f.c)} est recyclé sous le deck de son propriétaire (${e.card}).`); syncCtrl(s);
    }
    else if (e.kind === 'equipBest') { // [Weaponmaster]: attach one of my Equipment to this unit, its Equip cost minus one power
      const u = e.useMark ? s.fxMark && find(s, s.fxMark) : e.src && find(s, e.src); if (!u) continue;
      const gear = s.players[to].zones.base.filter(g => cd(s, g).type === 'Gear' && /\[Equip\]/.test(cd(s, g).text || '') && g.att !== u.c.iid)
        .sort((a, b) => (!!a.att - !!b.att) || (cd(s, b).might || 0) - (cd(s, a).might || 0));
      for (const g of gear) {
        const cost = R.kwCost(cd(s, g).text, 'Equip') || { e: 0, p: [] }, less = { e: cost.e, p: cost.p.slice(1) };
        if (!e.free && kwPay(s, to, g, 'Equip', less)) continue;
        g.att = u.c.iid; attached(s, to, g, u.c); log(s, `${name(s, g)} est attaché à ${name(s, u.c)} (${e.card}${e.free ? '' : ', Weaponmaster'}).`); trigger(s, u.c, 'attach', to, bfIdx(s, u.c)); break;
      }
    }
    else if (e.kind === 'recycleRune') {
      const z = s.players[to].zones; if (!z.runes.length) continue;
      const [r] = z.runes.splice(Math.max(0, z.runes.findIndex(x => x.ex)), 1); r.ex = false; z.runeDeck.push(r);
      log(s, `${T} recycle une rune (${e.card}).`);
    }
    else if (e.kind === 'accelNext') { s.accelNext = { p: to, turn: s.turn }; log(s, `La prochaine unité que ${T} joue ce tour a [Accelerate] (${e.card}).`); }
    else if (e.kind === 'academy') { s.academy = { p: to, turn: s.turn }; log(s, `Le prochain sort de ${T} ce tour a [Repeat] égal à son coût (${e.card}).`); }
    else if (e.kind === 'vaults') { s.vaults = { p: to, turn: s.turn }; log(s, `Les unités (hors jetons) de ${T} coûtent 1 énergie de plus ce tour (${e.card}).`); }
    else if (e.kind === 'killIid') { const f = find(s, e.iid); if (f) { delete f.c.altar; kill(s, f); syncCtrl(s); } }
    else if (e.kind === 'altarKeep') { const f = find(s, e.iid); if (f) { delete f.c.altar; log(s, `${name(s, f.c)} est sauvé (Altar of Blood).`); } }
    else if (e.kind === 'detachIid') { const f = find(s, e.iid); if (f && f.c.att) { f.c.att = null; log(s, `${name(s, f.c)} est détaché (${e.card}).`); } }
    else if (e.kind === 'accelReady') { const f = e.src && find(s, e.src); if (f) { f.c.ex = false; log(s, `${name(s, f.c)} arrive prêt (Accelerate).`); } }
    else if (e.kind === 'readyRunesEnd') { const er = s.endReady || (s.endReady = {}); er[to] = (er[to] || 0) + e.n; log(s, `${T} redressera ${e.n} runes à la fin du tour (${e.card}).`); }
    else if (e.kind === 'scorePt') {
      if (e.cond === 'runeDeckEmpty' && s.players[to].zones.runeDeck.length) continue;
      const k = e.n || 1; if (!addScore(s, to, k)) continue; log(s, `${T} marque ${k} point${k > 1 ? 's' : ''} (${e.card}, total ${s.players[to].score}).`); winCheck(s, to);
    }
    else if (e.kind === 'remind') log(s, `↳ ${e.card} : ${e.text} (à appliquer à la main).`);
    else if (e.kind === 'meHand') { // return this unit to its owner's hand
      const f = e.src && find(s, e.src); if (!f || !['bf', 'base'].includes(f.zone)) continue;
      f.arr.splice(f.i, 1); detach(s, f.c);
      if (isToken(s, f.c)) { syncCtrl(s); continue; }
      Object.assign(f.c, { ex: false, dmg: 0, buff: 0, tb: 0, ta: 0, ts: 0, tt: false, st: false, emp: false });
      s.players[f.c.owner].zones.hand.push(f.c); syncCtrl(s); log(s, `${name(s, f.c)} retourne dans la main de ${seatName(s, f.c.owner)} (${e.card}).`);
    }
    else if (e.kind === 'tokensHere') { // Azir, Sovereign: my token units elsewhere come to this battlefield
      const b = e.bfAt != null && s.bfs[e.bfAt]; if (!b) continue;
      let n = 0;
      for (const arr of [s.players[to].zones.base, ...s.bfs.filter(x => x !== b).map(x => x.units[to])]) for (const u of arr.slice()) if (cd(s, u).type === 'Unit' && isToken(s, u)) { arr.splice(arr.indexOf(u), 1); b.units[to].push(u); n++; }
      syncCtrl(s); if (n) log(s, `${T} déplace ${n} jeton${n > 1 ? 's' : ''} unité sur ce champ de bataille (${e.card}).`);
    }
    else if (e.kind === 'killDamagedHere') { // Warwick: kill all damaged enemy units here
      const b = e.bfAt != null && s.bfs[e.bfAt]; if (!b) continue;
      for (const u of b.units[other(to)].filter(u => cd(s, u).type === 'Unit' && (u.dmg || 0) > 0)) { const f = find(s, u.iid); if (f) kill(s, f); }
      syncCtrl(s);
    }
    else if (e.kind === 'recycleTrash') { // Dr. Mundo: recycle N from your trash (the oldest)
      const z = s.players[to].zones, k = Math.min(e.n, z.trash.length); if (!k) continue;
      const out = z.trash.splice(z.trash.length - k, k); z.main.push(...out); recycled(s, to, k);
      log(s, `${T} recycle ${k} carte${k > 1 ? 's' : ''} de sa défausse (${e.card}).`);
    }
    else if (e.kind === 'tfRune') { // Twisted Fate: reveal the top rune, recycle it, effect by its domain
      const z = s.players[to].zones, r = z.runeDeck.shift(); if (!r) continue;
      z.runeDeck.push(r); showCards(s, to, [r], e.card);
      const dom = (cd(s, r).domain || [])[0];
      log(s, `${T} révèle ${name(s, r)} et la recycle (${e.card}).`);
      const base = { by: e.by, card: e.card, src: e.src, bfAt: e.bfAt };
      if (dom === 'Fury') s.fxQueue.unshift({ ...base, kind: 'target', who: 'self', op: 'dmgSplash', n: 2, splash: 1, side: 'enemy', where: 'here', max: null });
      else if (dom === 'Mind') s.fxQueue.unshift({ ...base, kind: 'draw', who: 'self', n: 1 });
      else if (dom === 'Order') s.fxQueue.unshift({ ...base, kind: 'target', who: 'self', op: 'stun', n: 0, side: 'enemy', where: 'any', max: null });
    }
    else if (e.kind === 'teemoReveal') { // Teemo, Strategist: top 5, 1 damage to an enemy unit here per [Hidden] card, recycle them
      const z = s.players[to].zones, top = z.main.splice(0, 5); if (!top.length) continue;
      showCards(s, to, top, e.card); z.main.push(...top);
      const k = top.filter(c => R.kw(cd(s, c).text).hidden).length;
      log(s, `${T} révèle ${top.map(c => name(s, c)).join(', ')} : ${k} carte${k > 1 ? 's' : ''} [Hidden] (${e.card}).`);
      s.fxQueue.unshift(...Array.from({ length: k }, () => ({ kind: 'target', who: 'self', op: 'dmg', n: 1, side: 'enemy', where: 'here', max: null, by: e.by, card: e.card, src: e.src, bfAt: e.bfAt })));
    }
    else if (e.kind === 'champBack') {
      const z = s.players[to].zones, i = z.trash.findIndex(c => c.cid === s.players[to].champCid);
      if (z.champion.length || i < 0) continue;
      z.champion.push(...z.trash.splice(i, 1)); log(s, `${T} reprend son champion choisi depuis sa défausse (${e.card}).`);
    }
    else if (e.kind === 'unitsConquer') { for (const c of (s.bfs[e.bfAt] ? s.bfs[e.bfAt].units[to] : []).slice()) trigger(s, c, 'conquer', to, e.bfAt); }
    else if (e.kind === 'winIf') {
      const n = s.bfs[e.bfAt].units[to].filter(c => cd(s, c).type === 'Unit').length;
      if (n >= e.units && !s.winner) { s.winner = to; log(s, `🏆 ${T} a ${n} unités sur ${e.card} et gagne la partie !`); }
    }
    else if (e.kind === 'ravenbloom') {
      const z = s.players[to].zones, c = z.main.shift(); if (!c) continue;
      showCards(s, to, [c], e.card);
      if (cd(s, c).type === 'Spell') { z.hand.push(c); log(s, `${T} révèle ${name(s, c)} : un sort, il va dans sa main (${e.card}).`); }
      else { z.main.push(c); log(s, `${T} révèle ${name(s, c)} et le recycle (${e.card}).`); }
    }
    else if (e.kind === 'aoeHere') {
      const b = e.bfAt != null && s.bfs[e.bfAt]; if (!b) continue; // died in a base: no battlefield
      const us = SEATS.flatMap(q => b.units[q]).filter(c => cd(s, c).type === 'Unit');
      if (!us.length) continue;
      for (const c of us) hurt(s, c, e.n + bonusDmg(s, e.by, c));
      log(s, `${e.card} inflige ${e.n} à chaque unité ici (${us.length}).`);
      for (const c of us) if (c.dmg >= lethal(s, c)) { const f = find(s, c.iid); if (f) kill(s, f); }
      syncCtrl(s);
    }
    else if (e.kind === 'spendBuff') { const m = e.me && e.src && find(s, e.src); const c = e.me ? (m && m.c.buff > 0 ? m.c : null) : unitsOf(s, to).find(x => x.buff > 0); if (!c) continue; c.buff = 0; log(s, `${T} dépense le buff de ${name(s, c)} (${e.card}).`); buffSpent(s, to, 1); }
    else if (e.kind === 'predict') {
      const top = s.players[to].zones.main.slice(0, e.n);
      if (!top.length) continue;
      if (nocturne(s, to, top, e)) continue;
      s.pending = { kind: 'predict', to, n: top.length, by: e.by, card: e.card, cards: top.map(c => c.iid) };
      log(s, `${T} regarde ${top.length > 1 ? `les ${top.length} cartes` : 'la carte'} du dessus de son deck (${e.card}).`);
    }
    else if (e.kind === 'buff') {
      if (e.me) { const f = e.src && find(s, e.src); if (f) buff(s, f.c); continue; }
      const units = unitsOf(s, to).filter(c => !(e.other && c.iid === e.src) && !(e.exOnly && !c.ex) && !(e.here && !(s.bfs[e.bfAt] && s.bfs[e.bfAt].units[to].includes(c))));
      if (!units.length) continue;
      if (units.length === 1) { buff(s, units[0]); continue; }
      s.pending = { kind: 'buff', to, n: 1, by: e.by, card: e.card, exclude: e.other ? e.src : null, exOnly: !!e.exOnly, opts: units.map(c => c.iid) };
      log(s, `${T} choisit une unité à buffer (${e.card}).`);
    }
    else if (e.kind === 'discard') {
      const hand = s.players[to].zones.hand;
      if (!hand.length) { if (e.then === 'store') s.fxStore = 0; continue; }
      if (hand.length <= e.n) { const all = hand.splice(0); for (const c of all) toTrash(s, c); log(s, `${T} défausse toute sa main (${e.card}).`); discarded(s, to, all); if (e.then === 'hwei') hwei(s, to, all[0], e); if (e.then === 'store') s.fxStore = cd(s, all[0]).energy || 0; continue; }
      if (e.then === 'store') s.fxStore = 0;
      s.pending = { kind: 'discard', to, n: e.n, by: e.by, card: e.card, then: e.then, src: e.src };
      log(s, `${T} doit défausser ${e.n} carte${e.n > 1 ? 's' : ''} (${e.card}).`);
    } else if (e.kind === 'sacrifice') {
      const here = e.here && e.bfAt != null && s.bfs[e.bfAt] ? e.bfAt : null; // Atakhan: "one of their units here"
      const units = here != null ? s.bfs[here].units[to].filter(u => cd(s, u).type === 'Unit') : unitsOf(s, to);
      if (!units.length) continue;
      if (units.length === 1) { kill(s, find(s, units[0].iid)); syncCtrl(s); continue; }
      s.pending = { kind: 'sacrifice', to, n: 1, by: e.by, card: e.card, bf: here };
      log(s, `${T} doit détruire une de ses unités (${e.card}).`);
    }
  }
}

// Units (or gear) on the board that a targeted effect of player p may choose
// a card played from face down only chooses what is at its battlefield, unless its text reaches elsewhere
// (Tideturner "its location", Evelynn / Resonating Strike "a different location", Demon Shade "an open battlefield")
function hiddenHere(s, e) {
  const f = e.hidBf == null && e.src && find(s, e.src), hb = e.hidBf != null ? e.hidBf : f && f.zone === 'hidden' ? f.bf : null;
  if (hb == null) return null;
  const c = e.src && find(s, e.src), txt = c ? cd(s, c.c).text || '' : '';
  return /different location|its location|open battlefield/i.test(txt) ? null : hb;
}
// Decree of Focus: in combat with an enemy unit of that domain, or being chosen by an enemy spell of that domain
function focusOk(s, p, c, where, bf, dom) {
  const of = x => (cd(s, x).domain || []).includes(dom), sd = s.showdown;
  if (where === 'bf' && sd && sd.bf === bf && s.bfs[bf].units[other(p)].some(u => cd(s, u).type === 'Unit' && of(u))) return true;
  return (s.chain || []).some(x => x.cb && x.cb.by !== p && of(x) && (x.cb.targets || []).includes(c.iid));
}
function candidates(s, p, e) {
  const out = [], hb = hiddenHere(s, e);
  const take = (c, ctrl, where, bf) => {
    const d = cd(s, c);
    if (c.fd || (e.unitOrGear != null ? !(d.type === 'Gear' || (d.type === 'Unit' && hp(s, c) <= e.unitOrGear)) : e.gear ? d.type !== 'Gear' : d.type !== 'Unit')) return;
    if (e.side === 'enemy' && ctrl === p) return;
    if (e.side === 'friendly' && ctrl !== p) return;
    if (ctrl !== p && /can't be chosen by enemy spells and abilities/i.test(d.text || '') && (d.name !== 'Master Yi, Unstoppable' || (s.players[ctrl].xp || 0) >= 16)) return;
    if (e.notSelf && c.iid === e.src) return;
    if (e.notIid && c.iid === e.notIid) return;
    if (e.self && c.iid !== e.src) return;
    if (hb != null && !(where === 'bf' && bf === hb)) return; // played from face down: only what is at that battlefield
    if (e.notHere && where === 'bf' && bf === e.bfAt) return;
    if (e.atMark) { const m = s.fxMark && find(s, s.fxMark); if (!m || m.c.iid === c.iid || (m.zone === 'bf' ? where !== 'bf' || bf !== m.bf : where !== 'base' || ctrl !== m.p)) return; }
    if (e.atBf && (e.bfAt == null || where !== 'bf' || bf !== e.bfAt)) return;
    if (e.crowd && (where !== 'bf' || s.bfs[bf].units.p1.length + s.bfs[bf].units.p2.length < e.crowd)) return;
    if (e.tag && !(d.tags || []).includes(e.tag)) return;
    if (e.equip && (!/\[Equip\]/.test(d.text || '') || (e.equip === 'attached') !== !!c.att)) return;
    if (e.exOnly && !c.ex) return;
    if (e.readyOnly && c.ex) return;
    if (e.minM != null && !(d.type === 'Unit' && hp(s, c) >= e.minM)) return;
    if (e.onMark && c.iid !== s.fxMark) return;
    if (e.unitAtBf && d.type === 'Unit' && where !== 'bf') return;
    if (e.focus && !focusOk(s, p, c, where, bf, e.focus)) return;
    if (e.notTag && (d.tags || []).includes(e.notTag)) return;
    if (e.named && d.name !== e.named) return;
    if (e.noTemp && (c.tmpT || R.kw(d.text).temporary)) return;
    if (e.diffLoc) { const m = s.fxMark && find(s, s.fxMark); if (!m || m.c.iid === c.iid || locOf(s, m.c.iid) === (where === 'bf' ? 'bf' + bf : 'base:' + ctrl)) return; }
    if (e.tagSrc) { const g = e.src && find(s, e.src); if (!g || !g.c.listTag || !(d.tags || []).includes(g.c.listTag)) return; }
    if (e.movedThisTurn && c.movedT !== s.turn) return;
    if (e.equipped && !gearOn(s, c).some(g => /\[Equip\]/.test(cd(s, g).text || ''))) return;
    if (e.lessThanSrc) { const m = e.src && find(s, e.src); if (!m || hp(s, c) >= hp(s, m.c)) return; }
    if (e.lessThanMark) { const m = s.fxMark && find(s, s.fxMark); if (!m || hp(s, c) >= hp(s, m.c)) return; }
    if (e.where === 'bf' && where !== 'bf') return;
    if (e.where === 'base' && where !== 'base') return;
    if (e.where === 'here' && (where !== 'bf' || (e.bfAt != null && bf !== e.bfAt))) return;
    if (e.max != null && hp(s, c) > e.max) return;
    if (e.maxE != null && (d.energy || 0) > (e.maxE === 'srcMight' ? SRC_N.srcMight(s, (find(s, e.src) || {}).c) : e.maxE)) return;
    if (e.dom && !(d.domain || []).includes(e.dom)) return;
    const sd = s.showdown;
    if ((e.where === 'combat' || e.where === 'attacking') && !(sd && where === 'bf' && bf === sd.bf && (e.where === 'combat' || ctrl === sd.att))) return;
    out.push(c.iid);
  };
  for (const q of SEATS) for (const c of s.players[q].zones.base) take(c, q, 'base', null);
  s.bfs.forEach((b, i) => { for (const q of SEATS) for (const c of [...b.units[q], ...gearAt(s, i, q)]) take(c, q, 'bf', i); });
  return out;
}
// [Deflect N]: an opponent choosing this permanent must pay N extra Power (any domain)
// (Heisho, Shell of the World and "Ignore [Deflect]" (Decree of Insight) waive it)
function deflectCost(s, p, iid, src) {
  const f = find(s, iid); if (!f || !f.p || f.p === p || !['bf', 'base', 'bfgear'].includes(f.zone)) return 0;
  const sc = src && find(s, src);
  if (sc && /Ignore \[Deflect\]/i.test(cd(s, sc.c).text || '')) return 0;
  if (f.zone === 'bf' && bfName(s, f.bf) === 'Heisho, Shell of the World') return 0;
  if (cd(s, f.c).type === 'Gear' && unitsOf(s, f.p).some(u => cd(s, u).name === 'Watchful Curator')) return Math.max(1, kwOf(s, f.c).deflect || 0);
  return kwOf(s, f.c).deflect || 0;
}
const deflPaid = (s, src, iid) => !!(s.deflPaid && (s.deflPaid[src] || []).includes(iid));
function deflectBlocked(s, p, iid, src) {
  const n = deflectCost(s, p, iid, src);
  return n && auto(s, p) && !deflPaid(s, src, iid) ? !R.planCost(runesOf(s, p), s.players[p].pool || newPool(), { e: 0, p: Array(n).fill(null) }) : false;
}
// a target chosen as the card resolves pays its Deflect then (declared targets paid it with the card's cost)
function payDeflect(s, p, iid, src) {
  const n = deflectCost(s, p, iid, src); if (!n) return;
  if (deflPaid(s, src, iid)) { s.deflPaid[src] = s.deflPaid[src].filter(x => x !== iid); return; }
  const N = name(s, find(s, iid).c);
  if (!auto(s, p)) return log(s, `↳ Deflect de ${N} : ${seatName(s, p)} paie ${n} puissance en plus (à la main).`);
  if (pay(s, p, { e: 0, p: Array(n).fill(null) })) log(s, `${seatName(s, p)} paie ${n} puissance (Deflect de ${N}).`);
}
const locOf = (s, iid) => { const f = find(s, iid); return f ? (f.zone === 'bf' ? 'bf' + f.bf : f.zone === 'base' ? 'base:' + f.p : null) : null; };
const SRC_N = {
  srcShield: (s, me) => (me ? (kwOf(s, me).shield || 0) + (me.ts || 0) : 0),
  srcMight: (s, me) => (me ? hp(s, me) : 0),
  srcAssault: (s, me) => (me ? kwOf(s, me).assault + (me.ta || 0) : 0),
  perEquip2: (s, me) => (me ? 2 * gearOn(s, me).filter(g => /\[Equip\]/.test(cd(s, g).text || '')).length : 0),
  excess: s => (s.excess && s.excess.turn === s.turn ? s.excess.n : 0),
  shield: (s, me, c) => (kwOf(s, c).shield || 0) + (c.ts || 0),
};
// a counter needs a spell on the stack it can counter (Defy with an empty stack would only waste itself)
function counterable(s, e, p) {
  const t = s.chain && s.chain[s.chain.length - 1];
  if (!t || !t.cb) return false;
  const td = cd(s, t), tp = td.power || 0, te = td.energy || 0;
  if ((e.maxE != null && te > e.maxE) || (e.maxP != null && tp > e.maxP) || (e.minP != null && tp < e.minP)) return false;
  if (unitsOf(s, t.cb.by).some(u => u.emp && cd(s, u).name === 'Mel, Newly Awakened')) return false;
  return !e.mine || (t.cb.targets || []).some(i => { const f = find(s, i); return f && f.p === p; });
}
function applyTarget(s, e, iid, p) {
  if (e.src && e.src !== iid) { // each target actually hit, for the client's arrows (abilities, effects chosen on resolution)
    s.aimSeq = (s.aimSeq || 0) + 1;
    const t_ = find(s, iid);
    s.aims = [...(s.aims || []).slice(-7), { src: e.src, to: iid, by: p, n: s.aimSeq, own: t_ ? t_.c.owner : null }];
  }
  if (e.src) { // remember the units this card chose (different units / same location)
    const k = e.src + '#' + (e.grp || 0), h = (s.fxHit || (s.fxHit = {}))[k] || (s.fxHit[k] = { ids: [], loc: locOf(s, iid) });
    h.ids.push(iid); (h.locs || (h.locs = [])).push(locOf(s, iid));
  }
  if (!e.noDefl) payDeflect(s, p, iid, e.src);
  const f = find(s, iid); if (!f) return;
  if (e.src && f.p && f.p !== p) { const k = (s.chose || (s.chose = {}))[p]; s.chose[p] = { turn: s.turn, n: k && k.turn === s.turn ? k.n + 1 : 1 }; }
  else if (e.src && !e.self && f.p === p && cd(s, f.c).type === 'Unit' && !['kill', 'hand', 'deck'].includes(e.op)) { legendTrigger(s, p, 'chooseFriendly', { iid: f.c.iid }); trigger(s, f.c, 'chosen', p, bfIdx(s, f.c)); unitsEv(s, p, 'chooseFriendly'); }
  if (e.src && f.p === p && f.zone === 'bf' && cd(s, f.c).type === 'Unit' && bfName(s, f.bf) === 'The Dreaming Tree' && (s.dream || (s.dream = {}))[p] !== s.turn && Object.values(s.cd).some(x => x.name === e.card && x.type === 'Spell')) { s.dream[p] = s.turn; bfTrigger(s, f.bf, 'chooseFriendly', p); }
  const c = f.c, N = name(s, c), src = e.card ? ` (${e.card})` : '';
  if (e.spell && f.p === p && cd(s, c).name === 'Jae Medarda') { const k = draw(s, p, 1); log(s, `${seatName(s, p)} pioche ${k} (Jae Medarda).`); } // "When you choose me with a spell, draw 1"
  if (e.src && f.p && f.p !== p && ['moveTo', 'recall', 'swapPlaces', 'demonShade'].includes(e.op) && gearOn(s, c).some(g => cd(s, g).name === 'Jagged Cutlass')) return log(s, `${N} ne peut pas être déplacé (Jagged Cutlass)${src}.`);
  if (e.setMark) s.fxMark = iid;
  if (e.nPaid && e.paidExtra) e = { ...e, n: e.nPaid };
  if (e.gren) { // Dancing Grenade: +1 for each time it dealt damage this turn; its target's controller may play it again
    const k = s.gren && s.gren.turn === s.turn ? s.gren.n : 0; s.gren = { turn: s.turn, n: k + 1 }; e = { ...e, n: 2 + k };
    if (f.p) (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: `Payer 1 puissance pour relancer ${e.card} (${3 + k} dégâts) ?`, pay: { e: 0, p: [null] }, ai: false, fx: [{ who: 'self', kind: 'target', op: 'dmg', n: 2, side: 'any', where: 'any', max: null, gren: true }], by: f.p, card: e.card, src: e.src });
  }
  if (e.n === 'marked') e = { ...e, n: c.dmg || 0 };
  if (typeof e.n === 'string' && SRC_N[e.n]) { const me = e.src && find(s, e.src); e = { ...e, n: SRC_N[e.n](s, me && me.c, c) }; }
  if (e.nEmp) { const me = e.src && find(s, e.src); if (me && me.c.emp) e = { ...e, n: e.nEmp }; }
  if (e.n === 'markE') { const g = s.fxMark && find(s, s.fxMark); s.fxMark = null; e = { ...e, n: g ? cd(s, g.c).energy || 0 : 0 }; } // Improvised Projectile: the chosen gear's Energy cost
  if (e.n === 'negExhausted') e = { ...e, n: -unitsOf(s, p).filter(u => u.ex).length };
  if (e.n === 'stored' || e.n === 'markShield') { const mk = s.fxMark && find(s, s.fxMark); e = { ...e, n: e.n === 'stored' ? s.fxStore || 0 : mk ? (kwOf(s, mk.c).shield || 0) + (mk.c.ts || 0) : 0 }; }
  if (e.pay1 && !charge(s, p, { e: 0, p: [null] })) return log(s, `${seatName(s, p)} ne peut plus payer de puissance (${e.card}).`);
  if (e.lv6 && (s.players[p].xp || 0) >= 6) e = { ...e, n: e.lv6 }; // [Level 6]
  if (e.tgtEmp && c.emp) e = { ...e, n: e.tgtEmp }; // Guttural Roar: more on an Empowered unit
  if (e.perTrashName) e = { ...e, n: e.n + s.players[p].zones.trash.filter(x => x.iid !== e.src && cd(s, x).name === e.card).length }; // Consuming Curse
  if (e.op === 'might' && typeof e.n === 'number' && e.n < 0 && unitsOf(s, p).some(u => u.emp && cd(s, u).name === 'Mel, Newly Awakened')) e = { ...e, n: e.n - 1 };
  if (e.src && f.p && f.p !== p && c.emp && cd(s, c).name === 'Gangplank, Naval' && (e.op === 'stun' || e.op === 'hand' || (e.op === 'might' && e.n < 0))) { c.tb = (c.tb || 0) + 3; return log(s, `${N} gagne +3 force ce tour au lieu de subir l'effet${src}.`); }
  if (e.op === 'dmg' && f.p && f.p !== p && cd(s, c).name === 'Esteemed Hierophant' && runesOf(s, f.p).length >= 7) return log(s, `Dégâts à ${N} prévenus (7 runes ou plus)${src}.`);
  if (e.nHidden && s.bfs.some(b => (b.hidden || []).some(h => h.owner === p))) e = { ...e, n: e.nHidden }; // "If you control a facedown card"
  if ((e.op === 'dmg' || e.op === 'dmgSplash') && s.noSpellDmg === s.turn) { log(s, `Dégâts prévenus (${e.card}).`); return; }
  if (e.op === 'dmg') {
    const atk = e.nAttacking && f.zone === 'bf' && s.showdown && s.showdown.bf === f.bf && s.showdown.att === f.p;
    const n = (atk ? e.nAttacking : e.n7 && runesOf(s, p).length >= 7 ? e.n7 : e.n) + (e.noBonus ? 0 : bonusDmg(s, p, c)) + (e.tome || 0);
    if (e.smite) c.smite = s.turn;
    if (e.deathGold) c.deathGold = { p, turn: s.turn };
    hurt(s, c, n); if (e.deathChannel) c.deathCh = { p, turn: s.turn };
    log(s, `${N} subit ${n} dégât${n > 1 ? 's' : ''}${src}.`);
  }
  else if (e.op === 'kill') {
    const q = f.p; kill(s, f); syncCtrl(s);
    if (e.ctrlDraw && q) { const k = draw(s, q, e.ctrlDraw); log(s, `${seatName(s, q)} pioche ${k} (${e.card}).`); }
    if (e.ctrlGold && q) makeTokens(s, q, { name: 'Gold', n: 1, ex: true }, null, e.card); // An Offer You Can't Refuse
    if (e.gold) makeTokens(s, p, { name: 'Gold', n: q === p ? 2 : 1, ex: true }, null, e.card); // Blood Money: 1 Gold for an enemy unit, 2 for a friendly one
    if (e.ifKill && !['base', 'bf'].includes((find(s, iid) || {}).zone)) (s.fxQueue || (s.fxQueue = [])).unshift(...e.ifKill.map(x => ({ ...x, by: e.by, card: e.card, src: e.src })));
    return;
  }
  else if (e.op === 'equipToggle') { // Angle Shot: detach its Equipment, or attach one of its controller's
    const on = gearOn(s, c).find(g => /\[Equip\]/.test(cd(s, g).text || ''));
    if (on) { on.att = null; log(s, `${name(s, on)} est détaché de ${N}${src}.`); return; }
    const g = f.p && s.players[f.p].zones.base.filter(x => cd(s, x).type === 'Gear' && !x.att && /\[Equip\]/.test(cd(s, x).text || '')).sort((x, y) => (cd(s, y).might || 0) - (cd(s, x).might || 0))[0];
    if (g) { g.att = c.iid; log(s, `${name(s, g)} est attaché à ${N}${src}.`); }
    return;
  }
  else if (e.op === 'armory') { c.armory = s.turn; log(s, `La prochaine fois que ${N} mourra ce tour, il pourra être rappelé épuisé pour 1 puissance Fury${src}.`); return; }
  else if (e.op === 'stun' && e.dread && c.st) return applyTarget(s, { ...e, op: 'hand', dread: false }, iid, p); // Existential Dread: already stunned, back to hand
  else if (e.op === 'stun') { c.st = true; log(s, `${N} est étourdi${src}.`); if (f.p && f.p !== p) { legendTrigger(s, p, 'stunEnemy'); unitsEv(s, p, 'stunEnemy', { ctxIid: c.iid }); } }
  else if (e.op === 'might' && e.perTags) { const n = e.perTags.filter(t => unitsOf(s, p).some(u => (cd(s, u).tags || []).includes(t))).length; c.tb = (c.tb || 0) + n; log(s, `${N} gagne +${n} force ce tour${src}.`); }
  else if (e.op === 'might' && f.zone === 'bf' && f.p && f.p !== p && typeof e.n === 'number' && e.n < 0 && s.bfs[f.bf].units[p].some(u => cd(s, u).name === 'Ahri, Confident') && !e.ahri) { for (const u of s.bfs[f.bf].units[p].filter(u => cd(s, u).name === 'Ahri, Confident')) { u.tb = (u.tb || 0) + 1; log(s, 'Ahri, Confident gagne +1 force ce tour.'); } return applyTarget(s, { ...e, ahri: true }, iid, p); }
  else if (e.op === 'might') { let n = e.perEnemy ? e.n * (f.zone === 'bf' ? s.bfs[f.bf].units[other(f.p)].length : 0) : e.alone && f.zone === 'bf' && s.bfs[f.bf].units[f.p].length === 1 ? e.n + e.alone : e.n;
    if (e.min != null) n = Math.max(n, Math.min(0, e.min - hp(s, c))); c.tb = (c.tb || 0) + n; if (e.tank) c.tt = true; if (e.winXp) c.winXp = { p, turn: s.turn, n: e.winXp }; e = { ...e, n }; log(s, `${N} gagne ${e.n > 0 ? '+' : ''}${e.n} force ce tour${src}.`); }
  else if (e.op === 'ready' && c.ex && f.p && cantReady(s, c, f.p)) log(s, `${N} ne peut pas être redressé${src}.`);
  else if (e.op === 'ready') { if (c.ex && f.p === p) haven(s, p, c); c.ex = false; if (e.assault) c.ta = (c.ta || 0) + e.assault; if (e.noMove) c.noMove = s.turn; log(s, `${N} est redressé${e.noMove ? ' (il ne peut pas se déplacer ce tour)' : ''}${src}.`); if (e.detachAsk && c.att) (s.fxQueue || (s.fxQueue = [])).unshift({ who: 'self', kind: 'may', text: `Détacher ${N} ?`, fx: [{ who: 'self', kind: 'detachIid', iid: c.iid }], ai: false, by: e.by, card: e.card, src: e.src }); }
  else if (e.op === 'assault') { const n = e.n === 'might' ? hp(s, c) : e.n === 'shield' ? (kwOf(s, c).shield || 0) + (c.ts || 0) : e.n; c.ta = (c.ta || 0) + n; if (e.gank) c.tg = true; log(s, `${N} gagne [Assault ${n}]${e.gank ? ' et [Ganking]' : ''} ce tour${src}.`); }
  else if (e.op === 'shield') { c.ts = (c.ts || 0) + e.n; if (e.tank) c.tt = true; log(s, `${N} gagne [Shield ${e.n}]${e.tank ? ' et [Tank]' : ''} ce tour${src}.`); }
  else if (e.op === 'double') { const n = hp(s, c); c.tb = (c.tb || 0) + n; if (e.dominus) c.dom = s.turn; if (e.tmp) c.tmpT = true; log(s, `La force de ${N} est doublée ce tour (+${n})${e.dominus ? ' et il gagne « 2 puissance : redressez-moi »' : ''}${src}.`); }
  else if (e.op === 'mark') { s.fxMark = c.iid; return; }
  else if (e.op === 'exMark') { c.ex = true; s.fxMark = c.iid; log(s, `${N} est épuisé${src}.`); return; } // a cost: exhaust a friendly unit
  else if (e.op === 'buffOr2') { if (c.buff > 0) { c.tb = (c.tb || 0) + 2; log(s, `${N} gagne +2 force ce tour${src}.`); } else buff(s, c); }
  else if (e.op === 'katoGive') { // Kato the Arm: my keywords and my Might
    const me = e.src && find(s, e.src); if (!me || me.c === c) return;
    const k = kwOf(s, me.c), m = hp(s, me.c);
    c.tb = (c.tb || 0) + m; c.ta = (c.ta || 0) + k.assault + (me.c.ta || 0); c.ts = (c.ts || 0) + k.shield + (me.c.ts || 0); if (k.tank || me.c.tt) c.tt = true; if (k.ganking) c.tg = true; if (k.deflect) { c.tdf = s.turn; c.tdn = k.deflect; }
    log(s, `${N} gagne les mots-clés de ${name(s, me.c)} et +${m} force ce tour${src}.`);
  }
  else if (e.op === 'prevent') { c.prevent = s.turn; c.preventN = e.amount || 0; log(s, e.amount ? `Les ${e.amount} prochains dégâts à ${N} ce tour seront prévenus${src}.` : `Les prochains dégâts à ${N} ce tour seront prévenus${src}.`); return; }
  else if (e.op === 'dblDmg') { c.dbl = s.turn; log(s, `Les dégâts infligés à ${N} sont doublés ce tour${src}.`); return; }
  else if (e.op === 'conscript') { // take control of it, exhaust it, recall it (to my base)
    f.arr.splice(f.i, 1); c.ex = true; s.players[p].zones.base.push(c); log(s, `${seatName(s, p)} prend le contrôle de ${N}, épuisé, dans sa base${src}.`); syncCtrl(s); return;
  }
  else if (e.op === 'deathgrip') { const o = s.fxMark && find(s, s.fxMark); s.fxMark = null; if (!o || o.c === c) return; const n = hp(s, o.c); log(s, `${seatName(s, p)} tue ${name(s, o.c)}${src}.`); kill(s, o); syncCtrl(s); c.tb = (c.tb || 0) + n; log(s, `${N} gagne +${n} force ce tour${src}.`); return; } // the marked friendly unit dies, this one gets its Might this turn
  else if (e.op === 'copyMight') { const o = s.fxMark && find(s, s.fxMark); s.fxMark = null; if (!o || o.c === c) return; const n = Math.max(0, hp(s, c) - hp(s, o.c)); o.c.tb = (o.c.tb || 0) + n; log(s, `La force de ${name(s, o.c)} monte à ${hp(s, o.c)} ce tour${src}.`); return; }
  else if (e.op === 'demonShade') { // move it to an open battlefield, or [Ganking] this turn if there is none
    const open = s.bfs.map((b, i) => i).filter(i => !s.bfs[i].units.p1.length && !s.bfs[i].units.p2.length);
    if (open.length) { placeUnit(s, c.iid, open[0], { op: 'moveTo', card: e.card }); return; }
    c.tg = true; log(s, `${N} gagne [Ganking] ce tour${src}.`); return;
  }
  else if (e.op === 'doom') { c.doom = s.turn; log(s, `${N} sera détruit la prochaine fois qu'il subira des dégâts ce tour${src}.`); return; }
  else if (e.op === 'strike') { // Last Breath: the marked unit (readied) deals damage equal to its Might to this one
    const o = s.fxMark && find(s, s.fxMark); s.fxMark = null; if (!o) return;
    if (e.readyMark) o.c.ex = false;
    if (e.detach) { const g0 = gearOn(s, o.c).find(x => /\[Equip\]/.test(cd(s, x).text || '')); if (g0) { g0.att = null; log(s, `${name(s, g0)} est détaché.`); } }
    const n = hp(s, o.c) + bonusDmg(s, p, c); hurt(s, c, n); log(s, `${name(s, o.c)} inflige ${n} à ${N}${src}.`);
  }
  else if (e.op === 'hand' && e.banishMax != null && hp(s, c) <= e.banishMax) { // Wind and Ghosts: small units are banished
    f.arr.splice(f.i, 1); detach(s, c); Object.assign(c, { ex: false, dmg: 0, buff: 0, tb: 0, st: false, emp: false }); if (!isToken(s, c)) s.players[c.owner].zones.banish.unshift(c);
    log(s, `${N} est banni${src}.`); syncCtrl(s); return;
  }
  else if (e.op === 'lockup') { // Dockside Lock-Up: the unit is banished, kept with this
    f.arr.splice(f.i, 1); detach(s, c); Object.assign(c, { ex: false, dmg: 0, buff: 0, tb: 0, st: false }); if (!isToken(s, c)) s.players[c.owner].zones.banish.unshift(c);
    const g = e.src && find(s, e.src); if (g) g.c.lock = c.iid; log(s, `${N} est banni${src}.`); syncCtrl(s); return;
  }
  else if (e.op === 'attachMark') { const g = s.fxMark && find(s, s.fxMark); s.fxMark = null; if (g && cd(s, g.c).type === 'Gear') { g.c.att = c.iid; log(s, `${name(s, g.c)} est attaché à ${N}${src}.`); } return; }
  else if (e.op === 'animate') { // Orianna: the previous animated gear stops being a unit (back to base)
    for (const q of SEATS) for (const b of s.bfs) for (const x of b.units[q].slice()) if (x.anim && x !== c) { b.units[q].splice(b.units[q].indexOf(x), 1); s.players[q].zones.base.push(x); }
    for (const q of SEATS) for (const x of s.players[q].zones.base) if (x !== c) delete x.anim;
    c.anim = true; c.att = null; log(s, `${N} devient une unité de force ${cd(s, c).might}${src}.`); syncCtrl(s); return;
  }
  else if (e.op === 'duelSelf') { const o = e.src && find(s, e.src); if (o && ['base', 'bf'].includes(o.zone)) duel(s, o, f); return; }
  else if (e.op === 'stunOrKill') { if (c.st) { kill(s, f); syncCtrl(s); return; } c.st = true; log(s, `${N} est étourdi${src}.`); }
  else if (e.op === 'duel') { const o = s.fxMark && find(s, s.fxMark); s.fxMark = null; if (o) { if (e.markMight) o.c.tb = (o.c.tb || 0) + e.markMight; if (e.markMightPaid && e.paidExtra) { o.c.tb = (o.c.tb || 0) + e.markMightPaid; log(s, `${name(s, o.c)} gagne +${e.markMightPaid} force ce tour (${e.card}, coût additionnel payé).`); } if (e.preMight) c.tb = (c.tb || 0) + e.preMight; duel(s, o, f); } return; }
  else if (e.op === 'swap') { // Switcheroo: the two units' Mights are swapped this turn
    const o = s.fxMark && find(s, s.fxMark); s.fxMark = null; if (!o || o.c === c) return;
    const a = hp(s, o.c), b = hp(s, c);
    o.c.tb = (o.c.tb || 0) + b - a; c.tb = (c.tb || 0) + a - b;
    log(s, `${name(s, o.c)} et ${N} échangent leur force ce tour (${b} et ${a})${src}.`); return;
  }
  else if (e.op === 'banish') { f.arr.splice(f.i, 1); detach(s, c); Object.assign(c, { ex: false, dmg: 0, buff: 0, tb: 0, st: false, emp: false }); if (!isToken(s, c)) s.players[c.owner].zones.banish.unshift(c); log(s, `${N} est banni${src}.`); syncCtrl(s); return; }
  else if (e.op === 'lacerate') { if (c.emp) { c.emp = false; log(s, `${N} n'est plus Empowered${src}.`); } if (hp(s, c) <= 3) { kill(s, f); syncCtrl(s); } return; }
  else if (e.op === 'kill' && e.disempFirst && c.emp) { c.emp = false; return log(s, `${N} n'est plus Empowered${src}.`); }
  else if (e.op === 'dame') { const me = e.src && find(s, e.src); if (!me) return; const up = Math.max(0, hp(s, c) - hp(s, me.c)) + 1; me.c.tb = (me.c.tb || 0) + up; log(s, `${name(s, me.c)} monte à la force de ${N}, +1 (${hp(s, me.c)}) ce tour${src}.`); return; }
  else if (e.op === 'swapWithMark') { // Smoke and Mirrors: if one of the two has [Temporary], each goes to the other's location
    const o = s.fxMark && find(s, s.fxMark); s.fxMark = null; if (!o || o.c === c || !['base', 'bf'].includes(o.zone) || !['base', 'bf'].includes(f.zone)) return;
    if (![o.c, c].some(u => u.tmpT || R.kw(cd(s, u).text).temporary)) return log(s, `Aucune des deux unités n'a [Temporary] : elles restent en place${src}.`);
    const la = o.zone === 'bf' ? o.bf : 'base', lb = f.zone === 'bf' ? f.bf : 'base';
    placeUnit(s, o.c.iid, lb, { op: 'moveTo', card: e.card }); placeUnit(s, c.iid, la, { op: 'moveTo', card: e.card }); return;
  }
  else if (e.op === 'swapPlaces') { // Tideturner: I go where that unit is, it goes where I was
    const me = e.src && find(s, e.src); if (!me || !['base', 'bf'].includes(me.zone) || !['base', 'bf'].includes(f.zone)) return;
    const la = me.zone === 'bf' ? me.bf : 'base', lb = f.zone === 'bf' ? f.bf : 'base';
    if (la === lb) return;
    placeUnit(s, me.c.iid, lb, { op: 'moveTo', card: e.card }); placeUnit(s, c.iid, la, { op: 'moveTo', card: e.card }); return;
  }
  else if (e.op === 'steal') { // Akshan: an enemy gear comes to my base (attached to me if it's an Equipment)
    f.arr.splice(f.i, 1); c.att = null; s.players[p].zones.base.push(c);
    if (/\[Equip\]/.test(cd(s, c).text || '') && e.src && find(s, e.src)) c.att = e.src;
    log(s, `${seatName(s, p)} prend le contrôle de ${N}${src}.`); return;
  }
  else if (e.op === 'retreat') { c.retreat = s.turn; c.retreatBy = e.card; log(s, `${N} sera soigné et rappelé au lieu de mourir ce tour${src}.`); }
  else if (e.op === 'alpha') { // its Might split among enemy units at battlefields: kill the most, 1 XP each
    let n = hp(s, c), xp = 0;
    const en = s.bfs.flatMap(b => b.units[other(f.p)]).filter(x => cd(s, x).type === 'Unit').sort((x, y) => (lethal(s, x) - (x.dmg || 0)) - (lethal(s, y) - (y.dmg || 0)));
    if (s.noSpellDmg === s.turn) return log(s, `Dégâts prévenus${src}.`);
    for (const x of en) { const need = lethal(s, x) - (x.dmg || 0); if (need > n) break; n -= need; x.dmg = (x.dmg || 0) + need; const k = find(s, x.iid); if (k) { kill(s, k); xp++; } }
    if (xp) s.players[p].xp = (s.players[p].xp || 0) + xp;
    log(s, `${N} détruit ${xp} unité${xp > 1 ? 's' : ''} (+${xp} XP)${src}.`); syncCtrl(s); return;
  }
  else if (e.op === 'storm') {
    const opts = s.bfs.map((b, i) => i).filter(i => s.bfs[i].units[other(p)].length);
    if (!opts.length) return;
    if (opts.length === 1) return stormAt(s, { ...e, unit: c.iid }, opts[0], p);
    s.pending = { kind: 'bf', to: p, n: 1, by: e.by, card: e.card, fx: { ...e, unit: c.iid }, opts };
    log(s, `${seatName(s, p)} choisit le champ de bataille (${e.card}).`); return;
  }
  else if (e.op === 'takeover') { // Hostile Takeover: mine until the end of the turn, then recalled
    if (f.zone !== 'bf') return;
    f.arr.splice(f.i, 1); c.borrow = f.p; c.ex = false; s.bfs[f.bf].units[p].push(c);
    log(s, `${seatName(s, p)} prend le contrôle de ${N} jusqu’à la fin du tour${src}.`); syncCtrl(s); arrive(s, f.bf, p); return; // a combat if other enemies are there, else a conquest
  }
  else if (e.op === 'mirror') { const cp = mk(s, c.cid, p); Object.assign(cp, { reflect: true, tmpT: true, ex: false }); s.players[p].zones.base.push(cp); log(s, `${seatName(s, p)} crée une copie de ${N} dans sa base${src}.`); return; }
  else if (e.op === 'empTurn') { c.emp = !c.emp; c.empBack = !c.emp; log(s, `${N} ${c.emp ? 'devient' : 'n’est plus'} Empowered ce tour${src}.`); }
  else if (e.op === 'kwTurn' && e.kwk === 'deflect') { c.tdf = s.turn; delete c.tdn; log(s, `${N} gagne [Deflect 2] ce tour${src}.`); }
  else if (e.op === 'kwTurn') { c.tg = true; log(s, `${N} gagne [Ganking] ce tour${src}.`); }
  else if (e.op === 'setMight') { const n = e.n - hp(s, c); c.tb = (c.tb || 0) + n; log(s, `La force de ${N} devient ${e.n} ce tour${src}.`); }
  else if (e.op === 'tempo') { c.tmpT = true; log(s, `${N} gagne [Temporary]${src}.`); }
  else if (e.op === 'dmgSplash') {
    hurt(s, c, e.n + bonusDmg(s, p, c)); log(s, `${N} subit ${e.n} dégâts${src}.`);
    const others = f.zone === 'bf' ? s.bfs[f.bf].units[f.p].filter(x => x !== c && cd(s, x).type === 'Unit') : [];
    for (const x of others) hurt(s, x, e.splash + bonusDmg(s, p, x));
    for (const x of [c, ...others]) if (x.dmg >= lethal(s, x)) { const k = find(s, x.iid); if (k) kill(s, k); }
    syncCtrl(s); return;
  }
  else if (e.op === 'deck') { if (e.store) s.fxStore = hp(s, c); f.arr.splice(f.i, 1); detach(s, c); Object.assign(c, { ex: false, dmg: 0, buff: 0, tb: 0, st: false, emp: false }); if (!isToken(s, c)) s.players[c.owner].zones.main.push(c); log(s, `${N} est placé sous le deck de son propriétaire${src}.`); syncCtrl(s);
    if (e.ownerTop && !isToken(s, c)) { const d = cd(s, c); s.fxQueue = [{ who: c.owner === e.by ? 'self' : 'opp', kind: 'may', text: `Mettre ${N} sur le dessus de votre deck ? (sinon il reste dessous)`, fx: [{ who: 'self', kind: 'deckTop' }], ctxIid: c.iid, ai: (d.energy || 0) + (d.power || 0) >= 3, by: e.by, card: e.card, src: e.src }, ...(s.fxQueue || [])]; }
    return; }
  else if (e.op === 'blink' || e.op === 'moveTo') {
    if (e.to === 'here' && (e.bfAt == null || !s.bfs[e.bfAt])) return;
    if (e.markMoved) s.fxMark = c.iid;
    if (e.pursuit) c.pursuit = s.turn; // Relentless Pursuit: set before the move, which may conquer
    if (e.buffFirst) buff(s, c);
    const mk = e.to === 'atMark' && s.fxMark && find(s, s.fxMark);
    if (e.to === 'atMark' && !(mk && ['bf', 'base'].includes(mk.zone))) return;
    const occ = e.occ ? occBfs(s, p, f, e.weaker) : null;
    const mine = occ ? (occ.includes(e.preBf) ? [e.preBf] : occ) : e.toMine ? s.bfs.map((b, i) => i).filter(i => s.bfs[i].units[p].some(u => cd(s, u).type === 'Unit')) : e.toCtrl ? s.bfs.map((b, i) => i).filter(i => s.bfs[i].ctrl === p && !(f.zone === 'bf' && f.bf === i)) : null;
    if (e.plusMight) { c.tb = (c.tb || 0) + e.plusMight; log(s, `${N} gagne +${e.plusMight} force ce tour${src}.`); }
    if (mine && !mine.length) return;
    const loc = mk ? (mk.zone === 'bf' ? mk.bf : 'base') : mine && mine.length === 1 ? mine[0] : e.to === 'toggle' && f.zone === 'bf' ? 'base' : e.to === 'here' ? e.bfAt : e.to === 'base' ? 'base' : e.to === 'same' ? (f.zone === 'bf' ? f.bf : 'base') : e.preBf != null && s.bfs[e.preBf] ? e.preBf : s.bfs.length === 1 ? 0 : null;
    if (loc != null) { placeUnit(s, c.iid, loc, e); if (e.readyIfEmp && (legendOf(s, p) || {}).emp) { c.ex = false; log(s, `${N} est redressé${src}.`); } return; }
    s.pending = { kind: 'bf', to: p, n: 1, by: e.by, card: e.card, fx: { ...e, unit: c.iid }, opts: mine || s.bfs.map((b, i) => i) };
    log(s, `${seatName(s, p)} choisit le champ de bataille de ${N} (${e.card}).`);
    return;
  }
  else if (e.op === 'attach') { c.att = null; const g = e.src && find(s, e.src); if (g) { g.c.att = c.iid; attached(s, p, g.c, c); log(s, `${name(s, g.c)} est attaché à ${N}${src}.`); } return; }
  else if (e.op === 'copyMark') { // Shady Spectacles: the equipped unit becomes a copy of this one
    const g = e.src && find(s, e.src), u = g && g.c.att && find(s, g.c.att); if (u) { const nm = name(s, u.c); g.c.spec = true; u.c.cpy = c.cpy && cd(s, c) !== s.cd[c.cid] ? c.cpy : c.cid; log(s, `${nm} devient une copie de ${N}${src}.`); } return;
  }
  else if (e.op === 'recall' && e.anyLoc) { // Charm, "Move an enemy unit.": its base or another battlefield, the caster picks
    if (!['base', 'bf'].includes(f.zone)) return;
    const opts = [...(f.zone === 'bf' ? ['base'] : []), ...s.bfs.map((b, i) => i).filter(i => !(f.zone === 'bf' && f.bf === i) && bfName(s, i) !== 'Rockfall Path')];
    if (opts.length === 1) return placeUnit(s, c.iid, opts[0], e);
    if (!opts.length) return;
    s.pending = { kind: 'bf', to: p, n: 1, by: e.by, card: e.card, fx: { ...e, unit: c.iid }, opts };
    log(s, `${seatName(s, p)} choisit où déplacer ${N} (${e.card}).`);
    return;
  }
  else if (e.op === 'hand' || e.op === 'recall') {
    if (e.storeMight) s.fxStore = hp(s, c);
    f.arr.splice(f.i, 1);
    if (e.op === 'hand' && f.zone === 'bf' && bfName(s, f.bf) === "Ripper's Bay" && !isToken(s, c)) bfTrigger(s, f.bf, 'bounce', c.owner);
    if (e.op === 'recall') { // to base: gear stays attached, never to the hand as well (Flash)
      s.players[f.p].zones.base.push(c); log(s, `${N} est rappelé dans sa base${src}.`); if (f.zone === 'bf') leftBf(s, c, f.bf);
      if (e.isolate && f.zone === 'bf' && s.bfs[f.bf].units[f.p].filter(u => cd(s, u).type === 'Unit').length === 1) { const k = draw(s, p, 1); log(s, `Une unité ennemie est seule là-bas : ${seatName(s, p)} pioche ${k}${src}.`); } // Isolate
    } else { detach(s, c); if (!isToken(s, c)) { Object.assign(c, { ex: false, dmg: 0, buff: 0, tb: 0, st: false, emp: false }); s.players[c.owner].zones.hand.push(c); } log(s, `${N} retourne dans la main de son propriétaire${src}.`); }
    syncCtrl(s); return;
  }
  if (cd(s, c).name === 'Renekton, Brute' && !c.emp && hp(s, c) >= 10 && f.p) empower(s, f.p, c, 'force 10 ou plus');
  if (cd(s, c).type === 'Unit' && (c.dmg || 0) >= lethal(s, c)) { kill(s, f); syncCtrl(s); }
  if (e.ifKill && !['base', 'bf'].includes((find(s, iid) || {}).zone)) (s.fxQueue || (s.fxQueue = [])).unshift(...e.ifKill.map(x => ({ ...x, by: e.by, card: e.card, src: e.src })));
}
// Two units deal damage equal to their Might to each other (Challenge, Rampage, duels).
function duel(s, f, g) {
  const m1 = hp(s, f.c), m2 = hp(s, g.c);
  hurt(s, f.c, m2); hurt(s, g.c, m1);
  log(s, `⚔ ${name(s, f.c)} (${m1}) et ${name(s, g.c)} (${m2}) s’infligent des dégâts égaux à leur force.`);
  for (const c of [f.c, g.c]) if (c.dmg >= lethal(s, c)) { const k = find(s, c.iid); if (k) kill(s, k); }
  syncCtrl(s);
}
// A unit is banished and played again (blink) or moved by a spell (moveTo) to a battlefield index or 'base'.
function placeUnit(s, iid, loc, e) {
  const f = find(s, iid); if (!f) return;
  const c = f.c, o = c.owner, N = name(s, c);
  f.arr.splice(f.i, 1);
  if (e.op === 'blink') {
    detach(s, c); Object.assign(c, { dmg: 0, buff: 0, tb: 0, ta: 0, ts: 0, tt: false, st: false, emp: false }); c.ex = !R.entersReady(cd(s, c));
    const gone = id => (id === iid ? 'gone:' + iid : id);
    for (const x of s.chain || []) if (x.cb) x.cb.targets = (x.cb.targets || []).map(gone);
    for (const k of Object.keys(s.fxPre || {})) s.fxPre[k] = s.fxPre[k].map(gone);
    // banished, then played again: a battlefield where units can't be played (Rockfall Path) keeps it banished
    if (loc !== 'base' && bfName(s, loc) === 'Rockfall Path') {
      if (!isToken(s, c)) s.players[o].zones.banish.unshift(c);
      log(s, `${N} est banni et ne peut pas être rejoué sur Rockfall Path (${e.card}).`); syncCtrl(s); return;
    }
  }
  else if (e.ready && !cantReady(s, c, o)) c.ex = false;
  if (f.zone === 'bf' && e.op !== 'blink') leftBf(s, c, f.bf);
  c.movedT = s.turn;
  if (loc === 'base') s.players[o].zones.base.push(c); else s.bfs[loc].units[o].push(c);
  const where = loc === 'base' ? 'sa base' : s.bfs[loc].card ? name(s, s.bfs[loc].card) : 'un champ de bataille';
  log(s, e.op === 'blink' ? `${N} est banni puis rejoué sur ${where} (${e.card}).` : `${N} se déplace vers ${where}${e.ready ? ' et se redresse' : ''} (${e.card}).`);
  syncCtrl(s);
  if (e.dash && loc !== 'base') { const mine = s.bfs[loc].units[other(o)].filter(u => cd(s, u).type === 'Unit'); if (mine.length === 2) { for (const u of mine) u.tb = (u.tb || 0) + 1; log(s, `Vos deux unités là-bas gagnent +1 force ce tour (${e.card}).`); } }
  if (e.by && e.by !== o && e.op === 'moveTo') for (const g of s.players[e.by].zones.base.filter(g => !g.ex && cd(s, g).name === 'Blast Cone')) (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: `Épuiser Blast Cone pour étourdir ${N} ?`, fx: [{ who: 'self', kind: 'stunCtx' }], by: e.by, card: 'Blast Cone', src: g.iid, ctxIid: iid });
  if (loc !== 'base') arrive(s, loc, o);
}
// Stare Down: enemy units at battlefield i weaker than the chosen unit
const stareN = (s, i, p) => { const m = s.fxMark && find(s, s.fxMark); return m ? s.bfs[i].units[other(p)].filter(u => cd(s, u).type === 'Unit' && hp(s, u) < hp(s, m.c)).length : 0; };
// effects that choose a battlefield
function bfEffect(s, e, b, p) {
  if (e.kind === 'aoe') return aoe(s, e, b, p);
  if (e.kind === 'rallyWar') return makeTokens(s, p, { name: 'Recruit', n: 3 }, b, e.card); // Rally for War: three Recruits on an occupied enemy battlefield
  if (e.kind === 'stareDown') { // enemy units there with less Might than the chosen unit go to their base
    const m = s.fxMark && find(s, s.fxMark), lim = m ? hp(s, m.c) : 0;
    for (const u of s.bfs[b].units[other(p)].filter(u => cd(s, u).type === 'Unit' && hp(s, u) < lim)) placeUnit(s, u.iid, 'base', { op: 'moveTo', card: e.card });
    return;
  }
  if (e.kind === 'boneSkewer') { (s.fxQueue || (s.fxQueue = [])).unshift({ who: 'self', kind: 'pick', from: 'oppHand', filter: { types: ['Unit'] }, then: 'oppPlayStun', reveal: true, bfAt: b, by: e.by, card: e.card, src: e.src }); return runFx(s); }
  if (e.kind === 'bomb') return makeTokens(s, p, { ...e, name: 'Bomb' }, b, e.card);
  if (e.kind === 'target' && e.op === 'storm') return stormAt(s, e, b, p);
  if (e.kind === 'target') return placeUnit(s, e.unit, b, e);
  if (e.kind === 'foxfire') { // kill enemy units here with total Might 4 or less (the most of them)
    let left = 4; const dead = [];
    for (const c of s.bfs[b].units[other(p)].filter(x => cd(s, x).type === 'Unit').sort((x, y) => hp(s, x) - hp(s, y))) if (hp(s, c) <= left) { left -= hp(s, c); dead.push(c); }
    for (const c of dead) { const f = find(s, c.iid); if (f) kill(s, f); }
    log(s, `${e.card} détruit ${dead.length} unité${dead.length > 1 ? 's' : ''}.`); syncCtrl(s); return;
  }
  if (e.kind === 'bulletTime') { // pay X Power (as much as needed, as much as you can) to deal X to every enemy here
    const en = s.bfs[b].units[other(p)].filter(x => cd(s, x).type === 'Unit'); if (!en.length) return;
    const pl = s.players[p], can = runesOf(s, p).length + ((pl.pool || {}).p || []).length;
    const x = Math.min(can, Math.max(...en.map(c => lethal(s, c) - (c.dmg || 0))));
    if (x <= 0 || !charge(s, p, { e: 0, p: Array(x).fill(null) })) return;
    if (s.noSpellDmg === s.turn) return log(s, `Dégâts prévenus (${e.card}).`);
    for (const c of en) hurt(s, c, x + bonusDmg(s, p, c));
    log(s, `${seatName(s, p)} paie ${x} puissance : ${x} dégâts à chaque ennemi (${e.card}).`);
    for (const c of en) if (c.dmg >= lethal(s, c)) { const f = find(s, c.iid); if (f) kill(s, f); }
    syncCtrl(s); return;
  }
  if (e.kind === 'bfRecall') { // Emperor's Divide: my units at a battlefield go back to base
    const us = s.bfs[b].units[p].splice(0); s.players[p].zones.base.push(...us);
    log(s, `${us.length} unité${us.length > 1 ? 's' : ''} de ${seatName(s, p)} retourne${us.length > 1 ? 'nt' : ''} à la base (${e.card}).`); syncCtrl(s); return;
  }
  if (e.kind === 'bfBuff' && e.pull) { // Moonfall: may move up to one enemy unit to that battlefield, then the debuff there
    s.fxQueue = [{ ...e, kind: 'target', op: 'moveTo', side: 'enemy', where: 'any', to: 'here', bfAt: b, notHere: true, opt: true }, { ...e, pull: false, preBf: b }, ...(s.fxQueue || [])];
    return;
  }
  if (e.kind === 'bfBuff') {
    const bf = s.bfs[b];
    for (const c of bf.units[p]) { if (e.friendly) c.tb = (c.tb || 0) + e.friendly; if (e.shield) c.ts = (c.ts || 0) + e.shield; }
    for (const c of bf.units[other(p)]) if (e.enemy) c.tb = (c.tb || 0) + (e.floor1 ? Math.max(e.enemy, Math.min(0, 1 - hp(s, c))) : e.enemy); // Siphon Power: to a minimum of 1
    log(s, `${e.card} : ${[e.friendly && `alliés +${e.friendly} force`, e.shield && `alliés [Shield ${e.shield}]`, e.enemy && `ennemis ${e.enemy} force`].filter(Boolean).join(', ')} sur ${bf.card ? name(s, bf.card) : 'le champ de bataille'} ce tour.`);
  }
}
// Stormbringer: my unit deals its Might to every enemy at the battlefield, then moves there
function stormAt(s, e, b, p) {
  const f = find(s, e.unit); if (!f) return;
  const n = hp(s, f.c), en = s.bfs[b].units[other(p)].filter(x => cd(s, x).type === 'Unit');
  if (s.noSpellDmg !== s.turn) { for (const c of en) hurt(s, c, n + bonusDmg(s, p, c)); log(s, `${name(s, f.c)} inflige ${n} à chaque ennemi (${e.card}).`); for (const c of en) if (c.dmg >= lethal(s, c)) { const k = find(s, c.iid); if (k) kill(s, k); } }
  placeUnit(s, e.unit, b, { op: 'moveTo', card: e.card });
}
function aoe(s, e, b, p) {
  const bf = s.bfs[b];
  for (const c of bf.units[other(p)].slice()) hurt(s, c, e.n + bonusDmg(s, p, c));
  log(s, `${e.card} inflige ${e.n} à toutes les unités ennemies sur ${bf.card ? name(s, bf.card) : 'le champ de bataille'}.`);
  for (const c of bf.units[other(p)].slice()) if (c.dmg >= lethal(s, c)) kill(s, find(s, c.iid));
  syncCtrl(s);
}
// Cost reductions printed on the card ("I cost 2 less", with [Legion] / [Level N] / "for each ..." conditions).
// Conditions not listed here are left to the players. Returns {e, p, min} or null.
const stunnedEnemy = (s, p) => unitsOf(s, other(p)).some(u => u.st);
function discount(s, p, d, legion, notHand) {
  const pl = s.players[p], z = pl.zones;
  let best = null;
  const tm = /Reduce my cost by :rb_energy_(\d+): for each of the following tags among your units — ([^.]+)\./.exec(d.text || '');
  if (tm) { const have = new Set(unitsOf(s, p).flatMap(c => cd(s, c).tags || [])), n = tm[2].split(/,\s*(?:and\s+)?|\s+and\s+/).filter(t => have.has(t.trim())).length; if (n) best = { e: +tm[1] * n, p: [], min: 0 }; }
  for (const sent of (d.text || '').replace(/\([^)]*\)/g, '').split(/(?<=\.)\s*/)) {
    // Find Your Center: "If an opponent's score is within 3 points of the Victory Score, this costs :rb_energy_2: less."
    const near = /^\s*(?:\[[^\]]*\]\s*)*If an opponent's score is within (\d+) points? of the Victory Score, (?:this|I) costs? ((?::rb_(?:energy_\d+|rune_\w+):)+) less/i.exec(sent);
    if (near) {
      if (s.players[other(p)].score >= s.winScore - +near[1]) { const c = R.parseCost(near[2]), v = { e: c.e, p: c.p, min: 0 }; if (!best || v.e >= best.e) best = v; }
      continue;
    }
    const m = /^\s*(?:\[[^\]]*\]\s*)*(?:—\s*)?(?:I|This) costs? ((?::rb_(?:energy_\d+|rune_\w+):)+) less\b(.*)$/i.exec(sent);
    if (!m) continue;
    const lv = /\[Level (\d+)\]/i.exec(sent);
    if (lv && (pl.xp || 0) < +lv[1]) continue;
    if (/\[Legion\]/i.test(sent) && !legion) continue;
    const rest = m[2].replace(/,?\s*to a minimum of :rb_energy_\d+:|\s*instead/gi, '').replace(/[.\s]+$/, '');
    let k = 1, t;
    if (/for each card you've played this turn/i.test(rest)) k = (s.played && s.played[p]) || 0;
    else if (/for each card in your trash/i.test(rest)) k = z.trash.length;
    else if (/for each gear you control/i.test(rest)) k = z.base.filter(c => cd(s, c).type === 'Gear').length;
    else if (/for each exhausted unit you control/i.test(rest)) k = unitsOf(s, p).filter(c => c.ex).length;
    else if (/for each of your .*Mighty/i.test(rest)) k = unitsOf(s, p).filter(c => hp(s, c) >= 5).length;
    else if (/for each battlefield you've conquered this turn/i.test(rest)) k = scoredOf(s, p).length;
    else if ((t = /^if you control an? ([A-Z][\w']+)$/i.exec(rest.trim()))) k = unitsOf(s, p).some(c => (s.cd[c.cid] && (s.cd[c.cid].tags || []).includes(t[1])) || name(s, c) === t[1]) ? 1 : 0;
    else if (rest.trim()) continue; // other conditions: up to the players
    const c = R.parseCost(m[1]), mn = /to a minimum of :rb_energy_(\d+):/i.exec(m[2]);
    const v = { e: c.e * k, p: Array.from({ length: k }, () => c.p).flat(), min: mn ? +mn[1] : 0 };
    if (!best || v.e >= best.e) best = v; // a higher [Level] "instead" replaces the lower one
  }
  const more = v => { best = best ? { e: best.e + v.e, p: best.p.concat(v.p || []), min: Math.max(best.min, v.min || 0) } : { e: v.e, p: v.p || [], min: v.min || 0 }; };
  if (notHand && /I cost :rb_energy_2: less to play from anywhere other than your hand/.test(d.text || '')) more({ e: 2 }); // Void Drone, Drag Under
  if (d.name === 'Needlessly Large Yordle') { const h = (s.holdPts || {})[p]; const n = h && h.turn === s.turn ? h.n : 0; if (n) more({ e: 2 * n, p: Array(n).fill(['Calm']) }); }
  if (d.name === 'Monch' && stunnedEnemy(s, p)) more({ e: 2 });
  if (d.name === 'Shadowblade Lurker') { const k = z.trash.filter(x => cd(s, x).name === d.name).length; if (k) more({ e: 2 * k }); }
  if (d.name === 'Keeper of Law' && s.bfs.some(b => b.ctrl === p && b.units.p1.length + b.units.p2.length === 2)) more({ e: 2, p: [['Order']] });
  if (d.name === 'Shock Blast' && mineOnBoard(s, p).some(x => x.emp)) more({ e: 2 }); // "If an opponent controls a stunned unit, I cost 2 less"
  if (d.name === 'Sky Splitter') more({ e: Math.max(0, ...unitsOf(s, p).map(u => hp(s, u))) }); // reduced by the highest Might among my units
  if (d.name === 'Spoils of War' && (s.diedT || {})[other(p)] === s.turn) more({ e: 2 }); // an enemy unit has died this turn
  if ((d.tags || []).includes('Dragon')) { const k = unitsOf(s, p).filter(u => cd(s, u).name === 'Herald of Scales').length; if (k) more({ e: 2 * k, min: 1 }); }
  return best && (best.e || best.p.length) ? best : null;
}
// Hunters' Circle: "For each player, the first unit or gear they play here on their turn costs 1 less."
// Returns the battlefield index while that discount is still unused, else null.
function huntAt(s, p, d, k, a, toBf) {
  const i = d.type === 'Unit' ? toBf : d.type === 'Gear' && k.deploy ? (a.to && a.to.bf != null ? a.to.bf : a.bf) : null;
  if (i == null || !s.bfs[i] || p !== s.active || bfName(s, i) !== "Hunters' Circle") return null;
  return (s.bfs[i].hunt || {})[p] === s.turn ? null : i;
}
// Manual mode: the pool (a Gold, ...) pays what it can of the cost, the player pays the rest by hand.
function poolPay(s, p, cost) {
  const pool = s.players[p].pool;
  if (!pool || !cost) return;
  const ue = Math.min(pool.e || 0, cost.e || 0), used = [];
  pool.e -= ue;
  for (const st of (cost.p || []).slice().sort((a, b) => (a ? a.length : 9) - (b ? b.length : 9))) {
    const i = pool.p.findIndex((d, k) => !used.includes(k) && (!st || d === 'any' || st.includes(d)));
    if (i >= 0) used.push(i);
  }
  pool.p = pool.p.filter((x, k) => !used.includes(k));
  if (ue || used.length) log(s, `${seatName(s, p)} paie avec sa réserve : ${[ue && `${ue} énergie`, used.length && `${used.length} puissance`].filter(Boolean).join(' + ')}.`);
}
// Auto: pay the whole cost (false when impossible). Manual: the pool pays what it can, the rest is paid by hand.
function charge(s, p, cost) { if (auto(s, p)) return pay(s, p, cost); poolPay(s, p, cost); return true; }
// Pay a cost {e, p:[domains|null]} from the pool then runes. Returns true if paid.
function pay(s, p, cost) {
  const pl = s.players[p], pool = pl.pool || (pl.pool = newPool());
  const plan = R.planCost(runesOf(s, p), pool, cost);
  if (!plan) return false;
  const rz = pl.zones;
  for (const r of rz.runes) if (plan.ex.includes(r.iid)) r.ex = true;
  for (const id of plan.rc) { const i = rz.runes.findIndex(r => r.iid === id); const [r] = rz.runes.splice(i, 1); r.ex = false; rz.runeDeck.push(r); }
  pool.e -= plan.usedE;
  pool.p = pool.p.filter((_, i) => !plan.usedP.includes(i));
  if (plan.rc.length) legendTrigger(s, p, 'recycleRune');
  { const k = plan.rc.length + plan.usedP.length, x = (s.spentP || (s.spentP = {}))[p]; if (k) s.spentP[p] = { turn: s.turn, n: (x && x.turn === s.turn ? x.n : 0) + k }; }
  return { e: plan.ex.length + plan.usedE, p: plan.rc.length + plan.usedP.length };
}
const costText = c => `${c.e} énergie${c.p.length ? ` + ${c.p.length} puissance ${[...new Set(c.p.map(x => (x ? x.join('/') : 'au choix')))].join(', ')}` : ''}`;
// Burn N: top cards of the Main Deck to the trash (Burn Out if empty)
function burn(s, p, n) {
  const z = s.players[p].zones;
  let k = 0;
  for (; k < n; k++) { if (!z.main.length) burnOut(s, p); if (!z.main.length) break; toTrash(s, z.main.shift()); }
  return k;
}
// Burn Out (431): shuffle the trash into the Main Deck, the opponent gains 1 point
function burnOut(s, p) {
  const z = s.players[p].zones, o = other(p);
  for (const c of z.trash.splice(0)) z.main.push(c);
  shuffle(z.main);
  s.players[o].score++; ptsScored(s, o);
  log(s, `🔥 Burn Out : le deck de ${seatName(s, p)} est vide. Sa défausse est mélangée dans son deck et ${seatName(s, o)} gagne 1 point (${s.players[o].score}).`);
  winCheck(s, o);
}

function runesOf(s, p) { return s.players[p].zones.runes.map(r => ({ iid: r.iid, ex: r.ex, dom: (cd(s, r).domain || [])[0] })); }

// locate a card instance anywhere
function find(s, iid) {
  for (const p of SEATS) for (const z of ZONES) {
    const arr = s.players[p].zones[z], i = arr.findIndex(c => c.iid === iid);
    if (i >= 0) return { arr, i, c: arr[i], p, zone: z };
  }
  for (let b = 0; b < s.bfs.length; b++) {
    const bf = s.bfs[b];
    if (bf.card && bf.card.iid === iid) return { c: bf.card, bf: b, isBf: true };
    for (const p of SEATS) {
      const arr = bf.units[p], i = arr.findIndex(c => c.iid === iid);
      if (i >= 0) return { arr, i, c: arr[i], bf: b, p, zone: 'bf' };
    }
    if (bf.gear) for (const p of SEATS) { const arr = bf.gear[p], i = arr.findIndex(c => c.iid === iid); if (i >= 0) return { arr, i, c: arr[i], bf: b, p, zone: 'bfgear' }; }
    const hd = bf.hidden || [], i = hd.findIndex(c => c.iid === iid);
    if (i >= 0) return { arr: hd, i, c: hd[i], bf: b, p: hd[i].owner, zone: 'hidden' };
  }
  const k = (s.chain || []).findIndex(c => c.iid === iid);
  if (k >= 0) return { arr: s.chain, i: k, c: s.chain[k], p: s.chain[k].cb ? s.chain[k].cb.by : s.chain[k].owner, zone: 'chain' };
  return null;
}

function target(s, to) {
  if (to.bf != null) { const bf = s.bfs[to.bf]; return bf && bf.units[to.side]; }
  const pl = s.players[to.p];
  return pl && pl.zones[to.zone];
}

function name(s, c) { return cd(s, c).name || 'carte'; }
function seatName(s, p) { return (s.seats[p] && s.seats[p].name) || (p === 'p1' ? 'Joueur 1' : 'Joueur 2'); }
function log(s, msg) { s.log.push({ t: Date.now(), msg }); if (s.log.length > 200) s.log.shift(); }

const ZLABEL = { hand: 'main', main: 'deck', runeDeck: 'deck de runes', runes: 'réserve de runes', base: 'base', legend: 'zone légende', champion: 'zone champion', trash: 'défausse', banish: 'zone de bannissement' };

// Otterpus: a player's points from conquering or holding during their first or second turn become a draw
const otterpus = (s, p) => (s.players[p].tn || 0) <= 2 && SEATS.some(q => unitsOf(s, q).some(u => cd(s, u).name === 'Otterpus'));
// p scored: Sumpworks Map of the opponent draws 1
function ptsScored(s, p) {
  const o = other(p);
  for (const g of s.players[o].zones.base.filter(g => cd(s, g).name === 'Sumpworks Map')) { const k = draw(s, o, 1); log(s, `${seatName(s, o)} pioche ${k} (Sumpworks Map).`); }
}
function draw(s, p, n) {
  const z = s.players[p].zones;
  let k = 0;
  let got = 0;
  for (; k < n && !s.winner; k++) {
    if (!z.main.length) burnOut(s, p); // empty deck: Burn Out, then draw anyway
    if (!z.main.length) continue;
    const c = z.main.shift(); c.fd = false; c.ex = false; z.hand.push(c); got++;
  }
  const zpi = got && z.hand.length - got >= 9 && z.base.find(g => cd(s, g).name === 'Zero Point Inflection');
  if (zpi) { // "discard your hand, kill this, and choose an opponent. They score 1 point."
    const all = z.hand.splice(0); for (const x of all) toTrash(s, x); discarded(s, p, all);
    const f = find(s, zpi.iid); if (f) kill(s, f); addScore(s, other(p), 1);
    log(s, `Zero Point Inflection : ${seatName(s, p)} défausse sa main et ${seatName(s, other(p))} marque 1 point.`); winCheck(s, other(p));
  }
  // Frigid Jewel: "When you draw your second card each turn, give a friendly unit +2 Might this turn"
  const dn = s.drawnT && s.drawnT.turn === s.turn ? s.drawnT : (s.drawnT = { turn: s.turn, p1: 0, p2: 0 }), before = dn[p]; dn[p] += got;
  if (before < 2 && dn[p] >= 2 && s.stage === 'main') {
    const Q = s.fxQueue || (s.fxQueue = []), n0 = Q.length;
    for (const g of z.base.filter(g => cd(s, g).name === 'Frigid Jewel')) Q.push({ who: 'self', kind: 'target', op: 'might', n: 2, side: 'friendly', by: p, card: 'Frigid Jewel', src: g.iid });
    if (Q.length > n0 && !s.fxRun && !s.pending) runFx(s);
  }
  return got;
}
// the last k runes (k = 0: none; slice(-0) would be all of them)
const z0 = k => (k ? -k : Infinity);
function channel(s, p, n) {
  const z = s.players[p].zones;
  let k = 0;
  for (; k < n && z.runeDeck.length; k++) { const c = z.runeDeck.shift(); c.ex = false; c.fd = false; z.runes.push(c); }
  if (k && z.runeDeck.length && unitsOf(s, p).some(u => cd(s, u).name === 'Seraphic Wyvern')) { const c = z.runeDeck.shift(); c.ex = true; c.fd = false; z.runes.splice(z.runes.length - k, 0, c); log(s, `${seatName(s, p)} canalise 1 rune épuisée de plus (Seraphic Wyvern).`); } // the extra rune is not counted: callers exhaust "the last k"
  return k;
}
// "I can't be readied" (Maduli); by an effect of p: Mageseeker Warden protects against enemy units and gear readied by spells and abilities
const cantReady = (s, c, p) => cd(s, c).name === 'Maduli the Gatekeeper' || (cd(s, c).type !== 'Legend' && s.bfs.some(b => b.units[other(p)].some(u => cd(s, u).name === 'Mageseeker Warden')));
const raider = s => SEATS.some(q => onBoardNamed(s, q, 'Firebrand Raider')); // units enter ready and don't ready during the Awaken Phase
function readyAll(s, p) {
  const all = [...Object.values(s.players[p].zones).flat(), ...s.bfs.flatMap(b => b.units[p])];
  const fr = raider(s);
  for (const c of all) if (cd(s, c).name !== 'Maduli the Gatekeeper' && !(fr && cd(s, c).type === 'Unit')) c.ex = false;
}

function setup(s, a) {
  const byId = {};
  for (const c of [...a.cards, ...R.SYNTH_TOKENS]) byId[c.id] = c;
  s.cd = {};
  s.bfOpts = {}; s.bfUsed = {};
  s.winner = null;
  s.players = { p1: newPlayer(), p2: newPlayer() };
  s.bfs = [];
  const decks = { p1: a.decks.p1, p2: a.decks.p2 || a.decks.p1 };
  // An Offer You Can't Refuse, Improvised Projectile: [Action] spells typed as gear in the card data
  const keep = c0 => { const c = R.fixCard(c0); return keep0(c); };
  const keep0 = c => ({ name: c.name, type: /^\s*\[Deploy\]/.test(c.text || '') && c.might == null && c.type === 'Unit' ? 'Gear' : c.type === 'Spell' && c.might != null ? 'Unit' : c.type === 'Spell' && /^\s*:rb_energy_\d+:,\s*:rb_exhaust:/.test(c.text || '') ? 'Gear' : c.type === 'Gear' && /^\s*\[Action\] \(Play on your turn/.test(c.text || '') ? 'Spell' : c.type, supertype: c.supertype, energy: c.energy, power: c.power, might: c.might, domain: c.domain, text: c.text, tags: c.tags || [] });
  for (const c of Object.values(byId)) if (c.supertype === 'Token' && !c.alt) s.cd[c.id] = keep(c);
  for (const p of SEATS) {
    const d = decks[p];
    if (!d) return `Aucun deck pour ${seatName(s, p)}`;
    const pl = s.players[p];
    pl.deckName = d.name;
    const add = (list, zone) => {
      for (const { id, n } of list || []) {
        if (!byId[id]) continue;
        s.cd[id] = keep(byId[id]);
        for (let i = 0; i < n; i++) pl.zones[zone].push(mk(s, id, p));
      }
    };
    add(d.cards.legend, 'legend');
    add(d.cards.champion, 'champion');
    pl.champCid = ((d.cards.champion || [])[0] || {}).id;
    add(d.cards.main, 'main');
    add(d.cards.runes, 'runeDeck');
    shuffle(pl.zones.main);
    shuffle(pl.zones.runeDeck);
    // battlefield: one random among the deck's battlefields
    // each player will pick one of their deck's battlefields
    const opts = [...new Set((d.cards.battlefields || []).filter(x => byId[x.id]).map(x => x.id))];
    // BO3: one battlefield per match, those picked in earlier games are out (all of them out: no limit)
    const used = ((a.usedBf || {})[p]) || [], left = opts.filter(id => !used.includes(id));
    s.bfOpts[p] = left.length ? left : opts;
    s.bfUsed[p] = left.length ? opts.filter(id => used.includes(id)) : []; // shown greyed on the pick screen
    for (const id of opts) s.cd[id] = keep(byId[id]);
  }
  // pre-game: battlefield pick -> parity call + die roll -> simultaneous mulligan
  s.stage = 'bf';
  s.bfPick = { p1: null, p2: null };
  // vs AI the human always calls and rolls; between humans the caller is random
  s.dice = { caller: SEATS.includes(a.caller) ? a.caller : Math.random() < 0.5 ? 'p1' : 'p2', call: null, roll: null, winner: null };
  // BO3, games 2 and 3: no die, the loser of the previous game chooses who starts
  if (SEATS.includes(a.chooser)) s.dice.chooser = a.chooser;
  s.first = null; s.active = null;
  s.turn = 0;
  s.history = [];
  s.log = [];
  s.phase = 'playing';
  log(s, 'Choix des champs de bataille : chaque joueur en choisit un parmi les 3 de son deck.');
  for (const p of SEATS) if (s.bfOpts[p].length <= 1 && !(s.bfUsed[p] || []).length) s.bfPick[p] = s.bfOpts[p][0] || 'none'; // with greyed ones, the screen still shows
  afterBfPick(s);
  return null;
}

function toMulligan(s) {
  for (const p of SEATS) draw(s, p, 4);
  s.stage = 'mulligan';
  log(s, 'Mulligan : chaque joueur peut renvoyer jusqu’à 2 cartes de sa main de départ.');
}
function afterBfPick(s) {
  if (!s.bfPick.p1 || !s.bfPick.p2) return;
  s.bfs = SEATS.map(p => ({ card: s.bfPick[p] === 'none' ? null : mk(s, s.bfPick[p], p), units: { p1: [], p2: [] }, ctrl: null, hidden: [] }));
  for (const p of SEATS) if (s.bfs[SEATS.indexOf(p)].card) log(s, `${seatName(s, p)} choisit ${name(s, s.bfs[SEATS.indexOf(p)].card)}.`);
  if (s.bfs.some((b, i) => bfName(s, i) === "Aspirant's Climb")) { s.winScore++; log(s, `Aspirant's Climb : il faut ${s.winScore} points pour gagner.`); }
  s.stage = 'dice';
  log(s, s.dice.chooser ? `Qui commence ? ${seatName(s, s.dice.chooser)} a perdu la manche précédente et choisit.` : `Qui commence ? ${seatName(s, s.dice.caller)} choisit pair ou impair.`);
}

// Start of turn, automatic: Awaken (ready units, gear, runes) -> Beginning (Temporary dies, then hold scores)
// -> Channel 2 runes (3 on the second player's first turn) -> Draw 1.
function startTurn(s, p) {
  const W = seatName(s, p);
  s.scored = { p1: [], p2: [] }; // each battlefield scores once per player per turn
  s.played = { p1: 0, p2: 0 };   // cards played this turn ([Legion])
  s.sdDone = [];
  s.players[p].tn = (s.players[p].tn || 0) + 1; // Ol' Poro, Otterpus
  s.inBegin = s.turn; // LeBlanc, Fragmented / Shadow Watcher: "during your Beginning Phase"
  s.bfs.forEach((b, i) => {
    bfTrigger(s, i, 'beginAll', p);
    if (b.units[p].length) bfTrigger(s, i, 'begin', p);
    if (!s.players[p].begun) bfTrigger(s, i, 'firstBegin', p);
  });
  s.players[p].begun = true;
  legendTrigger(s, p, 'begin');
  unitsEv(s, p, 'begin');
  if (!auto(s, p)) { // manual mode: the player readies, scores holds, channels and draws by hand
    const second = s.turn <= 2 && p !== s.first && !s.players[p].channeledBonus;
    if (second) s.players[p].channeledBonus = true;
    const held = s.bfs.filter(b => b.ctrl === p).length;
    (s.holdPts || (s.holdPts = {}))[p] = { turn: s.turn, n: held };
    log(s, `— Tour ${s.turn} · ${W} : à vous de redresser, ${held ? `marquer ${held} point${held > 1 ? 's' : ''} (tenir), ` : ''}canaliser ${second ? 3 : 2} runes et piocher 1 carte.`);
    s.started = s.turn;
    s.bfs.forEach((b, i) => { if (b.ctrl === p) holdAt(s, i, p); });
    s.inBegin = 0; legendTrigger(s, p, 'mainStart'); constellation(s, p);
    return;
  }
  readyAll(s, p);
  for (const c of [...s.players[p].zones.base, ...s.bfs.flatMap(b => b.units[p])]) {
    if ((R.kw(cd(s, c).text).temporary || c.tmpT) && !(bfOf(s, c) >= 0 && s.bfs[bfOf(s, c)].units[p].some(u => cd(s, u).name === 'LeBlanc, Everywhere at Once'))) { if (!auto(s, p)) { log(s, `↳ ${name(s, c)} est Temporary : à détruire à la main.`); continue; } const f = find(s, c.iid); if (f) kill(s, f); }
  }
  syncCtrl(s);
  let held = 0;
  s.bfs.forEach((b, i) => { if (b.ctrl === p && !monument(s, i, p) && otterpus(s, p)) { const k = draw(s, p, 1); log(s, `Otterpus : ${W} pioche ${k} au lieu de marquer en tenant.`); return; } if (b.ctrl === p && !monument(s, i, p)) { held++; scoredOf(s, p).push(i); if (auto(s, p)) huntXp(s, i, p, 'tenir'); } });
  if (held) held = addScore(s, p, held);
  (s.holdPts || (s.holdPts = {}))[p] = { turn: s.turn, n: held };
  const second = s.turn <= 2 && p !== s.first;
  const chim = s.bfs.some(b => SEATS.some(q => b.units[q].some(u => cd(s, u).name === 'Sandstone Chimera'))); // players only channel 1
  const ch = channel(s, p, chim ? 1 : second && !s.players[p].channeledBonus ? 3 : 2);
  if (second) s.players[p].channeledBonus = true;
  const d = auto(s, p) && s.riches !== p ? draw(s, p, 1) : 0; // a human draws by hand (click the deck)
  log(s, `— Tour ${s.turn} · ${W} : réveil, ${held ? `+${held} point${held > 1 ? 's' : ''} (tenir), ` : ''}canalise ${ch}, ${auto(s, p) ? `pioche ${d}` : "à vous de piocher (cliquez sur votre deck)"}.`);
  s.started = s.turn;
  s.bfs.forEach((b, i) => { if (b.ctrl === p) holdAt(s, i, p); });
  winCheck(s, p);
  s.inBegin = 0; legendTrigger(s, p, 'mainStart'); constellation(s, p);
}

// Bottled Constellation: "At the start of your Main Phase, you may kill 3 other friendly units and/or gear to score 1 point."
function constellation(s, p) {
  for (const g of s.players[p].zones.base.filter(g => cd(s, g).name === 'Bottled Constellation')) {
    const others = [...unitsOf(s, p), ...s.players[p].zones.base.filter(x => cd(s, x).type === 'Gear' && x !== g)];
    if (others.length < 3) continue;
    const cheap = others.filter(x => isToken(s, x) || (cd(s, x).energy || 0) <= 2).length >= 3, near = s.players[p].score >= s.winScore - 2;
    (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: 'Détruire 3 autres unités et/ou équipements alliés (les moins chers) pour marquer 1 point ?', fx: [{ who: 'self', kind: 'constellation' }], ai: cheap || near, by: p, card: 'Bottled Constellation', src: g.iid });
  }
  if (s.fxQueue && s.fxQueue.length && !s.fxRun && !s.pending) runFx(s);
}
// Radiance "when you play a card" effects
function radiancePlay(s, p, c, d) {
  const Q = s.fxQueue || (s.fxQueue = []), n0 = Q.length, z = s.players[p].zones;
  if ((d.energy || 0) >= 7) {
    for (const u of unitsOf(s, p).filter(u => u !== c && u.ex && cd(s, u).name === 'Sanctum Conservator')) { u.ex = false; log(s, 'Sanctum Conservator se redresse.'); }
    for (const x of z.trash.filter(x => x !== c && cd(s, x).name === 'Forbidden Technique')) Q.push({ who: 'self', kind: 'may', text: 'Payer 1 énergie et 2 puissance Fury pour jouer Forbidden Technique depuis votre défausse ?', pay: { e: 1, p: [['Fury'], ['Fury']] }, fx: [{ who: 'self', kind: 'playMe' }], by: p, card: 'Forbidden Technique', src: x.iid });
    for (const x of z.trash.filter(x => x !== c && cd(s, x).name === 'Meticulous Restorationist')) Q.push({ who: 'self', kind: 'may', text: 'Payer 1 puissance Order pour jouer Meticulous Restorationist depuis votre défausse ?', pay: { e: 0, p: [['Order']] }, fx: [{ who: 'self', kind: 'playMe' }], by: p, card: 'Meticulous Restorationist', src: x.iid });
  }
  if (d.type === 'Unit' && SEATS.every(q => unitsOf(s, q).every(u => u === c || hp(s, u) < hp(s, c))))
    for (const g of z.base.filter(g => !g.ex && cd(s, g).name === 'Titanic Shrine')) Q.push({ who: 'self', kind: 'may', exMe: true, text: 'Épuiser Titanic Shrine pour piocher 1 ?', fx: [{ who: 'self', kind: 'draw', n: 1 }], by: p, card: 'Titanic Shrine', src: g.iid });
  for (const u of unitsOf(s, p).filter(u => u !== c && cd(s, u).name === 'Piltovan Guidebot')) {
    const n = d.energy || 0, base = cd(s, u).might || 0;
    if (n !== base) Q.push({ who: 'self', kind: 'may', text: `La force de base de Piltovan Guidebot devient ${n} ce tour ?`, fx: [{ who: 'self', kind: 'target', op: 'setMight', n: n + (hp(s, u) - base), side: 'friendly', self: true }], ai: n > base, by: p, card: 'Piltovan Guidebot', src: u.iid });
  }
  for (const g of z.base.filter(g => g !== c && cd(s, g).name === 'Zero Point Inflection')) { const k = draw(s, p, 2); log(s, `${seatName(s, p)} pioche ${k} (Zero Point Inflection).`); }
  if (Q.length > n0 && !s.fxRun && !s.pending) runFx(s);
}
// Hwei, Brooding Painter: Spell, draw 1; Gear, ready up to 2 runes; Unit, +3 Might this turn
function hwei(s, p, c, e) {
  const t = c && cd(s, c).type;
  if (t === 'Spell') { const k = draw(s, p, 1); log(s, `${seatName(s, p)} pioche ${k} (${e.card}).`); }
  else if (t === 'Gear') { let k = 0; for (const r of s.players[p].zones.runes) if (r.ex && k < 2) { r.ex = false; k++; } log(s, `${seatName(s, p)} redresse ${k} rune${k > 1 ? 's' : ''} (${e.card}).`); }
  else if (t === 'Unit') { const me = e.src && find(s, e.src); if (me) { me.c.tb = (me.c.tb || 0) + 3; log(s, `${name(s, me.c)} gagne +3 force ce tour (${e.card}).`); } }
}
// p holds battlefield i: its hold effects (twice with Blue Sentinel there); Ashe, Focused gives back what she banished
function holdAt(s, i, p) {
  const k = s.bfs[i].units[p].some(u => cd(s, u).name === 'Blue Sentinel') ? 2 : 1;
  for (let j = 0; j < k; j++) { for (const c of s.bfs[i].units[p].slice()) trigger(s, c, 'hold', p, i); bfTrigger(s, i, 'hold', p); legendTrigger(s, p, 'hold', { bf: i }); deployHold(s, i, p); }
  const z = s.players[p].zones, back = z.banish.filter(c => c.ashe);
  for (const c of back) { z.banish.splice(z.banish.indexOf(c), 1); delete c.ashe; z.hand.push(c); log(s, `${name(s, c)} retourne dans la main de ${seatName(s, p)} (Ashe, Focused).`); }
}
// pre-game actions (no undo)
function pregame(s, a, who) {
  const W = seatName(s, who);
  switch (a.type) {
    case 'chooseBf':
      if (s.stage !== 'bf' || !who) return 'Pas maintenant';
      if (s.bfPick[who]) return 'Déjà choisi';
      if (!s.bfOpts[who].includes(a.cid)) return 'Champ de bataille inconnu';
      s.bfPick[who] = a.cid;
      log(s, `${W} a choisi son champ de bataille.`);
      afterBfPick(s);
      return null;
    case 'callParity':
      if (s.stage !== 'dice' || s.dice.chooser || who !== s.dice.caller || s.dice.call) return 'Pas maintenant';
      if (!['pair', 'impair'].includes(a.parity)) return 'pair ou impair';
      s.dice.call = a.parity;
      log(s, `${W} choisit ${a.parity} ; ${seatName(s, other(who))} a donc ${a.parity === 'pair' ? 'impair' : 'pair'}.`);
      return pregame(s, { type: 'rollDice' }, who); // the die is rolled right away
    case 'rollDice': {
      if (s.stage !== 'dice' || who !== s.dice.caller || !s.dice.call || s.dice.roll) return 'Pas maintenant';
      const n = 1 + Math.floor(Math.random() * 6), even = n % 2 === 0;
      s.dice.roll = n;
      s.dice.winner = (s.dice.call === 'pair') === even ? who : other(who);
      s.first = s.active = s.dice.winner;
      log(s, `🎲 ${W} lance le dé : ${n} (${even ? 'pair' : 'impair'}). ${seatName(s, s.first)} commence !`);
      toMulligan(s);
      return null;
    }
    case 'chooseFirst': { // BO3: the loser of the previous game starts or lets the other start
      if (s.stage !== 'dice' || who !== s.dice.chooser || s.first) return 'Pas maintenant';
      s.first = s.active = s.dice.winner = a.first ? who : other(who);
      log(s, `${W} choisit ${a.first ? 'de commencer' : `de laisser commencer ${seatName(s, other(who))}`}. ${seatName(s, s.first)} commence !`);
      toMulligan(s);
      return null;
    }
    case 'mulligan': {
      if (s.stage !== 'mulligan' || !who) return 'Pas maintenant';
      const pl = s.players[who];
      if (pl.mullDone) return 'Déjà fait';
      const ids = [...new Set(a.iids || [])];
      if (ids.length > 2) return 'Mulligan limité à 2 cartes';
      const z = pl.zones;
      if (pl.mullNew) return 'Mulligan déjà fait';
      const out = ids.map(id => z.hand.find(c => c.iid === id));
      if (out.some(c => !c)) return 'Carte introuvable';
      // set aside, draw the same number, then put the set-aside cards at the bottom
      z.hand = z.hand.filter(c => !ids.includes(c.iid));
      const before = new Set(z.hand.map(c => c.iid));
      draw(s, who, out.length);
      z.main.push(...out);
      log(s, out.length ? `${W} renvoie ${out.length} carte${out.length > 1 ? 's' : ''} et repioche.` : `${W} garde sa main.`);
      if (out.length && !auto(s, who)) { pl.mullNew = z.hand.filter(c => !before.has(c.iid)).map(c => c.iid); return null; } // shown before the game starts
      pl.mullDone = true;
      return mullEnd(s);
    }
    case 'mullConfirm': { // a human has seen the replacement cards: ready to play
      const pl = who && s.players[who];
      if (s.stage !== 'mulligan' || !pl || !pl.mullNew) return 'Pas maintenant';
      delete pl.mullNew; pl.mullDone = true;
      return mullEnd(s);
    }
  }
  return 'La partie n’a pas encore commencé';
}
// both players done with their mulligan: turn 1 starts
function mullEnd(s) {
  if (s.players.p1.mullDone && s.players.p2.mullDone) {
    s.stage = 'main'; s.turn = 1; s.history = [];
    log(s, `Tour 1 : ${seatName(s, s.active)}. Bonne partie !`);
    startTurn(s, s.active);
  }
  return null;
}

function snapshot(s, by) {
  if (s.nohist) return; // a simulated copy: nobody will undo there
  const { history, ...rest } = s;
  s.history.push(JSON.stringify({ ...rest, _by: by })); // _by: who acted right after this snapshot
  if (s.history.length > HISTORY_MAX) s.history.shift();
}

// returns error string or null
function apply(s, a) {
  const P = a.seat === 'p1' || a.seat === 'p2' ? a.seat : null;
  const who = a.p || P;

  // seats are filled by the server (rooms); 'start' carries decks + card data
  if (a.type === 'start') {
    if (!s.seats.p1 || !s.seats.p2) return 'Il faut deux joueurs.';
    const e = setup(s, a);
    s.rev++;
    return e;
  }
  if (a.type === 'quit') {
    s.phase = 'ended';
    log(s, `${seatName(s, who)} a quitté la partie.`);
    s.rev++;
    return null;
  }
  if (s.phase !== 'playing') return 'pas de partie en cours';
  if (a.type === 'chat') return act(s, a, who) || (s.rev++, null);
  if (a.type === 'setAuto') {
    if (!who) return 'siège inconnu';
    (s.auto || (s.auto = {}))[who] = !!a.on;
    log(s, `${seatName(s, who)} passe en mode ${a.on ? 'automatique' : 'manuel'}.`);
    s.rev++;
    return null;
  }
  if (s.stage !== 'main') { const e = pregame(s, a, who); if (!e) s.rev++; return e; }

  if (a.type === 'undo') {
    // a.mine: go back to before this player's own last action (undoing the opponent's moves made since)
    let prev = null;
    if (a.mine) {
      const i = s.history.map(x => JSON.parse(x)._by).lastIndexOf(who);
      if (i < 0) return 'Rien à annuler';
      prev = s.history[i]; s.history.length = i;
    } else prev = s.history.pop();
    if (!prev) return 'Rien à annuler';
    const h = s.history, st = JSON.parse(prev);
    delete st._by;
    for (const k of Object.keys(s)) if (!(k in st)) delete s[k]; // e.g. a showdown opened after the snapshot
    Object.assign(s, st, { history: h });
    log(s, `${seatName(s, who)} annule la dernière action.`);
    s.rev++;
    return null;
  }

  if (s.pending && !['resolve', 'quit'].includes(a.type)) {
    const q = s.pending;
    return `En attente : ${seatName(s, q.to)} doit ${q.kind === 'discard' ? `défausser ${q.n} carte${q.n > 1 ? 's' : ''}` : q.kind === 'sacrifice' ? 'détruire une unité' : 'faire un choix'} (${q.card}).`;
  }
  snapshot(s, who);
  const err = act(s, a, who);
  if (err) { if (!s.nohist) s.history.pop(); }
  else { deathWatch(s); staleWatch(s); mightyWatch(s); exWatch(s); attWatch(s); revealWatch(s); s.rev++; }
  return err;
}

// Play a card: from hand / champion zone / hiding (the 'play' action), or by an effect (opt.fx: from the deck or the
// trash, any timing; opt.free: no Energy cost, opt.powerOnly: still pay its Power). Returns an error text or null.
function playCard(s, who, a, opt = {}) {
  const f = find(s, a.iid), d = f && cd(s, f.c), p = f && f.zone === 'hidden' ? f.c.owner : who;
  return withPool(s, p, (d && POOL_FOR[d.type]) || [], () => playCard1(s, who, a, opt));
}
function playCard1(s, who, a, opt) {
  const f = find(s, a.iid);
  const flow = a.flow && f && f.zone === 'trash';
  if (!f || !(['hand', 'champion', 'hidden'].includes(f.zone) || flow || (opt.fx && ['main', 'trash', 'hand', 'banish'].includes(f.zone)) || (f.zone === 'trash' && f.c.dfb) || (f.zone === 'banish' && f.c.anvil === who) || (f.zone === 'trash' && s.riches === who))) return 'carte introuvable';
  const d = cd(s, f.c), p = f.zone === 'hidden' ? f.c.owner : opt.fx ? who : f.p, c = f.c;
  if (d.type === 'Rune' || d.type === 'Battlefield' || d.type === 'Legend') return 'Cette carte ne se joue pas ainsi';
  if (!opt.fx && s.muzzle && s.muzzle.turn === s.turn && s.muzzle.p === who) return 'Brynhir Thundersong : vous ne pouvez plus jouer de cartes ce tour.';
  if (d.type === 'Spell' && s.silence && s.silence.turn === s.turn && s.silence.p === who) return 'Lilting Lullaby : vous ne pouvez plus jouer de sorts ce tour.';
  const dfb = f.zone === 'trash' && f.c.dfb && !opt.fx; // Death from Below: from the trash for 1 Power
  const anyBf = s.anyBf && s.anyBf.p === who && s.anyBf.turn === s.turn && d.type === 'Unit'; // Last Caress
  if (p !== who) return 'Ce n’est pas votre carte';
  let k = R.kw(d.text); const fromHidden = f.zone === 'hidden', ai = auto(s, p);
  // Jax, Unmatched: "Each Equipment in your hand has [Quick-Draw]" (a Reaction, attached as it's played)
  if (d.type === 'Gear' && f.zone === 'hand' && /\[Equip\]/.test(d.text || '') && onBoardNamed(s, p, 'Jax, Unmatched')) k = { ...k, quickDraw: true, reaction: true };
  if (kaisaReact(s, p, d)) k = { ...k, reaction: true };
  // Perched Grimwyrm: "Play me only to a battlefield you conquered this turn."
  if (d.name === "Ol' Poro" && (s.players[p].tn || 0) <= 3) return "Ol' Poro ne peut pas être joué pendant vos trois premiers tours.";
  if (d.type === 'Spell' && s.bfs.some(b => b.units[other(p)].some(u => u.feline === d.name))) return `Fallen Feline : ${d.name} est interdit tant qu'il est sur un champ de bataille.`;
  if (d.name === 'Perched Grimwyrm' && !opt.fx && !(a.to && a.to.bf != null && ((s.conqT || {})[p] || {}).turn === s.turn && s.conqT[p].list.includes(a.to.bf))) return 'Perched Grimwyrm se joue seulement sur un champ de bataille conquis ce tour.';
  if (fromHidden && s.turn <= (c.hidT || 0)) return 'Une carte cachée se joue à partir du tour suivant.';
  if (fromHidden && s.bfs[f.bf] && s.bfs[f.bf].units[other(p)].some(u => cd(s, u).name === 'Noxus Saboteur')) return 'Noxus Saboteur : vos cartes cachées ne peuvent pas être révélées ici.';
  // timing (rules 155, 806, 813): on the opponent's turn only [Reaction] / [Action] cards,
  // cards played from hiding (they gain Reaction), or Ambush units played to a battlefield where you have units.
  // During a showdown only Action / Reaction cards; on a pending stack only Reactions.
  let toBf = a.to && a.to.bf != null ? a.to.bf : fromHidden ? f.bf : null;
  const quick = k.reaction || fromHidden || (k.ambush && toBf != null && d.type === 'Unit');
  if (!opt.fx && who !== s.active && !(quick || (k.action && s.showdown)))
    return `Ce n’est pas votre tour : seules les cartes [Reaction] ou [Action] se jouent pendant le tour adverse.`;
  if (!opt.fx && s.chain && s.chain.length && !quick) return 'Une carte est sur la pile : seules les cartes [Reaction] peuvent y répondre.';
  if (!opt.fx && s.showdown && !(quick || k.action)) return 'Affrontement en cours : seules les cartes [Action] ou [Reaction] se jouent.';
  if (d.type === 'Spell' && !opt.fx) { // rule 355.8: every target needs a valid choice; a spell that draws needs it even on "may" (Salvage)
    const pfx = R.playFx(d, { legion: !!(s.played && s.played[p] > 0), xp: s.players[p].xp || 0, hand: f.zone === 'hand' }), drawer = pfx.some(e => e.kind === 'draw');
    if (pfx.some(e => e.kind === 'target' && e.op === 'deathgrip') && unitsOf(s, p).filter(u => cd(s, u).type === 'Unit').length < 2) return `${d.name} : il faut deux unités alliées (une à tuer, une qui gagne sa force).`;
    const miss = pfx.find(e => e.kind === 'target' && (!e.opt || drawer) && !e.cond && !candidates(s, p, { ...e, src: c.iid, atMark: false, diffLoc: false, lessThanMark: false }).length);
    if (miss) return `${d.name} : il faut une cible valide pour chacun de ses choix (${miss.side === 'friendly' ? 'unité alliée' : miss.side === 'enemy' ? 'unité ennemie' : 'cible'} manquante).`;
    const ctr = pfx.find(e => e.kind === 'counter' || e.kind === 'counterUnless');
    if (ctr && !counterable(s, ctr, p)) return `${d.name} : aucun sort sur la pile qu’il peut contrer.`;
  }
  // location (rule 355.2): units go to your base or a battlefield you control; Ambush adds battlefields
  // where you have units; a card played from hiding stays at its battlefield
  if (toBf != null && d.type === 'Unit') {
    const bf = s.bfs[toBf];
    if (!bf) return 'champ de bataille inconnu';
    if (s.bfs.some(b => b.units[other(p)].some(u => cd(s, u).name === 'Mageseeker Warden'))) return 'Mageseeker Warden : vos unités ne se jouent que dans votre base.';
    if (bfName(s, toBf) === 'Rockfall Path') return 'Rockfall Path : aucune unité ne peut y être jouée.';
    if (fromHidden && toBf !== f.bf) return 'Une unité jouée depuis une carte cachée arrive sur ce champ de bataille.';
    const roost = bfName(s, toBf) === 'Dragon Roost' && (d.tags || []).includes('Dragon'); // + 2 Power, paid with the card
    const open = bf.ctrl == null && !bf.units.p1.length && !bf.units.p2.length && (k.toOpenBf || onBoardNamed(s, p, 'Miss Fortune, Buccaneer'));
    const arach = d.type === 'Unit' && (d.name === 'Arachnoid Horror' || onBoardNamed(s, p, 'Arachnoid Horror')) && bf.units[other(p)].filter(u => cd(s, u).type === 'Unit').length === 1;
    if (!fromHidden && !anyBf && !opt.anyBf && !roost && !open && !arach && bf.ctrl !== p && !(k.ambush && bf.units[p].length) && !(k.toEnemyBf && bf.units[other(p)].length))
      return k.toEnemyBf ? `${d.name} se joue sur un champ de bataille où il y a des unités ennemies, où vous avez des unités, ou que vous contrôlez.` : k.ambush ? 'Embuscade : il faut contrôler ce champ de bataille ou y avoir déjà une unité.' : `${d.name} se joue dans votre base ou sur un champ de bataille que vous contrôlez (Embuscade/Ambush permet d’aller là où vous avez des unités).`;
  }
  const pl = s.players[p], legion = (s.played && s.played[p]) > 0;
  const acad = d.type === 'Spell' && s.academy && s.academy.p === p && s.academy.turn === s.turn; // The Academy: this spell has [Repeat] = its cost
  const syn = d.type === 'Spell' && s.showdown && s.bfs[s.showdown.bf] && s.bfs[s.showdown.bf].units[p].some(u => cd(s, u).name === 'Syndra, Transcendent');
  const repList = acad && !R.repeatCosts(d.text).length ? [R.cardCost(d)] : syn && !R.repeatCosts(d.text).length ? [{ e: 2, p: [['Chaos']] }] : R.repeatCosts(d.text);
  const repN = a.repeat ? Math.min(a.repeat === true ? 1 : Math.max(0, +a.repeat || 0), repList.length) : 0;
  const fire = d.type === 'Unit' && !opt.fx && s.accelNext && s.accelNext.p === p && s.accelNext.turn === s.turn; // Firelights' Hideout
  const breacher = d.type === 'Unit' && f.zone !== 'hand' && onBoardNamed(s, p, "Rek'Sai, Breacher"); // units played from anywhere but the hand have [Accelerate]
  const hasAcc = k.accelerate || fire || breacher, accCost = k.accelerate ? R.cardCost({ ...d, energy: 0, power: 0 }, true) : { e: 1, p: [d.domain && d.domain.length ? d.domain : null] };
  let paid = null, accel = false, repeat = null, paidExtra = !ai && !!a.extra, askAccel = null;
  // [Deflect]: each declared enemy target with Deflect N adds N Power of any domain to the cost, paid now
  const deflIds = (Array.isArray(a.targets) ? a.targets : []).filter((id, i, arr) => typeof id === 'string' && arr.indexOf(id) === i && deflectCost(s, p, id, c.iid));
  const deflN = deflIds.reduce((t, id) => t + deflectCost(s, p, id, c.iid), 0);
  const ud = !opt.free && d.type === 'Unit' && s.unitDisc && s.unitDisc.p === p && s.unitDisc.turn === s.turn ? s.unitDisc : null; // Ekko
  const alt = !opt.free && !fromHidden && !opt.fx ? R.altCost(d.text) : null;
  const nBuffed = unitsOf(s, p).filter(u => u.buff > 0).length;
  const altOk = !!alt && altPayable(s, p, alt, c);
  let sacs = alt && alt.kind === 'sac' ? sacList(s, p, alt, c, a.pay) : [];
  if (alt && alt.kind === 'sac' && !alt.many) sacs = sacs.slice(0, 1);
  if (alt && alt.must && !altOk) return `${d.name} : coût additionnel impossible (${alt.kind === 'exhaust' ? 'aucune unité alliée prête à épuiser' : alt.kind === 'sac' ? 'aucune de vos cartes en jeu ne peut le payer' : 'aucune unité alliée [Mighty] à tuer'}).`;
  let altUse = altOk && (a.extra === true || alt.must) ? alt : null;
  const dropP = (ps, dom, n) => { const out = ps.slice(); for (let i = 0; i < n; i++) { const j = out.findIndex(x => x && x.includes(dom)); if (j < 0) break; out.splice(j, 1); } return out; };
  const altCost = cost => !altUse ? cost : altUse.kind === 'sac' ? sacCost(s, altUse, sacs, cost, dropP) : ['discard', 'xp', 'pet'].includes(altUse.kind) ? { ...cost, e: Math.max(0, cost.e - altUse.disc) } : altUse.free ? { e: 0, p: [] } : altUse.kind === 'buffs' ? { ...cost, p: dropP(cost.p, altUse.pDisc[0].toUpperCase() + altUse.pDisc.slice(1), nBuffed) } : cost;
  if (ai) { // cost: printed (ignored from hiding), Flow replaces it, discounts, + Accelerate / Repeat
    let base = dfb ? { e: 0, p: [null] } : opt.free ? { e: 0, p: opt.powerOnly ? R.cardCost(d).p : [] } : opt.discE ? { ...R.cardCost(d), e: Math.max(0, R.cardCost(d).e - opt.discE) } : fromHidden ? { e: 0, p: [] } : flow ? (d.name === 'Undying Legion' ? (legion ? { e: 3, p: [['Fury']] } : null) : c.flowT === s.turn ? R.cardCost(d) : R.kwCost(d.text, 'Flow')) : R.cardCost(d);
    if (flow && base && d.type === 'Spell' && onBoardNamed(s, p, 'Stargazer')) { const tot = base.e + base.p.length; base = { ...base, e: Math.max(0, base.e - Math.min(2, tot - 1)) }; }
    if (!base) return 'Cette carte n’a pas de coût Flow';
    const disc = !opt.free && !fromHidden && !flow && discount(s, p, d, legion, f.zone !== 'hand');
    if (disc) {
      const left = base.p.slice();
      for (const x of disc.p) { const i = left.findIndex(set => !x || !set || set.some(dm => x.includes(dm))); if (i >= 0) left.splice(i, 1); }
      base = { e: Math.max(Math.min(base.e, disc.min), base.e - disc.e), p: left };
    }
    repeat = repN ? R.sumCost(...repList.slice(0, repN)) : null;
    // Accelerate: the AI says it with the play (a.accel); a player is asked once the unit has arrived (askAccel)
    accel = hasAcc && d.type === 'Unit' && !!a.accel;
    if (hasAcc && d.type === 'Unit' && a.accel === undefined && !opt.free && !opt.fx) askAccel = accCost;
    const plan = cost => R.planCost(runesOf(s, p), pl.pool || (pl.pool = newPool()), cost);
    let cost = R.sumCost(base, repeat, accel ? accCost : null);
    if (accel && !plan(cost)) { accel = false; cost = R.sumCost(base, repeat); }
    if (ud) cost = { e: Math.max(0, cost.e - ud.e), p: cost.p.slice(ud.n) };
    const L = legendOf(s, p), sera = L && !L.ex && cd(s, L).name === 'Seraphine, Starry-Eyed Songstress' && d.type === 'Spell' && unitsOf(s, p).filter(u => !u.ex);
    if (sera && sera.length >= 3 && cost.e > 0 && !plan(cost) && plan({ ...cost, e: Math.max(0, cost.e - 2) })) {
      L.ex = true; sera.sort((x, y) => hp(s, x) - hp(s, y)).slice(0, 3).forEach(u => (u.ex = true)); cost = { ...cost, e: Math.max(0, cost.e - 2) };
      log(s, `Seraphine : ${seatName(s, p)} épuise sa légende et 3 unités, ${d.name} coûte 2 énergie de moins.`);
    }
    if (!opt.free && d.type === 'Spell' && s.spellDisc && s.spellDisc.p === p && s.spellDisc.turn === s.turn) { cost = { ...cost, e: Math.max(0, cost.e - s.spellDisc.n) }; delete s.spellDisc; }
    // Astral Heron: the card after the first one this turn costs 2 Energy and 2 Power less (per Heron at a battlefield)
    const hd = s.heronDisc && s.heronDisc.p === p && s.heronDisc.turn === s.turn ? s.heronDisc : null;
    if (hd && !opt.free) cost = { ...cost, e: Math.max(0, cost.e - 2 * hd.n), p: cost.p.slice(2 * hd.n) };
    if (!opt.free && !fromHidden && huntAt(s, p, d, k, a, toBf) != null) cost = { ...cost, e: Math.max(0, cost.e - 1) };
    cost = bfCostMod(s, p, d, k, a, toBf, cost, { fromHidden, repN, free: opt.free });
    if (altOk && a.extra === undefined) { // the AI takes the optional cost when it helps: an idle unit to exhaust, or a card it can't pay otherwise
      if (alt.kind === 'sac' && (alt.by || alt.many) && !a.pay) { // the least valuable cards that make it payable
        const all = sacList(s, p, alt, c), ok = xs => plan(sacCost(s, alt, xs, cost, dropP));
        sacs = alt.many ? all.slice(0, Math.max(1, all.findIndex((_, i) => ok(all.slice(0, i + 1))) + 1)) : [all.find(x => ok([x])) || all[0]];
      }
      const full = cost; altUse = alt; const cheap = altCost(full); altUse = null; if (alt.must) altUse = alt; else
      if (alt.kind === 'exhaust' ? pl.zones.base.some(u => cd(s, u).type === 'Unit' && !u.ex) : (!plan(full) && plan(cheap)) || (alt.free && full.e >= 3) || altWorth(s, p, a, alt, sacs, pl)) altUse = alt;
    }
    cost = altCost(cost);
    if (!plan(cost)) return `Pas assez de runes pour jouer ${d.name} (${costText(cost)}).`;
    if (deflN && !plan(R.sumCost(cost, { e: 0, p: Array(deflN).fill(null) }))) return `Deflect : choisir ${deflIds.map(id => name(s, find(s, id).c)).join(', ')} coûte ${deflN} puissance en plus. Pas assez de runes.`;
    if (deflN) cost = R.sumCost(cost, { e: 0, p: Array(deflN).fill(null) });
    cost = spellCostMod(s, p, d, a, cost);
    const tT = (s.typesT || {})[p], spellT = !!tT && tT.turn === s.turn && tT.list.includes('Spell');
    let xc = d.name === 'Crescent Guardian' && !spellT ? null : R.extraCost(d.text);
    if (xc && onBoardNamed(s, p, 'Ezreal, Prodigy')) xc = xc.e ? { ...xc, e: xc.e - 1 } : { ...xc, p: xc.p.slice(1) }; // optional additional costs cost 1 less // "you may pay ... as an additional cost": paid when it can be, unless declined
    if (xc && a.extra !== false && plan(R.sumCost(cost, xc))) { cost = R.sumCost(cost, xc); paidExtra = true; }
    paid = pay(s, p, cost);
  } else if (!opt.free && !fromHidden && !opt.fx) poolPay(s, p, R.sumCost(R.cardCost(d), hasAcc && d.type === 'Unit' && a.accel ? accCost : null)); // manual: a Gold in the pool pays its share
  // [Show Off]: reveal a matching card from the hand, or choose a matching friendly card (the strongest one)
  const so = R.showOff(d.text);
  let show = null;
  if (so) {
    const ok = x => { const xd = cd(s, x); return so === 'any' || (so === 'hidden' ? R.kw(xd.text).hidden : so === 'Mech' ? (xd.tags || []).includes('Mech') : so[0] === 'e' ? (xd.energy || 0) >= +so.slice(1) : xd.type === so); };
    // the player names the card (a.show = its iid); otherwise the best one for this card: Power when it counts (The Empyrean), else Might
    const byPow = R.playFx(d).some(e => e.n === 'showPower'), mt = x => (cd(s, x).type === 'Unit' ? hp(s, x) : cd(s, x).might || 0), pw = x => cd(s, x).power || 0;
    const all = [...pl.zones.hand.filter(x => x !== c), ...mineOnBoard(s, p).filter(x => cd(s, x).type !== 'Legend')].filter(ok);
    const cand = typeof a.show === 'string' ? all.find(x => x.iid === a.show) : all.sort((x, y) => byPow ? pw(y) - pw(x) || mt(y) - mt(x) : mt(y) - mt(x) || pw(y) - pw(x))[0];
    if (cand && (ai || a.show !== false)) { show = { iid: cand.iid, m: cd(s, cand).type === 'Unit' ? hp(s, cand) : cd(s, cand).might || 0, p: cd(s, cand).power || 0 }; log(s, `${seatName(s, p)} montre ${name(s, cand)} (Show Off).`); }
  }
  if (altUse) { paidExtra = true; altPay(s, p, c, d, altUse, sacs, a.pay); }
  (s.played || (s.played = { p1: 0, p2: 0 }))[p]++;
  if (acad) delete s.academy;
  if (fire) delete s.accelNext;
  if (d.type === 'Gear' && !isToken(s, c) && ctrlNamed(s, p, "Ornn's Forge")) (s.ornn || (s.ornn = {}))[p] = s.turn;
  // Astral Heron: "When you play your first card each turn, if I'm at a battlefield, your next card costs
  // :rb_energy_2::rb_rune_rainbow::rb_rune_rainbow: less." (the discount is used by the second card)
  if (s.played[p] > 1 && s.heronDisc && s.heronDisc.p === p) { if (s.heronDisc.turn === s.turn) log(s, `${d.name} coûte 2 énergie et 2 puissance de moins (Astral Heron).`); delete s.heronDisc; }
  { const t = (s.typesT || (s.typesT = {}))[p]; s.typesT[p] = t && t.turn === s.turn ? t : { turn: s.turn, list: [] }; if (!isToken(s, c)) s.typesT[p].list.push(d.type); }
  if (s.played[p] === 2) unitsEv(s, p, 'secondCard', {}, u => u !== c);
  if (s.active !== p) unitsEv(s, p, 'oppTurnPlay', {}, u => u !== c);
  if (s.played[p] === 1) {
    // a Heron played to a battlefield as the first card counts: it is there when "you play your first card" triggers
    const n = s.bfs.reduce((t, b) => t + b.units[p].filter(u => cd(s, u).name === 'Astral Heron').length, 0) + (d.name === 'Astral Heron' && toBf != null ? 1 : 0);
    if (n) { s.heronDisc = { p, turn: s.turn, n }; log(s, `Astral Heron : la prochaine carte de ${seatName(s, p)} ce tour coûte ${2 * n} énergie et ${2 * n} puissance de moins.`); }
  }
  if (d.type === 'Spell') { const sp = (s.spells || (s.spells = {}))[p]; s.spells[p] = { turn: s.turn, n: sp && sp.turn === s.turn ? sp.n + 1 : 1 }; }
  if (c.anvil) delete c.anvil;
  if (ud) { delete s.unitDisc; c.killEnd = s.turn; }
  if (d.type === 'Gear' && /\[Equip\]/.test(d.text || '')) (s.playedEq || (s.playedEq = {}))[p] = s.turn;
  if (d.type === 'Gear') { if (!opt.free && !fromHidden && oriDisc(s, p, d)) (s.oriT || (s.oriT = {}))[p] = s.turn; const k = (s.gearN || (s.gearN = {}))[p]; s.gearN[p] = { turn: s.turn, n: k && k.turn === s.turn ? k.n + 1 : 1 }; }
  f.arr.splice(f.arr.indexOf(c), 1); // not f.i: an additional cost may have moved cards
  c.rev = false; c.fd = false;
  if (d.type === 'Spell' && paid && paid.e >= 4) (s.spell4 || (s.spell4 = {}))[p] = s.turn;
  const how = `${opt.how || ''}${fromHidden ? ' (depuis sa carte cachée)' : flow ? ' depuis sa défausse (Flow)' : ''}${paid && (paid.e || paid.p) ? ` (${paid.e} énergie${paid.p ? `, ${paid.p} puissance` : ''})` : ''}${accel ? ', accéléré' : ''}${repeat ? ', avec Repeat' : ''}`;
  if (deflN) { (s.deflPaid || (s.deflPaid = {}))[c.iid] = deflIds; log(s, `${ai ? `${seatName(s, p)} paie` : `↳ ${seatName(s, p)} doit payer (à la main)`} ${deflN} puissance en plus pour Deflect (${deflIds.map(id => name(s, find(s, id).c)).join(', ')}).`); }
  if (s.showdown) { s.showdown.passes = 0; s.showdown.fresh = false; s.showdown.last = p; }
  if (d.type === 'Spell') {
    // spells go on the stack: the opponent may respond with Reactions before it resolves
    const tg = (Array.isArray(a.targets) ? a.targets : []).filter(id => typeof id === 'string' && find(s, id)).slice(0, 4);
    c.cb = { by: p, seen: false, show, hand: f.zone === 'hand', flow: !!flow, recycle: !!opt.recycle, repeat: repN, legion, paidExtra, targets: tg, bf: fromHidden ? f.bf : a.bf, hidBf: fromHidden ? f.bf : null, fx: R.playFx(d, { legion, xp: pl.xp || 0 }).length > 0 };
    (s.chain || (s.chain = [])).push(c);
    log(s, `✦ ${seatName(s, p)} lance ${d.name}${how}. ${s.chain.length > 1 ? 'En réponse sur la pile.' : 'Sur la pile : l’adversaire peut réagir.'}`);
    c.cb.caster = p; // "when you play a spell" units (Ravenbloom Student) trigger as it resolves: a countered spell gives nothing
    legendTrigger(s, p, 'playSpell', { cost: d.energy || 0, spent: paid ? paid.e : 0, iid: c.iid });
    s.bfs.forEach((b, i) => { const n = bfName(s, i); if ((n === 'Abandoned Hall' && b.units[p].length) || (n === 'Forgotten Library' && b.ctrl === p)) bfTrigger(s, i, 'playSpell', p, { ctxSpent: paid ? paid.e : 0 }); });
    if (fromHidden) { legendTrigger(s, p, 'playHidden'); unitsEv(s, p, 'playHidden'); }
    if (opt.fx) legendTrigger(s, p, 'playNotHand');
    return null;
  }
  // units enter exhausted unless Accelerate was paid or the card says "I enter ready"; gear enters ready at base
  // Baron Nashor: "As you play me, add the Baron Pit battlefield token to the board if it's not there already. If you do, I enter there."
  if (d.type === 'Unit' && /add the Baron Pit battlefield token/i.test(d.text || '') && !s.bfs.some((b, i) => bfName(s, i) === 'Baron Pit')) {
    const pit = Object.keys(s.cd).find(id => s.cd[id].name === 'Baron Pit' && s.cd[id].type === 'Battlefield');
    if (pit) { s.bfs.push({ card: mk(s, pit, p), units: { p1: [], p2: [] }, ctrl: null, hidden: [] }); toBf = s.bfs.length - 1; log(s, `${d.name} ajoute le champ de bataille Baron Pit et y entre.`); }
  }
  c.ex = d.type === 'Unit' ? !(accel || R.entersReady(d) || selfStatic(s, c).ready || (toBf != null && /If you play me to a battlefield, I enter ready/.test(d.text || ''))) : /This enters exhausted/.test(d.text || '');
  if (d.type === 'Unit' && c.ex && champReady(s, p, c, d)) c.ex = false;
  // Confront: "Units you play this turn enter ready"; Magma Wurm: "Other friendly units enter ready"
  if (d.type === 'Unit' && c.ex && ((s.enterReady || {})[p] === s.turn || onBoardNamed(s, p, 'Magma Wurm') || raider(s))) c.ex = false;
  if (d.type === 'Unit' && c.ex && ((d.name === 'Dunebreaker' && pl.zones.hand.length <= 2) || (d.name === 'Breakneck Mech' && unitsOf(s, p).some(u => isMech(s, u))) || (d.name === 'Direwing' && unitsOf(s, p).some(u => (cd(s, u).tags || []).includes('Dragon'))) || (d.name === 'Towering Pairofant' && SEATS.some(q => (s.diedT || {})[q] === s.turn)) || (d.name === 'Shadow Watcher' && (s.diedBegin || {})[p] === s.turn) || (d.name === 'Monch' && stunnedEnemy(s, p)) || (d.name === 'Shadow Assassin' && pl.zones.trash.some(x => cd(s, x).name === d.name)) || (d.name === 'Disposal Expert' && !unitsOf(s, p).some(u => u !== c)))) c.ex = false;
  if (d.name === 'Entrenched Boar' && c.ex && toBf != null) { c.ex = false; c.noMove = s.turn; log(s, 'Entrenched Boar arrive prêt mais ne peut pas se déplacer ce tour.'); } // "I enter ready if ..."
  if (d.type === 'Unit' && (s.rally || {})[p] === s.turn) buff(s, c); // Rally the Troops
  if ((d.power || 0) >= 2) for (const u of unitsOf(s, p).filter(u => cd(s, u).name === 'Yordle Explorer')) { const k2 = draw(s, p, 1); log(s, `${seatName(s, p)} pioche ${k2} (Yordle Explorer).`); }
  if (dfb) delete c.dfb;
  if (anyBf && toBf != null) { delete s.anyBf; buff(s, c); }
  // [Deploy]: "Play this only to a battlefield" (the chosen one, else one I control / where I have units)
  let deployAt = null;
  if (k.deploy && d.type === 'Gear') {
    deployAt = a.to && a.to.bf != null && s.bfs[a.to.bf] ? a.to.bf : a.bf != null && s.bfs[a.bf] ? a.bf : null;
    if (deployAt == null) { const order = s.bfs.map((b, i) => i).sort((x, y) => (s.bfs[y].ctrl === p) - (s.bfs[x].ctrl === p) || s.bfs[y].units[p].length - s.bfs[x].units[p].length); deployAt = order[0]; }
  }
  const hc = huntAt(s, p, d, k, a, toBf);
  if (hc != null) { (s.bfs[hc].hunt || (s.bfs[hc].hunt = {}))[p] = s.turn; if (ai && !fromHidden && !opt.free) log(s, `Hunters' Circle : ${d.name} coûte 1 énergie de moins.`); }
  (deployAt != null ? bgear(s.bfs[deployAt], p) : toBf != null && d.type === 'Unit' ? s.bfs[toBf].units[p] : pl.zones.base).push(c);
  log(s, `✦ ${seatName(s, p)} joue ${d.name}${how}.`);
  if (toBf != null && d.type === 'Unit') {
    const sd0 = s.showdown; arrive(s, toBf, p);
    if (sd0 && sd0 === s.showdown && sd0.bf === toBf && combatAt(s, toBf)) trigger(s, c, sd0.att === p ? 'attack' : 'defend', p, toBf); // rule 464.2.c.3.a
  }
  { const at = deployAt != null ? deployAt : toBf != null && d.type === 'Unit' ? toBf : null; if (at != null && s.bfs[at]) { (s.bfPlay || (s.bfPlay = {}))[p] = s.turn; bfPlayed(s, at, p, c, d); } }
  if (s.showdown && s.showdown.last === p) s.showdown.focus = other(p);
  // Vex, Apathetic: "When an opponent plays a unit while I'm at a battlefield, [Stun] it. They can't move it this turn."
  if (d.type === 'Unit') for (const v of s.bfs.flatMap(b => b.units[other(p)]).filter(u => cd(s, u).name === 'Vex, Apathetic')) {
    if (!auto(s, other(p))) { log(s, `↳ Vex, Apathetic : ${d.name} doit être étourdi et ne peut pas se déplacer ce tour (à appliquer à la main).`); break; }
    c.st = true; c.noMove = s.turn; log(s, `${d.name} est étourdi et ne peut pas se déplacer ce tour (Vex, Apathetic).`); break;
  }
  if (d.type === 'Unit') for (const u of mineOnBoard(s, p)) if (u !== c) trigger(s, u, 'playUnit', p, null, { ctxIid: c.iid });
  radiancePlay(s, p, c, d);
  // Nami, Headstrong held: the next unit played this turn is readied and buffed
  if (d.type === 'Unit' && (s.enterNext || {})[p] === s.turn) { delete s.enterNext[p]; c.ex = false; } // Sun Disc
  if (d.type === 'Unit' && s.fanfare && s.fanfare.p === p && s.fanfare.turn === s.turn && s.fanfare.n > 0) { s.fanfare.n--; const k = draw(s, p, 1); log(s, `${seatName(s, p)} pioche ${k} (Fanfare).`); }
  if (d.type === 'Unit' && s.namiNext && s.namiNext.p === p && s.namiNext.turn === s.turn) { s.namiNext = null; c.ex = false; buff(s, c); log(s, `${d.name} est redressée et buffée (Nami, Headstrong).`); }
  if (d.type === 'Gear') for (const u of unitsOf(s, other(p)).filter(u => cd(s, u).name === 'Ravenbloom Prefect')) (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: `Bannir Ravenbloom Prefect pour bannir ${d.name} ?`, ai: (d.energy || 0) >= 3, fx: [{ who: 'self', kind: 'prefect' }], by: other(p), card: 'Ravenbloom Prefect', src: u.iid, ctxIid: c.iid });
  if (d.type === 'Gear') for (const u of mineOnBoard(s, p)) if (u !== c && cd(s, u).type !== 'Legend') trigger(s, u, 'playGear', p, bfIdx(s, u));
  if (d.type === 'Unit') legendTrigger(s, p, 'playUnit', { cost: d.energy || 0, mighty: hp(s, c) >= 5, iid: c.iid });
  if (d.name === 'Fallen Feline') { // names the spell the opponent has used the most (their trash)
    const cnt = {}; for (const x of s.players[other(p)].zones.trash) if (cd(s, x).type === 'Spell') cnt[cd(s, x).name] = (cnt[cd(s, x).name] || 0) + 1;
    c.feline = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || null; if (c.feline) log(s, `${seatName(s, p)} nomme ${c.feline} (Fallen Feline).`);
  }
  if (d.name === 'The List') {
    const cnt = {}; for (const u of [...unitsOf(s, other(p)), ...s.players[other(p)].zones.legend, ...s.players[other(p)].zones.hand.filter(x => x.rev)]) for (const t of cd(s, u).tags || []) cnt[t] = (cnt[t] || 0) + 1;
    c.listTag = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || null;
    log(s, c.listTag ? `${seatName(s, p)} nomme le tag « ${c.listTag} » (The List).` : 'The List : aucun tag à nommer.');
  }
  if (d.type === 'Gear') legendTrigger(s, p, 'playGear', { cost: d.energy || 0, deploy: /\[Deploy\]/.test(d.text || ''), iid: c.iid });
  if (d.type === 'Unit' && legendOf(s, p) && cd(s, legendOf(s, p)).name === 'Master Yi, Wuju Master' && (pl.xp || 0) >= 11) c.ex = false;
  if (fromHidden) { legendTrigger(s, p, 'playHidden'); unitsEv(s, p, 'playHidden', {}, u => u !== c); }
  if (opt.fx || fromHidden || f.zone === 'champion' || flow) legendTrigger(s, p, 'playNotHand');
  // Riven, The Exile: units played to battlefields you control enter ready
  if (d.type === 'Unit' && toBf != null && s.bfs[toBf].ctrl === p && legendOf(s, p) && cd(s, legendOf(s, p)).name === 'Riven, The Exile') c.ex = false;
  // play effects: everything for the AI (a.targets / a.bf pre-select its choices); for a human, only
  // what the opponent must decide or reveal (discard, kill one of their units, reveal their hand)
  const bfAt = deployAt != null ? deployAt : toBf != null && (d.type === 'Unit' || fromHidden) ? toBf : null;
  if (deployAt != null) log(s, `${d.name} est déployé sur ${s.bfs[deployAt].card ? name(s, s.bfs[deployAt].card) : 'un champ de bataille'}.`);
  let fx = R.playFx(d, { legion, xp: pl.xp || 0, hand: f.zone === 'hand' });
  if (altUse && altUse.kind === 'discard') fx = [{ who: 'self', kind: 'discard', n: 1 }, ...fx]; // Brazen Buccaneer: the discarded card
  if (deployAt != null) fx = [...fx, ...(((R.DEPLOY_FX[d.name] || {}).play) || [])];
  // [Vision] given by another friendly card ("Your Mechs have [Vision]", "Other friendly units have [Vision]")
  if (d.type === 'Unit' && !/\[Vision\]/.test(d.text || '') && mineOnBoard(s, p).some(o => { if (o === c) return false; const t = cd(s, o).text || '', m = /Your ([A-Z][\w']*?)s have \[Vision\]/.exec(t); return /Other friendly units have \[Vision\]/.test(t) || (m && (d.tags || []).includes(m[1])); }))
    fx = [{ who: 'self', kind: 'predict', n: 1 }, ...fx];
  if (d.type === 'Unit' && R.kw(d.text).weaponmaster) fx = [...fx, { who: 'self', kind: 'may', text: 'Équiper un de vos équipements à cette unité (Weaponmaster) ?', cond: 'hasGear', fx: [{ who: 'self', kind: 'equipBest' }] }];
  if (k.quickDraw && d.type === 'Gear') fx = [{ kind: 'target', op: 'attach', side: 'friendly', where: 'any', who: 'self' }, ...fx];
  (s.fxPre || (s.fxPre = {}))[c.iid] = (a.targets || []).slice();
  if ((a.targets || []).length) (s.fxDeclared || (s.fxDeclared = {}))[c.iid] = true;
  if (askAccel && c.ex) fx = [{ who: 'self', kind: 'may', text: `Payer Accelerate (${costText(askAccel)}) pour que ${d.name} arrive prêt ?`, pay: askAccel, fx: [{ who: 'self', kind: 'accelReady' }] }, ...fx];
  s.fxQueue = [...(s.fxQueue || []), ...fx.map(e => ({ ...e, n: show && e.n === 'showMight' ? show.m : show && e.n === 'showPower' ? show.p : e.n, by: p, card: d.name, src: c.iid, bfAt, preBf: a.bf, fromHidden, ...(fromHidden ? { hidBf: toBf } : {}), legion, paidExtra, showOff: !!show }))];
  runFx(s);
  return null;
}

// the non-rune part of an optional additional cost: exhaust a friendly unit (an idle one first), spend buffs
// what can pay "kill / return one of your cards", the least valuable first (tokens, then cost and Might); ids: the player's choice
// can p pay this additional cost now?
const altPayable = (s, p, alt, c) => alt.kind === 'xp' ? (s.players[p].xp || 0) >= alt.xp : alt.kind === 'pet' ? petInTrash(s, p) : alt.kind === 'discard' ? s.players[p].zones.hand.some(x => x !== c) : alt.kind === 'exhaust' ? unitsOf(s, p).some(u => !u.ex)
  : alt.kind === 'killMighty' ? unitsOf(s, p).some(u => cd(s, u).type === 'Unit' && hp(s, u) >= 5) : alt.kind === 'sac' ? sacList(s, p, alt, c).length > 0 : unitsOf(s, p).some(u => u.buff > 0);
// AI: a mandatory additional cost that nothing can pay (Sacrifice without a [Mighty] unit): the card is unplayable
function mustBlocked(s, p, c) { const alt = R.altCost(cd(s, c).text); return !!(alt && alt.must && !altPayable(s, p, alt, c)); }
function sacList(s, p, alt, c, ids) {
  const v = x => (isToken(s, x) ? 0 : 1 + (cd(s, x).energy || 0) + (cd(s, x).power || 0)) + (x.att ? 2 : 0) + (cd(s, x).type === 'Unit' ? hp(s, x) / 10 : 0);
  const all = [...(alt.what === 'gear' ? [] : unitsOf(s, p).filter(u => cd(s, u).type === 'Unit')), ...(alt.what === 'unit' ? [] : s.players[p].zones.base.filter(g => cd(s, g).type === 'Gear'))]
    .filter(x => x !== c && (!alt.tags || (cd(s, x).tags || []).some(t => alt.tags.includes(t)))).map(x => [v(x), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const mine = Array.isArray(ids) ? all.filter(x => ids.includes(x.iid)) : [];
  return mine.length ? mine : all;
}
const petInTrash = (s, p) => s.players[p].zones.trash.some(x => { const d = cd(s, x); return d.type === 'Unit' && (d.energy || 0) <= 2 && (d.power || 0) <= 1 && (d.tags || []).some(t => R.PETS.includes(t)); }); // Undying Loyalty
function sacCost(s, alt, xs, cost, dropP) {
  const D = w => w[0].toUpperCase() + w.slice(1);
  if (alt.by) return { ...cost, e: Math.max(0, cost.e - (cd(s, xs[0]).energy || 0)), p: dropP(cost.p, 'Order', cd(s, xs[0]).power || 0) }; // Atakhan
  if (alt.pDisc) return { ...cost, p: dropP(cost.p, D(alt.pDisc), xs.length) };
  return { ...cost, e: Math.max(0, cost.e - alt.disc) };
}
// optional costs that buy an effect, not a discount: does the AI pay them?
function altWorth(s, p, a, alt, sacs, pl) {
  if (alt.disc || alt.by || alt.pDisc || alt.free) return false;
  if (alt.kind === 'xp') return true;
  if (alt.kind === 'sac') return !!sacs[0] && isToken(s, sacs[0]) && unitsOf(s, other(p)).length > 0;
  const t = alt.kind === 'discard' && Array.isArray(a.targets) && find(s, a.targets[0]); // Ruthless Strike: 5 kills it, 3 doesn't
  if (!t || cd(s, t.c).type !== 'Unit') return false;
  const left = lethal(s, t.c) - (t.c.dmg || 0);
  return left > 3 && left <= 5 && pl.zones.hand.length >= 3;
}
function altPay(s, p, c, d, alt, sacs, pay) {
  if (alt.kind === 'sac') for (const x of sacs) {
    const f = find(s, x.iid); if (!f) continue;
    log(s, `${seatName(s, p)} ${alt.how === 'kill' ? 'détruit' : 'reprend en main'} ${name(s, x)} (coût additionnel de ${d.name}).`);
    if (alt.how === 'kill') kill(s, f);
    else { f.arr.splice(f.arr.indexOf(x), 1); detach(s, x); Object.assign(x, { ex: false, dmg: 0, buff: 0, tb: 0, ta: 0, ts: 0, tt: false, st: false, emp: false, att: null }); if (!isToken(s, x)) s.players[x.owner].zones.hand.push(x); }
    syncCtrl(s);
  }
  if (alt.kind === 'discard' && d.type === 'Spell') { // paid as the spell is played: the card named, else the cheapest one
    const h = s.players[p].zones.hand, mine = h.filter(x => x !== c), x = mine.find(x => Array.isArray(pay) && pay.includes(x.iid)) || mine.sort((x, y) => (cd(s, x).energy || 0) - (cd(s, y).energy || 0))[0];
    h.splice(h.indexOf(x), 1); toTrash(s, x); log(s, `${seatName(s, p)} défausse ${name(s, x)} (coût additionnel de ${d.name}).`); discarded(s, p, [x]);
  }
  const us = unitsOf(s, p).filter(u => u !== c);
  if (alt.kind === 'xp') { s.players[p].xp = Math.max(0, (s.players[p].xp || 0) - alt.xp); log(s, `${seatName(s, p)} dépense ${alt.xp} XP (coût additionnel de ${d.name}).`); }
  if (alt.kind === 'exhaust') { const u = us.filter(u => !u.ex).sort((x, y) => (bfOf(s, x) >= 0) - (bfOf(s, y) >= 0) || hp(s, x) - hp(s, y))[0]; if (u) { u.ex = true; log(s, `${seatName(s, p)} épuise ${name(s, u)} (coût additionnel de ${d.name}).`); } }
  if (alt.kind === 'killMighty') { const u = us.filter(u => cd(s, u).type === 'Unit' && hp(s, u) >= 5).sort((x, y) => hp(s, x) - hp(s, y))[0]; if (u) { log(s, `${seatName(s, p)} tue ${name(s, u)} (coût additionnel de ${d.name}).`); kill(s, find(s, u.iid)); syncCtrl(s); } }
  if (alt.kind === 'buff' || alt.kind === 'buffs') {
    const dom = alt.pDisc ? alt.pDisc[0].toUpperCase() + alt.pDisc.slice(1) : null;
    const n = alt.kind === 'buff' ? 1 : R.cardCost(d).p.filter(x => x && x.includes(dom)).length;
    for (const u of us.filter(u => u.buff > 0).sort((x, y) => hp(s, x) - hp(s, y)).slice(0, n)) { u.buff = 0; log(s, `${seatName(s, p)} dépense le buff de ${name(s, u)} (coût additionnel de ${d.name}).`); buffSpent(s, p, 1); }
  }
}
// spells whose cost depends on the board: Irelia, Graceful (my spell choosing her), Vex, Cheerless (in combat)
function spellCostMod(s, p, d, a, cost) {
  if (d.type !== 'Spell') return cost;
  const less = (c, n = 1) => { let x = { ...c, p: c.p.slice() }; for (let i = 0; i < n; i++) x = x.e > 0 ? { ...x, e: x.e - 1 } : { ...x, p: x.p.slice(1) }; return x; };
  const ap = s.bfs.reduce((t, b) => t + b.units[p].filter(u => cd(s, u).name === 'Eager Apprentice').length, 0); // "reduced by 1, to a minimum of 1"
  if (ap && cost.e > 1) cost = { ...cost, e: Math.max(1, cost.e - ap) };
  if ((a.targets || []).some(id => { const f = find(s, id); return f && f.p === p && cd(s, f.c).name === 'Irelia, Graceful'; })) cost = less(cost);
  const sd = s.showdown, vex = q => sd && s.bfs[sd.bf] && s.bfs[sd.bf].units[q].some(u => cd(s, u).name === 'Vex, Cheerless');
  if (vex(p)) { const tot = cost.e + cost.p.length; if (tot > 1) cost = { ...cost, e: Math.max(0, cost.e - 1), p: tot - (cost.e > 0 ? 1 : 0) > 1 ? cost.p.slice(1) : cost.p }; }
  if (vex(other(p))) cost = { ...cost, e: cost.e + 1, p: [...cost.p, null] };
  for (const g of s.players[other(p)].zones.base.filter(g => cd(s, g).name === 'Helm of Suppression')) cost = { ...cost, e: cost.e + 1, p: g.emp ? [...cost.p, null] : cost.p };
  if (unitsOf(s, p).some(u => u.emp && cd(s, u).name === 'Applied Researchers')) { const tot = cost.e + cost.p.length; if (tot > 1) { cost = less(cost, Math.min(2, tot - 1)); } }
  return cost;
}
function act(s, a, who) {
  const W = seatName(s, who);
  switch (a.type) {
    case 'move': {
      const f = find(s, a.iid);
      if (!f || f.isBf) return 'carte introuvable';
      const dest = target(s, a.to);
      if (!dest) return 'zone invalide';
      const c = f.c;
      const toZone = a.to.bf != null ? 'bf' : a.to.zone;
      // zones locked to a card type, even with Shift: the legend stays put, runes only between pool and rune deck
      const ty = cd(s, c).type, runeZ = ['runes', 'runeDeck'];
      if (f.zone === 'legend') return 'Action impossible : la légende reste dans sa zone.';
      if (toZone === 'legend') return 'Action impossible : seule la légende va dans la zone de légende.';
      if (runeZ.includes(toZone) && ty !== 'Rune') return 'Action impossible : seules les runes vont dans la réserve de runes et le deck de runes.';
      if (ty === 'Rune' && !runeZ.includes(toZone)) return 'Action impossible : une rune ne va que dans la réserve de runes ou le deck de runes.';
      // a unit moving between board locations (base <-> battlefield) is a Standard Move (rule 144):
      // on your turn, exhaust a ready unit; battlefield -> battlefield only with [Ganking]. a.free (Shift) bypasses it.
      const boardMove = (f.zone === 'base' || f.zone === 'bf') && (toZone === 'base' || toZone === 'bf') && !(f.zone === toZone && f.bf === a.to.bf);
      if (boardMove && !a.free && cd(s, c).type === 'Unit') {
        const why = f.p !== who ? 'ce n’est pas votre unité'
          : s.active !== who ? 'les déplacements se font pendant votre tour'
          : c.noMove === s.turn ? `${name(s, c)} ne peut pas se déplacer ce tour`
          : c.ex ? `${name(s, c)} est épuisé (un déplacement épuise l’unité, il faut qu’elle soit redressée)`
          : f.zone === 'bf' && toZone === 'bf' && !kwOf(s, c).ganking && bfName(s, a.to.bf) !== 'Baron Pit' && bfName(s, f.bf) !== 'Windswept Hillock' ? `${name(s, c)} ne peut pas aller d’un champ de bataille à un autre sans [Ganking]`
          : f.zone === 'bf' && toZone === 'base' && bfName(s, f.bf) === "Vilemaw's Lair" ? 'Vilemaw’s Lair : les unités ne peuvent pas en revenir à la base'
          : toZone === 'base' && cd(s, c).name === 'Determined Sentry' ? 'Determined Sentry ne peut pas aller à la base'
          : f.zone === 'bf' && toZone === 'base' && SEATS.some(q => onBoardNamed(s, q, 'Minotaur Reckoner')) ? 'Minotaur Reckoner : les unités ne peuvent pas aller à la base'
          : null;
        const sd = s.showdown;
        const why2 = why || (sd && !(sd.fresh && sd.att === who && toZone === 'bf' && a.to.bf === sd.bf) ? 'un affrontement est en cours (passez ou résolvez-le d’abord)' : null);
        if (why2) return `Déplacement impossible : ${why2}. (Maj + glisser pour forcer)`;
        const inv = toZone === 'bf' && sd && sd.bf === a.to.bf ? s.bfs[a.to.bf].units[other(who)].filter(u => cd(s, u).name === 'Mageseeker Investigator').length : 0; // units moving together
        if (inv && !auto(s, who)) log(s, `↳ Mageseeker Investigator : ${W} paie ${inv} puissance pour cette unité de plus (à la main).`);
        else if (inv && !pay(s, who, { e: 0, p: Array(inv).fill(null) })) return `Mageseeker Investigator : il faut payer ${inv} puissance pour chaque unité après la première.`;
        if (toZone === 'bf' && gearAt(s, a.to.bf, other(who)).some(g => cd(s, g).name === 'Gravity Field')) { // "Opponents must pay 1 + 1 Power to move units here"
          if (!auto(s, who)) log(s, `↳ Gravity Field : ${W} paie 1 énergie et 1 puissance pour ce déplacement (à la main).`);
          else if (!pay(s, who, { e: 1, p: [null] })) return 'Gravity Field : il faut payer 1 énergie et 1 puissance pour aller sur ce champ de bataille.';
        }
      }
      f.arr.splice(f.i, 1);
      if (f.zone === 'chain') { // taken off the stack by hand (e.g. countered)
        delete c.cb;
        if (!s.chain.length && s.showdown) { s.showdown.focus = other(s.showdown.last || who); s.showdown.passes = 0; }
      }
      if (isToken(s, c) && !['base', 'bf'].includes(toZone)) { log(s, `Le jeton ${name(s, c)} quitte le jeu.`); detach(s, c); syncCtrl(s); return null; }
      if (['hand', 'main', 'runeDeck', 'trash', 'banish'].includes(toZone)) { detach(s, c); Object.assign(c, { ex: false, dmg: 0, buff: 0, tb: 0, st: false, emp: false }); }
      if (boardMove && !a.noExhaust && cd(s, c).type === 'Unit') c.ex = true;
      if (cd(s, c).type === 'Gear' && c.att && boardMove) c.att = null; // moving equipment on its own detaches it
      if (toZone !== 'hand') c.rev = false;
      if (HIDDEN_ZONES.includes(toZone) || toZone === 'hand') c.fd = false;
      if (a.fd != null) c.fd = !!a.fd;
      let idx = a.pos === 'bottom' ? dest.length : a.pos === 'top' ? 0 : Number.isInteger(a.index) ? Math.max(0, Math.min(a.index, dest.length)) : dest.length;
      dest.splice(idx, 0, c);
      const where = a.to.bf != null ? `le champ de bataille « ${s.bfs[a.to.bf].card ? name(s, s.bfs[a.to.bf].card) : a.to.bf + 1} »` : ZLABEL[toZone] + (a.to.p !== who ? ` de ${seatName(s, a.to.p)}` : '');
      const hidden = (f.zone === 'hand' || f.zone === 'hidden' || HIDDEN_ZONES.includes(f.zone)) && (toZone === 'hand' || HIDDEN_ZONES.includes(toZone) || c.fd);
      if (!(f.zone === toZone && f.p === (a.to.p || a.to.side) && f.bf === a.to.bf))
        log(s, `${W} déplace ${hidden ? 'une carte' : name(s, c)} vers ${where}${a.pos === 'bottom' ? ' (dessous)' : ''}.`);
      // a unit put onto the board from hand/deck without paying still enters exhausted
      if (['hand', 'main', 'champion', 'trash', 'banish', 'hidden'].includes(f.zone) && (toZone === 'base' || toZone === 'bf') && cd(s, c).type === 'Unit' && !R.entersReady(cd(s, c))) c.ex = true;
      syncCtrl(s);
      const sd0 = s.showdown;
      if (a.to.bf != null && f.bf !== a.to.bf && cd(s, c).type === 'Unit') arrive(s, a.to.bf, a.to.side, a.quiet);
      if (boardMove && cd(s, c).type === 'Unit') {
        if (f.zone === 'bf') leftBf(s, c, f.bf);
        trigger(s, c, 'move', f.p, a.to.bf != null ? a.to.bf : null);
        const mv = c.moves && c.moves.turn === s.turn ? c.moves : (c.moves = { turn: s.turn, n: 0 }); mv.n++;
        if (mv.n <= 3) trigger(s, c, 'move' + mv.n, f.p, a.to.bf != null ? a.to.bf : null);
        trigger(s, c, 'moveFrom', f.p, f.zone === 'bf' ? f.bf : null);
        // Stealthy Pursuer: "When a friendly unit moves from my location, I may be moved with it."
        const from = f.zone === 'bf' ? s.bfs[f.bf].units[f.p] : s.players[f.p].zones.base, dest = a.to.bf != null ? a.to.bf : 'base';
        for (const u of from.filter(u => u !== c && cd(s, u).name === 'Stealthy Pursuer'))
          (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'may', text: `Déplacer Stealthy Pursuer avec ${name(s, c)} ?`, fx: [{ who: 'self', kind: 'followMove', loc: dest }], by: f.p, card: 'Stealthy Pursuer', src: u.iid });
        if (a.to.bf != null && f.p) unitsEv(s, other(f.p), 'oppMoves', {}, u => bfOf(s, u) !== a.to.bf);
        if (sd0 && sd0 === s.showdown && sd0.bf === a.to.bf && combatAt(s, a.to.bf)) trigger(s, c, sd0.att === f.p ? 'attack' : 'defend', f.p, a.to.bf); // joins the combat (rule 464.2.c.3.a)
        if (!s.fxRun && s.fxQueue && s.fxQueue.length) runFx(s);
      }
      return null;
    }
    case 'play': return playCard(s, who, a);
    case 'chainPass': { // the opponent of the top stack item lets it resolve (AI: after deciding not to react)
      const top = s.chain && s.chain[s.chain.length - 1];
      if (!top) return 'La pile est vide';
      if (top.cb.by === who) return 'C’est votre propre carte';
      top.cb.seen = true;
      if (auto(s, who)) log(s, `${seatName(s, who)} ne réagit pas à ${name(s, top)}.`);
      else return resolveTop(s);
      return null;
    }
    case 'chainResolve': { // resolve the top stack item (its owner, once the opponent had the chance to react)
      const top = s.chain && s.chain[s.chain.length - 1];
      if (!top) return 'La pile est vide';
      if (top.cb.by !== who) return 'Ce sort n’est pas le vôtre : laissez-le résoudre (ou répondez).';
      if (!top.cb.seen && auto(s, other(who))) return `${seatName(s, other(who))} réfléchit à une réponse…`;
      if (a.apply === false) top.cb.apply = false;
      return resolveTop(s);
    }
    case 'pass': { // showdown: the player with focus passes; two passes in a row -> combat damage
      const sd = s.showdown;
      if (!sd) return 'Pas d’affrontement en cours';
      if (s.chain && s.chain.length) return 'Résolvez d’abord la pile';
      if (sd.focus !== who) return `C’est à ${seatName(s, sd.focus)} d’agir`;
      sd.passes++; sd.fresh = false;
      log(s, `${seatName(s, who)} passe.`);
      if (sd.passes >= 2) { closeShowdown(s); return null; }
      sd.focus = other(who);
      return null;
    }
    case 'revealTop': { // reveal the top N cards of my deck to both players, then put them back or recycle them (Predict prompt)
      if (s.pending) return 'Un choix est déjà en attente.';
      const n = Math.max(1, Math.min(10, Math.floor(Number(a.n)) || 1)), top = s.players[who].zones.main.slice(0, n);
      if (!top.length) return 'Votre deck est vide.';
      showCards(s, who, top, 'Révélation');
      log(s, `${W} révèle ${top.length > 1 ? `les ${top.length} cartes` : 'la carte'} du dessus de son deck : ${top.map(c => name(s, c)).join(', ')}.`);
      s.pending = { kind: 'predict', to: who, n: top.length, by: who, card: 'Révélation', cards: top.map(c => c.iid) };
      return null;
    }
    case 'look': { // look at the top N cards of my deck (Predict from a battlefield, etc.): recycle any of them
      if (s.pending) return 'Un choix est déjà en attente.';
      const n = Math.max(1, Math.min(10, Math.floor(Number(a.n)) || 1)), top = s.players[who].zones.main.slice(0, n);
      if (!top.length) return 'Votre deck est vide.';
      s.pending = { kind: 'predict', to: who, n: top.length, by: who, card: 'Prédiction', cards: top.map(c => c.iid) };
      log(s, `${W} regarde ${top.length > 1 ? `les ${top.length} cartes` : 'la carte'} du dessus de son deck.`);
      return null;
    }
    case 'hide': { // [Hidden] (rule 811): pay 1 Power (any) to put the card face down at a battlefield you control
      const f = find(s, a.iid), bf = s.bfs[a.bf];
      if (!f || !['hand', 'champion'].includes(f.zone) || f.p !== who) return 'carte introuvable';
      const d = cd(s, f.c);
      if (!R.kw(d.text).hidden) return `${d.name} n’a pas [Hidden]`;
      if (s.active !== who) return 'On cache une carte pendant son tour.';
      if (bf && bf.ctrl !== who && !auto(s, who) && bf.units[who].length && !bf.units[other(who)].length) { bf.ctrl = who; log(s, `${W} contrôle ${bf.card ? name(s, bf.card) : 'le champ de bataille'}.`); }
      if (!bf || bf.ctrl !== who) return 'Il faut contrôler ce champ de bataille (y avoir vos unités) pour y cacher une carte.';
      bf.hidden = bf.hidden || [];
      if (bf.hidden.length >= (bfName(s, a.bf) === 'Bandle Tree' ? 2 : 1) + (gearAt(s, a.bf, who).some(g => cd(s, g).name === 'Bushwhack Trap') ? 1 : 0)) return bfName(s, a.bf) === 'Bandle Tree' ? 'Bandle Tree : deux cartes cachées au plus.' : 'Il y a déjà une carte cachée sur ce champ de bataille.';
      const freeHide = s.freeHide && s.freeHide.p === who && s.freeHide.turn === s.turn;
      const teemo = legendOf(s, who) && cd(s, legendOf(s, who)).name === 'Teemo, Swift Scout';
      if (auto(s, who) && !freeHide && !(teemo && pay(s, who, { e: 1, p: [] })) && !pay(s, who, { e: 0, p: [null] })) return 'Cacher coûte 1 puissance (n’importe quel domaine) : recyclez une rune.';
      f.arr.splice(f.i, 1);
      Object.assign(f.c, { fd: true, ex: false, hidT: s.turn, owner: f.c.owner });
      bf.hidden.push(f.c);
      log(s, `${W} cache une carte face cachée sur ${bf.card ? name(s, bf.card) : 'un champ de bataille'} (jouable gratuitement dès le tour suivant).`);
      bfTrigger(s, a.bf, 'hide', who);
      unitsEv(s, who, 'hide');
      return null;
    }
    case 'equip': { // [Equip] cost: attach an Equipment you control to a unit you control
      const g = find(s, a.iid), u = find(s, a.unit);
      if (!g || !u || g.zone !== 'base' || g.p !== who || cd(s, g.c).type !== 'Gear') return 'équipement introuvable'; // Weaponmaster units mention [Equip] too
      if (!['base', 'bf'].includes(u.zone) || u.p !== who || cd(s, u.c).type !== 'Unit') return 'Choisissez une de vos unités';
      let cost = R.kwCost(cd(s, g.c).text, 'Equip') || { e: 0, p: [] };
      if (cd(s, g.c).name === 'Hextech Gauntlets') cost = { ...cost, e: Math.max(0, cost.e - hp(s, u.c)) };
      const err = kwPay(s, who, g.c, 'Equip', cost, a.pay); if (err) return err;
      if (!['base', 'bf'].includes((find(s, a.unit) || {}).zone)) return null; // the unit itself paid the cost
      if (cost.e) legendTrigger(s, who, 'activate', { cost: cost.e }); // [Equip] is an activated ability too (Nasus, Curator of the Sands)
      g.c.att = u.c.iid; attached(s, who, g.c, u.c); trigger(s, u.c, 'attach', who, bfIdx(s, u.c));
      log(s, `${W} équipe ${name(s, u.c)} de ${name(s, g.c)} (+${cd(s, g.c).might || 0} force).`);
      return null;
    }
    case 'activate': { // "<cost>, :rb_exhaust:: <effect>" of a unit, gear or legend you control
      const f = find(s, a.iid);
      if (!f || !['base', 'bf', 'legend'].includes(f.zone) || f.p !== who) return 'carte introuvable';
      const d = cd(s, f.c), ab = R.abilities(d)[a.k || 0], pl = s.players[who];
      if (!ab) return `${d.name} n’a pas de capacité à activer`;
      if (f.c.ex && !ab.noEx) return `${d.name} est épuisé : redressez-le d’abord.`;
      if (ab.payOther === 'discard1' && !pl.zones.hand.length) return 'Il faut une carte en main à défausser.';
      if (ab.once && (s.abUsed || {})[f.c.iid + '@' + ab.i] === s.turn) return `${d.name} : une seule fois par tour.`;
      if (ab.payOther === 'recycle1' && !pl.zones.trash.length) return 'Il faut une carte dans votre défausse à recycler.';
      if (ab.level && (pl.xp || 0) < ab.level) return `Capacité disponible à partir de ${ab.level} XP.`;
      if (ab.spendBuff && !(f.c.buff > 0)) return `${d.name} n’a pas de buff à dépenser.`;
      const blk = abilityBlocked(s, who, f.c, ab); if (blk) return blk;
      let abCost = abilityCost(s, who, ab);
      const pilt = d.type === 'Gear' && abCost.e > 0 && ctrlNamed(s, who, 'Piltovan Forge') && (s.pilt || {})[who] !== s.turn;
      if (pilt) abCost = { ...abCost, e: abCost.e - 1 };
      const busy = (s.chain && s.chain.length) || s.showdown;
      if (s.chain && s.chain.length && !ab.reaction) return 'Seules les capacités [Reaction] répondent à la pile.';
      if (!ab.reaction && !(ab.action && (who === s.active || s.showdown)) && (who !== s.active || busy)) return 'Cette capacité s’active pendant votre tour, hors affrontement.';
      if (auto(s, who)) {
        if (ab.xp && (pl.xp || 0) < ab.xp) return `Il faut ${ab.xp} XP.`;
        if ((abCost.e || abCost.p.length) && !withPool(s, who, d.type === 'Unit' ? ['unit'] : d.type === 'Gear' ? ['gear'] : [], () => pay(s, who, abCost))) return `Pas assez de runes (${costText(abCost)}).`;
      } else if (abCost.e || abCost.p.length) poolPay(s, who, abCost);
      if (pilt) { (s.pilt || (s.pilt = {}))[who] = s.turn; log(s, `Piltovan Forge : la capacité de ${d.name} coûte 1 énergie de moins.`); }
      if (ab.xp) pl.xp = Math.max(0, (pl.xp || 0) - ab.xp);
      if (!ab.noEx) f.c.ex = true; else (s.abUsed || (s.abUsed = {}))[f.c.iid + '@' + ab.i] = s.turn;
      if (ab.disemp) f.c.emp = false;
      if (ab.spendBuff) { f.c.buff = 0; log(s, `${W} dépense le buff de ${name(s, f.c)}.`); buffSpent(s, who, 1); }
      if (ab.once) (s.abUsed || (s.abUsed = {}))[f.c.iid + '@' + ab.i] = s.turn;
      if (d.type === 'Gear') for (const u of unitsOf(s, who).filter(u => cd(s, u).name === 'Prize of Progress')) { u.tb = (u.tb || 0) + 1; log(s, `${name(s, u)} gagne +1 force ce tour.`); }
      if (ab.payOther === 'recycle1') { pl.zones.main.push(pl.zones.trash.pop()); log(s, `${W} recycle 1 carte de sa défausse (coût de ${d.name}).`); recycled(s, who, 1); }
      if (abCost.e) legendTrigger(s, who, 'activate', { cost: abCost.e });
      log(s, `⚡ ${W} active ${d.name} : ${ab.text.replace(/:rb_energy_(\d+):/g, '$1 énergie').replace(/:rb_rune_rainbow:/g, '1 puissance au choix').replace(/:rb_rune_(\w+):/g, '1 puissance $1').replace(/:rb_might:/g, 'force')}`);
      const tg = (Array.isArray(a.targets) ? a.targets : []).filter(id => typeof id === 'string' && find(s, id));
      (s.fxPre || (s.fxPre = {}))[f.c.iid] = tg;
      if (tg.length) (s.fxDeclared || (s.fxDeclared = {}))[f.c.iid] = true;
      s.fxQueue = [...(s.fxQueue || []), ...(ab.payOther === 'discard1' ? [{ who: 'self', kind: 'discard', n: 1 }] : []), ...ab.fx].map(e => e.by ? e : ({ ...e, by: who, card: d.name, src: f.c.iid, bfAt: f.zone === 'bf' ? f.bf : null, preBf: a.bf }));
      if (ab.kill) { kill(s, f); syncCtrl(s); }
      runFx(s);
      return null;
    }
    case 'unequip': { const g = find(s, a.iid); if (!g) return 'carte introuvable'; g.c.att = null; log(s, `${W} détache ${name(s, g.c)}.`); return null; }
    case 'bfAbility': { // Black Market, Gardens of Becoming (one of my units there), Forge of the Fluft (my legend)
      const b = s.bfs[a.bf]; if (!b || !b.card) return 'champ de bataille inconnu';
      const n = bfName(s, a.bf);
      if (who !== s.active || (s.chain && s.chain.length) || s.showdown) return 'Cette capacité s’utilise pendant votre tour, hors pile et affrontement.';
      if (n === 'Black Market') {
        const u = b.used || (b.used = {}); if (u[who] === s.turn) return 'Black Market : une fois par tour.';
        if (!charge(s, who, { e: 0, p: [null, null] })) return 'Black Market : il faut 2 puissance (au choix).';
        u[who] = s.turn; const k = draw(s, who, 1); log(s, `${W} utilise Black Market (2 puissance) : pioche ${k}.`); return null;
      }
      if (n === 'Gardens of Becoming') {
        const f = find(s, a.iid);
        if (!f || f.zone !== 'bf' || f.bf !== a.bf || f.p !== who || cd(s, f.c).type !== 'Unit') return 'Choisissez une de vos unités sur Gardens of Becoming.';
        if (f.c.ex) return `${name(s, f.c)} est épuisé.`;
        f.c.ex = true; s.players[who].xp = (s.players[who].xp || 0) + 1; log(s, `${name(s, f.c)} s’épuise : ${W} gagne 1 XP (Gardens of Becoming).`); return null;
      }
      if (n === 'Forge of the Fluft') {
        if (b.ctrl !== who) return 'Il faut contrôler Forge of the Fluft.';
        const L = legendOf(s, who); if (!L || L.ex) return 'Votre légende doit être prête.';
        if (!s.players[who].zones.base.some(g => cd(s, g).type === 'Gear' && /\[Equip\]/.test(cd(s, g).text || ''))) return 'Aucun équipement à attacher.';
        if (!unitsOf(s, who).length) return 'Aucune unité à équiper.';
        L.ex = true; log(s, `${W} épuise sa légende (Forge of the Fluft) : un équipement est attaché à une de ses unités.`);
        s.fxQueue = [{ who: 'self', kind: 'target', op: 'mark', side: 'friendly', by: who, card: 'Forge of the Fluft', src: b.card.iid, bfAt: a.bf }, { who: 'self', kind: 'equipBest', free: true, useMark: true, by: who, card: 'Forge of the Fluft' }, ...(s.fxQueue || [])];
        runFx(s); return null;
      }
      return 'Ce champ de bataille n’a pas de capacité à utiliser.';
    }
    case 'empower': { // [Empower] cost: the permanent becomes Empowered (its [Empowered] text applies)
      const f = find(s, a.iid); if (!f) return 'carte introuvable';
      const kayle = cd(s, f.c).name === 'Kayle, Justified' && f.c.emp && (f.c.empN || 1) < 3; // "I can be [Empowered] up to three times"
      if (f.c.emp && !kayle) { f.c.emp = false; f.c.empN = 0; log(s, `${name(s, f.c)} n’est plus Empowered.`); return null; }
      const cost = empCost(s, who, f), err = kwPay(s, who, f.c, 'Empower', cost, a.pay); if (err) return err;
      if (cost.e) legendTrigger(s, who, 'activate', { cost: cost.e }); // [Empower] is an activated ability (Nasus, Curator of the Sands)
      if (kayle) { f.c.empN = (f.c.empN || 1) + 1; log(s, `${W} rend ${name(s, f.c)} Empowered une fois de plus (${f.c.empN} fois).`); return null; }
      log(s, `${W} rend ${name(s, f.c)} Empowered.`); empower(s, who, f.c);
      if (f.zone !== 'legend') legendTrigger(s, who, 'empowerOther');
      return null;
    }
    case 'dominus': { // Dominus: "Pay 2 Power: Ready me." until the end of the turn (no exhaust: usable again)
      const f = find(s, a.iid);
      if (!f || f.p !== who || f.c.dom !== s.turn || !['base', 'bf'].includes(f.zone)) return 'Cette unité n’a pas la capacité de Dominus ce tour';
      if (who !== s.active || (s.chain && s.chain.length) || s.showdown) return 'Cette capacité s’active pendant votre tour, hors affrontement.';
      if (!f.c.ex) return `${name(s, f.c)} est déjà prêt.`;
      if (!charge(s, who, { e: 0, p: [null, null] })) return 'Pas assez de runes (2 puissance).';
      f.c.ex = false; log(s, `${W} paie 2 puissance : ${name(s, f.c)} se redresse (Dominus).`);
      return null;
    }
    case 'gold': { // Gold token: kill this, exhaust: add 1 Power of any domain
      const f = find(s, a.iid); if (!f || f.p !== who || name(s, f.c) !== 'Gold') return 'jeton Gold introuvable';
      if (f.c.ex) return 'Ce Gold est épuisé';
      f.arr.splice(f.i, 1);
      const pl = s.players[who]; (pl.pool || (pl.pool = newPool())).p.push('any');
      if (legendOf(s, who) && cd(s, legendOf(s, who)).name === 'Renata Glasc, Chem-Baroness' && pl.score >= s.winScore - 3) { pl.pool.e += 1; log(s, `Renata : le Gold ajoute aussi 1 énergie.`); }
      log(s, `${W} utilise un Gold : +1 puissance (n’importe quel domaine) en réserve.`);
      return null;
    }
    case 'resolve': { // answer a prompt (discard / sacrifice / buff / target / battlefield / predict)
      const q = s.pending;
      if (!q) return 'Rien à résoudre';
      if (who !== q.to) return `C’est à ${seatName(s, q.to)} de choisir`;
      const ids = [...new Set(a.iids || [])];
      if (q.kind === 'pick') {
        if (ids.length > 1 || ids.some(id => !q.cards.includes(id))) return 'Choisissez une des cartes proposées';
        const e = q.fx, z = s.players[q.to].zones, W2 = seatName(s, q.to);
        if (e.must && !ids.length) return 'Choisissez une carte';
        s.pending = null;
        const src = e.from === 'oppHand' ? s.players[other(q.to)].zones.hand : e.from === 'oppTrash' || (e.from === 'anyTrash' && !z.trash.some(x => x.iid === ids[0])) ? s.players[other(q.to)].zones.trash : e.from === 'top' ? z.main : e.from === 'hand' ? z.hand : e.from === 'banish' ? z.banish : z.trash, c = ids[0] ? src.find(x => x.iid === ids[0]) : null;
        const recycle = keep => {
          if (e.from !== 'top') return;
          const rest = z.main.filter(x => q.top.includes(x.iid) && x !== keep);
          z.main = z.main.filter(x => !rest.includes(x)).concat(e.restTo ? [] : rest);
          if (e.restTo === 'banish') z.banish.unshift(...rest);
          if (e.restTo === 'trash') for (const x of rest) toTrash(s, x);
          if (e.restTo === 'hand') { z.hand.push(...rest); if (rest.length) log(s, `${W2} pioche ${rest.length} carte${rest.length > 1 ? 's' : ''} (${q.card}).`); }
        };
        recycle(c); // "recycle the rest" before the chosen card resolves (its own effects may draw)
        if (!c) log(s, `${W2} ne prend aucune carte (${q.card}).`);
        else if (e.then === 'toDeck') { src.splice(src.indexOf(c), 1); z.main.push(c); log(s, `${W2} met une carte de sa main sous son deck (${q.card}).`); }
        else if (e.then === 'recycleOwn') { src.splice(src.indexOf(c), 1); z.main.push(c); log(s, `${W2} recycle ${name(s, c)} (${q.card}).`); recycled(s, q.to, 1); }
        else if (e.then === 'banish') { src.splice(src.indexOf(c), 1); s.players[c.owner].zones.banish.unshift(c); log(s, `${W2} bannit ${name(s, c)} (${q.card}).`); if (c.owner === q.to) legendTrigger(s, q.to, 'banishOwn'); }
        else if (e.then === 'discardDraw') { const o = c.owner; src.splice(src.indexOf(c), 1); c.rev = false; toTrash(s, c); discarded(s, o, [c]); const k = draw(s, o, 1); log(s, `${seatName(s, o)} défausse ${name(s, c)} et pioche ${k} (${q.card}).`); }
        else if (e.then === 'asheBanish') { src.splice(src.indexOf(c), 1); c.rev = false; c.ashe = true; s.players[c.owner].zones.banish.unshift(c); log(s, `${name(s, c)} est banni de la main de ${seatName(s, c.owner)} jusqu'à ce qu'il tienne un champ de bataille (${q.card}).`); }
        else if (e.then === 'oppPlayStun') { // Bone Skewer: they play it there for free, then it is stunned
          for (const x of src) x.rev = false;
          const err = s.bfs[e.bfAt] ? playCard(s, c.owner, { type: 'play', iid: c.iid, to: { bf: e.bfAt } }, { fx: true, free: true, anyBf: true, how: ` grâce à ${q.card}` }) : 'champ de bataille introuvable';
          if (err) log(s, `${name(s, c)} ne peut pas être joué : ${err}`);
          else { const f2 = find(s, c.iid); if (f2) { f2.c.st = true; log(s, `${name(s, c)} est étourdi (${q.card}).`); } }
        }
        else if (e.then === 'recycle' || e.then === 'discard') { // Sabotage, Mindsplitter: a card of the opponent's hand
          src.splice(src.indexOf(c), 1); c.rev = false;
          if (e.then === 'recycle') { s.players[c.owner].zones.main.push(c); log(s, `${W2} recycle ${name(s, c)} de la main adverse (${q.card}).`); recycled(s, q.to, 1); }
          else { toTrash(s, c); log(s, `${seatName(s, c.owner)} défausse ${name(s, c)} (${q.card}).`); discarded(s, c.owner, [c]); }
        }
        else if (e.then === 'hand') { const arr = e.from === 'top' ? z.main : e.from === 'hand' ? z.hand : e.from === 'banish' ? z.banish : z.trash; /* z.main was rebuilt by recycle() */ arr.splice(arr.indexOf(c), 1); z.hand.push(c); if (/reveal/i.test((Object.values(s.cd).find(x => x.name === q.card) || {}).text || '')) c.rev = true; log(s, `${W2} prend ${name(s, c)} en main (${q.card}).`); if (e.petBuff && (cd(s, c).tags || []).some(t => R.PETS.includes(t))) (s.fxQueue || (s.fxQueue = [])).unshift({ who: 'self', kind: 'buff', by: q.to, card: q.card, src: e.src }); }
        else {
          const ctl = e.here && e.bfAt != null && s.bfs[e.bfAt] ? e.bfAt : e.toCtrlBf ? s.bfs.findIndex(b => b.ctrl === q.to) : -1;
          const err = playCard(s, q.to, { type: 'play', iid: c.iid, ...(ctl >= 0 && cd(s, c).type === 'Unit' ? { to: { bf: ctl } } : {}) }, { fx: true, free: !['playPaid', 'playDisc'].includes(e.then), discE: e.then === 'playDisc' ? e.disc : 0, powerOnly: !!e.payPower, recycle: !!e.recycle, how: ` grâce à ${q.card}` });
          if (err) { log(s, `${W2} ne peut pas jouer ${name(s, c)} : ${err}`); if (e.from === 'top') recycle(null); }
          else if (e.attachSrc) { const g = find(s, c.iid), u = find(s, e.src); if (g && u && g.zone === 'base') { g.c.att = u.c.iid; log(s, `${name(s, g.c)} est attaché à ${name(s, u.c)} (${q.card}).`); } }
          else if (e.thenEmp && (cd(s, c).text || '').includes('[Empower]')) empower(s, q.to, c, q.card);
        }
        runFx(s);
        return null;
      }
      if (q.kind === 'mode') {
        const ms = [...new Set((a.modes || []).map(Number))];
        if (ms.length !== q.n || ms.some(i => !q.opts.some(o => o.i === i))) return `Choisissez ${q.n > 1 ? q.n + ' effets' : 'un effet'}`;
        const e = q.fx; s.pending = null;
        const used = (s.modeUsed || (s.modeUsed = {}))[e.src] || (s.modeUsed[e.src] = []); used.push(...ms);
        if (e.turnUnique) { const mt = (s.modeTurn || (s.modeTurn = {}))[e.src]; if (!mt || mt.turn !== s.turn) s.modeTurn[e.src] = { turn: s.turn, ids: [] }; s.modeTurn[e.src].ids.push(...ms); }
        log(s, `${seatName(s, q.to)} choisit : ${ms.map(i => e.opts[i].label).join(' + ')} (${q.card}).`);
        s.fxQueue = [...ms.flatMap(i => e.opts[i].fx.map(x => ({ ...x, by: e.by, card: e.card, src: e.src, bfAt: e.bfAt, preBf: e.preBf }))), ...(s.fxQueue || [])];
        runFx(s);
        return null;
      }
      if (q.kind === 'confirm') {
        const e = q.fx;
        if (a.yes && e.pay && !pay(s, q.to, e.pay)) return `Pas assez de runes (${costText(e.pay)}).`;
        if (a.yes && e.exMe) { const f = e.src && find(s, e.src); if (f) f.c.ex = true; }
        s.pending = null;
        log(s, `${seatName(s, q.to)} ${a.yes ? 'utilise' : 'n’utilise pas'} ${q.card}${a.yes && e.pay && auto(s, q.to) ? ` (paie ${costText(e.pay)})` : ''}.`);
        const then = a.yes ? e.fx : e.elseFx || [];
        if (then.length) s.fxQueue = [...then.map(x => ({ ...x, by: e.by, card: e.card, src: e.src, bfAt: e.bfAt, ctxIid: e.ctxIid })), ...(s.fxQueue || [])];
        runFx(s);
        return null;
      }
      if (q.kind === 'predict') {
        if (ids.some(id => !q.cards.includes(id))) return 'Carte introuvable';
        const z = s.players[q.to].zones;
        const order = Array.isArray(a.order) && a.order.length === q.cards.length && q.cards.every(id => a.order.includes(id)) ? a.order : q.cards;
        const taken = order.map(id => z.main.findIndex(c => c.iid === id)).filter(i => i >= 0).sort((x, y) => y - x).map(i => z.main.splice(i, 1)[0]);
        const byId = id => taken.find(c => c.iid === id);
        z.main.unshift(...order.filter(id => !ids.includes(id)).map(byId).filter(Boolean));
        z.main.push(...order.filter(id => ids.includes(id)).map(byId).filter(Boolean));
        log(s, `${seatName(s, q.to)} ${ids.length ? `recycle ${ids.length} carte${ids.length > 1 ? 's' : ''} sous son deck` : 'garde la carte du dessus'} (${q.card}).`);
      } else if (q.kind === 'bf') {
        if (!q.opts.includes(a.bf)) return 'Choisissez un champ de bataille';
        s.pending = null; bfEffect(s, q.fx, a.bf, q.to);
      } else if (q.kind === 'assign') { // combat damage: the kill order chosen (empty: the cheapest kills first)
        if (ids.some(id => !q.opts.includes(id))) return 'Choisissez des unités ennemies de ce combat';
        const fw = s.fightWait; s.pending = null;
        if (ids.length) log(s, `${seatName(s, q.to)} vise d’abord ${ids.map(id => name(s, find(s, id).c)).join(', puis ')}.`);
        if (fw) {
          fw.ord[q.to] = ids;
          act(s, { type: 'fight', bf: fw.bf }, fw.att);
          if (!s.fightWait) { if (fw.then === 'next') nextShowdown(s); else if (fw.then === 'endTurn') act(s, { type: 'endTurn' }, s.active); }
        }
      } else if (q.kind === 'target' && q.opt && !ids.length) log(s, `${seatName(s, q.to)} ne choisit pas de cible (${q.card}).`);
      else if (ids.length !== q.n) return `Choisissez ${q.n} carte${q.n > 1 ? 's' : ''}`;
      else if (q.kind === 'target') {
        if (!q.opts.includes(ids[0])) return 'Cible invalide';
        s.pending = null; applyTarget(s, q.fx, ids[0], q.to);
      } else if (q.kind === 'discard') {
        const hand = s.players[q.to].zones.hand;
        const picked = ids.map(id => hand.find(c => c.iid === id));
        if (picked.some(c => !c)) return 'Carte introuvable dans la main';
        for (const c of picked) { hand.splice(hand.indexOf(c), 1); toTrash(s, c); }
        log(s, `${seatName(s, q.to)} défausse ${picked.map(c => name(s, c)).join(', ')} (${q.card}).`);
        discarded(s, q.to, picked);
        if (q.then === 'hwei') hwei(s, q.to, picked[0], q);
        if (q.then === 'store') s.fxStore = cd(s, picked[0]).energy || 0; // Get Excited!
      } else {
        const f = find(s, ids[0]);
        if (!f || !(f.zone === 'base' || f.zone === 'bf') || f.p !== q.to) return 'Choisissez une de vos unités';
        if (q.kind === 'buff') { if (q.opts && !q.opts.includes(f.c.iid)) return 'Choisissez une autre unité'; if (f.c.iid === q.exclude) return 'Choisissez une autre unité'; if (q.exOnly && !f.c.ex) return 'Choisissez une unité épuisée'; buff(s, f.c); }
        else { if (q.bf != null && !(f.zone === 'bf' && f.bf === q.bf)) return 'Choisissez une unité sur ce champ de bataille'; kill(s, f); syncCtrl(s); }
      }
      if (s.pending === q) s.pending = null; // a new prompt opened by the effect (where a moved unit goes) stays
      runFx(s);
      return null;
    }
    case 'damage': { // damage with automatic death check
      const f = find(s, a.iid); if (!f || f.isBf) return 'carte introuvable';
      hurt(s, f.c, Number(a.n) || 0);
      log(s, `${W} inflige ${a.n} à ${name(s, f.c)}.`);
      if (f.c.dmg >= lethal(s, f.c)) { kill(s, f); syncCtrl(s); }
      return null;
    }
    case 'token': { // create token(s) by hand: {name, n, ready, to:{bf}|undefined}
      const n = Math.max(1, Math.min(10, Number(a.n) || 1));
      const bf = a.to && a.to.bf != null ? a.to.bf : null;
      return makeTokens(s, who, { name: String(a.name || ''), n, ready: !!a.ready }, bf) ? null : 'Jeton inconnu';
    }
    case 'duel': {
      const f = find(s, a.iid), g = find(s, a.target);
      if (!f || !g || !['base', 'bf'].includes(f.zone) || !['base', 'bf'].includes(g.zone)) return 'unités introuvables';
      duel(s, f, g);
      return null;
    }
    case 'buff': { const f = find(s, a.iid); if (!f) return 'carte introuvable'; buff(s, f.c); return null; }
    case 'kill': { const f = find(s, a.iid); if (!f || f.isBf) return 'carte introuvable'; kill(s, f); syncCtrl(s); return null; }
    case 'stun': { const f = find(s, a.iid); if (!f) return 'carte introuvable'; f.c.st = !f.c.st; log(s, `${W} ${f.c.st ? 'étourdit' : 'retire l’étourdissement de'} ${name(s, f.c)}.`); return null; }
    case 'tbuff': { const f = find(s, a.iid); if (!f) return 'carte introuvable'; f.c.tb = (f.c.tb || 0) + (Number(a.n) || 0); log(s, `${name(s, f.c)} gagne +${a.n} force ce tour.`); return null; }
    case 'fight': { // resolve combat at a battlefield; attacker = player who arrived (a.att) or acting player
      const bf = s.bfs[a.bf]; if (!bf) return 'champ de bataille inconnu';
      const fw = s.fightWait && s.fightWait.bf === a.bf ? s.fightWait : null; // resumed once the players chose their kills
      if (s.showdown && s.showdown.bf === a.bf) s.showdown = null; // forced resolution closes the showdown
      const att = fw ? fw.att : a.att || who, def = other(att);
      const A = bf.units[att], D = bf.units[def];
      const isU = c => cd(s, c).type === 'Unit', ctrl0 = bf.ctrl;
      if (!A.some(isU) || !D.some(isU)) { s.fightWait = null; return 'Il faut des unités des deux côtés'; }
      // [Disarm N]: when attacking, an enemy unit here gets -N Might this turn (the strongest one)
      if (!fw) for (const c of A.filter(isU)) {
        const n = auto(s, att) && kwOf(s, c).disarm, t = n && D.filter(isU).sort((x, y) => hp(s, y, 'd') - hp(s, x, 'd'))[0];
        if (t) { t.tb = (t.tb || 0) - n; log(s, `${name(s, c)} désarme ${name(s, t)} (−${n} force ce tour).`); }
      }
      // combat damage (rule 465): each side assigns its total Might; Tank first, Backline last, stunned units deal none
      const vile = c => { const mine = A.includes(c); return (mine ? D : A).some(u => cd(s, u).name === 'Vilemaw' && hp(s, c, mine ? 'a' : 'd') < hp(s, u, mine ? 'd' : 'a')); }; // "Enemy units here with less Might than me don't deal combat damage"
      const wrap = c => { const k = kwOf(s, c); return { c, dmg: c.dmg || 0, stun: !!c.st || !!k.noDmg || vile(c), tank: k.tank || !!c.tt, backline: k.backline || !!k.last }; };
      const surf = side => side.some(u => isU(u) && cd(s, u).name === 'Dune Surfer'); // "You ignore [Tank] while assigning combat damage here"
      const WA = A.filter(isU).map(wrap).map(u => (surf(D) ? { ...u, tank: false } : u)), WD = D.filter(isU).map(wrap).map(u => (surf(A) ? { ...u, tank: false } : u));
      const inFight = [...A, ...D].filter(isU);
      const before = { a: WA.filter(u => !u.stun).reduce((t, u) => t + hp(s, u.c, 'a'), 0), d: WD.filter(u => !u.stun).reduce((t, u) => t + hp(s, u.c, 'd'), 0) };
      s.excess = { turn: s.turn, bf: a.bf, p: att, n: Math.max(0, before.a - WD.reduce((t, u) => t + Math.max(0, lethal(s, u.c) - u.dmg), 0)) };
      // each player chooses which enemy units take their damage (rule 465), when the order changes who dies:
      // the attacker first, then the defender. The fight waits on the prompt and resumes here
      const fwo = fw || { bf: a.bf, att, ord: {} };
      for (const [P, n, W] of [[att, before.a, WD], [def, before.d, WA]]) {
        if (fwo.ord[P] || !dmgChoice(s, n, W)) continue;
        s.fightWait = fwo;
        s.pending = { kind: 'assign', to: P, n, bf: a.bf, card: 'Combat', opts: W.map(u => u.c.iid),
          need: Object.fromEntries(W.map(u => [u.c.iid, Math.max(0, lethal(s, u.c) - u.dmg)])), tank: W.filter(u => u.tank).map(u => u.c.iid), backline: W.filter(u => u.backline).map(u => u.c.iid) };
        log(s, `${seatName(s, P)} répartit ses ${n} dégâts de combat : choisissez quelles unités ennemies détruire.`);
        return null;
      }
      s.fightWait = null;
      const { deadA, deadD } = R.combat(WA, WD, u => hp(s, u.c, 'a'), u => hp(s, u.c, 'd'), fwo.ord[att], fwo.ord[def]);
      const saved = new Set();
      s.fighting = a.bf;
      for (const u of [...WA, ...WD]) {
        const took = u.dmg - (u.c.dmg || 0);
        if (took > 0 && noHurt(s, u.c)) { u.dmg = u.c.dmg || 0; saved.add(u); log(s, `${name(s, u.c)} ne subit pas de dégâts.`); continue; }
        if (took > 0 && (u.c.prevent === s.turn || u.c.dbl === s.turn)) { u.dmg = u.c.dmg || 0; hurt(s, u.c, took); if (u.c.dmg < lethal(s, u.c)) saved.add(u); continue; }
        if (took > 0) u.c.hurtT = s.turn;
        u.c.dmg = u.dmg;
      }
      log(s, `⚔ Combat sur ${bf.card ? name(s, bf.card) : 'le champ de bataille'} : ${seatName(s, att)} (${before.a}) contre ${seatName(s, def)} (${before.d}).`);
      for (const u of [...deadA, ...deadD]) { if (saved.has(u)) continue; const g = find(s, u.c.iid); if (g) kill(s, g); }
      for (const u of [...WA, ...WD]) if (u.dmg > 0 && (s.decree === s.turn || u.c.doom === s.turn)) { const g = find(s, u.c.iid); if (g && ['bf', 'base'].includes(g.zone)) kill(s, g); }
      s.fighting = null;
      for (const c of [...A, ...D]) c.dmg = 0; // combat cleanup heals all units
      // the side left alone after combat wins it: its legend and its units ("When I win a combat") trigger
      const won = A.some(isU) && !D.some(isU) ? att : D.some(isU) && !A.some(isU) ? def : null;
      if (won) { legendTrigger(s, won, 'winCombat', { bf: a.bf }); for (const g of gearAt(s, a.bf, won).slice()) deployTrigger(s, g, 'win', won, a.bf); for (const c of bf.units[won].filter(isU)) { trigger(s, c, 'winCombat', won, a.bf); trigger(s, c, 'firstWin', won, a.bf); if (c.winXp && c.winXp.turn === s.turn) (s.fxQueue || (s.fxQueue = [])).push({ who: 'self', kind: 'xp', n: c.winXp.n, by: c.winXp.p, card: 'Grim Resolve' }); } }
      if (A.some(isU) && !D.some(isU)) { syncCtrl(s); conquer(s, a.bf, att, ctrl0 == null); }
      else if (A.length && D.length) { // attackers survive but don't win: recalled to base
        for (const c of A.splice(0)) s.players[att].zones.base.push(c);
        log(s, `Les attaquants survivants retournent à la base.`);
        if (s.players[att].zones.base.some(g => cd(s, g).name === 'Symbol of the Solari')) { // "If a combat where you are the attacker ends in a tie, recall ALL units instead."
          for (const c of D.splice(0)) s.players[def].zones.base.push(c);
          log(s, `Symbol of the Solari : les défenseurs retournent aussi à leur base.`);
        }
        bf.ctrl = def;
      } else if (D.length) bf.ctrl = def;
      else bf.ctrl = null;
      syncCtrl(s); // a battlefield lost in the fight: the hidden cards there are discarded
      for (const c of inFight) { const g = find(s, c.iid); if (g && g.p && ['bf', 'base'].includes(g.zone) && R.triggerFx(cd(s, c), 'combatEnd').length) trigger(s, c, 'combatEnd', g.p, g.zone === 'bf' ? g.bf : null); } // Affectionate Poro, Mournful Witness
      if (!s.fxRun && s.fxQueue && s.fxQueue.length) runFx(s);
      return null;
    }
    case 'exhaust': {
      const f = find(s, a.iid); if (!f) return 'carte introuvable';
      const was = f.c.ex;
      f.c.ex = a.value != null ? !!a.value : !f.c.ex;
      // exhausting your own rune by hand adds 1 energy to your pool (readying it takes it back)
      const pool = f.zone === 'runes' && f.p === who && auto(s, who) && s.players[who].pool;
      if (pool && f.c.ex !== was) pool.e = Math.max(0, pool.e + (f.c.ex ? 1 : -1));
      log(s, `${W} ${f.c.ex ? 'épuise' : 'redresse'} ${f.c.fd ? 'une carte' : name(s, f.c)}${pool && f.c.ex ? ` (+1 énergie, réserve ${pool.e})` : ''}.`);
      return null;
    }
    case 'flip': {
      const f = find(s, a.iid); if (!f) return 'carte introuvable';
      f.c.fd = !f.c.fd;
      log(s, `${W} retourne ${f.c.fd ? 'une carte face cachée' : name(s, f.c) + ' face visible'}.`);
      return null;
    }
    case 'reveal': {
      const f = find(s, a.iid); if (!f) return 'carte introuvable';
      f.c.rev = !f.c.rev;
      if (f.c.rev) log(s, `${W} révèle ${name(s, f.c)} depuis sa main.`);
      return null;
    }
    case 'counter': {
      const f = find(s, a.iid); if (!f) return 'carte introuvable';
      const k = a.key === 'buff' ? 'buff' : 'dmg';
      f.c[k] = Math.max(k === 'buff' ? -99 : 0, f.c[k] + (Number(a.delta) || 0));
      return null;
    }
    case 'clearDamage': {
      for (const b of s.bfs) for (const p of ['p1', 'p2']) for (const c of b.units[p]) c.dmg = 0;
      for (const p of ['p1', 'p2']) for (const c of s.players[p].zones.base) c.dmg = 0;
      log(s, `${W} retire tous les dégâts.`);
      return null;
    }
    case 'draw': {
      const n = draw(s, who, a.n || 1);
      log(s, n ? `${W} pioche ${n} carte${n > 1 ? 's' : ''}.` : `${W} ne peut pas piocher : deck vide (règle du burn out !).`);
      return null;
    }
    case 'channel': {
      const n = channel(s, who, a.n || 1);
      log(s, `${W} canalise ${n} rune${n > 1 ? 's' : ''}.`);
      return null;
    }
    case 'recycle': { // rune back to bottom of rune deck
      const f = find(s, a.iid); if (!f) return 'carte introuvable';
      f.arr.splice(f.i, 1); f.c.ex = false;
      s.players[f.c.owner].zones.runeDeck.push(f.c);
      // recycling your own rune by hand adds 1 power of its domain to your pool
      const pool = f.zone === 'runes' && f.p === who && auto(s, who) && s.players[who].pool;
      if (pool) pool.p.push((cd(s, f.c).domain || [])[0]);
      log(s, `${W} recycle ${name(s, f.c)}${pool ? ' (+1 puissance en réserve)' : ''}.`);
      return null;
    }
    case 'shuffle': {
      const z = a.zone === 'runeDeck' ? 'runeDeck' : 'main';
      shuffle(s.players[who].zones[z]);
      log(s, `${W} mélange son ${ZLABEL[z]}.`);
      return null;
    }
    case 'readyAll': readyAll(s, who); s.players[who].pool = newPool(); log(s, `${W} redresse toutes ses cartes.`); return null;
    case 'score': {
      const pl = s.players[a.p || who];
      pl.score = Math.max(0, Math.min(99, pl.score + (Number(a.delta) || 0)));
      log(s, `${seatName(s, a.p || who)} : ${pl.score} point${pl.score > 1 ? 's' : ''}${a.reason ? ' (' + a.reason + ')' : ''}.`);
      if (s.winner === (a.p || who) && pl.score < s.winScore) s.winner = null;
      winCheck(s, a.p || who);
      return null;
    }
    case 'control': {
      const bf = s.bfs[a.bf]; if (!bf) return 'champ de bataille inconnu';
      bf.ctrl = a.p === bf.ctrl ? null : a.p;
      log(s, bf.ctrl ? `${seatName(s, bf.ctrl)} contrôle ${bf.card ? name(s, bf.card) : 'le champ de bataille'}.` : `${bf.card ? name(s, bf.card) : 'Le champ de bataille'} n'est plus contrôlé.`);
      return null;
    }
    case 'conquer': { // take control + 1 point
      if (!s.bfs[a.bf]) return 'champ de bataille inconnu';
      conquer(s, a.bf, who);
      return null;
    }
    case 'startTurn': {
      if (s.started === s.turn) return 'Le tour a déjà commencé';
      startTurn(s, s.active);
      return null;
    }
    case 'xp': { const pl = s.players[a.p || who]; pl.xp = Math.max(0, (pl.xp || 0) + (Number(a.delta) || 0)); return null; }
    case 'endTurn': {
      // Expiration: clear damage, stuns and "this turn" buffs, pass turn
      // a showdown left open at end of turn is resolved now (active player attacks)
      if (s.chain && s.chain.length) return 'Résolvez d’abord la pile.';
      // a fight waiting on a damage assignment: the turn ends once it is resolved (the 'resolve' of the prompt)
      const waitFight = () => { if (!s.fightWait) return false; s.fightWait.then = 'endTurn'; return true; };
      while (s.showdown && !s.fightWait) closeShowdown(s);
      if (waitFight()) return null;
      if (auto(s, s.active)) for (const [i, b] of s.bfs.entries()) {
        if (b.units.p1.some(c => cd(s, c).type === 'Unit') && b.units.p2.some(c => cd(s, c).type === 'Unit')) act(s, { type: 'fight', bf: i, att: s.active }, s.active);
        if (waitFight()) return null;
      }
      for (const g of s.players[s.active].zones.base.filter(g => cd(s, g).name === 'Glowstone')) { // "At the end of your turn, kill this and deal 5 to all units you control"
        const gf = find(s, g.iid); if (gf) kill(s, gf); log(s, `Glowstone explose : 5 dégâts à chaque unité de ${seatName(s, s.active)}.`);
        for (const u of unitsOf(s, s.active)) { hurt(s, u, 5); if ((u.dmg || 0) >= lethal(s, u)) { const uf = find(s, u.iid); if (uf) kill(s, uf); } } syncCtrl(s);
      }
      for (const g of s.players[s.active].zones.base.filter(g => cd(s, g).name === 'Blighted Battleaxe' && g.att)) { // "if I didn't conquer this turn, unattach this and deal 4 to me"
        const u = find(s, g.att); if (!u || u.c.conqT === s.turn) continue;
        g.att = null; hurt(s, u.c, 4); log(s, `Blighted Battleaxe se détache de ${name(s, u.c)} et lui inflige 4.`);
        if ((u.c.dmg || 0) >= lethal(s, u.c)) { kill(s, u); syncCtrl(s); }
      }
      for (const c of [...s.bfs.flatMap(b => [...b.units.p1, ...b.units.p2]), ...s.players.p1.zones.base, ...s.players.p2.zones.base]) { c.dmg = 0; c.tb = 0; c.ta = 0; c.ts = 0; c.tt = false; c.st = false; c.tg = false; }
      s.bfs.forEach((b, i) => { if (b.ctrl === s.active) for (const g of gearAt(s, i, s.active).slice()) deployTrigger(s, g, 'endTurn', s.active, i); });
      for (const q of SEATS) for (const c of s.players[q].zones.banish) if (c.anvil === s.active) delete c.anvil;
      const mf = s.minefield; if (mf && mf.turn === s.turn && mf.n && s.bfs.length) { const at = s.bfs.map((b, i) => i).sort((x, y) => s.bfs[y].units[other(mf.p)].length - s.bfs[x].units[other(mf.p)].length)[0]; makeTokens(s, mf.p, { name: 'Bomb', n: mf.n }, at, 'Hexplosive Minefield'); } delete s.minefield;
      for (const c of SEATS.flatMap(q => unitsOf(s, q))) if (c.killEnd === s.turn) { const f = find(s, c.iid); if (f) kill(s, f); }
      syncCtrl(s);
      legendTrigger(s, s.active, 'endTurn');
      unitsEv(s, s.active, 'endTurn');
      const er = s.endReady && s.endReady[s.active];
      if (er) { let k = 0; for (const r of s.players[s.active].zones.runes) if (r.ex && k < er) { r.ex = false; k++; } delete s.endReady[s.active]; log(s, `${seatName(s, s.active)} redresse ${k} rune${k > 1 ? 's' : ''} (Targon's Peak).`); }
      for (const p of SEATS) s.players[p].pool = newPool(); // unspent energy/power is lost
      for (const b of s.bfs) for (const q of SEATS) for (const c of b.units[q].slice()) if (c.borrow) { b.units[q].splice(b.units[q].indexOf(c), 1); s.players[c.borrow].zones.base.push(c); log(s, `${name(s, c)} revient à ${seatName(s, c.borrow)} (base).`); delete c.borrow; }
      for (const c of SEATS.flatMap(q => [...s.players[q].zones.base, ...s.bfs.flatMap(b => b.units[q])])) if (c.empBack != null) { c.emp = c.empBack; delete c.empBack; }
      syncCtrl(s);
      if (s.extraTurn === s.active) { delete s.extraTurn; log(s, `${W} prend un tour supplémentaire.`); } else s.active = other(s.active);
      s.turn++;
      log(s, `Fin du tour de ${W}. Tour ${s.turn} : ${seatName(s, s.active)}.`);
      startTurn(s, s.active); // the next turn starts on its own
      return null;
    }
    case 'roll': {
      const n = 1 + Math.floor(Math.random() * (a.sides || 6));
      log(s, `🎲 ${W} lance un dé ${a.sides || 6} : ${n}.`);
      return null;
    }
    case 'chat': { const m = String(a.msg || '').slice(0, 200).trim(); if (!m) return 'vide'; log(s, `💬 ${W} : ${m}`); return null; }
    case 'setWin': s.winScore = Math.max(1, Math.min(30, Number(a.value) || 8)); log(s, `Score de victoire : ${s.winScore}.`); return null;
    default: return 'action inconnue';
  }
}

// What a given seat is allowed to see.
function viewFor(s, seat, showHand) { // showHand: a seat whose hand is shown anyway (training against the AI)
  const { history, ...v } = JSON.parse(JSON.stringify({ ...s, history: [] }));
  v.canUndo = s.history.length > 0;
  v.youAre = seat;
  const sees = p => s.solo || seat === p;
  const hide = c => ({ iid: c.iid, owner: c.owner, hidden: true, ex: c.ex });
  for (const p of SEATS) {
    const z = v.players[p].zones;
    if (!sees(p) && p !== showHand) z.hand = z.hand.map(c => (c.rev ? c : hide(c)));
    for (const k of HIDDEN_ZONES) if (!sees(p)) z[k] = z[k].map(hide);
    for (const k of ZONES) if (k !== 'hand' && !sees(p)) z[k] = z[k].map(c => (c.fd ? hide(c) : c));
  }
  for (const b of v.bfs) for (const p of SEATS) if (!sees(p)) b.units[p] = b.units[p].map(c => (c.fd ? hide(c) : c));
  for (const b of v.bfs) b.hidden = (b.hidden || []).map(c => (sees(c.owner) ? c : hide(c)));
  // the cards a player predicts are only shown to that player
  if (v.pending && (v.pending.kind === 'predict' || (v.pending.kind === 'pick' && v.pending.top)) && !sees(v.pending.to)) v.pending = { ...v.pending, cards: [], top: [] };
  v.log = v.log.slice(-80);
  delete v.cd; delete v.fxQueue;
  const ann = (vc, c, p, bf) => {
    if (!vc || vc.hidden || c.fd || cd(s, c).type !== 'Unit') return;
    const role = roleOf(s, p, bf), k = kwOf(s, c);
    if (c.cpy && cd(s, c) === s.cd[c.cpy]) vc.cid = c.cpy; // Shady Spectacles: shown as the copied unit
    vc.m = hp(s, c, role); if (role) vc.role = role;
    vc.kw = { assault: k.assault + (c.ta || 0), shield: k.shield + (c.ts || 0), tank: k.tank || !!c.tt, ganking: k.ganking, deflect: k.deflect };
  };
  for (const p of SEATS) {
    s.players[p].zones.base.forEach((c, i) => ann(v.players[p].zones.base[i], c, p, null));
    s.bfs.forEach((b, bi) => b.units[p].forEach((c, i) => ann(v.bfs[bi].units[p][i], c, p, bi)));
  }
  // the opponent's battlefield pick stays secret until both have chosen
  if (v.bfPick) for (const p of SEATS) if (!sees(p) && v.bfPick[p]) v.bfPick[p] = 'hidden';
  return v;
}

// Kai'Sa, Rebel: "While I'm in a showdown, your spells have [Reaction]."
function kaisaReact(s, p, d) { return d.type === 'Spell' && !!s.showdown && unitsOf(s, p).some(u => cd(s, u).name === "Kai'Sa, Rebel" && bfOf(s, u) === s.showdown.bf); }
// can player p answer the stack now? (a [Reaction] card they can pay, a hidden card ready to flip, a [Reaction] ability)
function canRespond(s, p) {
  const pl = s.players[p], runes = runesOf(s, p);
  if (pl.zones.hand.some(c => { const d = cd(s, c); return (R.kw(d.text).reaction || kaisaReact(s, p, d)) && R.planCost(runes, poolFor(s, p, d.type), R.cardCost(d)); })) return true;
  if (s.bfs.some(b => (b.hidden || []).some(c => c.owner === p && s.turn > (c.hidT || 0)))) return true;
  return mineOnBoard(s, p).some(c => R.abilities(cd(s, c)).some(ab => ab.reaction && !c.ex && !abilityBlocked(s, p, c, ab)));
}

// what a card costs p right now: printed cost minus its own reductions (Find Your Center...), for the AI's planning
function costNow(s, p, d) {
  const base = R.cardCost(d), disc = discount(s, p, d, ((s.played || {})[p] || 0) > 0);
  const bfMod = c => bfCostMod(s, p, d, R.kw(d.text), {}, null, c, {}); // Vaults of Helia, Ornn's Forge, Mystic Vortex
  const rs = (s.players[p].pool || {}).r, low = rs && rs.length ? c => { // resources only this type may spend: counted as paid
    const r = rs.filter(x => (POOL_FOR[d.type] || []).includes(x.k)); return { ...c, e: Math.max(0, c.e - r.reduce((t, x) => t + x.e, 0)), p: c.p.slice(r.reduce((t, x) => t + x.p, 0)) }; } : c => c;
  if (!disc) return low(bfMod(base));
  const left = base.p.slice();
  for (const x of disc.p) { const i = left.findIndex(set => !x || !set || set.some(dm => x.includes(dm))); if (i >= 0) left.splice(i, 1); }
  return low(bfMod({ e: Math.max(Math.min(base.e, disc.min), base.e - disc.e), p: left }));
}
module.exports = { _test: { runFx, discount, kill, buff, playCard }, mustBlocked, kwBlocked, poolFor, empCost, deflectCost, costNow, kwOf, selfStatic, abilityBlocked, abilityCost, canRespond, newState, apply, viewFor, hp, cd, other, runesOf, candidates, lethal, find };
