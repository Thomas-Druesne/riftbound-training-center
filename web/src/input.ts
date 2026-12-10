// Document-level pointer and keyboard handling (as in public/app.js): hover sounds and zoom, card preview,
// context menus, drag & drop of cards, keyboard shortcuts.
import { S, show, bump, modalStore, closeModal, other } from './lib';
import { HIDDEN_RE } from './cards';
import { sfx } from './sfx';
import { zoomStore, showPreview, hideMenu } from './ui';
import { send, locate } from './sync';
import { cardOf } from './lib';
import { origin, animateFrom } from './flip';
import { aimable, aimToggle, aimEnd, playCard, askExtra, cardMenu, tokenMenu, mv, undo, endTurn } from './actions';
import { pileDragged, chatRef } from './Board';

let D: any = null; // the card being dragged
export const drag = { get iid(): string | null { return D && D.iid; }, get started(): boolean { return !!(D && D.started); } };
const closest = (e: Event, sel: string) => (e.target instanceof Element ? e.target.closest(sel) as HTMLElement | null : null);

/* ---------- sounds ---------- */
const HOVERABLE = '.mbtn, .btn, .mode, .lvl, .deck-item, .back, .score button, .crest';
document.addEventListener('pointerover', e => { const b = closest(e, HOVERABLE); if (b && !b.contains(e.relatedTarget as Node)) sfx.hover(); });
document.addEventListener('pointerdown', e => { if (e.button === 0 && closest(e, 'button, .deck-item')) sfx.click(); }, true);

/* ---------- hover zoom ---------- */
let zoomT: ReturnType<typeof setTimeout>;
const hideZoom = () => { clearTimeout(zoomT); if (zoomStore.get()) zoomStore.set(null); };
document.addEventListener('pointerover', e => {
  const el = closest(e, '.card[data-cid]'), z = zoomStore.get();
  // no zoom where cards are already shown big (pre-game / prompt screens)
  if (!el || (z && z.el === el) || el.closest('.preview, .zoom, .ghost, .pregame') || D) return;
  clearTimeout(zoomT);
  zoomT = setTimeout(() => { if (el.isConnected && el.matches(':hover') && el.dataset.cid) zoomStore.set({ el, cid: el.dataset.cid }); }, 140);
});
document.addEventListener('pointerout', e => {
  const el = closest(e, '.card[data-cid]'), z = zoomStore.get();
  if (el && z && el === z.el && !el.contains(e.relatedTarget as Node)) hideZoom(); else if (el && !el.contains(e.relatedTarget as Node)) clearTimeout(zoomT);
});
document.addEventListener('pointerdown', hideZoom, true);
addEventListener('wheel', hideZoom, { passive: true });

/* ---------- title: any key / click ---------- */
export function leaveTitle() { if (S.screen === 'title') { sfx.start(); show('menu'); } }
addEventListener('keydown', leaveTitle);

/* ---------- game: preview, menus, double-click ---------- */
document.addEventListener('pointerover', e => {
  if (S.screen !== 'game' || D || !S.v) return;
  const el = closest(e, '.card[data-iid]');
  if (!el) return;
  const L = locate(el.dataset.iid!);
  S.hover = el.dataset.iid!;
  // never reveal deck cards (not even your own top card) by hovering the pile
  if (L && (L.zone === 'main' || L.zone === 'runeDeck') && !el.dataset.viewer) return showPreview(null, null, L.zone);
  if (L) showPreview(cardOf(L.c), L.c);
});
document.addEventListener('pointerout', e => { const el = closest(e, '.card[data-iid]'); if (el && !el.contains(e.relatedTarget as Node)) S.hover = null; });
document.addEventListener('contextmenu', e => {
  if (S.screen !== 'game' || !S.v) return;
  const el = closest(e, '.card[data-iid]');
  if (el && !el.closest('.pile')) { e.preventDefault(); cardMenu(e, el.dataset.iid!); }
  else if (closest(e, '.board')) {
    e.preventDefault();
    // right-click on your base or your side of a battlefield: create tokens there
    const z = closest(e, '[data-drop]'), to = z && JSON.parse(z.dataset.drop!);
    if (to && to.zone === 'base' && to.p === S.me) tokenMenu(e);
    else if (to && to.bf != null && to.side === S.me) tokenMenu(e, to.bf);
  }
});
document.addEventListener('dblclick', e => {
  if (S.screen !== 'game') return;
  const el = closest(e, '.card[data-iid]');
  if (el && !el.closest('.pile') && !el.dataset.viewer && !el.closest('[data-z$=":runes"]') && !el.closest('.pregame')) send({ type: 'exhaust', iid: el.dataset.iid });
});
document.addEventListener('pointerdown', e => { if (!closest(e, '#ctx')) hideMenu(); });

