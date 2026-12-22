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
        self.runes0 = len(s.players[self.P].zones.runes)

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


# ---- part 2: additional costs, restricted resources, static rules ----
def test_kaisa_power_pays_only_spells():
    t = T()
    k = t.put("Kai'Sa, Daughter of the Void", 'legend') if not t.s.players[t.P].zones.legend else t.s.players[t.P].zones.legend[0]
    d = by("Kai'Sa, Daughter of the Void")
    t.s.cd[d.id] = d
    k.cid = d.id
    k.ex = False
    assert t.use(k) is None
    pool = t.s.players[t.P].pool
    assert pool.p == [] and pool.r == [O(k='spell', e=0, p=1)]
    assert g.poolFor(t.s, t.P, 'Unit').p == [] and g.poolFor(t.s, t.P, 'Spell').p == ['any']
    u = t.put(plain(), 0, t.O)
    n = len(t.s.players[t.P].zones.runes)
    t.cast('Dancing Grenade', u)  # 2 energy + 1 power
    assert not t.s.players[t.P].pool.r and len(t.s.players[t.P].zones.runes) == n, 'the Power paid, no rune recycled'


def test_ruthless_strike_discard_deals_5():
    for extra, dmg in ((True, 5), (False, 3)):
        t = T()
        u = t.put(plain(), 0, t.O)
        u.tb = 5
        x = t.put('Dune Drake', 'hand')
        t.cast('Ruthless Strike', u, extra=extra)
        assert u.dmg == dmg and t.zone(x) == ('trash' if extra else 'hand')


def test_undying_loyalty_cheaper_with_a_pet():
    t = T()
    pet = next(c for c in real()[0] if c.type == 'Unit' and 'Poro' in (c.tags or []) and (c.energy or 0) <= 2 and not c.power and 'When you play' not in (c.text or ''))
    p = t.put(pet.name, 'trash')
    t.cast('Undying Loyalty', extra=True)
    if t.s.pending:
        t.answer(p)
    assert t.zone(p) == 'base' and all(not r.ex for r in t.s.players[t.P].zones.runes), 'costs 0 energy'


def test_cataclysm_only_occupied_enemy_battlefields():
    t = T()
    me = t.put(plain())
    foe = t.put(plain(), 1, t.O)
    t.cast('Cataclysm', me)
    assert t.s.silence.p == t.O
    assert not t.s.pending and me in t.s.bfs[1].units[t.P] or foe.dmg or t.zone(me) != 'base'


def test_offer_you_cant_refuse_gold_to_the_controller():
    t = T()
    gear = t.put("Zhonya's Hourglass", 'base', t.O)
    t.cast("An Offer You Can't Refuse", gear)
    assert t.zone(gear) == 'trash' and t.tokens('Gold', t.O) and not t.tokens('Gold')


def test_maduli_never_readies():
    t = T()
    m = t.put('Maduli the Gatekeeper', ex=True)
    g.readyAll(t.s, t.P)
    assert m.ex
    assert 'plus faibles' in t.use(m)
    t.put(BODY, 0, t.O)
    assert t.use(m) is None and t.zone(m) == 'bf' and m.ex


def test_firebrand_raider_units_stay_exhausted_in_awaken():
    t = T()
    t.put('Firebrand Raider', 'base', t.O)
    u = t.put(plain(), ex=True)
    r = t.s.players[t.P].zones.runes[0]
    r.ex = True
    g.readyAll(t.s, t.P)
    assert u.ex and not r.ex
    c = t.put(plain(), 'hand')
    assert t.do(type='play', iid=c.iid, to={'zone': 'base', 'p': t.P}) is None and not c.ex


def test_warden_blocks_effects_not_awaken():
    t = T()
    t.put('Mageseeker Warden', 0, t.O)
    u = t.put(plain(), ex=True)
    g.applyTarget(t.s, O(op='ready', card='x'), u.iid, t.P)
    assert u.ex
    g.readyAll(t.s, t.P)
    assert not u.ex


