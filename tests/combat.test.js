// Spari, eserciti, edifici, Capitale, Bombe, Superbombe, bacche, pozioni.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

test('danno e gittata nei biomi (tabelle 12.3 corretta e 12.4)', () => {
  const G = testGame();
  const at = (t, x, y) => DM.stat(G, DM.addUnit(G, t, 0, x, y));
  assert.deepEqual(at('S', 15, 25), [70, 1.5]);
  assert.deepEqual(at('S', 4, 4), [50, 1.5]);
  assert.deepEqual(at('S', 10, 4), [100, 1.5]);
  assert.deepEqual(at('S', 16, 4), [70, 3]);
  assert.deepEqual(at('T', 4, 4), [1000, 2]);     // correzione
  assert.deepEqual(at('T', 10, 4), [2200, 4 / 2]);
  assert.deepEqual(at('T', 16, 4), [1500, 4]);
  assert.deepEqual(at('E', 4, 4), [350, 4]);
  assert.deepEqual(at('E', 10, 4), [800, 4]);
  assert.deepEqual(at('E', 16, 4), [500, 8]);
  assert.deepEqual(at('A', 16, 4), [100, 4]);     // l'Aereo Carro non subisce i biomi
  assert.deepEqual(at('S', 22, 37), [70, 1.5]);     // Glaciale: niente
});

test('dall’alto si tira più lontano: Soldato e Carrarmato ×2 in Montagna e ×2,5 in Alta montagna (non l’Elicottero, non nel Classico)', () => {
  const G = testGame(), find = (H, b) => { for (let y = .25; y < 42; y += .5) for (let x = .25; x < 60; x += .5) if (DM.bAt(H, x, y) === b) return [x, y]; };
  const M = find(G, 'M'), A = find(G, 'A');
  const g = (H, t, p) => DM.stat(H, DM.addUnit(H, t, 0, ...p))[1];
  assert.deepEqual([g(G, 'S', M), g(G, 'T', M), g(G, 'E', M)], [3, 4, 4]);
  assert.deepEqual([g(G, 'S', A), g(G, 'T', A), g(G, 'E', A)], [3.7, 5, 4]);   // 1,5 × 2,5 = 3,75 → 3,7 (per difetto al millimetro)
  const S = DM.addUnit(G, 'S', 0, ...M); S.bf = { k: 'T', until: G.round + 3 };
  assert.equal(DM.stat(G, S)[1], 4.5, 'con la bacca della tundra: come in Tundra (3 + 1,5)');
  const C = DM.newGame({ mode: 'classico' }, 12), CM = find(C, 'M');
  assert.equal(g(C, 'S', CM), DM.TROOPS.S.range, 'nel Classico la montagna non cambia la gittata');
  DM.setMode('normale');
});

test('bacche: primo effetto normale, dal secondo valore fisso, deserto+giungla si annullano', () => {
  const G = testGame();
  const b = (t, x, y, k) => { const u = DM.addUnit(G, t, 0, x, y); u.bf = { k, until: G.round + 3 }; return DM.stat(G, u); };
  assert.equal(b('S', 15, 25, 'D')[0], 50);    // 70 : 1,5 = 46,7 → 50
  assert.equal(b('S', 4, 4, 'D')[0], 30);      // 50 − 20
  assert.equal(b('S', 10, 4, 'D')[0], 70);     // giungla + bacca deserto → base
  assert.equal(b('S', 10, 4, 'G')[0], 130);    // 100 + 30
  assert.equal(b('T', 15, 25, 'G')[0], 2250);
  assert.equal(b('X', 1, 20, 'D')[0], 70);     // tabella 12.3 Nave Carro
  assert.equal(b('A', 15, 25, 'G')[0], 150);
  assert.equal(b('S', 15, 25, 'T')[1], 3);
  assert.equal(b('S', 16, 4, 'T')[1], 4.5);    // 3 + 1,5
  assert.equal(b('A', 15, 25, 'T')[1], 8);
  const old = DM.addUnit(G, 'S', 0, 15, 25); old.bf = { k: 'D', until: G.round };
  assert.equal(DM.stat(G, old)[0], 70, 'scaduta');
});

