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

test('Vichy neutrale: nessuno la attacca e lei non attacca nessuno; chi la attacca entra in guerra con lei (solo lui)', () => {
  const G = DM.newScenario('europa1941', 2, 'normale');
  assert.deepEqual(G.neutral, [7]);
  assert.ok(DM.atPeace(G, 2, 7) && DM.atPeace(G, 0, 7) && !DM.atPeace(G, 0, 2));
  // i bot giocano 4 giri: Vichy resta in pace con tutti (nessuno la attacca e lei non attacca)
  for (let k = 0; k < 4 * 8; k++) {
    if (DM.isBot(G, G.p)) for (const a of DM.botTurn(G)) assert.equal(typeof a.msg, 'string');
    DM.endTurn(G);
  }
  assert.deepEqual(G.war, []);
  // il Regno Unito (tu) spara a una truppa di Vichy: guerra tra Vichy e Regno Unito, e lo sanno tutti
  const H = DM.newScenario('europa1941', 2, 'normale');
  H.p = 2;
  const v = H.units.find(u => u.o === 7 && !u.carried), me = H.units.find(u => u.o === 2 && u.t === 'S' && !u.carried);
  me.g = 0; me.x = v.x + .3; me.y = v.y;
  const r = DM.shootAt(H, me, DM.shootTargets(H, v.x, v.y)[0]);
  assert.match(r, /Francia di Vichy entra in guerra contro Regno Unito/);
  assert.ok(DM.atWar(H, 7, 2) && !DM.atPeace(H, 7, 2) && DM.atPeace(H, 7, 0));
  assert.ok(H.news.some(n => /entra in guerra/.test(n.x) && !n.to));
  // conquistare la terra di Vichy (3 giri dentro) è attaccarla
  const K = DM.newScenario('europa1941', 0, 'normale'), w = K.units.find(u => u.o === 0 && !u.carried);
  const vs = K.sites.find(s => s.name === 'Lione');
  w.g = 0; w.x = vs.x + 1.2; w.y = vs.y; w.oc = 2; w.ocO = 7;
  K.units = K.units.filter(u => u === w || u.o !== 7 || Math.hypot(u.x - w.x, u.y - w.y) > 2);
  const m = DM.conquestTick(K);
  assert.match(m, /entra in guerra contro Germania/);
  assert.ok(DM.atWar(K, 7, 0));
  // si salva anche la guerra
  assert.deepEqual(DM.deserialize(DM.serialize(K)).war, [[7, 0]]);
});

test('obiettivi segreti: ogni stato pesca una carta a caso; chi la completa fa vincere tutta l’alleanza', () => {
  const S = DM.scenarioById('europa1941');
  assert.ok(S.goals.every(d => d.length >= 4 && d.length <= 6));
  // senza obiettivi: niente carte
  assert.equal(DM.newScenario('europa1941', 0, 'normale').goals, undefined);
  // ogni carta di ogni scenario si può giocare: le città esistono, sono di un nemico (non di un alleato),
  // e gli stati da eliminare sono nemici e non neutrali
  // (una partita per scenario: le carte si pescano di nuovo sulla stessa partita)
  for (const Z of DM.SCENARIOS) { const G = DM.newScenario(Z.id, 0, 'normale', { goals: true }); Z.goals.forEach((d, o) => { assert.ok(d.length >= 4, Z.id); d.forEach((c, i) => {
    DM.dealGoals(G, Z, () => i);
    const g = G.goals[o];
    if (c.c) {
      assert.equal(g.ids.length, c.c.length, Z.sides[o].name + ': ' + c.c.join(', '));
      g.ids.forEach(k => { const z = DM.siteById(G, k); assert.ok(z.o !== o && !DM.allied(G, o, z.o), Z.id + ' ' + Z.sides[o].name + ': ' + z.name); });
    }
    if (c.elim !== undefined) assert.ok(!(Z.neutral || []).includes(c.elim) && !DM.allied(G, o, c.elim) && c.elim !== o);
    assert.ok(DM.goalText(G, o).length > 8);
    assert.equal(DM.goalProgress(G, o).done, false, DM.goalText(G, o));
  }); }); }
  // la Germania deve conquistare Mosca: la prende e a fine turno vince tutta l'Asse
  const G = DM.newScenario('europa1941', 0, 'normale', { goals: true, pick: (o) => 0 });
  assert.equal(DM.goalText(G, 0), 'Conquista Mosca.');
  const mosca = G.sites.find(s => s.name === 'Mosca');
  mosca.o = 0;
  assert.equal(DM.goalProgress(G, 0).done, true);
  const r = DM.endTurn(G);
  assert.match(r, /obiettivo segreto/);
  assert.equal(G.phase, 'over');
  assert.deepEqual(G.winners, [0, 1, 4, 5, 6]);
  // truppe distrutte: le conta chi è di turno; tenere la Capitale e le città fino al giro N
  const K = DM.newScenario('europa1941', 1, 'normale', { goals: true, pick: (o, n) => o === 1 ? 3 : o === 2 ? 4 : 0 });
  assert.equal(DM.goalText(K, 1), 'Distruggi 40 truppe nemiche.');
  K.p = 1;
  K.units.filter(u => u.o === 2).slice(0, 5).forEach(u => { u.hp = 0; });
  K.units.filter(u => u.o === 0).slice(0, 3).forEach(u => { u.hp = 0; });   // alleati: non contano
  DM.cleanupDead(K);
  assert.equal(K.kills[1], 5);
  assert.match(DM.goalProgress(K, 1).txt, /5 su 40/);
  assert.equal(DM.goalText(K, 2), 'Tieni la tua Capitale e tutte le tue città fino al giro 25.');
  K.round = 25;
  assert.equal(DM.goalProgress(K, 2).done, true);
  K.sites.find(s => s.name === 'Manchester').o = 0;
  assert.equal(DM.goalProgress(K, 2).done, false);
  // si salva e si riprende
  const L = DM.deserialize(DM.serialize(K));
  assert.equal(L.kills[1], 5);
  assert.equal(DM.goalText(L, 1), DM.goalText(K, 1));
});

