// Modalità Medioevo (🧪 Laboratorio): tabelle, kit, la Cura del Mago, l'armatura, il Balestriere contro il Drago, l'Ariete, un Drago a testa, bot.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testBiome } = require('./helpers');

// partita medievale sulla mappa di prova (Giungla x 8–14 e y < 8; Pianura al centro)
function mgame(np = 2, kit = 0) {
  const map = DM.mapFromFn(testBiome);
  map.opts.mode = 'medioevo';
  const G = DM.newGame(map.opts, 1, map);
  DM.setPlayers(G, np);
  const caps = [[15, 20], [45, 20], [15, 30]];
  for (let i = 0; i < np; i++) { DM.chooseKit(G, kit); DM.placeCapital(G, caps[i][0], caps[i][1]); }
  G.round = 21;   // limite di spari alto
  return G;
}
const rich = s => { s.inv.mon = 1e7; DM.MATERIALS.forEach(m => { s.inv.mat[m] = 1e5; }); };

test('Medioevo: tabelle, nomi e materiali; tornando al normale e all’Antichità tutto torna com’era', () => {
  DM.setMode('medioevo');
  assert.ok(DM.isMedioevo() && DM.isOld());
  assert.equal(DM.TROOP_KEYS, 'SFKPQMOECNX');
  assert.deepEqual(DM.TROOP_KEYS.split('').map(k => DM.TROOPS[k].name), ['Fante', 'Balestriere', 'Cavaliere in armatura', 'Trabucco', 'Ariete', 'Mago', 'Frate', 'Drago', 'Carro coi cavalli', 'Drakkar', 'Cocca']);
  assert.deepEqual(['S', 'F', 'K', 'P', 'Q', 'M', 'E'].map(k => [DM.TROOPS[k].dmg, DM.TROOPS[k].hp, DM.TROOPS[k].range]),
    [[100, 150, .5], [90, 90, 2.5], [200, 300, .5], [400, 600, 5], [3000, 2000, .5], [0, 80, 0], [600, 4000, 2]]);   // il Mago non combatte
  assert.equal(DM.TROOPS.E.air, 4.5);
  assert.deepEqual([DM.TROOPS.N.river, DM.TROOPS.X.river], [3, 0]);
  for (const k of ['T', 'U', 'A', 'aer', 'mina', 'upg_mina']) assert.equal(DM.COST[k], undefined, k);
  assert.deepEqual([DM.COST.E[0], DM.COST.M[0], DM.COST.grotta[0]], [{ m: 150000, r: { oro: 200, ossidiana: 50 } }, { m: 15000, r: { argento: 30 } }, { m: 30000, r: { pietra: 5 } }]);
  assert.deepEqual([DM.BUILDING_HP.grotta, DM.nameOf('grotta'), DM.TROOP_CAP.E], [8000, 'Tana del Drago', 3]);
  assert.ok(Object.values(DM.COST).every(c => c.every(o => Object.keys(o.r).every(m => DM.MATERIALS.includes(m)))), 'nei costi solo materiali del Medioevo');
  assert.deepEqual([DM.nameOf('bomba'), DM.nameOf('superbomba'), DM.nameOf('cap')], ['Pioggia di fuoco', 'Pioggia di meteore', 'Castello del Re']);
  assert.equal(!DM.SPAWNS.cap.includes('E') && DM.SPAWNS.grotta === 'E' && !DM.SPAWNS.citta.includes('E') && !DM.SPAWNS.acc.includes('M'), true);
  DM.setMode('antica');
  assert.equal(DM.TROOP_KEYS, 'SFLKTPNCX');
  assert.deepEqual([DM.nameOf('bomba'), DM.nameOf('cap')], ['Frecce infuocate', 'Capitale']);
  DM.setMode('medioevo');
  assert.equal(DM.TROOP_KEYS, 'SFKPQMOECNX');
  DM.setMode('normale');
  assert.equal(DM.TROOP_KEYS, 'SNETUCXA');
  assert.deepEqual([DM.TROOPS.S.name, DM.TROOPS.M, DM.nameOf('cap'), DM.nameOf('bomba'), DM.COST.grotta, DM.TROOPS.E.lair, DM.TROOP_CAP.E], ['Soldato', undefined, 'Capitale', 'Bomba', undefined, undefined, 4]);   // l'Elicottero porta 4 punti
  assert.ok(!DM.isOld());
});

test('Medioevo: kit senza Aeroporto; il Drago solo nella Tana e uno a testa; salvata resta medievale', () => {
  const G = mgame(2, 4);   // kit Maghi: anche 2 Maghi
  assert.deepEqual([G.players[0].res.S, G.players[0].res.F, G.players[0].res.M], [3, 2, 2]);
  assert.ok(!G.sites.some(s => s.k === 'aer'));
  const cap = DM.capitalOf(G, 0); rich(cap);
  for (const k of ['S', 'F', 'K', 'P', 'Q', 'M', 'C']) assert.match(DM.buy(G, cap, k), /creat/, k);
  assert.match(DM.buy(G, cap, 'E'), /si compra solo nella Tana del Drago/);
  const lair = DM.addSite(G, 0, 'grotta', 23, 5); rich(lair);
  assert.match(DM.buy(G, lair, 'E'), /Drago creato in Tana del Drago\. Dorme nella Tana/);
  assert.match(DM.buy(G, lair, 'E'), /un solo Drago/);
  assert.match(DM.buy(G, lair, 'M'), /Qui non si può creare Mago/);
  assert.equal(G.units.filter(u => u.o === 0 && u.t === 'E').length, 1);
  const acc = DM.addSite(G, 0, 'acc', 20, 20); rich(acc);
  G.units = G.units.filter(u => u.t !== 'E');
  assert.match(DM.buy(G, acc, 'E'), /solo nella Tana del Drago/);
  assert.match(DM.buy(G, acc, 'M'), /Qui non si può creare Mago/);
  DM.setMode('normale');
  const R = DM.newGame({ mode: 'medioevo', isl: 1, hum: 2, temp: 2, comp: 2 }, 5);
  DM.setPlayers(R, 2);
  DM.setMode('normale');
  const H = DM.deserialize(DM.serialize(R));
  assert.equal(H.map.opts.mode, 'medioevo');
  assert.ok(DM.isMedioevo());
  const r = DM.CARDS_MEDIOEVO.giri10.find(c => c.fx === 'epidemia').text;
  assert.match(r, /Fanti, Balestrieri, Cavalieri e Maghi/);
  DM.setMode('normale');
});

