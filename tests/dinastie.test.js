// 🧪 👑 Regni: 👑 le dinastie (js/dinastie.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const rand = (v, f) => { const r = DM.rand; DM.rand = () => v; try { return f(); } finally { DM.rand = r; } };
const setup = (round = 30) => { const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = round; DM.foodInit(G); DM.ctTurn(G, 0); DM.storySetup(G); DM.dyScan(G); const S = G.players[0].dy; S.K.r0 = round; S.K.end = round + 60; S.K.t = 'cos'; return { G, S, c: DM.capitalOf(G, 0) }; };
const kid = (G, S, t, age, f) => { S.kids.push({ n: ['Ottone', 'Isotta'][S.kids.length], f: f || 0, t, b: G.round - age }); };
const story = G => DM.storyText(G).map(c => c.paras.join(' ')).join(' ');
const calm = f => rand(.99, f);

test('👑 Il primo sovrano regna già da 0-30 giri e regna 40-100 giri; ogni regno ha la sua dinastia', () => {
  for (let i = 0; i < 60; i++) {
    const G = testGame({ np: 2 }); G.regni = 1; G.round = 1; DM.dyScan(G); const [a, b] = G.players.map(q => q.dy);
    assert.ok(a.K.r0 >= -29 && a.K.r0 <= 1); assert.ok(a.K.end - a.K.r0 >= 40 && a.K.end - a.K.r0 <= 100); assert.notEqual(a.d, b.d);
  }
  const H = testGame({ np: 2 }); DM.dyScan(H); assert.equal(H.players[0].dy, undefined, 'fuori da Regni niente');
  const all = DM.ROYAL.m.concat(DM.ROYAL.f); assert.equal(new Set(all).size, all.length);
});

test('👑 Morire giovane: 0,2% a giro prima dei 40 giri, poi solo alla fine; è «il Breve» e va nella Storia', () => {
  const { G, S } = setup(); G.round = 50; assert.equal(rand(.0021, () => { S.kids = [{ n: 'A', b: 0, t: 'sag' }, { n: 'B', b: 0, t: 'sag' }]; return DM.dyTurn(G, 0); }), '');
  const n = S.K.n, m = rand(.0019, () => DM.dyTurn(G, 0)); assert.match(m, /mort[oa].* (il|la) Breve, dopo 20 giri di regno/); assert.match(story(G), new RegExp('orì (re|la regina) ' + n + '.*ancora giovane')); assert.ok(!(G.news || []).some(z => /mort/.test(z.x)), 'agli altri nessun avviso');
  const b = setup(); b.S.kids = S.kids.concat([{ n: 'Ottone', b: 0, t: 'sag' }, { n: 'Isotta', b: 0, t: 'sag' }]); b.G.round = 75; assert.equal(rand(0, () => DM.dyTurn(b.G, 0)), '', 'dopo i 40 giri solo alla fine'); b.G.round = 90; assert.match(calm(() => DM.dyTurn(b.G, 0)), /Sale al trono/);
});

test('👑 I figli: 5% a giro, al massimo 2; erede il primo, col secondo Nobili −10 per 6 giri', () => {
  const { G, S, c } = setup(); assert.equal(rand(.051, () => DM.dyTurn(G, 0)), ''); assert.match(rand(.049, () => DM.dyTurn(G, 0)), /È nat.*è l’erede al trono/); assert.match(rand(.049, () => DM.dyTurn(G, 0)), /Puoi scegliere l’erede/); assert.equal(rand(.049, () => DM.dyTurn(G, 0)), ''); assert.equal(S.kids.length, 2);
  assert.notEqual(S.kids[0].n, S.kids[1].n);
  const N = () => DM.ctTargets(G, c).n.t, n0 = N(); assert.ok(DM.dyHeir(G, 0).err); assert.match(DM.dyHeir(G, 1).msg, /Nobili non sono d’accordo/); assert.equal(N(), n0 - 10); G.round += 6; assert.equal(N(), n0);
  const b = S.kids[1].n; G.round = 90; calm(() => DM.dyTurn(G, 0)); assert.equal(S.K.n, b); assert.equal(S.kids.length, 0);
});

