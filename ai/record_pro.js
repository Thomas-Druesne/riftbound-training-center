// Imitation dataset, JS side: self-play games of the Pro AI (ai.js, menu level 'hard' = profile 'pro', with the tuned
// weights of data/ai-weights-pro.json), recorded like engine/parity/record.js: the deck pair, then every action ai.js
// chose with the random numbers the engine drew while applying it. The Python side (ai/dataset.py) replays each game
// in engine/riftbound and, at every decision, lists the legal actions and labels the one ai.js chose: the state is
// rebuilt exactly instead of being stored.
// Usage: node ai/record_pro.js [--games 1000] [--from 0] [--workers 12] [--out ai/data/pro] [--level hard]
// PRO_MS (env) bounds the Pro's look-ahead per decision (ai.js default 1200 ms; tune.js uses 60).
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { fork } = require('child_process');
const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };

// seeded Math.random (mulberry32), one stream per game; only the draws made inside a real g.apply are recorded
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let RNG = Math.random, REC = null;
Math.random = () => { const v = RNG(); if (REC) REC.push(v); return v; };

if (process.send) worker(); else main();

function main() {
  const games = +arg('games', 1000), from = +arg('from', 0), W = +arg('workers', 12), out = path.resolve(arg('out', path.join(__dirname, 'data', 'pro')));
  const level = arg('level', 'hard');
  fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now(); let done = 0, left = W;
  const stats = { games: 0, actions: 0, winners: 0, crashes: 0, refused: 0 };
  for (let k = 0; k < W; k++) {
    const ids = []; for (let i = from + k; i < from + games; i += W) ids.push(i);
    if (!ids.length) { left--; continue; }
    const file = path.join(out, `games-${from}-${from + games}-w${k}.jsonl.gz`);
    const ch = fork(__filename, [], { stdio: 'inherit', env: { ...process.env, PRO_MS: process.env.PRO_MS || '100' } });
    ch.send({ ids, file, level });
    ch.on('message', m => {
      if (m.game) { done++; for (const x of Object.keys(stats)) stats[x] += m.game[x] || 0; if (done % 100 === 0) console.log(`${done}/${games} games, ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
      if (m.end) { ch.kill(); if (--left === 0) console.log('done', JSON.stringify(stats), `${((Date.now() - t0) / 1000).toFixed(0)}s ->`, out); }
    });
  }
}

function worker() {
  const g = require(path.join(ROOT, 'game.js')), AI = require(path.join(ROOT, 'ai.js'));
  const cards = require(path.join(ROOT, 'data', 'cards.json')), decks = require(path.join(ROOT, 'data', 'decks.json'));
  const good = decks.map((d, i) => [d, i]).filter(([d]) => !d.personal && d.cards && d.cards.main && d.cards.main.length).map(([, i]) => i);
  const other = p => (p === 'p1' ? 'p2' : 'p1');
  process.on('message', ({ ids, file, level }) => {
    const gz = zlib.createGzip(), ws = fs.createWriteStream(file); gz.pipe(ws);
    for (const i of ids) {
      const tr = play(i, level);
      gz.write(JSON.stringify(tr) + '\n');
      process.send({ game: { games: 1, actions: tr.acts.length, winners: tr.end.winner ? 1 : 0, crashes: tr.end.crash ? 1 : 0, refused: tr.acts.filter(a => a[2]).length } });
    }
    gz.end(); ws.on('finish', () => process.send({ end: true }));
  });

  function play(i, level) {
    RNG = mulberry32(0x5EED1234 ^ (i * 2654435761));
    const rnd = n => Math.floor(Math.random() * n);
    const d1 = good[rnd(good.length)], d2 = good[rnd(good.length)];
    const lv = { p1: level, p2: level };
    const s = g.newState();
    s.seats = { p1: { name: 'A' }, p2: { name: 'B' } }; s.auto = { p1: true, p2: true };
    const tr = { i, d1, d2, mode: 'ai', lv, seats: s.seats, auto: s.auto, acts: [], end: {} };
    const apply = a => {
      REC = [];
      let err;
      try { err = g.apply(s, a) || null; } catch (e) { err = 'THROW ' + String(e.message || e); }
      const rec = REC; REC = null;
      tr.acts.push([a.type === 'start' ? { type: 'start', decks: { p1: d1, p2: d2 } } : a, rec, err]);
      if (err && err.startsWith('THROW')) throw new Error(err);
      return err;
    };
    const mem = { p1: {}, p2: {} };
    try {
      apply({ type: 'start', cards, decks: { p1: decks[d1], p2: decks[d2] } });
      let steps = 0;
      while (s.stage !== 'main' && steps++ < 60) for (const p of ['p1', 'p2']) { const a = AI.next(s, p, lv[p], mem[p]); if (a) apply({ ...a, seat: p, p }); }
      while (!s.winner && s.turn < 40 && steps++ < 5000) {
        let p = s.active, a = AI.next(s, p, lv[p], mem[p]);
        if (!a) { p = other(p); a = AI.next(s, p, lv[p], mem[p]); }
        if (!a) break;
        if (apply({ ...a, seat: p, p })) { mem[p].q = []; AI.forget(); }
      }
    } catch (e) { tr.end.crash = String(e.stack || e).split('\n').slice(0, 3).join(' | '); }
    tr.end.winner = s.winner || null; tr.end.turn = s.turn;
    RNG = Math.random;
    return tr;
  }
}
