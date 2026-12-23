// 🧪 👑 Regni: 🏆 le classifiche (js/classifiche.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const calm = f => { const r = DM.rand; DM.rand = () => .99; try { return f(); } finally { DM.rand = r; } };
// 3 regni: 0 con Milano (Capitale) e Tolosa, 1 e 2 con la sola Capitale
const setup = () => {
  const G = testGame({ np: 3 }); G.regni = 1; G.p = 0; G.round = 30; G.events = [];
  ['lab', 'prol', 'guer'].forEach((t, i) => { G.players[i].cu = { t, n: ['Velari', 'Orbani', 'Norreni'][i] }; });
  const a = DM.capitalOf(G, 0), b = DM.addSite(G, 0, 'citta', 15, 28); a.name = 'Milano'; b.name = 'Tolosa';
  DM.foodInit(G); DM.ctTurn(G, 0); DM.cuTurn(G, 0); DM.storySetup(G); DM.dyScan(G); G.players.forEach((q, o) => { q.dy.K.r0 = 5 + o; q.dy.K.end = 999; });
  G.sites.forEach(s => { if (s.inv) s.inv.mon = 0; });
  return { G, a, b, c: DM.capitalOf(G, 1), d: DM.capitalOf(G, 2) };
};
const list = (G, t, v, who = 0) => DM.clasList(G, t, v, who);
const short = L => L.map(z => z.pos + ' ' + z.n);

test('🏆 Le classifiche ci sono solo in Regni; fuori dall’epoca di oggi solo Stati e Città', () => {
  const { G } = setup(); assert.deepEqual(DM.clasTabs(G).map(t => t.k), ['stati', 'citta', 'rel', 'cult', 're']);
  G.regni = 0; assert.deepEqual(DM.clasTabs(G), []); assert.deepEqual(list(G, 'stati', 'soldi'), []); G.regni = 1;
  const m = DM.mode; try { DM.mode = 'antica'; assert.deepEqual(DM.clasTabs(G).map(t => t.k), ['stati', 'citta']); assert.ok(!DM.clasTabs(G)[1].L.some(z => z.k === 'cont' || z.k === 'rab')); } finally { DM.mode = m; }
});

test('🏆 Stati: dal primo all’ultimo, a pari merito stessa posizione, chi è fuori non c’è', () => {
  const { G, a, b, c, d } = setup(); a.inv.mon = 1000; b.inv.mon = 500; c.inv.mon = 1500; d.inv.mon = 200;
  assert.deepEqual(short(list(G, 'stati', 'soldi')), ['1 ' + G.names[0], '1 ' + G.names[1], '3 ' + G.names[2]]);
  assert.equal(list(G, 'stati', 'soldi')[0].v, '1.500 soldi'); assert.equal(list(G, 'stati', 'citta')[0].v, '2 città');
  const n = G.units.filter(u => u.o === 2).length; DM.addUnit(G, 'S', 2, 15, 31); assert.equal(G.units.filter(u => u.o === 2).length, n + 1); assert.equal(list(G, 'stati', 'eser')[0].o, 2);
  G.players[1].out = true; assert.deepEqual(list(G, 'stati', 'soldi').map(z => z.o), [0, 2]);
});

test('🏆 La posizione la vedono tutti, il numero solo il padrone e gli alleati; alla fine si svela', () => {
  const { G, c } = setup(); c.inv.mon = 9000; const at = who => list(G, 'stati', 'soldi', who).find(z => z.o === 1);
  assert.equal(at(0).pos, 1); assert.equal(at(0).v, ''); assert.equal(at(1).v, '9.000 soldi'); assert.equal(at(1).mine, true); assert.equal(at(0).mine, false);
  const al = DM.allied; try { DM.allied = (g, x, y) => x + y === 1; assert.equal(at(0).v, '9.000 soldi'); assert.equal(at(2).v, ''); } finally { DM.allied = al; }
  assert.equal(at(-1).v, '9.000 soldi', 'solo bot: si guarda tutto'); G.phase = 'over'; assert.equal(at(0).v, '9.000 soldi');
});

test('🏆 Città: contentezza e rabbia; le città abbandonate e gli Accampamenti non contano', () => {
  const { G, a, b, c, d } = setup(); [a, b, c, d].forEach((s, i) => { s.ct = s.ct || {}; ['c', 'l', 'm', 'g', 'n'].forEach(k => { s.ct[k] = [60, 20, 80, 40][i]; }); });
  assert.deepEqual(list(G, 'citta', 'cont').map(z => z.id), [c.id, a.id, d.id, b.id]); assert.equal(list(G, 'citta', 'cont')[1].v, '60 su 100'); assert.equal(list(G, 'citta', 'rab')[0].n, 'Tolosa');
  DM.addSite(G, 0, 'acc', 18, 24); assert.equal(list(G, 'citta', 'pop').length, 4); b.ab = 1; assert.equal(list(G, 'citta', 'pop').length, 3);
});

