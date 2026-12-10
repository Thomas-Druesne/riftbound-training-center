// Shared UI pieces: card view, modal, toast, banner, hover zoom, preview, context menu, sound / options buttons.
import { useLayoutEffect, useRef, useState, type ReactNode, type HTMLAttributes } from 'react';
import { S, T, createStore, modalStore, closeModal, toastStore, bannerStore, local, api, toast, openModal, useApp, type Card, type Inst } from './lib';
import { DOM_COLORS, TYPE_FR, backKind } from './cards';
import { sfx } from './sfx';
import { LANG } from './i18n';

/* ---------- card face ---------- */
// Images are hot-linked from the official CDN at display time (never downloaded/stored); a drawn frame is the fallback.
export function CardFace({ c }: { c: Card }) {
  const [broken, setBroken] = useState(false);
  const dc = DOM_COLORS[(c.domain || [])[0]] || '#667';
  return <>
    <div className={'frame' + (c.supertype === 'Token' && !c.img ? ' tokenface' : '')} style={{ ['--dc' as any]: dc }}>
      {c.energy != null ? <div className="fe">{String(c.energy)}</div> : null}
      <div className="fn">{c.name}</div>
      <div className="ft">{[TYPE_FR[c.type] || c.type, c.supertype === 'Token' ? 'Jeton' : c.supertype].filter(Boolean).join(' · ')}</div>
      <div className="fx">{c.text || ''}</div>
      {c.might != null ? <div className="fm">{'⚔ ' + c.might}</div> : null}
    </div>
    {c.img && !broken ? <img src={c.img} alt={c.name} loading="lazy" decoding="async" draggable={false} referrerPolicy="no-referrer" onError={() => setBroken(true)} /> : null}
  </>;
}
type CardViewProps = { c: Card | null; back?: boolean; cls?: string; children?: ReactNode } & HTMLAttributes<HTMLDivElement>;
// generic card element (deck builder, viewer, preview, prompts)
export function CardView({ c, back = false, cls = '', children, ...rest }: CardViewProps) {
  return <div className={`card ${cls} ${back ? 'back' : ''} ${c && c.landscape ? 'landscape' : ''}`} data-cid={!back && c ? c.id : undefined} {...rest}>
    <div className="in">{back || !c ? null : <CardFace c={c} />}</div>
    {children}
  </div>;
}

/* ---------- modal / toast / banner ---------- */
export function Modal() {
  const m = modalStore.use();
  useApp(); // the content reads the game state (viewer, end of game)
  return <div id="modal" className={'modal' + (m.render ? ' show' : '') + (m.panel ? ' panel' : '')} onPointerDown={e => { if ((e.target as HTMLElement).id === 'modal') closeModal(); }}>
    {m.render ? <ModalBody key={m.id} render={m.render} /> : null}
  </div>;
}
const ModalBody = ({ render }: { render: () => ReactNode }) => <>{render()}</>;
export function Toast() { const t = toastStore.use(); return <div id="toast" className={'toast' + (t.show ? ' show' : '')}>{t.msg}</div>; }
export function Banner() { const b = bannerStore.use(); return b.n ? <div id="banner" key={b.n} className="banner show">{b.txt}</div> : <div id="banner" className="banner" />; }

/* ---------- preview (side panel) ---------- */
export const previewStore = createStore<{ c: Card | null; inst?: Inst; zone?: string } | null>(null);
export const showPreview = (c: Card | null, inst?: Inst, zone?: string) => previewStore.set({ c, inst, zone });
export function Preview() {
  const p = previewStore.use();
  if (!p) return <div className="preview" id="preview"><div className="preview-empty">Survolez une carte</div></div>;
  const c = p.c;
  if (!c) return <div className="preview" id="preview"><CardView c={null} back cls={backKind(null, p.zone)} /></div>;
  const bits = [c.domain.join(' / '), c.energy != null ? `Coût ${c.energy}` : '', c.power != null ? `Puissance ${c.power}` : '', c.might != null ? `Force ${c.might}${p.inst && p.inst.buff ? ` (${c.might + p.inst.buff})` : ''}` : '', c.tags.join(', ')].filter(Boolean);
  return <div className="preview" id="preview"><CardView c={c} /><div className="pinfo">{bits.join(' · ')}</div></div>;
}

