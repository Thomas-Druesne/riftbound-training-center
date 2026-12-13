"""test.js, reducer section (synthetic cards), ported to pytest. Asserts on ai.js internals are left out (the AI is not
ported yet); where test.js lets the AI answer, the action the AI picks there is applied directly."""
from riftbound import game as g
from riftbound.jsobj import O
from helpers import A, CARDS, J, cards, deck, game0, get, mkc, new_game, other, pregame, real


def test_bo3_loser_chooses_who_starts():
    t = g.newState()
    t.seats = O(p1=O(name='A'), p2=O(name='B'))
    t.auto = O(p1=True, p2=True)
    assert g.apply(t, O(type='start', cards=CARDS, decks=O(p1=deck('B1'), p2=deck('B2')), chooser='p2')) is None
    for p in ('p1', 'p2'):
        A(t, type='chooseBf', seat=p, cid=t.bfOpts[p][0])
    assert t.stage == 'dice'
    assert A(t, type='callParity', seat=t.dice.caller, parity='pair'), 'no die when the loser chooses'
    assert A(t, type='chooseFirst', seat='p1', first=True), 'only the loser chooses'
    assert A(t, type='chooseFirst', seat='p2', first=False) is None
    assert t.first == 'p1', 'the loser let the winner start'
    assert t.stage == 'mulligan'


def test_reducer_core():
    s = new_game(deck('B1'), deck('B2'), CARDS)
    z = s.players.p1.zones
    assert s.stage == 'bf' and len(s.bfs) == 0
    assert A(s, type='move', seat='p1', iid='c1', to={'p': 'p1', 'zone': 'base'}), 'no board action before the game starts'
    A(s, type='chooseBf', seat='p1', cid='B1')
    assert g.viewFor(s, 'p2').bfPick.p1 == 'hidden', 'opponent pick hidden'
    assert A(s, type='mulligan', seat='p1', iids=['c1', 'c2', 'c3']), 'mulligan not during bf pick'
    pregame(s, {'p1': lambda s: [c.iid for c in s.players.p1.zones.hand[:2]], 'p2': lambda s: []})
    p1First = s.first == 'p1'
    assert len(z.hand) == (5 if p1First else 4)
    assert len(z.runes) == (2 if p1First else 0)
    assert len(s.bfs) == 2
    assert A(s, type='startTurn', seat=s.first), 'turn already started'
    v = g.viewFor(s, 'p2')
    assert all(c.hidden and not c.cid for c in v.players.p1.zones.hand), 'opponent hand hidden'
    assert all(not c.cid for c in v.players.p1.zones.main), 'opponent deck hidden'
    if not p1First:
        assert A(s, type='endTurn', seat='p2') is None
        assert len(z.runes) == 3, 'second player channels 3 on turn 1'
    for r in z.runes:
        r.ex = True
    z.runes[0].ex = z.runes[1].ex = False
    u = next(c for c in z.hand if c.cid == 'U')
    assert A(s, type='play', seat='p1', iid=u.iid) is None
    assert all(r.ex for r in z.runes) and z.base[0].ex
    assert A(s, type='play', seat='p1', iid=z.hand[0].iid), 'no runes left'
    z.base[0].ex = False
    A(s, type='move', seat='p1', iid=u.iid, to={'bf': 0, 'side': 'p1'})
    assert s.bfs[0].ctrl == 'p1' and s.players.p1.score == 1 and u.ex
    z2 = s.players.p2.zones
    dfd = z2.champion[0]
    A(s, type='move', seat='p2', iid=dfd.iid, to={'bf': 1, 'side': 'p2'}, free=True)
    assert s.bfs[1].ctrl == 'p2'
    assert A(s, type='move', seat='p1', iid=u.iid, to={'bf': 1, 'side': 'p1'}), 'exhausted unit, no Ganking: standard move refused'
    A(s, type='move', seat='p1', iid=u.iid, to={'bf': 1, 'side': 'p1'}, free=True)
    assert s.bfs[0].ctrl is None, 'leaving a battlefield drops control'
    assert s.showdown and s.showdown.bf == 1, 'moving into enemy units opens a showdown'
    A(s, type='pass', seat='p1')
    A(s, type='pass', seat='p2')
    assert s.showdown is None, 'two passes: combat'
    assert s.bfs[1].ctrl == 'p1' and z2.trash[0].iid == dfd.iid and s.players.p1.score == 2
    A(s, type='undo', seat='p1')
    assert s.bfs[1].ctrl == 'p2', 'undo restores the combat'


