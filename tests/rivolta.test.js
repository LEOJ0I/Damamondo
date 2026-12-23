// 👑 Regni: 🔥 la rivolta (js/rivolta.js), passo 1: Disordini, Tregua, Presidio, ribelli, città indipendente.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame, own } = require('./helpers');

// una partita di Regni con una Città del giocatore 0 (3.000 abitanti), arrabbiata se v è basso
const setup = (v = 10) => {
  const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = 25; DM.foodInit(G);
  const s = DM.addSite(G, 0, 'citta', 21, 20); s.name = 'Tolosa'; s.inv.mon = 20000; own(G, 0, 21, 20);
  G.units = G.units.filter(u => Math.hypot(u.x - 21, u.y - 20) > 3);
  DM.ctTurn(G, 0); s.pop = 3000;
  angry(s, v);
  return { G, s };
};
const angry = (s, v) => DM.CLASSES.forEach(c => { s.ct[c.k] = v; });
const turn = (G, s, v) => { G.round++; if (v !== undefined) angry(s, v); return DM.rivTurn(G, 0); };
const revolt = v => { const { G, s } = setup(v); DM.rivTurn(G, 0); G.round = s.riv.at; DM.rivTurn(G, 0); return { G, s }; };

test('Disordini: oltre 70 di rabbia l’avviso, poi la rivolta dopo 1, 2 o 3 giri; se la rabbia scende non succede niente', () => {
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    const { G, s } = setup();
    assert.match(DM.rivTurn(G, 0), /Disordini a Tolosa/);
    seen.add(s.riv.at - G.round);
    assert.equal(DM.rebUnits(G, s).length, 0, 'mai subito');
  }
  assert.deepEqual([...seen].sort(), [1, 2, 3]);
  const { G, s } = setup();
  DM.rivTurn(G, 0);
  assert.match(turn(G, s, 60), /disordini a Tolosa sono finiti/);
  assert.equal(s.riv, undefined);
});

test('Tregua: nei 4 giri dopo la conquista niente Disordini; succede anche nelle città dei bot', () => {
  const { G, s } = setup();
  s.ctConq = G.round;
  for (let i = 0; i < 3; i++) { DM.rivTurn(G, 0); assert.equal(s.riv, undefined); assert.match(DM.rivText(G, s), /Tregua/); G.round++; }
  DM.rivTurn(G, 0); assert.equal(s.riv, undefined);
  G.round++; assert.match(DM.rivTurn(G, 0), /Disordini/);
  const b = setup(); DM.setBot(b.G, 0, 'normale'); DM.rivTurn(b.G, 0);
  assert.ok(b.s.riv && b.s.riv.at > b.G.round);
});

test('Presidio: −5 di rabbia per ogni truppa di terra in città, al massimo −20', () => {
  const { G, s } = setup(30), a0 = DM.ctAnger(G, s).v;
  const put = (t, x) => { const u = DM.addUnit(G, t, 0, x, 20); return u; };
  put('S', 21.1); assert.equal(DM.ctAnger(G, s).v, a0 - 5);
  put('E', 21.1); put('C', 21.1); put('S', 24);
  assert.equal(DM.ctAnger(G, s).v, a0 - 5, 'aerei, Carri e truppe fuori non contano');
  for (let i = 0; i < 5; i++) put('S', 21.1);
  assert.equal(DM.ctAnger(G, s).v, a0 - 20);
  // una città appena conquistata: 90 di rabbia, con 4 truppe scende a 70 e sta calma
  s.ctConq = G.round; assert.equal(DM.ctAnger(G, s).red, false);
});

test('La rivolta: 1 Soldato ribelle ogni 500 abitanti, di un colore a parte; la città non produce niente', () => {
  const { G, s } = revolt(), us = DM.rebUnits(G, s), R = DM.rebOwner(G);
  assert.equal(us.length, 6);
  assert.ok(us.every(u => u.o === R && u.t === 'S' && Math.hypot(u.x - s.x, u.y - s.y) < .7));
  assert.equal(G.np, 2); assert.ok(G.players[R].out); assert.equal(G.names[R], 'Ribelli');
  assert.equal(DM.incomeMul(G, s), 0); assert.equal(DM.workMul(G, s), 0);
  assert.notEqual(DM.incomeMul(G, DM.capitalOf(G, 0)), 0);
  // i turni saltano i ribelli e la partita continua
  DM.endTurn(G); assert.equal(G.p, 1); DM.endTurn(G); assert.equal(G.p, 0); assert.equal(G.phase, 'play');
  // salvata e ricaricata resta uguale
  const Q = JSON.parse(JSON.stringify(G.players)); assert.equal(Q[R].reb, 1);
});

