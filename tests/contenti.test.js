// 👑 Regni: 😀 la contentezza delle classi sociali (js/contenti.js).
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

const regni = () => { const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = 25; DM.foodInit(G); return G; };
const T = (G, s) => Object.fromEntries(Object.entries(DM.ctTargets(G, s)).map(([k, v]) => [k, v.t]));

test('Contentezza: 5 classi a 60, il livello giusto e le barre che si muovono di 5 a giro (10 con la fame)', () => {
  const G = regni(), s = DM.capitalOf(G, 0);
  assert.deepEqual(DM.ctInfo(G, s).map(c => c.v), [60, 60, 60, 60, 60]);
  assert.deepEqual(T(G, s), { c: 66, l: 60, m: 60, g: 50, n: 80 });   // (i Nobili: +10 la Capitale, +10 la Monarchia)
  DM.ctTurn(G, 0);
  assert.deepEqual(s.ct, { c: 65, l: 60, m: 60, g: 55, n: 65 });
  DM.ctTurn(G, 0); DM.ctTurn(G, 0);
  assert.deepEqual(s.ct, { c: 66, l: 60, m: 60, g: 50, n: 75 });
  s.fame = 1;
  assert.equal(T(G, s).c, 26, 'la fame: −40 ai Contadini (e niente scorta)');
  DM.ctTurn(G, 0);
  assert.equal(s.ct.c, 56, 'con la fame si scende di 10');
  assert.equal(DM.ctFace(70), '😀'); assert.equal(DM.ctFace(45), '😐'); assert.equal(DM.ctFace(20), '😠');
});

test('Contentezza: guerra e pace, vittorie e perdite, città conquistata e persa', () => {
  const G = regni(), s = DM.capitalOf(G, 0), s1 = DM.capitalOf(G, 1);
  DM.ctTurn(G, 0);
  const q = G.players[0].ct;
  q.b = 25; q.w0 = 10;   // si combatte da 15 giri
  assert.equal(T(G, s).m, 35, 'guerra lunga: niente pace e −15');
  q.log = [[24, 1, 3]];
  assert.equal(T(G, s).g, 35, 'più truppe perse che distrutte');
  q.win = 24; q.log = [[24, 3, 1]];
  assert.equal(T(G, s).g, 60, 'una vittoria');
  // una città che cambia padrone
  DM.ctTurn(G, 1);
  s1.o = 0; DM.ctTurn(G, 0);
  assert.equal(s1.ctConq, 25);
  assert.ok(Object.values(s1.ct).every(v => v <= 35), 'la città conquistata parte bassa');
  assert.equal(G.players[0].ct.take, 25); assert.equal(G.players[1].ct.lost, 25);
  assert.equal(T(G, s).n, 90, 'il regno si allarga: +10 ai Nobili');
});

test('Contentezza: gli effetti (😠 sotto 30, sopra 80 il premio del 10%), e fuori da Regni niente', () => {
  const G = regni(), s = DM.capitalOf(G, 0);
  DM.ctTurn(G, 0);
  const set = v => { Object.keys(s.ct).forEach(k => { s.ct[k] = v; }); };
  set(20);
  assert.equal(DM.ctMul(G, s, 'c'), .75); assert.equal(DM.ctMul(G, s, 'l'), .5); assert.equal(DM.ctMul(G, s, 'm'), .75);
  assert.equal(DM.ctMul(G, s, 'g'), .9); assert.equal(DM.ctMul(G, s, 'n'), .85);
  const base = DM.incomeMul(G, Object.assign({}, s, { ct: undefined }));
  assert.equal(Math.round(DM.incomeMul(G, s) * 1000), Math.round(base * .85 * 1000), 'i Nobili: −15% di soldi');
  set(85);
  assert.equal(DM.ctMul(G, s, 'n'), 1.1);
  s.ct.n = 75; assert.equal(DM.ctMul(G, s, 'n'), 1, 'tra 60 e 80: 😀 ma niente premio'); s.ct.n = 85;
  // il Mercato vende al 110%
  G.fields.push({ id: 999, o: 0, k: 'mercato', x: s.x, y: s.y, c: s.id });
  s.cibo = 500;
  const r = DM.sellFood(G, s, 10);
  assert.equal(r.m, 550);
  assert.equal(DM.FOOD.sell, 50, 'il prezzo torna normale');
  // le truppe che nascono vicino alla città
  set(20);
  G.players[0].res.S = 1;
  assert.match(DM.deploy(G, 'S', s.x + .5, s.y), /schierat/);
  const u = G.units[G.units.length - 1];
  assert.equal(u.ctg, .9); assert.equal(u.ctu, 31);
  s.inv.mon = 1e6; ['rame', 'piombo'].forEach(m => { s.inv.mat[m] = 1e5; }); const n0 = G.units.length; DM.buy(G, s, 'S');
  assert.equal(G.units.length, n0 + 1); assert.equal(G.units[n0].ctg, .9, 'comprata: nasce subito, ma conta lo stesso');
  assert.equal(DM.hitMul(G, u, u), .9);
  G.round = 32; assert.equal(DM.hitMul(G, u, u), 1, 'dopo 6 giri passa');
  G.regni = 0;
  assert.equal(DM.ctMul(G, s, 'c'), 1, 'fuori da Regni niente');
  assert.equal(DM.ctInfo(G, s), null);
});

