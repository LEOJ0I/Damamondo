// Damamondo – l'Assedio (🧪 Laboratorio): una Battaglia in due, chi attacca contro chi difende una città con le mura.
// Si sceglie in Nuova partita (Tipo di partita: Assedio) in Damamondo (l'Assedio moderno) e nelle epoche antiche: Antichità, Medioevo, Polvere da sparo.
//  - L'Assedio moderno (deciso il 26 dicembre): stesse regole e stesse misure, ma barriere di cemento al posto delle mura, posti di blocco
//    al posto delle porte, bunker al posto delle torri. Le truppe sono Soldato, Carrarmato ed Elicottero (che vola sopra le barriere); niente
//    macchine da guerra, Torre d'assedio e Petardiere. Nel codice restano wall, gate, tower: cambiano i nomi (S.now, w.now) e il disegno.
//  - La città sta al centro del campo, con le mura intorno: la forma (tonda, quadrata, a stella, lunga) viene dal numero mappa.
//    Le mura sono larghe 9, 15 o 23 cm (piccola, media, grande), fatte di pezzi da 1 cm; 2, 3 o 4 porte di legno (metà vita)
//    e le torri (più vita) agli angoli e accanto alle porte. Intorno alle mura 2 cm senza boschi.
//  - Il terreno della città viene anche lui dal numero: in pianura, su una collina,
//    col fiume accanto (da un lato l'acqua protegge le mura) o con la palude intorno (da alcuni lati ci si avvicina piano).
//  - Chi difende ha meno punti (il 70%, 55% o 50%: piccola, media, grande; nel moderno 65%, 65%, 82%: nowDef), le mura gratis e si schiera dentro le mura; esce solo dalle porte.
//  - Chi attacca sceglie un lato: la sua zona è una striscia di 3 cm a 6, 9 o 12 cm dalle mura. Con «La città è già circondata»
//    ha tutti e quattro i lati, ma l'80% dei punti. Tutti e due comprano tutte le truppe (anche le macchine e l'Ariete).
//  - Dentro le mura le truppe di terra vanno alla velocità della pianura (le strade), anche nella città sulla collina.
//  - Chi attacca vince se tiene la piazza (una sua truppa di terra entro 2 cm dal centro della città, senza difensori entro 2 cm,
//    alla fine di 2 suoi turni di fila) o se distrugge la città. Chi difende vince se resiste fino all'ultimo giro.
// Sta in G.bat.siege ({ att, def, side, ring, cx, cy, r, shape, rot, k, city, hold }) e nella mappa (G.map.bat.siege).
(function (DM) {
  'use strict';
  const T = () => DM.TROOPS;
  DM.SIEGE_MODES = ['normale', 'antica', 'medioevo', 'polvere'];
  // r: raggio delle mura; gates: porte; dist: quanto è lontana dalle mura la zona di chi attacca; hp: la vita della città
  DM.SIEGE = {
    piccola: { r: 4.5, gates: 2, dist: 6, rounds: 30, hp: 30000, def: .7, nowDef: .65 },
    media: { r: 7.5, gates: 3, dist: 9, rounds: 40, hp: 50000, def: .55, nowDef: .65 },
    grande: { r: 11.5, gates: 4, dist: 12, rounds: 75, hp: 80000, def: .5, nowDef: .82 }   // (50 giri fino al 26 dicembre: finiva quasi sempre per tempo scaduto)
  };
  DM.SIEGE_DEF = .6;      // i punti di chi difende se la grandezza non dice altro (nella piccola di più, perché le mura sono vicine; media e grande scese il 26 dicembre da 60%: vinceva troppo chi difende)
  DM.SIEGE_NOW_E = .6;    // moderno: la parte dei punti che il bot che difende spende in Elicotteri
  DM.siegeAttMul = ring => ring ? DM.SIEGE_RING : 1;   // (il terreno non dà più punti: solo i giri, dove ci si avvicina piano)
  DM.SIEGE_GROUND_DEF = { pianura: .1 };   // in pianura le mura si raggiungono da tutti i lati: chi difende ha il 10% di punti in più
  // (now: nel moderno, dove gli Elicotteri scavalcano le barriere, i punti di chi difende sono altri: nowDef, deciso il 29 dicembre)
  DM.siegeDef = (k, g, now) => ((DM.SIEGE[k] && ((now && DM.SIEGE[k].nowDef) || DM.SIEGE[k].def)) || DM.SIEGE_DEF) + ((g && DM.SIEGE_GROUND_DEF[g]) || 0);
  DM.SIEGE_RING = .8;     // i punti di chi attacca quando la città è già circondata
  DM.SIEGE_GATE = 1500;   // la vita di una porta (di legno: metà di un pezzo di muro)
  DM.SIEGE_TOWER = 4500;  // la vita di una torre
  DM.SIEGE_PLAZA = 2;     // la piazza: entro 2 cm dal centro della città
  DM.SIEGE_HOLD = 2;      // per quanti turni di fila si tiene la piazza
  const CLEAR = 2;        // il terreno sgombro intorno alle mura (niente boschi: li hanno tagliati)
  const SLOPE = 2;        // la città sulla collina: il pendio fuori dalle mura
  DM.SIEGE_GROUND_ROUNDS = { palude: 4 / 3 };   // i giri: con la palude un terzo in più (30 → 40, 40 → 53, 75 → 100)
  const moreRounds = G => 'I giri sono ' + G.bat.rounds + ' invece di ' + DM.SIEGE[G.bat.k].rounds + '.';
  const SHAPES = ['tonda', 'quadrata', 'stella', 'lunga'];
  const GROUNDS = ['pianura', 'collina', 'fiume', 'palude'];
  DM.SIEGE_GROUND = { pianura: 'in pianura', collina: 'su una collina', fiume: 'col fiume accanto', palude: 'con la palude intorno' };
  const SIDE_NAME = ['sinistro', 'destro', 'in alto', 'in basso'];

  DM.isSiege = G => !!(G && G.bat && G.bat.siege);
  // l'Assedio moderno: le parole (barriere, posti di blocco, bunker)
  DM.siegeNow = G => !!(G && G.bat && G.bat.siege && G.bat.siege.now);
  const NOW = G => DM.siegeNow(G);
  const S0 = G => G && G.bat && G.bat.siege;

  // ---- la forma delle mura: la distanza dal centro in ogni direzione ----
  // le mura disegnate a mano (le Battaglie storiche): un poligono (i punti in cm), si guarda dove il raggio dal centro lo incontra
  function polyRho(P, cx, cy, a) {
    const dx = Math.cos(a), dy = Math.sin(a);
    let best = Infinity;
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length], ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((ax - cx) * ey - (ay - cy) * ex) / den, s = ((ax - cx) * dy - (ay - cy) * dx) / den;
      if (t > 0 && s >= -1e-9 && s <= 1 + 1e-9) best = Math.min(best, t);
    }
    return best < Infinity ? best : 0;
  }
  function rho(S, a) {
    if (S.shape === 'poly') return polyRho(S.poly, S.cx, S.cy, a);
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
    const S = G.bat.siege = Object.assign({ att: 0, def: 1, side: -1, ring: ringOn, hold: 0 }, M, DM.mode === 'normale' ? { now: 1 } : {});
    G.bat.rounds = Math.round(Z.rounds * (DM.SIEGE_GROUND_ROUNDS[S.ground] || 1));   // dove ci si avvicina piano, più giri
    G.bat.water = [];   // niente navi
    G.players[S.att].pts = Math.round(P * DM.siegeAttMul(ringOn, S.ground));
    G.players[S.def].pts = Math.round(P * DM.siegeDef(G.bat.k, S.ground, S.now));
    DM.siegeWalls(G);
    S.city = DM.addSite(G, S.def, 'citta', S.cx, S.cy, { hp: Z.hp, mx: Z.hp, siege: true }).id;
    G.p = S.def;   // prima si schiera chi difende (la città c'era già), poi chi arriva
    return msg;
  };
  // la città sulla collina è Montagna anche dentro le mura: chi tira da lontano lassù ha la gittata doppia, come in ogni Montagna.
  // Le macchine da guerra (Catapulta, Trabucco, Cannone) no: sulla collina della città (dentro le mura e sul pendio) tirano come in pianura.
  DM.noHighRange = function (G, u, b) {
    const S = S0(G), t = T()[u.t];
    if (G.bat && !S && !G.bat.hist && (b === 'M' || b === 'A') && DM.isMachine(u.t)) return true;   // in Battaglia le macchine da guerra sulle colline tirano come in pianura
    if (!S || S.ground !== 'collina' || b !== 'M' || !t || !t.siege || t.melee) return false;
    return Math.hypot(u.x - S.cx, u.y - S.cy) - rho(S, Math.atan2(u.y - S.cy, u.x - S.cx)) <= SLOPE + 1.5;
  };
  // il terreno della città, detto all'inizio della partita e nella scheda della città
  DM.siegeGroundText = function (G) {
    const S = S0(G), g = S && S.ground;
    if (!g) return '';
    if (S.now) return '🏰 La città è <b>' + DM.SIEGE_GROUND[g] + '</b>: ' + ({
      pianura: 'intorno alle barriere il terreno è sgombro, si arriva bene da tutti i lati.',
      collina: 'dentro le barriere e sul pendio intorno è tutta Montagna. Chi difende vede lontano e sopra i boschi, chi attacca sale piano. Dentro le barriere ci sono le strade (si va come in pianura). In Montagna Soldati e Carrarmati hanno la gittata doppia: anche quelli di chi difende.',
      fiume: 'da un lato il fiume passa vicinissimo alle barriere e le protegge: di lì, a terra, si attacca solo passando dai ponti.',
      palude: 'da alcuni lati c’è la palude intorno alle barriere: di lì, a terra, ci si avvicina molto piano. Conviene arrivare dai lati asciutti. ' + moreRounds(G)
    })[g];
    return '🏰 La città è <b>' + DM.SIEGE_GROUND[g] + '</b>: ' + ({
      pianura: 'intorno alle mura il terreno è sgombro, si arriva bene da tutti i lati.',
      collina: 'dentro le mura e sul pendio intorno è tutta Montagna. Chi difende vede lontano e sopra i boschi, chi attacca sale piano. Dentro le mura ci sono le strade (si va come in pianura). Chi tira da lontano, in Montagna, ha la gittata doppia: anche chi difende sulle mura, che sta in alto. Le macchine da guerra no: sulla collina della città tirano come in pianura.',
      fiume: 'da un lato il fiume passa vicinissimo alle mura e le protegge: di lì si attacca solo passando dai ponti.',
      palude: 'da alcuni lati c’è la palude intorno alle mura: di lì ci si avvicina molto piano. Conviene arrivare dai lati asciutti. ' + moreRounds(G)
    })[g];
  };
  // le mura: pezzi da circa 1 cm lungo la forma; le porte a distanze uguali; le torri agli angoli e accanto alle porte
  // (dry: solo la pianta, senza costruirle)
  DM.siegeWalls = function (G, dry) {
    const S = G.bat.siege, h = G.map.n.h, N = 720;
    const pts = S.poly ? S.poly.concat([S.poly[0]]) : ring(S, 0, N).concat([ring(S, 0, N)[0]]), acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = acc[acc.length - 1], n = Math.max(8, Math.round(L));
    const at = s => { let j = 1; while (j < acc.length - 1 && acc[j] < s) j++; const f = (s - acc[j - 1]) / ((acc[j] - acc[j - 1]) || 1); return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f]; };
    const g = DM.SIEGE[G.bat.k].gates, off = h(45, 11);
    const near = p => { let b = 0, bd = Infinity; for (let i = 0; i < n; i++) { const [x, y] = at((i + .5) * L / n), d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; b = i; } } return b; };
    const named = new Map();   // le mura disegnate a mano: le porte e le torri coi loro nomi
    const gates = S.poly ? new Set(S.gates.map(p => { const i = near(p); named.set(i, p); return i; }))
      : new Set(Array.from({ length: g }, (_, i) => Math.round((i + off) * n / g) % n));
    const far = Array.from({ length: n }, (_, i) => { const [x, y] = at((i + .5) * L / n); return Math.hypot(x - S.cx, y - S.cy); });
    const towers = new Set();
    gates.forEach(i => { towers.add((i + 1) % n); towers.add((i + n - 1) % n); });
    const mean = far.reduce((t, v) => t + v, 0) / n;
    if (S.poly) (S.towers || []).forEach(p => { const i = near(p); if (!gates.has(i)) { towers.add(i); if (p.name) named.set(i, p); } });
    else for (let i = 0; i < n; i++) if (far[i] > mean * 1.04 && [-2, -1, 1, 2].every(d => far[i] >= far[(i + d + n) % n])) towers.add(i);   // gli angoli (e le punte della stella)
    if (S.shape === 'tonda' || S.shape === 'lunga') [...gates].forEach((i, j, A) => { const nx = A[(j + 1) % A.length], span = (nx - i + n) % n || n; towers.add((i + Math.round(span / 2)) % n); });
    const out = [];
    for (let i = 0; i < n; i++) {
      const [x1, y1] = at(i * L / n), [x2, y2] = at((i + 1) * L / n);
      if ([[x1, y1], [x2, y2], [(x1 + x2) / 2, (y1 + y2) / 2]].some(([x, y]) => DM.WATER.includes(DM.bAt(G, x, y) || 'S'))) continue;
      const gate = gates.has(i), tower = !gate && towers.has(i), nm = named.get(i), hp = nm && nm.hp || (gate ? DM.SIEGE_GATE : tower ? S.towerHp || DM.SIEGE_TOWER : S.wallHp || DM.WALL.hp);   // (S.wallHp, S.towerHp: le mura più forti di un assedio storico)
      const p = { x1, y1, x2, y2, x: (x1 + x2) / 2, y: (y1 + y2) / 2, gate, tower, hp };
      if (nm && nm.name) p.name = nm.name;
      out.push(p);
    }
    // le altre file di mura (le Battaglie storiche: il muro esterno di Costantinopoli): linee aperte, con le loro porte e torri
    (S.outer || []).forEach(Lw => {
      const P = Lw.pts, ac = [0];
      for (let i = 1; i < P.length; i++) ac.push(ac[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const LL = ac[ac.length - 1], m = Math.max(2, Math.round(LL));
      const at2 = s => { let j = 1; while (j < ac.length - 1 && ac[j] < s) j++; const f = (s - ac[j - 1]) / ((ac[j] - ac[j - 1]) || 1); return [P[j - 1][0] + (P[j][0] - P[j - 1][0]) * f, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * f]; };
      const nr = p => { let b = 0, bd = Infinity; for (let i = 0; i < m; i++) { const [x, y] = at2((i + .5) * LL / m), d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; b = i; } } return b; };
      const gs = new Map(), ts = new Map();
      (Lw.gates || []).forEach(p => gs.set(nr(p), p));
      gs.forEach((p, i) => [i - 1, i + 1].forEach(j => { if (j >= 0 && j < m && !gs.has(j)) ts.set(j, {}); }));   // le torri accanto alle porte
      (Lw.towers || []).forEach(p => { const i = nr(p); if (!gs.has(i)) ts.set(i, p); });
      for (let i = 0; i < m; i++) {
        const [x1, y1] = at2(i * LL / m), [x2, y2] = at2((i + 1) * LL / m), g = gs.get(i), t = !g && ts.get(i);
        const hp = g ? g.hp || DM.SIEGE_GATE : t ? t.hp || Lw.towerHp || DM.SIEGE_TOWER : Lw.hp || DM.WALL.hp;
        const p = { x1, y1, x2, y2, x: (x1 + x2) / 2, y: (y1 + y2) / 2, gate: !!g, tower: !!t, hp, outer: true };
        if ((g || t || {}).name) p.name = (g || t).name;
        out.push(p);
      }
    });
    if (dry) return out;
    G.walls = G.walls || [];
    let id = G.walls.reduce((t, w) => Math.max(t, w.id), 0);
    out.forEach(p => {
      const w = { id: ++id, o: S.def, x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2, x: p.x, y: p.y, hp: p.hp, mx: p.hp, up: false };
      if (S.now) w.now = 1;
      if (p.gate) w.gate = true; if (p.tower) w.tower = true; if (p.name) w.name = p.name; if (p.outer) w.outer = true;
      G.walls.push(w);
    });
  };
  // dove stavano le mura all'inizio (per il disegno: le brecce restano visibili anche dopo un salvataggio)
  DM.siegeWallPlan = G => DM.siegeWalls(G, true);
  DM.wallName = w => w.name || (w.now ? (w.gate ? 'Posto di blocco' : w.tower ? 'Bunker' : 'Barriera') : w.gate ? 'Porta' : w.tower ? 'Torre' : 'Muro');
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
    if (o === S.def) return S.now ? 'dentro le barriere della città' : 'dentro le mura della città';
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
    const S = S0(G), n0 = G.units.length;
    // chi difende, nello schieramento: toccando una torre libera, la truppa (o la macchina) si mette direttamente lassù
    const tw = S && G.bat.dep && G.p === S.def && climb(t) ? (G.walls || []).filter(w => w.o === S.def && w.tower && !DM.siegeTowerUnit(G, w) && DM.segD(x, y, w) <= .5)
      .sort((a, b) => DM.segD(x, y, a) - DM.segD(x, y, b))[0] : null;
    if (tw) {
      const a = Math.atan2(S.cy - tw.y, S.cx - tw.x);
      let m = '';
      for (const d of [.7, 1, 1.4, 1.9, 2.5]) {   // la truppa nasce dentro le mura, accanto alla torre, e sale subito
        m = deploy0.call(this, G, t, tw.x + Math.cos(a) * d, tw.y + Math.sin(a) * d);
        if (G.units.length > n0) break;
      }
      if (G.units.length === n0) return m;
      const u = G.units[G.units.length - 1];
      u.x = u.px = tw.x; u.y = u.py = tw.y; u.tw = tw.id;
      return S.now ? '🛡️ ' + DM.trName(t, u.o) + ' ' + DM.agr(t, u.o, 'schierat') + ' nel bunker: da lì tira il doppio più lontano.'
        : '♜ ' + DM.trName(t, u.o) + ' ' + DM.agr(t, u.o, 'schierat') + ' sulla torre: da lassù tira il doppio più lontano.';
    }
    const msg = deploy0.apply(this, arguments);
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
    const P = DM.BATTLE_SIZES[G.bat.k].pts, att = Math.round(P * DM.siegeAttMul(S.ring, S.ground)), def = Math.round(P * DM.siegeDef(G.bat.k, S.ground, S.now));
    const why = [];
    if (S.ring) why.push('l’' + Math.round(DM.SIEGE_RING * 100) + '% perché la città è già circondata');
    const you = o => o === me ? ' (tu)' : '';
    return '🗡️ Chi attacca' + you(S.att) + ': <b>' + att + ' punti</b>' + (why.length ? ' (' + P + ', ' + why.join(', ') + ')' : '') +
      ' · 🏰 Chi difende' + you(S.def) + ': <b>' + def + ' punti</b> (il ' + Math.round(DM.siegeDef(G.bat.k, S.ground, S.now) * 100) + '% di ' + P + ', perché ha le ' + (S.now ? 'barriere' : 'mura') + (DM.SIEGE_GROUND_DEF[S.ground] ? '; il ' + Math.round(DM.SIEGE_GROUND_DEF[S.ground] * 100) + '% in più perché la città è in pianura' : '') + ')';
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
    if (S.hold >= DM.SIEGE_HOLD) { DM.endGame(G, S.att); return S.winTxt || '🏰 ' + G.names[S.att] + ' tiene la piazza della città per ' + DM.SIEGE_HOLD + ' turni di fila: la città è presa! Vince ' + G.names[S.att] + '.'; }
    const msg = endTurn0.apply(this, arguments);
    return (held ? (S.holdTxt || '🏰 ' + G.names[S.att] + ' tiene la piazza: se la tiene anche alla fine del prossimo turno, la città è presa.') + ' ' : '') + msg;
  };
  const destroy0 = DM.destroySite;
  DM.destroySite = function (G, s) {
    const S = S0(G), msg = destroy0.apply(this, arguments);
    if (S && s && s.id === S.city && G.phase === 'play' && !S.noRaze) { DM.endGame(G, S.att); return msg + ' 🏰 La città è distrutta: vince ' + G.names[S.att] + '!'; }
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

  // ======== ♜ le torri, 🪜 le scale e la torre d'assedio ========
  //  - Chi difende può fare altre torri durante lo schieramento: tocca un pezzo di muro e lo trasforma (3 punti ognuna, senza un massimo).
  //  - Le torri: una truppa a piedi di chi difende, dentro le mura entro 1 cm da una torre libera, ci sale (è la sua mossa).
  //    Lassù tira il doppio più lontano (come dalla cima: non si somma alla collina) e il corpo a corpo da sotto non la raggiunge;
  //    chi tira da fuori le fa metà danno (sta dietro i merli). Scende muovendosi dentro le mura (un'altra mossa).
  //    Se la torre crolla, chi c'è sopra cade dentro le mura e perde metà della sua vita.
  //  - Le scale: una truppa a piedi di chi attacca, fuori dalle mura entro 0,8 cm da un pezzo di muro (non porta né torre), ci sale:
  //    è la mossa e lo sparo del turno. Sulla scala è scoperta (danno pieno, anche dal corpo a corpo). Dal turno dopo scavalca
  //    muovendosi dentro le mura, oppure combatte da lassù chi sta dentro.
  //  - La torre d'assedio (solo per chi attacca): lenta, tanta vita, porta 6 truppe a piedi. Quando tocca le mura nemiche,
  //    chi scende scende dall'altra parte, dentro la città (e per quel turno non si muove più).
  DM.SIEGE_TOWER_PTS = 3;   // una torre in più
  DM.SIEGE_CLIMB_R = 1;     // si sale sulla torre da entro 1 cm
  DM.SIEGE_LADDER_R = .8;   // la scala: entro 0,8 cm dal muro
  DM.SIEGE_WT = { k: 'W', pts: 6, seats: 6, reach: .3, bot: 50 };   // la torre d'assedio: tocca le mura se il suo cerchio arriva a 0,3 cm dal muro
  const WT_SPD = { P: .8, D: .3, G: .2, L: .2, T: .4, M: .3, A: .1, H: .8, V: .8, Z: .3, I: .3 };   // come l'Ariete
  DM.SIEGE_MODES.forEach(m => {
    if (m === 'normale') return;   // nell'Assedio moderno la Torre d'assedio non c'è
    const X = DM.MODE_TABLES[m], E = DM.EXTRA_TABLES && DM.EXTRA_TABLES[m];
    if (X) X.T.TROOPS.W = { name: 'Torre d’assedio', label: 'TA', kind: 'land', range: 0, dmg: 0, hp: 3000, land: WT_SPD, mech: true, seats: DM.SIEGE_WT.seats, siegeTower: true };
    if (E) { E.TROOP_CAP.W = DM.SIEGE_WT.seats; E.FEM.W = true; }
  });
  const price0 = DM.battlePrice;
  DM.battlePrice = t => t === DM.SIEGE_WT.k ? DM.SIEGE_WT.pts : price0(t);
  // a piedi: niente cavalli, macchine, bestie grandi (chi occupa un cerchio da 0,6 cm)
  const foot = t => { const d = T()[t]; return !!d && d.kind === 'land' && !d.siege && !d.mech && !d.max && DM.footprint(t) <= .6; };
  DM.siegeFoot = foot;
  // sulle torri salgono anche le macchine da guerra che tirano (non l'Ariete, non la torre d'assedio)
  const climb = t => { const d = T()[t]; return foot(t) || (!!d && d.kind === 'land' && !!d.siege && !d.siegeOnly && !d.siegeTower && d.dmg > 0); };
  DM.siegeClimb = climb;
  const wallById = (G, id) => (G.walls || []).find(w => w.id === id) || null;
  const plain = w => !w.gate && !w.tower;
  DM.siegeTowerUnit = (G, w) => G.units.find(u => u.tw === w.id && u.hp > 0) || null;
  DM.siegeLadderUnit = (G, w) => G.units.find(u => u.lad === w.id && u.hp > 0) || null;
  // la torre libera più vicina a u (entro 1 cm), il pezzo di muro più vicino per la scala (entro 0,8 cm)
  const towerFor = (G, S, u) => (G.walls || []).filter(w => w.o === S.def && w.tower && !DM.siegeTowerUnit(G, w) && DM.segD(u.x, u.y, w) <= DM.SIEGE_CLIMB_R + 1e-9)
    .sort((a, b) => DM.segD(u.x, u.y, a) - DM.segD(u.x, u.y, b))[0] || null;
  const ladderFor = (G, S, u) => (G.walls || []).filter(w => w.o === S.def && plain(w) && !DM.siegeLadderUnit(G, w) && DM.segD(u.x, u.y, w) <= DM.SIEGE_LADDER_R + 1e-9)
    .sort((a, b) => DM.segD(u.x, u.y, a) - DM.segD(u.x, u.y, b))[0] || null;
  // il pezzo di mura nemico che la torre d'assedio v tocca
  DM.siegeTowerTouch = function (G, v) {
    const S = S0(G);
    if (!S || !v || v.t !== DM.SIEGE_WT.k || v.o !== S.att) return null;
    const R = DM.footprint(v.t) / 2 + DM.SIEGE_WT.reach;
    return (G.walls || []).filter(w => w.o === S.def && DM.segD(v.x, v.y, w) <= R + 1e-9).sort((a, b) => DM.segD(v.x, v.y, a) - DM.segD(v.x, v.y, b))[0] || null;
  };

  // l'Assedio moderno: le stesse regole, con le parole di oggi (il bunker, la scala sulla barriera)
  function nowActError(G, S, u, k) {
    if (!foot(u.t)) return k === 'torre' ? 'Nei bunker entrano solo i Soldati.' : 'Le barriere le scavalcano solo i Soldati.';
    if (u.tw || u.lad) return u.tw ? 'È già nel bunker.' : 'È già sulla barriera.';
    if (DM.frozenError && DM.frozenError(G, [u])) return DM.frozenError(G, [u]);
    if (u.m) return 'Ha già mosso in questo turno: ' + (k === 'torre' ? 'entrare nel bunker' : 'salire sulla barriera') + ' è la mossa del turno.';
    if (G.moved >= DM.moveLimit(G.round)) return 'Limite di movimento raggiunto: anche questa conta come una mossa.';
    if (k === 'torre') {
      if (u.o !== S.def) return 'Nei bunker entrano solo le truppe di chi difende.';
      if (!DM.siegeInside(S, u.x, u.y, 0)) return 'Nel bunker si entra da dentro la città.';
      return towerFor(G, S, u) ? '' : 'Serve un bunker libero entro ' + DM.fmtCm(DM.SIEGE_CLIMB_R) + ' cm (in ogni bunker sta una truppa).';
    }
    if (k !== 'scala') return 'Azione sconosciuta.';
    if (u.o !== S.att) return 'Le barriere le scavalca chi attacca.';
    if (u.s) return 'Ha già sparato: salire sulla barriera prende tutto il turno.';
    if (DM.siegeInside(S, u.x, u.y, 0)) return 'È già dentro la città.';
    return ladderFor(G, S, u) ? '' : 'Serve una barriera entro ' + DM.fmtCm(DM.SIEGE_LADDER_R) + ' cm (non un posto di blocco né un bunker; su ogni pezzo una scala).';
  }
  // ---- ♜ sulla torre, 🪜 sulla scala: perché no ('' se si può) ----
  DM.siegeActError = function (G, u, k) {
    const S = S0(G);
    if (!S || !u || G.bat.dep || G.phase !== 'play') return 'Si fa solo durante l’Assedio.';
    if (u.o !== G.p) return 'Non è una tua truppa.';
    if (u.carried) return 'È a bordo: prima falla scendere.';
    if (S.now) return nowActError(G, S, u, k);
    if (k === 'torre' ? !climb(u.t) : !foot(u.t)) return k === 'torre' ? 'Sulle torri salgono le truppe a piedi e le macchine da guerra (non i cavalli, le bestie e l’Ariete).' : 'Sulle scale salgono solo le truppe a piedi (non i cavalli, le bestie e le macchine).';
    if (u.tw || u.lad) return u.tw ? 'È già sulla torre.' : 'È già sulla scala.';
    if (DM.frozenError && DM.frozenError(G, [u])) return DM.frozenError(G, [u]);
    if (u.m) return 'Ha già mosso in questo turno: salire è la mossa del turno.';
    if (G.moved >= DM.moveLimit(G.round)) return 'Limite di movimento raggiunto: salire conta come una mossa.';
    if (k === 'torre') {
      if (u.o !== S.def) return 'Sulle torri salgono solo le truppe di chi difende.';
      if (!DM.siegeInside(S, u.x, u.y, 0)) return 'Sulla torre si sale da dentro le mura.';
      if (!towerFor(G, S, u)) return 'Serve una torre libera entro ' + DM.fmtCm(DM.SIEGE_CLIMB_R) + ' cm (su ogni torre sta una truppa).';
      return '';
    }
    if (k === 'scala') {
      if (u.o !== S.att) return 'Le scale le usa chi attacca.';
      if (u.s) return 'Ha già sparato: salire sulla scala prende tutto il turno.';
      if (DM.siegeInside(S, u.x, u.y, 0)) return 'È già dentro le mura.';
      if (!ladderFor(G, S, u)) return 'Serve un pezzo di muro entro ' + DM.fmtCm(DM.SIEGE_LADDER_R) + ' cm (non una porta né una torre; su ogni pezzo una scala).';
      return '';
    }
    return 'Azione sconosciuta.';
  };
  DM.siegeAct = function (G, u, k) {
    if (k === 'petardo') return DM.siegePetard(G, u);
    const err = DM.siegeActError(G, u, k);
    if (err) return err;
    const S = S0(G), w = k === 'torre' ? towerFor(G, S, u) : ladderFor(G, S, u);
    u.prev = (u.prev || []).concat([[u.x, u.y, u.cl || []]]); u.cl = []; u.px = u.x; u.py = u.y;
    u.x = w.x; u.y = w.y; u.m = true; u.mc = (u.mc || 0) + 1; u.climb = 1;
    G.moved++;
    if (k === 'torre' && S.now) { u.tw = w.id; return '🛡️ ' + DM.trName(u.t, u.o) + ' ' + DM.agr(u.t, u.o, 'entrat') + ' nel bunker: da lì tira il doppio più lontano e chi spara da fuori, da terra, gli fa metà danno. Per uscire, muovi dentro la città.'; }
    if (k === 'torre') { u.tw = w.id; return '♜ ' + DM.trName(u.t, u.o) + ' ' + DM.agr(u.t, u.o, 'salit') + ' sulla torre: da lassù tira il doppio più lontano e il corpo a corpo da sotto non ' + (DM.trFem(u.t, u.o) ? 'la' : 'lo') + ' raggiunge. Per scendere, muovi dentro le mura.'; }
    u.lad = w.id; u.s = true;
    if (S.now) return '🪜 ' + DM.trName(u.t, u.o) + ' ' + DM.agr(u.t, u.o, 'salit') + ' sulla barriera con la scala: per questo turno non fa altro ed è allo scoperto. Dal prossimo turno scende dall’altra parte (muovi dentro la città) o spara da lassù.';
    return '🪜 ' + DM.trName(u.t, u.o) + ' ' + DM.agr(u.t, u.o, 'salit') + ' sulla scala: per questo turno non fa altro ed è scopert' + (DM.trFem(u.t, u.o) ? 'a' : 'o') + '. Dal prossimo turno scavalca le mura (muovi dentro la città) o combatte da lassù.';
  };
  // i pulsanti nel fumetto della truppa: [azione, icona, nome, perché no]
  DM.siegeActs = function (G, u) {
    const S = S0(G);
    if (S && u && !G.bat.dep && u.o === G.p && !u.carried && T()[u.t] && T()[u.t].petard && !u.pet && (G.walls || []).some(w => w.gate && w.o === S.def && DM.segD(u.x, u.y, w) <= DM.SIEGE_PETARD.r + 1e-9))
      return [['petardo', '💥', 'Petardo', DM.siegePetardError(G, u)]];   // il Petardiere (Polvere da sparo): attacca il petardo alla porta
    const k = S && u && u.o === S.def ? 'torre' : 'scala';
    if (!S || !u || G.bat.dep || u.o !== G.p || u.carried || !(k === 'torre' ? climb(u.t) : foot(u.t)) || u.tw || u.lad) return [];
    if (k === 'torre' ? !DM.siegeInside(S, u.x, u.y, 0) || !(G.walls || []).some(w => w.tower && w.o === S.def && DM.segD(u.x, u.y, w) <= DM.SIEGE_CLIMB_R + 1e-9)
      : DM.siegeInside(S, u.x, u.y, 0) || !(G.walls || []).some(w => plain(w) && w.o === S.def && DM.segD(u.x, u.y, w) <= DM.SIEGE_LADDER_R + 1e-9)) return [];
    if (S.now) return [[k, k === 'torre' ? '🛡️' : '🪜', k === 'torre' ? 'Entra nel bunker' : 'Scala', DM.siegeActError(G, u, k)]];
    return [[k, k === 'torre' ? '♜' : '🪜', k === 'torre' ? 'Sali sulla torre' : 'Scala', DM.siegeActError(G, u, k)]];
  };
  // il segno sopra la truppa (sulla torre, sulla scala)
  DM.siegeBadge = (G, u) => u.tw ? (NOW(G) ? '🛡️' : '♜') : u.pet ? '💥' : '';   // (la scala si vede disegnata sopra la pedina: siegeart.js)
  DM.siegeChip = (G, u) => u.tw ? (NOW(G) ? '🛡️ nel bunker' : '♜ sulla torre') : u.lad ? (NOW(G) ? '🪜 sulla barriera' : '🪜 sulla scala') : '';

  // sulla torre: gittata doppia (come la carta «vista dalla cima»: non si somma alla collina)
  DM.SIEGE_TOWER_RANGE = 2;
  const stat1 = DM.stat;
  DM.stat = function (G, u) {
    if (!u || !u.tw || !S0(G)) return stat1.apply(this, arguments);
    const r0 = stat1.apply(this, arguments), v0 = u.vista;
    u.vista = G.round + 1;
    let r;
    try { r = stat1.apply(this, arguments); } finally { if (v0 === undefined) delete u.vista; else u.vista = v0; }
    return [r[0], Math.round((r0[1] + (r[1] - r0[1]) * (DM.SIEGE_TOWER_RANGE - 1)) * 100) / 100];
  };
  // le mura proteggono chi sta dietro; ma chi è già dentro le mura (o sulla scala) arriva anche a chi sta sulla torre,
  // e chi è sulla scala colpisce chi sta dentro (il suo pezzo di muro non lo ripara più)
  const between0 = DM.wallBetween;
  DM.wallBetween = function (G, o, ax, ay, bx, by) {
    const S = S0(G);
    if (!S) return between0.apply(this, arguments);
    const W = (G.walls || []).filter(w => w.o !== o && !(DM.allied && DM.allied(G, o, w.o)) && DM.segCross(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2));
    if (!W.length) return null;
    const on = (x, y, w) => DM.segD(x, y, w) < .05, inner = (x, y) => DM.siegeInside(S, x, y, 0) || (G.walls || []).some(w => on(x, y, w));
    let aIn, bIn;
    return W.find(w => !((on(ax, ay, w) && (bIn = bIn === undefined ? inner(bx, by) : bIn)) || (on(bx, by, w) && (aIn = aIn === undefined ? inner(ax, ay) : aIn)))) || null;
  };
  // scendere dalla torre (dentro le mura) o dalla scala: il suo pezzo di muro, per questa mossa, non ferma
  const move1 = DM.moveUnit;
  DM.moveUnit = function (G, u, tx, ty) {
    const S = S0(G), id = u && (u.tw || u.lad);
    if (!S || !id || G.bat.dep || u.o !== G.p) return move1.apply(this, arguments);
    const w = wallById(G, id), k = u.tw ? 'tw' : 'lad';
    if (!w) { delete u.tw; delete u.lad; return move1.apply(this, arguments); }
    if (k === 'tw' && !DM.siegeInside(S, tx, ty, 0)) return S.now ? 'Dal bunker si esce solo dentro la città: tocca un punto dentro le barriere.' : 'Dalla torre si scende solo dentro le mura: tocca un punto dentro la città.';
    const i = G.walls.indexOf(w), x0 = u.x, y0 = u.y;
    let msg;
    G.walls.splice(i, 1);
    try { msg = move1.apply(this, arguments); } finally { G.walls.splice(i, 0, w); }
    if (u.x === x0 && u.y === y0) return msg;
    delete u.tw; delete u.lad; delete u.climb; u.down = [k, id];
    if (S.now) return (k === 'tw' ? '🛡️ Esce dal bunker. ' : DM.siegeInside(S, u.x, u.y, 0) ? '🪜 Scavalca la barriera: è dentro la città! ' : '🪜 Torna giù dalla scala. ') + msg;
    return (k === 'tw' ? '♜ Scende dalla torre. ' : DM.siegeInside(S, u.x, u.y, 0) ? '🪜 Scavalca le mura: è dentro la città! ' : '🪜 Torna giù dalla scala. ') + msg;
  };
  // annullare: la salita (torna dov'era) e la discesa (torna sulla torre o sulla scala)
  const undo1 = DM.undoMove;
  DM.undoMove = function (G, u) {
    if (!S0(G) || !u || u.o !== G.p || !u.m) return undo1.apply(this, arguments);
    if (u.climb && (u.tw || u.lad)) {
      const p = (u.prev || []).pop() || [u.px, u.py, []];
      u.x = p[0]; u.y = p[1]; u.cl = p[2]; u.mc = Math.max(0, (u.mc || 1) - 1); u.m = !!(u.prev && u.prev.length);
      if (u.lad) u.s = false;
      delete u.tw; delete u.lad; delete u.climb;
      G.moved = Math.max(0, G.moved - 1);
      return NOW(G) ? 'Mossa annullata: la truppa torna dov’era.' : 'Salita annullata: la truppa torna dov’era.';
    }
    const d = u.down, x0 = u.x, y0 = u.y, msg = undo1.apply(this, arguments);
    if (d && (u.x !== x0 || u.y !== y0) && wallById(G, d[1])) { u[d[0]] = d[1]; delete u.down; }
    return msg;
  };
  // la torre crolla: chi c'è sopra cade dentro le mura e perde metà della vita; il muro della scala crolla: la scala cade
  DM.siegeFall = function (G) {
    const S = S0(G);
    if (!S) return '';
    let out = '';
    G.units.filter(u => (u.tw && !wallById(G, u.tw)) || (u.lad && !wallById(G, u.lad))).forEach(u => {
      if (u.lad) { delete u.lad; delete u.climb; out += (S.now ? ' 🪜 La barriera crolla' : ' 🪜 Il muro crolla') + ': cade anche la scala (' + DM.trName(u.t, u.o) + ' resta lì).'; return; }
      delete u.tw; delete u.climb;
      const a0 = Math.atan2(S.cy - u.y, S.cx - u.x);
      let spot = null;
      for (let r = .4; r <= 1.6 && !spot; r += .2) for (let j = 0; j < 9 && !spot; j++) {
        const a = a0 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * .25, x = u.x + Math.cos(a) * r, y = u.y + Math.sin(a) * r;
        if (DM.siegeInside(S, x, y, .1) && DM.canStand(G, u.t, x, y, u.o) && !DM.battleCrowd(G, u.t, u.o, x, y, u)) spot = [x, y];
      }
      if (spot) { u.x = u.px = spot[0]; u.y = u.py = spot[1]; }
      const lost = Math.floor(u.hp / 2);
      u.hp -= lost;
      out += S.now ? ' 🛡️ Il bunker crolla: ' + DM.trName(u.t, u.o) + ' esce dalle macerie dentro la città e perde metà della vita (' + DM.fmtN(lost) + ').' : ' ♜ La torre crolla: ' + DM.trName(u.t, u.o) + ' cade dentro le mura e perde metà della vita (' + DM.fmtN(lost) + ').';
    });
    return out;
  };
  // i messaggi degli spari (js/combat.js, uguali per tutti i muri del gioco) con le parole dell'Assedio moderno
  const nowShot = m => m.replace(/ietro le mura/g, 'ietro le barriere').replace(/danni a un muro/g, 'danni alle difese').replace(/Vita del muro: /g, 'Vita che resta: ').replace('Muro fuori portata', 'Difese fuori portata')
    .replace(/Il muro è crollato|Il muro crolla/g, 'Il pezzo di difesa crolla');
  const shoot1 = DM.shootAt;
  DM.shootAt = function (G) {
    const msg = shoot1.apply(this, arguments);
    return S0(G) && typeof msg === 'string' ? (NOW(G) ? nowShot(msg) : msg) + DM.siegeFall(G) : msg;
  };
  const endTurn1 = DM.endTurn;
  DM.endTurn = function (G) {
    const msg = endTurn1.apply(this, arguments);
    if (S0(G)) G.units.forEach(u => { delete u.down; if (!u.tw && !u.lad) delete u.climb; });
    return msg;
  };

  // ---- la torre d'assedio: si comprano solo per chi attacca; ci salgono 6 truppe a piedi ----
  const keys1 = DM.battleKeys;
  DM.battleKeys = function (G, o) {
    const S = S0(G), K = keys1.apply(this, arguments);
    if (!S) return K;
    const me = o === undefined ? G.p : o, k = DM.SIEGE_WT.k;
    return me === S.att && T()[k] && !K.includes(k) && !(DM.banned && DM.banned(G, k)) ? K.concat(k) : K.filter(t => t !== k);
  };
  const boardErr0 = DM.boardError;
  DM.boardError = function (G, v, u) {
    if (!v || v.t !== DM.SIEGE_WT.k || !u) return boardErr0.apply(this, arguments);
    if (DM.frozenError && DM.frozenError(G, [v, u])) return DM.frozenError(G, [v, u]);
    if (v.o !== G.p || u.o !== G.p) return 'Servono un tuo veicolo e una tua truppa.';
    if (u === v || u.carried) return 'Questa truppa è già a bordo.';
    if (!foot(u.t)) return 'Sulla ' + DM.trName(v.t) + ' salgono solo le truppe a piedi.';
    if (u.tw || u.lad) return 'Prima deve scendere.';
    if (Math.hypot(u.x - v.x, u.y - v.y) > 1) return 'La truppa deve essere entro 1 cm dal veicolo.';
    if (DM.aboard(G, v).length >= DM.SIEGE_WT.seats) return 'Non c’è posto: sulla ' + DM.trName(v.t) + ' stanno ' + DM.SIEGE_WT.seats + ' truppe.';
    return '';
  };
  const board0 = DM.board;
  DM.board = function (G, v, u) {
    const msg = board0.apply(this, arguments);
    return v && v.t === DM.SIEGE_WT.k && u && u.carried === v.id ? DM.trName(u.t, u.o) + ' è ' + DM.agr(u.t, u.o, 'salit') + ' sulla ' + DM.trName(v.t) + ' (' + DM.aboard(G, v).length + ' su ' + DM.SIEGE_WT.seats + ').' : msg;
  };
  // attaccata alle mura: chi scende salta dall'altra parte, dentro la città (e per questo turno non si muove più)
  const unboard1 = DM.unboard;
  DM.unboard = function (G, v, u) {
    const S = S0(G), w = S && !G.bat.dep && v && u && u.carried === v.id && v.o === G.p ? DM.siegeTowerTouch(G, v) : null;
    if (!w) return unboard1.apply(this, arguments);
    if (DM.frozenError && DM.frozenError(G, [v])) return DM.frozenError(G, [v]);
    const a0 = Math.atan2(S.cy - w.y, S.cx - w.x);
    let spot = null;
    for (let r = .5; r <= 1.5 && !spot; r += .1) for (let j = 0; j < 11 && !spot; j++) {
      const a = a0 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * .2, x = w.x + Math.cos(a) * r, y = w.y + Math.sin(a) * r;
      if (DM.siegeInside(S, x, y, .2) && DM.canStand(G, u.t, x, y, u.o) && !DM.battleCrowd(G, u.t, u.o, x, y, u)) spot = [x, y];
    }
    if (!spot) return 'Dietro le mura, lì davanti, non c’è posto per scendere (ogni truppa occupa un cerchio).';
    u.carried = 0; u.x = u.px = spot[0]; u.y = u.py = spot[1]; u.m = true;
    DM.syncCarried(G);
    return '♜ ' + DM.trName(u.t, u.o) + ' scende dalla ' + DM.trName(v.t) + ' sulle mura e salta dall’altra parte: è dentro la città! (In questo turno non si muove più, ma può combattere.)';
  };

  // ---- altre torri (chi difende, nello schieramento): un pezzo di muro diventa torre, 3 punti ----
  DM.siegeWallActs = function (G, w) {
    const S = S0(G);
    if (!S || !w || !G.bat.dep || G.p !== S.def || w.o !== S.def) return [];
    if (S.now) return w.built ? [['togli', '↩️ Torna barriera (ridà ' + DM.SIEGE_TOWER_PTS + ' punti)', '']] : !plain(w) ? [] : [['torre', '🛡️ Fai un bunker qui (' + DM.SIEGE_TOWER_PTS + ' punti)', (DM.cur(G).pts || 0) < DM.SIEGE_TOWER_PTS ? 'Non hai abbastanza punti.' : '']];
    if (w.built) return [['togli', '↩️ Torna muro (ridà ' + DM.SIEGE_TOWER_PTS + ' punti)', '']];
    if (!plain(w)) return [];
    return [['torre', '♜ Fai una torre qui (' + DM.SIEGE_TOWER_PTS + ' punti)', (DM.cur(G).pts || 0) < DM.SIEGE_TOWER_PTS ? 'Non hai abbastanza punti.' : '']];
  };
  DM.siegeWallAct = function (G, w, k) {
    const S = S0(G), q = DM.cur(G), A = DM.siegeWallActs(G, w).find(a => a[0] === k);
    if (!A) return NOW(G) ? 'I bunker si fanno solo durante lo schieramento di chi difende, su una barriera.' : 'Le torri si fanno solo durante lo schieramento di chi difende, su un pezzo di muro.';
    if (A[2]) return A[2];
    if (k === 'torre') {
      q.pts -= DM.SIEGE_TOWER_PTS; w.tower = true; w.built = true; w.hp = w.mx = DM.SIEGE_TOWER;
      if (S.now) return '🛡️ Qui ora c’è un bunker (vita ' + DM.fmtN(DM.SIEGE_TOWER) + '): ti restano ' + q.pts + ' punti.';
      return '♜ Qui ora c’è una torre (vita ' + DM.fmtN(DM.SIEGE_TOWER) + '): ti restano ' + q.pts + ' punti.';
    }
    q.pts += DM.SIEGE_TOWER_PTS; delete w.tower; delete w.built; w.hp = w.mx = DM.WALL.hp;
    return (S.now ? 'Il bunker torna barriera' : 'La torre torna muro') + ': ti restano ' + q.pts + ' punti.';
  };
  DM.siegeWallNote = function (G, w) {
    const S = S0(G);
    if (!S || !w) return '';
    if (w.pet) return w.pet.lit ? '💥 C’è un petardo con la miccia accesa: alla fine del turno di chi attacca la porta salta!' : '💥 C’è un petardo attaccato: se chi difende uccide il Petardiere prima del suo turno, non scoppia.';
    const on = w.tower ? DM.siegeTowerUnit(G, w) : DM.siegeLadderUnit(G, w);
    if (S.now) return w.tower ? (on ? '🛡️ Dentro c’è ' + DM.trName(on.t, on.o) + '.' : '🛡️ Un Soldato di chi difende, entro 1 cm, ci può entrare.') + (G.bat.dep && w.o === G.p ? ' Nello schieramento puoi mettere un Soldato direttamente qui (scegli il Soldato e tocca il bunker) e fare altri bunker: tocca una barriera.' : '')
      : w.gate ? '🚧 Da qui chi difende esce e rientra.' : on ? '🪜 C’è una scala: sopra ' + DM.trName(on.t, on.o) + '.' : G.bat.dep && w.o === G.p && plain(w) ? '🛡️ Puoi farla diventare un bunker (' + DM.SIEGE_TOWER_PTS + ' punti).' : '';
    return w.tower ? (on ? '♜ Sopra c’è ' + DM.trName(on.t, on.o) + '.' : '♜ Una truppa a piedi o una macchina da guerra di chi difende, entro 1 cm, ci può salire.') + (G.bat.dep && w.o === G.p ? ' Nello schieramento puoi mettere una truppa direttamente qui (scegli la truppa e tocca la torre) e fare altre torri: tocca un pezzo di muro.' : '')
      : on ? '🪜 C’è una scala: sopra ' + DM.trName(on.t, on.o) + '.' : G.bat.dep && w.o === G.p && plain(w) ? '♜ Puoi farlo diventare una torre (' + DM.SIEGE_TOWER_PTS + ' punti).' : '';
  };

  // ---- 💥 il petardo (Polvere da sparo): il Petardiere lo attacca a una porta; al suo turno dopo si accende la miccia,
  // alla fine di quel turno la porta salta. Se chi difende uccide il Petardiere prima che si accenda la miccia, non scoppia.
  // Chi sta entro 1 cm dalla porta quando scoppia (di tutti e due) prende danno.
  DM.SIEGE_PETARD = { k: 'D', pts: 3, r: .8, blast: 1, dmg: 100 };
  if (DM.MODE_TABLES.polvere) {
    const P = DM.MODE_TABLES.polvere.T.TROOPS;
    P.D = { name: 'Petardiere', label: 'Pt', kind: 'land', range: 0, dmg: 0, hp: 120, land: P.S.land, solo: true, petard: true };
  }
  const price1 = DM.battlePrice;
  DM.battlePrice = t => t === DM.SIEGE_PETARD.k && T()[t] && T()[t].petard ? DM.SIEGE_PETARD.pts : price1(t);
  const keys2 = DM.battleKeys;
  DM.battleKeys = function (G, o) {
    const S = S0(G), K = keys2.apply(this, arguments), k = DM.SIEGE_PETARD.k;
    if (!S || !T()[k] || !T()[k].petard) return K;
    const me = o === undefined ? G.p : o;
    return me === S.att && !K.includes(k) && !(DM.banned && DM.banned(G, k)) ? K.concat(k) : K.filter(t => t !== k);
  };
  const gateFor = (G, S, u) => (G.walls || []).filter(w => w.o === S.def && w.gate && !w.pet && DM.segD(u.x, u.y, w) <= DM.SIEGE_PETARD.r + 1e-9)
    .sort((a, b) => DM.segD(u.x, u.y, a) - DM.segD(u.x, u.y, b))[0] || null;
  DM.siegePetardError = function (G, u) {
    const S = S0(G);
    if (!S || !u || G.bat.dep || G.phase !== 'play') return 'Si fa solo durante l’Assedio.';
    if (u.o !== G.p) return 'Non è una tua truppa.';
    if (!T()[u.t] || !T()[u.t].petard) return 'Il petardo lo attacca solo il Petardiere.';
    if (u.carried) return 'È a bordo: prima fallo scendere.';
    if (u.pet) return 'Ha già attaccato il suo petardo.';
    if (DM.frozenError && DM.frozenError(G, [u])) return DM.frozenError(G, [u]);
    if (u.m || u.s) return 'Ha già mosso in questo turno: attaccare il petardo prende la mossa e lo sparo del turno.';
    if (G.moved >= DM.moveLimit(G.round)) return 'Limite di movimento raggiunto: attaccare il petardo conta come una mossa.';
    if (!gateFor(G, S, u)) return 'Serve una porta entro ' + DM.fmtCm(DM.SIEGE_PETARD.r) + ' cm (su ogni porta un petardo).';
    return '';
  };
  DM.siegePetard = function (G, u) {
    const err = DM.siegePetardError(G, u);
    if (err) return err;
    const w = gateFor(G, S0(G), u);
    w.pet = { u: u.id, lit: false }; u.pet = w.id;
    u.m = true; u.s = true; u.mc = (u.mc || 0) + 1; G.moved++;
    return '💥 Il Petardiere attacca il petardo alla porta. Al tuo prossimo turno si accende la miccia (se il Petardiere è ancora vivo) e alla fine di quel turno la porta salta: allontanatevi!';
  };
  // le micce: all'inizio del turno di chi attacca si accendono (o si spengono, se il Petardiere è morto); alla fine scoppiano
  DM.siegePetardTurn = function (G, start) {
    const S = S0(G);
    let out = '';
    (G.walls || []).filter(w => w.pet).forEach(w => {
      const u = G.units.find(v => v.id === w.pet.u && v.hp > 0);
      if (start && !w.pet.lit) {
        if (u) { w.pet.lit = true; out += ' 💥 La miccia del petardo è accesa: alla fine del turno la porta salta! Chi resta entro ' + String(DM.SIEGE_PETARD.blast).replace('.', ',') + ' cm prende ' + DM.SIEGE_PETARD.dmg + ' di danno.'; }
        else { delete w.pet; out += ' 💥 Il Petardiere è morto: il petardo sulla porta non scoppia.'; }
        return;
      }
      if (start || !w.pet.lit) return;
      if (u) delete u.pet;
      const hit = G.units.filter(v => !v.carried && v.hp > 0 && T()[v.t].kind !== 'air' && Math.hypot(v.x - w.x, v.y - w.y) <= DM.SIEGE_PETARD.blast + DM.footprint(v.t) / 2 + 1e-9);
      hit.forEach(v => { v.hp -= DM.SIEGE_PETARD.dmg; });
      G.walls = G.walls.filter(z => z !== w);
      (G.boomFx = G.boomFx || []).push({ x: w.x, y: w.y });
      const dead = DM.cleanupDead(G);
      out += ' 💥 BUM! Il petardo fa saltare la porta: la strada è aperta!' + (hit.length ? ' ' + hit.length + (hit.length === 1 ? ' truppa era troppo vicina' : ' truppe erano troppo vicine') + ' (' + DM.SIEGE_PETARD.dmg + ' di danno' + (dead.length ? ', ' + dead.length + (dead.length === 1 ? ' morta' : ' morte') : '') + ').' : '') + DM.siegeFall(G);
    });
    return out;
  };
  const endTurn2 = DM.endTurn;
  DM.endTurn = function (G) {
    const S = S0(G);
    if (!S || G.bat.dep || G.phase !== 'play' || !(G.walls || []).some(w => w.pet)) return endTurn2.apply(this, arguments);
    const boom = G.p === S.att ? DM.siegePetardTurn(G, false) : '';
    if (G.phase !== 'play') return boom.trim();
    const msg = endTurn2.apply(this, arguments);
    const lit = G.phase === 'play' && G.p === S.att && !G.bat.dep ? DM.siegePetardTurn(G, true) : '';
    return (boom ? boom.trim() + ' ' : '') + msg + lit;
  };

  // ---- il capitolo delle Regole (🧪: si legge nel menu Regole solo col Laboratorio acceso) ----
  DM.siegeRulesHTML = function () {
    let an = 0;
    const art = (text, title) => `<p class="art"><b>A.${++an}</b> ${title ? `<b>${title}.</b> ` : ''}${text}</p>`;
    const table = (head, rows) => '<div class="tw"><table><thead><tr>' + head.map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
    const Z = DM.SIEGE, B = DM.BATTLE_SIZES, pc = v => Math.round(v * 100) + '%', n = DM.fmtN;
    return '<section class="rule" id="regA"><h3>🏰 L’Assedio 🧪</h3>' +
      art('Si sceglie in «Nuova partita», alla voce «Tipo di partita» (solo col 🧪 Laboratorio acceso), anche nel Multiplayer (col Laboratorio di chi crea la stanza), in tutte le epoche di Damamondo: Moderna (l’Assedio moderno, più sotto), Antichità, Medioevo e Polvere da sparo. Si gioca in due: il Giocatore 1 attacca, il Giocatore 2 difende una città con le mura. Valgono le regole della Battaglia (punti, negozio, schieramento nascosto, rinforzi, niente eserciti, vista e boschi), con le differenze di questo capitolo.', 'Che cos’è') +
      art('La città sta al centro del campo, con le mura intorno. La forma delle mura (tonda, quadrata, a stella o lunga) viene dal numero mappa: lo stesso numero dà la stessa città. I boschi vicino alle mura (entro 3,5 cm) li hanno tagliati, perché il nemico non si avvicini coperto. Il fiume non passa mai dentro le mura.', 'La città') +
      art('Anche il terreno viene dal numero mappa. <b>In pianura</b>: dentro le mura e per 2 cm intorno è tutto piano. <b>Su una collina</b>: dentro le mura e per 2 cm intorno è Montagna: chi sta lassù vede sopra i boschi e chi sale va piano. Chi tira da lontano ha la gittata doppia, come in ogni Montagna: anche chi difende sulle mura. Le macchine da guerra (Catapulta, Trabucco, Cannone) no: sulla collina della città, dentro le mura e sul pendio, tirano come in pianura, di chiunque siano. Dentro le mura, con le strade, si va come in pianura. <b>Col fiume accanto</b>: da un lato il fiume passa a meno di 1 cm dalle mura e di lì si arriva solo dai ponti. <b>Con la palude intorno</b>: da alcuni lati, da 1 a 4,5 cm dalle mura, c’è la palude, dove si va piano. Con la palude i giri sono un terzo in più (' + Object.keys(Z).map(k => Math.round(Z[k].rounds * 4 / 3)).join(', ') + ' invece di ' + Object.keys(Z).map(k => Z[k].rounds).join(', ') + '). All’inizio della partita il gioco dice com’è la città.', 'Il terreno della città') +
      table(['Grandezza', 'Mura larghe', 'Porte', 'Chi attacca', 'Chi difende', 'Vita della città', 'Giri'], Object.keys(Z).map(k => [B[k].name, 'circa ' + Z[k].r * 2 + ' cm', Z[k].gates, B[k].pts + ' punti', Math.round(B[k].pts * DM.siegeDef(k)) + ' punti', n(Z[k].hp), Z[k].rounds])) +
      art('Le mura sono pezzi da 1 cm di chi difende (vita ' + n(DM.WALL.hp) + '). Le porte sono di legno: vita ' + n(DM.SIEGE_GATE) + '. Le torri, agli angoli e accanto alle porte, hanno vita ' + n(DM.SIEGE_TOWER) + '. Come sempre le mura fermano le truppe di terra di chi attacca; il corpo a corpo non colpisce chi sta dietro, chi tira da lontano gli fa metà danno (anche con le schegge del Granatiere); le macchine da guerra fanno danno pieno e molto di più alle mura e alla città. Chi difende esce e rientra solo dalle porte.', 'Mura, porte e torri') +
      art('Una truppa a piedi o una macchina da guerra di chi difende (non i cavalli, le bestie e l’Ariete), dentro le mura entro ' + DM.fmtCm(DM.SIEGE_CLIMB_R) + ' cm da una torre libera, ci sale con «♜ Sali sulla torre»: è la sua mossa del turno. Su ogni torre sta una truppa. Lassù chi tira da lontano ha la <b>gittata doppia</b> (come dalla cima: non si somma alla collina della città); chi attacca, da fuori, le fa metà danno, e il corpo a corpo da sotto non la raggiunge. Le macchine da guerra fanno danno pieno, come sempre. Chi è già entrato nelle mura (o è sulla scala) invece la colpisce come le altre truppe. Si scende muovendosi dentro le mura (è un’altra mossa). Nello schieramento si può mettere una truppa direttamente su una torre libera: basta toccare la torre. <b>Se la torre crolla</b>, chi c’è sopra cade dentro le mura e perde metà della sua vita.', 'Le truppe sulle torri') +
      art('Durante lo schieramento chi difende può fare altre torri: tocca un pezzo di muro (non una porta) e «♜ Fai una torre qui». Ognuna costa ' + DM.SIEGE_TOWER_PTS + ' punti e ha vita ' + n(DM.SIEGE_TOWER) + '; non c’è un massimo. Finché dura lo schieramento si può ridisfare (tornano i punti).', 'Altre torri') +
      art('Una truppa a piedi di chi attacca, fuori dalle mura entro ' + DM.fmtCm(DM.SIEGE_LADDER_R) + ' cm da un pezzo di muro (non una porta né una torre), appoggia la scala e sale con «🪜 Scala»: prende la mossa e lo sparo del turno. Su ogni pezzo di muro sta una scala. Sulla scala è scoperta: chi difende la colpisce in pieno, anche corpo a corpo. Dal turno dopo scavalca le mura muovendosi dentro la città, oppure combatte da lassù chi sta dentro (il muro non lo ripara più). Se il pezzo di muro crolla, la scala cade e la truppa resta lì.', 'Le scale') +
      art('Solo chi attacca compra la <b>Torre d’assedio</b> (' + DM.SIEGE_WT.pts + ' punti): lenta come l’Ariete, vita ' + n(DM.MODE_TABLES.medioevo.T.TROOPS.W.hp) + ', non combatte e porta ' + DM.SIEGE_WT.seats + ' truppe a piedi (salgono entro 1 cm, come sui Carri). Quando tocca le mura nemiche (il suo cerchio arriva a ' + DM.fmtCm(DM.SIEGE_WT.reach) + ' cm dal muro), chi scende salta dall’altra parte, dentro la città: per quel turno non si muove più, ma può combattere. Lontano dalle mura si scende come da ogni veicolo.', 'La torre d’assedio') +
      art('Nella Polvere da sparo chi attacca può comprare il <b>Petardiere</b> (' + DM.SIEGE_PETARD.pts + ' punti, vita ' + n(DM.MODE_TABLES.polvere.T.TROOPS.D.hp) + ', a piedi come il Moschettiere, non spara). Quando è entro ' + DM.fmtCm(DM.SIEGE_PETARD.r) + ' cm da una porta, con «💥 Petardo» ci attacca il petardo: prende la mossa e lo sparo del turno (su ogni porta un petardo). Se chi difende uccide il Petardiere nel suo turno, il petardo non scoppia. Se no, all’inizio del turno dopo di chi attacca si accende la miccia, e alla fine di quel turno la porta salta (distrutta in un colpo solo): ogni truppa entro ' + String(DM.SIEGE_PETARD.blast).replace('.', ',') + ' cm dalla porta, di tutti e due, prende ' + DM.SIEGE_PETARD.dmg + ' di danno. Il petardo non serve contro il muro: lì ci sono i Cannoni.', 'Il petardo') +
      art('Chi difende ha meno punti (' + 'il ' + pc(DM.siegeDef('piccola')) + ' nella piccola, il ' + pc(DM.siegeDef('media')) + ' nella media, il ' + pc(DM.siegeDef('grande')) + ' nella grande; in pianura il ' + Math.round(DM.SIEGE_GROUND_DEF.pianura * 100) + '% in più, perché si arriva alle mura da tutti i lati) e si schiera per primo, dentro le mura. Chi attacca si schiera dopo, in una striscia di 3 cm lontana dalle mura ' + Object.keys(Z).map(k => Z[k].dist).join(', ').replace(/, (\d+)$/, ' o $1') + ' cm (piccola, media, grande): la prima truppa che mette decide il lato, e le altre vanno nella stessa striscia (se le toglie tutte, può cambiare lato).', 'Lo schieramento') +
      art('Nell’epoca Moderna la città è di oggi: al posto delle mura ci sono <b>barriere di cemento</b> (vita ' + n(DM.WALL.hp) + ' ogni pezzo), al posto delle porte i <b>posti di blocco</b> (vita ' + n(DM.SIEGE_GATE) + ') e al posto delle torri i <b>bunker</b> (vita ' + n(DM.SIEGE_TOWER) + ', altri bunker a ' + DM.SIEGE_TOWER_PTS + ' punti l’uno). Le regole e le misure sono quelle di questo capitolo, con queste differenze. Nei bunker entrano solo i Soldati, che da lì tirano il doppio più lontano; se il bunker crolla, chi c’è dentro perde metà della vita. Non ci sono macchine da guerra, né la Torre d’assedio, né il Petardiere: le barriere le abbattono soprattutto i Carrarmati (' + n(DM.MODE_TABLES.normale.T.TROOPS.T.dmg) + ' di danno a colpo), e i Soldati di chi attacca le scavalcano con la scala. Gli <b>Elicotteri</b> volano sopra le barriere e contro chi sta dietro o nei bunker fanno danno pieno. La piazza però la tiene solo una truppa di terra. Cambiano anche i punti di chi difende, sempre in confronto a quelli di chi attacca: piccola ' + pc(DM.siegeDef('piccola', '', 1)) + ', media ' + pc(DM.siegeDef('media', '', 1)) + ', grande ' + pc(DM.siegeDef('grande', '', 1)) + '.', 'L’Assedio moderno') +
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
    if (S.now && !att) {   // 🧪 moderno, chi difende: circa il 60% dei punti in Elicotteri (DM.SIEGE_NOW_E), il resto Soldati
      for (let i = 0, n = Math.max(1, Math.round(P0 * DM.SIEGE_NOW_E / DM.battlePrice('E'))), left = P0; i < n && left >= DM.battlePrice('E'); i++) { pick.push('E'); left -= DM.battlePrice('E'); }
      for (let k = P0 - pick.length * DM.battlePrice('E'); k >= DM.battlePrice('S'); k -= DM.battlePrice('S')) pick.push('S');
      return pick;
    }
    const eng = keys.filter(t => T()[t].siege && !T()[t].siegeOnly && T()[t].dmg > 0), ram = att ? keys.filter(t => T()[t].siegeOnly) : [];
    const pr = DM.battlePrice, buy = (t, cap) => { if (t && pr(t) <= q.pts && P0 - q.pts + pr(t) <= cap) { pick.push(t); q.pts -= pr(t); return true; } return false; };
    if (eng[0]) for (let i = 0, n = att ? Math.round(P0 / 20) : Math.round(P0 / 15); i < n; i++) if (!buy(eng[0], P0 * (att ? .4 : .47))) break;
    if (ram[0]) for (let i = 0, n = Math.max(1, Math.floor(P0 / 50)); i < n; i++) if (!buy(ram[0], P0 * .55)) break;
    if (att && keys.includes(DM.SIEGE_WT.k)) for (let i = 0, n = Math.floor(P0 / DM.SIEGE_WT.bot); i < n; i++) if (!buy(DM.SIEGE_WT.k, P0 * .65)) break;   // le torri d'assedio: una ogni 50 punti
    if (att && keys.includes(DM.SIEGE_PETARD.k)) for (let i = 0, n = Math.floor(P0 / 50); i < n; i++) if (!buy(DM.SIEGE_PETARD.k, P0 * .7)) break;   // i Petardieri: uno ogni 50 punti
    const keys0 = DM.battleKeys;
    DM.battleKeys = function () { return keys0.apply(this, arguments).filter(t => !T()[t].siege && !T()[t].siegeTower && !T()[t].petard); };   // il resto: senza macchine, Arieti, torri d'assedio e Petardieri
    let rest;
    try { rest = army0.apply(this, arguments); } finally { DM.battleKeys = keys0; q.pts = P0; }
    return pick.concat(rest);
  };
  // ---- i bot: le torri, le scale e la torre d'assedio ----
  // chi difende fa qualche torre in più prima di schierarsi (una ogni 30 punti), dove le torri sono più lontane tra loro;
  // chi attacca, alla fine dello schieramento, fa salire sulle torri d'assedio le truppe a piedi più vicine (prima chi combatte corpo a corpo)
  const botDeploy1 = DM.battleBotDeploy;
  DM.battleBotDeploy = function* (G) {
    const S = S0(G), o = G.p;
    if (S && G.bat.dep && o === S.def && !S.now) {   // (nel moderno i bunker in più non aiutano: meglio le truppe)
      const q = G.players[o];
      for (let n = Math.floor((q.pts || 0) / 30); n > 0 && q.pts >= DM.SIEGE_TOWER_PTS; n--) {
        const T0 = G.walls.filter(w => w.o === o && w.tower);
        const w = G.walls.filter(w => w.o === o && plain(w)).map(w => ({ w, d: Math.min(...T0.map(t => Math.hypot(t.x - w.x, t.y - w.y)), 99) })).sort((a, b) => b.d - a.d)[0];
        if (!w || w.d < 2.5) break;
        DM.siegeWallAct(G, w.w, 'torre');
      }
    }
    yield* botDeploy1.apply(this, arguments);
    if (S && G.bat.dep && G.p === o && o === S.att) DM.siegeBotLoad(G, o);
  };
  DM.siegeBotLoad = function (G, o) {
    const k = DM.SIEGE_WT.k;
    G.units.filter(v => v.o === o && v.t === k).forEach(v => {
      const free = G.units.filter(u => u.o === o && !u.carried && foot(u.t) && T()[u.t].dmg > 0)
        .sort((a, b) => (T()[b.t].melee ? 1 : 0) - (T()[a.t].melee ? 1 : 0) || Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y));
      free.slice(0, DM.SIEGE_WT.seats - DM.aboard(G, v).length).forEach(u => { u.x = u.px = v.x; u.y = u.py = v.y; u.carried = v.id; });
    });
    DM.syncCarried(G);
  };
  // le azioni prima di muoversi: scendere dalla torre d'assedio attaccata alle mura, salire sulle scale, salire sulle torri
  DM.siegeBotActs = function* (G, o) {
    const S = S0(G);
    if (!S || G.bat.dep || G.p !== o) return;
    const mine = () => G.units.filter(u => u.o === o && !u.carried && u.hp > 0);
    if (o === S.att) {
      for (const v of mine().filter(v => v.t === DM.SIEGE_WT.k && DM.siegeTowerTouch(G, v)))
        for (const u of DM.aboard(G, v)) { const r = DM.unboard(G, v, u); if (!u.carried) yield { msg: G.names[o] + ': ' + r, x: u.x, y: u.y }; }
      for (const u of mine().filter(u => T()[u.t].petard && !DM.siegePetardError(G, u))) yield { msg: G.names[o] + ': ' + DM.siegePetard(G, u), x: u.x, y: u.y };
      for (const u of mine().filter(u => T()[u.t].melee && !DM.siegeActError(G, u, 'scala'))) yield { msg: G.names[o] + ': ' + DM.siegeAct(G, u, 'scala'), x: u.x, y: u.y };
    } else {
      for (const u of mine().filter(u => !T()[u.t].melee && T()[u.t].dmg > 0 && !DM.siegeActError(G, u, 'torre'))) yield { msg: G.names[o] + ': ' + DM.siegeAct(G, u, 'torre'), x: u.x, y: u.y };
    }
  };
  // dove va: { hold } resta dov'è; { p, keep, score } va verso p (lungo la strada vera); { at, score } dritto lì
  DM.siegeBotGoal = function (G, u) {
    const S = S0(G);
    if (!S || u.carried) return null;
    if (u.tw) return { hold: true };   // sulla torre si resta (e si tira)
    const C = { x: S.cx, y: S.cy }, away = w => { const a = Math.atan2(w.y - S.cy, w.x - S.cx); return { x: w.x + Math.cos(a) * 2.2, y: w.y + Math.sin(a) * 2.2 }; };
    if (u.o === S.att) {   // il petardo con la miccia accesa: chi è vicino alla porta si allontana
      const lit = (G.walls || []).find(w => w.pet && w.pet.lit && Math.hypot(u.x - w.x, u.y - w.y) <= DM.SIEGE_PETARD.blast + DM.footprint(u.t) / 2 + .3);
      if (lit) return { p: away(lit), keep: .1, score: 30 };
    }
    if (u.o === S.att && T()[u.t].petard) {   // il Petardiere: alla porta più vicina (senza petardo); attaccato il petardo, aspetta lì
      if (u.pet) return { hold: true };
      const g = (G.walls || []).filter(w => w.o === S.def && w.gate && !w.pet).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
      if (!g || DM.segD(u.x, u.y, g) <= DM.SIEGE_PETARD.r * .9) return g ? { hold: true } : null;
      // da solo non va avanti: aspetta che almeno 3 dei suoi (truppe di terra) siano quasi vicini alla porta quanto lui
      const dg = Math.hypot(u.x - g.x, u.y - g.y), mates = G.units.filter(v => v !== u && v.o === u.o && !v.carried && T()[v.t].kind === 'land' && !T()[v.t].petard && Math.hypot(v.x - g.x, v.y - g.y) < dg + 1.5).length;
      if (mates < 3 && dg > 2.5) return { hold: true };
      const a = Math.atan2(g.y - S.cy, g.x - S.cx);
      return { p: { x: g.x + Math.cos(a) * .5, y: g.y + Math.sin(a) * .5 }, keep: .05, score: 23 };
    }
    if (u.lad) {   // dalla scala: dentro le mura
      const w = wallById(G, u.lad), a = w ? Math.atan2(S.cy - w.y, S.cx - w.x) : 0;
      return w ? { at: [w.x + Math.cos(a) * .9, w.y + Math.sin(a) * .9], score: 27 } : null;
    }
    if (u.o === S.att && u.t === DM.SIEGE_WT.k) {   // la torre d'assedio carica: al pezzo di muro davanti (non porta, non acqua)
      if (!DM.aboard(G, u).length || DM.siegeTowerTouch(G, u)) return { hold: true };
      const w = G.walls.filter(w => w.o === S.def && plain(w)).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
      if (!w) return null;
      const a = Math.atan2(w.y - S.cy, w.x - S.cx), p = { x: w.x + Math.cos(a) * .55, y: w.y + Math.sin(a) * .55 };
      if (Math.hypot(p.x - u.x, p.y - u.y) < 1.5) return { at: [p.x, p.y], score: 26 };   // l'ultimo pezzo: dritta alle mura (la strada a quadretti lì vicino non passa)
      return { p, keep: .05, score: 26 };
    }
    if (u.o === S.att && foot(u.t) && T()[u.t].melee && !DM.siegeInside(S, u.x, u.y, 0)) {
      // l'assalto con le scale: quando una torre d'assedio è a meno di 3 cm dalle mura, chi combatte corpo a corpo lì vicino (entro 8 cm)
      // va alle mura accanto, ognuno al suo pezzo (non dove c'è già una scala)
      const out = v => Math.hypot(v.x - S.cx, v.y - S.cy) - rho(S, Math.atan2(v.y - S.cy, v.x - S.cx));
      const wt = G.units.filter(v => v.o === u.o && v.t === DM.SIEGE_WT.k && out(v) < 3 && Math.hypot(v.x - u.x, v.y - u.y) < 8).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
      if (!wt) return null;
      const squad = G.units.filter(v => v.o === u.o && !v.carried && !v.lad && foot(v.t) && T()[v.t].melee && !DM.siegeInside(S, v.x, v.y, 0) && Math.hypot(v.x - wt.x, v.y - wt.y) < 8).sort((a, b) => a.id - b.id);
      const P = G.walls.filter(w => w.o === S.def && plain(w) && !DM.siegeLadderUnit(G, w) && Math.hypot(w.x - wt.x, w.y - wt.y) > 1.2).sort((a, b) => Math.hypot(a.x - wt.x, a.y - wt.y) - Math.hypot(b.x - wt.x, b.y - wt.y));
      const w = P[squad.indexOf(u)];
      if (!w || DM.segD(u.x, u.y, w) <= DM.SIEGE_LADDER_R * .9) return null;
      const a = Math.atan2(w.y - S.cy, w.x - S.cx);
      return { p: { x: w.x + Math.cos(a) * .5, y: w.y + Math.sin(a) * .5 }, keep: .05, score: 20 };
    }
    if (u.o === S.def && climb(u.t) && !T()[u.t].melee && T()[u.t].dmg > 0 && DM.siegeInside(S, u.x, u.y, 0)) {
      // chi tira da lontano: alla torre libera più vicina (entro 4 cm), se nessun altro dei suoi ci sta già andando più vicino
      const mates = G.units.filter(v => v !== u && v.o === u.o && !v.tw && !v.carried && climb(v.t) && !T()[v.t].melee && T()[v.t].dmg > 0);
      // solo le torri dal lato del nemico (il più vicino alla città: entro 50° dalla sua direzione)
      const seen = DM.battleSees ? DM.battleSees(G, u.o) : null;   // (una volta sola: rifatto per ogni nemico, nella grande un turno durava 8 secondi)
      const foe = G.units.filter(v => v.o === S.att && !v.carried && (!seen || seen.has(v.id))).sort((a, b) => Math.hypot(a.x - S.cx, a.y - S.cy) - Math.hypot(b.x - S.cx, b.y - S.cy))[0];
      if (!foe) return null;
      const fa = Math.atan2(foe.y - S.cy, foe.x - S.cx), side = w => Math.abs(((Math.atan2(w.y - S.cy, w.x - S.cx) - fa) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) < .87;
      const w = G.walls.filter(w => w.o === S.def && w.tower && side(w) && !DM.siegeTowerUnit(G, w) && DM.segD(u.x, u.y, w) < 4 &&
        !mates.some(v => DM.segD(v.x, v.y, w) < DM.segD(u.x, u.y, w))).sort((a, b) => DM.segD(u.x, u.y, a) - DM.segD(u.x, u.y, b))[0];
      if (!w || DM.segD(u.x, u.y, w) <= DM.SIEGE_CLIMB_R * .9) return null;
      const a = Math.atan2(S.cy - w.y, S.cx - w.x);
      return { p: { x: w.x + Math.cos(a) * .6, y: w.y + Math.sin(a) * .6 }, keep: .1, score: 16 };
    }
    return null;
  };
})(globalThis.DM = globalThis.DM || {});
