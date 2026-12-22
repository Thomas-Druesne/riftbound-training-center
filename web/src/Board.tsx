// The game screen: board (one component per zone, cards keyed by iid so nothing is ever rebuilt), HUD, docks,
// stack, targeting bar, arrows, log and chat.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { S, T, local, other, cardOf, pname, useApp, createStore, bump } from './lib';
import { DOM_COLORS, backKind } from './cards';
import { CardFace, Preview, MuteButton, OptionsButton } from './ui';
import { send, locate, eqOn, mightShown, attachedShown, checkEnd, reconnect, scoreBump, baronStore } from './sync';
import { aimable, aimN, aimEnd, deflectOf, tokenMenu, pileClick, pileMenu, undo, endTurn, flashBf } from './actions';
import { play as playFlip } from './flip';
import { sfx } from './sfx';
import { drag } from './input';
import { Pregame } from './Pregame';

/* ---------- one card on the board ---------- */
const sigs = new Map<string, string>(); // iid -> last face shown: a card turning over (deck -> hand) flips, even in a new zone
function BoardCard({ c, faceDown, cls, zone, targeted }: { c: any; faceDown?: boolean; cls?: string; zone: string; targeted: Set<string> }) {
  const data = cardOf(c);
  const sig = (faceDown || c.hidden || c.fd ? 'B' : c.cid) + (data && data.landscape ? 'L' : '');
  const back = sig.startsWith('B') || !data;
  const inRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const prev = sigs.get(c.iid); sigs.set(c.iid, sig);
    if (prev && prev.startsWith('B') !== back && inRef.current) inRef.current.animate([{ transform: 'rotateY(90deg)' }, { transform: 'rotateY(0)' }], { duration: 300, easing: 'ease-out' });
  }, [sig]);
  const cast = S.cast, L = cast ? locate(c.iid) : null;
  const aim = cast && aimable(L) ? (cast.picks.includes(c.iid) ? 'aimed' : 'aimable') : '';
  const k = [`card ${back ? 'back ' + backKind(data, zone) : ''} ${data && data.landscape ? 'landscape' : ''} ${c.ex ? 'ex' : ''} ${S.sel === c.iid ? 'sel' : ''} ${cls || ''}`, aim,
    targeted.has(c.iid) ? 'targeted' : '', drag.iid === c.iid && drag.started ? 'dragging' : ''];
  const badges: ReactNode[] = [];
  let tok: ReactNode = null, under: ReactNode = null;
  if (c.buff && !back && !c.fd) tok = <div className={'bufftok' + (c.buff < 0 ? ' neg' : '')} title="Buff">{(c.buff > 0 ? '+' : '') + c.buff}</div>;
  // a face-down card shows nothing about itself (not even to its owner: the opponent may be looking at the screen)
  if (back || c.fd) { if (/hiddencard/.test(cls || '')) badges.push(<span key="hid" className="badge hid">{T('CACHÉE')}</span>); }
  else {
    // damage: a red burst in the top-right corner (healed after a combat it survives, and at end of turn)
    if (c.dmg) badges.push(<span key="dmg" className="badge dmg" title={T('Blessures') + ' : ' + c.dmg}>{String(c.dmg)}</span>);
    // Might gained or lost this turn (spells, abilities): a rounded square in the bottom-left corner, already counted in ⚔
    if (c.tb && !c.fd) badges.push(<span key="tmod" className={'badge tmod' + (c.tb < 0 ? ' neg' : '')} title={T('Force modifiée ce tour')}>{(c.tb > 0 ? '+' : '') + c.tb}</span>);
    const eq = eqOn(c);
    if ((c.buff || c.tb || eq.length || (c.m != null && c.m !== data!.might)) && data && data.might != null) badges.push(<span key="might" className={'badge might' + (c.role ? ' ' + c.role : '')}>{'⚔' + mightShown(c)}</span>);
    if (c.role === 'a') k.push('attacker'); if (c.role === 'd') k.push('defender');
    if (c.role) badges.push(<span key="role" className={'badge role ' + c.role}>{T(c.role === 'a' ? 'ATTAQUANT' : 'DÉFENSEUR')}</span>);
    if (c.ta) badges.push(<span key="ta" className="badge kwt">{'ASSAULT +' + c.ta}</span>);
    if (c.ts) badges.push(<span key="ts" className="badge kwt">{'SHIELD +' + c.ts}</span>);
    if (c.tt) badges.push(<span key="tt" className="badge kwt">TANK</span>);
    if (c.tg) badges.push(<span key="tg" className="badge kwt">GANKING</span>);
    if (c.att && !attachedShown(c)) { const u = locate(c.att); badges.push(<span key="eq" className="badge equip">{'⚙ ' + (u && cardOf(u.c) ? cardOf(u.c)!.name.split(',')[0] : 'attaché')}</span>); }
    if (c.emp) badges.push(<span key="emp" className="badge emp">{T('RENFORCÉE')}</span>);
    if (data && data.supertype === 'Token') k.push('token');
    if (c.rev) badges.push(<span key="rev" className="badge rev">{T('RÉVÉLÉE')}</span>);
    // [Mighty]: a unit with 5+ Might on the board
    const mighty = data && data.type === 'Unit' && (zone === 'base' || /^p[12]$/.test(zone)) && mightShown(c) >= 5;
    if (mighty) badges.push(<span key="mighty" className="badge mighty">{T('PUISSANTE')}</span>);
    if (c.buff > 0) badges.push(<span key="buffed" className={'badge buffed' + (mighty || c.st ? ' low' : '')}>{T('BUFFÉE')}</span>);
    if (c.st) { badges.push(<span key="st" className="badge stun">{T('ÉTOURDI')}</span>); k.push('stun'); }
    // equipment drawn under its unit
    const gear = ['p1', 'p2'].flatMap(p => S.v.players[p].zones.base.filter((g: any) => g.att === c.iid));
    if (gear.length && zone !== 'gear') under = <div className="under">{gear.map(g => <BoardCard key={g.iid} c={g} cls="undergear" zone="gear" targeted={targeted} />)}</div>;
  }
  return <div className={k.filter(Boolean).join(' ')} data-iid={c.iid} data-cid={back ? undefined : data!.id}>
    {under}{tok}<div className="in" ref={inRef}>{back ? null : <CardFace c={data!} />}</div><div className="badges">{badges}</div>
  </div>;
}
const list = (cards: any[], zone: string, targeted: Set<string>, o: { back?: boolean; cls?: string; stack?: boolean } = {}) => {
  const l = o.stack ? cards.slice().reverse() : cards; // index 0 = top of pile = last child
  return l.map(c => <BoardCard key={c.iid} c={c} faceDown={o.back} cls={o.cls} zone={zone} targeted={targeted} />);
};
const nVar = (n: number) => ({ ['--n' as any]: Math.max(1, n) }); // battlefield units shrink to fit on one row

