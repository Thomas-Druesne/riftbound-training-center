"""python -m pytest server/test_tournament.py: the bracket and its metagame field (no file left behind)."""
import random
import statistics

from server import tournament as tour

LEG = tour.meta()
POOL = [dict(id=i, name=i) for i in LEG] + [dict(id='unplayed', name='Unplayed')]


def test_bracket_runs_to_a_champion(tmp_path, monkeypatch):
    monkeypatch.setattr(tour, 'FILE', str(tmp_path / 't.json'))
    T = tour.new('Moi', dict(id='mine', name='Mon deck'), 16, 'hard', 3, POOL, random.Random(3))
    assert [len(r) for r in T['rounds']] == [8, 4, 2, 1]
    assert sorted(p for m in T['rounds'][0] for p in (m['a'], m['b'])) == list(range(16))
    assert len({p['name'] for p in T['players']}) == 16
    assert all(p['deck'] in LEG for p in T['players'][1:])  # never a deck nobody plays
    v = tour.view(T)
    assert v['done'] == 7 and v['next']['round'] == 0  # round 1 is played, the later rounds wait for the human
    tour.human_result(T['id'], 0, v['next']['match'], 2, 1)
    v = tour.view(T)
    assert v['next'] and v['next']['round'] == 1 and v['out'] is None and v['done'] == 8 + 3
    tour.human_result(T['id'], 1, v['next']['match'], 0, 2)  # then loses: the rest is decided at once
    assert tour.out(T) == 1 and tour.my_match(T) is None
    assert T['champion'] not in (None, 0) and tour.view(T)['done'] == 15
    assert all(sorted(m['score']) == [1, 2] or sorted(m['score']) == [0, 2] for rd in T['rounds'] for m in rd)
    with open(tour.FILE, encoding='utf-8') as f:
        assert '"Moi"' in f.read()


def test_field_follows_the_meta_and_the_best_go_further(tmp_path, monkeypatch):
    monkeypatch.setattr(tour, 'FILE', str(tmp_path / 't.json'))
    rng, field, champs = random.Random(7), [], []
    for _ in range(300):
        T = tour.new('Moi', dict(id='mine', name='x'), 32, 'normal', 1, POOL, rng)
        tour.human_result(T['id'], *tour.my_match(T), 0, 1)  # the human goes out at once: the AI decides the rest
        field += [p['deck'] for p in T['players'][1:]]
        champs.append(T['players'][T['champion']]['deck'])
    tier = lambda t, decks: sum(LEG[d]['tier'] == t for d in decks) / len(decks)  # noqa: E731
    # meta decks only: tiers S and A, tier B now and then, never tier C
    assert tier('C', field) == 0 and 0.05 < tier('B', field) < 0.2 and tier('S', field) + tier('A', field) > 0.8
    # within a tier, the most played Legend shows up most
    w = {d: LEG[d]['decks'] * tour.FIELD_WEIGHT[LEG[d]['tier']] for d in LEG}
    ev = 'comp-evelynn-agony-s-embrace'
    assert abs(field.count(ev) / len(field) - w[ev] / sum(w[d] for d in LEG if d in {p['id'] for p in POOL})) < 0.015
    s_tier = lambda decks: sum(LEG[d]['tier'] == 'S' for d in decks) / len(decks)  # noqa: E731
    assert s_tier(champs) > 2 * s_tier(field)  # tier S Legends win far more often than they are played
