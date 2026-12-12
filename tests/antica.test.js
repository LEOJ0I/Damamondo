// Modalità Antichità (🧪 Laboratorio): tabelle, kit, gittata doppia in Montagna e Tundra, Catapulta, Frecce infuocate, Fulmine di Giove, bot.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testBiome } = require('./helpers');

// partita antica sulla mappa di prova (Montagna x 20–26, Tundra x 14–20, y < 8)
function agame(np = 2) {
  const map = DM.mapFromFn(testBiome);
  map.opts.mode = 'antica';
  const G = DM.newGame(map.opts, 1, map);
  DM.setPlayers(G, np);
  const caps = [[15, 20], [45, 20], [15, 30]];
  for (let i = 0; i < np; i++) { DM.chooseKit(G, 0); DM.placeCapital(G, caps[i][0], caps[i][1]); }
  return G;
}
const rich = s => { s.inv.mon = 1e7; DM.MATERIALS.forEach(m => { s.inv.mat[m] = 1e5; }); };

test('Antichità: tabelle, legno, miniere; tornando al normale tutto torna com’era', () => {
  DM.setMode('antica');
  assert.ok(DM.isAntica());
  assert.equal(DM.TROOP_KEYS, 'SFLKTPNCX');
  assert.deepEqual('SFLKTPNCX'.split('').map(k => DM.TROOPS[k].name), ['Spadaccino', 'Arciere', 'Legionario', 'Cavaliere', 'Elefante', 'Catapulta', 'Trireme', 'Carro coi buoi', 'Nave da carico']);
  for (const k of ['E', 'U', 'A', 'aer', 'mina', 'upg_mina']) assert.equal(DM.COST[k], undefined, k);
  assert.ok(DM.MATERIALS.includes('legno'));
  for (const m of ['piombo', 'titanio', 'uranio', 'petrolio']) assert.ok(!DM.MATERIALS.includes(m), m);
  assert.equal(DM.MINE_TABLE.P, 'carbone carbone rame rame legno legno');
  // la pietra: in Montagna, Alta montagna, Deserto e Vulcanico; 5 t per miniera, il legno 2 t
  assert.equal(Object.values(DM.MINE_TABLE).join(' ').split(' ').filter(m => m === 'pietra').length, 5);
  assert.deepEqual([DM.QTY.legno, DM.QTY.pietra, DM.unitOf('pietra'), DM.BANK.pietra[1]], [2000, 5, 't', 4000]);
  assert.deepEqual([DM.COST.F[0], DM.COST.P[0].r, DM.COST.muro[0].r, DM.ROAD_COST.r], [{ m: 4000, r: { legno: 400 } }, { legno: 2000, pietra: 2 }, { pietra: 5 }, { pietra: 3, oro: 100 }]);
  assert.ok(Object.values(DM.MINE_TABLE).every(t => t.split(' ').every(m => DM.MATERIALS.includes(m))), 'nelle miniere solo materiali antichi');
  assert.ok(Object.values(DM.COST).every(c => c.every(o => Object.keys(o.r).every(m => DM.MATERIALS.includes(m) || m === 'legno'))), 'nei costi solo materiali antichi');
  assert.deepEqual([DM.nameOf('bomba'), DM.nameOf('superbomba')], ['Frecce infuocate', 'Fulmine di Giove']);
  DM.setMode('normale');
  assert.equal(DM.TROOP_KEYS, 'SNETUCXA');
  assert.equal(DM.TROOPS.S.name, 'Soldato');
  assert.equal(DM.TROOPS.F, undefined);
  assert.equal(DM.TROOPS.L, undefined);
  assert.ok(DM.MATERIALS.includes('piombo') && !DM.MATERIALS.includes('legno'));
  assert.equal(DM.nameOf('bomba'), 'Bomba');
  assert.equal(DM.RANGE_BIOMES, 'T');
  assert.deepEqual([DM.RANGE_MULT, DM.ROAD_COST.r], [{}, { ferro: 2000, oro: 100 }]);
  assert.ok(!DM.MATERIALS.includes('pietra'));
});

