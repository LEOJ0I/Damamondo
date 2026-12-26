// Damamondo – disegno della mappa sul canvas.
(function (DM) {
  'use strict';
  const { MR, TR } = DM;
  // i telefoni non reggono canvas troppo grandi (iPhone ~16 milioni di pixel); i computer (mouse) sì
  const MAX_PIXELS = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches ? 24e6 : 8e6;
  const cacheMap = { ver: -1, map: null, bio: null, plain: null }, cacheWx = { ver: -1, map: null, bio: null, plain: null };   // la mappa di sempre, e quella col tempo di adesso (DM.weatherMap, js/cardfx.js)

  const rgb = hex => { const v = parseInt(hex.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; };

  // Immagini di sfondo (con biomi / solo terra e acqua), ricalcolate solo se la mappa cambia.
  // Sono più fitte delle caselle dei biomi: i confini escono morbidi, senza scalini (le regole guardano sempre map.cells).
  // Il mare si scurisce verso il largo e ha le linee di riva, come le carte nautiche; Montagna e Alta montagna hanno
  // luce e ombra. Una per volta e solo quando serve: "solo terra e acqua" si vede di rado.
  const FINE = 3, FINE_BIG = 2;   // punti per casella (meno nelle mappe grandi degli scenari: la memoria dei telefoni è poca)
  // distanza (in caselle, fino a max) di ogni casella da quelle dell'altro tipo
  function farFrom(isIn, w, h, max) {
    const d = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) d[i] = isIn[i] ? max : 0;
    const D = Math.SQRT2;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (d[i]) {
      let m = d[i];
      if (x) m = Math.min(m, d[i - 1] + 1);
      if (y) { m = Math.min(m, d[i - w] + 1); if (x) m = Math.min(m, d[i - w - 1] + D); if (x < w - 1) m = Math.min(m, d[i - w + 1] + D); }
      d[i] = m;
    }
    for (let y = h - 1, i = w * h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, i--) if (d[i]) {
      let m = d[i];
      if (x < w - 1) m = Math.min(m, d[i + 1] + 1);
      if (y < h - 1) { m = Math.min(m, d[i + w] + 1); if (x < w - 1) m = Math.min(m, d[i + w + 1] + D); if (x) m = Math.min(m, d[i + w - 1] + D); }
      d[i] = m;
    }
    return d;
  }
  // kinds (se serve): qui finisce il bioma disegnato in ogni punto
  function paintBase(map, plain, kinds) {
    const w = (map.W || 60) * MR, h = (map.H || 42) * MR, C = map.cells, N = C.length, F = w * h > 3e5 ? FINE_BIG : FINE;
    const c = document.createElement('canvas'); c.width = w * F; c.height = h * F;
    const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), px = new Uint32Array(im.data.buffer);
    if (kinds) kinds.k = new Uint8Array(px.length);
    const pal = DM.BIOMES.split('').map(k => rgb(plain && !'SFI'.includes(k) ? '#d9d2b0' : (map.pal && map.pal[k]) || DM.BIOME_COLOR[k]));
    const wet = DM.BIOMES.split('').map(k => DM.WATER.includes(k)), S = DM.BIOMES.indexOf('S'), iM = DM.BIOMES.indexOf('M'), iA = DM.BIOMES.indexOf('A');
    const sea = new Uint8Array(N), land = new Uint8Array(N), hill = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const k = C[i]; sea[i] = k === S ? 1 : 0; land[i] = wet[k] ? 0 : 1; hill[i] = !plain && (k === iM || k === iA) ? 1 : 0; }
    const off = farFrom(sea, w, h, 60), shore = farFrom(land, w, h, 6), high = farFrom(hill, w, h, 14);
    // il rilievo: più si è lontani dal bordo della montagna più si è in alto, con le creste (un rumore sempre uguale per lo stesso punto)
    const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7 + (map.seed || 1) % 997) * 43758.5453; return n - Math.floor(n); };
    const nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
      return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t; };
    const ridge = (x, y) => 1 - Math.abs(nz(x, y) * 2 - 1);
    const rise = new Float32Array(N);
    for (let i = 0; i < N; i++) if (hill[i]) { const x = i % w, y = (i - x) / w; rise[i] = Math.min(high[i], 9) * .8 + (C[i] === iA ? 2.5 : 0) + 6 * ridge(x / 13, y / 13) + 2.2 * ridge(x / 5.5 + 40, y / 5.5); }
    // schiarisce (+) o scurisce (−) ogni casella
    const lift = new Float32Array(N), dark = new Float32Array(N).fill(1);
    for (let i = 0; i < N; i++) {
      if (sea[i]) {
        const d = off[i], ring = Math.max(0, 1 - Math.abs(d - 5.4) / 1.3) * 34 + Math.max(0, 1 - Math.abs(d - 10) / 1.3) * 20;   // le linee di riva
        lift[i] = Math.max(0, 1 - d / 3.4) * 40 + ring; dark[i] = 1 - Math.min(1, Math.max(0, d - 10) / 50) * .17;
      } else if (hill[i]) {
        const x = i % w, dx = (x < w - 1 ? rise[i + 1] : rise[i]) - (x ? rise[i - 1] : rise[i]), dy = (i + w < N ? rise[i + w] : rise[i]) - (i >= w ? rise[i - w] : rise[i]);
        lift[i] = Math.max(-26, Math.min(24, (dx + dy) * 7.5));   // la luce arriva da in alto a sinistra
      } else if (land[i] && shore[i] < 2) dark[i] = .84;   // la riva più scura: la costa si legge meglio
    }
    // colore di un bioma con la sua luce
    const put = (k, l, f) => { const q = pal[k], r = q[0] * f + l, v = q[1] * f + l, u = q[2] * f + l;
      return 0xff000000 | (u < 0 ? 0 : u > 255 ? 255 : u) << 16 | (v < 0 ? 0 : v > 255 ? 255 : v) << 8 | (r < 0 ? 0 : r > 255 ? 255 : r); };
    // il peso delle caselle intorno (5 × 5), per ognuno dei punti in cui si divide una casella
    const W5 = [];
    for (let sy = 0; sy < F; sy++) for (let sx = 0; sx < F; sx++) {
      const fx = (sx + .5) / F - .5, fy = (sy + .5) / F - .5, t = [];
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) t.push(Math.exp(-((a - fx) ** 2 + (b - fy) ** 2) * .85));
      W5.push(t);
    }
    const votes = new Float32Array(DM.BIOMES.length), near = new Int32Array(25), W1 = c.width;
    const at2 = (x, y) => (y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const k = C[i], at = y * F * W1 + x * F; let same = true;
      if (x > 1 && y > 1 && x < w - 2 && y < h - 2) {
        for (let b = -2; b <= 2 && same; b++) { const j = i + b * w; if (C[j - 2] !== k || C[j - 1] !== k || C[j] !== k || C[j + 1] !== k || C[j + 2] !== k) same = false; }
      } else for (let b = -2; b <= 2 && same; b++) for (let a = -2; a <= 2; a++) if (C[at2(x + a, y + b)] !== k) { same = false; break; }
      if (same) {   // lontano dai confini (quasi tutta la mappa): basta sfumare la luce tra una casella e l'altra
        for (let sy = 0; sy < F; sy++) for (let sx = 0; sx < F; sx++) {
          const fx = (sx + .5) / F - .5, fy = (sy + .5) / F - .5, i1 = at2(x + (fx < 0 ? -1 : 1), y), i2 = at2(x, y + (fy < 0 ? -1 : 1)), u = fx < 0 ? -fx : fx, v = fy < 0 ? -fy : fy, z = 1 - u - v;
          px[at + sy * W1 + sx] = put(k, lift[i] * z + lift[i1] * u + lift[i2] * v, dark[i] * z + dark[i1] * u + dark[i2] * v);
          if (kinds) kinds.k[at + sy * W1 + sx] = k;
        }
        continue;
      }
      let n = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) near[n++] = at2(x + a, y + b);
      for (let q = 0; q < F * F; q++) {
        const t = W5[q]; let best = k;
        votes.fill(0);   // sul confine: vince il bioma che pesa di più lì intorno
        for (n = 0; n < 25; n++) votes[C[near[n]]] += t[n];
        for (n = 0; n < 25; n++) { const z = C[near[n]]; if (votes[z] > votes[best]) best = z; }
        let l = 0, f = 0, sum = 0;   // la luce: la media di quelle vicine, il mare col mare e la terra con la terra
        for (n = 0; n < 25; n++) { const j = near[n]; if (sea[j] === (best === S ? 1 : 0)) { l += lift[j] * t[n]; f += dark[j] * t[n]; sum += t[n]; } }
        const o = at + ((q / F) | 0) * W1 + q % F;
        px[o] = put(best, l / sum, f / sum); if (kinds) kinds.k[o] = best;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  function baseImages(map) {
    const cache = map.wx ? cacheWx : cacheMap;
    if (cache.map === map && cache.ver === map.version) return cache;
    cache.map = map; cache.ver = map.version;
    const one = { bio: null, plain: null };
    ['bio', 'plain'].forEach(k => Object.defineProperty(cache, k, { configurable: true, enumerable: true, get: () => one[k] || (one[k] = paintBase(map, k === 'plain')) }));
    return cache;
  }

  DM.mapImage = map => baseImages(map).bio;   // per lo sfondo del menu

  // ---- mappe "a matita" e "pergamena" (premi dei trofei del Classico; valgono solo nelle partite Classico) ----
  // kinds: il bioma di ogni punto del terreno (coste e confini lisci); senza, src è il foglio dei disegnini (alberi, monti…)
  function themeImage(src, theme, map, kinds) {
    const w = src.width, h = src.height, c = document.createElement('canvas'), detail = !kinds; c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0);
    const im = g.getImageData(0, 0, w, h), d = im.data;
    // wet: 0 terra, 1 fiumi e laghi, 2 mare. I tratti si misurano in caselle (u, r), così restano grandi uguali
    const F = w / ((map.W || 60) * MR), S = DM.BIOMES.indexOf('S'), kind = DM.BIOMES.split('').map((b, i) => (i === S ? 2 : DM.WATER.includes(b) ? 1 : 0));
    const wet = new Uint8Array(w * h); if (kinds) for (let i = 0; i < wet.length; i++) wet[i] = kind[kinds[i]];
    const rnd = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
      const i = j * 4; if (d[i + 3] === 0) continue;
      const L = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2], n = rnd(x, y) - .5, u = x / F, r = Math.floor(y / F), slash = (x + y) / F % 5 < 1;
      if (theme === 'matita') {
        let v;
        if (detail) v = 70 + L * .55;                                  // tratti dei disegni: grafite
        else if (wet[j] === 2) v = 196 - ((r % 4 === 0 && (u + r * 3) % 23 > 4) ? 62 : 0);   // mare: grigio con righe a matita
        else if (wet[j]) v = 228 - (slash ? 70 : 0);                   // fiumi e laghi: tratteggio diagonale
        else v = 246 - (255 - L) * .32;                                // terra: carta, appena sfumata
        v += n * 14;
        d[i] = v; d[i + 1] = v; d[i + 2] = v * .98 + 4;
      } else {
        const P0 = [240, 222, 176], P1 = [107, 74, 43];               // carta chiara → inchiostro marrone
        let t = detail ? .55 + (255 - L) / 255 * .45 : wet[j] === 2 ? .4 + ((r % 5 === 0 && (u * 7 + r) % 31 > 6) ? .22 : 0) : wet[j] ? .14 + (slash ? .32 : 0) : (255 - L) / 255 * .5;   // mare scuro a righe orizzontali; fiumi e laghi a righe diagonali
        t = Math.max(0, Math.min(1, t + n * .06));
        d[i] = P0[0] + (P1[0] - P0[0]) * t; d[i + 1] = P0[1] + (P1[1] - P0[1]) * t; d[i + 2] = P0[2] + (P1[2] - P0[2]) * t;
      }
    }
    if (kinds) {   // contorno delle coste: una linea scura, come disegnata a mano
      const D = Math.max(1, Math.round(F * .8)), k = theme === 'matita' ? [60, 60, 64] : [92, 60, 30];
      for (let y = 0; y < h - D; y++) for (let x = 0; x < w - D; x++) {
        const j = y * w + x, a = !wet[j];
        if (a !== !wet[j + D] || a !== !wet[j + D * w]) { d[j * 4] = k[0]; d[j * 4 + 1] = k[1]; d[j * 4 + 2] = k[2]; }
      }
    }
    g.putImageData(im, 0, 0);
    if (kinds && theme === 'pergamena') {   // bordi scuriti dal tempo
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .65);
      v.addColorStop(0, 'rgba(120,80,30,0)'); v.addColorStop(1, 'rgba(120,80,30,.45)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    }
    return c;
  }
  const themed = { key: '', bio: null, det: null };
  DM.mapTheme = () => {
    const k = DM.Prefs && DM.Prefs.get('pmap');
    return k && DM.isClassic && DM.isClassic() && DM.Trophies && DM.Trophies.rewardOk(k) ? k : '';
  };
  function themedImages(map, theme) {
    const key = theme + ':' + map.seed + ':' + map.version;
    if (themed.key !== key || themed.map !== map) {
      const kinds = {}, base = paintBase(map, false, kinds);
      Object.assign(themed, { key, map, bio: themeImage(base, theme, map, kinds.k), det: themeImage(DM.detailLayer(map), theme, map) });
    }
    return themed;
  }

  // I territori: anche loro con i confini morbidi (le regole guardano sempre G.terr) e un bordo pieno attorno,
  // così si vede a colpo d'occhio di chi è la terra. Di chi è ogni punto si ricalcola solo se cambia un territorio.
  const terrC = { key: '', own: null, edge: null, w: 0, h: 0 };
  function terrShape(G) {
    const T = G.terr, w = DM.W * TR, h = DM.H * TR, F = w > 300 ? 2 : 4, w1 = w * F, h1 = h * F;
    let k = w * 31 + h;
    for (let i = 0; i < T.length; i++) k = (k * 31 + T[i] + 7) | 0;
    if (terrC.key === k && terrC.w === w1) return terrC;
    const own = new Int8Array(w1 * h1), edge = new Uint8Array(w1 * h1), sum = new Float32Array(16);
    // quanto pesa ognuna delle 9 caselle vicine per ogni punto dentro la casella
    const K = [];
    for (let q = 0; q < F * F; q++) { const fx = (q % F + .5) / F - .5, fy = ((q / F | 0) + .5) / F - .5; for (let j = 0; j < 9; j++) { const dx = j % 3 - 1 - fx, dy = (j / 3 | 0) - 1 - fy, d = 1 - (dx * dx + dy * dy) / 2.6; K.push(d > 0 ? d * d : 0); } }
    const near = new Int8Array(9);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      let same = true;
      for (let j = 0; j < 9; j++) {
        const xx = Math.max(0, Math.min(w - 1, x + j % 3 - 1)), yy = Math.max(0, Math.min(h - 1, y + (j / 3 | 0) - 1));
        near[j] = T[yy * w + xx]; if (near[j] !== near[0]) same = false;
      }
      for (let q = 0; q < F * F; q++) {
        let o = T[i];
        if (!same) {
          sum.fill(0);
          for (let j = 0; j < 9; j++) sum[near[j] + 1] += K[q * 9 + j];
          for (let z = 0; z < 16; z++) if (sum[z] > sum[o + 1] + 1e-6) o = z - 1;
        }
        own[(y * F + (q / F | 0)) * w1 + x * F + q % F] = o;
      }
    }
    const D = F > 2 ? 3 : 2;
    for (let y = 0, i = 0; y < h1; y++) for (let x = 0; x < w1; x++, i++) {
      const o = own[i];
      if (o >= 0 && ((x >= D && own[i - D] !== o) || (x < w1 - D && own[i + D] !== o) || (y >= D && own[i - D * w1] !== o) || (y < h1 - D && own[i + D * w1] !== o))) edge[i] = 1;
    }
    return Object.assign(terrC, { key: k, own, edge, w: w1, h: h1 });
  }
  function territoryImage(G, alpha) {
    const S = terrShape(G), c = document.createElement('canvas'); c.width = S.w; c.height = S.h;
    const g = c.getContext('2d'), im = g.createImageData(S.w, S.h), px = new Uint32Array(im.data.buffer), a = alpha || 110;
    const col = DM.PLAYER_COLORS.map(rgb).map(([r, v, b]) => [(a << 24 | b << 16 | v << 8 | r) >>> 0, (Math.min(230, a + 100) << 24 | b << 16 | v << 8 | r) >>> 0]);
    for (let i = 0; i < px.length; i++) { const o = S.own[i]; if (o >= 0) px[i] = col[o][S.edge[i]]; }
    g.putImageData(im, 0, 0);
    return c;
  }
  DM.territoryImage = territoryImage;   // anche per il ritratto delle partite salvate (js/minimap.js)

  // Ridimensiona il canvas per lo zoom Z (pixel per cm) e restituisce il contesto pronto in cm.
  DM.sizeCanvas = function (cv, Z) {
    const cssW = DM.W * Z, cssH = DM.H * Z;
    let d = Math.min(window.devicePixelRatio || 1, 2);
    d = Math.min(d, Math.sqrt(MAX_PIXELS / (cssW * cssH)));
    cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
    cv.width = Math.round(cssW * d); cv.height = Math.round(cssH * d);
    const cx = cv.getContext('2d');
    cx.setTransform(cv.width / DM.W, 0, 0, cv.height / DM.H, 0, 0);
    return cx;
  };

  const star = (cx, x, y, r) => {
    cx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r;
      cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    cx.closePath();
  };

  // Capitale dorata: alone d'oro, bordo del colore del giocatore, stella d'oro con riflesso e bordo bianco, tre scintille
  function goldStar(cx, x, y, r, col) {
    cx.save();
    const h = cx.createRadialGradient(x, y, 0, x, y, r * 1.7);
    h.addColorStop(0, 'rgba(255,215,90,.75)'); h.addColorStop(1, 'rgba(255,215,90,0)');
    cx.fillStyle = h; cx.beginPath(); cx.arc(x, y, r * 1.7, 0, 7); cx.fill();
    star(cx, x, y, r); cx.lineJoin = 'round';
    cx.lineWidth = .3 * r; cx.strokeStyle = col; cx.stroke();
    const g = cx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(.45, '#f2c230'); g.addColorStop(1, '#a8740c');
    cx.fillStyle = g; cx.fill(); cx.lineWidth = .09 * r; cx.strokeStyle = '#fff'; cx.stroke();
    cx.save(); star(cx, x, y, r); cx.clip();
    const l = cx.createLinearGradient(x, y - r, x, y); l.addColorStop(0, 'rgba(255,255,255,.45)'); l.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = l; cx.fillRect(x - r, y - r, 2 * r, r * .9); cx.restore();
    cx.fillStyle = '#fffbe6';
    for (const [a, b, k] of [[.95, -.95, .16], [-1.05, -.35, .11], [.75, .85, .1]]) {   // scintille a quattro punte
      const px = x + a * r, py = y + b * r, q = k * r;
      cx.beginPath(); cx.moveTo(px, py - q); cx.lineTo(px + q * .3, py); cx.lineTo(px, py + q); cx.lineTo(px - q * .3, py); cx.closePath(); cx.fill();
      cx.beginPath(); cx.moveTo(px - q, py); cx.lineTo(px, py + q * .3); cx.lineTo(px + q, py); cx.lineTo(px, py - q * .3); cx.closePath(); cx.fill();
    }
    cx.restore();
  }

  // Capitali dei trofei: castello (Magnate), cristallo (Imperatore), torre (Pacifista). r = come il raggio della stella
  // Capitale Bunker (premio di Ultimo umano)
  function bunker(cx, x, y, r, col, t) {
    cx.save(); cx.translate(x, y); cx.scale(r, r); cx.lineJoin = 'round'; cx.lineCap = 'round';
    // ombra
    cx.fillStyle = 'rgba(0,0,0,.25)'; cx.beginPath(); cx.ellipse(0, .78, .98, .2, 0, 0, 7); cx.fill();
    // filo spinato dietro
    cx.strokeStyle = '#5a5a5a'; cx.lineWidth = .04;
    cx.beginPath(); cx.moveTo(-1, .05); for (let i = 0; i <= 10; i++) cx.lineTo(-1 + i * .2, .05 + (i % 2 ? -.07 : .07)); cx.stroke();
    for (let i = 0; i < 6; i++) { const px = -.9 + i * .36; cx.beginPath(); cx.moveTo(px - .05, -.02); cx.lineTo(px + .05, .12); cx.moveTo(px + .05, -.02); cx.lineTo(px - .05, .12); cx.stroke(); }
    // la cupola di cemento
    const g = cx.createLinearGradient(-.8, -.6, .6, .7); g.addColorStop(0, '#c9ccc9'); g.addColorStop(.6, '#8e938f'); g.addColorStop(1, '#5d625f');
    cx.fillStyle = g; cx.strokeStyle = '#3b3f3c'; cx.lineWidth = .07;
    cx.beginPath(); cx.moveTo(-.82, .62); cx.quadraticCurveTo(-.82, -.62, 0, -.66); cx.quadraticCurveTo(.82, -.62, .82, .62); cx.closePath(); cx.fill(); cx.stroke();
    // fascia del colore del giocatore
    cx.fillStyle = col; cx.beginPath(); cx.moveTo(-.79, .18); cx.quadraticCurveTo(0, .08, .79, .18); cx.lineTo(.8, .34); cx.quadraticCurveTo(0, .24, -.8, .34); cx.closePath(); cx.fill();
    // la feritoia
    cx.fillStyle = '#1b1d1c'; cx.beginPath(); cx.roundRect ? cx.roundRect(-.42, -.22, .84, .16, .06) : cx.rect(-.42, -.22, .84, .16); cx.fill();
    // crepe e macchie del cemento
    cx.strokeStyle = 'rgba(40,40,40,.45)'; cx.lineWidth = .03; cx.beginPath(); cx.moveTo(.35, -.45); cx.lineTo(.45, -.3); cx.lineTo(.4, -.2); cx.moveTo(-.55, .0); cx.lineTo(-.45, .1); cx.stroke();
    // la porta blindata
    cx.fillStyle = '#4b514d'; cx.strokeStyle = '#2b2e2c'; cx.lineWidth = .04; cx.fillRect(-.16, .38, .32, .26); cx.strokeRect(-.16, .38, .32, .26);
    cx.fillStyle = '#c9a43a'; cx.beginPath(); cx.arc(.09, .52, .03, 0, 7); cx.fill();
    // i sacchi di sabbia davanti
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6 - row; i++) {
      const sx = -.95 + i * .38 + row * .19, sy = .68 - row * .16;
      if (Math.abs(sx) < .25 && row === 0) continue;   // davanti alla porta niente sacchi
      cx.fillStyle = '#c9a871'; cx.strokeStyle = '#7d6236'; cx.lineWidth = .03;
      cx.beginPath(); cx.ellipse(sx, sy, .17, .09, 0, 0, 7); cx.fill(); cx.stroke();
      cx.beginPath(); cx.moveTo(sx - .05, sy - .08); cx.lineTo(sx - .05, sy + .08); cx.stroke();
    }
    // antenna con la lucina rossa che lampeggia
    cx.strokeStyle = '#3b3f3c'; cx.lineWidth = .04; cx.beginPath(); cx.moveTo(.35, -.55); cx.lineTo(.42, -1); cx.stroke();
    const on = t === undefined || Math.sin(t * 4) > -.2;
    if (on) { cx.shadowColor = '#ff2a2a'; cx.shadowBlur = 8; }
    cx.fillStyle = on ? '#ff3b3b' : '#6a1a1a'; cx.beginPath(); cx.arc(.42, -1.02, .07, 0, 7); cx.fill();
    cx.restore();
  }
  function capPrize(cx, k, x, y, r, col) {
    if (k === 'bunker') { bunker(cx, x, y, r * 1.15, col, Date.now() / 1000); return; }
    if (k === 'cometa') {
      const h = cx.createRadialGradient(x, y, 0, x, y, r * 1.6); h.addColorStop(0, 'rgba(255,240,170,.5)'); h.addColorStop(1, 'rgba(255,240,170,0)');
      cx.fillStyle = h; cx.beginPath(); cx.arc(x, y, r * 1.6, 0, 7); cx.fill();
      star(cx, x, y, r); cx.lineJoin = 'round'; cx.fillStyle = col; cx.fill(); cx.lineWidth = .14 * r; cx.strokeStyle = '#fff6cc'; cx.stroke();
      return;
    }
    cx.save(); cx.translate(x, y); cx.scale(r, r);
    cx.lineJoin = 'round'; cx.lineWidth = .12; cx.strokeStyle = '#fff';
    const battl = (x0, x1, top, n) => { const w = (x1 - x0) / (2 * n - 1); cx.lineTo(x0, top); for (let i = 0; i < n; i++) { const a = x0 + i * 2 * w; cx.lineTo(a, top - .22); cx.lineTo(a + w, top - .22); cx.lineTo(a + w, top); if (i < n - 1) cx.lineTo(a + 2 * w, top); } };
    if (k === 'castello') {
      cx.beginPath(); cx.moveTo(-1, .85);
      battl(-1, -.5, -.55, 2); cx.lineTo(-.5, -.15);   // torre a sinistra
      battl(-.5, .5, -.15, 3); cx.lineTo(.5, -.55);     // mura in mezzo
      battl(.5, 1, -.55, 2); cx.lineTo(1, .85); cx.closePath();
      cx.fillStyle = col; cx.fill(); cx.stroke();
      cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(-.22, .85); cx.lineTo(-.22, .35); cx.arc(0, .35, .22, Math.PI, 0); cx.lineTo(.22, .85); cx.closePath(); cx.fill();
      cx.fillStyle = 'rgba(255,255,255,.85)'; cx.fillRect(-.82, -.28, .14, .24); cx.fillRect(.68, -.28, .14, .24);
      cx.strokeStyle = '#fff'; cx.lineWidth = .07; cx.beginPath(); cx.moveTo(0, -.37); cx.lineTo(0, -1); cx.stroke();
      cx.fillStyle = '#f2c230'; cx.beginPath(); cx.moveTo(0, -1); cx.lineTo(.42, -.86); cx.lineTo(0, -.72); cx.closePath(); cx.fill();
    } else if (k === 'torre') {
      cx.beginPath(); cx.moveTo(-.42, .95); cx.lineTo(-.34, -.35); battl(-.52, .52, -.35, 3); cx.lineTo(.34, -.35); cx.lineTo(.42, .95); cx.closePath();
      cx.moveTo(-.34, -.35);
      cx.fillStyle = col; cx.fill(); cx.stroke();
      cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(-.13, .95); cx.lineTo(-.13, .62); cx.arc(0, .62, .13, Math.PI, 0); cx.lineTo(.13, .95); cx.closePath(); cx.fill();
      cx.fillStyle = '#ffe58a'; cx.beginPath(); cx.moveTo(-.08, .15); cx.lineTo(-.08, -.03); cx.arc(0, -.03, .08, Math.PI, 0); cx.lineTo(.08, .15); cx.closePath(); cx.fill();
      cx.strokeStyle = '#fff'; cx.lineWidth = .07; cx.beginPath(); cx.moveTo(0, -.57); cx.lineTo(0, -1.12); cx.stroke();
      cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(0, -1.12); cx.lineTo(.4, -1); cx.lineTo(0, -.86); cx.closePath(); cx.fill();
    } else if (k === 'faro') {   // il faro sullo scoglio (premio di "Re dell'isola"): a strisce del colore del giocatore, la luce che gira
      const a = Date.now() / 1000 * 1.2, lx = 0, ly = -.64;
      cx.save(); cx.globalAlpha = .38;   // i due fasci di luce
      [a, a + Math.PI].forEach(b => { const g = cx.createRadialGradient(lx, ly, .05, lx, ly, 2.1); g.addColorStop(0, 'rgba(255,240,150,.95)'); g.addColorStop(1, 'rgba(255,240,150,0)');
        cx.fillStyle = g; cx.beginPath(); cx.moveTo(lx, ly); cx.arc(lx, ly, 2.1, b - .22, b + .22); cx.closePath(); cx.fill(); });
      cx.restore();
      cx.fillStyle = '#6b6f75'; cx.strokeStyle = '#2f3236'; cx.lineWidth = .07;   // lo scoglio, con la schiuma
      cx.beginPath(); cx.moveTo(-.9, .98); cx.quadraticCurveTo(-.85, .55, -.45, .6); cx.quadraticCurveTo(0, .45, .45, .6); cx.quadraticCurveTo(.88, .55, .9, .98); cx.closePath(); cx.fill(); cx.stroke();
      cx.fillStyle = '#fff'; [-.62, -.15, .35, .72].forEach((sx, i) => { cx.beginPath(); cx.arc(sx, .98, .12 + (i % 2) * .04, Math.PI, 0); cx.fill(); });
      const tw = y0 => .26 - (.6 - y0) * .08;   // la torre si stringe verso l'alto
      const band = (y0, y1, c) => { cx.fillStyle = c; cx.beginPath(); cx.moveTo(-tw(y0), y0); cx.lineTo(tw(y0), y0); cx.lineTo(tw(y1), y1); cx.lineTo(-tw(y1), y1); cx.closePath(); cx.fill(); };
      [[.6, .3], [.3, 0], [0, -.25], [-.25, -.45]].forEach(([y0, y1], i) => band(y0, y1, i % 2 ? '#fff' : col));
      cx.strokeStyle = '#fff'; cx.lineWidth = .06; cx.beginPath(); cx.moveTo(-tw(.6), .6); cx.lineTo(-tw(-.45), -.45); cx.lineTo(tw(-.45), -.45); cx.lineTo(tw(.6), .6); cx.stroke();
      cx.fillStyle = '#2b2b2b'; cx.fillRect(-.3, -.52, .6, .08);                     // il ballatoio
      cx.fillStyle = '#ffe066'; cx.fillRect(-.17, -.78, .34, .26);                    // la lanterna accesa
      cx.strokeStyle = '#2b2b2b'; cx.lineWidth = .04; cx.beginPath(); cx.moveTo(0, -.78); cx.lineTo(0, -.52); cx.stroke();
      cx.fillStyle = col; cx.beginPath(); cx.moveTo(-.22, -.78); cx.quadraticCurveTo(0, -1.05, .22, -.78); cx.closePath(); cx.fill();   // la cupola
      cx.strokeStyle = '#fff'; cx.lineWidth = .05; cx.stroke();
      cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(-.07, .6); cx.lineTo(-.07, .45); cx.arc(0, .45, .07, Math.PI, 0); cx.lineTo(.07, .6); cx.closePath(); cx.fill();   // la porta
    } else {   // cristallo: gemma con le facce
      const P = [[0, -1], [.62, -.45], [.62, .4], [0, 1], [-.62, .4], [-.62, -.45]];
      const h = cx.createRadialGradient(0, 0, 0, 0, 0, 1.5); h.addColorStop(0, 'rgba(190,240,255,.6)'); h.addColorStop(1, 'rgba(190,240,255,0)');
      cx.fillStyle = h; cx.beginPath(); cx.arc(0, 0, 1.5, 0, 7); cx.fill();
      cx.beginPath(); P.forEach(([a, b], i) => i ? cx.lineTo(a, b) : cx.moveTo(a, b)); cx.closePath();
      cx.lineWidth = .3; cx.strokeStyle = col; cx.stroke();
      const g = cx.createLinearGradient(-.6, -1, .6, 1); g.addColorStop(0, '#f2fcff'); g.addColorStop(.5, '#8fdcf5'); g.addColorStop(1, '#3a8fc0');
      cx.fillStyle = g; cx.fill();
      cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = .06;
      cx.beginPath(); cx.moveTo(-.62, -.45); cx.lineTo(-.25, -.1); cx.lineTo(.25, -.1); cx.lineTo(.62, -.45); cx.moveTo(-.25, -.1); cx.lineTo(0, -1); cx.lineTo(.25, -.1);
      cx.moveTo(-.25, -.1); cx.lineTo(0, 1); cx.lineTo(.25, -.1); cx.stroke();
      cx.fillStyle = 'rgba(255,255,255,.75)'; cx.beginPath(); cx.moveTo(-.45, -.4); cx.lineTo(-.2, -.18); cx.lineTo(-.1, -.7); cx.closePath(); cx.fill();
      cx.lineWidth = .08; cx.strokeStyle = '#fff'; cx.beginPath(); P.forEach(([a, b], i) => i ? cx.lineTo(a, b) : cx.moveTo(a, b)); cx.closePath(); cx.stroke();
    }
    cx.restore();
  }
  DM.drawCapPrize = capPrize;
  // Stella cometa (premio del Creatore): la cometa gira piano attorno alla stella, con la scia luminosa
  DM.cometSites = G => G.sites.filter(s => s.k === 'cap' && DM.lookOf && (DM.lookOf(G, s.o) || {}).comet);   // attorno a qualsiasi Capitale
  DM.drawComet = function (cx, s, t, Z) {
    const r = .75 * Math.max(1, 6 / Z) * 1.35, a0 = t * 1.2;
    for (let i = 14; i >= 0; i--) {   // la scia: puntini sempre più piccoli e trasparenti dietro la testa
      const a = a0 - i * .09, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r * .55, k = 1 - i / 15;
      cx.globalAlpha = .85 * k; cx.fillStyle = i < 3 ? '#fffbe6' : '#ffe58a';
      cx.beginPath(); cx.arc(x, y, r * .1 * k + r * .02, 0, 7); cx.fill();
    }
    const hx = s.x + Math.cos(a0) * r, hy = s.y + Math.sin(a0) * r * .55, g = cx.createRadialGradient(hx, hy, 0, hx, hy, r * .3);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,240,170,.8)'); g.addColorStop(1, 'rgba(255,230,120,0)');
    cx.globalAlpha = 1; cx.fillStyle = g; cx.beginPath(); cx.arc(hx, hy, r * .3, 0, 7); cx.fill();
  };

  // ---- un edificio (usato anche dalle animazioni) ----
  const ICON = { porto: 1, aer: 1, col: 1, dep: 1, staz: 1 }, FILL = { porto: '#1e6fd9', aer: '#ffffff', col: '#6ab04c', dep: '#b07a3c', staz: '#1f8f86' }, INK = { porto: '#fff', aer: '#111', col: '#fff', dep: '#fff', staz: '#fff' };
  // simboli disegnati a mano (i caratteri ✈ ⚓ non ci sono su tutti i telefoni)
  function glyph(cx, k, x, y, z) {
    cx.save(); cx.translate(x, y); cx.scale(z, z);
    cx.fillStyle = cx.strokeStyle = INK[k]; cx.lineWidth = .16; cx.lineCap = 'round';
    cx.beginPath();
    if (k === 'aer') {   // aereo visto dall'alto
      cx.moveTo(0, -.8); cx.lineTo(.12, -.3); cx.lineTo(.8, .05); cx.lineTo(.8, .2); cx.lineTo(.12, .05); cx.lineTo(.1, .5);
      cx.lineTo(.35, .7); cx.lineTo(.35, .8); cx.lineTo(0, .7); cx.lineTo(-.35, .8); cx.lineTo(-.35, .7); cx.lineTo(-.1, .5);
      cx.lineTo(-.12, .05); cx.lineTo(-.8, .2); cx.lineTo(-.8, .05); cx.lineTo(-.12, -.3); cx.closePath(); cx.fill();
    } else if (k === 'porto') {   // ancora
      cx.arc(0, -.55, .18, 0, 7); cx.moveTo(0, -.37); cx.lineTo(0, .65); cx.moveTo(-.35, -.15); cx.lineTo(.35, -.15);
      cx.moveTo(-.6, .2); cx.quadraticCurveTo(-.5, .7, 0, .65); cx.quadraticCurveTo(.5, .7, .6, .2); cx.stroke();
    } else if (k === 'staz') {   // 🧪 👑 la Stazione di pesca: una conchiglia
      cx.moveTo(0, .65); for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.1 + i * .8 / 6); cx.lineTo(Math.cos(a) * .7, .3 + Math.sin(a) * .9); } cx.closePath(); cx.fill();
      cx.strokeStyle = FILL.staz; cx.lineWidth = .08; cx.beginPath(); for (let i = 1; i < 6; i++) { const a = Math.PI * (1.1 + i * .8 / 6); cx.moveTo(0, .6); cx.lineTo(Math.cos(a) * .62, .3 + Math.sin(a) * .8); } cx.stroke();
    } else if (k === 'dep') {   // 🧪 👑 il Deposito: una cassa
      cx.rect(-.6, -.6, 1.2, 1.2); cx.moveTo(-.6, -.6); cx.lineTo(.6, .6); cx.moveTo(.6, -.6); cx.lineTo(-.6, .6); cx.stroke();
    } else {   // fiore
      for (let i = 0; i < 5; i++) { cx.moveTo(0, 0); cx.arc(Math.cos(i * 1.257) * .4, Math.sin(i * 1.257) * .4, .25, 0, 7); }
      cx.fill();
    }
    cx.restore();
  }
  // ---- colori metallici (premi bronzo e argento): sfumatura con il riflesso e un luccichio che si sposta piano ----
  const METAL = { bronzo: ['#f3c48f', '#b0702f', '#5a3010'], argento: ['#ffffff', '#a9b4bf', '#4c5763'] };
  DM.metalOf = (G, o) => { const L = G && DM.lookOf ? DM.lookOf(G, o) : null; return L && METAL[L.pcolor] ? L.pcolor : ''; };
  // ---- colori animati (premi lava e ghiaccio): riempimento che si muove, bagliore e dettagli sopra (crepe, riflessi, braci, fiocchi) ----
  const CORAL = [[255, 111, 97], [255, 154, 139], [64, 214, 200], [30, 160, 190]];
  const mix = (t, off) => { const x = ((t / 2.2 + off) % CORAL.length + CORAL.length) % CORAL.length, i = Math.floor(x), f = x - i, a = CORAL[i], b = CORAL[(i + 1) % CORAL.length];
    return 'rgb(' + a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(',') + ')'; };
  const FANCY = {
    galassia: {
      base: '#4b2a9e',
      fill(c, x, y, r, t) { const a = t * .5, g = c.createRadialGradient(x + Math.cos(a) * r * .35, y + Math.sin(a) * r * .35, r * .05, x, y, r * 1.05);
        g.addColorStop(0, '#ff8fd8'); g.addColorStop(.3, '#9b4dff'); g.addColorStop(.65, '#3a2aa0'); g.addColorStop(1, '#120a3a'); return g; },
      glow(t) { return { col: 'rgba(170,110,255,' + (.55 + .25 * Math.sin(t * 1.5)) + ')', blur: 10 }; },
      over(c, x, y, r, t, seed) { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
        for (let i = 0; i < 7; i++) { const a = seed * 1.7 + i * 2.39 + t * .25, d = r * (.25 + .6 * ((i * 37 + seed * 11) % 10) / 10), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, tw = .5 + .5 * Math.sin(t * 3 + i * 1.9 + seed);
          c.globalAlpha = .4 + .6 * tw; c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, r * (.035 + .045 * tw), 0, 7); c.fill(); }
        c.restore(); }
    },
    corallo: {
      base: '#ff6f61',
      fill(c, x, y, r, t) { const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, mix(t, 0)); g.addColorStop(.5, mix(t, .7)); g.addColorStop(1, mix(t, 1.4)); return g; },
      glow(t) { return { col: mix(t, .7).replace('rgb', 'rgba').replace(')', ',.55)'), blur: 9 }; },
      over(c, x, y, r, t, seed) { if (r * Math.abs(c.getTransform().a) < 14) return;   // rametti e bollicine solo ingrandendo
        c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
        c.strokeStyle = 'rgba(255,120,100,.9)'; c.lineCap = 'round'; c.lineWidth = r * .1;
        const sway = Math.sin(t * 1.5 + seed) * r * .08, br = (x0, ang, len, dep) => { const x1 = x0[0] + Math.cos(ang) * len + sway * (3 - dep) * .3, y1 = x0[1] + Math.sin(ang) * len;
          c.beginPath(); c.moveTo(x0[0], x0[1]); c.lineTo(x1, y1); c.stroke(); if (dep > 0) { br([x1, y1], ang - .55, len * .65, dep - 1); br([x1, y1], ang + .5, len * .6, dep - 1); } };
        br([x - r * .55, y + r], -1.45, r * .45, 2); br([x + r * .6, y + r], -1.7, r * .38, 2);
        for (let i = 0; i < 2; i++) { const ph = (t * .45 + seed * .2 + i * .5) % 1; c.globalAlpha = 1 - ph; c.strokeStyle = '#eaffff'; c.lineWidth = r * .05;
          c.beginPath(); c.arc(x + Math.sin(seed + i * 3 + t) * r * .3, y + r * .5 - ph * r * 1.5, r * .07, 0, 7); c.stroke(); }
        c.restore(); }
    },
      lava: {
      base: '#ff4b14',
      fill(c, x, y, r, t) { const g = c.createRadialGradient(x, y, r * .05, x, y, r); const p = .5 + .5 * Math.sin(t * 1.7);
        g.addColorStop(0, `rgb(255,${200 + 40 * p},${80 + 60 * p})`); g.addColorStop(.4, '#ff7a10'); g.addColorStop(.75, '#d8320a'); g.addColorStop(1, '#5a1000'); return g; },
      glow(t) { return { col: 'rgba(255,90,20,' + (.5 + .3 * Math.sin(t * 1.7)) + ')', blur: 8 + 6 * (.5 + .5 * Math.sin(t * 1.7)) }; },
      over(c, x, y, r, t, seed) {   // crosta scura con le crepe incandescenti che scorrono, e qualche brace
        c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
        for (let i = 0; i < 5; i++) { const a = seed * 1.3 + i * 1.257, d = r * (.35 + .25 * ((i * 7 + seed) % 3) / 2), cx2 = x + Math.cos(a) * d, cy2 = y + Math.sin(a) * d + Math.sin(t * .8 + i) * r * .05;
          c.fillStyle = 'rgba(50,8,0,.55)'; c.beginPath(); c.ellipse(cx2, cy2, r * .32, r * .2, a, 0, 7); c.fill(); }
        c.strokeStyle = `rgba(255,${200 + 55 * Math.sin(t * 3)},90,.9)`; c.lineWidth = r * .07; c.beginPath();
        for (let i = 0; i < 3; i++) { const a = seed + i * 2.1 + t * .3; c.moveTo(x + Math.cos(a) * r * .1, y + Math.sin(a) * r * .1); c.quadraticCurveTo(x + Math.cos(a + .6) * r * .5, y + Math.sin(a + .6) * r * .5, x + Math.cos(a + .2) * r, y + Math.sin(a + .2) * r); }
        c.stroke(); c.restore();
        const ph = (t * .5 + seed * .29) % 1; c.save(); c.globalAlpha = 1 - ph; c.fillStyle = '#ffd04a'; c.shadowColor = '#ff6a00'; c.shadowBlur = 6;
        c.beginPath(); c.arc(x + Math.sin(seed + t * 2) * r * .5, y - r * .5 - ph * r * 1.5, r * .08, 0, 7); c.fill(); c.restore();
      }
    },
    ghiaccio: {
      base: '#4fc3e8',
      fill(c, x, y, r, t) { const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#bff0ff'); g.addColorStop(.3, '#5cc8ee'); g.addColorStop(.65, '#2386c4'); g.addColorStop(1, '#0f4f80'); return g; },
      glow(t) { return { col: 'rgba(160,235,255,.6)', blur: 7 }; },
      over(c, x, y, r, t, seed) {   // sfaccettature, un riflesso che passa e un fiocco di neve che luccica
        c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = r * .05; c.beginPath();
        [[-.7, -.2, .1, .3], [.1, .3, .6, -.4], [.1, .3, .2, .9], [-.3, -.7, -.7, -.2]].forEach(([a, b, d, e]) => { c.moveTo(x + a * r, y + b * r); c.lineTo(x + d * r, y + e * r); }); c.stroke();
        const s = ((t * .45 + seed * .21) % 1.6) - .3, g = c.createLinearGradient(x + (s - .3) * 2 * r - r, y - r, x + (s + .3) * 2 * r - r, y + r);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
        c.restore();
        const a = Math.max(0, Math.sin(t * 2 + seed * 1.7)); if (a > .2) { c.save(); c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = r * .06; const fx = x + r * .55, fy = y - r * .55, k = r * .28 * a;
          c.beginPath(); for (let i = 0; i < 3; i++) { const q = i * Math.PI / 3; c.moveTo(fx - Math.cos(q) * k, fy - Math.sin(q) * k); c.lineTo(fx + Math.cos(q) * k, fy + Math.sin(q) * k); } c.stroke(); c.restore(); }
      }
    }
  };
  const fancyOf = (G, o) => { const L = G && DM.lookOf ? DM.lookOf(G, o) : null; return L && FANCY[L.pcolor] ? FANCY[L.pcolor] : null; };
  // riempie la forma (path) con il colore del giocatore o (metallico, animato o normale); clip: i dettagli restano dentro la forma
  DM.paintFill = function (cx, G, o, x, y, r, path, seed, clip) {
    const f = fancyOf(G, o), t = Date.now() / 1000;
    cx.save();
    if (f) { const g = f.glow(t); cx.shadowColor = g.col; cx.shadowBlur = g.blur; }
    cx.fillStyle = DM.metalFill(cx, G, o, x, y, r); path(); cx.fill();
    cx.restore();
    if (f) { cx.save(); if (clip) { path(); cx.clip(); } f.over(cx, x, y, r, t, seed || 0); cx.restore(); }
  };
  DM.metalFill = function (cx, G, o, x, y, r) {
    const f = fancyOf(G, o);
    if (f) return f.fill(cx, x, y, r, Date.now() / 1000);
    const m = DM.metalOf(G, o);
    if (!m) return DM.PLAYER_COLORS[o];
    const c = METAL[m], g = cx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, c[1]); g.addColorStop(.3, c[0]); g.addColorStop(.45, c[1]); g.addColorStop(.75, c[2]); g.addColorStop(1, c[1]);
    return g;
  };
  // il luccichio: una stellina bianca che compare e scompare (ogni pezzo con il suo ritmo)
  DM.metalGlint = function (cx, G, o, x, y, r, seed) {
    if (!DM.metalOf(G, o)) return;
    const t = Date.now() / 1000 + (seed || 0) * 1.7, a = Math.max(0, Math.sin(t * 1.3));
    if (a < .15) return;
    const gx = x - r * .35, gy = y - r * .4, k = r * (.25 + .2 * a);
    cx.save(); cx.globalAlpha *= a; cx.fillStyle = '#fff';
    cx.beginPath(); cx.moveTo(gx, gy - k); cx.lineTo(gx + k * .22, gy); cx.lineTo(gx, gy + k); cx.lineTo(gx - k * .22, gy); cx.closePath(); cx.fill();
    cx.beginPath(); cx.moveTo(gx - k, gy); cx.lineTo(gx, gy + k * .22); cx.lineTo(gx + k, gy); cx.lineTo(gx, gy - k * .22); cx.closePath(); cx.fill();
    cx.restore();
  };
  // capitale dorata: solo per le persone (non per i bot), se il premio è stato sbloccato e acceso in Personalizza
  DM.goldCap = (G, o) => { const L = DM.lookOf && DM.lookOf(G, o); return !!(L && L.gold); };
  DM.siteSize = (s, Z) => { const sz = Math.max(1, 6 / Z); return s.k === 'tana' ? .9 * sz : s.k === 'grotta' ? .55 * sz : s.k === 'cap' ? .75 * sz : s.k === 'min' || s.k === 'mins' ? .4 * sz : ICON[s.k] ? .38 * sz : (s.k === 'citta' ? .55 : .35) * sz; };
  DM.drawSite = function (cx, G, s, Z, detail) {
    const px = 1 / Z, sz = Math.max(1, 6 * px), col = DM.PLAYER_COLORS[s.o];
    cx.lineWidth = .12; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    if (s.k === 'tana') { DM.drawNest(cx, s.x, s.y, .9 * sz); return; }   // modalità Zombie: la tana
    if (s.k === 'grotta') { DM.drawLair(cx, G, s, .55 * sz, col, detail && Z >= 10); return; }   // Medioevo: la Tana del Drago
    if (s.k === 'cap') {
      if (detail && Z >= 14) DM.drawBuildingDetail(cx, s, sz, col);
      const cs = DM.capStyle ? DM.capStyle(G, s.o) : '';
      if (cs) capPrize(cx, cs, s.x, s.y, .75 * sz, col);   // premio dei trofei (scelto in Personalizza)
      else star(cx, s.x, s.y, .75 * sz);
      if (cs) { /* già disegnata */ } else if (DM.goldCap(G, s.o)) goldStar(cx, s.x, s.y, .75 * sz, col);   // la capitale dorata (premio della mappa originale)
      else { DM.paintFill(cx, G, s.o, s.x, s.y, .75 * sz, () => star(cx, s.x, s.y, .75 * sz), s.id, true); star(cx, s.x, s.y, .75 * sz); cx.strokeStyle = '#fff'; cx.stroke(); DM.metalGlint(cx, G, s.o, s.x, s.y, .75 * sz, s.id); }
    } else if (s.k === 'min' || s.k === 'mins') {   // (🧪 👑 la Miniera sottomarina: come una miniera, col bordo blu)
      if (s.k === 'min' && detail && Z >= 12 && DM.troopStyle && DM.troopStyle(G, s.o) === 'miniera') {   // stile da miniera: le tue miniere brillano
        const r = .4 * sz, g = cx.createRadialGradient(s.x, s.y, r * .8, s.x, s.y, r * 1.5);
        g.addColorStop(0, 'rgba(255,220,90,.45)'); g.addColorStop(1, 'rgba(255,220,90,0)');
        cx.fillStyle = g; cx.beginPath(); cx.arc(s.x, s.y, r * 1.5, 0, 7); cx.fill();
        cx.fillStyle = '#ffe066';
        for (let i = 0; i < 5; i++) {
          const a = s.id * 1.3 + i * 1.2566, px = s.x + Math.cos(a) * r * 1.2, py = s.y + Math.sin(a) * r * 1.2, k = r * (.18 + (i % 3) * .06);
          cx.beginPath(); cx.moveTo(px, py - k); cx.lineTo(px + k * .3, py); cx.lineTo(px, py + k); cx.lineTo(px - k * .3, py); cx.closePath(); cx.fill();
          cx.beginPath(); cx.moveTo(px - k, py); cx.lineTo(px, py + k * .3); cx.lineTo(px + k, py); cx.lineTo(px, py - k * .3); cx.closePath(); cx.fill();
        }
      }
      cx.beginPath();
      for (let i = 0; i < 6; i++) cx.lineTo(s.x + Math.cos(i * 1.047) * .4 * sz, s.y + Math.sin(i * 1.047) * .4 * sz);
      cx.closePath(); cx.fillStyle = col; cx.fill(); cx.strokeStyle = s.k === 'mins' ? '#7fd3ff' : '#fff'; cx.lineWidth = s.k === 'mins' ? .14 : .08; cx.stroke();
      cx.fillStyle = '#fff'; cx.font = 'bold ' + (.3 * sz) + 'px sans-serif'; cx.fillText(DM.SYMBOL[s.mt], s.x, s.y + .02);
      if (s.k === 'min' && detail && Z >= 12) DM.drawOre(cx, s, sz);
    } else if (ICON[s.k]) {
      const z = .38 * sz;
      cx.fillStyle = FILL[s.k]; cx.strokeStyle = col; cx.lineWidth = Math.max(.08, 2 * px);
      cx.fillRect(s.x - z, s.y - z, 2 * z, 2 * z); cx.strokeRect(s.x - z, s.y - z, 2 * z, 2 * z);
      glyph(cx, s.k, s.x, s.y, z * .8);
    } else {
      const z = (s.k === 'citta' ? .55 : .35) * sz;
      DM.paintFill(cx, G, s.o, s.x, s.y, z, () => { cx.beginPath(); cx.rect(s.x - z, s.y - z, 2 * z, 2 * z); }, s.id, true); cx.strokeStyle = '#fff';
      cx.strokeRect(s.x - z, s.y - z, 2 * z, 2 * z);
      DM.metalGlint(cx, G, s.o, s.x, s.y, z, s.id);
      if (detail && Z >= 14) {
        if (s.k === 'citta' && DM.troopStyle && DM.troopStyle(G, s.o) === 'mercanti') DM.drawMarket(cx, s, sz);   // stile dei mercanti: il mercato
        else if (s.k === 'acc' && DM.troopStyle && DM.troopStyle(G, s.o) === 'tribu') DM.drawCamp(cx, s, sz, col);   // stile della tribù: tende e fuoco
        else if (s.k === 'citta' && DM.troopStyle && DM.troopStyle(G, s.o) === 'vichingo') DM.drawLonghouses(cx, s, sz);   // stile vichingo: case lunghe
        else if (s.k === 'citta' && DM.troopStyle && DM.troopStyle(G, s.o) === 'maghi') DM.drawMageTower(cx, s, sz);   // stile dei maghi: la torre
        else if (s.k === 'citta' && DM.troopStyle && DM.troopStyle(G, s.o) === 'miniera') DM.drawMineTown(cx, s, sz);   // stile da miniera: il paese sotto la montagna
        else if (s.k === 'citta' && DM.troopStyle && DM.troopStyle(G, s.o) === 'tribu') DM.drawTribeVillage(cx, s, sz, col);   // stile della tribù: il villaggio con il totem
        else DM.drawBuildingDetail(cx, s, sz, col);
      }
    }
  };

  // ---- la Tana del Drago (Medioevo): una collina di roccia col colore del giocatore e la bocca della grotta ----
  DM.drawLair = function (cx, G, s, z, col, detail) {
    const x = s.x, y = s.y, base = y + z * .75;
    const rock = () => {
      cx.beginPath(); cx.moveTo(x - z, base);
      cx.lineTo(x - z * .85, y - z * .1); cx.lineTo(x - z * .5, y - z * .55); cx.lineTo(x - z * .2, y - z * .4);
      cx.lineTo(x + z * .1, y - z * .85); cx.lineTo(x + z * .45, y - z * .5); cx.lineTo(x + z * .8, y - z * .3); cx.lineTo(x + z, base); cx.closePath();
    };
    DM.paintFill(cx, G, s.o, x, y, z, rock, s.id, true);
    cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(.06, z * .1); cx.lineJoin = 'round'; rock(); cx.stroke();
    // le crepe nella roccia
    cx.strokeStyle = 'rgba(0,0,0,.35)'; cx.lineWidth = z * .06; cx.beginPath();
    cx.moveTo(x - z * .5, y - z * .55); cx.lineTo(x - z * .55, y - z * .2); cx.moveTo(x + z * .45, y - z * .5); cx.lineTo(x + z * .55, y - z * .15); cx.stroke();
    // la bocca della grotta
    cx.fillStyle = '#17110c'; cx.beginPath();
    cx.moveTo(x - z * .48, base); cx.quadraticCurveTo(x - z * .5, y - z * .25, x, y - z * .3); cx.quadraticCurveTo(x + z * .5, y - z * .25, x + z * .48, base); cx.closePath(); cx.fill();
    if (detail) {   // ingrandendo: due occhi gialli nel buio (se dentro dorme il Drago, sono chiusi)
      const sleep = G.units.some(u => u.o === s.o && u.zz && Math.hypot(u.x - x, u.y - y) <= (DM.LAIR_R || .3));
      cx.fillStyle = '#ffd23f'; cx.strokeStyle = '#ffd23f'; cx.lineWidth = z * .05;
      [-1, 1].forEach(k => {
        const ex = x + k * z * .14, ey = y + z * .15;
        if (sleep) { cx.beginPath(); cx.moveTo(ex - z * .07, ey); cx.quadraticCurveTo(ex, ey + z * .05, ex + z * .07, ey); cx.stroke(); }
        else { cx.beginPath(); cx.ellipse(ex, ey, z * .07, z * .04, 0, 0, 7); cx.fill(); }
      });
    }
    DM.metalGlint(cx, G, s.o, x, y, z, s.id);
  };

  // ---- una truppa o un esercito (usato anche dalle animazioni) ----
  DM.unitRadius = (u, Z) => { const ur = Math.max(.42, 7 / Z); return u.g ? ur * 1.3 : ur; };
  DM.drawUnit = function (cx, G, u, Z, detail, o) {
    o = o || {};
    const pc = DM.PLAYER_COLORS, ur = Math.max(.42, 7 / Z);
    if (DM.TROOPS[u.t] && DM.TROOPS[u.t].zombie) {   // modalità Zombie: lo zombi nel suo pallino verde (il Boss viola e a punte)
      cx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
      DM.drawZombie(cx, u.t, u.x, u.y, u.t === 'B' ? ur * 1.35 : u.t === 'G' ? ur * 1.12 : ur);
      cx.globalAlpha = 1; return;
    }
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.globalAlpha = (o.moved ? .55 : 1) * (o.alpha === undefined ? 1 : o.alpha);
    if (u.g && DM.bannerOf && DM.bannerOf(G, u.o) && DM.armyOf(G, u).filter(v => v.t === 'S').length >= 10) {   // premio Fanteria: lo stendardo
      const r = ur * 1.3, bx = u.x + r * .55, top = u.y - r * 2.1, w = r * 1.1, h = r * .7;
      cx.strokeStyle = '#5a3a1e'; cx.lineWidth = r * .1; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(bx, u.y - r * .6); cx.lineTo(bx, top); cx.stroke();
      cx.fillStyle = '#ffd54a'; cx.beginPath(); cx.arc(bx, top, r * .1, 0, 7); cx.fill();
      cx.fillStyle = pc[u.o]; cx.strokeStyle = '#fff'; cx.lineWidth = r * .07;
      cx.beginPath(); cx.moveTo(bx, top + r * .1); cx.quadraticCurveTo(bx + w * .5, top, bx + w, top + r * .1); cx.lineTo(bx + w * .82, top + r * .1 + h / 2); cx.lineTo(bx + w, top + r * .1 + h);
      cx.quadraticCurveTo(bx + w * .5, top + h, bx, top + r * .1 + h); cx.closePath(); cx.fill(); cx.stroke();
      const sx = bx + w * .4, sy = top + r * .1 + h / 2, sr = h * .3;
      cx.fillStyle = '#fff'; cx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? sr * .45 : sr; cx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } cx.closePath(); cx.fill();
    }
    const R0 = u.g ? ur * 1.3 : ur;   // bronzo e argento metallici, lava e ghiaccio animati
    DM.paintFill(cx, G, u.o, u.x, u.y, R0, () => { cx.beginPath(); cx.arc(u.x, u.y, R0, 0, 7); }, u.id, false);
    cx.strokeStyle = o.picked ? '#ffd54a' : u.g ? '#111' : '#fff';
    cx.lineWidth = o.picked ? ur * .4 : u.g ? ur * .35 : ur * .22;
    cx.beginPath(); cx.arc(u.x, u.y, R0, 0, 7); cx.stroke();
    if (u.id % 3 === 0) DM.metalGlint(cx, G, u.o, u.x, u.y, u.g ? ur * 1.3 : ur, u.id);   // il luccichio solo su qualcuno
    cx.fillStyle = '#fff'; cx.font = 'bold ' + ur + 'px sans-serif';
    // ingrandendo, al posto della lettera c'è il disegno della truppa (l'esercito tiene il numero)
    const sty = DM.troopStyle ? DM.troopStyle(G, u.o) : '';
    if (detail && Z >= 14 && !u.g) DM.drawTroopIcon(cx, u.t, u.x, u.y, ur * .9, sty, pc[u.o]);
    else cx.fillText(u.g ? String(u.an) : u.t === 'E' && DM.planeEra && DM.planeEra(G) ? 'Ae' : DM.TROOPS[u.t].label, u.x, u.y + .02);
    if (detail && Z >= 14 && u.g) {   // nell'esercito: piccolo disegno della truppa più forte
      const best = DM.armyOf(G, u).sort((a, b) => DM.TROOPS[b.t].hp - DM.TROOPS[a.t].hp)[0];
      const bx = u.x - ur * 1.05, by = u.y + ur * 1.05;
      cx.fillStyle = pc[u.o]; cx.strokeStyle = '#111'; cx.lineWidth = ur * .12;
      cx.beginPath(); cx.arc(bx, by, ur * .55, 0, 7); cx.fill(); cx.stroke();
      DM.drawTroopIcon(cx, best.t, bx, by, ur * .45, sty, pc[u.o]);
    }
    if (u.t === 'U' && !u.rv) {   // il sottomarino nascosto agli avversari: bordo tratteggiato
      cx.setLineDash([ur * .3, ur * .25]); cx.strokeStyle = '#111'; cx.lineWidth = ur * .18; cx.beginPath(); cx.arc(u.x, u.y, ur * 1.15, 0, 7); cx.stroke(); cx.setLineDash([]);
    }
    // Medioevo: i Maghi in groppa al Drago si vedono, piccoli, sopra il Drago (si possono colpire)
    const riders = DM.TROOPS[u.t].riders ? G.units.filter(v => v.carried === u.id) : [];
    riders.forEach((v, i) => {
      const a = -Math.PI / 2 + (i - (riders.length - 1) / 2) * .75, rr = ur * .48, rx = u.x + Math.cos(a) * ur * 1.05, ry = u.y + Math.sin(a) * ur * 1.05;
      cx.fillStyle = pc[v.o]; cx.strokeStyle = '#fff'; cx.lineWidth = ur * .1;
      cx.beginPath(); cx.arc(rx, ry, rr, 0, 7); cx.fill(); cx.stroke();
      if (detail && Z >= 14) DM.drawTroopIcon(cx, v.t, rx, ry, rr * .9, sty, pc[v.o]);
      else { cx.fillStyle = '#fff'; cx.font = 'bold ' + (rr * .9) + 'px sans-serif'; cx.fillText(DM.TROOPS[v.t].label, rx, ry + .01); }
    });
    if (u.zz) {   // il Drago dorme nella Tana
      cx.save(); cx.font = 'bold ' + (ur * .7) + 'px sans-serif'; cx.lineWidth = ur * .14; cx.strokeStyle = '#111'; cx.fillStyle = '#fff';
      [['z', 1, -.9, .7], ['Z', 1.45, -1.45, 1]].forEach(([c, dx, dy, k]) => { cx.font = 'bold ' + (ur * .7 * k) + 'px sans-serif'; cx.strokeText(c, u.x + ur * dx, u.y + ur * dy); cx.fillText(c, u.x + ur * dx, u.y + ur * dy); });
      cx.restore();
    }
    const badge = !G.bat ? '' : (G.bat.hist && DM.histBadge ? DM.histBadge(G, u) : '') || (G.bat.siege && DM.siegeBadge ? DM.siegeBadge(G, u) : '');   // (🧪 Assedio: la scala)
    if (badge) {   // 🧪 Battaglie storiche: un segno sopra la truppa (a Zama la tromba sopra l'Elefante in panico)
      const br = ur * .85, bx = u.x + ur * .9, by = u.y - ur * 1.25;
      cx.fillStyle = '#fff8e1'; cx.strokeStyle = '#c62828'; cx.lineWidth = ur * .12;
      cx.beginPath(); cx.arc(bx, by, br, 0, 7); cx.fill(); cx.stroke();
      cx.fillStyle = '#111'; cx.font = (br * 1.25) + 'px sans-serif'; cx.fillText(badge, bx, by + br * .08);
    }
    const on = riders.length ? 0 : G.units.filter(v => v.carried && DM.armyOf(G, u).some(w => w.id === v.carried)).length;
    if (on) {   // quante truppe a bordo
      const bx = u.x + ur * .95, by = u.y - ur * .95;
      cx.fillStyle = '#111'; cx.beginPath(); cx.arc(bx, by, ur * .55, 0, 7); cx.fill();
      cx.fillStyle = '#fff'; cx.font = 'bold ' + (ur * .7) + 'px sans-serif'; cx.fillText(String(on), bx, by + .01);
    }
    cx.globalAlpha = 1;
  };

  // ui: {sel, pick, mode, cede}, view: {sheets, biomes, terr, units}
  // 🎯 chi non può tirare troppo vicino (il Lanciarazzi multiplo), idea del giocatore: si vede come un mortaio. { min, max, only } o null.
  // only: nell'esercito tirano solo truppe così (se no, da vicino spara chi può). scale: le misure dentro l'assedio (js/zoom.js)
  DM.deadZone = function (G, u, scale) {
    const A = DM.armyOf(G, u).filter(v => DM.TROOPS[v.t].dmg > 0), L = A.filter(v => DM.TROOPS[v.t].minRange), k = scale || 1;
    return L.length ? { min: Math.max(...L.map(v => DM.TROOPS[v.t].minRange)) / k, max: Math.max(...L.map(v => DM.stat(G, v)[1])) / k, only: L.length === A.length } : null;
  };
  // full (mentre si spara): chiaro dove arriva, rosso scuro in mezzo dove non arriva. Se no solo i due cerchi rossi
  DM.drawDeadZone = function (cx, x, y, z, full, lw) {
    if (!(z.max > z.min)) return;
    cx.save(); cx.setLineDash([]);
    if (full) {
      cx.fillStyle = 'rgba(255,255,255,.22)'; cx.beginPath(); cx.arc(x, y, z.max, 0, Math.PI * 2); cx.closePath(); cx.moveTo(x + z.min, y); cx.arc(x, y, z.min, 0, Math.PI * 2); cx.fill('evenodd');
      if (z.only) { cx.fillStyle = 'rgba(140,10,10,.42)'; cx.beginPath(); cx.arc(x, y, z.min, 0, Math.PI * 2); cx.fill(); }
    }
    cx.lineWidth = full ? lw * 1.4 : lw; cx.strokeStyle = '#ff4d4d'; cx.globalAlpha = full ? 1 : .8;
    cx.beginPath(); cx.arc(x, y, z.min, 0, Math.PI * 2); cx.stroke();
    if (!full) { cx.setLineDash([lw * 5, lw * 4]); cx.beginPath(); cx.arc(x, y, z.max, 0, Math.PI * 2); cx.stroke(); }
    cx.restore();
  };
  DM.draw = function (cv, G, ui, view, Z) {
    const cx = DM.sizeCanvas(cv, Z), pc = DM.PLAYER_COLORS, px = 1 / Z;   // px = un pixel in cm
    const gm = DM.weatherMap ? DM.weatherMap(G) : G.map;   // col gelo, il caldo, la tempesta… il terreno cambia aspetto (le regole guardano G.map)
    if (gm === G.map && cacheWx.map) Object.assign(cacheWx, { map: null, ver: -1 }), ['bio', 'plain'].forEach(k => Object.defineProperty(cacheWx, k, { configurable: true, enumerable: true, value: null }));   // finito: si libera la memoria
    const imgs = baseImages(gm), theme = view.biomes ? DM.mapTheme() : '', th = theme ? themedImages(gm, theme) : null;
    cx.imageSmoothingEnabled = true;
    cx.drawImage(th ? th.bio : view.biomes ? imgs.bio : imgs.plain, 0, 0, DM.W, DM.H);
    // dettagli del terreno quando si ingrandisce (compaiono piano piano da 10 a 18 pixel per cm)
    const detail = view.detail !== false;   // opzione "Dettagli quando ingrandisci"
    if (detail && view.biomes && Z >= 10) {
      cx.globalAlpha = Math.min(1, (Z - 10) / 8);
      cx.drawImage(th ? th.det : DM.detailLayer(gm), 0, 0, DM.W, DM.H);
      cx.globalAlpha = 1;
    }
    if (G.regni && view.biomes && DM.seaLayer) { const L = DM.seaLayer(G, DM.viewer ? DM.viewer(G) : G.p); if (L) cx.drawImage(L, 0, 0, DM.W, DM.H); }   // 🧪 👑 il mare di Regni
    if (G.regni && view.biomes && DM.seasonLayer) { const L = DM.seasonLayer(G); if (L) cx.drawImage(L, 0, 0, DM.W, DM.H); }   // 🧪 👑 la stagione
    if (gm !== G.map && DM.groundWeather) DM.groundWeather(cx, G, px);   // lastre di ghiaccio, crepe, dune
    if (view.terr || G.scen) cx.drawImage(territoryImage(G, view.terr ? 110 : 70), 0, 0, DM.W, DM.H);   // negli scenari gli stati si vedono sempre (più leggeri)
    // 🧪 la Battaglia: l'ombra su quello che le truppe di chi guarda non vedono (le truppe nemiche lì dentro non si vedono)
    if (G.bat && !G.bat.dep && G.phase === 'play' && DM.battleFog) {
      const F = DM.battleFog(G, DM.viewer ? DM.viewer(G) : G.p);
      if (F.img !== true) {
        if (!F.img) {
          const c = document.createElement('canvas'); c.width = F.W; c.height = F.H;
          const g = c.getContext('2d'), im = g.createImageData(F.W, F.H);
          for (let k = 0; k < F.vis.length; k++) if (!F.vis[k]) { im.data[k * 4] = 28; im.data[k * 4 + 1] = 34; im.data[k * 4 + 2] = 52; im.data[k * 4 + 3] = 110; }
          g.putImageData(im, 0, 0); F.img = c;
        }
        cx.imageSmoothingEnabled = true; cx.drawImage(F.img, 0, 0, F.W * F.C, F.H * F.C);
      }
    }
    // 🧪 la Battaglia: le zone di partenza (durante lo schieramento tutte, più forte quella di chi schiera; poi solo mentre si mette un rinforzo)
    if (G.bat && G.phase === 'play' && DM.battleZone && (G.bat.dep || ui.spawn)) {
      G.players.forEach((q, o) => {
        if (q.out || (!G.bat.dep && o !== G.p)) return;
        const on = o === G.p;
        (DM.battleZones ? DM.battleZones(G, o) : [DM.battleZone(G, o)]).forEach(r => {
          cx.globalAlpha = on ? .28 : .12; cx.fillStyle = pc[o];
          const poly = () => { cx.beginPath(); r.poly.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); };   // l'Assedio: dentro le mura
          if (r.poly) { poly(); cx.fill(); } else if (r.circle) { cx.beginPath(); cx.arc(r.cx, r.cy, r.circle, 0, 7); cx.fill(); } else cx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
          cx.globalAlpha = on ? .95 : .5; cx.strokeStyle = pc[o]; cx.lineWidth = on ? .12 : .07; cx.setLineDash(on ? [] : [.35, .25]);
          if (r.poly) { poly(); cx.stroke(); } else if (r.circle) { cx.beginPath(); cx.arc(r.cx, r.cy, r.circle - .06, 0, 7); cx.stroke(); } else cx.strokeRect(r.x0 + .06, r.y0 + .06, r.x1 - r.x0 - .12, r.y1 - r.y0 - .12);
          cx.setLineDash([]); cx.globalAlpha = 1;
        });
      });
    }
    if (view.sheets) {
      cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = .08; cx.setLineDash([.4, .3]);
      const nx = Math.round(DM.W / 30), ny = Math.round(DM.H / 21), sw = DM.W / nx, sh = DM.H / ny;   // fogli A4 da 30 × 21 cm: 4 nella mappa normale, 9 nella 90 × 63, 16 nella 120 × 84
      cx.beginPath();
      for (let i = 1; i < nx; i++) { cx.moveTo(i * sw, 0); cx.lineTo(i * sw, DM.H); }
      for (let j = 1; j < ny; j++) { cx.moveTo(0, j * sh); cx.lineTo(DM.W, j * sh); }
      cx.stroke();
      cx.setLineDash([]);
      cx.fillStyle = 'rgba(255,255,255,.9)'; cx.font = 'bold .9px sans-serif'; cx.textAlign = 'left'; cx.textBaseline = 'top';
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) cx.fillText('Foglio ' + (j * nx + i + 1), i * sw + .4, j * sh + .4);
    }
    if (view.grid) {
      // quadretti da 1 cm, più marcati ogni 5 cm, con i numeri ai bordi
      for (let i = 1; i < Math.max(DM.W, DM.H); i++) {
        const strong = i % 5 === 0;
        cx.strokeStyle = strong ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.2)';
        cx.lineWidth = (strong ? 1.5 : 1) * px;
        cx.beginPath();
        if (i < DM.W) { cx.moveTo(i, 0); cx.lineTo(i, DM.H); }
        if (i < DM.H) { cx.moveTo(0, i); cx.lineTo(DM.W, i); }
        cx.stroke();
      }
      cx.fillStyle = 'rgba(0,0,0,.7)'; cx.font = 'bold ' + Math.max(.35, 10 * px) + 'px sans-serif';
      cx.textAlign = 'center'; cx.textBaseline = 'top';
      for (let i = 5; i < DM.W; i += 5) cx.fillText(String(i), i, .1);
      cx.textAlign = 'left'; cx.textBaseline = 'middle';
      for (let i = 5; i < DM.H; i += 5) cx.fillText(String(i), .1, i);
    }
    cx.textAlign = 'center'; cx.textBaseline = 'middle';

    // aree radioattive
    // l'aspetto cambia con lo stile di chi ha lanciato la Superbomba (le regole sono le stesse)
    const RAD = { '': ['rgba(120,220,40,.45)', '#9be82a', null], vichingo: ['rgba(55,65,90,.5)', '#9fd8ff', '#dff4ff'], maghi: ['rgba(150,80,220,.42)', '#e2b8ff', '#fff'],
      miniera: ['rgba(105,135,60,.5)', '#c7e05a', '#3e3227'], mercanti: ['rgba(230,190,60,.42)', '#ffe066', '#fff6b0'], tribu: ['rgba(90,80,75,.5)', '#ff9a3c', '#ff7a1a'] };
    G.rad.forEach(z => {
      if (z.until <= G.round) return;
      const st = z.o !== undefined && DM.troopStyle ? DM.troopStyle(G, z.o) : '', [fill, edge, dot] = RAD[st] || RAD[''];
      cx.fillStyle = fill; cx.beginPath(); cx.arc(z.x, z.y, z.r, 0, 7); cx.fill();
      if (dot) {   // puntini dentro: scintille, stelline, sassolini, monete, braci
        cx.fillStyle = dot;
        for (let i = 0; i < 14; i++) { const a = i * 2.4 + z.x, d = z.r * (.15 + ((i * 37) % 10) / 12), r = z.r * (.03 + (i % 3) * .015); cx.beginPath(); cx.arc(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d, r, 0, 7); cx.fill(); }
      }
      cx.strokeStyle = edge; cx.lineWidth = Math.max(.05, 2 * px); cx.setLineDash([z.r * .15, z.r * .1]); cx.beginPath(); cx.arc(z.x, z.y, z.r, 0, 7); cx.stroke(); cx.setLineDash([]);
    });
    // cessione in corso
    const cd = ui.cede;
    if (cd && cd.cells) { cx.fillStyle = 'rgba(214,36,159,.35)'; cd.cells.forEach(i => { const c = DM.cellCenter(i); cx.fillRect(c[0] - .125, c[1] - .125, .25, .25); }); }
    if (cd && cd.pts.length) {
      cx.strokeStyle = '#d6249f'; cx.lineWidth = Math.max(.12, 2 * px); cx.setLineDash([.3, .2]);
      cx.beginPath(); cd.pts.forEach((q, i) => i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1])); cx.stroke(); cx.setLineDash([]);
      cd.pts.forEach(q => { cx.fillStyle = '#d6249f'; cx.beginPath(); cx.arc(q[0], q[1], Math.max(.18, 4 * px), 0, 7); cx.fill(); });
    }
    // 🧪 👑 Regni: Campi e Allevamenti, da lontano una macchia di campagna colorata
    if (G.fields && DM.drawField) G.fields.forEach(f => DM.drawField(cx, f, false));
    // ponti e strade
    G.bridges.forEach(r => {
      cx.lineCap = 'butt'; cx.strokeStyle = r.lv === 2 ? '#444' : '#8a6b3b'; cx.lineWidth = r.lv === 2 ? .34 : .28;
      cx.beginPath(); cx.moveTo(r.x1, r.y1); cx.lineTo(r.x2, r.y2); cx.stroke();
      cx.setLineDash([.15, .1]); cx.strokeStyle = pc[r.o] || '#e8e2cc'; cx.lineWidth = .08; cx.stroke(); cx.setLineDash([]);
    });
    // moli dei Porti: dove le truppe scese dalle navi camminano fino a terra
    G.sites.forEach(s => {
      const d = s.k === 'porto' && DM.dockOf(G, s);
      if (!d) return;
      cx.lineCap = 'round'; cx.strokeStyle = '#7a5a33'; cx.lineWidth = .2;
      cx.beginPath(); cx.moveTo(s.x, s.y); cx.lineTo(d[0], d[1]); cx.stroke();
    });
    // strade: si disegnano solo sulla terra (sull'acqua c'è il ponte)
    G.roads.forEach(r => {
      if (!r.parts) {
        const L = Math.hypot(r.x2 - r.x1, r.y2 - r.y1), n = Math.max(1, Math.ceil(L / .05)), parts = [];
        let on = null;
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = r.x1 + (r.x2 - r.x1) * t, y = r.y1 + (r.y2 - r.y1) * t, k = DM.bAt(G, x, y);
          const land = k && !DM.WATER.includes(k);
          if (land && !on) on = [x, y, x, y];
          if (land) { on[2] = x; on[3] = y; }
          if (!land && on) { parts.push(on); on = null; }
        }
        if (on) parts.push(on);
        Object.defineProperty(r, 'parts', { value: parts, enumerable: false, writable: true });   // non finisce nel salvataggio
      }
      cx.lineCap = 'round';
      r.parts.forEach(([x1, y1, x2, y2]) => {
        cx.strokeStyle = '#5b4a3a'; cx.lineWidth = .24;
        cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
        cx.strokeStyle = pc[r.o] || '#b9b0a3'; cx.lineWidth = .1; cx.stroke();   // grigia: unisce edifici di due giocatori diversi, non la usa nessuno
      });
      if (DM.roadWeather) DM.roadWeather(cx, G, r.parts);   // strade allagate
    });
    // Classico: mura (pezzi da 1 cm) e mine (le vede solo chi le ha posate, nel suo turno)
    // 🧪 Assedio: la piazza della città (entro 2 cm dal centro)
    if (G.bat && G.bat.siege && DM.SIEGE_PLAZA) {
      const S = G.bat.siege;
      cx.setLineDash([.3, .22]); cx.strokeStyle = 'rgba(255,214,90,.9)'; cx.lineWidth = Math.max(.06, 2 * px);
      cx.beginPath(); cx.arc(S.cx, S.cy, DM.SIEGE_PLAZA, 0, 7); cx.stroke(); cx.setLineDash([]);
    }
    if (G.bat && G.bat.hist && DM.histDraw) DM.histDraw(G, cx, px);   // 🧪 Battaglie storiche: il sentiero e la linea d'arrivo
    if (G.bat && G.bat.siege && DM.siegeArtUnder) DM.siegeArtUnder(cx, G);   // 🧪 Assedio: le macerie delle brecce (siegeart.js)
    (G.walls || []).forEach(w => {
      if (w.now && DM.siegeNowPiece) {   // 🧪 l'Assedio moderno: barriere di cemento, posti di blocco e bunker (siegeart.js)
        DM.siegeNowPiece(cx, w, pc[w.o]);
        if (ui.selW === w) { cx.strokeStyle = '#ffd54a'; cx.lineWidth = Math.max(.08, 2 * px); cx.beginPath(); cx.arc(w.x, w.y, .7, 0, 7); cx.stroke(); }
        return;
      }
      cx.lineCap = 'butt';
      cx.strokeStyle = '#3d3329'; cx.lineWidth = w.tower ? .46 : .32; cx.beginPath(); cx.moveTo(w.x1, w.y1); cx.lineTo(w.x2, w.y2); cx.stroke();
      cx.strokeStyle = w.up ? '#8fdcff' : w.gate ? '#9b6a35' : '#9a8a78'; cx.lineWidth = w.tower ? .32 : .2; cx.stroke();
      if (w.gate) { cx.strokeStyle = '#5a3a1a'; cx.lineWidth = .05; cx.setLineDash([.12, .1]); cx.stroke(); cx.setLineDash([]); }   // le assi della porta
      if (w.pet) {   // 🧪 Assedio: il petardo sulla porta (una campana scura); con la miccia accesa, la scintilla
        cx.fillStyle = '#2b2b2b'; cx.beginPath(); cx.moveTo(w.x - .16, w.y + .14); cx.quadraticCurveTo(w.x - .16, w.y - .2, w.x, w.y - .2); cx.quadraticCurveTo(w.x + .16, w.y - .2, w.x + .16, w.y + .14); cx.closePath(); cx.fill();
        cx.strokeStyle = '#c9a227'; cx.lineWidth = .04; cx.beginPath(); cx.moveTo(w.x, w.y - .2); cx.quadraticCurveTo(w.x + .1, w.y - .34, w.x + .2, w.y - .3); cx.stroke();
        if (w.pet.lit) { cx.fillStyle = '#ff9800'; cx.beginPath(); cx.arc(w.x + .22, w.y - .31, .08, 0, 7); cx.fill(); cx.fillStyle = '#ffeb3b'; cx.beginPath(); cx.arc(w.x + .22, w.y - .31, .04, 0, 7); cx.fill(); }
      }
      if (w.tower) { cx.fillStyle = '#7d6e5e'; cx.strokeStyle = '#3d3329'; cx.lineWidth = .06; cx.fillRect(w.x - .3, w.y - .3, .6, .6); cx.strokeRect(w.x - .3, w.y - .3, .6, .6); }
      cx.strokeStyle = pc[w.o]; cx.lineWidth = .07; cx.beginPath(); cx.moveTo(w.x1, w.y1); cx.lineTo(w.x2, w.y2); cx.stroke();
      if (ui.selW === w) { cx.strokeStyle = '#ffd54a'; cx.lineWidth = Math.max(.08, 2 * px); cx.beginPath(); cx.arc(w.x, w.y, .7, 0, 7); cx.stroke(); }
    });
    if (G.bat && G.bat.siege && DM.siegeArtOver) DM.siegeArtOver(cx, G, px);   // 🧪 Assedio: crepe (e, senza animazioni, fuoco e bandiere)
    const me = DM.viewer ? DM.viewer(G) : G.p;   // chi guarda (online: il mio posto, anche quando tocca a un altro)
    (G.mines || []).filter(m => m.o === me || (DM.allied && DM.allied(G, me, m.o))).forEach(m => {
      cx.setLineDash([.12, .1]); cx.strokeStyle = 'rgba(200,30,30,.6)'; cx.lineWidth = Math.max(.04, px); cx.beginPath(); cx.arc(m.x, m.y, DM.MINE_R || .75, 0, 7); cx.stroke(); cx.setLineDash([]);
      cx.fillStyle = '#1b1b1b'; cx.beginPath(); cx.arc(m.x, m.y, .2, 0, 7); cx.fill();
      cx.fillStyle = m.air ? '#8fdcff' : '#e0372b'; cx.beginPath(); cx.arc(m.x, m.y, .08, 0, 7); cx.fill();
    });
    // Polvere da sparo: i tesori. Tutti vedono il cerchio tratteggiato; chi l'ha scoperto con la Mongolfiera (o un alleato) vede il forziere
    if (G.treasures && G.treasures.length) {
      const seen = DM.treasuresSeenBy ? DM.treasuresSeenBy(G, me) : [], R0 = (DM.TREASURE && DM.TREASURE.circle) || 2.5;
      G.treasures.forEach(t => {
        cx.fillStyle = 'rgba(255,214,90,.12)'; cx.beginPath(); cx.arc(t.cx, t.cy, R0, 0, 7); cx.fill();
        cx.setLineDash([.35, .25]); cx.strokeStyle = 'rgba(150,100,10,.9)'; cx.lineWidth = Math.max(.06, 2 * px); cx.beginPath(); cx.arc(t.cx, t.cy, R0, 0, 7); cx.stroke(); cx.setLineDash([]);
        if (!seen.includes(t)) { cx.font = 'bold ' + Math.max(.8, 18 * px) + 'px sans-serif'; cx.fillStyle = 'rgba(120,80,0,.75)'; cx.fillText('?', t.cx, t.cy); }
      });
      seen.forEach(t => {
        const r = Math.max(.35, 9 * px);
        cx.fillStyle = 'rgba(255,240,170,.9)'; cx.strokeStyle = '#8a5a00'; cx.lineWidth = Math.max(.05, 1.5 * px);
        cx.beginPath(); cx.arc(t.x, t.y, r, 0, 7); cx.fill(); cx.stroke();
        cx.font = (r * 1.4) + 'px sans-serif'; cx.fillText('💰', t.x, t.y + r * .05);
      });
    }
    // edifici (prima quelli normali, poi quelli dentro le città, sopra); quelli che stanno nascendo li disegna l'animazione
    const hid = DM.FX ? DM.FX.hidden : { u: new Set(), s: new Set() };
    G.sites.filter(s => !s.par).forEach(s => {
      if (hid.s.has(s.id)) return;
      DM.drawSite(cx, G, s, Z, detail);
      if (ui.selB === s) {
        const sz = Math.max(1, 6 * px);
        cx.strokeStyle = '#ffd54a'; cx.lineWidth = Math.max(.12, 3 * px); cx.beginPath(); cx.arc(s.x, s.y, .9 * sz, 0, 7); cx.stroke();
      }
    });
    if (G.regni && DM.drawFoodBadges) DM.drawFoodBadges(cx, G, Z);   // 🧪 👑 Regni: la scorta di cibo delle tue città
    // i nomi degli edifici (quelli che hanno un nome), quando la mappa è abbastanza ingrandita
    if (Z >= 12) {
      cx.save();
      cx.font = '600 ' + (11 * px) + 'px Inter, system-ui, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'top';
      cx.lineJoin = 'round'; cx.lineWidth = 3 * px; cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.fillStyle = '#1d2633';
      G.sites.filter(s => s.name && !s.par && !hid.s.has(s.id)).forEach(s => {
        const y = s.y + .55 * Math.max(1, 6 * px);
        cx.strokeText(s.name, s.x, y); cx.fillText(s.name, s.x, y);
      });
      cx.restore();
    }
    if (ui.selB && ui.selB.par && G.sites.includes(ui.selB)) {   // edificio dentro una città: cerchio sulla città
      const s = ui.selB, sz = Math.max(1, 6 * px);
      cx.strokeStyle = '#ffd54a'; cx.lineWidth = Math.max(.12, 3 * px); cx.beginPath(); cx.arc(s.x, s.y, .9 * sz, 0, 7); cx.stroke();
    }
    // raggio del selezionato (movimento o gittata)
    const sel = ui.sel, dead = sel && G.units.includes(sel) && !(G.bat && G.bat.dep) ? DM.deadZone(G, sel) : null;
    if (dead) DM.drawDeadZone(cx, sel.x, sel.y, dead, ui.mode === 'shoot', 2 * px);
    if (sel && G.units.includes(sel) && !(G.bat && G.bat.dep)) {   // (🧪 Battaglia: durante lo schieramento non ci si muove)
      const A = DM.armyOf(G, sel);
      const r = ui.mode === 'shoot' ? Math.max(...A.map(q => DM.stat(G, q)[1])) : DM.moveLeft(G, sel) * Math.min(...A.map(q => DM.speedAt(G, q, q.x, q.y)));
      if (r > 0) { cx.setLineDash([.2, .2]); cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(.07, 1.5 * px); cx.beginPath(); cx.arc(sel.x, sel.y, r, 0, 7); cx.stroke(); cx.setLineDash([]); }
    }
    if (ui.selB && (ui.mode === 'bomb' || ui.mode === 'berry')) {
      const R = ui.mode === 'bomb' ? DM.bombRange(ui.selB, ui.bombKind) : DM.BERRY_RANGE[ui.selB.k];
      cx.setLineDash([.4, .3]); cx.strokeStyle = '#ff4d4d'; cx.lineWidth = Math.max(.08, 2 * px); cx.beginPath(); cx.arc(ui.selB.x, ui.selB.y, R, 0, 7); cx.stroke(); cx.setLineDash([]);
    }
    // truppe: un solo pallino per esercito, col numero (quelle in viaggio le disegna l'animazione)
    if (view.units) {
      const drawn = new Set();
      G.units.forEach(u => {
        if (u.carried || hid.u.has(u.id)) return;   // a bordo: non si vede, conta il numero sul veicolo
        if (DM.hiddenFrom && DM.hiddenFrom(G, u, me)) return;   // Classico: sottomarino nascosto a chi gioca adesso (online: a chi guarda)
        if (u.sg) {   // 🧪 👑 ⚔️ le truppe di un assedio: sulla mappa grande un unico grande esercito, col numero delle truppe
          const k = 's' + u.sg + ':' + u.o;
          if (drawn.has(k)) return; drawn.add(k);
          const A = G.units.filter(v => v.sg === u.sg && v.o === u.o && !v.carried), mx = A.reduce((t, v) => t + v.x, 0) / A.length, my = A.reduce((t, v) => t + v.y, 0) / A.length;
          const best = A.slice().sort((a, b) => DM.TROOPS[b.t].hp - DM.TROOPS[a.t].hp)[0], ur = Math.max(.42, 7 / Z);
          DM.drawUnit(cx, G, Object.assign({}, best, { x: mx, y: my, g: 0 }), Z, detail, { picked: !!(sel && sel.sg === u.sg && sel.o === u.o) });
          const bx = mx + ur * .95, by = my + ur * .95;
          cx.fillStyle = '#b71c1c'; cx.strokeStyle = '#fff'; cx.lineWidth = ur * .1; cx.beginPath(); cx.arc(bx, by, ur * .6, 0, 7); cx.fill(); cx.stroke();
          cx.fillStyle = '#fff'; cx.font = 'bold ' + (ur * .7) + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(String(A.length), bx, by + .01);
          return;
        }
        if (u.g) { if (drawn.has(u.g)) return; drawn.add(u.g); }
        const picked = (sel && (u === sel || (sel.g && u.g === sel.g))) || ui.pick.includes(u) || !!(ui.group && ui.group.includes(u));   // 🧪 Battaglia: anche il gruppo
        // mentre si muove una truppa le altre diventano quasi trasparenti (e non si possono toccare)
        const ghost = sel && !ui.mode && G.units.includes(sel) && !picked;
        DM.drawUnit(cx, G, u, Z, detail, { picked, moved: u.o === G.p && u.m, alpha: ghost ? .18 : undefined });
      });
    }
    if (G.bat && G.bat.siege && DM.siegeArtTop) DM.siegeArtTop(cx, G, px);   // 🧪 Assedio: le scale, sopra le pedine (siegeart.js)
    if (G.bat && G.bat.hist && DM.histDrawTop) DM.histDrawTop(cx);   // 🧪 Battaglie storiche: i nomi dei posti, sopra tutto
    if (DM.drawWeather) DM.drawWeather(cx, G, px);   // il buio della notte, sopra tutto (il resto del tempo: DM.weatherMap e js/fx.js)
    // Classico: le aree congelate, sopra le truppe (così quelle congelate si vedono "dentro il ghiaccio"), come un incantesimo: bordo luminoso, dentro azzurro trasparente con i fiocchi di neve
    (G.freezes || []).filter(z => z.until > G.round).forEach(z => {
      cx.save();
      const g = cx.createRadialGradient(z.x, z.y, z.r * .1, z.x, z.y, z.r);
      g.addColorStop(0, 'rgba(200,240,255,.30)'); g.addColorStop(.75, 'rgba(120,205,255,.38)'); g.addColorStop(1, 'rgba(80,180,255,.55)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(z.x, z.y, z.r, 0, 7); cx.fill();
      cx.shadowColor = '#bff0ff'; cx.shadowBlur = 12;
      cx.strokeStyle = '#e8fbff'; cx.lineWidth = Math.max(.07, 3 * px); cx.stroke();
      cx.shadowBlur = 0; cx.strokeStyle = '#4fb8ff'; cx.lineWidth = Math.max(.03, 1.2 * px); cx.beginPath(); cx.arc(z.x, z.y, z.r - Math.max(.07, 3 * px), 0, 7); cx.stroke();
      // fiocchi di neve sempre negli stessi posti (dipendono dal punto)
      cx.fillStyle = 'rgba(255,255,255,.9)'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      for (let i = 0; i < 9; i++) {
        const a = i * 2.39996 + z.x * 3.1, d = z.r * Math.sqrt((i + .5) / 9) * .82, f = z.r * (i % 3 === 0 ? .22 : .14);
        if (DM.drawIcon) DM.drawIcon(cx, '❄', z.x + Math.cos(a) * d, z.y + Math.sin(a) * d, f * 1.1, .9); else { cx.font = f + 'px sans-serif'; cx.fillText('❄', z.x + Math.cos(a) * d, z.y + Math.sin(a) * d); }
      }
      cx.restore();
    });
  };
})(globalThis.DM = globalThis.DM || {});
