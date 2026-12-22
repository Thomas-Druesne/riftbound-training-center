// Parity harness, JS side: records self-play games of the JS engine (game.js) driven by ai.js, for the Python port to replay.
// Per game: the deck pair, the seats, then every action applied with the random numbers the engine drew while applying it
// (Math.random is seeded per game and only the draws made inside a real g.apply are recorded: the AI's own draws and
// its simulations on cloned states don't touch the replay), the error it returned and a digest of the state after it.
// Two kinds of games: 'ai' (both seats auto, AI levels drawn per seat) and 'manual' (one seat plays by hand like stress.js:
// pays rune by rune, readies / scores / channels / draws / fights by hand, sometimes plays any card with random targets).
// --random 1: decks drawn from every card of the gallery (any legend, its two domains), both seats auto and one of them
// firing random cards and abilities: every card gets played, not only those of data/decks.json.
// Usage: node engine/parity/record.js [--games 200] [--from 0] [--workers 15] [--random 1] [--out engine/parity/traces]
// Output: <out>/games-<from>-<to>-w<k>.jsonl.gz, one game per line.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), { fork } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };

// canonical state digest (same rules in engine/parity/replay.py): sorted keys, null / undefined / non-finite values
// dropped from objects (null inside arrays), no card data (s.cd, checked once per game), no undo history, no log time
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
function canonical(s) { const { cd, history, ...rest } = s; return canon(rest, s.log); }
const sha = x => crypto.createHash('sha1').update(x).digest('hex').slice(0, 16);
const digest = s => sha(canonical(s));
const cdDigest = s => sha(canon(s.cd));

// seeded Math.random (mulberry32), one stream per game
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let RNG = Math.random, REC = null;
Math.random = () => { const v = RNG(); if (REC) REC.push(v); return v; };

module.exports = { canonical, digest, cdDigest };
if (require.main !== module && !process.send) return;

if (process.send) worker(); else main();

