"""Imitation dataset: replays the Pro games recorded by ai/record_pro.js and encodes every ai.js decision that had
a choice (2+ legal actions): state seen by the deciding seat, legal actions, the index ai.js chose, the game's
outcome for that seat. One .npz per trace file (ragged arrays: tokens and actions concatenated, with offsets).

Usage: python ai/dataset.py [--traces ai/data/pro] [--out ai/data/enc] [--workers 6]
Trace files already encoded are skipped (run it again after each recording batch).
"""
import argparse
import os
import sys
import time
from multiprocessing import Pool

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actions import G, O, R, clone  # noqa: E402
from encode import encode  # noqa: E402
from replay import decisions, games_in, trace_files  # noqa: E402


def pack(recs):
    """List of encoded decisions (encode() dicts + label / z / game / turn / nleg) -> dict of flat arrays."""
    nt = np.array([r['nt'] for r in recs], np.int32)
    na = np.array([len(r['ai']) for r in recs], np.int32)
    return dict(
        cid=np.concatenate([r['cid'][:r['nt']] for r in recs]),
        zi=np.concatenate([r['zi'][:r['nt']] for r in recs]),
        ft=np.concatenate([r['ft'][:r['nt']] for r in recs]),
        toff=np.concatenate([[0], np.cumsum(nt)]).astype(np.int64),
        g=np.stack([r['g'] for r in recs]).astype(np.float16),
        ai=np.concatenate([r['ai'] for r in recs]),
        af=np.concatenate([r['af'] for r in recs]),
        aoff=np.concatenate([[0], np.cumsum(na)]).astype(np.int64),
        label=np.array([r['label'] for r in recs], np.int16),
        z=np.array([r['z'] for r in recs], np.int8),
        game=np.array([r['game'] for r in recs], np.int32),
        turn=np.array([r['turn'] for r in recs], np.int16),
        aug=np.array([r['aug'] for r in recs], np.int8),
    )


def target_prompt(s, p, a):
    """ai.js declares the targets of a spell / ability with the play; the network instead answers the engine's
    'target' prompt when the effect resolves. The first declared target becomes such a prompt decision: the state
    with a pending 'target' prompt over the effect's candidates, labelled with ai.js's target. None if not usable."""
    if a.type not in ('play', 'activate') or not a.targets:
        return None
    f = G.find(s, a.iid)
    if not f:
        return None
    d = G.cd(s, f.c)
    if a.type == 'play':
        fx = R.playFx(d)
    else:
        ab = next((x for x in R.abilities(d) if x.i == (a.k or 0)), None)
        fx = ab.fx if ab else []
    e = next((x for x in fx if x.kind == 'target'), None)
    if not e:
        return None
    opts = G.candidates(s, p, O(e, src=a.iid))
    if a.targets[0] not in opts or len(opts) < 2:
        return None
    c = clone(s)
    c.pending = O(kind='target', to=p, n=1, card=d.name, fx=O(e, src=a.iid), opts=opts, opt=bool(e.opt))
    acts = [O(type='resolve', iids=[i], seat=p, p=p) for i in opts]
    return c, acts, opts.index(a.targets[0])


def encode_file(args):
    path, out = args
    t0 = time.time()
    recs, n_all, n_miss = [], 0, 0
    for tr in games_in(path):
        if tr.end.crash or not tr.end.winner:
            continue
        for s, p, acts, i, a in decisions(tr):
            n_all += 1
            if i < 0:
                n_miss += 1
                continue
            z = 1 if tr.end.winner == p else -1
            tp = target_prompt(s, p, a)
            if tp:
                r = encode(tp[0], p, tp[1])
                r.update(label=tp[2], z=z, game=tr.i, turn=s.turn, aug=1)
                recs.append(r)
            if len(acts) < 2:
                continue
            r = encode(s, p, acts)
            r.update(label=i, z=z, game=tr.i, turn=s.turn, aug=0)
            recs.append(r)
    if recs:
        np.savez(out, **pack(recs))
    return path, len(recs), n_all, n_miss, time.time() - t0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--traces', default='ai/data/pro')
    ap.add_argument('--out', default='ai/data/enc')
    ap.add_argument('--workers', type=int, default=6)
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    jobs = []
    for f in trace_files(args.traces):
        o = os.path.join(args.out, os.path.basename(f).replace('.jsonl.gz', '.npz'))
        if not os.path.exists(o):
            jobs.append((f, o))
    print(f'{len(jobs)} trace files to encode')
    tot = [0, 0, 0]
    with Pool(args.workers) as pool:
        for path, n, n_all, n_miss, dt in pool.imap_unordered(encode_file, jobs):
            tot[0] += n
            tot[1] += n_all
            tot[2] += n_miss
            print(f'{os.path.basename(path)}: {n} decisions kept of {n_all} ({n_miss} unmatched) in {dt:.0f}s', flush=True)
    print(f'total kept {tot[0]}, decisions {tot[1]}, unmatched {tot[2]}')


if __name__ == '__main__':
    main()