test('Antichità: kit con Spadaccini e Arcieri, niente Aeroporto; si comprano solo le cose antiche', () => {
  const G = agame();
  assert.deepEqual([G.players[0].res.S, G.players[0].res.F, G.players[0].res.L], [3, 2, 1]);
  assert.ok(!G.sites.some(s => s.k === 'aer'));
  const cap = DM.capitalOf(G, 0); rich(cap);
  assert.doesNotMatch(DM.buy(G, cap, 'E'), /creat/);
  for (const k of ['S', 'F', 'K', 'T', 'P', 'C']) assert.match(DM.buy(G, cap, k), /creat/, k);
  assert.equal(G.units.filter(u => u.o === 0 && u.t === 'F').length, 1);
  DM.setMode('normale');
  // su una mappa vera: salvata e riaperta resta antica
  const R = DM.newGame({ mode: 'antica', isl: 1, hum: 2, temp: 2, comp: 2 }, 5);
  assert.ok(DM.isAntica());
  DM.setPlayers(R, 2);
  DM.setMode('normale');
  const H = DM.deserialize(DM.serialize(R));
  assert.equal(H.map.opts.mode, 'antica');
  assert.ok(DM.isAntica());
  DM.setMode('normale');
});

test('Antichità: gittata doppia in Montagna e Tundra, ×2,5 in Alta montagna, solo per chi tira da lontano', () => {
  const G = agame();
  const at = (t, x, y) => DM.stat(G, DM.addUnit(G, t, 0, x, y))[1];
  assert.equal(at('F', 10, 20), 2.5);
  assert.equal(at('F', 23, 5), 5);      // Montagna
  assert.equal(at('F', 10, 37), 6.2);   // Alta montagna: 6,25 → 6,2
  assert.equal(at('P', 10, 37), 10);
  assert.equal(at('P', 17, 5), 8);      // Tundra
  assert.equal(at('S', 23, 5), .5);     // corpo a corpo: niente
  assert.equal(at('K', 17, 5), .5);
  // la bacca della tundra non allunga il corpo a corpo
  const s = DM.addUnit(G, 'S', 0, 10, 20); s.bf = { k: 'T', until: G.round + 5 };
  assert.equal(DM.stat(G, s)[1], .5);
  DM.setMode('normale');
});

test('Antichità: la Catapulta fa 200 danni alle truppe e 1.500 agli edifici', () => {
  const G = agame();
  const foeCap = DM.capitalOf(G, 1), hp = foeCap.hp;
  const c = DM.addUnit(G, 'P', 0, foeCap.x - 3.5, foeCap.y);
  const tg = DM.shootTargets(G, foeCap.x, foeCap.y).find(t => t.type === 'site');
  assert.match(DM.shootAt(G, c, tg), /1\.?500 danni/);
  assert.equal(foeCap.hp, hp - 1500);
  DM.endTurn(G); DM.endTurn(G);
  const e = DM.addUnit(G, 'S', 1, 30, 25), c2 = DM.addUnit(G, 'P', 0, 27, 25);
  DM.shootAt(G, c2, DM.shootTargets(G, 30, 25)[0]);
  assert.ok(!G.units.includes(e), 'lo Spadaccino (120 di vita) non resiste a 200 danni');
  DM.setMode('normale');
});

test('Antichità: Frecce infuocate su un’area, Fulmine di Giove senza radioattività', () => {
  const G = agame();
  const cap = DM.capitalOf(G, 0); rich(cap);
  assert.match(DM.buy(G, cap, 'bomba'), /Frecce infuocate/);
  const a = DM.addUnit(G, 'K', 1, 20, 20), b = DM.addUnit(G, 'K', 1, 20.3, 20);
  assert.match(DM.launchBombAt(G, cap, 'bomba', null, 20, 20), /Frecce infuocate: 1\.?500 danni a 2 truppe/);
  assert.ok(!G.units.includes(a) && !G.units.includes(b));
  assert.ok(!G.units.some(u => u.o === 1 && u.t === 'S'), 'i Cavalieri non lasciano l’autista');
  DM.endTurn(G); DM.endTurn(G);
  assert.match(DM.buy(G, cap, 'superbomba'), /Fulmine di Giove/);
  G.shots = 0; G.round = 21;
  const r = DM.launchBombAt(G, cap, 'superbomba', null, 25, 25);
  assert.match(r, /^Fulmine di Giove/);
  assert.doesNotMatch(r, /radioattiv/);
  assert.equal(G.rad.length, 0);
  DM.setMode('normale');
});

