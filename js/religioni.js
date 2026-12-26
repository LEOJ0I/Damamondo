// Damamondo – 🧪 👑 Regni: 🕯️ le religioni e i 🙏 Sacerdoti (decise il 23 dicembre).
// - Inventate, non sono di nessun giocatore e non si possono fermare. Nascono da sole: dal giro 10 ogni città ha l'1% a giro
//   (3% col Tempio); dove ce n'è già una un quarto, sopra l'80% un decimo. Nessun limite a quante ce ne sono.
// - Ognuna ha 2 doni a caso (DM.GIFTS), città per città: la più diffusa dà i doni interi, le altre metà; sotto il 20% niente;
//   lo stesso dono conta una volta sola.
// - Chi non crede a niente è il resto fino a 100. La più diffusa sale di 1 punto a giro (2 col Tempio) tra chi non crede, e di
//   un quarto tra chi crede in altro. Nelle città entro 10 cm arriva di mezzo punto a giro (1 con la strada), anche in quelle degli altri.
// - I coloni portano la religione più diffusa da dove partono (js/coloni.js).
// - La religione del regno è quella con più seguaci; dove la più diffusa è un'altra, rabbia fino a +10.
// - 🙏 I Sacerdoti (la sesta classe, js/contenti.js) ci sono dove i credenti superano il 20%. Molto contenti (sopra 80): la
//   religione più diffusa lì va al doppio, in città e verso le vicine; arrabbiati (sotto 30): a metà.
// G.rel = [{ id, n: nome, g: [doni], c: città dove è nata, r: giro }]; s.rel = { id: % }; s.relP = la vita in più. Nessun DOM qui.
(function (DM) {
  'use strict';
  const RE = DM.RE = { from: 10, born: .01, temple: .03, second: .25, strong: 80, strongMul: .1, start: 10, min: 20, half: .5, up: 1, upTemple: 2, contest: .25,
    near: .5, nearRoad: 1, cm: 10, anger: 10, happy: 2, angry: .5 };
  // v: quanto cambia (k come in js/cultura.js, più hp = vita della città, calm = rabbia, trip = viaggio dei coloni)
  DM.GIFTS = [
    { k: 'field', ico: '🌾', name: 'Raccolto', v: .05, text: 'campi +5%' },
    { k: 'fish', ico: '🎣', name: 'Mare', v: .1, text: 'pesca +10%' },
    { k: 'dmg', ico: '⚔️', name: 'Coraggio', v: .05, text: 'truppe nate qui, danno +5%' },
    { k: 'hp', ico: '🛡️', name: 'Protezione', v: .1, text: 'vita della città +10%' },
    { k: 'money', ico: '💰', name: 'Offerte', v: .05, text: 'soldi della città +5%' },
    { k: 'grow', ico: '👶', name: 'Famiglia', v: .25, text: 'crescita +25%' },
    { k: 'calm', ico: '🕊️', name: 'Pace', v: -5, text: 'rabbia −5' },
    { k: 'trip', ico: '🧳', name: 'Pellegrini', v: -.5, text: 'i coloni partono da qui e ci mettono metà tempo' }
  ];
  const KINDS = ['Culto di', 'Via di', 'Voce di', 'Cerchio di', 'Luce di', 'Canto di'];
  const WHO = ['Velaro', 'Tirenna', 'Solmira', 'Nerith', 'Caldoro', 'Albarea', 'Orvane', 'Lumeo', 'Tessira', 'Brunor', 'Mareva', 'Iridel', 'Osmero', 'Fulvane'];
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  const rn = G => G.round || 1;
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta') && !s.par;
  const nm = (G, s) => DM.siteCall(G, s);
  const pick = L => L[Math.min(L.length - 1, Math.floor(DM.rand() * L.length))];
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const share = (s, id) => (s.rel && s.rel[id]) || 0;
  const none = s => Math.max(0, 100 - Object.values(s.rel || {}).reduce((a, b) => a + b, 0));   // chi non crede a niente
  DM.relOf = (G, id) => (G.rel || []).find(z => z.id === +id) || null;
  // le religioni della città, dalla più diffusa
  DM.relList = (G, s) => Object.keys(s.rel || {}).map(id => ({ id: +id, v: s.rel[id], R: DM.relOf(G, id) })).filter(z => z.R && z.v > 0).sort((a, b) => b.v - a.v || a.id - b.id);
  DM.relNone = none;
  const tidy = s => { Object.keys(s.rel).forEach(k => { s.rel[k] = r4(s.rel[k]); if (s.rel[k] < .1) delete s.rel[k]; }); if (!Object.keys(s.rel).length) delete s.rel; };
  // la religione id sale di n punti: prima tra chi non crede, il resto (per f) tra chi crede in altro
  DM.relAdd = function (s, id, n, f) {
    const c = s.rel = Object.assign({}, s.rel), free = Math.min(n, none(s)), v0 = c[id] || 0;
    const others = Object.keys(c).reduce((t, k) => t + (+k === id ? 0 : c[k]), 0), take = Math.min(others, (n - free) * (f === undefined ? 1 : f));
    if (take > 0) Object.keys(c).forEach(k => { if (+k !== id) c[k] *= (others - take) / others; });
    c[id] = Math.min(100, v0 + free + take);
    tidy(s);
  };

  // ---- come nasce ----
  function newName(G) {
    const used = n => (G.rel || []).some(z => z.n.toLowerCase() === n.toLowerCase());
    for (let i = 0; i < 40; i++) { const n = pick(KINDS) + ' ' + pick(WHO); if (!used(n)) return n; }
    for (let i = 2; ; i++) { const n = 'Voce di ' + WHO[i % WHO.length] + ' ' + i; if (!used(n)) return n; }
  }
  DM.relChance = function (G, s) {
    if (rn(G) < RE.from || s.ab) return 0;
    const L = DM.relList(G, s), p = DM.cityHas(G, s, 'tempio') ? RE.temple : RE.born;
    return !L.length ? p : p * (L[0].v > RE.strong ? RE.strongMul : RE.second);
  };
  DM.relBorn = function (G, s) {
    const a = pick(DM.GIFTS), b = pick(DM.GIFTS.filter(z => z !== a));
    const R = { id: G.relN = (G.relN || 0) + 1, n: '', g: [a.k, b.k], c: s.id, r: rn(G) };
    const god = DM.lgGod ? DM.lgGod(G, s, R.id) : null, gn = god && pick(KINDS) + ' ' + god.n;   // 🗣️ il nome nella lingua della città (js/lingue.js)
    if (gn && !(G.rel || []).some(z => z.n.toLowerCase() === gn.toLowerCase())) { R.n = gn; R.m = god.m; } else R.n = newName(G);
    (G.rel = G.rel || []).push(R);
    DM.relAdd(s, R.id, RE.start);
    return R;
  };
  DM.relGifts = R => R.g.map(k => DM.GIFTS.find(z => z.k === k)).filter(Boolean);
  const giftText = R => DM.relGifts(R).map(g => g.ico + ' ' + g.text).join(' · ');
  DM.relGiftText = giftText;
  // il nome lo cambia chi ha la città dove è nata
  DM.relCanName = (G, id, o) => { const R = DM.relOf(G, id), s = R && DM.siteById(G, R.c); return on(G) && isCity(s) && s.o === o; };
  DM.relRename = function (G, id, name) {
    if (!DM.relCanName(G, id, G.p)) return 'Il nome lo cambia solo chi ha la città dove è nata.';
    const R = DM.relOf(G, id), n = DM.cleanName(name);
    if (!n) return 'Questo nome non va bene: provane un altro.';
    if (G.rel.some(z => z !== R && z.n.toLowerCase() === n.toLowerCase())) return 'C’è già una religione con questo nome.';
    const old = R.n; R.n = n;
    // lo sa chi ce l'ha in una sua città (o ha i coloni dove è nata)
    const to = G.players.map((q, i) => i).filter(i => i !== G.p && (DM.spies(G, DM.siteById(G, R.c)).includes(i) || G.sites.some(s => s.o === i && s.rel && s.rel[id] > 0)));
    if (old !== n && to.length) DM.addNews(G, '🕯️', '«' + old + '» ora si chiama «' + n + '».', to);
    return '🕯️ Ora si chiama «' + n + '».';
  };

  // ---- 🙏 i Sacerdoti ----
  DM.relPriests = function (G, s) {
    if (!s.ct) return;
    if (!(on(G) && 100 - none(s) > RE.min)) delete s.ct.p; else if (s.ct.p === undefined) s.ct.p = DM.CT.start;
  };
  const zeal = s => !s.ct || s.ct.p === undefined ? 1 : s.ct.p > DM.CT.bonus ? RE.happy : s.ct.p < DM.CT.red ? RE.angry : 1;

  // ---- a ogni turno del padrone ----
  // quanto spingono le città vicine: { id: punti a giro } (per ogni religione conta la spinta più forte)
  DM.relNear = function (G, s) {
    const out = {};
    let road = null;
    G.sites.forEach(z => {
      if (z === s || !isCity(z) || z.ab || !z.rel || Math.hypot(z.x - s.x, z.y - s.y) > RE.cm) return;
      const ids = DM.relList(G, z).filter(q => q.v > RE.min);
      if (!ids.length) return;
      if (!road) road = DM.roadLinked(G, s);
      const v = road.includes(z) ? RE.nearRoad : RE.near;
      ids.forEach((q, i) => { out[q.id] = Math.max(out[q.id] || 0, v * (i ? 1 : zeal(z))); });
    });
    return out;
  };
  function life(G, s) {   // 🛡️ Protezione: la vita in più
    const p = DM.relFx(G, s).hp || 0;
    if (p === (s.relP || 0)) return;
    const m0 = DM.maxHp(s);
    if (p) s.relP = p; else delete s.relP;
    const m1 = DM.maxHp(s);
    if (s.hp > 0) s.hp = Math.max(1, Math.min(m1, s.hp + Math.max(0, m1 - m0)));
  }
  DM.relTurn = function (G, o) {
    if (!on(G) || !G.players[o] || G.players[o].reb || G.players[o].out) return '';
    const msgs = [];
    G.sites.filter(s => isCity(s) && s.o === o && !s.ab).forEach(s => {
      const top0 = DM.relList(G, s)[0], had = Object.keys(s.rel || {}), near = DM.relNear(G, s);
      if (top0) DM.relAdd(s, top0.id, (DM.cityHas(G, s, 'tempio') ? RE.upTemple : RE.up) * zeal(s), RE.contest);
      Object.keys(near).forEach(id => { if (!top0 || top0.id !== +id) DM.relAdd(s, +id, near[id]); });
      if (DM.rand() < DM.relChance(G, s)) {
        const R = DM.relBorn(G, s);
        msgs.push('🕯️ A ' + nm(G, s) + ' nasce una religione: «' + R.n + '»! ' + giftText(R) + '.');
        DM.cityNews(G, s, '🕯️ Nasce una religione: «' + R.n + '». ' + giftText(R) + '.');
      }
      const L = DM.relList(G, s), top = L[0];
      L.filter(z => near[z.id] && !had.includes(String(z.id))).forEach(z => { msgs.push('🕯️ «' + z.R.n + '» arriva a ' + nm(G, s) + ' da una città vicina.'); DM.cityNews(G, s, '🕯️ Arriva «' + z.R.n + '» da una città vicina.'); });
      if (top && top0 && top.id !== top0.id) { msgs.push('🕯️ A ' + nm(G, s) + ' ora la religione più diffusa è «' + top.R.n + '».'); DM.cityNews(G, s, '🕯️ Ora la religione più diffusa è «' + top.R.n + '».'); }
      life(G, s);
    });
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    if (on(G)) DM.tellOnly(G, G.p, DM.relTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };

  // ---- i doni ----
  DM.relFx = function (G, s) {
    const fx = {};
    if (!on(G) || !isCity(s) || !s.rel) return fx;
    DM.relList(G, s).forEach((z, i) => {
      if (z.v <= RE.min) return;
      DM.relGifts(z.R).forEach(g => { if (fx[g.k] === undefined) fx[g.k] = g.v * (i ? RE.half : 1); });   // la più diffusa viene prima
    });
    return fx;
  };
  DM.relMul = (G, s, k) => 1 + (DM.relFx(G, s)[k] || 0);   // lo leggono js/cultura.js (campi, pesca, soldi, crescita, danno) e js/coloni.js
  const hp0 = DM.maxHp;
  DM.maxHp0 = hp0;   // senza i doni (per chi cambia s.mx)
  DM.maxHp = s => { const m = hp0(s); return s && s.relP ? Math.round(m * (1 + s.relP)) : m; };

  // ---- la religione del regno e la rabbia (js/contenti.js) ----
  DM.relState = function (G, o) {
    const n = {};
    let pop = 0;
    if (!on(G)) return null;
    G.sites.filter(s => isCity(s) && s.o === o && !s.ab).forEach(s => { pop += s.pop || 0; DM.relList(G, s).forEach(z => { n[z.id] = (n[z.id] || 0) + (s.pop || 0) * z.v / 100; }); });
    const id = Object.keys(n).sort((a, b) => n[b] - n[a] || a - b)[0];
    return id && n[id] > 0 ? { id: +id, R: DM.relOf(G, id), v: n[id] / pop * 100 } : null;
  };
  DM.relAnger = function (G, s) {
    const top = on(G) && s.rel ? DM.relList(G, s)[0] : null, st = top && top.v > RE.min ? DM.relState(G, s.o) : null;
    return st && st.id !== top.id ? Math.round(RE.anger * top.v / 100) : 0;
  };
  DM.relCalm = (G, s) => Math.round(DM.relFx(G, s).calm || 0);

  // ---- coi coloni ----
  DM.relTop = (G, s) => { const z = on(G) ? DM.relList(G, s)[0] : null; return z && z.v > RE.min ? z.id : 0; };   // 0 = nessuna
  // n abitanti della religione id entrano (o escono, se n è negativo); prima di cambiare s.pop
  DM.relMove = function (s, id, n) {
    if (!s.rel && !id) return;
    const P = s.pop || 0, c = {}, tot = P + n;
    Object.keys(s.rel || {}).forEach(k => { c[k] = P * s.rel[k] / 100; });
    if (id) c[id] = Math.max(0, (c[id] || 0) + n);
    if (!(tot > 0)) return;
    const sum = Object.values(c).reduce((a, b) => a + b, 0), d = Math.max(tot, sum);
    s.rel = {};
    Object.keys(c).forEach(k => { s.rel[k] = c[k] / d * 100; });
    tidy(s);
  };

  // ---- 🕯️ il Tempio ----
  DM.FIELD.tempio = { w: .08, h: .06, m: 15000, name: 'Tempio', city: 1, ico: '🕯️', max: 1, what: 'una religione nasce più facilmente (3% a giro invece di 1%) e la più diffusa sale il doppio più in fretta; Sacerdoti +10' };
  if (DM.CITY_B && !DM.CITY_B.includes('tempio')) DM.CITY_B.push('tempio');
})(globalThis.DM = globalThis.DM || {});
