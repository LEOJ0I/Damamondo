// 🧪 Le Battaglie storiche (js/historic.js): le Termopili
const test = require('node:test'), assert = require('node:assert/strict');
const load = require('./load');

const newTE = (human) => { const DM = load(); const G = DM.newHist('termopili', human || [0, 1], 'normale'); return { DM, G }; };

test('Termopili: il campo, gli eserciti già schierati, il muro dei Focesi con la porta, 40 giri', () => {
  const { DM, G } = newTE();
  assert.equal(DM.W, 40); assert.equal(DM.H, 28);
  assert.deepEqual(G.names, ['Persiani', 'Greci']);
  assert.equal(G.bat.hist, 'termopili'); assert.equal(G.bat.dep, false); assert.equal(G.bat.rounds, 40);
  assert.equal(G.units.filter(u => u.o === 0).length, 76);
  assert.equal(G.units.filter(u => u.o === 1).length, 33);
  assert.equal(G.units.filter(u => u.o === 0 && u.path).length, 10);   // gli Immortali
  assert.equal(G.units.filter(u => u.o === 1 && u.path).length, 5);    // i Focesi
  assert.ok(G.walls.length >= 2 && G.walls.every(w => w.o === 1 && Math.abs(w.x1 - 24.6) < 1e-9));
  assert.equal(G.walls.filter(w => w.gate).length, 1);
  assert.deepEqual(G.players.map(q => q.pts), [0, 0]);   // non si compra niente
  assert.equal(G.p, 0); assert.equal(G.round, 1);
  // nessuna truppa sopra un'altra, nessuna in acqua o sulle rupi
  for (const u of G.units) {
    assert.ok(DM.baseSpeed(G, u.t, u.x, u.y, u.o) > 0, u.t + ' ' + u.x + ',' + u.y);
    assert.ok(!DM.battleCrowd(G, u.t, u.o, u.x, u.y, u));
  }
});

test('Termopili: le rupi non si passano; il sentiero per i Persiani si apre al giro 8 (i Greci lo usano sempre)', () => {
  const { DM, G } = newTE();
  const [x, y] = [23, 21.8];   // in mezzo al sentiero
  assert.equal(DM.bAt(G, 30, 26), 'A');
  assert.equal(DM.baseSpeed(G, 'S', 30, 26, 0), 0); assert.equal(DM.baseSpeed(G, 'S', 30, 26, 1), 0);
  assert.equal(DM.baseSpeed(G, 'S', x, y, 0), 0);
  assert.ok(DM.baseSpeed(G, 'S', x, y, 1) > 0);
  assert.match(DM.histStatus(G), /sentiero dal giro 8/);
  G.round = 8;
  assert.ok(DM.baseSpeed(G, 'S', x, y, 0) > 0);
  assert.match(DM.histStatus(G), /sentiero aperto/);
});

test('Termopili: nella porta del muro passano solo i Greci', () => {
  const { DM, G } = newTE();
  const g = G.walls.find(w => w.gate), wl = G.walls.find(w => !w.gate);
  assert.ok(DM.wallBlocker(G, 0, g.x - .5, g.y, g.x + .5, g.y));
  assert.equal(DM.wallBlocker(G, 1, g.x - .5, g.y, g.x + .5, g.y), null);
  assert.ok(DM.wallBlocker(G, 1, wl.x - .5, wl.y, wl.x + .5, wl.y));
});

test('Termopili: al giro 8 il messaggio del sentiero; allo scadere dei giri vincono i Greci', () => {
  const { DM, G } = newTE();
  G.round = 7; G.p = 1;
  assert.match(DM.endTurn(G), /Efialte/);
  assert.equal(G.round, 8);
  G.round = 40; G.p = 1;
  const m = DM.endTurn(G);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 1);
  assert.match(m, /Vincono i Greci/);
});

test('Termopili: i Persiani vincono con 15 truppe oltre la Porta di levante, alla fine del loro turno', () => {
  const { DM, G } = newTE();
  const P = G.units.filter(u => u.o === 0 && DM.TROOPS[u.t].kind === 'land').slice(0, 15);
  P.forEach((u, i) => { u.x = 36.3 + (i % 3) * .7; u.y = 10.5 + Math.floor(i / 3) * .7; });
  assert.equal(DM.histPassed(G), 15);
  const m = DM.endTurn(G);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 0);
  assert.match(m, /Vincono i Persiani/);
});

test('Termopili: si salva e si riapre (il campo, il sentiero, il muro)', () => {
  const { DM, G } = newTE();
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(DM.histOf(H).id, 'termopili');
  assert.equal(H.walls.length, G.walls.length);
  assert.equal(H.units.filter(u => u.path).length, 15);
  assert.equal(DM.baseSpeed(H, 'S', 23, 21.8, 0), 0);
});

test('Termopili: i bot giocano; gli Immortali aspettano all’imbocco del sentiero, poi lo prendono; i Greci restano nel passo', () => {
  const { DM, G } = newTE([]);
  let s = 7; DM.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const end = DM.HIST.termopili.path[DM.HIST.termopili.path.length - 1];
  for (let t = 0; t < 2 * 14 && G.phase === 'play'; t++) {
    DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G);
    if (G.round < 8) assert.ok(G.units.every(u => u.o !== 0 || !DM.histOnPath(G, u.x, u.y) || u.y <= DM.HIST.termopili.foot(u.x) + .3), 'nessun persiano sul sentiero prima del giro 8');
  }
  const imm = G.units.filter(u => u.o === 0 && u.path);
  assert.ok(imm.some(u => u.x > 15 && u.y > 18), 'gli Immortali sono sul sentiero: ' + imm.map(u => u.x.toFixed(1) + ',' + u.y.toFixed(1)).join(' '));
  assert.ok(G.units.filter(u => u.o === 1 && !u.path).every(u => u.x > 15), 'i Greci non escono dalla Porta di ponente');
  assert.ok(end);
});
