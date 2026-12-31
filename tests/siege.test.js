// L'Assedio (🧪 Laboratorio): la città con le mura al centro, le zone, i punti, il negozio, chi vince, i bot.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM } = require('./helpers');

function sgame(mode = 'medioevo', k = 'piccola', seed = 7, ring = false) {
  const G = DM.newGame({ mode, bat: k, sz: DM.BATTLE_SIZES[k].sz, siege: true, ring }, seed);
  DM.setPlayers(G, 2);
  DM.battleSetup(G, k);
  return G;
}
const spot = (G, o, t) => DM.battleSpots(G, o, t || 'S')[0];
const seeded = n => { let s = n; DM.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
// passa allo scontro: chi difende e chi attacca mettono un Fante a testa
function fight(G) {
  const S = G.bat.siege;
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G, S.def)); DM.endTurn(G);
  DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G, S.att)); DM.endTurn(G);
  assert.equal(G.bat.dep, false);
  return G;
}

test.after(() => { DM.rand = Math.random; DM.newGame({}, 1); });

test('Assedio: la città al centro con le mura, le porte e le torri; la stessa città con lo stesso numero', () => {
  for (const [k, r, gates] of [['piccola', 4.5, 2], ['media', 7.5, 3], ['grande', 11.5, 4]]) {
    const G = sgame('medioevo', k), S = G.bat.siege;
    assert.equal(S.r, r); assert.equal(S.cx, DM.W / 2); assert.equal(S.cy, DM.H / 2);
    assert.equal(G.walls.filter(w => w.gate).length, gates, k + ': porte');
    assert.ok(G.walls.some(w => w.tower), k + ': torri');
    assert.ok(G.walls.every(w => w.o === S.def));
    assert.ok(G.walls.every(w => Math.hypot(w.x2 - w.x1, w.y2 - w.y1) < 1.4 && Math.hypot(w.x2 - w.x1, w.y2 - w.y1) > .6), k + ': pezzi da circa 1 cm');
    const g = G.walls.find(w => w.gate), t = G.walls.find(w => w.tower), m = G.walls.find(w => !w.gate && !w.tower);
    assert.deepEqual([g.hp, t.hp, m.hp], [DM.SIEGE_GATE, DM.SIEGE_TOWER, DM.WALL.hp]);
    assert.deepEqual([DM.wallName(g), DM.wallName(t), DM.wallName(m)], ['Porta', 'Torre', 'Muro']);
    const city = DM.siegeCity(G);
    assert.ok(city && city.k === 'citta' && city.o === S.def && city.hp === DM.SIEGE[k].hp);
    // dentro e intorno alle mura: solo pianura (se la città è in pianura)
    if (S.ground === 'pianura') for (let a = 0; a < 6.28; a += .3) for (const d of [0, .5, 1]) {
      const R = DM.siegeRho(S, a) * d + (d === 1 ? 1.5 : 0);
      assert.equal(DM.bAt(G, S.cx + Math.cos(a) * R, S.cy + Math.sin(a) * R), 'P');
    }
  }
  const A = sgame('antica', 'media', 41), B = sgame('antica', 'media', 41);
  assert.deepEqual(A.walls.map(w => [w.x1, w.y1, w.gate || 0]), B.walls.map(w => [w.x1, w.y1, w.gate || 0]));
  const shapes = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => sgame('antica', 'piccola', n).bat.siege.shape));
  assert.ok(shapes.size >= 3, 'forme diverse con numeri diversi: ' + [...shapes]);
});

test('Assedio: il terreno della città (pianura, collina, fiume, palude) viene dal numero; niente boschi vicino alle mura', () => {
  const seen = {};
  for (let n = 1; n <= 24; n++) {
    const G = sgame('medioevo', 'media', n), S = G.bat.siege, at = (a, d) => DM.bAt(G, S.cx + Math.cos(a) * (DM.siegeRho(S, a) + d), S.cy + Math.sin(a) * (DM.siegeRho(S, a) + d));
    seen[S.ground] = (seen[S.ground] || 0) + 1;
    assert.equal(G.players[S.att].pts, 100, n + ': punti di chi attacca (il terreno non ne dà in più)');
    assert.equal(S.ground, sgame('medioevo', 'media', n).bat.siege.ground, 'stesso numero, stesso terreno');
    for (let a = 0; a < 6.28; a += .2) {
      for (const d of [-3, -1, -.3, .5, 1.5, 3]) {
        const b = at(a, d);
        assert.notEqual(b, 'G', n + ': un bosco vicino alle mura'); assert.notEqual(b, 'A', n + ': una cima vicino alle mura');
        if (d < 0) assert.equal(b, S.ground === 'collina' ? 'M' : 'P', n + ': dentro le mura');
        if (S.ground === 'collina' && d <= 1.5) assert.equal(b, 'M', n + ': il pendio');
        if (S.ground === 'pianura' && d <= 1.5) assert.equal(b, 'P', n + ': intorno alle mura');
      }
    }
    if (S.ground === 'fiume') {   // il fiume passa a meno di 2,5 cm dalle mura, da un lato
      let near = false;
      for (let a = 0; a < 6.28; a += .05) for (let d = .2; d < 2.5; d += .1) if (at(a, d) === 'F') near = true;
      assert.ok(near, n + ': il fiume vicino alle mura');
    }
    if (S.ground === 'palude') {
      let L = 0, dry = 0;
      for (let a = 0; a < 6.28; a += .1) at(a, 2.5) === 'L' ? L++ : dry++;
      assert.ok(L > 5 && dry > 5, n + ': palude da alcuni lati, asciutto dagli altri (' + L + '/' + dry + ')');
    }
    assert.ok(DM.siegeGroundText(G).includes(DM.SIEGE_GROUND[S.ground]));
    assert.equal(G.bat.rounds, { pianura: 40, collina: 40, fiume: 40, palude: 53 }[S.ground], n + ': i giri');
    if (S.ground === 'collina') {   // la gittata raddoppia dentro le mura (chi difende sta in alto) e sul pendio
      const a = DM.addUnit(G, 'F', S.def, S.cx, S.cy), b = DM.addUnit(G, 'F', S.att, S.cx + DM.siegeRho(S, 0) + 1.2, S.cy);
      assert.deepEqual([DM.stat(G, a)[1], DM.stat(G, b)[1]], [5, 5]);
      // le macchine da guerra no: sulla collina della città tirano come in pianura (chi difende e chi attacca)
      const c = DM.addUnit(G, 'P', S.def, S.cx, S.cy), d = DM.addUnit(G, 'P', S.att, S.cx + DM.siegeRho(S, 0) + 1.2, S.cy);
      assert.deepEqual([DM.stat(G, c)[1], DM.stat(G, d)[1]], [5, 5], n + ': le macchine sulla collina');
      for (const v of [a, b, c, d]) G.units.splice(G.units.indexOf(v), 1);
    }
  }
  assert.deepEqual(Object.keys(seen).sort(), ['collina', 'fiume', 'palude', 'pianura'], 'tutti e quattro i terreni');
});

