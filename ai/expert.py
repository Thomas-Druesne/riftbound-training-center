"""Pro against Pro: expert iteration.

Each iteration, two search Pros (ai/search.py, same network) play a batch of games, every deck matchup in turn. The
network then learns the search's choices (policy) and the game results (value): what the search found by looking
ahead, the network plays at a glance, and the next search starts from a stronger network. The three menu levels all
use this network, so all three improve.

  python ai/expert.py --hours 8 --games 240 --workers 12

Log: ai/runs/expert.jsonl (one line per event: iter, gate, eval). Best network: ai/models/best.pt (previous one kept
as ai/checkpoints/before-expert.pt).
"""
import argparse
import itertools
import json
import os
import random
import shutil
import sys
import time
from multiprocessing import Pool

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
_W = {}


def log(path, **rec):
    rec['time'] = time.time()
    with open(path, 'a', encoding='utf-8') as f:
        f.write(json.dumps(rec) + '\n')
    print(json.dumps(rec), flush=True)


def _init(model, kw):
    import torch
    torch.set_num_threads(1)
    from model import load
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    net = load(model, dev)
    net.eval()
    _W.update(net=net, dev=dev, kw=kw)


def matchups():
    from common import data
    g = sorted(data()['good'])
    pairs = list(itertools.product(g, g))
    random.Random(7).shuffle(pairs)
    return pairs


def _gen(job):
    """One Pro vs Pro game; returns, per seat, the searched decisions (encoded, action chosen) and the result."""
    from arena import play
    from search import SearchAgent
    i, d1, d2 = job
    rec = []
    agents = {p: SearchAgent(_W['net'], _W['dev'], record=rec, **_W['kw']) for p in ('p1', 'p2')}
    res = play(agents, d1, d2, seed=10 ** 7 + i)
    w = res['winner']
    return dict(steps=[(r[1], r[2], 0.0 if not w else 1.0 if r[0] == w else -1.0) for r in rec], turn=res['turn'], winner=w, d=(d1, d2))


def _duel(job):
    """Greedy game new vs old network (both loaded in the worker): 1 / 0 / 0.5 for the new one."""
    from arena import NetAgent, play
    from common import data
    i = job
    r = random.Random(1000003 * i + 5)
    g = data()['good']
    seat = 'p1' if i % 2 == 0 else 'p2'
    a = {seat: NetAgent(_W['net'], device=_W['dev']), ('p2' if seat == 'p1' else 'p1'): NetAgent(_W['old'], device=_W['dev'])}
    res = play(a, r.choice(g), r.choice(g), seed=2 * 10 ** 7 + i)
    return 1.0 if res['winner'] == seat else 0.0 if res['winner'] else 0.5


def _init_duel(new, old):
    _init(new, {})
    from model import load
    _W['old'] = load(old, _W['dev'])
    _W['old'].eval()


def to_data(games):
    from model import Data
    recs, lab, z = [], [], []
    for gm in games:
        for rec, i, zz in gm['steps']:
            recs.append(rec)
            lab.append(i)
            z.append(zz)
    if not recs:
        return None
    parts = [dict(cid=r['cid'][:r['nt']], zi=r['zi'][:r['nt']], ft=r['ft'][:r['nt']], toff=np.array([0, r['nt']]), g=r['g'][None].astype(np.float16),
                  ai=r['ai'], af=r['af'], aoff=np.array([0, len(r['ai'])])) for r in recs]
    D = Data(parts)
    D.extra = dict(label=np.array(lab, np.int64), z=np.array(z, np.float32))
    return D


