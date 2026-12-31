// Damamondo – 🧪 Regni (prova): la mappa vista da vicino.
// Col 🧪 Laboratorio acceso, il bottone 🔍 (sotto + e −) apre una mappa a parte: lo stesso mondo, 20 volte più vicino
// (1 cm della mappa = 20 cm da vicino). Lo schermo si oscura un attimo e si rientra nella mappa ravvicinata; «⬅ Esci» torna indietro.
// Per ora si guarda soltanto: il terreno con i suoi dettagli (erba, alberi, rocce, canne, onde), le città con le case e la piazza,
// le miniere, gli accampamenti, i porti, le strade e le truppe: ogni truppa ha la sua pedina, e gli eserciti stanno in file
// col cartello del numero (⚔️ primo passo dell'Assedio in Regni); toccando una pedina si legge chi è e quanta vita ha.
// Il terreno è quello della mappa (DM.bAt), con i bordi resi morbidi da un rumore fine: niente sorprese tra le due mappe.
(function (DM) {
  'use strict';
  DM.ZOOM_K = 20;      // 1 cm della mappa = 20 cm da vicino
  DM.ZOOM_CM = 24;     // pixel per «cm da vicino» allo zoom di partenza: 480 pixel per cm di mappa (5 volte lo zoom massimo di prima)
  const TILE = .5;     // le tessere del terreno: 0,5 cm di mappa
  const TEX = 160;     // «pixel» del terreno per cm di mappa (il terreno è a pixel, come la mappa)
  const RES = 320;     // risoluzione delle tessere (pixel per cm di mappa): i dettagli sono più fini

  // ---- rumore (sempre uguale per lo stesso punto) ----
  const h2 = (i, j, s) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function vnoise(x, y, s) {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = h2(i, j, s), b = h2(i + 1, j, s), c = h2(i, j + 1, s), d = h2(i + 1, j + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  DM.zoomNoise = vnoise;

  // il bioma visto da vicino: quello della mappa, ma con i bordi morbidi (fuori dalla mappa è mare)
  DM.zoomBiome = function (G, x, y) {
    const wx = (vnoise(x * 9, y * 9, 1) - .5) * .14 + (vnoise(x * 40, y * 40, 2) - .5) * .045;
    const wy = (vnoise(x * 9, y * 9, 7) - .5) * .14 + (vnoise(x * 40, y * 40, 8) - .5) * .045;
    return DM.bAt(G, x + wx, y + wy) || DM.bAt(G, x, y) || 'S';
  };

  // le case di una città (posizioni sempre uguali): [x, y, larghezza, profondità, angolo, colore del tetto]
  const ROOFS = ['#b5523b', '#a0442f', '#c46a3e', '#8b5a3c', '#9c4a36'];
  DM.zoomCity = function (G, s) {
    const cap = s.k === 'cap', R = G.regni && DM.cityR ? DM.cityR(s, G) + .02 : (cap ? .46 : .34) * (1 + .25 * (s.amp || 0)), plaza = cap ? .1 : .075, n = G.regni ? 0 : cap ? 70 : 42, out = [];   // 👑 in Regni le case sono nei Quartieri (si comprano e si spostano)
    const hx = s.mz ? s.x + s.mz[0] : s.x, hy = s.mz ? s.y + s.mz[1] : s.y;   // 🏛️ il Municipio (e la piazza) spostato (👑 Regni)
    for (let t = 0; t < n * 4 && out.length < n; t++) {
      const a = h2(s.id, t, 11) * Math.PI * 2, d = s.mz ? .03 + Math.sqrt(h2(s.id, t, 12)) * (R - .03) : plaza + .03 + Math.sqrt(h2(s.id, t, 12)) * (R - plaza - .03);
      const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d;
      if (s.mz && Math.hypot(x - hx, y - hy) < plaza + .03) continue;
      const k = DM.bAt(G, x, y);
      if (!k || DM.WATER.includes(k)) continue;
      const w = .032 + h2(s.id, t, 13) * .022, dd = .026 + h2(s.id, t, 14) * .014;
      if (out.some(q => Math.hypot(q[0] - x, q[1] - y) < (w + q[2]) * .62)) continue;   // le case non si sovrappongono
      out.push([x, y, w, dd, a + Math.PI / 2 + (h2(s.id, t, 15) - .5) * .5, ROOFS[Math.floor(h2(s.id, t, 16) * ROOFS.length)]]);
    }
    return { R, plaza, houses: out, streets: 4 + Math.floor(h2(s.id, 1, 17) * 3), rot: h2(s.id, 2, 18) * Math.PI, hx, hy };
  };

  // ---- ⚔️ gli eserciti visti da vicino: le pedine una per una, in file (primo passo dell'Assedio in Regni) ----
  // Sulla mappa grande un esercito è un pallino solo; qui ogni truppa ha la sua pedina. Le file guardano dove l'esercito
  // stava andando (da dove veniva a dove è adesso; fermo: verso nord). Davanti chi colpisce da vicino, dietro chi tira da
  // lontano e le macchine. Una pedina non finisce nell'acqua (le navi non finiscono a terra): cerca il posto libero più vicino.
  DM.ZOOM_PAWN = .022;   // il raggio di una pedina, in cm di mappa (circa 11 pixel allo zoom di partenza)
  DM.ZOOM_GAP = .06;     // la distanza tra due pedine
  const FORM = new Map();
  DM.zoomArmy = function (G, u) {
    const A = DM.armyOf(G, u).filter(v => !v.carried);
    const key = A.map(v => v.id + ':' + v.t).join(',') + '|' + u.x + ',' + u.y + '|' + u.px + ',' + u.py;
    if (FORM.has(key)) return FORM.get(key);
    const T = DM.TROOPS, rank = v => { const d = T[v.t] || {}; return d.veh ? 3 + (d.range > 2 ? 1 : 0) : !d.range ? 2 : d.range > 1.5 ? 1 : 0; };   // fanti, tiratori, medici e meccanici, mezzi, artiglieria
    const list = A.slice().sort((a, b) => rank(a) - rank(b) || ((T[b.t] || {}).hp || 0) - ((T[a.t] || {}).hp || 0) || a.id - b.id);
    let dx = u.x - u.px, dy = u.y - u.py, L = Math.hypot(dx, dy);
    if (L < .05) { dx = 0; dy = -1; L = 1; }
    dx /= L; dy /= L;
    const n = list.length, cols = Math.max(1, Math.min(n, Math.ceil(Math.sqrt(n * 1.6)))), rows = Math.ceil(n / cols), S = DM.ZOOM_GAP;
    // un punto della griglia (c di lato, r all'indietro) diventa un punto della mappa
    const at = (c, r) => { const a = c * S, b = ((rows - 1) / 2 - r) * S; return [u.x - dy * a + dx * b, u.y + dx * a + dy * b]; };
    const ok = (v, p) => {
      if (p[0] < 0 || p[1] < 0 || p[0] > DM.W || p[1] > DM.H) return false;
      const k = T[v.t] && T[v.t].kind; if (k === 'air') return true;
      const w = DM.WATER.includes(DM.zoomBiome(G, p[0], p[1])) && DM.zoomBiome(G, p[0], p[1]) !== 'I';
      return k === 'sea' ? w : !w;
    };
    const used = new Set(), out = [], K = cols + 4;
    list.forEach((v, i) => {
      const r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), c = i % cols - (inRow - 1) / 2;   // l'ultima fila sta al centro
      let best = null, bd = 1e9;
      const id0 = c + ',' + r;
      if (!used.has(id0) && ok(v, at(c, r))) best = [c, r];
      else for (let rr = r - K; rr <= r + K; rr++) for (let cc = c - K; cc <= c + K; cc++) {
        const id = cc + ',' + rr, d = Math.hypot(cc - c, (rr - r) * 1.05);
        if (d < bd && !used.has(id) && ok(v, at(cc, rr))) { bd = d; best = [cc, rr]; }
      }
      if (!best) best = [c, r];   // nessun posto buono vicino: resta nella sua fila
      used.add(best[0] + ',' + best[1]);
      const p = at(best[0], best[1]);
      out.push({ u: v, x: p[0], y: p[1] });
    });
    const res = { pawns: out, dx, dy, n };
    if (FORM.size > 300) FORM.clear();
    FORM.set(key, res);
    return res;
  };
  if (typeof document === 'undefined') return;   // nelle prove senza browser basta il terreno

  const $ = id => document.getElementById(id);
  const V = { on: false, x: 30, y: 21, s: DM.ZOOM_K * DM.ZOOM_CM, tiles: new Map(), ver: -1, map: null, timer: 0 };
  const SMIN = DM.ZOOM_K * DM.ZOOM_CM / 2, SMAX = DM.ZOOM_K * DM.ZOOM_CM * 2.5;
  const rgb = hex => { const v = parseInt(hex.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; };
  const SAND = [233, 220, 166], DEEP = [38, 92, 150];
  const LAND_SAND = 'PDGLT';

  // ---- il terreno: una tessera alla volta (poi resta in memoria) ----
  function tile(G, i, j) {
    V.se = DM.seasonNow ? DM.seasonNow(G) : '';   // 🗓️ 👑 Regni: la stagione cambia i colori e i dettagli
    V.me = DM.viewer ? DM.viewer(G) : G.p;
    const sig = G.sites.map(q => q.id + (q.amp ? 'a' + q.amp : '')).join() + '|' + (G.fields || []).map(f => f.id + ':' + f.x + ',' + f.y + ',' + f.a).join() + '|' + V.se + '|' + (DM.seaSig ? DM.seaSig(G, V.me) : '');   // un edificio o un campo nuovo o distrutto: le tessere si rifanno (niente alberi sotto le case e i campi)
    if (V.map !== G.map || V.ver !== G.map.version || V.sig !== sig) { V.tiles.clear(); V.map = G.map; V.ver = G.map.version; V.sig = sig; }
    const key = i + ',' + j;
    let c = V.tiles.get(key);
    if (c) return c;
    if (V.tiles.size > 260) V.tiles.delete(V.tiles.keys().next().value);
    const n = Math.round(TILE * TEX), x0 = i * TILE, y0 = j * TILE, st = 1 / TEX;
    const small = document.createElement('canvas'); small.width = small.height = n;
    const sg = small.getContext('2d'), im = sg.createImageData(n, n), d = im.data;
    const pal = {};
    DM.BIOMES.split('').forEach(k => { pal[k] = rgb(DM.BIOME_COLOR[k]); });
    const water = k => DM.WATER.includes(k);
    for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
      const x = x0 + (px + .5) * st, y = y0 + (py + .5) * st;
      const out = !DM.bAt(G, x, y);
      const k = DM.zoomBiome(G, x, y);
      let q = out ? DEEP : pal[k] || pal.S;
      let f = 1 + (vnoise(x * 25, y * 25, 3) - .5) * .16 + (h2(Math.floor(x * TEX), Math.floor(y * TEX), 5) - .5) * .07, lift = 0;
      if (!out) {
        const near = r => [[r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => water(DM.zoomBiome(G, x + a, y + b)) !== water(k));
        if (water(k)) { if (k === 'S' && near(.05)) lift = near(.022) ? 34 : 18; else if (k === 'S') f *= .94 + vnoise(x * 6, y * 6, 4) * .06; }
        else if (G.regni && DM.isCliff && near(.07) && DM.isCliff(G, x + jit(x, y, 53) * .5, y + jit(x, y, 54) * .5)) { q = CLIFF.map((v, z) => (v * 3 + q[z]) / 4); f *= .9 + vnoise(x * 40, y * 40, 9) * .2; }   // 🪨 la scogliera
        else if (near(.028)) { if (LAND_SAND.includes(k)) q = SAND.map((v, z) => (v * 2 + q[z]) / 3); else f *= .86; }
        if (k === 'S' && G.regni && DM.seaKind) { const sk = SEA_MIX[seaK(G, x, y)]; if (sk) q = q.map((v, z) => v * (1 - sk[1]) + sk[0][z] * sk[1]); }   // 🧪 👑 i biomi marini
      }
      if (!out && V.se && !water(k)) q = seasonTint(q, k, V.se);
      const o = (py * n + px) * 4;
      d[o] = Math.min(255, q[0] * f + lift); d[o + 1] = Math.min(255, q[1] * f + lift); d[o + 2] = Math.min(255, q[2] * f + lift); d[o + 3] = 255;
    }
    sg.putImageData(im, 0, 0);
    c = document.createElement('canvas'); c.width = c.height = Math.round(TILE * RES);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, c.width, c.height);
    g.setTransform(RES, 0, 0, RES, -x0 * RES, -y0 * RES);
    decorate(g, G, x0, y0);
    V.tiles.set(key, c);
    return c;
  }

  // 🧪 👑 i biomi marini di Regni: acque basse chiare, profondo scuro, corallo turchese, Posidonia verde scuro; le scogliere grigie
  const SEA_MIX = { basse: [[110, 190, 225], .3], prof: [[24, 70, 130], .35], cor: [[70, 205, 200], .55], pos: [[40, 115, 90], .5] };
  const CLIFF = [112, 106, 100];
  // i bordi dei biomi marini mossi (la griglia è di 2 mm: da vicino sembrerebbero scalini)
  const jit = (x, y, k) => (vnoise(x * 7, y * 7, k) - .5) * .3 + (vnoise(x * 22, y * 22, k + 1) - .5) * .08;
  const seaK = (G, x, y) => DM.seaKind(G, x + jit(x, y, 51), y + jit(x, y, 52));
  // 🗓️ le stagioni sul terreno: la neve d'inverno (non su Deserto e Giungla), l'erba dorata d'autunno e secca d'estate
  const SNOW = [236, 241, 245], SNOW_MIX = { P: .62, M: .55, T: .55, L: .35, V: .3 };
  const SEASON_MIX = { aut: { P: [[196, 160, 80], .24], G: [[170, 130, 60], .12] }, est: { P: [[200, 195, 110], .12] }, pri: { P: [[110, 190, 90], .08] } };
  function seasonTint(q, k, se) {
    const m = (c, t) => q.map((v, z) => v * (1 - t) + c[z] * t);
    if (se === 'inv') return SNOW_MIX[k] ? m(SNOW, SNOW_MIX[k]) : q;
    const S = SEASON_MIX[se] && SEASON_MIX[se][k];
    return S ? m(S[0], S[1]) : q;
  }
  // i dettagli del terreno (sempre negli stessi posti): erba, fiori, boschi, alberi, rocce, cactus, canne, onde, neve
  function decorate(g, G, x0, y0) {
    const step = .045, i0 = Math.floor(x0 / step) - 1, j0 = Math.floor(y0 / step) - 1, n = Math.ceil(TILE / step) + 2;
    const items = [];
    for (let j = j0; j < j0 + n; j++) for (let i = i0; i < i0 + n; i++) {
      const r = h2(i, j, 21), x = (i + h2(i, j, 22)) * step, y = (j + h2(i, j, 23)) * step;
      const k = DM.zoomBiome(G, x, y), wood = vnoise(x * 3, y * 3, 31);
      items.push([y, x, k, r, wood, h2(i, j, 24)]);
    }
    // dove ci sono città, accampamenti, miniere e porti niente alberi, rocce e canne (l'erba sì)
    const near = G.sites.filter(q => Math.abs(q.x - x0 - TILE / 2) < TILE + .6 && Math.abs(q.y - y0 - TILE / 2) < TILE + .6)
      .map(q => [q.x, q.y, q.k === 'cap' ? .52 : q.k === 'citta' ? .4 : q.k === 'acc' ? .2 : .17]);
    const fl = (G.fields || []).filter(f => Math.abs(f.x - x0 - TILE / 2) < TILE + .3 && Math.abs(f.y - y0 - TILE / 2) < TILE + .3).map(f => {
      const R = DM.fieldRect(f); R.w += .05; R.h += .05; return R; });
    const inRect = (R, x, y) => { const c = Math.cos(-R.a), sn = Math.sin(-R.a), dx = x - R.x, dy = y - R.y; return Math.abs(dx * c - dy * sn) < R.w / 2 && Math.abs(dx * sn + dy * c) < R.h / 2; };
    const free = (x, y) => !near.some(([a, b, r]) => Math.hypot(x - a, y - b) < r) && !fl.some(R => inRect(R, x, y));
    items.forEach(it => { it.push(!free(it[1], it[0])); });
    items.sort((a, b) => a[0] - b[0]);   // da dietro a davanti: gli alberi più in basso coprono quelli più in alto
    for (const [y, x, k, r, wood, r2, busy] of items) {
      if (busy && k !== 'P') continue;
      if (k === 'P') {
        const se = V.se;   // gli alberi: arancioni d'autunno, spogli e innevati d'inverno; più fiori in primavera
        if (wood > .66 && r < .55) { if (!busy) { const tc = se === 'aut' ? ['#b8642a', '#e0a040'] : se === 'inv' ? ['#7a6655', '#f2f5f7'] : ['#3f7f36', '#5c9c48']; tree(g, x, y, .022 + r2 * .01, tc[0], tc[1]); } }
        else if (r < .2) { if (se !== 'inv') tuft(g, x, y, se === 'aut' ? '#a89a4a' : '#7fa64a'); }
        else if (r < (se === 'pri' ? .3 : se === 'est' ? .225 : 0)) flower(g, x, y, ['#fff', '#ffd54a', '#e57373', '#ba68c8'][Math.floor(r2 * 4)]);
      } else if (k === 'G') {
        if (r < .8) tree(g, x, y, .026 + r2 * .014, '#1f5e2b', '#2f7a38');
      } else if (k === 'M') {
        if (G.regni && r < .4 && DM.isCliff && DM.isCliff(G, x + jit(x, y, 53) * .5, y + jit(x, y, 54) * .5)) rock(g, x, y, .014 + r2 * .014, '#6b645c');   // 🪨 la scogliera
        else if (r < .14) rock(g, x, y, .016 + r2 * .016, '#7d6e5f');
        else if (wood > .6 && r < .4) pine(g, x, y, .03, '#35603a');
      } else if (k === 'A') {
        if (r < .12) rock(g, x, y, .014 + r2 * .012, '#9a9aa3');
        else if (r < .2) snow(g, x, y);
      } else if (k === 'D') {
        if (r < .025) cactus(g, x, y);
        else if (r < .12) dune(g, x, y);
      } else if (k === 'L') {
        if (r < .35) reeds(g, x, y);
        else if (r < .4) { g.fillStyle = 'rgba(40,110,100,.45)'; g.beginPath(); g.ellipse(x, y, .02, .01, 0, 0, 7); g.fill(); }
      } else if (k === 'T') {
        if (r < .08) pine(g, x, y, .024, '#4b6b55');
        else if (r < .2) snow(g, x, y);
      } else if (k === 'S' || k === 'F') {
        const sk = k === 'S' && G.regni && DM.seaKind ? seaK(G, x, y) : '';
        if (sk === 'cor' && r < .45) coral(g, x, y, r2);
        else if (sk === 'pos' && r < .5) seagrass(g, x, y, r2);
        else if (r < (k === 'S' ? .07 : .12)) wave(g, x, y);
      } else if (k === 'H' || k === 'I') {
        if (r < .06) { g.strokeStyle = 'rgba(120,160,190,.5)'; g.lineWidth = .003; g.beginPath(); g.moveTo(x - .02, y); g.lineTo(x, y + .008); g.lineTo(x + .02, y - .004); g.stroke(); }
      } else if (k === 'V' || k === 'Z') {
        if (r < .12) rock(g, x, y, .014 + r2 * .01, k === 'V' ? '#3e2018' : '#7a2a10');
        else if (k === 'V' && r < .17) { g.strokeStyle = 'rgba(255,110,30,.7)'; g.lineWidth = .004; g.beginPath(); g.moveTo(x - .015, y); g.lineTo(x + .015, y + .006); g.stroke(); }
      }
    }
    if (G.regni && DM.seaSpots) DM.seaSpots(G, V.me).forEach((sp, i) => { if (Math.abs(sp.x - x0 - TILE / 2) < TILE / 2 + .4 && Math.abs(sp.y - y0 - TILE / 2) < TILE / 2 + .4) seaSpot(g, sp, i + 1); });
  }
  // 🧪 👑 il mare di Regni: i rametti del corallo, i nastri della Posidonia, le chiazze (cozze e sorgenti)
  function coral(g, x, y, r) {
    const c = ['#ff7f6e', '#ffb14a', '#ff9ec7', '#f05a7e'][Math.floor(r * 4)];
    g.strokeStyle = c; g.lineWidth = .0045; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * .014, y + Math.sin(a) * .014); g.stroke(); }
    g.fillStyle = c; g.beginPath(); g.arc(x, y, .004, 0, 7); g.fill();
  }
  function seagrass(g, x, y, r) {
    g.strokeStyle = r < .5 ? 'rgba(30,90,60,.85)' : 'rgba(50,120,70,.8)'; g.lineWidth = .0035; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const ox = (i - 1.5) * .005; g.beginPath(); g.moveTo(x + ox, y + .01); g.quadraticCurveTo(x + ox + .006, y, x + ox - .002, y - .012); g.stroke(); }
  }
  function seaSpot(g, s, seed) {
    const vent = s.t === 'v';
    g.fillStyle = vent ? 'rgba(45,25,20,.3)' : 'rgba(20,35,55,.28)';   // la macchia scura, a pezzi sovrapposti (non un ovale perfetto)
    for (let i = 0; i < 9; i++) { const a = h2(i, seed, 43) * 7, d = h2(i, seed, 44) * .14; g.beginPath(); g.ellipse(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * .7, .1 + h2(i, seed, 45) * .1, .07 + h2(i, seed, 46) * .07, a, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) {
      const a = h2(i, seed, 41) * 7, d = Math.sqrt(h2(i, seed, 42)) * .22, x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d * .75;
      if (vent) {   // i camini e il fumo nero
        if (i % 3) continue;
        g.fillStyle = '#4a3a32'; g.beginPath(); g.moveTo(x - .012, y + .012); g.lineTo(x - .004, y - .02); g.lineTo(x + .004, y - .02); g.lineTo(x + .012, y + .012); g.closePath(); g.fill();
        g.fillStyle = 'rgba(20,20,20,.55)'; g.beginPath(); g.arc(x + .006, y - .032, .012, 0, 7); g.arc(x + .014, y - .05, .016, 0, 7); g.fill();
        g.fillStyle = '#ff7a2a'; g.beginPath(); g.arc(x, y - .02, .003, 0, 7); g.fill();
      } else if (i % 2) {   // le cozze
        g.fillStyle = '#1d1d2b'; g.beginPath(); g.ellipse(x, y, .009, .005, a, 0, 7); g.fill();
        g.strokeStyle = '#7d8aa0'; g.lineWidth = .0015; g.stroke();
      } else {   // le conchiglie e le bollicine
        g.fillStyle = '#f1ead8'; g.beginPath(); g.arc(x, y, .004, 0, 7); g.fill();
        g.strokeStyle = 'rgba(230,250,255,.7)'; g.lineWidth = .0015; g.beginPath(); g.arc(x + .01, y - .012, .004, 0, 7); g.stroke();
      }
    }
  }
  function tree(g, x, y, r, dark, light) {
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x + r * .3, y + r * .55, r, r * .45, 0, 0, 7); g.fill();
    g.fillStyle = '#5b3a1e'; g.fillRect(x - r * .12, y, r * .24, r * .5);
    g.fillStyle = dark; g.beginPath(); g.arc(x, y - r * .2, r, 0, 7); g.fill();
    g.fillStyle = light; g.beginPath(); g.arc(x - r * .3, y - r * .5, r * .5, 0, 7); g.fill();
  }
  function pine(g, x, y, r, col) {
    g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(x + r * .25, y + r * .45, r * .6, r * .25, 0, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(x, y - r * 1.3); g.lineTo(x + r * .6, y + r * .4); g.lineTo(x - r * .6, y + r * .4); g.closePath(); g.fill();
    g.fillStyle = '#5b3a1e'; g.fillRect(x - r * .08, y + r * .4, r * .16, r * .25);
    if (V.se === 'inv') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - r * 1.3); g.lineTo(x + r * .3, y - r * .45); g.lineTo(x - r * .3, y - r * .45); g.closePath(); g.fill(); }   // la neve sui pini
  }
  function tuft(g, x, y, col) {
    g.strokeStyle = col; g.lineWidth = .0035; g.lineCap = 'round'; g.beginPath();
    g.moveTo(x - .006, y); g.lineTo(x - .009, y - .014); g.moveTo(x, y); g.lineTo(x, y - .018); g.moveTo(x + .006, y); g.lineTo(x + .01, y - .013); g.stroke();
  }
  function flower(g, x, y, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, .005, 0, 7); g.fill(); g.fillStyle = '#ffeb3b'; g.beginPath(); g.arc(x, y, .002, 0, 7); g.fill(); }
  function rock(g, x, y, r, col) {
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x + r * .2, y + r * .45, r, r * .4, 0, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(x - r, y + r * .3); g.lineTo(x - r * .6, y - r * .5); g.lineTo(x + r * .2, y - r * .8); g.lineTo(x + r, y); g.lineTo(x + r * .6, y + r * .4); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x - r * .6, y - r * .5); g.lineTo(x + r * .2, y - r * .8); g.lineTo(x, y - r * .2); g.closePath(); g.fill();
  }
  function snow(g, x, y) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x, y, .014, .006, 0, 0, 7); g.fill(); }
  function cactus(g, x, y) {
    g.strokeStyle = '#4f8a3c'; g.lineCap = 'round'; g.lineWidth = .009; g.beginPath(); g.moveTo(x, y + .015); g.lineTo(x, y - .02); g.stroke();
    g.lineWidth = .006; g.beginPath(); g.moveTo(x, y - .002); g.lineTo(x - .01, y - .002); g.lineTo(x - .01, y - .012); g.moveTo(x, y + .004); g.lineTo(x + .009, y + .004); g.lineTo(x + .009, y - .007); g.stroke();
  }
  function dune(g, x, y) { g.strokeStyle = 'rgba(160,120,60,.35)'; g.lineWidth = .003; g.beginPath(); g.moveTo(x - .025, y); g.quadraticCurveTo(x, y - .012, x + .025, y); g.stroke(); }
  function reeds(g, x, y) {
    g.strokeStyle = '#3e6b3a'; g.lineWidth = .003; g.lineCap = 'round'; g.beginPath();
    for (const d of [-.006, 0, .006]) { g.moveTo(x + d, y); g.lineTo(x + d * 1.6, y - .02 - Math.abs(d) * 1.5); }
    g.stroke(); g.fillStyle = '#6d4c2f'; g.fillRect(x - .0015, y - .024, .003, .007);
  }
  function wave(g, x, y) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = .0035; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - .016, y); g.quadraticCurveTo(x - .008, y - .008, x, y); g.quadraticCurveTo(x + .008, y + .008, x + .016, y); g.stroke(); }

  // ---- gli edifici grandi visti da vicino ----
  function flag(g, x, y, h, col) {
    g.strokeStyle = '#4a3a2a'; g.lineWidth = h * .06; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + h * .55, y - h * .82); g.lineTo(x, y - h * .64); g.closePath(); g.fill();
  }
  function house(g, h) {
    const [x, y, w, d, a, roof] = h;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(-w / 2 + .006, -d / 2 + .007, w, d);
    g.fillStyle = roof; g.fillRect(-w / 2, -d / 2, w, d);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-w / 2, 0, w, d / 2);   // la falda in ombra
    g.strokeStyle = 'rgba(60,25,15,.7)'; g.lineWidth = .002; g.strokeRect(-w / 2, -d / 2, w, d);
    g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke();
    g.restore();
  }
  function city(g, G, s, col) {
    const C = DM.zoomCity(G, s);
    // le vie: dalla piazza verso fuori
    g.strokeStyle = '#cdb98f'; g.lineCap = 'round'; g.lineWidth = .028;
    const X = C.hx, Y = C.hy;   // la piazza e il palazzo: dove sta il Municipio
    for (let i = 0; i < C.streets; i++) {   // ogni via finisce dove finisce la terra (o la città)
      const a = C.rot + i * Math.PI * 2 / C.streets;
      let L = 0;
      while (L < 1.2) {
        const px = X + Math.cos(a) * (L + .02), py = Y + Math.sin(a) * (L + .02), k = DM.bAt(G, px, py);
        if (!k || DM.WATER.includes(k) || (DM.cityPoly && G.regni ? !DM.inCity(G, s, px, py) && DM.cityEdgeDist(G, s, px, py) > .02 : Math.hypot(px - s.x, py - s.y) > C.R * 1.05)) break;
        L += .02;
      }
      if (L > C.plaza) { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); g.stroke(); }
    }
    // la piazza
    g.fillStyle = '#ddd0ad'; g.beginPath(); g.arc(X, Y, C.plaza, 0, 7); g.fill();
    g.strokeStyle = '#b9a67c'; g.lineWidth = .004; g.stroke();
    // 🏗️ le case sotto un edificio della città (Dispensa, Pozzo, Mercato) lasciano il posto
    const cb = (G.fields || []).filter(f => f.c === s.id && DM.fieldRectDist);
    C.houses.forEach(h => { if (!cb.some(f => DM.fieldRectDist(f, h[0], h[1]) < h[2] * .85)) house(g, h); });
    // il palazzo (Capitale) o il municipio, col tetto del colore del giocatore e la bandiera
    hall(g, s.k, X, Y, col);
  }
  function hall(g, k, X, Y, col) {
    const w = k === 'cap' ? .1 : .065, d = k === 'cap' ? .07 : .045;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X - w / 2 + .008, Y - d / 2 + .009, w, d);
    g.fillStyle = '#efe6cf'; g.fillRect(X - w / 2, Y - d / 2, w, d);
    g.fillStyle = col; g.fillRect(X - w / 2 + .006, Y - d / 2 + .006, w - .012, d - .012);
    g.strokeStyle = '#fff'; g.lineWidth = .004; g.strokeRect(X - w / 2, Y - d / 2, w, d);
    if (k === 'cap') [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { g.fillStyle = '#d9cdb0'; g.beginPath(); g.arc(X + a * w / 2, Y + b * d / 2, .014, 0, 7); g.fill(); g.strokeStyle = '#8f8063'; g.stroke(); });
    flag(g, X, Y - d / 2, .07, col);
  }
  function mine(g, G, s, col) {
    g.fillStyle = '#8a7865'; g.beginPath(); g.ellipse(s.x, s.y, .14, .1, 0, 0, 7); g.fill();
    g.fillStyle = '#6f5f4f'; g.beginPath(); g.ellipse(s.x - .02, s.y - .02, .1, .065, 0, 0, 7); g.fill();
    g.fillStyle = '#1b140f'; g.beginPath(); g.moveTo(s.x - .04, s.y + .03); g.quadraticCurveTo(s.x, s.y - .06, s.x + .04, s.y + .03); g.closePath(); g.fill();
    g.strokeStyle = '#5b3a1e'; g.lineWidth = .008; g.beginPath(); g.moveTo(s.x - .045, s.y + .032); g.quadraticCurveTo(s.x, s.y - .07, s.x + .045, s.y + .032); g.stroke();
    g.strokeStyle = '#6b6b6b'; g.lineWidth = .004;   // i binari
    [-.012, .012].forEach(dx => { g.beginPath(); g.moveTo(s.x + dx, s.y + .03); g.lineTo(s.x + dx * 2, s.y + .16); g.stroke(); });
    g.fillStyle = '#7a5a33'; g.fillRect(s.x - .022, s.y + .09, .044, .03);   // il carrello
    if (DM.SYMBOL && DM.SYMBOL[s.mt]) {   // il minerale: la sigla in un cartello
      g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = .005; g.beginPath(); g.arc(s.x + .1, s.y - .07, .032, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = 'bold .036px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(DM.SYMBOL[s.mt], s.x + .1, s.y - .068);
    }
    flag(g, s.x + .07, s.y + .02, .06, col);
  }
  function camp(g, s, col) {
    g.strokeStyle = '#7a5a33'; g.lineWidth = .006; g.setLineDash([.012, .008]); g.beginPath(); g.arc(s.x, s.y, .16, 0, 7); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + .3, x = s.x + Math.cos(a) * .095, y = s.y + Math.sin(a) * .095;
      g.fillStyle = i % 2 ? '#e8dcc0' : col; g.beginPath(); g.moveTo(x - .03, y + .02); g.lineTo(x, y - .03); g.lineTo(x + .03, y + .02); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .003; g.stroke();
    }
    g.fillStyle = '#ff9800'; g.beginPath(); g.arc(s.x, s.y, .016, 0, 7); g.fill(); g.fillStyle = '#ffeb3b'; g.beginPath(); g.arc(s.x, s.y, .008, 0, 7); g.fill();
    flag(g, s.x, s.y - .02, .07, col);
  }
  function port(g, G, s, col) {
    const d = DM.dockOf && DM.dockOf(G, s);
    if (d) {   // il molo di legno, a assi
      const L = Math.hypot(d[0] - s.x, d[1] - s.y), a = Math.atan2(d[1] - s.y, d[0] - s.x);
      g.save(); g.translate(s.x, s.y); g.rotate(a);
      g.fillStyle = '#8a6438'; g.fillRect(0, -.035, L, .07);
      g.strokeStyle = 'rgba(60,35,15,.6)'; g.lineWidth = .003;
      for (let t = .02; t < L; t += .025) { g.beginPath(); g.moveTo(t, -.035); g.lineTo(t, .035); g.stroke(); }
      g.restore();
    }
    const [hx, hy] = d ? [d[0], d[1]] : [s.x, s.y];   // il magazzino: a terra, in cima al molo
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(hx - .05 + .007, hy - .035 + .008, .1, .07);
    g.fillStyle = '#a8673d'; g.fillRect(hx - .05, hy - .035, .1, .07);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(hx - .05, hy, .1, .035);
    flag(g, hx, hy - .035, .07, col);
  }

  // la pedina toccata nello zoom (per dire cos'è)
  DM.zoomPawnAt = function (G, x, y, me) {
    let best = null, bd = Math.max(DM.ZOOM_PAWN * 1.6, 14 / V.s);
    const seen = new Set();
    G.units.forEach(u => {
      if (u.carried || (DM.hiddenFrom && DM.hiddenFrom(G, u, me)) || (u.g && seen.has(u.g))) return;
      if (u.g) seen.add(u.g);
      if (Math.hypot(u.x - x, u.y - y) > 3) return;
      DM.zoomArmy(G, u).pawns.forEach(p => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } });
    });
    return best;
  };
  function pawnMsg(G, p) {
    const v = p.u, T = DM.TROOPS[v.t] || {}, A = v.g ? DM.armyOf(G, v) : null;
    return '🪖 ' + DM.trName(v.t, v.o) + ' di ' + G.names[v.o] + ' · ❤️ ' + DM.fmtN(Math.max(0, Math.round(v.hp))) + '/' + DM.fmtN(T.hp || v.hp) +
      (A ? ' · Esercito ' + v.an + ' (' + A.length + ' truppe)' : '');
  }

  // ---- disegno ----
  function draw() {
    const G = DM.game, cv = $('zc');
    if (!V.on || !G || !cv) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'), s = V.s, x0 = V.x - W / 2 / s, y0 = V.y - H / 2 / s;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#265c96'; g.fillRect(0, 0, W, H);
    g.imageSmoothingEnabled = false;
    for (let j = Math.floor(y0 / TILE); j * TILE < y0 + H / s; j++) for (let i = Math.floor(x0 / TILE); i * TILE < x0 + W / s; i++) {
      g.drawImage(tile(G, i, j), (i * TILE - x0) * s, (j * TILE - y0) * s, TILE * s + .5, TILE * s + .5);
    }
    g.imageSmoothingEnabled = true;
    g.setTransform(dpr * s, 0, 0, dpr * s, -x0 * s * dpr, -y0 * s * dpr);
    const vis = (x, y, r) => x + r > x0 && x - r < x0 + W / s && y + r > y0 && y - r < y0 + H / s;
    // 🧪 👑 Regni: mentre costruisci, la zona collegata (0,3 cm dalle tue strade e dai tuoi edifici); poi i Campi e gli Allevamenti
    if (V.grp && V.grp.some(u => u.o !== G.p || !G.units.includes(u))) { V.grp = V.grp.filter(u => u.o === G.p && G.units.includes(u)); if (!V.grp.length) { V.grp = null; V.gshoot = false; } }
    if (V.selU && V.selU.u.o === G.p && V.selU.u.sg) V.selU = G.units.includes(V.selU.u) ? { u: V.selU.u, x: V.selU.u.x, y: V.selU.u.y } : null;
    if (V.mode === 'place') zone(g, G, cv, dpr, s, x0, y0);
    if (DM.syncCity) DM.syncCity(G);
    (G.fields || []).forEach(f => { if (!DM.FIELD[f.k].city && vis(f.x, f.y, .2)) DM.drawField(g, f, true); });
    if (V.selF && G.fields && G.fields.includes(V.selF)) {
      const f = V.selF, R = DM.fieldRect(f);
      g.save(); g.translate(f.x, f.y); g.rotate(f.a || 0); g.strokeStyle = '#fff'; g.lineWidth = 3 / s; g.setLineDash([8 / s, 5 / s]); g.strokeRect(-R.w / 2 - .012, -R.h / 2 - .012, R.w + .024, R.h + .024); g.restore();
    } else V.selF = null;
    // ponti e strade
    (G.bridges || []).forEach(r => {
      g.lineCap = 'butt'; g.strokeStyle = '#6d4c2f'; g.lineWidth = .1; g.beginPath(); g.moveTo(r.x1, r.y1); g.lineTo(r.x2, r.y2); g.stroke();
      g.strokeStyle = '#a07a48'; g.lineWidth = .08; g.stroke();
    });
    (G.roads || []).forEach(r => {
      const parts = r.parts || [[r.x1, r.y1, r.x2, r.y2]];
      g.lineCap = 'round';
      parts.forEach(p => { g.strokeStyle = '#9c8058'; g.lineWidth = .07; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); g.strokeStyle = '#cdb184'; g.lineWidth = .055; g.stroke(); });
    });
    (G.walls || []).forEach(w => {   // le mura (le Porte di legno, sulle strade); quelle della città sono più sottili
      const k = w.cw !== undefined ? .5 : 1;
      g.lineCap = 'butt'; g.strokeStyle = w.gate ? '#5a3a1e' : '#6b6257'; g.lineWidth = .06 * k; g.beginPath(); g.moveTo(w.x1, w.y1); g.lineTo(w.x2, w.y2); g.stroke();
      g.strokeStyle = w.gate ? '#9a6a3a' : '#a59c8e'; g.lineWidth = .045 * k; g.stroke();
      if (w.tower) {   // 🗼 la torre: un quadrato di pietra sul pezzo di mura
        const a = Math.atan2(w.y2 - w.y1, w.x2 - w.x1), h = .03 * (w.cw !== undefined ? 1 : 2);
        g.save(); g.translate(w.x, w.y); g.rotate(a); g.fillStyle = '#7d7468'; g.fillRect(-h, -h, 2 * h, 2 * h);
        g.strokeStyle = '#4f483f'; g.lineWidth = Math.max(.003, 1.5 / s); g.strokeRect(-h, -h, 2 * h, 2 * h);
        g.fillStyle = '#a59c8e'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => g.fillRect(i * h * .7 - h * .2, j * h * .7 - h * .2, h * .4, h * .4)); g.restore();
      }
      if (w.hp < (w.mx || 1) * .5) { g.strokeStyle = 'rgba(40,30,20,.6)'; g.lineWidth = .01; g.beginPath(); g.moveTo(w.x - .01, w.y - .01); g.lineTo(w.x + .01, w.y + .01); g.stroke(); }   // crepato
    });
    // 🔷 il confine delle tue città, sempre (leggero): dove si costruisce e dove vanno le mura
    if (G.regni && DM.cityPoly && !V.mode) G.sites.filter(z => (z.k === 'cap' || z.k === 'citta') && z.o === (DM.viewer ? DM.viewer(G) : G.p) && vis(z.x, z.y, 1.5)).forEach(z => border(g, DM.cityPoly(G, z), 'rgba(255,255,255,.55)', s));
    // gli edifici
    const col = o => (DM.PLAYER_COLORS || [])[o] || '#888';
    G.sites.forEach(st => {
      if (!vis(st.x, st.y, .6)) return;
      if (st.k === 'cap' || st.k === 'citta') city(g, G, st, col(st.o));
      else if (st.k === 'min') mine(g, G, st, col(st.o));
      else if (st.k === 'acc') camp(g, st, col(st.o));
      else if (st.k === 'porto') port(g, G, st, col(st.o));
      else {   // gli altri: il loro simbolo di sempre, piccolo
        const k = 26 / (s * 1.2), pr = st.par && DM.siteById(G, st.par), h = pr && pr.mz && DM.hallOf ? DM.hallOf(pr) : null;   // dentro la città: sul palazzo (anche spostato)
        g.save(); if (h) g.translate(h[0] - st.x, h[1] - st.y); g.translate(st.x, st.y); g.scale(k, k); g.translate(-st.x, -st.y);
        DM.drawSite(g, G, st, 20, false); g.restore();
      }
    });
    // 🏗️ gli edifici delle città (sopra le vie e le case)
    (G.fields || []).forEach(f => { if (DM.FIELD[f.k].city && vis(f.x, f.y, .2)) DM.drawField(g, f, true); });
    // 🏚️ le rovine (grigie, con la croce), la vita degli edifici colpiti, le città abbandonate e la vita del Municipio
    const hpBar = (x, y, w, v, mx) => {
      const k = Math.max(0, Math.min(1, v / mx)), h = Math.max(.006, 4 / s);
      g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(x - w / 2, y, w, h);
      g.fillStyle = k > .6 ? '#3c3' : k > .3 ? '#ec3' : '#e33'; g.fillRect(x - w / 2, y, w * k, h);
    };
    (G.ruins || []).forEach(r => {
      if (!vis(r.x, r.y, .2)) return;
      const R = DM.fieldRect(r);
      g.save(); g.translate(r.x, r.y); g.rotate(r.a || 0);
      g.fillStyle = 'rgba(95,88,80,.92)'; g.fillRect(-R.w / 2, -R.h / 2, R.w, R.h);
      g.strokeStyle = 'rgba(40,35,30,.9)'; g.lineWidth = Math.max(.004, 2 / s); g.beginPath();
      g.moveTo(-R.w / 2, -R.h / 2); g.lineTo(R.w / 2, R.h / 2); g.moveTo(R.w / 2, -R.h / 2); g.lineTo(-R.w / 2, R.h / 2); g.stroke();
      g.restore();
      if (V.selR === r) { g.save(); g.translate(r.x, r.y); g.rotate(r.a || 0); g.strokeStyle = '#fff'; g.lineWidth = 3 / s; g.setLineDash([8 / s, 5 / s]); g.strokeRect(-R.w / 2 - .012, -R.h / 2 - .012, R.w + .024, R.h + .024); g.restore(); g.setLineDash([]); }
    });
    if (V.selR && !(G.ruins || []).includes(V.selR)) V.selR = null;
    if (DM.fieldHp) (G.fields || []).forEach(f => { if (f.hp !== undefined && f.hp < DM.fieldMax(f) && vis(f.x, f.y, .2)) { const R = DM.fieldRect(f); hpBar(f.x, f.y - Math.max(R.w, R.h) / 2 - .02, Math.max(R.w, .06), f.hp, DM.fieldMax(f)); } });
    if (G.regni) G.sites.forEach(z => {
      if ((z.k !== 'cap' && z.k !== 'citta') || !vis(z.x, z.y, 1.5)) return;
      const h = DM.hallOf(z), mx = DM.maxHp(z);
      if (z.ab) {
        g.fillStyle = 'rgba(30,25,20,.55)'; g.beginPath(); g.arc(h[0], h[1], DM.PLAZA_R ? DM.PLAZA_R[z.k] || .06 : .06, 0, 7); g.fill();
        g.save(); g.translate(h[0], h[1]); const k = Math.max(.002, 1 / s); g.scale(k, k); g.font = '28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🏚️', 0, 0); g.restore();
      } else if (z.hp < mx) hpBar(h[0], h[1] + (DM.PLAZA_R ? DM.PLAZA_R[z.k] || .08 : .08) + .012, .14, z.hp, mx);   // sotto la piazza
    });
    // ⚔️ gli assedi: il bordo della zona (rosso, tratteggiato)
    (G.sieges || []).forEach(S => {
      const c = DM.rsCity(G, S); if (!c) return;
      const r = DM.cityR(c, G) + DM.RS.zone;
      g.strokeStyle = 'rgba(200,30,30,.8)'; g.lineWidth = 4 / s; g.setLineDash([14 / s, 8 / s]); g.beginPath(); g.arc(c.x, c.y, r, 0, 7); g.stroke(); g.setLineDash([]);
    });
    // la tua truppa scelta nell'assedio: fin dove va (bianco) e fin dove spara (rosso)
    const su = V.selU && V.selU.u, sS = su && su.sg && DM.rsOfUnit(G, su);
    if (sS && su.o === G.p && DM.rsInside(G, sS, G.p) && G.units.includes(su)) {
      g.lineWidth = 3 / s;
      if (su.zm !== G.round && sS.mv[G.p] > 0) { g.strokeStyle = 'rgba(255,255,255,.95)'; g.fillStyle = 'rgba(255,255,255,.12)'; g.setLineDash([10 / s, 6 / s]); g.beginPath(); g.arc(su.x, su.y, DM.rsReach(G, su), 0, 7); g.fill(); g.stroke(); }
      if (su.zs !== G.round && sS.sh[G.p] > 0 && DM.TROOPS[su.t].dmg) { g.strokeStyle = 'rgba(230,40,40,.95)'; g.setLineDash([6 / s, 6 / s]); g.beginPath(); g.arc(su.x, su.y, DM.rsRange(G, su), 0, 7); g.stroke();
        const mr = (DM.TROOPS[su.t].minRange || 0) / DM.RS.K; if (mr) DM.drawDeadZone(g, su.x, su.y, { min: mr, max: DM.rsRange(G, su), only: true }, true, 2.5 / s); }   // il Lanciarazzi: dove non arriva
      g.setLineDash([]);
    }
    // ⚔️ le truppe: una pedina per truppa; gli eserciti in file, col cartello del numero
    const me = DM.viewer ? DM.viewer(G) : G.p, seen = new Set(), signs = [];
    const pr = Math.max(DM.ZOOM_PAWN, 6 / s), k = pr / .42;   // drawUnit disegna pedine di raggio 0,42: si rimpiccioliscono
    G.units.forEach(u => {
      if (u.carried || (DM.hiddenFrom && DM.hiddenFrom(G, u, me))) return;
      if (u.g) { if (seen.has(u.g)) return; seen.add(u.g); }
      if (!vis(u.x, u.y, u.g ? 1 : .2)) return;
      const F = DM.zoomArmy(G, u);
      F.pawns.forEach(p => {
        if (!vis(p.x, p.y, .05)) return;
        const v = Object.assign({}, p.u, { x: p.x, y: p.y, g: 0 });
        g.save(); g.translate(p.x, p.y); g.scale(k, k); g.translate(-p.x, -p.y);
        DM.drawUnit(g, G, v, 1000, true, { moved: p.u.o === G.p && (p.u.sg ? p.u.zm === G.round && p.u.zs === G.round : p.u.m), picked: (V.selU && V.selU.u === p.u) || !!(V.grp && V.grp.includes(p.u)) }); g.restore();
        const mx = p.u.mx || (DM.TROOPS[p.u.t] || {}).hp || p.u.hp, f = Math.max(0, p.u.hp / mx);
        if (f < 1) {   // ❤️ la barretta della vita (solo sui feriti): verde, gialla, rossa
          const bw = pr * 2.2, bh = Math.max(pr * .28, 3 / s), bx = p.x - bw / 2, by = p.y + pr * 1.25;
          g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(bx - bh * .25, by - bh * .25, bw + bh * .5, bh * 1.5);
          g.fillStyle = f > .6 ? '#43c35a' : f > .3 ? '#f2c230' : '#e2402f'; g.fillRect(bx, by, bw * f, bh);
        }
      });
      if (u.g) {   // il cartello sopra la fila più alta
        const top = F.pawns.reduce((a, p) => p.y < a.y ? p : a, F.pawns[0]);
        signs.push({ x: F.pawns.reduce((t, p) => t + p.x, 0) / F.pawns.length, y: top.y - pr * 2.2, t: '⚔️ Esercito ' + u.an + ' · ' + F.n, o: u.o });
      }
    });
    // il campo che stai mettendo: al centro dello schermo; il bordo verde (collegato), arancione (non collegato) o rosso (non si può)
    if (V.mode === 'place') {
      const a = ghostAngle(G), c = DM.fieldCheck(G, V.k, V.x, V.y, a), R = DM.FIELD[V.k];
      V.check = c; V.a = a;
      DM.drawField(g, { k: V.k, x: V.x, y: V.y, a, o: G.p, f: c.food ? c.food[0] : V.k === 'campo' ? 'grano' : 'mucche' }, true, true);
      if (DM.FIELD[V.k].city) { const s0 = G.sites.find(z => z.o === G.p && (z.k === 'cap' || z.k === 'citta') && Math.hypot(z.x - V.x, z.y - V.y) < DM.cityR(z, G) + .8); if (s0) border(g, DM.cityPoly(G, s0), 'rgba(70,210,100,.8)', s);   // dove si può: dentro la città
        if ((DM.CAMP_B || []).includes(V.k)) G.sites.filter(z => z.o === G.p && z.k === 'acc' && vis(z.x, z.y, .5)).forEach(z => border(g, DM.campPoly(z), 'rgba(70,210,100,.8)', s)); }   // ⛺ o intorno alle tende
      g.save(); g.translate(V.x, V.y); g.rotate(a); g.strokeStyle = c.err ? '#d9342b' : c.linked ? '#1f9a43' : '#e8860c'; g.lineWidth = 4 / s;
      g.strokeRect(-R.w / 2 - .01, -R.h / 2 - .01, R.w + .02, R.h + .02); g.restore();
    }
    // 🧱 il pezzo di mura che stai mettendo (si aggancia all'anello della tua città più vicina)
    if (V.mode === 'wall') {
      const sl = DM.wallSlotAt(G, V.x, V.y);
      V.slot = sl; V.check = sl ? (sl.w ? {} : { err: DM.cityWallError(G, sl.s, sl.i, sl.rg) }) : { err: 'Avvicinati al bordo di una tua città (la linea tratteggiata).' };
      G.sites.filter(z => z.o === G.p && (z.k === 'cap' || z.k === 'citta') && vis(z.x, z.y, 1.2)).forEach(z => {
        border(g, DM.cityPoly(G, z), 'rgba(70,210,100,.8)', s);
        (z.old || []).forEach(r => border(g, r.p, 'rgba(240,200,120,.85)', s));   // gli anelli vecchi (le mura di prima)
      });
      if (sl) { const q = sl.q; g.lineCap = 'butt'; g.strokeStyle = sl.w ? '#f0c040' : V.check.err ? '#d9342b' : '#1f9a43'; g.lineWidth = .05; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.stroke(); }
    }
    // ↔️ l'edificio della città che stai spostando
    if (V.mode === 'move' && V.selF) {
      const f = V.selF, a = (f.a || 0) + (V.rot || 0), c = DM.fieldCheck(G, f.k, V.x, V.y, a, f);
      V.check = c; V.a = a;
      DM.drawField(g, Object.assign({}, f, { x: V.x, y: V.y, a }), true, true);
      const R = DM.FIELD[f.k]; g.save(); g.translate(V.x, V.y); g.rotate(a); g.strokeStyle = c.err ? '#d9342b' : '#1f9a43'; g.lineWidth = 4 / s;
      g.strokeRect(-R.w / 2 - .01, -R.h / 2 - .01, R.w + .02, R.h + .02); g.restore();
    }
    // 🏛️ il Municipio che stai spostando: la piazza nuova al centro dello schermo
    if (V.mode === 'hall' && V.selM) {
      const sm = V.selM, c = DM.hallCheck(G, sm, V.x, V.y), P = DM.PLAZA_R[sm.k];
      V.check = c;
      g.save(); g.globalAlpha = .8;
      g.fillStyle = '#ddd0ad'; g.beginPath(); g.arc(V.x, V.y, P, 0, 7); g.fill();
      hall(g, sm.k, V.x, V.y, col(sm.o)); g.restore();
      g.strokeStyle = c.err ? '#d9342b' : '#1f9a43'; g.lineWidth = 4 / s; g.beginPath(); g.arc(V.x, V.y, P + .01, 0, 7); g.stroke();
      border(g, DM.cityPoly(G, sm), 'rgba(70,210,100,.8)', s);
    }
    // 🔷 la forma nuova della città (dalla lista o disegnata)
    if ((V.mode === 'shape' || V.mode === 'drawok') && V.selM) {
      const sm = V.selM;
      border(g, DM.cityPoly(G, sm), 'rgba(255,255,255,.7)', s);
      const P = V.mode === 'shape' ? DM.shapeOutline(G, sm, V.shp).pts : V.drawn && V.drawn.pts;
      if (P) {
        const bad = V.mode === 'shape' ? !!(V.check && V.check.err) : !!(V.drawn.err || V.drawn.pct > DM.SHAPE.tol * 100);
        g.fillStyle = bad ? 'rgba(217,52,43,.12)' : 'rgba(70,210,100,.14)'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill();
        g.strokeStyle = bad ? '#d9342b' : '#1f9a43'; g.lineWidth = 4 / s; g.stroke();
      }
    }
    if (V.mode === 'draw' && V.selM) {   // ✏️ mentre disegni
      border(g, DM.cityPoly(G, V.selM), 'rgba(255,255,255,.7)', s);
      const P = V.path || [];
      if (P.length > 1) { g.strokeStyle = '#1b5fd1'; g.lineWidth = 4 / s; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
    }
    // i nomi delle città
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.9)'; g.fillStyle = '#3b2a1a';
    G.sites.filter(st => (st.k === 'cap' || st.k === 'citta') && vis(st.x, st.y, .6)).forEach(st => {
      const n = st.name || (G.story && G.story.nm && G.story.nm[st.id]) || (st.k === 'cap' ? 'Capitale di ' + G.names[st.o] : DM.nameOf(st.k)), yb = G.regni && DM.cityBottom ? DM.cityBottom(G, st) + .03 : st.y + (st.k === 'cap' ? .46 : .34) * (1 + .25 * (st.amp || 0));
      const x = (st.x - x0) * s, y = (yb + .05 - y0) * s;
      g.strokeText(n, x, y); g.fillText(n, x, y);
      const I = DM.foodInfo && DM.foodInfo(G, st);   // 🍞 gli abitanti e, sulle tue città, la scorta
      if (I) {
        const own = st.o === me, t = '👥 ' + DM.fmtN(I.pop) + (own ? ' · 🌾 ' + (I.giri > 24 ? '24+' : I.giri) + ' giri' : '');
        g.font = 'bold 13px sans-serif'; g.strokeText(t, x, y + 18); g.fillStyle = own ? I.col : '#3b2a1a'; g.fillText(t, x, y + 18);
        g.fillStyle = '#3b2a1a'; g.font = 'bold 15px sans-serif';
      }
      const sg = DM.lgSign && DM.lgSign(G, st);   // 🗣️ il cartello con le lettere del popolo (js/lingue.js)
      if (sg) writeSign(g, sg, x, y + (I ? 30 : 12));
    });
    g.font = 'bold 12px sans-serif';   // ⚔️ i cartelli degli eserciti
    signs.forEach(c => {
      const x = (c.x - x0) * s, y = (c.y - y0) * s, w = g.measureText(c.t).width + 12;
      g.fillStyle = col(c.o); g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - 10, w, 20, 6); else g.rect(x - w / 2, y - 10, w, 20); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.fillText(c.t, x, y + 1);
    });
    const t = $('zvt'); if (t) t.textContent = '🔍 Da vicino · ' + Math.round(s / DM.ZOOM_CM) + ' volte';
    bar(G);
    zoomBubble(G);
  }
  DM.zoomDraw = draw;
  // il confine di una città, tratteggiato
  function border(g, P, col, s) {
    if (!P) return;
    g.strokeStyle = col; g.lineWidth = 3 / s; g.setLineDash([10 / s, 6 / s]); g.beginPath();
    P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); g.setLineDash([]);
  }
  function zone(g, G, cv, dpr, s, x0, y0) {
    const o = V.zcv || (V.zcv = document.createElement('canvas'));
    if (o.width !== cv.width || o.height !== cv.height) { o.width = cv.width; o.height = cv.height; }
    const h = o.getContext('2d'), Z = DM.fieldZone(G, G.p), L = DM.FIELD_LINK;
    h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'source-over'; h.clearRect(0, 0, o.width, o.height);
    h.setTransform(dpr * s, 0, 0, dpr * s, -x0 * s * dpr, -y0 * s * dpr);
    h.fillStyle = h.strokeStyle = '#000'; h.lineCap = 'round'; h.lineWidth = 2 * L;
    Z.segs.forEach(q => { h.beginPath(); h.moveTo(q[0], q[1]); h.lineTo(q[2], q[3]); h.stroke(); });
    Z.sites.forEach(([x, y, r]) => { h.beginPath(); h.arc(x, y, r + L, 0, 7); h.fill(); });
    h.lineJoin = 'round'; h.lineWidth = 2 * (L + Z.edge);
    Z.polys.forEach(P => { h.beginPath(); P.forEach((p, i) => i ? h.lineTo(p[0], p[1]) : h.moveTo(p[0], p[1])); h.closePath(); h.fill(); h.stroke(); });   // la città: il suo confine vero, più 0,3 cm
    h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = 'rgba(70,210,100,.24)'; h.fillRect(0, 0, o.width, o.height);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(o, 0, 0); g.restore();
  }

  // ---- 🌾 Costruisci (👑 Regni): Campi e Allevamenti ----
  // V.mode: '' (si guarda), 'pick' (scegli cosa), 'place' (il campo fantasma al centro); V.selF: il campo toccato
  // una parola con le lettere inventate, su un cartello di legno chiaro; y = il bordo in alto
  const P2 = new Map();
  function writeSign(g, Z, x, y) {
    const A = DM.lgLetters(Z.L), F = Z.f.split(''), w = F.reduce((t, c) => t + (c === ' ' ? 7 : A[c] ? 12.5 : 0), 0) - 2.5;
    g.save(); g.fillStyle = '#f1dfb4'; g.strokeStyle = '#7a5530'; g.lineWidth = 1.5;
    g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2 - 7, y, w + 14, 25, 5); else g.rect(x - w / 2 - 7, y, w + 14, 25); g.fill(); g.stroke();
    g.strokeStyle = '#3b2a1a'; g.lineWidth = 1.6; g.lineCap = g.lineJoin = 'round'; g.translate(x - w / 2, y + 5.5);
    F.forEach(c => {
      if (c === ' ') { g.translate(7, 0); return; }
      const L = A[c]; if (!L) return;
      if (!P2.has(L.d)) { if (P2.size > 400) P2.clear(); P2.set(L.d, new Path2D(L.d)); }
      g.save(); if (L.mir) { g.translate(10, 0); g.scale(-1, 1); } g.stroke(P2.get(L.d)); g.restore(); g.translate(12.5, 0);
    });
    g.restore();
  }
  const canAct = G => !!(G && G.regni && G.phase === 'play' && !G.winner && !G.bat && (!DM.viewer || DM.viewer(G) === G.p) && !(G.bots && G.bots[G.p]));
  const ghostAngle = G => (V.auto ? DM.fieldAngle(G, V.x, V.y) : 0) + (V.rot || 0);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function bar(G) {
    const b = $('zvb'), m = $('zvm');
    if (!b) return;
    if (!canAct(G) && V.mode) { V.mode = ''; }
    let html = '', msg = V.msg || '';
    if (V.mode === 'pick') {
      html = `<button type="button" data-z="k" data-arg="campo">🌾 Campo<small>${DM.fmtN(DM.FIELD.campo.m)} soldi</small></button>` +
        `<button type="button" data-z="k" data-arg="all">🐄 Allevamento<small>${DM.fmtN(DM.FIELD.all.m)} soldi</small></button>` +
        (DM.FIELD.reti ? `<button type="button" data-z="k" data-arg="reti">🎣 Reti da pesca<small>${DM.fmtN(DM.FIELD.reti.m)} soldi</small></button>` : '') +
        (DM.CITY_B || []).map(k => `<button type="button" data-z="k" data-arg="${k}">${DM.FIELD[k].ico} ${DM.FIELD[k].name}<small>${DM.fmtN(DM.FIELD[k].m)} soldi · ${DM.FIELD[k].max ? 'max ' + DM.FIELD[k].max : 'senza limite'}</small></button>`).join('') +
        (DM.CWALL ? `<button type="button" data-z="wall">🧱 Mura<small>${DM.fmtN(DM.CWALL.m)} a pezzo</small></button>` : '') +
        '<button type="button" data-z="off">✖</button>';
      if (!msg) msg = 'Che cosa costruisci? Campi e Allevamenti dove vuoi nel tuo territorio, anche in città (quello che si coltiva dipende dal terreno); le Reti in acqua davanti alla tua costa; gli edifici della città dentro la città («max» è quanti ne stanno in una città; Dispensa e Caserma anche intorno alle tende di un Accampamento, una per tipo); le Mura sul bordo della città.';
    } else if (V.mode === 'place') {
      html = '<button type="button" data-z="rot" aria-label="Gira">↻</button><button type="button" class="go" data-z="put">✅ Metti qui</button><button type="button" data-z="off">✖ Basta</button>';
      const c = V.check || {};
      if (!V.msg) msg = c.err ? '🟥 ' + c.err : (c.linked ? '🟩 ' : '🟧 ') + c.food[1] + ' ' + DM.fieldLabel(V.k, c.food[0]) + (DM.FIELD[V.k].city ? ': ' + DM.FIELD[V.k].what + '.' : c.linked ? ': collegato.' : ': non collegato, il cibo resterà qui finché non arriva una strada o un Carro.') + (V.k === 'reti' && !c.err && DM.fishYield ? ' ' + (DM.SEA_NAME[DM.seaKind(G, V.x, V.y)] || '💧 Fiume o lago') + ': ' + DM.fmtT(DM.fishYield(G, { x: V.x, y: V.y }, DM.seasonNow(G))) + ' a giro.' : '');
    } else if (V.mode === 'wall') {
      const sl = V.slot, c = V.check || {}, miss = sl ? DM.ringMissing(G, sl.s, sl.rg).length : 0, old = sl && sl.rg !== (sl.s.rg || 0);
      const sw = sl && sl.w, tr = sw && !sw.gate && !sw.tower;
      html = (sw ? (tr ? `<button type="button" data-z="wgate">🚪 Porta<small>gratis</small></button><button type="button" data-z="wtower">🗼 Torre<small>${DM.fmtN(DM.CWALL.towerM)} soldi</small></button>` : sw.gate ? '<button type="button" data-z="wplain">🧱 Muro<small>gratis</small></button>' : '') + '<button type="button" data-z="wraze">🔨 Abbatti<small>gratis</small></button>' : '<button type="button" class="go" data-z="wput">✅ Metti qui</button>') + (sl && miss ? `<button type="button" data-z="wring">⭕ Chiudi l’anello${old ? ' vecchio' : ''}<small>${miss} pezzi · ${DM.fmtN(DM.ringCost(G, sl.s, sl.rg))} soldi</small></button>` : '') + '<button type="button" data-z="off">✖ Basta</button>';
      if (!V.msg) msg = sw ? (sw.gate ? '🚪 Porta' : sw.tower ? '🗼 Torre' : '🧱 Pezzo di mura') + (old ? ' delle mura vecchie' : '') + ': vita ' + DM.fmtN(sw.hp) + ' su ' + DM.fmtN(sw.mx || DM.CWALL.hp) + '.' + (tr ? ' Può diventare una Porta (gratis, ' + DM.fmtN(DM.CWALL.gateHp) + ' di vita: di qui passano le tue truppe) o una Torre (' + DM.fmtN(DM.CWALL.towerM) + ' soldi, ' + DM.fmtN(DM.CWALL.towerHp) + ' di vita: nell’assedio ci sale una truppa e tira il doppio più lontano).' : sw.gate ? ' Di qui passano le tue truppe e quelle degli alleati.' : ' Nell’assedio ci sale una tua truppa e tira il doppio più lontano.') + ' Abbatterlo è gratis.' : c.err ? '🟥 ' + c.err : '🟩 ' + (sl ? 'Pezzo di mura' + (old ? ' (sulle mura vecchie, la linea gialla)' : '') + ': ' + DM.fmtN(DM.CWALL.hp) + ' di vita, ' + DM.fmtN(DM.CWALL.m) + ' soldi. Ferma tutti, anche le tue truppe: si passa dalle Porte. Chiuso l’anello, una Porta arriva da sola; poi tocca un pezzo per farne una Porta o una Torre.' : '');
    } else if (V.mode === 'move' && V.selF) {
      html = '<button type="button" data-z="rot" aria-label="Gira">↻</button><button type="button" class="go" data-z="mput">✅ Mettilo qui</button><button type="button" data-z="off">✖ Basta</button>';
      const c = V.check || {};
      if (!V.msg) msg = c.err ? '🟥 ' + c.err : '🟩 ' + DM.FIELD[V.selF.k].name + ' va qui (spostarlo è gratis).';
    } else if (V.mode === 'shape' && V.selM) {
      const sm = V.selM, c = V.check || {}, cost = DM.shapeCost(sm);
      html = DM.SHAPE_KEYS.map(k => `<button type="button" data-z="shp" data-arg="${k}"${V.shp.n === k ? ' class="go"' : ''}>${DM.SHAPES[k].ico} ${DM.SHAPES[k].name}</button>`).join('') +
        '<button type="button" data-z="draw">✏️ Disegna</button><button type="button" data-z="shrot" aria-label="Gira">↻</button><button type="button" class="go" data-z="shput">✅ Va bene</button><button type="button" data-z="off">✖</button>';
      if (!V.msg) msg = c.err ? '🟥 ' + c.err : '🔷 ' + DM.SHAPES[V.shp.n].name + ': lo stesso spazio di adesso (sul mare conta solo la terra). ↻ la gira. ' + (cost ? 'Cambiare forma costa ' + DM.fmtN(cost) + ' soldi.' : 'La prima volta è gratis, poi ' + DM.fmtN(DM.SHAPE.cost) + ' soldi.') + ' Le mura che hai restano dove sono.';
    } else if (V.mode === 'draw' && V.selM) {
      html = '<button type="button" data-z="shape">↩️ Indietro</button><button type="button" data-z="off">✖</button>';
      const pc = V.path && V.path.length > 2 ? DM.drawPct(DM.game, V.selM, V.path) : 0;
      msg = V.msg || (pc ? '✏️ Stai prendendo il ' + pc + '% dello spazio (fino al ' + Math.round(DM.SHAPE.tol * 100) + '% va bene).' : '✏️ Disegna col dito il confine nuovo, tutto intorno alla piazza, senza staccare il dito. Le righe tremolanti si raddrizzano da sole, le curve restano curve; al massimo ' + DM.SHAPE.sides + ' lati.');
    } else if (V.mode === 'drawok' && V.selM && V.drawn) {
      const r = V.drawn, big = !r.err && r.pct > DM.SHAPE.tol * 100, cost = DM.shapeCost(V.selM);
      html = (r.err ? '' : big ? '<button type="button" class="go" data-z="dshrink">📏 Rimpicciolisci</button>' : `<button type="button" class="go" data-z="dput">✅ ${r.pct < 100 ? 'Sì, tienila' : 'Va bene'}<small>${cost ? DM.fmtN(cost) + ' soldi' : 'gratis'}</small></button>`) + '<button type="button" data-z="draw">✏️ Ridisegna</button><button type="button" data-z="off">✖</button>';
      const what = r.snap ? 'È un ' + DM.SHAPES[r.snap].name.toLowerCase() + '. ' : r.sides + (r.sides === 1 ? ' lato. ' : ' lati. ');
      if (!V.msg) msg = r.err ? '🟥 ' + r.err : big ? '🟧 ' + what + 'Usi il ' + r.pct + '%: il massimo è il ' + Math.round(DM.SHAPE.tol * 100) + '%. La rimpicciolisco (stessa forma)?' : r.pct < 100 ? '🟨 ' + what + 'Usi il ' + r.pct + '%: ti avanza ancora il ' + (100 - r.pct) + '% (non si perde). La vuoi tenere così?' : '🟩 ' + what + 'Usi il ' + r.pct + '% dello spazio.';
    } else if (V.mode === 'hall' && V.selM) {
      html = '<button type="button" class="go" data-z="hallput">✅ Mettilo qui</button><button type="button" data-z="off">✖ Basta</button>';
      const c = V.check || {};
      if (!V.msg) msg = c.err ? '🟥 ' + c.err : '🟩 La piazza va qui' + (c.cost ? ' (' + DM.fmtN(c.cost) + ' soldi).' : ' (gratis: è la prima volta).');
    } else if (V.selM && G.sites.includes(V.selM) && V.selM.ab) {   // 🏚️ la città abbandonata
      const sm = V.selM, mine = sm.o === G.p && canAct(G), H = DM.HALL_NEW;
      html = (mine ? `<button type="button" class="go" data-z="hallnew">🏛️ Municipio nuovo<small>${DM.fmtN(H.m)} + argento ${H.r[0].argento} e ferro ${H.r[0].ferro}</small></button>` : '') + '<button type="button" data-z="desel">✖</button>';
      if (!msg) msg = '🏚️ ' + DM.rsName(G, sm) + ' è abbandonata: il suo Municipio è distrutto. Non produce niente finché non si compra un Municipio nuovo (' + DM.fmtN(H.m) + ' soldi più argento ' + H.r[0].argento + ' e ferro ' + H.r[0].ferro + ', oppure platino ' + H.r[1].platino + ' e ferro ' + H.r[1].ferro + ').';
    } else if (V.selR && (G.ruins || []).includes(V.selR)) {   // 🏚️ una rovina
      const r = V.selR, c = r.c !== undefined && DM.siteById(G, r.c), mine = (c ? c.o : r.o) === G.p && canAct(G), F = DM.FIELD[r.k];
      html = (mine ? `<button type="button" class="go" data-z="rebuild">🔨 Ricostruisci<small>${DM.fmtN(DM.ruinCost(r))} soldi</small></button><button type="button" data-z="rclear">🧹 Togli<small>gratis</small></button>` : '') + '<button type="button" data-z="desel">✖</button>';
      if (!msg) msg = '🏚️ Rovina: ' + (F.fem ? 'era una ' : 'era un ') + F.name + ' di ' + G.names[c ? c.o : r.o] + '. Non funziona finché non si ricostruisce (metà prezzo).';
    } else if (V.selM && G.sites.includes(V.selM)) {
      const sm = V.selM, mine = sm.o === G.p && canAct(G), cost = DM.hallCost(sm);
      const mk = mine && DM.cityHas(G, sm, 'mercato'), most = mk ? DM.sellMost(G, sm) : 0, I = DM.foodInfo ? DM.foodInfo(G, sm) : null;
      html = (mine ? `<button type="button" data-z="hall">↔️ Sposta<small>${cost ? DM.fmtN(cost) + ' soldi' : 'gratis'}</small></button>` : '') +
        (mine && DM.amplia ? `<button type="button" data-z="amp">📐 Amplia<small>${DM.fmtN(DM.ampCost(G, sm)[0].m)} + materiali</small></button>` : '') +
        (mine && DM.setShape ? `<button type="button" data-z="shape">🔷 Forma<small>${DM.shapeCost(sm) ? DM.fmtN(DM.shapeCost(sm)) + ' soldi' : 'gratis'}</small></button>` : '') +
        (mk ? `<button type="button" data-z="sell" data-arg="10">🧺 Vendi 10 t<small>${DM.fmtN(Math.round(10 * (DM.foodPrice ? DM.foodPrice(G, sm) : DM.FOOD.sell)))} soldi</small></button><button type="button" data-z="sell" data-arg="resto">🧺 Vendi il resto<small>${DM.fmtT(most)} · tiene 3 giri</small></button>` : '') +
        '<button type="button" data-z="desel">✖</button>';
      if (!msg) msg = '🏛️ ' + DM.hallName(sm) + ' di ' + G.names[sm.o] + ': qui c’è la piazza della città.' + (I && mine ? ' 👥 ' + DM.fmtN(I.pop) + ' abitanti su ' + DM.fmtN(I.lim) + (I.full ? ' (piena: servono Quartieri)' : '') + '.' : '') + (mine && DM.cityWalled && DM.cityWalled(G, sm) ? ' 🏰 Murata.' : '') + (mine ? ' Se lo sposti, la piazza e le vie lo seguono.' : '');
    } else if (V.selF) {
      const f = V.selF, mine = f.o === G.p && canAct(G);
      html = (mine && DM.FIELD[f.k].city ? '<button type="button" data-z="move">↔️ Sposta<small>gratis</small></button>' : '') + (mine ? '<button type="button" data-z="del">🗑️ Togli</button>' : '') + '<button type="button" data-z="desel">✖</button>';
      if (!msg && DM.FIELD[f.k].city) msg = DM.FIELD[f.k].ico + ' ' + DM.FIELD[f.k].name + ' di ' + G.names[f.o] + ': ' + DM.FIELD[f.k].what + '.';
      if (!msg) msg = DM.fieldLabel(f.k, f.f) + ' di ' + G.names[f.o] + (DM.fieldLinked(G, f) ? ' · collegato' : ' · non collegato' + (f.o === G.p && DM.fieldHold ? ' · dentro ' + DM.fmtT(f.st || 0) + ' di ' + DM.fmtT(DM.fieldHold(G, f)) + ((f.st || 0) >= DM.fieldHold(G, f) ? ' (pieno: il resto si perde)' : '') : ''));
    } else if (canAct(G) && siegeHere(G)) {   // ⚔️ l'assedio
      const S = siegeHere(G), c = DM.rsCity(G, S), inn = DM.rsInside(G, S, G.p), e = inn ? '' : DM.rsEnterError(G, S);
      const who = G.p === S.att ? 'Assedi ' : G.p === S.def ? 'Difendi ' : 'Sei nell’assedio di ', where = DM.rsName(G, c);
      if (inn && V.grp) {   // 👥 il gruppo
        const g = V.grp, ready = g.some(u => u.zs !== G.round && DM.TROOPS[u.t].dmg > 0);
        html = '<button type="button" data-z="gnear">➕ Quelle vicine</button><button type="button" data-z="gsame">➕ Stesso tipo</button>' +
          `<button type="button" data-z="gshoot"${V.gshoot ? '' : ready ? ' class="go"' : ''}>${V.gshoot ? '✕ Annulla sparo' : '🎯 Sparano tutte'}</button><button type="button" data-z="gend">✕ Deseleziona</button>`;
        if (!msg) msg = '👥 Gruppo: ' + g.length + (g.length === 1 ? ' truppa' : ' truppe') + ' (' + DM.composition(g) + ') · 🦶 ' + S.mv[G.p] + ' · 🎯 ' + S.sh[G.p] + '. ' + (V.gshoot ? 'Tocca il bersaglio nemico: sparano tutte quelle che ci arrivano (ognuna conta uno sparo).' : 'Tocca dove andare: tutto il gruppo ci va tenendo la formazione (ognuna conta una mossa). Tocca una tua truppa per aggiungerla o toglierla.');
      } else if (inn && V.zshoot) html = '<button type="button" data-z="zsoff">✕ Annulla sparo</button>';
      else html = (inn ? '' : `<button type="button" class="go" data-z="sgin">⚔️ Entra nell’assedio<small>1 mossa</small></button>`) + (G.p !== S.def && DM.rsSide(G, S, G.p) ? '<button type="button" data-z="sgout">🏳️ Ritirati</button>' : '') + '<button type="button" data-z="build">🌾 Costruisci</button>';
      if (V.zshoot && !msg) msg = '🎯 Tocca il bersaglio: ' + TGT + ' (dentro il cerchio rosso).';
      const pz = S.pz && S.pz[G.p] ? ' 🔔 Tieni la piazza: se è ancora tua all’inizio del prossimo turno, la città è tua.' : G.p !== S.def && DM.rsPlazaHold(G, S, G.p) ? ' 🔔 Sei nella piazza: tienila fino all’inizio del tuo turno per 2 volte di fila.' : '';
      if (!msg) msg = inn ? '⚔️ ' + who + where + ' · 🦶 ' + S.mv[G.p] + ' mosse · 🎯 ' + S.sh[G.p] + ' spari. Tocca una tua truppa.' + pz : '⚔️ ' + who + where + '. ' + (e ? '🟥 ' + e : 'Entrare costa 1 mossa della mappa grande: dentro hai ' + DM.RS.mv + ' mosse e ' + DM.RS.sh + ' spari.');
    } else if (canAct(G)) html = '<button type="button" class="go" data-z="build">🌾 Costruisci</button>';
    if (b.dataset.k !== html) { b.dataset.k = html; b.innerHTML = html; b.hidden = !html; }
    if (m) { m.hidden = !msg; if (m.textContent !== msg) m.innerHTML = esc(msg); }
  }
  // 🧪 👑 toccando il mare di Regni: che mare è (e le chiazze vicine)
  function seaMsg(G, x, y) {
    const sp = (DM.seaSpots ? DM.seaSpots(G, V.me) : []).find(p => Math.hypot(p.x - x, p.y - y) < .4);
    if (sp) return sp.t === 'c' ? '🦪 Infiltrazione fredda: qui vivono cozze e molluschi. Sopra ci va la Stazione di pesca (10 t di cozze a giro).' : '🌋 Sorgente idrotermale (la vedi solo tu): sopra ci va la Miniera sottomarina (rame, argento e oro).';
    if (DM.isCliff(G, x, y)) return '🪨 Scogliera: qui non si fa il Porto; le navi troppo vicine si rovinano.';
    return DM.seaText(G, x, y);
  }
  const ZACT = {
    umove: () => { const u = V.selU && V.selU.u; V.msg = !u ? '' : u.zm !== DM.game.round ? '🦶 Tocca sulla mappa dove andare (dentro il cerchio bianco).' : 'Questa truppa si è già mossa: potrà muoversi al prossimo turno.'; },
    ushoot: () => { const u = V.selU && V.selU.u; if (!u) return; if (u.zs === DM.game.round) { V.msg = 'Questa truppa ha già sparato in questo turno.'; return; } V.zshoot = true; V.msg = ''; },
    zsoff: () => { V.zshoot = false; V.msg = 'Sparo annullato.'; },
    uclimb: () => { const G = DM.game, u = V.selU && V.selU.u; if (!u) return; said(DM.rsClimb(G, u)); V.selU = G.units.includes(u) ? { u, x: u.x, y: u.y } : null; },
    ugroup: () => { const u = V.selU && V.selU.u; if (!u) return; V.grp = [u]; V.gshoot = false; V.selU = null; V.zshoot = false; V.msg = '👥 Gruppo: tocca le altre tue truppe da aggiungere (o usa «➕ Quelle vicine»), poi tocca dove andare.'; },
    gnear: () => { if (!V.grp) return; const n = V.grp.length; V.grp = DM.rsGroupGrow(DM.game, V.grp, false); V.msg = V.grp.length > n ? 'Aggiunte ' + (V.grp.length - n) + ' truppe vicine. Premi ancora per allargare il gruppo.' : 'Nessuna tua truppa vicina a quelle del gruppo.'; },
    gsame: () => { if (!V.grp) return; const n = V.grp.length; V.grp = DM.rsGroupGrow(DM.game, V.grp, true); V.msg = V.grp.length > n ? 'Aggiunte ' + (V.grp.length - n) + ' truppe dello stesso tipo.' : 'Nessuna truppa dello stesso tipo lì vicino.'; },
    gshoot: () => { if (!V.grp) return; if (V.gshoot) { V.gshoot = false; V.msg = 'Sparo annullato.'; return; } V.gshoot = true; V.msg = ''; },
    gend: () => { V.grp = null; V.gshoot = false; V.msg = 'Gruppo sciolto.'; },
    sgin: () => { const G = DM.game, r = DM.rsEnter(G, siegeHere(G)); V.msg = r.err ? '🟥 ' + r.err : r.msg; if (!r.err && DM.redraw) DM.redraw(); },
    build: () => { V.mode = 'pick'; V.selF = null; V.selM = null; V.selU = null; V.msg = ''; },
    k: k => { V.k = k; V.mode = 'place'; V.rot = 0; V.auto = true; V.msg = ''; },
    rot: () => { V.rot = ((V.rot || 0) + Math.PI / 6) % Math.PI; V.msg = ''; },
    put: () => {
      const G = DM.game, r = DM.placeField(G, V.k, V.x, V.y, ghostAngle(G));
      V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg;
      if (!r.err) { if (DM.Sfx) DM.Sfx.play('select'); if (DM.redraw) DM.redraw(); }
    },
    off: () => { V.mode = ''; V.msg = ''; },
    hall: () => { const h = DM.hallOf(V.selM); V.mode = 'hall'; V.x = h[0]; V.y = h[1]; V.msg = ''; },
    hallput: () => {
      const r = DM.moveHall(DM.game, V.selM, V.x, V.y);
      V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg;
      if (!r.err) { V.mode = ''; if (DM.Sfx) DM.Sfx.play('select'); if (DM.redraw) DM.redraw(); }
    },
    wall: () => { V.mode = 'wall'; V.msg = ''; },
    wput: () => {
      const G = DM.game, sl = V.slot;
      if (!sl) { V.msg = '🟥 Avvicinati al bordo di una tua città.'; return; }
      const r = DM.buildCityWall(G, sl.s, sl.i, sl.rg);
      V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg;
      if (!r.err) { if (DM.Sfx) DM.Sfx.play('select'); if (DM.redraw) DM.redraw(); }
    },
    wring: () => {
      const G = DM.game, sl = V.slot;
      if (!sl) return;
      const r = DM.buildCityRing(G, sl.s, sl.rg);
      V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg;
      if (!r.err) { if (DM.Sfx) DM.Sfx.play('select'); if (DM.redraw) DM.redraw(); }
    },
    move: () => { V.mode = 'move'; V.x = V.selF.x; V.y = V.selF.y; V.rot = 0; V.msg = ''; },
    mput: () => {
      const r = DM.moveField(DM.game, V.selF, V.x, V.y, V.a);
      V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg;
      if (!r.err) { V.mode = ''; if (DM.Sfx) DM.Sfx.play('select'); if (DM.redraw) DM.redraw(); }
    },
    shape: () => { const sm = V.selM, h = DM.hallOf(sm); V.mode = 'shape'; V.shp = JSON.parse(JSON.stringify(sm.shape && sm.shape.n !== 'disegno' ? sm.shape : { n: 'quadrato', a: 0 })); V.x = h[0]; V.y = h[1]; V.msg = ''; V.path = null; V.drawn = null; shapeCheck(); },
    shp: k => { V.shp = { n: k, a: V.shp && V.shp.n === k ? V.shp.a : 0 }; V.msg = ''; shapeCheck(); },
    shrot: () => { V.shp.a = +(((V.shp.a || 0) + Math.PI / 12) % (2 * Math.PI)).toFixed(4); V.msg = ''; shapeCheck(); },
    shput: () => { const r = DM.setShape(DM.game, V.selM, V.shp); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err) { V.mode = ''; if (DM.Sfx) DM.Sfx.play('select'); if (DM.redraw) DM.redraw(); } },
    draw: () => { V.mode = 'draw'; V.path = null; V.drawn = null; V.msg = ''; },
    dshrink: () => { V.drawn = DM.shrinkShape(DM.game, V.selM, V.drawn); V.msg = ''; },
    dput: () => { const G = DM.game, r = DM.setShape(G, V.selM, DM.drawnShape(G, V.selM, V.drawn)); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err) { V.mode = ''; V.drawn = null; if (DM.Sfx) DM.Sfx.play('select'); if (DM.redraw) DM.redraw(); } },
    wgate: () => { const G = DM.game, sl = V.slot; if (!sl || !sl.w) return; const r = DM.cityWallGate(G, sl.w); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err && DM.redraw) DM.redraw(); },
    wplain: () => { const G = DM.game, sl = V.slot; if (!sl || !sl.w) return; const r = DM.cityWallPlain(G, sl.w); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err && DM.redraw) DM.redraw(); },
    wtower: () => { const G = DM.game, sl = V.slot; if (!sl || !sl.w) return; const r = DM.cityWallTower(G, sl.w); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err && DM.redraw) DM.redraw(); },
    wraze: () => { const G = DM.game, sl = V.slot; if (!sl || !sl.w) return; const r = DM.razeCityWall(G, sl.w); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err && DM.redraw) DM.redraw(); },
    amp: () => { const r = DM.amplia(DM.game, V.selM); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err && DM.redraw) DM.redraw(); },
    sell: q => { const r = DM.sellFood(DM.game, V.selM, q); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err && DM.redraw) DM.redraw(); },
    del: () => { const G = DM.game; V.msg = DM.removeField(G, V.selF); V.selF = null; if (DM.redraw) DM.redraw(); },
    desel: () => { V.selF = null; V.selM = null; V.selU = null; V.selR = null; V.zshoot = false; V.msg = ''; },
    sgout: () => { const G = DM.game, r = DM.rsRetreat(G, siegeHere(G)); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; V.selU = null; V.grp = null; if (!r.err && DM.redraw) DM.redraw(); },
    hallnew: () => { const G = DM.game, r = DM.rebuildHall(G, V.selM); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err && DM.redraw) DM.redraw(); },
    rebuild: () => { const G = DM.game, r = DM.rebuildRuin(G, V.selR); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err) { V.selF = V.selR; V.selR = null; if (DM.redraw) DM.redraw(); } },
    rclear: () => { const G = DM.game, r = DM.clearRuin(G, V.selR); V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg; if (!r.err) { V.selR = null; if (DM.redraw) DM.redraw(); } }
  };
  function shapeCheck() { const G = DM.game; V.check = V.selM && G ? DM.shapeCheck(G, V.selM, V.shp) : {}; }
  DM.zoomAct = (k, arg) => { if (ZACT[k]) { ZACT[k](arg); draw(); } };
  // un tocco sulla mappa (senza trascinare): si sceglie un campo
  function tapAt(px, py) {
    const G = DM.game, cv = $('zc');
    if (!G || V.mode) return;
    const x = V.x + (px - cv.clientWidth / 2) / V.s, y = V.y + (py - cv.clientHeight / 2) / V.s;
    const me = DM.viewer ? DM.viewer(G) : G.p, S = canAct(G) && siegeHere(G);
    if (S && DM.rsInside(G, S, G.p) && siegeTap(G, S, x, y, me)) { draw(); return; }
    V.selU = DM.zoomPawnAt(G, x, y, me);   // ⚔️ una pedina: si dice chi è
    if (V.selU) { V.selF = null; V.selM = null; V.selR = null; V.msg = pawnMsg(G, V.selU); draw(); return; }
    V.selF = DM.fieldAt(G, x, y); V.selM = !V.selF && DM.hallAt ? DM.hallAt(G, x, y) : null;
    V.selR = !V.selF && !V.selM && DM.ruinAt ? DM.ruinAt(G, x, y) : null;
    V.msg = !V.selF && !V.selM && !V.selR && DM.seaText ? seaMsg(G, x, y) : ''; draw();
  }

  // ⚔️ nell'assedio si gioca come sulla mappa grande: tocchi una tua truppa e si apre il fumetto (🦶 Muovi, 🎯 Spara,
  // 👥 Gruppo, ✕ Lascia); con la truppa scelta, un tocco sulla mappa è dove va; con 🎯 Spara, il tocco è il bersaglio.
  // Col gruppo (come nella Battaglia) si toccano le tue truppe per aggiungerle o toglierle, e un tocco altrove è la meta di tutti.
  function said(r) {
    if (r.err === '') return;
    V.msg = r.err ? '🟥 ' + r.err : '✅ ' + r.msg;
    if (!r.err) { if (DM.Sfx) DM.Sfx.play(/^🎯/.test(r.msg) ? 'shot' : 'move'); if (DM.redraw) DM.redraw(); }
    else if (DM.Sfx) DM.Sfx.play('error');
  }
  // il bersaglio toccato: una truppa nemica, un pezzo di mura, un edificio della città (o un Campo) o il Municipio
  const target = function (G, p, x, y) {
    if (p) return p.u.o !== G.p ? { u: p.u } : null;
    const w = wallAt(G, x, y); if (w) return w.o !== G.p ? { w } : null;
    const f = DM.fieldAt(G, x, y); if (f) return f.o !== G.p ? { f } : null;
    const h = DM.hallAt ? DM.hallAt(G, x, y) : null; return h && h.o !== G.p && !h.ab ? { s: h } : null;
  };
  const TGT = 'una truppa nemica, le mura, un edificio o il Municipio';
  function siegeTap(G, S, x, y, me) {
    const p = DM.zoomPawnAt(G, x, y, me), mine = p && p.u.o === G.p && p.u.sg === S.id;
    if (V.grp) {
      V.grp = V.grp.filter(u => G.units.includes(u));
      if (V.gshoot) {
        const tg = target(G, p, x, y);
        if (!tg) { V.msg = '🎯 Tocca il bersaglio: ' + TGT + '.'; return true; }
        const r = DM.rsGroupShoot(G, V.grp, tg); V.gshoot = false; said({ msg: r.fired.length ? r.msg : '', err: r.fired.length ? undefined : r.msg }); return true;
      }
      if (mine) {
        const u = p.u;
        if (V.grp.includes(u)) { V.grp = V.grp.filter(v => v !== u); V.msg = DM.trName(u.t, u.o) + ' esce dal gruppo.'; if (!V.grp.length) V.grp = null; }
        else { V.grp.push(u); V.msg = DM.trName(u.t, u.o) + ' entra nel gruppo.'; }
        if (DM.Sfx) DM.Sfx.play('select'); return true;
      }
      if (p) { V.msg = 'È una truppa nemica: premi «🎯 Sparano tutte» e poi toccala.'; return true; }
      const r = DM.rsGroupMove(G, V.grp, x, y); said({ msg: r.moved.length ? r.msg : '', err: r.moved.length ? undefined : r.msg }); return true;
    }
    const sel = V.selU && V.selU.u.o === G.p && V.selU.u.sg === S.id && G.units.includes(V.selU.u) ? V.selU.u : null;
    if (V.zshoot && sel) {
      const tg = target(G, p, x, y);
      if (!tg) { V.msg = '🎯 Tocca il bersaglio: ' + TGT + ' (oppure ✕ per annullare).'; return true; }
      V.zshoot = false; said(DM.rsShoot(G, sel, tg));
      V.selU = G.units.includes(sel) ? { u: sel, x: sel.x, y: sel.y } : null; return true;
    }
    if (mine) { V.selF = null; V.selM = null; V.selU = p; V.zshoot = false; V.msg = ''; if (DM.Sfx) DM.Sfx.play('select'); return true; }
    if (sel && !p) { said(DM.rsMove(G, sel, x, y)); V.selU = { u: sel, x: sel.x, y: sel.y }; return true; }
    if (sel && p) { V.msg = pawnMsg(G, p) + ' · per colpirla: 🎯 Spara e poi toccala.'; return true; }
    return false;
  }
  // il fumetto della tua truppa nell'assedio (come sulla mappa grande): com'è e cosa può fare
  function zoomBubble(G) {
    const el = $('zbub'), cv = $('zc');
    if (!el) return;
    const u = V.selU && V.selU.u, S = u && DM.rsOfUnit(G, u);
    if (!u || !S || !G.units.includes(u) || V.grp || V.zshoot || V.mode || u.o !== G.p || !canAct(G) || !DM.rsInside(G, S, G.p)) { el.hidden = true; el.dataset.k = ''; return; }
    const t = DM.TROOPS[u.t], st = DM.stat(G, u), cm = n => String(Math.round(n * 10) / 10).replace('.', ','), K = DM.RS.K;
    const chip = (x, c) => `<span class="chip${c ? ' ' + c : ''}">${x}</span>`;
    const c = [chip('⚔️ danno ' + DM.fmtN(st[0])), chip('🎯 gittata ' + (t.minRange ? 'da ' + cm(t.minRange) + ' a ' : '') + cm(DM.rsRange(G, u) * K) + ' cm'), chip('🦶 ' + cm(DM.rsReach(G, u) * K) + ' cm qui (' + DM.BIOME_NAME[DM.bAt(G, u.x, u.y)] + ')')];
    c.push(u.zm !== G.round ? chip('1/1 mossa', 'gold') : chip('già mossa'));
    if (u.zs === G.round) c.push(chip('ha sparato'));
    if (u.tw) c.push(chip('🗼 sulla torre: gittata doppia', 'gold'));
    if (DM.gradeChip && DM.gradeChip(G, u)) c.push(chip(DM.gradeChip(G, u), u.gr ? 'grade gold' : 'grade'));
    const climb = !u.tw && DM.rsClimbError && !DM.rsClimbError(G, u);
    const canMove = u.zm !== G.round && S.mv[G.p] > 0, canShoot = u.zs !== G.round && S.sh[G.p] > 0 && t.dmg > 0;
    const a = (act, ico, label, cls) => `<button type="button" class="${cls || ''}" data-z="${act}"><b>${ico}</b>${label}</button>`;
    const html = `<div class="bt"><b style="color:${(DM.PLAYER_COLORS || [])[u.o]}">${DM.trName(u.t, u.o)}</b><small>❤ ${DM.fmtN(u.hp)}/${DM.fmtN(u.mx || t.hp)}</small></div><div class="bc bs">${c.join('')}</div>` +
      `<div class="ba">${a('umove', '🦶', 'Muovi', canMove ? 'go' : 'dim')}${t.dmg > 0 ? a('ushoot', '🎯', 'Spara', canShoot ? '' : 'dim') : ''}${climb ? a('uclimb', '🗼', 'Sali', 'go') : ''}${a('ugroup', '👥', 'Gruppo')}${a('desel', '✕', 'Lascia')}</div>` +
      (!canShoot && t.dmg > 0 ? `<div class="bw">Spara: ${u.zs === G.round ? 'ha già sparato in questo turno.' : 'spari finiti in questo assedio.'}</div>` : '');
    if (el.dataset.k !== html) { el.innerHTML = html; el.dataset.k = html; }
    el.hidden = false;
    const px = (u.x - V.x) * V.s + cv.clientWidth / 2, py = (u.y - V.y) * V.s + cv.clientHeight / 2, gap = Math.max(DM.ZOOM_PAWN * V.s, 8) + 10;
    const w = el.offsetWidth, h = el.offsetHeight, above = py - gap - h > 70;
    el.classList.toggle('below', !above);
    el.style.left = Math.max(8, Math.min(cv.clientWidth - w - 8, px - w / 2)) + 'px';
    el.style.top = (above ? py - gap - h : py + gap) + 'px';
    el.style.setProperty('--tip', Math.max(14, Math.min(w - 14, px - parseFloat(el.style.left))) + 'px');
  }

  // ⚔️ l'assedio dove stai guardando (uno tuo: attacchi o difendi), e il pezzo di mura toccato
  function siegeHere(G) {
    return (G.sieges || []).find(S => { const c = DM.rsCity(G, S); return c && DM.rsSide(G, S, G.p) && DM.rsEdge(G, c, V.x, V.y) <= DM.RS.zone; }) || null;
  }
  function wallAt(G, x, y) {
    let best = null, bd = Math.max(.03, 14 / V.s);
    (G.walls || []).forEach(w => { const d = DM.segD(x, y, w); if (d < bd) { bd = d; best = w; } });
    return best;
  }

  // ---- entrare e uscire (lo schermo si oscura un attimo) ----
  function fade(then) {
    const f = $('zfade');
    if (!f) { then(); return; }
    f.hidden = false; f.classList.remove('out'); void f.offsetWidth; f.classList.add('in');
    setTimeout(() => { then(); f.classList.remove('in'); f.classList.add('out'); setTimeout(() => { f.hidden = true; f.classList.remove('out'); }, 260); }, 240);
  }
  function viewCenter() {
    const G = DM.game, ui = DM.ui || {};
    const pick = ui.selB && G.sites.includes(ui.selB) ? ui.selB : ui.sel && G.units.includes(ui.sel) ? ui.sel : null;
    if (pick) return [pick.x, pick.y];
    const v = $('vp'), cv = $('c');
    if (!v || !cv || !ui.Z) return [DM.W / 2, DM.H / 2];
    return [(v.scrollLeft + v.clientWidth / 2 - cv.offsetLeft) / ui.Z, (v.scrollTop + v.clientHeight / 2 - cv.offsetTop) / ui.Z];
  }
  const clamp = () => { V.x = Math.max(0, Math.min(DM.W, V.x)); V.y = Math.max(0, Math.min(DM.H, V.y)); };
  DM.zoomOpen = function (x, y, s) {
    if (!DM.game) return;
    const c = x === undefined ? viewCenter() : [x, y];
    fade(() => {
      V.x = c[0]; V.y = c[1]; V.s = s || DM.ZOOM_K * DM.ZOOM_CM; V.mode = ''; V.selF = null; V.selU = null; V.grp = null; V.gshoot = false; V.zshoot = false; V.msg = ''; clamp();
      V.on = true; $('zv').hidden = false; draw();
      clearInterval(V.timer); V.timer = setInterval(() => { if (!DM.game || $('game').hidden) DM.zoomClose(true); else draw(); }, 700);   // i bot e gli altri giocano intanto
    });
  };
  DM.zoomClose = function (now) {
    if (!V.on) return;
    const end = () => {
      V.on = false; clearInterval(V.timer); $('zv').hidden = true;
      if (!now && DM.focusMap) DM.focusMap(V.x, V.y);   // si torna alla mappa nello stesso punto
    };
    if (now) end(); else fade(end);
  };
  // 👑 l'assedio di un bot: lo zoom si apre da solo sulla città, con il messaggio sotto (js/ui.js). Se è già aperto non si sposta
  DM.zoomWatch = function (x, y, msg) {
    if (!V.on) {
      // quanto basta per vedere la città e chi la assedia, tutti insieme
      const G = DM.game, r = (G.units || []).reduce((m, u) => { const d = u.sg ? Math.hypot(u.x - x, u.y - y) : 9; return d < 1.2 ? Math.max(m, d) : m; }, .5) + .08, v = $('vp');
      V.want = msg; DM.zoomOpen(x, y, Math.min(DM.ZOOM_K * DM.ZOOM_CM, Math.max(SMIN, Math.min(v ? v.clientWidth : 390, v ? v.clientHeight * .7 : 390) / 2 / r))); setTimeout(() => { if (V.on && V.want) { V.msg = V.want; V.want = ''; draw(); } }, 260); return true; }
    V.want = ''; V.msg = msg; draw(); return false;
  };
  // 🗓️ 👑 Regni: sulla mappa normale una velatura leggera della stagione (bianca d'inverno, dorata d'autunno)
  const SL = { key: '', c: null };
  const LAYER_A = { inv: { P: .45, M: .42, T: .4, L: .3, V: .25 }, aut: { P: .2, G: .1 }, est: { P: .08 } };
  const LAYER_C = { inv: [240, 245, 250], aut: [205, 145, 50], est: [225, 205, 95] };
  DM.seasonLayer = function (G) {
    const se = DM.seasonNow ? DM.seasonNow(G) : '';
    if (!LAYER_A[se]) return null;
    const key = se + '|' + (G.map && G.map.version) + '|' + DM.W + 'x' + DM.H + '|' + (G.map && G.map.seed);
    if (SL.key === key && SL.c) return SL.c;
    const R = 6, w = Math.round(DM.W * R), h = Math.round(DM.H * R), c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, A = LAYER_A[se], C = LAYER_C[se];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = A[DM.bAt(G, (x + .5) / R, (y + .5) / R)];
      if (!a) continue;
      const o = (y * w + x) * 4; d[o] = C[0]; d[o + 1] = C[1]; d[o + 2] = C[2]; d[o + 3] = Math.round(a * 255);
    }
    g.putImageData(im, 0, 0);
    SL.key = key; SL.c = c;
    return c;
  };
  DM.zoomState = () => ({ on: V.on, x: V.x, y: V.y, s: V.s, mode: V.mode || '', check: V.check || null });

  // ---- muoversi: trascinare, due dita, rotellina, + e − ----
  function zoomBy(f, px, py) {
    const cv = $('zc'), W = cv.clientWidth, H = cv.clientHeight;
    if (px === undefined) { px = W / 2; py = H / 2; }
    const mx = V.x + (px - W / 2) / V.s, my = V.y + (py - H / 2) / V.s;
    V.s = Math.max(SMIN, Math.min(SMAX, V.s * f));
    V.x = mx - (px - W / 2) / V.s; V.y = my - (py - H / 2) / V.s; clamp(); draw();
  }
  function setup() {
    const cv = $('zc');
    if (!cv) return;
    const pts = new Map();
    let last = null;
    let down = null;
    // ✏️ nel disegno della forma il dito disegna (non sposta la mappa)
    const world = e => { const r = cv.getBoundingClientRect(); return [+(V.x + (e.clientX - r.left - cv.clientWidth / 2) / V.s).toFixed(4), +(V.y + (e.clientY - r.top - cv.clientHeight / 2) / V.s).toFixed(4)]; };
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = null; down = pts.size === 1 ? [e.clientX, e.clientY, 0] : null;
      if (V.mode === 'draw' && pts.size === 1) { V.path = [world(e)]; V.pen = e.pointerId; V.msg = ''; draw(); } else V.pen = null;
    });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      if (V.mode === 'draw' && V.pen === e.pointerId && pts.size === 1) {
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        const q = world(e), l = V.path[V.path.length - 1];
        if (Math.hypot(q[0] - l[0], q[1] - l[1]) > .004) { V.path.push(q); draw(); }
        return;
      }
      const old = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (down) down[2] = Math.max(down[2], Math.hypot(e.clientX - down[0], e.clientY - down[1]));
      if (pts.size === 1) { V.x -= (e.clientX - old[0]) / V.s; V.y -= (e.clientY - old[1]) / V.s; if (V.mode === 'place') V.msg = ''; clamp(); draw(); return; }
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = cv.getBoundingClientRect();
      if (last) zoomBy(d / last, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
      last = d;
    });
    const up = e => {
      if (V.mode === 'draw' && V.pen === e.pointerId) {
        V.pen = null; pts.delete(e.pointerId); down = null;
        const G = DM.game;
        if (G && V.selM && V.path && V.path.length > 3) { V.drawn = DM.cleanShape(G, V.selM, V.path); V.mode = 'drawok'; V.msg = ''; }
        draw(); return;
      }
      if (e.type === 'pointerup' && down && down[2] < 8 && pts.size === 1) { const r = cv.getBoundingClientRect(); tapAt(e.clientX - r.left, e.clientY - r.top); }
      pts.delete(e.pointerId); last = null; down = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoomBy(Math.exp(-Math.max(-200, Math.min(200, e.deltaY)) / 300), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    $('zvi').onclick = () => zoomBy(1.4); $('zvo').onclick = () => zoomBy(1 / 1.4);
    $('zvx').onclick = () => DM.zoomClose();
    $('zr').onclick = () => DM.zoomOpen();
    const zb = $('zvb'); if (zb) zb.addEventListener('click', e => { const t = e.target.closest('[data-z]'); if (t) DM.zoomAct(t.dataset.z, t.dataset.arg); });
    const zu = $('zbub'); if (zu) zu.addEventListener('click', e => { const t = e.target.closest('[data-z]'); if (t) DM.zoomAct(t.dataset.z, t.dataset.arg); });
    window.addEventListener('resize', () => { if (V.on) draw(); });
  }
  // il bottone 🔍 c'è solo col 🧪 Laboratorio, nelle partite sulla mappa (non nelle Battaglie e negli Assedi)
  const show = () => { const b = $('zr'), G = DM.game; if (b) b.hidden = !(DM.Prefs && DM.Prefs.get('lab') && G && G.regni && !G.bat); };   // 🧪 lo zoom c'è solo in 👑 Regni
  const play0 = DM.playGame;
  if (play0) DM.playGame = function () { DM.zoomClose(true); const r = play0.apply(this, arguments); show(); return r; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})(globalThis.DM = globalThis.DM || {});
