"""Test battery of the Pro Player (the server's "hard" level: SearchAgent on best.pt, 1.5 s budget), Pro against Pro on
the metagame decks (tiers S, A, B of data/meta.json). Win rates between two copies of the same AI say little (see
reports/ai-*.md), so every decision is checked by detectors of the mistakes a human player punishes:

- passive: the turn ends while ready units could move to a battlefield and outnumber the enemy units there;
- held: a unit or gear (no [Ambush] / [Hidden]) stays in hand at the end of the turn while it could be played; the
  spells kept that way are counted apart (keeping a [Reaction] for the opponent's turn is normal);
- pointless: an action the human filters (ai/actions.pointless) call pointless was still chosen;
- suicide: a move into a combat that only loses the unit.

  python ai/battery.py --games 72 --workers 12
Report: reports/ai-battery-<date>.md, logs of the games with findings in reports/ai-battery-<date>-logs.txt.
"""
import argparse
import collections
import datetime
import json
import os
import random
import sys
import time
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.dirname(HERE)
_W = {}


def _init(model, legend=''):
    import torch
    torch.set_num_threads(1)
    from model import load
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    net = load(model, dev)
    net.eval()
    _W.update(net=net, dev=dev, legend=legend)


def meta_decks():
    from common import data
    with open(os.path.join(ROOT, 'data', 'meta.json'), encoding='utf-8') as f:
        m = json.load(f)
    m = m.get('legends', m)
    D = data()['decks']
    return [i for i, d in enumerate(D) if d.id in m and m[d.id]['tier'] in ('S', 'A', 'B')]


class Logged:
    """The server's Pro: the search agent, targets declared up front; every decision checked by the detectors."""

    def __init__(self, agent, targeter, finds):
        self.agent, self.targeter, self.finds, self.s = agent, targeter, finds, None
        self.last, self.real0, self.seen = None, None, set()

    def refused(self, p):
        """The engine refused the last action: its message says why (a counter with nothing to counter, a bad target...)."""
        import actions as AC
        G = AC.G
        a = self.last
        try:
            err = G.apply(AC.clone(self.s), AC.loads(AC.dumps(a))) if a else None
            f = a and a.iid and G.find(self.s, a.iid)
            self.finds['refused'].append(f'T{self.s.turn} {p}: {a.type if a else "?"} {G.cd(self.s, f.c).name if f else ""} : {err}')
        except Exception as e:
            self.finds['detector errors'].append(repr(e))
        self.agent.refused(p) if hasattr(self.agent, 'refused') else None

    def _invariants(self, s):
        """Cards in two places, cards gone, gear on a missing unit, negative damage: a card resolved badly."""
        from hunt_bugs import problems, real_cards
        from actions import G
        if s.stage != 'main':
            return
        if self.real0 is None:
            self.real0 = real_cards(s)
            return
        for what, iid in problems(s, self.real0):
            if (what, iid) in self.seen:
                continue
            self.seen.add((what, iid))
            f = G.find(s, iid)
            cn = G.cd(s, f.c).name if f else (s.cd.get(iid) or {}).get('name') or iid
            self.finds['invariant'].append(f'T{s.turn} {what}: {cn} ; ' + ' | '.join(m.msg for m in (s.log or [])[-4:]))

    def act(self, s, p):
        import actions as AC
        G = AC.G
        self.s = s
        try:
            self._invariants(s)
        except Exception as e:
            self.finds['detector errors'].append(repr(e))
        a = AC.act_declared(self.agent, self.targeter, s, p) if self.targeter else self.agent.act(s, p)  # ai.js declares its own targets
        self.last = a
        if a is not None and a.type == 'play' and not s.pending:
            try:
                f = G.find(s, a.iid)
                d = G.cd(s, f.c) if f else None
                if d and d.type == 'Spell' and len(a.targets or []) > max(1, sum(1 for e in AC.R.playFx(d, AC.O(hand=True)) if e.kind == 'target')):
                    self.finds['too many targets'].append(f'T{s.turn} {p}: {d.name} {list(a.targets)}')
                if d and d.type == 'Spell' and not s.chain and any(e.kind in ('counter', 'counterUnless') for e in AC.R.playFx(d, AC.O(hand=True))):
                    self.finds['counter on empty stack'].append(f'T{s.turn} {p}: {d.name}')
            except Exception as e:
                self.finds['detector errors'].append(repr(e))
        if a is None or s.pending or s.chain:
            return a
        name = lambda iid: G.cd(s, G.find(s, iid).c).name if G.find(s, iid) else iid  # noqa: E731
        where = f'T{s.turn} {p}'
        try:
            if a.type in ('play', 'move', 'equip') and AC.pointless(s, p, a):
                self.finds['pointless'].append(f'{where}: {a.type} {name(a.iid)} {list(a.targets or [])}')
            if a.type == 'move' and AC._suicide(s, p, a):
                self.finds['suicide'].append(f'{where}: {name(a.iid)} -> bf {a.to.bf}')
            if a.type == 'endTurn' and s.active == p and not s.showdown:
                acts = AC.legal(s, p)
                for c in s.players[p].zones.hand:
                    if any(x.type == 'play' and x.iid == c.iid for x in acts):
                        k = AC.R.kw(G.cd(s, c).text)
                        quick = G.cd(s, c).type not in ('Unit', 'Gear') or any(k.get(x) for x in AC._QUICK)
                        self.finds['held (reactions, normal)' if quick else 'held'].append(G.cd(s, c).name)
                op = AC.other(p)
                for i, b in enumerate(s.bfs):
                    foes = [u for u in b.units[op] if G.cd(s, u).type == 'Unit']
                    if not foes:
                        continue
                    movers = {x.iid for x in acts if x.type == 'move' and x.to and x.to.bf == i}
                    mine = [c for c, _ in AC._units(s, p) if c.iid in movers]
                    here = [u for u in b.units[p] if G.cd(s, u).type == 'Unit']
                    if mine and sum(G.hp(s, u) for u in mine + here) > sum(G.hp(s, u) for u in foes):
                        self.finds['passive'].append(f'{where}: {len(mine)} unit(s) {sum(G.hp(s, u) for u in mine)} might could hit '
                                                     f'{[name(u.iid) for u in foes]} ({sum(G.hp(s, u) for u in foes)}) at bf {i}')
        except Exception as e:  # a detector must never stop the game
            self.finds['detector errors'].append(repr(e))
        return a