test('sparo singolo: gittata, danno, limite di spari, una volta per turno', () => {
  const G = testGame();
  const a = DM.addUnit(G, 'S', 0, 20, 20), e = DM.addUnit(G, 'S', 1, 21.8, 20), f = DM.addUnit(G, 'S', 1, 20.8, 20);
  assert.match(DM.shoot(G, a, 21.8, 20), /fuori portata/);   // gittata 1,5 cm
  assert.match(DM.shoot(G, a, 20.8, 20), /1 truppa ha sparato: 70/);
  assert.equal(f.hp, 30);
  assert.equal(G.shots, 1);
  const b = DM.addUnit(G, 'S', 0, 20, 20.2);
  assert.match(DM.shoot(G, b, 20.8, 20), /Limite di spari/);
  G.round = 11; G.shots = 1;   // limite 2
  assert.match(DM.shoot(G, a, 20.8, 20), /già sparato/);
  assert.match(DM.shoot(G, b, 20.8, 20), /Distrutte: 1/);
  assert.ok(!G.units.includes(f));
  assert.ok(G.units.includes(e));
});

test('truppe aeree: tutte le truppe le possono colpire', () => {
  const G = testGame();
  G.round = 21;
  const heli = DM.addUnit(G, 'E', 1, 20.5, 20);
  const e = DM.addUnit(G, 'E', 0, 20, 20);
  assert.match(DM.shoot(G, e, 20.5, 20), /500 danni/, 'un Elicottero colpisce un Elicottero');
  const t = DM.addUnit(G, 'T', 0, 19.5, 20);
  assert.match(DM.shoot(G, t, 20.5, 20), /1\.?500/);
  assert.ok(!G.units.includes(heli));
  const ac = DM.addUnit(G, 'A', 1, 22, 20), x = DM.addUnit(G, 'X', 0, 22, 21);
  assert.match(DM.shoot(G, x, 22, 20), /100 danni/, 'anche la Nave Carro colpisce l’Aereo Carro');
  assert.equal(ac.hp, 14900);
});

test('esercito: conta 1 sparo e fa sparare fino a 2 × limite truppe', () => {
  const G = testGame();
  G.round = 16;   // limite 4 → 8 truppe
  const sol = [];
  for (let i = 0; i < 12; i++) sol.push(DM.addUnit(G, 'S', 0, 20 + i * .01, 20));
  assert.match(DM.formArmy(G, sol).msg, /Esercito 1/);
  const tanks = [DM.addUnit(G, 'T', 1, 20.5, 20), DM.addUnit(G, 'T', 1, 20.5, 20.05)];
  DM.formArmy({ ...G, p: 1, units: G.units }, tanks);   // esercito nemico
  assert.ok(tanks[0].g && tanks[0].g === tanks[1].g);
  DM.rand = () => 0;   // il caso sceglie sempre la prima truppa ancora viva
  assert.match(DM.shoot(G, sol[0], 20.5, 20), /8 truppe hanno sparato: 560 danni\. Colpi: 8 su Carrarmato/);
  DM.rand = Math.random;
  assert.equal(G.shots, 1);
  assert.equal(tanks[0].hp, 5000 - 560);
  // un esercito in giro 1: 2 truppe
  const G2 = testGame();
  const two = [DM.addUnit(G2, 'S', 0, 20, 20), DM.addUnit(G2, 'S', 0, 20, 20), DM.addUnit(G2, 'S', 0, 20, 20)];
  DM.formArmy(G2, two);
  DM.addUnit(G2, 'T', 1, 20.5, 20);
  assert.match(DM.shoot(G2, two[0], 20.5, 20), /2 truppe hanno sparato: 140/);
});

