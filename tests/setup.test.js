// Preparazione, kit, Capitale, limiti per giro, generazione mappe.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame, testBiome } = require('./helpers');

test('limiti di movimento e sparo per giro (vince l’intervallo precedente)', () => {
  const mv = [1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 5, 5, 5, 5, 5, 8, 8];   // dicembre 2026: 2 movimenti dal 3° giro
  const sh = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 4, 4, 4, 4, 4, 8, 8];   // spari che raddoppiano: 1, 2, 4, 8
  mv.forEach((v, i) => assert.equal(DM.moveLimit(i + 1), v, 'movimento giro ' + (i + 1)));
  sh.forEach((v, i) => assert.equal(DM.shotLimit(i + 1), v, 'spari giro ' + (i + 1)));
});

test('Capitale: biomi vietati e distanza minima 12 cm (2 giocatori) / 8 cm (3+)', () => {
  const G = DM.newGame({}, 1, DM.mapFromFn(testBiome));
  DM.setPlayers(G, 2);
  DM.chooseKit(G, 0);
  for (const [x, y] of [[1, 1], [10, 5], [11, 36], [30, 20], [17, 36], [55, 35]]) {
    assert.match(DM.placeCapital(G, x, y), /Qui non si può/, 'vietato in ' + DM.bAt(G, x, y));
  }
  assert.equal(DM.placeCapital(G, 15, 20), '');
  assert.equal(G.phase, 'kit');
  DM.chooseKit(G, 1);
  assert.match(DM.placeCapital(G, 26, 20), /minimo 12 cm/);
  assert.match(DM.placeCapital(G, 45, 20), /Schiera/);
  assert.equal(G.phase, 'play');
  assert.equal(G.p, 0);
  const G3 = DM.newGame({}, 1, DM.mapFromFn(testBiome));
  DM.setPlayers(G3, 3);
  DM.chooseKit(G3, 0); DM.placeCapital(G3, 15, 20);
  DM.chooseKit(G3, 0);
  assert.match(DM.placeCapital(G3, 22, 20), /minimo 8 cm/);
  assert.equal(DM.placeCapital(G3, 24, 20), '');
});

test('⛵ Navigatori in ogni epoca: pochi soldati, una nave da guerra e una da carico, che si schiera in un Porto', () => {
  const want = { normale: { S: 7, E: 1, aer: 1 }, antica: { S: 4, F: 2, L: 1, K: 1, aer: 0 }, medioevo: { S: 5, F: 2, K: 1, aer: 0 }, polvere: { S: 5, R: 2, K: 1, aer: 0 } };
  for (const m in want) {
    try {
      const map = DM.mapFromFn(testBiome); if (m !== 'normale') map.opts.mode = m;
      const G = DM.newGame(map.opts, 1, map); DM.setPlayers(G, 2);
      DM.chooseKit(G, 3); DM.placeCapital(G, 15, 20); DM.chooseKit(G, 0); DM.placeCapital(G, 45, 20);
      const r = G.players[0].res, w = Object.assign({ N: 1, X: 1, C: 1, acc: 3, porto: 12 }, want[m]);
      for (const k in w) assert.equal(r[k] || 0, w[k], m + ' ' + k);
      const p = DM.addSite(G, 0, 'porto', 1.5, 20);
      assert.match(DM.deploy(G, 'X', p.x, p.y), /schierat/, m);
      assert.equal(G.units.filter(u => u.t === 'X').length, 1); assert.equal(r.X, 0);
    } finally { DM.setMode('normale'); }
  }
});

test('kit: contenuto, Carro, Aeroporto gratis nella Capitale', () => {
  const G = testGame({ np: 5, kits: [0, 1, 2, 3, 4] });
  const [tri, min, mer, nav, mag] = G.players;
  assert.deepEqual([tri.res.S, tri.res.acc, tri.res.porto, tri.res.N, tri.res.ponte1, tri.res.C], [5, 5, 12, 1, 1, 1]);
  assert.deepEqual([min.res.min, min.res.porto], [5, 7]);
  assert.equal(mer.res.citta, 1);
  assert.deepEqual([nav.res.S, nav.res.N, nav.res.X, nav.res.E, nav.res.aer, nav.res.acc, nav.res.porto], [7, 1, 1, 1, 1, 3, 12]);
  assert.ok(![tri, min, mer, mag].some(q => q.res.X), 'la Nave Carro ce l’hanno solo i Navigatori');
  assert.deepEqual([mag.res.min, mag.dice, mag.res.acc, mag.res.porto], [2, 2, 1, 2]);
  const capInv = o => DM.capitalOf(G, o).inv;
  assert.equal(capInv(0).mon, 250000);
  assert.equal(capInv(2).mon, 650000);
  assert.equal(capInv(1).mat.ferro, 1000);
  assert.equal(capInv(1).mat.uranio, 20);
  assert.equal(capInv(1).mat.ossidiana, undefined);
  assert.equal(capInv(4).mat.poz_stipendio, 2);
  assert.equal(capInv(4).mat.poz_ignifuga, 2);
  for (let o = 0; o < 5; o++) {
    const cap = DM.capitalOf(G, o);
    assert.ok(G.sites.some(s => s.o === o && s.k === 'aer' && s.par === cap.id), 'aeroporto gratis ' + o);
    assert.equal(DM.terrAt(G, cap.x + 1.5, cap.y), o, 'territorio attorno alla capitale');
  }
});

