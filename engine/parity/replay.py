"""Parity harness, Python side: replays the games recorded by record.js through the Python engine and checks, after every
action, that the error returned and the state digest are the JS ones (same canonical form as record.js).

Usage: python engine/parity/replay.py [--traces engine/parity/traces] [--workers 14] [--diff] [--game N]
Reports the first divergence of each diverging game (game, action index, action type, what differs); with --diff the
differing state field is found by replaying the game in JS up to that action (engine/parity/dump.js).
"""
import argparse
import glob
import gzip
import hashlib
import json
import math
import os
import subprocess
import sys
import time
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'engine'))

from riftbound import game as G  # noqa: E402
from riftbound.jsobj import O, loads  # noqa: E402


# ---- canonical digest (record.js canon) ----
def _conv(v, log_list, in_log=False):
    if isinstance(v, dict):
        o = {}
        for k in sorted(v.keys(), key=str):
            x = v[k]
            if x is None or (isinstance(x, float) and not math.isfinite(x)):
                continue
            if in_log and k == 't':
                continue
            o[str(k)] = _conv(x, log_list)
        return o
    if isinstance(v, list):
        il = v is log_list
        return [_conv(x, log_list, il) for x in v]
    if isinstance(v, float):
        if not math.isfinite(v):
            return None
        if v.is_integer() and abs(v) < 1e21:
            return int(v)
    return v


def canon(x, log_list=None):
    return json.dumps(_conv(x, log_list), ensure_ascii=False, separators=(',', ':'))


def canonical(s):
    rest = {k: v for k, v in s.items() if k not in ('cd', 'history')}
    return canon(rest, s.get('log'))


def sha(x):
    return hashlib.sha1(x.encode('utf-8')).hexdigest()[:16]


def digest(s):
    return sha(canonical(s))


def cd_digest(s):
    return sha(canon(s['cd']))


# ---- data ----
_DATA = {}


def data():
    if not _DATA:
        with open(os.path.join(ROOT, 'data', 'cards.json'), encoding='utf-8') as f:
            _DATA['cards'] = loads(f.read())
        with open(os.path.join(ROOT, 'data', 'decks.json'), encoding='utf-8') as f:
            _DATA['decks'] = loads(f.read())
    return _DATA


class RngOut(Exception):
    pass


def replay_game(tr, upto=None):
    """Replays one recorded game. Returns (state, divergence or None)."""
    D = data()
    s = G.newState()
    s.seats = tr.seats
    s.auto = tr.auto
    acts = tr.acts if upto is None else tr.acts[:upto + 1]
    for k, (a, rng, err, dig) in enumerate(acts):
        if a.type == 'start':
            pick = lambda d: d if isinstance(d, dict) else D['decks'][d]  # record.js --random: the deck itself
            a = O(type='start', cards=D['cards'], decks=O(p1=pick(a.decks.p1), p2=pick(a.decks.p2)))
        feed = list(rng)
        pos = [0]

        def rnd():
            if pos[0] >= len(feed):
                raise RngOut('more random draws than JS')
            v = feed[pos[0]]
            pos[0] += 1
            return v
        G.RNG[0] = rnd
        try:
            e = G.apply(s, a) or None
        except RngOut as x:
            return s, dict(i=tr.i, k=k, type=a.type, what=str(x))
        except Exception as x:  # JS did not throw here (recorded games stop at a throw)
            if err and err.startswith('THROW'):
                e = err
            else:
                import traceback
                return s, dict(i=tr.i, k=k, type=a.type, what=f'python raised {type(x).__name__}: {x}', tb=traceback.format_exc(limit=-4))
        finally:
            G.RNG[0] = _no_rng
        if pos[0] != len(feed):
            return s, dict(i=tr.i, k=k, type=a.type, what=f'random draws: python {pos[0]}, js {len(feed)}')
        if (e or None) != (err or None) and not (err and err.startswith('THROW')):
            return s, dict(i=tr.i, k=k, type=a.type, what=f'error: python {e!r}, js {err!r}')
        if k == 0 and tr.cd and cd_digest(s) != tr.cd:
            return s, dict(i=tr.i, k=k, type=a.type, what='card data (s.cd) differs')
        if digest(s) != dig:
            return s, dict(i=tr.i, k=k, type=a.type, what='state digest differs')
    return s, None


