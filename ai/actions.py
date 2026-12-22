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
from riftbound import bot as AI  # noqa: E402
from riftbound.jsobj import O, loads, dumps, clone as copy_  # noqa: E402

SEATS = ('p1', 'p2')
MAX_SUBSETS = 64


def other(p):
    return 'p2' if p == 'p1' else 'p1'


def clone(s):
    """Copy of the state for a trial action: card data shared (read only), no undo history, no log."""
    cd, h, lg = s.cd, s.history, s.log
    s.cd, s.history, s.log = None, [], []
    try:
        c = copy_(s)
    finally:
        s.cd, s.history, s.log = cd, h, lg
    c.cd = cd
    c.nohist = True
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
        if g.att or g.anim or G.cd(s, g).type != 'Gear' or not R.kw(G.cd(s, g).text).equip:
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


def refused(s, a, c=None):
    """The engine's answer to a, tried on a copy of s: None when accepted, else the error. Same checks as
    game.apply (stage, pending prompt, then the action itself) without its undo snapshot and post-action watchers,
    which never refuse an action (they cost half the time). c: a copy of s to use (only fit for another try if refused)."""
    c = c or clone(s)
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
    out, c = [], None
    for a in candidates(s, p):
        a.seat = a.p = p
        c = c or clone(s)
        err = refused(s, a, c)
        if not err:
            out.append(a)
        if not err or err.startswith('raised'):
            c = None  # used up; an action the engine refuses leaves the copy as it was (test_actions.py checks it)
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


def _board(s, p, iid):
    """The whole game state as plain data, minus what any play changes: the log, undo history, counters, the chain
    and prompts (settled), p's rune pool (the cost), p's own deck order (Predict-only effects don't count) and the
    played card itself. Any other difference is an effect."""
    import json
    cd, h, lg = s.cd, s.history, s.log
    s.cd, s.history, s.log = None, [], []
    try:
        d = json.loads(dumps(s))
    finally:
        s.cd, s.history, s.log = cd, h, lg
    # shortcut: the per-turn play counters are left out, so a spell cast only to enable a "played N spells" card counts
    # as pointless; worth tracking if a deck relies on it
    for k in ('log', 'history', 'rev', 'seq', 'iid', 'chain', 'pending', 'showdown', 'cd', 'lastAct', 'focus', 'typesT', 'played', 'spentP', 'spells', 'aims', 'aimSeq'):
        d.pop(k, None)
    for k in ('fxQueue', 'fxRun', 'curFx'):  # engine bookkeeping: None or empty once everything has resolved
        if not d.get(k):
            d.pop(k, None)
    me = d['players'][p]
    me.pop('pool', None)
    me['zones'].pop('runes', None)
    me['zones'].pop('runeDeck', None)
    me['zones']['main'] = len(me['zones'].get('main') or [])

    def strip(x):
        if isinstance(x, dict):
            return {k: strip(v) for k, v in x.items() if not (isinstance(v, dict) and v.get('iid') == iid)}
        if isinstance(x, list):
            return [strip(v) for v in x if not (isinstance(v, dict) and v.get('iid') == iid)]
        return x
    return strip(d)


def _settle(c, p, limit=40):
    """Lets the chain and prompts resolve (both sides pass, prompts get their first answer, a real one for the caster)."""
    for _ in range(limit):
        if c.winner or (not c.chain and not c.pending):
            return
        q = actors(c)
        if not q:
            return
        who = q[0]
        cands = candidates(c, who)
        if c.pending and who == p:  # the caster's own choices: a real answer first (an optional target left empty does nothing)
            cands.sort(key=lambda a: not (a.iids or a.modes or a.bf is not None or a.yes))
        for a in cands:
            a.seat = a.p = who
            if not G.apply(c, a):
                break
        else:
            return
        del c.history[:]