test('generazione: tutte le opzioni, bordo sempre mare, Alta montagna solo vicino a Montagna/acqua', () => {
  for (const isl of [0, 1, 2]) for (const hum of [0, 4]) for (const temp of [0, 4]) for (const comp of [0, 1, 2, 3, 4]) {
    const m = DM.makeMap({ isl, hum, temp, comp }, 3 + isl * 7 + comp);
    DM.rebuildMap(m, 1);
    const at = (x, y) => DM.mapAt(m, x, y);
    for (let x = .05; x < 60; x += .5) { assert.equal(at(x, .1), 'S'); assert.equal(at(x, 41.9), 'S'); }
    for (let y = .05; y < 42; y += .5) { assert.equal(at(.1, y), 'S'); assert.equal(at(59.9, y), 'S'); }
    if (comp === 0) assert.ok([...m.cells].every(c => 'PSFAM'.includes(DM.BIOMES[c])), 'semplicissima: solo pianura, montagne e acqua');
    if (comp <= 1) assert.ok(![...m.cells].some(c => 'ZIH'.includes(DM.BIOMES[c])), 'niente biomi speciali con varietà bassa');
  }
  // Alta montagna confina solo con Montagna, fiumi/laghi o altra Alta montagna (campione)
  const m = DM.makeMap({}, 7); DM.rebuildMap(m, 1);
  let bad = 0;
  for (let y = .05; y < 42; y += .1) for (let x = .05; x < 60; x += .1) {
    if (DM.mapAt(m, x, y) !== 'A') continue;
    for (const [dx, dy] of [[.1, 0], [-.1, 0], [0, .1], [0, -.1]]) { const b = DM.mapAt(m, x + dx, y + dy); if (b && !'AMFZV'.includes(b)) bad++; }
  }
  assert.equal(bad, 0);
});

test('vulcani: almeno 1 con varietà media o più (non garantiti nelle mappe fredde), almeno 2 nelle mappe calde con varietà estrema', () => {
  for (let seed = 1; seed <= 25; seed++) {
    if (seed === 6) continue;   // il 6 è la mappa del simbolo (sempre uguale, qualunque opzione)
    for (const temp of [0, 1]) for (const comp of [3, 4]) assert.ok(DM.makeMap({ temp, comp }, seed).volc.length >= 2, 'calda ' + temp + '/' + comp + ' seme ' + seed);
    for (const temp of [0, 1, 2]) for (const comp of [2, 3, 4]) assert.ok(DM.makeMap({ temp, comp }, seed).volc.length >= 1, 'temp ' + temp + '/' + comp + ' seme ' + seed);
    // gen 2 (partite salvate il 25/11 prima delle 11): il minimo valeva anche per le mappe fredde
    for (const comp of [2, 4]) assert.ok(DM.makeMap({ temp: 4, comp, gen: 2 }, seed).volc.length >= 1);
    assert.equal(DM.makeMap({ comp: 0 }, seed).volc.length, 0, 'semplicissima: niente vulcani');
  }
  // i vulcani sono sulla terra adatta e lontani tra loro
  const m = DM.makeMap({ temp: 0, comp: 4 }, 3); DM.rebuildMap(m, 1);
  m.volc.forEach((v, i) => {
    assert.ok('VZ'.includes(DM.mapAt(m, v[0], v[1])), 'al centro del vulcano c’è il Vulcanico o il Lavico');
    m.volc.slice(i + 1).forEach(w => assert.ok(Math.hypot(v[0] - w[0], v[1] - w[1]) >= 8));
  });
});

test('le partite salvate prima del cambio dei vulcani tengono la loro mappa', () => {
  const G = DM.newGame({ temp: 0, comp: 4, gen: 1 }, 11);   // come era fatta una mappa vecchia
  const text = DM.serialize(G).replace(/,"gen":1/, '');     // i salvataggi vecchi non avevano "gen"
  assert.doesNotMatch(text, /"gen"/);
  const H = DM.deserialize(text);
  assert.equal(H.map.opts.gen, 1);
  assert.ok(H.map.cells.every((c, i) => c === G.map.cells[i]), 'stessa mappa di prima');
  assert.equal(DM.newGame({ temp: 0, comp: 4 }, 11).map.opts.gen, 6, 'le partite nuove usano il generatore nuovo');
});

