"""64-player tournaments between several AIs, with every deck: 6 Swiss rounds (best of 3) then a Top 8 bracket, one
tournament after another for --hours. Every decision goes through the bug detectors of battery.py, and the games where
ai.js plays are mirrored in the JS engine, so any difference between the two engines shows up.

The players of each tournament: all the decks of data/decks.json once, then random metagame decks up to 64; each one is
given an AI (AIS), in turn after a shuffle.

  python ai/tournament64.py --hours 4 --workers 12            (runs again from where the log stopped)
  python ai/tournament64.py --report reports/tournois-64.md   (only the report, from the log)

Log: ai/runs/tournament64.jsonl (one line per match, one per finished tournament). Findings: ai/runs/tournament64-bugs.jsonl.
Create the file ai/runs/tournament64.stop to stop after the matches being played.
"""
import argparse
import collections
import json
import os
import random
import sys
import time
import traceback
from concurrent.futures import FIRST_COMPLETED, ProcessPoolExecutor, wait
from concurrent.futures.process import BrokenProcessPool

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.dirname(HERE)
RUN = os.path.join(HERE, 'runs', 'tournament64')
ROUNDS, CUT = 6, 8
# the three menu levels (server/app.py NET_LEVELS; the Pro thinks half as long: the search is twice as fast since
# December 2026, so it sees as far as the one people played against), and the hand-written Pro of ai.js
AIS = ['pro', 'pro', 'confirme', 'js', 'debutant']
KINDS_ALL = ('exception', 'invariant', 'refused', 'desync', 'no winner', 'too many targets', 'counter on empty stack', 'detector errors')
_W = {}


def _init():
    import torch
    torch.set_num_threads(1)
    from model import load
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    _W.update(dev=dev, bridge=None, **{k: load(os.path.join(HERE, 'models', k + '.pt'), dev).eval() for k in ('best', 'imitation')})


def _agent(kind, finds):
    from arena import JSAgent, NetAgent
    from battery import Logged
    from search import SearchAgent
    greedy = NetAgent(_W['best'], greedy=True, device=_W['dev'])
    if kind == 'pro':
        return Logged(SearchAgent(_W['best'], _W['dev'], budget_ms=750, min_guesses=2, max_guesses=8), greedy, finds)
    if kind == 'confirme':
        return Logged(SearchAgent(_W['best'], _W['dev'], budget_ms=300, min_guesses=2, max_guesses=3, top=4, depth=8, noise=0.08), greedy, finds)
    if kind == 'debutant':
        a = NetAgent(_W['imitation'], greedy=False, temp=1.0, topk=3, prune=True, device=_W['dev'])
        return Logged(a, a, finds)
    return Logged(JSAgent(_W['bridge'], 'hard'), None, finds)


def _match(job):
    """Best of 3 between players a and b, each (deck, ai): the loser of a game plays first in the next one."""
    from arena import Bridge, play
    a, b, seed = job
    out, wins, first = [], [0, 0], random.Random(seed).randrange(2)
    while max(wins) < 2 and len(out) < 3:
        js = 'js' in (a[1], b[1])
        if js and not _W['bridge']:
            _W['bridge'] = Bridge(400)
        order = (a, b) if first == 0 else (b, a)
        finds = [collections.defaultdict(list), collections.defaultdict(list)]
        agents = {p: _agent(x[1], f) for p, x, f in zip(('p1', 'p2'), order, finds)}
        t0, res = time.time(), dict(winner=None, turn=0)
        game_seed = seed * 10 + len(out)
        try:
            res = play(agents, order[0][0], order[1][0], seed=game_seed, bridge=_W['bridge'] if js else None, check_every=20 if js else 0)
        except Exception:
            finds[0]['exception'].append(''.join(traceback.format_exc().splitlines(True)[-7:])[-900:])
            if js:
                _W['bridge'].close()
                _W['bridge'] = None
        s = agents['p1'].s or agents['p2'].s
        tail = [m.msg for m in ((s and s.log) or [])[-12:]]
        if res.get('desync'):
            finds[0]['desync'].append(res['desync'] + ' ; ' + ' | '.join(tail[-5:]))
        elif not res['winner'] and not finds[0]['exception']:
            finds[0]['no winner'].append(f"T{res['turn']} {res.get('steps')} coups ; " + ' | '.join(tail[-5:]))
        bugs = [dict(kind=k, ai=x[1], case=c) for x, f in zip(order, finds) for k, cs in f.items() for c in cs]
        w = None if not res['winner'] else (first if res['winner'] == 'p1' else 1 - first)
        out.append(dict(w=w, turn=res['turn'], sec=round(time.time() - t0, 1), seed=game_seed, first=first, bugs=bugs))
        if w is None:
            wins[random.Random(game_seed).randrange(2)] += 1  # a game without a winner: a coin settles it, the match goes on
        else:
            wins[w] += 1
        first = (1 - w) if w is not None else 1 - first
    return dict(win=int(wins[1] > wins[0]), games=out)


