"""test.js, real-card section (data/cards.json + data/decks.json), ported to pytest. The AI-vs-AI benchmark at the top of
that section is left out (the AI is not ported yet)."""
import re

from riftbound import game as g
from riftbound import rules as R
from riftbound.jsobj import O
from helpers import A, J, get, mkc, new_game, other, pregame, real


def by(n):
    return get(n)


def mk():
    allc, decks = real()
    s = new_game(next(d for d in decks if d.name == 'Ahri'), next(d for d in decks if d.name == 'Annie'), allc)
    pregame(s)
    for n in ('Hextech Ray', 'Thrill of the Hunt', 'Elnuk Herd', 'Rengar, Pridestalker', 'Falling Star', 'Star-Crossed', 'Vi, Peacekeeper', 'Thousand-Tailed Watcher', 'Gold', 'Flash', 'Irelia, Fervent', 'Boots of Swiftness', 'Guardian Angel', 'Discipline', 'Irelia, Blade Dancer', 'Sett, Brawler', 'Udyr, Wildman', 'Riven, Broken Blade', 'Lucian, Merciless', 'Cloth Armor', 'Salvage', 'Stupefy', 'Deathgrip', 'Life from Stone', 'Sacrifice', 'Defy', 'Hush'):
        s.cd[by(n).id] = by(n)
    for p in ('p1', 'p2'):
        for r in s.players[p].zones.runes:
            r.ex = False
    return s


def card(s, iid, n, p):
    return mkc(iid, by(n).id, p)


def take_unit(s, p, pred=None):
    """z.main.find(unit [&& pred]) taken out of the deck."""
    z = s.players[p].zones
    c = next(x for x in z.main if g.cd(s, x).type == 'Unit' and (pred is None or pred(x)))
    z.main.remove(c)
    return c


def text(s, c):
    return g.cd(s, c).text or ''


def test_hiding_is_not_playing():
    s = mk()
    P = s.active
    Z = s.players[P].zones
    s.auto = O(p1=False, p2=False)
    Z.legend = [card(s, 'rg', 'Rengar, Pridestalker', P)]
    u = take_unit(s, P)
    s.bfs[0].units[P].append(u)
    s.bfs[0].ctrl = P
    Z.hand.append(card(s, 'el', 'Elnuk Herd', P))
    n = len(s.log)
    assert A(s, type='hide', seat=P, iid='el', bf=0) is None
    assert not any('Rengar' in l.msg for l in s.log[n:]), 'no trigger when hiding'
    s.turn += 1
    assert A(s, type='play', seat=P, iid='el') is None
    assert any('Rengar, Pridestalker (légende)' in l.msg for l in s.log), 'the trigger comes when it is played from face down'


def test_hextech_ray_fizzles_on_blinked_unit():
    s = mk()
    H, Ai = 'p1', 'p2'
    s.auto = O(p1=False, p2=False)
    s.active = Ai
    Z = s.players[H].zones
    u = take_unit(s, H)
    u.iid = 'vic'
    s.bfs[0].units[H].append(u)
    s.bfs[0].ctrl = H
    s.players[Ai].zones.hand.append(card(s, 'ray', 'Hextech Ray', Ai))
    Z.hand.append(card(s, 'thr', 'Thrill of the Hunt', H))
    assert A(s, type='play', seat=Ai, iid='ray', targets=['vic']) is None
    assert A(s, type='play', seat=H, iid='thr', targets=['vic']) is None
    A(s, type='chainPass', seat=Ai)
    A(s, type='chainResolve', seat=H)
    assert s.pending and s.pending.kind == 'bf', 'Thrill: choose where it comes back'
    assert A(s, type='resolve', seat=H, bf=1) is None
    A(s, type='chainPass', seat=H)
    A(s, type='chainResolve', seat=Ai)
    f = g.find(s, 'vic')
    assert f and f.zone == 'bf' and f.bf == 1 and not f.c.dmg, 'Hextech Ray fizzles: the unit was banished and replayed'


def test_locked_zones():
    s = mk()
    P = s.active
    Z = s.players[P].zones
    r = Z.runes[0]
    u = next(c for c in Z.main if g.cd(s, c).type == 'Unit')
    Z.legend = [card(s, 'lgz', 'Rengar, Pridestalker', P)]

    def mvz(iid, to, free=None):
        return A(s, type='move', seat=P, iid=iid, to=dict(p=P, **to), free=free) or ''
    assert 'légende reste' in mvz('lgz', {'zone': 'hand'}, True), 'the legend stays'
    assert 'seule la légende' in mvz(u.iid, {'zone': 'legend'}, True), 'nothing else in the legend zone'
    assert 'seules les runes' in mvz(u.iid, {'zone': 'runes'}, True), 'no unit in the rune pool'
    assert 'seules les runes' in mvz(u.iid, {'zone': 'runeDeck'}, True), 'no unit in the rune deck'
    assert 'une rune ne va' in mvz(r.iid, {'zone': 'trash'}, True), 'a rune does not go to the trash'
    assert A(s, type='move', seat=P, iid=r.iid, to={'p': P, 'zone': 'runeDeck'}) is None, 'a rune goes back to the rune deck'


