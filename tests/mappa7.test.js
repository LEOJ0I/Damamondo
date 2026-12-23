// 🗺️ Il generatore 7 (js/mappa7.js): si sceglie col 🧪 Laboratorio (gen: 7); senza, le partite nuove usano ancora il 6.
const test = require('node:test'), assert = require('node:assert/strict');
const DM = require('./load')();
const N = 600, M = 420, make = (isl, seed, o) => DM.makeMap(Object.assign({ isl, gen: 7 }, o), seed);
const maps = [0, 1, 2].flatMap(isl => [11, 12, 13, 14, 15, 16].map(seed => ({ isl, seed, m: make(isl, seed) })));
const parts = (t, ok) => {
  const V = new Uint8Array(N * M), out = [];
  for (let k = 0; k < V.length; k++) {
    if (V[k] || !ok(t[k])) continue;
    const q = [k], c = []; V[k] = 1;
    while (q.length) { const z = q.pop(), x = z % N; c.push(z); for (const n of [x ? z - 1 : -1, x < N - 1 ? z + 1 : -1, z - N, z + N]) if (n >= 0 && n < V.length && !V[n] && ok(t[n])) { V[n] = 1; q.push(n); } }
    out.push(c);
  }
  return out;
};

test('🗺️ Generatore 7: non è ancora acceso; lo stesso numero dà sempre la stessa mappa', () => {
  assert.equal(DM.newGame({}, 3).map.opts.gen, 6); assert.equal(DM.newGame({}, 3).map.g7, undefined);
  const a = make(1, 77), b = make(1, 77), c = make(1, 78); assert.deepEqual(a.g7, b.g7); assert.notDeepEqual(a.g7, c.g7);
  const G = DM.newGame({ gen: 7 }, 77); assert.equal(G.map.opts.gen, 7); assert.ok(DM.mapAt(G.map, 30, 20));
  assert.ok(DM.makeMap({ gen: 7 }, 6).symbol, 'la mappa del simbolo resta'); assert.equal(DM.makeMap({ gen: 7, orig: 1 }, 6).secret, 'originale');
});

test('🗺️ Generatore 7: quanta terra (poche ~40%, medie ~28%, tante ~22%), mare tutto intorno, tante isole a gruppi', () => {
  const want = [[.33, .46], [.2, .34], [.12, .3]], big = [0, 0, 0];
  maps.forEach(({ isl, seed, m }) => {
    const land = m.g7.reduce((a, v) => a + (v > 0), 0) / m.g7.length; assert.ok(land > want[isl][0] && land < want[isl][1], isl + ' ' + seed + ' ' + land);
    for (let i = 0; i < N; i++) assert.ok(!m.g7[i] && !m.g7[(M - 1) * N + i]);
    big[isl] += Math.max(...parts(m.g7, v => v > 0).map(c => c.length));
  });
  assert.ok(big[0] > big[1] * 1.8 && big[1] > big[2] * 1.3, big.join());
});

test('🏞️ Generatore 7: i laghi almeno a 1 cm dal mare e non enormi; nessun pezzo di fiume staccato', () => {
  let lakes = 0, rivers = 0;
  maps.forEach(({ m }) => {
    lakes += m.g7l.length; rivers += m.g7r.length;
    const L = new Set(m.g7l.flatMap(l => l.c));
    m.g7l.forEach(l => { assert.ok(l.c.length < 1000, 'lago ' + l.c.length); assert.ok(l.c.every(k => [9, -9, 9 * N, -9 * N, 6 * N + 6, 6 * N - 6].every(d => m.g7[k + d] > 0)), 'lontano dal mare'); });
    parts(m.g7, v => v === 2).forEach(c => assert.ok(c.some(k => L.has(k)) || c.some(k => [1, -1, N, -N].some(d => !m.g7[k + d])), 'il fiume arriva al mare o a un lago'));
  });
  assert.ok(lakes >= 60 && rivers >= 45, lakes + ' laghi, ' + rivers + ' fiumi');
});