test('I ribelli sparano alle truppe del padrone vicine e si possono colpire anche con Guerra e pace', () => {
  const { G, s } = revolt();
  G.dip = 1; G.dw = [];
  assert.equal(DM.noWar(G, 0, DM.rebOwner(G)), false); assert.equal(DM.noWar(G, 0, 1), true);
  const u = DM.addUnit(G, 'T', 0, 21.8, 20), hp = u.hp;
  assert.match(turn(G, s, 10), /ribelli di Tolosa ti sparano/);
  assert.ok(u.hp < hp);
  const r = DM.rebUnits(G, s)[0];
  G.shots = 0; const n = DM.rebUnits(G, s).length;
  DM.shoot(G, u, r.x, r.y);
  assert.ok(DM.rebUnits(G, s).length < n || DM.rebUnits(G, s).some(v => v.hp < 100));
});

test('Dopo 3 giri la città diventa indipendente, e poi si riprende come le altre', () => {
  const { G, s } = revolt(), R = DM.rebOwner(G);
  assert.match(turn(G, s, 10), /mancano 2 giri/); assert.equal(s.o, 0);
  assert.match(turn(G, s, 10), /manca 1 giro/); assert.equal(s.o, 0);
  assert.match(turn(G, s, 10), /indipendente/);
  assert.equal(s.o, R); assert.equal(DM.terrAt(G, 21, 20), R);
  assert.equal(DM.rebUnits(G, s).length, 6, 'i ribelli restano a difenderla');
  DM.rivTidy(G); assert.equal(DM.rebUnits(G, s).length, 6);
  DM.ctTurn(G, 1);
  // non attaccano da soli; rispondono a chi li attacca
  const u = DM.addUnit(G, 'T', 0, 21.8, 20), hp = u.hp;
  assert.equal(turn(G, s), ''); assert.equal(u.hp, hp);
  G.shots = 0; DM.shoot(G, u, DM.rebUnits(G, s)[0].x, DM.rebUnits(G, s)[0].y);
  assert.match(turn(G, s), /ti sparano/);
  G.players[R].foe = {}; G.sieges = [{ id: 1, c: s.id, att: 0, def: R, r0: G.round, e: {}, mv: {}, sh: {} }];
  DM.addUnit(G, 'T', 0, 21.8, 20);
  assert.match(DM.rivTurn(G, 0), /ti sparano/, 'anche a chi li assedia');
  G.sieges = [];
  // senza ribelli si riconquista in 3 giri
  G.units = G.units.filter(v => !v.reb); u.oc = 0;
  for (let i = 0; i < 3; i++) DM.conquestTick(G);
  assert.equal(s.o, 0);
  DM.ctTurn(G, 0); assert.equal(s.ctConq, G.round); assert.equal(DM.riotTruce(G, s), 4);
});

test('La Capitale non diventa mai indipendente', () => {
  const { G, s } = setup(60), c = DM.capitalOf(G, 0);
  if (!c.ct) angry(c.ct = {}, 10);
  angry(c, 0); s.ct && angry(s, 60);
  DM.startRevolt(G, c, 'c');
  for (let i = 0; i < 6; i++) { G.round++; angry(c, 0); angry(s, 60); DM.rivTurn(G, 0); }
  assert.equal(c.o, 0); assert.equal(c.k, 'cap'); assert.ok(DM.rivOn(c));
});

test('Con la forza: finisce subito, ma la classe si arrabbia di più (−15 qui, −5 nelle altre città); poi 6 giri di calma', () => {
  const { G, s } = revolt(20), c = DM.capitalOf(G, 0), k = s.riv.k, was = c.ct[k];
  DM.rebUnits(G, s).forEach(u => { u.hp = 0; });
  DM.cleanupDead(G);
  assert.equal(s.riv, undefined); assert.equal(s.ct[k], 5); assert.equal(c.ct[k], was - 5);
  assert.ok(G.news.some(n => /finita con la forza/.test(n.x)));
  for (let i = 0; i < 5; i++) { turn(G, s, 0); assert.equal(s.riv, undefined); }
  turn(G, s, 0); assert.ok(s.riv);
});

