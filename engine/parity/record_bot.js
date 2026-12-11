// Parity harness for the AI (ai.js -> engine/riftbound/bot.py), JS side. Plays AI-vs-AI games like record.js ('ai' mode)
// and records, in order, every event the Python side must reproduce:
//   ['n', seat, menuLevel, rng, action]  an AI.next call: the random numbers it drew (its own and those of the engine
//                                        inside the pro's simulations) and its canonical answer (null, or 'THROW ...')
//   ['a', action, rng, err, digest]      an action applied to the real game (as record.js)
//   ['f', seat]                          the action was refused: mem.q emptied and AI.forget()
// ai.js is loaded anew for every game (its module state starts empty, like a fresh Python bot.reset()). The pro's
// look-ahead is made deterministic: --rounds N rounds per choice, no clock (PRO_MIN = PRO_MAX = N, PRO_MS huge).
// Usage: node engine/parity/record_bot.js [--games 200] [--from 0] [--workers 15] [--rounds 2] [--pro 0.15]
//        [--out engine/parity/traces_bot]
const fs = require('fs'), path = require('path'), zlib = require('zlib'), Module = require('module'), { fork } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const crypto = require('crypto');

// record.js canon / digest (copied: requiring record.js from a forked worker would start its own worker)
function canon(x, logArr) {
  return JSON.stringify(x, function (k, v) {
    if (typeof v === 'number' && !isFinite(v)) return undefined;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const o = {};
      for (const key of Object.keys(v).sort()) if (v[key] != null && !(typeof v[key] === 'number' && !isFinite(v[key]))) o[key] = v[key];
      if (logArr && this === logArr) delete o.t;
      return o;
    }
    return v;
  });
}
const sha = x => crypto.createHash('sha1').update(x).digest('hex').slice(0, 16);
const digest = s => { const { cd, history, ...rest } = s; return sha(canon(rest, s.log)); };
const cdDigest = s => sha(canon(s.cd));
const canonAct = a => canon(a); // the AI's answer: sorted keys, null / undefined dropped (replay.py canon)

function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let RNG = null, REC = null;
const realRandom = Math.random;
Math.random = () => { const v = RNG ? RNG() : realRandom(); if (REC) REC.push(v); return v; };

if (process.send) worker(); else main();

