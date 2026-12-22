"""Port of rules.js: keyword parsing, card effect parsing, rune payment, combat damage assignment.
The hand-written tables (CARD_FX, TRIG_FX, CHAMP_FX, BF_FX, LEGEND_FX, LEGEND_AB, AB_FLAGS, DEPLOY_FX, BANNED, SYNTH_TOKENS)
are read from data/rules_tables.json, exported from rules.js by engine/tools/export_rules.js."""
import json
import os
import re

from .jsobj import O, jre, js_split, js_replace, jsort, truthy, S

_HERE = os.path.dirname(__file__)
with open(os.path.join(_HERE, 'data', 'rules_tables.json'), encoding='utf-8') as _f:
    _T = json.load(_f, object_hook=O)

CARD_FX = _T.CARD_FX
TRIG_FX = _T.TRIG_FX
CHAMP_FX = _T.CHAMP_FX
BF_FX = _T.BF_FX
LEGEND_FX = _T.LEGEND_FX
LEGEND_AB = _T.LEGEND_AB
AB_FLAGS = _T.AB_FLAGS
DEPLOY_FX = _T.DEPLOY_FX
BANNED = _T.BANNED
SYNTH_TOKENS = _T.SYNTH_TOKENS
DATA_FIX = _T.DATA_FIX

PAREN = jre(r'\([^)]*\)', 'g')


def nopar(t):
    return PAREN.sub('', t)


def test(src, s, flags=''):
    return jre(src, flags).search(s) is not None


def ex(src, s, flags=''):
    return jre(src, flags).search(s)


# ---- keywords ----
_kw_cache = {}


def timing(t, k):
    head = jre(r'^(?:\s*\[[^\]]+\](?:\s*—)?\s*(?::rb_\w+:)*)*').match(nopar(t)).group(0)
    return test(r'\[' + k + r'\](?!\s*\[(?:>|&gt;)\])', head) or (k == 'Reaction' and test(r'\[Quick-Draw\]', head))


KW_AURA_SRC = r"(^|[.!\])]\s*)(?:While I'm at a battlefield, )?(Your other units here|Other friendly units here|Other friendly units|Friendly units here|Friendly units|Your units here|Your token units|Units here|Your ([A-Z][\w']*?)s(?: each)?) have ((?:\[[^\]]+\]|,|\s|and)+)(?:\.|$)"
KW_AURA = jre(KW_AURA_SRC, 'gi')
_kw_aura_cache = {}


def kwAuras(text):
    t = nopar(text or '')
    if t in _kw_aura_cache:
        return _kw_aura_cache[t]
    out = []
    for m in KW_AURA.finditer(t):
        who = m.group(2).lower()
        m3 = m.group(3)
        out.append(O(kw=kw(m.group(4)), notSelf=bool(re.search('other', who)), here=bool(re.search('here', who)),
                     tag=m3 if m3 and not test(r'^(unit|token unit)$', m3, 'i') else None, token=bool(re.search('token', who)),
                     any=who == 'units here', atBf=test(r"^While I'm at a battlefield", jre(r'^[.!\]\s]+').sub('', m.group(0), count=1), 'i')))
    _kw_aura_cache[t] = out
    return out


def kw(text):
    t = text or ''
    r = _kw_cache.get(t)
    if r is not None:
        return r
    u = jre(r'\[(?:Empowered|Level \d+)\]\s*\[(?:>|&gt;)\][^.]*\.?', 'g').sub('', t)
    u = js_replace(jre(r'(^|[.!\]]\s*)(?:While|If|When|As long as)\b[^.]*(?:\.|$)', 'gi'), u, '$1')
    u = js_replace(KW_AURA, u, '$1')

    def n(src, flags=''):
        m = jre(src, flags).search(u)
        return (int(m.group(1)) if m.group(1) else 1) if m else 0
    k = O(
        assault=n(r'\[Assault(?: (\d+))?\]'), shield=n(r'\[Shield(?: (\d+))?\]'),
        tank=test(r'\[Tank\]', u), ganking=test(r'\[Ganking\]|^\s*Ganking\b', u), deploy=test(r'^\s*\[Deploy\]', t), accelerate=test(r'\[Accelerate\]', t),
        onPlayDraw=n(r'When you play me, draw (\d+)', 'i'),
        ambush=test(r'\[Ambush\]|can be played to a battlefield', t, 'i'),
        toEnemyBf=test(r'can be played to a battlefield where there are enemy units|play me to an occupied enemy battlefield', t, 'i'),
        toOpenBf=test(r'play me to an open battlefield', t, 'i'),
        temporary=test(r'\[Temporary\]', t) and not test(r'Give (?:a|it|that)[^.]*\[Temporary\]', t, 'i'),
        hunt=n(r'\[Hunt(?: (\d+))?\]'),
        deathDraw=n(r'\[Deathknell\]\s*\[(?:>|&gt;)\]\s*Draw (\d+)\.'),
        backline=test(r'\[Backline\]', u), disarm=n(r'\[Disarm(?: (\d+))?\]'), deflect=n(r'\[Deflect(?: (\d+))?\]'),
        weaponmaster=test(r'\[Weaponmaster\]', t),
        hidden=test(r'^\s*(?:\[[^\]]+\](?:\s*\d+)?\s*(?:\([^)]*\))?\s*)*\[Hidden\]|(^|\n)Hidden \(', t),
        quickDraw=test(r'^[^.]*\[Quick-Draw\]', t) and not test(r'has \[Quick-Draw\]', t), equip=test(r'\[Equip\]', t),
        reaction=timing(t, 'Reaction'), action=timing(t, 'Action'),
    )
    _kw_cache[t] = k
    return k