def test_look_top_recycle():
    s = mk()
    P = s.active
    Z = s.players[P].zones
    top = [c.iid for c in Z.main[:3]]
    assert A(s, type='look', seat=P, n=3) is None
    assert s.pending.cards == top
    assert g.viewFor(s, other(P)).pending.cards == [], 'the opponent does not see them'
    assert A(s, type='resolve', seat=P, iids=[top[0]]) is None
    assert Z.main[-1].iid == top[0], 'recycled to the bottom'


def _unit_m(s, p, iid, m):
    c = take_unit(s, p)
    c.iid = iid
    s.cd['M' + str(m)] = O(g.cd(s, c), might=m, text='')
    c.cid = 'M' + str(m)
    return c


def test_switcheroo_from_hiding_swaps_mights():
    s = mk()
    H, Ai = 'p1', 'p2'
    for n in ('Switcheroo', 'Tideturner', 'Fizz, Trickster'):
        s.cd[by(n).id] = by(n)
    s.auto = O(p1=True, p2=True)
    mine, big = _unit_m(s, H, 'small', 2), _unit_m(s, Ai, 'big', 6)
    s.bfs[0].units[H].append(mine)
    s.bfs[0].ctrl = H
    s.bfs[0].hidden = [O(card(s, 'sw', 'Switcheroo', H), fd=True, hidT=1)]
    s.active = Ai
    s.turn = 5
    big.ex = False
    s.players[Ai].zones.base.append(big)
    assert A(s, type='move', seat=Ai, iid='big', to={'bf': 0, 'side': Ai}) is None
    assert s.showdown, 'showdown'
    if s.showdown.focus == Ai:
        A(s, type='pass', seat=Ai)
    before = [g.hp(s, mine), g.hp(s, big)]
    assert A(s, type='play', seat=H, iid='sw', targets=['small', 'big']) is None, 'the hidden Switcheroo is cast'
    A(s, type='chainPass', seat=Ai)
    if len(s.chain):
        A(s, type='chainResolve', seat=H)
    assert [g.hp(s, mine), g.hp(s, big)] == [before[1], before[0]], 'Mights swapped'
    while s.showdown:
        assert A(s, type='pass', seat=s.showdown.focus) is None
    assert [g.find(s, 'small').zone, g.find(s, 'big').zone] == ['bf', 'trash'], 'my unit survives, theirs dies'


def test_face_down_card_chooses_at_its_battlefield():
    s = mk()
    P = s.active
    Op = other(P)
    s.cd[by('Switcheroo').id] = by('Switcheroo')
    s.auto = O(p1=True, p2=True)
    s.turn = 5

    def put(p, iid, bf):
        c = take_unit(s, p)
        c.iid = iid
        s.bfs[bf].units[p].append(c)
    put(P, 'a0', 0)
    put(Op, 'b0', 0)
    put(P, 'a1', 1)
    put(Op, 'b1', 1)
    s.bfs[0].hidden = [O(card(s, 'sw', 'Switcheroo', P), fd=True, hidT=1)]
    assert sorted(g.candidates(s, P, O(R.playFx(by('Switcheroo'))[0], src='sw'))) == ['a0', 'b0'], 'only the units at its battlefield'
    assert A(s, type='play', seat=P, iid='sw', targets=['a1', 'b1']) is None
    A(s, type='chainPass', seat=Op)
    if s.chain and len(s.chain):
        A(s, type='chainResolve', seat=P)
    assert s.pending and s.pending.kind == 'target', 'the targets declared elsewhere are refused: asked again'
    assert sorted(s.pending.opts) == ['a0', 'b0']


def test_tideturner_and_fizz_recycles_spell():
    s = mk()
    P = s.active
    Z = s.players[P].zones
    for n in ('Tideturner', 'Fizz, Trickster', 'Switcheroo'):
        s.cd[by(n).id] = by(n)
    s.auto = O(p1=True, p2=True)
    for r in Z.runes:
        r.ex = False
    u = take_unit(s, P)
    Z.base.append(u)
    s.bfs[0].ctrl = P
    s.bfs[0].hidden = [O(card(s, 'tt', 'Tideturner', P), fd=True, hidT=0)]
    s.turn = 3
    assert A(s, type='play', seat=P, iid='tt', targets=[u.iid]) is None
    if s.pending and s.pending.kind == 'target':
        A(s, type='resolve', seat=P, iids=[u.iid])
    assert g.find(s, 'tt').zone == 'base'
    assert g.find(s, u.iid).bf == 0, 'places swapped'
    Z.trash.append(card(s, 'sw2', 'Switcheroo', P))
    Z.hand.append(card(s, 'fz', 'Fizz, Trickster', P))
    while len(Z.runes) < 6:
        Z.runes.append(O(Z.runes[0], iid='xr' + str(len(Z.runes))))
    for r in Z.runes:
        r.ex = False
    s.players[P].pool = O(e=9, p=['any', 'any', 'any'])
    assert A(s, type='play', seat=P, iid='fz') is None
    assert s.pending and s.pending.kind == 'pick'
    assert A(s, type='resolve', seat=P, iids=['sw2']) is None
    assert s.chain[-1].iid == 'sw2', 'Switcheroo cast from the trash'
    A(s, type='chainPass', seat=other(P))
    A(s, type='chainResolve', seat=P)
    assert Z.main[-1].iid == 'sw2', 'then recycled'


