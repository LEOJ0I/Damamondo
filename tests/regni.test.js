// 🧪 👑 Regni: Campi e Allevamenti (js/regni.js): dove si mettono, quanto costano, collegati o no, togliere, salvare.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

const regni = () => { const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; return G; };
const capOf = (G, o) => G.sites.find(s => s.o === o && s.k === 'cap');

test('Regni: un Campo vicino alla Capitale costa 2.000 soldi, è di grano ed è collegato', () => {
  const G = regni(), cap = capOf(G, 0), m0 = cap.inv.mon;
  const r = DM.placeField(G, 'campo', cap.x + .75, cap.y, 0);
  assert.ok(!r.err, r.err);
  assert.equal(r.f.f, 'grano');
  assert.equal(cap.inv.mon, m0 - 2000);
  assert.ok(DM.fieldLinked(G, r.f));
  assert.match(r.msg, /Campo di grano costruito/);
  // un Allevamento costa 3.000; vicino alla Capitale ci sono maiali e galline
  const a = DM.placeField(G, 'all', cap.x - .8, cap.y, 0);
  assert.ok(!a.err, a.err);
  assert.equal(a.f.f, 'maiali e galline');
  assert.equal(cap.inv.mon, m0 - 5000);
});

test('Regni: dove non si può (sulle case, sopra un altro campo, fuori dal territorio, troppo lontano = non collegato)', () => {
  const G = regni(), cap = capOf(G, 0);
  assert.match(DM.fieldCheck(G, 'campo', cap.x + .1, cap.y, 0).err, /piazza/);
  assert.ok(!DM.fieldCheck(G, 'campo', cap.x + .22, cap.y, 0).err, 'dentro la città, fuori dalla piazza (l’Aeroporto sta sul Palazzo)');
  DM.placeField(G, 'campo', cap.x + .75, cap.y, 0);
  assert.match(DM.fieldCheck(G, 'campo', cap.x + .8, cap.y + .02, 0).err, /C’è già un Campo/);
  assert.match(DM.fieldCheck(G, 'campo', 45, 20, 0).err, /territorio/);
  // lontano dalla Capitale e dalle strade: si può, ma non è collegato
  let far = null;
  for (let d = 1.1; d < 4 && !far; d += .1) { const c = DM.fieldCheck(G, 'campo', cap.x, cap.y + d, 0); if (!c.err && !c.linked) far = d; }
  assert.ok(far, 'c’è un posto nel territorio dove il campo non è collegato');
  // una strada vicina lo collega (entro 0,3 cm), una lontana no
  const near = DM.fieldCheck(G, 'campo', cap.x + .25, cap.y + far, 0);
  assert.ok(!near.err && !near.linked, 'prima della strada: ' + JSON.stringify(near));
  G.roads.push({ o: 0, a: cap.id, b: 999, x1: cap.x, y1: cap.y, x2: cap.x, y2: cap.y + far + 1 });
  assert.ok(DM.fieldCheck(G, 'campo', cap.x + .25, cap.y + far, 0).linked, 'a 0,175 cm dalla strada: collegato');
  assert.match(DM.fieldCheck(G, 'campo', cap.x + .05, cap.y + far, 0).err, /strada/, 'sopra la strada no');
  const fa = DM.fieldCheck(G, 'campo', cap.x + .45, cap.y + far, 0);
  assert.ok(fa.err || !fa.linked, 'a 0,375 cm: non collegato');
  // non è una partita Regni
  const H = testGame({ np: 2 }); H.p = 0;
  assert.match(DM.fieldCheck(H, 'campo', 16, 20, 0).err, /solo in Regni/);
});

