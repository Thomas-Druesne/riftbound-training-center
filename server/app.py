"""Riftbound Training Center - local server, Python port of server.js (FastAPI).
Serves the UI, caches card DATA (no images), stores decks, and syncs games over SSE (/api/events) - same routes and
same messages as server.js, so public/ works unchanged. /api/ws pushes the same messages over a WebSocket.
The engine runs on the event loop thread, like Node. The AI thinks in one worker thread on a snapshot of the state, so a slow
decision (the Pro bot, the network) never freezes other requests or SSE."""
import asyncio
import concurrent.futures
import contextlib
import json
import math
import os
import random
import re
import secrets
import socket
import sys
import threading
import time
import traceback
import urllib.request
from datetime import datetime, timezone

from fastapi import FastAPI, Request, WebSocket
from fastapi.responses import Response, StreamingResponse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'engine'))
from riftbound import bot as AI  # noqa: E402
from riftbound import game  # noqa: E402
from riftbound import rules as R  # noqa: E402
from riftbound.jsobj import O, dumps, loads, truthy  # noqa: E402

from . import tournament as tour  # noqa: E402

PORT = int(os.environ.get('PORT') or 0) or 3000
PUB = os.path.normpath(os.path.join(ROOT, os.environ.get('STATIC_DIR') or 'public'))  # STATIC_DIR=web/dist serves the React client
DATA = os.path.join(ROOT, 'data')
CARDS_FILE = os.path.join(DATA, 'cards.json')
DECKS_FILE = os.path.join(DATA, 'decks.json')
os.makedirs(DATA, exist_ok=True)



def now():
    return int(time.time() * 1000)


def _finite(x):
    if isinstance(x, float) and not math.isfinite(x):
        return None
    if isinstance(x, dict):
        return {k: _finite(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [_finite(v) for v in x]
    return x


def jdump(o, indent=None):
    """JSON.stringify: NaN / Infinity become null."""
    try:
        return json.dumps(o, ensure_ascii=False, allow_nan=False, indent=indent, separators=None if indent else (',', ':'))
    except ValueError:
        return json.dumps(_finite(o), ensure_ascii=False, indent=indent, separators=None if indent else (',', ':'))


def jres(code, obj):
    return Response(jdump(obj), status_code=code, media_type='application/json')


async def body(req):
    s = await req.body()
    if len(s) > 5e6:
        raise ValueError('body too large')
    return loads(s.decode('utf-8')) if s else O()


def jstr(x):
    return '' if not truthy(x) else x if isinstance(x, str) else str(x)


# ---------- card database ----------
cards = None
cards_loading = None


def slim(c):
    k, a, m = c.get('classification') or {}, c.get('attributes') or {}, c.get('metadata') or {}
    st = c.get('set')
    return {
        'id': c.get('id'), 'name': c.get('name'), 'code': (c.get('riftbound_id') or '').lower(), 'num': c.get('collector_number'),
        'type': k.get('type'), 'supertype': k.get('supertype'), 'rarity': k.get('rarity'), 'domain': k.get('domain') or [],
        'energy': a.get('energy'), 'might': a.get('might'), 'power': a.get('power'),
        'text': (c.get('text') or {}).get('plain') or '', 'img': (c.get('media') or {}).get('image_url') or '',
        'tags': c.get('tags') or [], 'set': st and st.get('set_id'), 'setLabel': st and st.get('label'),
        'landscape': c.get('orientation') == 'landscape',
        'alt': bool(m.get('alternate_art') or m.get('overnumbered') or m.get('signature')),
    }


def decode_html(s):
    return s.replace('&gt;', '>').replace('&lt;', '<').replace('&quot;', '"').replace('&#x27;', "'").replace('&#39;', "'").replace('&amp;', '&')


# the official feed mistypes some cards (Invigorating Bloom a "Unit" with no Might, Siren of the Shallows a "Spell" with
# Might): a unit always has Might, a non-equipment card never does; Gear vs Spell by what stays on the board
GEAR_TEXT = re.compile(r'\[Deploy\]|When you play this|kill this|:rb_exhaust:|Your units have|leaves the board', re.I)


def fix_type(o):
    if o['type'] == 'Unit' and o['might'] is None:
        o['type'] = 'Gear' if GEAR_TEXT.search(o['text']) else 'Spell'
    elif o['might'] is not None and (o['type'] == 'Spell' or (o['type'] == 'Gear' and not re.search(r'Equip|Attach', o['text']))):
        o['type'] = 'Unit'  # a gear's Might is an equipment bonus; without [Equip] it is a mistyped unit (Meticulous Restorationist)
    return o


def official_slim(c):
    g = lambda o, *ks: _get(o, ks)  # noqa: E731
    acc = g(c, 'cardImage', 'accessibilityText') or ''
    types = g(c, 'cardType', 'type') or []
    m0 = re.match(r'Riftbound (\w+)', acc)
    typ = (types[0] if types else {}).get('label') or (m0 and m0.group(1)) or 'Unit'
    sup = [t.get('label') for t in (g(c, 'cardType', 'superType') or [])]
    tags = g(c, 'tags', 'tags') or []
    # legends are titled by their epithet only ("Void Burrower"): prefix the champion tag
    name = c['name'] + (', ' + c['subtitle'] if c.get('subtitle') else '')
    if typ == 'Legend' and tags and tags[0]:
        name = tags[0] + ', ' + c['name']
    html = ' '.join((g(c, k, 'richText', 'body') or '') for k in ('text', 'effect'))
    html = re.sub(r'<[^>]+>', '', re.sub(r'</p>\s*<p>', ' ', re.sub(r'<br\s*/?>', ' ', html)))
    text = re.sub(r'\s+', ' ', decode_html(html)).strip()

    def num(v):
        x = g(v, 'value', 'id') if v else None
        return x if isinstance(x, (int, float)) and not isinstance(x, bool) else None
    m = re.match(r'^[a-z]+-(\d+)[a-z]*(?:-star)?-(\d+)$', c['id'], re.I)
    alt = bool(re.search(r'-star-|\d[a-z]-', c['id'], re.I)) or bool(m and int(m.group(1)) > int(m.group(2)))
    return fix_type({
        'id': c['id'], 'name': name, 'code': c['id'].lower(), 'num': c.get('collectorNumber'), 'type': typ,
        'supertype': next((x for x in ('Champion', 'Signature', 'Token', 'Basic') if x in sup), None),
        'rarity': g(c, 'rarity', 'value', 'label'), 'domain': [v.get('label') for v in (g(c, 'domain', 'values') or [])],
        'energy': num(c.get('energy')), 'power': num(c.get('power')), 'might': num(c.get('might')), 'text': text,
        'img': g(c, 'cardImage', 'url') or '', 'tags': tags, 'set': g(c, 'set', 'value', 'id'), 'setLabel': g(c, 'set', 'value', 'label'),
        'landscape': c.get('orientation') == 'landscape', 'alt': alt,
    })


def _get(o, ks):
    for k in ks:
        if not isinstance(o, dict):
            return None
        o = o.get(k)
    return o


def _fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Riftbound Training Center)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode('utf-8')


def fetch_official():
    html = _fetch('https://playriftbound.com/en-us/card-gallery/')
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)</script>', html)
    if not m:
        raise ValueError('galerie officielle illisible')
    found = []

    def walk(o):
        if found or not isinstance(o, (dict, list)):
            return
        if isinstance(o, list) and len(o) > 100 and isinstance(o[0], dict) and 'collectorNumber' in o[0]:
            found.append(o)
            return
        for v in (o.values() if isinstance(o, dict) else o):
            walk(v)
    walk(json.loads(m.group(1)))
    if not found:
        raise ValueError('liste de cartes introuvable')
    return [official_slim(c) for c in found[0]]


