// Damamondo – 🗺️ il generatore 7 (deciso il 18 e il 22 dicembre; per ora solo col 🧪 Laboratorio: senza, le partite nuove usano ancora il 6).
// Costruisce la terra nell'ordine in cui nasce davvero: masse di terra → forme speciali (penisole, promontori, golfi, baie,
// stretti) → coste seghettate → montagne → laghi (mai a meno di 1 cm dal mare) → fiumi che scendono dai monti al mare.
// I biomi (pianura, deserto, giungla…) li mette sopra js/map.js, come prima.
// Il risultato è map.g7: una casella ogni millimetro, 0 mare, 1 terra, 2 fiume o lago, 3 Montagna, 4 Alta montagna.
// ⚠️ Online ogni telefono si rifà la mappa dal numero: qui solo conti che danno lo stesso risultato su tutti i telefoni
// (+ − × ÷, radice e numeri a caso interi; niente seni, esponenziali o potenze). Nessun DOM qui.
(function (DM) {
  'use strict';
  const { MR } = DM;
  // jag = quanto sono seghettate le coste (0 poco, 1 medio, 2 tanto); land = quanta terra (poche, medie, tante isole)
  const G7 = DM.G7 = { jag: 1, amp: [.2, 1.1, 2.7], land: [.4, .28, .24], A: .085, M: [.11, .14, .15], lakeSea: 1, lakeMax: 1.7,
    lakes: [.5, .75, 1, 1.4, 1.9], rivers: [.5, .8, 1, 1.4, 1.8] };
  const sqrt = Math.sqrt, floor = Math.floor, min = Math.min, max = Math.max;

  function maker(seed) {
    const s0 = (seed % 4294967296 | 0) ^ Math.imul(floor(seed / 4294967296), 1540483477);
    const hash = (i, j, k) => {
      let n = s0 ^ Math.imul(i + 1013, 374761393) ^ Math.imul(j + 7919, 668265263) ^ Math.imul(k + 101, 1274126177);
      n = Math.imul(n ^ n >>> 15, 2246822519); n = Math.imul(n ^ n >>> 13, 3266489917); n ^= n >>> 16;
      return (n >>> 0) / 4294967296;
    };
    let c = 0;
    const rnd = (a = 0, b = 1) => a + (b - a) * hash(c++, 5, 77);
    const dir = (i, j, k) => { for (let t = 0; ; t++) { const x = hash(i, j, k + t * 131) * 2 - 1, y = hash(j, i, k + t * 131 + 57) * 2 - 1, d = x * x + y * y; if (d > .04 && d <= 1) { const l = sqrt(d); return [x / l, y / l]; } } };
    // rumore a gradienti (−0,7…0,7): curve in tutte le direzioni, senza le linee dritte del vecchio
    const noise = (f, k, w, h) => {
      const a = floor(w * f) + 2, b = floor(h * f) + 2, gx = new Float64Array(a * b), gy = new Float64Array(a * b);
      for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const d = dir(i, j, k); gx[j * a + i] = d[0]; gy[j * a + i] = d[1]; }
      return (x, y) => {
        x *= f; y *= f;
        const i = floor(x), j = floor(y), u = x - i, v = y - j, q = j * a + i, s = u * u * u * (u * (u * 6 - 15) + 10), t = v * v * v * (v * (v * 6 - 15) + 10);
        const A = gx[q] * u + gy[q] * v, B = gx[q + 1] * (u - 1) + gy[q + 1] * v, C = gx[q + a] * u + gy[q + a] * (v - 1), D = gx[q + a + 1] * (u - 1) + gy[q + a + 1] * (v - 1);
        return (A + (B - A) * s) * (1 - t) + (C + (D - C) * s) * t;
      };
    };
    const step = n => { c = n * 1e6; };   // ogni passo ha i suoi numeri: cambiare un passo non cambia tutti gli altri
    return { hash, rnd, noise, step, dir: () => dir(c++, 9, 33), int: (a, b) => a + floor(rnd() * (b - a + 1)) };
  }

  // la distanza (in millimetri, circa) da dove test è vero
  function dist(N, M, test) {
    const d = new Int32Array(N * M).fill(1e6);
    for (let k = 0; k < d.length; k++) if (test(k)) d[k] = 0;
    const at = (k, q, c) => { if (d[q] + c < d[k]) d[k] = d[q] + c; };
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (i) at(k, k - 1, 5); if (j) { at(k, k - N, 5); if (i) at(k, k - N - 1, 7); if (i < N - 1) at(k, k - N + 1, 7); } }
    for (let j = M - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { const k = j * N + i; if (i < N - 1) at(k, k + 1, 5); if (j < M - 1) { at(k, k + N, 5); if (i < N - 1) at(k, k + N + 1, 7); if (i) at(k, k + N - 1, 7); } }
    for (let k = 0; k < d.length; k++) d[k] = d[k] / 5;
    return d;
  }
  // i pezzi: [{ c: caselle, id }] e di chi è ogni casella (−1 = nessuno)
  function parts(N, M, test) {
    const own = new Int32Array(N * M).fill(-1), L = [], q = [];
    for (let k = 0; k < own.length; k++) {
      if (own[k] >= 0 || !test(k)) continue;
      const P = [], id = L.length; q.push(k); own[k] = id;
      while (q.length) {
        const z = q.pop(), x = z % N; P.push(z);
        for (const n of [x > 0 ? z - 1 : -1, x < N - 1 ? z + 1 : -1, z - N, z + N]) if (n >= 0 && n < own.length && own[n] < 0 && test(n)) { own[n] = id; q.push(n); }
      }
      L.push(P);
    }
    return { L, own };
  }

  DM.map7Setup = function (map) {
    const W = map.W, H = map.H, N = W * MR, M = H * MR, isl = map.opts.isl, hum = map.opts.hum, R = maker(map.seed), { rnd, int } = R;
    const amp = G7.amp[map.opts.jag === undefined ? G7.jag : map.opts.jag], F = new Float64Array(N * M).fill(-9), K = new Float32Array(N * M).fill(1);   // F: circa i cm dentro (+) o fuori (−) la costa
    const near = (a, x, y) => min(x, y, W - x, H - y) >= a, feats = map.g7f = [], ridges = [];
    const V = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -9 : F[floor(y * MR) * N + floor(x * MR)];

    // ---- 1. le masse di terra: ellissi, con le coste larghe curvate dal rumore ----
    const B = [];
    const blob = (x, y, a, b, d, sz) => { B.push({ x, y, a, b, c: d[0], s: d[1], sz: sz || b }); return B[B.length - 1]; };
    const free = (x, y, r, gap) => near(r * .8 + 1.2, x, y) && B.every(z => sqrt((z.x - x) * (z.x - x) + (z.y - y) * (z.y - y)) > (z.a + z.b) / 2 + r + gap);
    const spot = (r, gap, near2) => {
      for (let t = 0; t < 90; t++) { const p = near2 ? near2(t) : [rnd(2, W - 2), rnd(2, H - 2)]; if (free(p[0], p[1], r, gap)) return p; }
      return null;
    };
    const mass = (x, y, a, b, lobes) => {   // un continente: un'ellisse e i suoi pezzi intorno
      const d = R.dir(), m = blob(x, y, a, b, d), g = [m];
      for (let i = 0; i < lobes; i++) {
        const e = R.dir(), r = rnd(.6, .95), la = a * rnd(.4, .65), lb = b * rnd(.45, .75), px = x + (e[0] * d[0] * a - e[1] * d[1] * b) * r, py = y + (e[0] * d[1] * a + e[1] * d[0] * b) * r;
        g.push(blob(min(W - la * .8 - 1.5, max(la * .8 + 1.5, px)), min(H - lb - 1.5, max(lb + 1.5, py)), la, lb, R.dir(), b * .7));
      }
      g.forEach(z => { z.g = m; });
      return m;
    };
    const ridge = (x, y, d, len, w, bend) => {   // una catena di monti: una linea un po' curva
      const P = [];
      for (let t = -len / 2; t <= len / 2; t += .4) { const o = bend * (t * t / len); P.push([x + d[0] * t - d[1] * o, y + d[1] * t + d[0] * o]); }
      ridges.push({ P, w });
    };
    // un gruppo di isole: una o due medie (coi monti in mezzo), qualcuna lunga, tante piccole intorno
    const group = (x, y, big, small) => {
      const reach = 3 + big * 2.2;
      const round = r => () => { const e = R.dir(), q = rnd(.2, 1) * reach + r; return [x + e[0] * q, y + e[1] * q * .85]; };
      for (let i = 0; i < big; i++) {
        const long = rnd() < .35, a = long ? rnd(3, 4.8) : rnd(1.7, 3), b = long ? rnd(.9, 1.3) : a * rnd(.65, .9), p = i || !free(x, y, a * .8, .8) ? spot((a + b) / 2, .7, round(a)) : [x, y];
        if (!p) continue;
        const d = R.dir(); blob(p[0], p[1], a, b, d, b);
        if (rnd() < .8) ridge(p[0], p[1], d, a * rnd(1, 1.6), b * .42, rnd(-.5, .5));
      }
      for (let i = 0; i < small; i++) { const r = rnd() < .3 ? rnd(.7, 1.1) : rnd(.25, .65), p = spot(r, .35, round(r)); if (p) blob(p[0], p[1], r, r * rnd(.6, 1), R.dir(), r * .8); }
    };
    const masses = [];
    if (isl == 0) masses.push(mass(W / 2 + rnd(-5, 5), H / 2 + rnd(-3, 3), rnd(14, 17), rnd(9, 11.5), int(4, 5)));
    else if (isl == 1) for (let i = 0, n = int(2, 3); i < n; i++) { const a = rnd(6.5, 9), b = a * rnd(.6, .8), p = spot(a, 3.2); if (p) masses.push(mass(p[0], p[1], a, b, int(2, 3))); }
    const groups = isl == 0 ? int(2, 3) : isl == 1 ? int(3, 4) : int(6, 7);
    for (let i = 0; i < groups; i++) { const p = spot(isl == 2 ? 3 : 2, isl == 2 ? 2 : 1.4); if (p) group(p[0], p[1], isl == 2 ? int(1, 3) : int(1, 2), isl == 2 ? int(4, 7) : int(3, 5)); }

    const n1 = R.noise(.1, 1, W, H), n2 = R.noise(.24, 2, W, H), n3 = R.noise(.55, 3, W, H), n4 = R.noise(1.3, 6, W, H), wx = R.noise(.16, 4, W, H), wy = R.noise(.16, 5, W, H);
    B.forEach(z => {
      const ext = z.a * 1.6 + 7, sm = max(0, min(1, (2.4 - z.sz) / 1.2)) * z.sz, am = min(3.4, z.sz * .75), wr = min(2.2, z.sz * .5);
      for (let j = max(0, floor((z.y - ext) * MR)); j < min(M, (z.y + ext) * MR); j++) for (let i = max(0, floor((z.x - ext) * MR)); i < min(N, (z.x + ext) * MR); i++) {
        const x = (i + .5) / MR, y = (j + .5) / MR, dx = x - z.x + wx(x, y) * wr * 2, dy = y - z.y + wy(x, y) * wr * 2;
        const u = (dx * z.c + dy * z.s) / z.a, v = (dy * z.c - dx * z.s) / z.b, r = u * u + v * v;
        if (r > 16) continue;
        const f = (1 - sqrt(r)) * z.b + n1(x, y) * am + n2(x, y) * am * .75 + n3(x, y) * (am * .3 + sm * .9) + n4(x, y) * sm * .75;
        if (f > F[j * N + i]) { F[j * N + i] = f; K[j * N + i] = max(.12, min(1, z.sz / 2.6)); }   // K: le isole piccole crescono poco col livello del mare
      }
    });
    // il livello del mare: la terra che serve (il bordo della mappa resta mare)
    const edge = (i, j) => { const d = min(i, j, N - 1 - i, M - 1 - j) / MR; return d < 3 ? (3 - d) * (3 - d) * .45 : 0; };
    const val = [];
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const k = j * N + i; F[k] -= edge(i, j); if (!((i + j * 3) % 7)) val.push(F[k] / K[k]); }
    val.sort((a, b) => b - a);
    const lev = max(-1.8, min(1.8, val[floor(val.length * (G7.land[isl] + rnd(-.02, .02)))]));
    for (let k = 0; k < F.length; k++) F[k] -= lev * K[k];

    // ---- 2. le forme speciali ----
    const G = 5;   // le coste si cercano ogni mezzo centimetro
    const coast = () => {
      const L = [];
      for (let j = G * 4; j < M - G * 4; j += G) for (let i = G * 4; i < N - G * 4; i += G) {
        if (F[j * N + i] <= 0 || (F[j * N + i - G] > 0 && F[j * N + i + G] > 0 && F[(j - G) * N + i] > 0 && F[(j + G) * N + i] > 0)) continue;
        const x = i / MR, y = j / MR;   // verso il mare: dove F scende (guardando 1 cm intorno)
        let gx = 0, gy = 0;
        [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]].forEach(e => { const v = V(x + e[0] * 1.2, y + e[1] * 1.2); gx -= e[0] * v; gy -= e[1] * v; });
        const l = sqrt(gx * gx + gy * gy);
        if (l > .3) L.push([x, y, gx / l, gy / l]);
      }
      return L;
    };
    const stamp = (P, sign, from) => {   // P: cerchi [x, y, r]; sign 1 = terra, −1 = mare
      const x0 = min(...P.map(p => p[0] - p[2] - 2)), x1 = max(...P.map(p => p[0] + p[2] + 2)), y0 = min(...P.map(p => p[1] - p[2] - 2)), y1 = max(...P.map(p => p[1] + p[2] + 2));
      for (let j = max(0, floor(y0 * MR)); j < min(M, y1 * MR); j++) for (let i = max(0, floor(x0 * MR)); i < min(N, x1 * MR); i++) {
        const x = (i + .5) / MR, y = (j + .5) / MR; let f = -9;
        for (const p of P) { const dx = x - p[0], dy = y - p[1], v = p[2] - sqrt(dx * dx + dy * dy); if (v > f) f = v; }
        f += (from || 0) * n3(x, y); const k = j * N + i;
        if (sign > 0) { if (f - edge(i, j) > F[k]) F[k] = f - edge(i, j); } else if (-f < F[k]) F[k] = -f;
      }
    };
    const curve = (p, dx, dy, len, w0, w1, bend) => {
      const P = [];
      for (let t = -.6; t <= len + .01; t += .3) { const o = bend * t * t / len, q = max(0, t) / len; P.push([p[0] + dx * t - dy * o, p[1] + dy * t + dx * o, (w0 + (w1 - w0) * q) / 2 * (1 + .5 * n3(min(W - .1, max(0, p[0] + dx * t)), min(H - .1, max(0, p[1] + dy * t))))]); }
      return P;
    };
    const apart = (x, y, d) => feats.every(f => (f.x - x) * (f.x - x) + (f.y - y) * (f.y - y) > d * d);
    // prova fino a tries posti sulla costa: make rende i cerchi, o null se lì non ci sta
    const put = (k, n, tries, gap, make) => {
      for (let i = 0; i < n; i++) {
        const L = coast();
        for (let t = 0; t < tries && L.length; t++) {
          const p = L[floor(rnd() * L.length)]; if (!apart(p[0], p[1], gap)) continue;
          const z = make(p); if (!z) continue;
          stamp(z.P, z.sign, .5); feats.push({ k, x: p[0], y: p[1], len: z.len, w: z.w, P: z.P });
          if (z.ridge) ridges.push({ P: z.P.slice(1, -3), w: z.w * .3 });
          break;
        }
      }
    };
    const outward = (len, w, tipGap, base) => p => {
      if (V(p[0] - p[2] * 1.5, p[1] - p[3] * 1.5) < base) return null;
      const P = curve(p, p[2], p[3], len, w, w * rnd(.5, .75), rnd(-.45, .45));
      for (let i = 0; i < P.length; i++) { const q = P[i]; if (!near(1.6, q[0], q[1]) || (i > 7 && V(q[0], q[1]) > -.5)) return null; }
      const e = P[P.length - 1]; if (V(e[0], e[1]) > -tipGap) return null;
      return { P, sign: 1, len, w };
    };
    const inward = (len, w, wall) => p => {
      const P = curve(p, -p[2], -p[3], len, w, w * rnd(.45, .7), rnd(-.4, .4));
      for (let i = 5; i < P.length; i++) if (V(P[i][0], P[i][1]) < (i < 9 ? .3 : P[i][2] + wall)) return null;
      return { P, sign: -1, len, w };
    };
    const big = isl == 0 ? 1 : isl == 1 ? .7 : .35, want = (a, b) => Math.round(rnd(a, b) * big);
    put('penisola', max(1, want(1, 3.4)), 160, 7, p => { const len = rnd(4, 8), z = outward(len, rnd(1.7, 3), 1.1, isl == 2 ? .5 : 1)(p); if (z) z.ridge = true; return z; });
    put('golfo', want(1, 3.4), 160, 6, p => inward(rnd(3, 6), rnd(1.3, 2.3), .9)(p));
    put('promontorio', max(2, want(2, 5)), 60, 4, p => outward(rnd(1.2, 3), rnd(.9, 1.7), .6, .5)(p));
    put('baia', max(2, want(2, 5)), 60, 3.2, p => { const w = rnd(1, 2); return inward(w * .55, w, .5)(p); });
    // ↔️ lo stretto: taglia in due una terra grande, da costa a costa
    const nStr = isl == 0 ? int(0, 2) : isl == 1 ? int(0, 1) : 0;
    put('stretto', nStr, 160, 4, p => {
      const e = R.dir(), dx0 = -p[2] + e[0] * .5, dy0 = -p[3] + e[1] * .5, l = sqrt(dx0 * dx0 + dy0 * dy0), dx = dx0 / l, dy = dy0 / l;
      let len = 0; while (len < 10 && (len < 1 || V(p[0] + dx * len, p[1] + dy * len) > 0)) len += .3;
      if (len < 3 || len > 9.5) return null;
      const w = rnd(.7, 1.4), P = curve(p, dx, dy, len + .9, w, w, 0), cut = new Uint8Array((N / G) * (M / G)), n = N / G, m = M / G;
      P.forEach(q => { for (let j = floor((q[1] - 1) * 2); j <= (q[1] + 1) * 2; j++) for (let i = floor((q[0] - 1) * 2); i <= (q[0] + 1) * 2; i++) if (i >= 0 && j >= 0 && i < n && j < m && (i / 2 - q[0]) * (i / 2 - q[0]) + (j / 2 - q[1]) * (j / 2 - q[1]) < .4) cut[j * n + i] = 1; });
      const Z = parts(n, m, k => !cut[k] && F[floor(k / n) * G * N + (k % n) * G] > 0), side = [1, -1].map(s => { const x = floor((p[0] + dx * len / 2 - dy * s * 1.6) * 2), y = floor((p[1] + dy * len / 2 + dx * s * 1.6) * 2); return x >= 0 && y >= 0 && x < n && y < m ? Z.own[y * n + x] : -1; });
      if (side[0] < 0 || side[1] < 0 || side[0] === side[1] || side.some(s => Z.L[s].length / 4 < 25)) return null;   // due terre di almeno 25 cm²
      return { P, sign: -1, len, w };
    });

    // ---- 3. le coste seghettate (di più in certi tratti, di meno in altri) ----
    const j1 = R.noise(.9, 11, W, H), j2 = R.noise(2, 12, W, H), j3 = R.noise(4.2, 13, W, H), jm = R.noise(.13, 14, W, H), t = new Uint8Array(N * M);
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i; let f = F[k];
      if (f > -1.6 && f < 1.6) { const x = (i + .5) / MR, y = (j + .5) / MR, q = amp * max(.25, 1 + jm(x, y) * 1.6); f += (j1(x, y) * .55 + j2(x, y) * .36 + j3(x, y) * .2) * q; }
      t[k] = f > 0 && i >= 5 && j >= 5 && i < N - 5 && j < M - 5 ? 1 : 0;
    }
    // i golfi e gli stretti restano aperti
    feats.filter(f => f.k === 'stretto' || f.k === 'golfo').forEach(f => f.P.forEach(p => { const r = f.k === 'stretto' ? .28 : .22; for (let j = floor((p[1] - r) * MR); j <= (p[1] + r) * MR; j++) for (let i = floor((p[0] - r) * MR); i <= (p[0] + r) * MR; i++) if (i >= 0 && j >= 0 && i < N && j < M && ((i + .5) / MR - p[0]) * ((i + .5) / MR - p[0]) + ((j + .5) / MR - p[1]) * ((j + .5) / MR - p[1]) < r * r) t[j * N + i] = 0; }));
    const sea = parts(N, M, k => !t[k]); sea.L.forEach((P, i) => { if (i !== sea.own[0]) P.forEach(k => { t[k] = 1; }); });   // l'acqua chiusa dentro la terra: terra (i laghi si fanno dopo)
    let land = parts(N, M, k => t[k] === 1);
    land.L.sort((a, b) => b.length - a.length).forEach((P, i) => { if (P.length < 14 || (P.length < 60 && i > 45)) P.forEach(k => { t[k] = 0; }); });   // niente briciole
    land = parts(N, M, k => t[k] === 1);
    const D = dist(N, M, k => !t[k]), cells = land.L.reduce((a, P) => a + P.length, 0);

    // ---- 4. le montagne: catene in mezzo alle terre ----
    R.step(4);
    masses.forEach(m => {
      const area = m.a * m.b * 3.1, n = max(1, Math.round(area / 85 + rnd(-.3, .9)));
      for (let i = 0; i < n; i++) {
        for (let q = 0; q < 40; q++) {
          const e = R.dir(), r = rnd(0, .75), x = m.x + (e[0] * m.c * m.a - e[1] * m.s * m.b) * r, y = m.y + (e[0] * m.s * m.a + e[1] * m.c * m.b) * r;
          if (!near(3, x, y) || D[floor(y * MR) * N + floor(x * MR)] < 22 || (q < 30 && ridges.some(r => r.P.some(p => (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y) < 20)))) continue;   // catene staccate, non una macchia sola
          ridge(x, y, R.dir(), rnd(.9, 1.7) * m.a, rnd(.65, 1.15), rnd(-.7, .7)); break;
        }
      }
    });
    const E = new Float64Array(N * M).fill(-9), e1 = R.noise(.3, 21, W, H), e2 = R.noise(.9, 22, W, H), e3 = R.noise(2.4, 23, W, H), hill = R.noise(.13, 24, W, H);
    for (let k = 0; k < t.length; k++) if (t[k]) { const x = (k % N + .5) / MR, y = (floor(k / N) + .5) / MR; E[k] = min(D[k], 25) / 25 * .5 + hill(x, y) * .9 + e1(x, y) * .6 + e2(x, y) * .55 + e3(x, y) * .22; }
    ridges.forEach(r => {
      const ex = r.w * 2.8 + .3, up = new Map(), nP = r.P.length;
      r.P.forEach((p, z) => {
        const end = min(1, (min(z, nP - 1 - z) + 1) / (nP * .3)), hi = (.45 + .55 * end) * max(.3, 1 + 1.1 * n3(min(W - .1, max(0, p[0])), min(H - .1, max(0, p[1]))));   // più alta in certi tratti
        for (let j = max(0, floor((p[1] - ex) * MR)); j < min(M, (p[1] + ex) * MR); j++) for (let i = max(0, floor((p[0] - ex) * MR)); i < min(N, (p[0] + ex) * MR); i++) {
          const k = j * N + i; if (!t[k]) continue;
          const dx = (i + .5) / MR - p[0], dy = (j + .5) / MR - p[1], v = (1 - sqrt(dx * dx + dy * dy) / ex) * hi; if (v > (up.get(k) || 0)) up.set(k, v);
        }
      });
      up.forEach((v, k) => { E[k] += v * 1.55 * min(1, D[k] / 7); });
    });
    const hs = []; for (let k = 0; k < t.length; k += 3) if (t[k]) hs.push(E[k]);
    hs.sort((a, b) => b - a);
    const cutA = hs[floor(hs.length * G7.A)], cutM = hs[floor(hs.length * (G7.A + G7.M[isl]))];

    // ---- 5. i laghi: lontani dal mare almeno 1 cm, al massimo 3-4 cm. L'acqua è piatta: un lago sta tutto in basso o tutto
    // in montagna (piccolo, dentro una conca), mai metà e metà (idea del giocatore, vista in 3D) ----
    R.step(5);
    const lakes = [], ln = R.noise(1.1, 31, W, H), nL = Math.round((cells / 100 / 130 + rnd(.4, 1.6)) * G7.lakes[hum]);
    const flat = (L, up) => {   // la riva: 3 mm tutti alla stessa altezza
      const lev = up ? cutM + .12 : cutM - .12, S = new Set(L.c); let edge = L.c;
      for (let r = 0; r < 3; r++) { const next = []; edge.forEach(z => [1, -1, N, -N].forEach(d => { const q = z + d; if (!S.has(q) && t[q] === 1) { S.add(q); next.push(q); } })); edge = next; }
      S.forEach(z => { E[z] = up ? lev : min(E[z], lev); });
    };
    for (let q = 0; q < 900 && lakes.length < nL; q++) {
      const k = floor(rnd() * t.length); if (t[k] !== 1) continue;
      const deep = D[k] / 10 - G7.lakeSea; if (deep < .3) continue;
      const up = E[k] > cutM, a = min(rnd(.45, up ? .95 : G7.lakeMax), deep / .95), b = a * rnd(.5, .85), x = (k % N + .5) / MR, y = (floor(k / N) + .5) / MR, d = R.dir();
      if (lakes.some(l => sqrt((l.x - x) * (l.x - x) + (l.y - y) * (l.y - y)) < l.a + a + 2.2) || (up && rnd() < .5)) continue;
      const L = { x, y, a, c: [] };
      for (let j = max(0, floor((y - a * 1.4) * MR)); j < min(M, (y + a * 1.4) * MR); j++) for (let i = max(0, floor((x - a * 1.4) * MR)); i < min(N, (x + a * 1.4) * MR); i++) {
        const px = (i + .5) / MR - x, py = (j + .5) / MR - y, u = (px * d[0] + py * d[1]) / a, v = (py * d[0] - px * d[1]) / b, z = j * N + i;
        if (sqrt(u * u + v * v) + ln(x + px, y + py) * .5 < .92 && t[z] === 1 && D[z] >= G7.lakeSea * 10) L.c.push(z);
      }
      if (L.c.length < 25) continue;
      const high = L.c.filter(z => E[z] > cutM).length / L.c.length;
      if (up ? high < .9 : high > .12) continue;   // a cavallo tra montagna e pianura: no
      flat(L, up); L.up = up; L.c.forEach(z => { t[z] = 2; }); lakes.push(L);
    }
    map.g7l = lakes;

    // ---- 6. i fiumi: dal mare si cerca, per ogni punto, la strada più facile per l'acqua (evitando i monti) ----
    const n = N / 2, m = M / 2, cost = new Float64Array(n * m), way = new Float64Array(n * m).fill(1e9), next = new Int32Array(n * m).fill(-1), len = new Float32Array(n * m), r1 = R.noise(.6, 41, W, H), r2 = R.noise(1.5, 42, W, H);
    const tall = new Float64Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const z = (j * 2 + 1) * N + i * 2 + 1; tall[j * n + i] = t[z] ? max(E[z], cutM - .15) : cutM - .15; }   // quanto è alto un monte
    const heap = [], push = k => { let i = heap.push(k) - 1; while (i) { const p = (i - 1) >> 1; if (way[heap[p]] <= way[k]) break; heap[i] = heap[p]; i = p; } heap[i] = k; };
    const pop = () => { const top = heap[0], k = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && way[heap[c + 1]] < way[heap[c]]) c++; if (way[heap[c]] >= way[k]) break; heap[i] = heap[c]; i = c; } heap[i] = k; } return top; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, z = (j * 2 + 1) * N + i * 2 + 1, x = (i + .5) / 5, y = (j + .5) / 5;
      cost[k] = t[z] === 2 ? .3 : max(.25, 1 + r1(x, y) * 2.6 + r2(x, y) * 1.6 + max(0, E[z] - cutM + .5) * 2.5);
      if (!t[z]) { way[k] = 0; if (D[z] === 0 && ((i > 0 && t[z - 2]) || (i < n - 1 && t[z + 2]) || (j > 0 && t[z - 2 * N]) || (j < m - 1 && t[z + 2 * N]))) push(k); }
    }
    const ST = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142]], done = new Uint8Array(n * m), isW = k => t[(floor(k / n) * 2 + 1) * N + (k % n) * 2 + 1];
    while (heap.length) {
      const k = pop(); if (done[k]) continue; done[k] = 1;
      const x = k % n, y = floor(k / n);
      for (const s of ST) { const i = x + s[0], j = y + s[1]; if (i < 0 || j < 0 || i >= n || j >= m) continue; const q = j * n + i, w = way[k] + cost[q] * s[2] + max(0, tall[k] - tall[q]) * 60;   // risalire costa tantissimo
        if (!done[q] && isW(q) && w < way[q]) { way[q] = w; next[q] = k; len[q] = len[k] + s[2] / 5; push(q); } }
    }
    // le sorgenti: in montagna o in collina, lontane tra loro; prima i fiumi più lunghi
    R.step(6);
    const m1 = R.noise(.75, 43, W, H), m2 = R.noise(.75, 44, W, H), river = new Uint8Array(n * m), riv = map.g7r = [], perLand = land.L.map(P => P.length / 100), used = perLand.map(() => 0);
    const cand = []; for (let q = 0; q < 900; q++) { const k = floor(rnd() * n * m), z = (floor(k / n) * 2 + 1) * N + (k % n) * 2 + 1; if (t[z] === 1 && E[z] > cutM - .25 && E[z] < cutA + .3 && len[k] >= 1.6) cand.push({ k, z, v: len[k] * rnd(.55, 1) }); }
    cand.sort((a, b) => b.v - a.v || a.k - b.k);
    const cap = perLand.map(a => a < 6 ? 0 : max(a > 14 ? 1 : 0, Math.round((a < 60 ? 1 : 1.2 + a / 300) * G7.rivers[hum] + (rnd() - .5) * .8)));
    cand.forEach(c => {
      const o = land.own[c.z]; if (o < 0 || used[o] >= cap[o] || c.v < (perLand[o] > 60 ? 3 : 1.2)) return;
      const cx = c.k % n / 5, cy = floor(c.k / n) / 5; if (riv.some(r => (r.x - cx) * (r.x - cx) + (r.y - cy) * (r.y - cy) < 6)) return;
      const P = []; let k = c.k, own = 0, climb = 0; for (let q = k; next[q] >= 0; q = next[q]) climb += max(0, tall[next[q]] - tall[q]);
      if (climb > .25) return;   // l'acqua non va in salita: qui il fiume non può nascere
      while (k >= 0) { P.push([k % n / 5 + .1, floor(k / n) / 5 + .1]); if (river[k]) break; own++; k = next[k]; }
      if (own < (perLand[o] > 60 ? 14 : 7)) return;   // un ramo troppo corto di un fiume che c'è già
      k = c.k; for (let i = 0; i < own; i++) { river[k] = 1; k = next[k]; }
      used[o]++; riv.push({ x: cx, y: cy, P, len: own / 5, climb });
    });
    const wet = (x, y, r) => { for (let j = floor((y - r) * MR); j <= (y + r) * MR; j++) for (let i = floor((x - r) * MR); i <= (x + r) * MR; i++) if (i >= 0 && j >= 0 && i < N && j < M && ((i + .5) / MR - x) * ((i + .5) / MR - x) + ((j + .5) / MR - y) * ((j + .5) / MR - y) <= r * r && t[j * N + i]) t[j * N + i] = 2; };
    riv.forEach(r => {
      let P = r.P; for (let q = 0; q < 3; q++) P = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + p[0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + p[1] * 2 + P[i + 1][1]) / 4] : p);   // le curve dolci
      P = P.map(p => { const z = floor(p[1] * MR) * N + floor(p[0] * MR), a = .75 * min(1, D[z] / 14); return [p[0] + m1(p[0], p[1]) * a, p[1] + m2(p[0], p[1]) * a]; });   // le anse: di più lontano dal mare
      const w1 = .13 + min(.1, r.len / 100) + (hum - 2) * .02;
      P.forEach((p, i) => { const q = P[i + 1] || p, w = .1 + (w1 - .1) * min(1, i / 25); for (let s = 0; s < 4; s++) wet(p[0] + (q[0] - p[0]) * s / 4, p[1] + (q[1] - p[1]) * s / 4, w); });
    });

    // ---- il risultato ----
    for (let k = 0; k < t.length; k++) if (t[k] === 1) t[k] = E[k] > cutA ? 4 : E[k] > cutM ? 3 : 1;
    map.g7 = t;
    // i confini dei biomi: un po' storti, senza le linee dritte di prima
    const b1 = R.noise(.28, 51, W, H), b2 = R.noise(.28, 52, W, H), b3 = R.noise(1.4, 53, W, H), b4 = R.noise(1.4, 54, W, H);
    map.g7w = (x, y) => [x + b1(x, y) * 3 + b3(x, y) * .5, y + b2(x, y) * 3 + b4(x, y) * .5];
  };
})(globalThis.DM = globalThis.DM || {});
