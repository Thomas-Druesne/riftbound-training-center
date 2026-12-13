// Server sync (SSE, same protocol as server.js), actions, end of game / sideboard, Show Off.
import { useState } from 'react';
import { S, T, api, bump, toast, banner, local, other, show, openModal, closeModal, modalStore, cardOf, pname, createStore, type View } from './lib';
import { HIDDEN_RE } from './cards';
import { CardView, hideMenu } from './ui';
import { snapshot } from './flip';
import { sfx } from './sfx';

let es: EventSource | null = null;
// key: the seat's secret (from create / join); reconnecting to the same room keeps it
export function connect(room: string | null, seat: string | null, key?: string | null) {
  if (key !== undefined || room !== S.room) S.key = key || null;
  S.room = room; S.seat = seat;
  local.set('room', room); local.set('seat', seat); local.set('key', S.key);
  if (es) es.close();
  es = null;
  if (!room) return;
  es = new EventSource(`/api/events?room=${encodeURIComponent(room)}&seat=${seat}&key=${S.key || ''}${local.get('aiHand', false) ? '&aihand=1' : ''}`);
  es.onmessage = ev => onState(JSON.parse(ev.data));
}
export const reconnect = () => { if (S.room) connect(S.room, S.seat); };

export async function send(a: any): Promise<void> {
  if (a.type === 'play' && a.show === undefined) { const sh = await askShowOff(a.iid); if (sh === null) return; if (sh !== undefined) a = { ...a, show: sh }; }
  try { await api('/api/action', { body: { room: S.room, seat: S.seat, key: S.key, p: S.me, ...a } }); }
  catch (e: any) { toast(e.message); }
}

export function locate(iid: string): any {
  const v = S.v; if (!v) return null;
  for (const p of ['p1', 'p2']) for (const [z, arr] of Object.entries<any[]>(v.players[p].zones)) { const c = arr.find(x => x.iid === iid); if (c) return { c, p, zone: z }; }
  const ci = (v.chain || []).find((x: any) => x.iid === iid);
  if (ci) return { c: ci, zone: 'chain', p: ci.cb ? ci.cb.by : ci.owner };
  for (let b = 0; b < v.bfs.length; b++) {
    if (v.bfs[b].card && v.bfs[b].card.iid === iid) return { c: v.bfs[b].card, bfCard: b };
    for (const p of ['p1', 'p2']) { const c = v.bfs[b].units[p].find((x: any) => x.iid === iid); if (c) return { c, bf: b, side: p }; }
    for (const p of ['p1', 'p2']) { const g = ((v.bfs[b].gear || {})[p] || []).find((x: any) => x.iid === iid); if (g) return { c: g, bf: b, side: p, zone: 'bfgear' }; }
    const hc = (v.bfs[b].hidden || []).find((x: any) => x.iid === iid); if (hc) return { c: hc, bf: b, side: hc.owner, zone: 'hidden', p: hc.owner };
  }
  return null;
}
// equipment attached to a unit (gear stays in its controller's base with att = unit iid)
export const eqOn = (c: any) => ['p1', 'p2'].flatMap(p => S.v.players[p].zones.base.filter((g: any) => g.att === c.iid));
export const mightShown = (c: any): number => { if (c.m != null) return c.m; const d = cardOf(c); return d && d.might != null && !c.fd ? d.might + (c.buff || 0) + (c.tb || 0) + eqOn(c).reduce((a: number, g: any) => a + ((cardOf(g) || {} as any).might || 0), 0) : 0; };
// equipment drawn under its unit (it stays in its controller's base in the rules; shown there again once detached)
export const attachedShown = (g: any) => { if (!g.att) return false; const L = locate(g.att); return !!L && (L.zone === 'base' || L.bf != null); };

/* ---------- transient overlays driven by the state ---------- */
export const revealStore = createStore<{ by: string; why?: string; cids: string[]; n: number } | null>(null);
export const baronStore = createStore<{ i: number; n: number; phase?: 'wait' | 'arrive' } | null>(null);
export const dice: { until: number; v: View | null } = { until: 0, v: null };