# ---- play effects ----
UNIT = r"(a|an|any|an enemy|a friendly|another friendly|another) unit( at a battlefield| at a base| in a base| here)?(?: with (\d+) :rb_might: or less)?"
TARGETED = [
    ('dmg', jre(r'\bdeal (\d+) to ' + UNIT, 'gi')),
    ('kill', jre(r'\bkill ()' + UNIT, 'gi')),
    ('stun', jre(r'\bstun ()' + UNIT, 'gi')),
    ('might', jre(r'\bgive ' + UNIT + r' ([+-]\d+) :rb_might: this turn', 'gi')),
    ('ready', jre(r'\bready ()' + UNIT, 'gi')),
    ('hand', jre(r'\breturn ()' + UNIT + r" to (?:its|their) owners?'?s?'? hands?", 'gi')),
    ('recall', jre(r'\brecall ()' + UNIT, 'gi')),
]
FROM_HAND = jre(r'^\s*If you played this from your hand,\s*', 'i')
NUM = {'a': 1, 'an': 1, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5}
_fx_cache = {}


def _int(x):
    try:
        return int(x)
    except (TypeError, ValueError):
        return 0


def playFx(card, ctx=None):
    ctx = ctx or {}
    name = card.get('name')
    if name is not None and S(name) in CARD_FX:
        return [_with_at(e, i) for i, e in enumerate(CARD_FX[S(name)])]
    text = card.get('text') or ''
    lv = jre(r'\[Level (\d+)\]', 'i').search(text)
    xp = ctx.get('xp') or 0
    key = S(card.get('type')) + '|' + text + '|' + ('1' if ctx.get('legion') else '0') + '|' + ('1' if lv and xp >= int(lv.group(1)) else '0') + '|' + ('1' if ctx.get('hand') else '0')
    if key in _fx_cache:
        return _fx_cache[key]
    raw = jre(r'\[(Repeat|Flow|Equip|Empower|Deflect|Hidden|Action|Reaction|Accelerate|Ambush|Quick-Draw|Weaponmaster|Deploy|Ganking|Tank|Backline)\](\s*—)?\s*(:rb_(energy_\d+|rune_\w+):)*', 'gi').sub(' ', nopar(text))
    risky = jre(r'\bif\b|\bmay\b|choose (one|two|three)|additional cost|for each|instead|unless|\bor\b(?! less)|\bto (give|deal|draw|play|ready|move|channel|buff|stun|kill|return|gain)\b', 'i')
    sentences = []
    for x in js_split(jre(r'(?<=[.!])\s*'), raw):
        if test(r'^(They|It|Then|We)\b', x) and not test(r'^Then,? if\b', x, 'i') and sentences:
            sentences[-1] += ' ' + x
        else:
            sentences.append(x)

    def keep(x):
        l = jre(r'^\s*(?:\[[^\]]*\]\s*)*\[Level (\d+)\]', 'i').search(x)
        if l and xp < int(l.group(1)):
            return False
        if test(r'^\s*(?:\[[^\]]*\]\s*)*\[Legion\]', x, 'i') and not ctx.get('legion'):
            return False
        if FROM_HAND.search(x) and not ctx.get('hand'):
            return False
        return True
    sentences = [FROM_HAND.sub('', x, count=1) for x in sentences if keep(x)]
    fx = []
    if card.get('type') != 'Spell':
        if test(r'(^|[.\]]\s*)\[Vision\]', nopar(text)):
            fx.append(O(kind='predict', n=1, who='self', at=-1))
        sentences = [jre(r'^[^,]*,').sub('', x, count=1) for x in sentences if test(r'^\s*(\[[^\]]*\]\s*(—\s*)?)*When you play (me|this),', x, 'i')]

    def optx(x):
        y = js_replace(jre(r'^(\s*(?:then,?\s*)?)you may ', 'i'), x, '$1OPTX ', False)
        return y if y != x and not risky.search(y) else x
    sentences = [optx(x) for x in sentences]
    t = ' '.join(x for x in sentences if not risky.search(x))
    t = js_replace(jre(r'\[(Buff|Stun|Predict|Burn|Recall|Ready|Add)\]', 'gi'), t, lambda m, w: w.lower())
    t = jre(r'\[[^\]]*\]', 'g').sub(' ', t)

    def choose(m, who, where, mx, verb):
        where = '' if where is None else where
        return f"{verb} {who} unit{where}{f' with {mx} :rb_might: or less' if mx else ''}"
    t = js_replace(jre(r'choose ' + UNIT + r'\.\s*(deal \d+ to|stun|kill|ready|return|recall|give) it\b', 'gi'), t, choose)

    def add(idx, e):
        fx.append(O(e, at=idx))
    for m in jre(r'choose a player\. They discard (\d+)|(?:each |an )?opponents? (?:must )?discards? (\d+)|an opponent reveals their hand|they reveal their hand|each opponent must kill one of their units|\bdiscard (\d+)|\bdraw (\d+)(?! for each)', 'gi').finditer(t):
        s = m.group(0).lower()
        if m.group(1) or m.group(2):
            add(m.start(), O(kind='discard', n=int(m.group(1) or m.group(2)), who='opp'))
        elif 'reveal' in s:
            add(m.start(), O(kind='reveal', who='opp'))
        elif 'kill one' in s:
            add(m.start(), O(kind='sacrifice', n=1, who='opp'))
        elif m.group(3):
            add(m.start(), O(kind='discard', n=int(m.group(3)), who='self'))
        elif m.group(4):
            add(m.start(), O(kind='draw', n=int(m.group(4)), who='self'))
    m = ex(r'\bcounter a spell\.', t, 'i')
    if m:
        add(m.start(), O(kind='counter', who='self'))
    m = ex(r'\bbuff (another|a) friendly unit|\bbuff me\b', t, 'i')
    if m:
        add(m.start(), O(kind='buff', who='self', other=test('another', m.group(0), 'i'), me=test('buff me', m.group(0), 'i')))
    for tk in tokensIn(t):
        mm = jre(re.escape(tk.name), 'i').search(t)
        add(mm.start() if mm else -1, tk)
    for op, rx in TARGETED:
        for m in rx.finditer(t):
            g = m.groups()
            who = (g[0] if op == 'might' else g[1]).lower()
            where = ((g[1] if op == 'might' else g[2]) or '').strip()
            mx = g[2] if op == 'might' else g[3]
            if op == 'kill' and test(r'\bkill all\b', t[max(0, m.start() - 1):m.start() + 9], 'i'):
                continue
            e = O(kind='target', who='self', op=op, n=int(g[0]) if op == 'dmg' else int(g[3]) if op == 'might' else 0,
                  side='enemy' if 'enemy' in who else 'friendly' if 'friendly' in who else 'any', notSelf='another' in who,
                  where='bf' if 'battlefield' in where else 'base' if 'base' in where else 'here' if 'here' in where else 'any', max=int(mx) if mx else None)
            if op == 'might' and test(r'^,? to a minimum of 1\b', t[m.end():], 'i'):
                e.min = 1
            add(m.start(), e)
    m = ex(r'\bkill an? (enemy )?gear\b', t, 'i')
    if m:
        add(m.start(), O(kind='target', who='self', op='kill', gear=True, side='enemy' if m.group(1) else 'any', where='any'))
    m = ex(r'\bkill all units\b', t, 'i')
    if m:
        add(m.start(), O(kind='wipe', who='self'))
    m = ex(r'\bdeal (\d+) to all enemy units at a battlefield\b', t, 'i')
    if m:
        add(m.start(), O(kind='aoe', n=int(m.group(1)), who='self'))
    m = ex(r'\bgive friendly units ([+-]\d+) :rb_might: this turn', t, 'i')
    if m:
        add(m.start(), O(kind='allMight', n=int(m.group(1)), who='self'))
    m = ex(r'\bgive your other units( here)? ([+-]\d+) :rb_might: this turn', t, 'i')
    if m:
        add(m.start(), O(kind='allMight', n=int(m.group(2)), who='self', notSelf=True, here=bool(m.group(1))))
    m = ex(r'\bgive enemy units( here)? ([+-−–]\d+) :rb_might: this turn(,? to a minimum of 1)?', t, 'i')
    if m:
        add(m.start(), O(kind='allMight', n=-abs(int(re.sub('[−–]', '-', m.group(2), count=1))), who='self', enemy=True, here=bool(m.group(1)), min=1 if m.group(3) else None))
    m = ex(r'\bdeal (\d+) to (?:each of )?up to (\w+) (enemy |friendly )?units?( at a battlefield| here| at the same location)?', t, 'i')
    if m:
        k = NUM.get(m.group(2).lower()) or _int(m.group(2)) or 1
        g3, g4 = m.group(3) or '', m.group(4) or ''
        for i in range(k):
            add(m.start() + i / 10 if i else m.start(), O(kind='target', who='self', op='dmg', n=int(m.group(1)), side='enemy' if test('enemy', g3, 'i') else 'friendly' if test('friendly', g3, 'i') else 'any',
                                    where='bf' if 'battlefield' in g4 else 'here' if 'here' in g4 else 'any', max=None, opt=True, distinct=True, sameLoc='same location' in g4))
    m = ex(r"\breturn all units with (\d+) :rb_might: or less to their owners'? hands", t, 'i')
    if m:
        add(m.start(), O(kind='massBounce', max=int(m.group(1)), who='self'))
    m = ex(r"\breturn another friendly unit and an enemy unit to their owners'? hands", t, 'i')
    if m:
        add(m.start(), O(kind='target', who='self', op='hand', n=0, side='friendly', notSelf=True, where='any', max=None))
        add(m.start() + 0.5, O(kind='target', who='self', op='hand', n=0, side='enemy', where='any', max=None))
    m = ex(r'\bchoose an enemy unit( at a battlefield)?\.\s*We deal damage equal to our Mights to each other', t, 'i')
    if m:
        add(m.start(), O(kind='target', who='self', op='duelSelf', n=0, side='enemy', where='bf' if m.group(1) else 'any', max=None))
    m = ex(r'\bmove (?:a|an enemy) unit from a battlefield to its base', t, 'i')
    if m:
        add(m.start(), O(kind='target', who='self', op='recall', n=0, side='enemy' if 'enemy' in m.group(0) else 'any', where='bf', max=None))
    m = ex(r"\b[Rr]eady (?:another )?friendly ([A-Z][\w']+?)s?\b(?! unit)", t)
    if m and not test(r'^(unit|legend|gear|rune)', m.group(1), 'i'):
        add(m.start(), O(kind='target', who='self', op='ready', n=0, side='friendly', notSelf='another' in m.group(0), tag=m.group(1), where='any', max=None))
    m = ex(r'\bready a friendly legend\b', t, 'i')
    if m:
        add(m.start(), O(kind='readyLegend', who='self'))
    m = ex(r'\b(ready|buff) me\b', t, 'i')
    if m and m.group(1).lower() == 'ready':
        add(m.start(), O(kind='target', who='self', op='ready', n=0, side='friendly', self=True, where='any', max=None))
    m = ex(r'\bgive me ([+-]\d+) :rb_might: this turn', t, 'i')
    if m:
        add(m.start(), O(kind='target', who='self', op='might', n=int(m.group(1)), side='friendly', self=True, where='any', max=None))
    m = ex(r'\badd ((?::rb_(?:energy_\d+|rune_\w+):)+)', t, 'i')
    if m:
        add(m.start(), O(kind='add', who='self', cost=parseCost(m.group(1))))
    m = ex(r'\bchannel (\d+) runes?( exhausted)?', t, 'i')
    if m:
        add(m.start(), O(kind='channel', n=int(m.group(1)), ex=bool(m.group(2)), who='self'))
    m = ex(r'\bgain (\d+) xp\b', t, 'i')
    if m:
        add(m.start(), O(kind='xp', n=int(m.group(1)), who='self'))
    m = ex(r'\bpredict(?: (\d+))?', t, 'i')
    if m:
        add(m.start(), O(kind='predict', n=int(m.group(1) or 1), who='self'))
    m = ex(r'\b(?:you )?score (\d+) points?', t, 'i')
    if m:
        add(m.start(), O(kind='scorePt', n=int(m.group(1)), who='self'))
    m = ex(r'\bdeal (\d+|damage equal to my Might) to all enemy units here', t, 'i')
    if m:
        add(m.start(), O(kind='aoeEnemyHere', n=int(m.group(1)) if test(r'\d', m.group(1)) else 'srcMight', who='self'))
    m = ex(r'\bdeal damage equal to my Might to an enemy unit( here| at a battlefield| in a base)?', t, 'i')
    if m:
        g1 = m.group(1) or ''
        add(m.start(), O(kind='target', who='self', op='dmg', n='srcMight', side='enemy', where='here' if 'here' in g1 else 'bf' if 'battlefield' in g1 else 'base' if 'base' in g1 else 'any', max=None))
    m = ex(r'\bburn (\d+)', t, 'i')
    if m:
        add(m.start(), O(kind='burn', n=int(m.group(1)), who='self'))
    for e in fx:
        before = t[:int(max(0, e.at))]
        if before.rfind('OPTX') > before.rfind('.'):
            e.opt = True
    jsort(fx, lambda a, b: a.at - b.at)
    rep = ex(r'^\s*Do this (\d+|two|three|four|five|six) times:', nopar(text), 'i')  # Falling Star, Icathian Rain: the whole effect again
    if rep and fx:
        n = int(rep.group(1)) if rep.group(1).isdigit() else NUM.get(rep.group(1).lower(), 1)
        fx = [O(e, at=e.at + k * 1000) for k in range(n) for e in fx]
    _fx_cache[key] = fx
    return fx


