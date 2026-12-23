// 🧪 👑 Regni: 🤖 gli assedi dei bot (js/botassedio.js): attacco, ritirata, difesa, un messaggio solo per turno.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

const attempt = (g, f) => { const r = f(); return r && typeof r === 'object' ? r : { msg: r || '' }; };
// il giocatore 0 assedia la Capitale murata del giocatore 1: A le truppe di chi attacca, D quelle di chi difende
function setup({ A = '', D = '', la = 'normale', ld = 'normale', d = 1, start = true, money = 0, human = -1 } = {}) {
  const G = testGame({ np: 2 }); G.regni = 1; G.round = 30; DM.dipSetup(G); DM.foodInit(G);
  DM.setBot(G, 0, la); DM.setBot(G, 1, ld); if (human >= 0) G.bots[human] = null;
  G.units = []; const c = DM.capitalOf(G, 1); c.inv.mon = 1e6; G.p = 1;
  assert.ok(!DM.buildCityRing(G, c).err); c.inv.mon = money; c.inv.mat = {}; G.players[1].res = {};
  G.p = 0; G.moved = 0; if (DM.atPeace(G, 0, 1)) DM.declareWar(G, 0, 1);
  const R = DM.cityR(c, G);
  let an = 0; for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283; if ([.15, .3, d, d + .4].every(z => DM.canStand(G, 'S', c.x + Math.cos(a) * (R + z), c.y + Math.sin(a) * (R + z), 0))) { an = a; break; } }
  const us = [...A].map((t, i) => DM.addUnit(G, t, 0, c.x + Math.cos(an + (i % 5 - 2) * .04) * (R + d + (i / 5 | 0) * .1), c.y + Math.sin(an + (i % 5 - 2) * .04) * (R + d + (i / 5 | 0) * .1)));
  const ds = [...D].map((t, i) => DM.addUnit(G, t, 1, c.x + Math.cos(i) * R * .5, c.y + Math.sin(i) * R * .5));
  if (start) DM.rsCheck(G, 0);
  const bot = o => DM.botAssedio(G, o, { attempt, say: x => x, roadMove() {}, netOf: () => [], foe: e => e.o >= 0 && e.o !== o && !DM.atPeace(G, o, e.o), visible: () => true, wants: () => ['S'] });
  // un turno di assedio per tutti e due: i messaggi di ognuno
  const turn = o => { G.p = o; G.moved = 0; const B = bot(o); return [...B.rally(), ...B.run()]; };
  const round = () => { const a = turn(0), b = G.sieges.length ? turn(1) : []; G.p = 0; G.round++; const m = DM.rsPlaza(G, 0) || ''; return { a, b, m }; };
  return { G, c, us, ds, bot, turn, round };
}

test('🤖 Fuori da Regni niente', () => { const { G, bot } = setup({ start: false }); G.regni = 0; assert.equal(bot(0), null); });

test('⚔️ Facile non attacca le città murate; Normale solo se è molto più forte, Difficile con meno vantaggio', () => {
  const ok = (la, A, D) => { const x = setup({ A, D, la, start: false }); return x.bot(0).ok(x.c, x.us); };
  assert.equal(ok('facile', 'TTTTSSSSSS', ''), false);
  assert.equal(ok('normale', 'TTSSSSSS', ''), true);
  assert.equal(ok('normale', 'SSSS', ''), false, 'troppo pochi');
  assert.equal(ok('normale', 'YSSSSSSSS', 'SSSSSSSSSSSS'), false, '1.700 contro 1.000: non basta il doppio');
  assert.equal(ok('difficile', 'YSSSSSSSS', 'SSSSSSSSSSSS'), true, 'a Difficile sì');
});

