// 🧪 Le Battaglie storiche (js/historic.js): le Termopili e Zama
const test = require('node:test'), assert = require('node:assert/strict');
const load = require('./load');

const newTE = (human) => { const DM = load(); const G = DM.newHist('termopili', human || [0, 1], 'normale'); return { DM, G }; };

test('Termopili: il campo, gli eserciti già schierati, il muro dei Focesi con la porta, 40 giri', () => {
  const { DM, G } = newTE();
  assert.equal(DM.W, 40); assert.equal(DM.H, 28);
  assert.deepEqual(G.names, ['Persiani', 'Greci']);
  assert.equal(G.bat.hist, 'termopili'); assert.equal(G.bat.dep, false); assert.equal(G.bat.rounds, 40);
  assert.equal(G.units.filter(u => u.o === 0).length, 76);
  assert.equal(G.units.filter(u => u.o === 1).length, 33);
  assert.equal(G.units.filter(u => u.o === 0 && u.path).length, 10);   // gli Immortali
  assert.equal(G.units.filter(u => u.o === 1 && u.path).length, 5);    // i Focesi
  assert.ok(G.walls.length >= 2 && G.walls.every(w => w.o === 1 && Math.abs(w.x1 - 24.6) < 1e-9));
  assert.equal(G.walls.filter(w => w.gate).length, 1);
  assert.deepEqual(G.players.map(q => q.pts), [0, 0]);   // non si compra niente
  assert.equal(G.p, 0); assert.equal(G.round, 1);
  // nessuna truppa sopra un'altra, nessuna in acqua o sulle rupi
  for (const u of G.units) {
    assert.ok(DM.baseSpeed(G, u.t, u.x, u.y, u.o) > 0, u.t + ' ' + u.x + ',' + u.y);
    assert.ok(!DM.battleCrowd(G, u.t, u.o, u.x, u.y, u));
  }
});

test('Termopili: le rupi non si passano; il sentiero per i Persiani si apre al giro 8 (i Greci lo usano sempre)', () => {
  const { DM, G } = newTE();
  const [x, y] = [23, 21.8];   // in mezzo al sentiero
  assert.equal(DM.bAt(G, 30, 26), 'A');
  assert.equal(DM.baseSpeed(G, 'S', 30, 26, 0), 0); assert.equal(DM.baseSpeed(G, 'S', 30, 26, 1), 0);
  assert.equal(DM.baseSpeed(G, 'S', x, y, 0), 0);
  assert.ok(DM.baseSpeed(G, 'S', x, y, 1) > 0);
  assert.match(DM.histStatus(G), /sentiero dal giro 8/);
  G.round = 8;
  assert.ok(DM.baseSpeed(G, 'S', x, y, 0) > 0);
  assert.match(DM.histStatus(G), /sentiero aperto/);
});

test('Termopili: nella porta del muro passano solo i Greci', () => {
  const { DM, G } = newTE();
  const g = G.walls.find(w => w.gate), wl = G.walls.find(w => !w.gate);
  assert.ok(DM.wallBlocker(G, 0, g.x - .5, g.y, g.x + .5, g.y));
  assert.equal(DM.wallBlocker(G, 1, g.x - .5, g.y, g.x + .5, g.y), null);
  assert.ok(DM.wallBlocker(G, 1, wl.x - .5, wl.y, wl.x + .5, wl.y));
});

test('Termopili: al giro 8 il messaggio del sentiero; allo scadere dei giri vincono i Greci', () => {
  const { DM, G } = newTE();
  G.round = 7; G.p = 1;
  assert.match(DM.endTurn(G), /Efialte/);
  assert.equal(G.round, 8);
  G.round = 40; G.p = 1;
  const m = DM.endTurn(G);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 1);
  assert.match(m, /Vincono i Greci/);
});

test('Termopili: i Persiani vincono con 15 truppe oltre la Porta di levante, alla fine del loro turno', () => {
  const { DM, G } = newTE();
  const P = G.units.filter(u => u.o === 0 && DM.TROOPS[u.t].kind === 'land').slice(0, 15);
  P.forEach((u, i) => { u.x = 36.3 + (i % 3) * .7; u.y = 10.5 + Math.floor(i / 3) * .7; });
  assert.equal(DM.histPassed(G), 15);
  const m = DM.endTurn(G);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 0);
  assert.match(m, /Vincono i Persiani/);
});

test('Termopili: si salva e si riapre (il campo, il sentiero, il muro)', () => {
  const { DM, G } = newTE();
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(DM.histOf(H).id, 'termopili');
  assert.equal(H.walls.length, G.walls.length);
  assert.equal(H.units.filter(u => u.path).length, 15);
  assert.equal(DM.baseSpeed(H, 'S', 23, 21.8, 0), 0);
});

