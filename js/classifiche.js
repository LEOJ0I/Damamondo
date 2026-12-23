// Damamondo – 🧪 👑 Regni: 🏆 le classifiche (idea del giocatore del 17 dicembre, fatte il 23).
// - Cinque schede: 🏰 Stati, 🏙️ Città, 🙏 Religioni, 🎭 Culture, 👑 Re. Si aprono dalla finestra della Storia (js/ui.js).
// - La posizione la vedono tutti; il numero solo per le cose proprie e degli alleati. Le religioni non sono di nessuno: il
//   numero lo vedono tutti (le percentuali si leggono già toccando le città). A partita finita si svela tutto.
// - Il nome di un sovrano straniero lo sa solo chi ha i coloni nella sua Capitale (come le notizie, js/notizie.js).
// - La freccia confronta la posizione di adesso con quella dell'inizio del giro prima.
// G.clas = { a, b }: le posizioni all'inizio del giro prima e di questo, { 'scheda.voce': { id: posizione } }.
// G.kings = [{ o, r0, t: nome col titolo, n: giri, c: città conquistate }]: i sovrani che non regnano più. Nessun DOM qui.
(function (DM) {
  'use strict';
  const on = G => !!(G && G.regni && !G.bat && (G.phase === 'play' || G.phase === 'over'));
  const rn = G => G.round || 1;
  const live = (G, o) => !!G.players[o] && !G.players[o].out && !G.players[o].reb;
  const isCity = s => (s.k === 'cap' || s.k === 'citta') && s.par === undefined && !s.ab;
  const cities = G => G.sites.filter(s => isCity(s) && G.players[s.o]);
  const cityName = (G, s) => s.name || (G.story && G.story.nm && G.story.nm[s.id]) || (s.k === 'cap' ? 'Capitale di ' : 'Città di ') + G.names[s.o];
  const sum = (L, f) => L.reduce((t, z) => t + (f(z) || 0), 0);
  const giri = n => n + (n === 1 ? ' giro' : ' giri'), citta = n => n + ' città', num = n => DM.fmtN(Math.round(n));

  // ---- le voci: v(G, chi) è il numero, f come si scrive ----
  const mood = s => { if (!s.ct) return null; const K = DM.classesOf(s).filter(c => s.ct[c.k] !== undefined); return K.length ? sum(K, c => s.ct[c.k]) / K.length : null; };
  const army = (G, o) => sum(G.units.filter(u => u.o === o && !u.reb), u => (DM.TROOPS[u.t] || {}).dmg);
  const TABS = DM.CLAS = [
    { k: 'stati', ico: '🏰', name: 'Stati', all: 'Tutti', L: [
      { k: 'soldi', ico: '💰', name: 'Più ricco', f: n => num(n) + ' soldi', v: (G, o) => sum(G.sites.filter(s => s.o === o && s.inv), s => s.inv.mon) },
      { k: 'pop', ico: '👥', name: 'Più popoloso', f: n => num(n) + ' abitanti', v: (G, o) => sum(G.sites.filter(s => s.o === o && !s.ab), s => s.pop) },
      { k: 'terr', ico: '🗺️', name: 'Più grande', f: n => num(n) + ' cm²', v: (G, o) => { let n = 0; for (let i = 0; i < G.terr.length; i++) if (G.terr[i] === o) n++; return n / DM.TR / DM.TR; } },
      { k: 'citta', ico: '🏙️', name: 'Più città', f: citta, v: (G, o) => cities(G).filter(s => s.o === o).length },
      { k: 'eser', ico: '⚔️', name: 'Esercito più forte', f: n => num(n) + ' di danno', v: army },
      { k: 'cibo', ico: '🌾', name: 'Più cibo', f: n => DM.fmtT(n), v: (G, o) => sum(G.sites.filter(s => s.o === o && !s.ab), s => s.cibo) }] },
    { k: 'citta', ico: '🏙️', name: 'Città', all: 'Tutte', L: [
      { k: 'pop', ico: '👥', name: 'Più popolosa', f: n => num(n) + ' abitanti', v: (G, s) => s.pop },
      { k: 'soldi', ico: '💰', name: 'Più ricca', f: n => num(n) + ' soldi', v: (G, s) => sum(G.sites.filter(z => z.inv && DM.purseSite(G, z) === s), z => z.inv.mon) },
      { k: 'cont', ico: '😀', name: 'Più contenta', f: n => n + ' su 100', v: (G, s) => mood(s) },
      { k: 'rab', ico: '🔥', name: 'Più arrabbiata', f: n => n + ' su 100', v: (G, s) => { const A = s.ct && DM.ctAnger ? DM.ctAnger(G, s) : null; return A ? A.v : null; } },
      { k: 'cibo', ico: '🌾', name: 'Più cibo in scorta', f: n => DM.fmtT(n), v: (G, s) => s.cibo || 0 }] },
    { k: 'rel', ico: '🙏', name: 'Religioni', all: 'Tutte', empty: 'Non è ancora nata nessuna religione.', L: [
      { k: 'fedeli', ico: '🙏', name: 'Più seguaci', f: n => num(n) + (Math.round(n) === 1 ? ' seguace' : ' seguaci'), v: (G, R) => sum(cities(G), s => (s.pop || 0) * ((s.rel || {})[R.id] || 0) / 100) },
      { k: 'citta', ico: '🏙️', name: 'In più città', f: citta, v: (G, R) => cities(G).filter(s => (s.rel || {})[R.id] > 0).length }] },
    { k: 'cult', ico: '🎭', name: 'Culture', all: 'Tutte', empty: 'Le culture arrivano quando ogni popolo ha scelto la sua.', L: [
      { k: 'gente', ico: '👥', name: 'Più persone', f: n => num(n) + ' persone', v: (G, o) => sum(cities(G), s => (s.pop || 0) * share(G, s, o) / 100) },
      { k: 'citta', ico: '🏙️', name: 'In più città', f: citta, v: (G, o) => cities(G).filter(s => share(G, s, o) > 0).length }] },
    { k: 're', ico: '👑', name: 'Re', all: 'Tutti', empty: 'Nessun sovrano, per ora.', L: [
      { k: 'regno', ico: '⏳', name: 'Regno più lungo', f: giri, v: (G, z) => z.n },
      { k: 'conq', ico: '⚔️', name: 'Più città conquistate', f: citta, no0: 1, empty: 'Nessun sovrano ha ancora conquistato una città.', v: (G, z) => z.c }] }
  ];
  // la cultura come la vede chi ha mandato i coloni: quanti si sono integrati non lo dice (DM.cuSeen, js/cultura.js)
  function share(G, s, o) { return s.cu ? s.cu[o] || 0 : 0; }

  // ---- i sovrani che non regnano più (li segna js/dinastie.js) ----
  DM.kingGone = function (G, o, title) {
    const K = G.players[o] && G.players[o].dy && G.players[o].dy.K;
    if (K) (G.kings = G.kings || []).push({ o, r0: K.r0, t: title, n: rn(G) - K.r0, c: DM.dyConq(G, o, K) });
  };
  function kings(G) {
    const L = (G.kings || []).map(z => Object.assign({ id: z.o + '.' + z.r0 }, z));
    G.players.forEach((q, o) => {
      const K = !q.reb && q.dy && q.dy.K;
      if (K) L.push({ id: o + '.' + K.r0, o, r0: K.r0, t: DM.rulerTitle(G, o, K), n: Math.max(0, rn(G) - K.r0), c: DM.dyConq(G, o, K), now: live(G, o) ? 1 : 0 });
    });
    return L;
  }
  // chi c'è in ogni scheda: { id, o: di chi è (−1 nessuno), x: quello che serve a v, n: nome }
  const rows = {
    stati: G => G.players.map((q, o) => o).filter(o => live(G, o)).map(o => ({ id: o, o, x: o, n: G.names[o] })),
    citta: G => cities(G).map(s => ({ id: s.id, o: s.o, x: s, n: cityName(G, s) })),
    rel: G => (G.rel || []).map(R => ({ id: R.id, o: -1, x: R, n: R.n })),
    cult: G => G.players.map((q, o) => o).filter(o => G.players[o].cu).map(o => ({ id: o, o, x: o, n: DM.cuName(G, o) })),
    re: G => kings(G).map(z => ({ id: z.id, o: z.o, x: z, n: z.t }))
  };

  // la classifica intera, dal primo all'ultimo; a pari merito stessa posizione
  function rank(G, T, M) {
    const L = rows[T.k](G).map(z => Object.assign(z, { v: M.v(G, z.x) })).filter(z => z.v !== null && z.v !== undefined && !Number.isNaN(z.v));
    L.forEach(z => { z.v = T.k === 'citta' && M.k === 'cibo' || T.k === 'stati' && M.k === 'cibo' ? Math.round(z.v * 10) / 10 : Math.round(z.v); });
    const R = L.filter(z => z.v > 0 || !(M.no0 || T.k === 'rel' || T.k === 'cult')).sort((a, b) => b.v - a.v);
    R.forEach((z, i) => { z.pos = i && R[i - 1].v === z.v ? R[i - 1].pos : i + 1; });
    return R;
  }
  const find = (tab, voce) => { const T = TABS.find(t => t.k === tab) || TABS[0]; return [T, T.L.find(m => m.k === voce) || T.L[0]]; };
  // le schede che hanno senso in questa partita (contentezza, religioni, culture e re solo nell'epoca di oggi)
  DM.clasTabs = G => !on(G) ? [] : DM.mode === 'normale' ? TABS : TABS.slice(0, 2).map(T => Object.assign({}, T, { L: T.L.filter(m => m.k !== 'cont' && m.k !== 'rab') }));

  // quello che vede who: [{ pos, up: posti guadagnati, id, o, n: nome, mine, v: il numero scritto (o '' se non si può sapere) }]
  DM.clasList = function (G, tab, voce, who) {
    if (!on(G)) return [];
    const [T, M] = find(tab, voce), was = ((G.clas || {}).a || {})[T.k + '.' + M.k], open = G.phase === 'over' || who < 0;
    const friend = o => o === who || !!(DM.allied && DM.allied(G, o, who));
    const mineRel = R => cities(G).some(s => s.o === who && (s.rel || {})[R.id] > 0);   // una religione è «mia» se qualcuno la segue nelle mie città
    return rank(G, T, M).map(z => {
      const know = open || z.o < 0 || friend(z.o);
      const spy = T.k !== 're' || know || (DM.realmSpies && DM.realmSpies(G, z.o).includes(who));
      return { pos: z.pos, up: was && was[z.id] ? was[z.id] - z.pos : 0, isNew: !!was && !was[z.id], id: z.id, o: z.o, n: spy ? z.n : 'Un sovrano di ' + G.names[z.o], mine: T.k === 'rel' ? mineRel(z.x) : z.o === who,
        now: T.k === 're' && spy && !!z.x.now, v: know ? M.f(z.v) : '' };
    });
  };

  // ---- le posizioni all'inizio del giro, per le frecce ----
  DM.clasSnap = function (G) {
    const S = {};
    DM.clasTabs(G).forEach(T => T.L.forEach(M => { const P = S[T.k + '.' + M.k] = {}; rank(G, T, M).forEach(z => { P[z.id] = z.pos; }); }));
    return S;
  };
  const end0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r0 = G.round, go = on(G) && G.phase === 'play';
    if (go && !G.clas) { const S = DM.clasSnap(G); G.clas = { a: S, b: S }; }   // il primo giro (o una partita salvata prima delle classifiche)
    const r = end0.apply(this, arguments);
    if (go && on(G)) {
      G.players.forEach((q, o) => { if (q.out && !q.reb && q.dy && q.dy.K) { DM.kingGone(G, o, DM.rulerTitle(G, o, q.dy.K)); delete q.dy.K; } });   // uno stato caduto: finisce anche il suo sovrano
      if (G.round !== r0) G.clas = { a: G.clas.b, b: DM.clasSnap(G) };
    }
    return r;
  };
})(globalThis.DM = globalThis.DM || {});