def test_play_effects_discard_prompt():
    t, cs = game0({'id': 'BW', 'name': 'Bewitching Spirit', 'type': 'Unit', 'energy': 0, 'might': 2, 'domain': ['Fury'], 'text': 'When you play me, choose a player. They discard 1.'},
                  {'id': 'RD', 'name': 'Ready Guy', 'type': 'Unit', 'energy': 0, 'might': 1, 'domain': ['Fury'], 'text': 'I enter ready.'})
    t.active = 'p1'
    h1, h2 = t.players.p1.zones.hand, t.players.p2.zones.hand
    h1.extend([mkc('x1', 'BW', 'p1'), mkc('x2', 'RD', 'p1')])
    assert A(t, type='play', seat='p1', iid='x1', to={'bf': 0}), 'non-Ambush units cannot be played to a battlefield'
    assert A(t, type='play', seat='p1', iid='x1') is None
    assert next(c for c in t.players.p1.zones.base if c.iid == 'x1').ex, 'units enter exhausted'
    assert t.pending.kind == 'discard' and t.pending.to == 'p2'
    assert A(t, type='draw', seat='p1'), 'blocked while the opponent chooses'
    n2 = len(h2)
    assert A(t, type='resolve', seat='p2', iids=[h2[0].iid]) is None  # test.js: the AI's answer
    assert len(h2) == n2 - 1 and t.pending is None
    A(t, type='play', seat='p1', iid='x2')
    assert next(c for c in t.players.p1.zones.base if c.iid == 'x2').ex is False, '"I enter ready" units stay ready'


def test_rune_pool_deathknell_buff_prompt():
    t, cs = game0({'id': 'FF', 'name': 'Ferrous Forerunner', 'type': 'Unit', 'energy': 6, 'power': 1, 'might': 6, 'domain': ['Fury'], 'text': '[Deathknell] — Play two 3 :rb_might: Mech unit tokens to your base. (When I die, get the effect.)'},
                  {'id': 'PR', 'name': 'Pit Rookie', 'type': 'Unit', 'energy': 0, 'might': 2, 'domain': ['Fury'], 'text': "When you play me, buff another friendly unit. (If it doesn't have a buff, it gets a +1 :rb_might: buff.)"})
    P = t.first
    Z = t.players[P].zones
    while len(Z.runes) < 7:
        A(t, type='channel', seat=P, n=1)
    for r in Z.runes[:6]:
        A(t, type='exhaust', seat=P, iid=r.iid)
    A(t, type='recycle', seat=P, iid=Z.runes[6].iid)
    assert [t.players[P].pool.e, len(t.players[P].pool.p)] == [6, 1]
    Z.hand.append(mkc('ff', 'FF', P))
    assert A(t, type='play', seat=P, iid='ff') is None, 'pool pays 6 energy + 1 power'
    assert [t.players[P].pool.e, len(t.players[P].pool.p)] == [0, 0]
    A(t, type='kill', seat=P, iid='ff')
    mechs = [c for c in Z.base if t.cd[c.cid].name == 'Mech']
    assert len(mechs) == 2, 'Deathknell plays two Mech tokens'
    assert g.hp(t, mechs[0]) == 3
    A(t, type='move', seat=P, iid=mechs[0].iid, to={'p': P, 'zone': 'trash'})
    assert not any(c.iid == mechs[0].iid for c in Z.trash), 'tokens vanish outside the board'
    Z.hand.append(mkc('pr', 'PR', P))
    A(t, type='token', seat=P, name='Recruit', n=1)
    assert A(t, type='play', seat=P, iid='pr') is None
    assert t.pending.kind == 'buff', 'two other units: choose one'
    assert A(t, type='resolve', seat=P, iids=['pr']), 'not itself'
    assert A(t, type='resolve', seat=P, iids=[mechs[1].iid]) is None
    assert g.hp(t, mechs[1]) == 4, 'buffed +1'