test('Termopili: i bot giocano; gli Immortali aspettano all’imbocco del sentiero, poi lo prendono; i Greci restano nel passo', () => {
  const { DM, G } = newTE([]);
  let s = 7; DM.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const end = DM.HIST.termopili.path[DM.HIST.termopili.path.length - 1];
  for (let t = 0; t < 2 * 14 && G.phase === 'play'; t++) {
    DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G);
    if (G.round < 8) assert.ok(G.units.every(u => u.o !== 0 || !DM.histOnPath(G, u.x, u.y) || u.y <= DM.HIST.termopili.foot(u.x) + .3), 'nessun persiano sul sentiero prima del giro 8');
  }
  const imm = G.units.filter(u => u.o === 0 && u.path);
  assert.ok(imm.some(u => u.x > 15 && u.y > 18), 'gli Immortali sono sul sentiero: ' + imm.map(u => u.x.toFixed(1) + ',' + u.y.toFixed(1)).join(' '));
  assert.ok(G.units.filter(u => u.o === 1 && !u.path).every(u => u.x > 15), 'i Greci non escono dalla Porta di ponente');
  assert.ok(end);
});

// ======== Zama ========
const newZA = (human) => { const DM = load(); const G = DM.newHist('zama', human || [0, 1], 'normale'); return { DM, G }; };
// un Romano (Arciere) tira a un Elefante: lo mette a tiro e spara
const shootEl = (DM, G, el) => {
  const a = G.units.find(u => u.o === 0 && u.t === 'F' && !u.s);
  a.x = el.x - 1.5; a.y = el.y; G.shots = 0;
  return DM.shootAt(G, a, { type: 'units', units: [el], lead: el });
};

test('Zama: il campo, gli eserciti già schierati, i tre corridoi davanti ai tre Elefanti', () => {
  const { DM, G } = newZA();
  assert.deepEqual(G.names, ['Romani', 'Cartaginesi']);
  assert.equal(G.bat.hist, 'zama'); assert.equal(G.bat.rounds, 40); assert.equal(G.walls.length, 0);
  assert.equal(G.units.filter(u => u.o === 0).length, 50);
  assert.equal(G.units.filter(u => u.o === 1).length, 51);
  const el = G.units.filter(u => u.t === 'T');
  assert.equal(el.length, 3); assert.ok(el.every(u => u.o === 1));
  // nei corridoi (all'altezza degli Elefanti) non c'è nessun Legionario romano
  DM.HIST.zama.lanes.forEach(y => assert.ok(G.units.every(u => !(u.o === 0 && u.t === 'L' && Math.abs(u.y - y) < .45)), 'corridoio ' + y));
  assert.match(DM.histStatus(G), /0\/5/);
});

test('Zama: al 5º colpo dei Romani l’Elefante va in panico; non obbedisce, scappa all’indietro e travolge anche i Cartaginesi', () => {
  const { DM, G } = newZA();
  const el = G.units.find(u => u.t === 'T');
  for (let i = 1; i <= 4; i++) { assert.match(shootEl(DM, G, el), new RegExp(i + '/5')); }
  assert.match(shootEl(DM, G, el), /panico/);
  assert.ok(el.pn > G.round);
  // un cartaginese proprio dietro l'Elefante
  const c = G.units.find(u => u.o === 1 && u.t === 'S'); c.x = el.x + 1.2; c.y = el.y; const hp = c.hp;
  const x0 = el.x, m = DM.endTurn(G);   // tocca ai Cartaginesi: l'Elefante scappa
  assert.equal(G.p, 1);
  assert.match(m, /scappano/);
  assert.ok(el.x > x0 + 1, 'è scappato verso est');
  assert.ok(!G.units.includes(c) || c.hp < hp, 'ha travolto il cartaginese');
  assert.match(DM.moveUnit(G, el, el.x - 1, el.y), /panico/);
  assert.match(DM.histStatus(G), /🎺/);
  assert.equal(DM.histBadge(G, el), '🎺'); assert.equal(DM.histBadge(G, c), '');
});

test('Zama: si calma dopo 2 giri; al massimo 2 panici per Elefante', () => {
  const { DM, G } = newZA();
  const el = G.units.find(u => u.t === 'T');
  for (let k = 0; k < 2; k++) {
    G.p = 0;
    for (let i = 0; i < 5; i++) shootEl(DM, G, el);
    assert.ok(el.pn > G.round);
    G.round = el.pn; G.p = 0;   // passati i 2 giri
    assert.doesNotMatch(DM.moveUnit(G, el, el.x - .5, el.y) || '', /panico/);
    G.units.filter(u => u.o === 0).forEach(u => { u.s = false; });
  }
  G.p = 0; el.hp = 3000;
  const m = shootEl(DM, G, el);
  assert.doesNotMatch(m, /si spaventa/);
  assert.equal(el.pc, 2);
  assert.match(DM.histStatus(G), /💪/);
});