const PILE_TIP: Record<string, (mine: boolean) => string> = {
  main: mine => (mine ? 'Clic : piocher · Clic droit : options' : 'Deck adverse'),
  runeDeck: mine => (mine ? 'Clic : canaliser une rune · Clic droit : options' : 'Deck de runes adverse'),
  trash: () => 'Clic : voir la défausse',
  banish: () => 'Clic : voir les cartes bannies',
};
export const pileDragged = { v: false };
function Half({ p, cls, tg }: { p: string; cls: string; tg: Set<string> }) {
  const v = S.v, isMe = p === S.me, z = v.players[p].zones;
  const live = v.stage === 'main' && !v.winner, turn = live && (isMe ? v.active === S.me : v.active !== S.me);
  const zb = (zcls: string, label: string, drop: any, inner: ReactNode) => <div className={'zone ' + zcls} data-drop={JSON.stringify(drop)}><span className="lbl">{label}</span>{inner}</div>;
  const pool = v.players[p].pool || { e: 0, p: [] };
  const doms = Object.entries<number>(pool.p.reduce((a: any, d: string) => ((a[d] = (a[d] || 0) + 1), a), {}));
  return <div className={'half ' + cls + (turn ? ' turn' : '')}>
    {zb('z-legend', 'Légende', { p, zone: 'legend' }, <div className="slot" data-z={p + ':legend'}>{list(z.legend, 'legend', tg)}</div>)}
    {zb('z-champion', 'Champion', { p, zone: 'champion' }, <div className="slot" data-z={p + ':champion'}>{list(z.champion, 'champion', tg)}</div>)}
    {zb('z-base', 'Base' + (isMe ? '' : ' · ' + pname(p)), { p, zone: 'base' }, <div className="row" data-z={p + ':base'} style={nVar(z.base.length)}>{list(z.base.filter((c: any) => !attachedShown(c)), 'base', tg)}</div>)}
    {zb('z-runes', 'Réserve de runes', { p, zone: 'runes' }, <>
      <div className="pool" data-pool={p}>
        {pool.e ? <span className="pe" title="Énergie en réserve">{`⚡ ${pool.e}`}</span> : null}
        {(pool.r || []).map((r: any, i: number) => <span key={'r' + i} className="pp" style={{ ['--dc' as any]: '#f5c84b' }} title={'Réservé : ' + ({ spell: 'sorts', ug: 'unités et équipements', gear: 'équipements', unit: 'unités' } as any)[r.k]}>{`${r.e ? `⚡ ${r.e} ` : ''}${r.p ? `◆ ${r.p} ` : ''}${({ spell: 'sorts', ug: 'unités/équip.', gear: 'équip.', unit: 'unités' } as any)[r.k]}`}</span>)}
        {doms.map(([dom, n]) => <span key={dom} className="pp" style={{ ['--dc' as any]: DOM_COLORS[dom] || '#f5c84b' }} title={`Puissance ${dom === 'any' ? 'de n’importe quel domaine' : dom}`}>{`◆ ${n} ${dom === 'any' ? 'au choix' : dom}`}</span>)}
      </div>
      <div className="row" data-z={p + ':runes'} title={isMe ? 'Clic : épuiser / redresser une rune (+1 énergie en réserve)' : ''} style={nVar(z.runes.length)}>{list(z.runes, 'runes', tg)}</div></>)}
    {([['main', 'Deck', 'top'], ['trash', 'Défausse', 'top'], ['runeDeck', 'Deck de runes', 'bottom'], ['banish', 'Bannis', 'top']] as const).map(([k, label, pos]) =>
      <div key={k} className={'zone pz-' + k} data-drop={JSON.stringify({ p, zone: k, pos })}><span className="lbl">{label}</span>
        <div className="slot pile" data-pile={p + ':' + k} title={PILE_TIP[k](isMe)}
          onClick={e => { if ((e.target as HTMLElement).closest('.card') && pileDragged.v) return; pileClick(p, k); }}
          onContextMenu={e => { e.preventDefault(); e.stopPropagation(); pileMenu(p, k, e); }}>
          <div className="stack" data-z={p + ':' + k}>{list(z[k], k, tg, { back: k === 'main' || k === 'runeDeck', stack: true })}</div>
          <span className="count">{String(z[k].length)}</span>
        </div></div>)}
    <Track p={p} cls={cls} />
  </div>;
}
// score tracks (0 .. victory score) beside each player's row; click a number to set that score
function Track({ p, cls }: { p: string; cls: string }) {
  const sc = S.v.players[p].score, win = S.v.winScore || 8;
  return <div className={'track ' + cls} data-track={p}>{Array.from({ length: win + 1 }, (_, n) =>
    <button key={n} className={'tpip' + (n === sc ? ' on' : '') + (n === win ? ' win' : '') + (n < sc ? ' past' : '')} title={`${pname(p)} : ${n} point${n > 1 ? 's' : ''}`} onClick={() => n !== sc && send({ type: 'score', p, delta: n - sc })}>{String(n)}</button>)}</div>;
}
// display order of the battlefields: the Baron Pit (added during the game) sits between the two others
const bfOrder = (v: any, i: number) => ((cardOf((v.bfs[i] || {}).card) || {} as any).name === 'Baron Pit' ? 1 : i === 0 ? 0 : 2 + i);
function Bf({ i, tg }: { i: number; tg: Set<string> }) {
  const v = S.v, b = v.bfs[i], me = S.me, op = other(me), art = (cardOf(b.card) || {} as any).img || '', bx = baronStore.use();
  const ms = (p: string) => (b.units[p].length ? '⚔ ' + b.units[p].reduce((a: number, c: any) => a + mightShown(c), 0) : '');
  const cls = ['bf', v.showdown && v.showdown.bf === i ? 'showdown' : '', b.ctrl === me ? 'ctrl-me' : '', b.ctrl && b.ctrl !== me ? 'ctrl-op' : '', bx && bx.i === i && bx.phase ? 'baron-' + bx.phase : ''];
  const units = (p: string) => [...b.units[p], ...((b.gear || {})[p] || [])];
  return <div className={cls.filter(Boolean).join(' ')} data-bf={i} style={{ order: bfOrder(v, i), ['--bfart' as any]: art ? `url("${art}")` : 'none' }}>
    <div className="units" data-drop={JSON.stringify({ bf: i, side: op })} data-z={`bf${i}:${op}`} style={nVar(units(op).length)}>{list(units(op), op, tg)}</div>
    <div className="mid">
      <div className="bfcol">
        <span className="might-sum op" data-ms={`${i}:${op}`} title="Force adverse ici">{ms(op)}</span>
        <div className="bfcard slot" data-z={`bfc${i}`} style={{ padding: 0, minHeight: 0, width: 'auto' }}>{list(b.card ? [b.card] : [], 'bfc', tg)}</div>
        <span className="might-sum me" data-ms={`${i}:${me}`} title="Votre force ici">{ms(me)}</span>
      </div>
      <div className="bfctl">
        <button className={'crest ' + (b.ctrl ? (b.ctrl === me ? 'me' : 'op') : '')} title="Contrôle (clic : moi / clic droit : adversaire)" data-crest={i}
          onClick={() => send({ type: 'control', bf: i, p: me })} onContextMenu={e => { e.preventDefault(); send({ type: 'control', bf: i, p: op }); }}>⚑</button>
        <button className="btn sm" data-fight={i} title="Combat (unités des deux côtés) ou conquête (+1 point)" onClick={() => {
          const bb = S.v.bfs[i];
          if (S.v.showdown && S.v.showdown.bf === i) send({ type: 'pass' });
          else if (bb.units.p1.length && bb.units.p2.length) send({ type: 'fight', bf: i, att: bb.units[S.me].length ? S.me : other(S.me) });
          else send({ type: 'conquer', bf: i });
          flashBf(i);
        }}>⚔</button>
      </div>
    </div>
    <div className="units" data-drop={JSON.stringify({ bf: i, side: me })} data-z={`bf${i}:${me}`} style={nVar(units(me).length)}>{list(units(me), me, tg)}</div>
    <div className="bfhidden op" data-z={`bfh${i}:${op}`} title="Carte cachée (Hidden)">{list((b.hidden || []).filter((c: any) => c.owner === op), 'hidden', tg, { cls: 'hiddencard' })}</div>
    <div className="bfhidden me" data-z={`bfh${i}:${me}`} data-drop={JSON.stringify({ hide: i })} title="Votre carte cachée (Hidden) : glissez ici une carte [Hidden] de votre main">{list((b.hidden || []).filter((c: any) => c.owner === me), 'hidden', tg, { cls: 'hiddencard' })}</div>
  </div>;
}
function Board({ tg }: { tg: Set<string> }) {
  const v = S.v, me = S.me, op = other(me);
  return <div className="board" id="board">
    <div className="handwrap op zone" data-drop={JSON.stringify({ p: op, zone: 'hand' })}><span className="hlbl">{'Main · ' + pname(op)}</span>
      <div className="hand op" data-z={op + ':hand'} style={nVar(v.players[op].zones.hand.length)}>{list(v.players[op].zones.hand, 'hand', tg)}</div></div>
    <Half p={op} cls="op" tg={tg} />
    <div className="bfrow">{v.bfs.map((_: any, i: number) => <Bf key={i} i={i} tg={tg} />)}</div>
    <Half p={me} cls="me" tg={tg} />
    <div className="handwrap mine zone" data-drop={JSON.stringify({ p: me, zone: 'hand' })}><span className="hlbl">Votre main</span>
      <div className="hand mine" data-z={me + ':hand'} style={nVar(v.players[me].zones.hand.length)}>{list(v.players[me].zones.hand, 'hand', tg)}</div></div>
  </div>;
}