test('Antichità: i bot giocano con le truppe antiche', () => {
  const G = agame(3);
  DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'difficile'); DM.setBot(G, 2, 'facile');
  for (const s of G.sites) if (s.k === 'cap') rich(s);
  for (let k = 0; k < 4 * G.np; k++) { for (const a of DM.botTurn(G)) assert.equal(typeof a.msg, 'string'); DM.endTurn(G); }
  assert.ok(G.units.every(u => 'SFLKTPNCX'.includes(u.t)), 'solo truppe antiche');
  assert.ok(G.units.some(u => 'FKTP'.includes(u.t)), 'i bot comprano anche le truppe nuove');
  DM.setMode('normale');
});

test('Antichità: le carte degli eventi parlano delle cose antiche (vento, tempesta, nebbia, meteoriti, peste)', () => {
  const G = agame();
  const all = Object.values(DM.CARDS_ANTICA).flat();
  assert.equal(all.length, Object.values(DM.CARDS_NORMAL).flat().length);
  for (const c of all) assert.doesNotMatch(c.text, /Elicotter|Soldat|Bomb|Carrarmat|Navi Carro|Aerei/, c.text);
  // vento: Arcieri e Catapulte a metà gittata, il corpo a corpo no
  const f = DM.addUnit(G, 'F', 0, 10, 20), s = DM.addUnit(G, 'S', 0, 10, 21);
  G.events.push({ k: 'vento', until: G.round + 3 });
  assert.deepEqual([DM.stat(G, f)[1], DM.stat(G, s)[1]], [1.25, .5]);
  // meteoriti: Catapulte, Carri e navi a metà prezzo (l'Elefante no); il Banco paga la metà metalli e pietra (il legno no)
  G.events.push({ k: 'meteoriti', until: G.round + 3 });
  assert.equal(DM.costOf(G, 'P')[0].m, 15000);
  assert.equal(DM.costOf(G, 'T')[0].m, 80000);
  assert.deepEqual([DM.bankPrice(G, 'pietra'), DM.bankPrice(G, 'ferro'), DM.bankPrice(G, 'legno')], [2000, 1500, 4000]);
  // peste: muore il 10% di Spadaccini, Arcieri e Cavalieri dell'esercito
  const A = []; for (let i = 0; i < 10; i++) A.push(DM.addUnit(G, 'F', 1, 40, 30 + i * .01));
  A.forEach(u => { u.g = 99; });
  const r = DM.CARDS_ANTICA.giri10.find(c => c.fx === 'epidemia').play(G, [], 0);
  assert.match(r, /^1 combattente muore\./);
  assert.equal(G.units.filter(u => u.g === 99 && u.hp > 0).length, 9);
  DM.setMode('normale');
});

test('il capitolo delle Regole: tabelle antiche, e poi la modalità torna com’era', () => {
  DM.setMode('normale');
  const h = DM.anticaRulesHTML();
  assert.equal(DM.mode, 'normale');
  assert.equal(DM.TROOP_KEYS.includes('F'), false);
  for (const re of [/Spadaccino/, /Catapulta/, /×2,5 in Alta montagna/, /6,2/, /Frecce infuocate/, /Fulmine di Giove/, /non lascia l’area radioattiva/, /Strada lastricata/, /A\.1/]) assert.match(h, re);
  assert.doesNotMatch(h, /Carrarmato<|Elicottero</);
  assert.doesNotMatch(h, /teletrasport/i);
});

test('il Legionario: 120 di danno, 250 di vita, 2 punti; lo scudo dimezza le frecce degli Arcieri ma non le spade', () => {
  const G = agame();
  assert.deepEqual([DM.TROOPS.L.dmg, DM.TROOPS.L.hp, DM.LAND_PTS.L, DM.TROOP_VALUE.L, DM.TROOPS.K.dmg], [120, 250, 2, 2, 150]);
  assert.deepEqual(DM.COST.L, [{ m: 7000, r: { rame: 2, ferro: 200 } }]);
  assert.deepEqual([DM.BIOME_DMG.L, DM.BIOME_DMG.K, DM.BIOME_DMG.S], [{ D: 80, G: 170 }, { D: 110, G: 210 }, { D: 60, G: 130 }]);
  G.round = 21;
  const leg = DM.addUnit(G, 'L', 1, 40, 25), arc = DM.addUnit(G, 'F', 0, 38, 25);
  assert.match(DM.shoot(G, arc, 40, 25), /30 danni/);
  assert.equal(leg.hp, 220);
  const sw = DM.addUnit(G, 'S', 0, 39.7, 25);
  assert.match(DM.shoot(G, sw, 40, 25), /90 danni/);
  assert.equal(leg.hp, 130);
  // muore senza lasciare nessuno
  const k = DM.addUnit(G, 'K', 0, 39.7, 25.1); leg.hp = 100;
  DM.shoot(G, k, 40, 25);
  assert.ok(!G.units.includes(leg) && !G.units.some(u => u.o === 1 && u.t === 'S'));
  DM.setMode('normale');
});

