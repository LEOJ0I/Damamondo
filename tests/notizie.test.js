// 🧪 👑 Regni: 👀 chi sa cosa succede negli altri regni (js/notizie.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const rand = (v, f) => { const r = DM.rand; DM.rand = () => v; try { return f(); } finally { DM.rand = r; } };
// il regno 0 con la Capitale Milano e la Città Tolosa; i coloni sono del regno 1
const setup = () => {
  const G = testGame({ np: 3 }); G.regni = 1; G.p = 0; G.round = 30; G.events = [];
  ['lab', 'prol', 'guer'].forEach((t, i) => { G.players[i].cu = { t, n: ['Velari', 'Orbani', 'Norreni'][i] }; });
  const a = DM.capitalOf(G, 0), b = DM.addSite(G, 0, 'citta', 15, 28); a.name = 'Milano'; b.name = 'Tolosa';
  DM.foodInit(G); DM.ctTurn(G, 0); DM.cuTurn(G, 0); DM.storySetup(G); DM.dyScan(G); G.players.forEach(q => { q.dy.K.r0 = 5; q.dy.K.end = 999; });
  return { G, a, b, q: G.players[1] };
};
const people = (s, v, n = 2, i = 0) => { s.cu = { 0: 100 - v, 1: v }; s.colG = { 1: { n, i, u: 0 } }; };
const story = G => DM.storyText(G).map(c => c.paras.join(' ')).join(' ');

test('👀 Sopra il 20% di coloni non integrati si sa; al 20% o senza coloni no', () => {
  const { G, a, b } = setup();
  people(b, 20); assert.deepEqual(DM.spies(G, b), []); people(b, 21); assert.deepEqual(DM.spies(G, b), [1]);
  people(b, 40, 2, 1); assert.deepEqual(DM.spies(G, b), [], 'metà integrati: 20%'); people(b, 44, 2, 1); assert.deepEqual(DM.spies(G, b), [1]);
  b.cu = { 0: 10, 1: 90 }; delete b.colG; assert.deepEqual(DM.spies(G, b), [], 'stesso popolo ma non coloni'); assert.deepEqual(DM.realmSpies(G, 0), []); people(a, 25); assert.deepEqual(DM.realmSpies(G, 0), [1]);
  // coi gruppi veri: 2 in una Città da 3.000, 4 nella Capitale da 6.000
  [[b, 3000, 2], [a, 6000, 4]].forEach(([s, pop, need]) => { delete s.colG; s.cu = { 0: 100 }; s.pop = pop; for (let n = 1; n <= need; n++) { const v = DM.colAfter(s, 1, DM.CO.n); s.cu = { 0: 100 - v, 1: v }; s.pop += DM.CO.n; s.colG = { 1: { n, i: 0, u: 0 } }; assert.equal(DM.spies(G, s).length, n >= need ? 1 : 0, s.name + ' ' + n); } });
  G.players[1].out = 1; assert.deepEqual(DM.spies(G, b), []); G.players[1].out = 0; G.regni = 0; assert.deepEqual(DM.spies(G, b), []);
});

test('🏙️ La notizia della città: al padrone, a chi ha i coloni lì e a nessun altro', () => {
  const { G, b, q } = setup(); people(b, 25); b.ct.c = 30; const t0 = DM.ctTargets;
  try { DM.ctTargets = (g, s) => { const t = t0(g, s); if (s === b) t.c.t = 10; return t; }; assert.match(DM.ctTurn(G, 0), /A Tolosa sono arrabbiati: 🌾 Contadini/); } finally { DM.ctTargets = t0; }
  assert.equal(G.players[2].nw, undefined); G.p = 0; const m = rand(.99, () => DM.endTurn(G)); assert.equal(G.p, 1);
  assert.match(DM.turnNote(G, 1), /👀 I tuoi coloni a Tolosa \(.+\) raccontano: 😠 Sono arrabbiati: 🌾 Contadini\./); assert.doesNotMatch(m, /arrabbiati|raccontano/); assert.equal(q.nw, undefined, 'si legge una volta');
  rand(.99, () => DM.endTurn(G)); assert.equal(G.p, 2); assert.doesNotMatch(DM.turnNote(G, 2), /raccontano/);
});