/* ---------- HUD ---------- */
const STAGE_LABEL: Record<string, string> = { bf: 'Choix des champs de bataille', dice: 'Qui commence ?', mulligan: 'Mulligan' };
const Think = ({ t }: { t: string }) => <span className="thinking">{t}<i /><i /><i /></span>;
function ScoreWidget({ p }: { p: string }) {
  const v = S.v, sc = v.players[p].score, mine = p === S.me, bumps = scoreBump.use();
  return <div className={'score ' + (mine ? 'me' : 'op')}>
    {v.active === p && v.turn > 0 ? <span className="active-dot" title="Joueur actif" /> : null}
    <span className="nm" title={v.players[p].deckName}>{pname(p)}</span>
    <button onClick={() => send({ type: 'score', p, delta: -1 })}>−</button>
    <span key={(bumps as any)[p]} className={'val' + ((bumps as any)[p] ? ' bump' : '')}>{String(sc)}</span>
    <button onClick={() => send({ type: 'score', p, delta: 1 })}>+</button>
    <div className="pips">{Array.from({ length: v.winScore }, (_, i) => <i key={i} className={'pip' + (i < sc ? ' on' : '')} />)}</div>
    <span className="xp" title="Expérience (XP) — clic : +1, clic droit : −1" onClick={() => send({ type: 'xp', p, delta: 1 })} onContextMenu={e => { e.preventDefault(); send({ type: 'xp', p, delta: -1 }); }}>{`XP ${v.players[p].xp || 0}`}</span>
  </div>;
}
const Kbd = ({ k }: { k?: string }) => (k ? <span className="kbd">{k}</span> : null);
function Hud() {
  const v = S.v, me = S.me;
  // the AI's turn, unless it is waiting for me (its card on the stack, my Focus in a showdown, my choice)
  const topC = v.chain && v.chain[v.chain.length - 1];
  const waitMe = (topC && topC.cb && topC.cb.by !== me && !topC.cb.seen) || (v.showdown && v.showdown.focus === me) || (v.pending && v.pending.to === me);
  const aiTurn = v.ai && v.active === v.ai.seat && v.turn > 0 && !v.winner && !waitMe;
  const pre = v.stage !== 'main', waitOther = v.pending && v.pending.to !== me, on = !!(v.auto || {})[me];
  return <header className={'hud' + (aiTurn ? ' locked' : '')} id="hud">
    <div className="turninfo">{pre ? 'Avant-partie' : `Tour ${v.turn}`}<small>{pre ? STAGE_LABEL[v.stage] : waitOther ? <Think t={`${pname(v.pending.to)} choisit (${v.pending.card})`} /> : aiTurn ? <Think t={`${pname(v.active)} réfléchit`} /> : waitMe && v.active !== me ? <span className="yourmove">{T('À vous de répondre')}</span> : `${pname(v.active)} joue`}</small></div>
    <ScoreWidget p={me} /><ScoreWidget p={other(me)} /><div className="sep" />
    {pre ? null : <>
      <button className="btn sm " title="Créer des jetons dans votre base (clic droit sur un champ de bataille pour les y créer)" onClick={e => tokenMenu(e)} data-token>Jeton<Kbd k="J" /></button>
      <div className="sep" />
      <button className="btn sm dicebtn" title="Lancer un dé" onClick={() => send({ type: 'roll', sides: 6 })}>🎲</button>
    </>}
    <div className="grow" />
    {pre ? null : <button className="undobtn" disabled={!v.canUndo} title="Annuler ma dernière action (Ctrl+Z). Ce que l’adversaire a joué depuis est annulé aussi." onClick={undo}><span className="ic">↶</span><span className="lbl">Annuler</span></button>}
    {/* "Mode auto": off = you do everything by hand; on = draw, ready, channel, points, combat, payments and card effects are automatic */}
    <button className={'autosw' + (on ? ' on' : '')} title={on ? 'Mode auto activé : pioche, redressement, canalisation, points, combats, paiements et effets des cartes sont automatiques. Cliquez pour tout faire à la main.' : 'Mode manuel : vous faites tout à la main. Cliquez pour tout automatiser.'}
      onClick={() => { local.set('auto', !on); S.autoSync = `${S.room}${!on}`; send({ type: 'setAuto', on: !on }); }}><span className="sw"><i /></span><span className="md">Mode </span>auto</button>
    <MuteButton />
    <OptionsButton onAiHand={reconnect} />
    {v.mode === 'ai' ? null : <span className="roomtag" title="Tag de la partie">{`Tag ${v.room}`}</span>}
    {v.winner ? <button className="btn sm gold" onClick={() => { S.endHidden = null; S.endFor = null; checkEnd(S.v, true); }}>{T('Résultat')}</button> : null}
    <button className="btn sm danger" onClick={() => { if (v.winner || confirm('Quitter la partie ? Elle se termine pour les deux joueurs.')) send({ type: 'quit' }); }}>{v.winner ? 'Quitter' : 'Abandonner'}</button>
  </header>;
}
// bottom docks: draw / channel on the left, ready all / end turn on the right
function Docks() {
  const v = S.v, main = v.stage === 'main', locked = !v.winner && (v.ai ? v.active === v.ai.seat : v.mode === 'pvp' && v.active !== S.me) ? ' locked' : '';
  return <>
    <div className={'dock l' + locked} id="dock-l">{main ? <>
      <button className="btn " onClick={() => send({ type: 'draw', n: 1 })}>Piocher<Kbd k="D" /></button>
      <button className="btn " onClick={() => send({ type: 'channel', n: 1 })}>Canaliser<Kbd k="C" /></button></> : null}</div>
    <div className={'dock r' + locked} id="dock-r">{main ? <>
      <button className="btn " onClick={() => send({ type: 'readyAll' })}>Redresser tout<Kbd k="R" /></button>
      <button className="btn gold" title="Passe la main. Le tour suivant démarre seul : unités et runes redressées, points de tenue, 2 runes canalisées, 1 carte piochée." onClick={endTurn}>Fin de tour<Kbd k="N" /></button></> : null}</div>
  </>;
}