test('Zama: si salva e si riapre; i bot giocano', () => {
  const { DM, G } = newZA([]);
  let s = 5; DM.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let t = 0; t < 2 * 6 && G.phase === 'play'; t++) { DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G); }
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(DM.histOf(H).id, 'zama');
  assert.deepEqual(H.units.map(u => [u.t, u.fear || 0, u.pn || 0]), G.units.map(u => [u.t, u.fear || 0, u.pn || 0]));
  assert.ok(G.units.some(u => u.o === 0 && u.x > 18) || G.units.some(u => u.o === 1 && u.x < 24), 'gli eserciti si sono mossi');
});

// ======== Waterloo ========
const newWA = (human) => { const DM = load(); const G = DM.newHist('waterloo', human || [0, 1], 'normale'); return { DM, G }; };

test('Waterloo: il campo, gli eserciti, le tre fattorie con le mura e la porta degli Alleati', () => {
  const { DM, G } = newWA();
  assert.deepEqual(G.names, ['Francesi', 'Alleati']); assert.equal(DM.mode, 'polvere');
  assert.equal(G.units.filter(u => u.o === 0).length, 68);
  assert.equal(G.units.filter(u => u.o === 1).length, 50);
  assert.equal(G.units.filter(u => u.o === 0 && u.t === 'R').length, 10);   // la Guardia
  assert.equal(G.walls.filter(w => w.gate).length, 3);
  assert.ok(G.walls.every(w => w.o === 1));
  const f = DM.HIST.waterloo.forts[1];   // La Haye Sainte: chi è dentro
  assert.equal(G.units.filter(u => u.o === 1 && Math.abs(u.x - f.x) < f.w / 2 && Math.abs(u.y - f.y) < f.w / 2).length, 4);
  assert.match(DM.histStatus(G), /fango[\s\S]*Prussiani dal giro 24[\s\S]*0\/10[\s\S]*Guardia 10/);
});

test('Waterloo: il fango (Cannoni fermi, cavalleria lenta), la cresta bassa, le colonne francesi', () => {
  const { DM, G } = newWA();
  const P = G.units.find(u => u.o === 0 && u.t === 'P');
  assert.match(DM.moveUnit(G, P, P.x + .3, P.y), /fango/);
  const K = G.units.find(u => u.o === 0 && u.t === 'K');
  assert.equal(DM.speedAt(G, K, K.x + .5, K.y), 1.5);
  assert.equal(DM.chargeOk(G, K), false);
  // la cresta: niente gittata doppia
  const S = G.units.find(u => u.o === 1 && u.t === 'S'); S.x = 28.5; S.y = 14; assert.equal(DM.bAt(G, S.x, S.y), 'M');
  assert.equal(DM.stat(G, S)[1], 1.5);
  // le colonne: i Moschettieri francesi vicini si muovono con una mossa sola
  const col = G.units.filter(u => u.o === 0 && u.t === 'S').slice(0, 6);
  assert.ok(col.every(u => DM.chargeOk(G, u)));
  assert.equal(DM.chargeOk(G, G.units.find(u => u.o === 1 && u.t === 'S')), false);
  G.round = 4; G.moved = 0;
  const m = DM.groupMove(G, col, col[0].x + 1, col[0].y);
  assert.match(m.msg, /colonne/); assert.equal(G.moved, 1);
});

test('Waterloo: al giro 24 arrivano i Prussiani (degli Alleati); senza la Guardia vincono gli Alleati', () => {
  const { DM, G } = newWA();
  G.round = 23; G.p = 1;
  const m = DM.endTurn(G);
  assert.match(m, /Prussiani/);
  const pr = G.units.filter(u => u.pr);
  assert.equal(pr.length, 26); assert.ok(pr.every(u => u.o === 1 && u.y > 22));
  G.units = G.units.filter(u => !(u.o === 0 && u.t === 'R'));
  G.p = 1;
  const m2 = DM.endTurn(G);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 1); assert.match(m2, /Garde recule/);
});

test('Waterloo: i Francesi vincono con 10 truppe oltre la linea; si salva e si riapre; i bot giocano', () => {
  const { DM, G } = newWA([]);
  let s = 3; DM.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let t = 0; t < 2 * 5 && G.phase === 'play'; t++) { DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G); }
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(DM.histOf(H).id, 'waterloo'); assert.equal(H.walls.length, G.walls.length);
  assert.ok(G.units.filter(u => u.o === 0 && u.t === 'S').some(u => u.x > 18), 'i Francesi avanzano');
  G.p = 0; G.units.filter(u => u.o === 0 && u.t === 'S').slice(0, 10).forEach((u, i) => { u.x = 36.5 + (i % 3) * .7; u.y = 10 + Math.floor(i / 3) * .8; });
  const m = DM.endTurn(G);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 0); assert.match(m, /Vincono i Francesi/);
});

