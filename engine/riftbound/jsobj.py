"""JavaScript semantics the port relies on: objects with attribute access (a missing key reads as None, like
`undefined`), safe array indexing, String() conversion, JS regular expressions and String.prototype.split."""
import json
import math
import re
from functools import cmp_to_key


class O(dict):
    """A JS object: o.x reads o['x'] (None when missing), o.x = v sets it, del o.x deletes it (no error if missing)."""
    __slots__ = ()
    __getattr__ = dict.get
    __setattr__ = dict.__setitem__

    def __delattr__(self, k):
        self.pop(k, None)


def loads(s):
    return json.loads(s, object_hook=O)


def dumps(o):
    """JSON.stringify: None-valued keys are kept (null), compact separators, no ASCII escaping."""
    return json.dumps(o, ensure_ascii=False, separators=(',', ':'), default=_default)


def _default(x):
    raise TypeError(f'not JSON: {type(x)}')


_ATOMS = {str, int, bool, float, type(None)}


def clone(x):
    """JSON.parse(JSON.stringify(x)) for data made of objects (string keys), lists and plain values: 3x faster."""
    if isinstance(x, list):
        return [v if type(v) in _ATOMS else clone(v) for v in x]
    if not isinstance(x, dict):
        return x
    o = O(x)
    for k, v in x.items():
        if type(v) not in _ATOMS:
            o[k] = clone(v)
    return o


def at(arr, i):
    """arr[i] in JS: undefined (None) outside the array or for a non-integer index."""
    if arr is None or i is None or isinstance(i, bool):
        return None
    if isinstance(i, float):
        if not i.is_integer():
            return None
        i = int(i)
    if isinstance(i, int) and 0 <= i < len(arr):
        return arr[i]
    return None


def last(arr):
    return arr[-1] if arr else None


def truthy(x):
    """JS truthiness: [] and {} are true; 0, '', None, False, NaN are false."""
    if x is None or x is False:
        return False
    if isinstance(x, (int, float)):
        return x == x and x != 0
    if isinstance(x, str):
        return x != ''
    return True


def S(x):
    """String(x) for template literals."""
    if x is None:
        return 'undefined'
    if x is True:
        return 'true'
    if x is False:
        return 'false'
    if isinstance(x, float):
        if x != x:
            return 'NaN'
        if math.isinf(x):
            return 'Infinity' if x > 0 else '-Infinity'
        if x.is_integer() and abs(x) < 1e21:
            return str(int(x))
        return repr(x)
    if isinstance(x, list):
        return ','.join('' if e is None else S(e) for e in x)
    if isinstance(x, dict):
        return '[object Object]'
    return str(x)


def num(x):
    """Number(x) for the action fields the engine reads (None / garbage -> NaN, here 0 when used with `|| 0`)."""
    if isinstance(x, bool):
        return 1 if x else 0
    if isinstance(x, (int, float)):
        return x
    if x is None:
        return 0
    try:
        s = str(x).strip()
        if s == '':
            return 0
        f = float(s)
        return int(f) if f.is_integer() else f
    except ValueError:
        return float('nan')


def jsort(arr, cmp):
    """Array.prototype.sort(cmp): in place, stable, returns the array."""
    arr.sort(key=cmp_to_key(lambda a, b: _sign(cmp(a, b))))
    return arr


def _sign(v):
    if v is None or v != v:
        return 0
    if isinstance(v, bool):
        v = int(v)
    return -1 if v < 0 else 1 if v > 0 else 0


def uniq(arr):
    """[...new Set(arr)]"""
    out, seen = [], set()
    for x in arr:
        k = (type(x), x) if not isinstance(x, (dict, list)) else id(x)
        if k not in seen:
            seen.add(k)
            out.append(x)
    return out


# JS \s (ES2015, no u flag): what Python's ASCII \s lacks
_JS_WS = '\\t\\n\\x0b\\x0c\\r \\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff'
_cache = {}


def jre(src, flags=''):
    """Compile a JS regex source: ASCII \\w \\d \\b, JS whitespace for \\s, `$` = end of input."""
    key = (src, flags)
    r = _cache.get(key)
    if r is not None:
        return r
    out, i, in_cls = [], 0, False
    while i < len(src):
        ch = src[i]
        if ch == '\\' and i + 1 < len(src):
            nx = src[i + 1]
            if nx == 's':
                out.append(_JS_WS if in_cls else '[' + _JS_WS + ']')
            elif nx == 'S':
                out.append('[^' + _JS_WS + ']')
            else:
                out.append(ch + nx)
            i += 2
            continue
        if in_cls:
            if ch == ']':
                in_cls = False
            out.append(ch)
        elif ch == '[':
            in_cls = True
            out.append(ch)
            if src[i + 1:i + 2] == '^':
                out.append('^')
                i += 1
            if src[i + 1:i + 2] == ']':  # "[]" or "[^]" does not happen in the sources ported
                pass
        elif ch == '$':
            out.append('\\Z' if 'm' not in flags else '$')
        else:
            out.append(ch)
        i += 1
    fl = re.A
    if 'i' in flags:
        fl |= re.I
    if 'm' in flags:
        fl |= re.M
    r = re.compile(''.join(out), fl)
    _cache[key] = r
    return r


def js_split(rx, s):
    """String.prototype.split(regex): an empty match at the current start, or at the end, is not a split point."""
    if not isinstance(rx, re.Pattern):
        rx = jre(rx)
    size = len(s)
    if size == 0:
        return [] if rx.match(s, 0) else [s]
    out, p, q = [], 0, 0
    while q < size:
        m = rx.match(s, q)
        if not m or m.end() == p:
            q += 1
            continue
        e = m.end()
        out.append(s[p:q])
        out.extend(m.groups())
        p = q = e
    out.append(s[p:size])
    return out


def js_replace(rx, s, rep, count_all=True):
    """String.prototype.replace: rep is a string (with $1 references) or a function(m, *groups)."""
    if callable(rep):
        f = lambda m: rep(m.group(0), *m.groups())
    else:
        def f(m):
            return re.sub(r'\$(\d)', lambda g: m.group(int(g.group(1))) or '', rep)
    return rx.sub(f, s, count=0 if count_all else 1)
