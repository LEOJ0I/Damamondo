// 🧪 👑 Regni: le correzioni del 22 dicembre (ponti, strade, cassa unica, autista, carte, prezzi dei carri).
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const regni = () => { const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; DM.foodInit(G); DM.game = G; return G; };
const again = (G, u) => { G.moved = 0; u.m = false; u.mc = 0; };

test('prezzi: il petrolio serve in tutte e due le opzioni di Carro, Nave Carro e Aereo Carro', () => {
  assert.deepEqual(['C', 'X', 'A'].map(k => DM.COST[k].map(o => o.r.petrolio)), [[500, 500], [1000, 1000], [2500, 2500]]);
});

test('Regni: il Carrarmato leggero si compra col ferro oppure con 500 kg di titanio', () => {
  const G = regni(), cap = DM.capitalOf(G, 0);
  cap.inv.mon = 140000; cap.inv.mat = { titanio: 500, petrolio: 1600, piombo: 10 };
  assert.match(DM.buy(G, cap, 'Y'), /creat/);
  assert.deepEqual([cap.inv.mon, cap.inv.mat.titanio, cap.inv.mat.petrolio, cap.inv.mat.piombo], [70000, 0, 800, 5]);
  assert.match(DM.buy(G, cap, 'Y'), /2 t ferro.* oppure .*500 kg titanio|Non hai/);
  cap.inv.mat.ferro = 2000;
  assert.match(DM.buy(G, cap, 'Y'), /creat/);
  assert.equal(cap.inv.mat.ferro, 0);
});

test('ponti: una truppa che si ferma sul bordo riparte e passa, anche se il ponte è storto (in tutte le modalità)', () => {
  for (const on of [0, 1]) for (const dy of [0, .55]) for (const [y0, ty] of [[20, 20], [21, 21], [23, 17]]) {
    const G = regni(); G.regni = on; G.units = [];
    G.bridges.push({ id: 1, o: 0, lv: 2, hp: 9000, x1: 29.3, y1: 20 - dy, x2: 30.7, y2: 20 + dy, x: 30, y: 20 });
    const u = DM.addUnit(G, 'S', 0, 27.5, y0);
    for (let t = 0; t < 7 && u.x < 31; t++) { again(G, u); DM.moveUnit(G, u, 33, ty); }
    assert.ok(u.x > 31, 'passa: ' + [on, dy, y0, ty, u.x, u.y]);
  }
});

test('Regni: sul ponte di liv. 1 nessun mezzo, sul liv. 2 anche il Carro; fuori da Regni come prima', () => {
  const G = regni();
  G.bridges.push({ id: 1, o: 0, lv: 1, hp: 5000, x1: 29.3, y1: 20, x2: 30.7, y2: 20, x: 30, y: 20 });
  const pass = () => 'SDTYHmWC'.split('').filter(t => DM.baseSpeed(G, t, 30, 20, 0) > 0).join('');
  assert.equal(pass(), 'SD');
  G.bridges[0].lv = 2;
  assert.equal(pass(), 'SDTYHmWC');
  G.regni = 0;
  assert.ok(!DM.baseSpeed(G, 'C', 30, 20, 0));
});

test('Regni: sulla strada raddoppiano anche le truppe nuove (non il Carro), anche toccando un punto della strada', () => {
  const G = regni(), cap = DM.capitalOf(G, 0), b = DM.addSite(G, 0, 'acc', cap.x, cap.y + 9);
  'SIDkTYHmW'.split('').forEach(t => assert.equal(DM.speedAt(G, { t, o: 0 }, 45, 22, true), DM.speedAt(G, { t, o: 0 }, 45, 22, false) * 2, t));
  assert.equal(DM.speedAt(G, { t: 'C', o: 0 }, 45, 22, true), DM.speedAt(G, { t: 'C', o: 0 }, 45, 22, false));
  G.roads.push({ o: 0, a: cap.id, b: b.id, x1: cap.x, y1: cap.y, x2: b.x, y2: b.y });
  const go = y => { const u = DM.addUnit(G, 'I', 0, cap.x, cap.y); again(G, u); DM.moveUnit(G, u, cap.x, cap.y + y); return u; };
  assert.ok(Math.abs(go(2.6).y - cap.y - 2.6) < .06, 'a metà strada, più lontano di 1,5 cm');
  const far = go(5);
  assert.ok(Math.abs(far.y - cap.y - 3) < .06, 'più di un turno: avanza di 3 cm');
  again(G, far); DM.moveUnit(G, far, cap.x, cap.y + 5);
  assert.ok(Math.abs(far.y - cap.y - 5) < .06, 'e il turno dopo arriva');
});