test('Regni: i biomi (Tundra solo renne, niente su ghiaccio e acqua), i soldi che mancano, togliere, salvare', () => {
  const G = regni(), cap = capOf(G, 0);
  // nella Tundra (16-20, y<8) il campo no, l'allevamento sì (renne)
  DM.claim(G, 0, 17, 5); DM.claim(G, 0, 17, 4);
  assert.match(DM.fieldCheck(G, 'campo', 17, 5, 0).err, /Tundra/);
  const rn = DM.fieldCheck(G, 'all', 17, 5, 0);
  assert.ok(!rn.err, rn.err); assert.equal(rn.food[0], 'renne');
  // senza soldi
  G.sites.filter(s => s.o === 0).forEach(s => { s.inv.mon = 0; });
  assert.match(DM.placeField(G, 'campo', cap.x + .75, cap.y, 0).err, /Servono 2\.000 soldi/);
  cap.inv.mon = 5000;
  const f = DM.placeField(G, 'campo', cap.x + .75, cap.y, 0).f;
  assert.equal(DM.fieldAt(G, f.x + .02, f.y), f);
  // si salva e si riprende
  G.map.custom = false;   // (la mappa di prova non si salva: qui conta che i campi ci siano)
  const o = JSON.parse(DM.serialize(G));
  assert.deepEqual(o.fields, G.fields);
  assert.equal(o.regni, 1);
  // l'avversario non può toglierlo; tu sì
  G.p = 1; assert.match(DM.removeField(G, f), /Non è tuo/);
  G.p = 0; assert.match(DM.removeField(G, f), /tolto/);
  assert.equal(G.fields.length, 0);
});

test('Regni: niente Coltivazioni con le bacche e niente Concime (fuori da Regni sì)', () => {
  const G = regni(), cap = capOf(G, 0);
  cap.inv.mon = 1e6; cap.inv.mat.ferro = 1e4; cap.inv.mat.carbone = 100;
  assert.match(DM.buy(G, cap, 'col'), /In Regni non ci sono le Coltivazioni/);
  assert.ok(DM.banned(G, 'poz_concime'));
  const H = testGame({ np: 2 });
  assert.ok(!DM.banned(H, 'col'));
});

// ---- 🍞 il cibo e le stagioni ----
const play = G => { DM.foodInit(G); return G; };
test('Regni, calendario: si comincia a marzo dell’anno 1; 6 giri a stagione, l’inverno a dicembre', () => {
  const G = regni();
  assert.equal(DM.regniDate(G, 1).label, '🌸 Marzo, anno 1');
  assert.equal(DM.regniDate(G, 7).se, 'est');
  assert.equal(DM.regniDate(G, 13).se, 'aut');
  assert.equal(DM.regniDate(G, 19).label, '❄️ Dicembre, anno 1');
  assert.equal(DM.regniDate(G, 21).label, '❄️ Gennaio, anno 2');
  assert.equal(DM.regniDate(G, 25).se, 'pri');
});

test('Regni, cibo: la Capitale nasce con 6.000 abitanti, 8 giri di scorta e i Campi di base; mangia 90 t a giro', () => {
  const G = play(regni()), cap = capOf(G, 0);
  assert.equal(cap.pop, 6000);
  assert.equal(Math.round(cap.cibo), 720);
  const base = G.fields.filter(f => f.o === 0 && f.base);
  assert.equal(base.filter(f => f.k === 'campo').length, 2);
  assert.equal(base.filter(f => f.k === 'all').length, 1);
  assert.ok(base.every(f => DM.fieldLinked(G, f)), 'i Campi di base sono collegati');
  const I = DM.foodInfo(G, cap);
  assert.equal(I.giri, 8);
  assert.equal(I.need, 90);
  assert.equal(I.prod, 8 + 8 + 8, 'in primavera: 2 Campi da 8 t (si semina) e 1 Allevamento da 8 t (nascono i piccoli)');
  // un giro: 540 + 54 − 90 (e le truppe vicine mangiano 5 t ciascuna)
  const near = G.units.filter(u => u.o === 0 && Math.hypot(u.x - cap.x, u.y - cap.y) < 1).length;
  DM.foodTurn(G, 0);
  assert.equal(Math.round(cap.cibo), 720 + 24 - 90 - 5 * near);
});