def test_reksai_conquer_reveals_and_plays():
    s = mk()
    P = s.active
    Z = s.players[P].zones
    for n in ("Rek'Sai, Void Burrower", 'Draven, Glorious Executioner'):
        s.cd[by(n).id] = by(n)
    s.auto = O(p1=True, p2=True)
    for r in Z.runes:
        r.ex = False
    Z.legend = [card(s, 'lg', "Rek'Sai, Void Burrower", P)]
    u = take_unit(s, P, lambda c: not re.search(r'conquer|move', text(s, c), re.I))
    u.ex = False
    Z.base.append(u)
    cheap = next(i for i, c in enumerate(Z.main) if g.cd(s, c).type in ('Unit', 'Gear') and (g.cd(s, c).energy or 0) <= 2 and not g.cd(s, c).power)
    Z.main.insert(0, Z.main.pop(cheap))
    assert A(s, type='move', seat=P, iid=u.iid, to={'bf': 0, 'side': P}) is None
    assert s.pending and s.pending.kind == 'confirm', "Rek'Sai asks on conquer"
    assert A(s, type='resolve', seat=P, yes=True) is None
    assert Z.legend[0].ex, "Rek'Sai exhausted"
    assert s.pending and s.pending.kind == 'pick', 'choose among the top 2'
    assert len(s.pending.top) == 2, 'both revealed cards are shown'
    top = s.pending.cards[0]
    other2 = next(i for i in s.pending.top if i != top)
    played0 = s.played[P]
    assert A(s, type='resolve', seat=P, iids=[top]) is None
    assert g.find(s, top).zone in ('base', 'bf'), 'the card is played'
    assert s.played[P] == played0 + 1, 'it counts as a card played this turn ([Legion])'
    assert Z.main[-1].iid == other2, 'the other one is recycled'


def _fury_runes(s, P, n):
    Z = s.players[P].zones
    fury = next(c for c in real()[0] if c.name == 'Fury Rune')
    s.cd[fury.id] = fury
    while len(Z.runes) < n:
        Z.runes.append(O(iid='fr' + str(len(Z.runes)), cid=fury.id, owner=P, ex=False))


def test_decree_retreat_pyke():
    s = mk()
    P = s.active
    Op = other(P)
    Z = s.players[P].zones
    for n in ('Imperial Decree', 'Tactical Retreat', 'Pyke, Dockside Butcher'):
        s.cd[by(n).id] = by(n)
    s.auto = O(p1=False, p2=False)

    def take(p, iid):
        c = take_unit(s, p, lambda x: (g.cd(s, x).might or 0) >= 3 and not re.search('Deathknell', text(s, x), re.I))
        c.iid = iid
        c.ex = False
        return c
    a, b = take(P, 'ua'), take(Op, 'ub')
    s.bfs[0].units[P].append(a)
    s.bfs[1].units[Op].append(b)
    Z.hand.append(card(s, 'dec', 'Imperial Decree', P))
    assert A(s, type='play', seat=P, iid='dec') is None
    A(s, type='chainPass', seat=Op)
    assert A(s, type='damage', seat=P, iid='ub', n=1) is None
    assert g.find(s, 'ub').zone == 'trash', 'Imperial Decree: 1 damage kills'
    Z.hand.append(card(s, 'tr', 'Tactical Retreat', P))
    assert A(s, type='play', seat=P, iid='tr', targets=['ua']) is None
    A(s, type='chainPass', seat=Op)
    A(s, type='damage', seat=P, iid='ua', n=9)
    assert [g.find(s, 'ua').zone, g.find(s, 'ua').c.ex] == ['base', True], 'Tactical Retreat: healed, exhausted, recalled'
    s.auto = O(p1=True, p2=True)
    for r in Z.runes:
        r.ex = False
    _fury_runes(s, P, 8)
    Z.hand.append(card(s, 'pk', 'Pyke, Dockside Butcher', P))
    assert A(s, type='play', seat=P, iid='pk') is None
    pk = g.find(s, 'pk').c
    assert not pk.ex and g.hp(s, pk) == (by('Pyke, Dockside Butcher').might or 0) + 2, 'Pyke: additional cost paid, ready and +2'


def test_baron_nashor():
    s = mk()
    P = s.active
    Z = s.players[P].zones
    rune = next(c for c in real()[0] if c.name == 'Chaos Rune')
    s.cd[rune.id] = rune
    for n in ('Baron Nashor', 'Baron Pit'):
        s.cd[by(n).id] = by(n)
    s.auto = O(p1=True, p2=True)
    Z.runes = [O(iid='cr' + str(i), cid=rune.id, owner=P, ex=False) for i in range(12)]
    Z.hand.append(card(s, 'baron', 'Baron Nashor', P))
    assert A(s, type='play', seat=P, iid='baron') is None, 'Baron is payable with 12 runes'
    assert len(Z.runes) == 9, '3 runes recycled'
    assert len(s.bfs) == 3 and s.cd[s.bfs[2].card.cid].name == 'Baron Pit'
    assert g.find(s, 'baron').bf == 2, 'Baron enters Baron Pit'
    assert 'baron' not in g.candidates(s, other(P), O(side='enemy', where='any')), 'not chosen by enemy spells'


