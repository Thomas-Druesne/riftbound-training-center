// Card resolution check by self-play: node check-cards.js [--set OGN|ALL] [--games 200] [--level hard]
// --set ALL: every set mixed, the decks take cards from all sets so cards of different sets meet
// Builds decks out of one set's cards (every card of the set gets played, round-robin), lets two AIs play them,
// and lists per card what did not resolve by itself: crashes, effects left to the player ("à appliquer à la main"),
// plays the engine refused, effects with no legal target. Writes reports/card-check-<set>.md (French).
const fs = require('fs');
const g = require('./game'), AI = require('./ai');
const all = require('./data/cards.json').map(require('./rules').fixCard);
const banned = new Set(require('./rules').BANNED), legal = all.filter(c => !banned.has(c.name)); // banned cards are coded but never put in a deck
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const SET = String(arg('set', 'OGN')).toUpperCase(), GAMES = +arg('games', 200), LEVEL = arg('level', 'hard');
const other = p => (p === 'p1' ? 'p2' : 'p1');
const byId = new Map(all.map(c => [c.id, c]));
const ALL = SET === 'ALL', seenName = new Set();
const inSet = legal.filter(c => (ALL || c.set === SET) && !seenName.has(c.type + c.name) && seenName.add(c.type + c.name)); // a reprint counts once
const doms = c => (c.domain || []).filter(x => x !== 'Colorless');
const legends = legal.filter(c => c.type === 'Legend' && doms(c).length === 2);
const playable = inSet.filter(c => ['Unit', 'Spell', 'Gear'].includes(c.type) && c.supertype !== 'Token' && !/^Token/.test(c.supertype || ''));
const runeOf = d => all.find(c => c.type === 'Rune' && c.name === d + ' Rune');
const bfs = legal.filter(c => c.type === 'Battlefield' && (ALL || c.set === SET) && !/token/i.test(c.supertype || ''));
const bfsAny = legal.filter(c => c.type === 'Battlefield');

// one deck around the card to test: a legend of its domains, 40 cards of those domains from the set (the card x3)
let rr = 0;
function deckFor(focus) {
  const fd = doms(focus);
  const L = legends.filter(l => fd.every(d => doms(l).includes(d)));
  const leg = L.length ? L[rr++ % L.length] : legends[rr++ % legends.length], ld = doms(leg);
  const champ = legal.find(c => c.supertype === 'Champion' && c.type === 'Unit' && (c.tags || []).some(t => (leg.tags || []).includes(t)) && doms(c).every(d => ld.includes(d)));
  const pool = playable.filter(c => doms(c).every(d => ld.includes(d)) && c.id !== focus.id && !(champ && c.id === champ.id));
  const main = [{ id: focus.id, n: 3 }];
  let n = 3;
  for (const c of pool.sort(() => Math.random() - 0.5)) { if (n >= 40) break; const k = Math.min(2, 40 - n); main.push({ id: c.id, n: k }); n += k; }
  const fill = legal.filter(c => c.type === 'Unit' && !c.supertype && doms(c).length === 1 && ld.includes(doms(c)[0]));
  while (n < 40) { main.push({ id: fill[n % fill.length].id, n: 1 }); n++; }
  const bf = (bfs.length >= 3 ? bfs : bfsAny).slice().sort(() => Math.random() - 0.5).slice(0, 3);
  return { name: 'check ' + focus.name, cards: { legend: [{ id: leg.id, n: 1 }], champion: champ ? [{ id: champ.id, n: 1 }] : [], main, runes: ld.map(d => ({ id: runeOf(d).id, n: 6 })), battlefields: bf.map(b => ({ id: b.id, n: 1 })) } };
}

