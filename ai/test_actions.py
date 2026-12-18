"""Tests of the legal-action generator (python -m pytest ai/test_actions.py)."""
import os
import random
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from actions import G, ROOT, actors, legal, candidates, refused  # noqa: E402
from common import new_game, random_decks  # noqa: E402
from replay import decisions, games_in, trace_files  # noqa: E402


def play_random(seed, max_steps=3000):
    rng = random.Random(seed)
    G.RNG[0] = rng.random
    s = new_game(*random_decks(rng))
    steps = 0
    while not s.winner and s.turn < 40 and steps < max_steps:
        ps = actors(s)
        assert ps, 'a game in progress always has a seat to act'
        acts = legal(s, ps[0])
        assert acts, f'no legal action for {ps[0]} (stage {s.stage}, pending {s.pending and s.pending.kind})'
        a = rng.choice(acts)
        assert G.apply(s, a) is None, a  # a listed action is accepted by the real reducer
        steps += 1
    return s, steps


def test_random_games_finish():
    for seed in range(4):
        s, steps = play_random(seed)
        assert s.winner or s.turn >= 40, f'game {seed} stalled after {steps} steps'


def test_refused_actions_are_not_listed():
    rng = random.Random(7)
    G.RNG[0] = rng.random
    s = new_game(*random_decks(rng))
    for _ in range(60):
        p = actors(s)[0]
        ok = legal(s, p)
        keys = set(map(repr, ok))
        for a in candidates(s, p):
            a.seat = a.p = p
            assert (refused(s, a) is None) == (repr(a) in keys)
        G.apply(s, rng.choice(ok))
        if s.winner:
            break


def test_pro_choices_are_listed():
    """Every action the Pro AI (ai.js) chose in recorded games is in the legal list (prompts of every kind included)."""
    with tempfile.TemporaryDirectory() as d:
        r = subprocess.run(['node', os.path.join(ROOT, 'ai', 'record_pro.js'), '--games', '4', '--from', '777000', '--workers', '2', '--out', d],
                           env={**os.environ, 'PRO_MS': '20'}, capture_output=True, text=True, cwd=ROOT)
        assert r.returncode == 0, r.stderr
        n = hit = 0
        kinds = set()
        for f in trace_files(d):
            for tr in games_in(f):
                for s, p, acts, i, a in decisions(tr):
                    n += 1
                    hit += i >= 0
                    kinds.add(a.type if a.type != 'resolve' else s.pending.kind)
        assert n > 200
        assert hit / n > 0.995, f'{hit}/{n} matched'
        assert {'play', 'move', 'endTurn', 'mulligan', 'chooseBf'} <= kinds


