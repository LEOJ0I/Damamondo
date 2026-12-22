// Modalità Polvere da sparo (🧪 Laboratorio): tabelle, granate, quadrato, Vascello, Mongolfiera, arrembaggio, tesori, carte, bot.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testBiome } = require('./helpers');

// partita sulla mappa di prova (mare a destra di x 52; fiume x 29,5–30,5; Pianura al centro)
function pgame(np = 2, kit = 0) {
  const map = DM.mapFromFn(testBiome);
  map.opts.mode = 'polvere';
  const G = DM.newGame(map.opts, 1, map);
  DM.setPlayers(G, np);
  const caps = [[15, 20], [45, 20], [15, 30]];
  for (let i = 0; i < np; i++) { DM.chooseKit(G, kit); DM.placeCapital(G, caps[i][0], caps[i][1]); }
  G.round = 21;   // limite di spari alto
  return G;
}
const rich = s => { s.inv.mon = 1e7; DM.MATERIALS.forEach(m => { s.inv.mat[m] = 1e5; }); };
const fixRand = v => { const r = DM.rand; DM.rand = () => v; return () => { DM.rand = r; }; };

test('Polvere da sparo: tabelle, nomi e materiali; tornando al normale tutto torna com’era', () => {
  DM.setMode('polvere');
  assert.ok(DM.isPolvere() && DM.isOld() && !DM.isMedioevo());
  assert.equal(DM.TROOP_KEYS, 'SRKPBCNVX');
  assert.deepEqual(DM.TROOP_KEYS.split('').map(k => DM.TROOPS[k].name),
    ['Moschettiere', 'Granatiere', 'Ussaro', 'Cannone', 'Mongolfiera', 'Carro coi cavalli', 'Fregata', 'Vascello di linea', 'Galeone da carico']);
  assert.deepEqual(['S', 'R', 'K', 'P', 'N', 'V'].map(k => [DM.TROOPS[k].dmg, DM.TROOPS[k].hp, DM.TROOPS[k].range]),
    [[90, 120, 1.5], [120, 150, 1], [180, 220, .5], [500, 800, 4], [400, 2500, 2.5], [800, 5000, 3]]);
  assert.equal(Math.round(DM.TROOPS.P.dmg * DM.TROOPS.P.siege), 2500);
  assert.deepEqual([DM.TROOPS.B.air, DM.TROOPS.B.hp, DM.TROOPS.X.hp], [2, 300, 8000]);
  assert.deepEqual([DM.TROOPS.N.sea, DM.TROOPS.N.river, DM.TROOPS.V.sea, DM.TROOPS.V.river, DM.TROOPS.X.sea, DM.TROOPS.X.river], [4, 2, 2.5, 0, 3, 0]);
  assert.deepEqual(DM.TROOPS.K.land.P, 3);
  assert.deepEqual([DM.COST.S[0], DM.COST.R[0], DM.COST.B[0]], [{ m: 7000, r: { ferro: 100, piombo: 1 } }, { m: 9000, r: { piombo: 1, carbone: 1 } }, { m: 30000, r: { argento: 50 } }]);
  for (const k of ['E', 'T', 'U', 'A', 'aer', 'mina']) assert.equal(DM.COST[k], undefined, k);
  assert.ok(DM.MATERIALS.includes('piombo') && DM.MATERIALS.includes('legno') && !DM.MATERIALS.includes('petrolio') && !DM.MATERIALS.includes('titanio'));
  assert.ok(Object.values(DM.COST).every(c => c.every(o => Object.keys(o.r).every(m => DM.MATERIALS.includes(m)))), 'nei costi solo materiali dell’epoca');
  assert.deepEqual([DM.nameOf('bomba'), DM.nameOf('superbomba'), DM.nameOf('cap')], ['Razzi', 'Polveriera', 'Reggia']);
  DM.setMode('medioevo');
  assert.deepEqual([DM.TROOP_KEYS, DM.nameOf('cap')], ['SFKPQMOECNX', 'Castello del Re']);
  DM.setMode('normale');
  assert.equal(DM.TROOP_KEYS, 'SNETUCXA');
  assert.deepEqual([DM.TROOPS.S.name, DM.TROOPS.R, DM.nameOf('cap'), DM.nameOf('bomba')], ['Soldato', undefined, 'Capitale', 'Bomba']);
  assert.ok(!DM.isOld());
});

