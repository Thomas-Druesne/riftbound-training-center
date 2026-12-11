// Bridge that lets ai.js play inside games run by the Python engine. The Python side is the master: it applies every
// action with its own random numbers and sends it here with those numbers; this process keeps a twin JS state
// (game.js, identical engine) by applying the same action with the same numbers, and answers ai.js's next action
// for a seat. ai.js's own random draws (and its look-ahead on copies) use the ordinary Math.random.
// Protocol: one JSON object per line on stdin, one reply per line on stdout.
//   {cmd:'new', seats, auto}                      -> {ok:true}
//   {cmd:'apply', a, rng:[...], start:{d1,d2}}    -> {err, digest?}   (start: the decks of a 'start' action)
//   {cmd:'next', p, level}                        -> {a}              (null: ai.js has nothing to do)
//   {cmd:'refused', p}                            -> {ok:true}        (ai.js's action was refused: drop its plan)
const path = require('path'), readline = require('readline');
const ROOT = path.join(__dirname, '..');
const g = require(path.join(ROOT, 'game.js')), AI = require(path.join(ROOT, 'ai.js'));
const { digest } = require(path.join(ROOT, 'engine', 'parity', 'record.js'));
const cards = require(path.join(ROOT, 'data', 'cards.json')), decks = require(path.join(ROOT, 'data', 'decks.json'));
const realRandom = Math.random;
let s = null, mem = { p1: {}, p2: {} };

const rl = readline.createInterface({ input: process.stdin });
rl.on('line', line => {
  const m = JSON.parse(line);
  let out;
  try { out = handle(m); } catch (e) { out = { fatal: String(e.stack || e).split('\n').slice(0, 3).join(' | ') }; }
  process.stdout.write(JSON.stringify(out) + '\n');
});

function handle(m) {
  if (m.cmd === 'new') { s = g.newState(); s.seats = m.seats; s.auto = m.auto; mem = { p1: {}, p2: {} }; AI.forget(); return { ok: true }; }
  if (m.cmd === 'apply') {
    let a = m.a;
    if (a.type === 'start') a = { type: 'start', cards, decks: { p1: decks[m.start.d1], p2: decks[m.start.d2] } };
    let j = 0;
    Math.random = () => { if (j >= m.rng.length) throw new Error('rng out'); return m.rng[j++]; };
    let err;
    try { err = g.apply(s, a) || null; } finally { Math.random = realRandom; }
    if (j !== m.rng.length) return { err, desync: `random draws: js ${j}, python ${m.rng.length}` };
    return m.digest ? { err, digest: digest(s) } : { err };
  }
  if (m.cmd === 'next') { const a = AI.next(s, m.p, m.level, mem[m.p]); return { a: a || null }; }
  if (m.cmd === 'refused') { mem[m.p].q = []; AI.forget(); return { ok: true }; }
  return { fatal: 'unknown cmd ' + m.cmd };
}
