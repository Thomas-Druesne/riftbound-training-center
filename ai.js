// Riftbound AI. Plays through the same actions as a human (play / move / fight / damage...).
// Engine profiles: easy (random, wasteful; no longer offered), normal (greedy, sound trades), hard (exhaustive
// search of attacks, optimal spending), pro (hard + the opponent's best reply among several, stricter card economy,
// sharper tricks and counters). Menu levels map onto them: easy -> normal, normal -> hard, hard -> pro (PROFILE).
const PROFILE = { easy: 'normal', normal: 'hard', hard: 'pro' };
const hardish = l => l === 'hard' || l === 'pro';
const noUnitsHere = (s, i) => s.bfs[i] && s.bfs[i].card && G.cd(s, s.bfs[i].card).name === 'Rockfall Path'; // "Units can't be played here"
// a Rockfall Path I hold, no enemy there: a unit sent there gains nothing and Temporal Breach would banish it for good
function breachBait(s, me, i) {
  const b = s.bfs[i], op = other(me);
  if (!noUnitsHere(s, i) || b.ctrl !== me || b.units[op].some(u => isUnit(s, u))) return false;
  const z = s.players[op].zones, live = [...z.main, ...z.hand, ...s.bfs.flatMap(bb => (bb.hidden || []).filter(c => c.owner === op))];
  return live.some(c => G.cd(s, c).name === 'Temporal Breach');
}
// the turn plan chosen by the pro's look-ahead (see planTurn): flags read by phaseMain / phaseAttack
let PLAN = {};
let SIM = 0; // > 0 while the pro simulates (no look-ahead inside a look-ahead)
// Tunable weights, per engine profile. DEF: the hand-set values; data/ai-weights-<profile>.json: values learned by
// self-play (tune.js, run by .github/workflows/ai-tuning.yml). mem.weights overrides them (the tuner's challenger).
// Evaluation weights (ev_*, st_*, uv_*) follow the profile of the top-level decision, also inside the pro's rollouts.
const DEF0 = { ev_might: 0.6, ev_units: 0.3, ev_ctrl: 1.5, ev_drew: 0.8, st_near: 2, st_ctrl: 2.5, st_might: 0.6, st_hand: 0.8, st_runes: 0.3,
  uv_kw: 1.2, uv_tank: 1, uv_gank: 0.5, bv_gank: 0.6, uv_champ: 1, uv_ready: 0.8, uv_adv: 1.5, marginLethal: 2.5 };
const DEF = {
  normal: { ...DEF0, remPen: 0.6, play: 1.5, trap: 0.5, margin: 1, ab: 0.8 },
  hard: { ...DEF0, remPen: 0.6, play: 1.2, trap: 0.5, margin: 1.5, ab: 0.5 },
  pro: { ...DEF0, remPen: 0.9, play: 1, trap: 1, margin: 2, ab: 0.4 },
};
const TUNED = {};
for (const p of ['hard', 'pro']) { try { TUNED[p] = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'data', `ai-weights-${p}.json`), 'utf8')).weights || {}; } catch (e) { TUNED[p] = {}; } }
let ACTIVE = TUNED, CUR = 'hard';
const w = (level, k) => { const o = ACTIVE[level]; return o && o[k] != null ? o[k] : ((DEF[level] || DEF.hard)[k]); };
const ew = k => w(CUR, k);
// Limits: only keyword/simple effects are understood (see rules.js); other card text is ignored.
const R = require('./rules');
const G = require('./game');
const other = G.other;
const rnd = n => Math.floor(Math.random() * n);
const clone = m => structuredClone(m);

/* ---------------- board model for simulation ---------------- */
function unitOf(s, c, side) {
  const k = G.kwOf(s, c);
  return { iid: c.iid, side, m: G.hp(s, c), as: k.assault + (c.ta || 0), sh: k.shield + (c.ts || 0), tank: k.tank || !!c.tt, backline: k.backline, ready: !c.ex && c.noMove !== s.turn, stun: !!c.st, dmg: c.dmg || 0, gank: !!(k.ganking || c.tg) };
}
const isUnit = (s, c) => G.cd(s, c).type === 'Unit';
function model(s, me) {
  const op = other(me), m = { me, op, win: s.winScore, score: {}, base: {}, bfs: [], sc: {}, drew: { [me]: 0, [op]: 0 } };
  for (const p of [me, op]) {
    m.score[p] = s.players[p].score;
    m.sc[p] = s.active === p ? ((s.scored || {})[p] || []).slice() : []; // battlefields already scored this turn
    m.base[p] = s.players[p].zones.base.filter(c => isUnit(s, c)).map(c => unitOf(s, c, p));
  }
  m.bfs = s.bfs.map(b => ({ ctrl: b.ctrl, u: { [me]: b.units[me].map(c => unitOf(s, c, me)), [op]: b.units[op].map(c => unitOf(s, c, op)) } }));
  return m;
}
// a conquest scores once per battlefield per turn; the final point needs every battlefield scored this turn,
// otherwise a card is drawn instead (rule 471)
function score(m, side, i) {
  const sc = m.sc[side] || (m.sc[side] = []);
  if (sc.includes(i)) return;
  sc.push(i);
  if (m.score[side] >= m.win - 1 && !m.bfs.every((_, k) => sc.includes(k))) m.drew[side] = (m.drew[side] || 0) + 1;
  else m.score[side]++;
}
const hpA = u => Math.max(0, u.m + u.as), hpD = u => Math.max(0, u.m + u.sh);
const allUnits = (m, p) => [...m.base[p], ...m.bfs.flatMap(b => b.u[p])];
const mightOf = (m, p) => allUnits(m, p).reduce((t, u) => t + u.m, 0);

// combat tricks I can cast in a showdown this turn (Action / Reaction spells I can pay now), as model effects
function trickList(s, me) {
  const z = s.players[me].zones, runes = G.runesOf(s, me), pool = s.players[me].pool, out = [];
  for (const c of z.hand) {
    const d = G.cd(s, c), k = R.kw(d.text);
    if (d.type !== 'Spell' || !(k.action || k.reaction) || !R.planCost(runes, pool, R.cardCost(d))) continue;
    const t = R.playFx(d).find(e => e.kind === 'target'); if (!t) continue;
    const cost = (d.energy || 0) + (d.power || 0);
    if (t.op === 'double' || ((t.op === 'might' || t.op === 'assault') && typeof t.n === 'number' && t.n > 0 && t.side !== 'enemy')) out.push({ k: 'buff', n: t.op === 'double' ? 'x2' : t.n, cost });
    else if (t.op === 'might' && typeof t.n === 'number' && t.n < 0) out.push({ k: 'shrink', n: -t.n, cost });
    else if (t.side !== 'friendly' && ['dmg', 'kill', 'stun'].includes(t.op)) out.push({ k: t.op, n: typeof t.n === 'number' ? t.n : 0, max: t.max, cost });
  }
  return out;
}
function applyTrick(b, att, def, tr) {
  const mine = b.u[att].filter(u => !u.stun).sort((x, y) => hpA(y) - hpA(x)), foes = b.u[def].slice().sort((x, y) => hpD(y) - hpD(x));
  if (tr.k === 'buff') { const u = mine[0]; if (!u) return false; if (tr.n === 'x2') u.m *= 2; else u.as += tr.n; return true; }
  if (tr.k === 'shrink') { const u = foes[0]; if (!u) return false; u.m = Math.max(0, u.m - tr.n); return true; }
  if (tr.k === 'stun') { const u = foes.find(x => !x.stun); if (!u) return false; u.stun = true; return true; }
  const u = foes.find(x => (tr.k === 'kill' ? tr.max == null || x.m <= tr.max : Math.max(1, x.m) - x.dmg <= tr.n)); if (!u) return false;
  b.u[def].splice(b.u[def].indexOf(u), 1); return true;
}
// The trick I should expect from the opponent when I attack them: the most common [Action] / [Reaction] combat spell
// among the cards I can't see (their hand + deck), affordable with their ready runes. p: the chance their hand holds one.
// rep: the same on their next turn (all their runes ready), when they attack my battlefields
function oppTrick(s, me) {
  const op = other(me), z = s.players[op].zones, ready = G.runesOf(s, op).filter(r => !r.ex).length, total = G.runesOf(s, op).length + 1;
  const kind = (c, lim = ready, free) => { // lim: the runes they can spend on it
    const d = G.cd(s, c), k = R.kw(d.text);
    if (d.type !== 'Spell' || !(k.action || k.reaction || free) || (d.energy || 0) + (d.power || 0) > lim) return null;
    const t = R.playFx(d).find(e => e.kind === 'target'); if (!t) return null;
    if (t.op === 'double') return { k: 'buff', n: 'x2' };
    if ((t.op === 'might' || t.op === 'shield') && typeof t.n === 'number' && t.n > 0 && t.side !== 'enemy') return { k: 'buff', n: t.n };
    if (t.op === 'might' && typeof t.n === 'number' && t.n < 0) return { k: 'shrink', n: -t.n };
    if (t.side !== 'friendly' && ['dmg', 'kill', 'stun'].includes(t.op)) return { k: t.op, n: typeof t.n === 'number' ? t.n : 0, max: t.max };
    return null;
  };
  const shown = z.hand.filter(c => c.rev).map(c => kind(c)).filter(Boolean);
  const pool = [...z.hand.filter(c => !c.rev), ...z.main], k = z.hand.filter(c => !c.rev).length;
  const common = list => { // the most frequent trick of a list of cards, and how many of them are tricks
    const count = {}; let n = 0;
    for (const t of list) if (t) { n++; const key = JSON.stringify(t); count[key] = (count[key] || 0) + 1; }
    return n ? { n, tr: JSON.parse(Object.keys(count).sort((a, b) => count[b] - count[a])[0]) } : null;
  };
  // a face-down card on a battlefield: one of their [Hidden] cards, played for free there (a trick, or a unit joining)
  const hidKinds = pool.filter(c => R.kw(G.cd(s, c).text).hidden).map(c => G.cd(s, c).type === 'Unit' ? { k: 'unit', n: G.cd(s, c).might || 0 } : kind(c, Infinity, true));
  const hc = common(hidKinds), hid = {};
  if (hc) s.bfs.forEach((b, i) => { if ((b.hidden || []).some(c => c.owner === op && s.turn > (c.hidT || 0))) hid[i] = { p: hc.n / hidKinds.length, tr: hc.tr }; });
  const all = common(pool.map(c => kind(c))), next = common(pool.map(c => kind(c, total)));
  const base = shown.length ? { p: 1, tr: shown[0] } : all && k ? { p: 1 - (1 - all.n / pool.length) ** k, tr: all.tr } : null;
  const rep = next && k ? { p: 1 - (1 - next.n / pool.length) ** k, tr: next.tr } : null;
  return base || rep || Object.keys(hid).length ? { ...(base || { p: 0, tr: null }), hid, rep } : null;
}
// What the opponent's hand adds to their attack next turn (all their runes ready): pumps, removal on my defenders,
// units that enter ready or with [Accelerate]. Expected Might swing, capped by what their runes pay for; n: cards spent.
function oppBoost(s, me) {
  const op = other(me), z = s.players[op].zones, runes = G.runesOf(s, op).length + 1;
  const val = c => {
    const d = G.cd(s, c), k = R.kw(d.text), cost = (d.energy || 0) + (d.power || 0);
    if (d.type === 'Unit') return (k.accelerate || R.entersReady(d)) && d.might && cost + (k.accelerate ? 2 : 0) <= runes ? { v: d.might, cost: cost + (k.accelerate ? 2 : 0) } : null;
    if (d.type !== 'Spell' || cost > runes) return null;
    const e = R.playFx(d).find(x => x.kind === 'target'), n = e && typeof e.n === 'number' ? e.n : 0; if (!e) return null;
    const v = e.op === 'double' ? 4 : ['might', 'assault', 'shield'].includes(e.op) && n > 0 && e.side !== 'enemy' ? n : e.op === 'might' && n < 0 ? -n
      : e.side === 'friendly' ? 0 : e.op === 'dmg' ? Math.min(n, 5) : e.op === 'kill' ? 4 : e.op === 'stun' ? 3 : 0;
    return v > 0 ? { v, cost: Math.max(1, cost) } : null;
  };
  const shown = z.hand.filter(c => c.rev), pool = [...z.hand.filter(c => !c.rev), ...z.main], k = z.hand.length - shown.length;
  let left = runes, v = 0, n = 0;
  for (const x of shown.map(val).filter(Boolean).sort((a, b) => b.v / b.cost - a.v / a.cost)) if (x.cost <= left) { left -= x.cost; v += x.v; n++; }
  const list = pool.map(val).filter(Boolean);
  if (list.length && k && left > 0) {
    const mv = list.reduce((a, x) => a + x.v, 0) / list.length, mc = list.reduce((a, x) => a + x.cost, 0) / list.length;
    const cnt = Math.min(k * list.length / pool.length, left / mc); v += cnt * mv; n += cnt;
  }
  return v >= 1 ? { v: 0.8 * v, n } : null;
}
// the opponent's trick on a fight where I attack them: a pump on their best defender, or a blow on my best attacker
function applyDefTrick(b, att, def, tr) {
  const mine = b.u[att].filter(u => !u.stun).sort((x, y) => hpA(y) - hpA(x)), foes = b.u[def].slice().sort((x, y) => hpD(y) - hpD(x));
  if (tr.k === 'unit') { b.u[def].push({ iid: 'hid', side: def, m: tr.n, as: 0, sh: 0, ready: false, stun: false, dmg: 0 }); return; }
  if (tr.k === 'buff') { const u = foes[0]; if (u) { if (tr.n === 'x2') u.m *= 2; else u.m += tr.n; } return; }
  if (tr.k === 'shrink') { if (mine[0]) mine[0].m = Math.max(0, mine[0].m - tr.n); return; }
  if (tr.k === 'stun') { if (mine[0]) mine[0].stun = true; return; }
  const u = mine.find(x => (tr.k === 'kill' ? tr.max == null || x.m <= tr.max : Math.max(1, x.m) - x.dmg <= tr.n));
  if (u) b.u[att].splice(b.u[att].indexOf(u), 1);
}
function simFight(m, i, att) {
  if (m.oppTr && att === m.me && !m.oppTrUsed && (m.oppTrAt == null || m.oppTrAt === i)) { m.oppTrUsed = true; applyDefTrick(m.bfs[i], att, other(att), m.oppTr); }
  if (m.boost && att === m.op && !m.boostUsed && m.bfs[i].u[m.me].length) { // their hand, poured into the fight on my units
    const u = m.bfs[i].u[att].slice().sort((x, y) => hpA(y) - hpA(x))[0]; if (u) { m.boostUsed = true; u.m += m.boost.v; }
  }
  if (m.repTr && att === m.op && !m.repTrUsed && m.bfs[i].u[m.me].length) { m.repTrUsed = true; if (m.repTr.k !== 'unit') applyTrick(m.bfs[i], att, other(att), m.repTr); }
  if (m.tricks && m.tricks.length && att === m.me && !m.trickUsed) { // try my best trick in this fight
    const plain = clone(m); plain.tricks = null; simFightRaw(plain, i, att);
    let best = null;
    for (const tr of m.tricks) {
      const t = clone(m); t.tricks = null;
      if (!applyTrick(t.bfs[i], att, other(att), tr)) continue;
      simFightRaw(t, i, att);
      const won = t.bfs[i].ctrl === att && plain.bfs[i].ctrl !== att, kept = t.bfs[i].u[att].length + t.base[att].length - plain.bfs[i].u[att].length - plain.base[att].length;
      const v = (won ? 10 : 0) + kept * 2 - tr.cost * 0.3;
      if (v > 0.5 && (!best || v > best.v)) best = { v, tr };
    }
    if (best) { m.trickUsed = true; applyTrick(m.bfs[i], att, other(att), best.tr); }
  }
  return simFightRaw(m, i, att);
}
function simFightRaw(m, i, att) {
  const b = m.bfs[i], def = other(att);
  const { deadA, deadD } = R.combat(b.u[att], b.u[def], hpA, hpD);
  b.u[att] = b.u[att].filter(u => !deadA.includes(u));
  b.u[def] = b.u[def].filter(u => !deadD.includes(u));
  if (b.u[att].length && !b.u[def].length) { b.ctrl = att; score(m, att, i); }
  else if (b.u[att].length) { m.base[att].push(...b.u[att].splice(0)); b.ctrl = def; }
  else b.ctrl = b.u[def].length ? def : null;
}
// moves: [{iid, to: bfIndex | 'base'}] from base, or from a battlefield ([Ganking], or back to base)
function applyMoves(m, side, moves) {
  const hit = new Set();
  for (const mv of moves) {
    const i = m.base[side].findIndex(u => u.iid === mv.iid);
    const from = i >= 0 ? m.base[side] : (m.bfs.find(b => b.u[side].some(u => u.iid === mv.iid)) || { u: { [side]: [] } }).u[side]; // [Ganking]: from a battlefield
    const k = from.findIndex(u => u.iid === mv.iid);
    if (k < 0) continue;
    const [u] = from.splice(k, 1);
    u.ready = false;
    if (mv.to === 'base') { m.base[side].push(u); continue; }
    m.bfs[mv.to].u[side].push(u);
    hit.add(mv.to);
  }
  for (const b of m.bfs) if (b.ctrl === side && !b.u[side].length) b.ctrl = null; // left empty: control lost
  for (const i of hit) {
    const b = m.bfs[i];
    if (b.u[other(side)].length) simFight(m, i, side);
    else if (b.ctrl !== side) { b.ctrl = side; score(m, side, i); }
  }
}

