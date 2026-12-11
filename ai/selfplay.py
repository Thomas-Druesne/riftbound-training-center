"""Stage B: self-play with PPO against a league of past versions, with gating and evaluation against ai.js.

Loop: CPU workers play games of the current network (sampled actions) against a version drawn from the league
(the accepted versions); the learner (GPU) runs PPO on the current network's decisions (reward: +1 win / -1 loss /
0 draw at the end, GAE over the seat's decisions). Every --gate iterations the current network plays the last
accepted version (greedy, both seats swapped); it joins the league and becomes ai/models/best.pt only if it wins
more than --gate-win. Every --eval-every iterations the best version plays ai.js easy / normal / hard; results go
to ai/runs/selfplay.jsonl (one line per event) for the report and the Elo table.

Usage: python ai/selfplay.py --init ai/models/imitation.pt [--hours 6] [--workers 10]
"""
import argparse
import json
import os
import random
import shutil
import sys
import time
from multiprocessing import Pool

import numpy as np
import torch
import torch.nn.functional as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actions import other  # noqa: E402
from arena import NetAgent, evaluate, play  # noqa: E402
from common import data  # noqa: E402
from model import Data, load, save  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
CK = os.path.join(HERE, 'checkpoints')
_W = {}


def _init(threads):
    torch.set_num_threads(threads)
    _W['nets'] = {}


def _net(path):
    n = _W['nets'].get(path)
    if n is None:
        if len(_W['nets']) > 6:
            _W['nets'].clear()
        n = _W['nets'][path] = load(path)
        n.eval()
    return n


def _selfplay_game(job):
    """job: (game id, learner checkpoint, opponent checkpoint, temperature). Returns the learner seat's decisions."""
    i, cur, opp, temp = job
    r = random.Random(i)
    g = data()['good']
    d1, d2 = r.choice(g), r.choice(g)
    seat = 'p1' if i % 2 == 0 else 'p2'
    torch.manual_seed(i)
    rec = []
    agents = {seat: NetAgent(_net(cur), greedy=False, temp=temp, record=rec), other(seat): NetAgent(_net(opp), greedy=False, temp=temp)}
    res = play(agents, d1, d2, seed=i)
    z = 1.0 if res['winner'] == seat else -1.0 if res['winner'] else 0.0
    return dict(z=z, turn=res['turn'], steps=[(x[1], x[2], x[3], x[4]) for x in rec if x[0] == seat])


def _match_game(job):
    """Greedy game between two checkpoints; returns 1 / 0 / 0.5 for the first one."""
    i, a, b = job
    r = random.Random(7919 * i + 3)
    g = data()['good']
    d1, d2 = r.choice(g), r.choice(g)
    seat = 'p1' if i % 2 == 0 else 'p2'
    res = play({seat: NetAgent(_net(a)), other(seat): NetAgent(_net(b))}, d1, d2, seed=10 ** 6 + i)
    return 1.0 if res['winner'] == seat else 0.0 if res['winner'] else 0.5


def to_batch(games, gamma=1.0, lam=0.95):
    """Self-play games -> Data with label (chosen action), old log prob, advantage, return target."""
    recs, extra = [], dict(label=[], oldlp=[], adv=[], z=[])
    for gm in games:
        st = gm['steps']
        if not st:
            continue
        v = np.array([2 / (1 + np.exp(-x[3])) - 1 for x in st])  # value head: win logit -> expected reward in [-1, 1]
        adv = np.zeros(len(st))
        last = 0.0
        for t in reversed(range(len(st))):
            nv = v[t + 1] if t + 1 < len(st) else gm['z']
            delta = gamma * nv - v[t]
            last = delta + gamma * lam * last
            adv[t] = last
        for (rec, i, lp, _), a in zip(st, adv):
            recs.append(rec)
            extra['label'].append(i)
            extra['oldlp'].append(lp)
            extra['adv'].append(a)
            extra['z'].append(gm['z'])
    if not recs:
        return None
    parts = [dict(cid=r['cid'][:r['nt']], zi=r['zi'][:r['nt']], ft=r['ft'][:r['nt']], toff=np.array([0, r['nt']]), g=r['g'][None].astype(np.float16),
                  ai=r['ai'], af=r['af'], aoff=np.array([0, len(r['ai'])])) for r in recs]
    D = Data(parts)
    D.extra = dict(label=np.array(extra['label'], np.int64), oldlp=np.array(extra['oldlp'], np.float32),
                   adv=np.array(extra['adv'], np.float32), z=np.array(extra['z'], np.float32))
    return D


def ppo_update(net, opt, D, dev, epochs=2, bs=512, clip=0.2, ent=0.01, vcoef=0.5):
    adv = D.extra['adv']
    D.extra['adv'] = ((adv - adv.mean()) / (adv.std() + 1e-8)).astype(np.float32)
    stats = []
    for _ in range(epochs):
        perm = np.random.permutation(D.n)
        for k in range(0, D.n, bs):
            b = D.batch(perm[k:k + bs], dev)
            with torch.autocast('cuda', dtype=torch.bfloat16, enabled=dev == 'cuda'):
                lg, v = net(b)
            lg = lg.float()
            logp = torch.log_softmax(lg, 1)
            lp = logp.gather(1, b['label'][:, None]).squeeze(1)
            ratio = torch.exp(lp - b['oldlp'])
            pl = -torch.min(ratio * b['adv'], ratio.clamp(1 - clip, 1 + clip) * b['adv']).mean()
            p = logp.exp()
            entropy = -(p * logp.masked_fill(b['amask'], 0)).sum(1).mean()
            vl = F.binary_cross_entropy_with_logits(v.float(), (b['z'] + 1) / 2)
            loss = pl + vcoef * vl - ent * entropy
            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 0.5)
            opt.step()
            stats.append((pl.item(), vl.item(), entropy.item(), ((ratio - 1).abs() > clip).float().mean().item()))
    return np.mean(stats, 0).tolist()


