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
  const G = regni();
  for (let i = 0; i < 40; i++) DM.addSite(G, 0, i % 4 ? 'min' : 'acc', 5 + i * .5, 25, { hp: 1000 });
  const all = [].concat(...Object.values(DM.MODE_CARDS || {}).map(d => d.giri10 || []), DM.CARDS.giri10), c = all.find(z => z.fx === 'terremoto') || all.find(z => /terremoto/.test(z.text));
  const txt = c.play(G);
  assert.match(txt, /40 edifici distrutti: Miniera ×30, Accampamento ×10\./);
  assert.ok(txt.length < 120, txt);
  DM.addSite(G, 0, 'min', 10, 25, { hp: 1000 });
  assert.match(c.play(G), /Miniera distrutta!/);
});