function main() {
  const games = +arg('games', 200), from = +arg('from', 0), W = +arg('workers', 15), out = path.resolve(arg('out', path.join(__dirname, 'traces_bot')));
  fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now(); let done = 0, left = W;
  const stats = { games: 0, decisions: 0, actions: 0, winners: 0, crashes: 0, pro: 0 };
  for (let k = 0; k < W; k++) {
    const ids = []; for (let i = from + k; i < from + games; i += W) ids.push(i);
    if (!ids.length) { left--; continue; }
    const file = path.join(out, `bot-${from}-${from + games}-w${k}.jsonl.gz`);
    const ch = fork(__filename, [], { stdio: 'inherit' });
    ch.send({ ids, file, rounds: +arg('rounds', 2), pro: +arg('pro', 0.15) });
    ch.on('message', m => {
      if (m.game) { done++; for (const x of Object.keys(stats)) stats[x] += m.game[x] || 0; if (done % 50 === 0) console.log(`${done}/${games} games, ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
      if (m.end) { ch.kill(); if (--left === 0) console.log('done', JSON.stringify(stats), `${((Date.now() - t0) / 1000).toFixed(0)}s ->`, out); }
    });
  }
}

function freshAI(rounds) {
  const file = path.join(ROOT, 'ai.js');
  let src = fs.readFileSync(file, 'utf8');
  const fixed = src.replace('PRO_MIN = 8, PRO_MAX = 48', `PRO_MIN = ${rounds}, PRO_MAX = ${rounds}`);
  if (fixed === src) throw new Error('ai.js: PRO_MIN / PRO_MAX not found');
  const m = new Module(file, module);
  m.filename = file; m.paths = Module._nodeModulePaths(ROOT);
  m._compile(fixed, file);
  return m.exports;
}

function worker() {
  process.env.PRO_MS = '1e15'; // never stopped by the clock: PRO_MAX rounds exactly
  const g = require(path.join(ROOT, 'game.js'));
  const cards = require(path.join(ROOT, 'data', 'cards.json')), decks = require(path.join(ROOT, 'data', 'decks.json'));
  const good = decks.map((d, i) => [d, i]).filter(([d]) => !d.personal && d.cards && d.cards.main && d.cards.main.length).map(([, i]) => i);
  const other = p => (p === 'p1' ? 'p2' : 'p1');
  process.on('message', ({ ids, file, rounds, pro }) => {
    const gz = zlib.createGzip(), ws = fs.createWriteStream(file); gz.pipe(ws);
    for (const i of ids) {
      const tr = play(i, rounds, pro);
      gz.write(JSON.stringify(tr) + '\n');
      process.send({ game: { games: 1, decisions: tr.ev.filter(e => e[0] === 'n').length, actions: tr.ev.filter(e => e[0] === 'a').length, winners: tr.end.winner ? 1 : 0, crashes: tr.end.crash ? 1 : 0, pro: Object.values(tr.lv).filter(l => l === 'hard').length } });
    }
    gz.end(); ws.on('finish', () => process.send({ end: true }));
  });

  function play(i, rounds, proShare) {
    const AI = freshAI(rounds);
    RNG = mulberry32(0x51ED270B ^ (i * 2654435761));
    const rnd = n => Math.floor(Math.random() * n);
    const d1 = good[rnd(good.length)], d2 = good[rnd(good.length)];
    const pick = () => { const r = Math.random(); return r < proShare ? 'hard' : r < proShare + (1 - proShare) / 2 ? 'normal' : 'easy'; };
    const lv = { p1: pick(), p2: pick() };
    const s = g.newState();
    s.seats = { p1: { name: 'A' }, p2: { name: 'B' } }; s.auto = { p1: true, p2: true };
    const tr = { i, d1, d2, lv, rounds, seats: s.seats, auto: s.auto, ev: [], end: {} };
    const mem = { p1: {}, p2: {} };
    const dec = p => {
      REC = [];
      let a, out;
      try { a = AI.next(s, p, lv[p], mem[p]); out = a ? canonAct(a) : null; } catch (e) { out = 'THROW ' + String(e.message || e); }
      tr.ev.push(['n', p, lv[p], REC, out]); REC = null;
      if (typeof out === 'string' && out.startsWith('THROW')) throw new Error(out);
      return a;
    };
    const apply = a => {
      REC = [];
      let err;
      try { err = g.apply(s, a) || null; } catch (e) { err = 'THROW ' + String(e.message || e); }
      const rec = REC; REC = null;
      tr.ev.push(['a', a.type === 'start' ? { type: 'start', decks: { p1: d1, p2: d2 } } : a, rec, err, digest(s)]);
      if (err && err.startsWith('THROW')) throw new Error(err);
      return err;
    };
    try {
      apply({ type: 'start', cards, decks: { p1: decks[d1], p2: decks[d2] } });
      tr.cd = cdDigest(s);
      let steps = 0;
      while (s.stage !== 'main' && steps++ < 60) for (const p of ['p1', 'p2']) { const a = dec(p); if (a) apply({ ...a, seat: p, p }); }
      while (!s.winner && s.turn < 40 && steps++ < 5000) {
        let p = s.active, a = dec(p);
        if (!a) { p = other(p); a = dec(p); }
        if (!a) break;
        if (apply({ ...a, seat: p, p })) { mem[p].q = []; AI.forget(); tr.ev.push(['f', p]); }
      }
    } catch (e) { tr.end.crash = String(e.stack || e).split('\n').slice(0, 3).join(' | '); }
    tr.end.winner = s.winner || null; tr.end.turn = s.turn;
    RNG = null;
    return tr;
  }
}
