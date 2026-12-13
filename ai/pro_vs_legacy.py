"""New Pro Player against the old generation (same network and search, the filters of 12 Dec 2026 only), for a fixed
time. Batches of games in parallel until the time is up; the running score goes to reports/ai-pro-vs-legacy-<date>.md.

  python ai/pro_vs_legacy.py --minutes 60 --workers 12
"""
import argparse
import datetime
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from search_eval import evaluate  # noqa: E402


def report(path, res, started, minutes, kw):
    n, w = res['games'], res['wins']
    rate = w / max(1, n)
    se = math.sqrt(rate * (1 - rate) / max(1, n))
    lines = [f"# Pro Player : nouvelle génération contre ancienne ({started:%d/%m/%Y %H:%M})", '',
             f"- Durée prévue : {minutes} min ; écoulé : {res['elapsed'] / 60:.0f} min",
             f"- Parties : {n} (sièges alternés, decks tirés au sort parmi les listes jouables)",
             f"- Victoires du nouveau Pro : {w:g} sur {n} = **{100 * rate:.1f} %** (± {196 * se:.1f} points à 95 %)",
             f"- Réflexion moyenne du nouveau Pro : {res['ms']:.0f} ms par choix réfléchi",
             f"- Réglages communs : {json.dumps(kw)}", '',
             "Ancienne génération : mêmes réseau et recherche, seul le filtre « le sort ne change rien du tout ». "
             "Nouvelle : plus les sorts [Action]/[Reaction] sans effet durable, les renvois en main sans attaque, "
             "les attaques suicides et les équipements trop tôt.", '',
             "| Lot | Parties | Victoires | Taux du lot |", "|---|---|---|---|"]
    lines += [f"| {i + 1} | {b['games']} | {b['wins']:g} | {100 * b['wins'] / max(1, b['games']):.0f} % |" for i, b in enumerate(res['batches'])]
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--minutes', type=float, default=60)
    ap.add_argument('--workers', type=int, default=12)
    ap.add_argument('--start', type=int, default=0, help='first game number (another run: other deals and decks)')
    ap.add_argument('--model', default=os.path.join(HERE, 'models', 'best.pt'))
    a = ap.parse_args()
    kw = dict(leaf='mix', depth=10, budget_ms=1500, top=6, max_guesses=8)  # the Pro Player of the server
    started = datetime.datetime.now()
    path = os.path.join(HERE, '..', 'reports', f"ai-pro-vs-legacy-{started:%Y-%m-%d}{f'-from{a.start}' if a.start else ''}.md")
    t0, start = time.time(), a.start
    res = dict(games=0, wins=0.0, ms=0.0, elapsed=0, batches=[])
    while time.time() - t0 < a.minutes * 60:
        b = evaluate(a.model, 'search-legacy', a.workers, a.workers, start, **kw)
        start += a.workers
        wins = b['rate'] * b['games']
        res['ms'] = (res['ms'] * res['games'] + b['ms_per_search'] * b['games']) / max(1, res['games'] + b['games'])
        res['games'] += b['games']
        res['wins'] += wins
        res['elapsed'] = time.time() - t0
        res['batches'].append(dict(games=b['games'], wins=wins))
        report(path, res, started, a.minutes, kw)
        print(f"[{res['elapsed'] / 60:5.1f} min] {res['games']} parties, nouveau Pro {100 * res['wins'] / res['games']:.1f} %", flush=True)
    print('rapport :', os.path.abspath(path), flush=True)
