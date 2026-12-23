// 🧪 👑 Regni: 🤖 i bot e le navi nuove (js/botnavi.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const T = DM.TROOPS;
// un punto di mare con spazio intorno
const seaAt = G => { for (let y = 3; y < DM.H - 6; y += .5) for (let x = 3; x < DM.W - 6; x += .5) if ([[0, 0], [4, 0], [0, 4], [4, 4], [2, 2], [2, 0], [0, 2]].every(([a, b]) => DM.canStand(G, 'N', x + a, y + b, 0))) return [x, y]; assert.fail('niente mare'); };
const setup = (lv = 'normale', money = 0) => {
  const G = testGame({ np: 2 }); G.regni = 1; G.p = 0; G.round = 30; DM.setBot(G, 0, lv); DM.setBot(G, 1, lv); DM.dipSetup(G); DM.foodInit(G); G.dw = [{ a: 0, b: 1, r: 20 }]; G.units = [];
  G.sites.filter(s => s.o === 0).forEach(s => { s.inv.mon = 0; }); DM.capitalOf(G, 0).inv.mon = money;
  const foe = e => e.o === 1, foeCap = DM.capitalOf(G, 1), S = { over: [foeCap], march: () => [1, 1] };
  const attempt = (g, f) => { const r = f(); return r && typeof r === 'object' ? r : { msg: r || '' }; };
  const ring = (x, y, r0, r1, step, n = 16) => { const out = []; for (let r = r0; r <= r1 + 1e-9; r += step) for (let i = 0; i < n; i++) out.push([x + Math.cos(i / n * 6.283) * r, y + Math.sin(i / n * 6.283) * r]); return out; };
  const toward = (u, e, k) => { const d = Math.hypot(e.x - u.x, e.y - u.y), f = Math.max(0, d - k) / d; return [u.x + (e.x - u.x) * f, u.y + (e.y - u.y) * f]; };
  const N = () => DM.botNavi(G, 0, { attempt, say: r => r, roadMove: () => null, netOf: s => DM.roadLinked(G, s), foe, visible: e => !(e.t && DM.hiddenFrom(G, e, 0)), toward, march: S.march, ring, over: () => S.over });
  const at = seaAt(G), u = (t, o, dx = 0, dy = 0) => DM.addUnit(G, t, o, at[0] + dx, at[1] + dy);
  return { G, N, S, u, at };
};
const goal = z => typeof z.goal === 'function' ? z.goal() : z.goal;
const openSea = f => { const s0 = DM.openSea; DM.openSea = () => true; try { return f(); } finally { DM.openSea = s0; } };

test('🤖 Fuori da Regni niente', () => { const { G, N } = setup(); G.regni = 0; assert.equal(N(), null); });

test('🚤 La Corvetta solo se un Sottomarino si è fatto vedere negli ultimi 12 giri; Facile una sola', () => openSea(() => {
  for (const [lv, n] of [['facile', 1], ['normale', 2], ['difficile', 3]]) {
    const { G, N, S, u } = setup(lv); S.over = []; assert.ok(!N().wish().includes('v'));
    const s = u('U', 1); s.rv = false; const k0 = DM.seaKind; DM.seaKind = () => 'prof';
    try { assert.ok(!N().wish().includes('v'), 'nascosto: non lo sa'); s.rv = true; assert.equal(N().wish().filter(k => k === 'v').length, n); } finally { DM.seaKind = k0; }
    G.units = []; G.round += 12; assert.ok(N().wish().includes('v')); G.round++; assert.ok(!N().wish().includes('v'), 'dopo 12 giri se lo dimentica');
  }
}));

test('🛡️ 🛫 Corazzata e Portaerei: solo ricchi e con nemici oltre il mare; Facile mai, Portaerei solo Difficile', () => openSea(() => {
  const w = (lv, money, over) => { const x = setup(lv, money); if (!over) x.S.over = []; return x.N().wish(); };
  assert.deepEqual(w('facile', 9e6, true), []); assert.deepEqual(w('difficile', 9e6, false), [], 'senza nemici oltre il mare niente navi');
  assert.ok(!w('normale', 100000, true).includes('q') && w('normale', 400000, true).includes('q'));
  assert.ok(!w('normale', 9e6, true).includes('p')); assert.ok(!w('difficile', 1e6, true).includes('p')); assert.ok(w('difficile', 2e6, true).includes('p'));
}));

