"""Port of game.js: game state + reducer (apply), the view of a seat (viewFor), combat, the effect queue and triggers.
Line-for-line transliteration: same names, same order of operations, same log messages, so that a game replayed here
gives the same state as in the JS engine (checked by engine/parity)."""
import json
import math
import random
import re
import time

from . import rules as R
from .jsobj import O, at as idx, last, truthy, S, num, jsort, uniq, jre, js_split, js_replace, loads, dumps, clone

SEATS = ['p1', 'p2']
ZONES = ['hand', 'main', 'runeDeck', 'runes', 'base', 'legend', 'champion', 'trash', 'banish']
HIDDEN_ZONES = ['main', 'runeDeck']
HISTORY_MAX = 60
INF = float('inf')

# Math.random of the engine (the parity runner replaces it with the numbers the JS engine drew)
RNG = [random.random]


def jsrandom():
    return RNG[0]()


def now_ms():
    return int(time.time() * 1000)


def inc(arr, x):
    """arr.includes(x): identity for objects (cards), equality for the rest."""
    if arr is None:
        return False
    if isinstance(x, dict):
        for y in arr:
            if y is x:
                return True
        return False
    for y in arr:
        if y is x or (y == x and type(y) is not bool and type(x) is not bool) or (type(y) is bool and type(x) is bool and y == x):
            return True
    return False


def index_of(arr, x):
    for i, y in enumerate(arr):
        if y is x or (not isinstance(x, dict) and y == x and isinstance(y, bool) == isinstance(x, bool)):
            return i
    return -1


def find_index(arr, f):
    for i, y in enumerate(arr):
        if f(y):
            return i
    return -1


def ffind(arr, f):
    for y in arr:
        if f(y):
            return y
    return None


def remove(arr, x):
    """arr.splice(arr.indexOf(x), 1) when present."""
    i = index_of(arr, x)
    if i >= 0:
        arr.pop(i)
    return i


def ens(o, k, factory=O):
    """(o.k || (o.k = factory()))"""
    v = o.get(k)
    if not truthy(v):
        v = o[k] = factory()
    return v


def fxq(s):
    return ens(s, 'fxQueue', list)


def tail(arr, k):
    """arr.slice(z0(k)): the last k items (none for k = 0)."""
    return arr[-k:] if k else []


def mg(*ds):
    """{ ...a, ...b, ... }"""
    o = O()
    for d in ds:
        if d:
            o.update(d)
    return o


def splice(arr, start, n=None):
    """arr.splice(start, n) with n given (undefined counts as 0)."""
    if start < 0:
        start = max(0, len(arr) + start)
    n = 0 if n is None else max(0, int(n))
    out = arr[start:start + n]
    del arr[start:start + n]
    return out


def hp_desc(s):
    return lambda a, b: hp(s, b) - hp(s, a)


def hp_asc(s):
    return lambda a, b: hp(s, a) - hp(s, b)


def en_desc(s):
    return lambda a, b: (cd(s, b).energy or 0) - (cd(s, a).energy or 0)


def sorted_(arr, cmp):
    return jsort(list(arr), cmp)


def n0(x):
    """x || 0 for a number field."""
    return x if x else 0


def jmax(*a):
    return max(a) if a else -INF


def jmin(*a):
    return min(a) if a else INF


def new_player():
    z = O()
    for k in ZONES:
        z[k] = []
    return O(zones=z, score=0, xp=0, deckName='', pool=new_pool())


def new_pool():
    return O(e=0, p=[])


POOL_FOR = O(Spell=['spell'], Unit=['ug', 'unit'], Gear=['ug', 'gear'])


def withPool(s, p, kinds, fn):
    """pool.r: resources that only pay for some things (R.addOnly); fn runs with those allowed for `kinds` in the pool, spent first"""
    pool = s.players.get(p) and s.players[p].pool
    r = [x for x in pool.r if x.k in kinds] if (pool and pool.r) else []
    if not r:
        return fn()
    E = sum(x.e for x in r)
    Q = sum(x.p for x in r)
    pool.r = [x for x in pool.r if x.k not in kinds]
    pool.e += E
    pool.p = ['any'] * Q + pool.p
    e0, n0 = pool.e, len(pool.p)
    ret = fn()
    if s.players[p].pool is not pool:
        return ret
    ue = min(E, max(0, e0 - pool.e))
    uq = min(Q, max(0, n0 - len(pool.p)))
    pool.e -= E - ue
    del pool.p[:Q - uq]
    for x in r:
        a, b = min(x.e, ue), min(x.p, uq)
        ue -= a
        uq -= b
        if x.e - a or x.p - b:
            pool.r.append(O(k=x.k, e=x.e - a, p=x.p - b))
    if not pool.r:
        pool.pop('r', None)
    return ret


def poolFor(s, p, type_):
    """the pool as a card of this type sees it (AI planning)"""
    pool = s.players[p].pool or new_pool()
    r = [x for x in (pool.r or []) if x.k in (POOL_FOR.get(type_) or [])]
    return O(e=pool.e + sum(x.e for x in r), p=[y for x in r for y in ['any'] * x.p] + pool.p) if r else pool


def newState():
    return O(
        phase='lobby',
        seats=O(p1=None, p2=None),
        solo=False,
        players=O(p1=new_player(), p2=new_player()),
        bfs=[],
        turn=0, active='p1', first='p1',
        winScore=8,
        log=[], history=[], seq=0, iid=0, rev=0,
    )


def shuffle(a):
    for i in range(len(a) - 1, 0, -1):
        j = math.floor(jsrandom() * (i + 1))
        a[i], a[j] = a[j], a[i]
    return a


def other(p):
    return 'p2' if p == 'p1' else 'p1'


def mk(s, cid, owner):
    s.iid += 1
    return O(iid='c' + S(s.iid), cid=cid, owner=owner, ex=False, dmg=0, buff=0, tb=0, st=False, fd=False, rev=False)


_anim = {}
_EMPTY = O()


def cd(s, c):
    d = (s.cd and s.cd.get(c.cid)) or None
    if d is None:
        d = _EMPTY
    if c.cpy and s.cd.get(c.cpy) and any(g.att == c.iid and g.spec for p in SEATS for g in s.players[p].zones.base):  # Shady Spectacles
        d = s.cd[c.cpy]
    if not c.anim or d.type != 'Gear':
        return d
    x = _anim.get(id(d))
    if x is None or x[0] is not d:
        x = (d, O(d, type='Unit', might=d.energy or 0))
        _anim[id(d)] = x
    return x[1]


def gearOn(s, c):
    return [g for p in SEATS for g in s.players[p].zones.base if g.att == c.iid and cd(s, g).type == 'Gear']


KW_ADD = ['assault', 'shield', 'deflect', 'disarm', 'hunt']
KW_OR = ['tank', 'ganking', 'backline']


def isMech(s, c):
    return inc(cd(s, c).tags or [], 'Mech') or (cd(s, c).type == 'Unit' and any(cd(s, g).name == 'Experimental Hexplate' for g in gearOn(s, c)))


def kwOf(s, c):
    k = O(R.kw(cd(s, c).text))
    for g in gearOn(s, c):
        x = R.kw(cd(s, c).text if cd(s, g).name == 'Svellsongur' else cd(s, g).text)
        for n in ['assault', 'shield', 'hunt', 'deflect', 'disarm']:
            k[n] += x[n]
        for n in KW_OR:
            k[n] = k[n] or x[n]
    if c.tg:
        k.ganking = True

    def add(x):
        if not x:
            return
        for n in KW_ADD:
            k[n] += x.get(n) or 0
        for n in KW_OR:
            k[n] = k[n] or x.get(n)
    for x in selfStatic(s, c).kw:
        add(x)
    if s.bfs is not None and cd(s, c).type == 'Unit':
        kwAuraOn(s, c, add)
    if not k.ganking and c.owner and any(g.att and cd(s, g).name == "Shurelya's Requiem" for q in SEATS for g in s.players[q].zones.base):
        p = c.owner
        b = ffind(s.bfs, lambda b: inc(b.units[p], c))
        here = b.units[p] if b else s.players[p].zones.base
        if any(cd(s, g).name == "Shurelya's Requiem" for u in here for g in gearOn(s, u)):
            k.ganking = True
    if s.bfs is not None and any(b.gear and (len(b.gear.p1) or len(b.gear.p2)) for b in s.bfs):
        b = ffind(s.bfs, lambda b: inc(b.units.p1, c) or inc(b.units.p2, c))
        side = b and ('p1' if inc(b.units.p1, c) else 'p2')
        if b and b.gear:
            for g in b.gear[side]:
                add(R.deployKw(cd(s, g).text))
    L = c.owner and legendOf(s, c.owner)
    ln = L and cd(s, L).name
    if ln == 'Rumble, Mechanized Menace' and isMech(s, c):
        k.shield += 1
    if ln == 'Lucian, Purifier':
        k.assault += len([g for g in gearOn(s, c) if re.search(r'\[Equip\]', cd(s, g).text or '')])
    if (k.temporary or c.tmpT) and s.bfs is not None and bfName(s, bfOf(s, c)) == 'Black Flame Altar':
        k.shield += 1
    if s.bfs is not None:
        champKw(s, c, k)
    return k


KW_OWN_CODE = {'Lillia, Protector of Dreams', 'Rumble, Hotheaded', 'Taric, Protector', "Shurelya's Requiem", "Spirit's Refuge", 'Black Flame Altar', "Rek'Sai, Breacher", 'Windswept Hillock'}


def kwAuraOn(s, c, add):
    p = ffind(SEATS, lambda q: inc(s.players[q].zones.base, c) or any(inc(b.units[q], c) for b in s.bfs))
    if not p:
        return
    at = find_index(s.bfs, lambda b: inc(b.units[p], c))
    d = cd(s, c)
    srcs = [(x, -1, None) for x in s.players[p].zones.base] + [(x, i, None) for i, b in enumerate(s.bfs) for x in b.units[p]] + \
        ([(s.bfs[at].card, at, True)] if at >= 0 and s.bfs[at].card else [])
    for src, loc, isBf in srcs:
        sd = cd(s, src)
        if sd.name in KW_OWN_CODE or src.att:
            continue
        for a in R.kwAuras(sd.text):
            if (a.any and not isBf) or (isBf and not a.any) or (a.notSelf and src is c) or (a.here and loc != at) or (a.atBf and loc < 0):
                continue
            if (a.tag and not inc(d.tags or [], a.tag)) or (a.token and not isToken(s, c)):
                continue
            add(a.kw)


NO_STATIC = O(might=0, kw=[], ready=False)


def selfStatic(s, c):
    L = R.statics(cd(s, c).text)
    if not L:
        return NO_STATIC
    xp = (s.players and s.players.get(c.owner) and s.players[c.owner].xp) or 0
    out = O(might=0, kw=[], ready=False)
    for x in L:
        if (x.emp and not c.emp) or (x.lv and xp < x.lv):
            continue
        out.might += x.might
        if x.kw:
            out.kw.append(x.kw)
        if x.ready:
            out.ready = True
    return out


def gearAt(s, b, p):
    bf = idx(s.bfs, b)
    return ((bf and bf.gear) or _EMPTY).get(p) or []


def bgear(bf, p):
    if not bf.gear:
        bf.gear = O(p1=[], p2=[])
    return bf.gear[p]


def roleOf(s, p, bf):
    return ('a' if p == s.showdown.att else 'd') if (s.showdown and bf is not None and s.showdown.bf == bf and _combatAt(s, bf)) else None  # no roles in a non-combat showdown


_PER_GEAR = re.compile(r'I have \+(\d+) :rb_might: for each friendly gear')


def hp(s, c, role=None):
    d = cd(s, c)
    k = kwOf(s, c)
    eq = 0
    for g in gearOn(s, c):
        eq += (cd(s, g).might or 0) * (2 if d.name == 'Gearhead' else 1) + selfStatic(s, g).might + (2 if cd(s, g).name == 'Brutalizer' and g.attT == s.turn else 0)
    perGear = _PER_GEAR.search(d.text or '')
    own = int(perGear.group(1)) * len([g for q in SEATS for g in s.players[q].zones.base if g.owner == c.owner and cd(s, g).type == 'Gear']) if perGear else 0
    n = max(0, (d.might or 0) + selfStatic(s, c).might + own + eq + (c.buff or 0) + (c.tb or 0) + auraBonus(s, c, d) + champMight(s, c, d) +
            (k.assault + (c.ta or 0) if role == 'a' else k.shield + (c.ts or 0) if role == 'd' else 0))
    return min(n, max(1, n - 8)) if (c.st and c.owner and nearName(s, c, other(c.owner), 'Leona, Zealot')) else n


def nearName(s, c, q, n):
    b = bfOf(s, c)
    return b >= 0 and any(u is not c and cd(s, u).name == n for u in s.bfs[b].units[q])


def onBoardNamed(s, p, n):
    return any(cd(s, u).name == n for u in unitsOf(s, p))


def spentPower(s, p):
    x = (s.spentP or _EMPTY).get(p)
    return x.n if x and x.turn == s.turn else 0


def champMight(s, c, d):
    p = c.owner
    if not p or not s.players.get(p):
        return 0
    n = 0
    if (c.buff or 0) > 0 and nearName(s, c, p, 'Lee Sin, Centered'):
        n += 2
    n += cardMight(s, c, d, p)
    if d.supertype != 'Champion':
        return n
    b = bfOf(s, c)
    nm = d.name
    if nm == 'Dr. Mundo, Expert':
        return n + len(s.players[p].zones.trash)
    if nm == 'Draven, Showboat':
        return n + s.players[p].score
    if nm == 'Master Yi, Meditative':
        return n + (4 if len(s.players[p].zones.runes) >= 8 else 0)
    if nm == 'Sett, Kingpin':
        return n + (len([u for u in s.bfs[b].units[p] if (u.buff or 0) > 0]) if b >= 0 else 0)
    if nm == 'Illaoi, Prophet of the Great Kraken':
        return n + len([u for u in unitsOf(s, p) if isToken(s, u)])
    if nm == 'Seraphine, Not Alone':
        return n + len([u for u in unitsOf(s, p) if u is not c and u.ex])
    if nm == 'Kennen, Keeper of Balance':
        return n + (2 if b >= 0 and any(u.st for u in s.bfs[b].units[other(p)]) else 0)
    if nm == 'Sivir, Mercenary':
        return n + (2 if spentPower(s, p) >= 2 else 0)
    if nm == 'Kayle, Justified':
        return n + (2 * (c.empN or 1) if c.emp else 0)
    if nm == 'Fiora, Peerless':
        one = b >= 0 and ((s.showdown and s.showdown.bf == b) or s.fighting == b) and all(len([u for u in s.bfs[b].units[q] if cd(s, u).type == 'Unit']) == 1 for q in SEATS)
        return n + ((d.might or 0) + (c.buff or 0) + (c.tb or 0) if one else 0)
    return n


def champKw(s, c, k):
    d = cd(s, c)
    p = c.owner
    if not p or not s.players.get(p):
        return
    if c.tdf is not None and c.tdf == s.turn:
        k.deflect += c.tdn or 2
    if isToken(s, c) and d.type == 'Unit' and onBoardNamed(s, p, 'Lillia, Protector of Dreams'):
        k.tank = True
    if inc(d.tags or [], 'Mech') and onBoardNamed(s, p, 'Rumble, Hotheaded'):
        k.assault += 1
    if nearName(s, c, p, 'Taric, Protector'):
        k.shield += 1
    cardKw(s, c, k, d, p)
    if d.supertype != 'Champion':
        return
    b = bfOf(s, c)
    nm = d.name
    if nm == 'Fiora, Victorious':
        if not c._kw:
            c._kw = 1
            m = 0
            try:
                m = hp(s, c)
            finally:
                c.pop('_kw', None)
            if m >= 5:
                k.deflect += 1
                k.ganking = True
                k.shield += 1
    elif nm == 'Sivir, Mercenary':
        if spentPower(s, p) >= 2:
            k.ganking = True
    elif nm in ('Galio, Indefatigable', 'Ezreal, Dashing', 'Graves, Blasting Through'):
        k.noDmg = True
    elif nm == 'Orianna, Exquisite':
        if not (b >= 0 and (len(gearAt(s, b, p)) or any(len(gearOn(s, u)) for u in s.bfs[b].units[p]))):
            k.noDmg = True
    elif nm in ('Caitlyn, Patrolling', 'Soraka, Wanderer'):
        k.last = True


def oneOther(s, c, p):
    """at a battlefield with exactly one other unit you control"""
    b = bfOf(s, c)
    return b >= 0 and len([u for u in s.bfs[b].units[p] if u is not c and cd(s, u).type == 'Unit']) == 1


def cardMight(s, c, d, p):
    n = 0
    hh = len([g for g in gearOn(s, c) if cd(s, g).name == 'Hand Hammer'])
    if hh and oneOther(s, c, p):
        n += 2 * hh
    if d.name == 'Spiderling':
        b0 = bfOf(s, c)
        if b0 >= 0:
            n += len([u for u in s.bfs[b0].units[p] if u is not c and cd(s, u).name == d.name])
    if (c.buff or 0) > 0 and d.name == 'Wizened Elder':
        n += 1
    if d.name == 'Trusty Ramhound':
        b0 = bfOf(s, c)
        here = s.bfs[b0].units[p] if b0 >= 0 else s.players[p].zones.base
        if any(u is not c and cd(s, u).type == 'Unit' for u in here):
            n += 1
    if d.name == 'Prepared Neophyte' and (s.spell4 or _EMPTY).get(p) == s.turn:
        n += 4
    if d.name == 'Wily Newtfish' and (s.xpT or _EMPTY).get(p) == s.turn:
        n += 1
    if d.name == 'Petal Pixie':
        b0 = bfOf(s, c)
        if b0 >= 0:
            n += len([u for u in s.bfs[b0].units[p] if u.tmpT or R.kw(cd(s, u).text).temporary])
    if d.name == 'Crimson Pigeons':
        b0 = bfOf(s, c)
        sd = s.showdown
        if b0 >= 0 and sd and sd.bf == b0 and sd.att == p and any(u is not c and cd(s, u).type == 'Unit' for u in s.bfs[b0].units[p]):
            n += 2
    if d.name == 'Overloaded Traveler':
        b0 = bfOf(s, c)
        if b0 >= 0 and any('[Deploy]' in (cd(s, g).text or '') for g in gearAt(s, b0, p)):
            n += 1
    if c.emp:
        n += 2 * len([u for u in unitsOf(s, p) if u.emp and cd(s, u).name == 'Aurok General'])
    if d.type == 'Unit':
        n += len([g for g in s.players[p].zones.base if g.emp and cd(s, g).name == 'Rage Amplifier'])
    if (c.buff or 0) > 0 and (s.buffPlus or _EMPTY).get(p) == s.turn:
        n += 1
    b = bfOf(s, c)
    if b >= 0 and ((s.showdown and s.showdown.bf == b) or s.fighting == b) and len([u for u in s.bfs[b].units[p] if cd(s, u).type == 'Unit']) == 1:
        n += (2 if d.name == 'Wielder of Water' else 0) + len([g for g in s.players[p].zones.base if cd(s, g).name == 'Mask of Foresight'])
    return n


def cardKw(s, c, k, d, p):
    if d.name == 'Disciple of Shen' and not oneOther(s, c, p):  # its [Shield 3] is conditional
        k.shield -= 3
    if d.name == 'Sacred Protector' and not oneOther(s, c, p):
        k.noDmg = True
    if (c.buff or 0) > 0:
        if d.name == 'Bilgewater Bully':
            k.ganking = True
        if not k.deflect and any(cd(s, g).name == "Spirit's Refuge" for g in s.players[p].zones.base):
            k.deflect = 1
    if d.name == 'Ancient Warmonger':
        b0 = bfOf(s, c)
        k.assault += (len([u for u in s.bfs[b0].units[other(p)] if cd(s, u).type == 'Unit']) if b0 >= 0 else 0) - 1
    if d.name == 'Raging Soul' and (s.discT or _EMPTY).get(p) == s.turn:
        k.assault += 1
        k.ganking = True
    if d.name == 'Wily Newtfish' and (s.xpT or _EMPTY).get(p) == s.turn:
        k.ganking = True
    if inc(d.tags or [], 'Mech') and any(cd(s, u).name == 'Clanging Sentry' for u in unitsOf(s, p)):
        k.disarm = max(k.disarm or 0, 1)
    if d.name == 'Repair Specialist':
        k.assault += len([g for g in s.players[p].zones.base + [g for i in range(len(s.bfs)) for g in gearAt(s, i, p)] if cd(s, g).type == 'Gear']) - 1


def noHurt(s, c):
    d = cd(s, c)
    if d.name == 'Kayn, Unleashed' and c.moves and c.moves.turn == s.turn and c.moves.n >= 2:
        return True
    if d.name == 'Ambessa, The Wolf' and c.emp:
        b = bfOf(s, c)
        return not (b >= 0 and ((s.showdown and s.showdown.bf == b) or s.fighting == b))
    return False


def champReady(s, p, c, d):
    nm = d.name
    if nm == 'Leona, Zealot':
        return s.players[other(p)].score >= s.winScore - 3
    if nm == 'Vayne, Hunter':
        return any(b.ctrl == other(p) for b in s.bfs)
    if nm == 'Xin Zhao, Vigilant':
        return len([u for u in s.players[p].zones.base if u is not c and cd(s, u).type == 'Unit']) >= 2
    return False


def lethal(s, c):
    return 1 if ((s.decree == s.turn or c.doom == s.turn) and (c.dmg or 0) > 0) else max(1, hp(s, c))


def dmgChoice(s, n, W):
    for g in [0, 1, 2]:
        if n <= 0:
            return False
        us = [u for u in W if (0 if u.tank else 2 if u.backline else 1) == g and lethal(s, u.c) > u.dmg]
        need = sum(lethal(s, u.c) - u.dmg for u in us)
        if n < need:
            return len(us) > 1
        n -= need
    return False


def hurt(s, c, n):
    if n is not None and n > 0:
        c.hurtT = s.turn
    if not (n is not None and n > 0):
        return 0
    if noHurt(s, c):
        log(s, f'{name(s, c)} ne subit pas de dégâts.')
        return 0
    if c.dbl is not None and c.dbl == s.turn:
        n *= 2
    if c.prevent is not None and c.prevent == s.turn:
        if c.preventN:
            k = min(n, c.preventN)
            n -= k
            c.preventN -= k
            if not c.preventN:
                c.prevent = None
            log(s, f"{S(k)} dégât{'s' if k > 1 else ''} à {name(s, c)} prévenu{'s' if k > 1 else ''}.")
            if not n:
                return 0
        else:
            c.prevent = None
            log(s, f'Les dégâts à {name(s, c)} sont prévenus.')
            return 0
    c.dmg = (c.dmg or 0) + n
    return n


def bonusDmg(s, p, c=None):
    return (1 if p and onBoardNamed(s, p, 'Annie, Fiery') else 0) + \
        (3 * sum(len([g for g in gearOn(s, u) if cd(s, g).name == "Rabadon's Deathcrown"]) for u in unitsOf(s, p)) if p else 0) + \
        (1 if c and idx(s.bfs, bfOf(s, c)) and bfName(s, bfOf(s, c)) == 'Void Gate' else 0)


def auraBonus(s, c, d):
    if d.type != 'Unit':
        return 0
    f = None
    for p in SEATS:
        if inc(s.players[p].zones.base, c):
            f = O(p=p, bf=None)
        for i, b in enumerate(s.bfs):
            if inc(b.units[p], c):
                f = O(p=p, bf=i)
    if not f:
        return 0
    n = 0
    xp = s.players[f.p].xp or 0
    srcs = [(x, None) for x in s.players[f.p].zones.base] + [(x, None) for x in s.players[f.p].zones.legend] + [(x, i) for i, b in enumerate(s.bfs) for x in b.units[f.p]]
    for src, at in srcs:
        for a in R.auras(cd(s, src)):
            if a.who != 'mine' or (a.level and xp < a.level) or (a.notSelf and src is c):
                continue
            if a.here and (at is None or at != f.bf):
                continue
            if (a.tag and not inc(d.tags or [], a.tag)) or (a.token and d.supertype != 'Token'):
                continue
            n += a.n
    b = f.bf is not None and s.bfs[f.bf].card
    if b:
        for a in R.auras(cd(s, b)):
            if a.who == 'any' and (not a.champion or d.supertype == 'Champion'):
                n += a.n
    lg = legendOf(s, f.p) and cd(s, legendOf(s, f.p)).name
    sd0 = s.showdown
    if lg == 'Master Yi, Wuju Bladesman' and sd0 and f.bf is not None and sd0.bf == f.bf and sd0.att != f.p and len(s.bfs[f.bf].units[f.p]) == 1:
        n += 2
    if lg == 'Master Yi, Wuju Master' and (s.players[f.p].xp or 0) >= 6:
        n += 1
    if sd0 and f.bf is not None and sd0.bf == f.bf and sd0.att == f.p and s.bfs[f.bf].ctrl == other(f.p):
        al = legendOf(s, other(f.p))
        if al and cd(s, al).name == 'Ahri, Nine-Tailed Fox':
            n -= 1
    if b:
        bn = cd(s, b).name
        sd = s.showdown
        if bn == 'Kinkou Temple' and (kwOf(s, c).tank or c.tt):
            n += 1
        if bn == 'Brush' and any(t in ['Bird', 'Cat', 'Dog', 'Poro', 'Ivern'] for t in (d.tags or [])):
            n += 1
        if bn == 'Forbidding Waste' and sd and sd.bf == f.bf and sd.att != f.p and len(s.bfs[f.bf].units[f.p]) == 1:
            n -= 2
    return n


def isToken(s, c):
    return cd(s, c).supertype == 'Token' or bool(c.reflect)


def toTrash(s, c):
    if isToken(s, c):
        return
    c.update(ex=False, dmg=0, buff=0, tb=0, ta=0, ts=0, tt=False, st=False, fd=False, att=None, emp=False)
    s.players[c.owner].zones.trash.insert(0, c)


def attached(s, p, g, u):  # "As this is attached to a unit"
    if cd(s, g).name != 'Shady Spectacles':
        return
    g.spec = False
    fxq(s).append(O(who='self', kind='target', op='copyMark', n=0, side='friendly', where='any', max=None, notIid=u.iid, by=p, card='Shady Spectacles', src=g.iid))
    if not s.fxRun:
        runFx(s)


def detach(s, c):
    for g in gearOn(s, c):
        g.att = None
    c.att = None


def scoredOf(s, p):
    return ens(s, 'scored', lambda: O(p1=[], p2=[]))[p]


def conquer(s, b, p, open=None):
    bf = s.bfs[b]
    pl = s.players[p]
    nm = name(s, bf.card) if bf.card else 'un champ de bataille'
    wasOpen = open if open is not None else bf.ctrl is None
    bf.ctrl = p
    ct = ens(s, 'conqT').get(p)
    s.conqT[p] = ct if (ct and ct.turn == s.turn) else O(turn=s.turn, list=[])
    s.conqT[p].list.append(b)
    for c in bf.units[p]:
        c.conqT = s.turn
    twiceC = 2 if any(cd(s, u).name == 'Red Brambleback' for u in bf.units[p]) else 1
    for j in range(twiceC):
        for c in list(bf.units[p]):
            trigger(s, c, 'conquer', p, b, O(wasOpen=wasOpen))
    bfTrigger(s, b, 'conquer', p)
    legendTrigger(s, p, 'conquer', O(bf=b))
    for g in list(gearAt(s, b, p)):
        deployTrigger(s, g, 'conquer', p, b)
    for c in [c for c in bf.units[p] if c.pursuit == s.turn]:
        fxq(s).append(O(who='self', kind='may', text=f'Ramener {name(s, c)} dans votre base (Relentless Pursuit) ?', fx=[O(who='self', kind='selfBase')], ai=False, by=p, card='Relentless Pursuit', src=c.iid))
    if auto(s, p):
        for r in [c for c in s.players[p].zones.trash if cd(s, c).name == 'Super Mega Death Rocket!, Jinx']:
            fxq(s).append(O(who='self', kind='may', text='Défausser 1 carte pour reprendre Super Mega Death Rocket! en main ?', cond='hand', fx=[O(who='self', kind='discard', n=1), O(who='self', kind='fromTrashToHand')], by=p, card='Super Mega Death Rocket!, Jinx', src=r.iid))
    if not s.fxRun and s.fxQueue and len(s.fxQueue):
        runFx(s)
    sc = scoredOf(s, p)
    if inc(sc, b):
        log(s, f'{seatName(s, p)} reprend {nm} (déjà marqué ce tour : pas de point).')
        return
    if monument(s, b, p):
        log(s, f'{seatName(s, p)} conquiert {nm} : pas de point avant son 3e tour (Forgotten Monument).')
        return
    sc.append(b)
    if auto(s, p):
        huntXp(s, b, p, 'conquête')
    if pl.score >= s.winScore - 1 and not all(inc(sc, i) for i in range(len(s.bfs))):
        n = draw(s, p, 1)
        log(s, f'⚔ {seatName(s, p)} conquiert {nm}. Point final : il faut avoir marqué chaque champ de bataille ce tour, {seatName(s, p)} pioche {S(n)} carte à la place.')
        return
    if otterpus(s, p):
        k = draw(s, p, 1)
        log(s, f'⚔ {seatName(s, p)} conquiert {nm} : Otterpus, il pioche {S(k)} au lieu de marquer.')
        return
    if not addScore(s, p, 1):
        return
    log(s, f'⚔ {seatName(s, p)} conquiert {nm} (+1 point, total {S(pl.score)}).')
    winCheck(s, p)


def noScore(s, p):  # Tianna Crownguard: "opponents can't score points"
    return any(cd(s, u).name == 'Tianna Crownguard' for b in s.bfs for u in b.units[other(p)])


def addScore(s, p, n):
    if noScore(s, p):
        log(s, f'Tianna Crownguard : {seatName(s, p)} ne marque pas.')
        return 0
    s.players[p].score += n
    ptsScored(s, p)
    return n


def winCheck(s, p):
    me = s.players[p].score
    op = s.players[other(p)].score
    if me >= s.winScore and me > op and not s.winner:
        s.winner = p
        log(s, f'🏆 {seatName(s, p)} atteint {S(me)} points et gagne la partie !')


def syncCtrl(s):
    for b in s.bfs:
        if b.ctrl and not len(b.units[b.ctrl]):
            b.ctrl = None
        h = b.hidden and idx(b.hidden, 0)
        if h and b.ctrl != h.owner:
            xs = b.hidden[:]
            del b.hidden[:]
            for x in xs:
                toTrash(s, x)
                log(s, f'La carte cachée de {seatName(s, x.owner)} ({name(s, x)}) est révélée et défaussée : champ de bataille perdu.')


def _onboard(f):
    return f.zone in ('bf', 'base')


def kill(s, f):
    if f.arr is not None:
        f.i = index_of(f.arr, f.c)
        if f.i < 0:
            return
    ga = f.p and cd(s, f.c).type == 'Unit' and _onboard(f) and ffind(gearOn(s, f.c), lambda g: cd(s, g).name == 'Guardian Angel')
    if ga:
        gf = find(s, ga.iid)
        if gf:
            splice(gf.arr, gf.i, 1)
            ga.att = None
            toTrash(s, ga)
        remove(f.arr, f.c)  # not f.i: in a base, removing the Angel just shifted the unit's index
        f.c.update(dmg=0, ex=True)
        s.players[f.p].zones.base.append(f.c)
        log(s, f'{name(s, f.c)} ne meurt pas : Guardian Angel est détruit à sa place, l’unité est soignée, épuisée et rappelée à la base.')
        syncCtrl(s)
        return
    if f.p and cd(s, f.c).type == 'Unit' and _onboard(f) and champSave(s, f):
        return
    if f.p and cd(s, f.c).type == 'Unit' and _onboard(f):
        def back(why):
            i = index_of(f.arr, f.c)
            if i >= 0:
                f.arr.pop(i)
            detach(s, f.c)
            f.c.update(dmg=0, ex=True)
            s.players[f.p].zones.base.append(f.c)
            log(s, f'{name(s, f.c)} ne meurt pas : rappelé épuisé à la base ({why}).')
            syncCtrl(s)
        zh = ffind(s.players[f.p].zones.base, lambda g: cd(s, g).name == "Zhonya's Hourglass" and not g.att)
        if zh:
            zb = s.players[f.p].zones.base
            remove(zb, zh)
            toTrash(s, zh)
            return back("Zhonya's Hourglass est détruit à sa place")
        if f.c.armory is not None and f.c.armory == s.turn:
            f.c.pop('armory', None)
            if not auto(s, f.p):
                log(s, f'↳ Unlicensed Armory : {seatName(s, f.p)} peut payer 1 puissance Fury pour rappeler {name(s, f.c)} épuisé au lieu qu\'il meure (à la main).')
            elif pay(s, f.p, O(e=0, p=[['Fury']])):
                return back('Unlicensed Armory, 1 puissance Fury payée')
    if f.c.retreat is not None and f.c.retreat == s.turn and cd(s, f.c).type == 'Unit' and f.p:
        splice(f.arr, f.i, 1)
        detach(s, f.c)
        by = f.c.retreatBy or 'Tactical Retreat'
        f.c.update(dmg=0, ex=True, retreat=None, retreatBy=None)
        s.players[f.p].zones.base.append(f.c)
        log(s, f'{name(s, f.c)} échappe à la mort : soigné, épuisé et rappelé à la base ({by}).')
        return
    L = f.p and _onboard(f) and cd(s, f.c).type == 'Unit' and (f.c.buff or 0) > 0 and legendOf(s, f.p)
    if L and not L.ex and cd(s, L).name == 'Sett, The Boss' and auto(s, f.p) and pay(s, f.p, O(e=0, p=[None])):
        L.ex = True
        splice(f.arr, f.i, 1)
        f.c.update(buff=0, dmg=0, ex=True)
        s.players[f.p].zones.base.append(f.c)
        log(s, f'{name(s, f.c)} dépense son buff et est rappelé épuisé au lieu de mourir (Sett).')
        return
    if s.fighting is not None and s.fighting == f.bf and f.zone == 'bf' and f.p and cd(s, f.c).type == 'Unit' and bfName(s, f.bf) == 'Altar of Blood' and not f.c.altar:
        cost = O(e=0, p=[None, None, None])
        if not auto(s, f.p):
            log(s, f'↳ Altar of Blood : {seatName(s, f.p)} peut payer 3 puissance pour soigner, épuiser et rappeler {name(s, f.c)} au lieu qu\'il meure (à la main).')
        elif R.planCost(runesOf(s, f.p), s.players[f.p].pool or new_pool(), cost):
            splice(f.arr, f.i, 1)
            f.c.update(dmg=0, ex=True, altar=True)
            s.players[f.p].zones.base.append(f.c)
            log(s, f"{name(s, f.c)} échappe à la mort pour l'instant (Altar of Blood).")
            fxq(s).append(O(who='self', kind='may', text=f'Payer 3 puissance pour sauver {name(s, f.c)} (soigné, épuisé, rappelé) ? Sinon il meurt.', pay=cost,
                            fx=[O(who='self', kind='altarKeep', iid=f.c.iid)], elseFx=[O(who='self', kind='killIid', iid=f.c.iid)], ai=(cd(s, f.c).energy or 0) >= 4, by=f.p, card='Altar of Blood', src=f.c.iid))
            return
    if f.c.altar:
        f.c.pop('altar', None)
    f.c.lastHp = hp(s, f.c) if cd(s, f.c).type == 'Unit' else 0
    wasBuff = (f.c.buff or 0) > 0
    wasSt = bool(f.c.st)
    if cd(s, f.c).type == 'Unit' and f.p and _onboard(f):
        loc = f.bf if f.zone == 'bf' else 'base'
        if not s.deadNow or s.deadNow.rev != s.rev:
            s.deadNow = O(rev=s.rev, at=[])
        others = len([u for u in f.arr if u is not f.c and cd(s, u).type == 'Unit']) + len([x for x in s.deadNow.at if x.p == f.p and x.loc == loc and type(x.loc) is type(loc)])
        f.c.diedAlone = others == 0
        s.deadNow.at.append(O(p=f.p, loc=loc))
    if cd(s, f.c).type == 'Unit':
        s.lastKill = O(turn=s.turn, e=cd(s, f.c).energy or 0, p=cd(s, f.c).power or 0, m=f.c.lastHp)
    dc = f.c.deathCh
    f.c.pop('deathCh', None)
    if dc and dc.turn == s.turn:
        k = channel(s, dc.p, 1)
        for r in tail(s.players[dc.p].zones.runes, k):
            r.ex = True
        if k:
            log(s, f'{seatName(s, dc.p)} canalise 1 rune épuisée (Siphoning Strike).')
    dg = f.c.deathGold
    f.c.pop('deathGold', None)
    f.c.pop('winXp', None)
    if dg and dg.turn == s.turn:
        makeTokens(s, dg.p, O(name='Gold', n=1, ex=True), None, 'Deadly Flourish')
    gearBf = cd(s, f.c).type == 'Gear' and f.p and not isToken(s, f.c) and (f.zone == 'bfgear' or (f.c.att and (find(s, f.c.att) or _EMPTY).get('zone') == 'bf'))  # Battlefield Armorer
    splice(f.arr, f.i, 1)
    worn = gearOn(s, f.c) if cd(s, f.c).type == 'Unit' else []  # its Equipment's [Deathknell] is its own (Sacred Shears)
    f.c.diedEmp = bool(f.c.emp)
    detach(s, f.c)
    if f.c.smite is not None and f.c.smite == s.turn and cd(s, f.c).type == 'Unit':
        f.c.pop('smite', None)
        f.c.update(ex=False, dmg=0, buff=0, tb=0, st=False, emp=False)
        if not isToken(s, f.c):
            s.players[f.c.owner].zones.banish.insert(0, f.c)
        log(s, f'{name(s, f.c)} est banni au lieu de mourir (Smite).')
        syncCtrl(s)
        return
    if cd(s, f.c).type == 'Gear' and f.p:
        ens(s, 'gearT')[f.p] = s.turn
    toTrash(s, f.c)
    log(s, f'☠ {name(s, f.c)} est détruit.')
    if gearBf:
        for u in [u for u in unitsOf(s, f.p) if cd(s, u).name == 'Battlefield Armorer']:
            fxq(s).append(O(who='self', kind='may', text=f'Payer 1 énergie pour reprendre {name(s, f.c)} en main ?', pay=O(e=1, p=[]), fx=[O(who='self', kind='trashHand')], by=f.p, card='Battlefield Armorer', src=u.iid, ctxIid=f.c.iid))
    if f.p and cd(s, f.c).type == 'Unit' and f.zone in ('bf', 'base'):
        legendTrigger(s, other(f.p), 'enemyDies')
    at = f.bf if f.bf is not None else None
    own = f.p or f.c.owner
    twice = 1 + (1 if any(cd(s, u).name == 'Karthus, Eternal' for u in mineOnBoard(s, own)) else 0) + (1 if at is not None and any(cd(s, g).name == 'Detonation Amplifier' for g in gearAt(s, at, own)) else 0)
    for i in range(twice):
        if not (cd(s, f.c).type == 'Gear' and '[Equip]' in (cd(s, f.c).text or '')):
            trigger(s, f.c, 'deathknell', own, at)
        for g in worn:
            trigger(s, g, 'deathknell', own, at, O(wearer=f.c.iid))
    if s.fighting is not None and f.zone == 'bf':
        trigger(s, f.c, 'dieCombat', own, at)
    if wasSt and at is not None and f.p:
        for u in [u for u in s.bfs[at].units[other(f.p)] if cd(s, u).name == 'Storm Raptor']:
            k = draw(s, other(f.p), 1)
            log(s, f'{seatName(s, other(f.p))} pioche {S(k)} (Storm Raptor).')
    if f.p and cd(s, f.c).type == 'Unit' and _onboard(f):
        unitsEv(s, other(f.p), 'enemyDies')
        if at is not None:
            unitsEv(s, other(f.p), 'enemyDiesHere', O(), lambda u: bfOf(s, u) == at)
    if at is not None and f.p and cd(s, f.c).type == 'Unit' and not isToken(s, f.c) and bfName(s, at) == 'Black Rose Sanctum' and ens(s, 'brs').get(f.p) != s.turn:
        s.brs[f.p] = s.turn
        bfTrigger(s, at, 'unitDies', f.p)
    if f.p and cd(s, f.c).type == 'Unit':
        for u in mineOnBoard(s, f.p):
            trigger(s, u, 'allyDies', f.p, None, O(deadNotRecruit=not re.search('Recruit', cd(s, f.c).name or '')))
    if f.p and cd(s, f.c).type == 'Unit' and _onboard(f):
        afterDeath(s, f.p, f.c, wasBuff, wasSt)


def afterDeath(s, q, c, wasBuff, wasSt):
    ens(s, 'diedT')[q] = s.turn
    if s.inBegin is not None and s.inBegin == s.turn and q == s.active:
        ens(s, 'diedBegin')[q] = s.turn
    o = other(q)
    Q = fxq(s)
    n_0 = len(Q)
    if s.inBegin is not None and s.inBegin == s.turn and q == s.active and (s.shard or _EMPTY).get(q) != s.turn:
        g = ffind(s.players[q].zones.base, lambda g: cd(s, g).name == 'Shard of Undoing')
        if g:
            ens(s, 'shard')[q] = s.turn
            Q.append(O(who='opp', kind='sacrifice', n=1, by=q, card='Shard of Undoing', src=g.iid))
    if wasBuff:
        for g in [g for g in s.players[q].zones.base if cd(s, g).name == 'Vanguard Helm']:
            Q.append(O(who='self', kind='buff', by=q, card='Vanguard Helm', src=g.iid))
    if wasSt:
        for g in [g for g in s.players[o].zones.base if cd(s, g).name == 'Solari Shrine' and not g.ex]:
            Q.append(O(who='self', kind='may', text='Épuiser Solari Shrine pour piocher 1 ?', exMe=True, fx=[O(who='self', kind='draw', n=1)], by=o, card='Solari Shrine', src=g.iid))
    sp = s.curFx.by if (s.curFx and s.curFx.spell) else None
    if sp:
        for ph in [x for x in s.players[sp].zones.trash if cd(s, x).name == 'Immortal Phoenix' and x is not c]:
            Q.append(O(who='self', kind='may', text='Payer 1 énergie et 1 puissance Fury pour jouer Immortal Phoenix depuis votre défausse ?', pay=O(e=1, p=[['Fury']]), fx=[O(who='self', kind='playMe')], by=sp, card='Immortal Phoenix', src=ph.iid))
    if len(Q) > n_0 and not s.fxRun:
        runFx(s)


def champSave(s, f):
    c = f.c
    p = f.p
    here = s.bfs[f.bf].units[p] if f.zone == 'bf' else s.players[p].zones.base

    def back(why):
        i = index_of(f.arr, c)
        f.arr.pop(i)  # splice(-1, 1) never happens here: c is in f.arr
        detach(s, c)
        c.update(dmg=0, ex=True)
        s.players[p].zones.base.append(c)
        log(s, f'{name(s, c)} ne meurt pas : soigné, épuisé et rappelé à la base ({why}).')
        syncCtrl(s)
        return True
    if f.zone == 'bf' and any(u is not c and cd(s, u).name == 'Soraka, Wanderer' and hp(s, u) > hp(s, c) for u in here):
        return back('Soraka, Wanderer')
    if cd(s, c).name == 'Mordekaiser, Twice Slain' and (s.champOnce or _EMPTY).get(S(c.iid) + 'save') != s.turn:
        fod = idx(jsort([u for u in unitsOf(s, p) if u is not c], lambda x, y: (int(isToken(s, y)) - int(isToken(s, x))) or (hp(s, x) - hp(s, y))), 0)
        if not fod:
            return False
        if not auto(s, p):
            log(s, '↳ Mordekaiser, Twice Slain : vous pouvez tuer une unité alliée pour le sauver (à la main).')
            return False
        ens(s, 'champOnce')[S(c.iid) + 'save'] = s.turn
        g = find(s, fod.iid)
        if g:
            kill(s, g)
        return back(f'Mordekaiser, {name(s, fod)} meurt à sa place')
    return False


def mineOnBoard(s, p):
    return s.players[p].zones.base + s.players[p].zones.legend + [u for b in s.bfs for u in b.units[p]]


BF_EV = O(conquer='conquête', hold='tenir', defend='défense', combat='combat', begin='début de tour', beginAll='début de tour', firstBegin='premier tour', hide='carte cachée',
          unitDies='unité détruite', bounce='retour en main', playUnit='unité jouée', playUnitFirst='unité jouée', playHereFirst='carte jouée', playSpell='sort joué', chooseFriendly='sort sur une unité')


def bfName(s, b):
    bf = idx(s.bfs, b)
    return cd(s, bf.card).name if (bf and bf.card) else ''


def showCards(s, p, cards, why=None):
    for c in cards:
        if cd(s, c).name == 'Undertitan' and c.owner == p:
            pl = s.players[p]
            if not pl.pool:
                pl.pool = new_pool()
            pl.pool.e += 2
            log(s, f'Undertitan révélé : {seatName(s, p)} ajoute 2 énergie à sa réserve.')
    s.shown = O(by=p, cids=[c.cid for c in cards], why=why or '', seq=((s.shown and s.shown.seq) or 0) + 1)


def ctrlNamed(s, p, n):
    return any(b.ctrl == p and bfName(s, i) == n for i, b in enumerate(s.bfs))


def bfOf(s, c):
    for i, b in enumerate(s.bfs):
        if inc(b.units.p1, c) or inc(b.units.p2, c):
            return i
    return -1


def ownTurn(s, p):
    return math.ceil(s.turn / 2) if p == s.first else math.floor(s.turn / 2)


def monument(s, b, p):
    return bfName(s, b) == 'Forgotten Monument' and ownTurn(s, p) < 3


def oriDisc(s, p, d):  # Orianna, Mechanical Marvel at a battlefield: once each turn, a gear costs 1 Energy and 1 Power less
    return d.type == 'Gear' and (s.oriT or _EMPTY).get(p) != s.turn and any(cd(s, u).name == 'Orianna, Mechanical Marvel' for b in s.bfs for u in b.units[p])


def bfCostMod(s, p, d, k, a, toBf, cost, o):
    e = cost.e
    pw = list(cost.p)
    if not o.free and not o.fromHidden and d.name == 'Jhin, Meticulous Killer' and (s.spell4 or _EMPTY).get(p) == s.turn and e + len(pw) > 1:
        e = 0
        pw = [['Mind']]
    if not o.free and not o.fromHidden and d.name == "Hold 'Em" and (s.bfPlay or _EMPTY).get(p) == s.turn:
        e = max(0, e - 2)
    if not o.free and not o.fromHidden and oriDisc(s, p, d):
        e = max(0, e - 1)
        pw = pw[1:]
    tok = d.supertype == 'Token'
    if not o.free and d.type == 'Unit' and not tok and s.vaults and s.vaults.p == p and s.vaults.turn == s.turn:
        e += 1
    if not o.free and d.type == 'Gear' and not tok and ctrlNamed(s, p, "Ornn's Forge") and (s.ornn or _EMPTY).get(p) != s.turn:
        e = max(0, e - 1)
    if o.repN and ctrlNamed(s, p, 'Marai Spire'):
        e = max(0, e - o.repN)
    sd = s.showdown
    if sd and bfName(s, sd.bf) == 'Mystic Vortex' and (k.reaction or o.fromHidden):
        pw.append(None)

    def tomb(id_):
        f = find(s, id_)
        return f and f.zone == 'bf' and f.p == p and bfName(s, f.bf) == 'Sandswept Tomb'
    if d.type == 'Spell' and any(tomb(i) for i in (a.targets if isinstance(a.targets, list) else [])):
        pw = pw[1:]
    if d.type == 'Unit' and toBf is not None and bfName(s, toBf) == 'Dragon Roost' and inc(d.tags or [], 'Dragon') and s.bfs[toBf].ctrl != p:
        pw.extend([None, None])
    return O(cost, e=e, p=pw)


def bfPlayed(s, b, p, c, d):
    n = bfName(s, b)
    m = ens(s, 'bfFirst')

    def first(k):
        key = k + S(b) + S(p)
        if m.get(key) == s.turn:
            return False
        m[key] = s.turn
        return True
    if n == 'Rakelstake' and first('rk'):
        bfTrigger(s, b, 'playHereFirst', p)
    if d.type != 'Unit':
        return
    if n == 'Star Spring' and not isToken(s, c) and first('ss'):
        bfTrigger(s, b, 'playUnitFirst', p, O(notIid=c.iid))
    if n == 'Valley of Idols':
        bfTrigger(s, b, 'playUnit', p, O(src=c.iid))


def leftBf(s, c, b):
    if bfName(s, b) != 'Back-Alley Bar' or cd(s, c).type != 'Unit':
        return
    if not auto(s, c.owner):
        return log(s, f'↳ Back-Alley Bar : {name(s, c)} gagne +1 force ce tour (à appliquer à la main).')
    c.tb = (c.tb or 0) + 1
    log(s, f'{name(s, c)} gagne +1 force ce tour (Back-Alley Bar).')


def bfTrigger(s, b, ev, p, ctx=None):
    ctx = ctx or O()
    bf = idx(s.bfs, b)
    if not bf or not bf.card:
        return
    d = cd(s, bf.card)
    fx = (R.BF_FX.get(d.name) or _EMPTY).get(ev)
    if not fx or not len(fx):
        return
    q = [mg(e, O(by=p, card=d.name, src=bf.card.iid, bfAt=b), ctx) for e in fx]
    if all(e.cond and e.cond != 'oncePerTurn' and not mayCond(s, p, e) for e in q):
        return
    if not auto(s, p):
        log(s, f'↳ {d.name} ({BF_EV.get(ev)}, {seatName(s, p)}) : « {d.text} » À appliquer à la main.')
        return
    log(s, f'↳ {d.name} ({BF_EV.get(ev)}, {seatName(s, p)}) : effet du champ de bataille.')
    fxq(s).extend(q)
    if not s.fxRun:
        runFx(s)


def deployTrigger(s, g, ev, p, b):
    d = cd(s, g)
    fx = (R.DEPLOY_FX.get(d.name) or _EMPTY).get(ev)
    if not fx or not len(fx):
        return
    if not auto(s, p):
        log(s, f'↳ {d.name} : « {S(d.text)} » À appliquer à la main.')
        return
    log(s, f'↳ {d.name} : capacité déclenchée.')
    fxq(s).extend([O(e, by=p, card=d.name, src=g.iid, bfAt=b) for e in fx])
    if not s.fxRun:
        runFx(s)


def deployHold(s, b, p):
    for g in list(gearAt(s, b, other(p))):
        f = find(s, g.iid)
        if f:
            log(s, f'{name(s, g)} est détruit : {seatName(s, p)} tient ce champ de bataille (Deploy).')
            kill(s, f)
    for g in list(gearAt(s, b, p)):
        deployTrigger(s, g, 'hold', p, b)


def legendOf(s, p):
    return idx(s.players[p].zones.legend, 0)


def legendTrigger(s, p, ev, ctx=None):
    ctx = ctx or O()
    L = legendOf(s, p)
    if not L:
        return
    d = cd(s, L)
    fx = (R.LEGEND_FX.get(d.name) or _EMPTY).get(ev)
    if not fx or not len(fx):
        return
    q = [O(e, by=p, card=d.name, src=L.iid, bfAt=ctx.bf, ctxCost=ctx.cost, ctxMighty=ctx.mighty, ctxIid=ctx.iid, ctxDeploy=ctx.deploy, ctxSpent=ctx.spent) for e in fx]

    def could(e):
        return (not e.exMe or not L.ex) and (not e.cond or e.cond == 'oncePerTurn' or mayCond(s, p, e))
    if not any(could(e) for e in q):
        return
    if ctx.iid and ev in ('playUnit', 'playGear'):
        k = ev + S(ctx.iid) + '|' + S(s.turn)
        if s.legOnce == k:
            return
        s.legOnce = k
    if not auto(s, p):
        log(s, f'↳ {d.name} (légende) : « {S(d.text)} » À appliquer à la main.')
        return
    log(s, f'↳ {d.name} (légende) : capacité déclenchée.')
    fxq(s).extend(q)
    if not s.fxRun:
        runFx(s)


def _xp(s, p):
    return s.players[p].xp or 0


def occBfs(s, p, f, weaker):
    """occupied enemy battlefields (weaker: whose enemy units have less total Might than the unit f)"""
    out = []
    for i, b in enumerate(s.bfs):
        us = [u for u in b.units[other(p)] if cd(s, u).type == 'Unit']
        if us and not (f.zone == 'bf' and f.bf == i) and (not weaker or sum(hp(s, u) for u in us) < hp(s, f.c)):
            out.append(i)
    return out


def mayCond(s, p, e):
    bfx = idx(s.bfs, e.bfAt) if e.bfAt is not None else None
    here = [c for c in bfx.units[p] if cd(s, c).type == 'Unit'] if bfx else []
    k = e.cond
    pl = s.players[p]
    if k == 'hand':
        return len(pl.zones.hand) > 0
    if k == 'ctrlSpent4':
        return e.bfAt is not None and bool(bfx) and bfx.ctrl == p and (e.ctxSpent or 0) >= 4
    if k == 'runes<=4':
        return len(runesOf(s, p)) <= 4
    if k == 'mightyHere':
        return any(hp(s, c) >= 5 for c in here)
    if k == 'buffed':
        return any((c.buff or 0) > 0 for c in unitsOf(s, p))
    if k == 'unitsHere':
        return len(here) > 0
    if k == 'gear3':
        return len([g for g in pl.zones.base if cd(s, g).type == 'Gear' and g.iid != e.src]) >= 3
    if k == 'runes7':
        return len(runesOf(s, p)) >= 7
    if k == 'otherMight5':
        return sum(hp(s, c) for c in unitsOf(s, p) if c.iid != e.src) >= 5
    if k == 'poro':
        return any(c.iid != e.src and inc(cd(s, c).tags or [], 'Poro') for c in unitsOf(s, p))
    if k == 'legion':
        return bool(e.legion)
    if k == 'oppNear':
        return s.players[other(p)].score >= s.winScore - 3
    if k == 'notMyTurn':
        return s.active != p
    if k == 'runeDeckEmpty':
        return not len(pl.zones.runeDeck)
    if k == 'paidExtra':
        return bool(e.paidExtra)
    if k == 'notPaidExtra':
        return not e.paidExtra
    if k == 'hiddenMyTurn':
        return e.hidBf is not None and s.active == p
    if k == 'notHiddenMyTurn':
        return not (e.hidBf is not None and s.active == p)
    if k == 'weakBf':
        f = e.src and find(s, e.src)
        return bool(f) and len(occBfs(s, p, f, True)) > 0
    if k == 'ctxAtBf':
        f = e.ctxIid and find(s, e.ctxIid)
        return bool(f) and f.zone == 'bf'
    if k == 'ctxDragon':
        f = e.ctxIid and find(s, e.ctxIid)
        return bool(f) and inc(cd(s, f.c).tags or [], 'Dragon')
    if k == 'firstGear':
        g = (s.gearN or _EMPTY).get(p)
        return bool(g) and g.turn == s.turn and g.n == 1
    if k == 'units4here':
        return e.bfAt is not None and len([c for c in s.bfs[e.bfAt].units[p] if cd(s, c).type == 'Unit']) >= 4
    if k == 'legendEx':
        L = legendOf(s, p)
        return bool(L) and bool(L.ex)
    if k == 'handUnitsHere':
        return len(pl.zones.hand) > 0 and len(here) > 0
    if k == 'hand<=1':
        return len(pl.zones.hand) <= 1
    if k == 'cost5':
        return (e.ctxCost or 0) >= 5
    if k == 'cost7':
        return (e.ctxCost or 0) >= 7
    if k == 'mightyPlayed':
        return bool(e.ctxMighty)
    if k == 'oncePerTurn':
        kk = 'once:' + S(e.card)
        if (s.onceT or _EMPTY).get(kk) == s.turn:
            return False
        ens(s, 'onceT')[kk] = s.turn
        return True
    if k == 'xp6':
        return _xp(s, p) >= 6
    if k == 'showHidden':
        return any(R.kw(cd(s, c).text).hidden for c in pl.zones.hand)
    if k == 'hasGear':
        return any(cd(s, g).type == 'Gear' and '[Equip]' in (cd(s, g).text or '') for g in pl.zones.base)
    if k == 'myTurn':
        return s.active == p
    if k == 'showedOff':
        return bool(e.showOff)
    if k == 'notLegion':
        return not e.legion
    if k == 'legendReady':
        L = legendOf(s, p)
        return bool(L) and not L.ex
    if k == 'xp5':
        return _xp(s, p) >= 5
    if k == 'gear2':
        return len([g for g in pl.zones.base if cd(s, g).type == 'Gear']) >= 2
    if k == 'anyGearMine':
        return any(cd(s, g).type == 'Gear' for g in pl.zones.base)
    if k == 'anyGear':
        return any(cd(s, g).type == 'Gear' for q in SEATS for g in s.players[q].zones.base) or any(b.gear and (len(b.gear.p1) or len(b.gear.p2)) for b in s.bfs)
    if k == 'fromBf':
        return e.bfAt is not None
    if k == 'hiddenInHand':
        return any(R.kw(cd(s, c).text).hidden for c in pl.zones.hand)
    if k == 'xp2':
        return _xp(s, p) >= 2
    if k == 'showdown':
        return bool(s.showdown)
    if k == 'firstMove':
        f = e.src and find(s, e.src)
        return bool(f and f.c.moves and f.c.moves.turn == s.turn and f.c.moves.n == 1)
    if k == 'fewerRunes':
        return len(runesOf(s, p)) < len(runesOf(s, other(p)))
    if k == 'runes4':
        return len(runesOf(s, p)) <= 4
    if k == 'notHurt':
        f = e.src and find(s, e.src)
        return bool(f) and f.c.hurtT != s.turn
    if k == 'rumble':
        return any(cd(s, c).type == 'Unit' and isMech(s, c) for c in pl.zones.trash) and any(u.iid != e.src for u in unitsOf(s, p))
    if k == 'inBegin':
        return s.inBegin is not None and s.inBegin == s.turn
    if k == 'hiddenAtBf':
        return any(h.owner == p for b in s.bfs for h in (b.hidden or []))
    if k == 'oppSpell2':
        x = (s.spells or _EMPTY).get(other(p))
        return bool(x) and x.turn == s.turn and x.n >= 2
    if k == 'fourTags':
        tags = set(t for c in unitsOf(s, p) for t in (cd(s, c).tags or []))
        return all(t in tags for t in ['Bird', 'Cat', 'Dog', 'Poro'])
    if k == 'notShowedOff':
        return not e.showOff
    if k == 'wasMighty':
        f = e.src and find(s, e.src)
        return bool(f) and (f.c.lastHp or 0) >= 5
    if k in ('diedAlone', 'notAlone'):
        if e.alone is not None:
            return e.alone if k == 'diedAlone' else not e.alone
        n = len([c for c in (bfx.units[p] if (e.bfAt is not None and bfx) else pl.zones.base) if cd(s, c).type == 'Unit'])
        return n == 0 if k == 'diedAlone' else n > 0
    if k == 'unitsAny':
        return len(unitsOf(s, p)) > 0
    if k == 'unitsHereAny':
        return e.bfAt is not None and bool(bfx) and any(cd(s, c).type == 'Unit' for q in SEATS for c in bfx.units[q])
    if k == 'playedCard':
        return ((s.played or _EMPTY).get(p) or 0) > 0
    if k == 'playedEquip':
        return (s.playedEq or _EMPTY).get(p) == s.turn
    if k == 'chose2':
        kk = (s.chose or _EMPTY).get(p)
        return bool(kk) and kk.turn == s.turn and kk.n >= 2
    if k == 'excess3':
        x = s.excess
        return bool(x) and x.turn == s.turn and x.p == p and x.bf == e.bfAt and x.n >= 3
    if k == 'deployGear':
        return bool(e.ctxDeploy)
    if k == 'spent4':
        return (e.ctxSpent or 0) >= 4
    if k == 'iidEx':
        f = e.ctxIid and find(s, e.ctxIid)
        return bool(f) and f.zone in ('base', 'bf') and bool(f.c.ex)
    if k == 'legendNotEmp':
        L = legendOf(s, p)
        return bool(L) and not L.emp
    if k == 'hiddenMineHere':
        return e.bfAt is not None and bool(bfx) and any(h.owner == p for h in (bfx.hidden or []))
    if k == 'oneOtherHere':
        return len([c for c in here if c.iid != e.src]) == 1
    if k == 'excess5':
        x = s.excess
        return bool(x) and x.turn == s.turn and x.p == p and x.bf == e.bfAt and x.n >= 5
    if k == 'swain':
        t = (s.typesT or _EMPTY).get(p)
        return bool(t) and t.turn == s.turn and all(inc(t.list, x) for x in ['Unit', 'Gear', 'Spell'])
    if k == 'enemyAlone':
        return e.bfAt is not None and bool(bfx) and len([c for c in bfx.units[other(p)] if cd(s, c).type == 'Unit']) == 1
    if k == 'deployHere':
        return e.bfAt is not None and any('[Deploy]' in (cd(s, g).text or '') for g in gearAt(s, e.bfAt, p))
    if k == 'wasOpen':
        return bool(e.wasOpen)
    if k == 'readyEnemyHere':
        return e.bfAt is not None and bool(bfx) and any(cd(s, c).type == 'Unit' and not c.ex for c in bfx.units[other(p)])
    if k == 'chose1':
        kk = (s.chose or _EMPTY).get(p)
        return bool(kk) and kk.turn == s.turn
    if k == 'selfAtBf':
        f = e.src and find(s, e.src)
        return bool(f) and f.zone == 'bf'
    if k == 'deadNotRecruit':
        return bool(e.deadNotRecruit)
    if k == 'xp3':
        return _xp(s, p) >= 3
    if k == 'tokensElsewhere':
        return any(isToken(s, c) and bfOf(s, c) != e.bfAt for c in unitsOf(s, p))
    if k == 'oriGear':
        all_ = pl.zones.base + [u for b in s.bfs for u in b.units[p]]
        return not any(c.anim for c in all_) and any(cd(s, g).type == 'Gear' and not isToken(s, g) for g in pl.zones.base)
    return True


EV = O(attack='attaque', defend='défend', conquer='conquête', hold='tient', move='déplacement', deathknell='à sa mort (Deathknell)', winCombat='combat gagné',
       playSpell='sort joué', playUnit='unité jouée', allyDies='unité alliée détruite')


def trigger(s, c, ev, p, bf=None, ctx=None):
    ctx = ctx or O()
    if cd(s, c).type == 'Unit':
        for g in gearOn(s, c):
            trigger(s, g, ev, p, bf, ctx)
    d = cd(s, c)
    xp = (s.players.get(p) and s.players[p].xp) or 0
    if d.type == 'Legend' and (R.LEGEND_FX.get(d.name) or _EMPTY).get(ev):
        return
    if (ev == 'hold' or ev == 'conquer') and not ctx.sky and d.type == 'Unit' and any(cd(s, g).name == 'Skyfall of Areion' for g in gearOn(s, c)):
        trigger(s, c, 'conquer' if ev == 'hold' else 'hold', p, bf, O(ctx, sky=True))
    if not ctx.svell and d.type == 'Unit' and any(cd(s, g).name == 'Svellsongur' for g in gearOn(s, c)):
        trigger(s, c, ev, p, bf, O(ctx, svell=True))
    fx = [e for e in R.triggerFx(d, ev) if not (e.needEmp and not c.emp and not (ev == 'deathknell' and c.diedEmp)) and not (e.needLv and xp < e.needLv)]
    if not len(fx):
        return
    alone = O(alone=c.diedAlone) if (ev == 'deathknell' and c.diedAlone is not None) else O()
    if all(e.cond and e.cond != 'oncePerTurn' and e.kind != 'may' and not mayCond(s, other(p) if e.who == 'opp' else p, mg(e, O(src=c.iid, bfAt=bf), ctx, alone)) for e in fx):
        return
    if any(e.batch for e in fx):
        o = ens(s, 'batchT')
        k = S(c.iid) + ev
        if o.get(k) == s.rev:
            return
        o[k] = s.rev
    if any(e.once for e in fx):
        o = ens(s, 'champOnce')
        k = S(c.iid) + ev
        if o.get(k) == s.turn:
            return
        o[k] = s.turn
    fx = [mg(e, ctx) for e in fx]
    if ev == 'move' and bf is None and re.search(r'When I move to a battlefield', d.text or '', re.I):
        return
    log(s, f'↳ {d.name} ({EV.get(ev) or ev}) : capacité déclenchée.')
    fxq(s).extend([mg(e, O(by=p, card=d.name, src=c.iid, bfAt=bf), alone) for e in fx])
    if not s.fxRun:
        runFx(s)


def bfIdx(s, c):
    b = bfOf(s, c)
    return None if b < 0 else b


def unitsEv(s, p, ev, ctx=None, keep=None):
    for u in unitsOf(s, p) + [g for g in s.players[p].zones.base if cd(s, g).type == 'Gear' and not g.att and not g.anim]:
        if (not keep or keep(u)) and len(R.triggerFx(cd(s, u), ev)):
            trigger(s, u, ev, p, bfIdx(s, u), ctx)


def empower(s, p, c, why=None):
    if c.emp:
        return
    c.emp = True
    log(s, f"{name(s, c)} devient Empowered{f' ({why})' if why else ''}.")
    f = find(s, c.iid)
    if f and f.zone != 'legend' and len(R.triggerFx(cd(s, c), 'empowered')):
        trigger(s, c, 'empowered', p, bfIdx(s, c))


def kwBlocked(s, p, c, kw, bot=False):
    """costs of [Equip] / [Empower] that are not runes: None when payable, an error text otherwise. bot: refuse to give up something valuable"""
    x = R.kwExtra(cd(s, c).text, kw)
    if not x:
        return None
    z = s.players[p].zones
    N = cd(s, c).name
    if x.ex and c.ex:
        return f'{N} doit être redressé pour être Empowered.'
    if x.kill:
        l_ = sacList(s, p, O(what='unit'), c)
        if not l_:
            return f'{N} : il faut une unité alliée à détruire.'
        if bot and not isToken(s, l_[0]):
            return N
    if x.disc and not any(x.disc == 'any' or cd(s, h).type == x.disc for h in z.hand):
        return f"{N} : il faut {'une carte' if x.disc == 'any' else 'un sort'} en main à défausser."
    if x.disc and bot and len(z.hand) < 3:
        return N
    if x.rec and len(z.trash) < x.rec:
        return f'{N} : il faut {S(x.rec)} cartes dans votre défausse.'
    if x.xp and (s.players[p].xp or 0) < x.xp:
        return f'Il faut {S(x.xp)} XP.'
    return None


def kwPay(s, p, c, kw, cost, ids=None):
    """pays an [Equip] / [Empower] cost (runes, then the rest); ids: the cards the player chose to pay with. An error text, or None"""
    blk = kwBlocked(s, p, c, kw)
    if blk:
        return blk
    x = R.kwExtra(cd(s, c).text, kw) or O()
    z = s.players[p].zones
    N = name(s, c)
    W = seatName(s, p)
    ids = ids if _isarr(ids) else []

    def pick(l_):
        return ffind(l_, lambda u: inc(ids, u.iid))
    if auto(s, p):
        def can(k):
            return R.planCost(runesOf(s, p), poolFor(s, p, 'none'), k)
        idle = sorted([u for u in unitsOf(s, p) if not u.ex and cd(s, u).type == 'Unit'], key=lambda u: hp(s, u)) if x.orEx else []
        u = pick(idle) or (idle[0] if idle and not can(cost) else None)
        if u:
            u.ex = True
            log(s, f'{W} épuise {name(s, u)} (coût de {N}).')
        else:
            if x.get('or') and not can(cost):
                cost = x.get('or')
            if not withPool(s, p, ['unit'] if cd(s, c).type == 'Unit' else ['gear'], lambda: pay(s, p, cost)):
                return f"Pas assez de runes pour {'équiper' if kw == 'Equip' else 'Empower'} ({costText(cost)})."
    else:
        poolPay(s, p, cost)
    if x.ex:
        c.ex = True
    if x.xp:
        s.players[p].xp -= x.xp
        log(s, f'{W} dépense {S(x.xp)} XP (coût de {N}).')
    if x.rec:
        for _ in range(x.rec):
            z.main.append(z.trash.pop())
        log(s, f'{W} recycle {S(x.rec)} cartes de sa défausse (coût de {N}).')
        recycled(s, p, x.rec)
    if x.disc:
        l_ = sorted([h for h in z.hand if x.disc == 'any' or cd(s, h).type == x.disc], key=lambda h: cd(s, h).energy or 0)
        h = pick(l_) or l_[0]
        splice(z.hand, index_of(z.hand, h), 1)
        toTrash(s, h)
        log(s, f'{W} défausse {name(s, h)} (coût de {N}).')
        discarded(s, p, [h])
    if x.kill:
        l_ = sacList(s, p, O(what='unit'), c, ids)
        log(s, f'{W} détruit {name(s, l_[0])} (coût de {N}).')
        kill(s, find(s, l_[0].iid))
        syncCtrl(s)
    return None


def empCost(s, p, f):
    d = cd(s, f.c)
    cost = R.kwCost(d.text, 'Empower') or O(e=0, p=[])
    if f.zone == 'bf' and bfName(s, f.bf) == 'Risen Altar' and f.p == p:
        cost = O(cost, e=cost.e - 1) if cost.e else O(cost, p=cost.p[1:])
    n = len(runesOf(s, p))
    if d.name == 'Baccai Sandspinner' and n <= 4:
        cost = O(cost, e=max(0, cost.e - 3))
    if d.name in ('Frostcoat Mother', 'Grumpy Rockbear'):
        cost = O(cost, e=max(0, cost.e - n))
    return cost


def tokenCid(s, nm):
    ids = [i for i, x in s.cd.items() if x.supertype == 'Token' and x.name == nm]
    ids.sort(key=lambda a: 1 if a.startswith('tok-') else 0)
    return idx(ids, 0) or None


def makeTokens(s, p, e, bf, why=None):
    def atBf(n):
        return any(cd(s, u).name == n for b in s.bfs for u in b.units[p])
    d0 = s.cd.get(tokenCid(s, e.name)) if tokenCid(s, e.name) else None
    if d0 and d0.type == 'Unit' and (d0.might or 0) < 3 and atBf('Heimerdinger, Academy Instructor') and tokenCid(s, 'Mech'):
        log(s, f"Heimerdinger : {'des jetons' if (e.n or 0) > 1 else 'un jeton'} Mech à la place ({S(e.name)}).")
        e = O(e, name='Mech')
    if d0 and d0.type == 'Unit' and atBf('Zilean, Time Mage') and (s.zilT or _EMPTY).get(p) != s.turn:
        ens(s, 'zilT')[p] = s.turn
        e = O(e, n=(e.n or 1) + 1)
        log(s, 'Zilean, Time Mage : un jeton de plus.')
    cid = tokenCid(s, e.name)
    if not cid:
        return 0
    unit = s.cd[cid].type == 'Unit'
    onbf = bf is not None and idx(s.bfs, bf)
    dest = (s.bfs[bf].units[p] if unit else bgear(s.bfs[bf], p)) if onbf else s.players[p].zones.base
    renata = unit and onBoardNamed(s, p, 'Renata Glasc, Industrialist')
    rdy = unit and ((s.enterReady or _EMPTY).get(p) == s.turn or onBoardNamed(s, p, 'Magma Wurm') or raider(s))
    for i in range(e.n or 1):
        c = mk(s, cid, p)
        c.ex = False if renata else (e.ex or (unit and not e.ready and not rdy))
        if e.tmp:
            c.tmpT = True
        dest.append(c)
    log(s, f"{seatName(s, p)} crée {S(e.n) + ' jetons' if (e.n or 0) > 1 else 'un jeton'} {S(e.name)}{' sur le champ de bataille' if onbf else ' dans sa base'}{f' ({why})' if why else ''}.")
    if onbf and unit:
        arrive(s, bf, p, True)
    if unit and (s.rally or _EMPTY).get(p) == s.turn:
        for u in dest[-(e.n or 1):]:
            buff(s, u)
    if unit:
        unitsEv(s, p, 'playToken')
    return e.n


def buffSpent(s, p, n):
    """buffs p spent: Fae Dragon plays a Gold for each"""
    k = n * len([u for u in unitsOf(s, p) if cd(s, u).name == 'Fae Dragon'])
    if k:
        makeTokens(s, p, O(name='Gold', n=k, ex=True), None, 'Fae Dragon')


def buff(s, c):
    if not ((c.buff or 0) > 0) or cd(s, c).name == 'Lee Sin, Ascetic':
        c.buff = (c.buff or 0) + 1
    log(s, f'{name(s, c)} reçoit un buff (+1 force).')
    if cd(s, c).name == 'Simian Ancestor' and c.ex:
        c.ex = False
        log(s, f'{name(s, c)} est redressé.')
    f = find(s, c.iid)
    q = f and f.p
    if q and c.ex:
        for g in [g for g in s.players[q].zones.base if cd(s, g).name == 'Mistfall' and not g.ex]:
            fxq(s).append(O(who='self', kind='may', text=f'Payer 1 puissance Body et épuiser Mistfall pour redresser {name(s, c)} ?', pay=O(e=0, p=[['Body']]), exMe=True,
                            fx=[O(who='self', kind='readyIid')], by=q, card='Mistfall', src=g.iid, ctxIid=c.iid))


def nocturne(s, p, top, e):
    if e.noct:
        return False
    n = ffind(top, lambda c: cd(s, c).name == 'Nocturne, Horrifying')
    if not n:
        return False
    s.fxQueue[0:0] = [O(who='self', kind='may', text='Vous voyez Nocturne, Horrifying : le jouer pour 1 puissance ?', pay=O(e=0, p=[None]), fx=[O(who='self', kind='playMe')], by=p,
                        card='Nocturne, Horrifying', src=n.iid), O(e, noct=True)]
    return True


def haven(s, p, c):
    k = len([g for g in s.players[p].zones.base if cd(s, g).name == "Pirate's Haven"])
    if k:
        c.tb = (c.tb or 0) + k
        log(s, f"{name(s, c)} gagne +{k} force ce tour (Pirate's Haven).")


def discarded(s, p, cards):
    if not len(cards):
        return
    ens(s, 'discT')[p] = s.turn
    unitsEv(s, p, 'discard')
    for c in cards:
        if len(R.triggerFx(cd(s, c), 'discardMe')):
            trigger(s, c, 'discardMe', p, None)


def recycled(s, p, n):
    if n > 0:
        unitsEv(s, p, 'recycle')


def huntXp(s, b, p, why):
    xp = sum(kwOf(s, c).hunt for c in s.bfs[b].units[p])
    if xp:
        s.players[p].xp = (s.players[p].xp or 0) + xp
        ens(s, 'xpT')[p] = s.turn
        log(s, f'{seatName(s, p)} gagne {S(xp)} XP (Hunt, {why}).')


def arrive(s, b, side, quiet=False):
    """Rule 344: a battlefield contested by arriving units opens a showdown, a combat one when enemy units are there.
    Without enemy units it is a non-combat showdown (344.2): both players may still play [Action]/[Reaction] cards
    before the arriving player conquers (348.2)."""
    bf = s.bfs[b]
    if not len(bf.units[other(side)]) and bf.ctrl == side:
        return
    if s.sdDone:
        s.sdDone = [i for i in s.sdDone if i != b]
    openShowdown(s, b, side)


def _combatAt(s, b):
    bf = s.bfs[b]
    return all(any(cd(s, c).type == 'Unit' for c in bf.units[q]) for q in SEATS)


def auto(s, p):
    return bool(s.auto and s.auto.get(p))


def openShowdown(s, b, att):
    if s.showdown:
        return
    bf = s.bfs[b]
    s.showdown = O(bf=b, att=att, focus=att, passes=0, fresh=True, last=None)
    where = name(s, bf.card) if bf.card else 'le champ de bataille'
    if not _combatAt(s, b):  # non-combat showdown (rule 344.2): no attack / defend triggers
        log(s, f"⚑ Affrontement sans combat sur {where} : {seatName(s, att)} arrive. Chacun peut jouer des cartes [Action]/[Reaction], puis passer ; ensuite {seatName(s, att)} conquiert.")
        for c in list(bf.units[att]):
            trigger(s, c, 'showdown', att, b)
        return
    log(s, f"⚔ Affrontement sur {where} : {seatName(s, att)} attaque. Chacun peut jouer des cartes [Action]/[Reaction], puis passer.")
    for c in list(bf.units[att]):
        trigger(s, c, 'attack', att, b)
    for g in list(gearAt(s, b, att)):
        deployTrigger(s, g, 'attack', att, b)
    for c in list(bf.units[other(att)]):
        trigger(s, c, 'defend', other(att), b)
    for u in [u for u in unitsOf(s, other(att)) if cd(s, u).name == 'Loyal Pup' and not inc(bf.units[other(att)], u)]:
        fxq(s).append(O(who='self', kind='may', text='Déplacer Loyal Pup sur le champ de bataille défendu ?', fx=[O(who='self', kind='followMove', loc=b)], by=other(att), card='Loyal Pup', src=u.iid))
    bfTrigger(s, b, 'defend', other(att))
    bfTrigger(s, b, 'combat', att)
    for q in [att, other(att)]:
        for c in list(bf.units[q]):
            trigger(s, c, 'showdown', q, b)


def closeShowdown(s):
    sd = s.showdown
    s.showdown = None
    bf = s.bfs[sd.bf]
    both = any(cd(s, c).type == 'Unit' for c in bf.units[sd.att]) and any(cd(s, c).type == 'Unit' for c in bf.units[other(sd.att)])
    ens(s, 'sdDone', list).append(sd.bf)
    if not auto(s, sd.att):
        log(s, '↳ Combat à résoudre à la main (dégâts, morts, contrôle). Le bouton ⚔ fait le calcul si vous le souhaitez.' if both else '↳ Fin de l’affrontement : contrôle et points à la main.')
    elif both:
        act(s, O(type='fight', bf=sd.bf, att=sd.att), sd.att)
        if s.fightWait:
            s.fightWait.then = s.fightWait.then or 'next'
            return
    elif len(bf.units[sd.att]) and not len(bf.units[other(sd.att)]):
        syncCtrl(s)
        if bf.ctrl != sd.att:
            conquer(s, sd.bf, sd.att)
    nextShowdown(s)


def nextShowdown(s):
    if s.showdown:
        return
    done = s.sdDone or []
    for i, b in enumerate(s.bfs):
        if not inc(done, i) and any(cd(s, c).type == 'Unit' for c in b.units.p1) and any(cd(s, c).type == 'Unit' for c in b.units.p2):
            openShowdown(s, i, s.active)
            return
    for i, b in enumerate(s.bfs):  # still contested without enemies (units arrived during another showdown)
        q = next((q for q in SEATS if any(cd(s, c).type == 'Unit' for c in b.units[q]) and not b.units[other(q)]), None)
        if q and not inc(done, i) and b.ctrl != q and auto(s, q):
            openShowdown(s, i, q)
            return


def resolveTop(s):
    c = s.chain.pop()
    cb = c.cb
    d = cd(s, c)
    p = cb.by
    c.pop('cb', None)
    if cb.jhin:
        jhinBanish(s, c)
    elif cb.flow or re.search(r'Banish this\.', d.text or ''):
        s.players[c.owner].zones.banish.insert(0, c)
        legendTrigger(s, c.owner, 'banishOwn')
    elif cb.recycle:
        s.players[c.owner].zones.main.append(c)
    else:
        toTrash(s, c)
    log(s, f'{d.name} ({seatName(s, p)}) se résout.')
    fx = R.playFx(d, O(legion=cb.legion, xp=s.players[p].xp or 0, hand=cb.hand))
    if cb.apply is False:
        fx = [e for e in fx if e.who == 'opp']
    elif cb.repeat:
        fx = fx + [O(e, grp=k + 1) for k in range(int(R._int(cb.repeat))) for e in fx]
    ens(s, 'fxPre')[c.iid] = list(cb.targets or [])
    if len(cb.targets or []):
        ens(s, 'fxDeclared')[c.iid] = True
    sh = cb.show
    tome = cb.caster and (s.tome or _EMPTY).get(cb.caster) == s.turn
    if tome:
        s.tome.pop(cb.caster, None)
    s.fxQueue = [mg(e, O(n=(sh.m if sh else 0) if e.n == 'showMight' else (sh.p if sh else 0) if e.n == 'showPower' else e.n, by=p, card=d.name, src=c.iid, preBf=cb.bf),
                    O(hidBf=cb.hidBf) if cb.hidBf is not None else None, O(showOff=bool(sh), paidExtra=bool(cb.paidExtra), spell=True), O(tome=1) if tome else None) for e in fx] + (s.fxQueue or [])
    run0 = s.fxRun
    s.fxRun = True
    if cb.caster:
        for u in mineOnBoard(s, cb.caster):
            trigger(s, u, 'playSpell', cb.caster, bfIdx(s, u), O(ctxCost=d.energy or 0))
    s.fxRun = run0
    runFx(s)
    if len(s.chain):
        s.chain[-1].cb.seen = False
    if not len(s.chain) and s.showdown:
        s.showdown.focus = other(s.showdown.last or p)
        s.showdown.passes = 0
    return None


def jhinBanish(s, c):
    p = c.owner
    z = s.players[p].zones
    c.jhin = True
    z.banish.insert(0, c)
    legendTrigger(s, p, 'banishOwn')
    js = [x for x in z.banish if x.jhin]
    if len(js) < 4:
        return log(s, f'{name(s, c)} est banni avec Jhin ({len(js)}/4).')
    z.banish = [x for x in z.banish if not x.jhin]
    for x in js:
        x.pop('jhin', None)
        toTrash(s, x)
    k = channel(s, p, 4)
    n = draw(s, p, 1)
    log(s, f'Jhin : 4 sorts bannis vont à la défausse, {seatName(s, p)} canalise {S(k)} runes et pioche {S(n)}.')


ABILITY_IF = O(weakBf='Aucun champ de bataille ennemi occupé par des unités plus faibles.', playedEquip='Utilisable seulement si vous avez joué un équipement ce tour.', playedCard='Legion : jouez d’abord une carte ce tour.',
               selfAtBf='Utilisable seulement sur un champ de bataille.', chose1='Utilisable après avoir choisi une unité ennemie ce tour.',
               chose2='Utilisable après avoir choisi deux fois des unités ou équipements ennemis ce tour.', myTurn='Utilisable seulement pendant votre tour.')


def canPayFx(s, p, c, ab):
    """the first effect of a payFx ability is its cost: is there something to pay it with?"""
    e = ab.fx[0]
    z = s.players[p].zones
    F = e.filter or _EMPTY
    if e.kind == 'target':
        return len(candidates(s, p, O(e, src=c.iid))) > 0
    if e.kind == 'recycleTrash':
        return len(z.trash) >= e.n
    return any(not F.get('types') or inc(F.types, cd(s, x).type) for x in z[e['from']])


def abilityBlocked(s, p, c, ab):
    if (ab.needEmp or ab.disemp) and not c.emp:
        return 'Il faut être Empowered.'
    if ab.notEmp and c.emp:
        return 'Déjà Empowered.'
    if ab.payFx and not canPayFx(s, p, c, ab):
        return 'Rien ne peut payer le coût de cette capacité.'
    if ab.useIf and not mayCond(s, p, O(cond=ab.useIf, src=c.iid)):
        return ABILITY_IF.get(ab.useIf) or 'Condition non remplie.'
    return None


def abilityCost(s, p, ab):
    if ab.costLess != 'temporary':
        return ab.cost
    n = len([u for u in unitsOf(s, p) if u.tmpT or R.kw(cd(s, u).text).temporary])
    return O(ab.cost, e=max(0, ab.cost.e - n))


def revealWatch(s):
    pub = list(s.chain or []) + [x for b in s.bfs for x in (b.units.p1 + b.units.p2 + ((b.gear.p1 or []) + (b.gear.p2 or []) if b.gear else []))]
    for p in SEATS:
        z = s.players[p].zones
        pub.extend(z.base + z.legend + z.champion + z.trash + z.banish)
    for c in pub:
        if c and not c.fd:
            c.pub = True
    for p in SEATS:
        z = s.players[p].zones
        for c in z.hand:
            if c.pub:
                c.rev = True
                c.pop('pub', None)
        for c in z.main + z.runeDeck:
            c.rev = False
            c.pop('pub', None)


def deathWatch(s):
    any_ = False
    for p in SEATS:
        if auto(s, p):
            for c in unitsOf(s, p):
                if (c.dmg or 0) > 0 and c.dmg >= lethal(s, c):
                    f = find(s, c.iid)
                    if f:
                        kill(s, f)
                        any_ = True
    if any_:
        syncCtrl(s)


def staleWatch(s):
    """a prompt that nothing on the board can answer any more is dropped (Demacian Illuminators: every unit that could take
    the buff died in the same fight)"""
    while s.pending and s.pending.kind in ('buff', 'sacrifice', 'target'):
        q = s.pending
        if q.kind == 'target':
            fs = [find(s, i) for i in q.opts]
            ok = any(f and f.zone not in ('trash', 'hand', 'main', 'banish', 'runeDeck') for f in fs)
        elif q.kind == 'sacrifice':
            ok = any(cd(s, u).type == 'Unit' for u in (s.bfs[q.bf].units[q.to] if q.bf is not None else unitsOf(s, q.to)))
        else:
            ok = any((not q.opts or inc(q.opts, u.iid)) and u.iid != q.exclude and (not q.exOnly or u.ex) for u in unitsOf(s, q.to))
        if ok:
            return
        log(s, f'{S(q.card)} : plus aucun choix possible.')
        s.pending = None
        runFx(s)


def mightyWatch(s):
    was = ens(s, 'mighty')
    for p in SEATS:
        now = [c.iid for c in unitsOf(s, p) if hp(s, c) >= 5]
        before = was.get(p)
        was[p] = now
        if before is not None and any(i not in before for i in now):
            legendTrigger(s, p, 'becomeMighty')
        if before is not None:
            for i in [i for i in now if i not in before]:
                unitsEv(s, p, 'allyMighty', O(ctxIid=i))


def attWatch(s):
    for p in SEATS:
        for g in s.players[p].zones.base:
            if g.att != (g.attW or None):
                g.attW = g.att or None
                if g.att:
                    g.attT = s.turn


def exWatch(s):
    for p in SEATS:
        k = len([c for c in unitsOf(s, p) if c.exW is False and c.ex])
        se = k >= 3 and ffind(unitsOf(s, p), lambda u: cd(s, u).name == 'Seraphine, Inspiring')
        if se and ens(s, 'seraOnce').get(p) != s.turn:
            s.seraOnce[p] = s.turn
            fxq(s).append(O(who='self', kind='may', text='Piocher 1 (Seraphine, Inspiring) ?', fx=[O(who='self', kind='draw', n=1)], by=p, card='Seraphine, Inspiring', src=se.iid))
    for p in SEATS:
        for c in unitsOf(s, p):
            was = c.exW
            c.exW = bool(c.ex)
            if was is None or was == c.exW:
                continue
            if c.ex:
                trigger(s, c, 'exhausted', p, bfIdx(s, c))
                unitsEv(s, p, 'otherExhausted', O(), lambda u, c=c: u is not c)
            else:
                trigger(s, c, 'readied', p, bfIdx(s, c))


def hereUnits(s, e, p):
    f = e.src and find(s, e.src)
    at = e.bfAt if e.bfAt is not None else (f.bf if (f and f.zone == 'bf') else None)
    return [c for c in (s.bfs[at].units[p] if at is not None else s.players[p].zones.base) if cd(s, c).type == 'Unit']


def unitsOf(s, p):
    return [c for c in s.players[p].zones.base + [u for b in s.bfs for u in b.units[p]] if cd(s, c).type == 'Unit']


def runFx(s):
    s.fxRun = True
    try:
        runFxLoop(s)
    finally:
        s.fxRun = False
        s.curFx = None
    if not s.pending and not (s.fxQueue and len(s.fxQueue)):
        for k in ('fxPre', 'fxDeclared', 'fxMark', 'fxHit', 'modeUsed'):
            s.pop(k, None)


def runFxLoop(s):
    while s.fxQueue and len(s.fxQueue) and not s.pending:
        e = s.fxQueue.pop(0)
        to = e.by if e.who == 'self' else other(e.by)
        T = seatName(s, to)
        s.curFx = e
        if e.ifHidden and not e.fromHidden:
            continue
        if e.cond and e.kind != 'may' and not mayCond(s, to, e):
            continue
        h = FX.get(e.kind)
        if h:
            h(s, e, to, T)


_UNDEF = object()
FX = {}


def fx(*kinds):
    def deco(f):
        for k in kinds:
            FX[k] = f
        return f
    return deco


def _onb(f):
    return f and f.zone in ('base', 'bf')


@fx('draw')
def _fx_draw(s, e, to, T):
    extra = len([b for i, b in enumerate(s.bfs) if b.ctrl == to and not (e.per == 'bfCtrlOther' and i == e.bfAt)]) if e.per in ('bfCtrl', 'bfCtrlOther') else \
        len([c for c in unitsOf(s, to) if hp(s, c) >= 5]) if e.per == 'mighty' else 0
    n = draw(s, to, e.n + extra)
    log(s, f'{T} pioche {S(n)} ({S(e.card)}).')


@fx('reveal')
def _fx_reveal(s, e, to, T):
    for c in s.players[to].zones.hand:
        c.rev = True
    log(s, f'{T} révèle sa main ({S(e.card)}).')


@fx('token')
def _fx_token(s, e, to, T):
    if e.name == 'Bomb' and e.bfAt is None:
        s.fxQueue.insert(0, O(e, kind='bomb'))
        return
    n = makeTokens(s, to, e, e.bfAt if e.here else None, e.card)
    wm = e.wm or (e.name == 'Sand Soldier' and legendOf(s, to) and cd(s, legendOf(s, to)).name == 'Azir, Emperor of the Sands')
    tok = n and wm and idx(sorted_([u for u in unitsOf(s, to) if cd(s, u).name == 'Sand Soldier'], lambda x, y: int(y.iid[1:]) - int(x.iid[1:])), 0)
    if tok:
        s.fxQueue.insert(0, O(who='self', kind='may', text='Équiper un de vos équipements au Sand Soldier (Weaponmaster) ?', cond='hasGear', fx=[O(who='self', kind='equipBest')], by=e.by, card=e.card, src=tok.iid))


@fx('counter')
def _fx_counter(s, e, to, T):
    t = s.chain and last(s.chain)
    if not t:
        return
    td = cd(s, t)
    tp = td.power or 0
    te = td.energy or 0
    if any(u.emp and cd(s, u).name == 'Mel, Newly Awakened' for u in unitsOf(s, t.cb.by)):
        log(s, f'{td.name} ne peut pas être contré (Mel, Newly Awakened).')
        return

    def mine_(i):
        f = find(s, i)
        return f and f.p == e.by
    mine = any(mine_(i) for i in (t.cb.targets or []))
    if (e.maxE is not None and te > e.maxE) or (e.maxP is not None and tp > e.maxP) or (e.minP is not None and tp < e.minP) or (e.mine and not mine):
        log(s, f'{S(e.card)} : {td.name} ne peut pas être contré ainsi.')
        return
    if e.steal and not e.decided and t.cb.by != to and R.planCost(runesOf(s, to), s.players[to].pool or new_pool(), O(e=0, p=[None])):
        s.fxQueue.insert(0, O(who='self', kind='may', text=f'Payer 1 puissance pour prendre le contrôle de {td.name} et refaire ses choix ? (sinon il est contré)', pay=O(e=0, p=[None]),
                              fx=[O(who='self', kind='steal')], elseFx=[O(e, decided=True)], by=e.by, card=e.card, src=e.src))
        return
    s.fxStore = te
    if e.silence:
        s.silence = O(p=t.cb.by, turn=s.turn)
    s.chain.pop()
    t.pop('cb', None)
    if e.toHand:
        t.rev = True
        s.players[t.owner].zones.hand.append(t)
    else:
        toTrash(s, t)
    log(s, f"{name(s, t)} est contré{' et retourne en main' if e.toHand else ''} ({S(e.card)}){f' : {seatName(s, s.silence.p)} ne peut plus jouer de sorts ce tour' if e.silence else ''}.")


@fx('target')
def _fx_target(s, e, to, T):
    opts = [i for i in candidates(s, to, e) if (e.noDefl or not deflectBlocked(s, to, i, e.src)) and not (e.op in ('duel', 'deathgrip') and i == s.fxMark)]
    hit = (s.fxHit or _EMPTY).get(S(e.src) + '#' + S(e.grp or 0))
    if hit and e.distinct:
        opts = [i for i in opts if i not in hit.ids]
    if hit and e.sameLoc and hit.loc:
        opts = [i for i in opts if locOf(s, i) == hit.loc]
    if hit and e.diffLoc:
        opts = [i for i in opts if locOf(s, i) not in (hit.locs or [])]
    if not len(opts):
        log(s, f'{S(e.card)} : aucune cible valide.')
        return
    pre = s.fxPre and s.fxPre.get(e.src)
    k = find_index(pre, lambda i: i in opts) if pre else -1
    lost = find_index(pre, lambda i: S(i).startswith('gone:')) if (pre and k < 0) else -1
    if lost >= 0:
        pre.pop(lost)
        log(s, f'{S(e.card)} : sa cible n’est plus en jeu.')
        return
    if k >= 0:
        pick = pre.pop(k)
    elif e.opt and (s.fxDeclared or _EMPTY).get(e.src):
        pick = None
    elif len(opts) == 1 and not e.opt:
        pick = opts[0]
    else:
        pick = _UNDEF
    if pick is not _UNDEF and truthy(pick):
        applyTarget(s, e, pick, to)
        return
    if pick is None:
        return
    s.pending = O(kind='target', to=to, n=1, by=e.by, card=e.card, fx=e, opts=opts, opt=bool(e.opt))
    log(s, f'{T} choisit une cible ({S(e.card)}).')


@fx('aoe', 'bfBuff', 'bfRecall', 'foxfire', 'bulletTime', 'bomb', 'stareDown', 'boneSkewer', 'rallyWar')
def _fx_bf(s, e, to, T):
    def ok1(i):
        hb = hiddenHere(s, e)
        return hb is None or i == hb

    def ok2(i):
        if e.kind in ('bomb', 'boneSkewer'):
            return True
        if e.kind == 'stareDown':
            return stareN(s, i, to) > 0
        if e.kind in ('rallyWar', 'aoe', 'foxfire', 'bulletTime'):
            return len(s.bfs[i].units[other(to)]) > 0
        if e.mine or e.kind == 'bfRecall':
            return len(s.bfs[i].units[to]) > 0
        return len(s.bfs[i].units.p1) + len(s.bfs[i].units.p2) > 0
    opts = [i for i in range(len(s.bfs)) if ok1(i)]
    opts = [i for i in opts if ok2(i)]
    if not len(opts):
        return
    pick = e.preBf if inc(opts, e.preBf) else opts[0] if len(opts) == 1 else None
    if pick is not None:
        bfEffect(s, e, pick, to)
        return
    s.pending = O(kind='bf', to=to, n=1, by=e.by, card=e.card, fx=e, opts=opts)
    log(s, f'{T} choisit un champ de bataille ({S(e.card)}).')


@fx('aoeAll')
def _fx_aoeAll(s, e, to, T):
    sides = [other(to)] if e.side == 'enemy' else SEATS
    hit = []
    if e.scope == 'base':
        for q in sides:
            hit.extend(s.players[q].zones.base)
    else:
        for i, b in enumerate(s.bfs):
            if e.scope == 'bf' or (s.showdown and s.showdown.bf == i):
                for q in sides:
                    hit.extend(b.units[q])
    us = [c for c in hit if cd(s, c).type == 'Unit']
    for c in us:
        hurt(s, c, e.n + bonusDmg(s, e.by, c))
    log(s, f"{S(e.card)} inflige {S(e.n)} à {len(us)} unité{'s' if len(us) > 1 else ''}.")
    for c in us:
        if c.dmg >= lethal(s, c):
            f = find(s, c.iid)
            if f:
                kill(s, f)
    syncCtrl(s)


@fx('massBounce')
def _fx_massBounce(s, e, to, T):
    lst = [c for p in SEATS for c in unitsOf(s, p) if hp(s, c) <= e.max]
    for c in lst:
        applyTarget(s, O(op='hand', card=e.card), c.iid, to)


@fx('readyLegend')
def _fx_readyLegend(s, e, to, T):
    for c in s.players[to].zones.legend:
        c.ex = False
    log(s, f'La légende de {T} est redressée ({S(e.card)}).')


@fx('add')
def _fx_add(s, e, to, T):
    pool = s.players[to].pool
    if not pool:
        pool = s.players[to].pool = new_pool()
    srcF = e.empCost and e.src and find(s, e.src)
    cst = e.empCost if (srcF and srcF.c.emp) else e.cost
    fk = e.src and find(s, e.src)
    k = fk and R.addOnly(cd(s, fk.c).text)
    if k:
        ens(pool, 'r', list).append(O(k=k, e=cst.e, p=len(cst.p)))
    else:
        pool.e += cst.e
        for x in cst.p:
            pool.p.append(x[0] if x else 'any')
    log(s, f'{T} ajoute {costText(cst)} à sa réserve ({S(e.card)}).')


@fx('allKw')
def _fx_allKw(s, e, to, T):
    for c in [c for c in hereUnits(s, e, to) if not (e.notSelf and c.iid == e.src)]:
        if e.kw == 'shield':
            c.ts = (c.ts or 0) + e.n
        if e.kw == 'assault':
            c.ta = (c.ta or 0) + e.n
    log(s, f"{S(e.card)} : les autres unités de {T} ici gagnent [{'Assault' if e.kw == 'assault' else 'Shield'}{' ' + S(e.n) if (e.n or 0) > 1 else ''}] ce tour.")


@fx('readyAll', 'exhaustAll')
def _fx_readyAll(s, e, to, T):
    for c in unitsOf(s, to):
        if e.kind == 'readyAll' and c.ex and cantReady(s, c, to):
            continue
        if e.kind == 'readyAll' and c.ex:
            haven(s, to, c)
        c.ex = e.kind == 'exhaustAll'
    log(s, f"Les unités de {T} sont {'redressées' if e.kind == 'readyAll' else 'épuisées'} ({S(e.card)}).")


@fx('killGearAll')
def _fx_killGearAll(s, e, to, T):
    for p in SEATS:
        for c in [c for c in s.players[p].zones.base if cd(s, c).type == 'Gear']:
            f = find(s, c.iid)
            if f:
                kill(s, f)


@fx('wheel')
def _fx_wheel(s, e, to, T):
    for p in SEATS:
        h = s.players[p].zones.hand
        xs = h[:]
        del h[:]
        for c in xs:
            toTrash(s, c)
        discarded(s, p, xs)
        draw(s, p, e.n)
    log(s, f'Chaque joueur défausse sa main et pioche {S(e.n)} ({S(e.card)}).')


@fx('wipe')
def _fx_wipe(s, e, to, T):
    for f in [find(s, c.iid) for p in SEATS for c in unitsOf(s, p)]:
        kill(s, f)
    syncCtrl(s)


@fx('allMight')
def _fx_allMight(s, e, to, T):
    side = other(to) if e.enemy else to
    us = [c for c in (hereUnits(s, e, side) if e.here else unitsOf(s, side)) if not (e.notSelf and c.iid == e.src)]
    for c in [u for u in us if not e.tag or inc(cd(s, u).tags or [], e.tag)]:
        n = max(e.n, min(0, e.min - hp(s, c))) if e.min is not None else e.n
        c.tb = (c.tb or 0) + n
    who = 'Les unités adverses' if e.enemy else f"Les {'autres ' if e.notSelf else ''}unités de {T}"
    log(s, f"{who}{' ici' if e.here else ''} gagnent {'+' if e.n > 0 else ''}{S(e.n)} force ce tour ({S(e.card)}).")


@fx('channel')
def _fx_channel(s, e, to, T):
    z = s.players[to].zones
    k = channel(s, to, e.n)
    if e.ex:
        for r in tail(z.runes, k):
            r.ex = True
    log(s, f"{T} canalise {S(k)} rune{'s' if k > 1 else ''}{' épuisée' + ('s' if k > 1 else '') if e.ex else ''} ({S(e.card)}).")
    if e.elseDraw and k < e.n:
        d0 = draw(s, to, e.elseDraw)
        log(s, f'{T} pioche {S(d0)} ({S(e.card)}).')


@fx('playMe')
def _fx_playMe(s, e, to, T):
    f = e.src and find(s, e.src)
    if not f or f.zone not in ('trash', 'main'):
        return
    err = playCard(s, to, O(type='play', iid=e.src), O(fx=True, free=True, how=f' depuis sa défausse ({S(e.card)})'))
    if err:
        log(s, f'{S(e.card)} : {err}')


@fx('followMove')
def _fx_followMove(s, e, to, T):
    f = e.src and find(s, e.src)
    if _onb(f):
        placeUnit(s, e.src, e.loc, O(op='moveTo', card=e.card))


@fx('readyToken')
def _fx_readyToken(s, e, to, T):
    u = last([x for x in unitsOf(s, to) if cd(s, x).name == e.name and x.ex])
    if u:
        u.ex = False
        log(s, f'{name(s, u)} est redressé ({S(e.card)}).')


@fx('rally')
def _fx_rally(s, e, to, T):
    ens(s, 'rally')[to] = s.turn
    log(s, f'Les unités que {T} joue ce tour reçoivent un buff ({S(e.card)}).')


@fx('killMe')
def _fx_killMe(s, e, to, T):
    f = e.src and find(s, e.src)
    if _onb(f):
        kill(s, f)
        syncCtrl(s)


@fx('topIf')
def _fx_topIf(s, e, to, T):
    z = s.players[to].zones
    c = idx(z.main, 0)
    if not c:
        return
    ok = cd(s, c).type == e.type
    z.main.pop(0)
    (z.hand if ok else z.main).append(c)
    log(s, f"{T} révèle {name(s, c)} : {'en main' if ok else 'recyclé'} ({S(e.card)}).")
    if not ok:
        recycled(s, to, 1)


@fx('buffPlus')
def _fx_buffPlus(s, e, to, T):
    ens(s, 'buffPlus')[to] = s.turn
    log(s, f'Les buffs donnent +1 force de plus aux unités de {T} ce tour ({S(e.card)}).')


@fx('enterReady')
def _fx_enterReady(s, e, to, T):
    ens(s, 'enterReady')[to] = s.turn
    log(s, f'Les unités que {T} joue ce tour arrivent prêtes ({S(e.card)}).')


@fx('tome')
def _fx_tome(s, e, to, T):
    ens(s, 'tome')[to] = s.turn
    log(s, f'Le prochain sort de {T} ce tour inflige 1 dégât bonus ({S(e.card)}).')


@fx('buffHere')
def _fx_buffHere(s, e, to, T):
    me = e.src and find(s, e.src)
    if me and me.zone == 'bf':
        src = (s.bfs[me.bf].units.p1 + s.bfs[me.bf].units.p2) if e.all else s.bfs[me.bf].units[to]
        for u in [u for u in src if (e.all or u is not me.c) and cd(s, u).type == 'Unit']:
            buff(s, u)


@fx('enterNext')
def _fx_enterNext(s, e, to, T):
    ens(s, 'enterNext')[to] = s.turn
    log(s, f'La prochaine unité que {T} joue ce tour arrive prête ({S(e.card)}).')


@fx('fanfare')
def _fx_fanfare(s, e, to, T):
    f = s.fanfare
    s.fanfare = O(p=to, turn=s.turn, n=(f.n if (f and f.p == to and f.turn == s.turn) else 0) + e.n)
    log(s, f'{T} piochera 1 pour chacune des {S(e.n)} prochaines unités jouées ce tour ({S(e.card)}).')


@fx('healHere')
def _fx_healHere(s, e, to, T):
    b = idx(s.bfs, e.bfAt) if e.bfAt is not None else None
    if b:
        for u in b.units[to]:
            u.dmg = 0
        log(s, f'Les unités de {T} ici sont soignées ({S(e.card)}).')


@fx('trashHand')
def _fx_trashHand(s, e, to, T):
    f = e.ctxIid and find(s, e.ctxIid)
    if f and f.zone == 'trash':
        splice(f.arr, f.i, 1)
        f.c.rev = True
        s.players[f.c.owner].zones.hand.append(f.c)
        log(s, f'{name(s, f.c)} revient dans la main de son propriétaire ({S(e.card)}).')


def _convCost(to, n):
    return O(e=0, p=[None] * n) if to == 'e' else O(e=n, p=[])


@fx('convert')
def _fx_convert(s, e, to, T):
    """Hextech Anomaly (Power into Energy), Ancient Henge (Energy into Power): any amount"""
    pool = s.players[to].pool or new_pool()
    opts = []
    n = 1
    while n <= 12 and R.planCost(runesOf(s, to), pool, _convCost(e.to, n)):
        opts.append(O(label=f'{n} puissance → {n} énergie' if e.to == 'e' else f'{n} énergie → {n} puissance', fx=[O(who='self', kind='convertN', n=n, to=e.to)]))
        n += 1
    if not opts:
        log(s, f'{S(e.card)} : {T} n’a rien à convertir.')
        return
    s.fxQueue.insert(0, O(e, kind='mode', n=1, opts=opts))


@fx('convertN')
def _fx_convertN(s, e, to, T):
    if not charge(s, to, _convCost(e.to, e.n)):
        return
    pl = s.players[to]
    if not pl.pool:
        pl.pool = new_pool()
    if e.to == 'e':
        pl.pool.e += e.n
    else:
        pl.pool.p.extend(['any'] * e.n)
    log(s, f"{T} ajoute {S(e.n)} {'énergie' if e.to == 'e' else 'puissance'} à sa réserve ({S(e.card)}).")


@fx('namiNext')
def _fx_namiNext(s, e, to, T):
    s.namiNext = O(p=to, turn=s.turn)
    log(s, f'La prochaine unité que {T} joue ce tour sera redressée et buffée ({S(e.card)}).')


@fx('ravingWitness')
def _fx_ravingWitness(s, e, to, T):
    z = s.players[to].zones
    top = idx(z.main, 0)
    if not top:
        return
    if cd(s, top).type == 'Unit' and (cd(s, top).might or 0) >= 5:
        draw(s, to, 1)
        log(s, f'{T} révèle {name(s, top)} (Mighty) et le pioche ({S(e.card)}).')
    else:
        z.main.append(z.main.pop(0))
        log(s, f'{T} révèle {name(s, top)} et le recycle ({S(e.card)}).')
        recycled(s, to, 1)


@fx('bandit')
def _fx_bandit(s, e, to, T):
    tops = [O(q=q, c=idx(s.players[q].zones.main, 0)) for q in SEATS]
    tops = [x for x in tops if x.c]
    low = jmin(*[cd(s, x.c).energy or 0 for x in tops])
    for x in tops:
        z = s.players[x.q].zones
        if x.q == to and (cd(s, x.c).energy or 0) == low:
            draw(s, to, 1)
            log(s, f'{T} révèle {name(s, x.c)} et le pioche ({S(e.card)}).')
        else:
            z.main.append(z.main.pop(0))
            log(s, f'{seatName(s, x.q)} révèle {name(s, x.c)}, recyclé ({S(e.card)}).')


@fx('anglerPull')
def _fx_anglerPull(s, e, to, T):
    me = e.src and find(s, e.src)
    o = other(to)
    if not me or me.zone != 'bf':
        log(s, f'{S(e.card)} : il faut être sur un champ de bataille.')
        return
    u = idx(sorted_([u for u in unitsOf(s, o) if bfOf(s, u) != me.bf], hp_asc(s)), 0)
    if u:
        placeUnit(s, u.iid, me.bf, O(op='moveTo', card=e.card))


@fx('moveDeploy')
def _fx_moveDeploy(s, e, to, T):
    g = ffind(s.players[to].zones.base, lambda x: cd(s, x).type == 'Gear' and not x.att and '[Deploy]' in (cd(s, x).text or ''))
    b = idx(sorted_(list(range(len(s.bfs))), lambda a, c: len(s.bfs[c].units[to]) - len(s.bfs[a].units[to])), 0)
    if not g or b is None:
        log(s, f'{S(e.card)} : aucun équipement [Deploy] à déplacer.')
        return
    remove(s.players[to].zones.base, g)
    bgear(s.bfs[b], to).append(g)
    log(s, f'{name(s, g)} est déplacé sur un champ de bataille ({S(e.card)}).')


@fx('relicBurn')
def _fx_relicBurn(s, e, to, T):
    top = idx(s.players[to].zones.main, 0)
    k = burn(s, to, 1)
    log(s, f'{T} brûle {S(k)} carte ({S(e.card)}).')
    if k and top and cd(s, top).type == 'Unit' and (cd(s, top).might or 0) > 0:
        s.fxQueue.insert(0, O(who='self', kind='target', op='might', n=cd(s, top).might, side='friendly', by=e.by, card=e.card, src=e.src))


@fx('kennenFlow')
def _fx_kennenFlow(s, e, to, T):
    sp = idx(sorted_([x for x in s.players[to].zones.trash if cd(s, x).type == 'Spell' and len(R.playFx(cd(s, x)))], en_desc(s)), 0)
    if sp:
        sp.flowT = s.turn
        log(s, f'{name(s, sp)} gagne [Flow] ce tour ({S(e.card)}).')


@fx('empowerSelf')
def _fx_empowerSelf(s, e, to, T):
    f = e.src and find(s, e.src)
    if _onb(f):
        empower(s, to, f.c, e.card)


@fx('empowerGear')
def _fx_empowerGear(s, e, to, T):
    allg = s.players[to].zones.base + [g for i in range(len(s.bfs)) for g in gearAt(s, i, to)]
    g = idx(sorted_([x for x in allg if x.iid != e.src and not x.emp and cd(s, x).type == 'Gear' and '[Empower]' in (cd(s, x).text or '')], en_desc(s)), 0)
    if g:
        empower(s, to, g, e.card)
    else:
        log(s, f'{S(e.card)} : aucun équipement à rendre Empowered.')


@fx('glowstone')
def _fx_glowstone(s, e, to, T):
    f = e.src and find(s, e.src)
    if not f:
        return
    o = other(to)
    splice(f.arr, f.i, 1)
    f.c.att = None
    s.players[o].zones.base.append(f.c)
    log(s, f'{seatName(s, o)} prend le contrôle de Glowstone (il explosera à la fin de son tour).')


@fx('pakaa')
def _fx_pakaa(s, e, to, T):
    z = s.players[to].zones
    top = idx(z.main, 0)
    me = e.src and find(s, e.src)
    if not top:
        return
    if cd(s, top).type == 'Unit':
        draw(s, to, 1)
        log(s, f'{T} révèle {name(s, top)} et le pioche ({S(e.card)}).')
    else:
        z.main.pop(0)
        toTrash(s, top)
        if me:
            me.c.tb = (me.c.tb or 0) + 2
        log(s, f'{T} révèle {name(s, top)}, défaussé : {S(e.card)} gagne +2 force ce tour.')


@fx('constellation')
def _fx_constellation(s, e, to, T):
    mine = sorted_(unitsOf(s, to) + [g for g in s.players[to].zones.base if cd(s, g).type == 'Gear' and g.iid != e.src],
                   lambda a, b: (int(isToken(s, b)) - int(isToken(s, a))) or ((cd(s, a).energy or 0) - (cd(s, b).energy or 0)))[:3]
    if len(mine) < 3:
        return
    for c in mine:
        f = find(s, c.iid)
        if f:
            kill(s, f)
    syncCtrl(s)
    if not addScore(s, to, 1):
        return
    log(s, f'{T} détruit 3 de ses permanents et marque 1 point ({S(e.card)}).')
    winCheck(s, to)


@fx('gutter')
def _fx_gutter(s, e, to, T):
    n = sum(len([u for u in b.units[to] if cd(s, u).type == 'Unit']) for b in s.bfs)
    if len(s.players[to].zones.hand) == 4 and n == 4 and not s.winner:
        s.winner = to
        log(s, f'🏆 {T} a exactement 4 cartes en main et 4 unités sur les champs de bataille : victoire ({S(e.card)}) !')


@fx('gankHere')
def _fx_gankHere(s, e, to, T):
    me = e.src and find(s, e.src)
    if me and me.zone == 'bf':
        for u in s.bfs[me.bf].units[to]:
            if cd(s, u).type == 'Unit':
                u.tg = True
        log(s, f'Les unités de {T} ici gagnent [Ganking] ce tour ({S(e.card)}).')


@fx('recycleOppTrash')
def _fx_recycleOppTrash(s, e, to, T):
    o = other(to)
    tr = s.players[o].zones.trash
    srt = sorted_(tr, en_desc(s))
    pick = srt[:e.n] if e.n is not None else srt
    for c in pick:
        remove(tr, c)
        s.players[o].zones.main.append(c)
    if len(pick):
        log(s, f"{seatName(s, o)} recycle {', '.join(name(s, c) for c in pick)} de sa défausse ({S(e.card)}).")
        recycled(s, o, len(pick))


@fx('recycleAnyTrash')
def _fx_recycleAnyTrash(s, e, to, T):
    k = 0
    for q in [other(to), to]:
        z = s.players[q].zones
        while e.n is not None and k < e.n and len(z.trash):
            z.main.append(z.trash.pop())
            k += 1
    if k:
        log(s, f"{T} recycle {S(k)} carte{'s' if k > 1 else ''} des défausses ({S(e.card)}).")
        recycled(s, to, k)


@fx('aurora')
def _fx_aurora(s, e, to, T):
    z = s.players[to].zones
    i = find_index(z.main, lambda c: cd(s, c).type == 'Unit')
    if i < 0:
        log(s, f'{S(e.card)} : aucune unité dans le deck.')
        return
    rest = splice(z.main, 0, i)
    u = z.main[0]
    log(s, f"{T} révèle {len(rest) + 1} carte{'s' if len(rest) else ''} : {name(s, u)} ({S(e.card)}).")
    z.main.extend(rest)
    if len(rest):
        recycled(s, to, len(rest))
    err = playCard(s, to, O(type='play', iid=u.iid), O(fx=True, free=True, how=f' grâce à {S(e.card)}'))
    if err:
        log(s, f'{S(e.card)} : {err}')


@fx('xp')
def _fx_xp(s, e, to, T):
    if e.per == 'units':
        e.n = len(unitsOf(s, to))
    if e.n > 0:
        ens(s, 'xpT')[to] = s.turn
    s.players[to].xp = max(0, (s.players[to].xp or 0) + e.n)
    log(s, f'{T} gagne {S(e.n)} XP ({S(e.card)}).')


@fx('burn')
def _fx_burn(s, e, to, T):
    k = burn(s, to, e.n)
    log(s, f"{T} brûle {S(k)} carte{'s' if k > 1 else ''} du dessus de son deck ({S(e.card)}).")


@fx('may')
def _fx_may(s, e, to, T):
    if not mayCond(s, to, e):
        return
    if e.exMe:
        f = e.src and find(s, e.src)
        if not f or f.c.ex:
            return
    if e.pay and not R.planCost(runesOf(s, to), s.players[to].pool or new_pool(), e.pay):
        log(s, f'{S(e.card)} : {T} ne peut pas payer ({costText(e.pay)}).')
        return
    s.pending = O(kind='confirm', to=to, n=0, by=e.by, card=e.card, text=e.text, fx=e, ai=e.ai is not False)
    log(s, f'{T} choisit d’utiliser ou non {S(e.card)}.')


PICK_FROM = O(oppHand='dans la main adverse', oppTrash='dans la défausse adverse', hand='dans sa main', banish='parmi ses cartes bannies')


def _top(arr, n):
    """arr.slice(0, n)"""
    return arr[:n] if n is not None else arr[:]


@fx('pick')
def _fx_pick(s, e, to, T):
    if e.disc == 'stored':
        e.disc = s.fxStore or 0
    frm = e['from'] if 'from' in e else None
    if frm == 'oppHand' and e.reveal:
        for c in s.players[other(to)].zones.hand:
            c.rev = True
        log(s, f'{seatName(s, other(to))} révèle sa main ({S(e.card)}).')
    if frm == 'top' and nocturne(s, to, _top(s.players[to].zones.main, e.n), e):
        return
    z = s.players[to].zones
    src = s.players[other(to)].zones.hand if frm == 'oppHand' else s.players[other(to)].zones.trash if frm == 'oppTrash' else z.trash + s.players[other(to)].zones.trash if frm == 'anyTrash' else \
        _top(z.main, e.n) if frm == 'top' else z.hand if frm == 'hand' else z.banish if frm == 'banish' else z.trash
    pool = [c for c in src if c.iid != e.src]
    F = e.filter or O()

    def pl_pool():
        return s.players[to].pool or new_pool()

    def afford(c):
        if not auto(s, to) or e.then == 'hand':
            return True
        if e.then == 'playDisc':
            cc = R.cardCost(cd(s, c))
            return bool(R.planCost(runesOf(s, to), pl_pool(), O(cc, e=max(0, cc.e - (e.disc or 0)))))
        if e.then == 'playPaid':
            return bool(R.planCost(runesOf(s, to), pl_pool(), R.cardCost(cd(s, c))))
        return not e.payPower or bool(R.planCost(runesOf(s, to), pl_pool(), O(e=0, p=R.cardCost(cd(s, c)).p)))

    def ok(c):
        d = cd(s, c)
        lk = s.lastKill
        return afford(c) and (e.any or frm == 'oppHand' or d.type in ('Unit', 'Gear', 'Spell')) and (not F.notTypes or not inc(F.notTypes, d.type)) and \
            (not F.ltStored or (d.might or 0) < (s.fxStore or 0)) and (not F.dom or inc(d.domain or [], F.dom)) and (not F.get('equip') or '[Equip]' in (d.text or '')) and \
            (F.maxMightKilled is None or (d.might or 0) <= ((lk or _EMPTY).get('m') or 0) + F.maxMightKilled) and (not F.hidden or R.kw(d.text).hidden) and \
            (not F.ltPts or (d.energy or 0) < s.players[to].score) and (not F.types or inc(F.types, d.type)) and (F.maxE is None or (d.energy or 0) <= F.maxE) and \
            (F.maxP is None or (d.power or 0) <= F.maxP) and (F.minE is None or (d.energy or 0) >= F.minE) and (not F.tags or any(inc(d.tags or [], t) for t in F.tags)) and \
            (not F.sarco or c.sarco == e.src) and (not F.leKilled or bool(lk and lk.turn == s.turn and (d.energy or 0) <= lk.e and (d.power or 0) <= lk.p))
    cards = [c.iid for c in pool if ok(c)]
    if not len(cards):
        log(s, f'{S(e.card)} : aucune carte possible.')
        if frm == 'top':
            for c in splice(z.main, 0, e.n):
                z.main.append(c)
        return
    s.pending = O(kind='pick', to=to, n=1, by=e.by, card=e.card, cards=cards)
    s.pending['from'] = frm
    s.pending.update(fx=e, opt=frm != 'oppHand' or e.then == 'oppPlayStun', top=[c.iid for c in pool] if frm == 'top' else None)
    where = f'parmi les {len(pool)} du dessus de son deck' if frm == 'top' else PICK_FROM.get(frm) or 'dans sa défausse'
    log(s, f'{T} choisit une carte {where} ({S(e.card)}).')


@fx('profiteer')
def _fx_profiteer(s, e, to, T):
    mine = s.players[to].zones.legend + s.players[to].zones.base + [u for b in s.bfs for u in b.units[to]]
    frm = ffind(mine, lambda c: c.emp)
    dest = ffind(mine, lambda c: not c.emp and '[Empower]' in (cd(s, c).text or '') and any(x.emp for x in R.statics(cd(s, c).text)))
    if not frm or not dest:
        return
    frm.emp = False
    empower(s, to, dest)
    log(s, f"{name(s, frm)} n'est plus Empowered, {name(s, dest)} le devient ({S(e.card)}).")


@fx('albus')
def _fx_albus(s, e, to, T):
    us = [c for c in unitsOf(s, to) if (c.buff or 0) > 0]
    for c in us:
        c.buff = 0
    k = channel(s, to, len(us))
    for r in tail(s.players[to].zones.runes, k):
        r.ex = True
    log(s, f"{T} dépense {len(us)} buff{'s' if len(us) > 1 else ''} et canalise {S(k)} rune{'s' if k > 1 else ''} épuisée{'s' if k > 1 else ''} ({S(e.card)}).")


@fx('bardMove')
def _fx_bardMove(s, e, to, T):
    L = legendOf(s, to)
    opn = find_index(s.bfs, lambda b: not len(b.units.p1) and not len(b.units.p2))
    if not L or L.ex:
        return
    L.ex = True
    if opn < 0:
        log(s, f'{S(e.card)} : aucun champ de bataille libre.')
        return
    for c in [c for c in s.players[to].zones.base if cd(s, c).type == 'Unit']:
        placeUnit(s, c.iid, opn, O(op='moveTo', card=e.card))


@fx('blindFury')
def _fx_blindFury(s, e, to, T):
    oz = s.players[other(to)].zones
    c = idx(oz.main, 0)
    if not c:
        return
    log(s, f'{T} révèle {name(s, c)} du deck adverse ({S(e.card)}).')
    if cd(s, c).type not in ('Unit', 'Gear', 'Spell'):
        oz.main.append(oz.main.pop(0))
        return
    err = playCard(s, to, O(type='play', iid=c.iid), O(fx=True, free=True, how=f' grâce à {S(e.card)}'))
    if err:
        oz.main.append(oz.main.pop(0))
        log(s, f'{S(e.card)} : {err}')


@fx('muzzle')
def _fx_muzzle(s, e, to, T):
    s.muzzle = O(p=other(to), turn=s.turn)
    log(s, f'{seatName(s, other(to))} ne peut plus jouer de cartes ce tour ({S(e.card)}).')


@fx('callToBattle')
def _fx_callToBattle(s, e, to, T):
    m = s.fxMark and find(s, s.fxMark)
    if not m or m.zone != 'bf':
        return
    u = idx(sorted_([c for c in unitsOf(s, other(to)) if not inc(s.bfs[m.bf].units[other(to)], c)], hp_asc(s)), 0)
    if u:
        placeUnit(s, u.iid, m.bf, O(op='moveTo', card=e.card))


@fx('cataclysm')
def _fx_cataclysm(s, e, to, T):
    for q in SEATS:
        us = sorted_(unitsOf(s, q), hp_desc(s))
        for c in us[1:]:
            f = find(s, c.iid)
            if f:
                kill(s, f)
    syncCtrl(s)


@fx('sarcoBanish')
def _fx_sarcoBanish(s, e, to, T):
    z = s.players[to].zones
    us = [c for c in z.trash if cd(s, c).type == 'Unit']
    z.trash = [c for c in z.trash if not inc(us, c)]
    for c in us:
        c.sarco = e.src
        z.banish.insert(0, c)
    log(s, f"{len(us)} unité{'s' if len(us) > 1 else ''} de la défausse {'sont bannies' if len(us) > 1 else 'est bannie'} ({S(e.card)}).")


@fx('decree5')
def _fx_decree5(s, e, to, T):
    left = 5
    for c in sorted_([c for c in unitsOf(s, other(to)) if inc(cd(s, c).domain or [], 'Order')], hp_desc(s)):
        if hp(s, c) <= left:
            left -= hp(s, c)
            applyTarget(s, O(op='hand', card=e.card), c.iid, to)


@fx('judgment')
def _fx_judgment(s, e, to, T):
    for q in SEATS:
        z = s.players[q].zones

        def rec(c, z=z):
            f = find(s, c.iid)
            if not f:
                return
            splice(f.arr, f.i, 1)
            detach(s, c)
            if isToken(s, c):
                return
            (z.runeDeck if cd(s, c).type == 'Rune' else z.main).append(c)
        for c in sorted_(unitsOf(s, q), hp_desc(s))[2:]:
            rec(c)
        for c in [c for c in z.base if cd(s, c).type == 'Gear'][2:]:
            rec(c)
        for c in z.runes[2:]:
            rec(c)
        for c in z.hand[2:]:
            rec(c)
    syncCtrl(s)
    log(s, f'Chaque joueur garde 2 unités, 2 équipements, 2 runes et 2 cartes en main ; le reste est recyclé ({S(e.card)}).')


@fx('riches')
def _fx_riches(s, e, to, T):
    z = s.players[to].zones
    h = z.hand[:]
    del z.hand[:]
    t = z.trash[:]
    del z.trash[:]
    z.banish[0:0] = h + t
    burn(s, to, 7)
    s.riches = to
    log(s, f'{T} bannit sa main et sa défausse, brûle 7 cartes et peut jouer des cartes depuis sa défausse ({S(e.card)}).')


@fx('buffN')
def _fx_buffN(s, e, to, T):
    us = sorted_([c for c in unitsOf(s, to) if not ((c.buff or 0) > 0) and not (e.other and c.iid == e.src)], hp_desc(s))
    for c in _top(us, e.n):
        buff(s, c)


@fx('edict')
def _fx_edict(s, e, to, T):
    c = idx(sorted_(unitsOf(s, other(to)), hp_asc(s)), 0)
    if c:
        log(s, f'{seatName(s, other(to))} choisit {name(s, c)} ({S(e.card)}).')
        f = find(s, c.iid)
        if f:
            kill(s, f)
        syncCtrl(s)


@fx('takeSpell')
def _fx_takeSpell(s, e, to, T):
    t = last(s.chain or [])
    if not t:
        return
    t.cb.by = to
    t.cb.targets = []
    t.cb.seen = False
    log(s, f'{T} prend le contrôle de {name(s, t)} ({S(e.card)}).')


@fx('overt')
def _fx_overt(s, e, to, T):
    for c in unitsOf(s, to):
        if c.ex and (c.buff or 0) > 0:
            c.buff = 0
            c.ex = False
    for c in unitsOf(s, to):
        buff(s, c)
    log(s, f'{S(e.card)} : unités redressées et buffées.')


@fx('party')
def _fx_party(s, e, to, T):
    for q in [to, other(to)]:
        draw(s, q, 1)
    log(s, f'{seatName(s, other(to))} choisit Cartes : chacun pioche 1 ({S(e.card)}).')


@fx('entourage')
def _fx_entourage(s, e, to, T):
    L = legendOf(s, to)
    if L and L.ex:
        L.ex = False
        log(s, f'La légende de {T} est redressée ({S(e.card)}).')
    else:
        OL = legendOf(s, other(to))
        if OL:
            OL.ex = True
            log(s, f'La légende adverse est épuisée ({S(e.card)}).')


@fx('anvil')
def _fx_anvil(s, e, to, T):
    z = s.players[to].zones
    c = z.main.pop(0) if z.main else None
    if not c:
        return
    c.anvil = to
    z.banish.insert(0, c)
    log(s, f"{T} bannit {name(s, c)} : jouable jusqu'à sa prochaine fin de tour ({S(e.card)}).")


@fx('scope')
def _fx_scope(s, e, to, T):
    z = s.players[to].zones
    c = idx(z.main, 0)
    if not c:
        return
    right = cd(s, c).type == 'Unit'
    log(s, f'{seatName(s, other(to))} devine « unité » ; {name(s, c)} est révélé.')
    if right:
        z.main.append(z.main.pop(0))
    else:
        z.hand.append(z.main.pop(0))


@fx('forge')
def _fx_forge(s, e, to, T):
    z = s.players[to].zones
    g0 = idx(sorted_([c for c in z.base if cd(s, c).type == 'Gear'], en_desc(s)), 0)
    me = find(s, e.src)
    if not g0 or not me:
        return
    remove(z.base, g0)
    g0.att = None
    z.hand.append(g0)
    me.c.ex = False
    me.c.tb = (me.c.tb or 0) + (cd(s, g0).energy or 0)
    log(s, f'{name(s, g0)} retourne en main : {name(s, me.c)} se redresse et gagne +{S(cd(s, g0).energy or 0)} force ({S(e.card)}).')


@fx('tentacles')
def _fx_tentacles(s, e, to, T):
    left = 8
    for c in sorted_([c for b in s.bfs for c in b.units[other(to)] if cd(s, c).type == 'Unit'], hp_desc(s)):
        if hp(s, c) <= left:
            left -= hp(s, c)
            placeUnit(s, c.iid, 'base', O(op='moveTo', card=e.card))


@fx('whirlwind')
def _fx_whirlwind(s, e, to, T):
    for q in [to, other(to)]:
        c = idx(sorted_(unitsOf(s, other(q)), hp_desc(s)), 0)
        if c:
            applyTarget(s, O(op='hand', card=e.card), c.iid, q)


@fx('steal')
def _fx_steal(s, e, to, T):
    t = s.chain and last(s.chain)
    if not t or not t.cb:
        return
    t.cb.update(by=to, targets=[], seen=True)
    t.cb.pop('apply', None)
    log(s, f'{T} prend le contrôle de {name(s, t)} ({S(e.card)}) : ses choix seront refaits.')


@fx('pursuit')
def _fx_pursuit(s, e, to, T):
    u = s.fxMark and find(s, s.fxMark)
    if not u:
        return
    u.c.pursuit = s.turn
    if mayCond(s, to, O(cond='hasGear')):
        s.fxQueue.insert(0, O(who='self', kind='may', text=f'Attacher un de vos équipements à {name(s, u.c)} ?', fx=[O(who='self', kind='equipBest', free=True)], by=e.by, card=e.card, src=u.c.iid))


@fx('silence')
def _fx_silence(s, e, to, T):
    s.silence = O(p=to, turn=s.turn)
    log(s, f'{T} ne peut plus jouer de sorts ce tour ({S(e.card)}).')


@fx('coalesce')
def _fx_coalesce(s, e, to, T):
    z = s.players[to].zones
    n = len(z.runes)
    for r in z.runes:
        r.ex = False
    z.runeDeck.extend(z.runes)
    z.runes = []
    if n:
        legendTrigger(s, to, 'recycleRune')
    k = channel(s, to, 4)
    for r in z.runes:
        r.ex = True
    log(s, f"{T} recycle {n} rune{'s' if n > 1 else ''} et en canalise {S(k)} épuisée{'s' if k > 1 else ''} ({S(e.card)}).")


@fx('sweepHere')
def _fx_sweepHere(s, e, to, T):
    if e.bfAt is None or not idx(s.bfs, e.bfAt):
        return
    for i_ in [u.iid for u in s.bfs[e.bfAt].units[other(to)] if cd(s, u).type == 'Unit' and hp(s, u) <= e.max]:
        placeUnit(s, i_, 'base', O(op='moveTo', card=e.card, by=to))


@fx('moveToCtx')
def _fx_moveToCtx(s, e, to, T):
    f = e.ctxIid and find(s, e.ctxIid)
    me = e.src and find(s, e.src)
    if f and f.zone == 'bf' and me and me.zone in ('base', 'bf') and not (me.zone == 'bf' and me.bf == f.bf):
        placeUnit(s, e.src, f.bf, O(op='moveTo', card=e.card))


@fx('stunCtx')
def _fx_stunCtx(s, e, to, T):
    f = e.ctxIid and find(s, e.ctxIid)
    g = e.src and find(s, e.src)
    if f and f.zone in ('base', 'bf') and g and not g.c.ex:
        g.c.ex = True
        f.c.st = True
        log(s, f'{name(s, f.c)} est étourdi ({S(e.card)}).')
        legendTrigger(s, to, 'stunEnemy')
        unitsEv(s, to, 'stunEnemy', O(ctxIid=f.c.iid))


@fx('prefect')
def _fx_prefect(s, e, to, T):
    for i_ in [e.src, e.ctxIid]:
        f = find(s, i_)
        if not f or f.zone not in ('base', 'bf', 'bfgear'):
            continue
        splice(f.arr, f.i, 1)
        detach(s, f.c)
        if not isToken(s, f.c):
            s.players[f.c.owner].zones.banish.insert(0, f.c)
        log(s, f'{name(s, f.c)} est banni ({S(e.card)}).')
    syncCtrl(s)


@fx('zeroPlay')
def _fx_zeroPlay(s, e, to, T):
    g = find(s, e.src)
    if not g:
        return
    splice(g.arr, g.i, 1)
    g.c.att = None
    s.players[g.c.owner].zones.banish.insert(0, g.c)
    log(s, f'{S(e.card)} est banni.')
    for c in [c for q in SEATS for c in s.players[q].zones.banish if c.zd == e.src]:
        c.pop('zd', None)
        err = playCard(s, to, O(type='play', iid=c.iid), O(fx=True, free=True, how=f' grâce à {S(e.card)}'))
        if err:
            log(s, f'{T} ne peut pas jouer {name(s, c)} : {err}')


@fx('selfBase')
def _fx_selfBase(s, e, to, T):
    f = e.src and find(s, e.src)
    if f and f.zone == 'bf':
        placeUnit(s, e.src, 'base', O(op='moveTo', card=e.card))


@fx('deckTop')
def _fx_deckTop(s, e, to, T):
    for p in ['p1', 'p2']:
        z = s.players[p].zones.main
        i = find_index(z, lambda c: c.iid == e.ctxIid)
        if i >= 0:
            z[0:0] = splice(z, i, 1)
            log(s, f'{name(s, z[0])} va sur le dessus du deck de son propriétaire ({S(e.card)}).')


@fx('readyAny')
def _fx_readyAny(s, e, to, T):
    k = e.n
    us = sorted_([c for c in unitsOf(s, to) if c.ex], hp_desc(s))
    gs = [c for c in s.players[to].zones.base if c.ex and cd(s, c).type == 'Gear']
    rs = [r for r in s.players[to].zones.runes if r.ex]
    for c in us + gs + rs:
        if not k:
            break
        c.ex = False
        k -= 1
    log(s, f"{T} redresse {S(e.n - k)} carte{'s' if e.n - k > 1 else ''} ({S(e.card)}).")


@fx('aoeEnemyHere')
def _fx_aoeEnemyHere(s, e, to, T):
    b = e.bfAt is not None and idx(s.bfs, e.bfAt)
    if not b:
        return
    if e.n == 'srcMight':
        me = e.src and find(s, e.src)
        e.n = hp(s, me.c) if me else 0
    en = [c for c in b.units[other(to)] if cd(s, c).type == 'Unit']
    if not len(en):
        return
    for c in en:
        hurt(s, c, e.n + bonusDmg(s, to, c))
    log(s, f'{S(e.card)} inflige {S(e.n)} à chaque unité ennemie ici.')
    for c in en:
        if c.dmg >= lethal(s, c):
            f = find(s, c.iid)
            if f:
                kill(s, f)
    syncCtrl(s)


@fx('dfbMark')
def _fx_dfbMark(s, e, to, T):
    h = (s.fxHit or _EMPTY).get(S(e.src) + '#0') or O(ids=[])
    i = idx(h.ids, 0)
    v = i and find(s, i)
    me = find(s, e.src)
    if v and (v.c.lastHp or 0) <= 3 and me and me.zone == 'trash':
        me.c.dfb = True
        log(s, f'{S(e.card)} pourra être rejoué depuis la défausse pour 1 puissance.')


@fx('minefield')
def _fx_minefield(s, e, to, T):
    bombs = [g for i in range(len(s.bfs)) for g in gearAt(s, i, to) if cd(s, g).name == 'Bomb']
    for g in bombs:
        f = find(s, g.iid)
        if f:
            kill(s, f)
    s.minefield = O(p=to, n=len(bombs), turn=s.turn)
    log(s, f"{T} fait exploser {len(bombs)} Bomb{'s' if len(bombs) > 1 else ''} : autant en fin de tour ({S(e.card)}).")


@fx('lastCaress')
def _fx_lastCaress(s, e, to, T):
    s.anyBf = O(p=to, turn=s.turn)
    log(s, f"La prochaine unité de {T} ce tour peut être jouée sur n'importe quel champ de bataille et sera buffée ({S(e.card)}).")


@fx('fromTrashToHand')
def _fx_fromTrashToHand(s, e, to, T):
    f = e.src and find(s, e.src)
    if f and f.zone == 'trash':
        splice(f.arr, f.i, 1)
        s.players[to].zones.hand.append(f.c)
        log(s, f'{T} reprend {name(s, f.c)} en main ({S(e.card)}).')


@fx('mode')
def _fx_mode(s, e, to, T):
    used = ens(s, 'modeUsed').get(e.src) or []
    if e.turnUnique:  # "one you've not chosen this turn" (Udyr, Riven): remembered for the whole turn
        mt = (s.modeTurn or _EMPTY).get(S(e.src))
        used = mt.ids if (mt and mt.turn == s.turn) else []
    me = e.src and find(s, e.src)

    def okOpt(o, i):
        return not ((e.unique or e.turnUnique) and inc(used, i)) and not (o.needBuff and not (me and (me.c.buff or 0) > 0)) and all(x.kind != 'target' or x.opt or len(candidates(s, to, O(x, src=e.src, bfAt=e.bfAt))) for x in o.fx)
    opts = [O(i=i, label=o.label) for i, o in enumerate(e.opts)]
    opts = [o for o in opts if okOpt(e.opts[o.i], o.i)]
    if not len(opts):
        log(s, f'{S(e.card)} : aucun choix possible.')
        return
    s.pending = O(kind='mode', to=to, n=min(e.n or 1, len(opts)), by=e.by, card=e.card, opts=opts, fx=e)
    log(s, f"{T} choisit {'deux effets' if (e.n or 1) > 1 else 'un effet'} ({S(e.card)}).")


@fx('recycleDead')
def _fx_recycleDead(s, e, to, T):
    z = s.players[to].zones
    f = e.src and find(s, e.src)
    if f and f.zone == 'trash':
        splice(f.arr, f.i, 1)
        z.main.append(f.c)
        log(s, f'{name(s, f.c)} est recyclé ({S(e.card)}).')


@fx('banishDead')
def _fx_banishDead(s, e, to, T):
    f = find(s, e.wearer or e.src)
    if f and f.zone == 'trash':
        splice(f.arr, f.i, 1)
        if e.wearer:
            f.c.zd = e.src
        s.players[f.c.owner].zones.banish.insert(0, f.c)
        log(s, f'{name(s, f.c)} est banni ({S(e.card)}).')


@fx('killBombsHere')
def _fx_killBombsHere(s, e, to, T):
    for g in [g for g in gearAt(s, e.bfAt, to) if g.iid != e.src and cd(s, g).name == 'Bomb']:
        f = find(s, g.iid)
        if f:
            kill(s, f)


@fx('selfHand')
def _fx_selfHand(s, e, to, T):
    f = e.src and find(s, e.src)
    if f and f.zone == 'bfgear':
        splice(f.arr, f.i, 1)
        s.players[f.c.owner].zones.hand.append(f.c)
        log(s, f'{name(s, f.c)} retourne dans la main ({S(e.card)}).')


@fx('lockupRelease')
def _fx_lockupRelease(s, e, to, T):
    f = e.src and find(s, e.src)
    lk = f and f.c.lock and find(s, f.c.lock)
    if not f:
        return
    kill(s, f)
    if lk and lk.zone == 'banish':
        err = playCard(s, to, O(type='play', iid=lk.c.iid), O(fx=True, free=True, how=f' grâce à {S(e.card)}'))
        if err:
            log(s, f'{S(e.card)} : {err}')


@fx('ballChoice')
def _fx_ballChoice(s, e, to, T):
    if e.bfAt is not None and any(cd(s, c).type == 'Unit' for c in s.bfs[e.bfAt].units[other(to)]):
        s.fxQueue.insert(0, O(who='self', kind='aoe', n=2, by=e.by, card=e.card, src=e.src, preBf=e.bfAt, bfAt=e.bfAt))
    else:
        n = draw(s, to, 1)
        log(s, f'{T} pioche {S(n)} ({S(e.card)}).')


@fx('seq')
def _fx_seq(s, e, to, T):
    s.fxQueue[0:0] = [O(x, by=e.by, card=e.card, src=e.src, bfAt=e.bfAt) for x in e.fx]


@fx('readyIid')
def _fx_readyIid(s, e, to, T):
    f = e.ctxIid and find(s, e.ctxIid)
    if _onb(f) and not cantReady(s, f.c, f.p):
        if f.c.ex and f.p == to:
            haven(s, to, f.c)
        f.c.ex = False
        log(s, f'{name(s, f.c)} est redressé ({S(e.card)}).')


@fx('empowerMe')
def _fx_empowerMe(s, e, to, T):
    L = legendOf(s, to)
    if L and not L.emp:
        L.emp = True
        log(s, f'{name(s, L)} devient Empowered ({S(e.card)}).')


@fx('unitDisc')
def _fx_unitDisc(s, e, to, T):
    s.unitDisc = O(p=to, turn=s.turn, e=e.e, n=e.p)
    log(s, f'La prochaine unité de {T} ce tour coûte {S(e.e)} énergie et {S(e.p)} puissance de moins, et sera détruite en fin de tour ({S(e.card)}).')


@fx('teemoHome')
def _fx_teemoHome(s, e, to, T):
    z = s.players[to].zones

    def isT(c):
        return cd(s, c).type == 'Unit' and 'Teemo' in (cd(s, c).name or '') and c.owner == to
    ch = ffind(z.champion, isT)
    u = not ch and ffind([c for q in SEATS for c in unitsOf(s, q)], isT)
    if ch:
        remove(z.champion, ch)
        z.hand.append(ch)
        log(s, f'{T} reprend {name(s, ch)} en main ({S(e.card)}).')
    elif u:
        applyTarget(s, O(op='hand', card=e.card), u.iid, to)
    else:
        log(s, f'{S(e.card)} : aucun Teemo à reprendre.')


@fx('brush')
def _fx_brush(s, e, to, T):
    b = e.bfAt is not None and idx(s.bfs, e.bfAt)
    cid = ffind(list(s.cd.keys()), lambda i: s.cd[i].name == 'Brush' and s.cd[i].type == 'Battlefield')
    if not b or not cid:
        log(s, f'{S(e.card)} : Brush indisponible.')
        return
    was = name(s, b.card) if b.card else 'le champ de bataille'
    b.prev = b.prev or b.card
    b.card = mk(s, cid, to)
    log(s, f'{was} est remplacé par Brush ({S(e.card)}).')


@fx('jhinMark')
def _fx_jhinMark(s, e, to, T):
    t = ffind(s.chain or [], lambda x: x.iid == e.ctxIid)
    if t:
        t.cb.jhin = True
        log(s, f'{name(s, t)} sera banni avec Jhin.')


@fx('readyRunes')
def _fx_readyRunes(s, e, to, T):
    k = 0
    for r in s.players[to].zones.runes:
        if r.ex and e.n is not None and k < e.n:
            r.ex = False
            k += 1
    if k:
        log(s, f"{T} redresse {S(k)} rune{'s' if k > 1 else ''} ({S(e.card)}).")


@fx('reflectHere')
def _fx_reflectHere(s, e, to, T):
    at = s.bfs[e.bfAt].units[to] if e.bfAt is not None else None
    if at is None:
        return
    best = idx(sorted_([c for c in at if cd(s, c).type == 'Unit'], hp_desc(s)), 0)
    if not best:
        return
    cp = mk(s, best.cid, to)
    cp.update(reflect=True, tmpT=True, ex=False)
    at.append(cp)
    log(s, f'{T} crée une copie de {name(s, best)} ({S(e.card)}).')


@fx('decree')
def _fx_decree(s, e, to, T):
    s.decree = s.turn
    log(s, f'Ce tour, toute unité qui subit des dégâts est détruite ({S(e.card)}).')


@fx('freeHide')
def _fx_freeHide(s, e, to, T):
    s.freeHide = O(p=to, turn=s.turn)
    log(s, f'{T} peut cacher des cartes sans payer ce tour ({S(e.card)}).')


@fx('spellDisc')
def _fx_spellDisc(s, e, to, T):
    s.spellDisc = O(p=to, turn=s.turn, n=e.n)
    log(s, f'Le prochain sort de {T} ce tour coûte {S(e.n)} énergie de moins ({S(e.card)}).')


@fx('copiesOfMe')
def _fx_copiesOfMe(s, e, to, T):
    f = e.src and find(s, e.src)
    if not f:
        return
    for i in range(e.n or 0):
        cp = mk(s, f.c.cid, to)
        cp.reflect = True
        (s.bfs[e.bfAt].units[to] if (e.bfAt is not None and idx(s.bfs, e.bfAt)) else s.players[to].zones.base).append(cp)
    log(s, f'{T} crée {S(e.n)} copies de {name(s, f.c)} ({S(e.card)}).')


@fx('extraTurn')
def _fx_extraTurn(s, e, to, T):
    s.extraTurn = to
    log(s, f'{T} jouera un tour supplémentaire ({S(e.card)}).')


@fx('noSpellDmg')
def _fx_noSpellDmg(s, e, to, T):
    s.noSpellDmg = s.turn
    log(s, f'Les dégâts des sorts et capacités sont prévenus ce tour ({S(e.card)}).')


@fx('sacGear')
def _fx_sacGear(s, e, to, T):
    for q in SEATS:
        g = idx(sorted_([x for x in s.players[q].zones.base if cd(s, x).type == 'Gear'], lambda a, b: (cd(s, a).might or 0) - (cd(s, b).might or 0)), 0)
        if g:
            kill(s, find(s, g.iid))
    syncCtrl(s)


@fx('arise')
def _fx_arise(s, e, to, T):
    n = len([g for g in s.players[to].zones.base if cd(s, g).type == 'Gear' and '[Equip]' in (cd(s, g).text or '')])
    if not n:
        return
    makeTokens(s, to, O(name='Sand Soldier', n=n), None, e.card)
    for c in s.players[to].zones.base[-n:][-2:]:
        c.ex = False


@fx('selfTemp')
def _fx_selfTemp(s, e, to, T):
    f = e.src and find(s, e.src)
    if f:
        f.c.tmpT = True
        log(s, f'{name(s, f.c)} gagne [Temporary] ({S(e.card)}).')


@fx('counterUnless')
def _fx_counterUnless(s, e, to, T):
    t = s.chain and last(s.chain)
    if not t:
        return
    c2 = t.cb.by
    cost = O(e=e.e, p=[])
    if auto(s, c2) and R.planCost(runesOf(s, c2), s.players[c2].pool or new_pool(), cost) and pay(s, c2, cost):
        log(s, f'{seatName(s, c2)} paie {S(e.e)} énergie : {name(s, t)} n’est pas contré ({S(e.card)}).')
        return
    s.chain.pop()
    t.pop('cb', None)
    toTrash(s, t)
    log(s, f'{name(s, t)} est contré ({S(e.card)}).')


@fx('recycleSelf')
def _fx_recycleSelf(s, e, to, T):
    if e.ifHidden and not e.fromHidden:
        return
    f = e.src and find(s, e.src)
    if not f or f.isBf:
        return
    splice(f.arr, f.i, 1)
    detach(s, f.c)
    f.c.update(ex=False, dmg=0, buff=0, tb=0, st=False, emp=False, fd=False)
    s.players[f.c.owner].zones.main.append(f.c)
    log(s, f'{name(s, f.c)} est recyclé sous le deck de son propriétaire ({S(e.card)}).')
    syncCtrl(s)


@fx('equipBest')
def _fx_equipBest(s, e, to, T):
    u = (s.fxMark and find(s, s.fxMark)) if e.useMark else (e.src and find(s, e.src))
    if not u:
        return
    gear = sorted_([g for g in s.players[to].zones.base if cd(s, g).type == 'Gear' and '[Equip]' in (cd(s, g).text or '') and g.att != u.c.iid],
                   lambda a, b: (int(bool(a.att)) - int(bool(b.att))) or ((cd(s, b).might or 0) - (cd(s, a).might or 0)))
    for g in gear:
        cost = R.kwCost(cd(s, g).text, 'Equip') or O(e=0, p=[])
        less = O(e=cost.e, p=cost.p[1:])
        if not e.free and kwPay(s, to, g, 'Equip', less):
            continue
        g.att = u.c.iid
        attached(s, to, g, u.c)
        log(s, f"{name(s, g)} est attaché à {name(s, u.c)} ({S(e.card)}{'' if e.free else ', Weaponmaster'}).")
        trigger(s, u.c, 'attach', to, bfIdx(s, u.c))
        break


@fx('recycleRune')
def _fx_recycleRune(s, e, to, T):
    z = s.players[to].zones
    if not len(z.runes):
        return
    r = z.runes.pop(max(0, find_index(z.runes, lambda x: x.ex)))
    r.ex = False
    z.runeDeck.append(r)
    log(s, f'{T} recycle une rune ({S(e.card)}).')


@fx('accelNext')
def _fx_accelNext(s, e, to, T):
    s.accelNext = O(p=to, turn=s.turn)
    log(s, f'La prochaine unité que {T} joue ce tour a [Accelerate] ({S(e.card)}).')


@fx('academy')
def _fx_academy(s, e, to, T):
    s.academy = O(p=to, turn=s.turn)
    log(s, f'Le prochain sort de {T} ce tour a [Repeat] égal à son coût ({S(e.card)}).')


@fx('vaults')
def _fx_vaults(s, e, to, T):
    s.vaults = O(p=to, turn=s.turn)
    log(s, f'Les unités (hors jetons) de {T} coûtent 1 énergie de plus ce tour ({S(e.card)}).')


@fx('killIid')
def _fx_killIid(s, e, to, T):
    f = find(s, e.iid)
    if f:
        f.c.pop('altar', None)
        kill(s, f)
        syncCtrl(s)


@fx('altarKeep')
def _fx_altarKeep(s, e, to, T):
    f = find(s, e.iid)
    if f:
        f.c.pop('altar', None)
        log(s, f'{name(s, f.c)} est sauvé (Altar of Blood).')


@fx('detachIid')
def _fx_detachIid(s, e, to, T):
    f = find(s, e.iid)
    if f and f.c.att:
        f.c.att = None
        log(s, f'{name(s, f.c)} est détaché ({S(e.card)}).')


@fx('accelReady')
def _fx_accelReady(s, e, to, T):
    f = e.src and find(s, e.src)
    if f:
        f.c.ex = False
        log(s, f'{name(s, f.c)} arrive prêt (Accelerate).')


@fx('readyRunesEnd')
def _fx_readyRunesEnd(s, e, to, T):
    er = ens(s, 'endReady')
    er[to] = (er.get(to) or 0) + e.n
    log(s, f'{T} redressera {S(e.n)} runes à la fin du tour ({S(e.card)}).')


@fx('scorePt')
def _fx_scorePt(s, e, to, T):
    if e.cond == 'runeDeckEmpty' and len(s.players[to].zones.runeDeck):
        return
    k = e.n or 1
    if not addScore(s, to, k):
        return
    log(s, f"{T} marque {S(k)} point{'s' if k > 1 else ''} ({S(e.card)}, total {S(s.players[to].score)}).")
    winCheck(s, to)


@fx('remind')
def _fx_remind(s, e, to, T):
    log(s, f'↳ {S(e.card)} : {S(e.text)} (à appliquer à la main).')


@fx('meHand')
def _fx_meHand(s, e, to, T):
    f = e.src and find(s, e.src)
    if not f or f.zone not in ('bf', 'base'):
        return
    splice(f.arr, f.i, 1)
    detach(s, f.c)
    if isToken(s, f.c):
        syncCtrl(s)
        return
    f.c.update(ex=False, dmg=0, buff=0, tb=0, ta=0, ts=0, tt=False, st=False, emp=False)
    s.players[f.c.owner].zones.hand.append(f.c)
    syncCtrl(s)
    log(s, f'{name(s, f.c)} retourne dans la main de {seatName(s, f.c.owner)} ({S(e.card)}).')


@fx('tokensHere')
def _fx_tokensHere(s, e, to, T):
    b = e.bfAt is not None and idx(s.bfs, e.bfAt)
    if not b:
        return
    n = 0
    for arr in [s.players[to].zones.base] + [x.units[to] for x in s.bfs if x is not b]:
        for u in list(arr):
            if cd(s, u).type == 'Unit' and isToken(s, u):
                remove(arr, u)
                b.units[to].append(u)
                n += 1
    syncCtrl(s)
    if n:
        log(s, f"{T} déplace {n} jeton{'s' if n > 1 else ''} unité sur ce champ de bataille ({S(e.card)}).")


@fx('killDamagedHere')
def _fx_killDamagedHere(s, e, to, T):
    b = e.bfAt is not None and idx(s.bfs, e.bfAt)
    if not b:
        return
    for u in [u for u in b.units[other(to)] if cd(s, u).type == 'Unit' and (u.dmg or 0) > 0]:
        f = find(s, u.iid)
        if f:
            kill(s, f)
    syncCtrl(s)


@fx('recycleTrash')
def _fx_recycleTrash(s, e, to, T):
    z = s.players[to].zones
    if e.n is None:
        return
    k = min(e.n, len(z.trash))
    if not k:
        return
    out = splice(z.trash, len(z.trash) - k, k)
    z.main.extend(out)
    recycled(s, to, k)
    log(s, f"{T} recycle {S(k)} carte{'s' if k > 1 else ''} de sa défausse ({S(e.card)}).")


@fx('tfRune')
def _fx_tfRune(s, e, to, T):
    z = s.players[to].zones
    r = z.runeDeck.pop(0) if z.runeDeck else None
    if not r:
        return
    z.runeDeck.append(r)
    showCards(s, to, [r], e.card)
    dom = idx(cd(s, r).domain or [], 0)
    log(s, f'{T} révèle {name(s, r)} et la recycle ({S(e.card)}).')
    base = O(by=e.by, card=e.card, src=e.src, bfAt=e.bfAt)
    if dom == 'Fury':
        s.fxQueue.insert(0, O(base, kind='target', who='self', op='dmgSplash', n=2, splash=1, side='enemy', where='here', max=None))
    elif dom == 'Mind':
        s.fxQueue.insert(0, O(base, kind='draw', who='self', n=1))
    elif dom == 'Order':
        s.fxQueue.insert(0, O(base, kind='target', who='self', op='stun', n=0, side='enemy', where='any', max=None))


@fx('teemoReveal')
def _fx_teemoReveal(s, e, to, T):
    z = s.players[to].zones
    top = splice(z.main, 0, 5)
    if not len(top):
        return
    showCards(s, to, top, e.card)
    z.main.extend(top)
    k = len([c for c in top if R.kw(cd(s, c).text).hidden])
    log(s, f"{T} révèle {', '.join(name(s, c) for c in top)} : {k} carte{'s' if k > 1 else ''} [Hidden] ({S(e.card)}).")
    s.fxQueue[0:0] = [O(kind='target', who='self', op='dmg', n=1, side='enemy', where='here', max=None, by=e.by, card=e.card, src=e.src, bfAt=e.bfAt) for _ in range(k)]


@fx('champBack')
def _fx_champBack(s, e, to, T):
    z = s.players[to].zones
    i = find_index(z.trash, lambda c: c.cid == s.players[to].champCid)
    if len(z.champion) or i < 0:
        return
    z.champion.extend(splice(z.trash, i, 1))
    log(s, f'{T} reprend son champion choisi depuis sa défausse ({S(e.card)}).')


@fx('unitsConquer')
def _fx_unitsConquer(s, e, to, T):
    b = idx(s.bfs, e.bfAt)
    for c in list(b.units[to] if b else []):
        trigger(s, c, 'conquer', to, e.bfAt)


@fx('winIf')
def _fx_winIf(s, e, to, T):
    n = len([c for c in s.bfs[e.bfAt].units[to] if cd(s, c).type == 'Unit'])
    if n >= e.units and not s.winner:
        s.winner = to
        log(s, f'🏆 {T} a {n} unités sur {S(e.card)} et gagne la partie !')


@fx('ravenbloom')
def _fx_ravenbloom(s, e, to, T):
    z = s.players[to].zones
    c = z.main.pop(0) if z.main else None
    if not c:
        return
    showCards(s, to, [c], e.card)
    if cd(s, c).type == 'Spell':
        z.hand.append(c)
        log(s, f'{T} révèle {name(s, c)} : un sort, il va dans sa main ({S(e.card)}).')
    else:
        z.main.append(c)
        log(s, f'{T} révèle {name(s, c)} et le recycle ({S(e.card)}).')


@fx('aoeHere')
def _fx_aoeHere(s, e, to, T):
    b = e.bfAt is not None and idx(s.bfs, e.bfAt)
    if not b:
        return
    us = [c for q in SEATS for c in b.units[q] if cd(s, c).type == 'Unit']
    if not len(us):
        return
    for c in us:
        hurt(s, c, e.n + bonusDmg(s, e.by, c))
    log(s, f'{S(e.card)} inflige {S(e.n)} à chaque unité ici ({len(us)}).')
    for c in us:
        if c.dmg >= lethal(s, c):
            f = find(s, c.iid)
            if f:
                kill(s, f)
    syncCtrl(s)


@fx('spendBuff')
def _fx_spendBuff(s, e, to, T):
    m = e.me and e.src and find(s, e.src)
    c = (m.c if (m and (m.c.buff or 0) > 0) else None) if e.me else ffind(unitsOf(s, to), lambda x: (x.buff or 0) > 0)
    if not c:
        return
    c.buff = 0
    log(s, f'{T} dépense le buff de {name(s, c)} ({S(e.card)}).')
    buffSpent(s, to, 1)


@fx('predict')
def _fx_predict(s, e, to, T):
    top = _top(s.players[to].zones.main, e.n)
    if not len(top):
        return
    if nocturne(s, to, top, e):
        return
    s.pending = O(kind='predict', to=to, n=len(top), by=e.by, card=e.card, cards=[c.iid for c in top])
    log(s, f"{T} regarde {f'les {len(top)} cartes' if len(top) > 1 else 'la carte'} du dessus de son deck ({S(e.card)}).")


@fx('buff')
def _fx_buff(s, e, to, T):
    if e.me:
        f = e.src and find(s, e.src)
        if f:
            buff(s, f.c)
        return
    bfx = idx(s.bfs, e.bfAt)
    units = [c for c in unitsOf(s, to) if not (e.other and c.iid == e.src) and not (e.exOnly and not c.ex) and not (e.here and not (bfx and inc(bfx.units[to], c)))]
    if not len(units):
        return
    if len(units) == 1:
        buff(s, units[0])
        return
    s.pending = O(kind='buff', to=to, n=1, by=e.by, card=e.card, exclude=e.src if e.other else None, exOnly=bool(e.exOnly), opts=[c.iid for c in units])
    log(s, f'{T} choisit une unité à buffer ({S(e.card)}).')


@fx('discard')
def _fx_discard(s, e, to, T):
    hand = s.players[to].zones.hand
    if not len(hand):
        if e.then == 'store':
            s.fxStore = 0
        return
    if len(hand) <= e.n:
        all_ = hand[:]
        del hand[:]
        for c in all_:
            toTrash(s, c)
        log(s, f'{T} défausse toute sa main ({S(e.card)}).')
        discarded(s, to, all_)
        if e.then == 'hwei':
            hwei(s, to, all_[0], e)
        if e.then == 'store':
            s.fxStore = cd(s, all_[0]).energy or 0
        return
    if e.then == 'store':
        s.fxStore = 0
    s.pending = O(kind='discard', to=to, n=e.n, by=e.by, card=e.card, then=e.then, src=e.src)
    log(s, f"{T} doit défausser {S(e.n)} carte{'s' if e.n > 1 else ''} ({S(e.card)}).")


@fx('sacrifice')
def _fx_sacrifice(s, e, to, T):
    here = e.bfAt if (e.here and e.bfAt is not None and idx(s.bfs, e.bfAt)) else None
    units = [u for u in s.bfs[here].units[to] if cd(s, u).type == 'Unit'] if here is not None else unitsOf(s, to)
    if not len(units):
        return
    if len(units) == 1:
        kill(s, find(s, units[0].iid))
        syncCtrl(s)
        return
    s.pending = O(kind='sacrifice', to=to, n=1, by=e.by, card=e.card, bf=here)
    log(s, f'{T} doit détruire une de ses unités ({S(e.card)}).')


def hiddenHere(s, e):
    f = e.hidBf is None and e.src and find(s, e.src)
    hb = e.hidBf if e.hidBf is not None else (f.bf if (f and f.zone == 'hidden') else None)
    if hb is None:
        return None
    c = e.src and find(s, e.src)
    txt = (cd(s, c.c).text or '') if c else ''
    return None if re.search(r'different location|its location|open battlefield', txt, re.I) else hb


_NO_ENEMY = re.compile(r"can't be chosen by enemy spells and abilities", re.I)


def focusOk(s, p, c, where, bf, dom):
    """Decree of Focus: in combat with an enemy unit of that domain, or being chosen by an enemy spell of that domain"""
    def of(x):
        return inc(cd(s, x).domain or [], dom)
    sd = s.showdown
    if where == 'bf' and sd and sd.bf == bf and any(cd(s, u).type == 'Unit' and of(u) for u in s.bfs[bf].units[other(p)]):
        return True
    return any(x.cb and x.cb.by != p and of(x) and inc(x.cb.targets or [], c.iid) for x in (s.chain or []))


def candidates(s, p, e):
    out = []
    hb = hiddenHere(s, e)

    def take(c, ctrl, where, bf):
        d = cd(s, c)
        if c.fd or ((not (d.type == 'Gear' or (d.type == 'Unit' and hp(s, c) <= e.unitOrGear))) if e.unitOrGear is not None else (d.type != 'Gear' if e.gear else d.type != 'Unit')):
            return
        if e.side == 'enemy' and ctrl == p:
            return
        if e.side == 'friendly' and ctrl != p:
            return
        if ctrl != p and _NO_ENEMY.search(d.text or '') and (d.name != 'Master Yi, Unstoppable' or (s.players[ctrl].xp or 0) >= 16):
            return
        if e.notSelf and c.iid == e.src:
            return
        if e.notIid and c.iid == e.notIid:
            return
        if e.self and c.iid != e.src:
            return
        if hb is not None and not (where == 'bf' and bf == hb):
            return
        if e.notHere and where == 'bf' and bf == e.bfAt:
            return
        if e.atMark:
            m = s.fxMark and find(s, s.fxMark)
            if not m or m.c.iid == c.iid or ((where != 'bf' or bf != m.bf) if m.zone == 'bf' else (where != 'base' or ctrl != m.p)):
                return
        if e.atBf and (e.bfAt is None or where != 'bf' or bf != e.bfAt):
            return
        if e.crowd and (where != 'bf' or len(s.bfs[bf].units.p1) + len(s.bfs[bf].units.p2) < e.crowd):
            return
        if e.tag and not inc(d.tags or [], e.tag):
            return
        if e.equip and ('[Equip]' not in (d.text or '') or (e.equip == 'attached') != bool(c.att)):
            return
        if e.exOnly and not c.ex:
            return
        if e.readyOnly and c.ex:
            return
        if e.minM is not None and not (d.type == 'Unit' and hp(s, c) >= e.minM):
            return
        if e.onMark and c.iid != s.fxMark:
            return
        if e.unitAtBf and d.type == 'Unit' and where != 'bf':
            return
        if e.focus and not focusOk(s, p, c, where, bf, e.focus):
            return
        if e.notTag and inc(d.tags or [], e.notTag):
            return
        if e.named and d.name != e.named:
            return
        if e.noTemp and (c.tmpT or R.kw(d.text).temporary):
            return
        if e.diffLoc:
            m = s.fxMark and find(s, s.fxMark)
            if not m or m.c.iid == c.iid or locOf(s, m.c.iid) == ('bf' + S(bf) if where == 'bf' else 'base:' + S(ctrl)):
                return
        if e.tagSrc:
            g = e.src and find(s, e.src)
            if not g or not g.c.listTag or not inc(d.tags or [], g.c.listTag):
                return
        if e.movedThisTurn and c.movedT != s.turn:
            return
        if e.equipped and not any('[Equip]' in (cd(s, g).text or '') for g in gearOn(s, c)):
            return
        if e.lessThanSrc:
            m = e.src and find(s, e.src)
            if not m or hp(s, c) >= hp(s, m.c):
                return
        if e.lessThanMark:
            m = s.fxMark and find(s, s.fxMark)
            if not m or hp(s, c) >= hp(s, m.c):
                return
        if e.where == 'bf' and where != 'bf':
            return
        if e.where == 'base' and where != 'base':
            return
        if e.where == 'here' and (where != 'bf' or (e.bfAt is not None and bf != e.bfAt)):
            return
        if e.max is not None and hp(s, c) > e.max:
            return
        if e.maxE is not None and (d.energy or 0) > (SRC_N.srcMight(s, (find(s, e.src) or _EMPTY).get('c')) if e.maxE == 'srcMight' else e.maxE):
            return
        if e.dom and not inc(d.domain or [], e.dom):
            return
        sd = s.showdown
        if e.where in ('combat', 'attacking') and not (sd and where == 'bf' and bf == sd.bf and (e.where == 'combat' or ctrl == sd.att)):
            return
        out.append(c.iid)
    for q in SEATS:
        for c in s.players[q].zones.base:
            take(c, q, 'base', None)
    for i, b in enumerate(s.bfs):
        for q in SEATS:
            for c in b.units[q] + gearAt(s, i, q):
                take(c, q, 'bf', i)
    return out


_IGNORE_DEFLECT = re.compile(r'Ignore \[Deflect\]', re.I)


def deflectCost(s, p, iid, src):
    f = find(s, iid)
    if not f or not f.p or f.p == p or f.zone not in ('bf', 'base', 'bfgear'):
        return 0
    sc = src and find(s, src)
    if sc and _IGNORE_DEFLECT.search(cd(s, sc.c).text or ''):
        return 0
    if f.zone == 'bf' and bfName(s, f.bf) == 'Heisho, Shell of the World':
        return 0
    if cd(s, f.c).type == 'Gear' and any(cd(s, u).name == 'Watchful Curator' for u in unitsOf(s, f.p)):
        return max(1, kwOf(s, f.c).deflect or 0)
    return kwOf(s, f.c).deflect or 0


def deflPaid(s, src, iid):
    return bool(s.deflPaid and inc(s.deflPaid.get(src) or [], iid))


def deflectBlocked(s, p, iid, src):
    n = deflectCost(s, p, iid, src)
    return (not R.planCost(runesOf(s, p), s.players[p].pool or new_pool(), O(e=0, p=[None] * n))) if (n and auto(s, p) and not deflPaid(s, src, iid)) else False


def payDeflect(s, p, iid, src):
    n = deflectCost(s, p, iid, src)
    if not n:
        return
    if deflPaid(s, src, iid):
        s.deflPaid[src] = [x for x in s.deflPaid[src] if x != iid]
        return
    N = name(s, find(s, iid).c)
    if not auto(s, p):
        return log(s, f'↳ Deflect de {N} : {seatName(s, p)} paie {S(n)} puissance en plus (à la main).')
    if pay(s, p, O(e=0, p=[None] * n)):
        log(s, f'{seatName(s, p)} paie {S(n)} puissance (Deflect de {N}).')


def locOf(s, iid):
    f = find(s, iid)
    return ('bf' + S(f.bf) if f.zone == 'bf' else 'base:' + S(f.p) if f.zone == 'base' else None) if f else None


SRC_N = O(
    srcShield=lambda s, me, c=None: (kwOf(s, me).shield or 0) + (me.ts or 0) if me else 0,
    srcMight=lambda s, me, c=None: hp(s, me) if me else 0,
    srcAssault=lambda s, me, c=None: kwOf(s, me).assault + (me.ta or 0) if me else 0,
    perEquip2=lambda s, me, c=None: 2 * len([g for g in gearOn(s, me) if '[Equip]' in (cd(s, g).text or '')]) if me else 0,
    excess=lambda s, me=None, c=None: s.excess.n if (s.excess and s.excess.turn == s.turn) else 0,
    shield=lambda s, me, c: (kwOf(s, c).shield or 0) + (c.ts or 0),
)


def isnum(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def _ifKill(s, e, iid):
    if e.ifKill and ((find(s, iid) or _EMPTY).get('zone')) not in ('base', 'bf'):
        fxq(s)[0:0] = [O(x, by=e.by, card=e.card, src=e.src) for x in e.ifKill]


def _reset(c, **extra):
    c.update(ex=False, dmg=0, buff=0, tb=0, st=False, **extra)


def applyTarget(s, e, iid, p):
    if e.src and e.src != iid:  # each target actually hit, for the client's arrows (abilities, effects chosen on resolution)
        s.aimSeq = (s.aimSeq or 0) + 1
        t_ = find(s, iid)
        s.aims = (s.aims or [])[-7:] + [O(src=e.src, to=iid, by=p, n=s.aimSeq, own=t_.c.owner if t_ else None)]
    if e.src:
        k = S(e.src) + '#' + S(e.grp or 0)
        fh = ens(s, 'fxHit')
        h = fh.get(k)
        if not h:
            h = fh[k] = O(ids=[], loc=locOf(s, iid))
        h.ids.append(iid)
        ens(h, 'locs', list).append(locOf(s, iid))
    if not e.noDefl:
        payDeflect(s, p, iid, e.src)
    f = find(s, iid)
    if not f:
        return
    if e.src and f.p and f.p != p:
        k = ens(s, 'chose').get(p)
        s.chose[p] = O(turn=s.turn, n=k.n + 1 if (k and k.turn == s.turn) else 1)
    elif e.src and not e.self and f.p == p and cd(s, f.c).type == 'Unit' and e.op not in ('kill', 'hand', 'deck'):  # "me" is not a choice
        legendTrigger(s, p, 'chooseFriendly', O(iid=f.c.iid))
        trigger(s, f.c, 'chosen', p, bfIdx(s, f.c))  # "When you choose me" (Irelia, Fervent)
        unitsEv(s, p, 'chooseFriendly')
    if e.src and f.p == p and f.zone == 'bf' and cd(s, f.c).type == 'Unit' and bfName(s, f.bf) == 'The Dreaming Tree' and ens(s, 'dream').get(p) != s.turn and \
            any(x.name == e.card and x.type == 'Spell' for x in s.cd.values()):
        s.dream[p] = s.turn
        bfTrigger(s, f.bf, 'chooseFriendly', p)
    c = f.c
    N = name(s, c)
    src = f' ({S(e.card)})' if e.card else ''
    if e.spell and f.p == p and cd(s, c).name == 'Jae Medarda':
        k = draw(s, p, 1)
        log(s, f'{seatName(s, p)} pioche {S(k)} (Jae Medarda).')
    if e.src and f.p and f.p != p and e.op in ('moveTo', 'recall', 'swapPlaces', 'demonShade') and any(cd(s, g).name == 'Jagged Cutlass' for g in gearOn(s, c)):
        return log(s, f'{N} ne peut pas être déplacé (Jagged Cutlass){src}.')
    if e.setMark:
        s.fxMark = iid
    if e.nPaid and e.paidExtra:
        e = O(e, n=e.nPaid)
    if e.gren:  # Dancing Grenade: +1 for each time it dealt damage this turn; its target's controller may play it again
        k = s.gren.n if (s.gren and s.gren.turn == s.turn) else 0
        s.gren = O(turn=s.turn, n=k + 1)
        e = O(e, n=2 + k)
        if f.p:
            fxq(s).append(O(who='self', kind='may', text=f'Payer 1 puissance pour relancer {S(e.card)} ({3 + k} dégâts) ?', pay=O(e=0, p=[None]), ai=False, fx=[O(who='self', kind='target', op='dmg', n=2, side='any', where='any', max=None, gren=True)], by=f.p, card=e.card, src=e.src))
    if e.n == 'marked':
        e = O(e, n=c.dmg or 0)
    if isinstance(e.n, str) and SRC_N.get(e.n):
        me = e.src and find(s, e.src)
        e = O(e, n=SRC_N[e.n](s, me and me.c, c))
    if e.nEmp:
        me = e.src and find(s, e.src)
        if me and me.c.emp:
            e = O(e, n=e.nEmp)
    if e.n == 'markE':
        g = s.fxMark and find(s, s.fxMark)
        s.fxMark = None
        e = O(e, n=(cd(s, g.c).energy or 0) if g else 0)
    if e.n == 'negExhausted':
        e = O(e, n=-len([u for u in unitsOf(s, p) if u.ex]))
    if e.n in ('stored', 'markShield'):
        mk_ = s.fxMark and find(s, s.fxMark)
        e = O(e, n=(s.fxStore or 0) if e.n == 'stored' else ((kwOf(s, mk_.c).shield or 0) + (mk_.c.ts or 0)) if mk_ else 0)
    if e.pay1 and not charge(s, p, O(e=0, p=[None])):
        return log(s, f'{seatName(s, p)} ne peut plus payer de puissance ({S(e.card)}).')
    if e.lv6 and (s.players[p].xp or 0) >= 6:
        e = O(e, n=e.lv6)
    if e.tgtEmp and c.emp:
        e = O(e, n=e.tgtEmp)
    if e.perTrashName:
        e = O(e, n=e.n + len([x for x in s.players[p].zones.trash if x.iid != e.src and cd(s, x).name == e.card]))
    if e.op == 'might' and isnum(e.n) and e.n < 0 and any(u.emp and cd(s, u).name == 'Mel, Newly Awakened' for u in unitsOf(s, p)):
        e = O(e, n=e.n - 1)
    if e.src and f.p and f.p != p and c.emp and cd(s, c).name == 'Gangplank, Naval' and (e.op == 'stun' or e.op == 'hand' or (e.op == 'might' and isnum(e.n) and e.n < 0)):
        c.tb = (c.tb or 0) + 3
        return log(s, f"{N} gagne +3 force ce tour au lieu de subir l'effet{src}.")
    if e.op == 'dmg' and f.p and f.p != p and cd(s, c).name == 'Esteemed Hierophant' and len(runesOf(s, f.p)) >= 7:
        return log(s, f'Dégâts à {N} prévenus (7 runes ou plus){src}.')
    if e.nHidden and any(h.owner == p for b in s.bfs for h in (b.hidden or [])):
        e = O(e, n=e.nHidden)
    if (e.op == 'dmg' or e.op == 'dmgSplash') and s.noSpellDmg is not None and s.noSpellDmg == s.turn:
        log(s, f'Dégâts prévenus ({S(e.card)}).')
        return
    op = e.op
    if op == 'dmg':
        atk = e.nAttacking and f.zone == 'bf' and s.showdown and s.showdown.bf == f.bf and s.showdown.att == f.p
        n = (e.nAttacking if atk else e.n7 if (e.n7 and len(runesOf(s, p)) >= 7) else e.n) + (0 if e.noBonus else bonusDmg(s, p, c)) + (e.tome or 0)
        if e.smite:
            c.smite = s.turn
        if e.deathGold:
            c.deathGold = O(p=p, turn=s.turn)
        hurt(s, c, n)
        if e.deathChannel:
            c.deathCh = O(p=p, turn=s.turn)
        log(s, f"{N} subit {S(n)} dégât{'s' if n > 1 else ''}{src}.")
    elif op == 'kill':
        q = f.p
        kill(s, f)
        syncCtrl(s)
        if e.ctrlDraw and q:
            k = draw(s, q, e.ctrlDraw)
            log(s, f'{seatName(s, q)} pioche {S(k)} ({S(e.card)}).')
        if e.ctrlGold and q:
            makeTokens(s, q, O(name='Gold', n=1, ex=True), None, e.card)
        if e.gold:
            makeTokens(s, p, O(name='Gold', n=2 if q == p else 1, ex=True), None, e.card)
        _ifKill(s, e, iid)
        return
    elif op == 'equipToggle':
        on = ffind(gearOn(s, c), lambda g: '[Equip]' in (cd(s, g).text or ''))
        if on:
            on.att = None
            log(s, f'{name(s, on)} est détaché de {N}{src}.')
            return
        g = f.p and idx(sorted_([x for x in s.players[f.p].zones.base if cd(s, x).type == 'Gear' and not x.att and '[Equip]' in (cd(s, x).text or '')],
                                lambda x, y: (cd(s, y).might or 0) - (cd(s, x).might or 0)), 0)
        if g:
            g.att = c.iid
            log(s, f'{name(s, g)} est attaché à {N}{src}.')
        return
    elif op == 'armory':
        c.armory = s.turn
        log(s, f'La prochaine fois que {N} mourra ce tour, il pourra être rappelé épuisé pour 1 puissance Fury{src}.')
        return
    elif op == 'stun' and e.dread and c.st:
        return applyTarget(s, O(e, op='hand', dread=False), iid, p)
    elif op == 'stun':
        c.st = True
        log(s, f'{N} est étourdi{src}.')
        if f.p and f.p != p:
            legendTrigger(s, p, 'stunEnemy')
            unitsEv(s, p, 'stunEnemy', O(ctxIid=c.iid))
    elif op == 'might' and e.perTags:
        n = len([t for t in e.perTags if any(inc(cd(s, u).tags or [], t) for u in unitsOf(s, p))])
        c.tb = (c.tb or 0) + n
        log(s, f'{N} gagne +{S(n)} force ce tour{src}.')
    elif op == 'might' and f.zone == 'bf' and f.p and f.p != p and isnum(e.n) and e.n < 0 and any(cd(s, u).name == 'Ahri, Confident' for u in s.bfs[f.bf].units[p]) and not e.ahri:
        for u in [u for u in s.bfs[f.bf].units[p] if cd(s, u).name == 'Ahri, Confident']:
            u.tb = (u.tb or 0) + 1
            log(s, 'Ahri, Confident gagne +1 force ce tour.')
        return applyTarget(s, O(e, ahri=True), iid, p)
    elif op == 'might':
        n = e.n * (len(s.bfs[f.bf].units[other(f.p)]) if f.zone == 'bf' else 0) if e.perEnemy else \
            e.n + e.alone if (e.alone and f.zone == 'bf' and len(s.bfs[f.bf].units[f.p]) == 1) else e.n
        if e.min is not None:
            n = max(n, min(0, e.min - hp(s, c)))
        c.tb = (c.tb or 0) + n
        if e.tank:
            c.tt = True
        if e.winXp:
            c.winXp = O(p=p, turn=s.turn, n=e.winXp)
        e = O(e, n=n)
        log(s, f"{N} gagne {'+' if e.n > 0 else ''}{S(e.n)} force ce tour{src}.")
    elif op == 'ready' and c.ex and f.p and cantReady(s, c, f.p):
        log(s, f'{N} ne peut pas être redressé{src}.')
    elif op == 'ready':
        if c.ex and f.p == p:
            haven(s, p, c)
        c.ex = False
        if e.assault:
            c.ta = (c.ta or 0) + e.assault
        if e.noMove:
            c.noMove = s.turn
        log(s, f"{N} est redressé{' (il ne peut pas se déplacer ce tour)' if e.noMove else ''}{src}.")
        if e.detachAsk and c.att:
            fxq(s).insert(0, O(who='self', kind='may', text=f'Détacher {N} ?', fx=[O(who='self', kind='detachIid', iid=c.iid)], ai=False, by=e.by, card=e.card, src=e.src))
    elif op == 'assault':
        n = hp(s, c) if e.n == 'might' else ((kwOf(s, c).shield or 0) + (c.ts or 0)) if e.n == 'shield' else e.n
        c.ta = (c.ta or 0) + n
        if e.gank:
            c.tg = True
        log(s, f"{N} gagne [Assault {S(n)}]{' et [Ganking]' if e.gank else ''} ce tour{src}.")
    elif op == 'shield':
        c.ts = (c.ts or 0) + e.n
        if e.tank:
            c.tt = True
        log(s, f"{N} gagne [Shield {S(e.n)}]{' et [Tank]' if e.tank else ''} ce tour{src}.")
    elif op == 'double':
        n = hp(s, c)
        c.tb = (c.tb or 0) + n
        if e.dominus:
            c.dom = s.turn
        if e.tmp:
            c.tmpT = True
        log(s, f"La force de {N} est doublée ce tour (+{S(n)}){' et il gagne « 2 puissance : redressez-moi »' if e.dominus else ''}{src}.")
    elif op == 'mark':
        s.fxMark = c.iid
        return
    elif op == 'exMark':  # a cost: exhaust a friendly unit
        c.ex = True
        s.fxMark = c.iid
        log(s, f'{N} est épuisé{src}.')
        return
    elif op == 'buffOr2':
        if (c.buff or 0) > 0:
            c.tb = (c.tb or 0) + 2
            log(s, f'{N} gagne +2 force ce tour{src}.')
        else:
            buff(s, c)
    elif op == 'katoGive':  # Kato the Arm: my keywords and my Might
        me = e.src and find(s, e.src)
        if not me or me.c is c:
            return
        k = kwOf(s, me.c)
        m = hp(s, me.c)
        c.tb = (c.tb or 0) + m
        c.ta = (c.ta or 0) + k.assault + (me.c.ta or 0)
        c.ts = (c.ts or 0) + k.shield + (me.c.ts or 0)
        if k.tank or me.c.tt:
            c.tt = True
        if k.ganking:
            c.tg = True
        if k.deflect:
            c.tdf = s.turn
            c.tdn = k.deflect
        log(s, f'{N} gagne les mots-clés de {name(s, me.c)} et +{S(m)} force ce tour{src}.')
    elif op == 'prevent':
        c.prevent = s.turn
        c.preventN = e.amount or 0
        log(s, f'Les {S(e.amount)} prochains dégâts à {N} ce tour seront prévenus{src}.' if e.amount else f'Les prochains dégâts à {N} ce tour seront prévenus{src}.')
        return
    elif op == 'dblDmg':
        c.dbl = s.turn
        log(s, f'Les dégâts infligés à {N} sont doublés ce tour{src}.')
        return
    elif op == 'conscript':
        splice(f.arr, f.i, 1)
        c.ex = True
        s.players[p].zones.base.append(c)
        log(s, f'{seatName(s, p)} prend le contrôle de {N}, épuisé, dans sa base{src}.')
        syncCtrl(s)
        return
    elif op == 'deathgrip':  # the marked friendly unit dies, this one gets its Might this turn
        o = s.fxMark and find(s, s.fxMark)
        s.fxMark = None
        if not o or o.c is c:
            return
        n = hp(s, o.c)
        log(s, f'{seatName(s, p)} tue {name(s, o.c)}{src}.')
        kill(s, o)
        syncCtrl(s)
        c.tb = (c.tb or 0) + n
        log(s, f'{N} gagne +{S(n)} force ce tour{src}.')
        return
    elif op == 'copyMight':
        o = s.fxMark and find(s, s.fxMark)
        s.fxMark = None
        if not o or o.c is c:
            return
        n = max(0, hp(s, c) - hp(s, o.c))
        o.c.tb = (o.c.tb or 0) + n
        log(s, f'La force de {name(s, o.c)} monte à {S(hp(s, o.c))} ce tour{src}.')
        return
    elif op == 'demonShade':
        opn = [i for i in range(len(s.bfs)) if not len(s.bfs[i].units.p1) and not len(s.bfs[i].units.p2)]
        if len(opn):
            placeUnit(s, c.iid, opn[0], O(op='moveTo', card=e.card))
            return
        c.tg = True
        log(s, f'{N} gagne [Ganking] ce tour{src}.')
        return
    elif op == 'doom':
        c.doom = s.turn
        log(s, f"{N} sera détruit la prochaine fois qu'il subira des dégâts ce tour{src}.")
        return
    elif op == 'strike':
        o = s.fxMark and find(s, s.fxMark)
        s.fxMark = None
        if not o:
            return
        if e.readyMark:
            o.c.ex = False
        if e.detach:
            g0 = ffind(gearOn(s, o.c), lambda x: '[Equip]' in (cd(s, x).text or ''))
            if g0:
                g0.att = None
                log(s, f'{name(s, g0)} est détaché.')
        n = hp(s, o.c) + bonusDmg(s, p, c)
        hurt(s, c, n)
        log(s, f'{name(s, o.c)} inflige {S(n)} à {N}{src}.')
    elif op == 'hand' and e.banishMax is not None and hp(s, c) <= e.banishMax:
        splice(f.arr, f.i, 1)
        detach(s, c)
        _reset(c, emp=False)
        if not isToken(s, c):
            s.players[c.owner].zones.banish.insert(0, c)
        log(s, f'{N} est banni{src}.')
        syncCtrl(s)
        return
    elif op == 'lockup':
        splice(f.arr, f.i, 1)
        detach(s, c)
        _reset(c)
        if not isToken(s, c):
            s.players[c.owner].zones.banish.insert(0, c)
        g = e.src and find(s, e.src)
        if g:
            g.c.lock = c.iid
        log(s, f'{N} est banni{src}.')
        syncCtrl(s)
        return
    elif op == 'attachMark':
        g = s.fxMark and find(s, s.fxMark)
        s.fxMark = None
        if g and cd(s, g.c).type == 'Gear':
            g.c.att = c.iid
            log(s, f'{name(s, g.c)} est attaché à {N}{src}.')
        return
    elif op == 'animate':
        for q in SEATS:
            for b in s.bfs:
                for x in list(b.units[q]):
                    if x.anim and x is not c:
                        remove(b.units[q], x)
                        s.players[q].zones.base.append(x)
        for q in SEATS:
            for x in s.players[q].zones.base:
                if x is not c:
                    x.pop('anim', None)
        c.anim = True
        c.att = None
        log(s, f'{N} devient une unité de force {S(cd(s, c).might)}{src}.')
        syncCtrl(s)
        return
    elif op == 'duelSelf':
        o = e.src and find(s, e.src)
        if _onb(o):
            duel(s, o, f)
        return
    elif op == 'stunOrKill':
        if c.st:
            kill(s, f)
            syncCtrl(s)
            return
        c.st = True
        log(s, f'{N} est étourdi{src}.')
    elif op == 'duel':
        o = s.fxMark and find(s, s.fxMark)
        s.fxMark = None
        if o:
            if e.markMight:
                o.c.tb = (o.c.tb or 0) + e.markMight
            if e.markMightPaid and e.paidExtra:
                o.c.tb = (o.c.tb or 0) + e.markMightPaid
                log(s, f'{name(s, o.c)} gagne +{S(e.markMightPaid)} force ce tour ({S(e.card)}, coût additionnel payé).')
            if e.preMight:
                c.tb = (c.tb or 0) + e.preMight
            duel(s, o, f)
        return
    elif op == 'swap':
        o = s.fxMark and find(s, s.fxMark)
        s.fxMark = None
        if not o or o.c is c:
            return
        a = hp(s, o.c)
        b = hp(s, c)
        o.c.tb = (o.c.tb or 0) + b - a
        c.tb = (c.tb or 0) + a - b
        log(s, f'{name(s, o.c)} et {N} échangent leur force ce tour ({S(b)} et {S(a)}){src}.')
        return
    elif op == 'banish':
        splice(f.arr, f.i, 1)
        detach(s, c)
        _reset(c, emp=False)
        if not isToken(s, c):
            s.players[c.owner].zones.banish.insert(0, c)
        log(s, f'{N} est banni{src}.')
        syncCtrl(s)
        return
    elif op == 'lacerate':
        if c.emp:
            c.emp = False
            log(s, f"{N} n'est plus Empowered{src}.")
        if hp(s, c) <= 3:
            kill(s, f)
            syncCtrl(s)
        return
    elif op == 'dame':
        me = e.src and find(s, e.src)
        if not me:
            return
        up = max(0, hp(s, c) - hp(s, me.c)) + 1
        me.c.tb = (me.c.tb or 0) + up
        log(s, f'{name(s, me.c)} monte à la force de {N}, +1 ({S(hp(s, me.c))}) ce tour{src}.')
        return
    elif op == 'swapWithMark':
        o = s.fxMark and find(s, s.fxMark)
        s.fxMark = None
        if not o or o.c is c or o.zone not in ('base', 'bf') or f.zone not in ('base', 'bf'):
            return
        if not any(u.tmpT or R.kw(cd(s, u).text).temporary for u in [o.c, c]):
            return log(s, f"Aucune des deux unités n'a [Temporary] : elles restent en place{src}.")
        la = o.bf if o.zone == 'bf' else 'base'
        lb = f.bf if f.zone == 'bf' else 'base'
        placeUnit(s, o.c.iid, lb, O(op='moveTo', card=e.card))
        placeUnit(s, c.iid, la, O(op='moveTo', card=e.card))
        return
    elif op == 'swapPlaces':
        me = e.src and find(s, e.src)
        if not me or me.zone not in ('base', 'bf') or f.zone not in ('base', 'bf'):
            return
        la = me.bf if me.zone == 'bf' else 'base'
        lb = f.bf if f.zone == 'bf' else 'base'
        if la == lb and type(la) is type(lb):
            return
        placeUnit(s, me.c.iid, lb, O(op='moveTo', card=e.card))
        placeUnit(s, c.iid, la, O(op='moveTo', card=e.card))
        return
    elif op == 'steal':
        splice(f.arr, f.i, 1)
        c.att = None
        s.players[p].zones.base.append(c)
        if '[Equip]' in (cd(s, c).text or '') and e.src and find(s, e.src):
            c.att = e.src
        log(s, f'{seatName(s, p)} prend le contrôle de {N}{src}.')
        return
    elif op == 'retreat':
        c.retreat = s.turn
        c.retreatBy = e.card
        log(s, f'{N} sera soigné et rappelé au lieu de mourir ce tour{src}.')
    elif op == 'alpha':
        n = hp(s, c)
        xp = 0
        en = sorted_([x for b in s.bfs for x in b.units[other(f.p)] if cd(s, x).type == 'Unit'], lambda x, y: (lethal(s, x) - (x.dmg or 0)) - (lethal(s, y) - (y.dmg or 0)))
        if s.noSpellDmg is not None and s.noSpellDmg == s.turn:
            return log(s, f'Dégâts prévenus{src}.')
        for x in en:
            need = lethal(s, x) - (x.dmg or 0)
            if need > n:
                break
            n -= need
            x.dmg = (x.dmg or 0) + need
            k = find(s, x.iid)
            if k:
                kill(s, k)
                xp += 1
        if xp:
            s.players[p].xp = (s.players[p].xp or 0) + xp
        log(s, f"{N} détruit {xp} unité{'s' if xp > 1 else ''} (+{xp} XP){src}.")
        syncCtrl(s)
        return
    elif op == 'storm':
        opts = [i for i in range(len(s.bfs)) if len(s.bfs[i].units[other(p)])]
        if not len(opts):
            return
        if len(opts) == 1:
            return stormAt(s, O(e, unit=c.iid), opts[0], p)
        s.pending = O(kind='bf', to=p, n=1, by=e.by, card=e.card, fx=O(e, unit=c.iid), opts=opts)
        log(s, f'{seatName(s, p)} choisit le champ de bataille ({S(e.card)}).')
        return
    elif op == 'takeover':
        if f.zone != 'bf':
            return
        splice(f.arr, f.i, 1)
        c.borrow = f.p
        c.ex = False
        s.bfs[f.bf].units[p].append(c)
        log(s, f'{seatName(s, p)} prend le contrôle de {N} jusqu’à la fin du tour{src}.')
        syncCtrl(s)
        arrive(s, f.bf, p)
        return
    elif op == 'mirror':
        cp = mk(s, c.cid, p)
        cp.update(reflect=True, tmpT=True, ex=False)
        s.players[p].zones.base.append(cp)
        log(s, f'{seatName(s, p)} crée une copie de {N} dans sa base{src}.')
        return
    elif op == 'empTurn':
        c.emp = not c.emp
        c.empBack = not c.emp
        log(s, f"{N} {'devient' if c.emp else 'n’est plus'} Empowered ce tour{src}.")
    elif op == 'kwTurn' and e.kwk == 'deflect':
        c.tdf = s.turn
        c.pop('tdn', None)
        log(s, f'{N} gagne [Deflect 2] ce tour{src}.')
    elif op == 'kwTurn':
        c.tg = True
        log(s, f'{N} gagne [Ganking] ce tour{src}.')
    elif op == 'setMight':
        n = e.n - hp(s, c)
        c.tb = (c.tb or 0) + n
        log(s, f'La force de {N} devient {S(e.n)} ce tour{src}.')
    elif op == 'tempo':
        c.tmpT = True
        log(s, f'{N} gagne [Temporary]{src}.')
    elif op == 'dmgSplash':
        hurt(s, c, e.n + bonusDmg(s, p, c))
        log(s, f'{N} subit {S(e.n)} dégâts{src}.')
        others = [x for x in s.bfs[f.bf].units[f.p] if x is not c and cd(s, x).type == 'Unit'] if f.zone == 'bf' else []
        for x in others:
            hurt(s, x, e.splash + bonusDmg(s, p, x))
        for x in [c] + others:
            if x.dmg >= lethal(s, x):
                k = find(s, x.iid)
                if k:
                    kill(s, k)
        syncCtrl(s)
        return
    elif op == 'deck':
        if e.store:
            s.fxStore = hp(s, c)
        splice(f.arr, f.i, 1)
        detach(s, c)
        _reset(c, emp=False)
        if not isToken(s, c):
            s.players[c.owner].zones.main.append(c)
        log(s, f'{N} est placé sous le deck de son propriétaire{src}.')
        syncCtrl(s)
        if e.ownerTop and not isToken(s, c):
            d = cd(s, c)
            s.fxQueue = [O(who='self' if c.owner == e.by else 'opp', kind='may', text=f'Mettre {N} sur le dessus de votre deck ? (sinon il reste dessous)', fx=[O(who='self', kind='deckTop')],
                           ctxIid=c.iid, ai=(d.energy or 0) + (d.power or 0) >= 3, by=e.by, card=e.card, src=e.src)] + (s.fxQueue or [])
        return
    elif op in ('blink', 'moveTo'):
        if e.to == 'here' and (e.bfAt is None or not idx(s.bfs, e.bfAt)):
            return
        if e.markMoved:
            s.fxMark = c.iid
        if e.pursuit:
            c.pursuit = s.turn
        if e.buffFirst:
            buff(s, c)
        mk_ = e.to == 'atMark' and s.fxMark and find(s, s.fxMark)
        if e.to == 'atMark' and not (mk_ and mk_.zone in ('bf', 'base')):
            return
        occ = occBfs(s, p, f, e.weaker) if e.occ else None
        mine = ([e.preBf] if inc(occ, e.preBf) else occ) if occ is not None else [i for i in range(len(s.bfs)) if any(cd(s, u).type == 'Unit' for u in s.bfs[i].units[p])] if e.toMine else \
            [i for i in range(len(s.bfs)) if s.bfs[i].ctrl == p and not (f.zone == 'bf' and f.bf == i)] if e.toCtrl else None
        if e.plusMight:
            c.tb = (c.tb or 0) + e.plusMight
            log(s, f'{N} gagne +{S(e.plusMight)} force ce tour{src}.')
        if mine is not None and not len(mine):
            return
        if mk_:
            loc = mk_.bf if mk_.zone == 'bf' else 'base'
        elif mine is not None and len(mine) == 1:
            loc = mine[0]
        elif e.to == 'toggle' and f.zone == 'bf':
            loc = 'base'
        elif e.to == 'here':
            loc = e.bfAt
        elif e.to == 'base':
            loc = 'base'
        elif e.to == 'same':
            loc = f.bf if f.zone == 'bf' else 'base'
        elif e.preBf is not None and idx(s.bfs, e.preBf):
            loc = e.preBf
        elif len(s.bfs) == 1:
            loc = 0
        else:
            loc = None
        if loc is not None:
            placeUnit(s, c.iid, loc, e)
            if e.readyIfEmp and (legendOf(s, p) or _EMPTY).get('emp'):
                c.ex = False
                log(s, f'{N} est redressé{src}.')
            return
        s.pending = O(kind='bf', to=p, n=1, by=e.by, card=e.card, fx=O(e, unit=c.iid), opts=mine if mine is not None else list(range(len(s.bfs))))
        log(s, f'{seatName(s, p)} choisit le champ de bataille de {N} ({S(e.card)}).')
        return
    elif op == 'attach':
        c.att = None
        g = e.src and find(s, e.src)
        if g:
            g.c.att = c.iid
            attached(s, p, g.c, c)
            log(s, f'{name(s, g.c)} est attaché à {N}{src}.')
        return
    elif op == 'copyMark':  # Shady Spectacles: the equipped unit becomes a copy of this one
        g = e.src and find(s, e.src)
        u = g and g.c.att and find(s, g.c.att)
        if u:
            nm = name(s, u.c)
            g.c.spec = True
            u.c.cpy = c.cpy if (c.cpy and cd(s, c) is not s.cd.get(c.cid)) else c.cid
            log(s, f'{nm} devient une copie de {N}{src}.')
        return
    elif op == 'recall' and e.anyLoc:
        if f.zone not in ('base', 'bf'):
            return
        opts = (['base'] if f.zone == 'bf' else []) + [i for i in range(len(s.bfs)) if not (f.zone == 'bf' and f.bf == i) and bfName(s, i) != 'Rockfall Path']
        if len(opts) == 1:
            return placeUnit(s, c.iid, opts[0], e)
        if not len(opts):
            return
        s.pending = O(kind='bf', to=p, n=1, by=e.by, card=e.card, fx=O(e, unit=c.iid), opts=opts)
        log(s, f'{seatName(s, p)} choisit où déplacer {N} ({S(e.card)}).')
        return
    elif op in ('hand', 'recall'):
        if e.storeMight:
            s.fxStore = hp(s, c)
        splice(f.arr, f.i, 1)
        if op == 'hand' and f.zone == 'bf' and bfName(s, f.bf) == "Ripper's Bay" and not isToken(s, c):
            bfTrigger(s, f.bf, 'bounce', c.owner)
        if op == 'recall':  # to base: its gear stays attached (Flash, Isolate); it never goes to the hand as well
            s.players[f.p].zones.base.append(c)
            log(s, f'{N} est rappelé dans sa base{src}.')
            if f.zone == 'bf':
                leftBf(s, c, f.bf)  # a move: Back-Alley Bar
            if e.isolate and f.zone == 'bf' and len([u for u in s.bfs[f.bf].units[f.p] if cd(s, u).type == 'Unit']) == 1:
                k = draw(s, p, 1)
                log(s, f'Une unité ennemie est seule là-bas : {seatName(s, p)} pioche {S(k)}{src}.')
        else:
            detach(s, c)
            if not isToken(s, c):
                _reset(c, emp=False)
                s.players[c.owner].zones.hand.append(c)
            log(s, f'{N} retourne dans la main de son propriétaire{src}.')
        syncCtrl(s)
        return
    if cd(s, c).name == 'Renekton, Brute' and not c.emp and hp(s, c) >= 10 and f.p:
        empower(s, f.p, c, 'force 10 ou plus')
    if cd(s, c).type == 'Unit' and (c.dmg or 0) >= lethal(s, c):
        kill(s, f)
        syncCtrl(s)
    _ifKill(s, e, iid)


def duel(s, f, g):
    m1 = hp(s, f.c)
    m2 = hp(s, g.c)
    hurt(s, f.c, m2)
    hurt(s, g.c, m1)
    log(s, f'⚔ {name(s, f.c)} ({S(m1)}) et {name(s, g.c)} ({S(m2)}) s’infligent des dégâts égaux à leur force.')
    for c in [f.c, g.c]:
        if c.dmg >= lethal(s, c):
            k = find(s, c.iid)
            if k:
                kill(s, k)
    syncCtrl(s)


def placeUnit(s, iid, loc, e):
    f = find(s, iid)
    if not f:
        return
    c = f.c
    o = c.owner
    N = name(s, c)
    splice(f.arr, f.i, 1)
    if e.op == 'blink':
        detach(s, c)
        c.update(dmg=0, buff=0, tb=0, ta=0, ts=0, tt=False, st=False, emp=False)
        c.ex = not R.entersReady(cd(s, c))

        def gone(i):
            return 'gone:' + S(iid) if i == iid else i
        for x in s.chain or []:
            if x.cb:
                x.cb.targets = [gone(i) for i in (x.cb.targets or [])]
        for k in list((s.fxPre or _EMPTY).keys()):
            s.fxPre[k] = [gone(i) for i in s.fxPre[k]]
        if loc != 'base' and bfName(s, loc) == 'Rockfall Path':
            if not isToken(s, c):
                s.players[o].zones.banish.insert(0, c)
            log(s, f'{N} est banni et ne peut pas être rejoué sur Rockfall Path ({S(e.card)}).')
            syncCtrl(s)
            return
    elif e.ready and not cantReady(s, c, o):
        c.ex = False
    if f.zone == 'bf' and e.op != 'blink':
        leftBf(s, c, f.bf)
    c.movedT = s.turn
    if loc == 'base':
        s.players[o].zones.base.append(c)
    else:
        s.bfs[loc].units[o].append(c)
    where = 'sa base' if loc == 'base' else name(s, s.bfs[loc].card) if s.bfs[loc].card else 'un champ de bataille'
    log(s, f'{N} est banni puis rejoué sur {where} ({S(e.card)}).' if e.op == 'blink' else f"{N} se déplace vers {where}{' et se redresse' if e.ready else ''} ({S(e.card)}).")
    syncCtrl(s)
    if e.dash and loc != 'base':
        mine = [u for u in s.bfs[loc].units[other(o)] if cd(s, u).type == 'Unit']
        if len(mine) == 2:
            for u in mine:
                u.tb = (u.tb or 0) + 1
            log(s, f'Vos deux unités là-bas gagnent +1 force ce tour ({S(e.card)}).')
    if e.by and e.by != o and e.op == 'moveTo':
        for g in [g for g in s.players[e.by].zones.base if not g.ex and cd(s, g).name == 'Blast Cone']:
            fxq(s).append(O(who='self', kind='may', text=f'Épuiser Blast Cone pour étourdir {N} ?', fx=[O(who='self', kind='stunCtx')], by=e.by, card='Blast Cone', src=g.iid, ctxIid=iid))
    if loc != 'base':
        arrive(s, loc, o)


def stareN(s, i, p):
    m = s.fxMark and find(s, s.fxMark)
    return len([u for u in s.bfs[i].units[other(p)] if cd(s, u).type == 'Unit' and hp(s, u) < hp(s, m.c)]) if m else 0


def bfEffect(s, e, b, p):
    k = e.kind
    if k == 'aoe':
        return aoe(s, e, b, p)
    if k == 'rallyWar':
        return makeTokens(s, p, O(name='Recruit', n=3), b, e.card)
    if k == 'stareDown':
        m = s.fxMark and find(s, s.fxMark)
        lim = hp(s, m.c) if m else 0
        for u in [u for u in s.bfs[b].units[other(p)] if cd(s, u).type == 'Unit' and hp(s, u) < lim]:
            placeUnit(s, u.iid, 'base', O(op='moveTo', card=e.card))
        return
    if k == 'boneSkewer':
        x = O(who='self', kind='pick', filter=O(types=['Unit']), then='oppPlayStun', reveal=True, bfAt=b, by=e.by, card=e.card, src=e.src)
        x['from'] = 'oppHand'
        fxq(s).insert(0, x)
        return runFx(s)
    if k == 'bomb':
        return makeTokens(s, p, O(e, name='Bomb'), b, e.card)
    if k == 'target' and e.op == 'storm':
        return stormAt(s, e, b, p)
    if k == 'target':
        return placeUnit(s, e.unit, b, e)
    if k == 'foxfire':
        left = 4
        dead = []
        for c in sorted_([x for x in s.bfs[b].units[other(p)] if cd(s, x).type == 'Unit'], hp_asc(s)):
            if hp(s, c) <= left:
                left -= hp(s, c)
                dead.append(c)
        for c in dead:
            f = find(s, c.iid)
            if f:
                kill(s, f)
        log(s, f"{S(e.card)} détruit {len(dead)} unité{'s' if len(dead) > 1 else ''}.")
        syncCtrl(s)
        return
    if k == 'bulletTime':
        en = [x for x in s.bfs[b].units[other(p)] if cd(s, x).type == 'Unit']
        if not len(en):
            return
        pl = s.players[p]
        can = len(runesOf(s, p)) + len((pl.pool or _EMPTY).get('p') or [])
        x = min(can, jmax(*[lethal(s, c) - (c.dmg or 0) for c in en]))
        if x <= 0 or (not charge(s, p, O(e=0, p=[None] * x))):
            return
        if s.noSpellDmg is not None and s.noSpellDmg == s.turn:
            return log(s, f'Dégâts prévenus ({S(e.card)}).')
        for c in en:
            hurt(s, c, x + bonusDmg(s, p, c))
        log(s, f'{seatName(s, p)} paie {S(x)} puissance : {S(x)} dégâts à chaque ennemi ({S(e.card)}).')
        for c in en:
            if c.dmg >= lethal(s, c):
                f = find(s, c.iid)
                if f:
                    kill(s, f)
        syncCtrl(s)
        return
    if k == 'bfRecall':
        us = s.bfs[b].units[p][:]
        del s.bfs[b].units[p][:]
        s.players[p].zones.base.extend(us)
        log(s, f"{len(us)} unité{'s' if len(us) > 1 else ''} de {seatName(s, p)} retourne{'nt' if len(us) > 1 else ''} à la base ({S(e.card)}).")
        syncCtrl(s)
        return
    if k == 'bfBuff' and e.pull:
        s.fxQueue = [O(e, kind='target', op='moveTo', side='enemy', where='any', to='here', bfAt=b, notHere=True, opt=True), O(e, pull=False, preBf=b)] + (s.fxQueue or [])
        return
    if k == 'bfBuff':
        bf = s.bfs[b]
        for c in bf.units[p]:
            if e.friendly:
                c.tb = (c.tb or 0) + e.friendly
            if e.shield:
                c.ts = (c.ts or 0) + e.shield
        for c in bf.units[other(p)]:
            if e.enemy:
                c.tb = (c.tb or 0) + (max(e.enemy, min(0, 1 - hp(s, c))) if e.floor1 else e.enemy)
        parts = [x for x in [e.friendly and f'alliés +{S(e.friendly)} force', e.shield and f'alliés [Shield {S(e.shield)}]', e.enemy and f'ennemis {S(e.enemy)} force'] if x]
        log(s, f"{S(e.card)} : {', '.join(parts)} sur {name(s, bf.card) if bf.card else 'le champ de bataille'} ce tour.")


def stormAt(s, e, b, p):
    f = find(s, e.unit)
    if not f:
        return
    n = hp(s, f.c)
    en = [x for x in s.bfs[b].units[other(p)] if cd(s, x).type == 'Unit']
    if s.noSpellDmg != s.turn:
        for c in en:
            hurt(s, c, n + bonusDmg(s, p, c))
        log(s, f'{name(s, f.c)} inflige {S(n)} à chaque ennemi ({S(e.card)}).')
        for c in en:
            if c.dmg >= lethal(s, c):
                k = find(s, c.iid)
                if k:
                    kill(s, k)
    placeUnit(s, e.unit, b, O(op='moveTo', card=e.card))


def aoe(s, e, b, p):
    bf = s.bfs[b]
    for c in list(bf.units[other(p)]):
        hurt(s, c, e.n + bonusDmg(s, p, c))
    log(s, f"{S(e.card)} inflige {S(e.n)} à toutes les unités ennemies sur {name(s, bf.card) if bf.card else 'le champ de bataille'}.")
    for c in list(bf.units[other(p)]):
        if c.dmg >= lethal(s, c):
            kill(s, find(s, c.iid))
    syncCtrl(s)


def stunnedEnemy(s, p):
    return any(u.st for u in unitsOf(s, other(p)))


_TAGS_RX = jre(r'Reduce my cost by :rb_energy_(\d+): for each of the following tags among your units — ([^.]+)\.')
_TAG_SPLIT = jre(r',\s*(?:and\s+)?|\s+and\s+')
_PAREN = jre(r'\([^)]*\)')
_SENT = jre(r'(?<=\.)\s*')
_NEAR = jre(r"^\s*(?:\[[^\]]*\]\s*)*If an opponent's score is within (\d+) points? of the Victory Score, (?:this|I) costs? ((?::rb_(?:energy_\d+|rune_\w+):)+) less", 'i')
_LESS = jre(r'^\s*(?:\[[^\]]*\]\s*)*(?:—\s*)?(?:I|This) costs? ((?::rb_(?:energy_\d+|rune_\w+):)+) less\b(.*)$', 'i')
_LV = jre(r'\[Level (\d+)\]', 'i')
_LEGION = jre(r'\[Legion\]', 'i')
_REST1 = jre(r',?\s*to a minimum of :rb_energy_\d+:|\s*instead', 'gi')
_REST2 = jre(r'[.\s]+$')
_CTRL = jre(r"^if you control an? ([A-Z][\w']+)$", 'i')
_MIN = jre(r'to a minimum of :rb_energy_(\d+):', 'i')


def _rx(src, t, flags='i'):
    return jre(src, flags).search(t)


def js_trim(t):
    return re.sub(r'^[\s﻿\xa0]+|[\s﻿\xa0]+$', '', t)


def discount(s, p, d, legion=None, notHand=None):
    pl = s.players[p]
    z = pl.zones
    best = None
    tm = _TAGS_RX.search(d.text or '')
    if tm:
        have = set(t for c in unitsOf(s, p) for t in (cd(s, c).tags or []))
        n = len([t for t in js_split(_TAG_SPLIT, tm.group(2)) if js_trim(t) in have])
        if n:
            best = O(e=int(tm.group(1)) * n, p=[], min=0)
    for sent in js_split(_SENT, _PAREN.sub('', d.text or '')):
        near = _NEAR.search(sent)
        if near:
            if s.players[other(p)].score >= s.winScore - int(near.group(1)):
                c = R.parseCost(near.group(2))
                v = O(e=c.e, p=c.p, min=0)
                if not best or v.e >= best.e:
                    best = v
            continue
        m = _LESS.search(sent)
        if not m:
            continue
        lv = _LV.search(sent)
        if lv and (pl.xp or 0) < int(lv.group(1)):
            continue
        if _LEGION.search(sent) and not legion:
            continue
        rest = _REST2.sub('', _REST1.sub('', m.group(2)), count=1)
        k = 1
        t = None
        if _rx(r"for each card you've played this turn", rest):
            k = (s.played and s.played.get(p)) or 0
        elif _rx(r'for each card in your trash', rest):
            k = len(z.trash)
        elif _rx(r'for each gear you control', rest):
            k = len([c for c in z.base if cd(s, c).type == 'Gear'])
        elif _rx(r'for each exhausted unit you control', rest):
            k = len([c for c in unitsOf(s, p) if c.ex])
        elif _rx(r'for each of your .*Mighty', rest):
            k = len([c for c in unitsOf(s, p) if hp(s, c) >= 5])
        elif _rx(r"for each battlefield you've conquered this turn", rest):
            k = len(scoredOf(s, p))
        else:
            t = _CTRL.search(js_trim(rest))
            if t:
                k = 1 if any((s.cd.get(c.cid) and inc(s.cd[c.cid].tags or [], t.group(1))) or name(s, c) == t.group(1) for c in unitsOf(s, p)) else 0
            elif js_trim(rest):
                continue
        c = R.parseCost(m.group(1))
        mn = _MIN.search(m.group(2))
        v = O(e=c.e * k, p=[x for _ in range(k) for x in c.p], min=int(mn.group(1)) if mn else 0)
        if not best or v.e >= best.e:
            best = v

    def more(v):
        nonlocal best
        best = O(e=best.e + v.e, p=best.p + (v.p or []), min=max(best.min, v.min or 0)) if best else O(e=v.e, p=v.p or [], min=v.min or 0)
    if notHand and 'I cost :rb_energy_2: less to play from anywhere other than your hand' in (d.text or ''):
        more(O(e=2))
    if d.name == 'Needlessly Large Yordle':
        h = (s.holdPts or _EMPTY).get(p)
        n = h.n if (h and h.turn == s.turn) else 0
        if n:
            more(O(e=2 * n, p=[['Calm'] for _ in range(n)]))
    if d.name == 'Monch' and stunnedEnemy(s, p):
        more(O(e=2))
    if d.name == 'Shadowblade Lurker':
        k = len([x for x in z.trash if cd(s, x).name == d.name])
        if k:
            more(O(e=2 * k))
    if d.name == 'Keeper of Law' and any(b.ctrl == p and len(b.units.p1) + len(b.units.p2) == 2 for b in s.bfs):
        more(O(e=2, p=[['Order']]))
    if d.name == 'Shock Blast' and any(x.emp for x in mineOnBoard(s, p)):
        more(O(e=2))
    if d.name == 'Sky Splitter':
        more(O(e=max([0] + [hp(s, u) for u in unitsOf(s, p)])))
    if d.name == 'Spoils of War' and (s.diedT or _EMPTY).get(other(p)) == s.turn:
        more(O(e=2))
    if inc(d.tags or [], 'Dragon'):
        k = len([u for u in unitsOf(s, p) if cd(s, u).name == 'Herald of Scales'])
        if k:
            more(O(e=2 * k, min=1))
    return best if (best and (best.e or len(best.p))) else None


def huntAt(s, p, d, k, a, toBf):
    i = toBf if d.type == 'Unit' else ((a.to.bf if (a.to and isinstance(a.to, dict) and a.to.bf is not None) else a.bf) if (d.type == 'Gear' and k.deploy) else None)
    if i is None or not idx(s.bfs, i) or p != s.active or bfName(s, i) != "Hunters' Circle":
        return None
    return None if (s.bfs[i].hunt or _EMPTY).get(p) == s.turn else i


def poolPay(s, p, cost):
    """Manual mode: the pool (a Gold, ...) pays what it can of the cost, the player pays the rest by hand.
    Returns (energy, power) taken from the pool."""
    pool = s.players[p].pool
    if not pool or not cost:
        return 0, 0
    ue = min(pool.e or 0, cost.e or 0)
    pool.e -= ue
    used = []
    for st in sorted(cost.p or [], key=lambda x: len(x) if x else 9):
        i = next((k for k, d in enumerate(pool.p) if k not in used and (not st or d == 'any' or d in st)), -1)
        if i >= 0:
            used.append(i)
    pool.p = [x for k, x in enumerate(pool.p) if k not in used]
    if ue or used:
        log(s, f"{seatName(s, p)} paie avec sa réserve : {' + '.join(x for x in [f'{ue} énergie' if ue else '', f'{len(used)} puissance' if used else ''] if x)}.")
    return ue, len(used)


def charge(s, p, cost):
    """Auto: pay the whole cost (False when impossible). Manual: the pool pays what it can, the rest is paid by hand."""
    if auto(s, p):
        return pay(s, p, cost)
    poolPay(s, p, cost)
    return True


def pay(s, p, cost):
    pl = s.players[p]
    pool = pl.pool
    if not pool:
        pool = pl.pool = new_pool()
    plan = R.planCost(runesOf(s, p), pool, cost)
    if not plan:
        return False
    rz = pl.zones
    for r in rz.runes:
        if r.iid in plan.ex:
            r.ex = True
    for i_ in plan.rc:
        i = find_index(rz.runes, lambda r: r.iid == i_)
        r = splice(rz.runes, i, 1)[0]
        r.ex = False
        rz.runeDeck.append(r)
    pool.e -= plan.usedE
    pool.p = [x for i, x in enumerate(pool.p) if i not in plan.usedP]
    if len(plan.rc):
        legendTrigger(s, p, 'recycleRune')
    k = len(plan.rc) + len(plan.usedP)
    x = ens(s, 'spentP').get(p)
    if k:
        s.spentP[p] = O(turn=s.turn, n=(x.n if (x and x.turn == s.turn) else 0) + k)
    return O(e=len(plan.ex) + plan.usedE, p=len(plan.rc) + len(plan.usedP))


def costText(c):
    pp = ''
    if len(c.p):
        pp = f" + {len(c.p)} puissance {', '.join(uniq(['/'.join(x) if x else 'au choix' for x in c.p]))}"
    return f'{S(c.e)} énergie{pp}'


def burn(s, p, n):
    z = s.players[p].zones
    k = 0
    while n is not None and k < n:
        if not len(z.main):
            burnOut(s, p)
        if not len(z.main):
            break
        toTrash(s, z.main.pop(0))
        k += 1
    return k


def burnOut(s, p):
    z = s.players[p].zones
    o = other(p)
    xs = z.trash[:]
    del z.trash[:]
    z.main.extend(xs)
    shuffle(z.main)
    s.players[o].score += 1
    ptsScored(s, o)
    log(s, f'🔥 Burn Out : le deck de {seatName(s, p)} est vide. Sa défausse est mélangée dans son deck et {seatName(s, o)} gagne 1 point ({S(s.players[o].score)}).')
    winCheck(s, o)


def runesOf(s, p):
    return [O(iid=r.iid, ex=r.ex, dom=idx(cd(s, r).domain or [], 0)) for r in s.players[p].zones.runes]


# a counter needs a spell on the stack it can counter (Defy with an empty stack would only waste itself)
def counterable(s, e, p):
    t = s.chain and last(s.chain)
    if not t or not t.cb:
        return False
    td = cd(s, t)
    tp, te = td.power or 0, td.energy or 0
    if (e.maxE is not None and te > e.maxE) or (e.maxP is not None and tp > e.maxP) or (e.minP is not None and tp < e.minP):
        return False
    if any(u.emp and cd(s, u).name == 'Mel, Newly Awakened' for u in unitsOf(s, t.cb.by)):
        return False
    return not e.mine or any((find(s, i) or _EMPTY).get('p') == p for i in (t.cb.targets or []))


def find(s, iid):
    for p in SEATS:
        zs = s.players[p].zones
        for z in ZONES:
            arr = zs[z]
            for i, c in enumerate(arr):
                if c.iid == iid:
                    return O(arr=arr, i=i, c=c, p=p, zone=z)
    for b, bf in enumerate(s.bfs):
        if bf.card and bf.card.iid == iid:
            return O(c=bf.card, bf=b, isBf=True)
        for p in SEATS:
            arr = bf.units[p]
            for i, c in enumerate(arr):
                if c.iid == iid:
                    return O(arr=arr, i=i, c=c, bf=b, p=p, zone='bf')
        if bf.gear:
            for p in SEATS:
                arr = bf.gear[p]
                for i, c in enumerate(arr):
                    if c.iid == iid:
                        return O(arr=arr, i=i, c=c, bf=b, p=p, zone='bfgear')
        hd = bf.hidden or []
        for i, c in enumerate(hd):
            if c.iid == iid:
                return O(arr=hd, i=i, c=c, bf=b, p=c.owner, zone='hidden')
    ch = s.chain or []
    for k, c in enumerate(ch):
        if c.iid == iid:
            return O(arr=s.chain, i=k, c=c, p=c.cb.by if c.cb else c.owner, zone='chain')
    return None


def target(s, to):
    if to.bf is not None:
        bf = idx(s.bfs, to.bf)
        return bf and bf.units.get(to.side)
    pl = s.players.get(to.p) if isinstance(to.p, str) else None
    return pl and pl.zones.get(to.zone)


def name(s, c):
    return cd(s, c).name or 'carte'


def seatName(s, p):
    st = s.seats.get(p) if isinstance(p, str) else None
    return (st and st.name) or ('Joueur 1' if p == 'p1' else 'Joueur 2')


def log(s, msg):
    s.log.append(O(t=now_ms(), msg=msg))
    if len(s.log) > 200:
        s.log.pop(0)


ZLABEL = O(hand='main', main='deck', runeDeck='deck de runes', runes='réserve de runes', base='base', legend='zone légende', champion='zone champion', trash='défausse', banish='zone de bannissement')


def otterpus(s, p):
    return (s.players[p].tn or 0) <= 2 and any(cd(s, u).name == 'Otterpus' for q in SEATS for u in unitsOf(s, q))


def ptsScored(s, p):
    o = other(p)
    for g in [g for g in s.players[o].zones.base if cd(s, g).name == 'Sumpworks Map']:
        k = draw(s, o, 1)
        log(s, f'{seatName(s, o)} pioche {S(k)} (Sumpworks Map).')


def draw(s, p, n):
    z = s.players[p].zones
    k = 0
    got = 0
    while n is not None and k < n and not s.winner:
        if not len(z.main):
            burnOut(s, p)
        if len(z.main):
            c = z.main.pop(0)
            c.fd = False
            c.ex = False
            z.hand.append(c)
            got += 1
        k += 1
    zpi = got and len(z.hand) - got >= 9 and ffind(z.base, lambda g: cd(s, g).name == 'Zero Point Inflection')
    if zpi:
        all_ = z.hand[:]
        del z.hand[:]
        for x in all_:
            toTrash(s, x)
        discarded(s, p, all_)
        f = find(s, zpi.iid)
        if f:
            kill(s, f)
        addScore(s, other(p), 1)
        log(s, f'Zero Point Inflection : {seatName(s, p)} défausse sa main et {seatName(s, other(p))} marque 1 point.')
        winCheck(s, other(p))
    if s.drawnT and s.drawnT.turn == s.turn:
        dn = s.drawnT
    else:
        dn = s.drawnT = O(turn=s.turn, p1=0, p2=0)
    before = dn[p]
    dn[p] += got
    if before < 2 and dn[p] >= 2 and s.stage == 'main':
        Q = fxq(s)
        n_0 = len(Q)
        for g in [g for g in z.base if cd(s, g).name == 'Frigid Jewel']:
            Q.append(O(who='self', kind='target', op='might', n=2, side='friendly', by=p, card='Frigid Jewel', src=g.iid))
        if len(Q) > n_0 and not s.fxRun and not s.pending:
            runFx(s)
    return got


def channel(s, p, n):
    z = s.players[p].zones
    k = 0
    while n is not None and k < n and len(z.runeDeck):
        c = z.runeDeck.pop(0)
        c.ex = False
        c.fd = False
        z.runes.append(c)
        k += 1
    if k and len(z.runeDeck) and any(cd(s, u).name == 'Seraphic Wyvern' for u in unitsOf(s, p)):
        c = z.runeDeck.pop(0)
        c.ex = True
        c.fd = False
        z.runes.insert(len(z.runes) - k, c)
        log(s, f'{seatName(s, p)} canalise 1 rune épuisée de plus (Seraphic Wyvern).')
    return k


def cantReady(s, c, p):
    return cd(s, c).name == 'Maduli the Gatekeeper' or (cd(s, c).type != 'Legend' and any(cd(s, u).name == 'Mageseeker Warden' for b in s.bfs for u in b.units[other(p)]))


def raider(s):
    return any(onBoardNamed(s, q, 'Firebrand Raider') for q in SEATS)


def readyAll(s, p):
    fr = raider(s)
    for c in [c for zz in s.players[p].zones.values() for c in zz] + [c for b in s.bfs for c in b.units[p]]:
        if cd(s, c).name != 'Maduli the Gatekeeper' and not (fr and cd(s, c).type == 'Unit'):
            c.ex = False


_DEPLOY0 = jre(r'^\s*\[Deploy\]')
_SPELLGEAR = jre(r'^\s*:rb_energy_\d+:,\s*:rb_exhaust:')
_GEARSPELL = jre(r'^\s*\[Action\] \(Play on your turn')


def keep0(c):
    t = c.text or ''
    typ = 'Gear' if (_DEPLOY0.search(t) and c.might is None and c.type == 'Unit') else 'Unit' if (c.type == 'Spell' and c.might is not None) else \
        'Gear' if (c.type == 'Spell' and _SPELLGEAR.search(t)) else 'Spell' if (c.type == 'Gear' and _GEARSPELL.search(t)) else c.type
    return O(name=c.name, type=typ, supertype=c.supertype, energy=c.energy, power=c.power, might=c.might, domain=c.domain, text=c.text, tags=c.tags or [])


def keep(c0):
    return keep0(R.fixCard(c0))


def setup(s, a):
    byId = O()
    for c in list(a.cards) + list(R.SYNTH_TOKENS):
        byId[c.id] = c
    s.cd = O()
    s.bfOpts = O()
    s.bfUsed = O()
    s.winner = None
    s.players = O(p1=new_player(), p2=new_player())
    s.bfs = []
    decks = O(p1=a.decks.p1, p2=a.decks.p2 or a.decks.p1)
    for c in byId.values():
        if c.supertype == 'Token' and not c.alt:
            s.cd[c.id] = keep(c)
    for p in SEATS:
        d = decks[p]
        if not d:
            return f'Aucun deck pour {seatName(s, p)}'
        pl = s.players[p]
        pl.deckName = d.name

        def add(lst, zone, pl=pl, p=p):
            for x in lst or []:
                i_, n = x.id, x.n
                if not byId.get(i_):
                    continue
                s.cd[i_] = keep(byId[i_])
                for i in range(n or 0):
                    pl.zones[zone].append(mk(s, i_, p))
        add(d.cards.legend, 'legend')
        add(d.cards.champion, 'champion')
        pl.champCid = (idx(d.cards.champion or [], 0) or _EMPTY).get('id')
        add(d.cards.main, 'main')
        add(d.cards.runes, 'runeDeck')
        shuffle(pl.zones.main)
        shuffle(pl.zones.runeDeck)
        opts = uniq([x.id for x in (d.cards.battlefields or []) if byId.get(x.id)])
        used = (a.usedBf or _EMPTY).get(p) or []
        left = [i for i in opts if i not in used]
        s.bfOpts[p] = left if len(left) else opts
        s.bfUsed[p] = [i for i in opts if i in used] if len(left) else []
        for i_ in opts:
            s.cd[i_] = keep(byId[i_])
    s.stage = 'bf'
    s.bfPick = O(p1=None, p2=None)
    s.dice = O(caller=a.caller if a.caller in SEATS else ('p1' if jsrandom() < 0.5 else 'p2'), call=None, roll=None, winner=None)
    if a.chooser in SEATS:
        s.dice.chooser = a.chooser
    s.first = None
    s.active = None
    s.turn = 0
    s.history = []
    s.log = []
    s.phase = 'playing'
    log(s, 'Choix des champs de bataille : chaque joueur en choisit un parmi les 3 de son deck.')
    for p in SEATS:
        if len(s.bfOpts[p]) <= 1 and not len(s.bfUsed.get(p) or []):
            s.bfPick[p] = idx(s.bfOpts[p], 0) or 'none'
    afterBfPick(s)
    return None


def toMulligan(s):
    for p in SEATS:
        draw(s, p, 4)
    s.stage = 'mulligan'
    log(s, 'Mulligan : chaque joueur peut renvoyer jusqu’à 2 cartes de sa main de départ.')


def afterBfPick(s):
    if not s.bfPick.p1 or not s.bfPick.p2:
        return
    s.bfs = [O(card=None if s.bfPick[p] == 'none' else mk(s, s.bfPick[p], p), units=O(p1=[], p2=[]), ctrl=None, hidden=[]) for p in SEATS]
    for i, p in enumerate(SEATS):
        if s.bfs[i].card:
            log(s, f'{seatName(s, p)} choisit {name(s, s.bfs[i].card)}.')
    if any(bfName(s, i) == "Aspirant's Climb" for i in range(len(s.bfs))):
        s.winScore += 1
        log(s, f"Aspirant's Climb : il faut {S(s.winScore)} points pour gagner.")
    s.stage = 'dice'
    log(s, f'Qui commence ? {seatName(s, s.dice.chooser)} a perdu la manche précédente et choisit.' if s.dice.chooser else f'Qui commence ? {seatName(s, s.dice.caller)} choisit pair ou impair.')


def startTurn(s, p):
    W = seatName(s, p)
    s.scored = O(p1=[], p2=[])
    s.played = O(p1=0, p2=0)
    s.sdDone = []
    s.players[p].tn = (s.players[p].tn or 0) + 1
    s.inBegin = s.turn
    for i, b in enumerate(s.bfs):
        bfTrigger(s, i, 'beginAll', p)
        if len(b.units[p]):
            bfTrigger(s, i, 'begin', p)
        if not s.players[p].begun:
            bfTrigger(s, i, 'firstBegin', p)
    s.players[p].begun = True
    legendTrigger(s, p, 'begin')
    unitsEv(s, p, 'begin')
    if not auto(s, p):
        second = s.turn <= 2 and p != s.first and not s.players[p].channeledBonus
        if second:
            s.players[p].channeledBonus = True
        held = len([b for b in s.bfs if b.ctrl == p])
        ens(s, 'holdPts')[p] = O(turn=s.turn, n=held)
        hs = f"marquer {held} point{'s' if held > 1 else ''} (tenir), " if held else ''
        log(s, f'— Tour {S(s.turn)} · {W} : à vous de redresser, {hs}canaliser {3 if second else 2} runes et piocher 1 carte.')
        s.started = s.turn
        for i, b in enumerate(s.bfs):
            if b.ctrl == p:
                holdAt(s, i, p)
        s.inBegin = 0
        legendTrigger(s, p, 'mainStart')
        constellation(s, p)
        return
    readyAll(s, p)
    for c in s.players[p].zones.base + [u for b in s.bfs for u in b.units[p]]:
        if (R.kw(cd(s, c).text).temporary or c.tmpT) and not (bfOf(s, c) >= 0 and any(cd(s, u).name == 'LeBlanc, Everywhere at Once' for u in s.bfs[bfOf(s, c)].units[p])):
            if not auto(s, p):
                log(s, f'↳ {name(s, c)} est Temporary : à détruire à la main.')
                continue
            f = find(s, c.iid)
            if f:
                kill(s, f)
    syncCtrl(s)
    held = 0
    for i, b in enumerate(s.bfs):
        if b.ctrl == p and not monument(s, i, p) and otterpus(s, p):
            k = draw(s, p, 1)
            log(s, f'Otterpus : {W} pioche {S(k)} au lieu de marquer en tenant.')
            continue
        if b.ctrl == p and not monument(s, i, p):
            held += 1
            scoredOf(s, p).append(i)
            if auto(s, p):
                huntXp(s, i, p, 'tenir')
    if held:
        held = addScore(s, p, held)
    ens(s, 'holdPts')[p] = O(turn=s.turn, n=held)
    second = s.turn <= 2 and p != s.first
    chim = any(cd(s, u).name == 'Sandstone Chimera' for b in s.bfs for q in SEATS for u in b.units[q])  # players only channel 1
    ch = channel(s, p, 1 if chim else 3 if (second and not s.players[p].channeledBonus) else 2)
    if second:
        s.players[p].channeledBonus = True
    d = draw(s, p, 1) if (auto(s, p) and s.riches != p) else 0
    hs = f"+{held} point{'s' if held > 1 else ''} (tenir), " if held else ''
    ds = f'pioche {S(d)}' if auto(s, p) else 'à vous de piocher (cliquez sur votre deck)'
    log(s, f'— Tour {S(s.turn)} · {W} : réveil, {hs}canalise {S(ch)}, {ds}.')
    s.started = s.turn
    for i, b in enumerate(s.bfs):
        if b.ctrl == p:
            holdAt(s, i, p)
    winCheck(s, p)
    s.inBegin = 0
    legendTrigger(s, p, 'mainStart')
    constellation(s, p)


def constellation(s, p):
    for g in [g for g in s.players[p].zones.base if cd(s, g).name == 'Bottled Constellation']:
        others = unitsOf(s, p) + [x for x in s.players[p].zones.base if cd(s, x).type == 'Gear' and x is not g]
        if len(others) < 3:
            continue
        cheap = len([x for x in others if isToken(s, x) or (cd(s, x).energy or 0) <= 2]) >= 3
        near = s.players[p].score >= s.winScore - 2
        fxq(s).append(O(who='self', kind='may', text='Détruire 3 autres unités et/ou équipements alliés (les moins chers) pour marquer 1 point ?', fx=[O(who='self', kind='constellation')],
                        ai=cheap or near, by=p, card='Bottled Constellation', src=g.iid))
    if s.fxQueue and len(s.fxQueue) and not s.fxRun and not s.pending:
        runFx(s)


def radiancePlay(s, p, c, d):
    Q = fxq(s)
    n_0 = len(Q)
    z = s.players[p].zones
    if (d.energy or 0) >= 7:
        for u in [u for u in unitsOf(s, p) if u is not c and u.ex and cd(s, u).name == 'Sanctum Conservator']:
            u.ex = False
            log(s, 'Sanctum Conservator se redresse.')
        for x in [x for x in z.trash if x is not c and cd(s, x).name == 'Forbidden Technique']:
            Q.append(O(who='self', kind='may', text='Payer 1 énergie et 2 puissance Fury pour jouer Forbidden Technique depuis votre défausse ?', pay=O(e=1, p=[['Fury'], ['Fury']]),
                       fx=[O(who='self', kind='playMe')], by=p, card='Forbidden Technique', src=x.iid))
        for x in [x for x in z.trash if x is not c and cd(s, x).name == 'Meticulous Restorationist']:
            Q.append(O(who='self', kind='may', text='Payer 1 puissance Order pour jouer Meticulous Restorationist depuis votre défausse ?', pay=O(e=0, p=[['Order']]),
                       fx=[O(who='self', kind='playMe')], by=p, card='Meticulous Restorationist', src=x.iid))
    if d.type == 'Unit' and all(u is c or hp(s, u) < hp(s, c) for q in SEATS for u in unitsOf(s, q)):
        for g in [g for g in z.base if not g.ex and cd(s, g).name == 'Titanic Shrine']:
            Q.append(O(who='self', kind='may', exMe=True, text='Épuiser Titanic Shrine pour piocher 1 ?', fx=[O(who='self', kind='draw', n=1)], by=p, card='Titanic Shrine', src=g.iid))
    for u in [u for u in unitsOf(s, p) if u is not c and cd(s, u).name == 'Piltovan Guidebot']:
        n = d.energy or 0
        base = cd(s, u).might or 0
        if n != base:
            Q.append(O(who='self', kind='may', text=f'La force de base de Piltovan Guidebot devient {S(n)} ce tour ?',
                       fx=[O(who='self', kind='target', op='setMight', n=n + (hp(s, u) - base), side='friendly', self=True)], ai=n > base, by=p, card='Piltovan Guidebot', src=u.iid))
    for g in [g for g in z.base if g is not c and cd(s, g).name == 'Zero Point Inflection']:
        k = draw(s, p, 2)
        log(s, f'{seatName(s, p)} pioche {S(k)} (Zero Point Inflection).')
    if len(Q) > n_0 and not s.fxRun and not s.pending:
        runFx(s)


def hwei(s, p, c, e):
    t = c and cd(s, c).type
    if t == 'Spell':
        k = draw(s, p, 1)
        log(s, f'{seatName(s, p)} pioche {S(k)} ({S(e.card)}).')
    elif t == 'Gear':
        k = 0
        for r in s.players[p].zones.runes:
            if r.ex and k < 2:
                r.ex = False
                k += 1
        log(s, f"{seatName(s, p)} redresse {k} rune{'s' if k > 1 else ''} ({S(e.card)}).")
    elif t == 'Unit':
        me = e.src and find(s, e.src)
        if me:
            me.c.tb = (me.c.tb or 0) + 3
            log(s, f'{name(s, me.c)} gagne +3 force ce tour ({S(e.card)}).')


def holdAt(s, i, p):
    k = 2 if any(cd(s, u).name == 'Blue Sentinel' for u in s.bfs[i].units[p]) else 1
    for j in range(k):
        for c in list(s.bfs[i].units[p]):
            trigger(s, c, 'hold', p, i)
        bfTrigger(s, i, 'hold', p)
        legendTrigger(s, p, 'hold', O(bf=i))
        deployHold(s, i, p)
    z = s.players[p].zones
    back = [c for c in z.banish if c.ashe]
    for c in back:
        remove(z.banish, c)
        c.pop('ashe', None)
        z.hand.append(c)
        log(s, f'{name(s, c)} retourne dans la main de {seatName(s, p)} (Ashe, Focused).')


def pregame(s, a, who):
    W = seatName(s, who)
    t = a.type
    if t == 'chooseBf':
        if s.stage != 'bf' or not who:
            return 'Pas maintenant'
        if s.bfPick[who]:
            return 'Déjà choisi'
        if not inc(s.bfOpts[who], a.cid):
            return 'Champ de bataille inconnu'
        s.bfPick[who] = a.cid
        log(s, f'{W} a choisi son champ de bataille.')
        afterBfPick(s)
        return None
    if t == 'callParity':
        if s.stage != 'dice' or s.dice.chooser or who != s.dice.caller or s.dice.call:
            return 'Pas maintenant'
        if a.parity not in ('pair', 'impair'):
            return 'pair ou impair'
        s.dice.call = a.parity
        log(s, f"{W} choisit {a.parity} ; {seatName(s, other(who))} a donc {'impair' if a.parity == 'pair' else 'pair'}.")
        return pregame(s, O(type='rollDice'), who)
    if t == 'rollDice':
        if s.stage != 'dice' or who != s.dice.caller or not s.dice.call or s.dice.roll:
            return 'Pas maintenant'
        n = 1 + math.floor(jsrandom() * 6)
        even = n % 2 == 0
        s.dice.roll = n
        s.dice.winner = who if ((s.dice.call == 'pair') == even) else other(who)
        s.first = s.active = s.dice.winner
        log(s, f"🎲 {W} lance le dé : {n} ({'pair' if even else 'impair'}). {seatName(s, s.first)} commence !")
        toMulligan(s)
        return None
    if t == 'chooseFirst':
        if s.stage != 'dice' or who != s.dice.chooser or s.first:
            return 'Pas maintenant'
        s.first = s.active = s.dice.winner = who if a.first else other(who)
        ch = 'de commencer' if a.first else f'de laisser commencer {seatName(s, other(who))}'
        log(s, f'{W} choisit {ch}. {seatName(s, s.first)} commence !')
        toMulligan(s)
        return None
    if t == 'mulligan':
        if s.stage != 'mulligan' or not who:
            return 'Pas maintenant'
        pl = s.players[who]
        if pl.mullDone:
            return 'Déjà fait'
        ids = uniq(a.iids or [])
        if len(ids) > 2:
            return 'Mulligan limité à 2 cartes'
        z = pl.zones
        if pl.mullNew:
            return 'Mulligan déjà fait'
        out = [ffind(z.hand, lambda c, i=i: c.iid == i) for i in ids]
        if any(not c for c in out):
            return 'Carte introuvable'
        z.hand = [c for c in z.hand if c.iid not in ids]
        before = set(c.iid for c in z.hand)
        draw(s, who, len(out))
        z.main.extend(out)
        log(s, f"{W} renvoie {len(out)} carte{'s' if len(out) > 1 else ''} et repioche." if len(out) else f'{W} garde sa main.')
        if len(out) and not auto(s, who):
            pl.mullNew = [c.iid for c in z.hand if c.iid not in before]
            return None
        pl.mullDone = True
        return mullEnd(s)
    if t == 'mullConfirm':
        pl = who and s.players.get(who)
        if s.stage != 'mulligan' or not pl or not pl.mullNew:
            return 'Pas maintenant'
        pl.pop('mullNew', None)
        pl.mullDone = True
        return mullEnd(s)
    return 'La partie n’a pas encore commencé'


def mullEnd(s):
    if s.players.p1.mullDone and s.players.p2.mullDone:
        s.stage = 'main'
        s.turn = 1
        s.history = []
        log(s, f'Tour 1 : {seatName(s, s.active)}. Bonne partie !')
        startTurn(s, s.active)
    return None


def snapshot(s, by):
    if s.nohist:  # a simulated copy: nobody will undo there
        return
    rest = O((k, v) for k, v in s.items() if k != 'history')
    rest._by = by
    s.history.append(dumps(rest))
    if len(s.history) > HISTORY_MAX:
        s.history.pop(0)


def apply(s, a):
    P = a.seat if a.seat in ('p1', 'p2') else None
    who = a.p or P
    if a.type == 'start':
        if not s.seats.p1 or not s.seats.p2:
            return 'Il faut deux joueurs.'
        e = setup(s, a)
        s.rev += 1
        return e
    if a.type == 'quit':
        s.phase = 'ended'
        log(s, f'{seatName(s, who)} a quitté la partie.')
        s.rev += 1
        return None
    if s.phase != 'playing':
        return 'pas de partie en cours'
    if a.type == 'chat':
        e = act(s, a, who)
        if e:
            return e
        s.rev += 1
        return None
    if a.type == 'setAuto':
        if not who:
            return 'siège inconnu'
        ens(s, 'auto')[who] = bool(a.on)
        log(s, f"{seatName(s, who)} passe en mode {'automatique' if a.on else 'manuel'}.")
        s.rev += 1
        return None
    if s.stage != 'main':
        e = pregame(s, a, who)
        if not e:
            s.rev += 1
        return e
    if a.type == 'undo':
        prev = None
        if a.mine:
            bys = [loads(x).get('_by') for x in s.history]
            i = len(bys) - 1 - bys[::-1].index(who) if who in bys else -1
            if i < 0:
                return 'Rien à annuler'
            prev = s.history[i]
            del s.history[i:]
        else:
            prev = s.history.pop() if s.history else None
        if not prev:
            return 'Rien à annuler'
        h = s.history
        st = loads(prev)
        st.pop('_by', None)
        for k in list(s.keys()):
            if k not in st:
                del s[k]
        s.update(st)
        s.history = h
        log(s, f'{seatName(s, who)} annule la dernière action.')
        s.rev += 1
        return None
    if s.pending and a.type not in ('resolve', 'quit'):
        q = s.pending
        what = f"défausser {S(q.n)} carte{'s' if (q.n or 0) > 1 else ''}" if q.kind == 'discard' else 'détruire une unité' if q.kind == 'sacrifice' else 'faire un choix'
        return f'En attente : {seatName(s, q.to)} doit {what} ({S(q.card)}).'
    snapshot(s, who)
    err = act(s, a, who)
    if err:
        if not s.nohist:
            s.history.pop()
    else:
        deathWatch(s)
        staleWatch(s)
        mightyWatch(s)
        exWatch(s)
        attWatch(s)
        revealWatch(s)
        s.rev += 1
    return err


_EQUIP = jre(r'\[Equip\]')
_BARON = jre(r'add the Baron Pit battlefield token', 'i')
_READY_BF = jre(r'If you play me to a battlefield, I enter ready')
_ENTERS_EX = jre(r'This enters exhausted')
_DEPLOY = jre(r'\[Deploy\]')
_VISION = jre(r'\[Vision\]')
_VISION_TAG = jre(r"Your ([A-Z][\w']*?)s have \[Vision\]")
_VISION_ALL = jre(r'Other friendly units have \[Vision\]')


def _numv(x):
    if isinstance(x, bool):
        return 1 if x else 0
    if isinstance(x, (int, float)):
        return x if x == x else 0
    if isinstance(x, str):
        try:
            v = float(x.strip()) if x.strip() else 0
            return int(v) if v == int(v) else v
        except ValueError:
            return 0
    return 0


def _isarr(x):
    return isinstance(x, list)


def _bfset(t):
    return t is not None and isinstance(t, dict) and t.get('bf') is not None


def playCard(s, who, a, opt=None):
    f = find(s, a.iid)
    d = f and cd(s, f.c)
    p = f.c.owner if (f and f.zone == 'hidden') else who
    return withPool(s, p, (d and POOL_FOR.get(d.type)) or [], lambda: playCard1(s, who, a, opt))


def playCard1(s, who, a, opt=None):
    opt = opt or O()
    f = find(s, a.iid)
    flow = a.flow and f and f.zone == 'trash'
    if not f or not (f.zone in ('hand', 'champion', 'hidden') or flow or (opt.fx and f.zone in ('main', 'trash', 'hand', 'banish')) or (f.zone == 'trash' and f.c.dfb)
                     or (f.zone == 'banish' and f.c.anvil == who) or (f.zone == 'trash' and s.riches == who)):
        return 'carte introuvable'
    d = cd(s, f.c)
    p = f.c.owner if f.zone == 'hidden' else who if opt.fx else f.p
    c = f.c
    if d.type in ('Rune', 'Battlefield', 'Legend'):
        return 'Cette carte ne se joue pas ainsi'
    if not opt.fx and s.muzzle and s.muzzle.turn == s.turn and s.muzzle.p == who:
        return 'Brynhir Thundersong : vous ne pouvez plus jouer de cartes ce tour.'
    if d.type == 'Spell' and s.silence and s.silence.turn == s.turn and s.silence.p == who:
        return 'Lilting Lullaby : vous ne pouvez plus jouer de sorts ce tour.'
    dfb = f.zone == 'trash' and f.c.dfb and not opt.fx
    anyBf = s.anyBf and s.anyBf.p == who and s.anyBf.turn == s.turn and d.type == 'Unit'
    if p != who:
        return 'Ce n’est pas votre carte'
    k = R.kw(d.text)
    fromHidden = f.zone == 'hidden'
    ai = auto(s, p)
    if d.type == 'Gear' and f.zone == 'hand' and _EQUIP.search(d.text or '') and onBoardNamed(s, p, 'Jax, Unmatched'):
        k = O(k, quickDraw=True, reaction=True)
    if kaisaReact(s, p, d):
        k = O(k, reaction=True)
    if d.name == "Ol' Poro" and (s.players[p].tn or 0) <= 3:
        return "Ol' Poro ne peut pas être joué pendant vos trois premiers tours."
    if d.type == 'Spell' and any(u.feline == d.name for b in s.bfs for u in b.units[other(p)]):
        return f"Fallen Feline : {S(d.name)} est interdit tant qu'il est sur un champ de bataille."
    if d.name == 'Perched Grimwyrm' and not opt.fx and not (_bfset(a.to) and ((s.conqT or _EMPTY).get(p) or _EMPTY).get('turn') == s.turn and inc(s.conqT[p].list, a.to.bf)):
        return 'Perched Grimwyrm se joue seulement sur un champ de bataille conquis ce tour.'
    if fromHidden and s.turn <= (c.hidT or 0):
        return 'Une carte cachée se joue à partir du tour suivant.'
    if fromHidden and idx(s.bfs, f.bf) and any(cd(s, u).name == 'Noxus Saboteur' for u in s.bfs[f.bf].units[other(p)]):
        return 'Noxus Saboteur : vos cartes cachées ne peuvent pas être révélées ici.'
    toBf = a.to.bf if _bfset(a.to) else f.bf if fromHidden else None
    quick = k.reaction or fromHidden or (k.ambush and toBf is not None and d.type == 'Unit')
    if not opt.fx and who != s.active and not (quick or (k.action and s.showdown)):
        return 'Ce n’est pas votre tour : seules les cartes [Reaction] ou [Action] se jouent pendant le tour adverse.'
    if not opt.fx and s.chain and len(s.chain) and not quick:
        return 'Une carte est sur la pile : seules les cartes [Reaction] peuvent y répondre.'
    if not opt.fx and s.showdown and not (quick or k.action):
        return 'Affrontement en cours : seules les cartes [Action] ou [Reaction] se jouent.'
    if d.type == 'Spell' and not opt.fx:  # rule 355.8: every target needs a valid choice (Star-Crossed needs a friendly AND an enemy unit)
        pfx = R.playFx(d, O(legion=bool(s.played and (s.played.get(p) or 0) > 0), xp=s.players[p].xp or 0, hand=f.zone == 'hand'))
        drawer = any(e.kind == 'draw' for e in pfx)  # a spell that draws needs its target even when the text says "may" (Salvage)
        if any(e.kind == 'target' and e.op == 'deathgrip' for e in pfx) and len([u for u in unitsOf(s, p) if cd(s, u).type == 'Unit']) < 2:
            return f'{S(d.name)} : il faut deux unités alliées (une à tuer, une qui gagne sa force).'
        miss = next((e for e in pfx
                     if e.kind == 'target' and (not e.opt or drawer) and not e.cond and not len(candidates(s, p, O(e, src=c.iid, atMark=False, diffLoc=False, lessThanMark=False)))), None)  # filters tied to an earlier choice: checked as it resolves
        if miss:
            return f'{S(d.name)} : il faut une cible valide pour chacun de ses choix ({"unité alliée" if miss.side == "friendly" else "unité ennemie" if miss.side == "enemy" else "cible"} manquante).'
        ctr = next((e for e in pfx if e.kind in ('counter', 'counterUnless')), None)
        if ctr and not counterable(s, ctr, p):
            return f'{S(d.name)} : aucun sort sur la pile qu’il peut contrer.'
    if toBf is not None and d.type == 'Unit':
        bf = idx(s.bfs, toBf)
        if not bf:
            return 'champ de bataille inconnu'
        if any(cd(s, u).name == 'Mageseeker Warden' for b in s.bfs for u in b.units[other(p)]):
            return 'Mageseeker Warden : vos unités ne se jouent que dans votre base.'
        if bfName(s, toBf) == 'Rockfall Path':
            return 'Rockfall Path : aucune unité ne peut y être jouée.'
        if fromHidden and toBf != f.bf:
            return 'Une unité jouée depuis une carte cachée arrive sur ce champ de bataille.'
        roost = bfName(s, toBf) == 'Dragon Roost' and inc(d.tags or [], 'Dragon')
        opn = bf.ctrl is None and not len(bf.units.p1) and not len(bf.units.p2) and (k.toOpenBf or onBoardNamed(s, p, 'Miss Fortune, Buccaneer'))
        arach = d.type == 'Unit' and (d.name == 'Arachnoid Horror' or onBoardNamed(s, p, 'Arachnoid Horror')) and len([u for u in bf.units[other(p)] if cd(s, u).type == 'Unit']) == 1
        if not fromHidden and not anyBf and not opt.anyBf and not roost and not opn and not arach and bf.ctrl != p and not (k.ambush and len(bf.units[p])) and not (k.toEnemyBf and len(bf.units[other(p)])):
            return f'{S(d.name)} se joue sur un champ de bataille où il y a des unités ennemies, où vous avez des unités, ou que vous contrôlez.' if k.toEnemyBf else \
                'Embuscade : il faut contrôler ce champ de bataille ou y avoir déjà une unité.' if k.ambush else \
                f'{S(d.name)} se joue dans votre base ou sur un champ de bataille que vous contrôlez (Embuscade/Ambush permet d’aller là où vous avez des unités).'
    pl = s.players[p]
    legion = bool(s.played and (s.played.get(p) or 0) > 0)
    acad = d.type == 'Spell' and s.academy and s.academy.p == p and s.academy.turn == s.turn
    syn = d.type == 'Spell' and s.showdown and idx(s.bfs, s.showdown.bf) and any(cd(s, u).name == 'Syndra, Transcendent' for u in s.bfs[s.showdown.bf].units[p])
    repList = [R.cardCost(d)] if (acad and not len(R.repeatCosts(d.text))) else [O(e=2, p=[['Chaos']])] if (syn and not len(R.repeatCosts(d.text))) else R.repeatCosts(d.text)
    repN = min(1 if a.repeat is True else max(0, _numv(a.repeat)), len(repList)) if a.repeat else 0
    fire = d.type == 'Unit' and not opt.fx and s.accelNext and s.accelNext.p == p and s.accelNext.turn == s.turn
    breacher = d.type == 'Unit' and f.zone != 'hand' and onBoardNamed(s, p, "Rek'Sai, Breacher")
    hasAcc = k.accelerate or fire or breacher
    accCost = R.cardCost(O(d, energy=0, power=0), True) if k.accelerate else O(e=1, p=[d.domain if (d.domain and len(d.domain)) else None])
    paid = None
    accel = False
    repeat = None
    paidExtra = (not ai) and bool(a.extra)
    askAccel = None
    tl = a.targets if _isarr(a.targets) else []
    deflIds = [i_ for j, i_ in enumerate(tl) if isinstance(i_, str) and index_of(tl, i_) == j and deflectCost(s, p, i_, c.iid)]
    deflN = sum(deflectCost(s, p, i_, c.iid) for i_ in deflIds)
    ud = s.unitDisc if (not opt.free and d.type == 'Unit' and s.unitDisc and s.unitDisc.p == p and s.unitDisc.turn == s.turn) else None
    alt = R.altCost(d.text) if (not opt.free and not fromHidden and not opt.fx) else None
    nBuffed = len([u for u in unitsOf(s, p) if (u.buff or 0) > 0])
    altOk = bool(alt) and altPayable(s, p, alt, c)
    sacs = sacList(s, p, alt, c, a.pay) if (alt and alt.kind == 'sac') else []
    if alt and alt.kind == 'sac' and not alt.many:
        sacs = sacs[:1]
    if alt and alt.must and not altOk:
        return f"{S(d.name)} : coût additionnel impossible ({'aucune unité alliée prête à épuiser' if alt.kind == 'exhaust' else 'aucune de vos cartes en jeu ne peut le payer' if alt.kind == 'sac' else 'aucune unité alliée [Mighty] à tuer'})."
    altUse = alt if (altOk and (a.extra is True or alt.must)) else None

    def dropP(ps, dom, n):
        out = list(ps)
        for i in range(n):
            j = find_index(out, lambda x: x and inc(x, dom))
            if j < 0:
                break
            out.pop(j)
        return out

    def alt_cost(cost):
        if not altUse:
            return cost
        if altUse.kind == 'sac':
            return sacCost(s, altUse, sacs, cost, dropP)
        if altUse.kind in ('discard', 'xp', 'pet'):
            return O(cost, e=max(0, cost.e - altUse.disc))
        if altUse.free:
            return O(e=0, p=[])
        if altUse.kind == 'buffs':
            return O(cost, p=dropP(cost.p, altUse.pDisc[0].upper() + altUse.pDisc[1:], nBuffed))
        return cost
    if ai:
        if dfb:
            base = O(e=0, p=[None])
        elif opt.free:
            base = O(e=0, p=R.cardCost(d).p if opt.powerOnly else [])
        elif opt.discE:
            base = O(R.cardCost(d), e=max(0, R.cardCost(d).e - opt.discE))
        elif fromHidden:
            base = O(e=0, p=[])
        elif flow:
            base = (O(e=3, p=[['Fury']]) if legion else None) if d.name == 'Undying Legion' else R.cardCost(d) if c.flowT == s.turn else R.kwCost(d.text, 'Flow')
        else:
            base = R.cardCost(d)
        if flow and base and d.type == 'Spell' and onBoardNamed(s, p, 'Stargazer'):
            tot = base.e + len(base.p)
            base = O(base, e=max(0, base.e - min(2, tot - 1)))
        if not base:
            return 'Cette carte n’a pas de coût Flow'
        disc = not opt.free and not fromHidden and not flow and discount(s, p, d, legion, f.zone != 'hand')
        if disc:
            left = list(base.p)
            for x in disc.p:
                i = find_index(left, lambda st: not x or not st or any(inc(x, dm) for dm in st))
                if i >= 0:
                    left.pop(i)
            base = O(e=max(min(base.e, disc.min), base.e - disc.e), p=left)
        repeat = R.sumCost(*repList[:repN]) if repN else None
        accel = bool(hasAcc and d.type == 'Unit' and a.accel)
        if hasAcc and d.type == 'Unit' and a.get('accel') is None and not opt.free and not opt.fx:
            askAccel = accCost

        def plan(cost):
            if not pl.pool:
                pl.pool = new_pool()
            return R.planCost(runesOf(s, p), pl.pool, cost)
        cost = R.sumCost(base, repeat, accCost if accel else None)
        if accel and not plan(cost):
            accel = False
            cost = R.sumCost(base, repeat)
        if ud:
            cost = O(e=max(0, cost.e - ud.e), p=cost.p[ud.n:])
        L = legendOf(s, p)
        sera = L and not L.ex and cd(s, L).name == 'Seraphine, Starry-Eyed Songstress' and d.type == 'Spell' and [u for u in unitsOf(s, p) if not u.ex]
        if sera and len(sera) >= 3 and cost.e > 0 and not plan(cost) and plan(O(cost, e=max(0, cost.e - 2))):
            L.ex = True
            for u in sorted_(sera, hp_asc(s))[:3]:
                u.ex = True
            cost = O(cost, e=max(0, cost.e - 2))
            log(s, f'Seraphine : {seatName(s, p)} épuise sa légende et 3 unités, {S(d.name)} coûte 2 énergie de moins.')
        if not opt.free and d.type == 'Spell' and s.spellDisc and s.spellDisc.p == p and s.spellDisc.turn == s.turn:
            cost = O(cost, e=max(0, cost.e - s.spellDisc.n))
            s.pop('spellDisc', None)
        hd = s.heronDisc if (s.heronDisc and s.heronDisc.p == p and s.heronDisc.turn == s.turn) else None
        if hd and not opt.free:
            cost = O(cost, e=max(0, cost.e - 2 * hd.n), p=cost.p[2 * hd.n:])
        if not opt.free and not fromHidden and huntAt(s, p, d, k, a, toBf) is not None:
            cost = O(cost, e=max(0, cost.e - 1))
        cost = bfCostMod(s, p, d, k, a, toBf, cost, O(fromHidden=fromHidden, repN=repN, free=opt.free))
        if altOk and a.get('extra') is None and not alt.must:
            if alt.kind == 'sac' and (alt.by or alt.many) and not a.pay:  # the least valuable cards that make it payable
                all_ = sacList(s, p, alt, c)
                if alt.many:
                    i = next((i for i in range(len(all_)) if plan(sacCost(s, alt, all_[:i + 1], cost, dropP))), -1)
                    sacs = all_[:max(1, i + 1)]
                else:
                    sacs = [next((x for x in all_ if plan(sacCost(s, alt, [x], cost, dropP))), all_[0])]
            full = cost
            altUse = alt
            cheap = alt_cost(full)
            altUse = None
            if (any(cd(s, u).type == 'Unit' and not u.ex for u in pl.zones.base) if alt.kind == 'exhaust' else ((not plan(full) and plan(cheap)) or (alt.free and full.e >= 3) or altWorth(s, p, a, alt, sacs, pl))):
                altUse = alt
        cost = alt_cost(cost)
        if not plan(cost):
            return f'Pas assez de runes pour jouer {S(d.name)} ({costText(cost)}).'
        if deflN and not plan(R.sumCost(cost, O(e=0, p=[None] * deflN))):
            return f"Deflect : choisir {', '.join(name(s, find(s, i_).c) for i_ in deflIds)} coûte {deflN} puissance en plus. Pas assez de runes."
        if deflN:
            cost = R.sumCost(cost, O(e=0, p=[None] * deflN))
        cost = spellCostMod(s, p, d, a, cost)
        tT = (s.typesT or _EMPTY).get(p)
        spellT = bool(tT) and tT.turn == s.turn and inc(tT.list, 'Spell')
        xc = None if (d.name == 'Crescent Guardian' and not spellT) else R.extraCost(d.text)
        if xc and onBoardNamed(s, p, 'Ezreal, Prodigy'):
            xc = O(xc, e=xc.e - 1) if xc.e else O(xc, p=xc.p[1:])
        if xc and a.extra is not False and plan(R.sumCost(cost, xc)):
            cost = R.sumCost(cost, xc)
            paidExtra = True
        paid = pay(s, p, cost)
    elif not opt.free and not fromHidden and not opt.fx:  # manual: a Gold in the pool pays its share
        poolPay(s, p, R.sumCost(R.cardCost(d), accCost if (hasAcc and d.type == 'Unit' and a.accel) else None))
    so = R.showOff(d.text)
    show = None
    if so:
        def ok(x):
            xd = cd(s, x)
            if so == 'any':
                return True
            if so == 'hidden':
                return R.kw(xd.text).hidden
            if so == 'Mech':
                return inc(xd.tags or [], 'Mech')
            if so[0] == 'e':
                return (xd.energy or 0) >= int(so[1:])
            return xd.type == so
        byPow = any(e.n == 'showPower' for e in R.playFx(d))

        def mt(x):
            return hp(s, x) if cd(s, x).type == 'Unit' else (cd(s, x).might or 0)

        def pw(x):
            return cd(s, x).power or 0
        all_ = [x for x in [x for x in pl.zones.hand if x is not c] + [x for x in mineOnBoard(s, p) if cd(s, x).type != 'Legend'] if ok(x)]
        if isinstance(a.show, str):
            cand = ffind(all_, lambda x: x.iid == a.show)
        else:
            cand = idx(sorted_(all_, (lambda x, y: (pw(y) - pw(x)) or (mt(y) - mt(x))) if byPow else (lambda x, y: (mt(y) - mt(x)) or (pw(y) - pw(x)))), 0)
        if cand and (ai or a.show is not False):
            show = O(iid=cand.iid, m=hp(s, cand) if cd(s, cand).type == 'Unit' else (cd(s, cand).might or 0), p=cd(s, cand).power or 0)
            log(s, f'{seatName(s, p)} montre {name(s, cand)} (Show Off).')
    if altUse:
        paidExtra = True
        altPay(s, p, c, d, altUse, sacs, a.pay)
    if not s.played:
        s.played = O(p1=0, p2=0)
    s.played[p] = (s.played.get(p) or 0) + 1
    if acad:
        s.pop('academy', None)
    if fire:
        s.pop('accelNext', None)
    if d.type == 'Gear' and not isToken(s, c) and ctrlNamed(s, p, "Ornn's Forge"):
        ens(s, 'ornn')[p] = s.turn
    if s.played[p] > 1 and s.heronDisc and s.heronDisc.p == p:
        if s.heronDisc.turn == s.turn:
            log(s, f'{S(d.name)} coûte 2 énergie et 2 puissance de moins (Astral Heron).')
        s.pop('heronDisc', None)
    t = ens(s, 'typesT').get(p)
    s.typesT[p] = t if (t and t.turn == s.turn) else O(turn=s.turn, list=[])
    if not isToken(s, c):
        s.typesT[p].list.append(d.type)
    if s.played[p] == 2:
        unitsEv(s, p, 'secondCard', O(), lambda u: u is not c)
    if s.active != p:
        unitsEv(s, p, 'oppTurnPlay', O(), lambda u: u is not c)
    if s.played[p] == 1:
        n = sum(len([u for u in b.units[p] if cd(s, u).name == 'Astral Heron']) for b in s.bfs) + (1 if (d.name == 'Astral Heron' and toBf is not None) else 0)
        if n:
            s.heronDisc = O(p=p, turn=s.turn, n=n)
            log(s, f'Astral Heron : la prochaine carte de {seatName(s, p)} ce tour coûte {2 * n} énergie et {2 * n} puissance de moins.')
    if d.type == 'Spell':
        sp = ens(s, 'spells').get(p)
        s.spells[p] = O(turn=s.turn, n=sp.n + 1 if (sp and sp.turn == s.turn) else 1)
    if c.anvil:
        c.pop('anvil', None)
    if ud:
        s.pop('unitDisc', None)
        c.killEnd = s.turn
    if d.type == 'Gear' and _EQUIP.search(d.text or ''):
        ens(s, 'playedEq')[p] = s.turn
    if d.type == 'Gear':
        if not opt.free and not fromHidden and oriDisc(s, p, d):
            ens(s, 'oriT')[p] = s.turn
        g = ens(s, 'gearN').get(p)
        s.gearN[p] = O(turn=s.turn, n=g.n + 1 if (g and g.turn == s.turn) else 1)
    splice(f.arr, index_of(f.arr, c), 1)
    c.rev = False
    c.fd = False
    if d.type == 'Spell' and paid and paid.e >= 4:
        ens(s, 'spell4')[p] = s.turn
    how = S(opt.how or '') + (' (depuis sa carte cachée)' if fromHidden else ' depuis sa défausse (Flow)' if flow else '')
    if paid and (paid.e or paid.p):
        how += f" ({S(paid.e)} énergie{f', {S(paid.p)} puissance' if paid.p else ''})"
    how += (', accéléré' if accel else '') + (', avec Repeat' if repeat else '')
    if deflN:
        ens(s, 'deflPaid')[c.iid] = deflIds
        who_ = f'{seatName(s, p)} paie' if ai else f'↳ {seatName(s, p)} doit payer (à la main)'
        log(s, f"{who_} {deflN} puissance en plus pour Deflect ({', '.join(name(s, find(s, i_).c) for i_ in deflIds)}).")
    if s.showdown:
        s.showdown.passes = 0
        s.showdown.fresh = False
        s.showdown.last = p
    if d.type == 'Spell':
        tg = [i_ for i_ in tl if isinstance(i_, str) and find(s, i_)][:4]
        c.cb = O(by=p, seen=False, show=show, hand=f.zone == 'hand', flow=bool(flow), recycle=bool(opt.recycle), repeat=repN, legion=legion, paidExtra=paidExtra, targets=tg,
                 bf=f.bf if fromHidden else a.bf, hidBf=f.bf if fromHidden else None, fx=len(R.playFx(d, O(legion=legion, xp=pl.xp or 0))) > 0)
        if s.chain is None:
            s.chain = []
        s.chain.append(c)
        log(s, f"✦ {seatName(s, p)} lance {S(d.name)}{how}. {'En réponse sur la pile.' if len(s.chain) > 1 else 'Sur la pile : l’adversaire peut réagir.'}")
        c.cb.caster = p
        legendTrigger(s, p, 'playSpell', O(cost=d.energy or 0, spent=paid.e if paid else 0, iid=c.iid))
        for i, b in enumerate(s.bfs):
            nm = bfName(s, i)
            if (nm == 'Abandoned Hall' and len(b.units[p])) or (nm == 'Forgotten Library' and b.ctrl == p):
                bfTrigger(s, i, 'playSpell', p, O(ctxSpent=paid.e if paid else 0))
        if fromHidden:
            legendTrigger(s, p, 'playHidden')
            unitsEv(s, p, 'playHidden')
        if opt.fx:
            legendTrigger(s, p, 'playNotHand')
        return None
    if d.type == 'Unit' and _BARON.search(d.text or '') and not any(bfName(s, i) == 'Baron Pit' for i in range(len(s.bfs))):
        pit = ffind(list(s.cd.keys()), lambda i_: s.cd[i_].name == 'Baron Pit' and s.cd[i_].type == 'Battlefield')
        if pit:
            s.bfs.append(O(card=mk(s, pit, p), units=O(p1=[], p2=[]), ctrl=None, hidden=[]))
            toBf = len(s.bfs) - 1
            log(s, f'{S(d.name)} ajoute le champ de bataille Baron Pit et y entre.')
    if d.type == 'Unit':
        c.ex = not (accel or R.entersReady(d) or selfStatic(s, c).ready or (toBf is not None and _READY_BF.search(d.text or '')))
    else:
        c.ex = bool(_ENTERS_EX.search(d.text or ''))
    if d.type == 'Unit' and c.ex and champReady(s, p, c, d):
        c.ex = False
    if d.type == 'Unit' and c.ex and ((s.enterReady or _EMPTY).get(p) == s.turn or onBoardNamed(s, p, 'Magma Wurm') or raider(s)):
        c.ex = False
    if d.type == 'Unit' and c.ex and ((d.name == 'Dunebreaker' and len(pl.zones.hand) <= 2) or (d.name == 'Breakneck Mech' and any(isMech(s, u) for u in unitsOf(s, p)))
                                      or (d.name == 'Direwing' and any(inc(cd(s, u).tags or [], 'Dragon') for u in unitsOf(s, p)))
                                      or (d.name == 'Towering Pairofant' and any((s.diedT or _EMPTY).get(q) == s.turn for q in SEATS))
                                      or (d.name == 'Shadow Watcher' and (s.diedBegin or _EMPTY).get(p) == s.turn) or (d.name == 'Monch' and stunnedEnemy(s, p))
                                      or (d.name == 'Shadow Assassin' and any(cd(s, x).name == d.name for x in pl.zones.trash))
                                      or (d.name == 'Disposal Expert' and not any(u is not c for u in unitsOf(s, p)))):
        c.ex = False
    if d.name == 'Entrenched Boar' and c.ex and toBf is not None:
        c.ex = False
        c.noMove = s.turn
        log(s, 'Entrenched Boar arrive prêt mais ne peut pas se déplacer ce tour.')
    if d.type == 'Unit' and (s.rally or _EMPTY).get(p) == s.turn:
        buff(s, c)
    if (d.power or 0) >= 2:
        for u in [u for u in unitsOf(s, p) if cd(s, u).name == 'Yordle Explorer']:
            k2 = draw(s, p, 1)
            log(s, f'{seatName(s, p)} pioche {S(k2)} (Yordle Explorer).')
    if dfb:
        c.pop('dfb', None)
    if anyBf and toBf is not None:
        s.pop('anyBf', None)
        buff(s, c)
    deployAt = None
    if k.deploy and d.type == 'Gear':
        deployAt = a.to.bf if (_bfset(a.to) and idx(s.bfs, a.to.bf)) else a.bf if (a.bf is not None and idx(s.bfs, a.bf)) else None
        if deployAt is None:
            order = sorted_(list(range(len(s.bfs))), lambda x, y: ((s.bfs[y].ctrl == p) - (s.bfs[x].ctrl == p)) or (len(s.bfs[y].units[p]) - len(s.bfs[x].units[p])))
            deployAt = idx(order, 0)
    hc = huntAt(s, p, d, k, a, toBf)
    if hc is not None:
        ens(s.bfs[hc], 'hunt')[p] = s.turn
        if ai and not fromHidden and not opt.free:
            log(s, f"Hunters' Circle : {S(d.name)} coûte 1 énergie de moins.")
    (bgear(s.bfs[deployAt], p) if deployAt is not None else s.bfs[toBf].units[p] if (toBf is not None and d.type == 'Unit') else pl.zones.base).append(c)
    log(s, f'✦ {seatName(s, p)} joue {S(d.name)}{how}.')
    if toBf is not None and d.type == 'Unit':
        sd0 = s.showdown
        arrive(s, toBf, p)
        if sd0 and sd0 is s.showdown and sd0.bf == toBf and _combatAt(s, toBf):  # rule 464.2.c.3.a: a unit arriving mid-combat joins it (Vi, Peacekeeper ambushed in attacks)
            trigger(s, c, 'attack' if s.showdown.att == p else 'defend', p, toBf)
    at_ = deployAt if deployAt is not None else toBf if (toBf is not None and d.type == 'Unit') else None
    if at_ is not None and idx(s.bfs, at_):
        ens(s, 'bfPlay')[p] = s.turn
        bfPlayed(s, at_, p, c, d)
    if s.showdown and s.showdown.last == p:
        s.showdown.focus = other(p)
    if d.type == 'Unit':
        for v in [u for b in s.bfs for u in b.units[other(p)] if cd(s, u).name == 'Vex, Apathetic']:
            if not auto(s, other(p)):
                log(s, f'↳ Vex, Apathetic : {S(d.name)} doit être étourdi et ne peut pas se déplacer ce tour (à appliquer à la main).')
                break
            c.st = True
            c.noMove = s.turn
            log(s, f'{S(d.name)} est étourdi et ne peut pas se déplacer ce tour (Vex, Apathetic).')
            break
    if d.type == 'Unit':
        for u in mineOnBoard(s, p):
            if u is not c:
                trigger(s, u, 'playUnit', p, None, O(ctxIid=c.iid))
    radiancePlay(s, p, c, d)
    if d.type == 'Unit' and (s.enterNext or _EMPTY).get(p) == s.turn:  # Sun Disc
        s.enterNext.pop(p, None)
        c.ex = False
    if d.type == 'Unit' and s.fanfare and s.fanfare.p == p and s.fanfare.turn == s.turn and s.fanfare.n > 0:
        s.fanfare.n -= 1
        k3 = draw(s, p, 1)
        log(s, f'{seatName(s, p)} pioche {S(k3)} (Fanfare).')
    if d.type == 'Unit' and s.namiNext and s.namiNext.p == p and s.namiNext.turn == s.turn:
        s.namiNext = None
        c.ex = False
        buff(s, c)
        log(s, f'{S(d.name)} est redressée et buffée (Nami, Headstrong).')
    if d.type == 'Gear':
        for u in [u for u in unitsOf(s, other(p)) if cd(s, u).name == 'Ravenbloom Prefect']:
            fxq(s).append(O(who='self', kind='may', text=f'Bannir Ravenbloom Prefect pour bannir {S(d.name)} ?', ai=(d.energy or 0) >= 3, fx=[O(who='self', kind='prefect')], by=other(p), card='Ravenbloom Prefect', src=u.iid, ctxIid=c.iid))
        for u in mineOnBoard(s, p):
            if u is not c and cd(s, u).type != 'Legend':
                trigger(s, u, 'playGear', p, bfIdx(s, u))
    if d.type == 'Unit':
        legendTrigger(s, p, 'playUnit', O(cost=d.energy or 0, mighty=hp(s, c) >= 5, iid=c.iid))
    if d.name == 'Fallen Feline':
        cnt = O()
        for x in s.players[other(p)].zones.trash:
            if cd(s, x).type == 'Spell':
                cnt[cd(s, x).name] = (cnt.get(cd(s, x).name) or 0) + 1
        c.feline = idx(sorted(cnt.keys(), key=lambda kk: -cnt[kk]), 0)
        if c.feline:
            log(s, f'{seatName(s, p)} nomme {c.feline} (Fallen Feline).')
    if d.name == 'The List':
        cnt = O()
        for u in unitsOf(s, other(p)) + s.players[other(p)].zones.legend + [x for x in s.players[other(p)].zones.hand if x.rev]:
            for tg_ in cd(s, u).tags or []:
                cnt[tg_] = (cnt.get(tg_) or 0) + 1
        c.listTag = idx(sorted(cnt.keys(), key=lambda kk: -cnt[kk]), 0)
        log(s, f'{seatName(s, p)} nomme le tag « {c.listTag} » (The List).' if c.listTag else 'The List : aucun tag à nommer.')
    if d.type == 'Gear':
        legendTrigger(s, p, 'playGear', O(cost=d.energy or 0, deploy=bool(_DEPLOY.search(d.text or '')), iid=c.iid))
    if d.type == 'Unit' and legendOf(s, p) and cd(s, legendOf(s, p)).name == 'Master Yi, Wuju Master' and (pl.xp or 0) >= 11:
        c.ex = False
    if fromHidden:
        legendTrigger(s, p, 'playHidden')
        unitsEv(s, p, 'playHidden', O(), lambda u: u is not c)
    if opt.fx or fromHidden or f.zone == 'champion' or flow:
        legendTrigger(s, p, 'playNotHand')
    if d.type == 'Unit' and toBf is not None and s.bfs[toBf].ctrl == p and legendOf(s, p) and cd(s, legendOf(s, p)).name == 'Riven, The Exile':
        c.ex = False
    bfAt = deployAt if deployAt is not None else toBf if (toBf is not None and (d.type == 'Unit' or fromHidden)) else None
    if deployAt is not None:
        log(s, f"{S(d.name)} est déployé sur {name(s, s.bfs[deployAt].card) if s.bfs[deployAt].card else 'un champ de bataille'}.")
    fx = R.playFx(d, O(legion=legion, xp=pl.xp or 0, hand=f.zone == 'hand'))
    if altUse and altUse.kind == 'discard':
        fx = [O(who='self', kind='discard', n=1)] + fx
    if deployAt is not None:
        fx = fx + list(((R.DEPLOY_FX.get(d.name) or _EMPTY).get('play')) or [])

    def visOther(o):
        if o is c:
            return False
        t = cd(s, o).text or ''
        m = _VISION_TAG.search(t)
        return bool(_VISION_ALL.search(t)) or bool(m and inc(d.tags or [], m.group(1)))
    if d.type == 'Unit' and not _VISION.search(d.text or '') and any(visOther(o) for o in mineOnBoard(s, p)):
        fx = [O(who='self', kind='predict', n=1)] + fx
    if d.type == 'Unit' and R.kw(d.text).weaponmaster:
        fx = fx + [O(who='self', kind='may', text='Équiper un de vos équipements à cette unité (Weaponmaster) ?', cond='hasGear', fx=[O(who='self', kind='equipBest')])]
    if k.quickDraw and d.type == 'Gear':
        fx = [O(kind='target', op='attach', side='friendly', where='any', who='self')] + fx
    ens(s, 'fxPre')[c.iid] = list(a.targets or [])
    if len(a.targets or []):
        ens(s, 'fxDeclared')[c.iid] = True
    if askAccel and c.ex:
        fx = [O(who='self', kind='may', text=f'Payer Accelerate ({costText(askAccel)}) pour que {S(d.name)} arrive prêt ?', pay=askAccel, fx=[O(who='self', kind='accelReady')])] + fx
    extra = O(hidBf=toBf) if fromHidden else O()
    s.fxQueue = (s.fxQueue or []) + [mg(e, O(n=show.m if (show and e.n == 'showMight') else show.p if (show and e.n == 'showPower') else e.n, by=p, card=d.name, src=c.iid, bfAt=bfAt,
                                               preBf=a.bf, fromHidden=fromHidden), extra, O(legion=legion, paidExtra=paidExtra, showOff=bool(show))) for e in fx]
    runFx(s)
    return None


def petInTrash(s, p):  # Undying Loyalty
    return any(cd(s, x).type == 'Unit' and (cd(s, x).energy or 0) <= 2 and (cd(s, x).power or 0) <= 1 and any(inc(R.PETS, t) for t in (cd(s, x).tags or [])) for x in s.players[p].zones.trash)


def altPayable(s, p, alt, c):  # can p pay this additional cost now?
    return (((s.players[p].xp or 0) >= alt.xp) if alt.kind == 'xp' else any(x is not c for x in s.players[p].zones.hand) if alt.kind == 'discard' else petInTrash(s, p) if alt.kind == 'pet' else
            any(not u.ex for u in unitsOf(s, p)) if alt.kind == 'exhaust' else
            any(cd(s, u).type == 'Unit' and hp(s, u) >= 5 for u in unitsOf(s, p)) if alt.kind == 'killMighty' else
            len(sacList(s, p, alt, c)) > 0 if alt.kind == 'sac' else any((u.buff or 0) > 0 for u in unitsOf(s, p)))


def mustBlocked(s, p, c):
    """AI: a mandatory additional cost that nothing can pay (Sacrifice without a [Mighty] unit): the card is unplayable."""
    alt = R.altCost(cd(s, c).text)
    return bool(alt and alt.must and not altPayable(s, p, alt, c))


def sacList(s, p, alt, c, ids=None):
    """what can pay "kill / return one of your cards", the least valuable first; ids: the player's choice"""
    def v(x):
        return (0 if isToken(s, x) else 1 + (cd(s, x).energy or 0) + (cd(s, x).power or 0)) + (2 if x.att else 0) + (hp(s, x) / 10 if cd(s, x).type == 'Unit' else 0)
    us = [] if alt.what == 'gear' else [u for u in unitsOf(s, p) if cd(s, u).type == 'Unit']
    gs = [] if alt.what == 'unit' else [g for g in s.players[p].zones.base if cd(s, g).type == 'Gear']
    all_ = sorted([x for x in us + gs if x is not c and (not alt.tags or any(inc(alt.tags, t) for t in (cd(s, x).tags or [])))], key=v)
    mine = [x for x in all_ if inc(ids, x.iid)] if _isarr(ids) else []
    return mine or all_


def sacCost(s, alt, xs, cost, dropP):
    if alt.by:
        return O(cost, e=max(0, cost.e - (cd(s, xs[0]).energy or 0)), p=dropP(cost.p, 'Order', cd(s, xs[0]).power or 0))
    if alt.pDisc:
        return O(cost, p=dropP(cost.p, alt.pDisc[0].upper() + alt.pDisc[1:], len(xs)))
    return O(cost, e=max(0, cost.e - alt.disc))


def altWorth(s, p, a, alt, sacs, pl):
    """optional costs that buy an effect, not a discount: does the AI pay them?"""
    if alt.disc or alt.by or alt.pDisc or alt.free:
        return False
    if alt.kind == 'xp':
        return True
    if alt.kind == 'sac':
        return bool(sacs) and isToken(s, sacs[0]) and len(unitsOf(s, other(p))) > 0
    t = find(s, a.targets[0]) if (alt.kind == 'discard' and _isarr(a.targets) and len(a.targets)) else None
    if not t or cd(s, t.c).type != 'Unit':
        return False
    left = lethal(s, t.c) - (t.c.dmg or 0)
    return 3 < left <= 5 and len(pl.zones.hand) >= 3


def altPay(s, p, c, d, alt, sacs=(), pay=None):
    if alt.kind == 'sac':
        for x in sacs:
            f = find(s, x.iid)
            if not f:
                continue
            log(s, f"{seatName(s, p)} {'détruit' if alt.how == 'kill' else 'reprend en main'} {name(s, x)} (coût additionnel de {S(d.name)}).")
            if alt.how == 'kill':
                kill(s, f)
            else:
                splice(f.arr, index_of(f.arr, x), 1)
                detach(s, x)
                x.update(ex=False, dmg=0, buff=0, tb=0, ta=0, ts=0, tt=False, st=False, emp=False, att=None)
                if not isToken(s, x):
                    s.players[x.owner].zones.hand.append(x)
            syncCtrl(s)
    if alt.kind == 'discard' and d.type == 'Spell':
        h = s.players[p].zones.hand
        mine = [x for x in h if x is not c]
        x = ffind(mine, lambda x: _isarr(pay) and inc(pay, x.iid)) or sorted(mine, key=lambda x: cd(s, x).energy or 0)[0]
        splice(h, index_of(h, x), 1)
        toTrash(s, x)
        log(s, f'{seatName(s, p)} défausse {name(s, x)} (coût additionnel de {S(d.name)}).')
        discarded(s, p, [x])
    us = [u for u in unitsOf(s, p) if u is not c]
    if alt.kind == 'xp':
        s.players[p].xp = max(0, (s.players[p].xp or 0) - alt.xp)
        log(s, f'{seatName(s, p)} dépense {S(alt.xp)} XP (coût additionnel de {S(d.name)}).')
    if alt.kind == 'exhaust':
        u = idx(sorted_([u for u in us if not u.ex], lambda x, y: ((bfOf(s, x) >= 0) - (bfOf(s, y) >= 0)) or (hp(s, x) - hp(s, y))), 0)
        if u:
            u.ex = True
            log(s, f'{seatName(s, p)} épuise {name(s, u)} (coût additionnel de {S(d.name)}).')
    if alt.kind == 'killMighty':
        u = idx(sorted_([u for u in us if cd(s, u).type == 'Unit' and hp(s, u) >= 5], hp_asc(s)), 0)
        if u:
            log(s, f'{seatName(s, p)} tue {name(s, u)} (coût additionnel de {S(d.name)}).')
            kill(s, find(s, u.iid))
            syncCtrl(s)
    if alt.kind in ('buff', 'buffs'):
        dom = alt.pDisc[0].upper() + alt.pDisc[1:] if alt.pDisc else None
        n = 1 if alt.kind == 'buff' else len([x for x in R.cardCost(d).p if x and inc(x, dom)])
        for u in sorted_([u for u in us if (u.buff or 0) > 0], hp_asc(s))[:n]:
            u.buff = 0
            log(s, f'{seatName(s, p)} dépense le buff de {name(s, u)} (coût additionnel de {S(d.name)}).')
            buffSpent(s, p, 1)


def spellCostMod(s, p, d, a, cost):
    if d.type != 'Spell':
        return cost

    def less(c, n=1):
        x = O(c, p=list(c.p))
        for i in range(n):
            x = O(x, e=x.e - 1) if x.e > 0 else O(x, p=x.p[1:])
        return x

    ap = len([u for b in s.bfs for u in b.units[p] if cd(s, u).name == 'Eager Apprentice'])  # "reduced by 1, to a minimum of 1"
    if ap and cost.e > 1:
        cost = O(cost, e=max(1, cost.e - ap))

    def irelia(i_):
        f = find(s, i_)
        return f and f.p == p and cd(s, f.c).name == 'Irelia, Graceful'
    if any(irelia(i_) for i_ in (a.targets or [])):
        cost = less(cost)
    sd = s.showdown

    def vex(q):
        return sd and idx(s.bfs, sd.bf) and any(cd(s, u).name == 'Vex, Cheerless' for u in s.bfs[sd.bf].units[q])
    if vex(p):
        tot = cost.e + len(cost.p)
        if tot > 1:
            cost = O(cost, e=max(0, cost.e - 1), p=cost.p[1:] if tot - (1 if cost.e > 0 else 0) > 1 else cost.p)
    if vex(other(p)):
        cost = O(cost, e=cost.e + 1, p=cost.p + [None])
    for g in [g for g in s.players[other(p)].zones.base if cd(s, g).name == 'Helm of Suppression']:
        cost = O(cost, e=cost.e + 1, p=cost.p + [None] if g.emp else cost.p)
    if any(u.emp and cd(s, u).name == 'Applied Researchers' for u in unitsOf(s, p)):
        tot = cost.e + len(cost.p)
        if tot > 1:
            cost = less(cost, min(2, tot - 1))
    return cost


ACT = {}


def act_(*types):
    def deco(fn):
        for t in types:
            ACT[t] = fn
        return fn
    return deco


def act(s, a, who):
    W = seatName(s, who)
    fn = ACT.get(a.type)
    if fn is None:
        return _act_default(s, a, who, W)
    return fn(s, a, who, W)


def _n1(x):
    """Math.floor(Number(x)) || 1"""
    v = num(x)
    if isinstance(v, float):
        if v != v:
            return 1
        if math.isinf(v):
            return v
        v = math.floor(v)
    return v or 1


def _isint(x):
    return (isinstance(x, int) and not isinstance(x, bool)) or (isinstance(x, float) and x == x and not math.isinf(x) and x.is_integer())


@act_('move')
def _act_move(s, a, who, W):
    f = find(s, a.iid)
    if not f or f.isBf:
        return 'carte introuvable'
    dest = target(s, a.to)
    if dest is None:
        return 'zone invalide'
    c = f.c
    toZone = 'bf' if a.to.bf is not None else a.to.zone
    ty = cd(s, c).type
    runeZ = ['runes', 'runeDeck']
    if f.zone == 'legend':
        return 'Action impossible : la légende reste dans sa zone.'
    if toZone == 'legend':
        return 'Action impossible : seule la légende va dans la zone de légende.'
    if toZone in runeZ and ty != 'Rune':
        return 'Action impossible : seules les runes vont dans la réserve de runes et le deck de runes.'
    if ty == 'Rune' and toZone not in runeZ:
        return 'Action impossible : une rune ne va que dans la réserve de runes ou le deck de runes.'
    boardMove = f.zone in ('base', 'bf') and toZone in ('base', 'bf') and not (f.zone == toZone and f.bf == a.to.bf)
    if boardMove and not a.free and cd(s, c).type == 'Unit':
        why = 'ce n’est pas votre unité' if f.p != who else \
            'les déplacements se font pendant votre tour' if s.active != who else \
            f'{name(s, c)} ne peut pas se déplacer ce tour' if c.noMove == s.turn else \
            f'{name(s, c)} est épuisé (un déplacement épuise l’unité, il faut qu’elle soit redressée)' if c.ex else \
            f'{name(s, c)} ne peut pas aller d’un champ de bataille à un autre sans [Ganking]' if (f.zone == 'bf' and toZone == 'bf' and not kwOf(s, c).ganking and bfName(s, a.to.bf) != 'Baron Pit' and bfName(s, f.bf) != 'Windswept Hillock') else \
            'Vilemaw’s Lair : les unités ne peuvent pas en revenir à la base' if (f.zone == 'bf' and toZone == 'base' and bfName(s, f.bf) == "Vilemaw's Lair") else \
            'Determined Sentry ne peut pas aller à la base' if (toZone == 'base' and cd(s, c).name == 'Determined Sentry') else \
            'Minotaur Reckoner : les unités ne peuvent pas aller à la base' if (f.zone == 'bf' and toZone == 'base' and any(onBoardNamed(s, q, 'Minotaur Reckoner') for q in SEATS)) else None
        sd = s.showdown
        why2 = why or ('un affrontement est en cours (passez ou résolvez-le d’abord)' if (sd and not (sd.fresh and sd.att == who and toZone == 'bf' and a.to.bf == sd.bf)) else None)
        if why2:
            return f'Déplacement impossible : {why2}. (Maj + glisser pour forcer)'
        inv = len([u for u in s.bfs[a.to.bf].units[other(who)] if cd(s, u).name == 'Mageseeker Investigator']) if (toZone == 'bf' and sd and sd.bf == a.to.bf) else 0
        if inv and not auto(s, who):
            log(s, f'↳ Mageseeker Investigator : {W} paie {inv} puissance pour cette unité de plus (à la main).')
        elif inv and not pay(s, who, O(e=0, p=[None] * inv)):
            return f'Mageseeker Investigator : il faut payer {inv} puissance pour chaque unité après la première.'
        if toZone == 'bf' and any(cd(s, g).name == 'Gravity Field' for g in gearAt(s, a.to.bf, other(who))):
            if not auto(s, who):
                log(s, f'↳ Gravity Field : {W} paie 1 énergie et 1 puissance pour ce déplacement (à la main).')
            elif not pay(s, who, O(e=1, p=[None])):
                return 'Gravity Field : il faut payer 1 énergie et 1 puissance pour aller sur ce champ de bataille.'
    splice(f.arr, f.i, 1)
    if f.zone == 'chain':
        c.pop('cb', None)
        if not len(s.chain) and s.showdown:
            s.showdown.focus = other(s.showdown.last or who)
            s.showdown.passes = 0
    if isToken(s, c) and toZone not in ('base', 'bf'):
        log(s, f'Le jeton {name(s, c)} quitte le jeu.')
        detach(s, c)
        syncCtrl(s)
        return None
    if toZone in ('hand', 'main', 'runeDeck', 'trash', 'banish'):
        detach(s, c)
        c.update(ex=False, dmg=0, buff=0, tb=0, st=False, emp=False)
    if boardMove and not a.noExhaust and cd(s, c).type == 'Unit':
        c.ex = True
    if cd(s, c).type == 'Gear' and c.att and boardMove:
        c.att = None
    if toZone != 'hand':
        c.rev = False
    if toZone in HIDDEN_ZONES or toZone == 'hand':
        c.fd = False
    if a.fd is not None:
        c.fd = truthy(a.fd)
    i = len(dest) if a.pos == 'bottom' else 0 if a.pos == 'top' else max(0, min(int(a.index), len(dest))) if _isint(a.index) else len(dest)
    dest.insert(i, c)
    if a.to.bf is not None:
        where = f"le champ de bataille « {name(s, s.bfs[a.to.bf].card) if s.bfs[a.to.bf].card else S(a.to.bf + 1)} »"
    else:
        where = S(ZLABEL.get(toZone)) + (f' de {seatName(s, a.to.p)}' if a.to.p != who else '')
    hidden = (f.zone in ('hand', 'hidden') or f.zone in HIDDEN_ZONES) and (toZone == 'hand' or toZone in HIDDEN_ZONES or c.fd)
    if not (f.zone == toZone and f.p == (a.to.p or a.to.side) and f.bf == a.to.bf):
        log(s, f"{W} déplace {'une carte' if hidden else name(s, c)} vers {where}{' (dessous)' if a.pos == 'bottom' else ''}.")
    if f.zone in ('hand', 'main', 'champion', 'trash', 'banish', 'hidden') and toZone in ('base', 'bf') and cd(s, c).type == 'Unit' and not R.entersReady(cd(s, c)):
        c.ex = True
    syncCtrl(s)
    sd0 = s.showdown
    if a.to.bf is not None and f.bf != a.to.bf and cd(s, c).type == 'Unit':
        arrive(s, a.to.bf, a.to.side, a.quiet)
    if boardMove and cd(s, c).type == 'Unit':
        if f.zone == 'bf':
            leftBf(s, c, f.bf)
        tb_ = a.to.bf if a.to.bf is not None else None
        trigger(s, c, 'move', f.p, tb_)
        if c.moves and c.moves.turn == s.turn:
            mv = c.moves
        else:
            mv = c.moves = O(turn=s.turn, n=0)
        mv.n += 1
        if mv.n <= 3:
            trigger(s, c, 'move' + S(mv.n), f.p, tb_)
        trigger(s, c, 'moveFrom', f.p, f.bf if f.zone == 'bf' else None)
        frm = s.bfs[f.bf].units[f.p] if f.zone == 'bf' else s.players[f.p].zones.base
        dst = a.to.bf if a.to.bf is not None else 'base'
        for u in [u for u in frm if u is not c and cd(s, u).name == 'Stealthy Pursuer']:
            fxq(s).append(O(who='self', kind='may', text=f'Déplacer Stealthy Pursuer avec {name(s, c)} ?', fx=[O(who='self', kind='followMove', loc=dst)], by=f.p, card='Stealthy Pursuer', src=u.iid))
        if a.to.bf is not None and f.p:
            unitsEv(s, other(f.p), 'oppMoves', O(), lambda u: bfOf(s, u) != a.to.bf)
        if sd0 and sd0 is s.showdown and sd0.bf == a.to.bf and _combatAt(s, a.to.bf):  # joins the combat (rule 464.2.c.3.a), even after the first movers
            trigger(s, c, 'attack' if sd0.att == f.p else 'defend', f.p, a.to.bf)
        if not s.fxRun and s.fxQueue and len(s.fxQueue):
            runFx(s)
    return None


@act_('play')
def _act_play(s, a, who, W):
    return playCard(s, who, a)


@act_('chainPass')
def _act_chainPass(s, a, who, W):
    top = s.chain[-1] if s.chain else None
    if not top:
        return 'La pile est vide'
    if top.cb.by == who:
        return 'C’est votre propre carte'
    top.cb.seen = True
    if auto(s, who):
        log(s, f'{seatName(s, who)} ne réagit pas à {name(s, top)}.')
    else:
        return resolveTop(s)
    return None


@act_('chainResolve')
def _act_chainResolve(s, a, who, W):
    top = s.chain[-1] if s.chain else None
    if not top:
        return 'La pile est vide'
    if top.cb.by != who:
        return 'Ce sort n’est pas le vôtre : laissez-le résoudre (ou répondez).'
    if not top.cb.seen and auto(s, other(who)):
        return f'{seatName(s, other(who))} réfléchit à une réponse…'
    if a.apply is False:
        top.cb.apply = False
    return resolveTop(s)


@act_('pass')
def _act_pass(s, a, who, W):
    sd = s.showdown
    if not sd:
        return 'Pas d’affrontement en cours'
    if s.chain and len(s.chain):
        return 'Résolvez d’abord la pile'
    if sd.focus != who:
        return f'C’est à {seatName(s, sd.focus)} d’agir'
    sd.passes = (sd.passes or 0) + 1
    sd.fresh = False
    log(s, f'{seatName(s, who)} passe.')
    if sd.passes >= 2:
        closeShowdown(s)
        return None
    sd.focus = other(who)
    return None


def _topN(s, who, a):
    n = max(1, min(10, _n1(a.n)))
    return n, s.players[who].zones.main[:n] if not isinstance(n, float) else s.players[who].zones.main[:]


@act_('revealTop')
def _act_revealTop(s, a, who, W):
    if s.pending:
        return 'Un choix est déjà en attente.'
    n, top = _topN(s, who, a)
    if not len(top):
        return 'Votre deck est vide.'
    showCards(s, who, top, 'Révélation')
    what = f'les {len(top)} cartes' if len(top) > 1 else 'la carte'
    log(s, f"{W} révèle {what} du dessus de son deck : {', '.join(name(s, c) for c in top)}.")
    s.pending = O(kind='predict', to=who, n=len(top), by=who, card='Révélation', cards=[c.iid for c in top])
    return None


@act_('look')
def _act_look(s, a, who, W):
    if s.pending:
        return 'Un choix est déjà en attente.'
    n, top = _topN(s, who, a)
    if not len(top):
        return 'Votre deck est vide.'
    s.pending = O(kind='predict', to=who, n=len(top), by=who, card='Prédiction', cards=[c.iid for c in top])
    what = f'les {len(top)} cartes' if len(top) > 1 else 'la carte'
    log(s, f'{W} regarde {what} du dessus de son deck.')
    return None


@act_('hide')
def _act_hide(s, a, who, W):
    f = find(s, a.iid)
    bf = idx(s.bfs, a.bf) if _isint(a.bf) else None
    if not f or f.zone not in ('hand', 'champion') or f.p != who:
        return 'carte introuvable'
    d = cd(s, f.c)
    if not R.kw(d.text).hidden:
        return f'{S(d.name)} n’a pas [Hidden]'
    if s.active != who:
        return 'On cache une carte pendant son tour.'
    if bf and bf.ctrl != who and not auto(s, who) and len(bf.units[who]) and not len(bf.units[other(who)]):
        bf.ctrl = who
        log(s, f"{W} contrôle {name(s, bf.card) if bf.card else 'le champ de bataille'}.")
    if not bf or bf.ctrl != who:
        return 'Il faut contrôler ce champ de bataille (y avoir vos unités) pour y cacher une carte.'
    if bf.hidden is None:
        bf.hidden = []
    lim = (2 if bfName(s, a.bf) == 'Bandle Tree' else 1) + (1 if any(cd(s, g).name == 'Bushwhack Trap' for g in gearAt(s, a.bf, who)) else 0)
    if len(bf.hidden) >= lim:
        return 'Bandle Tree : deux cartes cachées au plus.' if bfName(s, a.bf) == 'Bandle Tree' else 'Il y a déjà une carte cachée sur ce champ de bataille.'
    freeHide = s.freeHide and s.freeHide.p == who and s.freeHide.turn == s.turn
    teemo = legendOf(s, who) and cd(s, legendOf(s, who)).name == 'Teemo, Swift Scout'
    if auto(s, who) and not freeHide and not (teemo and pay(s, who, O(e=1, p=[]))) and not pay(s, who, O(e=0, p=[None])):
        return 'Cacher coûte 1 puissance (n’importe quel domaine) : recyclez une rune.'
    splice(f.arr, f.i, 1)
    f.c.update(fd=True, ex=False, hidT=s.turn, owner=f.c.owner)
    bf.hidden.append(f.c)
    log(s, f"{W} cache une carte face cachée sur {name(s, bf.card) if bf.card else 'un champ de bataille'} (jouable gratuitement dès le tour suivant).")
    bfTrigger(s, a.bf, 'hide', who)
    unitsEv(s, who, 'hide')
    return None


@act_('equip')
def _act_equip(s, a, who, W):
    g = find(s, a.iid)
    u = find(s, a.unit)
    if not g or not u or g.zone != 'base' or g.p != who or cd(s, g.c).type != 'Gear':  # Weaponmaster units mention [Equip] too
        return 'équipement introuvable'
    if u.zone not in ('base', 'bf') or u.p != who or cd(s, u.c).type != 'Unit':
        return 'Choisissez une de vos unités'
    cost = R.kwCost(cd(s, g.c).text, 'Equip') or O(e=0, p=[])
    if cd(s, g.c).name == 'Hextech Gauntlets':
        cost = O(cost, e=max(0, cost.e - hp(s, u.c)))
    err = kwPay(s, who, g.c, 'Equip', cost, a.pay)
    if err:
        return err
    if (find(s, a.unit) or _EMPTY).get('zone') not in ('base', 'bf'):
        return None
    if cost.e:  # [Equip] is an activated ability too (Nasus, Curator of the Sands)
        legendTrigger(s, who, 'activate', O(cost=cost.e))
    g.c.att = u.c.iid
    attached(s, who, g.c, u.c)
    trigger(s, u.c, 'attach', who, bfIdx(s, u.c))
    log(s, f'{W} équipe {name(s, u.c)} de {name(s, g.c)} (+{S(cd(s, g.c).might or 0)} force).')
    return None


def _num0(x):
    """Number(x) || 0"""
    v = num(x)
    return 0 if (v != v or not v) else v


def _spl(arr, c):
    """arr.splice(arr.indexOf(c), 1) (removes the last card when c is absent, like JS)."""
    return splice(arr, index_of(arr, c), 1)


_AB_E = jre(r':rb_energy_(\d+):', 'g')
_AB_R = jre(r':rb_rune_rainbow:', 'g')
_AB_D = jre(r':rb_rune_(\w+):', 'g')
_AB_M = jre(r':rb_might:', 'g')
_REVEAL = jre(r'reveal', 'i')


@act_('activate')
def _act_activate(s, a, who, W):
    f = find(s, a.iid)
    if not f or f.zone not in ('base', 'bf', 'legend') or f.p != who:
        return 'carte introuvable'
    d = cd(s, f.c)
    ab = idx(R.abilities(d), a.k or 0)
    pl = s.players[who]
    if not ab:
        return f'{S(d.name)} n’a pas de capacité à activer'
    if f.c.ex and not ab.noEx:
        return f'{S(d.name)} est épuisé : redressez-le d’abord.'
    if ab.payOther == 'discard1' and not len(pl.zones.hand):
        return 'Il faut une carte en main à défausser.'
    key = S(f.c.iid) + '@' + S(ab.i)
    if ab.once and (s.abUsed or _EMPTY).get(key) == s.turn:
        return f'{S(d.name)} : une seule fois par tour.'
    if ab.payOther == 'recycle1' and not len(pl.zones.trash):
        return 'Il faut une carte dans votre défausse à recycler.'
    if ab.level and (pl.xp or 0) < ab.level:
        return f'Capacité disponible à partir de {S(ab.level)} XP.'
    if ab.spendBuff and not (f.c.buff or 0) > 0:
        return f'{S(d.name)} n’a pas de buff à dépenser.'
    blk = abilityBlocked(s, who, f.c, ab)
    if blk:
        return blk
    abCost = abilityCost(s, who, ab)
    pilt = d.type == 'Gear' and abCost.e > 0 and ctrlNamed(s, who, 'Piltovan Forge') and (s.pilt or _EMPTY).get(who) != s.turn
    if pilt:
        abCost = O(abCost, e=abCost.e - 1)
    busy = (s.chain and len(s.chain)) or s.showdown
    if s.chain and len(s.chain) and not ab.reaction:
        return 'Seules les capacités [Reaction] répondent à la pile.'
    if not ab.reaction and not (ab.action and (who == s.active or s.showdown)) and (who != s.active or busy):
        return 'Cette capacité s’active pendant votre tour, hors affrontement.'
    if auto(s, who):
        if ab.xp and (pl.xp or 0) < ab.xp:
            return f'Il faut {S(ab.xp)} XP.'
        if (abCost.e or len(abCost.p)) and not withPool(s, who, ['unit'] if d.type == 'Unit' else ['gear'] if d.type == 'Gear' else [], lambda: pay(s, who, abCost)):
            return f'Pas assez de runes ({costText(abCost)}).'
    elif abCost.e or len(abCost.p):
        poolPay(s, who, abCost)
    if pilt:
        ens(s, 'pilt')[who] = s.turn
        log(s, f'Piltovan Forge : la capacité de {S(d.name)} coûte 1 énergie de moins.')
    if ab.xp:
        pl.xp = max(0, (pl.xp or 0) - ab.xp)
    if not ab.noEx:
        f.c.ex = True
    else:
        ens(s, 'abUsed')[key] = s.turn
    if ab.disemp:
        f.c.emp = False
    if ab.spendBuff:
        f.c.buff = 0
        log(s, f'{W} dépense le buff de {name(s, f.c)}.')
        buffSpent(s, who, 1)
    if ab.once:
        ens(s, 'abUsed')[key] = s.turn
    if d.type == 'Gear':
        for u in [u for u in unitsOf(s, who) if cd(s, u).name == 'Prize of Progress']:
            u.tb = (u.tb or 0) + 1
            log(s, f'{name(s, u)} gagne +1 force ce tour.')
    if ab.payOther == 'recycle1':
        pl.zones.main.append(pl.zones.trash.pop())
        log(s, f'{W} recycle 1 carte de sa défausse (coût de {S(d.name)}).')
        recycled(s, who, 1)
    if abCost.e:
        legendTrigger(s, who, 'activate', O(cost=abCost.e))
    txt = _AB_M.sub('force', _AB_D.sub(r'1 puissance \1', _AB_R.sub('1 puissance au choix', _AB_E.sub(r'\1 énergie', ab.text))))
    log(s, f'⚡ {W} active {S(d.name)} : {txt}')
    tg = [i_ for i_ in (a.targets if _isarr(a.targets) else []) if isinstance(i_, str) and find(s, i_)]
    ens(s, 'fxPre')[f.c.iid] = tg
    if len(tg):
        ens(s, 'fxDeclared')[f.c.iid] = True
    q = (s.fxQueue or []) + ([O(who='self', kind='discard', n=1)] if ab.payOther == 'discard1' else []) + list(ab.fx)
    s.fxQueue = [e if e.by else O(e, by=who, card=d.name, src=f.c.iid, bfAt=f.bf if f.zone == 'bf' else None, preBf=a.bf) for e in q]
    if ab.kill:
        kill(s, f)
        syncCtrl(s)
    runFx(s)
    return None


@act_('unequip')
def _act_unequip(s, a, who, W):
    g = find(s, a.iid)
    if not g:
        return 'carte introuvable'
    g.c.att = None
    log(s, f'{W} détache {name(s, g.c)}.')
    return None


@act_('bfAbility')
def _act_bfAbility(s, a, who, W):
    b = idx(s.bfs, a.bf)
    if not b or not b.card:
        return 'champ de bataille inconnu'
    n = bfName(s, a.bf)
    if who != s.active or (s.chain and len(s.chain)) or s.showdown:
        return 'Cette capacité s’utilise pendant votre tour, hors pile et affrontement.'
    if n == 'Black Market':
        u = ens(b, 'used')
        if u.get(who) == s.turn:
            return 'Black Market : une fois par tour.'
        if not charge(s, who, O(e=0, p=[None, None])):
            return 'Black Market : il faut 2 puissance (au choix).'
        u[who] = s.turn
        k = draw(s, who, 1)
        log(s, f'{W} utilise Black Market (2 puissance) : pioche {S(k)}.')
        return None
    if n == 'Gardens of Becoming':
        f = find(s, a.iid)
        if not f or f.zone != 'bf' or f.bf != a.bf or f.p != who or cd(s, f.c).type != 'Unit':
            return 'Choisissez une de vos unités sur Gardens of Becoming.'
        if f.c.ex:
            return f'{name(s, f.c)} est épuisé.'
        f.c.ex = True
        s.players[who].xp = (s.players[who].xp or 0) + 1
        log(s, f'{name(s, f.c)} s’épuise : {W} gagne 1 XP (Gardens of Becoming).')
        return None
    if n == 'Forge of the Fluft':
        if b.ctrl != who:
            return 'Il faut contrôler Forge of the Fluft.'
        L = legendOf(s, who)
        if not L or L.ex:
            return 'Votre légende doit être prête.'
        if not any(cd(s, g).type == 'Gear' and _EQUIP.search(cd(s, g).text or '') for g in s.players[who].zones.base):
            return 'Aucun équipement à attacher.'
        if not len(unitsOf(s, who)):
            return 'Aucune unité à équiper.'
        L.ex = True
        log(s, f'{W} épuise sa légende (Forge of the Fluft) : un équipement est attaché à une de ses unités.')
        s.fxQueue = [O(who='self', kind='target', op='mark', side='friendly', by=who, card='Forge of the Fluft', src=b.card.iid, bfAt=a.bf),
                     O(who='self', kind='equipBest', free=True, useMark=True, by=who, card='Forge of the Fluft')] + (s.fxQueue or [])
        runFx(s)
        return None
    return 'Ce champ de bataille n’a pas de capacité à utiliser.'


@act_('empower')
def _act_empower(s, a, who, W):
    f = find(s, a.iid)
    if not f:
        return 'carte introuvable'
    kayle = cd(s, f.c).name == 'Kayle, Justified' and f.c.emp and (f.c.empN or 1) < 3
    if f.c.emp and not kayle:
        f.c.emp = False
        f.c.empN = 0
        log(s, f'{name(s, f.c)} n’est plus Empowered.')
        return None
    cost = empCost(s, who, f)
    err = kwPay(s, who, f.c, 'Empower', cost, a.pay)
    if err:
        return err
    if cost.e:  # [Empower] is an activated ability: Nasus, Curator of the Sands sees its Energy cost (Steel Paws, 7)
        legendTrigger(s, who, 'activate', O(cost=cost.e))
    if kayle:
        f.c.empN = (f.c.empN or 1) + 1
        log(s, f'{W} rend {name(s, f.c)} Empowered une fois de plus ({S(f.c.empN)} fois).')
        return None
    log(s, f'{W} rend {name(s, f.c)} Empowered.')
    empower(s, who, f.c)
    if f.zone != 'legend':
        legendTrigger(s, who, 'empowerOther')
    return None


@act_('dominus')
def _act_dominus(s, a, who, W):
    f = find(s, a.iid)
    if not f or f.p != who or f.c.dom != s.turn or f.zone not in ('base', 'bf'):
        return 'Cette unité n’a pas la capacité de Dominus ce tour'
    if who != s.active or (s.chain and len(s.chain)) or s.showdown:
        return 'Cette capacité s’active pendant votre tour, hors affrontement.'
    if not f.c.ex:
        return f'{name(s, f.c)} est déjà prêt.'
    if not charge(s, who, O(e=0, p=[None, None])):
        return 'Pas assez de runes (2 puissance).'
    f.c.ex = False
    log(s, f'{W} paie 2 puissance : {name(s, f.c)} se redresse (Dominus).')
    return None


@act_('gold')
def _act_gold(s, a, who, W):
    f = find(s, a.iid)
    if not f or f.p != who or name(s, f.c) != 'Gold':
        return 'jeton Gold introuvable'
    if f.c.ex:
        return 'Ce Gold est épuisé'
    splice(f.arr, f.i, 1)
    pl = s.players[who]
    if not pl.pool:
        pl.pool = new_pool()
    pl.pool.p.append('any')
    if legendOf(s, who) and cd(s, legendOf(s, who)).name == 'Renata Glasc, Chem-Baroness' and pl.score >= s.winScore - 3:
        pl.pool.e += 1
        log(s, 'Renata : le Gold ajoute aussi 1 énergie.')
    log(s, f'{W} utilise un Gold : +1 puissance (n’importe quel domaine) en réserve.')
    return None


@act_('resolve')
def _act_resolve(s, a, who, W):
    q = s.pending
    if not q:
        return 'Rien à résoudre'
    if who != q.to:
        return f'C’est à {seatName(s, q.to)} de choisir'
    ids = uniq(a.iids or [])
    if q.kind == 'pick':
        if len(ids) > 1 or any(not inc(q.cards, i_) for i_ in ids):
            return 'Choisissez une des cartes proposées'
        e = q.fx
        z = s.players[q.to].zones
        W2 = seatName(s, q.to)
        if e.must and not len(ids):
            return 'Choisissez une carte'
        s.pending = None
        fr = e.get('from')
        src = s.players[other(q.to)].zones.hand if fr == 'oppHand' else s.players[other(q.to)].zones.trash if (fr == 'oppTrash' or (fr == 'anyTrash' and not any(x.iid == ids[0] for x in z.trash))) else z.main if fr == 'top' else \
            z.hand if fr == 'hand' else z.banish if fr == 'banish' else z.trash
        c = ffind(src, lambda x: x.iid == ids[0]) if (len(ids) and ids[0]) else None

        def recycle(keep):
            if fr != 'top':
                return
            rest = [x for x in z.main if inc(q.top, x.iid) and x is not keep]
            z.main = [x for x in z.main if not inc(rest, x)] + ([] if e.restTo else rest)
            if e.restTo == 'banish':
                z.banish[0:0] = rest
            if e.restTo == 'trash':
                for x in rest:
                    toTrash(s, x)
            if e.restTo == 'hand':
                z.hand.extend(rest)
                if len(rest):
                    log(s, f"{W2} pioche {len(rest)} carte{'s' if len(rest) > 1 else ''} ({S(q.card)}).")
        recycle(c)
        th = e.then
        if not c:
            log(s, f'{W2} ne prend aucune carte ({S(q.card)}).')
        elif th == 'toDeck':
            _spl(src, c)
            z.main.append(c)
            log(s, f'{W2} met une carte de sa main sous son deck ({S(q.card)}).')
        elif th == 'recycleOwn':
            _spl(src, c)
            z.main.append(c)
            log(s, f'{W2} recycle {name(s, c)} ({S(q.card)}).')
            recycled(s, q.to, 1)
        elif th == 'banish':
            _spl(src, c)
            s.players[c.owner].zones.banish.insert(0, c)
            log(s, f'{W2} bannit {name(s, c)} ({S(q.card)}).')
            if c.owner == q.to:
                legendTrigger(s, q.to, 'banishOwn')
        elif th == 'discardDraw':
            o = c.owner
            _spl(src, c)
            c.rev = False
            toTrash(s, c)
            discarded(s, o, [c])
            k = draw(s, o, 1)
            log(s, f'{seatName(s, o)} défausse {name(s, c)} et pioche {S(k)} ({S(q.card)}).')
        elif th == 'asheBanish':
            _spl(src, c)
            c.rev = False
            c.ashe = True
            s.players[c.owner].zones.banish.insert(0, c)
            log(s, f"{name(s, c)} est banni de la main de {seatName(s, c.owner)} jusqu'à ce qu'il tienne un champ de bataille ({S(q.card)}).")
        elif th == 'oppPlayStun':
            for x in src:
                x.rev = False
            err = playCard(s, c.owner, O(type='play', iid=c.iid, to=O(bf=e.bfAt)), O(fx=True, free=True, anyBf=True, how=f' grâce à {S(q.card)}')) if idx(s.bfs, e.bfAt) else 'champ de bataille introuvable'
            if err:
                log(s, f'{name(s, c)} ne peut pas être joué : {err}')
            else:
                f2 = find(s, c.iid)
                if f2:
                    f2.c.st = True
                    log(s, f'{name(s, c)} est étourdi ({S(q.card)}).')
        elif th in ('recycle', 'discard'):
            _spl(src, c)
            c.rev = False
            if th == 'recycle':
                s.players[c.owner].zones.main.append(c)
                log(s, f'{W2} recycle {name(s, c)} de la main adverse ({S(q.card)}).')
                recycled(s, q.to, 1)
            else:
                toTrash(s, c)
                log(s, f'{seatName(s, c.owner)} défausse {name(s, c)} ({S(q.card)}).')
                discarded(s, c.owner, [c])
        elif th == 'hand':
            arr = z.main if fr == 'top' else z.hand if fr == 'hand' else z.banish if fr == 'banish' else z.trash
            _spl(arr, c)
            z.hand.append(c)
            cc = ffind(list(s.cd.values()), lambda x: x.name == q.card) or _EMPTY
            if _REVEAL.search(cc.get('text') or ''):
                c.rev = True
            log(s, f'{W2} prend {name(s, c)} en main ({S(q.card)}).')
            if e.petBuff and any(inc(R.PETS, t) for t in (cd(s, c).tags or [])):
                fxq(s).insert(0, O(who='self', kind='buff', by=q.to, card=q.card, src=e.src))
        else:
            ctl = e.bfAt if (e.here and e.bfAt is not None and idx(s.bfs, e.bfAt)) else find_index(s.bfs, lambda b: b.ctrl == q.to) if e.toCtrlBf else -1
            pa = O(type='play', iid=c.iid)
            if ctl >= 0 and cd(s, c).type == 'Unit':
                pa.to = O(bf=ctl)
            err = playCard(s, q.to, pa, O(fx=True, free=th not in ('playPaid', 'playDisc'), discE=e.disc if th == 'playDisc' else 0, powerOnly=bool(e.payPower), recycle=bool(e.recycle), how=f' grâce à {S(q.card)}'))
            if err:
                log(s, f'{W2} ne peut pas jouer {name(s, c)} : {err}')
                if fr == 'top':
                    recycle(None)
            elif e.attachSrc:
                g = find(s, c.iid)
                u = find(s, e.src)
                if g and u and g.zone == 'base':
                    g.c.att = u.c.iid
                    log(s, f'{name(s, g.c)} est attaché à {name(s, u.c)} ({S(q.card)}).')
            elif e.thenEmp and '[Empower]' in (cd(s, c).text or ''):
                empower(s, q.to, c, q.card)
        runFx(s)
        return None
    if q.kind == 'mode':
        ms = uniq([num(x) for x in (a.modes or [])])
        if len(ms) != q.n or any(not any(o.i == i for o in q.opts) for i in ms):
            return f"Choisissez {S(q.n) + ' effets' if q.n > 1 else 'un effet'}"
        e = q.fx
        s.pending = None
        mu = ens(s, 'modeUsed')
        used = mu.get(e.src)
        if not used:
            used = mu[e.src] = []
        used.extend(ms)
        if e.turnUnique:
            mt = ens(s, 'modeTurn').get(S(e.src))
            if not mt or mt.turn != s.turn:
                mt = s.modeTurn[S(e.src)] = O(turn=s.turn, ids=[])
            mt.ids.extend(ms)
        log(s, f"{seatName(s, q.to)} choisit : {' + '.join(S(e.opts[i].label) for i in ms)} ({S(q.card)}).")
        s.fxQueue = [O(x, by=e.by, card=e.card, src=e.src, bfAt=e.bfAt, preBf=e.preBf) for i in ms for x in e.opts[i].fx] + (s.fxQueue or [])
        runFx(s)
        return None
    if q.kind == 'confirm':
        e = q.fx
        if a.yes and e.pay and not pay(s, q.to, e.pay):
            return f'Pas assez de runes ({costText(e.pay)}).'
        if a.yes and e.exMe:
            f = e.src and find(s, e.src)
            if f:
                f.c.ex = True
        s.pending = None
        paid_ = f' (paie {costText(e.pay)})' if (a.yes and e.pay and auto(s, q.to)) else ''
        log(s, f"{seatName(s, q.to)} {'utilise' if a.yes else 'n’utilise pas'} {S(q.card)}{paid_}.")
        then = e.fx if a.yes else (e.elseFx or [])
        if len(then):
            s.fxQueue = [O(x, by=e.by, card=e.card, src=e.src, bfAt=e.bfAt, ctxIid=e.ctxIid) for x in then] + (s.fxQueue or [])
        runFx(s)
        return None
    if q.kind == 'predict':
        if any(not inc(q.cards, i_) for i_ in ids):
            return 'Carte introuvable'
        z = s.players[q.to].zones
        order = a.order if (_isarr(a.order) and len(a.order) == len(q.cards) and all(inc(a.order, i_) for i_ in q.cards)) else q.cards
        pos = sorted([i for i in (find_index(z.main, lambda c, i_=i_: c.iid == i_) for i_ in order) if i >= 0], reverse=True)
        taken = [splice(z.main, i, 1)[0] for i in pos]

        def byId(i_):
            return ffind(taken, lambda c: c.iid == i_)
        z.main[0:0] = [x for x in (byId(i_) for i_ in order if not inc(ids, i_)) if x]
        z.main.extend([x for x in (byId(i_) for i_ in order if inc(ids, i_)) if x])
        what = f"recycle {len(ids)} carte{'s' if len(ids) > 1 else ''} sous son deck" if len(ids) else 'garde la carte du dessus'
        log(s, f'{seatName(s, q.to)} {what} ({S(q.card)}).')
    elif q.kind == 'bf':
        if not inc(q.opts, a.bf):
            return 'Choisissez un champ de bataille'
        s.pending = None
        bfEffect(s, q.fx, a.bf, q.to)
    elif q.kind == 'assign':
        if any(not inc(q.opts, i_) for i_ in ids):
            return 'Choisissez des unités ennemies de ce combat'
        fw = s.fightWait
        s.pending = None
        if len(ids):
            log(s, f"{seatName(s, q.to)} vise d’abord {', puis '.join(name(s, find(s, i_).c) for i_ in ids)}.")
        if fw:
            fw.ord[q.to] = ids
            act(s, O(type='fight', bf=fw.bf), fw.att)
            if not s.fightWait:
                if fw.then == 'next':
                    nextShowdown(s)
                elif fw.then == 'endTurn':
                    act(s, O(type='endTurn'), s.active)
    elif q.kind == 'target' and q.opt and not len(ids):
        log(s, f'{seatName(s, q.to)} ne choisit pas de cible ({S(q.card)}).')
    elif len(ids) != q.n:
        return f"Choisissez {S(q.n)} carte{'s' if (q.n or 0) > 1 else ''}"
    elif q.kind == 'target':
        if not inc(q.opts, ids[0]):
            return 'Cible invalide'
        s.pending = None
        applyTarget(s, q.fx, ids[0], q.to)
    elif q.kind == 'discard':
        hand = s.players[q.to].zones.hand
        picked = [ffind(hand, lambda c, i_=i_: c.iid == i_) for i_ in ids]
        if any(not c for c in picked):
            return 'Carte introuvable dans la main'
        for c in picked:
            _spl(hand, c)
            toTrash(s, c)
        log(s, f"{seatName(s, q.to)} défausse {', '.join(name(s, c) for c in picked)} ({S(q.card)}).")
        discarded(s, q.to, picked)
        if q.then == 'hwei':
            hwei(s, q.to, picked[0], q)
        if q.then == 'store':  # Get Excited!
            s.fxStore = cd(s, picked[0]).energy or 0
    else:
        f = find(s, ids[0])
        if not f or f.zone not in ('base', 'bf') or f.p != q.to:
            return 'Choisissez une de vos unités'
        if q.kind == 'buff':
            if q.opts and not inc(q.opts, f.c.iid):
                return 'Choisissez une autre unité'
            if f.c.iid == q.exclude:
                return 'Choisissez une autre unité'
            if q.exOnly and not f.c.ex:
                return 'Choisissez une unité épuisée'
            buff(s, f.c)
        else:
            if q.bf is not None and not (f.zone == 'bf' and f.bf == q.bf):
                return 'Choisissez une unité sur ce champ de bataille'
            kill(s, f)
            syncCtrl(s)
    if s.pending is q:
        s.pending = None
    runFx(s)
    return None


@act_('damage')
def _act_damage(s, a, who, W):
    f = find(s, a.iid)
    if not f or f.isBf:
        return 'carte introuvable'
    hurt(s, f.c, _num0(a.n))
    log(s, f'{W} inflige {S(a.n)} à {name(s, f.c)}.')
    if f.c.dmg >= lethal(s, f.c):
        kill(s, f)
        syncCtrl(s)
    return None


@act_('token')
def _act_token(s, a, who, W):
    v = num(a.n)
    n = max(1, min(10, v if (v == v and v) else 1))
    bf = a.to.bf if _bfset(a.to) else None
    return None if makeTokens(s, who, O(name=S(a.name or ''), n=n, ready=bool(a.ready)), bf) else 'Jeton inconnu'


@act_('duel')
def _act_duel(s, a, who, W):
    f = find(s, a.iid)
    g = find(s, a.target)
    if not f or not g or f.zone not in ('base', 'bf') or g.zone not in ('base', 'bf'):
        return 'unités introuvables'
    duel(s, f, g)
    return None


@act_('buff')
def _act_buff(s, a, who, W):
    f = find(s, a.iid)
    if not f:
        return 'carte introuvable'
    buff(s, f.c)
    return None


@act_('kill')
def _act_kill(s, a, who, W):
    f = find(s, a.iid)
    if not f or f.isBf:
        return 'carte introuvable'
    kill(s, f)
    syncCtrl(s)
    return None


@act_('stun')
def _act_stun(s, a, who, W):
    f = find(s, a.iid)
    if not f:
        return 'carte introuvable'
    f.c.st = not f.c.st
    log(s, f"{W} {'étourdit' if f.c.st else 'retire l’étourdissement de'} {name(s, f.c)}.")
    return None


@act_('tbuff')
def _act_tbuff(s, a, who, W):
    f = find(s, a.iid)
    if not f:
        return 'carte introuvable'
    f.c.tb = (f.c.tb or 0) + _num0(a.n)
    log(s, f'{name(s, f.c)} gagne +{S(a.n)} force ce tour.')
    return None


@act_('fight')
def _act_fight(s, a, who, W):
    bf = idx(s.bfs, a.bf)
    if not bf:
        return 'champ de bataille inconnu'
    fw = s.fightWait if (s.fightWait and s.fightWait.bf == a.bf) else None
    if s.showdown and s.showdown.bf == a.bf:
        s.showdown = None
    att = fw.att if fw else (a.att or who)
    dfn = other(att)
    A = bf.units[att]
    D = bf.units[dfn]

    def isU(c):
        return cd(s, c).type == 'Unit'
    ctrl0 = bf.ctrl
    if not any(isU(u) for u in A) or not any(isU(u) for u in D):
        s.fightWait = None
        return 'Il faut des unités des deux côtés'
    if not fw:
        for c in [x for x in A if isU(x)]:
            n = auto(s, att) and kwOf(s, c).disarm
            t = n and idx(sorted_([x for x in D if isU(x)], lambda x, y: hp(s, y, 'd') - hp(s, x, 'd')), 0)
            if t:
                t.tb = (t.tb or 0) - n
                log(s, f'{name(s, c)} désarme {name(s, t)} (−{S(n)} force ce tour).')

    def vile(c):  # "Enemy units here with less Might than me don't deal combat damage"
        mine = inc(A, c)
        return any(cd(s, u).name == 'Vilemaw' and hp(s, c, 'a' if mine else 'd') < hp(s, u, 'd' if mine else 'a') for u in (D if mine else A))

    def wrap(c):
        k = kwOf(s, c)
        return O(c=c, dmg=c.dmg or 0, stun=bool(c.st) or bool(k.noDmg) or vile(c), tank=k.tank or bool(c.tt), backline=k.backline or bool(k.last))

    def surf(side):
        return any(isU(u) and cd(s, u).name == 'Dune Surfer' for u in side)
    WA = [O(u, tank=False) if surf(D) else u for u in (wrap(c) for c in A if isU(c))]
    WD = [O(u, tank=False) if surf(A) else u for u in (wrap(c) for c in D if isU(c))]
    inFight = [c for c in A + D if isU(c)]
    before = O(a=sum(hp(s, u.c, 'a') for u in WA if not u.stun), d=sum(hp(s, u.c, 'd') for u in WD if not u.stun))
    s.excess = O(turn=s.turn, bf=a.bf, p=att, n=max(0, before.a - sum(max(0, lethal(s, u.c) - u.dmg) for u in WD)))
    fwo = fw or O(bf=a.bf, att=att, ord=O())
    for P, n, Wx in [(att, before.a, WD), (dfn, before.d, WA)]:
        if fwo.ord.get(P) is not None or not dmgChoice(s, n, Wx):
            continue
        s.fightWait = fwo
        s.pending = O(kind='assign', to=P, n=n, bf=a.bf, card='Combat', opts=[u.c.iid for u in Wx],
                      need=O((u.c.iid, max(0, lethal(s, u.c) - u.dmg)) for u in Wx), tank=[u.c.iid for u in Wx if u.tank], backline=[u.c.iid for u in Wx if u.backline])
        log(s, f'{seatName(s, P)} répartit ses {S(n)} dégâts de combat : choisissez quelles unités ennemies détruire.')
        return None
    s.fightWait = None
    res = R.combat(WA, WD, lambda u: hp(s, u.c, 'a'), lambda u: hp(s, u.c, 'd'), fwo.ord.get(att), fwo.ord.get(dfn))
    saved = set()
    s.fighting = a.bf
    for u in WA + WD:
        took = u.dmg - (u.c.dmg or 0)
        if took > 0 and noHurt(s, u.c):
            u.dmg = u.c.dmg or 0
            saved.add(id(u))
            log(s, f'{name(s, u.c)} ne subit pas de dégâts.')
            continue
        if took > 0 and (u.c.prevent == s.turn or u.c.dbl == s.turn):
            u.dmg = u.c.dmg or 0
            hurt(s, u.c, took)
            if u.c.dmg < lethal(s, u.c):
                saved.add(id(u))
            continue
        if took > 0:
            u.c.hurtT = s.turn
        u.c.dmg = u.dmg
    log(s, f"⚔ Combat sur {name(s, bf.card) if bf.card else 'le champ de bataille'} : {seatName(s, att)} ({S(before.a)}) contre {seatName(s, dfn)} ({S(before.d)}).")
    for u in res.deadA + res.deadD:
        if id(u) in saved:
            continue
        g = find(s, u.c.iid)
        if g:
            kill(s, g)
    for u in WA + WD:
        if u.dmg > 0 and (s.decree == s.turn or u.c.doom == s.turn):
            g = find(s, u.c.iid)
            if g and g.zone in ('bf', 'base'):
                kill(s, g)
    s.fighting = None
    for c in A + D:
        c.dmg = 0
    aU = any(isU(u) for u in A)
    dU = any(isU(u) for u in D)
    won = att if (aU and not dU) else dfn if (dU and not aU) else None
    if won:
        legendTrigger(s, won, 'winCombat', O(bf=a.bf))
        for g in list(gearAt(s, a.bf, won)):
            deployTrigger(s, g, 'win', won, a.bf)
        for c in [x for x in bf.units[won] if isU(x)]:
            trigger(s, c, 'winCombat', won, a.bf)
            trigger(s, c, 'firstWin', won, a.bf)
            if c.winXp and c.winXp.turn == s.turn:
                fxq(s).append(O(who='self', kind='xp', n=c.winXp.n, by=c.winXp.p, card='Grim Resolve'))
    if any(isU(u) for u in A) and not any(isU(u) for u in D):
        syncCtrl(s)
        conquer(s, a.bf, att, ctrl0 is None)
    elif len(A) and len(D):
        xs = A[:]
        del A[:]
        s.players[att].zones.base.extend(xs)
        log(s, 'Les attaquants survivants retournent à la base.')
        if any(cd(s, g).name == 'Symbol of the Solari' for g in s.players[att].zones.base):
            xs = D[:]
            del D[:]
            s.players[dfn].zones.base.extend(xs)
            log(s, 'Symbol of the Solari : les défenseurs retournent aussi à leur base.')
        bf.ctrl = dfn
    elif len(D):
        bf.ctrl = dfn
    else:
        bf.ctrl = None
    syncCtrl(s)
    for c in inFight:
        g = find(s, c.iid)
        if g and g.p and g.zone in ('bf', 'base') and len(R.triggerFx(cd(s, c), 'combatEnd')):
            trigger(s, c, 'combatEnd', g.p, g.bf if g.zone == 'bf' else None)
    if not s.fxRun and s.fxQueue and len(s.fxQueue):
        runFx(s)
    return None


@act_('exhaust')
def _act_exhaust(s, a, who, W):
    f = find(s, a.iid)
    if not f:
        return 'carte introuvable'
    was = f.c.ex
    f.c.ex = truthy(a.value) if a.value is not None else not f.c.ex
    pool = f.zone == 'runes' and f.p == who and auto(s, who) and s.players[who].pool
    if pool and bool(f.c.ex) != bool(was):
        pool.e = max(0, pool.e + (1 if f.c.ex else -1))
    extra = f' (+1 énergie, réserve {S(pool.e)})' if (pool and f.c.ex) else ''
    log(s, f"{W} {'épuise' if f.c.ex else 'redresse'} {'une carte' if f.c.fd else name(s, f.c)}{extra}.")
    return None


@act_('flip')
def _act_flip(s, a, who, W):
    f = find(s, a.iid)
    if not f:
        return 'carte introuvable'
    f.c.fd = not f.c.fd
    log(s, f"{W} retourne {'une carte face cachée' if f.c.fd else name(s, f.c) + ' face visible'}.")
    return None


@act_('reveal')
def _act_reveal(s, a, who, W):
    f = find(s, a.iid)
    if not f:
        return 'carte introuvable'
    f.c.rev = not f.c.rev
    if f.c.rev:
        log(s, f'{W} révèle {name(s, f.c)} depuis sa main.')
    return None


@act_('counter')
def _act_counter(s, a, who, W):
    f = find(s, a.iid)
    if not f:
        return 'carte introuvable'
    k = 'buff' if a.key == 'buff' else 'dmg'
    f.c[k] = max(-99 if k == 'buff' else 0, (f.c.get(k) or 0) + _num0(a.delta))
    return None


@act_('clearDamage')
def _act_clearDamage(s, a, who, W):
    for b in s.bfs:
        for p in SEATS:
            for c in b.units[p]:
                c.dmg = 0
    for p in SEATS:
        for c in s.players[p].zones.base:
            c.dmg = 0
    log(s, f'{W} retire tous les dégâts.')
    return None


def _n_or1(x):
    v = x or 1
    return num(v) if isinstance(v, str) else v


@act_('draw')
def _act_draw(s, a, who, W):
    n = draw(s, who, _n_or1(a.n))
    log(s, f"{W} pioche {n} carte{'s' if n > 1 else ''}." if n else f'{W} ne peut pas piocher : deck vide (règle du burn out !).')
    return None


@act_('channel')
def _act_channel(s, a, who, W):
    n = channel(s, who, _n_or1(a.n))
    log(s, f"{W} canalise {n} rune{'s' if n > 1 else ''}.")
    return None


@act_('recycle')
def _act_recycle(s, a, who, W):
    f = find(s, a.iid)
    if not f:
        return 'carte introuvable'
    splice(f.arr, f.i, 1)
    f.c.ex = False
    s.players[f.c.owner].zones.runeDeck.append(f.c)
    pool = f.zone == 'runes' and f.p == who and auto(s, who) and s.players[who].pool
    if pool:
        pool.p.append(idx(cd(s, f.c).domain or [], 0))
    log(s, f"{W} recycle {name(s, f.c)}{' (+1 puissance en réserve)' if pool else ''}.")
    return None


@act_('shuffle')
def _act_shuffle(s, a, who, W):
    z = 'runeDeck' if a.zone == 'runeDeck' else 'main'
    shuffle(s.players[who].zones[z])
    log(s, f'{W} mélange son {ZLABEL[z]}.')
    return None


@act_('readyAll')
def _act_readyAll(s, a, who, W):
    readyAll(s, who)
    s.players[who].pool = new_pool()
    log(s, f'{W} redresse toutes ses cartes.')
    return None


@act_('score')
def _act_score(s, a, who, W):
    q = a.p or who
    pl = s.players[q]
    pl.score = max(0, min(99, pl.score + _num0(a.delta)))
    rs = ' (' + S(a.reason) + ')' if a.reason else ''
    log(s, f"{seatName(s, q)} : {S(pl.score)} point{'s' if pl.score > 1 else ''}{rs}.")
    if s.winner == q and pl.score < s.winScore:
        s.winner = None
    winCheck(s, q)
    return None


@act_('control')
def _act_control(s, a, who, W):
    bf = idx(s.bfs, a.bf)
    if not bf:
        return 'champ de bataille inconnu'
    bf.ctrl = None if a.p == bf.ctrl else a.p
    log(s, f"{seatName(s, bf.ctrl)} contrôle {name(s, bf.card) if bf.card else 'le champ de bataille'}." if bf.ctrl else
        f"{name(s, bf.card) if bf.card else 'Le champ de bataille'} n'est plus contrôlé.")
    return None


@act_('conquer')
def _act_conquer(s, a, who, W):
    if not idx(s.bfs, a.bf):
        return 'champ de bataille inconnu'
    conquer(s, a.bf, who)
    return None


@act_('startTurn')
def _act_startTurn(s, a, who, W):
    if s.started == s.turn:
        return 'Le tour a déjà commencé'
    startTurn(s, s.active)
    return None


@act_('xp')
def _act_xp(s, a, who, W):
    pl = s.players[a.p or who]
    pl.xp = max(0, (pl.xp or 0) + _num0(a.delta))
    return None


@act_('endTurn')
def _act_endTurn(s, a, who, W):
    if s.chain and len(s.chain):
        return 'Résolvez d’abord la pile.'

    def waitFight():
        if not s.fightWait:
            return False
        s.fightWait.then = 'endTurn'
        return True
    while s.showdown and not s.fightWait:
        closeShowdown(s)
    if waitFight():
        return None
    if auto(s, s.active):
        for i, b in enumerate(s.bfs):
            if any(cd(s, c).type == 'Unit' for c in b.units.p1) and any(cd(s, c).type == 'Unit' for c in b.units.p2):
                act(s, O(type='fight', bf=i, att=s.active), s.active)
            if waitFight():
                return None
    for g in [g for g in s.players[s.active].zones.base if cd(s, g).name == 'Glowstone']:
        gf = find(s, g.iid)
        if gf:
            kill(s, gf)
        log(s, f'Glowstone explose : 5 dégâts à chaque unité de {seatName(s, s.active)}.')
        for u in unitsOf(s, s.active):
            hurt(s, u, 5)
            if (u.dmg or 0) >= lethal(s, u):
                uf = find(s, u.iid)
                if uf:
                    kill(s, uf)
        syncCtrl(s)
    for g in [g for g in s.players[s.active].zones.base if cd(s, g).name == 'Blighted Battleaxe' and g.att]:
        u = find(s, g.att)
        if not u or u.c.conqT == s.turn:
            continue
        g.att = None
        hurt(s, u.c, 4)
        log(s, f'Blighted Battleaxe se détache de {name(s, u.c)} et lui inflige 4.')
        if (u.c.dmg or 0) >= lethal(s, u.c):
            kill(s, u)
            syncCtrl(s)
    for c in [x for b in s.bfs for x in b.units.p1 + b.units.p2] + s.players.p1.zones.base + s.players.p2.zones.base:
        c.update(dmg=0, tb=0, ta=0, ts=0, tt=False, st=False, tg=False)
    for i, b in enumerate(s.bfs):
        if b.ctrl == s.active:
            for g in list(gearAt(s, i, s.active)):
                deployTrigger(s, g, 'endTurn', s.active, i)
    for q in SEATS:
        for c in s.players[q].zones.banish:
            if c.anvil == s.active:
                c.pop('anvil', None)
    mf = s.minefield
    if mf and mf.turn == s.turn and mf.n and len(s.bfs):
        at_ = sorted_(list(range(len(s.bfs))), lambda x, y: len(s.bfs[y].units[other(mf.p)]) - len(s.bfs[x].units[other(mf.p)]))[0]
        makeTokens(s, mf.p, O(name='Bomb', n=mf.n), at_, 'Hexplosive Minefield')
    s.pop('minefield', None)
    for c in [u for q in SEATS for u in unitsOf(s, q)]:
        if c.killEnd == s.turn:
            f = find(s, c.iid)
            if f:
                kill(s, f)
    syncCtrl(s)
    legendTrigger(s, s.active, 'endTurn')
    unitsEv(s, s.active, 'endTurn')
    er = s.endReady and s.endReady.get(s.active)
    if er:
        k = 0
        for r in s.players[s.active].zones.runes:
            if r.ex and k < er:
                r.ex = False
                k += 1
        s.endReady.pop(s.active, None)
        log(s, f"{seatName(s, s.active)} redresse {k} rune{'s' if k > 1 else ''} (Targon's Peak).")
    for p in SEATS:
        s.players[p].pool = new_pool()
    for b in s.bfs:
        for q in SEATS:
            for c in list(b.units[q]):
                if c.borrow:
                    _spl(b.units[q], c)
                    s.players[c.borrow].zones.base.append(c)
                    log(s, f'{name(s, c)} revient à {seatName(s, c.borrow)} (base).')
                    c.pop('borrow', None)
    for c in [x for q in SEATS for x in s.players[q].zones.base + [u for b in s.bfs for u in b.units[q]]]:
        if c.empBack is not None:
            c.emp = c.empBack
            c.pop('empBack', None)
    syncCtrl(s)
    if s.extraTurn == s.active:
        s.pop('extraTurn', None)
        log(s, f'{W} prend un tour supplémentaire.')
    else:
        s.active = other(s.active)
    s.turn += 1
    log(s, f'Fin du tour de {W}. Tour {S(s.turn)} : {seatName(s, s.active)}.')
    startTurn(s, s.active)
    return None


@act_('roll')
def _act_roll(s, a, who, W):
    sides = a.sides or 6
    n = 1 + math.floor(jsrandom() * sides)
    log(s, f'🎲 {W} lance un dé {S(sides)} : {n}.')
    return None


@act_('chat')
def _act_chat(s, a, who, W):
    m = js_trim(S(a.msg or '')[:200])
    if not m:
        return 'vide'
    log(s, f'💬 {W} : {m}')
    return None


@act_('setWin')
def _act_setWin(s, a, who, W):
    s.winScore = max(1, min(30, _num0(a.value) or 8))
    log(s, f'Score de victoire : {S(s.winScore)}.')
    return None


def _act_default(s, a, who, W):
    return 'action inconnue'


def viewFor(s, seat, showHand=None):
    v = loads(dumps(O(s, history=[])))
    v.pop('history', None)
    v.canUndo = len(s.history) > 0
    v.youAre = seat

    def sees(p):
        return s.solo or seat == p

    def hide(c):
        return O(iid=c.iid, owner=c.owner, hidden=True, ex=c.ex)
    for p in SEATS:
        z = v.players[p].zones
        if not sees(p) and p != showHand:
            z.hand = [c if c.rev else hide(c) for c in z.hand]
        for k in HIDDEN_ZONES:
            if not sees(p):
                z[k] = [hide(c) for c in z[k]]
        for k in ZONES:
            if k != 'hand' and not sees(p):
                z[k] = [hide(c) if c.fd else c for c in z[k]]
    for b in v.bfs:
        for p in SEATS:
            if not sees(p):
                b.units[p] = [hide(c) if c.fd else c for c in b.units[p]]
    for b in v.bfs:
        b.hidden = [c if sees(c.owner) else hide(c) for c in (b.hidden or [])]
    if v.pending and (v.pending.kind == 'predict' or (v.pending.kind == 'pick' and v.pending.top)) and not sees(v.pending.to):
        v.pending = O(v.pending, cards=[], top=[])
    v.log = v.log[-80:]
    v.pop('cd', None)
    v.pop('fxQueue', None)

    def ann(vc, c, p, bf):
        if not vc or vc.hidden or c.fd or cd(s, c).type != 'Unit':
            return
        role = roleOf(s, p, bf)
        k = kwOf(s, c)
        if c.cpy and cd(s, c) is s.cd.get(c.cpy):
            vc.cid = c.cpy  # Shady Spectacles: shown as the copied unit
        vc.m = hp(s, c, role)
        if role:
            vc.role = role
        vc.kw = O(assault=None if k.assault is None else k.assault + (c.ta or 0), shield=None if k.shield is None else k.shield + (c.ts or 0),
                  tank=k.tank or bool(c.tt), ganking=k.ganking, deflect=k.deflect)
    for p in SEATS:
        for i, c in enumerate(s.players[p].zones.base):
            ann(idx(v.players[p].zones.base, i), c, p, None)
        for bi, b in enumerate(s.bfs):
            for i, c in enumerate(b.units[p]):
                ann(idx(v.bfs[bi].units[p], i), c, p, bi)
    if v.bfPick:
        for p in SEATS:
            if not sees(p) and v.bfPick[p]:
                v.bfPick[p] = 'hidden'
    return v


def kaisaReact(s, p, d):
    return d.type == 'Spell' and bool(s.showdown) and any(cd(s, u).name == "Kai'Sa, Rebel" and bfOf(s, u) == s.showdown.bf for u in unitsOf(s, p))


def canRespond(s, p):
    pl = s.players[p]
    runes = runesOf(s, p)
    for c in pl.zones.hand:
        d = cd(s, c)
        if (R.kw(d.text).reaction or kaisaReact(s, p, d)) and R.planCost(runes, poolFor(s, p, d.type), R.cardCost(d)):
            return True
    if any(c.owner == p and s.turn > (c.hidT or 0) for b in s.bfs for c in (b.hidden or [])):
        return True
    return any(ab.reaction and not c.ex and not abilityBlocked(s, p, c, ab) for c in mineOnBoard(s, p) for ab in R.abilities(cd(s, c)))


def costNow(s, p, d):
    base = R.cardCost(d)
    disc = discount(s, p, d, ((s.played or _EMPTY).get(p) or 0) > 0)

    def bfMod(c):
        c = bfCostMod(s, p, d, R.kw(d.text), O(), None, c, O())
        r = [x for x in ((s.players[p].pool or _EMPTY).get('r') or []) if x.k in (POOL_FOR.get(d.type) or [])]  # counted as paid
        return O(c, e=max(0, c.e - sum(x.e for x in r)), p=c.p[sum(x.p for x in r):]) if r else c
    if not disc:
        return bfMod(base)
    left = list(base.p)
    for x in disc.p:
        i = find_index(left, lambda st: not x or not st or any(inc(x, dm) for dm in st))
        if i >= 0:
            left.pop(i)
    return bfMod(O(e=max(min(base.e, disc.min), base.e - disc.e), p=left))
