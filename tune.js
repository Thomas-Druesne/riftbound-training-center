// Self-play tuning of the AI weights (ai.js DEF, learned values in data/ai-weights-<profile>.json).
// A challenger (the current weights, a few of them nudged at random) plays the current weights on the same deck pairs
// with the seats swapped; it replaces them only if it wins clearly (sequential test over 3 stages of --stage games:
// >= 51% after the first, >= 53% after two, >= 54.5% after three). At the end, the learned weights play the hand-set ones. Every game also feeds a play-quality check of the current weights: actions the engine
// refused, games stuck, and cards kept in hand at the end of a turn while they could have been paid ("held cards").
// Usage: node tune.js --profile hard|pro [--minutes 60] [--workers N] [--stage 64]
// Engine profiles: 'hard' = menu "Adversaire confirmé", 'pro' = menu "Pro Player". Run by .github/workflows/ai-tuning.yml.
const fs = require('fs'), path = require('path'), os = require('os'), { fork } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const MENU = { hard: 'normal', pro: 'hard' }; // ai.js PROFILE: menu level -> engine profile
const other = p => (p === 'p1' ? 'p2' : 'p1');

if (process.argv.includes('--worker')) {
  // a worker plays the games it is sent: { profile, games: [{ d1, d2, w1, w2, champ }] } -> results
  const g = require('./game'), AI = require('./ai'), R = require('./rules');
  const all = require('./data/cards.json'), decks = require('./data/decks.json');
  process.on('message', ({ profile, games }) => {
    const out = games.map(x => play(x));
    process.send(out);
    function play({ d1, d2, w1, w2, champ }) {
      const s = g.newState(); s.seats = { p1: { name: 'A' }, p2: { name: 'B' } }; s.auto = { p1: true, p2: true };
      const q = { refused: 0, stuck: 0, held: {}, seen: {}, odd: {} };
      try {
        const e = g.apply(s, { type: 'start', cards: all, decks: { p1: decks[d1], p2: decks[d2] } }); if (e) throw new Error(e);
        const mem = { p1: { weights: { ...AI.TUNED, [profile]: w1 } }, p2: { weights: { ...AI.TUNED, [profile]: w2 } } }; let steps = 0;
        while (s.stage !== 'main' && steps++ < 60) for (const p of ['p1', 'p2']) { const a = AI.next(s, p, MENU[profile], mem[p]); if (a) g.apply(s, { ...a, seat: p, p }); }
        while (!s.winner && s.turn < 40 && steps++ < 5000) {
          let p = s.active, a = AI.next(s, p, MENU[profile], mem[p]);
          if (!a) { p = other(p); a = AI.next(s, p, MENU[profile], mem[p]); }
          if (!a) { if (p === champ || other(p) === champ) q.stuck++; break; }
          if (a.type === 'endTurn' && p === champ) heldCards(s, p, q);
          const odd = a.type === 'play' && p === champ ? oddTargets(s, p, a) : [];
          if (g.apply(s, { ...a, seat: p, p })) { mem[p].q = []; AI.forget(); if (p === champ) q.refused++; }
          else for (const k of odd) q.odd[k] = (q.odd[k] || 0) + 1;
        }
      } catch (err) { return { winner: null, error: String(err.stack || err).split('\n').slice(0, 3).join(' | '), q }; }
      return { winner: s.winner || null, turns: s.turn, q };
    }
    // a pump cast on an enemy unit, a hit on my own (Discipline on the opponent's unit, Gust on mine in a fight)
    // (only real choices: a unit of either side allowed, every targeted effect given its target)
    function oddTargets(s, p, a) {
      const f = g.find(s, a.iid), out = []; if (!f || !(a.targets || []).length) return out;
      const d = g.cd(s, f.c), tg = a.targets.slice(), fx = R.playFx(d);
      if (fx.filter(e => e.kind === 'target').length !== tg.length) return out;
      for (const e of fx) {
        if (e.kind !== 'target') continue;
        const id = tg.shift(), t = id && g.find(s, id); if (!t || !t.p || e.side !== 'any') continue;
        const buff = ['might', 'assault', 'shield', 'double', 'ready'].includes(e.op) && !(typeof e.n === 'number' && e.n < 0);
        const harm = ['dmg', 'dmgSplash', 'kill', 'stun', 'deck', 'hand', 'recall'].includes(e.op) || (e.op === 'might' && e.n < 0);
        const k = buff && t.p !== p ? 'pump sur une unité ennemie' : harm && t.p === p ? `${e.op} sur ma propre unité${s.showdown ? ' (en combat)' : ''}` : null;
        if (k) out.push(d.name + ' : ' + k);
      }
      return out;
    }
    // cards left in hand at the end of my turn that I could still have paid (Units, Spells, Gear; not reactions kept up)
    function heldCards(s, p, q) {
      const pl = s.players[p];
      for (const c of pl.zones.hand) {
        const d = g.cd(s, c); if (!['Unit', 'Spell', 'Gear'].includes(d.type)) continue;
        q.seen[d.name] = (q.seen[d.name] || 0) + 1;
        const k = R.kw(d.text); if (k.reaction) continue;
        if (R.planCost(g.runesOf(s, p), pl.pool || { e: 0, p: [] }, g.costNow(s, p, d))) q.held[d.name] = (q.held[d.name] || 0) + 1;
      }
    }
  });
  return;
}