test('scenari: restano solo alleati (e Vichy in pace) → vince l’alleanza, senza chiederlo ai bot', () => {
  const G = DM.newScenario('europa1941', 2, 'normale');
  DM.eliminate(G, 0); DM.eliminate(G, 1); DM.eliminate(G, 4); DM.eliminate(G, 5); DM.eliminate(G, 6);
  assert.equal(G.phase, 'play');
  DM.endTurn(G);
  assert.equal(G.phase, 'over');
  assert.deepEqual(G.winners, [2, 3]);
});

test('Macchina del tempo: 8 mosse e 8 spari fin dal primo giro (nelle altre modalità si comincia con 1)', () => {
  const G = DM.newScenario('europa1941', 2, 'normale');
  assert.deepEqual([DM.moveLimit(1), DM.shotLimit(1), DM.moveLimit(30)], [8, 8, 8]);
  DM.newGame({}, 5);
  assert.deepEqual([DM.moveLimit(1), DM.shotLimit(1)], [1, 1]);
  DM.deserialize(DM.serialize(G));   // riprendendo la partita tornano 8
  assert.deepEqual([DM.moveLimit(1), DM.shotLimit(1)], [8, 8]);
  DM.setMode('normale');
});

test('Europa 1941: il bordo in alto è giusto (mare sopra la Norvegia, terra russa a est, nessuna striscia finta)', () => {
  const G = DM.newScenario('europa1941', 2, 'normale');
  const b = (lo, la) => DM.bAt(G, ...at(lo, la));
  assert.equal(b(-10, 65.85), 'S');            // mare di Norvegia
  assert.equal(b(5, 65.85), 'S');
  assert.notEqual(b(50, 65.85), 'S');          // la Russia a nord
  assert.equal(b(23.5, 65.6), 'S');            // il golfo di Botnia
  assert.notEqual(DM.terrAt(G, ...at(-10, 65.85)), 0);   // niente terra tedesca nel mare
});

test('Europa 1944: lo sbarco in Normandia; tocca prima agli Alleati; fronti e capitali al posto giusto; i bot giocano', () => {
  const G = DM.newScenario('europa1944', 1, 'normale', { goals: true });
  assert.equal(G.np, 8);
  assert.deepEqual(G.names, ['Stati Uniti', 'Regno Unito', 'Francia Libera', 'Unione Sovietica', 'Germania', 'Ungheria', 'Romania', 'Finlandia']);
  assert.equal(G.p, 0);   // cominciano gli Stati Uniti
  assert.deepEqual(G.al, [1, 1, 1, 1, 2, 2, 2, 2]);
  assert.equal(G.neutral, undefined);
  const cap = o => DM.capitalOf(G, o);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(o => cap(o).name), ['Napoli', 'Londra', 'Algeri', 'Mosca', 'Berlino', 'Budapest', 'Bucarest', 'Helsinki']);
  // chi ha la terra lì (un fiume può passare proprio nel punto: allora si guarda accanto)
  const t = (lo, la) => [[0, 0], [.15, 0], [-.15, 0], [0, .15], [0, -.15]].map(([a, b]) => DM.terrAt(G, ...at(lo + a, la + b))).find(x => x >= 0);
  assert.equal(t(2.5, 48.7), 4);    // Parigi è tedesca
  assert.equal(t(12.6, 41.8), 0);   // Roma è degli Stati Uniti
  assert.equal(t(11.3, 43.8), 4);   // Firenze è ancora tedesca
  assert.equal(t(27.7, 53.8), 4);   // Minsk è ancora tedesca
  assert.equal(t(30.6, 50.4), 3);   // Kiev è sovietica
  assert.equal(t(28.8, 60.6), 7);   // Viipuri è finlandese
  assert.equal(t(3.2, 36.6), 2);    // Algeri, Francia Libera
  // le spiagge: gli eserciti alleati sono già a terra in Normandia, nella terra tedesca, con le flotte davanti
  const near = (o, lo, la, r) => G.units.filter(u => u.o === o && Math.hypot(u.x - at(lo, la)[0], u.y - at(lo, la)[1]) < r);
  for (const [o, lo] of [[0, -1.2], [1, -.4]]) {
    const land = near(o, lo, 49.33, .6).filter(u => DM.TROOPS[u.t].kind === 'land');
    assert.ok(land.length >= 10 && land.every(u => DM.bAt(G, u.x, u.y) !== 'S' && DM.terrAt(G, u.x, u.y) === 4), G.names[o]);
    assert.ok(near(o, lo, 49.95, 1).some(u => u.t === 'N'), 'flotta di ' + G.names[o]);
  }
  // si salva e si riprende; i bot giocano un giro
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.scen, 'europa1944');
  assert.equal(DM.bAt(H, ...at(-10, 50)), 'S');
  for (let k = 0; k < 8; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.equal(H.round, 2);
});

