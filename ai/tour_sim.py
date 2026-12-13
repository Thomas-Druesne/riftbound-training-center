"""Tournament worker: plays the AI-vs-AI matches of a bracket (server/tournament.py) in its own process.

One JSON job per stdin line: {"decks": [deck id A, deck id B], "bo": 1 | 3, "seed": n}; one JSON line back per job:
{"wins": [games won by A, by B]}. The Débutant network plays both seats (a few seconds a game), so a whole bracket
resolves while the human plays their own match.
"""
import json
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)


def match(net, deck_ids, bo, seed):
    import common
    from arena import NetAgent, play
    D = common.data()
    if any(not any(d.id == x for d in D['decks']) for x in deck_ids):
        common._DATA.clear()  # decks.json changed since the worker started
        D = common.data()
    idx = [next(i for i, d in enumerate(D['decks']) if d.id == x) for x in deck_ids]
    rng, wins, need = random.Random(seed), [0, 0], bo // 2 + 1
    for g in range(bo + 2):  # a draw (turn cap) replays the game, at most twice
        if max(wins) >= need:
            break
        flip = g % 2  # seats alternate
        ag = NetAgent(net, greedy=False, temp=1.0, topk=3, prune=True, seed=rng.random())
        w = play({'p1': ag, 'p2': ag}, idx[flip], idx[1 - flip], seed=rng.randrange(10 ** 9))['winner']
        if w:
            wins[(0 if w == 'p1' else 1) ^ flip] += 1
    if wins[0] == wins[1]:
        wins[rng.randrange(2)] += 1
    return wins


def main():
    import torch
    torch.set_num_threads(1)
    from model import load
    net = load(os.path.join(HERE, 'models', 'imitation.pt'), 'cpu').eval()
    for line in sys.stdin:
        job = json.loads(line)
        try:
            out = {'wins': match(net, job['decks'], job['bo'], job['seed'])}
        except Exception as e:  # the bracket must go on: the server draws the winner instead
            out = {'error': repr(e)}
        sys.stdout.write(json.dumps(out) + '\n')
        sys.stdout.flush()


if __name__ == '__main__':
    main()