test('chi subisce: i colpi vanno a caso tra le truppe ancora vive dell’esercito (o dentro l’edificio)', () => {
  const G = testGame();
  G.round = 16;   // limite 4 → l'esercito fa sparare 8 Soldati da 70
  const sol = [];
  for (let i = 0; i < 10; i++) sol.push(DM.addUnit(G, 'S', 0, 20, 20));
  DM.formArmy(G, sol);
  const t1 = DM.addUnit(G, 'T', 1, 20.5, 20), s1 = DM.addUnit(G, 'S', 1, 20.5, 20), s2 = DM.addUnit(G, 'S', 1, 20.5, 20);
  DM.formArmy({ ...G, p: 1, units: G.units }, [t1, s1, s2]);
  // sequenza del caso: colpo 1 → Soldato 1, colpo 2 → Soldato 1 (muore), poi solo sui vivi
  const seq = [.5, .5, .99, .99, 0, 0, 0, 0, 0, 0];
  let k = 0;
  DM.rand = () => seq[k++];
  const msg = DM.shoot(G, sol[0], 20.5, 20);
  DM.rand = Math.random;
  assert.match(msg, /560 danni\. Colpi: /);
  assert.match(msg, /Distrutte: 2/);
  assert.ok(!G.units.includes(s1) && !G.units.includes(s2), 'due Soldati da 100 di vita: due colpi a testa');
  assert.equal(t1.hp, 5000 - 4 * 70, 'gli altri 4 colpi sul Carrarmato, nessun colpo sprecato sui morti');
  // anche il colpo singolo di una truppa va a caso dentro l'edificio
  const acc = DM.addSite(G, 1, 'acc', 30, 30), a1 = DM.addUnit(G, 'S', 1, 30, 30), a2 = DM.addUnit(G, 'T', 1, 30, 30);
  G.shots = 0;
  const me = DM.addUnit(G, 'S', 0, 29.5, 30);
  DM.rand = () => .99;
  DM.shootAt(G, me, DM.shootTargets(G, 30, 30)[0]);
  DM.rand = Math.random;
  assert.deepEqual([a1.hp, a2.hp], [100, 4930]);
  assert.ok(acc);
});

test('edifici: si sceglie se colpire l’edificio o le truppe dentro; distrutto, le truppe dentro restano vive; ponti solo dalle Navi', () => {
  const G = testGame();
  G.round = 21;
  const acc = DM.addSite(G, 1, 'acc', 40, 20);
  acc.inv.mon = 99999;
  const tk = DM.addUnit(G, 'T', 0, 38.5, 20);
  tk.dd = G.round;   // Stipendio+: danni doppi
  assert.match(DM.shoot(G, tk, 40, 20), /1 truppa ha sparato: 3\.?000 danni a Accampamento\. Accampamento: vita rimasta 2\.?000/);
  tk.s = false;
  const in1 = DM.addUnit(G, 'S', 1, 40, 20), in2 = DM.addUnit(G, 'T', 1, 40, 20.1);
  const ts = DM.shootTargets(G, 40, 20);
  assert.deepEqual(ts.map(t => t.type), ['units', 'site']);
  assert.match(ts[0].label, /Truppe dentro Accampamento di Giocatore 2: 1× Soldato, 1× Carrarmato/);
  assert.match(DM.shootAt(G, tk, ts[1]), /Accampamento distrutto/, 'il giocatore sceglie l’edificio');
  assert.ok(!G.sites.includes(acc));
  assert.ok(G.units.includes(in1) && G.units.includes(in2), 'le truppe dentro non muoiono');
  // le truppe dentro un edificio contano come un esercito
  const acc2 = DM.addSite(G, 1, 'acc', 40, 30), a1 = DM.addUnit(G, 'S', 1, 40, 30), a2 = DM.addUnit(G, 'S', 1, 40.1, 30);
  G.shots = 0; G.round = 21;
  const army = [DM.addUnit(G, 'S', 0, 39.5, 30), DM.addUnit(G, 'S', 0, 39.5, 30)];
  DM.formArmy(G, army);
  DM.rand = () => 0;
  assert.match(DM.shootAt(G, army[0], DM.shootTargets(G, 40, 30)[0]), /2 truppe hanno sparato: 140 danni\. Colpi: 2 su Soldato\. Distrutte: 1/);
  DM.rand = Math.random;
  assert.ok(G.sites.includes(acc2) && (a1.hp <= 0 || a2.hp < 100));
  // le truppe non sparano alle cose proprie
  const mine = DM.addSite(G, 0, 'acc', 20, 30);
  const s0 = DM.addUnit(G, 'S', 0, 20.5, 30);
  G.shots = 0;
  assert.equal(DM.shootTargets(G, 20, 30).length, 0);
  assert.match(DM.shoot(G, s0, 20, 30), /bersaglio avversario/);
  assert.ok(G.sites.includes(mine));
  // ponte di un altro giocatore
  G.bridges.push({ o: 1, x: 30, y: 15, x1: 29, y1: 15, x2: 31, y2: 15, lv: 1, hp: 5000 });
  const s = DM.addUnit(G, 'S', 0, 29, 15.5);
  assert.match(DM.shoot(G, s, 30, 15), /solo con Navi/);
  const n = DM.addUnit(G, 'N', 0, 30, 18);
  assert.match(DM.shoot(G, n, 30, 15), /500 danni a un ponte/);
  assert.equal(G.bridges[0].hp, 4500);
});

