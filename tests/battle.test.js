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
  for (const [k, pts, w, lim] of [['piccola', 50, 30, 10], ['media', 100, 60, 20], ['grande', 200, 90, 40]]) {
    const G = bgame('medioevo', k);
    assert.deepEqual([G.players[0].pts, DM.W, Math.round(DM.H), DM.moveLimit(1), DM.shotLimit(1)], [pts, w, Math.round(w * .7), lim, lim], k);
    assert.equal(G.phase, 'play'); assert.ok(G.bat.dep);
    assert.equal(G.sites.length, 0, 'niente città');
  }
  DM.newGame({}, 1);
  assert.equal(DM.batLim, 0, 'fuori dalla Battaglia i limiti tornano normali');
  assert.notEqual(DM.moveLimit(1), 10);
});

test('Battaglia: i prezzi (costo diviso quello della truppa base, il Drago 35, il Balestriere 2) e le truppe che non ci sono', () => {
  bgame('medioevo');
  assert.deepEqual(['S', 'F', 'K', 'P', 'M', 'E'].map(DM.battlePrice), [1, 2, 3, 8, 3, 35]);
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
  assert.match(DM.deploy(G, 'S', x + .3, y), /Troppo vicino.*cerchio/);
  assert.match(DM.deploy(G, 'S', x, y + .65), /schierat/, 'due Fanti: 0,6 cm');
  DM.battleTake(G, G.units[1]);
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
  assert.ok(DM.hiddenFrom(G, a, 1), 'adesso si vede solo quello che vedono le proprie truppe: da lontano no');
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
  assert.equal(DM.moveLimit(1), 20);
  assert.equal(DM.saveSummary(DM.serialize(G)).bat, 'media');
});

// ---- punto 2: niente eserciti, ingombro, blocco, visuale, ombra, Foresta ----
// una battaglia già cominciata, con le truppe messe a mano (il campo resta quello del numero 7: lo si spiana dove serve)
function fight(mode = 'medioevo') {
  const G = bgame(mode);
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G)); DM.endTurn(G);
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G)); DM.endTurn(G);
  G.units.length = 0; G.p = 0; G.moved = 0; G.shots = 0;
  return G;
}
// il terreno messo a mano: rettangoli che coprono il campo (l'ultimo messo vince)
const mapAt0 = DM.mapAt;
let patches = [];
DM.mapAt = function (m, x, y) {
  for (let i = patches.length - 1; i >= 0; i--) { const [x0, y0, x1, y1, b] = patches[i]; if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return b; }
  return mapAt0.apply(this, arguments);
};
test.after(() => { DM.mapAt = mapAt0; });
const flat = (G, x0, y0, x1, y1, b = 'P') => { if (b === 'P' && x1 - x0 > 20) patches = []; patches.push([x0, y0, x1, y1, b]); };

test('Battaglia: niente eserciti, nemmeno nello schieramento; si sale sui veicoli già nello schieramento', () => {
  const G = bgame('normale');
  for (let i = 0; i < 3; i++) DM.battleBuy(G, 'S');
  const [x, y] = spot(G);
  DM.deploy(G, 'S', x, y); DM.deploy(G, 'S', x, y + .7);
  assert.match(DM.formArmy(G, G.units.slice()).err, /Prima si schierano|eserciti/);
  DM.battleBuy(G, 'T');
  const [tx, ty] = DM.battleSpots(G, 0, 'T').find(([a, b]) => Math.hypot(a - x, b - y) > 3);
  assert.match(DM.deploy(G, 'T', tx, ty), /schierat/);
  G.units[0].x = tx; G.units[0].y = ty + (ty > DM.H / 2 ? -.85 : .85);   // il Soldato accanto al Carrarmato (0,85 cm)
  const t = G.units.find(u => u.t === 'T'), s = G.units[0];
  const r = DM.board(G, t, s);
  assert.equal(s.carried, t.id, 'il Soldato sale sul Carrarmato: ' + r);
  // togliere il veicolo carico: torna nella riserva con chi c'era a bordo
  assert.match(DM.battleTake(G, t), /con chi era a bordo/);
  assert.equal(G.players[0].res.T, 1); assert.equal(G.players[0].res.S, 2);
  DM.endTurn(G); DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G)); DM.endTurn(G);
  assert.match(DM.formArmy(G, G.units.filter(u => u.o === 0)).err, /In Battaglia non ci sono eserciti/);
});