def log(path, **rec):
    rec['time'] = time.time()
    with open(path, 'a') as f:
        f.write(json.dumps(rec) + '\n')
    print(json.dumps({k: (round(v, 4) if isinstance(v, float) else v) for k, v in rec.items()}), flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--init', default=os.path.join(HERE, 'models', 'imitation.pt'))
    ap.add_argument('--hours', type=float, default=6)
    ap.add_argument('--workers', type=int, default=10)
    ap.add_argument('--games', type=int, default=200, help='self-play games per PPO iteration')
    ap.add_argument('--lr', type=float, default=5e-5)
    ap.add_argument('--temp', type=float, default=1.0)
    ap.add_argument('--gate', type=int, default=5, help='iterations between gating matches')
    ap.add_argument('--gate-games', type=int, default=200)
    ap.add_argument('--gate-win', type=float, default=0.55)
    ap.add_argument('--eval-every', type=int, default=15)
    ap.add_argument('--eval-games', type=int, default=200)
    ap.add_argument('--pro-ms', type=int, default=100)
    ap.add_argument('--log', default=os.path.join(HERE, 'runs', 'selfplay.jsonl'))
    ap.add_argument('--resume', action='store_true')
    args = ap.parse_args()
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    os.makedirs(CK, exist_ok=True)
    os.makedirs(os.path.join(HERE, 'models'), exist_ok=True)
    os.makedirs(os.path.dirname(args.log), exist_ok=True)
    best_path = os.path.join(HERE, 'models', 'best.pt')
    cur_path = os.path.join(CK, 'current.pt')
    if args.resume and os.path.exists(cur_path):
        net = load(cur_path, dev)
        it0 = net.meta.get('it', 0)
        league = net.meta.get('league', [])
    else:
        net = load(args.init, dev)
        it0 = 0
        v0 = os.path.join(CK, 'v0.pt')
        shutil.copy(args.init, v0)
        shutil.copy(args.init, best_path)
        league = [v0]
        log(args.log, ev='start', init=args.init)
    net.train()
    opt = torch.optim.AdamW(net.parameters(), lr=args.lr, weight_decay=0.0)
    t_end = time.time() + args.hours * 3600
    gid = it0 * args.games * 7 + 12345
    it = it0
    with Pool(args.workers, initializer=_init, initargs=(1,)) as pool:
        while time.time() < t_end:
            it += 1
            # workers cache networks by path: each iteration's weights get their own file
            it_path = os.path.join(CK, f'cur-{it}.pt')
            save(net, it_path, it=it, league=league)
            old = os.path.join(CK, f'cur-{it - 3}.pt')
            if os.path.exists(old):
                os.remove(old)
            # opponents: the last accepted version half the time, else any version of the league
            jobs = []
            for _ in range(args.games):
                opp = league[-1] if random.random() < 0.5 else random.choice(league)
                jobs.append((gid, it_path, opp, args.temp))
                gid += 1
            t0 = time.time()
            games = list(pool.imap_unordered(_selfplay_game, jobs, chunksize=2))
            t1 = time.time()
            D = to_batch(games)
            st = ppo_update(net, opt, D, dev) if D else [0, 0, 0, 0]
            wins = np.mean([g['z'] > 0 for g in games])
            log(args.log, ev='iter', it=it, games=len(games), decisions=int(D.n if D else 0), win_vs_league=float(wins),
                pl=st[0], vl=st[1], entropy=st[2], clipfrac=st[3], play_sec=t1 - t0, learn_sec=time.time() - t1)
            if it % args.gate == 0:
                save(net, cur_path, it=it, league=league)
                cand = os.path.join(CK, f'it{it}.pt')
                shutil.copy(cur_path, cand)
                res = list(pool.imap_unordered(_match_game, [(10 ** 7 + it * 1000 + k, cand, league[-1]) for k in range(args.gate_games)]))
                score = float(np.mean(res))
                keep = score > args.gate_win
                if keep:
                    league.append(cand)
                    shutil.copy(cand, best_path)
                    save(net, cur_path, it=it, league=league)  # a resume must know the new league member
                log(args.log, ev='gate', it=it, cand=os.path.basename(cand), vs=os.path.basename(league[-2] if keep else league[-1]), score=score, kept=keep, league=len(league))
            if it % args.eval_every == 0:
                for lv in ('easy', 'normal', 'hard'):
                    r = evaluate(best_path, lv, args.eval_games, workers=args.workers, pro_ms=args.pro_ms, start=0)  # same games every time: a paired, less noisy trend
                    log(args.log, ev='eval', it=it, model=os.path.basename(league[-1]), **r)
    save(net, cur_path, it=it, league=league)
    log(args.log, ev='end', it=it, league=len(league))


if __name__ == '__main__':
    main()
