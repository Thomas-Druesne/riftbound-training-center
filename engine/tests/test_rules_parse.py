"""The Python port of the rules.js text parser gives the same result as rules.js on every card of data/cards.json."""
import json, os, re, shutil, subprocess, tempfile
import pytest
from riftbound import rules as R
from riftbound.jsobj import O

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def canon(x):
    """JSON as JSON.stringify writes it: no undefined keys, integral floats as ints."""
    if isinstance(x, dict):
        return {k: canon(v) for k, v in x.items() if v is not None}
    if isinstance(x, (list, tuple)):
        return [canon(v) for v in x]
    if isinstance(x, float) and x.is_integer():
        return int(x)
    return x


@pytest.fixture(scope='module')
def oracle():
    if not shutil.which('node'):
        pytest.skip('node missing')
    out = os.path.join(tempfile.mkdtemp(), 'oracle.json')
    subprocess.run(['node', os.path.join(ROOT, 'engine', 'tools', 'export_rules.js'), '--oracle', out], check=True, cwd=ROOT, capture_output=True)
    with open(out, encoding='utf-8') as f:
        return json.load(f, object_hook=O)


def python_card(d, events):
    t = d.text
    lvs = list(dict.fromkeys(int(m) for m in re.findall(r'\[Level (\d+)\]', t or '', re.I)))
    fx = {}
    for legion in (False, True):
        for hand in (False, True):
            for xp in [0] + lvs:
                fx[f'{int(legion)}{int(hand)}x{xp}'] = R.playFx(d, O(legion=legion, hand=hand, xp=xp))
    trig = {}
    for ev in events:
        r = R.triggerFx(d, ev)
        if r:
            trig[ev] = r
    return dict(kw=R.kw(t), kwAuras=R.kwAuras(t), statics=R.statics(t), deployKw=R.deployKw(t), showOff=R.showOff(t), extraCost=R.extraCost(t),
                altCost=R.altCost(t), repeatCosts=R.repeatCosts(t), kwCost={k: R.kwCost(t, k) for k in ('Empower', 'Equip', 'Flow')},
                entersReady=R.entersReady(d), auras=R.auras(d), cardCost=R.cardCost(d), playFx=fx, triggerFx=trig, abilities=R.abilities(d))


def test_parser_matches_rules_js(oracle):
    bad = []
    for cid, d in oracle.cd.items():
        want = canon(oracle.cards[cid])
        got = canon(json.loads(json.dumps(python_card(d, oracle.events))))
        for k in want:
            if want[k] != got.get(k):
                bad.append(f"{cid} {d.name} {k}: js={json.dumps(want[k])[:300]} py={json.dumps(got.get(k))[:300]}")
    assert not bad, f'{len(bad)} mismatches:\n' + '\n'.join(bad[:40])
