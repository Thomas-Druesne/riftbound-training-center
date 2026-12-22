"""Card text audit of December 2026: cards of the first five sets whose effect was missing or wrong."""
from riftbound import game as g
from riftbound import rules as R
from riftbound.jsobj import O
from helpers import A, mkc, real
from test_real_cards import by
from test_signature_sweeps import fresh


class T:
    """An empty board where P (the active player) has plenty of runes of every domain."""

    def __init__(self, *names):
        G = fresh([n for n in names], fix=True)
        self.s, self.P, self.O = G.s, G.P, G.O
        s = self.s
        for p in (self.P, self.O):
            z = s.players[p].zones
            z.hand = []
            z.base = []
            z.trash = []
            z.runes = []
            for r in real()[0]:
                if r.type == 'Rune' and r.name.endswith(' Rune'):
                    s.cd[r.id] = r
                    for i in range(3):
                        z.runes.append(O(iid=f'{p}r{r.id}{i}', cid=r.id, owner=p, ex=False))
        self.n = 0

    def put(self, name, where='base', p=None, **kw):
        """where: 'base', 'hand', 'trash', 'main' or a battlefield number"""
        p = p or self.P
        d = R.fixCard(by(name))
        self.s.cd[d.id] = d
        self.n += 1
        c = mkc(f'k{self.n}', d.id, p)
        c.update(kw)
        if isinstance(where, int):
            self.s.bfs[where].units[p].append(c)
            self.s.bfs[where].ctrl = p
        elif where == 'main':
            self.s.players[p].zones.main.insert(0, c)
        else:
            self.s.players[p].zones[where].append(c)
        return c

    def do(self, **a):
        a.setdefault('seat', self.P)
        return A(self.s, **a)

    def cast(self, name, *targets, **kw):
        c = self.put(name, 'hand')
        err = self.do(type='play', iid=c.iid, targets=[t.iid for t in targets], **kw)
        assert err is None, err
        for _ in range(4):
            if not self.s.chain:
                break
            self.do(type='chainPass', seat=self.O)
            self.do(type='chainResolve')
        return c

    def use(self, c, *targets, k=0):
        return self.do(type='activate', iid=c.iid, k=k, targets=[t.iid for t in targets])

    def answer(self, *cs, **kw):
        q = self.s.pending
        assert q, 'a prompt is expected'
        err = self.do(type='resolve', seat=q.to, iids=[c.iid for c in cs], **kw)
        assert err is None, err

    def zone(self, c):
        f = g.find(self.s, c.iid)
        return f and f.zone

    def tokens(self, name, p=None):
        return [c for c in self.s.players[p or self.P].zones.base if g.cd(self.s, c).name == name]

    def hand(self, p=None):
        return self.s.players[p or self.P].zones.hand


BODY = 'Pit Rookie'  # any plain unit does


def plain():
    return next(c.name for c in real()[0] if c.type == 'Unit' and not (c.text or '') and (c.might or 0) == 5 and c.supertype != 'Token')


def test_get_excited_deals_the_discarded_energy():
    t = T()
    u = t.put(plain(), 0, t.O)
    d = t.put('Dune Drake', 'hand')  # 5 Energy
    t.cast('Get Excited!', u)
    if t.s.pending:
        t.answer(d)
    assert t.zone(d) == 'trash' and t.zone(u) == 'trash', '5 damage kills a 5 Might unit'


def test_facebreaker_and_heroic_charge_need_the_same_battlefield():
    t = T()
    a, b, c = t.put(plain(), 0), t.put(plain(), 0, t.O), t.put(plain(), 1, t.O)
    t.cast('Facebreaker', a, c)
    assert a.st and b.st and not c.st
    t = T()
    a, b, c = t.put(plain(), 0), t.put(plain(), 0, t.O), t.put(plain(), 1, t.O)
    t.cast('Heroic Charge', a, b)
    assert a.tb == 1 and b.st and not c.st


def test_deadly_flourish_gold_only_on_death():
    t = T()
    u = t.put(plain(), 0, t.O)
    t.cast('Deadly Flourish', u)
    assert u.dmg == 3 and not t.tokens('Gold')
    t.cast('Deadly Flourish', u)
    assert t.zone(u) == 'trash' and len(t.tokens('Gold')) == 1


def test_costs_chosen_by_the_player():
    t = T()
    m, v, w = t.put('Malzahar, Fanatic'), t.put(plain()), t.put(plain())
    assert t.use(m, v) is None
    assert t.zone(v) == 'trash' and t.zone(w) == 'base'
    assert len(t.s.players[t.P].pool.p) == 2
    t = T()
    m = t.put('Malzahar, Fanatic')
    assert t.use(m), 'nothing to kill: the ability cannot be used'
    assert not m.ex
    t = T()
    rig = t.put('Assembly Rig')
    assert t.use(rig), 'no unit in the trash'
    dead = t.put(plain(), 'trash')
    assert t.use(rig) is None
    t.answer(dead)
    assert t.zone(dead) == 'main' and len(t.tokens('Mech')) == 1
    t = T()
    sign, a, b = t.put('Forgotten Signpost'), t.put(plain(), 0), t.put(plain())
    assert t.use(sign, a, b) is None
    assert a.ex and g.find(t.s, b.iid).bf == 0
    t = T()
    sky, gear, u = t.put('Sky Cruiser'), t.put('Sun Disc', 'hand'), t.put(plain(), 0, t.O)
    assert t.use(sky) is None
    t.answer(gear)
    if t.s.pending:
        t.answer(u)
    assert t.zone(gear) == 'trash' and u.dmg == 4