test('Bombe e bacche: si sceglie il bersaglio, anche le proprie cose; la Bomba su un edificio colpisce anche chi è dentro', () => {
  const G = testGame();
  G.round = 21;
  const cap = DM.capitalOf(G, 0);
  cap.inv.mat.bomba = 2; cap.inv.mat.bacca_giungla = 1;
  const own = DM.addSite(G, 0, 'acc', 20, 20);
  const mine = DM.addUnit(G, 'S', 0, 20, 20), enemy = DM.addUnit(G, 'T', 1, 20.2, 20);
  const ts = DM.anyTargets(G, 20, 20);
  assert.deepEqual(ts.map(t => t.type), ['units', 'units', 'site']);
  assert.ok(ts.some(t => /Truppe dentro Accampamento di Giocatore 1/.test(t.label)));
  const r = DM.launchBombAt(G, cap, 'bomba', ts.find(t => t.type === 'site'));
  assert.match(r, /5\.?000 danni a 2 truppe \(2 distrutte\) e 1 edificio\/ponte\. Accampamento distrutto/);
  assert.ok(!G.sites.includes(own) && !G.units.includes(mine) && !G.units.includes(enemy));
  // la propria Capitale si può bombardare (per distruggerla prima di una conquista)
  const city = DM.addSite(G, 0, 'citta', 18, 22);
  assert.match(DM.launchBombAt(G, cap, 'bomba', DM.anyTargets(G, 18, 22)[0]), /Città: vita rimasta 5\.?000/);
  // bacca su una propria truppa
  const u = DM.addUnit(G, 'S', 0, 16, 20);
  assert.match(DM.throwBerryAt(G, cap, 'giungla', DM.berryTargets(G, 16, 20)[0]), /1 truppa per 3 giri/);
  assert.equal(u.bf.k, 'G');
  assert.ok(city);
});

test('Capitale distrutta: passa alla Città con ≥50% dei soldi, altrimenti senza Capitale (−10.000 a turno), senza città perde', () => {
  const G = testGame({ np: 3 });
  const cap1 = DM.capitalOf(G, 1);
  const city = DM.addSite(G, 1, 'citta', 44, 25);
  city.inv.mon = 300000;   // capitale ha 250.000 → la città ha più del 50%
  assert.match(DM.destroySite(G, cap1), /si sposta in una Città/);
  assert.equal(city.k, 'cap');
  // giocatore 2: città povera → senza capitale
  const cap2 = DM.capitalOf(G, 2), c2 = DM.addSite(G, 2, 'citta', 12, 30);
  const rich = DM.addSite(G, 2, 'acc', 18, 30); rich.inv.mon = 500000;
  assert.match(DM.destroySite(G, cap2), /senza Capitale/);
  assert.ok(G.players[2].noCap);
  assert.match(DM.chooseCapital(G, c2), /metà dei tuoi soldi/);
  DM.endTurn(G); DM.endTurn(G);   // tocca al giocatore 2
  assert.equal(G.p, 2);
  assert.equal(rich.inv.mon, 490000);
  c2.inv.mon = 490000;
  assert.match(DM.chooseCapital(G, c2), /Capitale/);
  assert.equal(c2.k, 'cap');
  // giocatore 0 senza città: perde
  const msg = DM.destroySite(G, DM.capitalOf(G, 0));
  assert.match(msg, /Giocatore 1 ha perso/);
  assert.ok(G.players[0].out);
  assert.ok(!G.units.some(u => u.o === 0));
  // l'ultimo rimasto vince
  assert.match(DM.destroySite(G, DM.capitalOf(G, 1)), /Vince Giocatore 3/);
});