def _through(c, p, end_turn=True, limit=60):
    """Plays the rest of the turn out with everyone passing: chain and prompts settle, open showdowns are fought out,
    then (end_turn) the active seat ends its turn, so the "this turn" effects wear off."""
    for _ in range(limit):
        if c.winner:
            return
        _settle(c, p)
        if c.pending or c.chain or not c.showdown:
            break
        who = c.showdown.focus
        if G.apply(c, O(type='pass', seat=who, p=who)):
            break
        del c.history[:]
    if end_turn and not c.winner and not c.pending and not c.chain and not c.showdown and c.started == c.turn:
        if not G.apply(c, O(type='endTurn', seat=c.active, p=c.active)):
            del c.history[:]


def _trial(s, p, a, end_turn=True):
    """(board without a, board with a), the rest of the turn played out with passes; None when a is refused."""
    rng = G.RNG[0]
    try:
        G.RNG[0] = random.Random(1).random
        u = clone(s)
        _through(u, p, end_turn)
        G.RNG[0] = random.Random(1).random
        t = clone(s)
        b = O(a)
        b.seat = b.p = p
        if G.apply(t, b):
            return None
        _through(t, p, end_turn)
        return u, t
    finally:
        G.RNG[0] = rng


def _suicide(s, p, a):
    """A move into a combat that only loses units: every ready unit of p that could join goes too, the combat is fought
    with passes, and p kills nothing, takes nothing and loses the mover (Rengar into a bigger Empyrean; a 3 Might Sprite
    into a 12). The [Action] / [Reaction] spells p can pay are tried in the showdown, each on every unit there: the
    attack is only a suicide when none of them saves it (holding any trick used to excuse every attack: Lillia sent
    Sprites to die while holding Defy or Consult the Past)."""
    to = a.to and a.to.bf
    if to is None or not G.idx(s.bfs, to):
        return False
    foes = [u for u in s.bfs[to].units[other(p)] if G.cd(s, u).type == 'Unit']
    if not foes:
        return False
    alive = lambda st, iid: bool(G.find(st, iid)) and G.find(st, iid).zone == 'bf'  # noqa: E731

    def fight(trick=None, tg=None):
        t = clone(s)
        b = O(a)
        b.seat = b.p = p
        if G.apply(t, b):
            return None
        for c, at in _units(t, p):  # the whole attack: the others that can still join
            if at != to and not c.ex and c.noMove != t.turn and t.showdown and t.showdown.bf == to:
                G.apply(t, O(type='move', iid=c.iid, to=O(bf=to, side=p), seat=p, p=p))
        if trick:
            if G.apply(t, O(type='play', iid=trick, targets=[tg] if tg else [], seat=p, p=p)):
                return None
            _settle(t, p)
        _through(t, p, end_turn=False)
        return t

    def lost(t):
        return not alive(t, a.iid) and not any(not alive(t, u.iid) for u in foes) and not (t.bfs[to].ctrl == p and s.bfs[to].ctrl != p)
    rng = G.RNG[0]
    try:
        G.RNG[0] = random.Random(1).random
        t = fight()
        if t is None or not lost(t):
            return False
        pl = s.players[p]
        tricks = {}
        for c in pl.zones.hand:
            d = G.cd(s, c)
            k = R.kw(d.text)
            if d.type == 'Spell' and (k.action or k.reaction) and d.name not in tricks and R.planCost(G.runesOf(s, p), G.poolFor(s, p, d.type), R.cardCost(d)):
                tricks[d.name] = c.iid
        there = [u.iid for u in foes] + [a.iid] + [u.iid for u in s.bfs[to].units[p] if G.cd(s, u).type == 'Unit']
        for iid in tricks.values():
            for tg in [None] + there:
                r = fight(iid, tg)
                if r is not None and not lost(r):
                    return False
        return True
    except Exception:
        return False
    finally:
        G.RNG[0] = rng