test('epoche antiche: sulla strada raddoppiano tutte le truppe di terra tranne il Carro', () => {
  for (const mode of ['antica', 'medioevo', 'polvere']) {
    DM.setMode(mode);
    const map = DM.mapFromFn(testBiome);
    map.opts.mode = mode;
    const G = DM.newGame(map.opts, 1, map);
    for (const k of DM.TROOP_KEYS) {
      if (DM.TROOPS[k].kind !== 'land') continue;
      const u = { t: k, o: 0, x: 20, y: 20 }, v = DM.speedAt(G, u, 20, 20, false), w = DM.speedAt(G, u, 20, 20, true);
      assert.equal(w, k === 'C' ? v : v * 2, mode + ' ' + DM.TROOPS[k].name);
    }
  }
  DM.setMode('normale');
});

test('Macchina del tempo nell’Antichità: Roma contro Cartagine, 218 a.C. (per tutti, sempre con le regole antiche)', () => {
  const S = DM.scenarioById('roma218');
  assert.ok(S && !S.lab && S.era === 'antica');
  assert.ok(DM.scenarioList(false).includes(S), 'si vede anche senza Laboratorio');
  const G = DM.newScenario('roma218', 0, 'normale', { goals: true });   // anche senza opts.era: è sempre nell'Antichità
  assert.equal(G.map.opts.mode, 'antica');
  assert.equal(DM.mode, 'antica');
  assert.equal(DM.moveLimit(1), 8); assert.equal(DM.shotLimit(1), 8);
  assert.equal(G.names.join(','), 'Annibale,Cartagine,Roma,Siracusa,Galli,Numidi,Macedonia');
  assert.deepEqual(G.neutral, [4, 5, 6]);
  // la mappa grande (90 × 63): fino alla Grecia, ad Alessandria e alla Manica
  assert.deepEqual([DM.W, DM.H, G.map.W, G.terr.length], [90, 63, 90, 90 * 4 * 63 * 4]);
  const v = DM.SCEN_DATA.roma218.view, at = (lo, la) => [(lo - v[0]) / (v[1] - v[0]) * DM.W, (la - v[2]) / (v[3] - v[2]) * DM.H];
  assert.equal(DM.terrAt(G, ...at(22.4, 39.6)), 6, 'la Tessaglia è macedone');
  assert.equal(DM.terrAt(G, ...at(2.5, 48.5)), 4, 'la Gallia del nord è dei Galli');
  assert.equal(DM.terrAt(G, ...at(23.7, 38.05)), -1, 'Atene non è di nessuno');
  // i ponti già fatti: l'Ebro, il Tevere, il Rodano, il Po, la Garonna, la Senna (il bot non costruisce ponti)
  assert.deepEqual(G.bridges.map(b => G.names[b.o]), ['Annibale', 'Roma', 'Galli', 'Galli', 'Galli', 'Galli']);
  assert.deepEqual(['Apollonia', 'Epidamno', 'Pella', 'Corinto', 'Lutezia'].map(n => G.names[G.sites.find(s => s.name === n).o]), ['Roma', 'Roma', 'Macedonia', 'Macedonia', 'Galli']);
  S.sides.forEach((sd, o) => assert.equal(G.units.filter(u => u.o === o).length, sd.units.reduce((t, x) => t + x[1], 0), 'tutte le truppe di ' + sd.name));
  S.sides.forEach(sd => sd.cities.forEach(c => assert.ok(G.sites.some(s => s.name === c[0]), c[0])));   // tutte le città sulla mappa
  S.goals.flat().forEach(gl => (gl.c || []).forEach(n => assert.ok(G.sites.some(s => s.name === n), 'obiettivo: ' + n)));
  assert.equal(G.units.filter(u => u.o === 0 && u.t === 'T').length, 4, 'gli Elefanti di Annibale');
  assert.ok(G.units.every(u => DM.TROOPS[u.t]), 'solo truppe antiche');
  assert.equal(G.treasures ? G.treasures.length : 0, 0, 'niente tesori');
  // gli anni avanti Cristo scendono; le notizie della storia vera arrivano con la loro data
  assert.equal(DM.dateText(DM.gameMonths(G)), 'aprile 218 a.C.');
  assert.equal(DM.dateText(DM.gameMonths(G, 5)), 'aprile 217 a.C.');
  G.round = 3; assert.match(DM.inventNews(G), /Ottobre 218 a\.C\.: .*Alpi/);
  G.round = 2; assert.equal(DM.inventNews(G), '');
  // salvata e riaperta: ancora nell'Antichità
  G.round = 1;
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.map.opts.mode, 'antica'); assert.equal(DM.mode, 'antica'); assert.equal(DM.moveLimit(1), 8);
  // i bot giocano qualche turno senza errori
  for (let k = 0; k < 12; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  // le regole lo raccontano
  assert.match(DM.anticaRulesHTML(), /218 a\.C\./);
  // le partite salvate prima: la mappa di prima, 60 × 42
  DM.newGame({ scen: 'roma218', gen: 5, mode: 'antica' }, 218);
  assert.deepEqual([DM.W, DM.H], [60, 42]);
});