def test_core_rules_scoring_burnout_timing_hidden_equip():
    t, cs = game0({'id': 'BOLT', 'name': 'Bolt', 'type': 'Spell', 'energy': 0, 'domain': ['Fury'], 'text': 'Deal 3 to a unit at a battlefield.'},
                  {'id': 'RX', 'name': 'Quick', 'type': 'Spell', 'energy': 0, 'domain': ['Fury'], 'text': '[Reaction] (Play any time.) Draw 1.'},
                  {'id': 'HID', 'name': 'Sneak', 'type': 'Spell', 'energy': 5, 'domain': ['Fury'], 'text': '[Hidden] (Hide now.) Draw 2.'},
                  {'id': 'SW', 'name': 'Sword', 'type': 'Gear', 'energy': 0, 'might': 3, 'domain': ['Fury'], 'tags': ['Equipment'], 'text': '[Equip] :rb_rune_fury: (Attach.)'})
    P = t.active
    Op = other(P)
    Z = t.players[P].zones
    pl = t.players[P]
    Z.base.append(mkc('a1', 'U', P))
    A(t, type='move', seat=P, iid='a1', to={'bf': 0, 'side': P})
    assert pl.score == 1
    A(t, type='move', seat=P, iid='a1', to={'p': P, 'zone': 'base'}, free=True)
    A(t, type='move', seat=P, iid='a1', to={'bf': 0, 'side': P}, free=True)
    assert pl.score == 1, 'a battlefield scores once per turn'
    pl.score = 7
    h0 = len(Z.hand)
    b = mkc('b1', 'U', P)
    Z.base.append(b)
    t.scored[P] = []
    A(t, type='move', seat=P, iid='b1', to={'bf': 1, 'side': P})
    assert pl.score == 7, 'final point refused'
    assert len(Z.hand) == h0 + 1, 'draws instead'
    oz = t.players[Op].zones
    oz.hand.extend([mkc('rx', 'RX', Op), mkc('nx', 'U', Op)])
    assert A(t, type='play', seat=Op, iid='nx'), 'not your turn'
    assert A(t, type='play', seat=Op, iid='rx') is None, 'Reaction on the opponent turn'
    assert len(t.chain) == 1, 'spells go on the stack'
    A(t, type='chainPass', seat=P)
    A(t, type='chainResolve', seat=Op)
    assert len(t.chain) == 0
    t.bfs[1].units[Op].append(mkc('e1', 'U', Op))
    Z.hand.append(mkc('bolt', 'BOLT', P))
    assert A(t, type='play', seat=P, iid='bolt', targets=['e1']) is None
    A(t, type='chainPass', seat=Op)
    A(t, type='chainResolve', seat=P)
    assert any(c.iid == 'e1' for c in oz.trash), 'Bolt kills the 2 might unit'
    os_ = t.players[Op].score
    Z.trash.extend(Z.main)
    del Z.main[:]
    A(t, type='draw', seat=P, n=1)
    assert t.players[Op].score == os_ + 1, 'Burn Out gives the opponent 1 point'
    assert len(Z.main) > 0
    while len(Z.runes) < 3:
        A(t, type='channel', seat=P, n=1)
    Z.hand.append(mkc('hid', 'HID', P))
    assert A(t, type='hide', seat=P, iid='hid', bf=1) is None
    assert len(t.bfs[1].hidden) == 1
    assert g.viewFor(t, Op).bfs[1].hidden[0].hidden, 'hidden from the opponent'
    assert A(t, type='play', seat=P, iid='hid'), 'not the same turn'
    t.turn += 1
    assert A(t, type='play', seat=P, iid='hid') is None, 'free next turn'
    Z.base.append(mkc('sw', 'SW', P))
    for r in Z.runes:
        r.ex = False
    assert A(t, type='equip', seat=P, iid='sw', unit='b1') is None
    assert g.hp(t, b) == 5, 'equipment adds its Might'


