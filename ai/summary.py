"""Markdown tables of the training logs (ai/runs/*), for reports/ai-learning.md.
Usage: python ai/summary.py"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, 'runs')


def jl(name):
    p = os.path.join(R, name)
    if not os.path.exists(p):
        return []
    return [json.loads(x) for x in open(p) if x.strip().startswith('{')]


def main():
    im = os.path.join(R, 'imitation.json')
    if os.path.exists(im):
        d = json.load(open(im))
        print(f"## Imitation: {d['decisions']} décisions, {d['games']} parties (test : {d['test']})\n")
        print('| époque | perte | accord top-1 | valeur |\n|---|---|---|---|')
        for h in d['hist']:
            print(f"| {h['epoch']} | {h['loss']:.3f} | {h['top1']:.1%} | {h['value_acc']:.1%} |")
        print('\n| type de décision | accord | n |\n|---|---|---|')
        for k, (a, n) in d['hist'][-1]['by_kind'].items():
            print(f'| {k} | {a:.1%} | {n} |')
    rb = jl('random-baseline.jsonl')
    if rb:
        print('\n## Coups légaux au hasard contre ai.js\n\n| niveau | parties | victoires |\n|---|---|---|')
        for r in rb:
            print(f"| {r['level']} | {r['games']} | {r['rate']:.1%} |")
    sp = jl('selfplay.jsonl')
    if sp:
        t0 = sp[0]['time']
        print('\n## Auto-jeu\n\n| itération | heures | parties vs ligue (% gagnées) | entropie | sélection |\n|---|---|---|---|---|')
        gates = {r['it']: r for r in sp if r['ev'] == 'gate'}
        for r in sp:
            if r['ev'] == 'iter' and (r['it'] % 5 == 0 or r['it'] == 1):
                g = gates.get(r['it'])
                gs = f"{g['score']:.1%} {'gardée' if g['kept'] else 'rejetée'}" if g else ''
                print(f"| {r['it']} | {(r['time'] - t0) / 3600:.1f} | {r['win_vs_league']:.1%} | {r['entropy']:.2f} | {gs} |")
        ev = [r for r in sp if r['ev'] == 'eval']
        if ev:
            print('\n| itération | heures | version | ai.js easy | ai.js normal | ai.js hard |\n|---|---|---|---|---|---|')
            rows = {}
            for r in ev:
                rows.setdefault(r['it'], dict(t=r['time'], model=r['model']))[r['level']] = r['rate']
            for it, x in sorted(rows.items()):
                f = lambda k: f"{x[k]:.0%}" if k in x else ''  # noqa: E731
                print(f"| {it} | {(x['t'] - t0) / 3600:.1f} | {x['model']} | {f('easy')} | {f('normal')} | {f('hard')} |")
    el = os.path.join(R, 'elo.json')
    if os.path.exists(el):
        d = json.load(open(el))
        print(f"\n## Elo ({d['games_per_pair']} parties par paire, ai.js easy = 1000)\n\n| joueur | Elo |\n|---|---|")
        for k, v in d['ratings'].items():
            print(f'| {k} | {v} |')


if __name__ == '__main__':
    main()