// Greedy attack: smallest strongest-first group that wins each contested battlefield, then grab empty ones.
function greedyAttack(m, side) {
  const enemy = other(side), moves = [];
  let avail = m.base[side].filter(u => u.ready && u.m > 0).sort((a, b) => hpA(b) - hpA(a));
  const order = m.bfs.map((b, i) => i).sort((a, b) => (m.bfs[b].ctrl === enemy) - (m.bfs[a].ctrl === enemy));
  for (const i of order) {
    if (!m.bfs[i].u[enemy].length) continue;
    for (let k = 1; k <= avail.length; k++) {
      const grp = avail.slice(0, k), t = clone(m);
      applyMoves(t, side, grp.map(u => ({ iid: u.iid, to: i })));
      if (t.bfs[i].ctrl === side && (t.score[side] > m.score[side] || t.drew[side] > m.drew[side])) {
        moves.push(...grp.map(u => ({ iid: u.iid, to: i })));
        avail = avail.slice(k);
        break;
      }
    }
  }
  for (const i of order) {
    const b = m.bfs[i];
    if (!b.u[enemy].length && b.ctrl !== side && !b.u[side].length && avail.length) moves.push({ iid: avail.pop().iid, to: i });
  }
  return moves;
}

// Position value for `me` after my turn, looking one turn ahead (opponent holds + best greedy reply, then my hold).
function evaluate(m, me) {
  const r = m.risk && m.risk.rep;
  if (!r || m.repTr || m.boost) return evaluate0(m, me); // the pro's boost already counts their hand
  const t = clone(m); t.repTr = r.tr;
  return (1 - r.p) * evaluate0(m, me) + r.p * evaluate0(t, me);
}
function evaluate0(m, me) {
  const op = other(me);
  if (m.score[me] >= m.win) return 1e6 + m.score[me];
  const t = clone(m);
  for (const p of [me, op]) for (const u of allUnits(t, p)) { u.dmg = 0; u.stun = false; if (p === op) u.ready = true; }
  t.sc[op] = []; // the opponent's turn: holds score first (no final-point limit), then conquests
  t.bfs.forEach((b, i) => { if (b.ctrl === op) { t.score[op]++; t.sc[op].push(i); } });
  // a lost position still has a best line (most points, board kept): never a flat score, or every play looks the same
  const lost = u => -1e6 + 10 * u.score[me] + ew('ev_might') * (mightOf(u, me) - mightOf(u, op)) + ew('ev_units') * (allUnits(u, me).length - allUnits(u, op).length) + 3 * u.bfs.filter(b => b.ctrl === me).length;
  if (t.score[op] >= t.win) return lost(t);
  if (m.pro) { // the reply that hurts me most: greedy, all-in on one battlefield, or nothing
    const replies = [greedyAttack(t, op), ...t.bfs.map((b, i) => t.base[op].filter(u => u.ready && u.m > 0).map(u => ({ iid: u.iid, to: i })))];
    let worst = null;
    for (const r of replies) { const u = clone(t); applyMoves(u, op, r); const k = 10 * (u.score[op] - u.score[me]) + 0.6 * (mightOf(u, op) - mightOf(u, me)) + u.bfs.filter(b => b.ctrl === op).length * 3; if (!worst || k > worst.k) worst = { k, u }; }
    Object.assign(t, worst.u);
  } else applyMoves(t, op, greedyAttack(t, op));
  if (t.score[op] >= t.win) return lost(t);
  let ctrl = 0;
  for (const b of t.bfs) { if (b.ctrl === me) { t.score[me]++; ctrl++; } else if (b.ctrl === op) ctrl--; }
  return 10 * (t.score[me] - t.score[op]) + (t.score[me] >= t.win ? 400 : 0) + (t.boostUsed ? 1.2 * m.boost.n : 0) + ew('ev_might') * (mightOf(t, me) - mightOf(t, op))
    + ew('ev_units') * (allUnits(t, me).length - allUnits(t, op).length) + ew('ev_ctrl') * ctrl + ew('ev_drew') * ((m.drew[me] || 0) - (t.drew[op] || 0));
}

// Hard: try every assignment of up to 7 ready base units to {stay, battlefield 1..n}.
function searchAttack(m, me, top) {
  const movers = [...m.base[me], ...m.bfs.flatMap(b => b.u[me].filter(u => (u.gank || m.retreat) && !b.u[m.op].length))].filter(u => u.ready && u.m > 0).sort((a, b) => hpA(b) - hpA(a)).slice(0, 7);
  const nb = m.bfs.length, opts = nb + 1;
  const at = movers.map(u => m.bfs.findIndex(x => x.u[me].includes(u))); // -1: in base
  // a unit at a battlefield: option 'its own battlefield' means back to base (pro), others need [Ganking]
  const dest = (k, o) => at[k] < 0 ? o - 1 : o - 1 === at[k] ? (m.retreat ? 'base' : null) : movers[k].gank ? o - 1 : null;
  let best = { v: evaluate(m, me), moves: [] };
  const list = [best]; // top: the best few assignments, for the pro's look-ahead
  const total = opts ** movers.length;
  for (let code = 1; code < total; code++) {
    const moves = [];
    let bad = false;
    for (let k = 0, c = code; k < movers.length; k++, c = Math.floor(c / opts)) { const o = c % opts; if (!o) continue; const to = dest(k, o); if (to == null) { bad = true; break; } moves.push({ iid: movers[k].iid, to }); }
    if (bad) continue;
    const t = clone(m);
    applyMoves(t, me, moves);
    let v = evaluate(t, me) - moves.length * 0.01 + (m.aggro ? 4 * (t.score[me] - m.score[me]) : 0); // prefer fewer moves on ties
    // a fight against their units: the expected result when they may hold a trick (attacking with just enough loses)
    // (the likeliest threat: a trick from hand anywhere, or the face-down card of a battlefield I attack)
    if (m.risk) {
      let x = m.risk.tr && moves.some(mv => mv.to !== 'base' && m.bfs[mv.to].u[m.op].length) ? { p: m.risk.p, tr: m.risk.tr, at: null } : null;
      for (const mv of moves) { const h = m.risk.hid[mv.to]; if (h && mv.to !== 'base' && m.bfs[mv.to].u[m.op].length && (!x || h.p > x.p)) x = { ...h, at: mv.to }; }
      if (x) {
        const r = clone(m); r.oppTr = x.tr; r.oppTrAt = x.at; applyMoves(r, me, moves);
        v = (1 - x.p) * v + x.p * (evaluate(r, me) - moves.length * 0.01 + (m.aggro ? 4 * (r.score[me] - m.score[me]) : 0));
      }
    }
    if (v > best.v) best = { v, moves };
    if (top && (list.length < top || v > list[list.length - 1].v)) { list.push({ v, moves }); list.sort((a, b) => b.v - a.v); list.length = Math.min(list.length, top); }
  }
  return top ? list : best.moves;
}

/* ---------------- resources ---------------- */
function runePool(s, me) { return G.runesOf(s, me).map(r => ({ ...r })); }
function spend(pool, plan) {
  for (const r of pool) if (plan.ex.includes(r.iid)) r.ex = true;
  for (const id of plan.rc) pool.splice(pool.findIndex(r => r.iid === id), 1);
}
function unitValue(d) {
  const k = R.kw(d.text);
  // card advantage from play effects: draws and opponent discards are worth ~1.5, own discards cost ~1.5
  const adv = R.playFx(d).reduce((t, e) => t + (e.kind === 'draw' ? e.n : e.kind === 'discard' ? (e.who === 'opp' ? e.n : -e.n) : e.kind === 'sacrifice' ? 2 : e.kind === 'target' && ['dmg', 'kill', 'stun'].includes(e.op) ? 1 : e.kind === 'token' ? 0.6 * e.n : 0), 0);
  return (d.might || 0) + ew('uv_kw') * (k.assault + k.shield) + (k.tank ? ew('uv_tank') : 0) + (k.ganking ? ew('uv_gank') : 0) + ew('uv_adv') * adv + (d.supertype === 'Champion' ? ew('uv_champ') : 0) + (R.entersReady(d) ? ew('uv_ready') : 0) + 0.2;
}

/* ---------------- phases ---------------- */
function enemyTargets(s, me, bfOnly) {
  const op = other(me), out = [];
  s.bfs.forEach((b, i) => b.units[op].forEach(c => out.push({ c, bf: i })));
  if (!bfOnly) s.players[op].zones.base.filter(c => isUnit(s, c)).forEach(c => out.push({ c, bf: null }));
  return out;
}

function phaseRemoval(s, me, level, pool) {
  const acts = [], z = s.players[me].zones, op = other(me);
  const spells = z.hand.filter(c => G.cd(s, c).type === 'Spell' && !G.mustBlocked(s, me, c)).map(c => ({ c, d: G.cd(s, c), fx: R.spellFx(G.cd(s, c).text) })).filter(x => x.fx && x.fx.kind !== 'draw');
  const killed = new Set();
  for (const sp of spells) {
    const plan = R.planPay(pool, sp.d);
    if (!plan) continue;
    const tg = enemyTargets(s, me, sp.fx.bfOnly).filter(t => !killed.has(t.c.iid));
    const hp = c => G.hp(s, c) - (c.dmg || 0);
    const val = t => G.hp(s, t.c) + (t.bf != null && s.bfs[t.bf].units[op].length === 1 ? 4 : 0);
    let fx = [];
    if (sp.fx.kind === 'wipe') {
      const mine = [...z.base, ...s.bfs.flatMap(b => b.units[me])].filter(c => isUnit(s, c)).reduce((a, c) => a + G.hp(s, c), 0);
      const theirs = tg.reduce((a, t) => a + G.hp(s, t.c), 0);
      if (level === 'easy' ? Math.random() < 0.5 : theirs - mine >= 4) fx = [{ type: 'wipe' }];
    } else if (sp.fx.kind === 'dmgAll') {
      let best = null;
      s.bfs.forEach((b, i) => { const v = b.units[op].filter(c => hp(c) <= sp.fx.n).reduce((a, c) => a + G.hp(s, c), 0); if (v && (!best || v > best.v)) best = { v, i }; });
      if (best) fx = s.bfs[best.i].units[op].map(c => ({ type: 'damage', iid: c.iid, n: sp.fx.n, bf: best.i }));
    } else {
      const ok = tg.filter(t => (sp.fx.kind === 'kill' ? G.hp(s, t.c) <= sp.fx.max : hp(t.c) <= sp.fx.n));
      let pick = null;
      if (level === 'easy') pick = (Math.random() < 0.6 ? tg : ok)[rnd(Math.max(1, (Math.random() < 0.6 ? tg : ok).length))];
      else pick = ok.sort((a, b) => val(b) - val(a))[0];
      if (hardish(level) && pick && val(pick) < 2) pick = null; // don't waste removal on chaff
      if (pick) { killed.add(pick.c.iid); fx = [sp.fx.kind === 'kill' ? { type: 'kill', iid: pick.c.iid } : { type: 'damage', iid: pick.c.iid, n: sp.fx.n }]; }
    }
    if (!fx.length) continue;
    spend(pool, plan);
    // the engine resolves the spell itself when it understands the text: just pass the chosen target
    const auto = R.playFx(sp.d).find(e => e.kind === 'target' || e.kind === 'wipe' || e.kind === 'aoe');
    if (auto) {
      if (auto.kind === 'aoe') acts.push({ type: 'play', iid: sp.c.iid, bf: fx[0].bf });
      else {
        const targets = [], gone = new Set(); // a second "deal N" goes elsewhere once the first one is lethal
        R.playFx(sp.d).filter(e => e.kind === 'target').forEach((e, i) => {
          const opts = G.candidates(s, me, { ...e, src: sp.c.iid }).filter(id => !gone.has(id));
          const id = i === 0 && fx[0].iid && opts.includes(fx[0].iid) ? fx[0].iid : opts.length ? chooseTarget(s, me, level, e, opts) : null;
          if (!id) return;
          targets.push(id);
          const t = enemyTargets(s, me).find(x => x.c.iid === id);
          if (e.op === 'kill' || (t && e.op === 'dmg' && hp(t.c) <= e.n)) gone.add(id);
        });
        acts.push({ type: 'play', iid: sp.c.iid, targets });
      }
      if (level === 'easy' && Math.random() < 0.5) break;
      continue;
    }
    acts.push({ type: 'play', iid: sp.c.iid });
    for (const f of fx) {
      if (f.type !== 'wipe') { acts.push(f); continue; }
      for (const p of [me, op]) for (const c of [...s.players[p].zones.base, ...s.bfs.flatMap(b => b.units[p])]) if (isUnit(s, c)) acts.push({ type: 'kill', iid: c.iid });
    }
    if (level === 'easy' && Math.random() < 0.5) break;
  }
  return acts;
}