test('Assedio: i punti, chi schiera per primo, il negozio (tutte le truppe per tutti e due)', () => {
  let G = sgame('medioevo', 'media', 10);   // 10: una città in pianura
  const S = G.bat.siege;
  assert.deepEqual([G.players[S.att].pts, G.players[S.def].pts], [100, Math.round(100 * DM.siegeDef('media', 'pianura'))]);
  assert.equal(G.players[S.def].pts, 65, 'in pianura chi difende ha il 10% in più (55% + 10%)');
  assert.equal(G.p, S.def, 'prima chi difende');
  assert.deepEqual(G.bat.water, [], 'niente navi');
  assert.ok(DM.battleKeys(G, S.def).includes('P') && DM.battleKeys(G, S.def).includes('Q'), 'anche chi difende compra Trabucco e Ariete');
  assert.ok(DM.battleKeys(G, S.att).includes('P') && DM.battleKeys(G, S.att).includes('Q'), 'Trabucco e Ariete per chi attacca');
  assert.ok(!DM.battleKeys(G, S.def).some(t => DM.TROOPS[t].kind === 'sea'), 'niente navi');
  const p0 = G.players[S.def].pts;
  assert.doesNotMatch(DM.battleBuy(G, 'Q'), /non c’è/);
  assert.equal(G.players[S.def].pts, p0 - DM.battlePrice('Q'));
  // nel negozio: i punti di tutti e due, con il perché
  assert.match(DM.siegePointsText(G, S.def), /Chi attacca: <b>100 punti<\/b> · 🏰 Chi difende \(tu\): <b>65 punti<\/b> \(il 65% di 100, perché ha le mura; il 10% in più perché la città è in pianura\)/);
  G = sgame('medioevo', 'media', 10, true);
  assert.equal(G.players[G.bat.siege.att].pts, Math.round(100 * DM.SIEGE_RING), 'città circondata: meno punti');
  G = sgame('medioevo', 'media', 4, true);   // 4: sulla collina (il terreno non dà punti in più), e già circondata
  assert.equal(G.bat.siege.ground, 'collina');
  assert.equal(G.players[G.bat.siege.att].pts, Math.round(100 * DM.SIEGE_RING));
  assert.equal(DM.battleZones(G, G.bat.siege.att).length, 4, 'e tutti e quattro i lati');
  assert.match(DM.siegePointsText(G, G.bat.siege.att), /Chi attacca \(tu\): <b>80 punti<\/b> \(100, l’80% perché la città è già circondata\)/);
});

test('Assedio: dentro le mura si va come in pianura (le strade), anche sulla collina; fuori dalle mura no', () => {
  const G = sgame('medioevo', 'piccola', 4);   // 4: sulla collina
  const S = G.bat.siege;
  assert.equal(S.ground, 'collina');
  const u = { t: 'S', o: S.def, x: S.cx + 1, y: S.cy };
  assert.equal(DM.bAt(G, u.x, u.y), 'M');
  assert.equal(DM.baseSpeed(G, 'S', u.x, u.y, S.def), DM.TROOPS.S.land.P, 'dentro: velocità della Pianura');
  const R = DM.siegeRho(S, 0), out = S.cx + R + 1;
  assert.equal(DM.bAt(G, out, S.cy), 'M');
  assert.equal(DM.baseSpeed(G, 'S', out, S.cy, S.att), DM.TROOPS.S.land.M, 'sul pendio fuori: come in Montagna');
  DM.setMode('normale');
});

test('Assedio: chi difende dentro le mura; chi attacca sceglie il lato con la prima truppa', () => {
  const G = sgame('medioevo', 'media'), S = G.bat.siege;
  DM.battleBuy(G, 'S');
  assert.match(DM.deploy(G, 'S', 3, 3), /dentro le mura/);
  const [x, y] = spot(G, S.def);
  assert.ok(DM.siegeInside(S, x, y, .4));
  DM.deploy(G, 'S', x, y); DM.endTurn(G);
  assert.equal(G.p, S.att);
  assert.equal(DM.battleZones(G, S.att).length, 4, 'prima di schierare: i quattro lati');
  for (let i = 0; i < 3; i++) DM.battleBuy(G, 'S');
  const R = DM.siegeStrips(G)[1];
  assert.match(DM.deploy(G, 'S', R.x0 + 1, (R.y0 + R.y1) / 2), /lato destro/);
  assert.equal(S.side, 1);
  const L = DM.siegeStrips(G)[0];
  assert.match(DM.deploy(G, 'S', L.x0 + 1, (L.y0 + L.y1) / 2), /zona di partenza/, 'l’altro lato non va più');
  // tolta l'unica truppa, si sceglie di nuovo
  DM.battleTake(G, G.units.find(u => u.o === S.att));
  assert.equal(S.side, -1);
  // la zona sta a 9 cm dalle mura (media)
  const B = DM.siegeStrips(G)[0], minX = Math.min(...G.walls.map(w => Math.min(w.x1, w.x2)));
  assert.ok(Math.abs(minX - B.x1 - 9) < .3, 'a 9 cm: ' + (minX - B.x1).toFixed(2));
});

test('Assedio: chi attacca non passa le mura; chi difende passa solo dalle porte', () => {
  const G = fight(sgame('medioevo', 'media')), S = G.bat.siege;
  const m = G.walls.find(w => !w.gate && !w.tower), g = G.walls.find(w => w.gate);
  const nx = (w, d) => { const a = Math.atan2(w.y - S.cy, w.x - S.cx); return [w.x + Math.cos(a) * d, w.y + Math.sin(a) * d]; };
  assert.ok(DM.wallBlocker(G, S.att, ...nx(g, .8), ...nx(g, -.8)), 'chi attacca: la porta è chiusa');
  assert.ok(DM.wallBlocker(G, S.def, ...nx(m, -.8), ...nx(m, .8)), 'chi difende: il muro non si passa');
  assert.ok(!DM.wallBlocker(G, S.def, ...nx(g, -.8), ...nx(g, .8)), 'chi difende: dalla porta si esce');
});