test('Regni, cibo: d’inverno i campi non producono; la città affamata perde abitanti (e rendita), poi torna a crescere', () => {
  const G = play(regni()), cap = capOf(G, 0);
  G.round = 19;   // dicembre
  assert.equal(DM.foodInfo(G, cap).prod, 6, 'd’inverno solo l’Allevamento');
  cap.cibo = 0;
  const m = DM.foodTurn(G, 0);
  assert.match(m, /Fame a Capitale: 300 abitanti in meno/);
  assert.equal(cap.pop, 5700);
  assert.ok(DM.incomeMul(G, cap) < 1, 'meno gente, meno rendita');
  cap.cibo = 400; DM.foodTurn(G, 0);
  assert.equal(cap.pop, 5700, 'il cibo basta ma non avanza: la gente non cresce');
  cap.cibo = 5000; DM.foodTurn(G, 0);
  assert.equal(cap.pop, 5757, 'scorta piena e cibo in più: cresce (1% a giro)');
});

test('Regni, cibo: le truppe lontane hanno una scorta per 6 giri, poi non recuperano vita (ma non ne perdono); niente pozioni', () => {
  const G = play(regni());
  const u = DM.addUnit(G, 'S', 0, 25, 20);   // lontana da casa (ma nel suo territorio non importa)
  for (let i = 0; i < 6; i++) DM.foodTurn(G, 0);
  assert.equal(u.sc, 0); assert.ok(!u.fame);
  u.hp = 300; const msg = DM.foodTurn(G, 0);
  assert.ok(u.fame && u.hp === 300, 'senza cibo: non recupera e non perde');
  assert.match(msg, /1 truppa è rimasta senza cibo/);
  assert.doesNotMatch(DM.foodTurn(G, 0), /senza cibo/, 'l’avviso una volta sola');
  assert.match(DM.unitFoodText(G, u), /lontana da casa/);
  assert.ok(DM.banned(G, 'poz_curatruppe'), 'in Regni niente pozioni');
  assert.match(DM.bannedText('poz_velocita'), /niente pozioni/);
});

test('Regni, cibo: senza limite di abitanti; con più gente più soldi (ma più piano); i campi non collegati tengono poco; le renne', () => {
  const G = play(regni()), cap = capOf(G, 0);
  cap.cibo = 1e6; DM.foodTurn(G, 0);
  assert.equal(cap.pop, 6060, 'cresce anche oltre i 6.000');
  cap.pop = 12000;
  assert.equal(DM.incomeMul(G, cap), 1.5, 'il doppio degli abitanti: una volta e mezza i soldi');
  const f = { id: 99, o: 0, k: 'campo', x: 0, y: 0, a: 0 };
  assert.equal(DM.fieldHold(G, f), 30);
  assert.equal(DM.fieldHold(G, Object.assign({}, f, { k: 'all' })), 10);
  const t = DM.bAt; DM.bAt = () => 'T';
  try {
    assert.equal(DM.fieldYield(G, Object.assign({}, f, { k: 'all' }), 'inv'), 10, 'le renne della Tundra: 10 t');
    assert.equal(DM.fieldHold(G, Object.assign({}, f, { k: 'all' })), 15);
  } finally { DM.bAt = t; }
});