def test_manual_human_vs_ai_stack():
    t, cs = game0({'id': 'SAB', 'name': 'Sabotage', 'type': 'Spell', 'energy': 1, 'power': 1, 'domain': ['Fury'], 'text': 'Choose an opponent. They reveal their hand. Choose a non-unit card from it, and recycle that card.'},
                  {'id': 'CTR', 'name': 'Nope', 'type': 'Spell', 'energy': 0, 'domain': ['Fury'], 'text': '[Reaction] (Play any time.) Counter a spell.'},
                  {'id': 'PUMP', 'name': 'Pump', 'type': 'Spell', 'energy': 0, 'domain': ['Fury'], 'text': '[Action] (Showdowns.) Give a unit +5 :rb_might: this turn.'})
    H = t.active
    Ai = other(H)
    t.auto = O({Ai: True})
    ZH, ZA = t.players[H].zones, t.players[Ai].zones
    ready = len([r for r in ZH.runes if not r.ex])
    ZH.hand.append(mkc('sab', 'SAB', H))
    assert A(t, type='play', seat=H, iid='sab') is None, 'human plays without paying'
    assert len([r for r in ZH.runes if not r.ex]) == ready, 'no rune touched'
    assert A(t, type='chainResolve', seat=H), 'the AI decides first'
    A(t, type='chainPass', seat=Ai)
    assert A(t, type='chainResolve', seat=H) is None
    assert all(c.rev for c in ZA.hand), 'Sabotage reveals the AI hand'
    assert all(c.cid for c in g.viewFor(t, H).players[Ai].zones.hand), 'the human sees it'
    ZA.hand.append(mkc('gearx', 'CTR', Ai))
    if not t.pending:
        t.fxQueue = [J({'who': 'self', 'kind': 'pick', 'from': 'oppHand', 'filter': {'notTypes': ['Unit']}, 'then': 'recycle', 'by': H, 'card': 'Sabotage', 'src': 'sab'})]
        g.runFx(t)
    assert t.pending and t.pending.kind == 'pick', 'Sabotage: pick a card of the revealed hand'
    assert all(g.cd(t, next(c for c in ZA.hand if c.iid == i)).type != 'Unit' for i in t.pending.cards), 'only non-unit cards'
    i = 'gearx' if 'gearx' in t.pending.cards else t.pending.cards[0]
    assert A(t, type='resolve', seat=H, iids=[i]) is None
    assert not any(c.iid == i for c in ZA.hand) and ZA.main[-1].iid == i, 'the chosen card is recycled'
    ZA.hand.append(mkc('ctr', 'CTR', Ai))
    ZH.hand.append(mkc('sab2', 'SAB', H))
    A(t, type='play', seat=H, iid='sab2')
    assert A(t, type='play', seat=Ai, iid='ctr') is None  # test.js: the hard AI's counter
    A(t, type='chainPass', seat=H)
    assert len(t.chain) == 0
    assert any(c.iid == 'sab2' for c in ZH.trash), 'countered'


def test_manual_showdown_focus_and_fight():
    t, cs = game0({'id': 'PUMP', 'name': 'Pump', 'type': 'Spell', 'energy': 0, 'domain': ['Fury'], 'text': '[Action] (Showdowns.) Give a unit +5 :rb_might: this turn.'})
    H = t.active
    Ai = other(H)
    t.auto = O({Ai: True})
    t.bfs[0].units[Ai].append(mkc('a1', 'U', Ai))
    t.bfs[0].ctrl = Ai
    t.players[H].zones.base.append(mkc('h1', 'U', H))
    t.players[Ai].zones.hand.append(mkc('pump', 'PUMP', Ai))
    A(t, type='move', seat=H, iid='h1', to={'bf': 0, 'side': H})
    assert t.showdown and t.showdown.focus == H, 'attacker has Focus'
    A(t, type='pass', seat=H)
    A(t, type='play', seat=Ai, iid='pump', targets=['a1'])  # test.js: the AI's combat trick
    A(t, type='chainPass', seat=H)
    assert t.showdown.focus == H, 'Focus back to the attacker'
    A(t, type='pass', seat=H)
    A(t, type='pass', seat=Ai)
    assert t.showdown is None
    assert len(t.bfs[0].units[H]) == 1, 'manual mode: no automatic combat damage'
    A(t, type='fight', seat=H, bf=0, att=H)
    assert any(c.iid == 'h1' for c in t.players[H].zones.trash), 'attacker died'
    assert t.bfs[0].ctrl == Ai


