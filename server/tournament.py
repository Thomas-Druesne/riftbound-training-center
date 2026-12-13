"""Tournament mode: a single-elimination bracket of 8 / 16 / 32 / 64 players, the human and AI players.

The field follows the current metagame (data/meta.json): each AI player's deck is drawn with the Legend's share of the
decklists of the last big tournaments, so a rare deck shows up now and then and a Legend nobody plays never does.
The human plays their matches in ordinary rooms against the AI at the chosen level (server/app.py). The other matches
are decided from the Legends' tournament results (share of matches won, tier), so the decks at the top of the meta are
the ones that tend to reach the late rounds. A round's AI matches are decided when the human reaches that round.
State: one tournament at a time, kept in data/tournament.json (survives a server restart).
"""
import json
import math
import os
import random
import threading
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FILE = os.path.join(ROOT, 'data', 'tournament.json')
META = os.path.join(ROOT, 'data', 'meta.json')
SIZES = (8, 16, 32, 64)
NAMES = ['Kestrel', 'Nyx', 'Orrin', 'Sable', 'Tavi', 'Vesper', 'Wren', 'Yuna', 'Zephyr', 'Arlo', 'Brielle', 'Cassian', 'Dario', 'Elora', 'Faelan',
         'Gideon', 'Halia', 'Ilya', 'Juno', 'Kaito', 'Lysandre', 'Mira', 'Nolan', 'Odessa', 'Pax', 'Quill', 'Rhea', 'Soren', 'Talia', 'Ulric',
         'Vael', 'Wynn', 'Xara', 'Yannick', 'Zelie', 'Alaric', 'Bastien', 'Ciel', 'Dahlia', 'Ezio', 'Freya', 'Garrick', 'Hana', 'Isolde', 'Jory',
         'Kira', 'Leto', 'Maelle', 'Nils', 'Oriane', 'Piers', 'Quinn', 'Rook', 'Selene', 'Tobin', 'Uma', 'Vesna', 'Willa', 'Xander', 'Ysolde',
         'Zarek', 'Anouk', 'Bram']
TIER_BONUS = {'S': 0.4, 'A': 0.2, 'B': 0.0, 'C': 0.0}  # tier S also means many decks in the top 32, not only matches won
SHARPNESS = 2.5  # how much the stronger deck is favoured (1: the raw win rates; higher: the meta's best go further)

_lock = threading.RLock()
_T = None  # the current tournament (dict, JSON as saved)


def meta():
    """{deck id: {decks, wr, tier}}: the Legends played in the current metagame."""
    with open(META, encoding='utf-8') as f:
        return json.load(f)['legends']


def strength(m):
    """A deck's strength from its results: win rate pulled toward 50% when few decks were played (20 decks' worth)."""
    wr = m['wr'] if m.get('wr') is not None else 0.5
    wr = (wr * m['decks'] + 0.5 * 20) / (m['decks'] + 20)
    return math.log(wr / (1 - wr)) + TIER_BONUS.get(m.get('tier'), 0)


def win_prob(sa, sb):
    return 1 / (1 + math.exp(-SHARPNESS * (sa - sb)))


def _save():
    os.makedirs(os.path.dirname(FILE), exist_ok=True)
    tmp = FILE + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(_T, f, ensure_ascii=False)
    os.replace(tmp, FILE)


def load():
    """At start-up: the saved tournament."""
    global _T
    with _lock:
        if _T is None and os.path.exists(FILE):
            try:
                with open(FILE, encoding='utf-8') as f:
                    _T = json.load(f)
            except (OSError, ValueError):
                _T = None
            if _T:
                for m in (m for rd in _T['rounds'] for m in rd):
                    m['room'] = None  # rooms do not survive a restart: the human's match is replayed from the start
        return _T


def current():
    with _lock:
        return _T