class Tournament:
    def __init__(self, n):
        from battery import meta_decks
        from common import data
        self.n, r = n, random.Random(64000 + n)
        self.rng = r
        decks = list(range(len(data()['decks'])))[:64]
        decks += [r.choice(meta_decks()) for _ in range(64 - len(decks))]
        ais = [AIS[i % len(AIS)] for i in range(64)]
        r.shuffle(ais)
        self.players = list(zip(decks, ais))
        self.pts, self.met = [0] * 64, [set() for _ in range(64)]
        self.round, self.open, self.field, self.champion = 0, 0, None, None

    def pairs(self):
        """The next round's pairings: Swiss (same score, no rematch), then the bracket."""
        self.round += 1
        if self.round > ROUNDS:
            if self.field is None:
                f = sorted(range(64), key=lambda i: (-self.pts[i], -sum(self.pts[j] for j in self.met[i]), i))[:CUT]
                self.field = [f[k] for k in (0, 7, 3, 4, 1, 6, 2, 5)]
            f = self.field
            out = [(f[i], f[i + 1]) for i in range(0, len(f), 2)]
        else:
            left, out = sorted(range(64), key=lambda i: (-self.pts[i], self.rng.random())), []
            while left:
                i = left.pop(0)
                j = next((x for x in left if x not in self.met[i]), left[0])
                left.remove(j)
                out.append((i, j))
        self.open, self.won = len(out), {}
        return out

    def result(self, i, j, second):
        w = j if second else i
        self.won[(i, j)] = w
        self.open -= 1
        if self.round <= ROUNDS:
            self.pts[w] += 1
            self.met[i].add(j)
            self.met[j].add(i)
        elif not self.open:
            self.field = [self.won[(self.field[k], self.field[k + 1])] for k in range(0, len(self.field), 2)]
            if len(self.field) == 1:
                self.champion = self.field[0]


def lines(path):
    if not os.path.exists(path):
        return []
    with open(path, encoding='utf-8') as f:
        return [json.loads(x) for x in f if x.strip()]


def run(hours, workers, at_once=2):
    from common import data
    D = data()['decks']
    os.makedirs(os.path.dirname(RUN), exist_ok=True)
    past = lines(RUN + '.jsonl')
    spent = sum(x['sec'] for x in past if x['ev'] == 'stop')
    n = max([x['n'] for x in past if 'n' in x] or [0])
    t0 = time.time()
    end = t0 + hours * 3600 - spent
    stop = RUN + '.stop'

    def log(path=RUN + '.jsonl', **rec):
        with open(path, 'a', encoding='utf-8') as f:
            f.write(json.dumps(dict(rec, time=round(time.time())), ensure_ascii=False) + '\n')
    pool, jobs, live, played = ProcessPoolExecutor(workers, initializer=_init), {}, [], 0

    def push(t, i, j):
        seed = t.n * 10 ** 5 + t.round * 1000 + i
        jobs[pool.submit(_match, (t.players[i], t.players[j], seed))] = (t, i, j)
    over = lambda: time.time() > end or os.path.exists(stop)  # noqa: E731
    while True:
        while len(live) < at_once and not over():
            n += 1
            t = Tournament(n)
            live.append(t)
            for i, j in t.pairs():
                push(t, i, j)
        if not jobs:
            break
        done, _ = wait(jobs, timeout=30, return_when=FIRST_COMPLETED)
        for f in done:
            t, i, j = jobs.pop(f)
            try:
                r = f.result()
            except BrokenProcessPool:  # a worker died: a new pool, every match of it played again
                again = [(t, i, j), *jobs.values()]
                jobs.clear()
                pool = ProcessPoolExecutor(workers, initializer=_init)
                log(RUN + '-bugs.jsonl', kind='worker died', case=f'{len(again)} matchs relancés')
                for x in again:
                    push(*x)
                break
            a, b = t.players[i], t.players[j]
            names = [D[a[0]].name, D[b[0]].name]
            played += len(r['games'])
            log(ev='match', n=t.n, round=t.round, decks=names, ai=[a[1], b[1]], win=r['win'],
                games=[{k: v for k, v in g.items() if k != 'bugs'} for g in r['games']])
            for g in r['games']:
                for x in g['bugs']:
                    log(RUN + '-bugs.jsonl', **x, decks=names, ais=[a[1], b[1]], seed=g['seed'], first=g['first'])
            t.result(i, j, r['win'])
            if t.champion is not None:
                c = t.players[t.champion]
                live.remove(t)
                log(ev='tournament', n=t.n, champion=D[c[0]].name, ai=c[1])
                print(f'Tournoi {t.n} : {D[c[0]].name} ({c[1]}) gagne. {(spent + time.time() - t0) / 3600:.2f} h, {played} parties', flush=True)
            elif not t.open:
                if time.time() > end + 900 or os.path.exists(stop):  # the last tournaments get 15 more minutes to finish
                    live.remove(t)
                    continue
                print(f'Tournoi {t.n} : ronde {t.round} finie. {(spent + time.time() - t0) / 3600:.2f} h, {played} parties', flush=True)
                for x in t.pairs():
                    push(t, *x)
    pool.shutdown()
    log(ev='stop', sec=round(time.time() - t0))
    if os.path.exists(stop):
        os.remove(stop)
    print('FINI', flush=True)


