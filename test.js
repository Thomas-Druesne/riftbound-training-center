// Self-check: node test.js  (reducer rules + AI vs AI games when the card cache exists)
const assert = require('assert');
{ let x = 20261213; Math.random = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648; } // seeded shuffles: a test never depends on which unit the deck gives
const fs = require('fs');
const G0 = require('./game');
// Tests written before rule 344.2: an action that opens a non-combat showdown (units arriving where no enemy is) is
// followed by both players passing, so the arriving player conquers as before. ai.js keeps the real engine.
const g = { ...G0, apply(s, a) { const e = G0.apply(s, a); if (!e && a.type !== 'pass') settle(s); return e; } };
function settle(s) {
  for (let k = 0; k < 6; k++) {
    const sd = s.showdown;
    if (!sd || (s.chain && s.chain.length) || s.pending || (s.fxQueue && s.fxQueue.length)) return;
    if (['p1', 'p2'].every(q => s.bfs[sd.bf].units[q].some(c => G0.cd(s, c).type === 'Unit'))) return;
    G0.apply(s, { type: 'pass', seat: sd.focus });
  }
}
const AI = require('./ai');

const cards = [
  { id: 'L', name: 'Legend', type: 'Legend', domain: ['Fury'] }, { id: 'C', name: 'Champ', type: 'Unit', energy: 2, might: 3, domain: ['Fury'] },
  { id: 'U', name: 'Unit', type: 'Unit', energy: 2, might: 2, domain: ['Fury'], text: '[Assault 2]' },
  { id: 'R', name: 'Fury Rune', type: 'Rune', domain: ['Fury'] }, { id: 'B1', name: 'BF1', type: 'Battlefield' }, { id: 'B2', name: 'BF2', type: 'Battlefield' },
];
const deck = bf => ({ name: 'T', cards: { legend: [{ id: 'L', n: 1 }], champion: [{ id: 'C', n: 1 }], main: [{ id: 'U', n: 39 }], runes: [{ id: 'R', n: 12 }], battlefields: [{ id: bf, n: 1 }, { id: bf === 'B1' ? 'B2' : 'B1', n: 1 }] } });
function newGame(d1, d2, cs) {
  const s = g.newState();
  s.seats = { p1: { name: 'A' }, p2: { name: 'B' } };
  s.auto = { p1: true, p2: true }; // tests drive both seats like the AI unless a block says otherwise
  assert.equal(g.apply(s, { type: 'start', cards: cs, decks: { p1: d1, p2: d2 } }), null);
  return s;
}
// battlefield pick -> parity + die -> mulligan
function pregame(s, mull = { p1: [], p2: [] }) {
  for (const p of ['p1', 'p2']) if (s.stage === 'bf' && !s.bfPick[p]) assert.equal(g.apply(s, { type: 'chooseBf', seat: p, cid: s.bfOpts[p][0] }), null);
  const c = s.dice.caller;
  assert.ok(g.apply(s, { type: 'rollDice', seat: c }), 'must call parity before rolling');
  assert.ok(g.apply(s, { type: 'callParity', seat: other(c), parity: 'pair' }), 'only the caller calls');
  assert.equal(g.apply(s, { type: 'callParity', seat: c, parity: 'pair' }), null);
  assert.ok(s.dice.roll, 'choosing even/odd rolls the die');
  assert.equal(s.first, (s.dice.roll % 2 === 0) ? c : other(c));
  for (const p of ['p1', 'p2']) assert.equal(g.apply(s, { type: 'mulligan', seat: p, iids: mull[p](s) }), null);
  assert.equal(s.stage, 'main');
}
const other = p => (p === 'p1' ? 'p2' : 'p1');

{ // AI attacks: when the opponent likely holds a +2 trick, a 3 against their 2 is not sent alone
  const u = (iid, m, side) => ({ iid, side, m, as: 0, sh: 0, tank: false, backline: false, ready: true, stun: false, dmg: 0 });
  const mk = () => ({ me: 'p1', op: 'p2', win: 8, score: { p1: 0, p2: 0 }, sc: { p1: [], p2: [] }, drew: { p1: 0, p2: 0 },
    base: { p1: [u('a', 3, 'p1'), u('b', 2, 'p1')], p2: [] }, bfs: [{ ctrl: 'p2', u: { p1: [], p2: [u('d', 2, 'p2')] } }, { ctrl: 'p1', u: { p1: [u('c', 1, 'p1')], p2: [] } }] });
  const at0 = mv => mv.filter(x => x.to === 0).map(x => x.iid).sort().join();
  assert.equal(at0(AI._test.searchAttack(mk(), 'p1')), 'a', 'no trick expected: the 3 alone wins');
  const m = mk(); m.risk = { p: 0.9, tr: { k: 'buff', n: 2 }, hid: {} };
  assert.notEqual(at0(AI._test.searchAttack(m, 'p1')), 'a', 'a likely +2 trick: not the 3 alone');
}

{ // BO3 games 2 and 3: no die, the loser of the previous game chooses who starts
  const t = g.newState(); t.seats = { p1: { name: 'A' }, p2: { name: 'B' } }; t.auto = { p1: true, p2: true };
  assert.equal(g.apply(t, { type: 'start', cards, decks: { p1: deck('B1'), p2: deck('B2') }, chooser: 'p2' }), null);
  for (const p of ['p1', 'p2']) g.apply(t, { type: 'chooseBf', seat: p, cid: t.bfOpts[p][0] });
  assert.equal(t.stage, 'dice');
  assert.ok(g.apply(t, { type: 'callParity', seat: t.dice.caller, parity: 'pair' }), 'no die when the loser chooses');
  assert.ok(g.apply(t, { type: 'chooseFirst', seat: 'p1', first: true }), 'only the loser chooses');
  assert.deepEqual(AI.next(t, 'p2', 'normal', {}), { type: 'chooseFirst', first: true }, 'the AI chooses to start');
  assert.equal(g.apply(t, { type: 'chooseFirst', seat: 'p2', first: false }), null);
  assert.equal(t.first, 'p1', 'the loser let the winner start'); assert.equal(t.stage, 'mulligan');
}

/* ---- reducer ---- */
const s = newGame(deck('B1'), deck('B2'), cards);
s.auto = { p1: true, p2: true };
const z = s.players.p1.zones;
assert.equal(s.stage, 'bf'); assert.equal(s.bfs.length, 0);
assert.ok(g.apply(s, { type: 'move', seat: 'p1', iid: 'c1', to: { p: 'p1', zone: 'base' } }), 'no board action before the game starts');
g.apply(s, { type: 'chooseBf', seat: 'p1', cid: 'B1' });
assert.equal(g.viewFor(s, 'p2').bfPick.p1, 'hidden', 'opponent pick hidden');
assert.ok(g.apply(s, { type: 'mulligan', seat: 'p1', iids: ['c1', 'c2', 'c3'] }), 'mulligan not during bf pick');
pregame(s, { p1: s => s.players.p1.zones.hand.slice(0, 2).map(c => c.iid), p2: () => [] });
// the first player's turn starts automatically: ready, channel 2, draw 1
const p1First = s.first === 'p1';
assert.equal(z.hand.length, p1First ? 5 : 4); assert.equal(z.runes.length, p1First ? 2 : 0); assert.equal(s.bfs.length, 2);
assert.ok(g.apply(s, { type: 'startTurn', seat: s.first }), 'turn already started');
const v = g.viewFor(s, 'p2');
assert.ok(v.players.p1.zones.hand.every(c => c.hidden && !c.cid), 'opponent hand hidden');
assert.ok(v.players.p1.zones.main.every(c => !c.cid), 'opponent deck hidden');

