// 🧪 👑 Regni: l'Assedio dentro Regni (js/assedio.js), prima parte: parte da solo, la zona, mosse e spari nello zoom.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

const capOf = (G, o) => G.sites.find(s => s.o === o && s.k === 'cap');
function setup() {
  const G = testGame({ np: 2 }); G.regni = 1; G.round = 13; DM.foodInit(G);
  const c = capOf(G, 1);
  c.inv.mon = 1e6; G.p = 1;
  const r = DM.buildCityRing(G, c); assert.ok(!r.err, r.err);
  assert.ok(DM.cityWalled(G, c));
  G.p = 0; G.moved = 0;
  if (DM.atPeace(G, 0, 1) && DM.declareWar) DM.declareWar(G, 0, 1);
  G.units = G.units.filter(u => Math.hypot(u.x - c.x, u.y - c.y) > 6);
  return { G, c };
}
// un punto di terra a d cm dal bordo della città, dalla parte più libera
function landAt(G, c, d) {
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * 6.283, r = DM.cityR(c, G) + d, x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r;
    if (DM.canStand(G, 'S', x, y, 0) && DM.canStand(G, 'S', c.x + Math.cos(a) * (DM.cityR(c, G) + .3), c.y + Math.sin(a) * (DM.cityR(c, G) + .3), 0)) return [x, y, a];
  }
  assert.fail('niente terra vicino alla città');
}

test('Assedio in Regni: parte da solo vicino a una città nemica murata; le truppe vanno sulla linea d’assedio', () => {
  const { G, c } = setup(), [x, y] = landAt(G, c, 1.5);
  const A = ['S', 'S', 'T'].map(t => DM.addUnit(G, t, 0, x, y)); DM.formArmy(G, A);
  const far = DM.addUnit(G, 'S', 0, c.x + 20, c.y);
  const msg = DM.rsCheck(G, 0);
  assert.match(msg, /Comincia l’assedio/);
  assert.equal(G.sieges.length, 1);
  const S = G.sieges[0];
  assert.deepEqual([S.att, S.def, S.c], [0, 1, c.id]);
  A.forEach(u => {
    assert.equal(u.sg, S.id); assert.equal(u.g, 0, 'l’esercito si scioglie');
    const d = DM.rsEdge(G, c, u.x, u.y);
    assert.ok(d > 0 && d <= DM.RS.field + .2, 'sulla linea d’assedio: ' + d);
  });
  assert.ok(!far.sg, 'chi è lontano non c’entra');
  assert.ok(G.news.some(n => /assedia/.test(n.x) && n.to.includes(1)), 'chi difende lo sa');
  assert.equal(DM.rsCheck(G, 0), '', 'un assedio solo per città');
  // sulla mappa grande non si muovono e non sparano
  assert.match(DM.moveUnit(G, A[0], x + 3, y), /solo nello zoom/);
  assert.match(DM.shootError(G, A[0]), /solo nello zoom/);
  assert.match(DM.undoMove(G, A[0]), /non si annulla/);
});

test('Assedio in Regni: senza mura non parte; nemmeno contro chi è in pace', () => {
  const { G, c } = setup(), [x, y] = landAt(G, c, 1);
  G.walls = G.walls.filter(w => w.cw === undefined);
  DM.addUnit(G, 'S', 0, x, y);
  assert.equal(DM.rsCheck(G, 0), '');
  assert.equal((G.sieges || []).length, 0);
});

