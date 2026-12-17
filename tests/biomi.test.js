// I biomi delle mappe nuove (generatore 6, 17 dicembre): meno Alta montagna, Banchisa, Palude e Giungla, più Pianura.
const test = require('node:test'), assert = require('node:assert/strict');
const DM = require('./load')();

const share = gen => {
  const tot = {}; let land = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const G = DM.newGame(gen ? { gen } : {}, seed);
    for (let x = .5; x < 60; x += .75) for (let y = .5; y < 42; y += .75) { const b = DM.bAt(G, x, y); if (!b || DM.WATER.includes(b)) continue; land++; tot[b] = (tot[b] || 0) + 1; }
  }
  const out = {}; for (const k in tot) out[k] = tot[k] / land; return out;
};

test('Biomi: le mappe nuove usano il generatore 6; quelle salvate prima tengono il loro', () => {
  assert.equal(DM.newGame({}, 3).map.opts.gen, 6);
  assert.equal(DM.newGame({ gen: 5 }, 3).map.opts.gen, 5);
});

test('Biomi: Palude e Alta montagna più rare, più Pianura (generatore 6 contro 5)', () => {
  const a = share(5), b = share(6);
  assert.ok(b.L < a.L * .6 && b.L < .07, 'Palude ' + b.L);
  assert.ok(b.A < a.A * .75, 'Alta montagna ' + b.A);
  assert.ok(b.G < a.G, 'Giungla ' + b.G);
  assert.ok(b.I < a.I, 'Banchisa');
  assert.ok(b.P > a.P * 1.4, 'Pianura ' + b.P);
  assert.ok(b.D > a.D && b.T > a.T && b.H > a.H, 'Deserto, Tundra e Glaciale un po’ di più');
});