def test_human_draws_opening_hand_and_mulligan():
    t = g.newState()
    t.seats = O(p1=O(name='A'), p2=O(name='B'))
    t.auto = O(p2=True)
    g.apply(t, O(type='start', cards=CARDS, decks=O(p1=deck('B1'), p2=deck('B2'))))
    for p in ('p1', 'p2'):
        A(t, type='chooseBf', seat=p, cid=t.bfOpts[p][0])
    A(t, type='callParity', seat=t.dice.caller, parity='pair')

    def hand():
        return t.players.p1.zones.hand
    assert len(hand()) == 4, 'opening hand drawn for everyone'
    out = [hand()[0].iid, hand()[1].iid]
    A(t, type='mulligan', seat='p1', iids=out)
    assert len(hand()) == 4, 'replacements drawn at once'
    assert len(t.players.p1.mullNew) == 2 and not t.players.p1.mullDone
    assert not any(c.iid in out for c in hand()) and all(c.iid in out for c in t.players.p1.zones.main[-2:]), 'sent under the deck'
    assert A(t, type='mullConfirm', seat='p1') is None
    assert t.players.p1.mullDone
    A(t, type='mulligan', seat='p2', iids=[])
    assert t.stage == 'main'
    if t.active == 'p1':
        assert len(t.players.p1.zones.hand) == 4, 'the human draws the turn card by hand'


def test_duel():
    t, cs = game0()
    a, b = mkc('d1', 'C', 'p1'), mkc('d2', 'U', 'p2')
    a.tb = 2
    t.players.p1.zones.base.append(a)
    t.bfs[0].units.p2.append(b)
    assert A(t, type='duel', seat='p1', iid='d1', target='d2') is None
    assert any(c.iid == 'd2' for c in t.players.p2.zones.trash), 'duel kills the weaker unit'
    assert a.dmg == 2


def test_declared_targets_hidden_manual_undo_showdown():
    from riftbound import rules as R
    assert R.kw('Hidden (Hide now for :rb_rune_rainbow: to react with later.) When you play me...').hidden
    assert not R.kw('When you play a card from [Hidden], give me +2 :rb_might: this turn.').hidden, 'Ember Monk only mentions [Hidden]'
    t, cs = game0({'id': 'S', 'name': 'Zap', 'type': 'Spell', 'energy': 0, 'domain': ['Fury'], 'text': 'Deal 3 to a unit. Deal 3 to a unit.'},
                  {'id': 'H', 'name': 'Sneak', 'type': 'Unit', 'energy': 2, 'might': 2, 'domain': ['Fury'], 'text': '[Hidden] (Hide now.)'})
    t.auto = O(p2=True)
    t.active = 'p1'
    t.bfs[0].units.p1.append(mkc('h1', 'U', 'p1'))
    t.bfs[1].units.p2.extend([mkc('h2', 'U', 'p2'), mkc('h4', 'U', 'p2')])
    t.players.p1.zones.hand.extend([mkc('z1', 'S', 'p1'), mkc('z2', 'H', 'p1')])
    assert A(t, type='play', seat='p1', iid='z1', targets=['h2', 'nope', 7, 'h4']) is None
    assert t.chain[-1].cb.targets == ['h2', 'h4'], 'only real targets are kept'
    A(t, type='chainPass', seat='p2')
    A(t, type='chainResolve', seat='p1')
    assert not len(t.chain)
    assert not len(t.bfs[1].units.p2) and len(t.bfs[0].units.p1) == 1, 'the spell hits the declared targets only'
    t.bfs[1].units.p2.append(mkc('h5', 'U', 'p2'))
    assert A(t, type='hide', seat='p1', iid='z2', bf=1), 'not where the opponent has units'
    assert A(t, type='hide', seat='p1', iid='z2', bf=0) is None, 'manual: your units there are enough'
    assert t.bfs[0].ctrl == 'p1' and t.bfs[0].hidden[0].iid == 'z2'
    assert not t.showdown
    assert A(t, type='move', seat='p1', iid='h1', to={'bf': 1, 'side': 'p1'}, free=True) is None
    assert t.showdown, 'moving next to an enemy unit opens a showdown'
    assert A(t, type='undo', seat='p1') is None
    assert not t.showdown, 'undo removes the showdown'


def _real_setup(names):
    cs = cards() + [get(n) for n in names]
    t = new_game(deck('B1'), deck('B2'), cs)
    pregame(t)
    for c in cs:
        t.cd[c.id] = c
    t.auto = O()
    t.active = 'p1'
    return t


def _rk(iid, name, who):
    return mkc(iid, get(name).id if len(name) > 2 else name, who)