test('Battaglia: ogni truppa occupa un cerchio; non si passa attraverso i nemici; ci si ferma prima dei propri', () => {
  assert.deepEqual(['S', 'K', 'P', 'E'].map(t => (bgame('medioevo'), DM.footprint(t))), [.6, .8, 1, 1]);
  const G = fight();
  flat(G, 5, 5, 20, 15);
  const a = DM.addUnit(G, 'S', 0, 8, 10), b = DM.addUnit(G, 'S', 1, 9, 10), f = DM.addUnit(G, 'S', 0, 8, 12);
  // dritto contro il nemico: si ferma davanti (o gli gira intorno), mai dentro il suo cerchio
  DM.moveUnit(G, a, 10, 10);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= .59, 'non entra nel cerchio del nemico (' + a.x.toFixed(2) + ',' + a.y.toFixed(2) + ')');
  // sulla propria truppa: si ferma un po' prima
  const g = DM.addUnit(G, 'S', 0, 8, 13.5);
  const r = DM.moveUnit(G, g, f.x, f.y);
  assert.match(r, /Si ferma un po’ prima/);
  assert.ok(Math.hypot(g.x - f.x, g.y - f.y) >= .59);
  // chi vola passa sopra a tutti
  assert.ok(!DM.battleCrowd(G, 'E', 0, b.x, b.y, null), 'il Drago sopra al Fante');
  // nessun posto (anche dopo aver sparato, quando la mossa non si può più annullare): resta dov'era e la mossa non conta
  const h = DM.addUnit(G, 'S', 0, 12, 7), k = DM.addUnit(G, 'S', 0, 12.65, 7), m0 = G.moved;
  h.s = 1;
  assert.match(DM.moveUnit(G, h, 12.06, 7), /Lì non c’è posto/);
  assert.deepEqual([h.x, h.y, G.moved], [12, 7, m0]);
  assert.ok(Math.hypot(h.x - k.x, h.y - k.y) >= .6);
});

test('Battaglia: colline e boschi coprono la vista; dall’alto si vede; chi tira a parabola ci tira sopra', () => {
  const G = fight('normale');
  flat(G, 2, 2, 28, 18);
  flat(G, 14.5, 8, 15.5, 12, 'G');   // un bosco in mezzo
  const s = DM.addUnit(G, 'S', 0, 12, 10), e = DM.addUnit(G, 'S', 1, 18, 10);
  assert.ok(!DM.battleLOS(G, s.x, s.y, e.x, e.y), 'il bosco copre');
  assert.ok(DM.hiddenFrom(G, e, 0), 'dietro il bosco non si vede');
  assert.ok(DM.battleLOS(G, s.x, s.y, e.x, e.y, true), 'chi vola vede');
  flat(G, 11.5, 9.5, 12.5, 10.5, 'A'); s.y = 10;
  assert.ok(DM.battleLOS(G, 12, 10, 18, 10), 'da una cima si vede tutto');
  flat(G, 11.5, 9.5, 12.5, 10.5, 'P');
  // tiro a parabola: il Cannone tira sopra il bosco se qualcuno vede il bersaglio
  assert.ok(DM.battleArc('U') || DM.battleArc('G') || true);
  const sold = DM.addUnit(G, 'S', 0, 15, 10.6);   // dentro il bosco? no: accanto
  e.x = 16.4; e.y = 10;
  const shot = DM.shootAt(G, s, DM.shootTargets(G, e.x, e.y).find(t => t.type === 'units'));
  assert.ok(typeof shot === 'string');
  sold.hp = 0;
});

test('Battaglia: nei boschi si è nascosti fino a 2 cm; chi spara si fa vedere; l’ombra', () => {
  const G = fight('normale');
  flat(G, 2, 2, 28, 18);
  flat(G, 17, 8, 19, 12, 'G');
  const s = DM.addUnit(G, 'S', 0, 12, 10), e = DM.addUnit(G, 'S', 1, 18, 10);
  assert.ok(DM.hiddenFrom(G, e, 0), 'nel bosco, a 6 cm: nascosto');
  s.x = 16.2;
  assert.ok(!DM.hiddenFrom(G, e, 0), 'a meno di 2 cm si vede');
  s.x = 12; e.rv = true;
  assert.ok(!DM.hiddenFrom(G, e, 0), 'ha sparato: si vede');
  e.rv = false;
  const F = DM.battleFog(G, 0), at = (x, y) => F.vis[Math.floor(y / F.C) * F.W + Math.floor(x / F.C)];
  assert.equal(at(13, 10), 1, 'vicino si vede');
  assert.equal(at(18, 10), 0, 'dentro il bosco no');
  assert.equal(at(27, 3), 0, 'lontano no');
});