test('🏔️ Generatore 7: un lago sta tutto in basso o tutto in montagna, mai metà e metà; i fiumi non vanno in salita', () => {
  let up = 0, low = 0;
  maps.forEach(({ m }) => {
    m.g7l.forEach(l => {
      const C = new Set(l.c), S = new Set(); l.c.forEach(k => [1, -1, N, -N].forEach(d => { if (!C.has(k + d) && m.g7[k + d] !== 2) S.add(m.g7[k + d] >= 3 ? k + d : -1 - k - d); }));
      const hi = [...S].filter(k => k >= 0).length / S.size; assert.ok(l.up ? hi > .95 : hi < .05, (l.up ? 'montagna ' : 'pianura ') + hi); l.up ? up++ : low++;
    });
    m.g7r.forEach(r => assert.ok(r.climb <= .25));
  });
  assert.ok(up >= 8 && low >= 30, up + ' in montagna, ' + low + ' in basso');
});

test('🌊 Generatore 7: penisole, promontori, golfi, baie; i confini delle grandezze', () => {
  const n = {}; maps.forEach(({ m }) => m.g7f.forEach(f => { n[f.k] = (n[f.k] || 0) + 1; if (f.k === 'penisola') assert.ok(f.len >= 4 && f.len <= 8 && f.w <= 3); if (f.k === 'golfo') assert.ok(f.len >= 3 && f.len <= 6); if (f.k === 'stretto') assert.ok(f.w >= .7 && f.w <= 1.4); }));
  ['penisola', 'golfo', 'promontorio', 'baia'].forEach(k => assert.ok(n[k] >= 10, k + ' ' + n[k]));
});

test('🏰 Generatore 7: c’è posto per le Capitali (anche in 6) e tutte le opzioni funzionano', () => {
  [0, 1, 2].forEach(isl => {
    const G = DM.newGame({ isl, gen: 7 }, 21), S = [];
    for (let y = 2; y < 40; y += .5) for (let x = 2; x < 58; x += .5) if (!DM.capitalSpotError(G, x, y, 6) && S.every(s => Math.hypot(s[0] - x, s[1] - y) > 9)) S.push([x, y]);
    assert.ok(S.length >= 6, isl + ': ' + S.length);
  });
  [[0, 0, 0], [4, 4, 4], [2, 0, 3]].forEach(([hum, temp, comp]) => { const m = make(1, 5, { hum, temp, comp }); DM.rebuildMap(m, 1); assert.ok(new Set(m.cells).size >= 3); });
  const dry = maps.length && [1, 2, 3].reduce((a, s) => a + make(0, s, { hum: 0 }).g7r.length, 0), wet = [1, 2, 3].reduce((a, s) => a + make(0, s, { hum: 4 }).g7r.length, 0); assert.ok(wet > dry, wet + ' ' + dry);
});

test('⛵ Generatore 7: i bot mettono i Porti nel mare vero (mai in un lago) e le loro Navi girano intorno alle coste', () => {
  let ports = 0, moved = 0;
  [[1, 25], [2, 47], [2, 58]].forEach(([isl, seed]) => {
    const G = DM.newGame({ isl, gen: 7 }, seed); DM.setPlayers(G, 3); for (let i = 0; i < 3; i++) DM.setBot(G, i, i ? 'normale' : 'difficile');
    for (let g = 0; G.phase !== 'play' && g < 40; g++) DM.botSetup(G);
    assert.equal(G.phase, 'play');
    G.players.forEach(q => { q.res.N = Math.max(q.res.N || 0, 3); q.res.porto = Math.max(q.res.porto || 0, 1); });
    while (G.phase === 'play' && G.round <= 22 && DM.alive(G).length > 1) {
      const at = new Map(G.units.filter(u => u.t === 'N').map(u => [u.id, [u.x, u.y]]));
      DM.botPlayTurn(G);
      G.units.forEach(u => { const p = at.get(u.id); if (p && Math.hypot(p[0] - u.x, p[1] - u.y) > .3) moved++; });
      DM.endTurn(G);
    }
    G.sites.filter(s => s.k === 'porto').forEach(s => { ports++; assert.ok(DM.openSea(G, s.x, s.y), 'Porto nel mare vero'); });
  });
  assert.ok(ports >= 2, ports + ' porti'); assert.ok(moved >= 15, moved + ' mosse di Navi');
  // un laghetto non è il mare vero
  const G = DM.newGame({ isl: 0, gen: 7 }, 22), l = G.map.g7l[0]; assert.ok(!DM.openSea(G, l.x, l.y)); assert.ok(DM.openSea(G, .2, .2));
});