def test_equipment_keywords_action_timing_faefolk():
    s = mk()
    P = s.active
    Op = other(P)
    Z = s.players[P].zones
    for n in ('Blade of the Exile', 'Irresistible Faefolk'):
        s.cd[by(n).id] = by(n)
    s.auto = O(p1=False, p2=False)
    u = take_unit(s, P, lambda c: 'Ganking' not in text(s, c) and 'When I move' not in text(s, c))  # a move trigger (Traveling Merchant) would wait for a choice
    u.ex = False
    s.bfs[0].units[P].append(u)
    s.bfs[0].ctrl = P
    assert A(s, type='move', seat=P, iid=u.iid, to={'bf': 1, 'side': P}), 'no Ganking: no battlefield to battlefield move'
    Z.base.append(O(card(s, 'boe', 'Blade of the Exile', P), att=u.iid))
    assert A(s, type='move', seat=P, iid=u.iid, to={'bf': 1, 'side': P}) is None, 'Blade of the Exile gives [Ganking]'
    act = next(c for c in real()[0] if c.type == 'Spell' and re.match(r'\[Action\]', c.text or '') and '[Reaction]' not in (c.text or ''))
    s.cd[act.id] = act
    s.players[Op].zones.hand.append(mkc('act', act.id, Op))
    assert A(s, type='play', seat=Op, iid='act'), "[Action] is not playable on the opponent's turn outside a showdown"
    e = take_unit(s, Op)
    s.players[Op].zones.base.append(e)
    Z.base.append(card(s, 'fae', 'Irresistible Faefolk', P))
    assert A(s, type='move', seat=P, iid='fae', to={'bf': 0, 'side': P}) is None
    assert s.pending and s.pending.kind == 'target', 'Faefolk: choose an enemy unit'
    assert A(s, type='resolve', seat=P, iids=[e.iid]) is None
    assert g.find(s, e.iid).bf == 0, 'the enemy unit is pulled to that battlefield'


def test_elnuk_herd_from_face_down_recycled():
    s = mk()
    P = s.active
    Z = s.players[P].zones
    s.auto = O(p1=False, p2=False)
    u = take_unit(s, P)
    s.bfs[0].units[P].append(u)
    s.bfs[0].ctrl = P
    Z.hand.append(card(s, 'el2', 'Elnuk Herd', P))
    assert A(s, type='hide', seat=P, iid='el2', bf=0) is None
    s.turn += 1
    assert A(s, type='play', seat=P, iid='el2') is None
    if s.pending:
        A(s, type='resolve', seat=P, iids=[u.iid])
    assert Z.main[-1].iid == 'el2', 'Elnuk Herd recycled'


def _bf_game(bfn, auto_mode):
    s = mk()
    P = s.active
    Z = s.players[P].zones
    s.cd[by(bfn).id] = by(bfn)
    s.bfs[0].card.cid = by(bfn).id
    s.auto = O(p1=auto_mode, p2=auto_mode)
    u = take_unit(s, P, lambda c: not re.search(r'conquer|move|attack', text(s, c), re.I))
    u.ex = False
    Z.base.append(u)
    s.bfs[0].units.p1 = []
    s.bfs[0].units.p2 = []
    s.bfs[0].ctrl = None
    return s, P, Z, u


def test_battlefields_zaun_monastery_manual_log():
    s, P, Z, u = _bf_game('Zaun Warrens', True)
    hand = len(Z.hand)
    assert A(s, type='move', seat=P, iid=u.iid, to={'bf': 0, 'side': P}) is None
    assert s.pending and s.pending.kind == 'discard', 'Zaun Warrens: discard first'
    assert A(s, type='resolve', seat=P, iids=[Z.hand[0].iid]) is None
    assert len(Z.hand) == hand, 'then draw 1'
    s, P, Z, u = _bf_game('Ruined Monastery', True)
    runes = len(Z.runes)
    A(s, type='move', seat=P, iid=u.iid, to={'bf': 0, 'side': P})
    assert s.pending and s.pending.kind == 'confirm', 'Ruined Monastery asks'
    assert A(s, type='resolve', seat=P, yes=True) is None
    assert s.pending.kind == 'discard'
    A(s, type='resolve', seat=P, iids=[Z.hand[0].iid])
    assert len(Z.runes) == runes + 1
    assert Z.runes[-1].ex, 'channeled exhausted'
    s, P, Z, u = _bf_game('Zaun Warrens', False)
    A(s, type='move', seat=P, iid=u.iid, to={'bf': 0, 'side': P})
    A(s, type='conquer', seat=P, bf=0)
    assert not s.pending and any(re.search(r'Zaun Warrens \(conquête.*À appliquer à la main', l.msg) for l in s.log), 'manual mode: written in the log'