test('Europa 1914: la Grande Guerra; comincia la Germania; l’Italia è neutrale; imperi e confini del 1914; i bot giocano', () => {
  const G = DM.newScenario('europa1914', 4, 'normale', { goals: true });
  assert.equal(G.np, 8);
  assert.deepEqual(G.names, ['Germania', 'Austria-Ungheria', 'Impero ottomano', 'Francia', 'Regno Unito', 'Impero russo', 'Serbia', 'Italia']);
  assert.equal(G.p, 0);   // comincia la Germania
  assert.deepEqual(G.al, [1, 1, 1, 2, 2, 2, 2, 0]);
  assert.deepEqual(G.neutral, [7]);
  assert.ok(DM.atPeace(G, 0, 7) && DM.atPeace(G, 3, 7) && !DM.atPeace(G, 0, 3));
  const cap = o => DM.capitalOf(G, o);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(o => cap(o).name), ['Berlino', 'Vienna', 'Costantinopoli', 'Parigi', 'Londra', 'San Pietroburgo', 'Belgrado', 'Roma']);
  const t = (lo, la) => [[0, 0], [.15, 0], [-.15, 0], [0, .15], [0, -.15]].map(([a, b]) => DM.terrAt(G, ...at(lo + a, la + b))).find(x => x !== undefined && x >= 0);
  assert.equal(t(7.75, 48.6), 0);   // Strasburgo è tedesca
  assert.equal(t(18.65, 54.3), 0);  // Danzica è tedesca
  assert.equal(t(21, 52.2), 5);     // Varsavia è russa
  assert.equal(t(24.9, 60.2), 5);   // Helsinki è russa
  assert.equal(t(24, 49.8), 1);     // Leopoli è austriaca
  assert.equal(t(13.8, 45.7), 1);   // Trieste è austriaca
  assert.equal(t(11.1, 46.1), 1);   // Trento è austriaca
  assert.equal(t(18.4, 43.9), 1);   // Sarajevo è austriaca
  assert.equal(t(23.6, 46.8), 1);   // la Transilvania è ungherese
  assert.equal(t(12.3, 45.5), 7);   // Venezia è italiana
  assert.equal(t(13.2, 32.8), 7);   // Tripoli è italiana
  assert.equal(t(21.4, 42), 6);     // Skopje è serba
  assert.equal(t(44.4, 33.3), 2);   // Baghdad è ottomana
  assert.equal(t(-6.3, 53.3), 4);   // Dublino è britannica
  assert.equal(DM.terrAt(G, ...at(4.4, 50.85)), -1);   // il Belgio è di nessuno
  assert.equal(DM.terrAt(G, ...at(26.1, 44.4)), -1);   // la Romania è neutrale
  // niente carri armati né elicotteri: non c'erano ancora
  assert.ok(G.units.every(u => !['T', 'E'].includes(u.t)));
  // si salva e si riprende; i bot giocano un giro e nessuno attacca l'Italia
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.scen, 'europa1914');
  for (let k = 0; k < 8; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.equal(H.round, 2);
});

