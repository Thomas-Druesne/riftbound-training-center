"""test.js, real cards: battlefields, legends, keywords and the second signature-spell block. Left out (AI not ported
yet): the pro mulligan, Charm's tvMain, phaseMain plays (Rampage, Blitzcrank, Heron, threatened battlefield) and
searchAttack. For Riven the action the AI picks is applied directly."""
import re

from riftbound import game as g
from riftbound import rules as R
from riftbound.jsobj import O
from helpers import A, mkc, other, real
from test_real_cards import by, card
from test_signature_sweeps import legend_game, pass_resolve


def allc():
    return real()[0]


def first(pred):
    return next(c for c in allc() if pred(c))


def txt(c):
    return c.text or ''


def runes_by_name():
    out = {}
    for r in allc():
        if r.type == 'Rune' and re.search(r' Rune$', r.name):
            out[r.name] = r
    return out.values()


def logs(s, pat):
    return any(re.search(pat, l.msg) for l in s.log)


def test_ravenbloom_conservatory():
    G = legend_game('Annie, Dark Child')
    s, P, Op = G.s, G.P, G.O
    rc = by('Ravenbloom Conservatory')
    s.cd[rc.id] = rc
    s.bfs[0].card = O(iid='rcv', cid=rc.id, owner=Op)
    s.bfs[0].units[P] = []
    s.bfs[0].units[Op] = []
    G.unit('d1', 0, Op)
    s.bfs[0].ctrl = Op
    s.players[Op].zones.main.insert(0, card(s, 'top', 'Hextech Ray', Op))
    G.unit('a1', 'base', P)
    assert A(s, type='move', seat=P, iid='a1', to={'bf': 0, 'side': P}) is None
    assert g.find(s, 'top').zone == 'hand'
    assert s.shown and s.shown.by == Op, 'both players see the revealed card'


def set_bf(s, i, n):
    b = by(n)
    s.cd[b.id] = b
    s.bfs[i].card = O(iid='bf' + str(i), cid=b.id, owner='p1')


def plain(s, iid, p):
    c = card(s, iid, 'Forsaken Baccai', p)
    s.cd[c.cid] = by('Forsaken Baccai')
    return c


def test_vaults_of_helia():
    G = legend_game('Annie, Dark Child')
    s, P, Z = G.s, G.P, G.Z
    Z.hand.append(plain(s, 'u', P))
    del Z.runes[2:]
    s.vaults = O(p=P, turn=s.turn)
    assert 'Pas assez' in (A(s, type='play', seat=P, iid='u') or ''), 'Vaults of Helia: 2 energy is not enough'
    del s['vaults']
    assert A(s, type='play', seat=P, iid='u') is None


def test_firelights_hideout():
    G = legend_game('Annie, Dark Child')
    s, P, Z = G.s, G.P, G.Z
    Z.hand.append(plain(s, 'u', P))
    s.accelNext = O(p=P, turn=s.turn)
    assert A(s, type='play', seat=P, iid='u') is None
    assert s.pending and s.pending.kind == 'confirm', 'Accelerate offered'
    assert A(s, type='resolve', seat=P, yes=True) is None
    assert g.find(s, 'u').c.ex is False
    assert not s.accelNext


def test_black_rose_sanctum():
    G = legend_game('Annie, Dark Child')
    s, P, Op = G.s, G.P, G.O
    set_bf(s, 0, 'Black Rose Sanctum')
    s.bfs[0].units[P] = []
    s.bfs[0].units[Op] = []
    G.unit('a1', 0, P)
    G.unit('a2', 0, P)
    G.unit('d1', 0, Op).tb = 20
    assert A(s, type='fight', seat=P, bf=0, att=P) is None
    assert g.find(s, 'a1').zone == 'trash' and g.find(s, 'a2').zone == 'trash'
    assert len([c for c in s.players[P].zones.base if g.cd(s, c).name == 'Recruit']) == 1, 'one Recruit a turn'


def test_combat_damage_assignment_and_tank():
    for tank in (False, True):
        G = legend_game('Annie, Dark Child')
        s, P, Op = G.s, G.P, G.O
        s.bfs[0].units[P] = []
        s.bfs[0].units[Op] = []

        def might(c, m):
            c.tb = m - g.hp(s, c)
            return c
        might(G.unit('a1', 0, P), 3)
        might(G.unit('d1', 0, Op), 2)
        might(G.unit('d2', 0, Op), 2)
        if tank:
            g.find(s, 'd1').c.tt = True
        assert A(s, type='fight', seat=P, bf=0, att=P) is None
        if tank:
            assert not s.pending, 'Tank: no choice'
            assert g.find(s, 'd1').zone == 'trash'
            continue
        assert s.pending and s.pending.kind == 'assign' and s.pending.to == P
        assert A(s, type='endTurn', seat=P), 'the fight waits for the choice'
        assert A(s, type='resolve', seat=P, iids=['d2']) is None
        assert g.find(s, 'd2').zone == 'trash'
        assert g.find(s, 'd1').zone == 'bf', 'd1 survives'


