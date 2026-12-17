// Damamondo – 🧪 👑 Regni: i Campi e gli Allevamenti, gli edifici piccoli che si mettono dallo zoom (🌾 Costruisci).
// Per ora si mettono e si tolgono soltanto: il cibo arriva dopo. Nessun DOM qui (il disegno usa solo il canvas che riceve).
(function (DM) {
  'use strict';
  // misure in cm della mappa normale, prezzo in soldi (decisi il 16-17 dicembre)
  DM.FIELD = { campo: { w: .15, h: .1, m: 2000, name: 'Campo' }, all: { w: .2, h: .15, m: 3000, name: 'Allevamento' },
    // 🏗️ gli edifici della città (prima ondata, 17 dicembre): dentro una tua Città o Capitale, uno per tipo
    granaio: { w: .08, h: .06, m: 8000, name: 'Granaio', city: 1, ico: '🏚️', what: 'la scorta della città tiene 18 giri invece di 6' },
    pozzo: { w: .045, h: .045, m: 5000, name: 'Pozzo', city: 1, ico: '🪣', what: 'con il cibo in più la città cresce del 2% a giro invece dell’1%' },
    mercato: { w: .09, h: .07, m: 10000, name: 'Mercato', city: 1, ico: '🛒', what: 'vende da solo il cibo che avanza (100 soldi la tonnellata) invece di buttarlo' }
  };
  DM.CITY_B = ['granaio', 'pozzo', 'mercato'];
  const isCityB = k => !!(DM.FIELD[k] && DM.FIELD[k].city);
  DM.isCityB = isCityB;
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
  // il nome di quello che metti: «Campo di grano», «Allevamento di mucche», «Granaio»
  DM.fieldLabel = (k, food) => isCityB(k) ? DM.FIELD[k].name : (k === 'campo' ? 'Campo di ' : 'Allevamento di ') + food;
  // la città che c'è intorno (una tua Città o la Capitale, con dentro il punto)
  const CITY_IN = { cap: .44, citta: .32 }, PLAZA = { cap: .1, citta: .075 };
  const cityAt = (G, x, y, o) => G.sites.find(s => (o === undefined || s.o === o) && CITY_IN[s.k] && Math.hypot(s.x - x, s.y - y) < CITY_IN[s.k]) || null;
  DM.cityOfField = (G, f) => f.c !== undefined ? DM.siteById(G, f.c) : null;
  // gli edifici di una città (granaio, pozzo, mercato…)
  DM.cityHas = (G, s, k) => !!(s && (G.fields || []).some(f => f.k === k && f.c === s.id));
  // gli edifici della città seguono la città: chi la conquista li prende, se è distrutta spariscono
  function syncCity(G) {
    if (!G.fields) return;
    G.fields = G.fields.filter(f => {
      if (!isCityB(f.k)) return true;
      const s = DM.siteById(G, f.c);
      if (!s || !CITY_IN[s.k]) return false;
      f.o = s.o; return true;
    });
  }
  DM.syncCity = syncCity;
  DM.fieldRectDist = (f, x, y) => rectDist(DM.fieldRect(f), x, y);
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
    if (F.city) return cityCheck(G, k, f, P);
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
  // 🏗️ un edificio della città: tutto dentro una tua Città o Capitale, fuori dalla piazza, uno per tipo
  function cityCheck(G, k, f, P) {
    const s = cityAt(G, f.x, f.y, G.p);
    if (!s) return { err: 'Il ' + DM.FIELD[k].name + ' va dentro una tua Città o la tua Capitale.' };
    for (const [px, py] of P) {
      const b = biome(G, px, py);
      if (!b || DM.WATER.includes(b)) return { err: 'Qui c’è l’acqua.' };
      if (Math.hypot(px - s.x, py - s.y) > CITY_IN[s.k]) return { err: 'Esce dalla città: avvicinalo al centro.' };
    }
    const hl = DM.hallOf(s);
    if (rectDist(f, hl[0], hl[1]) < PLAZA[s.k] + .01) return { err: 'Così copri la piazza: allontanalo un po’.' };
    if (DM.cityHas(G, s, k)) return { err: 'Questa città ha già il suo ' + DM.FIELD[k].name + '.' };
    if (roadSegs(G).some(q => segRectDist(f, q) < .04)) return { err: 'Così copri la strada: spostalo un po’.' };
    const other = (G.fields || []).find(z => overlap(f, DM.fieldRect(z), .008));
    if (other) return { err: 'C’è già ' + (isCityB(other.k) ? 'il ' + DM.FIELD[other.k].name : other.k === 'campo' ? 'un Campo' : 'un Allevamento') + ': spostalo un po’.' };
    return { linked: true, food: [DM.FIELD[k].name, DM.FIELD[k].ico], city: s };
  }
  // ======== 🏛️ il Municipio (17 dicembre): arriva gratis con la città; dove lo sposti, la piazza lo segue ========
  // Per le regole la città resta dov'è: cambia solo com'è fatta dentro (piazza, vie, case, dove c'è posto per gli edifici).
  DM.HALL_MOVE = 2000;   // spostarlo: gratis la prima volta, poi 2.000 soldi
  DM.PLAZA_R = PLAZA;
  DM.hallOf = s => s && s.mz ? [s.x + s.mz[0], s.y + s.mz[1]] : [s.x, s.y];
  // il nome: nella Capitale Palazzo (Castello nel Medioevo, Reggia nell'Antichità), nelle Città Municipio
  DM.hallName = s => s.k !== 'cap' ? 'Municipio' : DM.isMedioevo && DM.isMedioevo() ? 'Castello' : DM.isAntica && DM.isAntica() ? 'Reggia' : 'Palazzo';
  DM.hallCost = s => s.mzN ? DM.HALL_MOVE : 0;
  DM.hallCheck = function (G, s, x, y) {
    if (!G.regni || !s || !CITY_IN[s.k]) return { err: 'Si sposta solo nelle Città e nella Capitale di Regni.' };
    if (s.o !== G.p) return { err: 'Non è tuo.' };
    const P = PLAZA[s.k];
    if (Math.hypot(x - s.x, y - s.y) + P > CITY_IN[s.k] - .02) return { err: 'La piazza uscirebbe dalla città: avvicinalo al centro.' };
    for (let i = 0; i <= 8; i++) {
      const a = i / 8 * Math.PI * 2, px = x + Math.cos(a) * P * (i ? 1 : 0), py = y + Math.sin(a) * P * (i ? 1 : 0), b = biome(G, px, py);
      if (!b || DM.WATER.includes(b)) return { err: 'Qui la piazza finirebbe nell’acqua.' };
    }
    const f = (G.fields || []).find(z => z.c === s.id && rectDist(DM.fieldRect(z), x, y) < P + .01);
    if (f) return { err: 'Lì c’è il ' + DM.FIELD[f.k].name + ': la piazza non ci sta.' };
    return { ok: 1, cost: DM.hallCost(s) };
  };
  DM.moveHall = function (G, s, x, y) {
    const c = DM.hallCheck(G, s, x, y);
    if (c.err) return c;
    if (c.cost) {
      const P = payFrom(G, s.x, s.y);
      if (!P || !DM.pay(P.invs, [{ m: c.cost, r: {} }])) return { err: 'Servono ' + DM.fmtN(c.cost) + ' soldi in questa città o negli edifici collegati.' };
    }
    s.mz = [+(x - s.x).toFixed(3), +(y - s.y).toFixed(3)];
    if (Math.hypot(s.mz[0], s.mz[1]) < .005) delete s.mz;
    s.mzN = (s.mzN || 0) + 1;
    return { msg: '🏛️ ' + DM.hallName(s) + ' spostato: la piazza l’ha seguito.' + (c.cost ? ' (' + DM.fmtN(c.cost) + ' soldi)' : ' (la prima volta è gratis; le prossime ' + DM.fmtN(DM.HALL_MOVE) + ' soldi)') };
  };
  // il Municipio toccato nello zoom: la piazza
  DM.hallAt = (G, x, y) => G.regni ? G.sites.find(s => CITY_IN[s.k] && Math.hypot(DM.hallOf(s)[0] - x, DM.hallOf(s)[1] - y) < PLAZA[s.k]) || null : null;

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
    if (c.city) f.c = c.city.id;
    G.fields.push(f);
    return { f, msg: c.food[1] + ' ' + DM.fieldLabel(k, c.food[0]) + ' costruito (' + DM.fmtN(F.m) + ' soldi).' + (F.city ? ' ' + F.what[0].toUpperCase() + F.what.slice(1) + '.' : c.linked ? '' : ' Non è collegato: il cibo resterà qui finché non arriva una strada o un Carro.') };
  };
  DM.fieldAt = (G, x, y) => (G.fields || []).slice().reverse().find(f => rectDist(Object.assign({ w: DM.FIELD[f.k].w, h: DM.FIELD[f.k].h }, f), x, y) === 0) || null;
  DM.removeField = function (G, f) {
    if (!f || !G.fields || !G.fields.includes(f)) return 'Non c’è niente da togliere.';
    if (f.o !== G.p) return 'Non è tuo.';
    G.fields = G.fields.filter(z => z !== f);
    return DM.FIELD[f.k].name + ' tolto.';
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
      if (!F.city) { g.fillStyle = DM.fieldColor(f); g.fillRect(-w / 2, -h / 2, w, h); }   // da lontano gli edifici della città non si vedono (c'è il simbolo della città)
      g.restore(); return;
    }
    if (F.city) { drawCityB(g, f.k, w, h, col); g.restore(); return; }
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
  // 🏗️ Granaio (fienile col tetto del giocatore), Pozzo (pietra e acqua), Mercato (bancarelle a righe)
  function drawCityB(g, k, w, h, col) {
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-w / 2 + .006, -h / 2 + .007, w, h);
    if (k === 'granaio') {
      g.fillStyle = '#8a5a3a'; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = col; g.fillRect(-w / 2 + .004, -h / 2 + .004, w - .008, h / 2 - .004);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-w / 2 + .004, 0, w - .008, h / 2 - .004);
      g.strokeStyle = '#4a3020'; g.lineWidth = .003; g.strokeRect(-w / 2, -h / 2, w, h);
      g.fillStyle = '#e4c35a'; g.beginPath(); g.arc(w / 2 - .012, h / 2 - .012, .008, 0, 7); g.fill();   // un covone
    } else if (k === 'pozzo') {
      g.fillStyle = '#9a948a'; g.beginPath(); g.arc(0, 0, w / 2, 0, 7); g.fill();
      g.strokeStyle = '#6b6257'; g.lineWidth = .004; g.stroke();
      g.fillStyle = '#3f86c9'; g.beginPath(); g.arc(0, 0, w / 2 - .009, 0, 7); g.fill();
      g.strokeStyle = '#6d4c2f'; g.lineWidth = .005; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke();   // la trave
    } else {
      g.fillStyle = '#ddd0ad'; g.fillRect(-w / 2, -h / 2, w, h);
      const n = 3, cw = (w - .012) / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
        const x = -w / 2 + .004 + i * (cw + .002), y = -h / 2 + .006 + j * (h / 2);
        for (let st = 0; st < 4; st++) { g.fillStyle = st % 2 ? '#fff' : (i + j) % 2 ? col : '#d9a441'; g.fillRect(x + st * cw / 4, y, cw / 4, h / 2 - .014); }
      }
      g.strokeStyle = '#b9a67c'; g.lineWidth = .003; g.strokeRect(-w / 2, -h / 2, w, h);
    }
  }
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

  // in Regni non ci sono le Coltivazioni con le bacche (ci sono i Campi) e, per ora, le pozioni
  const noRegni = k => k === 'col' || !!(DM.POTIONS && DM.POTIONS[k]);
  const banned0 = DM.banned;
  DM.banned = (G, k) => (G && G.regni && noRegni(k)) || (banned0 ? banned0(G, k) : false);
  const bannedText0 = DM.bannedText;
  DM.bannedText = k => k === 'col' ? 'In Regni non ci sono le Coltivazioni con le bacche: si fanno i Campi (🔍 lo zoom, poi 🌾 Costruisci).'
    : DM.POTIONS && DM.POTIONS[k] ? 'In Regni niente pozioni: più avanti arriveranno cose vere, come i Medici e i Muratori.' : bannedText0 ? bannedText0(k) : '';

  // ======== 🍞 il cibo e le stagioni (decisi col consiglio dei 5, 17 dicembre) ========
  // tonnellate a giro (1 giro = mezzo mese). Una persona mangia circa 1 kg al giorno; una pedina è un reparto (~330 uomini).
  DM.FOOD = {
    eat: .015, pop: { cap: 6000, citta: 3000, acc: 300 }, troop: 5,
    keep: 6, start: 6,                                   // un edificio tiene 6 giri del suo consumo; si comincia con 6 giri di scorta
    keepGranaio: 18, growPozzo: .02, sell: 100,          // col Granaio 18 giri; col Pozzo cresce del 2%; il Mercato: soldi per tonnellata
    campo: { pri: 24, est: 24, aut: 12, inv: 0 },        // un Campo in Pianura (circa 90 ettari)
    biome: { P: 1, M: .8, L: 1.2, V: 1.1 }, flat: { G: 14, D: 10 },   // Giungla e Deserto: niente inverno, uguale tutto l'anno
    all: 6, allT: 10, pesca: 12, pescaInv: 6,          // le renne della Tundra danno di più (10 t)
    hold: { campo: 30, all: 10, allT: 15 },              // il cibo che un campo non collegato tiene al massimo (il resto si perde)
    lose: .05, grow: .01, minPop: .1, hurt: .1, away: 6,
    base: { cap: ['campo', 'campo', 'all'], citta: ['campo', 'all'] }   // i Campi di base (gratis) che arrivano con la città
  };
  const FD = DM.FOOD;
  const SEASON = { pri: ['🌸', 'Primavera'], est: ['☀️', 'Estate'], aut: ['🍂', 'Autunno'], inv: ['❄️', 'Inverno'] };
  const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  // il calendario: si comincia a marzo dell'anno 1; 2 giri al mese, 6 a stagione, 24 all'anno
  DM.regniDate = function (G, r) {
    r = Math.max(1, r === undefined ? G.round || 1 : r);
    const m = 2 + Math.floor((r - 1) / 2), mon = m % 12, year = 1 + Math.floor(m / 12);
    const se = mon >= 2 && mon <= 4 ? 'pri' : mon >= 5 && mon <= 7 ? 'est' : mon >= 8 && mon <= 10 ? 'aut' : 'inv';
    return { mon, year, se, icon: SEASON[se][0], name: SEASON[se][1], label: SEASON[se][0] + ' ' + MONTHS[mon][0].toUpperCase() + MONTHS[mon].slice(1) + ', anno ' + year };
  };
  const seasonOf = (G, r) => DM.regniDate(G, r).se;
  const toWinter = G => { let n = 0; while (n < 24 && seasonOf(G, (G.round || 1) + n) !== 'inv') n++; return n; };
  const POP = k => FD.pop[k] || 0;
  const popSite = s => !!FD.pop[s.k] && !s.par;
  const mainOf = (G, s) => s && s.par ? DM.siteById(G, s.par) || s : s;
  const needOf = s => (s.pop || 0) * FD.eat;
  let G0 = null;   // la partita del turno di cibo (per sapere se la città ha il Granaio)
  const keepOf = s => G0 && DM.cityHas(G0, s, 'granaio') ? FD.keepGranaio : FD.keep;
  const cap = s => needOf(s) * keepOf(s);
  const r1 = v => Math.round(v * 10) / 10;
  DM.fmtT = v => (v >= 100 ? DM.fmtN(Math.round(v)) : String(r1(v)).replace('.', ',')) + ' t';

  // quanto produce un campo in questa stagione
  DM.fieldYield = function (G, f, se) {
    const b = biome(G, f.x, f.y);
    if (f.k === 'all') return b === 'T' ? FD.allT : FD.all;
    if (FD.flat[b]) return FD.flat[b];
    return FD.campo[se] * (FD.biome[b] || 1);
  };
  // le reti: gli edifici con la gente (Capitale, Città, Accampamenti) collegati dalle strade
  function nets(G, o) {
    const out = [], seen = new Set();
    G.sites.filter(s => s.o === o && popSite(s)).forEach(s => {
      if (seen.has(s)) return;
      const list = [s].concat(DM.roadLinked(G, s).map(z => mainOf(G, z)).filter(z => z && z.o === o && popSite(z) && z !== s));
      const uniq = [...new Set(list)];
      uniq.forEach(z => seen.add(z));
      out.push({ sites: uniq, prod: 0, fish: 0, fields: 0 });
    });
    return out;
  }
  const netOf = (N, s) => s && N.find(n => n.sites.includes(s));
  // dove va il cibo di un campo collegato (null: resta nel campo)
  function fieldNet(G, N, f) {
    const R = f.w ? f : DM.fieldRect(f), L = DM.FIELD_LINK;
    let best = null, bd = L;
    G.sites.forEach(s => { if (s.o !== f.o) return; const d = rectDist(R, s.x, s.y) - siteR(s); if (d <= bd) { bd = d; best = s; } });
    if (!best) (G.roads || []).forEach(r => {
      if (r.o !== f.o) return;
      const d = Math.min(...(r.parts || [[r.x1, r.y1, r.x2, r.y2]]).map(q => segRectDist(R, q)));
      if (d <= bd) { bd = d; best = DM.siteById(G, r.a) || DM.siteById(G, r.b); }
    });
    if (!best) return null;
    best = mainOf(G, best);
    return netOf(N, best) || (DM.roadLinked(G, best).map(z => netOf(N, mainOf(G, z))).find(Boolean)) || null;
  }
  // la rete da cui mangia una truppa (vicina a una tua strada o a un tuo edificio), o null se è lontana
  function unitNet(G, N, u) {
    let best = null, bd = DM.FIELD_LINK;
    G.sites.forEach(s => { if (s.o !== u.o) return; const d = Math.hypot(s.x - u.x, s.y - u.y) - siteR(s); if (d <= bd) { bd = d; best = s; } });
    if (!best) (G.roads || []).forEach(r => {
      if (r.o !== u.o) return;
      const d = Math.min(...(r.parts || [[r.x1, r.y1, r.x2, r.y2]]).map(q => segDist(u.x, u.y, q)));
      if (d <= bd) { bd = d; best = DM.siteById(G, r.a) || DM.siteById(G, r.b); }
    });
    if (!best) return null;
    best = mainOf(G, best);
    return netOf(N, best) || (DM.roadLinked(G, best).map(z => netOf(N, mainOf(G, z))).find(Boolean)) || null;
  }
  // i Campi di base: intorno alla città, nei primi posti buoni (gratis)
  function baseFields(G, s) {
    const list = FD.base[s.k];
    if (!list || !G.fields) G.fields = G.fields || [];
    if (!list) return;
    const p0 = G.p; G.p = s.o;
    const R = siteR(s);
    list.forEach(k => {
      for (let r = R + .15; r < R + .9; r += .05) {
        let done = false;
        for (let i = 0; i < 24 && !done; i++) {
          const a = i / 24 * Math.PI * 2 + r * 3, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r, ang = DM.fieldAngle(G, x, y);
          let k2 = k, c = DM.fieldCheck(G, k, x, y, ang);
          if (c.err && k === 'campo' && !(c = DM.fieldCheck(G, k2 = 'all', x, y, ang)).err) { /* dove il Campo non si può (Tundra), un Allevamento */ }
          if (c.err || !c.linked) continue;
          const id = G.fields.reduce((m, z) => Math.max(m, z.id), 0) + 1;
          G.fields.push({ id, o: s.o, k: k2, x: +x.toFixed(3), y: +y.toFixed(3), a: +ang.toFixed(3), f: c.food[0], base: 1 });
          done = true;
        }
        if (done) break;
      }
    });
    G.p = p0;
  }
  // la prima volta (e per le città nuove): gli abitanti, la scorta iniziale, i Campi di base; via le pozioni
  function init(G, o) {
    G.sites.filter(s => s.o === o && popSite(s)).forEach(s => {
      if (s.pop === undefined) { s.pop = POP(s.k); s.cibo = needOf(s) * FD.start; }
      if (!s.bf && FD.base[s.k]) { s.bf = 1; baseFields(G, s); }
    });
    G.sites.filter(s => s.o === o && s.inv).forEach(s => { Object.keys(DM.POTIONS || {}).forEach(k => { delete s.inv.mat[k]; }); });
  }
  // all'inizio del turno di o: i campi producono, le città e le truppe mangiano
  DM.foodTurn = function (G, o) {
    if (!G.regni || G.phase !== 'play' || G.bat) return '';
    init(G, o); syncCity(G); G0 = G;
    const se = seasonOf(G), N = nets(G, o), msgs = [];
    // i campi
    (G.fields || []).filter(f => f.o === o && !isCityB(f.k)).forEach(f => {
      const R = DM.fieldRect(f);
      if (DM.terrAt(G, f.x, f.y) !== o) return;                       // fuori dal tuo territorio non produce
      if (G.units.some(u => u.o !== o && !u.carried && rectDist(R, u.x, u.y) < .05)) { f.rv = 1; return; }   // un nemico sopra: raccolto rovinato
      delete f.rv;
      const y = DM.fieldYield(G, f, se), n = fieldNet(G, N, f);
      if (n) { n.prod += y + (f.st || 0); n.fields++; delete f.st; }
      else f.st = Math.min((f.st || 0) + y, DM.fieldHold(G, f));         // non collegato: il cibo resta nel campo (fino a quando è pieno)
    });
    // la pesca dei Porti
    G.sites.filter(s => s.o === o && s.k === 'porto').forEach(s => {
      const m = mainOf(G, s), n = netOf(N, m) || DM.roadLinked(G, m).map(z => netOf(N, mainOf(G, z))).find(Boolean);
      if (n) n.prod += se === 'inv' ? FD.pescaInv : FD.pesca;
    });
    // le truppe: vicine alla rete mangiano da lì, lontane dalla loro scorta (6 giri)
    const eaters = new Map(), hungryU = [];
    G.units.filter(u => u.o === o && !u.carried).forEach(u => {
      const n = unitNet(G, N, u);
      if (n) { if (!eaters.has(n)) eaters.set(n, []); eaters.get(n).push(u); }
      else {
        const cv = foodCart(G, u);   // 🛒 un Carro di viveri vicino: mangia da lì
        if (cv) { cv.cg.cibo = r1(cv.cg.cibo - FD.troop); u.sc = FD.away; return; }
        u.sc = (u.sc === undefined ? FD.away : u.sc) - 1; if (u.sc < 0) { u.sc = 0; hungryU.push(u); }
      }
    });
    // si mangia: prima la gente, poi le truppe; il resto si divide tra le città della rete (quello che non ci sta si perde)
    N.forEach(n => {
      let tot = n.sites.reduce((t, s) => t + (s.cibo || 0), 0) + n.prod;
      const need = n.sites.reduce((t, s) => t + needOf(s), 0);
      const hungry = tot + 1e-9 < need;
      tot = Math.max(0, tot - need);
      (eaters.get(n) || []).forEach(u => { if (tot >= FD.troop) { tot -= FD.troop; u.sc = FD.away; } else hungryU.push(u); });
      const room = n.sites.reduce((t, s) => t + cap(s), 0), keep = Math.min(tot, room), extra = tot > room + 1e-9;   // scorta piena e cibo in più: la gente cresce
      n.sites.forEach(s => {
        s.cibo = room > 0 ? keep * cap(s) / room : 0;
        if (hungry) {
          const before = s.pop;
          s.pop = Math.max(Math.round(POP(s.k) * FD.minPop), Math.round(s.pop * (1 - FD.lose)));
          s.fame = 1; delete s.grew;
          if (before > s.pop) msgs.push('🍞 Fame a ' + (s.name || DM.nameOf(s.k)) + ': ' + DM.fmtN(before - s.pop) + ' abitanti in meno.');
        } else {
          delete s.fame;
          if (extra) s.pop = Math.ceil(s.pop * (1 + (DM.cityHas(G, s, 'pozzo') ? FD.growPozzo : FD.grow)));
          if (extra) s.grew = 1; else delete s.grew;   // senza limite: il limite è il cibo
        }
      });
      n.lost = tot - keep;
      // 🛒 il Mercato vende il cibo che avanza (invece di buttarlo)
      const mk = n.sites.find(z => DM.cityHas(G, z, 'mercato'));
      if (mk && n.lost >= .5 && mk.inv) {
        const m = Math.round(n.lost * FD.sell);
        mk.inv.mon += m; n.sold = m;
        msgs.push('🛒 Il Mercato di ' + (mk.name || DM.nameOf(mk.k)) + ' vende ' + DM.fmtT(n.lost) + ' di cibo: +' + DM.fmtN(m) + ' soldi.');
      }
    });
    // le truppe affamate perdono vita
    hungryU.forEach(u => { u.fame = 1; u.hp -= Math.ceil((u.mx || DM.TROOPS[u.t].hp) * FD.hurt); });
    G.units.filter(u => u.o === o && !hungryU.includes(u)).forEach(u => { delete u.fame; });
    if (hungryU.length) {
      const dead = DM.cleanupDead ? DM.cleanupDead(G) : [];
      msgs.push('🍞 ' + hungryU.length + (hungryU.length === 1 ? ' truppa ha fame e perde vita' : ' truppe hanno fame e perdono vita') + (dead.length ? ' (' + dead.length + ' morte)' : '') + '.');
    }
    // l'inverno arriva: la scorta basta?
    const w = toWinter(G);
    if (w > 0 && w <= 3) N.forEach(n => {
      const need = n.sites.reduce((t, s) => t + needOf(s), 0), have = n.sites.reduce((t, s) => t + (s.cibo || 0), 0);
      const g = need > 0 ? Math.floor(have / need) : 99, main = n.sites.find(s => s.k === 'cap') || n.sites[0];
      if (g < 6 + w) msgs.push('❄️ Mancano ' + w + (w === 1 ? ' giro' : ' giri') + ' all’inverno: la scorta di ' + (main.name || DM.nameOf(main.k)) + ' basta per ' + g + (g === 1 ? ' giro' : ' giri') + '.');
    });
    if (seasonOf(G) !== seasonOf(G, (G.round || 1) - 1) && G.p === o && o === G.players.findIndex(q => !q.out)) msgs.unshift(DM.regniDate(G).icon + ' Comincia l’' + (seasonOf(G) === 'est' ? 'estate' : seasonOf(G) === 'aut' ? 'autunno' : seasonOf(G) === 'inv' ? 'inverno' : 'primavera') + '.');
    if (DM.isBot && DM.isBot(G, o)) botFarm(G, o);
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  DM.fieldHold = (G, f) => f.k === 'all' ? (biome(G, f.x, f.y) === 'T' ? FD.hold.allT : FD.hold.all) : FD.hold.campo;
  // ======== 🛒 il Carro con il cibo (17 dicembre): 1 punto di carico = 2 t; un Carro pieno porta 40 t ========
  FD.perPoint = 2; FD.cartNear = 1; FD.fieldReach = .3;
  const cargoPts0 = DM.cargoPts;
  if (cargoPts0) DM.cargoPts = g => cargoPts0(g) + (g && g.cibo > 0 ? Math.ceil(g.cibo / FD.perPoint - 1e-9) : 0);
  // quante tonnellate ci stanno ancora nel mezzo
  DM.foodRoom = c => {
    const g = c.cg || { mon: 0, mat: {} }, cur = g.cibo || 0, pts = DM.cargoPts(g) - (cur > 0 ? Math.ceil(cur / FD.perPoint - 1e-9) : 0);
    return Math.max(0, (DM.CARGO_CAP[c.t] - pts) * FD.perPoint - cur);
  };
  const cg = c => c.cg || (c.cg = { mon: 0, mat: {} });
  const fmtQ = q => DM.fmtT(r1(q));
  // un tuo mezzo con il cibo vicino a una truppa lontana da casa (anche il Carro stesso)
  function foodCart(G, u) {
    return G.units.find(c => c.o === u.o && !c.carried && c.cg && c.cg.cibo >= FD.troop && Math.hypot(c.x - u.x, c.y - u.y) <= FD.cartNear) || null;
  }
  DM.foodCart = foodCart;
  const okCart = (G, c) => G.regni && c && DM.CARGO_CAP[c.t] && c.o === G.p;
  // carica dalla scorta di una tua città (o Accampamento)
  DM.loadFood = function (G, c, site, qty) {
    if (!okCart(G, c)) return 'Serve un tuo mezzo che porta merci.';
    const s = mainOf(G, site);
    if (!s || s.o !== c.o || !popSite(s)) return 'Il cibo si carica dalla scorta delle tue città.';
    if (Math.hypot(c.x - s.x, c.y - s.y) > FD.cartNear) return 'Il veicolo deve essere entro 1 cm dalla città.';
    const n = r1(Math.min(s.cibo || 0, DM.foodRoom(c), qty > 0 ? qty : Infinity));
    if (n < .1) return 'Non c’è spazio (o niente cibo da caricare).';
    s.cibo -= n; cg(c).cibo = r1((c.cg.cibo || 0) + n);
    return 'Caricate ' + fmtQ(n) + ' di cibo.';
  };
  // scarica nella scorta di una città (tua o di un altro: un regalo o la sua parte di uno scambio), fin dove ci sta
  DM.unloadFood = function (G, c, site, qty) {
    if (!c || !c.cg || !(c.cg.cibo > 0) || c.o !== G.p) return 'Niente cibo da scaricare.';
    const s = mainOf(G, site);
    if (!s || !popSite(s) || s.pop === undefined) return 'Il cibo si scarica in una Città, una Capitale o un Accampamento.';
    if (Math.hypot(c.x - s.x, c.y - s.y) > FD.cartNear) return 'Il veicolo deve essere entro 1 cm dalla città.';
    G0 = G;
    const room = Math.max(0, cap(s) - (s.cibo || 0)), n = r1(Math.min(c.cg.cibo, room, qty > 0 ? qty : Infinity));
    if (n < .1) return 'La scorta di questa città è piena' + (DM.cityHas(G, s, 'granaio') ? '.' : ' (un Granaio ne tiene di più).');
    c.cg.cibo = r1(c.cg.cibo - n); s.cibo = (s.cibo || 0) + n;
    return (s.o !== c.o ? '🎁 Consegnate a ' + G.names[s.o] + ' ' : 'Scaricate ') + fmtQ(n) + ' di cibo' + (c.cg.cibo > 0 ? ' (la scorta è piena: ' + fmtQ(c.cg.cibo) + ' restano sul Carro).' : '.');
  };
  // carica il cibo di un tuo campo non collegato (il Carro entro 0,3 cm dal campo)
  DM.fieldsNear = (G, c) => (G.fields || []).filter(f => f.o === c.o && !isCityB(f.k) && f.st > 0 && rectDist(DM.fieldRect(f), c.x, c.y) <= FD.fieldReach);
  DM.loadFieldFood = function (G, c) {
    if (!okCart(G, c)) return 'Serve un tuo mezzo che porta merci.';
    const list = DM.fieldsNear(G, c);
    if (!list.length) return 'Vicino (entro 0,3 cm) non ci sono tuoi campi con del cibo dentro.';
    let tot = 0;
    list.forEach(f => { const n = r1(Math.min(f.st, DM.foodRoom(c))); if (n <= 0) return; f.st = r1(f.st - n); if (f.st <= 0) delete f.st; cg(c).cibo = r1((c.cg.cibo || 0) + n); tot += n; });
    return tot > 0 ? 'Caricate dai campi ' + fmtQ(tot) + ' di cibo.' : 'Il Carro è pieno.';
  };
  // «Scarica tutto» scarica anche il cibo (se l'edificio ha una scorta)
  const unload0 = DM.unloadCargo;
  if (unload0) DM.unloadCargo = function (G, c, site, m, qty) {
    const food = G && G.regni && !m && c && c.cg && c.cg.cibo > 0;
    const r = unload0.apply(this, arguments);
    if (!food) return r;
    const s = mainOf(G, site);
    if (!s || !popSite(s)) return r;
    const f = DM.unloadFood(G, c, s);
    return r === 'Niente da scaricare.' ? f : r + ' ' + f;
  };

  // per lo schermo: la scorta di un edificio (in giri) e il resto
  DM.foodInfo = function (G, s) {
    s = mainOf(G, s);
    if (!G.regni || !s || !popSite(s) || s.pop === undefined) return null;
    G0 = G;
    const N = nets(G, s.o), n = netOf(N, s), se = seasonOf(G);
    let prod = 0;
    (G.fields || []).filter(f => f.o === s.o && !isCityB(f.k) && DM.terrAt(G, f.x, f.y) === s.o).forEach(f => { if (fieldNet(G, N, f) === n) prod += DM.fieldYield(G, f, se); });
    const need = n.sites.reduce((t, z) => t + needOf(z), 0), have = n.sites.reduce((t, z) => t + (z.cibo || 0), 0);
    const giri = need > 0 ? Math.floor(have / need) : 99;
    return { pop: s.pop, base: POP(s.k), cibo: s.cibo || 0, need: needOf(s), giri, prod, netNeed: need, many: n.sites.length, fame: !!s.fame, cresce: !!s.grew, keep: keepOf(s), edifici: DM.CITY_B.filter(k => DM.cityHas(G, s, k)), col: giri >= 6 ? '#1f9a43' : giri >= 3 ? '#c98a0c' : '#d9342b' };
  };
  // la rendita dipende dagli abitanti (una città affamata perde gente, e quindi soldi)
  // (con più gente cresce più piano: il doppio degli abitanti = una volta e mezza i soldi)
  DM.incomeMul = (G, s) => { if (!G.regni || s.pop === undefined || !POP(s.k)) return 1; const r = s.pop / POP(s.k); return r <= 1 ? r : 1 + (r - 1) / 2; };
  DM.unitFoodText = function (G, u) {
    if (!G.regni || u.carried) return '';
    const n = unitNet(G, nets(G, u.o), u);
    const load = '';
    if (!n && foodCart(G, u)) return load + ' · 🍞 mangia dal Carro dei viveri';
    return load + (n ? ' · 🍞 mangia dalla sua città' + (u.fame ? ' (ha fame!)' : '') : ' · 🍞 lontana da casa: scorta per ' + (u.sc === undefined ? FD.away : u.sc) + ' giri' + (u.fame ? ' (ha fame!)' : ''));
  };
  // D'inverno nella Tundra ci si muove più piano (la metà)
  const speedAt0 = DM.speedAt;
  if (speedAt0) DM.speedAt = function (G, u, x, y) {
    const v = speedAt0.apply(this, arguments);
    return G && G.regni && seasonOf(G) === 'inv' && DM.bAt(G, x, y) === 'T' ? Math.max(.1, Math.round(v * 5) / 10) : v;
  };

  // i bot mettono campi vicino alle loro città, finché non bastano (2 a turno al massimo)
  // un bot mette un edificio nella sua città (se ha i soldi e trova il posto)
  function botCity(G, s, k) {
    for (let r = PLAZA[s.k] + .07; r < CITY_IN[s.k] - .05; r += .03) for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + r * 7, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r;
      if (DM.fieldCheck(G, k, x, y, 0).err) continue;
      return !DM.placeField(G, k, x, y, 0).err;
    }
    return false;
  }
  function botFarm(G, o) {
    const target = { cap: 8, citta: 4 };
    let placed = 0;
    G.sites.filter(s => s.o === o && target[s.k]).forEach(s => {
      const have = (G.fields || []).filter(f => f.o === o && !isCityB(f.k) && Math.hypot(f.x - s.x, f.y - s.y) < siteR(s) + 1).length;
      if (have >= target[s.k]) { if (!placed && !DM.cityHas(G, s, 'granaio') && botCity(G, s, 'granaio')) placed++; return; }   // poi il Granaio
      const R = siteR(s), k = have % 3 === 2 ? 'all' : 'campo';
      for (let r = R + .15; r < R + .9 && placed < 2; r += .06) for (let i = 0; i < 20 && placed < 2; i++) {
        const a = i / 20 * Math.PI * 2 + r * 5, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r, ang = DM.fieldAngle(G, x, y);
        let k2 = k, c = DM.fieldCheck(G, k, x, y, ang);
        if (c.err && k === 'campo') c = DM.fieldCheck(G, k2 = 'all', x, y, ang);
        if (c.err || !c.linked) continue;
        if (!DM.placeField(G, k2, x, y, ang).err) { placed++; return; }
      }
    });
  }

  // appena la partita comincia (tutte le Capitali al loro posto): abitanti, scorte e Campi di base per tutti
  DM.foodInit = G => { if (G.regni && G.phase === 'play' && !G.bat) G.players.forEach((q, o) => { if (!q.out) init(G, o); }); };
  const place0 = DM.placeCapital;
  if (place0) DM.placeCapital = function (G) { const r = place0.apply(this, arguments); if (G.regni) DM.foodInit(G); return r; };
  // il cibo si fa all'inizio del turno di ognuno
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    return G.regni && G.phase === 'play' ? r + DM.foodTurn(G, G.p) : r;
  };
  // da lontano, sulle proprie città: la scorta in giri (verde, gialla, rossa)
  DM.drawFoodBadges = function (cx, G, Z) {
    if (!G.regni || G.phase !== 'play') return;
    const me = DM.viewer ? DM.viewer(G) : G.p, px = 1 / Z;
    cx.save();
    cx.font = 'bold ' + 11 * px + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    G.sites.filter(s => s.o === me && popSite(s) && s.pop !== undefined).forEach(s => {
      const I = DM.foodInfo(G, s);
      if (!I) return;
      const t = '🌾' + (I.giri > 24 ? '24+' : I.giri), w = cx.measureText(t).width + 8 * px, sz = Math.max(1, 6 * px), x = s.x + sz * .95 + w / 2 - 6 * px, y = s.y - sz * .8;
      cx.fillStyle = I.col; cx.beginPath(); cx.roundRect ? cx.roundRect(x - w / 2, y - 8 * px, w, 16 * px, 8 * px) : cx.rect(x - w / 2, y - 8 * px, w, 16 * px); cx.fill();
      cx.fillStyle = '#fff'; cx.fillText(t, x, y + .5 * px);
    });
    cx.restore();
  };
})(globalThis.DM = globalThis.DM || {});