def test_falling_star_hits_twice():
    """"Do this 2 times: Deal 3 to a unit": 3 + 3 on the same unit, or on two units; a missing second target is asked."""
    def run(targets, n_units=2):
        s = mk()
        H, Ai = 'p1', 'p2'
        s.auto = O(p1=False, p2=False)
        s.active = H
        for k in range(n_units):
            u = take_unit(s, Ai)
            u.iid, u.dmg, u.buff = f'v{k}', 0, 10  # sturdy: the damage stays readable
            s.bfs[0].units[Ai].append(u)
        s.players[H].zones.hand.append(card(s, 'fs', 'Falling Star', H))
        assert A(s, type='play', seat=H, iid='fs', targets=targets) is None
        A(s, type='chainPass', seat=Ai)
        A(s, type='chainResolve', seat=H)
        return s
    dmg = lambda s, i: (g.find(s, i).c.dmg or 0) if g.find(s, i) and g.find(s, i).zone == 'bf' else 'gone'  # noqa: E731
    s = run(['v0', 'v0'])
    assert dmg(s, 'v0') == 6 and dmg(s, 'v1') == 0, 'both hits on the same unit'
    s = run(['v0', 'v1'])
    assert dmg(s, 'v0') == 3 and dmg(s, 'v1') == 3, 'one hit each'
    s = run(['v0'])
    assert s.pending and s.pending.kind == 'target', 'second hit: asked'
    assert A(s, type='resolve', seat='p1', iids=['v0']) is None
    assert dmg(s, 'v0') == 6


def test_star_crossed_needs_both_targets():
    """Rule 355.8: Star-Crossed needs a friendly AND an enemy unit to be played."""
    s = mk()
    H, Ai = 'p1', 'p2'
    s.auto = O(p1=False, p2=False)
    s.active = H
    for zp in (H, Ai):
        for b in s.bfs:
            b.units[zp] = []
        s.players[zp].zones.base = [x for x in s.players[zp].zones.base if g.cd(s, x).type != 'Unit']
    e = take_unit(s, Ai)
    e.iid = 'e0'
    s.bfs[0].units[Ai].append(e)
    s.players[H].zones.hand.append(card(s, 'sc', 'Star-Crossed', H))
    assert A(s, type='play', seat=H, iid='sc', targets=['e0']) is not None, 'no friendly unit: refused'
    m = take_unit(s, H)
    m.iid = 'm0'
    s.bfs[0].units[H].append(m)
    assert A(s, type='play', seat=H, iid='sc', targets=['m0', 'e0']) is None


def _bare(s):
    """No unit or gear on the board, 10 energy and 6 power for p1, p1's turn, manual mode."""
    s.auto = O(p1=False, p2=False)
    s.active = 'p1'
    for zp in ('p1', 'p2'):
        for b in s.bfs:
            b.units[zp] = []
            b.gear = None
        s.players[zp].zones.base = []
    s.players['p1'].pool = O(e=10, p=['any'] * 6)


def test_draw_spells_need_a_target():
    """A spell that draws needs a legal target: Salvage (a gear, even though it says "may"), Stupefy and Discipline
    (any unit), Deathgrip (two friendly units), Life from Stone and Sacrifice (their additional cost on a friendly unit)."""
    s = mk()
    H, Ai = 'p1', 'p2'
    _bare(s)
    for i, n in enumerate(('Salvage', 'Stupefy', 'Discipline', 'Deathgrip', 'Life from Stone', 'Sacrifice')):
        s.players[H].zones.hand.append(card(s, f'x{i}', n, H))
        assert A(s, type='play', seat=H, iid=f'x{i}') is not None, f'{n}: refused on an empty board'
    s.players[Ai].zones.base.append(card(s, 'ca', 'Cloth Armor', Ai))
    assert A(s, type='play', seat=H, iid='x0', targets=['ca']) is None, 'Salvage: an enemy gear is a target'
    e = take_unit(s, Ai, lambda x: g.hp(s, x) < 5)
    e.iid = 'e0'
    s.bfs[0].units[Ai].append(e)
    s.chain = []
    assert A(s, type='play', seat=H, iid='x1', targets=['e0']) is None, 'Stupefy: an enemy unit is a target'


def test_counter_needs_a_spell_on_the_stack():
    """Defy with an empty stack would only waste itself (an AI cast it so): a counter needs a spell it can counter."""
    s = mk()
    H, Ai = 'p1', 'p2'
    _bare(s)
    s.players[H].zones.hand += [card(s, 'df', 'Defy', H), card(s, 'hu', 'Hush', H)]
    s.chain = []
    assert 'contrer' in (A(s, type='play', seat=H, iid='df') or ''), 'Defy: refused with an empty stack'
    sp = card(s, 'sp', 'Stupefy', Ai)
    sp.cb = O(by=Ai, targets=[], seen=False)
    s.chain = [sp]
    assert 'contrer' in (A(s, type='play', seat=H, iid='hu') or ''), 'Hush: Stupefy costs less than 2 Power'
    assert A(s, type='play', seat=H, iid='df') is None, 'Defy: counters Stupefy'


def test_deathgrip_kills_one_friend_to_pump_another():
    s = mk()
    H = 'p1'
    _bare(s)
    a, b = take_unit(s, H, lambda x: g.hp(s, x) < 5), take_unit(s, H, lambda x: g.hp(s, x) < 5)
    a.iid, b.iid = 'u0', 'u1'
    s.players[H].zones.base += [a]
    s.players[H].zones.hand.append(card(s, 'dg', 'Deathgrip', H))
    assert A(s, type='play', seat=H, iid='dg', targets=['u0']) is not None, 'one friendly unit: refused'
    s.players[H].zones.base += [b]
    ma, mb = g.hp(s, a), g.hp(s, b)
    assert A(s, type='play', seat=H, iid='dg', targets=['u0', 'u1']) is None
    for _ in range(6):
        if s.chain:
            A(s, type='chainPass', seat='p2') or A(s, type='chainResolve', seat=H)
    assert 'u0' in [c.iid for c in s.players[H].zones.trash]
    assert g.hp(s, b) == ma + mb