def test_back_alley_bar():
    G = legend_game('Annie, Dark Child')
    s, P = G.s, G.P
    set_bf(s, 0, 'Back-Alley Bar')
    u = G.unit('m1', 0, P)
    s.bfs[0].ctrl = P
    assert A(s, type='move', seat=P, iid='m1', to={'p': P, 'zone': 'base'}) is None
    assert u.tb == 1


def test_bandle_tree_two_hidden():
    G = legend_game('Teemo, Swift Scout')
    s, P, Z = G.s, G.P, G.Z
    set_bf(s, 0, 'Bandle Tree')
    G.unit('m1', 0, P)
    s.bfs[0].ctrl = P
    for i in ('h1', 'h2', 'h3'):
        Z.hand.append(card(s, i, 'Elnuk Herd', P))
    s.cd[by('Elnuk Herd').id] = by('Elnuk Herd')
    assert A(s, type='hide', seat=P, iid='h1', bf=0) is None
    assert A(s, type='hide', seat=P, iid='h2', bf=0) is None
    assert A(s, type='hide', seat=P, iid='h3', bf=0), 'not three'


def test_altar_of_blood():
    for yes in (True, False):
        G = legend_game('Annie, Dark Child')
        s, P, Op = G.s, G.P, G.O
        set_bf(s, 0, 'Altar of Blood')
        s.bfs[0].units[P] = []
        s.bfs[0].units[Op] = []
        G.unit('a1', 0, P)
        G.unit('d1', 0, Op).tb = 20
        assert A(s, type='fight', seat=P, bf=0, att=P) is None
        assert s.pending and s.pending.to == P, 'Altar of Blood: pay 3 Power?'
        assert A(s, type='resolve', seat=P, yes=yes) is None
        assert g.find(s, 'a1').zone == ('base' if yes else 'trash')


def test_black_market():
    G = legend_game('Annie, Dark Child')
    s, P, Z = G.s, G.P, G.Z
    set_bf(s, 1, 'Black Market')
    h = len(Z.hand)
    assert A(s, type='bfAbility', seat=P, bf=1) is None
    assert len(Z.hand) == h + 1
    assert A(s, type='bfAbility', seat=P, bf=1), 'once a turn'


def test_void_gate():
    G = legend_game('Annie, Dark Child')
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    set_bf(s, 0, 'Void Gate')
    t = G.unit('t1', 0, Op)
    t.tb = 20
    Z.hand.append(card(s, 'hr', 'Hextech Ray', P))
    s.cd[by('Hextech Ray').id] = by('Hextech Ray')
    assert A(s, type='play', seat=P, iid='hr', targets=['t1']) is None
    pass_resolve(s, P, Op)
    assert t.dmg == 4, 'Hextech Ray 3 + 1 (Void Gate)'


def test_reveal_2_then_predict():
    G = legend_game('Annie, Dark Child')
    s, P = G.s, G.P
    assert A(s, type='revealTop', seat=P, n=2) is None
    assert len(s.shown.cids) == 2 and s.pending.kind == 'predict'


def test_vex_apathetic():
    G = legend_game('Nasus, Curator of the Sands')
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    vx = by('Vex, Apathetic')
    s.cd[vx.id] = vx
    s.bfs[1].units[Op].append(mkc('vx', vx.id, Op))
    u = first(lambda c: not c.alt and c.type == 'Unit' and c.supertype != 'Token' and (c.energy or 0) <= 3 and not c.power
              and not re.search(r'Accelerate|enter ready', txt(c), re.I))
    s.cd[u.id] = u
    Z.hand.append(O(iid='vu', cid=u.id, owner=P, ex=False))
    assert A(s, type='play', seat=P, iid='vu') is None
    c = g.find(s, 'vu').c
    c.ex = False
    assert c.st, 'Vex: the unit played is stunned'
    assert 'ne peut pas se déplacer' in (A(s, type='move', seat=P, iid='vu', to={'bf': 0, 'side': P}) or '')


def test_accelerate_asked_on_arrival():
    for yes in (True, False):
        G = legend_game('Nasus, Curator of the Sands')
        s, P, Z = G.s, G.P, G.Z
        ac = first(lambda c: not c.alt and c.type == 'Unit' and '[Accelerate]' in txt(c) and (c.energy or 0) <= 4 and not c.power)
        s.cd[ac.id] = ac
        Z.hand.append(O(iid='acc', cid=ac.id, owner=P, ex=False))
        for r in runes_by_name():
            s.cd[r.id] = r
            Z.runes.append(O(iid='y' + r.id, cid=r.id, owner=P, ex=False))
        free0 = len([r for r in Z.runes if not r.ex])
        assert A(s, type='play', seat=P, iid='acc') is None
        assert s.pending and s.pending.kind == 'confirm' and 'Accelerate' in s.pending.text
        assert g.find(s, 'acc').c.ex, 'exhausted until answered'
        A(s, type='resolve', seat=P, yes=yes)
        assert (not g.find(s, 'acc').c.ex) == yes
        assert len([r for r in Z.runes if not r.ex]) < free0, 'the card was paid'


def _empyrean(G):
    s, P, Z = G.s, G.P, G.Z
    for n in ('The Empyrean', 'Hush'):
        s.cd[by(n).id] = by(n)
    while len(Z.runes) < 10:
        Z.runes.append(O(Z.runes[0], iid='fx' + str(len(Z.runes))))