test('👑 Il re morto: lo sa chi ha i coloni nella Capitale, non chi li ha in un’altra città', () => {
  const { G, a, b, q } = setup(); people(b, 40); G.players[0].dy.K.end = 0; G.players[0].dy.kids = [{ n: 'Aimone', f: 0, t: 'sag', b: 1 }];
  assert.match(rand(.99, () => DM.dyTurn(G, 0)), /È mort/); assert.equal(q.nw, undefined);
  G.p = 1; assert.doesNotMatch(story(G), /Morì/); G.p = 0; assert.match(story(G), /[Mm]orì/);   // la Storia
  people(a, 25); G.players[0].dy.K.end = 0; G.players[0].dy.kids = [{ n: 'Oberto', f: 0, t: 'sag', b: 1 }]; rand(.99, () => DM.dyTurn(G, 0));
  assert.match(DM.newsTurn(G, 1), /a Milano \(la Capitale di .+\) raccontano: 👑 È mort.*Oberto/);
  const seen = o => { G.p = o; return (story(G).match(/[Mm]orì/g) || []).length; }; assert.deepEqual([0, 1, 2].map(seen), [2, 1, 0]);
  G.phase = 'over'; assert.deepEqual([0, 1, 2].map(seen), [2, 2, 2], 'alla fine si svela tutto');
});

test('📜 Leggi, elezioni e religioni seguono la regola; la guerra e il cambio di governo li sanno tutti', () => {
  const { G, a, b, q } = setup(); people(a, 30); people(b, 30); G.news = [];
  DM.lawsOf(G, 0).on.tasse = 31; G.p = 2; G.round = 30; rand(.99, () => DM.endTurn(G)); assert.equal(G.p, 0); assert.match(DM.turnNote(G, 0), /in vigore.*Tasse/); assert.ok(q.nw.some(z => /in vigore.*Tasse/.test(z.x) && z.c));
  delete q.nw; rand(0, () => DM.relTurn(G, 0)); assert.ok(q.nw.some(z => z.n === 'Tolosa' && /Nasce una religione/.test(z.x))); assert.ok(!G.news.some(n => /religione/.test(n.x)));
  G.players[0].gov = { k: 'rep', r: 1, el: G.round, dec: [] }; delete q.nw; DM.govTurn(G, 0); assert.ok(q.nw.some(z => /elezioni/.test(z.x) && z.x.includes(G.names[0])));
  delete G.players[0].gov; G.p = 0; DM.govSet(G, 'rep'); assert.ok(G.news.some(n => /cambia governo/.test(n.x) && n.to.includes(2))); assert.ok(!G.players[2].nw);
});

test('💾 Le notizie restano nel salvataggio, al massimo 12, e si leggono una volta', () => {
  const { G, b, q } = setup(); people(b, 30); for (let i = 0; i < 20; i++) DM.cityNews(G, b, 'n' + i + '.'); assert.equal(q.nw.length, 12); assert.equal(q.nw[11].x, 'n19.');
  assert.match(DM.newsTurn(G, 1), /n19\./); assert.equal(DM.newsTurn(G, 1), ''); assert.equal(DM.newsTurn(G, 2), '');
  const N = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 7), P = []; DM.setPlayers(N, 2);
  for (let y = 4; y < 38; y++) for (let x = 4; x < 56 && P.length < 2; x++) if (DM.bAt(N, x, y) === 'P' && !DM.capitalSpotError(N, x, y, 2) && !P.some(q => Math.hypot(q[0] - x, q[1] - y) < 15)) P.push([x, y]);
  P.forEach(q => { DM.chooseKit(N, 0); DM.placeCapital(N, q[0], q[1]); });
  N.players[1].nw = [{ s: 1, o: 0, n: 'Tolosa', c: 0, x: 'ciao.' }]; assert.match(DM.newsTurn(DM.deserialize(DM.serialize(N)), 1), /Tolosa.*ciao\./);
  delete b.name; delete q.nw; DM.cityNews(G, b, 'x.'); assert.ok(DM.newsTurn(G, 1).includes('a ' + G.story.nm[b.id] + ' ('), 'il nome fatto dal gioco');
  delete G.story.nm[b.id]; delete q.nw; DM.cityNews(G, b, 'x.'); assert.match(DM.newsTurn(G, 1), /in una Città di /);
});