test('Bomba: limite di spari (anche con limite <3, una sola), danno a tutto l’esercito, ponte liv.2 → liv.1', () => {
  const G = testGame();
  const cap = DM.capitalOf(G, 0);
  cap.inv.mat.bomba = 5; cap.inv.mat.superbomba = 2;
  const a = DM.addUnit(G, 'T', 1, 25, 20), b = DM.addUnit(G, 'T', 1, 25, 20.1);
  DM.formArmy({ ...G, p: 1, units: G.units }, [a, b]);
  assert.match(DM.launchBomb(G, cap, 'bomba', 25, 20), /5\.?000 danni a 2 truppe \(2 distrutte\)/);
  assert.equal(G.shots, 3);
  DM.addUnit(G, 'S', 1, 25, 22);
  assert.match(DM.launchBomb(G, cap, 'bomba', 25, 22), /Limite di spari/);
  assert.match(DM.bombError(G, cap, 'superbomba'), /Limite di spari/);
  G.shots = 0; G.round = 16;   // limite 5: una Bomba (3) sì, la seconda (6) no
  assert.match(DM.launchBomb(G, cap, 'bomba', 25, 22), /Bomba/);
  assert.match(DM.launchBomb(G, cap, 'bomba', 25, 22), /Limite/);
  G.shots = 0; G.round = 21;   // limite 8: due Bombe
  G.bridges.push({ o: 1, x: 30, y: 20, x1: 29, y1: 20, x2: 31, y2: 20, lv: 2, hp: 10000 });
  assert.match(DM.launchBomb(G, cap, 'bomba', 30, 20), /torna di livello 1/);
  assert.equal(G.bridges[0].lv, 1);
  assert.equal(G.shots, 3);
  assert.match(DM.launchBomb(G, cap, 'bomba', 40, 40), /Tocca un bersaglio/);
  DM.addUnit(G, 'S', 1, 31, 20);
  assert.match(DM.launchBomb(G, cap, 'bomba', 31, 20), /Fuori portata: massimo 15/);
  assert.equal(cap.inv.mat.bomba, 2);
  // Accampamento: gittata 10, niente Superbombe
  const acc = DM.addSite(G, 0, 'acc', 20, 20); acc.inv.mat.superbomba = 1;
  assert.match(DM.bombError(G, acc, 'superbomba'), /Capitale o Città/);
});

test('Superbomba: 4 spari, tutto entro 0,75 cm (tutta l’area radioattiva), area radioattiva di 1,5 cm per 5 giri (100 danni a turno) anche sul mare, il turno non finisce', () => {
  const G = testGame();
  G.round = 16;
  const cap = DM.capitalOf(G, 0);
  cap.inv.mat.superbomba = 2;
  const e1 = DM.addUnit(G, 'T', 1, 30, 26), e2 = DM.addUnit(G, 'S', 1, 30.4, 26), e3 = DM.addUnit(G, 'S', 1, 30.7, 26), e4 = DM.addUnit(G, 'S', 1, 30.8, 26);
  const mine = DM.addUnit(G, 'C', 0, 29.8, 26);
  const acc = DM.addSite(G, 1, 'acc', 30.2, 26.2);
  assert.match(DM.launchBomb(G, cap, 'superbomba', 30, 26), /20\.000 danni a 4 truppe \(4 distrutte\)/);
  assert.ok(!G.units.includes(e1) && !G.units.includes(e2) && !G.units.includes(e3) && G.units.includes(e4), 'colpito tutto ciò che sta nell’area radioattiva, non oltre');
  assert.ok(!G.units.includes(mine));
  assert.ok(!G.sites.includes(acc));
  assert.equal(G.shots, 4);
  assert.equal(G.p, 0, 'il turno non finisce');
  assert.ok(DM.inRad(G, 30, 26));
  assert.ok(DM.inRad(G, 30.7, 26) && !DM.inRad(G, 30.8, 26), 'area di 1,5 cm di diametro (come il colpo)');
  assert.match(G.rad[0] && String(G.rad[0].dmg), /100/);
  assert.match(DM.bombError(G, cap, 'superbomba'), /Limite/);
  // Superbomba anche su un punto vuoto in mare
  G.shots = 0;
  assert.match(DM.launchBomb(G, cap, 'superbomba', 15, 41), /Area radioattiva/);
  const ship = DM.addUnit(G, 'N', 0, 15, 41);
  assert.equal(DM.speedAt(G, ship, 15, 41), 1.5);
  // brucia 100 a turno chi ci resta dentro (e3 era fuori dal colpo, ma è nell'area)
  const hp = e3.hp; G.p = 0; DM.endTurn(G);   // ora tocca al giocatore 1: le sue truppe nell'area bruciano
  assert.ok(e3.hp <= hp - 100 || !G.units.includes(e3), 'la truppa nell’area perde 100');
  G.round += 4;
  assert.ok(DM.inRad(G, 30, 26), 'dura 5 giri');
  G.round += 1;
  G.rad = G.rad.filter(z => z.until > G.round);
  assert.ok(!DM.inRad(G, 30, 26));
});

