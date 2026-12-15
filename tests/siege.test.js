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
  assert.equal(G.players[S.def].pts, 70, 'in pianura chi difende ha il 10% in più (60% + 10%)');
  assert.equal(G.p, S.def, 'prima chi difende');
  assert.deepEqual(G.bat.water, [], 'niente navi');
  assert.ok(DM.battleKeys(G, S.def).includes('P') && DM.battleKeys(G, S.def).includes('Q'), 'anche chi difende compra Trabucco e Ariete');
  assert.ok(DM.battleKeys(G, S.att).includes('P') && DM.battleKeys(G, S.att).includes('Q'), 'Trabucco e Ariete per chi attacca');
  assert.ok(!DM.battleKeys(G, S.def).some(t => DM.TROOPS[t].kind === 'sea'), 'niente navi');
  const p0 = G.players[S.def].pts;
  assert.doesNotMatch(DM.battleBuy(G, 'Q'), /non c’è/);
  assert.equal(G.players[S.def].pts, p0 - DM.battlePrice('Q'));
  // nel negozio: i punti di tutti e due, con il perché
  assert.match(DM.siegePointsText(G, S.def), /Chi attacca: <b>100 punti<\/b> · 🏰 Chi difende \(tu\): <b>70 punti<\/b> \(il 70% di 100, perché ha le mura; il 10% in più perché la città è in pianura\)/);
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