const stat = {}; // card name -> { played, crash, remind, refused, noTarget, notes: Set }
const S = n => stat[n] || (stat[n] = { played: 0, crash: 0, remind: 0, refused: 0, noTarget: 0, notes: new Set() });
let crashes = 0, stuck = 0, done = 0;
const [SH, NSH] = String(arg('shard', '0/1')).split('/').map(Number); // --shard 2/4: this run tests a quarter of the cards (runs in parallel)
const focusList = playable.filter((c, i) => i % NSH === SH).sort(() => Math.random() - 0.5);
for (let gi = 0; gi < GAMES; gi++) {
  const f1 = focusList[(2 * gi) % focusList.length], f2 = focusList[(2 * gi + 1) % focusList.length];
  const s = g.newState(); s.seats = { p1: { name: 'A' }, p2: { name: 'B' } }; s.auto = { p1: true, p2: true };
  const mem = { p1: {}, p2: {} };
  let last = null, seen = 0;
  const scan = () => { // new log lines: effects left to the player, no legal target; attributed to the card named in them
    for (; seen < s.log.length; seen++) {
      const m = s.log[seen].msg || '';
      const card = (/\(([^()]+)\)[^()]*$/.exec(m) || [])[1];
      if (/à appliquer à la main/.test(m)) { const n = (/^↳ ([^:]+) :/.exec(m) || [])[1] || card || last; if (n) { S(n.trim()).remind++; S(n.trim()).notes.add(m.slice(0, 160)); } }
      if (/aucune cible valide|aucune carte possible/.test(m)) { const n = (/^([^:]+) :/.exec(m) || [])[1]; if (n) S(n.trim()).noTarget++; }
    }
  };
  try {
    const e = g.apply(s, { type: 'start', cards: all, decks: { p1: deckFor(f1), p2: deckFor(f2) } }); if (e) throw new Error(e);
    let steps = 0;
    while (s.stage !== 'main' && steps++ < 60) for (const p of ['p1', 'p2']) { const a = AI.next(s, p, LEVEL, mem[p]); if (a) g.apply(s, { ...a, seat: p, p }); }
    while (!s.winner && s.turn < 40 && steps++ < 5000) {
      let p = s.active, a = AI.next(s, p, LEVEL, mem[p]);
      if (!a) { p = other(p); a = AI.next(s, p, LEVEL, mem[p]); }
      if (!a) { stuck++; break; }
      const fc = (a.type === 'play' || a.type === 'activate') && g.find(s, a.iid);
      const nm = fc ? g.cd(s, fc.c).name : null;
      if (nm) last = nm;
      const err = g.apply(s, { ...a, seat: p, p });
      if (err) { mem[p].q = []; AI.forget(); if (nm) { S(nm).refused++; S(nm).notes.add('refusé : ' + String(err).slice(0, 120)); } }
      else if (nm && a.type === 'play') S(nm).played++;
      scan();
    }
  } catch (err) { crashes++; const n = last || '?'; S(n).crash++; S(n).notes.add('crash : ' + String(err.stack || err).split('\n').slice(0, 2).join(' | ').slice(0, 200)); }
  done++;
}
const rows = Object.entries(stat).filter(([, x]) => x.crash || x.remind || x.refused).sort((a, b) => (b[1].crash - a[1].crash) || (b[1].remind + b[1].refused) - (a[1].remind + a[1].refused));
const never = focusList.filter(c => !(stat[c.name] && stat[c.name].played)).map(c => c.name);
const out = [`# Vérification des cartes ${SET} (${done} parties IA contre IA, niveau ${LEVEL})`, '',
  `Plantages : ${crashes} · parties bloquées : ${stuck} · cartes testées jouées au moins une fois : ${focusList.length - never.length}/${focusList.length}`, '',
  '| Carte | Jouée | Plantage | À la main | Refusée | Sans cible | Détail |', '|---|---|---|---|---|---|---|',
  ...rows.map(([n, x]) => `| ${n} | ${x.played} | ${x.crash} | ${x.remind} | ${x.refused} | ${x.noTarget} | ${[...x.notes].slice(0, 2).join(' / ').replace(/\|/g, '/')} |`),
  '', `Jamais jouées par l'IA : ${never.join(', ') || 'aucune'}`];
fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync(`reports/card-check-${SET.toLowerCase()}${NSH > 1 ? '-' + SH : ''}.md`, out.join('\n') + '\n');
console.log(out.slice(0, 4).join('\n')); console.log(rows.slice(0, 40).map(([n, x]) => `${n}: crash ${x.crash}, main ${x.remind}, refus ${x.refused} — ${[...x.notes][0] || ''}`).join('\n'));
console.log('jamais jouées:', never.length, never.slice(0, 40).join(', '));