test('Gerusalemme: le mura disegnate a mano (4 porte coi nomi, la Torre di Davide), gli eserciti, le valli; si salva e si riapre', () => {
  const DM = load(), G = DM.newHist('gerusalemme', [0, 1], 'normale'), S = G.bat.siege;
  assert.deepEqual(G.names, ['Crociati', 'Fatimidi']);
  assert.equal(G.bat.hist, 'gerusalemme'); assert.equal(G.bat.dep, false); assert.equal(G.bat.rounds, 30); assert.equal(DM.mode, 'medioevo');
  assert.equal(S.shape, 'poly'); assert.equal(S.att, 0); assert.equal(S.def, 1);
  assert.deepEqual(G.walls.filter(w => w.gate).map(w => w.name).sort(), ['Porta di Damasco', 'Porta di Erode', 'Porta di Giaffa', 'Porta di Sion']);
  const dav = G.walls.find(w => w.name === 'Torre di Davide');
  assert.ok(dav && dav.tower && dav.hp === 9000);
  assert.equal(G.units.filter(u => u.o === 0).length, 59);
  assert.equal(G.units.filter(u => u.o === 1).length, 30);
  assert.equal(G.units.filter(u => u.o === 1 && u.tw).length, 6);   // i Balestrieri già sulle torri
  assert.ok(G.units.filter(u => u.o === 1).every(u => DM.siegeInside(S, u.x, u.y, -.01)));
  assert.ok(G.units.filter(u => u.o === 0).every(u => !DM.siegeInside(S, u.x, u.y, 0)));
  assert.deepEqual(G.players.map(q => q.pts), [0, 0]);
  assert.equal(DM.bAt(G, 27.2, 14), 'A');   // le rupi del Cedron
  assert.equal(DM.baseSpeed(G, 'S', 27.2, 14, 0), 0);
  assert.equal(DM.bAt(G, 12, 15), 'M');     // la valle di Hinnom
  assert.equal(DM.bAt(G, 19, 4), 'P');      // a nord: la pianura
  assert.equal(DM.bAt(G, 17.5, 21), 'P');   // il Monte Sion
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(DM.histOf(H).id, 'gerusalemme');
  assert.equal(H.walls.length, G.walls.length);
  assert.equal(H.walls.find(w => w.name === 'Torre di Davide').hp, 9000);
  assert.ok(DM.siegeInside(H.bat.siege, S.cx, S.cy, 0));
});

test('Gerusalemme: al giro 10 arrivano le due Torri d’assedio (6.000 di vita); col bot ci salgono i Fanti', () => {
  const DM = load(), G = DM.newHist('gerusalemme', [1], 'normale');
  G.round = 8; G.p = 1;
  assert.doesNotMatch(DM.endTurn(G), /legno/);   // al giro 9 non ancora
  assert.equal(G.units.filter(u => u.t === 'W').length, 0);
  G.p = 1;
  const msg = DM.endTurn(G);
  assert.equal(G.round, 10); assert.equal(G.p, 0);
  assert.match(msg, /🪵 È arrivato il legno: 2 Torri d’assedio/);
  const W = G.units.filter(u => u.t === 'W');
  assert.equal(W.length, 2);
  assert.ok(W.every(v => v.hp === 6000 && v.mx === 6000 && v.o === 0));
  assert.ok(W.some(v => v.y < 6) && W.some(v => v.y > 22));   // una a nord (Goffredo), una a sud (Raimondo)
  assert.ok(W.every(v => DM.aboard(G, v).length === 6));       // i Crociati sono un bot: ci salgono subito
  assert.equal(DM.endTurn(G).includes('legno'), false);           // una volta sola
});

test('Gerusalemme: il fuoco greco (un Trabucco fatimide brucia la Torre d’assedio per 1 giro, poi le pelli bagnate)', () => {
  const DM = load(), G = DM.newHist('gerusalemme', [0, 1], 'normale');
  G.units = G.units.filter(u => u.o === 1 && u.t === 'P').slice(0, 1);
  const p = G.units[0], v = DM.addUnit(G, 'W', 0, p.x, p.y - 4); v.hp = v.mx = 6000;
  G.round = 12; G.p = 1; G.shots = 0;
  const msg = DM.shootAt(G, p, { type: 'units', units: [v], lead: v });
  assert.ok(v.hp < 6000, msg);
  assert.match(msg, /🔥 Il fuoco greco/);
  assert.equal(v.fire, 13);
  assert.equal(DM.histBadge(G, v), '🔥');
  G.round = 13; G.p = 0;
  assert.match(DM.moveUnit(G, v, v.x, v.y - .3), /brucia/);
  // nello stesso giro non riprende fuoco (le pelli sono ancora bagnate)
  G.p = 1; p.s = false; G.shots = 0;
  assert.doesNotMatch(DM.shootAt(G, p, { type: 'units', units: [v], lead: v }), /fuoco greco/);
  assert.equal(v.fire, 13);
  G.round = 14; G.p = 0;
  assert.doesNotMatch(DM.moveUnit(G, v, v.x, v.y - .3), /brucia/);
  assert.equal(DM.histBadge(G, v), '');
});