def train(net, opt, D, dev, epochs=2, bs=256):
    import torch
    import torch.nn.functional as F
    net.train()
    st = []
    for _ in range(epochs):
        perm = np.random.permutation(D.n)
        for k in range(0, D.n, bs):
            b = D.batch(perm[k:k + bs], dev)
            with torch.autocast('cuda', dtype=torch.bfloat16, enabled=dev == 'cuda'):
                lg, v = net(b)
            pl = F.cross_entropy(lg.float(), b['label'])
            vl = F.binary_cross_entropy_with_logits(v.float(), (b['z'] + 1) / 2)
            loss = pl + 0.5 * vl
            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 0.5)
            opt.step()
            st.append((pl.item(), vl.item(), (lg.argmax(1) == b['label']).float().mean().item()))
    net.eval()
    return np.mean(st, 0).tolist()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--hours', type=float, default=8)
    ap.add_argument('--games', type=int, default=240, help='Pro vs Pro games per iteration')
    ap.add_argument('--workers', type=int, default=12)
    ap.add_argument('--budget', type=float, default=700, help='search time per decision during training (ms)')
    ap.add_argument('--lr', type=float, default=3e-5)
    ap.add_argument('--buffer', type=int, default=3, help='iterations of games kept for training')
    ap.add_argument('--gate-games', type=int, default=300)
    ap.add_argument('--gate', type=float, default=0.52, help='new greedy network must beat the previous one (0.48 let 17 slightly worse networks drift in)')
    ap.add_argument('--eval-every', type=int, default=3)
    ap.add_argument('--eval-games', type=int, default=96)
    ap.add_argument('--log', default=os.path.join(HERE, 'runs', 'expert.jsonl'))
    ap.add_argument('--best', default=os.path.join(HERE, 'models', 'best.pt'), help='network trained in place (accepted versions)')
    ap.add_argument('--checkpoints', default=os.path.join(HERE, 'checkpoints'))
    a = ap.parse_args()

    import torch
    from model import load, save
    from search_eval import evaluate
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    best, ck = a.best, a.checkpoints
    os.makedirs(ck, exist_ok=True)
    os.makedirs(os.path.dirname(a.log), exist_ok=True)
    if not os.path.exists(os.path.join(ck, 'before-expert.pt')):
        shutil.copy(best, os.path.join(ck, 'before-expert.pt'))
    net = load(best, dev)
    opt = torch.optim.AdamW(net.parameters(), lr=a.lr, weight_decay=0.01)
    pairs = matchups()
    t_end = time.time() + a.hours * 3600
    log(a.log, ev='start', hours=a.hours, games=a.games, matchups=len(pairs), end=t_end)
    buf, it, nxt = [], 0, 0
    kw = dict(budget_ms=a.budget, min_guesses=2, max_guesses=4)
    while time.time() < t_end:
        it += 1
        t0 = time.time()
        jobs = [(nxt + k, *pairs[(nxt + k) % len(pairs)]) for k in range(a.games)]
        nxt += a.games
        with Pool(a.workers, initializer=_init, initargs=(best, kw)) as pool:
            games = list(pool.imap_unordered(_gen, jobs))
        buf = (buf + [games])[-a.buffer:]
        D = to_data([g for gs in buf for g in gs])
        cur = os.path.join(ck, f'ex{it}.pt')
        stats = train(net, opt, D, dev) if D else [0, 0, 0]
        save(net, cur, it=it)
        log(a.log, ev='iter', it=it, games=len(games), decisions=sum(len(g['steps']) for g in games), trained_on=D.n if D else 0,
            pl=stats[0], vl=stats[1], agree=stats[2], play_sec=time.time() - t0, covered=min(nxt, len(pairs)), matchups=len(pairs))
        with Pool(a.workers, initializer=_init_duel, initargs=(cur, best)) as pool:
            sc = float(np.mean(list(pool.imap_unordered(_duel, range(a.gate_games)))))
        kept = sc >= a.gate
        log(a.log, ev='gate', it=it, score=sc, kept=kept)
        if kept:
            shutil.copy(cur, best)
        else:
            net = load(best, dev)
            opt = torch.optim.AdamW(net.parameters(), lr=a.lr, weight_decay=0.01)
        if it % a.eval_every == 0 or time.time() >= t_end:
            for vs in ('js:hard',):
                r = evaluate(best, vs, a.eval_games, a.workers, start=50000, pro_ms=600)
                log(a.log, ev='eval', it=it, vs=vs, rate=r['rate'], games=r['games'], ms=r['ms_per_search'])
    log(a.log, ev='end', it=it)


if __name__ == '__main__':
    main()
