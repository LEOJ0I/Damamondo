// Alleanze: squadre, conquista (solo il territorio di chi ha le truppe vicino), spari, Bombe, mine e sottomarini,
// edifici degli alleati, permessi, richieste (i bot dicono di no), tradimento e vittoria insieme.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const nextRound = G => { const r = G.round; let n = 0; while (G.round === r && n++ < 10) DM.endTurn(G); };
const ally = (G, a, b) => { DM.askAlly(G, a, b); const r = G.reqs.find(z => z.from === a); r.to.forEach(o => DM.answerReq(G, r.id, o, true)); };

test('conquista: blocca solo chi possiede il territorio; si prende solo il suo; gli alleati non si conquistano', () => {
  const G = testGame({ np: 3 });
  // territorio del giocatore 2 attorno a (44, 22); una truppa del giocatore 3 vicino non conta più
  const city = DM.addSite(G, 1, 'citta', 44, 22); city.inv.mon = 1000;
  const u = DM.addUnit(G, 'S', 0, 44.5, 21.5);
  const other = DM.addUnit(G, 'S', 2, 45.5, 21.5);
  const acc3 = DM.addSite(G, 2, 'acc', 45.5, 22.5);
  const guard = DM.addUnit(G, 'S', 1, 46, 21);
  for (let i = 0; i < 4; i++) nextRound(G);
  assert.equal(DM.terrAt(G, 44.5, 21.5), 1, 'le truppe del padrone difendono');
  G.units = G.units.filter(v => v !== guard);
  for (let i = 0; i < 2; i++) nextRound(G);
  assert.equal(city.o, 0, 'il giocatore 3 vicino non impedisce la conquista del territorio del giocatore 2');
  assert.equal(acc3.o, 2, 'e il suo edificio non si prende');
  assert.ok(G.units.includes(other));
  // alleati: niente conquista
  const H = testGame({ np: 2 });
  ally(H, 0, 1);
  const c2 = DM.addSite(H, 1, 'citta', 44, 22); c2.inv.mon = 1000;
  DM.addUnit(H, 'S', 0, 44.5, 21.5);
  for (let i = 0; i < 5; i++) nextRound(H);
  assert.equal(c2.o, 1);
  assert.equal(DM.terrAt(H, 44.5, 21.5), 1);
});

test('richieste: alleanza a squadre (tutti devono dire sì), i bot dicono no, il no avvisa', () => {
  const G = testGame({ np: 4 });
  DM.setBot(G, 3, 'normale');
  assert.match(DM.askAlly(G, 0, 3), /dice di no/);
  assert.match(DM.askAlly(G, 0, 1), /Richiesta mandata a Giocatore 2/);
  assert.match(DM.askAlly(G, 0, 1), /già mandato/);
  const r = G.reqs[0];
  assert.deepEqual(DM.reqsFor(G, 1).map(z => z.id), [r.id]);
  assert.match(DM.answerReq(G, r.id, 1, true), /Giocatore 1 e Giocatore 2 ora sono alleati/);
  assert.ok(DM.allied(G, 0, 1) && !DM.allied(G, 0, 2));
  // il terzo entra: devono dire sì tutti e due
  DM.askAlly(G, 2, 0);
  const r2 = G.reqs[0];
  assert.deepEqual(r2.to.sort(), [0, 1]);
  assert.match(DM.answerReq(G, r2.id, 0, true), /si aspetta Giocatore 2/);
  assert.ok(!DM.allied(G, 2, 0));
  DM.answerReq(G, r2.id, 1, true);
  assert.ok(DM.allied(G, 2, 0) && DM.allied(G, 2, 1));
  // no
  const H = testGame({ np: 2 });
  DM.askAlly(H, 0, 1);
  assert.match(DM.answerReq(H, H.reqs[0].id, 1, false), /ha detto di no/);
  assert.ok(!H.reqs && !DM.allied(H, 0, 1));
  assert.deepEqual(H.news[H.news.length - 1].to, [0, 1]);
});

