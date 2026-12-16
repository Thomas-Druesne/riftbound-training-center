"""Games between agents in the Python engine: the network (greedy or sampled), ai.js at any menu level (through
ai/jsbridge.js, a twin JS state fed the same random numbers), or random legal moves.

Usage (evaluation against ai.js):
  python ai/arena.py --model ai/models/imitation.pt --level easy --games 200 --workers 8
"""
import argparse
import json
import os
import random
import subprocess
import sys
import time
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actions import G, O, ROOT, actors, legal, loads, other  # noqa: E402
from common import data  # noqa: E402

sys.path.insert(0, os.path.join(ROOT, 'engine', 'parity'))
from replay import digest  # noqa: E402

MAX_TURN = 40
MAX_PER_TURN = 150  # decisions in one turn before the driver ends it


class Bridge:
    """ai.js in a Node subprocess, kept in sync with the Python state."""

    def __init__(self, pro_ms=None):
        env = dict(os.environ)
        if pro_ms:
            env['PRO_MS'] = str(pro_ms)
        self.p = subprocess.Popen(['node', os.path.join(ROOT, 'ai', 'jsbridge.js')], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                  text=True, encoding='utf-8', env=env, cwd=ROOT, bufsize=1)

    def call(self, **m):
        self.p.stdin.write(json.dumps(m, ensure_ascii=False) + '\n')
        self.p.stdin.flush()
        line = self.p.stdout.readline()
        if not line:
            raise RuntimeError(f'jsbridge: Node stopped (exit {self.p.poll()}) on {m.get("cmd")}')
        r = json.loads(line)
        if r.get('fatal'):
            raise RuntimeError('jsbridge: ' + r['fatal'])
        return r

    def close(self):
        try:
            self.p.stdin.close()
            self.p.wait(timeout=5)
        except Exception:
            self.p.kill()


class JSAgent:
    def __init__(self, bridge, level):
        self.bridge, self.level, self.name = bridge, level, f'ai.js {level}'

    def act(self, s, p):
        a = self.bridge.call(cmd='next', p=p, level=self.level)['a']
        return loads(json.dumps(a)) if a is not None else None  # nested objects as engine data (O)

    def refused(self, p):
        self.bridge.call(cmd='refused', p=p)


class RandomAgent:
    name = 'random'

    def __init__(self, seed=0):
        self.rng = random.Random(seed)

    def act(self, s, p):
        if p not in actors(s):
            return None
        acts = legal(s, p)
        return self.rng.choice(acts) if acts else None

    def refused(self, p):
        pass


class NetAgent:
    """The network: the legal action with the highest score (greedy) or one sampled from its policy.
    eps: share of decisions played at random among the legal actions; topk: sampling only among the k likeliest
    actions (human-like mistakes: a plausible move that is not the best, never an absurd one)."""

    def __init__(self, net, greedy=True, temp=1.0, name='net', record=None, device='cpu', eps=0.0, seed=None, topk=0, prune=False):
        import torch
        self.torch, self.net, self.greedy, self.temp, self.name, self.device = torch, net, greedy, temp, name, device
        self.eps, self.rng, self.topk, self.prune = eps, random.Random(seed), topk, prune  # prune: drop pointless spells (actions.useful)
        self.record = record  # list: (seat, encoded decision, chosen index, log prob, value) appended per decision

    def act(self, s, p):
        if p not in actors(s):
            return None
        acts = legal(s, p)
        if not acts:
            return None
        if self.prune and len(acts) > 1:
            from actions import useful
            acts = useful(s, p, acts)
        if len(acts) == 1 and self.record is None:
            return acts[0]
        if self.eps and self.rng.random() < self.eps:
            return self.rng.choice(acts)
        from encode import encode
        from model import single
        rec = encode(s, p, acts)
        with self.torch.no_grad():
            lg, v = self.net(single(rec, self.device))
        lg = lg[0].float()
        if self.greedy:
            i = int(lg.argmax())
        else:
            sl = lg
            if self.topk and len(lg) > self.topk:
                sl = lg.masked_fill(lg < self.torch.topk(lg, self.topk).values[-1], -1e9)
            i = int(self.torch.multinomial(self.torch.softmax(sl / self.temp, 0), 1))
        if self.record is not None and len(acts) > 1:
            lp = float(self.torch.log_softmax(lg, 0)[i])
            self.record.append((p, rec, i, lp, float(v[0])))
        return acts[i]

    def refused(self, p):
        pass


