// 👑 Regni: 🎭 le culture (js/cultura.js).
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const regni = (types = ['lab', 'prol', 'guer']) => {
  const G = testGame({ np: 3 }); G.regni = 1; G.p = 0; G.round = 25; G.events = [];
  types.forEach((t, o) => { if (t) G.players[o].cu = { t, n: 'P' + o }; });
  DM.foodInit(G); DM.ctTurn(G, 0); DM.cuTurn(G, 0); return G;
};
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, (m || '') + ' ' + a + ' ≠ ' + b);

test('La scelta: una volta sola, nome pulito e unico; vuoto = a caso; i bot a caso; fuori da Regni niente', () => {
  const G = regni([]); assert.ok(DM.cuNeeds(G, 0));
  assert.ok(DM.cuChoose(G, 0, 'boh', 'Velari').err); assert.match(DM.cuChoose(G, 0, 'lab', 'Velari').msg, /Velari.*Laboriosa/);
  assert.ok(!DM.cuNeeds(G, 0)); assert.ok(DM.cuChoose(G, 0, 'guer', 'Altri').err);
  assert.match(DM.cuChoose(G, 1, 'lab', 'velari').err, /già/); assert.ok(!DM.cuChoose(G, 1, 'lab', '').err); assert.ok(G.players[1].cu.n !== 'Velari');
  DM.setBot(G, 2, 'normale'); assert.ok(!DM.cuNeeds(G, 2)); DM.cuTurn(G, 0); assert.ok(G.players[2].cu.t);
  const N = testGame({ np: 2 }); assert.ok(!DM.cuNeeds(N, 0)); assert.ok(DM.cuChoose(N, 0, 'lab', 'X').err);
});

test('Il miscuglio: la più diffusa dà pro e contro, le altre sopra il 20% metà del pro', () => {
  const G = regni(), c = DM.capitalOf(G, 0);
  c.cu = { 0: 40, 1: 30, 2: 30 }; const f = DM.cuFx(G, c);   // l'esempio deciso insieme
  near(f.mine, .1); near(f.grow, 0); near(f.dmg, .05); assert.equal(f.eat, undefined);
  assert.equal(DM.cuFxText(G, c), 'miniere +10% · danno +5%');
  c.cu = { 0: 80, 1: 20 }; assert.equal(DM.cuFx(G, c).grow, -.5, 'il 20% giusto non basta');
  c.cu = { 0: 75, 1: 25 }; near(DM.cuFx(G, c).grow, 0);
  G.players[1].cu.t = 'lab'; c.cu = { 0: 60, 1: 40 }; near(DM.cuFx(G, c).mine, .1, 'lo stesso tipo non si somma'); assert.ok(DM.cuMix(G, c)[1].twin);
});

test('Città conquistata: tiene la sua cultura, la tua sale di 1 a giro; nelle altre di 1 ogni 4; somma sempre 100', () => {
  const G = regni(), s = DM.addSite(G, 1, 'citta', 25, 30); DM.cuTurn(G, 0); assert.deepEqual(s.cu, { 1: 100 });
  s.o = 0; for (let i = 0; i < 10; i++) DM.cuTurn(G, 0); near(s.cu[0], 10); near(s.cu[1], 90);
  let m = ''; for (let i = 0; i < 41; i++) m += DM.cuTurn(G, 0); assert.match(m, /più diffusa/); near(s.cu[0], 51);
  for (let i = 0; i < 60; i++) DM.cuTurn(G, 0); assert.deepEqual(s.cu, { 0: 100 }); assert.equal(s.cuQ, undefined);
  const c = DM.capitalOf(G, 0); c.cu = { 0: 75, 1: 15, 2: 10 }; for (let i = 0; i < 4; i++) DM.cuTurn(G, 0);
  near(c.cu[0], 76); near(c.cu[0] + c.cu[1] + c.cu[2], 100); near(c.cu[1] / c.cu[2], 1.5);
});

test('Rabbia fino a +15 e Mercanti +5 con due culture', () => {
  const G = regni(), c = DM.capitalOf(G, 0), a = DM.ctAnger(G, c).v, m = DM.ctTargets(G, c).m.t;
  c.cu = { 0: 20, 1: 80 }; const A = DM.ctAnger(G, c); assert.equal(A.v, a + 12); assert.ok(A.why.some(w => /cultura diversa/.test(w))); assert.equal(DM.ctTargets(G, c).m.t, m);
  c.cu = { 1: 100 }; assert.equal(DM.ctAnger(G, c).v, a + 15);
  c.cu = { 0: 60, 1: 40 }; assert.equal(DM.ctTargets(G, c).m.t, m + 5);
});

