// Riftbound Training Center - local server (zero dependencies).
// Serves the UI, caches card DATA (no images) from Riftcodex, stores decks, and syncs games over SSE.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const game = require('./game');
// Trust the Windows/OS certificate store too (antivirus / missing intermediate certs break Node's bundled CA list).
try { const tls = require('tls'); tls.setDefaultCACertificates([...tls.getCACertificates('default'), ...tls.getCACertificates('system')]); } catch {}

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const PUB = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data');
const CARDS_FILE = path.join(DATA, 'cards.json');
const DECKS_FILE = path.join(DATA, 'decks.json');
fs.mkdirSync(DATA, { recursive: true });

// ---------- card database ----------
let cards = null;
let cardsLoading = null;

function slim(c) {
  const k = c.classification || {}, a = c.attributes || {}, m = c.metadata || {};
  return {
    id: c.id, name: c.name, code: (c.riftbound_id || '').toLowerCase(), num: c.collector_number,
    type: k.type, supertype: k.supertype, rarity: k.rarity, domain: k.domain || [],
    energy: a.energy, might: a.might, power: a.power,
    text: (c.text && c.text.plain) || '', img: (c.media && c.media.image_url) || '',
    tags: c.tags || [], set: c.set && c.set.set_id, setLabel: c.set && c.set.label,
    landscape: c.orientation === 'landscape',
    alt: !!(m.alternate_art || m.overnumbered || m.signature),
  };
}

// Primary source: the official card gallery (playriftbound.com), which carries every set including the newest.
const decodeHtml = s => s.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&');
// the official feed mistypes some cards (Invigorating Bloom a "Unit" with no Might, Siren of the Shallows a "Spell" with
// Might): a unit always has Might, a non-equipment card never does; Gear vs Spell by what stays on the board
const GEAR_TEXT = /\[Deploy\]|When you play this|kill this|:rb_exhaust:|Your units have|leaves the board/i;
function fixType(o) {
  if (o.type === 'Unit' && o.might == null) o.type = GEAR_TEXT.test(o.text) ? 'Gear' : 'Spell';
  else if (o.might != null && (o.type === 'Spell' || (o.type === 'Gear' && !/Equip|Attach/.test(o.text)))) o.type = 'Unit'; // a gear's Might is an equipment bonus
  return o;
}
function officialSlim(c) {
  const acc = (c.cardImage && c.cardImage.accessibilityText) || '';
  const type = ((c.cardType && c.cardType.type && c.cardType.type[0]) || {}).label || (/^Riftbound (\w+)/.exec(acc) || [])[1] || 'Unit';
  const sup = ((c.cardType && c.cardType.superType) || []).map(t => t.label);
  const tags = (c.tags && c.tags.tags) || [];
  // legends are titled by their epithet only ("Void Burrower"): prefix the champion tag
  let name = c.name + (c.subtitle ? ', ' + c.subtitle : '');
  if (type === 'Legend' && tags[0]) name = tags[0] + ', ' + c.name;
  const html = [c.text, c.effect].map(t => (t && t.richText && t.richText.body) || '').join(' ');
  const text = decodeHtml(html.replace(/<br\s*\/?>/g, ' ').replace(/<\/p>\s*<p>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  const num = v => (v && v.value && typeof v.value.id === 'number' ? v.value.id : null);
  const m = /^[a-z]+-(\d+)[a-z]*(?:-star)?-(\d+)$/i.exec(c.id) || [];
  const alt = /-star-|\d[a-z]-/i.test(c.id) || (m[1] && +m[1] > +m[2]);
  return fixType({
    id: c.id, name, code: c.id.toLowerCase(), num: c.collectorNumber, type,
    supertype: ['Champion', 'Signature', 'Token', 'Basic'].find(x => sup.includes(x)) || null,
    rarity: c.rarity && c.rarity.value && c.rarity.value.label, domain: ((c.domain && c.domain.values) || []).map(v => v.label),
    energy: num(c.energy), power: num(c.power), might: num(c.might), text,
    img: (c.cardImage && c.cardImage.url) || '', tags, set: c.set && c.set.value && c.set.value.id, setLabel: c.set && c.set.value && c.set.value.label,
    landscape: c.orientation === 'landscape', alt: !!alt,
  });
}
async function fetchOfficial() {
  const html = await (await fetch('https://playriftbound.com/en-us/card-gallery/')).text();
  const m = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html);
  if (!m) throw new Error('galerie officielle illisible');
  let items = null;
  (function walk(o) {
    if (items || !o || typeof o !== 'object') return;
    if (Array.isArray(o) && o.length > 100 && o[0] && o[0].collectorNumber !== undefined) { items = o; return; }
    for (const k in o) walk(o[k]);
  })(JSON.parse(m[1]));
  if (!items) throw new Error('liste de cartes introuvable');
  return items.map(officialSlim);
}

// The gallery now serves some battlefields as a portrait scan (744x1039, art turned sideways): keep the previous
// landscape art of the card when we have one, so cards and playmats are not drawn rotated.
const imgDims = u => { const m = /(\d+)x(\d+)/.exec(u || ''); return m ? [+m[1], +m[2]] : null; };
const portrait = u => { const d = imgDims(u); return !!d && d[1] > d[0]; };
function keepLandscapeArt(out) {
  let prev = [];
  try { prev = JSON.parse(fs.readFileSync(CARDS_FILE, 'utf8')); } catch {}
  const old = new Map(prev.map(c => [c.id, c.img]));
  for (const c of out) if (c.landscape && portrait(c.img) && old.has(c.id) && !portrait(old.get(c.id))) c.img = old.get(c.id);
  return out;
}

async function fetchAllCards() {
  try {
    const out = keepLandscapeArt(await fetchOfficial());
    fs.writeFileSync(CARDS_FILE, JSON.stringify(out));
    return out;
  } catch (e) { console.warn('Galerie officielle indisponible, repli sur Riftcodex :', e.message); }
  const out = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const r = await fetch(`https://api.riftcodex.com/cards?size=100&page=${page}`);
    if (!r.ok) throw new Error('Riftcodex HTTP ' + r.status);
    const j = await r.json();
    pages = j.pages;
    out.push(...j.items.map(slim));
  }
  keepLandscapeArt(out);
  fs.writeFileSync(CARDS_FILE, JSON.stringify(out));
  return out;
}

