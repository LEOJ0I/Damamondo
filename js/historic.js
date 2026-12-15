// Damamondo – 🧪 le Battaglie storiche (solo col Laboratorio): campi disegnati a mano, eserciti già schierati come nella storia vera.
// Si scelgono nella Macchina del tempo (filtri: tipo ed epoca). Ogni battaglia: il campo (biome), le zone, gli eserciti, le regole speciali.
// La prima: le Termopili (480 a.C.). Il mare a nord, le montagne a sud, in mezzo una gola stretta con tre "porte";
// il muro dei Focesi alla Porta di mezzo; il sentiero di montagna (Anopea) che porta alle spalle dei Greci.
(function (DM) {
  'use strict';

  // una linea spezzata: il valore in x (tra i punti, in linea retta)
  const lerp = (P, x) => {
    if (x <= P[0][0]) return P[0][1];
    for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [x0, y0] = P[i - 1], [x1, y1] = P[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
    return P[P.length - 1][1];
  };
  // distanza di un punto da una linea spezzata
  const polyD = (P, x, y) => { let d = Infinity; for (let i = 1; i < P.length; i++) d = Math.min(d, DM.segD(x, y, { x1: P[i - 1][0], y1: P[i - 1][1], x2: P[i][0], y2: P[i][1] })); return d; };

  // ======== le Termopili ========
  // il campo: 40 × 28 cm. Le x vanno da ovest (i Persiani, la piana di Trachis) a est (la Locride, alle spalle dei Greci).
  const TE = {
    id: 'termopili', lab: true, name: 'Termopili', label: 'Termopili, agosto 480 a.C.', after: 'grecia480', year: -480, date: 'Agosto 480 a.C.', emoji: '🛡️', mode: 'antica', type: 'battaglia',
    sz: 40, k: 'media', rounds: 40, pathRound: 8, seed: 480,
    att: 0, def: 1,              // chi attacca (i Persiani) e chi difende (i Greci)
    exitX: 36, passN: 15,        // i Persiani vincono se 15 truppe arrivano oltre la Porta di levante (la linea a destra)
    stage: { x: 11.4, y: 15.4 }, // dove aspettano gli Immortali, prima che si apra il sentiero
    sides: [{ name: 'Persiani', flag: '🏹', desc: 'Il re Serse: 76 truppe, tanti Arcieri. Ma nella gola si passa pochi alla volta. Dal giro 8 i 10 Immortali possono prendere il sentiero sulle montagne.' },
      { name: 'Greci', flag: '🛡️', desc: 'Il re Leonida: 33 truppe, davanti e dietro il muro dei Focesi, e 5 Focesi di guardia al sentiero. Bisogna resistere fino al giro 40.' }],
    // la costa (sotto: il mare) e quanto è larga la striscia di terra fino al piede delle montagne
    coast: [[0, 6], [7, 6.5], [11, 7], [14, 8.5], [16, 10], [20, 10.5], [23.5, 11], [25, 11], [28, 11.5], [31, 11.8], [33, 11.3], [36, 9.5], [40, 8]],
    gap: [[0, 13], [7, 13], [11, 10], [14, 4.5], [16, 2.2], [18, 3.2], [20, 3.2], [23.5, 1.8], [25, 1.5], [28, 2.8], [31, 3.2], [33, 2.2], [36, 6], [40, 10]],
    river: [[11.6, 25], [11.2, 19], [10.6, 16], [10.9, 13], [10.4, 9.5], [10.6, 5]],   // l'Asopo: scende dalla gola al mare
    bridges: [[9.2, 9.6, 11.8, 9.6], [9.5, 14.2, 12.1, 14.2]],
    // il sentiero di Anopea: dalla gola dell'Asopo su per le montagne, giù alla Porta di levante (alle spalle dei Greci)
    path: [[11.8, 17.2], [14, 19.5], [18, 21.2], [23, 21.8], [27.5, 21], [30.5, 19], [32.5, 16], [33.4, 13.6]],
    wallX: 24.6,   // il muro dei Focesi, alla Porta di mezzo
    // gli eserciti (nomi delle truppe dell'Antichità)
    armies: [
      // i Persiani: 36 Arcieri, 14 Spadaccini, 10 Legionari, 6 Cavalieri e i 10 Immortali (Spadaccini, già alla gola dell'Asopo, dove comincia il sentiero)
      [{ t: 'F', n: 36, zone: [1, 9.5] }, { t: 'S', n: 14, zone: [1, 9.5] }, { t: 'L', n: 10, zone: [1, 9.5] }, { t: 'K', n: 6, zone: [1, 9.5] }, { t: 'S', n: 10, at: [11.2, 14.6], path: 1 }],
      // i Greci: 14 Legionari e 8 Spadaccini davanti al muro, 6 Arcieri dietro, 5 Focesi (Spadaccini) di guardia al sentiero
      [{ t: 'L', n: 14, zone: [19, 24.2] }, { t: 'S', n: 8, zone: [19, 24.2] }, { t: 'F', n: 6, zone: [25, 27.5] }, { t: 'S', n: 5, at: [27, 21.2], path: 1 }]
    ],
    intro: 'Agosto 480 a.C. Il re persiano Serse invade la Grecia con un esercito enorme. Per entrare nella Grecia centrale deve passare dalle <b>Termopili</b>, una gola strettissima tra le montagne e il mare. Lì lo aspettano pochi Greci guidati dal re di Sparta <b>Leonida</b>, dietro un vecchio muro. Nella gola i Persiani non possono usare il loro numero: passano pochi alla volta.',
    pathMsg: '⛰️ Un greco, Efialte, mostra ai Persiani il <b>sentiero di Anopea</b>: da adesso i Persiani possono percorrerlo e arrivare alle spalle dei Greci.',
    winAtt: n => '🏁 ' + n + ' truppe persiane hanno passato la Porta di levante: le Termopili sono aperte. Vincono i Persiani!',
    winDef: '⌛ I Greci hanno tenuto il passo fino all’ultimo giro: la Grecia ha avuto il tempo di prepararsi. Vincono i Greci!',
    rulesText: 'I Greci vincono se tengono il passo fino all’ultimo giro (40). I Persiani vincono se portano <b>15 truppe</b> oltre la Porta di levante (la linea gialla a destra) o se eliminano tutti i Greci. Dal <b>giro 8</b> i Persiani conoscono il sentiero di Anopea, sulle montagne: porta alle spalle dei Greci (i Focesi lo sorvegliano). Le rupi (Alta montagna) non si passano. Nella porta del muro passano solo i Greci; i Persiani devono abbatterla o abbattere il muro.',
    real: 'Nella storia vera i Greci resistettero <b>due giorni</b>. Il terzo giorno un greco, Efialte, mostrò ai Persiani il <b>sentiero di Anopea</b> sulle montagne: gli Immortali lo percorsero di notte e arrivarono alle spalle dei Greci. Leonida rimandò indietro quasi tutti e restò con i suoi 300 Spartani e alcune centinaia di Tespiesi e Tebani: morirono combattendo fino all’ultimo. I Persiani passarono, ma la Grecia ebbe il tempo di prepararsi: poco dopo vinse in mare a <b>Salamina</b>.'
  };
  TE.foot = x => lerp(TE.coast, x) + lerp(TE.gap, x);
  TE.biome = function (map, x, y) {
    const nz = map.n.nz, wob = (nz(x + 11, y + 13, .9) - .5) * .35;
    const c = lerp(TE.coast, x) + (nz(x * .7 + 40, 3, 1) - .5) * .5, gap = lerp(TE.gap, x), f = c + gap + (nz(x * .9 + 70, 7, 1) - .5) * (gap > 4 ? .8 : .15);
    if (y < c) return 'S';
    if (polyD(TE.river, x, y) < .22 + nz(x + 77, y + 77, .5) * .1 && y < f + 9) return 'F';
    if (polyD(TE.path, x, y) < .45 && y > f - .2) return 'P';                         // il sentiero
    if (y < f) {   // la striscia tra il mare e le montagne
      if (gap > 3 && y < c + .6 + wob && nz(x + 300, y + 300, .5) > .45) return 'L';   // la riva paludosa
      if (gap > 8 && nz(x + 900, y + 900, .35) > .72) return 'G';                    // qualche bosco nella piana
      return 'P';
    }
    const slope = gap > 4 ? 1.6 : gap > 2.6 ? .7 : .35;                              // alle porte la montagna scende a picco
    if (y < f + slope + wob) return 'M';
    if (polyD(TE.path, x, y) < 1.4 && nz(x + 500, y + 500, .6) > .45) return 'G';    // i boschi di querce lungo il sentiero
    return 'A';
  };
  // le zone di partenza (solo per mostrarle: gli eserciti sono già schierati)
  TE.zones = o => o === 0 ? [{ x0: .5, x1: 10, y0: 6.5, y1: 19 }] : [{ x0: 21.8, x1: 28, y0: 10, y1: 14.5 }];

  DM.HIST = { termopili: TE };
  DM.histOf = G => (G && G.map && G.map.bat && G.map.bat.hist && DM.HIST[G.map.bat.hist]) || null;

  // ---- il campo ----
  const setup0 = DM.battleMapSetup;
  DM.battleMapSetup = function (map) {
    const H = map.opts.hist && DM.HIST[map.opts.hist];
    if (!H) return setup0.apply(this, arguments);
    map.bat = { hist: H.id, river: null, bridges: H.bridges.map(b => b.slice()) };
    return map;
  };
  const biome0 = DM.battleBiome;
  DM.battleBiome = function (map, x, y) {
    const H = map.bat && map.bat.hist && DM.HIST[map.bat.hist];
    return H ? H.biome(map, x, y) : biome0.apply(this, arguments);
  };

  // ---- le regole del campo: le rupi (Alta montagna) non si passano; il sentiero i Persiani lo conoscono solo dal giro giusto ----
  DM.histOnPath = (G, x, y) => { const H = DM.histOf(G); return !!H && H.path && polyD(H.path, x, y) < .5; };
  DM.histPathOpen = G => { const H = DM.histOf(G); return !H || !H.pathRound || G.round >= H.pathRound; };
  const speed0 = DM.baseSpeed;
  DM.baseSpeed = function (G, t, x, y, o) {
    const s = speed0.apply(this, arguments), H = s > 0 && DM.histOf(G);
    if (!H || !DM.TROOPS[t] || DM.TROOPS[t].kind !== 'land') return s;
    if (DM.bAt(G, x, y) === 'A') return 0;                                                   // le rupi
    if (o === 0 && H.pathRound && G.round < H.pathRound && y > H.foot(x) + .3 && DM.histOnPath(G, x, y)) return 0;   // il sentiero: i Persiani non lo conoscono ancora
    return s;
  };
  // le porte del muro: ci passa solo chi ha il muro (come nell'Assedio)
  const blocker0 = DM.wallBlocker;
  DM.wallBlocker = function (G, o, ax, ay, bx, by) {
    if (!DM.histOf(G)) return blocker0.apply(this, arguments);
    return (G.walls || []).find(w => (w.o !== o || !w.gate) && DM.segCross(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2)) || null;
  };

  // ---- la preparazione: dopo battleSetup (i ponti), il muro e gli eserciti già al loro posto ----
  DM.histSetup = function (G) {
    const H = DM.histOf(G);
    if (!H) return '';
    G.bat.hist = H.id; G.bat.dep = false; G.bat.rounds = H.rounds; G.bat.water = [];
    G.names = H.sides.map(s => s.name).concat(G.names.slice(H.sides.length));
    G.players.forEach(q => { q.pts = 0; q.res = {}; });
    // il muro dei Focesi: da riva a monte, una porta nel mezzo
    if (H.wallX) {
      const x = H.wallX, y0 = lerp(H.coast, x) + .25, y1 = H.foot(x) + .1, n = Math.max(2, Math.round((y1 - y0) / .8));
      G.walls = G.walls || [];
      let id = G.walls.reduce((t, w) => Math.max(t, w.id), 0);
      for (let i = 0; i < n; i++) {
        const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, gate = i === Math.floor(n / 2), hp = gate ? 1500 : DM.WALL.hp;
        const w = { id: ++id, o: 1, x1: x, y1: a, x2: x, y2: b, x, y: (a + b) / 2, hp, mx: hp, up: false };
        if (gate) w.gate = true;
        G.walls.push(w);
      }
    }
    // gli eserciti: ognuno nella sua zona, i primi davanti (verso il nemico)
    H.armies.forEach((list, o) => list.forEach(g => {
      const spots = [];
      if (g.at) { for (let r = 0; r < 2.5; r += .35) for (let a = 0; a < 6.28; a += .5) spots.push([g.at[0] + Math.cos(a) * r, g.at[1] + Math.sin(a) * r]); }
      else for (let x = g.zone[0]; x <= g.zone[1]; x += .35) for (let y = 0; y < DM.H; y += .35) spots.push([x, y]);
      const front = o === 0 ? (p => -p[0] + Math.abs(p[1] - 12.5) * .9) : (p => p[0]);   // i Persiani in un blocco davanti al guado, i Greci davanti a ovest
      if (!g.at) spots.sort((a, b) => front(a) - front(b));
      let placed = 0;
      for (const [x, y] of spots) {
        if (placed >= g.n) break;
        if (!(DM.baseSpeed(G, g.t, x, y, o) > 0) || DM.bAt(G, x, y) === 'L' || DM.battleCrowd(G, g.t, o, x, y, null) || DM.wallBlocks && (G.walls || []).some(w => DM.segD(x, y, w) < .45)) continue;
        if (!g.at && o === H.def && !(y > lerp(H.coast, x) && y < H.foot(x))) continue;
        const u = DM.addUnit(G, g.t, o, x, y); placed++;
        if (u) { if (g.path) u.path = 1; if (o === H.def) u.home = [Math.round(x * 100) / 100, Math.round(y * 100) / 100]; }   // gli Immortali e i Focesi; il posto di ogni greco (per i bot)
      }
    }));
    G.p = 0; G.round = 1; G.moved = 0; G.shots = 0;
    return H.intro;
  };

  // ---- una battaglia nuova: il campo, chi è un bot, gli eserciti ----
  DM.newHist = function (id, human, lvl, seed) {
    const H = DM.HIST[id];
    const G = DM.newGame({ mode: H.mode, bat: H.k, sz: H.sz, hist: id }, seed || H.seed);
    DM.setPlayers(G, H.sides.length);
    H.sides.forEach((s, o) => { if (!human.includes(o)) DM.setBot(G, o, lvl || 'normale'); });
    DM.battleSetup(G, H.k); DM.histSetup(G);
    return G;
  };
  DM.histList = labOn => labOn ? Object.keys(DM.HIST).map(k => DM.HIST[k]) : [];

  // le zone (per i bot: dove andare se non si vede nessuno)
  const zones0 = DM.battleZones;
  DM.battleZones = function (G, o) { const H = DM.histOf(G); return H && H.zones ? H.zones(o) : zones0.apply(this, arguments); };

  // ---- chi vince ----
  const landT = u => !u.carried && DM.TROOPS[u.t] && DM.TROOPS[u.t].kind === 'land';
  DM.histPassed = G => { const H = DM.histOf(G); return H ? G.units.filter(u => u.o === H.att && landT(u) && u.x >= H.exitX).length : 0; };
  DM.histStatus = function (G) {
    const H = DM.histOf(G);
    if (!H) return '';
    return (H.pathRound ? (G.round < H.pathRound ? '⛰️ sentiero dal giro ' + H.pathRound : '⛰️ sentiero aperto') + ' · ' : '') + '🏁 ' + DM.histPassed(G) + '/' + H.passN;
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const H = DM.histOf(G);
    if (!H || !G.bat || G.bat.dep || G.phase !== 'play') return endTurn0.apply(this, arguments);
    if (G.p === H.att) { const n = DM.histPassed(G); if (n >= H.passN) { DM.endGame(G, H.att); return H.winAtt(n); } }
    const r0 = G.round, msg = endTurn0.apply(this, arguments);
    if (G.phase === 'play' && H.pathRound && r0 < H.pathRound && G.round >= H.pathRound) return msg + ' ' + H.pathMsg;
    return msg;
  };
  const timeUp0 = DM.battleTimeUp;
  DM.battleTimeUp = function (G) {
    const H = DM.histOf(G);
    if (!H) return timeUp0.apply(this, arguments);
    DM.endGame(G, H.def);
    return ' ' + H.winDef;
  };

  // ---- per i bot ----
  // dove vanno i Persiani: oltre la Porta di levante (il muro sta in mezzo: va abbattuto)
  DM.histDest = function (G, o) {
    const H = DM.histOf(G);
    if (!H || o !== H.att) return null;
    const x = H.exitX + 1; return { x, y: (lerp(H.coast, x) + H.foot(x)) / 2 };
  };
  // i Persiani del grosso vanno dritti verso chi sta dietro il muro (non per il sentiero, lungo: quello è degli Immortali)
  DM.histStraight = (G, u, e) => { const H = DM.histOf(G); return !!H && u.o === H.att && !u.path && u.x < H.wallX && e.x > H.wallX; };
  // gli ordini dei bot: { p, keep, score } (vai lì), { hold: true } (resta), null (come in ogni Battaglia: combatti)
  DM.histBotGoal = function (G, u, E) {
    const H = DM.histOf(G);
    if (!H || u.carried) return null;
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), st = DM.stat(G, u), fp = e => (DM.footprint(u.t) + DM.footprint(e.t)) / 2;
    const e = E.filter(v => v.t && !v.k).sort((a, b) => d(a, u) - d(b, u))[0];
    const close = !!e && d(u, e) <= st[1] + fp(e) + DM.baseSpeed(G, u.t, u.x, u.y, u.o) * 2;   // a tiro o quasi
    if (u.o === H.att) {
      if (u.path !== 1) return null;   // il grosso dei Persiani (e gli Immortali già arrivati): all'attacco
      if (!DM.histPathOpen(G)) return d(u, H.stage) > 1.2 ? { p: H.stage, keep: .4, score: 20 } : { hold: true };   // gli Immortali aspettano all'imbocco
      const end = { x: H.path[H.path.length - 1][0], y: H.path[H.path.length - 1][1] };
      if (d(u, end) < 1.5 || u.x > end.x) { u.path = 2; return null; }   // arrivati alle spalle dei Greci
      return close ? null : { p: end, keep: .3, score: 26 };
    }
    // i Greci: si combatte chi arriva a tiro; se no si resta al proprio posto (non si esce dal passo)
    if (close || !u.home) return null;
    const h = { x: u.home[0], y: u.home[1] };
    return d(u, h) > 1.2 ? { p: h, keep: .3, score: 18 } : { hold: true };
  };

  // ---- il capitolo delle Regole (🧪: si legge nel menu Regole solo col Laboratorio acceso) ----
  DM.histRulesHTML = function () {
    let an = 0;
    const art = (text, title) => `<p class="art"><b>S.${++an}</b> ${title ? `<b>${title}.</b> ` : ''}${text}</p>`;
    return '<section class="rule" id="regS"><h3>⚔️ Le Battaglie storiche 🧪</h3>' +
      art('Si scelgono nella <b>⏳ Macchina del tempo</b> (solo col 🧪 Laboratorio acceso), insieme agli scenari. Due filtri aiutano a trovarle: il <b>tipo</b> (🌍 Guerra, ⚔️ Battaglia, 🏰 Assedio) e l’<b>epoca</b>. Si gioca anche nel Multiplayer: ognuno sceglie una parte, l’altra la guida un bot.') +
      art('Sono Battaglie (le regole della Battaglia valgono tutte), ma il campo è disegnato com’era davvero e gli eserciti sono già schierati come nella storia vera: non si compra niente e non arrivano rinforzi. Ogni battaglia ha le sue regole per vincere; all’inizio c’è il racconto di com’era la situazione, alla fine <b>📜 la storia vera</b>.') +
      Object.keys(DM.HIST).map(k => { const H = DM.HIST[k]; return art(H.rulesText, H.emoji + ' ' + H.label); }).join('') +
      '</section>';
  };

  // ---- il disegno: il sentiero (tratteggiato: rosso finché è chiuso) e la linea d'arrivo dei Persiani ----
  DM.histDraw = function (G, cx, px) {
    const H = DM.histOf(G);
    if (!H) return;
    cx.lineCap = 'round';
    if (H.path) {
      cx.setLineDash([.25, .3]); cx.lineWidth = Math.max(.07, 2 * px);
      cx.strokeStyle = DM.histPathOpen(G) ? 'rgba(255,214,90,.9)' : 'rgba(198,40,40,.75)';
      cx.beginPath(); H.path.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
    }
    const x = H.exitX, y0 = lerp(H.coast, x), y1 = H.foot(x);
    cx.setLineDash([.4, .25]); cx.lineWidth = Math.max(.1, 3 * px); cx.strokeStyle = 'rgba(255,214,90,.95)';
    cx.beginPath(); cx.moveTo(x, y0); cx.lineTo(x, y1); cx.stroke(); cx.setLineDash([]);
  };
})(globalThis.DM = globalThis.DM || {});
