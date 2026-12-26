// Damamondo – 🧪 👑 Regni: 🎭 le culture, passo 1 (deciso il 23 dicembre).
// - Ogni giocatore sceglie una cultura (6 tipi, un pro e un contro) e le dà un nome: G.players[o].cu = { t: tipo, n: nome }.
//   Due giocatori possono avere lo stesso tipo: restano due popoli diversi. I bot la prendono a caso.
// - Ogni città ha le sue percentuali: s.cu = { numero del giocatore: % }. I bonus valgono città per città:
//   la cultura più diffusa dà tutto il pro e tutto il contro; le altre sopra il 20% metà del pro e nessun contro;
//   lo stesso tipo conta una volta sola.
// - Una città conquistata tiene la sua cultura: quella del padrone sale di 1 punto a giro (s.cuQ), nelle altre di 1 ogni 4.
// - Più il popolo è diverso, più la rabbia sale (fino a +15); con due culture sopra il 20% i Mercanti +5.
// Nessun DOM qui.
(function (DM) {
  'use strict';
  const CU = DM.CU = { min: 20, half: .5, up: 1, upHome: .25, anger: 15, merc: 5, law: { toll: .5, tollUp: 3, unica: 2, unicaAnger: 10 }, nameMax: 16 };
  // pro / con: quanto cambia ogni cosa (somma di percentuali)
  DM.CULTURES = [
    { k: 'prol', ico: '👶', name: 'Prolifica', pro: { grow: 1 }, con: { eat: .1 }, give: 'la popolazione cresce il doppio', cost: 'si mangia il 10% in più' },
    { k: 'lab', ico: '⚒️', name: 'Laboriosa', pro: { mine: .1 }, con: { grow: -.5 }, give: 'miniere +10%', cost: 'la popolazione cresce la metà' },
    { k: 'merc', ico: '💰', name: 'Mercantile', pro: { bank: .2 }, con: { troop: .1 }, give: 'il Banco paga il 20% in più', cost: 'le truppe costano il 10% in più' },
    { k: 'guer', ico: '⚔️', name: 'Guerriera', pro: { dmg: .1 }, con: { mine: -.1 }, give: 'le truppe nate qui: danno +10%', cost: 'miniere −10%' },
    { k: 'mar', ico: '⛵', name: 'Marinara', pro: { ship: .1, fish: .1 }, con: { foot: -.1 }, give: 'navi più veloci del 10%, pesca +10%', cost: 'a piedi più lenti del 10%' },
    { k: 'cont', ico: '🌾', name: 'Contadina', pro: { field: .1 }, con: { money: -.1 }, give: 'campi e allevamenti +10%', cost: 'la città dà il 10% di soldi in meno' }
  ];
  const LABEL = { grow: 'crescita', eat: 'cibo mangiato', mine: 'miniere', bank: 'Banco', troop: 'prezzo delle truppe', dmg: 'danno', ship: 'velocità delle navi', fish: 'pesca', foot: 'velocità a piedi', field: 'campi', money: 'soldi' };
  DM.CU_NAMES = ['Velari', 'Orbani', 'Lennesi', 'Tarvini', 'Doresi', 'Brumani', 'Silvari', 'Kestani', 'Mirodi', 'Falvesi', 'Norreni', 'Zefiri'];
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta') && !s.par;
  const pick = L => L[Math.min(L.length - 1, Math.floor(DM.rand() * L.length))];
  const typeOf = (G, o) => { const q = G.players[o]; return q && q.cu ? DM.CULTURES.find(c => c.k === q.cu.t) || null : null; };
  const mainCity = (G, s) => s && s.par !== undefined ? DM.siteById(G, s.par) || s : s;
  DM.cuName = (G, o) => { const q = G.players[o]; return q && q.cu ? q.cu.n : 'Popolo di ' + (G.names[o] || '?'); };

  // ---- la scelta ----
  const people = (G, o) => !!G.players[o] && !G.players[o].reb;
  DM.cuNeeds = (G, o) => on(G) && people(G, o) && !G.players[o].cu && !G.players[o].out && !(DM.isBot && DM.isBot(G, o));
  const used = (G, n, o) => G.players.some((q, i) => i !== o && q.cu && q.cu.n.toLowerCase() === n.toLowerCase());
  DM.cuFreeName = (G, o) => { const L = DM.CU_NAMES.filter(n => !used(G, n, o)); return pick(L.length ? L : DM.CU_NAMES); };
  DM.cuChoose = function (G, o, t, name) {
    if (!on(G) || !people(G, o)) return { err: 'Le culture ci sono solo in Regni.' };
    if (G.players[o].cu) return { err: 'Hai già la tua cultura.' };
    const c = DM.CULTURES.find(z => z.k === t);
    if (!c) return { err: 'Scegli prima una cultura.' };
    const raw = String(name || '').trim().slice(0, CU.nameMax), n = raw ? DM.cleanName(raw) : DM.cuFreeName(G, o);
    if (!n) return { err: 'Questo nome non va bene: provane un altro.' };
    if (used(G, n, o)) return { err: 'Questo nome ce l’ha già un altro popolo.' };
    G.players[o].cu = { t, n };
    scan(G);
    return { msg: '🎭 Il tuo popolo: ' + n + ', cultura ' + c.name + ' ' + c.ico + '.' };
  };
  const bots = G => G.players.forEach((q, o) => { if (people(G, o) && !q.cu && DM.isBot && DM.isBot(G, o)) q.cu = { t: pick(DM.CULTURES).k, n: DM.cuFreeName(G, o) }; });

  // ---- le percentuali ----
  function scan(G) {
    bots(G);
    G.sites.filter(isCity).forEach(s => {
      if (!s.cu) { s.cu = { [s.o]: 100 }; s.cuO = s.o; return; }
      if (s.cuO !== s.o) { s.cuO = s.o; if ((s.cu[s.o] || 0) < 100) s.cuQ = 1; else delete s.cuQ; }
    });
  }
  const shares = s => s.cu || { [s.o]: 100 };
  // tutte le culture della città, dalla più diffusa (a pari merito prima quella del padrone)
  DM.cuList = (G, s) => Object.entries(shares(s)).map(([o, v]) => ({ o: +o, v })).sort((a, b) => b.v - a.v || (b.o === s.o) - (a.o === s.o) || a.o - b.o);
  // coi coloni integrati (🏛️, js/coloni.js) contati nel popolo del padrone
  DM.cuReal = function (G, s) {
    const L = DM.cuList(G, s);
    if (!s.colG || !L.some(c => c.o !== s.o && s.colG[c.o] && s.colG[c.o].i)) return L;
    const me = L.find(c => c.o === s.o) || (L.push({ o: s.o, v: 0 }), L[L.length - 1]);
    L.forEach(c => { const g = c.o !== s.o && s.colG[c.o]; if (g && g.i) { const m = c.v * g.i / g.n; c.v -= m; me.v += m; } });
    return L.filter(c => c.v > 1e-9).sort((a, b) => b.v - a.v || (b.o === s.o) - (a.o === s.o) || a.o - b.o);
  };
  // quello che vede who: chi ha mandato i coloni non sa quanti si sono integrati
  DM.cuSeen = (G, s, who) => who !== undefined && who !== s.o && s.colG && s.colG[who] ? DM.cuList(G, s) : DM.cuReal(G, s);
  // la cultura o sale di n punti; le altre scendono in proporzione
  DM.cuAdd = function (s, o, n) {
    const c = s.cu = Object.assign({}, shares(s)), v0 = c[o] || 0, v = Math.min(100, v0 + n), rest = 100 - v0;
    Object.keys(c).forEach(k => { if (+k !== o) c[k] = rest > 0 ? c[k] * (100 - v) / rest : 0; });
    Object.keys(c).forEach(k => { if (+k !== o && c[k] < .5) delete c[k]; });   // gli ultimi pochi si confondono con gli altri
    c[o] = Math.round((100 - Object.keys(c).reduce((t, k) => t + (+k === o ? 0 : c[k]), 0)) * 1e4) / 1e4;
    return c;
  };
  // quanti punti a giro sale la cultura del padrone (con le leggi)
  DM.cuSpeed = (G, s) => (s.cuQ ? CU.up : CU.upHome) * (DM.lawOn(G, s.o, 'toll') ? CU.law.toll : 1) * (DM.lawOn(G, s.o, 'unica') ? CU.law.unica : 1);
  DM.cuTurn = function (G, o) {
    if (!on(G)) return '';
    scan(G);
    if (!people(G, o)) return '';
    const msgs = [];
    G.sites.filter(s => isCity(s) && s.o === o && !s.ab).forEach(s => {
      if ((s.cu[o] || 0) >= 100) { delete s.cuQ; return; }
      const m0 = DM.cuList(G, s)[0].o;
      DM.cuAdd(s, o, DM.cuSpeed(G, s));
      if (s.cu[o] >= 100) delete s.cuQ;
      if (m0 !== o && DM.cuList(G, s)[0].o === o) { msgs.push('🎭 A ' + (s.name || DM.nameOf(s.k)) + ' la tua cultura ora è la più diffusa.'); DM.cityNews(G, s, '🎭 Ora i più numerosi sono ' + (DM.lgDe ? DM.lgDe(DM.cuName(G, o), '') : 'i ' + DM.cuName(G, o)) + '.'); }
    });
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    if (on(G)) DM.tellOnly(G, G.p, DM.cuTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };

  // ---- i bonus ----
  // chi conta in questa città: main = tutto il pro e il contro, half = metà del pro
  DM.cuMix = function (G, s, who) {
    const seen = new Set();
    return DM.cuSeen(G, s, who).map((c, i) => {
      const t = typeOf(G, c.o);
      let role = !t ? '' : i === 0 ? 'main' : c.v > CU.min ? 'half' : '';
      const twin = role === 'half' && seen.has(t.k);   // lo stesso tipo conta una volta sola
      if (twin) role = '';
      if (role) seen.add(t.k);
      return { o: c.o, v: c.v, t, role, twin };
    });
  };
  DM.cuFx = function (G, s, who) {   // { cosa: +0.1 … } per la città
    const fx = {};
    if (!on(G) || !isCity(s)) return fx;
    const add = (d, f) => Object.keys(d).forEach(k => { fx[k] = (fx[k] || 0) + d[k] * f; });
    DM.cuMix(G, s, who).forEach(c => { if (c.role === 'main') { add(c.t.pro, 1); add(c.t.con, 1); } else if (c.role === 'half') add(c.t.pro, CU.half); });
    return fx;
  };
  const mul = (G, s, k) => on(G) && isCity(s) && !s.ab ? Math.max(0, 1 + (DM.cuFx(G, s)[k] || 0)) * (DM.relMul ? DM.relMul(G, s, k) : 1) : 1;   // coi doni delle religioni (js/religioni.js)
  DM.cuMul = mul;
  DM.cuFxText = (G, s, who) => { const fx = DM.cuFx(G, s, who); return Object.keys(fx).filter(k => Math.abs(fx[k]) > 1e-9).map(k => LABEL[k] + ' ' + (fx[k] > 0 ? '+' : '−') + Math.round(Math.abs(fx[k]) * 100) + '%').join(' · '); };
  // rabbia e Mercanti (li leggono DM.ctAnger e DM.ctTargets, js/contenti.js)
  DM.cuAnger = (G, s) => on(G) && s.cu && people(G, s.o) ? Math.round(CU.anger * (100 - (DM.cuReal(G, s).find(c => c.o === s.o) || { v: 0 }).v) / 100 * (DM.lawOn(G, s.o, 'toll') ? CU.law.toll : 1)) : 0;
  // le leggi: Tolleranza +3 a tutti dove ci sono più culture; Cultura unica +10 di rabbia nelle città conquistate
  DM.cuToll = (G, s) => on(G) && s.cu && DM.cuList(G, s).length > 1 && DM.lawOn(G, s.o, 'toll') ? CU.law.tollUp : 0;
  DM.cuForced = (G, s) => on(G) && s.cuQ && DM.lawOn(G, s.o, 'unica') ? CU.law.unicaAnger : 0;
  DM.cuTrade = (G, s) => on(G) && s.cu && DM.cuReal(G, s).filter(c => c.v > CU.min).length > 1 ? CU.merc : 0;

  const near = (G, z) => DM.ctCityNear(G, z.o, z.x, z.y);
  const fcity = (G, f) => (f.c !== undefined && DM.siteById(G, f.c)) || near(G, f);
  const r1 = v => Math.round(v * 10) / 10;
  const yield0 = DM.fieldYield;
  DM.fieldYield = function (G, f) {
    const y = yield0.apply(this, arguments);
    if (!y || !on(G) || f.k === 'reti') return y;
    const m = mul(G, fcity(G, f), 'field');
    return m === 1 ? y : r1(y * m);
  };
  const fish0 = DM.fishYield;
  DM.fishYield = function (G, f) {
    const y = fish0.apply(this, arguments), m = y && on(G) && f.o !== undefined ? mul(G, fcity(G, f), 'fish') : 1;
    return m === 1 ? y : r1(y * m);
  };
  const mine0 = DM.mineMul;
  DM.mineMul = function (G, z) { const m = mine0.apply(this, arguments); return m && on(G) ? m * mul(G, near(G, z), 'mine') : m; };
  const inc0 = DM.incomeMul;
  DM.incomeMul = function (G, s) { return inc0.apply(this, arguments) * mul(G, s, 'money'); };
  const eat0 = DM.eatMul, grow0 = DM.growMul;
  DM.eatMul = function (G, s) { return eat0.apply(this, arguments) * mul(G, s, 'eat'); };
  DM.growMul = function (G, s) { return grow0.apply(this, arguments) * mul(G, s, 'grow'); };
  // il Banco e le truppe: conta la città (la cassa) da cui si vende o si compra
  const till = (G, s) => { const c = s ? mainCity(G, DM.purseSite ? DM.purseSite(G, s) : s) : null; return isCity(c) ? c : null; };
  const bank0 = DM.bankPrice;
  DM.bankPrice = function (G, m, site) {
    const p = bank0.apply(this, arguments), c = on(G) ? till(G, site) : null;
    return c ? Math.round(p * mul(G, c, 'bank')) : p;
  };
  const cost0 = DM.costOf;
  DM.costOf = function (G, k, site) {
    const l = cost0.apply(this, arguments), c = l && on(G) && DM.TROOPS[k] ? till(G, site) : null, f = c ? mul(G, c, 'troop') : 1;
    return f === 1 ? l : l.map(o => ({ m: Math.round(o.m * f), r: o.r || {} }));   // solo i soldi: i materiali restano interi
  };
  // le truppe che nascono vicino alla città (entro 2,5 cm): danno, navi, passo. Resta per sempre (u.cu = [danno, velocità])
  const FOOT = k => k === 'S' || !!(DM.TROOPS[k] && DM.TROOPS[k].foot);
  function born(G, n0, site) {
    if (!on(G) || G.units.length <= n0) return;
    const u = G.units[G.units.length - 1], n = near(G, u), s = site || (n && Math.hypot(n.x - u.x, n.y - u.y) <= 2.5 ? n : null);
    if (!s) return;
    const d = mul(G, s, 'dmg'), v = DM.TROOPS[u.t].kind === 'sea' ? mul(G, s, 'ship') : FOOT(u.t) ? mul(G, s, 'foot') : 1;
    if (d !== 1 || v !== 1) u.cu = [d, v];
  }
  const deploy0 = DM.deploy;
  DM.deploy = function (G) { const n0 = G.units.length, r = deploy0.apply(this, arguments); born(G, n0); return r; };
  const buy0 = DM.buy;   // comprata in città, porto o aeroporto: nasce subito lì
  DM.buy = function (G, site) { const n0 = G.units.length, r = buy0.apply(this, arguments); born(G, n0, till(G, site)); return r; };
  const hit0 = DM.hitMul;
  DM.hitMul = function (G, a) { const m = hit0 ? hit0.apply(this, arguments) : 1; return a && a.cu && on(G) ? m * a.cu[0] : m; };
  const speed0 = DM.speedAt;
  DM.speedAt = function (G, u) {
    const v = speed0.apply(this, arguments);
    return v > 0 && u.cu && u.cu[1] !== 1 && on(G) ? Math.max(.05, Math.round(v * u.cu[1] * 100) / 100) : v;
  };
  DM.cuUnitText = u => u && u.cu ? [['danno', u.cu[0]], ['velocità', u.cu[1]]].filter(z => z[1] !== 1).map(z => z[0] + ' ' + (z[1] > 1 ? '+' : '−') + Math.round(Math.abs(z[1] - 1) * 100) + '%').join(' · ') : '';
})(globalThis.DM = globalThis.DM || {});