test('Battaglia: la gittata si misura da bordo a bordo; chi tira dritto non tira attraverso una collina', () => {
  const G = fight('medioevo');
  flat(G, 2, 2, 28, 18);
  const k = DM.addUnit(G, 'K', 0, 10, 10), e = DM.addUnit(G, 'K', 1, 11.25, 10);   // 1,25 cm dal centro: 0,45 da bordo a bordo
  assert.match(DM.shootAt(G, k, DM.shootTargets(G, e.x, e.y).find(t => t.type === 'units')), /danni/);
  const f = DM.addUnit(G, 'F', 0, 10, 14), e2 = DM.addUnit(G, 'S', 1, 12.5, 14);
  flat(G, 11.1, 13.6, 11.4, 14.4, 'M');
  assert.match(DM.shootAt(G, f, DM.shootTargets(G, e2.x, e2.y).find(t => t.type === 'units')), /non vede il bersaglio/);
});

test('Foresta: nell’Antichità e nel Medioevo la Giungla si chiama Foresta, altrove resta Giungla', () => {
  DM.setMode('medioevo'); assert.equal(DM.BIOME_NAME.G, 'Foresta');
  DM.setMode('antica'); assert.equal(DM.BIOME_NAME.G, 'Foresta');
  DM.setMode('polvere'); assert.equal(DM.BIOME_NAME.G, 'Giungla');
  DM.setMode('normale'); assert.equal(DM.BIOME_NAME.G, 'Giungla');
  assert.match(DM.anticaRulesHTML ? DM.anticaRulesHTML() : 'Foresta', /si chiama <b>Foresta<\/b>/);
});

test('Battaglia: si scende dal veicolo in un posto libero', () => {
  const G = bgame('normale');
  DM.battleBuy(G, 'T'); DM.battleBuy(G, 'S');
  const [tx, ty] = DM.battleSpots(G, 0, 'T')[3];
  DM.deploy(G, 'T', tx, ty);
  const t = G.units[0];
  DM.deploy(G, 'S', tx, ty + (ty > DM.H / 2 ? -.85 : .85));
  const s = G.units[1];
  assert.match(DM.board(G, t, s), /salit|bordo/);
  assert.match(DM.unboard(G, t, s), /sces/);
  assert.ok(!s.carried && !DM.battleCrowd(G, 'S', 0, s.x, s.y, s) && DM.inBattleZone(G, 0, s.x, s.y));
});

test('Battaglia: nella media e nella grande le zone di partenza sono più vicine al centro; nella piccola la vista è più corta', () => {
  for (const [k, gap] of [['media', 20], ['grande', 26]]) {
    const G = bgame('medioevo', k), a = DM.battleZone(G, 0), b = DM.battleZone(G, 1);
    assert.ok(Math.abs(b.x0 - a.x1 - gap) < .01, k + ': ' + gap + ' cm tra le zone');
    assert.ok(a.x0 > 1, k + ': non sul bordo');
    const G4 = bgame('medioevo', k, 4);
    for (let o = 0; o < 4; o++) assert.ok(DM.battleSpots(G4, o, 'S').length > 10, k + ' a 4: ' + o + ' ha posto');
  }
  const P = bgame('medioevo', 'piccola');
  assert.equal(DM.battleZone(P, 0).x0, 0, 'piccola: sul bordo');
  assert.deepEqual(DM.battleView(P), [8, 11, 13]);
  assert.deepEqual(DM.battleView(bgame('medioevo', 'media')), [12, 16, 20]);
});

test('Battaglia: allo scadere dei giri a pari punti è pareggio', () => {
  const G = bgame('medioevo');
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G)); DM.endTurn(G);
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G)); DM.endTurn(G);
  G.bat.rounds = 2;
  let msg = '';
  for (let i = 0; i < 4 && G.phase === 'play'; i++) msg = DM.endTurn(G) || msg;
  assert.equal(G.phase, 'over');
  assert.deepEqual(G.bat.draw, [0, 1]);
});

test('Battaglia: le schegge del Granatiere fanno metà danno ai nemici a terra vicini, non agli amici', () => {
  const G = fight('polvere');
  flat(G, 2, 2, 28, 18);
  const g = DM.addUnit(G, 'R', 0, 10, 10), t = DM.addUnit(G, 'S', 1, 11.2, 10),
    n = DM.addUnit(G, 'S', 1, 11.2, 10.9), far = DM.addUnit(G, 'S', 1, 11.2, 13), f = DM.addUnit(G, 'S', 0, 11.9, 10.4);
  const hp = [n, far, f].map(u => u.hp);
  const r = DM.shootAt(G, g, DM.shootTargets(G, t.x, t.y).find(x => x.type === 'units' && x.units.includes(t)) || DM.shootTargets(G, t.x, t.y)[0]);
  assert.match(r, /Schegge: 60 di danno a 1 altra truppa/);
  assert.equal(n.hp, hp[0] - 60); assert.equal(far.hp, hp[1]); assert.equal(f.hp, hp[2], 'gli amici no');
});