def test_tianna_stops_points():
    t = T()
    t.put('Tianna Crownguard', 0, t.O)
    n = t.s.players[t.P].score
    assert g.addScore(t.s, t.P, 1) == 0 and t.s.players[t.P].score == n
    assert g.addScore(t.s, t.O, 1) == 1


def test_zilean_and_heimerdinger_tokens():
    t = T()
    t.put('Zilean, Time Mage', 0)
    g.makeTokens(t.s, t.P, O(name='Recruit', n=1), None, 'x')
    assert len(t.tokens('Recruit')) == 2
    g.makeTokens(t.s, t.P, O(name='Recruit', n=1), None, 'x')
    assert len(t.tokens('Recruit')) == 3, 'once each turn'
    t = T()
    t.put('Heimerdinger, Academy Instructor', 0)
    g.makeTokens(t.s, t.P, O(name='Recruit', n=1), None, 'x')
    assert t.tokens('Mech') and not t.tokens('Recruit')


def test_equip_and_empower_extra_costs():
    t = T()
    z = t.s.players[t.P].zones
    gb = t.put('Escaped Grayback')
    assert 'détruire' in t.do(type='empower', iid=gb.iid)
    fod = t.put(BODY)
    assert t.do(type='empower', iid=gb.iid) is None and gb.emp and t.zone(fod) == 'trash'
    lr = t.put('Last Rites')
    z.trash = z.trash[:1]
    assert 'défausse' in t.do(type='equip', iid=lr.iid, unit=gb.iid)
    t.put(BODY, 'trash')
    assert t.do(type='equip', iid=lr.iid, unit=gb.iid) is None and lr.att == gb.iid and not z.trash
    ex = t.put('Blade of the Exile')
    idle = t.put(BODY)
    n = len(z.runes)
    assert t.do(type='equip', iid=ex.iid, unit=gb.iid, pay=[idle.iid]) is None and idle.ex and len(z.runes) == n
    mel = t.put('Mel, Defiant Soul')
    t.put(BODY, 'hand')
    assert 'sort' in t.do(type='empower', iid=mel.iid)


def test_questionable_tome_disempowers():
    t = T()
    tm = t.put('Questionable Tome')
    assert t.do(type='empower', iid=tm.iid) is None and tm.emp and tm.ex
    tm.ex = False
    n = len(t.hand())
    assert t.use(tm) is None and not tm.emp and tm.ex and len(t.hand()) == n + 1


def test_shady_spectacles_copy():
    t = T()
    a, b = t.put(BODY), t.put('Dune Drake')
    sp = t.put('Shady Spectacles')
    assert t.do(type='equip', iid=sp.iid, unit=a.iid) is None
    if t.s.pending:
        t.answer(b)
    assert g.cd(t.s, a).name == 'Dune Drake'
    sp.att = None
    assert g.cd(t.s, a).name == BODY


def test_vilemaw_silences_weaker_attackers():
    t = T()
    v = t.put('Vilemaw', 0, t.O)
    a = t.put(plain(), 0)
    t.s.bfs[0].ctrl = t.O
    t.do(type='fight', bf=0, att=t.P)
    assert not v.dmg and t.zone(a) == 'trash'


def test_riven_deserter():
    t = T()
    r = t.put('Riven, Deserter')
    a, b = t.put(plain(), exW=False), t.put(BODY, ex=True)
    assert t.use(r, a, b) is None
    assert a.ex and not b.ex and r.tb == 1


def test_coalesced_energy():
    t = T()
    t.put('Coalesced Energy')
    z = t.s.players[t.P].zones
    t.s.fxQueue = []
    g.unitsEv(t.s, t.P, 'endTurn')
    assert len(z.runes) == 4 and all(r.ex for r in z.runes)


def test_ravenbloom_prefect_banishes_the_gear():
    t = T()
    p = t.put('Ravenbloom Prefect', 'base', t.O)
    c = t.put("Zhonya's Hourglass", 'hand')
    assert t.do(type='play', iid=c.iid) is None
    t.answer(yes=True)
    assert t.zone(p) == 'banish' and t.zone(c) == 'banish'


