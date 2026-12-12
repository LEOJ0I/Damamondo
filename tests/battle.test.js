// La Battaglia (🧪 Laboratorio): grandezze, prezzi, campo di battaglia, negozio a punti, schieramento nascosto, rinforzi, fine.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM } = require('./helpers');

function bgame(mode, k = 'piccola', np = 2, seed = 7) {
  const G = DM.newGame({ mode: mode === 'normale' ? undefined : mode, bat: k, sz: DM.BATTLE_SIZES[k].sz }, seed);
  DM.setPlayers(G, np);
  DM.battleSetup(G, k);
  return G;
}
// un posto libero nella zona di partenza del giocatore di turno
const spot = (G, t) => DM.battleSpots(G, G.p, t || 'S')[0];
const seeded = n => { let s = n; DM.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

test.after(() => { DM.rand = Math.random; DM.newGame({}, 1); });

test('Battaglia: grandezze, misura della mappa, limiti di mosse e spari', () => {
  for (const [k, pts, w, lim] of [['piccola', 50, 30, 8], ['media', 100, 60, 12], ['grande', 200, 90, 16]]) {
    const G = bgame('medioevo', k);
    assert.deepEqual([G.players[0].pts, DM.W, Math.round(DM.H), DM.moveLimit(1), DM.shotLimit(1)], [pts, w, Math.round(w * .7), lim, lim], k);
    assert.equal(G.phase, 'play'); assert.ok(G.bat.dep);
    assert.equal(G.sites.length, 0, 'niente città');
  }
  DM.newGame({}, 1);
  assert.equal(DM.batLim, 0, 'fuori dalla Battaglia i limiti tornano normali');
  assert.notEqual(DM.moveLimit(1), 8);
});

test('Battaglia: i prezzi (costo diviso quello della truppa base, il Drago 35) e le truppe che non ci sono', () => {
  bgame('medioevo');
  assert.deepEqual(['S', 'F', 'K', 'P', 'M', 'E'].map(DM.battlePrice), [1, 1, 3, 8, 3, 35]);
  let G = bgame('medioevo');
  const keys = DM.battleKeys(G);
  for (const t of ['C', 'X', 'Q']) assert.ok(!keys.includes(t), t + ' non si compra');   // Carro, Cocca (da carico), Ariete
  G = bgame('normale');
  assert.deepEqual(['S', 'N', 'E', 'T', 'U'].map(DM.battlePrice), [1, 3, 15, 25, 4]);
  assert.ok(!DM.battleKeys(G).includes('A'), 'niente Aereo Carro');
});

test('Battaglia: il campo (fiume con i ponti, colline, boschi) è sempre lo stesso con lo stesso numero', () => {
  const G = bgame('medioevo', 'piccola', 2, 7), H = bgame('medioevo', 'piccola', 2, 7);
  const cnt = {};
  for (let y = .25; y < DM.H; y += .5) for (let x = .25; x < DM.W; x += .5) { const b = DM.bAt(G, x, y); cnt[b] = (cnt[b] || 0) + 1; assert.equal(DM.bAt(H, x, y), b); }
  assert.ok(cnt.P > cnt.G && cnt.P > (cnt.M || 0), 'soprattutto pianura');
  assert.ok(G.map.bat.river && cnt.F > 0, 'con il numero 7 c’è il fiume');
  assert.ok(G.bridges.length >= 2 && G.bridges.every(b => b.o === -1 && b.lv === 2), 'ponti di livello 2 di nessuno');
  const b = G.bridges[0];
  assert.ok(DM.canStand(G, 'K', (b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2), 'sul ponte passano anche i Cavalieri');
});

test('Battaglia: negozio a punti, zona di partenza, distanza tra le truppe, ridare indietro e togliere', () => {
  const G = bgame('medioevo');
  assert.match(DM.battleBuy(G, 'K'), /comprat.*Ti restano 47 punti/);
  assert.equal(G.players[0].res.K, 1);
  G.players[0].pts = 2; assert.match(DM.battleBuy(G, 'K'), /Non hai abbastanza punti: Cavaliere in armatura ne costa 3, ne hai 2/); G.players[0].pts = 47;
  assert.match(DM.battleRefund(G, 'K'), /ridato indietro: ti restano 50 punti/);
  for (let i = 0; i < 3; i++) DM.battleBuy(G, 'S');
  assert.match(DM.deploy(G, 'S', DM.W / 2, DM.H / 2), /solo nella tua zona di partenza.*sinistro/);
  const [x, y] = spot(G);
  assert.match(DM.deploy(G, 'S', x, y), /schierat/);
  assert.match(DM.deploy(G, 'S', x + .3, y), /Troppo vicino/);
  const u = G.units[0];
  assert.match(DM.moveUnit(G, u, x + 1, y), /Prima si schierano le truppe/);
  assert.match(DM.battleTake(G, u), /tornat.*riserva/);
  assert.equal(G.players[0].res.S, 3); assert.equal(G.units.length, 0);
  assert.match(DM.endTurn(G), /Schiera almeno una truppa/);
});

test('Battaglia: schieramento nascosto, poi «Pronto» e si comincia', () => {
  const G = bgame('medioevo');
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G));
  assert.match(DM.endTurn(G), /pronto\. Ora schiera Giocatore 2/);
  assert.equal(G.p, 1); assert.ok(G.bat.dep);
  const a = G.units[0];
  assert.ok(DM.hiddenFrom(G, a, 1), 'Giocatore 2 non vede le truppe di Giocatore 1');
  DM.battleBuy(G, 'F'); DM.deploy(G, 'F', ...spot(G, 'F'));
  assert.ok(DM.inBattleZone(G, 1, G.units[1].x, G.units[1].y) && G.units[1].x > DM.W - 3, 'Giocatore 2 sul lato destro');
  assert.match(DM.endTurn(G), /la battaglia comincia! Tocca a Giocatore 1/);
  assert.ok(!G.bat.dep); assert.equal(G.p, 0); assert.equal(G.round, 1);
  assert.ok(!DM.hiddenFrom(G, a, 1), 'adesso si vede tutto');
  assert.match(DM.moveUnit(G, a, a.x + 1, a.y), /Mossa completata/);
});

