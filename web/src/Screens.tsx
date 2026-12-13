// Title, main menu, deck builder / import, and the Play screen (against the AI or a player with a tag).
import { useEffect, useRef, useState } from 'react';
import { S, T, api, bump, toast, local, show, openModal, closeModal, type Deck } from './lib';
import { SECTIONS, TYPE_FR, DOM_COLORS, norm, count, emptyDeck, sectionFor, parseDeck, exportDeck, deckChecks, deckDomains, loadCards, loadDecks } from './cards';
import { CardView, showPreview } from './ui';
import { connect, send } from './sync';
import { leaveTitle } from './input';
import { sfx } from './sfx';

// the official logo, hot-linked like the card images (unchanged); a drawn title if it cannot load
const LOGO = 'https://cmsassets.rgpub.io/sanity/images/dsfx7636/news/23d41c7809a48a013f3d8a7204b81fb4d8bdb164-10000x4389.png?accountingTag=RB&fm=png';
function Logo({ small }: { small?: boolean }) {
  const [bad, setBad] = useState(false);
  if (bad) return small ? <h2 className="logo small">RIFTBOUND</h2> : <h1 className="logo">RIFTBOUND</h1>;
  return <img className={'logo-img' + (small ? ' small' : '')} alt="RIFTBOUND" src={LOGO + (small ? '&w=900' : '&w=1400')} onError={() => setBad(true)} />;
}
const scr = (name: string) => 'screen' + (S.screen === name ? ' active' : '');

export function Title() {
  return <section id="scr-title" className={scr('title')} onClick={leaveTitle}>
    <div className="title-wrap">
      <div className="sigil"><i /><i /><i /></div>
      <Logo />
      <div className="logo-sub">Training Center</div>
      <div className="press">Appuyez sur une touche</div>
    </div>
    <div className="disclaimer">Projet d'entraînement non officiel, local. Riftbound et les visuels appartiennent à Riot Games. Images affichées depuis leurs serveurs, jamais copiées.</div>
  </section>;
}

export function Menu() {
  return <section id="scr-menu" className={scr('menu')}>
    <div className="menu-wrap">
      <Logo small />
      <div className="logo-sub">Training Center</div>
      <nav className="menu">
        <button className="mbtn" onClick={() => show('lobby')}><span>Jouer</span><em>Contre l'IA ou contre un joueur avec un tag</em></button>
        <button className="mbtn" onClick={() => show('tour')}><span>Tournoi</span><em>8 à 64 joueurs, élimination directe</em></button>
        <button className="mbtn" onClick={() => show('decks')}><span>Mes decks</span><em>Importer, construire, gérer vos listes</em></button>
        <button className="mbtn" id="btn-refresh" onClick={async () => {
          S.dbStatus = 'Mise à jour depuis Riftcodex…'; bump();
          try { await api('/api/cards/refresh', { method: 'POST' }); await loadCards(); toast('Base de cartes à jour'); }
          catch (e: any) { S.dbStatus = 'Erreur : ' + e.message; }
          bump();
        }}><span>Base de cartes</span><em id="db-status">{S.dbStatus}</em></button>
      </nav>
    </div>
  </section>;
}

/* ================= decks ================= */
let saveT: ReturnType<typeof setTimeout>;
function saveDeck(d: Deck, now?: boolean): Promise<void> | undefined {
  clearTimeout(saveT);
  const go = async () => { const r = await api('/api/decks', { body: d }); d.id = r.id; bump(); };
  if (now) return go();
  saveT = setTimeout(go, 400);
}
const selectDeck = async (id?: string) => { await loadDecks(); S.curDeck = S.decks.find(x => x.id === id) || null; bump(); };