function phaseDraw(s, me, level, pool) {
  const z = s.players[me].zones, acts = [];
  for (const c of z.hand) {
    const d = G.cd(s, c), fx = d.type === 'Spell' && R.spellFx(d.text);
    if (!fx || fx.kind !== 'draw' || G.mustBlocked(s, me, c)) continue;
    const units = z.hand.filter(x => isUnit(s, x) && R.planPay(pool, G.cd(s, x)));
    if (level !== 'easy' && units.length >= 2 && pool.filter(r => !r.ex).length < (d.energy || 0) + 3) continue; // tempo first
    const plan = R.planPay(pool, d);
    if (!plan) continue;
    spend(pool, plan);
    acts.push({ type: 'play', iid: c.iid }); // the draw resolves automatically
  }
  return acts;
}

function phaseDeploy(s, me, level, pool) {
  const z = s.players[me].zones;
  // units first; gear is a cheap filler (its Equip/abilities stay manual)
  const cands = [...z.hand, ...z.champion].filter(c => (isUnit(s, c) || G.cd(s, c).type === 'Gear') && !G.mustBlocked(s, me, c))
    .map(c => { const d = G.cd(s, c); return { c, d, v: d.type === 'Gear' ? 0.6 + (d.might || 0) * 0.3 : unitValue(d) }; });
  let chosen = [];
  const affordSeq = (list, p) => {
    const pp = p.map(r => ({ ...r }));
    for (const x of list) { const plan = R.planPay(pp, x.d, x.accel ? 1 : 0, x.accel ? 1 : 0); if (!plan) return null; spend(pp, plan); }
    return pp;
  };
  if (level === 'easy') {
    for (const x of cands.sort(() => Math.random() - 0.5)) if (Math.random() < 0.65 && affordSeq([...chosen, x], pool)) chosen.push(x);
  } else if (level === 'normal') {
    for (const x of cands.sort((a, b) => (b.d.energy || 0) - (a.d.energy || 0))) if (affordSeq([...chosen, x], pool)) chosen.push(x);
  } else {
    const list = cands.sort((a, b) => b.v - a.v).slice(0, 10);
    let best = { v: 0, set: [] };
    for (let mask = 1; mask < 1 << list.length; mask++) {
      const set = list.filter((_, i) => mask & (1 << i));
      const v = set.reduce((a, x) => a + x.v, 0);
      if (v <= best.v) continue;
      const order = set.slice().sort((a, b) => (b.d.power || 0) - (a.d.power || 0));
      if (affordSeq(order, pool)) best = { v, set: order };
    }
    chosen = best.set;
  }
  // accelerate the strongest unit if the runes allow it (normal/hard)
  if (level !== 'easy') {
    for (const x of chosen.slice().sort((a, b) => b.v - a.v)) {
      if (!R.kw(x.d.text).accelerate) continue;
      x.accel = true;
      if (!affordSeq(chosen, pool)) x.accel = false; else break;
    }
  }
  const acts = [];
  for (const x of chosen) {
    const plan = R.planPay(pool, x.d, x.accel ? 1 : 0, x.accel ? 1 : 0);
    if (!plan) continue;
    spend(pool, plan);
    acts.push({ type: 'play', iid: x.c.iid, accel: !!x.accel }); // play effects (draw, discard...) resolve automatically
  }
  return acts;
}

function phaseAttack(s, me, level) {
  const m = model(s, me);
  let moves;
  if (level === 'easy') {
    moves = m.base[me].filter(u => u.ready && u.m > 0 && Math.random() < 0.45).map(u => ({ iid: u.iid, to: rnd(m.bfs.length) }));
  } else if (PLAN.noAttack) moves = [];
  else { m.pro = level === 'pro'; if (m.pro) { m.retreat = true; m.boost = oppBoost(s, me); } m.aggro = !!PLAN.aggro; if (hardish(level) && !SIM) m.tricks = trickList(s, me); if (hardish(level)) m.risk = oppTrick(s, me); moves = level === 'pro' && !SIM ? proAttack(s, me, m) : searchAttack(m, me); }
  // units that only work at a battlefield ("if / while I'm at a battlefield": Astral Heron...) don't wait in base:
  // they go and hold a battlefield with no enemy units: one to conquer first, then mine
  // (never a Rockfall Path I hold while Temporal Breach can still come: it would banish the unit for good)
  if (level !== 'easy') {
    const safe = s.bfs.map((b, i) => i).filter(i => !s.bfs[i].units[other(me)].some(u => isUnit(s, u)) && !breachBait(s, me, i)).sort((a, b) => (s.bfs[a].ctrl === me) - (s.bfs[b].ctrl === me));
    for (const u of s.players[me].zones.base) {
      if (!safe.length || u.ex || !isUnit(s, u) || moves.some(mv => mv.iid === u.iid) || !/(if|while) I'm at a battlefield/i.test(G.cd(s, u).text || '')) continue;
      moves = [...moves, { iid: u.iid, to: safe[0] }];
    }
  }
  return movesToActs(s, me, moves);
}
function movesToActs(s, me, moves) {
  const acts = [];
  const byBf = {};
  // Vilemaw's Lair, Minotaur Reckoner, Determined Sentry: units can't go back to base
  const held = ['p1', 'p2'].some(p => unitsAll(s, p).some(u => G.cd(s, u).name === 'Minotaur Reckoner'));
  const stuck = id => held || unitsAll(s, me).some(u => u.iid === id && G.cd(s, u).name === 'Determined Sentry') || s.bfs.some(b => b.card && G.cd(s, b.card).name === "Vilemaw's Lair" && b.units[me].some(u => u.iid === id));
  for (const mv of moves) if (mv.to === 'base') { if (!stuck(mv.iid)) acts.push({ type: 'move', iid: mv.iid, to: { zone: 'base', p: me }, quiet: true }); } else (byBf[mv.to] = byBf[mv.to] || []).push(mv.iid);
  const contested = i => s.bfs[i].units[other(me)].length > 0;
  const order = Object.keys(byBf).sort((a, b) => contested(a) - contested(b));
  let fights = 0;
  for (const i of order) {
    if (contested(i) && fights++) break; // one showdown at a time: the attack phase runs again afterwards
    for (const iid of byBf[i]) acts.push({ type: 'move', iid, to: { bf: +i, side: me }, quiet: true });
  }
  return acts;
}

/* ---------------- card evaluation (normal / hard) ---------------- */
const unitsAll = (s, p) => [...s.players[p].zones.base, ...s.bfs.flatMap(b => b.units[p])].filter(c => isUnit(s, c));
const COMBAT_OPS = ['might', 'assault', 'shield', 'double', 'tank', 'blink', 'moveTo', 'mark', 'duel', 'stun', 'swap', 'setMight', 'kwTurn', 'swapPlaces', 'prevent', 'retreat'];
// what a unit on the board is worth to its controller: Might, + holding a battlefield alone / controlling it
function worth(s, c) {
  const f = G.find(s, c.iid); if (!f) return 0;
  let v = G.hp(s, c) + 1;
  if (f.zone === 'bf') { const b = s.bfs[f.bf]; if (b.units[f.p].length === 1) v += 2.5; if (b.ctrl === f.p) v += 1; }
  if (G.cd(s, c).type === 'Gear') v = 1.5 + (G.cd(s, c).might || 0);
  return v;
}
// value of one targeted effect on a unit outside combat (sim tracks damage already dealt / units already gone)
function tvMain(s, me, e, id, sim) {
  const f = G.find(s, id); if (!f || sim.gone.has(id)) return -0.2;
  const c = f.c, sign = f.p === me ? -1 : 1, w = worth(s, c);
  const left = G.lethal(s, c) - (c.dmg || 0) - (sim.dmg.get(id) || 0);
  switch (e.op) {
    case 'dmg': case 'dmgSplash':
      if (e.n >= left) { sim.gone.add(id); return sign * w; }
      // damage that doesn't kill is gone at the end of the turn: almost worthless outside combat
      // (on my own unit it is a real loss: worse than a shot wasted on an enemy already dead, Falling Star's second hit)
      sim.dmg.set(id, (sim.dmg.get(id) || 0) + e.n); return sign > 0 ? 0.04 * e.n : -0.3 - 0.04 * e.n;
    case 'kill': sim.gone.add(id); return sign * w;
    case 'dame': return 0.2 * G.hp(s, c); // Dame the Despoiler: the strongest unit here, either side
    case 'lacerate': if (G.hp(s, c) <= 3) { sim.gone.add(id); return sign * w; } return c.emp ? sign * 1 : -0.3; // Lacerate: disempower, kill if 3 Might or less
    case 'hand': sim.gone.add(id); return sign * w * (G.cd(s, c).supertype === 'Token' || (e.banishMax != null && G.hp(s, c) <= e.banishMax) ? 1 : 0.6); // Wind and Ghosts: banished
    case 'deck': sim.gone.add(id); return sign * w * 0.9;
    case 'recall': {
      if (f.zone !== 'bf') return -0.3;
      if (sign < 0) return -(s.bfs[f.bf].units[f.p].length === 1 ? 3 : 0.8);
      // an enemy unit sent home only pays if my ready units in base then take the battlefield this turn,
      // otherwise the opponent walks back in and conquers it again
      if (s.active !== me || s.showdown) return -0.3;
      const left = s.bfs[f.bf].units[f.p].filter(u => u !== c && isUnit(s, u)).reduce((a, u) => a + G.hp(s, u), 0);
      const mine = s.players[me].zones.base.filter(u => isUnit(s, u) && !u.ex && u.noMove !== s.turn).reduce((a, u) => a + G.hp(s, u), 0);
      if (mine <= left) return -0.3;
      // and my attack plan, once the unit is gone, really goes there
      const m = model(s, me), b = m.bfs[f.bf], k = b.u[f.p].findIndex(u => u.iid === id);
      if (k < 0) return -0.3;
      m.base[f.p].push(b.u[f.p].splice(k, 1)[0]);
      return searchAttack(m, me).some(mv => mv.to === f.bf) ? (left ? 1.5 : 3) : -0.3;
    }
    case 'ready': return sign < 0 && c.ex ? 1.5 : -0.2;
    case 'attach': return sign < 0 ? 1 + G.hp(s, c) * 0.05 : -1;
    case 'stun': return sign * (s.showdown && f.zone === 'bf' && f.bf === s.showdown.bf ? 1 + 0.8 * G.hp(s, c) : 0.3); // in this fight: its damage is gone
    case 'moveTo': { // outside a fight (in one, trickPlan values it): Showstopper, Void Assault, Shadow Dash...
      if (s.showdown) break;
      const m = model(s, me), op = other(me), at = f.zone === 'bf' ? f.bf : null;
      const take = (t, p) => { const from = at != null ? t.bfs[at].u[p] : t.base[p], k = from.findIndex(u => u.iid === id); return k < 0 ? null : from.splice(k, 1)[0]; };
      let best = sign > 0 ? -0.2 : 0;
      m.bfs.forEach((b, i) => {
        if (i === at || noUnitsHere(s, i)) return;
        const t = clone(m), u = take(t, f.p); if (!u) return;
        if (f.p === me) { // my unit goes and attacks / conquers: worth it for one that couldn't move there by itself this turn
          if (at == null && !c.ex) return;
          if (e.buffFirst && !c.buff) u.m++;
          t.base[me].push({ ...u, ready: true }); applyMoves(t, me, [{ iid: id, to: i }]);
          best = Math.max(best, 0.3 * (evaluate(t, me) - evaluate(m, me)));
        } else if (b.u[me].length) { // an enemy unit dragged where my units are: the fight they win
          t.bfs[i].u[op].push(u);
          best = Math.max(best, fightValue(t, i, op, me) - (b.ctrl === me ? 4 : 0));
        }
      });
      return f.p === me && at == null && !c.ex ? 0.3 : best; // a ready unit in base attacks anyway: the buff only
    }
    case 'assault': { // K'Sante, before the attack: a ready unit of mine with [Shield] hits as hard
      if (s.showdown || e.n !== 'shield') break;
      const sh = G.kwOf(s, c).shield + (c.ts || 0);
      return sign < 0 && !c.ex && sh > 0 ? 0.4 + 0.6 * sh : -0.2;
    }
    case 'attachMark': { // Jax: the detached Equipment (marked first) onto my unit, a ready one first
      const g = sim.mark && G.find(s, sim.mark); if (!g || sign > 0) return -1;
      return 0.8 + 0.8 * (G.cd(s, g.c).might || 0) + (c.ex ? 0 : 0.4);
    }
    case 'kwTurn': { // Miss Fortune: [Ganking] for a ready unit of mine at a battlefield that can take the other one
      if (sign > 0 || s.showdown || f.zone !== 'bf' || c.ex || c.tg || G.kwOf(s, c).ganking) return -0.3;
      const op = other(me);
      return s.bfs.some((b, i) => i !== f.bf && !noUnitsHere(s, i) && b.ctrl !== me && mightAt(s, i, op) < G.hp(s, c)) ? 2.5 : 0;
    }
    case 'stunOrKill': if (c.st) { sim.gone.add(id); return sign * w; } return sign * 0.3; // Solari Chief
    case 'alpha': { // Alpha Strike: my unit's Might split among enemy units at battlefields, the cheapest kills first
      if (sign > 0) return -1;
      let m = G.hp(s, c), v = 0;
      const en = s.bfs.flatMap(b => b.units[other(me)]).filter(u => isUnit(s, u) && !sim.gone.has(u.iid)).map(u => ({ u, left: G.lethal(s, u) - (u.dmg || 0) })).sort((a, b) => a.left - b.left);
      for (const x of en) if (x.left <= m) { m -= x.left; v += worth(s, x.u); sim.gone.add(x.u.iid); }
      return v;
    }
    case 'duel': {
      const a = sim.mark && G.find(s, sim.mark); if (!a) return -1;
      let v = 0;
      if (G.hp(s, a.c) >= left) { sim.gone.add(id); v += sign * w; }
      if (G.hp(s, c) >= G.lethal(s, a.c) - (a.c.dmg || 0)) v -= worth(s, a.c) * (a.p === me ? 1 : -1);
      return v;
    }
  }
  if (e.op === 'might' && typeof e.n === 'number' && e.n < 0) return 0.05 * sign; // -N Might (Blastcone Fae): an enemy unit, not mine
  return COMBAT_OPS.includes(e.op) ? 0.05 * -sign : 0; // combat tricks: kept for showdowns
}
// value of an untargeted effect
function kindValue(s, me, e) {
  const op = other(me), mine = e.who !== 'opp', P = mine ? me : op, sg = mine ? 1 : -1;
  const z = s.players[P].zones;
  switch (e.kind) {
    // "you may ...": worth its best branch (or nothing), minus what it costs; "ai: false" choices are always declined
    case 'may': {
      if (e.ai === false) return 0;
      const pay = e.pay ? 0.5 * ((e.pay.e || 0) + (e.pay.p || []).length) : 0;
      return Math.max(0, fxValue(s, me, e.fx || [], e.src) - pay, e.elseFx ? fxValue(s, me, e.elseFx, e.src) : 0);
    }
    case 'readyRunes': return 0.5 * (e.n || 1);
    case 'extraTurn': return 8;
    case 'mode': return sg * 1.8 * (e.n || 1);
    case 'readyAny': return sg * 0.6 * e.n;
    case 'draw': return sg * 1.5 * (e.n + (e.per === 'bfCtrl' ? s.bfs.filter(b => b.ctrl === P).length : e.per === 'mighty' ? unitsAll(s, P).filter(c => G.hp(s, c) >= 5).length : 0));
    case 'discard': { // the worst cards go: one I can't pay for a long time costs little (Zed's discard / draw)
      const runes = s.players[P].zones.runes.length, dead = mine ? z.hand.filter(c => (G.cd(s, c).energy || 0) > runes + 3).length : 0; // (their hand is hidden)
      return -sg * (Math.min(e.n, dead) * 0.4 + Math.max(0, Math.min(e.n, z.hand.length) - dead) * 1.1);
    }
    // Sabotage-like: the opponent reveals and loses a card I choose (worth a card when their hand isn't empty)
    case 'reveal': return e.who === 'opp' && z.hand.length ? 1.6 : 0.3; // a card for a card, and their whole hand seen
    case 'pick': { // look at the top / dig in the trash and take a card into my hand
      if (e.from === 'oppHand') { const oh = s.players[G.other(P)].zones.hand.filter(c => !((e.filter || {}).notTypes || []).includes(G.cd(s, c).type)); return sg * (oh.length ? 1.6 : 0.3); } // Sabotage, Mindsplitter
      if (!mine || e.then !== 'hand') return 0.3;
      if (e.from === 'top') return 1.4;
      const pool = (e.from === 'trash' ? z.trash : e.from === 'banish' ? z.banish : []).filter(c => !(e.filter || {}).hidden || R.kw(G.cd(s, c).text).hidden);
      return pool.length ? 1.3 : 0;
    }
    case 'sacrifice': { const us = unitsAll(s, P); return us.length ? -sg * (1 + Math.min(...us.map(c => worth(s, c)))) : 0; }
    case 'token': return e.n * (e.name === 'Mech' ? 3 : e.name === 'Sand Soldier' ? 2 : e.name === 'Gold' ? 1 : 1.3) + (e.ready ? 0.5 : 0);
    case 'channel': return e.n * (s.players[me].zones.runes.length < 9 ? 1.4 : 0.3);
    case 'xp': return 0.3 * e.n;
    case 'predict': return 0.3;
    case 'buff': return 1.2;
    case 'readyAll': return unitsAll(s, me).filter(c => c.ex).length * 1.2;
    case 'exhaustAll': return -unitsAll(s, me).filter(c => !c.ex).length;
    case 'allMight': return 0.2 * unitsAll(s, me).length;
    case 'killGearAll': return 2 * (s.players[op].zones.base.filter(c => G.cd(s, c).type === 'Gear').length - s.players[me].zones.base.filter(c => G.cd(s, c).type === 'Gear').length);
    case 'wheel': return 1.4 * (s.players[op].zones.hand.length - s.players[me].zones.hand.length + 1);
    case 'wipe': return unitsAll(s, op).reduce((t, c) => t + worth(s, c), 0) - unitsAll(s, me).reduce((t, c) => t + worth(s, c), 0);
    case 'aoeAll': {
      let v = 0;
      for (const p of e.side === 'enemy' ? [op] : [me, op]) {
        const list = e.scope === 'base' ? s.players[p].zones.base : e.scope === 'combat' ? [] : s.bfs.flatMap(b => b.units[p]);
        for (const c of list.filter(c => isUnit(s, c))) if (G.lethal(s, c) - (c.dmg || 0) <= e.n) v += (p === me ? -1 : 1) * worth(s, c);
      }
      return v;
    }
    case 'bulletTime': { // pay X to deal X to every enemy unit at a battlefield: the best battlefield, X the most I can pay
      const can = G.runesOf(s, me).length - 1;
      let best = 0;
      s.bfs.forEach((b, i) => {
        const en = b.units[op].filter(c => isUnit(s, c)).map(c => ({ c, left: G.lethal(s, c) - (c.dmg || 0) }));
        if (!en.length) return;
        const x = Math.min(can, Math.max(...en.map(u => u.left)));
        const v = en.filter(u => u.left <= x).reduce((t, u) => t + worth(s, u.c), 0) - 0.5 * x;
        if (v > best) { best = v; e.bestBf = i; }
      });
      return best;
    }
    case 'aoe': { let best = 0; s.bfs.forEach((b, i) => { const v = b.units[op].filter(c => G.lethal(s, c) - (c.dmg || 0) <= e.n).reduce((t, c) => t + worth(s, c), 0); if (v > best) { best = v; e.bestBf = i; } }); return best; }
    case 'counter': return -2;
  }
  return 0;
}
// value of a list of effects, each targeted one on its best target (no targets declared: a later prompt asks)
function fxValue(s, me, fx, src) {
  let v = 0;
  for (const f of fx) {
    const e = { ...f, src };
    if (e.kind !== 'target') { v += kindValue(s, me, e); continue; }
    let best = null;
    for (const id of G.candidates(s, me, e)) { const tv = tvMain(s, me, e, id, { dmg: new Map(), gone: new Set(), mark: null }); if (best == null || tv > best) best = tv; }
    v += best || 0;
  }
  return v;
}
// Plan a card's play effects for `me`: total value, the targets to declare, the battlefield to name.
// 'at the same location' effects: plan once per location and keep the best
function fxPlan(s, me, d, src, loc) {
  const fx = R.playFx(d, { legion: (s.played && s.played[me]) > 0, xp: s.players[me].xp || 0 });
  if (loc === undefined && fx.some(e => e.sameLoc)) {
    const at = id => { const f = G.find(s, id); return f && (f.zone === 'bf' ? 'bf' + f.bf : 'base:' + f.p); };
    const locs = [...new Set(G.candidates(s, me, { ...fx.find(e => e.sameLoc), src }).map(at))];
    return locs.map(l => fxPlan(s, me, d, src, l)).sort((a, b) => b.v - a.v)[0] || fxPlan(s, me, d, src, null);
  }
  const sim = { dmg: new Map(), gone: new Set(), mark: null }, targets = [];
  let v = 0, bf, dfl = 0;
  // [Deflect] targets cost extra Power: only the ones I can still pay for, and they count as a cost
  const dc = id => G.deflectCost(s, me, id, src), canPay = n => !!R.planCost(G.runesOf(s, me), G.poolFor(s, me, d.type), R.sumCost(R.cardCost(d), { e: 0, p: Array(n).fill(null) }));
  const copy = x => ({ dmg: new Map(x.dmg), gone: new Set(x.gone), mark: x.mark });
  for (let i = 0; i < fx.length; i++) {
    const e = { ...fx[i], src };
    if (e.kind !== 'target') { v += kindValue(s, me, e); if (e.bestBf != null) bf = e.bestBf; continue; }
    let opts = G.candidates(s, me, e).filter(id => ((e.op === 'dmg' && !e.distinct) || !targets.includes(id)) && (!dc(id) || targets.includes(id) || canPay(dfl + dc(id))));
    const locOf = id => { const f = G.find(s, id); return f && (f.zone === 'bf' ? 'bf' + f.bf : 'base:' + f.p); };
    if (e.sameLoc && (loc || targets.length)) opts = opts.filter(id => locOf(id) === (loc || locOf(targets[0])));
    if (e.op === 'mark' && fx[i + 1] && (['duel', 'swap', 'attachMark'].includes(fx[i + 1].op) || fx[i + 1].lessThanMark)) { // choose the pair together
      let best = null;
      for (const a of opts) for (const b of G.candidates(s, me, { ...fx[i + 1], src, lessThanMark: false })) {
        if (a === b) continue;
        if (fx[i + 1].lessThanMark && G.hp(s, G.find(s, b).c) >= G.hp(s, G.find(s, a).c)) continue; // Public Execution: less Might than mine
        const sm = copy(sim); sm.mark = a;
        if (dc(b) && !canPay(dfl + dc(b))) continue;
        const tv = tvMain(s, me, fx[i + 1], b, sm) - 1.2 * dc(b);
        if (!best || tv > best.v) best = { v: tv, ids: [a, b], sm };
      }
      i++;
      if (!best) continue;
      v += best.v; for (const id of best.ids) if (!targets.includes(id)) dfl += dc(id); targets.push(...best.ids); Object.assign(sim, best.sm);
      continue;
    }
    let best = null;
    for (const id of opts) { const sm = copy(sim); const tv = tvMain(s, me, e, id, sm) - (targets.includes(id) ? 0 : 1.2 * dc(id)); if (!best || tv > best.v) best = { v: tv, id, sm }; }
    if (!best || (best.v < 0 && e.opt)) continue;
    v += best.v; if (!targets.includes(best.id)) dfl += dc(best.id); targets.push(best.id); Object.assign(sim, best.sm);
  }
  return { v, targets, bf, fx };
}
// static value of a unit's body
function bodyValue(d) {
  const k = R.kw(d.text);
  return (d.might || 0) + ew('uv_kw') * (k.assault + k.shield) + (k.tank ? ew('uv_tank') : 0) + (k.ganking ? ew('bv_gank') : 0) + (d.supertype === 'Champion' ? ew('uv_champ') : 0) + (R.entersReady(d) ? ew('uv_ready') : 0) + (k.deathDraw ? 1 : 0) + 0.3;
}
const afford = (s, me, list) => { // can this sequence of cards be paid from runes + pool?
  const runes = G.runesOf(s, me).map(r => ({ ...r })), pool = { ...(s.players[me].pool || { e: 0, p: [] }) };
  pool.p = (pool.p || []).slice();
  for (const d of list) {
    const plan = R.planCost(runes, pool, d.cost || G.costNow(s, me, d));
    if (!plan) return false;
    for (const r of runes) if (plan.ex.includes(r.iid)) r.ex = true;
    for (const id of plan.rc) runes.splice(runes.findIndex(r => r.iid === id), 1);
    pool.e -= plan.usedE; pool.p = pool.p.filter((_, i) => !plan.usedP.includes(i));
  }
  return true;
};
// Main phase for normal / hard: every castable card is valued (body + play effects with their best targets);
// the best affordable set is chosen, keeping mana for a reaction when that costs little. One card per call.
// units whose effect needs a battlefield ("play me to a battlefield", "while I'm at a battlefield", tokens "here"):
// Blitzcrank, Astral Heron, Vex, Royal Guard... They are played onto a battlefield I control, after conquering one
const BF_UNIT = /When you play me to a battlefield|If you play me to a battlefield|(?:if|while) I'm at a battlefield|When you play me, (?:play|give|deal|stun|move)[^.]* here\b/i;
const bfUnit = d => d.type === 'Unit' && BF_UNIT.test((d.text || '').replace(/\([^)]*\)/g, ''));
const heldBfs = (s, me) => s.bfs.map((b, i) => i).filter(i => s.bfs[i].ctrl === me && !noUnitsHere(s, i));
// room for one more face-down card (game.js 'hide': Bandle Tree holds two, a Bushwhack Trap there one more)
const hideRoom = (s, me, i) => (s.bfs[i].hidden || []).length < (s.bfs[i].card && G.cd(s, s.bfs[i].card).name === 'Bandle Tree' ? 2 : 1)
  + ((s.bfs[i].gear || {})[me] || []).filter(g => G.cd(s, g).name === 'Bushwhack Trap').length;