def _early_equip(s, p, a):
    """Equipping a unit that cannot fight this turn (just arrived, exhausted, or nowhere to go): the opponent can kill
    or bounce it before it ever uses the gear, and the equip cost is lost. Gear goes on right before an attack."""
    f = G.find(s, a.unit)
    if not f or f.c.ex or s.active != p or f.c.noMove == s.turn:
        return True
    here = f.bf if f.zone == 'bf' else None
    return not any(i != here and b.ctrl != p for i, b in enumerate(s.bfs))


def _bounce_only(d):
    fx = R.playFx(d)
    return bool(fx) and all(e.kind == 'target' and e.op == 'hand' for e in fx)


def _recall_only(d):
    fx = R.playFx(d)
    return bool(fx) and all(e.kind == 'target' and e.op == 'recall' and e.side == 'enemy' for e in fx)


def _opens_conquest(s, p, a):
    """Charm / Isolate sending an enemy unit back to base is worth it only when that empties a battlefield p can take
    this turn (a unit already there, or a ready one that can still move there); otherwise the unit just walks back
    and the AI should fight it instead."""
    op = other(p)
    tg = [i for i in (a.targets or []) if isinstance(i, str)]
    movers = [c for c, _ in _units(s, p) if not c.ex and c.noMove != s.turn]
    for i, b in enumerate(s.bfs):
        foes = [u for u in b.units[op] if G.cd(s, u).type == 'Unit']
        if len(foes) != 1 or (tg and foes[0].iid not in tg):
            continue
        if any(G.cd(s, u).type == 'Unit' for u in b.units[p]) or (s.active == p and movers and not AI.noUnitsHere(s, i)):
            return True
    return False


def pointless(s, p, a, legacy=False):
    """An action a human player would not take: a spell that changes nothing that matters once it has resolved (a
    counter with no spell to counter, a buff with no unit), an [Action] / [Reaction] spell whose effect is gone by the
    end of the turn (Punch First or Switcheroo that changes no combat: it waits for the showdown), a proactive bounce
    with no attack to follow (Gust), a move that only feeds a unit to a bigger one, an equip on a unit that cannot
    fight this turn. Passes, unit plays and prompt answers are never pointless."""
    if a.type == 'move' and not legacy:
        return _suicide(s, p, a) or (a.to and a.to.bf is not None and AI.breachBait(s, p, a.to.bf))
    if a.type == 'equip' and not legacy:
        return _early_equip(s, p, a)
    if a.type != 'play':  # abilities often only make energy for the next play: never judged on their own
        return False
    f = G.find(s, a.iid)
    if not f or not f.c or G.cd(s, f.c).type != 'Spell':
        return False
    d = G.cd(s, f.c)
    if a.targets and not legacy:  # a harmful effect aimed at its own unit (Stupefy on its attacking Sprite, for the draw)
        tfx = [e for e in R.playFx(d, O(hand=f.zone == 'hand')) if e.kind == 'target']
        for e, iid in zip(tfx, a.targets):
            u = G.find(s, iid)
            harm = e.op in AI._HARM_OPS or (e.op == 'might' and AI.lt0(e.n))
            if harm and e.side != 'friendly' and u and u.p == p and G.cd(s, u.c).type == 'Unit':
                return True
    t = clone(s)
    rng = G.RNG[0]
    G.RNG[0] = random.Random(1).random
    try:
        before = _board(s, p, a.iid)
        b = O(a)
        b.seat = b.p = p
        if G.apply(t, b):
            return False
        _settle(t, p)
        after = _board(t, p, a.iid)
    except Exception:
        return False
    finally:
        G.RNG[0] = rng
    if before == after:
        return True
    if legacy:  # the 12 Dec 2026 Pro: only "changes nothing at all" (benchmark of the old generation)
        return False
    k = R.kw(d.text)
    if not s.chain and not s.showdown and _recall_only(d) and not _opens_conquest(s, p, a):
        return True  # an enemy unit sent home with no battlefield to take: it walks back next turn
    if not (k.action or k.reaction or f.zone == 'hidden'):
        return False  # main-phase spells: damage before an attack is a plan
    proactive = not s.chain and not s.showdown
    if proactive and _bounce_only(d) and not (s.active == p and any(not c.ex and c.noMove != s.turn for c, _ in _units(s, p))):
        return True
    try:
        r = _trial(s, p, a)
    except Exception:
        return False
    return bool(r) and _board(r[0], p, a.iid) == _board(r[1], p, a.iid)


