"""bot.py (port of ai.js): full games on the real decks run to a winner, and its JS-semantics helpers.
Move-for-move parity with ai.js is checked by engine/parity/replay_bot.py, not here."""
import math
import os
import random

import pytest

from riftbound import bot, game as g
from riftbound.jsobj import O, loads

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def _data():
    with open(os.path.join(ROOT, 'data', 'cards.json'), encoding='utf-8') as f:
        cards = loads(f.read())
    with open(os.path.join(ROOT, 'data', 'decks.json'), encoding='utf-8') as f:
        decks = [d for d in loads(f.read()) if not d.personal and d.cards and d.cards.main]
    return cards, decks


def play(level, seed):
    """record_bot.js driver: both seats played by the bot at a menu level, until a winner or turn 40."""
    cards, decks = _data()
    rng = random.Random(seed)
    g.RNG[0] = rng.random
    bot.reset()
    try:
        s = g.newState()
        s.seats, s.auto = O(p1=O(name='A'), p2=O(name='B')), O(p1=True, p2=True)
        assert not g.apply(s, O(type='start', cards=cards, decks=O(p1=rng.choice(decks), p2=rng.choice(decks))))
        mem, steps = {'p1': O(), 'p2': O()}, 0
        while s.stage != 'main' and steps < 60:
            steps += 1
            for p in ('p1', 'p2'):
                a = bot.next(s, p, level, mem[p])
                if a:
                    g.apply(s, O(a, seat=p, p=p))
        while not s.winner and s.turn < 40 and steps < 5000:
            steps += 1
            p = s.active
            a = bot.next(s, p, level, mem[p])
            if not a:
                p = g.other(p)
                a = bot.next(s, p, level, mem[p])
            assert a, 'no seat has a move'
            if g.apply(s, O(a, seat=p, p=p)):
                mem[p].q = []
                bot.forget()
        return s
    finally:
        g.RNG[0] = random.random


@pytest.mark.parametrize('level', ['easy', 'normal'])
def test_bot_plays_a_game_to_the_end(level):
    s = play(level, 7)
    assert s.winner in ('p1', 'p2') or s.turn >= 40


def test_js_number_semantics():
    # e.n is 'srcMight' on "deal damage equal to my Might": compared as NaN in JS, never >= or <=
    assert math.isnan(bot.nn('srcMight')) and bot.nn(3) == 3
    assert not (bot.nn('srcMight') >= 1) and not (bot.nn('srcMight') <= 1)


def test_easy_engine_profile_is_not_ported():
    # menu levels map to engine profiles normal / hard / pro: the 'easy' engine profile is unreachable
    assert bot.PROFILE == {'easy': 'normal', 'normal': 'hard', 'hard': 'pro'}
    with pytest.raises(ValueError):
        bot.nextP(O(), 'p1', 'easy', O())
