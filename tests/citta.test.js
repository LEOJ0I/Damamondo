// 🧪 👑 Regni: la seconda ondata della città (js/citta.js e js/regni.js): Quartieri, Dispense, Mercato a mano, Officina,
// Caserma, Ampliamento, Mura della città, Meccanico, riparazioni nel Porto e nell'Aeroporto, Campi dentro le città.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

const regni = () => { const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = 13; DM.foodInit(G); return G; };
const capOf = (G, o) => G.sites.find(s => s.o === o && s.k === 'cap');
const rich = s => { s.inv.mon = 1e6; Object.assign(s.inv.mat, { diamanti: 500, platino: 500, argento: 500, ferro: 5000 }); };
// un posto libero per k dentro la città
const spot = (G, s, k, skip) => {
  for (let r = .12; r < DM.cityR(s); r += .02) for (let i = 0; i < 36; i++) {
    const x = s.x + Math.cos(i / 36 * 6.283) * r, y = s.y + Math.sin(i / 36 * 6.283) * r;
    if (!DM.fieldCheck(G, k, x, y, 0, skip).err) return [x, y];
  }
  return null;
};
const put = (G, s, k) => { const p = spot(G, s, k); assert.ok(p, 'posto per ' + k); const r = DM.placeField(G, k, p[0], p[1], 0); assert.ok(!r.err, r.err); return r; };

test('Città: i Quartieri di partenza (8 nella Capitale) fanno il limite degli abitanti; un Quartiere nuovo costa 3.000 e dà +1.000', () => {
  const G = regni(), cap = capOf(G, 0);
  rich(cap);
  assert.equal(DM.cityCount(G, cap, 'quart') + (cap.qMiss || 0), 8);
  assert.equal(DM.popLimit(G, cap), 8000);
  // la città cresce fino al limite, poi si ferma (il cibo in più resta nella scorta)
  cap.pop = 7990; cap.cibo = 1e4; DM.foodTurn(G, 0);
  assert.equal(cap.pop, 8000);
  cap.cibo = 1e4; DM.foodTurn(G, 0);
  assert.equal(cap.pop, 8000);
  assert.equal(DM.foodInfo(G, cap).full, true);
  const m0 = cap.inv.mon, r = put(G, cap, 'quart');
  assert.equal(cap.inv.mon, m0 - 3000);
  assert.equal(DM.popLimit(G, cap), 9000);
  assert.match(r.msg, /Quartiere costruito/);
  // un Quartiere (anche di partenza) si sposta gratis, dentro la sua città
  const q = G.fields.find(f => f.k === 'quart' && f.base && f.c === cap.id), p = spot(G, cap, 'quart', q);
  const mv = DM.moveField(G, q, p[0], p[1], 0);
  assert.ok(!mv.err, mv.err);
  assert.equal(cap.inv.mon, m0 - 3000, 'spostare è gratis');
  assert.match(DM.moveField(G, q, capOf(G, 1).x, capOf(G, 1).y, 0).err, /tua Città|sua città/);
  // una Città ha 4 Quartieri di partenza
  const c = DM.addSite(G, 0, 'citta', 22, 26); DM.foodTurn(G, 0);
  assert.equal(DM.popLimit(G, c), 4000);
});

test('Città: Dispense senza limite (500 t in più ognuna); Pozzo e Mercato uno per città; Campi anche dentro la città', () => {
  const G = regni(), cap = capOf(G, 0);
  rich(cap);
  for (let i = 0; i < 5; i++) put(G, cap, 'granaio');   // anche la quinta: niente limite
  const I = DM.foodInfo(G, cap);
  assert.equal(I.disp, 5);
  assert.equal(Math.round(I.capT), Math.round(I.baseT + 5 * 500), 'la base più 500 t per Dispensa');
  assert.equal(Math.round(I.baseT), Math.round(cap.pop * .015 * I.keep), 'la base: 6 (o 8) giri di quello che mangia, in tonnellate');
  const p = spot(G, cap, 'pozzo');
  put(G, cap, 'pozzo');
  assert.match(DM.fieldCheck(G, 'pozzo', ...spot(G, cap, 'mercato'), 0).err, /già il suo Pozzo/);
  // un Campo dentro la città va bene, sulla piazza no
  const f = spot(G, cap, 'campo');
  assert.ok(f, 'c’è posto per un Campo in città');
  assert.ok(Math.hypot(f[0] - cap.x, f[1] - cap.y) < DM.cityR(cap));
  assert.ok(!DM.placeField(G, 'campo', f[0], f[1], 0).err);
  assert.match(DM.fieldCheck(G, 'campo', cap.x, cap.y, 0).err, /piazza/);
});

