// 👑 Regni: le navi nuove (Corvetta, Corazzata, Portaerei) e il Sottomarino contro le navi (js/truppe.js).
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

const regni = () => { const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = 25; DM.foodInit(G); return G; };
const ready = G => { G.shots = 0; G.units.forEach(u => { u.s = false; u.m = false; }); };
// un punto di mare (lontano dalla costa) sulla mappa di prova
function sea(G) {
  for (let y = 2; y < DM.H - 2; y += .5) for (let x = 2; x < DM.W - 2; x += .5)
    if ([[0, 0], [3, 0], [0, 3], [3, 3], [1.5, 1.5]].every(([a, b]) => DM.canStand(G, 'N', x + a, y + b, 0))) return [x, y];
  assert.fail('niente mare');
}
const hitOf = (G, a, t) => { ready(G); const h = t.hp; DM.shoot(G, a, t.x, t.y); return h - t.hp; };

test('Sottomarino: 1.000 contro tutte le navi (anche i Sottomarini e la Corazzata), 500 al resto; fuori da Regni 500', () => {
  const G = regni(), [x, y] = sea(G);
  const u = DM.addUnit(G, 'U', 0, x, y);
  const n = DM.addUnit(G, 'N', 1, x + 1, y), u2 = DM.addUnit(G, 'U', 1, x, y + 1), q = DM.addUnit(G, 'q', 1, x + 1, y + 1);
  [n, u2, q].forEach(t => { t.rv = true; });
  assert.equal(hitOf(G, u, n), 1000);
  assert.equal(hitOf(G, u, u2), 1000);
  assert.equal(hitOf(G, u, q), 1000, 'i bonus non si sommano');
  assert.match(DM.troopHint(G, 'U'), /1\.000 contro tutte le navi/);
  G.regni = 0;
  assert.equal(hitOf(G, u, n), 500);
});

test('Corvetta: ×3 contro i Sottomarini e li vede entro 2 cm anche nel Mare profondo; la Nave in Regni no', () => {
  const G = regni(), [x, y] = sea(G);
  const v = DM.addUnit(G, 'v', 0, x, y), u = DM.addUnit(G, 'U', 1, x + 1.8, y);
  assert.equal(DM.TROOPS.v.hp, 1500);
  const seaKind0 = DM.seaKind; DM.seaKind = () => 'prof';
  try {
    assert.equal(DM.hiddenFrom(G, u, 0), false, 'la Corvetta lo vede');
    v.x -= 1; assert.equal(DM.hiddenFrom(G, u, 0), true, 'troppo lontano');
    v.x += 1;
    const n = DM.addUnit(G, 'N', 0, x + 1.2, y); v.x -= 1;
    assert.equal(DM.hiddenFrom(G, u, 0), true, 'la Nave in Regni non ha il sonar');
    v.x += 1; n.hp = 0; G.units = G.units.filter(w => w !== n);
  } finally { DM.seaKind = seaKind0; }
  u.rv = true;
  assert.equal(hitOf(G, v, u), 900);
});

test('Corazzata: ×2 a città e mura, prende il doppio dai Bombardieri; si compra nel Porto', () => {
  const G = regni(), [x, y] = sea(G);
  const q = DM.addUnit(G, 'q', 1, x, y), b = DM.addUnit(G, 'b', 0, x + .5, y);
  assert.equal(q.hp, 7000);
  assert.equal(hitOf(G, b, q), 800);
  assert.ok(DM.SPAWNS.porto.includes('q') && DM.SPAWNS.porto.includes('v') && DM.SPAWNS.porto.includes('p'));
  assert.equal(DM.TROOPS.q.siege, 2);
  assert.deepEqual(DM.COST.q[0], { m: 60000, r: { ferro: 3000, petrolio: 2000, piombo: 10 } });
  G.regni = 0; assert.equal(DM.banned(G, 'q'), true, 'fuori da Regni non c’è');
});