test('kit senza Aeroporto, Razzi creati nella Reggia, 5 tesori lontani dalle Reggie; salvata resta Polvere da sparo', () => {
  const G = pgame(2, 3);   // Navigatori
  assert.deepEqual([G.players[0].res.S, G.players[0].res.R, G.players[0].res.K, G.players[0].res.N, G.players[0].res.X], [5, 2, 1, 1, 1]);
  assert.ok(!G.sites.some(s => s.k === 'aer'));
  const cap = DM.capitalOf(G, 0); rich(cap);
  for (const k of ['S', 'R', 'K', 'P', 'B', 'C']) assert.match(DM.buy(G, cap, k), /creat/, k);
  assert.match(DM.buy(G, cap, 'bomba'), /Razzi creati in Reggia/);
  assert.match(DM.buy(G, cap, 'superbomba'), /Polveriera creata in Reggia/);
  assert.equal(G.treasures.length, 5);
  const caps = G.sites.filter(s => s.k === 'cap');
  G.treasures.forEach(t => {
    assert.ok(caps.every(c => Math.hypot(c.x - t.x, c.y - t.y) >= DM.TREASURE.far), 'lontano dalle Reggie');
    assert.ok(Math.hypot(t.cx - t.x, t.cy - t.y) <= 2.5, 'il forziere sta dentro il cerchio');
    assert.ok(!DM.WATER.includes(DM.bAt(G, t.x, t.y)), 'sulla terra');
    assert.ok(t.mon >= 20000 && t.mon <= 50000 && ['oro', 'argento'].includes(t.mat));
  });
  DM.setMode('normale');
  const R = DM.newGame({ mode: 'polvere', isl: 1, hum: 2, temp: 2, comp: 2 }, 5);
  DM.setPlayers(R, 2);
  DM.setMode('normale');
  const H = DM.deserialize(DM.serialize(R));
  assert.equal(H.map.opts.mode, 'polvere');
  assert.ok(DM.isPolvere());
  DM.setMode('normale');
});

test('granate su 2 truppe, il quadrato contro gli Ussari, il Vascello contro le navi', () => {
  const G = pgame();
  const back = fixRand(0);
  try {
    // il Granatiere colpisce 2 truppe dell'esercito nemico
    const A = [DM.addUnit(G, 'S', 1, 40, 25), DM.addUnit(G, 'S', 1, 40, 25), DM.addUnit(G, 'S', 1, 40, 25)];
    G.gid++; A.forEach(u => { u.g = G.gid; u.an = 1; });
    const gr = DM.addUnit(G, 'R', 0, 39.2, 25);
    const r = DM.shoot(G, gr, 40, 25);
    assert.match(r, /1 truppa ha sparato: 240 danni\. Colpi: 2 su Moschettiere/);
    assert.equal(A.filter(u => u.hp === 0 || !G.units.includes(u)).length, 2);   // 120 danni: due Moschettieri morti
    // il quadrato: 3 Moschettieri vivi → l'Ussaro fa metà danno
    const Q = [DM.addUnit(G, 'S', 1, 36, 30), DM.addUnit(G, 'S', 1, 36, 30), DM.addUnit(G, 'S', 1, 36, 30)];
    G.gid++; Q.forEach(u => { u.g = G.gid; u.an = 2; });
    const us = DM.addUnit(G, 'K', 0, 35.7, 30);
    assert.match(DM.shoot(G, us, 36, 30), /90 danni.*Il quadrato dei Moschettieri dimezza/);
    // senza quadrato (2 Moschettieri): danno pieno
    const D = [DM.addUnit(G, 'S', 1, 36, 33), DM.addUnit(G, 'S', 1, 36, 33)];
    G.gid++; D.forEach(u => { u.g = G.gid; u.an = 3; });
    const us2 = DM.addUnit(G, 'K', 0, 35.7, 33);
    assert.match(DM.shoot(G, us2, 36, 33), /180 danni/);
    // il Vascello di linea: danno doppio alle navi
    const fr = DM.addUnit(G, 'N', 1, 55, 10), vl = DM.addUnit(G, 'V', 0, 54, 12);
    assert.match(DM.shoot(G, vl, 55, 10), /1\.600 danni/);
    assert.equal(fr.hp, 2500 - 1600);
    // il Cannone: 2.500 agli edifici
    const city = DM.addSite(G, 1, 'citta', 44, 25), hp = city.hp, cn = DM.addUnit(G, 'P', 0, 41, 25);
    assert.match(DM.shoot(G, cn, 44, 25), /2\.500 danni/);
    assert.equal(city.hp, hp - 2500);
  } finally { back(); }
});