def _portrait(u):
    m = re.search(r'(\d+)x(\d+)', u or '')
    return bool(m) and int(m.group(2)) > int(m.group(1))


def keep_landscape_art(out):
    """The gallery now serves some battlefields as a portrait scan (744x1039, art turned sideways): keep the previous
    landscape art of the card when we have one, so cards and playmats are not drawn rotated (as in server.js)."""
    try:
        with open(CARDS_FILE, encoding='utf-8') as f:
            old = {c['id']: c.get('img') for c in json.loads(f.read())}
    except Exception:
        old = {}
    for c in out:
        if c.get('landscape') and _portrait(c.get('img')) and old.get(c['id']) and not _portrait(old[c['id']]):
            c['img'] = old[c['id']]
    return out


def fetch_all_cards():
    try:
        out = fetch_official()
    except Exception as e:
        print('Galerie officielle indisponible, repli sur Riftcodex :', e, flush=True)
        out, page, pages = [], 1, 1
        while page <= pages:
            j = json.loads(_fetch(f'https://api.riftcodex.com/cards?size=100&page={page}'))
            pages = j['pages']
            out += [slim(c) for c in j['items']]
            page += 1
    keep_landscape_art(out)
    with open(CARDS_FILE, 'w', encoding='utf-8') as f:
        f.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    return out


async def load_cards(force=False):
    global cards, cards_loading
    if not force and cards is not None:
        return cards
    if not force and os.path.exists(CARDS_FILE):
        with open(CARDS_FILE, encoding='utf-8') as f:
            cards = [R.fixCard(c) for c in loads(f.read())]
        return cards
    if cards_loading is None:
        async def run():
            global cards, cards_loading
            try:
                got = await asyncio.to_thread(fetch_all_cards)
                cards = [R.fixCard(c) for c in loads(json.dumps(got))]
                return cards
            finally:
                cards_loading = None
        cards_loading = asyncio.ensure_future(run())
    return await asyncio.shield(cards_loading)


# ---------- decks ----------
def read_decks():
    if not os.path.exists(DECKS_FILE):
        return []
    with open(DECKS_FILE, encoding='utf-8') as f:
        return loads(f.read())


def write_decks(d):
    with open(DECKS_FILE, 'w', encoding='utf-8') as f:
        f.write(jdump(d, indent=1))


def deck_by_id(id_):
    return next((d for d in read_decks() if d.get('id') == id_), None)