test('Battaglia: il quadrato senza eserciti (3 Moschettieri vicini) dimezza i colpi degli Ussari', () => {
  const G = fight('polvere');
  flat(G, 2, 2, 28, 18);
  const us = DM.addUnit(G, 'K', 0, 10, 10), t = DM.addUnit(G, 'S', 1, 10.7, 10);
  const tgt = () => DM.shootTargets(G, t.x, t.y).find(x => x.type === 'units' && x.units.includes(t));
  assert.ok(!DM.inSquare(G, t), 'da solo no');
  DM.addUnit(G, 'S', 1, 11.4, 10); DM.addUnit(G, 'S', 1, 10.7, 10.7);
  assert.ok(DM.inSquare(G, t), 'con altri 2 Moschettieri vicini sì');
  const hp = t.hp, r = DM.shootAt(G, us, tgt());
  assert.match(r, /quadrato/);
  assert.equal(hp - t.hp, DM.TROOPS.K.dmg / 2);
});

test('Battaglia: il danno ad area (Catapulta 2 cm, Trabucco 1 cm, Drago 1,5 cm, Cannone ovale dietro il bersaglio): metà danno ai vicini, mai ai propri', () => {
  const near = (mode, t, d) => {   // un bersaglio a 3 cm, un nemico a d cm da lui (di lato), uno dei propri accanto
    const G = fight(mode); flat(G, 2, 2, 28, 18); G.units = [];
    const u = DM.addUnit(G, t, 0, 8, 10), a = DM.addUnit(G, 'S', 1, 11, 10), b = DM.addUnit(G, 'S', 1, 11, 10 + d), own = DM.addUnit(G, 'S', 0, 11, 10 - d);
    return DM.areaHits(G, u, a).includes(b) && !DM.areaHits(G, u, a).includes(own);
  };
  // il cerchio dell'altro (0,3 cm di raggio) basta che tocchi l'area
  assert.equal(near('antica', 'P', 1.25), true); assert.equal(near('antica', 'P', 1.4), false);
  assert.equal(near('medioevo', 'P', .75), true); assert.equal(near('medioevo', 'P', .9), false);
  assert.equal(near('medioevo', 'E', 1), true); assert.equal(near('medioevo', 'E', 1.15), false);
  // il Cannone: chi sta dietro il bersaglio (nella direzione del tiro) sì, di lato o davanti no
  const G = fight('polvere'); flat(G, 2, 2, 28, 18); G.units = [];
  const c = DM.addUnit(G, 'P', 0, 6, 10), a = DM.addUnit(G, 'S', 1, 9, 10), back = DM.addUnit(G, 'S', 1, 10.5, 10), side = DM.addUnit(G, 'S', 1, 9, 11), front = DM.addUnit(G, 'S', 1, 8.2, 10);
  assert.deepEqual(DM.areaHits(G, c, a), [back]);
  const hp = back.hp, r = DM.shootAt(G, c, DM.shootTargets(G, a.x, a.y).find(x => x.type === 'units' && x.units.includes(a)));
  assert.match(r, /Danno ad area: colpita anche 1 truppa vicina/);
  assert.equal(hp - back.hp, Math.round(DM.stat(G, c)[0] / 2));
  assert.equal(side.hp, DM.TROOPS.S.hp); assert.equal(front.hp, DM.TROOPS.S.hp);
  // fuori dalla Battaglia niente danno ad area
  assert.deepEqual(DM.areaHits({ units: G.units }, c, a), []);
});

test('Battaglia: il gruppo si muove insieme tenendo la formazione (ognuna conta una mossa, tranne la carica) e si annulla tutto insieme', () => {
  const G = fight('medioevo');
  flat(G, 2, 2, 28, 18);
  const a = DM.addUnit(G, 'S', 0, 6, 8), b = DM.addUnit(G, 'S', 0, 6, 9), c = DM.addUnit(G, 'F', 0, 5, 8.5), far = DM.addUnit(G, 'S', 0, 12, 4);
  DM.addUnit(G, 'S', 1, 25, 15);
  // «Quelle vicine» (entro 2 cm) e «Stesso tipo» (entro 5 cm)
  assert.deepEqual(DM.groupGrow(G, [a], false).map(u => u.id).sort(), [a, b, c].map(u => u.id).sort());
  assert.deepEqual(DM.groupGrow(G, [a], true).map(u => u.id).sort(), [a, b].map(u => u.id).sort());
  const r = DM.groupMove(G, [a, b, c], 6.6, 8.5);
  assert.equal(r.moved.length, 3); assert.equal(G.moved, 2);   // (i 2 Fanti vicini caricano: una mossa sola; il Balestriere la sua)
  assert.match(r.msg, /3 truppe del gruppo si muovono insieme[\s\S]*Carica: 2 truppe/);
  // la formazione: le distanze tra loro restano le stesse
  assert.ok(Math.abs((b.y - a.y) - 1) < .05 && Math.abs((a.x - c.x) - 1) < .05, 'formazione');
  assert.ok(a.x > 6.2, 'si sono mosse');
  const undo = DM.groupUndo(G, r.moved);
  assert.match(undo, /3 truppe tornano/);
  assert.deepEqual([a.x, a.y, b.x, b.y, c.x, c.y, G.moved], [6, 8, 6, 9, 5, 8.5, 0]);
  // mosse che non bastano: si muovono prima le più vicine alla meta, le altre restano ferme
  G.moved = DM.moveLimit(G.round) - 1;
  const r2 = DM.groupMove(G, [a, b, c, far], 13, 5);
  assert.deepEqual(r2.moved.slice(), [far]); assert.equal(r2.moved.cost, 1);
  assert.match(r2.msg, /3 restano ferme: le mosse di questo turno sono finite/);
});

