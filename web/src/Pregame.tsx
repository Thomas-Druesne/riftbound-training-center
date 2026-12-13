// Pre-game overlay (battlefield pick -> parity + die -> mulligan) and every choice a card asks for (prompts).
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { S, T, other, cardOf, pname, toast } from './lib';
import { CardView, showPreview } from './ui';
import { send, locate, dice } from './sync';
import { sfx } from './sfx';
import { undo } from './actions';

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const FACE_ROT: Record<number, string> = { 1: 'rotateX(0deg) rotateY(0deg)', 6: 'rotateX(0deg) rotateY(180deg)', 3: 'rotateX(0deg) rotateY(-90deg)', 4: 'rotateX(0deg) rotateY(90deg)', 5: 'rotateX(-90deg) rotateY(0deg)', 2: 'rotateX(90deg) rotateY(0deg)' };
function Die({ idle, cubeRef }: { idle?: boolean; cubeRef?: React.Ref<HTMLDivElement> }) {
  return <div className="die-wrap"><div className={'die' + (idle ? ' idle' : '')} ref={cubeRef}>
    {['cx', 'cy', 'cz'].map(k => <div key={k} className={'core ' + k} />)}
    {[1, 2, 3, 4, 5, 6].map(n => <div key={n} className={'face f' + n}>{PIPS[n].map(k => <i key={k} style={{ gridArea: `${Math.floor(k / 3) + 1}/${k % 3 + 1}` }} />)}</div>)}
  </div></div>;
}
function DiceRoll() {
  const d = dice.v.dice, cube = useRef<HTMLDivElement>(null), [done, setDone] = useState(false);
  useLayoutEffect(() => {
    const spins = `rotateX(${720 + 360 * Math.floor(Math.random() * 2)}deg) rotateY(${1080}deg)`, final = FACE_ROT[d.roll];
    cube.current!.animate([
      { transform: 'translateY(-50px) rotateX(0deg) rotateY(0deg) scale(.6)' },
      { transform: `translateY(10px) ${spins} scale(1.1)`, offset: 0.55 },
      { transform: `translateY(-14px) ${final} scale(1)`, offset: 0.8 },
      { transform: `translateY(0) ${final} scale(1)` },
    ], { duration: 1700, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    sfx.click();
    const t = setTimeout(() => { setDone(true); sfx.turn(); }, 1750);
    return () => clearTimeout(t);
  }, []);
  return <div className="pg"><div className="pg-step">Étape 2 sur 3</div><h2>{`${pname(d.caller)} lance le dé`}</h2><Die cubeRef={cube} />
    <div className="pg-res" style={{ visibility: done ? 'visible' : 'hidden' }}>{`${d.roll} · ${d.roll % 2 ? 'impair' : 'pair'}`}<small>{d.winner === S.me ? 'Vous commencez !' : `${pname(d.winner)} commence !`}</small></div></div>;
}
const Wait = ({ t }: { t: string }) => <div className="pg-wait"><div className="spinner" />{t}</div>;

function Mulligan() {
  const v = S.v, me = S.me, op = other(me), pl = v.players[me], done = pl.mullDone, hand = pl.zones.hand;
  const [mull, setMull] = useState<string[]>([]);
  const sel = mull.filter(id => hand.some((c: any) => c.iid === id)), n = sel.length;
  if (pl.mullNew) return <><div className="pg-step">Étape 3 sur 3</div><h2>Votre main</h2>
    <p>{`Les cartes repiochées sont en surbrillance. ${pname(v.first)} commence.`}</p>
    <div className="pg-cards">{hand.map((c: any) => { const d = cardOf(c), k = pl.mullNew.indexOf(c.iid);
      return <CardView key={c.iid} c={d} cls={k >= 0 ? 'fresh' : ''} style={k >= 0 ? { ['--d' as any]: (0.15 + k * 0.22) + 's' } : undefined} onMouseEnter={() => showPreview(d, c)} />; })}</div>
    <div className="pg-actions"><button className="btn gold big" onClick={() => send({ type: 'mullConfirm' })}>Commencer la partie</button></div></>;
  return <><div className="pg-step">Étape 3 sur 3</div><h2>Mulligan</h2>
    <p>{done ? `${pname(op)} choisit sa main…` : `${pname(v.first)} commence. Cliquez jusqu’à 2 cartes à renvoyer sous votre deck : vous en repiochez autant.`}</p>
    <div className="pg-cards">{hand.map((c: any) => { const d = cardOf(c);
      return <CardView key={c.iid} c={d} cls={sel.includes(c.iid) ? 'toss' : ''} onMouseEnter={() => showPreview(d, c)} onClick={done ? undefined : () => {
        if (sel.includes(c.iid)) setMull(sel.filter(x => x !== c.iid)); else if (sel.length < 2) setMull([...sel, c.iid]); else toast('2 cartes maximum');
      }} />; })}</div>
    {done ? <Wait t="En attente de l’adversaire…" />
      : <div className="pg-actions"><button className="btn gold big" onClick={() => { send({ type: 'mulligan', iids: sel }); setMull([]); }}>{n ? `Renvoyer ${n} carte${n > 1 ? 's' : ''}` : 'Garder ma main'}</button></div>}</>;
}
function BfPick() {
  const v = S.v, me = S.me, op = other(me), mine = v.bfPick[me];
  const [sel, setSel] = useState<string | null>(null); // a click selects, the button confirms: time to think it over
  return <><div className="pg-step">Étape 1 sur 3</div><h2>Choisissez votre champ de bataille</h2>
    <p>{mine ? `Votre choix est fait. ${pname(op)} choisit le sien…` : 'Parmi les champs de bataille de votre deck, choisissez celui qui sera en jeu, puis validez.'}</p>
    <div className="pg-cards">{[...v.bfOpts[me], ...((v.bfUsed || {})[me] || [])].map((cid: string) => {
      const c = S.byId[cid];
      if (!v.bfOpts[me].includes(cid)) return <CardView key={cid} c={c} cls="nopick" title={T('Déjà joué dans ce match')} onMouseEnter={() => showPreview(c)}><div className="used-tag">{T('Déjà joué dans ce match')}</div></CardView>;
      return <CardView key={cid} c={c} cls={(mine || sel) === cid ? 'picked' : ''} onMouseEnter={() => showPreview(c)} onClick={mine ? undefined : () => { setSel(cid); sfx.click(); }} />;
    })}</div>
    {mine ? <Wait t="En attente de l’adversaire…" />
      : <div className="pg-actions"><button className="btn gold big" disabled={!sel} onClick={() => sel && send({ type: 'chooseBf', cid: sel })}>{T('Valider ce champ de bataille')}</button></div>}</>;
}
function Stage() {
  const v = S.v, me = S.me, op = other(me);
  if (v.stage === 'bf') return <BfPick />;
  if (v.stage === 'dice') {
    const d = v.dice, caller = d.caller === me, otherCall = d.call && (d.call === 'pair' ? 'impair' : 'pair');
    const sub = d.chooser // BO3, games 2 and 3: no die, the loser of the previous game chooses
      ? (d.chooser === me ? <><p>Vous avez perdu la manche précédente : choisissez qui commence. Le second joueur canalise 3 runes à son premier tour au lieu de 2.</p>
        <div className="parity"><button className="btn gold" onClick={() => send({ type: 'chooseFirst', first: true })}>Je commence</button><button className="btn" onClick={() => send({ type: 'chooseFirst', first: false })}>{`${pname(op)} commence`}</button></div></>
        : <><p>{`${pname(d.chooser)} a perdu la manche précédente et choisit qui commence…`}</p><Wait t="En attente" /></>)
      : !d.call
        ? (caller ? <><p>Choisissez pair ou impair : le dé est lancé aussitôt. Si le résultat correspond, vous commencez.</p>
          <div className="parity"><button className="btn gold" onClick={() => send({ type: 'callParity', parity: 'pair' })}>Pair</button><button className="btn gold" onClick={() => send({ type: 'callParity', parity: 'impair' })}>Impair</button></div></>
          : <><p>{`${pname(d.caller)} choisit pair ou impair…`}</p><Wait t="En attente" /></>)
        : (caller ? <><p>{`Vous avez « ${d.call} », ${pname(op)} a « ${otherCall} ». Lancez le dé !`}</p><button className="btn gold big" onClick={() => send({ type: 'rollDice' })}>Lancer le dé</button></>
          : <><p>{`${pname(d.caller)} a choisi « ${d.call} », vous avez « ${otherCall} ».`}</p><Wait t={`${pname(d.caller)} lance le dé…`} /></>);
    return <><div className="pg-step">Étape 2 sur 3</div><h2>Qui commence ?</h2>{d.chooser ? null : <Die idle />}{sub}</>;
  }
  return <Mulligan />;
}

/* ---------- prompts: a card asks this player to choose ---------- */
function ModePrompt({ q }: { q: any }) { // "Choose one / two"
  const [sel, setSel] = useState<number[]>([]);
  const d = Object.values(S.byId).find(x => x.name === q.card);
  return <div className="pg"><div className="pg-step">{q.card}</div><h2>{T(q.n > 1 ? 'Choisissez deux effets' : 'Choisissez un effet')}</h2>
    {d ? <div className="pg-cards"><CardView c={d} /></div> : null}
    <div className="modes">{q.opts.map((o: any) => <button key={o.i} className={'btn mode-opt' + (sel.includes(o.i) ? ' on' : '')} onClick={() =>
      setSel(s => (s.includes(o.i) ? s.filter(x => x !== o.i) : [...(s.length >= q.n ? s.slice(1) : s), o.i]))}>{T(o.label)}</button>)}</div>
    <div className="pg-actions"><button className="btn gold big" disabled={sel.length !== q.n} onClick={() => send({ type: 'resolve', modes: sel })}>{T('Valider')}</button></div></div>;
}
function ConfirmPrompt({ q }: { q: any }) { // a battlefield's "you may": yes / no
  const bfc = S.v.bfs.map((b: any) => b.card).find((c: any) => c && cardOf(c) && cardOf(c)!.name === q.card), d = bfc && cardOf(bfc);
  return <div className="pg"><div className="pg-step">{q.card}</div><h2>{T(q.text)}</h2>
    {d ? <div className="pg-cards"><CardView c={d} /></div> : null}
    <div className="pg-actions"><button className="btn big" onClick={() => send({ type: 'resolve', yes: false })}>{T('Non')}</button><button className="btn gold big" onClick={() => send({ type: 'resolve', yes: true })}>{T('Oui')}</button></div></div>;
}
// combat damage: click the enemy units in the order they die; Tank first, Backline last (game.js dmgChoice)
function AssignPrompt({ q }: { q: any }) {
  const [order, setOrder] = useState<string[]>([]);
  const grp = (id: string) => (q.tank.includes(id) ? 0 : q.backline.includes(id) ? 2 : 1);
  const bfc = S.v.bfs[q.bf] && S.v.bfs[q.bf].card, bfName = ((bfc && cardOf(bfc)) || {} as any).name || T('Champ de bataille');
  // same fill as rules.js assign: each unit lethal before the next
  const at = (id: string) => { const i = order.indexOf(id); return i < 0 ? 1e3 : i; }, got: Record<string, number> = {};
  let n = q.n;
  for (const id of q.opts.slice().sort((a: string, b: string) => grp(a) - grp(b) || at(a) - at(b) || q.need[a] - q.need[b])) { const k = Math.min(n, q.need[id]); got[id] = k; n -= k; }
  return <div className="pg"><div className="pg-step">{`${T('Combat')} · ${bfName}`}</div>
    <h2>{`${T('Répartissez')} ${q.n} ${T('dégâts de combat')}`}</h2>
    <p>{T('Cliquez sur les unités ennemies dans l’ordre où vous voulez les détruire. Chacune reçoit ses dégâts mortels avant la suivante ; les unités [Tank] d’abord, [Backline] en dernier.')}</p>
    <div className="pg-cards pred assign">{q.opts.map((id: string) => {
      const L = locate(id), c = L && L.c, d = c && cardOf(c); if (!d) return null;
      const dies = q.need[id] > 0 && got[id] >= q.need[id], k = order.indexOf(id);
      return <div key={id} className={'pred-slot' + (dies ? ' down' : '')}>
        <div className="pred-pos">{`${k >= 0 ? `${k + 1} · ` : ''}${dies ? T('Détruite') : got[id] ? `${got[id]}/${q.need[id]} ${T('dégât(s)')}` : `${T('Épargnée')} · ${T('Mortel')} ${q.need[id]}`}${grp(id) === 0 ? ' · Tank' : grp(id) === 2 ? ' · Backline' : ''}`}</div>
        <CardView c={d} cls={dies ? 'toss' : ''} onMouseEnter={() => showPreview(d, c)} onClick={() => setOrder(o => (k >= 0 ? o.filter(x => x !== id) : [...o, id]))} />
      </div>;
    })}</div>
    <div className="pg-actions"><button className="btn big" onClick={() => send({ type: 'resolve', iids: [] })}>{T('Auto (le plus de destructions)')}</button>
      <button className="btn gold big" onClick={() => send({ type: 'resolve', iids: order.slice() })}>{T('Valider')}</button></div></div>;
}
// the top of my deck: each card stays on top (left = the top card, arrows reorder) or goes under the deck
function PredictPrompt({ q }: { q: any }) {
  const me = S.me, cards = q.cards.map((id: string) => S.v.players[me].zones.main.find((c: any) => c.iid === id)).filter(Boolean);
  const [order, setOrder] = useState<string[]>(() => cards.map((c: any) => c.iid)), [bottom, setBottom] = useState<string[]>([]);
  const top = order.filter(id => !bottom.includes(id));
  return <div className="pg"><div className="pg-step">{`${q.by === me ? 'Votre carte' : pname(q.by)} · ${q.card}`}</div>
    <h2>{T('Prédiction')}</h2>
    <p>{T('Pour chaque carte : la laisser sur le deck ou la mettre dessous. Les flèches changent l’ordre (à gauche = la carte du dessus).')}</p>
    <div className="pg-cards pred">{order.map((id, k) => {
      const c = cards.find((x: any) => x.iid === id), d = cardOf(c), down = bottom.includes(id);
      const mv = (dir: number) => { const j = k + dir; if (j < 0 || j >= order.length) return; const o = order.slice(); [o[k], o[j]] = [o[j], o[k]]; setOrder(o); };
      return <div key={id} className={'pred-slot' + (down ? ' down' : '')}>
        <div className="pred-pos">{down ? T('Sous le deck') : `${T('Dessus')} · ${top.indexOf(id) + 1}`}</div>
        <CardView c={d} cls={down ? 'toss' : ''} onMouseEnter={() => showPreview(d, c)} />
        <div className="pred-btns">
          <button className="btn sm" disabled={k === 0} title={T('Vers la gauche')} onClick={() => mv(-1)}>◀</button>
          <button className={'btn sm' + (down ? '' : ' gold')} onClick={() => setBottom(b => b.filter(x => x !== id))}>{T('Dessus')}</button>
          <button className={'btn sm' + (down ? ' gold' : '')} onClick={() => setBottom(b => (b.includes(id) ? b : [...b, id]))}>{T('Dessous')}</button>
          <button className="btn sm" disabled={k === order.length - 1} title={T('Vers la droite')} onClick={() => mv(1)}>▶</button>
        </div></div>;
    })}</div>
    <div className="pg-actions"><button className="btn gold big" onClick={() => send({ type: 'resolve', iids: order.filter(id => bottom.includes(id)), order })}>
      {bottom.length ? `${T('Valider')} (${bottom.length} ${T('dessous')})` : T('Tout laisser dessus')}</button></div></div>;
}
// discard (hand), sacrifice / buff (own units), target (listed by the engine), bf (battlefields), pick (cards to take)
function PickPrompt({ q }: { q: any }) {
  const v = S.v, me = S.me, fx = q.fx || {};
  const [pick, setPick] = useState<string[]>([]);
  const myUnits = [...v.players[me].zones.base, ...v.bfs.flatMap((b: any) => b.units[me])].filter((c: any) => (cardOf(c) || {} as any).type === 'Unit');
  const bfOpts: number[] = q.kind === 'bf' ? q.opts.filter((i: any) => i !== 'base' && v.bfs[i] && v.bfs[i].card) : []; // 'base': a move to the unit's base (Charm)
  const pool: any[] = q.kind === 'discard' ? v.players[me].zones.hand
    : q.kind === 'target' ? q.opts.map((id: string) => locate(id)).filter(Boolean).map((L: any) => L.c)
    : q.kind === 'bf' ? bfOpts.map(i => v.bfs[i].card)
    : q.kind === 'predict' ? q.cards.map((id: string) => v.players[me].zones.main.find((c: any) => c.iid === id)).filter(Boolean)
    : q.kind === 'pick' ? (q.top || q.cards).map((id: string) => locate(id)).filter(Boolean).map((L: any) => L.c)
    : myUnits.filter(c => c.iid !== q.exclude);
  const multi = q.kind === 'predict', max = multi ? pool.length : q.n;
  const mark = q.kind === 'discard' || q.kind === 'sacrifice' ? 'toss' : 'chosen';
  const sel = pick.filter(id => pool.some(c => c.iid === id));
  const who = q.by === me ? 'Votre carte' : pname(q.by);
  const OP: Record<string, string> = { dmg: `Infligez ${fx.n} dégât${fx.n > 1 ? 's' : ''}`, kill: fx.gear ? 'Détruisez un équipement' : 'Détruisez une unité', stun: 'Étourdissez une unité', might: `${fx.n > 0 ? '+' : ''}${fx.n} force ce tour`, ready: 'Redressez une unité', hand: fx.banishMax != null ? `Bannissez une unité (${fx.banishMax} force ou moins) ou renvoyez-la en main` : 'Renvoyez une unité en main', recall: 'Rappelez une unité', attach: 'Attachez l’équipement',
    assault: `Donnez [Assault ${fx.n === 'might' ? '= force' : fx.n}] ce tour`, shield: `Donnez [Shield ${fx.n}]${fx.tank ? ' et [Tank]' : ''} ce tour`, double: 'Doublez la force d’une unité', mark: 'Choisissez votre unité',
    duel: 'Choisissez l’unité adverse (dégâts = force)', blink: 'Choisissez l’unité à bannir et rejouer', moveTo: 'Choisissez l’unité à déplacer', deck: 'Placez une unité sous le deck', dmgSplash: `Infligez ${fx.n} (et ${fx.splash} aux autres ennemis là-bas)` };
  const title = ({ discard: `Défaussez ${q.n} carte${q.n > 1 ? 's' : ''}`, sacrifice: 'Détruisez une de vos unités', buff: 'Buffez une unité', target: OP[fx.op] || 'Choisissez une cible', bf: fx.kind === 'target' && (q.opts || []).includes('base') ? 'Où déplacer l’unité ?' : fx.kind === 'target' ? 'Choisissez le champ de bataille' : fx.kind === 'bfBuff' ? 'Choisissez un champ de bataille' : `${fx.n} dégâts aux ennemis d’un champ de bataille`, predict: 'Prédiction', pick: 'Choisissez une carte' } as Record<string, string>)[q.kind];
  const help = ({ discard: 'Cliquez sur les cartes de votre main à défausser.', sacrifice: 'Cliquez sur l’unité à détruire.', buff: 'Cliquez sur l’unité alliée qui reçoit le buff (+1 force si elle n’en a pas déjà un).', target: 'Cliquez sur la cible. Les unités ennemies sont marquées en rouge.', bf: (q.opts || []).includes('base') ? 'Cliquez sur un champ de bataille, ou envoyez l’unité dans sa base.' : 'Cliquez sur le champ de bataille visé.', pick: `${q.card} : cliquez sur la carte à prendre ou à jouer (les cartes grisées ne sont pas jouables).`, predict: 'Le dessus de votre deck. Cliquez sur les cartes à recycler sous le deck, les autres restent dessus.' } as Record<string, string>)[q.kind];
  const label = multi ? (sel.length ? `Recycler ${sel.length} carte${sel.length > 1 ? 's' : ''}` : 'Tout garder') : 'Valider';
  // where a board card sits (base or battlefield): tells identical tokens apart
  const where = (iid: string) => {
    const L = locate(iid); if (!L) return '';
    if (L.bf != null) return ((v.bfs[L.bf].card && cardOf(v.bfs[L.bf].card)) || {} as any).name || T('Champ de bataille');
    return L.zone === 'base' ? T('Base') : '';
  };
  return <div className="pg"><div className="pg-step">{`${who} · ${q.card}`}</div><h2>{title}</h2><p>{help}</p>
    <div className="pg-cards">{pool.map((c, idx) => {
      const d = cardOf(c);
      let cls = sel.includes(c.iid) ? mark : '';
      if (q.kind === 'target') { const L = locate(c.iid); cls += L && (L.p || L.side) === me ? ' ally' : ' enemy'; }
      if (q.kind === 'pick' && !q.cards.includes(c.iid)) return <CardView key={c.iid} c={d} cls={cls + ' nopick'} title={T('Non jouable (coût ou type)')} data-iid={c.iid} onMouseEnter={() => showPreview(d, c)} />;
      const w = q.kind === 'bf' ? '' : where(c.iid);
      return <CardView key={c.iid} c={d} cls={cls} data-iid={c.iid} data-bfi={q.kind === 'bf' ? bfOpts[idx] : ''} onMouseEnter={() => showPreview(d, c)}
        onClick={() => setPick(sel.includes(c.iid) ? sel.filter(x => x !== c.iid) : [...(sel.length >= max ? sel.slice(1) : sel), c.iid])}>
        {w ? <span className="where" title={w}>{w}</span> : null}</CardView>;
    })}</div>
    <div className="pg-actions"><button className="btn gold big" disabled={!multi && sel.length !== q.n} onClick={() => {
      if (q.kind === 'bf') return send({ type: 'resolve', bf: bfOpts[pool.findIndex(c => c.iid === sel[0])] });
      send({ type: 'resolve', iids: sel });
    }}>{label}</button>
      {q.kind === 'bf' && q.opts.includes('base') ? <button className="btn big" onClick={() => send({ type: 'resolve', bf: 'base' })}>{T('Vers sa base')}</button> : null}
      {q.opt ? <button className="btn big" onClick={() => send({ type: 'resolve', iids: [] })}>{q.kind === 'pick' ? 'Ne rien prendre' : 'Aucune cible'}</button> : null}</div></div>;
}
const promptKey = (q: any) => [q.kind, q.card, q.text, q.bf, (q.opts || []).map((o: any) => (typeof o === 'object' ? o.i : o)).join(), (q.cards || []).join(), (q.top || []).join()].join('|');
function Prompt({ q }: { q: any }) {
  if (q.kind === 'mode') return <ModePrompt q={q} />;
  if (q.kind === 'confirm') return <ConfirmPrompt q={q} />;
  if (q.kind === 'assign') return <AssignPrompt q={q} />;
  if (q.kind === 'predict') return <PredictPrompt q={q} />;
  return <PickPrompt q={q} />;
}

export function Pregame() {
  const v = S.v, [peek, setPeek] = useState<string | null>(null);
  let body: ReactNode = null, key = '';
  if (Date.now() < dice.until && dice.v) { body = <DiceRoll />; key = 'dice-roll'; }
  else if (v.stage === 'main' && v.pending && v.pending.to === S.me) {
    key = 'prompt|' + promptKey(v.pending);
    // "Voir le plateau": hide the choice screen to look at the board, then come back to it (a new choice always shows itself first)
    const peeking = peek === key;
    return <div className={'pregame show' + (peeking ? ' peek' : '')} id="pregame">
      <Prompt key={key} q={v.pending} />
      <div className="pg-top">
        {v.canUndo ? <button className="btn undo-btn" title={T('Annuler ma dernière action (Ctrl+Z). Ce que l’adversaire a joué depuis est annulé aussi.')} onClick={() => { setPeek(null); undo(); }}>↶ {T('Annuler')}</button> : null}
        <button className="btn peek-btn" onClick={() => setPeek(peeking ? null : key)}>{peeking ? '↩ ' + T('Revenir au choix') : '👁 ' + T('Voir le plateau')}</button>
      </div>
    </div>;
  } else if (v.stage && v.stage !== 'main') { body = <Stage />; key = 'stage|' + v.stage; }
  if (!body) return <div className="pregame" id="pregame" />;
  return <div className="pregame show" id="pregame">{key === 'dice-roll' ? body : <div className="pg" key={key}>{body}</div>}</div>;
}