test('Assedio: chi attacca vince tenendo la piazza per 2 turni', () => {
  const G = fight(sgame('medioevo', 'media')), S = G.bat.siege;
  G.units.filter(u => u.o === S.def).forEach(u => { u.x = S.cx + 4; u.y = S.cy; });
  const a = G.units.find(u => u.o === S.att);
  a.x = S.cx + 1; a.y = S.cy;
  assert.equal(G.p, S.att);
  assert.match(DM.endTurn(G), /tiene la piazza/);
  assert.equal(S.hold, 1);
  DM.endTurn(G);   // chi difende passa
  assert.match(DM.endTurn(G), /la città è presa/);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, S.att);
  // con un difensore in piazza non vale
  const H = fight(sgame('medioevo', 'media')), T = H.bat.siege;
  const b = H.units.find(u => u.o === T.att), d = H.units.find(u => u.o === T.def);
  b.x = T.cx + 1; b.y = T.cy; d.x = T.cx - 1; d.y = T.cy;
  DM.endTurn(H); DM.endTurn(H); DM.endTurn(H);
  assert.equal(H.phase, 'play'); assert.equal(T.hold, 0);
});

test('Assedio: chi attacca vince distruggendo la città; chi difende vince allo scadere dei giri', () => {
  const G = fight(sgame('medioevo', 'piccola')), S = G.bat.siege, city = DM.siegeCity(G);
  const t = DM.addUnit(G, 'P', S.att, S.cx, S.cy + 4.5);
  city.hp = 100;
  const r = DM.shootAt(G, t, DM.shootTargets(G, city.x, city.y).find(z => z.type === 'site'));
  assert.match(r, /città è distrutta/);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, S.att);
  const H = fight(sgame('medioevo', 'piccola'));
  H.bat.rounds = 2;
  let msg = '';
  for (let i = 0; i < 6 && H.phase === 'play'; i++) msg = DM.endTurn(H);
  assert.equal(H.phase, 'over'); assert.equal(H.winner, H.bat.siege.def);
  assert.match(msg, /la città ha resistito/);
});

test('Assedio: i bot schierano, abbattono le porte e giocano fino alla fine', () => {
  seeded(11);
  const G = sgame('medioevo', 'piccola', 3);
  DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
  const S = G.bat.siege, gates0 = G.walls.filter(w => w.gate).length;
  for (let t = 0; t < 200 && G.phase === 'play'; t++) { DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G); }
  assert.equal(G.phase, 'over');
  assert.ok(S.side >= 0, 'il bot ha scelto un lato');
  assert.ok(G.walls.filter(w => w.gate).length < gates0 || G.walls.length < 28 || !DM.siegeCity(G) || G.winner === S.def, 'chi attacca ha colpito le mura (o la città)');
});

test('Assedio: i bot comprano le macchine (chi attacca 2 o 3 nella piccola, chi difende 2 o 3 e niente Ariete)', () => {
  for (const mode of ['antica', 'medioevo', 'polvere']) {
    seeded(5);
    const G = sgame(mode, 'piccola', 10), S = G.bat.siege, T = DM.TROOPS;
    const A = DM.battleBotArmy(G, S.att), D = DM.battleBotArmy(G, S.def);
    const eng = L => L.filter(t => T[t].siege && !T[t].siegeOnly).length, pts = L => L.reduce((t, k) => t + DM.battlePrice(k), 0);
    assert.ok(eng(A) >= 2 && eng(A) <= 3, mode + ': chi attacca compra 2 o 3 macchine (' + eng(A) + ')');
    assert.equal(A.filter(t => T[t].siegeOnly).length, mode === 'medioevo' ? 1 : 0, mode + ': un Ariete solo nel Medioevo');
    assert.ok(eng(D) >= 2 && eng(D) <= 3, mode + ': chi difende compra 2 o 3 macchine (' + eng(D) + ')');
    assert.ok(!D.some(t => T[t].siegeOnly), mode + ': chi difende non compra l’Ariete');
    assert.ok(pts(A) <= G.players[S.att].pts && pts(D) <= G.players[S.def].pts, mode + ': nei punti');
  }
});

// lo scontro con le truppe messe a mano: via tutte le truppe, tocca a "o"
function bare(G, o) {
  G.units = [];
  for (let k = 0; k < 4 && G.p !== o; k++) DM.endTurn(G);
  assert.equal(G.p, o);
  DM.setBot(G, o, 'normale');
}

test('Assedio, i bot di chi difende: la guardia resta in piazza, gli altri vanno a chiudere il buco nelle mura', () => {
  seeded(3);
  const G = fight(sgame('medioevo', 'piccola', 7)), S = G.bat.siege;
  bare(G, S.def);
  const a = Math.PI / 2, R = DM.siegeRho(S, a), gap = { x: S.cx + Math.cos(a) * R, y: S.cy + Math.sin(a) * R };
  G.walls = G.walls.filter(w => w.gate || DM.segD(gap.x, gap.y, w) > .6);   // un buco nelle mura (di un pezzo)
  const guard = DM.addUnit(G, 'S', S.def, S.cx + .3, S.cy), other = DM.addUnit(G, 'S', S.def, S.cx - 1.5, S.cy - 1);
  DM.addUnit(G, 'S', S.att, gap.x, gap.y + 3);
  const d0 = Math.hypot(other.x - gap.x, other.y - gap.y);
  DM.botPlayTurn(G);
  assert.ok(Math.hypot(guard.x - S.cx, guard.y - S.cy) <= 1.2, 'la guardia resta in piazza');
  assert.ok(Math.hypot(other.x - gap.x, other.y - gap.y) < d0 - .5, 'l’altro va verso il buco');
});

test('Assedio, i bot di chi difende: la sortita contro una macchina senza scorta vicino a una porta', () => {
  seeded(3);
  const G = fight(sgame('medioevo', 'piccola', 7)), S = G.bat.siege;
  bare(G, S.def);
  const g = G.walls.find(w => w.gate), a = Math.atan2(g.y - S.cy, g.x - S.cx);
  DM.addUnit(G, 'S', S.def, S.cx, S.cy);
  const f = DM.addUnit(G, 'K', S.def, S.cx + Math.cos(a) * (DM.siegeRho(S, a) - 1), S.cy + Math.sin(a) * (DM.siegeRho(S, a) - 1));
  const m = DM.addUnit(G, 'P', S.att, g.x + Math.cos(a) * 2.5, g.y + Math.sin(a) * 2.5);
  const d0 = Math.hypot(f.x - m.x, f.y - m.y);
  DM.botPlayTurn(G);
  assert.ok(Math.hypot(f.x - m.x, f.y - m.y) < d0 - .5 || m.hp < DM.TROOPS.P.hp, 'il Cavaliere esce verso il Trabucco');
});

