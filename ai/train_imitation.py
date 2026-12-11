"""Stage A: imitation of the Pro AI. Trains the network to pick the action ai.js chose (cross-entropy over the legal
actions) and to predict the game's outcome (value), on the decisions encoded by dataset.py. Games whose id ends in
0 (10%) are held out: top-1 agreement with ai.js is measured on them, by action kind.

Usage: python ai/train_imitation.py [--data ai/data/enc] [--epochs 8] [--batch 512] [--out ai/models/imitation.pt]
"""
import argparse
import glob
import json
import os
import sys
import time

import numpy as np
import torch
import torch.nn.functional as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from encode import ATYPES  # noqa: E402
from model import Data, Net, save  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))


def load_parts(d):
    parts = []
    for f in sorted(glob.glob(os.path.join(d, '*.npz'))):
        z = np.load(f)
        parts.append({k: z[k] for k in z.files})
    return parts


@torch.no_grad()
def evaluate(net, D, idx, dev, bs=1024):
    net.eval()
    hit, n, vh, by = 0, 0, 0, {}
    for k in range(0, len(idx), bs):
        b = D.batch(idx[k:k + bs], dev)
        with torch.autocast('cuda', dtype=torch.bfloat16, enabled=dev == 'cuda'):
            lg, v = net(b)
        pred = lg.float().argmax(1)
        ok = (pred == b['label']).cpu().numpy()
        kind = b['ai'][torch.arange(len(pred)), b['label'], 0].cpu().numpy()
        aug = b['aug'].cpu().numpy() if 'aug' in b else np.zeros(len(ok))
        for t, o, g in zip(kind, ok, aug):
            x = by.setdefault('target declared with a play (as a prompt)' if g else ATYPES[t - 1] if t else '?', [0, 0])
            x[0] += int(o)
            x[1] += 1
        real = aug == 0  # top-1 over ai.js's real decisions; the declared targets are reported apart
        hit += ok[real].sum()
        n += real.sum()
        vh += ((v.float() > 0) == (b['z'] > 0)).cpu().numpy()[real].sum()
    net.train()
    return hit / n, vh / n, {k: (a / m, m) for k, (a, m) in sorted(by.items(), key=lambda x: -x[1][1])}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', default=os.path.join(HERE, 'data', 'enc'))
    ap.add_argument('--epochs', type=int, default=8)
    ap.add_argument('--batch', type=int, default=512)
    ap.add_argument('--lr', type=float, default=1e-3)
    ap.add_argument('--d', type=int, default=128)
    ap.add_argument('--layers', type=int, default=3)
    ap.add_argument('--out', default=os.path.join(HERE, 'models', 'imitation.pt'))
    ap.add_argument('--log', default=os.path.join(HERE, 'runs', 'imitation.json'))
    args = ap.parse_args()
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    torch.manual_seed(0)
    parts = load_parts(args.data)
    D = Data(parts)
    games = D.extra['game']
    test = np.nonzero(games % 10 == 0)[0]
    train = np.nonzero(games % 10 != 0)[0]
    print(f'{D.n} decisions from {len(np.unique(games))} games: train {len(train)}, held out {len(test)} ({dev})', flush=True)
    net = Net(d=args.d, layers=args.layers).to(dev)
    opt = torch.optim.AdamW(net.parameters(), lr=args.lr, weight_decay=0.01)
    steps = args.epochs * (len(train) // args.batch)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=args.lr, total_steps=max(1, steps), pct_start=0.05)
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    os.makedirs(os.path.dirname(args.log), exist_ok=True)
    os.makedirs(os.path.join(HERE, 'checkpoints'), exist_ok=True)
    hist = []
    rng = np.random.default_rng(0)
    t0 = time.time()
    best = -1
    for ep in range(args.epochs):
        perm = rng.permutation(train)
        tl, tn = 0.0, 0
        for k in range(0, len(perm) - args.batch + 1, args.batch):
            b = D.batch(perm[k:k + args.batch], dev)
            with torch.autocast('cuda', dtype=torch.bfloat16, enabled=dev == 'cuda'):
                lg, v = net(b)
            loss = F.cross_entropy(lg.float(), b['label']) + 0.5 * F.binary_cross_entropy_with_logits(v.float(), (b['z'] > 0).float())
            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0)
            opt.step()
            sched.step()
            tl += loss.item()
            tn += 1
        acc, vacc, by = evaluate(net, D, test, dev)
        rec = dict(epoch=ep + 1, loss=tl / max(1, tn), top1=acc, value_acc=vacc, by_kind=by, sec=time.time() - t0)
        hist.append(rec)
        print(f'epoch {ep + 1}: loss {rec["loss"]:.3f}, held-out top-1 {acc:.3%}, value acc {vacc:.3%} ({rec["sec"]:.0f}s)', flush=True)
        save(net, os.path.join(HERE, 'checkpoints', f'imitation-ep{ep + 1}.pt'), top1=acc, epoch=ep + 1)
        if acc > best:
            best = acc
            save(net, args.out, top1=acc, epoch=ep + 1, decisions=int(D.n), games=int(len(np.unique(games))))
        with open(args.log, 'w') as f:
            json.dump(dict(decisions=int(D.n), games=int(len(np.unique(games))), train=int(len(train)), test=int(len(test)), hist=hist), f, indent=1)
    print(f'best held-out top-1 {best:.3%} -> {args.out}')


if __name__ == '__main__':
    main()