_QUICK = ('reaction', 'action', 'ambush', 'hidden')


def idle_end(s, p, a):
    """The turn ends while a human would still act: units in base that together outmatch the enemy units of a battlefield
    attack them; then, with energy left, a unit or gear in hand it could pay is played (the most expensive first) unless
    that money is kept for a [Reaction] it could no longer afford on the opponent's turn. Returns the action to take
    instead of the end of turn, else a. Cards with [Ambush] / [Hidden] / [Action] / [Reaction] wait on purpose."""
    sd = s.showdown
    if a is not None and a.type == 'pass' and sd and sd.fresh and sd.att == p and s.active == p and not s.chain and not s.pending:
        # the attack opened by the first mover: the others join while the attackers are still short
        hp = lambda us: sum(G.hp(s, u) for u in us if G.cd(s, u).type == 'Unit')  # noqa: E731
        short = hp(s.bfs[sd.bf].units[other(p)]) - hp(s.bfs[sd.bf].units[p])
        if short >= 0:
            join = sorted((x for x in legal(s, p) if x.type == 'move' and x.to and x.to.bf == sd.bf), key=lambda x: -G.hp(s, G.find(s, x.iid).c))
            if join and sum(G.hp(s, G.find(s, x.iid).c) for x in join) > short:
                return join[0]
        return a
    if a is None or a.type != 'endTurn' or s.active != p or s.stage != 'main' or s.chain or s.showdown or s.pending:
        return a
    acts = legal(s, p)
    hand = {c.iid: c for c in s.players[p].zones.hand}

    def quick(c):
        k = R.kw(G.cd(s, c).text)
        return any(k.get(x) for x in _QUICK)
    # a unit waiting in base that beats every enemy unit of a battlefield on its own: it goes and kills them
    op = other(p)
    for i, b in enumerate(s.bfs):
        foes = [u for u in b.units[op] if G.cd(s, u).type == 'Unit']
        if not foes:  # (a 0 Might Scuttle Crab is still a unit to kill)
            continue
        need = sum(G.hp(s, u) for u in foes)
        movers = sorted((x for x in acts if x.type == 'move' and x.to and x.to.bf == i and G.find(s, x.iid) and G.find(s, x.iid).zone == 'base'),
                        key=lambda x: -G.hp(s, G.find(s, x.iid).c))
        # together they outmatch the defenders: the strongest goes first, the others join the showdown it opens
        if movers and sum(G.hp(s, G.find(s, x.iid).c) for x in movers) > need and not _suicide(s, p, movers[0]) and not AI.breachBait(s, p, i):
            return movers[0]
    devs = [x for x in acts if x.type == 'play' and x.iid in hand and G.cd(s, hand[x.iid]).type in ('Unit', 'Gear') and not quick(hand[x.iid])]
    if not devs:
        return a
    def payable(st):  # the quick cards its runes still pay on the opponent's turn (the floating pool is gone by then)
        return {c.iid for c in st.players[p].zones.hand if quick(c) and R.planCost(G.runesOf(st, p), G.new_pool(), R.cardCost(G.cd(st, c)))}
    keep = payable(s)
    rng = G.RNG[0]
    G.RNG[0] = random.Random(3).random
    try:
        for d in sorted(devs, key=lambda x: -(G.cd(s, hand[x.iid]).energy or 0)):
            t = clone(s)
            b = O(d)
            b.seat = b.p = p
            if G.apply(t, b):
                continue
            _settle(t, p)
            if not keep or keep & payable(t):  # one reaction still payable is enough (a hand of reactions kept every gear in hand)
                return d
    except Exception:
        return a
    finally:
        G.RNG[0] = rng
    return a