def test_mandatory_additional_costs():
    s = mk()
    H = 'p1'
    _bare(s)
    s.players[H].zones.hand += [card(s, 'ls', 'Life from Stone', H), card(s, 'sa', 'Sacrifice', H)]
    small = take_unit(s, H, lambda x: g.hp(s, x) < 5)
    small.iid = 's0'
    small.ex = True
    s.players[H].zones.base.append(small)
    assert A(s, type='play', seat=H, iid='ls') is not None, 'Life from Stone: no ready unit'
    assert A(s, type='play', seat=H, iid='sa') is not None, 'Sacrifice: no Mighty unit'
    small.ex = False
    assert A(s, type='play', seat=H, iid='ls') is None
    assert small.ex, 'the unit is exhausted as the cost'
    big = take_unit(s, H, lambda x: g.hp(s, x) >= 5)
    big.iid = 'b0'
    s.players[H].zones.base.append(big)
    s.chain = []
    assert A(s, type='play', seat=H, iid='sa') is None
    assert 'b0' in [c.iid for c in s.players[H].zones.trash], 'the Mighty unit is killed as the cost'


def test_vi_ambushed_into_attack_stuns():
    """Rule 464.2.c.3.a: Vi, Peacekeeper played by Ambush into her own attack becomes an attacker: "When I attack" stuns."""
    s = mk()
    H, Ai = 'p1', 'p2'
    s.auto = O(p1=False, p2=False)
    s.active = H
    s.started = s.turn
    for zp in (H, Ai):
        for b in s.bfs:
            b.units[zp] = []
    e = take_unit(s, Ai)
    e.iid, e.buff = 'e0', 10
    s.bfs[0].units[Ai].append(e)
    s.bfs[0].ctrl = Ai
    w = card(s, 'w', 'Vi, Peacekeeper', H)
    w.ex = False
    s.players[H].zones.base.append(w)
    assert A(s, type='move', seat=H, iid='w', to=O(bf=0, side=H)) is None
    e.st = False  # the first Vi's stun, undone: the second one must stun on her own
    s.players[H].zones.hand.append(card(s, 'vi', 'Vi, Peacekeeper', H))
    assert A(s, type='play', seat=H, iid='vi', to=O(bf=0)) is None
    assert g.find(s, 'e0').c.st, 'ambushed Vi stuns'


def test_non_combat_showdown_lets_opponent_respond():
    """Rule 344.2 / 348.2: units arriving at a battlefield with no enemy open a showdown; the opponent may answer
    (Hextech Ray kills the newcomer) and the battlefield is conquered only once both have passed."""
    s = mk()
    H, Ai = 'p1', 'p2'
    s.auto = O(p1=True, p2=True)
    s.active = H
    s.started = s.turn
    for zp in (H, Ai):
        for b in s.bfs:
            b.units[zp] = []
        s.bfs[0].ctrl = None
    u = take_unit(s, H, lambda x: 0 < (g.cd(s, x).might or 0) <= 3)
    u.iid, u.ex = 'u', False
    s.players[H].zones.base.append(u)
    sc = s.players[H].score
    assert g.apply(s, O(type='move', seat=H, iid='u', to=O(bf=0, side=H))) is None
    assert s.showdown and s.showdown.bf == 0 and s.bfs[0].ctrl != H, 'no instant conquest'
    assert s.showdown.focus == H
    assert g.apply(s, O(type='pass', seat=H)) is None
    s.players[Ai].pool = O(e=5, p=['any'] * 3)
    s.players[Ai].zones.hand.append(card(s, 'hr', 'Hextech Ray', Ai))
    assert g.apply(s, O(type='play', seat=Ai, iid='hr', targets=['u'])) is None, 'the opponent answers the arrival'
    g.apply(s, O(type='chainPass', seat=H)) or g.apply(s, O(type='chainResolve', seat=Ai))
    assert g.find(s, 'u').zone == 'trash'
    while s.showdown and not s.chain:
        assert g.apply(s, O(type='pass', seat=s.showdown.focus)) is None
    assert s.players[H].score == sc and s.bfs[0].ctrl != H, 'nothing left to conquer'


def test_manual_gold_pays_power():
    """Manual mode: a Gold's power in the pool pays the card's power cost (Thousand-Tailed Watcher), the rest by hand."""
    s = mk()
    H = 'p1'
    s.auto = O(p1=False, p2=False)
    s.active = H
    s.started = s.turn
    gd = card(s, 'gd', 'Gold', H)
    gd.ex = False
    s.players[H].zones.base.append(gd)
    assert A(s, type='gold', seat=H, iid='gd') is None
    assert s.players[H].pool.p == ['any']
    s.players[H].zones.hand.append(card(s, 'w', 'Thousand-Tailed Watcher', H))
    assert A(s, type='play', seat=H, iid='w', accel=False) is None
    assert s.players[H].pool.p == [], 'the Gold paid the Mind power'