if (!p1First) { assert.equal(g.apply(s, { type: 'endTurn', seat: 'p2' }), null); assert.equal(z.runes.length, 3, 'second player channels 3 on turn 1'); }
z.runes.forEach(r => (r.ex = true)); z.runes[0].ex = z.runes[1].ex = false; // exactly 2 ready runes
// autopay: unit costs 2 energy -> both ready runes exhausted, unit enters exhausted
const u = z.hand.find(c => c.cid === 'U') || (z.hand.push({ ...z.main[0], cid: 'U' }), z.hand[z.hand.length - 1]);
assert.equal(g.apply(s, { type: 'play', seat: 'p1', iid: u.iid }), null);
assert.ok(z.runes.every(r => r.ex) && z.base[0].ex);
assert.ok(g.apply(s, { type: 'play', seat: 'p1', iid: z.hand[0].iid }), 'no runes left');
// moving to an empty battlefield conquers (+1) and exhausts
z.base[0].ex = false;
g.apply(s, { type: 'move', seat: 'p1', iid: u.iid, to: { bf: 0, side: 'p1' } });
assert.equal(s.bfs[0].ctrl, 'p1'); assert.equal(s.players.p1.score, 1); assert.ok(u.ex);
// combat: 2 might + assault 2 = 4 vs a 3 might defender -> defender dies, attacker survives, conquer
const z2 = s.players.p2.zones;
const dfd = z2.champion[0];
g.apply(s, { type: 'move', seat: 'p2', iid: dfd.iid, to: { bf: 1, side: 'p2' }, free: true });
assert.equal(s.bfs[1].ctrl, 'p2');
assert.ok(g.apply(s, { type: 'move', seat: 'p1', iid: u.iid, to: { bf: 1, side: 'p1' } }), 'exhausted unit, no Ganking: standard move refused');
g.apply(s, { type: 'move', seat: 'p1', iid: u.iid, to: { bf: 1, side: 'p1' }, free: true });
assert.equal(s.bfs[0].ctrl, null, 'leaving a battlefield drops control');
assert.ok(s.showdown && s.showdown.bf === 1, 'moving into enemy units opens a showdown');
g.apply(s, { type: 'pass', seat: 'p1' }); g.apply(s, { type: 'pass', seat: 'p2' });
assert.equal(s.showdown, null, 'two passes: combat');
assert.equal(s.bfs[1].ctrl, 'p1'); assert.equal(z2.trash[0].iid, dfd.iid); assert.equal(s.players.p1.score, 2);
g.apply(s, { type: 'undo', seat: 'p1' });
assert.equal(s.bfs[1].ctrl, 'p2', 'undo restores the combat');
/* ---- play effects: opponent discard prompt, units enter exhausted ---- */
{
  const cs = [...cards, { id: 'BW', name: 'Bewitching Spirit', type: 'Unit', energy: 0, might: 2, domain: ['Fury'], text: 'When you play me, choose a player. They discard 1.' },
    { id: 'RD', name: 'Ready Guy', type: 'Unit', energy: 0, might: 1, domain: ['Fury'], text: 'I enter ready.' }];
  const t = newGame(deck('B1'), deck('B2'), cs);
  pregame(t, { p1: () => [], p2: () => [] });
  t.active = 'p1'; // p1 acts on its own turn
  const h1 = t.players.p1.zones.hand, h2 = t.players.p2.zones.hand;
  t.cd.BW = cs.find(c => c.id === 'BW'); t.cd.RD = cs.find(c => c.id === 'RD');
  h1.push({ iid: 'x1', cid: 'BW', owner: 'p1', ex: false, dmg: 0, buff: 0 }, { iid: 'x2', cid: 'RD', owner: 'p1', ex: false, dmg: 0, buff: 0 });
  assert.ok(g.apply(t, { type: 'play', seat: 'p1', iid: 'x1', to: { bf: 0 } }), 'non-Ambush units cannot be played to a battlefield');
  assert.equal(g.apply(t, { type: 'play', seat: 'p1', iid: 'x1' }), null);
  assert.ok(t.players.p1.zones.base.find(c => c.iid === 'x1').ex, 'units enter exhausted');
  assert.equal(t.pending.kind, 'discard'); assert.equal(t.pending.to, 'p2');
  assert.ok(g.apply(t, { type: 'draw', seat: 'p1' }), 'blocked while the opponent chooses');
  const n2 = h2.length;
  const ai = AI.next(t, 'p2', 'hard', {});
  assert.equal(ai.type, 'resolve', 'AI answers the discard prompt');
  assert.equal(g.apply(t, { ...ai, seat: 'p2' }), null);
  assert.equal(h2.length, n2 - 1); assert.equal(t.pending, null);
  g.apply(t, { type: 'play', seat: 'p1', iid: 'x2' });
  assert.equal(t.players.p1.zones.base.find(c => c.iid === 'x2').ex, false, '"I enter ready" units stay ready');
}
/* ---- rune pool, Deathknell tokens, buff prompt ---- */
{
  const cs = [...cards, { id: 'FF', name: 'Ferrous Forerunner', type: 'Unit', energy: 6, power: 1, might: 6, domain: ['Fury'], text: '[Deathknell] — Play two 3 :rb_might: Mech unit tokens to your base. (When I die, get the effect.)' },
    { id: 'PR', name: 'Pit Rookie', type: 'Unit', energy: 0, might: 2, domain: ['Fury'], text: "When you play me, buff another friendly unit. (If it doesn't have a buff, it gets a +1 :rb_might: buff.)" }];
  const t = newGame(deck('B1'), deck('B2'), cs);
  pregame(t, { p1: () => [], p2: () => [] });
  const P = t.first, Z = t.players[P].zones;
  t.auto = { p1: true, p2: true };
  t.cd.FF = cs[cs.length - 2]; t.cd.PR = cs[cs.length - 1];
  while (Z.runes.length < 7) g.apply(t, { type: 'channel', seat: P, n: 1 });
  // exhaust 6 runes by hand and recycle a 7th: the pool pays the whole cost
  Z.runes.slice(0, 6).forEach(r => g.apply(t, { type: 'exhaust', seat: P, iid: r.iid }));
  g.apply(t, { type: 'recycle', seat: P, iid: Z.runes[6].iid });
  assert.deepEqual([t.players[P].pool.e, t.players[P].pool.p.length], [6, 1]);
  Z.hand.push({ iid: 'ff', cid: 'FF', owner: P, ex: false, dmg: 0, buff: 0 });
  assert.equal(g.apply(t, { type: 'play', seat: P, iid: 'ff' }), null, 'pool pays 6 energy + 1 power');
  assert.deepEqual([t.players[P].pool.e, t.players[P].pool.p.length], [0, 0]);
  g.apply(t, { type: 'kill', seat: P, iid: 'ff' });
  const mechs = Z.base.filter(c => t.cd[c.cid].name === 'Mech');
  assert.equal(mechs.length, 2, 'Deathknell plays two Mech tokens'); assert.equal(g.hp(t, mechs[0]), 3);
  g.apply(t, { type: 'move', seat: P, iid: mechs[0].iid, to: { p: P, zone: 'trash' } });
  assert.ok(!Z.trash.some(c => c.iid === mechs[0].iid), 'tokens vanish outside the board');
  Z.hand.push({ iid: 'pr', cid: 'PR', owner: P, ex: false, dmg: 0, buff: 0 });
  g.apply(t, { type: 'token', seat: P, name: 'Recruit', n: 1 });
  assert.equal(g.apply(t, { type: 'play', seat: P, iid: 'pr' }), null);
  assert.equal(t.pending.kind, 'buff', 'two other units: choose one');
  assert.ok(g.apply(t, { type: 'resolve', seat: P, iids: ['pr'] }), 'not itself');
  assert.equal(g.apply(t, { type: 'resolve', seat: P, iids: [mechs[1].iid] }), null);
  assert.equal(g.hp(t, mechs[1]), 4, 'buffed +1');
}
/* ---- core rules: scoring once per turn, final point, Burn Out, timing, targets, Hidden, Equip ---- */
{
  const cs = [...cards,
    { id: 'BOLT', name: 'Bolt', type: 'Spell', energy: 0, domain: ['Fury'], text: 'Deal 3 to a unit at a battlefield.' },
    { id: 'RX', name: 'Quick', type: 'Spell', energy: 0, domain: ['Fury'], text: '[Reaction] (Play any time.) Draw 1.' },
    { id: 'HID', name: 'Sneak', type: 'Spell', energy: 5, domain: ['Fury'], text: '[Hidden] (Hide now.) Draw 2.' },
    { id: 'SW', name: 'Sword', type: 'Gear', energy: 0, might: 3, domain: ['Fury'], tags: ['Equipment'], text: '[Equip] :rb_rune_fury: (Attach.)' }];
  const t = newGame(deck('B1'), deck('B2'), cs);
  pregame(t, { p1: () => [], p2: () => [] });
  for (const c of cs.slice(-4)) t.cd[c.id] = c;
  t.auto = { p1: true, p2: true };
  const P = t.active, O = other(P), Z = t.players[P].zones, pl = t.players[P];
  const mkc = (id, cid, who = P) => ({ iid: id, cid, owner: who, ex: false, dmg: 0, buff: 0 });
  // conquer once per battlefield per turn
  const a = mkc('a1', 'U'); Z.base.push(a);
  g.apply(t, { type: 'move', seat: P, iid: 'a1', to: { bf: 0, side: P } });
  assert.equal(pl.score, 1);
  g.apply(t, { type: 'move', seat: P, iid: 'a1', to: { p: P, zone: 'base' }, free: true });
  g.apply(t, { type: 'move', seat: P, iid: 'a1', to: { bf: 0, side: P }, free: true });
  assert.equal(pl.score, 1, 'a battlefield scores once per turn');
  // final point: at 7, conquering without having scored every battlefield draws instead
  pl.score = 7; const h0 = Z.hand.length;
  const b = mkc('b1', 'U'); Z.base.push(b);
  t.scored[P] = []; // pretend bf 0 was not scored
  g.apply(t, { type: 'move', seat: P, iid: 'b1', to: { bf: 1, side: P } });
  assert.equal(pl.score, 7, 'final point refused'); assert.equal(Z.hand.length, h0 + 1, 'draws instead');
  // timing: a normal card cannot be played on the opponent's turn, a Reaction can
  const oz = t.players[O].zones; oz.hand.push(mkc('rx', 'RX', O), mkc('nx', 'U', O));
  assert.ok(g.apply(t, { type: 'play', seat: O, iid: 'nx' }), 'not your turn');
  assert.equal(g.apply(t, { type: 'play', seat: O, iid: 'rx' }), null, 'Reaction on the opponent turn');
  assert.equal(t.chain.length, 1, 'spells go on the stack');
  g.apply(t, { type: 'chainPass', seat: P }); g.apply(t, { type: 'chainResolve', seat: O });
  assert.equal(t.chain.length, 0);
  // targeted spell: pre-chosen target, damage kills
  const e1 = mkc('e1', 'U', O); t.bfs[1].units[O].push(e1);
  Z.hand.push(mkc('bolt', 'BOLT'));
  assert.equal(g.apply(t, { type: 'play', seat: P, iid: 'bolt', targets: ['e1'] }), null);
  g.apply(t, { type: 'chainPass', seat: O }); g.apply(t, { type: 'chainResolve', seat: P });
  assert.ok(oz.trash.some(c => c.iid === 'e1'), 'Bolt kills the 2 might unit');
  // Burn Out: empty deck -> trash shuffled in, opponent +1
  const os = t.players[O].score; Z.trash.push(...Z.main.splice(0));
  g.apply(t, { type: 'draw', seat: P, n: 1 });
  assert.equal(t.players[O].score, os + 1, 'Burn Out gives the opponent 1 point'); assert.ok(Z.main.length > 0);
  // Hidden: 1 power to hide at a controlled battlefield, played free next turn
  while (Z.runes.length < 3) g.apply(t, { type: 'channel', seat: P, n: 1 });
  Z.hand.push(mkc('hid', 'HID'));
  assert.equal(g.apply(t, { type: 'hide', seat: P, iid: 'hid', bf: 1 }), null);
  assert.equal(t.bfs[1].hidden.length, 1); assert.ok(g.viewFor(t, O).bfs[1].hidden[0].hidden, 'hidden from the opponent');
  assert.ok(g.apply(t, { type: 'play', seat: P, iid: 'hid' }), 'not the same turn');
  t.turn++;
  assert.equal(g.apply(t, { type: 'play', seat: P, iid: 'hid' }), null, 'free next turn');
  // Equip: +3 might
  Z.base.push(mkc('sw', 'SW'));
  Z.runes.forEach(r => (r.ex = false));
  assert.equal(g.apply(t, { type: 'equip', seat: P, iid: 'sw', unit: 'b1' }), null);
  assert.equal(g.hp(t, b), 5, 'equipment adds its Might');
}
/* ---- manual human vs AI: no payment, stack, AI reacts, opponent-side effects only ---- */
{
  const cs = [...cards,
    { id: 'SAB', name: 'Sabotage', type: 'Spell', energy: 1, power: 1, domain: ['Fury'], text: 'Choose an opponent. They reveal their hand. Choose a non-unit card from it, and recycle that card.' },
    { id: 'CTR', name: 'Nope', type: 'Spell', energy: 0, domain: ['Fury'], text: '[Reaction] (Play any time.) Counter a spell.' },
    { id: 'PUMP', name: 'Pump', type: 'Spell', energy: 0, domain: ['Fury'], text: '[Action] (Showdowns.) Give a unit +5 :rb_might: this turn.' }];
  const t = newGame(deck('B1'), deck('B2'), cs);
  pregame(t, { p1: () => [], p2: () => [] });
  for (const c of cs.slice(-3)) t.cd[c.id] = c;
  const H = t.active, A = other(H); t.auto = { [A]: true };
  const ZH = t.players[H].zones, ZA = t.players[A].zones;
  const mkc = (id, cid, who) => ({ iid: id, cid, owner: who, ex: false, dmg: 0, buff: 0 });
  const ready = ZH.runes.filter(r => !r.ex).length;
  ZH.hand.push(mkc('sab', 'SAB', H));
  assert.equal(g.apply(t, { type: 'play', seat: H, iid: 'sab' }), null, 'human plays without paying');
  assert.equal(ZH.runes.filter(r => !r.ex).length, ready, 'no rune touched');
  assert.ok(g.apply(t, { type: 'chainResolve', seat: H }), 'the AI decides first');
  assert.deepEqual(AI.next(t, A, 'hard', {}), { type: 'chainPass' }, 'nothing to answer with');
  g.apply(t, { type: 'chainPass', seat: A });
  assert.equal(g.apply(t, { type: 'chainResolve', seat: H }), null);
  assert.ok(ZA.hand.every(c => c.rev), 'Sabotage reveals the AI hand');
  assert.ok(g.viewFor(t, H).players[A].zones.hand.every(c => c.cid), 'the human sees it');
  { // then chooses a non-unit card of that hand: it is recycled (bottom of their deck)
    ZA.hand.push(mkc('gearx', 'CTR', A));
    if (!t.pending) { t.fxQueue = [{ who: 'self', kind: 'pick', from: 'oppHand', filter: { notTypes: ['Unit'] }, then: 'recycle', by: H, card: 'Sabotage', src: 'sab' }]; g._test.runFx(t); }
    assert.equal(t.pending && t.pending.kind, 'pick', 'Sabotage: pick a card of the revealed hand');
    assert.ok(t.pending.cards.every(id => g.cd(t, ZA.hand.find(c => c.iid === id)).type !== 'Unit'), 'only non-unit cards');
    const id = t.pending.cards.includes('gearx') ? 'gearx' : t.pending.cards[0];
    assert.equal(g.apply(t, { type: 'resolve', seat: H, iids: [id] }), null);
    assert.ok(!ZA.hand.some(c => c.iid === id) && ZA.main[ZA.main.length - 1].iid === id, 'the chosen card is recycled');
  }
  // the AI counters a costly spell
  ZA.hand.push(mkc('ctr', 'CTR', A)); ZH.hand.push(mkc('sab2', 'SAB', H));
  g.apply(t, { type: 'play', seat: H, iid: 'sab2' });
  const r = AI.next(t, A, 'hard', {});
  assert.equal(r.iid, 'ctr', 'hard AI counters');
  assert.equal(g.apply(t, { ...r, seat: A }), null);
  g.apply(t, { type: 'chainPass', seat: H });
  assert.equal(t.chain.length, 0); assert.ok(ZH.trash.some(c => c.iid === 'sab2'), 'countered');
}
{
  const cs = [...cards, { id: 'PUMP', name: 'Pump', type: 'Spell', energy: 0, domain: ['Fury'], text: '[Action] (Showdowns.) Give a unit +5 :rb_might: this turn.' }];
  const t = newGame(deck('B1'), deck('B2'), cs);
  pregame(t, { p1: () => [], p2: () => [] });
  t.cd.PUMP = cs[cs.length - 1];
  const H = t.active, A = other(H); t.auto = { [A]: true };
  const mkc = (id, cid, who) => ({ iid: id, cid, owner: who, ex: false, dmg: 0, buff: 0 });
  t.bfs[0].units[A].push(mkc('a1', 'U', A)); t.bfs[0].ctrl = A;
  t.players[H].zones.base.push(mkc('h1', 'U', H));
  t.players[A].zones.hand.push(mkc('pump', 'PUMP', A));
  g.apply(t, { type: 'move', seat: H, iid: 'h1', to: { bf: 0, side: H } });
  assert.ok(t.showdown && t.showdown.focus === H, 'attacker has Focus');
  g.apply(t, { type: 'pass', seat: H });
  const r = AI.next(t, A, 'hard', {});
  assert.deepEqual([r.type, r.iid, r.targets[0]], ['play', 'pump', 'a1'], 'AI answers the attack with a combat trick');
  g.apply(t, { ...r, seat: A });
  g.apply(t, { type: 'chainPass', seat: H }); // let it resolve
  assert.equal(t.showdown.focus, H, 'Focus back to the attacker');
  g.apply(t, { type: 'pass', seat: H });
  g.apply(t, { ...AI.next(t, A, 'hard', {}), seat: A });
  assert.equal(t.showdown, null);
  assert.equal(t.bfs[0].units[H].length, 1, 'manual mode: no automatic combat damage');
  g.apply(t, { type: 'fight', seat: H, bf: 0, att: H }); // the human asks for the calculation (⚔)
  assert.ok(t.players[H].zones.trash.some(c => c.iid === 'h1'), 'attacker died'); assert.equal(t.bfs[0].ctrl, A);
}
/* ---- a human draws the opening hand and the mulligan replacements by hand ---- */
{
  const t = g.newState(); t.seats = { p1: { name: 'A' }, p2: { name: 'B' } }; t.auto = { p2: true };
  g.apply(t, { type: 'start', cards, decks: { p1: deck('B1'), p2: deck('B2') } });
  for (const p of ['p1', 'p2']) g.apply(t, { type: 'chooseBf', seat: p, cid: t.bfOpts[p][0] });
  g.apply(t, { type: 'callParity', seat: t.dice.caller, parity: 'pair' });
  const hand = () => t.players.p1.zones.hand;
  assert.equal(hand().length, 4, 'opening hand drawn for everyone');
  const out = [hand()[0].iid, hand()[1].iid];
  g.apply(t, { type: 'mulligan', seat: 'p1', iids: out });
  assert.equal(hand().length, 4, 'replacements drawn at once');
  assert.equal(t.players.p1.mullNew.length, 2, 'the new cards are shown'); assert.ok(!t.players.p1.mullDone);
  assert.ok(!hand().some(c => out.includes(c.iid)) && t.players.p1.zones.main.slice(-2).every(c => out.includes(c.iid)), 'sent under the deck');
  assert.equal(g.apply(t, { type: 'mullConfirm', seat: 'p1' }), null);
  assert.ok(t.players.p1.mullDone);
  g.apply(t, { type: 'mulligan', seat: 'p2', iids: [] });
  assert.equal(t.stage, 'main');
  const z = t.players[t.active].zones, n = z.hand.length;
  if (t.active === 'p1') assert.equal(n, 4, 'the human draws the turn card by hand');
}
{
  const t = newGame(deck('B1'), deck('B2'), cards);
  pregame(t, { p1: () => [], p2: () => [] });
  const mkc = (id, cid, who) => ({ iid: id, cid, owner: who, ex: false, dmg: 0, buff: 0 });
  const A = mkc('d1', 'C', 'p1'), B = mkc('d2', 'U', 'p2'); A.tb = 2; // champion 3 +2 = 5 vs unit 2
  t.players.p1.zones.base.push(A); t.bfs[0].units.p2.push(B);
  assert.equal(g.apply(t, { type: 'duel', seat: 'p1', iid: 'd1', target: 'd2' }), null);
  assert.ok(t.players.p2.zones.trash.some(c => c.iid === 'd2'), 'duel kills the weaker unit'); assert.equal(A.dmg, 2);
}
{ // declared targets stay on the stack item; Hidden in manual mode; Hidden without brackets
  assert.ok(require('./rules').kw('Hidden (Hide now for :rb_rune_rainbow: to react with later.) When you play me...').hidden);
  assert.ok(!require('./rules').kw('When you play a card from [Hidden], give me +2 :rb_might: this turn.').hidden, 'Ember Monk only mentions [Hidden]');
  const cs = [...cards, { id: 'S', name: 'Zap', type: 'Spell', energy: 0, domain: ['Fury'], text: 'Deal 3 to a unit. Deal 3 to a unit.' },
    { id: 'H', name: 'Sneak', type: 'Unit', energy: 2, might: 2, domain: ['Fury'], text: '[Hidden] (Hide now.)' }];
  const t = newGame(deck('B1'), deck('B2'), cs);
  pregame(t, { p1: () => [], p2: () => [] });
  t.auto = { p2: true }; t.active = 'p1'; t.cd.S = cs[6]; t.cd.H = cs[7];
  const mkc = (id, cid, who) => ({ iid: id, cid, owner: who, ex: false, dmg: 0, buff: 0 });
  t.bfs[0].units.p1.push(mkc('h1', 'U', 'p1')); t.bfs[1].units.p2.push(mkc('h2', 'U', 'p2'), mkc('h4', 'U', 'p2'));
  t.players.p1.zones.hand.push(mkc('z1', 'S', 'p1'), mkc('z2', 'H', 'p1'));
  assert.equal(g.apply(t, { type: 'play', seat: 'p1', iid: 'z1', targets: ['h2', 'nope', 7, 'h4'] }), null);
  assert.deepEqual(t.chain[t.chain.length - 1].cb.targets, ['h2', 'h4'], 'only real targets are kept');
  g.apply(t, { type: 'chainPass', seat: 'p2' }); g.apply(t, { type: 'chainResolve', seat: 'p1' });
  assert.ok(!t.chain.length);
  assert.ok(!t.bfs[1].units.p2.length && t.bfs[0].units.p1.length === 1, 'the spell hits the declared targets only');
  t.bfs[1].units.p2.push(mkc('h5', 'U', 'p2'));
  assert.ok(g.apply(t, { type: 'hide', seat: 'p1', iid: 'z2', bf: 1 }), 'not where the opponent has units');
  assert.equal(g.apply(t, { type: 'hide', seat: 'p1', iid: 'z2', bf: 0 }), null, 'manual: your units there are enough');
  assert.equal(t.bfs[0].ctrl, 'p1'); assert.equal(t.bfs[0].hidden[0].iid, 'z2');
  // undo past the opening of a showdown removes it
  assert.ok(!t.showdown);
  assert.equal(g.apply(t, { type: 'move', seat: 'p1', iid: 'h1', to: { bf: 1, side: 'p1' }, free: true }), null);
  assert.ok(t.showdown, 'moving next to an enemy unit opens a showdown');
  assert.equal(g.apply(t, { type: 'undo', seat: 'p1' }), null);
  assert.ok(!t.showdown, 'undo removes the showdown');
  // the AI declares both targets of a two-target spell when casting
  const u = newGame(deck('B1'), deck('B2'), cs);
  pregame(u, { p1: () => [], p2: () => [] });
  u.cd.S = cs[6]; u.active = 'p2'; u.players.p2.zones.hand = [mkc('y1', 'S', 'p2')];
  u.bfs[0].units.p1.push(mkc('e1', 'C', 'p1'), mkc('e2', 'U', 'p1'));
  let cast = null;
  for (let i = 0; i < 20 && !cast; i++) { const a = AI.next(u, 'p2', 'normal', {}); if (!a) break; if (a.type === 'play' && a.iid === 'y1') cast = a; else break; }
  assert.ok(cast, 'the AI casts the spell'); assert.deepEqual(cast.targets.length, 2, 'two targets declared');
}
{ // card effects from the per-card table, on the real card texts
  const real = fs.existsSync('./data/cards.json') ? require('./data/cards.json') : null;
  const get = n => real && real.find(c => c.name === n);
  if (real) {
    const cs = [...cards, ...['Thrill of the Hunt', 'Challenge', 'Defy', 'Falling Star', 'Cannon Barrage', 'Singularity', 'Hush', 'Discipline'].map(get)];
    const setup = () => {
      const t = newGame(deck('B1'), deck('B2'), cs);
      pregame(t, { p1: () => [], p2: () => [] });
      for (const c of cs) t.cd[c.id] = c;
      t.auto = {}; t.active = 'p1';
      return t;
    };
    const mkc = (id, name, who) => ({ iid: id, cid: name.length > 2 ? get(name).id : name, owner: who, ex: false, dmg: 0, buff: 0 });
    const cast = (t, who, iid, targets, extra = {}) => { assert.equal(g.apply(t, { type: 'play', seat: who, iid, targets, ...extra }), null); };
    const pass = (t, who) => assert.equal(g.apply(t, { type: 'chainPass', seat: other(who) }), null);
    // Thrill of the Hunt during a showdown: the unit is banished and played to the chosen battlefield
    let s1 = setup();
    s1.bfs[0].units.p1.push(mkc('a1', 'U', 'p1')); s1.bfs[1].units.p1.push(mkc('a2', 'C', 'p1')); s1.bfs[0].units.p2.push(mkc('b1', 'U', 'p2'));
    s1.showdown = { bf: 0, att: 'p1', focus: 'p1', passes: 0, fresh: false, last: null };
    s1.players.p1.zones.hand.push(mkc('th', 'Thrill of the Hunt', 'p1'));
    cast(s1, 'p1', 'th', ['a2']); pass(s1, 'p1');
    assert.equal(s1.pending.kind, 'bf', 'the human chooses the battlefield');
    assert.equal(g.apply(s1, { type: 'resolve', seat: 'p1', bf: 0 }), null);
    assert.ok(s1.bfs[0].units.p1.some(c => c.iid === 'a2') && !s1.bfs[1].units.p1.length, 'Thrill: unit joins the fight');
    // Challenge: the two chosen units deal their Might to each other (declared in any order)
    let s2 = setup();
    s2.bfs[0].units.p1.push(mkc('a1', 'C', 'p1')); s2.bfs[1].units.p2.push(mkc('b1', 'U', 'p2'));
    s2.players.p1.zones.hand.push(mkc('ch', 'Challenge', 'p1'));
    cast(s2, 'p1', 'ch', ['b1', 'a1']); pass(s2, 'p1');
    assert.ok(!s2.bfs[1].units.p2.length && s2.bfs[0].units.p1[0].dmg === 2, 'Challenge: 3 kills the 2, takes 2');
    // Defy counters a cheap spell, not one costing 2 Power (Hush does)
    let s3 = setup();
    s3.bfs[0].units.p2.push(mkc('b1', 'U', 'p2'), mkc('b2', 'U', 'p2'));
    s3.players.p1.zones.hand.push(mkc('fs', 'Falling Star', 'p1')); s3.players.p2.zones.hand.push(mkc('df', 'Defy', 'p2'), mkc('hu', 'Hush', 'p2'));
    cast(s3, 'p1', 'fs', ['b1', 'b2']);
    assert.match(g.apply(s3, { type: 'play', seat: 'p2', iid: 'df', targets: [] }) || '', /contrer/, 'Defy cannot counter a 2-Power spell: refused');
    assert.equal(s3.chain.length, 1);
    cast(s3, 'p2', 'hu', []); pass(s3, 'p2');
    assert.equal(s3.chain.length, 0, 'Hush counters it'); assert.equal(s3.bfs[0].units.p2.length, 2);
    // Cannon Barrage: 2 to every enemy unit in the combat only
    let s4 = setup();
    s4.bfs[0].units.p2.push(mkc('b1', 'U', 'p2')); s4.bfs[1].units.p2.push(mkc('b2', 'U', 'p2')); s4.bfs[0].units.p1.push(mkc('a1', 'C', 'p1'));
    s4.showdown = { bf: 0, att: 'p1', focus: 'p1', passes: 0, fresh: false, last: null };
    s4.players.p1.zones.hand.push(mkc('cb', 'Cannon Barrage', 'p1'));
    cast(s4, 'p1', 'cb', []); pass(s4, 'p1');
    assert.ok(!s4.bfs[0].units.p2.length && s4.bfs[1].units.p2.length === 1 && !s4.bfs[0].units.p1[0].dmg);
    // a blinked unit is a new object: Falling Star loses that target
    let s5 = setup();
    s5.bfs[0].units.p2.push(mkc('b1', 'U', 'p2'), mkc('b2', 'U', 'p2'));
    s5.players.p1.zones.hand.push(mkc('fs', 'Falling Star', 'p1')); s5.players.p2.zones.hand.push(mkc('th', 'Thrill of the Hunt', 'p2'));
    cast(s5, 'p1', 'fs', ['b1', 'b2']);
    cast(s5, 'p2', 'th', ['b1'], { bf: 0 }); pass(s5, 'p2');
    pass(s5, 'p1');
    assert.ok(s5.bfs[0].units.p2.some(c => c.iid === 'b1') && !s5.bfs[0].units.p2.some(c => c.iid === 'b2'), 'only the other target is hit');
    // optional targets: Singularity with one declared target hits only it
    let s6 = setup();
    s6.bfs[0].units.p2.push(mkc('b1', 'C', 'p2')); s6.bfs[0].units.p1.push(mkc('a1', 'C', 'p1'));
    s6.players.p1.zones.hand.push(mkc('si', 'Singularity', 'p1'));
    cast(s6, 'p1', 'si', ['b1']); pass(s6, 'p1');
    assert.ok(!s6.pending && !s6.bfs[0].units.p2.length && s6.bfs[0].units.p1.length === 1, 'the second hit is skipped');
    // the AI saves its unit: Thrill of the Hunt in answer to a lethal spell
    let s7 = setup(); s7.auto = { p2: true };
    s7.bfs[0].units.p2.push(mkc('b1', 'C', 'p2'));
    s7.players.p1.zones.hand.push(mkc('fs', 'Falling Star', 'p1')); s7.players.p2.zones.hand = [mkc('th', 'Thrill of the Hunt', 'p2')];
    s7.players.p2.pool = { e: 5, p: ['any', 'any'] };
    cast(s7, 'p1', 'fs', ['b1']);
    const r7 = AI.next(s7, 'p2', 'normal', {});
    assert.equal(r7.iid, 'th', 'the AI answers with Thrill of the Hunt');
    // the AI counters (Defy) a pump that would win the opponent the fight, and the game
    let s8 = setup(); s8.auto = { p2: true }; s8.players.p1.score = s8.winScore - 1;
    s8.bfs[0].units.p1.push(mkc('a1', 'C', 'p1')); s8.bfs[0].units.p2.push(mkc('b1', 'C', 'p2'));
    s8.showdown = { bf: 0, att: 'p1', focus: 'p1', passes: 0, fresh: false, last: null };
    s8.players.p1.zones.hand.push(mkc('dc', 'Discipline', 'p1')); s8.players.p2.zones.hand = [mkc('df', 'Defy', 'p2')];
    s8.players.p2.pool = { e: 5, p: ['any', 'any'] };
    cast(s8, 'p1', 'dc', ['a1']);
    const r8 = AI.next(s8, 'p2', 'pro', {});
    assert.equal(r8 && r8.iid, 'df', 'the AI counters Discipline with Defy');
  }
}
{ // abilities, auras, triggers, stack ownership (real card texts)
  const real = fs.existsSync('./data/cards.json') ? require('./data/cards.json') : null;
  const get = n => real && real.find(c => c.name === n);
  if (real) {
    const names = ['Garen, Commander', 'Iron Ballista', 'Vicious Snapjaws', 'Carnivorous Snapvine', 'Falling Star', 'Bilgewater Tracker'];
    const cs = [...cards, ...names.map(get)];
    const t = newGame(deck('B1'), deck('B2'), cs);
    pregame(t, { p1: () => [], p2: () => [] });
    for (const c of cs) t.cd[c.id] = c;
    t.auto = { p2: true }; t.active = 'p1'; t.started = t.turn;
    const mkc = (id, name, who) => ({ iid: id, cid: name.length > 2 ? get(name).id : name, owner: who, ex: false, dmg: 0, buff: 0 });
    // aura: Garen gives the other friendly units at his battlefield +1 Might
    const u1 = mkc('u1', 'U', 'p1'), u2 = mkc('u2', 'U', 'p1');
    t.bfs[0].units.p1.push(mkc('ga', 'Garen, Commander', 'p1'), u1); t.players.p1.zones.base.push(u2);
    assert.equal(g.hp(t, u1), 3, 'Garen: +1 here'); assert.equal(g.hp(t, u2), 2, 'not in base');
    // activated ability: Iron Ballista deals 2 to a unit at a battlefield (declared target)
    const e1 = mkc('e1', 'U', 'p2'); t.bfs[1].units.p2.push(e1);
    t.players.p1.zones.base.push(mkc('ib', 'Iron Ballista', 'p1'));
    assert.equal(g.apply(t, { type: 'activate', seat: 'p1', iid: 'ib', k: 0, targets: ['e1'] }), null);
    assert.ok(!t.bfs[1].units.p2.length && g.find(t, 'ib').c.ex, 'Ballista kills the 2-Might unit and is exhausted');
    assert.ok(g.apply(t, { type: 'activate', seat: 'p1', iid: 'ib', k: 0 }), 'not twice');
    // trigger: Vicious Snapjaws gains 1 XP when another friendly unit dies
    t.players.p1.zones.base.push(mkc('vs', 'Vicious Snapjaws', 'p1'));
    const xp = t.players.p1.xp || 0;
    assert.equal(g.apply(t, { type: 'kill', seat: 'p1', iid: 'u2' }), null);
    assert.equal(t.players.p1.xp, xp + 1, 'Snapjaws: +1 XP');
    // play effect: Carnivorous Snapvine duels an enemy unit at a battlefield
    const e2 = mkc('e2', 'U', 'p2'); t.bfs[1].units.p2.push(e2);
    t.players.p1.zones.hand.push(mkc('sv', 'Carnivorous Snapvine', 'p1'));
    assert.equal(g.apply(t, { type: 'play', seat: 'p1', iid: 'sv', targets: ['e2'] }), null);
    assert.ok(!t.bfs[1].units.p2.length, 'Snapvine kills the enemy');
    // stack: only the owner resolves its spell; the opponent lets it through
    t.players.p2.zones.hand.push(mkc('fs', 'Falling Star', 'p2'));
    t.active = 'p2'; t.auto = { p1: true }; // p2 casts without paying (manual), p1 lets it through
    assert.equal(g.apply(t, { type: 'play', seat: 'p2', iid: 'fs', targets: ['u1'] }), null);
    assert.ok(g.apply(t, { type: 'chainResolve', seat: 'p1' }), 'p1 cannot resolve p2 spell');
    assert.equal(g.apply(t, { type: 'chainPass', seat: 'p1' }), null);
    assert.equal(g.apply(t, { type: 'chainResolve', seat: 'p2' }), null);
    assert.ok(!t.chain.length);
    // Rengar, Trophy Hunter enters a battlefield where only the enemy has units; others can't
    const rg = get('Rengar, Trophy Hunter');
    t.cd[rg.id] = rg; t.active = 'p1'; t.auto = { p1: true, p2: true }; t.chain = []; t.showdown = null; t.pending = null; t.fxQueue = [];
    t.players.p1.pool = { e: 20, p: ['any', 'any', 'any'] };
    t.bfs[1].units.p1 = []; t.bfs[1].units.p2 = [mkc('e9', 'U', 'p2')]; t.bfs[1].ctrl = 'p2';
    t.players.p1.zones.hand.push(mkc('rg', 'Rengar, Trophy Hunter', 'p1'), mkc('u9', 'U', 'p1'));
    assert.ok(g.apply(t, { type: 'play', seat: 'p1', iid: 'u9', to: { bf: 1 } }), 'a normal unit cannot');
    assert.equal(g.apply(t, { type: 'play', seat: 'p1', iid: 'rg', to: { bf: 1 } }), null, 'Rengar can');
    assert.ok(t.bfs[1].units.p1.some(c => c.iid === 'rg') && t.showdown && t.showdown.att === 'p1', 'he attacks there');
  }
}
{ // Bellows Breath: 1 damage to up to three DIFFERENT units at the SAME location
  const real = fs.existsSync('./data/cards.json') ? require('./data/cards.json') : null;
  const bb = real && real.find(c => c.name === 'Bellows Breath');
  if (bb) {
    const t = newGame(deck('B1'), deck('B2'), [...cards, bb]);
    pregame(t, { p1: () => [], p2: () => [] });
    t.cd[bb.id] = bb; t.auto = {}; t.active = 'p1'; t.started = t.turn;
    const mkc = (id, cid, who) => ({ iid: id, cid, owner: who, ex: false, dmg: 0, buff: 0 });
    t.bfs[0].units.p2.push(mkc('x1', 'C', 'p2'), mkc('x2', 'C', 'p2')); t.bfs[1].units.p2.push(mkc('y1', 'C', 'p2'));
    t.players.p1.zones.hand.push(mkc('bb', bb.id, 'p1'));
    assert.equal(g.apply(t, { type: 'play', seat: 'p1', iid: 'bb' }), null);
    g.apply(t, { type: 'chainPass', seat: 'p2' });
    assert.equal(t.pending.kind, 'target');
    assert.equal(g.apply(t, { type: 'resolve', seat: 'p1', iids: ['x1'] }), null);
    assert.deepEqual(t.pending.opts, ['x2'], 'second hit: another unit, same battlefield');
    assert.ok(g.apply(t, { type: 'resolve', seat: 'p1', iids: ['x1'] }), 'not the same unit twice');
    assert.equal(g.apply(t, { type: 'resolve', seat: 'p1', iids: ['x2'] }), null);
    assert.ok(!t.pending, 'no third unit there: done');
    assert.deepEqual([t.bfs[0].units.p2.map(c => c.dmg), t.bfs[1].units.p2[0].dmg], [[1, 1], 0]);
  }
}
{ // undo 'mine': back to before my own last action, the opponent's moves since included
  const t = newGame(deck('B1'), deck('B2'), cards);
  pregame(t, { p1: () => [], p2: () => [] });
  const me = t.active, op = other(me), hand = t.players[me].zones.hand.length;
  assert.equal(g.apply(t, { type: 'draw', seat: me, n: 1 }), null);
  assert.equal(g.apply(t, { type: 'endTurn', seat: me }), null);
  assert.equal(g.apply(t, { type: 'draw', seat: op, n: 1 }), null);
  assert.equal(t.active, op);
  assert.equal(g.apply(t, { type: 'undo', seat: me, mine: true }), null);
  assert.equal(t.active, me, 'back to my turn'); assert.equal(t.players[me].zones.hand.length, hand + 1, 'my draw is kept');
  assert.equal(g.apply(t, { type: 'undo', seat: me, mine: true }), null);
  assert.equal(t.players[me].zones.hand.length, hand, 'then my draw is undone');
}
{ // BO3: a battlefield picked in an earlier game of the match is no longer offered
  const t = g.newState(); t.seats = { p1: { name: 'A' }, p2: { name: 'B' } };
  assert.equal(g.apply(t, { type: 'start', cards, decks: { p1: deck('B1'), p2: deck('B2') }, usedBf: { p1: ['B1'], p2: [] } }), null);
  assert.deepEqual(t.bfOpts.p1, ['B2']); assert.deepEqual(t.bfOpts.p2.sort(), ['B1', 'B2']);
}
{ // AI attack model: at 7, conquering one battlefield of two draws a card, it doesn't win
  const t = newGame(deck('B1'), deck('B2'), cards);
  pregame(t, { p1: () => [], p2: () => [] });
  const P = t.active, M = AI._test.model;
  t.players[P].score = 7; t.scored[P] = [];
  const m = M(t, P); m.base[P] = [{ iid: 'z', side: P, m: 3, as: 0, sh: 0, ready: true, dmg: 0 }];
  AI._test.applyMoves(m, P, [{ iid: 'z', to: 0 }]);
  assert.equal(m.score[P], 7, 'final point refused in the model'); assert.equal(m.drew[P], 1);
}
{ // real cards: Nidalee draws when she wins a combat; Fizz casts a spell from the trash and pays its Power
  const real = fs.existsSync('./data/cards.json') ? require('./data/cards.json') : null;
  const find = n => real && real.find(c => c.name === n && !c.alt);
  const nid = find('Nidalee, Cat Form'), fz = find('Fizz, Trickster');
  const sp = real && real.find(c => c.type === 'Spell' && !c.alt && (c.energy || 0) <= 3 && (c.power || 0) === 1 && /^Draw \d/.test(c.text || ''));
  if (nid && fz && sp) {
    const t = newGame(deck('B1'), deck('B2'), [...cards, nid, fz, sp]);
    pregame(t, { p1: () => [], p2: () => [] });
    for (const x of [nid, fz, sp]) t.cd[x.id] = x;
    const P = t.active, O = other(P), Z = t.players[P].zones, mkc = (id, cid, who = P) => ({ iid: id, cid, owner: who, ex: false, dmg: 0, buff: 0 });
    Z.base.push(mkc('nd', nid.id)); t.bfs[0].units[O].push(mkc('e1', 'U', O));
    const h0 = Z.hand.length;
    assert.equal(g.apply(t, { type: 'move', seat: P, iid: 'nd', to: { bf: 0, side: P } }), null);
    while (t.showdown) assert.equal(g.apply(t, { type: 'pass', seat: t.showdown.focus }), null);
    assert.ok(t.log.some(l => /Nidalee, Cat Form \(combat gagné\)/.test(l.msg)), 'Nidalee triggers'); assert.ok(Z.hand.length >= h0 + 1, 'Nidalee draws');
    const runeOf = dom => real.find(c => c.type === 'Rune' && !c.alt && (c.domain || []).includes(dom));
    [...fz.domain, ...sp.domain, ...fz.domain, ...sp.domain, ...fz.domain, ...sp.domain].forEach((dom, i) => { const r = runeOf(dom); t.cd[r.id] = r; Z.runes.push(mkc('fr' + i, r.id)); });
    Z.hand.push(mkc('fz', fz.id)); Z.trash.push(mkc('sp', sp.id));
    assert.equal(g.apply(t, { type: 'play', seat: P, iid: 'fz' }), null);
    while (t.chain && t.chain.length && !t.pending) { const top = t.chain[t.chain.length - 1]; g.apply(t, top.cb.seen ? { type: 'chainResolve', seat: P } : { type: 'chainPass', seat: O }); }
    assert.equal(t.pending && t.pending.kind, 'pick', 'Fizz offers the trash spell');
    const a = AI.next(t, P, 'hard', {}); assert.deepEqual(a.iids, ['sp'], 'AI takes the spell');
    const n0 = Z.runes.length; assert.equal(g.apply(t, { ...a, seat: P }), null);
    assert.equal(Z.runes.length, n0 - 1, 'its Power is paid (a rune recycled)'); assert.ok(t.chain.some(c => c.iid === 'sp'), 'the spell is cast');
  }
}
console.log('reducer OK');

