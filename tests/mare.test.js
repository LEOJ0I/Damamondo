// 🧪 👑 Regni: i biomi marini (js/mare.js): acque basse, profondo, corallo, Foresta di alghe, infiltrazioni, sorgenti, scogliere.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame, testBiome, own } = require('./helpers');

// la mappa di prova: il mare a destra (x > 52), la costa di Pianura; la Capitale di 0 a (45, 20)
const regni = opts => { const G = testGame(Object.assign({ np: 2 }, opts)); G.regni = 1; G.p = 0; DM.foodInit(G); return G; };
const capOf = (G, o) => G.sites.find(s => s.o === o && s.k === 'cap');
// sostituisce per un momento una funzione di DM (per avere un bioma marino sicuro)
const stub = (k, f, run) => { const f0 = DM[k]; DM[k] = f; try { return run(); } finally { DM[k] = f0; } };

test('Mare: i biomi marini solo in Regni; vicino alla costa le acque basse, al largo il profondo; il fiume resta fiume', () => {
  const G = regni();
  assert.ok(['basse', 'pos', 'cor'].includes(DM.seaKind(G, 52.4, 20)), 'entro 1 cm dalla costa: acque basse');
  assert.equal(DM.seaKind(G, 56, 20), 'prof');
  assert.equal(DM.seaKind(G, 30, 20), '', 'il fiume');
  assert.equal(DM.seaKind(G, 45, 20), '', 'la terra');
  G.regni = 0;
  assert.equal(DM.seaKind(G, 56, 20), '', 'fuori da Regni niente');
  assert.match(DM.seaText(Object.assign({}, G, { regni: 1 }), 56, 20), /Mare profondo/);
});

test('Mare: le navi più veloci al largo, le grandi piano nelle acque basse, tutte piano sul corallo; il Sottomarino si nasconde solo al largo', () => {
  const G = regni();
  const N = DM.addUnit(G, 'N', 0, 56, 20), X = DM.addUnit(G, 'X', 0, 52.4, 20);
  const vN = DM.TROOPS.N.sea, vX = DM.TROOPS.X.sea;
  assert.equal(DM.speedAt(G, N, 56, 20), Math.round(vN * 1.2 * 100) / 100);
  stub('seaKind', () => 'basse', () => {
    assert.equal(DM.speedAt(G, X, 52.4, 20), Math.round(vX * .6 * 100) / 100, 'la Nave Carro nelle acque basse');
    assert.equal(DM.speedAt(G, N, 52.4, 20), vN, 'la Nave no');
  });
  stub('seaKind', () => 'cor', () => assert.equal(DM.speedAt(G, N, 52.4, 20), vN * .5));
  G.regni = 0;
  assert.equal(DM.speedAt(G, N, 56, 20), vN, 'fuori da Regni come sempre');
  G.regni = 1;
  const U = DM.addUnit(G, 'U', 0, 56, 20);
  assert.equal(DM.hiddenFrom(G, U, 1), true, 'al largo è nascosto');
  U.x = 52.4;
  assert.equal(DM.hiddenFrom(G, U, 1), false, 'vicino alla costa si vede');
});

test('Mare: le Reti da pesca (3.000 soldi) vanno in acqua davanti alla tua costa; il pesce dipende dal mare, d’inverno la metà', () => {
  const G = regni(), cap = capOf(G, 0);
  own(G, 0, 51, 20);
  assert.match(DM.fieldCheck(G, 'reti', 48, 20, 0).err, /in acqua/);
  assert.match(DM.fieldCheck(G, 'reti', 56, 20, 0).err, /al largo/);
  assert.match(DM.fieldCheck(G, 'reti', 52.4, 34, 0).err, /in acqua|tua costa/, 'lontano dal tuo territorio');
  stub('seaKind', () => 'cor', () => assert.equal(DM.fieldCheck(G, 'reti', 52.45, 20, 0).err, undefined, 'le Reti vanno anche sulla Barriera corallina'));
  const m0 = DM.moneyOf(G, 0);
  const r = DM.placeField(G, 'reti', 52.45, 20, 0);
  assert.ok(r.f, r.err);
  assert.equal(DM.moneyOf(G, 0), m0 - 3000);
  assert.match(r.msg, /Reti da pesca/);
  stub('seaKind', () => 'basse', () => {
    assert.equal(DM.fieldYield(G, r.f, 'est'), 12);
    assert.equal(DM.fieldYield(G, r.f, 'inv'), 6);
  });
  stub('seaKind', () => 'cor', () => assert.equal(DM.fieldYield(G, r.f, 'est'), 16));
  // non collegate: il pesce resta nelle Reti (fino a 20 t)
  G.round = 7; G.p = 1; DM.endTurn(G);
  assert.ok(r.f.st > 0, 'il pesce è nelle Reti');
  assert.ok(r.f.st <= 20);
});

