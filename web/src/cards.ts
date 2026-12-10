// Card database, deck lists (import / export / checks) and card-text helpers, ported from public/app.js.
import { S, api, type Card, type Deck } from './lib';

export const DOM_COLORS: Record<string, string> = { Fury: 'var(--fury)', Calm: 'var(--calm)', Mind: 'var(--mind)', Body: 'var(--body)', Chaos: 'var(--chaos)', Order: 'var(--order)' };
export const TYPE_FR: Record<string, string> = { Unit: 'Unité', Spell: 'Sort', Gear: 'Équipement', Legend: 'Légende', Battlefield: 'Champ de bataille', Rune: 'Rune', Token: 'Jeton' };
export const norm = (s: unknown) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\((signature|alternate art|alt art|overnumbered)\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export function indexCards() {
  S.byId = {}; S.byName = {}; S.byCode = {};
  for (const c of S.cards) {
    S.byId[c.id] = c;
    const n = norm(c.name);
    if (!S.byName[n] || (S.byName[n].alt && !c.alt)) S.byName[n] = c;
    const m = /^([a-z0-9]+)-(\d+)([a-z*]*)/.exec(c.code);
    if (m) {
      const k = m[1] + '-' + Number(m[2]) + (m[3] || '');
      S.byCode[k] = c;
      if (!m[3] && !S.byCode[m[1] + '-' + Number(m[2])]) S.byCode[m[1] + '-' + Number(m[2])] = c;
    }
  }
}
export async function loadCards() {
  S.dbStatus = 'Chargement de la base (le premier lancement peut prendre ~1 min)…';
  try {
    S.cards = await api('/api/cards');
    indexCards();
    S.dbStatus = `${S.cards.length} cartes en cache · cliquer pour mettre à jour`;
  } catch (e: any) { S.dbStatus = 'Erreur : ' + e.message + ' (cliquer pour réessayer)'; }
}
export async function loadDecks() { S.decks = await api('/api/decks').catch(() => []); }

/* ---------- card backs (SVG after the official backs: blue = main deck, white = runes, black = legends / battlefields) ---------- */
function backSvg(bg: string, bg2: string, gold: string, ink: string) {
  const glyph = "<path d='M-1.6,-4.2 C1.8,-3.6 2.2,-0.6 0.2,0.6 C-1.6,1.6 -1.4,3.6 1.2,4.4 C-2.6,4.2 -3.2,1 -1.2,-0.2 C0.4,-1.2 0.2,-3 -1.6,-4.2 Z'/>";
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 140'>
<defs><radialGradient id='b' cx='50%' cy='48%' r='70%'><stop offset='0' stop-color='${bg2}'/><stop offset='1' stop-color='${bg}'/></radialGradient></defs>
<rect width='100' height='140' rx='6' fill='url(#b)'/>
<g fill='none' stroke='${gold}' stroke-linejoin='round'>
<rect x='5.5' y='5.5' width='89' height='129' rx='4' stroke-width='.9'/>
<path d='M50 33 L91 70 L50 107 L9 70 Z' stroke-width='.9'/>
<path d='M50 38.5 L85 70 L50 101.5 L15 70 Z' stroke-width='.45'/>
<path d='M9 70 Q 22 46 50 33 M91 70 Q 78 46 50 33 M9 70 Q 22 94 50 107 M91 70 Q 78 94 50 107' stroke-width='.35' opacity='.8'/>
<path d='M29 55.5 Q50 47 71 55.5 M29 84.5 Q50 93 71 84.5' stroke-width='.9' stroke-dasharray='.4 1.6' stroke-linecap='round'/>
<path d='M50 12 V24 M50 116 V128' stroke-width='.5'/>
</g>
<path d='M17 70 L25 59 H75 L83 70 L75 81 H25 Z' fill='${bg}' stroke='${gold}' stroke-width='.9'/>
<text x='50' y='68.6' text-anchor='middle' font-family='Georgia, Times New Roman, serif' font-weight='bold' font-size='8.6' letter-spacing='.2' fill='${gold}'>LEAGUE<tspan font-size='4.2' dx='1' dy='-.2'>OF</tspan></text>
<text x='50' y='77.8' text-anchor='middle' font-family='Georgia, Times New Roman, serif' font-weight='bold' font-size='8.6' letter-spacing='.2' fill='${gold}'>LEGENDS</text>
<g fill='${gold}'><g transform='translate(50 28) scale(1.15)'>${glyph}</g><g transform='translate(50 112) scale(1.15) rotate(180)'>${glyph}</g></g>
<circle cx='50' cy='70' r='0' fill='${ink}'/>
</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
document.documentElement.style.setProperty('--back-main', backSvg('#0f3247', '#17465f', '#e2c25c', '#0f3247'));
document.documentElement.style.setProperty('--back-rune', backSvg('#e9e6df', '#fbfaf6', '#b8952f', '#e9e6df'));
document.documentElement.style.setProperty('--back-black', backSvg('#09090b', '#18181c', '#e2c25c', '#09090b'));
export const backKind = (data: Card | null, zone?: string) => (data ? (data.type === 'Rune' ? 'b-rune' : ['Legend', 'Battlefield'].includes(data.type) ? 'b-black' : '') : zone === 'runeDeck' || zone === 'runes' ? 'b-rune' : '');

/* ---------- decks ---------- */
export const SECTIONS: [string, string][] = [
  ['legend', 'Légende'], ['champion', 'Champion choisi'], ['main', 'Deck principal'],
  ['battlefields', 'Champs de bataille'], ['runes', 'Runes'], ['side', 'Réserve (side)'],
];
const HEADERS: Record<string, RegExp> = { legend: /^(legend|legende|légende)/, champion: /^(chosen )?champion/, main: /^(main|maindeck|main deck|deck)\b/, battlefields: /^(battlefield|champs? de bataille)/, runes: /^(rune)/, side: /^(side|sideboard|reserve)/ };
export const emptyDeck = (name: string): Deck => ({ name, cards: { legend: [], champion: [], main: [], battlefields: [], runes: [], side: [] } });
export const sectionFor = (c: Card) => (c.type === 'Legend' ? 'legend' : c.type === 'Battlefield' ? 'battlefields' : c.type === 'Rune' ? 'runes' : 'main');
export const count = (list?: { n: number }[]) => (list || []).reduce((a, x) => a + x.n, 0);

function findCard(raw: string): Card | null {
  const s = raw.trim();
  const code = /^([a-z]{2,4}\d?)[- ]?(\d{1,3})([a-z*]?)(?:[- ]\d+)?$/i.exec(s);
  if (code) {
    const k = code[1].toLowerCase() + '-' + Number(code[2]);
    const c = S.byCode[k + (code[3] || '').toLowerCase()] || S.byCode[k];
    if (c) return c;
  }
  const n = norm(s);
  if (S.byName[n]) return S.byName[n];
  // trailing set code e.g. "Jinx, Loose Cannon (OGN-202)"
  const tail = /\(?([a-z]{2,4})[- ](\d{1,3})\)?\s*$/i.exec(s);
  if (tail) { const c = S.byCode[tail[1].toLowerCase() + '-' + Number(tail[2])]; if (c) return c; }
  const n2 = norm(s.replace(/\(.*?\)|\[.*?\]/g, ''));
  return S.byName[n2] || S.cards.find(c => !c.alt && norm(c.name).startsWith(n2)) || null;
}

export function parseDeck(text: string, name?: string) {
  const d = emptyDeck(name || 'Deck importé');
  const warn: string[] = [];
  let sec: string | null = null, sawChampion = false;
  const add = (k: string, c: Card, n: number) => { const l = d.cards[k]; const e = l.find(x => x.id === c.id); if (e) e.n += n; else l.push({ id: c.id, n }); };
  for (let line of text.split(/\r?\n/)) {
    line = line.replace(/\/\/.*$|#.*$/, '').trim();
    if (!line) continue;
    const hl = norm(line.replace(/:$/, '').replace(/\(\d+\)$/, ''));
    const head = Object.entries(HEADERS).find(([, re]) => re.test(hl) && (line.endsWith(':') || !/^\d/.test(line)) && hl.split(' ').length <= 3);
    if (head && !/^\d/.test(line)) { sec = head[0]; if (sec === 'champion') sawChampion = true; continue; }
    let n = 1, rest = line;
    const m1 = /^(\d+)\s*x?\s+(.+)$/i.exec(line), m2 = /^(.+?)\s+x?(\d+)$/i.exec(line);
    if (m1) { n = +m1[1]; rest = m1[2]; } else if (m2 && !/[- ]\d{1,3}$/.test(line.replace(/\s+x?\d+$/, ''))) { n = +m2[2]; rest = m2[1]; }
    const c = findCard(rest);
    if (!c) { warn.push('Introuvable : ' + line); continue; }
    let k = sec && sec !== 'main' ? sec : sectionFor(c);
    if (sec === 'side') k = 'side';
    if (sec === 'champion') k = 'champion';
    add(k, c, n);
  }
  // auto-pick chosen champion when list has none
  if (!sawChampion && !d.cards.champion.length && d.cards.legend.length) {
    const lg = S.byId[d.cards.legend[0].id];
    const e = d.cards.main.find(x => { const c = S.byId[x.id]; return c.supertype === 'Champion' && c.tags.some(t => lg.tags.includes(t)); });
    if (e) { e.n--; d.cards.champion.push({ id: e.id, n: 1 }); if (!e.n) d.cards.main.splice(d.cards.main.indexOf(e), 1); }
  }
  return { deck: d, warn };
}

export function exportDeck(d: Deck) {
  const L: string[] = [];
  const names: Record<string, string> = { legend: 'Legend', champion: 'Champion', main: 'MainDeck', battlefields: 'Battlefields', runes: 'Runes', side: 'Sideboard' };
  for (const [k] of SECTIONS) {
    const l = d.cards[k] || [];
    if (!l.length) continue;
    L.push(names[k] + ':');
    for (const x of l) { const c = S.byId[x.id]; L.push(`${x.n} ${c ? c.name : x.id}`); }
    L.push('');
  }
  return L.join('\n');
}

export function deckChecks(d: Deck): [boolean, string][] {
  const c = d.cards, mainN = count(c.main) + count(c.champion);
  const copies: Record<string, number> = {};
  for (const k of ['main', 'champion']) for (const x of c[k]) { const n = norm((S.byId[x.id] || {}).name); copies[n] = (copies[n] || 0) + x.n; }
  const over = Object.entries(copies).filter(([, n]) => n > 3).map(([k]) => k);
  return [
    [count(c.legend) === 1, `Légende ${count(c.legend)}/1`],
    [count(c.champion) === 1, `Champion ${count(c.champion)}/1`],
    [mainN >= 40, `Deck ${mainN}/40 (champion inclus)`],
    [count(c.runes) === 12, `Runes ${count(c.runes)}/12`],
    [c.battlefields.length === 3 && count(c.battlefields) === 3, c.battlefields.length < count(c.battlefields) ? `Champs de bataille : doublon (${c.battlefields.length} différents sur 3)` : `Champs de bataille ${count(c.battlefields)}/3`],
    [!over.length, over.length ? `+3 copies : ${over.join(', ')}` : 'Max 3 copies ✓'],
  ];
}
export const deckDomains = (d: Deck) => { const l = d.cards.legend[0] && S.byId[d.cards.legend[0].id]; return l ? l.domain : []; };

/* ---------- card text ---------- */
export const HIDDEN_RE = /^\s*(?:\[[^\]]+\](?:\s*\d+)?\s*(?:\([^)]*\))?\s*)*\[Hidden\]|(^|\n)Hidden \(/; // own keyword only (rules.js kw): Ember Monk merely mentions [Hidden]
// how many units / gear the text designates ("a unit", "an enemy unit", "two friendly units"...)
export function targetCount(d: Card | null) {
  if (!d || d.type !== 'Spell') return 0;
  if (d.nt) return d.nt;
  const t = (d.text || '').replace(/\([^)]*\)/g, ' ');
  const N: Record<string, number> = { a: 1, an: 1, another: 1, one: 1, two: 2, three: 3 };
  let n = 0;
  for (const m of t.matchAll(/\b(?:up to )?(a|an|another|one|two|three)\s+(?:(?:friendly|enemy|exhausted|ready|stunned|damaged|attacking|defending|other|token)\s+)*(?:units?|gear)\b/gi)) n += N[m[1].toLowerCase()];
  return Math.min(n, 3);
}
// "you may pay <runes> as an additional cost" (Rampage, Pyke, Clockwork Keeper...): asked once the targets are chosen
export const EXTRA_RE = /you may pay ((?::rb_\w+:)+) as an additional cost/i;
export const noReminder = (t?: string) => (t || '').replace(/\([^)]*\)/g, ''); // not the [Accelerate] reminder text
// optional additional costs that are not runes (Brazen Buccaneer, Meditation, Wallop, Call to Glory, Kraken Hunter)
export const ALT_RE = /you may (discard a card|spend a buff|spend any number of buffs|exhaust a friendly unit|spend 3 XP) as an additional cost|As an additional cost to play this, you may (exhaust a friendly unit)/i;
export const ALT_FR: Record<string, string> = { 'discard a card': 'Défausser une carte', 'spend a buff': 'Dépenser un buff', 'spend any number of buffs': 'Dépenser vos buffs', 'exhaust a friendly unit': 'Épuiser une unité alliée', 'spend 3 xp': 'Dépenser 3 XP' };
// card text symbols for menus: ':rb_energy_2:' -> '2 ⚡', ':rb_rune_fury:' -> '◆ Fury', ':rb_might:' -> 'force'
export const rbText = (s: string) => s.replace(/:rb_energy_(\d+):/g, '$1 ⚡').replace(/:rb_rune_rainbow:/g, '◆ au choix').replace(/:rb_rune_(\w+):/g, (_m, d) => '◆ ' + d[0].toUpperCase() + d.slice(1)).replace(/:rb_might:/g, 'force').replace(/:rb_exhaust:/g, '↷');
// "[Equip] :rb_rune_order:" -> "◆ Order"; "[Repeat] :rb_energy_1::rb_rune_mind:" -> "1 ⚡ + ◆ Mind"
export function costLabel(text: string, k: string) {
  const m = new RegExp(String.raw`\[${k}\]\s*(?:—\s*)?((?::rb_(?:energy_\d+|rune_\w+):)+)`).exec(text || '');
  if (!m) return '?';
  return [...m[1].matchAll(/:rb_(?:energy_(\d+)|rune_(\w+)):/g)].map(x => (x[1] ? `${x[1]} ⚡` : `◆ ${x[2] === 'rainbow' ? 'au choix' : x[2][0].toUpperCase() + x[2].slice(1)}`)).join(' + ');
}
// Curtain Call: "[Repeat] — A / B / C", one repeat per cost paid in order: labels for 1, 2, 3 repeats
export function repeatLabels(text: string) {
  const m = /\[Repeat\]\s*(?:—\s*)?((?::rb_(?:energy_\d+|rune_\w+):|\s*\/\s*)+)/.exec(text || '');
  const parts = m ? m[1].split('/').map(x => x.trim()).filter(Boolean) : [];
  return parts.map((_, k) => costLabel('[Repeat] ' + parts.slice(0, k + 1).join(''), 'Repeat'));
}