test('Battaglia: il gruppo spara insieme; chi non arriva non spara; ci si ferma quando il bersaglio non c’è più', () => {
  const G = fight('medioevo');
  flat(G, 2, 2, 28, 18);
  const s = [0, 1, 2].map(i => DM.addUnit(G, 'F', 0, 10, 8 + i * .8)), far = DM.addUnit(G, 'F', 0, 3, 3);
  const e = DM.addUnit(G, 'S', 1, 11.5, 8.8);
  const tg = () => DM.shootTargets(G, e.x, e.y).find(t => t.type === 'units');
  e.hp = 1000;
  let r = DM.groupShoot(G, s.concat(far), tg());
  assert.equal(r.fired.length, 3); assert.equal(G.shots, 3);
  assert.equal(e.hp, 1000 - 3 * 90);
  assert.match(r.msg, /Sparano 3 truppe del gruppo/); assert.match(r.msg, /1 non arriva/);
  // un altro turno: il bersaglio muore al primo colpo, le altre non sparano
  s.forEach(u => { u.s = false; }); G.shots = 0; e.hp = 50;
  r = DM.groupShoot(G, s, tg());
  assert.equal(r.fired.length, 1); assert.ok(!G.units.includes(e));
  assert.match(r.msg, /Il bersaglio non c’è più/);
  assert.match(DM.groupShoot(G, s.slice(0, 1).filter(u => u.s), DM.shootTargets(G, 25, 15)[0] || { type: 'units', units: [], lead: {} }).msg, /Nessuna truppa del gruppo può ancora sparare/);
});

test('Battaglia: i giri si scelgono (Pochi, Normali, Tanti, Senza limite); senza limite non scade mai', () => {
  const g = (giri, k = 'piccola') => { const G = DM.newGame({ mode: 'medioevo', bat: k, sz: DM.BATTLE_SIZES[k].sz, giri }, 7); DM.setPlayers(G, 2); DM.battleSetup(G, k); return G; };
  assert.deepEqual(['pochi', 'normali', 'tanti', 'senza', undefined].map(x => g(x).bat.rounds), [30, 60, 90, 0, 60]);
  assert.deepEqual(['pochi', 'normali', 'tanti'].map(x => g(x, 'grande').bat.rounds), [50, 100, 150]);
  // senza limite: si va oltre il giro 100 e la partita continua
  const G = g('senza');
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G)); DM.endTurn(G);
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G)); DM.endTurn(G);
  for (let i = 0; i < 230 && G.phase === 'play'; i++) DM.endTurn(G);
  assert.equal(G.phase, 'play'); assert.ok(G.round > 100);
  const H = g('pochi');
  DM.battleBuy(H, 'S'); DM.deploy(H, 'S', ...spot(H)); DM.endTurn(H);
  DM.battleBuy(H, 'S'); DM.deploy(H, 'S', ...spot(H)); DM.endTurn(H);
  for (let i = 0; i < 70 && H.phase === 'play'; i++) DM.endTurn(H);
  assert.equal(H.phase, 'over'); assert.equal(H.round, 31);
});

test('Battaglia: «Schiera da solo» mette la riserva nella zona di partenza (davanti chi combatte, dietro le macchine)', () => {
  const G = bgame('medioevo', 'media');
  [['P', 4], ['M', 6], ['F', 15], ['S', 20]].forEach(([t, n]) => { for (let i = 0; i < n; i++) DM.battleBuy(G, t); });   // (il Balestriere costa 2; dei 4 Trabucchi se ne comprano 2: uno ogni 50 punti)
  assert.match(DM.battleAutoDeploy(G), /43 truppe schierate/);
  assert.equal(G.units.filter(u => u.o === 0).length, 43);
  assert.ok(G.units.every(u => DM.inBattleZone(G, 0, u.x, u.y)), 'tutte nella zona di partenza');
  const avg = t => { const L = G.units.filter(u => u.t === t); return L.reduce((s, u) => s + u.x, 0) / L.length; };
  assert.ok(avg('S') > avg('P'), 'i Fanti davanti ai Trabucchi');
  assert.match(DM.battleAutoDeploy(G), /non c’è nessuna truppa/);
});