test('Assedio, i bot di chi attacca: con le mura chiuse si scorta la macchina, la cavalleria sta più indietro', () => {
  seeded(3);
  const G = fight(sgame('medioevo', 'piccola', 7)), S = G.bat.siege;
  bare(G, S.att);
  const a = 0, R = DM.siegeRho(S, a), at = (d, side) => [S.cx + Math.cos(a) * (R + d) - Math.sin(a) * side, S.cy + Math.sin(a) * (R + d) + Math.cos(a) * side];
  const m = DM.addUnit(G, 'P', S.att, ...at(5, 0)), f1 = DM.addUnit(G, 'S', S.att, ...at(5, 4)), f2 = DM.addUnit(G, 'S', S.att, ...at(5, -4)), k = DM.addUnit(G, 'K', S.att, ...at(5, 2));
  const out = u => Math.hypot(u.x - S.cx, u.y - S.cy) - DM.siegeRho(S, Math.atan2(u.y - S.cy, u.x - S.cx)), dm = u => Math.hypot(u.x - m.x, u.y - m.y);
  const d0 = [dm(f1), dm(f2)];
  const log = DM.botPlayTurn(G);
  assert.ok(log.some(x => /muro/.test(x.msg)), 'il Trabucco tira alle mura');
  [f1, f2].forEach((f, i) => {
    assert.ok(dm(f) < d0[i] - .5, 'il Fante si avvicina alla macchina');
    assert.ok(out(f) >= out(m) - .3, 'il Fante non va davanti alla macchina');
  });
  assert.ok(out(k) >= out(m) + 1, 'il Cavaliere sta più indietro');
});

test('Assedio: si salva e si riapre', () => {
  const G = fight(sgame('polvere', 'media', 5));
  const H = DM.deserialize(DM.serialize(G));
  assert.deepEqual(H.bat.siege, G.bat.siege);
  assert.equal(H.walls.length, G.walls.length);
  assert.ok(H.walls.some(w => w.gate));
  assert.equal(DM.saveSummary(DM.serialize(G)).siege, true);
});

// ---- 🗼 le torri, 🪜 le scale, la torre d'assedio ----
const inward = (S, w, d) => { const a = Math.atan2(S.cy - w.y, S.cx - w.x); return [w.x + Math.cos(a) * d, w.y + Math.sin(a) * d]; };
const clearAround = (G, x, y, r) => { G.units = G.units.filter(u => Math.hypot(u.x - x, u.y - y) > r); };

test('Assedio: chi difende fa altre torri nello schieramento (3 punti ognuna, senza un massimo) e le può ridisfare', () => {
  const G = sgame('medioevo', 'piccola'), S = G.bat.siege, q = G.players[S.def], p0 = q.pts;
  assert.equal(G.p, S.def);
  const M = G.walls.filter(w => !w.gate && !w.tower).slice(0, 4);
  M.forEach(w => assert.match(DM.siegeWallAct(G, w, 'torre'), /torre/));
  assert.equal(q.pts, p0 - 4 * DM.SIEGE_TOWER_PTS);
  assert.ok(M.every(w => w.tower && w.built && w.hp === DM.SIEGE_TOWER && w.mx === DM.SIEGE_TOWER));
  assert.equal(DM.wallName(M[0]), 'Torre');
  DM.siegeWallAct(G, M[0], 'togli');
  assert.equal(q.pts, p0 - 3 * DM.SIEGE_TOWER_PTS);
  assert.ok(!M[0].tower && M[0].hp === DM.WALL.hp);
  assert.deepEqual(DM.siegeWallActs(G, G.walls.find(w => w.tower && !w.built)), [], 'le torri di partenza restano');
  q.pts = 2;
  assert.match(DM.siegeWallAct(G, M[0], 'torre'), /punti/);
  q.pts = 50;
  fight(G);
  assert.deepEqual(DM.siegeWallActs(G, M[1]), [], 'finito lo schieramento non si fanno più');
});

test('Assedio: sulla torre una truppa a piedi tira il doppio più lontano; da fuori metà danno e niente corpo a corpo; si scende dentro', () => {
  const G = fight(sgame('medioevo', 'piccola')), S = G.bat.siege;
  const w = G.walls.find(w => w.tower), [ix, iy] = inward(S, w, .7), [ox, oy] = inward(S, w, -1);
  clearAround(G, w.x, w.y, 3);
  G.p = S.def;
  const a = DM.addUnit(G, 'F', S.def, ix, iy), k = DM.addUnit(G, 'K', S.def, ...inward(S, w, 1.6));
  assert.equal(DM.stat(G, a)[1], DM.TROOPS.F.range);
  assert.deepEqual(DM.siegeActs(G, a).map(z => z[0]), ['torre']);
  assert.match(DM.siegeActError(G, k, 'torre'), /cavalli/, 'il Cavaliere no');
  const m0 = G.moved;
  assert.match(DM.siegeAct(G, a, 'torre'), /sulla torre/);
  assert.ok(a.tw === w.id && a.x === w.x && a.m && G.moved === m0 + 1);
  assert.equal(DM.stat(G, a)[1], DM.TROOPS.F.range * 2);
  assert.match(DM.siegeActError(G, DM.addUnit(G, 'S', S.def, ...inward(S, w, .9)), 'torre'), /torre libera/, 'su ogni torre una truppa');
  // chi attacca, da fuori: metà danno tirando, il corpo a corpo non arriva
  const e = DM.addUnit(G, 'S', S.att, ox, oy);
  assert.ok(DM.wallBetween(G, S.att, ox, oy, a.x, a.y), 'da fuori la torre ripara');
  assert.ok(!DM.wallBetween(G, S.att, ...inward(S, w, 1.2), a.x, a.y), 'da dentro le mura no');
  G.p = S.att; e.m = false; e.s = false;
  assert.match(DM.shootAt(G, e, DM.shootTargets(G, a.x, a.y).find(t => t.type === 'units')), /corpo a corpo non arriva/);
  // si scende solo dentro le mura (con una mossa); annullare la rimette sulla torre
  G.p = S.def; a.m = false; a.mc = 0; delete a.climb;
  assert.match(DM.moveUnit(G, a, ox, oy), /dentro le mura/);
  assert.match(DM.moveUnit(G, a, ...inward(S, w, 1.5)), /Scende dalla torre/);
  assert.ok(!a.tw && DM.siegeInside(S, a.x, a.y, 0));
  DM.undoMove(G, a);
  assert.ok(a.tw === w.id && a.x === w.x, 'annullata la discesa, è di nuovo sulla torre');
});

