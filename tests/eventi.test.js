// 👑 Regni: 🃏 il mazzo degli eventi di Regni (js/eventi.js).
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const regni = (round = 25, opts = {}) => { const G = testGame(Object.assign({ np: 2 }, opts)); G.regni = 1; G.p = 0; G.round = round; G.events = []; DM.foodInit(G); DM.ctTurn(G, 0); return G; };
const names = (G, d) => DM.regniDeck(G, d).map(c => c.fx);
const play = (G, d, fx) => {   // pesca proprio quella carta
  const L = names(G, d), i = L.indexOf(fx), r0 = DM.rand;
  assert.ok(i >= 0, fx + ' non è nel mazzo: ' + L.join(' '));
  let first = true; DM.rand = () => { if (first) { first = false; return (i + .5) / L.length; } return r0(); };
  try { return DM.drawCard(G, d, null, -1); } finally { DM.rand = r0; }
};

test('Il mazzo di Regni: niente Primavera e alchimisti, ogni carta nella sua stagione; fuori da Regni tutto come prima', () => {
  const S = { pri: 25, est: 31, aut: 37, inv: 43 }, D = {};
  for (const k in S) { const G = regni(S[k]); assert.equal(DM.regniDate(G).se, k); D[k] = names(G, 'giri5').concat(names(G, 'giri10')); }
  for (const k in S) assert.ok(!D[k].includes('primavera') && !D[k].includes('fiera') && new Set(D[k]).size === D[k].length, k);
  assert.deepEqual(Object.keys(S).filter(k => D[k].includes('gelo')), ['inv']);
  assert.deepEqual(Object.keys(S).filter(k => D[k].includes('caldo')), ['est']);
  assert.deepEqual(Object.keys(S).filter(k => D[k].includes('nevicata')), ['inv']);
  assert.ok(!D.inv.includes('pioggia') && D.est.includes('pioggia') && !D.est.includes('aurora'));
  const G = regni(); G.regni = 0; assert.equal(DM.regniDeck(G, 'giri5'), null);
  // senza deserto, ghiacci, vulcani o navi quelle carte non escono
  const P = regni(31, { biome: () => 'P' }), L = names(P, 'giri5').concat(names(P, 'giri10'));
  P.units = []; const M = names(P, 'giri5');
  assert.ok(!['sabbia', 'caldo', 'eruzione', 'vena'].some(f => L.includes(f))); assert.ok(!['tempesta', 'vento'].some(f => M.includes(f)));
});

test('Il maltempo dura 1 giro, le altre cose 3; la stessa carta non esce due volte di fila', () => {
  const G = regni(), c = play(G, 'giri5', 'notte');
  assert.match(c.text, /per 1 giro/); assert.match(c.result, /per questo giro/);
  assert.ok(DM.eventOn(G, 'notte')); assert.ok(!names(G, 'giri5').includes('notte'));
  G.round++; assert.ok(!DM.eventOn(G, 'notte'));
  G.round = 30; assert.ok(!names(G, 'giri5').includes('notte')); G.round = 35; assert.ok(names(G, 'giri5').includes('notte'));
  const m = DM.addUnit(G, 'm', 0, 20, 20); play(G, 'giri5', 'notte'); assert.equal(DM.stat(G, m)[1], 1.5, 'il Lanciarazzi tira ancora');
  const H = regni(); play(H, 'giri10', 'crollo'); H.round += 2; assert.ok(DM.eventOn(H, 'crollo')); H.round++; assert.ok(!DM.eventOn(H, 'crollo'));
  const W = regni(43), u = DM.addUnit(W, 'S', 0, 20, 20), g = DM.stat(W, u)[1]; play(W, 'giri5', 'nevicata'); assert.equal(DM.stat(W, u)[1], g / 2);
});

