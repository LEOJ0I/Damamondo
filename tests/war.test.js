// 🧪 Guerra e pace (Laboratorio): all'inizio nessuno è in guerra; la guerra si dichiara, la pace si fa in due;
// i bot dichiarano guerra a tutti e non fanno la pace; senza guerra non si spara, non si bombarda, non si conquista.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const nextRound = G => { const r = G.round; let n = 0; while (G.round === r && n++ < 10) DM.endTurn(G); };

test('guerra e pace: senza guerra non si spara e non si conquista; la guerra si dichiara; la pace si fa in due', () => {
  const G = testGame({ np: 3 });
  assert.equal(DM.dipSetup(G), '');   // nessun bot: nessuno in guerra
  assert.ok(DM.noWar(G, 0, 1) && DM.atPeace(G, 0, 1));
  const cap1 = DM.capitalOf(G, 1), u = DM.addUnit(G, 'S', 0, cap1.x + 1, cap1.y);
  G.p = 0;
  assert.match(DM.shootAt(G, u, { type: 'site', s: cap1, x: cap1.x, y: cap1.y }), /Non sei in guerra con Giocatore 2/);
  const cap0 = DM.capitalOf(G, 0); cap0.inv.mat.bomba = 1;
  const b = DM.launchBombAt(G, cap0, 'bomba', { type: 'site', s: cap1, x: cap1.x, y: cap1.y });
  assert.ok(/Non sei in guerra/.test(b) || /portata|Bomba/.test(b));
  // la guerra: subito, lo sanno tutti
  G.p = 0;
  assert.match(DM.declareWar(G, 0, 1), /Giocatore 1 dichiara guerra a Giocatore 2/);
  assert.match(DM.declareWar(G, 1, 0), /già in guerra/);
  assert.ok(DM.dipWar(G, 0, 1) && !DM.noWar(G, 0, 1) && DM.noWar(G, 0, 2));
  // la pace: la propone uno, l'altro accetta
  assert.match(DM.askPeace(G, 0, 1), /Richiesta mandata/);
  const r = G.reqs.find(z => z.k === 'peace');
  assert.match(DM.reqText(G, r), /propone la pace/);
  assert.match(DM.answerReq(G, r.id, 1, true), /hanno fatto la pace/);
  assert.ok(DM.noWar(G, 0, 1));
  assert.match(DM.askPeace(G, 0, 1), /Non siete in guerra/);
  // si salva e si riapre (su una mappa vera: quelle dei test non si salvano)
  const R = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 7), spots = [];
  DM.setPlayers(R, 2);
  for (let y = 4; y < 38 && spots.length < 2; y++) for (let x = 4; x < 56 && spots.length < 2; x++) {
    if (DM.bAt(R, x, y) === 'P' && !DM.capitalSpotError(R, x, y, 2) && !spots.some(q => Math.hypot(q[0] - x, q[1] - y) < 15)) spots.push([x, y]);
  }
  for (const [x, y] of spots) { DM.chooseKit(R, 0); DM.placeCapital(R, x, y); }
  DM.dipSetup(R);
  DM.declareWar(R, 1, 0);
  const H = DM.deserialize(DM.serialize(R));
  assert.ok(H.dip && DM.dipWar(H, 0, 1));
  // conquista: senza guerra il territorio non si prende, in guerra sì
  const K = testGame({ np: 2 }); DM.dipSetup(K);
  const c = DM.addSite(K, 1, 'citta', 44, 22); c.inv.mon = 1000;
  DM.addUnit(K, 'S', 0, 44.5, 21.5);
  for (let i = 0; i < 5; i++) nextRound(K);
  assert.equal(c.o, 1);
  DM.declareWar(K, 0, 1);
  for (let i = 0; i < 5; i++) nextRound(K);
  assert.equal(c.o, 0, 'in guerra si conquista');
});

test('guerra e pace: i bot dichiarano guerra a tutti e non fanno la pace; gli alleati non si dichiarano guerra, l’alleanza finisce la guerra', () => {
  const G = testGame({ np: 3 });
  DM.setBot(G, 2, 'normale');
  assert.match(DM.dipSetup(G), /dichiara guerra a tutti/);
  assert.ok(DM.dipWar(G, 2, 0) && DM.dipWar(G, 2, 1) && DM.noWar(G, 0, 1));
  assert.match(DM.askPeace(G, 0, 2), /i bot non fanno la pace/);
  // alleati
  DM.declareWar(G, 0, 1);
  DM.askAlly(G, 0, 1);
  DM.answerReq(G, G.reqs.find(z => z.k === 'ally').id, 1, true);
  assert.ok(DM.allied(G, 0, 1) && !DM.dipWar(G, 0, 1));
  assert.match(DM.declareWar(G, 0, 1), /tuo alleato/);
  // chi esce dall'alleanza non è in guerra: per attaccare deve dichiararla
  DM.leaveAlliance(G, 0);
  assert.ok(DM.noWar(G, 0, 1));
  // senza Laboratorio (G.dip spento) si gioca come sempre
  const H = testGame({ np: 2 });
  assert.ok(!DM.noWar(H, 0, 1) && !DM.atPeace(H, 0, 1));
  assert.equal(DM.declareWar(H, 0, 1), '');
});

test('guerra e pace: i bot giocano lo stesso (sono in guerra con tutti)', () => {
  const G = testGame({ np: 2 });
  DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
  DM.dipSetup(G);
  assert.ok(DM.dipWar(G, 0, 1));
  for (let t = 0; t < 6 && G.phase === 'play'; t++) { DM.botPlayTurn(G); DM.endTurn(G); }
  assert.equal(G.phase, 'play');
});