test('Città: Officina (fino a 3) ripara 500 a giro la città e fa lo sconto del 20%; Caserma una sola', () => {
  const G = regni(), cap = capOf(G, 0);
  rich(cap);
  const o1 = put(G, cap, 'officina');
  assert.equal(o1.f.k, 'officina');
  const m0 = cap.inv.mon; put(G, cap, 'quart');
  assert.equal(cap.inv.mon, m0 - 2400, 'Quartiere con lo sconto: 2.400');
  put(G, cap, 'officina'); put(G, cap, 'officina');
  assert.match(DM.fieldCheck(G, 'officina', ...spot(G, cap, 'pozzo'), 0).err, /già 3 Officine \(il massimo\)/);
  cap.hp = DM.maxHp(cap) - 5000;
  G.p = 1; DM.endTurn(G);   // ora tocca a 0
  assert.equal(G.p, 0);
  assert.equal(cap.hp, DM.maxHp(cap) - 5000 + 1500, '3 Officine = 1.500');
  put(G, cap, 'caserma');
  assert.match(DM.fieldCheck(G, 'caserma', ...spot(G, cap, 'pozzo'), 0).err, /già la sua Caserma \(una per città\)/);
});

test('Città: la Caserma fa riposare le truppe vicine (+10%) e si schiera fino a 1,5 cm', () => {
  const G = regni(), cap = capOf(G, 0);
  rich(cap);
  const c = DM.addSite(G, 0, 'citta', 22, 26); c.inv.mon = 1e5; DM.foodTurn(G, 0);
  DM.cur(G).res.S = 2;
  assert.match(DM.deploy(G, 'S', 23.4, 26), /Troppo lontano/);
  put(G, c, 'caserma');
  assert.match(DM.deploy(G, 'S', 23.4, 26), /schierat/);
  const t = DM.addUnit(G, 'T', 0, 22.5, 26), far = DM.addUnit(G, 'T', 0, 25, 26);
  t.hp = far.hp = 1000;
  G.p = 1; DM.endTurn(G);
  assert.equal(t.hp, 1000 + 350, 'il 10% di 3.500');
  assert.equal(far.hp, 1000, 'lontano no');
});

test('Città: l’Ampliamento (25.000, poi 30.000…) allarga la zona del 25% e dà 5.000 di vita', () => {
  const G = regni(), cap = capOf(G, 0);
  const R0 = DM.cityR(cap), hp0 = cap.hp, mx0 = DM.maxHp(cap);
  cap.inv.mon = 1e6;
  assert.match(DM.amplia(G, cap).err, /diamanti/, 'servono i materiali');
  rich(cap); const m0 = cap.inv.mon;
  const r = DM.amplia(G, cap);
  assert.ok(!r.err, r.err);
  assert.equal(cap.inv.mon, m0 - 25000);
  assert.ok(Math.abs(DM.cityR(cap) - R0 * 1.25) < 1e-9);
  assert.equal(cap.hp, hp0 + 5000); assert.equal(DM.maxHp(cap), mx0 + 5000);
  assert.equal(DM.ampCost(G, cap)[0].m, 30000);
  DM.amplia(G, cap);
  assert.ok(Math.abs(DM.cityR(cap) - R0 * 1.5) < 1e-9, 'nessun limite');
  G.p = 1; assert.match(DM.amplia(G, cap).err, /tua/);
});