def _with_at(e, i):
    o = O(who='self')
    o.update(e)
    o.at = i
    return o


# ---- triggered abilities ----
TRIGGER = {
    'attack': jre(r'When I attack(?: or defend)?,\s*', 'i'), 'defend': jre(r'When I (?:attack or )?defend,\s*', 'i'), 'conquer': jre(r'When I conquer,\s*', 'i'),
    'hold': jre(r'When I hold,\s*', 'i'), 'empowered': jre(r'When I become \[Empowered\],\s*', 'i'), 'combatEnd': jre(r'When a combat that I was in ends,\s*', 'i'), 'move': jre(r'When I move(?: to a battlefield)?,\s*', 'i'),
    'winCombat': jre(r'When I win a combat,\s*', 'i'), 'playSpell': jre(r'When you play a spell,\s*', 'i'), 'playUnit': jre(r'When you play (?:a|another) unit,\s*', 'i'), 'playGear': jre(r'When you play a gear,\s*', 'i'),
    'stunEnemy': jre(r'When you stun an enemy unit,\s*', 'i'), 'recycle': jre(r'When you recycle one or more cards,\s*', 'i'), 'allyDies': jre(r'When (?:another|a) friendly unit dies,\s*', 'i'),
    'deathknell': jre(r'\[Deathknell\]\s*(?:—|\[(?:>|&gt;)\])?\s*', 'i'),
}