test('Europa 1812: Napoleone passa il Niemen; comincia la Francia; confini del 1812; nella Polvere da sparo; i bot giocano', () => {
  const G = DM.newScenario('europa1812', 4, 'normale', { goals: true });
  assert.equal(G.np, 8);
  assert.deepEqual(G.names, ['Impero francese', 'Ducato di Varsavia', 'Austria', 'Prussia', 'Impero russo', 'Regno Unito', 'Spagna e Portogallo', 'Svezia']);
  assert.equal(G.p, 0);
  assert.deepEqual(G.al, [1, 1, 1, 1, 2, 2, 2, 2]);
  assert.equal(G.neutral, undefined);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(o => DM.capitalOf(G, o).name), ['Parigi', 'Varsavia', 'Vienna', 'Berlino', 'San Pietroburgo', 'Londra', 'Cadice', 'Stoccolma']);
  const t = (lo, la) => [[0, 0], [.15, 0], [-.15, 0], [0, .15], [0, -.15]].map(([a, b]) => DM.terrAt(G, ...at(lo + a, la + b))).find(x => x !== undefined && x >= 0);
  assert.equal(t(4.4, 50.85), 0);   // Bruxelles è francese
  assert.equal(t(12.5, 41.9), 0);   // Roma è dell'Impero
  assert.equal(t(-3.7, 40.4), 0);   // Madrid è occupata dai Francesi
  assert.equal(t(-9.1, 38.8), 6);   // Lisbona è libera
  assert.equal(t(13.4, 37.7), 5);   // la Sicilia è difesa dagli Inglesi
  assert.equal(t(21, 52.2), 1);     // Varsavia
  assert.equal(t(20.5, 54.7), 3);   // Königsberg è prussiana
  assert.equal(t(24, 49.8), 2);     // Leopoli è austriaca
  assert.equal(t(25.3, 54.7), 4);   // Vilna è russa
  assert.equal(t(24.9, 60.2), 4);   // la Finlandia è russa
  assert.equal(DM.terrAt(G, ...at(29, 41)), -1);   // l'Impero ottomano è terra di nessuno
  assert.equal(DM.terrAt(G, ...at(9.1, 40)), -1);  // e anche la Sardegna
  // la Grande Armata è sul Niemen, davanti all'esercito russo
  const big = G.units.filter(u => u.o === 0 && Math.hypot(u.x - at(22.5, 54.3)[0], u.y - at(22.5, 54.3)[1]) < .8);
  assert.ok(big.length >= 20);
  assert.equal(DM.mode, 'polvere');
  assert.ok(G.units.every(u => DM.TROOPS[u.t]));
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.scen, 'europa1812');
  for (let k = 0; k < 8; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.equal(H.round, 2);
});

test('Italia 1860: i Mille a Marsala; sulla mappa segreta dell’Italia; Austria e Francia neutrali; i bot giocano', () => {
  const G = DM.newScenario('italia1860', 1, 'normale', { goals: true });
  assert.equal(G.np, 6);
  assert.deepEqual(G.names, ['Garibaldini', 'Regno di Sardegna', 'Regno delle Due Sicilie', 'Stato Pontificio', 'Impero d’Austria', 'Francia']);
  assert.equal(G.p, 0);   // comincia Garibaldi
  assert.deepEqual(G.al, [1, 1, 2, 2, 0, 0]);
  assert.deepEqual(G.neutral, [4, 5]);
  assert.ok(DM.atPeace(G, 1, 4) && DM.atPeace(G, 0, 5) && DM.atPeace(G, 4, 5) && !DM.atPeace(G, 0, 2));
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(o => DM.capitalOf(G, o).name), ['Marsala', 'Torino', 'Napoli', 'Roma', 'Venezia', 'Nizza']);
  // la terra è quella della mappa segreta dell'Italia (con le sue montagne)
  const v = DM.SCEN_DATA.italia1860.view, it = (lo, la) => [(lo - v[0]) / (v[1] - v[0]) * DM.W, (la - v[2]) / (v[3] - v[2]) * DM.H];
  assert.deepEqual(v, DM.SECRET_MASKS.italia.view);
  assert.equal(DM.bAt(G, ...it(11, 39.5)), 'S');   // il Tirreno
  assert.ok(['A', 'H', 'M'].includes(DM.bAt(G, ...it(7.87, 45.94))));   // il Monte Rosa, sulle Alpi
  const t = (lo, la) => [[0, 0], [.08, 0], [-.08, 0], [0, .08], [0, -.08]].map(([a, b]) => DM.terrAt(G, ...it(lo + a, la + b))).find(x => x !== undefined && x >= 0);
  assert.equal(t(9.2, 45.5), 1);    // Milano è piemontese
  assert.equal(t(11.25, 43.8), 1);  // Firenze anche
  assert.equal(t(12.55, 44.05), 1); // e Rimini (la Romagna)
  assert.equal(t(13.5, 43.6), 3);   // Ancona è del Papa
  assert.equal(t(12.5, 42), 3);     // Roma
  assert.equal(t(14.3, 40.9), 2);   // Napoli
  assert.equal(t(13.35, 38.1), 2);  // Palermo è ancora dei Borbone
  assert.equal(t(12.47, 37.82), 0); // Marsala è dei Garibaldini
  assert.equal(t(11, 45.45), 4);    // Verona è austriaca
  assert.equal(t(10.8, 45.15), 4);  // Mantova anche
  assert.equal(t(7.27, 43.75), 5);  // Nizza è francese
  assert.equal(t(9.1, 39.3), 1);    // la Sardegna è piemontese
  assert.equal(DM.terrAt(G, ...it(8.2, 46.8)), -1);   // la Svizzera è di nessuno
  // i Mille: 10 soldati a Marsala e 2 navi davanti
  assert.equal(G.units.filter(u => u.o === 0 && u.t === 'S').length, 10);
  assert.equal(G.units.filter(u => u.o === 0 && u.t === 'N').length, 2);
  assert.equal(DM.mode, 'polvere');
  assert.ok(G.units.every(u => DM.TROOPS[u.t]));
  // i soldati francesi sono a Roma, sulla terra del Papa
  assert.ok(G.units.some(u => u.o === 5 && DM.terrAt(G, u.x, u.y) === 3));
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.scen, 'italia1860');
  assert.equal(DM.bAt(H, ...it(11, 39.5)), 'S');
  for (let k = 0; k < 6; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.equal(H.round, 2);
});

