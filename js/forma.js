// Damamondo – 🧪 👑 Regni: la forma della città (17 dicembre).
// Il confine della città (dove si mettono gli edifici della città, e dove vanno le mura) non è più sempre un cerchio:
// - si sceglie dalla lista (⭕ cerchio, ⬜ quadrato, ▭ rettangolo, 🔺 triangolo, ⬟ pentagono, ⬡ esagono, 🥚 ovale) e si gira;
// - oppure si disegna col dito nello zoom: il gioco raddrizza le righe tremolanti, tiene le curve vere, riconosce le
//   forme (quasi un quadrato → un quadrato), al massimo 20 lati; si può arrivare fino al 110% dello spazio giusto; se
//   è più piccola chiede conferma, e lo spazio che avanza non si perde (l'Ampliamento aggiunge sempre il 25% giusto).
// - 🌊 conta solo la terra: una città sul mare si allarga sulla terra finché ha lo stesso spazio delle altre.
// La prima forma è gratis, poi ogni cambio costa 30.000. Le mura che c'erano restano dove sono (js/citta.js).
(function (DM) {
  'use strict';
  const BASE_R = { cap: .44, citta: .32 };   // il raggio del cerchio di partenza (la Capitale e la Città)
  const isCity = s => !!s && BASE_R[s.k] !== undefined;
  DM.SHAPE = { cost: 30000, sides: 20, tol: 1.1, min: .4 };
  DM.CITY_EDGE = .015;   // gli edifici della città stanno almeno così lontani dal confine (lì passano le mura)
  const A0 = s => Math.PI * BASE_R[s.k] * BASE_R[s.k];   // lo spazio giusto (senza Ampliamenti)
  const grow = s => 1 + .25 * ((s && s.amp) || 0);
  const target = s => A0(s) * grow(s) * grow(s);          // lo spazio giusto con gli Ampliamenti
  let lastG = null;

  // ======== un po' di geometria ========
  const sArea = P => { let a = 0; for (let i = 0, n = P.length; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  const pArea = P => Math.abs(sArea(P));
  const pip = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i], b = P[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const segD = (x, y, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L));
    return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
  };
  const edgeDist = (P, x, y) => { let d = Infinity; for (let i = 0; i < P.length; i++) d = Math.min(d, segD(x, y, P[i], P[(i + 1) % P.length])); return d; };
  const centroid = P => {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, n = P.length; i < n; i++) { const p = P[i], q = P[(i + 1) % n], c = p[0] * q[1] - q[0] * p[1]; a += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; }
    return Math.abs(a) < 1e-12 ? P[0].slice() : [cx / (3 * a), cy / (3 * a)];
  };
  const bbox = P => P.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
  const segCross = (a, b, c, d) => {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  };
  DM.pip = pip; DM.polyArea = pArea; DM.polyEdgeDist = edgeDist;
  const water = (G, x, y) => { const b = DM.bAt(G, x, y); return !b || DM.WATER.includes(b); };
  // lo spazio sulla terra dentro P (a campioni)
  function landArea(G, P) {
    const B = bbox(P), A = pArea(P), h = Math.sqrt(A) / 34;
    let n = 0;
    for (let y = B[1] + h / 2; y < B[3]; y += h) for (let x = B[0] + h / 2; x < B[2]; x += h) if (pip(P, x, y) && !water(G, x, y)) n++;
    return n * h * h;
  }
  DM.landArea = landArea;

  // ======== le forme della lista (area 1, centro in 0) ========
  const norm = P => { const k = 1 / Math.sqrt(pArea(P)); return P.map(p => [p[0] * k, p[1] * k]); };
  const reg = (n, a0) => { const P = []; for (let i = 0; i < n; i++) { const a = a0 + 2 * Math.PI * i / n; P.push([Math.cos(a), Math.sin(a)]); } return norm(P); };
  const ell = (rx, ry) => { const P = []; for (let i = 0; i < 48; i++) { const a = 2 * Math.PI * i / 48; P.push([Math.cos(a) * rx, Math.sin(a) * ry]); } return norm(P); };
  DM.SHAPES = {
    cerchio: { ico: '⭕', name: 'Cerchio', p: ell(1, 1), curve: true },
    quadrato: { ico: '⬜', name: 'Quadrato', p: reg(4, Math.PI / 4) },
    rettangolo: { ico: '▭', name: 'Rettangolo', p: norm([[-1, -.5], [1, -.5], [1, .5], [-1, .5]]) },
    triangolo: { ico: '🔺', name: 'Triangolo', p: reg(3, -Math.PI / 2) },
    pentagono: { ico: '⬟', name: 'Pentagono', p: reg(5, -Math.PI / 2) },
    esagono: { ico: '⬡', name: 'Esagono', p: reg(6, 0) },
    ovale: { ico: '🥚', name: 'Ovale', p: ell(1.45, 1), curve: true }
  };
  DM.SHAPE_KEYS = Object.keys(DM.SHAPES);
  const rot = (P, a) => { const c = Math.cos(a), s = Math.sin(a); return P.map(p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]); };
  const allIdx = n => Array.from({ length: n }, (_, i) => i);
  // la forma «a grandezza 1»: i punti intorno all'origine o (rispetto alla città), lo spazio f (1 = giusto)
  function base(s, sh) {
    sh = sh || s.shape || { n: 'cerchio', a: 0 };
    if (sh.n === 'disegno') return { P: sh.p.map(p => [p[0] - sh.c[0], p[1] - sh.c[1]]), o: sh.c, f: sh.f, brk: sh.brk || [] };
    const S = DM.SHAPES[sh.n] || DM.SHAPES.cerchio, k = Math.sqrt(A0(s));
    return { P: rot(S.p, sh.a || 0).map(p => [p[0] * k, p[1] * k]), o: [0, 0], f: 1, brk: S.curve ? [] : allIdx(S.p.length) };
  }
  // il confine vero, sulla mappa: grandezza giusta (con gli Ampliamenti) e, sul mare, allargato sulla terra
  function outline(G, s, sh) {
    const B = base(s, sh), T = A0(s) * (grow(s) * grow(s) - 1 + B.f), a0 = pArea(B.P);
    const at = k => B.P.map(p => [+(s.x + B.o[0] + p[0] * k).toFixed(4), +(s.y + B.o[1] + p[1] * k).toFixed(4)]);
    let k = Math.sqrt(T / a0), P = at(k);
    if (G && G.map && landArea(G, P) < T * .97) {   // 🌊 una parte è in acqua: si allarga sulla terra
      let lo = k, hi = k * 1.6;
      if (landArea(G, at(hi)) < T) k = hi;
      else { for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (landArea(G, at(m)) < T) lo = m; else hi = m; } k = hi; }
      P = at(k);
    }
    return { pts: P, brk: B.brk };
  }
  const CACHE = new WeakMap();
  // il confine della città (in cache): { pts, brk } — brk sono gli angoli (le mura si spezzano lì)
  DM.cityOutline = function (G, s) {
    G = G || lastG || DM.game; if (G) lastG = G;
    if (!isCity(s)) return null;
    // la chiave: tutto quello che cambia la forma (si guarda migliaia di volte a turno: niente testi da montare)
    const c = CACHE.get(s), m = G && G.map, amp = s.amp || 0, shv = s.shv || 0, sh = s.shape ? s.shape.n + (s.shape.a || 0) : '', ver = m ? m.version : '', seed = m ? m.seed : '';
    if (c && c.x === s.x && c.y === s.y && c.k === s.k && c.amp === amp && c.shv === shv && c.sh === sh && c.ver === ver && c.seed === seed) return c.o;
    const o = outline(G, s);
    CACHE.set(s, { x: s.x, y: s.y, k: s.k, amp, shv, sh, ver, seed, o });
    return o;
  };
  DM.cityPoly = (G, s) => { const o = DM.cityOutline(G, s); return o ? o.pts : null; };
  DM.inCity = (G, s, x, y) => { const P = DM.cityPoly(G, s); return !!P && pip(P, x, y); };
  DM.cityEdgeDist = (G, s, x, y) => { const P = DM.cityPoly(G, s); return P ? edgeDist(P, x, y) : Infinity; };
  // il punto del confine più lontano dal centro (per i cerchi è il raggio)
  DM.cityR = (s, G) => {
    const o = DM.cityOutline(G, s);
    if (!o) return 0;
    if (o.r === undefined) o.r = Math.max(...o.pts.map(p => Math.hypot(p[0] - s.x, p[1] - s.y)));   // una volta sola: il confine è in cache
    return o.r;
  };
  // 🌊 i punti d'acqua dentro la città o sul suo confine (quello dello zoom), dal più vicino al centro
  DM.cityWater = function (G, s) {
    const P = DM.cityPoly(G, s); if (!P) return [];
    const wet = (x, y) => DM.WATER.includes(DM.bAt(G, x, y) || 'x'), out = [], step = .01;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
      for (let j = 0; j < n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n; if (wet(x, y)) out.push([x, y]); }
    }
    const B = bbox(P);
    for (let y = B[1]; y <= B[3]; y += .02) for (let x = B[0]; x <= B[2]; x += .02) if (pip(P, x, y) && wet(x, y)) out.push([x, y]);
    return out.map(p => [+p[0].toFixed(4), +p[1].toFixed(4)]).sort((p, q) => Math.hypot(p[0] - s.x, p[1] - s.y) - Math.hypot(q[0] - s.x, q[1] - s.y));
  };
  DM.cityBottom = (G, s) => { const P = DM.cityPoly(G, s); return P ? Math.max(...P.map(p => p[1])) : s.y; };
  DM.shapeOutline = (G, s, sh) => outline(G, s, sh);
  DM.shapeName = sh => !sh ? 'Cerchio' : sh.n === 'disegno' ? 'Disegnata da te' : (DM.SHAPES[sh.n] || DM.SHAPES.cerchio).name;

  // ======== cambiare la forma ========
  const invsOf = (G, s) => [s.inv].concat(DM.roadLinked ? DM.roadLinked(G, s).filter(z => z.inv && !(DM.roadBlocked && DM.roadBlocked(G, z))).map(z => z.inv) : []);
  DM.shapeCost = s => s.shN ? DM.SHAPE.cost : 0;
  const same = (a, b) => JSON.stringify(a || { n: 'cerchio', a: 0 }) === JSON.stringify(b || { n: 'cerchio', a: 0 });
  // la forma nuova va bene? → { err } oppure { cost, pts }
  DM.shapeCheck = function (G, s, sh) {
    if (!G || !G.regni || G.phase !== 'play' || G.bat) return { err: 'La forma della città c’è solo in Regni.' };
    if (!isCity(s) || s.o !== G.p) return { err: 'Si cambia solo la forma di una tua Città o della tua Capitale.' };
    if (same(s.shape, sh)) return { err: 'La città è già così.' };
    if (sh.n === 'disegno' && ((sh.sides || 0) > DM.SHAPE.sides || A0(s) * (grow(s) * grow(s) - 1 + sh.f) > target(s) * DM.SHAPE.tol * 1.01 || sh.f < DM.SHAPE.min - .5)) return { err: 'Questa forma non va bene (troppi lati o troppo grande): ridisegnala.' };
    if (sh.n !== 'disegno' && !DM.SHAPES[sh.n]) return { err: 'Che forma vuoi?' };
    const P = outline(G, s, sh).pts, hl = DM.hallOf(s), PR = DM.PLAZA_R[s.k];
    if (!pip(P, hl[0], hl[1]) || edgeDist(P, hl[0], hl[1]) < PR + .02) return { err: 'La piazza resterebbe fuori: il ' + DM.hallName(s) + ' deve stare dentro.' };
    for (const f of G.fields || []) {
      const F = DM.FIELD[f.k];
      if (!F || F.sea) continue;
      const Q = corners(f), ins = Q.map(q => pip(P, q[0], q[1]));
      if (f.c === s.id && f.k !== 'quart' && !fits(G, s, f, P)) return { err: (F.fem ? 'La ' : 'Il ') + F.name + ' resterebbe fuori: spostalo prima (o scegli un’altra forma).' };
      if (f.c === undefined && Math.hypot(f.x - s.x, f.y - s.y) < 3 && (ins.some(Boolean) && ins.some(v => !v) || Q.some(q => edgeDist(P, q[0], q[1]) < .03))) return { err: 'C’è ' + (f.k === 'campo' ? 'un Campo' : 'un Allevamento') + ' sul bordo nuovo: spostalo prima.' };
    }
    return { cost: DM.shapeCost(s), pts: P };
  };
  DM.setShape = function (G, s, sh) {
    const c = DM.shapeCheck(G, s, sh);
    if (c.err) return c;
    if (c.cost && invsOf(G, s).reduce((t, I) => t + (I.mon || 0), 0) < c.cost) return { err: 'Per cambiare forma servono ' + DM.fmtN(c.cost) + ' soldi in questa città (o negli edifici collegati).' };
    const O = DM.cityOutline(G, s), keep = { shape: s.shape, shv: s.shv };
    const farms = (G.fields || []).filter(f => f.o === s.o && f.c === undefined && DM.FIELD[f.k] && !DM.FIELD[f.k].city && DM.fieldLinked(G, f));   // i campi collegati adesso
    s.shape = JSON.parse(JSON.stringify(sh)); s.shv = (s.shv || 0) + 1;
    // 🏘️ i Quartieri rimasti fuori (o sul bordo) si spostano da soli dentro la forma nuova, se c'è posto
    const back = [];
    for (const q of (G.fields || []).filter(f => f.c === s.id && f.k === 'quart' && !fits(G, s, f))) {
      const p = spotFor(G, s, q);
      if (!p) { back.forEach(([f, x, y, a]) => Object.assign(f, { x, y, a })); s.shape = keep.shape; s.shv = keep.shv; if (!s.shape) delete s.shape; return { err: 'Nella forma nuova non c’è posto per tutti i Quartieri: scegline una più larga o togline qualcuno.' }; }
      back.push([q, q.x, q.y, q.a]); Object.assign(q, { x: p[0], y: p[1], a: p[2] });
    }
    if (c.cost) DM.pay(invsOf(G, s), [{ m: c.cost, r: {} }]);
    if (DM.cityWallsRetire) DM.cityWallsRetire(G, s, O);   // 🧱 le mura che c'erano restano dove sono
    s.shN = (s.shN || 0) + 1;
    const cut = farms.filter(f => !DM.fieldLinked(G, f)).length;
    return { msg: '🔷 ' + DM.siteCall(G, s) + ' ha la forma nuova: ' + DM.shapeName(sh).toLowerCase() + '.' + (back.length ? ' 🏘️ ' + back.length + (back.length === 1 ? ' Quartiere si è spostato' : ' Quartieri si sono spostati') + ' dentro.' : '') + (cut ? ' ⚠️ ' + (cut === 1 ? 'Un campo non è più collegato' : cut + ' campi non sono più collegati') + ': la città adesso è troppo lontana.' : '') + (c.cost ? ' (' + DM.fmtN(c.cost) + ' soldi)' : ' (la prima volta è gratis; le prossime ' + DM.fmtN(DM.SHAPE.cost) + ' soldi)') };
  };
  // un edificio sta tutto dentro la città, lontano dal bordo (le mura ci passano)?
  const corners = f => { const R = DM.fieldRect(f), c = Math.cos(R.a || 0), n = Math.sin(R.a || 0); return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]].map(([u, v]) => { const du = u * R.w / 2, dv = v * R.h / 2; return [R.x + du * c - dv * n, R.y + du * n + dv * c]; }); };
  const fits = (G, s, f, P) => { P = P || DM.cityPoly(G, s); return corners(f).every(q => pip(P, q[0], q[1]) && edgeDist(P, q[0], q[1]) >= DM.CITY_EDGE); };
  function spotFor(G, s, q) {
    const hl = DM.hallOf(s), R = DM.cityR(s, G);
    for (let r = DM.PLAZA_R[s.k] + .09; r < R; r += .02) for (let i = 0; i < 32; i++) {
      const a = i / 32 * Math.PI * 2 + r * 9, x = +(hl[0] + Math.cos(a) * r).toFixed(3), y = +(hl[1] + Math.sin(a) * r).toFixed(3), an = +((a + Math.PI / 2) % Math.PI).toFixed(3);
      if (!DM.fieldCheck(G, 'quart', x, y, an, q).err) return [x, y, an];
    }
    return null;
  }

  // ======== ✏️ il disegno a mano: raddrizzare, tenere le curve, riconoscere le forme ========
  function resample(path, h) {
    const P = path.concat([path[0]]), out = [P[0].slice()];
    let carry = 0;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let t = h - carry;
      while (t <= L) { out.push([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]); t += h; }
      carry = L - (t - h);
    }
    if (out.length > 3 && Math.hypot(out[out.length - 1][0] - out[0][0], out[out.length - 1][1] - out[0][1]) < h * .5) out.pop();
    return out;
  }
  const smooth = P => P.map((p, i) => { const a = P[(i - 1 + P.length) % P.length], b = P[(i + 1) % P.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  function selfCross(P) {
    const n = P.length;
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segCross(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) return true;
    }
    return false;
  }
  const lineDev = (R) => { const a = R[0], b = R[R.length - 1]; return Math.max(0, ...R.map(p => segD(p[0], p[1], a, b))); };
  const runLen = R => R.reduce((t, p, i) => i ? t + Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1]) : 0, 0);
  // il cerchio per tre punti
  function circ3(a, b, c) {
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    if (Math.abs(d) < 1e-9) return null;
    const A = a[0] * a[0] + a[1] * a[1], B = b[0] * b[0] + b[1] * b[1], C = c[0] * c[0] + c[1] * c[1];
    const x = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d, y = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d;
    return [x, y, Math.hypot(a[0] - x, a[1] - y)];
  }
  // Ramer-Douglas-Peucker: i punti che contano
  function rdp(R, eps) {
    if (R.length < 3) return R.slice();
    let k = 0, dm = 0;
    for (let i = 1; i < R.length - 1; i++) { const d = segD(R[i][0], R[i][1], R[0], R[R.length - 1]); if (d > dm) { dm = d; k = i; } }
    if (dm < eps) return [R[0], R[R.length - 1]];
    const A = rdp(R.slice(0, k + 1), eps), B = rdp(R.slice(k), eps);
    return A.slice(0, -1).concat(B);
  }
  // un tratto tra due angoli: dritto, curvo (un arco) o, se è a zig-zag, a pezzi dritti → [{ pts (senza l'ultimo), corner }]
  function fitRun(R) {
    const L = runLen(R);
    if (lineDev(R) < Math.max(.025, .07 * L)) return [{ p: [R[0]], arc: false }];
    const m = R[Math.floor(R.length / 2)], C = circ3(R[0], m, R[R.length - 1]);
    if (C && C[2] < 3) {
      const dev = Math.max(...R.map(p => Math.abs(Math.hypot(p[0] - C[0], p[1] - C[1]) - C[2])));
      if (dev < Math.max(.02, .06 * L)) {   // 🌙 una curva vera: si tiene curva (liscia)
        const a0 = Math.atan2(R[0][1] - C[1], R[0][0] - C[0]), am = Math.atan2(m[1] - C[1], m[0] - C[0]), a1 = Math.atan2(R[R.length - 1][1] - C[1], R[R.length - 1][0] - C[0]);
        const norm2 = a => (a % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
        let d1 = norm2(am - a0), d2 = norm2(a1 - am);
        if (Math.sign(d1) !== Math.sign(d2)) { d1 = d1 > 0 ? d1 - 2 * Math.PI : d1 + 2 * Math.PI; }
        const sweep = d1 + d2, n = Math.max(3, Math.ceil(Math.abs(sweep) * C[2] / .02)), out = [];
        for (let i = 0; i < n; i++) { const a = a0 + sweep * i / n; out.push([C[0] + Math.cos(a) * C[2], C[1] + Math.sin(a) * C[2]]); }
        return [{ p: out, arc: true }];
      }
    }
    return rdp(R, .03).slice(0, -1).map(p => ({ p: [p], arc: false }));   // a zig-zag: si raddrizza a pezzi
  }
  // quasi una forma della lista? allora diventa quella, precisa
  function snapRegular(V) {
    const n = V.length;
    if (n < 3 || n > 6) return null;
    const len = V.map((p, i) => Math.hypot(V[(i + 1) % n][0] - p[0], V[(i + 1) % n][1] - p[1]));
    const ang = V.map((p, i) => { const a = V[(i - 1 + n) % n], b = V[(i + 1) % n], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))))) * 180 / Math.PI; });
    const want = 180 * (n - 2) / n, okA = ang.every(a => Math.abs(a - want) < 13), lr = Math.max(...len) / Math.min(...len);
    if (!okA) return null;
    const c = centroid(V), A = pArea(V), a0 = Math.atan2(V[0][1] - c[1], V[0][0] - c[0]);
    if (n === 4 && lr > 1.2) {   // ▭ un rettangolo (lati opposti uguali)
      const i = len[0] >= len[1] ? 0 : 1, dir = Math.atan2(V[i + 1][1] - V[i][1], V[i + 1][0] - V[i][0]), r = Math.max(len[0], len[2]) / Math.max(1e-6, Math.min(len[1], len[3])) || 1;
      const ratio = (len[i] + len[i + 2]) / Math.max(1e-6, len[1 - i] + len[3 - i]), w = Math.sqrt(A * ratio), h = A / w;
      void r;
      return { name: 'rettangolo', pts: rot([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], dir).map(p => [p[0] + c[0], p[1] + c[1]]) };
    }
    if (lr > 1.2) return null;
    const R = Math.sqrt(A / (n / 2 * Math.sin(2 * Math.PI / n)));
    return { name: { 3: 'triangolo', 4: 'quadrato', 5: 'pentagono', 6: 'esagono' }[n], pts: allIdx(n).map(i => { const a = a0 + 2 * Math.PI * i / n; return [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R]; }) };
  }
  // il disegno pulito: { pts, brk, sides, snap, pct, err }
  DM.cleanShape = function (G, s, path) {
    if (!path || path.length < 8) return { err: 'Disegna il confine tutto intorno alla città, senza staccare il dito.' };
    let P = resample(path, .012);
    if (P.length < 20) return { err: 'È troppo piccola: disegna il confine tutto intorno alla città.' };
    P = smooth(smooth(P));
    if (selfCross(P)) return { err: 'Le righe si incrociano: ridisegna senza fare un 8.' };
    if (sArea(P) < 0) P.reverse();
    const n = P.length, w = 5;
    // gli angoli: dove la riga gira di colpo
    const turn = P.map((p, i) => { const a = P[(i - w + n) % n], b = P[(i + w) % n], u = Math.atan2(p[1] - a[1], p[0] - a[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]); let d = Math.abs(v - u); if (d > Math.PI) d = 2 * Math.PI - d; return d; });
    let cor = [];
    for (let i = 0; i < n; i++) if (turn[i] > .5 && allIdx(2 * w + 1).every(j => turn[(i - w + j + n) % n] <= turn[i])) if (!cor.length || i - cor[cor.length - 1] > w) cor.push(i);
    if (cor.length > 1 && cor[0] + n - cor[cor.length - 1] <= w) cor.pop();
    let pts = [], brk = [], sides = 0, snap = null;
    if (!cor.length) {   // ⭕ niente angoli: un cerchio, un ovale o una forma morbida
      const c = centroid(P), r = P.map(p => Math.hypot(p[0] - c[0], p[1] - c[1])), rm = r.reduce((a, b) => a + b, 0) / r.length;
      if (Math.max(...r.map(x => Math.abs(x - rm))) < Math.max(.03, .1 * rm)) { snap = 'cerchio'; pts = allIdx(48).map(i => { const a = 2 * Math.PI * i / 48; return [c[0] + Math.cos(a) * rm, c[1] + Math.sin(a) * rm]; }); sides = 1; }
      else { let far = 0, fd = 0; P.forEach((p, i) => { const d = Math.hypot(p[0] - P[0][0], p[1] - P[0][1]); if (d > fd) { fd = d; far = i; } }); cor = [0, far]; }
    }
    if (!snap) {
      cor.forEach((ci, j) => {
        const cj = cor[(j + 1) % cor.length], R = [];
        for (let i = ci; ; i = (i + 1) % n) { R.push(P[i]); if (i === cj && R.length > 1) break; }
        fitRun(R).forEach(part => { brk.push(pts.length); pts.push(...part.p); sides++; });
      });
      if (sides <= 6 && pts.length === sides) { const r = snapRegular(pts); if (r) { snap = r.name; pts = r.pts; brk = allIdx(pts.length); } }
    }
    if (sides > DM.SHAPE.sides) return { err: 'Troppi lati (' + sides + '): il massimo è ' + DM.SHAPE.sides + '. Semplifica un po’ il disegno.', pts, brk, sides };
    if (selfCross(pts)) return { err: 'Le righe si incrociano: ridisegna senza fare un 8.', pts, brk, sides };
    return finish(G, s, pts.map(p => [+p[0].toFixed(4), +p[1].toFixed(4)]), brk, sides, snap);
  };
  function finish(G, s, pts, brk, sides, snap) {
    const out = { pts, brk, sides, snap };
    const hl = DM.hallOf(s), PR = DM.PLAZA_R[s.k];
    if (!pip(pts, hl[0], hl[1]) || edgeDist(pts, hl[0], hl[1]) < PR + .02) return Object.assign(out, { err: 'La piazza deve stare dentro: disegna il confine intorno al ' + DM.hallName(s) + '.' });
    // troppo stretta? (dove non entra neanche un Quartiere)
    const B = bbox(pts), A = pArea(pts), h = Math.sqrt(A) / 30;
    let tot = 0, thin = 0;
    for (let y = B[1] + h / 2; y < B[3]; y += h) for (let x = B[0] + h / 2; x < B[2]; x += h) if (pip(pts, x, y)) { tot++; if (edgeDist(pts, x, y) < .055) thin++; }
    if (tot && thin / tot > .55) return Object.assign(out, { err: 'In certi punti è troppo stretta: lì non entra neanche un Quartiere.' });
    out.D = landArea(G, pts); out.T = target(s); out.pct = Math.round(out.D / out.T * 100);
    if (out.pct < DM.SHAPE.min * 100) out.err = 'È troppo piccola (' + out.pct + '%): disegnala almeno al ' + DM.SHAPE.min * 100 + '%.';
    return out;
  }
  // 📏 Rimpicciolisci: la stessa forma, al 110%
  DM.shrinkShape = function (G, s, r) {
    const c = centroid(r.pts);
    let pts = r.pts;
    for (let i = 0; i < 4; i++) {
      const D = landArea(G, pts), k = Math.sqrt(target(s) * DM.SHAPE.tol * .995 / D);
      if (k >= 1) break;
      pts = pts.map(p => [+(c[0] + (p[0] - c[0]) * k).toFixed(4), +(c[1] + (p[1] - c[1]) * k).toFixed(4)]);
    }
    return finish(G, s, pts, r.brk, r.sides, r.snap);
  };
  // la forma da salvare nella città (lo spazio f: 1 = giusto; quello che avanza non si perde)
  DM.drawnShape = function (G, s, r) {
    if (r.snap && r.snap !== 'cerchio' && DM.SHAPES[r.snap] && Math.abs(r.pct - 100) <= 2) {   // una forma della lista, già giusta
      const S = DM.SHAPES[r.snap], c = centroid(r.pts), a = Math.atan2(r.pts[0][1] - c[1], r.pts[0][0] - c[0]) - Math.atan2(S.p[0][1], S.p[0][0]);
      if (Math.hypot(c[0] - s.x, c[1] - s.y) < .01) return { n: r.snap, a: +a.toFixed(4) };
    }
    const c = centroid(r.pts), rel = p => [+(p[0] - s.x).toFixed(4), +(p[1] - s.y).toFixed(4)];
    return { n: 'disegno', p: r.pts.map(rel), c: rel(c), brk: r.brk, sides: r.sides, f: +(1 + (r.D - r.T) / A0(s)).toFixed(4) };
  };
  // mentre disegni: quanto spazio stai prendendo (in %)
  DM.drawPct = (G, s, path) => path && path.length > 2 && pArea(path) > 1e-4 ? Math.round(landArea(G, path) / target(s) * 100) : 0;
})(globalThis.DM = globalThis.DM || {});