function onState(v: View) {
  const prev = S.v;
  const home = () => { const to = S.tourBack ? 'tour' : 'menu'; S.tourBack = false; show(to); };
  if (v.phase === 'none') { connect(null, null); S.v = null; if (S.screen === 'game') home(); else bump(); return; }
  if (v.phase === 'ended') {
    connect(null, null); S.v = null;
    if (S.screen === 'game') { banner('Partie terminée'); setTimeout(home, 1600); }
    return;
  }
  snapshot(); // FLIP: card positions before the new state is drawn
  S.tourBack = !!(v as any).tour;
  S.v = v;
  if (v.phase === 'lobby') { bump(); return; }
  if (S.seat === 'p1' || S.seat === 'p2') S.me = S.seat;
  if (v.phase === 'playing') showRevealed(v);
  // online: the opponent's connection drops / comes back
  if (v.mode === 'pvp' && v.online && prev && prev.online && S.me) {
    const was = prev.online[other(S.me)], now = v.online[other(S.me)];
    if (was && !now) toast('Adversaire déconnecté : la partie l’attend.');
    else if (!was && now) toast('Adversaire reconnecté.');
  }
  const wantAuto = !!local.get('auto', true);
  if (v.phase === 'playing' && S.me && !!(v.auto || {})[S.me] !== wantAuto && S.autoSync !== `${S.room}${wantAuto}`) {
    S.autoSync = `${S.room}${wantAuto}`; send({ type: 'setAuto', on: wantAuto });
  }
  // next game of the match: same room, fresh board
  const newGame = prev && prev.match && v.match && prev.match.game !== v.match.game;
  if (newGame) { S.diceSeen = null; S.endFor = null; S.siding = false; closeModal(); }
  if (!prev || prev.phase !== 'playing' || newGame) {
    if (S.seat === 'solo') S.me = v.first;
    S.lastActive = null; S.lastScores = {};
    if (S.screen !== 'decks') S.screen !== 'game' && show('game');
  }
  // a new die result: the roll plays before moving on to the mulligan
  if (v.dice && v.dice.roll && v.stage !== 'main' && S.diceSeen !== S.room + v.dice.roll + v.dice.winner) {
    S.diceSeen = S.room + v.dice.roll + v.dice.winner;
    if (S.diceShownFor !== S.room) { S.diceShownFor = S.room; dice.until = Date.now() + 3600; dice.v = v; setTimeout(bump, 3650); }
  }
  // Baron Nashor just added the Baron Pit battlefield (not on a reload): the cinematic
  const pit = v.bfs.findIndex((b: any) => b.card && (cardOf(b.card) || {} as any).name === 'Baron Pit');
  if (pit >= 0 && S.bfSeen && S.bfSeen.room === S.room && S.bfSeen.n < v.bfs.length && S.baronDone !== v.bfs[pit].card.iid) {
    S.baronDone = v.bfs[pit].card.iid; baronStore.set(b => ({ i: pit, n: (b ? b.n : 0) + 1 })); sfx.baron();
  }
  S.bfSeen = { room: S.room, n: v.bfs.length };
  if (S.cast && !locate(S.cast.iid)) S.cast = null;
  // turn / score banners
  if (v.turn > 0 && S.lastActive !== v.active + v.turn) {
    if (S.lastActive != null) { banner(S.seat === 'solo' ? `Tour de ${pname(v.active)}` : v.active === S.me ? 'À vous de jouer' : `Tour de ${pname(v.active)}`); sfx.turn(); }
    S.lastActive = v.active + v.turn;
  }
  const scored: Record<string, boolean> = {};
  for (const p of ['p1', 'p2']) {
    const sc = v.players[p].score;
    if (S.lastScores[p] != null && sc !== S.lastScores[p]) scored[p] = true;
    if (S.lastScores[p] != null && sc > S.lastScores[p]) sfx.score();
    if (S.lastScores[p] != null && sc >= v.winScore && S.lastScores[p] < v.winScore) banner(v.ai && p === v.ai.seat ? `Défaite…` : `Victoire de ${pname(p)} !`);
    S.lastScores[p] = sc;
  }
  scoreBump.set(s => ({ p1: scored.p1 ? s.p1 + 1 : s.p1, p2: scored.p2 ? s.p2 + 1 : s.p2 }));
  bump();
  if (S.screen === 'game') checkEnd(v);
}
// a score change replays the bump animation of its number
export const scoreBump = createStore({ p1: 0, p2: 0 });

// cards revealed from the top of a deck (Ravenbloom Conservatory, Révéler…): both players see them for a moment
function showRevealed(v: View) {
  const r = v.shown, seq = S.room + ':' + (r ? r.seq : 0);
  if (S.shownRoom !== S.room) { S.shownRoom = S.room; S.shownSeq = seq; return; } // joining / reloading: an old reveal is not shown again
  if (!r || S.shownSeq === seq) return;
  S.shownSeq = seq;
  revealStore.set(o => ({ by: r.by, why: r.why, cids: r.cids, n: (o ? o.n : 0) + 1 }));
}