test('Gerusalemme: si vince tenendo la piazza del Santo Sepolcro 2 turni; distruggere la città non basta; al giro 30 vincono i Fatimidi', () => {
  const DM = load(), G = DM.newHist('gerusalemme', [0, 1], 'normale'), S = G.bat.siege;
  G.units = G.units.filter(u => Math.hypot(u.x - S.cx, u.y - S.cy) > 3);
  DM.addUnit(G, 'S', 0, S.cx + .5, S.cy);
  assert.match(DM.endTurn(G), /I Crociati sono nella piazza del Santo Sepolcro/);
  DM.endTurn(G);
  assert.match(DM.endTurn(G), /Gerusalemme è presa! Vincono i Crociati/);
  assert.equal(G.winner, 0);
  const G2 = DM.newHist('gerusalemme', [0, 1], 'normale');
  const r = DM.destroySite(G2, DM.siegeCity(G2));
  assert.equal(G2.phase, 'play', r);
  G2.round = 30; G2.p = 1;
  assert.match(DM.endTurn(G2), /esercito egiziano[\s\S]*Vincono i Fatimidi/);
  assert.equal(G2.winner, 1);
});

test('Gerusalemme: i bot giocano; prima del giro 10 i Crociati aspettano ai loro campi', () => {
  const DM = load(), G = DM.newHist('gerusalemme', [], 'normale'), S = G.bat.siege;
  let s = 7; DM.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let t = 0; t < 16 && G.phase === 'play'; t++) { DM.botPlayTurn(G); DM.endTurn(G); }
  assert.equal(G.round, 9);
  assert.ok(G.units.filter(u => u.o === 0).every(u => Math.abs(u.y - S.cy) > 8), 'i Crociati restano ai campi');
  for (let t = 0; t < 120 && G.phase === 'play'; t++) { DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G); }
  assert.equal(G.phase, 'over');
});

test('le truppe prese in prestito: nel Medioevo l’Arciere (Antichità), il Cannone e la Grande Bombarda (Polvere); non si comprano', () => {
  const DM = load();
  DM.setMode('medioevo');
  assert.equal(DM.TROOPS.Y.name, 'Arciere'); assert.deepEqual(DM.TROOPS.Y.from, ['antica', 'F']);
  assert.equal(DM.TROOPS.B.name, 'Cannone'); assert.equal(DM.TROOPS.B.range, 4);
  assert.equal(DM.TROOPS.G.name, 'Grande Bombarda'); assert.equal(DM.TROOPS.G.range, 6);
  assert.ok(DM.TUNDRA_RANGE.includes('Y'));   // chi tira da lontano, come nella sua epoca
  assert.ok(!DM.TROOP_KEYS.includes('Y') && !DM.TROOP_KEYS.includes('B') && !DM.TROOP_KEYS.includes('G'));
  const G = DM.newGame({ mode: 'medioevo', bat: 'media', sz: 60, siege: true }, 5);
  DM.setPlayers(G, 2); DM.battleSetup(G, 'media');
  assert.ok(!DM.battleKeys(G, 0).some(t => 'ABG'.includes(t)));
  DM.setMode('antica');
  assert.equal(DM.TROOPS.A, undefined);   // nelle altre epoche non ci sono
});

