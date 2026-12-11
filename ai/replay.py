"""Replays the games recorded by ai/record_pro.js through the Python engine (same random numbers as the JS engine),
and yields every decision of ai.js: the state before it, the seat, the legal actions and the index of the action
ai.js chose (-1 when it matches none)."""
import glob
import gzip
import os

from actions import G, O, loads, legal, match
from common import data


class RngOut(Exception):
    pass


def games_in(path):
    with gzip.open(path, 'rt', encoding='utf-8') as f:
        for line in f:
            if line.strip():
                yield loads(line)


def trace_files(d):
    return sorted(glob.glob(os.path.join(d, '*.jsonl.gz')))


def _feed(rng):
    it = iter(rng)

    def rnd():
        try:
            return next(it)
        except StopIteration:
            raise RngOut('more random draws than JS')
    return rnd


def decisions(tr, with_legal=True):
    """Yields (state, seat, legal actions, chosen index, recorded action) for each accepted ai.js action, then
    applies it. The state is the live one: copy what you keep before the next step."""
    D = data()
    s = G.newState()
    s.seats = tr.seats
    s.auto = tr.auto
    for a, rng, err in (x[:3] for x in tr.acts):
        if a.type == 'start':
            a = O(type='start', cards=D['cards'], decks=O(p1=D['decks'][a.decks.p1], p2=D['decks'][a.decks.p2]))
        elif not err and with_legal:
            acts = legal(s, a.seat)
            yield s, a.seat, acts, match(acts, a), a
        G.RNG[0] = _feed(rng)
        try:
            e = G.apply(s, a)
        except RngOut:
            return
        finally:
            G.RNG[0] = _no_rng
        if (e or None) != (err or None):
            return  # diverged (should not happen: the engines are identical)


def _no_rng():
    raise RngOut('random draw outside an action')