def triggerFx(card, ev):
    nm = S(card.get('name'))
    hand = TRIG_FX.get(nm) or CHAMP_FX.get(nm)
    if hand:
        return [O(e) for e in (hand.get(ev) or [])]
    t = nopar(card.get('text') or '')
    rx = TRIGGER.get(ev)
    m = rx.search(t) if rx else None
    if not m:
        return []
    gate = jre(r'\[(Empowered|Level (\d+))\]\s*\[(?:>|&gt;)\]\s*$').search(t[:m.start()])
    if gate:
        return [O(e, needLv=int(gate.group(2))) if gate.group(2) else O(e, needEmp=True) for e in triggerBody(card, t, m, ev)]
    return triggerBody(card, t, m, ev)


def triggerBody(card, t, m, ev):
    rest = js_split(jre(r'(?<=[.!])\s+'), t[m.end():])
    body = rest[0]
    for x in rest[1:]:
        if test(r'^(Then|It|They)\b', x) and not test(r'^Then,? if\b', x, 'i'):
            body += ' ' + x
        else:
            break
    return playFx(O(type='Spell', name=S(card.get('name')) + '#' + ev, text=body))


def entersReady(card):
    return test(r'(^|[.\]]\s*)I enter ready', nopar(card.get('text') or ''))