function phaseMain(s, me, level, post) {
  const z = s.players[me].zones, op = other(me);
  const cands = [], FREE = { e: 0, p: [] };
  const sabo = i => s.bfs[i].units[op].some(u => G.cd(s, u).name === 'Noxus Saboteur'); // "Your opponents' [Hidden] cards can't be revealed here"
  const hiddenMine = s.bfs.flatMap((b, i) => (b.hidden || []).filter(c => c.owner === me && s.turn > (c.hidT || 0) && !sabo(i) && !(noUnitsHere(s, i) && G.cd(s, c).type === 'Unit')).map(c => ({ c, i })));
  const hidFree = s.bfs.map((b, i) => i).filter(i => s.bfs[i].ctrl === me && hideRoom(s, me, i) && !noUnitsHere(s, i));
  for (const c of [...z.hand, ...z.champion, ...hiddenMine.map(x => x.c), ...z.banish.filter(x => x.anvil === me)]) { // Runeblade Anvil, Akali: banished cards I may play
    const d = G.cd(s, c), fromHid = hiddenMine.some(x => x.c === c);
    if (!['Unit', 'Gear', 'Spell'].includes(d.type) || noPlay(s, me, d, fromHid ? null : c)) continue;
    if (d.name === 'Perched Grimwyrm' && grimBf(s, me) == null) continue; // only to a battlefield conquered this turn
    if (d.name === 'Glowstone') continue; // explodes on my own units unless given away the same turn: not played by the AI
    if (d.type === 'Spell' && !R.playFx(d).length) continue; // effect not understood: not cast
    if (d.type === 'Spell' && PLAN.noSpell) continue;
    const plan = fxPlan(s, me, d, c.iid);
    let v = plan.v;
    // [Ambush] (Rengar...): never wasted in base while the opponent has units; kept to jump into a showdown,
    // or played straight onto an enemy battlefield when the card allows it and the fight is won
    // (only while I have units at a battlefield: [Ambush] can't be played anywhere else, it would rot in hand)
    if (d.type === 'Unit' && !fromHid && level !== 'easy' && R.kw(d.text).ambush && unitsAll(s, op).length && enemyBfPlay(s, me, c) == null
      && s.bfs.some((b, i) => !noUnitsHere(s, i) && b.units[me].some(u => isUnit(s, u)))) continue;
    // battlefield units (Blitzcrank, Astral Heron, Marai...) are never wasted in base: they wait in hand until I hold
    // a battlefield (units are played to the base or to a battlefield I control)
    if (bfUnit(d) && !fromHid && level !== 'easy' && !heldBfs(s, me).length) continue;
    if (d.type === 'Unit') v += bodyValue(d);
    else if (d.type === 'Gear') v += 0.6 + (d.might || 0) * (unitsAll(s, me).length ? 0.5 : 0.2);
    else {
      const k = R.kw(d.text);
      // a combat trick is kept for a showdown only if it can be played there ([Action] / [Reaction]): Rampage can't
      if ((k.reaction || k.action) && plan.fx.every(e => e.kind === 'target' && COMBAT_OPS.includes(e.op))) continue;
      if ((k.reaction || k.action) && plan.fx.some(e => e.kind === 'target' && COMBAT_OPS.includes(e.op))) v -= 1.5;
      // a spell costs a card and its runes: no removal on chaff, no two cards to kill one unit
      if (plan.fx.some(e => e.kind === 'target' && e.side !== 'friendly')) v -= w(level, 'remPen') + 0.12 * ((d.energy || 0) + (d.power || 0));
      if (v < w(level, 'play')) continue;
    }
    cands.push({ c, d, v, plan, fromHid, cost: fromHid ? FREE : G.costNow(s, me, d), pri: d.type === 'Spell' && plan.targets.some(id => { const f = G.find(s, id); return f && f.p === op; }) ? 0 : d.type === 'Unit' ? 1 : 2 });
  }
  // [Flow] cards (and Undying Legion with [Legion]) are played again from the trash for their Flow cost
  if (level !== 'easy') for (const c of z.trash) {
    const d = G.cd(s, c), legion = (s.played && s.played[me]) > 0;
    const cost = d.name === 'Undying Legion' ? (legion ? { e: 3, p: [['Fury']] } : null) : /\[Flow\]/.test(d.text || '') ? R.kwCost(d.text, 'Flow') : null;
    if (!cost || !['Unit', 'Spell', 'Gear'].includes(d.type) || noPlay(s, me, d, c) || (d.type === 'Spell' && !R.playFx(d).length)) continue;
    const plan = fxPlan(s, me, d, c.iid);
    if (plan.v < w(level, 'play')) continue;
    cands.push({ c, d, v: plan.v, plan, flow: true, cost, pri: d.type === 'Unit' ? 1 : 2 });
  }
  // [Hidden]: put it face down now for 1 Power, play it later for free as a Reaction
  if (hidFree.length && level !== 'easy') for (const c of z.hand) {
    const d = G.cd(s, c); if (!R.kw(d.text).hidden) continue;
    const v = w(level, 'trap') + 0.5 * (d.type === 'Unit' ? bodyValue(d) : Math.max(1.5, fxPlan(s, me, d, c.iid).v)); // the pro likes its traps
    cands.push({ c, d, v, plan: { targets: [] }, cost: { e: 0, p: [null] }, hide: hidFree[0], pri: 3 });
  }
  // activated abilities (exhausting a ready unit costs it its attack this turn)
  for (const x of myAbilities(s, me)) {
    const plan = fxPlan(s, me, x.d, x.c.iid);
    if ((x.ab.reaction || x.ab.action) && plan.fx.every(e => e.kind === 'target' && COMBAT_OPS.includes(e.op))) continue; // usable in a showdown: kept for it
    let v = plan.v - (x.ab.kill ? worth(s, x.c) : 0) - (x.owner.type === 'Unit' ? 1.5 : 0);
    if (v < (hardish(level) ? 1 : 1.3)) continue;
    cands.push({ c: x.c, d: x.d, v, plan, cost: x.ab.cost, ability: x.ab.i, pri: 2 });
  }
  if (!cands.length) return [];
  // a reaction worth holding (counter or combat trick) when the opponent has units or cards in hand
  const quick = z.hand.map(c => G.cd(s, c)).filter(d => d.type === 'Spell' && R.playFx(d).length && (R.kw(d.text).reaction || (hardish(level) && R.kw(d.text).action && R.playFx(d).some(e => e.kind === 'target' && COMBAT_OPS.includes(e.op)))));
  // the pro plays like a human who keeps tricks up: the runes for its two cheapest tricks, unless that costs too much
  const quickS = quick.sort((a, b) => (a.energy || 0) - (b.energy || 0)), engaged = unitsAll(s, op).length || s.players[op].zones.hand.length;
  const reserve = engaged && quick.length ? quickS[0] : null, reserve2 = engaged && level === 'pro' && quick.length > 1 ? quickS.slice(0, 2) : null;
  const list = cands.sort((a, b) => b.v - a.v).slice(0, 10);
  const best = keep => {
    let r = { v: 0, set: [] };
    for (let mask = 1; mask < 1 << list.length; mask++) {
      const set = list.filter((_, i) => mask & (1 << i));
      const v = set.reduce((a, x) => a + x.v, 0);
      if (v <= r.v || new Set(set.map(x => x.c.iid)).size < set.length || set.filter(x => x.hide != null).length > 1) continue;
      if (afford(s, me, [...set, ...(keep ? [].concat(keep) : [])])) r = { v, set };
    }
    return r;
  };
  let pick = best(null);
  // (one trick kept even at some cost; a second one only when it costs almost nothing: measured, more loses tempo)
  // opponent two points from the win while I hold a battlefield: one unanswered attack ends the game, the trick matters more
  const lethal = s.players[op].score >= s.winScore - 2 && s.bfs.some(b => b.ctrl === me);
  const margin = w(level, 'margin') * (lethal ? w(level, 'marginLethal') : 1), kept2 = reserve2 && !list.some(x => reserve2.includes(x.d)) ? best(reserve2) : null;
  if (kept2 && pick.v - kept2.v < 0.6) pick = kept2;
  else if (reserve && !list.some(x => x.d === reserve)) { const kept = best(reserve); if (pick.v - kept.v < margin) pick = kept; }
  // legend / unit [Add] abilities (Darius, Kai'Sa, Ornn, Mordekaiser...): used when the extra resource lets me play more
  if (level !== 'easy') for (const x of manaAbilities(s, me)) {
    const pl = s.players[me], pool0 = pl.pool;
    pl.pool = { ...(pool0 || { e: 0, p: [] }), e: ((pool0 || {}).e || 0) + x.add.e, p: [...((pool0 || {}).p || []), ...x.add.p.map(() => 'any')] };
    const more = best(reserve && !list.some(y => y.d === reserve) ? reserve : null);
    pl.pool = pool0;
    const extra = more.set.filter(y => !pick.set.includes(y));
    if (more.v > pick.v + 0.5 && extra.every(y => !x.only || x.only.includes(y.d.type))) return [{ type: 'activate', iid: x.c.iid, k: x.ab.i }];
  }
  if (!pick.set.length) return [];
  const first = pick.set.sort((a, b) => a.pri - b.pri || (b.d.energy || 0) - (a.d.energy || 0))[0];
  if (level !== 'pro' || SIM) return actOf(first);
  // pro: the heuristic's card, the other good cards and "go to combat now", each played out on guessed copies
  const alts = [actOf(first), ...list.filter(y => y !== first && afford(s, me, [y])).slice(0, 5).map(actOf), []];
  // the same unit the other way: in base rather than on the battlefield, or the reverse (the look-ahead decides)
  const f0 = alts[0][0], held = heldBfs(s, me);
  if (f0 && f0.type === 'play' && first.d.type === 'Unit' && !first.fromHid && !bfUnit(first.d) && held.length && !(f0.to && !held.includes(f0.to.bf))) {
    const { to, ...rest } = f0;
    alts.splice(1, 0, [to ? rest : { ...f0, to: { bf: held[0] } }]);
  }
  return proMain(s, me, alts);
  function actOf(x) {
    if (x.hide != null) return [{ type: 'hide', iid: x.c.iid, bf: x.hide }];
    if (x.ability != null) return [{ type: 'activate', iid: x.c.iid, k: x.ability, targets: x.plan.targets, ...(x.plan.bf != null ? { bf: x.plan.bf } : {}) }];
    const act = { type: 'play', iid: x.c.iid, targets: x.plan.targets };
    if (x.flow) act.flow = true;
    if (x.plan.bf != null) act.bf = x.plan.bf;
    const eb = x.d.type === 'Unit' && !x.fromHid ? enemyBfPlay(s, me, x.c) : null; // a hidden card is played where it lies
    if (eb != null) act.to = { bf: eb };
    if (x.d.name === 'Perched Grimwyrm' && grimBf(s, me) != null) act.to = { bf: grimBf(s, me) };
    // an open battlefield (Sai Scout, Sneaky Deckhand, Miss Fortune, Buccaneer): played there, it conquers it at once
    if (act.to == null && x.d.type === 'Unit' && !x.fromHid && (R.kw(x.d.text).toOpenBf || unitsAll(s, me).some(u => G.cd(s, u).name === 'Miss Fortune, Buccaneer'))) {
      const ob = s.bfs.findIndex((b, i) => b.ctrl == null && !b.units.p1.length && !b.units.p2.length && !noUnitsHere(s, i));
      if (ob >= 0) act.to = { bf: ob };
    }
    // where the unit lands: straight onto a battlefield I hold (battlefield units, Riven, [Ganking], a threatened
    // battlefield) or in base
    const dep = act.to == null && x.hide == null && !x.fromHid ? deployBf(s, me, x.c, x.d, level) : null;
    if (dep != null) act.to = { bf: dep };
    // enters ready there (Riven), or stunned and stuck this turn (an enemy Vex, Apathetic at a battlefield): Accelerate is wasted
    const riven = (dep != null && legendName(s, me) === 'Riven, The Exile') || s.bfs.some(b => b.units[op].some(u => G.cd(s, u).name === 'Vex, Apathetic'));
    if (x.d.type === 'Unit' && x.cost !== FREE && R.kw(x.d.text).accelerate && !riven) act.accel = afford(s, me, [{ ...x.d, energy: (x.d.energy || 0) + 1, power: (x.d.power || 0) + 1 }]);
    else if (riven && R.kw(x.d.text).accelerate) act.accel = false;
    return [act];
  }
}