/* ---------- the stack (spells waiting to resolve) and the showdown in progress ---------- */
// a panel's handle: drag it anywhere (its centre follows the pointer), double-click to put it back in the middle
function Grab({ target, storeKey, what }: { target: () => HTMLElement | null; storeKey: string; what: string }) {
  return <button className="st-grab" title="Déplacer (double-clic : recentrer)" aria-label={'Déplacer ' + what}
    onPointerDown={e => {
      const P = target(), g = e.currentTarget;
      if (!P || !P.classList.contains('center')) return;
      e.preventDefault(); g.setPointerCapture(e.pointerId);
      const r = P.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const clamp = (x: number, half: number, max: number) => Math.max(half, Math.min(max - half, x));
      g.onpointermove = m => { P.style.left = clamp(m.clientX - dx, r.width / 2, innerWidth) + 'px'; P.style.top = clamp(m.clientY - dy, r.height / 2, innerHeight) + 'px'; drawArrows(); };
      g.onpointerup = () => { g.onpointermove = g.onpointerup = null; local.set(storeKey, { x: parseFloat(P.style.left), y: parseFloat(P.style.top) }); };
    }}
    onDoubleClick={() => { local.set(storeKey, null); const P = target(); if (P) P.style.left = P.style.top = ''; drawArrows(); }}>⠿</button>;
}
function Stack({ tg }: { tg: Set<string> }) {
  const v = S.v, top = v.chain && v.chain[v.chain.length - 1], sd = v.showdown, me = S.me, vsAI = !!v.ai;
  const bfName = (i: number) => { const b = v.bfs[i] && v.bfs[i].card; const d = b && cardOf(b); return d ? d.name : 'champ de bataille'; };
  let info: ReactNode = null;
  if (top) {
    const mine = top.cb.by === me, d = cardOf(top);
    info = <><b>{`Pile : ${d ? d.name : 'carte'}`}</b><span>{mine ? ' (la vôtre)' : ` (${pname(top.cb.by)})`}</span>
      {mine && vsAI && !top.cb.seen ? <Think t={`${pname(other(me))} réfléchit à une réponse`} />
        : mine ? <><small>{top.cb.fx ? 'Son effet s’applique à la résolution.' : 'Effet non géré : appliquez-le à la main, puis :'}</small>
          <button className="btn gold" onClick={() => send({ type: 'chainResolve' })}>Résoudre</button>
          {top.cb.fx ? <button className="btn sm" title="Retire le sort de la pile sans appliquer son effet (à faire à la main)" onClick={() => send({ type: 'chainResolve', apply: false })}>Sans effet</button> : null}</>
        : <><small>Répondez avec une [Reaction] (glissez-la sur le plateau), ou :</small><button className="btn gold" onClick={() => send({ type: 'chainPass' })}>Laisser résoudre</button></>}</>;
  } else if (sd) {
    // combat when both players have units there; otherwise a non-combat showdown (rule 344.2): the newcomer conquers after
    const b = v.bfs[sd.bf], fight = !!b && [me, other(me)].every(q => (b.units[q] || []).some((c: any) => (cardOf(c) || {} as any).type === 'Unit'));
    const end = fight ? 'combat' : 'conquête';
    info = <><b>{`${fight ? '⚔ Combat' : '⚑ Affrontement'} · ${bfName(sd.bf)}`}</b><span>{fight ? ` (${pname(sd.att)} attaque)` : ` (${pname(sd.att)} arrive, sans combat)`}</span>
      <ol className="sd-steps">{['Actions et réactions', fight ? 'Dégâts du combat' : 'Conquête'].map((x, k) => <li key={k} className={k === 0 ? 'on' : ''}>{x}</li>)}</ol>
      {sd.focus === me ? <><small>{sd.fresh && sd.att === me ? `Ajoutez des ${fight ? 'attaquants' : 'unités'}, jouez une [Action]/[Reaction], ou :` : 'À vous : jouez une [Action]/[Reaction], ou :'}</small>
        <button className="btn gold" onClick={() => send({ type: 'pass' })}>{sd.passes ? `Passer (${end})` : 'Passer'}</button></> : <Think t={`${pname(sd.focus)} a la main`} />}</>;
  }
  // a floating window in the middle of the screen, or where the player dragged it last (each window its own spot)
  const key = top ? 'stackPos' : 'sdPos', pos = (top || sd) && local.get<{ x: number; y: number } | null>(key, null);
  return <div className={'chainbox' + (top || sd ? ' show center' : '') + (!top && sd ? ' sd' : '')} id="stack" style={{ left: pos ? pos.x : '', top: pos ? pos.y : '' }}>
    <div className="st-cards" data-z="chain">{list(v.chain || [], 'chain', tg)}</div>
    <div className="st-info">{info}</div>
    <Grab key={key} target={() => document.getElementById('stack')} storeKey={key} what={top ? 'la fenêtre de pile' : 'la fenêtre d’affrontement'} />
  </div>;
}
// targeting bar: in the middle of the screen like the stack panel, movable by its handle (position remembered)
function AimBar() {
  const c = S.cast; if (!c) return null;
  const L = locate(c.iid); if (!L) return null;
  const d = cardOf(L.c), pos = local.get<{ x: number; y: number } | null>('aimPos', null);
  // [Deflect] on the enemy units picked: extra Power paid with the card
  const defl = deflectOf(c.picks);
  return <div id="aimbar" className="center" style={pos ? { left: Math.min(pos.x, innerWidth - 40), top: Math.min(pos.y, innerHeight - 40) } : undefined}>
    <b>{`${c.kind === 'activate' ? '⚡' : '🎯'} ${d ? d.name : 'Sort'}`}</b>{c.label ? <i>{c.label}</i> : null}
    {c.n ? <span>{`Cliquez sur ${aimN(c) > 1 ? `jusqu’à ${aimN(c)} cibles` : 'la cible'} sur le plateau (${c.picks.length}/${aimN(c)}).`}</span> : null}
    {c.dup ? <span>{T('Une même unité peut être choisie plusieurs fois : un clic par coup.')}</span> : null}
    {defl ? <span className="defl">{`Deflect : +${defl} ◆ au choix à payer.`}</span> : null}
    {c.rep ? <button className={'btn rep' + (c.extra.repeat ? ' on' : '')} title="Payer le coût Repeat pour lancer l’effet une seconde fois"
      onClick={() => { c.extra = { ...c.extra, repeat: !c.extra.repeat }; while (c.picks.length > aimN(c)) c.picks.pop(); S.cast = { ...c }; bump(); }}>{`${c.extra.repeat ? '☑' : '☐'} ✦ Repeat (+${c.rep})`}</button> : null}
    <button className="btn gold" onClick={() => aimEnd(true)}>{c.kind === 'activate' ? 'Activer' : c.picks.length || !c.n ? (c.extra.repeat ? 'Lancer deux fois' : 'Lancer') : 'Lancer sans cible'}</button>
    <button className="btn" onClick={() => aimEnd(false)}>Annuler</button>
    <Grab target={() => document.getElementById('aimbar')} storeKey="aimPos" what="la fenêtre de ciblage" />
  </div>;
}
// SVG overlay: one curved arrow per declared target, from the spell on the stack (or the card being cast)
const arrowLinks = (): [string, string, string, string?][] => {
  if (!S.v) return [];
  const links: [string, string, string, string?][] = (S.v.chain || []).flatMap((c: any) => ((c.cb && c.cb.targets) || []).map((t: string) => [c.iid, t, c.cb.by]));
  if (S.cast) for (const t of S.cast.picks) links.push([S.cast.iid, t, S.me]);
  // targets the opponent actually hit (abilities, units, effects chosen on resolution): shown AIM_MS after they appear
  const now = Date.now(), first = !aimInit;
  aimInit = true;
  for (const a of S.v.aims || []) {
    const k = `${a.n}:${a.src}:${a.to}`; // a rematch counts from 1 again
    if (!aimSeen.has(k)) aimSeen.set(k, first ? 0 : now); // the ones already there when the page loads stay hidden
    if (a.by !== S.me && now - aimSeen.get(k)! < AIM_MS) links.push([a.src, a.to, a.by, a.own]);
  }
  return links;
};
const AIM_MS = 4000, aimSeen = new Map<string, number>();
let aimTimer = 0, aimInit = false;
// the source may have left the board (a spell now in its owner's trash): the arrow starts from that pile
const cardEl = (iid: string, by?: string) => document.querySelector(`#board [data-iid="${iid}"], #stack [data-iid="${iid}"]`) || (by ? document.querySelector(`[data-pile="${by}:trash"]`) : null);
export function drawArrows() {
  const g = document.querySelector('#arrows > g'); if (!g) return;
  const shown = new Map<string, SVGPathElement>();
  g.querySelectorAll<SVGPathElement>('path[data-k]').forEach(p => shown.set(p.dataset.k!, p));
  const want = !S.v || S.screen !== 'game' ? [] : arrowLinks();
  // redraw when the oldest shown aim expires
  const left = [...aimSeen.values()].map(t => t + AIM_MS - Date.now()).filter(t => t > 0);
  clearTimeout(aimTimer);
  if (left.length) aimTimer = window.setTimeout(drawArrows, Math.min(...left) + 30);
  // paths are kept and only reshaped: recreating them restarted their fade-in and dash animation (the arrows blinked)
  for (const [from, to, by, own] of want) {
    const k = `${from}>${to}`;
    let p = shown.get(k);
    shown.delete(k);
    const a = cardEl(from, by), b = cardEl(to, own); // a target the effect killed: its owner's trash
    if (!a || !b) continue; // a card briefly out of the DOM during a re-render: the arrow keeps its last shape
    const r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect();
    const x1 = r1.left + r1.width / 2, y1 = r1.top + r1.height / 2, x2 = r2.left + r2.width / 2, y2 = r2.top + r2.height / 2;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - Math.min(160, Math.hypot(x2 - x1, y2 - y1) * 0.3);
    if (!p) {
      const c = by === S.me ? 'me' : 'op';
      p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.dataset.k = k;
      p.setAttribute('class', 'arrow ' + c); p.setAttribute('marker-end', `url(#ah-${c})`);
      g.append(p);
    }
    p.classList.remove('out');
    p.setAttribute('d', `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`);
  }
  for (const p of shown.values()) { // gone: a short fade-out, then removed
    if (p.classList.contains('out')) continue;
    p.classList.add('out');
    setTimeout(() => { if (p.classList.contains('out')) p.remove(); }, 200);
  }
}
// follows the cards while they slide into place after a state change (one reshape per frame, no new elements)
let followUntil = 0;
function followArrows() {
  const run = !followUntil;
  followUntil = performance.now() + 650;
  if (!run) return;
  const step = () => { drawArrows(); if (performance.now() < followUntil) requestAnimationFrame(step); else followUntil = 0; };
  requestAnimationFrame(step);
}
export const Arrows = () => <svg id="arrows"><defs>{['me', 'op'].map(k => <marker key={k} id={'ah-' + k} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={`var(--${k})`} /></marker>)}</defs><g /></svg>;

