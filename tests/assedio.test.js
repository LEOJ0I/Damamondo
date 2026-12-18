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

// ---- seconda parte: gli edifici, le rovine, il Municipio, le città abbandonate, le bombe ----
function cityField(G, c, k) {   // mette un edificio della città k nella città c (di c.o)
  const p0 = G.p; G.p = c.o;
  const hl = DM.hallOf(c);
  for (let r = .15; r < DM.cityR(c, G); r += .03) for (let i = 0; i < 24; i++) {
    const a = i / 24 * 6.283, x = hl[0] + Math.cos(a) * r, y = hl[1] + Math.sin(a) * r;
    if (!DM.fieldCheck(G, k, x, y, 0).err) { const q = DM.placeField(G, k, x, y, 0); G.p = p0; assert.ok(q.f, q.err); return q.f; }
  }
  G.p = p0; assert.fail('niente posto per ' + k);
}
test('Assedio in Regni: gli edifici hanno metà prezzo di vita; distrutti restano rovine (ricostruire a metà prezzo)', () => {
  const { G, c } = setup();
  const f = cityField(G, c, 'pozzo');
  assert.equal(DM.fieldMax(f), 2500);
  G.p = 0;
  assert.match(DM.hitField(G, f, 1000), /1\.500/);
  const m = DM.hitField(G, f, 2000);
  assert.match(m, /rovina/);
  assert.ok(!G.fields.includes(f) && G.ruins.includes(f), 'non funziona più');
  assert.ok(!DM.cityHas(G, c, 'pozzo'));
  G.p = 1;
  assert.match(DM.fieldCheck(G, 'pozzo', f.x, f.y, 0).err, /rovina/);
  const m0 = c.inv.mon, r = DM.rebuildRuin(G, f);
  assert.ok(r.msg, r.err);
  assert.equal(m0 - c.inv.mon, 2500);
  assert.ok(G.fields.includes(f) && DM.fieldHp(f) === 2500);
});
test('Assedio in Regni: il Quartiere distrutto uccide la sua gente (fino a 1.000)', () => {
  const { G, c } = setup();
  const qs = G.fields.filter(f => f.c === c.id && f.k === 'quart');
  assert.ok(qs.length);
  c.pop = DM.popLimit(G, c);
  const p0 = c.pop, lim0 = DM.popLimit(G, c);
  G.p = 0;
  const m = DM.hitField(G, qs[0], 99999);
  assert.match(m, /morti/);
  assert.equal(p0 - c.pop, 1000);
  assert.equal(lim0 - DM.popLimit(G, c), 1000);
});
test('Assedio in Regni: Municipio distrutto → città abbandonata; tua solo con una truppa di terra entro 1 cm; Municipio nuovo', () => {
  const { G, c } = setup();
  const s = c;   // la Capitale: il Palazzo distrutto, la Capitale non è più lei
  G.p = 0;
  s.hp = 0;
  const msg = DM.destroySite(G, s);
  assert.ok(G.sites.includes(s), 'la città resta');
  assert.ok(s.ab && s.o === 1, 'abbandonata, ancora di 1 (nessuna truppa vicina): ' + msg);
  assert.equal(s.k, 'citta');
  assert.match(msg, /Palazzo/);
  assert.equal(DM.incomeMul(G, s), 0);
  assert.match(DM.buy(G, s, 'S') || '', /abbandonata/);
  G.p = 1; s.inv.mon = 1e5; s.inv.mat.argento = 300; s.inv.mat.ferro = 100;
  const r = DM.rebuildHall(G, s);
  assert.ok(r.msg, r.err);
  assert.ok(!s.ab && s.hp === DM.maxHp(s));
  assert.equal(s.inv.mat.argento, 50);
  // di nuovo, con una truppa di 0 vicina: diventa di 0
  const [x, y] = landAt(G, s, .5);
  DM.addUnit(G, 'S', 0, x, y);
  G.p = 0; s.hp = 0; DM.destroySite(G, s);
  assert.ok(s.ab && s.o === 0);
  assert.ok(G.fields.filter(f => f.c === s.id).every(f => f.o === 0));
});
test('Assedio in Regni: nello zoom si spara agli edifici e al Municipio', () => {
  const { G, c } = setup();
  const f = cityField(G, c, 'pozzo');
  G.p = 0;
  const [x, y] = landAt(G, c, 1);
  const u = DM.addUnit(G, 'S', 0, x, y);
  DM.rsCheck(G, 0);
  const S = G.sieges[0];
  assert.ok(S);
  DM.rsEnter(G, S);
  // mettiamo la truppa dentro la città, vicino all'edificio (le mura sono un'altra prova)
  u.x = f.x + .02; u.y = f.y + .02;
  const hp0 = DM.fieldHp(f), r = DM.rsShoot(G, u, { f });
  assert.ok(r.msg, r.err);
  assert.ok(DM.fieldHp(f) < hp0 || !G.fields.includes(f));
  const h = DM.hallOf(c); u.x = h[0] + .05; u.y = h[1]; u.zs = 0;
  const v0 = c.hp, r2 = DM.rsShoot(G, u, { s: c });
  assert.ok(r2.msg, r2.err);
  assert.ok(c.hp < v0);
});

