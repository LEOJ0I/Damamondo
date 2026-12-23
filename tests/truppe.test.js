// 👑 Regni: le truppe nuove (js/truppe.js) e i gradi.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

const regni = () => { const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = 25; DM.foodInit(G); return G; };
const capOf = (G, o) => G.sites.find(s => s.o === o && s.k === 'cap');
const ready = G => { G.shots = 0; G.units.forEach(u => { u.s = false; u.m = false; }); };
const army = (...us) => { const g = 900 + us[0].id; us.forEach(u => { u.g = g; u.an = 7; }); return us[0]; };

test('Truppe nuove: solo in Regni (e mai nelle pagine pubbliche)', () => {
  const G = regni();
  assert.equal(DM.TROOP_KEYS, 'SNETUCXA', 'la lista pubblica non cambia');
  assert.equal(DM.troopKeys(G), 'SNETUCXAIDYHmWJbkvqp');
  assert.equal(DM.banned(G, 'I'), false);
  G.regni = 0;
  assert.equal(DM.troopKeys(G), 'SNETUCXA');
  assert.equal(DM.banned(G, 'H'), true);
  assert.equal(DM.banned(G, 'bomba'), false, 'la Bomba (che comincia per b) non c’entra');
  assert.equal(DM.banned(G, 'mina'), false);
  const c = capOf(G, 0); c.inv.mon = 1e6; c.inv.mat.rame = 10; c.inv.mat.piombo = 10;
  assert.match(DM.buy(G, c, 'I'), /solo in Regni/);
  // il Carrarmato di Damamondo resta com'era
  const t = DM.addUnit(G, 'T', 0, 35, 25);
  assert.equal(t.hp, 5000);
  assert.equal(DM.troopMulti(G, t), null);
});

test('Truppe nuove: si comprano nella Capitale (i mezzi coi loro materiali), Caccia e Bombardiere nell’Aeroporto', () => {
  const G = regni(), c = capOf(G, 0);
  c.inv.mon = 1e6; Object.assign(c.inv.mat, { rame: 10, piombo: 60, ferro: 9000, petrolio: 9000, titanio: 5000 });
  for (const k of 'IDYHmW') assert.match(DM.buy(G, c, k), /creat/, k);
  for (const k of 'IDYHmW') assert.ok(G.units.some(u => u.o === 0 && u.t === k), k);
  assert.match(DM.buy(G, c, 'J'), /Qui non si può creare Caccia/);
  const a = DM.addSite(G, 0, 'aer', 20, 20);
  a.inv.mon = 1e6; Object.assign(a.inv.mat, { piombo: 40, petrolio: 9000, titanio: 5000 });
  assert.match(DM.buy(G, a, 'J'), /creat/); assert.match(DM.buy(G, a, 'b'), /creat/);
  // dalla riserva: le truppe di terra vicino alla Capitale, gli aerei dentro l'Aeroporto
  const r = DM.cur(G).res; r.H = 1; r.J = 1;
  assert.match(DM.deploy(G, 'H', 16, 20), /schierat/);
  assert.match(DM.deploy(G, 'J', 21.5, 20), /Aeroporto/);
  assert.match(DM.deploy(G, 'J', 20, 20), /schierat/);
  const j = G.units.find(u => u.t === 'J');
  assert.deepEqual([j.x, j.y], [20, 20]);
});

test('Fante anticarro: 70 ai Soldati, ×8 (560) contro i mezzi', () => {
  const G = regni();
  const f = DM.addUnit(G, 'I', 0, 35, 25), s = DM.addUnit(G, 'S', 1, 36, 25), t = DM.addUnit(G, 'T', 1, 35, 26);
  assert.match(DM.shoot(G, f, s.x, s.y), /70 danni/);
  ready(G);
  assert.match(DM.shoot(G, f, t.x, t.y), /560 danni/);
  assert.equal(t.hp, 3500 - 560, 'il Carrarmato di Regni ha 3.500 di vita');
});

