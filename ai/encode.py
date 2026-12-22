"""State and action encoding for the network.

The state is what one seat sees (engine viewFor rules): its hand, both boards, battlefields, the stack, trashes,
the opponent's revealed cards; the opponent's hand and both decks are only counts. Each visible card is a token:
a card id (learned embedding) + its zone / owner / battlefield + small-integer stats (costs, Might now, damage,
exhausted, keywords...). Global numbers (scores, turn, runes, hand sizes, prompt kind...) form one vector.

An action is: its kind, a card id (chooseBf), a destination (base / battlefield i), a few flags and up to SEL token
indices (the card it plays / moves / targets, the cards of a subset answer).
"""
import numpy as np

from actions import G, R
from common import data

T_MAX = 96   # tokens per state
SEL = 8      # token references per action
DOMAINS = ['Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order']
TYPES = ['Unit', 'Spell', 'Gear', 'Legend', 'Battlefield', 'Rune']
ZONES = ['pad', 'hand', 'champion', 'legend', 'base', 'bf', 'hidden', 'trash', 'chain', 'bfcard', 'banish', 'gear', 'prompt', 'oppHandRev']
Z = {z: i for i, z in enumerate(ZONES)}
PROMPTS = ['pick', 'mode', 'confirm', 'predict', 'bf', 'assign', 'target', 'discard', 'buff', 'sacrifice', 'other']
ATYPES = ['play', 'hide', 'move', 'activate', 'empower', 'equip', 'bfAbility', 'dominus', 'gold', 'endTurn', 'pass',
          'chainPass', 'chainResolve', 'startTurn', 'chooseBf', 'chooseFirst', 'callParity', 'mulligan'] + ['resolve:' + k for k in PROMPTS]
A = {t: i + 1 for i, t in enumerate(ATYPES)}
N_FEAT = 32
N_GLOB = 64
N_AFLAG = 8
TRASH_MAX = 8

_VOCAB = {}
_STATIC = {}


def vocab():
    """card id -> embedding index (0 padding, 1 unknown card, 2.. the cards of data/cards.json)."""
    if not _VOCAB:
        for i, c in enumerate(data()['cards']):
            _VOCAB[c.id] = i + 2
    return _VOCAB


def n_cards():
    return len(vocab()) + 2


def static(d):
    """Per-card constant features (cached by card id)."""
    k = d.get('id')
    x = _STATIC.get(k)
    if x is not None:
        return x
    kw = R.kw(d.text)
    x = np.zeros(N_FEAT, np.int8)
    x[0] = TYPES.index(d.type) + 1 if d.type in TYPES else 0
    x[1] = min(d.energy or 0, 20)
    x[2] = min(d.power or 0, 20)
    x[3] = min(d.might or 0, 30)
    for j, v in enumerate([kw.assault, kw.shield, kw.tank, kw.ganking, kw.backline, kw.deflect, kw.hidden, kw.reaction,
                           kw.action, kw.accelerate, kw.ambush, d.supertype == 'Champion', d.supertype == 'Token']):
        x[4 + j] = min(int(v or 0), 20)
    for dom in d.domain or []:
        if dom in DOMAINS:
            x[17 + DOMAINS.index(dom)] = 1
    _STATIC[k] = x
    return x


def _tok(s, c, zone, owner, bf, unit_state=False, depth=0):
    d = G.cd(s, c)
    f = static(d).copy()
    if unit_state and d.type == 'Unit':
        f[23] = max(-20, min(G.hp(s, c), 60))
    f[24] = min(c.dmg or 0, 60)
    f[25] = bool(c.ex)
    f[26] = bool(c.st)
    f[27] = max(-20, min(c.buff or 0, 20))
    f[28] = bool(c.emp)
    f[29] = bool(c.att)
    f[30] = int(bool(c.rev)) + 2 * int(c.noMove == s.turn)
    f[31] = depth
    return (vocab().get(c.cid, 1), Z[zone], owner, bf, f)


def encode_state(s, me):
    """(card ids [T], zone/owner/bf ints [T,3], features [T,N_FEAT], global [N_GLOB], iid -> token index)."""
    op = 'p2' if me == 'p1' else 'p1'
    toks, where = [], {}

    def add(c, zone, owner, bf=0, **kw):
        if len(toks) >= T_MAX or c is None:
            return
        if c.iid in where and zone != 'prompt':
            return
        if c.iid is not None:
            where.setdefault(c.iid, len(toks))
        toks.append(_tok(s, c, zone, owner, bf, **kw))

    for rel, p in ((0, me), (1, op)):
        z = s.players[p].zones
        if p == me:
            for c in z.hand:
                add(c, 'hand', rel)
        else:
            for c in z.hand:
                if c.rev:
                    add(c, 'oppHandRev', rel)
        for c in z.champion:
            add(c, 'champion', rel)
        for c in z.legend:
            add(c, 'legend', rel)
        for c in z.base:
            add(c, 'gear' if G.cd(s, c).type == 'Gear' else 'base', rel, unit_state=True)
        for c in z.trash[-TRASH_MAX:]:
            add(c, 'trash', rel)
        for c in z.banish[:4]:
            add(c, 'banish', rel)
    for i, b in enumerate(s.bfs):
        if b.card:
            add(b.card, 'bfcard', 2 if b.ctrl is None else 0 if b.ctrl == me else 1, i + 1)
        for rel, p in ((0, me), (1, op)):
            for c in b.units[p]:
                if c.fd and p != me:  # face down: seen as an unknown card
                    if len(toks) < T_MAX:
                        toks.append((1, Z['bf'], rel, i + 1, np.zeros(N_FEAT, np.int8)))
                    continue
                add(c, 'bf', rel, i + 1, unit_state=True)
            for c in ((b.gear or {}).get(p) or []):
                add(c, 'gear', rel, i + 1)
        for c in b.hidden or []:
            if c.owner == me:
                add(c, 'hidden', 0, i + 1)
            elif len(toks) < T_MAX:
                toks.append((1, Z['hidden'], 1, i + 1, np.zeros(N_FEAT, np.int8)))
    for k, c in enumerate(reversed(s.chain or [])):
        add(c, 'chain', 0 if c.cb and c.cb.by == me else 1, 0, depth=min(k + 1, 20))
    q = s.pending
    if q and q.to == me:
        for iid in list(q.cards or []) + [x for x in (q.opts or []) if isinstance(x, str)]:
            if iid not in where:
                f = G.find(s, iid)
                if f:
                    add(f.c, 'prompt', 0 if f.get('p') == me else 1)
    n = len(toks)
    cid = np.zeros(T_MAX, np.int16)
    zi = np.zeros((T_MAX, 3), np.int8)
    ft = np.zeros((T_MAX, N_FEAT), np.int8)
    for j, (c, z, o, b, f) in enumerate(toks):
        cid[j] = c
        zi[j] = (z, o, b)
        ft[j] = f
    return cid, zi, ft, encode_global(s, me), where, n