/* ---------- log and chat ---------- */
function Log() {
  const ref = useRef<HTMLDivElement>(null), log = S.v.log, last = useRef(0);
  const atBottom = useRef(true);
  useLayoutEffect(() => {
    const L = ref.current!;
    if (atBottom.current || log.length !== last.current) L.scrollTop = L.scrollHeight;
    last.current = log.length;
  });
  return <div className="log" id="log" ref={ref} onScroll={e => { const L = e.currentTarget; atBottom.current = L.scrollHeight - L.scrollTop - L.clientHeight < 40; }}>
    {log.map((e: any, i: number) => {
      const cls = e.msg.startsWith('—') || e.msg.startsWith('Fin du') ? 'turn' : e.msg.startsWith('💬') ? 'chat' : e.msg.startsWith('🏆') || e.msg.startsWith('⚔') ? 'big' : '';
      return <div key={i} className={cls}>{e.msg}</div>;
    })}
  </div>;
}
export const chatRef: { el: HTMLInputElement | null } = { el: null };
function Chat() {
  return <form className="chat" id="chat" onSubmit={e => { e.preventDefault(); const i = chatRef.el!; if (i.value.trim()) send({ type: 'chat', msg: i.value }); i.value = ''; i.blur(); }}>
    <input id="chat-in" ref={el => { chatRef.el = el; }} placeholder="Message… (Entrée)" autoComplete="off" />
  </form>;
}