// ---- terza parte: la piazza, la ritirata, i terzi ----
test('Assedio in Regni: chi tiene la piazza all’inizio del suo turno per 2 volte di fila prende la città', () => {
  const { G, c } = setup(), [x, y] = landAt(G, c, 1);
  const u = DM.addUnit(G, 'S', 0, x, y);
  DM.rsCheck(G, 0);
  const S = G.sieges[0];
  G.units = G.units.filter(v => !(v.o === 1 && Math.hypot(v.x - c.x, v.y - c.y) < 6));   // nessun difensore
  const h = DM.hallOf(c); u.x = h[0]; u.y = h[1];
  assert.ok(DM.rsPlazaHold(G, S, 0));
  assert.match(DM.rsPlaza(G, 0), /Tieni la piazza/);
  assert.equal(c.o, 1);
  assert.ok(G.news.some(n => /piazza/.test(n.x) && n.to.includes(1)));
  // un difensore entra nella piazza: si riparte da capo
  const d = DM.addUnit(G, 'S', 1, h[0] + .01, h[1]);
  DM.rsPlaza(G, 0); assert.equal(S.pz[0], 0);
  G.units = G.units.filter(v => v !== d);
  DM.rsPlaza(G, 0); assert.equal(c.o, 1);
  const m = DM.rsPlaza(G, 0);
  assert.match(m, /è tua/);
  assert.equal(c.o, 0); assert.equal(c.k, 'citta');
  assert.equal(G.sieges.length, 0, 'l’assedio è finito');
  assert.ok(!u.sg);
});
test('Assedio in Regni: ritirata; un terzo giocatore riceve l’avviso prima di entrare', () => {
  const G0 = setup(), { G, c } = G0;
  const [x, y] = landAt(G, c, 1);
  const u = DM.addUnit(G, 'S', 0, x, y);
  DM.rsCheck(G, 0);
  const S = G.sieges[0];
  // la ritirata
  const r = DM.rsRetreat(G, S);
  assert.ok(r.msg, r.err);
  assert.ok(!u.sg && u.rsNo === c.id);
  assert.equal(G.sieges.length, 0);
  assert.equal(DM.rsCheck(G, 0), '', 'non rientra da sola finché è nella zona');
  // di nuovo l'assedio, e un terzo (giocatore 2) che arriva
  delete u.rsNo; DM.rsCheck(G, 0);
  const S2 = G.sieges[0];
  assert.ok(S2);
  G.players[2] = G.players[2] || Object.assign({}, G.players[0], { out: false }); G.names[2] = G.names[2] || 'Terzo';
  const [fx, fy] = landAt(G, c, 6);
  const t = DM.addUnit(G, 'S', 2, fx, fy);
  G.p = 2; G.moved = 0;
  const [tx, ty] = landAt(G, c, 2);
  const m1 = DM.moveUnit(G, t, tx, ty);
  assert.match(m1, /Attenzione: stai entrando in un assedio/);
  assert.equal(t.x, fx, 'non si è mosso');
  DM.moveUnit(G, t, tx, ty);
  assert.ok((S2.th || []).includes(2));
});

test('Assedio in Regni: sulla torre sale una truppa che tira da lontano, con la gittata doppia; le tue mura ti fermano', () => {
  const { G, c } = setup(), [x, y] = landAt(G, c, 1);
  DM.addUnit(G, 'S', 0, x, y);
  DM.rsCheck(G, 0);
  const S = G.sieges[0];
  const w = DM.ringWalls(G, c).find(z => !z.gate);
  G.p = 1; c.inv.mon = 1e5;
  assert.ok(DM.cityWallTower(G, w).msg);
  const a = Math.atan2(w.y - c.y, w.x - c.x), d = DM.addUnit(G, 'S', 1, w.x - Math.cos(a) * .03, w.y - Math.sin(a) * .03);
  d.sg = S.id;
  assert.ok(!DM.rsEnter(G, S).err);
  const r0 = DM.rsRange(G, d);
  // le tue mura ti fermano (non è una Porta)
  assert.match(DM.rsMove(G, d, w.x + Math.cos(a) * .03, w.y + Math.sin(a) * .03).err, /Porte/);
  const r = DM.rsClimb(G, d);
  assert.ok(r.msg, r.err);
  assert.equal(d.tw, w.id);
  assert.equal(DM.rsRange(G, d), r0 * 2);
  // la torre crolla: si scende
  DM.breakWall(G, w);
  assert.ok(!d.tw);
});