test('Mongolfiera: +1 cm di gittata a chi le sta vicino; la polvere bagnata dimezza le armi da fuoco; il vento', () => {
  const G = pgame();
  const mo = DM.addUnit(G, 'S', 0, 35, 25);
  assert.deepEqual(DM.stat(G, mo), [90, 1.5]);
  const b = DM.addUnit(G, 'B', 0, 36, 25);
  assert.deepEqual(DM.stat(G, mo), [90, 2.5]);
  const us = DM.addUnit(G, 'K', 0, 35.5, 25);
  assert.equal(DM.stat(G, us)[1], .5, 'chi combatte corpo a corpo no');
  b.x = 37; assert.equal(DM.stat(G, mo)[1], 1.5, 'oltre 1,5 cm no');
  DM.addUnit(G, 'B', 1, 35.2, 25);
  assert.equal(DM.stat(G, mo)[1], 1.5, 'la Mongolfiera nemica no');
  // la Mongolfiera non spara
  assert.match(DM.shootError(G, b), /Nessuna truppa qui può sparare/);
  // polvere bagnata: Moschettieri e Cannoni a metà, Granatieri e Ussari no
  G.events.push({ k: 'bagnata', until: G.round + 3 });
  const gr = DM.addUnit(G, 'R', 0, 35, 28), cn = DM.addUnit(G, 'P', 0, 35, 29);
  assert.deepEqual([DM.stat(G, mo)[0], DM.stat(G, cn)[0], DM.stat(G, gr)[0], DM.stat(G, us)[0]], [45, 250, 120, 180]);
  G.events = [];
  // vento: la Mongolfiera a metà, le navi ×1,5; la gittata non cambia (al contrario dell'Antichità)
  const fr = DM.addUnit(G, 'N', 0, 55, 10);
  G.events.push({ k: 'vento', until: G.round + 3 });
  assert.equal(DM.speedAt(G, b, b.x, b.y), 1);
  assert.equal(DM.speedAt(G, fr, fr.x, fr.y), 6);
  assert.equal(DM.stat(G, mo)[1], 1.5);
  // le carte cambiate
  const texts = ['giri5', 'giri10'].flatMap(d => DM.CARDS_POLVERE[d].map(c => c.text)).join(' ');
  assert.match(texts, /polvere da sparo si bagna/);
  assert.match(texts, /Moschettieri, Granatieri e Ussari/);
  assert.doesNotMatch(texts, /Elicotter/);
});