def safe_play(agents, d1, d2, seed, finds):
    """arena.play, but an engine exception is a finding, not a crash of the whole batch."""
    import traceback
    from arena import play
    try:
        return play(agents, d1, d2, seed=seed)
    except Exception:
        s = next((a.s for a in agents.values() if a.s), None)
        finds['exception'].append(f'seed {seed}: ' + traceback.format_exc().splitlines()[-1] + ' ; ' + ' | '.join(m.msg for m in ((s and s.log) or [])[-4:]))
        return dict(winner=None, turn=s.turn if s else 0)


def _game(i):
    from arena import NetAgent, play
    from common import data
    from search import SearchAgent
    r = random.Random(7919 * i + 3)
    ds = _W.get('decks') or meta_decks()
    _W['decks'] = ds
    d1, d2 = r.choice(ds), r.choice(ds)
    if _W.get('legend'):  # one side always plays that legend's deck
        d1 = next(j for j, d in enumerate(data()['decks']) if _W['legend'].lower() in d.name.lower())
    finds = collections.defaultdict(list)
    targeter = NetAgent(_W['net'], greedy=True, device=_W['dev'])
    agents = {p: Logged(SearchAgent(_W['net'], _W['dev'], budget_ms=1500, min_guesses=2, max_guesses=8), targeter, finds) for p in ('p1', 'p2')}
    t0 = time.time()
    res = safe_play(agents, d1, d2, i, finds)
    s = agents['p1'].s or agents['p2'].s
    D = data()['decks']
    log = [e.msg for e in (s.log or [])] if s else []
    return dict(i=i, decks=(D[d1].name, D[d2].name), winner=res['winner'], turn=res['turn'], sec=time.time() - t0,
                finds={k: v for k, v in finds.items()}, log=log)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', default=os.path.join(HERE, 'models', 'best.pt'))
    ap.add_argument('--games', type=int, default=72)
    ap.add_argument('--workers', type=int, default=12)
    ap.add_argument('--legend', default='', help="p1 always plays this legend's deck (e.g. Lillia)")
    a = ap.parse_args()
    out = []
    with Pool(a.workers, initializer=_init, initargs=(a.model, a.legend)) as pool:
        for k, g in enumerate(pool.imap_unordered(_game, range(a.games)), 1):
            out.append(g)
            print(f'[{k}/{a.games}] {g["decks"][0]} vs {g["decks"][1]}: {g["winner"]} T{g["turn"]} ({g["sec"]:.0f}s) '
                  + ' '.join(f'{x}={len(v)}' for x, v in g['finds'].items()), flush=True)
    day = datetime.date.today().isoformat()
    tot = collections.Counter()
    for g in out:
        for x, v in g['finds'].items():
            tot[x] += len(v)
    held = collections.Counter(n for g in out for n in g['finds'].get('held', []))
    turns = sum(g['turn'] for g in out)
    lines = [f'# Batterie de tests du Pro Player ({day})', '',
             f'- {len(out)} parties Pro contre Pro, decks méta (tiers S/A/B), {turns} tours en tout, '
             f'{sum(g["sec"] for g in out) / max(1, len(out)):.0f} s par partie', '',
             '| Détecteur | Cas | Par partie |', '|---|---|---|']
    lines += [f'| {x} | {n} | {n / max(1, len(out)):.2f} |' for x, n in tot.most_common()]
    lines += ['', '## Unités et équipements gardés en main alors que jouables (fins de tour)', '']
    lines += [f'- {n} : {k}' for n, k in held.most_common(25)]
    for x in ('exception', 'invariant', 'refused', 'counter on empty stack', 'too many targets', 'passive', 'pointless', 'suicide', 'detector errors'):
        ex = [(g, f) for g in out for f in g['finds'].get(x, [])]
        if ex:
            lines += ['', f'## {x} (exemples)', '']
            lines += [f'- partie {g["i"]} ({g["decks"][0]} vs {g["decks"][1]}) {f}' for g, f in ex[:30]]
    os.makedirs(os.path.join(ROOT, 'reports'), exist_ok=True)
    path = os.path.join(ROOT, 'reports', f'ai-battery-{day}.md')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    with open(os.path.join(ROOT, 'reports', f'ai-battery-{day}-logs.txt'), 'w', encoding='utf-8') as f:
        for g in sorted(out, key=lambda g: -sum(len(v) for v in g['finds'].values()))[:12]:
            f.write(f'===== partie {g["i"]} : {g["decks"][0]} vs {g["decks"][1]}, gagnant {g["winner"]}, {g["turn"]} tours\n')
            f.write(json.dumps(g['finds'], ensure_ascii=False, indent=1) + '\n')
            f.write('\n'.join(g['log']) + '\n\n')
    print('report:', path)


if __name__ == '__main__':
    main()