test('Pacifico 1941: una mappa nuova dall’India alle Hawaii; il Giappone attacca Pearl Harbor; l’URSS è neutrale; i bot giocano', () => {
  const G = DM.newScenario('pacifico1941', 2, 'normale', { goals: true });
  assert.equal(G.np, 8);
  assert.deepEqual(G.names, ['Giappone', 'Thailandia', 'Stati Uniti', 'Regno Unito', 'Paesi Bassi', 'Cina', 'Australia', 'Unione Sovietica']);
  assert.equal(G.p, 0);   // comincia il Giappone
  assert.deepEqual(G.al, [1, 1, 2, 2, 2, 2, 2, 0]);
  assert.deepEqual(G.neutral, [7]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(o => DM.capitalOf(G, o).name), ['Tokyo', 'Bangkok', 'Pearl Harbor', 'Singapore', 'Batavia', 'Chongqing', 'Darwin', 'Vladivostok']);
  const v = DM.SCEN_DATA.pacifico1941.view, P = (lo, la) => [(lo - v[0]) / (v[1] - v[0]) * DM.W, (la - v[2]) / (v[3] - v[2]) * DM.H];
  assert.equal(DM.bAt(G, ...P(170, 30)), 'S');      // l'oceano
  assert.notEqual(DM.bAt(G, ...P(202.0, 21.45)), 'S');   // Oahu, nelle Hawaii (oltre 180°)
  assert.notEqual(DM.bAt(G, ...P(182.63, 28.21)), 'S');  // Midway, ingrandita
  const t = (lo, la) => [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]].map(([a, b]) => DM.terrAt(G, ...P(lo + a, la + b))).find(x => x !== undefined && x >= 0);
  assert.equal(t(139.7, 36), 0);    // Giappone
  assert.equal(t(127, 37.5), 0);    // la Corea è giapponese
  assert.equal(t(121.4, 31.4), 0);  // Shanghai è occupata
  assert.equal(t(106.5, 29.6), 5);  // Chongqing è cinese
  assert.equal(t(105.8, 21.2), 0);  // Hanoi: l'Indocina è occupata
  assert.equal(t(100.5, 14), 1);    // Bangkok
  assert.equal(t(121, 15), 2);      // le Filippine sono americane
  assert.equal(t(101.7, 3.2), 3);   // la Malesia è britannica
  assert.equal(t(110, -7.3), 4);    // Giava è olandese
  assert.equal(t(133.5, -20), 6);   // l'Australia
  assert.equal(t(106.9, 47.9), 7);  // la Mongolia con i Sovietici
  // la flotta giapponese è davanti a Pearl Harbor, quella americana all'ancora
  const near = (o, lo, la, r) => G.units.filter(u => u.o === o && Math.hypot(u.x - P(lo, la)[0], u.y - P(lo, la)[1]) < r);
  assert.ok(near(0, 201.3, 25, .6).filter(u => u.t === 'N').length >= 8);
  assert.ok(near(2, 202, 20.2, .6).filter(u => u.t === 'N').length >= 8);
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.scen, 'pacifico1941');
  assert.notEqual(DM.bAt(H, ...P(202.0, 21.45)), 'S');
  for (let k = 0; k < 8; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.equal(H.round, 2);
});

