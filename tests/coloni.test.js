// 👑 Regni: 🧳 i coloni nel proprio regno (js/coloni.js).
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-3, a + ' ≠ ' + b);
const setup = (x = 15, y = 28, map) => {
  const G = testGame(Object.assign({ np: 2 }, map || {})); G.regni = 1; G.p = 0; G.round = 25; G.events = [];
  G.players[0].cu = { t: 'lab', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' };
  const a = DM.capitalOf(G, 0), b = DM.addSite(G, 0, 'citta', x, y); b.name = 'Tolosa';
  DM.foodInit(G); DM.ctTurn(G, 0); DM.cuTurn(G, 0); a.pop = 6000; b.pop = 3000; b.cu = { 1: 100 }; b.cuO = 0; b.cuQ = 1; b.qMiss = 20;
  return { G, a, b };
};
const at = (G, r) => { G.round = r; return DM.colTurn(G, 0); };

test('Un gruppo: 500 abitanti veri, viaggia, arriva e cambia la cultura (14%, 25%, 33%)', () => {
  const { G, a, b } = setup(), t = DM.colTrip(G, a, b).giri;
  assert.equal(t, Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 5));
  const seen = [];
  for (let i = 0; i < 3; i++) {
    const r = DM.colSend(G, a, b); assert.match(r.msg, /500 Velari partono.*Tolosa/); assert.equal(a.pop, 6000 - 500 * (i + 1)); assert.equal(b.pop, 3000 + 500 * i);
    assert.match(DM.colSend(G, a, b).err, /dal giro/);
    const r0 = G.round; if (t > 1) { at(G, r0 + t - 1); assert.equal(G.colo.length, 1); }
    assert.match(at(G, r0 + t), /arrivati a Tolosa/); assert.equal(G.colo.length, 0); seen.push(Math.round(b.cu[0])); G.round = r0 + 3;
  }
  assert.deepEqual(seen, [14, 25, 33]); assert.equal(b.pop, 4500); assert.deepEqual(a.cu, { 0: 100 }); near(b.cu[0] + b.cu[1], 100);
});

test('Portano la cultura più diffusa; chi parte manca davvero alla sua città', () => {
  const { G, a, b } = setup(); b.pop = 3000; b.cu = { 1: 60, 0: 40 };
  const c = DM.colSend(G, b, a).c; assert.equal(c.cu, 1); near(b.cu[1], 1300 / 2500 * 100); assert.equal(b.pop, 2500);
  at(G, c.r1); near(a.cu[1], 500 / 6500 * 100); assert.equal(a.pop, 6500);
});

test('Il viaggio: 1 giro ogni 5 cm, metà con la strada, doppio col mare', () => {
  const G = setup().G, P = (x, y) => ({ x, y }), land = DM.colTrip(G, P(10, 20), P(22, 20)); assert.deepEqual([land.giri, land.sea], [3, false]);
  const { G: H, a, b } = setup(15, 31); assert.equal(DM.colTrip(H, a, b).giri, 3); H.roads.push({ a: a.id, b: b.id, o: 0 }); assert.deepEqual([DM.colTrip(H, a, b).giri, DM.colTrip(H, a, b).road], [2, true]);
  const old = DM.bAt; DM.bAt = (g, x, y) => x > 13 && x < 17 ? 'S' : 'P';
  try { assert.deepEqual([DM.colTrip(G, P(10, 20), P(22, 20)).giri, DM.colTrip(G, P(10, 20), P(22, 20)).sea], [5, true]); } finally { DM.bAt = old; }
});

test('Non si può: pochi abitanti, niente posto (contando chi è in viaggio), città di altri, assedio', () => {
  const { G, a, b } = setup();
  a.pop = 1999; assert.match(DM.colError(G, a), /2\.000 abitanti/); a.pop = 2000; assert.equal(DM.colError(G, a), '');
  b.qMiss = 0; const free = DM.popLimit(G, b); b.pop = free - 500; assert.equal(DM.colError(G, a, b), ''); a.pop = 6000; DM.colSend(G, a, b); G.round += 3; assert.match(DM.colError(G, a, b), /Quartieri/);
  assert.ok(DM.colError(G, a, DM.capitalOf(G, 1))); assert.ok(DM.colSend(G, DM.capitalOf(G, 1), b).err); assert.ok(DM.colSend(G, a, undefined).err);
  G.sieges = [{ id: 9, c: a.id }]; assert.match(DM.colError(G, a), /assediata/); G.sieges = [];
  G.regni = 0; assert.ok(DM.colError(G, a, b));
});

