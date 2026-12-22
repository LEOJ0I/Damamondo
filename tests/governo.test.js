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

test('🏛️ Fuori da Regni non c’è niente', () => {
  const G = testGame({ np: 2 }); G.round = 40; assert.ok(DM.govSet(G, 'rep').err); assert.deepEqual(DM.govMood(G, 0), []); assert.equal(DM.govAnger(G, DM.capitalOf(G, 0)), 0);
});
