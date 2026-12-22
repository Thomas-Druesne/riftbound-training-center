"""Port of ai.js: the heuristic AI. Line-for-line transliteration (same names, same order of operations, same random
draws) so that, given the same state and the same Math.random stream, it picks the same action as ai.js
(checked by engine/parity/record_bot.js + replay_bot.py).

Engine profiles: normal (greedy, sound trades), hard (exhaustive search of attacks, optimal spending), pro (hard + a
look-ahead played out on guessed copies of the game). Menu levels map onto them: easy -> normal, normal -> hard,
hard -> pro (PROFILE). The 'easy' engine profile of ai.js (random, no longer offered by any menu level) is not ported.

Module state mirrors ai.js: PLAN / SIM / ACTIVE / CUR and the pro's caches (reset() clears them, like a fresh require).
"""
import json
import math
import os
import re
import time

from . import game as G
from . import rules as R
from .jsobj import O, jsort, truthy as T, uniq, at as idx, jre, S
from .game import inc, index_of, find_index, other

INF = float('inf')
NAN = float('nan')
PROFILE = {'easy': 'normal', 'normal': 'hard', 'hard': 'pro'}

# Pro look-ahead budget (ai.js: PRO_MS, PRO_MIN, PRO_MAX). PRO_ROUNDS > 0: exactly that many rounds, no clock
# (deterministic, for the parity check).
PRO_MS = float(os.environ.get('PRO_MS') or 0) or 1200
PRO_MIN, PRO_MAX = 8, 48
PRO_ROUNDS = int(os.environ.get('PRO_ROUNDS') or 0)


def hardish(l):
    return l == 'hard' or l == 'pro'


def noUnitsHere(s, i):
    b = idx(s.bfs, i)
    return bool(b and b.card and G.cd(s, b.card).name == 'Rockfall Path')


def breachBait(s, me, i):
    """A Rockfall Path I already hold, with no enemy there: a unit sent there gains nothing, and Temporal Breach would
    banish it for good (it can't be played back there). Judged while the opponent's deck still has a Breach out of its
    trash and banishment."""
    b = idx(s.bfs, i)
    if not noUnitsHere(s, i) or b.ctrl != me or any(isUnit(s, u) for u in b.units[other(me)]):
        return False
    op = other(me)
    z = s.players[op].zones
    live = [c for k in ('main', 'hand') for c in z[k]] + [c for bb in s.bfs for c in (bb.hidden or []) if c.owner == op]
    return any(G.cd(s, c).name == 'Temporal Breach' for c in live)


# ---- weights ----
DEF0 = dict(ev_might=0.6, ev_units=0.3, ev_ctrl=1.5, ev_drew=0.8, st_near=2, st_ctrl=2.5, st_might=0.6, st_hand=0.8, st_runes=0.3,
            uv_kw=1.2, uv_tank=1, uv_gank=0.5, bv_gank=0.6, uv_champ=1, uv_ready=0.8, uv_adv=1.5, marginLethal=2.5)
DEF = {
    'normal': dict(DEF0, remPen=0.6, play=1.5, trap=0.5, margin=1, ab=0.8),
    'hard': dict(DEF0, remPen=0.6, play=1.2, trap=0.5, margin=1.5, ab=0.5),
    'pro': dict(DEF0, remPen=0.9, play=1, trap=1, margin=2, ab=0.4),
}
_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data')
TUNED = {}
for _p in ('hard', 'pro'):
    try:
        with open(os.path.join(_DATA, f'ai-weights-{_p}.json'), encoding='utf-8') as _f:
            TUNED[_p] = json.load(_f).get('weights') or {}
    except Exception:
        TUNED[_p] = {}

PLAN = O()
SIM = 0
ACTIVE = TUNED
CUR = 'hard'
_cache = O()  # proAttack / proMain / planTurn caches (function properties in ai.js)
_inner = [False]  # combatTrick.inner


def reset():
    """A fresh module state (ai.js required anew)."""
    global PLAN, SIM, ACTIVE, CUR
    PLAN, SIM, ACTIVE, CUR = O(), 0, TUNED, 'hard'
    _cache.clear()
    _inner[0] = False


def w(level, k):
    o = ACTIVE.get(level) if ACTIVE is not None else None
    if o and o.get(k) is not None:
        return o[k]
    return (DEF.get(level) or DEF['hard'])[k]


def ew(k):
    return w(CUR, k)