test('Assedio: sulla torre salgono anche le macchine da guerra (gittata doppia), non l’Ariete', () => {
  const G = fight(sgame('medioevo', 'piccola')), S = G.bat.siege;
  const T = G.walls.filter(w => w.tower), w = T[0], w2 = T[1];
  clearAround(G, w.x, w.y, 3); clearAround(G, w2.x, w2.y, 3);
  G.p = S.def;
  const m = DM.addUnit(G, 'P', S.def, ...inward(S, w, .9)), q = DM.addUnit(G, 'Q', S.def, ...inward(S, w2, .9));
  assert.deepEqual(DM.siegeActs(G, m).map(z => z[0]), ['torre']);
  assert.match(DM.siegeActError(G, q, 'torre'), /Ariete/);
  assert.match(DM.siegeAct(G, m, 'torre'), /sulla torre/);
  assert.equal(m.tw, w.id);
  assert.equal(DM.stat(G, m)[1], DM.TROOPS.P.range * 2);
});

test('Assedio: nello schieramento chi difende mette una truppa (o una macchina) direttamente su una torre libera', () => {
  const G = sgame('medioevo', 'piccola'), S = G.bat.siege;
  assert.equal(G.p, S.def);
  const T = G.walls.filter(w => w.tower), n = G.units.length;
  DM.battleBuy(G, 'F'); assert.match(DM.deploy(G, 'F', T[0].x, T[0].y), /sulla torre/);
  const u = G.units[n];
  assert.ok(u && u.tw === T[0].id && u.x === T[0].x && u.y === T[0].y);
  DM.battleBuy(G, 'P'); assert.match(DM.deploy(G, 'P', T[1].x + .2, T[1].y), /sulla torre/);
  assert.equal(G.units[G.units.length - 1].tw, T[1].id);
  // la torre è già occupata: la truppa si mette dentro le mura come sempre
  DM.battleBuy(G, 'F'); DM.deploy(G, 'F', T[0].x, T[0].y);
  assert.equal(G.units.filter(v => v.tw === T[0].id).length, 1);
  // i cavalli no: si schierano come sempre
  DM.battleBuy(G, 'K'); assert.ok(!/sulla torre/.test(DM.deploy(G, 'K', T[2].x, T[2].y)));
  assert.ok(!G.units.some(v => v.t === 'K' && v.tw));
});

test('Assedio: annullare la salita; se la torre crolla, chi c’è sopra cade dentro le mura e perde metà della vita', () => {
  const G = fight(sgame('medioevo', 'piccola')), S = G.bat.siege;
  const w = G.walls.find(w => w.tower);
  clearAround(G, w.x, w.y, 3);
  G.p = S.def;
  const a = DM.addUnit(G, 'F', S.def, ...inward(S, w, .7)), x0 = a.x, m0 = G.moved;
  DM.siegeAct(G, a, 'torre');
  assert.match(DM.undoMove(G, a), /annullata/);
  assert.ok(!a.tw && a.x === x0 && !a.m && G.moved === m0);
  DM.siegeAct(G, a, 'torre');
  // il Trabucco di chi attacca abbatte la torre
  G.p = S.att;
  const P = DM.addUnit(G, 'P', S.att, ...inward(S, w, -3));
  w.hp = 100;
  const msg = DM.shootAt(G, P, DM.shootTargets(G, w.x, w.y).find(t => t.type === 'wall' && t.w === w));
  assert.ok(!G.walls.includes(w));
  assert.match(msg, /La torre crolla/);
  assert.ok(!a.tw && a.hp === DM.TROOPS.F.hp - Math.floor(DM.TROOPS.F.hp / 2) && DM.siegeInside(S, a.x, a.y, 0));
});

test('Assedio: la scala prende mossa e sparo del turno; lassù si è scoperti; dal turno dopo si scavalca', () => {
  const G = fight(sgame('medioevo', 'piccola')), S = G.bat.siege;
  const w = G.walls.find(w => !w.gate && !w.tower && !G.walls.some(z => (z.tower || z.gate) && Math.hypot(z.x - w.x, z.y - w.y) < 2.2));
  clearAround(G, w.x, w.y, 3);
  G.p = S.att;
  const u = DM.addUnit(G, 'S', S.att, ...inward(S, w, -.6)), d = DM.addUnit(G, 'S', S.def, ...inward(S, w, .7));
  assert.deepEqual(DM.siegeActs(G, u).map(z => z[0]), ['scala']);
  assert.ok(DM.wallBetween(G, S.def, d.x, d.y, u.x, u.y) === null, 'chi difende non è riparato dai suoi muri: è chi attacca a essere scoperto');
  assert.match(DM.siegeAct(G, u, 'scala'), /scala/);
  assert.ok(u.lad === w.id && u.m && u.s);
  assert.match(DM.siegeActError(G, DM.addUnit(G, 'S', S.att, ...inward(S, w, -.65)), 'scala'), /pezzo di muro/, 'una scala per pezzo');
  // chi difende la colpisce in pieno, anche corpo a corpo
  G.p = S.def; d.m = d.s = false;
  const hp0 = u.hp;
  assert.match(DM.shootAt(G, d, DM.shootTargets(G, u.x, u.y).find(t => t.type === 'units' && t.units.includes(u))), /danni/);
  assert.equal(u.hp, hp0 - DM.TROOPS.S.dmg);
  // il turno dopo: da lassù colpisce chi sta dentro (il suo muro non lo ripara più), oppure scavalca
  G.p = S.att; u.m = u.s = false; u.mc = 0; delete u.climb;
  assert.ok(!DM.wallBetween(G, S.att, u.x, u.y, d.x, d.y));
  assert.match(DM.moveUnit(G, u, ...inward(S, w, 1.6)), /Scavalca le mura/);
  assert.ok(!u.lad && DM.siegeInside(S, u.x, u.y, 0));
});

