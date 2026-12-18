// 🧪 Regni (prova): la mappa vista da vicino (js/zoom.js). Qui le parti senza browser: il terreno e le case delle città.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

test('da vicino: il terreno è quello della mappa, con i bordi morbidi', () => {
  const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 5);
  let same = 0, n = 0;
  for (let i = 0; i < 4000; i++) {
    const x = (i * 7.31) % DM.W, y = (i * 3.17) % DM.H;
    n++; if (DM.zoomBiome(G, x, y) === DM.bAt(G, x, y)) same++;
  }
  assert.ok(same / n > .9, 'quasi sempre lo stesso bioma: ' + same + '/' + n);
  assert.ok(same < n, 'ma i bordi non sono a quadretti');
  assert.equal(DM.zoomBiome(G, 3.21, 4.56), DM.zoomBiome(G, 3.21, 4.56), 'sempre uguale nello stesso punto');
  assert.equal(DM.zoomBiome(G, -5, -5), 'S', 'fuori dalla mappa è mare');
});

test('da vicino: le città hanno le case (sempre le stesse, sulla terra, senza sovrapporsi); la Capitale è più grande', () => {
  const G = testGame({ np: 2 });
  const cap = G.sites.find(s => s.k === 'cap'), c = DM.addSite(G, 0, 'citta', cap.x + 3, cap.y + 3);
  const A = DM.zoomCity(G, cap), B = DM.zoomCity(G, c);
  assert.ok(A.houses.length > B.houses.length && B.houses.length >= 20, A.houses.length + ' / ' + B.houses.length);
  assert.deepEqual(DM.zoomCity(G, cap), A);
  A.houses.forEach(h => {
    assert.ok(!DM.WATER.includes(DM.bAt(G, h[0], h[1])));
    assert.ok(Math.hypot(h[0] - cap.x, h[1] - cap.y) >= A.plaza, 'non sulla piazza');
  });
  assert.equal(DM.ZOOM_K, 20);
});

test('da vicino: un esercito si vede truppa per truppa, in file, senza pedine sovrapposte né in acqua', () => {
  const G = testGame({ np: 2 });
  const cap = G.sites.find(s => s.k === 'cap' && s.o === 0);
  const ts = ['S', 'S', 'S', 'S', 'S', 'S', 'I', 'I', 'D', 'T', 'T', 'H'];
  const A = ts.map(t => DM.addUnit(G, t, 0, cap.x, cap.y));
  G.p = 0; const f = DM.formArmy(G, A); assert.ok(!f.err, f.err);
  const F = DM.zoomArmy(G, A[0]);
  assert.equal(F.pawns.length, A.length, 'una pedina per truppa');
  assert.deepEqual(new Set(F.pawns.map(p => p.u.id)).size, A.length);
  F.pawns.forEach((p, i) => F.pawns.slice(i + 1).forEach(q => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= DM.ZOOM_PAWN * 2 * .95, 'non si toccano')));
  F.pawns.forEach(p => { assert.ok(Math.hypot(p.x - cap.x, p.y - cap.y) < .5, 'vicino all’esercito'); assert.ok(!DM.WATER.includes(DM.zoomBiome(G, p.x, p.y)), 'non in acqua'); });
  assert.deepEqual(DM.zoomArmy(G, A[3]), F, 'sempre le stesse file');
  // fermo guarda a nord: i Fanti (davanti) stanno più a nord delle macchine (dietro)
  const y = t => { const P = F.pawns.filter(p => p.u.t === t); return P.reduce((s, p) => s + p.y, 0) / P.length; };
  assert.ok(y('S') < y('T'), 'i Soldati davanti, i carri dietro');
  // una truppa sola: una pedina, dove sta
  const u = DM.addUnit(G, 'S', 0, cap.x + 1, cap.y);
  assert.deepEqual(DM.zoomArmy(G, u).pawns.map(p => [p.x, p.y]), [[u.x, u.y]]);
});