def report(path):
    L, bugs = lines(RUN + '.jsonl'), lines(RUN + '-bugs.jsonl')
    M = [x for x in L if x['ev'] == 'match']
    T = [x for x in L if x['ev'] == 'tournament']
    games = [(m, g) for m in M for g in m['games']]
    deck, ai, vs = collections.defaultdict(lambda: [0, 0]), collections.defaultdict(lambda: [0, 0]), collections.defaultdict(lambda: [0, 0])
    for m, g in games:
        if g['w'] is None:
            continue
        for k in (0, 1):
            deck[m['decks'][k]][0] += g['w'] == k
            deck[m['decks'][k]][1] += 1
            if m['ai'][0] != m['ai'][1]:
                ai[m['ai'][k]][0] += g['w'] == k
                ai[m['ai'][k]][1] += 1
                vs[(m['ai'][k], m['ai'][1 - k])][0] += g['w'] == k
                vs[(m['ai'][k], m['ai'][1 - k])][1] += 1
    pc = lambda x: f'{100 * x[0] / max(1, x[1]):.0f} %'  # noqa: E731
    hours = sum(x['sec'] for x in L if x['ev'] == 'stop') / 3600
    out = ['# Tournois à 64 joueurs entre IA', '', f'- {len(T)} tournois finis, {len(M)} matchs (BO3), {len(games)} parties, {hours:.1f} h',
           f"- {sum(g['turn'] for _, g in games) / max(1, len(games)):.1f} tours et {sum(g['sec'] for _, g in games) / max(1, len(games)):.0f} s par partie", '',
           '## Vainqueurs', '', *[f"{x['n']}. {x['champion']} ({x['ai']})" for x in T], '',
           '## Force des IA (parties contre une autre IA)', '', '| IA | Parties | Gagnées | ' + ' | '.join('contre ' + k for k in sorted(ai)) + ' |', '|---|---|---|' + '---|' * len(ai),
           *[f'| {k} | {v[1]} | {pc(v)} | ' + ' | '.join(pc(vs[(k, q)]) if q != k else '-' for q in sorted(ai)) + ' |' for k, v in sorted(ai.items(), key=lambda x: -x[1][0] / max(1, x[1][1]))], '',
           '## Decks', '', '| Deck | Parties | Gagnées |', '|---|---|---|', *[f'| {k} | {v[1]} | {pc(v)} |' for k, v in sorted(deck.items(), key=lambda x: -x[1][0] / max(1, x[1][1]))], '',
           '## Détecteurs', '', '| Détecteur | IA | Cas |', '|---|---|---|', *[f"| {k[0]} | {k[1] or ''} | {n} |" for k, n in collections.Counter((b['kind'], b.get('ai')) for b in bugs).most_common()]]
    with open(path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(out) + '\n')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--hours', type=float, default=4)
    ap.add_argument('--workers', type=int, default=12)
    ap.add_argument('--report')
    a = ap.parse_args()
    if a.report:
        report(a.report)
    else:
        run(a.hours, a.workers)
