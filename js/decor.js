// Damamondo – dettagli che si vedono ingrandendo: alberi, montagne, onde, minerali delle miniere, case.
// Sono solo decorazioni: non cambiano le regole. Scelte provvisorie, l'utente le corregge.
(function (DM) {
  'use strict';
  const R = 32;                     // pixel per cm dello strato dei dettagli
  const cache = { map: null, ver: -1, canvas: null };

  // numero "a caso" ma sempre uguale per lo stesso punto e la stessa mappa
  const rnd = (seed, x, y, k) => { const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 3.7 + k * 19.19) * 43758.5453; return n - Math.floor(n); };

  // ---- piccoli disegni (in cm) ----
  function tree(c, x, y, s, leaf, dark) {
    c.fillStyle = '#6b4a2b'; c.fillRect(x - .02 * s, y, .04 * s, .12 * s);
    c.fillStyle = dark; c.beginPath(); c.arc(x + .02 * s, y - .02 * s, .13 * s, 0, 7); c.fill();
    c.fillStyle = leaf; c.beginPath(); c.arc(x - .02 * s, y - .05 * s, .11 * s, 0, 7); c.fill();
  }
  function pine(c, x, y, s, col) {
    c.fillStyle = '#5b4026'; c.fillRect(x - .015 * s, y + .05 * s, .03 * s, .08 * s);
    c.fillStyle = col;
    for (let i = 0; i < 3; i++) {
      const yy = y - .12 * s + i * .07 * s, w = (.06 + i * .03) * s;
      c.beginPath(); c.moveTo(x, yy - .06 * s); c.lineTo(x + w, yy + .04 * s); c.lineTo(x - w, yy + .04 * s); c.closePath(); c.fill();
    }
  }
  function peak(c, x, y, s, rock, shade, snow) {
    c.fillStyle = rock; c.beginPath(); c.moveTo(x - .22 * s, y + .12 * s); c.lineTo(x, y - .18 * s); c.lineTo(x + .22 * s, y + .12 * s); c.closePath(); c.fill();
    c.fillStyle = shade; c.beginPath(); c.moveTo(x, y - .18 * s); c.lineTo(x + .22 * s, y + .12 * s); c.lineTo(x + .03 * s, y + .12 * s); c.closePath(); c.fill();
    if (snow) { c.fillStyle = snow; c.beginPath(); c.moveTo(x, y - .18 * s); c.lineTo(x + .08 * s, y - .07 * s); c.lineTo(x, y - .09 * s); c.lineTo(x - .08 * s, y - .07 * s); c.closePath(); c.fill(); }
  }
  function strokes(c, col, w, fn) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); fn(); c.stroke(); }

  // un elemento di decorazione per bioma nel punto (x, y); h = numero a caso 0..1
  function decorate(c, b, x, y, h, h2) {
    switch (b) {
      case 'G': tree(c, x, y, 1 + h2 * .4, '#3fa04f', '#23602f'); if (h > .5) tree(c, x + .18, y + .1, .8, '#4cae5a', '#2a6b35'); break;
      case 'P':
        if (h < .1) tree(c, x, y, .9 + h2 * .3, '#7fbf5a', '#4f8a3a');
        else if (h < .4) strokes(c, '#8fb04f', .025, () => { c.moveTo(x - .05, y); c.lineTo(x - .08, y - .08); c.moveTo(x, y); c.lineTo(x, y - .1); c.moveTo(x + .05, y); c.lineTo(x + .08, y - .08); });
        break;
      case 'L':
        if (h < .55) strokes(c, '#2f6f5a', .025, () => { for (let i = -1; i <= 1; i++) { c.moveTo(x + i * .05, y + .06); c.lineTo(x + i * .07, y - .12); } });
        if (h < .3) { c.fillStyle = '#7a5532'; [-1, 0, 1].forEach(i => { c.beginPath(); c.ellipse(x + i * .07, y - .12, .018, .045, 0, 0, 7); c.fill(); }); }
        else if (h < .45) { c.fillStyle = 'rgba(40,120,140,.45)'; c.beginPath(); c.ellipse(x, y, .14, .06, 0, 0, 7); c.fill(); }
        break;
      case 'T':
        if (h < .35) pine(c, x, y, .9 + h2 * .3, '#5c7d6a');
        else if (h < .6) { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x, y, .03, 0, 7); c.arc(x + .1, y + .05, .025, 0, 7); c.fill(); }
        break;
      case 'D':
        if (h < .06) { c.fillStyle = '#4d8c45'; c.fillRect(x - .025, y - .14, .05, .2); c.fillRect(x - .1, y - .07, .06, .03); c.fillRect(x - .1, y - .11, .03, .06); c.fillRect(x + .04, y - .09, .06, .03); c.fillRect(x + .07, y - .13, .03, .06); }
        else if (h < .45) strokes(c, '#c9ad62', .03, () => { c.moveTo(x - .2, y); c.quadraticCurveTo(x - .05, y - .1, x + .1, y); c.moveTo(x - .05, y + .1); c.quadraticCurveTo(x + .08, y + .02, x + .2, y + .1); });
        break;
      case 'M': if (h < .5) peak(c, x, y, .9 + h2 * .4, '#8c7a66', '#6e5e4d'); break;
      case 'A': if (h < .65) peak(c, x, y, 1 + h2 * .5, '#9a948f', '#77716c', '#ffffff'); break;
      case 'H': if (h < .3) strokes(c, '#b8cad6', .02, () => { c.moveTo(x - .15, y - .05); c.lineTo(x - .05, y + .03); c.lineTo(x + .03, y - .04); c.lineTo(x + .14, y + .05); }); break;
      case 'I': if (h < .35) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .02; c.beginPath(); c.moveTo(x - .15, y - .05); c.lineTo(x + .02, y - .12); c.lineTo(x + .16, y); c.lineTo(x + .05, y + .1); c.lineTo(x - .12, y + .08); c.closePath(); c.stroke(); } break;
      case 'S': if (h < .1) strokes(c, 'rgba(255,255,255,.45)', .025, () => { c.moveTo(x - .14, y); c.quadraticCurveTo(x - .07, y - .06, x, y); c.quadraticCurveTo(x + .07, y + .06, x + .14, y); }); break;
      case 'F': if (h < .25) strokes(c, 'rgba(255,255,255,.6)', .02, () => { c.moveTo(x - .08, y); c.quadraticCurveTo(x, y - .04, x + .08, y); }); break;
      case 'V': if (h < .4) { c.fillStyle = h < .2 ? '#4b2a1e' : 'rgba(90,90,90,.55)'; c.beginPath(); c.arc(x, y, .06 + h2 * .05, 0, 7); c.fill(); } break;
      case 'Z': if (h < .6) { c.fillStyle = h < .3 ? '#ffd23f' : '#ff8a1f'; c.beginPath(); c.arc(x, y, .04 + h2 * .05, 0, 7); c.fill(); } break;
    }
  }

  // Strato dei dettagli del terreno, rifatto solo quando la mappa cambia (eruzioni)
  DM.detailLayer = function (map) {
    if (cache.map === map && cache.ver === map.version) return cache.canvas;
    const cv = cache.canvas || document.createElement('canvas'), W = map.W || 60, H = map.H || 42;
    cv.width = W * R; cv.height = H * R;
    const c = cv.getContext('2d');
    c.setTransform(R, 0, 0, R, 0, 0);
    c.clearRect(0, 0, W, H);
    const seed = map.seed || 1;
    for (let gy = .25; gy < H; gy += .5) {
      for (let gx = .25; gx < W; gx += .5) {
        const x = gx + (rnd(seed, gx, gy, 1) - .5) * .4, y = gy + (rnd(seed, gx, gy, 2) - .5) * .4;
        const b = DM.mapAt(map, x, y);
        if (!b) continue;
        // niente decorazioni a cavallo di due biomi (alberi nell'acqua…)
        if ([[.2, 0], [-.2, 0], [0, .2], [0, -.2]].some(([dx, dy]) => DM.mapAt(map, x + dx, y + dy) !== b)) continue;
        decorate(c, b, x, y, rnd(seed, gx, gy, 3), rnd(seed, gx, gy, 4));
      }
    }
    Object.assign(cache, { map, ver: map.version, canvas: cv });
    return cv;
  };

  // ---- minerale che esce dalle miniere ----
  const ORE = { carbone: '#222', rame: '#c26a2e', piombo: '#5d6670', ferro: '#8a5a4a', oro: '#f2c230', argento: '#d9dde3',
    platino: '#c8d3e0', diamanti: '#8fe8ff', titanio: '#9aa7b3', uranio: '#7dff4a', petrolio: '#111', ossidiana: '#2b1d33' };
  DM.ORE_COL = ORE;
  function sparkle(c, x, y, s) {
    c.strokeStyle = '#fff'; c.lineWidth = s * .25; c.beginPath();
    c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke();
  }
  DM.drawOre = function (c, m, z) {
    const x = m.x, y = m.y, col = ORE[m.mt] || '#888';
    if (m.mt === 'petrolio') {
      // zampillo di petrolio che esce dal terreno
      c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.ellipse(x + .45 * z, y + .35 * z, .35 * z, .1 * z, 0, 0, 7); c.fill();
      c.strokeStyle = '#111'; c.lineWidth = .07 * z; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + .45 * z, y + .3 * z); c.quadraticCurveTo(x + .5 * z, y - .5 * z, x + .75 * z, y - .2 * z); c.stroke();
      c.beginPath(); c.moveTo(x + .45 * z, y + .3 * z); c.quadraticCurveTo(x + .4 * z, y - .55 * z, x + .2 * z, y - .3 * z); c.stroke();
      c.fillStyle = '#111';
      [[.82, -.1], [.15, -.18], [.9, .05], [.62, -.45], [.3, -.5]].forEach(([dx, dy], i) => { c.beginPath(); c.arc(x + dx * z, y + dy * z, (.04 + (i % 2) * .02) * z, 0, 7); c.fill(); });
      return;
    }
    if (m.mt === 'legno') {
      // pila di tronchi (tre sotto, due sopra) con il ceppo tagliato
      c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = .015 * z;
      [[.38, .48], [.54, .48], [.7, .48], [.46, .34], [.62, .34]].forEach(([dx, dy]) => {
        const px = x + dx * z, py = y + dy * z, r = .075 * z;
        c.fillStyle = '#8b5a2b'; c.fillRect(px - .16 * z, py - r, .16 * z, 2 * r);
        c.fillStyle = '#d9a86a'; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.stroke();
        c.strokeStyle = '#a8743e'; c.beginPath(); c.arc(px, py, r * .45, 0, 7); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.5)';
      });
      c.fillStyle = '#7a4a22'; c.fillRect(x + .78 * z, y + .1 * z, .14 * z, .16 * z);
      c.fillStyle = '#d9a86a'; c.beginPath(); c.ellipse(x + .85 * z, y + .1 * z, .07 * z, .03 * z, 0, 0, 7); c.fill();
      return;
    }
    if (m.mt === 'pietra') {
      // blocchi di pietra squadrati, come in una cava
      [[.32, .4, .2, .14], [.54, .4, .2, .14], [.76, .4, .16, .14], [.42, .26, .2, .14], [.64, .26, .18, .14]].forEach(([dx, dy, w, h], i) => {
        const px = x + dx * z, py = y + dy * z;
        c.fillStyle = i % 2 ? '#9a9a93' : '#b3b2aa'; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = .015 * z;
        c.fillRect(px - w * z / 2, py - h * z / 2, w * z, h * z); c.strokeRect(px - w * z / 2, py - h * z / 2, w * z, h * z);
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(px - w * z / 2, py - h * z / 2, w * z, .03 * z);
      });
      return;
    }
    // mucchietto di minerale accanto alla miniera
    const pts = [[.5, .3], [.62, .18], [.38, .42], [.66, .4], [.52, .5]];
    pts.forEach(([dx, dy], i) => {
      const px = x + dx * z, py = y + dy * z, r = (.08 + (i % 3) * .02) * z;
      c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = .015 * z;
      c.beginPath();
      if (m.mt === 'diamanti' || m.mt === 'ossidiana') { c.moveTo(px, py - r * 1.3); c.lineTo(px + r, py); c.lineTo(px, py + r * 1.3); c.lineTo(px - r, py); c.closePath(); }
      else for (let k = 0; k < 6; k++) { const a = k * 1.047 + i; c.lineTo(px + Math.cos(a) * r * (k % 2 ? .8 : 1.1), py + Math.sin(a) * r * (k % 2 ? .8 : 1.1)); }
      c.fill(); c.stroke();
    });
    if (m.mt === 'uranio') { c.fillStyle = 'rgba(125,255,74,.25)'; c.beginPath(); c.arc(x + .52 * z, y + .38 * z, .3 * z, 0, 7); c.fill(); }
    if (['oro', 'argento', 'platino', 'diamanti'].includes(m.mt)) { sparkle(c, x + .7 * z, y + .08 * z, .07 * z); sparkle(c, x + .35 * z, y + .2 * z, .05 * z); }
  };

  // ---- dettagli degli edifici ----
  DM.drawBuildingDetail = function (c, s, z, col) {
    const house = (x, y, w) => {
      c.fillStyle = '#f4efe6'; c.fillRect(x - w, y - w * .4, 2 * w, w * 1.2);
      c.fillStyle = '#3b2a24'; c.beginPath(); c.moveTo(x - w * 1.2, y - w * .4); c.lineTo(x, y - w * 1.3); c.lineTo(x + w * 1.2, y - w * .4); c.closePath(); c.fill();
    };
    if (s.k === 'cap') {   // la Capitale: case attorno alla stella (la stella si disegna sopra)
      [[-.78, .42], [.78, .42], [-.72, -.5], [.72, -.5], [-.3, .85], [.3, .85]].forEach(([dx, dy], i) => house(s.x + dx * z, s.y + dy * z, (.16 + (i % 2) * .03) * z));
    } else if (s.k === 'citta') { house(s.x - .2 * z, s.y + .1 * z, .12 * z); house(s.x + .2 * z, s.y + .12 * z, .12 * z); house(s.x, s.y - .18 * z, .14 * z); }
    else if (s.k === 'acc') {
      c.fillStyle = '#e8d9b5'; c.strokeStyle = '#6b5333'; c.lineWidth = .02 * z;
      c.beginPath(); c.moveTo(s.x - .25 * z, s.y + .2 * z); c.lineTo(s.x, s.y - .22 * z); c.lineTo(s.x + .25 * z, s.y + .2 * z); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = col; c.beginPath(); c.moveTo(s.x, s.y + .2 * z); c.lineTo(s.x, s.y - .05 * z); c.stroke();
    }
  };

  // ---- stili delle truppe (premi dei trofei dei kit) ----
  const star5 = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); };
  // Città dei mercanti: tre bancarelle con le tende colorate al posto delle casette
  DM.drawMarket = function (c, s, z) {
    const stall = (sx, sy, w, stripe) => {
      c.fillStyle = '#e9d9b8'; c.fillRect(sx - w * .8, sy, w * 1.6, w * .9);
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff' : stripe; c.beginPath(); c.moveTo(sx - w + i * w * .5, sy); c.lineTo(sx - w + (i + .5) * w * .5, sy - w * .7); c.lineTo(sx - w + (i + 1) * w * .5, sy); c.closePath(); c.fill(); c.fillRect(sx - w + i * w * .5, sy, w * .5, w * .18); }
      c.fillStyle = '#ffd54a'; c.beginPath(); c.arc(sx - w * .3, sy + w * .45, w * .14, 0, 7); c.arc(sx + w * .3, sy + w * .45, w * .14, 0, 7); c.fill();
    };
    const k = .55 * z;   // mezzo lato del quadrato della Città
    stall(s.x - .42 * k, s.y + .05 * k, .32 * k, '#e74c3c'); stall(s.x + .42 * k, s.y + .1 * k, .32 * k, '#2e86de'); stall(s.x, s.y - .45 * k, .34 * k, '#f39c12');
  };
  // Accampamento della tribù: due tende a cono e il fuoco in mezzo
  DM.drawCamp = function (c, s, sz, col) {
    const z = .35 * sz, x = s.x, y = s.y;
    const tent = (tx, ty, w) => {
      c.fillStyle = '#e8d9b5'; c.beginPath(); c.moveTo(tx - w, ty + w); c.lineTo(tx, ty - w * 1.1); c.lineTo(tx + w, ty + w); c.closePath(); c.fill();
      c.strokeStyle = '#6b5333'; c.lineWidth = w * .1; c.stroke();
      c.fillStyle = '#6b5333'; c.beginPath(); c.moveTo(tx - w * .25, ty + w); c.lineTo(tx, ty + w * .2); c.lineTo(tx + w * .25, ty + w); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(tx - w * .2, ty - w * 1.4); c.lineTo(tx, ty - w * 1.05); c.lineTo(tx + w * .2, ty - w * 1.4); c.stroke();
      c.fillStyle = col; c.fillRect(tx - w * .6, ty + w * .1, w * 1.2, w * .14);
    };
    tent(x - .45 * z, y - .1 * z, .4 * z); tent(x + .45 * z, y - .1 * z, .4 * z);
    c.strokeStyle = '#5a3a1e'; c.lineWidth = z * .08; c.beginPath(); c.moveTo(x - .2 * z, y + .75 * z); c.lineTo(x + .2 * z, y + .6 * z); c.moveTo(x + .2 * z, y + .75 * z); c.lineTo(x - .2 * z, y + .6 * z); c.stroke();
    const fl = (k, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x - .16 * z * k, y + .68 * z); c.quadraticCurveTo(x - .12 * z * k, y + .38 * z * k, x, y + (.68 - .48 * k) * z); c.quadraticCurveTo(x + .12 * z * k, y + .38 * z * k, x + .16 * z * k, y + .68 * z); c.closePath(); c.fill(); };
    fl(1, '#ff7a1a'); fl(.65, '#ffd54a');
  };
  const STYLE_ICONS = {
    tribu: {   // Capotribù (Tribù): guerriero con la fascia e le piume, arco teso con la freccia
      S(c, col) {
        c.beginPath(); c.arc(0, -.36, .16, 0, 7); c.fill();
        c.fillStyle = col; c.fillRect(-.17, -.44, .34, .06); c.fillStyle = '#fff';
        [[-.1, -.5, -.3], [.02, -.52, 0], [.13, -.5, .3]].forEach(([x, y, a]) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, -.13, .045, .14, 0, 0, 7); c.fill(); c.restore(); });
        c.beginPath(); c.moveTo(-.2, -.18); c.lineTo(.2, -.18); c.lineTo(.16, .28); c.lineTo(-.16, .28); c.closePath(); c.fill();
        c.fillStyle = col; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-.16 + i * .11, .18); c.lineTo(-.105 + i * .11, .28); c.lineTo(-.05 + i * .11, .18); c.closePath(); c.fill(); } c.fillStyle = '#fff';
        c.lineWidth = .1; c.beginPath(); c.moveTo(-.1, .28); c.lineTo(-.14, .62); c.moveTo(.1, .28); c.lineTo(.14, .62); c.stroke();
        c.lineWidth = .07; c.beginPath(); c.arc(.12, -.05, .5, -1.05, 1.05); c.stroke();
        c.lineWidth = .025; c.beginPath(); c.moveTo(.12 + .5 * Math.cos(-1.05), -.05 + .5 * Math.sin(-1.05)); c.lineTo(.3, -.05); c.lineTo(.12 + .5 * Math.cos(1.05), -.05 + .5 * Math.sin(1.05)); c.stroke();
        c.lineWidth = .04; c.beginPath(); c.moveTo(.3, -.05); c.lineTo(.78, -.05); c.stroke();
        c.beginPath(); c.moveTo(.82, -.05); c.lineTo(.7, -.11); c.lineTo(.7, .01); c.closePath(); c.fill();
      },
      N(c, col) {   // canoa con due rematori
        c.beginPath(); c.moveTo(-.8, -.02); c.quadraticCurveTo(0, .45, .8, -.02); c.quadraticCurveTo(0, .22, -.8, -.02); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-.8, -.02); c.quadraticCurveTo(0, .45, .8, -.02); c.lineTo(.8, .05); c.quadraticCurveTo(0, .55, -.8, .05); c.closePath(); c.fill();
        c.fillStyle = col; c.fillRect(-.5, .12, 1.0, .05); c.fillStyle = '#fff';
        [[-.25, -.12], [.25, -.12]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y - .18, .09, 0, 7); c.fill(); c.fillRect(x - .08, y - .1, .16, .2); });
        c.fillStyle = col; c.beginPath(); c.ellipse(-.25, -.4, .03, .08, -.3, 0, 7); c.ellipse(.25, -.4, .03, .08, .3, 0, 7); c.fill(); c.fillStyle = '#fff';   // piume
        c.lineWidth = .04; c.beginPath(); c.moveTo(-.1, -.2); c.lineTo(-.45, .35); c.moveTo(.4, -.2); c.lineTo(.05, .35); c.stroke();   // remi
        c.beginPath(); c.ellipse(-.45, .38, .04, .09, .6, 0, 7); c.ellipse(.05, .38, .04, .09, .6, 0, 7); c.fill();
      },
      T(c, col) {   // pelo lungo a frange, testa a cupola, zanne enormi arricciate
        c.beginPath(); c.moveTo(-.6, .1); c.quadraticCurveTo(-.6, -.35, -.2, -.38); c.quadraticCurveTo(.05, -.5, .3, -.42);   // schiena con la gobba
        c.quadraticCurveTo(.58, -.5, .62, -.15); c.lineTo(.6, .1);
        for (let i = 0; i <= 10; i++) { const x = .6 - i * .12, y = .3 + (i % 2) * .08; c.lineTo(x, y); }   // pelo a frange sotto
        c.closePath(); c.fill();
        c.lineWidth = .11; [-.45, -.25, .15, .35].forEach(x => { c.beginPath(); c.moveTo(x, .3); c.lineTo(x, .58); c.stroke(); });
        c.lineWidth = .09; c.beginPath(); c.moveTo(.62, -.05); c.quadraticCurveTo(.72, .25, .6, .5); c.stroke();   // proboscide
        c.strokeStyle = col; c.lineWidth = .025; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-.45 + i * .2, -.2); c.lineTo(-.5 + i * .2, .15); c.stroke(); } c.strokeStyle = '#fff';   // ciocche di pelo
        c.strokeStyle = '#fff'; c.lineWidth = .07; c.beginPath(); c.moveTo(.55, .08); c.quadraticCurveTo(.95, .2, .88, -.1); c.quadraticCurveTo(.84, -.25, .74, -.2); c.stroke();   // zanna arricciata
        c.fillStyle = col; c.beginPath(); c.arc(.45, -.2, .035, 0, 7); c.fill();
      },
      E(c, col) {   // uccello del tuono: grandi ali con i disegni a zig-zag
        c.beginPath(); c.moveTo(0, -.1); c.lineTo(-.85, -.35); c.lineTo(-.72, -.18); c.lineTo(-.85, -.08); c.lineTo(-.7, 0); c.lineTo(-.8, .1); c.lineTo(0, .12); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(0, -.1); c.lineTo(.85, -.35); c.lineTo(.72, -.18); c.lineTo(.85, -.08); c.lineTo(.7, 0); c.lineTo(.8, .1); c.lineTo(0, .12); c.closePath(); c.fill();
        c.strokeStyle = col; c.lineWidth = .05; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * .15, -.04); c.lineTo(s * .3, -.14); c.lineTo(s * .42, -.02); c.lineTo(s * .56, -.14); c.lineTo(s * .68, -.04); c.stroke(); }); c.strokeStyle = '#fff';
        c.beginPath(); c.moveTo(-.13, -.15); c.lineTo(.13, -.15); c.lineTo(.1, .35); c.lineTo(-.1, .35); c.closePath(); c.fill();
        c.beginPath(); c.arc(0, -.3, .13, 0, 7); c.fill();
        c.beginPath(); c.moveTo(-.06, -.4); c.quadraticCurveTo(0, -.6, .12, -.5); c.lineTo(.04, -.38); c.closePath(); c.fill();   // becco ricurvo
        c.beginPath(); c.moveTo(-.16, .35); c.lineTo(0, .58); c.lineTo(.16, .35); c.closePath(); c.fill();
        c.fillStyle = col; c.beginPath(); c.arc(-.04, -.32, .03, 0, 7); c.fill();
      },
      C(c, col) {   // slitta trainata da due cani
        c.lineWidth = .05; c.beginPath(); c.moveTo(-.78, .28); c.lineTo(-.15, .28); c.quadraticCurveTo(-.05, .28, -.05, .18); c.stroke();
        c.fillRect(-.72, -.05, .5, .26); c.fillStyle = col; c.fillRect(-.72, .04, .5, .05); c.fillStyle = '#fff';   // carico
        c.lineWidth = .03; c.beginPath(); c.moveTo(-.2, .1); c.lineTo(.08, .05); c.stroke();
        [[.22, .0], [.55, .12]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, .14, .07, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + .15, y - .06, .06, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + .15, y - .11); c.lineTo(x + .17, y - .18); c.lineTo(x + .2, y - .1); c.fill(); c.lineWidth = .035; [-.08, .08].forEach(d => { c.beginPath(); c.moveTo(x + d, y + .05); c.lineTo(x + d, y + .17); c.stroke(); }); c.beginPath(); c.moveTo(x - .13, y - .02); c.quadraticCurveTo(x - .2, y - .1, x - .16, y - .14); c.stroke(); });
      },
      U(c, col) {   // coccodrillo nel fiume: si vedono solo la schiena con le creste, gli occhi e il muso
        c.beginPath(); c.moveTo(-.78, .12); c.quadraticCurveTo(-.2, -.12, .3, -.02); c.lineTo(.78, .04); c.lineTo(.74, .14); c.lineTo(.3, .16); c.quadraticCurveTo(-.2, .22, -.78, .12); c.closePath(); c.fill();
        for (let i = 0; i < 5; i++) { const x = -.6 + i * .17; c.beginPath(); c.moveTo(x - .06, .04 - i * .01); c.lineTo(x, -.1 - i * .01); c.lineTo(x + .06, .02 - i * .01); c.closePath(); c.fill(); }
        c.beginPath(); c.arc(.36, -.1, .09, 0, 7); c.fill();
        c.fillStyle = col; c.beginPath(); c.arc(.38, -.11, .045, 0, 7); c.fill(); c.fillRect(.5, .06, .2, .03); c.fillStyle = '#fff';
        c.lineWidth = .06; c.globalAlpha = .75; c.beginPath(); for (let i = 0; i <= 8; i++) { const px = -.66 + i * .165, py = .36 + (i % 2 ? .05 : -.02); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); c.globalAlpha = 1;   // le onde
      },
      X(c, col) {   // zattera di tronchi con la vela e i vasi
        c.fillRect(-.62, -.05, 1.24, .4);
        c.strokeStyle = col; c.lineWidth = .03; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(-.62, -.05 + i * .08); c.lineTo(.62, -.05 + i * .08); c.stroke(); } c.strokeStyle = '#fff';
        c.lineWidth = .06; c.beginPath(); c.moveTo(0, -.05); c.lineTo(0, -.75); c.stroke();
        c.beginPath(); c.moveTo(.02, -.72); c.quadraticCurveTo(.5, -.45, .02, -.15); c.closePath(); c.fill();   // vela
        c.fillStyle = col; c.beginPath(); c.moveTo(.08, -.55); c.lineTo(.22, -.45); c.lineTo(.08, -.35); c.closePath(); c.fill(); c.fillStyle = '#fff';
        [[-.4, -.15], [-.2, -.17], [.4, -.15]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, .08, .1, 0, 0, 7); c.fill(); c.fillRect(x - .04, y - .16, .08, .06); });
      },
      A(c, col) {   // aquilone gigante a forma di uccello, con il cesto
        c.beginPath(); c.moveTo(0, -.75); c.lineTo(.6, -.2); c.lineTo(0, .2); c.lineTo(-.6, -.2); c.closePath(); c.fill();
        c.strokeStyle = col; c.lineWidth = .04; c.beginPath(); c.moveTo(0, -.75); c.lineTo(0, .2); c.moveTo(-.6, -.2); c.lineTo(.6, -.2); c.stroke();
        c.fillStyle = col; c.beginPath(); c.arc(0, -.42, .08, 0, 7); c.fill(); c.fillStyle = '#fff';
        c.strokeStyle = '#fff'; c.lineWidth = .03; c.beginPath(); c.moveTo(0, .2); c.quadraticCurveTo(.15, .3, .05, .4); c.quadraticCurveTo(-.08, .48, .05, .58); c.stroke();   // coda
        [[.12, .32], [-.03, .45], [.1, .55]].forEach(([x, y], i) => { c.fillStyle = i % 2 ? col : '#fff'; c.beginPath(); c.moveTo(x, y - .05); c.lineTo(x + .05, y); c.lineTo(x, y + .05); c.lineTo(x - .05, y); c.closePath(); c.fill(); });
        c.fillStyle = '#fff'; c.lineWidth = .02; c.beginPath(); c.moveTo(-.3, -.05); c.lineTo(-.45, .25); c.moveTo(.3, -.05); c.lineTo(.45, .25); c.stroke();
        c.fillRect(-.58, .25, .26, .18); c.fillRect(.32, .25, .26, .18);
      }
    },
    mercanti: {   // Gran mercante (Mercanti): nave mercantile con le vele colorate, carovana con il cammello
      N(c, col) {
        c.beginPath(); c.moveTo(-.66, .02); c.lineTo(.62, .02); c.quadraticCurveTo(.5, .42, 0, .4); c.quadraticCurveTo(-.5, .42, -.66, .02); c.closePath(); c.fill();
        c.lineWidth = .06; c.beginPath(); c.moveTo(-.22, .02); c.lineTo(-.22, -.68); c.moveTo(.26, .02); c.lineTo(.26, -.56); c.stroke();
        [[-.22, -.64, .34, .5], [.26, -.52, .28, .4]].forEach(([x, y, w, h]) => {
          c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y + h * .15, x + w / 2, y); c.lineTo(x + w / 2, y + h); c.quadraticCurveTo(x, y + h * 1.12, x - w / 2, y + h); c.closePath(); c.fill();
          c.fillStyle = col; c.fillRect(x - w / 2, y + h * .3, w, h * .16); c.fillRect(x - w / 2, y + h * .65, w, h * .16); c.fillStyle = '#fff';
        });
        c.fillStyle = col; c.fillRect(.4, -.12, .14, .12); c.fillRect(-.56, -.12, .14, .12); c.fillStyle = '#fff';
        c.beginPath(); c.moveTo(.26, -.56); c.lineTo(.48, -.62); c.lineTo(.26, -.68); c.closePath(); c.fill();
      },
      C(c, col) {
        c.beginPath(); c.ellipse(.22, -.02, .26, .14, 0, 0, 7); c.fill();
        c.beginPath(); c.arc(.14, -.15, .1, 0, 7); c.arc(.32, -.14, .09, 0, 7); c.fill();
        c.lineWidth = .09; c.beginPath(); c.moveTo(.42, -.04); c.quadraticCurveTo(.56, -.12, .56, -.34); c.stroke();
        c.beginPath(); c.ellipse(.62, -.36, .1, .06, 0, 0, 7); c.fill();
        c.lineWidth = .06; [.05, .15, .3, .4].forEach(x => { c.beginPath(); c.moveTo(x, .08); c.lineTo(x, .38); c.stroke(); });
        c.beginPath(); c.moveTo(-.05, 0); c.lineTo(-.2, .02); c.stroke();
        c.beginPath(); c.arc(-.48, -.08, .24, Math.PI, 0); c.lineTo(-.24, .14); c.lineTo(-.72, .14); c.closePath(); c.fill();
        c.fillStyle = col; c.fillRect(-.7, -.02, .44, .05); c.fillStyle = '#fff';
        c.beginPath(); c.arc(-.48, .26, .1, 0, 7); c.fill();
      },
      S(c, col) {   // guardia del mercato: turbante con la gemma, veste lunga, lancia con la bandierina
        c.beginPath(); c.arc(0, -.36, .15, 0, 7); c.fill();
        c.beginPath(); c.ellipse(0, -.48, .22, .13, 0, 0, 7); c.fill();
        c.fillStyle = col; c.beginPath(); c.arc(0, -.5, .05, 0, 7); c.fill(); c.fillStyle = '#fff';
        c.beginPath(); c.moveTo(-.2, -.2); c.lineTo(.2, -.2); c.lineTo(.3, .6); c.lineTo(-.3, .6); c.closePath(); c.fill();
        c.fillStyle = col; c.fillRect(-.22, .05, .44, .07); c.fillStyle = '#fff';
        c.lineWidth = .06; c.beginPath(); c.moveTo(.42, .62); c.lineTo(.42, -.62); c.stroke();
        c.beginPath(); c.moveTo(.42, -.78); c.lineTo(.36, -.6); c.lineTo(.48, -.6); c.closePath(); c.fill();
        c.fillStyle = col; c.beginPath(); c.moveTo(.42, -.58); c.lineTo(.68, -.5); c.lineTo(.42, -.42); c.closePath(); c.fill();
      },
      T(c, col) {   // elefante con il palanchino a strisce
        c.beginPath(); c.ellipse(-.05, .1, .45, .27, 0, 0, 7); c.fill();
        c.beginPath(); c.arc(.4, -.02, .2, 0, 7); c.fill();
        c.lineWidth = .1; c.beginPath(); c.moveTo(.55, .05); c.quadraticCurveTo(.68, .3, .58, .48); c.stroke();
        c.beginPath(); c.ellipse(.3, .02, .1, .16, -.3, 0, 7); c.fill();
        [-.35, -.15, .1, .25].forEach(x => { c.beginPath(); c.moveTo(x, .3); c.lineTo(x, .55); c.stroke(); });
        c.fillRect(-.35, -.3, .5, .18); c.fillStyle = col; c.fillRect(-.35, -.24, .5, .05); c.fillStyle = '#fff';
        c.beginPath(); c.moveTo(-.4, -.3); c.quadraticCurveTo(-.1, -.62, .2, -.3); c.closePath(); c.fill();
        c.fillStyle = '#ffd54a'; c.beginPath(); c.arc(-.1, -.5, .04, 0, 7); c.fill();
      },
      E(c, col) {   // falco messaggero con il sacchetto di monete
        c.beginPath(); c.moveTo(0, -.1); c.quadraticCurveTo(-.45, -.45, -.85, -.3); c.lineTo(-.65, -.18); c.lineTo(-.78, -.08); c.quadraticCurveTo(-.4, .02, 0, .08); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(0, -.1); c.quadraticCurveTo(.45, -.45, .85, -.3); c.lineTo(.65, -.18); c.lineTo(.78, -.08); c.quadraticCurveTo(.4, .02, 0, .08); c.closePath(); c.fill();
        c.beginPath(); c.ellipse(0, .02, .11, .25, 0, 0, 7); c.fill();
        c.beginPath(); c.arc(0, -.26, .1, 0, 7); c.fill();
        c.fillStyle = '#ffd54a'; c.beginPath(); c.moveTo(-.03, -.34); c.lineTo(0, -.43); c.lineTo(.03, -.34); c.closePath(); c.fill(); c.fillStyle = '#fff';
        c.beginPath(); c.moveTo(-.1, .25); c.lineTo(0, .42); c.lineTo(.1, .25); c.closePath(); c.fill();
        c.beginPath(); c.arc(0, .56, .14, 0, 7); c.fill(); c.fillRect(-.06, .38, .12, .08);
        c.fillStyle = col; c.fillRect(-.07, .44, .14, .04); c.fillStyle = '#ffd54a'; c.beginPath(); c.arc(0, .58, .05, 0, 7); c.fill();
      },
      U(c, col) {   // balena dei mercanti: la sella a strisce con i sacchi delle merci, soffia monete
        c.beginPath(); c.moveTo(-.62, .14); c.quadraticCurveTo(-.55, -.24, -.05, -.22); c.quadraticCurveTo(.45, -.2, .55, .1); c.quadraticCurveTo(.5, .34, -.05, .34); c.quadraticCurveTo(-.45, .34, -.62, .14); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(.5, .1); c.lineTo(.82, -.12); c.lineTo(.74, .1); c.lineTo(.84, .3); c.closePath(); c.fill();
        c.fillStyle = col; c.beginPath(); c.arc(-.4, .06, .05, 0, 7); c.fill();
        c.fillRect(-.14, -.25, .46, .12); c.fillStyle = '#fff'; c.fillRect(-.14, -.21, .46, .035);   // la sella a strisce
        [[-.02, -.4, .14], [.22, -.38, .12]].forEach(([x, y, r]) => { c.beginPath(); c.moveTo(x - r * .4, y - r * 1.05); c.lineTo(x + r * .4, y - r * 1.05); c.lineTo(x + r * .2, y - r * .6); c.quadraticCurveTo(x + r * 1.1, y - r * .3, x + r, y + r * .5); c.lineTo(x - r, y + r * .5); c.quadraticCurveTo(x - r * 1.1, y - r * .3, x - r * .2, y - r * .6); c.closePath(); c.fill(); });   // i sacchi
        c.fillStyle = col; c.fillRect(-.07, -.53, .1, .035); c.fillRect(.17, -.49, .09, .035); c.fillStyle = '#fff';
        c.lineWidth = .06; c.beginPath(); c.moveTo(-.4, -.2); c.lineTo(-.4, -.38); c.stroke();
        [[-.4, -.54, .12], [-.62, -.4, .09]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = col; c.font = 'bold ' + (r * 1.5) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', x, y + r * .08); c.fillStyle = '#fff'; });   // le monete
        c.lineWidth = .06; c.globalAlpha = .75; c.beginPath(); for (let i = 0; i <= 8; i++) { const px = -.66 + i * .165, py = .48 + (i % 2 ? .05 : -.02); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); c.globalAlpha = 1;   // le onde
      },
      X(c, col) {   // galeone a tre alberi con il forziere sul ponte
        c.beginPath(); c.moveTo(-.72, -.04); c.lineTo(.62, -.04); c.lineTo(.72, -.2); c.lineTo(.6, .36); c.lineTo(-.6, .36); c.closePath(); c.fill();
        c.fillStyle = col; for (let i = 0; i < 5; i++) c.fillRect(-.5 + i * .24, .1, .1, .08); c.fillStyle = '#fff';
        c.lineWidth = .05; [-.35, .05, .4].forEach(x => { c.beginPath(); c.moveTo(x, -.04); c.lineTo(x, -.7 + Math.abs(x) * .2); c.stroke(); });
        [[-.35, -.62, .3, .45], [.05, -.68, .34, .5], [.4, -.56, .26, .4]].forEach(([x, y, w, h]) => { c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y + h * .2, x + w / 2, y); c.lineTo(x + w / 2, y + h); c.quadraticCurveTo(x, y + h * 1.15, x - w / 2, y + h); c.closePath(); c.fill(); });
        c.fillStyle = col; c.fillRect(-.6, -.2, .2, .14); c.fillStyle = '#ffd54a'; c.fillRect(-.53, -.15, .06, .05);
      },
      A(c, col) {   // galeone volante con le ali di seta a righe
        c.beginPath(); c.moveTo(-.1, -.15); c.quadraticCurveTo(-.5, -.65, -.85, -.35); c.quadraticCurveTo(-.5, -.25, -.15, .05); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(.1, -.15); c.quadraticCurveTo(.5, -.65, .85, -.35); c.quadraticCurveTo(.5, -.25, .15, .05); c.closePath(); c.fill();
        c.strokeStyle = col; c.lineWidth = .05; c.beginPath(); c.moveTo(-.15, -.12); c.quadraticCurveTo(-.45, -.42, -.75, -.33); c.moveTo(.15, -.12); c.quadraticCurveTo(.45, -.42, .75, -.33); c.stroke(); c.strokeStyle = '#fff';
        c.beginPath(); c.moveTo(-.6, .05); c.lineTo(.6, .05); c.quadraticCurveTo(.45, .42, 0, .42); c.quadraticCurveTo(-.45, .42, -.6, .05); c.closePath(); c.fill();
        c.lineWidth = .05; c.beginPath(); c.moveTo(0, .05); c.lineTo(0, -.6); c.stroke();
        c.beginPath(); c.moveTo(-.2, -.56); c.quadraticCurveTo(0, -.45, .2, -.56); c.lineTo(.2, -.2); c.quadraticCurveTo(0, -.1, -.2, -.2); c.closePath(); c.fill();
        c.fillStyle = col; c.fillRect(-.2, -.42, .4, .07);
      }
    },
    miniera: {   // Re della miniera (Minatori): minatore con elmetto e piccone, trivella, carrello da miniera
      S(c, col) {
        c.fillStyle = 'rgba(255,240,150,.55)'; c.beginPath(); c.moveTo(.12, -.48); c.lineTo(.75, -.72); c.lineTo(.75, -.3); c.closePath(); c.fill(); c.fillStyle = '#fff';
        c.beginPath(); c.arc(0, -.38, .16, 0, 7); c.fill();
        c.beginPath(); c.arc(0, -.44, .24, Math.PI, 0); c.fill(); c.fillRect(-.3, -.46, .6, .06);
        c.fillStyle = '#ffd54a'; c.beginPath(); c.arc(.12, -.52, .07, 0, 7); c.fill(); c.fillStyle = '#fff';
        c.beginPath(); c.moveTo(-.22, -.18); c.lineTo(.22, -.18); c.lineTo(.18, .3); c.lineTo(-.18, .3); c.closePath(); c.fill();
        c.fillStyle = col; c.fillRect(-.2, -.02, .4, .06); c.fillStyle = '#fff';
        c.lineWidth = .1; c.beginPath(); c.moveTo(-.1, .3); c.lineTo(-.14, .62); c.moveTo(.1, .3); c.lineTo(.14, .62); c.stroke();
        c.lineWidth = .08; c.beginPath(); c.moveTo(-.5, .45); c.lineTo(-.3, -.2); c.stroke();
        c.beginPath(); c.moveTo(-.62, -.06); c.quadraticCurveTo(-.36, -.36, -.02, -.3); c.quadraticCurveTo(-.34, -.24, -.62, -.06); c.closePath(); c.fill();
        c.lineWidth = .06; c.beginPath(); c.moveTo(-.62, -.06); c.quadraticCurveTo(-.36, -.36, -.02, -.3); c.stroke();
      },
      T(c, col) {
        c.beginPath(); if (c.roundRect) c.roundRect(-.62, .1, 1.0, .3, .15); else c.rect(-.62, .1, 1.0, .3); c.fill();
        c.fillStyle = col; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-.48 + i * .24, .25, .06, 0, 7); c.fill(); } c.fillStyle = '#fff';
        c.fillRect(-.5, -.25, .7, .35);
        c.fillStyle = col; c.fillRect(-.38, -.18, .2, .14); c.fillStyle = '#fff';
        c.beginPath(); c.moveTo(.2, -.22); c.lineTo(.78, -.04); c.lineTo(.2, .14); c.closePath(); c.fill();
        c.strokeStyle = col; c.lineWidth = .05; for (let i = 0; i < 3; i++) { const x = .3 + i * .14; c.beginPath(); c.moveTo(x, -.18 + i * .045); c.lineTo(x + .08, .1 - i * .045); c.stroke(); } c.strokeStyle = '#fff';
      },
      C(c, col) {
        c.lineWidth = .06; c.beginPath(); c.moveTo(-.7, .45); c.lineTo(.7, .45); c.stroke();
        c.beginPath(); c.moveTo(-.55, -.15); c.lineTo(.55, -.15); c.lineTo(.42, .25); c.lineTo(-.42, .25); c.closePath(); c.fill();
        c.fillStyle = col; c.fillRect(-.5, -.04, 1.0, .05); c.fillStyle = '#fff';
        [[-.3, -.22, .14], [0, -.28, .16], [.28, -.2, .13]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
        c.fillStyle = '#ffd54a'; c.beginPath(); c.arc(0, -.3, .06, 0, 7); c.fill(); c.fillStyle = '#fff';
        c.beginPath(); c.arc(-.28, .33, .1, 0, 7); c.arc(.28, .33, .1, 0, 7); c.fill();
      },
      N(c, col) {   // chiatta di legno carica di carbone, con il cannoncino
        c.beginPath(); c.moveTo(-.68, -.02); c.lineTo(.68, -.02); c.lineTo(.56, .34); c.lineTo(-.56, .34); c.closePath(); c.fill();
        c.fillStyle = col; c.fillRect(-.6, .08, 1.2, .06); c.fillStyle = '#fff';
        [[-.35, -.12, .13], [-.15, -.18, .15], [.08, -.12, .13]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
        c.fillStyle = col; c.beginPath(); c.arc(-.15, -.2, .05, 0, 7); c.arc(.08, -.14, .04, 0, 7); c.fill(); c.fillStyle = '#fff';
        c.fillRect(.3, -.2, .16, .18); c.lineWidth = .07; c.beginPath(); c.moveTo(.4, -.14); c.lineTo(.7, -.3); c.stroke();
      },
      E(c, col) {   // dirigibile da esplorazione con la lampada e l'elica
        c.beginPath(); c.ellipse(0, -.2, .62, .3, 0, 0, 7); c.fill();
        c.fillStyle = col; c.fillRect(-.5, -.23, 1.0, .06); c.fillStyle = '#fff';
        c.beginPath(); c.moveTo(-.6, -.2); c.lineTo(-.8, -.42); c.lineTo(-.8, .02); c.closePath(); c.fill();
        c.lineWidth = .03; c.beginPath(); c.moveTo(-.2, .08); c.lineTo(-.15, .2); c.moveTo(.2, .08); c.lineTo(.15, .2); c.stroke();
        c.fillRect(-.2, .2, .4, .16);
        c.fillStyle = '#ffd54a'; c.beginPath(); c.arc(.24, .28, .06, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,240,150,.5)'; c.beginPath(); c.moveTo(.28, .28); c.lineTo(.7, .5); c.lineTo(.7, .1); c.closePath(); c.fill(); c.fillStyle = '#fff';
        c.lineWidth = .05; c.beginPath(); c.moveTo(.62, -.32); c.lineTo(.62, -.08); c.stroke();
      },
      U(c, col) {   // pesce lanterna con l'elmetto da minatore: la lucina che penzola è la lampada dell'elmetto
        c.beginPath(); c.moveTo(-.5, .06); c.quadraticCurveTo(-.4, -.28, .1, -.24); c.quadraticCurveTo(.5, -.2, .5, .1); c.quadraticCurveTo(.4, .36, .0, .34); c.quadraticCurveTo(-.4, .34, -.5, .06); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-.48, .06); c.lineTo(-.78, -.16); c.lineTo(-.72, .06); c.lineTo(-.78, .28); c.closePath(); c.fill();
        c.fillStyle = col; c.beginPath(); c.moveTo(.5, .1); c.lineTo(.2, .08); c.lineTo(.46, .22); c.closePath(); c.fill();
        [.24, .32, .4].forEach(x => { c.beginPath(); c.moveTo(x, .1); c.lineTo(x + .03, .16); c.lineTo(x + .06, .1); c.fill(); });
        c.beginPath(); c.arc(.22, -.06, .06, 0, 7); c.fill(); c.fillStyle = '#fff';
        c.beginPath(); c.arc(.12, -.26, .2, Math.PI, 0); c.fill(); c.fillRect(-.12, -.28, .48, .05);
        c.lineWidth = .05; c.beginPath(); c.moveTo(.18, -.42); c.quadraticCurveTo(.4, -.72, .6, -.5); c.stroke();
        c.beginPath(); c.arc(.6, -.44, .08, 0, 7); c.fill();
        c.globalAlpha = .45; c.beginPath(); c.arc(.6, -.44, .17, 0, 7); c.fill(); c.globalAlpha = 1;
        c.lineWidth = .06; c.globalAlpha = .75; c.beginPath(); for (let i = 0; i <= 8; i++) { const px = -.66 + i * .165, py = .54 + (i % 2 ? .05 : -.02); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); c.globalAlpha = 1;   // le onde
      },
      X(c, col) {   // battello a vapore con la ciminiera e la ruota a pale
        c.beginPath(); c.moveTo(-.7, 0); c.lineTo(.7, 0); c.lineTo(.55, .34); c.lineTo(-.55, .34); c.closePath(); c.fill();
        c.fillRect(-.4, -.28, .55, .28);
        c.fillStyle = col; c.fillRect(-.33, -.2, .12, .1); c.fillRect(-.12, -.2, .12, .1); c.fillStyle = '#fff';
        c.fillRect(.2, -.62, .14, .62); c.fillStyle = col; c.fillRect(.2, -.52, .14, .06);
        c.fillStyle = 'rgba(255,255,255,.75)'; [[.32, -.76, .1], [.46, -.88, .12], [.62, -.95, .09]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); c.fillStyle = '#fff';
        c.beginPath(); c.arc(.48, .1, .2, Math.PI, 0); c.fill();
        c.strokeStyle = col; c.lineWidth = .04; for (let i = 0; i < 4; i++) { const a = Math.PI + i * Math.PI / 4 + .3; c.beginPath(); c.moveTo(.48, .1); c.lineTo(.48 + Math.cos(a) * .2, .1 + Math.sin(a) * .2); c.stroke(); }
      },
      A(c, col) {   // gru volante: piattaforma con le eliche e il gancio con la cassa
        c.fillRect(-.6, -.3, 1.2, .14);
        c.lineWidth = .05; c.beginPath(); c.moveTo(-.5, -.3); c.lineTo(-.5, -.45); c.moveTo(.5, -.3); c.lineTo(.5, -.45); c.stroke();
        c.lineWidth = .06; c.beginPath(); c.moveTo(-.72, -.47); c.lineTo(-.28, -.47); c.moveTo(.28, -.47); c.lineTo(.72, -.47); c.stroke();
        c.fillStyle = col; c.fillRect(-.15, -.27, .3, .08); c.fillStyle = '#fff';
        c.lineWidth = .03; c.beginPath(); c.moveTo(0, -.16); c.lineTo(0, .18); c.stroke();
        c.lineWidth = .05; c.beginPath(); c.arc(0, .22, .06, -.3, Math.PI + .3); c.stroke();
        c.beginPath(); c.moveTo(-.22, .3); c.lineTo(0, .18); c.lineTo(.22, .3); c.stroke();
        c.fillRect(-.24, .3, .48, .3); c.fillStyle = col; c.fillRect(-.24, .42, .48, .05);
      }
    },
    maghi: {   // Arcimago (Maghi): Soldato con cappello a punta, barba, tunica e bastone con la sfera luminosa
      S(c, col) {
        c.beginPath(); c.moveTo(-.3, -.3); c.quadraticCurveTo(-.05, -.55, .02, -.82); c.quadraticCurveTo(.12, -.7, .2, -.68); c.quadraticCurveTo(.1, -.55, .3, -.3); c.closePath(); c.fill();
        c.beginPath(); c.ellipse(0, -.3, .36, .07, 0, 0, 7); c.fill();
        c.fillStyle = col; star5(c, .02, -.46, .08); c.fillStyle = '#fff';
        c.beginPath(); c.arc(0, -.18, .12, 0, 7); c.fill();
        c.beginPath(); c.moveTo(-.1, -.12); c.lineTo(.1, -.12); c.lineTo(0, .12); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-.18, -.05); c.lineTo(.18, -.05); c.lineTo(.3, .62); c.lineTo(-.3, .62); c.closePath(); c.fill();
        c.fillStyle = col; c.fillRect(-.3, .5, .6, .05); c.fillStyle = '#fff';
        c.lineWidth = .08; c.beginPath(); c.moveTo(.42, .62); c.lineTo(.42, -.4); c.stroke();
        const g = c.createRadialGradient(.42, -.5, 0, .42, -.5, .2); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#e2b8ff'); g.addColorStop(1, 'rgba(200,140,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(.42, -.5, .2, 0, 7); c.fill();
      },
      N(c, col) {   // barca della luna: vela a mezzaluna con le stelle
        c.beginPath(); c.moveTo(-.65, .05); c.lineTo(.65, .05); c.quadraticCurveTo(.45, .42, 0, .42); c.quadraticCurveTo(-.45, .42, -.65, .05); c.closePath(); c.fill();
        c.lineWidth = .06; c.beginPath(); c.moveTo(-.05, .05); c.lineTo(-.05, -.7); c.stroke();
        c.beginPath(); c.arc(-.05, -.32, .38, -Math.PI / 2, Math.PI / 2); c.arc(-.18, -.32, .3, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
        c.fillStyle = col; star5(c, .16, -.42, .07); star5(c, .2, -.2, .05);
        c.beginPath(); c.arc(-.4, .18, .05, 0, 7); c.arc(.35, .18, .05, 0, 7); c.fill();
      },
      T(c, col) {   // golem di pietra con la runa
        c.beginPath(); c.moveTo(-.32, -.35); c.lineTo(.32, -.35); c.lineTo(.38, .25); c.lineTo(-.38, .25); c.closePath(); c.fill();
        c.fillRect(-.18, -.62, .36, .26);
        c.beginPath(); c.moveTo(-.32, -.3); c.lineTo(-.62, .1); c.lineTo(-.5, .2); c.lineTo(-.3, -.05); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(.32, -.3); c.lineTo(.62, .1); c.lineTo(.5, .2); c.lineTo(.3, -.05); c.closePath(); c.fill();
        c.fillRect(-.3, .25, .2, .38); c.fillRect(.1, .25, .2, .38);
        c.fillStyle = col; c.fillRect(-.1, -.54, .07, .07); c.fillRect(.03, -.54, .07, .07);
        c.strokeStyle = col; c.lineWidth = .05; c.beginPath(); c.moveTo(-.12, -.2); c.lineTo(0, -.02); c.lineTo(.12, -.2); c.moveTo(0, -.02); c.lineTo(0, .15); c.stroke();
      },
      E(c, col) {   // mago sulla scopa volante
        c.lineWidth = .07; c.beginPath(); c.moveTo(-.55, .2); c.lineTo(.5, -.05); c.stroke();
        c.beginPath(); c.moveTo(-.5, .19); c.lineTo(-.85, .05); c.lineTo(-.82, .38); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-.15, .1); c.lineTo(.2, .02); c.lineTo(.1, -.35); c.lineTo(-.1, -.33); c.closePath(); c.fill();
        c.beginPath(); c.arc(0, -.42, .1, 0, 7); c.fill();
        c.beginPath(); c.moveTo(-.18, -.48); c.quadraticCurveTo(0, -.6, .05, -.85); c.quadraticCurveTo(.1, -.6, .2, -.48); c.closePath(); c.fill(); c.beginPath(); c.ellipse(0, -.48, .22, .05, 0, 0, 7); c.fill();
        c.fillStyle = col; star5(c, .04, -.6, .06);
        c.fillStyle = '#e2b8ff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-.9 - i * .08, .2 + (i % 2) * .1, .04, 0, 7); c.fill(); }
      },
      C(c, col) {   // carretto trainato da un unicorno
        c.beginPath(); c.arc(-.48, -.05, .26, Math.PI, 0); c.lineTo(-.22, .14); c.lineTo(-.74, .14); c.closePath(); c.fill();
        c.fillStyle = col; star5(c, -.48, -.06, .09); c.fillStyle = '#fff';
        c.beginPath(); c.arc(-.48, .26, .1, 0, 7); c.fill();
        c.lineWidth = .05; c.beginPath(); c.moveTo(-.2, .02); c.lineTo(-.02, .02); c.stroke();
        c.beginPath(); c.ellipse(.2, 0, .24, .13, 0, 0, 7); c.fill();
        c.lineWidth = .09; c.beginPath(); c.moveTo(.38, -.04); c.lineTo(.48, -.28); c.stroke();
        c.beginPath(); c.ellipse(.55, -.3, .12, .07, -.3, 0, 7); c.fill();
        c.lineWidth = .04; c.beginPath(); c.moveTo(.56, -.36); c.lineTo(.68, -.58); c.stroke();
        c.strokeStyle = col; c.lineWidth = .06; c.beginPath(); c.moveTo(.44, -.32); c.quadraticCurveTo(.32, -.25, .34, -.08); c.stroke(); c.strokeStyle = '#fff';
        c.lineWidth = .05; [.05, .14, .28, .36].forEach(x => { c.beginPath(); c.moveTo(x, .08); c.lineTo(x, .32); c.stroke(); });
      },
      U(c, col) {   // tartaruga marina che nuota con il cappello da mago, e si lascia dietro una scia di stelle
        c.beginPath(); c.ellipse(-.08, .04, .42, .24, 0, Math.PI, 0); c.lineTo(.34, .1); c.lineTo(-.5, .1); c.closePath(); c.fill();
        c.beginPath(); c.ellipse(.46, -.02, .14, .1, 0, 0, 7); c.fill();
        c.beginPath(); c.ellipse(.16, .2, .2, .06, .5, 0, 7); c.ellipse(-.36, .18, .16, .05, -.4, 0, 7); c.fill();
        c.fillStyle = col; c.beginPath(); c.arc(.5, -.04, .03, 0, 7); c.fill();
        c.strokeStyle = col; c.lineWidth = .035; c.beginPath(); c.moveTo(-.3, .06); c.lineTo(-.2, -.12); c.lineTo(.02, -.12); c.lineTo(.12, .06); c.moveTo(-.2, -.12); c.lineTo(-.28, -.18); c.moveTo(.02, -.12); c.lineTo(.08, -.18); c.stroke(); c.strokeStyle = '#fff'; c.fillStyle = '#fff';
        c.beginPath(); c.moveTo(.34, -.1); c.lineTo(.62, -.1); c.quadraticCurveTo(.5, -.3, .5, -.5); c.quadraticCurveTo(.62, -.6, .7, -.54); c.quadraticCurveTo(.5, -.62, .4, -.32); c.closePath(); c.fill();
        c.fillStyle = col; star5(c, .48, -.22, .05); c.fillStyle = '#fff';
        star5(c, -.62, -.12, .07); star5(c, -.74, .12, .05); star5(c, -.5, -.36, .05); star5(c, .0, -.5, .08);
        c.lineWidth = .06; c.globalAlpha = .75; c.beginPath(); for (let i = 0; i <= 8; i++) { const px = -.66 + i * .165, py = .52 + (i % 2 ? .05 : -.02); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); c.globalAlpha = 1;   // le onde
      },
      X(c, col) {   // nave fantasma: mezza trasparente, vele strappate, lanterne azzurre
        c.globalAlpha = .75;
        c.beginPath(); c.moveTo(-.7, 0); c.lineTo(.7, 0); c.quadraticCurveTo(.5, .42, 0, .42); c.quadraticCurveTo(-.5, .42, -.7, 0); c.closePath(); c.fill();
        c.lineWidth = .05; c.beginPath(); c.moveTo(-.25, 0); c.lineTo(-.25, -.7); c.moveTo(.25, 0); c.lineTo(.25, -.6); c.stroke();
        [[-.25, -.66, .4, .5], [.25, -.56, .34, .42]].forEach(([x, y, w, h]) => { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w / 2, y + h * .7); c.lineTo(x + w * .2, y + h); c.lineTo(x, y + h * .75); c.lineTo(x - w * .2, y + h); c.lineTo(x - w / 2, y + h * .8); c.closePath(); c.fill(); });
        c.globalAlpha = 1;
        c.fillStyle = '#c9f7ff'; [[-.45, .15], [0, .2], [.45, .15]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, .06, 0, 7); c.fill(); });
        c.fillStyle = col; c.fillRect(-.42, -.25, .34, .06); c.fillRect(.1, -.2, .3, .06);
      },
      A(c, col) {   // tappeto volante con le frange e un forziere sopra
        c.beginPath(); c.moveTo(-.72, -.05); c.quadraticCurveTo(-.36, -.2, 0, -.05); c.quadraticCurveTo(.36, .1, .72, -.05); c.lineTo(.62, .28); c.quadraticCurveTo(.3, .4, 0, .28); c.quadraticCurveTo(-.3, .16, -.62, .28); c.closePath(); c.fill();
        c.strokeStyle = col; c.lineWidth = .05; c.beginPath(); c.moveTo(-.6, .05); c.quadraticCurveTo(-.3, -.05, 0, .07); c.quadraticCurveTo(.3, .18, .6, .07); c.stroke();
        c.fillStyle = col; star5(c, -.3, .1, .06); star5(c, .3, .17, .06); c.fillStyle = '#fff';
        c.lineWidth = .03; c.strokeStyle = '#fff'; for (let i = 0; i < 5; i++) { const x = -.62 + i * .06; c.beginPath(); c.moveTo(x, .29 - i * .01); c.lineTo(x - .03, .4); c.stroke(); c.beginPath(); c.moveTo(.62 - i * .06, .29 - i * .01); c.lineTo(.65 - i * .06, .4); c.stroke(); }
        c.fillRect(-.16, -.42, .32, .24); c.beginPath(); c.arc(0, -.42, .16, Math.PI, 0); c.fill();
        c.fillStyle = col; c.fillRect(-.03, -.38, .06, .08);
      }
    },
    vichingo: {   // Ammiraglio (Navigatori): Soldato con elmo cornuto, scudo e ascia; Nave drakkar
      S(c, col) {
        c.beginPath(); c.arc(0, -.36, .2, Math.PI, 0); c.fill();
        c.fillRect(-.21, -.37, .42, .06);
        c.lineWidth = .08;
        c.beginPath(); c.moveTo(-.18, -.42); c.quadraticCurveTo(-.4, -.5, -.36, -.72); c.stroke();
        c.beginPath(); c.moveTo(.18, -.42); c.quadraticCurveTo(.4, -.5, .36, -.72); c.stroke();
        c.beginPath(); c.moveTo(-.13, -.3); c.lineTo(.13, -.3); c.lineTo(0, -.08); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-.22, -.16); c.lineTo(.22, -.16); c.lineTo(.18, .3); c.lineTo(-.18, .3); c.closePath(); c.fill();
        c.lineWidth = .1;
        c.beginPath(); c.moveTo(-.1, .3); c.lineTo(-.14, .62); c.moveTo(.1, .3); c.lineTo(.14, .62); c.stroke();
        c.beginPath(); c.arc(-.34, .08, .2, 0, 7); c.fill();
        c.fillStyle = col; c.beginPath(); c.arc(-.34, .08, .07, 0, 7); c.fill(); c.fillStyle = '#fff';
        c.lineWidth = .08; c.beginPath(); c.moveTo(.32, .35); c.lineTo(.32, -.42); c.stroke();
        c.beginPath(); c.moveTo(.32, -.4); c.quadraticCurveTo(.62, -.36, .58, -.1); c.lineTo(.32, -.18); c.closePath(); c.fill();
      },
      N(c, col) {
        c.beginPath(); c.moveTo(-.62, -.02); c.lineTo(.62, -.02); c.quadraticCurveTo(.4, .42, 0, .42); c.quadraticCurveTo(-.4, .42, -.62, -.02); c.closePath(); c.fill();
        c.lineWidth = .1;
        c.beginPath(); c.moveTo(.55, 0); c.quadraticCurveTo(.75, -.1, .68, -.38); c.stroke();
        c.beginPath(); c.moveTo(.68, -.38); c.lineTo(.82, -.34); c.stroke();
        c.beginPath(); c.moveTo(-.55, 0); c.quadraticCurveTo(-.75, -.12, -.6, -.34); c.stroke();
        c.lineWidth = .07; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.66); c.stroke();
        c.fillRect(-.32, -.6, .64, .48);
        c.fillStyle = col; c.fillRect(-.32, -.47, .64, .08); c.fillRect(-.32, -.29, .64, .08);
        for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * .2, .12, .075, 0, 7); c.fill(); }
      },
      T(c, col) {   // catapulta: base con le ruote, braccio con il cesto e la pietra
        c.fillRect(-.6, .05, 1.1, .14);
        c.beginPath(); c.arc(-.42, .3, .14, 0, 7); c.arc(.32, .3, .14, 0, 7); c.fill();
        c.fillStyle = col; c.beginPath(); c.arc(-.42, .3, .05, 0, 7); c.arc(.32, .3, .05, 0, 7); c.fill(); c.fillStyle = '#fff';
        c.beginPath(); c.moveTo(-.1, .05); c.lineTo(.05, -.25); c.lineTo(.2, .05); c.closePath(); c.fill();
        c.lineWidth = .09; c.beginPath(); c.moveTo(.45, .02); c.lineTo(-.45, -.55); c.stroke();
        c.beginPath(); c.arc(-.5, -.58, .13, 0, Math.PI); c.fill();
        c.fillStyle = col; c.beginPath(); c.arc(-.5, -.66, .1, 0, 7); c.fill();
      },
      E(c, col) {   // drago con le ali spiegate (visto dall'alto)
        c.beginPath(); c.moveTo(0, -.15); c.quadraticCurveTo(-.4, -.6, -.85, -.25); c.quadraticCurveTo(-.55, -.25, -.6, 0); c.quadraticCurveTo(-.35, -.08, 0, .1); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(0, -.15); c.quadraticCurveTo(.4, -.6, .85, -.25); c.quadraticCurveTo(.55, -.25, .6, 0); c.quadraticCurveTo(.35, -.08, 0, .1); c.closePath(); c.fill();
        c.fillStyle = col; c.beginPath(); c.moveTo(-.05, -.1); c.lineTo(-.55, -.32); c.lineTo(-.4, -.12); c.closePath(); c.moveTo(.05, -.1); c.lineTo(.55, -.32); c.lineTo(.4, -.12); c.closePath(); c.fill(); c.fillStyle = '#fff';
        c.beginPath(); c.ellipse(0, .05, .13, .3, 0, 0, 7); c.fill();
        c.beginPath(); c.moveTo(-.09, -.2); c.lineTo(0, -.52); c.lineTo(.09, -.2); c.closePath(); c.fill();
        c.lineWidth = .07; c.beginPath(); c.moveTo(0, .3); c.quadraticCurveTo(.2, .5, .05, .66); c.stroke();
        c.beginPath(); c.moveTo(.05, .66); c.lineTo(-.06, .58); c.lineTo(.12, .56); c.closePath(); c.fill();
      },
      C(c, col) {   // carro di legno con lo scudo, trainato da un bue
        c.fillRect(-.68, -.22, .7, .38);
        c.fillStyle = col; c.beginPath(); c.arc(-.33, -.03, .12, 0, 7); c.fill(); c.fillStyle = '#fff';
        c.beginPath(); c.arc(-.5, .26, .14, 0, 7); c.arc(-.12, .26, .14, 0, 7); c.fill();
        c.lineWidth = .06; c.beginPath(); c.moveTo(.02, .02); c.lineTo(.2, .02); c.stroke();
        c.beginPath(); c.ellipse(.42, -.02, .24, .14, 0, 0, 7); c.fill();
        c.beginPath(); c.arc(.66, -.1, .1, 0, 7); c.fill();
        c.lineWidth = .05; c.beginPath(); c.moveTo(.62, -.18); c.quadraticCurveTo(.6, -.3, .52, -.3); c.moveTo(.72, -.18); c.quadraticCurveTo(.76, -.3, .84, -.28); c.stroke();
        [.25, .35, .5, .6].forEach(x => { c.beginPath(); c.moveTo(x, .08); c.lineTo(x, .3); c.stroke(); });
      },
      U(c, col) {   // serpente marino: testa di drago con la cresta, gobbe che escono dall'acqua
        c.lineWidth = .17;
        c.beginPath(); c.moveTo(-.78, .26); c.quadraticCurveTo(-.62, -.08, -.46, .26); c.moveTo(-.34, .26); c.quadraticCurveTo(-.16, -.12, .02, .26); c.stroke();
        c.beginPath(); c.moveTo(.16, .26); c.quadraticCurveTo(.2, -.3, .44, -.36); c.stroke();
        c.beginPath(); c.moveTo(.34, -.46); c.lineTo(.78, -.34); c.lineTo(.72, -.22); c.lineTo(.4, -.22); c.closePath(); c.fill();
        c.lineWidth = .05; c.beginPath(); c.moveTo(.36, -.46); c.lineTo(.26, -.66); c.lineTo(.44, -.5); c.lineTo(.42, -.7); c.lineTo(.54, -.44); c.stroke();
        [[-.62, .0], [-.16, -.04]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x - .08, y + .04); c.lineTo(x, y - .14); c.lineTo(x + .08, y + .04); c.closePath(); c.fill(); });   // le pinne sulle gobbe
        c.fillStyle = col; c.beginPath(); c.arc(.52, -.37, .045, 0, 7); c.fill(); c.fillStyle = '#fff';
        c.lineWidth = .06; c.globalAlpha = .75; c.beginPath(); for (let i = 0; i <= 8; i++) { const px = -.66 + i * .165, py = .4 + (i % 2 ? .05 : -.02); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); c.globalAlpha = 1;   // le onde
      },
      X(c, col) {   // knarr: nave da carico larga, vela a strisce, casse e barili
        c.beginPath(); c.moveTo(-.7, -.02); c.lineTo(.7, -.02); c.quadraticCurveTo(.5, .45, 0, .45); c.quadraticCurveTo(-.5, .45, -.7, -.02); c.closePath(); c.fill();
        c.lineWidth = .08; c.beginPath(); c.moveTo(.62, 0); c.quadraticCurveTo(.8, -.12, .72, -.3); c.stroke(); c.beginPath(); c.moveTo(-.62, 0); c.quadraticCurveTo(-.8, -.12, -.72, -.3); c.stroke();
        c.lineWidth = .06; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.66); c.stroke();
        c.fillRect(-.26, -.62, .52, .4); c.fillStyle = col; c.fillRect(-.26, -.48, .52, .07); c.fillRect(-.26, -.33, .52, .07);
        c.fillRect(-.55, -.14, .18, .14); c.fillRect(.36, -.14, .18, .14);
        c.beginPath(); c.ellipse(-.22, -.08, .08, .1, 0, 0, 7); c.ellipse(.2, -.08, .08, .1, 0, 0, 7); c.fill(); c.fillStyle = '#fff';
      },
      A(c, col) {   // mongolfiera: pallone a strisce con il cesto a forma di drakkar
        c.beginPath(); c.arc(0, -.28, .42, 0, 7); c.fill();
        c.fillStyle = col; c.beginPath(); c.ellipse(0, -.28, .14, .42, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -.28, .05, .42, 0, 0, 7); c.fill();
        c.lineWidth = .03; c.beginPath(); c.moveTo(-.3, 0); c.lineTo(-.22, .28); c.moveTo(.3, 0); c.lineTo(.22, .28); c.stroke();
        c.beginPath(); c.moveTo(-.4, .28); c.lineTo(.4, .28); c.quadraticCurveTo(.3, .55, 0, .55); c.quadraticCurveTo(-.3, .55, -.4, .28); c.closePath(); c.fill();
        c.lineWidth = .06; c.beginPath(); c.moveTo(.36, .3); c.quadraticCurveTo(.52, .2, .46, .06); c.stroke();
      }
    }
  };
  // Città dei Maghi: torre tonda con il tetto a punta, la finestra luminosa e le stelle
  DM.drawMageTower = function (c, s, sz) {
    const z = .55 * sz, x = s.x, y = s.y;
    c.fillStyle = '#d8d0e8'; c.fillRect(x - .28 * z, y - .35 * z, .56 * z, .95 * z);
    c.fillStyle = '#b6a9cf'; c.beginPath(); c.ellipse(x, y + .6 * z, .28 * z, .08 * z, 0, 0, 7); c.fill();
    c.fillStyle = '#5b3a8e'; c.beginPath(); c.moveTo(x - .4 * z, y - .35 * z); c.quadraticCurveTo(x - .05 * z, y - .6 * z, x + .02 * z, y - .95 * z); c.quadraticCurveTo(x + .08 * z, y - .6 * z, x + .4 * z, y - .35 * z); c.closePath(); c.fill();
    c.fillStyle = '#ffe58a'; c.beginPath(); c.moveTo(x - .08 * z, y + .05 * z); c.lineTo(x - .08 * z, y - .1 * z); c.arc(x, y - .1 * z, .08 * z, Math.PI, 0); c.lineTo(x + .08 * z, y + .05 * z); c.closePath(); c.fill();
    c.fillStyle = '#5b3a2a'; c.fillRect(x - .1 * z, y + .35 * z, .2 * z, .25 * z);
    c.fillStyle = '#fff6b0'; [[-.45, -.6, .07], [.5, -.7, .06], [.55, -.2, .05]].forEach(([dx, dy, r]) => star5(c, x + dx * z, y + dy * z, r * z));
  };
  // Città da miniera: la montagna con la galleria e il paese ai suoi piedi
  DM.drawMineTown = function (c, s, sz) {
    const z = .55 * sz, x = s.x, y = s.y;
    const house = (hx, hy, w, roof) => { c.fillStyle = '#efe6d4'; c.fillRect(hx - w, hy - w * .4, 2 * w, w * 1.2); c.fillStyle = roof; c.beginPath(); c.moveTo(hx - w * 1.2, hy - w * .4); c.lineTo(hx, hy - w * 1.25); c.lineTo(hx + w * 1.2, hy - w * .4); c.closePath(); c.fill(); c.fillStyle = '#ffd86b'; c.fillRect(hx - w * .5, hy - w * .1, w * .35, w * .35); c.fillStyle = '#5b3a2a'; c.fillRect(hx + w * .2, hy + w * .2, w * .35, w * .6); };
    const my = y - .15 * z;
    c.fillStyle = '#8a7a66'; c.beginPath(); c.moveTo(x - .95 * z, my + .2 * z); c.lineTo(x - .35 * z, my - .9 * z); c.lineTo(x + .05 * z, my - .55 * z); c.lineTo(x + .45 * z, my - .85 * z); c.lineTo(x + .95 * z, my + .2 * z); c.closePath(); c.fill();
    c.fillStyle = '#e8eef2'; c.beginPath(); c.moveTo(x - .47 * z, my - .66 * z); c.lineTo(x - .35 * z, my - .9 * z); c.lineTo(x - .23 * z, my - .66 * z); c.closePath(); c.fill();
    const tx = x - .05 * z, ty = y - .2 * z, r = .2 * z;
    c.fillStyle = '#2a201a'; c.beginPath(); c.moveTo(tx - r, ty + r * .8); c.lineTo(tx - r, ty); c.arc(tx, ty, r, Math.PI, 0); c.lineTo(tx + r, ty + r * .8); c.closePath(); c.fill();
    c.strokeStyle = '#8b5a2b'; c.lineWidth = r * .25; c.beginPath(); c.moveTo(tx - r * 1.1, ty + r * .8); c.lineTo(tx - r * 1.1, ty - r * .1); c.lineTo(tx + r * 1.1, ty - r * .1); c.lineTo(tx + r * 1.1, ty + r * .8); c.stroke();
    c.fillStyle = '#ffd54a'; c.beginPath(); c.arc(x + .3 * z, y - .3 * z, .05 * z, 0, 7); c.fill();
    house(x - .6 * z, y + .35 * z, .2 * z, '#6b4a32'); house(x - .15 * z, y + .55 * z, .2 * z, '#8b3a2a'); house(x + .35 * z, y + .38 * z, .2 * z, '#6b4a32'); house(x + .7 * z, y + .6 * z, .17 * z, '#8b3a2a');
  };
  // Città della tribù: villaggio con le tende intorno al totem e il fuoco davanti
  DM.drawTribeVillage = function (c, s, sz, col) {
    const z = .55 * sz * .82, x = s.x, y = s.y;
    const tent = (tx, ty, w) => { c.fillStyle = '#e8d9b5'; c.beginPath(); c.moveTo(tx - w, ty + w); c.lineTo(tx, ty - w * 1.1); c.lineTo(tx + w, ty + w); c.closePath(); c.fill(); c.strokeStyle = '#6b5333'; c.lineWidth = w * .1; c.stroke(); c.fillStyle = '#6b5333'; c.beginPath(); c.moveTo(tx - w * .25, ty + w); c.lineTo(tx, ty + w * .2); c.lineTo(tx + w * .25, ty + w); c.closePath(); c.fill(); c.beginPath(); c.moveTo(tx - w * .2, ty - w * 1.4); c.lineTo(tx, ty - w * 1.05); c.lineTo(tx + w * .2, ty - w * 1.4); c.stroke(); c.fillStyle = col; c.fillRect(tx - w * .6, ty + w * .1, w * 1.2, w * .14); };
    tent(x - .55 * z, y - .4 * z, .28 * z); tent(x + .55 * z, y - .4 * z, .28 * z); tent(x - .55 * z, y + .45 * z, .26 * z); tent(x + .55 * z, y + .45 * z, .26 * z);
    // totem al centro
    c.fillStyle = '#8b5a2b'; c.fillRect(x - .1 * z, y - .7 * z, .2 * z, .9 * z);
    c.fillStyle = '#d6332a'; c.fillRect(x - .1 * z, y - .55 * z, .2 * z, .08 * z); c.fillStyle = '#2e86de'; c.fillRect(x - .1 * z, y - .25 * z, .2 * z, .08 * z);
    c.fillStyle = '#fff'; [[-.04, -.62], [.04, -.62], [-.04, -.32], [.04, -.32]].forEach(([dx, dy]) => { c.beginPath(); c.arc(x + dx * z, y + dy * z, .025 * z, 0, 7); c.fill(); });
    c.fillStyle = '#8b5a2b'; c.beginPath(); c.moveTo(x - .3 * z, y - .72 * z); c.lineTo(x, y - .62 * z); c.lineTo(x + .3 * z, y - .72 * z); c.lineTo(x, y - .82 * z); c.closePath(); c.fill();   // ali del totem
    // fuoco davanti
    c.strokeStyle = '#5a3a1e'; c.lineWidth = z * .06; c.beginPath(); c.moveTo(x - .15 * z, y + .6 * z); c.lineTo(x + .15 * z, y + .5 * z); c.moveTo(x + .15 * z, y + .6 * z); c.lineTo(x - .15 * z, y + .5 * z); c.stroke();
    [[1, '#ff7a1a'], [.6, '#ffd54a']].forEach(([k, f]) => { c.fillStyle = f; c.beginPath(); c.moveTo(x - .12 * z * k, y + .55 * z); c.quadraticCurveTo(x - .09 * z * k, y + .33 * z, x, y + (.55 - .35 * k) * z); c.quadraticCurveTo(x + .09 * z * k, y + .33 * z, x + .12 * z * k, y + .55 * z); c.closePath(); c.fill(); });
    };
  // Città vichinga: due case lunghe con il tetto di paglia e le teste di drago sul colmo
  DM.drawLonghouses = function (c, s, sz) {
    const z = .55 * sz;
    const lh = (hx, hy, w) => {
      c.fillStyle = '#8b5a2b'; c.fillRect(hx - w, hy - w * .1, w * 2, w * .5);
      c.fillStyle = '#d9b45a'; c.beginPath(); c.moveTo(hx - w * 1.1, hy); c.quadraticCurveTo(hx, hy - w * .8, hx + w * 1.1, hy); c.closePath(); c.fill();
      c.strokeStyle = '#3d2b1f'; c.lineWidth = w * .07; c.beginPath(); c.moveTo(hx - w * .95, hy - w * .05); c.quadraticCurveTo(hx - w * 1.15, hy - w * .5, hx - w, hy - w * .6); c.moveTo(hx + w * .95, hy - w * .05); c.quadraticCurveTo(hx + w * 1.15, hy - w * .5, hx + w, hy - w * .6); c.stroke();
      c.fillStyle = '#3d2b1f'; c.fillRect(hx - w * .12, hy + w * .1, w * .24, w * .3);
    };
    lh(s.x, s.y - .35 * z, .5 * z); lh(s.x, s.y + .4 * z, .5 * z);
  };

  // ---- disegni delle truppe, dentro il pallino (r = raggio del pallino, in cm) ----
  // style: stile delle truppe (premio dei trofei dei kit), col: colore del giocatore (per i dettagli)
  // Antichità: le truppe hanno i loro disegni (alcuni presi dagli stili: l'arciere della Tribù, l'elefante dei Mercanti, catapulta, carro e navi dei Vichinghi)
  const ANTICA_ICONS = {
    S(c, col) {   // spadaccino: elmo con la cresta, scudo rotondo, spada alzata
      c.beginPath(); c.arc(0, -.36, .18, Math.PI, 0); c.fill();
      c.fillRect(-.18, -.37, .36, .14);
      c.fillStyle = col; c.beginPath(); c.moveTo(-.2, -.48); c.quadraticCurveTo(0, -.78, .24, -.5); c.lineTo(.16, -.46); c.quadraticCurveTo(0, -.64, -.12, -.44); c.closePath(); c.fill(); c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(-.22, -.16); c.lineTo(.22, -.16); c.lineTo(.18, .3); c.lineTo(-.18, .3); c.closePath(); c.fill();
      c.lineWidth = .1; c.beginPath(); c.moveTo(-.1, .3); c.lineTo(-.14, .62); c.moveTo(.1, .3); c.lineTo(.14, .62); c.stroke();
      c.beginPath(); c.arc(-.36, .06, .22, 0, 7); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(-.36, .06, .08, 0, 7); c.fill(); c.fillStyle = '#fff';
      c.lineWidth = .08; c.beginPath(); c.moveTo(.3, .1); c.lineTo(.42, -.62); c.stroke();
      c.lineWidth = .07; c.beginPath(); c.moveTo(.2, .02); c.lineTo(.42, .06); c.stroke();
    },
    L(c, col) {   // legionario: elmo con la cresta di traverso, grande scudo rettangolare rosso (bordo bianco, borchia e strisce d'oro), gladio
      c.beginPath(); c.arc(.12, -.42, .17, Math.PI, 0); c.fill();
      c.fillRect(-.05, -.43, .34, .13);
      c.beginPath(); c.ellipse(.12, -.62, .24, .07, 0, 0, 7); c.fill();
      c.lineWidth = .05; c.beginPath(); for (let k = -3; k <= 3; k++) { c.moveTo(.12 + k * .065, -.58); c.lineTo(.12 + k * .07, -.7); } c.stroke();
      c.beginPath(); c.moveTo(-.02, -.22); c.lineTo(.32, -.22); c.lineTo(.3, .3); c.lineTo(0, .3); c.closePath(); c.fill();
      c.lineWidth = .1; c.beginPath(); c.moveTo(.08, .3); c.lineTo(.06, .62); c.moveTo(.24, .3); c.lineTo(.26, .62); c.stroke();
      c.lineWidth = .09; c.beginPath(); c.moveTo(.32, -.02); c.lineTo(.62, -.4); c.stroke();
      c.fillRect(.27, -.07, .11, .11);
      c.beginPath(); c.moveTo(-.62, -.36); c.quadraticCurveTo(-.36, -.43, -.06, -.36); c.lineTo(-.06, .52); c.quadraticCurveTo(-.36, .59, -.62, .52); c.closePath(); c.fill();
      c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(-.56, -.3); c.quadraticCurveTo(-.36, -.36, -.12, -.3); c.lineTo(-.12, .46); c.quadraticCurveTo(-.36, .52, -.56, .46); c.closePath(); c.fill();
      c.fillStyle = '#f1c40f'; c.fillRect(-.36, -.31, .04, .8); c.fillRect(-.54, .06, .4, .04);
      c.beginPath(); c.arc(-.34, .08, .09, 0, 7); c.fill(); c.fillStyle = '#fff';
    },
    K(c, col) {   // cavaliere: cavallo di lato con il cavaliere e la lancia con la bandierina
      c.beginPath(); c.ellipse(-.05, .08, .4, .17, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(.22, .02); c.lineTo(.42, -.3); c.lineTo(.6, -.24); c.lineTo(.36, .1); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(.56, -.24, .1, .07, .4, 0, 7); c.fill();
      c.lineWidth = .08;
      c.beginPath(); [-.34, -.2, .1, .24].forEach(px => { c.moveTo(px, .18); c.lineTo(px + (px < 0 ? -.03 : .03), .58); }); c.stroke();
      c.beginPath(); c.moveTo(-.42, .02); c.quadraticCurveTo(-.62, .1, -.58, .38); c.stroke();
      c.beginPath(); c.arc(-.06, -.5, .12, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-.18, -.38); c.lineTo(.08, -.38); c.lineTo(.06, -.06); c.lineTo(-.16, -.06); c.closePath(); c.fill();
      c.lineWidth = .06; c.beginPath(); c.moveTo(-.3, -.2); c.lineTo(.72, -.62); c.stroke();
      c.fillStyle = col; c.beginPath(); c.moveTo(.58, -.56); c.lineTo(.42, -.68); c.lineTo(.4, -.5); c.closePath(); c.fill();
    }
  };
  const ANTICA_FROM = { F: ['tribu', 'S'], T: ['mercanti', 'T'], P: ['vichingo', 'T'], C: ['vichingo', 'C'], N: ['vichingo', 'N'], X: ['vichingo', 'X'] };
  // Medioevo: disegni nuovi (Fante, Balestriere, Ariete, Carro coi cavalli); gli altri presi dagli stili e dall'Antichità
  const MEDIOEVO_ICONS = {
    S(c, col) {   // fante: elmo a punta con il nasale, scudo a mandorla con la croce, spada
      c.beginPath(); c.moveTo(-.2, -.3); c.quadraticCurveTo(-.2, -.62, 0, -.7); c.quadraticCurveTo(.2, -.62, .2, -.3); c.closePath(); c.fill();
      c.fillRect(-.03, -.34, .06, .16);
      c.beginPath(); c.moveTo(-.2, -.16); c.lineTo(.2, -.16); c.lineTo(.17, .3); c.lineTo(-.17, .3); c.closePath(); c.fill();
      c.lineWidth = .1; c.beginPath(); c.moveTo(-.09, .3); c.lineTo(-.13, .62); c.moveTo(.09, .3); c.lineTo(.13, .62); c.stroke();
      c.beginPath(); c.moveTo(-.62, -.2); c.lineTo(-.18, -.2); c.quadraticCurveTo(-.18, .3, -.4, .52); c.quadraticCurveTo(-.62, .3, -.62, -.2); c.closePath(); c.fill();
      c.fillStyle = col; c.fillRect(-.43, -.14, .06, .5); c.fillRect(-.56, 0, .32, .06); c.fillStyle = '#fff';
      c.lineWidth = .08; c.beginPath(); c.moveTo(.3, .12); c.lineTo(.48, -.6); c.stroke();
      c.lineWidth = .07; c.beginPath(); c.moveTo(.18, .02); c.lineTo(.44, .1); c.stroke();
    },
    F(c, col) {   // balestriere: cappello di ferro a tesa larga e la balestra puntata in avanti
      c.beginPath(); c.arc(-.1, -.4, .15, 0, 7); c.fill();
      c.beginPath(); c.ellipse(-.1, -.5, .3, .07, 0, 0, 7); c.fill(); c.beginPath(); c.arc(-.1, -.52, .17, Math.PI, 0); c.fill();
      c.beginPath(); c.moveTo(-.3, -.22); c.lineTo(.1, -.22); c.lineTo(.08, .3); c.lineTo(-.28, .3); c.closePath(); c.fill();
      c.lineWidth = .1; c.beginPath(); c.moveTo(-.2, .3); c.lineTo(-.24, .62); c.moveTo(-.02, .3); c.lineTo(.02, .62); c.stroke();
      c.lineWidth = .09; c.beginPath(); c.moveTo(-.05, -.08); c.lineTo(.66, -.08); c.stroke();   // il fusto
      c.lineWidth = .07; c.beginPath(); c.moveTo(.52, -.4); c.quadraticCurveTo(.42, -.08, .52, .24); c.stroke();   // l'arco
      c.strokeStyle = col; c.lineWidth = .03; c.beginPath(); c.moveTo(.52, -.4); c.lineTo(.12, -.08); c.lineTo(.52, .24); c.stroke(); c.strokeStyle = '#fff';
    },
    Q(c, col) {   // ariete: tettoia di legno sulle ruote, il tronco con la testa di montone
      c.beginPath(); c.moveTo(-.6, .1); c.lineTo(-.4, -.38); c.lineTo(.3, -.38); c.lineTo(.46, .1); c.closePath(); c.fill();
      c.fillStyle = col; c.fillRect(-.42, -.24, .72, .06); c.fillStyle = '#fff';
      c.lineWidth = .14; c.beginPath(); c.moveTo(-.66, .2); c.lineTo(.56, .2); c.stroke();
      c.beginPath(); c.arc(.62, .2, .13, 0, 7); c.fill();
      c.lineWidth = .06; c.beginPath(); c.arc(.6, .12, .12, -2.4, .9); c.stroke();
      [-.42, .24].forEach(px => { c.beginPath(); c.arc(px, .46, .14, 0, 7); c.fill(); });
    },
    C(c, col) {   // carro coi cavalli: il cavallo davanti e il carro con le ruote
      c.beginPath(); c.ellipse(.34, .02, .24, .12, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(.5, -.02); c.lineTo(.62, -.28); c.lineTo(.74, -.24); c.lineTo(.62, .06); c.closePath(); c.fill();
      c.lineWidth = .06; c.beginPath(); [.18, .28, .42, .52].forEach(px => { c.moveTo(px, .1); c.lineTo(px, .38); }); c.stroke();
      c.beginPath(); c.moveTo(.1, 0); c.lineTo(-.08, .06); c.stroke();
      c.fillRect(-.72, -.24, .66, .36);
      c.fillStyle = col; c.fillRect(-.72, -.08, .66, .06); c.fillStyle = '#fff';
      c.beginPath(); c.arc(-.52, .3, .14, 0, 7); c.arc(-.24, .3, .14, 0, 7); c.fill();
    }
  };
  // il Frate (solo negli scenari storici): il saio con il cappuccio, il cordone colorato e il bastone con la croce
  MEDIOEVO_ICONS.O = function (c, col) {
    c.beginPath(); c.moveTo(-.24, -.36); c.quadraticCurveTo(-.24, -.7, -.04, -.74); c.quadraticCurveTo(.2, -.7, .2, -.36); c.closePath(); c.fill();   // il cappuccio
    c.fillStyle = col; c.beginPath(); c.ellipse(-.01, -.44, .09, .12, 0, 0, 7); c.fill(); c.fillStyle = '#fff';   // il viso nel cappuccio
    c.beginPath(); c.moveTo(-.24, -.3); c.lineTo(.2, -.3); c.lineTo(.34, .62); c.lineTo(-.38, .62); c.closePath(); c.fill();   // il saio
    c.strokeStyle = col; c.lineWidth = .06; c.beginPath(); c.moveTo(-.27, .02); c.lineTo(.24, .02); c.moveTo(.08, .02); c.lineTo(.12, .36); c.stroke(); c.strokeStyle = '#fff';   // il cordone
    c.lineWidth = .08; c.beginPath(); c.moveTo(.14, -.16); c.lineTo(.46, -.08); c.stroke();   // il braccio
    c.lineWidth = .07; c.beginPath(); c.moveTo(.5, .64); c.lineTo(.5, -.56); c.moveTo(.38, -.4); c.lineTo(.62, -.4); c.stroke();   // il bastone con la croce
  };
  const MEDIOEVO_FROM = { K: ['antica', 'K'], M: ['maghi', 'S'], E: ['vichingo', 'E'], P: ['vichingo', 'T'], N: ['vichingo', 'N'], X: ['vichingo', 'X'] };
  // Polvere da sparo: disegni nuovi (Moschettiere, Granatiere, Cannone, Fregata, Vascello); gli altri presi dagli stili e dalle altre epoche
  const POLVERE_ICONS = {
    S(c, col) {   // moschettiere: tricorno, giubba, moschetto con la baionetta
      c.beginPath(); c.arc(-.08, -.4, .15, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-.36, -.5); c.lineTo(-.08, -.7); c.lineTo(.2, -.5); c.lineTo(-.08, -.56); c.closePath(); c.fill();   // il tricorno
      c.beginPath(); c.moveTo(-.3, -.22); c.lineTo(.14, -.22); c.lineTo(.2, .32); c.lineTo(-.36, .32); c.closePath(); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(-.2, -.22); c.lineTo(.04, .3); c.lineTo(-.04, .3); c.lineTo(-.28, -.22); c.closePath(); c.fill(); c.fillStyle = '#fff';   // la bandoliera
      c.lineWidth = .1; c.beginPath(); c.moveTo(-.2, .32); c.lineTo(-.24, .62); c.moveTo(.04, .32); c.lineTo(.08, .62); c.stroke();
      c.lineWidth = .08; c.beginPath(); c.moveTo(.3, .3); c.lineTo(.42, -.5); c.stroke();   // il moschetto
      c.lineWidth = .035; c.beginPath(); c.moveTo(.42, -.5); c.lineTo(.45, -.74); c.stroke();   // la baionetta
    },
    R(c, col) {   // granatiere: il berrettone a mitra e la granata con la miccia accesa in mano
      c.beginPath(); c.arc(-.12, -.34, .15, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-.3, -.42); c.lineTo(-.12, -.84); c.lineTo(.06, -.42); c.closePath(); c.fill();
      c.fillStyle = col; c.fillRect(-.24, -.5, .24, .06); c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(-.34, -.18); c.lineTo(.1, -.18); c.lineTo(.14, .32); c.lineTo(-.38, .32); c.closePath(); c.fill();
      c.lineWidth = .1; c.beginPath(); c.moveTo(-.24, .32); c.lineTo(-.28, .62); c.moveTo(0, .32); c.lineTo(.04, .62); c.stroke();
      c.lineWidth = .08; c.beginPath(); c.moveTo(.08, -.12); c.lineTo(.36, -.36); c.stroke();
      c.beginPath(); c.arc(.46, -.44, .17, 0, 7); c.fill();
      c.strokeStyle = col; c.lineWidth = .04; c.beginPath(); c.moveTo(.54, -.58); c.quadraticCurveTo(.6, -.7, .7, -.68); c.stroke(); c.strokeStyle = '#fff';
      c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(.72, -.68, .05, 0, 7); c.fill(); c.fillStyle = '#fff';
    },
    P(c, col) {   // cannone: la canna lunga sull'affusto, la ruota grande, le palle impilate
      c.save(); c.translate(-.1, .02); c.rotate(-.32);
      c.beginPath(); c.moveTo(-.4, -.14); c.lineTo(.56, -.08); c.lineTo(.56, .08); c.lineTo(-.4, .14); c.closePath(); c.fill();
      c.beginPath(); c.arc(-.42, 0, .16, 0, 7); c.fill();
      c.fillStyle = col; c.fillRect(.4, -.1, .05, .2); c.fillStyle = '#fff';
      c.restore();
      c.beginPath(); c.moveTo(-.5, .16); c.lineTo(.08, .1); c.lineTo(.04, .24); c.lineTo(-.56, .3); c.closePath(); c.fill();
      c.lineWidth = .07; c.beginPath(); c.arc(-.16, .34, .22, 0, 7); c.stroke();
      c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; c.moveTo(-.16 + Math.cos(a) * .22, .34 + Math.sin(a) * .22); c.lineTo(-.16 - Math.cos(a) * .22, .34 - Math.sin(a) * .22); } c.stroke();
      [[.38, .5], [.56, .5], [.47, .36]].forEach(([px, py]) => { c.beginPath(); c.arc(px, py, .09, 0, 7); c.fill(); });
    },
    N(c, col) {   // fregata: scafo slanciato, due alberi con le vele quadre, la bandiera
      c.beginPath(); c.moveTo(-.7, .14); c.lineTo(.7, .1); c.lineTo(.5, .4); c.lineTo(-.5, .4); c.closePath(); c.fill();
      c.fillStyle = col; [-.36, -.1, .16].forEach(px => c.fillRect(px, .2, .1, .07)); c.fillStyle = '#fff';
      c.lineWidth = .06; c.beginPath(); c.moveTo(-.22, .12); c.lineTo(-.22, -.68); c.moveTo(.26, .1); c.lineTo(.26, -.58); c.moveTo(.7, .1); c.lineTo(.86, -.06); c.stroke();
      [[-.22, -.6, .44, .26], [-.22, -.28, .5, .3], [.26, -.5, .38, .22], [.26, -.22, .44, .26]].forEach(([mx, my, w, h]) => {
        c.beginPath(); c.moveTo(mx - w / 2, my); c.lineTo(mx + w / 2, my); c.quadraticCurveTo(mx + w / 2 + .04, my + h / 2, mx + w / 2, my + h); c.lineTo(mx - w / 2, my + h); c.quadraticCurveTo(mx - w / 2 + .04, my + h / 2, mx - w / 2, my); c.closePath(); c.fill();
      });
      c.fillStyle = col; c.beginPath(); c.moveTo(-.22, -.68); c.lineTo(-.02, -.62); c.lineTo(-.22, -.56); c.closePath(); c.fill();
    },
    V(c, col) {   // vascello di linea: scafo alto con due file di cannoni, tre alberi
      c.beginPath(); c.moveTo(-.76, .02); c.lineTo(.72, .02); c.lineTo(.56, .46); c.lineTo(-.6, .46); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(-.76, .02); c.lineTo(-.78, -.14); c.lineTo(-.5, -.1); c.lineTo(-.5, .02); c.closePath(); c.fill();
      c.fillStyle = col; for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) c.fillRect(-.5 + i * .19, .1 + r * .15, .08, .06); c.fillStyle = '#fff';
      c.lineWidth = .06; c.beginPath(); [-.42, .04, .44].forEach((px, i) => { c.moveTo(px, .02); c.lineTo(px, i === 1 ? -.78 : -.62); }); c.stroke();
      [[-.42, -.56, .36], [-.42, -.3, .42], [.04, -.72, .4], [.04, -.44, .46], [.04, -.16, .5], [.44, -.56, .36], [.44, -.3, .4]].forEach(([mx, my, w]) => {
        c.beginPath(); c.moveTo(mx - w / 2, my); c.lineTo(mx + w / 2, my); c.lineTo(mx + w / 2 - .02, my + .22); c.lineTo(mx - w / 2 + .02, my + .22); c.closePath(); c.fill();
      });
      c.fillStyle = col; c.beginPath(); c.moveTo(.04, -.78); c.lineTo(.26, -.72); c.lineTo(.04, -.66); c.closePath(); c.fill();
    }
  };
  const POLVERE_FROM = { K: ['antica', 'K'], C: ['medioevo', 'C'], B: ['vichingo', 'A'], X: ['mercanti', 'X'] };
  // 🧪 Assedio (Polvere da sparo): il Petardiere, col cappello e il petardo a campana sulla spalla, la miccia accesa
  POLVERE_ICONS.D = function (c, col) {
    c.beginPath(); c.arc(-.2, -.4, .15, 0, 7); c.fill();
    c.beginPath(); c.ellipse(-.2, -.52, .24, .06, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-.4, -.22); c.lineTo(0, -.22); c.lineTo(.02, .32); c.lineTo(-.42, .32); c.closePath(); c.fill();
    c.lineWidth = .1; c.beginPath(); c.moveTo(-.3, .32); c.lineTo(-.34, .62); c.moveTo(-.1, .32); c.lineTo(-.06, .62); c.stroke();
    c.beginPath(); c.moveTo(.12, .2); c.quadraticCurveTo(.12, -.3, .4, -.3); c.quadraticCurveTo(.68, -.3, .68, .2); c.closePath(); c.fill();   // il petardo
    c.fillStyle = col; c.fillRect(.14, .08, .52, .06); c.fillStyle = '#fff';
    c.lineWidth = .04; c.beginPath(); c.moveTo(.4, -.3); c.quadraticCurveTo(.48, -.52, .6, -.5); c.stroke();
    c.beginPath(); c.arc(.62, -.52, .07, 0, 7); c.fill();
  };
  // 🧪 Assedio: la torre d'assedio (in tutte e tre le epoche): alta, di legno, coi merli, il ponte in cima, i piani e le ruote
  ANTICA_ICONS.W = MEDIOEVO_ICONS.W = POLVERE_ICONS.W = function (c, col) {
    c.beginPath(); c.moveTo(-.36, .44); c.lineTo(-.27, -.58); c.lineTo(.27, -.58); c.lineTo(.36, .44); c.closePath(); c.fill();
    [-.29, -.07, .15].forEach(px => c.fillRect(px, -.72, .14, .16));   // i merli
    c.fillStyle = col; c.fillRect(-.12, -.5, .24, .22);   // il ponte, in alto
    c.fillRect(-.3, -.18, .6, .05); c.fillRect(-.33, .12, .66, .05);   // i piani
    c.fillStyle = '#fff'; c.strokeStyle = col; c.lineWidth = .05;
    [-.24, .24].forEach(px => { c.beginPath(); c.arc(px, .52, .13, 0, 7); c.fill(); c.stroke(); });
    c.strokeStyle = '#fff';
  };
  DM.drawTroopIcon = function (c, t, x, y, r, style, col) {
    // le truppe prese in prestito da un'altra epoca (gli scenari storici): l'icona della loro epoca
    const fr = DM.TROOPS && DM.TROOPS[t] && DM.TROOPS[t].from;
    if (fr) {
      const set = { antica: [ANTICA_ICONS, ANTICA_FROM], medioevo: [MEDIOEVO_ICONS, MEDIOEVO_FROM], polvere: [POLVERE_ICONS, POLVERE_FROM] }[fr[0]], k = fr[1];
      const w = set && set[1][k], f = set && (set[0][k] || (w && (w[0] === 'antica' ? ANTICA_ICONS[w[1]] : w[0] === 'medioevo' ? MEDIOEVO_ICONS[w[1]] : STYLE_ICONS[w[0]] && STYLE_ICONS[w[0]][w[1]])));
      if (f) { c.save(); c.translate(x, y); c.scale(r * (DM.TROOPS[t].bombarda ? 1.15 : 1), r); c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'; f(c, col || '#888'); c.restore(); return; }
    }
    const ex = DM.extraIcon && DM.extraIcon(t);   // disegni aggiunti da altri file (🧪 Assedio: torre d'assedio, Petardiere)
    if (ex) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'; ex(c, col || '#888'); c.restore(); return; }
    if (DM.isPolvere && DM.isPolvere()) {
      const w = POLVERE_FROM[t], f = POLVERE_ICONS[t] || (w && (w[0] === 'antica' ? ANTICA_ICONS[w[1]] : w[0] === 'medioevo' ? MEDIOEVO_ICONS[w[1]] : STYLE_ICONS[w[0]][w[1]]));
      if (f) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'; f(c, col || '#888'); c.restore(); return; }
    }
    if (DM.isMedioevo && DM.isMedioevo()) {
      const w = MEDIOEVO_FROM[t], f = MEDIOEVO_ICONS[t] || (w && (w[0] === 'antica' ? ANTICA_ICONS[w[1]] : STYLE_ICONS[w[0]][w[1]]));
      if (f) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'; f(c, col || '#888'); c.restore(); return; }
    }
    if (DM.isAntica && DM.isAntica()) {
      const f = ANTICA_ICONS[t] || (ANTICA_FROM[t] && STYLE_ICONS[ANTICA_FROM[t][0]][ANTICA_FROM[t][1]]);
      if (f) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'; f(c, col || '#888'); c.restore(); return; }
    }
    if (style && STYLE_ICONS[style] && STYLE_ICONS[style][t]) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'; STYLE_ICONS[style][t](c, col || '#888'); c.restore(); return; }
    c.save(); c.translate(x, y); c.scale(r, r);
    c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = .1;
    const P = pts => { c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.closePath(); c.fill(); };
    if (t === 'E' && DM.planeEra && DM.planeEra(DM.game)) t = 'plane';   // macchina del tempo: prima del 1950 l'Elicottero è un Aereo
    switch (t) {
      case 'plane':   // aereo a elica, di lato: fusoliera, due ali (biplano), coda ed elica
        c.beginPath(); c.ellipse(-.02, .04, .52, .13, 0, 0, 7); c.fill();
        c.fillRect(-.22, -.24, .5, .08); c.fillRect(-.22, .2, .5, .08);
        c.lineWidth = .06; c.beginPath(); c.moveTo(-.14, -.17); c.lineTo(-.14, .21); c.moveTo(.2, -.17); c.lineTo(.2, .21); c.stroke();
        P([[-.42, 0], [-.6, -.32], [-.46, -.32], [-.3, 0]]);
        c.lineWidth = .1; c.beginPath(); c.moveTo(.6, -.32); c.lineTo(.6, .4); c.stroke();
        c.fillStyle = col || '#888'; c.beginPath(); c.arc(.58, .04, .07, 0, 7); c.fill();
        break;
      case 'S':   // soldato con elmetto e fucile
        c.beginPath(); c.arc(0, -.38, .16, 0, 7); c.fill();
        c.beginPath(); c.arc(0, -.44, .22, Math.PI, 0); c.fill();
        P([[-.22, -.18], [.22, -.18], [.18, .3], [-.18, .3]]);
        c.beginPath(); c.moveTo(-.1, .3); c.lineTo(-.14, .62); c.moveTo(.1, .3); c.lineTo(.14, .62); c.stroke();
        c.beginPath(); c.moveTo(.3, -.5); c.lineTo(.3, .25); c.stroke();
        break;
      case 'N':   // nave da guerra
        P([[-.65, .05], [.65, .05], [.45, .38], [-.45, .38]]);
        c.fillRect(-.25, -.2, .4, .25); c.fillRect(-.05, -.45, .08, .25);
        c.beginPath(); c.moveTo(.15, -.08); c.lineTo(.5, -.2); c.stroke();
        break;
      case 'E':   // elicottero
        c.beginPath(); c.ellipse(-.1, .05, .3, .2, 0, 0, 7); c.fill();
        c.beginPath(); c.moveTo(.15, 0); c.lineTo(.62, -.05); c.stroke();
        c.beginPath(); c.moveTo(-.7, -.32); c.lineTo(.5, -.32); c.moveTo(-.1, -.32); c.lineTo(-.1, -.15); c.stroke();
        c.beginPath(); c.moveTo(-.35, .38); c.lineTo(.15, .38); c.stroke();
        break;
      case 'T':   // carrarmato
        c.beginPath(); c.roundRect ? c.roundRect(-.6, .08, 1.2, .32, .16) : c.rect(-.6, .08, 1.2, .32); c.fill();
        P([[-.42, .08], [.4, .08], [.3, -.15], [-.3, -.15]]);
        c.beginPath(); c.arc(-.05, -.2, .16, Math.PI, 0); c.fill();
        c.beginPath(); c.moveTo(.08, -.25); c.lineTo(.65, -.35); c.stroke();
        break;
      case 'C':   // carro con le ruote
        c.fillRect(-.55, -.3, 1.1, .45);
        c.beginPath(); c.arc(-.3, .3, .15, 0, 7); c.arc(.3, .3, .15, 0, 7); c.fill();
        break;
      case 'U':   // sottomarino: scafo lungo, torretta con il periscopio, oblò del colore del giocatore, elica e le onde
        c.beginPath(); c.ellipse(-.02, .14, .62, .2, 0, 0, 7); c.fill();
        P([[-.24, -.04], [.14, -.04], [.08, -.24], [-.2, -.24]]);
        c.beginPath(); c.moveTo(.0, -.24); c.lineTo(.0, -.46); c.lineTo(.16, -.46); c.stroke();
        c.beginPath(); c.moveTo(-.64, .14); c.lineTo(-.78, -.02); c.lineTo(-.78, .3); c.closePath(); c.fill();
        c.fillStyle = col || '#888'; [-.3, -.04, .22].forEach(px => { c.beginPath(); c.arc(px, .13, .065, 0, 7); c.fill(); });
        c.lineWidth = .06; c.globalAlpha = .75; c.beginPath();
        for (let i = 0; i <= 8; i++) { const px = -.6 + i * .15, py = .48 + (i % 2 ? .05 : -.02); i ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.stroke(); c.globalAlpha = 1;
        break;
      case 'X':   // nave carro con le casse
        P([[-.7, .1], [.7, .1], [.5, .4], [-.5, .4]]);
        c.fillRect(-.45, -.18, .25, .25); c.fillRect(-.15, -.18, .25, .25); c.fillRect(.15, -.38, .25, .45);
        break;
      case 'A':   // aereo carro
        P([[0, -.7], [.1, -.25], [.7, .05], [.7, .18], [.1, .05], [.08, .45], [.3, .6], [.3, .68], [0, .6], [-.3, .68], [-.3, .6], [-.08, .45], [-.1, .05], [-.7, .18], [-.7, .05], [-.1, -.25]]);
        break;
    }
    c.restore();
  };

  // ---- modalità Zombie: gli zombi e le tane ----
  const ZC = '#6f9a35', EYE = '#ff3b30';
  const Z = {
    // Zombi: curvo, braccia tese in avanti, maglietta strappata
    Z(c) {
      c.lineWidth = .13;
      c.beginPath(); c.arc(-.08, -.42, .17, 0, 7); c.fill();                       // testa piegata
      c.beginPath(); c.moveTo(-.28, -.22); c.lineTo(.12, -.24); c.lineTo(.16, .22); c.lineTo(.06, .14); c.lineTo(-.02, .26); c.lineTo(-.1, .15); c.lineTo(-.2, .27); c.lineTo(-.3, .18); c.closePath(); c.fill();   // busto con l'orlo strappato
      c.beginPath(); c.moveTo(.05, -.18); c.lineTo(.6, -.2); c.moveTo(.02, -.06); c.lineTo(.56, -.02); c.stroke();   // braccia tese
      c.beginPath(); c.moveTo(-.18, .24); c.lineTo(-.3, .64); c.moveTo(.06, .24); c.lineTo(.16, .48); c.lineTo(.1, .64); c.stroke();   // gambe storte
      c.fillStyle = EYE; c.beginPath(); c.arc(-.02, -.45, .045, 0, 7); c.arc(-.13, -.45, .045, 0, 7); c.fill();
    },
    // Corridore: piegato in avanti, gambe larghe, scia dietro
    R(c) {
      c.lineWidth = .12;
      c.beginPath(); c.arc(.22, -.38, .15, 0, 7); c.fill();
      c.beginPath(); c.moveTo(.08, -.26); c.lineTo(-.24, .06); c.stroke(); c.lineWidth = .2; c.beginPath(); c.moveTo(.06, -.24); c.lineTo(-.2, .04); c.stroke(); c.lineWidth = .12;
      c.beginPath(); c.moveTo(-.22, .06); c.lineTo(.12, .3); c.lineTo(.1, .62); c.moveTo(-.22, .06); c.lineTo(-.5, .3); c.lineTo(-.62, .2); c.stroke();
      c.beginPath(); c.moveTo(.0, -.16); c.lineTo(.42, -.06); c.moveTo(-.06, -.1); c.lineTo(-.38, -.3); c.stroke();
      c.globalAlpha = .6; c.lineWidth = .06; c.beginPath(); c.moveTo(-.5, -.42); c.lineTo(-.78, -.42); c.moveTo(-.56, -.24); c.lineTo(-.86, -.24); c.moveTo(-.66, -.06); c.lineTo(-.9, -.06); c.stroke(); c.globalAlpha = 1;
      c.fillStyle = EYE; c.beginPath(); c.arc(.3, -.4, .045, 0, 7); c.fill();
    },
    // Gigante: spalle larghe, testa piccola, pugni enormi, cuciture
    G(c, col) {
      c.lineWidth = .1;
      c.beginPath(); c.arc(0, -.5, .13, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-.48, -.36); c.lineTo(.48, -.36); c.lineTo(.3, .22); c.lineTo(-.3, .22); c.closePath(); c.fill();
      c.lineWidth = .18; c.beginPath(); c.moveTo(-.44, -.3); c.lineTo(-.58, .12); c.moveTo(.44, -.3); c.lineTo(.58, .12); c.stroke();
      c.beginPath(); c.arc(-.6, .24, .17, 0, 7); c.arc(.6, .24, .17, 0, 7); c.fill();
      c.lineWidth = .16; c.beginPath(); c.moveTo(-.18, .2); c.lineTo(-.22, .62); c.moveTo(.18, .2); c.lineTo(.22, .62); c.stroke();
      c.strokeStyle = col; c.lineWidth = .05; c.beginPath(); c.moveTo(-.12, -.28); c.lineTo(.1, .08);
      for (let i = 0; i < 4; i++) { const t = i / 3, x = -.12 + .22 * t, y = -.28 + .36 * t; c.moveTo(x - .06, y + .03); c.lineTo(x + .06, y - .03); } c.stroke();
      c.fillStyle = EYE; c.beginPath(); c.arc(-.05, -.52, .035, 0, 7); c.arc(.05, -.52, .035, 0, 7); c.fill();
    },
    // Boss: gigante con le corna e la corona rotta, occhi che brillano
    B(c, col) {
      Z.G(c, col);
      c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(-.1, -.6); c.lineTo(-.26, -.84); c.lineTo(-.04, -.66); c.fill(); c.beginPath(); c.moveTo(.1, -.6); c.lineTo(.26, -.84); c.lineTo(.04, -.66); c.fill();
      c.fillStyle = '#ffcc2e'; c.beginPath(); c.moveTo(-.12, -.62); c.lineTo(-.12, -.74); c.lineTo(-.06, -.68); c.lineTo(0, -.78); c.lineTo(.06, -.68); c.lineTo(.12, -.74); c.lineTo(.12, -.62); c.closePath(); c.fill();
      c.shadowColor = EYE; c.shadowBlur = 6; c.fillStyle = EYE; c.beginPath(); c.arc(-.05, -.52, .05, 0, 7); c.arc(.05, -.52, .05, 0, 7); c.fill(); c.shadowBlur = 0;
    }
  };
  // disco della truppa zombi (come le truppe, ma verde marcio e con il bordo frastagliato per il Boss)
  function zombieUnit(c, t, x, y, r) {
    c.save();
    c.fillStyle = t === 'B' ? '#4a2a5e' : ZC; c.strokeStyle = '#1d2b0c'; c.lineWidth = r * .12;
    c.beginPath();
    if (t === 'B') for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, rr = i % 2 ? r * 1.08 : r * .94; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    else c.arc(x, y, r, 0, 7);
    c.closePath(); c.fill(); c.stroke();
    c.translate(x, y); c.scale(r * .95, r * .95); c.fillStyle = c.strokeStyle = '#eef5e0'; c.lineCap = c.lineJoin = 'round';
    Z[t](c, t === 'B' ? '#4a2a5e' : ZC);
    c.restore();
  }
  // la tana: collinetta di terra con il buco nero, lapidi storte, ossa e nebbiolina verde
  function nest(c, x, y, r) {
    c.save(); c.translate(x, y); c.scale(r, r);
    const g = c.createRadialGradient(0, .1, .1, 0, .1, 1.1); g.addColorStop(0, 'rgba(140,255,90,.55)'); g.addColorStop(1, 'rgba(140,255,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, .1, 1.1, 0, 7); c.fill();
    c.fillStyle = '#5b4632'; c.strokeStyle = '#2a1e12'; c.lineWidth = .06;
    c.beginPath(); c.ellipse(0, .25, .8, .45, 0, Math.PI, 0); c.lineTo(.8, .3); c.lineTo(-.8, .3); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#0d0d0d'; c.beginPath(); c.ellipse(0, .2, .32, .22, 0, 0, 7); c.fill();
    c.fillStyle = '#8cff5a'; c.beginPath(); c.arc(-.09, .17, .045, 0, 7); c.arc(.09, .17, .045, 0, 7); c.fill();   // occhi nel buio
    const stone = (sx, sy, a) => { c.save(); c.translate(sx, sy); c.rotate(a); c.fillStyle = '#9aa0a6'; c.strokeStyle = '#3d4247'; c.lineWidth = .04; c.beginPath(); c.moveTo(-.12, .12); c.lineTo(-.12, -.1); c.arc(0, -.1, .12, Math.PI, 0); c.lineTo(.12, .12); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -.12); c.lineTo(0, .04); c.moveTo(-.06, -.06); c.lineTo(.06, -.06); c.stroke(); c.restore(); };
    stone(-.55, -.12, -.25); stone(.58, -.06, .2);
    c.strokeStyle = '#f2ead8'; c.lineWidth = .06; c.beginPath(); c.moveTo(-.3, .42); c.lineTo(-.05, .36); c.moveTo(.2, .45); c.lineTo(.42, .38); c.stroke();
    c.fillStyle = '#f2ead8'; [[-.3, .42], [-.05, .36], [.2, .45], [.42, .38]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, .04, 0, 7); c.fill(); });
    c.restore();
  }
  DM.drawZombie = zombieUnit;   // (c, t, x, y, r)
  DM.drawNest = nest;           // (c, x, y, r)
})(globalThis.DM = globalThis.DM || {});
