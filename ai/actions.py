"""Legal actions of a seat, for the learning AI.

The engine (engine/riftbound) has no move generator: ai.js builds its own actions. This module lists, for one seat,
the candidate actions of the same vocabulary ai.js uses (play / hide / move / activate / empower / equip / battlefield
abilities / pass / end turn / answers to every prompt kind / pregame choices) and keeps those the engine accepts,
checked by applying each one on a cloned state.

Simplifications (kept on purpose, the engine handles them):
- a card or ability is played without declared targets: the engine then asks with a 'target' (or 'bf') prompt when
  the effect resolves, and that prompt is a decision of its own. Payment is automatic (auto seats).
- the sandbox actions of the manual mode (damage, kill, score, draw...) are not actions of a player and never listed.
"""
import itertools
import os
import random
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.insert(0, os.path.join(ROOT, 'engine'))

from riftbound import game as G  # noqa: E402
from riftbound import rules as R  # noqa: E402
from riftbound.jsobj import O, loads, dumps  # noqa: E402

SEATS = ('p1', 'p2')
MAX_SUBSETS = 64


def other(p):
    return 'p2' if p == 'p1' else 'p1'


def clone(s):
    """Copy of the state for a trial action: card data shared (read only), no undo history, no log."""
    cd, h, lg = s.cd, s.history, s.log
    s.cd, s.history, s.log = None, [], []
    try:
        c = loads(dumps(s))
    finally:
        s.cd, s.history, s.log = cd, h, lg
    c.cd = cd
    return c


def actors(s):
    """Seats that have a decision now, in the order the drivers (record.js, ai.js) ask them."""
    if s.phase != 'playing' or s.winner:
        return []
    if s.pending:
        return [s.pending.to]
    if s.stage != 'main':
        out = []
        for p in SEATS:
            if s.stage == 'bf' and not s.bfPick[p]:
                out.append(p)
            elif s.stage == 'dice' and s.dice.chooser == p and not s.first:
                out.append(p)
            elif s.stage == 'dice' and not s.dice.chooser and s.dice.caller == p and not s.dice.call:
                out.append(p)
            elif s.stage == 'mulligan' and not s.players[p].mullDone:
                out.append(p)
        return out
    top = s.chain[-1] if s.chain else None
    if top:
        return [top.cb.by] if top.cb.seen else [other(top.cb.by)]
    if s.showdown:
        return [s.showdown.focus]
    return [s.active]


def _units(s, p):
    """(card, bf index or None) of p's units on the board."""
    out = [(c, None) for c in s.players[p].zones.base if G.cd(s, c).type == 'Unit']
    for i, b in enumerate(s.bfs):
        out += [(c, i) for c in b.units[p] if G.cd(s, c).type == 'Unit']
    return out


def _subsets(ids, lo=0, hi=None):
    hi = len(ids) if hi is None else min(hi, len(ids))
    out = []
    for k in range(lo, hi + 1):
        for comb in itertools.combinations(ids, k):
            out.append(list(comb))
            if len(out) >= MAX_SUBSETS:
                return out
    return out


def _resolve(s, p):
    q = s.pending
    k = q.kind
    A = lambda **kw: O(type='resolve', **kw)  # noqa: E731
    if k == 'pick':
        return [A(iids=[])] + [A(iids=[i]) for i in q.cards or []]
    if k == 'mode':
        return [A(modes=list(c)) for c in itertools.combinations([o.i for o in q.opts], q.n or 1)]
    if k == 'confirm':
        return [A(yes=True), A(yes=False)]
    if k == 'predict':
        return [A(iids=x) for x in _subsets(list(q.cards or []))]
    if k == 'bf':
        return [A(bf=b) for b in q.opts]
    if k == 'assign':
        need = q.need or {}
        ids = [i for i in q.opts if (need.get(i) or 0) > 0] or list(q.opts)
        out = _subsets(ids[:6])
        out += [ids[:n] for n in range(7, len(ids) + 1)]  # more than 6 enemy units: the first n of them as well
        if len(ids) > 6:
            out += [[i for i in ids if i != x] for x in ids]
        return [A(iids=x) for x in out]
    if k == 'target':
        return ([A(iids=[])] if q.opt else []) + [A(iids=[i]) for i in q.opts]
    if k == 'discard':
        hand = [c.iid for c in s.players[q.to].zones.hand]
        return [A(iids=list(c)) for c in itertools.combinations(hand, min(q.n or 1, len(hand)))][:MAX_SUBSETS]
    if k == 'buff':
        if q.opts:
            ids = list(q.opts)
        else:
            ids = [c.iid for c, _ in _units(s, q.to) if c.iid != q.exclude]
        return [A(iids=[i]) for i in ids]
    # sacrifice and the like: one of my units (at that battlefield when q.bf is set)
    return [A(iids=[c.iid]) for c, b in _units(s, q.to) if q.bf is None or b == q.bf]


