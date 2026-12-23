// 🧪 👑 Regni: 🏛️ il governo, passo 1 (js/governo.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const setup = (round = 30) => { const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = round; DM.foodInit(G); DM.ctTurn(G, 0); return { G, c: DM.capitalOf(G, 0) }; };
const all = (G, v) => G.sites.forEach(s => { if (s.ct) Object.keys(s.ct).forEach(k => { s.ct[k] = v; }); });

test('🏛️ Si parte in Monarchia; si cambia dal giro 24 e poi ogni 24', () => {
  const { G } = setup(23); assert.equal(DM.govOf(G, 0).k, 'mon'); assert.match(DM.govSet(G, 'rep').err, /dal giro 24/);
  G.round = 24; assert.match(DM.govSet(G, 'mon').err, /già questo/); assert.match(DM.govSet(G, 'rep').msg, /Governo nuovo: Repubblica.*rabbia \+15/); assert.equal(DM.govOf(G, 0).k, 'rep'); assert.equal(DM.govOf(G, 1).k, 'mon');
  assert.match(DM.govSet(G, 'mil').err, /dal giro 48/); G.round = 48; assert.ok(DM.govSet(G, 'mil').msg);
  assert.ok(G.news.some(n => /cambia governo: Repubblica/.test(n.x) && !n.to.includes(0)));
});

test('🏛️ Le classi: ogni governo ha chi è contento e chi no', () => {
  const { G, c } = setup(), T = () => { const t = DM.ctTargets(G, c); return 'clmgn'.split('').map(k => t[k].why.filter(w => /Monarchia|Repubblica|Governo/.test(w)).map(w => parseInt(w.replace('−', '-'))).reduce((a, b) => a + b, 0)); };
  assert.deepEqual(T(), [0, 0, 0, 0, 10]);
  const go = k => { G.players[0].gov = { k }; return T(); };
  assert.deepEqual([go('mil'), go('rep'), go('mer')], [[-10, 0, -10, 10, 0], [10, 10, 0, 0, -10], [0, -10, 10, 0, 0]]);
});

test('🏛️ I disordini del cambio: rabbia +15 in tutte le città per 3 giri', () => {
  const { G, c } = setup(), v = DM.ctAnger(G, c).v; DM.govSet(G, 'mer');
  const L = [0, 1, 2, 3].map(i => { G.round = 30 + i; return DM.ctAnger(G, c).v - v; }); assert.deepEqual(L, [15, 15, 15, 0]);
});

test('🏛️ I vantaggi: militare truppe −10%, mercanti Banco +15%', () => {
  const { G, c } = setup(), t = DM.costOf(G, 'T', c)[0], b = DM.bankPrice(G, 'ferro', c), h = DM.costOf(G, 'citta', c)[0].m;
  G.players[0].gov = { k: 'mil' }; const m = DM.costOf(G, 'T', c)[0]; assert.equal(m.m, Math.round(t.m * .9)); assert.deepEqual(m.r, t.r); assert.equal(DM.costOf(G, 'citta', c)[0].m, h); assert.equal(DM.bankPrice(G, 'ferro', c), b);
  G.players[0].gov = { k: 'mer' }; assert.equal(DM.costOf(G, 'T', c)[0].m, t.m); assert.equal(DM.bankPrice(G, 'ferro', c), Math.round(b * 1.15)); assert.ok(b > 0);
  G.p = 1; assert.equal(DM.costOf(G, 'T', DM.capitalOf(G, 1))[0].m, t.m, 'l’altro resta in Monarchia');
});

test('🏛️ Il colpo di stato cambia il governo; una Repubblica contenta non lo rischia', () => {
  const coup = k => {
    const { G, c } = setup(); G.players[0].gov = { k, r: 25, dis: 28 }; all(G, 5); c.ct.n = 0; DM.rivTurn(G, 0); if (c.riv.k !== 'n') return c.riv.k;
    G.round = c.riv.at; const m = DM.rivTurn(G, 0); assert.match(m, /COLPO DI STATO/); assert.match(DM.govSet(G, 'mer').err, k === 'mer' ? /./ : /colpo di stato/);
    assert.equal(G.players[0].gov.r, 25, 'l’attesa non riparte'); return DM.govOf(G, 0).k;
  };
  assert.deepEqual(['mon', 'mil', 'rep', 'mer'].map(coup), ['mon', 'mon', 'mil', 'mil']);
  const { G, c } = setup(); G.players[0].gov = { k: 'rep' }; all(G, 70); c.ct.n = 0; assert.ok(DM.govNoCoup(G, c)); all(G, 40); assert.ok(!DM.govNoCoup(G, c));
  G.players[0].gov = { k: 'mon' }; all(G, 60); assert.ok(!DM.govNoCoup(G, c));
});

test('🏛️ Il cambio finisce nella Storia', () => {
  const { G } = setup(); DM.storySetup(G); DM.govSet(G, 'rep'); DM.storyPush(G, { k: 'gov', a: 0, g: 'Governo militare', c: 1 });
  const s = JSON.stringify(DM.storyText(G)); assert.match(s, /Repubblica/); assert.match(s, /colpo di stato/i);
});