test('Carrarmati di Regni: colpiscono 2 truppe (la seconda a metà); il leggero è veloce, il pesante lento', () => {
  const G = regni();
  const t = DM.addUnit(G, 'T', 0, 35, 25);
  const e1 = DM.addUnit(G, 'H', 1, 36.5, 25), e2 = DM.addUnit(G, 'H', 1, 36.5, 25);
  army(e1, e2);
  assert.match(DM.shoot(G, t, 36.5, 25), /2\.250 danni/);
  assert.deepEqual([e1.hp, e2.hp].sort((a, b) => a - b), [6000 - 1500, 6000 - 750]);
  ready(G);
  const y = DM.addUnit(G, 'Y', 0, 35, 24);
  assert.match(DM.shoot(G, y, 36.5, 25), /1\.200 danni/);
  assert.equal(DM.TROOPS.Y.land.P, 1.5); assert.equal(DM.TROOPS.H.land.P, .7);
  const h = DM.addUnit(G, 'H', 0, 35, 23);
  assert.equal(DM.stat(G, h)[1], 2.5);
});

test('Lanciarazzi multiplo: 4 truppe da 600, gittata 5, ma sotto 1,5 cm non tira', () => {
  const G = regni();
  const m = DM.addUnit(G, 'm', 0, 33, 25);
  const near = DM.addUnit(G, 'S', 1, 34, 25);
  assert.match(DM.shoot(G, m, near.x, near.y), /troppo vicino, sotto 1,5 cm/);
  const far = [0, 1, 2, 3, 4].map(() => DM.addUnit(G, 'T', 1, 37.5, 25));
  army(...far);
  assert.match(DM.shoot(G, m, 37.5, 25), /2\.400 danni/);
  assert.equal(far.filter(u => u.hp < 3500).length, 4);
});

test('Contraerea e Caccia: 1.000 a chi vola, poco a terra', () => {
  const G = regni();
  const w = DM.addUnit(G, 'W', 0, 35, 25), e = DM.addUnit(G, 'E', 1, 37, 25), s = DM.addUnit(G, 'T', 1, 35, 27);
  assert.match(DM.shoot(G, w, e.x, e.y), /1\.000 danni/);
  ready(G);
  assert.match(DM.shoot(G, w, s.x, s.y), /50 danni/);
  ready(G);
  const j = DM.addUnit(G, 'J', 0, 34, 24);
  assert.match(DM.shoot(G, j, e.x, e.y), /1\.000 danni/);
  ready(G);
  assert.match(DM.shoot(G, j, s.x, s.y), /200 danni/);
});

test('Bombardiere: 400 su 3 truppe, 2.000 agli edifici', () => {
  const G = regni();
  const z = DM.addSite(G, 1, 'acc', 38, 25), b = DM.addUnit(G, 'b', 0, 37, 25), s = DM.addUnit(G, 'S', 1, 38, 26);
  s.hp = 5000;
  const hp0 = z.hp;
  assert.match(DM.shootAt(G, b, DM.shootTargets(G, z.x, z.y).find(t => t.type === 'site')), /2\.000 danni/);
  assert.equal(z.hp, hp0 - 2000);
  ready(G);
  assert.match(DM.shoot(G, b, s.x, s.y), /400 danni/);
  // il bombardamento a tappeto: 3 truppe da 400
  ready(G);
  const g = [0, 1, 2, 3].map(() => DM.addUnit(G, 'T', 1, 38, 24));
  army(...g);
  assert.match(DM.shoot(G, b, 38, 24), /1\.200 danni/);
  assert.equal(g.filter(u => u.hp < 3500).length, 3);
});

test('Medico: cura 50 chi va a piedi (anche sé stesso), non i mezzi; non spara', () => {
  const G = regni();
  const d = DM.addUnit(G, 'D', 0, 35, 25), s = DM.addUnit(G, 'S', 0, 35.5, 25), f = DM.addUnit(G, 'I', 0, 35, 25.5), t = DM.addUnit(G, 'T', 0, 35.5, 25.5);
  const e = DM.addUnit(G, 'S', 1, 36, 25);
  d.hp = 40; s.hp = 30; f.hp = 90; t.hp = 1000;
  assert.match(DM.shoot(G, d, e.x, e.y), /non combatte/);
  assert.match(DM.heal(G, d), /Cura/);
  assert.equal(d.hp, 90); assert.equal(s.hp, 80); assert.equal(f.hp, 100); assert.equal(t.hp, 1000, 'il Carrarmato no');
  assert.match(DM.heal(G, d), /già sparato|curato/);
});