function loadCards(force) {
  if (!force && cards) return Promise.resolve(cards);
  if (!force && fs.existsSync(CARDS_FILE)) return Promise.resolve(cards = JSON.parse(fs.readFileSync(CARDS_FILE, 'utf8')).map(require('./rules').fixCard));
  if (!cardsLoading) cardsLoading = fetchAllCards().then(c => (cards = c.map(require('./rules').fixCard))).finally(() => (cardsLoading = null));
  return cardsLoading;
}

// ---------- decks ----------
const readDecks = () => (fs.existsSync(DECKS_FILE) ? JSON.parse(fs.readFileSync(DECKS_FILE, 'utf8')) : []);
const writeDecks = d => fs.writeFileSync(DECKS_FILE, JSON.stringify(d, null, 1));

// ---------- rooms (one game each, joined with a tag) + SSE sync ----------
const AI = require('./ai');
const other = game.other;
const rooms = new Map();
const TAG_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LEVELS = { easy: 'Adversaire débutant', normal: 'Adversaire confirmé', hard: 'Pro Player' };

function newTag() {
  let t;
  do t = Array.from({ length: 5 }, () => TAG_CHARS[Math.floor(Math.random() * TAG_CHARS.length)]).join('');
  while (rooms.has(t));
  return t;
}
function makeRoom(mode, bo) {
  const r = { tag: newTag(), mode, state: game.newState(), clients: new Set(), ai: null, decks: {}, timer: null, seen: Date.now(), keys: {},
    match: { bo: bo === 3 ? 3 : 1, wins: { p1: 0, p2: 0 }, game: 1, counted: null, ready: {}, base: {}, usedBf: { p1: [], p2: [] } } };
  rooms.set(r.tag, r);
  return r;
}
// each human seat gets a secret key on create / join: only its holder can act for that seat or see its hand
const newKey = (r, seat) => (r.keys[seat] = crypto.randomBytes(16).toString('hex'));
const seatOk = (r, seat, key) => ['p1', 'p2'].includes(seat) && !!r.keys[seat] && r.keys[seat] === key;
// online: rooms nobody has looked at for 2 hours are dropped (memory)
setInterval(() => {
  for (const r of rooms.values()) if (!r.clients.size && Date.now() - r.seen > 2 * 3600e3) { clearTimeout(r.timer); rooms.delete(r.tag); }
}, 10 * 60e3).unref();
function broadcast(r) {
  countWin(r);
  const on = seat => [...r.clients].some(c => c.seat === seat);
  const m = r.match, extra = { room: r.tag, mode: r.mode, ai: r.ai && { seat: r.ai.seat, level: r.ai.level }, online: { p1: on('p1'), p2: on('p2') },
    match: { bo: m.bo, wins: m.wins, game: m.game, ready: m.ready } };
  // each player also gets their own current deck list (sideboarding between games)
  for (const c of r.clients) {
    const d = r.decks[c.seat], mine = d && { name: d.name, cards: d.cards, base: m.base[c.seat] };
    // "Voir la main de l'IA" (Options): only ever the AI's hand, never a human opponent's
    c.res.write(`data: ${JSON.stringify({ ...game.viewFor(r.state, c.seat, c.aiHand && r.ai ? r.ai.seat : null), ...extra, myDeck: mine })}\n\n`);
  }
}
// match score (BO1 / BO3): a game counts once; an undo that removes the win removes it from the score too
function countWin(r) {
  const m = r.match, w = r.state.winner || null;
  if (m.counted === w) return;
  if (m.counted) m.wins[m.counted]--;
  if (w) m.wins[w]++;
  m.counted = w;
}
// after sideboarding the deck holds the same cards (main + sideboard) and keeps its main deck size
const countIds = list => (list || []).reduce((a, x) => ((a[x.id] = (a[x.id] || 0) + x.n), a), {});
function validSide(base, main, side) {
  if (!Array.isArray(main) || !Array.isArray(side) || [...main, ...side].some(x => !x || typeof x.id !== 'string' || !Number.isInteger(x.n) || x.n < 1)) return false;
  const a = countIds([...base.main, ...(base.side || [])]), b = countIds([...main, ...side]);
  const total = l => l.reduce((t, x) => t + x.n, 0);
  return total(main) === total(base.main) && Object.keys({ ...a, ...b }).every(id => a[id] === b[id]);
}
// next game of the match (or a rematch once the match is over): same seats, decks possibly sideboarded
async function nextGame(r) {
  clearTimeout(r.timer); r.timer = null;
  const seats = r.state.seats, m = r.match, prev = r.state;
  // a battlefield is chosen once per match: the ones picked in earlier games are no longer offered
  for (const p of ['p1', 'p2']) { const id = prev.bfPick && prev.bfPick[p]; if (id && id !== 'none') m.usedBf[p].push(id); }
  // a human's auto / manual switch carries over to the next game
  if (r.humanAuto) for (const p of Object.keys(r.humanAuto)) r.humanAuto[p] = !!(prev.auto || {})[p];
  r.state = game.newState(); r.state.seats = seats;
  // BO3, games 2 and 3: the loser of the previous game chooses who starts (a new match rolls the die again)
  r.chooser = prev.winner ? other(prev.winner) : null;
  if (m.wins.p1 * 2 > m.bo || m.wins.p2 * 2 > m.bo) {
    m.wins = { p1: 0, p2: 0 }; m.usedBf = { p1: [], p2: [] }; r.chooser = null;
    for (const p of ['p1', 'p2']) if (r.decks[p] && m.base[p]) r.decks[p] = { ...r.decks[p], cards: m.base[p] };
  }
  m.game++; m.counted = null; m.ready = {};
  if (r.ai) r.ai.mem = {};
  await startRoom(r);
}
async function startRoom(r) {
  await loadCards(false);
  // the AI always plays in auto mode; a human starts in auto mode unless their client asked otherwise
  r.state.auto = { ...(r.humanAuto || {}), ...(r.ai ? { [r.ai.seat]: true } : {}) };
  const err = game.apply(r.state, { type: 'start', decks: r.decks, cards, caller: r.ai ? other(r.ai.seat) : null, chooser: r.chooser || null, usedBf: r.match.usedBf });
  if (err) throw new Error(err);
  broadcast(r);
  aiTick(r);
}
const AI_SPEED = process.env.AI_SPEED != null ? Number(process.env.AI_SPEED) : 1; // tests: 0 = no pause
const AI_DELAY = { pass: 1400, chainPass: 1400, chainResolve: 1100, resolve: 1400, startTurn: 1600, fight: 1800, endTurn: 1300, play: 1300, move: 1000, chooseBf: 2000, callParity: 1800, chooseFirst: 1800, rollDice: 1600, mulligan: 2400 }; // slow enough to follow each action on screen
// The AI's next action. A bug in the AI must never freeze the game: fall back to the safe move (let the spell
// resolve, pass, answer the prompt, end the turn).
// peek: only look (AI.next advances the AI's plan in mem, so a look uses a copy)
function aiNext(r, peek) {
  const s = r.state, me = r.ai.seat;
  try { return AI.next(s, me, r.ai.level, peek ? structuredClone(r.ai.mem) : r.ai.mem); }
  catch (e) {
    console.error('AI error:', e);
    r.ai.mem = {};
    return aiFallback(r);
  }
}
// the simplest legal move: answer a prompt (decline / first choices), let the stack resolve, pass, end the turn
function aiFallback(r) {
  const s = r.state, me = r.ai.seat;
  {
    const top = s.chain && s.chain[s.chain.length - 1];
    if (s.pending) return s.pending.to === me ? (s.pending.kind === 'confirm' ? { type: 'resolve', yes: false } : s.pending.kind === 'mode' ? { type: 'resolve', modes: s.pending.opts.slice(0, s.pending.n).map(o => o.i) } : s.pending.kind === 'bf' ? { type: 'resolve', bf: s.pending.opts[0] } : { type: 'resolve', iids: s.pending.opt ? [] : s.pending.kind === 'discard' ? s.players[me].zones.hand.slice(0, s.pending.n).map(c => c.iid) : ['sacrifice', 'buff'].includes(s.pending.kind) ? [...s.players[me].zones.base, ...s.bfs.flatMap(b => b.units[me])].filter(c => game.cd(s, c).type === 'Unit' && c.iid !== s.pending.exclude).slice(0, 1).map(c => c.iid) : (s.pending.opts || []).slice(0, s.pending.n) }) : null;
    if (top) return top.cb.by !== me ? (top.cb.seen ? null : { type: 'chainPass' }) : top.cb.seen ? { type: 'chainResolve' } : null;
    if (s.showdown) return s.showdown.focus === me ? { type: 'pass' } : null;
    return s.active === me && s.stage === 'main' ? { type: 'endTurn' } : null;
  }
}
// AI plays one action at a time with a pause so the animations stay readable. The action is chosen again when the
// pause ends: the human may have played in between (a reaction on the stack...), and a stale choice would skip it.
// a human in auto mode who has nothing to answer the AI's card with lets it resolve at once (no waiting on a click)
function autoPass(r) {
  const s = r.state, h = other(r.ai.seat), top = s.chain && s.chain[s.chain.length - 1];
  if (!top || top.cb.by !== r.ai.seat || top.cb.seen || s.pending || !(s.auto || {})[h] || game.canRespond(s, h)) return false;
  return !game.apply(s, { type: 'chainPass', seat: h, p: h });
}
function aiTick(r) {
  if (!r.ai || r.timer || !rooms.has(r.tag)) return;
  if (autoPass(r)) broadcast(r);
  const first = aiNext(r, true);
  if (!first) return;
  r.timer = setTimeout(() => {
    r.timer = null;
    if (!rooms.has(r.tag)) return;
    const act = aiNext(r);
    if (!act) return;
    const err = game.apply(r.state, { ...act, seat: r.ai.seat, p: r.ai.seat });
    if (err) {
      r.ai.mem.q = []; AI.forget(); // replan from the current board (not the same refused choice again)
      if (++r.ai.errors > 6) { // keeps being refused: take the simplest legal move so the game never hangs
        console.error('AI refused 7x:', JSON.stringify(act), err);
        r.ai.errors = 0; r.ai.mem = {};
        const fb = aiFallback(r);
        if (fb) game.apply(r.state, { ...fb, seat: r.ai.seat, p: r.ai.seat });
      }
    } else r.ai.errors = 0;
    broadcast(r);
    aiTick(r);
  }, (AI_DELAY[first.type] || 1000) * AI_SPEED);
}
const deckById = id => readDecks().find(d => d.id === id);

