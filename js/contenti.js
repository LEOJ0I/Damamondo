// Damamondo – 🧪 👑 Regni: 😀 la contentezza delle classi sociali (passo 1, deciso il 19 dicembre).
// Ogni città (Capitale o Città) ha 5 barre da 0 a 100: 🌾 Contadini, ⚒️ Lavoratori, 💰 Mercanti, ⚔️ Guerrieri, 👑 Nobili.
// Ogni classe ha un «livello giusto» (50 più i punti delle cose che la fanno salire o scendere); a ogni turno del
// padrone la barra si avvicina di 5 punti al livello giusto (con la fame scende di 10). 😀 sopra 60, 😠 sotto 30.
// La sesta, 🙏 Sacerdoti (s.ct.p), c'è solo dove i credenti superano il 20% (js/religioni.js).
// Sotto 30 la classe fa danni piccoli, sopra 80 dà un premio del 10%. Nessun DOM qui.
(function (DM) {
  'use strict';
  const regni = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta') && !s.par;

  DM.CT = {
    start: 60, conq: 30, base: 50, step: 5, hungry: 10, red: 30, green: 60, bonus: 80,   // il premio solo sopra 80 (19 dicembre)
    // quanto pesa ogni cosa sul livello giusto
    c: { food: 10, foodGiri: 4, field: 2, fieldMax: 10, disp: 5, fame: -40, fieldHit: -10, fieldGiri: 6 },
    l: { room: 10, roomPct: .8, off: 5, offMax: 10, grow: 5, full: -10, fame: -30 },
    m: { mercato: 10, dep: 5, peace: 10, peaceGiri: 8, war: -15, warGiri: 8, cart: -10, cartGiri: 6, fame: -30 },
    g: { caserma: 10, win: 10, winGiri: 6, conq: 15, conqGiri: 12, lose: -15, loseGiri: 6, fame: -40 },
    n: { cap: 10, big: 10, bigPop: 5000, grow: 10, growGiri: 12, lost: -20, lostGiri: 12, fame: -30 },
    p: { tempio: 10, state: 10, statePct: 60, other: -10, fame: -30 },
    all: { siege: -10, conq: -20, conqGiri: 12 },
    // sotto 30 (😠): quanto resta; sopra 60 (😀): il premio
    bad: { c: .75, l: .5, m: .75, g: .9, n: .85 }, good: 1.1, unitGiri: 6,
    // passo 2: 🔥 la rabbia della città, 🔒 il Carcere, ⚖️ il Patibolo
    anger: { red: 70, conq: 20, far: 10, farCm: 15, siege: 10, carcere: -15, guard: -5, guardMax: -20 },
    justice: { anger: -25, giri: 8, up: 10, down: -10 },
    // passo 3: 📜 le leggi
    law: { max: 3, wait: 6, up: 10, down: -10, leva: .8, levaMine: .9, tasse: 1.25, razEat: .75, razGrow: .5, commercio: 1.2, lavori: .75, lavoriCost: 500, privilegi: .9 }
  };
  const C = DM.CT;
  DM.CLASSES = [
    { k: 'c', ico: '🌾', name: 'Contadini', bad: 'i campi danno il 25% di cibo in meno', good: 'i campi danno il 10% di cibo in più' },
    { k: 'l', ico: '⚒️', name: 'Lavoratori', bad: 'Officine e Miniere lavorano a metà', good: 'Officine e Miniere lavorano il 10% in più' },
    { k: 'm', ico: '💰', name: 'Mercanti', bad: 'il Mercato vende il 25% in meno', good: 'il Mercato vende il 10% in più' },
    { k: 'g', ico: '⚔️', name: 'Guerrieri', bad: 'le truppe che nascono qui fanno il 10% di danno in meno per 6 giri', good: 'le truppe che nascono qui fanno il 10% di danno in più per 6 giri' },
    { k: 'n', ico: '👑', name: 'Nobili', bad: 'la città dà il 15% di soldi in meno', good: 'la città dà il 10% di soldi in più' }
  ];
  const KEYS = DM.CLASSES.map(c => c.k);
  const PRIEST = DM.PRIEST = { k: 'p', ico: '🙏', name: 'Sacerdoti', bad: 'la religione più diffusa qui si diffonde a metà velocità', good: 'la religione più diffusa qui si diffonde il doppio più in fretta' };
  // le classi di questa città (5, o 6 coi Sacerdoti)
  DM.classesOf = s => s && s.ct && s.ct.p !== undefined ? DM.CLASSES.concat(PRIEST) : DM.CLASSES;
  DM.classOf = k => DM.CLASSES.concat(PRIEST).find(z => z.k === k) || DM.CLASSES[0];
  const keysOf = s => DM.classesOf(s).map(z => z.k);
  DM.ctFace = v => v > C.green ? '😀' : v < C.red ? '😠' : '😐';
  DM.ctColor = v => v > C.green ? '#2e9e4f' : v < C.red ? '#c0392b' : '#d4a017';

  // ---- quello che succede nel regno (vittorie, guerre, città prese e perse) ----
  const P = (G, o) => { const q = G.players[o]; if (!q) return {}; return q.ct || (q.ct = { log: [] }); };
  const fight = (G, o) => {   // o ha combattuto in questo giro
    if (o === undefined || o < 0 || !G.players[o]) return;
    const p = P(G, o), r = G.round || 1;
    if (p.b === undefined || r - p.b > 2) p.w0 = r;   // una guerra comincia (o ricomincia dopo una pausa)
    p.b = r;
  };
  const logOf = (G, o) => { const p = P(G, o), r = G.round || 1; let e = p.log.find(z => z[0] === r); if (!e) { e = [r, 0, 0]; p.log.push(e); } p.log = p.log.filter(z => z[0] > r - 13); return e; };
  const recent = (v, G, n) => v !== undefined && (G.round || 1) - v < n;
  DM.ctAtWar = (G, o) => { const p = P(G, o), r = G.round || 1; return p.b !== undefined && r - p.b <= 2 && r - p.w0 >= C.m.warGiri; };
  DM.ctAtPeace = (G, o) => { const p = P(G, o); return p.b === undefined || (G.round || 1) - p.b >= C.m.peaceGiri; };
  DM.ctLosing = (G, o) => { const r = G.round || 1, L = P(G, o).log.filter(z => z[0] > r - C.g.loseGiri); return L.reduce((t, z) => t + z[2], 0) > L.reduce((t, z) => t + z[1], 0); };

  const gh0 = DM.gradeHit;
  DM.gradeHit = function (G, a, t) {
    if (regni(G)) { if (a) fight(G, a.o); if (t) fight(G, t.o); }
    return gh0 ? gh0.apply(this, arguments) : undefined;
  };
  const fb0 = DM.firedBy;
  DM.firedBy = function (G, list) {
    if (regni(G)) (list || []).forEach(v => v && fight(G, v.o));
    return fb0 ? fb0.apply(this, arguments) : undefined;
  };
  const dead0 = DM.cleanupDead;
  DM.cleanupDead = function (G) {
    const dead = dead0.apply(this, arguments);
    if (regni(G) && dead && dead.length) dead.forEach(u => {
      logOf(G, u.o)[2]++;
      if (u.t === 'C') P(G, u.o).cart = G.round || 1;          // un Carro distrutto: i Mercanti se ne ricordano
      if (u.o !== G.p && G.players[G.p]) { logOf(G, G.p)[1]++; P(G, G.p).win = G.round || 1; fight(G, G.p); fight(G, u.o); }
    });
    return dead;
  };
  // un campo distrutto: i Contadini della città più vicina se ne ricordano
  const cityNear = (G, o, x, y) => G.sites.filter(s => isCity(s) && s.o === o && !s.ab).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null;
  DM.ctCityNear = cityNear;
  const fieldCity = (G, f) => (f.c !== undefined && DM.siteById(G, f.c)) || cityNear(G, f.o, f.x, f.y);
  const ruin0 = DM.ruinField;
  if (ruin0) DM.ruinField = function (G, f) {
    if (regni(G) && f && (f.k === 'campo' || f.k === 'all')) { const s = fieldCity(G, f); if (s) s.ctF = G.round || 1; }
    return ruin0.apply(this, arguments);
  };

  // ---- le città: nuove, conquistate, perse ----
  function scan(G) {
    G.sites.filter(isCity).forEach(s => {
      if (!s.ct) { s.ct = {}; KEYS.forEach(k => { s.ct[k] = C.start; }); s.ctO = s.o; return; }
      if (s.ctO !== s.o) {   // la città ha cambiato padrone
        const r = G.round || 1;
        if (G.players[s.o]) P(G, s.o).take = r;
        if (G.players[s.ctO]) P(G, s.ctO).lost = r;
        s.ctConq = r; s.ctO = s.o;
        keysOf(s).forEach(k => { s.ct[k] = Math.min(s.ct[k], C.conq); });
      }
    });
  }

  // ---- il livello giusto di ogni classe (con le ragioni, per il pannello) ----
  DM.ctTargets = function (G, s) {
    const KEYS = keysOf(s);
    const o = s.o, p = P(G, o), r = G.round || 1, out = {};
    const need = (s.pop || 0) * DM.FOOD.eat, lim = DM.popLimit ? DM.popLimit(G, s) : 0, fame = !!s.fame;
    const has = k => DM.cityHas(G, s, k), cnt = k => DM.cityCount(G, s, k);
    const nf = (G.fields || []).filter(f => f.o === o && (f.k === 'campo' || f.k === 'all') && fieldCity(G, f) === s).length;
    const hit = recent(s.ctF, G, C.c.fieldGiri) || (G.fields || []).some(f => f.o === o && f.rv && (f.k === 'campo' || f.k === 'all') && fieldCity(G, f) === s);
    const add = (k, v, why) => { if (!v || !out[k]) return; out[k].t += v; out[k].why.push((v > 0 ? '+' : '−') + Math.abs(v) + ' ' + why); };
    KEYS.forEach(k => { out[k] = { t: C.base, why: [] }; });
    // 🌾 Contadini
    if (need > 0 && (s.cibo || 0) >= need * C.c.foodGiri) add('c', C.c.food, 'scorta per ' + C.c.foodGiri + ' giri');
    add('c', Math.min(C.c.fieldMax, nf * C.c.field), nf + (nf === 1 ? ' campo' : ' campi'));
    if (has('granaio')) add('c', C.c.disp, 'Dispensa');
    if (hit) add('c', C.c.fieldHit, 'campi presi o distrutti dal nemico');
    if (fame) add('c', C.c.fame, 'fame');
    // ⚒️ Lavoratori
    if (lim > 0 && (s.pop || 0) < lim * C.l.roomPct) add('l', C.l.room, 'c’è posto nei Quartieri');
    if (lim > 0 && (s.pop || 0) >= lim) add('l', C.l.full, 'Quartieri pieni');
    add('l', Math.min(C.l.offMax, cnt('officina') * C.l.off), 'Officina');
    if (s.grew) add('l', C.l.grow, 'la città cresce');
    if (fame) add('l', C.l.fame, 'fame');
    // 💰 Mercanti
    if (has('mercato')) add('m', C.m.mercato, 'Mercato');
    if (G.sites.some(z => z.k === 'dep' && z.o === o)) add('m', C.m.dep, 'Deposito nel regno');
    if (DM.ctAtPeace(G, o)) add('m', C.m.peace, 'pace');
    if (DM.ctAtWar(G, o)) add('m', C.m.war, 'guerra lunga');
    if (recent(p.cart, G, C.m.cartGiri)) add('m', C.m.cart, 'un Carro distrutto');
    if (DM.cuTrade) add('m', DM.cuTrade(G, s), 'più culture 🎭');
    if (fame) add('m', C.m.fame, 'fame');
    // ⚔️ Guerrieri
    if (has('caserma')) add('g', C.g.caserma, 'Caserma');
    if (recent(p.win, G, C.g.winGiri)) add('g', C.g.win, 'una vittoria');
    if (recent(p.take, G, C.g.conqGiri)) add('g', C.g.conq, 'una città conquistata');
    if (DM.ctLosing(G, o)) add('g', C.g.lose, 'più truppe perse che distrutte');
    if (fame) add('g', C.g.fame, 'fame');
    // 👑 Nobili
    if (s.k === 'cap') add('n', C.n.cap, 'la Capitale');
    if ((s.pop || 0) > C.n.bigPop) add('n', C.n.big, 'città grande');
    if (recent(p.take, G, C.n.growGiri)) add('n', C.n.grow, 'il regno si allarga');
    if (recent(p.lost, G, C.n.lostGiri)) add('n', C.n.lost, 'una città persa');
    if (fame) add('n', C.n.fame, 'fame');
    // 🙏 Sacerdoti
    if (out.p) {
      const L = DM.relList(G, s), st = DM.relState(G, o);
      if (has('tempio')) add('p', C.p.tempio, 'Tempio');
      if (st && L.some(z => z.id === st.id && z.v > C.p.statePct)) add('p', C.p.state, 'la religione del regno è forte');
      if (!DM.lawOn(G, o, 'toll') && L.slice(1).some(z => z.v > DM.RE.min)) add('p', C.p.other, 'altre religioni in città');
      if (fame) add('p', C.p.fame, 'fame');
    }
    // 📜 le leggi in vigore: contenti +10, scontenti −10 (Tasse alte −15)
    DM.LAWS.forEach(L => { if (!DM.lawOn(G, o, L.k)) return; (L.up || '').split('').forEach(k => add(k, C.law.up, L.name + ' 📜')); (L.down || '').split('').forEach(k => add(k, L.hard || C.law.down, L.name + ' 📜')); });
    if (DM.govMood) DM.govMood(G, o).forEach(z => add(z[0], z[1], z[2]));   // 🏛️ il governo (js/governo.js)
    if (DM.cuToll) KEYS.forEach(k => add(k, DM.cuToll(G, s), 'Tolleranza 🤝'));
    // ⚖️ la Giustizia del Patibolo: Mercanti e Nobili contenti, Contadini e Lavoratori no
    if (DM.justiceOn(G, s)) { const J = C.justice; add('m', J.up, 'Giustizia ⚖️'); add('n', J.up, 'Giustizia ⚖️'); add('c', J.down, 'Giustizia ⚖️'); add('l', J.down, 'Giustizia ⚖️'); }
    // per tutti (🍽️ la varietà del cibo: 22 dicembre)
    const vr = DM.foodVariety ? DM.foodVariety(G, s) : { pts: 0 };
    if (vr.pts) KEYS.forEach(k => add(k, vr.pts, vr.n + ' tipi di cibo'));
    const siege = DM.rsOfCity && DM.rsOfCity(G, s), conq = recent(s.ctConq, G, C.all.conqGiri);
    KEYS.forEach(k => { if (siege) add(k, C.all.siege, 'assedio'); if (conq) add(k, C.all.conq, 'appena conquistata'); out[k].t = Math.max(0, Math.min(100, out[k].t)); });
    return out;
  };

  // all'inizio del turno di o: le barre si muovono verso il livello giusto
  DM.ctTurn = function (G, o) {
    if (!regni(G)) return '';
    scan(G);
    const msgs = [];
    G.sites.filter(s => isCity(s) && s.o === o && !s.ab && s.ct).forEach(s => {
      if (DM.relPriests) DM.relPriests(G, s);   // 🙏 arrivano o se ne vanno i Sacerdoti
      const T = DM.ctTargets(G, s), went = [], back = [];
      keysOf(s).forEach(k => {
        const v0 = s.ct[k], t = T[k].t, down = s.fame ? C.hungry : C.step;
        const v = v0 > t ? Math.max(t, v0 - down) : Math.min(t, v0 + C.step);
        s.ct[k] = v;
        const c = DM.classOf(k);
        if (v < C.red && v0 >= C.red) went.push(c.ico + ' ' + c.name);
        if (v >= C.red && v0 < C.red) back.push(c.ico + ' ' + c.name);
      });
      const nm = s.name || DM.nameOf(s.k);
      if (went.length) { msgs.push('😠 A ' + nm + ' sono arrabbiati: ' + went.join(', ') + '.'); DM.cityNews(G, s, '😠 Sono arrabbiati: ' + went.join(', ') + '.'); }
      if (back.length) { msgs.push('😐 A ' + nm + ' si sono calmati: ' + back.join(', ') + '.'); DM.cityNews(G, s, '😐 Si sono calmati: ' + back.join(', ') + '.'); }
      const A = DM.ctAnger && DM.ctAnger(G, s);   // 🔥 la rabbia entra o esce dal rosso
      if (A && A.red && !s.ctR) { s.ctR = 1; DM.cityNews(G, s, '🔥 La rabbia è alta (' + A.v + ').'); if (!(DM.riotSoon && DM.riotSoon(G, s))) msgs.push('🔥 A ' + nm + ' la rabbia è alta (' + A.v + '): calma la città.'); }
      else if (A && !A.red && s.ctR) { delete s.ctR; msgs.push('🔥 A ' + nm + ' la rabbia è scesa (' + A.v + ').'); DM.cityNews(G, s, '🔥 La rabbia è scesa (' + A.v + ').'); }
    });
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    if (regni(G)) DM.tellOnly(G, G.p, DM.ctTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };

  // ---- gli effetti: 😠 sotto 30 il danno, 😀 sopra 60 il premio ----
  DM.ctMul = function (G, s, k) {
    if (!regni(G) || !s || !s.ct || s.ct[k] === undefined) return 1;
    const v = s.ct[k];
    return v < C.red ? C.bad[k] : v > C.bonus ? C.good : 1;
  };
  // 🌾 i campi
  const yield0 = DM.fieldYield;
  DM.fieldYield = function (G, f) {
    const y = yield0.apply(this, arguments);
    if (!regni(G) || !y) return y;
    const m = DM.ctMul(G, fieldCity(G, f), 'c');
    return m === 1 ? y : Math.round(y * m * 10) / 10;
  };
  // ⚒️ le Officine (js/citta.js) e le Miniere (js/economy.js)
  DM.workMul = (G, s) => DM.ctMul(G, s, 'l');
  DM.mineMul = (G, s) => regni(G) ? DM.ctMul(G, cityNear(G, s.o, s.x, s.y), 'l') : 1;
  // 💰 il Mercato
  const sell0 = DM.sellFood;
  DM.sellFood = function (G, site) {
    const s = site && site.par ? DM.siteById(G, site.par) || site : site, m = DM.ctMul(G, s, 'm'), p0 = DM.FOOD.sell;
    if (m !== 1) DM.FOOD.sell = p0 * m;
    try { return sell0.apply(this, arguments); } finally { DM.FOOD.sell = p0; }
  };
  // ⚔️ le truppe che nascono vicino alla città
  function born(G, n0) {
    if (!regni(G) || G.units.length <= n0) return;
    const u = G.units[G.units.length - 1], s = cityNear(G, u.o, u.x, u.y);
    const m = s && Math.hypot(s.x - u.x, s.y - u.y) <= 2.5 ? DM.ctMul(G, s, 'g') : 1;
    if (m !== 1) { u.ctg = m; u.ctu = (G.round || 1) + C.unitGiri; }
  }
  const deploy0 = DM.deploy;
  DM.deploy = function (G) { const n0 = G.units.length, r = deploy0.apply(this, arguments); born(G, n0); return r; };
  const buy0 = DM.buy;   // le truppe comprate nascono subito, senza passare dalla riserva
  DM.buy = function (G) { const n0 = G.units.length, r = buy0.apply(this, arguments); born(G, n0); return r; };
  const hit0 = DM.hitMul;
  DM.hitMul = function (G, a) {
    const m = hit0 ? hit0.apply(this, arguments) : 1;
    return a && a.ctg && a.ctu >= (G.round || 1) ? m * a.ctg : m;
  };
  // 👑 i soldi della città
  const inc0 = DM.incomeMul;
  DM.incomeMul = function (G, s) { return (inc0 ? inc0.apply(this, arguments) : 1) * DM.ctMul(G, s, 'n'); };

  // ---- per il pannello: le 5 barre di una città e la media del regno ----
  DM.ctInfo = function (G, s) {
    if (!regni(G) || !isCity(s) || s.ab) return null;
    if (!s.ct) scan(G);
    const T = DM.ctTargets(G, s);
    return DM.classesOf(s).map(c => ({ k: c.k, ico: c.ico, name: c.name, v: Math.round(s.ct[c.k]), t: T[c.k].t, why: T[c.k].why, face: DM.ctFace(s.ct[c.k]), col: DM.ctColor(s.ct[c.k]),
      fx: s.ct[c.k] < C.red ? c.bad : s.ct[c.k] > C.bonus ? c.good : '' }));
  };
  DM.ctAverage = function (G, o) {
    if (!regni(G)) return null;
    const cs = G.sites.filter(s => isCity(s) && s.o === o && !s.ab && s.ct);
    if (!cs.length) return null;
    return (cs.some(s => s.ct.p !== undefined) ? DM.CLASSES.concat(PRIEST) : DM.CLASSES).map(c => { const L = cs.filter(s => s.ct[c.k] !== undefined), v = Math.round(L.reduce((t, s) => t + s.ct[c.k], 0) / L.length); return { k: c.k, ico: c.ico, name: c.name, v, face: DM.ctFace(v), col: DM.ctColor(v) }; });
  };

  // ======== passo 2: 🔥 la rabbia, 🔒 il Carcere, ⚖️ il Patibolo (19 dicembre) ========
  // gli edifici: dentro la città, uno per tipo (come Mercato, Pozzo e Caserma)
  Object.assign(DM.FIELD, {
    carcere: { w: .08, h: .06, m: 10000, name: 'Carcere', city: 1, ico: '🔒', max: 1, what: 'calma la città: la rabbia scende di 15 per sempre, e nessuna classe si arrabbia' },
    patibolo: { w: .05, h: .05, m: 5000, name: 'Patibolo', city: 1, ico: '⚖️', max: 1, what: 'una volta ogni 8 giri «⚖️ Giustizia»: rabbia −25 per 8 giri; Mercanti e Nobili +10, Contadini e Lavoratori −10' }
  });
  ['carcere', 'patibolo'].forEach(k => { if (DM.CITY_B && !DM.CITY_B.includes(k)) DM.CITY_B.push(k); });
  DM.justiceOn = (G, s) => !!(s && s.gj !== undefined && (G.round || 1) - s.gj < C.justice.giri);
  DM.justiceReady = (G, s) => regni(G) && isCity(s) && !s.ab && s.o === G.p && DM.cityHas(G, s, 'patibolo') && !DM.justiceOn(G, s);
  DM.justice = function (G, s) {
    if (!regni(G) || !isCity(s) || s.o !== G.p) return { err: 'Si fa solo nelle tue città.' };
    if (!DM.cityHas(G, s, 'patibolo')) return { err: 'Qui non c’è un Patibolo.' };
    if (DM.justiceOn(G, s)) return { err: 'La Giustizia si può rifare dal giro ' + (s.gj + C.justice.giri) + '.' };
    s.gj = G.round || 1;
    return { msg: '⚖️ Giustizia a ' + (s.name || DM.nameOf(s.k)) + ': la rabbia scende di 25 per ' + C.justice.giri + ' giri. Mercanti e Nobili contenti, Contadini e Lavoratori arrabbiati.' };
  };
  // la rabbia della città: 100 meno la media delle classi, più le cose della città
  DM.ctAnger = function (G, s) {
    if (!regni(G) || !isCity(s) || s.ab || !s.ct) return null;
    const A = C.anger, why = [], add = (v, t) => { why.push((v > 0 ? '+' : '−') + Math.abs(v) + ' ' + t); return v; };
    const K = keysOf(s), avg = K.reduce((t, k) => t + s.ct[k], 0) / K.length;
    let v = Math.round(100 - avg);
    why.push(v + ' dalle classi');
    if (recent(s.ctConq, G, C.all.conqGiri)) v += add(A.conq, 'appena conquistata');
    const cu = DM.cuAnger ? DM.cuAnger(G, s) : 0;   // 🎭 un popolo diverso (js/cultura.js)
    if (cu) v += add(cu, 'cultura diversa 🎭');
    const co = DM.colAnger ? DM.colAnger(G, s) : 0;   // 🧳 coloni appena arrivati (js/coloni.js)
    if (co) v += add(co, 'coloni appena arrivati 🧳');
    const re = DM.relAnger ? DM.relAnger(G, s) : 0, rc = DM.relCalm ? DM.relCalm(G, s) : 0;   // 🕯️ le religioni (js/religioni.js)
    if (re) v += add(re, 'religione diversa da quella del regno 🕯️');
    if (rc) v += add(rc, 'dono della Pace 🕊️');
    const pr = DM.rivProtest ? DM.rivProtest(G, s) : 0;   // 🙏 le proteste in una città vicina (js/rivolta.js)
    if (pr) v += add(pr, 'proteste dei Sacerdoti qui vicino 🙏');
    const gv = DM.govAnger ? DM.govAnger(G, s) : 0;   // 🏛️ i disordini del cambio di governo
    if (gv) v += add(gv, 'il governo è cambiato 🏛️');
    (DM.dyAnger ? DM.dyAnger(G, s) : []).forEach(z => { v += add(z[0], z[1]); });   // 👑 la crisi di successione, il sovrano crudele (js/dinastie.js)
    const cq = DM.cuForced ? DM.cuForced(G, s) : 0;
    if (cq) v += add(cq, 'Cultura unica 📜');
    const cap = G.sites.find(z => z.k === 'cap' && z.o === s.o && z !== s);
    if (s.k !== 'cap' && (!cap || Math.hypot(cap.x - s.x, cap.y - s.y) > A.farCm)) v += add(A.far, 'lontana dalla Capitale');
    if (DM.rsOfCity && DM.rsOfCity(G, s)) v += add(A.siege, 'assedio');
    if (DM.cityHas(G, s, 'carcere')) v += add(A.carcere, 'Carcere 🔒');
    if (DM.justiceOn(G, s)) v += add(C.justice.anger, 'Giustizia ⚖️');
    const gd = DM.guardOf ? DM.guardOf(G, s) : 0;   // 🛡️ il Presidio (js/rivolta.js)
    if (gd) v += add(Math.max(A.guardMax, gd * A.guard), 'Presidio 🛡️ (' + gd + (gd === 1 ? ' truppa)' : ' truppe)'));
    v = Math.max(0, Math.min(100, v));
    return { v, why, red: v > A.red, col: v > A.red ? '#c0392b' : v > 40 ? '#d4a017' : '#2e9e4f' };
  };

  // ======== passo 3: 📜 le leggi (decise il 17 e il 19 dicembre) ========
  // Al massimo 3 in vigore. Una legge nuova entra in vigore il giro dopo; una legge tolta si rimette dopo 6 giri.
  // up / down: le classi contente e scontente (c l m g n p).
  DM.LAWS = [
    { k: 'leva', ico: '⚔️', name: 'Leva obbligatoria', give: 'le truppe a piedi costano il 20% in meno', cost: 'le miniere producono il 10% in meno', up: 'g', down: 'lc' },
    { k: 'tasse', ico: '💰', name: 'Tasse alte', give: 'le città danno il 25% di soldi in più', cost: '', up: '', down: 'ml', hard: -15 },
    { k: 'raz', ico: '🍞', name: 'Razionamento', give: 'si mangia il 25% in meno (la scorta dura di più)', cost: 'la gente cresce a metà velocità', up: '', down: 'cg' },
    { k: 'comm', ico: '🛤️', name: 'Libero commercio', give: 'il Mercato e il Banco vendono il 20% più caro', cost: '', up: 'm', down: 'l' },
    { k: 'lavori', ico: '🏗️', name: 'Lavori pubblici', give: 'gli edifici costano il 25% in meno', cost: '500 soldi a giro per ogni città', up: 'l', down: 'n' },
    { k: 'priv', ico: '👑', name: 'Privilegi dei Nobili', give: 'i Nobili sono contenti (niente colpi di stato)', cost: 'le città danno il 10% di soldi in meno (i Nobili non pagano)', up: 'n', down: 'cl' },
    // 🎭 le leggi della cultura (23 dicembre; js/cultura.js): una esclude l'altra
    { k: 'toll', ico: '🤝', name: 'Tolleranza', give: 'la rabbia per la cultura diversa è la metà', cost: 'la tua cultura sale a metà velocità', up: '', down: 'p', not: 'unica', note: 'tutte le classi +3 nelle città con più culture' },
    { k: 'unica', ico: '📜', name: 'Cultura unica', give: 'la tua cultura sale il doppio più in fretta', cost: 'rabbia +10 nelle città conquistate, finché non sono tutte della tua cultura', up: 'np', down: '', not: 'toll' },
    { k: 'integ', ico: '🏛️', name: 'Integrazione', give: 'a ogni giro ogni gruppo di coloni stranieri ha il 5% di integrarsi: conta come il tuo popolo e non si ribella', cost: 'i coloni non pagano per entrare e, integrati, non danno più il loro pro', up: 'm', down: 'np' }   // 🧳 js/coloni.js
  ];
  const lawsOf = (G, o) => { const q = G.players[o]; if (!q) return { on: {}, off: {} }; return q.laws || (q.laws = { on: {}, off: {} }); };
  DM.lawsOf = lawsOf;
  DM.lawOn = (G, o, k) => { if (!regni(G) || !G.players[o]) return false; const L = lawsOf(G, o); return L.on[k] !== undefined && L.on[k] <= (G.round || 1); };
  DM.lawPending = (G, o, k) => { const L = lawsOf(G, o); return L.on[k] !== undefined && L.on[k] > (G.round || 1); };
  DM.lawWait = (G, o, k) => { const L = lawsOf(G, o); return L.off[k] !== undefined ? Math.max(0, L.off[k] + C.law.wait - (G.round || 1)) : 0; };
  DM.lawToggle = function (G, k) {
    const o = G.p, L = DM.LAWS.find(z => z.k === k);
    if (!regni(G) || !L) return { err: 'Le leggi ci sono solo in Regni.' };
    const S = lawsOf(G, o), r = G.round || 1;
    if (S.on[k] !== undefined) { delete S.on[k]; S.off[k] = r; return { msg: '📜 ' + L.ico + ' ' + L.name + ': tolta. Si può rimettere dal giro ' + (r + C.law.wait) + '.' }; }
    if (Object.keys(S.on).length >= C.law.max) return { err: 'Al massimo ' + C.law.max + ' leggi: prima togline una.' };
    const no = L.not && S.on[L.not] !== undefined && DM.LAWS.find(z => z.k === L.not);
    if (no) return { err: L.name + ' e ' + no.name + ' sono il contrario: prima togli ' + no.name + '.' };
    const w = DM.lawWait(G, o, k);
    if (w > 0) return { err: L.name + ' si può rimettere dal giro ' + (r + w) + '.' };
    S.on[k] = r + 1;
    return { msg: '📜 ' + L.ico + ' ' + L.name + ': approvata. Entra in vigore il giro dopo (giro ' + (r + 1) + ').' };
  };
  // all'inizio del turno: le leggi che entrano in vigore e i Lavori pubblici da pagare
  function lawTurn(G, o) {
    const S = lawsOf(G, o), r = G.round || 1, msgs = [];
    DM.LAWS.forEach(L => { if (S.on[L.k] !== r) return; const m = '📜 Da oggi è in vigore: ' + L.ico + ' ' + L.name + '.'; msgs.push(m); DM.realmNews(G, o, m); });
    if (DM.lawOn(G, o, 'lavori')) {
      let tot = 0;
      G.sites.filter(s => isCity(s) && s.o === o && !s.ab).forEach(s => { const m = Math.min(C.law.lavoriCost, s.inv.mon || 0); s.inv.mon -= m; tot += m; });
      if (tot) msgs.push('🏗️ Lavori pubblici: ' + DM.fmtN(tot) + ' soldi.');
    }
    return msgs.length ? ' ' + msgs.join(' ') : '';
  }
  const endTurn1 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn1.apply(this, arguments);
    if (regni(G)) DM.tellOnly(G, G.p, lawTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };
  // gli effetti
  const FOOT = k => k === 'S' || !!(DM.TROOPS[k] && DM.TROOPS[k].foot);
  const cheaper = (c, f) => c.map(o => ({ m: Math.round(o.m * f), r: Object.fromEntries(Object.entries(o.r || {}).map(([m, q]) => [m, Math.round(q * f * 10) / 10])) }));
  const cost0 = DM.costOf;
  DM.costOf = function (G, k) {
    const c = cost0 ? cost0.apply(this, arguments) : DM.COST[k];
    if (!c || !regni(G)) return c;
    if (DM.TROOPS[k] && FOOT(k) && DM.lawOn(G, G.p, 'leva')) return cheaper(c, C.law.leva);
    if (!DM.TROOPS[k] && DM.BUILDING_HP && DM.BUILDING_HP[k] !== undefined && DM.lawOn(G, G.p, 'lavori')) return cheaper(c, C.law.lavori);
    return c;
  };
  const fprice0 = DM.fieldPrice;
  DM.fieldPrice = function (G, k, city) {
    const p = fprice0.apply(this, arguments);
    return DM.FIELD[k] && DM.FIELD[k].city && DM.lawOn(G, city ? city.o : G.p, 'lavori') ? Math.round(p * C.law.lavori) : p;
  };
  const mine1 = DM.mineMul;
  DM.mineMul = function (G, s) { return mine1(G, s) * (DM.lawOn(G, s.o, 'leva') ? C.law.levaMine : 1); };
  const inc1 = DM.incomeMul;
  DM.incomeMul = function (G, s) { return inc1.apply(this, arguments) * (s && DM.lawOn(G, s.o, 'tasse') ? C.law.tasse : 1) * (s && DM.lawOn(G, s.o, 'priv') ? C.law.privilegi : 1); };
  DM.eatMul = (G, s) => G && s && DM.lawOn(G, s.o, 'raz') ? C.law.razEat : 1;
  DM.growMul = (G, s) => G && s && DM.lawOn(G, s.o, 'raz') ? C.law.razGrow : 1;
  const sell1 = DM.sellFood;
  DM.sellFood = function (G, site) {
    if (!(site && DM.lawOn(G, site.o, 'comm'))) return sell1.apply(this, arguments);
    const p0 = DM.FOOD.sell; DM.FOOD.sell = p0 * C.law.commercio;
    try { return sell1.apply(this, arguments); } finally { DM.FOOD.sell = p0; }
  };
  const bank0 = DM.bankPrice;
  DM.bankPrice = function (G, m) {
    const p = bank0 ? bank0.apply(this, arguments) : DM.BANK[m][1];
    return DM.lawOn(G, G.p, 'comm') ? Math.round(p * C.law.commercio) : p;
  };
})(globalThis.DM = globalThis.DM || {});