test('Assedio: la torre d’assedio (solo per chi attacca, 6 punti) porta 6 truppe a piedi e, attaccata alle mura, le fa scendere dentro', () => {
  const G = sgame('medioevo', 'piccola'), S = G.bat.siege;
  assert.ok(!DM.battleKeys(G, S.def).includes('W'));
  assert.ok(DM.battleKeys(G, S.att).includes('W'));
  assert.equal(DM.battlePrice('W'), 6);
  fight(G);
  const w = G.walls.find(w => !w.gate && !w.tower && !G.walls.some(z => (z.tower || z.gate) && Math.hypot(z.x - w.x, z.y - w.y) < 2.2));
  clearAround(G, w.x, w.y, 4);
  G.p = S.att;
  const v = DM.addUnit(G, 'W', S.att, ...inward(S, w, -3));
  const k = DM.addUnit(G, 'K', S.att, v.x + .8, v.y), F = Array.from({ length: 7 }, (_, i) => DM.addUnit(G, i % 2 ? 'F' : 'S', S.att, v.x + Math.cos(i) * .7, v.y + Math.sin(i) * .7));
  assert.match(DM.boardError(G, v, k), /a piedi/);
  F.slice(0, 6).forEach(u => { assert.equal(DM.boardError(G, v, u), ''); DM.board(G, v, u); });
  assert.equal(DM.aboard(G, v).length, 6);
  assert.match(DM.boardError(G, v, F[6]), /posto/);
  assert.equal(DM.siegeTowerTouch(G, v), null);
  // fuori dalle mura si scende come sempre; attaccata alle mura si scende dentro
  const out = DM.aboard(G, v)[0];
  DM.unboard(G, v, out);
  assert.ok(!out.carried && !DM.siegeInside(S, out.x, out.y, 0));
  DM.board(G, v, out);
  [v.x, v.y] = inward(S, w, -.6); DM.syncCarried(G);
  assert.equal(DM.siegeTowerTouch(G, v), w);
  const u = DM.aboard(G, v)[0];
  assert.match(DM.unboard(G, v, u), /dentro la città/);
  assert.ok(!u.carried && u.m && DM.siegeInside(S, u.x, u.y, 0));
});

test('Assedio: i bot fanno altre torri, comprano le torri d’assedio e ci fanno salire i fanti', () => {
  seeded(5);
  const G = sgame('medioevo', 'media'), S = G.bat.siege, n0 = G.walls.filter(w => w.tower).length;
  DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
  DM.botPlayTurn(G);
  assert.ok(G.walls.filter(w => w.tower).length > n0, 'chi difende fa altre torri');
  if (G.p === S.def) DM.endTurn(G);
  DM.botPlayTurn(G);
  const W = G.units.filter(u => u.o === S.att && u.t === 'W');
  assert.ok(W.length >= 1, 'chi attacca compra una torre d’assedio');
  assert.ok(W.every(v => DM.aboard(G, v).length === DM.SIEGE_WT.seats && DM.aboard(G, v).every(u => DM.siegeFoot(u.t))));
});

test('Assedio, Polvere da sparo: il Petardiere (3 punti, solo chi attacca) attacca il petardo; la miccia si accende al turno dopo, poi la porta salta', () => {
  const G = sgame('polvere', 'piccola'), S = G.bat.siege;
  assert.ok(DM.battleKeys(G, S.att).includes('D') && !DM.battleKeys(G, S.def).includes('D'));
  assert.equal(DM.battlePrice('D'), 3);
  fight(G);
  const g = G.walls.find(w => w.gate), [ox, oy] = inward(S, g, -.6);
  clearAround(G, g.x, g.y, 3);
  G.p = S.att;
  const u = DM.addUnit(G, 'D', S.att, ox, oy), near = DM.addUnit(G, 'S', S.def, ...inward(S, g, .8));
  assert.deepEqual(DM.siegeActs(G, u).map(z => z[0]), ['petardo']);
  assert.match(DM.siegeAct(G, u, 'petardo'), /petardo alla porta/);
  assert.ok(g.pet && u.pet === g.id && u.m && u.s);
  DM.endTurn(G);   // tocca a chi difende: il petardo è lì, la miccia ancora no
  assert.ok(g.pet && !g.pet.lit);
  const m = DM.endTurn(G);   // il turno dopo di chi attacca: si accende
  assert.match(m, /miccia/);
  assert.ok(g.pet.lit && G.p === S.att);
  u.x -= 3;   // il Petardiere si allontana; il Moschettiere dietro la porta no
  const hp0 = near.hp, b = DM.endTurn(G);
  assert.match(b, /BUM/);
  assert.ok(!G.walls.includes(g), 'la porta è saltata');
  assert.equal(near.hp, hp0 - DM.SIEGE_PETARD.dmg);
  assert.equal(u.hp, 120);
});

test('Assedio, Polvere da sparo: se il Petardiere muore prima che si accenda la miccia, il petardo non scoppia', () => {
  const G = fight(sgame('polvere', 'piccola')), S = G.bat.siege;
  const g = G.walls.find(w => w.gate);
  clearAround(G, g.x, g.y, 3);
  G.p = S.att;
  const u = DM.addUnit(G, 'D', S.att, ...inward(S, g, -.6));
  DM.siegePetard(G, u);
  DM.endTurn(G);
  u.hp = 0; DM.cleanupDead(G);
  assert.match(DM.endTurn(G), /non scoppia/);
  assert.ok(G.walls.includes(g) && !g.pet);
});

// ---- l'Assedio moderno (in Damamondo): barriere, posti di blocco e bunker; stesse regole, parole di oggi ----
const OLD = /\b(mur[oa]|port[ae]|torr[ei]|merli)\b/i;
test('Assedio moderno: barriere, posti di blocco e bunker; Soldati, Carrarmati ed Elicotteri; niente macchine, Torre d’assedio e Petardiere', () => {
  const G = sgame('normale', 'media', 10), S = G.bat.siege;
  assert.ok(DM.siegeNow(G)); assert.ok(!DM.siegeNow(sgame('medioevo', 'media', 10))); DM.setMode('normale');
  const pick = f => G.walls.find(f), g = pick(w => w.gate), b = pick(w => w.tower), m = pick(w => !w.gate && !w.tower);
  assert.deepEqual([g, b, m].map(DM.wallName), ['Posto di blocco', 'Bunker', 'Barriera']);
  assert.deepEqual([g.hp, b.hp, m.hp], [DM.SIEGE_GATE, DM.SIEGE_TOWER, DM.WALL.hp]);
  for (const o of [S.att, S.def]) assert.deepEqual(DM.battleKeys(G, o).slice().sort(), ['E', 'S', 'T']);
  for (let n = 1; n <= 16; n++) assert.doesNotMatch(DM.siegeGroundText(sgame('normale', 'media', n)), OLD);
  assert.doesNotMatch(DM.siegePointsText(G, S.def), OLD);
  assert.equal(DM.SIEGE.grande.rounds, 75);
});