test('bacche: lancio da città entro 15 cm (10 dagli Accampamenti), una per turno, tutto l’esercito', () => {
  const G = testGame();
  const cap = DM.capitalOf(G, 0);
  cap.inv.mat.bacca_deserto = 2;
  const a = DM.addUnit(G, 'S', 1, 25, 20), b = DM.addUnit(G, 'S', 1, 25, 20);
  DM.formArmy({ ...G, p: 1, units: G.units }, [a, b]);
  DM.addUnit(G, 'S', 1, 31, 20);
  assert.match(DM.throwBerry(G, cap, 'deserto', 31, 20), /massimo 15/);
  assert.match(DM.throwBerry(G, cap, 'deserto', 25, 20), /2 truppe per 3 giri/);
  assert.equal(b.bf.k, 'D');
  assert.equal(b.bf.until, G.round + 3);
  assert.match(DM.throwBerry(G, cap, 'deserto', 25, 20), /una sola bacca/);
  assert.equal(G.shots, 0, 'non conta come sparo');
});

test('pozioni: Curacittà, Miglioracittà, Ignifuga, Concime, Stipendio+ (3), Velocità, Curatruppe', () => {
  const G = testGame({ kits: [4, 0] });   // Maghi
  const cap = DM.capitalOf(G, 0);
  cap.hp = 10000;
  assert.match(DM.usePotion(G, cap, 'poz_curacitta').msg, /14\.?000/);
  assert.match(DM.usePotion(G, cap, 'poz_miglioracitta').msg, /solo su una Città/);
  const city = DM.addSite(G, 0, 'citta', 18, 22); city.inv.mat.poz_miglioracitta = 1;
  assert.match(DM.usePotion(G, city, 'poz_miglioracitta').msg, /migliorata/);
  assert.deepEqual([city.up, city.mx, city.hp], [10000, 15000, 15000]);
  assert.match(DM.usePotion(G, cap, 'poz_ignifuga').msg, /protetto/);
  assert.ok(cap.ign);
  const col = DM.addSite(G, 0, 'col', 5, 5); col.inv.mat.poz_concime = 1;
  assert.match(DM.usePotion(G, col, 'poz_concime').msg, /2 giri/);
  assert.equal(col.r0, -1);
  // Stipendio+: si consuma 1 pozione, fino a 3 truppe/eserciti
  const u1 = DM.addUnit(G, 'S', 0, 16, 20), u2 = DM.addUnit(G, 'S', 0, 17, 20);
  assert.equal(DM.usePotion(G, cap, 'poz_stipendio').left, 3);
  assert.match(DM.potionOnUnit(G, cap, 'poz_stipendio', 16, 20, true).msg, /Danni doppi/);
  assert.match(DM.potionOnUnit(G, cap, 'poz_stipendio', 16, 20, false).err, /non ancora/);
  assert.match(DM.potionOnUnit(G, cap, 'poz_stipendio', 17, 20, false).msg, /Danni doppi/);
  assert.equal(cap.inv.mat.poz_stipendio, 1);   // i Maghi ne hanno 2: una usata
  assert.equal(DM.stat(G, u2)[0], 140);
  assert.match(DM.potionOnUnit(G, cap, 'poz_velocita', 16, 20, true).msg, /Velocità/);
  assert.equal(cap.inv.mat.poz_velocita, 1);
  // Curatruppe: la truppa ferita si cura dovunque sia, 50% della vita
  const far = DM.addUnit(G, 'S', 0, 30, 30); far.hp = 10;
  assert.match(DM.potionOnUnit(G, cap, 'poz_curatruppe', 16, 20, true).err, /ferita/, 'le truppe sane non si curano');
  assert.match(DM.potionOnUnit(G, cap, 'poz_curatruppe', 30, 30, true).msg, /vita 60/);
});