test('Mare: le Reti nella Foresta di alghe pescano 1 t in più ogni giro (fino a 18); una battaglia vicino le rimette a 8', () => {
  const G = regni();
  own(G, 0, 51, 20);
  stub('seaKind', (g, x, y) => x > 52 && x < 53 ? 'pos' : x >= 53 ? 'prof' : '', () => {
    const f = DM.placeField(G, 'reti', 52.45, 20, 0).f;
    assert.ok(f);
    assert.equal(DM.fieldYield(G, f, 'est'), 8);
    for (let i = 0; i < 4; i++) { G.round++; DM.fishTick(G, f); }
    assert.equal(DM.fieldYield(G, f, 'est'), 11, 'cresce di 1 a giro');
    for (let i = 0; i < 20; i++) { G.round++; DM.fishTick(G, f); }
    assert.equal(DM.fieldYield(G, f, 'est'), 18, 'fino a 18');
    G.seaN++; G.seaHit.push([52.6, 20.3, G.round, G.seaN]);   // una battaglia navale lì vicino
    G.round++; DM.fishTick(G, f);
    assert.equal(DM.fieldYield(G, f, 'est'), 8);
  });
});

test('Mare: vicino alla Foresta di alghe i colpi dal mare agli edifici fanno più danni', () => {
  const shot = pos => {
    const G = regni();
    const s = DM.addSite(G, 1, 'acc', 51, 20), n = DM.addUnit(G, 'N', 0, 52.5, 20);
    const tg = DM.shootTargets(G, s.x, s.y).find(t => t.type === 'site' && t.s === s);
    const hp0 = s.hp;
    stub('posNear', () => pos, () => DM.shootAt(G, n, tg));
    return hp0 - s.hp;
  };
  const d0 = shot(false), d1 = shot(true);
  assert.ok(d0 > 0);
  assert.equal(d1, Math.round(d0 * 1.25));
});

test('Mare: il corallo e le scogliere rovinano le navi (-200 a giro), non nel tuo Porto', () => {
  const G = regni();
  const n = DM.addUnit(G, 'N', 1, 56, 20), hp = n.hp;
  stub('seaKind', () => 'cor', () => { assert.match(DM.seaTurn(G, 1), /Barriera corallina/); });
  assert.equal(n.hp, hp - 200);
  stub('seaKind', () => 'prof', () => stub('nearCliff', () => true, () => assert.match(DM.seaTurn(G, 1), /scogliera/)));
  assert.equal(n.hp, hp - 400);
  DM.addSite(G, 1, 'porto', 56.2, 20);
  stub('seaKind', () => 'cor', () => DM.seaTurn(G, 1));
  assert.equal(n.hp, hp - 400, 'nel Porto è al sicuro');
});

test('Mare: le scogliere (Montagna sul mare): niente Porto', () => {
  // la costa di Montagna tra y 10 e 30
  const G = regni({ biome: (x, y) => x > 50 && x <= 52 && y > 10 && y < 30 ? 'M' : testBiome(x, y) });
  let bad = null;
  for (let y = 11; y < 29 && !bad; y += .2) if (/scogliera/.test(DM.portError(G, 52.3, y))) bad = y;
  assert.ok(bad, 'c’è almeno un pezzo di scogliera');
  assert.ok(DM.isCliff(G, 51.9, bad) || DM.nearCliff(G, 52.3, bad, .5));
  G.players[0].res = G.players[0].res || {};
  DM.cur(G).res.porto = 1;
  DM.addUnit(G, 'S', 0, 51, bad);
  assert.match(DM.buildSite(G, 'porto', 52.3, bad), /scogliera/);
  assert.equal(DM.cur(G).res.porto, 1);
});

