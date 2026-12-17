// Damamondo – 🧪 👑 Regni: i Campi e gli Allevamenti, gli edifici piccoli che si mettono dallo zoom (🌾 Costruisci).
// Per ora si mettono e si tolgono soltanto: il cibo arriva dopo. Nessun DOM qui (il disegno usa solo il canvas che riceve).
(function (DM) {
  'use strict';
  // misure in cm della mappa normale, prezzo in soldi (decisi il 16-17 dicembre)
  DM.FIELD = { campo: { w: .15, h: .1, m: 2000, name: 'Campo' }, all: { w: .2, h: .15, m: 3000, name: 'Allevamento' } };
  DM.FIELD_LINK = .3;   // entro 0,3 cm da una tua strada o da un tuo edificio: è collegato
  // cosa si coltiva e cosa si alleva in ogni bioma
  DM.FIELD_CROP = {
    P: ['grano', '🌾'], M: ['patate', '🥔'], L: ['riso', '🍚'], G: ['frutta', '🍌'], D: ['datteri', '🌴'], V: ['uva', '🍇']
  };
  DM.FIELD_ANIMAL = {
    P: ['mucche', '🐄'], M: ['pecore e capre', '🐑'], D: ['cammelli e capre', '🐪'], T: ['renne', '🦌'], L: ['bufali', '🐃'], G: ['galline', '🐔']
  };
  DM.FIELD_TOWN = ['maiali e galline', '🐖'];   // un Allevamento vicino a una tua Città o alla Capitale
  const SITE_R = { cap: .46, citta: .34, acc: .2 };
  const siteR = s => SITE_R[s.k] || .17;

  // i punti del rettangolo (angoli, metà dei lati, centro): per controllare il terreno sotto
  function pts(x, y, w, h, a, n) {
    const c = Math.cos(a), s = Math.sin(a), out = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const u = (i / n - .5) * w, v = (j / n - .5) * h;
      out.push([x + u * c - v * s, y + u * s + v * c]);
    }
    return out;
  }
  // distanza di un punto dal rettangolo (0 se è dentro)
  function rectDist(f, px, py) {
    const c = Math.cos(-f.a), s = Math.sin(-f.a), dx = px - f.x, dy = py - f.y;
    const u = dx * c - dy * s, v = dx * s + dy * c;
    return Math.hypot(Math.max(0, Math.abs(u) - f.w / 2), Math.max(0, Math.abs(v) - f.h / 2));
  }
  const segDist = (x, y, q) => {
    const dx = q[2] - q[0], dy = q[3] - q[1], L = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (y - q[1]) * dy) / L));
    return Math.hypot(x - q[0] - t * dx, y - q[1] - t * dy);
  };
  // distanza tra un segmento e il rettangolo (abbastanza precisa: punti lungo il segmento e lungo il bordo)
  function segRectDist(f, q) {
    let d = Infinity;
    const L = Math.hypot(q[2] - q[0], q[3] - q[1]), n = Math.max(2, Math.ceil(L / .01));
    for (let i = 0; i <= n; i++) d = Math.min(d, rectDist(f, q[0] + (q[2] - q[0]) * i / n, q[1] + (q[3] - q[1]) * i / n));
    pts(f.x, f.y, f.w, f.h, f.a, 6).forEach(p => { d = Math.min(d, segDist(p[0], p[1], q)); });
    return d;
  }
  // due rettangoli girati si toccano? (assi separatori)
  function overlap(A, B, gap) {
    const corners = R => pts(R.x, R.y, R.w + gap, R.h + gap, R.a, 1);
    const ca = corners(A), cb = corners(B);
    for (const R of [A, B]) for (const ang of [R.a, R.a + Math.PI / 2]) {
      const c = Math.cos(ang), s = Math.sin(ang), pa = ca.map(p => p[0] * c + p[1] * s), pb = cb.map(p => p[0] * c + p[1] * s);
      if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
    }
    return true;
  }
  const roadSegs = (G, o) => {
    const out = [];
    (G.roads || []).forEach(r => { if (o === undefined || r.o === o) (r.parts || [[r.x1, r.y1, r.x2, r.y2]]).forEach(q => out.push(q)); });
    return out;
  };
  const biome = (G, x, y) => DM.zoomBiome ? DM.zoomBiome(G, x, y) : DM.bAt(G, x, y);
  // il cibo del campo: dal bioma sotto il centro; l'Allevamento vicino a una tua Città o alla Capitale ha maiali e galline
  DM.fieldFood = function (G, k, x, y, o) {
    const b = biome(G, x, y);
    if (k === 'all') {
      const town = G.sites.some(s => s.o === o && (s.k === 'cap' || s.k === 'citta') && Math.hypot(s.x - x, s.y - y) < siteR(s) + .5);
      return town && DM.FIELD_ANIMAL[b] ? DM.FIELD_TOWN : DM.FIELD_ANIMAL[b] || null;
    }
    return DM.FIELD_CROP[b] || null;
  };
  // è collegato? entro 0,3 cm da una tua strada o dal bordo di un tuo edificio
  DM.fieldLinked = function (G, f) {
    if (!f.w) f = DM.fieldRect(f);
    const o = f.o, L = DM.FIELD_LINK;
    if (roadSegs(G, o).some(q => segRectDist(f, q) <= L)) return true;
    return G.sites.some(s => s.o === o && rectDist(f, s.x, s.y) - siteR(s) <= L);
  };
  // si può mettere qui? → { err } oppure { linked, food }
  DM.fieldCheck = function (G, k, x, y, a) {
    const F = DM.FIELD[k];
    if (!F) return { err: 'Che cosa vuoi costruire?' };
    if (!G.regni) return { err: 'I Campi ci sono solo in Regni.' };
    if (G.phase !== 'play') return { err: 'Prima comincia la partita.' };
    const f = { x, y, a: a || 0, w: F.w, h: F.h, o: G.p, k };
    const P = pts(x, y, F.w, F.h, f.a, 4);
    for (const [px, py] of P) {
      const b = biome(G, px, py);
      if (!b || DM.WATER.includes(b)) return { err: 'Qui c’è l’acqua.' };
      if ('AHIZ'.includes(b)) return { err: 'Su Alta montagna, ghiaccio e lava non si costruisce.' };
      if (k === 'campo' && b === 'T') return { err: 'Nella Tundra fa troppo freddo per coltivare: lì si allevano le renne.' };
      if (k === 'all' && b === 'V') return { err: 'Sulla terra dei vulcani si fanno le vigne, non gli allevamenti.' };
      if (DM.terrAt(G, px, py) !== G.p) return { err: 'Devi costruire dentro il tuo territorio.' };
    }
    const s = G.sites.find(z => rectDist(f, z.x, z.y) < siteR(z) + .02);
    if (s) return { err: 'Troppo vicino a ' + (s.o === G.p ? 'un tuo edificio' : 'un edificio') + ' (' + DM.nameOf(s.k) + ').' };
    if (roadSegs(G).some(q => segRectDist(f, q) < .045)) return { err: 'Così copri la strada: spostalo un po’.' };
    if ((G.bridges || []).concat(G.walls || []).some(r => segRectDist(f, [r.x1, r.y1, r.x2, r.y2]) < .05)) return { err: 'Così copri un ponte o un muro: spostalo un po’.' };
    const other = (G.fields || []).find(z => overlap(f, Object.assign({ w: DM.FIELD[z.k].w, h: DM.FIELD[z.k].h }, z), .01));
    if (other) return { err: 'C’è già ' + (other.k === 'campo' ? 'un Campo' : 'un Allevamento') + ': spostalo un po’.' };
    const food = DM.fieldFood(G, k, x, y, G.p);
    if (!food) return { err: k === 'campo' ? 'Qui non cresce niente.' : 'Qui non si alleva niente.' };
    return { linked: DM.fieldLinked(G, f), food };
  };
  // i soldi: dal tuo edificio più vicino e da quelli collegati a lui con le strade
  function payFrom(G, x, y) {
    const mine = G.sites.filter(s => s.o === G.p && s.inv);
    if (!mine.length) return null;
    const near = mine.reduce((b, s) => Math.hypot(s.x - x, s.y - y) < Math.hypot(b.x - x, b.y - y) ? s : b);
    return { near, invs: [near.inv].concat(DM.roadLinked(G, near).filter(s => s.inv && !DM.roadBlocked(G, s)).map(s => s.inv)) };
  }
  DM.placeField = function (G, k, x, y, a) {
    const c = DM.fieldCheck(G, k, x, y, a);
    if (c.err) return c;
    const F = DM.FIELD[k], P = payFrom(G, x, y);
    if (!P || !DM.pay(P.invs, [{ m: F.m, r: {} }])) {
      return { err: 'Servono ' + DM.fmtN(F.m) + ' soldi ' + (P ? 'in ' + (DM.siteProper ? DM.siteProper(G, P.near) || DM.nameOf(P.near.k) : DM.nameOf(P.near.k)) + ' (il tuo edificio più vicino) o negli edifici collegati a lui con le strade.' : 'in un tuo edificio.') };
    }
    G.fields = G.fields || [];
    const id = G.fields.reduce((m, z) => Math.max(m, z.id), 0) + 1;
    const f = { id, o: G.p, k, x: +x.toFixed(3), y: +y.toFixed(3), a: +(a || 0).toFixed(3), f: c.food[0] };
    G.fields.push(f);
    const what = k === 'campo' ? 'Campo di ' + c.food[0] : 'Allevamento di ' + c.food[0];
    return { f, msg: c.food[1] + ' ' + what + ' costruito (' + DM.fmtN(F.m) + ' soldi).' + (c.linked ? '' : ' Non è collegato: il cibo resterà qui finché non arriva una strada o un Carro.') };
  };
  DM.fieldAt = (G, x, y) => (G.fields || []).slice().reverse().find(f => rectDist(Object.assign({ w: DM.FIELD[f.k].w, h: DM.FIELD[f.k].h }, f), x, y) === 0) || null;
  DM.removeField = function (G, f) {
    if (!f || !G.fields || !G.fields.includes(f)) return 'Non c’è niente da togliere.';
    if (f.o !== G.p) return 'Non è tuo.';
    G.fields = G.fields.filter(z => z !== f);
    return (f.k === 'campo' ? 'Campo' : 'Allevamento') + ' tolto.';
  };
  // l'angolo della strada più vicina (il campo si mette dritto lungo la strada)
  DM.fieldAngle = function (G, x, y) {
    let best = null, bd = .8;
    roadSegs(G, G.p).forEach(q => { const d = segDist(x, y, q); if (d < bd) { bd = d; best = q; } });
    if (!best) return 0;
    let a = Math.atan2(best[3] - best[1], best[2] - best[0]);
    while (a > Math.PI / 2) a -= Math.PI;
    while (a < -Math.PI / 2) a += Math.PI;
    return a;
  };
  DM.fieldRect = f => Object.assign({ w: DM.FIELD[f.k].w, h: DM.FIELD[f.k].h }, f);

  // ---- il disegno (in cm: chi chiama ha già messo la scala) ----
  const CROP_COL = { grano: ['#e4c35a', '#c9a640'], patate: ['#8fae55', '#6f8f3c'], riso: ['#9fd08a', '#79b06a'], frutta: ['#5f9e45', '#3f7a30'], datteri: ['#c8b06a', '#8a9a4a'], uva: ['#7ea24e', '#5b3d6e'] };
  DM.fieldColor = f => f.k === 'all' ? '#93c763' : (CROP_COL[f.f] || CROP_COL.grano)[0];
  // detail: da vicino (solchi, recinto, animali); se no una macchia di colore
  DM.drawField = function (g, f, detail, ghost) {
    const F = DM.FIELD[f.k], w = F.w, h = F.h, col = (DM.PLAYER_COLORS || [])[f.o] || '#888';
    g.save(); g.translate(f.x, f.y); g.rotate(f.a || 0);
    if (ghost) g.globalAlpha = .75;
    if (!detail) {
      g.fillStyle = DM.fieldColor(f); g.fillRect(-w / 2, -h / 2, w, h);
      g.restore(); return;
    }
    if (f.k === 'campo') {
      const c = CROP_COL[f.f] || CROP_COL.grano;
      g.fillStyle = '#7a5a34'; g.fillRect(-w / 2 - .006, -h / 2 - .006, w + .012, h + .012);
      g.fillStyle = c[0]; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = c[1]; g.lineWidth = .006;
      for (let y = -h / 2 + .01; y < h / 2; y += .016) { g.beginPath(); g.moveTo(-w / 2 + .004, y); g.lineTo(w / 2 - .004, y); g.stroke(); }
      if (f.f === 'frutta' || f.f === 'datteri' || f.f === 'uva') {   // alberelli, palme o filari di vite
        for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
          const x = -w / 2 + .015 + i * (w - .03) / 4, y = -h / 2 + .02 + j * (h - .04) / 2;
          g.fillStyle = f.f === 'uva' ? '#5b3d6e' : f.f === 'datteri' ? '#4f7a2e' : '#e0a030';
          g.beginPath(); g.arc(x, y, f.f === 'uva' ? .005 : .008, 0, 7); g.fill();
        }
      }
    } else {
      g.fillStyle = '#93c763'; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = '#7a5a34'; g.lineWidth = .007; g.setLineDash([.016, .009]); g.strokeRect(-w / 2, -h / 2, w, h); g.setLineDash([]);
      g.fillStyle = '#8a5a3a'; g.fillRect(w / 2 - .055, -h / 2 + .012, .045, .032);   // la stalla, col tetto del colore del giocatore
      g.fillStyle = col; g.fillRect(w / 2 - .057, -h / 2 + .01, .049, .011);
      const pal = { mucche: ['#f4f1ea', '#3b3b3b'], 'pecore e capre': ['#f4f1ea', '#8b6d4f'], 'cammelli e capre': ['#c89a5c', '#8b6d4f'], renne: ['#8b6d4f', '#5a4330'], bufali: ['#4a4038', '#2f2a25'], galline: ['#f4f1ea', '#c0392b'], 'maiali e galline': ['#f2a7a7', '#f4f1ea'] }[f.f] || ['#f4f1ea', '#6b4a30'];
      for (let j = 0; j < 7; j++) {
        const ax = -w / 2 + .025 + ((j * 37) % 13) / 13 * (w - .09), ay = -h / 2 + .05 + ((j * 23) % 11) / 11 * (h - .07);
        g.fillStyle = pal[j % 3 ? 0 : 1]; g.beginPath(); g.ellipse(ax, ay, .009, .006, 0, 0, 7); g.fill();
        g.fillStyle = '#333'; g.beginPath(); g.arc(ax + .008, ay, .0025, 0, 7); g.fill();
      }
    }
    g.restore();
  };
  // la zona collegata (0,3 cm dalle strade e dai tuoi edifici): per chi costruisce
  DM.fieldZone = function (G, o) {
    return { segs: roadSegs(G, o), sites: G.sites.filter(s => s.o === o).map(s => [s.x, s.y, siteR(s)]) };
  };

  // un edificio nuovo sopra un campo: il campo sparisce
  const addSite0 = DM.addSite;
  if (addSite0) DM.addSite = function (G, o, k, x, y) {
    const s = addSite0.apply(this, arguments);
    if (G.fields && G.fields.length) G.fields = G.fields.filter(f => rectDist(DM.fieldRect(f), x, y) >= siteR({ k }));
    return s;
  };

  // in Regni le Coltivazioni con le bacche non ci sono (ci sono i Campi), e neanche il Concime che le faceva crescere
  const banned0 = DM.banned;
  DM.banned = (G, k) => (G && G.regni && (k === 'col' || k === 'poz_concime')) || (banned0 ? banned0(G, k) : false);
  const bannedText0 = DM.bannedText;
  DM.bannedText = k => k === 'col' || k === 'poz_concime' ? 'In Regni non ci sono le Coltivazioni con le bacche: si fanno i Campi (🔍 lo zoom, poi 🌾 Costruisci).' : bannedText0 ? bannedText0(k) : '';
})(globalThis.DM = globalThis.DM || {});
