"""Shared helpers: card and deck data, a fresh game between two decks, the driver loop of one game."""
import os
import random

from actions import G, O, loads, ROOT, actors, legal

_DATA = {}


def data():
    if not _DATA:
        with open(os.path.join(ROOT, 'data', 'cards.json'), encoding='utf-8') as f:
            _DATA['cards'] = loads(f.read())
        with open(os.path.join(ROOT, 'data', 'decks.json'), encoding='utf-8') as f:
            _DATA['decks'] = loads(f.read())
        _DATA['good'] = [i for i, d in enumerate(_DATA['decks']) if not d.personal and d.cards and d.cards.main]
    return _DATA


def new_game(d1, d2):
    D = data()
    s = G.newState()
    s.seats = O(p1=O(name='A'), p2=O(name='B'))
    s.auto = O(p1=True, p2=True)
    err = G.apply(s, O(type='start', cards=D['cards'], decks=O(p1=D['decks'][d1], p2=D['decks'][d2])))
    assert not err, err
    return s


def random_decks(rng=random):
    g = data()['good']
    return rng.choice(g), rng.choice(g)
