// Damamondo – l'aspetto dell'Assedio (🧪 Laboratorio): solo disegno, le regole non sanno niente di questo file.
//  - Crepe sulle mura: più il pezzo è rovinato, più crepe (sotto 3/4, 1/2 e 1/4 della vita); sotto metà vita
//    cadono i primi sassi ai piedi del muro, sotto un quarto manca un pezzo di merlo.
//  - La breccia resta: dove c'era un pezzo di muro (o una porta, o una torre) restano le macerie e i monconi.
//    Si ricava dalla pianta delle mura (DM.siegeWallPlan), quindi resta anche dopo un salvataggio o online.
//  - Fuoco e fumo: brucia la porta molto rovinata (è di legno), il muro e la torre quasi distrutti, la città quando perde vita
//    (più fuochi più è rovinata); dalle brecce sale un filo di fumo.
//  - Bandiere: su ogni torre e sulla piazza, col colore di chi difende; quella della piazza prende il colore di chi attacca
//    quando lui tiene la piazza; se la città cade, tutte.
// Le parti che si muovono (fiamme, fumo, bandiere al vento) le disegna il canvas delle animazioni a ogni fotogramma;
// con le animazioni spente si disegnano ferme sulla mappa.
(function (DM) {
  'use strict';
  const TAU = Math.PI * 2;
  // un numero "a caso" ma sempre uguale per lo stesso pezzo (0..1)
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const S0 = G => G && G.bat && G.bat.siege;
  const near = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 1e-3;

  // la pianta delle mura (si calcola una volta per assedio)
  const plans = new WeakMap();
  function plan(G) {
    const S = S0(G);
    if (!S || !DM.siegeWallPlan) return [];
    let p = plans.get(S);
    if (!p) { try { p = DM.siegeWallPlan(G); } catch (e) { p = []; } plans.set(S, p); }
    return p;
  }
  // i pezzi che non ci sono più: le brecce
  DM.siegeBreaches = function (G) {
    const W = G.walls || [];
    return plan(G).filter(p => !W.some(w => near(w, p)));
  };

  // ---------- macerie, monconi e crepe (ferme, sulla mappa) ----------
  const STONE = ['#8d7f70', '#9a8a78', '#7a6c5d', '#a99a87', '#6b5e51'];
  const CEMENT = ['#a9adb0', '#bfc3c5', '#8e9396', '#cdd0d1', '#777c80'];
  // ---------- l'Assedio moderno: un pezzo di barriera, un posto di blocco, un bunker ----------
  DM.siegeNowPiece = function (cx, w, col) {
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy) || 1;
    cx.save(); cx.translate(w.x, w.y); cx.rotate(Math.atan2(dy, dx)); cx.lineJoin = 'round'; cx.lineCap = 'butt';
    const box = (x, y, a, b, f, s, lw) => { cx.fillStyle = f; cx.fillRect(x, y, a, b); if (s) { cx.strokeStyle = s; cx.lineWidth = lw || .04; cx.strokeRect(x, y, a, b); } };
    if (w.gate) {   // il posto di blocco: la strada, le due garitte e la sbarra a strisce
      box(-L / 2, -.2, L, .4, '#5b5f63');
      cx.strokeStyle = '#e8e8e0'; cx.lineWidth = .035; cx.setLineDash([.1, .08]); cx.beginPath(); cx.moveTo(0, -.2); cx.lineTo(0, .2); cx.stroke(); cx.setLineDash([]);
      const n = 6, a = L - .3, h = .12;
      for (let i = 0; i < n; i++) box(-a / 2 + i * a / n, -h / 2, a / n, h, i % 2 ? '#f4f4f0' : '#d3372f');
      cx.strokeStyle = '#2c2c2c'; cx.lineWidth = .035; cx.strokeRect(-a / 2, -h / 2, a, h);
      [-1, 1].forEach(s => { const x = s * (L / 2 - .1) - .12; box(x, -.17, .24, .34, '#c9ccce', '#33373a', .04); box(x + .05, -.12, .14, .24, col); });
    } else if (w.tower) {   // il bunker: cemento spesso con gli angoli smussati, la feritoia e il tetto col colore del giocatore
      cx.strokeStyle = '#33373a'; cx.lineWidth = .3; cx.beginPath(); cx.moveTo(-L / 2, 0); cx.lineTo(L / 2, 0); cx.stroke(); cx.strokeStyle = '#a9adb0'; cx.lineWidth = .2; cx.stroke();
      const oct = r => { const c = r * .42; cx.beginPath(); [[-r, -c], [-c, -r], [c, -r], [r, -c], [r, c], [c, r], [-c, r], [-r, c]].forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); };
      cx.fillStyle = 'rgba(0,0,0,.22)'; cx.save(); cx.translate(.05, .06); oct(.42); cx.fill(); cx.restore();
      oct(.4); cx.fillStyle = '#8e9396'; cx.fill(); cx.strokeStyle = '#33373a'; cx.lineWidth = .06; cx.stroke();
      oct(.27); cx.fillStyle = '#b9bdc0'; cx.fill(); cx.strokeStyle = '#6d7276'; cx.lineWidth = .03; cx.stroke();
      [-.36, .29].forEach(y => box(-.15, y, .3, .07, '#16181a'));   // le feritoie, dentro e fuori
      cx.fillStyle = col; cx.beginPath(); cx.arc(0, 0, .11, 0, TAU); cx.fill(); cx.strokeStyle = '#33373a'; cx.lineWidth = .03; cx.stroke();
    } else {   // la barriera: due blocchi di cemento con la giuntura, il bordo in luce e la striscia del giocatore
      const m = .02, b = L / 2;
      [-1, 0].forEach(k => {
        const x = k * b + m, a = b - 2 * m;
        box(x, -.15, a, .3, '#a9adb0', '#4a4f53', .04); box(x + .02, -.05, a - .04, .1, '#d5d8d9');
      });
      cx.strokeStyle = col; cx.lineWidth = .06; cx.beginPath(); cx.moveTo(-L / 2, 0); cx.lineTo(L / 2, 0); cx.stroke();
    }
    cx.restore();
  };
  function stone(cx, x, y, r, a, col) {
    cx.fillStyle = col; cx.beginPath();
    for (let k = 0; k < 5; k++) { const b = a + k * TAU / 5, rr = r * (.7 + .3 * hash(x * 31 + y * 17 + k)); k ? cx.lineTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr) : cx.moveTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr); }
    cx.closePath(); cx.fill();
    cx.strokeStyle = 'rgba(40,30,22,.55)'; cx.lineWidth = r * .25; cx.stroke();
  }
  // le macerie di un pezzo crollato: terra bruciata, sassi sparsi, i due monconi, e per la porta le assi spezzate
  function rubble(cx, p, i, now) {
    const dx = p.x2 - p.x1, dy = p.y2 - p.y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    cx.save();
    cx.fillStyle = 'rgba(55,42,30,.25)';   // la terra annerita
    cx.beginPath(); cx.ellipse(p.x, p.y, L * .6, .34, Math.atan2(dy, dx), 0, TAU); cx.fill();
    // i monconi: un pezzetto di muro rotto a ogni estremità, con il bordo seghettato
    [[p.x1, p.y1, 1], [p.x2, p.y2, -1]].forEach(([x, y, s], k) => {
      const l = .14 + .1 * hash(i * 7 + k), ex = x + ux * s * l, ey = y + uy * s * l, j = .06 * s;
      cx.fillStyle = now ? '#a9adb0' : p.gate ? '#6e5a44' : '#9a8a78'; cx.strokeStyle = now ? '#3f4448' : '#3d3329'; cx.lineWidth = .04;
      cx.beginPath();
      cx.moveTo(x + nx * .14, y + ny * .14); cx.lineTo(ex + nx * .14 - ux * j, ey + ny * .14 - uy * j);
      cx.lineTo(ex + nx * .03 + ux * j, ey + ny * .03 + uy * j); cx.lineTo(ex - nx * .06 - ux * j, ey - ny * .06 - uy * j);
      cx.lineTo(ex - nx * .14 + ux * j * .5, ey - ny * .14 + uy * j * .5); cx.lineTo(x - nx * .14, y - ny * .14);
      cx.closePath(); cx.fill(); cx.stroke();
    });
    // i sassi: tanti, sparsi da tutte e due le parti (di più verso fuori, dove è caduto il muro)
    const n = p.tower ? 22 : 15;
    for (let k = 0; k < n; k++) {
      const h1 = hash(i * 53 + k), h2 = hash(i * 91 + k * 3), h3 = hash(i * 13 + k * 7);
      const t = .12 + h1 * .76, off = (h2 - .4) * (p.tower ? 1.1 : .8), r = .05 + h3 * (p.tower ? .11 : .08);
      stone(cx, p.x1 + dx * t + nx * off, p.y1 + dy * t + ny * off, r, h2 * TAU, (now ? CEMENT : STONE)[(i + k) % STONE.length]);
    }
    if (now && !p.gate) for (let k = 0; k < 4; k++) {   // i ferri del cemento armato, piegati
      const t = .2 + .2 * k, s = hash(i * 17 + k) - .5, x = p.x1 + dx * t, y = p.y1 + dy * t;
      cx.strokeStyle = '#7a3f24'; cx.lineWidth = .03; cx.beginPath(); cx.moveTo(x, y); cx.quadraticCurveTo(x + nx * .12, y + ny * .12, x + nx * .2 + ux * s * .3, y + ny * .2 + uy * s * .3); cx.stroke();
    }
    if (p.gate) {   // le assi della porta, spezzate e un po' bruciate
      for (let k = 0; k < 5; k++) {
        const h1 = hash(i * 3 + k * 11), h2 = hash(i * 5 + k * 17), t = .2 + h1 * .6, off = (h2 - .5) * .7, a = Math.atan2(dy, dx) + (h2 - .5) * 2;
        const x = p.x1 + dx * t + nx * off, y = p.y1 + dy * t + ny * off, l = .18 + h1 * .12;
        cx.strokeStyle = now ? (k % 2 ? '#d3372f' : '#f4f4f0') : k % 2 ? '#5a3a1a' : '#2e2016'; cx.lineWidth = .06; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); cx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); cx.stroke();
      }
    }
    cx.restore();
  }
  // una crepa: una riga a zigzag che attraversa il muro
  function crack(cx, w, t, seed, wood) {
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const half = w.tower ? .16 : .1, x0 = w.x1 + dx * t, y0 = w.y1 + dy * t;
    cx.strokeStyle = wood ? '#2b1a0c' : '#2a2018'; cx.lineWidth = .035; cx.lineJoin = 'round'; cx.lineCap = 'round';
    cx.beginPath();
    for (let k = 0; k <= 4; k++) {
      const s = -half + 2 * half * k / 4, z = (hash(seed + k) - .5) * .14;
      const x = x0 + nx * s + ux * z, y = y0 + ny * s + uy * z;
      k ? cx.lineTo(x, y) : cx.moveTo(x, y);
    }
    cx.stroke();
    const k = 1 + Math.floor(hash(seed + 9) * 3), s = -half + 2 * half * k / 4, z = (hash(seed + k) - .5) * .14;   // un ramo
    cx.lineWidth = .022; cx.beginPath(); cx.moveTo(x0 + nx * s + ux * z, y0 + ny * s + uy * z); cx.lineTo(x0 + nx * (s + .05) + ux * (z + .12), y0 + ny * (s + .05) + uy * (z + .12)); cx.stroke();
  }
  function damage(cx, w) {
    const f = w.hp / (w.mx || 1);
    if (f >= .75) return;
    const n = f < .25 ? 3 : f < .5 ? 2 : 1, wood = !!w.gate && !w.now;
    for (let k = 0; k < n; k++) crack(cx, w, .18 + .64 * hash(w.id * 7 + k * 13), w.id * 31 + k * 5, wood);
    if (w.tower && f < .5) {   // la torre: una crepa anche sul quadrato
      cx.strokeStyle = '#2a2018'; cx.lineWidth = .03; cx.beginPath(); cx.moveTo(w.x - .3, w.y - .1); cx.lineTo(w.x - .1, w.y); cx.lineTo(w.x - .05, w.y + .18); cx.lineTo(w.x + .08, w.y + .3); cx.stroke();
    }
    if (f < .5) {   // i primi sassi caduti ai piedi del muro
      const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      for (let k = 0; k < (f < .25 ? 6 : 3); k++) {
        const t = .15 + .7 * hash(w.id * 19 + k), s = (hash(w.id * 23 + k) < .5 ? -1 : 1) * (.24 + .12 * hash(w.id + k * 5));
        stone(cx, w.x1 + dx * t + nx * s, w.y1 + dy * t + ny * s, .045 + .03 * hash(w.id * 3 + k), k, w.now ? CEMENT[k % CEMENT.length] : wood ? '#6e5a44' : STONE[k % STONE.length]);
      }
    }
    if (f < .25) {   // manca un pezzo: un morso scuro sul bordo
      const t = .3 + .4 * hash(w.id * 41), dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, s = w.tower ? .18 : .1;
      cx.fillStyle = 'rgba(30,22,16,.75)'; cx.beginPath(); cx.arc(w.x1 + dx * t + nx * s, w.y1 + dy * t + ny * s, .09, 0, TAU); cx.fill();
    }
  }

  // ---------- fuoco, fumo e bandiere (si muovono) ----------
  // dove brucia: { x, y, r: grandezza, smoke: solo fumo }
  function fires(G) {
    const S = S0(G), out = [];
    (G.walls || []).forEach(w => {
      const f = w.hp / (w.mx || 1);
      if (w.gate ? f < .6 : f < .3) out.push({ x: w.x, y: w.y, r: w.gate ? 1 : .8, seed: w.id });
    });
    DM.siegeBreaches(G).forEach((p, i) => out.push({ x: p.x, y: p.y, r: p.gate ? .8 : .7, smoke: !p.gate, seed: 500 + i }));
    const c = DM.siegeCity && DM.siegeCity(G), R = Math.min(S.r * .45, 2.2);
    const lost = c ? 1 - c.hp / (c.mx || 1) : 1, n = Math.min(8, Math.floor(lost * 9));
    for (let k = 0; k < n; k++) {
      let a = k * 2.39996 + 1;
      const d = R * (.35 + .6 * hash(k * 7 + 3));
      if (Math.cos(a) > .3 && Math.sin(a) < .2) a += 1.6;   // non sotto la bandiera della piazza
      out.push({ x: S.cx + Math.cos(a) * d, y: S.cy + Math.sin(a) * d, r: .9 + .5 * hash(k), seed: 900 + k });
    }
    if (!c) out.push({ x: S.cx, y: S.cy, r: 1.8, seed: 999 });   // la città distrutta: un grande incendio
    return out;
  }
  function flame(cx, x, y, r, t, seed, px) {
    const s = Math.max(r * .26, 6 * px), fl = 1 + .18 * Math.sin(t * 11 + seed) + .1 * Math.sin(t * 17 + seed * 2), sw = .25 * Math.sin(t * 7 + seed);
    const g = (col, k) => {
      const h = s * 1.5 * fl * k, b = s * .55 * k;
      cx.fillStyle = col; cx.beginPath(); cx.moveTo(x - b, y);
      cx.quadraticCurveTo(x - b * 1.1, y - h * .5, x + sw * b, y - h); cx.quadraticCurveTo(x + b * 1.1, y - h * .5, x + b, y);
      cx.quadraticCurveTo(x, y + b * .6, x - b, y); cx.fill();
    };
    cx.save(); cx.globalAlpha = .18 + .05 * Math.sin(t * 9 + seed); cx.fillStyle = '#ff9a3c'; cx.beginPath(); cx.arc(x, y - s * .5, s * 1.05, 0, TAU); cx.fill(); cx.restore();   // il bagliore
    g('#d8431b', 1); g('#ff9a1f', .7); g('#ffe36b', .38);
  }
  function smoke(cx, x, y, r, t, seed, px, thin) {
    const n = thin ? 3 : 5, s = Math.max(r * .13, 3.5 * px);
    for (let k = 0; k < n; k++) {
      const ph = (t * (thin ? .18 : .25) + k / n + hash(seed)) % 1, rr = s * (.5 + ph * (thin ? 1.3 : 2));
      const xx = x + ph * s * 3 + Math.sin(t * 1.3 + k + seed) * s * .3, yy = y - s * 1.5 - ph * s * (thin ? 7 : 11);
      cx.fillStyle = thin ? 'rgba(160,155,150,' + (.28 * (1 - ph)).toFixed(3) + ')' : 'rgba(70,66,62,' + (.32 * (1 - ph) * Math.min(1, ph * 5)).toFixed(3) + ')';
      cx.beginPath(); cx.arc(xx, yy, rr, 0, TAU); cx.fill();
    }
  }
  // una bandiera: l'asta e il drappo che ondeggia (sempre grande almeno qualche pixel)
  function flag(cx, x, y, h, col, t, seed, px, big) {
    h = Math.max(h, (big ? 26 : 16) * px);
    const fw = h * (big ? .62 : .55), fh = h * (big ? .4 : .36), top = y - h;
    cx.strokeStyle = '#3a2a1a'; cx.lineWidth = Math.max(h * .05, 1.4 * px); cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x, top); cx.stroke();
    cx.fillStyle = '#c9a227'; cx.beginPath(); cx.arc(x, top, Math.max(h * .045, 1.3 * px), 0, TAU); cx.fill();
    const N = 8, wave = i => Math.sin(t * 5 - i * 1.1 + seed) * fh * .16 * (i / N);
    cx.beginPath(); cx.moveTo(x, top);
    for (let i = 1; i <= N; i++) cx.lineTo(x + fw * i / N, top + wave(i));
    for (let i = N; i >= 0; i--) cx.lineTo(x + fw * i / N, top + fh + wave(i));
    cx.closePath(); cx.fillStyle = col; cx.fill();
    cx.strokeStyle = 'rgba(0,0,0,.45)'; cx.lineWidth = Math.max(h * .02, .8 * px); cx.stroke();
    if (big) { cx.fillStyle = 'rgba(255,255,255,.85)'; cx.beginPath(); cx.arc(x + fw * .45, top + fh * .5 + wave(4), fh * .2, 0, TAU); cx.fill(); }   // lo stemma
  }
  function flags(G) {
    const S = S0(G), pc = DM.PLAYER_COLORS, won = G.phase === 'over' && G.winner === S.att;
    const def = won ? pc[S.att] : pc[S.def], plaza = won || S.hold > 0 ? pc[S.att] : pc[S.def];
    const out = (G.walls || []).filter(w => w.tower).map(w => ({ x: w.x + .26, y: w.y - .26, h: .75, col: def, seed: w.id }));
    out.push({ x: S.cx + .55, y: S.cy - .1, h: 1.3, col: plaza, seed: 7, big: true });   // accanto alla città, sulla piazza
    return out;
  }
  // tutto quello che si muove, al tempo t (secondi)
  function live(G, cx, t, px) {
    flags(G).forEach(f => flag(cx, f.x, f.y, f.h, f.col, t, f.seed, px, f.big));
    const F = fires(G);
    F.forEach(f => smoke(cx, f.x, f.y, f.r, t, f.seed, px, f.smoke));
    F.filter(f => !f.smoke).forEach(f => flame(cx, f.x, f.y, f.r, t, f.seed, px));
  }
  // ---------- scale e torre d'assedio ----------
  const closest = (w, x, y) => {   // il punto del muro più vicino
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1, t = Math.max(0, Math.min(1, ((x - w.x1) * dx + (y - w.y1) * dy) / (dx * dx + dy * dy || 1)));
    return [w.x1 + dx * t, w.y1 + dy * t];
  };
  // una scala di legno: due montanti e i pioli, dalla truppa fino in cima al muro
  // (k: quanto è grande, così si vede a ogni ingrandimento; il bordo scuro la stacca dalla pedina)
  function ladder(cx, x1, y1, x2, y2, k, now) {
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, wd = k * .3, nx = -uy * wd, ny = ux * wd;
    const rails = () => { cx.beginPath(); cx.moveTo(x1 + nx, y1 + ny); cx.lineTo(x2 + nx, y2 + ny); cx.moveTo(x1 - nx, y1 - ny); cx.lineTo(x2 - nx, y2 - ny); };
    const rungs = () => { cx.beginPath(); for (let d = k * .25; d < L - k * .1; d += k * .32) { const x = x1 + ux * d, y = y1 + uy * d; cx.moveTo(x + nx, y + ny); cx.lineTo(x - nx, y - ny); } };
    cx.lineCap = 'round';
    cx.strokeStyle = 'rgba(0,0,0,.28)'; cx.lineWidth = k * .16; cx.save(); cx.translate(k * .08, k * .08); rails(); cx.stroke(); cx.restore();   // l'ombra
    cx.strokeStyle = '#2e1c0c'; cx.lineWidth = k * .16; rungs(); cx.stroke(); cx.lineWidth = k * .2; rails(); cx.stroke();   // il bordo
    cx.strokeStyle = now ? '#e3e7ea' : '#c08a4a'; cx.lineWidth = k * .09; rungs(); cx.stroke();
    cx.strokeStyle = now ? '#b4babf' : '#8a5a2b'; cx.lineWidth = k * .12; rails();   // (nel moderno è di alluminio)
    cx.stroke();
  }
  // sopra le pedine: la scala appoggiata al muro, dalla truppa (che sale) fino in cima, con la punta dentro le mura
  function ladders(cx, G, px) {
    const hid = DM.FX ? DM.FX.hidden.u : new Set(), me = DM.viewer ? DM.viewer(G) : G.p, ur = Math.max(.42, 7 * px);
    G.units.forEach(u => {
      if (!u.lad || u.hp <= 0 || u.carried || hid.has(u.id) || (DM.hiddenFrom && DM.hiddenFrom(G, u, me))) return;
      const w = (G.walls || []).find(z => z.id === u.lad);
      if (!w) return;
      const [mx, my] = closest(w, u.x, u.y), a = Math.atan2(my - u.y, mx - u.x), c = Math.cos(a), s = Math.sin(a);
      cx.save(); cx.globalAlpha = .82;
      ladder(cx, u.x - c * ur * .9, u.y - s * ur * .9, mx + c * Math.max(.5, ur * 1.1), my + s * Math.max(.5, ur * 1.1), ur, S0(G).now);
      cx.restore();
    });
  }
  function climbers(cx, G) {
    const S = S0(G);
    G.units.forEach(u => {
      if (u.hp <= 0 || u.carried) return;
      if (u.t === (DM.SIEGE_WT && DM.SIEGE_WT.k) && u.o === S.att && DM.siegeTowerTouch) {   // la torre d'assedio attaccata alle mura: il ponte abbassato
        const w = DM.siegeTowerTouch(G, u);
        if (!w) return;
        const [mx, my] = closest(w, u.x, u.y), a = Math.atan2(my - u.y, mx - u.x), ca = Math.cos(a), sa = Math.sin(a), b = .22;
        cx.fillStyle = '#8a5a2b'; cx.strokeStyle = '#3a2614'; cx.lineWidth = .03;
        cx.beginPath(); cx.moveTo(u.x - sa * b, u.y + ca * b); cx.lineTo(mx - sa * b, my + ca * b); cx.lineTo(mx + sa * b, my - ca * b); cx.lineTo(u.x + sa * b, u.y - ca * b); cx.closePath(); cx.fill(); cx.stroke();
        cx.beginPath();
        for (let d = .1; d < Math.hypot(mx - u.x, my - u.y); d += .1) { const x = u.x + ca * d, y = u.y + sa * d; cx.moveTo(x - sa * b, y + ca * b); cx.lineTo(x + sa * b, y - ca * b); }
        cx.stroke();
      }
    });
  }
  // i disegni delle truppe dell'Assedio (in un cerchio di raggio 1, bianco su colore del giocatore)
  const ICONS = {
    W(c, col) {   // torre d'assedio: alta, di assi, con le pelli bagnate davanti, il ponte in cima e le ruote
      c.beginPath(); c.moveTo(-.36, .42); c.lineTo(-.28, -.5); c.lineTo(.28, -.5); c.lineTo(.36, .42); c.closePath(); c.fill();
      c.fillStyle = col; [-.28, -.02, .24].forEach(py => c.fillRect(-.3, py, .6, .05));   // le assi
      c.fillRect(-.06, -.4, .12, .16); c.fillStyle = '#fff';   // la finestrella
      c.lineWidth = .07; c.beginPath(); c.moveTo(.28, -.5); c.lineTo(.62, -.72); c.stroke();   // il ponte alzato
      c.lineWidth = .03; c.beginPath(); c.moveTo(.62, -.72); c.lineTo(.3, -.2); c.stroke();   // la corda
      c.beginPath(); c.moveTo(-.36, -.5); c.lineTo(-.28, -.66); c.lineTo(-.14, -.5); c.lineTo(0, -.66); c.lineTo(.14, -.5); c.lineTo(.28, -.66); c.lineTo(.36, -.5); c.closePath(); c.fill();   // i merli
      [-.24, .24].forEach(px => { c.beginPath(); c.arc(px, .5, .13, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(px, .5, .04, 0, 7); c.fill(); c.fillStyle = '#fff'; });
    },
    D(c, col) {   // Petardiere: col tricorno, porta il petardo (la campana nera con la miccia)
      c.beginPath(); c.arc(-.18, -.42, .15, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-.48, -.5); c.lineTo(-.18, -.72); c.lineTo(.12, -.5); c.quadraticCurveTo(-.18, -.58, -.48, -.5); c.fill();
      c.beginPath(); c.moveTo(-.36, -.24); c.lineTo(.02, -.24); c.lineTo(0, .3); c.lineTo(-.34, .3); c.closePath(); c.fill();
      c.lineWidth = .1; c.beginPath(); c.moveTo(-.26, .3); c.lineTo(-.3, .62); c.moveTo(-.08, .3); c.lineTo(-.04, .62); c.stroke();
      c.fillStyle = '#222'; c.beginPath(); c.moveTo(.1, .28); c.quadraticCurveTo(.1, -.22, .36, -.22); c.quadraticCurveTo(.62, -.22, .62, .28); c.closePath(); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = .04; c.stroke();
      c.strokeStyle = '#f1c40f'; c.lineWidth = .05; c.beginPath(); c.moveTo(.36, -.22); c.quadraticCurveTo(.46, -.46, .6, -.42); c.stroke();
      c.fillStyle = '#ff9800'; c.beginPath(); c.arc(.62, -.43, .07, 0, 7); c.fill();
    }
  };
  DM.extraIcon = t => { const d = DM.TROOPS && DM.TROOPS[t]; return d && d.siegeTower ? ICONS.W : d && d.petard ? ICONS.D : null; };
  const animOn = () => !!(DM.FX && DM.FX.on);

  // ---------- i ganci per render.js e fx.js ----------
  // sotto le mura: le macerie delle brecce
  DM.siegeArtUnder = function (cx, G) {
    if (!S0(G)) return;
    plan(G).forEach((p, i) => { if (!(G.walls || []).some(w => near(w, p))) rubble(cx, p, i, S0(G).now); });
  };
  // sopra le mura: le crepe; con le animazioni spente anche fuoco, fumo e bandiere (fermi)
  DM.siegeArtOver = function (cx, G, px) {
    if (!S0(G)) return;
    cx.save();
    (G.walls || []).forEach(w => damage(cx, w));
    climbers(cx, G);
    if (!animOn() || G.bat.dep) live(G, cx, 0, px);
    cx.restore();
  };
  // sopra le truppe: le scale
  DM.siegeArtTop = function (cx, G, px) { if (S0(G)) ladders(cx, G, px); };
  // a ogni fotogramma (canvas delle animazioni): fuoco, fumo e bandiere al vento
  DM.siegeLive = function (G) {
    if (!S0(G) || G.bat.dep || !G.walls) return null;
    return (cx, t, F) => live(G, cx, t, 1 / F.Z);
  };
})(globalThis.DM = globalThis.DM || {});