def test_flash_recall_keeps_unit_once_and_equipped():
    """Flash moves a friendly unit to base: one copy (not also in hand), its gear still attached."""
    s = mk()
    H, Ai = 'p1', 'p2'
    s.auto = O(p1=True, p2=True)
    s.active = H
    s.started = s.turn
    s.players[H].pool = O(e=10, p=['any'] * 6)
    ir = card(s, 'ir', 'Irelia, Fervent', H)
    s.bfs[0].units[H].append(ir)
    for gid, gn in (('b1', 'Boots of Swiftness'), ('ga', 'Guardian Angel')):
        gc = card(s, gid, gn, H)
        gc.att = 'ir'
        s.players[H].zones.base.append(gc)
    s.players[H].zones.hand.append(card(s, 'fl', 'Flash', H))
    assert A(s, type='play', seat=H, iid='fl', targets=['ir']) is None
    for _ in range(4):
        if s.chain:
            A(s, type='chainPass', seat=Ai) or A(s, type='chainResolve', seat=H)
        elif s.pending:
            A(s, type='resolve', seat=s.pending.to, iids=[])
    every = [c.iid for z in s.players[H].zones.values() if isinstance(z, list) for c in z] + [c.iid for b in s.bfs for c in b.units[H]]
    assert every.count('ir') == 1, every
    assert g.find(s, 'ir').zone == 'base'
    assert all(g.find(s, x).c.att == 'ir' for x in ('b1', 'ga')), 'gear still attached'


def test_guardian_angel_in_base_and_unit_not_equippable():
    """Guardian Angel saving a unit already in base: one copy, the card next to it stays. A Weaponmaster unit
    (its reminder text says [Equip]) is not an Equipment."""
    s = mk()
    H = 'p1'
    s.active = H
    s.players[H].zones.base[:] = []
    ga = card(s, 'ga', 'Guardian Angel', H)
    ga.att = 'lu'
    lu, ca = card(s, 'lu', 'Lucian, Merciless', H), card(s, 'ca', 'Cloth Armor', H)
    s.players[H].zones.base += [ga, lu, ca]
    g.kill(s, g.find(s, 'lu'))
    ids = [c.iid for c in s.players[H].zones.base]
    assert ids.count('lu') == 1 and 'ca' in ids and 'ga' not in ids, ids
    assert 'ga' in [c.iid for c in s.players[H].zones.trash]
    s.players[H].pool = O(e=10, p=['any'] * 6)
    assert A(s, type='equip', seat=H, iid='lu', unit='lu') == 'équipement introuvable'
    assert g.find(s, 'lu').c.att is None


def test_irelia_chosen_and_readied():
    """Irelia, Fervent: +1 when chosen, +1 when readied; Irelia, Blade Dancer readies the chosen unit for 1 power."""
    s = mk()
    H, Ai = 'p1', 'p2'
    s.auto = O(p1=True, p2=True)
    s.active = H
    s.started = s.turn
    s.players[H].pool = O(e=10, p=['any'] * 6)
    leg = card(s, 'lg', 'Irelia, Blade Dancer', H)
    leg.ex = False
    s.players[H].zones.legend = [leg]
    ir = card(s, 'ir', 'Irelia, Fervent', H)
    ir.ex = True
    s.bfs[0].units[H].append(ir)
    m0 = g.hp(s, ir)
    s.players[H].zones.hand.append(card(s, 'dc', 'Discipline', H))
    assert A(s, type='play', seat=H, iid='dc', targets=['ir']) is None
    for _ in range(6):
        if s.chain:
            A(s, type='chainPass', seat=Ai) or A(s, type='chainResolve', seat=H)
        elif s.pending and s.pending.kind == 'confirm':
            assert A(s, type='resolve', seat=s.pending.to, yes=True) is None
        elif s.pending:
            break
    assert not ir.ex, 'readied by the legend'
    assert leg.ex, 'legend exhausted'
    assert g.hp(s, ir) == m0 + 2 + 1 + 1, ('Discipline +2, chosen +1, readied +1', g.hp(s, ir), m0)
    every = [c.iid for b in s.bfs for c in b.units[H]] + [c.iid for z in s.players[H].zones.values() if isinstance(z, list) for c in z]
    assert every.count('ir') == 1


def test_spend_my_buff_abilities():
    """Sett, Brawler / Udyr, Wildman: "Spend my buff: ..." costs the unit's own buff (refused without one); Udyr's modes
    are each once per turn; Riven, Broken Blade's "spend my buff" modes need her buff."""
    s = mk()
    H, Ai = 'p1', 'p2'
    s.auto = O(p1=True, p2=True)
    s.active = H
    s.started = s.turn
    st = card(s, 'st', 'Sett, Brawler', H)
    s.bfs[0].units[H].append(st)
    m0 = g.hp(s, st)
    assert A(s, type='activate', seat=H, iid='st', k=0) is not None, 'no buff: refused'
    st.buff = 1
    assert A(s, type='activate', seat=H, iid='st', k=0) is None
    assert not st.buff and g.hp(s, st) == m0 + 4, 'buff spent, +4 this turn'

    ud = card(s, 'ud', 'Udyr, Wildman', H)
    ud.ex = True
    s.bfs[0].units[H].append(ud)
    ud.buff = 1
    assert A(s, type='activate', seat=H, iid='ud', k=0) is None
    assert s.pending and s.pending.kind == 'mode' and len(s.pending.opts) == 4
    ready = next(o.i for o in s.pending.opts if 'Redresser' in o.label)
    assert A(s, type='resolve', seat=H, modes=[ready]) is None
    assert not ud.ex, 'Udyr readied'
    ud.buff = 1
    assert A(s, type='activate', seat=H, iid='ud', k=0) is None
    assert ready not in [o.i for o in s.pending.opts], 'already chosen this turn'
    A(s, type='resolve', seat=H, modes=[s.pending.opts[-1].i])

    rv = card(s, 'rv', 'Riven, Broken Blade', H)
    s.bfs[0].units[H].append(rv)
    g.trigger(s, rv, 'exhausted', H, 0)
    g.runFx(s)
    assert s.pending and s.pending.kind == 'mode' and len(s.pending.opts) == 1, 'no buff: only "Buff me"'