/* ================= end of game: result, match score (BO3), sideboarding ================= */
const matchNeed = (m: any) => Math.ceil(m.bo / 2);
const endKey = (v: View) => { const m = v.match || { bo: 1, wins: {}, ready: {} }; return [S.room, m.game, v.winner, m.wins[S.me], m.wins[other(S.me)], !!(m.ready || {})[S.me]].join('|'); };
const renderEndBox = () => <EndBox />;
export function checkEnd(v: View, force?: boolean) {
  if (!v.winner) { if (S.endFor) { S.endFor = null; if (modalStore.get().render === renderEndBox) closeModal(); } return; }
  const key = endKey(v);
  if (!force && (S.endFor === key || S.siding || S.endHidden === key)) return;
  S.endFor = key;
  if (modalStore.get().render !== renderEndBox) openModal(renderEndBox); // already open: it follows the state by itself
}
const next = (body: any) => api('/api/room/next', { body: { room: S.room, seat: S.seat, key: S.key, ...body } }).catch(e => toast(e.message));
function EndBox() {
  const [picking, setPicking] = useState(false);
  const v = S.v; if (!v || !v.winner) return null;
  const m = v.match || { bo: 1, wins: {}, ready: {} }, op = other(S.me);
  const won = v.winner === S.me, over = m.wins[S.me] >= matchNeed(m) || m.wins[op] >= matchNeed(m), waiting = !!(m.ready || {})[S.me];
  const again = m.bo > 1 && !over, bo = m.bo > 1 ? ` ${T('un')} BO${m.bo}` : '';
  return <div className={'box endbox ' + (won ? 'win' : 'lose')}>
    <div className="end-kicker">{m.bo > 1 ? `${T('Match')} BO${m.bo} · ${T('Partie')} ${m.game}` : T('Fin de la partie')}</div>
    <h2>{won ? T('Victoire !') : T('Défaite')}</h2>
    <p>{`${pname(v.winner)} ${T('atteint')} ${v.players[v.winner].score} ${T('points')}.`}</p>
    {m.bo > 1 ? <div className="end-score"><span>{T('Vous')}</span><b>{`${m.wins[S.me]} – ${m.wins[op]}`}</b><span>{pname(op)}</span></div> : null}
    {m.bo > 1 && over ? <p className="end-match">{m.wins[S.me] > m.wins[op] ? T('Vous remportez le match !') : T('Vous perdez le match.')}</p> : null}
    {waiting ? <p className="end-wait">{T('En attente de l’adversaire…')}</p> : null}
    <div className="row end-actions">{picking ? <PickDecks bo={m.bo} boLabel={bo} ai={!!v.ai} back={() => setPicking(false)} /> : <>
      <button className="btn" onClick={() => { S.endHidden = endKey(v); closeModal(); }}>{T('Voir le plateau')}</button>
      {(v as any).tour && over ? null : <button className="btn danger" onClick={() => { closeModal(); send({ type: 'quit' }); }}>{T((v as any).tour ? 'Abandonner le match' : 'Menu principal')}</button>}
      {(v as any).tour && over ? <button className="btn gold" onClick={() => { closeModal(); send({ type: 'quit' }); }}>{T('Retour au tournoi')}</button> : again ? <>
        <button className="btn" disabled={waiting} onClick={() => next({})}>{T('Partie suivante')}</button>
        <button className="btn gold" disabled={waiting || !v.myDeck} onClick={openSideboard}>{T('Sideboard et partie suivante')}</button>
      </> : <>
        <button className="btn" disabled={waiting} onClick={() => setPicking(true)}>{T('Autres decks')}</button>
        <button className="btn gold" disabled={waiting} onClick={() => next({})}>{`${T('Rejouer')}${bo} · ${T('mêmes decks')}`}</button>
      </>}
    </>}</div>
  </div>;
}
// a new match with other decks: mine (and the AI's, against the AI)
function PickDecks({ bo, boLabel, ai, back }: { bo: number; boLabel: string; ai: boolean; back: () => void }) {
  const [mine, setMine] = useState(local.get('deck', '')), [theirs, setTheirs] = useState(local.get('aiDeck', '') || local.get('deck', ''));
  const opts = S.decks.map(d => <option key={d.id} value={d.id}>{d.name}</option>);
  return <>
    <div className="form end-decks"><label>{T('Votre deck')}<select value={mine} onChange={e => setMine(e.target.value)}>{opts}</select></label>
      {ai ? <label>{T('Deck de l’IA')}<select value={theirs} onChange={e => setTheirs(e.target.value)}>{opts}</select></label> : null}</div>
    <button className="btn" onClick={back}>{T('Retour')}</button>
    <button className="btn gold" onClick={() => { local.set('deck', mine); if (ai) local.set('aiDeck', theirs); next({ deckId: mine, ...(ai ? { deckId2: theirs } : {}) }); }}>{bo > 1 ? `${T('Lancer')}${boLabel}` : T('Lancer la partie')}</button>
  </>;
}
// swap cards one for one between the main deck and the sideboard, then start the next game
function openSideboard() {
  if (!S.v || !S.v.myDeck) return;
  S.siding = true;
  openModal(() => <Sideboard />);
}
type L = { id: string; n: number }[];
const copy = (l?: L) => (l || []).map(x => ({ id: x.id, n: x.n }));
function Sideboard() {
  const d = S.v.myDeck;
  const [lists, setLists] = useState(() => ({ main: copy(d.cards.main), side: copy(d.cards.side) }));
  const size = d.base.main.reduce((t: number, x: any) => t + x.n, 0), total = (l: L) => l.reduce((t, x) => t + x.n, 0);
  const ok = total(lists.main) === size;
  const move = (from: 'main' | 'side', id: string) => setLists(s => {
    const to = from === 'main' ? 'side' : 'main', f = copy(s[from]), t = copy(s[to]);
    const a = f.find(x => x.id === id); if (!a) return s;
    if (!--a.n) f.splice(f.indexOf(a), 1);
    const b = t.find(x => x.id === id); if (b) b.n++; else t.push({ id, n: 1 });
    return { [from]: f, [to]: t } as any;
  });
  const byCost = (a: any, b: any) => ((S.byId[a.id] || {} as any).energy || 0) - ((S.byId[b.id] || {} as any).energy || 0) || ((S.byId[a.id] || {} as any).name || '').localeCompare((S.byId[b.id] || {} as any).name || '');
  const col = (title: string, k: 'main' | 'side', bad?: boolean) => <div className={'sb-col' + (bad ? ' bad' : '')}>
    <h4>{title}<span>{String(total(lists[k]))}</span></h4>
    <div className="sb-grid">{lists[k].slice().sort(byCost).map(x => <CardView key={x.id} c={S.byId[x.id]} onClick={() => move(k, x.id)}><span className="sb-n">{'×' + x.n}</span></CardView>)}</div>
  </div>;
  return <div className="box sideboard">
    <h3>{T('Sideboard')}</h3>
    <p className="sb-help">{`${T('Cliquez sur une carte pour la passer de l’autre côté. Le deck doit garder')} ${size} ${T('cartes')}.`}</p>
    <div className="sb-cols">{col(T('Deck principal'), 'main', !ok)}{col(T('Sideboard'), 'side')}</div>
    <div className="row">
      <button className="btn" onClick={() => setLists({ main: copy(d.base.main), side: copy(d.base.side) })}>{T('Deck d’origine')}</button>
      <button className="btn" onClick={() => { S.siding = false; S.endFor = null; closeModal(); checkEnd(S.v); }}>{T('Retour')}</button>
      <button className="btn gold" disabled={!ok} onClick={async () => {
        try { await api('/api/room/next', { body: { room: S.room, seat: S.seat, key: S.key, main: lists.main, side: lists.side } }); S.siding = false; S.endFor = null; closeModal(); if (S.v && S.v.winner) checkEnd(S.v); }
        catch (e: any) { toast(e.message); }
      }}>{T('Lancer la partie')}</button>
    </div>
  </div>;
}

