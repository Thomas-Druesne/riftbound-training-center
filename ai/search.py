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

    def _value(self, c, me):
        """Score of a position for me in [-1, 1]: the result, else the value head of the seat to move."""
        if c.winner:
            return 1.0 if c.winner == me else -1.0
        h = float(np.tanh(BOT.evalState(c, me) / 20))
        if self.leaf == 'heur':
            return h
        q = actors(c)
        who = q[0] if q else me
        acts = legal(c, who) if q else []
        _, _, v = self._eval(c, who, acts or [O(type='endTurn', seat=who, p=who)])
        v = 2 / (1 + np.exp(-v)) - 1  # win logit -> expected result
        v = v if who == me else -v
        return (v + h) / 2 if self.leaf == 'mix' else v

    def _rollout(self, c, me):
        for _ in range(self.depth):
            if c.winner:
                break
            q = actors(c)
            if not q:
                break
            who = q[0]
            acts = legal(c, who)
            if not acts:
                break
            a = acts[0] if len(acts) == 1 else acts[int(self._eval(c, who, acts)[1].argmax())]
            self._apply(c, a, who)
        return self._value(c, me)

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
                for j, i in enumerate(order):
                    if g_i and (time.time() - t0) * 1000 > 2 * self.budget:  # hard cap: a slow guess stops part-way (averages stay per action)
                        break
                    c = clone(g)
                    if self._apply(c, loads(dumps(acts[i])), p):
                        continue
                    tot[j] += self._rollout(c, p)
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