/* ---------- drag & drop ---------- */
document.addEventListener('pointerdown', e => {
  if (S.screen !== 'game' || e.button !== 0 || !S.v) return;
  const el = closest(e, '.card[data-iid]');
  if (!el || el.closest('.pregame')) return;
  const L = locate(el.dataset.iid!);
  if (!L || L.bfCard != null) return;
  // piles: only the top card is draggable (deck top = draw by drag)
  const pile = el.closest('.pile');
  if (pile) { const st = pile.querySelector('.stack'); if (!st || st.lastElementChild !== el) return; }
  if (L.c.hidden && S.seat !== 'solo') return;
  D = { el, iid: el.dataset.iid, x: e.clientX, y: e.clientY, started: false, pile };
});
function dropAt(x: number, y: number) {
  const t = document.elementFromPoint(x, y);
  if (!t || t.closest('.modal .box')) return null;
  return t.closest('[data-drop]') as HTMLElement | null;
}
document.addEventListener('pointermove', e => {
  if (!D) return;
  if (!D.started) {
    if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < 6) return;
    D.started = true;
    const r = D.el.getBoundingClientRect();
    const g = D.el.cloneNode(true) as HTMLElement;
    g.classList.add('ghost'); g.classList.remove('ex', 'sel');
    Object.assign(g.style, { width: r.width + 'px', height: r.height + 'px', left: r.left + 'px', top: r.top + 'px' });
    document.body.append(g);
    Object.assign(D, { g, ox: e.clientX - r.left, oy: e.clientY - r.top, r, vx: 0, lx: e.clientX });
    D.el.classList.add('dragging'); document.body.classList.add('dragging-card');
    { const L = locate(D.iid); if (L && (L.zone === 'hand' || L.zone === 'champion') && HIDDEN_RE.test((cardOf(L.c) || {} as any).text || '')) document.body.classList.add('dragging-hidden'); }
    if (D.pile) pileDragged.v = true;
    hideMenu(); hideZoom();
  }
  D.vx = D.vx * .7 + (e.clientX - D.lx) * .3; D.lx = e.clientX;
  const rot = Math.max(-18, Math.min(18, D.vx * 1.2));
  D.g.style.transform = `translate(${e.clientX - D.ox - D.r.left}px, ${e.clientY - D.oy - D.r.top}px) rotate(${rot}deg) scale(1.08)`;
  const z = dropAt(e.clientX, e.clientY);
  if (z !== D.z) { D.z && D.z.classList.remove('drop-ok'); z && z.classList.add('drop-ok'); D.z = z; }
});
document.addEventListener('pointerup', e => {
  if (!D) return;
  const d = D; D = null;
  if (d.pile) setTimeout(() => (pileDragged.v = false), 0);
  if (!d.started) { // simple click = select; on your own rune = exhaust / ready it (adds energy to your pool)
    const L = locate(d.iid);
    if (S.cast && L && aimable(L)) return aimToggle(d.iid);
    if (L && L.zone === 'runes' && L.p === S.me && !d.el.dataset.viewer) return send({ type: 'exhaust', iid: d.iid });
    if (!d.pile) { S.sel = S.sel === d.iid ? null : d.iid; bump(); }
    return;
  }
  d.z && d.z.classList.remove('drop-ok');
  const gr = d.g.getBoundingClientRect();
  d.g.remove(); d.el.classList.remove('dragging'); document.body.classList.remove('dragging-card', 'dragging-hidden');
  if (!d.z) return animateFrom(d.el, gr);
  const to = JSON.parse(d.z.dataset.drop);
  const extra: any = {};
  if (to.pos) extra.pos = to.pos;
  else {
    const row = d.z.matches('[data-z]') ? d.z : d.z.querySelector('[data-z]');
    if (row) {
      const kids = [...row.children].filter(k => k !== d.el);
      const idx = kids.findIndex(k => { const r = k.getBoundingClientRect(); return e.clientY < r.bottom && e.clientX < r.left + r.width / 2; });
      extra.index = idx < 0 ? kids.length : idx;
    }
  }
  if (e.shiftKey && to.zone === 'main') extra.pos = 'bottom';
  delete to.pos;
  origin.set(d.iid, gr);
  const el = () => document.querySelector(`#board [data-iid="${d.iid}"]`);
  const back = (zone: string) => () => { const l = locate(d.iid); if (l && l.zone === zone) animateFrom(el(), gr); };
  // dropping a card from hand (or the champion zone) onto the board = playing it: auto-pay + play effects.
  // Hold Shift to just place it without paying.
  const src = locate(d.iid), data = src && cardOf(src.c);
  if (to.hide != null && src && (src.zone === 'hand' || src.zone === 'champion')) return send({ type: 'hide', iid: d.iid, bf: to.hide }).then(back(src.zone));
  if (to.hide != null) return animateFrom(d.el, gr);
  // a [Hidden] card dropped on my side of a battlefield is hidden there (face down), not played: playing it
  // would trigger "when you play a unit" effects (the menu "Jouer" still plays it face up).
  if (to.bf != null && to.side === S.me && !e.shiftKey && src && src.zone === 'hand' && data && HIDDEN_RE.test(data.text || '') && !/\[Ambush\]/i.test(data.text || ''))
    return send({ type: 'hide', iid: d.iid, bf: to.bf }).then(back(src.zone));
  const ontoBoard = to.zone === 'base' || to.bf != null;
  if (src && (src.zone === 'hand' || src.zone === 'champion') && ontoBoard && !e.shiftKey && data && data.type === 'Spell') { animateFrom(d.el, gr); return playCard(d.iid); }
  if (src && (src.zone === 'hand' || src.zone === 'champion') && ontoBoard && !e.shiftKey && data && ['Unit', 'Spell', 'Gear'].includes(data.type)) {
    // only Ambush units go straight to a battlefield; the others are played to base
    const ambush = /\[Ambush\]|can be played to a battlefield/i.test(data.text);
    const okBf = to.bf != null && data.type === 'Unit' && (ambush || S.v.bfs[to.bf].ctrl === S.me);
    return askExtra(d.iid, data, {}, x => send({ type: 'play', iid: d.iid, to: okBf ? { bf: to.bf } : undefined, ...x }).then(back(src.zone)));
  }
  const L = locate(d.iid);
  const same = L && ((L.zone && L.zone === to.zone && L.p === to.p) || (L.bf != null && L.bf === to.bf && L.side === to.side));
  if (same && extra.index != null) {
    const cur = L.zone ? S.v.players[L.p].zones[L.zone] : S.v.bfs[L.bf].units[L.side];
    if (cur.findIndex((x: any) => x.iid === d.iid) === extra.index) { origin.delete(d.iid); return animateFrom(d.el, gr); }
  }
  if (src && src.zone === 'hidden' && !e.shiftKey) return playCard(d.iid);
  if (e.shiftKey) extra.free = true; // Shift: forced move (no standard-move checks)
  mv(d.iid, to, extra);
});