test('🔱 I Sottomarini: solo se il nemico ha navi; in branco fino a 6; prima le navi grandi', () => openSea(() => {
  const { G, N, u } = setup('difficile'); assert.ok(!N().wish().includes('U')); const n = u('N', 1, 3, 0); assert.ok(N().wish().includes('U'));
  const L = []; for (let i = 0; i < 7; i++) L.push(u('U', 0, i * .05, 0));
  [...N().fleets()]; const g = L.filter(v => v.g); assert.equal(g.length, 6); assert.ok(g.every(v => v.g === g[0].g));
  const q = u('q', 1, 0, 3), v = u('v', 1, 1, 1); assert.deepEqual(N().aim(g, [v, n, q]).map(e => e.t), ['q', 'N', 'v']);
  const far = u('p', 1, 4, 4); G.units = G.units.filter(e => e !== q); g.forEach(z => { z.x -= 1; z.y -= 1; });
  const m = goal(N().goal(g[0], g)); assert.ok(Math.hypot(m[0] - far.x, m[1] - far.y) < Math.hypot(g[0].x - far.x, g[0].y - far.y) - 1, 'va verso la Portaerei');
}));

test('🚤 La Corvetta insegue il Sottomarino che vede; se no fa la scorta alla Corazzata', () => {
  const { G, N, u } = setup(), v = u('v', 0), q = u('q', 0, 4, 0);
  let m = N().goal(v, [v]); assert.ok(Math.hypot(goal(m)[0] - q.x, goal(m)[1] - q.y) < .6);
  const s = u('U', 1, 0, 4); s.rv = true; m = N().goal(v, [v]); assert.ok(Math.hypot(goal(m)[0] - s.x, goal(m)[1] - s.y) <= T.v.range);
  s.y = v.y + 1; assert.equal(N().goal(v, [v]).stay, true, 'a tiro: resta e spara');
  assert.equal(N().aim([v], [q, s])[0], s); G.units = [v]; delete G.players[0].bsub; assert.equal(N().goal(v, [v]).stay, true, 'da sola non va contro le città');
});

test('🛡️ La Corazzata scappa dai Sottomarini (senza scorta) e dai Bombardieri; se no va contro la costa', () => openSea(() => {
  const { G, N, u } = setup(), q = u('q', 0, 2, 2); assert.deepEqual(goal(N().goal(q, [q])), [1, 1], 'all’attacco');
  const s = u('U', 1, 2, 0); s.rv = true; const g = goal(N().goal(q, [q])); assert.ok(Math.hypot(g[0] - s.x, g[1] - s.y) > 2, 'via dal Sottomarino');
  const v = u('v', 0, 2, 2); assert.deepEqual(goal(N().goal(q, [q, v])), [1, 1], 'con la Corvetta resta');
  G.units = [q, v]; const b = u('b', 1, 2, 4), h = goal(N().goal(q, [q, v])); assert.ok(Math.hypot(h[0] - b.x, h[1] - b.y) > 2, 'via dal Bombardiere');
  assert.deepEqual(N().aim([q], [{ t: 'S' }, { k: 'min' }, { k: 'cap' }]).map(e => e.k || e.t), ['cap', 'min', 'S']);
}));

test('⚓ Le navi molto rovinate tornano nel Porto e ci restano finché non stanno meglio', () => openSea(() => {
  const { G, N, u, at } = setup(), n = u('N', 0, 4, 0); DM.addSite(G, 0, 'porto', at[0], at[1]); n.hp = 1000;
  assert.deepEqual(goal(N().goal(n, [n])), at); n.x = at[0]; n.hp = 2000; assert.equal(N().goal(n, [n]).stay, true); n.hp = 3400; assert.equal(N().goal(n, [n]), null);
}));

test('🛫 La Portaerei: gli aerei decollano se c’è un bersaglio, e chi ha sparato torna a bordo', () => openSea(() => {
  const { G, N, S, u } = setup('difficile'), p = u('p', 0), J = [u('J', 0, .3, 0), u('J', 0, .4, 0)]; S.over = [];
  G.sites = G.sites.filter(s => s.o === 0); [...N().land()]; assert.equal(DM.hangarOf(G, p).length, 2);
  [...N().launch()]; assert.equal(DM.hangarOf(G, p).length, 2, 'nessun bersaglio: restano a bordo');
  u('N', 1, 4, 4); [...N().launch()]; assert.equal(DM.hangarOf(G, p).length, 0);
  J[0].x += 4; assert.equal(N().goal(J[0], [J[0]]), null, 'va all’attacco'); J[0].s = true; assert.deepEqual(goal(N().goal(J[0], [J[0]])), [p.x, p.y]);
}));
