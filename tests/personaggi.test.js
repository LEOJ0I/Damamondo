// 🧪 👑 Regni: 🎨 i personaggi del popolo (js/personaggi.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const rand = (v, f) => { const r = DM.rand; DM.rand = typeof v === 'function' ? v : () => v; try { return f(); } finally { DM.rand = r; } };
const setup = (round = 30) => { const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = round; DM.foodInit(G); DM.ctTurn(G, 0); DM.dyScan(G); G.players.forEach(q => { q.dy.K.r0 = 5; q.dy.K.end = 999; }); const c = DM.capitalOf(G, 0); c.name = 'Tolosa'; return { G, c, q: G.players[0] }; };
const all = (c, v) => Object.keys(c.ct).forEach(k => { c.ct[k] = v; });

test('🎨 Il 15% a giro, mai la stessa frase di fila, e nessun numero cambia', () => {
  const { G, c, q } = setup(); assert.equal(rand(.151, () => DM.pgTurn(G, 0)), '');
  const clean = () => { const g = JSON.parse(JSON.stringify({ s: G.sites, p: G.players.map(z => Object.assign({}, z, { pg: 0 })) })); return JSON.stringify(g); }, b = clean();
  let last = '', n = 0;
  for (let i = 0; i < 600; i++) { G.round = 30 + i % 100; const m = DM.pgTurn(G, 0); if (!m) continue; n++; assert.doesNotMatch(m, /[{}|]|undefined|\[object/); if (q.pg.l) assert.ok(m !== last, m); last = m; }
  assert.ok(n > 50 && n < 140, 'circa il 15%: ' + n); assert.equal(clean(), b);
});

test('🎨 Tutte le frasi si riempiono bene, al maschile e al femminile, con e senza il nome della città', () => {
  const T = Object.values(DM.PG_WARN).flat().concat(DM.PG_LINES.flatMap(z => z.t), Object.values(DM.PG_BACK).flatMap(z => z.ok.concat(z.bad, z.st)));
  assert.ok(T.length >= 60, String(T.length)); assert.equal(new Set(T).size, T.length);
  T.forEach(t => [0, 1].forEach(f => ['Tolosa', { no: 'Capitale' }].forEach(city => {
    const m = DM.pgFill(t, { n: 'Oda', f, city, K: 'Re Ottone', P: 'il principe Aimone', R: 'Culto di Velaro' });
    assert.doesNotMatch(m, /[{}|]|undefined|\[object| {2}/, t); assert.doesNotMatch(m, /teletrasport/); assert.doesNotMatch(m, / (di|a) (la )?Capitale/, m);
  })));
  const heroes = DM.ROYAL.m.concat(DM.ROYAL.f); assert.ok(!DM.FOLK.m.concat(DM.FOLK.f).some(n => heroes.includes(n)));
  DM.PG_LINES.filter(z => z.j).forEach(z => assert.ok(DM.PG_BACK[z.j], z.j));
});

test('⚠️ L’avviso: una classe tra 30 e 40 che scende, prima di tutto, uno ogni 6 giri', () => {
  const { G, c } = setup(); all(c, 60); c.ct.g = 38; const t0 = DM.ctTargets;
  try {
    DM.ctTargets = (g, s) => { const t = t0(g, s); t.g.t = 20; return t; };
    assert.match(rand(.99, () => DM.pgTurn(G, 0)), /⚔️/); G.round += 5; assert.equal(rand(.99, () => DM.pgTurn(G, 0)), ''); G.round++; assert.match(rand(.99, () => DM.pgTurn(G, 0)), /⚔️/);
    G.round += 6; c.ct.g = 29; assert.equal(rand(.99, () => DM.pgTurn(G, 0)), '', 'già arrabbiati'); c.ct.g = 41; assert.equal(rand(.99, () => DM.pgTurn(G, 0)), '');
  } finally { DM.ctTargets = t0; }
  c.ct.g = 38; assert.equal(rand(.99, () => DM.pgTurn(G, 0)), '', 'se sale niente avviso');
});

test('🌟 Chi ha un mestiere torna dopo 15 giri e va nella Storia; con la fame è triste; persa la città resta là', () => {
  const { G, c, q } = setup(); DM.storySetup(G); q.pg = { w: {}, P: [{ n: 'Tullo', f: 0, j: 'forno', c: c.id, r: 30, s: 1 }] };
  G.round = 44; assert.doesNotMatch(rand(0, () => DM.pgTurn(G, 0)), /terza bottega/); G.round = 45; assert.match(rand(0, () => DM.pgTurn(G, 0)), /Tullo.*Tolosa.*terza bottega/);
  assert.match(DM.storyText(G).map(z => z.paras.join(' ')).join(' '), /pane di Tullo, a Tolosa/); const n = G.story.ev.length;
  G.round = 62; c.fame = 1; assert.match(rand(0, () => DM.pgTurn(G, 0)), /spento il forno/); assert.equal(G.story.ev.length, n);
  c.o = 1; rand(.99, () => DM.pgTurn(G, 0)); assert.equal(q.pg.P.length, 0);
});

test('🔒 Le notizie di inizio turno le legge solo il padrone: non sono nel testo che va a tutti', () => {
  const { G } = setup(); G.p = 0; G.players[1].dy.K.end = 0; G.players[1].dy.kids = [];
  const m = rand(.99, () => DM.endTurn(G)); assert.equal(G.p, 1); assert.doesNotMatch(m, /È mort/); assert.match(DM.turnNote(G, 1), /È mort/); assert.equal(DM.turnNote(G, 0), '');
  G.round++; assert.equal(DM.turnNote(G, 1), ''); DM.setBot(G, 0, 'normale'); assert.equal(rand(0, () => DM.pgTurn(G, 0)), ''); const H = testGame({ np: 2 }); assert.equal(rand(0, () => DM.pgTurn(H, 0)), '');
});