# ---------- rooms (one game each, joined with a tag) + SSE sync ----------
other = game.other
rooms = {}
TAG_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
LEVELS = {'easy': 'Adversaire débutant', 'normal': 'Adversaire confirmé', 'hard': 'Pro Player'}
# The three levels are the learning AI, held back in human ways (no random moves: a spell that would change nothing
# is never cast, see ai/actions.useful):
# - Débutant: the younger network (imitation of the old Pro, before any self-play), choosing among its 3 likeliest moves;
# - Confirmé: the trained network with a short look-ahead (ai/search.py), slightly wrong on close calls (noise);
# - Pro Player: the trained network with the full look-ahead: before each real choice it plays out its likely moves on
#   guessed copies of the game (the opponent's hidden hand redrawn) and keeps the best.
# Every training run of best.pt (ai/selfplay.py, ai/expert.py) makes Confirmé and Pro Player stronger.
NET_LEVELS = {
    'easy': dict(model='imitation.pt', temp=1.0, topk=3),
    'normal': dict(model='best.pt', search=dict(budget_ms=500, min_guesses=2, max_guesses=3, top=4, depth=8, noise=0.08)),
    'hard': dict(model='best.pt', search=dict(budget_ms=1500, min_guesses=2, max_guesses=8)),
}
NET_TURN_CAP = 60
MODELS_DIR = os.path.join(ROOT, 'ai', 'models')


class Room:
    def __init__(self, tag, mode, bo):
        self.tag, self.mode, self.state = tag, mode, game.newState()
        self.clients, self.ai, self.decks, self.timer, self.seen, self.keys = [], None, O(), None, now(), {}
        self.ver = 0  # bumped on every broadcast: an AI decision computed on an older state is thrown away
        self.humanAuto, self.chooser = None, None
        self.tour, self.tourDone = None, False  # tournament match: (tournament id, round, match); the human is p1
        self.match = O(bo=3 if bo == 3 else 1, wins=O(p1=0, p2=0), game=1, counted=None, ready=O(), base=O(), usedBf=O(p1=[], p2=[]))


class Client:
    def __init__(self, seat, ai_hand):
        self.seat, self.aiHand, self.q = seat, ai_hand, asyncio.Queue()


def new_tag():
    while True:
        t = ''.join(random.choice(TAG_CHARS) for _ in range(5))
        if t not in rooms:
            return t


def make_room(mode, bo):
    r = Room(new_tag(), mode, bo)
    rooms[r.tag] = r
    return r


# each human seat gets a secret key on create / join: only its holder can act for that seat or see its hand
def new_key(r, seat):
    r.keys[seat] = secrets.token_hex(16)
    return r.keys[seat]


def seat_ok(r, seat, key):
    return seat in ('p1', 'p2') and bool(r.keys.get(seat)) and r.keys[seat] == key


def clear_timer(r):
    if r.timer:
        r.timer.cancel()
    r.timer = None


# online: rooms nobody has looked at for 2 hours are dropped (memory)
async def sweep():
    while True:
        await asyncio.sleep(600)
        for r in list(rooms.values()):
            if not r.clients and now() - r.seen > 2 * 3600e3:
                clear_timer(r)
                rooms.pop(r.tag, None)


def broadcast(r):
    r.ver += 1
    count_win(r)
    on = lambda seat: any(c.seat == seat for c in r.clients)  # noqa: E731
    m = r.match
    if r.tour and not r.tourDone and (m.wins.p1 * 2 > m.bo or m.wins.p2 * 2 > m.bo):
        r.tourDone = True
        tour.human_result(*r.tour, m.wins.p1, m.wins.p2)
    extra = {'room': r.tag, 'mode': r.mode, 'ai': r.ai and {'seat': r.ai.seat, 'level': r.ai.level}, 'online': {'p1': on('p1'), 'p2': on('p2')},
             'match': {'bo': m.bo, 'wins': m.wins, 'game': m.game, 'ready': m.ready}, 'tour': bool(r.tour)}
    # each player also gets their own current deck list (sideboarding between games)
    for c in list(r.clients):
        d = r.decks.get(c.seat)
        msg = {**game.viewFor(r.state, c.seat, r.ai.seat if (c.aiHand and r.ai) else None), **extra}
        if d:
            msg['myDeck'] = {'name': d.get('name'), 'cards': d.get('cards'), 'base': m.base.get(c.seat)}
        c.q.put_nowait(jdump(msg))


# match score (BO1 / BO3): a game counts once; an undo that removes the win removes it from the score too
def count_win(r):
    m, w = r.match, r.state.winner or None
    if m.counted == w:
        return
    if m.counted:
        m.wins[m.counted] -= 1
    if w:
        m.wins[w] += 1
    m.counted = w


# after sideboarding the deck holds the same cards (main + sideboard) and keeps its main deck size
def count_ids(lst):
    a = {}
    for x in lst or []:
        a[x.id] = a.get(x.id, 0) + x.n
    return a


def _int(n):
    return (isinstance(n, int) and not isinstance(n, bool)) or (isinstance(n, float) and n.is_integer())


def valid_side(base, main, side):
    if not isinstance(main, list) or not isinstance(side, list) or any(
            not isinstance(x, dict) or not isinstance(x.get('id'), str) or not _int(x.get('n')) or x['n'] < 1 for x in main + side):
        return False
    a, b = count_ids(list(base.main) + list(base.side or [])), count_ids(main + side)
    total = lambda lst: sum(x.n for x in lst)  # noqa: E731
    return total(main) == total(base.main) and all(a.get(k) == b.get(k) for k in {**a, **b})