test('⚔️ Un soldato solo non comincia un assedio, nemmeno con un esercito amico lì vicino', () => {
  const { c, us, bot } = setup({ A: 'STTSSSSSS', start: false }), B = bot(0);
  us.slice(1).forEach(u => { u.g = 7; });
  assert.equal(B.ok(c, us.slice(0, 1)), false); assert.equal(B.ok(c, us.slice(1)), true);
  assert.equal(B.bad(us.slice(0, 1), us[0].x, us[0].y), true, 'andare lì sarebbe un errore'); assert.equal(B.bad(us.slice(1), us[1].x, us[1].y), false);
});

test('⚔️ Chi sta fermo a casa sua, vicino a una città nemica murata, non fa partire un assedio se si muove un altro', () => {
  const { G, c } = setup({ A: 'S', start: false }), far = DM.capitalOf(G, 0);
  const m = DM.addUnit(G, 'S', 0, far.x, far.y);
  for (let k = 0; k < 16 && !m.m; k++) DM.moveUnit(G, m, far.x + Math.cos(k * .4) * .9, far.y + Math.sin(k * .4) * .9);
  assert.ok(m.m, 'si è mosso'); assert.equal((G.sieges || []).length, 0, 'l’altro è fermo');
  assert.ok(DM.cityWalled(G, c)); const u = G.units[0]; u.m = true; DM.rsCheck(G, 0, true); assert.equal(G.sieges.length, 1, 'se si è mosso sì');
});

test('⚔️ Chi è più forte apre il varco, entra, tiene la piazza e prende la città', () => {
  for (const A of ['TTSSSSSS', 'SSSSSSSSSSSSSS']) {
    const x = setup({ A, D: 'SS' }); let holes = 0, i = 0;
    for (; i < 30 && x.c.o === 1 && x.G.sieges.length; i++) { x.round(); holes = Math.max(holes, DM.ringMissing(x.G, x.c).length); }
    assert.ok(holes > 0, A + ': il varco'); assert.equal(x.c.o, 0, A + ': la città cambia padrone'); assert.ok(i >= 4, 'non in un attimo: ' + i);
  }
});

test('⚔️ I colpi vanno tutti sullo stesso pezzo di mura', () => {
  const { G, c, turn } = setup({ A: 'TTT' });
  for (let i = 0; i < 6 && !DM.ringMissing(G, c).length; i++) { turn(0); G.round++; assert.ok(DM.ringWalls(G, c).filter(w => w.hp < w.mx).length <= 2, 'pezzi toccati insieme'); }
  assert.ok(DM.ringMissing(G, c).length > 0);
});

test('🏳️ Chi sta perdendo si ritira e per 10 giri non ci riprova', () => {
  const { G, c, us, turn, bot } = setup({ A: 'SSSSS', D: 'TTTSSSSSS' }), L = turn(0);
  assert.equal(L.length, 1); assert.match(L[0].msg, /si ritira dall’assedio/); assert.equal(G.sieges.filter(S => DM.rsUnits(G, S, 0).length).length, 0);
  assert.equal(G.players[0].asNo[c.id], G.round + 10);
  G.units = G.units.filter(u => u.o === 0); 'TTTTT'.split('').forEach(() => us.push(DM.addUnit(G, 'T', 0, us[0].x, us[0].y)));
  const A = us.slice(5); assert.equal(bot(0).ok(c, A), false, 'riposa'); G.round += 10; assert.equal(bot(0).ok(c, A), true, 'poi sì');
});

test('🤝 Se arriva la pace, l’assedio finisce con la ritirata', () => {
  const { G, turn } = setup({ A: 'TTTTSSSSSS' }), at = DM.atPeace; DM.atPeace = () => true;
  try { assert.match(turn(0)[0].msg, /si ritira/); } finally { DM.atPeace = at; }
  assert.equal(G.p, 0);
});

