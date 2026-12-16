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