// ---- passo 2: 🗳️ il Parlamento ----
const rep = (k, v) => { const z = setup(); DM.dipSetup(z.G); z.G.players[0].gov = { k: k || 'rep', r: 25, el: 54 }; all(z.G, v === undefined ? 50 : v); return z; };

test('🗳️ Il voto: sopra 60 sì, sotto 30 no, in mezzo solo se piace; a pari voti passa; i Mercanti doppi', () => {
  const { G, c } = rep(), V = k => { const z = DM.govVote(G, 0, k); return [z.y, z.n, z.ok]; };
  assert.deepEqual(V('leva'), [1, 4, false]); assert.deepEqual(V('tasse'), [0, 5, false]); assert.deepEqual(V('war'), [2, 3, false]);
  all(G, 60); assert.deepEqual(V('tasse'), [0, 5, false]); all(G, 61); assert.deepEqual(V('tasse'), [5, 0, true]); all(G, 29); assert.deepEqual(V('leva'), [0, 5, false]);
  all(G, 50); c.ct.p = 50; c.ct.c = 70; assert.deepEqual(V('war'), [3, 3, true], 'pari: passa');
  delete c.ct.p; c.ct.c = 50; c.ct.m = 70; assert.deepEqual(V('leva'), [2, 3, false]); G.players[0].gov.k = 'mer'; assert.deepEqual(V('leva'), [3, 3, true]);
  G.players[0].gov.k = 'mon'; assert.equal(DM.govVote(G, 0, 'leva'), null);
});

test('🗳️ Le leggi: col no non passano, col decreto sì (−10 a tutti per 6 giri, si sommano); togliere è libero', () => {
  const { G, c } = rep(), T = () => DM.ctTargets(G, c).g.t, g0 = T();
  assert.match(DM.lawToggle(G, 'tasse').err, /Parlamento dice di no: 0 sì e 5 no/); assert.ok(!DM.lawPending(G, 0, 'tasse')); assert.equal(DM.lawWait(G, 0, 'tasse'), 0);
  assert.match(DM.lawToggle(G, 'tasse', true).msg, /Decreto d’urgenza/); assert.ok(DM.lawPending(G, 0, 'tasse')); assert.equal(T(), g0 - 10);
  DM.lawToggle(G, 'comm', true); assert.equal(T(), g0 - 20); assert.match(DM.lawToggle(G, 'tasse').msg, /tolta/); DM.lawToggle(G, 'comm');
  G.round = 35; assert.equal(DM.govDecrees(G, 0), 2); G.round = 36; assert.equal(DM.govDecrees(G, 0), 0); assert.equal(T(), g0);
  all(G, 70); const m = DM.lawToggle(G, 'lavori', true).msg; assert.match(m, /Parlamento: 5 sì e 0 no/); assert.equal(DM.govDecrees(G, 0), 0, 'se passa, niente decreto');
});

test('🗳️ La guerra: la vota il Parlamento se la dichiari tu; chi è attaccato si difende', () => {
  const { G } = rep(); assert.match(DM.declareWar(G, 0, 1), /dice di no alla guerra: 2 sì e 3 no/); assert.ok(DM.noWar(G, 0, 1));
  assert.match(DM.declareWar(G, 0, 1, true), /dichiara guerra.*Decreto/); assert.ok(DM.dipWar(G, 0, 1)); assert.equal(DM.govDecrees(G, 0), 1);
  const b = rep().G; b.p = 1; assert.match(DM.declareWar(b, 1, 0), /dichiara guerra/); assert.ok(!DM.noWar(b, 0, 1), 'attaccato: si combatte subito'); assert.equal(DM.govDecrees(b, 0), 0);
});

test('🗳️ Le elezioni ogni 24 giri: sotto 50 si perdono, e per 6 giri niente leggi nuove', () => {
  const { G } = rep('rep', 49); G.round = 51; assert.match(DM.govTurn(G, 0), /Tra 3 giri ci sono le elezioni/); G.round = 54; DM.lawToggle(G, 'leva', true);
  assert.match(DM.govTurn(G, 0), /perso le elezioni.*fino al giro 60/); assert.equal(DM.govElect(G, 0), 78); assert.match(DM.lawToggle(G, 'comm', true).err, /niente leggi nuove/);
  assert.match(DM.lawToggle(G, 'leva').msg, /tolta/, 'togliere si può sempre'); G.round = 60; assert.match(DM.govTurn(G, 0), /di nuovo forte/); assert.equal(DM.govWeak(G, 0), 0); assert.ok(DM.lawToggle(G, 'comm', true).msg);
  all(G, 50); G.round = 78; assert.match(DM.govTurn(G, 0), /vinto le elezioni/); assert.equal(DM.govWeak(G, 0), 0);
  G.players[0].gov = { k: 'mon' }; assert.equal(DM.govTurn(G, 0), ''); assert.equal(DM.govElect(G, 0), 0);
  const q = setup(24).G; DM.govSet(q, 'mer'); assert.equal(DM.govElect(q, 0), 48);
});

test('🏛️ Fuori da Regni non c’è niente', () => {
  const G = testGame({ np: 2 }); G.round = 40; assert.ok(DM.govSet(G, 'rep').err); assert.deepEqual(DM.govMood(G, 0), []); assert.equal(DM.govAnger(G, DM.capitalOf(G, 0)), 0);
});