test('Tornano indietro: città assediata, piena o presa; se anche casa è persa vanno nella città più vicina', () => {
  const { G, a, b } = setup(), c = DM.colSend(G, a, b).c, t = c.r1 - c.r0;
  G.sieges = [{ id: 9, c: b.id }]; assert.match(at(G, c.r1), /assediata.*indietro/); assert.equal(c.bk, 1); assert.equal(c.r1, 25 + 2 * t); G.sieges = [];
  assert.match(at(G, c.r1), /tornati/); assert.equal(a.pop, 6000); assert.equal(G.colo.length, 0);
  G.round = 40; const d = DM.colSend(G, a, b).c; b.o = 1; assert.match(at(G, d.r1), /non è più tua/); a.o = 1; a.k = 'citta';
  const e = DM.addSite(G, 0, 'citta', 20, 32); e.pop = 2000; assert.match(at(G, d.r1), /tornati/); assert.equal(e.pop, 2500);
});

test('Rabbia +5 per 3 giri se la gente è diversa; il gruppo resta nel salvataggio', () => {
  const { G, a, b } = setup(), v = DM.ctAnger(G, b).v, c = DM.colSend(G, a, b).c; at(G, c.r1);
  assert.ok(DM.ctAnger(G, b).why.some(w => /coloni/.test(w))); assert.equal(DM.colAnger(G, b), 5); G.round += 3; assert.equal(DM.colAnger(G, b), 0); assert.ok(v >= 0);
  const S = DM.newGame({}, 5); DM.setPlayers(S, 2); S.colo = [{ id: 1, o: 0 }]; S.coloN = 1; assert.deepEqual(DM.deserialize(DM.serialize(S)).colo, S.colo);
});

// ---- passo 4: negli altri regni ----
const abroad = () => {
  const { G, a } = setup(); G.dip = 1; G.dw = [];
  const b = DM.addSite(G, 1, 'citta', 36, 24); b.name = 'Orba'; b.pop = 3000; b.cu = { 1: 100 }; b.cuO = 1; b.qMiss = 20;
  a.inv.mon = 50000; b.inv.mon = 0; DM.ctTurn(G, 1); DM.cuTurn(G, 0);
  return { G, a, b };
};
const settle = (G, b, n, i) => { b.cu = { 1: 60, 0: 40 }; b.pop = 5000; b.colG = { 0: { n, i: i || 0, u: 0 } }; };

test('🌍 Il padrone risponde prima; chi manda paga 10.000, che arrivano col gruppo', () => {
  const { G, a, b } = abroad();
  assert.match(DM.colSend(G, a, b).msg, /Richiesta mandata/); assert.equal(a.pop, 6000); assert.equal(a.inv.mon, 50000);
  assert.ok(DM.colSend(G, a, b).err); assert.ok(DM.colForeign(G, a).find(t => t.s === b).wait);
  const r = DM.reqsFor(G, 1)[0]; assert.match(DM.reqText(G, r), /500 coloni a <b>Orba.*10\.000 soldi.*dal 0% al 14%/);
  assert.match(DM.answerReq(G, r.id, 1, true), /accoglie i coloni/); assert.equal(a.pop, 5500); assert.equal(a.inv.mon, 40000); assert.equal(b.inv.mon, 0);
  assert.match(at(G, G.colo[0].r1), /arrivati a Orba/); assert.equal(b.pop, 3500); assert.equal(b.inv.mon, 10000); assert.deepEqual(b.colG, { 0: { n: 1, i: 0, u: 0 } });
  G.round += 3; DM.colSend(G, a, b); assert.match(DM.answerReq(G, DM.reqsFor(G, 1)[0].id, 1, false), /detto di no/); assert.equal(G.colo.length, 0); assert.equal(a.pop, 5500);
});

test('🌍 Niente coloni in guerra; se scoppia durante il viaggio tornano coi soldi; se manca qualcosa al sì non partono', () => {
  const { G, a, b } = abroad(); DM.colSend(G, a, b); DM.answerReq(G, G.reqs[0].id, 1, true);
  DM.declareWar(G, 1, 0); delete a.colR; assert.match(DM.colError(G, a, b), /in guerra/); assert.equal(DM.colForeign(G, a).length, 0);
  const c = G.colo[0]; assert.match(at(G, c.r1), /siete in guerra/); at(G, c.r1); assert.equal(a.pop, 6000); assert.equal(a.inv.mon, 50000); assert.equal(b.colG, undefined);
  G.dw = []; G.round += 3; DM.colSend(G, a, b); a.inv.mon = 500; assert.match(DM.answerReq(G, G.reqs[0].id, 1, true), /non possono più partire/); assert.equal(G.colo.length, 0);
});

