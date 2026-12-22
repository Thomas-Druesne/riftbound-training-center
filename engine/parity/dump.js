// Parity harness: replays a recorded game in the JS engine up to action k (feeding the recorded random numbers) and
// prints the canonical state after it, for replay.py --diff to find the field where Python differs.
// Usage: node engine/parity/dump.js <trace.jsonl.gz> <game i> <action k>
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..', '..');
const { canonical } = require('./record.js');
const [file, gi, ki] = process.argv.slice(2);
const tr = zlib.gunzipSync(fs.readFileSync(file)).toString('utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).find(t => t.i === +gi);
if (!tr) { console.error('game not found'); process.exit(1); }
const g = require(path.join(ROOT, 'game.js'));
const cards = require(path.join(ROOT, 'data', 'cards.json')), decks = require(path.join(ROOT, 'data', 'decks.json'));
const s = g.newState();
s.seats = tr.seats; s.auto = tr.auto;
for (let k = 0; k <= +ki && k < tr.acts.length; k++) {
  let [a, rng] = tr.acts[k];
  if (a.type === 'start') a = { type: 'start', cards, decks: { p1: decks[a.decks.p1] || a.decks.p1, p2: decks[a.decks.p2] || a.decks.p2 } };
  let j = 0;
  Math.random = () => { if (j >= rng.length) throw new Error('rng out'); return rng[j++]; };
  try { g.apply(s, a); } catch (e) { /* recorded as THROW: the state is kept as is */ }
}
process.stdout.write(canonical(s));
