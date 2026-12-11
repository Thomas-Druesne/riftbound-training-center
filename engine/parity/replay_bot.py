"""Parity harness for the AI, Python side: replays the games recorded by record_bot.js. At every AI decision the Python
bot (riftbound/bot.py) is asked for its action with the same random numbers as ai.js; it must answer the same action and
draw exactly as many numbers. Engine actions are replayed and checked as in replay.py (error, state digest).

Usage: python engine/parity/replay_bot.py [--traces engine/parity/traces_bot] [--workers 14] [--game N]
A trace file is replayed in one process, in order: the rules.js caches evolve as in the JS worker that recorded it.
"""
import argparse
import glob
import os
import sys
import time
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from replay import RngOut, canon, cd_digest, data, digest, games_in, _no_rng  # noqa: E402
from riftbound import bot as B  # noqa: E402
from riftbound import game as G  # noqa: E402
from riftbound.jsobj import O  # noqa: E402


def _feeder(rng):
    pos = [0]

    def rnd():
        if pos[0] >= len(rng):
            raise RngOut('more random draws than JS')
        v = rng[pos[0]]
        pos[0] += 1
        return v
    return rnd, pos


def replay_game(tr):
    """Returns (number of AI decisions checked, divergence or None)."""
    D = data()
    B.reset()
    B.PRO_ROUNDS = tr.rounds
    s = G.newState()
    s.seats = tr.seats
    s.auto = tr.auto
    mem = O(p1=O(), p2=O())
    n = 0
    try:
        for k, ev in enumerate(tr.ev):
            if ev[0] == 'f':
                mem[ev[1]].q = []
                B.forget()
                continue
            if ev[0] == 'n':
                _, p, lv, rng, want = ev
                rnd, pos = _feeder(rng)
                G.RNG[0] = rnd
                try:
                    a = B.next(s, p, lv, mem[p])
                    got = canon(a) if a else None
                except RngOut as x:
                    return n, dict(i=tr.i, k=k, what=f'AI {p} ({lv}): {x}')
                except Exception as x:  # noqa: BLE001
                    got = f'THROW {type(x).__name__}: {x}'
                    if not (want and want.startswith('THROW')):
                        import traceback
                        return n, dict(i=tr.i, k=k, what=f'AI {p} ({lv}): python raised, js {want}', tb=traceback.format_exc(limit=-6))
                finally:
                    G.RNG[0] = _no_rng
                n += 1
                if want and want.startswith('THROW'):
                    if not got.startswith('THROW'):
                        return n, dict(i=tr.i, k=k, what=f'AI {p} ({lv}): js threw ({want}), python {got}')
                    return n, None  # both threw: the recorded game ends here
                if got != want:
                    return n, dict(i=tr.i, k=k, what=f'AI {p} ({lv}): js {want} | python {got}')
                if pos[0] != len(rng):
                    return n, dict(i=tr.i, k=k, what=f'AI {p} ({lv}): random draws python {pos[0]}, js {len(rng)}')
                continue
            _, a, rng, err, dig = ev
            if a.type == 'start':
                a = O(type='start', cards=D['cards'], decks=O(p1=D['decks'][a.decks.p1], p2=D['decks'][a.decks.p2]))
            rnd, pos = _feeder(rng)
            G.RNG[0] = rnd
            try:
                e = G.apply(s, a) or None
            except Exception as x:  # noqa: BLE001
                if not (err and err.startswith('THROW')):
                    return n, dict(i=tr.i, k=k, what=f'engine {a.type}: python raised {type(x).__name__}: {x}')
                e = err
            finally:
                G.RNG[0] = _no_rng
            if pos[0] != len(rng) or (e or None) != (err or None) and not (err and err.startswith('THROW')):
                return n, dict(i=tr.i, k=k, what=f'engine {a.type}: error python {e!r} js {err!r}, draws {pos[0]}/{len(rng)}')
            if a.type == 'start' and tr.cd and cd_digest(s) != tr.cd:
                return n, dict(i=tr.i, k=k, what='card data (s.cd) differs')
            if digest(s) != dig:
                return n, dict(i=tr.i, k=k, what=f'engine {a.type}: state digest differs')
    finally:
        G.RNG[0] = _no_rng
    return n, None


def run_file(path, upto=None):
    out = []
    for tr in games_in(path):
        if upto is not None and tr.i > upto:
            break
        t0 = time.time()
        n, div = replay_game(tr)
        out.append(dict(i=tr.i, n=n, lv=dict(tr.lv), div=div, sec=time.time() - t0, crash=tr.end.crash))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--traces', default=os.path.join(HERE, 'traces_bot'))
    ap.add_argument('--workers', type=int, default=max(1, (os.cpu_count() or 2) - 1))
    ap.add_argument('--game', type=int, default=None)
    ap.add_argument('--max-report', type=int, default=30)
    args = ap.parse_args()
    files = sorted(glob.glob(os.path.join(args.traces, '*.jsonl.gz')))
    if not files:
        sys.exit(f'no traces in {args.traces}')
    t0 = time.time()
    res = []
    if args.game is not None:
        for p in files:  # the file holding that game, replayed up to it: same cache history
            if not any(tr.i == args.game for tr in games_in(p)):
                continue
            res = [r for r in run_file(p, args.game) if r['i'] == args.game]
            break
    else:
        with Pool(args.workers) as pool:
            for r in pool.imap_unordered(run_file, files):
                res.extend(r)
    res.sort(key=lambda r: r['i'])
    bad = [r for r in res if r['div']]
    dec = sum(r['n'] for r in res)
    by = {}
    for r in res:
        for l in r['lv'].values():
            by[l] = by.get(l, 0) + 1
    print(f'{len(res)} games ({", ".join(f"{k}: {v} seats" for k, v in sorted(by.items()))}), {dec} AI decisions checked in {time.time() - t0:.0f}s: {len(bad)} diverging')
    slow = sorted(res, key=lambda r: -r['sec'])[:3]
    print('slowest games: ' + ', '.join(f"{r['i']} {r['sec']:.0f}s" for r in slow))
    for r in bad[:args.max_report]:
        d = r['div']
        print(f"  game {d['i']} event {d['k']}: {d['what']}")
        if d.get('tb'):
            print('      ' + d['tb'].strip().replace('\n', '\n      '))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