test('Gli effetti: campi, pesca, miniere, soldi, cibo, Banco, prezzo delle truppe', () => {
  const val = t => {
    const G = regni([t, null, null]), c = DM.capitalOf(G, 0), f = { id: 1, o: 0, k: 'campo', x: 15.6, y: 20.6, a: 0 };
    const mi = DM.addSite(G, 0, 'min', 16, 21, { mt: 'ferro' });
    return { field: DM.fieldYield(G, f, 'aut'), mine: DM.mineMul(G, mi), money: DM.incomeMul(G, c), eat: DM.eatMul(G, c), grow: DM.growMul(G, c), bank: DM.bankPrice(G, 'ferro', c), bank0: DM.bankPrice(G, 'ferro'), sol: DM.costOf(G, 'S', c)[0].m, reti: DM.fishYield(G, { o: 0, k: 'reti', x: 30, y: 20 }, 'est'), r: JSON.stringify(DM.costOf(G, 'T', c)[0].r) };
  };
  const b = val(null), r1 = v => Math.round(v * 10) / 10;
  assert.equal(val('cont').field, r1(b.field * 1.1)); near(val('cont').money, b.money * .9);
  near(val('lab').mine, b.mine * 1.1); near(val('lab').grow, .5); near(val('prol').grow, 2); near(val('prol').eat, 1.1); near(val('guer').mine, .9);
  assert.equal(val('merc').bank, Math.round(b.bank * 1.2)); assert.equal(val('merc').bank0, b.bank0); assert.equal(val('merc').sol, b.sol * 1.1); assert.equal(val('merc').r, b.r);
  assert.equal(val('mar').reti, r1(b.reti * 1.1));
});

test('Le truppe nate in città: danno e passo restano; comprare al Banco e in città usa il prezzo giusto', () => {
  const G = regni(['guer', 'mar', null]), c = DM.capitalOf(G, 0); G.players[0].res.S = 1;
  DM.deploy(G, 'S', c.x + .5, c.y); const u = G.units[G.units.length - 1]; assert.deepEqual(u.cu, [1.1, 1]); assert.equal(DM.cuUnitText(u), 'danno +10%');
  near(DM.hitMul(G, u, null) / DM.hitMul(G, Object.assign({}, u, { cu: undefined }), null), 1.1);
  c.inv.mon = 1e6; ['rame', 'piombo'].forEach(m => { c.inv.mat[m] = 1e5; }); DM.buy(G, c, 'S'); assert.deepEqual(G.units[G.units.length - 1].cu, [1.1, 1], 'comprata: nasce subito in città');
  const v = DM.addUnit(G, 'S', 1, 20, 20), s0 = DM.speedAt(G, v, 20, 20); v.cu = [1, .9]; near(DM.speedAt(G, v, 20, 20), Math.round(s0 * 90) / 100);
  G.players[0].cu.t = 'merc'; c.inv.mon = 1e6; ['rame', 'piombo', 'ferro'].forEach(m => { c.inv.mat[m] = 1e5; }); const m0 = c.inv.mon, p = DM.costOf(G, 'S', c)[0].m; DM.buy(G, c, 'S'); assert.equal(c.inv.mon, m0 - p); assert.equal(p, 5500);
  const m1 = c.inv.mon; DM.sell(G, c, 'ferro', 1); assert.equal(c.inv.mon - m1, DM.bankPrice(G, 'ferro', c));
});

test('Con i bot si va avanti molti giri senza errori: ognuno ha la sua cultura e le percentuali fanno sempre 100', () => {
  const G = regni([]); G.players.forEach((q, o) => DM.setBot(G, o, 'normale'));
  for (let i = 0; i < 90; i++) DM.endTurn(G);
  assert.ok(G.players.every(q => q.cu)); G.sites.filter(s => s.cu).forEach(s => near(Object.values(s.cu).reduce((a, b) => a + b, 0), 100));
  assert.equal(new Set(G.players.map(q => q.cu.n)).size, 3);
});

test('📜 Tolleranza e Cultura unica: velocità, rabbia, contentezza; mai insieme; dal giro dopo', () => {
  const mk = law => { const G = regni(), s = DM.addSite(G, 1, 'citta', 25, 30); DM.ctTurn(G, 0); DM.cuTurn(G, 0); s.o = 0; DM.ctTurn(G, 0); DM.cuTurn(G, 0); s.cu = { 0: 20, 1: 80 };
    if (law) { assert.ok(DM.lawToggle(G, law).msg); assert.equal(DM.cuSpeed(G, s), 1, 'non ancora'); } G.round++; return { G, s, c: DM.capitalOf(G, 0) }; };
  const a = mk(''), t = mk('toll'), u = mk('unica'), ang = z => DM.ctAnger(z.G, z.s).v, T = (z, s, k) => DM.ctTargets(z.G, s)[k].t;
  assert.deepEqual([a, t, u].map(z => DM.cuSpeed(z.G, z.s)), [1, .5, 2]);
  assert.deepEqual([a, t, u].map(z => DM.cuSpeed(z.G, z.c)), [.25, .125, .5]);
  assert.deepEqual([a, t, u].map(z => DM.cuAnger(z.G, z.s)), [12, 6, 12]);
  assert.deepEqual([a, t, u].map(z => DM.cuForced(z.G, z.s)), [0, 0, 10]); assert.equal(DM.cuForced(u.G, u.c), 0);
  assert.ok(DM.ctAnger(u.G, u.s).why.some(w => /Cultura unica/.test(w)) && ang(t) < 100);
  assert.equal(T(t, t.s, 'c'), T(a, a.s, 'c') + 3); assert.equal(T(t, t.c, 'c'), T(a, a.c, 'c'), 'una cultura sola: niente premio');
  assert.equal(T(u, u.c, 'n'), T(a, a.c, 'n') + 10);
  assert.match(DM.lawToggle(t.G, 'unica').err, /contrario/); assert.ok(DM.lawToggle(t.G, 'toll').msg); assert.ok(DM.lawToggle(t.G, 'unica').msg);
  DM.cuTurn(u.G, 0); near(u.s.cu[0], 22);
});