// ---- 🏗️ gli edifici della città: Dispensa, Pozzo, Mercato ----
const spot = (G, s, k) => {   // un posto buono dentro la città
  for (let r = .15; r < .4; r += .02) for (let i = 0; i < 24; i++) {
    const x = s.x + Math.cos(i / 24 * 6.283) * r, y = s.y + Math.sin(i / 24 * 6.283) * r;
    if (!DM.fieldCheck(G, k, x, y, 0).err) return [x, y];
  }
  return null;
};
test('Regni, edifici: la Dispensa va dentro la città (fuori dalla piazza) e costa 8.000 soldi', () => {
  const G = play(regni()), cap = capOf(G, 0), m0 = cap.inv.mon;
  assert.match(DM.fieldCheck(G, 'granaio', cap.x + 1.5, cap.y, 0).err, /dentro una tua Città/);
  assert.match(DM.fieldCheck(G, 'granaio', cap.x + .05, cap.y, 0).err, /piazza/);
  const p = spot(G, cap, 'granaio');
  assert.ok(p, 'c’è posto per la Dispensa');
  const r = DM.placeField(G, 'granaio', p[0], p[1], 0);
  assert.ok(!r.err, r.err);
  assert.equal(r.f.c, cap.id);
  assert.equal(cap.inv.mon, m0 - 8000);
  assert.match(r.msg, /Dispensa costruita.*500 t in più/);
  const q = spot(G, cap, 'pozzo');
  assert.ok(q && !DM.placeField(G, 'pozzo', q[0], q[1], 0).err, 'accanto ci sta un Pozzo');
  assert.match(DM.fieldCheck(G, 'pozzo', cap.x - q[0] + cap.x, cap.y - q[1] + cap.y, 0).err || '', /già il suo Pozzo|C’è già|strada|piazza/);
  assert.deepEqual(DM.foodInfo(G, cap).edifici, ['quart', 'granaio', 'pozzo']);
  assert.equal(DM.foodInfo(G, cap).disp, 1);
});

test('Regni, edifici: con la Dispensa la scorta tiene 500 t in più, col Pozzo si cresce del 2%, il Mercato vende quando vuoi tu', () => {
  const G = play(regni()), cap = capOf(G, 0);
  G.round = 13;   // autunno (nei primi 12 giri ci stanno 8 giri di scorta)
  const pop0 = cap.pop; cap.cibo = 1e6; DM.foodTurn(G, 0);
  assert.equal(Math.round(cap.cibo), Math.round(pop0 * .015 * 6), 'senza Dispensa: 6 giri');
  let p = spot(G, cap, 'granaio'); DM.placeField(G, 'granaio', p[0], p[1], 0);
  p = spot(G, cap, 'pozzo'); DM.placeField(G, 'pozzo', p[0], p[1], 0);
  p = spot(G, cap, 'mercato'); assert.ok(!DM.placeField(G, 'mercato', p[0], p[1], 0).err);
  const pop = cap.pop, m0 = cap.inv.mon;
  cap.cibo = 1e4; const msg = DM.foodTurn(G, 0);
  assert.equal(Math.round(cap.cibo), Math.round(pop * .015 * 6 + 500), 'con la Dispensa: 6 giri + 500 t');
  assert.equal(cap.pop, Math.ceil(pop * 1.02), 'col Pozzo: +2%');
  assert.equal(cap.inv.mon, m0, 'il Mercato non vende da solo');
  assert.match(msg, /scorta .* è piena: .* perso\. Vendilo al Mercato/);
  // si vende a mano: 10 t = 500 soldi; «il resto» lascia 3 giri di scorta
  assert.match(DM.sellFood(G, cap, 10).msg, /Venduti 10 t di cibo: \+500 soldi/);
  assert.equal(cap.inv.mon, m0 + 500);
  const r = DM.sellFood(G, cap, 'resto');
  assert.ok(!r.err, r.err);
  assert.equal(Math.round(cap.cibo * 10), Math.round(cap.pop * .015 * 3 * 10));
  assert.match(DM.sellFood(G, cap, 'resto').err, /meno di 3 giri/);
});

test('Regni, edifici: chi conquista la città li prende; se la città sparisce spariscono anche loro', () => {
  const G = play(regni()), cap = capOf(G, 0);
  const p = spot(G, cap, 'granaio'); const f = DM.placeField(G, 'granaio', p[0], p[1], 0).f;
  cap.o = 1; DM.syncCity(G);
  assert.equal(f.o, 1);
  G.sites = G.sites.filter(s => s !== cap); DM.syncCity(G);
  assert.ok(!G.fields.includes(f));
});