def test_card_effects_real_texts():
    names = ['Thrill of the Hunt', 'Challenge', 'Defy', 'Falling Star', 'Cannon Barrage', 'Singularity', 'Hush', 'Discipline']

    def cast(t, who, iid, targets, **extra):
        assert A(t, type='play', seat=who, iid=iid, targets=targets, **extra) is None

    def pas(t, who):
        assert A(t, type='chainPass', seat=other(who)) is None
    sd0 = {'bf': 0, 'att': 'p1', 'focus': 'p1', 'passes': 0, 'fresh': False, 'last': None}
    s1 = _real_setup(names)
    s1.bfs[0].units.p1.append(_rk('a1', 'U', 'p1'))
    s1.bfs[1].units.p1.append(_rk('a2', 'C', 'p1'))
    s1.bfs[0].units.p2.append(_rk('b1', 'U', 'p2'))
    s1.showdown = J(sd0)
    s1.players.p1.zones.hand.append(_rk('th', 'Thrill of the Hunt', 'p1'))
    cast(s1, 'p1', 'th', ['a2'])
    pas(s1, 'p1')
    assert s1.pending.kind == 'bf', 'the human chooses the battlefield'
    assert A(s1, type='resolve', seat='p1', bf=0) is None
    assert any(c.iid == 'a2' for c in s1.bfs[0].units.p1) and not len(s1.bfs[1].units.p1), 'Thrill: unit joins the fight'
    s2 = _real_setup(names)
    s2.bfs[0].units.p1.append(_rk('a1', 'C', 'p1'))
    s2.bfs[1].units.p2.append(_rk('b1', 'U', 'p2'))
    s2.players.p1.zones.hand.append(_rk('ch', 'Challenge', 'p1'))
    cast(s2, 'p1', 'ch', ['b1', 'a1'])
    pas(s2, 'p1')
    assert not len(s2.bfs[1].units.p2) and s2.bfs[0].units.p1[0].dmg == 2, 'Challenge: 3 kills the 2, takes 2'
    s3 = _real_setup(names)
    s3.bfs[0].units.p2.extend([_rk('b1', 'U', 'p2'), _rk('b2', 'U', 'p2')])
    s3.players.p1.zones.hand.append(_rk('fs', 'Falling Star', 'p1'))
    s3.players.p2.zones.hand.extend([_rk('df', 'Defy', 'p2'), _rk('hu', 'Hush', 'p2')])
    cast(s3, 'p1', 'fs', ['b1', 'b2'])
    assert 'contrer' in (A(s3, type='play', seat='p2', iid='df', targets=[]) or ''), 'Defy cannot counter a 2-Power spell: refused'
    assert len(s3.chain) == 1
    cast(s3, 'p2', 'hu', [])
    pas(s3, 'p2')
    assert len(s3.chain) == 0, 'Hush counters it'
    assert len(s3.bfs[0].units.p2) == 2
    s4 = _real_setup(names)
    s4.bfs[0].units.p2.append(_rk('b1', 'U', 'p2'))
    s4.bfs[1].units.p2.append(_rk('b2', 'U', 'p2'))
    s4.bfs[0].units.p1.append(_rk('a1', 'C', 'p1'))
    s4.showdown = J(sd0)
    s4.players.p1.zones.hand.append(_rk('cb', 'Cannon Barrage', 'p1'))
    cast(s4, 'p1', 'cb', [])
    pas(s4, 'p1')
    assert not len(s4.bfs[0].units.p2) and len(s4.bfs[1].units.p2) == 1 and not s4.bfs[0].units.p1[0].dmg
    s5 = _real_setup(names)
    s5.bfs[0].units.p2.extend([_rk('b1', 'U', 'p2'), _rk('b2', 'U', 'p2')])
    s5.players.p1.zones.hand.append(_rk('fs', 'Falling Star', 'p1'))
    s5.players.p2.zones.hand.append(_rk('th', 'Thrill of the Hunt', 'p2'))
    cast(s5, 'p1', 'fs', ['b1', 'b2'])
    cast(s5, 'p2', 'th', ['b1'], bf=0)
    pas(s5, 'p2')
    pas(s5, 'p1')
    assert any(c.iid == 'b1' for c in s5.bfs[0].units.p2) and not any(c.iid == 'b2' for c in s5.bfs[0].units.p2), 'only the other target is hit'
    s6 = _real_setup(names)
    s6.bfs[0].units.p2.append(_rk('b1', 'C', 'p2'))
    s6.bfs[0].units.p1.append(_rk('a1', 'C', 'p1'))
    s6.players.p1.zones.hand.append(_rk('si', 'Singularity', 'p1'))
    cast(s6, 'p1', 'si', ['b1'])
    pas(s6, 'p1')
    assert not s6.pending and not len(s6.bfs[0].units.p2) and len(s6.bfs[0].units.p1) == 1, 'the second hit is skipped'


