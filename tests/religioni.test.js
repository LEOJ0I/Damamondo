// 👑 Regni: 🕯️ le religioni (js/religioni.js).
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-2, a + ' ≠ ' + b);
const setup = () => {
  const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = 25; G.events = [];
  G.players[0].cu = { t: 'prol', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' };
  const a = DM.capitalOf(G, 0), b = DM.addSite(G, 0, 'citta', 15, 28); b.name = 'Tolosa';
  DM.foodInit(G); DM.ctTurn(G, 0); DM.cuTurn(G, 0); a.pop = 6000; b.pop = 3000; b.qMiss = 20;
  return { G, a, b };
};
const rel = (G, id, g) => { const R = { id, n: 'Culto ' + id, g, c: 0, r: 1 }; (G.rel = G.rel || []).push(R); G.relN = id; return R; };
const rand = (v, f) => { const old = DM.rand; DM.rand = typeof v === 'function' ? v : () => v; try { return f(); } finally { DM.rand = old; } };
const temple = (G, s) => G.fields.push({ id: 900 + s.id, o: s.o, k: 'tempio', x: s.x, y: s.y, a: 0, c: s.id });

test('Nascita: probabilità, 2 doni diversi, 10% della città, nessun limite, nomi tutti diversi', () => {
  const { G, a } = setup();
  assert.equal(DM.relChance(G, a), .01); temple(G, a); assert.equal(DM.relChance(G, a), .03); G.round = 9; assert.equal(DM.relChance(G, a), 0); G.round = 25;
  assert.match(rand(0, () => DM.relTurn(G, 0)), /nasce una religione/); assert.equal(G.rel.length, 2); assert.equal(a.rel[1], 10);
  near(DM.relChance(G, a), .0075); a.rel = { 1: 90 }; near(DM.relChance(G, a), .003);
  for (let i = 0; i < 120; i++) { const R = DM.relBorn(G, a); assert.equal(new Set(R.g).size, 2); assert.ok(R.n.length <= DM.NAME_MAX, R.n); }
  assert.equal(new Set(G.rel.map(z => z.n)).size, 122);
  assert.ok(Object.values(a.rel).reduce((x, y) => x + y, 0) <= 100.01);
  G.regni = 0; assert.equal(DM.relTurn(G, 0), '');
});

test('Si diffonde: +1 a giro (+2 col Tempio), un quarto contro le altre; nelle città vicine mezzo punto, 1 con la strada, anche straniere', () => {
  const { G, a, b } = setup(); rel(G, 1, ['fish', 'trip']); rel(G, 2, ['fish', 'dmg']); a.rel = { 1: 30 };
  const go = () => rand(.99, () => DM.relTurn(G, 0));
  assert.match(go(), /arriva a Tolosa/); near(a.rel[1], 31); near(b.rel[1], .5);
  G.roads.push({ a: a.id, b: b.id, o: 0 }); delete b.rel; go(); near(b.rel[1], 1); G.roads.length = 0;
  temple(G, a); go(); near(a.rel[1], 34);
  b.rel = { 2: 100 }; a.rel = { 1: 100 }; go(); near(a.rel[1], 99.5); near(b.rel[2], 99.5); G.fields = G.fields.filter(f => f.k !== 'tempio');
  const c = DM.addSite(G, 1, 'citta', 22, 24); c.pop = 3000; a.rel = { 1: 50 }; delete b.rel; rand(.99, () => DM.relTurn(G, 1)); near(c.rel[1], .5);
});

test('I doni: interi dalla più diffusa, metà dalle altre, niente sotto il 20%, mai due volte', () => {
  const { G, a } = setup(); rel(G, 1, ['field', 'money']); rel(G, 2, ['money', 'grow']); rel(G, 3, ['dmg', 'fish']);
  a.rel = { 1: 50, 2: 25, 3: 20 }; const m0 = DM.cuFx(G, a);
  assert.deepEqual(DM.relFx(G, a), { field: .05, money: .05, grow: .125 }); near(DM.cuMul(G, a, 'field'), 1.05); near(DM.cuMul(G, a, 'grow'), (1 + (m0.grow || 0)) * 1.125);
  a.rel = { 1: 20 }; assert.deepEqual(DM.relFx(G, a), {});
});

test('🛡️ Protezione: vita +10% e poi via; 🕊️ Pace; 🧳 Pellegrini; la vita di base non si gonfia', () => {
  const { G, a, b } = setup(); rel(G, 1, ['hp', 'calm']); rel(G, 2, ['trip', 'dmg']); const m = DM.maxHp(a), v = DM.ctAnger(G, a).v;
  a.rel = { 1: 50 }; rand(.99, () => DM.relTurn(G, 0)); assert.equal(DM.maxHp(a), Math.round(m * 1.1)); assert.equal(a.hp, Math.round(m * 1.1)); assert.equal(DM.maxHp0(a), m);
  assert.equal(DM.relCalm(G, a), -5); assert.ok(DM.ctAnger(G, a).v <= Math.max(0, v - 5));
  a.rel = { 2: 50 }; rand(.99, () => DM.relTurn(G, 0)); assert.equal(DM.maxHp(a), m); assert.equal(a.hp, m);
  const t = DM.colTrip(G, b, a).giri; assert.equal(DM.colTrip(G, a, b).giri, Math.ceil(t / 2));
});

test('La religione del regno e la rabbia dove la più diffusa è un’altra', () => {
  const { G, a, b } = setup(); rel(G, 1, ['fish', 'dmg']); rel(G, 2, ['fish', 'dmg']); assert.equal(DM.relState(G, 0), null);
  a.rel = { 1: 60 }; b.rel = { 2: 80 }; const S = DM.relState(G, 0); assert.equal(S.id, 1); near(S.v, 40);
  assert.equal(DM.relAnger(G, a), 0); assert.equal(DM.relAnger(G, b), 8); assert.ok(DM.ctAnger(G, b).why.some(w => /religione diversa/.test(w)));
});

test('I coloni portano la religione più diffusa; chi parte manca dalla sua città', () => {
  const { G, a, b } = setup(); rel(G, 1, ['fish', 'dmg']); a.rel = { 1: 50 };
  const c = DM.colSend(G, a, b).c; assert.equal(c.re, 1); near(a.rel[1], 2500 / 5500 * 100);
  G.round = c.r1; DM.colTurn(G, 0); near(b.rel[1], 500 / 3500 * 100);
  G.round += 3; a.rel = { 1: 15 }; const d = DM.colSend(G, a, b).c; assert.equal(d.re, undefined); near(a.rel[1], 15 * 5500 / 5000);
  const w = b.rel[1]; G.round = d.r1; DM.colTurn(G, 0); near(b.rel[1], w * 3500 / 4000);
});

test('Il nome lo cambia solo chi ha la città dove è nata; resta nel salvataggio', () => {
  const { G, a } = setup(), R = DM.relBorn(G, a);
  assert.match(DM.relRename(G, R.id, 'Via del Vento'), /Via del Vento/); assert.equal(R.n, 'Via del Vento'); assert.match(DM.relRename(G, R.id, '<>'), /non va bene/);
  a.o = 1; assert.match(DM.relRename(G, R.id, 'Altro'), /solo chi ha/); a.o = 0;
  const S = DM.newGame({}, 5); DM.setPlayers(S, 2); S.rel = [R]; S.relN = 1; assert.deepEqual(DM.deserialize(DM.serialize(S)).rel, [R]);
});

test('Il Tempio: 15.000 soldi, uno per città', () => { assert.equal(DM.FIELD.tempio.m, 15000); assert.equal(DM.FIELD.tempio.max, 1); assert.ok(DM.CITY_B.includes('tempio')); });

test('Con i bot si va avanti 60 giri: le percentuali restano giuste', () => {
  const G = testGame({ np: 3 }); G.regni = 1; G.round = 12; G.bots = ['normale', 'normale', 'normale']; DM.foodInit(G); const old = DM.RE.born; DM.RE.born = .1;
  try { for (let i = 0; i < 180; i++) { DM.endTurn(G); G.sites.forEach(s => { if (s.rel) { const t = Object.values(s.rel).reduce((x, y) => x + y, 0); assert.ok(t <= 100.01 && Object.values(s.rel).every(v => v > 0), JSON.stringify(s.rel)); } }); } } finally { DM.RE.born = old; }
  assert.ok(G.rel && G.rel.length > 2);
});

// ---- passo 2: 🙏 i Sacerdoti ----
const law = (G, k) => { G.players[0].laws = { on: k ? { [k]: 1 } : {}, off: {} }; };

test('🙏 I Sacerdoti ci sono solo dove i credenti superano il 20%; le altre città restano a 5 classi', () => {
  const { G, a, b } = setup(); rel(G, 1, ['fish', 'dmg']); rel(G, 2, ['fish', 'dmg']); a.rel = { 1: 12, 2: 9 }; b.rel = { 1: 20 };
  DM.ctTurn(G, 0); assert.ok(a.ct.p > 0); assert.equal(b.ct.p, undefined); assert.equal(DM.ctInfo(G, a).length, 6); assert.equal(DM.ctInfo(G, b).length, 5);
  const M = DM.ctAverage(G, 0); assert.equal(M.length, 6); assert.equal(M[5].v, Math.round(a.ct.p));
  delete a.rel; DM.ctTurn(G, 0); assert.equal(a.ct.p, undefined); assert.equal(DM.ctInfo(G, a).length, 5);
});

test('🙏 Che cosa li fa contenti: Tempio, religione del regno, leggi; un’altra religione no (salvo Tolleranza)', () => {
  const { G, a } = setup(); rel(G, 1, ['fish', 'dmg']); rel(G, 2, ['fish', 'dmg']); a.rel = { 1: 50 }; DM.ctTurn(G, 0); law(G);
  const T = () => DM.ctTargets(G, a).p, base = T().t, d = f => { f(); return T().t - base; };
  assert.equal(d(() => temple(G, a)), 10); assert.equal(d(() => { a.rel = { 1: 61 }; }), 20); assert.equal(d(() => { a.rel = { 1: 61, 2: 25 }; }), 10);
  a.rel = { 1: 50 }; G.fields = G.fields.filter(f => f.k !== 'tempio');
  assert.equal(d(() => law(G, 'unica')), 10); assert.equal(d(() => law(G, 'integ')), -10); a.rel = { 1: 50, 2: 25 }; assert.equal(d(() => law(G)), -10); assert.equal(d(() => law(G, 'toll')), -10);
  assert.ok(T().why.every(w => !/altre religioni/.test(w)));
});

test('🙏 Molto contenti: la religione va al doppio; arrabbiati: a metà; anche verso le città vicine', () => {
  const go = v => { const { G, a, b } = setup(); rel(G, 1, ['fish', 'trip']); a.rel = { 1: 30 }; a.ct.p = v; rand(.99, () => DM.relTurn(G, 0)); return [a.rel[1], b.rel[1]]; };
  assert.deepEqual([go(60), go(81), go(29)], [[31, .5], [32, 1], [30.5, .25]]);
});

test('🙏 Le proteste: +10 di rabbia nelle città vicine per 4 giri, niente ribelli; la rabbia conta 6 classi', () => {
  const { G, a, b } = setup(); G.units = []; rel(G, 1, ['fish', 'dmg']); a.rel = { 1: 50 }; DM.CLASSES.forEach(c => { a.ct[c.k] = 10; }); a.ct.p = 70; const v = DM.ctAnger(G, a).why[0]; assert.match(v, /80 dalle classi/);
  a.ct.p = 5; const w = DM.ctAnger(G, b).v; DM.rivTurn(G, 0); assert.equal(a.riv.k, 'p'); G.round = a.riv.at; assert.match(DM.rivTurn(G, 0), /Proteste dei Sacerdoti/);
  assert.equal(DM.ctAnger(G, b).v, w + 10); assert.equal(DM.rivProtest(G, a), 0); assert.equal(G.units.filter(u => u.reb).length, 0); assert.match(DM.rivText(G, a), /ancora per 4 giri/);
  G.round += 3; DM.rivTurn(G, 0); assert.ok(a.riv); G.round++; assert.match(DM.rivTurn(G, 0), /sono finite/); assert.equal(a.riv, undefined); assert.equal(DM.ctAnger(G, b).v, w);
});
