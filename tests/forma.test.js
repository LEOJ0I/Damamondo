// 🧪 👑 Regni: la forma della città (js/forma.js): dalla lista, disegnata a mano, sul mare, e le mura vecchie.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

const regni = () => { const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = 13; DM.foodInit(G); return G; };
const capOf = (G, o) => G.sites.find(s => s.o === o && s.k === 'cap');
const A0 = Math.PI * .44 * .44;
const line = (a, b, n) => Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
const poly = (V, n) => [].concat(...V.map((v, i) => line(v, V[(i + 1) % V.length], n)));
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - .5; };
const wobble = (P, j) => P.map(p => [p[0] + rnd() * j, p[1] + rnd() * j]);
const clearFarms = G => { G.fields = (G.fields || []).filter(f => DM.FIELD[f.k].city); };

test('Forma: all’inizio la città è un cerchio; un quadrato dalla lista ha lo stesso spazio; la prima volta è gratis, poi 30.000', () => {
  const G = regni(), cap = capOf(G, 0);
  clearFarms(G); cap.inv.mon = 1e6;
  const a0 = DM.polyArea(DM.cityPoly(G, cap));
  assert.ok(Math.abs(a0 / A0 - 1) < .01);
  const m0 = cap.inv.mon, r = DM.setShape(G, cap, { n: 'quadrato', a: 0 });
  assert.ok(!r.err, r.err);
  assert.equal(cap.inv.mon, m0, 'la prima volta è gratis');
  const P = DM.cityPoly(G, cap);
  assert.equal(P.length, 4);
  assert.ok(Math.abs(DM.polyArea(P) / A0 - 1) < .01, 'stesso spazio');
  // un angolo del quadrato è fuori dal cerchio di prima, ma dentro la città
  const far = P[0];
  assert.ok(Math.hypot(far[0] - cap.x, far[1] - cap.y) > .44);
  assert.ok(DM.inCity(G, cap, cap.x + (far[0] - cap.x) * .95, cap.y + (far[1] - cap.y) * .95));
  assert.match(DM.setShape(G, cap, { n: 'quadrato', a: 0 }).err, /già così/);
  const r2 = DM.setShape(G, cap, { n: 'esagono', a: .3 });
  assert.ok(!r2.err, r2.err);
  assert.equal(cap.inv.mon, m0 - 30000);
  // l'Ampliamento allarga anche la forma (+25% per lato)
  Object.assign(cap.inv.mat, { diamanti: 500, platino: 500 });
  DM.amplia(G, cap);
  assert.ok(Math.abs(DM.polyArea(DM.cityPoly(G, cap)) / A0 - 1.5625) < .02);
  assert.equal(DM.cityPoly(G, cap).length, 6);
});

test('Forma: non si cambia se un edificio della città resterebbe fuori; i Quartieri invece si spostano da soli', () => {
  const G = regni(), cap = capOf(G, 0);
  clearFarms(G); cap.inv.mon = 1e6;
  const q0 = G.fields.filter(f => f.k === 'quart').length;
  G.fields = G.fields.filter(f => f.k !== 'quart' || f.x < cap.x - .05);   // posto per la Dispensa a destra
  // una Dispensa vicino al bordo a destra: il rettangolo in piedi la lascia fuori
  let at = null;
  for (let x = cap.x + .38; x > cap.x + .2 && !at; x -= .01) if (!DM.fieldCheck(G, 'granaio', x, cap.y, 0).err) at = x;
  assert.ok(at);
  assert.ok(!DM.placeField(G, 'granaio', at, cap.y, 0).err);
  assert.match(DM.shapeCheck(G, cap, { n: 'rettangolo', a: Math.PI / 2 }).err, /La Dispensa resterebbe fuori/);
  assert.ok(!DM.shapeCheck(G, cap, { n: 'rettangolo', a: 0 }).err);
  // con il rettangolo sdraiato i Quartieri in alto e in basso escono: si spostano da soli
  const r = DM.setShape(G, cap, { n: 'rettangolo', a: 0 });
  assert.ok(!r.err, r.err);
  assert.ok(G.fields.filter(f => f.c === cap.id).every(f => !DM.fieldCheck(G, f.k, f.x, f.y, f.a, f).err));
  assert.ok(q0 >= G.fields.filter(f => f.k === 'quart').length);
});

test('Forma: sul mare conta solo la terra (la città si allarga sulla terra)', () => {
  const G = regni();
  // una Città sulla costa (il mare è a destra di x = 52)
  const c = DM.addSite(G, 0, 'citta', 51.85, 22);
  const P = DM.cityPoly(G, c), A = Math.PI * .32 * .32;
  assert.ok(DM.polyArea(P) > A * 1.3, 'il confine è più grande');
  assert.ok(Math.abs(DM.landArea(G, P) / A - 1) < .08, 'ma sulla terra lo spazio è quello giusto');
});