def domOf(d):
    return [x for x in ((d and d.get('domain')) or []) if x != 'Colorless']


# ---- costs ----
RUNE_DOM = {'fury': 'Fury', 'calm': 'Calm', 'mind': 'Mind', 'body': 'Body', 'chaos': 'Chaos', 'order': 'Order'}


def parseCost(s):
    e, p = 0, []
    for m in jre(r':rb_(?:energy_(\d+)|rune_(\w+)):', 'g').finditer(s or ''):
        if m.group(1):
            e += int(m.group(1))
        else:
            p.append([RUNE_DOM[m.group(2)]] if m.group(2) in RUNE_DOM else None)
    return O(e=e, p=p)


def repeatCosts(text):
    m = jre(r'\[Repeat\]\s*(?:—\s*)?((?::rb_(?:energy_\d+|rune_\w+):|\s*\/\s*)+)').search(text or '')
    return [parseCost(x) for x in (y.strip() for y in m.group(1).split('/')) if x] if m else []


def addOnly(text):
    """what an added resource may pay for ("only to play spells"), or None"""
    t = text or ''
    for rx, k in ((r'only to play spells', 'spell'), (r'only to play units or gear', 'ug'), (r'only to play gear', 'gear'), (r'only to play units', 'unit')):
        if test(rx, t, 'i'):
            return k
    return None


PETS = ['Bird', 'Cat', 'Dog', 'Poro']


def kwExtra(text, k):
    """the part of an [Equip] / [Empower] cost that is not runes, or None"""
    m = jre(r'\[' + k + r'\]\s*—\s*([^(]*)\(').search(text or '')
    if not m:
        return None
    t = m.group(1)
    x = O()
    if ':rb_exhaust:' in t:
        x.ex = True
    if test(r'kill a friendly unit', t, 'i'):
        x.kill = True
    if test(r'discard a spell', t, 'i'):
        x.disc = 'Spell'
    elif test(r'discard 1', t, 'i'):
        x.disc = 'any'
    for key, rx in (('rec', r'recycle (\d+)'), ('xp', r'spend (\d+) XP')):
        n = ex(rx, t, 'i')
        if n:
            x[key] = int(n.group(1))
    if test(r' or exhaust a friendly unit', t, 'i'):
        x.orEx = True
    o = ex(r'^((?::rb_\w+:)+) or ((?::rb_\w+:)+)', t.strip())
    if o:
        x['or'] = parseCost(o.group(2))
    return x if len(x) else None


def kwCost(text, k):
    m = jre(r'\[' + k + r'\]\s*(?:—\s*)?((?::rb_(?:energy_\d+|rune_\w+):)+)').search(text or '')
    return parseCost(m.group(1)) if m else None


def cardCost(d, accel=False):
    doms = domOf(d)
    P = doms if doms else None
    return O(e=(d.get('energy') or 0) + (1 if accel else 0), p=[P for _ in range((d.get('power') or 0) + (1 if accel else 0))])