test('🏆 Religioni e culture: la gente si conta dalle percentuali', () => {
  const { G, a, b, c } = setup(); assert.deepEqual(list(G, 'rel', 'fedeli'), []); a.pop = 6000; b.pop = 3000; c.pop = 6000;
  G.rel = [{ id: 1, n: 'Voce del Mare', g: [], c: a.id }, { id: 2, n: 'Fede del Sole', g: [], c: c.id }]; a.rel = { 1: 50 }; b.rel = { 1: 10 }; c.rel = { 2: 90 };
  assert.deepEqual(list(G, 'rel', 'fedeli').map(z => z.n + ' ' + z.v), ['Fede del Sole 5.400 seguaci', 'Voce del Mare 3.300 seguaci']); assert.deepEqual(list(G, 'rel', 'citta').map(z => z.id), [1, 2]); assert.deepEqual(list(G, 'rel', 'fedeli').map(z => z.mine), [false, true]);
  b.cu = { 0: 60, 1: 40 }; const L = list(G, 'cult', 'gente', 1); assert.equal(L.find(z => z.o === 1).v, '7.200 persone'); assert.equal(L.find(z => z.o === 0).v, ''); assert.equal(list(G, 'cult', 'citta', 1).find(z => z.o === 1).pos, 1);
});

test('🏆 Re: chi regna e chi ha regnato; il nome di un sovrano straniero solo coi coloni nella sua Capitale', () => {
  const { G, a, b, c } = setup(), K = G.players[0].dy.K, n = K.n; b.ctConq = 20;
  assert.deepEqual(list(G, 're', 'regno').map(z => z.o), [0, 1, 2]); assert.equal(list(G, 're', 'regno')[0].v, '25 giri'); assert.equal(list(G, 're', 'regno')[1].n, 'Un sovrano di ' + G.names[1]);
  assert.deepEqual(list(G, 're', 'conq').map(z => z.v), ['1 città']); c.cu = { 1: 70, 0: 30 }; c.colG = { 0: { n: 4, i: 0, u: 0 } }; assert.match(list(G, 're', 'regno')[1].n, new RegExp(G.players[1].dy.K.n));
  // muore: resta in classifica col soprannome, e il suo successore riparte da zero
  G.players[0].dy.kids = [{ n: 'Ottone', f: 0, t: 'sag', b: 0 }]; K.end = 60; G.round = 60; calm(() => DM.dyTurn(G, 0)); G.round = 63;
  const L = list(G, 're', 'regno').filter(z => z.o === 0); assert.equal(L.length, 2); assert.match(L[0].n, new RegExp('^(Re|Regina) ' + n)); assert.equal(L[0].v, '55 giri'); assert.equal(L[0].now, false); assert.equal(L[1].v, '3 giri'); assert.equal(L[1].now, true);
  G.gov = G.gov || {}; const k = G.players[0].dy.K.n; G.players[0].dy.t = 'mil'; DM.govCoup(G, 0); assert.ok(G.kings.some(z => z.t.startsWith('Generale ' + k)), 'il titolo di prima del cambio');
  void a;
});

test('🏆 Le frecce: rispetto all’inizio del giro prima; si salvano con la partita', () => {
  const { G, a, b, c, d } = calm(setup); a.inv.mon = 3000; c.inv.mon = 2000; d.inv.mon = 1000;   // dadi fermi anche qui: sennò a volte le rendite del giro scambiano due stati
  const up = () => list(G, 'stati', 'soldi').map(z => z.o + ':' + z.up).join(' '); assert.equal(up(), '0:0 1:0 2:0', 'niente da confrontare');
  const turn = () => calm(() => { G.sites.forEach(s => { s.k0 = s.inv && s.inv.mon; }); DM.endTurn(G); G.sites.forEach(s => { if (s.inv) s.inv.mon = s.k0; }); });
  turn(); assert.ok(G.clas); assert.equal(up(), '0:0 1:0 2:0'); d.inv.mon = 9000; assert.equal(up(), '2:2 0:-1 1:-1');
  turn(); turn(); assert.equal(G.round, 31); assert.equal(up(), '2:2 0:-1 1:-1', 'si vede ancora per tutto il giro dopo');
  turn(); turn(); turn(); assert.equal(G.round, 32); assert.equal(up(), '2:0 0:0 1:0'); void b;
  const N = testGame({ np: 2 }); DM.endTurn(N); assert.equal(N.clas, undefined, 'fuori da Regni niente');
  const V = DM.newGame({ isl: 1 }, 3); V.clas = { a: { 'stati.soldi': { 0: 2 } }, b: {} }; V.kings = [{ o: 0, r0: 1, t: 'Re Ottone', n: 40, c: 0 }]; const W = DM.deserialize(DM.serialize(V)); assert.deepEqual(W.clas, V.clas); assert.deepEqual(W.kings, V.kings);
});