test('la Cura del Mago: +150 entro 1 cm (lui compreso), anche agli alleati, non alle macchine; conta come lo sparo', () => {
  const G = mgame(3);
  const m = DM.addUnit(G, 'M', 0, 30.8, 25), f = DM.addUnit(G, 'S', 0, 31.4, 25), far = DM.addUnit(G, 'S', 0, 33, 25);
  const tb = DM.addUnit(G, 'P', 0, 31, 25.5), ally = DM.addUnit(G, 'K', 2, 31.2, 24.6), foe = DM.addUnit(G, 'S', 1, 30.9, 25.6);
  [m, f, far, tb, ally, foe].forEach(u => { u.hp = 40; });
  G.al = [1, 0, 1];   // 0 e 2 alleati
  assert.ok(DM.allied(G, 0, 2));
  const r = DM.heal(G, m);
  assert.match(r, /3 truppe curate, \+300 di vita/);
  assert.deepEqual([m.hp, f.hp, ally.hp, far.hp, tb.hp, foe.hp], [80, 150, 190, 40, 40, 40]);   // il Mago al massimo (80); il Fante +110 fino a 150
  assert.ok(m.s);
  assert.match(DM.heal(G, m), /già sparato \(o curato\)/);
  assert.match(DM.shootError(G, m), /già sparato/);
  // nessuno da curare: il bottone dice perché (e non si spreca lo sparo)
  const m2 = DM.addUnit(G, 'M', 0, 20, 20);
  assert.match(DM.healError(G, m2), /Nessuno da curare/);
  const shots = G.shots;
  DM.heal(G, m2);
  assert.equal(G.shots, shots);
  // chi non è un Mago non cura
  assert.match(DM.healError(G, f), /nessuno che sa curare/);
  assert.ok(!DM.canHeal(G, f));
});

test('la Cura nell’esercito: ogni Mago cura tutti, le cure si sommano; nella Giungla doppia', () => {
  const G = mgame();
  const A = [DM.addUnit(G, 'M', 0, 30.8, 25), DM.addUnit(G, 'M', 0, 30.8, 25), DM.addUnit(G, 'K', 0, 30.8, 25), DM.addUnit(G, 'S', 0, 30.8, 25)];
  G.gid = (G.gid || 0) + 1; A.forEach(u => { u.g = G.gid; u.an = 1; });
  A[2].hp = 10; A[3].hp = 10;
  const r = DM.heal(G, A[3]);
  assert.match(r, /\(2 Maghi\)/);
  assert.deepEqual([A[2].hp, A[3].hp], [300, 150]);   // +300 ciascuno, fino al massimo
  assert.ok(A.every(u => u.s));
  // in Giungla (x 8–14, y < 8) un Mago solo dà +300
  const G2 = mgame();
  const mj = DM.addUnit(G2, 'M', 0, 10, 4), cj = DM.addUnit(G2, 'K', 0, 10.5, 4);
  cj.hp = 1;
  assert.match(DM.heal(G2, mj), /Nella Foresta la cura è doppia/);
  assert.equal(cj.hp, 300);   // +299: più dei 150 di una cura normale
  // a bordo non cura
  const G3 = mgame();
  const c = DM.addUnit(G3, 'C', 0, 30.8, 25), mb = DM.addUnit(G3, 'M', 0, 30.8, 25); mb.carried = c.id;
  assert.ok(DM.healError(G3, mb));
});

test('i Maghi in groppa al Drago curano il Drago (e solo lui)', () => {
  const G = mgame();
  const d = DM.addUnit(G, 'E', 0, 30, 30), m1 = DM.addUnit(G, 'M', 0, 30, 30), m2 = DM.addUnit(G, 'M', 0, 30, 30), k = DM.addUnit(G, 'K', 0, 30.5, 30);
  m1.carried = d.id; m2.carried = d.id; d.hp = 1000; k.hp = 10;
  assert.match(DM.healError(G, m1), /curano solo il Drago: seleziona il Drago/);
  assert.ok(DM.canHeal(G, d));
  assert.match(DM.heal(G, d), /Cura \(2 Maghi\): Drago \+300/);
  assert.deepEqual([d.hp, k.hp], [1300, 10], 'il Cavaliere lì vicino no');
  assert.ok(d.s, 'conta come lo sparo del Drago');
  assert.match(DM.shootError(G, d) || DM.healError(G, d), /./);
});

test('armatura, Balestriere contro il Drago, fuoco del Drago, Ariete solo contro gli edifici, Trabucco', () => {
  const G = mgame();
  const k = DM.addUnit(G, 'K', 1, 40, 25);
  const fa = DM.addUnit(G, 'S', 0, 39.7, 25);
  assert.match(DM.shoot(G, fa, 40, 25), /70 danni/);   // 100 × 0,7
  const ba = DM.addUnit(G, 'F', 0, 38.5, 25);
  assert.match(DM.shoot(G, ba, 40, 25), /90 danni/);   // la balestra passa l'armatura
  assert.equal(k.hp, 140);
  const dr = DM.addUnit(G, 'E', 1, 36, 30), ba2 = DM.addUnit(G, 'F', 0, 35, 30);
  assert.match(DM.shoot(G, ba2, 36, 30), /180 danni/);
  G.p = 1;
  const fb = DM.addUnit(G, 'S', 0, 37, 31);
  assert.match(DM.shoot(G, dr, 37, 31), /600 danni/);
  const fc = DM.addUnit(G, 'Q', 0, 37, 29); dr.s = false;
  DM.shoot(G, dr, 37, 29);
  assert.equal(fc.bn, 2);   // brucia per 2 turni
  void fb;
  G.p = 0;
  const ram = DM.addUnit(G, 'Q', 0, 39.8, 25.2);
  assert.match(DM.shoot(G, ram, 40, 25), /Ariete: colpisce solo edifici, mura e ponti/);
  const city = DM.addSite(G, 1, 'citta', 44, 25), hp = city.hp;
  const ram2 = DM.addUnit(G, 'Q', 0, 43.6, 25);
  assert.match(DM.shoot(G, ram2, 44, 25), /3\.000 danni/);
  assert.equal(city.hp, hp - 3000);
  const tb = DM.addUnit(G, 'P', 0, 40, 26);
  assert.match(DM.shoot(G, tb, 44, 25), /2\.000 danni/);
});