function main() {
  const games = +arg('games', 200), from = +arg('from', 0), W = +arg('workers', 15), out = path.resolve(arg('out', path.join(__dirname, 'traces')));
  fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now(); let done = 0, left = W;
  const stats = { ai: 0, manual: 0, actions: 0, winners: 0, crashes: 0, refused: 0 };
  for (let k = 0; k < W; k++) {
    const ids = []; for (let i = from + k; i < from + games; i += W) ids.push(i);
    if (!ids.length) { left--; continue; }
    const file = path.join(out, `games-${from}-${from + games}-w${k}.jsonl.gz`);
    const ch = fork(__filename, [], { stdio: 'inherit' });
    ch.send({ ids, file, random: +arg('random', 0) });
    ch.on('message', m => {
      if (m.game) { done++; for (const x of Object.keys(stats)) stats[x] += m.game[x] || 0; if (done % 50 === 0) console.log(`${done}/${games} games, ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
      if (m.end) { ch.kill(); if (--left === 0) console.log('done', JSON.stringify(stats), `${((Date.now() - t0) / 1000).toFixed(0)}s ->`, out); }
    });
  }
}

function worker() {
  const g = require(path.join(ROOT, 'game.js')), AI = require(path.join(ROOT, 'ai.js')), R = require(path.join(ROOT, 'rules.js'));
  const cards = require(path.join(ROOT, 'data', 'cards.json')), decks = require(path.join(ROOT, 'data', 'decks.json'));
  const good = decks.map((d, i) => [d, i]).filter(([d]) => !d.personal && d.cards && d.cards.main && d.cards.main.length).map(([, i]) => i);
  const other = p => (p === 'p1' ? 'p2' : 'p1');
  let RANDOM = 0;
  // a legal-looking deck of random cards
  function randomDeck(i, rnd) {
    const uniq = [...new Map(cards.map(c => [c.name, c])).values()], leg = uniq.filter(c => c.type === 'Legend'), L = leg[rnd(leg.length)], dom = L.domain || [];
    const fit = uniq.filter(c => ['Unit', 'Gear', 'Spell'].includes(R.fixCard(c).type) && c.supertype !== 'Token' && (c.domain || []).every(d => d === 'Colorless' || dom.includes(d)));
    const champs = fit.filter(c => c.supertype === 'Champion'), champ = champs[rnd(champs.length)], main = [];
    while (main.length < 13) { const c = fit[rnd(fit.length)]; if (!main.some(x => x.id === c.id) && c !== champ) main.push({ id: c.id, n: 3 }); }
    const runes = uniq.filter(c => c.type === 'Rune' && / Rune$/.test(c.name) && (c.domain || []).some(d => dom.includes(d))), bfs = uniq.filter(c => c.type === 'Battlefield');
    return { name: 'R' + i, cards: { legend: [{ id: L.id, n: 1 }], champion: [{ id: champ.id, n: 1 }], main, runes: runes.map(r => ({ id: r.id, n: 12 / runes.length })), battlefields: [0, 0, 0].map(() => ({ id: bfs[rnd(bfs.length)].id, n: 1 })) } };
  }
  process.on('message', ({ ids, file, random }) => {
    RANDOM = random;
    const gz = zlib.createGzip(), ws = fs.createWriteStream(file); gz.pipe(ws);
    for (const i of ids) {
      const tr = play(i);
      gz.write(JSON.stringify(tr) + '\n');
      process.send({ game: { [tr.mode]: 1, actions: tr.acts.length, winners: tr.end.winner ? 1 : 0, crashes: tr.end.crash ? 1 : 0, refused: tr.acts.filter(a => a[2]).length } });
    }
    gz.end(); ws.on('finish', () => process.send({ end: true }));
  });

  function play(i) {
    RNG = mulberry32(0x9E3779B9 ^ (i * 2654435761));
    const rnd = n => Math.floor(Math.random() * n);
    const d1 = RANDOM ? randomDeck(i, rnd) : good[rnd(good.length)], d2 = RANDOM ? randomDeck(i, rnd) : good[rnd(good.length)];
    const mode = !RANDOM && i % 3 === 2 ? 'manual' : 'ai', human = rnd(2) ? 'p1' : 'p2';
    // the hard level thinks against the clock (~1 min a game): 2% of the seats
    const pick = () => { const r = Math.random(); return r < 0.02 ? 'hard' : r < 0.5 ? 'easy' : 'normal'; };
    const lv = { p1: pick(), p2: pick() };
    const s = g.newState();
    const tr = { i, d1, d2, mode, lv, acts: [], end: {} };
    if (mode === 'manual') { tr.human = human; s.seats = { [human]: { name: 'Humain' }, [other(human)]: { name: 'IA' } }; s.auto = { [other(human)]: true }; }
    else { s.seats = { p1: { name: 'A' }, p2: { name: 'B' } }; s.auto = { p1: true, p2: true }; }
    tr.seats = s.seats; tr.auto = s.auto;
    const apply = a => {
      REC = [];
      let err;
      try { err = g.apply(s, a) || null; } catch (e) { err = 'THROW ' + String(e.message || e); }
      const rec = REC; REC = null;
      tr.acts.push([a.type === 'start' ? { type: 'start', decks: { p1: d1, p2: d2 } } : a, rec, err, digest(s)]);
      if (err && err.startsWith('THROW')) throw new Error(err);
      return err;
    };
    const mem = { p1: {}, p2: {} };
    try {
      apply({ type: 'start', cards, decks: { p1: RANDOM ? d1 : decks[d1], p2: RANDOM ? d2 : decks[d2] } });
      tr.cd = cdDigest(s);
      let steps = 0;
      if (mode === 'ai') {
        while (s.stage !== 'main' && steps++ < 60) for (const p of ['p1', 'p2']) { const a = AI.next(s, p, lv[p], mem[p]); if (a) apply({ ...a, seat: p, p }); }
        while (!s.winner && s.turn < 40 && steps++ < 5000) {
          let p = s.active, a = RANDOM && Math.random() < 0.4 ? chaosPlay(s, p) || chaosActivate(s, p) : null;
          if (mem[p].no) { a = null; mem[p].no = 0; } // refused just now: the AI plays the next one
          if (!a) a = AI.next(s, p, lv[p], mem[p]);
          if (!a) { p = other(p); a = AI.next(s, p, lv[p], mem[p]); }
          if (!a) break;
          if (apply({ ...a, seat: p, p })) { mem[p].q = []; mem[p].no = 1; AI.forget(); }
        }
      } else {
        let stall = 0;
        while (!s.winner && s.turn < 40 && steps++ < 6000) {
          const first = s.pending ? s.pending.to : Math.random() < 0.3 ? human : s.active || 'p1';
          let acted = false;
          for (const p of [first, other(first)]) {
            const a = p === human ? humanNext(s, p, mem[p]) : AI.next(s, p, lv[p], mem[p]);
            if (!a) continue;
            if (apply({ ...a, seat: p, p })) { mem[p].q = []; mem[p].hq = []; AI.forget(); } else acted = true;
            break;
          }
          stall = acted ? 0 : stall + 1;
          if (stall > 30) break;
        }
      }
    } catch (e) { tr.end.crash = String(e.stack || e).split('\n').slice(0, 3).join(' | '); }
    tr.end.winner = s.winner || null; tr.end.turn = s.turn;
    RNG = Math.random;
    return tr;

    // stress.js humanNext (manual seat), Math.random from the game's stream
    function humanNext(s, me, mem) {
      const pl = s.players[me];
      if (mem.hq && mem.hq.length) return mem.hq.shift();
      if (s.stage === 'mulligan' && pl.mullNew) return { type: 'mullConfirm' };
      if (s.stage !== 'main') return AI.next(s, me, 'normal', mem);
      if (s.active === me && s.started === s.turn && mem.chores !== s.turn && !(s.chain || []).length && !s.showdown && !s.pending) {
        mem.chores = s.turn;
        const held = s.bfs.filter(b => b.ctrl === me).length;
        mem.hq = [{ type: 'readyAll' }, ...(held ? [{ type: 'score', delta: held, reason: 'tenir' }] : []), { type: 'channel', n: s.turn <= 2 && s.first !== me ? 3 : 2 }, { type: 'draw', n: 1 }];
        return mem.hq.shift();
      }
      if (s.active === me && !(s.chain || []).length && !s.showdown && !s.pending) {
        const isU = c => g.cd(s, c).type === 'Unit';
        const i = s.bfs.findIndex(b => b.units[me].some(isU) && b.units[other(me)].some(isU));
        if (i >= 0) return { type: 'fight', bf: i, att: me };
        const j = s.bfs.findIndex(b => b.units[me].some(isU) && !b.units[other(me)].length && b.ctrl !== me);
        if (j >= 0) return { type: 'conquer', bf: j };
      }
      let a = Math.random() < 0.35 ? chaosPlay(s, me) || (Math.random() < 0.3 ? chaosActivate(s, me) : null) : null;
      if (!a) a = AI.next(s, me, 'normal', mem);
      if (a && a.type === 'chainResolve' && Math.random() < 0.15) a = { ...a, apply: false };
      if (!a || a.type !== 'play') return a;
      const f = g.find(s, a.iid);
      if (!f || !['hand', 'champion'].includes(f.zone)) return a;
      const plan = R.planCost(g.runesOf(s, me), null, R.cardCost(g.cd(s, f.c)));
      if (!plan) {
        const top = (s.chain || [])[(s.chain || []).length - 1];
        if (top && top.cb.by !== me) return { type: 'chainPass' };
        if (s.showdown && s.showdown.focus === me && !top) return { type: 'pass' };
        return s.active === me && !top && !s.showdown ? { type: 'endTurn' } : null;
      }
      mem.hq = [...plan.ex.map(iid => ({ type: 'exhaust', iid, value: true })), ...plan.rc.map(iid => ({ type: 'recycle', iid })), a];
      return mem.hq.shift();
    }
    function chaosActivate(s, me) {
      if (s.stage !== 'main' || s.pending || (s.chain || []).length) return null;
      const pl = s.players[me], cs = [...pl.zones.legend, ...pl.zones.base, ...s.bfs.flatMap(b => b.units[me])].filter(c => !c.ex);
      const opts = cs.flatMap(c => R.abilities(g.cd(s, c)).map(ab => ({ c, ab }))).filter(x => !g.abilityBlocked(s, me, x.c, x.ab));
      if (!opts.length) return null;
      const x = opts[Math.floor(Math.random() * opts.length)];
      const units = [...['p1', 'p2'].flatMap(p => s.players[p].zones.base), ...s.bfs.flatMap(b => [...b.units.p1, ...b.units.p2])];
      return { type: Math.random() < 0.15 && /\[Empower\]/.test(g.cd(s, x.c).text || '') ? 'empower' : 'activate', iid: x.c.iid, k: x.ab.i, targets: units.length ? [units[Math.floor(Math.random() * units.length)].iid] : [], bf: s.bfs.length ? Math.floor(Math.random() * s.bfs.length) : undefined };
    }
    function chaosPlay(s, me) {
      if (s.stage !== 'main' || s.pending) return null;
      const top = (s.chain || [])[(s.chain || []).length - 1];
      if (top && top.cb.by === me) return null;
      const mine = s.active === me && !top && !s.showdown;
      const hand = s.players[me].zones.hand.filter(c => { const d = g.cd(s, c), k = R.kw(d.text); return ['Unit', 'Spell', 'Gear'].includes(d.type) && (mine || k.reaction || (!top && k.action)) && R.planCost(g.runesOf(s, me), null, R.cardCost(d)); });
      if (!hand.length) return null;
      const c = hand[Math.floor(Math.random() * hand.length)], d = g.cd(s, c);
      const units = [...['p1', 'p2'].flatMap(p => s.players[p].zones.base), ...s.bfs.flatMap(b => [...b.units.p1, ...b.units.p2])].filter(u => g.cd(s, u).type === 'Unit');
      const n = d.type === 'Spell' ? Math.floor(Math.random() * 3) : 0;
      const targets = Array.from({ length: n }, () => units[Math.floor(Math.random() * units.length)]).filter(Boolean).map(u => u.iid);
      return { type: 'play', iid: c.iid, targets: [...new Set(targets)], bf: s.bfs.length ? Math.floor(Math.random() * s.bfs.length) : undefined };
    }
  }
}
