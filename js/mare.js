// Damamondo – 🧪 👑 Regni: i biomi marini (decisi il 14 e il 17 dicembre). Solo in Regni: la mappa delle altre modalità
// non cambia. I biomi si calcolano dalla mappa che c'è già: le Acque basse (entro 1 cm dalla costa), il Mare profondo,
// la Barriera corallina (vicino a Giungla e Deserto), la Posidonia (vicino a Pianura e Montagna), le Infiltrazioni
// fredde (le cozze, con la Stazione di pesca), le Sorgenti idrotermali (nascoste: le trova un Sottomarino; la Miniera
// sottomarina dà rame, argento e oro) e le Scogliere (niente Porto). Nessun DOM qui.
(function (DM) {
  'use strict';
  DM.SEA = {
    near: 1,                                              // le Acque basse: entro 1 cm dalla costa
    fish: { basse: 12, prof: 4, cor: 16, pos: 8, lago: 6 },   // le Reti da pesca, t a giro (d'inverno la metà)
    posMax: 18,                                           // la Posidonia: +1 t ogni giro intatta, fino a 18
    cozze: 10, cozzeSell: 3,                              // la Stazione di pesca: 10 t di cozze a giro; il Mercato le vende al triplo
    big: 'XV',                                            // le navi grandi (da carico, Vascello) nelle acque basse vanno piano
    speed: { basse: .6, prof: 1.2, cor: .5 },
    reefHit: 200, cliffHit: 200, cliffNear: .3,           // il corallo e le scogliere rovinano le navi (vita a giro)
    posDmg: 1.25, posNear: 1,                             // i colpi dal mare alle città vicino alla Posidonia fanno più danni
    ventSee: 1, mineTable: ['rame', 'rame', 'rame', 'argento', 'argento', 'oro'],
    take: .6                                              // una tua nave entro 0,6 cm (e nessun suo difensore entro 2 cm): l'edificio di mare è tuo
  };
  const S = DM.SEA, T = () => DM.TROOPS;
  DM.SEA_NAME = { basse: '🏖️ Acque basse', prof: '🌊 Mare profondo', cor: '🪸 Barriera corallina', pos: '🌿 Foresta di alghe' };
  const KINDS = ['', 'basse', 'prof', 'cor', 'pos'];
  const SG = 5;   // celle per cm (2 mm)

  // un rumore semplice e sempre uguale per la stessa mappa (le chiazze)
  function vn(seed) {
    const h = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7 + seed * 53.3) * 43758.5453; return n - Math.floor(n); };
    const s = t => t * t * (3 - 2 * t);
    return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j);
      return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  }
  // la griglia del mare (una volta per mappa): il bioma marino di ogni cella, le scogliere, le chiazze speciali
  const CACHE = new WeakMap();
  function grid(map) {
    let c = CACHE.get(map);
    if (c && c.ver === map.version) return c;
    const W = map.W || 60, H = map.H || 42, w = Math.round(W * SG), h = Math.round(H * SG), n = w * h;
    const seed = (map.seed || 1) * 1 + 17;
    const bio = new Array(n);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) bio[j * w + i] = DM.mapAt(map, (i + .5) / SG, (j + .5) / SG);
    const sea = k => bio[k] === 'S', land = k => !!bio[k] && !DM.WATER.includes(bio[k]) && bio[k] !== 'I';
    const nb = k => { const i = k % w, j = (k - i) / w, o = []; if (i > 0) o.push(k - 1); if (i < w - 1) o.push(k + 1); if (j > 0) o.push(k - w); if (j < h - 1) o.push(k + w); return o; };
    // le scogliere, a tratti: quasi sempre dove la costa è di Montagna, Alta montagna o Glaciale, spesso nella Tundra
    // (i fiordi), qualche volta in Pianura e nel Deserto; mai nelle Paludi e nella Giungla (lì le spiagge e il fango)
    const pc = vn(seed + 1), pk = vn(seed + 2), pp = vn(seed + 3);
    const CLIFF_AT = { M: .3, A: .3, H: .35, T: .5, P: .68, D: .7 };
    const cliff = new Uint8Array(n);
    for (let k = 0; k < n; k++) if (CLIFF_AT[bio[k]] !== undefined && nb(k).some(sea)) { const i = k % w, j = (k - i) / w; if (pc(i / SG * .45, j / SG * .45) > CLIFF_AT[bio[k]]) cliff[k] = 1; }
    // la distanza dalla costa (e la terra più vicina), allargandosi dalla riva
    const dist = new Float32Array(n).fill(1e9), src = new Int32Array(n).fill(-1), q = [];
    for (let k = 0; k < n; k++) if (land(k) && nb(k).some(sea)) { dist[k] = 0; src[k] = k; q.push(k); }
    for (let a = 0; a < q.length; a++) {
      const k = q[a], s0 = src[k], si = s0 % w, sj = (s0 - si) / w;
      for (const m of nb(k)) {
        if (!sea(m)) continue;
        const mi = m % w, mj = (m - mi) / w, d = Math.hypot(mi - si, mj - sj);
        if (src[m] < 0) { dist[m] = d; src[m] = s0; q.push(m); }   // la prima volta che ci arriva (quasi la terra più vicina)
      }
    }
    const kind = new Uint8Array(n), cliffSea = new Uint8Array(n);
    for (let k = 0; k < n; k++) {
      if (!sea(k)) continue;
      const i = k % w, j = (k - i) / w, x = i / SG, y = j / SG, d = dist[k] / SG, sb = src[k] >= 0 ? bio[src[k]] : '';
      if (d <= S.near) {
        kind[k] = 'GD'.includes(sb) && pk(x * .7, y * .7) > .5 ? 3 : 'PM'.includes(sb) && pp(x * .6, y * .6) > .52 ? 4 : 1;
        if (src[k] >= 0 && cliff[src[k]]) cliffSea[k] = 1;
      } else kind[k] = 2;
    }
    // le chiazze nel mare profondo: le Infiltrazioni fredde (3-6) e le Sorgenti idrotermali (2-4), sparpagliate
    // (17 dicembre: prima potevano finire tutte nello stesso mare; ora ognuna va nel posto buono più lontano da quelle già messe)
    const rnd = (() => { let s = (seed * 9301 + 49297) % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })();
    const cand = [];
    for (let t = 0; t < 8000 && cand.length < 500; t++) {
      const k = Math.floor(rnd() * n);
      if (kind[k] !== 2 || dist[k] / SG < 2.5) continue;
      const i = k % w, j = (k - i) / w;
      if (i < 3 * SG || j < 3 * SG || i > w - 3 * SG || j > h - 3 * SG) continue;   // non sul bordo della mappa
      cand.push([+((i + .5) / SG).toFixed(2), +((j + .5) / SG).toFixed(2)]);
    }
    const spots = [], pick = (num, tag) => {
      for (let got = 0; got < num && cand.length; got++) {
        // la distanza dalle chiazze già messe; si sceglie a caso tra i posti lontani almeno il 60% del più lontano
        const d = cand.map(c => spots.length ? Math.min(...spots.map(p => Math.hypot(p.x - c[0], p.y - c[1]))) : 1), bd = Math.max(...d);
        if (spots.length && bd < 3) break;   // non c'è più posto lontano dalle altre
        const ok = d.map((v, q) => v >= Math.max(3, bd * .6) ? q : -1).filter(q => q >= 0);
        const [x, y] = cand.splice(ok[Math.floor(rnd() * ok.length)], 1)[0];
        spots.push({ id: tag + (got + 1), x, y, t: tag });
      }
    };
    pick(3 + Math.floor(rnd() * 4), 'c');
    pick(2 + Math.floor(rnd() * 3), 'v');
    c = { ver: map.version, w, h, kind, cliff, cliffSea, dist, seeps: spots.filter(p => p.t === 'c'), vents: spots.filter(p => p.t === 'v') };
    CACHE.set(map, c);
    return c;
  }
  DM.seaGrid = G => grid(G.map);
  const cell = (c, x, y) => { const i = Math.floor(x * SG), j = Math.floor(y * SG); return i >= 0 && j >= 0 && i < c.w && j < c.h ? j * c.w + i : -1; };
  // il bioma marino nel punto ('' fuori da Regni o fuori dal mare)
  DM.seaKind = (G, x, y) => { if (!G || !G.regni || !G.map) return ''; const c = grid(G.map), k = cell(c, x, y); return k < 0 ? '' : KINDS[c.kind[k]]; };
  DM.isCliff = (G, x, y) => { if (!G || !G.regni || !G.map) return false; const c = grid(G.map), k = cell(c, x, y); return k >= 0 && !!c.cliff[k]; };
  // una scogliera entro r cm
  DM.nearCliff = function (G, x, y, r) {
    if (!G || !G.regni) return false;
    const c = grid(G.map), R = Math.ceil(r * SG), i0 = Math.floor(x * SG), j0 = Math.floor(y * SG);
    for (let j = j0 - R; j <= j0 + R; j++) for (let i = i0 - R; i <= i0 + R; i++) {
      if (i < 0 || j < 0 || i >= c.w || j >= c.h || !c.cliff[j * c.w + i]) continue;
      if (Math.hypot((i + .5) / SG - x, (j + .5) / SG - y) <= r) return true;
    }
    return false;
  };
  const posNear = (G, x, y, r) => {
    for (let d = 0; d <= r + 1e-9; d += .2) for (let a = 0; a < (d ? 16 : 1); a++) if (DM.seaKind(G, x + Math.cos(a * Math.PI / 8) * d, y + Math.sin(a * Math.PI / 8) * d) === 'pos') return true;
    return false;
  };
  DM.posNear = posNear;
  DM.seeps = G => G && G.regni ? grid(G.map).seeps : [];
  DM.allVents = G => G && G.regni ? grid(G.map).vents : [];
  // le Sorgenti idrotermali trovate da p
  DM.ventsOf = (G, p) => DM.allVents(G).filter(v => G.vents && G.vents[v.id] && G.vents[v.id].includes(p));
  const isSea = u => T()[u.t] && T()[u.t].kind === 'sea';
  const scout = u => T().U ? u.t === 'U' : isSea(u);   // le trova il Sottomarino (nelle epoche senza: una nave)
  // un Sottomarino di o vicino a una sorgente: la trova (restituisce il messaggio)
  function discover(G, o) {
    if (!G.regni) return '';
    let found = 0;
    DM.allVents(G).forEach(v => {
      const seen = G.vents && G.vents[v.id];
      if (seen && seen.includes(o)) return;
      if (!G.units.some(u => u.o === o && !u.carried && scout(u) && Math.hypot(u.x - v.x, u.y - v.y) <= S.ventSee)) return;
      G.vents = G.vents || {};
      (G.vents[v.id] = G.vents[v.id] || []).push(o); found++;
    });
    return found ? ' 🌋 Il tuo Sottomarino ha trovato ' + (found === 1 ? 'una Sorgente idrotermale' : found + ' Sorgenti idrotermali') + ': la vedi solo tu. Sopra ci va la Miniera sottomarina (rame, argento e oro).' : '';
  }
  DM.seaDiscover = discover;
  const seen = (G, v, p) => !!(G.vents && G.vents[v.id] && G.vents[v.id].includes(p));
  // per i disegni: le chiazze che il giocatore vede (le infiltrazioni sempre, le sorgenti solo se le ha trovate)
  DM.seaSpots = (G, p) => DM.seeps(G).concat(DM.allVents(G).filter(v => seen(G, v, p)));
  DM.seaSig = (G, p) => G && G.regni ? DM.ventsOf(G, p).map(v => v.id).join() : '';

  // ---- le navi: più veloci al largo, le grandi piano nelle acque basse, lente sul corallo ----
  const speed0 = DM.speedAt;
  if (speed0) DM.speedAt = function (G, u, x, y) {
    const v = speed0.apply(this, arguments);
    if (!(G && G.regni && v > 0 && u && isSea(u))) return v;
    const k = DM.seaKind(G, x, y);
    const m = k === 'prof' ? S.speed.prof : k === 'cor' ? S.speed.cor : (k === 'basse' || k === 'pos') && S.big.includes(u.t) ? S.speed.basse : 1;
    return m === 1 ? v : Math.max(.05, Math.round(v * m * 100) / 100);
  };
  // il Sottomarino si nasconde solo nel Mare profondo
  const hid0 = DM.hiddenFrom;
  if (hid0) DM.hiddenFrom = function (G, u) {
    const h = hid0.apply(this, arguments);
    if (!h || !G || !G.regni || u.t !== 'U') return h;
    const k = DM.seaKind(G, u.x, u.y);
    return k === 'prof' || !k ? h : false;
  };
  // la Posidonia: i colpi dal mare agli edifici vicini fanno più danni; una battaglia in mare la rovina
  let boost = false;
  const stat0 = DM.stat;
  if (stat0) DM.stat = function (G, u) {
    const r = stat0.apply(this, arguments);
    return boost && isSea(u) && r && r[0] > 0 ? [Math.round(r[0] * S.posDmg)].concat(r.slice(1)) : r;
  };
  // [x, y, giro, numero]: le battaglie in mare e le costruzioni (le Reti guardano quelle dopo il loro ultimo giro)
  const hitAt = (G, x, y) => { G.seaN = (G.seaN || 0) + 1; G.seaHit = (G.seaHit || []).filter(h => G.round - h[2] < 3); G.seaHit.push([+(+x).toFixed(2), +(+y).toFixed(2), G.round, G.seaN]); };
  const shoot0 = DM.shootAt;
  if (shoot0) DM.shootAt = function (G, u, tg) {
    if (!(G && G.regni && u && tg)) return shoot0.apply(this, arguments);
    const site = tg.type === 'site' ? tg.s : null, A = DM.armyOf(G, u);
    const fromSea = A.some(isSea), naval = fromSea || (tg.type === 'units' && tg.lead && isSea(tg.lead));
    boost = !!(site && fromSea && DM.posNear(G, site.x, site.y, S.posNear));
    const n0 = G.shots, was = boost;
    let r;
    try { r = shoot0.apply(this, arguments); } finally { boost = false; }
    if (G.shots !== n0) {
      const tx = tg.x !== undefined ? tg.x : tg.lead ? tg.lead.x : u.x, ty = tg.y !== undefined ? tg.y : tg.lead ? tg.lead.y : u.y;
      if (naval) hitAt(G, tx, ty);
      const note = was ? ' 🌿 Vicino alla Foresta di alghe i colpi dal mare fanno più danni.' : '';
      if (note && typeof r === 'string') r += note; else if (note && r && typeof r.msg === 'string') r.msg += note;
    }
    return r;
  };
  // costruire vicino alla Posidonia la rovina (le Reti lì ricominciano da 8 t)
  const add0 = DM.addSite;
  if (add0) DM.addSite = function (G, o, k, x, y) { const s = add0.apply(this, arguments); if (G && G.regni && G.phase === 'play') hitAt(G, x, y); return s; };

  // ---- le Reti da pesca (piccole, si mettono dallo zoom come i campi) ----
  // la terra tua entro 1 cm (le Reti pescano davanti alla tua costa)
  DM.ownCoast = function (G, x, y, o) {
    for (let d = .2; d <= S.near + 1e-9; d += .2) for (let a = 0; a < 16; a++) {
      const px = x + Math.cos(a * Math.PI / 8) * d, py = y + Math.sin(a * Math.PI / 8) * d, b = DM.bAt(G, px, py);
      if (b && !DM.NO_BUILD.includes(b) && DM.terrAt(G, px, py) === o) return true;
    }
    return false;
  };
  // si possono mettere le Reti qui? (P: i punti del rettangolo) → '' oppure l'errore
  DM.seaFieldCheck = function (G, f, P) {
    for (const [px, py] of P) {
      const b = DM.bAt(G, px, py);
      if (!b || !DM.WATER.includes(b)) return 'Le Reti vanno in acqua (mare, fiumi o laghi), vicino alla tua costa.';
    }   // (19 dicembre: le Reti si possono mettere anche sulla Barriera corallina, l'unica cosa che ci va)
    if (DM.seaKind(G, f.x, f.y) === 'prof') return 'Troppo al largo: le Reti vanno entro 1 cm dalla costa.';
    if (!DM.ownCoast(G, f.x, f.y, G.p)) return 'Le Reti vanno davanti alla tua costa (entro 1 cm dal tuo territorio).';
    return '';
  };
  DM.fishYield = function (G, f, se) {
    const k = DM.seaKind(G, f.x, f.y);
    const y = DM.bAt(G, f.x, f.y) === 'F' ? S.fish.lago : k === 'pos' ? Math.min(S.posMax, S.fish.pos + (f.g || 0)) : S.fish[k] || S.fish.basse;
    return se === 'inv' ? y / 2 : y;
  };
  // all'inizio del turno: le Reti nella Posidonia pescano di più ogni giro, se nessuno la rovina (battaglia o costruzione entro 1 cm)
  DM.fishTick = function (G, f) {
    if (DM.seaKind(G, f.x, f.y) !== 'pos') { delete f.g; delete f.gs; return; }
    const hit = (G.seaHit || []).some(h => (h[3] || 0) > (f.gs || 0) && Math.hypot(h[0] - f.x, h[1] - f.y) <= S.posNear);
    f.g = hit ? 0 : Math.min(S.posMax - S.fish.pos, (f.g === undefined ? -1 : f.g) + 1);
    f.gs = G.seaN || 0;
  };
  const place0 = DM.placeField;
  if (place0) DM.placeField = function (G, k, x, y) {
    if (!(G && G.regni && G.phase === 'play')) return place0.apply(this, arguments);
    const r = place0.apply(this, arguments);
    if (r && r.f) { hitAt(G, x, y); if (k === 'reti') { r.f.gs = G.seaN; const se = DM.seasonNow(G); r.msg += ' ' + (DM.SEA_NAME[DM.seaKind(G, x, y)] || 'Lago') + ': ' + DM.fmtT(DM.fishYield(G, r.f, se)) + ' a giro.'; } }
    return r;
  };

  // ---- gli edifici di mare: la Stazione di pesca e la Miniera sottomarina (grandi, si comprano e vanno nella riserva) ----
  const SEA_B = ['staz', 'mins'];
  DM.isSeaSite = s => !!s && SEA_B.includes(s.k);
  const addKinds = () => {
    if (!DM.COST || !DM.BUILDING_HP) return;
    DM.COST.staz = [{ m: 15000, r: {} }]; DM.COST.mins = [{ m: 15000, r: {} }];
    DM.BUILDING_HP.staz = 5000; DM.BUILDING_HP.mins = 5000;
    if (DM.SPAWNS) { DM.SPAWNS.staz = ''; DM.SPAWNS.mins = ''; }
    if (DM.NAMES) { DM.NAMES.staz = 'Stazione di pesca'; DM.NAMES.mins = 'Miniera sottomarina'; }
    if (DM.FEM_SITES) SEA_B.forEach(k => { if (!DM.FEM_SITES.includes(k)) DM.FEM_SITES.push(k); });
    if (DM.BUYABLE) SEA_B.forEach(k => { if (!DM.BUYABLE.includes(k)) DM.BUYABLE.push(k); });
  };
  addKinds();
  const setMode0 = DM.setMode;
  if (setMode0) DM.setMode = function () { const r = setMode0.apply(this, arguments); addKinds(); return r; };
  const banned0 = DM.banned;
  DM.banned = (G, k) => (SEA_B.includes(k) && !(G && G.regni)) || (banned0 ? banned0(G, k) : false);
  const bannedText0 = DM.bannedText;
  DM.bannedText = k => SEA_B.includes(k) ? DM.nameOf(k) + ': c’è solo in Regni.' : bannedText0 ? bannedText0(k) : '';
  const spotNear = (list, x, y, r) => list.filter(p => Math.hypot(p.x - x, p.y - y) <= r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null;
  // il Porto non va sulle scogliere né sul corallo
  DM.portError = function (G, x, y) {
    if (!G || !G.regni) return '';
    if (DM.seaKind(G, x, y) === 'cor') return 'Sulla Barriera corallina non si costruisce niente.';
    const c = grid(G.map), k = cell(c, x, y);
    if (k >= 0 && c.cliffSea[k]) return '🪨 Lì la costa è una scogliera: niente Porto. Cerca una spiaggia.';
    return '';
  };
  const build0 = DM.buildSite;
  if (build0) DM.buildSite = function (G, k, x, y) {
    if (k === 'porto') { const e = DM.portError(G, x, y); if (e) return e; }
    if (!SEA_B.includes(k)) return build0.apply(this, arguments);
    const q = DM.cur(G);
    if (!G.regni) return DM.bannedText(k);
    if (!(q.res[k] > 0)) return 'Non hai ' + DM.nameOf(k) + ' in riserva.';
    if (!DM.troopNear(G, G.p, x, y, 2)) return 'Serve una tua truppa entro 2 cm.';
    const p = k === 'staz' ? spotNear(DM.seeps(G), x, y, .6) : spotNear(DM.ventsOf(G, G.p), x, y, .6);
    if (!p) return k === 'staz' ? 'La Stazione di pesca va sopra un’Infiltrazione fredda (🦪 le chiazze scure nel mare profondo).' : 'La Miniera sottomarina va sopra una Sorgente idrotermale che hai trovato (🌋 la trova un tuo Sottomarino che ci passa vicino).';
    if (G.sites.some(s => Math.hypot(s.x - p.x, s.y - p.y) < .3)) return 'Qui c’è già un edificio.';
    let extra, note = '';
    if (k === 'mins') { const d = DM.d6(), mt = S.mineTable[d - 1]; extra = { mt }; note = ' Il dado dice ' + d + ': ' + DM.nameOf(mt).toLowerCase() + ' (' + DM.fmtQty(mt, DM.QTY[mt]) + ' ogni 5 giri).'; }
    const s = DM.addSite(G, G.p, k, p.x, p.y, extra);
    if (extra) s.inv.mat[extra.mt] = DM.QTY[extra.mt];
    q.res[k]--;
    return DM.nameOf(k) + ' costruita.' + (k === 'staz' ? ' Ogni giro ' + S.cozze + ' t di cozze, che le barche portano al tuo Porto più vicino (collegato a una tua città).' : note);
  };
  // il Porto dentro la città: non sulle scogliere né sul corallo
  const inside0 = DM.buildInside;
  if (inside0) DM.buildInside = function (G, site, k) {
    const n0 = G.sites.length, r = inside0.apply(this, arguments);
    if (!(G && G.regni && k === 'porto' && G.sites.length > n0)) return r;
    const s = G.sites[G.sites.length - 1], e = DM.portError(G, s.x, s.y);
    if (!e) return r;
    G.sites.pop(); DM.cur(G).res.porto++;
    return e;
  };
  // la Miniera sottomarina produce come le miniere: ogni 5 giri
  const eco0 = DM.economyTick;
  if (eco0) DM.economyTick = function (G) {
    const r = eco0.apply(this, arguments);
    if (G && G.regni) G.sites.forEach(s => { const age = G.round - s.r0; if (s.k === 'mins' && s.mt && age > 0 && age % 5 === 0) s.inv.mat[s.mt] = (s.inv.mat[s.mt] || 0) + (DM.mineMul && !DM.mineMul(G, s) ? 0 : DM.QTY[s.mt]); });
    return r;
  };
  // muovendo un Sottomarino vicino a una sorgente: la trova
  const move0 = DM.moveUnit;
  if (move0) DM.moveUnit = function (G, u) {
    const r = move0.apply(this, arguments);
    if (!(G && G.regni && u && u.o === G.p)) return r;
    const m = discover(G, G.p);
    if (m && typeof r === 'string') return r + m;
    if (m && r && typeof r.msg === 'string') r.msg += m;
    return r;
  };

  // all'inizio del turno di o: il corallo e le scogliere rovinano le navi, le sorgenti trovate, gli edifici di mare presi
  DM.seaTurn = function (G, o) {
    if (!G.regni || G.phase !== 'play' || G.bat) return '';
    const msgs = [];
    let reef = 0, rock = 0;
    G.units.filter(u => u.o === o && !u.carried && isSea(u)).forEach(u => {
      if (G.sites.some(s => s.o === o && s.k === 'porto' && Math.hypot(s.x - u.x, s.y - u.y) <= .6)) return;   // nel tuo Porto le navi sono al sicuro
      if (DM.seaKind(G, u.x, u.y) === 'cor') { u.hp -= S.reefHit; reef++; } else if (DM.nearCliff(G, u.x, u.y, S.cliffNear)) { u.hp -= S.cliffHit; rock++; }
    });
    if (reef || rock) {
      const dead = DM.cleanupDead ? DM.cleanupDead(G) : [];
      if (reef) msgs.push('🪸 ' + (reef === 1 ? 'Una tua nave si rovina' : reef + ' tue navi si rovinano') + ' sulla Barriera corallina (-' + S.reefHit + ' di vita).');
      if (rock) msgs.push('🪨 ' + (rock === 1 ? 'Una tua nave si rovina' : rock + ' tue navi si rovinano') + ' contro la scogliera (-' + S.cliffHit + ' di vita).');
      if (dead.length) msgs.push('Affondate: ' + dead.length + '.');
    }
    // gli edifici di mare degli altri: una tua nave vicina e nessun suo difensore entro 2 cm → sono tuoi
    G.sites.filter(s => DM.isSeaSite(s) && s.o !== o && s.o >= 0).forEach(s => {
      const q = s.o;
      if ((DM.allied && DM.allied(G, o, q)) || (DM.noWar && DM.noWar(G, o, q))) return;
      if (!G.units.some(u => u.o === o && !u.carried && isSea(u) && Math.hypot(u.x - s.x, u.y - s.y) <= S.take)) return;
      if (G.units.some(u => u.o === q && !u.carried && Math.hypot(u.x - s.x, u.y - s.y) <= 2)) return;
      s.o = o;
      if (s.k === 'mins') DM.allVents(G).forEach(v => { if (Math.hypot(v.x - s.x, v.y - s.y) < .1) { G.vents = G.vents || {}; (G.vents[v.id] = G.vents[v.id] || []).includes(o) || G.vents[v.id].push(o); } });
      msgs.push('⚓ Hai preso ' + (s.k === 'staz' ? 'la Stazione di pesca' : 'la Miniera sottomarina') + ' di ' + G.names[q] + '!');
    });
    const d = discover(G, o);
    return (msgs.length ? ' ' + msgs.join(' ') : '') + d;
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    if (G && G.regni && G.phase === 'play') DM.tellOnly(G, G.p, DM.seaTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };
  // per lo schermo: che mare c'è qui
  DM.seaText = function (G, x, y) {
    const k = DM.seaKind(G, x, y);
    if (!k) return '';
    const t = { basse: 'le navi grandi vanno piano, il Sottomarino si vede, tanto pesce', prof: 'le navi vanno più veloci, il Sottomarino è nascosto', cor: 'le navi vanno piano e si rovinano, moltissimo pesce (solo le Reti: nient’altro si costruisce)', pos: 'il pesce cresce se resta intatta; i colpi dal mare alle città vicine fanno più danni' }[k];
    return DM.SEA_NAME[k] + ': ' + t + '.';
  };

  // ---- il disegno sulla mappa normale (solo in Regni): le sfumature del mare, le scogliere, le chiazze ----
  const L = { key: '', c: null };
  const TINT = { 1: [120, 200, 230, .28], 2: [20, 60, 120, .22], 3: [70, 220, 210, .5], 4: [40, 120, 80, .45] };
  DM.seaLayer = function (G, p) {
    if (!G || !G.regni || !G.map || typeof document === 'undefined') return null;
    const c = grid(G.map), key = (G.map.seed || 0) + '|' + G.map.version + '|' + DM.seaSig(G, p);
    if (L.key === key && L.c) return L.c;
    const R = SG, cv = document.createElement('canvas');
    cv.width = c.w; cv.height = c.h;
    const g = cv.getContext('2d'), im = g.createImageData(c.w, c.h), d = im.data;
    for (let k = 0; k < c.w * c.h; k++) {
      const t = c.cliff[k] ? [70, 62, 56, .75] : TINT[c.kind[k]];
      if (!t) continue;
      d[k * 4] = t[0]; d[k * 4 + 1] = t[1]; d[k * 4 + 2] = t[2]; d[k * 4 + 3] = Math.round(t[3] * 255);
    }
    g.putImageData(im, 0, 0);
    // le chiazze: scure, con le conchiglie (cozze) o il fumo (sorgenti)
    g.setTransform(R, 0, 0, R, 0, 0);
    DM.seaSpots(G, p).forEach(s => {
      g.fillStyle = s.t === 'c' ? 'rgba(25,40,60,.75)' : 'rgba(40,20,20,.8)';
      g.beginPath(); g.ellipse(s.x, s.y, .32, .24, .4, 0, 7); g.fill();
      g.fillStyle = s.t === 'c' ? '#f1ead8' : '#ff7a2a';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(s.x - .12 + i * .12, s.y + (i % 2 ? .06 : -.04), .05, 0, 7); g.fill(); }
    });
    L.key = key; L.c = cv;
    return cv;
  };
})(globalThis.DM = globalThis.DM || {});
