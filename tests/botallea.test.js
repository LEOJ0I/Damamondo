// 🧪 👑 Regni: 🤝 le alleanze coi bot (js/botallea.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const setup = (np = 3, round = 20) => {
  const G = testGame({ np }); G.regni = 1; G.p = 0; for (let i = 1; i < np; i++) DM.setBot(G, i, 'normale');
  DM.dipSetup(G); G.round = round; G.units = []; G.sites.forEach(s => { s.inv.mon = 0; });
  G.players.forEach((q, i) => strong(G, i, 5));
  return G;
};
const strong = (G, o, n) => { G.units = G.units.filter(u => u.o !== o); for (let i = 0; i < n; i++) DM.addUnit(G, 'T', o, 5, 5); };
const rand = (v, f) => { const r = DM.rand; DM.rand = () => v; try { return f(); } finally { DM.rand = r; } };
const cap = (G, o) => DM.capitalOf(G, o);
DM.BP.cm = 999;   // qui le Capitali sono lontane: contano tutte come vicine

test('🤝 Senza un motivo il bot dice di no e spiega il perché; con un nemico in comune accetta subito', () => {
  const G = setup(); assert.match(DM.askAlly(G, 0, 1), /dice di no: non gli serve un alleato/); assert.ok(!DM.allied(G, 0, 1));
  DM.declareWar(G, 0, 1); assert.match(DM.askAlly(G, 0, 1), /siete in guerra/); DM.makePeace(G, 0, 1);
  DM.declareWar(G, 0, 2); DM.declareWar(G, 2, 1); assert.match(DM.askAlly(G, 0, 1), /ora sono alleati! .*accetta perché avete un nemico in comune/); assert.ok(DM.allied(G, 0, 1));
});

test('🤝 Dice di no se sei troppo forte o troppo debole; con 4 stati ci si allea solo in due', () => {
  const G = setup(4); DM.declareWar(G, 1, 2); strong(G, 0, 60); assert.match(DM.askAlly(G, 0, 1), /troppo forte/);
  strong(G, 0, 0); strong(G, 1, 40); assert.match(DM.askAlly(G, 0, 1), /troppo debole/);
  strong(G, 0, 5); strong(G, 1, 5); DM.makeAlly(G, 1, 3); assert.match(DM.askAlly(G, 0, 1), /solo in due/);
  DM.leaveAlliance(G, 1, true); DM.declareWar(G, 0, 2); DM.makeAlly(G, 0, 3); assert.match(DM.askAlly(G, 0, 1), /solo in due/);
});

test('🤝 Ha paura di un vicino molto più forte: accetta; un po’ più forte: è indeciso e chiede i soldi, che passano subito', () => {
  let G = setup(); strong(G, 2, 60); assert.match(DM.askAlly(G, 0, 1), /accetta perché ha paura di/);
  G = setup(); strong(G, 2, 12); assert.match(DM.askAlly(G, 0, 1), /non hai niente da offrirgli/);
  cap(G, 0).inv.mon = 60000; assert.match(rand(0, () => DM.askAlly(G, 0, 1)), /in cambio vuole 20.000 soldi/);
  const d = DM.dealsOf(G, 0)[0]; assert.match(rand(.9, () => DM.askAlly(G, 0, 1)), /20.000 soldi/, 'la richiesta non cambia se la rifai');
  assert.match(DM.dealAnswer(G, d.id, true), /Hai pagato 20.000 soldi.*ora sono alleati/);
  assert.deepEqual([cap(G, 0).inv.mon, cap(G, 1).inv.mon], [40000, 20000]); assert.ok(DM.allied(G, 0, 1)); assert.equal(DM.dealsOf(G, 0).length, 0);
});

test('🤝 I minerali: solo quelli che hai, si portano in un suo edificio in più viaggi, e l’alleanza comincia alla fine', () => {
  const G = setup(); strong(G, 2, 12); cap(G, 0).inv.mat.ferro = 9000; rand(0, () => DM.askAlly(G, 0, 1));
  const d = DM.dealsOf(G, 0)[0]; assert.deepEqual([d.k, d.m, d.q], ['mat', 'ferro', 5000]);
  assert.match(DM.dealAnswer(G, d.id, true), /porta 5 t di ferro in un edificio qualsiasi .* entro il giro 32/);
  const s = cap(G, 1), c = DM.addUnit(G, 'C', 0, s.x + .5, s.y); c.cg = { mon: 0, mat: { ferro: 3000 } };
  assert.match(DM.unloadCargo(G, c, s, 'ferro'), /Consegnati 3 t su 5 t \(entro il giro 32\)/); assert.ok(!DM.allied(G, 0, 1));
  assert.match(DM.askAlly(G, 0, 1), /aspetta i minerali: consegnati 3 t su 5 t/);
  c.cg.mat.ferro = 2000; assert.match(DM.unloadCargo(G, c, s, 'ferro'), /ora sono alleati/); assert.ok(DM.allied(G, 0, 1)); assert.equal(s.inv.mat.ferro, 5000);
});