const PROFILE_DEFAULT_STAGE = () => (arg('profile', 'hard') === 'pro' ? 64 : 200); // 'hard' games are fast: bigger samples, fewer false wins
const PROFILE = arg('profile', 'hard'), MINUTES = +arg('minutes', 60), WORKERS = +arg('workers', os.cpus().length), STAGE = +arg('stage', PROFILE_DEFAULT_STAGE());
if (!MENU[PROFILE]) { console.error('profile: hard | pro'); process.exit(1); }
const AI = require('./ai'), decks = require('./data/decks.json');
const DEF = AI.DEF[PROFILE], KEYS = Object.keys(DEF);
const FILE = path.join(__dirname, 'data', `ai-weights-${PROFILE}.json`), REPORT = path.join(__dirname, 'reports', `ai-tuning-${PROFILE}.md`);
const saved = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { profile: PROFILE, games: 0, history: [], weights: {} };
let champ = { ...DEF, ...saved.weights };
const good = decks.map((d, i) => [d, i]).filter(([d]) => !d.personal && d.cards && d.cards.main && d.cards.main.length).map(([, i]) => i);
const t0 = Date.now(), left = () => MINUTES * 60e3 - (Date.now() - t0);
const pool = Array.from({ length: WORKERS }, () => fork(__filename, ['--worker'], { env: { ...process.env, PRO_MS: process.env.PRO_MS || '60' } }));
const runOn = (w, games) => new Promise(res => { w.once('message', res); w.send({ profile: PROFILE, games }); });
const Q = { refused: 0, stuck: 0, errors: [], held: {}, seen: {}, odd: {}, games: 0 };
const log = [];

// n games, challenger vs champion: each deck pair twice, seats swapped
async function match(chal, n) {
  const games = [];
  for (let i = 0; i < n / 2; i++) {
    const a = good[Math.floor(Math.random() * good.length)], b = good[Math.floor(Math.random() * good.length)];
    games.push({ d1: a, d2: b, w1: chal, w2: champ, champ: 'p2', chal: 'p1' }, { d1: a, d2: b, w1: champ, w2: chal, champ: 'p1', chal: 'p2' });
  }
  const chunks = pool.map((_, k) => games.filter((_, i) => i % pool.length === k));
  const res = (await Promise.all(pool.map((w, k) => (chunks[k].length ? runOn(w, chunks[k]) : [])))).flatMap((r, k) => r.map((x, i) => ({ ...x, g: chunks[k][i] })));
  let pts = 0;
  for (const r of res) {
    pts += r.winner === r.g.chal ? 1 : r.winner === r.g.champ ? 0 : 0.5;
    Q.games++; Q.refused += r.q.refused; Q.stuck += r.q.stuck; if (r.error && Q.errors.length < 10) Q.errors.push(r.error);
    for (const [k, v] of Object.entries(r.q.held)) Q.held[k] = (Q.held[k] || 0) + v;
    for (const [k, v] of Object.entries(r.q.seen)) Q.seen[k] = (Q.seen[k] || 0) + v;
    for (const [k, v] of Object.entries(r.q.odd || {})) Q.odd[k] = (Q.odd[k] || 0) + v;
  }
  return { pts, n: res.length };
}
const nudge = () => {
  const c = { ...champ }, keys = KEYS.slice().sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 3));
  for (const k of keys) { const z = Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random()); c[k] = Math.max(0, +(c[k] * Math.exp(0.3 * z) + (c[k] === 0 ? 0.1 * Math.abs(z) : 0)).toFixed(3)); }
  return { c, keys };
};