test('Regni: Medico, Meccanico e Fante anticarro non lasciano un autista; il Carrarmato sì', () => {
  const G = regni();
  for (const [t, n] of [['D', 0], ['k', 0], ['I', 0], ['T', 1]]) {
    const n0 = G.units.length, u = DM.addUnit(G, t, 0, 44, 24); u.hp = 0; DM.cleanupDead(G);
    assert.equal(G.units.length - n0, n, t);
  }
});

test('Regni: Porto e Aeroporto usano la cassa della loro città', () => {
  const G = regni(), cap = DM.capitalOf(G, 0);
  cap.inv.mon = 100000; cap.inv.mat = { petrolio: 500, rame: 5, piombo: 5, oro: 100 };
  const p = DM.addSite(G, 0, 'porto', cap.x + .3, cap.y, { par: cap.id });
  p.inv.mon = 7000; p.inv.mat.ferro = 300;   // da una partita di prima
  const tot = DM.moneyOf(G, 0);
  assert.equal(DM.purse(G, p), cap.inv);
  assert.deepEqual([cap.inv.mon, cap.inv.mat.ferro, p.inv.mon, DM.moneyOf(G, 0)], [107000, 300, 0, tot]);
  // un edificio della città vicino al Porto lo paga la città
  assert.ok(!DM.placeField(G, 'officina', cap.x + .22, cap.y + .02, 0).err);
  assert.equal(cap.inv.mon, 99000);
  // il Banco e il carico dal Porto
  assert.match(DM.sell(G, p, 'oro', 1), /Venduti/);
  assert.equal(cap.inv.mon, 134000);
  const c = DM.addUnit(G, 'C', 0, cap.x + .3, cap.y);
  assert.match(DM.loadCargo(G, c, p, 'mon', 4000), /Caricati/);
  assert.equal(cap.inv.mon, 130000);
  DM.unloadCargo(G, c, p);
  assert.equal(cap.inv.mon, 134000);
  // dopo un salvataggio resta tutto una volta sola
  const H = JSON.parse(JSON.stringify(G)), q = H.sites.find(s => s.id === p.id);
  assert.equal(DM.purse(H, q).mon, 134000); assert.equal(DM.moneyOf(H, 0), 134000);
  // fuori da Regni ognuno ha la sua; un Porto preso da un altro non usa la cassa della città
  G.regni = 0; assert.equal(DM.purse(G, p), p.inv);
  G.regni = 1; p.o = 1; assert.equal(DM.purse(G, p), p.inv);
});

test('Regni: niente pezzi di muro nel negozio (le mura si fanno dallo zoom); fuori sì', () => {
  const G = regni();
  assert.ok(DM.banned(G, 'muro') && DM.banned(G, 'upg_muro'));
  assert.match(DM.buy(G, DM.capitalOf(G, 0), 'muro'), /zoom/);
  G.regni = 0; assert.ok(!DM.banned(G, 'muro') && !DM.banned(G, 'upg_muro'));
});

test('terremoto: la carta dice quanti edifici per tipo, non una riga per ognuno', () => {
  const G = regni(); G.regni = 0;
  for (let i = 0; i < 40; i++) DM.addSite(G, 0, i % 4 ? 'min' : 'acc', 5 + i * .5, 25, { hp: 1000 });
  const all = [].concat(...Object.values(DM.MODE_CARDS || {}).map(d => d.giri10 || []), DM.CARDS.giri10), c = all.find(z => z.fx === 'terremoto') || all.find(z => /terremoto/.test(z.text));
  const txt = c.play(G);
  assert.match(txt, /40 edifici distrutti: Miniera ×30, Accampamento ×10\./);
  assert.ok(txt.length < 120, txt);
  DM.addSite(G, 0, 'min', 10, 25, { hp: 1000 });
  assert.match(c.play(G), /Miniera distrutta!/);
});

