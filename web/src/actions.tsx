// Playing cards (targets, additional costs), context menus, pile viewer: ported from public/app.js.
import { useState } from 'react';
import { S, T, bump, other, openModal, closeModal, cardOf, pname, local } from './lib';
import { HIDDEN_RE, EXTRA_RE, ALT_RE, ALT_FR, noReminder, rbText, costLabel, repeatLabels, targetCount } from './cards';
import { CardView, menu, hideMenu, showPreview, type MenuItem } from './ui';
import { send, locate, eqOn } from './sync';

export const mv = (iid: string, to: any, extra?: any) => send({ type: 'move', iid, to, ...extra });
export const undo = () => send({ type: 'undo', mine: true });
export const endTurn = () => send({ type: 'endTurn' });
export function flashBf(i: number) { const b = document.querySelector(`[data-bf="${i}"]`); if (!b) return; const f = document.createElement('div'); f.className = 'flash'; b.append(f); setTimeout(() => f.remove(), 2400); }

/* ---------- targets: chosen when a spell is cast, shown as arrows from the stack ---------- */
export const aimable = (L: any) => L && L.bfCard == null && (L.zone === 'base' || L.bf != null) && ['Unit', 'Gear'].includes((cardOf(L.c) || {} as any).type);
export const aimN = (c: any) => (c.extra.repeat ? c.n * 2 : c.n); // a repeated spell takes its targets twice
export function playCard(iid: string, extra: any = {}) {
  const d = cardOf((locate(iid) || {}).c), n = targetCount(d), rep = !!d && /\[Repeat\]/.test(d.text || '') && !/Choose one/i.test(d.text || '');
  if (!n && !rep) return askExtra(iid, d, extra, x => send({ type: 'play', iid, ...x }));
  // [Repeat] spells always open the bar: paying the extra cost is a switch there (the repeat's targets are picked too)
  S.cast = { iid, extra, n, picks: [], rep: rep && costLabel(d!.text, 'Repeat'), dup: !!d && /^\s*Do this \w+ times:/i.test(d.text || '') };
  hideMenu(); bump();
}
export function aimToggle(id: string) {
  const c = S.cast, i = c.picks.indexOf(id);
  // "Do this N times" (Falling Star): each click adds the unit again until all hits are placed; then a click takes one back
  if (c.dup && (c.picks.length < aimN(c) || i < 0)) { if (c.picks.length >= aimN(c)) c.picks.shift(); c.picks.push(id); }
  else if (i >= 0) c.picks.splice(i, 1); else { if (c.picks.length >= aimN(c)) c.picks.shift(); c.picks.push(id); }
  bump();
}
// [Deflect] on the enemy units picked: the extra Power the caster pays
export const deflectOf = (picks: string[]) => [...new Set<string>(picks)].reduce((t, id) => { const l = locate(id); return t + (l && (l.p || l.side) !== S.me && l.c.kw ? l.c.kw.deflect || 0 : 0); }, 0);
export function aimEnd(go?: boolean, deflOk?: boolean) {
  const c = S.cast; S.cast = null; bump();
  if (!go || !c) return;
  const defl = deflOk ? 0 : deflectOf(c.picks);
  if (defl) { // asked on the choice screen: yes casts it, no goes back to the targets
    const names = [...new Set<string>(c.picks)].map(id => locate(id)).filter((l: any) => l && (l.p || l.side) !== S.me && l.c.kw && l.c.kw.deflect).map((l: any) => (cardOf(l.c) || {} as any).name);
    const back = (yes: boolean) => { closeModal(); S.cast = c; bump(); if (yes) aimEnd(true, true); };
    return openModal(() => <div className="pg">
      <div className="pg-step">{T('Deflect')}</div><h2>{T('Voulez-vous payer le Deflect ?')}</h2>
      <p>{`${names.join(', ')} : +${defl} ◆ ${T('(une rune de puissance à recycler, au choix)')}. ${(S.v.auto || {})[S.me] ? T('Le mode auto la paie pour vous.') : T('À payer à la main avec vos runes.')}`}</p>
      <div className="pg-actions"><button className="btn big" onClick={() => back(false)}>{T('Non, changer de cible')}</button><button className="btn gold big" onClick={() => back(true)}>{T('Oui, payer')}</button></div>
    </div>);
  }
  const done = (x: any) => send({ type: c.kind || 'play', iid: c.iid, targets: c.picks, ...x });
  if (c.kind === 'activate') return done(c.extra);
  askExtra(c.iid, cardOf((locate(c.iid) || {}).c), c.extra, done);
}
export function activate(iid: string, k: number) {
  const ab = ((cardOf((locate(iid) || {}).c) || {} as any).ab || [])[k];
  if (!ab || !ab.nt) return send({ type: 'activate', iid, k });
  S.cast = { iid, extra: { k }, n: ab.nt, picks: [], kind: 'activate', label: rbText(ab.text) };
  hideMenu(); bump();
}
// a cost paid with cards (kill / return / discard / exhaust one of them): the player picks which; none: an optional way out
function PickPay({ title, list, many, none, go }: { title: string; list: any[]; many?: boolean; none?: [string, () => void]; go: (ids: string[]) => void }) {
  const [on, set] = useState<string[]>([]);
  const click = (id: string) => (many ? set(on.includes(id) ? on.filter(x => x !== id) : [...on, id]) : go([id]));
  return <div className="pg">
    <h2>{T(title)}</h2>
    <div className="pg-cards">{list.map(c => <CardView key={c.iid} c={cardOf(c)} cls={on.includes(c.iid) ? 'picked' : ''} role="button" style={{ cursor: 'pointer' }} onClick={() => click(c.iid)} />)}</div>
    <div className="pg-actions"><button className="btn big" onClick={closeModal}>{T('Annuler')}</button>
      {none ? <button className="btn big" onClick={none[1]}>{T(none[0])}</button> : null}
      {many ? <button className="btn gold big" disabled={!on.length} onClick={() => go(on)}>{T('Valider')}</button> : null}</div>
  </div>;
}
const pickPay = (p: any) => openModal(() => <PickPay {...p} go={(ids: string[]) => { closeModal(); p.go(ids); }} />);
const mineOf = (what: string) => { const me = S.v.players[S.me]; return [...me.zones.base, ...S.v.bfs.flatMap((b: any) => b.units[S.me])].filter((c: any) => { const t = (cardOf(c) || {} as any).type; return what === 'any' ? t === 'Unit' || t === 'Gear' : t === (what === 'gear' ? 'Gear' : 'Unit'); }); };
// the cards that can pay an additional cost of kind 'sac' (or the discard of a spell)
function payers(iid: string, d: any): any[] | null {
  const a = d.altc;
  if (a.kind === 'sac') return mineOf(a.what).filter((c: any) => c.iid !== iid && (!a.tags || a.tags.some((t: string) => ((cardOf(c) || {} as any).tags || []).includes(t))));
  if (a.kind === 'discard' && d.type === 'Spell') return S.v.players[S.me].zones.hand.filter((c: any) => c.iid !== iid);
  return null;
}
const ALT_TITLE = (a: any) => (a.kind === 'discard' ? 'Défausser une carte' : a.kind === 'xp' ? `Dépenser ${a.xp} XP` : a.kind === 'pet' ? 'Choisir un Bird, Cat, Dog ou Poro' : a.how === 'return' ? 'Reprendre une de vos cartes en main' : a.many ? 'Détruire vos unités au choix' : 'Détruire une de vos cartes');
// [Equip] / [Empower] costs paid with a card
export function kwAct(msg: any, d: any, k: 'Equip' | 'Empower') {
  const x = d && d.kx && d.kx[k];
  if (!x || !(x.kill || x.disc || x.orEx)) return send(msg);
  const list = x.disc ? S.v.players[S.me].zones.hand.filter((c: any) => x.disc === 'any' || (cardOf(c) || {} as any).type === x.disc) : mineOf('unit').filter((c: any) => c.iid !== msg.iid && (!x.orEx || !c.ex));
  if (!list.length) return send(msg);
  pickPay({ title: x.kill ? 'Détruire quelle unité ?' : x.disc ? 'Défausser quelle carte ?' : 'Épuiser quelle unité ?', list, none: x.orEx ? ['Payer la puissance', () => { closeModal(); send(msg); }] : undefined, go: (pay: string[]) => send({ ...msg, pay }) });
}
// "you may pay <runes> / discard a card... as an additional cost": asked once the targets are chosen
export function askExtra(iid: string, d: any, extra: any, then: (x: any) => void) {
  const a = d && extra.extra === undefined ? d.altc : null, by = a && payers(iid, d);
  if (a && a.must && by) return by.length ? pickPay({ title: ALT_TITLE(a) + ' (coût)', list: by, go: (pay: string[]) => then({ ...extra, pay }) }) : then(extra);
  if (a && (by || ['xp', 'pet'].includes(a.kind))) {
    if (by && !by.length) return then({ ...extra, extra: false });
    const gain = (/(?:if you do|if you paid the additional cost),\s*([^.]*\.)|(Reduce my cost by [^.]*\.)|(This costs [^.]* if you choose [^.]*\.)/i.exec(noReminder(d.text)) || []).slice(1).find(Boolean) || '';
    const go = (yes: boolean) => { closeModal(); if (!yes || !by) return then({ ...extra, extra: yes }); pickPay({ title: ALT_TITLE(a), list: by, many: a.many, go: (pay: string[]) => then({ ...extra, extra: true, pay }) }); };
    return openModal(() => <div className="pg">
      <div className="pg-step">{d.name}</div><h2>{`Coût additionnel : ${ALT_TITLE(a).toLowerCase()} ?`}</h2>
      {gain ? <p>{'Si oui : ' + rbText(gain)}</p> : null}
      <div className="pg-cards"><CardView c={d} /></div>
      <div className="pg-actions"><button className="btn big" onClick={() => go(false)}>Non</button><button className="btn gold big" onClick={() => go(true)}>Oui</button></div>
    </div>);
  }
  const alt = d && extra.extra === undefined && ALT_RE.exec(noReminder(d.text));
  if (alt) {
    const what = (alt[1] || alt[2]).toLowerCase(), gain = (/if you do,\s*([^.]*\.)|(Reduce my cost by [^.]*\.)/i.exec(noReminder(d.text)) || []).slice(1).find(Boolean) || '';
    const go = (yes: boolean) => { closeModal(); then({ ...extra, extra: yes }); };
    return openModal(() => <div className="pg">
      <div className="pg-step">{d.name}</div><h2>{`Coût additionnel : ${(ALT_FR[what] || what).toLowerCase()} ?`}</h2>
      {gain ? <p>{'Si oui : ' + rbText(gain)}</p> : null}
      <div className="pg-cards"><CardView c={d} /></div>
      <div className="pg-actions"><button className="btn big" onClick={() => go(false)}>Non</button><button className="btn gold big" onClick={() => go(true)}>{`Oui, ${(ALT_FR[what] || what).toLowerCase()}`}</button></div>
    </div>);
  }
  const m = d && EXTRA_RE.exec(noReminder(d.text));
  const tT = m && S.v.typesT && S.v.typesT[S.me], spellT = !!tT && tT.turn === S.v.turn && tT.list.includes('Spell');
  if (!m || extra.extra !== undefined || (d.name === 'Crescent Guardian' && !spellT)) return then(extra);
  const gain = (/(?:if you paid the additional cost|if you do),\s*([^.]*\.)/i.exec(noReminder(d.text)) || [])[1] || '';
  const go = (yes: boolean) => { closeModal(); then({ ...extra, extra: yes }); };
  openModal(() => <div className="pg">
    <div className="pg-step">{d.name}</div><h2>{`Payer ${rbText(m[1])} en plus ?`}</h2>
    {gain ? <p>{'Si payé : ' + rbText(gain)}</p> : null}
    <div className="pg-cards"><CardView c={d} /></div>
    <div className="pg-actions"><button className="btn big" onClick={() => go(false)}>Non</button><button className="btn gold big" onClick={() => go(true)}>Oui, payer</button></div>
  </div>);
}