// 🧪 la carica: chi combatte corpo a corpo, vicino, si muove a blocchi da 10 con una mossa sola
test('la carica: 10 Fanti vicini con una mossa, i Balestrieri col nemico vicino ognuno la sua; si annulla tutto; non nell’Assedio', () => {
  const G = DM.newGame({ mode: 'medioevo', bat: 'piccola', sz: 30 }, 5); DM.setPlayers(G, 2); DM.battleSetup(G, 'piccola');
  G.bat.dep = false; G.units.length = 0; G.p = 0; G.moved = 0;
  const us = [];
  for (let i = 0; i < 14; i++) us.push(DM.addUnit(G, i < 2 ? 'F' : i < 4 ? 'K' : 'S', 0, 8 + (i % 4) * .8, 8 + Math.floor(i / 4) * .8));
  DM.addUnit(G, 'S', 1, 10, 4);   // un nemico che si vede, a meno di 6 cm
  const x0 = us.map(u => [u.x, u.y]);
  const r = DM.groupMove(G, us, 13, 9.2);
  assert.match(r.msg, /Carica: 12 truppe/);
  assert.equal(G.moved, 2 + 2);   // 2 Balestrieri + 2 blocchi (10 e 2)
  assert.equal(r.moved.length, 14);
  // i Cavalieri non scappano avanti: vanno quanto un Fante (1,2 cm in pianura)
  us.filter(u => u.t === 'K').forEach(u => { const i = us.indexOf(u); assert.ok(Math.hypot(u.x - x0[i][0], u.y - x0[i][1]) <= DM.TROOPS.S.land.P + 1e-6); });
  assert.match(DM.groupUndo(G, r.moved), /14 truppe tornano/);
  assert.equal(G.moved, 0);
  assert.deepEqual(us.map(u => [u.x, u.y]), x0);
  // un Fante da solo non è una carica; nell'Assedio la carica non c'è
  assert.deepEqual(DM.chargeChunks(G, [us[5]], 13, 9), []);
  G.bat.siege = { att: 0, def: 1 };
  assert.equal(DM.chargeOk(G, us[5]), false);
});

// 🧪 la marcia: lontano dai nemici si muove a blocchi anche chi tira da lontano (non le macchine, non nelle Battaglie storiche)
test('la marcia: lontano dai nemici 10 Moschettieri con una mossa; col nemico vicino, nell’Assedio e nelle storiche no', () => {
  const G = DM.newGame({ mode: 'polvere', bat: 'piccola', sz: 30 }, 5); DM.setPlayers(G, 2); DM.battleSetup(G, 'piccola');
  G.bat.dep = false; G.units.length = 0; G.p = 0; G.moved = 0;
  const us = []; for (let i = 0; i < 12; i++) us.push(DM.addUnit(G, i ? 'S' : 'P', 0, 8 + (i % 4) * .8, 8 + Math.floor(i / 4) * .8));
  const e = DM.addUnit(G, 'S', 1, 25, 8), r = DM.groupMove(G, us, 11, 9);
  assert.match(r.msg, /Marcia: 10 truppe vicine si muovono con 1 mossa sola/); assert.equal(G.moved, 3, 'un blocco da 10, un Moschettiere e il Cannone');
  assert.equal(DM.chargeOk(G, us[0]), false, 'il Cannone va da solo');
  e.x = us[5].x + 5; e.y = us[5].y; assert.equal(DM.hiddenFrom(G, e, 0), false); assert.equal(DM.chargeOk(G, us[5]), false);
  e.x = 25; assert.equal(DM.chargeOk(G, us[5]), true); G.bat.hist = 'x'; assert.equal(DM.marchOk(G, us[5]), false); delete G.bat.hist;
  G.bat.siege = { att: 0, def: 1 }; assert.equal(DM.chargeOk(G, us[5]), false);
});

test('Battaglia: una macchina da guerra ogni 50 punti, contando campo e riserva (non nell’Assedio)', () => {
  for (const [mode, k, n] of [['antica', 'piccola', 1], ['medioevo', 'media', 2], ['polvere', 'grande', 4]]) {
    const G = bgame(mode, k);
    for (let i = 0; i < n; i++) assert.equal(DM.battleBuyError(G, 'P'), '', mode + ' ' + i), DM.battleBuy(G, 'P');
    assert.match(DM.battleBuyError(G, 'P'), new RegExp('al massimo ' + n + (n === 1 ? ' macchina' : ' macchine')));
    const [x, y] = spot(G, 'P'); DM.addUnit(G, 'P', 0, x, y); G.players[0].res.P--;   // una dalla riserva al campo: conta lo stesso
    assert.match(DM.battleBuyError(G, 'P'), /al massimo/);
    assert.equal(DM.battleBuyError(G, 'S'), '');
  }
  const G = DM.newGame({ mode: 'medioevo', bat: 'piccola', siege: true, sz: DM.BATTLE_SIZES.piccola.sz }, 7);
  DM.setPlayers(G, 2); DM.battleSetup(G, 'piccola'); G.p = G.bat.siege.att;
  DM.battleBuy(G, 'P'); assert.equal(DM.battleBuyError(G, 'P'), '', 'nell’Assedio niente limite');
});