def test_empyrean_with_nasus():
    G = legend_game('Nasus, Curator of the Sands')
    s, P, Z = G.s, G.P, G.Z
    _empyrean(G)
    del Z.hand[:]
    Z.hand.extend([O(iid='emp', cid=by('The Empyrean').id, owner=P, ex=False), O(iid='hsh', cid=by('Hush').id, owner=P, ex=False)])
    h0 = len(Z.hand)
    assert A(s, type='play', seat=P, iid='emp') is None
    assert logs(s, 'montre Hush'), 'Show Off: the card with the most Power for the Predict'
    assert s.pending and s.pending.card == 'Nasus, Curator of the Sands', 'Nasus asks first'
    A(s, type='resolve', seat=P, yes=True)
    assert s.pending and s.pending.kind == 'predict' and len(s.pending.cards) == 2, 'Predict 2'
    A(s, type='resolve', seat=P, iids=[])
    assert len(Z.hand) == h0 - 1 + 2, 'then draw 2'
    n2 = legend_game('Nasus, Curator of the Sands')
    _empyrean(n2)
    n2.Z.hand.extend([O(iid='emp', cid=by('The Empyrean').id, owner=n2.P, ex=False), O(iid='hsh', cid=by('Hush').id, owner=n2.P, ex=False)])
    other1 = n2.unit('sh1')
    assert A(n2.s, type='play', seat=n2.P, iid='emp', show='sh1') is None
    assert any(('montre ' + g.cd(n2.s, other1).name) in l.msg for l in n2.s.log), 'Show Off: the card chosen'


def test_ekko():
    G = legend_game('Ekko, Boy Who Shattered Time')
    s, P, Z, L = G.s, G.P, G.Z, G.L
    assert A(s, type='activate', seat=P, iid='lg', k=1), 'disempower needs Empowered'
    assert A(s, type='activate', seat=P, iid='lg', k=0) is None
    assert L.emp, 'Ekko empowered'
    L.ex = False
    assert A(s, type='activate', seat=P, iid='lg', k=1) is None
    assert not L.emp and s.unitDisc, 'discount set'
    u = next(x for x in Z.main if g.cd(s, x).type == 'Unit' and (g.cd(s, x).energy or 0) >= 3)
    Z.main.remove(u)
    Z.hand.append(u)
    assert A(s, type='play', seat=P, iid=u.iid) is None
    assert u.killEnd == s.turn, 'marked'
    while s.pending:
        A(s, type='resolve', seat=s.pending.to, yes=False, iids=[])
    A(s, type='endTurn', seat=P)
    assert g.find(s, u.iid).zone == 'trash', 'killed at end of turn'


def test_yasuo_mf_shen():
    G = legend_game('Yasuo, Unforgiven')
    s, P = G.s, G.P
    G.unit('y1')
    assert A(s, type='activate', seat=P, iid='lg', targets=['y1'], bf=1) is None
    assert g.find(s, 'y1').bf == 1, 'Yasuo: to a battlefield'
    s.players[P].zones.legend[0].ex = False
    assert A(s, type='activate', seat=P, iid='lg', targets=['y1']) is None
    assert g.find(s, 'y1').zone == 'base', 'Yasuo: back to base'
    m = legend_game('Miss Fortune, Bounty Hunter')
    m.unit('mf')
    assert A(m.s, type='activate', seat=m.P, iid='lg', targets=['mf']) is None
    assert g.find(m.s, 'mf').c.tg, 'Ganking this turn'
    sh = legend_game('Shen, Eye of Twilight')
    sh.unit('sh')
    assert A(sh.s, type='activate', seat=sh.P, iid='lg', targets=['sh']) is None
    assert g.find(sh.s, 'sh').c.tt, 'Tank this turn'


def test_jax_attaches():
    G = legend_game('Jax, Grandmaster at Arms')
    s, P, Z = G.s, G.P, G.Z
    G.unit('jx')
    sw = by("Doran's Blade")
    s.cd[sw.id] = sw
    Z.base.append(O(iid='sw', cid=sw.id, owner=P, ex=False))
    assert A(s, type='activate', seat=P, iid='lg', k=0, targets=['sw', 'jx']) is None
    assert g.find(s, 'sw').c.att == 'jx'


def test_irelia_readies():
    G = legend_game('Irelia, Blade Dancer')
    s, P, Z, L = G.s, G.P, G.Z, G.L
    u = G.unit('ir')
    u.ex = True
    sp = by('Twilight Shroud')
    s.cd[sp.id] = sp
    Z.hand.append(O(iid='sp', cid=sp.id, owner=P, ex=False))
    assert A(s, type='play', seat=P, iid='sp', targets=['ir']) is None
    pass_resolve(s, P, other(P))
    assert s.pending and s.pending.kind == 'confirm', 'Irelia asks'
    assert A(s, type='resolve', seat=P, yes=True) is None
    assert not u.ex and L.ex


def test_sett_saves_buffed():
    G = legend_game('Sett, The Boss')
    s, P, L = G.s, G.P, G.L
    u = G.unit('st', 0)
    u.buff = 1
    assert A(s, type='damage', seat=P, iid='st', n=20) is None
    assert [g.find(s, 'st').zone, u.buff, u.ex, L.ex] == ['base', 0, True, True]