/* ---------- viewer (trash, banish, decks): follows the state while open ---------- */
export const ZNAME: Record<string, string> = { main: 'Deck', runeDeck: 'Deck de runes', trash: 'Défausse', banish: 'Bannis', hand: 'Main' };
function Viewer({ p, z }: { p: string; z: string }) {
  if (!S.v) return null;
  const list = S.v.players[p].zones[z];
  return <div className="box">
    <h3>{`${ZNAME[z]} · ${pname(p)} (${list.length})`}</h3>
    <div style={{ color: 'var(--mut)', fontSize: 13, marginBottom: 10 }}>{z === 'main' || z === 'runeDeck' ? 'Ordre : du dessus vers le dessous. Glissez une carte vers le plateau ou clic droit pour la déplacer.' : 'Glissez une carte vers le plateau ou clic droit pour la déplacer.'}</div>
    {list.length ? <div className="zone-grid">{list.map((c: any) => { const d = cardOf(c); return <CardView key={c.iid} c={d} back={!d} data-iid={c.iid} data-viewer="1" onMouseEnter={() => { S.hover = c.iid; showPreview(d, c); }} />; })}</div>
      : <div className="empty-hint" style={{ margin: 30 }}>Vide</div>}
    <div className="row">
      {z === 'main' || z === 'runeDeck' ? <button className="btn" onClick={() => { send({ type: 'shuffle', zone: z, p }); closeModal(); }}>Mélanger et fermer</button> : null}
      <button className="btn gold" onClick={closeModal}>Fermer</button>
    </div>
  </div>;
}
export function openViewer(p: string, z: string) { S.viewer = { p, z }; openModal(() => <Viewer p={p} z={z} />, true); }
export function pileClick(p: string, z: string) {
  const mine = p === S.me;
  if (z === 'main' || z === 'runeDeck') {
    if (!mine) return;
    if (!S.v.stage || S.v.stage === 'main') send(z === 'main' ? { type: 'draw', n: 1, p } : { type: 'channel', n: 1, p });
  } else openViewer(p, z);
}

