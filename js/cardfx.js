// Damamondo – Classico: animazioni delle carte pescate e "meteo" che resta sulla mappa finché dura l'evento.
// Dopo "OK" sulla carta parte l'animazione (2–4 secondi, un tocco la salta): la telecamera va dove succede la cosa
// (l'esercito che ha pescato, un fiume) oppure mostra tutta la mappa per gli eventi che valgono per tutti, poi torna dov'era.
// Gli eventi che durano 3 giri (notte, pioggia, nebbia, vento, tempesta, fiumi ghiacciati) restano disegnati sulla mappa.
(function (DM) {
  'use strict';
  const TAU = Math.PI * 2;
  const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const easeOut = p => 1 - Math.pow(1 - p, 3);
  const fade = (p, a, b) => p < a ? p / a : p > b ? (1 - p) / (1 - b) : 1;   // sale fino ad a, resta, scende dopo b
  // numeri "casuali" sempre uguali (così i disegni non tremano tra un fotogramma e l'altro)
  const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // quale animazione per ogni carta (stesso ordine dei mazzi in classic.js)
  const FXMAP = {
    giri5: ['pioggia', 'vento', 'tempesta', 'festa', 'nebbia', 'notte'],
    giri10: ['meteoriti', 'terremoto', 'gelo', 'oro'],
    M: ['multa', 'veleno', 'slavina', 'neve', 'tesoro', 'sentiero', 'frana'],
    F: ['multaPesci', 'affonda', 'caduta', 'pesca', 'corrente', 'coccodrilli'],
    A: ['ossigeno', 'valanga', 'freddo', 'neve', 'vista', 'rifugio', 'yeti']
  };
  DM.cardFxName = c => c.fx || (FXMAP[c.deck] || [])[c.idx] || '';
  const GLOBAL = ['nevicata', 'raccolto', 'mercanti', 'profughi', 'predicatore', 'carestia', 'pioggia', 'vento', 'tempesta', 'festa', 'nebbia', 'notte', 'meteoriti', 'terremoto', 'oro', 'caldo', 'primavera', 'sabbia', 'strade', 'fiera', 'carovana', 'eruzione', 'corsa', 'vena', 'maremoto', 'epidemia', 'aurora', 'crollo'];

  // ---------- attrezzi per disegnare ----------
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, lerp = (a, b, p) => a + (b - a) * p;
  const back = p => p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);   // arriva con un rimbalzo
  const P = (c, f) => { c.beginPath(); f(); };
  const circ = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const oval = (c, x, y, a, b, r, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
  const poly = (c, pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  const line = (c, pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const dot = (c, x, y, r, col, a) => { const k = c.globalAlpha; c.globalAlpha = k * clamp(a); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = k; };
  // macchia morbida (nuvole, fumo, nebbia, bagliori): ogni colore si disegna una volta sola e poi si copia, così è leggera
  const SOFT = {};
  function blob(c, x, y, r, col, a, sq) {
    if (!(a > 0) || !(r > 0)) return;
    let s = SOFT[col];
    if (!s) {
      s = SOFT[col] = document.createElement('canvas'); s.width = s.height = 64;
      const g = s.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      q.addColorStop(0, `rgba(${col},1)`); q.addColorStop(.45, `rgba(${col},.6)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    }
    const k = c.globalAlpha; c.globalAlpha = k * Math.min(1, a); c.drawImage(s, x - r, y - r * (sq || 1), 2 * r, 2 * r * (sq || 1)); c.globalAlpha = k;
  }
  // una nuvola larga w: tante macchie, piatta sotto e gonfia sopra
  function cloud(c, x, y, w, col, a, i) { for (let j = 0; j < 9; j++) { const u = j / 8 - .5; blob(c, x + u * w, y - (hash(i + j) * .1 + .16 * Math.cos(u * 3)) * w, w * (.17 + .1 * hash(i + j * 3)), col, a); } }
  // tutto lo schermo sfumato: mid al centro, edge ai bordi (così la mappa si vede sempre)
  function shade(c, F, col, mid, edge) {
    const x = F.w / 2, y = F.h * .45, g = c.createRadialGradient(x, y, Math.min(F.w, F.h) * .2, x, y, Math.hypot(F.w, F.h) * .62);
    g.addColorStop(0, `rgba(${col},${mid})`); g.addColorStop(1, `rgba(${col},${edge})`); c.fillStyle = g; c.fillRect(0, 0, F.w, F.h);
  }
  // ---------- figure disegnate (niente emoji): ognuna in un quadrato di lato 1 centrato in (0, 0) ----------
  // una spiga: dr = quanto è appassita (0 dritta e dorata, 1 piegata e marrone)
  function wheat(c, dr) {
    const col = dr < .5 ? '#e0a82e' : '#8a6a3c', dark = dr < .5 ? '#b57d17' : '#5f4526';
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) / 2, tx = u * .3 + dr * (u < 0 ? -.22 : .22), ty = -.42 + Math.abs(u) * .1 + dr * .42, mx = u * .14, my = -.12 - dr * .22;
      c.strokeStyle = dr < .5 ? '#a8b03a' : '#7a6236'; c.lineWidth = .04; c.lineCap = 'round'; c.beginPath(); c.moveTo(u * .05, .46); c.quadraticCurveTo(mx, my, tx, ty); c.stroke();
      for (let j = 0; j < 5; j++) { const q = 1 - j * .09, k = 1 - q, x = k * k * u * .05 + 2 * k * q * mx + q * q * tx, y = k * k * .46 + 2 * k * q * my + q * q * ty; oval(c, x - .035, y, .055, .03, .9, j % 2 ? col : dark); oval(c, x + .035, y, .055, .03, -.9, col); }
    }
    line(c, [[-.09, .22], [.09, .22]], dr < .5 ? '#8a5a1c' : '#4a3520', .06);
  }
  // una persona in viaggio (cappotto di colore col, fagotto sulla spalla), alta 1
  function walker(c, col, step) {
    const s = Math.sin(step) * .11; line(c, [[0, .15], [s, .46]], '#3b2c22', .1); line(c, [[0, .15], [-s, .46]], '#2c2019', .1);
    poly(c, [[-.17, .26], [-.1, -.2], [.1, -.2], [.18, .26]], col); circ(c, 0, -.31, .13, '#e8b98f'); c.fillStyle = '#4a3324'; c.beginPath(); c.arc(0, -.34, .135, Math.PI, TAU); c.fill();
    line(c, [[.08, 0], [-.3, -.36]], '#6b4a2b', .035); circ(c, -.32, -.32, .12, '#c9a15f'); line(c, [[0, -.1], [.12, .02]], '#e8b98f', .06);
  }
  const DRAW = {
    '🌾': c => wheat(c, 0),
    '💎': c => { poly(c, [[-.42, -.12], [-.22, -.36], [.22, -.36], [.42, -.12], [0, .42]], '#39b8d8'); poly(c, [[-.42, -.12], [-.14, -.12], [0, .42]], '#2394b8'); poly(c, [[.42, -.12], [.14, -.12], [0, .42]], '#1b7da0'); poly(c, [[-.22, -.36], [.22, -.36], [.14, -.12], [-.14, -.12]], '#a8ecf8'); poly(c, [[-.22, -.36], [-.42, -.12], [-.14, -.12]], '#6fd6ec'); },
    '🛒': c => {   // la bancarella del mercato
      c.fillStyle = '#7a4e2a'; c.fillRect(-.4, -.2, .05, .62); c.fillRect(.35, -.2, .05, .62); c.fillStyle = '#a9713d'; c.fillRect(-.44, .12, .88, .12); c.fillStyle = '#8a5a30'; c.fillRect(-.38, .24, .76, .2);
      [['#e5532d', -.28], ['#f2b632', -.1], ['#6fae3c', .08], ['#c8423a', .26]].forEach(([k, x]) => { circ(c, x, .08, .08, k); circ(c, x + .08, .06, .06, k); });
      for (let i = 0; i < 6; i++) { const x = -.48 + i * .16; c.fillStyle = i % 2 ? '#fff6e6' : '#d8432f'; P(c, () => { c.moveTo(x + .05 * (1 - i / 3), -.44); c.lineTo(x + .16 + .05 * (1 - (i + 1) / 3), -.44); c.lineTo(x + .16, -.2); c.arc(x + .08, -.2, .08, 0, Math.PI); c.closePath(); }); c.fill(); } },
    '👥': c => { [[-.27, .06, .74, '#7a5c86'], [.27, .06, .74, '#4f7a6a'], [0, 0, .95, '#a8563a']].forEach(([x, y, k, col], i) => { c.save(); c.translate(x, y); c.scale(k, k); walker(c, col, i * 2 + 1); c.restore(); }); },
    '📢': c => {   // il predicatore, in piedi su una cassa con le braccia alzate
      c.fillStyle = '#9a6a3a'; c.fillRect(-.26, .28, .52, .2); line(c, [[-.26, .38], [.26, .38]], '#74491f', .03); line(c, [[-.08, -.08], [-.3, -.38]], '#5b3a6e', .11); line(c, [[.08, -.08], [.3, -.38]], '#5b3a6e', .11);
      circ(c, -.31, -.41, .055, '#e8b98f'); circ(c, .31, -.41, .055, '#e8b98f'); poly(c, [[-.2, .3], [-.12, -.14], [.12, -.14], [.2, .3]], '#6d4684'); line(c, [[0, -.1], [0, .28]], '#e4c04a', .035);
      circ(c, 0, -.26, .13, '#e8b98f'); c.fillStyle = '#d9d4cc'; c.beginPath(); c.arc(0, -.22, .11, .1, Math.PI - .1); c.fill(); oval(c, 0, -.2, .045, .035, 0, '#6a1f1f'); },
    '⛵': c => { poly(c, [[-.46, .1], [.46, .1], [.3, .38], [-.3, .38]], '#8a5a30'); c.fillStyle = '#6d4422'; c.fillRect(-.46, .06, .92, .08); line(c, [[0, .08], [0, -.46]], '#5a3a1e', .05); poly(c, [[.04, -.44], [.4, -.02], [.04, -.02]], '#fbf4e4'); poly(c, [[-.04, -.34], [-.32, -.02], [-.04, -.02]], '#e9dcc0'); },
    'yeti': c => {
      line(c, [[-.14, .3], [-.17, .46]], '#dbe7f2', .17); line(c, [[.14, .3], [.17, .46]], '#dbe7f2', .17); line(c, [[-.22, -.02], [-.42, -.3]], '#eef5fb', .16); line(c, [[.22, -.02], [.42, -.3]], '#eef5fb', .16);
      oval(c, 0, .1, .31, .34, 0, '#eef5fb'); oval(c, 0, .16, .19, .22, 0, '#d3e2ef'); circ(c, 0, -.24, .21, '#eef5fb'); for (let i = 0; i < 7; i++) { const a = Math.PI + (i + .5) * Math.PI / 7; poly(c, [[Math.cos(a - .2) * .19, -.24 + Math.sin(a - .2) * .19], [Math.cos(a) * .29, -.24 + Math.sin(a) * .29], [Math.cos(a + .2) * .19, -.24 + Math.sin(a + .2) * .19]], '#eef5fb'); }
      oval(c, 0, -.21, .145, .13, 0, '#7fa8c9'); circ(c, -.06, -.26, .035, '#fff'); circ(c, .06, -.26, .035, '#fff'); circ(c, -.055, -.255, .017, '#a01818'); circ(c, .055, -.255, .017, '#a01818'); line(c, [[-.11, -.33], [-.02, -.29]], '#35546e', .03); line(c, [[.11, -.33], [.02, -.29]], '#35546e', .03);
      oval(c, 0, -.15, .075, .05, 0, '#4a1420'); poly(c, [[-.05, -.19], [-.025, -.13], [0, -.19]], '#fff'); poly(c, [[.05, -.19], [.025, -.13], [0, -.19]], '#fff'); [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) line(c, [[s * (.38 + i * .04), -.37], [s * (.37 + i * .06), -.44]], '#5b7288', .025); }); },
    '🌸': c => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; c.fillStyle = i % 2 ? '#ffb7d0' : '#ff9cc2'; c.beginPath(); c.ellipse(Math.cos(a) * .22, Math.sin(a) * .22, .2, .14, a, 0, TAU); c.fill(); } circ(c, 0, 0, .1, '#ffd54a'); },
    '💰': c => { P(c, () => { c.moveTo(-.12, -.3); c.quadraticCurveTo(-.45, .05, -.36, .3); c.quadraticCurveTo(0, .48, .36, .3); c.quadraticCurveTo(.45, .05, .12, -.3); c.closePath(); }); c.fillStyle = '#b07a3a'; c.fill(); line(c, [[-.16, -.3], [.16, -.3]], '#6d4a1f', .08); line(c, [[-.1, -.42], [0, -.32], [.1, -.42]], '#b07a3a', .1); circ(c, 0, .1, .14, '#f2c230'); circ(c, 0, .1, .09, '#ffe07a'); },
    '✨': c => { P(c, () => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? .1 : .48; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }); c.fillStyle = '#fff3b0'; c.fill(); circ(c, 0, 0, .08, '#fff'); },
    '🐟': c => { P(c, () => { c.moveTo(.22, 0); c.lineTo(.48, -.2); c.lineTo(.48, .2); c.closePath(); }); c.fillStyle = '#3d9be0'; c.fill(); c.beginPath(); c.ellipse(-.05, 0, .32, .18, 0, 0, TAU); c.fillStyle = '#5fb8f5'; c.fill(); circ(c, -.22, -.04, .04, '#123'); },
    '🫐': c => { [[-.14, .08], [.14, .08], [0, -.14]].forEach(([x, y]) => { circ(c, x, y, .18, '#4b3a9a'); circ(c, x - .05, y - .06, .05, 'rgba(255,255,255,.5)'); }); line(c, [[0, -.32], [.08, -.46]], '#3e7d2a', .06); },
    '🧭': c => { circ(c, 0, 0, .46, '#c9a050'); circ(c, 0, 0, .38, '#f8f1dc'); P(c, () => { c.moveTo(0, -.32); c.lineTo(.08, 0); c.lineTo(-.08, 0); c.closePath(); }); c.fillStyle = '#d93b2b'; c.fill(); P(c, () => { c.moveTo(0, .32); c.lineTo(.08, 0); c.lineTo(-.08, 0); c.closePath(); }); c.fillStyle = '#556'; c.fill(); circ(c, 0, 0, .05, '#333'); },
    '🔭': c => { c.save(); c.rotate(-.5); c.fillStyle = '#8b5a2b'; c.fillRect(-.42, -.09, .6, .18); c.fillStyle = '#c9a050'; c.fillRect(.14, -.13, .26, .26); c.fillRect(-.46, -.06, .06, .12); c.restore(); line(c, [[-.05, .08], [-.2, .45]], '#555', .05); line(c, [[-.05, .08], [.12, .45]], '#555', .05); },
    '🏠': c => {   // il rifugio: tronchi, tetto con la neve, finestre accese
      c.fillStyle = '#6d4a2c'; c.fillRect(.14, -.42, .12, .24); for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#a5713f' : '#8f5f33'; c.fillRect(-.34, -.02 + k * .11, .68, .11); }
      poly(c, [[-.48, .02], [0, -.4], [.48, .02]], '#7a3e2a'); poly(c, [[-.48, .02], [0, -.4], [.48, .02], [.36, 0], [.24, -.08], [.1, -.13], [0, -.2], [-.12, -.12], [-.26, -.08], [-.36, .01]], '#f7fbff');
      c.fillStyle = '#4a2f1a'; c.fillRect(-.07, .16, .14, .26); c.fillStyle = '#ffd966'; c.fillRect(-.26, .1, .13, .13); c.fillRect(.13, .1, .13, .13); line(c, [[-.195, .1], [-.195, .23]], '#6d4a2c', .02); line(c, [[.195, .1], [.195, .23]], '#6d4a2c', .02); },
    '💤': c => { [[-.2, .1, .26], [.15, -.15, .18]].forEach(([x, y, k]) => line(c, [[x - k / 2, y - k / 2], [x + k / 2, y - k / 2], [x - k / 2, y + k / 2], [x + k / 2, y + k / 2]], '#cfe6ff', .07)); },
    '❄': c => { c.strokeStyle = '#fff'; c.lineWidth = .07; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.45); c.moveTo(0, -.26); c.lineTo(-.1, -.36); c.moveTo(0, -.26); c.lineTo(.1, -.36); c.stroke(); c.restore(); } },
    '🧪': c => { c.fillStyle = 'rgba(220,235,245,.9)'; c.fillRect(-.08, -.42, .16, .26); circ(c, 0, .12, .3, 'rgba(220,235,245,.9)'); c.save(); c.beginPath(); c.arc(0, .12, .26, 0, TAU); c.clip(); c.fillStyle = '#a24bd6'; c.fillRect(-.3, .06, .6, .4); c.restore(); circ(c, -.09, .18, .05, 'rgba(255,255,255,.7)'); c.fillStyle = '#8b5a2b'; c.fillRect(-.1, -.48, .2, .08); },
    '🐫': c => { c.fillStyle = '#c79a5a'; c.beginPath(); c.ellipse(0, .02, .3, .16, 0, 0, TAU); c.fill(); circ(c, -.1, -.12, .11, '#c79a5a'); circ(c, .12, -.12, .11, '#c79a5a');
      line(c, [[.26, -.02], [.38, -.3]], '#c79a5a', .09); c.beginPath(); c.ellipse(.44, -.32, .09, .05, 0, 0, TAU); c.fill(); [[-.2, .12], [-.08, .14], [.1, .14], [.22, .12]].forEach(([x, y], i) => line(c, [[x, y], [x + (i % 2 ? .03 : -.03), .42]], '#a87b40', .06)); circ(c, .46, -.34, .015, '#222');
      c.fillStyle = '#b8352c'; c.fillRect(-.13, -.12, .26, .16); c.fillStyle = '#f0c040'; c.fillRect(-.13, -.06, .26, .03); circ(c, -.2, .02, .1, '#8a5a30'); circ(c, .2, .02, .1, '#6f9440'); }
  };
  // disegna la figura (al posto delle emoji); size = grandezza in unità del disegno (cm sulla mappa o pixel sullo schermo)
  const emoji = (c, s, x, y, size, a) => {
    const f = DRAW[s];
    c.save(); c.globalAlpha = clamp(a === undefined ? 1 : a) * c.globalAlpha;
    if (f) { c.translate(x, y); c.scale(size, size); f(c); }
    else { c.font = size + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
    c.restore();
  };
  DM.drawIcon = emoji;
  // una figura girata di r
  const turned = (c, s, x, y, size, r, a) => { c.save(); c.translate(x, y); c.rotate(r); emoji(c, s, 0, 0, size, a); c.restore(); };
  // una moneta che gira su sé stessa
  function coin(c, x, y, r, spin, a) {
    const k = Math.max(.12, Math.abs(Math.cos(spin)));
    c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); c.scale(r * 2, r * 2); oval(c, .05, 0, .5 * k, .5, 0, '#9c6a08'); oval(c, 0, 0, .5 * k, .5, 0, '#f4c430'); oval(c, 0, 0, .35 * k, .36, 0, '#e2a91c'); oval(c, -.14 * k, -.16, .1 * k, .12, 0, 'rgba(255,255,255,.75)'); c.restore();
  }
  // ---------- pezzi di tempo atmosferico (sullo schermo; t in secondi, a = quanto si vede) ----------
  function rain(c, F, t, a, o) {
    o = o || {};
    const sl = o.slant || .2, n = Math.min(320, F.w * F.h / (o.thin || 2200)), H = F.h + 80, W = F.w + H * sl;
    c.strokeStyle = o.col || '#d5ebff'; c.lineCap = 'round';
    [[.9, 11, 430, .4, .5], [1.4, 20, 690, .55, .32], [2.2, 32, 1000, .7, .18]].forEach(([w, L, v, k, q], m) => {   // tre strati: lontano, in mezzo, vicino
      c.lineWidth = w; c.globalAlpha = a * k; c.beginPath();
      for (let i = 0; i < n * q; i++) { const j = i + m * 400, y = (hash(j) * H + t * v * (.9 + hash(j + 9) * .2)) % H - 40, x = hash(j + 31) * W - y * sl; c.moveTo(x, y); c.lineTo(x - L * sl, y + L); }
      c.stroke();
    });
    c.lineWidth = 1.2; c.strokeStyle = '#eaf6ff';
    for (let i = 0; i < 34; i++) {   // le gocce che toccano terra fanno un cerchietto
      const q = t * 1.7 + hash(i), k = Math.floor(q), f = q - k, x = hash(i * 13 + k * 7) * F.w, y = hash(i * 5 + k * 11 + 3) * F.h; c.globalAlpha = a * .75 * (1 - f); c.beginPath(); c.ellipse(x, y, 2 + f * 9, 1 + f * 4, 0, 0, TAU); c.stroke();
    }
    c.globalAlpha = 1;
  }
  // nuvole scure in alto, che scivolano piano
  function clouds(c, F, t, a, col, light) {
    const n = Math.ceil(F.w / 130) + 2;
    for (let i = 0; i < n; i++) { const x = ((i / n + t * .02) % 1) * (F.w + 260) - 130, y = 62 + hash(i) * 34; cloud(c, x, y + 10, 230, col, a * .85, i * 7); cloud(c, x - 12, y - 16, 170, light, a * .35, i * 7 + 3); }
  }
  // un fulmine: spezzato, con l'alone e due rami
  function bolt(c, x0, y0, x1, y1, seed, a, w) {
    const n = 11, D = Math.hypot(x1 - x0, y1 - y0), Q = [[x0, y0]];
    for (let i = 1; i <= n; i++) { const f = i / n, j = i < n ? (hash(seed + i * 3) - .5) * D * .17 : 0; Q.push([lerp(x0, x1, f) + j, lerp(y0, y1, f) + (hash(seed + i * 5) - .5) * D * .04]); }
    c.save(); c.globalAlpha *= clamp(a);
    line(c, Q, 'rgba(120,170,255,.22)', w * 8); line(c, Q, 'rgba(190,215,255,.5)', w * 3.4); line(c, Q, '#fff', w);
    c.restore();
    if (w > 1.2) [4, 7].forEach(i => bolt(c, Q[i][0], Q[i][1], Q[i][0] + (hash(seed + i) > .5 ? 1 : -1) * D * .24, Q[i][1] + D * .24, seed + i * 17, a * .8, w * .5));
  }
  // neve: tre strati, quelli vicini grandi e sfocati
  function flakes(c, F, t, a, k) {
    const n = Math.min(230, F.w * F.h / 2600) * (k || 1), H = F.h + 40, W = F.w + 60;
    c.fillStyle = '#fff';
    [[1.5, 55, .75, .55], [2.6, 85, .95, .33]].forEach(([r, v, al, q], m) => { c.globalAlpha = a * al; c.beginPath(); for (let i = 0; i < n * q; i++) { const j = i + m * 300, y = (hash(j) * H + t * v * (.8 + hash(j + 5) * .5)) % H - 20, x = (hash(j + 40) * W + Math.sin(t * 1.3 + i) * 14 + t * 18) % W - 30; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); });
    c.globalAlpha = 1;
    for (let i = 0; i < n * .12; i++) { const y = (hash(i + 700) * H + t * 130) % H - 20, x = (hash(i + 740) * W + Math.sin(t + i) * 26 + t * 30) % W - 30; blob(c, x, y, 5 + hash(i) * 5, '255,255,255', a * .85); }
  }
  // una folata: una riga che corre e finisce in un ricciolo (q da 0 a 1)
  function gust(c, x, y, L, q, curl, w) {
    if (q <= 0 || q >= 1) return;
    const r = L * .09;
    c.lineWidth = w; c.lineCap = 'round'; c.setLineDash([L * .5, L * 4]); c.lineDashOffset = lerp(L * .5, -L * (curl ? 1.42 : 1.02), q);
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + L * .3, y - L * .09, x + L * .62, y + L * .07, x + L, y);
    if (curl) { c.arc(x + L, y - r, r, Math.PI / 2, -Math.PI, true); c.arc(x + L - r * .35, y - r, r * .65, Math.PI, Math.PI * .5, true); }
    c.stroke(); c.setLineDash([]);
  }
  // foglie o petali che volano
  function leaf(c, x, y, r, rot, flip, col) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, .25 + .75 * Math.abs(flip)); c.fillStyle = col; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * .85, r, 0); c.quadraticCurveTo(0, r * .85, -r, 0); c.fill(); c.restore(); }

  // ---------- pezzi sulla mappa (in centimetri; u = quanto è grande un pixel dello schermo) ----------
  const sitesK = (G, k) => G.sites.filter(s => !s.par && (Array.isArray(k) ? k.includes(s.k) : s.k === k));
  // dove mettere le figure: prima le Capitali; due posti troppo vicini sullo schermo diventano uno (se no si accavallano)
  function spots(list, F, gap, max) {
    const out = [], g = gap / F.Z;
    list.slice().sort((a, b) => (b.k === 'cap') - (a.k === 'cap')).forEach(s => { if (out.length < (max || 16) && !out.some(z => Math.hypot(z.x - s.x, z.y - s.y) < g)) out.push(s); });
    return out;
  }
  // figure che spuntano sopra gli edifici con un rimbalzo, sempre grandi uguali sullo schermo (o.size pixel)
  function pops(R, list, o) {
    if (o.sfx) R.sfx(o.sfx);
    let S = null; const size = o.size || 38;
    return R.anim(o.dur || 3, (c, p, F) => {
      S = S || spots(list, F, o.gap || size * .95, o.max);
      const u = 1 / F.Z;
      if (o.screen) { F.screen(); o.screen(c, F, p); F.world(); }
      S.forEach((s, k) => {
        const t = (p - hash(k + 3) * .14) / .86; if (t <= 0 || t >= 1) return;
        const a = t > .82 ? (1 - t) / .18 : 1, z = size * u * (s.k === 'cap' || o.even ? 1 : .84), y = s.y - z * (.62 + .05 * Math.sin(t * 9));
        if (o.under) o.under(c, s, t, a, z, k);
        blob(c, s.x, y, z * .85, o.glow || '255,255,255', .7 * a * clamp(t * 6));
        const b = back(t / .24); if (typeof o.fig === 'function') { c.save(); c.globalAlpha = a; c.translate(s.x, y); c.scale(z * b, z * b); o.fig(c, t, k); c.restore(); } else emoji(c, o.fig, s.x, y, z * b, a);
        if (o.over) o.over(c, s, t, a, z, k);
      });
    });
  }
  // monete a fontana (r in cm)
  function fountain(c, x, y, t, z, k, n, a) { for (let i = 0; i < n; i++) { const q = (t * 1.5 + hash(i + k * 9)) % 1; if (t * 1.5 < hash(i + k * 9) * .6) continue; const vx = (hash(i * 3 + k) - .5) * 2.6; coin(c, x + vx * q * z, y - (2.6 * q - 2.5 * q * q) * z, z * .13, q * 11 + i, a * Math.min(1, (1 - q) * 4)); } }
  // punti di terra sparsi per la mappa, sempre gli stessi
  function landPts(G, n, gap) {
    const out = [];
    for (let i = 0; i < 700 && out.length < n; i++) { const x = 2 + hash(i * 1.7 + 5) * (DM.W - 4), y = 2 + hash(i * 2.3 + 9) * (DM.H - 4); if (!'SFI'.includes(DM.bAt(G, x, y) || 'S') && !out.some(q => Math.hypot(q[0] - x, q[1] - y) < gap)) out.push([x, y]); }
    return out;
  }
  // punti di costa (il mare di qua, la terra di là)
  function coastPts(G, n) {
    const out = [], L = [];
    for (let y = 1; y < DM.H - 1; y += .6) for (let x = 1; x < DM.W - 1; x += .6) if (DM.bAt(G, x, y) === 'S' && [[.6, 0], [-.6, 0], [0, .6], [0, -.6]].some(([a, b]) => DM.bAt(G, x + a, y + b) !== 'S')) L.push([x, y]);
    for (let i = 0; i < L.length; i += Math.max(1, L.length / n)) out.push(L[Math.floor(i)]);
    return out;
  }
  // una crepa che si allunga (q da 0 a 1) e si ferma all'acqua; w = quanto è larga dove comincia
  function crack(c, G, x, y, ang, L, q, w, seed, deep) {
    const n = 9, Q = [[x, y]];
    for (let i = 1; i <= n; i++) { const a = ang + (hash(seed + i * 3) - .5) * 1.7, X = Q[i - 1][0] + Math.cos(a) * L / n, Y = Q[i - 1][1] + Math.sin(a) * L / n; if ('SF'.includes(DM.bAt(G, X, Y) || 'S')) break; Q.push([X, Y]); }
    const m = q * n;
    [['rgba(255,235,195,.6)', w * .32, 1.15], ['#1d100a', 0, 1]].forEach(([col, off, k]) => { for (let i = 1; i < Q.length && i <= m + 1; i++) { const f = Math.min(1, m - i + 1), A = Q[i - 1], B = Q[i]; line(c, [[A[0] + off, A[1] + off], [lerp(A[0], B[0], f) + off, lerp(A[1], B[1], f) + off]], col, w * k * (1 - (i - 1) / n * .85) * Math.min(1, q * 1.6)); } });
    if (!deep) [3, 5].forEach(i => { if (Q[i] && q > i / n) crack(c, G, Q[i][0], Q[i][1], ang + (hash(seed + i) > .5 ? 1 : -1) * 1.05, L * .42, clamp((q - i / n) * 2), w * .55, seed + i * 11, 1); });
  }
  // schizzo d'acqua: corona di gocce e cerchi che si allargano
  function splashAt(c, x, y, t, z) {
    if (t <= 0 || t >= 1) return;
    for (let i = 0; i < 3; i++) { const q = clamp(t * 1.5 - i * .22); if (q > 0 && q < 1) { c.strokeStyle = `rgba(255,255,255,${.9 * (1 - q)})`; c.lineWidth = z * .07 * (1 - q * .6); c.beginPath(); c.ellipse(x, y, z * (.2 + q * 1.5), z * (.1 + q * .75), 0, 0, TAU); c.stroke(); } }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = clamp(t * 1.7), h = (1.1 + hash(i) * .9) * z; dot(c, x + Math.cos(a) * q * z * (.5 + hash(i + 4) * .5), y + Math.sin(a) * q * z * .3 - (4 * q * (1 - q)) * h, z * (.05 + hash(i + 8) * .06), i % 3 ? '#e8f7ff' : '#9fdcf7', q < 1 ? 1 : 0); }
    blob(c, x, y - z * .25, z * .8, '235,248,255', .8 * (1 - clamp(t * 2.6)));
  }

  // ---------- le animazioni ----------
  const S = {
    pioggia: R => R.anim(3, (c, p, F) => { F.screen(); const a = fade(p, .15, .85), t = p * 3; shade(c, F, '18,32,52', .16 * a, .5 * a); clouds(c, F, t, a, '52,66,86', '150,166,186'); rain(c, F, t, a); }),
    vento: R => R.anim(3, (c, p, F) => {
      F.screen(); const a = fade(p, .1, .88), n = Math.round(9 + F.w * F.h / 60000); c.strokeStyle = '#fff';
      for (let i = 0; i < n; i++) { const L = 150 + hash(i + 9) * 170, d = hash(i * 7) * .62; c.globalAlpha = a * (.5 + .45 * hash(i + 2)); gust(c, hash(i + 4) * (F.w + 60) - L * .7, 60 + hash(i * 3 + 1) * (F.h - 90), L, (p - d) / .38, i % 3 !== 1, 1.8 + hash(i + 6) * 1.6); }
      for (let i = 0; i < 26; i++) { const x = ((hash(i + 60) + p * (1.3 + hash(i + 61) * .9)) % 1.2 - .1) * F.w, y = hash(i + 62) * F.h + Math.sin(p * 15 + i) * 22; c.globalAlpha = a; leaf(c, x, y, 4.5 + hash(i + 63) * 3.5, p * 14 + i, Math.sin(p * 20 + i * 2), ['#7fae3c', '#b9862e', '#5f9440', '#d3a63f'][i % 4]); }
      c.globalAlpha = 1;
    }),
    tempesta: (R, G) => {
      R.sfx('bombBoom', {}, .75); R.sfx('bombBoom', {}, 1.95); R.shake(6, 1.1);
      return R.anim(3, (c, p, F) => {
        const a = fade(p, .12, .88), t = p * 3; F.screen(); shade(c, F, '8,16,32', .3 * a, .68 * a);
        F.world(); waves(c, t * 1.8, F, G, a);   // le stesse onde che poi restano sulla mappa
        c.globalAlpha = 1; F.screen(); clouds(c, F, t * 2, a, '30,38,54', '108,122,146'); rain(c, F, t * 1.2, a, { slant: .42, thin: 1700 });
        [[.23, .24, 4], [.63, .74, 9]].forEach(([at, x, s]) => { const q = (p - at) / .13; if (q > 0 && q < 1) { const k = q < .25 ? 1 : (1 - q) * (.75 + .25 * Math.sin(q * 60)); c.fillStyle = `rgba(214,228,255,${.34 * k})`; c.fillRect(0, 0, F.w, F.h); bolt(c, F.w * x, 58, F.w * (x + (hash(s) - .5) * .3), F.h * (.42 + hash(s + 1) * .16), s, k, 2.6); } });
      });
    },
    nebbia: R => R.anim(3, (c, p, F) => {   // due banchi che arrivano dai due lati e si incrociano
      F.screen(); const a = fade(p, .3, .85), e = 1 - easeOut(clamp(p * 1.7)); shade(c, F, '226,233,240', .22 * a, .42 * a);
      for (let i = 0; i < 30; i++) { const d = i % 2 ? 1 : -1, x = hash(i) * (F.w + 160) - 80 + d * (e * F.w * .9 + (p - .5) * 90), y = hash(i + 2) * F.h, r = 100 + hash(i + 6) * 130; blob(c, x, y, r, i % 3 ? '238,243,248' : '205,215,226', .62 * a, .5); }
    }),
    notte: (R, G) => {
      let L = null;
      return R.anim(2.5, (c, p, F) => {   // buio pesto, senza luna: si accendono le stelle e poi le città
        const a = fade(p, .35, .85); F.screen(); shade(c, F, '4,8,28', .34 * a, .62 * a);
        for (let i = 0; i < 90; i++) { const x = hash(i) * F.w, y = hash(i + 1) * F.h, k = a * clamp(p * 5 - hash(i + 4) * 2) * (.45 + .55 * Math.abs(Math.sin(p * 8 + i))), r = .7 + hash(i + 2) * 1.3; dot(c, x, y, r, '#fff', k); if (i % 9 === 0) { blob(c, x, y, 8, '190,210,255', k * .8); line(c, [[x - 5, y], [x + 5, y]], `rgba(255,255,255,${k * .7})`, .8); line(c, [[x, y - 5], [x, y + 5]], `rgba(255,255,255,${k * .7})`, .8); } }
        const q = (p - .45) / .16; if (q > 0 && q < 1) { const x = F.w * (.86 - q * .5), y = F.h * (.5 + q * .16), g = c.createLinearGradient(x, y, x + 95, y - 34); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 2; c.globalAlpha = Math.sin(q * Math.PI); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 95, y - 34); c.stroke(); c.globalAlpha = 1; }   // una stella cadente
        F.world(); L = L || spots(sitesK(G, ['cap', 'citta', 'acc']), F, 12, 40); L.forEach((s, i) => { const k = a * clamp(p * 5 - 1.4 - hash(i + 8) * 1.6) * (.9 + .1 * Math.sin(p * 40 + i)); blob(c, s.x, s.y, (s.k === 'cap' ? 26 : 18) / F.Z, '255,190,90', .75 * k); });
      });
    },
    festa: (R, G) => {   // fuochi d'artificio sopra le Capitali (in Regni sopra tutte le città) e coriandoli
      R.sfx('coins'); let L = null; const list = sitesK(G, G.regni ? ['cap', 'citta'] : 'cap'), COL = ['255,206,60', '255,92,92', '96,206,255', '150,240,110', '240,130,255'];
      return R.anim(3.2, (c, p, F) => {
        const u = 1 / F.Z; L = L || spots(list, F, 46, 12);
        L.forEach((s, k) => { for (let b = 0; b < 3; b++) {
          const t = p * 3.2 - .1 - b * .72 - hash(k * 5 + b) * .45, x = s.x + (hash(k * 9 + b) - .5) * 44 * u, y = s.y - (26 + hash(k + b * 3) * 30) * u, col = COL[(k + b * 2) % 5], c2 = COL[(k + b * 2 + 1) % 5];
          if (t > 0 && t < .38) { const q = easeOut(t / .38), yy = lerp(s.y, y, q), xx = lerp(s.x, x, q); line(c, [[xx, yy + 12 * u * (1 - q)], [xx, yy]], `rgba(${col},.9)`, 2 * u); blob(c, xx, yy, 6 * u, '255,240,200', .9); }
          const q = (t - .38) / 1; if (q <= 0 || q >= 1) continue;
          const e = easeOut(q), al = q > .55 ? (1 - q) / .45 : 1; blob(c, x, y, 40 * u * (.4 + e), col, .55 * (1 - q)); if (q < .14) blob(c, x, y, 26 * u, '255,255,255', 1 - q / .14);
          for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const an = (i + r * .5) / 16 * TAU, R1 = (r ? 17 : 31) * u * e, R0 = R1 * (1 - .32 * (1 - q)), g = q * q * 12 * u; line(c, [[x + Math.cos(an) * R0, y + Math.sin(an) * R0 + g * .8], [x + Math.cos(an) * R1, y + Math.sin(an) * R1 + g]], `rgba(${r ? c2 : col},${al * (.65 + .35 * Math.sin(q * 40 + i * 3))})`, (r ? 1.6 : 2.2) * u); }
        } });
        F.screen(); for (let i = 0; i < 46; i++) { const y = (hash(i) * -.6 + p * (1.3 + hash(i + 2) * .6)) * F.h; c.save(); c.translate(hash(i + 5) * F.w + Math.sin(p * 9 + i) * 16, y); c.rotate(p * 12 + i); c.scale(1, Math.cos(p * 18 + i * 2)); c.globalAlpha = .95 * fade(p, .05, .85); c.fillStyle = `rgb(${COL[i % 5]})`; c.fillRect(-3.5, -2, 7, 4); c.restore(); }
      });
    },
    oro: (R, G) => {   // raggi dorati dietro ogni Capitale e una pioggia di monete che girano
      R.sfx('coins'); R.sfx('coins', {}, .6); let L = null; const caps = sitesK(G, 'cap');
      return R.anim(3.2, (c, p, F) => {
        const u = 1 / F.Z, a = fade(p, .15, .82); L = L || spots(caps, F, 30); F.screen(); shade(c, F, '255,196,60', 0, .34 * a); F.world();
        L.forEach((s, k) => {
          for (let i = 0; i < 10; i++) { const an = i / 10 * TAU + p * 1.3, r = (36 + 8 * Math.sin(i * 2 + p * 9)) * u; c.fillStyle = `rgba(255,222,110,${.3 * a})`; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x + Math.cos(an - .13) * r, s.y + Math.sin(an - .13) * r); c.lineTo(s.x + Math.cos(an + .13) * r, s.y + Math.sin(an + .13) * r); c.fill(); }
          blob(c, s.x, s.y, 34 * u, '255,214,90', .75 * a);
          for (let i = 0; i < 9; i++) { const q = p * 1.75 - hash(i + k * 7) * .75; if (q > 0 && q < 1) coin(c, s.x + (hash(i * 3 + k) - .5) * 42 * u, s.y + lerp(-66, 4, q * q * .5 + q * .5) * u, 6.5 * u, q * 10 + i, q > .85 ? (1 - q) / .15 : 1); }
          for (let i = 0; i < 4; i++) { const q = (p * 2.4 + hash(i + k)) % 1; emoji(c, '✨', s.x + (hash(i * 5 + k) - .5) * 44 * u, s.y + (hash(i * 7 + k) - .6) * 34 * u, 13 * u * Math.sin(q * Math.PI), a); }
        });
      });
    },
    meteoriti: (R, G) => {
      const pts = [];
      for (let i = 0; i < 11; i++) pts.push([3 + hash(i + 40) * (DM.W - 6), 3 + hash(i + 50) * (DM.H - 6), i * .055]);
      pts.forEach(([, , d]) => { R.sfx('bombBoom', {}, d * 3.8 + .85); });
      setTimeout(() => R.shake(9, 1.9), 900);
      return R.anim(3.8, (c, p, F) => {
        const u = Math.max(1 / F.Z, .06); F.screen(); shade(c, F, '40,14,8', .08 * fade(p, .15, .85), .42 * fade(p, .15, .85)); F.world();
        pts.forEach(([x, y, d], k) => {
          const t = (p - d) / .22, sea = DM.WATER.includes(DM.bAt(G, x, y) || 'S');
          if (t > 0 && t < 1) {   // in volo: palla di fuoco con la coda
            const q = t * t, sx = x - 170 * u * (1 - q), sy = y - 230 * u * (1 - q), L = 74 * u, dx = -.594 * L, dy = -.804 * L;
            const g = c.createLinearGradient(sx + dx, sy + dy, sx, sy); g.addColorStop(0, 'rgba(255,90,20,0)'); g.addColorStop(.6, 'rgba(255,140,40,.6)'); g.addColorStop(1, 'rgba(255,240,180,1)');
            c.fillStyle = g; c.beginPath(); c.moveTo(sx + dx, sy + dy); c.lineTo(sx + 4 * u, sy - 3 * u); c.lineTo(sx - 4 * u, sy + 3 * u); c.fill();
            blob(c, sx, sy, 17 * u, '255,150,50', .9); circ(c, sx, sy, 4.6 * u, '#5a3524'); blob(c, sx, sy, 8 * u, '255,244,200', .95);
          } else if (t >= 1 && t < 3.2) {   // impatto: lampo, anello, scintille, fumo
            const q = (t - 1) / 2.2, e = easeOut(clamp(q * 1.8));
            if (sea) { splashAt(c, x, y, q, 22 * u); return; }
            for (let i = 0; i < 5; i++) blob(c, x + (hash(k + i) - .5) * 22 * u, y - e * (8 + i * 6) * u, (8 + e * 14) * u, '74,62,56', .6 * (1 - q)); circ(c, x, y, 7 * u * Math.min(1, e * 3), `rgba(48,26,18,${.7 * (1 - q)})`);
            c.strokeStyle = `rgba(255,214,140,${.9 * (1 - e)})`; c.lineWidth = 3 * u * (1 - e); c.beginPath(); c.ellipse(x, y, 32 * u * e, 21 * u * e, 0, 0, TAU); c.stroke();
            blob(c, x, y, 30 * u, '255,170,60', 1 - clamp(q * 2.4)); blob(c, x, y, 15 * u, '255,250,220', 1 - clamp(q * 4));
            for (let i = 0; i < 9; i++) { const an = -Math.PI * (i + .5) / 9, r = e * (18 + hash(i + k) * 18) * u; dot(c, x + Math.cos(an) * r, y + Math.sin(an) * r + q * q * 40 * u, 1.9 * u, '#ffb347', 1 - q * 1.5); }
          }
        });
      });
    },
    terremoto: (R, G, card) => {   // la terra si apre: poche crepe grandi, polvere dagli edifici (Regni: solo attorno al centro)
      R.sfx('crumble'); R.sfx('crumble', {}, .8); R.shake(14, 2.6);
      const at = G.regni && card && card.at, sites = sitesK(G, ['cap', 'citta', 'acc', 'min', 'porto', 'camp']).filter(s => !at || Math.hypot(s.x - at[0], s.y - at[1]) <= DM.EVR.quakeR), from = at ? [at, at, at] : landPts(G, 7, 9); let L = null;
      return R.anim(3, (c, p, F) => {
        const u = 1 / F.Z, a = p > .84 ? (1 - p) / .16 : 1, w = Math.max(.14, 3.6 * u); L = L || spots(sites, F, 26, 22); F.screen(); shade(c, F, '70,42,22', .1 * a, .4 * a); F.world(); c.globalAlpha = a;
        from.forEach(([x, y], k) => { const an = at ? k / 3 * Math.PI + .4 : hash(k * 7 + 2) * Math.PI, q = easeOut(clamp(p * 1.9 - (at ? 0 : k * .06))), l = at ? DM.EVR.quakeR * .95 : 5.5; crack(c, G, x, y, an, l, q, w, k * 31 + 3); crack(c, G, x, y, an + Math.PI, l, q, w, k * 31 + 17); });
        c.globalAlpha = 1;
        if (at) for (let i = 0; i < 3; i++) { const q = (p * 1.6 + i / 3) % 1; c.strokeStyle = `rgba(255,232,190,${.75 * (1 - q) * a})`; c.lineWidth = 2.6 * u; c.beginPath(); c.arc(at[0], at[1], q * DM.EVR.quakeR, 0, TAU); c.stroke(); }
        L.forEach((s, k) => { for (let i = 0; i < 4; i++) { const q = (p * 2 + hash(i + k * 3)) % 1; blob(c, s.x + (hash(i * 5 + k) - .5) * 20 * u, s.y + (4 - q * 17) * u, (5 + q * 10) * u, '176,150,118', .75 * (1 - q) * a); } });
      });
    },
    gelo: (R, G, card) => {   // il ghiaccio si allarga dal fiume, con l'orlo che brilla
      R.sfx('potion');
      const at = card.river, river = scatter(G, 'F', .5, .05);
      return R.anim(3.2, (c, p, F) => {
        const r = easeOut(p) * 18, u = 1 / F.Z, a = fade(p, .15, .8); F.screen(); shade(c, F, '150,205,245', 0, .5 * a); F.world();
        river.forEach(([x, y]) => { const d = Math.hypot(x - at[0], y - at[1]) - r; if (d < .4 && d > -4) blob(c, x, y, Math.max(.7, 12 * u), '255,255,255', d > 0 ? .5 : .95 * (1 + d / 4)); });
        for (let i = 0; i < 60; i++) { const an = i / 60 * TAU + hash(i) * .1, x = at[0] + Math.cos(an) * r, y = at[1] + Math.sin(an) * r; if (DM.bAt(G, x, y) === 'F') { blob(c, x, y, 12 * u, '255,255,255', .9 * (1 - p)); emoji(c, '✨', x, y, 15 * u * (.6 + .4 * Math.sin(p * 30 + i)), 1 - p); } }
        for (let i = 0; i < 18; i++) { const an = hash(i) * TAU, d = easeOut(p) * (2 + hash(i + 3) * 9); turned(c, '❄', at[0] + Math.cos(an) * d, at[1] + Math.sin(an) * d + p * 1.4, (14 + hash(i + 6) * 14) * u, p * 3 + i, a); }
      });
    },
    // ---- carte dei biomi: attorno all'esercito (A = il punto) ----
    multa: (R, G, card) => coinsAway(R, card.at),
    multaPesci: (R, G, card) => { fishJump(R, card.at, 2.4); return coinsAway(R, card.at); },
    veleno: (R, G, card) => { const [x, y] = card.at; R.sfx('death', {}, .5); return R.anim(2.6, (c, p) => { const a = fade(p, .12, .8);
      for (let i = 0; i < 12; i++) { const q = (p * 1.3 + hash(i)) % 1; blob(c, x + (hash(i + 2) - .5) * 2.4, y + .4 - q * 1.5, .5 + q * .6, i % 2 ? '104,190,40' : '70,140,40', .5 * a * (1 - q)); }
      for (let i = 0; i < 14; i++) { const q = p * 1.5 - hash(i) * .5; if (q > 0 && q < 1) { const X = x + (hash(i + 1) - .5) * 2, Y = y + .3 - q * 2.1, r = .07 + hash(i + 2) * .1; circ(c, X, Y, r, `rgba(150,226,70,${.85 * (1 - q)})`); dot(c, X - r * .3, Y - r * .3, r * .3, '#fff', .9 * (1 - q)); } }
      turned(c, '🫐', x, y - 1.15, 1.35 * back(p / .2), Math.sin(p * 16) * .16, a); }); },
    slavina: (R, G, card) => slide(R, card.at, false),
    valanga: (R, G, card) => slide(R, card.at, true),
    neve: (R, G, card) => snow(R, card.at),
    freddo: (R, G, card) => { const [x, y] = card.at; snow(R, card.at); return R.anim(2.8, (c, p) => { const a = fade(p, .2, .8), g = back(p / .35); blob(c, x, y, 2.4, '150,215,255', .8 * a);   // cristalli di ghiaccio che crescono in cerchio
      c.globalAlpha = a; for (let i = 0; i < 11; i++) { const an = i / 11 * TAU + .2, L = (.55 + hash(i) * .5) * g, X = x + Math.cos(an) * .75, Y = y + Math.sin(an) * .75; c.save(); c.translate(X, Y); c.rotate(an); poly(c, [[0, -.15], [L, 0], [0, .15]], '#d9f3ff'); poly(c, [[0, 0], [L, 0], [0, .15]], '#86c8ee'); c.restore(); } c.globalAlpha = 1; }); },
    ossigeno: (R, G, card) => { const [x, y] = card.at; return R.anim(2.6, (c, p) => { const a = fade(p, .15, .8);   // l'aria se ne va: i cerchi si stringono, il fiato resta nell'aria
      blob(c, x, y, 3.2, '20,30,60', .5 * a); for (let i = 0; i < 4; i++) { const q = (p * 1.4 + i / 4) % 1, r = 2.7 * (1 - q) + .45; c.strokeStyle = `rgba(235,246,255,${a * q * .9})`; c.lineWidth = .09; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
      for (let i = 0; i < 9; i++) { const q = (p * 2 + i / 3) % 1, s = i % 3 - 1; blob(c, x + s * .6 + q * .9, y - .5 - q * 1.1, .16 + q * .4, '255,255,255', .8 * (1 - q) * a); } }); },
    tesoro: (R, G, card) => { const [x, y] = card.at; R.sfx('coins'); return R.anim(2.8, (c, p) => { const a = fade(p, .1, .86), o = back((p - .18) / .22), z = 1.7 * back(p / .16), Y = y - 1.25;   // il forziere si apre
      if (o > 0) { for (let i = 0; i < 9; i++) { const an = -Math.PI * (i + .5) / 9 + Math.sin(p * 5) * .05, r = 2.3 * o; c.fillStyle = `rgba(255,226,120,${.3 * a})`; c.beginPath(); c.moveTo(x, Y); c.lineTo(x + Math.cos(an - .1) * r, Y + Math.sin(an - .1) * r); c.lineTo(x + Math.cos(an + .1) * r, Y + Math.sin(an + .1) * r); c.fill(); } blob(c, x, Y, 1.7, '255,214,90', .8 * a); fountain(c, x, Y, clamp((p - .2) / .8), 1.25, 1, 12, a); }
      c.save(); c.globalAlpha = a; c.translate(x, Y); c.scale(z, z); const k = Math.max(0, o) * .2;
      c.fillStyle = '#3d2412'; c.fillRect(-.38, -.1 - k, .76, .14 + k); if (o > 0) for (let i = 0; i < 6; i++) circ(c, -.27 + i * .11, .01 - (i % 2) * .04, .075, '#f2c230');
      c.fillStyle = '#8f5427'; c.fillRect(-.42, .02, .84, .34); c.fillStyle = '#a9662f'; P(c, () => { c.moveTo(-.42, -.06 - k); c.lineTo(-.42, -.14 - k); c.quadraticCurveTo(0, -.36 - k * .6, .42, -.14 - k); c.lineTo(.42, -.06 - k); c.closePath(); }); c.fill();
      ['-.3', '.2'].forEach(q => { c.fillStyle = '#e2b13c'; c.fillRect(+q, .02, .1, .34); c.fillRect(+q, -.22 - k * .9, .1, .16); }); c.fillStyle = '#e2b13c'; c.fillRect(-.42, .02, .84, .05); circ(c, 0, .12, .07, '#c48d1d'); circ(c, 0, .12, .03, '#3d2412'); c.restore(); }); },
    sentiero: (R, G, card) => { const [x, y] = card.at, at = q => [x + 3.1 * q + Math.sin(q * 6) * .35, y - 2 * q - Math.sin(q * 3.1) * .8]; return R.anim(2.6, (c, p) => { const a = fade(p, .08, .85), e = clamp(p * 1.7);   // orme dorate una dopo l'altra, fino alla bandierina
      for (let i = 0; i < 12; i++) { const q = (i + 1) / 13; if (q > e) break; const [X, Y] = at(q), [X2, Y2] = at(q + .02), an = Math.atan2(Y2 - Y, X2 - X), s = i % 2 ? .14 : -.14; blob(c, X, Y, .34, '255,214,90', .8 * a); c.save(); c.globalAlpha = a; c.translate(X - Math.sin(an) * s, Y + Math.cos(an) * s); c.rotate(an); oval(c, 0, 0, .16, .085, 0, '#fff2bd'); c.restore(); }
      if (e > .92) { const [X, Y] = at(1), b = back((e - .92) / .08 * .5 + (p > .59 ? .5 : 0)); c.save(); c.globalAlpha = a; c.translate(X, Y); c.scale(b, b); line(c, [[0, 0], [0, -1.1]], '#6b4526', .09); poly(c, [[.03, -1.1], [.75, -.88 + Math.sin(p * 20) * .04], [.03, -.62]], '#e2452f'); c.restore(); }
      emoji(c, '🧭', x, y - 1.15, 1.15 * back(p / .18), a); }); },
    frana: (R, G, card) => { const [x, y] = card.at; R.sfx('crumble'); R.sfx('crumble', {}, .5); R.shake(9, 1.6); return R.anim(2.6, (c, p) => { const a = p > .82 ? (1 - p) / .18 : 1;   // massi che rotolano e si fermano davanti all'esercito
      for (let i = 0; i < 16; i++) { const q = clamp(p * 1.9 - hash(i) * .55); if (q <= 0) continue; const X1 = x + (hash(i + 3) - .5) * 3, Y1 = y + .2 + hash(i + 5) * 1.1, X = lerp(X1 - 3.2, X1, q), Y = lerp(Y1 - 4, Y1, q * q) - Math.abs(Math.sin(q * 9)) * .35 * (1 - q), r = .22 + hash(i + 7) * .3;
        if (q < 1) blob(c, X - .3, Y - .4, r * 2.2, '170,150,125', .5); c.save(); c.globalAlpha = a; c.translate(X, Y); c.rotate(q * 8 + i); const V = [0, 1, 2, 3, 4, 5, 6].map(j => { const an = j / 7 * TAU, k = r * (.8 + hash(i * 3 + j) * .35); return [Math.cos(an) * k, Math.sin(an) * k]; }); poly(c, V, '#6d5d4f'); poly(c, V.map(([m, n]) => [m * .72 - r * .12, n * .72 - r * .14]), '#93806d'); c.restore(); }
      for (let i = 0; i < 12; i++) { const q = clamp(p * 1.4 - .25 - hash(i + 20) * .3); if (q > 0) blob(c, x + (hash(i + 21) - .5) * 3.6, y + .8 - q * 1.2, .5 + q * .9, '190,170,142', .7 * (1 - q)); } }); },
    affonda: (R, G, card) => { const [x, y] = card.at; R.sfx('death', {}, .9); return R.anim(2.6, (c, p) => { const q = clamp(p * 1.35);   // la nave si inclina e va giù
      c.save(); c.beginPath(); c.rect(x - 3, y - 4, 6, 4.35); c.clip(); turned(c, '⛵', x + Math.sin(p * 14) * .05, y - .45 + q * q * 2.1, 1.8, q * .75, 1); c.restore();
      for (let i = 0; i < 3; i++) { const t = (p * 1.6 + i / 3) % 1; c.strokeStyle = `rgba(255,255,255,${.8 * (1 - t) * fade(p, .1, .85)})`; c.lineWidth = .08; c.beginPath(); c.ellipse(x, y + .35, .6 + t * 1.5, .2 + t * .5, 0, 0, TAU); c.stroke(); }
      for (let i = 0; i < 12; i++) { const t = (p * 2 + hash(i)) % 1; if (p > .3) { c.strokeStyle = `rgba(235,248,255,${.9 * (1 - t) * (1 - clamp(p * 5 - 4))})`; c.lineWidth = .04; c.beginPath(); c.arc(x + (hash(i + 2) - .5) * 1.4, y + .3 - t * .7, .07 + hash(i + 4) * .09, 0, TAU); c.stroke(); } }
      splashAt(c, x, y + .3, clamp((p - .5) / .5), .9); }); },
    caduta: (R, G, card) => { const [x, y] = card.at; R.sfx('death', {}, .6); return R.anim(2.6, (c, p) => { splashAt(c, x, y, clamp(p / .5), 1.1); splashAt(c, x + 1, y + .5, clamp((p - .22) / .5), .8); splashAt(c, x - .9, y + .4, clamp((p - .42) / .55), .9); }); },
    pesca: (R, G, card) => { R.sfx('coins', {}, 1); return fishJump(R, card.at, 2.8); },
    corrente: (R, G, card) => { const [x, y] = card.at; return R.anim(2.6, (c, p) => { const a = fade(p, .15, .82); blob(c, x, y, 2.5, '20,70,140', .75 * a);   // un mulinello
      for (let k = 0; k < 4; k++) { for (let j = 0; j < 14; j++) { const q = j / 14, q2 = (j + 1) / 14, an = z => k / 4 * TAU + p * 9 + z * 4.2, r = z => 2.3 * (1 - z * .86); line(c, [[x + Math.cos(an(q)) * r(q), y + Math.sin(an(q)) * r(q) * .82], [x + Math.cos(an(q2)) * r(q2), y + Math.sin(an(q2)) * r(q2) * .82]], `rgba(235,249,255,${a * (.15 + q * .75)})`, .16 - q * .06); } }
      for (let i = 0; i < 12; i++) { const q = (p * 1.2 + hash(i)) % 1, an = hash(i + 3) * TAU + p * 9 + q * 4, r = 2.4 * (1 - q * .85); dot(c, x + Math.cos(an) * r, y + Math.sin(an) * r * .82, .06, '#fff', a * .9); } }); },
    coccodrilli: (R, G, card) => { const [x, y] = card.at; R.sfx('death', {}, .8); return R.anim(2.6, (c, p) => { const a = fade(p, .1, .86), q = back(p / .22), o = p < .25 ? .55 : .5 * Math.abs(Math.cos((p - .25) * 11)), X = x + .95, Y = y + 1.1 - q * .75;   // la bocca si apre e si chiude
      c.save(); c.globalAlpha = a; c.translate(X, Y); c.scale(1.9, 1.9);
      c.save(); c.rotate(-o * .3); poly(c, [[.1, .02], [-.95, .03], [-1, .1], [-.6, .17], [.12, .24]], '#3d7a35'); for (let i = 0; i < 7; i++) poly(c, [[-.92 + i * .13, .04], [-.86 + i * .13, -.05], [-.8 + i * .13, .04]], '#fffbe8'); c.restore();
      c.save(); c.rotate(o * .75); poly(c, [[.14, .02], [-.95, 0], [-1.02, -.08], [-.9, -.14], [-.5, -.13], [-.12, -.28], [.14, -.24]], '#4f9a42'); for (let i = 0; i < 7; i++) poly(c, [[-.92 + i * .13, 0], [-.86 + i * .13, .09], [-.8 + i * .13, 0]], '#fffbe8'); circ(c, -.95, -.13, .035, '#2f5f29'); circ(c, -.08, -.27, .09, '#4f9a42'); circ(c, -.09, -.28, .055, '#f3e04f'); oval(c, -.09, -.28, .017, .05, 0, '#1a1a1a'); c.restore();
      oval(c, .32, .02, .34, .25, 0, '#458a3a'); for (let i = 0; i < 4; i++) poly(c, [[.1 + i * .13, -.2 + i * .02], [.17 + i * .13, -.32 + i * .03], [.24 + i * .13, -.18 + i * .03]], '#2f6b2a'); c.restore();
      for (let i = 0; i < 3; i++) { const t = (p * 1.8 + i / 3) % 1; c.strokeStyle = `rgba(255,255,255,${.8 * (1 - t) * a})`; c.lineWidth = .07; c.beginPath(); c.ellipse(X + .5, y + .95, .7 + t * 1.2, .16 + t * .35, 0, 0, TAU); c.stroke(); } splashAt(c, X, y + .8, clamp(p / .35), .9); }); },
    vista: (R, G, card) => { const [x, y] = card.at; R.sfx('potion'); return R.anim(2.6, (c, p) => { const a = fade(p, .14, .84), an = -.5 + Math.sin(p * 5) * .9;   // lo sguardo spazza l'orizzonte
      [0, Math.PI].forEach(k => { const g = c.createRadialGradient(x, y, .3, x, y, 5); g.addColorStop(0, `rgba(255,240,150,${.75 * a})`); g.addColorStop(1, 'rgba(255,240,150,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 5, an + k - .27, an + k + .27); c.fill(); });
      c.strokeStyle = `rgba(255,236,140,${.8 * a})`; c.lineWidth = .08; c.setLineDash([.3, .25]); c.lineDashOffset = -p * 2; c.beginPath(); c.arc(x, y, 1.6 + 2.4 * easeOut(p), 0, TAU); c.stroke(); c.setLineDash([]);
      turned(c, '🔭', x, y - 1.2, 1.5 * back(p / .18), Math.sin(p * 5) * .2, a); }); },
    rifugio: (R, G, card) => { const [x, y] = card.at; return R.anim(2.6, (c, p) => { const a = fade(p, .1, .84), z = 1.9 * back(p / .2), Y = y - 1.35; blob(c, x, Y + .3, 1.9, '255,200,100', .7 * a);
      for (let i = 0; i < 6; i++) { const q = (p * 1.3 + i / 6) % 1; blob(c, x + .38 + Math.sin(q * 5 + i) * .15 + q * .4, Y - .8 - q * 1.3, .14 + q * .32, '236,240,246', .8 * (1 - q) * a); } emoji(c, '🏠', x, Y, z, a);
      for (let i = 0; i < 3; i++) { const q = p * 1.7 - .25 - i * .3; if (q > 0 && q < 1) emoji(c, '💤', x - .85 - q * .5, Y - .3 - q * 1.3, .4 + q * .35, Math.sin(q * Math.PI)); } }); },
    yeti: (R, G, card) => { const [x, y] = card.at; R.sfx('elephant', {}, 1.35); return R.anim(3, (c, p) => { const a = p > .88 ? (1 - p) / .12 : 1;   // prima le orme, poi spunta lui
      for (let i = 0; i < 7; i++) { const q = p * 2.6 - i * .16; if (q > 0) { c.save(); c.globalAlpha = Math.min(1, q * 4) * a * .85; c.translate(x - 3.2 + i * .62, y + .5 + (i % 2 ? .24 : -.24)); c.rotate(Math.PI / 2); c.scale(.62, .62); oval(c, 0, .08, .2, .32, 0, '#5f86a3'); [-.18, -.06, .06, .18].forEach((k, j) => circ(c, k, -.32 - (j % 3 ? .05 : 0), .07, '#5f86a3')); c.restore(); } }
      const b = back((p - .42) / .16); if (b > 0) { const j = p > .55 && p < .85 ? Math.sin(p * 90) * .045 : 0; blob(c, x + 1.7, y + .3, 1.7, '255,255,255', .85 * a); emoji(c, 'yeti', x + 1.7 + j, y - .75, 2.5 * b, a); for (let i = 0; i < 3; i++) { const q = (p - .58 - i * .07) / .22; if (q > 0 && q < 1) { c.strokeStyle = `rgba(255,255,255,${.95 * (1 - q)})`; c.lineWidth = .11; c.beginPath(); c.arc(x + 1.7, y - 1.2, .9 + q * 1.7, -2.6, -.55); c.stroke(); } } } }); }
  };
  // ---- animazioni delle carte del Damamondo di oggi ----
  Object.assign(S, {
    caldo: (R, G) => { const L = landPts(G, 20, 5); return R.anim(3, (c, p, F) => {   // il sole in un angolo e l'aria che trema sulla terra
      const a = fade(p, .18, .84), x = F.w * .14, y = 118; F.screen();
      const g = c.createRadialGradient(x, y, 10, x, y, Math.hypot(F.w, F.h) * .95); g.addColorStop(0, `rgba(255,222,110,${.95 * a})`); g.addColorStop(.18, `rgba(255,170,50,${.5 * a})`); g.addColorStop(.55, `rgba(255,120,30,${.2 * a})`); g.addColorStop(1, `rgba(230,70,10,${.3 * a})`); c.fillStyle = g; c.fillRect(0, 0, F.w, F.h);
      for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + p * .8, r0 = 40, r = 62 + (i % 2) * 14 + 5 * Math.sin(p * 14 + i); c.fillStyle = `rgba(255,214,80,${.95 * a})`; c.beginPath(); c.moveTo(x + Math.cos(an - .14) * r0, y + Math.sin(an - .14) * r0); c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); c.lineTo(x + Math.cos(an + .14) * r0, y + Math.sin(an + .14) * r0); c.fill(); }
      dot(c, x, y, 35, '#ffb726', a); dot(c, x, y, 29, '#ffd95a', a); dot(c, x - 9, y - 10, 10, '#fff1b0', .8 * a);
      F.world(); const u = 1 / F.Z; c.lineCap = 'round'; L.forEach(([X, Y], i) => { const q = (p * 1.5 + hash(i)) % 1; c.strokeStyle = `rgba(255,248,214,${.9 * Math.sin(q * Math.PI) * a})`; c.lineWidth = 2 * u; [-6, 0, 6].forEach(d => { c.beginPath(); for (let k = 0; k <= 8; k++) c.lineTo(X + (d + Math.sin(k * .95 + p * 12) * 2.2) * u, Y + (8 - k * 2.2 - q * 14) * u); c.stroke(); }); });
    }); },
    primavera: (R, G) => { R.sfx('berryGrow'); const f = sitesK(G, 'colt'); if (f.length) pops(R, f, { fig: '🫐', size: 26, dur: 3 }); return R.anim(3, (c, p, F) => {
      F.screen(); const a = fade(p, .12, .86), t = p * 3; shade(c, F, '255,214,232', 0, .42 * a); c.globalAlpha = a;
      for (let i = 0; i < 80; i++) { const r = 4 + hash(i + 3) * 7, y = (hash(i) * 1.2 + t * (.13 + r * .013)) % 1.2 * (F.h + 40) - 30, x = (hash(i + 9) * (F.w + 60) + t * 40 + Math.sin(t * 2 + i) * 24) % (F.w + 60) - 30; leaf(c, x, y, r, t * 1.6 + i, Math.sin(t * 3 + i * 2), ['#ffb3cf', '#ff8fb8', '#ffd6e5', '#ffc2da'][i % 4]); }
      for (let i = 0; i < 9; i++) turned(c, '🌸', hash(i + 80) * F.w + Math.sin(t * 1.4 + i) * 20, ((hash(i + 90) + p * .55) % 1.1) * F.h, 24 + hash(i) * 12, t + i, 1);
      c.globalAlpha = 1; }); },
    sabbia: R => R.anim(3, (c, p, F) => {   // una muraglia di sabbia attraversa lo schermo
      F.screen(); const a = fade(p, .12, .88), t = p * 3, off = -F.w * 1.15 * (1 - easeOut(clamp(p * 2.4))) + F.w * 1.3 * Math.pow(clamp((p - .7) / .3), 2); shade(c, F, '196,140,70', .16 * a, .42 * a);
      for (let i = 0; i < 46; i++) { const q = i % 3, r = 70 + hash(i + 6) * 90, x = (hash(i) * 1.3 + t * (.1 + q * .09)) % 1.3 * F.w - F.w * .15 + off, y = hash(i + 2) * F.h + Math.sin(t * 1.5 + i) * 12; blob(c, x, y, r, ['232,196,128', '206,160,92', '178,130,70'][q], .55 * a, .62); }
      c.lineCap = 'round'; for (let i = 0; i < 130; i++) { const v = 1.1 + hash(i + 5) * 1.3, x = ((hash(i + 11) + t * v * .55) % 1.2 - .1) * F.w, y = hash(i + 12) * F.h + Math.sin(t * 5 + i) * 8, L = 7 + v * 9; c.globalAlpha = a * (.4 + .5 * hash(i + 13)); c.strokeStyle = i % 3 ? '#f6dfae' : '#a8753a'; c.lineWidth = 1 + hash(i + 14) * 1.3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + L, y + 1.5); c.stroke(); } c.globalAlpha = 1; }),
    strade: (R, G, card) => {   // le strade diventano ruscelli (d'inverno, in Regni: neve)
      const snowy = /neve/.test(card && card.text || ''), roads = (G.roads || []).slice(0, 150); return R.anim(3, (c, p, F) => {
      const a = fade(p, .14, .86), t = p * 3, u = 1 / F.Z; F.world(); c.lineCap = 'round';
      [[snowy ? '#cfdfec' : '#1d6fb8', 8, .85], [snowy ? '#ffffff' : '#58b7ee', 5, .95]].forEach(([col, w, k]) => { c.strokeStyle = col; c.lineWidth = w * u * easeOut(clamp(p * 2.6)); c.globalAlpha = a * k; c.beginPath(); roads.forEach(r => { c.moveTo(r.x1, r.y1); c.lineTo(r.x2, r.y2); }); c.stroke(); });
      if (!snowy) { c.strokeStyle = '#eafaff'; c.lineWidth = 1.5 * u; c.globalAlpha = a; c.setLineDash([5 * u, 9 * u]); c.lineDashOffset = -t * 40 * u; c.beginPath(); roads.forEach(r => { c.moveTo(r.x1, r.y1); c.lineTo(r.x2, r.y2); }); c.stroke(); c.setLineDash([]); } c.globalAlpha = 1;
      F.screen(); if (snowy) { shade(c, F, '226,238,250', .06 * a, .4 * a); flakes(c, F, t, a); } else { shade(c, F, '20,48,84', .1 * a, .45 * a); clouds(c, F, t, a, '62,80,104', '160,178,198'); rain(c, F, t, a); } }); },
    fiera: (R, G) => pops(R, sitesK(G, ['cap', 'citta']), { fig: '🧪', size: 40, sfx: 'potion', over: (c, s, t, a, z, k) => { for (let i = 0; i < 6; i++) { const q = (t * 1.6 + hash(i + k * 5)) % 1; circ(c, s.x + (hash(i + k) - .5) * z * .7 + Math.sin(q * 7 + i) * z * .06, s.y - z * (1.05 + q * .75), z * (.05 + hash(i + 2) * .05), `rgba(${['196,110,240', '110,220,140', '255,180,70'][i % 3]},${a * (1 - q)})`); } } }),
    carovana: (R, G) => { R.sfx('coins'); let L = null; const caps = sitesK(G, 'cap'); return R.anim(3.2, (c, p, F) => { const u = 1 / F.Z, z = 34 * u, e = easeOut(clamp(p * 1.35)), a = fade(p, .08, .86); L = L || spots(caps, F, 40);   // tre cammelli in fila entrano nella Capitale
      L.forEach((s, k) => { const d = s.x > DM.W / 2 ? -1 : 1; for (let i = 2; i >= 0; i--) { const x = s.x - d * (lerp(118, 6, e) + i * 27) * u, y = s.y + (4 + Math.abs(Math.sin(p * 20 + i)) * -2.5) * u, b = a * clamp((118 - (Math.abs(x - s.x) / u - 50)) / 40); for (let j = 0; j < 3; j++) { const q = (p * 3 + j / 3) % 1; blob(c, x - d * (12 + q * 10) * u, y + (13 - q * 5) * u, (3 + q * 6) * u, '222,196,150', .6 * b * (1 - q) * (e < 1 ? 1 : 0)); }
        c.save(); c.translate(x, y); c.scale(d, 1); emoji(c, '🐫', 0, 0, z, b); c.restore(); } if (e > .9) emoji(c, ['💎', '💰'][k % 2], s.x, s.y - 30 * u, 22 * u * back((p - .68) / .12), a); }); }); },
    eruzione: (R, G, card) => {   // il vulcano: fontana di lava, lapilli, colonna di fumo
      const v = card.volc; R.shake(12, 2); R.sfx('erupt'); return R.anim(2.6, (c, p, F) => {
      const a = fade(p, .08, .8), t = p * 2.6; F.screen(); shade(c, F, '200,40,8', v ? .03 * a : .25 * a, .5 * a); if (!v) return; F.world(); const K = Math.max(1, 15 / F.Z), [x, y] = v;
      for (let i = 0; i < 26; i++) { const q = (t * .42 + i / 26) % 1; if (t * .42 < i / 26 - .4) continue; blob(c, x + (Math.sin(i * 2.4) * .5 * q + q * q * 1.6) * K, y - (.5 + q * 5) * K, (.45 + q * 1.5) * K, i % 3 ? '66,54,52' : '112,92,84', .8 * (1 - q) * a); }
      blob(c, x, y, 2.6 * K * (1 + .1 * Math.sin(t * 20)), '255,96,20', .95 * a); blob(c, x, y - .2 * K, 1.1 * K, '255,236,150', a);
      for (let i = 0; i < 46; i++) { const q = (t * .9 + hash(i)) % 1, vx = (hash(i + 3) - .5) * 4.4, vy = 5.2 + hash(i + 5) * 3.4, P1 = z => [x + vx * z * K, y - (vy * z - 7 * z * z) * K]; line(c, [P1(Math.max(0, q - .07)), P1(q)], ['#fff0b0', '#ffb52e', '#ff6a1a', '#d92f0c'][Math.min(3, Math.floor(q * 4.4))], (.2 - q * .11) * K * a); }
      F.screen(); for (let i = 0; i < 40; i++) dot(c, hash(i) * F.w + Math.sin(t * 2 + i) * 12, ((hash(i + 4) + t * .16) % 1) * F.h, 1 + hash(i + 6) * 1.8, i % 4 ? '#4a4240' : '#ff8a3c', .75 * a); }); },
    corsa: (R, G) => pops(R, sitesK(G, 'cap'), { fig: '💰', size: 44, sfx: 'coins', glow: '255,214,90', over: (c, s, t, a, z, k) => fountain(c, s.x, s.y - z * .95, t, z * .8, k, 9, a) }),
    vena: (R, G) => pops(R, sitesK(G, 'min'), { fig: '💎', size: 28, gap: 32, max: 26, sfx: 'mine', over: (c, s, t, a, z, k) => { for (let i = 0; i < 4; i++) { const q = (t * 2 + hash(i + k)) % 1, an = hash(i * 3 + k) * TAU; emoji(c, '✨', s.x + Math.cos(an) * z * .65, s.y - z * .62 + Math.sin(an) * z * .55, z * .42 * Math.sin(q * Math.PI), a); } } }),
    maremoto: (R, G) => {   // l'onda corre solo sul mare e schizza quando arriva a riva
      R.shake(10, 2.4); R.sfx('bombBoom', {}, .4); const buf = document.createElement('canvas'), coast = coastPts(G, 150);
      return R.anim(3.2, (c, p, F) => {
        F.screen(); const w = Math.ceil(F.w), h = Math.ceil(F.h), X = (-.1 + p * 1.35) * w, T = p * 3.2, b = buf.getContext('2d'), edge = y => X + Math.sin(y / 74 + T * 1.6) * 13 + Math.sin(y / 27 + T * 4) * 5 + Math.sin(y / h * Math.PI) * w * .06;
        if (buf.width !== w || buf.height !== h) { buf.width = w; buf.height = h; } b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, w, h);
        const W = Math.min(330, w * .6), g = b.createLinearGradient(X - W, 0, X + 20, 0); g.addColorStop(0, 'rgba(24,84,176,0)'); g.addColorStop(.55, 'rgba(24,92,190,.6)'); g.addColorStop(.86, 'rgba(66,164,232,.88)'); g.addColorStop(1, 'rgba(190,236,255,.98)'); b.fillStyle = g; b.beginPath(); b.moveTo(X - W, 0); for (let y = 0; y <= h + 8; y += 8) b.lineTo(edge(y), y); b.lineTo(X - W, h); b.fill();
        b.lineCap = 'round'; [[30, .7, 3], [64, .5, 2.4], [112, .34, 2]].forEach(([d, al, lw], k) => { b.strokeStyle = `rgba(235,250,255,${al})`; b.lineWidth = lw; b.setLineDash([26 + k * 9, 16 + k * 7]); b.lineDashOffset = T * 30 * (k % 2 ? 1 : -1); b.beginPath(); for (let y = 0; y <= h; y += 8) b.lineTo(edge(y) - d - Math.sin(y / 31 + k + T * 2) * 6, y); b.stroke(); }); b.setLineDash([]);
        for (let y = -6; y < h; y += 7) { const k = hash(y * 3.7), e = edge(y); blob(b, e - 2 - k * 9, y, 9 + k * 9, '255,255,255', .95); if (k > .55) blob(b, e + 5 + k * 9 + Math.sin(T * 14 + y) * 4, y, 3 + k * 3, '255,255,255', .9); }
        b.globalCompositeOperation = 'destination-out'; b.setTransform(F.Z, 0, 0, F.Z, F.ox, F.oy); b.drawImage(landLayer(G), 0, 0, DM.W, DM.H);
        shade(c, F, '10,40,90', 0, .4 * fade(p, .12, .85)); c.globalAlpha = fade(p, .06, .9); c.drawImage(buf, 0, 0); c.globalAlpha = 1;
        F.world(); const u = 1 / F.Z; coast.forEach(([x, y], i) => { const d = (edge(F.oy + y * F.Z) - F.ox - x * F.Z) / (w * .2); if (d <= 0 || d >= 1) return; for (let j = 0; j < 3; j++) { const v = (hash(i * 3 + j) - .5) * 16; blob(c, x + v * d * u, y - Math.sin(d * Math.PI) * (9 + hash(i + j) * 13) * u, (3.5 + 4 * d) * u, '255,255,255', 1 - d); } });
      });
    },
    epidemia: (R, G) => {   // una nebbiolina verde sale dalle città (Regni) o dagli eserciti
      R.sfx('death'); const list = G.regni ? sitesK(G, ['cap', 'citta']) : G.units.filter(z => z.g && !z.carried && DM.TROOPS[z.t] && DM.TROOPS[z.t].kind === 'land'); let L = null;
      return R.anim(2.8, (c, p, F) => { const a = fade(p, .15, .82), u = 1 / F.Z; F.screen(); shade(c, F, '52,92,20', .06 * a, .46 * a); F.world(); L = L || spots(list, F, 30, 20);
        L.forEach((s, k) => { for (let i = 0; i < 7; i++) { const q = (p * 1.5 + hash(i + k * 7)) % 1; blob(c, s.x + ((hash(i * 3 + k) - .5) * 26 + Math.sin(q * 5 + i) * 5) * u, s.y + (8 - q * 30) * u, (8 + q * 11) * u, i % 2 ? '122,186,40' : '84,140,34', .75 * (1 - q) * a); }
          for (let i = 0; i < 5; i++) { const q = (p * 2 + hash(i + k * 3)) % 1; dot(c, s.x + (hash(i * 5 + k) - .5) * 26 * u, s.y - q * 26 * u, (1.3 + hash(i + 2) * 1.3) * u, '#d6f58a', (1 - q) * a); } }); }); },
    aurora: R => R.anim(3.4, (c, p, F) => {   // tende di luce che ondeggiano nel cielo scuro
      F.screen(); const a = fade(p, .2, .84), t = p * 3.4; shade(c, F, '4,12,38', .42 * a, .66 * a);
      for (let i = 0; i < 40; i++) dot(c, hash(i) * F.w, hash(i + 1) * F.h, .6 + hash(i + 2), '#fff', a * (.3 + .5 * Math.abs(Math.sin(t * 2 + i))));
      ['#5dffb0', '#58e6ff', '#7dff8a'].forEach((k, b) => { const s = curtain(k, ['#8a5cff', '#6a6bff', '#ff6ad0'][b]), H0 = F.h * (.3 - b * .03); for (let x = -8; x < F.w + 8; x += 5) { const y = F.h * (.36 + b * .17) + Math.sin(x / 88 + t * .9 + b * 2) * 34 + Math.sin(x / 33 - t * 1.3 + b) * 9, n = .5 + .5 * Math.sin(x * .055 + t * 1.7 + b * 3) * Math.sin(x * .021 - t * .8 + b); c.globalAlpha = a * (.24 + .7 * n) * (b ? .75 : .95); const h = H0 * (.65 + .5 * n); c.drawImage(s, x, y - h, 6, h); } }); c.globalAlpha = 1; }),
    // 🧪 👑 Regni (js/eventi.js)
    nevicata: R => R.anim(3, (c, p, F) => { F.screen(); const a = fade(p, .15, .85), t = p * 3; shade(c, F, '222,235,248', .1 * a, .55 * a); clouds(c, F, t, a, '168,182,200', '235,241,248'); flakes(c, F, t, a, 1.5); }),
    raccolto: (R, G) => pops(R, sitesK(G, ['cap', 'citta']), { fig: (c, t) => { c.rotate(Math.sin(t * 9) * .09); wheat(c, 0); }, size: 44, glow: '255,226,130', sfx: 'berryGrow', screen: (c, F, p) => shade(c, F, '255,206,90', 0, .34 * fade(p, .15, .85)), over: (c, s, t, a, z, k) => { for (let i = 0; i < 5; i++) { const q = (t * 1.7 + hash(i + k * 3)) % 1; oval(c, s.x + ((hash(i + k) - .5) * 1.3 + q * .4) * z, s.y - (1.15 - q * 1.1) * z, z * .05, z * .028, q * 9, `rgba(240,190,60,${a * Math.sin(q * Math.PI)})`); } } }),
    mercanti: (R, G) => pops(R, sitesK(G, ['cap', 'citta']), { fig: '🛒', size: 42, sfx: 'coins', over: (c, s, t, a, z, k) => fountain(c, s.x, s.y - z * .95, t, z * .62, k, 5, a) }),
    profughi: (R, G, card) => {   // famiglie in cammino verso la città che le accoglie
      R.sfx('march'); const L = card.at ? [{ x: card.at[0], y: card.at[1] }] : spots(sitesK(G, ['cap', 'citta']), { Z: 10 }, 60, 6), C = ['#a8563a', '#4f7a6a', '#7a5c86', '#8c7a3c', '#49658c'];
      return R.anim(3, (c, p, F) => { const u = 1 / F.Z, a = fade(p, .08, .92); L.forEach(s => { blob(c, s.x, s.y, 46 * u, '255,226,150', .75 * a);
        for (let i = 0; i < 11; i++) { const an = Math.PI * (.08 + i / 11 * .84) + (i % 2 ? .12 : 0), q = clamp(p * 1.35 - hash(i + 2) * .3), d = lerp(120 + hash(i) * 40, 12, q), z = (i % 3 === 2 ? 17 : 25) * u, x = s.x + Math.cos(an) * d * u, y = s.y + Math.sin(an) * d * .8 * u; c.save(); c.globalAlpha = a * clamp(q * 6) * clamp((1 - q) * 7); c.translate(x, y - Math.abs(Math.sin(q * 26 + i)) * 2 * u); c.scale(Math.cos(an) > 0 ? -z : z, z); walker(c, C[i % 5], q * 26 + i); c.restore(); }
        const b = back((p - .62) / .14); if (b > 0) emoji(c, '🏠', s.x, s.y - 26 * u, 34 * u * b, a); }); }); },
    predicatore: (R, G, card) => pops(R, card.at ? [{ x: card.at[0], y: card.at[1], k: 'cap' }] : sitesK(G, ['cap', 'citta']), { fig: (c, t) => { c.translate(0, -Math.abs(Math.sin(t * 16)) * .04); DRAW['📢'](c); }, size: card.at ? 74 : 42, max: 8, sfx: 'capLost', glow: '255,214,190', screen: (c, F, p) => shade(c, F, '120,20,20', 0, .36 * fade(p, .15, .85)),   // la piazza si scalda
      under: (c, s, t, a, z) => { for (let i = 0; i < 4; i++) { const q = (t * 1.8 + i / 4) % 1; c.strokeStyle = `rgba(226,52,34,${.95 * (1 - q) * a})`; c.lineWidth = z * .07 * (1 - q * .5); [-.75, Math.PI + .75].forEach((k, j) => { c.beginPath(); c.arc(s.x, s.y - z * .75, z * (.5 + q * .95), k - .5, k + .5); c.stroke(); }); } } }),
    carestia: (R, G) => pops(R, sitesK(G, ['cap', 'citta']), { fig: (c, t) => wheat(c, clamp((t - .16) * 2.2)), size: 44, glow: '236,206,150', sfx: 'capLost', screen: (c, F, p) => { const a = fade(p, .15, .85); shade(c, F, '150,92,30', .08 * a, .55 * a); for (let i = 0; i < 26; i++) { const x = ((hash(i) + p * .5) % 1.2 - .1) * F.w; blob(c, x, hash(i + 3) * F.h, 10 + hash(i + 5) * 22, '214,176,112', .3 * a, .5); } }, over: (c, s, t, a, z, k) => { for (let i = 0; i < 4; i++) { const q = t * 1.5 - .45 - hash(i + k) * .3; if (q > 0 && q < 1) leaf(c, s.x + ((hash(i * 3 + k) - .5) * .9 + q * .3) * z, s.y - (.9 - q * .95) * z, z * .07, q * 8 + i, Math.cos(q * 12), `rgba(140,102,52,${a * (1 - q)})`); } } }),   // il grano appassisce
    crollo: (R, G) => pops(R, sitesK(G, 'cap'), { fig: (c, t, k) => {   // la moneta si spezza in due e cade
      const q = clamp((t - .34) / .5), j = t > .22 && t < .34 ? Math.sin(t * 160) * .03 : 0, Z = [[.02, -.52], [-.08, -.28], [.09, -.1], [-.07, .12], [.07, .3], [-.02, .52]];
      [-1, 1].forEach(s => { c.save(); c.globalAlpha *= 1 - q * q; c.translate(s * q * .42 + j, q * q * .85); c.rotate(s * q * 1.1); c.beginPath(); Z.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineTo(s * .7, .52); c.lineTo(s * .7, -.52); c.closePath(); c.clip(); circ(c, 0, 0, .48, '#9c6a08'); circ(c, 0, 0, .43, '#f4c430'); circ(c, 0, 0, .31, '#e0a81c'); circ(c, 0, 0, .27, '#f0bd2c'); circ(c, -.17, -.19, .07, 'rgba(255,255,255,.75)'); c.restore(); });
      if (t > .2) line(c, Z.slice(0, 2 + Math.floor(clamp((t - .2) / .12) * 4)), `rgba(90,44,4,${1 - q * 2 > 0 ? 1 - q * 2 : 0})`, .05); }, size: 46, sfx: 'capLost', glow: '255,226,190', screen: (c, F, p) => shade(c, F, '130,14,14', .06 * fade(p, .15, .85), .55 * fade(p, .15, .85)), over: (c, s, t, a, z, k) => { for (let i = 0; i < 7; i++) { const q = (t - .34 - hash(i + k) * .1) / .5; if (q > 0 && q < 1) coin(c, s.x + (hash(i * 3 + k) - .5) * 1.6 * q * z, s.y - z * (.62 + q * .5 - q * q * 1.7), z * .085, q * 12 + i, 1 - q); } } })
  });
  // la striscia di luce dell'aurora: verde in basso, viola in alto
  const CURT = {};
  function curtain(lo, hi) {
    if (CURT[lo]) return CURT[lo];
    const s = CURT[lo] = document.createElement('canvas'); s.width = 4; s.height = 128; const g = s.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128);
    q.addColorStop(0, hi + '00'); q.addColorStop(.35, hi + '66'); q.addColorStop(.72, lo + 'aa'); q.addColorStop(.94, lo + 'ff'); q.addColorStop(1, lo + '00'); g.fillStyle = q; g.fillRect(0, 0, 4, 128); return s;
  }
  // le monete volano via a ventaglio
  function coinsAway(R, [x, y]) { R.sfx('coins'); return R.anim(2.4, (c, p) => { blob(c, x, y, 1.7, '255,206,90', .6 * fade(p, .1, .5)); for (let i = 0; i < 14; i++) { const q = p * 1.45 - hash(i) * .45; if (q <= 0 || q >= 1) continue; const an = -Math.PI * (.08 + (i % 7 + hash(i + 3) * .8) / 7 * .84), d = 3.4 * easeOut(q); coin(c, x + Math.cos(an) * d, y + Math.sin(an) * d + q * q * 1.3, .24, q * 12 + i, q > .7 ? (1 - q) / .3 : 1); } }); }
  // i pesci saltano fuori dall'acqua ad arco
  function fishJump(R, [x, y], dur) {
    return R.anim(dur, (c, p) => { for (let i = 0; i < 6; i++) { const t = p * 1.75 - i * .15, d = i % 2 ? 1 : -1, x0 = x - d * (.6 + hash(i) * .7), y0 = y + .5 + hash(i + 4) * .7, W = 1.7 + hash(i + 2) * .7; if (t <= 0) continue; splashAt(c, x0, y0, t * 1.1, .42); splashAt(c, x0 + d * W, y0, (t - .85) * 1.4, .5); if (t < 1) { const h = 1.7 + hash(i + 6) * .7, X = x0 + d * W * t, Y = y0 - 4 * h * t * (1 - t), an = Math.atan2(-4 * h * (1 - 2 * t), W); c.save(); c.translate(X, Y); c.scale(-d, 1); c.rotate(-an); emoji(c, '🐟', 0, 0, 1.05, Math.min(1, t * 8, (1 - t) * 8)); c.restore(); } } });
  }
  // una nuvoletta sopra l'esercito, e la neve che scende e si posa
  function snow(R, [x, y]) {
    return R.anim(2.8, (c, p) => { const a = fade(p, .15, .82); blob(c, x, y + .35, 1.9, '255,255,255', .8 * a * clamp(p * 2), .6); cloud(c, x + Math.sin(p * 4) * .12, y - 1.75, 3.2, '150,168,190', a, 3); cloud(c, x + Math.sin(p * 4) * .12, y - 1.98, 2.7, '244,249,255', a, 9);
      for (let i = 0; i < 44; i++) { const q = (p * 1.7 + hash(i)) % 1; if (p * 1.7 + hash(i) < .35) continue; dot(c, x + (hash(i + 5) - .5) * 2.9 + Math.sin(q * 6 + i) * .13, y - 1.7 + q * 2.4, .045 + hash(i + 7) * .065, '#fff', a * Math.min(1, (1 - q) * 4)); } });
  }
  // la neve scende dalla montagna: un fronte di sbuffi che passa sopra l'esercito (big = valanga)
  function slide(R, [x, y], big) {
    R.sfx('crumble'); if (big) R.sfx('crumble', {}, .5); R.shake(big ? 13 : 8, big ? 2 : 1.4);
    const n = big ? 58 : 36, w = big ? 5.4 : 3.6;
    return R.anim(2.8, (c, p) => { const a = p > .78 ? (1 - p) / .22 : 1, f = lerp(-5.5, 2.4, easeOut(clamp(p * 1.35)));
      for (let i = 0; i < n; i++) { const b = hash(i + 2) * (big ? 5 : 3.4), k = (hash(i + 4) - .5) * w, d = Math.max(-6.5, f - b), X = x + d * .72 + k * .7, Y = y + d * .7 - k * .7, r = (big ? .75 : .5) * (.7 + hash(i + 6) * .8) * (1 + .12 * Math.sin(p * 30 + i)); blob(c, X + .12, Y + .2, r * 1.1, '128,156,190', .5 * a); blob(c, X, Y - Math.abs(Math.sin(p * 13 + i)) * .3, r, '255,255,255', .98 * a); }
      for (let i = 0; i < (big ? 22 : 12); i++) { const k = (hash(i + 14) - .5) * w, d = f + .3 + hash(i + 15) * .9, X = x + d * .72 + k * .7, Y = y + d * .7 - k * .7 - Math.abs(Math.sin(p * 17 + i)) * .7, r = .09 + hash(i + 16) * .13; if (i % 4) dot(c, X, Y, r, '#fff', a); else { c.save(); c.globalAlpha = a; c.translate(X, Y); c.rotate(p * 20 + i); poly(c, [[-r, -r * .6], [r * .8, -r], [r, r * .7], [-r * .7, r]], '#77695c'); c.restore(); } } });
  }

  // Animazione della carta: la telecamera va sull'evento (o mostra tutta la mappa), poi torna dov'era
  const ZOOM = { eruzione: 17, profughi: 17, predicatore: 22 };   // eventi che succedono in un posto solo: si guarda lì
  DM.cardFx = function (G, card) {
    const name = DM.cardFxName(card), fn = S[name];
    if (!fn || !DM.FX || !DM.FX.on) return Promise.resolve();
    const global = GLOBAL.includes(name), V = G.map.volc || [], E = G.map.erupt || [];
    if (name === 'gelo') card.river = DM.someRiver(G);
    if (name === 'eruzione') card.volc = V[E.length ? E[E.length - 1].v : 0];
    const at = name === 'eruzione' ? card.volc : card.at, cam = DM.camera && DM.camera.save();
    if (DM.camera) { if (ZOOM[name] && at) DM.camera.at(at[0], at[1], ZOOM[name]); else if (global) DM.camera.all(); else if (name === 'gelo' && card.river) DM.camera.at(card.river[0], card.river[1], 14); else if (card.at) DM.camera.at(card.at[0], card.at[1], 30); }
    playing = name;
    return DM.FX.play(async R => { await fn(R, G, card); }, () => { playing = ''; if (DM.camera && cam) DM.camera.restore(cam); if (DM.redraw) DM.redraw(); });
  };
  // un punto di fiume o lago (il più vicino al centro della mappa)
  DM.someRiver = function (G) {
    let best = null, bd = Infinity;
    for (let y = 2; y < DM.H - 2; y += .5) for (let x = 2; x < DM.W - 2; x += .5) if (DM.bAt(G, x, y) === 'F') { const d = Math.hypot(x - DM.W / 2, y - DM.H / 2); if (d < bd) { bd = d; best = [x, y]; } }
    return best || [DM.W / 2, DM.H / 2];
  };

  // strati a 1 mm per cella (600 × 420), tenuti in memoria finché la mappa non cambia
  function layer(G, key, paint) {
    const m = G.map, cache = m._fx || (Object.defineProperty(m, '_fx', { value: {}, enumerable: false }), m._fx);
    if (cache[key] && cache[key].v === m.version) return cache[key].c;
    const w = DM.W * DM.MR, h = DM.H * DM.MR, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h);
    paint(img.data, m.cells, w, h);
    g.putImageData(img, 0, 0);
    cache[key] = { v: m.version, c };
    return c;
  }
  // la terra (e i laghi): serve all'onda del maremoto, che passa solo sul mare
  const landLayer = G => layer(G, 'land', (d, cells) => { const S2 = DM.BIOMES.indexOf('S'); for (let i = 0; i < cells.length; i++) if (cells[i] !== S2) d[i * 4 + 3] = 255; });
  // ---------- il tempo che resta sulla mappa finché dura la carta ----------
  // Due parti: il TERRENO cambia davvero (colori o biomi, sotto truppe ed edifici, coi bordi morbidi di sempre) e sopra
  // resta solo quello che si muove, leggero. Le regole non passano di qui: guardano sempre G.map.
  const weatherOn = (G, k) => !!(G && DM.eventsOn && DM.eventsOn(G) && DM.eventOn && DM.eventOn(G, k));
  const mix = (a, b, q) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), q)).toString(16).padStart(2, '0')).join('');
  const PAINT = {
    tempesta: () => ({ S: '#33607f' }), sabbia: () => ({ D: '#cb9a56' }), aurora: () => ({ T: '#b3c3f1', H: '#d3f8ea' }),
    nevicata: () => Object.fromEntries(['P', 'G', 'L', 'M', 'T', 'D'].map(k => [k, mix(DM.BIOME_COLOR[k], '#ffffff', k === 'D' ? .3 : .45)])), gelo: () => ({}), caldo: () => ({})
  };
  // la mappa da disegnare (js/render.js): col gelo i fiumi sono Banchisa, col caldo la Banchisa è mare, col mare in tempesta il mare è scuro…
  const WX = { map: null, key: '', out: null };
  DM.weatherMap = function (G) {
    const m = G.map, ks = Object.keys(PAINT).filter(k => weatherOn(G, k));
    if (!ks.length) { WX.map = WX.out = null; WX.key = ''; return m; }
    const key = m.version + '~' + ks.join();
    if (WX.map === m && WX.key === key) return WX.out;
    const o = Object.create(m), I = DM.BIOMES.indexOf('I'), F = DM.BIOMES.indexOf('F'), S2 = DM.BIOMES.indexOf('S'), gelo = ks.includes('gelo'), caldo = ks.includes('caldo');
    o.version = key; o.wx = key; o.pal = Object.assign({}, ...ks.map(k => PAINT[k]()));
    if (gelo || caldo) o.cells = m.cells.map(v => gelo && v === F ? I : caldo && v === I ? S2 : v);
    WX.map = m; WX.key = key; return (WX.out = o);
  };
  // punti sparsi dentro un bioma (sempre gli stessi finché la mappa non cambia)
  function scatter(G, b, step, room) {
    const m = G.map, C = m._pts || (Object.defineProperty(m, '_pts', { value: {}, enumerable: false }), m._pts), key = b + step;
    if (C[key] && C[key].v === m.version) return C[key].L;
    const L = [], at = (x, y) => DM.mapAt(m, x, y);
    for (let j = 0; j * step < DM.H; j++) for (let i = 0; i * step < DM.W; i++) {
      const n = i * 57 + j * 131, x = (i + .5 + (hash(n) - .5) * .8) * step, y = (j + .5 + (hash(n + 1) - .5) * .8) * step;
      if (at(x, y) === b && at(x + room, y) === b && at(x - room, y) === b && at(x, y + room) === b && at(x, y - room) === b) L.push([x, y, hash(n + 2), hash(n + 3)]);
    }
    C[key] = { v: m.version, L }; return L;
  }
  // i segni sul terreno, sotto truppe ed edifici: lastre di ghiaccio alla deriva, crepe nel ghiaccio, dune
  DM.groundWeather = function (c, G, px) {
    c.save(); c.lineCap = 'round';
    if (weatherOn(G, 'caldo') ) scatter(G, 'I', .8, .3).forEach(([x, y, a, b]) => {
      if (a > .46) return; const r = .12 + b * .2, V = [0, 1, 2, 3, 4, 5].map(i => { const an = i / 6 * TAU + b * 5, k = r * (.75 + hash(a * 99 + i) * .45); return [x + Math.cos(an) * k, y + Math.sin(an) * k * .72]; });
      poly(c, V.map(([m, n]) => [m + .03, n + .07]), '#2f6ea6'); poly(c, V.map(([m, n]) => [m, n + .035]), '#a9d3e6'); poly(c, V, '#f6fcff');
    });
    if (weatherOn(G, 'gelo')) scatter(G, 'F', .9, .12).forEach(([x, y, a, b]) => {
      if (a < .45) { const an = b * TAU, L = .22 + a * .5; line(c, [[x, y], [x + Math.cos(an) * L, y + Math.sin(an) * L]], 'rgba(112,172,200,.75)', Math.max(.025, .8 * px)); line(c, [[x, y], [x + Math.cos(an + 2.3) * L * .7, y + Math.sin(an + 2.3) * L * .7]], 'rgba(112,172,200,.6)', Math.max(.02, .7 * px)); }
      else if (a > .72) line(c, [[x - .16, y + .1], [x + .16, y - .1]], 'rgba(255,255,255,.95)', Math.max(.04, 1.2 * px));
    });
    if (weatherOn(G, 'sabbia')) { c.strokeStyle = 'rgba(122,78,30,.45)'; c.lineWidth = Math.max(.035, px); scatter(G, 'D', .75, .3).forEach(([x, y, a]) => { const w = .22 + a * .2; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .4, y - .13, x, y); c.quadraticCurveTo(x + w * .4, y + .1, x + w, y - .02); c.stroke(); }); }
    if (weatherOn(G, 'tempesta') && !(DM.FX && DM.FX.on)) scatter(G, 'S', 2.2, .5).forEach(([x, y, a]) => wave(c, x, y, Math.max(.45, 9 * px) * (.8 + a * .4), 1, .9));   // animazioni spente: onde ferme
    c.restore();
  };
  // le strade allagate (o innevate), disegnate con le strade
  DM.roadWeather = function (c, G, P1) {
    if (!weatherOn(G, 'strade')) return;
    const snowy = !!(G.regni && DM.regniDate && DM.regniDate(G).se === 'inv');
    c.lineCap = 'round'; [[snowy ? '#c9dbe9' : '#1f6db3', .4], [snowy ? '#ffffff' : '#5db9ee', .27]].forEach(([col, w]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); P1.forEach(([x1, y1, x2, y2]) => { c.moveTo(x1, y1); c.lineTo(x2, y2); }); c.stroke(); });
  };
  // un'onda col ricciolo e la schiuma: s = grandezza, k = quanto è alta (0-1)
  function wave(c, x, y, s, k, a) {
    c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); c.scale(s, s * (.35 + .65 * k));
    c.beginPath(); c.moveTo(-1.15, .3); c.bezierCurveTo(-.65, .25, -.45, -.55, .15, -.62); c.bezierCurveTo(.55, -.66, .78, -.32, .5, -.08); c.bezierCurveTo(.52, -.3, .3, -.36, .16, -.22); c.bezierCurveTo(-.02, -.02, .2, .28, 1.15, .3); c.closePath(); c.fillStyle = '#4f8cb4'; c.fill();
    c.strokeStyle = '#f4fbff'; c.lineWidth = .17; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.62, -.02); c.bezierCurveTo(-.4, -.45, -.15, -.6, .15, -.62); c.bezierCurveTo(.55, -.66, .78, -.32, .5, -.08); c.stroke();
    c.strokeStyle = 'rgba(200,228,244,.8)'; c.lineWidth = .08; c.beginPath(); c.moveTo(-.55, .22); c.quadraticCurveTo(-.2, -.1, 0, -.25); c.stroke(); c.restore();
  }
  // una maschera morbida: dove c'è uno di quei biomi (e un pochino fuori); con il riquadro che la contiene
  function softMask(G, bs, r) {
    const m = G.map, C = m._msk || (Object.defineProperty(m, '_msk', { value: {}, enumerable: false }), m._msk);
    if (C[bs] && C[bs].v === m.version) return C[bs];
    const w = DM.W * DM.MR, h = DM.H * DM.MR, N = w * h, T = DM.BIOMES.split('').map(b => bs.includes(b)); let A = new Float32Array(N), B = new Float32Array(N), x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let i = 0; i < N; i++) if (T[m.cells[i]]) { A[i] = 1; const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    for (let k = 0; k < 2; k++) {   // sfuma: prima in orizzontale, poi in verticale
      for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += A[y * w + x + r]; if (x - r - 1 >= 0) s -= A[y * w + x - r - 1]; if (x >= 0) B[y * w + x] = s / (2 * r + 1); } }
      for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += B[(y + r) * w + x]; if (y - r - 1 >= 0) s -= B[(y - r - 1) * w + x]; if (y >= 0) A[y * w + x] = s / (2 * r + 1); } }
    }
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let i = 0; i < N; i++) im.data[i * 4 + 3] = Math.min(255, A[i] * 340);
    g.putImageData(im, 0, 0);
    return (C[bs] = { v: m.version, c, box: x1 >= x0 ? [x0 / DM.MR - .6, y0 / DM.MR - .6, x1 / DM.MR + .6, y1 / DM.MR + .6] : null });
  }
  // disegna qualcosa solo sopra certi biomi (su un foglio a metà risoluzione: sono cose morbide, e il telefono fatica meno)
  let sheet = null;
  function onBiomes(c, F, G, bs, r, a, draw) {
    const M = softMask(G, bs, r), V = view(F); if (!M.box) return;
    const B = [Math.max(M.box[0], V[0]), Math.max(M.box[1], V[1]), Math.min(M.box[2], V[2]), Math.min(M.box[3], V[3])]; if (B[0] >= B[2] || B[1] >= B[3]) return;
    const q = .5, w = Math.ceil(F.w * q), h = Math.ceil(F.h * q); sheet = sheet || document.createElement('canvas'); if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; }
    const X = Math.max(0, Math.floor(q * (B[0] * F.Z + F.ox))), Y = Math.max(0, Math.floor(q * (B[1] * F.Z + F.oy))), nx = Math.min(w, Math.ceil(q * (B[2] * F.Z + F.ox))) - X, ny = Math.min(h, Math.ceil(q * (B[3] * F.Z + F.oy))) - Y; if (nx < 1 || ny < 1) return;
    const g = sheet.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(X, Y, nx, ny);
    g.save(); g.beginPath(); g.rect(X, Y, nx, ny); g.clip(); g.setTransform(q * F.Z, 0, 0, q * F.Z, q * F.ox, q * F.oy); draw(g, B); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true; g.drawImage(M.c, 0, 0, DM.W, DM.H); g.restore();
    F.screen(); c.save(); c.globalAlpha = a; c.drawImage(sheet, X, Y, nx, ny, X / q, Y / q, nx / q, ny / q); c.restore(); F.world();
  }
  // il pezzo di mappa che si vede (in cm), e un giro sulle "piastrelle" di lato T che lo coprono
  const view = F => [-F.ox / F.Z, -F.oy / F.Z, (F.w - F.ox) / F.Z, (F.h - F.oy) / F.Z];
  function tiles(B, T, pad, f) { for (let j = Math.floor((B[1] - pad) / T); j * T < B[3] + pad; j++) for (let i = Math.floor((B[0] - pad) / T); i * T < B[2] + pad; i++) f(i * T, j * T, i * 37 + j * 91); }
  const wrap = (v, m) => ((v % m) + m) % m;
  // le onde del mare mosso: si alzano, corrono e si rompono; la schiuma va e viene sulla costa
  function waves(c, t, F, G, a) {
    const B = view(F), u = 1 / F.Z, sea = (x, y) => (DM.bAt(G, x, y) || 'S') === 'S'; let g = .8; while (g * F.Z < 56) g *= 2;
    surf(G).forEach(([x, y], i) => { if (x < B[0] || x > B[2] || y < B[1] || y > B[3]) return; const q = .5 + .5 * Math.sin(t * 1.5 + x * .8 + y * .5), k = hash(i), r = Math.max(.42, 5 * u) * (.7 + .8 * k) * (.75 + .35 * q); if (F.Z < 12 && i % 2) return; blob(c, x + (k - .5) * .3, y + (hash(i + 3) - .5) * .3, r, '236,248,255', a * (.16 + .62 * q * (.4 + .6 * k)), .75); });
    for (let j = Math.floor(B[1] / g); j * g < B[3]; j++) for (let i = Math.floor(B[0] / g); i * g < B[2]; i++) {
      const n = i * 57 + j * 131, z = t * .36 + hash(n), k = Math.floor(z), q = z - k; if (hash(n + k * 7 + 3) < .2) continue;
      const s = (8 + hash(n + k) ** 2 * 10) * u * Math.max(1, g * F.Z / 80), x = (i + .5 + (hash(n + k * 3) - .5) * .95) * g + (q - .5) * 20 * u, y = (j + .5 + (hash(n + k * 5) - .5) * .95) * g;
      if (!sea(x, y) || !sea(x - s * 1.4, y) || !sea(x + s * 1.4, y) || !sea(x, y - s)) continue; const h = Math.sin(q * Math.PI); wave(c, x, y, s, h, a * Math.min(1, h * 1.7));
    }
  }
  // quello che si muove sopra la mappa (c = disegno, t = secondi, a = da 0 a 1: compare piano)
  const LIVE = {
    pioggia: (c, t, F, G, a) => { F.screen(); c.fillStyle = `rgba(22,42,66,${.17 * a})`; c.fillRect(0, 0, F.w, F.h); F.world(); shadows(c, t, F, a * .3); F.screen(); rain(c, F, t, .62 * a, { thin: 2800 }); },
    nevicata: (c, t, F, G, a) => { F.screen(); c.fillStyle = `rgba(214,228,242,${.12 * a})`; c.fillRect(0, 0, F.w, F.h); flakes(c, F, t, .95 * a, 2.2); },
    // banchi bassi e larghi che scivolano piano, anche fuori dalla mappa
    nebbia: (c, t, F, G, a) => {
      F.screen(); c.fillStyle = `rgba(226,233,240,${.1 * a})`; c.fillRect(0, 0, F.w, F.h); F.world();
      const T = Math.max(26, 380 / F.Z); tiles(view(F), T, T * .5, (X, Y, n) => { for (let i = 0; i < 6; i++) { const j = n * 6 + i, L = T * (.42 + hash(j + 2) * .3), x = X + wrap(hash(j) * T + t * (.25 + hash(i) * .3) * (i % 2 ? 1 : -1), T), y = Y + (i + hash(j + 1)) / 6 * T + Math.sin(t * .3 + i) * .5, e = Math.min(1, (x - X) / T * 5, (1 - (x - X) / T) * 5);
        for (let k = 0; k < 7; k++) { const v = k / 6 - .5; blob(c, x + v * L * 1.5, y + (hash(j * 7 + k) - .5) * L * .22 + Math.sin(t * .4 + k + i) * L * .02, L * (.36 - Math.abs(v) * .28 + hash(j + k) * .08), k % 3 ? '240,244,249' : '214,223,232', .3 * a * e, .6); } } });
    },
    vento: (c, t, F, G, a) => {
      F.screen(); c.strokeStyle = '#fff'; const n = Math.round(6 + F.w * F.h / 95000);
      for (let i = 0; i < n; i++) { const z = t * (.3 + hash(i + 2) * .12) + hash(i) * 5, k = Math.floor(z), q = (z - k) * 1.5, L = 130 + hash(i + k * 3) * 150; c.globalAlpha = a * (.5 + .35 * hash(i + k)); gust(c, hash(i * 7 + k * 13) * (F.w + 40) - L * .6, 70 + hash(i * 5 + k * 17) * (F.h - 110), L, q, (i + k) % 3 !== 0, 1.6 + hash(i) * 1.3); }
      c.globalAlpha = a * .95; for (let i = 0; i < 15; i++) { const v = 105 + hash(i + 61) * 90, x = wrap(hash(i + 60) * 900 + t * v, F.w + 60) - 30, k = Math.floor((hash(i + 60) * 900 + t * v) / (F.w + 60)), y = hash(i + 62 + k * 5) * F.h + Math.sin(t * 3.2 + i) * 20; leaf(c, x, y, 4 + hash(i + 63) * 3, t * 3.4 + i, Math.sin(t * 5 + i * 2), ['#7fae3c', '#b9862e', '#5f9440', '#d3a63f'][i % 4]); } c.globalAlpha = 1;
    },
    // il mare mosso: le onde, le ombre delle nuvole e ogni tanto un lampo lontano
    tempesta: (c, t, F, G, a) => {
      shadows(c, t, F, a * .34); waves(c, t, F, G, a);
      const k = Math.floor(t / 6.5), q = (t - k * 6.5) / .45; if (q < 1) { F.screen(); const x = F.w * (.12 + hash(k) * .76), y = F.h * (.16 + hash(k + 1) * .3), v = a * (q < .3 ? 1 : (1 - q) * 1.2); blob(c, x, y + 60, 130, '190,212,255', .4 * v); bolt(c, x, y, x + (hash(k + 2) - .5) * 50, y + 125, k % 97, v, 2); F.world(); }
    },
    // la tempesta di sabbia: nuvole di sabbia e granelli che corrono solo nel Deserto (e un poco fuori), con qualche mulinello
    sabbia: (c, t, F, G, a) => {
      const u = 1 / F.Z, T = Math.max(11, 150 * u), v0 = Math.max(1, 14 * u);
      onBiomes(c, F, G, 'D', 9, a, (g, B) => {
        // i nuvoloni di sabbia: ombra sotto, sbuffi chiari sopra che rotolano mentre corrono verso destra
        tiles(B, T, T * .4, (X, Y, n) => { for (let i = 0; i < 12; i++) { const j = n * 12 + i, w = wrap(hash(j) * T + t * (.8 + hash(i + 4) * 1.1) * v0, T), x = X + w, y = Y + (i + hash(j + 1)) / 12 * T + Math.sin(t * .8 + i) * .25, R1 = T * (.075 + hash(j + 2) * .06), e = Math.min(1, w / T * 5, (1 - w / T) * 5);
          blob(g, x, y + R1 * .55, R1 * 1.9, '120,74,28', .5 * e, .42); for (let k = 0; k < 6; k++) { const an = t * 1.3 + k * 1.3 + i, u1 = k / 5 - .5; blob(g, x + u1 * R1 * 2.7 + Math.cos(an) * R1 * .14, y - (.62 * Math.cos(u1 * 2.8) - .1 * (k % 2)) * R1 + Math.sin(an) * R1 * .14, R1 * (.62 + .34 * Math.cos(u1 * 2.6)), k % 2 ? '246,220,170' : '255,243,214', e, .9); } } });
        // le folate e i granelli
        g.strokeStyle = '#fffaf0'; tiles(B, T, T * .3, (X, Y, n) => { for (let i = 0; i < 4; i++) { const z = t * (.32 + hash(i + n) * .12) + hash(n * 4 + i) * 7, m = Math.floor(z), L = Math.max(3.4, 74 * u) * (.8 + hash(i + m) * .5); g.globalAlpha = .9; gust(g, X + hash(n + i * 7 + m) * T - L * .5, Y + (i + hash(n + i * 5 + m * 3)) / 4 * T, L, (z - m) * 1.25, 0, 2 * u); } });
        g.lineCap = 'round'; tiles(B, T, T * .2, (X, Y, n) => { for (let i = 0; i < 22; i++) { const j = n * 22 + i, w = wrap(hash(j + 3) * T + t * (3.4 + hash(i + 5) * 2.6) * v0, T); g.globalAlpha = .9 * Math.sin(w / T * Math.PI); circ(g, X + w, Y + hash(j + 4) * T + Math.sin(t * 5 + i) * 3 * u, (1 + hash(i + 7) * 1.1) * u, i % 3 ? '#fff3d2' : '#7d4f1d'); } }); g.globalAlpha = 1;
      });
      // i mulinelli: un imbuto che si piega, coi giri di sabbia attorno (solo da vicino)
      if (F.Z >= 13) devils(G).forEach(([x, y], k) => {
        const X = x + Math.sin(t * .45 + k * 2) * .8, Y = y + .7 + Math.cos(t * .6 + k) * .3, h = 1.75, at = q => X + Math.sin(t * 2.2 + q * 2.6 + k) * h * .13 * q, W = q => h * (.05 + q * q * .3 + q * .06), E = [], D = [];
        for (let i = 0; i <= 10; i++) { const q = i / 10; E.push([at(q) - W(q), Y - q * h]); D.unshift([at(q) + W(q), Y - q * h]); }
        blob(c, X, Y, .85, '110,68,24', .6 * a, .42); for (let i = 0; i < 5; i++) blob(c, X + Math.cos(t * 5 + i * 1.26) * .42, Y + Math.sin(t * 5 + i * 1.26) * .13, .3, '244,214,160', .85 * a, .8);
        c.globalAlpha = .88 * a; poly(c, E.concat(D), '#e3b978'); oval(c, at(1), Y - h, W(1), W(1) * .3, 0, '#b98444'); c.lineCap = 'round';
        for (let i = 1; i < 9; i++) { const q = i / 9, an = t * 9 + i * 1.9; c.strokeStyle = i % 2 ? '#fff0cd' : '#a87236'; c.lineWidth = .055; c.beginPath(); c.ellipse(at(q), Y - q * h, W(q), W(q) * .3, 0, .2 + (an % 1.4), 1.6 + (an % 1.4)); c.stroke(); } c.globalAlpha = 1;
      });
    },
    // l'aurora: tende di luce che ondeggiano solo sopra Tundra e Glaciale
    aurora: (c, t, F, G, a) => onBiomes(c, F, G, 'TH', 3, a, (g, B) => {
      const H = Math.max(4.6, 40 / F.Z), K = [curtain('#5dffb0', '#8a5cff'), curtain('#58e6ff', '#6a6bff'), curtain('#7dff8a', '#ff6ad0')], Z2 = F.Z * .5, ox = F.ox * .5, oy = F.oy * .5, X1 = Math.ceil(B[2] * Z2 + ox);
      g.setTransform(1, 0, 0, 1, 0, 0);   // a pixel interi: così tra una striscia e l'altra non si vede la giuntura
      for (let j = Math.floor(B[1] / H); j * H < B[3] + H * 1.6; j++) for (let X = Math.floor(B[0] * Z2 + ox); X < X1; X += 3) { const w = (X - ox) / Z2 / H, y = j * H + Math.sin(w * 1.5 + t * .55 + j * 2) * H * .28 + Math.sin(w * 4.1 - t * .8 + j) * H * .06, n = .5 + .5 * Math.sin(w * 5.3 + t * 1.1 + j * 3) * Math.sin(w * 1.9 - t * .5 + j), h = H * (.95 + .5 * n); g.globalAlpha = .3 + .6 * n; g.drawImage(K[wrap(j, 3)], X, (y - h) * Z2 + oy, 3, h * Z2); }
      g.globalAlpha = 1; g.setTransform(Z2, 0, 0, Z2, ox, oy);
    }),
    // il ghiaccio brilla
    gelo: (c, t, F, G, a) => { const u = 1 / F.Z, B = view(F); let n = 0; scatter(G, 'F', .9, .12).forEach(([x, y, p, q], i) => { if (x < B[0] || x > B[2] || y < B[1] || y > B[3] || (F.Z < 12 && i % 4)) return; const z = (t * .4 + p * 7) % 1; if (z < .3) emoji(c, '✨', x, y, (13 + q * 9) * u * Math.sin(z / .3 * Math.PI), a); if (i % 7 === 0 && n++ < 30) { const w = (t * .16 + q) % 1; turned(c, '❄', x + Math.sin(t + i) * 6 * u, y - w * 26 * u, (8 + p * 6) * u, t * .8 + i, a * .85 * Math.sin(w * Math.PI)); } }); },
    // il sole picchia: riflessi sull'acqua sciolta e aria che trema sulla terra
    caldo: (c, t, F, G, a) => {
      F.screen(); const R0 = Math.min(460, Math.hypot(F.w, F.h) * .48); blob(c, 0, 40, R0, '255,214,112', .5 * a); F.world();
      const u = 1 / F.Z, B = view(F), inside = (x, y) => x > B[0] && x < B[2] && y > B[1] && y < B[3]; scatter(G, 'I', .8, .3).forEach(([x, y, p, q], i) => { const z = (t * .45 + q * 5) % 1; if (p > .46 && z < .35 && inside(x, y) && (F.Z > 12 || i % 4 === 0)) emoji(c, '✨', x, y, (10 + q * 7) * u * Math.sin(z / .35 * Math.PI), a * .95); });
      c.lineCap = 'round'; c.lineWidth = 1.7 * u; haze(G, F).forEach(([x, y], i) => { if (!inside(x, y)) return; const q = (t * .42 + hash(i)) % 1; c.strokeStyle = `rgba(255,250,222,${.8 * Math.sin(q * Math.PI) * a})`; [-5, 0, 5].forEach(d => { c.beginPath(); for (let k = 0; k <= 7; k++) c.lineTo(x + (d + Math.sin(k + t * 4.5) * 1.9) * u, y + (6 - k * 2 - q * 10) * u); c.stroke(); }); });
    },
    // la notte: le luci tremolano, le stelle si specchiano nel mare
    notte: (c, t, F, G, a) => {
      const u = 1 / F.Z, B = view(F), T = Math.max(16, 200 * u); tiles(B, T, 0, (X, Y, n) => { for (let i = 0; i < 9; i++) { const j = n * 9 + i, x = X + hash(j) * T, y = Y + hash(j + 1) * T; if ((DM.bAt(G, x, y) || 'S') !== 'S') continue; const k = a * (.25 + .6 * Math.abs(Math.sin(t * (.5 + hash(i)) + j))), r = (.7 + hash(j + 2) * .9) * u; dot(c, x, y, r, '#dfe9ff', k); if (i % 5 === 0) blob(c, x, y, 6 * u, '180,204,255', k * .7); } });
      sitesK(G, ['cap', 'citta', 'acc']).forEach((s, i) => { if (s.x > B[0] - 3 && s.x < B[2] + 3 && s.y > B[1] - 3 && s.y < B[3] + 3) blob(c, s.x, s.y, s.k === 'acc' ? 1.1 : s.k === 'cap' ? 2.6 : 2.1, '255,178,74', a * (.16 + .07 * Math.sin(t * 3.1 + i * 2) + .05 * Math.sin(t * 7.3 + i))); });
    },
    // le strade allagate: cerchi e scintillii sull'acqua (d'inverno niente: è neve)
    strade: (c, t, F, G, a) => { if (G.regni && DM.regniDate && DM.regniDate(G).se === 'inv') return; const u = 1 / F.Z; c.lineWidth = 1.1 * u; (G.roads || []).forEach((r, k) => (r.parts || []).forEach(([x1, y1, x2, y2]) => { const n = Math.min(6, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / Math.max(1, 26 * u))); for (let i = 0; i < n; i++) { const z = t * .8 + hash(k * 9 + i), m = Math.floor(z), q = z - m, f = (i + hash(k + i * 5 + m)) / n; c.strokeStyle = `rgba(236,250,255,${.95 * (1 - q) * a})`; c.beginPath(); c.ellipse(lerp(x1, x2, f), lerp(y1, y2, f), (1.5 + q * 7) * u, (.9 + q * 4) * u, 0, 0, TAU); c.stroke(); } })); }
  };
  // ombre di nuvole che passano sulla mappa
  function shadows(c, t, F, a) { const T = Math.max(30, 420 / F.Z); tiles(view(F), T, T * .4, (X, Y, n) => { for (let i = 0; i < 3; i++) { const x = X + wrap(hash(n * 3 + i) * T + t * .7, T), y = Y + hash(n * 3 + i + 5) * T; for (let j = 0; j < 4; j++) blob(c, x + (j - 1.5) * T * .09, y + (hash(i + j) - .5) * T * .06, T * (.12 + hash(j + n) * .06), '8,18,34', a, .55); } }); }
  // punti che si calcolano una volta sola per mappa: la costa, i mulinelli nel Deserto, dove trema l'aria
  const once = (G, k, f) => { const m = G.map, C = m._one || (Object.defineProperty(m, '_one', { value: {}, enumerable: false }), m._one); if (!C[k] || C[k].v !== m.version) C[k] = { v: m.version, L: f() }; return C[k].L; };
  const surf = G => once(G, 'costa', () => coastPts(G, 1500)), haze = G => once(G, 'aria', () => landPts(G, 60, 3.4));
  const devils = G => once(G, 'mulinelli', () => { const out = []; scatter(G, 'D', 1.1, 1.3).forEach(q => { if (out.length < 4 && !out.some(z => Math.hypot(z[0] - q[0], z[1] - q[1]) < 7)) out.push(q); }); return out; });
  // attorno a truppe ed edifici nebbia, sabbia e ombre si diradano, così si leggono sempre. Quello che chi guarda NON può vedere
  // (sottomarini nascosti, truppe nell'ombra della Battaglia) non si dirada: se no la nebbia direbbe dove sono.
  const THICK = ['nebbia', 'sabbia', 'tempesta', 'aurora', 'pioggia', 'nevicata']; let near = { t: -1, G: null, L: [] };
  DM.weatherClear = G => {
    const me = DM.viewer ? DM.viewer(G) : G.p, hid = DM.FX.hidden || { u: new Set(), s: new Set() };
    return G.sites.filter(s => !s.par && !hid.s.has(s.id)).map(s => [s.x, s.y, s.k === 'cap' || s.k === 'citta' ? 1.5 : 1])
      .concat(G.units.filter(u => !u.carried && !hid.u.has(u.id) && !(DM.hiddenFrom && DM.hiddenFrom(G, u, me))).map(u => [u.x, u.y, u.g ? 1.5 : 1]));
  };
  // (una maschera sola, a 4 punti per cm, rifatta solo quando qualcosa si sposta o si ingrandisce)
  function clearing(c, t, F, G, a) {
    if (near.G !== G || t - near.t > .35 || t < near.t) { near.t = t; near.G = G; near.L = DM.weatherClear(G); }
    const r = Math.round(Math.max(.95, 15 / F.Z) * 20) / 20, key = r + '|' + DM.W + '|' + near.L.join(';');
    if (near.key !== key) {
      near.key = key; const m = near.c || (near.c = document.createElement('canvas')); m.width = DM.W * 4; m.height = DM.H * 4;
      const g = m.getContext('2d'); g.setTransform(4, 0, 0, 4, 0, 0); near.L.forEach(([x, y, k]) => blob(g, x, y, r * k, '0,0,0', 1));
    }
    c.globalCompositeOperation = 'destination-out'; c.globalAlpha = a; c.imageSmoothingEnabled = true; c.drawImage(near.c, 0, 0, DM.W, DM.H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  let playing = '', since = {};   // la carta che si sta animando adesso (il suo tempo parte dopo), e da quando dura ognuno
  DM.FX.ambientDraw = function () {
    const G = DM.game;
    if (!G || G.phase !== 'play' || (document.getElementById('game') || {}).hidden) { since = {}; return null; }
    const ks = Object.keys(LIVE).filter(k => weatherOn(G, k) && k !== playing);
    Object.keys(since).forEach(k => { if (!ks.includes(k)) delete since[k]; });
    if (!ks.length) return null;
    return (c, t, F) => {
      ks.sort((p, q) => THICK.includes(q) - THICK.includes(p));   // prima quelli che coprono, poi si dirada, poi il resto
      let done = !ks.some(k => THICK.includes(k)); const thin = () => { done = true; c.save(); F.world(); clearing(c, t, F, G, .8); c.restore(); };
      ks.forEach(k => { if (!done && !THICK.includes(k)) thin(); if (since[k] === undefined) since[k] = t; c.save(); F.world(); LIVE[k](c, t, F, G, clamp((t - since[k]) / 1.1)); c.restore(); });
      if (!done) thin();
    };
  };
  // la notte (sopra tutto, sotto le luci): buio, con la luce attorno alle città (più grande) e agli accampamenti (più piccola)
  function nightLayer(G) {
    const w = DM.W * 4, h = DM.H * 4, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(5,10,28,.62)'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out';
    G.sites.filter(s => !s.par && (s.k === 'cap' || s.k === 'citta' || s.k === 'acc')).forEach(s => {
      const r = (s.k === 'acc' ? 1.6 : s.k === 'cap' ? 3.6 : 3) * 4, x = s.x * 4, y = s.y * 4;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(.5, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    });
    return c;
  }
  // il mare fuori dalla mappa: dello stesso colore di quello dentro, così non si vede il taglio
  function outside(G) {
    const vp = document.getElementById('vp'); if (!vp) return;
    const col = weatherOn(G, 'notte') || weatherOn(G, 'tempesta') ? mix(mix(weatherOn(G, 'tempesta') ? PAINT.tempesta().S : DM.BIOME_COLOR.S, '#000000', .17), '#050a1c', weatherOn(G, 'notte') ? .62 : 0) : '';
    if (vp.dataset.sky !== col) { vp.dataset.sky = col; vp.style.background = col; }
  }
  // disegnato da render.js sopra tutto (cx in centimetri; px = un pixel in cm)
  DM.drawWeather = function (cx, G, px) {
    outside(G);
    if (!weatherOn(G, 'notte')) return;
    const W = DM.W, H = DM.H;
    cx.save(); cx.drawImage(nightLayer(G), 0, 0, W, H);
    // le luci delle città: un alone caldo giallo-arancio e tante finestrelle accese
    G.sites.filter(s => !s.par && (s.k === 'cap' || s.k === 'citta' || s.k === 'acc')).forEach((s, k) => {
      const r = s.k === 'acc' ? 1.3 : s.k === 'cap' ? 3 : 2.5;
      const g = cx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
      g.addColorStop(0, 'rgba(255,184,60,.42)'); g.addColorStop(.5, 'rgba(255,150,40,.2)'); g.addColorStop(1, 'rgba(255,130,30,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(s.x, s.y, r, 0, TAU); cx.fill();
      const n = s.k === 'acc' ? 6 : s.k === 'cap' ? 26 : 18, q = Math.max(.1, 2.5 * px);
      for (let i = 0; i < n; i++) {   // finestrelle: quadratini gialli sparsi attorno al centro
        const a = hash(k * 31 + i) * TAU, d = Math.sqrt(hash(k * 17 + i + 5)) * r * .62, wx = s.x + Math.cos(a) * d, wy = s.y + Math.sin(a) * d;
        if (DM.WATER.includes(DM.bAt(G, wx, wy) || 'S')) continue;   // niente finestre in acqua
        cx.fillStyle = hash(i + k) > .3 ? 'rgba(255,225,120,.95)' : 'rgba(255,170,60,.9)';
        cx.fillRect(wx - q / 2, wy - q / 2, q, q);
      }
    });
    cx.restore();
  };
})(globalThis.DM = globalThis.DM || {});