def sumCost(*cs):
    out = O(e=0, p=[])
    for c in cs:
        if c:
            out = O(e=out.e + c.e, p=out.p + c.p)
    return out


def planCost(runes, pool, cost):
    def ok(st, dom):
        return not st or dom == 'any' or dom in st
    usedP, rc = [], []
    req = jsort(list(cost.p), lambda a, b: (len(a) if a else 9) - (len(b) if b else 9))
    for st in req:
        pp = pool.p if pool else []
        i = next((k for k, d in enumerate(pp) if k not in usedP and ok(st, d)), -1)
        if i >= 0:
            usedP.append(i)
            continue
        cand = jsort([r for r in runes if r.iid not in rc and ok(st, r.dom)], lambda a, b: (1 if b.ex else 0) - (1 if a.ex else 0))
        if not cand:
            return None
        rc.append(cand[0].iid)
    needE = cost.e
    usedE = min(pool.e if pool else 0, needE)
    needE -= usedE
    left = [r for r in runes if not r.ex]
    if len(left) < needE:
        return None
    cnt = {}
    for r in left:
        cnt[r.dom] = cnt.get(r.dom, 0) + 1
    jsort(left, lambda a, b: ((b.iid in rc) - (a.iid in rc)) or (cnt[b.dom] - cnt[a.dom]))
    return O(ex=[r.iid for r in left[:needE]], rc=rc, usedE=usedE, usedP=usedP)


def planPay(runes, card, extraE=0, extraP=0):
    doms = domOf(card)
    c = cardCost(card)
    c.e += extraE
    for _ in range(extraP):
        c.p.append(doms if doms else None)
    return planCost(runes, None, c)


# ---- combat ----
def lethal(u, hp):
    return max(1, hp(u))


def assign(dmg, units, hp, ord_):
    def rank(u):
        return 0 if u.tank else 2 if u.backline else 1

    def at(u):
        iid = u.c and u.c.get('iid')
        o = ord_ or []
        return o.index(iid) if iid in o else 1e3
    order = jsort(list(units), lambda a, b: (rank(a) - rank(b)) or (at(a) - at(b)) or ((lethal(a, hp) - a.dmg) - (lethal(b, hp) - b.dmg)))
    for u in order:
        if dmg <= 0:
            break
        need = lethal(u, hp) - u.dmg
        if need <= 0:
            continue
        give = min(dmg, need)
        u.dmg += give
        dmg -= give


def combat(A, D, hpA, hpD, ordA=None, ordD=None):
    dA = sum(hpA(u) for u in A if not u.stun)
    dD = sum(hpD(u) for u in D if not u.stun)
    assign(dA, D, hpD, ordA)
    assign(dD, A, hpA, ordD)
    return O(deadA=[u for u in A if u.dmg >= lethal(u, hpA)], deadD=[u for u in D if u.dmg >= lethal(u, hpD)])


# ---- tokens ----
def tokensIn(text):
    out = []
    for m in jre(r'\bplays? (a|an|one|two|three|four|five|\d+) (ready )?(?:\d+ :rb_might: )?(Recruit|Mech|Sand Soldier|Bird|Sprite|Gold|Bomb|Tentacle|Shadow Clone) (?:unit|gear) tokens?((?: with +\S*(?: and +\[\S*)*)?)( exhausted)?( (?:to|into|in|at) your base| here| to a battlefield| to a single battlefield| there)?', 'gi').finditer(text or ''):
        loc = (m.group(6) or '').strip()
        if re.search('battlefield|there', loc):
            continue
        name = jre(r'\b\w', 'g').sub(lambda x: x.group(0).upper(), m.group(3).lower())
        out.append(O(kind='token', who='self', name=name, n=NUM.get(m.group(1).lower()) or _int(m.group(1)) or 1, ready=bool(m.group(2)), ex=bool(m.group(5)), here=loc == 'here'))
    return out


def deathTokens(text):
    m = jre(r'\[Deathknell\][^A-Za-z]*([^.]*\.)').search(text or '')
    return tokensIn(m.group(1)) if m and not test(r'\bif\b|\bmay\b', m.group(1), 'i') else []


# ---- activated abilities ----
_abil_cache = {}