const legendName = (s, p) => { const l = s.players[p].zones.legend[0]; return l ? G.cd(s, l).name : ''; };
const mightAt = (s, i, p) => s.bfs[i].units[p].reduce((t, u) => t + (isUnit(s, u) ? G.hp(s, u) : 0), 0);
// A pro doesn't drop every unit in base and walk it over: it lands units straight on the battlefields it holds when
// that is where they matter. Battlefield units (Blitzcrank, Heron) always; with Riven every unit (it enters ready);
// a [Ganking] unit (it can still go to the other battlefield); otherwise the held battlefield the enemy can take
// next turn (their units in base could beat mine there). The rest stays in base, free to attack anywhere.
function deployBf(s, me, c, d, level) {
  if (level === 'easy' || d.type !== 'Unit') return null;
  const held = heldBfs(s, me); if (!held.length) return null;
  const op = other(me), k = R.kw(d.text);
  const reach = s.players[op].zones.base.filter(u => isUnit(s, u)).reduce((t, u) => t + G.hp(s, u), 0);
  const need = i => reach - mightAt(s, i, me); // >= 0: they can take it
  const order = held.slice().sort((a, b) => need(b) - need(a));
  if (bfUnit(d) || k.ganking || legendName(s, me) === 'Riven, The Exile') return order[0];
  // legends that score on holding (Vex, Poppy, Renata, Ivern, LeBlanc...): their battlefields are defended earlier
  const holdLegend = /When you (?:or an ally )?(?:conquer or )?hold/i.test((s.players[me].zones.legend[0] ? G.cd(s, s.players[me].zones.legend[0]).text : '') || '');
  return reach > 0 && need(order[0]) >= (holdLegend ? -2 : 0) ? order[0] : null;
}
const grimBf = (s, me) => { const ct = (s.conqT || {})[me]; const b = ct && ct.turn === s.turn ? ct.list.find(i => s.bfs[i] && s.bfs[i].ctrl === me) : undefined; return b == null ? null : b; };
// a unit that may be played onto a battlefield held by enemy units (Rengar, Trophy Hunter): the best such fight it wins
function enemyBfPlay(s, me, c) {
  if (!R.kw(G.cd(s, c).text).toEnemyBf) return null;
  const op = other(me), m = model(s, me);
  let best = null;
  s.bfs.forEach((b, i) => {
    if (!b.units[op].length || b.units[me].length || noUnitsHere(s, i)) return;
    const t = clone(m); t.bfs[i].u[me].push(unitOf(s, c, me));
    const v = fightValue(t, i, me, me);
    if (v > 2 && (!best || v > best.v)) best = { v, i };
  });
  return best ? best.i : null;
}

/* ---------------- driver ---------------- */
// Returns the next action for `me`, or null when it is not the AI's move.
function pregame(s, me, level) {
  if (s.stage === 'bf' && !s.bfPick[me]) { const o = s.bfOpts[me]; return { type: 'chooseBf', cid: o[rnd(o.length)] }; }
  if (s.stage === 'dice' && s.dice.chooser) return s.dice.chooser === me && !s.first ? { type: 'chooseFirst', first: true } : null; // BO3: starting is the edge
  if (s.stage === 'dice' && s.dice.caller === me) return s.dice.call ? null : { type: 'callParity', parity: Math.random() < 0.5 ? 'pair' : 'impair' };
  if (s.stage === 'mulligan' && !s.players[me].mullDone) return { type: 'mulligan', iids: mullPick(s, me, level) };
  return null;
}

