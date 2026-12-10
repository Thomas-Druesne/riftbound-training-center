// Exports the card effect tables of rules.js to engine/riftbound/data/rules_tables.json (the Python engine reads them:
// one source of truth for the cards) and, with --oracle <file>, what every rules.js text function returns for every
// card of data/cards.json (the Python port of the parser is checked against it by tests/test_rules_parse.py).
// Usage: node engine/tools/export_rules.js [--oracle out.json]
const fs = require('fs'), path = require('path');
const loadRules = require('./load_rules'), ROOT = loadRules.ROOT;
const R = loadRules();

// the tables, before anything runs (abilities() adds 'Name@i' entries to CARD_FX at run time)
const tables = JSON.parse(JSON.stringify({
  CARD_FX: R.CARD_FX, TRIG_FX: R.TRIG_FX, CHAMP_FX: R.CHAMP_FX, BF_FX: R.BF_FX, LEGEND_FX: R.LEGEND_FX, LEGEND_AB: R.LEGEND_AB,
  AB_FLAGS: R.AB_FLAGS, DEPLOY_FX: R.DEPLOY_FX, BANNED: R.BANNED, SYNTH_TOKENS: R.SYNTH_TOKENS,
  DATA_FIX: Object.fromEntries(Object.entries(R.DATA_FIX).map(([k, v]) => [k, { type: v.type || null, text: typeof v.text === 'function' ? 'equipPrefix' : null }])),
}));
const out = path.join(ROOT, 'engine', 'riftbound', 'data', 'rules_tables.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(tables, null, 1) + '\n');
console.log('tables ->', path.relative(ROOT, out));

const i = process.argv.indexOf('--oracle');
if (i > 0) {
  // card data as the game sees it (game.js setup: fixCard + type corrections), every card of the gallery
  const g = require(path.join(ROOT, 'game.js'));
  const cards = require(path.join(ROOT, 'data', 'cards.json'));
  const s = g.newState(); s.seats = { p1: { name: 'A' }, p2: { name: 'B' } };
  const all = { name: 'all', cards: { main: cards.map(c => ({ id: c.id, n: 1 })) } };
  const err = g.apply(s, { type: 'start', cards, decks: { p1: all, p2: all } });
  if (err) throw new Error(err);
  const EVENTS = [...new Set([...Object.keys(R.TRIGGER), ...Object.values(R.TRIG_FX).flatMap(Object.keys), ...Object.values(R.CHAMP_FX).flatMap(Object.keys),
    'allyDies', 'allyMighty', 'attach', 'attack', 'begin', 'combatEnd', 'conquer', 'deathknell', 'defend', 'dieCombat', 'discard', 'discardMe', 'empowered',
    'endTurn', 'enemyDies', 'enemyDiesHere', 'exhausted', 'firstWin', 'hide', 'hold', 'move', 'move1', 'move2', 'move3', 'moveFrom', 'oppMoves',
    'oppTurnPlay', 'otherExhausted', 'playGear', 'playHidden', 'playSpell', 'playToken', 'playUnit', 'readied', 'recycle', 'secondCard', 'showdown', 'stunEnemy', 'winCombat'])];
  const orc = { events: EVENTS, cd: s.cd, cards: {} };
  const multiLv = [];
  for (const [cid, d] of Object.entries(s.cd)) {
    const t = d.text;
    const lvs = [...new Set([...(t || '').matchAll(/\[Level (\d+)\]/gi)].map(m => +m[1]))];
    if (lvs.length > 1) multiLv.push(d.name);
    const fx = {};
    for (const legion of [false, true]) for (const hand of [false, true]) for (const xp of [0, ...lvs]) fx[`${+legion}${+hand}x${xp}`] = R.playFx(d, { legion, hand, xp });
    const trig = {};
    for (const ev of EVENTS) { const r = R.triggerFx(d, ev); if (r.length) trig[ev] = r; }
    orc.cards[cid] = {
      kw: R.kw(t), kwAuras: R.kwAuras(t), statics: R.statics(t), deployKw: R.deployKw(t), showOff: R.showOff(t), extraCost: R.extraCost(t), altCost: R.altCost(t),
      repeatCosts: R.repeatCosts(t), kwCost: Object.fromEntries(['Empower', 'Equip', 'Flow'].map(k => [k, R.kwCost(t, k)])), entersReady: R.entersReady(d),
      auras: R.auras(d), cardCost: R.cardCost(d), playFx: fx, triggerFx: trig, abilities: R.abilities(d),
    };
  }
  fs.writeFileSync(process.argv[i + 1], JSON.stringify(orc));
  console.log('oracle ->', process.argv[i + 1], Object.keys(orc.cards).length, 'cards; several [Level N] values:', multiLv.join(', ') || 'none');
}