def play(agents, d1, d2, seed, bridge=None, check_every=0, max_steps=5000):
    """One game; agents: {'p1': agent, 'p2': agent}. With a bridge, every action is mirrored in the JS twin state.
    Returns dict(winner, turn, steps, refused, desync)."""
    D = data()
    rng = random.Random(seed)
    draws = []

    def rnd():
        v = rng.random()
        draws.append(v)
        return v
    s = G.newState()
    s.seats = O(p1=O(name='A'), p2=O(name='B'))
    s.auto = O(p1=True, p2=True)
    if bridge:
        bridge.call(cmd='new', seats=s.seats, auto=s.auto)
    res = dict(winner=None, turn=0, steps=0, refused=0, desync=None)

    def apply(a, p, start=None):
        draws.clear()
        G.RNG[0] = rnd
        try:
            err = G.apply(s, a)
        finally:
            G.RNG[0] = rng.random
        if bridge:
            m = dict(cmd='apply', a=a if start is None else dict(type='start'), rng=list(draws), start=start)
            chk = check_every and (res['steps'] % check_every == 0 or a.type == 'endTurn')
            if chk:
                m['digest'] = True
            r = bridge.call(**m)
            if r.get('desync') or (r.get('err') or None) != (err or None) or (chk and r.get('digest') != digest(s)):
                res['desync'] = r.get('desync') or f"step {res['steps']} {a.type}: js err {r.get('err')!r}, py err {err!r}"
                raise StopIteration
        return err

    try:
        apply(O(type='start', cards=D['cards'], decks=O(p1=D['decks'][d1], p2=D['decks'][d2])), None, start=dict(d1=d1, d2=d2))
        while s.stage != 'main' and res['steps'] < 60:
            moved = False
            for p in ('p1', 'p2'):
                a = agents[p].act(s, p)
                if a:
                    a.seat = a.p = p
                    if apply(a, p):
                        agents[p].refused(p)
                        res['refused'] += 1
                    moved = True
                res['steps'] += 1
            if not moved:
                break
        bad = 0
        turn, in_turn = s.turn, 0
        while not s.winner and s.turn < MAX_TURN and res['steps'] < max_steps:
            if s.turn != turn:
                turn, in_turn = s.turn, 0
            in_turn += 1
            if in_turn > MAX_PER_TURN and not s.pending and not s.chain:
                # endless legal loops exist (a unit that moves without exhausting, back and forth): the turn ends
                res['capped'] = res.get('capped', 0) + 1
                in_turn = 0
                if not apply(O(type='endTurn', seat=s.active, p=s.active), s.active):
                    continue
            p = s.active
            a = agents[p].act(s, p)
            if not a:
                p = other(p)
                a = agents[p].act(s, p)
            if not a:
                break
            a.seat = a.p = p
            res['steps'] += 1
            if apply(a, p):
                agents[p].refused(p)
                res['refused'] += 1
                bad += 1
                if bad > 30:  # an agent stuck on a refused action: end its turn
                    if apply(O(type='endTurn', seat=p, p=p), p):
                        break
                    bad = 0
            else:
                bad = 0
    except StopIteration:
        pass
    res['winner'] = s.winner or None
    res['turn'] = s.turn
    res['score'] = {p: s.players[p].score for p in ('p1', 'p2')}
    return res


# ---- evaluation against ai.js ----
_W = {}


def _init(model, level, pro_ms, threads, temp=None, eps=0.0, topk=0, prune=False):
    import torch
    torch.set_num_threads(threads)
    from model import load
    _W['net'] = load(model) if model else None
    _W['level'] = level
    _W['pro_ms'] = pro_ms
    _W['temp'], _W['eps'], _W['topk'], _W['prune'] = temp, eps, topk, prune
    _W['bridge'] = Bridge(pro_ms)


def _game(i):
    net_seat = 'p1' if i % 2 == 0 else 'p2'
    r = random.Random(1000003 * i + 17)
    g = data()['good']
    d1, d2 = r.choice(g), r.choice(g)
    t = _W.get('temp')
    me = NetAgent(_W['net'], greedy=not t, temp=t or 1.0, eps=_W.get('eps', 0.0), seed=i, topk=_W.get('topk', 0), prune=_W.get('prune', False)) if _W['net'] else RandomAgent(i)
    js = JSAgent(_W['bridge'], _W['level'])
    agents = {net_seat: me, other(net_seat): js}
    t0 = time.time()
    try:
        res = play(agents, d1, d2, seed=i, bridge=_W['bridge'], check_every=50)
    except (ValueError, OSError):
        # the Node bridge died (rare, seen once in ~8000 games): restart it and replay the same game
        _W['bridge'].close()
        _W['bridge'] = Bridge(_W['pro_ms'])
        js.bridge = _W['bridge']
        res = play(agents, d1, d2, seed=i, bridge=_W['bridge'], check_every=50)
    res.update(i=i, seat=net_seat, sec=time.time() - t0)
    return res


def evaluate(model, level, games, workers=8, pro_ms=None, start=0, threads=1, temp=None, eps=0.0, topk=0, prune=False):
    """Win rate of the model (None: random legal moves) against ai.js at a menu level; seats alternate."""
    out = []
    with Pool(workers, initializer=_init, initargs=(model, level, pro_ms, threads, temp, eps, topk, prune)) as pool:
        for r in pool.imap_unordered(_game, range(start, start + games)):
            out.append(r)
    ok = [r for r in out if not r['desync']]
    win = sum(1 for r in ok if r['winner'] == r['seat'])
    draw = sum(1 for r in ok if not r['winner'])
    return dict(level=level, games=len(ok), wins=win, draws=draw, rate=(win + 0.5 * draw) / max(1, len(ok)),
                desync=len(out) - len(ok), refused=sum(r['refused'] for r in out), avg_turn=sum(r['turn'] for r in ok) / max(1, len(ok)),
                sec=sum(r['sec'] for r in out) / max(1, len(out)), desyncs=[r['desync'] for r in out if r['desync']][:5])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', default=None, help='checkpoint (none: random legal moves)')
    ap.add_argument('--level', default='easy')
    ap.add_argument('--games', type=int, default=100)
    ap.add_argument('--workers', type=int, default=8)
    ap.add_argument('--pro-ms', type=int, default=None)
    ap.add_argument('--start', type=int, default=0)
    ap.add_argument('--temp', type=float, default=None, help='sample from the policy at this temperature (default: greedy)')
    ap.add_argument('--eps', type=float, default=0.0, help='share of random legal moves')
    ap.add_argument('--topk', type=int, default=0, help='sample only among the k likeliest actions')
    ap.add_argument('--prune', action='store_true', help='drop pointless spells first')
    args = ap.parse_args()
    r = evaluate(args.model, args.level, args.games, args.workers, args.pro_ms, args.start, temp=args.temp, eps=args.eps, topk=args.topk, prune=args.prune)
    print(json.dumps(r))


if __name__ == '__main__':
    main()