// Answer a prompt aimed at the AI: discard the least useful cards / lose the weakest unit.
function answer(s, me, level) {
  const q = s.pending;
  if (q.kind === 'assign') { // combat damage: the set of enemy units worth the most that the damage can kill
    if (level === 'easy') return { type: 'resolve', iids: [] };
    const ids = q.opts.filter(id => q.need[id] > 0), grp = id => (q.tank.includes(id) ? 0 : q.backline.includes(id) ? 2 : 1);
    let best = { v: -1, ids: [] };
    for (let m = 1; m < 1 << Math.min(ids.length, 10); m++) { // a set is reachable if every unit of a lower group dies too
      const set = ids.filter((id, i) => m >> i & 1), cost = set.reduce((t, id) => t + q.need[id], 0), top = Math.max(...set.map(grp));
      if (cost > q.n || ids.some(id => grp(id) < top && !set.includes(id))) continue;
      const v = set.reduce((t, id) => { const f = G.find(s, id); return t + (f ? worth(s, f.c) : 0); }, 0);
      if (v > best.v) best = { v, ids: set };
    }
    return { type: 'resolve', iids: best.ids };
  }
  if (q.kind === 'confirm') {
    // [Weaponmaster]: no rune spent equipping a unit that can't act this turn (and can be removed before it does)
    const eq = q.fx && (q.fx.fx || []).some(e => e.kind === 'equipBest'), u = eq && q.fx.src && G.find(s, q.fx.src);
    // ... unless it is free (Equip cost minus 1 Power: an Azir Sand Soldier) with an Equipment not on another unit
    if (eq && level !== 'easy' && u) {
      const pl = s.players[me], spare = pl.zones.base.filter(g => !g.att && G.cd(s, g).type === 'Gear' && /\[Equip\]/.test(G.cd(s, g).text || ''));
      const cost = g => { const c = R.kwCost(G.cd(s, g).text, 'Equip') || { e: 0, p: [] }; return { e: c.e, p: c.p.slice(1) }; };
      const free = spare.some(g => { const c = cost(g); return !c.e && !c.p.length; });
      const ok = spare.some(g => R.planCost(G.runesOf(s, me), pl.pool || { e: 0, p: [] }, cost(g)));
      return { type: 'resolve', yes: free || (ok && !u.c.ex) };
    }
    // "you may (pay X to) ...": yes when that branch is worth more than its cost / the other branch
    const f = q.fx;
    // (only effects the AI can value: an unknown one is taken, as before)
    const known = e => (e.kind === 'target' ? ['dmg', 'kill', 'stun', 'stunOrKill', 'hand', 'deck', 'recall'].includes(e.op) : ['draw', 'discard', 'token', 'channel', 'buff', 'readyRunes'].includes(e.kind));
    if (f && f.kind === 'may' && q.ai !== false && level !== 'easy' && [...(f.fx || []), ...(f.elseFx || [])].every(known)) {
      const yes = fxValue(s, me, f.fx || [], f.src) - (f.pay ? 0.5 * ((f.pay.e || 0) + (f.pay.p || []).length) : 0);
      return { type: 'resolve', yes: yes > (f.elseFx ? fxValue(s, me, f.elseFx, f.src) : 0) - 0.2 };
    }
    return { type: 'resolve', yes: q.ai !== false };
  }
  if (q.kind === 'mode') { // value each option: a kill > a card > a body > a buff
    const val = o => q.fx.opts[o.i].fx.reduce((t, e) => t + (e.kind === 'draw' ? 1.5 * e.n : e.kind === 'token' ? 0.8 * e.n : e.kind === 'pick' ? 1.3
      : e.kind === 'target' && e.op === 'dmg' ? (G.candidates(s, me, { ...e, src: q.fx.src }).some(id => { const f = G.find(s, id); return f && f.p !== me && G.lethal(s, f.c) - (f.c.dmg || 0) <= e.n; }) ? 4 : 0.6)
      : e.kind === 'target' && e.op === 'might' ? (e.n < 0 ? (s.showdown ? 2.5 : 1) : s.showdown ? 1.5 : 0.4) : 0.5), 0);
    return { type: 'resolve', modes: q.opts.map(o => ({ i: o.i, v: val(o) })).sort((a, b) => b.v - a.v).slice(0, q.n).map(o => o.i) };
  } // battlefield "you may": take it
  if (q.kind === 'pick') {
    const cs = q.cards.map(id => (G.find(s, id) || {}).c).filter(Boolean);
    const cost = c => (G.cd(s, c).energy || 0) + (G.cd(s, c).power || 0);
    if (q.from === 'oppHand' && q.fx.then === 'oppPlayStun') { const w = cs.sort((a, b) => (G.cd(s, a).might || 0) - (G.cd(s, b).might || 0))[0]; return { type: 'resolve', iids: w ? [w.iid] : [] }; } // Bone Skewer: their weakest unit, played stunned
    if (q.from === 'oppHand') { const best = cs.sort((a, b) => cost(b) - cost(a))[0]; return { type: 'resolve', iids: best ? [best.iid] : [] }; } // Sabotage, Mindsplitter: their most expensive card
    // a spell cast from the trash (Fizz, Kai'Sa...): the one whose effects are worth the most right now, never one
    // that would only hurt my own units (a forced target on my unit, a bounce of my unit...)
    const val = c => { const d = G.cd(s, c); return d.type === 'Spell' && level !== 'easy' ? fxPlan(s, me, d, c.iid).v + 0.05 * cost(c) : cost(c); };
    const best = cs.map(c => ({ c, v: val(c) })).sort((a, b) => b.v - a.v)[0];
    return { type: 'resolve', iids: best && (best.v > 0 || G.cd(s, best.c).type !== 'Spell') ? [best.c.iid] : [] };
  }
  if (q.kind === 'discard') {
    const runes = s.players[me].zones.runes.length;
    const worth = c => {
      const d = G.cd(s, c);
      if (level === 'easy') return Math.random();
      let v = d.type === 'Unit' ? unitValue(d) : d.type === 'Spell' ? (R.spellFx(d.text) ? 3 : 1) : 1.5;
      if ((d.energy || 0) > runes + 2) v -= 2; // far from castable
      return v;
    };
    const ids = s.players[me].zones.hand.slice().sort((a, b) => worth(a) - worth(b)).slice(0, q.n).map(c => c.iid);
    return { type: 'resolve', iids: ids };
  }
  if (q.kind === 'predict') { // recycle cards far from castable
    const runes = s.players[me].zones.runes.length;
    const ids = level === 'easy' ? [] : q.cards.filter(id => { const c = s.players[me].zones.main.find(x => x.iid === id); return c && (G.cd(s, c).energy || 0) > runes + 2; });
    return { type: 'resolve', iids: ids };
  }
  if (q.kind === 'bf' && ['stareDown', 'boneSkewer'].includes(q.fx.kind)) { // Stare Down: the most enemy Might sent home; Bone Skewer: where my units are strongest
    const m = s.fxMark && G.find(s, s.fxMark), lim = m ? G.hp(s, m.c) : 0, op = other(me);
    const v = i => q.fx.kind === 'stareDown' ? s.bfs[i].units[op].filter(u => G.cd(s, u).type === 'Unit' && G.hp(s, u) < lim).reduce((t, u) => t + G.hp(s, u) + 1, 0) : s.bfs[i].units[me].reduce((t, u) => t + G.hp(s, u), 0);
    return { type: 'resolve', bf: q.opts.slice().sort((a, b) => v(b) - v(a))[0] };
  }
  if (q.kind === 'bf' && q.opts.includes('base')) return { type: 'resolve', bf: 'base' }; // Charm: the enemy unit leaves the battlefield
  if (q.kind === 'bf' && q.fx.kind !== 'aoe') { // where a unit goes / a battlefield buff applies
    const sd = s.showdown, op = other(me);
    const score = i => { const b = s.bfs[i]; return (sd && sd.bf === i ? 6 : 0) + (!b.units[op].length && b.ctrl !== me ? 4 : 0) + (q.fx.kind === 'bfBuff' ? b.units[me].length + b.units[op].length : 0) - (b.units[op].length > b.units[me].length + 1 ? 2 : 0); };
    return { type: 'resolve', bf: level === 'easy' ? q.opts[rnd(q.opts.length)] : q.opts.slice().sort((a, b) => score(b) - score(a))[0] };
  }
  if (q.kind === 'bf') { // the battlefield where the damage kills the most Might
    const val = i => s.bfs[i].units[other(me)].filter(c => G.hp(s, c) - (c.dmg || 0) <= q.fx.n).reduce((t, c) => t + G.hp(s, c), 0);
    const pick = level === 'easy' ? q.opts[rnd(q.opts.length)] : q.opts.slice().sort((a, b) => val(b) - val(a))[0];
    return { type: 'resolve', bf: pick };
  }
  // Blitzcrank-like pull ("move an enemy unit to here"): drag in the enemy my units there beat the most surely
  const here = q.kind === 'target' && q.fx.op === 'moveTo' && q.fx.to === 'here' && level !== 'easy' && (q.fx.bfAt != null ? q.fx.bfAt : (() => { const f = q.fx.src && G.find(s, q.fx.src); return f && f.zone === 'bf' ? f.bf : null; })());
  if (typeof here === 'number') {
    const m = model(s, me), op = other(me);
    const val = id => {
      const t = clone(m), lists = [...t.bfs.map(b => b.u[op]), t.base[op]], from = lists.find(l => l.some(u => u.iid === id));
      if (!from) return -99;
      const u = from.splice(from.findIndex(x => x.iid === id), 1)[0]; t.bfs[here].u[op].push(u);
      return fightValue(t, here, op, me) - 4; // the pulled unit attacks (engine); -4: holding here is already mine
    };
    const best = q.opts.map(id => ({ id, v: val(id) })).sort((a, b) => b.v - a.v)[0];
    return { type: 'resolve', iids: best && best.v > 0.5 ? [best.id] : [] };
  }
  if (q.kind === 'target') {
    const id = chooseTarget(s, me, level, q.fx, q.opts);
    if (q.opt && level !== 'easy') { const sim = { dmg: new Map(), gone: new Set(), mark: s.fxMark }; if (tvMain(s, me, q.fx, id, sim) < 0) return { type: 'resolve', iids: [] }; }
    return { type: 'resolve', iids: [id] };
  }
  const units = [...s.players[me].zones.base, ...s.bfs.flatMap(b => b.units[me])].filter(c => isUnit(s, c));
  if (q.kind === 'buff') { // buff the strongest unit that has no buff yet
    const ok = q.opts ? q.opts.map(id => G.find(s, id)).filter(Boolean).map(f => f.c) : units.filter(c => c.iid !== q.exclude);
    const best = level === 'easy' ? ok[rnd(ok.length)] : ok.sort((a, b) => (a.buff > 0) - (b.buff > 0) || G.hp(s, b) - G.hp(s, a))[0];
    return { type: 'resolve', iids: [best.iid] };
  }
  const pool = q.bf != null ? units.filter(c => s.bfs[q.bf].units[me].includes(c)) : units; // Atakhan: one of my units there
  const pick = level === 'easy' ? pool[rnd(pool.length)] : pool.sort((a, b) => G.hp(s, a) - G.hp(s, b))[0];
  return { type: 'resolve', iids: [pick.iid] };
}

// Pick a target for a targeted effect: hurt the most valuable enemy, help my strongest unit.
function chooseTarget(s, me, level, e, opts) {
  if (level === 'easy') return opts[rnd(opts.length)];
  const mine = id => [...s.players[me].zones.base, ...s.bfs.flatMap(b => b.units[me])].some(c => c.iid === id);
  const card = id => { for (const p of ['p1', 'p2']) { const c = [...s.players[p].zones.base, ...s.bfs.flatMap(b => b.units[p])].find(x => x.iid === id); if (c) return c; } return null; };
  const harm = ['dmg', 'kill', 'stun', 'hand', 'recall', 'deck', 'dmgSplash', 'duel', 'lacerate'].includes(e.op) || (e.op === 'might' && e.n < 0);
  const score = id => {
    const c = card(id); if (!c) return -99;
    const v = G.hp(s, c), dies = e.op === 'kill' || (e.op === 'dmg' && v - (c.dmg || 0) <= e.n);
    if (harm) return (mine(id) ? -100 - v : 0) + v + (dies ? 10 : 0) + (e.op === 'stun' && c.st ? -20 : 0);
    return (mine(id) ? 100 : 0) + v + (e.op === 'ready' && c.ex ? 10 : 0);
  };
  return opts.slice().sort((a, b) => score(b) - score(a))[0];
}

// Attach loose Equipment to the strongest unit (the ready ones first, they can still attack), if affordable.
function phaseEquip(s, me, level) {
  if (level === 'easy' && Math.random() < 0.5) return [];
  const z = s.players[me].zones, acts = [], pool = runePool(s, me);
  const units = [...z.base, ...s.bfs.flatMap(b => b.units[me])].filter(c => isUnit(s, c)).sort((a, b) => (a.ex - b.ex) || G.hp(s, b) - G.hp(s, a));
  if (!units.length) return acts;
  // [Empower]: a unit (or the legend) whose [Empowered] text helps, with Energy to spare
  for (const c of [...z.base, ...z.legend, ...s.bfs.flatMap(b => b.units[me])]) {
    const d = G.cd(s, c), f = G.find(s, c.iid), cost = !c.emp && (d.text || '').includes('[Empower]') && f && G.empCost(s, me, f);
    if (!cost || level === 'easy' || (!(d.text || '').includes('[Empowered]') && !R.triggerFx(d, 'empowered').length)) continue;
    if (G.kwBlocked(s, me, c, 'Empower', true)) continue; // exhausted, or its cost is worth more than the effect
    const plan = R.planCost(pool, null, cost); if (!plan) continue;
    spend(pool, plan); acts.push({ type: 'empower', iid: c.iid });
  }
  // Equipment goes on a unit that can still act this turn: an exhausted one would waste the runes until it readies
  // (and the opponent sees it coming, and can remove the unit first)
  const ready = units.filter(c => !c.ex);
  if (!ready.length && level !== 'easy') return acts;
  for (const g of z.base.filter(c => !c.att && !c.anim && G.cd(s, c).type === 'Gear' && R.kw(G.cd(s, c).text).equip)) {
    if (G.kwBlocked(s, me, g, 'Equip', true)) continue;
    const plan = R.planCost(pool, null, R.kwCost(G.cd(s, g).text, 'Equip') || { e: 0, p: [] });
    if (!plan) continue;
    spend(pool, plan);
    acts.push({ type: 'equip', iid: g.iid, unit: (ready[0] || units[0]).iid });
  }
  return acts;
}