test('Corea 1950: una mappa nuova della penisola; il confine è il 38° parallelo; la Cina è col Nord, l’URSS neutrale; i bot giocano', () => {
  const G = DM.newScenario('corea1950', 2, 'normale', { goals: true });
  assert.equal(G.np, 6);
  assert.deepEqual(G.names, ['Corea del Nord', 'Cina', 'Corea del Sud', 'Stati Uniti', 'Regno Unito', 'Unione Sovietica']);
  assert.equal(G.p, 0);   // comincia la Corea del Nord
  assert.deepEqual(G.al, [1, 1, 2, 2, 2, 0]);
  assert.deepEqual(G.neutral, [5]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(o => DM.capitalOf(G, o).name), ['Pyongyang', 'Shenyang', 'Seul', 'Tokyo', 'Kure', 'Vladivostok']);
  const v = DM.SCEN_DATA.corea1950.view, P = (lo, la) => [(lo - v[0]) / (v[1] - v[0]) * DM.W, (la - v[2]) / (v[3] - v[2]) * DM.H];
  assert.equal(DM.bAt(G, ...P(124.5, 36.5)), 'S');   // il Mar Giallo
  assert.equal(DM.bAt(G, ...P(129.5, 34.3)) === 'S' || DM.bAt(G, ...P(129.0, 34.9)) === 'S', true);   // lo stretto di Corea
  const t = (lo, la) => [[0, 0], [.1, 0], [-.1, 0], [0, .1], [0, -.1]].map(([a, b]) => DM.terrAt(G, ...P(lo + a, la + b))).find(x => x !== undefined && x >= 0);
  assert.equal(t(127.5, 38.2), 0);   // appena a nord del 38° parallelo: Nord
  assert.equal(t(127.5, 37.8), 2);   // appena a sud: Sud
  assert.equal(t(123.4, 41.8), 1);   // la Manciuria è cinese
  assert.equal(t(139.5, 36), 3);     // il Giappone è occupato dagli Americani
  assert.equal(t(133, 34.8), 4);     // la zona di Kure è del Commonwealth
  assert.equal(t(130.5, 33.3), 3);   // il Kyushu è americano
  assert.equal(t(132, 43.6), 5);     // Vladivostok
  // i carri armati nordcoreani sono sul confine
  const near = (o, lo, la, r) => G.units.filter(u => u.o === o && Math.hypot(u.x - P(lo, la)[0], u.y - P(lo, la)[1]) < r);
  assert.ok(near(0, 126.7, 38.25, .6).filter(u => u.t === 'T').length >= 4);
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.scen, 'corea1950');
  for (let k = 0; k < 6; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.equal(H.round, 2);
});

test('Secessione 1861: Unione contro Confederazione, Kentucky e Canada neutrali; i Grandi Laghi e i fiumi veri; i bot giocano', () => {
  const G = DM.newScenario('secessione1861', 0, 'normale', { goals: true });
  assert.equal(G.np, 4);
  assert.deepEqual(G.names, ['Unione', 'Confederazione', 'Kentucky', 'Regno Unito']);
  assert.equal(G.p, 0);   // comincia l'Unione
  assert.deepEqual(G.al, [1, 2, 0, 0]);
  assert.deepEqual(G.neutral, [2, 3]);
  assert.deepEqual([0, 1, 2, 3].map(o => DM.capitalOf(G, o).name), ['Washington', 'Richmond', 'Frankfort', 'Québec']);
  const v = DM.SCEN_DATA.secessione1861.view, P = (lo, la) => [(lo - v[0]) / (v[1] - v[0]) * DM.W, (la - v[2]) / (v[3] - v[2]) * DM.H];
  // i Grandi Laghi sono acqua dolce, il Golfo del Messico e l'Atlantico sono mare
  for (const [lo, la] of [[-87, 43.5], [-81.5, 42.2], [-77.6, 43.6], [-82.5, 44.8]]) assert.equal(DM.bAt(G, ...P(lo, la)), 'F', 'lago a ' + lo + ',' + la);
  assert.equal(DM.bAt(G, ...P(-88, 27)), 'S');
  assert.equal(DM.bAt(G, ...P(-70, 38)), 'S');
  // il Potomac divide Washington dalla Virginia
  assert.ok([-77.0, -77.05, -77.1].some(lo => DM.bAt(G, ...P(lo, 38.86)) === 'F'));
  const t = (lo, la) => [[0, 0], [.1, 0], [-.1, 0], [0, .1], [0, -.1]].map(([a, b]) => DM.terrAt(G, ...P(lo + a, la + b))).find(x => x !== undefined && x >= 0);
  assert.equal(t(-75.5, 40.5), 0);   // Pennsylvania: Unione
  assert.equal(t(-92.5, 38.5), 0);   // Missouri: resta all'Unione
  assert.equal(t(-80.5, 38.8), 0);   // Virginia Occidentale: con l'Unione
  assert.equal(t(-78.5, 37.5), 1);   // Virginia: Confederazione
  assert.equal(t(-89.5, 32.5), 1);   // Mississippi
  assert.equal(t(-97, 31), 1);       // Texas
  assert.equal(t(-85, 37.5), 2);     // Kentucky
  assert.equal(t(-75, 45.8), 3);     // il Canada è britannico
  // niente navi chiuse nei fiumi: tutte nel mare aperto
  G.units.filter(u => u.t === 'N').forEach(u => assert.equal(DM.bAt(G, u.x, u.y), 'S'));
  // la grande armata dell'Unione davanti a Washington, quella del Sud vicino a Manassas
  const near = (o, lo, la, r) => G.units.filter(u => u.o === o && Math.hypot(u.x - P(lo, la)[0], u.y - P(lo, la)[1]) < r);
  assert.ok(near(0, -77.55, 39.4, .6).length >= 12);
  assert.ok(near(1, -77.75, 38.45, .6).length >= 10);
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.scen, 'secessione1861');
  for (let k = 0; k < 4; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.equal(H.round, 2);
});