function ImportBox() {
  const [text, setText] = useState(''), [name, setName] = useState(''), [warn, setWarn] = useState('');
  return <div className="box"><h3>Importer une liste</h3>
    <textarea autoFocus value={text} onChange={e => setText(e.target.value)} placeholder={'Collez votre liste (formats Rift Atlas / Piltover Archive / Pixelborn / TTS)…\n\nLegend:\n1 Jinx, Loose Cannon\nChampion:\n1 Jinx, Demolitionist\nMainDeck:\n3 Get Excited!\n...\nBattlefields:\n1 ...\nRunes:\n6 Fury Rune\n6 Chaos Rune\n\nLes codes (OGN-202) fonctionnent aussi.'} />
    <div className="warn">{warn}</div>
    <div className="row"><input placeholder="Nom du deck" style={{ flex: 1 }} value={name} onChange={e => setName(e.target.value)} />
      <button className="btn" onClick={closeModal}>Annuler</button>
      <button className="btn gold" onClick={async () => {
        if (!S.cards.length) return setWarn('Base de cartes non chargée.');
        const { deck, warn: w } = parseDeck(text, name.trim() || undefined);
        if (!name.trim()) { const lg = deck.cards.legend[0] && S.byId[deck.cards.legend[0].id]; deck.name = lg ? lg.name : 'Deck importé'; }
        if (!SECTIONS.some(([k]) => deck.cards[k].length)) return setWarn('Aucune carte reconnue.\n' + w.join('\n'));
        await saveDeck(deck, true); await selectDeck(deck.id);
        if (w.length) setWarn(`Importé avec ${w.length} ligne(s) ignorée(s) :\n` + w.join('\n')); else closeModal();
        toast('Deck importé');
      }}>Importer</button></div>
  </div>;
}
function Search({ add }: { add: (k: string, id: string) => void }) {
  const [q, setQ] = useState(''), [type, setType] = useState(''), [dom, setDom] = useState(''), [alts, setAlts] = useState(false);
  const t = norm(q);
  const res = !t && !type && !dom ? [] : S.cards.filter(c => (alts || !c.alt) && (!type || c.type === type) && (!dom || c.domain.includes(dom)) &&
    (!t || norm(c.name + ' ' + c.text + ' ' + c.tags.join(' ')).includes(t))).slice(0, 80);
  return <div className="de-sec"><h3>Ajouter des cartes</h3>
    <div className="search-bar">
      <input placeholder="Rechercher une carte (nom, texte, tag)…" value={q} onChange={e => setQ(e.target.value)} />
      <select value={type} onChange={e => setType(e.target.value)}><option value="">Tous types</option>{Object.entries(TYPE_FR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select value={dom} onChange={e => setDom(e.target.value)}><option value="">Tous domaines</option>{Object.keys(DOM_COLORS).map(k => <option key={k} value={k}>{k}</option>)}</select>
      <label style={{ display: 'flex', gap: 6, alignItems: 'center', color: 'var(--mut)' }}><input type="checkbox" checked={alts} onChange={e => setAlts(e.target.checked)} />variantes</label>
    </div>
    <div className="results">{res.map(c => <CardView key={c.id} c={c} title="Clic : ajouter" onClick={() => add(sectionFor(c), c.id)} onMouseEnter={() => showPreview(c)} />)}</div>
  </div>;
}
function Editor({ d }: { d: Deck }) {
  const change = (k: string, id: string, delta: number) => {
    const l = d.cards[k], e = l.find(x => x.id === id);
    if (e) { e.n += delta; if (e.n <= 0) l.splice(l.indexOf(e), 1); } else if (delta > 0) l.push({ id, n: delta });
    saveDeck(d); bump();
  };
  return <main className="deck-editor" id="deck-editor">
    <div className="de-head"><input className="name" value={d.name} onChange={e => { d.name = e.target.value; saveDeck(d); bump(); }} /><div className="grow" />
      <button className="btn" onClick={() => navigator.clipboard.writeText(exportDeck(d)).then(() => toast('Liste copiée'))}>Copier la liste</button>
      <button className="btn" onClick={async () => { const c = JSON.parse(JSON.stringify(d)); delete c.id; c.name += ' (copie)'; await saveDeck(c, true); await selectDeck(c.id); }}>Dupliquer</button>
      <button className="btn danger" onClick={async () => { if (!confirm(`Supprimer « ${d.name} » ?`)) return; await api('/api/decks/' + encodeURIComponent(d.id!), { method: 'DELETE' }); await selectDeck(); }}>Supprimer</button>
    </div>
    <div className="checks">{deckChecks(d).map(([ok, t], i) => <span key={i} className={'chk ' + (ok ? 'ok' : 'bad')}>{t}</span>)}</div>
    {SECTIONS.map(([k, label]) => {
      const l = d.cards[k];
      if (k === 'side' && !l.length) return null;
      return <div key={k} className="de-sec"><h3><span>{label}</span><span>{String(count(l))}</span></h3>
        <div className="grid">{l.map(x => {
          const c = S.byId[x.id]; if (!c) return null;
          return <CardView key={x.id} c={c} cls="dcard" onMouseEnter={() => showPreview(c)}>
            <div className="qty">{String(x.n)}</div>
            <div className="qb">
              <button title="Retirer" onClick={() => change(k, x.id, -1)}>−</button>
              <button title="Ajouter" onClick={() => change(k, x.id, 1)}>+</button>
              {k === 'main' && c.supertype === 'Champion' ? <button title="Définir comme champion choisi" onClick={() => { for (const y of d.cards.champion.splice(0)) change('main', y.id, y.n); change('main', x.id, -1); change('champion', x.id, 1); }}>★</button> : null}
              {k !== 'side' ? <button title="Vers la réserve" onClick={() => { change(k, x.id, -1); change('side', x.id, 1); }}>S</button>
                : <button title="Vers le deck" onClick={() => { change('side', x.id, -1); change(sectionFor(c), x.id, 1); }}>D</button>}
            </div>
          </CardView>;
        })}</div></div>;
    })}
    <Search key={d.id} add={(k, id) => change(k, id, 1)} />
  </main>;
}
export function Decks() {
  const d = S.curDeck;
  return <section id="scr-decks" className={scr('decks')}>
    <header className="topnav">
      <button className="back" onClick={() => show('menu')}>← Menu</button>
      <h2>Mes decks</h2>
      <div className="grow" />
      <button className="btn" id="btn-new-deck" onClick={async () => { const nd = emptyDeck('Nouveau deck'); await saveDeck(nd, true); await selectDeck(nd.id); }}>+ Nouveau deck</button>
      <button className="btn gold" id="btn-import" onClick={() => openModal(() => <ImportBox />)}>Importer une liste</button>
    </header>
    <div className="decks-layout">
      <aside className="deck-list" id="deck-list">
        {!S.decks.length ? <div className="empty-hint" style={{ marginTop: 20, fontSize: 14 }}>Aucun deck</div> : null}
        {S.decks.map(x => { const lg = x.cards.legend[0] && S.byId[x.cards.legend[0].id];
          return <div key={x.id} className={'deck-item' + (d === x ? ' sel' : '')} onClick={() => { S.curDeck = x; bump(); }}>
            <div><b>{x.name}</b><small>{lg ? lg.name : 'Sans légende'}</small></div>
            <div className="doms">{deckDomains(x).map(dm => <i key={dm} className="dom" style={{ color: DOM_COLORS[dm] }} />)}</div>
          </div>; })}
      </aside>
      {d ? <Editor key={d.id} d={d} /> : <main className="deck-editor" id="deck-editor"><div className="empty-hint">Importez une liste ou créez un deck pour commencer.</div></main>}
    </div>
  </section>;
}

/* ================= play screen (mode choice) ================= */
const ICONS = {
  // hextech core: faceted crystal inside a hexagon, with circuit nodes
  ai: <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
    <path d="M24 3 42 13.5v21L24 45 6 34.5v-21Z" opacity=".55" />
    <path d="M24 12 33 24 24 36 15 24Z" fill="currentColor" fillOpacity=".18" /><path d="M15 24h18M24 12v24" opacity=".7" />
    <circle cx="24" cy="24" r="3.2" fill="currentColor" />
    <path d="M6 24h5M37 24h5M24 3v5M24 40v5" /><circle cx="11" cy="24" r="1.4" fill="currentColor" /><circle cx="37" cy="24" r="1.4" fill="currentColor" /></svg>,
  // two crossed swords
  pvp: <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 6h6l20 20-6 6L8 12Z" fill="currentColor" fillOpacity=".15" /><path d="M28 32l-4 4M34 26l4-4M31 35l7 7M35 31l7 7" />
    <path d="M40 6h-6L14 26l6 6 20-20Z" fill="currentColor" fillOpacity=".15" /><path d="M20 32l4 4M14 26l-4-4M17 35l-7 7M13 31l-7 7" /></svg>,
};
const LEVELS = [
  ['easy', 'Adversaire débutant', 'Une jeune version de l’IA qui apprend : joue des coups plausibles, rate les bonnes réactions.'],
  ['normal', 'Adversaire confirmé', 'L’IA qui apprend, réfléchit un peu avant chaque coup : quelques erreurs sur les choix serrés.'],
  ['hard', 'Pro Player', 'L’IA qui apprend, simule chaque choix en devinant votre main : ne pardonne rien.'],
];
const RANDOM = '__random';
function DeckSelect({ value, onChange, first }: { value: string; onChange: (v: string) => void; first: string }) {
  return <select value={value} onChange={e => onChange(e.target.value)}>
    <option value="">{first}</option><option value={RANDOM}>🎲 Aléatoire</option>
    {S.decks.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
  </select>;
}
export function Lobby() {
  const [mode, setMode] = useState<string>(() => (['ai', 'pvp'].includes(local.get('mode', 'ai')) ? local.get('mode', 'ai') : 'ai'));
  const [level, setLevel] = useState<string>(() => (LEVELS.some(l => l[0] === local.get('level', 'normal')) ? local.get('level', 'normal') : 'normal'));
  const [deck, setDeck] = useState<string>(local.get('deck', '')), [aiDeck, setAiDeck] = useState<string>(local.get('aiDeck', ''));
  const [bo, setBo] = useState<number>(local.get('bo', 1)), [name, setName] = useState(S.name), [tag, setTag] = useState('');
  const anim = useRef(false);
  useEffect(() => {
    if (S.screen === 'lobby' && !S.lan) {
      if (/^(localhost|127\.|\[::1\])/.test(location.hostname)) api('/api/info').then(r => { S.lan = r.lan; bump(); }).catch(() => { S.lan = []; });
      else S.lan = [];
    }
  }, [S.screen]);
  // waiting for the second human
  if (S.v && S.v.phase === 'lobby' && S.room) {
    const lan = S.lan || [];
    return <div className="lobby" id="lobby"><div className="wait">
      <div className="wait-lbl">Donnez ce tag à votre adversaire</div>
      <div className="tag" title="Cliquer pour copier" onClick={() => navigator.clipboard.writeText(S.room!).then(() => toast('Tag copié'))}>{S.room}</div>
      <div className="spinner" /><div className="wait-lbl">En attente de l’adversaire…</div>
      <div className="lan">{'Il ouvre '}{lan.length ? lan.map((u, i) => <span key={u}>{i ? ' ou ' : ''}<code>{u}</code></span>) : <code>{location.origin}</code>}{', clique sur Jouer › Contre un joueur et entre le tag.'}</div>
      <button className="btn" onClick={() => { send({ type: 'quit' }); connect(null, null); S.v = null; bump(); }}>Annuler</button>
    </div></div>;
  }
  // '🎲 Aléatoire': a deck drawn at random when the game is created
  const pickDeck = (v: string) => { if (v !== RANDOM) return v; const d = S.decks[Math.floor(Math.random() * S.decks.length)]; return d && d.id; };
  const deckName = (id?: string) => (S.decks.find(d => d.id === id) || {} as any).name;
  const setD = (v: string) => { setDeck(v); local.set('deck', v); };
  const create = async (m: string, extra: any = {}) => {
    if (!deck) return toast('Choisissez votre deck');
    try {
      const autoOn = local.get('autoDefault', true); local.set('auto', autoOn); // a new game starts in the mode chosen in Options
      const mine = pickDeck(deck);
      if (extra.deckId2) extra = { ...extra, deckId2: pickDeck(extra.deckId2) };
      const drawn = [deck === RANDOM && `vous : ${deckName(mine)}`, extra.drawnAi && `IA : ${deckName(extra.deckId2)}`].filter(Boolean);
      if (drawn.length) toast('🎲 Deck tiré au sort — ' + drawn.join(' · '));
      delete extra.drawnAi;
      const r = await api('/api/room/create', { body: { mode: m, name: S.name, deckId: mine, auto: autoOn, bo, ...extra } });
      connect(r.tag, r.seat, r.key); S.me = r.seat;
    } catch (e: any) { toast(e.message); }
  };
  const boSel = <select value={bo} onChange={e => { setBo(+e.target.value); local.set('bo', +e.target.value); }}>{[1, 3].map(n => <option key={n} value={n}>{n === 1 ? T('BO1 (une partie)') : T('BO3 (deux manches gagnantes)')}</option>)}</select>;
  const myDeck = <DeckSelect value={deck} onChange={setD} first="— Votre deck —" />;
  // the panel only fades when switching mode, never on other re-renders
  const enter = anim.current; anim.current = false;
  const panel = mode === 'ai'
    ? <div className={'mode-panel' + (enter ? ' enter' : '')} key="ai">
      <div className="levels">{LEVELS.map(([k, t, d]) => <button key={k} className={'lvl ' + k + (level === k ? ' on' : '')} onClick={() => { setLevel(k); local.set('level', k); }}><b>{T(t)}</b><span>{T(d)}</span></button>)}</div>
      <div className="form"><label>Votre deck{myDeck}</label><label>Deck de l’IA<DeckSelect value={aiDeck} onChange={v => { setAiDeck(v); local.set('aiDeck', v); }} first="Même deck que vous" /></label><label>{T('Format')}{boSel}</label></div>
      <button className="btn gold big" onClick={() => create('ai', { level, deckId2: aiDeck, drawnAi: aiDeck === RANDOM })}>Lancer la partie</button>
    </div>
    : <div className={'mode-panel' + (enter ? ' enter' : '')} key="pvp">
      <div className="form"><label>Votre nom<input placeholder="Votre nom" value={name} onChange={e => { setName(e.target.value); S.name = e.target.value; local.set('name', S.name); }} /></label><label>Votre deck{myDeck}</label><label>{T('Format')}{boSel}</label></div>
      <div className="pvp">
        <div className="pvp-col"><h4>Créer une partie</h4><p>Un tag est généré : donnez-le à votre adversaire.</p><button className="btn gold big" onClick={() => create('pvp')}>Créer</button></div>
        <div className="pvp-or">ou</div>
        <div className="pvp-col"><h4>Rejoindre</h4><input placeholder="TAG" className="tag-in" maxLength={10} value={tag} onChange={e => setTag(e.target.value)} />
          <button className="btn teal big" onClick={async () => {
            if (!deck) return toast('Choisissez votre deck');
            try { const autoOn = local.get('autoDefault', true); local.set('auto', autoOn); const r = await api('/api/room/join', { body: { tag, name: S.name, deckId: pickDeck(deck), auto: autoOn } }); connect(r.tag, r.seat, r.key); S.me = r.seat; }
            catch (e: any) { toast(e.message); }
          }}>Rejoindre</button></div>
      </div>
    </div>;
  return <div className="lobby" id="lobby">
    <div className="modes">{([['ai', 'Contre l’IA', ICONS.ai], ['pvp', 'Contre un joueur', ICONS.pvp]] as const).map(([k, t, ic]) =>
      <button key={k} className={'mode' + (mode === k ? ' on' : '')} onClick={() => { if (mode === k) return; setMode(k); local.set('mode', k); anim.current = true; }}><i>{ic}</i><b>{t}</b></button>)}</div>
    {panel}
    {!S.decks.length ? <div className="chk bad">Aucun deck : allez dans « Mes decks » pour en importer un.</div> : null}
  </div>;
}
export function LobbyScreen() {
  return <section id="scr-lobby" className={scr('lobby')}>
    <header className="topnav"><button className="back" onClick={() => show('menu')}>← Menu</button><h2>Jouer</h2></header>
    <Lobby />
  </section>;
}

/* ================= tournament: register, then the bracket (server/tournament.py) ================= */
type TourP = { name: string; deck: string; deckName: string; me: boolean; tier?: string | null };
type TourM = { a: number | null; b: number | null; w: number | null; score: number[] | null; room: string | null };
type Tour = { id: string; size: number; level: string; bo: number; players: TourP[]; rounds: TourM[][]; champion: number | null;
  next: { round: number; match: number; op: number } | null; out: number | null; done: number; total: number };
const roundName = (k: number, n: number) => ['Finale', 'Demi-finales', 'Quarts de finale', 'Huitièmes de finale', 'Seizièmes de finale', 'Trente-deuxièmes de finale'][n - k - 1];
function TourRegister({ onDone }: { onDone: (t: Tour) => void }) {
  const [deck, setDeck] = useState<string>(local.get('deck', '')), [size, setSize] = useState<number>(local.get('tourSize', 16));
  const [level, setLevel] = useState<string>(local.get('tourLevel', 'normal')), [bo, setBo] = useState<number>(local.get('tourBo', 1)), [name, setName] = useState(S.name);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (!deck) return toast('Choisissez votre deck');
    const id = deck === RANDOM ? (S.decks[Math.floor(Math.random() * S.decks.length)] || {} as any).id : deck;
    setBusy(true);
    try { const r = await api('/api/tournament/create', { body: { name: S.name || 'Joueur 1', deckId: id, size, level, bo } }); onDone(r.tour); }
    catch (e: any) { toast(e.message); }
    setBusy(false);
  };
  return <div className="lobby tour-reg">
    <div className="form"><label>Votre nom<input placeholder="Votre nom" value={name} onChange={e => { setName(e.target.value); S.name = e.target.value; local.set('name', S.name); }} /></label>
      <label>Votre deck<DeckSelect value={deck} onChange={v => { setDeck(v); local.set('deck', v); }} first="— Votre deck —" /></label>
      <label>{T('Format')}<select value={bo} onChange={e => { setBo(+e.target.value); local.set('tourBo', +e.target.value); }}>{[1, 3].map(n => <option key={n} value={n}>{n === 1 ? T('BO1 (une partie)') : T('BO3 (deux manches gagnantes)')}</option>)}</select></label></div>
    <div className="tour-sizes">{[8, 16, 32, 64].map(n => <button key={n} className={'lvl' + (size === n ? ' on' : '')} onClick={() => { setSize(n); local.set('tourSize', n); }}><b>{n}</b><span>{`joueurs · ${Math.log2(n)} tours`}</span></button>)}</div>
    <div className="levels">{LEVELS.map(([k, t, d]) => <button key={k} className={'lvl ' + k + (level === k ? ' on' : '')} onClick={() => { setLevel(k); local.set('tourLevel', k); }}><b>{T(t)}</b><span>{T(d)}</span></button>)}</div>
    <p className="tour-note">Tous vos adversaires ont ce niveau. Leurs decks suivent le métagame actuel (Showdowns de Budapest et Manila, après les bans) : plus une légende est jouée, plus vous la croiserez, et les meilleures vont plus loin dans le tableau.</p>
    <button className="btn gold big" disabled={busy} onClick={go}>{busy ? 'Inscription…' : 'S’inscrire et lancer le tournoi'}</button>
  </div>;
}
function Bracket({ t }: { t: Tour }) {
  const P = (i: number | null, m: TourM, side: 0 | 1) => {
    if (i == null) return <div className="tp tbd">—</div>;
    const p = t.players[i], won = m.w === i, lost = m.w != null && m.w !== i;
    return <div className={'tp' + (p.me ? ' me' : '') + (won ? ' won' : '') + (lost ? ' lost' : '')}><b>{`${p.name} (${p.deckName})`}</b><i>{p.tier && p.tier !== 'C' ? <span className={'tier t' + p.tier}>{`Tier ${p.tier}`}</span> : 'Peu joué'}</i>{m.score ? <em>{m.score[side]}</em> : null}</div>;
  };
  return <div className="bracket">{t.rounds.map((rd, k) => <div className="bcol" key={k}><h4>{roundName(k, t.rounds.length)}</h4>
    <div className="bmatches">{rd.map((m, i) => <div key={i} className={'bm' + (m.a === 0 || m.b === 0 ? ' mine' : '') + (m.w == null && m.a != null && m.b != null ? ' live' : '')}>{P(m.a, m, 0)}{P(m.b, m, 1)}</div>)}</div>
  </div>)}</div>;
}
export function TourScreen() {
  const [t, setT] = useState<Tour | null | undefined>(undefined);
  useEffect(() => {
    if (S.screen !== 'tour') return;
    let on = true;
    const poll = () => api('/api/tournament').then(r => on && setT(r.tour)).catch(() => {});
    poll(); const id = setInterval(poll, 2000);
    return () => { on = false; clearInterval(id); };
  }, [S.screen]);
  const play = async () => {
    try { const autoOn = local.get('autoDefault', true); local.set('auto', autoOn); const r = await api('/api/tournament/play', { body: { auto: autoOn } }); S.tourBack = true; connect(r.tag, r.seat, r.key); S.me = r.seat; }
    catch (e: any) { toast(e.message); }
  };
  const drop = async () => { if (t && t.champion == null && t.out == null && !confirm('Abandonner ce tournoi ?')) return; await api('/api/tournament/drop', { method: 'POST' }); setT(null); };
  let status: any = null;
  if (t) {
    const n = t.rounds.length, champ = t.champion != null ? t.players[t.champion] : null, lvl = (LEVELS.find(l => l[0] === t.level) || [])[1];
    const op = t.next ? t.players[t.next.op] : null;
    status = <div className="tour-status">
      <div className="tour-meta">{`${t.size} joueurs · ${lvl} · BO${t.bo} · ${t.done}/${t.total} matchs joués`}</div>
      {champ ? <h3 className={champ.me ? 'champ me' : 'champ'}>{champ.me ? '🏆 Vous remportez le tournoi !' : `🏆 ${champ.name} remporte le tournoi (${champ.deckName})`}</h3>
        : t.out != null ? <h3>{`Éliminé en ${roundName(t.out, n).toLowerCase()}.${t.champion == null ? ' La suite du tableau se joue…' : ''}`}</h3>
          : op ? <><h3>{`${roundName(t.next!.round, n)} : vous contre ${op.name} (${op.deckName})`}</h3><button className="btn gold big" onClick={play}>Jouer mon match</button></>
            : <h3 className="wait-h"><span className="spinner sm" />En attente de votre prochain adversaire…</h3>}
      <button className="btn sm" onClick={drop}>{champ || t.out != null ? 'Nouveau tournoi' : 'Abandonner le tournoi'}</button>
    </div>;
  }
  return <section id="scr-tour" className={scr('tour')}>
    <header className="topnav"><button className="back" onClick={() => show('menu')}>← Menu</button><h2>Tournoi</h2></header>
    {t === undefined ? null : t ? <div className="tour">{status}<Bracket t={t} /></div> : <TourRegister onDone={setT} />}
  </section>;
}