def _resolve(s, H='p1'):
    for _ in range(8):
        if s.chain:
            A(s, type='chainPass', seat=other(H)) or A(s, type='chainResolve', seat=H)


def test_nasus_new_cards():
    """The cards of the user's 18 Dec Nasus list: En Garde, Lonely Poro, Siphoning Strike, Tomb-Raider Barbara."""
    s = mk()
    H, Ai = 'p1', 'p2'
    _bare(s)
    for n in ('En Garde', 'Lonely Poro', 'Siphoning Strike', 'Tomb-Raider Barbara', 'Cloth Armor', 'Shipyard Skulker'):
        s.cd[by(n).id] = by(n)
    # En Garde: +1, and +1 more when the unit is alone there
    u = card(s, 'u1', 'Shipyard Skulker', H)
    s.bfs[0].units[H] = [u]
    s.players[H].zones.hand.append(card(s, 'eg', 'En Garde', H))
    m0 = g.hp(s, u)
    assert A(s, type='play', seat=H, iid='eg', targets=['u1']) is None
    _resolve(s)
    assert g.hp(s, u) == m0 + 2, f'En Garde on a lone unit: +2 (got {g.hp(s, u) - m0})'
    # Siphoning Strike: 4 damage to a unit at a battlefield (7 with 7 runes); a kill channels 1 rune exhausted
    e = card(s, 'e1', 'Shipyard Skulker', Ai)
    s.bfs[0].units[Ai] = [e]
    s.players[H].zones.hand.append(card(s, 'ss', 'Siphoning Strike', H))
    runes0 = len(s.players[H].zones.runes)
    assert A(s, type='play', seat=H, iid='ss', targets=['e1']) is None
    _resolve(s)
    assert 'e1' in [c.iid for c in s.players[Ai].zones.trash], 'Siphoning Strike kills a 3 Might unit'
    assert len(s.players[H].zones.runes) == runes0 + 1, 'the kill channels a rune'
    # Lonely Poro: dies alone, its owner draws 1
    lp = card(s, 'lp', 'Lonely Poro', Ai)
    s.bfs[1].units[Ai] = [lp]
    hand0 = len(s.players[Ai].zones.hand)
    s.players[H].pool = O(e=10, p=['any'] * 6)
    s.players[H].zones.hand.append(card(s, 'ss2', 'Siphoning Strike', H))
    assert A(s, type='play', seat=H, iid='ss2', targets=['lp']) is None
    _resolve(s)
    assert len(s.players[Ai].zones.hand) == hand0 + 1, 'Lonely Poro died alone: draw 1'
    # Tomb-Raider Barbara: with 7+ runes, kills an enemy gear
    gr = card(s, 'gr', 'Cloth Armor', Ai)
    s.players[Ai].zones.base = [gr]
    z = s.players[H].zones
    while len(z.runes) < 7 and z.runeDeck:
        z.runes.append(z.runeDeck.pop())
    s.players[H].pool = O(e=10, p=['any'] * 6)
    z.hand.append(card(s, 'tb', 'Tomb-Raider Barbara', H))
    assert A(s, type='play', seat=H, iid='tb') is None
    _resolve(s)
    for _ in range(4):
        if s.pending and s.pending.to == H:
            A(s, type='resolve', seat=H, iids=['gr'])
    assert 'gr' in [c.iid for c in s.players[Ai].zones.trash], 'Barbara kills the enemy gear'


def test_nasus_legend_sees_empower():
    """Nasus, Curator of the Sands: an activated ability costing 7+ Energy lets him ready 2 runes; [Empower] is one
    (Steel Paws, 7 Energy: the user was not offered the runes)."""
    s = mk()
    H = 'p1'
    _bare(s)
    s.auto = O(p1=True, p2=True)
    for n in ('Nasus, Curator of the Sands', 'Steel Paws'):
        s.cd[by(n).id] = by(n)
    s.players[H].zones.legend = [card(s, 'nl', 'Nasus, Curator of the Sands', H)]
    s.players[H].zones.base = [card(s, 'sp', 'Steel Paws', H)]
    z = s.players[H].zones
    while len(z.runes) < 8 and z.runeDeck:
        z.runes.append(z.runeDeck.pop())
    s.players[H].pool = O(e=0, p=[])
    assert A(s, type='empower', seat=H, iid='sp') is None
    q = s.pending
    assert q and 'Nasus' in (q.text or '') + (q.card or ''), f'Nasus offers to ready 2 runes (pending: {q})'
    ex0 = sum(1 for r in z.runes if r.ex)
    A(s, type='resolve', seat=H, yes=True)
    assert sum(1 for r in z.runes if r.ex) == ex0 - 2, 'two runes readied'