def test_human_filters():
    """pointless(): Punch First with no showdown, a lone small unit into a big one, Gust on the opponent's turn with
    nothing to answer, an equip on an exhausted unit. The same pump in a showdown it decides, a winning move: kept."""
    sys.path.insert(0, os.path.join(ROOT, 'engine', 'tests'))
    from test_real_cards import mk, card, A, by, O
    import actions as AC
    G.RNG[0] = random.Random(7).random  # an earlier replay test may leave its guard in place

    def base(names=()):
        s = mk()
        s.auto = O(p1=True, p2=True)
        s.active = 'p1'
        s.started = s.turn
        for n in ('Shipyard Skulker',) + tuple(names):
            s.cd[by(n).id] = by(n)
        for zp in ('p1', 'p2'):
            for b in s.bfs:
                b.units[zp] = []
            z = s.players[zp].zones
            z.base, z.hand = [], []
            s.players[zp].pool = O(e=10, p=['any'] * 6)
        s.bfs[0].ctrl = 'p2'
        return s

    def unit(s, p, iid, where, buff=0, ex=False):
        u = card(s, iid, 'Shipyard Skulker', p)  # vanilla 3 Might
        u.buff, u.ex = buff, ex
        (s.players[p].zones.base if where == 'base' else s.bfs[where].units[p]).append(u)
        return u

    s = base(['Punch First'])
    unit(s, 'p1', 'm', 'base')
    unit(s, 'p2', 'e', 0)
    s.players['p1'].zones.hand.append(card(s, 'pf', 'Punch First', 'p1'))
    assert AC.pointless(s, 'p1', O(type='play', iid='pf', targets=['m'])), 'pump with no combat'
    assert A(s, type='move', seat='p1', iid='m', to=O(bf=0, side='p1')) is None and s.showdown
    s.showdown.focus = 'p1'
    assert not AC.pointless(s, 'p1', O(type='play', iid='pf', targets=['m'])), '3 v 3: the pump wins the combat'

    s = base()
    m = unit(s, 'p1', 'm', 'base')
    e = unit(s, 'p2', 'e', 0, buff=10)
    assert AC.pointless(s, 'p1', O(type='move', iid='m', to=O(bf=0, side='p1'))), 'suicide'
    e.buff, m.buff = 0, 10
    assert not AC.pointless(s, 'p1', O(type='move', iid='m', to=O(bf=0, side='p1'))), 'winning attack'

    s = base(['Gust'])
    unit(s, 'p2', 'e', 0)
    s.active = 'p2'
    s.players['p1'].zones.hand.append(card(s, 'gu', 'Gust', 'p1'))
    assert AC.pointless(s, 'p1', O(type='play', iid='gu', targets=['e'])), 'Gust with nothing to answer'

    s = base()
    unit(s, 'p1', 'm', 'base', ex=True)
    assert AC.pointless(s, 'p1', O(type='equip', iid='g', unit='m')), 'equip on an exhausted unit'

    # Charm sends an enemy unit home: only worth it when a battlefield can then be taken this turn
    s = base(['Charm'])
    unit(s, 'p2', 'e', 0)
    unit(s, 'p1', 'm', 'base', ex=True)
    s.players['p1'].zones.hand.append(card(s, 'ch', 'Charm', 'p1'))
    assert AC.pointless(s, 'p1', O(type='play', iid='ch', targets=['e'])), 'Charm with no unit to take the battlefield'
    s.players['p1'].zones.base[0].ex = False
    assert not AC.pointless(s, 'p1', O(type='play', iid='ch', targets=['e'])), 'Charm, then a ready unit conquers'

    # the turn ends with energy left and a unit in hand: the unit is played, unless that money is a reaction's
    s = base(['Defy'])
    s.stage = 'main'
    s.players['p1'].zones.hand.append(card(s, 'u1', 'Shipyard Skulker', 'p1'))
    end = O(type='endTurn', seat='p1', p='p1')
    assert AC.idle_end(s, 'p1', end).type == 'play', 'a payable unit is played before the end of turn'
    s.players['p1'].pool = O(e=1, p=[])  # Skulker (3) takes both runes, Defy (1 + Calm) needs them on the opponent's turn
    z = s.players['p1'].zones  # one Calm rune among the two (the shuffle may deal two Mind runes)
    z.runes = [next(r for r in z.runes + z.runeDeck if G.cd(s, r).name == 'Mind Rune'), next(r for r in z.runes + z.runeDeck if G.cd(s, r).name == 'Calm Rune')]
    s.players['p1'].zones.hand.append(card(s, 'df', 'Defy', 'p1'))
    assert AC.idle_end(s, 'p1', end).type == 'endTurn', 'the money is kept for Defy'

    # a ready unit in base that outmatches the lone enemy unit of a battlefield attacks it before the turn ends
    s = base()
    unit(s, 'p1', 'm', 'base', buff=1)
    unit(s, 'p2', 'e', 0)
    x = AC.idle_end(s, 'p1', O(type='endTurn', seat='p1', p='p1'))
    assert x.type == 'move' and x.iid == 'm' and x.to.bf == 0, 'a 4 against a 3: it attacks'

    # two units that together beat the defender: the first attacks, the second joins the showdown it opens
    s = base()
    unit(s, 'p1', 'm', 'base')
    unit(s, 'p1', 'n', 'base')
    unit(s, 'p2', 'e', 0, buff=2)
    x = AC.idle_end(s, 'p1', O(type='endTurn', seat='p1', p='p1'))
    assert x.type == 'move' and x.to.bf == 0, '3 + 3 against a 5: the attack starts'
    assert A(s, type='move', seat='p1', iid=x.iid, to=O(bf=0, side='p1')) is None and s.showdown
    y = AC.idle_end(s, 'p1', O(type='pass', seat='p1', p='p1'))
    assert y.type == 'move' and y.iid != x.iid, 'the second unit joins'

    # a pump declared on the unit that does not fight: the target moves to the attacker
    s = base(['Cleave'])
    unit(s, 'p1', 'm', 'base')
    unit(s, 'p1', 'k', 'base', ex=True)  # exhausted: it cannot join the attack
    unit(s, 'p2', 'e', 0)
    s.players['p1'].zones.hand.append(card(s, 'cl', 'Cleave', 'p1'))
    assert A(s, type='move', seat='p1', iid='m', to=O(bf=0, side='p1')) is None and s.showdown
    s.showdown.focus = 'p1'

    class Wrong:  # a targeter that picks the unit left in base
        def act(self, st, p):
            return next(x for x in AC.candidates(st, p) if x.iids == ['k'])
    real = AC.pointless
    AC.pointless = lambda st, p, a, legacy=False: list(a.targets or []) == ['k']  # the Lillia vs Vi case: k does not fight
    try:
        x = AC.declare_targets(Wrong(), s, 'p1', O(type='play', iid='cl', seat='p1', p='p1'))
    finally:
        AC.pointless = real
    assert x.targets == ['m'], f'Cleave goes on the attacker, not {x.targets}'
    AC.pointless = lambda st, p, a, legacy=False: bool(a.targets)  # no target worth it: the spell is dropped
    try:
        assert AC.declare_targets(Wrong(), s, 'p1', O(type='play', iid='cl', seat='p1', p='p1')) is None

        class Agent:
            ban = set()

            def act(self, st, p):
                return O(type='pass') if 'cl' in self.ban else O(type='play', iid='cl')
        assert AC.act_declared(Agent(), Wrong(), s, 'p1').type == 'pass', 'the agent chooses again without Cleave'
    finally:
        AC.pointless = real

    # holding a trick no longer excuses a hopeless attack: Defy does not save a 3 into a 5, Punch First does
    s = base(['Defy', 'Punch First'])
    unit(s, 'p1', 'm', 'base')
    unit(s, 'p2', 'e', 0, buff=2)
    s.players['p1'].zones.hand.append(card(s, 'df', 'Defy', 'p1'))
    mv = O(type='move', iid='m', to=O(bf=0, side='p1'))
    assert AC._suicide(s, 'p1', mv), 'a 3 into a 5 with only Defy in hand: suicide'
    s.players['p1'].zones.hand.append(card(s, 'pf', 'Punch First', 'p1'))
    assert not AC._suicide(s, 'p1', mv), 'Punch First wins that combat: not a suicide'

    # a harmful spell aimed at its own unit is pointless (Stupefy on its attacking Sprite, just for the draw)
    s = base(['Stupefy'])
    unit(s, 'p1', 'm', 0)
    unit(s, 'p2', 'e', 0)
    s.players['p1'].zones.hand.append(card(s, 'st', 'Stupefy', 'p1'))
    assert AC.pointless(s, 'p1', O(type='play', iid='st', targets=['m'])), 'Stupefy on its own unit'