test('arrembaggio: la Fregata prende una nave nemica ferita, con il carico; chi è a bordo scappa', () => {
  const G = pgame();
  const fr = DM.addUnit(G, 'N', 0, 55, 10), ga = DM.addUnit(G, 'X', 1, 55.4, 10);
  assert.ok(DM.canRaid(G, fr));
  assert.match(DM.raidError(G, fr), /meno di 1\/3 della vita/);
  ga.hp = 2000;   // meno di 8.000 / 3
  ga.cg = { mon: 30000, mat: { oro: 100 } };
  const s1 = DM.addUnit(G, 'S', 1, 55.4, 10); s1.carried = ga.id;
  const s2 = DM.addUnit(G, 'K', 1, 55.4, 10); s2.carried = ga.id;
  const shots = G.shots;
  const r = DM.raid(G, fr);
  assert.match(r, /All’arrembaggio! Galeone da carico di .* ora è tuo, con tutto il carico\. 2 truppe a bordo scappano a nuoto\./);
  assert.deepEqual([ga.o, ga.hp, ga.cg.mon, G.shots], [0, 2000, 30000, shots + 1]);
  assert.ok(!G.units.includes(s1) && !G.units.includes(s2));
  assert.ok(fr.s && ga.s && ga.m);
  assert.match(DM.raidError(G, fr), /già sparato/);
  // troppo lontana: no; solo la Fregata va all'arrembaggio
  const fr2 = DM.addUnit(G, 'N', 0, 55, 14), v = DM.addUnit(G, 'V', 1, 55.7, 14); v.hp = 100;
  assert.match(DM.raidError(G, fr2), /entro 0,5 cm/);
  const vl = DM.addUnit(G, 'V', 0, 55.3, 14);
  assert.ok(!DM.canRaid(G, vl));
  assert.match(DM.raidError(G, vl), /solo la Fregata/);
});

test('tesori: la Mongolfiera vede il forziere da 3 cm ma non lo prende; una truppa che passa a 0,5 cm sì', () => {
  const G = pgame();
  G.treasures = [{ id: 1, x: 35, y: 15, cx: 36, cy: 16, mon: 30000, mat: 'oro', q: 150, seen: [] }];
  const cap = DM.capitalOf(G, 0), m0 = cap.inv.mon, o0 = cap.inv.mat.oro || 0;
  G.p = 0;
  const b = DM.addUnit(G, 'B', 0, 31, 15);
  DM.moveUnit(G, b, 33, 15);
  assert.deepEqual(G.treasures[0].seen, [0]);
  assert.equal(DM.treasuresSeenBy(G, 0).length, 1);
  assert.equal(DM.treasuresSeenBy(G, 1).length, 0, 'l’altro giocatore vede solo il cerchio');
  b.m = false; b.mc = 0;
  DM.moveUnit(G, b, 35, 15);
  assert.equal(G.treasures.length, 1, 'la Mongolfiera non lo prende');
  const u = DM.addUnit(G, 'K', 0, 33.5, 15);
  const r = DM.moveUnit(G, u, 34.7, 15);
  assert.match(r, /💰 .* ha trovato un tesoro: 30\.000 soldi e 150 kg oro, portati istantaneamente nella Reggia!/);
  assert.equal(G.treasures.length, 0);
  assert.deepEqual([cap.inv.mon, cap.inv.mat.oro], [m0 + 30000, o0 + 150]);
  assert.ok((G.news || []).some(n => /ha trovato un tesoro/.test(n.x)), 'lo sanno tutti');
});

test('il capitolo delle Regole della Polvere da sparo, e poi la modalità torna com’era', () => {
  DM.setMode('normale');
  const h = DM.polvereRulesHTML();
  assert.equal(DM.mode, 'normale');
  for (const re of [/Moschettiere/, /Granatiere/, /Mongolfiera/, /quadrato/, /arrembaggio/, /tesori/, /5 cm di diametro/, /istantaneamente/, /Reggia/, /Razzi/, /Polveriera/, /P\.1/, /2\.500 a edifici/, /piombo/])
    assert.match(h, re);
  assert.doesNotMatch(h, /Carrarmato<|Elicottero</);
  assert.doesNotMatch(h, /teletrasport/i);
});