def test_ivern_vi():
    G = legend_game('Ivern, Green Father')
    s, P = G.s, G.P
    G.unit('iv')
    A(s, type='move', seat=P, iid='iv', to={'bf': 0, 'side': P})
    while s.pending and s.pending.card != 'Ivern, Green Father':
        A(s, type='resolve', seat=s.pending.to, yes=False, iids=[])
    assert s.pending and s.pending.kind == 'confirm', 'Ivern asks'
    A(s, type='resolve', seat=P, yes=True)
    assert g.cd(s, s.bfs[0].card).name == 'Brush'
    v = legend_game('Vi, Piltover Enforcer')
    v.unit('vi')
    A(v.s, type='move', seat=v.P, iid='vi', to={'bf': 0, 'side': v.P})
    assert not (v.s.pending and v.s.pending.card == 'Vi, Piltover Enforcer'), 'Vi needs 3 excess damage'


def test_teemo_darius():
    G = legend_game('Teemo, Swift Scout')
    s, P, Z = G.s, G.P, G.Z
    G.unit('tm', 0)
    s.bfs[0].ctrl = P
    hc = first(lambda c: '[Hidden]' in txt(c) and c.type == 'Spell')
    s.cd[hc.id] = hc
    Z.hand.append(O(iid='hc', cid=hc.id, owner=P, ex=False))
    runes = len(Z.runes)
    assert A(s, type='hide', seat=P, iid='hc', bf=0) is None
    assert len(Z.runes) == runes, 'no rune recycled (paid 1 Energy)'
    d = legend_game('Darius, Hand of Noxus')
    assert A(d.s, type='activate', seat=d.P, iid='lg'), 'Darius: Legion needed'
    d.s.played[d.P] = 1
    assert A(d.s, type='activate', seat=d.P, iid='lg') is None


def test_fiora_jhin():
    G = legend_game('Fiora, Grand Duelist')
    s, P, Z = G.s, G.P, G.Z
    u = G.unit('fi')
    u.tb = -20
    everyone = s.players.p1.zones.base + s.players.p2.zones.base + [x for b in s.bfs for x in b.units.p1 + b.units.p2]
    for x in everyone:
        if x is not u:
            x.tb = -20
    r0 = Z.runes[0].iid
    A(s, type='exhaust', seat=P, iid=r0, value=False)
    u.tb = 10
    A(s, type='exhaust', seat=P, iid=r0, value=False)
    assert s.pending and s.pending.card == 'Fiora, Grand Duelist'
    runes = len(Z.runes)
    A(s, type='resolve', seat=P, yes=True)
    assert len(Z.runes) == runes + 1, 'channeled'
    j = legend_game('Jhin, Virtuoso')
    sp = by('Concentrate')
    j.s.cd[sp.id] = sp
    for i in range(4):
        for r in j.Z.runes:
            r.ex = False
        j.Z.hand.append(O(iid='js' + str(i), cid=sp.id, owner=j.P, ex=False))
        assert A(j.s, type='play', seat=j.P, iid='js' + str(i)) is None
        assert j.s.pending and j.s.pending.card == 'Jhin, Virtuoso', 'Jhin asks'
        A(j.s, type='resolve', seat=j.P, yes=True)
        pass_resolve(j.s, j.P, j.O)
    assert len([c for c in j.Z.trash if c.cid == sp.id]) == 4 and not any(c.jhin for c in j.Z.banish)


def test_top_of_deck_card_leaves_deck():
    G = legend_game('Annie, Dark Child')
    s, P, Z = G.s, G.P, G.Z
    tc = by('Trifarian Captain')
    s.cd[tc.id] = tc
    Z.hand.append(O(iid='tc', cid=tc.id, owner=P, ex=False))
    u = next(x for x in Z.main if g.cd(s, x).type == 'Unit' and (g.cd(s, x).energy or 0) <= 3 and not ((g.cd(s, x).power or 0) > 1))
    Z.main.remove(u)
    Z.main.insert(0, u)
    assert A(s, type='play', seat=P, iid='tc') is None
    assert s.pending and s.pending.kind == 'pick'
    assert A(s, type='resolve', seat=P, iids=[s.pending.cards[0]]) is None
    i = Z.hand[-1].iid
    assert not any(x.iid == i for x in Z.main), 'not left in the deck'