test('👑 La reggenza: l’erede bambino, la caratteristica aspetta e i Nobili −5', () => {
  const { G, S, c } = setup(); G.round = 90; const n0 = DM.ctTargets(G, c).n.t; kid(G, S, 'dip', 4);
  assert.match(calm(() => DM.dyTurn(G, 0)), /reggenza fino al giro 98/); assert.equal(DM.ctTargets(G, c).n.t, n0 - 5); assert.equal(DM.dyTrait(G, 0), null);
  G.round = 98; assert.match(calm(() => DM.dyTurn(G, 0)), /reggenza è finita/); assert.equal(DM.ctTargets(G, c).n.t, n0 + 5);
});

test('👑 Senza erede: crisi, rabbia +15 per 3 giri, poi una dinastia nuova', () => {
  const { G, S, c } = setup(), d = S.d; G.round = 90; const v = DM.ctAnger(G, c).v;
  assert.match(calm(() => DM.dyTurn(G, 0)), /Non c’è un erede: crisi/); assert.equal(DM.ctAnger(G, c).v, v + 15); G.round = 92; assert.equal(DM.dyTurn(G, 0), ''); assert.equal(DM.ctAnger(G, c).v, v + 15);
  G.round = 93; assert.match(DM.dyTurn(G, 0), /crisi è finita/); const N = G.players[0].dy; assert.notEqual(N.d, d); assert.ok(N.K); assert.match(story(G), new RegExp('finì la dinastia ' + DM.dyDei(d) + '.*dinastia ' + DM.dyDei(N.d)));
});

test('👑 I numeri dopo il nome: Ottone, poi Ottone II', () => {
  const { G, S } = setup(); S.us = { Ottone: 1 }; kid(G, S, 'sag', 20); G.round = 90; assert.match(calm(() => DM.dyTurn(G, 0)), /suo figlio Ottone II/); assert.equal(DM.rulerTitle(G, 0, S.K), 'Re Ottone II');
});

test('👑 Le 8 caratteristiche', () => {
  const { G, S, c } = setup(), T = () => { const t = DM.ctTargets(G, c); return 'clmgn'.split('').map(k => t[k].t); }, b = T(), a0 = DM.ctAnger(G, c).v;
  const d = k => { S.K.t = k; return T().map((v, i) => v - b[i]).join(); };
  assert.deepEqual(['sag', 'gen', 'dip', 'gue', 'ava', 'cru', 'fes'].map(d), ['3,3,3,3,3', '5,5,0,0,0', '0,0,5,0,5', '0,0,-5,0,0', '-5,0,0,0,0', '-3,-3,-3,-3,-3', '5,5,5,5,5']);
  S.K.t = 'cru'; assert.equal(DM.ctAnger(G, c).v, Math.max(0, a0 - 10));
  const u = DM.addUnit(G, 'S', 0, 5, 5), at = (k, f) => { S.K.t = k; return f(); }, near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, x + ' ' + y);
  const hit = () => DM.hitMul(G, u, u), inc = () => DM.incomeMul(G, c), cost = () => DM.costOf(G, 'citta', c)[0].m, f = () => DM.fieldPrice(G, 'carcere', c);
  near(at('gue', hit) / at('sag', hit), 1.05); near(at('ava', inc) / at('sag', inc), 1.1); near(at('fes', inc) / at('sag', inc), .9);
  assert.equal(at('cos', cost), Math.round(at('sag', cost) * .9)); assert.equal(at('cos', f), 9000);
});

test('👑 I soprannomi vengono da quello che è successo', () => {
  const { G, S, c } = setup(), K = S.K, nick = () => DM.rulerNick(G, 0, K, 90); K.f = 0; K.t = 'sag';
  assert.equal(nick(), 'il Saggio'); K.t = 'ava'; assert.equal(nick(), 'l’Avaro'); K.t = 'sag'; K.sm = 700; K.nm = 10; assert.equal(nick(), 'l’Amato'); K.rv = 1; assert.equal(nick(), 'l’Odiato');
  const a = DM.addSite(G, 0, 'citta', 21, 20), b = DM.addSite(G, 0, 'citta', 25, 20); a.ctConq = 40; b.ctConq = 45; assert.equal(nick(), 'il Conquistatore'); K.f = 1; assert.equal(nick(), 'la Conquistatrice'); assert.equal(DM.rulerNick(G, 0, K, 60), 'la Breve');
});