// ---- 🛒 il Carro con il cibo ----
test('Regni, Carro: carica cibo dalla città (40 t al massimo), lo scarica in un’altra città (anche di un altro giocatore)', () => {
  const G = play(regni()), cap = capOf(G, 0), cap1 = capOf(G, 1);
  const c = DM.addUnit(G, 'C', 0, cap.x + .5, cap.y);
  const c0 = cap.cibo;
  assert.match(DM.loadFood(G, c, cap), /Caricate 40 t/);
  assert.equal(c.cg.cibo, 40);
  assert.equal(DM.cargoPts(c.cg), 20, '40 t = 20 punti: pieno');
  assert.equal(Math.round(cap.cibo), Math.round(c0 - 40));
  assert.match(DM.loadFood(G, c, cap), /spazio/);
  // il cibo si scarica fin dove ci sta: la scorta della Capitale è quasi piena
  cap1.cibo -= 25;
  c.x = cap1.x + .5; c.y = cap1.y;
  assert.match(DM.unloadFood(G, c, cap1), /Consegnate a .* 25 t di cibo .*15 t restano/);
  assert.equal(c.cg.cibo, 15);
});

test('Regni, Carro: prende il cibo da un campo non collegato; le truppe lontane mangiano dal Carro', () => {
  const G = play(regni()), cap = capOf(G, 0);
  let far = null;
  for (let d = 1.1; d < 4 && !far; d += .1) { const c = DM.fieldCheck(G, 'campo', cap.x, cap.y + d, 0); if (!c.err && !c.linked) far = d; }
  const f = DM.placeField(G, 'campo', cap.x, cap.y + far, 0).f;
  G.round = 13;   // autunno: il raccolto (32 t a giro)
  DM.foodTurn(G, 0); DM.foodTurn(G, 0);
  assert.equal(f.st, 30, 'il campo pieno tiene 30 t');
  const c = DM.addUnit(G, 'C', 0, cap.x + .2, cap.y + far);
  assert.ok(DM.fieldsNear(G, c).includes(f));
  assert.match(DM.loadFieldFood(G, c), /Caricate dai campi 30 t/);
  assert.ok(!f.st);
  // lontano da casa: la truppa vicina al Carro mangia da lì e non consuma la sua scorta
  const u = DM.addUnit(G, 'S', 0, 25, 20); c.x = 25.3; c.y = 20;
  DM.foodTurn(G, 0);
  assert.equal(u.sc, 6);
  assert.ok(c.cg.cibo <= 20, 'il Carro e la truppa hanno mangiato 5 t ciascuno');
  assert.match(DM.unitFoodText(G, u), /mangia dal Carro/);
});

// ---- 🏛️ il Municipio (Palazzo nella Capitale) ----
test('Regni, Municipio: si sposta dentro la città (gratis la prima volta, poi 2.000 soldi) e la piazza lo segue', () => {
  const G = play(regni()), cap = capOf(G, 0), m0 = cap.inv.mon;
  assert.equal(DM.hallName(cap), 'Palazzo');
  assert.deepEqual(DM.hallOf(cap), [cap.x, cap.y]);
  assert.match(DM.hallCheck(G, cap, cap.x + .4, cap.y).err, /uscirebbe/);
  let ok = null;
  for (let r = .12; r < .3 && !ok; r += .02) for (let i = 0; i < 12 && !ok; i++) { const x = cap.x + Math.cos(i) * r, y = cap.y + Math.sin(i) * r; if (!DM.hallCheck(G, cap, x, y).err) ok = [x, y]; }
  assert.ok(ok);
  const r = DM.moveHall(G, cap, ok[0], ok[1]);
  assert.ok(!r.err, r.err);
  assert.equal(cap.inv.mon, m0, 'la prima volta è gratis');
  assert.ok(Math.hypot(DM.hallOf(cap)[0] - ok[0], DM.hallOf(cap)[1] - ok[1]) < .01);
  assert.equal(DM.hallAt(G, ok[0], ok[1]), cap);
  DM.moveHall(G, cap, cap.x, cap.y);
  assert.equal(cap.inv.mon, m0 - 2000, 'la seconda volta costa 2.000 soldi');
  assert.ok(!cap.mz, 'di nuovo al centro');
  // una Dispensa non può stare sulla piazza nuova
  G.p = 1; assert.match(DM.hallCheck(G, cap, cap.x, cap.y).err, /Non è tuo/);
});

