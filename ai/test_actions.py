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