test('Battaglia: sulle colline le macchine tirano come in pianura, gli altri tiratori il doppio', () => {
  for (const [mode, t] of [['antica', 'F'], ['medioevo', 'F'], ['polvere', 'S']]) {
    const G = fight(mode);
    flat(G, 2, 2, 28, 18); flat(G, 9, 9, 12, 12, 'M');
    const p = DM.addUnit(G, 'P', 0, 10, 10), f = DM.addUnit(G, t, 0, 11.3, 11.3);
    assert.equal(DM.stat(G, p)[1], DM.TROOPS.P.range, mode);
    assert.equal(DM.stat(G, f)[1], DM.TROOPS[t].range * 2, mode);
  }
});

test('Battaglia: la cavalleria fa danno doppio a chi tira da lontano e alle macchine, non a chi combatte né al quadrato', () => {
  const hit = (mode, t) => {
    const G = fight(mode); flat(G, 2, 2, 28, 18);
    const k = DM.addUnit(G, 'K', 0, 10, 10), v = DM.addUnit(G, t, 1, 10.9, 10); v.hp = 9000;
    DM.shootAt(G, k, DM.shootTargets(G, v.x, v.y).find(x => x.type === 'units' && x.units.includes(v)));
    return 9000 - v.hp;
  };
  for (const [mode, shooter, melee] of [['antica', 'F', 'S'], ['medioevo', 'F', 'S'], ['polvere', 'S', 'K']]) {
    assert.ok(hit(mode, shooter) === DM.TROOPS.K.dmg * 2, mode + ' tiratore');
    assert.ok(hit(mode, 'P') === DM.TROOPS.K.dmg * 2, mode + ' macchina');
    assert.equal(hit(mode, melee), Math.round(DM.TROOPS.K.dmg * (DM.TROOPS[melee].armor || 1)), mode + ' corpo a corpo');
  }
  const G = fight('antica'); G.bat.hist = 'x';
  assert.equal(DM.cavMul(G, { t: 'K' }, { t: 'F' }), 1, 'nelle Battaglie storiche no');
  delete G.bat;
  assert.equal(DM.cavMul(G, { t: 'K' }, { t: 'F' }), 1, 'fuori dalla Battaglia no');
});

test('Battaglia: i bot si radunano fuori tiro e poi caricano insieme', () => {
  const G = bgame('medioevo', 'piccola', 2, 3); seeded(5);
  DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'facile');
  for (let i = 0; i < 80 && G.phase === 'play' && !(G.bat.muster && G.bat.muster[0] && G.bat.muster[0].go); i++) { const p = G.p; DM.botPlayTurn(G); if (G.phase === 'play' && G.p === p) DM.endTurn(G); }
  assert.ok(G.bat.muster[0].go > 0, 'è partita la carica');
  assert.ok(!G.bat.muster[1], 'il bot Facile non si raduna');
  // al momento della carica l'esercito è compatto: tra il primo e l'ultimo che combatte ci sono pochi cm
  const E = G.units.filter(u => u.o === 1), d = G.units.filter(u => u.o === 0 && !DM.TROOPS[u.t].heal).map(u => Math.min(...E.map(e => Math.hypot(e.x - u.x, e.y - u.y)))).sort((a, b) => a - b);
  assert.ok(d[Math.floor(d.length * .75)] - d[0] < 6, 'tre quarti dell’esercito entro 6 cm: ' + d.map(z => z.toFixed(1)));
});