// ---- la seconda parte della lista del 20 dicembre ----
const quake = fx => [].concat(...Object.values(DM.MODE_CARDS || {}).map(d => d.giri10 || []), DM.CARDS.giri10).concat(DM.CARDS_NORMAL ? DM.CARDS_NORMAL.giri10 : []).find(z => z.fx === fx);
test('Regni: il terremoto e il maremoto danneggiano ma non distruggono (restano 500 di vita)', () => {
  const G = regni(), a = DM.addSite(G, 0, 'min', 10, 25), b = DM.addSite(G, 0, 'min', 11, 25, { hp: 1200 }), c = DM.addSite(G, 0, 'min', 12, 25, { hp: 300 });
  const p = DM.addSite(G, 0, 'porto', 3, 25, { hp: 2500 });
  assert.match(quake('terremoto').play(G), /Nessuno è crollato/);
  assert.deepEqual([a.hp, b.hp, c.hp, p.hp], [3000, 500, 300, 500]);
  p.hp = 5000; quake('maremoto').play(G); assert.equal(p.hp, 2000);
});

test('Regni: chi mangia recupera il 5% della vita; vicino a una Caserma solo il 10%', () => {
  const G = regni(), cap = DM.capitalOf(G, 0), t = DM.addUnit(G, 'T', 0, cap.x + .5, cap.y);
  t.hp = 1000;
  assert.match(DM.foodTurn(G, 0), /ha mangiato e recupera/);
  assert.equal(t.hp, 1175, 'il 5% di 3.500');
  G.fields.push({ id: 999, o: 0, k: 'caserma', x: cap.x, y: cap.y + .2, a: 0, c: cap.id });
  DM.foodTurn(G, 0); assert.equal(t.hp, 1175, 'ci pensa la Caserma');
  t.hp = 3490; G.fields.pop(); DM.foodTurn(G, 0); assert.equal(t.hp, 3500, 'mai più del massimo');
});

test('Regni: demolire è gratis e senza rimborso; non le città, e non con un nemico entro 3 cm', () => {
  const G = regni(), cap = DM.capitalOf(G, 0), m = DM.addSite(G, 0, 'min', 20, 26, { mt: 'ferro' }), m0 = cap.inv.mon;
  m.inv.mat.ferro = 500;
  assert.match(DM.demolish(G, cap), /non si demoliscono/);
  assert.match(DM.demolish(G, DM.addSite(G, 1, 'min', 40, 26)), /un tuo edificio/);
  const e = DM.addUnit(G, 'S', 1, 22.5, 26);
  assert.match(DM.demolish(G, m), /nemica entro 3 cm/);
  G.dip = 1; assert.equal(DM.demolishError(G, m), '', 'in pace non è un nemico'); G.dip = 0;
  e.x = 24; assert.equal(DM.demolishError(G, m), '', 'a 4 cm si può');
  // anche le navi e gli aerei; il Sottomarino solo se si vede
  const hid = DM.hiddenFrom;
  for (const t of ['N', 'E', 'U']) {
    const v = DM.addUnit(G, t, 1, 21, 26);
    DM.hiddenFrom = () => false; assert.match(DM.demolishError(G, m), /nemica entro 3 cm/, t);
    DM.hiddenFrom = (g, u) => u.t === 'U'; assert.equal(!DM.demolishError(G, m), t === 'U', 'nascosto: ' + t);
    G.units.pop(); assert.ok(v);
  }
  DM.hiddenFrom = hid;
  assert.match(DM.demolish(G, m), /Miniera demolita/);
  assert.ok(!G.sites.includes(m) && cap.inv.mon === m0 && !cap.inv.mat.ferro);
  G.regni = 0; assert.match(DM.demolishError(G, G.sites.find(s => s.o === 0 && s.k !== 'cap')), /solo in Regni/);
});

test('Regni: la Miniera dentro il confine della città è collegata da sola e usa la sua cassa; fuori no', () => {
  const G = regni(), cap = DM.capitalOf(G, 0);
  const far = DM.addSite(G, 0, 'min', cap.x + 1.5, cap.y, { mt: 'ferro' }), m = DM.addSite(G, 0, 'min', cap.x + .3, cap.y, { mt: 'ferro' });
  const c2 = DM.addSite(G, 0, 'citta', 22, 26);
  m.inv.mat.ferro = 200; far.inv.mat.ferro = 100;
  assert.ok(DM.roadLinked(G, cap).includes(m) && DM.roadLinked(G, m).includes(cap) && !DM.roadLinked(G, cap).includes(far));
  assert.equal(DM.purse(G, m), cap.inv); assert.equal(cap.inv.mat.ferro, 200);
  assert.equal(DM.purse(G, far), far.inv);
  G.roads.push({ o: 0, a: m.id, b: c2.id, x1: m.x, y1: m.y, x2: 22, y2: 26 });   // una strada che parte dalla Miniera vale per la città
  assert.ok(DM.roadLinked(G, cap).includes(c2));
  m.o = 1; assert.equal(DM.purse(G, m), m.inv, 'presa dal nemico: non è più collegata');
  m.o = 0; G.regni = 0; assert.equal(DM.purse(G, m), m.inv); assert.ok(!DM.roadLinked(G, cap).includes(m));
});