test('Costantinopoli: le mura di Teodosio (fossato, muro esterno, muro interno), le porte, gli eserciti; si salva e si riapre', () => {
  const DM = load(), G = DM.newHist('costantinopoli', [0, 1], 'normale'), S = G.bat.siege;
  assert.deepEqual(G.names, ['Ottomani', 'Bizantini']);
  assert.equal(G.bat.rounds, 40); assert.equal(DM.mode, 'medioevo');
  assert.deepEqual(G.walls.filter(w => w.gate && w.name).map(w => w.name).sort(), ['Kerkoporta', 'Porta di Adrianopoli', 'Porta di San Romano', 'Porta d’Oro']);
  assert.equal(G.walls.filter(w => w.gate && w.outer).length, 4);   // le porte del muro esterno
  assert.ok(G.walls.filter(w => w.outer && !w.gate && !w.tower).every(w => w.hp === 2000));
  assert.equal(G.walls.find(w => w.name === 'Kerkoporta').hp, 800);
  const n = o => { const c = {}; G.units.filter(u => u.o === o).forEach(u => c[u.t] = (c[u.t] || 0) + 1); return c; };
  assert.deepEqual(n(0), { S: 28, Y: 20, K: 8, B: 6, G: 1 });
  assert.deepEqual(n(1), { F: 10, S: 10, K: 3, B: 2 });
  assert.equal(G.units.filter(u => u.gius).length, 1);
  assert.equal(DM.bAt(G, 14.5, 12), 'L');   // il fossato
  assert.equal(DM.bAt(G, 26, 2.5), 'S');    // il Corno d'Oro
  assert.equal(DM.bAt(G, 26, 26), 'S');     // il mare di Marmara
  assert.equal(DM.bAt(G, 31.4, 11.8), 'P'); // Santa Sofia
  // da terra si passa solo dalle mura: tra il Corno d'Oro e il muro esterno, e tra il muro e il Marmara, non c'è un varco
  assert.ok(DM.wallBlocks(G, 0, 13, 4.9, 15.9, 4.9) || DM.baseSpeed(G, 'S', 15.9, 4.4, 0) === 0);
  assert.ok(DM.wallBlocks(G, 0, 10, 14.5, 15.85, 14.5));
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.walls.length, G.walls.length);
  assert.equal(H.units.filter(u => u.t === 'G').length, 1);
});

test('Costantinopoli: la Grande Bombarda tira un giro sì e uno no', () => {
  const DM = load(), G = DM.newHist('costantinopoli', [0, 1], 'normale');
  const b = G.units.find(u => u.t === 'G'), w = G.walls.filter(w => w.outer).sort((a, c) => DM.segD(b.x, b.y, a) - DM.segD(b.x, b.y, c))[0];
  assert.equal(DM.shootError(G, b), '');
  G.p = 0;
  const tg = DM.shootTargets(G, w.x, w.y).find(t => t.type === 'wall' && t.w === w);
  assert.ok(tg); DM.shootAt(G, b, tg);
  assert.equal(b.reload, G.round + 1);
  b.s = false; G.round++; assert.match(DM.shootError(G, b), /ricaricando/);
  G.round++; assert.ok(!/ricaricando/.test(DM.shootError(G, b) || ''));
});

test('Costantinopoli: le navi al giro 12 (6 Arcieri), la Kerkoporta aperta per un giro, Giustiniani e i suoi Genovesi', () => {
  const DM = load(), G = DM.newHist('costantinopoli', [0, 1], 'normale'), CO = DM.HIST.costantinopoli;
  // le navi: 6 Arcieri e 2 Cannoni sbarcano sotto le mura del Corno d'Oro (una volta sola)
  G.p = 0; G.round = 11; CO.onTurn(G);
  assert.equal(G.units.filter(u => u.ship).length, 0);
  G.round = 12; assert.match(CO.onTurn(G), /Corno d’Oro/);
  const sh = G.units.filter(u => u.ship);
  assert.deepEqual(sh.map(u => u.t), ['Y', 'Y', 'Y', 'Y', 'Y', 'Y']);
  assert.ok(sh.every(u => u.x > 18 && u.y < 4.6 && DM.bAt(G, u.x, u.y) !== 'S'));
  G.round = 13; CO.onTurn(G); assert.equal(G.units.filter(u => u.ship).length, 6);
  // la Kerkoporta: un giro segreto tra il 15 e il 25; quel giro ci passano anche gli Ottomani
  assert.ok(G.bat.kerk >= 15 && G.bat.kerk <= 25);
  const k = G.walls.find(w => w.name === 'Kerkoporta');
  assert.ok(DM.wallBlocks(G, 0, 13.6, k.y, 17.4, k.y));
  G.round = G.bat.kerk; assert.match(CO.onTurn(G), /Kerkoporta/);
  assert.ok(!DM.wallBlocks(G, 0, 13.6, k.y, 17.4, k.y));
  G.round++; assert.ok(DM.wallBlocks(G, 0, 13.6, k.y, 17.4, k.y));
  // Giustiniani: se muore, i 6 Balestrieri genovesi lasciano la battaglia
  assert.equal(CO.check(G), '');
  assert.equal(G.units.filter(u => u.gen).length, 6);
  G.units = G.units.filter(u => !u.gius);
  assert.match(CO.check(G), /Giustiniani/);
  assert.equal(G.units.filter(u => u.gen).length, 0);
  assert.equal(G.units.filter(u => u.o === 1).length, 25 - 1 - 6);
  assert.equal(CO.check(G), '');
});