def useful(s, p, acts, legacy=False):
    """acts minus the pointless spells / abilities (all of them when every action would be pointless)."""
    keep = [a for a in acts if not pointless(s, p, a, legacy)]
    return keep or acts


def declare_targets(agent, s, p, a):
    """A spell cast without targets gets them declared up front, like a human player does (the opponent then sees the
    arrows while the spell is on the stack): the cast is tried on a copy, the agent answers the spell's 'target'
    prompts there, and the units it picked become the play's targets. The play is returned unchanged when the spell
    asks no target, or when the engine refuses the declared ones; None when every target it finds makes the spell
    pointless (Cleave on a unit that does not attack, Charm with no battlefield to take)."""
    if a is None or a.type != 'play' or a.targets:
        return a
    f = G.find(s, a.iid)
    if not f or not f.c or G.cd(s, f.c).type != 'Spell':
        return a
    rng = G.RNG[0]
    G.RNG[0] = random.Random(2).random
    picks, first = [], None
    try:
        c = clone(s)
        b = O(a)
        b.seat = b.p = p
        if G.apply(c, b):
            return a
        for _ in range(60):
            q = c.pending
            mine = q and q.kind == 'target' and q.to == p and q.card == G.cd(s, f.c).name  # targets asked as it resolves (off the chain)
            if c.winner or not (mine or any(x.iid == a.iid for x in c.chain or [])):
                break
            q = c.pending
            if q:
                if q.to != p or q.kind != 'target':
                    break  # another kind of choice first (modes, costs...): leave the targets to the prompt
                if first is None:
                    first = candidates(c, p)  # the other answers to the first target prompt
                r = agent.act(c, p)
                if not r:
                    break
                picks += list(r.iids or [])
                r.seat = r.p = p
                if G.apply(c, r):
                    break
            else:
                who = actors(c)
                if not who:
                    break
                for x in candidates(c, who[0]):  # pass / resolve until the spell resolves
                    x.seat = x.p = who[0]
                    if x.type in ('chainPass', 'chainResolve', 'pass') and not G.apply(c, x):
                        break
                else:
                    break
            del c.history[:]
    except Exception:
        return a
    finally:
        G.RNG[0] = rng
    # one pick per target the card names: a prompt answered at cast and again as it resolves must not add a second
    # target (Hunker Down showed two arrows: ['c114', 'c114'])
    picks = picks[:max(1, sum(1 for e in R.playFx(G.cd(s, f.c), O(hand=f.zone == 'hand')) if e.kind == 'target'))]
    if not picks:
        return a
    t = O(a, targets=picks)
    t.seat = t.p = p
    if refused(s, t):
        return a
    if pointless(s, p, t) and not pointless(s, p, a):  # the search played it for another target (Cleave on a unit that does not attack)
        for x in first or []:
            u = O(a, targets=list(x.iids or []) + picks[1:])
            u.seat = u.p = p
            if x.iids and not refused(s, u) and not pointless(s, p, u):
                return u
        return None  # no target makes it worth casting: the caller drops the spell (act_declared)
    return t


def act_declared(agent, targeter, s, p):
    """The agent's action, a spell's targets declared up front (declare_targets). A spell whose only targets make it
    pointless is dropped: the agent chooses again without it (SearchAgent.ban)."""
    a = agent.act(s, p)
    if a is None or a.type != 'play' or s.pending:
        return a
    t = declare_targets(targeter, s, p, a)
    if t is not None:
        return t
    agent.ban = {a.iid}
    try:
        b = agent.act(s, p)
    finally:
        agent.ban = set()
    if b is None or b.type != 'play':
        return b
    if b.iid == a.iid:  # an agent without ban (NetAgent): the spell stays, its targets chosen as it resolves
        return a
    return declare_targets(targeter, s, p, b) or b