/* ---------- hover zoom: a big readable copy next to any face-up card ---------- */
export const zoomStore = createStore<{ el: HTMLElement; cid: string } | null>(null);
export function Zoom() {
  const z = zoomStore.use(), ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const c = z && S.byId[z.cid];
  useLayoutEffect(() => {
    if (!z || !c || !ref.current || !ref.current.firstElementChild) return setPos(null);
    const r = z.el.getBoundingClientRect(), zr = ref.current.firstElementChild.getBoundingClientRect();
    const gap = 16, inHand = !!z.el.closest('.hand.mine');
    let x = r.right + gap;
    if (x + zr.width > innerWidth - 8) x = r.left - gap - zr.width;
    const y = inHand ? innerHeight - zr.height - 12 : r.top + r.height / 2 - zr.height / 2;
    setPos({ left: Math.max(8, x), top: Math.max(8, Math.min(y, innerHeight - zr.height - 8)) });
  }, [z, c]);
  // the last card stays rendered while fading out
  const last = useRef<Card | null>(null);
  if (c) last.current = c;
  return <div ref={ref} className={'zoom' + (z && c && pos ? ' show' : '')} style={pos || undefined}>{last.current ? <CardView c={last.current} /> : null}</div>;
}

/* ---------- context menu ---------- */
// items: [label, fn, key] | '-' | { sub: label, items: [...] } | { row, info, btns: [[n, fn]] } | null
export type MenuItem = [string, () => void, string?] | '-' | { sub: string; items: MenuItem[] } | { row: string; info: string; btns: [number, () => void][] } | null | undefined;
export const menuStore = createStore<{ x: number; y: number; title?: string; items: MenuItem[]; n: number } | null>(null);
export const menu = (e: { clientX: number; clientY: number }, title: string | undefined, items: MenuItem[]) => menuStore.set(m => ({ x: e.clientX, y: e.clientY, title, items, n: (m ? m.n : 0) + 1 }));
export const hideMenu = () => { if (menuStore.get()) menuStore.set(null); };
function MenuList({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(-1);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const later = (fn: () => void, ms: number) => { clearTimeout(t.current); t.current = setTimeout(fn, ms); };
  return <>{items.map((it, i) => {
    if (!it) return null;
    if (it === '-') return <hr key={i} />;
    // resting on a plain item closes the open sibling submenu after a short delay (crossing it on the way does not)
    const rest = () => { if (open >= 0) later(() => setOpen(-1), 300); };
    if ('row' in it) return <div key={i} className="qrow" onPointerEnter={rest}><span className="ql">{it.row}<small>{it.info}</small></span>
      {it.btns.map(([n, fn]) => <button key={n} className="qn" title={`Créer ${n}`} onClick={() => { hideMenu(); fn(); }}>{'×' + n}</button>)}</div>;
    if ('sub' in it) // hover intent: opens on hover, stays open while the pointer travels to it
      return <div key={i} className={'has-sub' + (open === i ? ' open' : '')}
        onPointerEnter={() => { if (open >= 0 && open !== i) later(() => setOpen(i), 260); else { clearTimeout(t.current); setOpen(i); } }}
        onPointerLeave={() => { if (open !== i) clearTimeout(t.current); }}>
        <button onClick={() => { clearTimeout(t.current); setOpen(i); }}><span>{it.sub}</span></button>
        <div className="sub"><MenuList items={it.items} /></div>
      </div>;
    return <button key={i} onPointerEnter={rest} onClick={() => { hideMenu(); it[1](); }}><span>{it[0]}</span>{it[2] ? <kbd>{it[2]}</kbd> : null}</button>;
  })}</>;
}
export function ContextMenu() {
  const m = menuStore.use(), ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number; fx: boolean; fy: boolean } | null>(null);
  useLayoutEffect(() => {
    if (!m || !ref.current) return setPlace(null);
    const r = ref.current.getBoundingClientRect();
    // below mid-screen the menu opens upward so its bottom never hides behind the OS taskbar
    const up = m.y > innerHeight * 0.5;
    setPlace({ left: Math.max(8, Math.min(m.x, innerWidth - r.width - 8)), top: Math.max(8, up ? m.y - r.height : m.y), fx: m.x + r.width + 220 > innerWidth, fy: up });
  }, [m]);
  if (!m) return <div id="ctx" className="ctx" />;
  return <div id="ctx" ref={ref} key={m.n} className={'ctx show' + (place && place.fx ? ' flip-x' : '') + (place && place.fy ? ' flip-y' : '')}
    style={place ? { left: place.left, top: place.top } : { left: -9999, top: 0 }}>
    {m.title ? <div className="ttl">{m.title}</div> : null}
    <MenuList items={m.items} />
  </div>;
}