// ---------- http ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };

function body(req) {
  return new Promise((ok, ko) => {
    let s = '';
    req.on('data', d => { s += d; if (s.length > 5e6) req.destroy(); });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { ko(e); } });
  });
}
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

function lanUrls() {
  return Object.values(os.networkInterfaces()).flat()
    .filter(i => i && i.family === 'IPv4' && !i.internal).map(i => `http://${i.address}:${PORT}`);
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/api/cards' && req.method === 'GET') {
      const R = require('./rules');
      // nt: units a spell chooses; ab: activated abilities (text, cost, number of targets)
      const extra = c => {
        const x = c.type === 'Spell' ? { nt: R.playFx(c).filter(e => e.kind === 'target').length } : {};
        const ab = R.abilities(c);
        if (ab.length) x.ab = ab.map(a => ({ text: a.text, e: a.cost.e, p: a.cost.p.length, nt: a.fx.filter(e => e.kind === 'target').length, kill: a.kill, xp: a.xp, other: a.other, disemp: a.disemp }));
        const alt = R.altCost(c.text), kx = { Equip: R.kwExtra(c.text, 'Equip'), Empower: R.kwExtra(c.text, 'Empower') };
        if (alt) x.altc = alt; if (kx.Equip || kx.Empower) x.kx = kx; // costs paid with cards: the client asks which ones
        return Object.keys(x).length ? { ...c, ...x } : c;
      };
      return json(res, 200, [...(await loadCards(false)).map(extra), ...R.SYNTH_TOKENS]);
    }
    if (p === '/api/cards/refresh' && req.method === 'POST') return json(res, 200, { count: (await loadCards(true)).length });
    if (p === '/api/info') return json(res, 200, { lan: lanUrls() });

    if (p === '/api/decks' && req.method === 'GET') return json(res, 200, readDecks());
    if (p === '/api/decks' && req.method === 'POST') {
      const d = await body(req);
      if (!d || typeof d.name !== 'string' || !d.cards) return json(res, 400, { error: 'deck invalide' });
      // [Unique]: only one card with that name in the deck (main, champion and sideboard together)
      const byId = new Map((await loadCards()).map(c => [c.id, c])), per = {};
      for (const z of ['main', 'champion', 'side']) for (const x of d.cards[z] || []) { const c = byId.get(x.id); if (c && /\[Unique\]/.test(c.text || '')) per[c.name] = (per[c.name] || 0) + (x.n || 0); }
      const dup = Object.keys(per).find(n => per[n] > 1);
      if (dup) return json(res, 400, { error: `[Unique] : une seule copie de ${dup} par deck.` });
      const decks = readDecks();
      d.id = d.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      d.updated = Date.now();
      const i = decks.findIndex(x => x.id === d.id);
      if (i >= 0) decks[i] = d; else decks.push(d);
      writeDecks(decks);
      return json(res, 200, d);
    }
    if (p.startsWith('/api/decks/') && req.method === 'DELETE') {
      const id = decodeURIComponent(p.slice(11));
      writeDecks(readDecks().filter(d => d.id !== id));
      return json(res, 200, { ok: true });
    }

    if (p === '/api/room/create' && req.method === 'POST') {
      const a = await body(req);
      const d1 = deckById(a.deckId);
      if (!d1) return json(res, 400, { error: 'Choisissez un deck' });
      const name = String(a.name || '').slice(0, 24) || 'Joueur 1';
      const r = makeRoom(a.mode === 'ai' ? 'ai' : 'pvp', Number(a.bo));
      r.state.seats.p1 = { name };
      r.humanAuto = { p1: a.auto !== false };
      r.decks.p1 = d1; r.match.base.p1 = d1.cards;
      const key = newKey(r, 'p1');
      if (r.mode === 'pvp') { broadcast(r); return json(res, 200, { tag: r.tag, seat: 'p1', key }); }
      const d2 = deckById(a.deckId2) || d1;
      r.decks.p2 = d2; r.match.base.p2 = d2.cards;
      const level = LEVELS[a.level] ? a.level : 'normal';
      r.ai = { seat: 'p2', level, mem: {}, errors: 0 };
      r.state.seats.p2 = { name: LEVELS[level] };
      await startRoom(r);
      return json(res, 200, { tag: r.tag, seat: 'p1', key });
    }
    if (p === '/api/room/join' && req.method === 'POST') {
      const a = await body(req);
      const r = rooms.get(String(a.tag || '').trim().toUpperCase().replace(/^RIFT-/, ''));
      if (!r || r.mode !== 'pvp') return json(res, 404, { error: 'Tag inconnu' });
      if (r.state.phase === 'playing' || r.keys.p2) return json(res, 409, { error: 'La partie a déjà commencé' });
      const d = deckById(a.deckId);
      if (!d) return json(res, 400, { error: 'Choisissez un deck' });
      r.state.seats.p2 = { name: String(a.name || '').slice(0, 24) || 'Joueur 2' };
      r.humanAuto = { ...(r.humanAuto || {}), p2: a.auto !== false };
      r.decks.p2 = d; r.match.base.p2 = d.cards;
      const key = newKey(r, 'p2');
      await startRoom(r);
      return json(res, 200, { tag: r.tag, seat: 'p2', key });
    }
    if (p === '/api/room/next' && req.method === 'POST') {
      // a.main / a.side: the sideboarded deck (optional); the next game starts once every human is ready
      const a = await body(req), r = rooms.get(a.room), seat = a.seat;
      if (!r || !['p1', 'p2'].includes(seat) || (r.ai && seat === r.ai.seat)) return json(res, 404, { error: 'Partie introuvable' });
      if (!seatOk(r, seat, a.key)) return json(res, 403, { error: 'Siège non autorisé' });
      if (!r.state.winner) return json(res, 409, { error: 'La partie n’est pas terminée' });
      const over = r.match.wins.p1 * 2 > r.match.bo || r.match.wins.p2 * 2 > r.match.bo;
      if (a.deckId || a.deckId2) {
        if (!over) return json(res, 409, { error: 'Le match n’est pas terminé' });
        const mine = a.deckId && deckById(a.deckId), theirs = a.deckId2 && r.ai && deckById(a.deckId2);
        if (a.deckId && !mine) return json(res, 400, { error: 'Deck introuvable' });
        if (mine) { r.decks[seat] = mine; r.match.base[seat] = mine.cards; }
        if (theirs) { r.decks[r.ai.seat] = theirs; r.match.base[r.ai.seat] = theirs.cards; }
      }
      if (a.main) {
        if (!validSide(r.match.base[seat], a.main, a.side || [])) return json(res, 400, { error: 'Deck invalide : échangez carte pour carte entre le deck et le sideboard.' });
        r.decks[seat] = { ...r.decks[seat], cards: { ...r.decks[seat].cards, main: a.main, side: a.side || [] } };
      }
      r.match.ready[seat] = true;
      const humans = ['p1', 'p2'].filter(p => !(r.ai && p === r.ai.seat));
      if (humans.every(p => r.match.ready[p])) await nextGame(r); else broadcast(r);
      return json(res, 200, { ok: true });
    }
    if (p === '/api/events') {
      const r = rooms.get(url.searchParams.get('room'));
      // without its key a seat only gets the spectator's view (no hand)
      let seat = url.searchParams.get('seat') || 'spec';
      if (r && !seatOk(r, seat, url.searchParams.get('key'))) seat = 'spec';
      // X-Accel-Buffering: hosting proxies (Render...) must not hold the stream back
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      if (!r) { res.write(`data: ${JSON.stringify({ phase: 'none' })}\n\n`); return res.end(); }
      const c = { res, seat, aiHand: url.searchParams.get('aihand') === '1' };
      r.clients.add(c); r.seen = Date.now();
      broadcast(r);
      const ping = setInterval(() => res.write(': ping\n\n'), 20000);
      req.on('close', () => { clearInterval(ping); r.clients.delete(c); r.seen = Date.now(); if (rooms.has(r.tag)) broadcast(r); }); // the opponent sees the disconnection
      return;
    }
    if (p === '/api/report' && req.method === 'POST') { // "Signaler un blocage": the exact state, to replay it
      const a = await body(req), r = rooms.get(a.room);
      if (!r) return json(res, 404, { error: 'Partie introuvable' });
      const { history, ...state } = r.state;
      const dirR = path.join(__dirname, 'reports'); if (!fs.existsSync(dirR)) fs.mkdirSync(dirR);
      const file = new Date().toISOString().replace(/[:.]/g, '-') + '.json';
      fs.writeFileSync(path.join(dirR, file), JSON.stringify({ note: String(a.note || '').slice(0, 2000), seat: a.seat, ai: r.ai && { seat: r.ai.seat, level: r.ai.level }, match: r.match, decks: Object.fromEntries(Object.entries(r.decks || {}).map(([k, d]) => [k, d && d.name])), state }, null, 1));
      console.log('Rapport de blocage enregistré : reports/' + file);
      return json(res, 200, { file: 'reports/' + file });
    }
    if (p === '/api/action' && req.method === 'POST') {
      const a = await body(req);
      const r = rooms.get(a.room);
      if (!r) return json(res, 404, { error: 'Partie introuvable' });
      if (a.type === 'start') return json(res, 400, { error: 'action interdite' });
      if (r.ai && a.seat === r.ai.seat) return json(res, 403, { error: 'siège IA' });
      if (!seatOk(r, a.seat, a.key)) return json(res, 403, { error: 'Siège non autorisé' });
      if (r.mode === 'pvp') {
        a.p = a.seat; // against a human, a player only ever acts for their own seat
        if (a.type === 'endTurn' && r.state.active !== a.seat) return json(res, 400, { error: 'Ce n’est pas votre tour.' }); // the engine does not check it (sandbox)
        // undo: only your own last action, never a move the opponent made since
        if (a.type === 'undo') {
          const h = r.state.history || [], last = h.length && JSON.parse(h[h.length - 1])._by;
          if (last !== a.seat) return json(res, 400, { error: 'Contre un joueur, on ne peut annuler que sa propre dernière action.' });
          a.mine = false;
        }
      }
      const err = game.apply(r.state, a);
      if (err) return json(res, 400, { error: err });
      if (r.ai && a.type === 'undo') { clearTimeout(r.timer); r.timer = null; r.ai.mem = {}; }
      broadcast(r);
      aiTick(r);
      if (a.type === 'quit') setTimeout(() => { clearTimeout(r.timer); rooms.delete(r.tag); }, 5000);
      return json(res, 200, { ok: true });
    }

    // static files
    let f = path.normalize(path.join(PUB, p === '/' ? 'index.html' : p));
    if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (e, buf) => {
      if (e) { res.writeHead(404); return res.end('404'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      res.end(buf);
    });
  } catch (e) {
    console.error(e);
    json(res, 500, { error: String(e.message || e) });
  }
}).listen(PORT, () => {
  console.log(`\n  Riftbound Training Center\n  -> http://localhost:${PORT}`);
  for (const u of lanUrls()) console.log(`  -> ${u}  (autre PC sur le reseau local)`);
  console.log('');
});
