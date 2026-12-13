"""Win rate of the search Pro against another agent, games in parallel (one process per worker, network on the GPU).

  python ai/search_eval.py --vs net --games 100 --workers 12 --leaf value
  python ai/search_eval.py --vs js:hard --games 100      (ai.js through the Node bridge)
  python ai/search_eval.py --vs pro:ai/checkpoints/before-expert.pt --games 96   (same Pro, older network)
"""
import argparse
import json
import os
import random
import sys
import time
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_W = {}


def _init(model, vs, kw, pro_ms=100):
    import torch
    torch.set_num_threads(1)
    from model import load
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    net = load(model, dev)
    net.eval()
    _W.update(net=net, dev=dev, vs=vs, kw=kw)
    if vs.startswith('pro:'):  # the same Pro with another network (old vs new network)
        _W['old'] = load(vs[4:], dev).eval()
    if vs.startswith('js:'):
        from arena import Bridge
        _W['bridge'] = Bridge(pro_ms)


def _game(i):
    from arena import JSAgent, NetAgent, play
    from common import data
    from search import SearchAgent
    seat = 'p1' if i % 2 == 0 else 'p2'
    r = random.Random(1000003 * i + 17)
    g = data()['good']
    d1, d2 = r.choice(g), r.choice(g)
    me = SearchAgent(_W['net'], _W['dev'], **_W['kw'])
    vs = _W['vs']
    if vs == 'net':
        op = NetAgent(_W['net'], device=_W['dev'])
    elif vs.startswith('pro:'):
        op = SearchAgent(_W['old'], _W['dev'], **_W['kw'])
    elif vs == 'search-legacy':  # same Pro settings, old generation's filters
        op = SearchAgent(_W['net'], _W['dev'], **dict(_W['kw'], legacy=True))
    elif vs.startswith('search'):
        op = SearchAgent(_W['net'], _W['dev'])
    else:
        op = JSAgent(_W['bridge'], vs[3:])
    t0 = time.time()
    res = play({seat: me, ('p2' if seat == 'p1' else 'p1'): op}, d1, d2, seed=i, bridge=_W.get('bridge'), check_every=0)
    return dict(win=res['winner'] == seat, draw=not res['winner'], turn=res['turn'], sec=time.time() - t0,
                desync=res['desync'], ms=me.stats['ms'] / max(1, me.stats['searched']))


def evaluate(model, vs, games, workers, start=0, pro_ms=100, **kw):
    with Pool(workers, initializer=_init, initargs=(model, vs, kw, pro_ms)) as pool:
        out = list(pool.imap_unordered(_game, range(start, start + games)))
    ok = [r for r in out if not r['desync']]
    w = sum(r['win'] for r in ok) + 0.5 * sum(r['draw'] for r in ok)
    return dict(vs=vs, kw=kw, games=len(ok), rate=w / max(1, len(ok)), desync=len(out) - len(ok),
                ms_per_search=sum(r['ms'] for r in out) / max(1, len(out)), sec_per_game=sum(r['sec'] for r in out) / max(1, len(out)))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', 'best.pt'))
    ap.add_argument('--vs', default='net')
    ap.add_argument('--games', type=int, default=100)
    ap.add_argument('--workers', type=int, default=12)
    ap.add_argument('--start', type=int, default=0)
    ap.add_argument('--leaf', default='mix')
    ap.add_argument('--pro-ms', type=int, default=100, help='ai.js Pro thinking time (ms)')
    ap.add_argument('--depth', type=int, default=10)
    ap.add_argument('--budget', type=float, default=1500)
    ap.add_argument('--top', type=int, default=6)
    ap.add_argument('--noise', type=float, default=0.0)
    ap.add_argument('--max-guesses', type=int, default=8)
    a = ap.parse_args()
    print(json.dumps(evaluate(a.model, a.vs, a.games, a.workers, a.start, a.pro_ms, leaf=a.leaf, depth=a.depth, budget_ms=a.budget, top=a.top, noise=a.noise, max_guesses=a.max_guesses)), flush=True)
