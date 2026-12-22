"""Bug hunt: plays many games (random legal moves, or the learning AI) and checks the state after every action.

  python ai/hunt_bugs.py --games 200 --workers 3 [--agent random|net|mix]

Invariants (the Irelia kind of bug breaks the first two):
- a card is in one place only (zones, battlefields, gear rows, hidden cards, the chain);
- a card that is not a token never vanishes from the game;
- a gear attached to a unit points to a unit that is on the board;
- damage and buffs are never negative;
- the engine never raises.
The first case of each kind (card + action) is written to reports/bug-hunt-<date>.md with its seed and log.
"""
import argparse
import collections
import datetime
import json
import os
import random
import sys
import traceback
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from actions import G, actors, legal, dumps  # noqa: E402
from common import new_game, random_decks  # noqa: E402

SKIP = {'history', 'log', 'pending', 'fxQueue', 'curFx', 'lastAct', 'cd'}  # copies, not places


def _cards(x, out):
    if isinstance(x, dict):
        if 'iid' in x and 'cid' in x:
            out.append(x)
        for k, v in x.items():
            if k not in SKIP:
                _cards(v, out)
    elif isinstance(x, list):
        for v in x:
            _cards(v, out)


def problems(s, real0):
    """Broken invariants of state s; real0: iids of the non-token cards at the start."""
    cd, h, lg = s.cd, s.history, s.log
    s.cd, s.history, s.log = None, [], []
    try:
        d = json.loads(dumps(s))
    finally:
        s.cd, s.history, s.log = cd, h, lg
    cs = []
    _cards(d, cs)
    out = []
    n = collections.Counter(c['iid'] for c in cs)
    out += [('doublon', i) for i, k in n.items() if k > 1]
    out += [('disparue', i) for i in real0 - set(n)]
    board = set(c.iid for b in s.bfs for p in ('p1', 'p2') for c in b.units[p]) | set(c.iid for p in ('p1', 'p2') for c in s.players[p].zones.base) | set(c.iid for b in s.bfs if b.gear for p in ('p1', 'p2') for c in b.gear[p])
    for p in ('p1', 'p2'):
        for gc in s.players[p].zones.base:
            if gc.att and gc.att not in board:
                out.append(('équipement sur une unité absente', gc.iid))
    out += [('valeur négative', c['iid']) for c in cs if (c.get('dmg') or 0) < 0 or (c.get('buff') or 0) < 0]
    return out


def real_cards(s):
    cs = []
    cd = s.cd
    s.cd = None
    try:
        _cards(json.loads(dumps(s)), cs)
    finally:
        s.cd = cd
    return set(c['iid'] for c in cs if (s.cd.get(c['cid']) or {}).get('supertype') != 'Token' and not c.get('reflect'))


_NET = {}


def _agent(kind, rng):
    if kind == 'random':
        return None
    if 'net' not in _NET:
        import torch
        torch.set_num_threads(1)
        from model import load
        _NET['net'] = load(os.path.join(HERE, 'models', 'best.pt'), 'cpu').eval()
    from arena import NetAgent
    return NetAgent(_NET['net'], greedy=False, temp=1.0, prune=True, seed=rng.random())


def game(args):
    seed, kind = args
    rng = random.Random(seed)
    G.RNG[0] = rng.random
    s = new_game(*random_decks(rng))
    real0 = None
    k = kind if kind != 'mix' else ('random' if seed % 2 else 'net')
    ag = _agent(k, rng)
    found, steps = [], 0
    while not s.winner and s.turn < 40 and steps < 3000:
        ps = actors(s)
        if not ps:
            break
        if real0 is None and s.stage == 'main':
            real0 = real_cards(s)
        a = name = None
        try:
            a = ag.act(s, ps[0]) if ag else None
            if a is None:
                acts = legal(s, ps[0])
                if not acts:
                    break
                a = rng.choice(acts)
            a.seat = a.p = ps[0]
            name = G.find(s, a.iid) and G.cd(s, G.find(s, a.iid).c).name if a.iid else None
            G.apply(s, a)
        except Exception:
            found.append(dict(kind='exception', card=name, act=a.type if a else None,
                              seed=seed, step=steps, err=traceback.format_exc().splitlines()[-1], log=[m.msg for m in s.log[-6:]]))
            break
        steps += 1
        if real0 is not None:
            for what, iid in problems(s, real0):
                f = G.find(s, iid)
                cn = G.cd(s, f.c).name if f else (s.cd.get(iid) or {}).get('name') or iid
                found.append(dict(kind=what, card=cn, act=a.type, by=name, seed=seed, step=steps, log=[m.msg for m in s.log[-6:]]))
            if found:
                break
    return found


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--games', type=int, default=200)
    ap.add_argument('--workers', type=int, default=3)
    ap.add_argument('--agent', default='mix')
    ap.add_argument('--seed', type=int, default=50000)
    a = ap.parse_args()
    with Pool(a.workers) as pool:
        res = [x for r in pool.imap_unordered(game, [(a.seed + i, a.agent) for i in range(a.games)]) for x in r]
    first, count = {}, collections.Counter()
    for r in res:
        key = (r['kind'], r.get('card'), r.get('act'), r.get('by'))
        first.setdefault(key, r)
        count[key] += 1
    first = {k: (r, count[k]) for k, r in first.items()}
    day = datetime.date.today()
    path = os.path.join(HERE, '..', 'reports', f'bug-hunt-{day}.md')
    lines = [f'# Chasse aux bugs ({day:%d/%m/%Y})', '', f'- Parties : {a.games} (agent : {a.agent}), cas trouvés : {len(res)}, sortes : {len(first)}', '']
    for (kind, card, act, by), (r, k) in sorted(first.items(), key=lambda x: -x[1][1]):
        lines += [f"## {kind} : {card} (action {act}{f', carte jouée {by}' if by else ''}) × {k}",
                  f"graine {r['seed']}, action n° {r['step']}" + (f" ; erreur : `{r['err']}`" if r.get('err') else ''), ''] + [f'    {m}' for m in r['log']] + ['']
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    print(f'{a.games} parties, {len(res)} cas, {len(first)} sortes -> {os.path.abspath(path)}', flush=True)
    for (kind, card, act, by), (r, k) in sorted(first.items(), key=lambda x: -x[1][1])[:30]:
        print(f'  {k:3d} × {kind} : {card} ({act}, {by}) graine {r["seed"]}')