test('🛡️ In difesa: truppe comprate dentro le mura, e la guardia sta nella piazza quando c’è un varco', () => {
  const { G, c, round, turn } = setup({ A: 'TTTSSSSSS', D: 'SSS', money: 40000 }); c.inv.mat = { rame: 20, piombo: 20, petrolio: 20, ferro: 20 }; turn(0);
  const n = G.units.filter(u => u.o === 1).length, L = turn(1); const now = G.units.filter(u => u.o === 1);
  assert.ok(now.length > n, 'rinforzi'); assert.ok(L.some(m => /rinforza/.test(m.msg))); now.forEach(u => assert.ok(DM.rsEdge(G, c, u.x, u.y) <= .05, 'dentro la città'));
  G.p = 0; G.round++;
  for (let i = 0; i < 8 && !DM.ringMissing(G, c).length; i++) round();
  const h = DM.hallOf(c), PR = DM.PLAZA_R.cap;
  assert.ok(DM.ringMissing(G, c).length); for (let i = 0; i < 3 && G.sieges.length && G.units.some(u => u.o === 1); i++) round();
  if (G.sieges.length && G.units.some(u => u.o === 1)) assert.ok(G.units.some(u => u.o === 1 && Math.hypot(u.x - h[0], u.y - h[1]) <= PR + .06), 'uno sta alla piazza');
});

test('🗼 Le Torri: Facile nessuna, Normale al massimo 2, Difficile al massimo 4', () => {
  for (const [ld, max] of [['facile', 0], ['normale', 2], ['difficile', 4]]) {
    const { G, c, turn } = setup({ A: 'TTTTSSSSSS', D: 'SSSS', ld, money: 300000 });
    for (let i = 0; i < 4; i++) { turn(1); G.round++; }
    assert.equal(DM.ringWalls(G, c).filter(w => w.tower).length, max, ld);
  }
});

test('💬 Un messaggio solo per turno tra bot; contro una persona l’assedio si vede a passi, con la città e le due parti', () => {
  const a = setup({ A: 'TTSSSSSS', D: 'SS' }); let more = 0;
  for (let i = 0; i < 4; i++) { G0(a, 0); }
  function G0(x, o) { const L = x.turn(o).filter(m => /assedi/i.test(m.msg)); assert.ok(L.length <= 1, L.map(m => m.msg).join(' / ')); x.G.round++; }
  const b = setup({ A: 'TTSSSSSS', D: 'SS', human: 1 }); let xs = 0;
  b.G.p = 0; const B = DM.botAssedio(b.G, 0, { attempt, say: (r, k, at, x) => { if (x) { xs++; assert.equal(x.siege, b.c.id); assert.deepEqual(x.side, [0, 1]); } return r; }, roadMove() {}, netOf: () => [], foe: e => e.o === 1, visible: () => true, wants: () => ['S'] });
  for (const m of B.run()) more++;
  assert.ok(more >= 2, 'prima si apre, poi si combatte: ' + more); assert.equal(xs, more);
});

test('🧱 Le mura non si rifanno mentre la città è assediata', () => {
  const { G, c } = setup({ A: 'TTSSSSSS', D: 'SS', ld: 'difficile', money: 500000 });
  const w = DM.ringWalls(G, c)[0]; G.walls = G.walls.filter(z => z !== w); const n = DM.ringWalls(G, c).length;
  G.p = 1; G.moved = 0; DM.botCityMore(G, 1, () => false); assert.equal(DM.ringWalls(G, c).length, n, 'con l’assedio no');
  G.sieges = []; G.units.forEach(u => { delete u.sg; }); DM.botCityMore(G, 1, () => false); assert.ok(DM.ringWalls(G, c).length > n, 'dopo sì');
});

test('🤖 Una partita di soli bot a Regni arriva al giro 30 senza errori, e Facile non assedia mai', () => {
  const G = testGame({ np: 3 }); G.regni = 1; DM.dipSetup(G); DM.foodInit(G); for (let i = 0; i < 3; i++) DM.setBot(G, i, 'facile');
  let g = 0; while (G.phase === 'play' && G.round < 30 && g++ < 200) { DM.botPlayTurn(G); assert.ok(!(G.sieges || []).some(S => S.r0 === G.round)); DM.endTurn(G); }
  assert.ok(G.round >= 30 || G.phase === 'over');
});