// ---- 🏪 il Deposito e lo scambio sicuro ----
test('Regni, Deposito: si compra (15.000 soldi, al massimo 3) solo in Regni', () => {
  const G = play(regni()), cap = capOf(G, 0);
  assert.equal(DM.COST.dep[0].m, 15000);
  assert.ok(!DM.banned(G, 'dep'));
  assert.ok(DM.banned(Object.assign({}, G, { regni: 0 }), 'dep'), 'nel Damamondo normale no');
  cap.inv.mon = 1e6;
  for (let i = 0; i < 3; i++) assert.doesNotMatch(DM.buy(G, cap, 'dep'), /massimo|non/i);
  assert.match(DM.buy(G, cap, 'dep'), /al massimo 3 Depositi/);
});

const tradeSetup = () => {
  const G = play(regni()), cap = capOf(G, 0);
  G.dip = 0;   // nessuna guerra
  const d = DM.addSite(G, 0, 'dep', cap.x + .8, cap.y + .6);
  const a = DM.addUnit(G, 'C', 0, cap.x + .3, cap.y + .3); a.cg = { mon: 0, mat: { ferro: 500 } };
  const b = DM.addUnit(G, 'C', 1, cap.x + 2, cap.y + .6); b.cg = { mon: 20000, mat: {} };
  return { G, d, a, b };
};
const turnOf = (G, o) => { G.p = o; return DM.tradeTurn(G, o); };
test('Regni, scambio: proposta, accettata, le truppe vanno da sole al Deposito, si scambia e tornano a casa', () => {
  const { G, d, a, b } = tradeSetup();
  const r = DM.proposeTrade(G, d, 1, a, { k: 'mon', q: 20000 });
  assert.ok(!r.err, r.err);
  assert.equal(a.tr, r.t.id);
  assert.match(turnOf(G, 1), /ti propone uno scambio/);
  assert.ok(!DM.acceptTrade(G, r.t, b).err);
  let msg = '';
  for (let i = 0; i < 12 && r.t.st === 'go'; i++) msg += turnOf(G, i % 2);
  assert.match(msg, /Scambio fatto/);
  assert.equal(a.cg.mon, 20000, 'il Carro di 0 ora porta i soldi');
  assert.equal(b.cg.mat.ferro, 500, 'il Carro di 1 ora porta il ferro');
  assert.ok(!a.mc && !G.moved, 'non contano nelle mosse');
  for (let i = 0; i < 30 && r.t.st === 'back'; i++) msg += turnOf(G, i % 2);
  assert.equal(r.t.st, 'done');
  assert.match(msg, /tornata a casa/);
  assert.ok(!a.tr && !b.tr, 'tornate libere');
});

test('Regni, scambio: se una truppa sparisce salta (la merce torna a chi l’aveva portata); se la prendi in mano salta', () => {
  let { G, d, a, b } = tradeSetup();
  let t = DM.proposeTrade(G, d, 1, a, { k: 'mon', q: 20000 }).t;
  G.p = 1; DM.acceptTrade(G, t, b);
  for (let i = 0; i < 12 && !t.inA; i++) turnOf(G, 0);
  assert.ok(t.inA, 'il ferro è nel Deposito');
  assert.ok(!a.cg.mat.ferro);
  G.units = G.units.filter(u => u !== b);
  assert.match(turnOf(G, 0), /salta: una delle truppe non c’è più/);
  assert.equal(a.cg.mat.ferro, 500, 'il ferro torna sul Carro');
  assert.ok(!a.tr);
  // la prendi in mano: salta
  ({ G, d, a, b } = tradeSetup());
  t = DM.proposeTrade(G, d, 1, a, { k: 'mon', q: 20000 }).t;
  G.p = 0;
  assert.match(String(DM.moveUnit(G, a, a.x + .2, a.y)), /salta/);
  assert.equal(t.st, 'off');
  // il Deposito conquistato: la merce dentro è persa
  ({ G, d, a, b } = tradeSetup());
  t = DM.proposeTrade(G, d, 1, a, { k: 'mon', q: 20000 }).t;
  G.p = 1; DM.acceptTrade(G, t, b);
  for (let i = 0; i < 12 && !t.inA; i++) turnOf(G, 0);
  d.o = 1;
  assert.match(turnOf(G, 0), /conquistato.*persa/);
  assert.ok(!a.cg.mat.ferro);
});