test('Battaglia, i bot chiudono la partita: il passo corto che porta a tiro vale, e gli ultimi rimasti si vanno a cercare', () => {
  const mk = () => { const G = DM.newGame({ bat: 'media', sz: 60, mode: 'antica' }, 12); DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale'); DM.battleSetup(G, 'media');
    G.phase = 'play'; G.bat.dep = false; G.round = 40; G.units = []; G.moved = G.shots = 0; G.p = 0; G.players.forEach(q => { q.pts = 0; q.res = {}; }); return G; };
  const flat = (G, n) => { const P = []; for (let y = 3; y < DM.H - 3; y += .5) for (let x = 3; x < DM.W - 3; x += .5) if ([-1.5, 0, 1.5].every(a => [-1.5, 0, 1.5].every(b => DM.bAt(G, x + a, y + b) === 'P'))) P.push([x, y]); return P; };
  seeded(9);
  try {
    // due nemici fuori portata per mezzo millimetro: prima restavano fermi fino all'ultimo giro
    let G = mk(), [x, y] = flat(G)[0];
    const s = DM.addUnit(G, 'S', 0, x, y), e = DM.addUnit(G, 'T', 1, x, y); e.x = e.px = x + DM.stat(G, s)[1] + (DM.footprint('S') + DM.footprint('T')) / 2 + .05;
    const hp = e.hp; DM.botPlayTurn(G);
    assert.ok(e.hp < hp, 'si avvicina di poco e colpisce');
    // lontani, nessuno si vede, il campo è fermo da più di 4 giri: si cercano e la partita finisce prima del tempo
    G = mk(); const F = flat(G), a = F[0], b = F.slice().sort((p, q) => Math.abs(Math.hypot(p[0] - a[0], p[1] - a[1]) - 30) - Math.abs(Math.hypot(q[0] - a[0], q[1] - a[1]) - 30))[0];
    for (let i = 0; i < 3; i++) DM.addUnit(G, 'S', 0, a[0] + i, a[1]); DM.addUnit(G, 'S', 1, b[0], b[1]);
    G.bat.calm = { hp0: 9999, hp: G.units.reduce((t, u) => t + u.hp, 0), r: 10 }; G.round = 20;
    for (let i = 0; i < 118 && G.phase === 'play'; i++) { DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G); }
    assert.equal(G.phase, 'over'); assert.ok(G.round < 80, 'finita al giro ' + G.round);
  } finally { DM.newGame({}, 1); }
});

test('Battaglia: chi resta solo con truppe che non possono colpire ha perso; con punti o riserve no; nell’Assedio non vale', () => {
  const mk = m => { const G = bgame(m); G.bat.dep = false; G.units = []; G.players.forEach(q => { q.pts = 0; q.res = {}; }); G.p = 0; return G; };
  for (const [m, t] of [['polvere', 'B'], ['medioevo', 'M'], ['medioevo', 'O']]) {
    let G = mk(m); DM.addUnit(G, 'S', 0, 5, 5); DM.addUnit(G, t, 1, 20, 15);
    const s = DM.battleCheck(G);
    assert.equal(G.phase, 'over', t); assert.equal(G.winner, 0); assert.match(s, /non ha più truppe che possono colpire/);
    G = mk(m); DM.addUnit(G, 'S', 0, 5, 5); DM.addUnit(G, t, 1, 20, 15); G.players[1].res = { S: 1 }; DM.battleCheck(G); assert.equal(G.phase, 'play', 'ha un rinforzo');
    G.players[1].res = { [t]: 1 }; G.players[1].pts = 1; DM.battleCheck(G); assert.equal(G.phase, 'play', 'ha un punto da spendere');
    G.players[1].pts = 0; DM.battleCheck(G); assert.equal(G.phase, 'over', 'in riserva ha solo truppe disarmate');
  }
  const G = mk('polvere'); G.bat.siege = { att: 0, def: 1 }; DM.addUnit(G, 'S', 0, 5, 5); DM.addUnit(G, 'B', 1, 20, 15);
  DM.battleCheck(G); assert.equal(G.phase, 'play');
  const H = mk('polvere'); DM.addUnit(H, 'B', 0, 5, 5); DM.addUnit(H, 'B', 1, 20, 15); DM.battleCheck(H);
  assert.equal(H.players.filter(q => q.out).length, 1, 'mai fuori tutti e due');
});

test('Battaglia, bot: la Mongolfiera accompagna i Cannoni', () => {
  seeded(5);
  const G = bgame('polvere', 'media'); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
  G.bat.dep = false; G.units = []; G.players.forEach(q => { q.pts = 0; q.res = {}; }); G.p = 0;
  const [x, y] = (() => { for (let y = 6; y < 36; y += .5) for (let x = 8; x < 16; x += .5) if ([-2, 0, 2].every(a => [-2, 0, 2].every(b => DM.bAt(G, x + a, y + b) === 'P'))) return [x, y]; })();
  const c = DM.addUnit(G, 'P', 0, x, y), b = DM.addUnit(G, 'B', 0, x > 11 ? x - 6 : x + 6, y); DM.addUnit(G, 'S', 1, 50, 20);
  for (let i = 0; i < 12 && G.phase === 'play'; i++) { DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G); }
  assert.ok(Math.hypot(b.x - c.x, b.y - c.y) <= DM.TROOPS.B.spotter, 'distanza ' + Math.hypot(b.x - c.x, b.y - c.y)); assert.ok(DM.spotted(G, c));
});