test('🌍 I bot: sì in pace fino al 30%, poi no', () => {
  const { G, a, b } = abroad(); G.bots = [null, 'normale']; b.cibo = 400;
  b.cu = { 1: 72, 0: 28 }; assert.match(DM.colSend(G, a, b).err, /troppi/);
  b.cu = { 1: 100 }; assert.match(DM.colSend(G, a, b).msg, /accetta/); assert.equal(G.colo.length, 1);
});

test('🏛️ Integrazione: 5% per gruppo a giro, contano come il popolo del padrone, chi li manda non lo vede; non si paga', () => {
  const { G, a, b } = abroad(); settle(G, b, 4, 0); G.players[1].laws = { on: { integ: 1 }, off: {} };
  const old = DM.rand, v = DM.cuAnger(G, b); let k = 0;
  try { DM.rand = () => k++ % 2 ? .9 : .01; DM.colTurn(G, 1); } finally { DM.rand = old; }
  assert.equal(b.colG[0].i, 2); near(DM.cuReal(G, b)[0].v, 80); near(DM.cuSeen(G, b, 0)[0].v, 60); near(DM.cuSeen(G, b, 1)[0].v, 80); assert.ok(DM.cuAnger(G, b) < v);
  assert.equal(DM.cuMix(G, b).find(c => c.o === 0).role, ''); assert.equal(DM.cuMix(G, b, 0).find(c => c.o === 0).role, 'half');
  assert.equal(DM.colFee(G, b), 0); a.inv.mon = 0; assert.equal(DM.colError(G, a, b), ''); assert.deepEqual(G.news[G.news.length - 1].to, [1]);
});

test('📣 La rivolta dei coloni: sopra il 30%; se resistono 3 giri la città passa a chi li ha mandati', () => {
  const { G, b } = abroad(); settle(G, b, 4);
  b.cu = { 1: 70, 0: 30 }; assert.match(DM.colCallError(G, b), /30%/); b.cu = { 1: 60, 0: 40 };
  b.ctConq = 24; assert.match(DM.colCallError(G, b), /tranquilla/); delete b.ctConq;
  assert.match(DM.colCall(G, b).msg, /4 ribelli/); assert.equal(DM.rebUnits(G, b).length, 4); assert.match(DM.colCallError(G, b), /già/);
  assert.match(DM.rivText(G, b), /tra 3 giri/); G.p = 1;
  for (let i = 0; i < 3; i++) { G.round++; assert.match(DM.rivTurn(G, 1), /entro/); assert.equal(b.o, 1); }
  G.round++; assert.match(DM.rivTurn(G, 1), /passata a/); assert.equal(b.o, 0); assert.equal(b.riv, undefined); assert.equal(G.units.filter(u => u.o === 0 && !u.reb && Math.hypot(u.x - b.x, u.y - b.y) < 2).length, 4);
  assert.equal(DM.rebUnits(G, b).length, 0); assert.equal(b.colG[0], undefined);
});

test('📣 Fallisce: quasi tutti integrati, o ribelli battuti (poi servono gruppi nuovi); anche nelle città dei bot', () => {
  const { G, b } = abroad(); settle(G, b, 5, 3); assert.match(DM.colCall(G, b).msg, /fallita subito: 3 gruppi su 5/); assert.equal(b.riv, undefined);
  delete b.rivNo; b.colG = { 0: { n: 4, i: 0, u: 0 } }; G.bots = [null, 'normale']; const ct = JSON.stringify(b.ct); DM.colCall(G, b);
  G.p = 1; G.round++; assert.match(DM.rivTurn(G, 1), /entro 3 giri/);
  G.units.filter(u => u.reb).forEach(u => { u.hp = 0; }); DM.cleanupDead(G); assert.equal(b.riv, undefined); assert.equal(JSON.stringify(b.ct), ct); assert.equal(b.o, 1);
  G.p = 0; G.round += 10; assert.match(DM.colCallError(G, b), /gruppi nuovi/); b.colG[0].n++; assert.equal(DM.colCallError(G, b), '');
});
