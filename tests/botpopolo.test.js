// 🧪 👑 Regni: 🤖 i bot e la gente (js/botpopolo.js): contentezza, leggi e rivolte
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame, own } = require('./helpers');
const setup = (lv = 'normale', v = 60) => {
  const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = 25; DM.setBot(G, 0, lv); DM.setBot(G, 1, lv); DM.dipSetup(G); DM.foodInit(G);
  const s = DM.addSite(G, 0, 'citta', 21, 20), c = DM.capitalOf(G, 0); own(G, 0, 21, 20); s.name = 'Tolosa'; s.inv.mon = 100000; c.inv.mon = 100000;
  DM.ctTurn(G, 0); s.pop = 3000; G.units = [];
  [s, c].forEach(z => { z.cibo = 400; mood(z, 60); }); mood(s, v);
  return { G, s, c };
};
const mood = (s, v) => Object.keys(s.ct).forEach(k => { s.ct[k] = v; });
const on = (G, o = 0) => Object.keys(DM.lawsOf(G, o).on);

test('🤖 Facile si accorge tardi, Difficile in anticipo', () => {
  const at = (lv, v) => { const { G, s } = setup(lv, v); return DM.botCalm(G, 0).did.length > 0 && DM.botWorry(G, s) > 0; };
  assert.deepEqual(['facile', 'normale', 'difficile'].map(l => at(l, 80)), [false, false, false], 'gente contenta: niente');
  assert.deepEqual(['facile', 'normale'].map(l => at(l, 36)), [false, true], 'rabbia 64: Facile non fa ancora niente');
  assert.equal(at('facile', 20), true);
  const { G, s } = setup('difficile', 60), T0 = DM.ctTargets;   // adesso va tutto bene, ma le classi stanno per scendere
  DM.ctTargets = function () { const r = T0.apply(this, arguments); Object.keys(r).forEach(k => { r[k].t = 25; }); return r; };
  try { assert.ok(DM.botWorry(G, s) > 60); G.bots[0] = 'facile'; assert.ok(DM.botWorry(G, s) <= 40); } finally { DM.ctTargets = T0; }
});

test('🤖 Una città arrabbiata: Carcere, Patibolo e Giustizia; la rabbia scende e i Disordini finiscono', () => {
  const { G, s } = setup('difficile', 15); DM.rivTurn(G, 0); assert.ok(s.riv, 'Disordini anche dai bot');
  const a0 = DM.ctAnger(G, s).v, r = DM.botCalm(G, 0);
  assert.deepEqual(r.did, ['carcere']); G.round++; assert.deepEqual(DM.botCalm(G, 0).did, ['patibolo']); assert.ok(DM.justiceOn(G, s));
  assert.ok(DM.ctAnger(G, s).v <= a0 - 40); DM.rivTurn(G, 0); assert.equal(s.riv, undefined);
});

test('🤖 Una classe scontenta riceve il suo edificio', () => {
  for (const [k, b] of [['m', 'mercato'], ['g', 'caserma'], ['c', 'granaio']]) {
    const { G, s } = setup('normale', 47); s.ct[k] = 5; const T0 = DM.ctTargets;
    DM.ctTargets = function () { const r = T0.apply(this, arguments); r[k].t = Math.min(r[k].t, 40); return r; };
    try { G.fields = G.fields.filter(f => f.c !== s.id || f.k === 'quart'); assert.equal(DM.botCalm(G, 0).did[0], b); } finally { DM.ctTargets = T0; }
  }
});

test('🤖 Le leggi: Facile 1, Normale 2, Difficile 3 al massimo; si cambiano di rado', () => {
  for (const [lv, n] of [['facile', 1], ['normale', 2], ['difficile', 3]]) {
    const { G, s, c } = setup(lv, 85); mood(c, 85); for (let i = 0; i < 12; i++) DM.addSite(G, 0, 'min', 8 + i, 14, { mt: 'oro' });
    assert.ok(DM.botLaws(G, 0) > 0); assert.ok(on(G).length >= 1 && on(G).length <= n, lv + ' ' + on(G)); assert.ok(on(G).includes('comm'), 'tante Miniere: Libero commercio');
    G.round++; assert.equal(DM.botLaws(G, 0), 0, 'non ogni giro');
  }
  const { G } = setup(); G.round = 3; assert.equal(DM.botLaws(G, 0), 0, 'nei primi giri niente leggi');
});

