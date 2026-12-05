// Scenari: l'Europa del 22 giugno 1941 (stati, città, truppe, territori, alleanze, strade), salvataggio e bot.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM } = require('./helpers');

const at = (lo, la) => { const v = DM.SCEN_DATA.europa1941.view; return [(lo - v[0]) / (v[1] - v[0]) * DM.W, (la - v[2]) / (v[3] - v[2]) * DM.H]; };

test('Europa 1941: 8 stati con Capitale, città, truppe e territorio; tu guidi lo stato scelto, gli altri sono bot', () => {
  const G = DM.newScenario('europa1941', 2, 'normale');
  assert.equal(G.np, 8);
  assert.equal(G.phase, 'play');
  assert.equal(G.p, 0);   // comincia la Germania
  assert.deepEqual(G.names, ['Germania', 'Italia', 'Regno Unito', 'Unione Sovietica', 'Romania', 'Ungheria', 'Finlandia', 'Francia di Vichy']);
  for (let o = 0; o < 8; o++) {
    assert.ok(DM.capitalOf(G, o), 'Capitale di ' + G.names[o]);
    assert.equal(DM.isBot(G, o), o !== 2, G.names[o]);
    assert.ok(G.units.some(u => u.o === o), 'truppe di ' + G.names[o]);
    assert.ok(G.terr.includes(o), 'territorio di ' + G.names[o]);
  }
  // le capitali vere, nel territorio del loro stato
  const cap = o => DM.capitalOf(G, o), near = (s, lo, la) => Math.hypot(s.x - at(lo, la)[0], s.y - at(lo, la)[1]) < .6;
  assert.ok(near(cap(0), 13.4, 52.5) && near(cap(2), -.13, 51.5) && near(cap(3), 37.62, 55.75) && near(cap(1), 12.5, 41.9));
  assert.equal(cap(0).name, 'Berlino');
  const around = (o, x, y) => [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]].some(([a, b]) => DM.terrAt(G, x + a, y + b) === o);   // (un fiume può passare proprio lì)
  for (let o = 0; o < 8; o++) assert.ok(around(o, cap(o).x, cap(o).y), G.names[o]);
  // Londra e Manchester; Parigi è occupata (Germania), Marsiglia è di Vichy; la Spagna è terra di nessuno
  assert.ok(G.sites.some(s => s.o === 2 && s.name === 'Manchester'));
  assert.equal(DM.terrAt(G, ...at(2.35, 48.86)), 0);
  assert.equal(DM.terrAt(G, ...at(5.4, 43.4)), 7);
  assert.equal(DM.terrAt(G, ...at(-3.7, 40.4)), -1);
  // la Transilvania del nord è ungherese, Bucarest rumena
  assert.equal(DM.terrAt(G, ...at(23.6, 46.9)), 5);
  assert.equal(DM.terrAt(G, ...at(26.1, 44.6)), 4);
  // alleanze: Asse, Alleati; Vichy da sola
  assert.ok(DM.allied(G, 0, 1) && DM.allied(G, 0, 6) && DM.allied(G, 2, 3));
  assert.ok(!DM.allied(G, 0, 3) && !DM.allied(G, 7, 0) && !DM.allied(G, 7, 2));
  // i tre gruppi di eserciti tedeschi sul confine sovietico (Soldati e Carrarmati insieme)
  const armies = new Set(G.units.filter(u => u.o === 0 && u.g && Math.abs(u.x - at(23, 52)[0]) < 3).map(u => u.g));
  assert.ok(armies.size >= 3, 'eserciti: ' + armies.size);
  G.units.filter(u => u.g).forEach(u => assert.ok(DM.armyPts(DM.armyOf(G, u)) <= DM.ARMY_MAX));
  // ogni truppa sta su un terreno giusto; le navi in mare
  G.units.forEach(u => assert.ok(DM.canStand(G, u.t, u.x, u.y, u.o), DM.TROOPS[u.t].name + ' di ' + G.names[u.o]));
  // miniere vere (Ploiești, Baku) e strade tra le città
  assert.ok(G.sites.some(s => s.o === 4 && s.k === 'min' && s.mt === 'petrolio'));
  assert.ok(G.sites.some(s => s.o === 3 && s.k === 'min' && s.mt === 'petrolio' && s.name === 'Baku'));
  assert.ok(G.roads.filter(r => r.o === 0).length >= 5);
  assert.ok(DM.roadLinked(G, cap(0)).length >= 5);
  // le miniere di partenza non danno il trofeo Minatore
  assert.ok(G.sites.filter(s => s.k === 'min').every(s => s.pre));
});

test('Europa 1941: la mappa è l’Europa vera (mare e terra al posto giusto) e non è una mappa segreta da trovare', () => {
  const G = DM.newScenario('europa1941', 0, 'normale');
  assert.equal(G.map.secret, 'europa1941');
  assert.ok(!DM.SECRETS.some(s => s.id === 'europa1941'));
  assert.equal(DM.bAt(G, ...at(-20, 45)) || 'S', 'S');      // Atlantico
  assert.equal(DM.bAt(G, ...at(18, 34)), 'S');               // Mediterraneo
  assert.equal(DM.bAt(G, ...at(34, 43.5)), 'S');             // Mar Nero
  assert.notEqual(DM.bAt(G, ...at(37.6, 55.7)), 'S');         // Mosca
  assert.equal(DM.bAt(G, ...at(25, 30.3)), 'D');              // deserto in Africa
  assert.ok('MA'.includes(DM.bAt(G, ...at(10, 46.4))));       // Alpi
});

test('Europa 1941: si salva e si riprende (colori degli stati compresi); i bot giocano qualche giro senza errori', () => {
  DM.rand = (s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; })(9);
  const G = DM.newScenario('europa1941', -1, 'difficile');
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.scen, 'europa1941');
  assert.deepEqual(H.cols, G.cols);
  assert.deepEqual(Array.from(H.terr), Array.from(G.terr));
  assert.equal(H.map.secret, 'europa1941');
  while (H.round <= 3) {
    for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string');
    H.units.forEach(u => assert.ok(u.hp > 0));
    DM.endTurn(H);
  }
  assert.ok(H.round > 3);
});

test('i colori degli scenari: ci sono 8 colori, e quelli degli stati valgono solo nella loro partita', () => {
  assert.ok(DM.PLAYER_COLORS.length >= 8);
  const G = DM.newScenario('europa1941', 0, 'normale');
  assert.equal(G.cols[2], '#c0392b');
  assert.equal(G.cols[0], '#6b6f78');
});