// the opponent's hand hangs under the top bar, centred between the die button and "Annuler"
function placeOpHand() {
  const w = document.querySelector<HTMLElement>('.handwrap.op'), board = document.getElementById('board'), a = document.querySelector('.hud .dicebtn'), b = document.querySelector('.hud .undobtn');
  if (!w || !board) return;
  const br = board.getBoundingClientRect();
  const x = a && b ? (a.getBoundingClientRect().right + b.getBoundingClientRect().left) / 2 : br.left + br.width * 0.7;
  w.style.left = Math.round(x - br.left) + 'px';
}
export const sideStore = createStore(!!local.get('sideOff', false));

export function Game() {
  useApp();
  const off = sideStore.use();
  const [, setTick] = useState(0);
  useLayoutEffect(() => {
    if (!S.v || S.v.phase !== 'playing') return;
    const moved = playFlip();
    if (moved && S.v.rev !== S.soundRev) { S.soundRev = S.v.rev; sfx.card(); }
    placeOpHand(); drawArrows(); followArrows();
  });
  useEffect(() => { const r = () => { placeOpHand(); drawArrows(); setTick(n => n + 1); }; addEventListener('resize', r); return () => removeEventListener('resize', r); }, []);
  const v = S.v;
  if (!v || v.phase !== 'playing') return null;
  const tg = new Set(arrowLinks().map(l => l[1]));
  return <>
    <div className={'game' + (off ? ' side-off' : '')}>
      <aside className="side" id="side-panel">
        <Preview />
        <Stack tg={tg} />
        <Log />
        <Chat />
      </aside>
      <div className="table">
        <button className="side-tog" type="button" aria-controls="side-panel" aria-expanded={!off} title={off ? 'Afficher le panneau (aperçu des cartes, journal, chat)' : 'Masquer le panneau'}
          onClick={() => { local.set('sideOff', !off); sideStore.set(!off); setTimeout(() => dispatchEvent(new Event('resize')), 450); }}>{off ? '›' : '‹'}</button>
        <Hud />
        <Board tg={tg} />
        <Docks />
      </div>
    </div>
    <Pregame />
    <AimBar />
  </>;
}