test('Buon raccolto e carestia (mai insieme), fiera dei mercanti, festa', () => {
  const G = regni(), f = { id: 1, o: 0, k: 'campo', x: 15.6, y: 20.6, a: 0 }; G.fields = [f]; const y = DM.fieldYield(G, f, 'aut');
  assert.ok(y > 0); play(G, 'giri5', 'raccolto'); assert.equal(DM.fieldYield(G, f, 'aut'), Math.round(y * 15) / 10); assert.ok(!names(G, 'giri10').includes('carestia'));
  const B = regni(); B.fields = [f]; play(B, 'giri10', 'carestia'); assert.equal(DM.fieldYield(B, f, 'aut'), Math.round(y * 5) / 10);
  const c = DM.capitalOf(B, 0), p = DM.foodPrice(B, c), m = c.ct.m; play(B, 'giri5', 'mercanti');
  assert.equal(DM.foodPrice(B, c), p * 2); assert.equal(c.ct.m, m + 10);
  const l = c.ct.l; play(B, 'giri5', 'festa'); assert.equal(c.ct.l, l + 10);
});

test('Predicatore: rabbia +15 per 6 giri in una città; profughi: 500 abitanti dove c’è posto; epidemia nelle città', () => {
  const G = regni(), c = DM.capitalOf(G, 0); DM.setBot(G, 1, 'normale');
  const a = DM.ctAnger(G, c).v; play(G, 'giri5', 'predicatore'); assert.equal(DM.ctAnger(G, c).v, a + 15); G.round += 6; assert.equal(DM.ctAnger(G, c).v, a);
  const tot = () => G.sites.reduce((t, s) => t + (s.pop || 0), 0), t0 = tot(); play(G, 'giri5', 'profughi'); assert.equal(tot(), t0 + 500);
  const p = c.pop; play(G, 'giri10', 'epidemia'); assert.equal(c.pop, p - Math.round(p * .1));
});

test('Meteoriti: tutti i mezzi a metà prezzo, i Soldati no', () => {
  const G = regni(), K = Object.keys(DM.TROOPS).filter(k => DM.COST[k]), was = Object.fromEntries(K.map(k => [k, DM.costOf(G, k)[0].m]));
  play(G, 'giri10', 'meteoriti');
  K.forEach(k => { const t = DM.TROOPS[k]; assert.equal(DM.costOf(G, k)[0].m, t.kind !== 'land' || t.veh ? Math.round(was[k] / 2) : was[k], t.name); });
});

test('Vena: anche le Miniere sottomarine, non quelle in sciopero; età dell’oro: niente alla Capitale in rivolta', () => {
  const G = regni(), c = DM.capitalOf(G, 0), a = DM.addSite(G, 0, 'min', 16, 21, { mt: 'ferro' }), b = DM.addSite(G, 1, 'mins', 46, 21, { mt: 'ferro' });
  play(G, 'giri10', 'vena'); assert.ok(a.inv.mat.ferro > 0 && b.inv.mat.ferro > 0);
  c.riv = { k: 'l', st: G.round, o: 0 }; const q = a.inv.mat.ferro, m0 = c.inv.mon, m1 = DM.capitalOf(G, 1).inv.mon;
  G.events = []; play(G, 'giri10', 'vena'); assert.equal(a.inv.mat.ferro, q); assert.ok(b.inv.mat.ferro > DM.QTY.ferro);
  const r = play(G, 'giri10', 'oro'); assert.equal(c.inv.mon, m0); assert.equal(DM.capitalOf(G, 1).inv.mon, m1 + 80000); assert.match(r.result, /Niente a: /);
});

test('Terremoto: solo entro 10 cm dal centro, mura comprese, niente crolla', () => {
  const G = regni(), A = DM.capitalOf(G, 0), B = DM.capitalOf(G, 1); G.sites = [A, B];
  G.walls = [{ id: 1, o: 0, x1: 15, y1: 19, x2: 15.1, y2: 19, hp: 1500 }, { id: 2, o: 1, x1: 45, y1: 19, x2: 45.1, y2: 19, hp: 1500 }];
  const c = play(G, 'giri10', 'terremoto'), hit = c.at[0] === A.x ? 0 : 1, S = [A, B];
  assert.equal(S[hit].hp, 18000); assert.equal(S[1 - hit].hp, 20000); assert.equal(G.walls[hit].hp, 500); assert.equal(G.walls[1 - hit].hp, 1500); assert.equal(G.cardAt, undefined);
});

