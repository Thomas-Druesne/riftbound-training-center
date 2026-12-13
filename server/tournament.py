"""Tournament mode: a single-elimination bracket of 8 / 16 / 32 / 64 players, the human and AI players.

The human plays their matches in ordinary rooms against the AI at the chosen level (server/app.py). Every other match
is played AI against AI by ai/tour_sim.py in two worker processes, so the bracket moves on while the human plays.
State: one tournament at a time, kept in data/tournament.json (survives a server restart).
"""
import json
import os
import queue
import random
import subprocess
import sys
import threading
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FILE = os.path.join(ROOT, 'data', 'tournament.json')
SIM = os.path.join(ROOT, 'ai', 'tour_sim.py')
SIZES = (8, 16, 32, 64)
WORKERS = 2
NAMES = ['Kestrel', 'Nyx', 'Orrin', 'Sable', 'Tavi', 'Vesper', 'Wren', 'Yuna', 'Zephyr', 'Arlo', 'Brielle', 'Cassian', 'Dario', 'Elora', 'Faelan',
         'Gideon', 'Halia', 'Ilya', 'Juno', 'Kaito', 'Lysandre', 'Mira', 'Nolan', 'Odessa', 'Pax', 'Quill', 'Rhea', 'Soren', 'Talia', 'Ulric',
         'Vael', 'Wynn', 'Xara', 'Yorick', 'Zelie', 'Alaric', 'Bastien', 'Ciel', 'Dahlia', 'Ezio', 'Freya', 'Garrick', 'Hana', 'Isolde', 'Jory',
         'Kira', 'Leto', 'Maelle', 'Nils', 'Oriane', 'Piers', 'Quinn', 'Rook', 'Selene', 'Tobin', 'Uma', 'Vex', 'Willa', 'Xander', 'Ysolde',
         'Zarek', 'Anouk', 'Bram']

_lock = threading.RLock()
_T = None  # the current tournament (dict, JSON as saved)
_jobs = queue.Queue()
_queued = set()  # (tournament id, round, match) handed to a worker and not back yet
_threads = []


def _save():
    os.makedirs(os.path.dirname(FILE), exist_ok=True)
    tmp = FILE + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(_T, f, ensure_ascii=False)
    os.replace(tmp, FILE)


def load():
    """At start-up: the saved tournament, its AI matches queued again."""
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
                _feed()
        return _T


def current():
    with _lock:
        return _T


def new(me, deck, size, level, bo, pool, rng=random):
    """me: the human's name; deck: {id, name}; pool: decks the AI players draw from ({id, name})."""
    global _T
    if size not in SIZES:
        raise ValueError('Taille de tournoi : 8, 16, 32 ou 64 joueurs.')
    n = size - 1
    picks = rng.sample(pool, n) if len(pool) >= n else [rng.choice(pool) for _ in range(n)]
    names = rng.sample(NAMES, n)
    players = [dict(name=me, deck=deck['id'], deckName=deck['name'], me=True)]
    players += [dict(name=names[k], deck=picks[k]['id'], deckName=picks[k]['name'], me=False) for k in range(n)]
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
        _save()
        _feed()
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


def human_result(tid, k, i, mine, theirs):
    """Called by the server when the human's match ends (or is abandoned: 0 to 1)."""
    with _lock:
        T = _T
        if not T or T['id'] != tid:
            return
        m = T['rounds'][k][i]
        me_a = m['a'] == 0
        record(T, k, i, *((mine, theirs) if me_a else (theirs, mine)))
        _save()
        _feed()


def set_room(tid, k, i, tag):
    with _lock:
        if _T and _T['id'] == tid:
            _T['rounds'][k][i]['room'] = tag
            _save()


# ---------- AI vs AI matches: worker processes ----------
def _feed():
    """Queues every AI match whose two players are known (the caller holds the lock)."""
    T = _T
    for k, rd in enumerate(T['rounds']):
        for i, m in enumerate(rd):
            key = (T['id'], k, i)
            if m['w'] is None and m['a'] is not None and m['b'] is not None and 0 not in (m['a'], m['b']) and key not in _queued:
                _queued.add(key)
                _jobs.put(key)
    while len(_threads) < WORKERS:
        t = threading.Thread(target=_work, daemon=True)
        _threads.append(t)
        t.start()


def _work():
    proc = None
    while True:
        key = _jobs.get()
        with _lock:
            T = _T
            ok = T and T['id'] == key[0]
            if ok:
                m = T['rounds'][key[1]][key[2]]
                job = dict(decks=[T['players'][m['a']]['deck'], T['players'][m['b']]['deck']], bo=T['bo'], seed=hash(key) & 0x7fffffff)
        if not ok:
            _queued.discard(key)
            continue
        res = None
        try:
            if proc is None or proc.poll() is not None:
                proc = subprocess.Popen([sys.executable, '-u', SIM], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding='utf-8', cwd=ROOT)
            proc.stdin.write(json.dumps(job) + '\n')
            proc.stdin.flush()
            res = json.loads(proc.stdout.readline() or '{}')
        except (OSError, ValueError):
            proc = None
        wins = res.get('wins') if res else None
        if not wins:  # the worker failed: the match is decided by a coin flip, the bracket never stalls
            wins = [1, 0] if random.random() < 0.5 else [0, 1]
            print(f'Tournoi : match simulé indisponible ({(res or {}).get("error", "processus")}), vainqueur tiré au sort.', file=sys.stderr, flush=True)
        with _lock:
            _queued.discard(key)
            if _T and _T['id'] == key[0]:
                record(_T, key[1], key[2], *wins)
                _save()
                _feed()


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