def test_cleave_view_roles_and_level_keywords():
    G = legend_game('Annie, Dark Child')
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    a = G.unit('at')
    G.unit('df', 0, Op)
    s.bfs[0].ctrl = Op
    for n in ('Cleave', 'Shadow Fiend', 'Gustwalker'):
        s.cd[by(n).id] = by(n)
    assert A(s, type='move', seat=P, iid='at', to={'bf': 0, 'side': P}) is None
    assert s.showdown and s.showdown.att == P

    def vu(seat, iid):
        return next(c for c in g.viewFor(s, P).bfs[0].units[seat] if c.iid == iid)
    before = vu(P, 'at').m
    Z.hand.append(O(iid='cl', cid=by('Cleave').id, owner=P, ex=False))
    assert A(s, type='play', seat=P, iid='cl', targets=['at']) is None
    pass_resolve(s, P, Op)
    va, vd = vu(P, 'at'), vu(Op, 'df')
    assert [va.role, vd.role] == ['a', 'd']
    assert va.m == before + 3
    assert g.hp(s, a, 'a') == va.m
    sf = mkc('sf', by('Shadow Fiend').id, P)
    Z.base.append(sf)
    assert g.hp(s, sf, 'a') == by('Shadow Fiend').might
    sf.emp = True
    assert g.hp(s, sf, 'a') == by('Shadow Fiend').might + 3
    gw = mkc('gw', by('Gustwalker').id, P)
    Z.base.append(gw)
    s.players[P].xp = 0
    assert g.hp(s, gw) == by('Gustwalker').might
    s.players[P].xp = 3
    assert g.hp(s, gw) == by('Gustwalker').might + 1


def test_deploy_banner_of_conquest():
    G = legend_game('Annie, Dark Child')
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    u = G.unit('bu', 1)
    for n in ('Banner of Conquest', 'Lonely Poro'):
        s.cd[by(n).id] = by(n)
    Z.hand.append(O(iid='ban', cid=by('Banner of Conquest').id, owner=P, ex=False))
    assert A(s, type='play', seat=P, iid='ban', to={'bf': 1}) is None
    assert g.find(s, 'ban').zone == 'bfgear'
    m0 = g.hp(s, u)
    assert g.hp(s, u, 'a') == m0 + 1
    del s.bfs[1].units[P][:]
    s.bfs[1].units[Op].append(mkc('ou', u.cid, Op))
    s.bfs[1].ctrl = Op
    A(s, type='endTurn', seat=P)
    assert g.find(s, 'ban').zone == 'trash'


def test_bomb_and_lonely_poro():
    G = legend_game('Yordle, Hexplosives Expert')
    s, P, Op = G.s, G.P, G.O
    e1 = G.unit('en', 0, Op)
    assert A(s, type='activate', seat=P, iid='lg', bf=0) is None
    while s.pending and s.pending.kind == 'bf':
        A(s, type='resolve', seat=P, bf=0)
    bomb = (s.bfs[0].gear or {}).get(P) and s.bfs[0].gear[P][0]
    assert bomb, 'Bomb deployed at the battlefield'
    d0 = e1.dmg or 0
    assert A(s, type='damage', seat=P, iid=bomb.iid, n=9) is None
    f = g.find(s, 'en')
    assert not f or f.zone == 'trash' or (f.c.dmg or 0) == d0 + 2
    pz = legend_game('Annie, Dark Child')
    pz.s.cd[by('Lonely Poro').id] = by('Lonely Poro')
    pz.s.bfs[0].units[pz.P].append(mkc('lp', by('Lonely Poro').id, pz.P))
    h0 = len(pz.Z.hand)
    A(pz.s, type='damage', seat=pz.P, iid='lp', n=9)
    assert len(pz.Z.hand) == h0 + 1, 'Lonely Poro: died alone, draw 1'


def test_show_off_and_vision():
    G = legend_game('Annie, Dark Child')
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    G.unit('me')
    G.unit('en2', 0, Op)
    for n in ('Primordial Roar', 'Gemcraft Seer'):
        s.cd[by(n).id] = by(n)
    body = first(lambda c: c.name == 'Body Rune')
    s.cd[body.id] = body
    for i in range(4):
        Z.runes.append(O(iid='br' + str(i), cid=body.id, owner=P, ex=False))
    Z.hand.append(O(iid='pr', cid=by('Primordial Roar').id, owner=P, ex=False))
    assert A(s, type='play', seat=P, iid='pr', targets=['en2']) is None
    pass_resolve(s, P, Op)
    assert logs(s, 'Show Off')
    f = g.find(s, 'en2')
    assert f.zone == 'trash' or f.c.dmg >= 1
    Z.base.append(mkc('gs', by('Gemcraft Seer').id, P))
    v = next(x for x in Z.main if g.cd(s, x).type == 'Unit' and '[Vision]' not in txt(g.cd(s, x)) and (g.cd(s, x).energy or 0) <= 3
             and not g.cd(s, x).power and 'Accelerate' not in txt(g.cd(s, x)))
    Z.main.remove(v)
    Z.hand.append(v)
    for r in Z.runes:
        r.ex = False
    assert A(s, type='play', seat=P, iid=v.iid) is None
    assert logs(s, 'regarde la carte du dessus'), 'Vision granted'


# ---- signature spells, second block ----
def sig(n):
    G2 = legend_game('Annie, Dark Child')
    G2.s.cd[by(n).id] = by(n)
    for r in runes_by_name():
        G2.s.cd[r.id] = r
        for i in range(2):
            G2.Z.runes.append(O(iid='x' + r.id + str(i), cid=r.id, owner=G2.P, ex=False))
    G2.Z.hand.append(O(iid='sg', cid=by(n).id, owner=G2.P, ex=False))
    return G2


def cast(G2, targets=None):
    assert A(G2.s, type='play', seat=G2.P, iid='sg', targets=targets) is None
    pass_resolve(G2.s, G2.P, G2.O)


def drain(s):
    while s.pending:
        A(s, type='resolve', seat=s.pending.to, yes=True, iids=[])