test('🤖 Le leggi si adattano: in guerra la Leva, con la fame il Razionamento; niente Tasse alte se la gente è al limite', () => {
  const a = setup('difficile', 80); mood(a.c, 80); DM.declareWar(a.G, 0, 1); assert.ok(DM.botLawPlan(a.G, 0).set.includes('leva'));
  const b = setup('normale', 60); [b.s, b.c].forEach(z => { z.fame = 1; z.cibo = 0; }); assert.ok(DM.botLawGain(b.G, 0, 'raz') > 10000);
  const d = setup('normale', 45), T0 = DM.ctTargets; DM.ctTargets = function () { const r = T0.apply(this, arguments); Object.keys(r).forEach(k => { r[k].t = 36; }); return r; };
  try { assert.ok(!DM.botLawPlan(d.G, 0).set.includes('tasse')); } finally { DM.ctTargets = T0; }
  const e = setup(); for (const S of [DM.botLawPlan(e.G, 0).set]) assert.ok(!(S.includes('toll') && S.includes('unica')));
});

test('🤖 Più guardie dove la gente è arrabbiata, e un soldato va dove mancano', () => {
  const { G, s } = setup('difficile', 25); assert.ok(DM.botGuards(G, s) >= 3); assert.deepEqual(DM.botCalmGo(G, 0)[0], [21, 20]);
  for (let i = 0; i < 4; i++) DM.addUnit(G, 'S', 0, 21.1, 20); assert.ok(!DM.botCalmGo(G, 0).some(p => p[0] === 21));
  mood(s, 80); assert.equal(DM.botGuards(G, s), 0);
});

test('🤖 I ribelli nelle sue città e le città indipendenti vicine sono nemici; quelle degli altri no', () => {
  const { G, s } = setup('normale', 10); DM.startRevolt(G, s, 'c'); const u = DM.rebUnits(G, s)[0];
  assert.equal(DM.botRebFoe(G, 0)(u), true); assert.equal(DM.botRebFoe(G, 1)(u), false);
  for (let i = 0; i < 8; i++) DM.addUnit(G, 'S', 0, 21.4, 20); const n = DM.rebUnits(G, s).length;
  DM.botPlayTurn(G); assert.ok(DM.rebUnits(G, s).length < n || DM.rebUnits(G, s).some(v => v.hp < 100), 'gli spara');
});

test('🤖 Leggi, rabbia e Giustizia di un bot restano fatti suoi: nei messaggi del turno non se ne parla', () => {
  const { G, s } = setup('difficile', 20), said = [];
  for (const a of DM.botTurn ? DM.botTurn(G) : []) said.push(a.msg); assert.ok(on(G).length > 0 || DM.cityHas(G, s, 'carcere'));
  assert.ok(!said.some(m => /legge|Giustizia ⚖️|rabbia|arrabbiat|Leva|Tasse|Razionamento/.test(m)), said.join('\n'));
});

// ---- passo 3: coloni e governo ----
test('🧳 I coloni: da una città piena a una con poca gente; mai dove si ha fame', () => {
  const { G, s, c } = setup(); c.pop = DM.popLimit(G, c); s.pop = 1200; s.qMiss = 20;
  const p = c.pop; assert.equal(DM.botColoni(G, 0), 1); assert.equal(G.colo.length, 1); assert.equal(G.colo[0].b, s.id); assert.equal(c.pop, p - DM.CO.n);
  assert.equal(DM.botColoni(G, 0), 0, 'un gruppo ogni 3 giri per città');
  const F = setup(); F.c.pop = DM.popLimit(F.G, F.c); F.s.pop = 1200; F.s.qMiss = 20; F.s.fame = 1; assert.equal(DM.botColoni(F.G, 0), 0);
});

