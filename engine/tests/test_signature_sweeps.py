"""test.js, real cards: signature spells and the per-set sweeps (Origins, Spiritforged, Unleashed, Vendetta, Radiance),
champions. The two AI answers in that block (Rampage answered by the hard AI, Discipline via combatTrick) are left out."""
import re
from types import SimpleNamespace as NS

from riftbound import game as g
from riftbound import rules as R
from riftbound.jsobj import O
from helpers import A, J, mkc, other, real
from test_real_cards import by, card, mk


def legend_game(n):
    s = mk()
    P = s.active
    Op = other(P)
    Z = s.players[P].zones
    s.cd[by(n).id] = by(n)
    s.auto = O(p1=True, p2=True)
    Z.legend = [card(s, 'lg', n, P)]
    fury = next(c for c in real()[0] if c.name == 'Fury Rune')
    s.cd[fury.id] = fury
    while len(Z.runes) < 8:
        Z.runes.append(O(iid='fr' + str(len(Z.runes)), cid=fury.id, owner=P, ex=False))
    for r in Z.runes:
        r.ex = False

    def unit(iid, where='base', p=P):
        z = s.players[p].zones
        us = [x for x in z.main if g.cd(s, x).type == 'Unit']
        c = next((x for x in us if not re.search(r'conquer|move|play me|When|hold', g.cd(s, x).text or '', re.I)), us[0])
        z.main.remove(c)
        c.update(iid=iid, ex=False)
        (z.base if where == 'base' else s.bfs[where].units[p]).append(c)
        return c
    return NS(s=s, P=P, O=Op, Z=Z, unit=unit, L=Z.legend[0])


def setup(n, extra=()):
    G2 = legend_game('Annie, Dark Child')
    s, P, Z = G2.s, G2.P, G2.Z
    for x in [n, *extra]:
        s.cd[by(x).id] = by(x)
    runes = {}
    for r in real()[0]:
        if r.type == 'Rune' and re.search(r' Rune$', r.name):
            runes[r.name] = r
    for p in (P, G2.O):
        for r in runes.values():
            s.cd[r.id] = r
            for i in range(2):
                s.players[p].zones.runes.append(O(iid=p + 'x' + r.id + str(i), cid=r.id, owner=p, ex=False))
    Z.hand.append(O(iid='sg', cid=by(n).id, owner=P, ex=False))
    return G2


def drive(s, pick):
    for i in range(20):
        if not s.pending:
            break
        q = s.pending
        assert A(s, type='resolve', seat=q.to, **pick(q)) is None


def pass_resolve(s, P, Op):
    A(s, type='chainPass', seat=Op)
    A(s, type='chainResolve', seat=P)


def fresh(names, fix=False):
    G0 = legend_game('Annie, Dark Child')
    for b in G0.s.bfs:
        b.units.p1 = []
        b.units.p2 = []
        b.ctrl = None
        b.hidden = []
    for n in names:
        G0.s.cd[by(n).id] = R.fixCard(by(n)) if fix else by(n)
    return G0


def cast(s, P, Op, iid, targets=None):
    s.auto[P] = False
    assert A(s, type='play', seat=P, iid=iid, targets=targets) is None, 'play ' + iid
    s.auto[P] = True
    pass_resolve(s, P, Op)


def test_curtain_call_x3():
    G = setup('Curtain Call')
    s, P, Op = G.s, G.P, G.O
    G.unit('e1', 0, Op)
    G.unit('e2', 1, Op)
    G.unit('e3', 'base', Op)
    assert A(s, type='play', seat=P, iid='sg', repeat=3) is None
    pass_resolve(s, P, Op)
    modes = []

    def pick(q):
        if q.kind == 'mode':
            modes.append(len(q.opts))
            return {'modes': [q.opts[0].i]}
        return {'iids': [q.opts[0]]}
    drive(s, pick)
    assert modes == [4, 3, 2, 1], 'Curtain Call: four choices, each one not chosen before'


def test_rebuttal_steals_hextech_ray():
    G = setup('Rebuttal', ['Hextech Ray'])
    s, P, Op = G.s, G.P, G.O
    mine, theirs = G.unit('m1', 0, P), G.unit('t1', 0, Op)
    s.players[Op].zones.hand.append(O(iid='hr', cid=by('Hextech Ray').id, owner=Op, ex=False))
    s.active = Op
    assert A(s, type='play', seat=Op, iid='hr', targets=['m1']) is None
    assert A(s, type='play', seat=P, iid='sg') is None, 'Rebuttal answers'
    pass_resolve(s, P, Op)
    assert s.pending and s.pending.kind == 'confirm', 'Rebuttal: pay to take it?'
    assert A(s, type='resolve', seat=P, yes=True) is None
    assert s.chain[-1].cb.by == P, 'the spell is mine'
    A(s, type='chainResolve', seat=P)
    drive(s, lambda q: {'iids': ['t1' if 't1' in q.opts else q.opts[0]]})
    assert theirs.dmg == 3 or g.find(s, 't1').zone == 'trash', 'new choice: their unit takes the 3'
    assert not mine.dmg and g.find(s, 'm1').zone == 'bf'


def test_moonfall_pulls():
    G = setup('Moonfall')
    s, P, Op = G.s, G.P, G.O
    G.unit('m1', 0, P)
    G.unit('e1', 0, Op)
    far = G.unit('e2', 'base', Op)
    assert A(s, type='play', seat=P, iid='sg') is None
    pass_resolve(s, P, Op)
    drive(s, lambda q: {'bf': 0} if q.kind == 'bf' else {'iids': ['e2']})
    assert g.find(s, 'e2').bf == 0, 'pulled'
    assert far.tb == -2, 'then -2'


