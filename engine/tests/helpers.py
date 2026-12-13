"""test.js helpers for the pytest port: synthetic cards and decks, newGame, pregame, card instances."""
import json
import os

from riftbound import game as g
from riftbound.jsobj import O, loads

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def J(x):
    """A JS literal as engine data (dicts become O)."""
    return loads(json.dumps(x))


CARDS = J([
    {'id': 'L', 'name': 'Legend', 'type': 'Legend', 'domain': ['Fury']}, {'id': 'C', 'name': 'Champ', 'type': 'Unit', 'energy': 2, 'might': 3, 'domain': ['Fury']},
    {'id': 'U', 'name': 'Unit', 'type': 'Unit', 'energy': 2, 'might': 2, 'domain': ['Fury'], 'text': '[Assault 2]'},
    {'id': 'R', 'name': 'Fury Rune', 'type': 'Rune', 'domain': ['Fury']}, {'id': 'B1', 'name': 'BF1', 'type': 'Battlefield'}, {'id': 'B2', 'name': 'BF2', 'type': 'Battlefield'},
])


def cards(*extra):
    return CARDS + J(list(extra))


def deck(bf):
    return J({'name': 'T', 'cards': {'legend': [{'id': 'L', 'n': 1}], 'champion': [{'id': 'C', 'n': 1}], 'main': [{'id': 'U', 'n': 39}], 'runes': [{'id': 'R', 'n': 12}],
                                    'battlefields': [{'id': bf, 'n': 1}, {'id': 'B2' if bf == 'B1' else 'B1', 'n': 1}]}})


def other(p):
    return 'p2' if p == 'p1' else 'p1'


def A(s, **a):
    """g.apply(s, {...}) with the seat as `seat`. An action that opens a non-combat showdown (rule 344.2: units
    arriving at a battlefield with no enemy) is followed by both players passing, so they conquer as before."""
    err = g.apply(s, J(a))
    if not err and a.get('type') != 'pass':
        settle(s)
    return err


def settle(s):
    """Both players pass an open non-combat showdown with nothing on the chain."""
    for _ in range(6):
        sd = s.showdown
        if not sd or s.chain or s.pending or s.fxQueue or g._combatAt(s, sd.bf):
            return
        g.apply(s, J({'type': 'pass', 'seat': sd.focus}))


def new_game(d1, d2, cs):
    s = g.newState()
    s.seats = O(p1=O(name='A'), p2=O(name='B'))
    s.auto = O(p1=True, p2=True)
    assert g.apply(s, O(type='start', cards=cs, decks=O(p1=d1, p2=d2))) is None
    return s


def pregame(s, mull=None):
    mull = mull or {'p1': lambda s: [], 'p2': lambda s: []}
    for p in ('p1', 'p2'):
        if s.stage == 'bf' and not s.bfPick[p]:
            assert A(s, type='chooseBf', seat=p, cid=s.bfOpts[p][0]) is None
    c = s.dice.caller
    assert A(s, type='rollDice', seat=c), 'must call parity before rolling'
    assert A(s, type='callParity', seat=other(c), parity='pair'), 'only the caller calls'
    assert A(s, type='callParity', seat=c, parity='pair') is None
    assert s.dice.roll, 'choosing even/odd rolls the die'
    assert s.first == (c if s.dice.roll % 2 == 0 else other(c))
    for p in ('p1', 'p2'):
        assert A(s, type='mulligan', seat=p, iids=mull[p](s)) is None
    assert s.stage == 'main'


def game0(*extra):
    """newGame(deck B1, deck B2) + pregame with no mulligan, extra cards registered in s.cd."""
    cs = cards(*extra)
    t = new_game(deck('B1'), deck('B2'), cs)
    pregame(t)
    for c in cs[len(CARDS):]:
        t.cd[c.id] = c
    return t, cs


def mkc(iid, cid, who):
    return O(iid=iid, cid=cid, owner=who, ex=False, dmg=0, buff=0)


_REAL = {}


def real():
    if not _REAL:
        with open(os.path.join(ROOT, 'data', 'cards.json'), encoding='utf-8') as f:
            _REAL['cards'] = loads(f.read())
        with open(os.path.join(ROOT, 'data', 'decks.json'), encoding='utf-8') as f:
            _REAL['decks'] = loads(f.read())
    return _REAL['cards'], _REAL['decks']


def get(n):
    return next((c for c in real()[0] if c.name == n), None)