def test_abilities_that_did_nothing():
    t = T()
    c, u = t.put('Caitlyn, Patrolling'), t.put(plain(), 0, t.O)
    assert t.use(c, u), 'only at a battlefield'
    t.s.players[t.P].zones.base.remove(c)
    t.s.bfs[1].units[t.P].append(c)
    assert t.use(c, u) is None and u.dmg == 3
    t = T()
    syren, u = t.put('The Syren'), t.put(plain(), 0)
    assert t.use(syren, u) is None and t.zone(u) == 'base'
    t = T()
    pack, u = t.put('Pack of Wonders'), t.put(plain(), 0)
    assert t.use(pack, u) is None and t.zone(u) == 'hand'
    t = T()
    disc = t.put('Sun Disc')
    assert t.use(disc), 'Legion'
    t.s.played = O(p1=1, p2=1)
    assert t.use(disc) is None
    u = t.cast(plain())
    assert not u.ex
    assert t.cast(plain()).ex, 'only the next one'
    t = T()
    henge = t.put('Ancient Henge')
    assert t.use(henge) is None
    t.answer(modes=[1])
    assert t.s.players[t.P].pool.p == ['any', 'any']
    t = T()
    bird, u = t.put('Iridescent Avian'), t.put(plain())
    assert t.use(bird, u) is None and u.buff == 1
    bird.ex = False
    assert t.use(bird, u) is None and u.buff == 1 and u.tb == 2


def test_triggers_that_were_missing():
    t = T()
    t.put('Dune Drake', 'base')
    drake = t.s.players[t.P].zones.base[-1]
    foe = t.put(plain(), 0, t.O)
    assert t.do(type='move', iid=drake.iid, to={'bf': 0, 'side': t.P}) is None
    assert drake.tb == 2
    t = T()
    drake, foe = t.put('Dune Drake'), t.put(plain(), 0, t.O, ex=True)
    assert t.do(type='move', iid=drake.iid, to={'bf': 0, 'side': t.P}) is None
    assert not drake.tb, 'no ready enemy unit here'
    t = T()
    porter, u = t.put('Fae Porter'), t.put(plain())
    assert t.do(type='move', iid=porter.iid, to={'bf': 0, 'side': t.P}) is None
    t.answer(yes=True)
    assert g.find(t.s, u.iid).bf == 0
    t = T()
    kato, u = t.put('Kato the Arm'), t.put(plain())
    assert t.do(type='move', iid=kato.iid, to={'bf': 0, 'side': t.P}) is None
    assert u.tb == 3 and g.kwOf(t.s, u).deflect == 1


def test_sacred_shears_and_empowered_deathknell():
    t = T()
    u, sh = t.put(plain(), 0), t.put('Sacred Shears')
    sh.att = u.iid
    n = len(t.hand())
    g.kill(t.s, g.find(t.s, u.iid))
    assert len(t.hand()) == n + 1, 'the equipped unit dies: draw 1'
    assert not sh.att


def test_statics_with_exactly_one_other_unit():
    t = T()
    d = t.put('Disciple of Shen', 0)
    assert g.kwOf(t.s, d).shield == 0
    t.put(plain(), 0)
    assert g.kwOf(t.s, d).shield == 3
    t.put(plain(), 0)
    assert g.kwOf(t.s, d).shield == 0
    t = T()
    a, b = t.put('Spiderling', 0), t.put('Spiderling', 0)
    assert g.hp(t.s, a) == 2 and g.hp(t.s, b) == 2


def test_fanfare_abandon_eager_apprentice():
    t = T()
    n = len(t.hand())
    t.cast('Fanfare')
    assert len(t.hand()) == n
    t.cast(plain())
    assert len(t.hand()) == n + 1
    t = T()
    t.put('Eager Apprentice', 0)
    d = by('Falling Star')
    c = g.spellCostMod(t.s, t.P, d, O(), O(e=2, p=[]))
    assert c.e == 1 and g.spellCostMod(t.s, t.P, d, O(), O(e=1, p=[])).e == 1


def test_scorched_earth_split_at_one_battlefield():
    t = T()
    a, b, far = t.put(plain(), 0, t.O), t.put(plain(), 0, t.O), t.put(plain(), 1, t.O)
    t.cast('Scorched Earth', a)
    while t.s.pending:
        assert far.iid not in t.s.pending.opts
        t.answer(b)
    assert (a.dmg, b.dmg, far.dmg) == (1, 4, 0)


def test_shakedown_opponent_chooses():
    for yes in (True, False):
        t = T()
        u = t.put(plain(), 0, t.O)
        n = len(t.hand())
        t.cast('Shakedown', u)
        assert t.s.pending.to == t.O
        t.answer(yes=yes)
        assert len(t.hand()) == n + (2 if yes else 0)
        assert t.zone(u) == ('bf' if yes else 'trash')