/* ---------- sound / options ---------- */
const muteStore = createStore(sfx.muted as boolean);
export const toggleMute = () => muteStore.set(sfx.toggle());
const Speaker = ({ m }: { m: boolean }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
  {m ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <><path d="M15.5 9a4.2 4.2 0 0 1 0 6" /><path d="M18 6.5a7.8 7.8 0 0 1 0 11" /></>}</svg>;
export function MuteButton({ fixed }: { fixed?: boolean }) { const m = muteStore.use(); return <button className={'mute' + (fixed ? ' fixed' : '')} title="Son" onClick={toggleMute}><Speaker m={m} /></button>; }
const Gear = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></svg>;
export function OptionsButton({ fixed, onAiHand }: { fixed?: boolean; onAiHand?: () => void }) {
  return <button className={'mute opt' + (fixed ? ' fixed' : '')} title={T('Options')} onClick={() => openOptions(onAiHand)}><Gear /></button>;
}
function Slider({ label, help, kind }: { label: string; help: string; kind: 'anim' | 'hover' }) {
  const [v, setV] = useState(Math.round(sfx.vol[kind] * 100));
  return <div className="opt-row"><div><span>{T(label)}</span><small>{T(help)}</small></div>
    <input type="range" min={0} max={100} value={v} onChange={e => { setV(+e.target.value); sfx.setVol(kind, +e.target.value / 100); }}
      onPointerUp={() => (kind === 'hover' ? sfx.hover() : sfx.click())} onKeyUp={() => (kind === 'hover' ? sfx.hover() : sfx.click())} />
    <b>{v + ' %'}</b></div>;
}
function Options({ onAiHand }: { onAiHand?: () => void }) {
  const m = muteStore.use();
  const langBtn = (code: string, label: string) => <button className={'btn' + (LANG === code ? ' gold' : '')} onClick={() => { if (LANG === code) return; local.set('lang', code); location.reload(); }}>{label}</button>;
  return <div className="box options">
    <h3>{T('Options')}</h3>
    <div className="opt-row"><div><span>{T('Langue')}</span><small>{T('La page se recharge pour changer de langue.')}</small></div><div className="opt-lang">{langBtn('fr', 'Français')}{langBtn('en', 'English')}</div></div>
    <Slider label="Volume des animations" help="Sons des cartes, des tours, des points et des clics." kind="anim" />
    <Slider label="Volume du survol" help="Petit son au passage de la souris sur les boutons." kind="hover" />
    {S.room && S.v && S.v.phase === 'playing' ? <div className="opt-row"><div><span>{T('Signaler un blocage')}</span><small>{T('Enregistre l’état exact de la partie pour que le problème puisse être rejoué et corrigé.')}</small></div>
      <button className="btn" onClick={async () => {
        const note = prompt(T('Que se passe-t-il ? (facultatif)')) || '';
        try { const r = await api('/api/report', { body: { room: S.room, seat: S.seat, key: S.key, note } }); closeModal(); toast(T('Rapport enregistré : ') + r.file); } catch (e: any) { toast(e.message); }
      }}>{'⚑ ' + T('Signaler')}</button></div> : null}
    <label className="opt-mute" title={T('Mode auto : pioche, redressement, canalisation, points, combats, paiements et effets des cartes sont automatiques. Le bouton en haut à droite le change pendant la partie.')}>
      <input type="checkbox" defaultChecked={local.get('autoDefault', true)} onChange={e => local.set('autoDefault', e.target.checked)} />{T('Mode auto activé au lancement d’une partie')}</label>
    <label className="opt-mute" title={T('Entraînement : les cartes en main de l’IA sont montrées face visible.')}>
      <input type="checkbox" defaultChecked={local.get('aiHand', false)} onChange={e => { local.set('aiHand', e.target.checked); onAiHand && onAiHand(); }} />{T('Voir la main de l’IA')}</label>
    <label className="opt-mute"><input type="checkbox" checked={m} onChange={toggleMute} />{T('Couper tous les sons')}</label>
    <div className="row"><button className="btn gold" onClick={closeModal}>{T('Fermer')}</button></div>
  </div>;
}
export const openOptions = (onAiHand?: () => void) => openModal(() => <Options onAiHand={onAiHand} />);