test('Disegno: il quadrato tremolante diventa un quadrato; il cerchio un cerchio; la curva resta curva', () => {
  const G = regni(), cap = capOf(G, 0), c = [cap.x, cap.y], h = .39;
  const q = DM.cleanShape(G, cap, wobble(poly([[c[0] - h, c[1] - h], [c[0] + h, c[1] - h], [c[0] + h, c[1] + h], [c[0] - h, c[1] + h]], 30), .012));
  assert.equal(q.err, undefined); assert.equal(q.snap, 'quadrato'); assert.equal(q.pts.length, 4); assert.equal(q.sides, 4);
  const o = DM.cleanShape(G, cap, wobble(Array.from({ length: 120 }, (_, i) => [c[0] + Math.cos(i / 120 * 6.283) * .44, c[1] + Math.sin(i / 120 * 6.283) * .44]), .015));
  assert.equal(o.snap, 'cerchio'); assert.equal(o.sides, 1);
  // una «D»: un lato dritto e uno curvo
  const D = DM.cleanShape(G, cap, wobble([].concat(line([c[0] - .3, c[1] - .5], [c[0] - .3, c[1] + .5], 40), Array.from({ length: 60 }, (_, i) => { const a = Math.PI / 2 - i / 60 * Math.PI; return [c[0] - .3 + Math.cos(a) * .5, c[1] + Math.sin(a) * .5]; })), .01));
  assert.equal(D.sides, 2);
  assert.ok(D.pts.length > 20, 'la curva ha tanti punti (liscia)');
});

test('Disegno: un 8, troppi lati, troppo stretta, senza la piazza: si ridisegna', () => {
  const G = regni(), cap = capOf(G, 0), c = [cap.x, cap.y];
  assert.match(DM.cleanShape(G, cap, Array.from({ length: 60 }, (_, i) => [c[0] + Math.sin(i / 60 * 6.283) * .5, c[1] + Math.sin(i / 60 * 12.566) * .3])).err, /incrociano/);
  // una stella con 24 punte = 48 lati
  const star = [].concat(...Array.from({ length: 48 }, (_, i) => { const r = i % 2 ? .3 : .5, a = i / 48 * 6.283, b = (i + 1) / 48 * 6.283, r2 = i % 2 ? .5 : .3; return line([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], [c[0] + Math.cos(b) * r2, c[1] + Math.sin(b) * r2], 6); }));
  assert.match(DM.cleanShape(G, cap, star).err, /Troppi lati|stretta/);
  assert.match(DM.cleanShape(G, cap, poly([[c[0] + .3, c[1] - .3], [c[0] + .8, c[1] - .3], [c[0] + .8, c[1] + .3], [c[0] + .3, c[1] + .3]], 20)).err, /piazza/);
});

test('Disegno: fino al 110% va bene; più grande si rimpicciolisce; più piccola si tiene e lo spazio che avanza non si perde', () => {
  const G = regni(), cap = capOf(G, 0), c = [cap.x, cap.y];
  clearFarms(G); cap.inv.mon = 1e6; Object.assign(cap.inv.mat, { diamanti: 500, platino: 500 });
  const sq = h => poly([[c[0] - h, c[1] - h * .8], [c[0] + h, c[1] - h * .8], [c[0] + h * .9, c[1] + h], [c[0] - h, c[1] + h * .9]], 30);
  const big = DM.cleanShape(G, cap, sq(.6));
  assert.ok(big.pct > 110);
  const sm = DM.shrinkShape(G, cap, big);
  assert.ok(sm.pct <= 110 && sm.pct >= 104, String(sm.pct));
  const small = DM.cleanShape(G, cap, sq(.34));
  assert.ok(small.pct < 100 && small.pct > 60, String(small.pct));
  const sh = DM.drawnShape(G, cap, small);
  assert.match(DM.setShape(G, cap, sh).err, /non c’è posto per tutti i Quartieri/);
  G.fields = G.fields.filter(f => f.k !== 'quart').concat(G.fields.filter(f => f.k === 'quart').slice(0, 3));
  assert.equal(sh.n, 'disegno');
  assert.ok(sh.f < 1);
  assert.ok(!DM.setShape(G, cap, sh).err);
  const A1 = DM.landArea(G, DM.cityPoly(G, cap));
  assert.ok(Math.abs(A1 / A0 - small.pct / 100) < .05);
  // l'Ampliamento aggiunge il 25% giusto: lo spazio che mancava resta uguale (non si perde di più)
  DM.amplia(G, cap);
  const A2 = DM.landArea(G, DM.cityPoly(G, cap));
  assert.ok(Math.abs((A2 - A1) / A0 - .5625) < .05, String((A2 - A1) / A0));
  // troppo grande non si salva
  assert.match(DM.setShape(G, cap, Object.assign({}, DM.drawnShape(G, cap, big))).err, /non va bene/);
});