// [Show Off]: the player picks the card to show (iid), shows nothing (false) or cancels the play (null)
function askShowOff(iid: string): Promise<string | false | null | undefined> {
  const L = locate(iid), d = L && cardOf(L.c), v = S.v;
  if (!d || !/\[Show Off\]/.test(d.text || '')) return Promise.resolve(undefined);
  const w = ((/\[Show Off\] (?:a |an )?([^.]*)\./.exec((d.text || '').replace(/\([^)]*\)/g, '')) || [])[1]) || '';
  const e = /:rb_energy_(\d+): or more/.exec(w);
  const ok = (x: any) => { const xd = cardOf(x); if (!xd || xd.type === 'Legend') return false;
    return /gear/i.test(w) ? xd.type === 'Gear' : /\[Hidden\]/.test(w) ? HIDDEN_RE.test(xd.text || '') : /Mech/.test(w) ? (xd.tags || []).includes('Mech') : /unit/i.test(w) ? xd.type === 'Unit' : e ? (xd.energy || 0) >= +e[1] : true; };
  const me = S.me, z = v.players[me].zones;
  const cands = [...z.hand.filter((x: any) => x.iid !== iid), ...z.base, ...v.bfs.flatMap((b: any) => [...b.units[me], ...((b.gear || {})[me] || [])])].filter(ok);
  if (!cands.length) return Promise.resolve(undefined);
  return new Promise(res => {
    const done = (r: string | false | null) => { closeModal(); res(r); };
    hideMenu();
    openModal(() => <div className="box showoff"><h3>{`${d.name} : Show Off`}</h3>
      <p className="so-help">Cliquez sur la carte à montrer (main ou plateau).</p>
      <div className="so-row">{cands.map((x: any) => <CardView key={x.iid} c={cardOf(x)} title="Montrer cette carte" onClick={() => done(x.iid)} />)}</div>
      <div className="row"><button className="btn" onClick={() => done(null)}>Annuler</button><button className="btn" onClick={() => done(false)}>Ne rien montrer</button></div>
    </div>);
  });
}