def new(me, deck, size, level, bo, pool, rng=random, legends=None):
    """me: the human's name; deck: {id, name}; pool: the decks that exist ({id, name}); legends: meta() by default.
    The AI players' decks are drawn among the pool's metagame Legends, weighted by how many were played."""
    global _T
    if size not in SIZES:
        raise ValueError('Taille de tournoi : 8, 16, 32 ou 64 joueurs.')
    legends = legends if legends is not None else meta()
    field = [d for d in pool if d['id'] in legends]
    if not field:
        raise ValueError('Aucun deck du métagame disponible')
    n = size - 1
    picks = rng.choices(field, weights=[legends[d['id']]['decks'] for d in field], k=n)
    names = rng.sample(NAMES, n)
    sm = legends.get(deck['id'])
    players = [dict(name=me, deck=deck['id'], deckName=deck['name'], me=True, tier=sm and sm['tier'])]
    players += [dict(name=names[k], deck=p['id'], deckName=p['name'], me=False, tier=legends[p['id']]['tier'],
                     s=strength(legends[p['id']])) for k, p in enumerate(picks)]
    order = list(range(size))
    rng.shuffle(order)
    rounds, k = [], size
    while k > 1:
        rounds.append([dict(a=None, b=None, w=None, score=None, room=None) for _ in range(k // 2)])
        k //= 2
    for i, m in enumerate(rounds[0]):
        m['a'], m['b'] = order[2 * i], order[2 * i + 1]
    with _lock:
        _T = dict(id=f'{int(time.time() * 1000):x}', size=size, level=level, bo=bo, players=players, rounds=rounds, champion=None)
        _advance(_T, rng)
        _save()
        return _T


def drop():
    global _T
    with _lock:
        _T = None
        if os.path.exists(FILE):
            os.remove(FILE)


def my_match(T):
    """(round, index) of the human's next match once both players are known, else None."""
    for k, rd in enumerate(T['rounds']):
        for i, m in enumerate(rd):
            if m['w'] is None and m['a'] is not None and m['b'] is not None and 0 in (m['a'], m['b']):
                return k, i
    return None


def out(T):
    """The round the human lost in, else None."""
    for k, rd in enumerate(T['rounds']):
        for m in rd:
            if m['w'] is not None and 0 in (m['a'], m['b']) and m['w'] != 0:
                return k
    return None


def record(T, k, i, wins_a, wins_b):
    """The result of match i of round k (games won by a and b): the winner goes up the bracket."""
    m = T['rounds'][k][i]
    if m['w'] is not None:
        return
    m['score'] = [wins_a, wins_b]
    m['w'] = m['a'] if wins_a > wins_b else m['b']
    m['room'] = None
    if k + 1 < len(T['rounds']):
        nxt = T['rounds'][k + 1][i // 2]
        nxt['a' if i % 2 == 0 else 'b'] = m['w']
    else:
        T['champion'] = m['w']


def _advance(T, rng=random):
    """Decides the AI matches up to the round the human is in (all of them once the human is out). Rounds go in
    order, so a decided match fills its slot in the next round before that round is looked at."""
    h = next((k for k, rd in enumerate(T['rounds']) for m in rd if m['w'] is None and 0 in (m['a'], m['b'])), len(T['rounds']))
    need = T['bo'] // 2 + 1
    for k in range(min(h + 1, len(T['rounds']))):
        for i, m in enumerate(T['rounds'][k]):
            if m['w'] is None and m['a'] is not None and m['b'] is not None and 0 not in (m['a'], m['b']):
                a, b = T['players'][m['a']], T['players'][m['b']]
                lose = rng.randrange(need)  # games the loser takes: 0 in BO1, 0 or 1 in BO3
                record(T, k, i, *((need, lose) if rng.random() < win_prob(a['s'], b['s']) else (lose, need)))


def human_result(tid, k, i, mine, theirs):
    """Called by the server when the human's match ends (or is abandoned: 0 to 1)."""
    with _lock:
        T = _T
        if not T or T['id'] != tid:
            return
        m = T['rounds'][k][i]
        record(T, k, i, *((mine, theirs) if m['a'] == 0 else (theirs, mine)))
        _advance(T)
        _save()


def set_room(tid, k, i, tag):
    with _lock:
        if _T and _T['id'] == tid:
            _T['rounds'][k][i]['room'] = tag
            _save()


def view(T):
    """The tournament as the client shows it: the saved state plus the human's situation."""
    if not T:
        return None
    mm, lost = my_match(T), out(T)
    nxt = None
    if mm:
        m = T['rounds'][mm[0]][mm[1]]
        op = m['b'] if m['a'] == 0 else m['a']
        nxt = dict(round=mm[0], match=mm[1], op=op, room=m['room'])
    done = sum(1 for rd in T['rounds'] for m in rd if m['w'] is not None)
    return dict(T, next=nxt, out=lost, done=done, total=T['size'] - 1)