def abilities(card):
    text = card.get('text') or ''
    if text in _abil_cache:
        return _abil_cache[text]
    out = []
    t = jre(r'\s+', 'g').sub(' ', nopar(text))
    nm = S(card.get('name')) if card.get('name') is not None else ''
    rx = jre(r'((?:\[[^\]]*\](?:\[(?:>|&gt;)\])?\s*(?:—\s*)?)*)((?:[^.:\]]|:rb_\w+:)*?:rb_exhaust:)\s*:\s*((?:\[(?:Reaction|Action)\][^—]*—\s*)?)([^.]*\.(?:\s*(?:Then|It)\b[^.]*\.)*)', 'g')
    for m in rx.finditer(t):
        head, costTxt, effect = m.group(1) + m.group(3), m.group(2), m.group(4).strip()
        if '[Empowered]' in m.group(1):
            continue
        lv = jre(r'\[Level (\d+)\]').search(m.group(1))
        xpm = jre(r'Spend (\d+) XP', 'i').search(costTxt)
        out.append(O(i=len(out), text=effect, cost=parseCost(costTxt), fx=playFx(O(type='Spell', name=nm + '@' + str(len(out)), text=effect)),
                     kill=test('Kill this', costTxt, 'i'), xp=int(xpm.group(1)) if xpm else 0,
                     other=test(r'Recycle|Discard|Exhaust (?:a|an|another)|Banish|Disempower|Return', costTxt, 'i'), payOther='discard1' if test(r'^Discard 1,', costTxt.strip(), 'i') else None,
                     reaction='[Reaction]' in head, action='[Action]' in head, level=int(lv.group(1)) if lv else 0))
    rx2 = jre(r'(?:^|[.\]—]\s*)((?:Recycle \d+ from your trash|Kill this|Discard \d+|Spend \d+ XP|:rb_(?:energy_\d+|rune_\w+):)(?:,?\s*(?:Recycle \d+ from your trash|Kill this|Discard \d+|Spend \d+ XP|:rb_(?:energy_\d+|rune_\w+):))*)\s*:\s+((?:\[(?:Reaction|Action)\]\s*—\s*)?)([^.]*\.(?:\s*(?:Then|It)\b[^.]*\.)*)', 'g')
    for m in rx2.finditer(t):
        costTxt, effect = m.group(1), m.group(3).strip()
        xpm = jre(r'Spend (\d+) XP', 'i').search(costTxt)
        out.append(O(i=len(out), text=effect, cost=parseCost(costTxt), fx=playFx(O(type='Spell', name=nm + '@' + str(len(out)), text=effect)), noEx=True,
                     kill=test('Kill this', costTxt, 'i'), xp=int(xpm.group(1)) if xpm else 0, other=test('Recycle|Discard', costTxt, 'i'),
                     payOther='recycle1' if test('Recycle 1', costTxt, 'i') else 'discard1' if test('Discard 1', costTxt, 'i') else None,
                     reaction='[Reaction]' in m.group(2), action='[Action]' in m.group(2), level=0))
    # "Spend my buff: ..." (Sett, Brawler; Udyr, Wildman): the unit's buff is the cost, it is not exhausted
    rx3 = jre(r'(?:^|[.\]—]\s*)Spend my buff:\s+((?:\[(?:Reaction|Action)\]\s*—\s*)?)([^.]*\.(?:\s*(?:Then|It)\b[^.]*\.)*)', 'g')
    for m in rx3.finditer(t):
        effect = m.group(2).strip()
        out.append(O(i=len(out), text=effect, cost=O(e=0, p=[]), fx=playFx(O(type='Spell', name=nm + '@' + str(len(out)), text=effect)), noEx=True, spendBuff=True,
                     kill=False, xp=0, other=False, payOther=None, reaction='[Reaction]' in m.group(1), action='[Action]' in m.group(1), level=0))
    ov, fl = LEGEND_AB.get(nm), AB_FLAGS.get(nm)
    if ov:
        res = [O(O(i=i, kill=False, xp=0, other=False, reaction=False, action=False, level=0), **o) for i, o in enumerate(ov)]
    elif fl:
        res = [O(a, **(at_(fl, i) or {})) for i, a in enumerate(out)]
    else:
        res = out
    if ov:
        for a in res:
            CARD_FX[nm + '@' + S(a.i)] = a.fx
    _abil_cache[text] = res
    return res


def at_(arr, i):
    return arr[i] if 0 <= i < len(arr) else None


# ---- static might ----
_aura_cache = {}


def auras(card):
    t = nopar(card.get('text') or '')
    if t in _aura_cache:
        return _aura_cache[t]
    out = []
    for sent in js_split(jre(r'(?<=\.)\s+'), t):
        if test(r'\[Empowered\]|\bif\b|\bwhile\b', sent, 'i'):
            continue
        lv = jre(r'\[Level (\d+)\]').search(sent)
        m = jre(r"\b(Your|Other friendly|Friendly|Champion) (units|([A-Z][\w']*?)s|token units)( here)? have \+(\d+) :rb_might:( here)?").search(sent)
        if m:
            out.append(O(n=int(m.group(5)), who='any' if m.group(1) == 'Champion' else 'mine', notSelf=m.group(1) == 'Other friendly', here=bool(m.group(4) or m.group(6)),
                         tag=m.group(3) if m.group(3) and m.group(2) != 'units' else None, token=m.group(2) == 'token units', champion=m.group(1) == 'Champion', level=int(lv.group(1)) if lv else 0))
            continue
        m = jre(r'^\s*Units here have \+(\d+) :rb_might:').search(sent)
        if m:
            out.append(O(n=int(m.group(1)), who='any', here=True, level=0))
    _aura_cache[t] = out
    return out


_stat_cache = {}