(async () => {
  let iter = 0, accepted = 0, sec = 0; // sec: seconds per stage
  while (true) {
    const ts = Date.now();
    if (iter && left() < 5 * sec * 1000) break; // time for a full test (3 stages) + the final check (2 stages)
    if (left() <= 0) break;
    iter++;
    const { c, keys } = nudge();
    let pts = 0, n = 0, ok = true;
    for (const need of [0.51, 0.53, 0.545]) {
      const r = await match(c, STAGE); pts += r.pts; n += r.n;
      if (pts / n < need) { ok = false; break; }
    }
    const desc = keys.map(k => `${k} ${champ[k]} → ${c[k]}`).join(', ');
    log.push(`| ${iter} | ${desc} | ${(100 * pts / n).toFixed(1)} % sur ${n} | ${ok ? '**adopté**' : 'rejeté'} |`);
    console.log(`#${iter} ${desc}: ${(100 * pts / n).toFixed(1)}% / ${n} ${ok ? 'ACCEPT' : 'reject'}`);
    if (ok) {
      accepted++; champ = c;
      saved.history = [...(saved.history || []), { date: new Date().toISOString().slice(0, 10), change: desc, score: +(pts / n).toFixed(3), games: n }].slice(-40);
    }
    saved.games = (saved.games || 0) + n;
    sec = Math.max(sec, (Date.now() - ts) / 1000 / (n / STAGE)); // longest stage so far
  }
  // the learned weights against the hand-set ones (the champion's seat plays 'champ', the challenger's seat DEF)
  let vsDef = null;
  if (KEYS.some(k => champ[k] !== DEF[k])) { const r = await match({ ...DEF }, 2 * STAGE); vsDef = { pct: 100 * (1 - r.pts / r.n), n: r.n }; }
  pool.forEach(w => w.kill());
  const diff = Object.fromEntries(KEYS.filter(k => champ[k] !== DEF[k]).map(k => [k, champ[k]]));
  fs.writeFileSync(FILE, JSON.stringify({ profile: PROFILE, menu: MENU[PROFILE], updated: new Date().toISOString(), games: saved.games, history: saved.history, weights: diff }, null, 1) + '\n');
  // report
  const held = Object.entries(Q.held).map(([k, v]) => [k, v, Q.seen[k] || v]).filter(([, v, s]) => v >= 3).sort((a, b) => b[1] / b[2] - a[1] / a[2] || b[1] - a[1]).slice(0, 20);
  const md = [`# Réglage de l’IA par auto-apprentissage — ${PROFILE === 'pro' ? 'Pro Player' : 'Adversaire confirmé'} (profil \`${PROFILE}\`)`, '',
    `Dernière session : ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · ${iter} essais · ${accepted} adopté${accepted > 1 ? 's' : ''} · ${Q.games} parties · ${MINUTES} min max · ${WORKERS} processus.`,
    `Total depuis le début : ${saved.games} parties.`,
    vsDef ? `Poids appris contre poids de départ : **${vsDef.pct.toFixed(1)} %** de victoires sur ${vsDef.n} parties.` : 'Poids appris = poids de départ.', '',
    '## Poids actuels (différents des valeurs de départ)', '', '| Poids | Départ | Actuel |', '|---|---|---|',
    ...KEYS.filter(k => champ[k] !== DEF[k]).map(k => `| ${k} | ${DEF[k]} | ${champ[k]} |`), '',
    '## Qualité de jeu des poids actuels (toutes les parties de la session)', '',
    `- Actions refusées par le moteur : ${Q.refused} (${(Q.refused / Math.max(1, Q.games)).toFixed(2)} par partie)`,
    `- Parties bloquées : ${Q.stuck}`, `- Erreurs : ${Q.errors.length}${Q.errors.length ? '\n  - ' + Q.errors.join('\n  - ') : ''}`, '',
    'Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :', '',
    '| Carte | Fins de tour payable en main | Fins de tour en main |', '|---|---|---|', ...held.map(([k, v, s]) => `| ${k} | ${v} | ${s} |`), '',
    'Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :', '',
    '| Carte : ciblage | Fois |', '|---|---|', ...Object.entries(Q.odd).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `| ${k} | ${v} |`), '',
    '## Essais de cette session', '', '| # | Changement | Score du challenger | Résultat |', '|---|---|---|---|', ...log, '',
    '## Changements adoptés (40 derniers)', '', ...(saved.history || []).slice().reverse().map(h => `- ${h.date} : ${h.change} (${(100 * h.score).toFixed(1)} % sur ${h.games})`), ''].join('\n');
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, md);
  console.log(`done: ${iter} tries, ${accepted} accepted, ${Q.games} games, refused ${Q.refused}, stuck ${Q.stuck}, errors ${Q.errors.length}`);
})();
