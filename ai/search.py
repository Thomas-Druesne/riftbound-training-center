"""Pro Player: the network plus a look-ahead search at play time.

At each decision with a real choice, the network's most likely actions are each played out on several guessed copies
of the game (the opponent's hidden hand redrawn from their unseen cards, as bot.py's Pro does). Both sides then play
the network's best moves for a few decisions, and the position is scored by the network's value head (or the
result, when the game ends). The action with the best average wins.

The search sees what greedy play misses: a reaction held for the opponent's move instead of fired at once, a combat
trick only when the fight is otherwise lost, a bounce that stops a point rather than one that only opens a path.
"""
import os
import random
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actions import G, O, actors, clone, dumps, legal, loads, other, useful  # noqa: E402

import riftbound.bot as BOT  # noqa: E402  (actions put engine/ on the path)


class SearchAgent:
    def __init__(self, net, device='cpu', top=6, depth=10, budget_ms=1500, min_guesses=2, max_guesses=8, sure=0.9,
                 leaf='mix', noise=0.0, name='search', record=None, legacy=False):
        import torch
        self.torch, self.net, self.device, self.name = torch, net, device, name
        self.top, self.depth, self.budget, self.min_g, self.max_g, self.sure = top, depth, budget_ms, min_guesses, max_guesses, sure
        self.legacy = legacy  # True: the old generation's filters only (old-vs-new benchmark)
        self.noise = noise  # random error added to each candidate's score: a weaker level misjudges close calls, not clear ones
        self.leaf = leaf  # 'value': the network's value head; 'heur': bot.py's position score; 'mix': their mean
        self.record = record  # list: (seat, encoded decision, index chosen by the search, search scores) per searched decision
        self.stats = dict(decisions=0, searched=0, sims=0, ms=0.0)
        self.ban = set()  # cards act_declared asks it not to play this decision (no target worth it)

    def _eval(self, s, p, acts):
        from encode import encode
        from model import single
        rec = encode(s, p, acts)
        with self.torch.no_grad():
            lg, v = self.net(single(rec, self.device))
        return rec, lg[0].float().cpu().numpy(), float(v[0])

    def _evals(self, asks):
        """Several positions [(state, seat, actions)] in one network call: [(action logits, win logit)]."""
        from encode import encode
        from model import batch
        if not asks:
            return []
        with self.torch.no_grad():
            lg, v = self.net(batch([encode(*x) for x in asks], self.device))
        lg, v = lg.float().cpu().numpy(), v.float().cpu().numpy()
        return [(lg[k], float(v[k])) for k in range(len(asks))]

    def _values(self, cs, me):
        """Score of each position for me in [-1, 1]: the result, else the value head of the seat to move."""
        out, asks, at = [0.0] * len(cs), [], []
        for k, c in enumerate(cs):
            if c.winner:
                out[k] = 1.0 if c.winner == me else -1.0
                continue
            out[k] = float(np.tanh(BOT.evalState(c, me) / 20))
            if self.leaf != 'heur':
                q = actors(c)
                who = q[0] if q else me
                asks.append((c, who, (legal(c, who) if q else []) or [O(type='endTurn', seat=who, p=who)]))
                at.append(k)
        for k, (_, who, _), (_, v) in zip(at, asks, self._evals(asks)):
            v = 2 / (1 + np.exp(-v)) - 1  # win logit -> expected result
            v = v if who == me else -v
            out[k] = (v + out[k]) / 2 if self.leaf == 'mix' else v
        return out

    def _rollouts(self, cs, me):
        """Each position played on by the network, side by side (one network call per step for all of them), then scored."""
        live = list(cs)
        for _ in range(self.depth):
            asks, go = [], []
            for c in live:
                q = None if c.winner else actors(c)
                acts = legal(c, q[0]) if q else None
                if not acts:
                    continue
                go.append(c)
                if len(acts) == 1:
                    self._apply(c, acts[0], q[0])
                else:
                    asks.append((c, q[0], acts))
            for (c, who, acts), (lg, _) in zip(asks, self._evals(asks)):
                self._apply(c, acts[int(lg[:len(acts)].argmax())], who)
            live = go
            if not live:
                break
        return self._values(cs, me)

    @staticmethod
    def _apply(c, a, who):
        a.seat = a.p = who
        err = G.apply(c, a)
        if len(c.history) > 4:
            del c.history[:]
        return err

    def act(self, s, p):
        a = self._act(s, p)
        if self.legacy or a is None or a.type not in ('endTurn', 'pass'):
            return a
        from actions import idle_end
        return idle_end(s, p, a)  # energy left and a unit / gear it can pay: played, not kept

    def _act(self, s, p):
        if p not in actors(s):
            return None
        acts = legal(s, p)
        if not acts:
            return None
        self.stats['decisions'] += 1
        if self.ban:
            acts = [x for x in acts if not (x.type == 'play' and x.iid in self.ban)] or acts
        if len(acts) > 1:
            acts = useful(s, p, acts, self.legacy)  # a spell that would change nothing is never worth a look
        if len(acts) == 1:
            return acts[0]
        rec, lg, _ = self._eval(s, p, acts)
        pr = np.exp(lg - lg.max())
        pr /= pr.sum()
        order = [int(i) for i in np.argsort(-pr)[:self.top]]
        if pr[order[0]] >= self.sure:  # the network is sure: no search
            return acts[order[0]]
        t0 = time.time()
        self.stats['searched'] += 1
        tot, n = np.zeros(len(order)), np.zeros(len(order))
        rng_state = G.RNG[0]
        G.RNG[0] = random.random  # simulations must not consume the real game's random numbers
        try:
            for g_i in range(self.max_g):
                if g_i >= self.min_g and (time.time() - t0) * 1000 > self.budget:
                    break
                g = BOT.guess(s, p)
                g.auto = s.auto
                js, cs = [], []
                for j, i in enumerate(order):
                    c = clone(g)
                    if not self._apply(c, loads(dumps(acts[i])), p):
                        js.append(j)
                        cs.append(c)
                for j, v in zip(js, self._rollouts(cs, p)):
                    tot[j] += v
                    n[j] += 1
                    self.stats['sims'] += 1
        finally:
            G.RNG[0] = rng_state
        mean = np.where(n > 0, tot / np.maximum(n, 1), -9)
        mean = mean + 0.02 * pr[order]  # ties: the network's preference
        if self.noise:
            mean = mean + np.random.normal(0, self.noise, len(mean))
        best = order[int(mean.argmax())]
        self.stats['ms'] += (time.time() - t0) * 1000
        if self.record is not None:
            self.record.append((p, rec, best, {int(i): float(m) for i, m in zip(order, mean)}))
        return acts[best]

    def refused(self, p):
        pass