test('Mura: sul quadrato i pezzi seguono i lati (si spezzano negli angoli); con la forma nuova le mura vecchie restano', () => {
  const G = regni(), cap = capOf(G, 0);
  clearFarms(G); cap.inv.mon = 1e6;
  DM.setShape(G, cap, { n: 'quadrato', a: 0 });
  const P = DM.cityPoly(G, cap), S = DM.ringSlots(G, cap);
  S.forEach(q => { assert.ok(P.some((a, i) => { const b = P[(i + 1) % 4]; return DM.segD(q[0], q[1], { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }) < 1e-3 && DM.segD(q[2], q[3], { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }) < 1e-3; })); });
  assert.ok(!DM.buildCityRing(G, cap).err);
  assert.ok(DM.cityWalled(G, cap));
  const n = DM.cityWalls(G, cap).length;
  assert.ok(!DM.setShape(G, cap, { n: 'cerchio', a: 0 }).err);
  assert.equal(DM.cityWalls(G, cap).length, n, 'le mura vecchie restano');
  assert.equal(cap.old.length, 1);
  assert.equal(DM.cityWalled(G, cap), false);
});

test('Forma: i campi collegati seguono il confine nuovo della città (non il cerchio di prima), e il gioco avvisa di quelli rimasti fuori', () => {
  const G = regni(), cap = capOf(G, 0); clearFarms(G); cap.inv.mon = 1e6; G.roads = [];
  const F = DM.FIELD.campo, at = (x, y) => ({ k: 'campo', o: 0, x: cap.x + x, y: cap.y + y, a: 0, w: F.w, h: F.h });
  // rotonda: collegato fino a 0,46 + 0,3 cm dal centro, come prima
  for (const d of [.5, .7, .755]) assert.ok(DM.fieldLinked(G, at(d + F.w / 2, 0)), 'cerchio ' + d);
  assert.ok(!DM.fieldLinked(G, at(.775 + F.w / 2, 0)));
  const old = Object.assign(at(0, .6), { id: 900, f: 'grano' }); G.fields.push(old); assert.ok(DM.fieldLinked(G, old));
  // una città lunga e stretta
  const r = DM.setShape(G, cap, { n: 'rettangolo', a: 0 }); assert.ok(!r.err, r.err);
  const P = DM.cityPoly(G, cap), x1 = Math.max(...P.map(p => p[0])) - cap.x, y1 = Math.max(...P.map(p => p[1])) - cap.y;
  assert.ok(x1 > .5 && y1 < .44, x1 + ' ' + y1);
  assert.ok(DM.fieldLinked(G, at(x1 + .3 + F.w / 2, 0)), 'fuori dal lato corto, ma vicino al confine nuovo');
  assert.ok(DM.fieldLinked(G, at(x1 - .15, 0)), 'dentro la città');
  assert.ok(!DM.fieldLinked(G, at(0, y1 + .34 + F.h / 2)), 'lontano dal lato lungo, anche se era nel cerchio di prima');
  assert.equal(/non è più collegato/.test(r.msg), !DM.fieldLinked(G, old), r.msg);
  // il disegno della zona usa lo stesso confine
  const Z = DM.fieldZone(G, 0); assert.ok(Z.polys.includes(P)); assert.ok(!Z.sites.some(q => q[0] === cap.x && q[1] === cap.y));
});

test('Municipio spostato: dove stava la piazza (e l’Aeroporto) si può mettere un campo, collegato', () => {
  const G = regni(), cap = capOf(G, 0); G.fields = []; cap.inv.mon = 1e6;
  assert.ok(G.sites.some(s => s.par === cap.id && s.k === 'aer'), 'la Capitale ha l’Aeroporto');
  assert.match(DM.fieldCheck(G, 'campo', cap.x, cap.y, 0).err, /piazza/);
  const r = DM.moveHall(G, cap, cap.x - .28, cap.y); assert.ok(!r.err, r.err);
  const c = DM.fieldCheck(G, 'campo', cap.x + .05, cap.y, 0);
  assert.ok(!c.err, c.err); assert.ok(c.linked);
  assert.match(DM.fieldCheck(G, 'campo', cap.x - .28, cap.y, 0).err, /piazza/);
});