test('Regni: la varietà del cibo dà contentezza (+5 a tipo oltre il primo, cozze +10, massimo +20, per 8 giri)', () => {
  const G = regni(), cap = DM.capitalOf(G, 0); G.round = 13;
  const V = vr => { cap.vr = vr; return DM.foodVariety(G, cap).pts; };
  assert.deepEqual([V({}), V({ grano: 13 }), V({ cozze: 13 }), V({ grano: 13, riso: 6 }), V({ grano: 13, riso: 5 }), V({ grano: 13, cozze: 13 })], [0, 0, 0, 5, 0, 10]);
  assert.equal(V({ grano: 13, riso: 13, cozze: 13 }), 15);
  assert.equal(V({ grano: 13, riso: 13, pesce: 13, frutta: 13, datteri: 13, cozze: 13 }), 20);
  delete cap.vr; const t0 = DM.ctTargets(G, cap);
  DM.foodTurn(G, 0);
  assert.deepEqual(DM.foodVariety(G, cap).list.sort(), ['grano', 'maiali e galline']);
  const t1 = DM.ctTargets(G, cap);
  assert.deepEqual([t1.m.t - t0.m.t, t1.n.t - t0.n.t, t1.g.t - t0.g.t], [5, 5, 5]);
  assert.match(t1.n.why.join(), /\+5 2 tipi di cibo/);
});

test('Regni: Dispensa e Caserma intorno alle tende di un Accampamento, una per tipo; il Pozzo no', () => {
  const G = regni(), cap = DM.capitalOf(G, 0); cap.inv.mon = 1e6;
  const a = DM.addSite(G, 0, 'acc', 22, 26); a.inv.mon = 1e5; DM.foodTurn(G, 0);
  assert.match(DM.fieldCheck(G, 'pozzo', a.x + .23, a.y, 0).err, /dentro una tua Città o la tua Capitale\./);
  assert.match(DM.fieldCheck(G, 'granaio', a.x + .1, a.y, 0).err, /tende/);
  assert.match(DM.fieldCheck(G, 'granaio', a.x + .29, a.y, 0).err, /Troppo lontano/);
  assert.match(DM.fieldCheck(G, 'granaio', a.x + 1, a.y, 0).err, /dentro una tua Città.*Accampamento/);
  const d = DM.placeField(G, 'granaio', a.x + .22, a.y, 0), c = DM.placeField(G, 'caserma', a.x, a.y + .22, 0);
  assert.ok(!d.err && !c.err, d.err || c.err);
  assert.equal(a.inv.mon, 1e5 - 20000);
  assert.match(DM.fieldCheck(G, 'granaio', a.x - .22, a.y, 0).err, /ha già la sua Dispensa/);
  assert.equal(Math.round(DM.foodInfo(G, a).capT - DM.foodInfo(G, a).baseT), 500);
  DM.cur(G).res.S = 1; assert.match(DM.deploy(G, 'S', a.x + 1.4, a.y), /schierat/);
  const t = DM.addUnit(G, 'T', 0, a.x + .5, a.y); t.hp = 1000;
  DM.cityTurn(G, 0); assert.equal(t.hp, 1350);
  // diventa Città: gli edifici restano; demolito, spariscono
  const b = DM.addSite(G, 0, 'acc', 22, 30); b.inv.mon = 1e5; const e = DM.placeField(G, 'granaio', b.x + .22, b.y, 0).f;
  assert.match(DM.demolish(G, b), /Accampamento demolito/); assert.ok(!G.fields.includes(e));
  a.k = 'citta'; DM.foodTurn(G, 0);
  assert.ok(DM.cityHas(G, a, 'granaio') && DM.cityHas(G, a, 'caserma') && DM.inCity(G, a, d.f.x, d.f.y));
  assert.ok(!DM.fieldCheck(G, 'granaio', d.f.x, d.f.y, 0, d.f).err, 'il posto va bene anche in città');
});
