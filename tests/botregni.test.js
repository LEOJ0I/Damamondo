// 🧪 👑 Regni: 🤖 i bot che crescono (js/botregni.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
// lo stesso caso ogni volta
const seeded = (a, f) => { const r = Math.random; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { return f(); } finally { Math.random = r; } };
const aids = (G, o) => {
  G.p = o;
  const net = s => DM.roadLinked(G, s), say = (r, kind, at) => ({ kind, msg: r.msg || r, at });
  const attempt = (g, f) => { const r = f(); return /costruit|comprat|Ora ha|riserva\.|in Capitale|in Città/i.test(r) && !/^(Serv|Non |Devi|Niente|Qui|Sono|La strada|Un ponte)/.test(r) ? { msg: r } : null; };
  const roadMove = (a, b, items) => { let n = 0; for (const m in items) if (items[m] > 0 && /^Spostati/.test(DM.roadSend(G, a, b, m, Math.floor(items[m])))) n++; return n ? { msg: 'sposta' } : null; };
  const ring = (x, y, r0, r1, step, n = 16) => { const out = []; for (let r = r0; r <= r1 + 1e-9; r += step) for (let i = 0; i < n; i++) out.push([x + Math.cos(i / n * 6.283) * r, y + Math.sin(i / n * 6.283) * r]); return out; };
  return DM.botRegni(G, o, { wants: ['S'], buys: 8 }, { attempt, say, roadMove, netOf: net, foe: e => e.o !== o && e.o >= 0 && DM.dipWar(G, o, e.o), ring });
};
const setup = (lv = 'normale', round = 20) => {
  const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; DM.setBot(G, 0, lv); DM.setBot(G, 1, lv); DM.dipSetup(G); DM.foodInit(G); G.round = round;
  for (let x = 6; x < 29; x += .5) for (let y = 12; y < 30; y += .5) DM.claim(G, 0, x, y);
  return G;
};
const run = g => { const out = []; for (const a of g) out.push(a); return out; };

test('🤖 Quante Città vuole un bot: di più coi giri e coi soldi; Facile resta piccolo', () => {
  const G = setup(); G.sites.forEach(s => { s.inv.mon = 0; });
  const at = (lv, r) => { G.bots[0] = lv; G.round = r; return DM.botCityGoal(G, 0); };
  assert.ok(at('facile', 1) === 1 && at('facile', 200) === 3);
  for (const r of [10, 20, 40]) assert.ok(at('facile', r) < at('normale', r) && at('normale', r) < at('difficile', r), 'giro ' + r);
  const poor = at('normale', 10); DM.capitalOf(G, 0).inv.mon = 1500000; assert.ok(at('normale', 10) > poor, 'coi soldi fermi ne vuole una in più');
  DM.capitalOf(G, 0).inv.mon = 9000000; assert.equal(at('facile', 200), 3, 'Facile mai più di 3'); assert.equal(at('normale', 200), 10); assert.equal(at('difficile', 200), 13);
});

test('🤖 Il posto di una Città nuova: terra sua, non troppo vicino alle altre, con lo spazio per i campi', () => {
  const G = setup(); DM.addUnit(G, 'S', 0, 19, 20); const { best, near } = DM.botCitySpot(G, 0); assert.ok(best && near);
  for (const p of [best, near]) {
    assert.equal(DM.terrAt(G, p.x, p.y), 0); assert.ok(!DM.NO_CITY.includes(DM.bAt(G, p.x, p.y)));
    G.sites.filter(s => s.k === 'cap' || s.k === 'citta').forEach(s => assert.ok(Math.hypot(s.x - p.x, s.y - p.y) >= DM.BOT_CITY_GAP));
  }
  assert.ok(DM.troopNear(G, 0, near.x, near.y, 2), 'lì c’è già una truppa');
  G.units = G.units.filter(u => u.o !== 0); assert.equal(DM.botCitySpot(G, 0).near, null);
});

test('🤖 I minerali per le Città e le strade non si vendono; il resto sì', () => {
  const G = setup(), c = DM.capitalOf(G, 0); c.inv.mon = 200000;
  for (let i = 0; i < 6; i++) DM.addSite(G, 0, 'min', 8 + i * 1.5, 14, { mt: 'carbone' });
  const R = aids(G, 0); R.needs({ rame: 1, piombo: 1 });
  assert.ok(R.spare('argento', 1000) === 0 && R.spare('ferro', 1500) === 0 && R.spare('oro', 300) === 0, 'li tiene');
  assert.equal(R.spare('rame', 60), 0, 'senza rame non ci sono fanti');
  assert.ok(R.spare('argento', 20000) > 0 && R.spare('uranio', 100) === 100 && R.spare('diamanti', 500) > 0, 'quello che avanza si vende');
});