test('Costantinopoli: i bot giocano; all’inizio la fanteria ottomana aspetta fuori tiro, i cannoni tirano alle mura', () => {
  const DM = load(), G = DM.newHist('costantinopoli', [], 'normale');
  const S0 = G.units.filter(u => u.o === 0 && u.t === 'S').map(u => u.x), walls0 = G.walls.reduce((t, w) => t + w.hp, 0);
  for (let t = 0; t < 8 && G.phase === 'play'; t++) { DM.botPlayTurn(G); DM.endTurn(G); }
  assert.ok(G.units.filter(u => u.o === 0 && u.t === 'S' && u.home).every(u => u.x < Math.max(...S0) + .8));   // (senza home: l'artigliere di un Cannone caduto)
  assert.ok(G.walls.reduce((t, w) => t + w.hp, 0) < walls0 - 5000);
});

test('Vienna: la fortezza a stella (8 bastioni, il fossato, il rivellino), le porte, gli eserciti; si salva e si riapre', () => {
  const DM = load(), G = DM.newHist('vienna', [0, 1], 'normale'), S = G.bat.siege;
  assert.deepEqual(G.names, ['Ottomani', 'Viennesi']);
  assert.equal(G.bat.rounds, 40); assert.equal(DM.mode, 'polvere');
  assert.equal(S.poly.length, 24);   // 8 bastioni × (spalla, punta, spalla)
  assert.deepEqual(G.walls.filter(w => w.gate && w.name).map(w => w.name).sort(), ['Porta degli Scozzesi', 'Porta del Castello', 'Porta di Carinzia', 'Porta di Stuben', 'Torre Rossa']);
  assert.ok(['Bastione del Castello', 'Bastione Löwel', 'Bastione Mölker'].every(n => G.walls.some(w => w.tower && w.name === n)));
  assert.ok(G.walls.some(w => w.outer), 'il rivellino');
  const n = o => { const c = {}; G.units.filter(u => u.o === o).forEach(u => c[u.t] = (c[u.t] || 0) + 1); return c; };
  assert.deepEqual(n(0), { P: 4, S: 30, R: 6, D: 6, K: 12 });
  assert.deepEqual(n(1), { P: 4, S: 16, R: 4, K: 1 });
  assert.equal(G.units.filter(u => u.o === 1 && u.t === 'P' && u.tw).length, 2, '2 Cannoni sulle punte dei bastioni dell’attacco, 2 di riserva in città');
  assert.equal(G.bat.main0.length, G.walls.filter(w => !w.outer && w.o === 1).length);   // le mura all'inizio (per le brecce)
  assert.ok(G.units.filter(u => u.o === 1).every(u => u.tw || DM.siegeInside(S, u.x, u.y, 0)));
  assert.equal(DM.bAt(G, 24, 2), 'F');      // il Danubio
  assert.equal(DM.bAt(G, 24, 12.5), 'P');   // Santo Stefano
  const b = G.walls.find(w => w.name === 'Bastione del Castello'), a = Math.atan2(b.y - S.cy, b.x - S.cx);
  assert.equal(DM.bAt(G, b.x + Math.cos(a) * .7, b.y + Math.sin(a) * .7), 'L');   // il fossato
  const H = DM.deserialize(DM.serialize(G));
  assert.equal(H.walls.length, G.walls.length);
  assert.equal(H.units.filter(u => u.tw).length, G.units.filter(u => u.tw).length);
});

// Vienna: un Petardiere accanto a un pezzo di muro (fuori), nessun Viennese vicino
const viMiner = (DM, G) => {
  const S = G.bat.siege, w = G.walls.filter(z => !z.outer && !z.gate && !z.tower && z.x < 21).sort((p, q) => Math.hypot(p.x - 18.9, p.y - 15) - Math.hypot(q.x - 18.9, q.y - 15))[0], a = Math.atan2(w.y - S.cy, w.x - S.cx);
  const u = G.units.find(v => v.o === 0 && v.t === 'D');
  u.x = w.x + Math.cos(a) * .55; u.y = w.y + Math.sin(a) * .55;
  G.units = G.units.filter(v => v === u || v.o === 0 || v.tw || Math.hypot(v.x - w.x, v.y - w.y) > 2);
  return { u, w };
};