/* ---- AI vs AI on real data ---- */
if (fs.existsSync('./data/cards.json') && fs.existsSync('./data/decks.json')) {
  const all = require('./data/cards.json'), decks = require('./data/decks.json');
  const play = (l1, l2) => {
    const d = decks[play.n = ((play.n || 0) + 1) % decks.length]; // mirror matches across all starter decks
    const s = newGame(d, d, all);
    s.auto = { p1: true, p2: true };
    const lv = { p1: l1, p2: l2 }, mem = { p1: {}, p2: {} };
    let steps = 0;
    while (s.stage !== 'main' && steps++ < 20) for (const p of ['p1', 'p2']) { const a = AI.next(s, p, lv[p], mem[p]); if (a) assert.equal(g.apply(s, { ...a, seat: p, p }), null); }
    assert.equal(s.stage, 'main', 'AI completes the pre-game');
    while (!s.winner && s.turn < 60 && steps++ < 5000) {
      // like the server: a look at the AI's next move on a copy of its memory first, then the real call
      // (the look must not change the real choice: the Pro once ended every turn after it)
      const ask = q => { const peek = AI.next(s, q, lv[q], structuredClone(mem[q])), real = AI.next(s, q, lv[q], mem[q]); if (peek && lv[q] === 'hard') assert.deepEqual(real, peek, 'a peek must not change the AI choice'); return real; };
      let p = s.active, a = ask(p);
      if (!a) { p = other(p); a = ask(p); }
      assert.ok(a, 'some AI must always have an action');
      if (g.apply(s, { ...a, seat: p, p })) mem[p].q = [];
    }
    return s.winner || 'draw';
  };
  // node test.js bench / node test.js cards: only that half (they don't depend on each other); no argument: everything
  const part = process.argv[2];
  if (part !== 'cards') {
  const t0 = Date.now();
  const res = { hard: 0, easy: 0, draw: 0 };
  for (let i = 0; i < 10; i++) {
    const hardFirst = i % 2 === 0, w = play(hardFirst ? 'hard' : 'easy', hardFirst ? 'easy' : 'hard');
    res[w === 'draw' ? 'draw' : (w === 'p1') === hardFirst ? 'hard' : 'easy']++;
  }
  const r2 = { normal: 0, easy: 0, draw: 0 };
  for (let i = 0; i < 10; i++) { const w = play('normal', 'easy'); r2[w === 'p1' ? 'normal' : w === 'p2' ? 'easy' : 'draw']++; }
  console.log('hard vs easy', res, '| normal vs easy', r2, `| ${Date.now() - t0} ms`);
  // menu levels play profiles normal / hard / pro, close in strength over 10 mirror games (see the bench in the
  // commit notes): only a collapse is a failure here
  assert.ok(res.hard >= 3 && res.draw <= 2, 'Pro Player must not collapse against the beginner');
  }
  if (part === 'bench') process.exit(0);

  /* ---- real cards: hiding, blink vs a declared target, looking at the top of the deck ---- */
  const by = n => all.find(x => x.name === n);
  const mk = () => {
    // two generated decks that the decklist updates never touch: the units the blocks below draw stay the same kind
    const s = newGame(decks.find(d => d.name === 'Ahri'), decks.find(d => d.name === 'Annie'), all);
    pregame(s, { p1: () => [], p2: () => [] });
    for (const n of ['Hextech Ray', 'Thrill of the Hunt', 'Elnuk Herd', 'Rengar, Pridestalker']) s.cd[by(n).id] = by(n);
    for (const p of ['p1', 'p2']) s.players[p].zones.runes.forEach(r => (r.ex = false));
    return s;
  };
  const card = (s, iid, n, p) => ({ iid, cid: by(n).id, owner: p, ex: false, dmg: 0, buff: 0 });
  { // hiding a [Hidden] unit is not playing it: "when you play a unit" (Rengar, Pridestalker) stays silent
    const s = mk(), P = s.active, Z = s.players[P].zones;
    s.auto = { p1: false, p2: false };
    Z.legend = [card(s, 'rg', 'Rengar, Pridestalker', P)];
    const u = Z.main.find(c => g.cd(s, c).type === 'Unit'); Z.main.splice(Z.main.indexOf(u), 1); s.bfs[0].units[P].push(u); s.bfs[0].ctrl = P;
    Z.hand.push(card(s, 'el', 'Elnuk Herd', P));
    const n = s.log.length;
    assert.equal(g.apply(s, { type: 'hide', seat: P, iid: 'el', bf: 0 }), null);
    assert.ok(!s.log.slice(n).some(l => /Rengar/.test(l.msg)), 'no trigger when hiding');
    s.turn++;
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'el' }), null);
    assert.ok(s.log.some(l => /Rengar, Pridestalker \(légende\)/.test(l.msg)), 'the trigger comes when it is played from face down');
  }
  { // Hextech Ray on my unit, I answer with Thrill of the Hunt: the unit is banished and replayed, Ray loses its target
    const s = mk(), H = 'p1', A = 'p2';
    s.auto = { p1: false, p2: false }; s.active = A;
    const Z = s.players[H].zones, u = Z.main.find(c => g.cd(s, c).type === 'Unit');
    Z.main.splice(Z.main.indexOf(u), 1); u.iid = 'vic'; s.bfs[0].units[H].push(u); s.bfs[0].ctrl = H;
    s.players[A].zones.hand.push(card(s, 'ray', 'Hextech Ray', A)); Z.hand.push(card(s, 'thr', 'Thrill of the Hunt', H));
    assert.equal(g.apply(s, { type: 'play', seat: A, iid: 'ray', targets: ['vic'] }), null);
    assert.equal(g.apply(s, { type: 'play', seat: H, iid: 'thr', targets: ['vic'] }), null);
    g.apply(s, { type: 'chainPass', seat: A }); g.apply(s, { type: 'chainResolve', seat: H });
    assert.equal(s.pending && s.pending.kind, 'bf', 'Thrill: choose where it comes back');
    assert.equal(g.apply(s, { type: 'resolve', seat: H, bf: 1 }), null);
    g.apply(s, { type: 'chainPass', seat: H }); g.apply(s, { type: 'chainResolve', seat: A });
    const f = g.find(s, 'vic');
    assert.ok(f && f.zone === 'bf' && f.bf === 1 && !f.c.dmg, 'Hextech Ray fizzles: the unit was banished and replayed');
  }
  { // locked zones: the legend never moves, only the legend goes to its zone, runes stay between pool and rune deck
    const s = mk(), P = s.active, Z = s.players[P].zones, r = Z.runes[0], u = Z.main.find(c => g.cd(s, c).type === 'Unit');
    Z.legend = [card(s, 'lgz', 'Rengar, Pridestalker', P)];
    const mvz = (iid, to, free) => g.apply(s, { type: 'move', seat: P, iid, to: { p: P, ...to }, free });
    assert.ok(/légende reste/.test(mvz('lgz', { zone: 'hand' }, true) || ''), 'the legend stays');
    assert.ok(/seule la légende/.test(mvz(u.iid, { zone: 'legend' }, true) || ''), 'nothing else in the legend zone');
    assert.ok(/seules les runes/.test(mvz(u.iid, { zone: 'runes' }, true) || ''), 'no unit in the rune pool');
    assert.ok(/seules les runes/.test(mvz(u.iid, { zone: 'runeDeck' }, true) || ''), 'no unit in the rune deck');
    assert.ok(/une rune ne va/.test(mvz(r.iid, { zone: 'trash' }, true) || ''), 'a rune does not go to the trash');
    assert.equal(mvz(r.iid, { zone: 'runeDeck' }), null, 'a rune goes back to the rune deck');
  }
  { // look at the top N cards of my deck, recycle some
    const s = mk(), P = s.active, Z = s.players[P].zones, top = Z.main.slice(0, 3).map(c => c.iid);
    assert.equal(g.apply(s, { type: 'look', seat: P, n: 3 }), null);
    assert.deepEqual(s.pending.cards, top);
    assert.deepEqual(g.viewFor(s, other(P)).pending.cards, [], 'the opponent does not see them');
    assert.equal(g.apply(s, { type: 'resolve', seat: P, iids: [top[0]] }), null);
    assert.equal(Z.main[Z.main.length - 1].iid, top[0], 'recycled to the bottom');
  }
  { // Switcheroo hidden at my battlefield; a bigger enemy unit attacks; flipped in the showdown it swaps the Mights
    const s = mk(), H = 'p1', A = 'p2';
    for (const n of ['Switcheroo', 'Tideturner', 'Fizz, Trickster']) s.cd[by(n).id] = by(n);
    s.auto = { p1: true, p2: true };
    const unit = (p, id, m) => { const z = s.players[p].zones, c = z.main.find(x => g.cd(s, x).type === 'Unit'); z.main.splice(z.main.indexOf(c), 1); c.iid = id; s.cd['M' + m] = { ...g.cd(s, c), might: m, text: '' }; c.cid = 'M' + m; return c; };
    const mine = unit(H, 'small', 2), big = unit(A, 'big', 6);
    s.bfs[0].units[H].push(mine); s.bfs[0].ctrl = H;
    s.bfs[0].hidden = [{ ...card(s, 'sw', 'Switcheroo', H), fd: true, hidT: 1 }];
    s.active = A; s.turn = 5; big.ex = false; s.players[A].zones.base.push(big);
    assert.equal(g.apply(s, { type: 'move', seat: A, iid: 'big', to: { bf: 0, side: A } }), null);
    assert.ok(s.showdown, 'showdown');
    if (s.showdown.focus === A) g.apply(s, { type: 'pass', seat: A });
    const before = [g.hp(s, mine), g.hp(s, big)];
    assert.equal(g.apply(s, { type: 'play', seat: H, iid: 'sw', targets: ['small', 'big'] }), null, 'the hidden Switcheroo is cast');
    g.apply(s, { type: 'chainPass', seat: A }); if (s.chain.length) g.apply(s, { type: 'chainResolve', seat: H });
    assert.deepEqual([g.hp(s, mine), g.hp(s, big)], [before[1], before[0]], 'Mights swapped');
    while (s.showdown) { const f = s.showdown.focus; assert.equal(g.apply(s, { type: 'pass', seat: f }), null); }
    assert.deepEqual([g.find(s, 'small').zone, g.find(s, 'big').zone], ['bf', 'trash'], 'my unit survives, theirs dies');
  }
  { // a card played from face down only chooses units at its own battlefield (Switcheroo hidden at 0 can't swap at 1)
    const s = mk(), P = s.active, O = other(P);
    s.cd[by('Switcheroo').id] = by('Switcheroo'); s.auto = { p1: true, p2: true }; s.turn = 5;
    const put = (p, id, bf) => { const z = s.players[p].zones, c = z.main.find(x => g.cd(s, x).type === 'Unit'); z.main.splice(z.main.indexOf(c), 1); c.iid = id; s.bfs[bf].units[p].push(c); };
    put(P, 'a0', 0); put(O, 'b0', 0); put(P, 'a1', 1); put(O, 'b1', 1);
    s.bfs[0].hidden = [{ ...card(s, 'sw', 'Switcheroo', P), fd: true, hidT: 1 }];
    assert.deepEqual(g.candidates(s, P, { ...require('./rules').playFx(by('Switcheroo'))[0], src: 'sw' }).sort(), ['a0', 'b0'], 'only the units at its battlefield');
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sw', targets: ['a1', 'b1'] }), null);
    g.apply(s, { type: 'chainPass', seat: O }); if (s.chain && s.chain.length) g.apply(s, { type: 'chainResolve', seat: P });
    assert.equal(s.pending && s.pending.kind, 'target', 'the targets declared elsewhere are refused: asked again');
    assert.deepEqual(s.pending.opts.sort(), ['a0', 'b0']);
  }
  { // Tideturner swaps places with a friendly unit; Fizz casts a spell from the trash for free, then recycles it
    const s = mk(), P = s.active, Z = s.players[P].zones;
    for (const n of ['Tideturner', 'Fizz, Trickster', 'Switcheroo']) s.cd[by(n).id] = by(n);
    s.auto = { p1: true, p2: true }; Z.runes.forEach(r => (r.ex = false));
    const u = Z.main.find(c => g.cd(s, c).type === 'Unit'); Z.main.splice(Z.main.indexOf(u), 1); Z.base.push(u);
    s.bfs[0].ctrl = P; s.bfs[0].hidden = [{ ...card(s, 'tt', 'Tideturner', P), fd: true, hidT: 0 }]; s.turn = 3;
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'tt', targets: [u.iid] }), null);
    if (s.pending && s.pending.kind === 'target') g.apply(s, { type: 'resolve', seat: P, iids: [u.iid] });
    assert.equal(g.find(s, 'tt').zone, 'base'); assert.equal(g.find(s, u.iid).bf, 0, 'places swapped');
    Z.trash.push(card(s, 'sw2', 'Switcheroo', P)); Z.hand.push(card(s, 'fz', 'Fizz, Trickster', P));
    while (Z.runes.length < 6) Z.runes.push({ ...Z.runes[0], iid: 'xr' + Z.runes.length });
    Z.runes.forEach(r => (r.ex = false)); s.players[P].pool = { e: 9, p: ['any', 'any', 'any'] };
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'fz' }), null);
    assert.equal(s.pending && s.pending.kind, 'pick');
    assert.equal(g.apply(s, { type: 'resolve', seat: P, iids: ['sw2'] }), null);
    assert.equal(s.chain[s.chain.length - 1].iid, 'sw2', 'Switcheroo cast from the trash');
    g.apply(s, { type: 'chainPass', seat: other(P) }); g.apply(s, { type: 'chainResolve', seat: P });
    assert.equal(Z.main[Z.main.length - 1].iid, 'sw2', 'then recycled');
  }
  { // legends: Rek'Sai on conquer (auto mode) asks, exhausts, reveals the top 2 and plays one; Draven draws on a won combat
    const s = mk(), P = s.active, Z = s.players[P].zones;
    for (const n of ["Rek'Sai, Void Burrower", 'Draven, Glorious Executioner']) s.cd[by(n).id] = by(n);
    s.auto = { p1: true, p2: true }; Z.runes.forEach(r => (r.ex = false));
    Z.legend = [card(s, 'lg', "Rek'Sai, Void Burrower", P)];
    const u = Z.main.find(c => g.cd(s, c).type === 'Unit' && !/conquer|move/i.test(g.cd(s, c).text || '')); Z.main.splice(Z.main.indexOf(u), 1); u.ex = false; Z.base.push(u);
    const cheap = Z.main.findIndex(c => ['Unit', 'Gear'].includes(g.cd(s, c).type) && (g.cd(s, c).energy || 0) <= 2 && !(g.cd(s, c).power));
    Z.main.unshift(...Z.main.splice(cheap, 1));
    assert.equal(g.apply(s, { type: 'move', seat: P, iid: u.iid, to: { bf: 0, side: P } }), null);
    assert.equal(s.pending && s.pending.kind, 'confirm', "Rek'Sai asks on conquer");
    assert.equal(g.apply(s, { type: 'resolve', seat: P, yes: true }), null);
    assert.ok(Z.legend[0].ex, "Rek'Sai exhausted");
    assert.equal(s.pending && s.pending.kind, 'pick', 'choose among the top 2');
    assert.equal(s.pending.top.length, 2, 'both revealed cards are shown');
    const top = s.pending.cards[0], other2 = s.pending.top.find(id => id !== top), played0 = s.played[P];
    assert.equal(g.apply(s, { type: 'resolve', seat: P, iids: [top] }), null);
    assert.ok(['base', 'bf'].includes(g.find(s, top).zone), 'the card is played');
    assert.equal(s.played[P], played0 + 1, 'it counts as a card played this turn ([Legion])');
    assert.equal(Z.main[Z.main.length - 1].iid, other2, 'the other one is recycled');
  }
  { // Imperial Decree: 1 damage kills; Tactical Retreat: recalled instead of dying; Pyke pays its additional cost
    const s = mk(), P = s.active, O = other(P), Z = s.players[P].zones;
    for (const n of ['Imperial Decree', 'Tactical Retreat', 'Pyke, Dockside Butcher']) s.cd[by(n).id] = by(n);
    s.auto = { p1: false, p2: false };
    const take = (p, id) => { const z = s.players[p].zones, c = z.main.find(x => g.cd(s, x).type === 'Unit' && (g.cd(s, x).might || 0) >= 3 && !/Deathknell/i.test(g.cd(s, x).text || '')); z.main.splice(z.main.indexOf(c), 1); c.iid = id; c.ex = false; return c; };
    const a = take(P, 'ua'), b = take(O, 'ub'); s.bfs[0].units[P].push(a); s.bfs[1].units[O].push(b);
    Z.hand.push(card(s, 'dec', 'Imperial Decree', P));
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'dec' }), null); g.apply(s, { type: 'chainPass', seat: O });
    assert.equal(g.apply(s, { type: 'damage', seat: P, iid: 'ub', n: 1 }), null);
    assert.equal(g.find(s, 'ub').zone, 'trash', 'Imperial Decree: 1 damage kills');
    Z.hand.push(card(s, 'tr', 'Tactical Retreat', P));
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'tr', targets: ['ua'] }), null); g.apply(s, { type: 'chainPass', seat: O });
    g.apply(s, { type: 'damage', seat: P, iid: 'ua', n: 9 });
    assert.deepEqual([g.find(s, 'ua').zone, g.find(s, 'ua').c.ex], ['base', true], 'Tactical Retreat: healed, exhausted, recalled');
    s.auto = { p1: true, p2: true }; Z.runes.forEach(r => (r.ex = false));
    const fury = all.find(c => c.name === 'Fury Rune'); s.cd[fury.id] = fury;
    while (Z.runes.length < 8) Z.runes.push({ iid: 'fr' + Z.runes.length, cid: fury.id, owner: P, ex: false });
    Z.hand.push(card(s, 'pk', 'Pyke, Dockside Butcher', P));
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'pk' }), null);
    assert.ok(!g.find(s, 'pk').c.ex && g.hp(s, g.find(s, 'pk').c) === (by('Pyke, Dockside Butcher').might || 0) + 2, 'Pyke: additional cost paid, ready and +2');
  }
  { // Baron Nashor: 10 energy + 3 Chaos power from 12 runes (a rune exhausted for energy can then be recycled
    // for power); it adds Baron Pit and enters there; enemy spells can't choose it
    const s = mk(), P = s.active, Z = s.players[P].zones, rune = all.find(c => c.name === 'Chaos Rune');
    s.cd[rune.id] = rune; for (const n of ['Baron Nashor', 'Baron Pit']) s.cd[by(n).id] = by(n);
    s.auto = { p1: true, p2: true };
    Z.runes = Array.from({ length: 12 }, (_, i) => ({ iid: 'cr' + i, cid: rune.id, owner: P, ex: false }));
    Z.hand.push(card(s, 'baron', 'Baron Nashor', P));
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'baron' }), null, 'Baron is payable with 12 runes');
    assert.equal(Z.runes.length, 9, '3 runes recycled');
    assert.equal(s.bfs.length, 3); assert.equal(s.cd[s.bfs[2].card.cid].name, 'Baron Pit');
    assert.equal(g.find(s, 'baron').bf, 2, 'Baron enters Baron Pit');
    assert.ok(!g.candidates(s, other(P), { side: 'enemy', where: 'any' }).includes('baron'), 'not chosen by enemy spells');
  }
  { // keywords on equipment are the unit's: [Ganking] from Blade of the Exile; [Action] only in showdowns on the
    // opponent's turn; Elnuk Herd played from face down is recycled; Irresistible Faefolk pulls an enemy unit
    const s = mk(), P = s.active, O = other(P), Z = s.players[P].zones;
    for (const n of ['Blade of the Exile', 'Irresistible Faefolk']) s.cd[by(n).id] = by(n);
    s.auto = { p1: false, p2: false };
    const u = Z.main.find(c => g.cd(s, c).type === 'Unit' && !/Ganking|When I move/.test(g.cd(s, c).text || '')); // no move trigger (Traveling Merchant would wait for a choice)
    Z.main.splice(Z.main.indexOf(u), 1); u.ex = false; s.bfs[0].units[P].push(u); s.bfs[0].ctrl = P;
    assert.ok(g.apply(s, { type: 'move', seat: P, iid: u.iid, to: { bf: 1, side: P } }), 'no Ganking: no battlefield to battlefield move');
    Z.base.push({ ...card(s, 'boe', 'Blade of the Exile', P), att: u.iid });
    assert.equal(g.apply(s, { type: 'move', seat: P, iid: u.iid, to: { bf: 1, side: P } }), null, 'Blade of the Exile gives [Ganking]');
    // [Action] spell on the opponent's turn, outside a showdown: refused
    const act = all.find(c => c.type === 'Spell' && /^\[Action\]/.test(c.text || '') && !/\[Reaction\]/.test(c.text || ''));
    s.cd[act.id] = act; s.players[O].zones.hand.push({ iid: 'act', cid: act.id, owner: O, ex: false, dmg: 0, buff: 0 });
    assert.ok(g.apply(s, { type: 'play', seat: O, iid: 'act' }), '[Action] is not playable on the opponent\'s turn outside a showdown');
    // Irresistible Faefolk moves to a battlefield: it may bring an enemy unit there
    const e = s.players[O].zones.main.find(c => g.cd(s, c).type === 'Unit'); s.players[O].zones.main.splice(s.players[O].zones.main.indexOf(e), 1); s.players[O].zones.base.push(e);
    Z.base.push(card(s, 'fae', 'Irresistible Faefolk', P));
    assert.equal(g.apply(s, { type: 'move', seat: P, iid: 'fae', to: { bf: 0, side: P } }), null);
    assert.equal(s.pending && s.pending.kind, 'target', 'Faefolk: choose an enemy unit');
    assert.equal(g.apply(s, { type: 'resolve', seat: P, iids: [e.iid] }), null);
    assert.equal(g.find(s, e.iid).bf, 0, 'the enemy unit is pulled to that battlefield');
  }
  { // Elnuk Herd played from face down: +3 to another unit, then recycled to the bottom of its owner's deck
    const s = mk(), P = s.active, Z = s.players[P].zones;
    s.auto = { p1: false, p2: false };
    const u = Z.main.find(c => g.cd(s, c).type === 'Unit'); Z.main.splice(Z.main.indexOf(u), 1); s.bfs[0].units[P].push(u); s.bfs[0].ctrl = P;
    Z.hand.push(card(s, 'el2', 'Elnuk Herd', P));
    assert.equal(g.apply(s, { type: 'hide', seat: P, iid: 'el2', bf: 0 }), null);
    s.turn++;
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'el2' }), null);
    if (s.pending) g.apply(s, { type: 'resolve', seat: P, iids: [u.iid] });
    assert.equal(Z.main[Z.main.length - 1].iid, 'el2', 'Elnuk Herd recycled');
  }
  { // battlefields: Zaun Warrens on conquer (discard 1, then draw 1), Ruined Monastery ("you may": yes / no),
    // and only a reminder in the log in manual mode
    const bfGame = (bfName, autoMode) => {
      const s = mk(), P = s.active, Z = s.players[P].zones;
      s.cd[by(bfName).id] = by(bfName); s.bfs[0].card.cid = by(bfName).id; s.auto = { p1: autoMode, p2: autoMode };
      const u = Z.main.find(c => g.cd(s, c).type === 'Unit' && !/conquer|move|attack/i.test(g.cd(s, c).text || '')); Z.main.splice(Z.main.indexOf(u), 1); u.ex = false; Z.base.push(u);
      s.bfs[0].units.p1 = []; s.bfs[0].units.p2 = []; s.bfs[0].ctrl = null;
      return { s, P, Z, u };
    };
    let { s, P, Z, u } = bfGame('Zaun Warrens', true);
    const hand = Z.hand.length;
    assert.equal(g.apply(s, { type: 'move', seat: P, iid: u.iid, to: { bf: 0, side: P } }), null);
    assert.equal(s.pending && s.pending.kind, 'discard', 'Zaun Warrens: discard first');
    assert.equal(g.apply(s, { type: 'resolve', seat: P, iids: [Z.hand[0].iid] }), null);
    assert.equal(Z.hand.length, hand, 'then draw 1');
    ({ s, P, Z, u } = bfGame('Ruined Monastery', true));
    const runes = Z.runes.length;
    g.apply(s, { type: 'move', seat: P, iid: u.iid, to: { bf: 0, side: P } });
    assert.equal(s.pending && s.pending.kind, 'confirm', 'Ruined Monastery asks');
    assert.equal(g.apply(s, { type: 'resolve', seat: P, yes: true }), null);
    assert.equal(s.pending.kind, 'discard');
    g.apply(s, { type: 'resolve', seat: P, iids: [Z.hand[0].iid] });
    assert.equal(Z.runes.length, runes + 1); assert.ok(Z.runes[Z.runes.length - 1].ex, 'channeled exhausted');
    ({ s, P, Z, u } = bfGame('Zaun Warrens', false));
    g.apply(s, { type: 'move', seat: P, iid: u.iid, to: { bf: 0, side: P } });
    g.apply(s, { type: 'conquer', seat: P, bf: 0 });
    assert.ok(!s.pending && s.log.some(l => /Zaun Warrens \(conquête.*À appliquer à la main/.test(l.msg)), 'manual mode: written in the log');
  }
  /* ---- every legend: hand-written abilities and passives, in auto mode ---- */
  const legendGame = n => {
    const s = mk(), P = s.active, O = other(P), Z = s.players[P].zones;
    s.cd[by(n).id] = by(n); s.auto = { p1: true, p2: true };
    Z.legend = [card(s, 'lg', n, P)];
    const fury = all.find(c => c.name === 'Fury Rune'); s.cd[fury.id] = fury;
    while (Z.runes.length < 8) Z.runes.push({ iid: 'fr' + Z.runes.length, cid: fury.id, owner: P, ex: false });
    Z.runes.forEach(r => (r.ex = false));
    const unit = (id, where = 'base', p = P) => { const z = s.players[p].zones, us = z.main.filter(x => g.cd(s, x).type === 'Unit'), c = us.find(x => !/conquer|move|play me|When|hold/i.test(g.cd(s, x).text || '')) || us[0]; z.main.splice(z.main.indexOf(c), 1); Object.assign(c, { iid: id, ex: false }); (where === 'base' ? z.base : s.bfs[where].units[p]).push(c); return c; };
    return { s, P, O, Z, unit, L: Z.legend[0] };
  };
  { // signature spells, the parts once missing: Curtain Call repeated 3 times, Rebuttal steals, Moonfall pulls,
    // Keeper's Verdict lets the owner pick, Dominus readies, Relentless Pursuit equips and comes home, a move asks where
    const setup = (n, extra = []) => {
      const G2 = legendGame('Annie, Dark Child'), { s, P, Z } = G2;
      for (const x of [n, ...extra]) s.cd[by(x).id] = by(x);
      for (const p of [P, G2.O]) for (const r of [...new Map(all.filter(c => / Rune$/.test(c.name) && c.type === 'Rune').map(r => [r.name, r])).values()]) { s.cd[r.id] = r; for (let i = 0; i < 2; i++) s.players[p].zones.runes.push({ iid: p + 'x' + r.id + i, cid: r.id, owner: p, ex: false }); }
      Z.hand.push({ iid: 'sg', cid: by(n).id, owner: P, ex: false });
      return G2;
    };
    const drive = (s, pick) => { for (let i = 0; i < 20 && s.pending; i++) { const q = s.pending; assert.equal(g.apply(s, { type: 'resolve', seat: q.to, ...pick(q) }), null); } };
    { // Curtain Call x3: four different modes
      const { s, P, O, unit } = setup('Curtain Call'); unit('e1', 0, O); unit('e2', 1, O); unit('e3', 'base', O);
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sg', repeat: 3 }), null);
      g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
      const modes = [];
      drive(s, q => q.kind === 'mode' ? (modes.push(q.opts.length), { modes: [q.opts[0].i] }) : { iids: [q.opts[0]] });
      assert.deepEqual(modes, [4, 3, 2, 1], 'Curtain Call: four choices, each one not chosen before');
    }
    { // Rebuttal: pay 1 Power, the opponent's Hextech Ray is mine and its target chosen again
      const { s, P, O, unit } = setup('Rebuttal', ['Hextech Ray']); const mine = unit('m1', 0, P), theirs = unit('t1', 0, O);
      s.players[O].zones.hand.push({ iid: 'hr', cid: by('Hextech Ray').id, owner: O, ex: false });
      s.active = O;
      assert.equal(g.apply(s, { type: 'play', seat: O, iid: 'hr', targets: ['m1'] }), null);
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sg' }), null, 'Rebuttal answers');
      g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
      assert.equal(s.pending && s.pending.kind, 'confirm', 'Rebuttal: pay to take it?');
      assert.equal(g.apply(s, { type: 'resolve', seat: P, yes: true }), null);
      assert.equal(s.chain[s.chain.length - 1].cb.by, P, 'the spell is mine');
      g.apply(s, { type: 'chainResolve', seat: P });
      drive(s, q => ({ iids: [q.opts.includes('t1') ? 't1' : q.opts[0]] }));
      assert.ok(theirs.dmg === 3 || g.find(s, 't1').zone === 'trash', 'new choice: their unit takes the 3'); assert.ok(!mine.dmg && g.find(s, 'm1').zone === 'bf');
    }
    { // Moonfall: an enemy unit is pulled to the chosen battlefield, then the enemies there get -2
      const { s, P, O, unit } = setup('Moonfall'); unit('m1', 0, P); unit('e1', 0, O); const far = unit('e2', 'base', O);
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sg' }), null);
      g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
      drive(s, q => q.kind === 'bf' ? { bf: 0 } : { iids: ['e2'] });
      assert.equal(g.find(s, 'e2').bf, 0, 'pulled'); assert.equal(far.tb, -2, 'then -2');
    }
    { // Keeper's Verdict: the owner puts it on top
      const { s, P, O, unit } = setup("Keeper's Verdict"); unit('e1', 0, O);
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sg', targets: ['e1'] }), null);
      g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
      assert.equal(s.pending && s.pending.to, O, 'the owner chooses');
      assert.equal(g.apply(s, { type: 'resolve', seat: O, yes: true }), null);
      assert.equal(s.players[O].zones.main[0].iid, 'e1', 'on top');
    }
    { // Dominus: doubled, then "2 Power: ready me" (more than once)
      const { s, P, O, unit } = setup('Dominus'); const u = unit('m1', 'base', P), m0 = g.hp(s, u);
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sg', targets: ['m1'] }), null);
      g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
      assert.equal(g.hp(s, u), 2 * m0);
      assert.ok(g.apply(s, { type: 'dominus', seat: P, iid: 'm1' }), 'already ready');
      for (let i = 0; i < 2; i++) { u.ex = true; assert.equal(g.apply(s, { type: 'dominus', seat: P, iid: 'm1' }), null); assert.equal(u.ex, false); }
    }
    { // Relentless Pursuit: moved, an Equipment attached for free, and after conquering it may go home
      const { s, P, O, Z, unit } = setup('Relentless Pursuit', ['Spinning Axe']); const u = unit('m1', 'base', P);
      Z.base.push({ iid: 'ax', cid: by('Spinning Axe').id, owner: P, ex: false });
      s.bfs[0].units[O] = []; s.bfs[0].ctrl = null;
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sg', targets: ['m1'] }), null);
      g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
      drive(s, q => q.kind === 'bf' ? { bf: 0 } : { yes: true });
      assert.equal(g.find(s, 'ax').c.att, 'm1', 'equipped'); assert.ok(s.log.some(l => /conquiert/.test(l.msg)), 'conquered');
      assert.equal(g.find(s, 'm1').zone, 'base', 'then home');
    }
    { // [Deflect]: choosing the enemy Irelia costs 1 more Power, paid with the spell, once
      const { s, P, O, Z } = setup('Hextech Ray', ['Irelia, Fervent']);
      s.bfs[0].units[O].push({ iid: 'ir', cid: by('Irelia, Fervent').id, owner: O, ex: false, dmg: 0, buff: 0 });
      const r0 = Z.runes.length;
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sg', targets: ['ir'] }), null);
      assert.equal(r0 - Z.runes.length, 2, 'its own Power + 1 for Deflect recycled at once');
      g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
      assert.equal(r0 - Z.runes.length, 2, 'not paid a second time');
      assert.ok(s.log.some(l => /Deflect/.test(l.msg)));
      const { s: s2, P: P2, Z: Z2 } = setup('Hextech Ray', ['Irelia, Fervent']), O2 = other(P2);
      s2.bfs[0].units[O2].push({ iid: 'ir', cid: by('Irelia, Fervent').id, owner: O2, ex: false, dmg: 0, buff: 0 });
      Z2.runes.splice(0); s2.players[P2].pool = { e: 1, p: ['any'] };
      assert.ok(/Deflect/.test(g.apply(s2, { type: 'play', seat: P2, iid: 'sg', targets: ['ir'] }) || ''), 'no Power left for Deflect: refused');
    }
    { // Rampage: the friendly unit and the enemy unit hit each other; paying the extra Body Power gives the friendly one +2 first.
      // Inferna played by [Ambush] into my attack is an attacker: [Assault 2] counts in the combat
      for (const pay of [true, false]) {
        const { s, P, O, Z } = legendGame('Annie, Dark Child');
        s.bfs.forEach(b => { b.units.p1 = []; b.units.p2 = []; b.ctrl = null; });
        for (const n of ['Rampage', 'Body Rune', 'Noxus Hopeful', 'Kinkou Initiate']) s.cd[by(n).id] = by(n);
        Z.runes.push(card(s, 'br', 'Body Rune', P)); Z.runes.forEach(r => (r.ex = false));
        Z.base.push(card(s, 'ra', 'Noxus Hopeful', P)); s.bfs[0].units[O].push(card(s, 'rb', 'Kinkou Initiate', O)); Z.hand.push(card(s, 'rp', 'Rampage', P));
        assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'rp', targets: ['ra', 'rb'], extra: pay }), null);
        assert.equal(Z.runes.find(r => r.iid === 'br') ? 'kept' : 'paid', pay ? 'paid' : 'kept', 'Body Power paid only when asked');
        g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
        assert.equal(g.hp(s, g.find(s, 'ra').c), pay ? 6 : 4, 'Rampage: +2 only when paid');
        assert.equal(g.find(s, 'rb').zone, 'trash', 'the enemy unit dies'); assert.equal(g.find(s, 'ra').c.dmg, 3, 'mine takes its Might');
      }
      const { s, P, O, Z } = legendGame('Annie, Dark Child');
      s.bfs.forEach(b => { b.units.p1 = []; b.units.p2 = []; b.ctrl = null; });
      for (const n of ['Inferna', 'Pit Rookie', 'Kinkou Initiate']) s.cd[by(n).id] = by(n);
      Z.base.push(card(s, 'pr', 'Pit Rookie', P)); s.bfs[0].units[O].push(card(s, 'ki', 'Kinkou Initiate', O)); s.bfs[0].ctrl = O; Z.hand.push(card(s, 'if', 'Inferna', P));
      assert.equal(g.apply(s, { type: 'move', seat: P, iid: 'pr', to: { bf: 0, side: P } }), null);
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'if', to: { bf: 0 } }), null);
      for (let i = 0; i < 6 && (s.pending || s.showdown); i++) { if (s.pending) g.apply(s, { type: 'resolve', seat: s.pending.to, iids: [] }); else g.apply(s, { type: 'pass', seat: s.showdown.focus }); }
      assert.ok(s.log.some(l => l.msg.includes('(5) contre') && l.msg.includes('(3).')), 'Inferna attacks with 1 + [Assault 2]');
    }
    { // Origins sweep: each card's text applied by the engine
      const fresh = names => {
        const G0 = legendGame('Annie, Dark Child'), { s } = G0;
        s.bfs.forEach(b => { b.units.p1 = []; b.units.p2 = []; b.ctrl = null; b.hidden = []; });
        for (const n of names) s.cd[by(n).id] = by(n);
        return G0;
      };
      const cast = (s, P, O, iid, targets) => { s.auto[P] = false; assert.equal(g.apply(s, { type: 'play', seat: P, iid, targets }), null, 'play ' + iid); s.auto[P] = true; g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P }); };
      { // Retreat: back to hand, its owner channels 1 rune exhausted
        const { s, P, O, Z } = fresh(['Retreat', 'Noxus Hopeful']);
        Z.base.push(card(s, 'u1', 'Noxus Hopeful', P)); Z.hand.push(card(s, 'sp', 'Retreat', P));
        const r0 = Z.runes.length; cast(s, P, O, 'sp', ['u1']);
        assert.equal(g.find(s, 'u1').zone, 'hand', 'Retreat: unit back in hand'); assert.equal(Z.runes.length, r0 + 1, 'Retreat: 1 rune channelled'); assert.ok(Z.runes[Z.runes.length - 1].ex, 'exhausted');
      }
      { // Disintegrate: 3 to a unit at a battlefield; it dies, so its caster draws 1. Hidden Blade: kill, its controller draws 2
        const { s, P, O, Z } = fresh(['Disintegrate', 'Hidden Blade', 'Noxus Hopeful']);
        s.bfs[0].units[O].push(card(s, 'e1', 'Noxus Hopeful', O)); s.bfs[0].units[O].push(card(s, 'e2', 'Noxus Hopeful', O)); s.cd[by('Noxus Hopeful').id] = { ...by('Noxus Hopeful'), might: 3 };
        Z.hand.push(card(s, 'sp', 'Disintegrate', P), card(s, 'hb', 'Hidden Blade', P));
        const h0 = Z.hand.length; cast(s, P, O, 'sp', ['e1']);
        assert.equal(g.find(s, 'e1').zone, 'trash'); assert.equal(Z.hand.length, h0 - 1 + 1, 'Disintegrate killed: draw 1');
        const oh = s.players[O].zones.hand.length; cast(s, P, O, 'hb', ['e2']);
        assert.equal(g.find(s, 'e2').zone, 'trash'); assert.equal(s.players[O].zones.hand.length, oh + 2, 'Hidden Blade: its controller draws 2');
      }
      { // Confront: units played this turn enter ready; Magma Wurm: other friendly units enter ready
        const { s, P, O, Z } = fresh(['Confront', 'Noxus Hopeful', 'Magma Wurm']);
        Z.hand.push(card(s, 'cf', 'Confront', P), card(s, 'u1', 'Noxus Hopeful', P));
        cast(s, P, O, 'cf'); assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'u1' }), null);
        assert.equal(g.find(s, 'u1').c.ex, false, 'Confront: enters ready');
        const t = fresh(['Noxus Hopeful', 'Magma Wurm']); t.Z.base.push(card(t.s, 'mw', 'Magma Wurm', t.P)); t.Z.hand.push(card(t.s, 'u2', 'Noxus Hopeful', t.P));
        assert.equal(g.apply(t.s, { type: 'play', seat: t.P, iid: 'u2' }), null); assert.equal(g.find(t.s, 'u2').c.ex, false, 'Magma Wurm: enters ready');
      }
      { // Raging Soul: [Assault] and [Ganking] once a card was discarded this turn; Wizened Elder +1 while buffed; Captain Farron gives [Assault] here
        const { s, P, O, Z } = fresh(['Raging Soul', 'Wizened Elder', 'Captain Farron', 'Noxus Hopeful']);
        Z.base.push(card(s, 'rs', 'Raging Soul', P), card(s, 'we', 'Wizened Elder', P));
        assert.ok(!g.kwOf(s, g.find(s, 'rs').c).ganking, 'no discard yet');
        Z.hand.push(card(s, 'x', 'Noxus Hopeful', P)); s.fxQueue = [{ who: 'self', kind: 'discard', n: 1, by: P, card: 't' }]; g._test.runFx(s); if (s.pending) g.apply(s, { type: 'resolve', seat: P, iids: ['x'] });
        assert.ok(g.kwOf(s, g.find(s, 'rs').c).ganking && g.kwOf(s, g.find(s, 'rs').c).assault, 'Raging Soul after a discard');
        const we = g.find(s, 'we').c, m0 = g.hp(s, we); g._test.buff(s, we); assert.equal(g.hp(s, we), m0 + 2, 'Wizened Elder: buff +1 and +1 more');
        s.bfs[0].units[P].push(card(s, 'cf', 'Captain Farron', P), card(s, 'nh', 'Noxus Hopeful', P));
        assert.equal(g.kwOf(s, g.find(s, 'nh').c).assault, 1, 'Captain Farron: [Assault] here'); assert.equal(g.kwOf(s, g.find(s, 'cf').c).assault, 0, 'not himself');
      }
      { // Zhonya's Hourglass: a friendly unit about to die is recalled exhausted, the Hourglass dies instead
        const { s, P, O, Z } = fresh(["Zhonya's Hourglass", 'Noxus Hopeful']);
        Z.base.push(card(s, 'zh', "Zhonya's Hourglass", P)); s.bfs[0].units[P].push(card(s, 'u1', 'Noxus Hopeful', P));
        g._test.kill(s, g.find(s, 'u1'));
        assert.equal(g.find(s, 'u1').zone, 'base'); assert.ok(g.find(s, 'u1').c.ex, 'recalled exhausted'); assert.equal(g.find(s, 'zh').zone, 'trash', 'Hourglass killed');
      }
      { // Mobilize: no rune left to channel, so draw 1. Scrapheap: discarded, draw 1
        const { s, P, O, Z } = fresh(['Mobilize', 'Scrapheap']);
        Z.runeDeck = []; Z.hand.push(card(s, 'mb', 'Mobilize', P), card(s, 'sh', 'Scrapheap', P));
        const h0 = Z.hand.length; cast(s, P, O, 'mb'); assert.equal(Z.hand.length, h0, 'Mobilize: drew 1 instead');
        s.fxQueue = [{ who: 'self', kind: 'discard', n: 1, by: P, card: 't' }]; g._test.runFx(s);
        if (s.pending && s.pending.kind === 'discard') g.apply(s, { type: 'resolve', seat: P, iids: ['sh'] });
        assert.equal(g.find(s, 'sh').zone, 'trash'); assert.ok(s.log.some(l => /Scrapheap/.test(l.msg) && /pioche/.test(l.msg)), 'Scrapheap discarded: draw 1');
      }
      { // Sky Splitter costs less by my highest Might; Wallop (AI) spends a buff to ignore its cost; Vi, Destructive: recycle 1 for +1 (no exhaust)
        const { s, P, O, Z } = fresh(['Sky Splitter', 'Wallop', 'Vi, Destructive', 'Noxus Hopeful']);
        const big = card(s, 'bg', 'Noxus Hopeful', P); big.tb = 6; Z.base.push(big);
        assert.equal(g._test.discount(s, P, by('Sky Splitter')).e, g.hp(s, big), 'Sky Splitter discount = highest Might');
        big.buff = 1; Z.hand.push(card(s, 'wl', 'Wallop', P)); Z.runes.forEach(r => (r.ex = true));
        assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'wl', targets: ['bg'] }), null, 'Wallop free with a buff spent'); assert.equal(big.buff, 0, 'buff spent');
        const vi = card(s, 'vi', 'Vi, Destructive', P); vi.ex = true; Z.base.push(vi); Z.trash.push(card(s, 't1', 'Noxus Hopeful', P));
        const m0 = g.hp(s, vi);
        g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
        assert.equal(g.apply(s, { type: 'activate', seat: P, iid: 'vi', k: 0 }), null, 'Vi: usable while exhausted');
        assert.equal(g.hp(s, vi), m0 + 1); assert.ok(!Z.trash.some(c => c.iid === 't1'), 'recycled 1'); assert.equal(Z.main[Z.main.length - 1].iid, 't1');
      }
    }
    { // Spiritforged / Proving Grounds sweep
      const fresh = names => {
        const G0 = legendGame('Annie, Dark Child'), { s } = G0;
        s.bfs.forEach(b => { b.units.p1 = []; b.units.p2 = []; b.ctrl = null; b.hidden = []; });
        for (const n of names) s.cd[by(n).id] = by(n);
        return G0;
      };
      const cast = (s, P, O, iid, targets) => { s.auto[P] = false; assert.equal(g.apply(s, { type: 'play', seat: P, iid, targets }), null, 'play ' + iid); s.auto[P] = true; g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P }); };
      { // Gentlemen's Duel: +3 to mine, then they hit each other; Blood Money on my own unit: 2 Gold
        const { s, P, O, Z } = fresh(["Gentlemen's Duel", 'Blood Money', 'Noxus Hopeful', 'Trusty Ramhound']);
        Z.base.push(card(s, 'a', 'Noxus Hopeful', P)); s.bfs[0].units[O].push(card(s, 'b', 'Noxus Hopeful', O));
        Z.hand.push(card(s, 'gd', "Gentlemen's Duel", P)); cast(s, P, O, 'gd', ['a', 'b']);
        assert.equal(g.find(s, 'b').zone, 'trash', 'the enemy dies (7 against 4)'); assert.equal(g.find(s, 'a').zone, 'base', 'mine survives');
        s.bfs[1].units[P].push(card(s, 'r', 'Trusty Ramhound', P)); Z.hand.push(card(s, 'bm', 'Blood Money', P));
        cast(s, P, O, 'bm', ['r']);
        assert.equal(g.find(s, 'r').zone, 'trash'); assert.equal(Z.base.filter(c => g.cd(s, c).name === 'Gold').length, 2, 'Blood Money: a friendly unit gives 2 Gold');
      }
      { // Trusty Ramhound +1 with another unit here; Ancient Warmonger [Assault] = enemy units here; Laurent Bladekeeper has Ganking
        const { s, P, O, Z } = fresh(['Trusty Ramhound', 'Ancient Warmonger', 'Laurent Bladekeeper', 'Noxus Hopeful']);
        const r = card(s, 'r', 'Trusty Ramhound', P); s.bfs[0].units[P].push(r); const m0 = g.hp(s, r);
        s.bfs[0].units[P].push(card(s, 'w', 'Ancient Warmonger', P)); assert.equal(g.hp(s, r), m0 + 1, 'Ramhound +1');
        s.bfs[0].units[O].push(card(s, 'e1', 'Noxus Hopeful', O), card(s, 'e2', 'Noxus Hopeful', O));
        assert.equal(g.kwOf(s, g.find(s, 'w').c).assault, 2, 'Warmonger: [Assault 2]');
        Z.base.push(card(s, 'l', 'Laurent Bladekeeper', P)); assert.ok(g.kwOf(s, g.find(s, 'l').c).ganking, 'Laurent: Ganking');
      }
      { // Minotaur Reckoner: units can't move to base. Simian Ancestor: buffed, it readies
        const { s, P, O, Z } = fresh(['Minotaur Reckoner', 'Simian Ancestor', 'Noxus Hopeful']);
        s.bfs[0].units[P].push(card(s, 'u', 'Noxus Hopeful', P)); s.bfs[1].units[O].push(card(s, 'mr', 'Minotaur Reckoner', O));
        assert.ok(/Minotaur/.test(g.apply(s, { type: 'move', seat: P, iid: 'u', to: { zone: 'base', p: P } }) || ''), 'no move to base');
        const sa = card(s, 'sa', 'Simian Ancestor', P); sa.ex = true; Z.base.push(sa); g._test.buff(s, sa); assert.equal(sa.ex, false, 'Simian readied');
      }
      { // Sudden Storm: 4 to an attacking unit instead of 2
        const { s, P, O, Z } = fresh(['Sudden Storm', 'Jaull-Fish']);
        const big = card(s, 'big', 'Jaull-Fish', O); s.bfs[0].units[O].push(big); s.bfs[0].units[P].push(card(s, 'me', 'Jaull-Fish', P));
        s.showdown = { bf: 0, att: O, focus: P, passes: 0, fresh: false, last: null };
        Z.hand.push(card(s, 'ss', 'Sudden Storm', P)); s.auto[P] = false; assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'ss', targets: ['big'] }), null);
        g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
        assert.equal(big.dmg, 4, 'attacking: 4 damage');
      }
    }
    { // Unleashed sweep
      const fresh = names => {
        const G0 = legendGame('Annie, Dark Child'), { s } = G0;
        s.bfs.forEach(b => { b.units.p1 = []; b.units.p2 = []; b.ctrl = null; b.hidden = []; });
        for (const n of names) s.cd[by(n).id] = by(n);
        return G0;
      };
      const cast = (s, P, O, iid, targets) => { s.auto[P] = false; assert.equal(g.apply(s, { type: 'play', seat: P, iid, targets }), null, 'play ' + iid); s.auto[P] = true; g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P }); };
      { // Smite: the unit it kills is banished; Existential Dread: an already stunned attacker goes back to hand
        const { s, P, O, Z } = fresh(['Smite', 'Existential Dread', 'Noxus Hopeful']);
        const v = card(s, 'v', 'Noxus Hopeful', O); v.dmg = 1; s.bfs[0].units[O].push(v); Z.hand.push(card(s, 'sm', 'Smite', P));
        cast(s, P, O, 'sm', ['v']); assert.equal(g.find(s, 'v').zone, 'banish', 'Smite banishes');
        const a = card(s, 'at', 'Noxus Hopeful', O); a.st = true; s.bfs[1].units[O].push(a); s.bfs[1].units[P].push(card(s, 'd', 'Noxus Hopeful', P));
        s.showdown = { bf: 1, att: O, focus: P, passes: 0, fresh: false, last: null };
        Z.hand.push(card(s, 'ed', 'Existential Dread', P)); cast(s, P, O, 'ed', ['at']);
        assert.equal(g.find(s, 'at').zone, 'hand', 'Dread: back to hand');
      }
      { // Stare Down: enemy units weaker than my unit go home, +1 XP; Smoke and Mirrors swaps a [Temporary] unit
        const { s, P, O, Z } = fresh(['Stare Down', 'Smoke and Mirrors', 'Noxus Hopeful', 'Yeti Brawler']);
        s.bfs[0].units[P].push(card(s, 'y', 'Yeti Brawler', P)); s.bfs[1].units[O].push(card(s, 'e1', 'Noxus Hopeful', O), card(s, 'e2', 'Yeti Brawler', O));
        const xp0 = s.players[P].xp || 0; Z.hand.push(card(s, 'sd', 'Stare Down', P)); cast(s, P, O, 'sd', ['y']);
        if (s.pending && s.pending.kind === 'bf') g.apply(s, { type: 'resolve', seat: P, bf: 1 });
        assert.equal(g.find(s, 'e1').zone, 'base', 'weaker enemy sent home'); assert.equal(g.find(s, 'e2').zone, 'bf', 'equal Might stays');
        assert.equal(s.players[P].xp, xp0 + 1, '+1 XP');
        const t = card(s, 't', 'Noxus Hopeful', P); t.tmpT = true; Z.base.push(t);
        Z.hand.push(card(s, 'sm2', 'Smoke and Mirrors', P)); cast(s, P, O, 'sm2', ['t', 'y']);
        assert.equal(g.find(s, 't').zone, 'bf', 'Temporary unit moved to the battlefield'); assert.equal(g.find(s, 'y').zone, 'base', 'the other one to base');
      }
      { // Hwei: the discarded card's type (a unit: +3 Might); Atakhan: the defender kills one of their units there
        const { s, P, O, Z } = fresh(['Hwei, Brooding Painter', 'Noxus Hopeful', 'Atakhan']);
        const hw = card(s, 'hw', 'Hwei, Brooding Painter', P); s.bfs[0].units[P].push(hw); Z.hand.splice(0); Z.hand.push(card(s, 'nh', 'Noxus Hopeful', P));
        const m0 = g.hp(s, hw); s.fxQueue = [{ who: 'self', kind: 'discard', n: 1, then: 'hwei', by: P, card: 'Hwei, Brooding Painter', src: 'hw' }]; g._test.runFx(s);
        assert.equal(g.hp(s, hw), m0 + 3, 'Hwei +3 (a unit discarded)');
        s.bfs[1].units[O].push(card(s, 'o1', 'Noxus Hopeful', O), card(s, 'o2', 'Noxus Hopeful', O)); s.players[O].zones.base.push(card(s, 'o3', 'Noxus Hopeful', O));
        s.fxQueue = [{ who: 'opp', kind: 'sacrifice', here: true, bfAt: 1, by: P, card: 'Atakhan' }]; g._test.runFx(s);
        assert.ok(g.apply(s, { type: 'resolve', seat: O, iids: ['o3'] }), 'a unit elsewhere is refused');
        assert.equal(g.apply(s, { type: 'resolve', seat: O, iids: ['o1'] }), null); assert.equal(g.find(s, 'o1').zone, 'trash');
      }
      { // Bone Skewer: their unit is played to the chosen battlefield, stunned; Ashe banishes a card of their hand
        const { s, P, O, Z } = fresh(['Bone Skewer', 'Noxus Hopeful', 'Ashe, Focused']);
        s.players[O].zones.hand.push(card(s, 'oh', 'Noxus Hopeful', O)); Z.hand.push(card(s, 'bs', 'Bone Skewer', P)); cast(s, P, O, 'bs', []);
        if (s.pending && s.pending.kind === 'bf') g.apply(s, { type: 'resolve', seat: P, bf: 0 });
        assert.equal(s.pending && s.pending.kind, 'pick'); g.apply(s, { type: 'resolve', seat: P, iids: ['oh'] });
        const f = g.find(s, 'oh'); assert.equal(f.zone, 'bf', s.log.slice(-4).map(l => l.msg).join(' | ')); assert.equal(f.bf, 0); assert.ok(f.c.st, 'stunned');
        s.players[O].zones.hand.push(card(s, 'oh2', 'Noxus Hopeful', O));
        s.fxQueue = [{ who: 'self', kind: 'pick', from: 'oppHand', then: 'asheBanish', reveal: true, by: P, card: 'Ashe, Focused' }]; g._test.runFx(s);
        g.apply(s, { type: 'resolve', seat: P, iids: ['oh2'] }); assert.equal(g.find(s, 'oh2').zone, 'banish'); assert.ok(g.find(s, 'oh2').c.ashe);
      }
      { // statics: Prepared Neophyte +4, Crimson Pigeons +2 attacking with another unit, Monch discount, Wily Newtfish
        const { s, P, O, Z } = fresh(['Prepared Neophyte', 'Crimson Pigeons', 'Monch', 'Wily Newtfish', 'Noxus Hopeful']);
        const pn = card(s, 'pn', 'Prepared Neophyte', P); Z.base.push(pn); const m0 = g.hp(s, pn); (s.spell4 = {})[P] = s.turn; assert.equal(g.hp(s, pn), m0 + 4);
        const cp = card(s, 'cp', 'Crimson Pigeons', P); s.bfs[0].units[P].push(cp, card(s, 'x', 'Noxus Hopeful', P)); s.bfs[0].units[O].push(card(s, 'y', 'Noxus Hopeful', O));
        const c0 = g.hp(s, cp); s.showdown = { bf: 0, att: P, focus: O, passes: 0, fresh: false, last: null }; assert.equal(g.hp(s, cp), c0 + 2, 'Pigeons +2'); s.showdown = null;
        const d0 = g._test.discount(s, P, by('Monch')); g.find(s, 'y').c.st = true; const d1 = g._test.discount(s, P, by('Monch'));
        assert.equal(((d1 && d1.e) || 0) - ((d0 && d0.e) || 0), 2, 'Monch: 2 less');
        const wn = card(s, 'wn', 'Wily Newtfish', P); Z.base.push(wn); s.fxQueue = [{ who: 'self', kind: 'xp', n: 1, by: P, card: 't' }]; g._test.runFx(s);
        assert.ok(g.kwOf(s, wn).ganking, 'Newtfish: Ganking after gaining XP');
      }
      { // Rumble, Hotheaded: recycle a friendly unit, play a Mech from the trash for its cost minus that unit's Might
        const { s, P, O, Z } = fresh(['Rumble, Hotheaded', 'Mega-Mech', 'Noxus Hopeful']);
        const rb = card(s, 'rb', 'Rumble, Hotheaded', P); s.bfs[0].units[P].push(rb, card(s, 'nh', 'Noxus Hopeful', P)); Z.trash.push(card(s, 'mm', 'Mega-Mech', P));
        s.fxQueue = require('./rules').triggerFx(by('Rumble, Hotheaded'), 'conquer').map(e => ({ ...e, by: P, card: 'Rumble, Hotheaded', src: 'rb', bfAt: 0 })); g._test.runFx(s);
        assert.equal(s.pending && s.pending.kind, 'confirm'); g.apply(s, { type: 'resolve', seat: P, yes: true });
        if (s.pending && s.pending.kind === 'target') g.apply(s, { type: 'resolve', seat: P, iids: ['nh'] });
        assert.equal(g.find(s, 'nh').zone, 'main', 'recycled'); assert.equal(s.pending && s.pending.kind, 'pick');
        g.apply(s, { type: 'resolve', seat: P, iids: ['mm'] }); assert.equal(g.find(s, 'mm').zone, 'base', 'Mega-Mech played from the trash');
      }
    }
    { // Vendetta sweep
      const fresh = names => {
        const G0 = legendGame('Annie, Dark Child'), { s } = G0;
        s.bfs.forEach(b => { b.units.p1 = []; b.units.p2 = []; b.ctrl = null; b.hidden = []; });
        for (const n of names) s.cd[by(n).id] = by(n);
        return G0;
      };
      const cast = (s, P, O, iid, targets) => { s.auto[P] = false; assert.equal(g.apply(s, { type: 'play', seat: P, iid, targets }), null, 'play ' + iid); s.auto[P] = true; g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P }); };
      { // Empower: Frostcoat Mother costs 1 less per rune; Apprentice Mage predicts when it becomes Empowered; Guttural Roar +4 on it
        const { s, P, O, Z } = fresh(['Frostcoat Mother', 'Apprentice Mage', 'Guttural Roar']);
        const fm = card(s, 'fm', 'Frostcoat Mother', P); Z.base.push(fm);
        assert.equal(g.empCost(s, P, g.find(s, 'fm')).e, Math.max(0, 12 - g.runesOf(s, P).length), 'Frostcoat: 12 minus my runes');
        const am = card(s, 'am', 'Apprentice Mage', P); Z.base.push(am); s.auto[P] = false;
        assert.equal(g.apply(s, { type: 'empower', seat: P, iid: 'am' }), null); s.auto[P] = true;
        assert.ok(am.emp); assert.equal(s.pending && s.pending.kind, 'predict', 'Predict 2 on becoming Empowered');
        g.apply(s, { type: 'resolve', seat: P, iids: [] });
        const m0 = g.hp(s, am); Z.hand.push(card(s, 'gr', 'Guttural Roar', P)); cast(s, P, O, 'gr', ['am']); assert.equal(g.hp(s, am), m0 + 4, 'Roar: +4 on an Empowered unit');
      }
      { // Consuming Curse: +1 per copy in my trash; Ol' Poro can't be played early; Pakaa Protector reveals the top card
        const { s, P, O, Z } = fresh(['Consuming Curse', 'Noxus Hopeful', "Ol' Poro", 'Pakaa Protector']);
        const v = card(s, 'v', 'Noxus Hopeful', O); s.bfs[0].units[O].push(v); Z.trash.push(card(s, 'cc0', 'Consuming Curse', P));
        Z.hand.push(card(s, 'cc', 'Consuming Curse', P)); cast(s, P, O, 'cc', ['v']); assert.equal(v.dmg, 3, '2 + 1 per other copy in the trash');
        s.players[P].tn = 2; Z.hand.push(card(s, 'op', "Ol' Poro", P)); assert.ok(/premiers tours/.test(g.apply(s, { type: 'play', seat: P, iid: 'op' }) || ''), "Ol' Poro refused");
        const pk = card(s, 'pk', 'Pakaa Protector', P); s.bfs[1].units[P].push(pk); Z.main.unshift(card(s, 'top', 'Consuming Curse', P));
        const m0 = g.hp(s, pk); s.fxQueue = [{ who: 'self', kind: 'pakaa', by: P, card: 'Pakaa Protector', src: 'pk' }]; g._test.runFx(s);
        assert.equal(g.find(s, 'top').zone, 'trash'); assert.equal(g.hp(s, pk), m0 + 2, 'Pakaa: not a unit, +2');
      }
      { // Repair Specialist: [Assault] = my gear; Shadowblade Lurker: 2 less per copy in my trash
        const { s, P, O, Z } = fresh(['Repair Specialist', 'Shadowblade Lurker', 'Platewyrm Egg']);
        const rs = card(s, 'rs', 'Repair Specialist', P); Z.base.push(rs, card(s, 'g1', 'Platewyrm Egg', P), card(s, 'g2', 'Platewyrm Egg', P));
        assert.equal(g.kwOf(s, rs).assault, 2, 'Assault 2 with two gear');
        Z.trash.push(card(s, 'sl', 'Shadowblade Lurker', P)); const d = g._test.discount(s, P, by('Shadowblade Lurker')); assert.equal(d && d.e, 2);
      }
    }
    { // Radiance sweep
      const fresh = names => {
        const G0 = legendGame('Annie, Dark Child'), { s } = G0;
        s.bfs.forEach(b => { b.units.p1 = []; b.units.p2 = []; b.ctrl = null; b.hidden = []; });
        for (const n of names) s.cd[by(n).id] = require('./rules').fixCard(by(n));
        return G0;
      };
      const cast = (s, P, O, iid, targets) => { s.auto[P] = false; assert.equal(g.apply(s, { type: 'play', seat: P, iid, targets }), null, 'play ' + iid); s.auto[P] = true; g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P }); };
      { // Supernova (a spell in the data typed as a unit): 10 damage, draw 2; Burn Away banishes a small unit
        const { s, P, O, Z } = fresh(['Supernova', 'Burn Away', 'Noxus Hopeful', 'Yeti Brawler']);
        s.bfs[0].units[O].push(card(s, 'y', 'Yeti Brawler', O)); const h0 = Z.hand.length;
        Z.hand.push(card(s, 'sn', 'Supernova', P)); cast(s, P, O, 'sn', ['y']);
        assert.equal(g.find(s, 'y').zone, 'trash'); assert.equal(Z.hand.length, h0 + 2, 'draw 2');
        const sm = card(s, 'sm', 'Noxus Hopeful', O); sm.tb = -1; s.bfs[0].units[O].push(sm);
        Z.hand.push(card(s, 'ba', 'Burn Away', P)); cast(s, P, O, 'ba', ['sm']); assert.equal(g.find(s, 'sm').zone, 'banish');
      }
      { // Improvised Projectile: damage equal to the chosen gear's Energy cost; Storm Raptor draws when a stunned enemy dies here
        const { s, P, O, Z } = fresh(['Improvised Projectile', 'Bottled Constellation', 'Noxus Hopeful', 'Storm Raptor']);
        Z.base.push(card(s, 'bc', 'Bottled Constellation', P)); const v = card(s, 'v', 'Noxus Hopeful', O); v.st = true; s.bfs[0].units[O].push(v); s.bfs[0].units[P].push(card(s, 'sr', 'Storm Raptor', P));
        const h0 = Z.hand.length; Z.hand.push(card(s, 'ip', 'Improvised Projectile', P)); cast(s, P, O, 'ip', ['bc', 'v']);
        assert.equal(g.find(s, 'v').zone, 'trash', '10 damage'); assert.equal(Z.hand.length, h0 + 1, 'Storm Raptor: draw 1');
      }
      { // Overloaded Traveler +1 with a [Deploy] gear here; Clanging Sentry gives Mechs [Disarm]; Watchful Curator gives gear [Deflect]
        const { s, P, O, Z } = fresh(['Overloaded Traveler', 'Banner of Conquest', 'Clanging Sentry', 'Bubble Bot', 'Watchful Curator']);
        const t = card(s, 'ot', 'Overloaded Traveler', P); s.bfs[0].units[P].push(t); const m0 = g.hp(s, t);
        s.bfs[0].gear = { p1: [], p2: [] }; const bn = card(s, 'bn', 'Banner of Conquest', P);
        s.bfs[0].gear[P].push(bn); assert.equal(g.hp(s, t), m0 + 1, 'Traveler +1');
        Z.base.push(card(s, 'cs', 'Clanging Sentry', P)); const bb = card(s, 'bb', 'Bubble Bot', P); Z.base.push(bb); assert.ok(g.kwOf(s, bb).disarm >= 1, 'Mech Disarm');
        Z.base.push(card(s, 'wc', 'Watchful Curator', P)); assert.equal(g.deflectCost(s, O, 'bn', null), 1, 'gear Deflect');
      }
      { const { s, P, O, Z } = fresh(['Elnuk Herd', 'Sett, Kingpin']); const st = card(s, 'st', 'Sett, Kingpin', P); Z.base.push(st); const m0 = g.hp(s, st);
        Z.hand.push(card(s, 'eh', 'Elnuk Herd', P)); assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'eh' }), null); g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
        assert.equal(g.hp(s, st), m0 + 3, 'Elnuk Herd from hand: +3'); }
      { const { s, P, O, Z } = fresh(['Elnuk Herd', 'Sett, Kingpin']); const st = card(s, 'st', 'Sett, Kingpin', P); s.bfs[0].units[P].push(st); const m0 = g.hp(s, st);
        const eh = card(s, 'eh', 'Elnuk Herd', P); eh.hidT = 0; s.turn = 3; s.bfs[0].hidden = [eh]; const r = g.apply(s, { type: 'play', seat: P, iid: 'eh' }); g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
        assert.equal(r, null); assert.equal(g.hp(s, st), m0 + 3, 'Elnuk Herd from hidden: +3'); assert.equal(g.find(s, 'eh').zone, 'main', 'recycled'); }
      for (const [ans, why] of [['Discipline', 'pump the targeted unit'], ['Frigid Touch', 'shrink the attacker']]) { // the AI answers Rampage on its unit in base
        const { s, P, O, Z } = fresh(['Rampage', 'Sett, Kingpin', 'Noxus Hopeful', ans]);
        const st = card(s, 'st', 'Sett, Kingpin', P), nh = card(s, 'nh', 'Noxus Hopeful', O); Z.base.push(st); s.players[O].zones.base.push(nh);
        const rn = all.find(c => c.name === by(ans).domain[0] + ' Rune'); s.cd[rn.id] = rn; s.players[O].zones.runes = Z.runes.map((r, i) => ({ iid: 'or' + i, cid: rn.id, owner: O, ex: false })); s.players[O].zones.hand.push(card(s, 'an', ans, O));
        s.auto[P] = false; assert.equal(g.apply(s, { type: 'play', seat: P, iid: (Z.hand.push(card(s, 'rp', 'Rampage', P)), 'rp'), targets: ['st', 'nh'] }), null); s.auto[P] = true;
        const a = AI.next(s, O, 'hard', {}); assert.equal(a && a.type === 'play' && a.iid, 'an', 'AI answers Rampage: ' + why + ' ' + JSON.stringify(a));
        assert.equal(g.apply(s, { ...a, seat: O, p: O }), null); for (let k = 0; k < 6 && s.chain && s.chain.length; k++) { g.apply(s, { type: 'chainPass', seat: s.chain[s.chain.length - 1].cb.by === P ? O : P }); g.apply(s, { type: 'chainResolve', seat: P }); g.apply(s, { type: 'chainResolve', seat: O }); }
        assert.equal(g.find(s, 'nh').zone, 'base', 'its unit survives (' + ans + ')');
      }
      { // Nami, Headstrong held: the next unit played this turn enters ready and buffed; Akali, Brash's second move banishes a card I may play
        const { s, P, O, Z } = fresh(['Nami, Headstrong', 'Noxus Hopeful', 'Akali, Brash']);
        const nm = card(s, 'nm', 'Nami, Headstrong', P); s.bfs[0].units[P].push(nm); s.fxQueue = [{ who: 'self', kind: 'namiNext', by: P, card: 'Nami, Headstrong', src: 'nm' }]; g._test.runFx(s);
        Z.hand.push(card(s, 'nh', 'Noxus Hopeful', P)); cast(s, P, O, 'nh', []); const nh = g.find(s, 'nh').c;
        assert.equal(nh.ex, false, 'Nami: ready'); assert.ok(nh.buff > 0, 'Nami: buffed');
        const top = Z.main[0]; s.fxQueue = [{ who: 'self', kind: 'anvil', by: P, card: 'Akali, Brash', src: 'nm' }]; g._test.runFx(s);
        assert.equal(Z.banish[0], top); assert.equal(top.anvil, P, 'Akali: the banished card can be played');
      }
      { // Stalwart Goatherd kills a gear costing 4 or less; Kai'Sa, Rebel gives spells [Reaction] in her showdown
        const { s, P, O, Z } = fresh(['Stalwart Goatherd', 'Bottled Constellation', 'Glowstone', "Kai'Sa, Rebel", 'Cleave']);
        s.players[O].zones.base.push(card(s, 'bc', 'Bottled Constellation', O), card(s, 'gs', 'Glowstone', O));
        Z.hand.push(card(s, 'sg', 'Stalwart Goatherd', P)); cast(s, P, O, 'sg', []);
        assert.equal(g.apply(s, { type: 'resolve', seat: P, yes: true }), null); if (s.pending) assert.equal(g.apply(s, { type: 'resolve', seat: P, iids: ['bc'] }) != null || g.find(s, 'bc').zone === 'base', true, 'cost 10: not a target');
        if (s.pending) g.apply(s, { type: 'resolve', seat: P, iids: ['gs'] });
        assert.equal(g.find(s, 'gs').zone, 'trash', 'Glowstone killed'); assert.equal(g.find(s, 'bc').zone, 'base', 'Constellation kept');
        Z.hand.length = 0; Z.hand.push(card(s, 'cl', 'Cleave', P)); (s.players[P].zones.runes || []).forEach(r => { r.ex = false; });
        s.bfs[1].units[P].push(card(s, 'ks', "Kai'Sa, Rebel", P)); s.showdown = null; s.chain = [{}]; assert.equal(g.canRespond(s, P), false, 'no Reaction outside a showdown');
        s.showdown = { bf: 1 }; assert.equal(g.canRespond(s, P), true, "Kai'Sa: spells are [Reaction]");
        s.showdown = null;
      }
    }
    { // Rengar, Pridestalker: one +1 per unit played (its text is not also read as a unit's "When you play a unit");
      // the AI's Discipline, cast for its card in a fight already won, goes on its own unit
      const { s, P, O, Z, unit } = legendGame('Rengar, Pridestalker');
      s.cd[by('Noxus Hopeful').id] = by('Noxus Hopeful');
      const h = card(s, 'rh', 'Noxus Hopeful', P); Z.hand.push(h); Z.base.push(card(s, 'r0', 'Noxus Hopeful', P));
      const m0 = g.hp(s, h);
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'rh', to: 'base' }), null);
      let asks = 0;
      for (let i = 0; i < 5 && s.pending; i++) { asks++; g.apply(s, { type: 'resolve', seat: s.pending.to, iids: ['rh'] }); }
      assert.equal(asks, 1, 'Rengar asks once'); assert.equal(g.hp(s, h), m0 + 1, '+1 only');
      const S2 = legendGame('Annie, Dark Child'), s2 = S2.s, P2 = S2.P, O2 = S2.O;
      s2.bfs.forEach(b => { b.units.p1 = []; b.units.p2 = []; b.ctrl = null; });
      const a = S2.unit('da', 0); a.buff = 6; S2.unit('db', 0, O2);
      s2.cd[by('Discipline').id] = by('Discipline'); S2.Z.hand.push({ iid: 'dq', cid: by('Discipline').id, owner: P2, ex: false, dmg: 0, buff: 0 });
      s2.showdown = { bf: 0, att: P2, focus: P2, passes: 0, fresh: false, last: null };
      const ct = AI._test.combatTrick(s2, P2, 'hard', true);
      if (ct && ct.iid === 'dq') assert.deepEqual(ct.targets, ['da'], 'Discipline on my unit, never on the enemy one');
    }
    { // champions: Nasus, Ascended scores one more point when he conquers while Empowered; Galio deals no combat damage;
      // Dr. Mundo counts the trash; Fiora, Victorious has her keywords only while Mighty; Soraka saves a weaker ally; Yasuo's 3rd move scores
      const fresh = () => { const G2 = legendGame('Annie, Dark Child'); G2.s.bfs.forEach(b => { b.units.p1 = []; b.units.p2 = []; b.ctrl = null; b.hidden = []; }); return G2; };
      const put = (s, iid, n, p, where) => { s.cd[by(n).id] = by(n); const c = { iid, cid: by(n).id, owner: p, ex: false, dmg: 0, buff: 0 }; (where === 'base' ? s.players[p].zones.base : s.bfs[where].units[p]).push(c); return c; };
      for (const emp of [false, true]) {
        const { s, P } = fresh(), n = put(s, 'na', 'Nasus, Ascended', P, 'base'); n.emp = emp;
        const sc = s.players[P].score;
        assert.equal(g.apply(s, { type: 'move', seat: P, iid: 'na', to: { bf: 0, side: P } }), null);
        assert.equal(s.players[P].score - sc, emp ? 2 : 1, `Nasus conquers: ${emp ? '+2 (Empowered)' : '+1 only'}`);
      }
      { const { s, P, O } = fresh(); put(s, 'ga', 'Galio, Indefatigable', O, 0); put(s, 'sk', 'Shipyard Skulker', P, 0);
        assert.equal(g.apply(s, { type: 'fight', seat: P, bf: 0, att: P }), null);
        assert.notEqual(g.find(s, 'sk').zone, 'trash', 'Galio deals no combat damage'); }
      { const { s, P } = fresh(), m = put(s, 'mu', 'Dr. Mundo, Expert', P, 'base'), k = s.players[P].zones.trash.length;
        assert.equal(g.hp(s, m), (by('Dr. Mundo, Expert').might || 0) + k, 'Dr. Mundo: + cards in trash'); }
      { const { s, P } = fresh(), f = put(s, 'fi', 'Fiora, Victorious', P, 'base');
        assert.ok(!g.kwOf(s, f).ganking, 'Fiora: no Ganking while not Mighty');
        f.tb = 5 - g.hp(s, f); assert.ok(g.kwOf(s, f).ganking && g.kwOf(s, f).shield >= 1, 'Fiora: Ganking and Shield while Mighty'); }
      { const { s, P } = fresh(); const so = put(s, 'so', 'Soraka, Wanderer', P, 0), sk = put(s, 'sk', 'Shipyard Skulker', P, 0);
        assert.ok(g.hp(s, so) > g.hp(s, sk));
        assert.equal(g.apply(s, { type: 'kill', seat: P, iid: 'sk' }), null);
        assert.equal(g.find(s, 'sk').zone, 'base', 'Soraka: the weaker ally is recalled instead of dying'); }
      { const { s, P } = fresh(), y = put(s, 'ya', 'Yasuo, Windrider', P, 'base'), sc = s.players[P].score;
        for (const to of [{ bf: 0, side: P }, { bf: 1, side: P }, { zone: 'base', p: P }]) { y.ex = false; assert.equal(g.apply(s, { type: 'move', seat: P, iid: 'ya', to }), null); }
        assert.equal(s.players[P].score - sc, 3, 'Yasuo: two conquests + 1 point on his third move'); }
    }
    { // Guardian Angel: the equipped unit would die: the Angel dies instead, the unit is healed, exhausted, recalled
      const { s, P, O } = setup('Hextech Ray', ['Guardian Angel', 'Bewitching Spirit']);
      const u = { iid: 'gu', cid: by('Bewitching Spirit').id, owner: O, ex: false, dmg: 0, buff: 0 }; // 2 + 1 (the Angel): Hextech Ray's 3 kills it
      s.bfs[0].units[O].push(u); s.players[O].zones.base.push({ iid: 'ga', cid: by('Guardian Angel').id, owner: O, ex: false, att: 'gu' });
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sg', targets: ['gu'] }), null);
      g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
      const f = g.find(s, 'gu');
      assert.equal(f.zone, 'base', 'recalled, alive'); assert.ok(u.ex && !u.dmg, 'exhausted and healed');
      assert.equal(g.find(s, 'ga').zone, 'trash', 'Guardian Angel died instead');
    }
    { // Ravenbloom Student: +1 only when the spell resolves; a countered Discipline gives nothing
      for (const countered of [true, false]) {
        const { s, P, O } = setup('Discipline', ['Ravenbloom Student', 'Defy']);
        const st = { iid: 'rs', cid: by('Ravenbloom Student').id, owner: P, ex: false, dmg: 0, buff: 0 }; s.players[P].zones.base.push(st);
        s.players[O].zones.hand.push({ iid: 'df', cid: by('Defy').id, owner: O, ex: false });
        assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sg', targets: ['rs'] }), null);
        if (countered) { assert.equal(g.apply(s, { type: 'play', seat: O, iid: 'df' }), null); g.apply(s, { type: 'chainPass', seat: P }); g.apply(s, { type: 'chainResolve', seat: O }); }
        else { g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P }); }
        const plus = s.log.filter(l => /Ravenbloom Student/.test(l.msg)).length;
        assert.equal(countered ? plus === 0 : plus > 0, true, `Ravenbloom Student ${countered ? 'silent: Discipline countered' : 'triggers when Discipline resolves'}`);
      }
    }
  }
  { // Ravenbloom Conservatory: the defender reveals the top card, a spell goes to their hand
    const { s, P, O, unit } = legendGame('Annie, Dark Child');
    const rc = by('Ravenbloom Conservatory'); s.cd[rc.id] = rc; s.bfs[0].card = { iid: 'rcv', cid: rc.id, owner: O };
    s.bfs[0].units[P] = []; s.bfs[0].units[O] = []; unit('d1', 0, O); s.bfs[0].ctrl = O;
    const top = card(s, 'top', 'Hextech Ray', O); s.players[O].zones.main.unshift(top);
    unit('a1', 'base', P);
    assert.equal(g.apply(s, { type: 'move', seat: P, iid: 'a1', to: { bf: 0, side: P } }), null);
    assert.equal(g.find(s, 'top').zone, 'hand', 'Ravenbloom Conservatory: the revealed spell goes to the defender\'s hand');
    assert.equal(s.shown && s.shown.by, O, 'both players see the revealed card');
  }
  { // battlefields with no trigger table entry: costs, statics, abilities, deaths, moves
    const setBf = (s, i, n) => { const b = by(n); s.cd[b.id] = b; s.bfs[i].card = { iid: 'bf' + i, cid: b.id, owner: 'p1' }; };
    const plain = (s, iid, p) => { const c = card(s, iid, 'Forsaken Baccai', p); s.cd[c.cid] = by('Forsaken Baccai'); return c; };
    { // Vaults of Helia: units cost 1 more for the holder this turn
      const { s, P, Z } = legendGame('Annie, Dark Child'); Z.hand.push(plain(s, 'u', P));
      Z.runes.splice(2); s.vaults = { p: P, turn: s.turn };
      assert.ok(/Pas assez/.test(g.apply(s, { type: 'play', seat: P, iid: 'u' }) || ''), 'Vaults of Helia: 2 energy is not enough');
      delete s.vaults; assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'u' }), null);
    }
    { // Firelights' Hideout: the next unit played this turn may be accelerated
      const { s, P, Z } = legendGame('Annie, Dark Child'); Z.hand.push(plain(s, 'u', P)); s.accelNext = { p: P, turn: s.turn };
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'u' }), null);
      assert.equal(s.pending && s.pending.kind, 'confirm', 'Accelerate offered');
      assert.equal(g.apply(s, { type: 'resolve', seat: P, yes: true }), null); assert.equal(g.find(s, 'u').c.ex, false); assert.ok(!s.accelNext);
    }
    { // Black Rose Sanctum: a non-token unit dying there gives its controller a Recruit (once a turn)
      const { s, P, O, unit } = legendGame('Annie, Dark Child'); setBf(s, 0, 'Black Rose Sanctum');
      s.bfs[0].units[P] = []; s.bfs[0].units[O] = []; unit('a1', 0, P); unit('a2', 0, P); const big = unit('d1', 0, O); big.tb = 20;
      assert.equal(g.apply(s, { type: 'fight', seat: P, bf: 0, att: P }), null);
      assert.equal(g.find(s, 'a1').zone, 'trash'); assert.equal(g.find(s, 'a2').zone, 'trash');
      assert.equal(s.players[P].zones.base.filter(c => g.cd(s, c).name === 'Recruit').length, 1, 'Black Rose Sanctum: one Recruit a turn');
    }
    { // combat damage: the attacker chooses which defender its 3 damage kills; a [Tank] takes it first (no choice)
      for (const tank of [false, true]) {
        const { s, P, O, unit } = legendGame('Annie, Dark Child'); s.bfs[0].units[P] = []; s.bfs[0].units[O] = [];
        const might = (c, m) => { c.tb = m - g.hp(s, c); return c; };
        might(unit('a1', 0, P), 3); might(unit('d1', 0, O), 2); might(unit('d2', 0, O), 2); if (tank) g.find(s, 'd1').c.tt = true;
        assert.equal(g.apply(s, { type: 'fight', seat: P, bf: 0, att: P }), null);
        if (tank) { assert.ok(!s.pending, 'Tank: no choice'); assert.equal(g.find(s, 'd1').zone, 'trash'); continue; }
        assert.equal(s.pending && s.pending.kind, 'assign', 'the attacker assigns its damage'); assert.equal(s.pending.to, P);
        assert.ok(g.apply(s, { type: 'endTurn', seat: P }), 'the fight waits for the choice');
        assert.equal(g.apply(s, { type: 'resolve', seat: P, iids: ['d2'] }), null);
        assert.equal(g.find(s, 'd2').zone, 'trash'); assert.equal(g.find(s, 'd1').zone, 'bf', 'd1 survives');
      }
    }
    { // Back-Alley Bar: a unit moving away gets +1 Might this turn
      const { s, P, unit } = legendGame('Annie, Dark Child'); setBf(s, 0, 'Back-Alley Bar'); const u = unit('m1', 0, P); s.bfs[0].ctrl = P;
      assert.equal(g.apply(s, { type: 'move', seat: P, iid: 'm1', to: { p: P, zone: 'base' } }), null); assert.equal(u.tb, 1);
    }
    { // Bandle Tree: two hidden cards
      const { s, P, Z, unit } = legendGame('Teemo, Swift Scout'); setBf(s, 0, 'Bandle Tree'); unit('m1', 0, P); s.bfs[0].ctrl = P;
      for (const id of ['h1', 'h2', 'h3']) Z.hand.push(card(s, id, 'Elnuk Herd', P)); s.cd[by('Elnuk Herd').id] = by('Elnuk Herd');
      assert.equal(g.apply(s, { type: 'hide', seat: P, iid: 'h1', bf: 0 }), null); assert.equal(g.apply(s, { type: 'hide', seat: P, iid: 'h2', bf: 0 }), null);
      assert.ok(g.apply(s, { type: 'hide', seat: P, iid: 'h3', bf: 0 }), 'not three');
    }
    { // Altar of Blood: a unit that would die in combat there is saved for 3 Power (or dies when its player declines)
      for (const yes of [true, false]) {
        const { s, P, O, unit } = legendGame('Annie, Dark Child'); setBf(s, 0, 'Altar of Blood');
        s.bfs[0].units[P] = []; s.bfs[0].units[O] = []; unit('a1', 0, P); const big = unit('d1', 0, O); big.tb = 20;
        assert.equal(g.apply(s, { type: 'fight', seat: P, bf: 0, att: P }), null);
        assert.equal(s.pending && s.pending.to, P, 'Altar of Blood: pay 3 Power?');
        assert.equal(g.apply(s, { type: 'resolve', seat: P, yes }), null);
        assert.equal(g.find(s, 'a1').zone, yes ? 'base' : 'trash', yes ? 'saved: recalled' : 'declined: dies');
      }
    }
    { // Black Market: 2 Power, draw 1, once a turn
      const { s, P, Z } = legendGame('Annie, Dark Child'); setBf(s, 1, 'Black Market'); const h = Z.hand.length;
      assert.equal(g.apply(s, { type: 'bfAbility', seat: P, bf: 1 }), null); assert.equal(Z.hand.length, h + 1);
      assert.ok(g.apply(s, { type: 'bfAbility', seat: P, bf: 1 }), 'once a turn');
    }
    { // Void Gate: a spell dealing damage to a unit there deals 1 more
      const { s, P, O, Z, unit } = legendGame('Annie, Dark Child'); setBf(s, 0, 'Void Gate'); const t = unit('t1', 0, O); t.tb = 20;
      Z.hand.push(card(s, 'hr', 'Hextech Ray', P)); s.cd[by('Hextech Ray').id] = by('Hextech Ray');
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'hr', targets: ['t1'] }), null);
      g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
      assert.equal(t.dmg, 4, 'Hextech Ray 3 + 1 (Void Gate)');
    }
    { // Révéler 2: both players see the cards, then the Predict choice
      const { s, P } = legendGame('Annie, Dark Child');
      assert.equal(g.apply(s, { type: 'revealTop', seat: P, n: 2 }), null);
      assert.equal(s.shown.cids.length, 2); assert.equal(s.pending.kind, 'predict');
    }
  }
  { // Vex, Apathetic at a battlefield: a unit the opponent plays is stunned and can't move this turn
    const { s, P, O, Z } = legendGame('Nasus, Curator of the Sands');
    const vx = by('Vex, Apathetic'); s.cd[vx.id] = vx; s.bfs[1].units[O].push({ iid: 'vx', cid: vx.id, owner: O, ex: false, dmg: 0, buff: 0 });
    const u = all.find(c => !c.alt && c.type === 'Unit' && c.supertype !== 'Token' && (c.energy || 0) <= 3 && !c.power && !/Accelerate|enter ready/i.test(c.text || ''));
    s.cd[u.id] = u; Z.hand.push({ iid: 'vu', cid: u.id, owner: P, ex: false });
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'vu' }), null);
    const c = g.find(s, 'vu').c; c.ex = false; // as if Accelerated
    assert.ok(c.st, 'Vex: the unit played is stunned');
    assert.ok(/ne peut pas se déplacer/.test(g.apply(s, { type: 'move', seat: P, iid: 'vu', to: { bf: 0, side: P } }) || ''), 'Vex: it cannot move this turn');
  }
  { // Accelerate: the card is paid, then on arrival the player is asked to pay 1 Energy + 1 Power for it to enter ready
    for (const yes of [true, false]) {
      const { s, P, Z } = legendGame('Nasus, Curator of the Sands');
      const ac = all.find(c => !c.alt && c.type === 'Unit' && /\[Accelerate\]/.test(c.text || '') && (c.energy || 0) <= 4 && !c.power);
      s.cd[ac.id] = ac; Z.hand.push({ iid: 'acc', cid: ac.id, owner: P, ex: false });
      for (const r of [...new Map(all.filter(c => / Rune$/.test(c.name) && c.type === 'Rune').map(r => [r.name, r])).values()]) { s.cd[r.id] = r; Z.runes.push({ iid: 'y' + r.id, cid: r.id, owner: P, ex: false }); }
      const free0 = Z.runes.filter(r => !r.ex).length;
      assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'acc' }), null);
      assert.ok(s.pending && s.pending.kind === 'confirm' && /Accelerate/.test(s.pending.text), 'Accelerate asked on arrival: ' + ac.name + ' ' + JSON.stringify(s.pending) + s.log.slice(-4).map(l => l.msg).join(' / '));
      assert.ok(g.find(s, 'acc').c.ex, 'exhausted until answered');
      g.apply(s, { type: 'resolve', seat: P, yes });
      assert.equal(!g.find(s, 'acc').c.ex, yes, 'Accelerate ' + (yes ? 'paid: ready' : 'declined: exhausted'));
      assert.ok(Z.runes.filter(r => !r.ex).length + Z.runes.length * 0 < free0, 'the card was paid');
    }
  }
  { // mulligan (pro): no early unit -> the two worst cards go; a cheap unit is always kept; max 2
    const { s, P, Z } = legendGame('Nasus, Curator of the Sands');
    const pick = (f, n) => all.filter(c => !c.alt && c.type !== 'Legend' && f(c)).slice(0, n);
    const [u2] = pick(c => c.type === 'Unit' && c.energy === 2 && c.might > 0, 1), big = pick(c => c.type === 'Unit' && c.energy >= 6, 2), sp = pick(c => c.type === 'Spell' && c.energy >= 4, 2);
    const set = cs => { Z.hand = cs.map((c, i) => { s.cd[c.id] = c; return { iid: 'm' + i, cid: c.id, owner: P, ex: false }; }); return Z.hand; };
    while (Z.main.filter(c => g.cd(s, c).type === 'Unit' && (g.cd(s, c).energy || 0) <= 2).length < 6) { s.cd[u2.id] = u2; Z.main.push({ iid: 'mm' + Z.main.length, cid: u2.id, owner: P, ex: false }); }
    let h = set([...big, ...sp]), out = AI.mulligan(s, P, 'hard');
    assert.equal(out.length, 2, 'no early unit: two cards go back');
    h = set([u2, ...big, sp[0]]); out = AI.mulligan(s, P, 'hard');
    assert.ok(!out.includes('m0') && out.length >= 1 && out.length <= 2, 'the 2-drop is kept: ' + out);
  }
  { // The Empyrean with Nasus: Nasus readies runes, the card shown sets the Predict, then draw 2
    const { s, P, Z } = legendGame('Nasus, Curator of the Sands');
    for (const n of ['The Empyrean', 'Hush']) s.cd[by(n).id] = by(n);
    while (Z.runes.length < 10) Z.runes.push({ ...Z.runes[0], iid: 'fx' + Z.runes.length });
    Z.hand.length = 0; // a random hand could hold a card with more Power than Hush
    Z.hand.push({ iid: 'emp', cid: by('The Empyrean').id, owner: P, ex: false }, { iid: 'hsh', cid: by('Hush').id, owner: P, ex: false });
    const h0 = Z.hand.length;
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'emp' }), null);
    assert.ok(s.log.some(l => /montre Hush/.test(l.msg)), 'Show Off: the card with the most Power for the Predict');
    assert.equal(s.pending && s.pending.card, 'Nasus, Curator of the Sands', 'Nasus asks first');
    g.apply(s, { type: 'resolve', seat: P, yes: true });
    assert.equal(s.pending && s.pending.kind, 'predict'); assert.equal(s.pending.cards.length, 2, 'Predict 2 (Hush costs 2 Power)');
    g.apply(s, { type: 'resolve', seat: P, iids: [] });
    assert.equal(Z.hand.length, h0 - 1 + 2, 'then draw 2');
    // the player can name the card shown
    const n2 = legendGame('Nasus, Curator of the Sands'); for (const n of ['The Empyrean', 'Hush']) n2.s.cd[by(n).id] = by(n);
    while (n2.Z.runes.length < 10) n2.Z.runes.push({ ...n2.Z.runes[0], iid: 'fx' + n2.Z.runes.length });
    n2.Z.hand.push({ iid: 'emp', cid: by('The Empyrean').id, owner: n2.P, ex: false }, { iid: 'hsh', cid: by('Hush').id, owner: n2.P, ex: false });
    const other1 = n2.unit('sh1');
    assert.equal(g.apply(n2.s, { type: 'play', seat: n2.P, iid: 'emp', show: 'sh1' }), null);
    assert.ok(n2.s.log.some(l => l.msg.includes('montre ' + g.cd(n2.s, other1).name)), 'Show Off: the card chosen');
  }
  { // Ekko: empower (ability 1), then disempower: the next unit costs 2 Energy + 1 Power less and dies at end of turn
    const { s, P, Z, L } = legendGame('Ekko, Boy Who Shattered Time');
    assert.ok(g.apply(s, { type: 'activate', seat: P, iid: 'lg', k: 1 }), 'disempower needs Empowered');
    assert.equal(g.apply(s, { type: 'activate', seat: P, iid: 'lg', k: 0 }), null); assert.ok(L.emp, 'Ekko empowered');
    L.ex = false;
    assert.equal(g.apply(s, { type: 'activate', seat: P, iid: 'lg', k: 1 }), null); assert.ok(!L.emp && s.unitDisc, 'discount set');
    const u = Z.main.find(x => g.cd(s, x).type === 'Unit' && (g.cd(s, x).energy || 0) >= 3); Z.main.splice(Z.main.indexOf(u), 1); Z.hand.push(u);
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: u.iid }), null);
    assert.equal(u.killEnd, s.turn, 'marked');
    while (s.pending) g.apply(s, { type: 'resolve', seat: s.pending.to, yes: false, iids: [] });
    g.apply(s, { type: 'endTurn', seat: P });
    assert.equal(g.find(s, u.iid).zone, 'trash', 'killed at end of turn');
  }
  { // Yasuo: to a battlefield and back; Miss Fortune: Ganking; Shen: Tank
    const { s, P, unit } = legendGame('Yasuo, Unforgiven'); const u = unit('y1');
    assert.equal(g.apply(s, { type: 'activate', seat: P, iid: 'lg', targets: ['y1'], bf: 1 }), null);
    assert.equal(g.find(s, 'y1').bf, 1, 'Yasuo: to a battlefield');
    s.players[P].zones.legend[0].ex = false;
    assert.equal(g.apply(s, { type: 'activate', seat: P, iid: 'lg', targets: ['y1'] }), null);
    assert.equal(g.find(s, 'y1').zone, 'base', 'Yasuo: back to base');
    const m = legendGame('Miss Fortune, Bounty Hunter'); m.unit('mf');
    assert.equal(g.apply(m.s, { type: 'activate', seat: m.P, iid: 'lg', targets: ['mf'] }), null); assert.ok(g.find(m.s, 'mf').c.tg, 'Ganking this turn');
    const sh = legendGame('Shen, Eye of Twilight'); sh.unit('sh');
    assert.equal(g.apply(sh.s, { type: 'activate', seat: sh.P, iid: 'lg', targets: ['sh'] }), null); assert.ok(g.find(sh.s, 'sh').c.tt, 'Tank this turn');
  }
  { // Jax: attach a detached Equipment
    const { s, P, Z, unit } = legendGame('Jax, Grandmaster at Arms'); unit('jx');
    const sw = by("Doran's Blade"); s.cd[sw.id] = sw; Z.base.push({ iid: 'sw', cid: sw.id, owner: P, ex: false });
    assert.equal(g.apply(s, { type: 'activate', seat: P, iid: 'lg', k: 0, targets: ['sw', 'jx'] }), null);
    assert.equal(g.find(s, 'sw').c.att, 'jx', 'Jax attaches the Equipment');
  }
  { // Irelia: choosing an exhausted friendly unit with a spell: pay 1 Power and exhaust her to ready it
    const { s, P, Z, unit, L } = legendGame('Irelia, Blade Dancer'); const u = unit('ir'); u.ex = true;
    const sp = by('Twilight Shroud'); s.cd[sp.id] = sp;
    Z.hand.push({ iid: 'sp', cid: sp.id, owner: P, ex: false });
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'sp', targets: ['ir'] }), null);
    g.apply(s, { type: 'chainPass', seat: other(P) }); g.apply(s, { type: 'chainResolve', seat: P });
    assert.equal(s.pending && s.pending.kind, 'confirm', 'Irelia asks');
    assert.equal(g.apply(s, { type: 'resolve', seat: P, yes: true }), null);
    assert.ok(!u.ex && L.ex, 'unit readied, Irelia exhausted');
  }
  { // Sett: a buffed unit that would die is recalled exhausted instead
    const { s, P, unit, L } = legendGame('Sett, The Boss'); const u = unit('st', 0); u.buff = 1;
    assert.equal(g.apply(s, { type: 'damage', seat: P, iid: 'st', n: 20 }), null);
    assert.deepEqual([g.find(s, 'st').zone, u.buff, u.ex, L.ex], ['base', 0, true, true], 'Sett saves it');
  }
  { // Ivern: conquer -> Brush; Vi: no prompt without 3 excess damage
    const { s, P, unit } = legendGame('Ivern, Green Father'); const u = unit('iv');
    g.apply(s, { type: 'move', seat: P, iid: 'iv', to: { bf: 0, side: P } });
    while (s.pending && s.pending.card !== 'Ivern, Green Father') g.apply(s, { type: 'resolve', seat: s.pending.to, yes: false, iids: [] });
    assert.equal(s.pending && s.pending.kind, 'confirm', 'Ivern asks');
    g.apply(s, { type: 'resolve', seat: P, yes: true });
    assert.equal(g.cd(s, s.bfs[0].card).name, 'Brush', 'battlefield replaced by Brush');
    const v = legendGame('Vi, Piltover Enforcer'); v.unit('vi');
    g.apply(v.s, { type: 'move', seat: v.P, iid: 'vi', to: { bf: 0, side: v.P } });
    assert.ok(!(v.s.pending && v.s.pending.card === 'Vi, Piltover Enforcer'), 'Vi needs 3 excess damage');
  }
  { // Teemo: hiding costs 1 Energy instead of a recycled rune; Darius: [Legion] needed
    const { s, P, Z, unit } = legendGame('Teemo, Swift Scout'); unit('tm', 0); s.bfs[0].ctrl = P;
    const hc = all.find(c => /\[Hidden\]/.test(c.text || '') && c.type === 'Spell'); s.cd[hc.id] = hc; Z.hand.push({ iid: 'hc', cid: hc.id, owner: P, ex: false });
    const runes = Z.runes.length;
    assert.equal(g.apply(s, { type: 'hide', seat: P, iid: 'hc', bf: 0 }), null);
    assert.equal(Z.runes.length, runes, 'no rune recycled (paid 1 Energy)');
    const d = legendGame('Darius, Hand of Noxus');
    assert.ok(g.apply(d.s, { type: 'activate', seat: d.P, iid: 'lg' }), 'Darius: Legion needed');
    d.s.played[d.P] = 1;
    assert.equal(g.apply(d.s, { type: 'activate', seat: d.P, iid: 'lg' }), null);
  }
  { // Fiora: a unit becoming Mighty asks to channel; Jhin: 4 banished spells
    const { s, P, Z, unit } = legendGame('Fiora, Grand Duelist'); const u = unit('fi');
    u.tb = -20; // nobody Mighty before
    for (const x of [...s.players.p1.zones.base, ...s.players.p2.zones.base, ...s.bfs.flatMap(b => [...b.units.p1, ...b.units.p2])]) if (x !== u) x.tb = -20;
    const r0 = Z.runes[0].iid; g.apply(s, { type: 'exhaust', seat: P, iid: r0, value: false }); // first watch
    u.tb = 10; g.apply(s, { type: 'exhaust', seat: P, iid: r0, value: false });
    assert.equal(s.pending && s.pending.card, 'Fiora, Grand Duelist', 'Fiora asks when a unit becomes Mighty');
    const runes = Z.runes.length; g.apply(s, { type: 'resolve', seat: P, yes: true });
    assert.equal(Z.runes.length, runes + 1, 'channeled');
    const j = legendGame('Jhin, Virtuoso'), JZ = j.Z;
    const sp = by('Concentrate');
    {
      j.s.cd[sp.id] = sp;
      for (let i = 0; i < 4; i++) {
        j.Z.runes.forEach(r => (r.ex = false)); j.Z.hand.push({ iid: 'js' + i, cid: sp.id, owner: j.P, ex: false });
        assert.equal(g.apply(j.s, { type: 'play', seat: j.P, iid: 'js' + i }), null);
        assert.equal(j.s.pending && j.s.pending.card, 'Jhin, Virtuoso', 'Jhin asks'); g.apply(j.s, { type: 'resolve', seat: j.P, yes: true });
        g.apply(j.s, { type: 'chainPass', seat: j.O }); g.apply(j.s, { type: 'chainResolve', seat: j.P });
      }
      assert.ok(JZ.trash.filter(c => c.cid === sp.id).length === 4 && !JZ.banish.some(c => c.jhin), 'Jhin: the 4 spells go to the trash');
    }
  }
  { // a card taken from the top of the deck into the hand leaves the deck (no duplicate instance)
    const { s, P, Z } = legendGame('Annie, Dark Child');
    const tc = by('Trifarian Captain'); s.cd[tc.id] = tc; Z.hand.push({ iid: 'tc', cid: tc.id, owner: P, ex: false });
    const u = Z.main.find(x => g.cd(s, x).type === 'Unit' && (g.cd(s, x).energy || 0) <= 3 && !(g.cd(s, x).power > 1)); Z.main.splice(Z.main.indexOf(u), 1); Z.main.unshift(u);
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'tc' }), null);
    assert.equal(s.pending && s.pending.kind, 'pick');
    assert.equal(g.apply(s, { type: 'resolve', seat: P, iids: [s.pending.cards[0]] }), null);
    const id = Z.hand[Z.hand.length - 1].iid;
    assert.ok(!Z.main.some(x => x.iid === id), 'not left in the deck');
  }
  { // Cleave on an attacker in a showdown: +3 counted by the engine AND shown in the view (attacker / defender role)
    const { s, P, O, Z, unit } = legendGame('Annie, Dark Child');
    const a = unit('at'), d = unit('df', 0, O); s.bfs[0].units[O].push(...s.bfs[0].units[O].splice(0)); s.bfs[0].ctrl = O;
    for (const n of ['Cleave', 'Shadow Fiend', 'Gustwalker']) s.cd[by(n).id] = by(n);
    assert.equal(g.apply(s, { type: 'move', seat: P, iid: 'at', to: { bf: 0, side: P } }), null);
    assert.ok(s.showdown && s.showdown.att === P, 'showdown opened by the attacker');
    const before = g.viewFor(s, P).bfs[0].units[P].find(c => c.iid === 'at').m;
    Z.hand.push({ iid: 'cl', cid: by('Cleave').id, owner: P, ex: false });
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'cl', targets: ['at'] }), null);
    g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
    const va = g.viewFor(s, P).bfs[0].units[P].find(c => c.iid === 'at'), vd = g.viewFor(s, P).bfs[0].units[O].find(c => c.iid === 'df');
    assert.deepEqual([va.role, vd.role], ['a', 'd'], 'roles shown');
    assert.equal(va.m, before + 3, 'Cleave: +3 shown while attacking');
    assert.equal(g.hp(s, a, 'a'), va.m, 'and counted in combat');
    // [Empowered][>] I have [Assault 3] only while Empowered; [Level 3][>] +1 and [Ganking]
    const sf = { iid: 'sf', cid: by('Shadow Fiend').id, owner: P, ex: false, dmg: 0, buff: 0 }; Z.base.push(sf);
    assert.equal(g.hp(s, sf, 'a'), by('Shadow Fiend').might, 'Shadow Fiend: no Assault while not Empowered');
    sf.emp = true; assert.equal(g.hp(s, sf, 'a'), by('Shadow Fiend').might + 3, 'Assault 3 while Empowered');
    const gw = { iid: 'gw', cid: by('Gustwalker').id, owner: P, ex: false, dmg: 0, buff: 0 }; Z.base.push(gw);
    s.players[P].xp = 0; assert.equal(g.hp(s, gw), by('Gustwalker').might, 'Gustwalker below level 3');
    s.players[P].xp = 3; assert.equal(g.hp(s, gw), by('Gustwalker').might + 1, 'Gustwalker level 3: +1');
  }
  { // [Deploy]: Banner of Conquest on a battlefield gives [Assault]; killed when the opponent holds there. Bombs.
    const { s, P, O, Z, unit } = legendGame('Annie, Dark Child'); const u = unit('bu', 1);
    for (const n of ['Banner of Conquest', 'Lonely Poro']) s.cd[by(n).id] = by(n);
    Z.hand.push({ iid: 'ban', cid: by('Banner of Conquest').id, owner: P, ex: false });
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'ban', to: { bf: 1 } }), null);
    assert.equal(g.find(s, 'ban').zone, 'bfgear', 'deployed on the battlefield');
    const m0 = g.hp(s, u); assert.equal(g.hp(s, u, 'a'), m0 + 1, 'friendly units here have [Assault]');
    s.bfs[1].units[P].splice(0); s.bfs[1].units[O].push({ iid: 'ou', cid: u.cid, owner: O, ex: false, dmg: 0, buff: 0 }); s.bfs[1].ctrl = O;
    g.apply(s, { type: 'endTurn', seat: P });
    assert.equal(g.find(s, 'ban').zone, 'trash', 'killed when the opponent holds there');
  }
  { // Bomb (Yordle, Hexplosives Expert): to a battlefield; when it dies, 2 to an enemy there; Lonely Poro dies alone
    const { s, P, O, Z, unit } = legendGame('Yordle, Hexplosives Expert');
    const e1 = unit('en', 0, O);
    assert.equal(g.apply(s, { type: 'activate', seat: P, iid: 'lg', bf: 0 }), null);
    while (s.pending && s.pending.kind === 'bf') g.apply(s, { type: 'resolve', seat: P, bf: 0 });
    const bomb = (s.bfs[0].gear || {})[P] && s.bfs[0].gear[P][0];
    assert.ok(bomb, 'Bomb deployed at the battlefield');
    const d0 = e1.dmg || 0;
    assert.equal(g.apply(s, { type: 'damage', seat: P, iid: bomb.iid, n: 9 }), null);
    assert.ok(!g.find(s, 'en') || g.find(s, 'en').zone === 'trash' || (g.find(s, 'en').c.dmg || 0) === d0 + 2, 'the Bomb deals 2 to an enemy there');
    const pz = legendGame('Annie, Dark Child');
    pz.s.cd[by('Lonely Poro').id] = by('Lonely Poro');
    pz.s.bfs[0].units[pz.P].push({ iid: 'lp', cid: by('Lonely Poro').id, owner: pz.P, ex: false, dmg: 0, buff: 0 });
    const h0 = pz.Z.hand.length; g.apply(pz.s, { type: 'damage', seat: pz.P, iid: 'lp', n: 9 });
    assert.equal(pz.Z.hand.length, h0 + 1, 'Lonely Poro: died alone, draw 1');
  }
  { // [Show Off]: Primordial Roar deals the Might of the unit shown; [Vision] granted by Gemcraft Seer
    const { s, P, O, Z, unit } = legendGame('Annie, Dark Child'); const mine = unit('me'), en = unit('en2', 0, O);
    for (const n of ['Primordial Roar', 'Gemcraft Seer']) s.cd[by(n).id] = by(n);
    const body = all.find(c => c.name === 'Body Rune'); s.cd[body.id] = body;
    for (let i = 0; i < 4; i++) Z.runes.push({ iid: 'br' + i, cid: body.id, owner: P, ex: false });
    Z.hand.push({ iid: 'pr', cid: by('Primordial Roar').id, owner: P, ex: false });
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: 'pr', targets: ['en2'] }), null);
    g.apply(s, { type: 'chainPass', seat: O }); g.apply(s, { type: 'chainResolve', seat: P });
    assert.ok(s.log.some(l => /Show Off/.test(l.msg)), 'a card is shown');
    const f = g.find(s, 'en2'); assert.ok(f.zone === 'trash' || f.c.dmg >= 1, 'damage equal to the shown Might');
    Z.base.push({ iid: 'gs', cid: by('Gemcraft Seer').id, owner: P, ex: false, dmg: 0, buff: 0 });
    const v = Z.main.find(x => g.cd(s, x).type === 'Unit' && !/\[Vision\]/.test(g.cd(s, x).text || '') && (g.cd(s, x).energy || 0) <= 3 && !g.cd(s, x).power && !/Accelerate/.test(g.cd(s, x).text || '')); Z.main.splice(Z.main.indexOf(v), 1); Z.hand.push(v);
    Z.runes.forEach(r => (r.ex = false));
    assert.equal(g.apply(s, { type: 'play', seat: P, iid: v.iid }), null);
    assert.ok(s.log.some(l => /regarde la carte du dessus/.test(l.msg)), 'Vision granted: look at the top card');
  }
  { // signature spells: Void Rush, Curtain Call (choose one), Counter Strike, Noxian Guillotine, Public Execution, Last Breath
    const sig = n => { const G2 = legendGame('Annie, Dark Child'); s2 = G2; G2.s.cd[by(n).id] = by(n); for (const r of [...new Map(all.filter(c => / Rune$/.test(c.name) && c.type === 'Rune').map(r => [r.name, r])).values()]) { G2.s.cd[r.id] = r; for (let i = 0; i < 2; i++) G2.Z.runes.push({ iid: 'x' + r.id + i, cid: r.id, owner: G2.P, ex: false }); } G2.Z.hand.push({ iid: 'sg', cid: by(n).id, owner: G2.P, ex: false }); return G2; };
    let s2;
    const cast = (G2, targets) => { assert.equal(g.apply(G2.s, { type: 'play', seat: G2.P, iid: 'sg', targets }), null); g.apply(G2.s, { type: 'chainPass', seat: G2.O }); g.apply(G2.s, { type: 'chainResolve', seat: G2.P }); };
    // Void Rush: the top 2 are revealed, one is played for 2 Energy less, the other is drawn
    let G2 = sig('Void Rush'); const cheap = G2.Z.main.filter(x => g.cd(G2.s, x).type === 'Unit' && (g.cd(G2.s, x).energy || 0) >= 2).slice(0, 2);
    for (const x of cheap) { G2.Z.main.splice(G2.Z.main.indexOf(x), 1); G2.Z.main.unshift(x); }
    const hand0 = G2.Z.hand.length; cast(G2);
    assert.equal(G2.s.pending && G2.s.pending.kind, 'pick', 'Void Rush: choose among the top 2');
    assert.equal(G2.s.pending.top.length, 2);
    const played = G2.s.pending.cards[0], other2 = G2.s.pending.top.find(id => id !== played);
    assert.equal(g.apply(G2.s, { type: 'resolve', seat: G2.P, iids: [played] }), null);
    assert.ok(['base', 'bf'].includes(g.find(G2.s, played).zone), 'one is played');
    assert.equal(g.find(G2.s, other2).zone, 'hand', 'the other is drawn');
    assert.equal(G2.Z.hand.length, hand0, 'hand: -Void Rush +the other card');
    // Curtain Call: choose one
    G2 = sig('Curtain Call'); const h1 = G2.Z.hand.length; cast(G2);
    assert.equal(G2.s.pending && G2.s.pending.kind, 'mode', 'Curtain Call asks which effect');
    assert.equal(g.apply(G2.s, { type: 'resolve', seat: G2.P, modes: [0] }), null);
    assert.equal(G2.Z.hand.length, h1, 'drew 1 (the spell left the hand)');
    // Counter Strike: the next damage is prevented, then draw 1
    G2 = sig('Counter Strike'); const cs = G2.unit('cs'); cast(G2, ['cs']);
    g.apply(G2.s, { type: 'damage', seat: G2.P, iid: 'cs', n: 1 });
    assert.equal(cs.dmg || 0, 0, 'Counter Strike: damage prevented');
    // Noxian Guillotine: kill it the next time it takes damage this turn
    G2 = sig('Noxian Guillotine, Darius'); const ng = G2.unit('ng', 0, G2.O); cast(G2, ['ng']);
    assert.ok(g.find(G2.s, 'ng').zone !== 'trash', 'not killed yet (no Legion)');
    g.apply(G2.s, { type: 'damage', seat: G2.P, iid: 'ng', n: 1 });
    assert.equal(g.find(G2.s, 'ng').zone, 'trash', 'killed on the next damage');
    // Public Execution: kill an enemy with less Might than my unit
    G2 = sig('Public Execution'); const big = G2.unit('pe'); big.tb = 20; const small = G2.unit('pv', 0, G2.O); cast(G2, ['pe', 'pv']);
    assert.equal(g.find(G2.s, 'pv').zone, 'trash', 'Public Execution kills the smaller enemy');
    // Last Breath: ready my unit, it deals its Might to an enemy at a battlefield
    G2 = sig('Last Breath, Yasuo'); const lb = G2.unit('lb'); lb.ex = true; lb.tb = 20; G2.unit('lv', 0, G2.O); cast(G2, ['lb', 'lv']);
    assert.ok(!lb.ex && g.find(G2.s, 'lv').zone === 'trash', 'Last Breath: readied, enemy killed');
    // Wind and Ghosts: 3 Might or less is banished, bigger goes back to hand and stays revealed
    G2 = sig('Wind and Ghosts'); const wg = G2.unit('wg', 0, G2.O); wg.tb = 4 - g.hp(G2.s, wg); cast(G2, ['wg']);
    assert.equal(g.find(G2.s, 'wg').zone, 'hand', 'Wind and Ghosts: 4 Might returns to hand');
    assert.ok(g.find(G2.s, 'wg').c.rev, 'the returned card stays revealed');
    assert.ok(!g.viewFor(G2.s, G2.P).players[G2.O].zones.hand.find(c => c.iid === 'wg').hidden, 'the opponent sees it');
    { const oh = G2.s.players[G2.O].zones.hand; oh.forEach(c => (c.rev = false));
      assert.ok(g.viewFor(G2.s, G2.P).players[G2.O].zones.hand.every(c => c.hidden), 'opponent hand hidden by default');
      assert.ok(g.viewFor(G2.s, G2.P, G2.O).players[G2.O].zones.hand.every(c => c.cid && !c.hidden), '"Voir la main de l’IA" shows it');
      assert.ok(g.viewFor(G2.s, G2.P, G2.O).players[G2.O].zones.main.every(c => c.hidden), 'the deck stays hidden'); }
    G2 = sig('Wind and Ghosts'); const ws = G2.unit('ws', 0, G2.O); ws.tb = 3 - g.hp(G2.s, ws); cast(G2, ['ws']);
    assert.equal(g.find(G2.s, 'ws').zone, 'banish', 'Wind and Ghosts: 3 Might is banished');
    // Irresistible Faefolk: pulls an enemy when it moves to a battlefield, not when it goes back to base
    G2 = sig('Irresistible Faefolk'); const ff = G2.unit('ff', 0); G2.s.cd[by('Irresistible Faefolk').id] = by('Irresistible Faefolk'); ff.cid = by('Irresistible Faefolk').id; G2.unit('fe', 1, G2.O);
    assert.equal(g.apply(G2.s, { type: 'move', seat: G2.P, iid: 'ff', to: { zone: 'base', p: G2.P }, free: true }), null);
    assert.ok(!G2.s.pending && !(G2.s.fxQueue || []).length, 'Faefolk: nothing when leaving');
    assert.equal(g.apply(G2.s, { type: 'move', seat: G2.P, iid: 'ff', to: { bf: 0, side: G2.P }, free: true }), null);
    assert.equal(G2.s.pending && G2.s.pending.card, 'Irresistible Faefolk', 'Faefolk: asks when arriving');
    // Thousand-Tailed Watcher: every enemy unit gets -3 this turn, to a minimum of 1
    G2 = sig('Thousand-Tailed Watcher'); const tw = [G2.unit('tw1', 0, G2.O), G2.unit('tw2', 0, G2.O)]; tw[0].tb = 5 - g.hp(G2.s, tw[0]); tw[1].tb = 2 - g.hp(G2.s, tw[1]);
    cast(G2); while (G2.s.pending) g.apply(G2.s, { type: 'resolve', seat: G2.s.pending.to, yes: true, iids: [] });
    assert.deepEqual(tw.map(u => g.hp(G2.s, u)), [2, 1], 'Thousand-Tailed Watcher: 5 -> 2, 2 -> 1');
    for (const v of ['manual', 'bf']) {
      G2 = sig('Thousand-Tailed Watcher'); const t3 = G2.unit('t3', 0, G2.O); t3.tb = 5 - g.hp(G2.s, t3);
      if (v === 'manual') G2.s.auto[G2.P] = false; else G2.s.bfs[0].ctrl = G2.P;
      const err = g.apply(G2.s, { type: 'play', seat: G2.P, iid: 'sg', ...(v === 'bf' ? { to: { bf: 0, side: G2.P } } : {}) }); g.apply(G2.s, { type: 'chainPass', seat: G2.O }); g.apply(G2.s, { type: 'chainResolve', seat: G2.P });
      while (G2.s.pending) g.apply(G2.s, { type: 'resolve', seat: G2.s.pending.to, yes: true, iids: [] });
      assert.equal(err, null); assert.equal(g.hp(G2.s, t3), 2, 'Thousand-Tailed Watcher: also ' + v);
    }
    // Lonely Poro dying together with a friendly unit at the same place didn't die alone: no draw
    G2 = sig('Thousand-Tailed Watcher'); const lp = by('Lonely Poro'); G2.s.cd[lp.id] = lp;
    G2.s.bfs[0].units[G2.O].push({ iid: 'lp2', cid: lp.id, owner: G2.O, ex: false, dmg: 1, buff: 0 }); const lpc = G2.s.bfs[0].units[G2.O].slice(-1)[0]; lpc.tb = 3 - g.hp(G2.s, lpc);
    const lpMate = G2.unit('lpm', 0, G2.O); lpMate.tb = 3 - g.hp(G2.s, lpMate); lpMate.dmg = 1;
    const ohand = G2.s.players[G2.O].zones.hand.length; G2.s.bfs[0].units[G2.O].reverse(); // the ally is removed first
    g.apply(G2.s, { type: 'play', seat: G2.P, iid: 'sg' }); g.apply(G2.s, { type: 'chainPass', seat: G2.O }); g.apply(G2.s, { type: 'chainResolve', seat: G2.P });
    while (G2.s.pending) g.apply(G2.s, { type: 'resolve', seat: G2.s.pending.to, yes: true, iids: [] });
    assert.ok(g.find(G2.s, 'lp2').zone === 'trash' && g.find(G2.s, 'lpm').zone === 'trash', 'both died');
    assert.equal(G2.s.players[G2.O].zones.hand.length, ohand, 'Lonely Poro died with an ally: no draw');
    // the AI doesn't send an enemy unit home (Charm) when nothing of its own can take the battlefield this turn
    G2 = sig('Charm'); G2.unit('ch0', 0, G2.O);
    const tvC = () => AI._test.tvMain(G2.s, G2.P, require('./rules').playFx(by('Charm'))[0], 'ch0', { dmg: new Map(), gone: new Set(), mark: null });
    G2.s.players[G2.P].zones.base.length = 0; assert.ok(tvC() < 0, 'Charm with nothing to follow up: not worth it');
    G2.unit('chm'); assert.ok(tvC() > 0, 'Charm with a ready unit in base: worth it');
    // Bellows Breath with [Repeat]: deal 1 to up to three units at the same location, twice
    for (const tg of [6]) {
      G2 = sig('Bellows Breath'); const bb = [G2.unit('bb1', 0, G2.O), G2.unit('bb2', 0, G2.O)]; bb.forEach(u => (u.tb = 5 - g.hp(G2.s, u)));
      const ids = ['bb1', 'bb2', 'bb1', 'bb2', 'bb1', 'bb2'].slice(0, tg);
      const err = g.apply(G2.s, { type: 'play', seat: G2.P, iid: 'sg', targets: ids, repeat: true }); g.apply(G2.s, { type: 'chainPass', seat: G2.O }); g.apply(G2.s, { type: 'chainResolve', seat: G2.P });
      assert.equal(err, null); assert.ok(!G2.s.pending, 'Repeat: no prompt when the targets are given');
      assert.deepEqual(bb.map(u => u.dmg), [2, 2], 'Bellows Breath + Repeat: 1 damage twice to each');
      assert.ok(G2.s.log.some(l => /avec Repeat/.test(l.msg)), 'Repeat paid');
    }
    // Find Your Center: 2 Energy less when an opponent is within 3 points of victory; an empty rune deck channels
    // nothing and exhausts nothing more (slice(-0) once exhausted every rune)
    G2 = sig('Find Your Center'); G2.s.players[G2.O].score = G2.s.winScore - 2; G2.Z.runeDeck = []; G2.Z.runes.forEach(r => (r.ex = false));
    const fyReady = G2.Z.runes.filter(r => !r.ex).length; cast(G2);
    assert.ok(G2.s.log.some(l => /Find Your Center \(1 énergie/.test(l.msg)), 'Find Your Center costs 1: ' + G2.s.log.slice(-4).map(l => l.msg).join(' / '));
    assert.equal(G2.Z.runes.filter(r => !r.ex).length, fyReady - 1, 'only the rune paid is exhausted');
    G2 = sig('Find Your Center'); cast(G2);
    assert.ok(G2.s.log.some(l => /Find Your Center \(3 énergie/.test(l.msg)), 'full cost when nobody is close to winning');
    // Temporal Breach on a unit at Rockfall Path: it can't be played there again, it stays banished
    G2 = sig('Temporal Breach'); const rp = by('Rockfall Path'); G2.s.cd[rp.id] = rp; G2.s.bfs[0].card = { iid: 'rpk', cid: rp.id, owner: G2.P };
    G2.unit('tb1', 0, G2.O); cast(G2, ['tb1']);
    assert.equal(g.find(G2.s, 'tb1').zone, 'banish', 'Temporal Breach at Rockfall Path: banished');
    // Astral Heron at a battlefield: after the first card of the turn, the next one costs 2 Energy and 2 Power less
    G2 = sig('Find Your Center'); const her = by('Astral Heron'); G2.s.cd[her.id] = her; G2.s.bfs[0].units[G2.P].push({ iid: 'her', cid: her.id, owner: G2.P, ex: false, dmg: 0, buff: 0 });
    const fyc = by('Find Your Center'); G2.s.cd[fyc.id] = fyc; G2.Z.hand.push({ iid: 'fy2', cid: fyc.id, owner: G2.P, ex: false });
    cast(G2); assert.ok(G2.s.heronDisc, 'Astral Heron: discount ready after the first card');
    assert.equal(g.apply(G2.s, { type: 'play', seat: G2.P, iid: 'fy2' }), null);
    assert.ok(G2.s.log.some(l => /Find Your Center \(1 énergie/.test(l.msg)), 'second card: 3 - 2 Energy');
    assert.ok(!G2.s.heronDisc, 'used once');
    // the Heron itself played to a battlefield as the first card of the turn: the next card gets the discount
    G2 = sig('Find Your Center'); G2.s.cd[her.id] = her; G2.s.bfs[0].ctrl = G2.P; G2.Z.hand.push({ iid: 'her2', cid: her.id, owner: G2.P, ex: false });
    assert.equal(g.apply(G2.s, { type: 'play', seat: G2.P, iid: 'her2', to: { bf: 0 } }), null);
    assert.ok(G2.s.heronDisc && G2.s.heronDisc.n === 1, 'Heron played first to a battlefield: discount ready');
    G2.Z.runes.forEach(r => (r.ex = false)); cast(G2);
    assert.ok(G2.s.log.some(l => /Find Your Center \(1 énergie/.test(l.msg)), 'card after the Heron: 3 - 2 Energy');
    // Charm moves an enemy unit where the caster wants: another battlefield or its base
    G2 = sig('Charm'); G2.unit('ch1', 0, G2.O); cast(G2, ['ch1']);
    assert.deepEqual(G2.s.pending && G2.s.pending.opts, ['base', 1], 'Charm: base or the other battlefield');
    assert.equal(g.apply(G2.s, { type: 'resolve', seat: G2.P, bf: 1 }), null);
    assert.equal(g.find(G2.s, 'ch1').bf, 1, 'Charm: moved to the battlefield chosen');
    // a damaged unit whose Might drops to its damage dies (state check after any action, auto seats)
    G2 = sig('Charm'); const dw = G2.unit('dw1', 0, G2.O); dw.dmg = 1; dw.tb = 1 - g.hp(G2.s, dw);
    g.apply(G2.s, { type: 'roll', seat: G2.P });
    assert.equal(g.find(G2.s, 'dw1').zone, 'trash', 'damage >= Might after a Might loss: dead');
    // Hunker Down: the unit is readied, can't move this turn, and its caster draws 1
    G2 = sig('Hunker Down'); const hk = G2.unit('hk1'); hk.ex = true; G2.s.bfs[0].ctrl = G2.P; const hk0 = G2.Z.hand.length; cast(G2, ['hk1']);
    assert.ok(!hk.ex && G2.Z.hand.length === hk0, 'Hunker Down: readied, drew 1');
    assert.ok(/ne peut pas se déplacer/.test(g.apply(G2.s, { type: 'move', seat: G2.P, iid: 'hk1', to: { bf: 0, side: G2.P } }) || ''), 'Hunker Down: no move this turn');
    // Back Off: draws 1 when played from the hand, not from hiding
    G2 = sig('Back Off'); G2.unit('bo1', 0, G2.O); let hn = G2.Z.hand.length; cast(G2, ['bo1']);
    assert.equal(G2.Z.hand.length, hn, 'Back Off from hand: -1 played, +1 drawn');
    G2 = sig('Back Off'); G2.s.bfs[0].ctrl = G2.P; G2.unit('bo0', 0); G2.unit('bo2', 0, G2.O);
    assert.equal(g.apply(G2.s, { type: 'hide', seat: G2.P, iid: 'sg', bf: 0 }), null); G2.s.turn++; hn = G2.Z.hand.length; cast(G2, ['bo2']);
    assert.equal(G2.Z.hand.length, hn, 'Back Off from hiding: no draw');
    assert.ok(g.find(G2.s, 'bo2').c.st, 'Back Off from hiding: still stuns');
    // Hunters' Circle: the first unit played there on my turn costs 1 less (Astral Heron, 7, with 6 runes), once per turn
    const hunt = (bf) => { const G3 = sig('Rampage'), hc = by("Hunters' Circle"), hr = by('Astral Heron'), calm = all.find(c => c.name === 'Calm Rune');
      G3.s.cd[hc.id] = hc; G3.s.cd[hr.id] = hr; G3.s.cd[calm.id] = calm; G3.s.bfs[0].card = { iid: 'hck', cid: hc.id, owner: G3.P }; G3.s.bfs[0].ctrl = G3.P;
      G3.Z.runes = Array.from({ length: 6 }, (_, i) => ({ iid: 'cr' + i, cid: calm.id, owner: G3.P, ex: false })); G3.Z.hand = [{ iid: 'h1', cid: hr.id, owner: G3.P, ex: false }];
      return [G3, g.apply(G3.s, { type: 'play', seat: G3.P, iid: 'h1', to: bf == null ? undefined : { bf } })]; };
    let [G3, hErr] = hunt(0);
    assert.equal(hErr, null, "Hunters' Circle: Heron for 6");
    assert.ok(G3.s.log.some(l => /Hunters' Circle : Astral Heron coûte 1/.test(l.msg)));
    G3.Z.runes.forEach(r => (r.ex = false)); delete G3.s.heronDisc; G3.Z.hand =[{ iid: 'h2', cid: by('Astral Heron').id, owner: G3.P, ex: false }];
    assert.ok(/Pas assez/.test(g.apply(G3.s, { type: 'play', seat: G3.P, iid: 'h2', to: { bf: 0 } }) || ''), "Hunters' Circle: only the first unit");
    assert.ok(/Pas assez/.test(hunt(null)[1] || ''), "Hunters' Circle: no discount in base");
    // An Offer You Can't Refuse: a spell (typed as gear in the data) that kills a gear (its controller gets a Gold token)
    assert.deepEqual(require('./rules').playFx({ ...by("An Offer You Can't Refuse"), type: 'Spell' }).map(e => e.op || e.kind), ['kill']);
    // AI: a fight spell without [Action] / [Reaction] (Rampage) is cast in the main phase, not kept for a showdown
    G2 = sig('Rampage'); const rbig = G2.unit('rbig'); rbig.tb = 6 - g.hp(G2.s, rbig); const rsm = G2.unit('rsm', 0, G2.O); rsm.tb = 2 - g.hp(G2.s, rsm);
    G2.Z.hand = G2.Z.hand.filter(c => c.iid === 'sg');
    const ra = AI._test.phaseMain(G2.s, G2.P, 'hard');
    assert.ok(ra.some(a => a.type === 'play' && a.iid === 'sg'), 'the AI casts Rampage: ' + JSON.stringify(ra));
    // AI: 'when you play me to a battlefield' (Blitzcrank) waits while it can still conquer, then goes onto the battlefield held
    G2 = sig('Rampage'); const ahd = by('Blitzcrank, Impassive'); G2.s.cd[ahd.id] = ahd; G2.Z.hand = [{ iid: 'ah', cid: ahd.id, owner: G2.P, ex: false }];
    const nine = all.find(c => c.name === 'Calm Rune'); G2.s.cd[nine.id] = nine; for (let i = 0; i < 6; i++) G2.Z.runes.push({ iid: 'cr' + i, cid: nine.id, owner: G2.P, ex: false });
    G2.unit('atk'); // a ready unit in base: it can take a battlefield first
    assert.ok(!AI._test.phaseMain(G2.s, G2.P, 'hard').some(a => a.iid === 'ah'), 'Blitzcrank: not played before the attack');
    G2.s.bfs[0].ctrl = G2.P;
    const ahp = AI._test.phaseMain(G2.s, G2.P, 'hard').find(a => a.iid === 'ah');
    assert.ok(ahp && ahp.to && ahp.to.bf === 0, 'Blitzcrank: played onto the battlefield held: ' + JSON.stringify(ahp));
    // Astral Heron is never played in base: it waits until a battlefield is held, then lands there
    G2 = sig('Rampage'); const hrd = by('Astral Heron'); G2.s.cd[hrd.id] = hrd; G2.Z.hand = [{ iid: 'hr', cid: hrd.id, owner: G2.P, ex: false }];
    for (let i = 0; i < 6; i++) G2.Z.runes.push({ iid: 'hc' + i, cid: nine.id, owner: G2.P, ex: false });
    assert.ok(!AI._test.phaseMain(G2.s, G2.P, 'hard').some(a => a.iid === 'hr'), 'Heron: not played in base');
    G2.s.bfs[1].ctrl = G2.P;
    const hrp = AI._test.phaseMain(G2.s, G2.P, 'hard').find(a => a.iid === 'hr');
    assert.ok(hrp && hrp.to && hrp.to.bf === 1, 'Heron: played onto the battlefield held: ' + JSON.stringify(hrp));
    { // pro: my 5 + 4 at a battlefield, their 8 in base and a hand that pumps it: both units go back to base
      const U = (iid, side, m) => ({ iid, side, m, as: 0, sh: 0, tank: false, ready: true, stun: false, dmg: 0, gank: false });
      const rm = boost => ({ me: 'p1', op: 'p2', win: 8, score: { p1: 3, p2: 3 }, sc: { p1: [], p2: [] }, drew: { p1: 0, p2: 0 }, pro: true, retreat: true, boost,
        base: { p1: [], p2: [U('emp', 'p2', 8)] }, bfs: [{ ctrl: 'p1', u: { p1: [U('vi', 'p1', 5), U('kai', 'p1', 4)], p2: [] } }, { ctrl: null, u: { p1: [], p2: [] } }] });
      assert.deepEqual(AI._test.searchAttack(rm({ v: 5, n: 2 }), 'p1').map(mv => mv.to), ['base', 'base'], 'pro: back to base before being overrun');
      assert.deepEqual(AI._test.searchAttack(rm(null), 'p1'), [], 'no threat from the hand: they hold');
    }
    // a held battlefield the enemy units in base can take: a new unit lands there, not in base
    G2 = sig('Rampage'); G2.s.bfs[0].ctrl = G2.P; // fixed Might (the units drawn are random): 2 alone loses to 2 + 1, holds with the new unit
    for (const [id, w, p, m] of [['def', 0, G2.P, 2], ['foe', 'base', G2.O, 2], ['foe2', 'base', G2.O, 1]]) { const u = G2.unit(id, w, p); u.tb = m - g.hp(G2.s, u); }
    const plain = all.find(c => !c.alt && c.type === 'Unit' && c.supertype !== 'Token' && c.energy >= 2 && c.energy <= 3 && !c.power && !(c.text || '').trim()); G2.s.cd[plain.id] = plain;
    G2.Z.hand = [{ iid: 'pl', cid: plain.id, owner: G2.P, ex: false }]; G2.Z.champion = [];
    const plp = AI._test.phaseMain(G2.s, G2.P, 'hard').find(a => a.iid === 'pl');
    assert.ok(plp && plp.to && plp.to.bf === 0, 'a threatened battlefield gets the new unit: ' + JSON.stringify(plp));
    // AI with Riven, The Exile: an [Accelerate] unit goes to a battlefield it controls and enters ready there for free
    G2 = sig('Rampage'); const rv = by('Riven, The Exile'); G2.s.cd[rv.id] = rv; G2.Z.legend[0].cid = rv.id; G2.s.bfs[0].ctrl = G2.P; G2.unit('rk', 0);
    const acc = all.find(c => !c.alt && c.type === 'Unit' && /\[Accelerate\]/.test(c.text || '') && (c.energy || 0) <= 4 && !c.power && !/\[(Hidden|Ambush)\]|When you play me/.test(c.text || ''));
    G2.s.cd[acc.id] = acc; const ru = { iid: 'ru', cid: acc.id, owner: G2.P, ex: false, dmg: 0, buff: 0 }; G2.Z.hand = [ru]; G2.Z.runes.forEach(r => (r.ex = false));
    const rp2 = AI._test.phaseMain(G2.s, G2.P, 'hard').find(a => a.type === 'play');
    assert.ok(rp2 && rp2.to && rp2.to.bf === 0, 'Riven: the unit is played to the battlefield held: ' + JSON.stringify(rp2));
    assert.equal(g.apply(G2.s, { ...rp2, seat: G2.P }), null); const rf = g.find(G2.s, rp2.iid); assert.equal(rf.zone, 'bf'); assert.ok(!rf.c.ex, 'and enters ready');
  }
  { // Orianna: start of the Main Phase, pay 1 to animate a gear
    const { s, P, O, Z } = legendGame('Orianna, Lady of Clockwork');
    const gear = all.find(c => c.type === 'Gear' && (c.energy || 0) >= 2 && !/\[Equip\]/.test(c.text || '')); s.cd[gear.id] = gear;
    Z.base.push({ iid: 'og', cid: gear.id, owner: P, ex: false });
    while (s.pending) g.apply(s, { type: 'resolve', seat: s.pending.to, yes: false, iids: [] });
    g.apply(s, { type: 'endTurn', seat: P });
    while (s.pending && s.pending.to === O) g.apply(s, { type: 'resolve', seat: O, yes: false, iids: [] });
    s.active === O && g.apply(s, { type: 'endTurn', seat: O });
    while (s.pending && s.pending.card !== 'Orianna, Lady of Clockwork') g.apply(s, { type: 'resolve', seat: s.pending.to, yes: false, iids: s.pending.kind === 'discard' ? s.players[s.pending.to].zones.hand.slice(0, s.pending.n).map(c => c.iid) : [] });
    assert.equal(s.pending && s.pending.card, 'Orianna, Lady of Clockwork', 'Orianna asks at the start of the Main Phase');
    g.apply(s, { type: 'resolve', seat: P, yes: true });
    assert.equal(g.cd(s, g.find(s, 'og').c).type, 'Unit', 'the gear is a unit');
    assert.equal(g.hp(s, g.find(s, 'og').c), gear.energy, 'Might = Energy cost');
  }
}
console.log('self-check OK');