test('Portaerei: hangar per 6 Caccia e 3 Elicotteri, atterrano e decollano in mare; se affonda, affondano anche loro', () => {
  const G = regni(), [x, y] = sea(G);
  const p = DM.addUnit(G, 'p', 0, x, y);
  const J = []; for (let i = 0; i < 7; i++) J.push(DM.addUnit(G, 'J', 0, x + .3, y));
  for (let i = 0; i < 6; i++) assert.match(DM.board(G, p, J[i]), /atterra/);
  assert.ok(DM.boardError(G, p, J[6]), 'il settimo Caccia non c’entra');
  assert.equal(DM.aboardPts(G, p), 0, 'l’hangar non usa i punti truppa');
  const E = DM.addUnit(G, 'E', 0, x + .3, y);
  assert.match(DM.board(G, p, E), /atterra/);
  assert.match(DM.unboard(G, p, J[0]), /decolla/);
  assert.ok(!J[0].carried && J[0].cv === p.id);
  // un aereo decollato da lei che distrugge una truppa conta per l'impresa della Portaerei
  const t = DM.addUnit(G, 'S', 1, J[0].x + .5, J[0].y); t.rv = true;
  ready(G); DM.shoot(G, J[0], t.x, t.y);
  assert.equal(p.gx.kp, 1);
  // affonda: i 6 aerei rimasti nell'hangar affondano con lei
  p.hp = 0;
  const dead = DM.cleanupDead(G);
  assert.match(dead.note, /affondano anche 6 aerei/);
  assert.ok(!G.units.includes(J[1]) && !G.units.includes(E));
  assert.ok(G.units.includes(J[0]), 'quello in volo si salva');
});

test('Punti in Regni: Sottomarini in gruppo (15 l’uno), Portaerei 40, Corazzata 30, Aereo Carro 50; fuori da Regni come prima', () => {
  const G = regni(), [x, y] = sea(G), old = DM.game; DM.game = G;
  const us = [0, 1, 2, 3, 4, 5, 6].map(i => DM.addUnit(G, 'U', 0, x + i * .1, y));
  const pick = [us[0]];
  for (let i = 1; i < 6; i++) { assert.equal(DM.pickError(G, pick, us[i]), ''); pick.push(us[i]); }
  assert.equal(DM.armyPts(pick), 90);
  assert.match(DM.pickError(G, pick, us[6]), /Tetto/);
  const n = DM.addUnit(G, 'N', 0, x, y + .2);
  assert.match(DM.pickError(G, [us[0]], n), /non può stare/, 'i Sottomarini solo tra loro');
  const q = DM.addUnit(G, 'q', 0, x, y), p = DM.addUnit(G, 'p', 0, x, y);
  assert.equal(DM.pickError(G, [q, p], DM.addUnit(G, 'q', 0, x, y)), '');
  const A = DM.addUnit(G, 'A', 0, x, y), J = DM.addUnit(G, 'J', 0, x, y), b = DM.addUnit(G, 'b', 0, x, y);
  ['Y', 'W', 'H'].forEach(k => DM.addUnit(G, k, 0, x, y));
  try {
    assert.equal(DM.armyPts([q, p]), 70);
    assert.equal(DM.armyPts([A, J, b]), 80);
    assert.equal(DM.armyPts(G.units.filter(u => 'YWH'.includes(u.t))), 45);
    G.regni = 0;
    assert.equal(DM.armyPts([A]), 60, 'fuori da Regni l’Aereo Carro resta 60');
    assert.match(DM.pickError(G, [us[0]], us[1]), /non può stare/, 'fuori da Regni il Sottomarino va da solo');
  } finally { DM.game = old; }
});

test('Portaerei: Caccia ed Elicotteri nell’hangar si riparano del 10% a giro, come in un Aeroporto', () => {
  const G = regni(), [x, y] = sea(G), p = DM.addUnit(G, 'p', 0, x, y);
  const J = DM.addUnit(G, 'J', 0, x + .3, y), E = DM.addUnit(G, 'E', 0, x + .3, y), out = DM.addUnit(G, 'J', 0, x + 2, y);
  assert.match(DM.board(G, p, J), /atterra/); assert.match(DM.board(G, p, E), /atterra/);
  const mj = DM.TROOPS.J.hp, me = DM.TROOPS.E.hp;
  J.hp = 100; E.hp = me - 1; out.hp = 100; p.hp = 1000;
  const msg = DM.cityTurn(G, 0);
  assert.match([].concat(msg).join(' '), /2 aerei si riparano nell’hangar/);
  assert.equal(J.hp, 100 + Math.ceil(mj * .1)); assert.equal(E.hp, me, 'mai più della vita piena');
  assert.deepEqual([out.hp, p.hp], [100, 1000], 'chi è in volo e la Portaerei no');
  assert.ok(DM.restsHere(G, J) && !DM.restsHere(G, out));
});