/* ---------- keyboard ---------- */
addEventListener('keydown', e => {
  if (e.key === 'Escape' && modalStore.get().render) return closeModal();
  if (S.screen !== 'game' || !S.v) return;
  if ((e.target as Element).matches('input, textarea')) { if (e.key === 'Escape') (e.target as HTMLElement).blur(); return; }
  const k = e.key, iid = S.hover && locate(S.hover) ? S.hover : null;
  const L = iid && locate(iid), o = L && (L.c.owner || L.p);
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); return undo(); }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'Escape') { hideMenu(); closeModal(); S.sel = null; if (S.cast) aimEnd(); else bump(); return; }
  if (k === 'Enter') { e.preventDefault(); return chatRef.el && chatRef.el.focus(); }
  if (k === 'Tab') { e.preventDefault(); if (S.seat === 'solo') { S.me = other(S.me); bump(); } return; }
  const lk = k.toLowerCase();
  if (iid && L.bfCard == null) {
    if (k === ' ') { e.preventDefault(); return send({ type: 'exhaust', iid }); }
    if (lk === 'f') return send({ type: 'flip', iid });
    if (k === '+' || k === '=') return send({ type: 'counter', iid, key: 'dmg', delta: 1 });
    if (k === '-') return send({ type: 'counter', iid, key: 'dmg', delta: -1 });
    if (k === ']') return send({ type: 'counter', iid, key: 'buff', delta: 1 });
    if (k === '[') return send({ type: 'counter', iid, key: 'buff', delta: -1 });
    if (k === 'Delete' || k === 'Backspace') return mv(iid, { p: o, zone: 'trash', pos: 'top' });
    if (lk === 'p' && (L.zone === 'hand' || L.zone === 'champion')) return playCard(iid);
    if (lk === 'h') return mv(iid, { p: o, zone: 'hand' });
    if (lk === 'b') return mv(iid, { p: o, zone: 'base' });
    if (/^[1-9]$/.test(k) && S.v.bfs[+k - 1]) return mv(iid, { bf: +k - 1, side: o });
  }
  if (lk === 'd') return send({ type: 'draw', n: 1 });
  if (lk === 'c') return send({ type: 'channel', n: 1 });
  if (lk === 'r') return send({ type: 'readyAll' });
  if (lk === 'j') { const b = document.querySelector('#hud [data-token]'); const r = b && b.getBoundingClientRect(); return r && tokenMenu({ clientX: r.left, clientY: r.bottom + 4 }); }
  if (lk === 't') return send({ type: 'startTurn' });
  if (lk === 'n') return endTurn();
});