def test_void_rush():
    G2 = sig('Void Rush')
    cheap = [x for x in G2.Z.main if g.cd(G2.s, x).type == 'Unit' and (g.cd(G2.s, x).energy or 0) >= 2][:2]
    for x in cheap:
        G2.Z.main.remove(x)
        G2.Z.main.insert(0, x)
    hand0 = len(G2.Z.hand)
    cast(G2)
    assert G2.s.pending and G2.s.pending.kind == 'pick'
    assert len(G2.s.pending.top) == 2
    played = G2.s.pending.cards[0]
    other2 = next(i for i in G2.s.pending.top if i != played)
    assert A(G2.s, type='resolve', seat=G2.P, iids=[played]) is None
    assert g.find(G2.s, played).zone in ('base', 'bf')
    assert g.find(G2.s, other2).zone == 'hand'
    assert len(G2.Z.hand) == hand0


def test_curtain_call_counter_strike_guillotine_execution_last_breath():
    G2 = sig('Curtain Call')
    h1 = len(G2.Z.hand)
    cast(G2)
    assert G2.s.pending and G2.s.pending.kind == 'mode'
    assert A(G2.s, type='resolve', seat=G2.P, modes=[0]) is None
    assert len(G2.Z.hand) == h1
    G2 = sig('Counter Strike')
    cs = G2.unit('cs')
    cast(G2, ['cs'])
    A(G2.s, type='damage', seat=G2.P, iid='cs', n=1)
    assert (cs.dmg or 0) == 0
    G2 = sig('Noxian Guillotine, Darius')
    G2.unit('ng', 0, G2.O)
    cast(G2, ['ng'])
    assert g.find(G2.s, 'ng').zone != 'trash'
    A(G2.s, type='damage', seat=G2.P, iid='ng', n=1)
    assert g.find(G2.s, 'ng').zone == 'trash'
    G2 = sig('Public Execution')
    G2.unit('pe').tb = 20
    G2.unit('pv', 0, G2.O)
    cast(G2, ['pe', 'pv'])
    assert g.find(G2.s, 'pv').zone == 'trash'
    G2 = sig('Last Breath, Yasuo')
    lb = G2.unit('lb')
    lb.ex = True
    lb.tb = 20
    G2.unit('lv', 0, G2.O)
    cast(G2, ['lb', 'lv'])
    assert not lb.ex and g.find(G2.s, 'lv').zone == 'trash'


def test_wind_and_ghosts_and_hand_view():
    G2 = sig('Wind and Ghosts')
    wg = G2.unit('wg', 0, G2.O)
    wg.tb = 4 - g.hp(G2.s, wg)
    cast(G2, ['wg'])
    assert g.find(G2.s, 'wg').zone == 'hand'
    assert g.find(G2.s, 'wg').c.rev
    assert not next(c for c in g.viewFor(G2.s, G2.P).players[G2.O].zones.hand if c.iid == 'wg').hidden
    for c in G2.s.players[G2.O].zones.hand:
        c.rev = False
    assert all(c.hidden for c in g.viewFor(G2.s, G2.P).players[G2.O].zones.hand)
    assert all(c.cid and not c.hidden for c in g.viewFor(G2.s, G2.P, G2.O).players[G2.O].zones.hand)
    assert all(c.hidden for c in g.viewFor(G2.s, G2.P, G2.O).players[G2.O].zones.main)
    G2 = sig('Wind and Ghosts')
    ws = G2.unit('ws', 0, G2.O)
    ws.tb = 3 - g.hp(G2.s, ws)
    cast(G2, ['ws'])
    assert g.find(G2.s, 'ws').zone == 'banish'


def test_faefolk_only_when_arriving():
    G2 = sig('Irresistible Faefolk')
    ff = G2.unit('ff', 0)
    G2.s.cd[by('Irresistible Faefolk').id] = by('Irresistible Faefolk')
    ff.cid = by('Irresistible Faefolk').id
    G2.unit('fe', 1, G2.O)
    assert A(G2.s, type='move', seat=G2.P, iid='ff', to={'zone': 'base', 'p': G2.P}, free=True) is None
    assert not G2.s.pending and not len(G2.s.fxQueue or [])
    assert A(G2.s, type='move', seat=G2.P, iid='ff', to={'bf': 0, 'side': G2.P}, free=True) is None
    assert G2.s.pending and G2.s.pending.card == 'Irresistible Faefolk'