test('Città: le Mura a pezzi (1.000 l’uno, 1.500 di vita); chiuso l’anello una Porta sulla strada; i nemici non passano; anello chiuso = murata', () => {
  const G = regni(), cap = capOf(G, 0);
  rich(cap);
  G.roads = [{ id: 1, o: 0, a: cap.id, b: -1, x1: cap.x, y1: cap.y, x2: cap.x + 3, y2: cap.y }];
  const R = DM.cityR(cap), sl = DM.wallSlotAt(G, cap.x + R, cap.y + .02);
  assert.ok(sl && sl.s === cap);
  const m0 = cap.inv.mon, r = DM.buildCityWall(G, cap, sl.i);
  assert.ok(!r.err, r.err);
  assert.equal(cap.inv.mon, m0 - 1000);
  assert.equal(r.w.hp, 1500);
  assert.ok(!r.w.gate, 'la Porta arriva solo con l’anello chiuso');
  assert.match(DM.buildCityWall(G, cap, sl.i).err, /c’è già/);
  assert.equal(DM.cityWalled(G, cap), false);
  const miss = DM.ringMissing(G, cap).length, m1 = cap.inv.mon;
  const ring = DM.buildCityRing(G, cap);
  assert.ok(!ring.err, ring.err);
  assert.equal(cap.inv.mon, m1 - miss * 1000);
  assert.equal(DM.cityWalled(G, cap), true);
  assert.match(ring.msg, /murata/);
  assert.match(ring.msg, /Porta è arrivata da sola/);
  const gs = DM.ringWalls(G, cap).filter(w => w.gate);
  assert.equal(gs.length, 1, 'una Porta sola');
  assert.equal(gs[0].ci, sl.i, 'sulla strada');
  assert.equal(gs[0].hp, 750);
  // i nemici non attraversano l'anello, le truppe di casa sì
  assert.ok(DM.wallBetween(G, 1, cap.x + R + .5, cap.y + .2, cap.x, cap.y + .05));
  assert.ok(!DM.wallBetween(G, 0, cap.x + R + .5, cap.y + .2, cap.x, cap.y + .05));
  // dopo l'Ampliamento le mura vecchie restano dove sono; il confine nuovo è più in là e va murato da capo
  const old = DM.cityWalls(G, cap).map(w => [w.x1, w.y1, w.x2, w.y2].join()), n0 = old.length;
  const am = DM.amplia(G, cap);
  assert.match(am.msg, /mura vecchie restano/);
  assert.deepEqual(DM.cityWalls(G, cap).map(w => [w.x1, w.y1, w.x2, w.y2].join()), old);
  assert.equal(cap.old.length, 1);
  assert.equal(DM.ringWalls(G, cap).length, 0);
  assert.equal(DM.cityWalled(G, cap), false);
  assert.ok(DM.cityWalls(G, cap).every(w => DM.inCity(G, cap, w.x, w.y)), 'le mura vecchie ora sono dentro la città');
  // si mura il confine nuovo: due anelli, il nemico deve romperne due (i Campi di partenza, ora sul confine, si tolgono)
  const blk = DM.ringMissing(G, cap).map(i => DM.cityWallError(G, cap, i)).filter(Boolean);
  assert.ok(blk.every(e => /Campo|Allevamento/.test(e)), blk.join());
  G.fields = G.fields.filter(f => DM.FIELD[f.k].city);
  assert.ok(!DM.buildCityRing(G, cap).err);
  assert.equal(DM.cityWalled(G, cap), true);
  assert.equal(DM.cityWalls(G, cap).length, n0 + DM.ringSlots(G, cap).length);
  // 🔨 abbattere è gratis; un buco nelle mura vecchie si può richiudere
  const w0 = DM.ringWalls(G, cap, 0)[3], m2 = cap.inv.mon;
  assert.match(DM.razeCityWall(G, w0).msg, /abbattut/);
  assert.equal(cap.inv.mon, m2);
  const sl2 = DM.wallSlotAt(G, w0.x, w0.y);
  assert.equal(sl2.rg, 0); assert.equal(sl2.w, null);
  assert.ok(!DM.buildCityWall(G, cap, sl2.i, sl2.rg).err);
  assert.equal(DM.ringMissing(G, cap, 0).length, 0);
  // chi conquista la città prende le mura; se la città sparisce, crollano
  cap.o = 1; DM.syncWalls(G);
  assert.ok(DM.cityWalls(G, cap).every(w => w.o === 1));
  G.sites = G.sites.filter(s => s !== cap); DM.syncWalls(G);
  assert.equal((G.walls || []).filter(w => w.cw === cap.id).length, 0);
});

test('Città: niente Campi a cavallo del giro delle mura; un Campo rimasto sul giro (dopo un Ampliamento) blocca quel pezzo di muro', () => {
  const G = regni(), cap = capOf(G, 0);
  rich(cap);
  const R = DM.cityR(cap);
  assert.match(DM.fieldCheck(G, 'campo', cap.x + R, cap.y + .3, 0).err, /giro delle mura/);
  const f = { id: 99, o: 0, k: 'campo', x: cap.x, y: cap.y + R, a: 0, f: 'grano' };
  G.fields.push(f);
  const sl = DM.wallSlotAt(G, cap.x + .01, cap.y + R);
  assert.match(DM.cityWallError(G, cap, sl.i), /un Campo/);
  const r = DM.buildCityRing(G, cap);
  assert.match(r.msg, /Ne mancano ancora/);
  assert.equal(DM.cityWalled(G, cap), false);
});