test('il capitolo delle Regole del Medioevo, e poi la modalità torna com’era', () => {
  DM.setMode('normale');
  const h = DM.medioevoRulesHTML();
  assert.equal(DM.mode, 'normale');
  for (const re of [/Fante/, /Drago/, /non combatte/, /La Cura/, /\+150/, /Giungla/, /Pioggia di meteore/, /Castello del Re/, /Puoi averne <b>uno solo<\/b>/, /M\.1/, /2\.000 a edifici/,
    /Tana del Drago/, /costa 30\.000 soldi \+ 5 t pietra/, /8\.000/, /Montagna, Alta montagna o nel Vulcanico/, /entro 4 cm/, /istantaneamente nella Tana/, /fino a 3 Maghi/, /cadono e muoiono/, /guarisce di 500/]) assert.match(h, re);
  assert.doesNotMatch(h, /Palla di fuoco/);
  assert.doesNotMatch(h, /Carrarmato<|Elicottero</);
  assert.doesNotMatch(h, /teletrasport/i);
});

test('bot nel Medioevo: il Mago cura i feriti; una partita di bot va avanti senza errori', () => {
  const G = mgame();
  G.bots = ['normale', 'normale'];
  const m = DM.addUnit(G, 'M', 0, 20, 30), f = DM.addUnit(G, 'S', 0, 20.4, 30), g = DM.addUnit(G, 'K', 0, 20.2, 30.3);
  f.hp = 20; g.hp = 100;
  G.p = 0;
  const steps = [...DM.botTurn(G)];
  assert.ok(steps.some(s => s.kind === 'heal'), 'il bot cura');
  assert.ok(f.hp > 20 && g.hp > 100);
  void m;
  DM.setMode('normale');
  const R = DM.newGame({ mode: 'medioevo', isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
  DM.setPlayers(R, 2); DM.setBot(R, 0, 'difficile'); DM.setBot(R, 1, 'normale');
  let n = 0; while (R.phase !== 'play' && n++ < 60) DM.botSetup(R);
  for (let i = 0; i < 30 && R.phase === 'play'; i++) { [...DM.botTurn(R)]; DM.endTurn(R); }
  assert.ok(R.units.every(u => DM.TROOP_KEYS.includes(u.t)), 'solo truppe del Medioevo');
  DM.setMode('normale');
});

test('bot nel Medioevo: il Mago entra nell’esercito vicino che non ne ha; quello lontano lo raggiunge', () => {
  const G = mgame();
  G.bots = ['normale', 'normale'];
  const A = [0, 1, 2, 3, 4].map(() => DM.addUnit(G, 'S', 0, 25, 30));
  G.gid++; A.forEach(u => { u.g = G.gid; u.an = 1; });
  const m = DM.addUnit(G, 'M', 0, 25.5, 30);
  G.p = 0;
  const steps = [...DM.botTurn(G)];
  assert.ok(m.g && A.every(u => u.g === m.g), 'il Mago è nell’esercito');
  assert.ok(steps.some(s => /un Mago entra nell’esercito/.test(s.msg)));
  // un Mago lontano (5 cm) va verso l'esercito
  const G2 = mgame();
  G2.bots = ['normale', 'normale'];
  const B = [0, 1, 2, 3, 4].map(() => DM.addUnit(G2, 'S', 0, 25, 30));
  G2.gid++; B.forEach(u => { u.g = G2.gid; u.an = 1; });
  const m2 = DM.addUnit(G2, 'M', 0, 20, 30);
  G2.p = 0;
  B.forEach(u => { u.m = true; });   // l'esercito resta fermo: si guarda solo il Mago
  [...DM.botTurn(G2)];
  assert.ok(Math.hypot(m2.x - 25, m2.y - 30) < 4.5, 'il Mago si avvicina all’esercito: ' + m2.x.toFixed(1));
});

test('bot nel Medioevo: i Trabucchi fanno un esercito a parte (sono lenti); chi è da solo entra nell’esercito vicino', () => {
  const G = mgame();
  G.bots = ['difficile', 'normale'];
  G.round = 30;
  const fast = [...Array(10).keys()].map(i => DM.addUnit(G, 'S', 0, 25 + i * .05, 30));
  const slow = [0, 1].map(i => DM.addUnit(G, 'P', 0, 25 + i * .05, 30.3));
  G.p = 0;
  for (const s of DM.botTurn(G)) if (s.kind === 'army') break;   // solo fino al primo esercito
  const gs = new Set(fast.concat(slow).filter(u => u.g).map(u => u.g));
  assert.ok(gs.size >= 1, 'si è formato un esercito');
  fast.concat(slow).forEach(u => gs.forEach(g => { if (u.g === g) assert.equal(DM.armyOf(G, u).every(v => (v.t === 'P') === (u.t === 'P')), true, 'Fanti e Trabucchi non stanno nello stesso esercito'); }));
  // un Fante da solo vicino a un esercito fermo ci entra
  const G2 = mgame();
  G2.bots = ['difficile', 'normale'];
  const B = [0, 1, 2, 3, 4].map(() => DM.addUnit(G2, 'S', 0, 25, 30));
  G2.gid++; B.forEach(u => { u.g = G2.gid; u.an = 1; });
  const lone = DM.addUnit(G2, 'S', 0, 25.5, 30);
  G2.p = 0;
  const steps = [...DM.botTurn(G2)];
  assert.ok(lone.g && lone.g === B[0].g, 'il Fante è entrato nell’esercito');
  assert.ok(steps.some(s => /Fante entra nell’esercito/.test(s.msg)));
});

test('negli scenari storici niente fantasia: niente Mago, Drago, Pioggia di meteore e Fulmine di Giove; il Frate cura e non combatte', () => {
  // Medioevo normale: il Mago e il Drago ci sono, il Frate no
  const N = mgame(2);
  const cap = DM.capitalOf(N, 0); rich(cap);
  assert.ok(!DM.banned(N, 'M') && !DM.banned(N, 'E') && DM.banned(N, 'O'));
  assert.match(DM.buy(N, cap, 'O'), /Frate c’è solo negli scenari storici/);
  // nello scenario del 1429: il Frate sì, il Mago, il Drago e la Pioggia di meteore no
  const G = DM.newScenario('francia1429', 0, 'normale', { goals: true });
  assert.equal(DM.mode, 'medioevo');
  ['M', 'E', 'superbomba'].forEach(k => assert.ok(DM.banned(G, k), k));
  assert.ok(!DM.banned(G, 'O') && !DM.banned(G, 'bomba'));
  const bg = G.sites.find(s => s.name === 'Bourges'); bg.inv.mon = 1e7; DM.MATERIALS.forEach(m => { bg.inv.mat[m] = 1e5; });
  G.p = 2;
  assert.match(DM.buy(G, bg, 'M'), /Il Mago è una cosa di fantasia.*Frate/);
  assert.match(DM.buy(G, bg, 'E'), /Il Drago è una cosa di fantasia/);
  assert.match(DM.buy(G, bg, 'superbomba'), /La Pioggia di meteore è una cosa di fantasia/);
  assert.match(DM.buy(G, bg, 'O'), /Frate creato/);
  // il Frate: non spara, cura
  const fr = G.units.filter(u => u.o === 2 && u.t === 'O').pop(), ferito = DM.addUnit(G, 'S', 2, fr.x + .5, fr.y); ferito.hp = 40;
  G.shots = 0;
  assert.match(DM.shootError(G, fr), /Il Frate non combatte/);
  assert.match(DM.heal(G, fr), /\+150|\+1\d\d/);
  assert.ok(ferito.hp > 40);
  // nell'Antichità: niente Fulmine di Giove, le Frecce infuocate sì
  const A = DM.newScenario('grecia480', 0, 'normale', { goals: true });
  assert.ok(DM.banned(A, 'superbomba') && !DM.banned(A, 'bomba') && !DM.banned(A, 'M'));
  DM.setMode('normale');
});

test('Macchina del tempo nel Medioevo: Francia, primavera 1429 (Inglesi e Borgognoni contro Francesi e Angioini; Bretagna e Lorena neutrali)', () => {
  const S = DM.scenarioById('francia1429');
  assert.ok(S && !S.lab && S.era === 'medioevo');
  const G = DM.newScenario('francia1429', 0, 'normale', { goals: true });
  assert.equal(DM.mode, 'medioevo'); assert.equal(DM.moveLimit(1), 8);
  assert.equal(G.names.join(','), 'Inghilterra,Borgogna,Francia,Angiò,Bretagna,Lorena');
  assert.deepEqual(G.neutral, [4, 5]);
  // la mappa grande (90 × 63), con il Sud: la Guascogna inglese, il Sud del re di Bourges, la Provenza angioina
  assert.deepEqual([DM.W, DM.H, G.map.W, G.terr.length], [90, 63, 90, 90 * 4 * 63 * 4]);
  const v = DM.SCEN_DATA.francia1429.view, at = (lo, la) => [(lo - v[0]) / (v[1] - v[0]) * DM.W, (la - v[2]) / (v[3] - v[2]) * DM.H];
  assert.equal(DM.terrAt(G, ...at(-0.9, 44.2)), 0, 'le Lande sono inglesi');
  assert.equal(DM.terrAt(G, ...at(2.0, 44.2)), 2, 'il Quercy è del re di Bourges');
  assert.equal(DM.terrAt(G, ...at(6.0, 43.7)), 3, 'la Provenza è degli Angiò');
  assert.equal(DM.terrAt(G, ...at(-3.5, 40.0 + 2.2)), -1, 'la Castiglia non è di nessuno');
  // i ponti sulla Loira (Orléans, Blois, Tours), e la Loira passa davvero da Orléans
  assert.equal(G.bridges.filter(b => b.o === 2).length, 3);
  const orl = G.sites.find(s => s.name === 'Orléans');
  assert.ok(G.bridges.some(b => Math.hypot(b.x - orl.x, b.y - orl.y) < 1), 'il ponte di Orléans');
  assert.deepEqual(['Bayonne', 'Tolosa', 'Marsiglia', 'Besançon'].map(n => G.names[G.sites.find(s => s.name === n).o]), ['Inghilterra', 'Francia', 'Angiò', 'Borgogna']);
  assert.ok(S.goals[0].some(g => g.c && g.c.join() === 'Tolosa') && S.goals[2].some(g => g.c && g.c.join() === 'Bordeaux,Bayonne'), 'le carte del Sud');
  S.sides.forEach(sd => sd.cities.forEach(c => assert.ok(G.sites.some(s => s.name === c[0]), c[0])));
  S.goals.flat().forEach(gl => (gl.c || []).forEach(n => assert.ok(G.sites.some(s => s.name === n && !s.par), 'obiettivo: ' + n)));
  S.sides.forEach((sd, o) => assert.equal(G.units.filter(u => u.o === o).length, sd.units.reduce((t, x) => t + x[1], 0), 'tutte le truppe di ' + sd.name));
  assert.ok(!G.units.some(u => u.t === 'M' || u.t === 'E'), 'niente Maghi e Draghi');
  assert.ok(G.units.some(u => u.o === 2 && u.t === 'O'), 'un Frate a Chinon');
  assert.deepEqual(G.sites.filter(s => s.k === 'acc').map(s => s.name + ':' + G.names[s.o]), ['Assedio di Orléans:Inghilterra']);
  // le mura di Orléans: dall'accampamento inglese a piedi non si entra
  assert.ok(G.walls.length >= 6 && G.walls.every(w => w.o === 2 && Math.hypot(w.x2 - w.x1, w.y2 - w.y1) <= 1 + 1e-9));
  const O = G.sites.find(s => s.name === 'Orléans'), C = G.sites.find(s => s.name === 'Assedio di Orléans');
  const land = (x, y) => { const b = DM.bAt(G, x, y); return b && !DM.WATER.includes(b); };
  const walk = blocked => { const st = .05, seen = new Set(), q = [[C.x, C.y]]; while (q.length) { const [x, y] = q.pop(); if (Math.hypot(x - O.x, y - O.y) < .3) return true;
    for (const [dx, dy] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const nx = x + dx, ny = y + dy, k = Math.round(nx / st) + ',' + Math.round(ny / st); if (Math.hypot(nx - O.x, ny - O.y) > 4 || seen.has(k) || !land(nx, ny) || (blocked && DM.wallBlocks(G, 0, x, y, nx, ny))) continue; seen.add(k); q.push([nx, ny]); } } return false; };
  assert.ok(walk(false) && !walk(true), 'le mura fermano gli Inglesi');
  assert.equal(DM.deserialize(DM.serialize(G)).walls.length, G.walls.length);
  assert.equal(DM.dateText(DM.gameMonths(G)), 'marzo 1429');
  G.round = 2; assert.match(DM.inventNews(G), /Orléans/);
  G.round = 1;
  const H = DM.deserialize(DM.serialize(G));
  for (let k = 0; k < 12; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.ok(!H.units.some(u => u.t === 'M' || u.t === 'E'), 'i bot non comprano Maghi e Draghi');
  assert.match(DM.medioevoRulesHTML(), /1429/);
  // le partite salvate prima tengono la mappa di com'era (60 × 42)
  const P = DM.newGame({ scen: 'francia1429', gen: 5, mode: 'medioevo' }, 1429), ov = DM.SCEN_DATA.francia1429.old.view;
  assert.deepEqual([P.map.W, P.map.H, P.terr.length], [60, 42, 60 * 4 * 42 * 4]);
  assert.equal(DM.bAt(P, (2.4 - ov[0]) / (ov[1] - ov[0]) * 60, (47.0 - ov[2]) / (ov[3] - ov[2]) * 42) !== 'S', true, 'Bourges è sulla terra');
  DM.setMode('normale');
});

test('Macchina del tempo nel Medioevo: Lombardia, primavera 1176 (Barbarossa contro la Lega Lombarda; Venezia e Cremona neutrali)', () => {
  const S = DM.scenarioById('legnano1176');
  assert.ok(S && !S.lab && S.era === 'medioevo');
  assert.ok(DM.SCENARIOS.indexOf(S) === DM.SCENARIOS.indexOf(DM.scenarioById('roma218')) + 1, 'in ordine di data');
  const G = DM.newScenario('legnano1176', 2, 'normale', { goals: true });
  assert.equal(DM.mode, 'medioevo');
  assert.equal(G.names.join(','), 'Impero,Monferrato,Lega Lombarda,Lega Veronese,Venezia,Cremona');
  assert.deepEqual(G.neutral, [4, 5]);
  assert.ok(DM.allied(G, 0, 1) && DM.allied(G, 2, 3) && !DM.allied(G, 0, 2) && !DM.allied(G, 2, 5));
  S.sides.forEach(sd => sd.cities.forEach(c => assert.ok(G.sites.some(s => s.name === c[0]), c[0])));
  S.goals.flat().forEach(gl => (gl.c || []).forEach(n => assert.ok(G.sites.some(s => s.name === n && !s.par), 'obiettivo: ' + n)));
  S.sides.forEach((sd, o) => assert.equal(G.units.filter(u => u.o === o).length, sd.units.reduce((t, x) => t + x[1], 0), 'tutte le truppe di ' + sd.name));
  assert.ok(G.units.some(u => u.o === 2 && u.t === 'C'), 'il Carroccio a Milano');
  assert.deepEqual(G.sites.filter(s => s.k === 'acc').map(s => s.name + ':' + G.names[s.o]), ['Bellinzona:Impero']);
  // la mappa: la pianura, le Alpi, il lago di Garda, i fiumi con i loro ponti
  const at = (lo, la) => { const v = DM.SCEN_DATA.legnano1176.view; return [(lo - v[0]) / (v[1] - v[0]) * DM.W, (la - v[2]) / (v[3] - v[2]) * DM.H]; };
  assert.equal(DM.bAt(G, ...at(9.4, 45.4)), 'P');                         // la pianura tra Milano e Lodi
  assert.ok('MA'.includes(DM.bAt(G, ...at(9.9, 46.35))), 'le Alpi');
  assert.equal(DM.bAt(G, ...at(10.64, 45.5)), 'F');                       // il lago di Garda
  assert.equal(DM.bAt(G, ...at(12.6, 44.5)), 'S');                        // l'Adriatico
  assert.equal(G.bridges.length, 13);
  assert.ok(G.bridges.some(b => b.o === 0) && G.bridges.some(b => b.o === 2) && G.bridges.some(b => b.o === 5));
  assert.equal(DM.terrAt(G, ...at(9.3, 45.5)), 2);                         // il contado di Milano
  assert.equal(DM.terrAt(G, ...at(9.05, 45.1)), 0);                        // l'Oltrepò di Pavia
  assert.equal(DM.terrAt(G, ...at(11.12, 46.2)), 0);                       // la valle dell'Adige sopra Trento
  // i cavalieri tedeschi scendono da Bellinzona fino a Como a piedi (senza ponti)
  const B = G.sites.find(s => s.name === 'Bellinzona'), Co = G.sites.find(s => s.name === 'Como');
  const walk = (a, b) => { const st = .1, seen = new Set(), q = [[a.x, a.y]]; while (q.length) { const [x, y] = q.pop(); if (Math.hypot(x - b.x, y - b.y) < .4) return true;
    for (const [dx, dy] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const nx = x + dx, ny = y + dy, k = Math.round(nx / st) + ',' + Math.round(ny / st); if (seen.has(k) || !DM.canStand(G, 'K', nx, ny, 0)) continue; seen.add(k); q.push([nx, ny]); } } return false; };
  assert.ok(walk(B, Co), 'da Bellinzona a Como');
  // le mura: Milano e Alessandria (della Lega) e Pavia (dell'imperatore)
  const near = (n, o) => { const c = G.sites.find(s => s.name === n); return G.walls.filter(w => w.o === o && Math.hypot(w.x - c.x, w.y - c.y) < 1.6).length; };
  assert.ok(near('Milano', 2) >= 6 && near('Alessandria', 2) >= 4 && near('Pavia', 0) >= 4);
  assert.ok(G.walls.every(w => Math.hypot(w.x2 - w.x1, w.y2 - w.y1) <= 1 + 1e-9));
  assert.equal(DM.dateText(DM.gameMonths(G)), 'aprile 1176');
  G.round = 2; assert.match(DM.inventNews(G), /Legnano/);
  G.round = 1;
  const H = DM.deserialize(DM.serialize(G));
  for (let k = 0; k < 12; k++) { if (DM.isBot(H, H.p)) for (const a of DM.botTurn(H)) assert.equal(typeof a.msg, 'string'); DM.endTurn(H); }
  assert.ok(!H.units.some(u => u.t === 'M' || u.t === 'E'), 'i bot non comprano Maghi e Draghi');
  DM.setMode('normale');
});

test('dietro le mura: il corpo a corpo non arriva, chi tira da lontano fa metà danno, le macchine da assedio danno pieno', () => {
  const G = mgame(2);
  G.p = 0;
  // un muro del giocatore 1 da (30, 24) a (30, 26), e dietro un suo Fante
  [[24, 25], [25, 26]].forEach(([a, b], i) => G.walls.push({ id: i + 1, o: 1, x1: 30, y1: a, x2: 30, y2: b, x: 30, y: (a + b) / 2, hp: DM.WALL.hp, mx: DM.WALL.hp, up: false }));
  const foe = DM.addUnit(G, 'K', 1, 30.3, 25); foe.hp = 5000;
  const tg = () => DM.shootTargets(G, foe.x, foe.y).find(t => t.type === 'units');
  const fresh = u => { G.shots = 0; G.units.forEach(v => { v.s = false; }); return u; };
  // il Fante, corpo a corpo, non arriva dietro il muro (ma il muro lo colpisce)
  const f = fresh(DM.addUnit(G, 'S', 0, 29.8, 25));
  assert.match(DM.shootAt(G, f, tg()), /Dietro le mura il corpo a corpo non arriva/);
  assert.equal(foe.hp, 5000);
  assert.match(DM.shootAt(G, f, DM.shootTargets(G, 30, 24.5).find(t => t.type === 'wall')), /danni a un muro/);
  // il Balestriere fa metà danno (i suoi dardi passano l'armatura: 90 → 45, arrotondato alla decina: 50)
  const b = fresh(DM.addUnit(G, 'F', 0, 28.5, 25));
  assert.match(DM.shootAt(G, b, tg()), /50 danni\..*Dietro le mura: metà danno/);
  assert.equal(foe.hp, 4950);
  // il Trabucco dà il colpo pieno, e il masso passa l'armatura (400, non 280)
  const p = fresh(DM.addUnit(G, 'P', 0, 27, 25));
  const r = DM.shootAt(G, p, tg());
  assert.ok(!/metà danno/.test(r), r);
  assert.equal(foe.hp, 4950 - 400);
  // senza muro in mezzo (da sopra il muro) il Fante colpisce come sempre
  const f2 = fresh(DM.addUnit(G, 'S', 0, 30.3, 25.45));
  assert.match(DM.shootAt(G, f2, tg()), /danni/);
  assert.ok(foe.hp < 4550);
  // anche un edificio dietro le mura: metà danno da chi tira da lontano
  const acc = DM.addSite(G, 1, 'acc', 30.6, 25);
  const b2 = fresh(DM.addUnit(G, 'F', 0, 28.4, 25.2)), hp0 = acc.hp;
  assert.match(DM.shootAt(G, b2, DM.shootTargets(G, acc.x, acc.y).find(t => t.type === 'site')), /metà danno/);
  assert.equal(hp0 - acc.hp, 50);
  DM.setMode('normale');
});

test('i bot e le mura: un esercito corpo a corpo davanti a una città con le mura prima apre un varco nel muro', () => {
  const G = mgame(2);
  const C = DM.capitalOf(G, 1);
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2, b = (k + 1) / 12 * Math.PI * 2, r = 1.5;
    const w = { id: k + 1, o: 1, x1: C.x + r * Math.cos(a), y1: C.y + r * Math.sin(a), x2: C.x + r * Math.cos(b), y2: C.y + r * Math.sin(b), hp: DM.WALL.hp, mx: DM.WALL.hp, up: false };
    w.x = (w.x1 + w.x2) / 2; w.y = (w.y1 + w.y2) / 2; G.walls.push(w);
  }
  for (let i = 0; i < 6; i++) DM.addUnit(G, 'S', 0, C.x - 1.9, C.y).g = 99;
  DM.setBot(G, 0, 'normale'); G.p = 0; G.shots = 0; G.moved = 0;
  const msgs = [...DM.botTurn(G)].map(a => a.msg);
  assert.ok(msgs.some(m => /danni a un muro/.test(m)), msgs.join(' | '));
  assert.ok(G.walls.some(w => w.hp < DM.WALL.hp));
  DM.setMode('normale');
});

// ---- la Tana del Drago, il sonno, il controllo dei Maghi, i Maghi in groppa ----
// sulla mappa di prova: Montagna a x 20–26, y < 8; Pianura al centro
function lairGame() {
  const G = mgame();
  for (let x = 18; x <= 27; x += .5) for (let y = 2.5; y <= 10; y += .5) DM.claim(G, 0, x, y);
  G.p = 0;
  return G;
}
test('Tana del Drago: si compra (va nella riserva), si costruisce solo in Montagna, Alta montagna o Vulcanico, una sola', () => {
  const G = lairGame(), cap = DM.capitalOf(G, 0); rich(cap);
  assert.match(DM.buy(G, cap, 'grotta'), /Tana del Drago comprata: la trovi nella riserva/);
  assert.match(DM.buy(G, cap, 'grotta'), /Puoi avere una sola Tana del Drago/);
  DM.addUnit(G, 'S', 0, 22, 9);
  assert.match(DM.buildSite(G, 'grotta', 22, 9), /si costruisce solo in Montagna, Alta montagna o Vulcanico/);   // Pianura
  DM.addUnit(G, 'S', 0, 23, 6);
  assert.match(DM.buildSite(G, 'grotta', 23, 5), /Tana del Drago costruita/);
  const s = G.sites.find(z => z.k === 'grotta');
  assert.deepEqual([s.hp, s.o, G.players[0].res.grotta], [8000, 0, 0]);
  assert.match(DM.buy(G, cap, 'grotta'), /una sola/);
  // negli scenari storici la Tana non c'è (non c'è il Drago)
  const H = DM.newScenario('francia1429', 0, 'normale', { goals: true });
  assert.ok(DM.banned(H, 'grotta'));
  DM.setMode('normale');
});

test('il Drago nasce addormentato nella Tana: non si muove e non attacca; un Mago nella Tana lo sveglia (e la mossa non si annulla)', () => {
  const G = lairGame(), lair = DM.addSite(G, 0, 'grotta', 23, 5); rich(lair);
  assert.match(DM.buy(G, lair, 'E'), /Dorme nella Tana/);
  const d = G.units.find(u => u.t === 'E');
  assert.ok(d.zz);
  assert.match(DM.moveUnit(G, d, 23, 9), /dorme nella Tana/);
  DM.addUnit(G, 'S', 1, 24, 5.5);
  assert.match(DM.shootError(G, d), /dorme nella Tana/);
  assert.match(DM.pickError(G, [], d), /dorme/);
  const m = DM.addUnit(G, 'M', 0, 23, 5.6);
  const r = DM.moveUnit(G, m, lair.x, lair.y);
  assert.match(r, /si sveglia/);
  assert.ok(!d.zz);
  assert.match(DM.undoMove(G, m), /Il Drago si è svegliato/);
  assert.match(DM.moveUnit(G, d, 23, 9), /Mossa completata/);
  // comprato con un Mago già nella Tana: nasce sveglio
  const G2 = lairGame(), l2 = DM.addSite(G2, 0, 'grotta', 23, 5); rich(l2);
  DM.addUnit(G2, 'M', 0, 23.1, 5);
  assert.match(DM.buy(G2, l2, 'E'), /si sveglia/);
  assert.ok(!G2.units.find(u => u.t === 'E').zz);
});

test('alla fine del turno il Drago senza Mago (in groppa o entro 4 cm) torna istantaneamente nella Tana e dorme; guarisce di 500 nella Tana', () => {
  const G = lairGame(), lair = DM.addSite(G, 0, 'grotta', 23, 5);
  const d = DM.addUnit(G, 'E', 0, 35, 20), m = DM.addUnit(G, 'M', 0, 38.5, 20);   // il Mago a 3,5 cm
  d.hp = 1000;
  G.p = 0; DM.endTurn(G);
  assert.ok(!d.zz && d.x === 35, 'con il Mago entro 4 cm resta dov’è');
  G.p = 0; m.x = 39.5;   // ora a 4,5 cm
  const r = DM.endTurn(G);
  assert.match(r, /rimasto senza Mago: torna istantaneamente nella Tana e dorme per un turno intero/);
  assert.doesNotMatch(r, /teletrasport/i);
  assert.ok(d.zz && d.x === lair.x && d.y === lair.y);
  // all'inizio del suo turno guarisce di 500 (resta addormentato: il Mago non è nella Tana)
  G.p = 1; const r2 = DM.endTurn(G);
  assert.equal(G.p, 0);
  assert.match(r2, /guarisce nella Tana: \+500/);
  assert.equal(d.hp, 1500);
  assert.ok(d.zz);
  // non supera la vita massima
  d.hp = 3800; G.p = 1; DM.endTurn(G);
  assert.equal(d.hp, 4000);
});

test('il Drago tornato da solo nella Tana dorme un turno intero: anche con un Mago nella Tana si sveglia solo dal turno dopo', () => {
  // il trucco da evitare: un Mago fermo nella Tana, il Drago attacca lontano e a fine turno torna a casa al sicuro
  const G = lairGame(), lair = DM.addSite(G, 0, 'grotta', 23, 5);
  const d = DM.addUnit(G, 'E', 0, 30, 5), m = DM.addUnit(G, 'M', 0, lair.x, lair.y);   // il Drago a 7 cm dal Mago
  G.p = 0;
  assert.match(DM.endTurn(G), /torna istantaneamente nella Tana e dorme per un turno intero/);
  assert.ok(d.zz && d.x === lair.x && d.y === lair.y);
  // il tuo turno dopo: dorme ancora, anche se il Mago è nella Tana; guarisce lo stesso
  d.hp = 3000; G.p = 1;
  const r = DM.endTurn(G);
  assert.equal(G.p, 0);
  assert.doesNotMatch(r, /si sveglia/);
  assert.match(r, /guarisce nella Tana: \+500/);
  assert.ok(d.zz);
  assert.match(DM.moveUnit(G, d, 27, 5), /tornato da solo nella Tana: dorme per tutto questo turno/);
  assert.match(DM.shootError(G, d), /dorme per tutto questo turno/);
  m.x = lair.x + .6;
  assert.match(DM.moveUnit(G, m, lair.x, lair.y), /Mossa completata/);
  assert.ok(d.zz, 'il Mago che rientra nella Tana non lo sveglia');
  assert.ok(!m.woke);
  // a fine turno dorme ancora (non torna e non si conta), dal turno dopo il Mago nella Tana lo sveglia
  G.p = 0; DM.endTurn(G);
  assert.equal(G.p, 1);
  const r2 = DM.endTurn(G);
  assert.equal(G.p, 0);
  assert.match(r2, /si sveglia: è di nuovo ai tuoi ordini/);
  assert.ok(!d.zz && !d.nap);
  assert.equal(d.hp, 4000);
  assert.match(DM.moveUnit(G, d, 26, 5), /Mossa completata/);
  // il Drago appena comprato invece si sveglia subito (vedi sopra): il sonno lungo è solo per chi torna da solo
});

test('i Maghi in groppa: solo Maghi, al massimo 3; si vedono e si colpiscono uno per uno; se il Drago muore cadono e muoiono', () => {
  const G = lairGame();
  DM.addSite(G, 0, 'grotta', 23, 5);
  const d = DM.addUnit(G, 'E', 0, 35, 20), ms = [0, 1, 2, 3].map(i => DM.addUnit(G, 'M', 0, 35.3 + i * .1, 20)), f = DM.addUnit(G, 'S', 0, 35.5, 20.3);
  assert.match(DM.boardError(G, d, f), /salgono solo i Maghi/);
  for (let i = 0; i < 3; i++) assert.match(DM.board(G, d, ms[i]), /in groppa al Drago/);
  assert.match(DM.boardError(G, d, ms[3]), /Non c’è posto/);
  assert.equal(DM.aboard(G, d).length, 3);
  assert.ok(DM.riding(G, ms[0]) === d && !DM.riding(G, f));
  // in groppa non curano
  assert.ok(DM.healError(G, ms[0]));
  // il Drago vola con i Maghi
  DM.moveUnit(G, d, 38, 20);
  assert.ok(ms.slice(0, 3).every(m => m.x === d.x && m.y === d.y));
  // il nemico vede i Maghi in groppa e li può colpire uno per uno
  G.p = 1;
  const tg = DM.shootTargets(G, d.x, d.y);
  assert.equal(tg.filter(t => t.type === 'units').length, 4);
  const one = tg.find(t => t.lead === ms[0]);
  assert.match(one.label, /Mago in groppa al Drago/);
  const ba = DM.addUnit(G, 'F', 1, d.x + 2, d.y);
  assert.match(DM.shootAt(G, ba, one), /90 danni/);
  assert.equal(ms[0].hp, 80 - 90 < 0 ? ms[0].hp : 80 - 90);
  assert.ok(!G.units.includes(ms[0]) && G.units.includes(d) && d.hp === 4000, 'il Mago muore, il Drago no');
  // il Drago muore: i Maghi in groppa cadono e muoiono con lui
  d.hp = 100;
  const ba2 = DM.addUnit(G, 'F', 1, d.x + 2, d.y + .1);
  const r = DM.shootAt(G, ba2, DM.shootTargets(G, d.x, d.y).find(t => t.lead === d));
  assert.match(r, /Drago morto: 2 Maghi in groppa cadono e muoiono/);
  assert.ok(!G.units.some(u => u.o === 0 && (u.t === 'E' || u.t === 'M') && Math.hypot(u.x - 38, u.y - 20) < .1));
});

test('la Tana distrutta: il Drago che dorme scompare; quello sveglio resta, ma senza Mago vola via per sempre', () => {
  const G = lairGame(), lair = DM.addSite(G, 0, 'grotta', 23, 5);
  const d = DM.addUnit(G, 'E', 0, lair.x, lair.y); d.zz = 1;
  assert.match(DM.destroySite(G, lair), /Drago che dormiva nella Tana scompare/);
  assert.ok(!G.units.includes(d));
  const lair2 = DM.addSite(G, 0, 'grotta', 23, 5);
  const d2 = DM.addUnit(G, 'E', 0, 35, 20), m = DM.addUnit(G, 'M', 0, 35, 20); DM.board(G, d2, m);
  DM.destroySite(G, lair2);
  G.p = 0; DM.endTurn(G);
  assert.ok(G.units.includes(d2), 'con il Mago in groppa resta');
  m.hp = 0; DM.cleanupDead(G);
  G.p = 0;
  assert.match(DM.endTurn(G), /senza Mago e senza Tana: vola via e non torna più/);
  assert.ok(!G.units.includes(d2));
  // si può costruire una Tana nuova e comprare un Drago nuovo
  const cap = DM.capitalOf(G, 0); rich(cap);
  G.p = 0;
  assert.match(DM.buy(G, cap, 'grotta'), /comprata/);
});

test('bot nel Medioevo: compra il Drago nella Tana (soldi lungo la strada) e gli fa salire in groppa un Mago', () => {
  const G = lairGame();
  G.bots = ['difficile', 'normale'];
  const cap = DM.capitalOf(G, 0); rich(cap);
  const lair = DM.addSite(G, 0, 'grotta', 18.5, 7);
  G.roads.push({ o: 0, a: cap.id, b: lair.id, pts: [[cap.x, cap.y], [lair.x, lair.y]] });
  const m = DM.addUnit(G, 'M', 0, 17, 9);
  G.p = 0;
  const steps = [...DM.botTurn(G)];
  const d = G.units.find(u => u.o === 0 && u.t === 'E');
  assert.ok(d, 'il bot ha comprato il Drago: ' + steps.map(s => s.msg).filter(t => /Drago|Tana/.test(t)).join(' | '));
  assert.ok(steps.some(s => /lungo le strade.*Tana del Drago/.test(s.msg)), 'soldi, oro e ossidiana lungo la strada');
  assert.ok(Math.hypot(m.x - d.x, m.y - d.y) < Math.hypot(17 - d.x, 9 - d.y) - .5, 'il Mago va verso il Drago');
  DM.endTurn(G); DM.endTurn(G);   // il turno dopo
  assert.equal(G.p, 0);
  [...DM.botTurn(G)];
  assert.ok(m.carried === d.id, 'un Mago in groppa');
  assert.ok(!d.zz, 'il Drago è sveglio');
  DM.endTurn(G);
  assert.ok(!d.zz);
});