# next game of the match (or a rematch once the match is over): same seats, decks possibly sideboarded
async def next_game(r):
    clear_timer(r)
    seats, m, prev = r.state.seats, r.match, r.state
    # a battlefield is chosen once per match: the ones picked in earlier games are no longer offered
    for p in ('p1', 'p2'):
        id_ = prev.bfPick and prev.bfPick.get(p)
        if id_ and id_ != 'none':
            m.usedBf[p].append(id_)
    # a human's auto / manual switch carries over to the next game
    if r.humanAuto:
        for p in list(r.humanAuto):
            r.humanAuto[p] = truthy((prev.auto or {}).get(p))
    r.state = game.newState()
    r.state.seats = seats
    # BO3, games 2 and 3: the loser of the previous game chooses who starts (a new match rolls the die again)
    r.chooser = other(prev.winner) if prev.winner else None
    if m.wins.p1 * 2 > m.bo or m.wins.p2 * 2 > m.bo:
        m.wins, m.usedBf, r.chooser = O(p1=0, p2=0), O(p1=[], p2=[]), None
        for p in ('p1', 'p2'):
            if r.decks.get(p) and m.base.get(p):
                r.decks[p] = O(r.decks[p], cards=m.base[p])
    m.game += 1
    m.counted, m.ready = None, O()
    if r.ai:
        r.ai.mem = O()
    await start_room(r)


async def start_room(r):
    cs = await load_cards(False)
    # the AI always plays in auto mode; a human starts in auto mode unless their client asked otherwise
    r.state.auto = O({**(r.humanAuto or {}), **({r.ai.seat: True} if r.ai else {})})
    err = game.apply(r.state, O(type='start', decks=r.decks, cards=cs, caller=other(r.ai.seat) if r.ai else None,
                                chooser=r.chooser or None, usedBf=r.match.usedBf))
    if err:
        raise ValueError(err)
    broadcast(r)
    ai_tick(r)


AI_SPEED = float(os.environ['AI_SPEED']) if os.environ.get('AI_SPEED') is not None else 1  # tests: 0 = no pause
AI_DELAY = {'pass': 1400, 'chainPass': 1400, 'chainResolve': 1100, 'resolve': 1400, 'startTurn': 1600, 'fight': 1800, 'endTurn': 1300, 'play': 1300,
            'move': 1000, 'chooseBf': 2000, 'callParity': 1800, 'chooseFirst': 1800, 'rollDice': 1600, 'mulligan': 2400}  # slow enough to follow each action on screen


_nets = {}
_agents = {}
_load_lock = threading.Lock()


def learn_agent(level, wait=True):
    """The learning AI at a menu level (networks in ai/models, each loaded once, on the GPU when there is one).
    None when it cannot load (torch missing...): the level then plays with bot.py."""
    cfg = NET_LEVELS.get(level)
    if not cfg:
        return None
    if level in _agents:
        return _agents[level]
    if not _load_lock.acquire(blocking=wait):  # still loading at start-up: this move is bot.py's, the game never stalls
        return None
    try:
        return _load_agent(level, cfg)
    finally:
        _load_lock.release()


_targeters = {}


def target_agent(agent):
    """The network alone (greedy), for the targets a spell declares when cast: a second search there would double
    the Pro's thinking time."""
    if not hasattr(agent, 'budget'):  # NetAgent levels: already the network alone
        return agent
    if id(agent) not in _targeters:
        from arena import NetAgent
        _targeters[id(agent)] = NetAgent(agent.net, greedy=True, device=agent.device)
    return _targeters[id(agent)]


def _load_agent(level, cfg):
    if level in _agents:
        return _agents[level]
    try:
        sys.path.insert(0, os.path.join(ROOT, 'ai'))
        import torch
        from model import load
        dev = 'cuda' if torch.cuda.is_available() else 'cpu'
        if cfg['model'] not in _nets:
            net = load(os.path.join(MODELS_DIR, cfg['model']), dev)
            net.eval()
            _nets[cfg['model']] = net
            print(f"IA qui apprend chargée : {cfg['model']} ({dev})", flush=True)
        net = _nets[cfg['model']]
        if cfg.get('search'):
            from search import SearchAgent
            _agents[level] = SearchAgent(net, dev, **cfg['search'])
        else:
            from arena import NetAgent
            _agents[level] = NetAgent(net, greedy=False, temp=cfg['temp'], topk=cfg['topk'], prune=True, device=dev)
    except Exception:
        print('IA qui apprend indisponible (le niveau joue avec bot.py):', traceback.format_exc(), file=sys.stderr, flush=True)
        _agents[level] = None
    return _agents[level]


def snapshot(s):
    """A copy of the state the AI thread can read while the event loop goes on (like bot.py's own clones)."""
    c = AI.sclone(O({k: v for k, v in s.items() if k not in ('history', 'log')}), skip=('cd',))
    c.history, c.log = [], []
    return c


# The AI's next action, computed in the AI thread on a snapshot. A bug in the AI must never freeze the game: fall back
# to the safe move (let the spell resolve, pass, answer the prompt, end the turn).
# peek: only look (AI.next advances the AI's plan in mem, so a look uses a copy)
# The network picks among the legal actions; anything it has no answer for (or an action of it the engine refused)
# goes to bot.py at the same level, with a fresh memory (its queued plan would be stale after network moves).
def ai_next(r, s, peek=False):
    me = r.ai.seat
    try:
        a, net = None, learn_agent(r.ai.level, wait=False)
        if not peek:  # its mistakes can wander (a unit moved back and forth): past NET_TURN_CAP decisions in a turn, bot.py finishes it
            r.ai.net_n = r.ai.net_n + 1 if r.ai.net_turn == s.turn else 1
            r.ai.net_turn = s.turn
        if net and not r.ai.errors and (r.ai.net_n or 0) <= NET_TURN_CAP:
            try:
                key = (s.turn, s.rev, me)  # the server looks (peek) then acts on the same position: search once
                if r.ai.cache and r.ai.cache[0] == key:
                    a = loads(dumps(r.ai.cache[1]))
                else:
                    from actions import act_declared
                    a = act_declared(net, target_agent(net), s, me)  # targets shown as arrows while the spell waits on the stack
                    r.ai.cache = (key, a and loads(dumps(a)))
            except Exception:
                print('Learning AI error:', traceback.format_exc(), file=sys.stderr, flush=True)
        if a is not None:
            return a
        if net:  # the network had no move (past the turn cap...): bot.py's quick rule-based level, not its slow Pro search
            return AI.next(s, me, 'normal', O())
        return AI.next(s, me, r.ai.level, AI.sclone(r.ai.mem) if peek else r.ai.mem)
    except Exception:
        print('AI error:', traceback.format_exc(), file=sys.stderr, flush=True)
        r.ai.mem = O()
        return ai_fallback(r, s)


