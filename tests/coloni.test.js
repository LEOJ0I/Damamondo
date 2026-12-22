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