def _pregame(s, p):
    if s.stage == 'bf':
        return [O(type='chooseBf', cid=c) for c in s.bfOpts[p]]
    if s.stage == 'dice':
        if s.dice.chooser == p:
            return [O(type='chooseFirst', first=True), O(type='chooseFirst', first=False)]
        return [O(type='callParity', parity='pair'), O(type='callParity', parity='impair')]
    if s.stage == 'mulligan':
        hand = [c.iid for c in s.players[p].zones.hand]
        return [O(type='mulligan', iids=x) for x in _subsets(hand, 0, 2)]
    return []


def _playable(s, p):
    """(card, extra fields) of the cards p may try to play: hand, champion, own face-down cards, Flow cards in the
    trash, banished cards p may play (Runeblade Anvil)."""
    z = s.players[p].zones
    out = [(c, O()) for c in z.hand + z.champion]
    for b in s.bfs:
        out += [(c, O()) for c in (b.hidden or []) if c.owner == p and s.turn > (c.hidT or 0)]
    for c in z.trash:
        d = G.cd(s, c)
        if '[Flow]' in (d.text or '') or d.name == 'Undying Legion':
            out.append((c, O(flow=True)))
    out += [(c, O()) for c in z.banish if c.anvil == p]
    return out


def _plays(s, p, quick_only):
    out = []
    hidden_ids = set(c.iid for b in s.bfs for c in (b.hidden or []))
    for c, extra in _playable(s, p):
        d = G.cd(s, c)
        if d.type not in ('Unit', 'Spell', 'Gear'):
            continue
        k = R.kw(d.text)
        hid = c.iid in hidden_ids
        if quick_only and not (k.reaction or k.action or hid or k.ambush):
            continue
        base = O(type='play', iid=c.iid, **extra)
        if d.type == 'Unit' and not hid:
            dests = [None] + list(range(len(s.bfs)))
            for b in dests:
                for acc in ([False, True] if k.accelerate else [False]):
                    a = O(base)
                    if b is not None:
                        a.to = O(bf=b)
                    if acc:
                        a.accel = True
                    out.append(a)
        else:
            out.append(base)
    return out


def _abilities(s, p, quick):
    """activate: cards p controls in base / battlefields / legend; quick: 'chain' (reactions only), 'showdown'
    (actions and reactions) or None (my open turn)."""
    out = []
    z = s.players[p].zones
    cards = z.base + z.legend + [c for b in s.bfs for c in b.units[p]]
    for c in cards:
        for ab in R.abilities(G.cd(s, c)):
            if c.ex and not ab.noEx:
                continue
            if quick == 'chain' and not ab.reaction:
                continue
            if quick == 'showdown' and not (ab.reaction or ab.action):
                continue
            out.append(O(type='activate', iid=c.iid, k=ab.i))
    return out


def _main_turn(s, p):
    z = s.players[p].zones
    out = [O(type='endTurn')]
    out += _plays(s, p, False)
    for c in z.hand:  # [Hidden]: face down on a battlefield I control
        if R.kw(G.cd(s, c).text).hidden:
            out += [O(type='hide', iid=c.iid, bf=i) for i, b in enumerate(s.bfs) if b.ctrl == p]
    for c, at in _units(s, p):  # moves: base -> battlefield, battlefield -> base / another battlefield
        if c.ex or c.noMove == s.turn:
            continue
        for i in range(len(s.bfs)):
            if i != at:
                out.append(O(type='move', iid=c.iid, to=O(bf=i, side=p)))
        if at is not None:
            out.append(O(type='move', iid=c.iid, to=O(zone='base', p=p)))
    out += _abilities(s, p, None)
    for c in z.base + z.legend + [c for b in s.bfs for c in b.units[p]]:
        d = G.cd(s, c)
        if '[Empower]' in (d.text or '') and (not c.emp or d.name == 'Kayle, Justified'):
            out.append(O(type='empower', iid=c.iid))
        if c.dom == s.turn and c.ex:
            out.append(O(type='dominus', iid=c.iid))
        if d.name == 'Gold' and not c.ex:
            out.append(O(type='gold', iid=c.iid))
    units = _units(s, p)
    for g in z.base:
        if g.att or g.anim or not R.kw(G.cd(s, g).text).equip:
            continue
        out += [O(type='equip', iid=g.iid, unit=u.iid) for u, _ in units]
    for i, b in enumerate(s.bfs):
        n = b.card and G.cd(s, b.card).name
        if n in ('Black Market', 'Forge of the Fluft'):
            out.append(O(type='bfAbility', bf=i))
        elif n == 'Gardens of Becoming':
            out += [O(type='bfAbility', bf=i, iid=u.iid) for u in b.units[p] if G.cd(s, u).type == 'Unit' and not u.ex]
    return out


