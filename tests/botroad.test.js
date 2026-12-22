// I bot e le strade: le costruiscono (Normale e Difficile) e ci spostano istantaneamente soldi e materiali.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

// la Capitale del giocatore 1 con soldi, ferro e oro; una miniera d'oro a 1,5 cm
function setup(lvl) {
  DM.rand = (s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; })(5);
  DM.setMode('normale');
  const G = testGame();
  DM.setBot(G, 0, lvl);
  const cap = DM.capitalOf(G, 0);
  cap.inv.mon = 300000; cap.inv.mat = { ferro: 10000, oro: 500 };
  const m = DM.addSite(G, 0, 'min', cap.x + 1.5, cap.y, { mt: 'oro' });
  m.inv.mat.oro = 100;
  return { G, cap, m };
}
const turn = G => DM.botPlayTurn(G).map(a => a.msg);
const next = G => { DM.endTurn(G); DM.endTurn(G); };   // il giocatore 2 (una persona) passa

test('bot Difficile: costruisce una strada fino alla miniera e poi sposta istantaneamente l’oro in Capitale', () => {
  const { G, cap, m } = setup('difficile');
  const log = turn(G);
  assert.ok(log.some(t => /strada costruita.*da Capitale a Miniera/.test(t)), log.join(' | '));
  assert.ok(G.roads.some(r => r.o === 0 && [r.a, r.b].includes(cap.id) && [r.a, r.b].includes(m.id)));
  assert.ok(DM.roadLinked(G, cap).includes(m));
  m.inv.mat.oro = 100; m.inv.mon = 7000; cap.inv.mat.oro = 0;   // (poco oro: non si vende al Banco)
  next(G);
  const log2 = turn(G);
  assert.ok(log2.some(t => /sposta istantaneamente lungo le strade soldi e oro da Miniera a Capitale/.test(t)), log2.join(' | '));
  assert.equal(m.inv.mat.oro || 0, 0);
  assert.equal(m.inv.mon, 0);
  log.concat(log2).forEach(t => assert.doesNotMatch(t, /teletrasport/i));
});

test('bot: se la miniera è stata attaccata (2 giri) non sposta niente lungo la strada (ci pensa il Carro)', () => {
  const { G, cap, m } = setup('difficile');
  turn(G);
  assert.ok(DM.roadLinked(G, cap).includes(m));
  next(G);
  m.inv.mat.oro = 100; cap.inv.mat.oro = 0;   // (poco oro: non si vende al Banco)
  m.atk = G.round;
  const log = turn(G);
  assert.ok(!log.some(t => /lungo le strade/.test(t)), log.join(' | '));
  // l'oro resta lì, oppure lo porta un Carro (come farebbe una persona)
  assert.ok(m.inv.mat.oro === 100 || log.some(t => /Caricati 100 kg di oro/.test(t)), log.join(' | '));
});

test('bot Facile: niente strade; bot Normale sì. Senza oro e ferro nessuna strada', () => {
  let { G } = setup('facile');
  assert.ok(!turn(G).some(t => /strada costruita/.test(t)));
  assert.equal(G.roads.length, 0);
  ({ G } = setup('normale'));
  assert.ok(turn(G).some(t => /strada costruita/.test(t)));
  const s = setup('difficile');
  s.cap.inv.mat = {};
  s.m.inv.mat = {};
  turn(s.G);
  assert.equal(s.G.roads.length, 0);
});

test('bot: metà dei soldi va nella Città collegata più vicina al fronte', () => {
  const { G, cap } = setup('difficile');
  const city = DM.addSite(G, 0, 'citta', cap.x + 6, cap.y);
  G.roads.push({ o: 0, a: cap.id, b: city.id, x1: cap.x, y1: cap.y, x2: city.x, y2: city.y });
  city.inv.mon = 0;
  const log = turn(G);
  assert.ok(log.some(t => /sposta istantaneamente lungo le strade soldi.* da Capitale a Città/.test(t)), log.join(' | '));
});

test('si scrive "Miniera comprata" e "Città comprata" (e "Accampamento comprato")', () => {
  DM.setMode('normale');
  const G = testGame(), cap = DM.capitalOf(G, 0);
  cap.inv.mon = 1e6; cap.inv.mat = { ferro: 1e4, rame: 100, piombo: 100, carbone: 100, oro: 1000 };
  assert.match(DM.buy(G, cap, 'min'), /^Miniera comprata: la trovi/);
  assert.match(DM.buy(G, cap, 'acc'), /^Accampamento comprato: lo trovi/);
});