_ai_pool = concurrent.futures.ThreadPoolExecutor(1, 'ai')  # one thread: bot.py keeps module state (PLAN, caches)
# load the networks at start, off the AI thread: the pre-game moves (bot.py) never wait for torch + CUDA
threading.Thread(target=lambda: [learn_agent(k) for k in NET_LEVELS], daemon=True, name='ai-preload').start()


async def ai_think(r, peek=False):
    """(action, fresh): fresh is False when the state changed while the AI was thinking."""
    ver = r.ver
    a = await asyncio.get_running_loop().run_in_executor(_ai_pool, ai_next, r, snapshot(r.state), peek)
    return a, ver == r.ver and r.tag in rooms


def _units(s, me):
    return list(s.players[me].zones.base) + [c for b in s.bfs for c in b.units[me]]


# the simplest legal move: answer a prompt (decline / first choices), let the stack resolve, pass, end the turn
def ai_fallback(r, s=None):
    s, me = s or r.state, r.ai.seat
    top = s.chain[-1] if s.chain else None
    q = s.pending
    if q:
        if q.to != me:
            return None
        if q.kind == 'confirm':
            return O(type='resolve', yes=False)
        if q.kind == 'mode':
            return O(type='resolve', modes=[o.i for o in q.opts[:q.n]])
        if q.kind == 'bf':
            return O(type='resolve', bf=q.opts[0])
        if q.opt:
            iids = []
        elif q.kind == 'discard':
            iids = [c.iid for c in s.players[me].zones.hand[:q.n]]
        elif q.kind in ('sacrifice', 'buff'):
            iids = [c.iid for c in _units(s, me) if game.cd(s, c).type == 'Unit' and c.iid != q.exclude][:1]
        else:
            iids = list(q.opts or [])[:q.n]
        return O(type='resolve', iids=iids)
    if top:
        return (None if top.cb.seen else O(type='chainPass')) if top.cb.by != me else (O(type='chainResolve') if top.cb.seen else None)
    if s.showdown:
        return O(type='pass') if s.showdown.focus == me else None
    return O(type='endTurn') if s.active == me and s.stage == 'main' else None


# AI plays one action at a time with a pause so the animations stay readable. The action is chosen again when the
# pause ends: the human may have played in between (a reaction on the stack...), and a stale choice would skip it.
# a human in auto mode who has nothing to answer the AI's card with lets it resolve at once (no waiting on a click)
def auto_pass(r):
    s, h = r.state, other(r.ai.seat)
    top = s.chain[-1] if s.chain else None
    if not top or top.cb.by != r.ai.seat or top.cb.seen or s.pending or not truthy((s.auto or {}).get(h)) or game.canRespond(s, h):
        return False
    return not game.apply(s, O(type='chainPass', seat=h, p=h))


# r.timer: the AI's task for this room (look, pause, choose again, play), cancelled by clear_timer
def ai_tick(r):
    if not r.ai or r.timer or r.tag not in rooms:
        return
    r.timer = asyncio.ensure_future(ai_loop(r))


async def ai_loop(r):
    me = asyncio.current_task()
    try:
        while r.tag in rooms:
            if auto_pass(r):
                broadcast(r)
            first, fresh = await ai_think(r, True)
            if not fresh:
                continue
            if not first:
                return
            await asyncio.sleep((AI_DELAY.get(first.type) or 1000) * AI_SPEED / 1000)
            act, fresh = await ai_think(r)
            if not fresh:
                continue
            if not act:
                return
            err = game.apply(r.state, O(act, seat=r.ai.seat, p=r.ai.seat))
            if err:
                r.ai.mem.q = []
                AI.forget()  # replan from the current board (not the same refused choice again)
                r.ai.errors += 1
                if r.ai.errors > 6:  # keeps being refused: take the simplest legal move so the game never hangs
                    print('AI refused 7x:', jdump(act), err, file=sys.stderr, flush=True)
                    r.ai.errors, r.ai.mem = 0, O()
                    fb = ai_fallback(r)
                    if fb:
                        game.apply(r.state, O(fb, seat=r.ai.seat, p=r.ai.seat))
            else:
                r.ai.errors = 0
            broadcast(r)
    except asyncio.CancelledError:
        pass
    except Exception:
        print('AI loop error:', traceback.format_exc(), file=sys.stderr, flush=True)
    finally:
        if r.timer is me:
            r.timer = None


# ---------- http ----------
MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
        '.json': 'application/json'}


def lan_urls():
    try:
        ips = {i[4][0] for i in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)}
    except OSError:
        ips = set()
    return [f'http://{ip}:{PORT}' for ip in sorted(ips) if not ip.startswith('127.')]