test('👑 Gli altri governi: Console, doge e generale; elezioni perse = capo nuovo; il colpo di stato cambia la dinastia', () => {
  const { G, S } = setup(), d = S.d; assert.match(DM.govSet(G, 'rep').msg, /Finisce la dinastia.*comanda (il|la) console/); let N = G.players[0].dy; assert.equal(N.t, 'rep'); assert.equal(N.d, undefined);
  const n = N.K.n; G.players[0].gov.k = 'mer'; assert.match(DM.rulerTitle(G, 0, N.K), /^Doge /);
  G.sites.forEach(s => { if (s.ct) Object.keys(s.ct).forEach(k => { s.ct[k] = 20; }); }); G.round = 54; assert.match(DM.govTurn(G, 0), /perso le elezioni.*Al posto di/); assert.notEqual(N.K.n, n);
  N.K.end = 55; G.round = 55; assert.match(calm(() => DM.dyTurn(G, 0)), /Ora comanda/); assert.equal(N.cr, undefined);
  assert.match(DM.govCoup(G, 0), /Governo militare.*Ora comanda (il|la) generale/); assert.match(DM.govCoup(G, 0), /Monarchia.*Ora regna/); N = G.players[0].dy; const d2 = N.d; assert.ok(d2);
  assert.match(DM.govCoup(G, 0), new RegExp('dinastia ' + DM.dyDei(d2) + ' è caduta')); assert.notEqual(G.players[0].dy.d, d2); assert.match(story(G), new RegExp(d));
});

test('👑 Il nome della dinastia si cambia, anche nella Storia; salvata e riaperta resta uguale', () => {
  const { G, S } = setup(), d = S.d; assert.match(DM.dyRename(G, 'Roccalta'), /dinastia dei Roccalta/); assert.ok(!story(G).includes('dinastia ' + DM.dyDei(d))); assert.match(story(G), /dinastia dei Roccalta/);
  assert.match(DM.dyRename(G, 'Ostaldi'), /dinastia degli Ostaldi/); assert.match(story(G), /dinastia degli Ostaldi/);
  G.players[1].dy.d = 'Altri'; assert.match(DM.dyRename(G, 'altri'), /C’è già/); assert.match(DM.dyRename(G, '<>'), /non va bene/);
  assert.deepEqual(JSON.parse(JSON.stringify(G.players[0].dy)), G.players[0].dy);
});

test('🌳 L’albero genealogico: i sovrani, i fratelli, i figli e le dinastie cadute', () => {
  const { G, S } = setup(), d = S.d; Object.assign(S.K, { n: 'Manfredi', f: 0 }); S.us = { Manfredi: 1 };
  const T = () => DM.dyTree(G, G.players[0].dy), names = t => t.rows.map(R => R.map(z => (z.now ? '*' : z.king ? '+' : '') + z.name).join(' ')).join(' / ');
  assert.equal(names(T()[0]), '*Manfredi');
  kid(G, S, 'dip', 20, 1); kid(G, S, 'sag', 3); S.kids[0].n = 'Beatrice'; S.kids[1].n = 'Lotario'; DM.dyHeir(G, 1);
  assert.equal(names(T()[0]), '*Manfredi / Beatrice Lotario'); assert.match(T()[0].rows[1][1].l2, /erede/); assert.doesNotMatch(T()[0].rows[1][0].l2, /erede/);
  G.round = 90; calm(() => DM.dyTurn(G, 0));   // muore: regna il secondo figlio
  assert.equal(names(T()[0]), '+Manfredi / Beatrice *Lotario'); assert.equal(T()[0].rows[0][0].l2, 'giri 30-90'); assert.match(T()[0].rows[0][0].l1, /^(il|l’) ?/);
  // senza eredi: la dinastia cade e resta nell'albero, sotto quella nuova
  S.K.end = 140; G.round = 140; calm(() => DM.dyTurn(G, 0)); assert.equal(names(T()[0]), '+Manfredi / Beatrice +Lotario');
  G.round = 143; calm(() => DM.dyTurn(G, 0));
  const L = T(); assert.deepEqual(L.map(z => z.d), [d, G.players[0].dy.d]); assert.equal(names(L[0]), '+Manfredi / Beatrice +Lotario'); assert.equal(L[1].rows.length, 1);
  // la Repubblica: resta solo la storia di prima; salvata e riaperta è uguale
  DM.govSet(G, 'rep'); const R = T(); assert.equal(R.length, 2); assert.ok(R[1].rows[0][0].king && !R[1].rows[0][0].now);
  G.players[0].dy = JSON.parse(JSON.stringify(G.players[0].dy)); assert.deepEqual(T(), R);
});