test('Banchisa: il bordo della mappa è sempre mare aperto, niente briciole di ghiaccio', () => {
  const I = DM.BIOMES.indexOf('I'), w = DM.W * DM.MR, h = DM.H * DM.MR;
  let maps = 0;
  for (let seed = 1; seed <= 12; seed++) for (const temp of [3, 4]) for (const comp of [3, 4]) {
    const m = DM.makeMap({ temp, comp }, seed); DM.rebuildMap(m, 1);
    let ice = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (m.cells[j * w + i] !== I) continue;
      ice++;
      assert.ok(Math.min(i, j, w - 1 - i, h - 1 - j) >= 20, 'ghiaccio a meno di 2 cm dal bordo (seme ' + seed + ')');
    }
    if (ice) maps++;
  }
  assert.ok(maps >= 40, 'la Banchisa c’è ancora nelle mappe fredde: ' + maps + '/48');
  // le mappe con la versione di prima restano identiche (ghiaccio fino al bordo)
  const old = DM.makeMap({ temp: 4, comp: 4, gen: 2 }, 3); DM.rebuildMap(old, 1);
  let near = false;
  for (let i = 0; i < w && !near; i++) for (const j of [3, h - 4]) if (old.cells[j * w + i] === I) near = true;
  assert.ok(near, 'gen 2 invariato');
});

test('vulcani secondo la varietà: nessuno con semplice, minimo 1 / 2 / 3 con media / estrema / estremissima, lava più estesa', () => {
  const Z = DM.BIOMES.indexOf('Z');
  const lava = [0, 0, 0, 0, 0];
  for (let seed = 1; seed <= 15; seed++) {
    if (seed === 6) continue;   // il 6 è la mappa del simbolo
    assert.equal(DM.makeMap({ comp: 1, temp: 0 }, seed).volc.length, 0, 'semplice: niente vulcani');
    for (const temp of [0, 1, 2]) for (const comp of [2, 3, 4]) assert.ok(DM.makeMap({ temp, comp }, seed).volc.length >= comp - 1, 'varietà ' + comp + ' temp ' + temp + ' seme ' + seed);
    for (const comp of [2, 3, 4]) {
      const m = DM.makeMap({ temp: 2, comp }, seed); DM.rebuildMap(m, 1);
      let c = 0; for (const k of m.cells) if (k === Z) c++;
      lava[comp] += c / m.volc.length;
    }
  }
  assert.ok(lava[3] > lava[2] * 1.3 && lava[4] > lava[3] * 1.3, 'più varietà, più lava per vulcano: ' + lava.slice(2).map(Math.round));
  // le mappe della versione 3 restano uguali (con semplice c'erano vulcani)
  assert.ok([1, 2, 3, 4, 5, 6].some(seed => DM.makeMap({ comp: 1, temp: 0, gen: 3 }, seed).volc.length > 0));
});

test('gen 5, "Poche isole": un grande continente e circa il 40% di terra', () => {
  const w = DM.W * DM.MR, h = DM.H * DM.MR, S = DM.BIOMES.indexOf('S'), I = DM.BIOMES.indexOf('I');
  for (const seed of [3, 7, 11, 19, 23, 42, 77, 101]) {
    const m = DM.makeMap({ isl: 0 }, seed); DM.rebuildMap(m, 1);
    const land = new Uint8Array(w * h); let n = 0;
    for (let i = 0; i < w * h; i++) if (m.cells[i] !== S && m.cells[i] !== I) { land[i] = 1; n++; }
    // il pezzo di terra più grande
    const seen = new Uint8Array(w * h); let best = 0;
    for (let i = 0; i < w * h; i++) if (land[i] && !seen[i]) {
      let sz = 0; const st = [i]; seen[i] = 1;
      while (st.length) { const c = st.pop(), x = c % w; sz++; for (const d of [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) if (d >= 0 && d < w * h && land[d] && !seen[d]) { seen[d] = 1; st.push(d); } }
      best = Math.max(best, sz);
    }
    const frac = n / (w * h);
    assert.ok(frac > .35 && frac < .46, 'terra ' + (frac * 100).toFixed(0) + '% (mappa ' + seed + ')');
    assert.ok(best / n > .75, 'continente principale ' + (best / n * 100).toFixed(0) + '% della terra (mappa ' + seed + ')');
  }
});

test('le quantità: dalla tonnellata in su «1 t e 200 kg»; le altre unità come prima; il Classico tiene i limiti di prima', () => {
  assert.equal(DM.fmtQty('ferro', 400), '400 kg');
  assert.equal(DM.fmtQty('ferro', 1000), '1 t');
  assert.equal(DM.fmtQty('ferro', 1200), '1 t e 200 kg');
  assert.match(DM.fmtQty('ferro', 12350), /^12 t e 350 kg$/);
  assert.equal(DM.fmtQty('rame', 5), '5 t');
  assert.equal(DM.fmtQty('petrolio', 1500).replace('.', ''), '1500 l');
  DM.setMode('classico');
  assert.deepEqual([DM.moveLimit(3), DM.shotLimit(16), DM.BOMB.superbomba.shots, DM.TROOPS.A.range, DM.TROOPS.X.hp], [1, 5, 5, 6, 20000]);
  DM.setMode('normale');
  assert.deepEqual([DM.moveLimit(3), DM.shotLimit(16), DM.BOMB.superbomba.shots, DM.TROOPS.A.range, DM.TROOPS.A.hp, DM.TROOPS.X.hp], [2, 4, 4, 4, 15000, 10000]);
});