test('Con le buone: rabbia fuori dal rosso, dopo 2 giri i ribelli tornano a casa (e intanto la città non si perde)', () => {
  const { G, s } = revolt();
  turn(G, s, 10); turn(G, s, 10);
  assert.match(turn(G, s, 60), /si calma/); assert.equal(s.o, 0); assert.equal(DM.rebUnits(G, s).length, 6);
  assert.match(turn(G, s, 60), /tornano a casa/);
  assert.equal(DM.rebUnits(G, s).length, 0); assert.equal(s.riv, undefined); assert.notEqual(DM.incomeMul(G, s), 0);
});

test('Se la città cambia padrone la rivolta finisce; un giocatore nuovo non prende il posto dei ribelli', () => {
  const { G, s } = revolt();
  s.o = 1; DM.rivTidy(G);
  assert.equal(s.riv, undefined); assert.equal(G.units.filter(u => u.reb).length, 0);
  const b = revolt(); let R = DM.rebOwner(b.G);
  for (let i = 0; i < 3; i++) turn(b.G, b.s, 10);
  assert.equal(b.s.o, R);
  assert.ok(DM.cedeNewPlayer(b.G, [DM.terrIdx(15, 20)], 0).err);   // troppo vicino: non cambia niente
  assert.equal(DM.rebOwner(b.G), R); assert.equal(b.s.o, R); assert.equal(b.G.np, 2);
  for (let j = 8; j < 13; j++) for (let i = 36; i < 41; i++) b.G.terr[DM.terrIdx(i, j)] = 0;
  const cells = []; for (let k = 0; k < b.G.terr.length; k++) { const c = DM.cellCenter(k); if (b.G.terr[k] === 0 && c[0] > 35 && c[1] < 14) cells.push(k); }
  const r = DM.cedeNewPlayer(b.G, cells, 0);
  assert.ok(!r.err, r.err);
  assert.equal(b.G.np, 3); assert.equal(DM.rebOwner(b.G), 3); assert.equal(b.s.o, 3);
  assert.ok(DM.rebUnits(b.G, b.s).every(u => u.o === 3)); assert.equal(DM.terrAt(b.G, 21, 20), 3);
  assert.ok(DM.capitalOf(b.G, 2)); assert.equal(b.G.names[3], 'Ribelli'); assert.ok(!DM.isBot(b.G, 2));
});

// ---- passo 2: ogni classe a modo suo ----
const burst = (k, city) => {   // la classe k è la più arrabbiata: Disordini, poi scoppia
  const { G, s } = setup(60), c = city === 'cap' ? DM.capitalOf(G, 0) : s;
  const mad = () => { angry(c, 10); c.ct[k] = 5; };
  mad(); const warn = DM.rivTurn(G, 0); G.round = c.riv.at; mad();
  return { G, s, c, mad, warn, msg: DM.rivTurn(G, 0) };
};

test('⚒️ Lavoratori: 3 giri di sciopero (Miniere e Officine ferme), poi i ribelli; con la rabbia giù si torna al lavoro', () => {
  const { G, s, mad, warn, msg } = burst('l');
  assert.match(warn, /Lavoratori.*sciopero/); assert.match(msg, /Sciopero a Tolosa/);
  const m = DM.addSite(G, 0, 'min', 21.5, 20.5);
  assert.equal(DM.rebUnits(G, s).length, 0); assert.equal(DM.workMul(G, s), 0); assert.equal(DM.mineMul(G, m), 0); assert.notEqual(DM.incomeMul(G, s), 0);
  for (let i = 0; i < 2; i++) { G.round++; mad(); assert.match(DM.rivTurn(G, 0), /continua lo sciopero/); }
  G.round++; mad(); assert.match(DM.rivTurn(G, 0), /RIVOLTA.*Lavoratori/);
  assert.equal(DM.rebUnits(G, s).length, 6); assert.equal(DM.mineMul(G, m), 0);
  const b = burst('l'); assert.match(turn(b.G, b.s, 60), /sciopero a Tolosa è finito/); assert.equal(b.s.riv, undefined);
});