test('invenzioni: nella macchina del tempo si compra solo quello che era già stato inventato; ogni giro sono 3 mesi', () => {
  // 1812: niente aeroporto nella Capitale, niente mine, sottomarini, aerei, carri armati, bombe
  const A = DM.newScenario('europa1812', 0, 'normale', {});
  assert.ok(!A.sites.some(s => s.k === 'aer'));
  for (const k of ['mina', 'U', 'E', 'aer', 'T', 'A', 'bomba', 'superbomba']) assert.equal(DM.invented(A, k), false, k);
  for (const k of ['S', 'N', 'C', 'X', 'citta', 'porto', 'muro', 'ponte1', 'poz_velocita']) assert.equal(DM.invented(A, k), true, k);
  const cap = DM.capitalOf(A, 0); cap.inv.mon = 1e7; Object.assign(cap.inv.mat, { petrolio: 1e5, ferro: 1e5, piombo: 1e5, titanio: 1e5, uranio: 1e3 });
  assert.match(DM.buy(A, cap, 'S'), /creato/);
  // 1914: l'Aereo c'è già (si chiama Aereo, non Elicottero); il Carrarmato arriva al giro 10, settembre 1916, con la notizia
  const G = DM.newScenario('europa1914', 0, 'normale', {});
  DM.game = G;
  assert.equal(DM.trName('E'), 'Aereo');
  assert.equal(DM.invented(G, 'E'), true);
  assert.deepEqual([DM.invented(G, 'T'), DM.inventRound(G, 'T').r, DM.inventRound(G, 'T').date], [false, 10, 'settembre 1916']);
  const c = DM.capitalOf(G, 0); c.inv.mon = 1e7; Object.assign(c.inv.mat, { petrolio: 1e5, piombo: 1e5, titanio: 1e5 });
  assert.match(DM.buy(G, c, 'T'), /Arriva al giro 10 \(settembre 1\.?916\)/);
  while (G.round < 10) DM.endTurn(G);
  assert.equal(DM.dateText(DM.gameMonths(G)), 'novembre 1916');
  assert.equal(DM.invented(G, 'T'), true);
  assert.ok(G.news.some(n => /^Settembre 1916: .*carro armato/.test(n.x)));
  // i bot non comprano quello che non c'è ancora
  const H = DM.newScenario('europa1812', -1, 'normale', {});
  for (let k = 0; k < 2 * H.np; k++) { for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.ok(!H.units.some(u => 'UETA'.includes(u.t)));
  assert.ok(!(H.mines || []).length);
  // la Bomba arriva con l'Aereo (novembre 1911), la Superbomba nel luglio 1945
  assert.deepEqual([DM.invented(G, 'bomba'), DM.invented(G, 'superbomba')], [true, false]);
  const W = DM.newScenario('europa1944', 0, 'normale', {});
  assert.deepEqual([DM.invented(W, 'superbomba'), DM.inventRound(W, 'superbomba').r, DM.inventRound(W, 'superbomba').date], [false, 6, 'luglio 1945']);
  // Corea 1950: gli elicotteri e la Superbomba ci sono già; fuori dalla macchina del tempo c'è tutto
  const K = DM.newScenario('corea1950', 0, 'normale', {});
  DM.game = K;
  assert.equal(DM.trName('E'), 'Elicottero');
  assert.equal(DM.invented(K, 'superbomba'), true);
  const N = DM.newGame({}, 7);
  assert.equal(DM.invented(N, 'superbomba'), true);
  DM.game = null;
});

// ---- la cresta delle Alpi e le carte della montagna ----
const viewOf = (G, id) => DM.scenData(G.map.opts, id).view;
const geo = (G, id) => { const v = viewOf(G, id); return { x: lo => (lo - v[0]) / (v[1] - v[0]) * DM.W, y: la => (la - v[2]) / (v[3] - v[2]) * DM.H }; };
// da nord a sud lungo un meridiano: dove comincia e dove finisce l'Alta montagna
const crestAt = (G, P, lo, la1, la2) => { let first = null, last = null; for (let y = P.y(la1); y <= P.y(la2); y += .05) if (DM.bAt(G, P.x(lo), y) === 'A') { if (first === null) first = y; last = y; } return first === null ? null : [first, last]; };

test('Alpi: una cresta continua di Alta montagna dalle Alpi Marittime alle Giulie; la costa ligure resta aperta', () => {
  for (const id of ['roma218', 'europa1941']) {
    const G = DM.newScenario(id, 0, 'normale'), P = geo(G, id);
    // ogni meridiano dalle Alpi Marittime alle Giulie attraversa la cresta
    for (let lo = 7.0; lo <= 13.8; lo += .1) assert.ok(crestAt(G, P, lo, 48.0, 44.0), id + ': cresta a ' + lo.toFixed(1));
    // la costa ligure, da Nizza a Genova, senza Alta montagna: una visita a caselle di 1 mm
    const st = .1, ok = (x, y) => { const b = DM.bAt(G, x, y); return b && !'SFA'.includes(b); };
    const s = [Math.round(P.x(7.0) / st), Math.round(P.y(43.75) / st)], t = [Math.round(P.x(8.8) / st), Math.round(P.y(44.4) / st)];
    const x0 = Math.round(P.x(6.6) / st), x1 = Math.round(P.x(9.2) / st), y0 = Math.round(P.y(44.6) / st), y1 = Math.round(P.y(43.4) / st);
    const seen = new Set(), q = [];
    // si parte dalla prima casella di terra vicino a Nizza
    for (let d = 0; d < 20 && !q.length; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) if (!q.length && ok((s[0] + i + .5) * st, (s[1] + j + .5) * st)) { q.push([s[0] + i, s[1] + j]); seen.add((s[0] + i) + ',' + (s[1] + j)); }
    let found = false;
    for (let k = 0; k < q.length && !found; k++) {
      const [i, j] = q[k];
      if (Math.abs(i - t[0]) < 6 && Math.abs(j - t[1]) < 6) found = true;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj, key = a + ',' + b;
        if (a < x0 || a > x1 || b < y0 || b > y1 || seen.has(key) || !ok((a + .5) * st, (b + .5) * st)) continue;
        seen.add(key); q.push([a, b]);
      }
    }
    assert.ok(found, id + ': da Nizza a Genova lungo la costa senza Alta montagna');
    assert.deepEqual(G.sites.filter(z => DM.bAt(G, z.x, z.y) === 'A').map(z => z.name), [], id + ': nessun edificio sulla cresta');
  }
});