test('Vienna: la mina (3 turni accanto al muro: il pezzo salta) e la contromina (un Viennese dentro, entro 1 cm, la trova)', () => {
  const DM = load(), G = DM.newHist('vienna', [0, 1], 'normale'), VI = DM.HIST.vienna;
  const { u, w } = viMiner(DM, G);
  G.p = 0;
  assert.match(VI.onTurn(G), /galleria ottomana avanza.*\(1\/3\)/);
  assert.equal(u.mine.w, w.id); assert.equal(VI.badge(G, u), '⛏️');
  assert.match(VI.onTurn(G), /\(2\/3\)/);
  assert.match(VI.status(G), /1 gallerie/);
  const near = DM.addUnit(G, 'S', 0, w.x + .3, w.y + .3), hp0 = near.hp;   // un Ottomano troppo vicino prende il danno dell'esplosione
  assert.match(VI.onTurn(G), /BUM!.*breccia/);
  assert.ok(!G.walls.includes(w), 'il pezzo di muro è saltato');
  assert.equal(near.hp, hp0 - VI.mine.dmg);
  assert.ok(!u.mine);
  // se il Petardiere si muove la galleria è persa
  const H = DM.newHist('vienna', [0, 1], 'normale'), m = viMiner(DM, H);
  H.p = 0; VI.onTurn(H); assert.ok(m.u.mine);
  m.u.x -= .3; VI.onTurn(H); assert.ok(!m.u.mine || m.u.mine.n === 1, 'ricomincia da capo');
  // la contromina: un Viennese dentro le mura, entro 1 cm dal pezzo, trova la galleria
  const K = DM.newHist('vienna', [0, 1], 'normale'), q = viMiner(DM, K), S = K.bat.siege;
  K.p = 0; VI.onTurn(K); assert.equal(q.u.mine.n, 1);
  const a = Math.atan2(S.cy - q.w.y, S.cx - q.w.x);
  DM.addUnit(K, 'S', 1, q.w.x + Math.cos(a) * .6, q.w.y + Math.sin(a) * .6);
  assert.match(VI.onTurn(K), /hanno trovato una galleria/);
  assert.ok(!q.u.mine);
  assert.ok(K.walls.includes(q.w));
});

test('Vienna: al giro 28 arriva Sobieski (24 truppe dal Kahlenberg, gli Ussari alati caricano insieme); la tenda di Kara Mustafa', () => {
  const DM = load(), G = DM.newHist('vienna', [0, 1], 'normale'), VI = DM.HIST.vienna;
  G.p = 1; G.round = 27; VI.onTurn(G);
  assert.equal(G.units.filter(u => u.sob).length, 0);
  G.round = 28; assert.match(VI.onTurn(G), /Sobieski/);
  const sob = G.units.filter(u => u.sob), c = {}; sob.forEach(u => c[u.t] = (c[u.t] || 0) + 1);
  assert.deepEqual(c, { K: 12, S: 10, P: 2 });
  assert.ok(sob.every(u => u.o === 1 && u.x <= VI.sobZone.x1 + .01 && u.y <= VI.sobZone.y1 + .01));
  assert.ok(sob.filter(u => u.t === 'K').every(u => VI.column(G, u)));
  assert.ok(!G.units.filter(u => !u.sob).some(u => VI.column(G, u)));
  assert.match(VI.status(G), /Sobieski è arrivato/);
  G.round = 29; VI.onTurn(G); assert.equal(G.units.filter(u => u.sob).length, 24, 'arriva una volta sola');
  // la tenda: un Viennese accanto, nessun Ottomano accanto, all'inizio del turno dei Viennesi
  G.units = G.units.filter(u => Math.hypot(u.x - VI.tent.x, u.y - VI.tent.y) > 2);
  const k = sob.find(u => u.t === 'K'); k.x = VI.tent.x + .4; k.y = VI.tent.y;
  G.p = 0; assert.equal(VI.check(G), '');
  const o = DM.addUnit(G, 'S', 0, VI.tent.x - .4, VI.tent.y);
  G.p = 1; assert.equal(VI.check(G), '', 'c’è ancora un Ottomano accanto alla tenda');
  G.units = G.units.filter(u => u !== o); G.round++;
  assert.match(VI.check(G), /tenda di Kara Mustafa/);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 1);
});

test('Vienna: i bot giocano; i Petardieri e la fanteria aspettano i cannoni, i Viennesi in città si riparano', () => {
  const DM = load(), G = DM.newHist('vienna', [], 'normale'), S = G.bat.siege;
  const walls0 = G.walls.reduce((t, w) => t + w.hp, 0);
  for (let t = 0; t < 8 && G.phase === 'play'; t++) { DM.botPlayTurn(G); DM.endTurn(G); }
  assert.ok(G.units.filter(u => u.o === 0 && u.t === 'S' && u.home).every(u => u.x < u.home[0] + 1.2), 'la fanteria ottomana aspetta fuori tiro');
  assert.ok(G.walls.reduce((t, w) => t + w.hp, 0) < walls0 - 3000, 'i cannoni tirano alle mura');
  const inside = G.units.filter(u => u.o === 1 && !u.tw && !DM.TROOPS[u.t].siege && DM.siegeInside(S, u.x, u.y, 0));
  assert.ok(inside.length > 4 && inside.filter(u => u.x > S.cx).length >= inside.length * .7, 'i Viennesi in città aspettano dalla parte est');
});