test('💰 Mercanti: se ne vanno, metà soldi per almeno 6 giri e almeno una rendita; niente ribelli', () => {
  const { G, s, msg, mad } = burst('m');
  assert.match(msg, /Mercanti se ne vanno da Tolosa/); assert.equal(DM.rebUnits(G, s).length, 0);
  const until = s.riv.mg, a = DM.incomeMul(G, s), v = s.riv;
  assert.ok(until - G.round >= 6);
  assert.ok(Array.from({ length: until - G.round }, (_, i) => G.round + 1 + i).some(r => (r - s.r0) % 10 === 0), 'c’è almeno una rendita');
  delete s.riv; assert.ok(Math.abs(DM.incomeMul(G, s) / 2 - a) < 1e-9); s.riv = v;
  while (G.round < until) { G.round++; mad(); DM.rivTurn(G, 0); assert.ok(s.riv); }
  G.round++; mad(); assert.match(DM.rivTurn(G, 0), /Mercanti tornano/); assert.equal(s.riv, undefined);
});

test('⚔️ Guerrieri: un terzo delle truppe vicine passa ai ribelli; con le buone tornano, senza truppe vicine arrivano i Soldati', () => {
  const go = n => {
    const { G, s } = setup(60);
    angry(s, 0); s.ct.g = 0; DM.CLASSES.forEach(c => { if (c.k !== 'g') s.ct[c.k] = 5; });
    for (let i = 0; i < n; i++) DM.addUnit(G, i % 2 ? 'T' : 'S', 0, 21.5, 20);
    DM.addUnit(G, 'C', 0, 21.5, 20); DM.addUnit(G, 'S', 0, 25, 20);
    return { G, s, msg: DM.startRevolt(G, s, 'g') };
  };
  const a = go(5), R = DM.rebOwner(a.G), us = DM.rebUnits(a.G, a.s);
  assert.match(a.msg, /AMMUTINAMENTO/); assert.equal(us.length, 2); assert.ok(us.every(u => u.o === R && u.t !== 'C'));
  a.G.units.forEach(u => { if (u.o === 0) u.hp = 9999; });   // (gli ammutinati sparano)
  const n0 = a.G.units.filter(u => u.o === 0).length;
  turn(a.G, a.s, 60); const m = turn(a.G, a.s, 60);
  assert.match(m, /ammutinati: 2/); assert.equal(a.G.units.filter(u => u.o === 0).length, n0 + 2);
  assert.ok(!a.G.units.some(u => u.reb || u.mut !== undefined));
  const b = go(0); assert.match(b.msg, /RIVOLTA/); assert.equal(DM.rebUnits(b.G, b.s).length, 6);
});

test('👑 Nobili: colpo di stato nella Capitale, via le leggi, 2 giri fermi, poi contenti; nelle altre città i ribelli', () => {
  const { G, s } = setup(60), c = DM.capitalOf(G, 0);
  DM.lawToggle(G, 'leva'); G.round++;
  const mad = () => { angry(c, 10); c.ct.n = 0; };
  mad(); assert.match(DM.rivTurn(G, 0), /Nobili.*colpo di stato/);
  G.round = c.riv.at; mad(); assert.match(DM.rivTurn(G, 0), /COLPO DI STATO.*tolgono tutte le leggi/);
  assert.equal(DM.lawOn(G, 0, 'leva'), false); assert.equal(DM.incomeMul(G, c), 0); assert.notEqual(DM.incomeMul(G, s), 0);
  assert.match(DM.lawToggle(G, 'comm').err, /colpo di stato/);
  G.round++; mad(); DM.rivTurn(G, 0); assert.ok(c.riv);
  G.round++; mad(); assert.match(DM.rivTurn(G, 0), /colpo di stato è finito/);
  assert.equal(c.ct.n, 80); assert.equal(s.ct.n, 80); assert.equal(c.o, 0); assert.equal(c.k, 'cap'); assert.ok(DM.lawToggle(G, 'comm').msg);
  assert.match(burst('n').msg, /RIVOLTA.*Nobili/);
  // coi Privilegi dei Nobili niente colpo di stato: tocca alla classe dopo
  const b = setup(60), d = DM.capitalOf(b.G, 0); DM.lawToggle(b.G, 'priv'); b.G.round++;
  angry(d, 10); d.ct.n = 0; d.ct.m = 5; DM.rivTurn(b.G, 0); assert.equal(d.riv.k, 'm');
});
