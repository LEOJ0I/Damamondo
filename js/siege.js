// Damamondo – l'Assedio (🧪 Laboratorio): una Battaglia in due, chi attacca contro chi difende una città con le mura.
// Si sceglie in Nuova partita (Tipo di partita: Assedio) nelle epoche antiche: Antichità, Medioevo, Polvere da sparo.
//  - La città sta al centro del campo, con le mura intorno: la forma (tonda, quadrata, a stella, lunga) viene dal numero mappa.
//    Le mura sono larghe 9, 15 o 23 cm (piccola, media, grande), fatte di pezzi da 1 cm; 2, 3 o 4 porte di legno (metà vita)
//    e le torri (più vita) agli angoli e accanto alle porte. Intorno alle mura 2 cm senza boschi.
//  - Il terreno della città viene anche lui dal numero: in pianura, su una collina,
//    col fiume accanto (da un lato l'acqua protegge le mura) o con la palude intorno (da alcuni lati ci si avvicina piano).
//  - Chi difende ha meno punti (il 60%), le mura gratis e si schiera dentro le mura; esce solo dalle porte.
//  - Chi attacca sceglie un lato: la sua zona è una striscia di 3 cm a 6, 9 o 12 cm dalle mura. Con «La città è già circondata»
//    ha tutti e quattro i lati, ma l'80% dei punti. Tutti e due comprano tutte le truppe (anche le macchine e l'Ariete).
//  - Dentro le mura le truppe di terra vanno alla velocità della pianura (le strade), anche nella città sulla collina.
//  - Chi attacca vince se tiene la piazza (una sua truppa di terra entro 2 cm dal centro della città, senza difensori entro 2 cm,
//    alla fine di 2 suoi turni di fila) o se distrugge la città. Chi difende vince se resiste fino all'ultimo giro.
// Sta in G.bat.siege ({ att, def, side, ring, cx, cy, r, shape, rot, k, city, hold }) e nella mappa (G.map.bat.siege).
(function (DM) {
  'use strict';
  const T = () => DM.TROOPS;
  DM.SIEGE_MODES = ['antica', 'medioevo', 'polvere'];
  // r: raggio delle mura; gates: porte; dist: quanto è lontana dalle mura la zona di chi attacca; hp: la vita della città
  DM.SIEGE = {
    piccola: { r: 4.5, gates: 2, dist: 6, rounds: 30, hp: 30000, def: .7 },
    media: { r: 7.5, gates: 3, dist: 9, rounds: 40, hp: 50000, def: .6 },
    grande: { r: 11.5, gates: 4, dist: 12, rounds: 50, hp: 80000, def: .6 }
  };
  DM.SIEGE_DEF = .6;      // i punti di chi difende (se la grandezza non dice altro: nella piccola il 70%, perché le mura sono vicine)
  DM.siegeAttMul = ring => ring ? DM.SIEGE_RING : 1;   // (il terreno non dà più punti: solo i giri, dove ci si avvicina piano)
  DM.SIEGE_GROUND_DEF = { pianura: .1 };   // in pianura le mura si raggiungono da tutti i lati: chi difende ha il 10% di punti in più
  DM.siegeDef = (k, g) => ((DM.SIEGE[k] && DM.SIEGE[k].def) || DM.SIEGE_DEF) + ((g && DM.SIEGE_GROUND_DEF[g]) || 0);
  DM.SIEGE_RING = .8;     // i punti di chi attacca quando la città è già circondata
  DM.SIEGE_GATE = 1500;   // la vita di una porta (di legno: metà di un pezzo di muro)
  DM.SIEGE_TOWER = 4500;  // la vita di una torre
  DM.SIEGE_PLAZA = 2;     // la piazza: entro 2 cm dal centro della città
  DM.SIEGE_HOLD = 2;      // per quanti turni di fila si tiene la piazza
  const CLEAR = 2;        // il terreno sgombro intorno alle mura (niente boschi: li hanno tagliati)
  const SLOPE = 2;        // la città sulla collina: il pendio fuori dalle mura
  DM.SIEGE_GROUND_ROUNDS = { palude: 4 / 3 };   // i giri: con la palude un terzo in più (30 → 40, 40 → 53, 50 → 67)
  const moreRounds = G => 'I giri sono ' + G.bat.rounds + ' invece di ' + DM.SIEGE[G.bat.k].rounds + '.';
  const SHAPES = ['tonda', 'quadrata', 'stella', 'lunga'];
  const GROUNDS = ['pianura', 'collina', 'fiume', 'palude'];
  DM.SIEGE_GROUND = { pianura: 'in pianura', collina: 'su una collina', fiume: 'col fiume accanto', palude: 'con la palude intorno' };
  const SIDE_NAME = ['sinistro', 'destro', 'in alto', 'in basso'];

  DM.isSiege = G => !!(G && G.bat && G.bat.siege);
  const S0 = G => G && G.bat && G.bat.siege;

  // ---- la forma delle mura: la distanza dal centro in ogni direzione ----
  function rho(S, a) {
    const f = a - S.rot, r = S.r;
    if (S.shape === 'quadrata') return r * .9 / Math.max(Math.abs(Math.cos(f)), Math.abs(Math.sin(f)));
    if (S.shape === 'stella') {   // lati dritti tra le punte (lontane 1,12 r) e le rientranze (0,78 r)
      const n = 2 * S.k, st = 2 * Math.PI / n, j = Math.floor(((f % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / st);
      const rad = i => (i % 2 ? .78 : 1.12) * r, ax = Math.cos(j * st) * rad(j), ay = Math.sin(j * st) * rad(j), bx = Math.cos((j + 1) * st) * rad(j + 1), by = Math.sin((j + 1) * st) * rad(j + 1);
      const dx = Math.cos(f), dy = Math.sin(f), ex = bx - ax, ey = by - ay;
      return (ax * ey - ay * ex) / (dx * ey - dy * ex);
    }
    if (S.shape === 'lunga') { const A = r * 1.25, B = r * .8; return A * B / Math.hypot(B * Math.cos(f), A * Math.sin(f)); }
    return r;
  }
  DM.siegeRho = rho;
  // dentro le mura (almeno m cm prima del muro)
  DM.siegeInside = (S, x, y, m) => Math.hypot(x - S.cx, y - S.cy) <= rho(S, Math.atan2(y - S.cy, x - S.cx)) - (m || 0);
  const ring = (S, m, n) => Array.from({ length: n || 180 }, (_, i) => { const a = i / (n || 180) * 2 * Math.PI, d = rho(S, a) + m; return [S.cx + Math.cos(a) * d, S.cy + Math.sin(a) * d]; });
  function bounds(S) {
    const P = ring(S, 0, 360);
    return { x0: Math.min(...P.map(p => p[0])), x1: Math.max(...P.map(p => p[0])), y0: Math.min(...P.map(p => p[1])), y1: Math.max(...P.map(p => p[1])) };
  }

  // ---- la mappa: la città al centro, sgombra intorno; il fiume (se c'è) passa di lato ----
  const mapSetup0 = DM.battleMapSetup;
  DM.battleMapSetup = function (map) {
    const m = mapSetup0.apply(this, arguments);
    if (!map.opts.siege) return m;
    const { h, nz } = map.n, W = map.W, H = map.H, k = DM.SIEGE[map.opts.bat] ? map.opts.bat : 'piccola';
    const S = { cx: W / 2, cy: H / 2, r: DM.SIEGE[k].r, shape: SHAPES[Math.floor(h(31, 7) * 4) % 4], rot: h(33, 9) * Math.PI * 2, k: 5 + Math.floor(h(35, 3) * 2) };
    if (S.shape === 'lunga') S.rot = Math.round(S.rot / Math.PI) * Math.PI + (h(37, 5) - .5) * .5;   // lunga per il largo, come il campo
    S.ground = GROUNDS[Math.floor(h(49, 7) * 4) % 4];
    map.bat.siege = S;
    // il fiume: col fiume accanto passa vicinissimo alle mura (da quel lato le protegge); sennò una volta su due, più lontano. Mai in mezzo.
    const B = bounds(S), hug = S.ground === 'fiume', w = hug ? 1.2 : Math.min(6, W * .12), side = h(41, 3) < .5 ? -1 : 1;
    const gap = hug ? .9 : CLEAR + 1.2, c = side < 0 ? B.x0 - gap - w / 2 : B.x1 + gap + w / 2;
    map.bat.river = (hug || h(43, 13) < .5) && c > 2 && c < W - 2 ? { v: true, c, w } : null;
    if (hug && !map.bat.river) S.ground = 'pianura';
    map.bat.bridges = [];
    if (map.bat.river) {
      const n = Math.max(2, Math.round(H / 15));
      for (let i = 0; i < n; i++) {
        const y = H * (i + .5) / n + (h(i + 21, 9) - .5) * 3, cx = c + (nz(y / H * 9 + 40, 3, 1) - .5) * w;
        map.bat.bridges.push([cx - 1.2, y, cx + 1.2, y]);
      }
    }
    return m;
  };
  const biome0 = DM.battleBiome;
  DM.battleBiome = function (map, x, y) {
    const S = map.bat.siege, b = biome0.apply(this, arguments);
    if (!S || b === 'F') return b;   // il fiume resta dov'è (non passa mai dentro le mura)
    const a = Math.atan2(y - S.cy, x - S.cx), d = Math.hypot(x - S.cx, y - S.cy) - rho(S, a);   // d: quanto fuori dalle mura (< 0 dentro)
    if (S.ground === 'collina') {
      if (d <= SLOPE) return 'M';                       // la città e il pendio intorno: tutto in collina
      if (d <= SLOPE + 1.5 && b !== 'P' && b !== 'L') return 'M';   // il pendio si allarga piano: niente boschi né cime attaccati
    } else {
      if (d <= 0) return 'P';                           // dentro le mura: la città è in piano
      if (S.ground === 'palude') {   // la palude, da alcuni lati: bordi frastagliati, qualche isola asciutta
        const nz = map.n.nz, side = nz(Math.cos(a) * 1.6 + 60, Math.sin(a) * 1.6 + 60, 1) * .65 + nz(x + 300, y + 300, .6) * .35;
        if (d > .6 + nz(x + 320, y + 320, .8) * .5 && d < 2.6 + nz(x + 340, y + 340, .35) * 2.4 && side > .47) return 'L';
      }
      if (d <= CLEAR) return 'P';                       // intorno alle mura il terreno è sgombro
    }
    if (d <= CLEAR + 1.5 && b === 'G') return 'P';      // i boschi vicini li hanno tagliati
    if (d <= CLEAR + 1.5 && b === 'A') return 'M';
    return b;
  };

  // ---- la preparazione: mura, porte, torri, la città, i punti ----
  const setup0 = DM.battleSetup;
  DM.battleSetup = function (G, k) {
    const msg = setup0.apply(this, arguments);
    const M = G.map.bat && G.map.bat.siege;
    if (!M || !G.map.opts.siege) return msg;
    const Z = DM.SIEGE[G.bat.k], P = DM.BATTLE_SIZES[G.bat.k].pts, ringOn = !!G.map.opts.ring;
    const S = G.bat.siege = Object.assign({ att: 0, def: 1, side: -1, ring: ringOn, hold: 0 }, M);
    G.bat.rounds = Math.round(Z.rounds * (DM.SIEGE_GROUND_ROUNDS[S.ground] || 1));   // dove ci si avvicina piano, più giri
    G.bat.water = [];   // niente navi
    G.players[S.att].pts = Math.round(P * DM.siegeAttMul(ringOn, S.ground));
    G.players[S.def].pts = Math.round(P * DM.siegeDef(G.bat.k, S.ground));
    DM.siegeWalls(G);
    S.city = DM.addSite(G, S.def, 'citta', S.cx, S.cy, { hp: Z.hp, mx: Z.hp, siege: true }).id;
    G.p = S.def;   // prima si schiera chi difende (la città c'era già), poi chi arriva
    return msg;
  };
  // la città sulla collina è Montagna anche dentro le mura: chi tira da lontano lassù ha la gittata doppia, come in ogni Montagna.
  // Le macchine da guerra (Catapulta, Trabucco, Cannone) no: sulla collina della città (dentro le mura e sul pendio) tirano come in pianura.
  DM.noHighRange = function (G, u, b) {
    const S = S0(G), t = T()[u.t];
    if (!S || S.ground !== 'collina' || b !== 'M' || !t || !t.siege || t.melee) return false;
    return Math.hypot(u.x - S.cx, u.y - S.cy) - rho(S, Math.atan2(u.y - S.cy, u.x - S.cx)) <= SLOPE + 1.5;
  };
  // il terreno della città, detto all'inizio della partita e nella scheda della città
  DM.siegeGroundText = function (G) {
    const S = S0(G), g = S && S.ground;
    if (!g) return '';
    return '🏰 La città è <b>' + DM.SIEGE_GROUND[g] + '</b>: ' + ({
      pianura: 'intorno alle mura il terreno è sgombro, si arriva bene da tutti i lati.',
      collina: 'dentro le mura e sul pendio intorno è tutta Montagna. Chi difende vede lontano e sopra i boschi, chi attacca sale piano. Dentro le mura ci sono le strade (si va come in pianura). Chi tira da lontano, in Montagna, ha la gittata doppia: anche chi difende sulle mura, che sta in alto. Le macchine da guerra no: sulla collina della città tirano come in pianura.',
      fiume: 'da un lato il fiume passa vicinissimo alle mura e le protegge: di lì si attacca solo passando dai ponti.',
      palude: 'da alcuni lati c’è la palude intorno alle mura: di lì ci si avvicina molto piano. Conviene arrivare dai lati asciutti. ' + moreRounds(G)
    })[g];
  };
  // le mura: pezzi da circa 1 cm lungo la forma; le porte a distanze uguali; le torri agli angoli e accanto alle porte
  DM.siegeWalls = function (G) {
    const S = G.bat.siege, h = G.map.n.h, N = 720;
    const pts = ring(S, 0, N).concat([ring(S, 0, N)[0]]), acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = acc[acc.length - 1], n = Math.max(8, Math.round(L));
    const at = s => { let j = 1; while (j < acc.length - 1 && acc[j] < s) j++; const f = (s - acc[j - 1]) / ((acc[j] - acc[j - 1]) || 1); return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f]; };
    const g = DM.SIEGE[G.bat.k].gates, off = h(45, 11);
    const gates = new Set(Array.from({ length: g }, (_, i) => Math.round((i + off) * n / g) % n));
    const far = Array.from({ length: n }, (_, i) => { const [x, y] = at((i + .5) * L / n); return Math.hypot(x - S.cx, y - S.cy); });
    const towers = new Set();
    gates.forEach(i => { towers.add((i + 1) % n); towers.add((i + n - 1) % n); });
    const mean = far.reduce((t, v) => t + v, 0) / n;
    for (let i = 0; i < n; i++) if (far[i] > mean * 1.04 && [-2, -1, 1, 2].every(d => far[i] >= far[(i + d + n) % n])) towers.add(i);   // gli angoli (e le punte della stella)
    if (S.shape === 'tonda' || S.shape === 'lunga') [...gates].forEach((i, j, A) => { const nx = A[(j + 1) % A.length], span = (nx - i + n) % n || n; towers.add((i + Math.round(span / 2)) % n); });
    G.walls = G.walls || [];
    let id = G.walls.reduce((t, w) => Math.max(t, w.id), 0);
    for (let i = 0; i < n; i++) {
      const [x1, y1] = at(i * L / n), [x2, y2] = at((i + 1) * L / n);
      if ([[x1, y1], [x2, y2], [(x1 + x2) / 2, (y1 + y2) / 2]].some(([x, y]) => DM.WATER.includes(DM.bAt(G, x, y) || 'S'))) continue;
      const gate = gates.has(i), tower = !gate && towers.has(i), hp = gate ? DM.SIEGE_GATE : tower ? DM.SIEGE_TOWER : DM.WALL.hp;
      const w = { id: ++id, o: S.def, x1, y1, x2, y2, x: (x1 + x2) / 2, y: (y1 + y2) / 2, hp, mx: hp, up: false };
      if (gate) w.gate = true; if (tower) w.tower = true;
      G.walls.push(w);
    }
  };
  DM.wallName = w => w.gate ? 'Porta' : w.tower ? 'Torre' : 'Muro';
  DM.siegeCity = G => { const S = S0(G); return S ? G.sites.find(s => s.id === S.city) || null : null; };

  // chi difende esce e rientra solo dalle porte; chi attacca non passa mai (come i muri di sempre)
  const blocker0 = DM.wallBlocker;
  DM.wallBlocker = function (G, o, ax, ay, bx, by) {
    const S = S0(G);
    if (!S || o !== S.def) return blocker0.apply(this, arguments);
    return (G.walls || []).find(w => (w.o !== o || !w.gate) && DM.segCross(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2)) || null;
  };
  DM.wallBlocks = (G, o, ax, ay, bx, by) => !!DM.wallBlocker(G, o, ax, ay, bx, by);

  // ---- le zone di partenza: chi difende dentro le mura, chi attacca una striscia su un lato (o tutte e quattro) ----
  DM.siegeStrips = function (G) {
    const S = S0(G), B = bounds(S), d = DM.SIEGE[G.bat.k].dist, z = DM.BATTLE_ZONE, W = DM.W, H = DM.H, m = .2;
    const fit = (a, b, lo, hi) => { if (a < lo) { b += lo - a; a = lo; } if (b > hi) { a -= b - hi; b = hi; } return [a, b]; };
    const ys = [Math.max(m, B.y0 - 2), Math.min(H - m, B.y1 + 2)], xs = [Math.max(m, B.x0 - 2), Math.min(W - m, B.x1 + 2)];
    const L = fit(B.x0 - d - z, B.x0 - d, m, W - m), R = fit(B.x1 + d, B.x1 + d + z, m, W - m), U = fit(B.y0 - d - z, B.y0 - d, m, H - m), D = fit(B.y1 + d, B.y1 + d + z, m, H - m);
    return [{ x0: L[0], x1: L[1], y0: ys[0], y1: ys[1] }, { x0: R[0], x1: R[1], y0: ys[0], y1: ys[1] }, { x0: xs[0], x1: xs[1], y0: U[0], y1: U[1] }, { x0: xs[0], x1: xs[1], y0: D[0], y1: D[1] }];
  };
  const zones0 = DM.battleZones;
  DM.battleZones = function (G, o) {
    const S = S0(G);
    if (!S) return zones0.apply(this, arguments);
    if (o === S.def) return [Object.assign(bounds(S), { poly: ring(S, -.45, 120) })];
    const St = DM.siegeStrips(G);
    return S.ring || S.side < 0 ? St : [St[S.side]];
  };
  const inZone0 = DM.inBattleZone;
  DM.inBattleZone = function (G, o, x, y) {
    const S = S0(G);
    if (S && o === S.def) return DM.siegeInside(S, x, y, .45);
    return inZone0.apply(this, arguments);
  };
  DM.battleZoneHint = (G, o) => {
    const S = S0(G);
    if (!S) return 'la striscia colorata sul lato ' + DM.battleSideName(G, o);
    if (o === S.def) return 'dentro le mura della città';
    return S.ring ? 'una delle quattro strisce colorate intorno alla città' : S.side < 0 ? 'una delle strisce colorate intorno alla città: il lato lo scegli tu, con la prima truppa' : 'la striscia colorata sul lato ' + SIDE_NAME[S.side];
  };
  // davanti: per chi attacca verso la città, per chi difende vicino alle mura
  DM.battleFront = (G, o) => {
    const S = S0(G);
    if (!S) return null;
    return o === S.def ? ([x, y]) => -Math.hypot(x - S.cx, y - S.cy) : ([x, y]) => Math.hypot(x - S.cx, y - S.cy);
  };
  // la prima truppa di chi attacca decide il lato; se le toglie tutte, si sceglie di nuovo
  const deploy0 = DM.deploy;
  DM.deploy = function (G, t, x, y) {
    const S = S0(G), n0 = G.units.length, msg = deploy0.apply(this, arguments);
    if (S && G.bat.dep && G.p === S.att && !S.ring && S.side < 0 && G.units.length > n0) {
      S.side = DM.siegeStrips(G).findIndex(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
      if (S.side >= 0) return msg + ' Attacchi dal lato ' + SIDE_NAME[S.side] + ': le altre truppe si mettono nella stessa striscia.';
    }
    return msg;
  };
  const take0 = DM.battleTake;
  DM.battleTake = function (G) {
    const msg = take0.apply(this, arguments), S = S0(G);
    if (S && G.bat.dep && !S.ring && S.side >= 0 && !G.units.some(u => u.o === S.att)) S.side = -1;
    return msg;
  };

  // ---- il negozio: tutte le truppe per tutti e due, anche le macchine da guerra e l'Ariete (niente navi) ----
  const keys0 = DM.battleKeys;
  DM.battleKeys = function (G) {
    const S = S0(G), K = keys0.apply(this, arguments);
    if (!S) return K;
    return K.concat(DM.TROOP_KEYS.split('').filter(t => DM.COST[t] && T()[t] && T()[t].siegeOnly && !K.includes(t) && !(DM.banned && DM.banned(G, t))));
  };
  // i punti di tutti e due, con il perché (nel negozio)
  DM.siegePointsText = function (G, me) {
    const S = S0(G);
    if (!S) return '';
    const P = DM.BATTLE_SIZES[G.bat.k].pts, att = Math.round(P * DM.siegeAttMul(S.ring, S.ground)), def = Math.round(P * DM.siegeDef(G.bat.k, S.ground));
    const why = [];
    if (S.ring) why.push('l’' + Math.round(DM.SIEGE_RING * 100) + '% perché la città è già circondata');
    const you = o => o === me ? ' (tu)' : '';
    return '🗡️ Chi attacca' + you(S.att) + ': <b>' + att + ' punti</b>' + (why.length ? ' (' + P + ', ' + why.join(', ') + ')' : '') +
      ' · 🏰 Chi difende' + you(S.def) + ': <b>' + def + ' punti</b> (il ' + Math.round(DM.siegeDef(G.bat.k, S.ground) * 100) + '% di ' + P + ', perché ha le mura' + (DM.SIEGE_GROUND_DEF[S.ground] ? '; il ' + Math.round(DM.SIEGE_GROUND_DEF[S.ground] * 100) + '% in più perché la città è in pianura' : '') + ')';
  };

  // ---- dentro le mura le strade sono comode: le truppe di terra vanno come in pianura (anche nella città sulla collina) ----
  const base0 = DM.baseSpeed;
  DM.baseSpeed = function (G, t, x, y) {
    const v = base0.apply(this, arguments), S = S0(G), d = T()[t];
    if (!S || v <= 0 || !d || d.kind !== 'land' || !d.land || !DM.siegeInside(S, x, y, 0)) return v;
    return Math.max(v, d.land.P || 0);
  };

  // ---- chi vince ----
  // la piazza: una truppa di terra di chi attacca entro 2 cm dal centro, nessun difensore entro 2 cm
  DM.siegePlaza = function (G) {
    const S = S0(G), near = u => !u.carried && u.hp > 0 && Math.hypot(u.x - S.cx, u.y - S.cy) <= DM.SIEGE_PLAZA + 1e-9;
    return G.units.some(u => u.o === S.att && near(u) && T()[u.t].kind === 'land') && !G.units.some(u => u.o === S.def && near(u));
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const S = S0(G);
    if (!S || G.bat.dep || G.phase !== 'play' || G.p !== S.att) return endTurn0.apply(this, arguments);
    const held = DM.siegePlaza(G);
    S.hold = held ? S.hold + 1 : 0;
    if (S.hold >= DM.SIEGE_HOLD) { DM.endGame(G, S.att); return '🏰 ' + G.names[S.att] + ' tiene la piazza della città per ' + DM.SIEGE_HOLD + ' turni di fila: la città è presa! Vince ' + G.names[S.att] + '.'; }
    const msg = endTurn0.apply(this, arguments);
    return (held ? '🏰 ' + G.names[S.att] + ' tiene la piazza: se la tiene anche alla fine del prossimo turno, la città è presa. ' : '') + msg;
  };
  const destroy0 = DM.destroySite;
  DM.destroySite = function (G, s) {
    const S = S0(G), msg = destroy0.apply(this, arguments);
    if (S && s && s.id === S.city && G.phase === 'play') { DM.endGame(G, S.att); return msg + ' 🏰 La città è distrutta: vince ' + G.names[S.att] + '!'; }
    return msg;
  };
  const timeUp0 = DM.battleTimeUp;
  DM.battleTimeUp = function (G) {
    const S = S0(G);
    if (!S) return timeUp0.apply(this, arguments);
    DM.endGame(G, S.def);
    return ' ⌛ Tempo scaduto (giro ' + G.bat.rounds + '): la città ha resistito. Vince ' + G.names[S.def] + '!';
  };
  // per la barra in alto: la vita della città e la piazza
  DM.siegeStatus = function (G) {
    const S = S0(G), c = DM.siegeCity(G);
    return '🏰 ' + (c ? DM.fmtN(c.hp) + '/' + DM.fmtN(c.mx) : 'distrutta') + (S.hold ? ' · piazza ' + S.hold + '/' + DM.SIEGE_HOLD : '');
  };

  // ---- il capitolo delle Regole (🧪: si legge nel menu Regole solo col Laboratorio acceso) ----
  DM.siegeRulesHTML = function () {
    let an = 0;
    const art = (text, title) => `<p class="art"><b>A.${++an}</b> ${title ? `<b>${title}.</b> ` : ''}${text}</p>`;
    const table = (head, rows) => '<div class="tw"><table><thead><tr>' + head.map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
    const Z = DM.SIEGE, B = DM.BATTLE_SIZES, pc = v => Math.round(v * 100) + '%', n = DM.fmtN;
    return '<section class="rule" id="regA"><h3>🏰 L’Assedio 🧪</h3>' +
      art('Si sceglie in «Nuova partita», alla voce «Tipo di partita» (solo col 🧪 Laboratorio acceso), anche nel Multiplayer (col Laboratorio di chi crea la stanza), nelle epoche antiche: Antichità, Medioevo e Polvere da sparo. Si gioca in due: il Giocatore 1 attacca, il Giocatore 2 difende una città con le mura. Valgono le regole della Battaglia (punti, negozio, schieramento nascosto, rinforzi, niente eserciti, vista e boschi), con le differenze di questo capitolo.', 'Che cos’è') +
      art('La città sta al centro del campo, con le mura intorno. La forma delle mura (tonda, quadrata, a stella o lunga) viene dal numero mappa: lo stesso numero dà la stessa città. I boschi vicino alle mura (entro 3,5 cm) li hanno tagliati, perché il nemico non si avvicini coperto. Il fiume non passa mai dentro le mura.', 'La città') +
      art('Anche il terreno viene dal numero mappa. <b>In pianura</b>: dentro le mura e per 2 cm intorno è tutto piano. <b>Su una collina</b>: dentro le mura e per 2 cm intorno è Montagna: chi sta lassù vede sopra i boschi e chi sale va piano. Chi tira da lontano ha la gittata doppia, come in ogni Montagna: anche chi difende sulle mura. Le macchine da guerra (Catapulta, Trabucco, Cannone) no: sulla collina della città, dentro le mura e sul pendio, tirano come in pianura, di chiunque siano. Dentro le mura, con le strade, si va come in pianura. <b>Col fiume accanto</b>: da un lato il fiume passa a meno di 1 cm dalle mura e di lì si arriva solo dai ponti. <b>Con la palude intorno</b>: da alcuni lati, da 1 a 4,5 cm dalle mura, c’è la palude, dove si va piano. Con la palude i giri sono un terzo in più (' + Object.keys(Z).map(k => Math.round(Z[k].rounds * 4 / 3)).join(', ') + ' invece di ' + Object.keys(Z).map(k => Z[k].rounds).join(', ') + '). All’inizio della partita il gioco dice com’è la città.', 'Il terreno della città') +
      table(['Grandezza', 'Mura larghe', 'Porte', 'Chi attacca', 'Chi difende', 'Vita della città', 'Giri'], Object.keys(Z).map(k => [B[k].name, 'circa ' + Z[k].r * 2 + ' cm', Z[k].gates, B[k].pts + ' punti', Math.round(B[k].pts * DM.siegeDef(k)) + ' punti', n(Z[k].hp), Z[k].rounds])) +
      art('Le mura sono pezzi da 1 cm di chi difende (vita ' + n(DM.WALL.hp) + '). Le porte sono di legno: vita ' + n(DM.SIEGE_GATE) + '. Le torri, agli angoli e accanto alle porte, hanno vita ' + n(DM.SIEGE_TOWER) + '. Come sempre le mura fermano le truppe di terra di chi attacca; il corpo a corpo non colpisce chi sta dietro, chi tira da lontano gli fa metà danno (anche con le schegge del Granatiere); le macchine da guerra fanno danno pieno e molto di più alle mura e alla città. Chi difende esce e rientra solo dalle porte.', 'Mura, porte e torri') +
      art('Chi difende ha meno punti (' + 'il ' + pc(DM.siegeDef('piccola')) + ' nella piccola, il ' + pc(DM.siegeDef('media')) + ' nella media e nella grande; in pianura il ' + Math.round(DM.SIEGE_GROUND_DEF.pianura * 100) + '% in più, perché si arriva alle mura da tutti i lati) e si schiera per primo, dentro le mura. Chi attacca si schiera dopo, in una striscia di 3 cm lontana dalle mura ' + Object.keys(Z).map(k => Z[k].dist).join(', ').replace(/, (\d+)$/, ' o $1') + ' cm (piccola, media, grande): la prima truppa che mette decide il lato, e le altre vanno nella stessa striscia (se le toglie tutte, può cambiare lato).', 'Lo schieramento') +
      art('Con «La città è già circondata» (in Nuova partita) chi attacca si schiera su tutti e quattro i lati, ma ha l’' + pc(DM.SIEGE_RING) + ' dei punti.', 'La città già circondata') +
      art('Tutti e due comprano tutte le truppe della propria epoca, anche le macchine da guerra (la Catapulta, il Trabucco, il Cannone) e, nel Medioevo, l’Ariete: le macchine di chi difende tirano da dentro le mura contro quelle di chi attacca. Niente navi. Nel negozio si vedono i punti di tutti e due e il perché.', 'Il negozio') +
      art('Dentro le mura ci sono le strade: le truppe di terra (di chi difende e di chi attacca, una volta entrato) vanno alla velocità della Pianura, anche nella città sulla collina.', 'Le strade della città') +
      art('Chi attacca vince se <b>tiene la piazza</b>: alla fine di ' + DM.SIEGE_HOLD + ' suoi turni di fila ha una truppa di terra entro ' + DM.SIEGE_PLAZA + ' cm dal centro della città (il cerchio giallo tratteggiato) e lì non c’è nessuna truppa di chi difende. Vince anche se <b>distrugge la città</b>. Chi difende vince se resiste fino all’ultimo giro. Come nella Battaglia, perde anche chi resta senza truppe e senza punti per comprarne.', 'Chi vince') +
      '</section>';
  };

  // ---- i bot ----
  // chi attacca sceglie il lato: uno di quelli con più posto (a caso tra i migliori)
  const botDeploy0 = DM.battleBotDeploy;
  DM.battleBotDeploy = function* (G) {
    const S = S0(G);
    if (S && G.bat.dep && G.p === S.att && !S.ring && S.side < 0) {
      // il posto conta, ma pesato col passo: in mezzo alle colline si arriva tardi
      const St = DM.siegeStrips(G), n = St.map((r, i) => { S.side = i; const sp = DM.battleSpots(G, S.att, 'S'), ax = (r.x0 + r.x1) / 2, ay = (r.y0 + r.y1) / 2;
        let way = 0; for (let f = 0; f <= 1; f += .1) way += DM.baseSpeed(G, 'S', ax + (S.cx - ax) * f, ay + (S.cy - ay) * f, S.att) > 0 ? DM.baseSpeed(G, 'S', ax + (S.cx - ax) * f, ay + (S.cy - ay) * f, S.att) : 0;
        return sp.length < 40 ? 0 : sp.reduce((t, [x, y]) => t + Math.max(0, DM.baseSpeed(G, 'S', x, y, S.att)), 0) / sp.length * way; });
      const top = Math.max(...n), ok = n.map((v, i) => i).filter(i => n[i] >= top * .9);
      S.side = ok[Math.floor(DM.rand() * ok.length) % ok.length];
    }
    yield* botDeploy0.apply(this, arguments);
  };
  // i bot comprano prima le macchine, poi il resto dell'esercito (senza altre macchine):
  //  - chi attacca: una macchina da guerra ogni 20 punti (2 o 3 nella piccola), ma non più del 40% dei punti; un Ariete ogni 50 punti;
  //  - chi difende: una macchina ogni 15 punti, fino al 47% dei punti (2 nella piccola, 3 o 4 nella media: tira da dentro le mura
  //    e risponde alle macchine di chi attacca), niente Ariete (serve solo contro le mura).
  const army0 = DM.battleBotArmy;
  DM.battleBotArmy = function (G, o) {
    const S = S0(G);
    if (!S) return army0.apply(this, arguments);
    const q = G.players[o], keys = DM.battleKeys(G, o), pick = [], att = o === S.att, P0 = q.pts;
    const eng = keys.filter(t => T()[t].siege && !T()[t].siegeOnly && T()[t].dmg > 0), ram = att ? keys.filter(t => T()[t].siegeOnly) : [];
    const pr = DM.battlePrice, buy = (t, cap) => { if (t && pr(t) <= q.pts && P0 - q.pts + pr(t) <= cap) { pick.push(t); q.pts -= pr(t); return true; } return false; };
    if (eng[0]) for (let i = 0, n = att ? Math.round(P0 / 20) : Math.round(P0 / 15); i < n; i++) if (!buy(eng[0], P0 * (att ? .4 : .47))) break;
    if (ram[0]) for (let i = 0, n = Math.max(1, Math.floor(P0 / 50)); i < n; i++) if (!buy(ram[0], P0 * .55)) break;
    const keys0 = DM.battleKeys;
    DM.battleKeys = function () { return keys0.apply(this, arguments).filter(t => !T()[t].siege); };   // il resto: senza macchine né Arieti
    let rest;
    try { rest = army0.apply(this, arguments); } finally { DM.battleKeys = keys0; q.pts = P0; }
    return pick.concat(rest);
  };
})(globalThis.DM = globalThis.DM || {});