test('🤝 Passati i 12 giri l’accordo salta e il consegnato resta al bot', () => {
  const G = setup(); strong(G, 2, 12); cap(G, 0).inv.mat.ferro = 9000; rand(0, () => DM.askAlly(G, 0, 1)); DM.dealAnswer(G, DM.dealsOf(G, 0)[0].id, true);
  G.round = 32; DM.dealsTidy(G); assert.equal(DM.dealsOf(G, 0).length, 1); G.round = 33; DM.dealsTidy(G); assert.equal(DM.dealsOf(G, 0).length, 0);
  const n = G.news[G.news.length - 1]; assert.match(n.x, /è saltato: aveva ricevuto solo 0 kg su 5 t di ferro/); assert.deepEqual(n.to, [0]);
});

test('🤝 «Entra nella mia guerra»: accetti e sei in guerra col suo nemico', () => {
  const G = setup(); DM.declareWar(G, 2, 1); assert.match(rand(0, () => DM.askAlly(G, 0, 1)), /vuole che dichiari guerra a/);
  DM.dealAnswer(G, DM.dealsOf(G, 0)[0].id, true); assert.ok(DM.dipWar(G, 0, 2) && DM.allied(G, 0, 1));
});

test('🤝 Ti attaccano: il bot alleato entra in guerra entro 2 giri; se è troppo debole lo dice (una volta sola)', () => {
  const G = setup(); DM.makeAlly(G, 0, 1); DM.declareWar(G, 2, 0); rand(.1, () => DM.botDiplo(G, 1)); assert.ok(!DM.dipWar(G, 1, 2));
  G.round++; rand(.1, () => DM.botDiplo(G, 1)); assert.ok(DM.dipWar(G, 1, 2)); assert.match(G.news[G.news.length - 1].x, /mantiene la parola/);
  const H = setup(); DM.makeAlly(H, 0, 1); strong(H, 1, 1); strong(H, 2, 20); DM.declareWar(H, 2, 0); for (let i = 0; i < 3; i++) { H.round++; rand(.99, () => DM.botDiplo(H, 1)); }
  assert.ok(!DM.dipWar(H, 1, 2)); assert.equal(H.news.filter(n => /troppo debole/.test(n.x)).length, 1);
});

test('🤝 Tradire: chi lascia il bot mentre è in guerra non si allea più con lui per 40 giri, e gli altri si fidano di meno', () => {
  const G = setup(4); DM.makeAlly(G, 0, 1); DM.declareWar(G, 2, 1); assert.ok(DM.leaveIsBetrayal(G, 0));
  assert.match(DM.leaveAlliance(G, 0), /si sente tradito/); assert.match(DM.askAlly(G, 0, 1), /lo hai tradito, e non si fida fino al giro 60/);
  DM.declareWar(G, 2, 0); DM.declareWar(G, 2, 3); assert.equal(DM.botAllyView(G, 3, 0).s, 2); G.round = 60; assert.equal(DM.botAllyView(G, 3, 0).s, 3); assert.match(DM.askAlly(G, 0, 1), /alleati/);
});

test('🤝 Uscire in pace non è un tradimento, ma attaccarlo entro 10 giri sì', () => {
  const G = setup(); DM.makeAlly(G, 0, 1); assert.doesNotMatch(DM.leaveAlliance(G, 0), /tradito/);
  G.round += 9; assert.match(DM.declareWar(G, 0, 1), /tradito/);
  const H = setup(); DM.makeAlly(H, 0, 1); DM.leaveAlliance(H, 0); H.round += 10; assert.doesNotMatch(DM.declareWar(H, 0, 1), /tradito/);
});

test('🤝 Se non gli serve più avvisa, e dopo 3 giri se ne va senza rancore', () => {
  const G = setup(); DM.makeAlly(G, 0, 1); const turn = () => rand(.99, () => DM.botDiplo(G, 1)); turn(); G.round += 14; turn(); assert.equal(DM.botBye(G, 1), 0);
  G.round++; turn(); assert.equal(DM.botBye(G, 1), G.round + 3); assert.match(G.news[G.news.length - 1].x, /tra 3 giri lascia l’alleanza/);
  G.round += 2; turn(); assert.ok(DM.allied(G, 0, 1)); G.round++; turn(); assert.ok(!DM.allied(G, 0, 1)); assert.equal(G.ba.tr.length, 0);
});

