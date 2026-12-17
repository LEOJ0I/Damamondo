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
  assert.match(DM.fieldCheck(G, 'campo', cap.x + .2, cap.y, 0).err, /Troppo vicino/);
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