@contextlib.asynccontextmanager
async def lifespan(_app):
    tour.load()
    task = asyncio.ensure_future(sweep())
    yield
    task.cancel()


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)


@app.exception_handler(Exception)
async def on_error(req, e):
    return jres(500, {'error': str(e)})


def with_extra(c):
    # nt: units a spell chooses; ab: activated abilities (text, cost, number of targets)
    x = {'nt': len([e for e in R.playFx(c) if e.kind == 'target'])} if c.get('type') == 'Spell' else {}
    ab = R.abilities(c)
    if ab:
        x['ab'] = [{k: v for k, v in (('text', a.text), ('e', a.cost.e), ('p', len(a.cost.p)), ('nt', len([e for e in a.fx if e.kind == 'target'])),
                                      ('kill', a.kill), ('xp', a.xp), ('other', a.other), ('disemp', a.disemp)) if v is not None} for a in ab]
    alt = R.altCost(c.get('text'))
    kx = {k: R.kwExtra(c.get('text'), k) for k in ('Equip', 'Empower')}
    if alt:
        x['altc'] = alt
    if any(kx.values()):
        x['kx'] = kx  # costs paid with cards: the client asks which ones
    return {**c, **x} if x else c


@app.get('/api/cards')
async def api_cards():
    return jres(200, [with_extra(c) for c in await load_cards(False)] + list(R.SYNTH_TOKENS))


@app.post('/api/cards/refresh')
async def api_refresh():
    return jres(200, {'count': len(await load_cards(True))})


@app.api_route('/api/info', methods=['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'])
async def api_info():
    return jres(200, {'lan': lan_urls()})


@app.get('/api/decks')
async def api_decks():
    return jres(200, read_decks())


@app.post('/api/decks')
async def api_deck_save(req: Request):
    d = await body(req)
    if not isinstance(d, dict) or not isinstance(d.get('name'), str) or not truthy(d.get('cards')):
        return jres(400, {'error': 'deck invalide'})
    # [Unique]: only one card with that name in the deck (main, champion and sideboard together)
    by_id = {c.get('id'): c for c in await load_cards()}
    per = {}
    for z in ('main', 'champion', 'side'):
        for x in d.cards.get(z) or []:
            c = by_id.get(x.get('id'))
            if c and '[Unique]' in (c.get('text') or ''):
                per[c.name] = per.get(c.name, 0) + (x.get('n') or 0)
    dup = next((n for n in per if per[n] > 1), None)
    if dup:
        return jres(400, {'error': f'[Unique] : une seule copie de {dup} par deck.'})
    decks = read_decks()
    if not truthy(d.get('id')):
        d.id = _b36(now()) + ''.join(random.choice('0123456789abcdefghijklmnopqrstuvwxyz') for _ in range(4))
    d.updated = now()
    i = next((k for k, x in enumerate(decks) if x.get('id') == d.id), -1)
    if i >= 0:
        decks[i] = d
    else:
        decks.append(d)
    write_decks(decks)
    return jres(200, d)


def _b36(n):
    s = ''
    while n:
        n, k = divmod(n, 36)
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[k] + s
    return s or '0'


@app.delete('/api/decks/{id_:path}')
async def api_deck_delete(id_: str):
    write_decks([d for d in read_decks() if d.get('id') != id_])
    return jres(200, {'ok': True})


@app.post('/api/room/create')
async def api_create(req: Request):
    a = await body(req)
    d1 = deck_by_id(a.deckId)
    if not d1:
        return jres(400, {'error': 'Choisissez un deck'})
    name = jstr(a.name)[:24] or 'Joueur 1'
    try:
        bo = float(a.bo)
    except (TypeError, ValueError):
        bo = 0
    r = make_room('ai' if a.mode == 'ai' else 'pvp', bo)
    r.state.seats.p1 = O(name=name)
    r.humanAuto = O(p1=a.auto is not False)
    r.decks.p1 = d1
    r.match.base.p1 = d1.cards
    key = new_key(r, 'p1')
    if r.mode == 'pvp':
        broadcast(r)
        return jres(200, {'tag': r.tag, 'seat': 'p1', 'key': key})
    d2 = deck_by_id(a.deckId2) or d1
    r.decks.p2 = d2
    r.match.base.p2 = d2.cards
    level = a.level if isinstance(a.level, str) and a.level in LEVELS else 'normal'
    r.ai = O(seat='p2', level=level, mem=O(), errors=0, net_turn=0, net_n=0)
    r.state.seats.p2 = O(name=LEVELS[level])
    await start_room(r)
    return jres(200, {'tag': r.tag, 'seat': 'p1', 'key': key})


@app.post('/api/room/join')
async def api_join(req: Request):
    a = await body(req)
    r = rooms.get(re.sub(r'^RIFT-', '', jstr(a.tag).strip().upper()))
    if not r or r.mode != 'pvp':
        return jres(404, {'error': 'Tag inconnu'})
    if r.state.phase == 'playing' or r.keys.get('p2'):
        return jres(409, {'error': 'La partie a déjà commencé'})
    d = deck_by_id(a.deckId)
    if not d:
        return jres(400, {'error': 'Choisissez un deck'})
    r.state.seats.p2 = O(name=jstr(a.name)[:24] or 'Joueur 2')
    r.humanAuto = O({**(r.humanAuto or {}), 'p2': a.auto is not False})
    r.decks.p2 = d
    r.match.base.p2 = d.cards
    key = new_key(r, 'p2')
    await start_room(r)
    return jres(200, {'tag': r.tag, 'seat': 'p2', 'key': key})