test('Meccanico: ripara 300 ai mezzi di terra, non ai Soldati; nel Porto e nell’Aeroporto navi e aerei si riparano del 10%', () => {
  const G = regni();
  const k = DM.addUnit(G, 'k', 0, 35, 25), t = DM.addUnit(G, 'T', 0, 35.5, 25), s = DM.addUnit(G, 'S', 0, 35, 25.5);
  t.hp = 1000; s.hp = 50;
  assert.match(DM.heal(G, k), /Cura/);
  assert.equal(t.hp, 1300); assert.equal(s.hp, 50);
  assert.equal(DM.COST.k[0].m, 8000);
  const porto = G.sites.find(z => z.o === 0 && z.k === 'porto') || DM.addSite(G, 0, 'porto', 52.2, 20);
  const n = DM.addUnit(G, 'N', 0, porto.x, porto.y), e = DM.addUnit(G, 'E', 0, 20, 20);
  DM.addSite(G, 0, 'aer', 20, 20);
  n.hp = 1000; e.hp = 1000;
  G.p = 1; DM.endTurn(G);
  assert.equal(n.hp, 1350, 'la Nave nel Porto: +350');
  assert.equal(e.hp, 1200, 'l’Elicottero nell’Aeroporto: +200');
});

test('Città: la Foresta di alghe ha il nome nuovo', () => {
  assert.equal(DM.SEA_NAME.pos, '🌿 Foresta di alghe');
});

test('Città: Porte gratis e Torri per 1.000 sui pezzi di mura; le mura fermano anche le tue truppe, che passano dalle Porte', () => {
  const G = regni(), cap = capOf(G, 0);
  rich(cap);
  G.roads = [];
  G.fields = G.fields.filter(f => DM.FIELD[f.k].city);
  G.units = G.units.filter(u => Math.hypot(u.x - cap.x, u.y - cap.y) > 4);
  assert.ok(!DM.buildCityRing(G, cap).err);
  const W = DM.ringWalls(G, cap);
  assert.equal(W.filter(w => w.gate).length, 1, 'una Porta da sola');
  const g0 = W.find(w => w.gate);
  // 🚪 una Porta in più, gratis; 🗼 una Torre per 1.000
  const w1 = W.find(w => !w.gate && Math.hypot(w.x - g0.x, w.y - g0.y) > .5), m0 = cap.inv.mon;
  assert.match(DM.cityWallGate(G, w1).msg, /Porta fatta/);
  assert.equal(cap.inv.mon, m0);
  assert.deepEqual([w1.hp, w1.mx], [750, 750]);
  assert.match(DM.cityWallPlain(G, w1).msg, /torna/);
  assert.deepEqual([w1.hp, w1.mx], [1500, 1500]);
  assert.match(DM.cityWallTower(G, w1).msg, /Torre fatta/);
  assert.equal(cap.inv.mon, m0 - 1000);
  assert.deepEqual([w1.hp, w1.mx], [3000, 3000]);
  assert.match(DM.cityWallGate(G, w1).err, /Torre/);
  // le mura fermano anche le tue truppe; dalla Porta si passa
  const out = (w, k) => { const a = Math.atan2(w.y - cap.y, w.x - cap.x); return [w.x + Math.cos(a) * k, w.y + Math.sin(a) * k]; };
  const [ix, iy] = out(w1, -.15), [ox, oy] = out(w1, .15);
  assert.ok(DM.wallBlocker(G, 0, ix, iy, ox, oy), 'il tuo muro ti ferma');
  const [gx, gy] = out(g0, -.15), [hx, hy] = out(g0, .15);
  assert.ok(!DM.wallBlocker(G, 0, gx, gy, hx, hy), 'dalla tua Porta passi');
  assert.ok(DM.wallBlocker(G, 1, gx, gy, hx, hy), 'il nemico no');
  // una truppa dentro che va fuori: passa da sola dalla Porta
  const u = DM.addUnit(G, 'S', 0, gx, gy);
  G.moved = 0;
  const [fx, fy] = out(g0, .8);
  const m = DM.moveUnit(G, u, fx, fy);
  assert.ok(DM.rsEdge(G, cap, u.x, u.y) > 0, 'è uscita: ' + DM.rsEdge(G, cap, u.x, u.y) + ' ' + m);
});