test('🧳 I coloni a una persona: il bot lo chiede, e poi aspetta 14 giri', () => {
  const { G, s, c } = setup('difficile'); G.sites = G.sites.filter(z => z !== s); G.bots[1] = null; G.dw = []; G.round = 40;
  const b = DM.addSite(G, 1, 'citta', c.x + 8, c.y); b.name = 'Orba'; b.pop = 3000; b.cu = { 1: 100 }; b.cuO = 1; b.qMiss = 20;
  c.pop = DM.popLimit(G, c); c.inv.mon = 200000; DM.ctTurn(G, 1); DM.cuTurn(G, 0);
  assert.equal(DM.botColoni(G, 0), 1); const L = G.reqs.filter(r => r.k === 'colo'); assert.equal(L.length, 1); assert.equal(L[0].from, 0);
  DM.answerReq(G, L[0].id, 1, false); assert.equal((G.colo || []).length, 0);
  G.round = 53; assert.equal(DM.botColoni(G, 0), 0); G.round = 54; assert.equal(DM.botColoni(G, 0), 1);
});

test('🧳 Il bot dice di no se la sua gente è nervosa o ha fame, senza dire perché', () => {
  const { G, s } = setup('normale', 60); assert.equal(DM.botColNo(G, s), '');
  mood(s, 20); assert.equal(DM.botColNo(G, s), 'non è il momento');
  mood(s, 60); s.fame = 1; assert.equal(DM.botColNo(G, s), 'non è il momento');
});

test('🏛️ Il governo: Difficile dal giro 24, Normale 28, Facile 48; solo se conviene e con le città tranquille', () => {
  const sc0 = DM.botGovScore, best = (k, d) => { DM.botGovScore = (G, o, z) => z === k ? d : 0; };
  const at = (lv, r, v = 70) => { const { G, s, c } = setup(lv, v); mood(c, v); G.round = r; return DM.botGov(G, 0); };
  try {
    best('mil', 50000);
    assert.deepEqual([['difficile', 23], ['difficile', 24], ['normale', 27], ['normale', 28], ['facile', 47], ['facile', 48]].map(a => at(...a)), ['', 'mil', '', 'mil', '', 'mil']);
    assert.equal(at('difficile', 30, 35), '', 'coi disordini del cambio scoppierebbe');
    best('mil', 1500); assert.equal(at('difficile', 30), '', 'conviene troppo poco');
  } finally { DM.botGovScore = sc0; }
});

test('🏛️ Chi fa la guerra preferisce il militare; chi ha tante Miniere e gente contenta i mercanti', () => {
  const { G, s, c } = setup('normale', 75), S = k => DM.botGovScore(G, 0, k); mood(c, 75); G.dw = [];
  for (let i = 0; i < 30; i++) DM.addSite(G, 0, 'min', 18 + i % 6, 16 + Math.floor(i / 6));
  G.players[0].bw = 0; assert.ok(S('mer') > S('mil'));
  G.players[0].bw = 1; G.dw = [{ a: 0, b: 1, r: 1 }]; assert.ok(S('mil') > S('rep'));
});

test('🗳️ In Repubblica il Parlamento vota anche per i bot', () => {
  const { G, s, c } = setup(); G.players[0].gov = { k: 'rep', r: 24, el: 48 }; [s, c].forEach(z => mood(z, 20));
  assert.equal(DM.govVote(G, 0, 'war').ok, false); DM.declareWar(G, 0, 1); assert.equal(DM.dipWar(G, 0, 1), false);
  [s, c].forEach(z => mood(z, 80)); assert.equal(DM.govVote(G, 0, 'war').ok, true); DM.declareWar(G, 0, 1); assert.ok(DM.dipWar(G, 0, 1));
});