/* ---------------- interaction: the stack and showdowns ---------------- */
const TRICKS = ['dmg', 'kill', 'stun', 'might', 'recall', 'hand'];
// cards in hand the AI could play right now with this timing, and can afford
// Brynhir Thundersong: no more cards this turn; Lilting Lullaby: no more spells this turn
const noPlay = (s, me, d, c) => (c && G.mustBlocked(s, me, c)) || (s.muzzle && s.muzzle.turn === s.turn && s.muzzle.p === me) || (d.type === 'Spell' && s.silence && s.silence.turn === s.turn && s.silence.p === me);
function quickCards(s, me, reactionOnly) {
  const z = s.players[me].zones, runes = G.runesOf(s, me);
  const hid = s.bfs.flatMap((b, i) => (b.hidden || []).filter(c => c.owner === me && s.turn > (c.hidT || 0) && !b.units[other(me)].some(u => G.cd(s, u).name === 'Noxus Saboteur')).map(c => ({ c, d: G.cd(s, c), hidBf: i })));
  return [...z.hand.map(c => ({ c, d: G.cd(s, c) })).filter(({ c, d }) => {
    if (noPlay(s, me, d, c)) return false;
    const k = R.kw(d.text);
    return (k.reaction || (!reactionOnly && (k.action || k.ambush))) && R.planCost(runes, G.poolFor(s, me, d.type), R.cardCost(d));
  }), ...hid.filter(x => !noPlay(s, me, x.d))];
}
function myAbilities(s, me, filter) {
  const pl = s.players[me], out = [];
  const cardsOn = [...pl.zones.base, ...pl.zones.legend, ...s.bfs.flatMap(b => b.units[me])];
  for (const c of cardsOn) {
    const d = G.cd(s, c);
    for (const ab of R.abilities(d)) {
      if (c.ex && !ab.noEx) continue; // "Recycle 1 from your trash: ..." (Vi, Destructive) needs no exhaust
      if (ab.noEx && (s.abUsed || {})[c.iid + '@' + ab.i] === s.turn) continue; // the AI uses such an ability once a turn
      if (ab.payOther === 'recycle1' && !pl.zones.trash.length) continue;
      if (!ab.fx.length || (ab.other && ab.payOther !== 'recycle1' && !ab.payFx) || (ab.payFx && ab.fx[0].op === 'kill') || (ab.level && (pl.xp || 0) < ab.level) || (ab.xp && (pl.xp || 0) < ab.xp)) continue;
      if (ab.fx.some(e => e.kind === 'add')) continue; // mana abilities: not planned
      if (G.abilityBlocked(s, me, c, ab) || !R.planCost(G.runesOf(s, me), pl.pool, G.abilityCost(s, me, ab))) continue;
      if (filter && !filter(ab)) continue;
      out.push({ c, ab, d: { type: 'Spell', name: d.name + '@' + ab.i, text: ab.text }, owner: d });
    }
  }
  return out;
}
// [Add] abilities usable now for free (no rune spent): what they add, and the card types the resource may pay for
function manaAbilities(s, me, showdownOnly) {
  const pl = s.players[me], out = [];
  for (const c of [...pl.zones.legend, ...pl.zones.base, ...s.bfs.flatMap(b => b.units[me])]) {
    if (c.ex) continue;
    const d = G.cd(s, c), t = d.text || '';
    if (/only during showdowns/i.test(t) !== !!showdownOnly) continue; // Diana: for fights only
    for (const ab of R.abilities(d)) {
      const add = ab.fx.length === 1 && ab.fx[0].kind === 'add' && ab.fx[0].cost;
      if (!add || ab.cost.e || ab.cost.p.length || ab.kill || (ab.level && (pl.xp || 0) < ab.level) || /Banish/.test(ab.text || '') || G.abilityBlocked(s, me, c, ab)) continue;
      const only = /Use only to play spells|Spend this Power only to play spells/i.test(t) ? ['Spell'] : /only to play units or gear/i.test(t) ? ['Unit', 'Gear'] : /only to play units/i.test(t) ? ['Unit'] : /only to play gear/i.test(t) ? ['Gear'] : null;
      out.push({ c, ab, add, only });
    }
  }
  return out;
}
// value of the combat at battlefield i for `me`: enemy Might destroyed - mine, +-4 for who holds the battlefield
function fightValue(m, i, att, me) {
  const t = clone(m), op = other(me);
  simFight(t, i, att);
  const gone = p => m.bfs[i].u[p].filter(u => !t.bfs[i].u[p].some(x => x.iid === u.iid) && !t.base[p].some(x => x.iid === u.iid)).reduce((a, u) => a + Math.max(1, u.m), 0);
  return gone(op) - gone(me) + (t.bfs[i].ctrl === me ? 4 : 0) - (t.bfs[i].ctrl === op ? 4 : 0);
}
// Best combat trick at the showdown battlefield: try each castable card on each legal target there, simulate the fight.
function combatTrick(s, me, level, reactionOnly) {
  const sd = s.showdown; if (!sd) return null;
  const i = sd.bf, op = other(me), m = model(s, me);
  if (!m.bfs[i].u[me].length && !m.bfs[i].u[op].length) return null;
  const base = fightValue(m, i, sd.att, me);
  const opts = [];
  for (const { c, d, hidBf } of quickCards(s, me, reactionOnly)) {
    if (d.type === 'Unit') { // Ambush (where I already have units) or a hidden unit at this battlefield: reinforce
      const kd = R.kw(d.text);
      if (hidBf != null ? hidBf !== i || noUnitsHere(s, i) : !kd.ambush || noUnitsHere(s, i) || !(s.bfs[i].units[me].length || (kd.toEnemyBf && s.bfs[i].units[op].length))) continue;
      const t = clone(m); t.bfs[i].u[me].push(unitOf(s, c, me));
      opts.push({ v: fightValue(t, i, sd.att, me), act: hidBf != null ? { type: 'play', iid: c.iid } : { type: 'play', iid: c.iid, to: { bf: i } } });
      continue;
    }
    if (d.type !== 'Spell' || (hidBf != null && hidBf !== i)) continue; // a hidden card only acts at its battlefield
    const r = trickPlan(s, m, i, sd.att, me, d, c.iid);
    // the cards it draws count too (Stupefy, Discipline: a small swing plus a card, worth casting in any fight)
    const draws = R.playFx(d).filter(e => e.kind === 'draw' && e.who !== 'opp' && !e.cond).reduce((a, e) => a + (+e.n || 0), 0);
    if (r) opts.push({ v: r.v + 0.9 * draws - (d.energy || 0) * 0.3 - (d.power || 0) * 0.3, act: { type: 'play', iid: c.iid, targets: r.targets, bf: i } });
  }
  // [Reaction] / [Action] abilities in the showdown (a unit fighting here can't use one: exhausting it is fine,
  // exhausted units still deal combat damage)
  if (!(s.chain && s.chain.length) || reactionOnly) for (const x of myAbilities(s, me, ab => ab.reaction || (ab.action && !reactionOnly))) {
    const r = trickPlan(s, m, i, sd.att, me, x.d, x.c.iid);
    if (r) opts.push({ v: r.v - (x.ab.cost.e + x.ab.cost.p.length) * 0.3 - (x.ab.kill ? 1 : 0), act: { type: 'activate', iid: x.c.iid, k: x.ab.i, targets: r.targets, bf: i } });
  }
  if (level === 'easy') return opts.length && Math.random() < 0.35 ? opts[rnd(opts.length)].act : null;
  const best = opts.sort((a, b) => b.v - a.v)[0];
  if (best && best.v - base >= w(level, 'ab')) return best.act;
  // Diana: Energy only for showdowns. Added when it pays for a trick that wins this fight
  if (!hardish(level) || combatTrick.inner) return null;
  const dm = manaAbilities(s, me, true)[0]; if (!dm) return null;
  const pl = s.players[me], pool0 = pl.pool;
  pl.pool = { ...(pool0 || { e: 0, p: [] }), e: ((pool0 || {}).e || 0) + dm.add.e, p: [...((pool0 || {}).p || []), ...dm.add.p.map(() => 'any')] };
  combatTrick.inner = true;
  try { if (combatTrick(s, me, level, reactionOnly)) return { type: 'activate', iid: dm.c.iid, k: dm.ab.i }; } finally { pl.pool = pool0; combatTrick.inner = false; }
  return null;
}
// Apply one effect to the showdown model (battlefield i). Returns false if it can't target that unit.
function simFx(t, i, me, e, id) {
  const b = t.bfs[i], all = [...b.u[me], ...b.u[other(me)]];
  let u = all.find(x => x.iid === id);
  if (e.kind === 'aoeAll') { if (e.scope === 'combat' || e.scope === 'bf') for (const p of e.side === 'enemy' ? [other(me)] : [me, other(me)]) for (const x of b.u[p]) x.dmg += e.n; }
  else if (e.kind === 'bfBuff') { for (const x of b.u[me]) { x.m += e.friendly || 0; x.sh += e.shield || 0; } for (const x of b.u[other(me)]) x.m = Math.max(e.floor1 ? 1 : 0, x.m + (e.enemy || 0)); }
  else if (e.kind === 'allMight') for (const x of b.u[me]) x.m += e.n;
  else if (e.op === 'moveTo' && e.to === 'base') { // Akali: my unit leaves the fight for my base (saved)
    if (!u || !b.u[me].includes(u)) return false;
    b.u[me].splice(b.u[me].indexOf(u), 1); t.base[me].push(u);
  }
  else if (e.op === 'blink' || e.op === 'moveTo') { // a friendly unit from elsewhere joins this fight (or a damaged one comes back fresh)
    if (u && e.op === 'blink') { u.dmg = 0; return true; }
    const src = [...t.base[me], ...t.bfs.flatMap((x, k) => (k === i ? [] : x.u[me]))].find(x => x.iid === id);
    if (!src) return false;
    for (const arr of [t.base[me], ...t.bfs.map(x => x.u[me])]) { const k = arr.indexOf(src); if (k >= 0) arr.splice(k, 1); }
    if (e.op === 'blink') src.dmg = 0;
    b.u[me].push(src);
  } else {
    if (!u) return false;
    const side = b.u[me].includes(u) ? me : other(me);
    if (e.op === 'dmg') u.dmg += e.n;
    else if (e.op === 'dmgSplash') { u.dmg += e.n; for (const x of b.u[side]) if (x !== u) x.dmg += e.splash; }
    else if (e.op === 'stun') u.stun = true;
    else if (e.op === 'might') u.m = Math.max(e.min && u.m >= e.min ? e.min : 0, u.m + (e.perEnemy ? e.n * b.u[other(side)].length : e.n));
    else if (e.op === 'assault') u.as += e.n === 'might' ? u.m : e.n === 'shield' ? u.sh : e.n; // K'Sante: Assault = Shield
    else if (e.op === 'shield') { u.sh += e.n; if (e.tank) u.tank = true; }
    else if (e.op === 'double') u.m *= 2;
    else if (['kill', 'hand', 'deck', 'recall'].includes(e.op)) { b.u[side].splice(b.u[side].indexOf(u), 1); if (e.op === 'recall') t.base[side].push(u); }
    else if (e.op === 'mark') t.mark = u;
    else if (e.op === 'duel') { const a = t.mark; if (!a || a === u) return false; a.dmg += u.m; u.dmg += a.m; }
    else if (e.op === 'swap') { const a = t.mark; if (!a || a === u) return false; [a.m, u.m] = [u.m, a.m]; }
    else if (e.op === 'setMight') u.m = e.n;
    // Counter Strike / Ki Barrier (prevent), Tactical Retreat (recalled instead of dying): it soaks that much damage
    // (approximation: a retreated unit is counted as staying)
    else if (e.op === 'prevent' || e.op === 'retreat') u.dmg -= e.amount || 20;
    else return false;
  }
  for (const p of [me, other(me)]) b.u[p] = b.u[p].filter(x => x.dmg < Math.max(1, x.m));
  return true;
}
// Best use of a spell in the showdown at battlefield i: greedy target per effect, scored by the simulated combat.
function trickPlan(s, m, i, att, me, d, src) {
  const fx = R.playFx(d);
  if (!fx.length || fx.some(e => ['counter', 'wipe', 'wheel', 'killGearAll'].includes(e.kind))) return null;
  let t = clone(m); const targets = [];
  const dc = id => G.deflectCost(s, me, id, src), canPay = n => !!R.planCost(G.runesOf(s, me), G.poolFor(s, me, d.type), R.sumCost(R.cardCost(d), { e: 0, p: Array(n).fill(null) }));
  if (fx.length === 2 && fx[0].op === 'mark' && ['duel', 'swap'].includes(fx[1].op)) {
    let best = null;
    for (const a of G.candidates(s, me, { ...fx[0], src })) for (const b of G.candidates(s, me, { ...fx[1], src })) {
      if (a === b || !canPay(dc(a) + dc(b))) continue;
      const u = clone(t); if (!simFx(u, i, me, fx[0], a) || !simFx(u, i, me, fx[1], b)) continue;
      const v = fightValue(u, i, att, me); if (!best || v > best.v) best = { v, ids: [a, b] };
    }
    return best && { v: best.v, targets: best.ids };
  }
  for (const e0 of fx) {
    const e = { ...e0, src };
    if (e.kind !== 'target') { if (['aoeAll', 'bfBuff', 'allMight'].includes(e.kind)) simFx(t, i, me, e); continue; }
    let best = null;
    const buffOp = ['might', 'assault', 'shield', 'double'].includes(e.op) && !(typeof e.n === 'number' && e.n < 0);
    const harmOp = ['dmg', 'dmgSplash', 'kill', 'stun', 'deck'].includes(e.op) || (e.op === 'might' && e.n < 0);
    for (const id of G.candidates(s, me, e)) {
      if (targets.includes(id) && (e.op !== 'dmg' || e.distinct)) continue;
      // a pump never goes on an enemy unit, a hit never on mine (Discipline cast for its card on a tie: the +2 lands on
      // the opponent's unit, and their next trick wins them the fight)
      const fo = G.find(s, id); if (fo && ((buffOp && fo.p !== me) || (harmOp && fo.p === me))) continue;
      if (fo && fo.p === me && e.op === 'hand' && G.cd(s, fo.c).supertype === 'Token') continue; // a token sent to my hand is gone
      if (!targets.includes(id) && dc(id) && !canPay([...new Set(targets)].reduce((n, x) => n + dc(x), 0) + dc(id))) continue;
      const u = clone(t);
      if (!simFx(u, i, me, e, id)) continue;
      const v = fightValue(u, i, att, me);
      if (!best || v > best.v) best = { v, id, u };
    }
    if (!best) { if (e.opt) continue; return null; }
    t = best.u; targets.push(best.id);
  }
  return { v: fightValue(t, i, att, me), targets };
}
// harm a spell on the stack would do to `me` (its declared targets included)
function threatOf(s, me, top) {
  const d = G.cd(s, top), fx = R.playFx(d), tg = (top.cb.targets || []).slice();
  let v = 0, hit = null, mark = null;
  for (const e of fx) {
    if (e.kind === 'target') {
      const id = tg.shift(), f = id && G.find(s, id);
      if (e.op === 'mark') mark = f && ['base', 'bf'].includes(f.zone) ? f.c : null;
      if (!f || f.p !== me) continue;
      const c = f.c, left = G.lethal(s, c) - (c.dmg || 0);
      // Rampage, Last Breath...: the marked enemy unit hits mine for its Might (+ the spell's pump)
      if (['duel', 'strike'].includes(e.op) && mark && mark.owner !== me) {
        const n = G.hp(s, mark) + (e.markMight || 0) + (e.markMightPaid && top.cb.paidExtra ? e.markMightPaid : 0);
        if (n >= left) { v += worth(s, c); hit = hit || { id, e: { ...e, op: 'dmg', n }, from: mark.iid }; }
        continue;
      }
      if (['kill', 'hand', 'deck'].includes(e.op) || (['dmg', 'dmgSplash'].includes(e.op) && e.n >= left)) { v += worth(s, c); hit = hit || { id, e }; }
      else if (e.op === 'recall' || e.op === 'stun') v += 1;
    } else if (e.kind === 'pick' && e.from === 'oppHand') v += s.players[me].zones.hand.length > 1 ? 2.2 : 0.5; // Sabotage: my whole hand seen and my best card gone
    else if (e.who === 'opp' || ['wipe', 'aoeAll', 'aoe'].includes(e.kind)) v += e.kind === 'reveal' ? 1 : Math.max(0, kindValue(s, top.cb.by, e));
  }
  // in a fight: what the spell swings there (a pump on its unit loses me the battlefield), worse when it wins the game
  const sd = s.showdown, op = other(me);
  if (sd && top.cb.by === op) {
    const m = model(s, me), i = sd.bf, t = clone(m), tg2 = (top.cb.targets || []).slice();
    let ok = true;
    for (const e of fx) { if (e.kind === 'target') { const id = tg2.shift(); if (id && !simFx(t, i, op, e, id)) ok = false; } else if (['aoeAll', 'bfBuff', 'allMight'].includes(e.kind)) simFx(t, i, op, e); }
    if (ok) {
      const after = clone(t); simFight(after, i, sd.att);
      const swing = fightValue(m, i, sd.att, me) - fightValue(t, i, sd.att, me);
      v += Math.max(0, swing) + (after.bfs[i].ctrl === op && s.players[op].score + 1 >= s.winScore ? 50 : 0);
    }
  }
  return { v: v + ((d.energy || 0) + (d.power || 0)) * 0.5, hit };
}
// Saving my unit by taking it out of the fight (Gust, a recall): only if I don't lose more there than the unit is worth
function keepsFight(s, me, top, c) {
  const i = s.showdown.bf, op = other(me), m = model(s, me), hit = clone(m), out = clone(m), tg = (top.cb.targets || []).slice();
  for (const e of R.playFx(G.cd(s, top))) { if (e.kind === 'target') { const id = tg.shift(); if (id) simFx(hit, i, op, e, id); } else if (['aoeAll', 'bfBuff', 'allMight'].includes(e.kind)) simFx(hit, i, op, e); }
  const k = out.bfs[i].u[me].findIndex(u => u.iid === c.iid); if (k < 0) return true;
  out.bfs[i].u[me].splice(k, 1);
  return fightValue(out, i, s.showdown.att, me) + Math.max(1, G.hp(s, c)) * 0.6 > fightValue(hit, i, s.showdown.att, me);
}
// The opponent put a card on the stack: counter it, save the unit it aims at, use a combat trick, or let it resolve.
function react(s, me, level, top) {
  const d = G.cd(s, top), cards = quickCards(s, me, true);
  const th = level === 'easy' ? { v: (d.energy || 0) + (d.power || 0), hit: null } : threatOf(s, me, top);
  const tp = d.power || 0, te = d.energy || 0;
  const aimsMine = (top.cb.targets || []).some(id => { const f = G.find(s, id); return f && f.p === me; }); // Not So Fast: "chooses a friendly unit or gear"
  const counter = cards.find(x => x.d.type === 'Spell' && R.playFx(x.d).some(e => e.kind === 'counter' && !(e.maxE != null && te > e.maxE) && !(e.maxP != null && tp > e.maxP) && !(e.minP != null && tp < e.minP) && !(e.mine && !aimsMine)));
  if (counter) {
    const go = level === 'easy' ? Math.random() < 0.25 : th.v >= (level === 'pro' ? 1.6 : hardish(level) ? 2 : 2.5);
    if (go) return { type: 'play', iid: counter.c.iid };
  }
  if (th.hit && level !== 'easy') { // save the unit: buff it out of reach, or blink / recall it
    const f = G.find(s, th.hit.id), c = f.c, incoming = th.hit.e.op === 'dmg' || th.hit.e.op === 'dmgSplash' ? th.hit.e.n : Infinity;
    for (const x of cards) {
      if (x.d.type !== 'Spell') continue;
      const e = R.playFx(x.d).find(y => y.kind === 'target' && (y.side !== 'enemy'));
      if (!e || !G.candidates(s, me, { ...e, src: x.c.iid }).includes(c.iid)) continue;
      const toughness = G.lethal(s, c) + (e.op === 'might' ? e.n : e.op === 'double' ? G.hp(s, c) : 0) - (c.dmg || 0);
      const saves = e.op === 'blink' || (e.op === 'hand' && th.hit.e.op !== 'hand' && G.cd(s, c).supertype !== 'Token') || (e.op === 'recall' && f.zone === 'bf' && th.hit.e.where === 'bf') || (['might', 'double'].includes(e.op) && toughness > incoming);
      if (saves && ['hand', 'recall'].includes(e.op) && s.showdown && f.zone === 'bf' && f.bf === s.showdown.bf && !keepsFight(s, me, top, c)) continue;
      if (saves && worth(s, c) >= (x.d.energy || 0) * 0.6) return { type: 'play', iid: x.c.iid, targets: [c.iid], bf: f.zone === 'bf' ? f.bf : undefined };
    }
    // the hit comes from an enemy unit (Rampage): remove that unit and the spell does nothing
    const src = th.hit.from && G.find(s, th.hit.from);
    if (src) for (const x of cards) {
      if (x.d.type !== 'Spell') continue;
      const e = R.playFx(x.d).find(y => y.kind === 'target' && y.side !== 'friendly');
      if (!e || !G.candidates(s, me, { ...e, src: x.c.iid }).includes(src.c.iid)) continue;
      const left = G.lethal(s, src.c) - (src.c.dmg || 0);
      const shrinks = e.op === 'might' && typeof e.n === 'number' && e.n < 0 && incoming + e.n < G.lethal(s, c) - (c.dmg || 0); // Decree of Insight: its Might too low to kill mine
      if (['kill', 'hand', 'deck', 'banish'].includes(e.op) || (['dmg', 'dmgSplash'].includes(e.op) && e.n >= left) || shrinks) return { type: 'play', iid: x.c.iid, targets: [src.c.iid], bf: src.zone === 'bf' ? src.bf : undefined };
    }
  }
  return s.showdown ? combatTrick(s, me, level, true) : null;
}