test('Mare: la Stazione di pesca (15.000) va su un’Infiltrazione fredda; le cozze arrivano al Porto; si può prendere con le navi', () => {
  const G = regni(), cap = capOf(G, 0);
  const sp = DM.seeps(G)[0];
  assert.ok(sp, 'la mappa di prova ha almeno un’infiltrazione');
  assert.equal(DM.seaKind(G, sp.x, sp.y), 'prof');
  assert.deepEqual(DM.COST.staz, [{ m: 15000, r: {} }]);
  assert.ok(DM.banned(Object.assign({}, G, { regni: 0 }), 'staz'), 'fuori da Regni no');
  DM.cur(G).res.staz = 1;
  const n = DM.addUnit(G, 'N', 0, sp.x + .5, sp.y);
  assert.match(DM.buildSite(G, 'staz', sp.x + 1.5, sp.y), /Infiltrazione/);
  assert.match(DM.buildSite(G, 'staz', sp.x + .2, sp.y), /costruita/);
  const st = G.sites.find(s => s.k === 'staz');
  assert.ok(st && st.x === sp.x);
  // senza Porto le cozze non arrivano; con un Porto nella Capitale sì (+10 t)
  const p0 = DM.foodInfo(G, cap).prod;
  DM.addSite(G, 0, 'porto', cap.x, cap.y, { par: cap.id });
  assert.equal(DM.foodInfo(G, cap).prod, p0 + 10);
  // una nave di 1 vicino e nessun difensore entro 2 cm: è sua
  n.x = sp.x - 5;
  DM.addUnit(G, 'N', 1, sp.x + .3, sp.y);
  assert.match(DM.seaTurn(G, 1), /Hai preso la Stazione di pesca/);
  assert.equal(st.o, 1);
});

test('Mare: la Sorgente idrotermale è nascosta; la trova un Sottomarino; sopra la Miniera sottomarina (rame, argento, oro)', () => {
  const G = regni();
  const v = DM.allVents(G)[0];
  assert.ok(v, 'la mappa di prova ha almeno una sorgente');
  assert.equal(DM.ventsOf(G, 0).length, 0);
  DM.cur(G).res.mins = 1;
  const n = DM.addUnit(G, 'N', 0, v.x + .5, v.y);
  assert.match(DM.buildSite(G, 'mins', v.x, v.y), /che hai trovato/);
  assert.equal(DM.seaDiscover(G, 0), '', 'la Nave non la trova');
  const u = DM.addUnit(G, 'U', 0, v.x + .8, v.y);
  assert.match(DM.seaDiscover(G, 0), /Sorgente idrotermale/);
  assert.deepEqual(DM.ventsOf(G, 0).map(z => z.id), [v.id]);
  assert.equal(DM.ventsOf(G, 1).length, 0, 'l’altro non la vede');
  assert.ok(DM.seaSpots(G, 0).includes(v) && !DM.seaSpots(G, 1).includes(v));
  assert.match(DM.buildSite(G, 'mins', v.x + .1, v.y), /costruita.*dado/);
  const m = G.sites.find(s => s.k === 'mins');
  assert.ok(['rame', 'argento', 'oro'].includes(m.mt));
  const q0 = m.inv.mat[m.mt];
  G.round = m.r0 + 5; DM.economyTick(G);
  assert.equal(m.inv.mat[m.mt], q0 + DM.QTY[m.mt], 'ogni 5 giri');
  // si salva e si ricarica (le sorgenti trovate restano)
  assert.ok(require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'save.js'), 'utf8').includes("'vents'"), 'le sorgenti trovate si salvano');
  assert.ok(u && n);
});

test('Mare: il Porto dentro la città solo se il confine della città (quello dello zoom) tocca l’acqua', () => {
  const G = regni();
  DM.cur(G).res.porto = 2;
  // il mare comincia a x = 52; il raggio della Città è 0,32 cm
  const lontana = DM.addSite(G, 0, 'citta', 51.5, 20), tocca = DM.addSite(G, 0, 'citta', 51.75, 24);
  DM.addUnit(G, 'S', 0, 51.5, 21); DM.addUnit(G, 'S', 0, 51.5, 23);
  assert.match(DM.buildInside(G, lontana, 'porto'), /deve toccare l’acqua/);
  const r = DM.buildInside(G, tocca, 'porto');
  assert.match(r, /Porto costruito dentro/);
  const p = G.sites.find(s => s.k === 'porto' && s.par === tocca.id);
  assert.ok(p && p.x >= 52 && (DM.inCity(G, tocca, p.x, p.y) || DM.cityEdgeDist(G, tocca, p.x, p.y) < .02), 'il Porto sta nell’acqua, dentro il confine della città');
  // fuori da Regni resta la regola dei 0,2 cm dal centro
  G.regni = 0; DM.cur(G).res.porto = 1;
  assert.match(DM.buildInside(G, DM.addSite(G, 0, 'citta', 51.75, 21.5), 'porto'), /0,2 cm/);
});