test('Assedio moderno: il Soldato nel bunker (si fa, si entra, si esce, crolla) e la scala sulla barriera, sempre con le parole giuste', () => {
  const G = sgame('normale', 'piccola', 10), S = G.bat.siege, said = [];
  const say = m => { said.push(m); return m; };
  const plain = G.walls.find(w => !w.gate && !w.tower), p0 = G.players[S.def].pts;
  say(DM.siegeWallActs(G, plain)[0][1]); say(DM.siegeWallNote(G, plain));
  assert.match(say(DM.siegeWallAct(G, plain, 'torre')), /bunker \(vita 4\.500\)/); assert.equal(G.players[S.def].pts, p0 - DM.SIEGE_TOWER_PTS);
  assert.equal(DM.wallName(plain), 'Bunker'); say(DM.siegeWallNote(G, plain));
  assert.match(say(DM.siegeWallAct(G, plain, 'togli')), /torna barriera/); assert.equal(DM.wallName(plain), 'Barriera');
  const b = G.walls.find(w => w.tower); say(DM.battleZoneHint(G, S.def));
  DM.battleBuy(G, 'S'); assert.match(say(DM.deploy(G, 'S', b.x, b.y)), /nel bunker/);
  const u = G.units.find(v => v.tw === b.id); assert.ok(u); say(DM.siegeChip(G, u));
  DM.endTurn(G); DM.battleBuy(G, 'S'); DM.deploy(G, 'S', ...spot(G, S.att)); DM.endTurn(G);
  assert.equal(DM.stat(G, u)[1], DM.TROOPS.S.range * 2, 'gittata doppia');
  G.p = S.def; say(DM.moveUnit(G, u, ...inward(S, b, -2))); assert.ok(u.tw, 'fuori non si esce');
  assert.match(say(DM.moveUnit(G, u, ...inward(S, b, .8))), /Esce dal bunker/); assert.ok(!u.tw);
  u.m = false; G.moved = 0; assert.deepEqual(DM.siegeActs(G, u).map(z => { say(z[2]); return z[0]; }), ['torre']);
  assert.match(say(DM.siegeAct(G, u, 'torre')), /entrato nel bunker/); assert.ok(u.tw);
  const tk = DM.addUnit(G, 'T', S.def, ...inward(S, b, .9)); assert.match(say(DM.siegeActError(G, tk, 'torre')), /solo i Soldati/); assert.deepEqual(DM.siegeActs(G, tk), []);
  // il bunker crolla: chi c'è dentro perde metà della vita
  const hp = u.hp; G.walls = G.walls.filter(w => w !== b); assert.match(say(DM.siegeFall(G)), /Il bunker crolla/); assert.equal(u.hp, hp - Math.floor(hp / 2));
  // la scala
  const w = G.walls.find(z => !z.gate && !z.tower && Math.hypot(z.x - b.x, z.y - b.y) > 3); G.p = S.att; G.moved = 0;
  clearAround(G, w.x, w.y, 2.5);
  const a = DM.addUnit(G, 'S', S.att, ...inward(S, w, -.5)); assert.deepEqual(DM.siegeActs(G, a).map(z => z[0]), ['scala']);
  say(DM.siegeAct(G, a, 'scala')); assert.ok(a.lad); say(DM.siegeChip(G, a)); a.m = a.s = false; G.moved = 0;
  assert.match(say(DM.moveUnit(G, a, ...inward(S, w, .9))), /Scavalca la barriera/);
  // un Carrarmato contro la barriera; contro chi sta dietro fa metà danno, l'Elicottero no
  const t2 = DM.addUnit(G, 'T', S.att, ...inward(S, w, -1.2)), d = DM.addUnit(G, 'T', S.def, ...inward(S, w, .7)); a.x += 30; G.shots = 0;
  const w0 = w.hp; G.tapR = .3; say(DM.shootAt(G, t2, DM.shootTargets(G, w.x, w.y).find(z => z.type === 'wall' && z.w === w))); assert.equal(w.hp, w0 - DM.TROOPS.T.dmg); t2.s = false;
  assert.equal(!!DM.wallBetween(G, S.att, t2.x, t2.y, d.x, d.y), true);
  assert.match(say(DM.shootAt(G, t2, DM.shootTargets(G, d.x, d.y).find(z => z.type === 'units'))), /ietro le barriere: metà danno/);
  for (const m of said) assert.doesNotMatch(m, OLD, m);
});

test('Assedio, i bot che attaccano non si bloccano: senza macchine da guerra sparano alle mura tutti; l’ingorgo davanti a un ponte si apre', () => {
  // moderno: 6 Soldati davanti a una barriera, nessun nemico in vista: la barriera perde vita
  seeded(3);
  let G = sgame('normale', 'piccola', 10), S = G.bat.siege; fight(G); G.units = []; G.p = S.att;
  const w = G.walls.find(z => !z.gate && !z.tower), all = () => G.walls.reduce((s, z) => s + z.hp, 0), h0 = all();
  for (let i = 0; i < 6; i++) DM.addUnit(G, 'S', S.att, ...inward(S, w, -1 - i * .05).map((v, k) => v + (k ? (i - 2.5) * .7 : 0)));
  DM.addUnit(G, 'S', S.def, S.cx, S.cy); DM.setBot(G, S.att, 'normale'); DM.botPlayTurn(G);
  assert.ok(all() < h0, 'le barriere prendono danno');
  // Medioevo, grande, con la palude e il fiume: qui le macchine restavano ferme per 60 giri
  const G2 = sgame('medioevo', 'grande', 2), S2 = G2.bat.siege, b = G2.bridges.slice().sort((a, c) => Math.abs((a.y1 + a.y2) / 2 - S2.cy) - Math.abs((c.y1 + c.y2) / 2 - S2.cy))[0];
  S2.side = 0; G2.bat.dep = false; G2.units = []; G2.p = S2.att; G2.moved = 0; G2.shots = 0;
  // la stessa posizione vista nella partita: Trabucchi e Torri d'assedio stretti intorno a quello che sta per salire sul ponte
  const P = [['P', 25.05, 22.85], ['P', 25.5, 23.75], ['P', 25.02, 24.63], ['P', 24.5, 25.6], ['P', 25.4, 26.3], ['P', 23.4, 22.4], ['W', 25.9, 25.1], ['W', 23.7, 24.9], ['W', 24.2, 23.9]].map(([t, x, y]) => DM.addUnit(G2, t, S2.att, x, y));
  P.filter(u => u.t === 'W').forEach(v => { const u = DM.addUnit(G2, 'S', S2.att, v.x, v.y); u.carried = v.id; }); DM.addUnit(G2, 'S', S2.def, S2.cx, S2.cy);
  assert.ok(b); DM.setBot(G2, 0, 'normale'); DM.setBot(G2, 1, 'normale');
  const x0 = P[0].x; for (let i = 0; i < 16 && G2.phase === 'play'; i++) { DM.botPlayTurn(G2); if (G2.phase === 'play') DM.endTurn(G2); }
  assert.ok(P.some(u => u.x > x0 + 1.5), 'qualcuno ha passato il ponte: ' + P.map(u => u.t + u.x.toFixed(1)).join(' '));
});