function next(s, me, menuLevel, mem) { return nextP(s, me, PROFILE[menuLevel] || menuLevel, mem); }
function nextP(s, me, level, mem) {
  const prev = PLAN, prevW = ACTIVE, prevC = CUR;
  PLAN = mem.plan && mem.planTurn === s.turn && s.active === me ? mem.plan : {};
  if (!SIM) { ACTIVE = mem.weights || TUNED; CUR = level; }
  try { return step(s, me, level, mem); } finally { PLAN = prev; ACTIVE = prevW; CUR = prevC; }
}
// --- pro look-ahead ---
const VARIANTS = [{}, { noAttack: 1 }, { noSpell: 1 }, { aggro: 1 }, { noSpell: 1, aggro: 1 }];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// a copy of the game where what I can't see (opponent's hand, both decks' order) is guessed at random
function guess(s, me) {
  const { history, log, ...rest } = s, c = structuredClone(rest), op = other(me);
  c.history = []; c.nohist = true; c.log = [];
  c.auto = { p1: true, p2: true }; // a human in manual mode would stall the simulated game (no payment, no ready)
  const zo = c.players[op].zones, all = shuffle([...zo.hand.filter(x => !x.rev), ...zo.main]), k = zo.hand.filter(x => !x.rev).length;
  zo.hand = [...zo.hand.filter(x => x.rev), ...all.slice(0, k)]; zo.main = all.slice(k);
  shuffle(c.players[me].zones.main);
  return c;
}
function evalState(s, me) {
  const op = other(me);
  const P = s.players, might = p => unitsAll(s, p).reduce((a, c) => a + G.hp(s, c), 0);
  // a loss further away, or with more of my points on the board, is better: the AI keeps looking for the out
  if (s.winner) return s.winner === me ? 1000 - s.turn : -1000 + 2 * s.turn + 10 * P[me].score + 0.5 * (might(me) - might(op));
  const near = p => Math.max(0, P[p].score - s.winScore + 4) ** 2; // the last points weigh more
  return 10 * (P[me].score - P[op].score) + ew('st_near') * (near(me) - near(op)) + ew('st_ctrl') * s.bfs.reduce((a, b) => a + (b.ctrl === me) - (b.ctrl === op), 0)
    + ew('st_might') * (might(me) - might(op)) + ew('st_hand') * (P[me].zones.hand.length - P[op].zones.hand.length) + ew('st_runes') * (G.runesOf(s, me).length - G.runesOf(s, op).length);
}
// play my turn with a plan, the opponent's turn, then my next turn (both sides 'hard'), and score the result
// the best few attacks, each played out on guessed copies of the game
// Each candidate is played out on the same guessed copies of the game (common draws: a fairer comparison), one
// guess per round, rounds repeated while time allows (a rollout takes ~5 ms: dozens of guesses fit, not a handful)
const PRO_MS = +process.env.PRO_MS || 1200, PRO_MIN = 8, PRO_MAX = 48;
function proPick(s, me, cands, run) {
  const t0 = Date.now(), sum = cands.map(() => 0), n = cands.map(() => 0);
  for (let r = 0; r < PRO_MAX; r++) {
    const dt = Date.now() - t0;
    if (r && (dt > 3 * PRO_MS || (r >= PRO_MIN && dt > PRO_MS))) break;
    const g = guess(s, me);
    cands.forEach((x, i) => {
      if (sum[i] === -Infinity) return;
      const v = run(structuredClone(g), x);
      if (v == null) sum[i] = -Infinity; else { sum[i] += v; n[i]++; } // null: not legal in the copy
    });
  }
  let best = 0;
  cands.forEach((_, i) => { if (n[i] && sum[i] / n[i] > sum[best] / (n[best] || 1) + 0.01) best = i; });
  return cands[best];
}
function proAttack(s, me, m) {
  const key = me + '|' + s.turn + '|' + s.rev;
  if (proAttack.key === key) return structuredClone(proAttack.moves); // a copy: the caller consumes what it gets (a peek must not empty the cache)
  const cands = searchAttack(m, me, 6), seen = new Set(cands.map(x => JSON.stringify(x.moves)));
  const ready = m.base[me].filter(u => u.ready && u.m > 0);
  for (const moves of [greedyAttack(clone(m), me), ...m.bfs.map((b, i) => ready.map(u => ({ iid: u.iid, to: i })))]) {
    const k = JSON.stringify(moves); if (moves.length && !seen.has(k)) { seen.add(k); cands.splice(1, 0, { moves }); }
  }
  if (cands.length < 2) return cands[0] ? cands[0].moves : [];
  const best = proPick(s, me, cands, (c, cand) => {
    for (const a of movesToActs(c, me, cand.moves)) G.apply(c, { ...a, seat: me, p: me });
    return rollout(c, me, { turn: c.turn, phase: 4, q: [], main: 99, att: 1 }, PLAN);
  });
  proAttack.key = key; proAttack.moves = best.moves;
  return structuredClone(best.moves);
}
function proMain(s, me, alts) {
  const key = me + '|' + s.turn + '|' + s.rev;
  if (proMain.key === key) return structuredClone(proMain.acts); // a copy: the caller consumes what it gets (a peek must not empty the cache)
  const best = proPick(s, me, alts, (c, acts) => {
    if (acts.length && G.apply(c, { ...acts[0], seat: me, p: me })) return null;
    return rollout(c, me, { turn: c.turn, phase: acts.length ? 2 : 3, q: [], main: 1, att: 0 }, PLAN);
  });
  proMain.key = key; proMain.acts = best;
  return structuredClone(best);
}
function rollout(c, me, mem, plan) {
  SIM++;
  try { return rolloutRun(c, me, mem, plan); } finally { SIM--; }
}
function rolloutRun(c, me, mem, plan) {
  const t0 = c.turn, mems = { [me]: { ...structuredClone(mem), plan, planTurn: t0, sim: true }, [other(me)]: { sim: true } };
  for (let n = 0; n < 1200 && !c.winner && c.turn < t0 + 3; n++) {
    let p = c.active, a = nextP(c, p, 'hard', mems[p]);
    if (!a) { p = other(p); a = nextP(c, p, 'hard', mems[p]); }
    if (!a) break;
    if (G.apply(c, { ...a, seat: p, p })) { mems[p].q = []; if ((mems[p].err = (mems[p].err || 0) + 1) > 20) { G.apply(c, { type: 'endTurn', seat: p, p }); mems[p].err = 0; } }
    if (c.history.length > 40) c.history.length = 0;
  }
  return evalState(c, me);
}
function planTurn(s, me, mem) {
  const key = me + '|' + s.turn + '|' + s.rev; // the server looks once before acting: same position, same plan
  if (planTurn.key === key) { mem.plan = planTurn.plan; mem.planTurn = s.turn; return; }
  const plan = proPick(s, me, VARIANTS, (c, p) => rollout(c, me, mem, p));
  mem.plan = plan; mem.planTurn = s.turn; planTurn.key = key; planTurn.plan = plan;
}
function step(s, me, level, mem) {
  if (s.phase !== 'playing' || s.winner) return null;
  if (s.pending) return s.pending.to === me ? answer(s, me, level) : null; // otherwise wait for the human
  if (s.stage !== 'main') return pregame(s, me, level);
  // the stack: answer the opponent's card (or let it resolve); resolve mine once the opponent let it through
  const top = s.chain && s.chain[s.chain.length - 1];
  if (top) {
    if (top.cb.by !== me) return top.cb.seen ? null : react(s, me, level, top) || { type: 'chainPass' };
    return top.cb.seen ? { type: 'chainResolve' } : null;
  }
  if (mem.turn !== s.turn && s.active === me) { mem.turn = s.turn; mem.q = []; mem.phase = 0; mem.pool = null; mem.att = 0; mem.main = 0; mem.post = 0; }
  // showdown: finish bringing my attackers in, then act with Focus (trick or pass)
  const sd = s.showdown;
  if (sd) {
    const q = mem.q && mem.q[0];
    if (sd.fresh && sd.att === me && s.active === me && q && q.type === 'move' && q.to.bf === sd.bf) return mem.q.shift();
    if (sd.focus !== me) return null;
    return combatTrick(s, me, level, false) || { type: 'pass' };
  }
  if (s.active !== me) return null;
  if (mem.q.length) return mem.q.shift();
  const phases = [
    () => (s.started !== s.turn ? [{ type: 'startTurn' }] : []),
    () => { if (level === 'pro' && !mem.sim && mem.planTurn !== s.turn) { planTurn(s, me, mem); PLAN = mem.plan; } return []; },
    ...(level === 'easy' ? [
      () => phaseRemoval(s, me, level, (mem.pool = runePool(s, me))),
      () => phaseDraw(s, me, level, runePool(s, me)),
      () => phaseDeploy(s, me, level, runePool(s, me)),
    ] : [() => { const a = phaseMain(s, me, level); if (a.length && ++mem.main < 15) mem.phase--; return a; }]),
    () => phaseEquip(s, me, level),
    () => { const a = phaseAttack(s, me, level); if (a.length && ++mem.att < 3) mem.phase--; return a; },
    // after the fights: what is left, battlefield units onto the battlefields just conquered first
    () => { if (level === 'easy') return []; const a = phaseMain(s, me, level, true); if (a.length && ++mem.post < 15) mem.phase--; return a; },
    () => [{ type: 'endTurn' }],
  ];
  while (mem.phase < phases.length) {
    mem.q = phases[mem.phase++]();
    if (mem.q.length) return mem.q.shift();
  }
  return null;
}

function mullPick(s, me, level) {
  if (level === 'easy') return [];
  // the hand must put a unit on the board on turn 1-2: cheap units are kept, the rest goes by cost (spells before units)
  const hand = s.players[me].zones.hand.map(c => { const d = G.cd(s, c); return { c, d, e: d.energy || 0, p: d.power || 0 }; });
  // "early": what this deck can play on turn 1-2 (units up to 2, or up to 3 when it has few 2-drops); a deck with
  // few units at all (Azir's spells and tokens) doesn't dig for one
  const z = s.players[me].zones, costs = [...z.main, ...z.hand].map(c => G.cd(s, c)).filter(d => d.type === 'Unit').map(d => d.energy || 0);
  const cap = costs.filter(e => e <= 2).length >= 6 ? 2 : 3, digs = costs.length >= 8;
  const early = x => x.d.type === 'Unit' && x.e <= cap && (x.d.might || 0) > 0, curve = x => x.d.type === 'Unit' && x.e <= cap + 1 && (x.d.might || 0) > 0; // a 0-Might body doesn't hold the early board
  const bad = x => x.e + x.p + (x.d.type === 'Unit' ? 0 : 0.5) - (early(x) ? 10 : curve(x) ? 3 : 0);
  const worst = hand.slice().sort((a, b) => bad(b) - bad(a));
  const limit = level === 'pro' ? 4 : hardish(level) ? 5 : 6;
  const out = worst.filter(x => x.e >= limit && !early(x)).slice(0, 2);
  const more = ok => { for (const x of worst) if (out.length < 2 && !out.includes(x) && ok(x)) out.push(x); };
  if (!digs) return out.map(x => x.c.iid);
  if (!hand.some(early)) more(x => !early(x)); // no turn-1 / turn-2 unit: dig for one with both cards
  else if (hardish(level) && hand.filter(curve).length < 2) more(x => !curve(x) && x.e >= 3); // one unit only: an expensive non-unit goes too
  return out.map(x => x.c.iid);
}

const mulligan = (s, me, menuLevel) => mullPick(s, me, PROFILE[menuLevel] || menuLevel);
// an action of mine was refused: the pro's cached choice for this board must not be replayed
function forget() { proMain.key = proAttack.key = null; }
module.exports = { next, mulligan, forget, PROFILE, DEF, TUNED, _test: { model, applyMoves, greedyAttack, searchAttack, evaluate, phaseMain, fxPlan, react, trickPlan, tvMain, combatTrick } };