/* ---------- context menus ---------- */
const enemyUnits = (p: string) => [...S.v.players[other(p)].zones.base, ...S.v.bfs.flatMap((b: any) => b.units[other(p)])].filter((u: any) => (cardOf(u) || {} as any).type === 'Unit');
const mightOf = (u: any) => { const d: any = cardOf(u) || {}; return (d.might || 0) + (u.buff || 0) + (u.tb || 0) + eqOn(u).reduce((t: number, g: any) => t + ((cardOf(g) || {} as any).might || 0), 0); };
export function cardMenu(e: { clientX: number; clientY: number }, iid: string) {
  const L = locate(iid); if (!L) return;
  const c = L.c, d = cardOf(c), o = c.owner || L.p, v = S.v, me = S.me;
  if (L.bfCard != null) {
    const i = L.bfCard;
    return menu(e, d ? d.name : 'Champ de bataille', [
      ['Je contrôle', () => send({ type: 'control', bf: i, p: me })],
      ['L’adversaire contrôle', () => send({ type: 'control', bf: i, p: other(me) })],
      ['Conquérir (+1 point)', () => { send({ type: 'conquer', bf: i }); flashBf(i); }],
      d && d.name === 'Black Market' ? ['Black Market : payer 2 ◆, piocher 1 (une fois par tour)', () => send({ type: 'bfAbility', bf: i })] : null,
      d && d.name === 'Forge of the Fluft' ? ['Forge of the Fluft : épuiser votre légende, attacher un équipement', () => send({ type: 'bfAbility', bf: i })] : null,
    ]);
  }
  const isRune = d && d.type === 'Rune';
  const bfName = (i: number) => { const b = v.bfs[i].card; const bd = b && cardOf(b); return bd ? bd.name : 'Champ ' + (i + 1); };
  const inHand = L.zone === 'hand' || L.zone === 'champion', onBoard = !inHand && L.zone !== 'hidden' && L.zone !== 'trash' && L.zone !== 'banish';
  const txt = (d && d.text) || '', mine = (L.p || L.side || o) === me;
  const myUnits = [...v.players[me].zones.base, ...v.bfs.flatMap((b: any) => b.units[me])].filter((u: any) => (cardOf(u) || {} as any).type === 'Unit');
  const myBfs = v.bfs.map((_: any, i: number) => i).filter((i: number) => v.bfs[i].ctrl === me || (v.bfs[i].units[me].length && !v.bfs[i].units[other(me)].length));
  const items: MenuItem[] = [
    L.zone === 'hidden' && mine ? ['✦ Jouer la carte cachée (gratuit)', () => playCard(iid)] : null,
    inHand && HIDDEN_RE.test(txt) ? { sub: 'Cacher (payez 1 puissance)', items: myBfs.length ? myBfs.map((i: number) => [bfName(i), () => send({ type: 'hide', iid, bf: i })]) : [['Ayez d’abord une unité sur un champ de bataille', () => {}]] } : null,
    inHand && EXTRA_RE.test(noReminder(txt)) ? (v.auto && v.auto[me]
      ? ['✦ Jouer sans le coût additionnel', () => send({ type: 'play', iid, extra: false })]
      : ['✦ Jouer avec le coût additionnel (payé à la main)', () => send({ type: 'play', iid, extra: true })]) : null,
    // The Academy (held this turn): the next spell has [Repeat] equal to its cost
    inHand && mine && d && d.type === 'Spell' && !/\[Repeat\]/.test(txt) && v.academy && v.academy.p === me && v.academy.turn === v.turn ? ['✦ Lancer avec Repeat (The Academy : payez son coût en plus)', () => playCard(iid, { repeat: true })] : null,
    // Gardens of Becoming: a unit there may exhaust to gain 1 XP
    onBoard && mine && d && d.type === 'Unit' && L.zone === 'bf' && bfName(L.bf) === 'Gardens of Becoming' && !c.ex ? ['Gardens of Becoming : s’épuiser, +1 XP', () => send({ type: 'bfAbility', bf: L.bf, iid })] : null,
    ...(inHand && /\[Repeat\]/.test(txt) ? repeatLabels(txt).map((lb, k, all): MenuItem => [`✦ Jouer avec Repeat${all.length > 1 ? ` ×${k + 1}` : ''} (payez ${lb} en plus)`, () => playCard(iid, { repeat: all.length > 1 ? k + 1 : true })]) : []),
    L.zone === 'banish' && mine && c.anvil ? ['✦ Jouer cette carte bannie (jusqu’à votre fin de tour)', () => { closeModal(); playCard(iid); }] : null,
    L.zone === 'trash' && mine && c.dfb ? ['✦ Rejouer depuis la défausse (1 puissance)', () => { closeModal(); send({ type: 'play', iid }); }] : null,
    L.zone === 'trash' && mine && d && d.name === 'Undying Legion' ? ['✦ Jouer depuis la défausse ([Legion] : 3 énergie + 1 Fury)', () => { closeModal(); send({ type: 'play', iid, flow: true }); }] : null,
    L.zone === 'trash' && mine && /\[Flow\]/.test(txt) ? [`✦ Jouer depuis la défausse (Flow : ${costLabel(txt, 'Flow')})`, () => { closeModal(); send({ type: 'play', iid, flow: true }); }] : null,
    onBoard && mine && d && d.type === 'Gear' && /\[Equip\]/.test(txt) ? (c.att ? ['Détacher l’équipement', () => send({ type: 'unequip', iid })]
      : { sub: `Équiper (${costLabel(txt, 'Equip')})`, items: myUnits.length ? myUnits.map((u: any): MenuItem => [(cardOf(u) || {} as any).name || 'unité', () => kwAct({ type: 'equip', iid, unit: u.iid }, d, 'Equip')]) : [['Aucune unité', () => {}]] }) : null,
    ...(onBoard && mine && d && d.ab ? d.ab.map((ab, k): MenuItem => [`⚡ ${rbText(ab.text)}${ab.e || ab.p || ab.kill || ab.xp || ab.disemp ? ` (${[ab.e ? ab.e + ' ⚡' : '', ab.p ? ab.p + ' ◆' : '', ab.xp ? ab.xp + ' XP' : '', ab.kill ? 'détruire cette carte' : '', ab.disemp ? 'retirer Empowered' : ''].filter(Boolean).join(' + ')})` : ''}${c.ex ? ' — épuisé' : ''}`, () => activate(iid, k)]) : []),
    onBoard && mine && /\[Empower\]/.test(txt) ? [c.emp ? 'Retirer le renfort (Empowered)' : `Renforcer (Empower ${costLabel(txt, 'Empower')})`, () => (c.emp ? send({ type: 'empower', iid }) : kwAct({ type: 'empower', iid }, d, 'Empower'))] : null,
    onBoard && mine && c.dom === v.turn ? [`⚡ Dominus : payer 2 ◆ pour le redresser${c.ex ? '' : ' — déjà prêt'}`, () => send({ type: 'dominus', iid })] : null,
    onBoard && mine && d && d.name === 'Gold' && d.supertype === 'Token' ? ['Utiliser le Gold (+1 puissance au choix)', () => send({ type: 'gold', iid })] : null,
    inHand && mine && d && ['Unit', 'Spell', 'Gear'].includes(d.type) ? [d.type === 'Spell' ? '✦ Lancer (sur la pile)' : '✦ Jouer', () => playCard(iid), 'P'] : null,
    ...(inHand && mine && d && d.type === 'Unit' ? v.bfs.map((_: any, i: number) => i).filter((i: number) => {
      const b = v.bfs[i];
      return b.ctrl === me || (/\[Ambush\]|can be played to a battlefield/i.test(txt) && b.units[me].length) || (/where there are enemy units/i.test(txt) && b.units[other(me)].length);
    }).map((i: number): MenuItem => [`✦ Jouer sur ${bfName(i)}`, () => askExtra(iid, d, {}, x => send({ type: 'play', iid, to: { bf: i }, ...x }))]) : []),
    ...(inHand && mine && d && /^\s*\[Deploy\]/.test(txt) ? v.bfs.map((_: any, i: number): MenuItem => [`✦ Déployer sur ${bfName(i)}`, () => send({ type: 'play', iid, to: { bf: i } })]) : []),
    L.zone === 'chain' ? ['Contrer (vers la défausse)', () => mv(iid, { p: o, zone: 'trash', pos: 'top' })] : null,
    onBoard ? [c.ex ? 'Redresser' : 'Épuiser', () => send({ type: 'exhaust', iid }), 'Espace'] : null,
    L.zone === 'runes' ? ['Recycler la rune', () => send({ type: 'recycle', iid })] : null,
    onBoard && mine && d && d.type === 'Unit' ? { sub: 'Duel avec… (dégâts = force)', items: enemyUnits(o).map((u: any): MenuItem => [`${(cardOf(u) || {} as any).name || 'unité'} (${mightOf(u)})`, () => send({ type: 'duel', iid, target: u.iid })]).concat(enemyUnits(o).length ? [] : [['Aucune unité ennemie', () => {}]]) } : null,
    onBoard && !isRune ? { sub: 'Marqueurs', items: [
      ['Dégât +1', () => send({ type: 'counter', iid, key: 'dmg', delta: 1 }), '+'],
      ['Dégât −1', () => send({ type: 'counter', iid, key: 'dmg', delta: -1 }), '−'],
      ['Buff (+1 si aucun buff)', () => send({ type: 'buff', iid })],
      ['Force +1', () => send({ type: 'counter', iid, key: 'buff', delta: 1 }), ']'],
      ['Force −1', () => send({ type: 'counter', iid, key: 'buff', delta: -1 }), '['],
      ['Force +1 ce tour', () => send({ type: 'tbuff', iid, n: 1 })],
      [c.st ? 'Retirer l’étourdissement' : 'Étourdir', () => send({ type: 'stun', iid })]] } : null,
    L.zone === 'legend' ? null : { sub: 'Déplacer vers', items: [ // the legend never moves; runes only between pool and rune deck
      L.zone !== 'hand' && !isRune ? ['Main', () => mv(iid, { p: o, zone: 'hand' }), 'H'] : null,
      L.zone !== 'base' && !isRune ? ['Base', () => mv(iid, { p: o, zone: 'base' }), 'B'] : null,
      ...(isRune ? [] : v.bfs.map((_: any, i: number): MenuItem => (L.bf === i ? null : [bfName(i), () => mv(iid, { bf: i, side: o }), String(i + 1)]))),
      isRune && L.zone !== 'runes' ? ['Réserve de runes', () => mv(iid, { p: o, zone: 'runes' })] : null,
      '-',
      isRune ? null : ['Défausse', () => mv(iid, { p: o, zone: 'trash', pos: 'top' }), 'Suppr'],
      isRune ? null : ['Bannir', () => mv(iid, { p: o, zone: 'banish', pos: 'top' })],
      isRune ? ['Dessous du deck de runes', () => mv(iid, { p: o, zone: 'runeDeck', pos: 'bottom' })] : ['Dessus du deck', () => mv(iid, { p: o, zone: 'main', pos: 'top' })],
      !isRune ? ['Dessous du deck', () => mv(iid, { p: o, zone: 'main', pos: 'bottom' })] : null] },
    '-',
    ['Retourner face cachée / visible', () => send({ type: 'flip', iid }), 'F'],
    L.zone === 'hand' ? [c.rev ? 'Cacher' : 'Révéler à l’adversaire', () => send({ type: 'reveal', iid })] : null,
  ];
  menu(e, d ? d.name : 'Carte cachée', items);
}
// Tokens: the board's "Créer un jeton" menu (HUD button, or right-click on your base / your side of a battlefield)
const TOKENS: [string, string, boolean?][] = [['Recruit', '1 ⚔'], ['Mech', '3 ⚔'], ['Sand Soldier', '2 ⚔'], ['Bird', '1 ⚔ · Deflect'], ['Sprite', '3 ⚔ · prêt, Temporary', true], ['Tentacle', '1 ⚔'], ['Shadow Clone', '0 ⚔'], ['Gold', 'équipement'], ['Bomb', 'équipement']];
export function tokenMenu(e: { clientX: number; clientY: number }, bf?: number) {
  const where = bf != null ? (() => { const b = S.v.bfs[bf].card, d = b && cardOf(b); return d ? d.name : 'champ de bataille'; })() : 'votre base';
  const to = bf != null ? { bf } : undefined;
  menu(e, `Créer un jeton · ${where}`, TOKENS.map(([nm, info, ready]) => ({ row: nm, info, btns: [1, 2, 3, 4].map((n): [number, () => void] => [n, () => send({ type: 'token', name: nm, n, ready: !!ready, to })]) })));
}
export function pileMenu(p: string, z: string, e: { clientX: number; clientY: number }) {
  const mine = p === S.me;
  if (!mine && (z === 'main' || z === 'runeDeck')) return;
  const items: MenuItem[] = [[z === 'main' || z === 'runeDeck' ? 'Chercher dans le deck' : 'Voir les cartes', () => openViewer(p, z)]];
  const ask = (q: string, d: string, fn: (n: number) => void) => () => { const n = parseInt(prompt(T(q), d) || ''); if (n > 0) fn(n); };
  if (mine && z === 'main') items.unshift(['Piocher 1', () => send({ type: 'draw', n: 1, p }), 'D'], ['Piocher 2', () => send({ type: 'draw', n: 2, p })], ['Piocher…', ask('Combien de cartes ?', '1', n => send({ type: 'draw', n, p }))],
    ['Regarder 1', () => send({ type: 'look', n: 1 })], ['Regarder 2', () => send({ type: 'look', n: 2 })], ['Regarder…', ask('Combien de cartes regarder ?', '2', n => send({ type: 'look', n }))],
    ['Révéler 1', () => send({ type: 'revealTop', n: 1 })], ['Révéler 2', () => send({ type: 'revealTop', n: 2 })], ['Révéler…', ask('Combien de cartes révéler ?', '3', n => send({ type: 'revealTop', n }))], ['Mélanger', () => send({ type: 'shuffle', zone: 'main', p })], '-');
  if (mine && z === 'runeDeck') items.unshift(['Canaliser 1', () => send({ type: 'channel', n: 1, p }), 'C'], ['Canaliser 2', () => send({ type: 'channel', n: 2, p })], ['Mélanger', () => send({ type: 'shuffle', zone: 'runeDeck', p })], '-');
  menu(e, ZNAME[z] + ' · ' + pname(p), items);
}