test('Regni, scambio: un bot accetta se gli conviene e ha la merce, se no rifiuta', () => {
  const { G, d, a, b } = tradeSetup();
  DM.setBot(G, 1, 'normale');
  const r = DM.proposeTrade(G, d, 1, a, { k: 'mon', q: 9e6 });
  assert.match(r.msg, /rifiuta: non gli conviene/);
  assert.ok(!a.tr);
  const r2 = DM.proposeTrade(G, d, 1, a, { k: 'mon', q: 1000 });
  assert.match(r2.msg, /accetta/);
  assert.equal(r2.t.ub, b.id);
});

test('Regni, stagioni: i campi seguono le stagioni (8, 20, 32, 0), le patate d’inverno 6 t, gli Allevamenti in primavera 8 t; d’inverno più lenti', () => {
  const G = play(regni()), f = { k: 'campo', x: 0, y: 0 }, a = { k: 'all', x: 0, y: 0 };
  const b0 = DM.bAt, z0 = DM.zoomBiome; let B = 'P'; DM.bAt = () => B; DM.zoomBiome = () => B;
  try {
    assert.deepEqual(['pri', 'est', 'aut', 'inv'].map(se => DM.fieldYield(G, f, se)), [8, 20, 32, 0]);
    assert.deepEqual(['pri', 'est'].map(se => DM.fieldYield(G, a, se)), [8, 6]);
    B = 'M'; assert.equal(DM.fieldYield(G, f, 'inv'), 6, 'le patate si conservano');
    const u = DM.addUnit(G, 'S', 0, 1, 1);
    G.round = 19;   // dicembre
    B = 'T'; assert.equal(DM.speedAt(G, u, 1, 1), .6, 'Tundra d’inverno: 0,8 × 0,75');
    B = 'H'; assert.equal(DM.speedAt(G, u, 1, 1), .75, 'Glaciale d’inverno: 1,5 × 0,5');
    B = 'P'; assert.equal(DM.speedAt(G, u, 1, 1), 1.5);
    G.round = 7; B = 'H'; assert.equal(DM.speedAt(G, u, 1, 1), 1.5, 'd’estate normale');
  } finally { DM.bAt = b0; DM.zoomBiome = z0; }
});

test('Regni, Allevamenti vicino alle città: maiali e galline, ma in Tundra, Deserto e Palude l’animale del posto; i bufali danno di più', () => {
  const G = play(regni()), cap = capOf(G, 0);
  const zb = DM.zoomBiome, bat = DM.bAt;
  const at = b => { DM.zoomBiome = () => b; DM.bAt = () => b; };
  try {
    const near = b => { at(b); return DM.fieldFood(G, 'all', cap.x + .5, cap.y, 0)[0]; };
    assert.equal(near('P'), 'maiali e galline');
    assert.equal(near('M'), 'maiali e galline');
    assert.equal(near('G'), 'maiali e galline');
    assert.equal(near('T'), 'renne');
    assert.equal(near('D'), 'cammelli e capre');
    assert.equal(near('L'), 'bufali');
    const f = { id: 99, o: 0, k: 'all', x: 0, y: 0, a: 0 };
    at('L');
    assert.equal(DM.fieldYield(G, f, 'inv'), 10, 'i bufali della Palude: 10 t');
    assert.equal(DM.fieldHold(G, f), 15);
    at('P');
    assert.equal(DM.fieldYield(G, f, 'inv'), 6);
  } finally { DM.zoomBiome = zb; DM.bAt = bat; }
});
