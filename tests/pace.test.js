// 🧪 👑 Regni: 🕊️ la pace coi bot (js/pace.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const setup = (np = 3, round = 20) => {
  const G = testGame({ np }); G.regni = 1; G.p = 0; for (let i = 1; i < np; i++) DM.setBot(G, i, 'normale');
  DM.dipSetup(G); G.round = round; G.units = []; G.sites.forEach(s => { s.inv.mon = 0; });
  return G;
};
const strong = (G, o, n) => { G.units = G.units.filter(u => u.o !== o); for (let i = 0; i < n; i++) DM.addUnit(G, 'T', o, 5, 5); };
const rand = (v, f) => { const r = DM.rand; DM.rand = () => v; try { return f(); } finally { DM.rand = r; } };

test('🕊️ In Regni i bot cominciano in pace con tutti e fino al giro 12 non attaccano', () => {
  const G = setup(3, 1); assert.equal(G.dw.length, 0); assert.ok(DM.noWar(G, 0, 1) && DM.noWar(G, 1, 2));
  strong(G, 1, 30); G.round = 11; rand(0, () => DM.botDiplo(G, 1)); assert.equal(G.dw.length, 0);
  DM.BP.cm = 999; G.round = 12; rand(0, () => DM.botDiplo(G, 1)); assert.equal(G.dw.length, 1); assert.equal(G.dw[0].a, 1);
  G.round = 30; rand(0, () => DM.botDiplo(G, 1)); assert.equal(G.dw.length, 1, 'una guerra alla volta'); DM.BP.cm = 25;
});

test('🕊️ Il bot attacca solo chi è più debole, ma più a lungo è in pace meno pretende', () => {
  const G = setup(2, 13); strong(G, 0, 5); strong(G, 1, 5); DM.BP.cm = 999;
  assert.equal(DM.botTarget(G, 1), -1); G.round = 30; assert.equal(DM.botTarget(G, 1), 0);
  strong(G, 1, 0); G.round = 90; assert.equal(DM.botTarget(G, 1), -1); DM.BP.cm = 25;
});

test('🕊️ La pace: no se è appena cominciata o se vince, sì se perde; poi 10 giri di tregua', () => {
  const G = setup(2); DM.declareWar(G, 0, 1); strong(G, 0, 10); strong(G, 1, 2);
  assert.match(DM.askPeace(G, 0, 1), /dice di no: la guerra è appena cominciata \(riprova tra 4 giri\)/); assert.ok(DM.dipWar(G, 0, 1));
  G.round += 4; strong(G, 1, 30); assert.match(DM.askPeace(G, 0, 1), /pensa di vincere/);
  strong(G, 1, 10); assert.match(DM.askPeace(G, 0, 1), /vuole ancora combattere/);
  strong(G, 1, 2); assert.match(DM.askPeace(G, 0, 1), /hanno fatto la pace/); assert.ok(DM.noWar(G, 0, 1)); assert.equal(G.pax['0:1'], 24);
  strong(G, 1, 60); DM.BP.cm = 999; G.round = 33; assert.equal(DM.botTarget(G, 1), -1); G.round = 34; assert.equal(DM.botTarget(G, 1), 0); DM.BP.cm = 25;
});

test('🕊️ Una guerra lunga stanca: dopo 12 giri accetta anche alla pari', () => {
  const G = setup(2); DM.declareWar(G, 1, 0); strong(G, 0, 5); strong(G, 1, 5); G.round += 11;
  assert.match(DM.askPeace(G, 0, 1), /no/); G.round++; assert.match(DM.askPeace(G, 0, 1), /fatto la pace/);
});

test('🕊️ Un bot che perde di brutto propone la pace a te (e tu decidi)', () => {
  const G = setup(2); DM.declareWar(G, 0, 1); strong(G, 0, 20); strong(G, 1, 1); G.round += 4;
  rand(.99, () => DM.botDiplo(G, 1)); const r = G.reqs.find(z => z.k === 'peace'); assert.equal(r.from, 1); assert.deepEqual(r.to, [0]);
  DM.answerReq(G, r.id, 0, false); G.round += 5; rand(.99, () => DM.botDiplo(G, 1)); assert.ok(!(G.reqs || []).some(z => z.k === 'peace'), 'non insiste subito');
  G.round++; rand(.99, () => DM.botDiplo(G, 1)); assert.match(DM.answerReq(G, G.reqs.find(z => z.k === 'peace').id, 0, true), /fatto la pace/);
});

test('🕊️ Fuori da Regni non cambia niente', () => {
  const G = testGame({ np: 2 }); DM.setBot(G, 1, 'normale'); DM.dipSetup(G); assert.ok(DM.dipWar(G, 0, 1)); G.round = 50;
  assert.match(DM.askPeace(G, 0, 1), /i bot non fanno la pace/); DM.botDiplo(G, 1); assert.equal(G.bd, undefined);
});