def test_abilities_auras_triggers_stack():
    names = ['Garen, Commander', 'Iron Ballista', 'Vicious Snapjaws', 'Carnivorous Snapvine', 'Falling Star', 'Bilgewater Tracker']
    t = _real_setup(names)
    t.auto = O(p2=True)
    t.started = t.turn
    u1, u2 = _rk('u1', 'U', 'p1'), _rk('u2', 'U', 'p1')
    t.bfs[0].units.p1.extend([_rk('ga', 'Garen, Commander', 'p1'), u1])
    t.players.p1.zones.base.append(u2)
    assert g.hp(t, u1) == 3, 'Garen: +1 here'
    assert g.hp(t, u2) == 2, 'not in base'
    t.bfs[1].units.p2.append(_rk('e1', 'U', 'p2'))
    t.players.p1.zones.base.append(_rk('ib', 'Iron Ballista', 'p1'))
    assert A(t, type='activate', seat='p1', iid='ib', k=0, targets=['e1']) is None
    assert not len(t.bfs[1].units.p2) and g.find(t, 'ib').c.ex, 'Ballista kills the 2-Might unit and is exhausted'
    assert A(t, type='activate', seat='p1', iid='ib', k=0), 'not twice'
    t.players.p1.zones.base.append(_rk('vs', 'Vicious Snapjaws', 'p1'))
    xp = t.players.p1.xp or 0
    assert A(t, type='kill', seat='p1', iid='u2') is None
    assert t.players.p1.xp == xp + 1, 'Snapjaws: +1 XP'
    t.bfs[1].units.p2.append(_rk('e2', 'U', 'p2'))
    t.players.p1.zones.hand.append(_rk('sv', 'Carnivorous Snapvine', 'p1'))
    assert A(t, type='play', seat='p1', iid='sv', targets=['e2']) is None
    assert not len(t.bfs[1].units.p2), 'Snapvine kills the enemy'
    t.players.p2.zones.hand.append(_rk('fs', 'Falling Star', 'p2'))
    t.active = 'p2'
    t.auto = O(p1=True)
    assert A(t, type='play', seat='p2', iid='fs', targets=['u1']) is None
    assert A(t, type='chainResolve', seat='p1'), 'p1 cannot resolve p2 spell'
    assert A(t, type='chainPass', seat='p1') is None
    assert A(t, type='chainResolve', seat='p2') is None
    assert not len(t.chain)
    rg = get('Rengar, Trophy Hunter')
    t.cd[rg.id] = rg
    t.active = 'p1'
    t.auto = O(p1=True, p2=True)
    t.chain = []
    t.showdown = None
    t.pending = None
    t.fxQueue = []
    t.players.p1.pool = O(e=20, p=['any', 'any', 'any'])
    t.bfs[1].units.p1 = []
    t.bfs[1].units.p2 = [_rk('e9', 'U', 'p2')]
    t.bfs[1].ctrl = 'p2'
    t.players.p1.zones.hand.extend([_rk('rg', 'Rengar, Trophy Hunter', 'p1'), _rk('u9', 'U', 'p1')])
    assert A(t, type='play', seat='p1', iid='u9', to={'bf': 1}), 'a normal unit cannot'
    assert A(t, type='play', seat='p1', iid='rg', to={'bf': 1}) is None, 'Rengar can'
    assert any(c.iid == 'rg' for c in t.bfs[1].units.p1) and t.showdown and t.showdown.att == 'p1', 'he attacks there'


