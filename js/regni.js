// Damamondo – 🧪 👑 Regni: i Campi e gli Allevamenti, gli edifici piccoli che si mettono dallo zoom (🌾 Costruisci).
// Per ora si mettono e si tolgono soltanto: il cibo arriva dopo. Nessun DOM qui (il disegno usa solo il canvas che riceve).
(function (DM) {
  'use strict';
  // misure in cm della mappa normale, prezzo in soldi (decisi il 16-17 dicembre)
  DM.FIELD = { campo: { w: .15, h: .1, m: 2000, name: 'Campo' }, all: { w: .2, h: .15, m: 3000, name: 'Allevamento' },
    // 🏗️ gli edifici della città (prima ondata, 17 dicembre): dentro una tua Città o Capitale, uno per tipo
    // (17 dicembre, seconda ondata: «max» è quanti se ne mettono in una città; 0 = nessun limite, solo lo spazio)
    quart: { w: .15, h: .11, m: 3000, name: 'Quartiere', pl: 'Quartieri', city: 1, ico: '🏘️', max: 0, what: '8 case: il limite degli abitanti della città sale di 1.000' },
    granaio: { w: .08, h: .06, m: 8000, name: 'Dispensa', pl: 'Dispense', fem: 1, city: 1, ico: '🥫', what: 'la scorta tiene 500 t in più (in città quante ne vuoi, in un Accampamento una)' },   // (la chiave resta «granaio»: prima si chiamava Granaio)
    pozzo: { w: .045, h: .045, m: 5000, name: 'Pozzo', city: 1, ico: '🪣', max: 1, what: 'con il cibo in più la città cresce del 2% a giro invece dell’1%' },
    mercato: { w: .09, h: .07, m: 10000, name: 'Mercato', city: 1, ico: '🛒', max: 1, what: 'qui vendi il cibo della scorta quando vuoi tu (50 soldi la tonnellata, le cozze il triplo): tocca il Municipio' },
    officina: { w: .07, h: .055, m: 8000, name: 'Officina', pl: 'Officine', fem: 1, city: 1, ico: '🔧', max: 3, what: 'ripara 500 di vita alla città e 200 agli edifici collegati e alle mura a ogni giro; costruire in città costa il 20% in meno' },
    caserma: { w: .1, h: .07, m: 12000, name: 'Caserma', fem: 1, city: 1, ico: '🪖', max: 1, what: 'riposo: le truppe entro 1 cm recuperano il 10% della vita a ogni giro; da lì si schiera fino a 1,5 cm' },
    // 🎣 le Reti da pesca (17 dicembre): in acqua, davanti alla tua costa; il pesce dipende dal bioma marino (js/mare.js)
    reti: { w: .12, h: .08, m: 3000, name: 'Reti da pesca', sea: 1, ico: '🎣' }
  };
  DM.CITY_B = ['quart', 'granaio', 'pozzo', 'mercato', 'officina', 'caserma'];
  // ⛺ (22 dicembre) in un Accampamento, uno per tipo: intorno alle tende, entro 0,3 cm dal centro
  DM.CAMP_B = ['granaio', 'caserma'];
  DM.CAMP_R = { in: .165, out: .3 };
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
  DM.FIELD_WILD = 'TDL';   // Tundra, Deserto e Palude: anche vicino alle città si allevano renne, cammelli e capre, bufali
  DM.FIELD_BIG = 'TL';     // le renne della Tundra e i bufali della Palude danno più cibo
  const SITE_R = { cap: .46, citta: .34, acc: .2 }, CITY_IN0 = { cap: .44, citta: .32 };
  const grow = s => 1 + .25 * ((s && s.amp) || 0);   // 📐 l'Ampliamento: +25% di zona ogni volta
  const siteR = s => (SITE_R[s.k] || .17) * (CITY_IN0[s.k] ? grow(s) : 1);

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
  DM.segRectDist = (f, q) => segRectDist(f, q);
  function segRectDist(f, q) {
    let d = Infinity;
    const L = Math.hypot(q[2] - q[0], q[3] - q[1]), n = Math.max(2, Math.ceil(L / .01));
    for (let i = 0; i <= n; i++) d = Math.min(d, rectDist(f, q[0] + (q[2] - q[0]) * i / n, q[1] + (q[3] - q[1]) * i / n));
    pts(f.x, f.y, f.w, f.h, f.a, 6).forEach(p => { d = Math.min(d, segDist(p[0], p[1], q)); });
    return d;
  }
  // il segmento passa a meno di t dal rettangolo? (prima un conto veloce, per non provare punto per punto le strade lontane)
  const segNear = (f, q, t) => segDist(f.x, f.y, q) < t + Math.hypot(f.w, f.h) / 2 + 1e-6 && segRectDist(f, q) < t;
  DM.segNear = segNear;
  // due rettangoli girati si toccano? (assi separatori)
  function overlap(A, B, gap) {
    if (Math.hypot(A.x - B.x, A.y - B.y) > (Math.hypot(A.w + gap, A.h + gap) + Math.hypot(B.w + gap, B.h + gap)) / 2 + 1e-6) return false;   // lontani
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
  // il nome di quello che metti: «Campo di grano», «Allevamento di mucche», «Dispensa»
  DM.fieldLabel = (k, food) => isCityB(k) || k === 'reti' ? DM.FIELD[k].name : (k === 'campo' ? 'Campo di ' : 'Allevamento di ') + food;
  // la città che c'è intorno (una tua Città o la Capitale, con dentro il punto)
  const CITY_IN = CITY_IN0, PLAZA = { cap: .1, citta: .075 };
  // 🔷 il confine della città (dove si costruisce) è in js/forma.js: un cerchio, una forma della lista o disegnato
  const cityAt = (G, x, y, o) => G.sites.find(s => (o === undefined || s.o === o) && CITY_IN[s.k] && Math.hypot(s.x - x, s.y - y) < DM.cityR(s, G) + .01 && DM.inCity(G, s, x, y)) || null;
  DM.cityAt = cityAt;
  DM.cityOfField = (G, f) => f.c !== undefined ? DM.siteById(G, f.c) : null;
  // gli edifici di una città (granaio, pozzo, mercato…)
  DM.cityHas = (G, s, k) => !!(s && (G.fields || []).some(f => f.k === k && f.c === s.id));
  DM.cityCount = (G, s, k) => s ? (G.fields || []).filter(f => f.k === k && f.c === s.id).length : 0;
  // gli edifici della città seguono la città: chi la conquista li prende, se è distrutta spariscono
  function syncCity(G) {
    if (!G.fields) return;
    G.fields = G.fields.filter(f => {
      if (!isCityB(f.k)) return true;
      const s = DM.siteById(G, f.c);
      if (!s || !(CITY_IN[s.k] || (s.k === 'acc' && DM.CAMP_B.includes(f.k)))) return false;
      f.o = s.o; return true;
    });
  }
  DM.syncCity = syncCity;
  DM.fieldRectDist = (f, x, y) => rectDist(DM.fieldRect(f), x, y);
  // il cibo del campo: dal bioma sotto il centro; l'Allevamento vicino a una tua Città o alla Capitale ha maiali e galline
  // (non in Tundra, Deserto e Palude: lì sempre l'animale del posto)
  DM.fieldFood = function (G, k, x, y, o) {
    if (k === 'reti') return ['pesce', '🐟'];
    const b = biome(G, x, y);
    if (k === 'all') {
      const town = G.sites.some(s => s.o === o && (s.k === 'cap' || s.k === 'citta') && siteGap(G, s, x, y) < .5);
      return town && DM.FIELD_ANIMAL[b] && !DM.FIELD_WILD.includes(b) ? DM.FIELD_TOWN : DM.FIELD_ANIMAL[b] || null;
    }
    return DM.FIELD_CROP[b] || null;
  };
  // quanto è lontano dal bordo di un edificio (0: dentro). Le città contano col loro confine vero (forma, Ampliamento), non con il cerchio
  // di quando sono nate: prima, cambiando forma, la zona dei campi collegati restava quella vecchia
  // l'Aeroporto dentro la città sta sul Municipio (anche spostato) e non ha una zona sua: conta la città. Sulla mappa resta nel centro vecchio
  const inTown = (G, s) => s.par !== undefined && s.k === 'aer' && !!CITY_IN[(DM.siteById(G, s.par) || {}).k];
  const HOUSES = .02;   // le case arrivano un soffio oltre il confine
  const siteGap = (G, s, x, y) => CITY_IN[s.k] && DM.cityPoly(G, s) ? (DM.inCity(G, s, x, y) ? 0 : Math.max(0, DM.cityEdgeDist(G, s, x, y) - HOUSES)) : Math.max(0, Math.hypot(s.x - x, s.y - y) - siteR(s));
  function fieldGap(G, s, f, max) {   // il rettangolo di un campo (max: oltre non serve il conto preciso)
    const P = CITY_IN[s.k] && DM.cityPoly(G, s);
    if (!P) return Math.max(0, rectDist(f, s.x, s.y) - siteR(s));
    if (Math.hypot(f.x - s.x, f.y - s.y) > DM.cityR(s, G) + Math.hypot(f.w, f.h) / 2 + max + HOUSES + .01) return Infinity;
    const C = pts(f.x, f.y, f.w, f.h, f.a || 0, 1);
    if (C.some(p => DM.pip(P, p[0], p[1])) || DM.pip(P, f.x, f.y)) return 0;
    return Math.max(0, Math.min(...C.map(p => DM.polyEdgeDist(P, p[0], p[1])), ...P.map(p => rectDist(f, p[0], p[1]))) - HOUSES);
  }
  // è collegato? entro 0,3 cm da una tua strada o dal bordo di un tuo edificio
  DM.fieldLinked = function (G, f) {
    if (!f.w) f = DM.fieldRect(f);
    const o = f.o, L = DM.FIELD_LINK;
    if (roadSegs(G, o).some(q => segNear(f, q, L + 1e-9))) return true;
    return G.sites.some(s => s.o === o && !inTown(G, s) && fieldGap(G, s, f, L) <= L);
  };
  // si può mettere qui? → { err } oppure { linked, food }
  DM.fieldCheck = function (G, k, x, y, a, skip) {
    const F = DM.FIELD[k];
    if (!F) return { err: 'Che cosa vuoi costruire?' };
    if (!G.regni) return { err: 'I Campi ci sono solo in Regni.' };
    if (G.phase !== 'play') return { err: 'Prima comincia la partita.' };
    const f = { x, y, a: a || 0, w: F.w, h: F.h, o: G.p, k };
    const P = pts(x, y, F.w, F.h, f.a, 4);
    if (F.city) return cityCheck(G, k, f, P, skip);
    if (F.sea) { const e = DM.seaFieldCheck ? DM.seaFieldCheck(G, f, P) : 'Le Reti ci sono solo con il mare di Regni.'; if (e) return { err: e }; }
    else for (const [px, py] of P) {
      const b = biome(G, px, py);
      if (!b || DM.WATER.includes(b)) return { err: 'Qui c’è l’acqua.' };
      if ('AHIZ'.includes(b)) return { err: 'Su Alta montagna, ghiaccio e lava non si costruisce.' };
      if (k === 'campo' && b === 'T') return { err: 'Nella Tundra fa troppo freddo per coltivare: lì si allevano le renne.' };
      if (k === 'all' && b === 'V') return { err: 'Sulla terra dei vulcani si fanno le vigne, non gli allevamenti.' };
      if (DM.terrAt(G, px, py) !== G.p) return { err: 'Devi costruire dentro il tuo territorio.' };
    }
    // (17 dicembre) Campi e Allevamenti anche dentro le tue città, dove vuoi: basta non coprire la piazza
    const near = G.sites.filter(z => CITY_IN[z.k] && Math.hypot(z.x - x, z.y - y) < DM.cityR(z, G) + .4);
    const inCity = F.sea ? null : near.find(z => z.o === G.p && DM.inCity(G, z, x, y));
    if (inCity) { const hl = DM.hallOf(inCity); if (rectDist(f, hl[0], hl[1]) < PLAZA[inCity.k] + .01) return { err: 'Così copri la piazza: allontanalo un po’.' }; }
    // non a cavallo del confine (il giro delle mura): o tutto dentro la città o tutto fuori
    if (!F.sea) for (const z of near) {
      const poly = DM.cityPoly(G, z), ins = P.map(q => DM.pip(poly, q[0], q[1]));
      if (ins.some(Boolean) && (ins.some(v => !v) || P.some(q => DM.polyEdgeDist(poly, q[0], q[1]) < .03))) return z === inCity || z.o === G.p ? { err: 'Così sei sul giro delle mura: mettilo tutto dentro la città o tutto fuori.' } : { err: 'Troppo vicino a un edificio (' + DM.nameOf(z.k) + ').' };
      if (!ins.some(Boolean) && P.some(q => DM.polyEdgeDist(poly, q[0], q[1]) < .03)) return { err: 'Così sei sul giro delle mura: mettilo tutto dentro la città o tutto fuori.' };
    }
    const s = G.sites.find(z => !(CITY_IN[z.k] && !F.sea) && !inTown(G, z) && rectDist(f, z.x, z.y) < siteR(z) + .02);
    if (s) return { err: 'Troppo vicino a ' + (s.o === G.p ? 'un tuo edificio' : 'un edificio') + ' (' + DM.nameOf(s.k) + ').' };
    if (roadSegs(G).some(q => segNear(f, q, .045))) return { err: 'Così copri la strada: spostalo un po’.' };
    if ((G.bridges || []).concat(G.walls || []).some(r => segNear(f, [r.x1, r.y1, r.x2, r.y2], .05))) return { err: 'Così copri un ponte o un muro: spostalo un po’.' };
    const other = (G.fields || []).find(z => z !== skip && overlap(f, Object.assign({ w: DM.FIELD[z.k].w, h: DM.FIELD[z.k].h }, z), .01));
    if (other) return { err: 'C’è già ' + (other.k === 'campo' ? 'un Campo' : other.k === 'reti' ? 'una Rete' : 'un Allevamento') + ': spostalo un po’.' };
    const food = DM.fieldFood(G, k, x, y, G.p);
    if (!food) return { err: k === 'campo' ? 'Qui non cresce niente.' : 'Qui non si alleva niente.' };
    return { linked: DM.fieldLinked(G, f), food };
  };
  // 🏗️ un edificio della città: tutto dentro una tua Città o Capitale, fuori dalla piazza, uno per tipo
  function cityCheck(G, k, f, P, skip) {
    const s = cityAt(G, f.x, f.y, G.p), camp = !s && DM.CAMP_B.includes(k) && DM.campAt(G, f.x, f.y, G.p);
    if (camp) return campCheck(G, k, f, P, skip, camp);
    if (!s) return { err: (DM.FIELD[k].fem ? 'La ' : 'Il ') + DM.FIELD[k].name + ' va dentro una tua Città o la tua Capitale' + (DM.CAMP_B.includes(k) ? ' (o intorno alle tende di un tuo Accampamento)' : '') + '.' };
    for (const [px, py] of P) {
      const b = biome(G, px, py);
      if (!b || DM.WATER.includes(b)) return { err: 'Qui c’è l’acqua.' };
      if (!DM.inCity(G, s, px, py) || DM.cityEdgeDist(G, s, px, py) < DM.CITY_EDGE) return { err: 'Esce dalla città: avvicinalo al centro.' };
    }
    const hl = DM.hallOf(s);
    if (rectDist(f, hl[0], hl[1]) < PLAZA[s.k] + .01) return { err: 'Così copri la piazza: allontanalo un po’.' };
    return cityFree(G, k, f, skip) || { linked: true, food: [DM.FIELD[k].name, DM.FIELD[k].ico], city: s };
  }
  // ⛺ gli edifici dell'Accampamento: fuori dalle tende, dentro il cerchio di 0,3 cm
  DM.campAt = (G, x, y, o) => G.sites.filter(s => s.k === 'acc' && (o === undefined || s.o === o) && Math.hypot(s.x - x, s.y - y) <= DM.CAMP_R.out).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null;
  DM.campPoly = s => Array.from({ length: 40 }, (_, i) => [s.x + Math.cos(i * Math.PI / 20) * DM.CAMP_R.out, s.y + Math.sin(i * Math.PI / 20) * DM.CAMP_R.out]);
  function campCheck(G, k, f, P, skip, s) {
    const F = DM.FIELD[k];
    for (const [px, py] of P) {
      const b = biome(G, px, py);
      if (!b || DM.WATER.includes(b)) return { err: 'Qui c’è l’acqua.' };
      if ('AHIZ'.includes(b)) return { err: 'Su Alta montagna, ghiaccio e lava non si costruisce.' };
      if (Math.hypot(px - s.x, py - s.y) > DM.CAMP_R.out) return { err: 'Troppo lontano dalle tende: avvicinalo all’Accampamento.' };
      if (cityAt(G, px, py)) return { err: 'Così entra in una città: spostalo un po’.' };
    }
    if (rectDist(f, s.x, s.y) < DM.CAMP_R.in) return { err: 'Così copri le tende: allontanalo un po’.' };
    if ((G.fields || []).some(z => z.k === k && z.c === s.id && z !== skip)) return { err: 'Questo Accampamento ha già la sua ' + F.name + ' (una per Accampamento).' };
    if (G.sites.some(z => z !== s && !CITY_IN[z.k] && rectDist(f, z.x, z.y) < siteR(z) + .02)) return { err: 'Troppo vicino a un altro edificio.' };
    return cityFree(G, k, f, skip) || { linked: true, food: [F.name, F.ico], city: s };
  }
  // quanti ce ne stanno, e niente strade, altri edifici o mura sotto (null = va bene)
  function cityFree(G, k, f, skip) {
    const s = cityAt(G, f.x, f.y, G.p) || {};
    const mx = DM.FIELD[k].max, nk = (G.fields || []).filter(z => z.k === k && z.c === s.id && z !== skip).length;
    if (mx && nk >= mx) { const F = DM.FIELD[k]; return { err: mx === 1 ? 'Questa città ha già ' + (F.fem ? 'la sua ' : 'il suo ') + F.name + (F.fem ? ' (una per città).' : ' (uno per città).') : 'Questa città ha già ' + mx + ' ' + (F.pl || F.name) + ' (il massimo).' }; }
    if (roadSegs(G).some(q => segNear(f, q, .04))) return { err: 'Così copri la strada: spostalo un po’.' };
    const other = (G.fields || []).find(z => z !== skip && overlap(f, DM.fieldRect(z), .008));
    if (other) return { err: 'C’è già ' + (isCityB(other.k) ? (DM.FIELD[other.k].fem ? 'la ' : 'il ') + DM.FIELD[other.k].name : other.k === 'campo' ? 'un Campo' : 'un Allevamento') + ': spostalo un po’.' };
    if ((G.walls || []).some(w => segNear(f, [w.x1, w.y1, w.x2, w.y2], .02))) return { err: 'Così copri le mura: spostalo un po’.' };
    return null;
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
    if (!DM.inCity(G, s, x, y) || DM.cityEdgeDist(G, s, x, y) < P + .02) return { err: 'La piazza uscirebbe dalla città: avvicinalo al centro.' };
    for (let i = 0; i <= 8; i++) {
      const a = i / 8 * Math.PI * 2, px = x + Math.cos(a) * P * (i ? 1 : 0), py = y + Math.sin(a) * P * (i ? 1 : 0), b = biome(G, px, py);
      if (!b || DM.WATER.includes(b)) return { err: 'Qui la piazza finirebbe nell’acqua.' };
    }
    const f = (G.fields || []).find(z => z.c === s.id && z.k !== 'quart' && rectDist(DM.fieldRect(z), x, y) < P + .01);   // (i Quartieri si spostano da soli)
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
    // 🏘️ i Quartieri che restano sotto la piazza nuova si spostano in un posto libero della città
    const hl = DM.hallOf(s);
    (G.fields || []).filter(z => z.c === s.id && z.k === 'quart' && rectDist(DM.fieldRect(z), hl[0], hl[1]) < PLAZA[s.k] + .01).forEach(z => {
      const p0 = G.p; G.p = s.o;
      for (let r = PLAZA[s.k] + .09; r < DM.cityR(s, G) - .05; r += .02) {
        let ok = false;
        for (let i = 0; i < 24 && !ok; i++) {
          const a = i / 24 * Math.PI * 2, nx = s.x + Math.cos(a) * r, ny = s.y + Math.sin(a) * r;
          if (!DM.fieldCheck(G, 'quart', nx, ny, z.a, z).err) { z.x = +nx.toFixed(3); z.y = +ny.toFixed(3); ok = true; }
        }
        if (ok) break;
      }
      G.p = p0;
    });
    return { msg: '🏛️ ' + DM.hallName(s) + ' spostato: la piazza l’ha seguito.' + (c.cost ? ' (' + DM.fmtN(c.cost) + ' soldi)' : ' (la prima volta è gratis; le prossime ' + DM.fmtN(DM.HALL_MOVE) + ' soldi)') };
  };
  // il Municipio toccato nello zoom: la piazza
  DM.hallAt = (G, x, y) => G.regni ? G.sites.find(s => CITY_IN[s.k] && Math.hypot(DM.hallOf(s)[0] - x, DM.hallOf(s)[1] - y) < PLAZA[s.k]) || null : null;

  // gli edifici dentro le città non tengono niente: tutto nella cassa della città
  DM.sweepPurses = G => { if (G && G.regni) G.sites.forEach(s => { if (DM.purseSite(G, s) !== s) DM.purse(G, s); }); };
  // i soldi: dal tuo edificio più vicino e da quelli collegati a lui con le strade
  // (dentro una città paga la città, anche se lì vicino c'è un altro edificio)
  function payFrom(G, x, y, city) {
    const mine = G.sites.filter(s => s.o === G.p && s.inv);
    if (!mine.length) return null;
    const near = city && city.o === G.p && city.inv ? city : DM.purseSite(G, mine.reduce((b, s) => Math.hypot(s.x - x, s.y - y) < Math.hypot(b.x - x, b.y - y) ? s : b));
    DM.sweepPurses(G);
    return { near, invs: [near.inv].concat(DM.roadLinked(G, near).filter(s => s.inv && !DM.roadBlocked(G, s)).map(s => s.inv)) };
  }
  DM.placeField = function (G, k, x, y, a) {
    const c = DM.fieldCheck(G, k, x, y, a);
    if (c.err) return c;
    const F = DM.FIELD[k], P = payFrom(G, x, y, c.city), price = DM.fieldPrice(G, k, c.city);
    if (!P || !DM.pay(P.invs, [{ m: price, r: {} }])) {
      return { err: 'Servono ' + DM.fmtN(price) + ' soldi ' + (P ? 'in ' + (DM.siteProper ? DM.siteProper(G, P.near) || DM.nameOf(P.near.k) : DM.nameOf(P.near.k)) + (c.city ? '' : ' (il tuo edificio più vicino)') + ' o negli edifici collegati a lui con le strade.' : 'in un tuo edificio.') };
    }
    G.fields = G.fields || [];
    const id = G.fields.reduce((m, z) => Math.max(m, z.id), 0) + 1;
    const f = { id, o: G.p, k, x: +x.toFixed(3), y: +y.toFixed(3), a: +(a || 0).toFixed(3), f: c.food[0] };
    if (c.city) f.c = c.city.id;
    G.fields.push(f);
    return { f, msg: c.food[1] + ' ' + DM.fieldLabel(k, c.food[0]) + ' costruit' + (F.fem ? 'a' : 'o') + ' (' + DM.fmtN(price) + ' soldi' + (price < F.m ? ', con lo sconto dell’Officina' : '') + ').' + (F.city ? ' ' + F.what[0].toUpperCase() + F.what.slice(1) + '.' : c.linked ? '' : ' Non è collegato: il cibo resterà qui finché non arriva una strada o un Carro.') };
  };
  // 🔧 con un'Officina in città costruire lì costa il 20% in meno (una volta sola, anche con più Officine)
  DM.OFF_SCONTO = .8;
  DM.fieldPrice = (G, k, city) => city && DM.cityHas(G, city, 'officina') ? Math.round(DM.FIELD[k].m * DM.OFF_SCONTO) : DM.FIELD[k].m;
  // ↔️ spostare un edificio della città (anche i Quartieri di partenza): gratis, dentro la stessa città
  DM.moveField = function (G, f, x, y, a) {
    if (!f || !G.fields || !G.fields.includes(f)) return { err: 'Non c’è niente da spostare.' };
    if (f.o !== G.p) return { err: 'Non è tuo.' };
    if (!isCityB(f.k)) return { err: 'Si spostano solo gli edifici della città.' };
    const c = DM.fieldCheck(G, f.k, x, y, a, f);
    if (c.err) return c;
    if (c.city.id !== f.c) return { err: 'Si sposta solo dentro la sua città.' };
    f.x = +x.toFixed(3); f.y = +y.toFixed(3); f.a = +(a || 0).toFixed(3);
    return { f, msg: DM.FIELD[f.k].ico + ' ' + DM.FIELD[f.k].name + ' spostato.' };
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
  // 🗓️ i colori cambiano con la stagione: si semina (terra e germogli), il grano giallo, i campi mietuti, la neve
  const SEASON_CROP = { pri: ['#8a6a44', '#7fb35a'], aut: ['#d8c48a', '#b39a62'], inv: ['#e9eef1', '#cfd8de'] };
  const SEASON_GRASS = { aut: '#b7c56c', inv: '#e3eaec' };
  const seNow = () => DM.game && DM.seasonNow ? DM.seasonNow(DM.game) : '';
  const rowCrop = f => f.f === 'grano' || f.f === 'patate' || f.f === 'riso';
  const cropCol = f => { const se = seNow(); return (rowCrop(f) && SEASON_CROP[se]) || (f.f === 'uva' && se === 'inv' && SEASON_CROP.inv) || CROP_COL[f.f] || CROP_COL.grano; };
  DM.fieldColor = f => f.k === 'all' ? SEASON_GRASS[seNow()] || '#93c763' : cropCol(f)[0];
  // detail: da vicino (solchi, recinto, animali); se no una macchia di colore
  DM.drawField = function (g, f, detail, ghost) {
    const F = DM.FIELD[f.k], w = F.w, h = F.h, col = (DM.PLAYER_COLORS || [])[f.o] || '#888';
    g.save(); g.translate(f.x, f.y); g.rotate(f.a || 0);
    if (ghost) g.globalAlpha = .75;
    if (!detail) {
      if (!F.city) { g.fillStyle = f.k === 'reti' ? 'rgba(240,235,220,.7)' : DM.fieldColor(f); g.fillRect(-w / 2, -h / 2, w, h); }   // da lontano gli edifici della città non si vedono (c'è il simbolo della città)
      g.restore(); return;
    }
    if (F.city) { drawCityB(g, f.k, w, h, col); g.restore(); return; }
    if (f.k === 'reti') { drawNets(g, w, h, col); g.restore(); return; }
    if (f.k === 'campo') {
      const c = cropCol(f);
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
      g.fillStyle = DM.fieldColor(f); g.fillRect(-w / 2, -h / 2, w, h);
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
  // 🎣 le Reti: il cerchio di galleggianti, la rete a maglie e una barchetta col colore del giocatore
  function drawNets(g, w, h, col) {
    g.strokeStyle = 'rgba(245,240,225,.75)'; g.lineWidth = .0025;
    for (let x = -w / 2; x <= w / 2 + 1e-9; x += .012) { g.beginPath(); g.moveTo(x, -h / 2); g.lineTo(x, h / 2); g.stroke(); }
    for (let y = -h / 2; y <= h / 2 + 1e-9; y += .012) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); }
    for (let i = 0; i < 14; i++) {
      const t = i / 14 * Math.PI * 2, x = Math.cos(t) * w / 2, y = Math.sin(t) * h / 2;
      g.fillStyle = i % 2 ? '#f2f2f2' : '#e8542f'; g.beginPath(); g.arc(Math.max(-w / 2, Math.min(w / 2, x * 1.1)), Math.max(-h / 2, Math.min(h / 2, y * 1.1)), .0055, 0, 7); g.fill();
    }
    g.fillStyle = '#6d4c2f'; g.beginPath(); g.ellipse(w / 2 + .012, 0, .018, .007, 0, 0, 7); g.fill();
    g.fillStyle = col; g.fillRect(w / 2 + .006, -.004, .01, .008);
  }
  // 🏗️ Dispensa (fienile col tetto del giocatore), Pozzo (pietra e acqua), Mercato (bancarelle a righe)
  function drawCityB(g, k, w, h, col) {
    if (k !== 'quart') { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-w / 2 + .006, -h / 2 + .007, w, h); }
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
    } else if (k === 'quart') {   // 🏘️ 8 case in due file, con un vicoletto in mezzo e i tetti di colori diversi
      g.fillStyle = '#d8cba6'; g.fillRect(-w / 2 + .004, -.006, w - .008, .012);   // il vicolo
      const RF = ['#b5523b', '#a0442f', '#c46a3e', '#8b5a3c', '#9c4a36'];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const hw = w / 4 - .008, hd = h / 2 - .014, x = -w / 2 + .004 + i * w / 4 + (j ? .003 : 0), y = j ? .01 : -h / 2 + .004;
        g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + .004, y + .004, hw, hd);
        g.fillStyle = '#efe6cf'; g.fillRect(x, y, hw, hd);
        g.fillStyle = RF[(i * 3 + j * 2) % RF.length]; g.fillRect(x + .003, y + .003, hw - .006, hd - .006);
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .002; g.beginPath(); g.moveTo(x + .003, y + hd / 2); g.lineTo(x + hw - .003, y + hd / 2); g.stroke();   // il colmo del tetto
      }
      g.fillStyle = col; g.fillRect(-w / 2 + .002, -h / 2 + .002, .01, .01);   // il segno del giocatore
    } else if (k === 'officina') {   // 🔧 capannone grigio col tetto a denti di sega e la ruota dentata
      g.fillStyle = '#8f9499'; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = col; for (let i = 0; i < 4; i++) { const x = -w / 2 + i * w / 4; g.beginPath(); g.moveTo(x, -h / 2 + .022); g.lineTo(x + w / 4, -h / 2); g.lineTo(x + w / 4, -h / 2 + .022); g.closePath(); g.fill(); }
      g.strokeStyle = '#4b4f54'; g.lineWidth = .003; g.strokeRect(-w / 2, -h / 2, w, h);
      g.fillStyle = '#e8e8e8'; g.beginPath(); g.arc(0, .008, .012, 0, 7); g.fill();
      g.fillStyle = '#8f9499'; g.beginPath(); g.arc(0, .008, .005, 0, 7); g.fill();
      g.strokeStyle = '#e8e8e8'; g.lineWidth = .004; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * .011, .008 + Math.sin(a) * .011); g.lineTo(Math.cos(a) * .017, .008 + Math.sin(a) * .017); g.stroke(); }
    } else if (k === 'caserma') {   // 🪖 a forma di U col cortile, il tetto del giocatore e la bandiera
      g.fillStyle = '#c9b98f'; g.fillRect(-w / 2, -h / 2, w, h);   // il cortile
      g.fillStyle = col;
      g.fillRect(-w / 2, -h / 2, w, .018); g.fillRect(-w / 2, -h / 2, .02, h); g.fillRect(w / 2 - .02, -h / 2, .02, h);
      g.strokeStyle = '#5a4a32'; g.lineWidth = .003; g.strokeRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = '#4a3020'; g.lineWidth = .003; g.beginPath(); g.moveTo(0, h / 2 - .008); g.lineTo(0, -.006); g.stroke();
      g.fillStyle = col; g.fillRect(0, -.006, .016, .01);
      g.fillStyle = 'rgba(80,60,40,.6)'; for (let i = 0; i < 3; i++) g.fillRect(-.02 + i * .016, .012, .006, .006);   // i soldati in cortile
    } else if (k === 'carcere') {   // 🔒 muro grigio scuro, il cortile e le sbarre, la torretta col colore del giocatore
      g.fillStyle = '#5f6266'; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = '#a7a196'; g.fillRect(-w / 2 + .008, -h / 2 + .008, w - .016, h - .016);   // il cortile
      g.strokeStyle = '#2f3134'; g.lineWidth = .0025;
      for (let x = -w / 2 + .014; x < w / 2 - .008; x += .008) { g.beginPath(); g.moveTo(x, -h / 2 + .008); g.lineTo(x, -h / 2 + .022); g.stroke(); }   // le sbarre
      g.fillStyle = col; g.fillRect(w / 2 - .016, -h / 2, .016, .016);   // la torretta
      g.strokeStyle = '#2f3134'; g.lineWidth = .003; g.strokeRect(-w / 2, -h / 2, w, h);
    } else if (k === 'tempio') {   // 🕯️ la scalinata, le colonne bianche e il tetto col colore del giocatore
      g.fillStyle = '#cfc7b4'; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = '#e9e3d3'; g.fillRect(-w / 2 + .006, -h / 2 + .012, w - .012, h - .022);
      g.fillStyle = '#8d8574'; for (let i = 0; i < 5; i++) g.fillRect(-w / 2 + .01 + i * (w - .025) / 4, -h / 2 + .02, .005, h - .034);   // le colonne
      g.fillStyle = col; g.beginPath(); g.moveTo(-w / 2, -h / 2 + .018); g.lineTo(0, -h / 2 - .004); g.lineTo(w / 2, -h / 2 + .018); g.closePath(); g.fill();   // il tetto
      g.fillStyle = '#ffd76a'; g.beginPath(); g.arc(0, -h / 2 + .01, .004, 0, 7); g.fill();   // la luce
      g.strokeStyle = '#5a5344'; g.lineWidth = .0025; g.strokeRect(-w / 2, -h / 2, w, h);
    } else if (k === 'patibolo') {   // ⚖️ un palco di legno con la scaletta e il drappo del giocatore
      g.fillStyle = '#8a5a3a'; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = '#5a3a22'; g.lineWidth = .002;
      for (let y = -h / 2 + .008; y < h / 2; y += .008) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); }   // le assi
      g.fillStyle = '#6d4528'; g.fillRect(-w / 2 + .006, h / 2 - .004, .012, .01);   // la scaletta
      g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, .008);   // il drappo
      g.strokeStyle = '#4a3020'; g.lineWidth = .003; g.strokeRect(-w / 2, -h / 2, w, h);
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
    return { segs: roadSegs(G, o), sites: G.sites.filter(s => s.o === o && !inTown(G, s) && !(CITY_IN[s.k] && DM.cityPoly(G, s))).map(s => [s.x, s.y, siteR(s)]),
      edge: HOUSES, polys: G.sites.filter(s => s.o === o && CITY_IN[s.k]).map(s => DM.cityPoly(G, s)).filter(Boolean) };
  };

  // un edificio nuovo sopra un campo: il campo sparisce
  const addSite0 = DM.addSite;
  if (addSite0) DM.addSite = function (G, o, k, x, y) {
    const s = addSite0.apply(this, arguments);
    if (G.fields && G.fields.length) G.fields = G.fields.filter(f => rectDist(DM.fieldRect(f), x, y) >= siteR({ k }));
    return s;
  };

  // in Regni non ci sono le Coltivazioni con le bacche (ci sono i Campi) e, per ora, le pozioni
  const wall = k => k === 'muro' || k === 'upg_muro';   // le mura si fanno dallo zoom, intorno alla città
  const noRegni = k => k === 'col' || wall(k) || !!(DM.POTIONS && DM.POTIONS[k]);
  const banned0 = DM.banned;
  DM.banned = (G, k) => (G && G.regni && noRegni(k)) || (banned0 ? banned0(G, k) : false);
  const bannedText0 = DM.bannedText;
  DM.bannedText = k => wall(k) ? 'In Regni le mura si fanno dallo zoom, intorno alle città (🔍, poi 🌾 Costruisci).' : k === 'col' ? 'In Regni non ci sono le Coltivazioni con le bacche: si fanno i Campi (🔍 lo zoom, poi 🌾 Costruisci).'
    : DM.POTIONS && DM.POTIONS[k] ? 'In Regni niente pozioni: più avanti arriveranno cose vere, come i Medici e i Muratori.' : bannedText0 ? bannedText0(k) : '';

  // ======== 🍞 il cibo e le stagioni (decisi col consiglio dei 5, 17 dicembre) ========
  // tonnellate a giro (1 giro = mezzo mese). Una persona mangia circa 1 kg al giorno; una pedina è un reparto (~330 uomini).
  DM.FOOD = {
    eat: .015, pop: { cap: 6000, citta: 3000, acc: 300 }, troop: 5,
    keep: 6, start: 8, startGiri: 12,                    // un edificio tiene 6 giri del suo consumo; si comincia con 8 giri di scorta (nei primi 12 giri ci stanno)
    dispensa: 500, growPozzo: .02, sell: 50,           // ogni Dispensa 500 t in più (18 dicembre: prima il Granaio, 12 giri); col Pozzo cresce del 2%; il Mercato: soldi per tonnellata
    house: 1000, quartBase: { cap: 8, citta: 4 }, accMax: 1000, sellKeep: 3,   // 🏘️ un Quartiere = 1.000 abitanti; quelli di partenza; il Mercato tiene 3 giri
    campo: { pri: 8, est: 20, aut: 32, inv: 0 },         // un Campo in Pianura (circa 90 ettari): si semina, cresce, il raccolto, niente
    patateInv: 6,                                        // d'inverno le patate (Montagna) si conservano: 6 t
    allPri: 2,                                           // in primavera nascono i piccoli: gli Allevamenti 2 t in più
    biome: { P: 1, M: .8, L: 1.2, V: 1.1 }, flat: { G: 14, D: 10 },   // Giungla e Deserto: niente inverno, uguale tutto l'anno
    all: 6, allT: 10,                                    // le renne della Tundra e i bufali della Palude danno di più (10 t)
    cozze: 10, cozzeSell: 3,                             // 🦪 la Stazione di pesca: 10 t di cozze (un cibo caro: il Mercato le vende al triplo)
    hold: { campo: 30, all: 10, allT: 15, reti: 20 },              // il cibo che un campo non collegato tiene al massimo (il resto si perde)
    lose: .05, grow: .01, minPop: .1, away: 6,
    heal: .05,                                           // 🍞 (22 dicembre) chi mangia recupera il 5% della vita a giro; chi non mangia non perde niente
    typeGiri: 8, typePt: 5, typeCozze: 10, typeMax: 20,  // 🍽️ la varietà: un tipo conta se è arrivato negli ultimi 8 giri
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
  DM.seasonNow = G => G && G.regni && G.phase === 'play' ? seasonOf(G) : '';   // per i disegni: '' fuori da Regni
  const toWinter = G => { let n = 0; while (n < 24 && seasonOf(G, (G.round || 1) + n) !== 'inv') n++; return n; };
  const POP = k => FD.pop[k] || 0;
  const popSite = s => !!FD.pop[s.k] && !s.par;
  const mainOf = (G, s) => s && s.par ? DM.siteById(G, s.par) || s : s;
  const needOf = s => (s.pop || 0) * FD.eat * (DM.eatMul ? DM.eatMul(G0 || DM.game, s) : 1);   // 🍞 il Razionamento (js/contenti.js)
  let G0 = null;   // la partita del turno di cibo (per sapere quante Dispense ha la città)
  const keepOf = s => G0 && (G0.round || 1) <= FD.startGiri ? FD.start : FD.keep;   // la scorta di base: 6 giri (8 all'inizio)
  const nDisp = s => G0 ? DM.cityCount(G0, s, 'granaio') : 0;
  // 🏘️ il limite degli abitanti: 1.000 per Quartiere (Accampamenti: 1.000 fissi)
  DM.popLimit = (G, s) => s.k === 'acc' ? FD.accMax : (DM.cityCount(G, s, 'quart') + (s.qMiss || 0)) * FD.house;   // all'inizio ci stanno gli 8 giri di scorta
  const cap = s => needOf(s) * keepOf(s) + FD.dispensa * nDisp(s);   // la base (in giri, scritta in tonnellate) + 500 t per Dispensa
  const r1 = v => Math.round(v * 10) / 10;
  DM.fmtT = v => (v >= 100 ? DM.fmtN(Math.round(v)) : String(r1(v)).replace('.', ',')) + ' t';

  // il campo produce per o? (nel suo territorio; le Reti davanti alla sua costa)
  const fieldMine = (G, f, o) => f.k === 'reti' ? !!(DM.ownCoast && DM.ownCoast(G, f.x, f.y, o)) : DM.terrAt(G, f.x, f.y) === o;
  // quanto produce un campo in questa stagione
  DM.fieldYield = function (G, f, se) {
    if (f.k === 'reti') return DM.fishYield ? DM.fishYield(G, f, se) : 0;
    const b = biome(G, f.x, f.y);
    if (f.k === 'all') return (DM.FIELD_BIG.includes(b) ? FD.allT : FD.all) + (se === 'pri' ? FD.allPri : 0);
    if (FD.flat[b]) return FD.flat[b];
    if (b === 'M' && se === 'inv') return FD.patateInv;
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
      out.push({ sites: uniq, prod: 0, fish: 0, fields: 0, types: new Set() });
    });
    return out;
  }
  const netOf = (N, s) => s && N.find(n => n.sites.includes(s));
  // la rete del Porto di o più vicino a (x, y) che ha una città collegata
  function portNet(G, N, o, p) {
    const ports = G.sites.filter(s => s.o === o && s.k === 'porto').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    for (const s of ports) { const m = mainOf(G, s), n = netOf(N, m) || DM.roadLinked(G, m).map(z => netOf(N, mainOf(G, z))).find(Boolean); if (n) return n; }
    return null;
  }
  // dove va il cibo di un campo collegato (null: resta nel campo)
  function fieldNet(G, N, f) {
    const R = f.w ? f : DM.fieldRect(f), L = DM.FIELD_LINK;
    let best = null, bd = L;
    G.sites.forEach(s => { if (s.o !== f.o || inTown(G, s)) return; const d = fieldGap(G, s, R, L); if (d < bd || (d === bd && !best)) { bd = d; best = s; } });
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
    G.sites.forEach(s => { if (s.o !== u.o || inTown(G, s)) return; const d = siteGap(G, s, u.x, u.y); if (d < bd || (d === bd && !best)) { bd = d; best = s; } });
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
  // 🏘️ i Quartieri di partenza: intorno alla piazza, nei primi posti liberi (quelli che non ci stanno contano lo stesso)
  function baseQuart(G, s) {
    G.fields = G.fields || [];
    const p0 = G.p; G.p = s.o;
    let miss = 0;
    for (let q = 0; q < FD.quartBase[s.k]; q++) {
      let done = false;
      for (let r = PLAZA[s.k] + .09; r < DM.cityR(s, G) - .05 && !done; r += .02) for (let i = 0; i < 24 && !done; i++) {
        const a = i / 24 * Math.PI * 2 + r * 9 + s.id, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r, ang = a + Math.PI / 2;
        if (DM.fieldCheck(G, 'quart', x, y, ang).err) continue;
        const id = G.fields.reduce((m, z) => Math.max(m, z.id), 0) + 1;
        G.fields.push({ id, o: s.o, k: 'quart', x: +x.toFixed(3), y: +y.toFixed(3), a: +(ang % Math.PI).toFixed(3), f: 'Quartiere', c: s.id, base: 1 });
        done = true;
      }
      if (!done) miss++;
    }
    if (miss) s.qMiss = miss; else delete s.qMiss;
    G.p = p0;
  }
  DM.baseQuart = baseQuart;
  // la prima volta (e per le città nuove): gli abitanti, la scorta iniziale, i Campi di base; via le pozioni
  function init(G, o) {
    G.sites.filter(s => s.o === o && popSite(s)).forEach(s => {
      if (s.pop === undefined) { s.pop = POP(s.k); s.cibo = needOf(s) * FD.start; }
      if (!s.bf && FD.base[s.k]) { s.bf = 1; baseFields(G, s); }
      if (!s.qb && FD.quartBase[s.k]) { s.qb = 1; baseQuart(G, s); }   // 🏘️ i Quartieri di partenza (le case di sempre)
    });
    G.sites.filter(s => s.o === o && s.inv).forEach(s => { Object.keys(DM.POTIONS || {}).forEach(k => { delete s.inv.mat[k]; }); });
  }
  // all'inizio del turno di o: i campi producono, le città e le truppe mangiano
  DM.foodTurn = function (G, o) {
    DM.sweepPurses(G);
    if (!G.regni || G.phase !== 'play' || G.bat) return '';
    init(G, o); syncCity(G); G0 = G;
    const se = seasonOf(G), N = nets(G, o), msgs = [];
    // i campi
    (G.fields || []).filter(f => f.o === o && !isCityB(f.k)).forEach(f => {
      const R = DM.fieldRect(f);
      if (!fieldMine(G, f, o)) return;                                 // fuori dal tuo territorio non produce
      if (f.k === 'reti' && DM.fishTick) DM.fishTick(G, f);            // 🌿 la Posidonia: il pesce cresce se resta intatta
      if (G.units.some(u => u.o !== o && !u.carried && rectDist(R, u.x, u.y) < .05)) { f.rv = 1; return; }   // un nemico sopra: raccolto rovinato
      delete f.rv;
      const y = DM.fieldYield(G, f, se), n = fieldNet(G, N, f);
      if (n) { if (y + (f.st || 0) > 0) n.types.add(DM.fieldType(G, f)); n.prod += y + (f.st || 0); n.fields++; delete f.st; }
      else f.st = Math.min((f.st || 0) + y, DM.fieldHold(G, f));         // non collegato: il cibo resta nel campo (fino a quando è pieno)
    });
    // 🦪 le Stazioni di pesca: le barche portano le cozze al tuo Porto più vicino collegato a una tua città
    // (il Porto è come in Damamondo normale: non pesca; si pesca con le Reti)
    G.sites.filter(s => s.o === o && s.k === 'staz').forEach(s => {
      const n = portNet(G, N, o, s);
      if (n) { n.prod += FD.cozze; n.cozze = (n.cozze || 0) + FD.cozze; n.types.add('cozze'); s.fed = 1; } else s.fed = 0;
    });
    // le truppe: vicine alla rete mangiano da lì, lontane dalla loro scorta (6 giri)
    const eaters = new Map(), hungryU = [], fedU = [];
    G.units.filter(u => u.o === o && !u.carried).forEach(u => {
      const n = unitNet(G, N, u);
      if (n) { if (!eaters.has(n)) eaters.set(n, []); eaters.get(n).push(u); }
      else {
        const cv = foodCart(G, u);   // 🛒 un Carro di viveri vicino: mangia da lì
        if (cv) { cv.cg.cibo = r1(cv.cg.cibo - FD.troop); u.sc = FD.away; fedU.push(u); return; }
        u.sc = (u.sc === undefined ? FD.away : u.sc) - 1; if (u.sc < 0) { u.sc = 0; hungryU.push(u); }
      }
    });
    // si mangia: prima la gente, poi le truppe; il resto si divide tra le città della rete (quello che non ci sta si perde)
    N.forEach(n => {
      let tot = n.sites.reduce((t, s) => t + (s.cibo || 0), 0) + n.prod;
      const need = n.sites.reduce((t, s) => t + needOf(s), 0);
      const hungry = tot + 1e-9 < need;
      tot = Math.max(0, tot - need);
      (eaters.get(n) || []).forEach(u => { if (tot >= FD.troop) { tot -= FD.troop; u.sc = FD.away; fedU.push(u); } else hungryU.push(u); });
      const room = n.sites.reduce((t, s) => t + cap(s), 0), keep = Math.min(tot, room), extra = tot > room + 1e-9;   // scorta piena e cibo in più: la gente cresce
      n.sites.forEach(s => {
        s.cibo = room > 0 ? keep * cap(s) / room : 0;
        if (hungry) {
          const before = s.pop;
          s.pop = Math.max(Math.round(POP(s.k) * FD.minPop), Math.round(s.pop * (1 - FD.lose)));
          s.fame = 1; delete s.grew;
          if (before > s.pop) { msgs.push('🍞 Fame a ' + DM.siteCall(G, s) + ': ' + DM.fmtN(before - s.pop) + ' abitanti in meno.'); DM.cityNews(G, s, '🍞 C’è fame: ' + DM.fmtN(before - s.pop) + ' abitanti in meno.'); }
        } else {
          delete s.fame;
          const lim = DM.popLimit(G, s);   // 🏘️ il limite degli abitanti (i Quartieri); chi è già sopra non perde nessuno
          delete s.full;
          if (extra && s.pop < lim) { s.pop = Math.min(lim, Math.ceil(s.pop * (1 + (DM.cityHas(G, s, 'pozzo') ? FD.growPozzo : FD.grow) * (DM.growMul ? DM.growMul(G, s) : 1)))); s.grew = 1; }
          else { delete s.grew; if (extra) s.full = 1; }
        }
      });
      n.lost = tot - keep;
      n.sites.forEach(s => { delete s.coz; if (n.types.size) { s.vr = s.vr || {}; n.types.forEach(t => { s.vr[t] = G.round || 1; }); } });   // 🍽️ la varietà: quando è arrivato ogni tipo
      // 🦪 le cozze nella scorta (si vendono al triplo); 🛒 il Mercato non vende più da solo (17 dicembre): decidi tu
      n.sites.forEach(z => { z.cz = Math.min(z.cibo || 0, (z.cz || 0) + (n.cozze || 0) * (room > 0 ? cap(z) / room : 0)); if (z.cz < .05) delete z.cz; });
      const mk = n.sites.find(z => DM.cityHas(G, z, 'mercato'));
      if (mk && n.lost >= .5) msgs.push('🛒 La scorta di ' + DM.siteCall(G, mk) + ' è piena: ' + DM.fmtT(n.lost) + ' di cibo perso. Vendilo al Mercato (tocca il Municipio nello zoom).');
    });
    // chi mangia recupera un po' di vita, chi non mangia no (22 dicembre: prima le truppe affamate perdevano vita).
    // Dove si riposa già (Caserma, Porto, Aeroporto) vale solo il riposo: i due non si sommano
    const maxU = u => u.mx || DM.TROOPS[u.t].hp, healed = fedU.filter(u => u.hp > 0 && u.hp < maxU(u) && !(DM.restsHere && DM.restsHere(G, u)));
    healed.forEach(u => { u.hp = Math.min(maxU(u), u.hp + Math.ceil(maxU(u) * FD.heal)); });
    if (healed.length) msgs.push('🍞 ' + healed.length + (healed.length === 1 ? ' truppa ha mangiato e recupera' : ' truppe hanno mangiato e recuperano') + ' un po’ di vita.');
    const fresh = hungryU.filter(u => !u.fame).length;   // l'avviso solo la prima volta
    G.units.filter(u => u.o === o).forEach(u => { delete u.fame; });
    hungryU.forEach(u => { u.fame = 1; });
    if (fresh) msgs.push('🍞 ' + fresh + (fresh === 1 ? ' truppa è rimasta senza cibo: non recupera' : ' truppe sono rimaste senza cibo: non recuperano') + ' vita finché non mangia' + (fresh === 1 ? '' : 'no') + '.');
    // l'inverno arriva: la scorta basta?
    const w = toWinter(G);
    if (w > 0 && w <= 3) N.forEach(n => {
      const need = n.sites.reduce((t, s) => t + needOf(s), 0), have = n.sites.reduce((t, s) => t + (s.cibo || 0), 0);
      const g = need > 0 ? Math.floor(have / need) : 99, main = n.sites.find(s => s.k === 'cap') || n.sites[0];
      if (g < 6 + w) msgs.push('❄️ Mancano ' + w + (w === 1 ? ' giro' : ' giri') + ' all’inverno: la scorta di ' + DM.siteCall(G, main) + ' basta per ' + g + (g === 1 ? ' giro' : ' giri') + '.');
    });
    if (seasonOf(G) !== seasonOf(G, (G.round || 1) - 1) && G.p === o) msgs.unshift(DM.regniDate(G).icon + ' Comincia l’' + (seasonOf(G) === 'est' ? 'estate' : seasonOf(G) === 'aut' ? 'autunno' : seasonOf(G) === 'inv' ? 'inverno' : 'primavera') + '.');
    if (DM.isBot && DM.isBot(G, o)) botFarm(G, o);
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  // 🍽️ la varietà del cibo: i tipi arrivati in città negli ultimi 8 giri; +5 di contentezza per ogni tipo oltre il primo
  // (le cozze +10), al massimo +20. Il tipo è quello del terreno: grano, patate, maiali e galline, pesce, cozze…
  DM.fieldType = (G, f) => f.f || (DM.fieldFood(G, f.k, f.x, f.y, f.o) || ['cibo'])[0];
  const FOOD_ICO = { cozze: '🦪', pesce: '🐟' };
  [DM.FIELD_CROP, DM.FIELD_ANIMAL, { t: DM.FIELD_TOWN }].forEach(L => Object.values(L).forEach(v => { FOOD_ICO[v[0]] = v[1]; }));
  DM.foodVariety = function (G, s) {
    const list = Object.keys((s && s.vr) || {}).filter(t => (G.round || 1) - s.vr[t] < FD.typeGiri), coz = list.includes('cozze');
    const pts = list.length < 2 ? 0 : Math.min(FD.typeMax, (list.length - 1 - (coz ? 1 : 0)) * FD.typePt + (coz ? FD.typeCozze : 0));
    return { list, n: list.length, pts, ico: list.map(t => FOOD_ICO[t] || '🍽️').join(' ') };
  };
  // 🛒 vendere al Mercato la scorta della città: qty in tonnellate, oppure 'resto' (tutto tranne 3 giri)
  DM.sellFood = function (G, site, qty) {
    const s = mainOf(G, site);
    if (!G.regni || !s || s.o !== G.p) return { err: 'Si vende solo nelle tue città.' };
    if (!DM.cityHas(G, s, 'mercato')) return { err: 'Qui non c’è un Mercato.' };
    const most = Math.max(0, (s.cibo || 0) - needOf(s) * FD.sellKeep);
    const n = r1(Math.min(qty === 'resto' ? most : +qty || 0, s.cibo || 0));
    if (n < .1) return { err: qty === 'resto' ? 'Nella scorta ci sono meno di ' + FD.sellKeep + ' giri di cibo: non vendo niente.' : 'Non c’è abbastanza cibo nella scorta.' };
    const cz = Math.min(n, s.cz || 0), m = Math.round((n - cz + cz * FD.cozzeSell) * FD.sell);
    s.cibo = (s.cibo || 0) - n; if (cz) { s.cz -= cz; if (s.cz < .05) delete s.cz; }
    s.inv.mon += m;
    return { msg: '🛒 Venduti ' + DM.fmtT(n) + ' di cibo' + (cz >= .5 ? ' (' + DM.fmtT(cz) + ' di cozze, al triplo)' : '') + ': +' + DM.fmtN(m) + ' soldi in ' + DM.siteCall(G, s) + '.', m };
  };
  DM.sellMost = (G, s) => Math.max(0, r1(((mainOf(G, s) || s).cibo || 0) - needOf(mainOf(G, s) || s) * FD.sellKeep));
  DM.fieldHold = (G, f) => f.k === 'reti' ? FD.hold.reti : f.k === 'all' ? (DM.FIELD_BIG.includes(biome(G, f.x, f.y)) ? FD.hold.allT : FD.hold.all) : FD.hold.campo;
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
    return G.units.find(c => c.o === u.o && !c.carried && !c.tr && c.cg && c.cg.cibo >= FD.troop && Math.hypot(c.x - u.x, c.y - u.y) <= FD.cartNear) || null;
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
    if (n < .1) return 'La scorta di questa città è piena' + (DM.cityHas(G, s, 'granaio') ? ' (ogni Dispensa in più tiene 500 t).' : ' (una Dispensa ne tiene 500 t in più).');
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
    (G.fields || []).filter(f => f.o === s.o && !isCityB(f.k) && fieldMine(G, f, s.o)).forEach(f => { if (fieldNet(G, N, f) === n) prod += DM.fieldYield(G, f, se); });
    G.sites.filter(z => z.o === s.o && z.k === 'staz').forEach(z => { if (portNet(G, N, s.o, z) === n) prod += FD.cozze; });
    const need = n.sites.reduce((t, z) => t + needOf(z), 0), have = n.sites.reduce((t, z) => t + (z.cibo || 0), 0);
    const giri = need > 0 ? Math.floor(have / need) : 99;
    return { vr: DM.foodVariety(G, s), pop: s.pop, base: POP(s.k), cibo: s.cibo || 0, need: needOf(s), giri, prod, netNeed: need, many: n.sites.length, fame: !!s.fame, cresce: !!s.grew, full: !!s.full, lim: DM.popLimit(G, s), cz: s.cz || 0, keep: keepOf(s), baseT: needOf(s) * keepOf(s), disp: nDisp(s), capT: cap(s), edifici: DM.CITY_B.filter(k => DM.cityHas(G, s, k)), col: giri >= 6 ? '#1f9a43' : giri >= 3 ? '#c98a0c' : '#d9342b' };
  };
  // la rendita dipende dagli abitanti (una città affamata perde gente, e quindi soldi)
  // (con più gente cresce più piano: il doppio degli abitanti = una volta e mezza i soldi)
  DM.incomeMul = (G, s) => { if (!G.regni || s.pop === undefined || !POP(s.k)) return 1; const r = s.pop / POP(s.k); return r <= 1 ? r : 1 + (r - 1) / 2; };
  DM.unitFoodText = function (G, u) {
    if (!G.regni || u.carried) return '';
    const n = unitNet(G, nets(G, u.o), u);
    const load = '';
    if (!n && foodCart(G, u)) return load + ' · 🍞 mangia dal Carro dei viveri';
    return load + (n ? ' · 🍞 mangia dalla sua città' + (u.fame ? ' (ma non c’è cibo: non recupera vita)' : ' (e recupera un po’ di vita)') : ' · 🍞 lontana da casa: scorta per ' + (u.sc === undefined ? FD.away : u.sc) + ' giri' + (u.fame ? ' (senza cibo: non recupera vita)' : ''));
  };
  // D'inverno a terra ci si muove più piano: Tundra, Montagna e Alta montagna × 0,75, Glaciale (le bufere) × 0,5
  DM.WINTER_SLOW = { T: .75, M: .75, A: .75, H: .5 };
  const speedAt0 = DM.speedAt;
  if (speedAt0) DM.speedAt = function (G, u, x, y) {
    const v = speedAt0.apply(this, arguments), k = G && G.regni && v > 0 && seasonOf(G) === 'inv' && DM.TROOPS[u.t] && DM.TROOPS[u.t].kind === 'land' ? DM.WINTER_SLOW[DM.bAt(G, x, y)] : 0;
    return k ? Math.max(.05, Math.round(v * k * 100) / 100) : v;
  };

  // i bot mettono campi vicino alle loro città, finché non bastano (2 a turno, di più con più città o se manca il cibo).
  // Quanti: quelli di base (8 la Capitale, 4 una Città) e poi quelli che servono a tutta la gente e alle truppe
  // un bot mette un edificio nella sua città (se ha i soldi e trova il posto)
  function botCity(G, s, k) {
    if (s.nb && s.nb[k] > G.round) return false;   // poco fa non c'era posto: si riprova tra qualche giro
    for (let r = PLAZA[s.k] + .07; r < DM.cityR(s, G) - .05; r += .03) for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + r * 7, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r;
      if (DM.fieldCheck(G, k, x, y, 0).err) continue;
      return !DM.placeField(G, k, x, y, 0).err;
    }
    s.nb = Object.assign({}, s.nb, { [k]: G.round + 4 });
    return false;
  }
  DM.botCityPut = botCity;   // lo usa anche js/botregni.js
  function botFarm(G, o) {
    const target = { cap: 8, citta: 4 };
    let placed = 0, tries = 500;   // al massimo 500 prove a turno: sul telefono il turno deve restare veloce
    const list = G.sites.filter(s => s.o === o && target[s.k]);
    // un Campo dà in media 14 t a giro (nell'anno intero)
    const eat = G.sites.reduce((t, s) => t + (s.o === o && s.pop ? needOf(s) : 0), 0) + G.units.filter(u => u.o === o).length * FD.troop;
    const lack = Math.max(0, Math.ceil(eat / 14) - (G.fields || []).filter(f => f.o === o && !isCityB(f.k)).length);
    const most = 2 + Math.floor(list.length / 3) + Math.min(3, Math.floor(lack / 4));
    for (let i = G.round % Math.max(1, list.length); i > 0; i--) list.push(list.shift());   // ogni giro comincia da una città diversa
    list.forEach(s => {
      if (placed >= most || s.nf > G.round) return;   // qui non c'era posto: si riprova tra qualche giro
      const have = (G.fields || []).filter(f => f.o === o && !isCityB(f.k) && Math.hypot(f.x - s.x, f.y - s.y) < siteR(s) + 1).length;
      const want = target[s.k] + Math.min(8, lack);
      if (have >= want) { if (placed < most && !DM.cityHas(G, s, 'granaio') && botCity(G, s, 'granaio')) placed++; return; }   // poi la Dispensa
      const R = siteR(s), k = have % 4 === 3 ? 'reti' : have % 3 === 2 ? 'all' : 'campo';
      let poor = 0;
      const spots = [];
      for (let r = R + .15; r < R + .9; r += .06) for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 + r * 5; spots.push([s.x + Math.cos(a) * r, s.y + Math.sin(a) * r]); }
      // manca cibo: anche intorno alle Miniere e agli Accampamenti collegati, lungo le strade
      if (lack) DM.roadLinked(G, s).filter(z => z.par === undefined && !target[z.k]).sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y)).slice(0, 6)
        .forEach(z => { for (let r = .22; r < .45; r += .07) for (let i = 0; i < 8; i++) spots.push([z.x + Math.cos(i * .785 + r * 9) * r, z.y + Math.sin(i * .785 + r * 9) * r]); });
      for (const [x, y] of spots) {
        if ((k !== 'reti' && DM.terrAt(G, x, y) !== o) || (G.fields || []).some(f => rectDist(DM.fieldRect(f), x, y) === 0)) continue;   // si vede subito che non va
        if (tries-- <= 0) return;
        const ang = DM.fieldAngle(G, x, y);
        let k2 = k, c = DM.fieldCheck(G, k, x, y, ang);
        if (c.err && k === 'reti') c = DM.fieldCheck(G, k2 = 'campo', x, y, ang);
        if (c.err && k2 === 'campo') c = DM.fieldCheck(G, k2 = 'all', x, y, ang);
        if (c.err || !c.linked) continue;
        if (!DM.placeField(G, k2, x, y, ang).err) { placed++; return; }
        if (++poor > 2) return;   // il posto c'è ma mancano i soldi: un altro giro
      }
      s.nf = G.round + 4;
    });
    if (DM.botCityMore) DM.botCityMore(G, o, botCity);   // 🏗️ la seconda ondata (js/citta.js)
  }


  // ======== 🏪 il Deposito e lo scambio sicuro (17 dicembre) ========
  // Edificio grande (sulla mappa, come un Accampamento): 15.000 soldi, al massimo 3 a testa, solo in Regni.
  // Lo scambio: chi propone manda una sua truppa che porta cose (Carro, Nave, Elicottero…) con il suo carico; l'altro,
  // se accetta, manda una sua truppa con quello che gli è stato chiesto. Le truppe dello scambio vanno da sole (non
  // contano nelle mosse, non combattono); al Deposito la merce resta bloccata finché arrivano tutti e due, poi si
  // scambia e ognuno torna a casa con la merce dell'altro. Se una truppa sparisce lo scambio salta (la merce torna a
  // chi l'aveva portata); se il Deposito è conquistato o distrutto, la merce dentro è persa.
  DM.TRADE = { near: .45, water: 1, stuck: 3, foodValue: 100, depMax: 3 };
  const addDep = () => {
    if (!DM.COST || !DM.BUILDING_HP) return;
    DM.COST.dep = [{ m: 15000, r: {} }];
    DM.BUILDING_HP.dep = 5000;
    if (DM.SPAWNS) DM.SPAWNS.dep = '';
    if (DM.NAMES) DM.NAMES.dep = 'Deposito';
    DM.SITE_MAX = DM.SITE_MAX || {}; DM.SITE_MAX.dep = DM.TRADE.depMax;
    if (DM.BUYABLE && !DM.BUYABLE.includes('dep')) DM.BUYABLE.push('dep');
  };
  addDep();
  const setMode0 = DM.setMode;
  if (setMode0) DM.setMode = function () { const r = setMode0.apply(this, arguments); addDep(); return r; };
  const maxErr0 = DM.maxError;
  if (maxErr0) DM.maxError = function (G, k) {
    if (k !== 'dep') return maxErr0.apply(this, arguments);
    const n = G.sites.filter(s => s.o === G.p && s.k === 'dep').length + (DM.cur(G).res.dep || 0);
    return n >= DM.TRADE.depMax ? 'Puoi avere al massimo ' + DM.TRADE.depMax + ' Depositi.' : '';
  };
  // il Deposito c'è solo in Regni
  const banned1 = DM.banned;
  DM.banned = (G, k) => (k === 'dep' && !(G && G.regni)) || banned1(G, k);
  const bannedText1 = DM.bannedText;
  DM.bannedText = k => k === 'dep' ? 'Il Deposito c’è solo in Regni.' : bannedText1(k);

  const atWar = (G, a, b) => a !== b && a >= 0 && b >= 0 && ((DM.dipWar && DM.dipWar(G, a, b)) || (DM.atWar && DM.atWar(G, a, b)));
  DM.tradeWar = atWar;
  const alive = (G, o) => o >= 0 && G.players[o] && !G.players[o].out;
  DM.depUsable = (G, o, d) => !!(G.regni && d && d.k === 'dep' && alive(G, o) && !atWar(G, o, d.o));
  const airOk = (G, d) => G.sites.some(s => s.k === 'aer' && Math.hypot(s.x - d.x, s.y - d.y) <= 1);
  const tradeOf = (G, id) => (G.trades || []).find(t => t.id === id) || null;
  DM.tradeOf = tradeOf;
  // le cose: { mon, mat: {}, cibo }
  const emptyG = () => ({ mon: 0, mat: {} });
  const goodsOf = g => ({ mon: g.mon || 0, mat: Object.assign({}, g.mat || {}), cibo: g.cibo || 0 });
  const addGoods = (c, g) => {
    const t = c.cg || (c.cg = emptyG());
    t.mon = (t.mon || 0) + (g.mon || 0);
    Object.keys(g.mat || {}).forEach(m => { if (g.mat[m] > 0) t.mat[m] = (t.mat[m] || 0) + g.mat[m]; });
    if (g.cibo > 0) t.cibo = r1((t.cibo || 0) + g.cibo);
  };
  const haveOf = (g, k) => !g ? 0 : k === 'mon' ? g.mon || 0 : k === 'cibo' ? g.cibo || 0 : (g.mat && g.mat[k]) || 0;
  const takeOne = (c, k, q) => {   // toglie q della cosa k dal carico e la restituisce come "cose"
    const g = c.cg, out = emptyG();
    if (k === 'mon') { g.mon -= q; out.mon = q; } else if (k === 'cibo') { g.cibo = r1(g.cibo - q); out.cibo = q; } else { g.mat[k] -= q; out.mat[k] = q; }
    return out;
  };
  const takeAll = c => { const g = goodsOf(c.cg || emptyG()); c.cg = emptyG(); return g; };
  DM.goodsText = function (g) {
    const out = [];
    if (g.mon > 0) out.push(DM.fmtN(g.mon) + ' soldi');
    Object.keys(g.mat || {}).forEach(m => { if (g.mat[m] > 0) out.push(DM.fmtQty(m, g.mat[m]) + ' di ' + DM.nameOf(m).toLowerCase()); });
    if (g.cibo > 0) out.push(DM.fmtT(g.cibo) + ' di cibo');
    return out.join(', ') || 'niente';
  };
  const wantGoods = w => { const g = emptyG(); if (w.k === 'mon') g.mon = w.q; else if (w.k === 'cibo') g.cibo = w.q; else g.mat[w.k] = w.q; return g; };
  DM.wantText = w => DM.goodsText(wantGoods(w));
  // quanto vale (per i bot): i soldi, i materiali al prezzo del Banco, il cibo 100 soldi la tonnellata (il doppio del Mercato)
  DM.goodsValue = function (G, g) {
    let v = g.mon || 0;
    Object.keys(g.mat || {}).forEach(m => { const B = DM.BANK && DM.BANK[m]; if (B && g.mat[m] > 0) v += g.mat[m] * (DM.bankPrice ? DM.bankPrice(G, m) : B[1]) / B[0]; });
    return v + (g.cibo || 0) * DM.TRADE.foodValue;
  };
  // le truppe che possono fare uno scambio a questo Deposito: tue, che portano cose, sole (non in un esercito), libere
  DM.tradeUnits = (G, o, d) => G.units.filter(u => u.o === o && DM.CARGO_CAP[u.t] && !u.carried && !u.tr && !u.g && DM.armyOf(G, u).length === 1 && (u.t !== 'A' || airOk(G, d)));
  const unlock = u => { if (u) { delete u.tr; delete u.trGo; delete u.trS; } };
  const unitOf = (G, id, o) => { const u = DM.unitById ? DM.unitById(G, id) : G.units.find(z => z.id === id); return u && u.o === o && G.units.includes(u) ? u : null; };

  DM.proposeTrade = function (G, d, b, u, want) {
    if (!G.regni) return { err: 'Gli scambi al Deposito ci sono solo in Regni.' };
    if (!d || d.k !== 'dep' || !G.sites.includes(d)) return { err: 'Scegli un Deposito.' };
    if (!DM.depUsable(G, G.p, d)) return { err: 'Sei in guerra con chi ha questo Deposito: non lo puoi usare.' };
    if (b === G.p || !alive(G, b)) return { err: 'Con chi vuoi scambiare?' };
    if (atWar(G, G.p, b)) return { err: 'Siete in guerra: niente scambi.' };
    if (!DM.depUsable(G, b, d)) return { err: G.names[b] + ' è in guerra con chi ha questo Deposito.' };
    if (!u || !DM.tradeUnits(G, G.p, d).includes(u)) return { err: 'Scegli una tua truppa libera che porta cose (l’Aereo Carro solo se c’è un Aeroporto vicino al Deposito).' };
    if (!(DM.cargoPts(u.cg || emptyG()) > 0)) return { err: 'La truppa è vuota: prima carica la merce che vuoi dare.' };
    const q = Math.floor(+want.q * (want.k === 'cibo' ? 10 : 1)) / (want.k === 'cibo' ? 10 : 1);
    if (!(q > 0) || !(want.k === 'mon' || want.k === 'cibo' || (DM.ITEMS || []).includes(want.k))) return { err: 'Che cosa vuoi in cambio, e quanto?' };
    G.trades = G.trades || [];
    const t = { id: G.trades.reduce((m, z) => Math.max(m, z.id), 0) + 1, a: G.p, b, dep: d.id, dO: d.o, ua: u.id, give: goodsOf(u.cg), want: { k: want.k, q }, st: 'prop', r: G.round };
    G.trades.push(t);
    u.tr = t.id;
    let msg = '📨 Proposta mandata a ' + G.names[b] + ': dai ' + DM.goodsText(t.give) + ' per ' + DM.wantText(t.want) + '.';
    if (DM.isBot && DM.isBot(G, b)) msg += ' ' + botAnswer(G, t, d);
    else msg += ' Risponderà nel suo turno.';
    return { t, msg };
  };
  function startTrade(G, t, v) {
    t.ub = v.id; t.st = 'go'; v.tr = t.id;
    const ua = unitOf(G, t.ua, t.a);
    if (ua) ua.trGo = 'dep';
    v.trGo = 'dep';
  }
  DM.acceptTrade = function (G, t, v) {
    if (!t || t.st !== 'prop' || t.b !== G.p) return { err: 'Non c’è niente da accettare.' };
    const d = DM.siteById(G, t.dep);
    if (!v || !DM.tradeUnits(G, G.p, d).includes(v)) return { err: 'Scegli una tua truppa libera che porta cose.' };
    if (haveOf(v.cg, t.want.k) + 1e-9 < t.want.q) return { err: 'Su questa truppa non c’è ' + DM.wantText(t.want) + ': prima caricalo.' };
    startTrade(G, t, v);
    return { msg: '🤝 Scambio accettato: le truppe partono da sole per il Deposito (non contano nelle mosse).' };
  };
  DM.refuseTrade = function (G, t) {
    if (!t || t.st !== 'prop' || (t.b !== G.p && t.a !== G.p)) return { err: 'Non c’è niente da rifiutare.' };
    t.st = 'off'; unlock(unitOf(G, t.ua, t.a));
    return { msg: t.a === G.p ? 'Proposta ritirata.' : 'Proposta rifiutata.' };
  };
  // il bot risponde subito: accetta se gli conviene e ha (o può caricare) quello che gli chiedi
  function botAnswer(G, t, d) {
    const give = DM.goodsValue(G, t.give), get = DM.goodsValue(G, wantGoods(t.want));
    if (give < get * .9) { t.st = 'off'; unlock(unitOf(G, t.ua, t.a)); return G.names[t.b] + ' rifiuta: non gli conviene.'; }
    const k = t.want.k, q = t.want.q;
    for (const v of DM.tradeUnits(G, t.b, d)) {
      if (haveOf(v.cg, k) >= q) { startTrade(G, t, v); return G.names[t.b] + ' accetta! Le truppe partono da sole per il Deposito.'; }
      const s = G.sites.find(z => z.o === t.b && Math.hypot(z.x - v.x, z.y - v.y) <= 1 && (k === 'cibo' ? popSite(mainOf(G, z)) && (mainOf(G, z).cibo || 0) >= q : haveOf(DM.purse(G, z), k) >= q));
      if (!s) continue;
      const room = k === 'cibo' ? DM.foodRoom(v) : DM.cargoRoom(v, k);
      if (room + 1e-9 < q) continue;
      if (k === 'cibo') { mainOf(G, s).cibo -= q; addGoods(v, { cibo: q }); } else if (k === 'mon') { DM.purse(G, s).mon -= q; addGoods(v, { mon: q }); } else { DM.purse(G, s).mat[k] -= q; addGoods(v, { mat: { [k]: q } }); }
      startTrade(G, t, v);
      return G.names[t.b] + ' accetta! Le truppe partono da sole per il Deposito.';
    }
    t.st = 'off'; unlock(unitOf(G, t.ua, t.a));
    return G.names[t.b] + ' rifiuta: non ha una truppa pronta con quella merce.';
  }
  // lo scambio salta: chi aveva portato la merce se la riprende (se il Deposito c'è ancora) e torna libero
  function fail(G, t, why, lost) {
    if (t.st === 'off' || t.st === 'done') return '';
    const back = t.st !== 'back';
    t.st = 'off';
    [[t.ua, t.a, 'inA'], [t.ub, t.b, 'inB']].forEach(([id, o, k]) => {
      const u = id !== undefined ? unitOf(G, id, o) : null;
      if (u && back && t[k] && !lost) addGoods(u, t[k]);
      unlock(u);
    });
    delete t.inA; delete t.inB;
    return '🤝 Lo scambio tra ' + G.names[t.a] + ' e ' + G.names[t.b] + ' salta: ' + why + (lost ? ' La merce nel Deposito è persa.' : '');
  }
  DM.failTrade = fail;
  // un passo da solo verso (tx, ty): in linea dritta, girando un po' se c'è un ostacolo
  function autoStep(G, u, tx, ty, reach) {
    const d0 = Math.hypot(tx - u.x, ty - u.y);
    if (d0 <= reach) return 'arrived';
    const budget = Math.max(DM.speedAt(G, u, u.x, u.y), .3) * (DM.MOVES_PER_TURN && DM.MOVES_PER_TURN[u.t] || 1);
    let best = null, bd = d0;
    for (const off of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.5, -1.5]) {
      const a = Math.atan2(ty - u.y, tx - u.x) + off;
      let x = u.x, y = u.y;
      for (let L = .05; L <= budget + 1e-9; L += .05) {
        const nx = u.x + Math.cos(a) * L, ny = u.y + Math.sin(a) * L;
        if (!DM.canStand(G, u.t, nx, ny, u.o)) break;
        x = nx; y = ny;
        if (Math.hypot(tx - x, ty - y) <= reach * .8) break;
      }
      const dd = Math.hypot(tx - x, ty - y);
      if (dd < bd - .05) { bd = dd; best = [x, y]; }
      if (best && off === 0) break;
    }
    if (!best) return 'stuck';
    u.x = +best[0].toFixed(3); u.y = +best[1].toFixed(3);
    return bd <= reach ? 'arrived' : 'moved';
  }
  const reachOf = u => DM.TROOPS[u.t] && DM.TROOPS[u.t].kind === 'sea' ? DM.TRADE.water : DM.TRADE.near;
  const homeOf = (G, u) => G.sites.filter(s => s.o === u.o && popSite(s)).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0] || null;
  // all'inizio del turno di o: i controlli di tutti gli scambi, poi le sue truppe dello scambio fanno il loro passo
  DM.tradeTurn = function (G, o) {
    if (!G.regni || !G.trades || !G.trades.length) return '';
    const msgs = [], mine = t => t.a === o || t.b === o;
    G.trades.forEach(t => {
      if (t.st !== 'prop' && t.st !== 'go' && t.st !== 'back') return;
      const d = DM.siteById(G, t.dep), ua = unitOf(G, t.ua, t.a), ub = t.ub !== undefined ? unitOf(G, t.ub, t.b) : null;
      let m = '';
      if (t.st !== 'back') {
        if (!d || !G.sites.includes(d)) m = fail(G, t, 'il Deposito è stato distrutto.', true);
        else if (d.o !== t.dO) m = fail(G, t, 'il Deposito è stato conquistato.', true);
        else if (atWar(G, t.a, t.b) || !DM.depUsable(G, t.a, d) || !DM.depUsable(G, t.b, d)) m = fail(G, t, 'è scoppiata la guerra.');
        else if (!ua || (t.st === 'go' && !ub)) m = fail(G, t, 'una delle truppe non c’è più.');
      }
      if (m) { if (mine(t)) msgs.push(m); return; }
      if (t.st === 'prop') { if (t.b === o) msgs.push('📨 ' + G.names[t.a] + ' ti propone uno scambio: ' + DM.goodsText(t.give) + ' per ' + DM.wantText(t.want) + '. Tocca il Deposito per rispondere.'); return; }
      // il passo delle truppe di o
      [[ua, 'inA'], [ub, 'inB']].forEach(([u, k]) => {
        if (!u || u.o !== o || !u.tr) return;
        if (u.trGo === 'dep') {
          if (t[k]) return;   // è già lì e aspetta
          const r = autoStep(G, u, d.x, d.y, reachOf(u));
          if (r === 'stuck') { u.trS = (u.trS || 0) + 1; if (u.trS >= DM.TRADE.stuck) msgs.push(fail(G, t, 'la truppa di ' + G.names[o] + ' non trova la strada per il Deposito.')); return; }
          u.trS = 0;
          if (r === 'arrived') {
            t[k] = u === ua ? takeAll(u) : takeOne(u, t.want.k, t.want.q);
            msgs.push('🏪 La tua truppa è al Deposito e ha scaricato ' + DM.goodsText(t[k]) + ' (bloccato finché arriva anche l’altra).');
          }
        } else if (u.trGo === 'home') {
          const h = homeOf(G, u);
          const r = h ? autoStep(G, u, h.x, h.y, 1) : 'arrived';
          if (r === 'stuck') { u.trS = (u.trS || 0) + 1; if (u.trS >= DM.TRADE.stuck) { unlock(u); msgs.push('🏠 La tua truppa non trova la strada di casa: ora la guidi tu.'); } return; }
          if (r === 'arrived') { unlock(u); msgs.push('🏠 La tua truppa è tornata a casa con ' + DM.goodsText(goodsOf(u.cg || emptyG())) + ': scaricala dove vuoi.'); }
        }
      });
      if (t.st === 'go' && t.inA && t.inB && ua && ub) {   // tutti e due al Deposito: lo scambio
        addGoods(ua, t.inB); addGoods(ub, t.inA);
        delete t.inA; delete t.inB;
        t.st = 'back'; ua.trGo = ub.trGo = 'home';
        msgs.push('🤝 Scambio fatto al Deposito tra ' + G.names[t.a] + ' e ' + G.names[t.b] + '! Le truppe tornano a casa da sole.');
      }
      if (t.st === 'back' && !(ua && ua.tr === t.id) && !(ub && ub.tr === t.id)) t.st = 'done';
    });
    G.trades = G.trades.filter(t => t.st === 'prop' || t.st === 'go' || t.st === 'back' || G.round - t.r < 48);
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  // chi prende in mano una truppa dello scambio (la muove o spara): lo scambio salta (al ritorno: torna libera)
  const grab = (G, u) => {
    let m = '';
    DM.armyOf(G, u).filter(v => v.tr).forEach(v => {
      const t = tradeOf(G, v.tr);
      if (t && (t.st === 'prop' || t.st === 'go')) m += fail(G, t, 'hai preso in mano la tua truppa.') + ' ';
      unlock(v);
    });
    return m;
  };
  const moveUnit0 = DM.moveUnit;
  if (moveUnit0) DM.moveUnit = function (G, u) {
    if (!(G && G.regni && u && u.o === G.p && DM.armyOf(G, u).some(v => v.tr))) return moveUnit0.apply(this, arguments);
    if (DM.isBot && DM.isBot(G, G.p)) return 'Sta facendo uno scambio: va da sola.';   // i bot non toccano le truppe dello scambio
    const pre = grab(G, u), r = moveUnit0.apply(this, arguments);
    return typeof r === 'string' ? pre + r : r;
  };
  const shootAt0 = DM.shootAt;
  if (shootAt0) DM.shootAt = function (G, u) {
    if (!(G && G.regni && u && u.o === G.p && u.tr)) return shootAt0.apply(this, arguments);
    if (DM.isBot && DM.isBot(G, G.p)) return 'Sta facendo uno scambio: non combatte.';
    const pre = grab(G, u), r = shootAt0.apply(this, arguments);
    if (r && typeof r === 'object' && typeof r.msg === 'string') r.msg = pre + r.msg;
    return typeof r === 'string' ? pre + r : r;
  };
  // durante lo scambio niente carichi a mano
  const busy = 'Questa truppa sta facendo uno scambio: niente carichi finché non torna a casa.';
  ['loadCargo', 'unloadCargo', 'loadFood', 'unloadFood', 'loadFieldFood'].forEach(k => {
    const f0 = DM[k];
    if (f0) DM[k] = function (G, c) { return G && G.regni && c && c.tr ? busy : f0.apply(this, arguments); };
  });

  // appena la partita comincia (tutte le Capitali al loro posto): abitanti, scorte e Campi di base per tutti
  DM.foodInit = G => { if (G.regni && G.phase === 'play' && !G.bat) G.players.forEach((q, o) => { if (!q.out) init(G, o); }); };
  const place0 = DM.placeCapital;
  if (place0) DM.placeCapital = function (G) { const r = place0.apply(this, arguments); if (G.regni) DM.foodInit(G); return r; };
  // il cibo si fa all'inizio del turno di ognuno
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    if (G.regni && G.phase === 'play') DM.tellOnly(G, G.p, DM.foodTurn(G, G.p) + DM.tradeTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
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