test('Eruzione: la città resta abbandonata (di chi era), la colpa non è di chi gioca; ondata di caldo e fine del gelo', () => {
  const G = regni(25, { volc: [[18, 38]] }), s = DM.addSite(G, 0, 'citta', 19, 36.5); s.name = 'Tolosa'; DM.foodInit(G); G.p = 1; DM.storySetup(G);
  play(G, 'giri10', 'eruzione'); assert.ok(G.sites.includes(s)); assert.equal(s.ab, 1); assert.equal(s.o, 0); assert.equal(G.p, 1);
  assert.equal(G.story.ev.find(e => e.k === 'aband').a, -1);
  const H = regni(31), a = DM.addSite(H, 0, 'acc', 55, 35); a.hp = 5000; play(H, 'giri5', 'caldo'); assert.equal(a.hp, 3000);
  const W = regni(43), u = DM.addUnit(W, 'S', 0, 30, 20); play(W, 'giri10', 'gelo'); assert.ok(DM.canStand(W, 'S', 30, 20, 0));
  W.map.opts.events = 1; W.round = 46; DM.roundCards(W); assert.ok(DM.canStand(W, 'S', u.x, u.y, 0)); assert.ok(Math.abs(u.x - 30) < 1);
});

test('Regni nelle epoche: le carte dell’epoca restano, senza Primavera e alchimisti; si pescano tutte senza errori', () => {
  for (const mode of ['normale', 'antica', 'medioevo', 'polvere']) {
    DM.setMode(mode);
    try {
      for (const r of [25, 31, 37, 43]) for (const d of ['giri5', 'giri10']) for (const c of DM.regniDeck(regni(r, { volc: [[18, 38]] }), d)) {
        const G = regni(r, { volc: [[18, 38]] }); assert.ok(c.text && c.title && !/primavera|alchimist/.test(c.text));
        const L = names(G, d); if (!L.includes(c.fx)) continue;
        assert.ok(play(G, d, c.fx).result, mode + ' ' + c.fx);
      }
    } finally { DM.setMode('normale'); }
  }
});

test('mare in tempesta: tutte le truppe di mare a metà velocità, in ogni modalità; la carta lo dice', () => {
  for (const mode of ['normale', 'classico', 'antica', 'medioevo', 'polvere']) {
    DM.setMode(mode);
    try {
      const G = testGame({ np: 2 }), sea = Object.keys(DM.TROOPS).filter(t => DM.TROOPS[t].kind === 'sea'), P = [];
      for (let y = 1; y < DM.H && !P.length; y++) for (let x = 1; x < DM.W; x++) if (DM.bAt(G, x, y) === 'S') { P.push(x, y); break; }
      assert.ok(P.length && sea.length > 1); if (mode === 'normale') assert.ok(['N', 'U', 'X', 'v', 'q', 'p'].every(t => sea.includes(t)), sea.join());
      sea.forEach(t => { const u = { t, o: 0, x: P[0], y: P[1] }, go = E => { G.events = E; return DM.speedAt(G, u, P[0], P[1]); }, v = go([]);
        assert.ok(v > 0, mode + ' ' + t); assert.equal(go([{ k: 'tempesta', until: G.round + 1 }]), v / 2, mode + ' ' + DM.TROOPS[t].name); });
    } finally { DM.setMode('normale'); }
  }
  assert.match(DM.CARDS_NORMAL.giri5.find(c => c.fx === 'tempesta').text, /per 3 giri tutte le navi, anche i Sottomarini, vanno a metà velocità/);
  const R = DM.regniCards('giri5').find(c => c.fx === 'tempesta'); assert.match(R.text, /per 1 giro tutte le navi, anche i Sottomarini/);
});