test('Macchina del tempo nell’Antichità: Grecia, 480 a.C. (Serse, il ponte sull’Ellesponto, i porti dentro le città, gli accampamenti)', () => {
  const S = DM.scenarioById('grecia480');
  assert.ok(S && !S.lab && S.era === 'antica');
  assert.equal(DM.scenarioList(false)[0], S, 'è il primo (il più antico)');
  const G = DM.newScenario('grecia480', 0, 'normale', { goals: true });
  assert.equal(DM.mode, 'antica'); assert.equal(DM.moveLimit(1), 8); assert.equal(DM.shotLimit(1), 8);
  assert.equal(G.names.join(','), 'Persia,Macedonia,Atene,Sparta,Tebe,Argo');
  assert.deepEqual(G.neutral, [4, 5]);
  S.sides.forEach(sd => sd.cities.forEach(c => assert.ok(G.sites.some(s => s.name === c[0]), c[0])));
  S.goals.flat().forEach(gl => (gl.c || []).forEach(n => assert.ok(G.sites.some(s => s.name === n && !s.par), 'obiettivo: ' + n)));
  S.sides.forEach((sd, o) => assert.equal(G.units.filter(u => u.o === o).length, sd.units.reduce((t, x) => t + x[1], 0), 'tutte le truppe di ' + sd.name));
  assert.ok(G.units.every(u => DM.TROOPS[u.t]) && !G.units.some(u => u.t === 'T'), 'truppe antiche, niente Elefanti');
  // le città con il Porto dentro
  const port = n => { const c = G.sites.find(s => s.name === n && !s.par); return G.sites.find(s => s.k === 'porto' && s.par === c.id); };
  ['Abido', 'Mileto', 'Corinto', 'Egina', 'Terme', 'Nauplia'].forEach(n => assert.ok(port(n), 'porto dentro ' + n));
  assert.ok(!port('Atene') && G.sites.some(s => s.name === 'Pireo' && s.k === 'porto' && !s.par), 'il Pireo è fuori da Atene');
  // gli accampamenti: Serse a Dorisco, Leonida alle Termopili
  assert.deepEqual(G.sites.filter(s => s.k === 'acc').map(s => s.name + ':' + G.names[s.o]), ['Dorisco:Persia', 'Termopili:Sparta']);
  // il ponte di barche di Serse sull'Ellesponto
  assert.equal(G.bridges.length, 1); assert.equal(G.bridges[0].o, 0); assert.equal(G.bridges[0].lv, 2);
  // date e notizie
  assert.equal(DM.dateText(DM.gameMonths(G)), 'aprile 480 a.C.');
  G.round = 2; assert.match(DM.inventNews(G), /Maggio 480 a\.C\.: .*Ellesponto/);
  G.round = 3; assert.match(DM.inventNews(G), /Termopili/);
  G.round = 1;
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(DM.mode, 'antica'); assert.equal(H.bridges.length, 1);
  assert.equal(H.sites.filter(s => s.k === 'porto' && s.par).length, G.sites.filter(s => s.k === 'porto' && s.par).length);
  for (let k = 0; k < 12; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.match(DM.anticaRulesHTML(), /480 a\.C\./);
});

test('Macchina del tempo nell’Antichità: Grecia, 431 a.C. (Atene contro Sparta, Corinto e Tebe; Argo e Macedonia neutrali)', () => {
  const S = DM.scenarioById('grecia431');
  assert.ok(S && !S.lab && S.era === 'antica');
  assert.equal(DM.scenarioList(false)[1], S, 'viene dopo il 480 a.C.');
  const G = DM.newScenario('grecia431', 0, 'normale', { goals: true });
  assert.equal(DM.mode, 'antica'); assert.equal(DM.moveLimit(1), 8);
  assert.equal(G.names.join(','), 'Atene,Sparta,Corinto,Tebe,Argo,Macedonia');
  assert.deepEqual(G.neutral, [4, 5]);
  S.sides.forEach(sd => sd.cities.forEach(c => assert.ok(G.sites.some(s => s.name === c[0]), c[0])));
  S.goals.flat().forEach(gl => (gl.c || []).forEach(n => assert.ok(G.sites.some(s => s.name === n && !s.par), 'obiettivo: ' + n)));
  S.sides.forEach((sd, o) => assert.equal(G.units.filter(u => u.o === o).length, sd.units.reduce((t, x) => t + x[1], 0), 'tutte le truppe di ' + sd.name));
  assert.ok(G.units.every(u => DM.TROOPS[u.t]) && !G.units.some(u => u.t === 'T'), 'truppe antiche, niente Elefanti');
  // Atene ha la flotta più grande, Sparta l'esercito più grande
  const cnt = (o, f) => G.units.filter(u => u.o === o && f(u.t)).length, sea = t => t === 'N';
  assert.ok([1, 2, 3, 4, 5].every(o => cnt(0, sea) > cnt(o, sea)), 'la flotta di Atene');
  assert.ok(cnt(1, t => t === 'L') > cnt(0, t => t === 'L'), 'i Legionari di Sparta');
  const port = n => { const c = G.sites.find(s => s.name === n && !s.par); return G.sites.find(s => s.k === 'porto' && s.par === c.id); };
  ['Corinto', 'Naupatto', 'Corcira', 'Potidea', 'Anfipoli', 'Samo'].forEach(n => assert.ok(port(n), 'porto dentro ' + n));
  assert.ok(!port('Atene') && G.sites.some(s => s.name === 'Pireo' && s.k === 'porto' && !s.par), 'il Pireo è fuori da Atene');
  // gli accampamenti: gli Ateniesi sotto Potidea, gli Spartani all'Istmo
  assert.deepEqual(G.sites.filter(s => s.k === 'acc').map(s => s.name + ':' + G.names[s.o]), ['Potidea (assedio):Atene', 'Istmo:Sparta']);
  assert.equal(G.bridges.length, 0);
  // le Lunghe Mura: chiudono Atene e il Pireo dalla parte della terra (a piedi, da Megara, non si arriva)
  assert.ok(G.walls.length >= 4 && G.walls.every(w => w.o === 0 && w.hp === DM.WALL.hp && Math.hypot(w.x2 - w.x1, w.y2 - w.y1) <= 1 + 1e-9));
  const A = G.sites.find(s => s.name === 'Atene'), land = (x, y) => { const b = DM.bAt(G, x, y); return b && !DM.WATER.includes(b); };
  const walk = blocked => { const st = .05, seen = new Set(), q = [[28.3, 28.0]]; while (q.length) { const [x, y] = q.pop(); if (Math.hypot(x - A.x, y - A.y) < .3) return true;
    for (const [dx, dy] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const nx = x + dx, ny = y + dy, k = Math.round(nx / st) + ',' + Math.round(ny / st); if (nx < 26 || nx > 34 || ny < 25 || ny > 31 || seen.has(k) || !land(nx, ny) || (blocked && DM.wallBlocks(G, 1, x, y, nx, ny))) continue; seen.add(k); q.push([nx, ny]); } } return false; };
  assert.ok(walk(false) && !walk(true), 'le mura fermano chi arriva da Megara');
  assert.equal(DM.deserialize(DM.serialize(G)).walls.length, G.walls.length);
  assert.equal(DM.dateText(DM.gameMonths(G)), 'marzo 431 a.C.');
  G.round = 2; assert.match(DM.inventNews(G), /Maggio 431 a\.C\.: .*Archidamo/);
  G.round = 1;
  const H = DM.deserialize(DM.serialize(G));
  for (let k = 0; k < 12; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.match(DM.anticaRulesHTML(), /431 a\.C\./);
});