def test_thousand_tailed_watcher_and_lonely_poro():
    G2 = sig('Thousand-Tailed Watcher')
    tw = [G2.unit('tw1', 0, G2.O), G2.unit('tw2', 0, G2.O)]
    tw[0].tb = 5 - g.hp(G2.s, tw[0])
    tw[1].tb = 2 - g.hp(G2.s, tw[1])
    cast(G2)
    drain(G2.s)
    assert [g.hp(G2.s, u) for u in tw] == [2, 1]
    for v in ('manual', 'bf'):
        G2 = sig('Thousand-Tailed Watcher')
        t3 = G2.unit('t3', 0, G2.O)
        t3.tb = 5 - g.hp(G2.s, t3)
        if v == 'manual':
            G2.s.auto[G2.P] = False
        else:
            G2.s.bfs[0].ctrl = G2.P
        extra = {'to': {'bf': 0, 'side': G2.P}} if v == 'bf' else {}
        err = A(G2.s, type='play', seat=G2.P, iid='sg', **extra)
        pass_resolve(G2.s, G2.P, G2.O)
        drain(G2.s)
        assert err is None and g.hp(G2.s, t3) == 2, 'also ' + v
    G2 = sig('Thousand-Tailed Watcher')
    lp = by('Lonely Poro')
    G2.s.cd[lp.id] = lp
    G2.s.bfs[0].units[G2.O].append(O(iid='lp2', cid=lp.id, owner=G2.O, ex=False, dmg=1, buff=0))
    lpc = G2.s.bfs[0].units[G2.O][-1]
    lpc.tb = 3 - g.hp(G2.s, lpc)
    mate = G2.unit('lpm', 0, G2.O)
    mate.tb = 3 - g.hp(G2.s, mate)
    mate.dmg = 1
    ohand = len(G2.s.players[G2.O].zones.hand)
    G2.s.bfs[0].units[G2.O].reverse()
    cast(G2)
    drain(G2.s)
    assert g.find(G2.s, 'lp2').zone == 'trash' and g.find(G2.s, 'lpm').zone == 'trash'
    assert len(G2.s.players[G2.O].zones.hand) == ohand, 'Lonely Poro died with an ally: no draw'


def test_bellows_breath_repeat_targets():
    G2 = sig('Bellows Breath')
    bb = [G2.unit('bb1', 0, G2.O), G2.unit('bb2', 0, G2.O)]
    for u in bb:
        u.tb = 5 - g.hp(G2.s, u)
    err = A(G2.s, type='play', seat=G2.P, iid='sg', targets=['bb1', 'bb2'] * 3, repeat=True)
    pass_resolve(G2.s, G2.P, G2.O)
    assert err is None and not G2.s.pending
    assert [u.dmg for u in bb] == [2, 2]
    assert logs(G2.s, 'avec Repeat')


def test_find_your_center_and_astral_heron():
    G2 = sig('Find Your Center')
    G2.s.players[G2.O].score = G2.s.winScore - 2
    G2.Z.runeDeck = []
    for r in G2.Z.runes:
        r.ex = False
    ready = len([r for r in G2.Z.runes if not r.ex])
    cast(G2)
    assert logs(G2.s, r'Find Your Center \(1 énergie')
    assert len([r for r in G2.Z.runes if not r.ex]) == ready - 1, 'only the rune paid is exhausted'
    G2 = sig('Find Your Center')
    cast(G2)
    assert logs(G2.s, r'Find Your Center \(3 énergie')
    her = by('Astral Heron')
    G2 = sig('Find Your Center')
    G2.s.cd[her.id] = her
    G2.s.bfs[0].units[G2.P].append(mkc('her', her.id, G2.P))
    G2.Z.hand.append(O(iid='fy2', cid=by('Find Your Center').id, owner=G2.P, ex=False))
    cast(G2)
    assert G2.s.heronDisc
    assert A(G2.s, type='play', seat=G2.P, iid='fy2') is None
    assert logs(G2.s, r'Find Your Center \(1 énergie')
    assert not G2.s.heronDisc, 'used once'
    G2 = sig('Find Your Center')
    G2.s.cd[her.id] = her
    G2.s.bfs[0].ctrl = G2.P
    G2.Z.hand.append(O(iid='her2', cid=her.id, owner=G2.P, ex=False))
    assert A(G2.s, type='play', seat=G2.P, iid='her2', to={'bf': 0}) is None
    assert G2.s.heronDisc and G2.s.heronDisc.n == 1
    for r in G2.Z.runes:
        r.ex = False
    cast(G2)
    assert logs(G2.s, r'Find Your Center \(1 énergie')


def test_temporal_breach_rockfall_path():
    G2 = sig('Temporal Breach')
    rp = by('Rockfall Path')
    G2.s.cd[rp.id] = rp
    G2.s.bfs[0].card = O(iid='rpk', cid=rp.id, owner=G2.P)
    G2.unit('tb1', 0, G2.O)
    cast(G2, ['tb1'])
    assert g.find(G2.s, 'tb1').zone == 'banish'


def test_charm_destination_and_state_check():
    G2 = sig('Charm')
    G2.unit('ch1', 0, G2.O)
    cast(G2, ['ch1'])
    assert G2.s.pending and list(G2.s.pending.opts) == ['base', 1]
    assert A(G2.s, type='resolve', seat=G2.P, bf=1) is None
    assert g.find(G2.s, 'ch1').bf == 1
    G2 = sig('Charm')
    dw = G2.unit('dw1', 0, G2.O)
    dw.dmg = 1
    dw.tb = 1 - g.hp(G2.s, dw)
    A(G2.s, type='roll', seat=G2.P)
    assert g.find(G2.s, 'dw1').zone == 'trash', 'damage >= Might after a Might loss: dead'