test('alleati: non si spara, la Bomba si può (la conferma la chiede lo schermo), le truppe aeree e navali usano gli edifici', () => {
  const G = testGame({ np: 2 });
  ally(G, 0, 1);
  const cap1 = DM.capitalOf(G, 1);
  const u = DM.addUnit(G, 'S', 0, 44, 20);
  G.p = 0;
  assert.equal(DM.shootTargets(G, cap1.x, cap1.y).length, 0);
  assert.ok(DM.allyAt(G, cap1.x, cap1.y));
  assert.match(DM.shootAt(G, u, { type: 'site', s: cap1, x: cap1.x, y: cap1.y }), /tuo alleato/);
  const cap0 = DM.capitalOf(G, 0);
  assert.deepEqual(DM.bombAllies(G, cap0, 'bomba', { type: 'site', s: cap1, x: cap1.x, y: cap1.y }), [1]);
  // Aereo Carro: parte dal mio Aeroporto e atterra in quello dell'alleato
  const a0 = G.sites.find(s => s.o === 0 && s.k === 'aer'), a1 = G.sites.find(s => s.o === 1 && s.k === 'aer');
  assert.ok(a0 && a1);
  a1.x = a0.x + 6; a1.y = a0.y; a1.par = undefined;
  const plane = DM.addUnit(G, 'A', 0, a0.x, a0.y);
  G.moved = 0;
  assert.match(DM.moveUnit(G, plane, a1.x, a1.y), /Mossa completata/);
  assert.ok(Math.hypot(plane.x - a1.x, plane.y - a1.y) < .05);
  // si schiera anche vicino alla Città di un alleato
  const c1 = DM.addSite(G, 1, 'citta', 40, 30);
  G.players[0].res.S = 1;
  assert.match(DM.deploy(G, 'S', 40.5, 30), /schierato/);
});

test('permesso per chi non è alleato: chiedere, usare, togliere (le truppe escono)', () => {
  const G = testGame({ np: 2 });
  const a0 = G.sites.find(s => s.o === 0 && s.k === 'aer'), a1 = G.sites.find(s => s.o === 1 && s.k === 'aer');
  a1.x = a0.x + 6; a1.y = a0.y; a1.par = undefined;
  const plane = DM.addUnit(G, 'A', 0, a0.x, a0.y);
  G.p = 0; G.moved = 0;
  assert.match(DM.moveUnit(G, plane, a1.x, a1.y), /atterra solo in un Aeroporto tuo/);
  assert.match(DM.askUse(G, 0, a1), /Richiesta mandata/);
  assert.match(DM.reqText(G, G.reqs[0]), /chiede di usare il tuo Aeroporto/);
  assert.match(DM.answerReq(G, G.reqs[0].id, 1, true), /fa usare il suo Aeroporto/);
  assert.ok(DM.canUseSite(G, 0, a1));
  assert.match(DM.moveUnit(G, plane, a1.x, a1.y), /Mossa completata/);
  assert.match(DM.revokePerm(G, a1, 0), /non fa più usare/);
  assert.ok(!DM.canUseSite(G, 0, a1));
  assert.ok(Math.hypot(plane.x - a1.x, plane.y - a1.y) > .3, 'l’Aereo Carro è uscito dall’Aeroporto');
});

test('tradimento: subito, lo sanno tutti, le truppe dentro gli edifici dell’altro escono; le squadre da 3 restano', () => {
  const G = testGame({ np: 3 });
  ally(G, 0, 1); ally(G, 2, 0);
  const cap1 = DM.capitalOf(G, 1);
  const s = DM.addUnit(G, 'S', 0, cap1.x, cap1.y);
  const msg = DM.leaveAlliance(G, 0);
  assert.match(msg, /Giocatore 1 è uscito dall’alleanza con Giocatore 2 e Giocatore 3/);
  assert.ok(Math.hypot(s.x - cap1.x, s.y - cap1.y) > .3);
  assert.ok(DM.allied(G, 1, 2) && !DM.allied(G, 0, 1));
  DM.leaveAlliance(G, 1);
  assert.ok(!DM.allied(G, 1, 2) && !G.al, 'chi resta da solo non è più in squadra');
});

test('vittoria insieme: solo quando restano alleati, tutti d’accordo; mine e sottomarini alleati', () => {
  const G = testGame({ np: 3 });
  ally(G, 0, 1);
  assert.match(DM.askWin(G, 0), /soltanto alleati/);
  DM.eliminate(G, 2);
  assert.equal(G.phase, 'play', 'restano due alleati: la partita continua');
  assert.ok(DM.onlyAllies(G));
  assert.match(DM.askWin(G, 1), /Richiesta mandata a Giocatore 1/);
  assert.match(DM.answerReq(G, G.reqs[0].id, 0, true), /Vince l’alleanza/);
  assert.equal(G.phase, 'over');
  assert.deepEqual(G.winners, [0, 1]);
  // mine: quella di un alleato non scoppia
  const H = testGame({ np: 2 });
  ally(H, 0, 1);
  H.mines = [{ o: 1, x: 20, y: 20 }];
  const A = [DM.addUnit(H, 'S', 0, 18, 20)];
  assert.equal(DM.mineOnPath(H, A, 18, 20, [[4, 0]]), null);
  DM.leaveAlliance(H, 0);
  assert.ok(DM.mineOnPath(H, A, 18, 20, [[4, 0]]));
  // salvataggio: le alleanze restano
  const S = DM.newGame({}, 3); DM.setPlayers(S, 2); S.al = [1, 1]; S.perm = [{ s: 1, o: 0 }];
  const K = DM.deserialize(DM.serialize(S));
  assert.deepEqual(K.perm, S.perm);
  assert.ok(DM.allied(K, 0, 1));
});