test('🤖 Compra una Città quando ha i minerali e la fonda; quella nuova finisce collegata con una strada', () => {
  const G = setup('normale', 30), c = DM.capitalOf(G, 0); DM.addUnit(G, 'S', 0, 19, 20); c.inv.mon = 300000; Object.assign(c.inv.mat, { argento: 1000, ferro: 3000, oro: 500 });
  run(aids(G, 0).found()); const n = G.sites.filter(s => s.o === 0 && s.k === 'citta'); assert.ok(n.length >= 1);
  run(aids(G, 0).pave({})); assert.ok(DM.roadLinked(G, c).includes(n[0]), 'collegata'); assert.ok(n[0].inv.mon >= DM.CITY_MIN_MONEY, 'con qualche soldo in cassa rende');
});

test('🤖 Un fiume in mezzo: un ponte, poi la strada ci passa sopra', () => {
  const G = setup('normale', 30), c = DM.capitalOf(G, 0); for (let x = 27; x < 36; x += .5) for (let y = 17; y < 23; y += .5) DM.claim(G, 0, x, y);
  const a = DM.addSite(G, 0, 'min', 28, 20, { mt: 'oro' }), z = DM.addSite(G, 0, 'min', 32, 20, { mt: 'argento' });
  G.roads.push({ o: 0, a: c.id, b: a.id, x1: c.x, y1: c.y, x2: a.x, y2: a.y });
  DM.addUnit(G, 'S', 0, 29, 20); c.inv.mon = 400000; Object.assign(c.inv.mat, { ferro: 5000, oro: 1000 });
  run(aids(G, 0).pave({})); assert.equal(G.bridges.length, 1); run(aids(G, 0).pave({})); assert.ok(DM.roadLinked(G, c).includes(z));
});

test('🤖 Le guardie: in ogni città qualcuno resta; con un nemico vicino possono combattere', () => {
  const G = setup(), c = DM.capitalOf(G, 0); G.units = [];
  for (let i = 0; i < 12; i++) DM.addUnit(G, 'S', 0, c.x + .3 + i * .05, c.y);
  const R = aids(G, 0); assert.equal(R.guards().size, 2); const S = R.explorers(); assert.ok(S.size === 5 && ![...S].some(id => R.guards().has(id)), 'gli esploratori sono altri');
  DM.declareWar(G, 0, 1); DM.addUnit(G, 'S', 1, c.x + 3, c.y); assert.equal(aids(G, 0).guards().size, 0);
});

test('🤖 Coi soldi fermi costruisce in città (mura, edifici); da povero no', () => {
  const G = setup('normale', 30), c = DM.capitalOf(G, 0), n = () => (G.fields || []).filter(f => f.c === c.id).length + (G.walls || []).length;
  c.inv.mon = 20000; const a = n(); assert.equal(run(aids(G, 0).invest()).length, 0); assert.equal(n(), a);
  c.inv.mon = 900000; const L = run(aids(G, 0).invest()); assert.equal(L.length, 1, 'un messaggio solo'); assert.ok(n() > a); assert.match(L[0].msg, /costruisce .* in città\./);
});

test('🤖 Una partita vera in Regni: dopo 24 giri i bot hanno più città, strade e Miniere collegate', () => seeded(7, () => {
  const G = DM.newGame({ isl: 0, gen: 7 }, 3); DM.setPlayers(G, 3); for (let i = 0; i < 3; i++) DM.setBot(G, i, 'difficile'); G.regni = 1;
  let g = 0; while (G.phase !== 'play' && g++ < 60) DM.botSetup(G); DM.dipSetup(G); DM.foodInit(G);
  while (G.phase === 'play' && G.round <= 24) { DM.botPlayTurn(G); DM.endTurn(G); }
  const cities = G.sites.filter(s => s.o >= 0 && (s.k === 'cap' || s.k === 'citta')).length, linked = [0, 1, 2].reduce((t, o) => t + (DM.capitalOf(G, o) ? DM.roadLinked(G, DM.capitalOf(G, o)).filter(s => s.k === 'min').length : 0), 0);
  assert.ok(cities >= 6, 'città ' + cities); assert.ok(linked >= 6, 'Miniere collegate ' + linked);
}));

test('🤖 Fuori da Regni (e nella Battaglia) niente aiuti: i bot restano quelli di prima', () => {
  const G = testGame({ np: 2 }), L = { roads: 4, buys: 8 }; DM.setBot(G, 0, 'normale');
  assert.equal(DM.botRegni(G, 0, {}, {}), null); assert.equal(DM.botRegniLevel(G, 0, L), L); G.regni = 1; G.bat = {}; assert.equal(DM.botRegni(G, 0, {}, {}), null);
});