def encode_global(s, me):
    op = 'p2' if me == 'p1' else 'p1'
    g = np.zeros(N_GLOB, np.float32)
    P = s.players
    g[0] = s.turn / 20
    g[1] = P[me].score / 8
    g[2] = P[op].score / 8
    g[3] = (s.winScore or 8) / 8
    g[4] = s.active == me
    g[5] = s.first == me
    g[6:10] = [s.stage == x for x in ('bf', 'dice', 'mulligan', 'main')]
    g[10] = len(s.chain or []) / 3
    sd = s.showdown
    if sd:
        g[11] = 1
        g[12] = sd.focus == me
        g[13] = sd.att == me
        g[14] = bool(sd.fresh)
        g[15 + min(sd.bf or 0, 2)] = 1
    q = s.pending
    if q:
        g[18] = q.to == me
        g[19 + (PROMPTS.index(q.kind) if q.kind in PROMPTS else len(PROMPTS) - 1)] = 1
        g[30] = (q.n or 0) / 3
    for j, p in enumerate((me, op)):
        z = P[p].zones
        o = 31 + j * 16
        runes = z.runes
        g[o] = len(runes) / 6
        g[o + 1] = sum(1 for r in runes if not r.ex) / 6
        for r in runes:
            dom = (G.cd(s, r).domain or [None])[0]
            if dom in DOMAINS:
                g[o + 2 + DOMAINS.index(dom)] += 1 / 6
        g[o + 8] = len(z.hand) / 8
        g[o + 9] = len(z.main) / 40
        g[o + 10] = len(z.trash) / 20
        g[o + 11] = len(z.runeDeck) / 12
        g[o + 12] = (P[p].xp or 0) / 10
        pool = P[p].pool or {}
        r = pool.get('r') or []  # resources for spells / gear only count too
        g[o + 13] = ((pool.get('e') or 0) + sum(x['e'] for x in r)) / 4
        g[o + 14] = (len(pool.get('p') or []) + sum(x['p'] for x in r)) / 4
        g[o + 15] = sum(1 for b in s.bfs if b.ctrl == p) / 2
    g[63] = 1
    return g


def encode_actions(s, me, acts, where):
    """[len(acts), 3 + SEL] ints (kind, card id, destination, token refs + 1) and [len(acts), N_AFLAG] flags."""
    ai = np.zeros((len(acts), 3 + SEL), np.int16)
    af = np.zeros((len(acts), N_AFLAG), np.int8)
    V = vocab()
    for j, a in enumerate(acts):
        t = a.type
        if t == 'resolve':
            k = s.pending.kind if s.pending else 'other'
            t = 'resolve:' + (k if k in PROMPTS else 'other')
        ai[j, 0] = A.get(t, 0)
        refs = []
        if t == 'chooseBf':
            ai[j, 1] = V.get(a.cid, 1)
        dest = None
        if t in ('play', 'move'):
            if a.to and a.to.get('bf') is not None:
                dest = a.to.bf + 2
            elif t == 'move':
                dest = 1
        elif t in ('hide', 'bfAbility') or (t.startswith('resolve') and a.bf is not None):
            dest = 1 if a.bf == 'base' else (a.bf + 2 if isinstance(a.bf, int) else None)
        ai[j, 2] = dest or 0
        for iid in [a.iid, a.unit] + list(a.iids or []):
            if iid is not None and iid in where:
                refs.append(where[iid] + 1)
        refs = refs[:SEL]
        ai[j, 3:3 + len(refs)] = refs
        af[j, 0] = bool(a.accel)
        af[j, 1] = bool(a.flow)
        af[j, 2] = a.yes is True
        af[j, 3] = a.yes is False or a.first is False or a.parity == 'impair'
        af[j, 4] = len(a.iids or [])
        af[j, 5] = a.k or 0
        for m in a.modes or []:
            if m == 0:
                af[j, 6] = 1
            elif 1 <= m <= 6:
                af[j, 7] |= 1 << (int(m) - 1)  # modes 1..6 as bits
    return ai, af


def encode(s, me, acts):
    cid, zi, ft, g, where, n = encode_state(s, me)
    ai, af = encode_actions(s, me, acts, where)
    return dict(cid=cid, zi=zi, ft=ft, g=g, ai=ai, af=af, nt=n)