test('Rabbia, 🔒 Carcere e ⚖️ Patibolo (uno per città)', () => {
  const G = regni(), s = DM.capitalOf(G, 0);
  DM.ctTurn(G, 0);
  Object.keys(s.ct).forEach(k => { s.ct[k] = 20; });
  assert.equal(DM.ctAnger(G, s).v, 80); assert.equal(DM.ctAnger(G, s).red, true);
  assert.equal(DM.FIELD.carcere.m, 10000); assert.equal(DM.FIELD.carcere.max, 1);
  assert.equal(DM.FIELD.patibolo.m, 5000); assert.equal(DM.FIELD.patibolo.max, 1);
  G.fields.push({ id: 991, o: 0, k: 'carcere', x: s.x, y: s.y, a: 0, c: s.id });
  assert.equal(DM.ctAnger(G, s).v, 65, 'il Carcere: −15');
  assert.equal(DM.justiceReady(G, s), false, 'senza Patibolo niente Giustizia');
  G.fields.push({ id: 992, o: 0, k: 'patibolo', x: s.x, y: s.y, a: 0, c: s.id });
  assert.equal(DM.justiceReady(G, s), true);
  const t0 = DM.ctTargets(G, s);
  assert.match(DM.justice(G, s).msg, /Giustizia/);
  assert.equal(DM.ctAnger(G, s).v, 40, 'la Giustizia: −25');
  const t1 = DM.ctTargets(G, s);
  assert.equal(t1.m.t - t0.m.t, 10); assert.equal(t1.n.t - t0.n.t, 10); assert.equal(t1.c.t - t0.c.t, -10); assert.equal(t1.l.t - t0.l.t, -10);
  assert.match(DM.justice(G, s).err, /giro 33/);
  G.round = 33;
  assert.equal(DM.justiceReady(G, s), true, 'dopo 8 giri si rifà');
  assert.equal(DM.ctAnger(G, s).v, 65);
});

test('📜 Leggi: al massimo 3, in vigore il giro dopo, rimesse dopo 6 giri; contenti e scontenti', () => {
  const G = regni(), s = DM.capitalOf(G, 0);
  DM.ctTurn(G, 0);
  const t0 = T(G, s);
  assert.match(DM.lawToggle(G, 'priv').msg, /giro 26/);
  assert.equal(DM.lawOn(G, 0, 'priv'), false, 'non ancora');
  G.round = 26;
  assert.equal(DM.lawOn(G, 0, 'priv'), true);
  const t1 = T(G, s);
  assert.equal(t1.n - t0.n, 10); assert.equal(t1.c - t0.c, -10); assert.equal(t1.l - t0.l, -10);
  DM.lawToggle(G, 'tasse'); DM.lawToggle(G, 'leva');
  assert.match(DM.lawToggle(G, 'raz').err, /Al massimo 3/);
  G.round = 27;
  assert.equal(T(G, s).m, t1.m - 15, 'Tasse alte: −15 ai Mercanti');
  assert.match(DM.lawToggle(G, 'tasse').msg, /giro 33/);
  assert.match(DM.lawToggle(G, 'tasse').err, /giro 33/);
  assert.equal(DM.lawToggle(G, 'raz').msg !== undefined, true, 'tolta una, se ne mette un’altra');
});

test('📜 Leggi: gli effetti', () => {
  const G = regni(), s = DM.capitalOf(G, 0), on = k => { DM.lawsOf(G, 0).on[k] = 1; }, off = k => { delete DM.lawsOf(G, 0).on[k]; };
  DM.ctTurn(G, 0);
  Object.keys(s.ct).forEach(k => { s.ct[k] = 50; });
  const m0 = DM.costOf(G, 'S')[0].m, inc0 = DM.incomeMul(G, s), bank = DM.bankPrice(G, 'rame'), need0 = DM.foodInfo(G, s).need;
  on('leva'); assert.equal(DM.costOf(G, 'S')[0].m, Math.round(m0 * .8)); assert.equal(DM.costOf(G, 'T')[0].m, DM.COST.T[0].m, 'solo a piedi'); off('leva');
  on('tasse'); assert.equal(Math.round(DM.incomeMul(G, s) * 1000), Math.round(inc0 * 1250)); off('tasse');
  on('priv'); assert.equal(Math.round(DM.incomeMul(G, s) * 1000), Math.round(inc0 * 900)); off('priv');
  on('comm'); assert.equal(DM.bankPrice(G, 'rame'), Math.round(bank * 1.2)); off('comm');
  on('raz'); assert.equal(Math.round(DM.foodInfo(G, s).need * 100), Math.round(need0 * 75)); off('raz');
  on('lavori');
  assert.equal(DM.fieldPrice(G, 'carcere', s), 7500);
  s.inv.mon = 1000; DM.endTurn(G); DM.endTurn(G);
  assert.ok(s.inv.mon <= 500, 'i Lavori pubblici costano 500 a giro');
  G.regni = 0; assert.equal(DM.lawOn(G, 0, 'lavori'), false, 'fuori da Regni niente');
});