def candidates(s, p):
    """Candidate actions of seat p (not yet checked by the engine)."""
    if s.phase != 'playing' or s.winner:
        return []
    if s.pending:
        return _resolve(s, p) if s.pending.to == p else []
    if s.stage != 'main':
        return _pregame(s, p)
    top = s.chain[-1] if s.chain else None
    if top:
        if top.cb.by == p:
            return [O(type='chainResolve')] if top.cb.seen else []
        if top.cb.seen:
            return []
        return [O(type='chainPass')] + _plays(s, p, True) + _abilities(s, p, 'chain')
    sd = s.showdown
    if sd:
        if sd.focus != p:
            return []
        out = [O(type='pass')] + _plays(s, p, True) + _abilities(s, p, 'showdown')
        if sd.fresh and sd.att == p and s.active == p:  # attackers still coming in
            out += [O(type='move', iid=c.iid, to=O(bf=sd.bf, side=p)) for c, at in _units(s, p)
                    if at != sd.bf and not c.ex and c.noMove != s.turn]
        return out
    if s.active != p:
        return []
    if s.started != s.turn:
        return [O(type='startTurn')]
    return _main_turn(s, p)


def refused(s, a):
    """The engine's answer to a, tried on a copy of s: None when accepted, else the error. Same checks as
    game.apply (stage, pending prompt, then the action itself) without its undo snapshot and post-action watchers,
    which never refuse an action (they cost half the time)."""
    c = clone(s)
    rng = G.RNG[0]
    G.RNG[0] = random.random  # the trial must not consume a replayed game's random numbers
    who = a.p or a.seat
    try:
        if c.stage != 'main':
            return G.pregame(c, a, who)
        if c.pending and a.type != 'resolve':
            return 'pending'
        return G.act(c, a, who)
    except Exception as e:
        return f'raised {type(e).__name__}'
    finally:
        G.RNG[0] = rng


def legal(s, p):
    """Legal actions of seat p: the candidates the engine accepts. Each action carries seat / p."""
    out = []
    for a in candidates(s, p):
        a.seat = a.p = p
        if not refused(s, a):
            out.append(a)
    return out


def key(a):
    """Identity of an action, used to match the action ai.js chose with a listed one: targets declared with a play
    and ai.js's display hints (quiet...) are left out (the engine asks for targets later when none are declared)."""
    t = a.type
    if t == 'play':
        to = a.to.bf if (a.to and a.to.get('bf') is not None) else None
        return ('play', a.iid, to, bool(a.accel), bool(a.flow))
    if t == 'move':
        return ('move', a.iid, a.to.bf if a.to.get('bf') is not None else 'base')
    if t == 'activate':
        return ('activate', a.iid, a.k or 0)
    if t in ('hide', 'bfAbility'):
        return (t, a.iid, a.bf)
    if t == 'equip':
        return ('equip', a.iid, a.unit)
    if t in ('empower', 'dominus', 'gold'):
        return (t, a.iid)
    if t == 'resolve':
        return ('resolve', tuple(sorted(a.iids or [])), tuple(sorted(a.modes or [])), a.yes if a.yes is not None else None, a.bf)
    if t == 'mulligan':
        return ('mulligan', tuple(sorted(a.iids or [])))
    if t == 'chooseBf':
        return ('chooseBf', a.cid)
    if t == 'chooseFirst':
        return ('chooseFirst', bool(a.first))
    if t == 'callParity':
        return ('callParity', a.parity)
    return (t,)


def match(acts, a):
    """Index in acts of the action matching a (key equality, then a looser match on type + main card), or -1."""
    k = key(a)
    for i, b in enumerate(acts):
        if key(b) == k:
            return i
    if a.type == 'resolve' and a.yes is None and not a.iids and a.bf is None and not a.modes:
        return -1
    loose = [i for i, b in enumerate(acts) if b.type == a.type and b.iid == a.iid and a.iid is not None]
    return loose[0] if len(loose) == 1 else -1