test('bot nella Polvere da sparo: va all’arrembaggio; una partita di bot va avanti senza errori', () => {
  const G = pgame();
  G.bots = ['normale', 'normale'];
  const fr = DM.addUnit(G, 'N', 0, 55, 10), v = DM.addUnit(G, 'V', 1, 55.4, 10); v.hp = 1000;
  G.p = 0;
  const steps = [...DM.botTurn(G)];
  assert.ok(steps.some(s => s.kind === 'board'), 'il bot va all’arrembaggio');
  assert.equal(v.o, 0);
  void fr;
  DM.setMode('normale');
  const R = DM.newGame({ mode: 'polvere', isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
  DM.setPlayers(R, 2); DM.setBot(R, 0, 'difficile'); DM.setBot(R, 1, 'normale');
  let n = 0; while (R.phase !== 'play' && n++ < 60) DM.botSetup(R);
  assert.equal(R.treasures.length, 5);
  for (let i = 0; i < 30 && R.phase === 'play'; i++) { [...DM.botTurn(R)]; DM.endTurn(R); }
  assert.ok(R.units.every(u => DM.TROOP_KEYS.includes(u.t)), 'solo truppe dell’epoca');
  DM.setMode('normale');
});

test('bot e tesori: senza Mongolfiera l’argento non si vende; un forziere visto, la truppa ci va lungo il percorso e lo prende', () => {
  const G = pgame();
  G.bots = ['normale', 'normale'];
  G.units = G.units.filter(u => u.o !== 0);
  G.treasures = [{ id: 1, x: 24, y: 12, cx: 25, cy: 13, mon: 30000, mat: 'oro', q: 150, seen: [0] }];
  const cap = DM.capitalOf(G, 0); cap.inv.mat.argento = 5000;
  const k = DM.addUnit(G, 'K', 0, 20, 30);
  let t;
  for (t = 0; t < 10 && G.treasures.length; t++) {
    G.p = 0; [...DM.botTurn(G)];
    G.units.forEach(u => { u.m = false; u.mc = 0; u.s = false; }); G.moved = 0; G.shots = 0;
  }
  assert.equal(G.treasures.length, 0, 'il forziere è stato preso');
  assert.ok(t <= 6, 'in pochi turni: ' + t);
  assert.ok(G.units.includes(k));
  assert.ok(Object.values(G.sites).filter(s => s.o === 0).reduce((n, s) => n + (s.inv.mat.argento || 0), 0) >= 50 || G.units.some(u => u.o === 0 && u.t === 'B'), 'l’argento è servito per la Mongolfiera, non è stato venduto');
});

test('bot nella Polvere da sparo: con un Porto vicino alla Reggia compra il Vascello di linea', () => {
  const map = DM.mapFromFn(testBiome);
  map.opts.mode = 'polvere';
  const G = DM.newGame(map.opts, 1, map);
  DM.setPlayers(G, 2);
  DM.chooseKit(G, 0); DM.placeCapital(G, 51, 20);   // Reggia sulla costa
  DM.chooseKit(G, 0); DM.placeCapital(G, 15, 20);
  G.round = 10; G.bots = ['difficile', 'normale'];
  const c = DM.capitalOf(G, 0);
  c.inv.mon = 500000; c.inv.mat.legno = 20000; c.inv.mat.ferro = 5000;
  const undo = fixRand(.5);   // senza caso: il test dà sempre lo stesso risultato
  for (let t = 0; t < 2; t++) {
    G.p = 0; G.moved = 0; G.shots = 0; G.units.forEach(u => { u.m = false; });
    [...DM.botTurn(G)];
  }
  undo();
  assert.ok(G.units.some(u => u.o === 0 && u.t === 'V'), 'c’è un Vascello di linea: ' + G.units.filter(u => u.o === 0).map(u => u.t).join(''));
});

test('Macchina del tempo nella Polvere da sparo: 1812, 1860 e 1861 con Ussari e Cannoni, 8 mosse e spari, niente tesori, sempre', () => {
  assert.deepEqual(DM.SCENARIOS.filter(z => z.era === 'polvere').map(z => z.id), ['europa1756', 'europa1812', 'italia1860', 'secessione1861']);
  const rules = DM.polvereRulesHTML();
  DM.SCENARIOS.filter(z => z.era === 'polvere').forEach(z => assert.ok(rules.includes('<b>' + z.short + '.</b>'), 'le regole nominano ' + z.short));
  const G = DM.newScenario('europa1812', 0, 'normale', { era: true });
  assert.equal(DM.mode, 'polvere');
  assert.equal(DM.moveLimit(1), 8); assert.equal(DM.shotLimit(1), 8);
  assert.equal((G.treasures || []).length, 0, 'niente tesori');
  const fr = G.units.filter(u => u.o === 0);
  assert.ok(fr.some(u => u.t === 'P') && fr.some(u => u.t === 'K'), 'la Grande Armata ha Cannoni e Ussari');
  assert.ok(G.units.some(u => u.t === 'V' && G.names[u.o] === 'Regno Unito'), 'gli Inglesi hanno i Vascelli');
  assert.equal(DM.capitalOf(G, 5).inv.mat.bomba, 1, 'gli Inglesi hanno i Razzi');
  // salvata e riaperta: resta nella Polvere da sparo, con le mosse a 8
  const s = DM.serialize(G); DM.setMode('normale');
  const G2 = DM.deserialize(s);
  assert.equal(DM.mode, 'polvere'); assert.equal(DM.moveLimit(1), 8); assert.equal(G2.units.length, G.units.length);
  // 1861: niente notizia delle mine (nella Polvere non si comprano)
  const U = DM.newScenario('secessione1861', 0, 'normale', { era: true });
  assert.equal(G.players && U.players[0].res.B, 1, 'l’Unione ha la Mongolfiera');
  U.round = 6;   // maggio 1862: nella Macchina del tempo normale arrivano le mine
  assert.equal(DM.inventNews(U), '');
  // anche senza opzioni: sempre nella Polvere da sparo
  const N = DM.newScenario('europa1812', 0, 'normale', {});
  assert.equal(DM.mode, 'polvere');
  assert.ok(N.units.some(u => u.t === 'P') && N.units.some(u => u.t === 'K'));
  // nella Polvere da sparo le partite normali hanno le mosse di sempre
  DM.newGame({ mode: 'polvere' }, 3);
  assert.equal(DM.moveLimit(1), 1);
  DM.setMode('normale');
});

test('Macchina del tempo nella Polvere da sparo: Europa, agosto 1756 (Federico il Grande contro tutti)', () => {
  const S = DM.scenarioById('europa1756');
  assert.ok(S && !S.lab && S.era === 'polvere');
  assert.equal(DM.SCENARIOS.indexOf(S), DM.SCENARIOS.indexOf(DM.scenarioById('francia1429')) + 1, 'in ordine di data');
  const G = DM.newScenario('europa1756', 0, 'normale', { goals: true });
  assert.equal(DM.mode, 'polvere'); assert.equal(DM.moveLimit(1), 8);
  assert.equal(G.names.join(','), 'Prussia,Gran Bretagna e Hannover,Austria,Francia,Russia,Svezia,Sassonia');
  // la mappa grande: 90 × 63 cm alla stessa scala di prima, con le capitali vere
  assert.deepEqual([DM.W, DM.H, G.map.W, G.map.H, G.map.opts.sz], [90, 63, 90, 63, 90]);
  assert.equal(G.terr.length, 90 * 4 * 63 * 4);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(o => DM.capitalOf(G, o).name), ['Berlino', 'Londra', 'Vienna', 'Parigi', 'San Pietroburgo', 'Stoccolma', 'Dresda']);
  assert.ok(DM.allied(G, 0, 1) && [3, 4, 5, 6].every(o => DM.allied(G, 2, o) && !DM.allied(G, 0, o)));
  S.sides.forEach(sd => sd.cities.forEach(c => assert.ok(G.sites.some(s => s.name === c[0]), c[0])));
  S.goals.flat().forEach(gl => (gl.c || []).forEach(n => assert.ok(G.sites.some(s => s.name === n && !s.par), 'obiettivo: ' + n)));
  S.sides.forEach((sd, o) => assert.equal(G.units.filter(u => u.o === o).length, sd.units.reduce((t, x) => t + x[1], 0), 'tutte le truppe di ' + sd.name));
  assert.deepEqual(G.sites.filter(s => s.k === 'acc').map(s => s.name + ':' + G.names[s.o]).sort(), ['Colonia:Francia', 'Kaunas:Russia', 'Pirna:Sassonia']);
  assert.equal(G.bridges.length, 15);
  // le fortezze con le mura
  const near = (n, o) => { const c = G.sites.find(s => s.name === n); return G.walls.filter(w => w.o === o && Math.hypot(w.x - c.x, w.y - c.y) < 1.2).length; };
  [['Magdeburgo', 0], ['Schweidnitz', 0], ['Colberg', 0], ['Königsberg', 0], ['Praga', 2], ['Olmütz', 2], ['Dresda', 6]].forEach(([n, o]) => assert.ok(near(n, o) >= 2, 'le mura di ' + n));
  assert.ok(!G.walls.some(w => w.o === 2 && Math.hypot(w.x - G.sites.find(s => s.name === 'Vienna').x, w.y - G.sites.find(s => s.name === 'Vienna').y) < 2), 'Vienna senza mura');
  // la mappa: le terre del 1756
  const v = DM.SCEN_DATA.europa1756.view, at = (lo, la) => [(lo - v[0]) / (v[1] - v[0]) * DM.W, (la - v[2]) / (v[3] - v[2]) * DM.H];
  assert.equal(DM.terrAt(G, ...at(16.65, 50.43)), 0);   // Glatz è prussiana
  assert.equal(DM.terrAt(G, ...at(20.5, 54.65)), 0);    // Königsberg
  assert.equal(DM.terrAt(G, ...at(14.5, 49.5)), 2);     // la Boemia
  assert.equal(DM.terrAt(G, ...at(21.0, 52.23)), -1);   // Varsavia: la Polonia non è di nessuno
  assert.equal(DM.terrAt(G, ...at(14.0, 56.5)), 5);     // la Svezia
  assert.equal(DM.terrAt(G, ...at(25.3, 60.4)), 5);     // la Finlandia è svedese
  assert.equal(DM.terrAt(G, ...at(-1.5, 52.5)), 1);     // l'Inghilterra
  assert.equal(DM.terrAt(G, ...at(2.0, 47.5)), 3);      // la Francia
  assert.equal(DM.terrAt(G, ...at(29.5, 58.5)), 4);     // la Russia
  assert.equal(DM.terrAt(G, ...at(9.19, 45.6)), 2);     // il ducato di Milano è austriaco
  assert.equal(DM.terrAt(G, ...at(10.0, 60.0)), -1);    // la Norvegia (danese) non è di nessuno
  assert.ok('MA'.includes(DM.bAt(G, ...at(20.0, 49.2))), 'i Carpazi');
  // la Mongolfiera non c'è ancora (1783)
  const cap = DM.capitalOf(G, 0); cap.inv.mon = 1e7; DM.MATERIALS.forEach(m => { cap.inv.mat[m] = 1e5; });
  assert.ok(!DM.invented(G, 'B'));
  assert.match(DM.buy(G, cap, 'B'), /1783/);
  assert.equal(DM.dateText(DM.gameMonths(G)), 'agosto 1756');
  G.round = 2; assert.match(DM.inventNews(G), /Pirna/);
  G.round = 1;
  const H = DM.deserialize(DM.serialize(G));
  assert.deepEqual([H.map.W, H.map.H, H.terr.length], [90, 63, G.terr.length], 'si salva e si riprende grande');
  for (let k = 0; k < 14; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.ok(!H.units.some(u => u.t === 'B'), 'i bot non comprano Mongolfiere');
  // le partite salvate prima (senza opts.sz) tengono la mappa di com'era: 60 × 42, con la sua terra
  const O = DM.newGame({ scen: 'europa1756', gen: 5, mode: 'polvere' }, 1756), ov = DM.SCEN_DATA.europa1756.old.view;
  assert.deepEqual([O.map.W, O.map.H, DM.W, DM.H, O.terr.length], [60, 42, 60, 42, 60 * 4 * 42 * 4]);
  const oat = (lo, la) => [(lo - ov[0]) / (ov[1] - ov[0]) * 60, (la - ov[2]) / (ov[3] - ov[2]) * 42];
  assert.equal(DM.bAt(O, ...oat(13.4, 52.6)), 'P', 'Berlino è sulla terra anche nella mappa piccola');
  assert.equal(DM.bAt(O, ...oat(17.5, 55.5)), 'S', 'il Baltico');
  DM.newGame({}, 3);
  assert.deepEqual([DM.W, DM.H], [60, 42], 'le partite normali restano 60 × 42');
  DM.setMode('normale');
});