test('carte della montagna: chi attraversa la cresta pesca una carta del mazzo della sua epoca (solo se scelte, solo negli scenari con le Alpi)', () => {
  const cross = (G, id) => {
    const P = geo(G, id), [a, b] = crestAt(G, P, 8.0, 47.2, 45.8);
    const u = G.units.find(z => z.o === G.p && DM.TROOPS[z.t].kind === 'land' && !z.carried);
    DM.armyOf(G, u).forEach(z => { z.g = null; });
    u.x = P.x(8.0); u.y = a - .3; u.m = false; delete u.mc;
    G.cardsShown = [];
    DM.moveUnit(G, u, P.x(8.0), b + .3);
    return G.cardsShown;
  };
  const G = DM.newScenario('roma218', 0, 'normale', { mcards: true });
  assert.equal(G.mcards, true);
  const c = cross(G, 'roma218');
  assert.equal(c.length, 1);
  assert.equal(c[0].deck, 'A');
  assert.ok(DM.MOUNTAIN_CARDS.antica.some(k => k.text === c[0].text), 'carta dell’Antichità');
  assert.equal(DM.deserialize(DM.serialize(G)).mcards, true);   // si salva con la partita
  assert.equal(cross(DM.newScenario('roma218', 0, 'normale', { mcards: false }), 'roma218').length, 0);   // «No»: niente carte
  const H = DM.newScenario('europa1941', 0, 'normale', { mcards: true }), h = cross(H, 'europa1941');
  assert.equal(h.length, 1);
  assert.ok(DM.MOUNTAIN_CARDS.normale.some(k => k.text === h[0].text), 'carta di oggi');
  assert.equal(DM.newScenario('grecia480', 0, 'normale', { mcards: true }).mcards, undefined);   // in Grecia non ci sono le Alpi
  // i mazzi: 7 carte, una sola valanga e il passo libero in tutti
  for (const m of ['antica', 'medioevo', 'polvere', 'normale']) {
    assert.equal(DM.MOUNTAIN_CARDS[m].length, 7, m);
    assert.ok(DM.MOUNTAIN_CARDS[m].some(k => /valanga/.test(k.text)) && DM.MOUNTAIN_CARDS[m].some(k => /passo è libero/.test(k.text)), m);
  }
});

test('carta «vista dalla cima» negli scenari: gittata doppia solo per chi tira da lontano, senza sommarla all’Alta montagna', () => {
  const G = DM.newScenario('roma218', 0, 'normale', { mcards: true });
  let A = null, P = null;
  for (let y = .25; y < DM.H && !(A && P); y += .25) for (let x = .25; x < DM.W && !(A && P); x += .25) { const b = DM.bAt(G, x, y); if (!A && b === 'A') A = [x, y]; if (!P && b === 'P') P = [x, y]; }
  const g = (t, p, vista) => { const u = DM.addUnit(G, t, 0, ...p); if (vista) u.vista = G.round + 2; return DM.stat(G, u)[1]; };
  assert.equal(g('F', A, true), g('F', A, false));   // Arciere in Alta montagna: resta ×2,5 (6,2), non ×5
  assert.equal(g('F', A, false), 6.2);
  assert.equal(g('F', P, true), 5);                  // sceso in pianura: 2,5 × 2
  assert.equal(g('S', P, true), .5);                 // lo Spadaccino (corpo a corpo) non cambia
});