test('Battaglia: i rinforzi entrano dalla zona di partenza e si muovono dal turno dopo; chi resta senza truppe perde', () => {
  const G = bgame('medioevo');
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G)); DM.endTurn(G);
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G)); DM.endTurn(G);
  assert.match(DM.battleRefund(G, 'S'), /solo durante lo schieramento/);
  DM.battleBuy(G, 'K');
  assert.match(DM.deploy(G, 'K', ...spot(G, 'K')), /rinforzo/);
  const r = G.units.find(u => u.rf);
  assert.ok(r.m && r.s, 'il rinforzo in questo turno non si muove e non spara');
  // Giocatore 2 spende tutto e perde l'unica truppa: ha perso
  G.players[1].pts = 0;
  G.units.filter(u => u.o === 1).forEach(u => { u.hp = 0; });
  DM.cleanupDead(G);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 0);
});

test('Battaglia: allo scadere dei giri vince chi ha più punti di truppe in campo; niente territori, il Drago va da solo', () => {
  const G = bgame('medioevo');
  DM.battleBuy(G, 'K'); DM.deploy(G, 'K', ...spot(G, 'K')); DM.endTurn(G);
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G)); DM.endTurn(G);
  assert.ok(G.terr.every(c => c < 0), 'nessun territorio');
  G.bat.rounds = 2;
  for (let i = 0; i < 4 && G.phase === 'play'; i++) DM.endTurn(G);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 0, 'il Cavaliere (3 punti) batte il Fante (1)');
  // il Drago senza Mago non torna nella Tana (non c'è)
  const H = bgame('medioevo');
  H.players[0].pts = 40; DM.battleBuy(H, 'E'); DM.deploy(H, 'E', ...spot(H, 'E'));
  DM.endTurn(H); DM.battleBuy(H, 'S'); DM.deploy(H, 'S', ...spot(H)); DM.endTurn(H);
  const d = H.units.find(u => u.t === 'E'), x0 = d.x;
  assert.match(DM.moveUnit(H, d, d.x + 3, d.y), /Mossa completata/);
  DM.endTurn(H);
  assert.ok(H.units.includes(d) && !d.zz && d.x > x0, 'il Drago resta dove è e non dorme');
});

test('Battaglia: i bot comprano un esercito misto, lo schierano e combattono fino alla fine', () => {
  seeded(4242);
  const G = bgame('medioevo', 'piccola', 2, 3);
  DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
  for (let i = 0; i < 2; i++) { DM.botPlayTurn(G); DM.endTurn(G); }
  assert.ok(!G.bat.dep);
  for (const o of [0, 1]) {
    const mine = G.units.filter(u => u.o === o);
    assert.ok(mine.length >= 15, 'un esercito intero');
    assert.ok(new Set(mine.map(u => u.t)).size >= 3, 'truppe diverse');
    assert.ok(mine.every(u => DM.inBattleZone(G, o, u.x, u.y)), 'tutte nella zona di partenza');
    assert.ok(G.players[o].pts < DM.battleCheapest(G), 'i punti spesi');
  }
  let n = 0;
  while (G.phase === 'play' && n++ < 400) { DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G); }
  assert.equal(G.phase, 'over');
  assert.ok(G.round <= G.bat.rounds + 1);
});

test('Battaglia: si salva e si riapre (anche durante lo schieramento)', () => {
  const G = bgame('polvere', 'media', 3);
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G));
  const H = DM.deserialize(DM.serialize(G));
  assert.deepEqual([H.bat.k, H.bat.dep, H.players[0].pts, H.units.length, H.bridges.length], ['media', true, 99, 1, G.bridges.length]);
  assert.equal(DM.moveLimit(1), 12);
  assert.equal(DM.saveSummary(DM.serialize(G)).bat, 'media');
});