# ---- JS helpers ----
def isnum(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def lt0(x):
    return isnum(x) and x < 0


def nn(x):
    """A number in a JS comparison: 'srcMight' and other strings become NaN."""
    return x if isnum(x) else NAN


def jn(x):
    """Number(x) in arithmetic: booleans 0/1, undefined NaN."""
    if x is None:
        return NAN
    if x is True:
        return 1
    if x is False:
        return 0
    return x


def jor(a, b):
    """a || b for numbers (comparators)."""
    return a if (a == a and a != 0) else b


def jplus(x):
    """(+x || 0)"""
    if isinstance(x, bool):
        return 1 if x else 0
    if isnum(x):
        return x if x == x else 0
    try:
        v = float(str(x).strip()) if x is not None and str(x).strip() != '' else (0 if x is not None else NAN)
    except ValueError:
        return 0
    return v if v == v and v else 0


def pp(x):
    """++x (undefined -> NaN)"""
    return x + 1 if isnum(x) else NAN


def jsum(xs):
    t = 0
    for x in xs:
        t = t + x
    return t


def srt(arr, cmp):
    """Array.prototype.sort(cmp) as V8 does it, also when cmp is inconsistent (a NaN value compares as 0 both ways):
    arrays of up to 7 items get a plain binary insertion sort, longer ones TimSort (what Python's own sort does)."""
    if len(arr) > 7:
        return jsort(arr, cmp)
    for i in range(1, len(arr)):
        piv, lo, hi = arr[i], 0, i
        while lo < hi:
            mid = (lo + hi) >> 1
            r = cmp(piv, arr[mid])
            if r == r and r is not None and r < 0:
                hi = mid
            else:
                lo = mid + 1
        arr[lo + 1:i + 1] = arr[lo:i]
        arr[lo] = piv
    return arr


def first(arr):
    return arr[0] if arr else None


def jfind(arr, f):
    for x in arr:
        if f(x):
            return x
    return None


def oget(o, k):
    return o.get(k) if o else None


_PRIM = (str, int, float, bool, type(None))


def sclone(x, skip=None):
    """structuredClone: deep copy keeping shared references. skip: top-level keys shared, not copied."""
    memo = {}

    def c(v):
        t = type(v)
        if t is O or t is dict:
            r = memo.get(id(v))
            if r is not None:
                return r
            n = O() if t is O else {}
            memo[id(v)] = n
            for k, y in v.items():
                n[k] = y if type(y) in _PRIM else c(y)
            return n
        if t is list:
            r = memo.get(id(v))
            if r is not None:
                return r
            n = []
            memo[id(v)] = n
            for y in v:
                n.append(y if type(y) in _PRIM else c(y))
            return n
        if t is set:
            return set(v)
        return v
    if skip and type(x) in (O, dict):
        n = O()
        for k, y in x.items():
            n[k] = y if (k in skip or type(y) in _PRIM) else c(y)
        return n
    return c(x)


def rnd(n):
    return math.floor(G.jsrandom() * n)


def jkey(o):
    """JSON.stringify of a flat object (a None value is a JS null and stays: undefined keys are absent; integral floats as integers)."""
    return tuple((k, int(v) if isinstance(v, float) and v.is_integer() else v) for k, v in o.items())


def mkey(moves):
    return tuple((mv.iid, mv.to) for mv in moves)


# ---------------- board model for simulation ----------------
def unitOf(s, c, side):
    k = G.kwOf(s, c)
    return O({'iid': c.iid, 'side': side, 'm': G.hp(s, c), 'as': k.assault + (c.ta or 0), 'sh': k.shield + (c.ts or 0),
              'tank': k.tank or bool(c.tt), 'backline': k.backline, 'ready': (not c.ex) and c.noMove != s.turn,
              'stun': bool(c.st), 'dmg': c.dmg or 0, 'gank': bool(k.ganking or c.tg)})


def isUnit(s, c):
    return G.cd(s, c).type == 'Unit'


def model(s, me):
    op = other(me)
    m = O(me=me, op=op, win=s.winScore, score=O(), base=O(), bfs=[], sc=O(), drew=O({me: 0, op: 0}))
    for p in (me, op):
        m.score[p] = s.players[p].score
        m.sc[p] = list((s.scored or O()).get(p) or []) if s.active == p else []
        m.base[p] = [unitOf(s, c, p) for c in s.players[p].zones.base if isUnit(s, c)]
    m.bfs = [O(ctrl=b.ctrl, u=O({me: [unitOf(s, c, me) for c in b.units[me]], op: [unitOf(s, c, op) for c in b.units[op]]})) for b in s.bfs]
    return m


def score(m, side, i):
    sc = m.sc.get(side)
    if sc is None:
        sc = m.sc[side] = []
    if i in sc:
        return
    sc.append(i)
    if m.score[side] >= m.win - 1 and not all(k in sc for k in range(len(m.bfs))):
        m.drew[side] = (m.drew.get(side) or 0) + 1
    else:
        m.score[side] += 1


def hpA(u):
    return max(0, u.m + u['as'])


def hpD(u):
    return max(0, u.m + u.sh)


def allUnits(m, p):
    return [*m.base[p], *[u for b in m.bfs for u in b.u[p]]]


def mightOf(m, p):
    return jsum(u.m for u in allUnits(m, p))


# rules.js combat with JS (left-to-right) sums: Python 3.12 sum() of floats is compensated
def _lethal(u, hp):
    return max(1, hp(u))


def _assign(dmg, units, hp):
    def rank(u):
        return 0 if u.tank else 2 if u.backline else 1
    order = srt(list(units), lambda a, b: jor(rank(a) - rank(b), jor(1e3 - 1e3, (_lethal(a, hp) - a.dmg) - (_lethal(b, hp) - b.dmg))))
    for u in order:
        if dmg <= 0:
            break
        need = _lethal(u, hp) - u.dmg
        if need <= 0:
            continue
        give = min(dmg, need)
        u.dmg += give
        dmg -= give


def combat(A, D, hpA_, hpD_):
    dA = jsum(hpA_(u) for u in A if not u.stun)
    dD = jsum(hpD_(u) for u in D if not u.stun)
    _assign(dA, D, hpD_)
    _assign(dD, A, hpA_)
    return O(deadA=[u for u in A if u.dmg >= _lethal(u, hpA_)], deadD=[u for u in D if u.dmg >= _lethal(u, hpD_)])


# combat tricks I can cast in a showdown this turn (Action / Reaction spells I can pay now), as model effects
def trickList(s, me):
    z = s.players[me].zones
    runes = G.runesOf(s, me)
    pool = s.players[me].pool
    out = []
    for c in z.hand:
        d = G.cd(s, c)
        k = R.kw(d.text)
        if d.type != 'Spell' or not (k.action or k.reaction) or not R.planCost(runes, pool, R.cardCost(d)):
            continue
        t = jfind(R.playFx(d), lambda e: e.kind == 'target')
        if t is None:
            continue
        cost = (d.energy or 0) + (d.power or 0)
        if t.op == 'double' or ((t.op == 'might' or t.op == 'assault') and isnum(t.n) and t.n > 0 and t.side != 'enemy'):
            out.append(O(k='buff', n='x2' if t.op == 'double' else t.n, cost=cost))
        elif t.op == 'might' and isnum(t.n) and t.n < 0:
            out.append(O(k='shrink', n=-t.n, cost=cost))
        elif t.side != 'friendly' and t.op in ('dmg', 'kill', 'stun'):
            out.append(O(k=t.op, n=t.n if isnum(t.n) else 0, max=t.max, cost=cost))
    return out


def applyTrick(b, att, def_, tr):
    mine = srt([u for u in b.u[att] if not u.stun], lambda x, y: hpA(y) - hpA(x))
    foes = srt(list(b.u[def_]), lambda x, y: hpD(y) - hpD(x))
    if tr.k == 'buff':
        u = first(mine)
        if u is None:
            return False
        if tr.n == 'x2':
            u.m *= 2
        else:
            u['as'] += tr.n
        return True
    if tr.k == 'shrink':
        u = first(foes)
        if u is None:
            return False
        u.m = max(0, u.m - tr.n)
        return True
    if tr.k == 'stun':
        u = jfind(foes, lambda x: not x.stun)
        if u is None:
            return False
        u.stun = True
        return True
    u = jfind(foes, lambda x: (tr.max is None or x.m <= tr.max) if tr.k == 'kill' else max(1, x.m) - x.dmg <= tr.n)
    if u is None:
        return False
    b.u[def_].pop(index_of(b.u[def_], u))
    return True


def _common(lst):
    count, objs, n = {}, {}, 0
    for t in lst:
        if t is not None:
            n += 1
            key = jkey(t)
            count[key] = count.get(key, 0) + 1
            objs.setdefault(key, t)
    if not n:
        return None
    best = None
    for key in count:
        if best is None or count[key] > count[best]:
            best = key
    return O(n=n, tr=O(objs[best]))


# The trick I should expect from the opponent when I attack them (see ai.js oppTrick).
def oppTrick(s, me):
    op = other(me)
    z = s.players[op].zones
    ready = len([r for r in G.runesOf(s, op) if not r.ex])
    total = len(G.runesOf(s, op)) + 1

    def kind(c, lim=None, free=False):
        if lim is None:
            lim = ready
        d = G.cd(s, c)
        k = R.kw(d.text)
        if d.type != 'Spell' or not (k.action or k.reaction or free) or (d.energy or 0) + (d.power or 0) > lim:
            return None
        t = jfind(R.playFx(d), lambda e: e.kind == 'target')
        if t is None:
            return None
        if t.op == 'double':
            return O(k='buff', n='x2')
        if (t.op == 'might' or t.op == 'shield') and isnum(t.n) and t.n > 0 and t.side != 'enemy':
            return O(k='buff', n=t.n)
        if t.op == 'might' and isnum(t.n) and t.n < 0:
            return O(k='shrink', n=-t.n)
        if t.side != 'friendly' and t.op in ('dmg', 'kill', 'stun'):
            o = O(k=t.op, n=t.n if isnum(t.n) else 0)
            if 'max' in t:  # max: null (kept by JSON.stringify) and an absent max (dropped) are two different tricks
                o['max'] = t['max']
            return o
        return None
    shown = [x for x in (kind(c) for c in z.hand if c.rev) if x is not None]
    pool = [*[c for c in z.hand if not c.rev], *z.main]
    k = len([c for c in z.hand if not c.rev])
    hidKinds = [O(k='unit', n=G.cd(s, c).might or 0) if G.cd(s, c).type == 'Unit' else kind(c, INF, True) for c in pool if R.kw(G.cd(s, c).text).hidden]
    hc = _common(hidKinds)
    hid = O()
    if hc:
        for i, b in enumerate(s.bfs):
            if any(c.owner == op and s.turn > (c.hidT or 0) for c in (b.hidden or [])):
                hid[i] = O(p=hc.n / len(hidKinds), tr=hc.tr)
    all_ = _common([kind(c) for c in pool])
    nxt = _common([kind(c, total) for c in pool])
    base = O(p=1, tr=shown[0]) if shown else (O(p=1 - (1 - all_.n / len(pool)) ** k, tr=all_.tr) if all_ and k else None)
    rep = O(p=1 - (1 - nxt.n / len(pool)) ** k, tr=nxt.tr) if nxt and k else None
    if base or rep or len(hid):
        return O(base or O(p=0, tr=None), hid=hid, rep=rep)
    return None


# What the opponent's hand adds to their attack next turn (all their runes ready).
def oppBoost(s, me):
    op = other(me)
    z = s.players[op].zones
    runes = len(G.runesOf(s, op)) + 1

    def val(c):
        d = G.cd(s, c)
        k = R.kw(d.text)
        cost = (d.energy or 0) + (d.power or 0)
        if d.type == 'Unit':
            return O(v=d.might, cost=cost + (2 if k.accelerate else 0)) if ((k.accelerate or R.entersReady(d)) and d.might and cost + (2 if k.accelerate else 0) <= runes) else None
        if d.type != 'Spell' or cost > runes:
            return None
        e = jfind(R.playFx(d), lambda x: x.kind == 'target')
        n = e.n if e and isnum(e.n) else 0
        if not e:
            return None
        v = (4 if e.op == 'double' else n if (e.op in ('might', 'assault', 'shield') and n > 0 and e.side != 'enemy') else -n if (e.op == 'might' and n < 0)
             else 0 if e.side == 'friendly' else min(n, 5) if e.op == 'dmg' else 4 if e.op == 'kill' else 3 if e.op == 'stun' else 0)
        return O(v=v, cost=max(1, cost)) if v > 0 else None
    shown = [c for c in z.hand if c.rev]
    pool = [*[c for c in z.hand if not c.rev], *z.main]
    k = len(z.hand) - len(shown)
    left, v, n = runes, 0, 0
    for x in srt([y for y in map(val, shown) if y is not None], lambda a, b: b.v / b.cost - a.v / a.cost):
        if x.cost <= left:
            left -= x.cost
            v += x.v
            n += 1
    lst = [y for y in map(val, pool) if y is not None]
    if lst and k and left > 0:
        mv = jsum(x.v for x in lst) / len(lst)
        mc = jsum(x.cost for x in lst) / len(lst)
        cnt = min(k * len(lst) / len(pool), left / mc)
        v += cnt * mv
        n += cnt
    return O(v=0.8 * v, n=n) if v >= 1 else None


def applyDefTrick(b, att, def_, tr):
    mine = srt([u for u in b.u[att] if not u.stun], lambda x, y: hpA(y) - hpA(x))
    foes = srt(list(b.u[def_]), lambda x, y: hpD(y) - hpD(x))
    if tr.k == 'unit':
        b.u[def_].append(O({'iid': 'hid', 'side': def_, 'm': tr.n, 'as': 0, 'sh': 0, 'ready': False, 'stun': False, 'dmg': 0}))
        return
    if tr.k == 'buff':
        u = first(foes)
        if u is not None:
            if tr.n == 'x2':
                u.m *= 2
            else:
                u.m += tr.n
        return
    if tr.k == 'shrink':
        if mine:
            mine[0].m = max(0, mine[0].m - tr.n)
        return
    if tr.k == 'stun':
        if mine:
            mine[0].stun = True
        return
    u = jfind(mine, lambda x: (tr.max is None or x.m <= tr.max) if tr.k == 'kill' else max(1, x.m) - x.dmg <= tr.n)
    if u is not None:
        b.u[att].pop(index_of(b.u[att], u))


def simFight(m, i, att):
    if m.oppTr and att == m.me and not m.oppTrUsed and (m.oppTrAt is None or m.oppTrAt == i):
        m.oppTrUsed = True
        applyDefTrick(m.bfs[i], att, other(att), m.oppTr)
    if m.boost and att == m.op and not m.boostUsed and len(m.bfs[i].u[m.me]):
        u = first(srt(list(m.bfs[i].u[att]), lambda x, y: hpA(y) - hpA(x)))
        if u is not None:
            m.boostUsed = True
            u.m += m.boost.v
    if m.repTr and att == m.op and not m.repTrUsed and len(m.bfs[i].u[m.me]):
        m.repTrUsed = True
        if m.repTr.k != 'unit':
            applyTrick(m.bfs[i], att, other(att), m.repTr)
    if m.tricks and att == m.me and not m.trickUsed:  # try my best trick in this fight
        plain = sclone(m)
        plain.tricks = None
        simFightRaw(plain, i, att)
        best = None
        for tr in m.tricks:
            t = sclone(m)
            t.tricks = None
            if not applyTrick(t.bfs[i], att, other(att), tr):
                continue
            simFightRaw(t, i, att)
            won = t.bfs[i].ctrl == att and plain.bfs[i].ctrl != att
            kept = len(t.bfs[i].u[att]) + len(t.base[att]) - len(plain.bfs[i].u[att]) - len(plain.base[att])
            v = (10 if won else 0) + kept * 2 - tr.cost * 0.3
            if v > 0.5 and (best is None or v > best.v):
                best = O(v=v, tr=tr)
        if best is not None:
            m.trickUsed = True
            applyTrick(m.bfs[i], att, other(att), best.tr)
    return simFightRaw(m, i, att)


def simFightRaw(m, i, att):
    b = m.bfs[i]
    def_ = other(att)
    r = combat(b.u[att], b.u[def_], hpA, hpD)
    b.u[att] = [u for u in b.u[att] if not inc(r.deadA, u)]
    b.u[def_] = [u for u in b.u[def_] if not inc(r.deadD, u)]
    if len(b.u[att]) and not len(b.u[def_]):
        b.ctrl = att
        score(m, att, i)
    elif len(b.u[att]):
        m.base[att].extend(b.u[att])
        del b.u[att][:]
        b.ctrl = def_
    else:
        b.ctrl = def_ if len(b.u[def_]) else None


# moves: [{iid, to: bfIndex | 'base'}] from base, or from a battlefield ([Ganking], or back to base)
def applyMoves(m, side, moves):
    hit = []
    for mv in moves:
        i = find_index(m.base[side], lambda u: u.iid == mv.iid)
        if i >= 0:
            frm = m.base[side]
        else:
            b = jfind(m.bfs, lambda b: any(u.iid == mv.iid for u in b.u[side]))
            frm = b.u[side] if b is not None else []
        k = find_index(frm, lambda u: u.iid == mv.iid)
        if k < 0:
            continue
        u = frm.pop(k)
        u.ready = False
        if mv.to == 'base':
            m.base[side].append(u)
            continue
        m.bfs[mv.to].u[side].append(u)
        if mv.to not in hit:
            hit.append(mv.to)
    for b in m.bfs:
        if b.ctrl == side and not len(b.u[side]):
            b.ctrl = None
    for i in hit:
        b = m.bfs[i]
        if len(b.u[other(side)]):
            simFight(m, i, side)
        elif b.ctrl != side:
            b.ctrl = side
            score(m, side, i)


# Greedy attack: smallest strongest-first group that wins each contested battlefield, then grab empty ones.
def greedyAttack(m, side):
    enemy = other(side)
    moves = []
    avail = srt([u for u in m.base[side] if u.ready and u.m > 0], lambda a, b: hpA(b) - hpA(a))
    order = srt(list(range(len(m.bfs))), lambda a, b: int(m.bfs[b].ctrl == enemy) - int(m.bfs[a].ctrl == enemy))
    for i in order:
        if not len(m.bfs[i].u[enemy]):
            continue
        for k in range(1, len(avail) + 1):
            grp = avail[:k]
            t = sclone(m)
            applyMoves(t, side, [O(iid=u.iid, to=i) for u in grp])
            if t.bfs[i].ctrl == side and (t.score[side] > m.score[side] or t.drew[side] > m.drew[side]):
                moves.extend(O(iid=u.iid, to=i) for u in grp)
                avail = avail[k:]
                break
    for i in order:
        b = m.bfs[i]
        if not len(b.u[enemy]) and b.ctrl != side and not len(b.u[side]) and len(avail):
            moves.append(O(iid=avail.pop().iid, to=i))
    return moves


# Position value for `me` after my turn, looking one turn ahead (opponent holds + best greedy reply, then my hold).
def evaluate(m, me):
    r = m.risk.rep if m.risk else None
    if not r or m.repTr or m.boost:
        return evaluate0(m, me)
    t = sclone(m)
    t.repTr = r.tr
    return (1 - r.p) * evaluate0(m, me) + r.p * evaluate0(t, me)


def evaluate0(m, me):
    op = other(me)
    if m.score[me] >= m.win:
        return 1e6 + m.score[me]
    t = sclone(m)
    for p in (me, op):
        for u in allUnits(t, p):
            u.dmg = 0
            u.stun = False
            if p == op:
                u.ready = True
    t.sc[op] = []
    for i, b in enumerate(t.bfs):
        if b.ctrl == op:
            t.score[op] += 1
            t.sc[op].append(i)

    def lost(u):
        return (-1e6 + 10 * u.score[me] + ew('ev_might') * (mightOf(u, me) - mightOf(u, op)) + ew('ev_units') * (len(allUnits(u, me)) - len(allUnits(u, op)))
                + 3 * len([b for b in u.bfs if b.ctrl == me]))
    if t.score[op] >= t.win:
        return lost(t)
    if m.pro:  # the reply that hurts me most: greedy, all-in on one battlefield, or nothing
        replies = [greedyAttack(t, op), *[[O(iid=u.iid, to=i) for u in t.base[op] if u.ready and u.m > 0] for i in range(len(t.bfs))]]
        worst = None
        for r in replies:
            u = sclone(t)
            applyMoves(u, op, r)
            k = 10 * (u.score[op] - u.score[me]) + 0.6 * (mightOf(u, op) - mightOf(u, me)) + len([b for b in u.bfs if b.ctrl == op]) * 3
            if worst is None or k > worst.k:
                worst = O(k=k, u=u)
        t.update(worst.u)
    else:
        applyMoves(t, op, greedyAttack(t, op))
    if t.score[op] >= t.win:
        return lost(t)
    ctrl = 0
    for b in t.bfs:
        if b.ctrl == me:
            t.score[me] += 1
            ctrl += 1
        elif b.ctrl == op:
            ctrl -= 1
    return (10 * (t.score[me] - t.score[op]) + (400 if t.score[me] >= t.win else 0) + (1.2 * m.boost.n if t.boostUsed else 0) + ew('ev_might') * (mightOf(t, me) - mightOf(t, op))
            + ew('ev_units') * (len(allUnits(t, me)) - len(allUnits(t, op))) + ew('ev_ctrl') * ctrl + ew('ev_drew') * ((m.drew.get(me) or 0) - (t.drew.get(op) or 0)))


# Hard: try every assignment of up to 7 ready base units to {stay, battlefield 1..n}.
def searchAttack(m, me, top=None):
    movers = [*m.base[me], *[u for b in m.bfs for u in b.u[me] if (u.gank or m.retreat) and not len(b.u[m.op])]]
    movers = srt([u for u in movers if u.ready and u.m > 0], lambda a, b: hpA(b) - hpA(a))[:7]
    nb = len(m.bfs)
    opts = nb + 1
    at = [find_index(m.bfs, lambda x: inc(x.u[me], u)) for u in movers]

    def dest(k, o):
        if at[k] < 0:
            return o - 1
        if o - 1 == at[k]:
            return 'base' if m.retreat else None
        return o - 1 if movers[k].gank else None
    best = O(v=evaluate(m, me), moves=[])
    lst = [best]
    total = opts ** len(movers)
    for code in range(1, total):
        moves = []
        bad = False
        c = code
        for k in range(len(movers)):
            o = c % opts
            c = c // opts
            if not o:
                continue
            to = dest(k, o)
            if to is None:
                bad = True
                break
            moves.append(O(iid=movers[k].iid, to=to))
        if bad:
            continue
        t = sclone(m)
        applyMoves(t, me, moves)
        v = evaluate(t, me) - len(moves) * 0.01 + (4 * (t.score[me] - m.score[me]) if m.aggro else 0)
        if m.risk:
            x = O(p=m.risk.p, tr=m.risk.tr, at=None) if (m.risk.tr and any(mv.to != 'base' and len(m.bfs[mv.to].u[m.op]) for mv in moves)) else None
            for mv in moves:
                h = m.risk.hid.get(mv.to)
                if h and mv.to != 'base' and len(m.bfs[mv.to].u[m.op]) and (x is None or h.p > x.p):
                    x = O(h, at=mv.to)
            if x is not None:
                r = sclone(m)
                r.oppTr = x.tr
                r.oppTrAt = x.at
                applyMoves(r, me, moves)
                v = (1 - x.p) * v + x.p * (evaluate(r, me) - len(moves) * 0.01 + (4 * (r.score[me] - m.score[me]) if m.aggro else 0))
        if v > best.v:
            best = O(v=v, moves=moves)
        if top and (len(lst) < top or v > lst[-1].v):
            lst.append(O(v=v, moves=moves))
            srt(lst, lambda a, b: b.v - a.v)
            del lst[top:]
    return lst if top else best.moves


# ---------------- resources ----------------
def runePool(s, me):
    return [O(r) for r in G.runesOf(s, me)]


def spend(pool, plan):
    for r in pool:
        if r.iid in plan.ex:
            r.ex = True
    for id_ in plan.rc:
        G.splice(pool, find_index(pool, lambda r: r.iid == id_), 1)


def unitValue(d):
    k = R.kw(d.text)
    adv = 0
    for e in R.playFx(d):
        adv = adv + (e.n if e.kind == 'draw' else (e.n if e.who == 'opp' else -e.n) if e.kind == 'discard' else 2 if e.kind == 'sacrifice'
                     else 1 if (e.kind == 'target' and e.op in ('dmg', 'kill', 'stun')) else 0.6 * e.n if e.kind == 'token' else 0)
    return ((d.might or 0) + ew('uv_kw') * (k.assault + k.shield) + (ew('uv_tank') if k.tank else 0) + (ew('uv_gank') if k.ganking else 0) + ew('uv_adv') * adv
            + (ew('uv_champ') if d.supertype == 'Champion' else 0) + (ew('uv_ready') if R.entersReady(d) else 0) + 0.2)


# ---------------- phases ----------------
_AT_BF = jre(r"(if|while) I'm at a battlefield", 'i')


def phaseAttack(s, me, level):
    m = model(s, me)
    if PLAN.noAttack:
        moves = []
    else:
        m.pro = level == 'pro'
        if m.pro:
            m.retreat = True
            m.boost = oppBoost(s, me)
        m.aggro = bool(PLAN.aggro)
        if hardish(level) and not SIM:
            m.tricks = trickList(s, me)
        if hardish(level):
            m.risk = oppTrick(s, me)
        moves = proAttack(s, me, m) if (level == 'pro' and not SIM) else searchAttack(m, me)
    # units that only work at a battlefield go and hold a battlefield with no enemy units: one to conquer first, then mine
    # (never a Rockfall Path I hold while Temporal Breach can still come: it would banish the unit for good)
    safe = srt([i for i in range(len(s.bfs)) if not any(isUnit(s, u) for u in s.bfs[i].units[other(me)]) and not breachBait(s, me, i)],
               lambda a, b: int(s.bfs[a].ctrl == me) - int(s.bfs[b].ctrl == me))
    for u in s.players[me].zones.base:
        if not safe or u.ex or not isUnit(s, u) or any(mv.iid == u.iid for mv in moves) or not _AT_BF.search(G.cd(s, u).text or ''):
            continue
        moves = [*moves, O(iid=u.iid, to=safe[0])]
    return movesToActs(s, me, moves)


def movesToActs(s, me, moves):
    acts = []
    byBf = {}
    for mv in moves:
        if mv.to == 'base':
            if any(G.cd(s, u).name == 'Minotaur Reckoner' or (u.iid == mv.iid and G.cd(s, u).name == 'Determined Sentry') for p in ('p1', 'p2') for u in unitsAll(s, p)) or \
                    any(b.card and G.cd(s, b.card).name == "Vilemaw's Lair" and any(u.iid == mv.iid for u in b.units[me]) for b in s.bfs):
                continue  # units can't go back to base from there
            acts.append(O(type='move', iid=mv.iid, to=O(zone='base', p=me), quiet=True))
        else:
            byBf.setdefault(mv.to, []).append(mv.iid)

    def contested(i):
        return len(s.bfs[i].units[other(me)]) > 0
    order = srt(sorted(byBf.keys()), lambda a, b: int(contested(a)) - int(contested(b)))  # integer keys: ascending first
    fights = 0
    for i in order:
        if contested(i):
            fights += 1
            if fights > 1:
                break  # one showdown at a time: the attack phase runs again afterwards
        for iid in byBf[i]:
            acts.append(O(type='move', iid=iid, to=O(bf=i, side=me), quiet=True))
    return acts


# ---------------- card evaluation (normal / hard) ----------------
def unitsAll(s, p):
    return [c for c in [*s.players[p].zones.base, *[u for b in s.bfs for u in b.units[p]]] if isUnit(s, c)]


COMBAT_OPS = ('might', 'assault', 'shield', 'double', 'tank', 'blink', 'moveTo', 'mark', 'duel', 'stun', 'swap', 'setMight', 'kwTurn', 'swapPlaces', 'prevent', 'retreat')


def worth(s, c):
    f = G.find(s, c.iid)
    if not f:
        return 0
    v = G.hp(s, c) + 1
    if f.zone == 'bf':
        b = s.bfs[f.bf]
        if len(b.units[f.p]) == 1:
            v += 2.5
        if b.ctrl == f.p:
            v += 1
    if G.cd(s, c).type == 'Gear':
        v = 1.5 + (G.cd(s, c).might or 0)
    return v


def _sim():
    return O(dmg={}, gone=set(), mark=None)


def _scopy(x):
    return O(dmg=dict(x.dmg), gone=set(x.gone), mark=x.mark)


# value of one targeted effect on a unit outside combat (sim tracks damage already dealt / units already gone)
def tvMain(s, me, e, id_, sim):
    f = G.find(s, id_)
    if not f or id_ in sim.gone:
        return -0.2
    c = f.c
    sign = -1 if f.p == me else 1
    w_ = worth(s, c)
    left = G.lethal(s, c) - (c.dmg or 0) - (sim.dmg.get(id_) or 0)
    op_ = e.op
    if op_ in ('dmg', 'dmgSplash'):
        if nn(e.n) >= left:
            sim.gone.add(id_)
            return sign * w_
        sim.dmg[id_] = (sim.dmg.get(id_) or 0) + nn(e.n)
        return 0.04 * nn(e.n) if sign > 0 else -0.3 - 0.04 * nn(e.n)
    if op_ == 'kill':
        sim.gone.add(id_)
        return sign * w_
    if op_ == 'dame':
        return 0.2 * G.hp(s, c)
    if op_ == 'lacerate':
        if G.hp(s, c) <= 3:
            sim.gone.add(id_)
            return sign * w_
        return sign * 1 if c.emp else -0.3
    if op_ == 'hand':
        sim.gone.add(id_)
        return sign * w_ * (1 if (G.cd(s, c).supertype == 'Token' or (e.banishMax is not None and G.hp(s, c) <= e.banishMax)) else 0.6)
    if op_ == 'deck':
        sim.gone.add(id_)
        return sign * w_ * 0.9
    if op_ == 'recall':
        if f.zone != 'bf':
            return -0.3
        if sign < 0:
            return -(3 if len(s.bfs[f.bf].units[f.p]) == 1 else 0.8)
        if s.active != me or T(s.showdown):
            return -0.3
        left2 = jsum(G.hp(s, u) for u in s.bfs[f.bf].units[f.p] if u is not c and isUnit(s, u))
        mine = jsum(G.hp(s, u) for u in s.players[me].zones.base if isUnit(s, u) and not u.ex and u.noMove != s.turn)
        if mine <= left2:
            return -0.3
        m = model(s, me)
        b = m.bfs[f.bf]
        k = find_index(b.u[f.p], lambda u: u.iid == id_)
        if k < 0:
            return -0.3
        m.base[f.p].append(b.u[f.p].pop(k))
        return (1.5 if left2 else 3) if any(mv.to == f.bf for mv in searchAttack(m, me)) else -0.3
    if op_ == 'ready':
        return 1.5 if (sign < 0 and c.ex) else -0.2
    if op_ == 'attach':
        return 1 + G.hp(s, c) * 0.05 if sign < 0 else -1
    if op_ == 'stun':
        return sign * ((1 + 0.8 * G.hp(s, c)) if (T(s.showdown) and f.zone == 'bf' and f.bf == s.showdown.bf) else 0.3)
    if op_ == 'moveTo' and not T(s.showdown):
        m = model(s, me)
        op = other(me)
        at_ = f.bf if f.zone == 'bf' else None

        def take(t, p):
            frm = t.bfs[at_].u[p] if at_ is not None else t.base[p]
            k = find_index(frm, lambda u: u.iid == id_)
            return None if k < 0 else frm.pop(k)
        best = -0.2 if sign > 0 else 0
        for i, b in enumerate(m.bfs):
            if i == at_ or noUnitsHere(s, i):
                continue
            t = sclone(m)
            u = take(t, f.p)
            if u is None:
                continue
            if f.p == me:
                if at_ is None and not c.ex:
                    continue
                if e.buffFirst and not c.buff:
                    u.m += 1
                t.base[me].append(O(u, ready=True))
                applyMoves(t, me, [O(iid=id_, to=i)])
                best = max(best, 0.3 * (evaluate(t, me) - evaluate(m, me)))
            elif len(b.u[me]):
                t.bfs[i].u[op].append(u)
                best = max(best, fightValue(t, i, op, me) - (4 if b.ctrl == me else 0))
        return 0.3 if (f.p == me and at_ is None and not c.ex) else best
    if op_ == 'assault' and not T(s.showdown) and e.n == 'shield':
        sh = G.kwOf(s, c).shield + (c.ts or 0)
        return 0.4 + 0.6 * sh if (sign < 0 and not c.ex and sh > 0) else -0.2
    if op_ == 'attachMark':
        g = sim.mark and G.find(s, sim.mark)
        if not g or sign > 0:
            return -1
        return 0.8 + 0.8 * (G.cd(s, g.c).might or 0) + (0 if c.ex else 0.4)
    if op_ == 'kwTurn':
        if sign > 0 or T(s.showdown) or f.zone != 'bf' or c.ex or c.tg or G.kwOf(s, c).ganking:
            return -0.3
        op = other(me)
        return 2.5 if any(i != f.bf and not noUnitsHere(s, i) and b.ctrl != me and mightAt(s, i, op) < G.hp(s, c) for i, b in enumerate(s.bfs)) else 0
    if op_ == 'stunOrKill':
        if c.st:
            sim.gone.add(id_)
            return sign * w_
        return sign * 0.3
    if op_ == 'alpha':
        if sign > 0:
            return -1
        mm = G.hp(s, c)
        v = 0
        en = srt([O(u=u, left=G.lethal(s, u) - (u.dmg or 0)) for b in s.bfs for u in b.units[other(me)] if isUnit(s, u) and u.iid not in sim.gone], lambda a, b: a.left - b.left)
        for x in en:
            if x.left <= mm:
                mm -= x.left
                v += worth(s, x.u)
                sim.gone.add(x.u.iid)
        return v
    if op_ == 'duel':
        a = sim.mark and G.find(s, sim.mark)
        if not a:
            return -1
        v = 0
        if G.hp(s, a.c) >= left:
            sim.gone.add(id_)
            v += sign * w_
        if G.hp(s, c) >= G.lethal(s, a.c) - (a.c.dmg or 0):
            v -= worth(s, a.c) * (1 if a.p == me else -1)
        return v
    if e.op == 'might' and isnum(e.n) and e.n < 0:
        return 0.05 * sign
    return 0.05 * -sign if e.op in COMBAT_OPS else 0


# value of an untargeted effect
def kindValue(s, me, e):
    op = other(me)
    mine = e.who != 'opp'
    P = me if mine else op
    sg = 1 if mine else -1
    z = s.players[P].zones
    k = e.kind
    if k == 'may':
        if e.ai is False:
            return 0
        pay = 0.5 * ((e.pay.e or 0) + len(e.pay.p or [])) if T(e.pay) else 0
        return max(0, fxValue(s, me, e.fx or [], e.src) - pay, fxValue(s, me, e.elseFx, e.src) if e.elseFx else 0)
    if k == 'readyRunes':
        return 0.5 * (e.n or 1)
    if k == 'extraTurn':
        return 8
    if k == 'mode':
        return sg * 1.8 * (e.n or 1)
    if k == 'readyAny':
        return sg * 0.6 * e.n
    if k == 'draw':
        return sg * 1.5 * (e.n + (len([b for b in s.bfs if b.ctrl == P]) if e.per == 'bfCtrl' else len([c for c in unitsAll(s, P) if G.hp(s, c) >= 5]) if e.per == 'mighty' else 0))
    if k == 'discard':
        runes = len(s.players[P].zones.runes)
        dead = len([c for c in z.hand if (G.cd(s, c).energy or 0) > runes + 3]) if mine else 0
        return -sg * (min(e.n, dead) * 0.4 + max(0, min(e.n, len(z.hand)) - dead) * 1.1)
    if k == 'reveal':
        return 1.6 if (e.who == 'opp' and len(z.hand)) else 0.3
    if k == 'pick':
        frm = e.get('from')
        if frm == 'oppHand':
            nt = oget(e.filter, 'notTypes') or []
            oh = [c for c in s.players[other(P)].zones.hand if G.cd(s, c).type not in nt]
            return sg * (1.6 if oh else 0.3)
        if not mine or e.then != 'hand':
            return 0.3
        if frm == 'top':
            return 1.4
        src = z.trash if frm == 'trash' else z.banish if frm == 'banish' else []
        pool = [c for c in src if not oget(e.filter, 'hidden') or R.kw(G.cd(s, c).text).hidden]
        return 1.3 if pool else 0
    if k == 'sacrifice':
        us = unitsAll(s, P)
        return -sg * (1 + min(worth(s, c) for c in us)) if us else 0
    if k == 'token':
        return e.n * (3 if e.name == 'Mech' else 2 if e.name == 'Sand Soldier' else 1 if e.name == 'Gold' else 1.3) + (0.5 if e.ready else 0)
    if k == 'channel':
        return e.n * (1.4 if len(s.players[me].zones.runes) < 9 else 0.3)
    if k == 'xp':
        return 0.3 * e.n
    if k == 'predict':
        return 0.3
    if k == 'buff':
        return 1.2
    if k == 'readyAll':
        return len([c for c in unitsAll(s, me) if c.ex]) * 1.2
    if k == 'exhaustAll':
        return -len([c for c in unitsAll(s, me) if not c.ex])
    if k == 'allMight':
        return 0.2 * len(unitsAll(s, me))
    if k == 'killGearAll':
        return 2 * (len([c for c in s.players[op].zones.base if G.cd(s, c).type == 'Gear']) - len([c for c in s.players[me].zones.base if G.cd(s, c).type == 'Gear']))
    if k == 'wheel':
        return 1.4 * (len(s.players[op].zones.hand) - len(s.players[me].zones.hand) + 1)
    if k == 'wipe':
        return jsum(worth(s, c) for c in unitsAll(s, op)) - jsum(worth(s, c) for c in unitsAll(s, me))
    if k == 'aoeAll':
        v = 0
        for p in ([op] if e.side == 'enemy' else [me, op]):
            lst = s.players[p].zones.base if e.scope == 'base' else [] if e.scope == 'combat' else [u for b in s.bfs for u in b.units[p]]
            for c in [c for c in lst if isUnit(s, c)]:
                if G.lethal(s, c) - (c.dmg or 0) <= e.n:
                    v += (-1 if p == me else 1) * worth(s, c)
        return v
    if k == 'bulletTime':  # pay X to deal X to every enemy unit at a battlefield
        can = len(G.runesOf(s, me)) - 1
        best = 0
        for i, b in enumerate(s.bfs):
            en = [O(c=c, left=G.lethal(s, c) - (c.dmg or 0)) for c in b.units[op] if isUnit(s, c)]
            if not en:
                continue
            x = min(can, max(u.left for u in en))
            v = jsum(worth(s, u.c) for u in en if u.left <= x) - 0.5 * x
            if v > best:
                best = v
                e.bestBf = i
        return best
    if k == 'aoe':
        best = 0
        for i, b in enumerate(s.bfs):
            v = jsum(worth(s, c) for c in b.units[op] if G.lethal(s, c) - (c.dmg or 0) <= e.n)
            if v > best:
                best = v
                e.bestBf = i
        return best
    if k == 'counter':
        return -2
    return 0


# value of a list of effects, each targeted one on its best target
def fxValue(s, me, fx, src):
    v = 0
    for f in fx:
        e = O(f, src=src)
        if e.kind != 'target':
            v += kindValue(s, me, e)
            continue
        best = None
        for id_ in G.candidates(s, me, e):
            tv = tvMain(s, me, e, id_, _sim())
            if best is None or tv > best:
                best = tv
        v += best or 0
    return v


_U = object()


# Plan a card's play effects for `me`: total value, the targets to declare, the battlefield to name.
def fxPlan(s, me, d, src, loc=_U):
    fx = R.playFx(d, O(legion=((s.played or O()).get(me) or 0) > 0, xp=s.players[me].xp or 0))

    def locOf(id_):
        f = G.find(s, id_)
        return f and ('bf' + S(f.bf) if f.zone == 'bf' else 'base:' + S(f.p))
    if loc is _U and any(e.sameLoc for e in fx):
        e0 = jfind(fx, lambda e: e.sameLoc)
        locs = uniq([locOf(x) for x in G.candidates(s, me, O(e0, src=src))])
        plans = srt([fxPlan(s, me, d, src, l) for l in locs], lambda a, b: b.v - a.v)
        return plans[0] if plans else fxPlan(s, me, d, src, None)
    lc = None if loc is _U else loc
    sim = _sim()
    targets = []
    v, bf, dfl = 0, None, 0

    def dc(x):
        return G.deflectCost(s, me, x, src)

    def canPay(n):
        return bool(R.planCost(G.runesOf(s, me), G.poolFor(s, me, d.type), R.sumCost(R.cardCost(d), O(e=0, p=[None] * n))))
    i = 0
    while i < len(fx):
        e = O(fx[i], src=src)
        if e.kind != 'target':
            v += kindValue(s, me, e)
            if e.bestBf is not None:
                bf = e.bestBf
            i += 1
            continue
        opts = [x for x in G.candidates(s, me, e) if ((e.op == 'dmg' and not e.distinct) or x not in targets) and (not dc(x) or x in targets or canPay(dfl + dc(x)))]
        if e.sameLoc and (lc or len(targets)):
            want = lc or locOf(targets[0])
            opts = [x for x in opts if locOf(x) == want]
        nx = idx(fx, i + 1)
        if e.op == 'mark' and nx and (nx.op in ('duel', 'swap', 'attachMark') or nx.lessThanMark):  # choose the pair together
            best = None
            for a in opts:
                for b in G.candidates(s, me, O(nx, src=src, lessThanMark=False)):
                    if a == b:
                        continue
                    if nx.lessThanMark and G.hp(s, G.find(s, b).c) >= G.hp(s, G.find(s, a).c):
                        continue
                    sm = _scopy(sim)
                    sm.mark = a
                    if dc(b) and not canPay(dfl + dc(b)):
                        continue
                    tv = tvMain(s, me, nx, b, sm) - 1.2 * dc(b)
                    if best is None or tv > best.v:
                        best = O(v=tv, ids=[a, b], sm=sm)
            i += 2
            if best is None:
                continue
            v += best.v
            for x in best.ids:
                if x not in targets:
                    dfl += dc(x)
            targets.extend(best.ids)
            sim.update(best.sm)
            continue
        best = None
        for x in opts:
            sm = _scopy(sim)
            tv = tvMain(s, me, e, x, sm) - (0 if x in targets else 1.2 * dc(x))
            if best is None or tv > best.v:
                best = O(v=tv, id=x, sm=sm)
        i += 1
        if best is None or (best.v < 0 and e.opt):
            continue
        v += best.v
        if best.id not in targets:
            dfl += dc(best.id)
        targets.append(best.id)
        sim.update(best.sm)
    return O(v=v, targets=targets, bf=bf, fx=fx)


def bodyValue(d):
    k = R.kw(d.text)
    return ((d.might or 0) + ew('uv_kw') * (k.assault + k.shield) + (ew('uv_tank') if k.tank else 0) + (ew('bv_gank') if k.ganking else 0)
            + (ew('uv_champ') if d.supertype == 'Champion' else 0) + (ew('uv_ready') if R.entersReady(d) else 0) + (1 if k.deathDraw else 0) + 0.3)


def afford(s, me, lst):
    """can this sequence of cards be paid from runes + pool?"""
    runes = [O(r) for r in G.runesOf(s, me)]
    p0 = s.players[me].pool
    pool = O(p0 if p0 is not None else O(e=0, p=[]))
    pool.p = list(pool.p or [])
    for d in lst:
        plan = R.planCost(runes, pool, d.cost if d.cost is not None else G.costNow(s, me, d))
        if not plan:
            return False
        for r in runes:
            if r.iid in plan.ex:
                r.ex = True
        for id_ in plan.rc:
            G.splice(runes, find_index(runes, lambda r: r.iid == id_), 1)
        pool.e -= plan.usedE
        pool.p = [x for j, x in enumerate(pool.p) if j not in plan.usedP]
    return True


BF_UNIT = jre(r"When you play me to a battlefield|If you play me to a battlefield|(?:if|while) I'm at a battlefield|When you play me, (?:play|give|deal|stun|move)[^.]* here\b", 'i')
_PARENS = re.compile(r'\([^)]*\)')


def bfUnit(d):
    return d.type == 'Unit' and BF_UNIT.search(_PARENS.sub('', d.text or '')) is not None


def heldBfs(s, me):
    return [i for i in range(len(s.bfs)) if s.bfs[i].ctrl == me and not noUnitsHere(s, i)]


def hideRoom(s, me, i):
    b = s.bfs[i]
    return len(b.hidden or []) < ((2 if (b.card and G.cd(s, b.card).name == 'Bandle Tree') else 1)
                                  + len([g for g in (oget(b.gear, me) or []) if G.cd(s, g).name == 'Bushwhack Trap']))


# Main phase for normal / hard: every castable card is valued (body + play effects with their best targets);
# the best affordable set is chosen, keeping mana for a reaction when that costs little. One card per call.
def phaseMain(s, me, level, post=None):
    z = s.players[me].zones
    op = other(me)
    cands = []
    FREE = O(e=0, p=[])

    def sabo(i):
        return any(G.cd(s, u).name == 'Noxus Saboteur' for u in s.bfs[i].units[op])
    hiddenMine = [O(c=c, i=i) for i, b in enumerate(s.bfs) for c in (b.hidden or [])
                  if c.owner == me and s.turn > (c.hidT or 0) and not sabo(i) and not (noUnitsHere(s, i) and G.cd(s, c).type == 'Unit')]
    hidFree = [i for i in range(len(s.bfs)) if s.bfs[i].ctrl == me and hideRoom(s, me, i) and not noUnitsHere(s, i)]
    for c in [*z.hand, *z.champion, *[x.c for x in hiddenMine], *[x for x in z.banish if x.anvil == me]]:
        d = G.cd(s, c)
        fromHid = any(x.c is c for x in hiddenMine)
        if d.type not in ('Unit', 'Gear', 'Spell') or noPlay(s, me, d, None if fromHid else c):
            continue
        if d.name == 'Perched Grimwyrm' and grimBf(s, me) is None:
            continue
        if d.name == 'Glowstone':
            continue
        if d.type == 'Spell' and not R.playFx(d):
            continue
        if d.type == 'Spell' and PLAN.noSpell:
            continue
        plan = fxPlan(s, me, d, c.iid)
        v = plan.v
        if (d.type == 'Unit' and not fromHid and R.kw(d.text).ambush and len(unitsAll(s, op)) and enemyBfPlay(s, me, c) is None
                and any(not noUnitsHere(s, i) and any(isUnit(s, u) for u in b.units[me]) for i, b in enumerate(s.bfs))):
            continue
        if bfUnit(d) and not fromHid and not heldBfs(s, me):
            continue
        if d.type == 'Unit':
            v += bodyValue(d)
        elif d.type == 'Gear':
            v += 0.6 + (d.might or 0) * (0.5 if unitsAll(s, me) else 0.2)
        else:
            k = R.kw(d.text)
            if (k.reaction or k.action) and all(e.kind == 'target' and e.op in COMBAT_OPS for e in plan.fx):
                continue
            if (k.reaction or k.action) and any(e.kind == 'target' and e.op in COMBAT_OPS for e in plan.fx):
                v -= 1.5
            if any(e.kind == 'target' and e.side != 'friendly' for e in plan.fx):
                v -= w(level, 'remPen') + 0.12 * ((d.energy or 0) + (d.power or 0))
            if v < w(level, 'play'):
                continue

        def foe(x):
            f = G.find(s, x)
            return f and f.p == op
        cands.append(O(c=c, d=d, v=v, plan=plan, fromHid=fromHid, cost=FREE if fromHid else G.costNow(s, me, d),
                       pri=0 if (d.type == 'Spell' and any(foe(x) for x in plan.targets)) else 1 if d.type == 'Unit' else 2))
    # [Flow] cards (and Undying Legion with [Legion]) are played again from the trash for their Flow cost
    for c in z.trash:
        d = G.cd(s, c)
        legion = ((s.played or O()).get(me) or 0) > 0
        cost = (O(e=3, p=[['Fury']]) if legion else None) if d.name == 'Undying Legion' else R.kwCost(d.text, 'Flow') if '[Flow]' in (d.text or '') else None
        if not cost or d.type not in ('Unit', 'Spell', 'Gear') or noPlay(s, me, d, c) or (d.type == 'Spell' and not R.playFx(d)):
            continue
        plan = fxPlan(s, me, d, c.iid)
        if plan.v < w(level, 'play'):
            continue
        cands.append(O(c=c, d=d, v=plan.v, plan=plan, flow=True, cost=cost, pri=1 if d.type == 'Unit' else 2))
    # [Hidden]: put it face down now for 1 Power, play it later for free as a Reaction
    if hidFree:
        for c in z.hand:
            d = G.cd(s, c)
            if not R.kw(d.text).hidden:
                continue
            v = w(level, 'trap') + 0.5 * (bodyValue(d) if d.type == 'Unit' else max(1.5, fxPlan(s, me, d, c.iid).v))
            cands.append(O(c=c, d=d, v=v, plan=O(targets=[]), cost=O(e=0, p=[None]), hide=hidFree[0], pri=3))
    # activated abilities (exhausting a ready unit costs it its attack this turn)
    for x in myAbilities(s, me):
        plan = fxPlan(s, me, x.d, x.c.iid)
        if (x.ab.reaction or x.ab.action) and all(e.kind == 'target' and e.op in COMBAT_OPS for e in plan.fx):
            continue
        v = plan.v - (worth(s, x.c) if x.ab.kill else 0) - (1.5 if x.owner.type == 'Unit' else 0)
        if v < (1 if hardish(level) else 1.3):
            continue
        cands.append(O(c=x.c, d=x.d, v=v, plan=plan, cost=x.ab.cost, ability=x.ab.i, pri=2))
    if not cands:
        return []
    # a reaction worth holding (counter or combat trick) when the opponent has units or cards in hand
    quick = [d for d in (G.cd(s, c) for c in z.hand) if d.type == 'Spell' and R.playFx(d) and (R.kw(d.text).reaction or (
        hardish(level) and R.kw(d.text).action and any(e.kind == 'target' and e.op in COMBAT_OPS for e in R.playFx(d))))]
    quickS = srt(quick, lambda a, b: (a.energy or 0) - (b.energy or 0))
    engaged = len(unitsAll(s, op)) or len(s.players[op].zones.hand)
    reserve = quickS[0] if (engaged and quick) else None
    reserve2 = quickS[:2] if (engaged and level == 'pro' and len(quick) > 1) else None
    lst = srt(cands, lambda a, b: b.v - a.v)[:10]

    def best(keep):
        r = O(v=0, set=[])
        extra = [] if keep is None else keep if isinstance(keep, list) else [keep]
        for mask in range(1, 1 << len(lst)):
            st = [x for j, x in enumerate(lst) if mask & (1 << j)]
            v = jsum(x.v for x in st)
            if v <= r.v or len({x.c.iid for x in st}) < len(st) or len([x for x in st if x.hide is not None]) > 1:
                continue
            if afford(s, me, [*st, *extra]):
                r = O(v=v, set=st)
        return r
    pick = best(None)
    lethal = s.players[op].score >= s.winScore - 2 and any(b.ctrl == me for b in s.bfs)
    margin = w(level, 'margin') * (w(level, 'marginLethal') if lethal else 1)
    kept2 = best(reserve2) if (reserve2 and not any(inc(reserve2, x.d) for x in lst)) else None
    if kept2 is not None and pick.v - kept2.v < 0.6:
        pick = kept2
    elif reserve is not None and not any(x.d is reserve for x in lst):
        kept = best(reserve)
        if pick.v - kept.v < margin:
            pick = kept
    # legend / unit [Add] abilities: used when the extra resource lets me play more
    for x in manaAbilities(s, me):
        pl = s.players[me]
        pool0 = pl.pool
        pl.pool = O(pool0 or O(e=0, p=[]), e=(oget(pool0, 'e') or 0) + x.add.e, p=[*(oget(pool0, 'p') or []), *['any' for _ in x.add.p]])
        more = best(reserve if (reserve is not None and not any(y.d is reserve for y in lst)) else None)
        pl.pool = pool0
        extra = [y for y in more.set if not inc(pick.set, y)]
        if more.v > pick.v + 0.5 and all(not x.only or inc(x.only, y.d.type) for y in extra):
            return [O(type='activate', iid=x.c.iid, k=x.ab.i)]
    if not pick.set:
        return []
    first_ = srt(pick.set, lambda a, b: jor(a.pri - b.pri, (b.d.energy or 0) - (a.d.energy or 0)))[0]

    def actOf(x):
        if x.hide is not None:
            return [O(type='hide', iid=x.c.iid, bf=x.hide)]
        if x.ability is not None:
            a = O(type='activate', iid=x.c.iid, k=x.ability, targets=x.plan.targets)
            if x.plan.bf is not None:
                a.bf = x.plan.bf
            return [a]
        act = O(type='play', iid=x.c.iid, targets=x.plan.targets)
        if x.flow:
            act.flow = True
        if x.plan.bf is not None:
            act.bf = x.plan.bf
        eb = enemyBfPlay(s, me, x.c) if (x.d.type == 'Unit' and not x.fromHid) else None
        if eb is not None:
            act.to = O(bf=eb)
        if x.d.name == 'Perched Grimwyrm' and grimBf(s, me) is not None:
            act.to = O(bf=grimBf(s, me))
        # an open battlefield (Sai Scout, Sneaky Deckhand, Miss Fortune, Buccaneer): played there, it conquers it at once
        if act.to is None and x.d.type == 'Unit' and not x.fromHid and (R.kw(x.d.text).toOpenBf or any(G.cd(s, u).name == 'Miss Fortune, Buccaneer' for u in unitsAll(s, me))):
            ob = find_index(list(range(len(s.bfs))), lambda i: s.bfs[i].ctrl is None and not s.bfs[i].units.p1 and not s.bfs[i].units.p2 and not noUnitsHere(s, i))
            if ob >= 0:
                act.to = O(bf=ob)
        dep = deployBf(s, me, x.c, x.d, level) if (act.to is None and x.hide is None and not x.fromHid) else None
        if dep is not None:
            act.to = O(bf=dep)
        riven = (dep is not None and legendName(s, me) == 'Riven, The Exile') or any(G.cd(s, u).name == 'Vex, Apathetic' for b in s.bfs for u in b.units[op])
        if x.d.type == 'Unit' and x.cost is not FREE and R.kw(x.d.text).accelerate and not riven:
            act.accel = afford(s, me, [O(x.d, energy=(x.d.energy or 0) + 1, power=(x.d.power or 0) + 1)])
        elif riven and R.kw(x.d.text).accelerate:
            act.accel = False
        return [act]
    if level != 'pro' or SIM:
        return actOf(first_)
    # pro: the heuristic's card, the other good cards and "go to combat now", each played out on guessed copies
    alts = [actOf(first_), *[actOf(y) for y in [y for y in lst if y is not first_ and afford(s, me, [y])][:5]], []]
    f0 = first(alts[0])
    held = heldBfs(s, me)
    if f0 and f0.type == 'play' and first_.d.type == 'Unit' and not first_.fromHid and not bfUnit(first_.d) and held and not (f0.to and f0.to.bf not in held):
        rest = O({k: v for k, v in f0.items() if k != 'to'})
        alts.insert(1, [rest if f0.to is not None else O(f0, to=O(bf=held[0]))])
    return proMain(s, me, alts)


def legendName(s, p):
    l = first(s.players[p].zones.legend)
    return G.cd(s, l).name if l else ''


def mightAt(s, i, p):
    return jsum(G.hp(s, u) if isUnit(s, u) else 0 for u in s.bfs[i].units[p])


_HOLD = jre(r'When you (?:or an ally )?(?:conquer or )?hold', 'i')


# A pro lands units straight on the battlefields it holds when that is where they matter (see ai.js deployBf).
def deployBf(s, me, c, d, level):
    if d.type != 'Unit':
        return None
    held = heldBfs(s, me)
    if not held:
        return None
    op = other(me)
    k = R.kw(d.text)
    reach = jsum(G.hp(s, u) for u in s.players[op].zones.base if isUnit(s, u))

    def need(i):
        return reach - mightAt(s, i, me)
    order = srt(list(held), lambda a, b: need(b) - need(a))
    if bfUnit(d) or k.ganking or legendName(s, me) == 'Riven, The Exile':
        return order[0]
    L = first(s.players[me].zones.legend)
    holdLegend = _HOLD.search((G.cd(s, L).text if L else '') or '') is not None
    return order[0] if (reach > 0 and need(order[0]) >= (-2 if holdLegend else 0)) else None


def grimBf(s, me):
    ct = oget(s.conqT, me)
    if not (ct and ct.turn == s.turn):
        return None
    return jfind(ct.list, lambda i: idx(s.bfs, i) is not None and s.bfs[i].ctrl == me)


# a unit that may be played onto a battlefield held by enemy units (Rengar, Trophy Hunter): the best such fight it wins
def enemyBfPlay(s, me, c):
    if not R.kw(G.cd(s, c).text).toEnemyBf:
        return None
    op = other(me)
    m = model(s, me)
    best = None
    for i, b in enumerate(s.bfs):
        if not b.units[op] or b.units[me] or noUnitsHere(s, i):
            continue
        t = sclone(m)
        t.bfs[i].u[me].append(unitOf(s, c, me))
        v = fightValue(t, i, me, me)
        if v > 2 and (best is None or v > best.v):
            best = O(v=v, i=i)
    return best.i if best is not None else None


# ---------------- driver ----------------


def pregame(s, me, level):
    if s.stage == 'bf' and not s.bfPick[me]:
        o = s.bfOpts[me]
        return O(type='chooseBf', cid=o[rnd(len(o))])
    if s.stage == 'dice' and s.dice.chooser:
        return O(type='chooseFirst', first=True) if (s.dice.chooser == me and not s.first) else None
    if s.stage == 'dice' and s.dice.caller == me:
        return None if s.dice.call else O(type='callParity', parity='pair' if G.jsrandom() < 0.5 else 'impair')
    if s.stage == 'mulligan' and not s.players[me].mullDone:
        return O(type='mulligan', iids=mullPick(s, me, level))
    return None


_EQUIP = jre(r'\[Equip\]')
_KNOWN_T = ('dmg', 'kill', 'stun', 'stunOrKill', 'hand', 'deck', 'recall')
_KNOWN_K = ('draw', 'discard', 'token', 'channel', 'buff', 'readyRunes')


# Answer a prompt aimed at the AI: discard the least useful cards / lose the weakest unit.
def answer(s, me, level):
    q = s.pending
    if q.kind == 'assign':  # combat damage: the set of enemy units worth the most that the damage can kill
        ids = [x for x in q.opts if (q.need.get(x) or 0) > 0]

        def grp(x):
            return 0 if inc(q.tank, x) else 2 if inc(q.backline, x) else 1
        best = O(v=-1, ids=[])
        for m in range(1, 1 << min(len(ids), 10)):
            st = [x for j, x in enumerate(ids) if (m >> j) & 1]
            cost = jsum(q.need[x] for x in st)
            top = max(grp(x) for x in st)
            if cost > q.n or any(grp(x) < top and x not in st for x in ids):
                continue
            v = 0
            for x in st:
                f = G.find(s, x)
                v = v + (worth(s, f.c) if f else 0)
            if v > best.v:
                best = O(v=v, ids=st)
        return O(type='resolve', iids=best.ids)
    if q.kind == 'confirm':
        # [Weaponmaster]: no rune spent equipping a unit that can't act this turn
        eq = bool(q.fx) and any(e.kind == 'equipBest' for e in (q.fx.fx or []))
        u = eq and q.fx.src and G.find(s, q.fx.src)
        if eq and u:
            pl = s.players[me]
            spare = [g for g in pl.zones.base if not g.att and G.cd(s, g).type == 'Gear' and _EQUIP.search(G.cd(s, g).text or '')]

            def cost(g):
                c = R.kwCost(G.cd(s, g).text, 'Equip') or O(e=0, p=[])
                return O(e=c.e, p=c.p[1:])
            free = any((lambda c: not c.e and not c.p)(cost(g)) for g in spare)
            ok = any(R.planCost(G.runesOf(s, me), pl.pool or O(e=0, p=[]), cost(g)) for g in spare)
            return O(type='resolve', yes=free or (ok and not u.c.ex))
        f = q.fx

        def known(e):
            return e.op in _KNOWN_T if e.kind == 'target' else e.kind in _KNOWN_K
        if f and f.kind == 'may' and q.ai is not False and all(known(e) for e in [*(f.fx or []), *(f.elseFx or [])]):
            yes = fxValue(s, me, f.fx or [], f.src) - (0.5 * ((f.pay.e or 0) + len(f.pay.p or [])) if T(f.pay) else 0)
            return O(type='resolve', yes=yes > (fxValue(s, me, f.elseFx, f.src) if f.elseFx else 0) - 0.2)
        return O(type='resolve', yes=q.ai is not False)
    if q.kind == 'mode':  # value each option: a kill > a card > a body > a buff
        def lethalDmg(e):
            for id_ in G.candidates(s, me, O(e, src=q.fx.src)):
                f = G.find(s, id_)
                if f and f.p != me and G.lethal(s, f.c) - (f.c.dmg or 0) <= nn(e.n):
                    return True
            return False

        def val(o):
            t = 0
            for e in q.fx.opts[o.i].fx:
                if e.kind == 'draw':
                    x = 1.5 * e.n
                elif e.kind == 'token':
                    x = 0.8 * e.n
                elif e.kind == 'pick':
                    x = 1.3
                elif e.kind == 'target' and e.op == 'dmg':
                    x = 4 if lethalDmg(e) else 0.6
                elif e.kind == 'target' and e.op == 'might':
                    x = (2.5 if T(s.showdown) else 1) if lt0(e.n) else (1.5 if T(s.showdown) else 0.4)
                else:
                    x = 0.5
                t = t + x
            return t
        ms = srt([O(i=o.i, v=val(o)) for o in q.opts], lambda a, b: b.v - a.v)[:q.n]
        return O(type='resolve', modes=[o.i for o in ms])
    if q.kind == 'pick':
        cs = [f.c for f in (G.find(s, x) for x in q.cards) if f and f.c]

        def cost(c):
            return (G.cd(s, c).energy or 0) + (G.cd(s, c).power or 0)
        if q.get('from') == 'oppHand' and q.fx.then == 'oppPlayStun':  # Bone Skewer: their weakest unit, played stunned
            wk = first(srt(cs, lambda a, b: (G.cd(s, a).might or 0) - (G.cd(s, b).might or 0)))
            return O(type='resolve', iids=[wk.iid] if wk else [])
        if q.get('from') == 'oppHand':  # Sabotage, Mindsplitter: their most expensive card
            b = first(srt(cs, lambda a, b: cost(b) - cost(a)))
            return O(type='resolve', iids=[b.iid] if b else [])

        def val(c):
            d = G.cd(s, c)
            return fxPlan(s, me, d, c.iid).v + 0.05 * cost(c) if d.type == 'Spell' else cost(c)
        b = first(srt([O(c=c, v=val(c)) for c in cs], lambda a, b: b.v - a.v))
        return O(type='resolve', iids=[b.c.iid] if (b and (b.v > 0 or G.cd(s, b.c).type != 'Spell')) else [])
    if q.kind == 'discard':
        runes = len(s.players[me].zones.runes)

        def worth_(c):
            d = G.cd(s, c)
            v = unitValue(d) if d.type == 'Unit' else (3 if spellFx(d.text) else 1) if d.type == 'Spell' else 1.5
            if (d.energy or 0) > runes + 2:
                v -= 2
            return v
        ids = [c.iid for c in srt(list(s.players[me].zones.hand), lambda a, b: worth_(a) - worth_(b))[:q.n]]
        return O(type='resolve', iids=ids)
    if q.kind == 'predict':  # recycle cards far from castable
        runes = len(s.players[me].zones.runes)

        def far(x):
            c = jfind(s.players[me].zones.main, lambda y: y.iid == x)
            return c is not None and (G.cd(s, c).energy or 0) > runes + 2
        return O(type='resolve', iids=[x for x in q.cards if far(x)])
    if q.kind == 'bf' and q.fx.kind in ('stareDown', 'boneSkewer'):
        mk = s.fxMark and G.find(s, s.fxMark)
        lim = G.hp(s, mk.c) if mk else 0
        op = other(me)

        def v(i):
            if q.fx.kind == 'stareDown':
                return jsum(G.hp(s, u) + 1 for u in s.bfs[i].units[op] if G.cd(s, u).type == 'Unit' and G.hp(s, u) < lim)
            return jsum(G.hp(s, u) for u in s.bfs[i].units[me])
        return O(type='resolve', bf=first(srt(list(q.opts), lambda a, b: v(b) - v(a))))
    if q.kind == 'bf' and inc(q.opts, 'base'):
        return O(type='resolve', bf='base')  # Charm: the enemy unit leaves the battlefield
    if q.kind == 'bf' and q.fx.kind != 'aoe':  # where a unit goes / a battlefield buff applies
        sd = s.showdown
        op = other(me)

        def sc(i):
            b = s.bfs[i]
            return ((6 if (T(sd) and sd.bf == i) else 0) + (4 if (not b.units[op] and b.ctrl != me) else 0)
                    + ((len(b.units[me]) + len(b.units[op])) if q.fx.kind == 'bfBuff' else 0) - (2 if len(b.units[op]) > len(b.units[me]) + 1 else 0))
        return O(type='resolve', bf=first(srt(list(q.opts), lambda a, b: sc(b) - sc(a))))
    if q.kind == 'bf':  # the battlefield where the damage kills the most Might
        def val(i):
            return jsum(G.hp(s, c) for c in s.bfs[i].units[other(me)] if G.hp(s, c) - (c.dmg or 0) <= q.fx.n)
        return O(type='resolve', bf=first(srt(list(q.opts), lambda a, b: val(b) - val(a))))
    # Blitzcrank-like pull ("move an enemy unit to here"): drag in the enemy my units there beat the most surely
    here = None
    if q.kind == 'target' and q.fx.op == 'moveTo' and q.fx.to == 'here':
        if q.fx.bfAt is not None:
            here = q.fx.bfAt
        else:
            f = q.fx.src and G.find(s, q.fx.src)
            here = f.bf if (f and f.zone == 'bf') else None
    if isnum(here):
        m = model(s, me)
        op = other(me)

        def val(id_):
            t = sclone(m)
            lists = [*[b.u[op] for b in t.bfs], t.base[op]]
            frm = jfind(lists, lambda l: any(u.iid == id_ for u in l))
            if frm is None:
                return -99
            u = frm.pop(find_index(frm, lambda x: x.iid == id_))
            t.bfs[here].u[op].append(u)
            return fightValue(t, here, op, me) - 4
        b = first(srt([O(id=x, v=val(x)) for x in q.opts], lambda a, b: b.v - a.v))
        return O(type='resolve', iids=[b.id] if (b and b.v > 0.5) else [])
    if q.kind == 'target':
        id_ = chooseTarget(s, me, level, q.fx, q.opts)
        if q.opt:
            sim = O(dmg={}, gone=set(), mark=s.fxMark)
            if tvMain(s, me, q.fx, id_, sim) < 0:
                return O(type='resolve', iids=[])
        return O(type='resolve', iids=[id_])
    units = [c for c in [*s.players[me].zones.base, *[u for b in s.bfs for u in b.units[me]]] if isUnit(s, c)]
    if q.kind == 'buff':  # buff the strongest unit that has no buff yet
        ok = [f.c for f in (G.find(s, x) for x in q.opts) if f] if q.opts is not None else [c for c in units if c.iid != q.exclude]
        b = first(srt(ok, lambda a, b: jor(int((a.buff or 0) > 0) - int((b.buff or 0) > 0), G.hp(s, b) - G.hp(s, a))))
        return O(type='resolve', iids=[b.iid])
    pool = [c for c in units if inc(s.bfs[q.bf].units[me], c)] if q.bf is not None else units  # Atakhan: one of my units there
    pick = first(srt(pool, lambda a, b: G.hp(s, a) - G.hp(s, b)))
    return O(type='resolve', iids=[pick.iid])


_HARM = ('dmg', 'kill', 'stun', 'hand', 'recall', 'deck', 'dmgSplash', 'duel', 'lacerate')


# Pick a target for a targeted effect: hurt the most valuable enemy, help my strongest unit.
def chooseTarget(s, me, level, e, opts):
    def mine(id_):
        return any(c.iid == id_ for c in [*s.players[me].zones.base, *[u for b in s.bfs for u in b.units[me]]])

    def card(id_):
        for p in ('p1', 'p2'):
            c = jfind([*s.players[p].zones.base, *[u for b in s.bfs for u in b.units[p]]], lambda x: x.iid == id_)
            if c:
                return c
        return None
    harm = e.op in _HARM or (e.op == 'might' and lt0(e.n))

    def sc(id_):
        c = card(id_)
        if not c:
            return -99
        v = G.hp(s, c)
        dies = e.op == 'kill' or (e.op == 'dmg' and v - (c.dmg or 0) <= nn(e.n))
        if harm:
            return (-100 - v if mine(id_) else 0) + v + (10 if dies else 0) + (-20 if (e.op == 'stun' and c.st) else 0)
        return (100 if mine(id_) else 0) + v + (10 if (e.op == 'ready' and c.ex) else 0)
    return first(srt(list(opts), lambda a, b: sc(b) - sc(a)))


# Attach loose Equipment to the strongest unit (the ready ones first, they can still attack), if affordable.
def phaseEquip(s, me, level):
    z = s.players[me].zones
    acts = []
    pool = runePool(s, me)
    units = srt([c for c in [*z.base, *[u for b in s.bfs for u in b.units[me]]] if isUnit(s, c)], lambda a, b: jor(jn(a.ex) - jn(b.ex), G.hp(s, b) - G.hp(s, a)))
    if not units:
        return acts
    # [Empower]: a unit (or the legend) whose [Empowered] text helps, with Energy to spare
    for c in [*z.base, *z.legend, *[u for b in s.bfs for u in b.units[me]]]:
        d = G.cd(s, c)
        f = G.find(s, c.iid)
        cost = (not c.emp) and ('[Empower]' in (d.text or '')) and f and G.empCost(s, me, f)
        if not cost or ('[Empowered]' not in (d.text or '') and not R.triggerFx(d, 'empowered')):
            continue
        if G.kwBlocked(s, me, c, 'Empower', True):
            continue
        plan = R.planCost(pool, None, cost)
        if not plan:
            continue
        spend(pool, plan)
        acts.append(O(type='empower', iid=c.iid))
    # Equipment goes on a unit that can still act this turn
    ready = [c for c in units if not c.ex]
    if not ready:
        return acts
    for g in [c for c in z.base if not c.att and not c.anim and G.cd(s, c).type == 'Gear' and R.kw(G.cd(s, c).text).equip]:
        if G.kwBlocked(s, me, g, 'Equip', True):
            continue
        plan = R.planCost(pool, None, R.kwCost(G.cd(s, g).text, 'Equip') or O(e=0, p=[]))
        if not plan:
            continue
        spend(pool, plan)
        acts.append(O(type='equip', iid=g.iid, unit=(ready[0] if ready else units[0]).iid))
    return acts


# ---------------- interaction: the stack and showdowns ----------------
def noPlay(s, me, d, c=None):
    if c and G.mustBlocked(s, me, c):
        return True
    return bool((T(s.muzzle) and s.muzzle.turn == s.turn and s.muzzle.p == me) or (d.type == 'Spell' and T(s.silence) and s.silence.turn == s.turn and s.silence.p == me))


def quickCards(s, me, reactionOnly):
    z = s.players[me].zones
    runes = G.runesOf(s, me)
    hid = [O(c=c, d=G.cd(s, c), hidBf=i) for i, b in enumerate(s.bfs) for c in (b.hidden or [])
           if c.owner == me and s.turn > (c.hidT or 0) and not any(G.cd(s, u).name == 'Noxus Saboteur' for u in b.units[other(me)])]
    out = []
    for c in z.hand:
        d = G.cd(s, c)
        if noPlay(s, me, d, c):
            continue
        k = R.kw(d.text)
        if (k.reaction or (not reactionOnly and (k.action or k.ambush))) and R.planCost(runes, G.poolFor(s, me, d.type), R.cardCost(d)):
            out.append(O(c=c, d=d))
    return out + [x for x in hid if not noPlay(s, me, x.d)]


def myAbilities(s, me, filt=None):
    pl = s.players[me]
    out = []
    for c in [*pl.zones.base, *pl.zones.legend, *[u for b in s.bfs for u in b.units[me]]]:
        d = G.cd(s, c)
        for ab in R.abilities(d):
            if c.ex and not ab.noEx:
                continue
            if ab.noEx and oget(s.abUsed, S(c.iid) + '@' + S(ab.i)) == s.turn:
                continue
            if ab.payOther == 'recycle1' and not pl.zones.trash:
                continue
            if not ab.fx or (ab.other and ab.payOther != 'recycle1' and not ab.payFx) or (ab.payFx and ab.fx[0].op == 'kill') or (ab.level and (pl.xp or 0) < ab.level) or (ab.xp and (pl.xp or 0) < ab.xp):
                continue
            if any(e.kind == 'add' for e in ab.fx):
                continue
            if G.abilityBlocked(s, me, c, ab) or not R.planCost(G.runesOf(s, me), pl.pool, G.abilityCost(s, me, ab)):
                continue
            if filt and not filt(ab):
                continue
            out.append(O(c=c, ab=ab, d=O(type='Spell', name=S(d.name) + '@' + S(ab.i), text=ab.text), owner=d))
    return out


_SD_ONLY = jre(r'only during showdowns', 'i')
_ONLY_SPELLS = jre(r'Use only to play spells|Spend this Power only to play spells', 'i')
_ONLY_UG = jre(r'only to play units or gear', 'i')
_ONLY_U = jre(r'only to play units', 'i')
_ONLY_G = jre(r'only to play gear', 'i')


# [Add] abilities usable now for free (no rune spent): what they add, and the card types the resource may pay for
def manaAbilities(s, me, showdownOnly=False):
    pl = s.players[me]
    out = []
    for c in [*pl.zones.legend, *pl.zones.base, *[u for b in s.bfs for u in b.units[me]]]:
        if c.ex:
            continue
        d = G.cd(s, c)
        t = d.text or ''
        if (_SD_ONLY.search(t) is not None) != bool(showdownOnly):
            continue
        for ab in R.abilities(d):
            add = len(ab.fx) == 1 and ab.fx[0].kind == 'add' and ab.fx[0].cost
            if not add or ab.cost.e or ab.cost.p or ab.kill or (ab.level and (pl.xp or 0) < ab.level) or 'Banish' in (ab.text or '') or G.abilityBlocked(s, me, c, ab):
                continue
            only = ['Spell'] if _ONLY_SPELLS.search(t) else ['Unit', 'Gear'] if _ONLY_UG.search(t) else ['Unit'] if _ONLY_U.search(t) else ['Gear'] if _ONLY_G.search(t) else None
            out.append(O(c=c, ab=ab, add=add, only=only))
    return out


# value of the combat at battlefield i for `me`: enemy Might destroyed - mine, +-4 for who holds the battlefield
def fightValue(m, i, att, me):
    t = sclone(m)
    op = other(me)
    simFight(t, i, att)

    def gone(p):
        return jsum(max(1, u.m) for u in m.bfs[i].u[p] if not any(x.iid == u.iid for x in t.bfs[i].u[p]) and not any(x.iid == u.iid for x in t.base[p]))
    return gone(op) - gone(me) + (4 if t.bfs[i].ctrl == me else 0) - (4 if t.bfs[i].ctrl == op else 0)


# Best combat trick at the showdown battlefield: try each castable card on each legal target there, simulate the fight.
def combatTrick(s, me, level, reactionOnly):
    sd = s.showdown
    if not T(sd):
        return None
    i = sd.bf
    op = other(me)
    m = model(s, me)
    if not m.bfs[i].u[me] and not m.bfs[i].u[op]:
        return None
    base = fightValue(m, i, sd.att, me)
    opts = []
    for x in quickCards(s, me, reactionOnly):
        c, d, hidBf = x.c, x.d, x.hidBf
        if d.type == 'Unit':  # Ambush (where I already have units) or a hidden unit at this battlefield: reinforce
            kd = R.kw(d.text)
            if hidBf is not None:
                skip = hidBf != i or noUnitsHere(s, i)
            else:
                skip = not kd.ambush or noUnitsHere(s, i) or not (len(s.bfs[i].units[me]) or (kd.toEnemyBf and len(s.bfs[i].units[op])))
            if skip:
                continue
            t = sclone(m)
            t.bfs[i].u[me].append(unitOf(s, c, me))
            opts.append(O(v=fightValue(t, i, sd.att, me), act=O(type='play', iid=c.iid) if hidBf is not None else O(type='play', iid=c.iid, to=O(bf=i))))
            continue
        if d.type != 'Spell' or (hidBf is not None and hidBf != i):
            continue
        r = trickPlan(s, m, i, sd.att, me, d, c.iid)
        # the cards it draws count too
        draws = jsum(jplus(e.n) for e in R.playFx(d) if e.kind == 'draw' and e.who != 'opp' and not e.cond)
        if r:
            opts.append(O(v=r.v + 0.9 * draws - (d.energy or 0) * 0.3 - (d.power or 0) * 0.3, act=O(type='play', iid=c.iid, targets=r.targets, bf=i)))
    # [Reaction] / [Action] abilities in the showdown
    if not (s.chain and len(s.chain)) or reactionOnly:
        for x in myAbilities(s, me, lambda ab: ab.reaction or (ab.action and not reactionOnly)):
            r = trickPlan(s, m, i, sd.att, me, x.d, x.c.iid)
            if r:
                opts.append(O(v=r.v - (x.ab.cost.e + len(x.ab.cost.p)) * 0.3 - (1 if x.ab.kill else 0), act=O(type='activate', iid=x.c.iid, k=x.ab.i, targets=r.targets, bf=i)))
    best = first(srt(opts, lambda a, b: b.v - a.v))
    if best is not None and best.v - base >= w(level, 'ab'):
        return best.act
    # Diana: Energy only for showdowns. Added when it pays for a trick that wins this fight
    if not hardish(level) or _inner[0]:
        return None
    dm = first(manaAbilities(s, me, True))
    if dm is None:
        return None
    pl = s.players[me]
    pool0 = pl.pool
    pl.pool = O(pool0 or O(e=0, p=[]), e=(oget(pool0, 'e') or 0) + dm.add.e, p=[*(oget(pool0, 'p') or []), *['any' for _ in dm.add.p]])
    _inner[0] = True
    try:
        if combatTrick(s, me, level, reactionOnly):
            return O(type='activate', iid=dm.c.iid, k=dm.ab.i)
    finally:
        pl.pool = pool0
        _inner[0] = False
    return None


# Apply one effect to the showdown model (battlefield i). Returns False if it can't target that unit.
def simFx(t, i, me, e, id_=None):
    b = t.bfs[i]
    u = jfind([*b.u[me], *b.u[other(me)]], lambda x: x.iid == id_)
    if e.kind == 'aoeAll':
        if e.scope == 'combat' or e.scope == 'bf':
            for p in ([other(me)] if e.side == 'enemy' else [me, other(me)]):
                for x in b.u[p]:
                    x.dmg += e.n
    elif e.kind == 'bfBuff':
        for x in b.u[me]:
            x.m += e.friendly or 0
            x.sh += e.shield or 0
        for x in b.u[other(me)]:
            x.m = max(1 if e.floor1 else 0, x.m + (e.enemy or 0))
    elif e.kind == 'allMight':
        for x in b.u[me]:
            x.m += e.n
    elif e.op == 'moveTo' and e.to == 'base':  # Akali: my unit leaves the fight for my base (saved)
        if u is None or not inc(b.u[me], u):
            return False
        b.u[me].pop(index_of(b.u[me], u))
        t.base[me].append(u)
    elif e.op == 'blink' or e.op == 'moveTo':  # a friendly unit from elsewhere joins this fight
        if u is not None and e.op == 'blink':
            u.dmg = 0
            return True
        src = jfind([*t.base[me], *[x for k, bb in enumerate(t.bfs) if k != i for x in bb.u[me]]], lambda x: x.iid == id_)
        if src is None:
            return False
        for arr in [t.base[me], *[bb.u[me] for bb in t.bfs]]:
            k = index_of(arr, src)
            if k >= 0:
                arr.pop(k)
        if e.op == 'blink':
            src.dmg = 0
        b.u[me].append(src)
    else:
        if u is None:
            return False
        side = me if inc(b.u[me], u) else other(me)
        op_ = e.op
        if op_ == 'dmg':
            u.dmg += nn(e.n)
        elif op_ == 'dmgSplash':
            u.dmg += nn(e.n)
            for x in b.u[side]:
                if x is not u:
                    x.dmg += e.splash
        elif op_ == 'stun':
            u.stun = True
        elif op_ == 'might':
            u.m = max(e.min if (e.min and u.m >= e.min) else 0, u.m + (e.n * len(b.u[other(side)]) if e.perEnemy else e.n))
        elif op_ == 'assault':
            u['as'] += u.m if e.n == 'might' else u.sh if e.n == 'shield' else e.n
        elif op_ == 'shield':
            u.sh += e.n
            if e.tank:
                u.tank = True
        elif op_ == 'double':
            u.m *= 2
        elif op_ in ('kill', 'hand', 'deck', 'recall'):
            b.u[side].pop(index_of(b.u[side], u))
            if op_ == 'recall':
                t.base[side].append(u)
        elif op_ == 'mark':
            t.mark = u
        elif op_ == 'duel':
            a = t.mark
            if not a or a is u:
                return False
            a.dmg += u.m
            u.dmg += a.m
        elif op_ == 'swap':
            a = t.mark
            if not a or a is u:
                return False
            a.m, u.m = u.m, a.m
        elif op_ == 'setMight':
            u.m = e.n
        elif op_ == 'prevent' or op_ == 'retreat':
            u.dmg -= e.amount or 20
        else:
            return False
    for p in (me, other(me)):
        b.u[p] = [x for x in b.u[p] if x.dmg < max(1, x.m)]
    return True


_NO_TRICK = ('counter', 'wipe', 'wheel', 'killGearAll')
_BUFF_OPS = ('might', 'assault', 'shield', 'double')
_HARM_OPS = ('dmg', 'dmgSplash', 'kill', 'stun', 'deck')
_FIELD_FX = ('aoeAll', 'bfBuff', 'allMight')


# Best use of a spell in the showdown at battlefield i: greedy target per effect, scored by the simulated combat.
def trickPlan(s, m, i, att, me, d, src):
    fx = R.playFx(d)
    if not fx or any(e.kind in _NO_TRICK for e in fx):
        return None
    t = sclone(m)
    targets = []

    def dc(x):
        return G.deflectCost(s, me, x, src)

    def canPay(n):
        return bool(R.planCost(G.runesOf(s, me), G.poolFor(s, me, d.type), R.sumCost(R.cardCost(d), O(e=0, p=[None] * n))))
    if len(fx) == 2 and fx[0].op == 'mark' and fx[1].op in ('duel', 'swap'):
        best = None
        for a in G.candidates(s, me, O(fx[0], src=src)):
            for b in G.candidates(s, me, O(fx[1], src=src)):
                if a == b or not canPay(dc(a) + dc(b)):
                    continue
                u = sclone(t)
                if not simFx(u, i, me, fx[0], a) or not simFx(u, i, me, fx[1], b):
                    continue
                v = fightValue(u, i, att, me)
                if best is None or v > best.v:
                    best = O(v=v, ids=[a, b])
        return O(v=best.v, targets=best.ids) if best is not None else None
    for e0 in fx:
        e = O(e0, src=src)
        if e.kind != 'target':
            if e.kind in _FIELD_FX:
                simFx(t, i, me, e)
            continue
        best = None
        buffOp = e.op in _BUFF_OPS and not lt0(e.n)
        harmOp = e.op in _HARM_OPS or (e.op == 'might' and lt0(e.n))
        for x in G.candidates(s, me, e):
            if x in targets and (e.op != 'dmg' or e.distinct):
                continue
            fo = G.find(s, x)
            if fo and ((buffOp and fo.p != me) or (harmOp and fo.p == me)):
                continue
            if fo and fo.p == me and e.op == 'hand' and G.cd(s, fo.c).supertype == 'Token':
                continue
            if x not in targets and dc(x) and not canPay(jsum(dc(y) for y in uniq(targets)) + dc(x)):
                continue
            u = sclone(t)
            if not simFx(u, i, me, e, x):
                continue
            v = fightValue(u, i, att, me)
            if best is None or v > best.v:
                best = O(v=v, id=x, u=u)
        if best is None:
            if e.opt:
                continue
            return None
        t = best.u
        targets.append(best.id)
    return O(v=fightValue(t, i, att, me), targets=targets)


# harm a spell on the stack would do to `me` (its declared targets included)
def threatOf(s, me, top):
    d = G.cd(s, top)
    fx = R.playFx(d)
    tg = list(top.cb.targets or [])
    v, hit, mark = 0, None, None
    for e in fx:
        if e.kind == 'target':
            id_ = tg.pop(0) if tg else None
            f = id_ and G.find(s, id_)
            if e.op == 'mark':
                mark = f.c if (f and f.zone in ('base', 'bf')) else None
            if not f or f.p != me:
                continue
            c = f.c
            left = G.lethal(s, c) - (c.dmg or 0)
            # Rampage, Last Breath...: the marked enemy unit hits mine for its Might (+ the spell's pump)
            if e.op in ('duel', 'strike') and mark and mark.owner != me:
                n = G.hp(s, mark) + (e.markMight or 0) + (e.markMightPaid if (e.markMightPaid and top.cb.paidExtra) else 0)
                if n >= left:
                    v += worth(s, c)
                    hit = hit or O({'id': id_, 'e': O(e, op='dmg', n=n), 'from': mark.iid})
                continue
            if e.op in ('kill', 'hand', 'deck') or (e.op in ('dmg', 'dmgSplash') and nn(e.n) >= left):
                v += worth(s, c)
                hit = hit or O(id=id_, e=e)
            elif e.op == 'recall' or e.op == 'stun':
                v += 1
        elif e.kind == 'pick' and e.get('from') == 'oppHand':
            v += 2.2 if len(s.players[me].zones.hand) > 1 else 0.5
        elif e.who == 'opp' or e.kind in ('wipe', 'aoeAll', 'aoe'):
            v += 1 if e.kind == 'reveal' else max(0, kindValue(s, top.cb.by, e))
    # in a fight: what the spell swings there, worse when it wins the game
    sd = s.showdown
    op = other(me)
    if T(sd) and top.cb.by == op:
        m = model(s, me)
        i = sd.bf
        t = sclone(m)
        tg2 = list(top.cb.targets or [])
        ok = True
        for e in fx:
            if e.kind == 'target':
                id_ = tg2.pop(0) if tg2 else None
                if id_ and not simFx(t, i, op, e, id_):
                    ok = False
            elif e.kind in _FIELD_FX:
                simFx(t, i, op, e)
        if ok:
            after = sclone(t)
            simFight(after, i, sd.att)
            swing = fightValue(m, i, sd.att, me) - fightValue(t, i, sd.att, me)
            v += max(0, swing) + (50 if (after.bfs[i].ctrl == op and s.players[op].score + 1 >= s.winScore) else 0)
    return O(v=v + ((d.energy or 0) + (d.power or 0)) * 0.5, hit=hit)


# Saving my unit by taking it out of the fight: only if I don't lose more there than the unit is worth
def keepsFight(s, me, top, c):
    i = s.showdown.bf
    op = other(me)
    m = model(s, me)
    hit = sclone(m)
    out = sclone(m)
    tg = list(top.cb.targets or [])
    for e in R.playFx(G.cd(s, top)):
        if e.kind == 'target':
            id_ = tg.pop(0) if tg else None
            if id_:
                simFx(hit, i, op, e, id_)
        elif e.kind in _FIELD_FX:
            simFx(hit, i, op, e)
    k = find_index(out.bfs[i].u[me], lambda u: u.iid == c.iid)
    if k < 0:
        return True
    out.bfs[i].u[me].pop(k)
    return fightValue(out, i, s.showdown.att, me) + max(1, G.hp(s, c)) * 0.6 > fightValue(hit, i, s.showdown.att, me)


# The opponent put a card on the stack: counter it, save the unit it aims at, use a combat trick, or let it resolve.
def react(s, me, level, top):
    d = G.cd(s, top)
    cards = quickCards(s, me, True)
    th = threatOf(s, me, top)
    tp = d.power or 0
    te = d.energy or 0

    def aims(x):
        f = G.find(s, x)
        return f and f.p == me
    aimsMine = any(aims(x) for x in (top.cb.targets or []))

    def isCounter(e):
        return (e.kind == 'counter' and not (e.maxE is not None and te > e.maxE) and not (e.maxP is not None and tp > e.maxP)
                and not (e.minP is not None and tp < e.minP) and not (e.mine and not aimsMine))
    counter = jfind(cards, lambda x: x.d.type == 'Spell' and any(isCounter(e) for e in R.playFx(x.d)))
    if counter is not None:
        if th.v >= (1.6 if level == 'pro' else 2 if hardish(level) else 2.5):
            return O(type='play', iid=counter.c.iid)
    if th.hit:  # save the unit: buff it out of reach, or blink / recall it
        f = G.find(s, th.hit.id)
        c = f.c
        incoming = nn(th.hit.e.n) if th.hit.e.op in ('dmg', 'dmgSplash') else INF
        for x in cards:
            if x.d.type != 'Spell':
                continue
            e = jfind(R.playFx(x.d), lambda y: y.kind == 'target' and y.side != 'enemy')
            if not e or not inc(G.candidates(s, me, O(e, src=x.c.iid)), c.iid):
                continue
            toughness = G.lethal(s, c) + (e.n if e.op == 'might' else G.hp(s, c) if e.op == 'double' else 0) - (c.dmg or 0)
            saves = (e.op == 'blink' or (e.op == 'hand' and th.hit.e.op != 'hand' and G.cd(s, c).supertype != 'Token')
                     or (e.op == 'recall' and f.zone == 'bf' and th.hit.e.where == 'bf') or (e.op in ('might', 'double') and toughness > incoming))
            if saves and e.op in ('hand', 'recall') and T(s.showdown) and f.zone == 'bf' and f.bf == s.showdown.bf and not keepsFight(s, me, top, c):
                continue
            if saves and worth(s, c) >= (x.d.energy or 0) * 0.6:
                return O(type='play', iid=x.c.iid, targets=[c.iid], bf=f.bf if f.zone == 'bf' else None)
        # the hit comes from an enemy unit (Rampage): remove that unit and the spell does nothing
        src = th.hit.get('from') and G.find(s, th.hit.get('from'))
        if src:
            for x in cards:
                if x.d.type != 'Spell':
                    continue
                e = jfind(R.playFx(x.d), lambda y: y.kind == 'target' and y.side != 'friendly')
                if not e or not inc(G.candidates(s, me, O(e, src=x.c.iid)), src.c.iid):
                    continue
                left = G.lethal(s, src.c) - (src.c.dmg or 0)
                shrinks = e.op == 'might' and isnum(e.n) and e.n < 0 and incoming + e.n < G.lethal(s, c) - (c.dmg or 0)
                if e.op in ('kill', 'hand', 'deck', 'banish') or (e.op in ('dmg', 'dmgSplash') and nn(e.n) >= left) or shrinks:
                    return O(type='play', iid=x.c.iid, targets=[src.c.iid], bf=src.bf if src.zone == 'bf' else None)
    return combatTrick(s, me, level, True) if T(s.showdown) else None


def next(s, me, menuLevel, mem):
    """The next action for seat `me` at a menu level (easy / normal / hard), or None when it is not the AI's move.
    mem: the AI's memory for this seat (an O kept between calls)."""
    return nextP(s, me, PROFILE.get(menuLevel) or menuLevel, mem)


def nextP(s, me, level, mem):
    global PLAN, ACTIVE, CUR
    if level == 'easy':
        raise ValueError("the 'easy' engine profile of ai.js is not ported (no menu level uses it)")
    prev, prevW, prevC = PLAN, ACTIVE, CUR
    PLAN = mem.plan if (T(mem.plan) and mem.planTurn == s.turn and s.active == me) else O()
    if not SIM:
        ACTIVE = mem.weights if mem.weights is not None else TUNED
        CUR = level
    try:
        return step(s, me, level, mem)
    finally:
        PLAN, ACTIVE, CUR = prev, prevW, prevC


# --- pro look-ahead ---
VARIANTS = [O(), O(noAttack=1), O(noSpell=1), O(aggro=1), O(noSpell=1, aggro=1)]


# a copy of the game where what I can't see (opponent's hand, both decks' order) is guessed at random
def guess(s, me):
    c = sclone(O({k: v for k, v in s.items() if k not in ('history', 'log')}), skip=('cd',))  # card data never changes during a game: shared
    c.history = []
    c.nohist = True
    c.log = []
    c.auto = O(p1=True, p2=True)  # a human in manual mode would stall the simulated game
    op = other(me)
    zo = c.players[op].zones
    hidden = [x for x in zo.hand if not x.rev]
    allc = G.shuffle([*hidden, *zo.main])
    k = len(hidden)
    zo.hand = [*[x for x in zo.hand if x.rev], *allc[:k]]
    zo.main = allc[k:]
    G.shuffle(c.players[me].zones.main)
    return c


def evalState(s, me):
    op = other(me)
    P = s.players

    def might(p):
        return jsum(G.hp(s, c) for c in unitsAll(s, p))
    if s.winner:
        return 1000 - s.turn if s.winner == me else -1000 + 2 * s.turn + 10 * P[me].score + 0.5 * (might(me) - might(op))

    def near(p):
        return max(0, P[p].score - s.winScore + 4) ** 2
    return (10 * (P[me].score - P[op].score) + ew('st_near') * (near(me) - near(op)) + ew('st_ctrl') * jsum(int(b.ctrl == me) - int(b.ctrl == op) for b in s.bfs)
            + ew('st_might') * (might(me) - might(op)) + ew('st_hand') * (len(P[me].zones.hand) - len(P[op].zones.hand)) + ew('st_runes') * (len(G.runesOf(s, me)) - len(G.runesOf(s, op))))


def _now():
    return time.time() * 1000


# Each candidate is played out on the same guessed copies of the game, one guess per round, rounds repeated while
# time allows (PRO_ROUNDS: a fixed number of rounds instead)
def proPick(s, me, cands, run):
    t0 = _now()
    sm = [0] * len(cands)
    n = [0] * len(cands)
    for r in range(PRO_ROUNDS or PRO_MAX):
        if not PRO_ROUNDS:
            dt = _now() - t0
            if r and (dt > 3 * PRO_MS or (r >= PRO_MIN and dt > PRO_MS)):
                break
        g = guess(s, me)
        for i, x in enumerate(cands):
            if sm[i] == -INF:
                continue
            v = run(sclone(g, skip=('cd',)), x)
            if v is None:
                sm[i] = -INF
            else:
                sm[i] += v
                n[i] += 1
    best = 0
    for i in range(len(cands)):
        if n[i] and sm[i] / n[i] > sm[best] / (n[best] or 1) + 0.01:
            best = i
    return cands[best]


def _key(s, me):
    return S(me) + '|' + S(s.turn) + '|' + S(s.rev)


def proAttack(s, me, m):
    key = _key(s, me)
    if _cache.attack == key:
        return sclone(_cache.attackMoves)  # a copy: the caller consumes what it gets
    cands = searchAttack(m, me, 6)
    seen = set(mkey(x.moves) for x in cands)
    ready = [u for u in m.base[me] if u.ready and u.m > 0]
    for moves in [greedyAttack(sclone(m), me), *[[O(iid=u.iid, to=i) for u in ready] for i in range(len(m.bfs))]]:
        k = mkey(moves)
        if moves and k not in seen:
            seen.add(k)
            cands.insert(1, O(moves=moves))
    if len(cands) < 2:
        return cands[0].moves if cands else []

    def run(c, cand):
        for a in movesToActs(c, me, cand.moves):
            G.apply(c, O(a, seat=me, p=me))
        return rollout(c, me, O(turn=c.turn, phase=4, q=[], main=99, att=1), PLAN)
    best = proPick(s, me, cands, run)
    _cache.attack = key
    _cache.attackMoves = best.moves
    return sclone(best.moves)


def proMain(s, me, alts):
    key = _key(s, me)
    if _cache.main == key:
        return sclone(_cache.mainActs)

    def run(c, acts):
        if acts and T(G.apply(c, O(acts[0], seat=me, p=me))):
            return None
        return rollout(c, me, O(turn=c.turn, phase=2 if acts else 3, q=[], main=1, att=0), PLAN)
    best = proPick(s, me, alts, run)
    _cache.main = key
    _cache.mainActs = best
    return sclone(best)


def rollout(c, me, mem, plan):
    global SIM
    SIM += 1
    try:
        return rolloutRun(c, me, mem, plan)
    finally:
        SIM -= 1


def rolloutRun(c, me, mem, plan):
    t0 = c.turn
    mems = {me: O(sclone(mem), plan=plan, planTurn=t0, sim=True), other(me): O(sim=True)}
    n = 0
    while n < 1200 and not c.winner and c.turn < t0 + 3:
        p = c.active
        a = nextP(c, p, 'hard', mems[p])
        if not a:
            p = other(p)
            a = nextP(c, p, 'hard', mems[p])
        if not a:
            break
        if T(G.apply(c, O(a, seat=p, p=p))):
            mems[p].q = []
            mems[p].err = (mems[p].err or 0) + 1
            if mems[p].err > 20:
                G.apply(c, O(type='endTurn', seat=p, p=p))
                mems[p].err = 0
        if len(c.history) > 40:
            del c.history[:]
        n += 1
    return evalState(c, me)


def planTurn(s, me, mem):
    key = _key(s, me)  # the server looks once before acting: same position, same plan
    if _cache.plan == key:
        mem.plan = _cache.planPlan
        mem.planTurn = s.turn
        return
    plan = proPick(s, me, VARIANTS, lambda c, p: rollout(c, me, mem, p))
    mem.plan = plan
    mem.planTurn = s.turn
    _cache.plan = key
    _cache.planPlan = plan


def step(s, me, level, mem):
    if s.phase != 'playing' or s.winner:
        return None
    if T(s.pending):
        return answer(s, me, level) if s.pending.to == me else None  # otherwise wait for the human
    if s.stage != 'main':
        return pregame(s, me, level)
    # the stack: answer the opponent's card (or let it resolve); resolve mine once the opponent let it through
    top = s.chain[-1] if s.chain else None
    if top is not None:
        if top.cb.by != me:
            return None if top.cb.seen else (react(s, me, level, top) or O(type='chainPass'))
        return O(type='chainResolve') if top.cb.seen else None
    if mem.turn != s.turn and s.active == me:
        mem.turn = s.turn
        mem.q = []
        mem.phase = 0
        mem.pool = None
        mem.att = 0
        mem.main = 0
        mem.post = 0
    # showdown: finish bringing my attackers in, then act with Focus (trick or pass)
    sd = s.showdown
    if T(sd):
        q = mem.q[0] if mem.q else None
        if sd.fresh and sd.att == me and s.active == me and q and q.type == 'move' and q.to.bf == sd.bf:
            return mem.q.pop(0)
        if sd.focus != me:
            return None
        return combatTrick(s, me, level, False) or O(type='pass')
    if s.active != me:
        return None
    if len(mem.q):
        return mem.q.pop(0)

    def ph_start():
        return [O(type='startTurn')] if s.started != s.turn else []

    def ph_plan():
        global PLAN
        if level == 'pro' and not mem.sim and mem.planTurn != s.turn:
            planTurn(s, me, mem)
            PLAN = mem.plan
        return []

    def ph_main():
        a = phaseMain(s, me, level)
        if a:
            mem.main = pp(mem.main)
            if mem.main < 15:
                mem.phase -= 1
        return a

    def ph_equip():
        return phaseEquip(s, me, level)

    def ph_attack():
        a = phaseAttack(s, me, level)
        if a:
            mem.att = pp(mem.att)
            if mem.att < 3:
                mem.phase -= 1
        return a

    def ph_post():  # after the fights: what is left, battlefield units onto the battlefields just conquered first
        a = phaseMain(s, me, level, True)
        if a:
            mem.post = pp(mem.post)
            if mem.post < 15:
                mem.phase -= 1
        return a

    def ph_end():
        return [O(type='endTurn')]
    phases = [ph_start, ph_plan, ph_main, ph_equip, ph_attack, ph_post, ph_end]
    while mem.phase < len(phases):
        i = mem.phase
        mem.phase = i + 1
        mem.q = phases[i]()
        if mem.q:
            return mem.q.pop(0)
    return None


def mullPick(s, me, level):
    # the hand must put a unit on the board on turn 1-2: cheap units are kept, the rest goes by cost (spells before units)
    hand = [O(c=c, d=G.cd(s, c), e=G.cd(s, c).energy or 0, p=G.cd(s, c).power or 0) for c in s.players[me].zones.hand]
    z = s.players[me].zones
    costs = [d.energy or 0 for d in (G.cd(s, c) for c in [*z.main, *z.hand]) if d.type == 'Unit']
    cap = 2 if len([e for e in costs if e <= 2]) >= 6 else 3
    digs = len(costs) >= 8

    def early(x):
        return x.d.type == 'Unit' and x.e <= cap and (x.d.might or 0) > 0

    def curve(x):
        return x.d.type == 'Unit' and x.e <= cap + 1 and (x.d.might or 0) > 0

    def bad(x):
        return x.e + x.p + (0 if x.d.type == 'Unit' else 0.5) - (10 if early(x) else 3 if curve(x) else 0)
    worst = srt(list(hand), lambda a, b: bad(b) - bad(a))
    limit = 4 if level == 'pro' else 5 if hardish(level) else 6
    out = [x for x in worst if x.e >= limit and not early(x)][:2]

    def more(ok):
        for x in worst:
            if len(out) < 2 and not inc(out, x) and ok(x):
                out.append(x)
    if not digs:
        return [x.c.iid for x in out]
    if not any(early(x) for x in hand):
        more(lambda x: not early(x))
    elif hardish(level) and len([x for x in hand if curve(x)]) < 2:
        more(lambda x: not curve(x) and x.e >= 3)
    return [x.c.iid for x in out]


def mulligan(s, me, menuLevel):
    return mullPick(s, me, PROFILE.get(menuLevel) or menuLevel)


def forget():
    """an action of mine was refused: the pro's cached choice for this board must not be replayed"""
    _cache.main = None
    _cache.attack = None


# rules.js spellFx: spell effects the AI understands (the discard prompt reads it)
_SF_WIPE = jre(r'Kill all units', 'i')
_SF_DMGALL = jre(r'Deal (\d+) to all enemy units at a battlefield', 'i')
_SF_KILL = jre(r'Kill an? (?:enemy )?unit(?: at a battlefield)?(?: with (\d+) :rb_might: or less)?', 'i')
_SF_ATBF = jre(r'at a battlefield', 'i')
_SF_DMG = jre(r'Deal (\d+) to an? (?:enemy )?unit( at a battlefield)?', 'i')
_SF_DRAW = jre(r'^\s*Draw (\d+)\.?\s*$', 'i')


def spellFx(text):
    t = _PARENS.sub('', text or '')
    if _SF_WIPE.search(t):
        return O(kind='wipe')
    m = _SF_DMGALL.search(t)
    if m:
        return O(kind='dmgAll', n=int(m.group(1)))
    m = _SF_KILL.search(t)
    if m:
        return O(kind='kill', max=int(m.group(1)) if m.group(1) else 99, bfOnly=_SF_ATBF.search(m.group(0)) is not None)
    m = _SF_DMG.search(t)
    if m:
        return O(kind='dmg', n=int(m.group(1)), bfOnly=bool(m.group(2)))
    m = _SF_DRAW.search(t)
    if m:
        return O(kind='draw', n=int(m.group(1)))
    return None
