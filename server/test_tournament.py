"""python -m pytest server/test_tournament.py: the bracket (no worker process, no file left behind)."""
import random

from server import tournament as tour


def test_bracket_runs_to_a_champion(tmp_path, monkeypatch):
    monkeypatch.setattr(tour, 'FILE', str(tmp_path / 't.json'))
    monkeypatch.setattr(tour, '_feed', lambda: None)  # AI matches decided by hand below
    pool = [dict(id=f'd{i}', name=f'Deck {i}') for i in range(40)]
    T = tour.new('Moi', dict(id='mine', name='Mon deck'), 16, 'hard', 3, pool, random.Random(3))
    assert [len(r) for r in T['rounds']] == [8, 4, 2, 1]
    assert sorted(p for m in T['rounds'][0] for p in (m['a'], m['b'])) == list(range(16))
    assert len({p['name'] for p in T['players']}) == 16
    k, i = tour.my_match(T)
    assert k == 0
    tour.human_result(T['id'], k, i, 2, 1)  # the human wins round 1
    for j, m in enumerate(T['rounds'][0]):
        if m['w'] is None:
            tour.record(T, 0, j, 2, 0)
    v = tour.view(T)
    assert v['next'] and v['next']['round'] == 1 and v['out'] is None and v['done'] == 8
    k, i = tour.my_match(T)
    tour.human_result(T['id'], k, i, 0, 2)  # then loses
    assert tour.out(T) == 1 and tour.my_match(T) is None
    for rk in (1, 2, 3):
        for j, m in enumerate(T['rounds'][rk]):
            if m['w'] is None:
                tour.record(T, rk, j, 1, 2)
    assert T['champion'] is not None and T['champion'] != 0
    assert tour.view(T)['done'] == 15
    with open(tour.FILE, encoding='utf-8') as f:
        assert '"Moi"' in f.read()
