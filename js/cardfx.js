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

  // ---------- disegni ----------
  // ---------- figure disegnate (niente emoji): ognuna in un quadrato di lato 1 centrato in (0, 0) ----------
  const P = (c, f) => { c.beginPath(); f(); };
  const circ = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const line = (c, pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const DRAW = {
    '🌸': c => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; c.fillStyle = i % 2 ? '#ffb7d0' : '#ff9cc2'; c.beginPath(); c.ellipse(Math.cos(a) * .22, Math.sin(a) * .22, .2, .14, a, 0, TAU); c.fill(); } circ(c, 0, 0, .1, '#ffd54a'); },
    '🪙': c => { circ(c, 0, 0, .45, '#b8860b'); circ(c, 0, 0, .38, '#f2c230'); c.strokeStyle = '#c9971b'; c.lineWidth = .05; c.beginPath(); c.arc(0, 0, .26, 0, TAU); c.stroke(); circ(c, -.12, -.14, .07, 'rgba(255,255,255,.7)'); },
    '💰': c => { P(c, () => { c.moveTo(-.12, -.3); c.quadraticCurveTo(-.45, .05, -.36, .3); c.quadraticCurveTo(0, .48, .36, .3); c.quadraticCurveTo(.45, .05, .12, -.3); c.closePath(); }); c.fillStyle = '#b07a3a'; c.fill(); line(c, [[-.16, -.3], [.16, -.3]], '#6d4a1f', .08); line(c, [[-.1, -.42], [0, -.32], [.1, -.42]], '#b07a3a', .1); circ(c, 0, .1, .14, '#f2c230'); circ(c, 0, .1, .09, '#ffe07a'); },
    '✨': c => { P(c, () => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? .1 : .48; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }); c.fillStyle = '#fff3b0'; c.fill(); circ(c, 0, 0, .08, '#fff'); },
    '🐟': c => { P(c, () => { c.moveTo(.22, 0); c.lineTo(.48, -.2); c.lineTo(.48, .2); c.closePath(); }); c.fillStyle = '#3d9be0'; c.fill(); c.beginPath(); c.ellipse(-.05, 0, .32, .18, 0, 0, TAU); c.fillStyle = '#5fb8f5'; c.fill(); circ(c, -.22, -.04, .04, '#123'); },
    '🫐': c => { [[-.14, .08], [.14, .08], [0, -.14]].forEach(([x, y]) => { circ(c, x, y, .18, '#4b3a9a'); circ(c, x - .05, y - .06, .05, 'rgba(255,255,255,.5)'); }); line(c, [[0, -.32], [.08, -.46]], '#3e7d2a', .06); },
    '🧭': c => { circ(c, 0, 0, .46, '#c9a050'); circ(c, 0, 0, .38, '#f8f1dc'); P(c, () => { c.moveTo(0, -.32); c.lineTo(.08, 0); c.lineTo(-.08, 0); c.closePath(); }); c.fillStyle = '#d93b2b'; c.fill(); P(c, () => { c.moveTo(0, .32); c.lineTo(.08, 0); c.lineTo(-.08, 0); c.closePath(); }); c.fillStyle = '#556'; c.fill(); circ(c, 0, 0, .05, '#333'); },
    '💨': c => { line(c, [[-.45, -.18], [.1, -.18]], '#fff', .07); c.beginPath(); c.arc(.1, -.28, .1, Math.PI / 2, -Math.PI / 1.2, true); c.stroke(); line(c, [[-.45, .02], [.25, .02]], '#fff', .07); c.beginPath(); c.arc(.25, -.08, .1, Math.PI / 2, -Math.PI / 1.2, true); c.stroke(); line(c, [[-.35, .22], [0, .22]], '#fff', .07); },
    '🐊': c => { P(c, () => { c.moveTo(-.48, .12); c.quadraticCurveTo(-.3, -.22, .1, -.14); c.lineTo(.48, -.04); c.lineTo(.46, .06); c.lineTo(.1, .1); c.quadraticCurveTo(-.2, .22, -.48, .12); c.closePath(); }); c.fillStyle = '#4a8a3a'; c.fill();
      c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const x = .05 + i * .08; P(c, () => { c.moveTo(x, .04); c.lineTo(x + .04, .1); c.lineTo(x + .08, .04); }); c.fill(); } circ(c, -.12, -.12, .06, '#e8e070'); circ(c, -.11, -.12, .025, '#111'); },
    '🔭': c => { c.save(); c.rotate(-.5); c.fillStyle = '#8b5a2b'; c.fillRect(-.42, -.09, .6, .18); c.fillStyle = '#c9a050'; c.fillRect(.14, -.13, .26, .26); c.fillRect(-.46, -.06, .06, .12); c.restore(); line(c, [[-.05, .08], [-.2, .45]], '#555', .05); line(c, [[-.05, .08], [.12, .45]], '#555', .05); },
    '🏠': c => { c.fillStyle = '#e9d9b8'; c.fillRect(-.3, -.05, .6, .4); P(c, () => { c.moveTo(-.4, 0); c.lineTo(0, -.38); c.lineTo(.4, 0); c.closePath(); }); c.fillStyle = '#b5523b'; c.fill(); c.fillStyle = '#7a4e2a'; c.fillRect(-.07, .12, .14, .23); c.fillStyle = '#ffd86b'; c.fillRect(.13, .05, .1, .1); },
    '💤': c => { [[-.2, .1, .26], [.15, -.15, .18]].forEach(([x, y, k]) => line(c, [[x - k / 2, y - k / 2], [x + k / 2, y - k / 2], [x - k / 2, y + k / 2], [x + k / 2, y + k / 2]], '#cfe6ff', .07)); },
    '👣': c => { c.fillStyle = '#5a4636'; c.beginPath(); c.ellipse(0, .1, .16, .28, 0, 0, TAU); c.fill(); [[-.14, -.26], [-.04, -.32], [.07, -.31], [.16, -.24]].forEach(([x, y]) => circ(c, x, y, .055, '#5a4636')); },
    '🦶': c => { c.fillStyle = '#e9eef4'; c.beginPath(); c.ellipse(0, .08, .22, .36, 0, 0, TAU); c.fill(); [[-.2, -.3], [-.07, -.38], [.07, -.38], [.2, -.3]].forEach(([x, y]) => circ(c, x, y, .08, '#e9eef4')); c.strokeStyle = '#9fb0c4'; c.lineWidth = .03; c.beginPath(); c.ellipse(0, .08, .22, .36, 0, 0, TAU); c.stroke(); },
    '⚓': c => { c.strokeStyle = '#2b3a4a'; c.lineWidth = .08; c.lineCap = 'round'; c.beginPath(); c.arc(0, -.32, .08, 0, TAU); c.moveTo(0, -.24); c.lineTo(0, .38); c.moveTo(-.18, -.1); c.lineTo(.18, -.1); c.moveTo(-.34, .12); c.quadraticCurveTo(-.3, .42, 0, .38); c.quadraticCurveTo(.3, .42, .34, .12); c.stroke(); },
    '❄': c => { c.strokeStyle = '#fff'; c.lineWidth = .07; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.45); c.moveTo(0, -.26); c.lineTo(-.1, -.36); c.moveTo(0, -.26); c.lineTo(.1, -.36); c.stroke(); c.restore(); } },
    '🧪': c => { c.fillStyle = 'rgba(220,235,245,.9)'; c.fillRect(-.08, -.42, .16, .26); circ(c, 0, .12, .3, 'rgba(220,235,245,.9)'); c.save(); c.beginPath(); c.arc(0, .12, .26, 0, TAU); c.clip(); c.fillStyle = '#a24bd6'; c.fillRect(-.3, .06, .6, .4); c.restore(); circ(c, -.09, .18, .05, 'rgba(255,255,255,.7)'); c.fillStyle = '#8b5a2b'; c.fillRect(-.1, -.48, .2, .08); },
    '🐫': c => { c.fillStyle = '#c79a5a'; c.beginPath(); c.ellipse(0, .02, .3, .16, 0, 0, TAU); c.fill(); circ(c, -.1, -.12, .11, '#c79a5a'); circ(c, .12, -.12, .11, '#c79a5a');
      line(c, [[.26, -.02], [.38, -.3]], '#c79a5a', .09); c.beginPath(); c.ellipse(.44, -.32, .09, .05, 0, 0, TAU); c.fill(); [[-.2, .12], [-.08, .14], [.1, .14], [.22, .12]].forEach(([x, y], i) => line(c, [[x, y], [x + (i % 2 ? .03 : -.03), .42]], '#a87b40', .06)); circ(c, .46, -.34, .015, '#222'); },
    '📉': c => { c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(-.45, -.4, .9, .8); line(c, [[-.38, -.32], [-.38, .32], [.38, .32]], '#556', .03); line(c, [[-.32, -.22], [-.12, -.05], [.04, -.12], [.3, .2]], '#d32f2f', .07); P(c, () => { c.moveTo(.36, .27); c.lineTo(.2, .22); c.lineTo(.3, .1); c.closePath(); }); c.fillStyle = '#d32f2f'; c.fill(); }
  };
  // disegna la figura (al posto delle emoji); size = grandezza in unità del disegno (cm sulla mappa o pixel sullo schermo)
  const emoji = (c, s, x, y, size, a) => {
    const f = DRAW[s];
    c.save(); c.globalAlpha = (a === undefined ? 1 : a) * c.globalAlpha;
    if (f) { c.translate(x, y); c.scale(size, size); f(c); }
    else { c.font = size + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
    c.restore();
  };
  DM.drawIcon = emoji;
  const dot = (c, x, y, r, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; };
  // pioggia sullo schermo (F.screen): righe oblique che cadono
  function rainScreen(c, F, p, n, col, a) {
    c.strokeStyle = col; c.lineWidth = 1.5; c.globalAlpha = a;
    for (let i = 0; i < n; i++) {
      const x = hash(i) * (F.w + 200) - 100, sp = .8 + hash(i + 99) * .6, y = ((hash(i + 7) + p * 3 * sp) % 1) * (F.h + 60) - 30;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y + 22); c.stroke();
    }
    c.globalAlpha = 1;
  }
  function tint(c, F, col, a) { c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, F.w, F.h); c.globalAlpha = 1; }
  // particelle che cadono attorno a un punto (neve, rocce…)
  function fall(c, x, y, p, n, r, col, spread, size) {
    for (let i = 0; i < n; i++) {
      const sx = x + (hash(i) - .5) * spread, t = (p * 1.4 - hash(i + 3) * .4);
      if (t <= 0 || t >= 1) continue;
      dot(c, sx + Math.sin(t * 6 + i) * .15, y - spread / 2 + t * spread, size * (.6 + hash(i + 5) * .6), col, Math.min(1, (1 - t) * 2));
    }
  }

  // ---------- le animazioni ----------
  const S = {
    pioggia: (R, F0) => R.anim(3, (c, p, F) => { F.screen(); tint(c, F, '#1c2a3a', .35 * fade(p, .2, .8)); rainScreen(c, F, p, 220, '#bfe3ff', .75 * fade(p, .15, .85)); }),
    vento: R => R.anim(3, (c, p, F) => {
      F.screen(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const y = hash(i) * F.h, x = ((hash(i + 4) + p * 2.2) % 1.3 - .15) * F.w, L = 60 + hash(i + 9) * 90;
        c.globalAlpha = .7 * fade(p, .15, .85);
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - 14, x + L, y); c.stroke();
      }
      c.globalAlpha = 1;
    }),
    tempesta: R => { R.sfx('bombBoom', {}, .7); R.shake(6, 1); return R.anim(3, (c, p, F) => {
      F.screen(); tint(c, F, '#0b1622', .45 * fade(p, .15, .85)); rainScreen(c, F, p, 160, '#d4ecff', .6 * fade(p, .15, .85));
      if ((p > .22 && p < .26) || (p > .55 && p < .58)) tint(c, F, '#fff', .7);   // fulmini
    }); },
    nebbia: R => R.anim(3, (c, p, F) => {
      F.screen();
      for (let i = 0; i < 18; i++) {
        const x = (hash(i) * 1.4 - .2 + p * .15) * F.w, y = hash(i + 2) * F.h, r = 80 + hash(i + 6) * 140;
        const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(235,240,245,.75)'); g.addColorStop(1, 'rgba(235,240,245,0)');
        c.globalAlpha = easeOut(Math.min(1, p * 1.6)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      c.globalAlpha = 1;
    }),
    notte: R => R.anim(2.5, (c, p, F) => { F.screen(); tint(c, F, '#050a18', .6 * easeOut(p)); for (let i = 0; i < 40; i++) dot(c, hash(i) * F.w, hash(i + 1) * F.h * .7, 1 + hash(i + 2) * 1.5, '#fff', p * (.4 + .6 * Math.abs(Math.sin(p * 9 + i)))); }),
    festa: (R, G) => {
      R.sfx('coins'); const caps = G.sites.filter(s => s.k === 'cap');
      return R.anim(3.2, (c, p, F) => caps.forEach((s, k) => {
        const z = Math.max(1, 10 / F.Z);
        for (let b = 0; b < 3; b++) {
          const t = p * 2 - b * .35 - k * .05; if (t <= 0 || t >= 1) continue;
          const cx = s.x + (hash(k * 9 + b) - .5) * 3, cy = s.y - 1.5 - hash(k + b * 3) * 2, col = ['#ffd54a', '#ff6b6b', '#6bd4ff', '#a8ff6b'][(k + b) % 4];
          for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = easeOut(t) * 1.6 * z; dot(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r + t * t * .6, .12 * z, col, 1 - t); }
        }
      }));
    },
    oro: (R, G) => {
      R.sfx('coins'); R.sfx('coins', {}, .6); const caps = G.sites.filter(s => s.k === 'cap');
      return R.anim(3.2, (c, p, F) => {
        caps.forEach((s, k) => {
          const g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, 4); g.addColorStop(0, 'rgba(255,215,90,' + (.6 * fade(p, .2, .8)) + ')'); g.addColorStop(1, 'rgba(255,215,90,0)');
          c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, 4, 0, TAU); c.fill();
          const z = Math.max(1, 10 / F.Z);
          for (let i = 0; i < 10; i++) { const t = (p * 1.5 - hash(i + k) * .5); if (t > 0 && t < 1) emoji(c, '🪙', s.x + (hash(i * 3 + k) - .5) * 3 * z, s.y + (-3 + t * 3) * z, .9 * z, 1 - t); }
        });
      });
    },
    meteoriti: (R, G) => {
      const pts = [];
      for (let i = 0; i < 10; i++) pts.push([3 + hash(i + 40) * (DM.W - 6), 3 + hash(i + 50) * (DM.H - 6), i * .055]);
      pts.forEach(([, , d]) => { R.sfx('bombBoom', {}, d * 3.5 + .5); });
      setTimeout(() => R.shake(9, 1.6), 900);
      return R.anim(3.8, (c, p, F) => { const k = Math.max(1, 10 / F.Z); pts.forEach(([x, y, d]) => {
        const t = (p - d) / .3;
        if (t > 0 && t < 1) {   // in volo: da in alto a sinistra, con la scia
          const sx = x - 8 * (1 - t), sy = y - 10 * (1 - t);
          const g = c.createLinearGradient(sx - 2.4 * k, sy - 3 * k, sx, sy); g.addColorStop(0, 'rgba(255,140,40,0)'); g.addColorStop(1, 'rgba(255,200,90,.95)');
          c.strokeStyle = g; c.lineWidth = .35 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx - 2.4 * k, sy - 3 * k); c.lineTo(sx, sy); c.stroke();
          dot(c, sx, sy, .3 * k, '#ffe08a', 1);
        } else if (t >= 1 && t < 2.2) {   // impatto
          const q = (t - 1) / 1.2; dot(c, x, y, (.4 + q * 1.8) * k, '#ff9a3c', .7 * (1 - q)); dot(c, x, y, (.3 + q * .8) * k, '#fff3c4', .9 * (1 - q));
        }
      }); });
    },
    terremoto: (R, G, card) => {
      R.sfx('crumble'); R.sfx('crumble', {}, .8); R.shake(14, 2.6);
      const at = G.regni && card && card.at, sites = G.sites.filter(s => !s.par && (!at || Math.hypot(s.x - at[0], s.y - at[1]) <= DM.EVR.quakeR));   // (Regni: solo vicino al centro)
      return R.anim(3, (c, p, F) => sites.forEach((s, k) => {
        c.strokeStyle = 'rgba(40,25,15,' + (.8 * fade(p, .1, .85)) + ')'; c.lineWidth = Math.max(.08, 1.5 / F.Z);
        for (let j = 0; j < 3; j++) {   // crepe che si allungano
          c.beginPath(); let x = s.x, y = s.y; c.moveTo(x, y);
          const a = hash(k * 7 + j) * TAU, L = easeOut(Math.min(1, p * 1.5)) * 1.6;
          for (let q = 1; q <= 5; q++) { x = s.x + Math.cos(a) * L * q / 5 + (hash(k + j * 5 + q) - .5) * .3; y = s.y + Math.sin(a) * L * q / 5 + (hash(k * 3 + q) - .5) * .3; c.lineTo(x, y); }
          c.stroke();
        }
        dot(c, s.x, s.y + .4, .5 + p, '#b49a7a', .35 * fade(p, .2, .7));
      }));
    },
    gelo: (R, G, card, F0) => {
      R.sfx('potion');
      const at = card.river;
      return R.anim(3.2, (c, p) => {
        const layer = DM.iceLayer(G);
        c.save(); c.beginPath(); c.arc(at[0], at[1], easeOut(p) * 18, 0, TAU); c.clip();
        c.globalAlpha = .95; c.imageSmoothingEnabled = false; c.drawImage(layer, 0, 0, DM.W, DM.H); c.restore();
        for (let i = 0; i < 16; i++) { const a = hash(i) * TAU, r = easeOut(p) * (2 + hash(i + 3) * 8); emoji(c, '❄', at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, .7, 1 - p); }
      });
    },
    // ---- carte dei biomi: attorno all'esercito ----
    multa: (R, G, card) => coinsAway(R, card.at),
    multaPesci: (R, G, card) => { R.anim(2.5, (c, p) => { for (let i = 0; i < 5; i++) emoji(c, '🐟', card.at[0] + (hash(i) - .5) * 2, card.at[1] + .5 - p * 1.5 + hash(i + 3) * .5, .8, 1 - p); }); return coinsAway(R, card.at); },
    veleno: (R, G, card) => { R.sfx('death', {}, .5); return R.anim(2.6, (c, p) => { for (let i = 0; i < 18; i++) { const t = (p * 1.3 - hash(i) * .3); if (t > 0 && t < 1) dot(c, card.at[0] + (hash(i + 1) - .5) * 1.6, card.at[1] - t * 2, .1 + hash(i + 2) * .15, '#6ad13a', 1 - t); } emoji(c, '🫐', card.at[0], card.at[1] - .9, .9, fade(p, .2, .6)); }); },
    slavina: (R, G, card) => snow(R, card.at, true),
    valanga: (R, G, card) => snow(R, card.at, true),
    neve: (R, G, card) => snow(R, card.at, false),
    freddo: (R, G, card) => { R.anim(2.8, (c, p) => { const g = c.createRadialGradient(card.at[0], card.at[1], 0, card.at[0], card.at[1], 2.5); g.addColorStop(0, 'rgba(170,225,255,' + .55 * fade(p, .3, .7) + ')'); g.addColorStop(1, 'rgba(170,225,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(card.at[0], card.at[1], 2.5, 0, TAU); c.fill(); }); return snow(R, card.at, false); },
    ossigeno: (R, G, card) => R.anim(2.6, (c, p) => { for (let i = 0; i < 3; i++) { const r = ((p * 1.5 + i / 3) % 1) * 2.2; c.strokeStyle = 'rgba(255,255,255,' + (1 - r / 2.2) * .8 + ')'; c.lineWidth = .08; c.beginPath(); c.arc(card.at[0], card.at[1], r, 0, TAU); c.stroke(); } emoji(c, '💨', card.at[0] + .8, card.at[1] - .8, .9, fade(p, .2, .7)); }),
    tesoro: (R, G, card) => { R.sfx('coins'); return R.anim(2.8, (c, p) => { emoji(c, '💰', card.at[0], card.at[1] - .6 - easeOut(Math.min(1, p * 2)) * .6, 1.2, fade(p, .15, .8)); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = easeOut(p) * 1.6; emoji(c, '✨', card.at[0] + Math.cos(a) * r, card.at[1] - .6 + Math.sin(a) * r, .5, 1 - p); } }); },
    sentiero: (R, G, card) => R.anim(2.6, (c, p) => { c.setLineDash([.25, .2]); c.strokeStyle = 'rgba(255,215,90,' + fade(p, .2, .8) + ')'; c.lineWidth = .18; c.beginPath(); c.moveTo(card.at[0], card.at[1]); c.quadraticCurveTo(card.at[0] + 1.2, card.at[1] - 1.8, card.at[0] + 2.6 * easeOut(p), card.at[1] - 1.4 * easeOut(p)); c.stroke(); c.setLineDash([]); emoji(c, '🧭', card.at[0], card.at[1] - .9, .9, fade(p, .2, .7)); }),
    frana: (R, G, card) => { R.sfx('crumble'); R.shake(8, 1.2); return R.anim(2.6, (c, p) => fall(c, card.at[0], card.at[1], p, 26, .2, '#7a6550', 3, .22)); },
    affonda: (R, G, card) => splash(R, card.at, true),
    caduta: (R, G, card) => splash(R, card.at, false),
    pesca: (R, G, card) => { R.sfx('coins', {}, 1); return R.anim(2.8, (c, p) => { for (let i = 0; i < 4; i++) { const t = (p * 1.6 - i * .2); if (t > 0 && t < 1) { const x = card.at[0] - 1 + i * .7, y = card.at[1] - Math.sin(t * Math.PI) * 1.4; emoji(c, '🐟', x + t * .8, y, .8, 1); } } }); },
    corrente: (R, G, card) => R.anim(2.6, (c, p) => { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = .1; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(card.at[0], card.at[1], .4 + i * .35, p * 10 + i, p * 10 + i + 3.5); c.stroke(); } }),
    coccodrilli: (R, G, card) => { R.sfx('death', {}, .8); return R.anim(2.6, (c, p) => { const q = Math.min(1, p * 2); emoji(c, '🐊', card.at[0], card.at[1] + .8 - easeOut(q) * .9, 1.3 + .15 * Math.sin(p * 30), fade(p, .15, .85)); }); },
    vista: (R, G, card) => { R.sfx('potion'); return R.anim(2.6, (c, p) => { for (let i = 0; i < 3; i++) { const r = ((p + i / 3) % 1) * 4; c.strokeStyle = 'rgba(255,230,120,' + (1 - r / 4) + ')'; c.lineWidth = .1; c.beginPath(); c.arc(card.at[0], card.at[1], r, 0, TAU); c.stroke(); } emoji(c, '🔭', card.at[0], card.at[1] - 1, .9, fade(p, .2, .8)); }); },
    rifugio: (R, G, card) => R.anim(2.6, (c, p) => { emoji(c, '🏠', card.at[0], card.at[1] - .9, 1.2, fade(p, .2, .8)); emoji(c, '💤', card.at[0] + .9, card.at[1] - 1.6 - p * .6, .7, fade(p, .3, .9)); }),
    yeti: (R, G, card) => R.anim(3, (c, p) => { for (let i = 0; i < 6; i++) { const t = p * 1.4 - i * .12; if (t > 0) emoji(c, '👣', card.at[0] - 2 + i * .7, card.at[1] + (i % 2 ? .3 : -.3), .6, Math.min(1, (1.2 - t))); } emoji(c, '🦶', card.at[0] + 2.4, card.at[1], 1.1, fade(p, .5, .9)); })
  };
  // ---- animazioni delle carte del Damamondo di oggi ----
  const sitesK = (G, k) => G.sites.filter(s => !s.par && (Array.isArray(k) ? k.includes(s.k) : s.k === k));
  const overSites = (R, list, sym, dur, sfx) => { if (sfx) R.sfx(sfx); return R.anim(dur || 2.8, (c, p, F) => { const z = Math.max(1, 10 / F.Z); list.forEach((s, k) => { for (let i = 0; i < 5; i++) { const t = p * 1.4 - hash(i + k * 7) * .4; if (t > 0 && t < 1) emoji(c, sym, s.x + (hash(i * 3 + k) - .5) * 2 * z, s.y - t * 2.2 * z, .8 * z, 1 - t); } }); }); };
  Object.assign(S, {
    caldo: R => R.anim(3, (c, p, F) => { F.screen(); tint(c, F, '#ff8a30', .28 * fade(p, .2, .8)); c.strokeStyle = 'rgba(255,240,200,.5)'; c.lineWidth = 2;
      for (let i = 0; i < 14; i++) { const y = hash(i) * F.h; c.beginPath(); for (let x = 0; x <= F.w; x += 20) c.lineTo(x, y + Math.sin(x / 40 + p * 12 + i) * 6); c.globalAlpha = .6 * fade(p, .2, .8); c.stroke(); } c.globalAlpha = 1; }),
    primavera: (R, G) => { R.sfx('berryGrow'); return R.anim(3, (c, p, F) => { F.screen(); for (let i = 0; i < 40; i++) { const x = (hash(i) * F.w + p * 120 + Math.sin(p * 6 + i) * 20) % F.w, y = ((hash(i + 9) + p * .9) % 1) * F.h; emoji(c, '🌸', x, y, 16, fade(p, .15, .85)); } }); },
    sabbia: R => R.anim(3, (c, p, F) => { F.screen(); tint(c, F, '#d9b36a', .38 * fade(p, .2, .8)); c.strokeStyle = 'rgba(240,215,160,.7)'; c.lineWidth = 2;
      for (let i = 0; i < 40; i++) { const y = hash(i) * F.h, x = ((hash(i + 5) + p * 2) % 1.2 - .1) * F.w; c.globalAlpha = fade(p, .15, .85); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 50, y + 4); c.stroke(); } c.globalAlpha = 1; }),
    strade: R => R.anim(3, (c, p, F) => { F.screen(); tint(c, F, '#2a5f9a', .25 * fade(p, .2, .8)); rainScreen(c, F, p, 180, '#cfe8ff', .7 * fade(p, .15, .85)); }),
    fiera: (R, G) => overSites(R, sitesK(G, ['cap', 'citta']), '🧪', 3, 'potion'),
    carovana: (R, G) => { R.sfx('coins'); const caps = sitesK(G, 'cap'); return R.anim(3.2, (c, p, F) => { const z = Math.max(1, 10 / F.Z); caps.forEach((s, k) => emoji(c, '🐫', s.x - 4 * z + easeOut(Math.min(1, p * 1.3)) * 4 * z, s.y + .8 * z + Math.abs(Math.sin(p * 18)) * -.2 * z, 1.4 * z, fade(p, .1, .85))); }); },
    eruzione: R => { R.shake(12, 2); R.sfx('erupt'); return R.anim(2.6, (c, p, F) => { F.screen(); tint(c, F, '#ff3d00', .3 * fade(p, .1, .7)); }); },
    corsa: (R, G) => overSites(R, sitesK(G, 'cap'), '💰', 3, 'coins'),
    vena: (R, G) => overSites(R, sitesK(G, 'min'), '✨', 3, 'mine'),
    maremoto: R => { R.shake(10, 2.2); R.sfx('bombBoom', {}, .4); return R.anim(3.2, (c, p, F) => { F.screen(); const x = (-.05 + p * 1.3) * F.w; const g = c.createLinearGradient(x - 220, 0, x, 0); g.addColorStop(0, 'rgba(40,110,200,0)'); g.addColorStop(.8, 'rgba(60,140,230,.55)'); g.addColorStop(1, 'rgba(235,250,255,.85)'); c.fillStyle = g; c.fillRect(x - 220, 0, 220, F.h); }); },
    epidemia: (R, G) => { R.sfx('death'); const armies = G.units.filter(u => u.g && u.t === 'S'); return R.anim(2.8, (c, p, F) => { F.screen(); tint(c, F, '#4f8a1e', .22 * fade(p, .2, .8)); F.world(); const z = Math.max(1, 10 / F.Z); armies.slice(0, 40).forEach((u, k) => { for (let i = 0; i < 3; i++) { const t = p * 1.4 - hash(i + k) * .4; if (t > 0 && t < 1) dot(c, u.x + (hash(k * 5 + i) - .5) * z, u.y - t * 1.5 * z, .15 * z, '#7bd13a', 1 - t); } }); }); },
    aurora: R => R.anim(3.4, (c, p, F) => { F.screen(); for (let b = 0; b < 3; b++) { const g = c.createLinearGradient(0, 0, 0, F.h * .6); g.addColorStop(0, ['rgba(80,255,170,0)', 'rgba(140,110,255,0)', 'rgba(80,220,255,0)'][b]); g.addColorStop(.5, ['rgba(80,255,170,.35)', 'rgba(140,110,255,.3)', 'rgba(80,220,255,.3)'][b]); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = fade(p, .2, .8); c.fillStyle = g; c.beginPath(); c.moveTo(0, F.h * .1 * b); for (let x = 0; x <= F.w; x += 20) c.lineTo(x, F.h * (.12 + .08 * b) + Math.sin(x / 90 + p * 4 + b) * 30); c.lineTo(F.w, 0); c.lineTo(0, 0); c.fill(); } c.globalAlpha = 1; }),
    // 🧪 👑 Regni (js/eventi.js)
    nevicata: R => R.anim(3, (c, p, F) => { F.screen(); tint(c, F, '#dfeaf5', .3 * fade(p, .2, .8)); for (let i = 0; i < 120; i++) dot(c, (hash(i) * F.w + Math.sin(p * 6 + i) * 18 + F.w) % F.w, ((hash(i + 9) + p * (.6 + hash(i + 3) * .6)) % 1) * F.h, 2 + hash(i + 5) * 3, '#fff', fade(p, .15, .85)); }),
    raccolto: (R, G) => overSites(R, sitesK(G, ['cap', 'citta']), '🌾', 3, 'berryGrow'),
    mercanti: (R, G) => overSites(R, sitesK(G, ['cap', 'citta']), '🛒', 3, 'coins'),
    profughi: (R, G) => overSites(R, sitesK(G, ['cap', 'citta']), '👥', 3, 'coins'),
    predicatore: (R, G) => overSites(R, sitesK(G, ['cap', 'citta']), '📢', 3, 'capLost'),
    carestia: R => { R.sfx('capLost'); return R.anim(3, (c, p, F) => { F.screen(); tint(c, F, '#b5762a', .35 * fade(p, .2, .8)); emoji(c, '🥀', F.w / 2, F.h * .4, 90, fade(p, .2, .8)); }); },
    crollo: R => { R.sfx('capLost'); return R.anim(2.8, (c, p, F) => { F.screen(); tint(c, F, '#7a0f0f', .25 * fade(p, .2, .8)); emoji(c, '📉', F.w / 2, F.h * .4, 90, fade(p, .2, .8)); }); }
  });
  function coinsAway(R, at) { R.sfx('coins'); return R.anim(2.4, (c, p) => { for (let i = 0; i < 8; i++) { const t = p * 1.3 - hash(i) * .3; if (t > 0 && t < 1) emoji(c, '🪙', at[0] + (hash(i + 2) - .5) * 1.2 + t * 2.5, at[1] - t * 2.5, .7, 1 - t); } }); }
  function snow(R, at, big) {
    if (big) { R.sfx('crumble'); R.shake(10, 1.5); }
    return R.anim(2.8, (c, p) => {
      fall(c, at[0], at[1], p, big ? 60 : 36, .15, '#ffffff', big ? 4 : 3, big ? .2 : .12);
      if (big) { const w = easeOut(p) * 5; c.fillStyle = 'rgba(255,255,255,' + .55 * fade(p, .2, .7) + ')'; c.beginPath(); c.ellipse(at[0] - 2 + w * .6, at[1] - 1 + w * .3, w * .6, w * .35, .5, 0, TAU); c.fill(); }
    });
  }
  function splash(R, at, ship) {
    R.sfx('death', {}, .6);
    return R.anim(2.6, (c, p) => {
      for (let i = 0; i < 3; i++) { const r = Math.max(0, p * 1.4 - i * .25) * 1.8; c.strokeStyle = 'rgba(255,255,255,' + Math.max(0, .9 - r / 2) + ')'; c.lineWidth = .08; c.beginPath(); c.ellipse(at[0], at[1], r, r * .55, 0, 0, TAU); c.stroke(); }
      for (let i = 0; i < 10; i++) { const t = p * 1.3 - hash(i) * .3; if (t > 0 && t < 1) dot(c, at[0] + (hash(i + 1) - .5), at[1] - t * 1.2, .07, '#e8f6ff', 1 - t); }
      if (ship) emoji(c, '⚓', at[0], at[1] + p * .8, .9, 1 - p);
    });
  }

  // Animazione della carta: la telecamera va sull'evento (o mostra tutta la mappa), poi torna dov'era
  DM.cardFx = function (G, card) {
    const name = DM.cardFxName(card), fn = S[name];
    if (!fn || !DM.FX || !DM.FX.on) return Promise.resolve();
    const global = GLOBAL.includes(name);
    if (name === 'gelo') card.river = DM.someRiver(G);
    const cam = DM.camera && DM.camera.save();
    if (DM.camera) { if (global) DM.camera.all(); else if (name === 'gelo' && card.river) DM.camera.at(card.river[0], card.river[1], 14); else if (card.at) DM.camera.at(card.at[0], card.at[1], 30); }
    return DM.FX.play(async R => { await fn(R, G, card); }, () => { if (DM.camera && cam) DM.camera.restore(cam); if (DM.redraw) DM.redraw(); });
  };
  // un punto di fiume o lago (il più vicino al centro della mappa)
  DM.someRiver = function (G) {
    let best = null, bd = Infinity;
    for (let y = 2; y < DM.H - 2; y += .5) for (let x = 2; x < DM.W - 2; x += .5) if (DM.bAt(G, x, y) === 'F') { const d = Math.hypot(x - DM.W / 2, y - DM.H / 2); if (d < bd) { bd = d; best = [x, y]; } }
    return best || [DM.W / 2, DM.H / 2];
  };

  // ---------- il "meteo" che resta sulla mappa ----------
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
  // fiumi e laghi ghiacciati
  DM.iceLayer = G => layer(G, 'ice', (d, cells, w, h) => {
    const F = DM.BIOMES.indexOf('F');
    for (let i = 0; i < cells.length; i++) if (cells[i] === F) { const x = i % w, y = (i / w) | 0, n = hash(x * 3.1 + y * 7.7); d[i * 4] = 220 + n * 30; d[i * 4 + 1] = 240 + n * 15; d[i * 4 + 2] = 255; d[i * 4 + 3] = 235; }
  });
  // il mare in tempesta: più scuro
  const stormLayer = G => layer(G, 'storm', (d, cells, w) => {
    const S2 = DM.BIOMES.indexOf('S');
    for (let i = 0; i < cells.length; i++) if (cells[i] === S2) { d[i * 4] = 15; d[i * 4 + 1] = 30; d[i * 4 + 2] = 50; d[i * 4 + 3] = 110; }
  });
  // la notte: buio, con la luce attorno alle città (più grande) e agli accampamenti (più piccola)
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
  // pioggia, nebbia e vento che si muovono: disegnati a ogni fotogramma sopra la mappa (t in secondi)
  DM.FX.ambientDraw = function () {
    const G = DM.game;
    if (!G || !DM.eventsOn || !DM.eventsOn(G) || !DM.eventOn || G.phase !== 'play' || (document.getElementById('game') || {}).hidden) return null;
    const on = k => DM.eventOn(G, k), rain = on('pioggia'), fog = on('nebbia'), wind = on('vento'), snowing = on('nevicata');
    if (!rain && !fog && !wind && !snowing) return null;
    const W = DM.W, H = DM.H;
    return (cx, t, F) => {
      const px = 1 / F.Z;
      if (rain) {   // le gocce cadono in diagonale e ricominciano dall'alto
        cx.fillStyle = 'rgba(30,50,70,.13)'; cx.fillRect(0, 0, W, H);
        cx.strokeStyle = 'rgba(200,230,255,.55)'; cx.lineWidth = Math.max(.03, 1.2 * px); cx.beginPath();
        const L = Math.max(.35, 14 * px);
        for (let i = 0; i < 700; i++) {
          const sp = 9 + hash(i + 77) * 5, y = ((hash(i + 900) * H + t * sp) % (H + 1)) - .5, x = (hash(i + 500) * W - t * sp * .3) % W;
          const xx = x < 0 ? x + W : x;
          cx.moveTo(xx, y); cx.lineTo(xx - L * .3, y + L);
        }
        cx.stroke();
      }
      if (snowing) {   // 🧪 👑 Regni: i fiocchi scendono piano
        cx.fillStyle = 'rgba(225,235,245,.18)'; cx.fillRect(0, 0, W, H); cx.fillStyle = 'rgba(255,255,255,.9)'; cx.beginPath();
        for (let i = 0; i < 500; i++) { const y = (hash(i + 900) * H + t * (1.2 + hash(i + 77))) % H, x = (hash(i + 500) * W + Math.sin(t + i) * .3 + W) % W, r = Math.max(.05, (1 + hash(i) * 1.2) * px); cx.moveTo(x + r, y); cx.arc(x, y, r, 0, TAU); }
        cx.fill();
      }
      if (fog) {   // i banchi di nebbia scivolano piano e "respirano"
        for (let i = 0; i < 40; i++) {
          const x = ((hash(i + 300) * (W + 10) + t * (.25 + hash(i + 330) * .25)) % (W + 10)) - 5, y = hash(i + 310) * H + Math.sin(t * .3 + i) * .6;
          const r = (3 + hash(i + 320) * 5) * (1 + .08 * Math.sin(t * .5 + i * 2));
          const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(235,240,245,.5)'); g.addColorStop(1, 'rgba(235,240,245,0)');
          cx.fillStyle = g; cx.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
      }
      if (wind) {   // folate che attraversano la mappa
        cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = Math.max(.05, 1.6 * px); cx.lineCap = 'round';
        for (let i = 0; i < 50; i++) {
          const sp = 4 + hash(i + 95) * 3, x = ((hash(i + 70) * (W + 6) + t * sp) % (W + 6)) - 3, y = hash(i + 80) * H, Lw = 1 + hash(i + 90) * 1.5;
          cx.globalAlpha = .4 + .4 * Math.sin(t * 2 + i);
          cx.beginPath(); cx.moveTo(x, y); cx.quadraticCurveTo(x + Lw / 2, y - .25, x + Lw, y); cx.stroke();
        }
        cx.globalAlpha = 1;
      }
    };
  };
  // disegnato da render.js sopra tutto (cx in centimetri; px = un pixel in cm)
  DM.drawWeather = function (cx, G, px) {
    if (!DM.eventsOn || !DM.eventsOn(G) || !DM.eventOn) return;
    const on = k => DM.eventOn(G, k), W = DM.W, H = DM.H;
    if (on('caldo')) { cx.save(); cx.imageSmoothingEnabled = false; cx.drawImage(layer(G, 'melt', (d, cells) => { const I = DM.BIOMES.indexOf('I'); for (let i = 0; i < cells.length; i++) if (cells[i] === I) { d[i * 4] = 74; d[i * 4 + 1] = 134; d[i * 4 + 2] = 197; d[i * 4 + 3] = 255; } }), 0, 0, W, H); cx.restore(); }
    if (on('sabbia')) { cx.save(); cx.imageSmoothingEnabled = false; cx.drawImage(layer(G, 'sand', (d, cells) => { const D2 = DM.BIOMES.indexOf('D'); for (let i = 0; i < cells.length; i++) if (cells[i] === D2) { d[i * 4] = 200; d[i * 4 + 1] = 150; d[i * 4 + 2] = 80; d[i * 4 + 3] = 120; } }), 0, 0, W, H); cx.restore(); }
    if (on('aurora')) { cx.save(); cx.imageSmoothingEnabled = false; cx.drawImage(layer(G, 'aurora', (d, cells) => { const T2 = DM.BIOMES.indexOf('T'), H2 = DM.BIOMES.indexOf('H'); for (let i = 0; i < cells.length; i++) if (cells[i] === T2 || cells[i] === H2) { d[i * 4] = 90; d[i * 4 + 1] = 255; d[i * 4 + 2] = 180; d[i * 4 + 3] = 70; } }), 0, 0, W, H); cx.restore(); }
    if (on('gelo')) { cx.save(); cx.imageSmoothingEnabled = false; cx.globalAlpha = .9; cx.drawImage(DM.iceLayer(G), 0, 0, W, H); cx.restore(); }
    if (on('tempesta')) { cx.save(); cx.imageSmoothingEnabled = false; cx.drawImage(stormLayer(G), 0, 0, W, H); cx.strokeStyle = 'rgba(255,255,255,.5)'; cx.lineWidth = Math.max(.04, 1.2 * px);
      for (let i = 0; i < 260; i++) { const x = hash(i) * W, y = hash(i + 1) * H; if (DM.bAt(G, x, y) !== 'S') continue; cx.beginPath(); cx.arc(x, y + .15, .2, Math.PI * 1.15, Math.PI * 1.85); cx.stroke(); } cx.restore(); }
    if (on('notte')) {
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
    }
  };
})(globalThis.DM = globalThis.DM || {});