def test_zero_drive_brings_the_dead_back():
    t = T()
    u = t.put(plain())
    z = t.put('The Zero Drive', att=u.iid)
    g.kill(t.s, g.find(t.s, u.iid))
    g.runFx(t.s)
    assert t.zone(u) == 'banish' and u.zd == z.iid
    assert t.use(z) is None and t.zone(u) == 'base' and t.zone(z) == 'banish'


def test_dancing_grenade_can_come_back():
    t = T()
    u = t.put(plain(), 0, t.O)
    foe = t.put(plain(), 1)
    t.cast('Dancing Grenade', u)
    assert u.dmg == 2 and t.s.pending.to == t.O
    t.answer(yes=True)
    t.answer(foe)
    assert foe.dmg == 3


def test_gemdragon_another_dragon():
    t = T()
    t.put('Gentle Gemdragon')
    for r in t.s.players[t.P].zones.runes[:9]:
        r.ex = True
    g.trigger(t.s, t.s.players[t.P].zones.base[0], 'playUnit', t.P, None, O(ctxIid=t.put('Corrupted Dragon').iid))
    assert sum(1 for r in t.s.players[t.P].zones.runes if r.ex) == 7


def test_harrowing_still_asks_for_power():
    t = T()
    big = t.put('Baron Nashor', 'trash')
    t.cast('The Harrowing')
    t.answer(big)
    runes = t.s.players[t.P].zones.runes
    assert t.zone(big) != 'trash'
    assert t.runes0 - len(runes) == 2 + 3  # Power is paid by recycling runes: 2 for the spell, 3 for Baron Nashor


def test_ai_skips_a_card_whose_mandatory_cost_cannot_be_paid():
    from riftbound import bot
    t = T()
    c = t.put('Sacrifice', 'hand')
    weak = t.put(plain())
    weak.tb = 1 - g.hp(t.s, weak)
    assert g.mustBlocked(t.s, t.P, c) and bot.noPlay(t.s, t.P, g.cd(t.s, c), c)
    weak.tb += 5
    assert not g.mustBlocked(t.s, t.P, c)


def test_ai_never_equips_a_weaponmaster_unit():
    from riftbound import bot
    t = T()
    t.put('Lucian, Merciless')
    assert not [a for a in bot.phaseEquip(t.s, t.P, 'normal') if a.type == 'equip']


def test_simulated_copy_keeps_no_undo():
    from riftbound.jsobj import clone, dumps, loads
    t = T()
    u = t.put(plain())
    c = clone(t.s)
    assert c == loads(dumps(t.s))
    c.nohist, c.history = True, []
    g.apply(c, O(type='move', seat=c.active, iid=u.iid, to=O(bf=0)))
    assert c.history == []


def test_promising_future_each_player_chooses_and_pays_power():
    t = T()
    theirs = t.put('Soulgorger', 'main', t.O)
    mine = t.put(plain(), 'main')
    t.cast('Promising Future')
    assert t.s.pending.to == t.O and theirs.iid in t.s.pending.cards, t.s.pending
    n = len(t.s.players[t.O].zones.runes)
    t.answer(theirs)
    assert t.zone(theirs) == 'base' and n - len(t.s.players[t.O].zones.runes) == 2
    while t.s.pending and t.s.pending.to == t.O:
        t.answer(yes=False)
    t.answer(mine)
    assert t.zone(mine) == 'base'


def test_prompt_nobody_can_answer_is_dropped():
    t = T()
    a, foe = t.put(plain(), 0), t.put(plain(), 1, t.O)
    t.s.pending = O(kind='buff', to=t.P, n=1, by=t.P, card='Demacian Illuminators', exclude=None, exOnly=False, opts=[a.iid])
    g.staleWatch(t.s)
    assert t.s.pending, 'the unit is still there'
    g.kill(t.s, g.find(t.s, a.iid))
    g.staleWatch(t.s)
    assert not t.s.pending