test('Assedio moderno, il bot che difende: poco più di metà dei punti in Elicotteri, il resto Soldati, nessun bunker in più', () => {
  const E = { piccola: 1, media: 3, grande: 7 };
  Object.keys(E).forEach(k => {
    seeded(5);
    const G = sgame('normale', k, 7), S = G.bat.siege, P = G.players[S.def].pts, L = DM.battleBotArmy(G, S.def), n = t => L.filter(x => x === t).length;
    assert.equal(n('E'), E[k], k); assert.equal(n('E') + n('S'), L.length, 'solo Elicotteri e Soldati');
    assert.equal(L.reduce((s, x) => s + DM.battlePrice(x), 0), P, 'spende tutto, e non di più'); assert.equal(G.players[S.def].pts, P);
    const T0 = G.walls.filter(w => w.tower).length;
    G.p = S.def; DM.setBot(G, S.def, 'normale'); for (const _ of DM.battleBotDeploy(G)) { /* schiera */ }
    assert.equal(G.walls.filter(w => w.tower).length, T0, 'nessun bunker in più');
    assert.equal(G.units.filter(u => u.o === S.def && u.t === 'E').length, E[k]);
  });
});

test('Assedio moderno: i punti di chi difende (60% nella piccola, 65% nella media, 82% nella grande)', () => {
  assert.deepEqual(['piccola', 'media', 'grande'].map(k => DM.siegeDef(k, '', 'normale')), [.65, .65, .82]);
  for (const [m, v] of [['antica', [.7, .45, .4]], ['medioevo', [.85, .55, .45]], ['polvere', [.85, .55, .5]]]) assert.deepEqual(['piccola', 'media', 'grande'].map(k => DM.siegeDef(k, '', m)), v, m);
  ['normale', 'medioevo'].forEach(m => { const G = sgame(m, 'media', 10), S = G.bat.siege; assert.equal(G.players[S.def].pts, Math.round(100 * DM.siegeDef('media', S.ground, m)), m); });
});
test('Assedio moderno, il bot che difende: gli Elicotteri sparano prima agli Elicotteri nemici, e se sono lontani ci vanno incontro', () => {
  const mk = d => { seeded(4); const G = sgame('normale', 'media', 10), S = G.bat.siege; fight(G); G.units = []; G.p = S.def; DM.setBot(G, S.def, 'normale');
    const h = DM.addUnit(G, 'E', S.def, S.cx, S.cy), e = DM.addUnit(G, 'E', S.att, S.cx + d, S.cy), s = DM.addUnit(G, 'S', S.att, S.cx + 1.5, S.cy + 1); return { G, S, h, e, s }; };
  const A = mk(3); DM.botPlayTurn(A.G);
  assert.ok(A.e.hp < 2000, 'ha colpito l’Elicottero'); assert.equal(A.s.hp, 100, 'il Soldato no');
  const B = mk(8), d0 = 8; DM.botPlayTurn(B.G);
  assert.ok(Math.hypot(B.h.x - B.e.x, B.h.y - B.e.y) < d0 - 1, 'gli è andato incontro');
});

// chi è entrato in città: la piazza va difesa (anche da chi sta sulle torri) e va presa
function inCity(side) {   // side: 'att' o 'def', di chi è il turno
  seeded(3);
  const G = fight(sgame('antica', 'piccola', 7)), S = G.bat.siege;
  bare(G, S[side]);
  const far = u => Math.hypot(u.x - S.cx, u.y - S.cy);
  const onTower = (t, i) => { const w = G.walls.filter(w => w.tower)[i], u = DM.addUnit(G, t, S.def, w.x, w.y); u.tw = w.id; return u; };
  return { G, S, far, onTower };
}

test('Assedio, i bot di chi difende: se il nemico entra, dalle torri si scende e si va in piazza', () => {
  const { G, S, far, onTower } = inCity('def');
  const l = onTower('L', 0), d0 = far(l);
  DM.addUnit(G, 'T', S.att, S.cx + .5, S.cy);
  DM.botPlayTurn(G);
  assert.ok(!l.tw, 'il Legionario scende dalla torre');
  assert.ok(far(l) < d0 - .5, 'e va verso la piazza (' + d0.toFixed(1) + ' → ' + far(l).toFixed(1) + ')');
});

test('Assedio, i bot di chi difende: finché nessuno entra, chi sta sulla torre ci resta', () => {
  const { G, S, onTower } = inCity('def');
  const l = onTower('F', 0);
  DM.addUnit(G, 'S', S.att, S.cx, S.cy + S.r + 5);
  DM.botPlayTurn(G);
  assert.ok(l.tw, 'l’Arciere resta sulla torre');
});

test('Assedio, i bot di chi attacca: entrati e più forti, prendono subito la piazza, anche con dei nemici sulle torri', () => {
  seeded(3);
  const G = fight(sgame('antica', 'grande', 2925)), S = G.bat.siege;
  bare(G, S.att);
  G.walls.filter(w => w.tower).slice(0, 3).forEach(w => { DM.addUnit(G, 'L', S.def, w.x, w.y).tw = w.id; });
  for (let i = 0; i < 8; i++) DM.addUnit(G, 'L', S.att, S.cx - 3 + (i % 6) * .6, S.cy + S.r * .6 + Math.floor(i / 6) * .6);
  const r = G.round;
  while (G.phase === 'play' && G.round < r + 9) { if (G.p === S.att) DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G); }   // (prima ci mettevano 16 giri)
  assert.equal(G.phase, 'over', 'la piazza è presa entro 9 giri');
  assert.equal(G.winner, S.att);
});