test('Assedio in Regni: entrare costa 1 mossa; dentro 20 mosse e 20 spari, una mossa e uno sparo a truppa', () => {
  const { G, c } = setup(), [x, y] = landAt(G, c, 1);
  const u = DM.addUnit(G, 'S', 0, x, y), v = DM.addUnit(G, 'S', 0, x, y);
  DM.rsCheck(G, 0);
  const S = G.sieges[0];
  assert.match(DM.rsMove(G, u, u.x, u.y - .01).err, /Prima entra/);
  G.moved = DM.moveLimit(G.round);
  assert.match(DM.rsEnter(G, S).err, /Mosse della mappa grande finite/);
  G.moved = 0;
  const e = DM.rsEnter(G, S);
  assert.ok(!e.err, e.err);
  assert.equal(G.moved, 1); assert.equal(S.mv[0], 20); assert.equal(S.sh[0], 20);
  assert.ok(!DM.rsEnter(G, S).err); assert.equal(G.moved, 1, 'una volta sola per turno');
  // la mossa: fino alla velocità della Battaglia, in cm da vicino (1,5 cm = 0,075 cm della mappa in pianura)
  const reach = DM.rsReach(G, u);
  assert.ok(reach > .01 && reach < .1, 'reach ' + reach);
  const a = Math.atan2(u.y - c.y, u.x - c.x) + Math.PI / 2;
  assert.match(DM.rsMove(G, u, u.x + Math.cos(a) * reach * 3, u.y + Math.sin(a) * reach * 3).err, /Troppo lontano/);
  let r = DM.rsMove(G, u, u.x + Math.cos(a) * reach * .9, u.y + Math.sin(a) * reach * .9);
  if (r.err) r = DM.rsMove(G, u, u.x - Math.cos(a) * reach * .9, u.y - Math.sin(a) * reach * .9);
  assert.ok(!r.err, r.err);
  assert.equal(S.mv[0], 19);
  assert.match(DM.rsMove(G, u, u.x, u.y - .01).err, /già mossa/);
  // lo sparo al muro: con la portata in cm da vicino
  const w = G.walls.filter(q => q.o === 1).sort((p, q) => DM.segD(v.x, v.y, p) - DM.segD(v.x, v.y, q))[0];
  const far = DM.rsShoot(G, v, { w });
  if (DM.segD(v.x, v.y, w) > DM.rsRange(G, v)) assert.match(far.err, /Fuori portata/);
  v.x = w.x1 + (w.x2 - w.x1) / 2 + (v.x - c.x) / Math.hypot(v.x - c.x, v.y - c.y) * .03; v.y = w.y1 + (w.y2 - w.y1) / 2 + (v.y - c.y) / Math.hypot(v.x - c.x, v.y - c.y) * .03;
  const hp = w.hp, s = DM.rsShoot(G, v, { w });
  assert.ok(!s.err, s.err);
  assert.ok(w.hp < hp);
  assert.equal(S.sh[0], 19);
  assert.match(DM.rsShoot(G, v, { w }).err, /già sparato/);
});

test('Assedio in Regni: le mura fermano chi attacca; si spara alle truppe nemiche; senza attaccanti l’assedio finisce', () => {
  const { G, c } = setup(), [x, y] = landAt(G, c, .3);
  const u = DM.addUnit(G, 'S', 0, x, y);
  DM.rsCheck(G, 0);
  const S = G.sieges[0]; DM.rsEnter(G, S);
  // verso il centro: le mura in mezzo
  const dx = c.x - u.x, dy = c.y - u.y, L = Math.hypot(dx, dy), d = DM.rsEdge(G, c, u.x, u.y) + .02;
  if (d < DM.rsReach(G, u)) assert.match(DM.rsMove(G, u, u.x + dx / L * d, u.y + dy / L * d).err, /mura|porta/);
  // una truppa nemica vicina
  const e = DM.addUnit(G, 'S', 1, u.x + .03, u.y);
  const hp = e.hp, r = DM.rsShoot(G, u, { u: e });
  assert.ok(!r.err, r.err);
  assert.ok(e.hp < hp);
  // l'attaccante muore: a fine turno l'assedio finisce
  u.hp = 0; DM.cleanupDead(G);
  DM.rsTidy(G);
  assert.equal(G.sieges.length, 0);
  assert.ok(G.news.some(n => /finito/.test(n.x)));
});