def _no_rng():
    raise RngOut('random draw outside an action')


def games_in(path):
    with gzip.open(path, 'rt', encoding='utf-8') as f:
        for line in f:
            if line.strip():
                yield loads(line)


def run_file(path):
    out = []
    for tr in games_in(path):
        t0 = time.time()
        _, div = replay_game(tr)
        out.append(dict(i=tr.i, file=path, n=len(tr.acts), div=div, sec=time.time() - t0))
    return out


# ---- field diff: the JS state at action k (dump.js) against the Python one ----
def first_diff(a, b, path='$'):
    if type(a) is not type(b) and not (isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool) and not isinstance(b, bool)):
        return path, a, b
    if isinstance(a, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a or k not in b:
                return f'{path}.{k}', a.get(k, '<absent>'), b.get(k, '<absent>')
            r = first_diff(a[k], b[k], f'{path}.{k}')
            if r:
                return r
        return None
    if isinstance(a, list):
        for j in range(min(len(a), len(b))):
            r = first_diff(a[j], b[j], f'{path}[{j}]')
            if r:
                return r
        if len(a) != len(b):
            return f'{path}.length', len(a), len(b)
        return None
    return None if a == b else (path, a, b)


def field_diff(path, i, k):
    tr = next(t for t in games_in(path) if t.i == i)
    s, _ = replay_game(tr, upto=k)
    js = subprocess.run(['node', os.path.join(HERE, 'dump.js'), os.path.abspath(path), str(i), str(k)], capture_output=True, text=True, encoding='utf-8', cwd=ROOT)
    if js.returncode:
        return f'dump.js failed: {js.stderr[-500:]}'
    r = first_diff(json.loads(js.stdout), json.loads(canonical(s)))
    if not r:
        return 'no field differs'
    p, x, y = r
    short = lambda v: json.dumps(v, ensure_ascii=False)[:300]
    return f'{p}: js {short(x)} | python {short(y)}'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--traces', default=os.path.join(HERE, 'traces'))
    ap.add_argument('--workers', type=int, default=max(1, (os.cpu_count() or 2) - 1))
    ap.add_argument('--diff', action='store_true', help='find the differing field of each divergence (runs node)')
    ap.add_argument('--game', type=int, default=None, help='replay only this game')
    ap.add_argument('--max-report', type=int, default=30)
    args = ap.parse_args()
    files = sorted(glob.glob(os.path.join(args.traces, '*.jsonl.gz')))
    if not files:
        sys.exit(f'no traces in {args.traces}')
    t0 = time.time()
    res = []
    if args.game is not None:
        for p in files:
            for tr in games_in(p):
                if tr.i == args.game:
                    _, div = replay_game(tr)
                    res.append(dict(i=tr.i, file=p, n=len(tr.acts), div=div, sec=0))
    else:
        with Pool(args.workers) as pool:
            for r in pool.imap_unordered(run_file, files):
                res.extend(r)
    res.sort(key=lambda r: r['i'])
    bad = [r for r in res if r['div']]
    acts = sum(r['n'] for r in res)
    print(f'{len(res)} games, {acts} actions replayed in {time.time() - t0:.0f}s: {len(bad)} diverging')
    for r in bad[:args.max_report]:
        d = r['div']
        line = f"  game {d['i']} action {d['k']} ({d['type']}): {d['what']}"
        if args.diff and d['what'] == 'state digest differs':
            line += '\n      ' + field_diff(r['file'], d['i'], d['k'])
        print(line)
        if d.get('tb'):
            print('      ' + d['tb'].strip().replace('\n', '\n      '))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
