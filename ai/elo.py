"""Elo table: a round robin between network versions and ai.js levels (all in the Python engine, ai.js through the
bridge), then a Bradley-Terry fit of every pairwise score, anchored at ai.js easy = 1000.

Usage: python ai/elo.py --players ai/checkpoints/v0.pt ai/models/best.pt js:easy js:normal js:hard --games 60
Writes ai/runs/elo.json (pairwise scores and ratings).
"""
import argparse
import itertools
import json
import math
import os
import random
import sys
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actions import other  # noqa: E402
from arena import Bridge, JSAgent, NetAgent, play  # noqa: E402
from common import data  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
_W = {}


def _init(pro_ms):
    import torch
    torch.set_num_threads(1)
    _W['pro_ms'] = pro_ms
    _W['bridge'] = Bridge(pro_ms)
    _W['nets'] = {}


def _agent(name):
    if name.startswith('js:'):
        return JSAgent(_W['bridge'], name[3:])
    from model import load
    if name not in _W['nets']:
        _W['nets'][name] = load(name)
    return NetAgent(_W['nets'][name])


def _game(job):
    i, a, b = job
    r = random.Random(31337 * i + 1)
    g = data()['good']
    d1, d2 = r.choice(g), r.choice(g)
    seat = 'p1' if i % 2 == 0 else 'p2'
    try:
        res = play({seat: _agent(a), other(seat): _agent(b)}, d1, d2, seed=5 * 10 ** 6 + i, bridge=_W['bridge'], check_every=50)
    except (ValueError, OSError):  # the Node bridge died: restart it and replay the same game (see arena._game)
        _W['bridge'].close()
        _W['bridge'] = Bridge(_W['pro_ms'])
        res = play({seat: _agent(a), other(seat): _agent(b)}, d1, d2, seed=5 * 10 ** 6 + i, bridge=_W['bridge'], check_every=50)
    if res['desync']:
        return a, b, None
    return a, b, 1.0 if res['winner'] == seat else 0.0 if res['winner'] else 0.5


def fit(names, scores, anchor, iters=500):
    """Bradley-Terry strengths by Hunter's MM iterations (a draw counts half a win; one virtual draw per pair keeps a
    perfect score finite), as Elo points: 400 log10(strength), anchor at 1000."""
    w = {n: 0.0 for n in names}
    games = {}
    for (a, b), (s, n) in scores.items():
        s, n = s + 0.5, n + 1
        w[a] += s
        w[b] += n - s
        games[(a, b)] = games[(b, a)] = n
    g = {n: 1.0 for n in names}
    for _ in range(iters):
        g = {i: w[i] / max(1e-9, sum(n / (g[i] + g[j]) for (x, j), n in games.items() if x == i)) for i in names}
    r = {k: 400 * math.log10(v) for k, v in g.items()}
    off = 1000 - r[anchor]
    return {k: v + off for k, v in r.items()}


def _check():
    s = {('a', 'b'): (75.0, 100), ('b', 'c'): (75.0, 100)}
    r = fit(['a', 'b', 'c'], s, 'c')
    assert 150 < r['b'] - r['c'] < 230 and 150 < r['a'] - r['b'] < 230, r  # 75% ~ +191 Elo


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--players', nargs='+', required=True)
    ap.add_argument('--games', type=int, default=60, help='games per pair')
    ap.add_argument('--workers', type=int, default=12)
    ap.add_argument('--pro-ms', type=int, default=100)
    ap.add_argument('--out', default=os.path.join(HERE, 'runs', 'elo.json'))
    args = ap.parse_args()
    jobs, k = [], 0
    for a, b in itertools.combinations(args.players, 2):
        if a.startswith('js:') and b.startswith('js:') and a == b:
            continue
        for _ in range(args.games):
            jobs.append((k, a, b))
            k += 1
    scores = {}
    with Pool(args.workers, initializer=_init, initargs=(args.pro_ms,)) as pool:
        for a, b, s in pool.imap_unordered(_game, jobs, chunksize=2):
            if s is None:
                continue
            x = scores.setdefault((a, b), [0.0, 0])
            x[0] += s
            x[1] += 1
    names = args.players
    anchor = 'js:easy' if 'js:easy' in names else names[0]
    elo = fit(names, scores, anchor)
    short = lambda n: n if n.startswith('js:') else os.path.basename(n)  # noqa: E731
    out = dict(pro_ms=args.pro_ms, games_per_pair=args.games, anchor=anchor,
               ratings={short(k): round(v) for k, v in sorted(elo.items(), key=lambda x: -x[1])},
               pairs=[dict(a=short(a), b=short(b), score=s / n, games=n) for (a, b), (s, n) in scores.items()])
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, 'w') as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out, indent=1))


if __name__ == '__main__':
    main()