test('🤝 Nei guai la propone lui: a te con una richiesta, a un altro bot subito', () => {
  const G = setup(); DM.declareWar(G, 2, 1); DM.declareWar(G, 2, 0); strong(G, 2, 9); rand(0, () => DM.botDiplo(G, 1));
  const r = G.reqs.find(z => z.k === 'ally'); assert.deepEqual([r.from, r.to], [1, [0]]); assert.match(DM.reqText(G, r), /Te lo chiede perché avete un nemico in comune/);
  DM.answerReq(G, r.id, 0, true); assert.ok(DM.allied(G, 0, 1));
  const H = setup(4); DM.declareWar(H, 0, 1); DM.declareWar(H, 0, 2); strong(H, 0, 9); rand(0, () => DM.botDiplo(H, 1)); assert.ok(DM.allied(H, 1, 2));
});

test('🤝 Restano solo alleati: il bot accetta di vincere insieme; due bot alleati rimasti soli vincono', () => {
  const G = setup(); DM.makeAlly(G, 0, 1); G.players[2].out = true; assert.match(DM.askWin(G, 0), /Vince l’alleanza/); assert.equal(G.phase, 'over'); assert.deepEqual(G.winners, [0, 1]);
  const H = setup(); DM.makeAlly(H, 1, 2); H.players[0].out = true; DM.botDiplo(H, 1); assert.deepEqual([H.phase, H.winners], ['over', [1, 2]]);
});

test('🤝 Un bot alleato manda le truppe contro chi sta vicino alle città dell’altro', () => {
  const G = setup(); DM.makeAlly(G, 0, 1); G.units = []; const c = cap(G, 0), e = DM.addUnit(G, 'T', 2, c.x + 2, c.y); assert.equal(DM.botAidFoes(G, 1, [e]).length, 0, 'non è in guerra');
  DM.declareWar(G, 1, 2); assert.deepEqual(DM.botAidFoes(G, 1, [e]), [e]); e.x = c.x + 9; assert.equal(DM.botAidFoes(G, 1, [e]).length, 0);
});

test('🤝 Fuori da Regni i bot non fanno alleanze, come prima', () => {
  const G = testGame({ np: 2 }); DM.setBot(G, 1, 'normale'); assert.match(DM.askAlly(G, 0, 1), /i bot non fanno alleanze/); assert.equal(G.ba, undefined);
});

test('🤝 Con 5 stati ci si può alleare in tre: il terzo deve convenire, e il bot che c’è già può dire di no', () => {
  const G = setup(5); DM.makeAlly(G, 0, 1); DM.declareWar(G, 0, 3); DM.declareWar(G, 3, 2);
  assert.match(DM.askAlly(G, 0, 2), /ora sono alleati/); assert.ok(DM.allied(G, 0, 2) && DM.allied(G, 1, 2));
  assert.match(DM.askAlly(G, 0, 4), /troppo grande \(coi bot al massimo 3 stati\)/);
  const H = setup(5); DM.makeAlly(H, 0, 1); DM.declareWar(H, 0, 3); DM.declareWar(H, 3, 2); strong(H, 1, 2); strong(H, 2, 7); assert.match(DM.askAlly(H, 0, 2), /non vuole: ha paura di/);
  const K = setup(5); DM.makeAlly(K, 0, 1); DM.declareWar(K, 1, 2); assert.match(DM.askAlly(K, 0, 2), /non vuole: è in guerra con/);
});

test('🤝 In tre con un altro giocatore vero: decide anche lui', () => {
  const G = setup(5); G.bots[4] = null; DM.makeAlly(G, 0, 4); DM.declareWar(G, 0, 3); DM.declareWar(G, 3, 1);
  assert.match(DM.askAlly(G, 0, 1), /Richiesta mandata/); const r = G.reqs[0]; assert.deepEqual(r.to, [4]); DM.answerReq(G, r.id, 4, true); assert.ok(DM.allied(G, 0, 1) && DM.allied(G, 4, 1));
  const H = setup(5); H.bots[4] = null; DM.makeAlly(H, 0, 1); assert.match(DM.askAlly(H, 0, 4), /Richiesta mandata/); assert.deepEqual(H.reqs[0].to, [4]);
});

test('🤝 In tre il bot aiuta tutti e due, e se se ne va gli altri restano alleati', () => {
  const G = setup(5); DM.makeAlly(G, 0, 1); DM.makeAlly(G, 0, 2); const turn = () => rand(.99, () => DM.botDiplo(G, 1)); DM.declareWar(G, 3, 2); G.round++; turn(); assert.ok(DM.dipWar(G, 1, 3));
  DM.makePeace(G, 1, 3); DM.makePeace(G, 2, 3); G.round += 20; turn(); G.round += 3; turn(); assert.ok(!DM.allied(G, 0, 1) && DM.allied(G, 0, 2));
});