def test_bellows_breath_same_location():
    t = _real_setup(['Bellows Breath'])
    bb = get('Bellows Breath')
    t.started = t.turn
    t.bfs[0].units.p2.extend([mkc('x1', 'C', 'p2'), mkc('x2', 'C', 'p2')])
    t.bfs[1].units.p2.append(mkc('y1', 'C', 'p2'))
    t.players.p1.zones.hand.append(mkc('bb', bb.id, 'p1'))
    assert A(t, type='play', seat='p1', iid='bb') is None
    A(t, type='chainPass', seat='p2')
    assert t.pending.kind == 'target'
    assert A(t, type='resolve', seat='p1', iids=['x1']) is None
    assert t.pending.opts == ['x2'], 'second hit: another unit, same battlefield'
    assert A(t, type='resolve', seat='p1', iids=['x1']), 'not the same unit twice'
    assert A(t, type='resolve', seat='p1', iids=['x2']) is None
    assert not t.pending, 'no third unit there: done'
    assert [[c.dmg for c in t.bfs[0].units.p2], t.bfs[1].units.p2[0].dmg] == [[1, 1], 0]


def test_undo_mine():
    t, cs = game0()
    me = t.active
    op = other(me)
    hand = len(t.players[me].zones.hand)
    assert A(t, type='draw', seat=me, n=1) is None
    assert A(t, type='endTurn', seat=me) is None
    assert A(t, type='draw', seat=op, n=1) is None
    assert t.active == op
    assert A(t, type='undo', seat=me, mine=True) is None
    assert t.active == me, 'back to my turn'
    assert len(t.players[me].zones.hand) == hand + 1, 'my draw is kept'
    assert A(t, type='undo', seat=me, mine=True) is None
    assert len(t.players[me].zones.hand) == hand, 'then my draw is undone'


def test_bo3_used_battlefield_not_offered():
    t = g.newState()
    t.seats = O(p1=O(name='A'), p2=O(name='B'))
    assert g.apply(t, O(type='start', cards=CARDS, decks=O(p1=deck('B1'), p2=deck('B2')), usedBf=O(p1=['B1'], p2=[]))) is None
    assert t.bfOpts.p1 == ['B2']
    assert sorted(t.bfOpts.p2) == ['B1', 'B2']


def test_nidalee_draws_fizz_casts_from_trash():
    allc = real()[0]

    def find(n):
        return next((c for c in allc if c.name == n and not c.alt), None)
    nid, fz = find('Nidalee, Cat Form'), find('Fizz, Trickster')
    import re
    sp = next(c for c in allc if c.type == 'Spell' and not c.alt and (c.energy or 0) <= 3 and (c.power or 0) == 1 and re.match(r'Draw \d', c.text or ''))
    t = new_game(deck('B1'), deck('B2'), cards() + [nid, fz, sp])
    pregame(t)
    for x in (nid, fz, sp):
        t.cd[x.id] = x
    P = t.active
    Op = other(P)
    Z = t.players[P].zones
    Z.base.append(mkc('nd', nid.id, P))
    t.bfs[0].units[Op].append(mkc('e1', 'U', Op))
    h0 = len(Z.hand)
    assert A(t, type='move', seat=P, iid='nd', to={'bf': 0, 'side': P}) is None
    while t.showdown:
        assert A(t, type='pass', seat=t.showdown.focus) is None
    assert any('Nidalee, Cat Form (combat gagné)' in l.msg for l in t.log), 'Nidalee triggers'
    assert len(Z.hand) >= h0 + 1, 'Nidalee draws'

    def runeOf(dom):
        return next(c for c in allc if c.type == 'Rune' and not c.alt and dom in (c.domain or []))
    for i, dom in enumerate((fz.domain + sp.domain) * 3):
        r = runeOf(dom)
        t.cd[r.id] = r
        Z.runes.append(mkc('fr' + str(i), r.id, P))
    Z.hand.append(mkc('fz', fz.id, P))
    Z.trash.append(mkc('sp', sp.id, P))
    assert A(t, type='play', seat=P, iid='fz') is None
    while t.chain and len(t.chain) and not t.pending:
        top = t.chain[-1]
        A(t, type='chainResolve', seat=P) if top.cb.seen else A(t, type='chainPass', seat=Op)
    assert t.pending and t.pending.kind == 'pick', 'Fizz offers the trash spell'
    n0 = len(Z.runes)
    assert A(t, type='resolve', seat=P, iids=['sp']) is None  # test.js: the hard AI's pick
    assert len(Z.runes) == n0 - 1, 'its Power is paid (a rune recycled)'
    assert any(c.iid == 'sp' for c in t.chain), 'the spell is cast'
