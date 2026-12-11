"""Tests of the encoding and the network (python -m pytest ai/test_model.py)."""
import os
import random
import sys

import numpy as np
import torch

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from actions import G, actors, legal  # noqa: E402
from common import new_game, random_decks  # noqa: E402
from elo import _check  # noqa: E402
from encode import encode  # noqa: E402
from model import Data, Net, single  # noqa: E402


def positions(n=40, seed=3):
    rng = random.Random(seed)
    G.RNG[0] = rng.random
    s = new_game(*random_decks(rng))
    out = []
    while len(out) < n and not s.winner:
        p = actors(s)[0]
        acts = legal(s, p)
        if len(acts) > 1:
            out.append(encode(s, p, acts))
        G.apply(s, rng.choice(acts))
    return out


def test_one_score_per_legal_action_and_batching_is_exact():
    torch.manual_seed(0)
    net = Net(d=32, layers=1).eval()
    recs = positions()
    assert recs
    parts = [dict(cid=r['cid'][:r['nt']], zi=r['zi'][:r['nt']], ft=r['ft'][:r['nt']], toff=np.array([0, r['nt']]), g=r['g'][None], ai=r['ai'], af=r['af'],
                  aoff=np.array([0, len(r['ai'])])) for r in recs]
    with torch.no_grad():
        lb, vb = net(Data(parts).batch(list(range(len(recs))), 'cpu'))
        for k, r in enumerate(recs):
            l1, v1 = net(single(r))
            assert l1.shape == (1, len(r['ai']))
            # padding (tokens and actions of the other positions) changes nothing
            assert torch.allclose(l1[0], lb[k, :len(r['ai'])], atol=1e-4)
            assert torch.allclose(v1, vb[k:k + 1], atol=1e-4)
            assert (lb[k, len(r['ai']):] < -1e8).all()


def test_action_refs_point_at_the_acting_card():
    for r in positions(20, seed=5):
        for row in r['ai']:
            refs = row[3:]
            assert (refs <= r['nt']).all()  # token index + 1, inside the state's tokens


def test_elo_fit():
    _check()
