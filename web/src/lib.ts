// Shared state, server API (HTTP + SSE, same protocol as server.js), small stores for React.
import { useSyncExternalStore, type ReactNode } from 'react';
import { T } from './i18n';

export type Card = {
  id: string; name: string; code: string; type: string; supertype?: string | null; rarity?: string; domain: string[];
  energy?: number | null; might?: number | null; power?: number | null; text: string; img: string; tags: string[];
  landscape?: boolean; alt?: boolean; nt?: number;
  ab?: { text: string; e: number; p: number; nt: number; kill?: boolean; xp?: number; other?: boolean; disemp?: boolean }[];
};
export type Deck = { id?: string; name: string; cards: Record<string, { id: string; n: number }[]>; updated?: number };
// the game view sent by the server (game.viewFor): kept loose, the engine is the reference
export type View = any;
export type Inst = any;

/* ---------- tiny external stores (useSyncExternalStore) ---------- */
export function createStore<T>(init: T) {
  let s = init;
  const subs = new Set<() => void>();
  const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
  return {
    get: () => s,
    set(v: T | ((p: T) => T)) { s = typeof v === 'function' ? (v as (p: T) => T)(s) : v; subs.forEach(f => f()); },
    use: (): T => useSyncExternalStore(subscribe, () => s),
    subscribe,
  };
}

/* ---------- localStorage (same keys as the old client: rtc.*) ---------- */
export const local = {
  get<V = any>(k: string, d: V): V { try { const v = localStorage.getItem('rtc.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem('rtc.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

/* ---------- global app state: mutated in place, bump() re-renders ---------- */
export const S: {
  cards: Card[]; byId: Record<string, Card>; byName: Record<string, Card>; byCode: Record<string, Card>;
  decks: Deck[]; curDeck: Deck | null; dbStatus: string;
  seat: string | null; name: string; room: string | null; key: string | null;
  v: View | null; me: string; screen: string; sel: string | null; hover: string | null;
  cast: any; viewer: { p: string; z: string } | null; lan: string[] | null;
  lastActive: string | null; lastScores: Record<string, number>; autoSync?: string;
  endFor?: string | null; endHidden?: string | null; siding?: boolean; diceSeen?: string | null; diceShownFor?: string | null;
  shownRoom?: string | null; shownSeq?: string; bfSeen?: { room: string | null; n: number }; baronDone?: string; soundRev?: number;
  tourBack?: boolean; // the game is a tournament match: leaving it goes back to the bracket
} = {
  cards: [], byId: {}, byName: {}, byCode: {}, decks: [], curDeck: null, dbStatus: 'Chargement…',
  seat: local.get('seat', 'spec'), name: local.get('name', ''), room: null, key: null,
  v: null, me: 'p1', screen: 'title', sel: null, hover: null, cast: null, viewer: null, lan: null,
  lastActive: null, lastScores: {},
};
const app = createStore(0);
export const bump = () => app.set(n => n + 1);
export const useApp = () => app.use();

export const other = (p: string) => (p === 'p1' ? 'p2' : 'p1');

export async function api(path: string, opts?: { method?: string; body?: unknown }) {
  const init: RequestInit = opts && opts.body !== undefined
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(opts.body) }
    : { method: opts?.method || 'GET' };
  const r = await fetch(path, init);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
  return j;
}

/* ---------- toast, banner, modal ---------- */
export const toastStore = createStore({ msg: '', show: false });
let toastT: ReturnType<typeof setTimeout>;
export function toast(msg: string) {
  toastStore.set({ msg, show: true });
  clearTimeout(toastT); toastT = setTimeout(() => toastStore.set(s => ({ ...s, show: false })), 2400);
}
export const bannerStore = createStore({ txt: '', n: 0 });
export const banner = (txt: string) => bannerStore.set(s => ({ txt, n: s.n + 1 }));

export const modalStore = createStore<{ render: (() => ReactNode) | null; panel: boolean; id: number }>({ render: null, panel: false, id: 0 });
export function openModal(render: () => ReactNode, panel = false) { modalStore.set(s => ({ render, panel, id: s.id + 1 })); }
export function closeModal() { modalStore.set(s => ({ ...s, render: null })); S.viewer = null; }

export function show(name: string) {
  S.screen = name;
  document.body.classList.toggle('in-game', name === 'game');
  bump();
}

export const cardOf = (c: Inst): Card | null => (c && !c.hidden && c.cid ? S.byId[c.cid] || null : null);
export const pname = (p: string) => (S.v && S.v.seats[p] && S.v.seats[p].name) || (p === 'p1' ? 'Joueur 1' : 'Joueur 2');
export { T };