test('Gradi: ⭐ Veterano dopo 24 giri e la sua impresa, 🌟 Élite dopo 48 giri e l’impresa più grande', () => {
  const G = regni();
  const s = DM.addUnit(G, 'S', 0, 35, 25), e = DM.addUnit(G, 'T', 1, 36, 25);
  e.hp = e.mx = 1e6;
  assert.equal(s.b0, 25);
  // 5 giri di battaglia (regola generale), ma non sono ancora passati 24 giri: niente grado
  for (let i = 0; i < 5; i++) { G.round = 25 + i; ready(G); DM.shoot(G, s, e.x, e.y); }
  assert.equal(s.gx.fr, 5);
  assert.ok(!s.gr);
  assert.match(DM.gradeChip(G, s), /⭐ Veterano: 4\/24 giri · 5\/5 giri in battaglia/);
  G.round = 49; G.p = 0;
  DM.gradeCheck(G, s);
  assert.equal(s.gr, 1); assert.equal(s.mx, 110); assert.equal(s.hp, 110);
  assert.equal(DM.stat(G, s)[0], 77);
  // l'Élite: altri giri (48 in tutto), 15 giri in battaglia e una ferita grave
  for (let i = 0; i < 10; i++) { G.round = 50 + i; ready(G); DM.shoot(G, s, e.x, e.y); }
  G.round = 73; DM.gradeCheck(G, s);
  assert.equal(s.gr, 1, 'manca la ferita grave');
  s.hp = 40; DM.gradeHit(G, e, s);
  DM.gradeCheck(G, s);
  assert.equal(s.gr, 2); assert.equal(s.mx, 125);
  assert.equal(DM.stat(G, s)[0], 88);
  // il Fante anticarro: 2 mezzi distrutti
  const f = DM.addUnit(G, 'I', 0, 35, 26);
  for (let i = 0; i < 2; i++) { G.units = G.units.filter(u => !(u.o === 1 && u.t === 'S')); const t = DM.addUnit(G, 'T', 1, 35.5, 26); t.hp = 100; ready(G); DM.shoot(G, f, t.x, t.y); }   // (via l'autista del primo)
  assert.equal(f.gx.kv, 2);
  assert.match(DM.gradeChip(G, f), /2\/2 mezzi distrutti/);
  G.round += 24; DM.gradeCheck(G, f);
  assert.equal(f.gr, 1);
  // Carro: niente gradi; fuori da Regni niente gradi
  assert.equal(DM.gradeChip(G, DM.addUnit(G, 'C', 0, 34, 24)), '');
  G.regni = 0;
  const s2 = DM.addUnit(G, 'S', 0, 35, 24);
  for (let i = 0; i < 5; i++) { ready(G); DM.shoot(G, s2, e.x, e.y); }
  assert.equal(s2.gr, undefined);
});

test('Caccia e Bombardiere: nascono nell’Aeroporto ma poi vanno dove vogliono (niente ritorno, niente caduta)', () => {
  const G = regni();
  G.sites = G.sites.filter(s => !(s.o === 0 && s.k === 'aer'));
  const j = DM.addUnit(G, 'J', 0, 40, 20), b = DM.addUnit(G, 'b', 0, 40, 25);
  assert.equal(j.hp, 2500); assert.equal(b.hp, 2500);
  assert.equal(DM.COST.J[0].m, 100000);
  const msg = DM.endTurn(G);
  assert.doesNotMatch(msg, /Aeroporto|precipita/);
  assert.deepEqual([j.x, j.y, b.x, b.y], [40, 20, 40, 25]);
  assert.ok(G.units.includes(j) && G.units.includes(b));
});

test('Bot: contro tanti mezzi i Fanti anticarro, contro chi vola la Contraerea', () => {
  const G = regni();
  [0, 1, 2].forEach(i => DM.addUnit(G, 'T', 1, 40, 20 + i));
  [0, 1].forEach(i => DM.addUnit(G, 'E', 1, 40, 25 + i));
  const L = DM.botWants(G, 0, { wants: ['S', 'T', 'E', 'bomba'] });
  assert.equal(L.wants[0], 'I'); assert.ok(L.wants.includes('W')); assert.ok(L.wants.includes('D'));
  G.regni = 0;
  assert.deepEqual(DM.botWants(G, 0, { wants: ['S'] }).wants, ['S']);
});