@app.post('/api/room/next')
async def api_next(req: Request):
    # a.main / a.side: the sideboarded deck (optional); the next game starts once every human is ready
    a = await body(req)
    r, seat = rooms.get(a.room) if isinstance(a.room, str) else None, a.seat
    if not r or seat not in ('p1', 'p2') or (r.ai and seat == r.ai.seat):
        return jres(404, {'error': 'Partie introuvable'})
    if not seat_ok(r, seat, a.key):
        return jres(403, {'error': 'Siège non autorisé'})
    if not r.state.winner:
        return jres(409, {'error': 'La partie n’est pas terminée'})
    over = r.match.wins.p1 * 2 > r.match.bo or r.match.wins.p2 * 2 > r.match.bo
    if truthy(a.deckId) or truthy(a.deckId2):
        if not over:
            return jres(409, {'error': 'Le match n’est pas terminé'})
        mine = truthy(a.deckId) and deck_by_id(a.deckId)
        theirs = truthy(a.deckId2) and r.ai and deck_by_id(a.deckId2)
        if truthy(a.deckId) and not mine:
            return jres(400, {'error': 'Deck introuvable'})
        if mine:
            r.decks[seat] = mine
            r.match.base[seat] = mine.cards
        if theirs:
            r.decks[r.ai.seat] = theirs
            r.match.base[r.ai.seat] = theirs.cards
    if truthy(a.main):
        side = a.side if truthy(a.side) else []
        if not valid_side(r.match.base[seat], a.main, side):
            return jres(400, {'error': 'Deck invalide : échangez carte pour carte entre le deck et le sideboard.'})
        r.decks[seat] = O(r.decks[seat], cards=O(r.decks[seat].cards, main=a.main, side=side))
    r.match.ready[seat] = True
    humans = [p for p in ('p1', 'p2') if not (r.ai and p == r.ai.seat)]
    if all(r.match.ready.get(p) for p in humans):
        await next_game(r)
    else:
        broadcast(r)
    return jres(200, {'ok': True})


# ---------- tournament (server/tournament.py): the human's matches are rooms against the AI ----------
@app.get('/api/tournament')
async def api_tour():
    return jres(200, {'tour': tour.view(tour.current())})


@app.post('/api/tournament/create')
async def api_tour_create(req: Request):
    a = await body(req)
    d = deck_by_id(a.deckId)
    if not d:
        return jres(400, {'error': 'Choisissez un deck'})
    pool = [O(id=x.id, name=x.name) for x in read_decks() if not x.get('personal') and x.get('cards') and x.cards.get('main')]
    if not pool:
        return jres(400, {'error': 'Aucun deck pour les adversaires'})
    try:
        size, bo = int(a.size), (3 if a.bo in (3, '3') else 1)
    except (TypeError, ValueError):
        return jres(400, {'error': 'Taille de tournoi invalide'})
    level = a.level if isinstance(a.level, str) and a.level in LEVELS else 'normal'
    try:
        T = tour.new(jstr(a.name)[:24] or 'Joueur 1', O(id=d.id, name=d.name), size, level, bo, pool)
    except ValueError as e:
        return jres(400, {'error': str(e)})
    return jres(200, {'tour': tour.view(T)})


@app.post('/api/tournament/play')
async def api_tour_play(req: Request):
    """The human's next match: its room (the same one again after a page reload), created when needed."""
    a = await body(req)
    T = tour.current()
    v = tour.view(T)
    if not v or not v['next']:
        return jres(409, {'error': 'Pas de match à jouer pour l’instant'})
    n = v['next']
    r = rooms.get(n['room']) if n['room'] else None
    if r and r.state.phase != 'ended' and not r.tourDone:
        return jres(200, {'tag': r.tag, 'seat': 'p1', 'key': r.keys['p1']})
    me, op = T['players'][0], T['players'][n['op']]
    d1, d2 = deck_by_id(me['deck']), deck_by_id(op['deck'])
    if not d1 or not d2:
        return jres(400, {'error': 'Deck du tournoi introuvable'})
    r = make_room('ai', T['bo'])
    r.tour = (T['id'], n['round'], n['match'])
    r.state.seats.p1 = O(name=me['name'])
    r.humanAuto = O(p1=a.auto is not False)
    r.decks.p1, r.decks.p2 = d1, d2
    r.match.base.p1, r.match.base.p2 = d1.cards, d2.cards
    key = new_key(r, 'p1')
    r.ai = O(seat='p2', level=T['level'], mem=O(), errors=0, net_turn=0, net_n=0)
    r.state.seats.p2 = O(name=f"{op['name']} ({op['deckName']})")
    tour.set_room(T['id'], n['round'], n['match'], r.tag)
    await start_room(r)
    return jres(200, {'tag': r.tag, 'seat': 'p1', 'key': key})


@app.post('/api/tournament/drop')
async def api_tour_drop():
    tour.drop()
    return jres(200, {'ok': True})


def _subscribe(req_params):
    r = rooms.get(req_params.get('room'))
    # without its key a seat only gets the spectator's view (no hand)
    seat = req_params.get('seat') or 'spec'
    if r and not seat_ok(r, seat, req_params.get('key')):
        seat = 'spec'
    return r, Client(seat, req_params.get('aihand') == '1')