def statics(text):
    key = text or ''
    if key in _stat_cache:
        return _stat_cache[key]
    out, t = [], nopar(key)
    for m in jre(r'\[(Empowered|Level (\d+))\]\s*\[(?:>|&gt;)\]\s*I (have|enter ready)([^.]*)\.', 'g').finditer(t):
        rest = m.group(4) or ''
        mt = jre(r'\+(\d+) :rb_might:').search(rest)
        out.append(O(emp=m.group(1) == 'Empowered', lv=int(m.group(2)) if m.group(2) else 0, might=int(mt.group(1)) if mt and 'for each' not in rest else 0,
                     kw=kw(rest) if '[' in rest else None, ready=m.group(3) == 'enter ready' or 'enter ready' in rest))
    _stat_cache[key] = out
    return out


def deployKw(text):
    m = jre(r'Friendly units here have ((?:\[[^\]]+\]|\s|,|and)+)').search(text or '')
    return kw(m.group(1)) if m else None


def showOff(text):
    m = jre(r'\[Show Off\] (?:a |an )?([^.]*)\.').search(nopar(text or ''))
    if not m:
        return None
    w = m.group(1)
    if test('gear', w, 'i'):
        return 'Gear'
    if '[Hidden]' in w:
        return 'hidden'
    if 'Mech' in w:
        return 'Mech'
    if test('unit', w, 'i'):
        return 'Unit'
    if test(r':rb_energy_(\d+): or more', w):
        return 'e' + jre(r':rb_energy_(\d+):').search(w).group(1)
    return 'any'


def extraCost(text):
    m = jre(r'you may pay ((?::rb_(?:energy_\d+|rune_\w+):)+) as an additional cost', 'i').search(nopar(text or ''))
    return parseCost(m.group(1)) if m else None


def altCost(text):
    t = nopar(text or '')
    m = ex(r'you may discard a card as an additional cost\. If you do, reduce my cost by :rb_energy_(\d+):', t, 'i')
    if m:
        return O(kind='discard', disc=int(m.group(1)))
    if test(r'As an additional cost to play this, you may exhaust a friendly unit', t, 'i'):
        return O(kind='exhaust')
    if test(r'As an additional cost to play this, exhaust a friendly unit', t, 'i'):  # must: unplayable without a ready unit
        return O(kind='exhaust', must=True)
    if test(r'As an additional cost to play this, kill a friendly \[Mighty\] unit', t, 'i'):
        return O(kind='killMighty', must=True)
    if test(r"you may spend a buff as an additional cost\. If you do, ignore this spell's cost", t, 'i'):
        return O(kind='buff', free=True)
    m = ex(r'You may spend (\d+) XP as an additional cost to play me\. If you do, I cost :rb_energy_(\d+): less', t, 'i')
    if m:
        return O(kind='xp', xp=int(m.group(1)), disc=int(m.group(2)))
    m = ex(r'This costs :rb_energy_(\d+): less if you choose a Bird, Cat, Dog, or Poro', t, 'i')
    if m:
        return O(kind='pet', disc=int(m.group(1)))
    if test(r'than the killed unit|gear you returned', t, 'i'):
        return None
    if test(r'As an additional cost to play this, you may discard 1\b', t, 'i'):
        return O(kind='discard', disc=0)
    m = ex(r'You may spend (\d+) XP as an additional cost to play me\.', t, 'i')
    if m:
        return O(kind='xp', xp=int(m.group(1)), disc=0)
    m = ex(r"you may (kill|return) (a|any number of) friendly (units? or gear|units?|gear)(?: to its owner's hand)? as an additional cost", t, 'i')
    if m:
        l = ex(r'If you do, I cost :rb_energy_(\d+): less(?! for)', t, 'i')
        each = ex(r'Reduce my cost by :rb_rune_(\w+): for each killed', t, 'i')
        w = m.group(3).lower()
        return O(kind='sac', how=m.group(1).lower(), what='any' if 'or gear' in w else 'gear' if 'gear' in w else 'unit', disc=int(l.group(1)) if l else 0,
                 by=test(r'less for each Energy it costs', t, 'i'), many=test(r'any number', m.group(2), 'i'), pDisc=each.group(1) if each else None)
    m = ex(r'As an additional cost to play (?:me|this), (kill|return) a (?:friendly (unit|gear)\b|([A-Z]\w+(?:, (?:or )?[A-Z]\w+)+) you control)', t)
    if m:
        return O(kind='sac', how=m.group(1), what=m.group(2) or 'unit', disc=0, must=True, tags=re.split(r', (?:or )?', m.group(3)) if m.group(3) else None)
    m = ex(r'you may spend any number of buffs as an additional cost\. Reduce my cost by :rb_rune_(\w+): for each', t, 'i')
    if m:
        return O(kind='buffs', pDisc=m.group(1))
    return None


def fixCard(c):
    f = c and DATA_FIX.get(c.get('name'))
    if not f:
        return c
    out = O(c)
    if f.type:
        out.type = f.type
    if f.text == 'equipPrefix':
        out.text = jre(r'^Equip ').sub('[Equip] ', c.get('text') or '', count=1)
    return out