def test_hunker_down_back_off():
    G2 = sig('Hunker Down')
    hk = G2.unit('hk1')
    hk.ex = True
    G2.s.bfs[0].ctrl = G2.P
    hk0 = len(G2.Z.hand)
    cast(G2, ['hk1'])
    assert not hk.ex and len(G2.Z.hand) == hk0
    assert 'ne peut pas se déplacer' in (A(G2.s, type='move', seat=G2.P, iid='hk1', to={'bf': 0, 'side': G2.P}) or '')
    G2 = sig('Back Off')
    G2.unit('bo1', 0, G2.O)
    hn = len(G2.Z.hand)
    cast(G2, ['bo1'])
    assert len(G2.Z.hand) == hn, 'Back Off from hand: -1 played, +1 drawn'
    G2 = sig('Back Off')
    G2.s.bfs[0].ctrl = G2.P
    G2.unit('bo0', 0)
    G2.unit('bo2', 0, G2.O)
    assert A(G2.s, type='hide', seat=G2.P, iid='sg', bf=0) is None
    G2.s.turn += 1
    hn = len(G2.Z.hand)
    cast(G2, ['bo2'])
    assert len(G2.Z.hand) == hn, 'Back Off from hiding: no draw'
    assert g.find(G2.s, 'bo2').c.st


def _hunt(bf):
    G3 = sig('Rampage')
    hc, hr, calm = by("Hunters' Circle"), by('Astral Heron'), first(lambda c: c.name == 'Calm Rune')
    for c in (hc, hr, calm):
        G3.s.cd[c.id] = c
    G3.s.bfs[0].card = O(iid='hck', cid=hc.id, owner=G3.P)
    G3.s.bfs[0].ctrl = G3.P
    G3.Z.runes = [O(iid='cr' + str(i), cid=calm.id, owner=G3.P, ex=False) for i in range(6)]
    G3.Z.hand = [O(iid='h1', cid=hr.id, owner=G3.P, ex=False)]
    extra = {} if bf is None else {'to': {'bf': bf}}
    return G3, A(G3.s, type='play', seat=G3.P, iid='h1', **extra)


def test_hunters_circle():
    G3, err = _hunt(0)
    assert err is None
    assert logs(G3.s, "Hunters' Circle : Astral Heron coûte 1")
    for r in G3.Z.runes:
        r.ex = False
    G3.s.pop('heronDisc', None)
    G3.Z.hand = [O(iid='h2', cid=by('Astral Heron').id, owner=G3.P, ex=False)]
    assert 'Pas assez' in (A(G3.s, type='play', seat=G3.P, iid='h2', to={'bf': 0}) or ''), 'only the first unit'
    assert 'Pas assez' in (_hunt(None)[1] or ''), 'no discount in base'


def test_an_offer_you_cant_refuse_parse():
    fx = R.playFx(O(by("An Offer You Can't Refuse"), type='Spell'))
    assert [e.op for e in fx] == ['kill'] and fx[0].ctrlGold  # the Gold goes to the gear's controller


def test_riven_accelerate_unit_enters_ready_at_held_bf():
    G2 = sig('Rampage')
    rv = by('Riven, The Exile')
    G2.s.cd[rv.id] = rv
    G2.Z.legend[0].cid = rv.id
    G2.s.bfs[0].ctrl = G2.P
    G2.unit('rk', 0)
    acc = first(lambda c: not c.alt and c.type == 'Unit' and '[Accelerate]' in txt(c) and (c.energy or 0) <= 4 and not c.power
                and not re.search(r'\[(Hidden|Ambush)\]|When you play me', txt(c)))
    G2.s.cd[acc.id] = acc
    G2.Z.hand = [mkc('ru', acc.id, G2.P)]
    for r in G2.Z.runes:
        r.ex = False
    # test.js: the action AI.phaseMain picks (play to the battlefield held)
    assert A(G2.s, type='play', seat=G2.P, iid='ru', to={'bf': 0}) is None
    rf = g.find(G2.s, 'ru')
    assert rf.zone == 'bf' and not rf.c.ex, 'and enters ready'


def test_orianna_animates_gear():
    G = legend_game('Orianna, Lady of Clockwork')
    s, P, Op, Z = G.s, G.P, G.O, G.Z
    gear = first(lambda c: c.type == 'Gear' and (c.energy or 0) >= 2 and '[Equip]' not in txt(c))
    s.cd[gear.id] = gear
    Z.base.append(O(iid='og', cid=gear.id, owner=P, ex=False))
    while s.pending:
        A(s, type='resolve', seat=s.pending.to, yes=False, iids=[])
    A(s, type='endTurn', seat=P)
    while s.pending and s.pending.to == Op:
        A(s, type='resolve', seat=Op, yes=False, iids=[])
    if s.active == Op:
        A(s, type='endTurn', seat=Op)
    while s.pending and s.pending.card != 'Orianna, Lady of Clockwork':
        q = s.pending
        A(s, type='resolve', seat=q.to, yes=False,
          iids=[c.iid for c in s.players[q.to].zones.hand[:q.n]] if q.kind == 'discard' else [])
    assert s.pending and s.pending.card == 'Orianna, Lady of Clockwork'
    A(s, type='resolve', seat=P, yes=True)
    assert g.cd(s, g.find(s, 'og').c).type == 'Unit'
    assert g.hp(s, g.find(s, 'og').c) == gear.energy