def test_keepers_verdict_owner_puts_on_top():
    G = setup("Keeper's Verdict")
    s, P, Op = G.s, G.P, G.O
    G.unit('e1', 0, Op)
    assert A(s, type='play', seat=P, iid='sg', targets=['e1']) is None
    pass_resolve(s, P, Op)
    assert s.pending and s.pending.to == Op, 'the owner chooses'
    assert A(s, type='resolve', seat=Op, yes=True) is None
    assert s.players[Op].zones.main[0].iid == 'e1', 'on top'


def test_dominus():
    G = setup('Dominus')
    s, P, Op = G.s, G.P, G.O
    u = G.unit('m1', 'base', P)
    m0 = g.hp(s, u)
    assert A(s, type='play', seat=P, iid='sg', targets=['m1']) is None
    pass_resolve(s, P, Op)
    assert g.hp(s, u) == 2 * m0
    assert A(s, type='dominus', seat=P, iid='m1'), 'already ready'
    for i in range(2):
        u.ex = True
        assert A(s, type='dominus', seat=P, iid='m1') is None
        assert u.ex is False


def test_relentless_pursuit():
    G = setup('Relentless Pursuit', ['Spinning Axe'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    G.unit('m1', 'base', P)
    Z.base.append(O(iid='ax', cid=by('Spinning Axe').id, owner=P, ex=False))
    s.bfs[0].units[Op] = []
    s.bfs[0].ctrl = None
    assert A(s, type='play', seat=P, iid='sg', targets=['m1']) is None
    pass_resolve(s, P, Op)
    drive(s, lambda q: {'bf': 0} if q.kind == 'bf' else {'yes': True})
    assert g.find(s, 'ax').c.att == 'm1', 'equipped'
    assert any('conquiert' in l.msg for l in s.log), 'conquered'
    assert g.find(s, 'm1').zone == 'base', 'then home'


def test_deflect_paid_once():
    G = setup('Hextech Ray', ['Irelia, Fervent'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    s.bfs[0].units[Op].append(mkc('ir', by('Irelia, Fervent').id, Op))
    r0 = len(Z.runes)
    assert A(s, type='play', seat=P, iid='sg', targets=['ir']) is None
    assert r0 - len(Z.runes) == 2, 'its own Power + 1 for Deflect recycled at once'
    pass_resolve(s, P, Op)
    assert r0 - len(Z.runes) == 2, 'not paid a second time'
    assert any('Deflect' in l.msg for l in s.log)
    G2 = setup('Hextech Ray', ['Irelia, Fervent'])
    s2, P2, Z2 = G2.s, G2.P, G2.Z
    O2 = other(P2)
    s2.bfs[0].units[O2].append(mkc('ir', by('Irelia, Fervent').id, O2))
    del Z2.runes[:]
    s2.players[P2].pool = O(e=1, p=['any'])
    assert 'Deflect' in (A(s2, type='play', seat=P2, iid='sg', targets=['ir']) or ''), 'no Power left for Deflect: refused'


def _clear(s):
    for b in s.bfs:
        b.units.p1 = []
        b.units.p2 = []
        b.ctrl = None


def test_rampage_and_inferna_ambush_attacker():
    for pay in (True, False):
        G = legend_game('Annie, Dark Child')
        s, P, Op, Z = G.s, G.P, G.O, G.Z
        _clear(s)
        for n in ('Rampage', 'Body Rune', 'Noxus Hopeful', 'Kinkou Initiate'):
            s.cd[by(n).id] = by(n)
        Z.runes.append(card(s, 'br', 'Body Rune', P))
        for r in Z.runes:
            r.ex = False
        Z.base.append(card(s, 'ra', 'Noxus Hopeful', P))
        s.bfs[0].units[Op].append(card(s, 'rb', 'Kinkou Initiate', Op))
        Z.hand.append(card(s, 'rp', 'Rampage', P))
        assert A(s, type='play', seat=P, iid='rp', targets=['ra', 'rb'], extra=pay) is None
        assert ('kept' if any(r.iid == 'br' for r in Z.runes) else 'paid') == ('paid' if pay else 'kept'), 'Body Power paid only when asked'
        pass_resolve(s, P, Op)
        assert g.hp(s, g.find(s, 'ra').c) == (6 if pay else 4), 'Rampage: +2 only when paid'
        assert g.find(s, 'rb').zone == 'trash', 'the enemy unit dies'
        assert g.find(s, 'ra').c.dmg == 3, 'mine takes its Might'
    G = legend_game('Annie, Dark Child')
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    _clear(s)
    for n in ('Inferna', 'Pit Rookie', 'Kinkou Initiate'):
        s.cd[by(n).id] = by(n)
    Z.base.append(card(s, 'pr', 'Pit Rookie', P))
    s.bfs[0].units[Op].append(card(s, 'ki', 'Kinkou Initiate', Op))
    s.bfs[0].ctrl = Op
    Z.hand.append(card(s, 'if', 'Inferna', P))
    assert A(s, type='move', seat=P, iid='pr', to={'bf': 0, 'side': P}) is None
    assert A(s, type='play', seat=P, iid='if', to={'bf': 0}) is None
    for i in range(6):
        if not (s.pending or s.showdown):
            break
        if s.pending:
            A(s, type='resolve', seat=s.pending.to, iids=[])
        else:
            A(s, type='pass', seat=s.showdown.focus)
    assert any('(5) contre' in l.msg and '(3).' in l.msg for l in s.log), 'Inferna attacks with 1 + [Assault 2]'


# ---- Origins sweep ----
def test_origins_retreat():
    G = fresh(['Retreat', 'Noxus Hopeful'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    Z.base.append(card(s, 'u1', 'Noxus Hopeful', P))
    Z.hand.append(card(s, 'sp', 'Retreat', P))
    r0 = len(Z.runes)
    cast(s, P, Op, 'sp', ['u1'])
    assert g.find(s, 'u1').zone == 'hand', 'Retreat: unit back in hand'
    assert len(Z.runes) == r0 + 1, 'Retreat: 1 rune channelled'
    assert Z.runes[-1].ex, 'exhausted'


def test_origins_disintegrate_hidden_blade():
    G = fresh(['Disintegrate', 'Hidden Blade', 'Noxus Hopeful'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    s.bfs[0].units[Op].append(card(s, 'e1', 'Noxus Hopeful', Op))
    s.bfs[0].units[Op].append(card(s, 'e2', 'Noxus Hopeful', Op))
    s.cd[by('Noxus Hopeful').id] = O(by('Noxus Hopeful'), might=3)
    Z.hand.extend([card(s, 'sp', 'Disintegrate', P), card(s, 'hb', 'Hidden Blade', P)])
    h0 = len(Z.hand)
    cast(s, P, Op, 'sp', ['e1'])
    assert g.find(s, 'e1').zone == 'trash'
    assert len(Z.hand) == h0 - 1 + 1, 'Disintegrate killed: draw 1'
    oh = len(s.players[Op].zones.hand)
    cast(s, P, Op, 'hb', ['e2'])
    assert g.find(s, 'e2').zone == 'trash'
    assert len(s.players[Op].zones.hand) == oh + 2, 'Hidden Blade: its controller draws 2'


def test_origins_confront_magma_wurm():
    G = fresh(['Confront', 'Noxus Hopeful', 'Magma Wurm'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    Z.hand.extend([card(s, 'cf', 'Confront', P), card(s, 'u1', 'Noxus Hopeful', P)])
    cast(s, P, Op, 'cf')
    assert A(s, type='play', seat=P, iid='u1') is None
    assert g.find(s, 'u1').c.ex is False, 'Confront: enters ready'
    t = fresh(['Noxus Hopeful', 'Magma Wurm'])
    t.Z.base.append(card(t.s, 'mw', 'Magma Wurm', t.P))
    t.Z.hand.append(card(t.s, 'u2', 'Noxus Hopeful', t.P))
    assert A(t.s, type='play', seat=t.P, iid='u2') is None
    assert g.find(t.s, 'u2').c.ex is False, 'Magma Wurm: enters ready'


def test_origins_raging_soul_elder_farron():
    G = fresh(['Raging Soul', 'Wizened Elder', 'Captain Farron', 'Noxus Hopeful'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    Z.base.extend([card(s, 'rs', 'Raging Soul', P), card(s, 'we', 'Wizened Elder', P)])
    assert not g.kwOf(s, g.find(s, 'rs').c).ganking, 'no discard yet'
    Z.hand.append(card(s, 'x', 'Noxus Hopeful', P))
    s.fxQueue = [O(who='self', kind='discard', n=1, by=P, card='t')]
    g.runFx(s)
    if s.pending:
        A(s, type='resolve', seat=P, iids=['x'])
    k = g.kwOf(s, g.find(s, 'rs').c)
    assert k.ganking and k.assault, 'Raging Soul after a discard'
    we = g.find(s, 'we').c
    m0 = g.hp(s, we)
    g.buff(s, we)
    assert g.hp(s, we) == m0 + 2, 'Wizened Elder: buff +1 and +1 more'
    s.bfs[0].units[P].extend([card(s, 'cf', 'Captain Farron', P), card(s, 'nh', 'Noxus Hopeful', P)])
    assert g.kwOf(s, g.find(s, 'nh').c).assault == 1, 'Captain Farron: [Assault] here'
    assert g.kwOf(s, g.find(s, 'cf').c).assault == 0, 'not himself'


def test_origins_zhonyas():
    G = fresh(["Zhonya's Hourglass", 'Noxus Hopeful'])
    s, P, Z = G.s, G.P, G.Z
    Z.base.append(card(s, 'zh', "Zhonya's Hourglass", P))
    s.bfs[0].units[P].append(card(s, 'u1', 'Noxus Hopeful', P))
    g.kill(s, g.find(s, 'u1'))
    assert g.find(s, 'u1').zone == 'base'
    assert g.find(s, 'u1').c.ex, 'recalled exhausted'
    assert g.find(s, 'zh').zone == 'trash', 'Hourglass killed'


def test_origins_mobilize_scrapheap():
    G = fresh(['Mobilize', 'Scrapheap'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    Z.runeDeck = []
    Z.hand.extend([card(s, 'mb', 'Mobilize', P), card(s, 'sh', 'Scrapheap', P)])
    h0 = len(Z.hand)
    cast(s, P, Op, 'mb')
    assert len(Z.hand) == h0, 'Mobilize: drew 1 instead'
    s.fxQueue = [O(who='self', kind='discard', n=1, by=P, card='t')]
    g.runFx(s)
    if s.pending and s.pending.kind == 'discard':
        A(s, type='resolve', seat=P, iids=['sh'])
    assert g.find(s, 'sh').zone == 'trash'
    assert any('Scrapheap' in l.msg and 'pioche' in l.msg for l in s.log), 'Scrapheap discarded: draw 1'


def test_origins_sky_splitter_wallop_vi():
    G = fresh(['Sky Splitter', 'Wallop', 'Vi, Destructive', 'Noxus Hopeful'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    big = card(s, 'bg', 'Noxus Hopeful', P)
    big.tb = 6
    Z.base.append(big)
    assert g.discount(s, P, by('Sky Splitter')).e == g.hp(s, big), 'Sky Splitter discount = highest Might'
    big.buff = 1
    Z.hand.append(card(s, 'wl', 'Wallop', P))
    for r in Z.runes:
        r.ex = True
    assert A(s, type='play', seat=P, iid='wl', targets=['bg']) is None, 'Wallop free with a buff spent'
    assert big.buff == 0, 'buff spent'
    vi = card(s, 'vi', 'Vi, Destructive', P)
    vi.ex = True
    Z.base.append(vi)
    Z.trash.append(card(s, 't1', 'Noxus Hopeful', P))
    m0 = g.hp(s, vi)
    pass_resolve(s, P, Op)
    assert A(s, type='activate', seat=P, iid='vi', k=0) is None, 'Vi: usable while exhausted'
    assert g.hp(s, vi) == m0 + 1
    assert not any(c.iid == 't1' for c in Z.trash), 'recycled 1'
    assert Z.main[-1].iid == 't1'


# ---- Spiritforged / Proving Grounds ----
def test_sf_gentlemens_duel_blood_money():
    G = fresh(["Gentlemen's Duel", 'Blood Money', 'Noxus Hopeful', 'Trusty Ramhound'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    Z.base.append(card(s, 'a', 'Noxus Hopeful', P))
    s.bfs[0].units[Op].append(card(s, 'b', 'Noxus Hopeful', Op))
    Z.hand.append(card(s, 'gd', "Gentlemen's Duel", P))
    cast(s, P, Op, 'gd', ['a', 'b'])
    assert g.find(s, 'b').zone == 'trash', 'the enemy dies (7 against 4)'
    assert g.find(s, 'a').zone == 'base', 'mine survives'
    s.bfs[1].units[P].append(card(s, 'r', 'Trusty Ramhound', P))
    Z.hand.append(card(s, 'bm', 'Blood Money', P))
    cast(s, P, Op, 'bm', ['r'])
    assert g.find(s, 'r').zone == 'trash'
    assert len([c for c in Z.base if g.cd(s, c).name == 'Gold']) == 2, 'Blood Money: a friendly unit gives 2 Gold'


def test_sf_ramhound_warmonger_laurent():
    G = fresh(['Trusty Ramhound', 'Ancient Warmonger', 'Laurent Bladekeeper', 'Noxus Hopeful'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    r = card(s, 'r', 'Trusty Ramhound', P)
    s.bfs[0].units[P].append(r)
    m0 = g.hp(s, r)
    s.bfs[0].units[P].append(card(s, 'w', 'Ancient Warmonger', P))
    assert g.hp(s, r) == m0 + 1, 'Ramhound +1'
    s.bfs[0].units[Op].extend([card(s, 'e1', 'Noxus Hopeful', Op), card(s, 'e2', 'Noxus Hopeful', Op)])
    assert g.kwOf(s, g.find(s, 'w').c).assault == 2, 'Warmonger: [Assault 2]'
    Z.base.append(card(s, 'l', 'Laurent Bladekeeper', P))
    assert g.kwOf(s, g.find(s, 'l').c).ganking, 'Laurent: Ganking'


def test_sf_minotaur_simian():
    G = fresh(['Minotaur Reckoner', 'Simian Ancestor', 'Noxus Hopeful'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    s.bfs[0].units[P].append(card(s, 'u', 'Noxus Hopeful', P))
    s.bfs[1].units[Op].append(card(s, 'mr', 'Minotaur Reckoner', Op))
    assert 'Minotaur' in (A(s, type='move', seat=P, iid='u', to={'zone': 'base', 'p': P}) or ''), 'no move to base'
    sa = card(s, 'sa', 'Simian Ancestor', P)
    sa.ex = True
    Z.base.append(sa)
    g.buff(s, sa)
    assert sa.ex is False, 'Simian readied'


def test_sf_sudden_storm():
    G = fresh(['Sudden Storm', 'Jaull-Fish'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    big = card(s, 'big', 'Jaull-Fish', Op)
    s.bfs[0].units[Op].append(big)
    s.bfs[0].units[P].append(card(s, 'me', 'Jaull-Fish', P))
    s.showdown = O(bf=0, att=Op, focus=P, passes=0, fresh=False, last=None)
    Z.hand.append(card(s, 'ss', 'Sudden Storm', P))
    s.auto[P] = False
    assert A(s, type='play', seat=P, iid='ss', targets=['big']) is None
    pass_resolve(s, P, Op)
    assert big.dmg == 4, 'attacking: 4 damage'


# ---- Unleashed ----
def test_un_smite_dread():
    G = fresh(['Smite', 'Existential Dread', 'Noxus Hopeful'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    v = card(s, 'v', 'Noxus Hopeful', Op)
    v.dmg = 1
    s.bfs[0].units[Op].append(v)
    Z.hand.append(card(s, 'sm', 'Smite', P))
    cast(s, P, Op, 'sm', ['v'])
    assert g.find(s, 'v').zone == 'banish', 'Smite banishes'
    a = card(s, 'at', 'Noxus Hopeful', Op)
    a.st = True
    s.bfs[1].units[Op].append(a)
    s.bfs[1].units[P].append(card(s, 'd', 'Noxus Hopeful', P))
    s.showdown = O(bf=1, att=Op, focus=P, passes=0, fresh=False, last=None)
    Z.hand.append(card(s, 'ed', 'Existential Dread', P))
    cast(s, P, Op, 'ed', ['at'])
    assert g.find(s, 'at').zone == 'hand', 'Dread: back to hand'


def test_un_stare_down_smoke_mirrors():
    G = fresh(['Stare Down', 'Smoke and Mirrors', 'Noxus Hopeful', 'Yeti Brawler'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    s.bfs[0].units[P].append(card(s, 'y', 'Yeti Brawler', P))
    s.bfs[1].units[Op].extend([card(s, 'e1', 'Noxus Hopeful', Op), card(s, 'e2', 'Yeti Brawler', Op)])
    xp0 = s.players[P].xp or 0
    Z.hand.append(card(s, 'sd', 'Stare Down', P))
    cast(s, P, Op, 'sd', ['y'])
    if s.pending and s.pending.kind == 'bf':
        A(s, type='resolve', seat=P, bf=1)
    assert g.find(s, 'e1').zone == 'base', 'weaker enemy sent home'
    assert g.find(s, 'e2').zone == 'bf', 'equal Might stays'
    assert s.players[P].xp == xp0 + 1, '+1 XP'
    t = card(s, 't', 'Noxus Hopeful', P)
    t.tmpT = True
    Z.base.append(t)
    Z.hand.append(card(s, 'sm2', 'Smoke and Mirrors', P))
    cast(s, P, Op, 'sm2', ['t', 'y'])
    assert g.find(s, 't').zone == 'bf', 'Temporary unit moved to the battlefield'
    assert g.find(s, 'y').zone == 'base', 'the other one to base'


def test_un_hwei_atakhan():
    G = fresh(['Hwei, Brooding Painter', 'Noxus Hopeful', 'Atakhan'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    hw = card(s, 'hw', 'Hwei, Brooding Painter', P)
    s.bfs[0].units[P].append(hw)
    del Z.hand[:]
    Z.hand.append(card(s, 'nh', 'Noxus Hopeful', P))
    m0 = g.hp(s, hw)
    s.fxQueue = [O(who='self', kind='discard', n=1, then='hwei', by=P, card='Hwei, Brooding Painter', src='hw')]
    g.runFx(s)
    assert g.hp(s, hw) == m0 + 3, 'Hwei +3 (a unit discarded)'
    s.bfs[1].units[Op].extend([card(s, 'o1', 'Noxus Hopeful', Op), card(s, 'o2', 'Noxus Hopeful', Op)])
    s.players[Op].zones.base.append(card(s, 'o3', 'Noxus Hopeful', Op))
    s.fxQueue = [O(who='opp', kind='sacrifice', here=True, bfAt=1, by=P, card='Atakhan')]
    g.runFx(s)
    assert A(s, type='resolve', seat=Op, iids=['o3']), 'a unit elsewhere is refused'
    assert A(s, type='resolve', seat=Op, iids=['o1']) is None
    assert g.find(s, 'o1').zone == 'trash'


def test_un_bone_skewer_ashe():
    G = fresh(['Bone Skewer', 'Noxus Hopeful', 'Ashe, Focused'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    s.players[Op].zones.hand.append(card(s, 'oh', 'Noxus Hopeful', Op))
    Z.hand.append(card(s, 'bs', 'Bone Skewer', P))
    cast(s, P, Op, 'bs', [])
    if s.pending and s.pending.kind == 'bf':
        A(s, type='resolve', seat=P, bf=0)
    assert s.pending and s.pending.kind == 'pick'
    A(s, type='resolve', seat=P, iids=['oh'])
    f = g.find(s, 'oh')
    assert f.zone == 'bf' and f.bf == 0 and f.c.st, 'stunned'
    s.players[Op].zones.hand.append(card(s, 'oh2', 'Noxus Hopeful', Op))
    s.fxQueue = [J({'who': 'self', 'kind': 'pick', 'from': 'oppHand', 'then': 'asheBanish', 'reveal': True, 'by': P, 'card': 'Ashe, Focused'})]
    g.runFx(s)
    A(s, type='resolve', seat=P, iids=['oh2'])
    assert g.find(s, 'oh2').zone == 'banish' and g.find(s, 'oh2').c.ashe


def test_un_statics_neophyte_pigeons_monch_newtfish():
    G = fresh(['Prepared Neophyte', 'Crimson Pigeons', 'Monch', 'Wily Newtfish', 'Noxus Hopeful'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    pn = card(s, 'pn', 'Prepared Neophyte', P)
    Z.base.append(pn)
    m0 = g.hp(s, pn)
    s.spell4 = O({P: s.turn})
    assert g.hp(s, pn) == m0 + 4
    cp = card(s, 'cp', 'Crimson Pigeons', P)
    s.bfs[0].units[P].extend([cp, card(s, 'x', 'Noxus Hopeful', P)])
    s.bfs[0].units[Op].append(card(s, 'y', 'Noxus Hopeful', Op))
    c0 = g.hp(s, cp)
    s.showdown = O(bf=0, att=P, focus=Op, passes=0, fresh=False, last=None)
    assert g.hp(s, cp) == c0 + 2, 'Pigeons +2'
    s.showdown = None
    d0 = g.discount(s, P, by('Monch'))
    g.find(s, 'y').c.st = True
    d1 = g.discount(s, P, by('Monch'))
    assert ((d1 and d1.e) or 0) - ((d0 and d0.e) or 0) == 2, 'Monch: 2 less'
    wn = card(s, 'wn', 'Wily Newtfish', P)
    Z.base.append(wn)
    s.fxQueue = [O(who='self', kind='xp', n=1, by=P, card='t')]
    g.runFx(s)
    assert g.kwOf(s, wn).ganking, 'Newtfish: Ganking after gaining XP'


def test_un_rumble_hotheaded():
    G = fresh(['Rumble, Hotheaded', 'Mega-Mech', 'Noxus Hopeful'])
    s, P, Z = G.s, G.P, G.Z
    rb = card(s, 'rb', 'Rumble, Hotheaded', P)
    s.bfs[0].units[P].extend([rb, card(s, 'nh', 'Noxus Hopeful', P)])
    Z.trash.append(card(s, 'mm', 'Mega-Mech', P))
    s.fxQueue = [O(e, by=P, card='Rumble, Hotheaded', src='rb', bfAt=0) for e in R.triggerFx(by('Rumble, Hotheaded'), 'conquer')]
    g.runFx(s)
    assert s.pending and s.pending.kind == 'confirm'
    A(s, type='resolve', seat=P, yes=True)
    if s.pending and s.pending.kind == 'target':
        A(s, type='resolve', seat=P, iids=['nh'])
    assert g.find(s, 'nh').zone == 'main', 'recycled'
    assert s.pending and s.pending.kind == 'pick'
    A(s, type='resolve', seat=P, iids=['mm'])
    assert g.find(s, 'mm').zone == 'base', 'Mega-Mech played from the trash'


# ---- Vendetta ----
def test_ve_frostcoat_apprentice_roar():
    G = fresh(['Frostcoat Mother', 'Apprentice Mage', 'Guttural Roar'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    Z.base.append(card(s, 'fm', 'Frostcoat Mother', P))
    assert g.empCost(s, P, g.find(s, 'fm')).e == max(0, 12 - len(g.runesOf(s, P))), 'Frostcoat: 12 minus my runes'
    am = card(s, 'am', 'Apprentice Mage', P)
    Z.base.append(am)
    s.auto[P] = False
    assert A(s, type='empower', seat=P, iid='am') is None
    s.auto[P] = True
    assert am.emp
    assert s.pending and s.pending.kind == 'predict', 'Predict 2 on becoming Empowered'
    A(s, type='resolve', seat=P, iids=[])
    m0 = g.hp(s, am)
    Z.hand.append(card(s, 'gr', 'Guttural Roar', P))
    cast(s, P, Op, 'gr', ['am'])
    assert g.hp(s, am) == m0 + 4, 'Roar: +4 on an Empowered unit'


def test_ve_consuming_curse_ol_poro_pakaa():
    G = fresh(['Consuming Curse', 'Noxus Hopeful', "Ol' Poro", 'Pakaa Protector'])
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    v = card(s, 'v', 'Noxus Hopeful', Op)
    s.bfs[0].units[Op].append(v)
    Z.trash.append(card(s, 'cc0', 'Consuming Curse', P))
    Z.hand.append(card(s, 'cc', 'Consuming Curse', P))
    cast(s, P, Op, 'cc', ['v'])
    assert v.dmg == 3, '2 + 1 per other copy in the trash'
    s.players[P].tn = 2
    Z.hand.append(card(s, 'op', "Ol' Poro", P))
    assert 'premiers tours' in (A(s, type='play', seat=P, iid='op') or ''), "Ol' Poro refused"
    pk = card(s, 'pk', 'Pakaa Protector', P)
    s.bfs[1].units[P].append(pk)
    Z.main.insert(0, card(s, 'top', 'Consuming Curse', P))
    m0 = g.hp(s, pk)
    s.fxQueue = [O(who='self', kind='pakaa', by=P, card='Pakaa Protector', src='pk')]
    g.runFx(s)
    assert g.find(s, 'top').zone == 'trash'
    assert g.hp(s, pk) == m0 + 2, 'Pakaa: not a unit, +2'


def test_ve_repair_specialist_shadowblade():
    G = fresh(['Repair Specialist', 'Shadowblade Lurker', 'Platewyrm Egg'])
    s, P, Z = G.s, G.P, G.Z
    rs = card(s, 'rs', 'Repair Specialist', P)
    Z.base.extend([rs, card(s, 'g1', 'Platewyrm Egg', P), card(s, 'g2', 'Platewyrm Egg', P)])
    assert g.kwOf(s, rs).assault == 2, 'Assault 2 with two gear'
    Z.trash.append(card(s, 'sl', 'Shadowblade Lurker', P))
    d = g.discount(s, P, by('Shadowblade Lurker'))
    assert d and d.e == 2


# ---- Radiance ----
def test_ra_supernova_burn_away():
    G = fresh(['Supernova', 'Burn Away', 'Noxus Hopeful', 'Yeti Brawler'], fix=True)
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    s.bfs[0].units[Op].append(card(s, 'y', 'Yeti Brawler', Op))
    h0 = len(Z.hand)
    Z.hand.append(card(s, 'sn', 'Supernova', P))
    cast(s, P, Op, 'sn', ['y'])
    assert g.find(s, 'y').zone == 'trash'
    assert len(Z.hand) == h0 + 2, 'draw 2'
    sm = card(s, 'sm', 'Noxus Hopeful', Op)
    sm.tb = -1
    s.bfs[0].units[Op].append(sm)
    Z.hand.append(card(s, 'ba', 'Burn Away', P))
    cast(s, P, Op, 'ba', ['sm'])
    assert g.find(s, 'sm').zone == 'banish'


def test_ra_improvised_projectile_storm_raptor():
    G = fresh(['Improvised Projectile', 'Bottled Constellation', 'Noxus Hopeful', 'Storm Raptor'], fix=True)
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    Z.base.append(card(s, 'bc', 'Bottled Constellation', P))
    v = card(s, 'v', 'Noxus Hopeful', Op)
    v.st = True
    s.bfs[0].units[Op].append(v)
    s.bfs[0].units[P].append(card(s, 'sr', 'Storm Raptor', P))
    h0 = len(Z.hand)
    Z.hand.append(card(s, 'ip', 'Improvised Projectile', P))
    cast(s, P, Op, 'ip', ['bc', 'v'])
    assert g.find(s, 'v').zone == 'trash', '10 damage'
    assert len(Z.hand) == h0 + 1, 'Storm Raptor: draw 1'


def test_ra_traveler_sentry_curator():
    G = fresh(['Overloaded Traveler', 'Banner of Conquest', 'Clanging Sentry', 'Bubble Bot', 'Watchful Curator'], fix=True)
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    t = card(s, 'ot', 'Overloaded Traveler', P)
    s.bfs[0].units[P].append(t)
    m0 = g.hp(s, t)
    s.bfs[0].gear = O(p1=[], p2=[])
    s.bfs[0].gear[P].append(card(s, 'bn', 'Banner of Conquest', P))
    assert g.hp(s, t) == m0 + 1, 'Traveler +1'
    Z.base.append(card(s, 'cs', 'Clanging Sentry', P))
    bb = card(s, 'bb', 'Bubble Bot', P)
    Z.base.append(bb)
    assert (g.kwOf(s, bb).disarm or 0) >= 1, 'Mech Disarm'
    Z.base.append(card(s, 'wc', 'Watchful Curator', P))
    assert g.deflectCost(s, Op, 'bn', None) == 1, 'gear Deflect'


def test_ra_elnuk_herd_hand_and_hidden():
    G = fresh(['Elnuk Herd', 'Sett, Kingpin'], fix=True)
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    st = card(s, 'st', 'Sett, Kingpin', P)
    Z.base.append(st)
    m0 = g.hp(s, st)
    Z.hand.append(card(s, 'eh', 'Elnuk Herd', P))
    assert A(s, type='play', seat=P, iid='eh') is None
    pass_resolve(s, P, Op)
    assert g.hp(s, st) == m0 + 3, 'Elnuk Herd from hand: +3'
    G = fresh(['Elnuk Herd', 'Sett, Kingpin'], fix=True)
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    st = card(s, 'st', 'Sett, Kingpin', P)
    s.bfs[0].units[P].append(st)
    m0 = g.hp(s, st)
    eh = card(s, 'eh', 'Elnuk Herd', P)
    eh.hidT = 0
    s.turn = 3
    s.bfs[0].hidden = [eh]
    r = A(s, type='play', seat=P, iid='eh')
    pass_resolve(s, P, Op)
    assert r is None
    assert g.hp(s, st) == m0 + 3, 'Elnuk Herd from hidden: +3'
    assert g.find(s, 'eh').zone == 'main', 'recycled'


def test_ra_nami_akali():
    G = fresh(['Nami, Headstrong', 'Noxus Hopeful', 'Akali, Brash'], fix=True)
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    s.bfs[0].units[P].append(card(s, 'nm', 'Nami, Headstrong', P))
    s.fxQueue = [O(who='self', kind='namiNext', by=P, card='Nami, Headstrong', src='nm')]
    g.runFx(s)
    Z.hand.append(card(s, 'nh', 'Noxus Hopeful', P))
    cast(s, P, Op, 'nh', [])
    nh = g.find(s, 'nh').c
    assert nh.ex is False, 'Nami: ready'
    assert nh.buff > 0, 'Nami: buffed'
    top = Z.main[0]
    s.fxQueue = [O(who='self', kind='anvil', by=P, card='Akali, Brash', src='nm')]
    g.runFx(s)
    assert Z.banish[0] is top
    assert top.anvil == P, 'Akali: the banished card can be played'


def test_ra_goatherd_kaisa():
    G = fresh(['Stalwart Goatherd', 'Bottled Constellation', 'Glowstone', "Kai'Sa, Rebel", 'Cleave'], fix=True)
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    s.players[Op].zones.base.extend([card(s, 'bc', 'Bottled Constellation', Op), card(s, 'gs', 'Glowstone', Op)])
    Z.hand.append(card(s, 'sg', 'Stalwart Goatherd', P))
    cast(s, P, Op, 'sg', [])
    assert A(s, type='resolve', seat=P, yes=True) is None
    if s.pending:
        assert A(s, type='resolve', seat=P, iids=['bc']) is not None or g.find(s, 'bc').zone == 'base', 'cost 10: not a target'
    if s.pending:
        A(s, type='resolve', seat=P, iids=['gs'])
    assert g.find(s, 'gs').zone == 'trash', 'Glowstone killed'
    assert g.find(s, 'bc').zone == 'base', 'Constellation kept'
    del Z.hand[:]
    Z.hand.append(card(s, 'cl', 'Cleave', P))
    for r in s.players[P].zones.runes:
        r.ex = False
    s.bfs[1].units[P].append(card(s, 'ks', "Kai'Sa, Rebel", P))
    s.showdown = None
    s.chain = [O()]
    assert g.canRespond(s, P) is False, 'no Reaction outside a showdown'
    s.showdown = O(bf=1)
    assert g.canRespond(s, P) is True, "Kai'Sa: spells are [Reaction]"


def test_rengar_pridestalker_once_per_unit():
    G = legend_game('Rengar, Pridestalker')
    s, P, Z = G.s, G.P, G.Z
    s.cd[by('Noxus Hopeful').id] = by('Noxus Hopeful')
    h = card(s, 'rh', 'Noxus Hopeful', P)
    Z.hand.append(h)
    Z.base.append(card(s, 'r0', 'Noxus Hopeful', P))
    m0 = g.hp(s, h)
    assert A(s, type='play', seat=P, iid='rh', to='base') is None
    asks = 0
    for i in range(5):
        if not s.pending:
            break
        asks += 1
        A(s, type='resolve', seat=s.pending.to, iids=['rh'])
    assert asks == 1, 'Rengar asks once'
    assert g.hp(s, h) == m0 + 1, '+1 only'


def _champ_fresh():
    G = legend_game('Annie, Dark Child')
    for b in G.s.bfs:
        b.units.p1 = []
        b.units.p2 = []
        b.ctrl = None
        b.hidden = []
    return G


def _put(s, iid, n, p, where):
    s.cd[by(n).id] = by(n)
    c = mkc(iid, by(n).id, p)
    (s.players[p].zones.base if where == 'base' else s.bfs[where].units[p]).append(c)
    return c


def test_champions():
    for emp in (False, True):
        G = _champ_fresh()
        s, P = G.s, G.P
        n = _put(s, 'na', 'Nasus, Ascended', P, 'base')
        n.emp = emp
        sc = s.players[P].score
        assert A(s, type='move', seat=P, iid='na', to={'bf': 0, 'side': P}) is None
        assert s.players[P].score - sc == (2 if emp else 1), 'Nasus conquers'
    G = _champ_fresh()
    s, P, Op = G.s, G.P, G.O
    _put(s, 'ga', 'Galio, Indefatigable', Op, 0)
    _put(s, 'sk', 'Shipyard Skulker', P, 0)
    assert A(s, type='fight', seat=P, bf=0, att=P) is None
    assert g.find(s, 'sk').zone != 'trash', 'Galio deals no combat damage'
    G = _champ_fresh()
    s, P = G.s, G.P
    m = _put(s, 'mu', 'Dr. Mundo, Expert', P, 'base')
    k = len(s.players[P].zones.trash)
    assert g.hp(s, m) == (by('Dr. Mundo, Expert').might or 0) + k, 'Dr. Mundo: + cards in trash'
    G = _champ_fresh()
    s, P = G.s, G.P
    f = _put(s, 'fi', 'Fiora, Victorious', P, 'base')
    assert not g.kwOf(s, f).ganking, 'Fiora: no Ganking while not Mighty'
    f.tb = 5 - g.hp(s, f)
    assert g.kwOf(s, f).ganking and g.kwOf(s, f).shield >= 1, 'Fiora: Ganking and Shield while Mighty'
    G = _champ_fresh()
    s, P = G.s, G.P
    so, sk = _put(s, 'so', 'Soraka, Wanderer', P, 0), _put(s, 'sk', 'Shipyard Skulker', P, 0)
    assert g.hp(s, so) > g.hp(s, sk)
    assert A(s, type='kill', seat=P, iid='sk') is None
    assert g.find(s, 'sk').zone == 'base', 'Soraka: the weaker ally is recalled instead of dying'
    G = _champ_fresh()
    s, P = G.s, G.P
    y = _put(s, 'ya', 'Yasuo, Windrider', P, 'base')
    sc = s.players[P].score
    for to in ({'bf': 0, 'side': P}, {'bf': 1, 'side': P}, {'zone': 'base', 'p': P}):
        y.ex = False
        assert A(s, type='move', seat=P, iid='ya', to=to) is None
    assert s.players[P].score - sc == 3, 'Yasuo: two conquests + 1 point on his third move'


def test_guardian_angel():
    G = setup('Hextech Ray', ['Guardian Angel', 'Bewitching Spirit'])
    s, P, Op = G.s, G.P, G.O
    u = mkc('gu', by('Bewitching Spirit').id, Op)
    s.bfs[0].units[Op].append(u)
    s.players[Op].zones.base.append(O(iid='ga', cid=by('Guardian Angel').id, owner=Op, ex=False, att='gu'))
    assert A(s, type='play', seat=P, iid='sg', targets=['gu']) is None
    pass_resolve(s, P, Op)
    assert g.find(s, 'gu').zone == 'base', 'recalled, alive'
    assert u.ex and not u.dmg, 'exhausted and healed'
    assert g.find(s, 'ga').zone == 'trash', 'Guardian Angel died instead'


def test_ravenbloom_student_only_on_resolve():
    for countered in (True, False):
        G = setup('Discipline', ['Ravenbloom Student', 'Defy'])
        s, P, Op = G.s, G.P, G.O
        s.players[P].zones.base.append(mkc('rs', by('Ravenbloom Student').id, P))
        s.players[Op].zones.hand.append(O(iid='df', cid=by('Defy').id, owner=Op, ex=False))
        assert A(s, type='play', seat=P, iid='sg', targets=['rs']) is None
        if countered:
            assert A(s, type='play', seat=Op, iid='df') is None
            A(s, type='chainPass', seat=P)
            A(s, type='chainResolve', seat=Op)
        else:
            pass_resolve(s, P, Op)
        plus = len([l for l in s.log if 'Ravenbloom Student' in l.msg])
        assert (plus == 0) if countered else (plus > 0)