def _join(r, c):
    r.clients.append(c)
    r.seen = now()
    broadcast(r)


def _leave(r, c):
    if c in r.clients:
        r.clients.remove(c)
    r.seen = now()
    if r.tag in rooms:
        broadcast(r)  # the opponent sees the disconnection


SSE_HEADERS = {'Cache-Control': 'no-cache', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no'}  # hosting proxies must not hold the stream back


@app.api_route('/api/events', methods=['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'])
async def api_events(req: Request):
    r, c = _subscribe(req.query_params)
    if not r:
        return Response('data: ' + jdump({'phase': 'none'}) + '\n\n', media_type='text/event-stream', headers=SSE_HEADERS)

    async def stream():
        _join(r, c)
        try:
            while True:
                try:
                    msg = await asyncio.wait_for(c.q.get(), 20)
                    yield 'data: ' + msg + '\n\n'
                except asyncio.TimeoutError:
                    yield ': ping\n\n'
        finally:
            _leave(r, c)
    return StreamingResponse(stream(), media_type='text/event-stream', headers=SSE_HEADERS)


@app.websocket('/api/ws')
async def api_ws(ws: WebSocket):
    """The same messages as /api/events, one JSON text frame each (push only: actions stay on POST /api/action)."""
    await ws.accept()
    r, c = _subscribe(ws.query_params)
    if not r:
        await ws.send_text(jdump({'phase': 'none'}))
        return await ws.close()
    _join(r, c)

    async def push():
        while True:
            await ws.send_text(await c.q.get())
    tasks = [asyncio.ensure_future(push()), asyncio.ensure_future(ws.receive())]
    try:
        while not tasks[0].done():
            done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            if tasks[1] in done:
                if tasks[1].exception() or tasks[1].result().get('type') == 'websocket.disconnect':
                    break
                tasks[1] = asyncio.ensure_future(ws.receive())
    finally:
        for t in tasks:
            t.cancel()
        _leave(r, c)


@app.post('/api/report')
async def api_report(req: Request):  # "Signaler un blocage": the exact state, to replay it
    a = await body(req)
    r = rooms.get(a.room) if isinstance(a.room, str) else None
    if not r:
        return jres(404, {'error': 'Partie introuvable'})
    state = {k: v for k, v in r.state.items() if k != 'history'}
    dir_r = os.path.join(ROOT, 'reports')
    os.makedirs(dir_r, exist_ok=True)
    t = datetime.now(timezone.utc)
    file = re.sub(r'[:.]', '-', t.strftime('%Y-%m-%dT%H:%M:%S.') + f'{t.microsecond // 1000:03d}Z') + '.json'
    rep = {'note': jstr(a.note)[:2000], 'seat': a.seat, 'ai': r.ai and {'seat': r.ai.seat, 'level': r.ai.level}, 'match': r.match,
           'decks': {k: d and d.get('name') for k, d in r.decks.items()}, 'state': state}
    with open(os.path.join(dir_r, file), 'w', encoding='utf-8') as f:
        f.write(jdump(rep, indent=1))
    print('Rapport de blocage enregistré : reports/' + file, flush=True)
    return jres(200, {'file': 'reports/' + file})


@app.post('/api/action')
async def api_action(req: Request):
    a = await body(req)
    r = rooms.get(a.room) if isinstance(a.room, str) else None
    if not r:
        return jres(404, {'error': 'Partie introuvable'})
    if a.type == 'start':
        return jres(400, {'error': 'action interdite'})
    if r.ai and a.seat == r.ai.seat:
        return jres(403, {'error': 'siège IA'})
    if not seat_ok(r, a.seat, a.key):
        return jres(403, {'error': 'Siège non autorisé'})
    if r.mode == 'pvp':
        a.p = a.seat  # against a human, a player only ever acts for their own seat
        if a.type == 'endTurn' and r.state.active != a.seat:  # the engine does not check it (sandbox): never end the opponent's turn
            return jres(400, {'error': 'Ce n’est pas votre tour.'})
        # undo: only your own last action, never a move the opponent made since
        if a.type == 'undo':
            h = r.state.history or []
            last = loads(h[-1]).get('_by') if h else 0
            if last != a.seat:
                return jres(400, {'error': 'Contre un joueur, on ne peut annuler que sa propre dernière action.'})
            a.mine = False
    if a.type == 'quit' and r.tour and not r.tourDone:  # leaving a tournament match: it is lost
        r.tourDone = True
        tour.human_result(*r.tour, r.match.wins.p1, max(r.match.wins.p2, r.match.bo // 2 + 1))
    err = game.apply(r.state, a)
    if err:
        return jres(400, {'error': err})
    if r.ai and a.type == 'undo':
        clear_timer(r)
        r.ai.mem = O()
    broadcast(r)
    ai_tick(r)
    if a.type == 'quit':
        def drop():
            clear_timer(r)
            rooms.pop(r.tag, None)
        asyncio.get_running_loop().call_later(5, drop)
    return jres(200, {'ok': True})


# static files
@app.api_route('/{p:path}', methods=['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'])
async def static(p: str):
    f = os.path.normpath(os.path.join(PUB, 'index.html' if p in ('', '/') else p.lstrip('/')))
    if not f.startswith(PUB):
        return Response(status_code=403)
    if not os.path.isfile(f):
        return Response('404', status_code=404)
    with open(f, 'rb') as fh:
        return Response(fh.read(), media_type=MIME.get(os.path.splitext(f)[1], 'application/octet-stream'))
