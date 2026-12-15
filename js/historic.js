// Damamondo – 🧪 le Battaglie storiche (solo col Laboratorio): campi disegnati a mano, eserciti già schierati come nella storia vera.
// Si scelgono nella Macchina del tempo (filtri: tipo ed epoca). Ogni battaglia: il campo (biome), le zone, gli eserciti, le regole speciali.
// La prima: le Termopili (480 a.C.). Il mare a nord, le montagne a sud, in mezzo una gola stretta con tre "porte";
// il muro dei Focesi alla Porta di mezzo; il sentiero di montagna (Anopea) che porta alle spalle dei Greci.
// La seconda: Zama (202 a.C.). Una pianura; i manipoli romani con tre corridoi per gli elefanti; le trombe che li fanno scappare.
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

  // ======== Zama ========
  // il campo: 40 × 28 cm, una pianura aperta (in Africa, a sud-ovest di Cartagine). I Romani a ovest, i Cartaginesi a est.
  // Scipione mette i manipoli uno dietro l'altro (non a scacchiera): restano tre corridoi dritti, dove gli elefanti possono passare senza fare danni.
  const col = (x, ys) => ys.map(y => [x, y]);                       // una fila verticale
  const line = (x, y0, y1, n) => Array.from({ length: n }, (_, i) => [x, y0 + (y1 - y0) * i / Math.max(1, n - 1)]);
  const LANES = [10.5, 14, 17.5];                                     // i corridoi (e gli elefanti, che ci stanno di fronte)
  const MAN = [8.6, 12.25, 15.75, 19.4];                              // il centro dei quattro manipoli di ogni linea
  const maniples = (x, sizes) => MAN.flatMap((c, i) => col(x, sizes[i] === 3 ? [c - .7, c, c + .7] : [c - .35, c + .35]));
  const ZA = {
    id: 'zama', lab: true, name: 'Zama', label: 'Zama, ottobre 202 a.C.', after: 'roma218', year: -202, date: 'Ottobre 202 a.C.', emoji: '🐘', mode: 'antica', type: 'battaglia',
    sz: 40, k: 'media', rounds: 40, seed: 202,
    lanes: LANES,
    sides: [{ name: 'Romani', flag: '🦅', desc: 'Scipione: 50 truppe. Tre linee di Legionari con tre corridoi aperti per gli elefanti, i Veliti (Arcieri) davanti, la cavalleria di Lelio e del re numida Massinissa sulle ali.' },
      { name: 'Cartaginesi', flag: '🐘', desc: 'Annibale: 51 truppe. Tre Elefanti davanti, poi i mercenari, i Cartaginesi e, più indietro, i veterani d’Italia. Poca cavalleria: i Numidi questa volta stanno coi Romani.' }],
    hills: [{ x: 4, y: 4.5, r: 3.2 }, { x: 36.5, y: 23.5, r: 3 }, { x: 37, y: 5, r: 1.8 }],   // le colline basse (a nord-ovest il campo romano)
    armies: [
      // i Romani (110 punti): 10 Veliti, 12 hastati, 10 principi, 8 triari (Legionari), 4 cavalieri di Lelio a nord, 6 numidi di Massinissa a sud
      [{ t: 'F', n: 10, pts: line(16.6, 7.6, 20.4, 10) },
        { t: 'L', n: 12, pts: maniples(14.6, [3, 3, 3, 3]) },
        { t: 'L', n: 10, pts: maniples(13.8, [3, 2, 2, 3]) },
        { t: 'L', n: 8, pts: maniples(13, [2, 2, 2, 2]) },
        { t: 'K', n: 4, pts: [[14.2, 3.8], [14.2, 4.8], [13.2, 3.8], [13.2, 4.8]] },
        { t: 'K', n: 6, pts: [[14.2, 22.6], [14.2, 23.6], [14.2, 24.6], [13.2, 22.6], [13.2, 23.6], [13.2, 24.6]] }],
      // i Cartaginesi (138 punti): 3 Elefanti; i mercenari (6 frombolieri = Arcieri, 12 Spadaccini); 12 Spadaccini cartaginesi; 12 veterani (Legionari); 3+3 cavalieri
      [{ t: 'T', n: 3, pts: LANES.map(y => [25.4, y]) },
        { t: 'F', n: 6, pts: line(26.6, 8.8, 19.2, 6) },
        { t: 'S', n: 12, pts: line(27.5, 7.8, 20.2, 12) },
        { t: 'S', n: 12, pts: line(29.2, 7.8, 20.2, 12) },
        { t: 'L', n: 12, pts: line(32.4, 7.8, 20.2, 12) },
        { t: 'K', n: 3, pts: [[27, 3.8], [27, 4.8], [28, 4.3]] },
        { t: 'K', n: 3, pts: [[27, 23], [27, 24], [28, 23.5]] }]
    ],
    intro: 'Ottobre 202 a.C. Da sedici anni Roma e Cartagine sono in guerra. Il generale romano <b>Scipione</b> è sbarcato in Africa e <b>Annibale</b>, il generale che aveva attraversato le Alpi con gli elefanti, è dovuto tornare in fretta a difendere Cartagine. Si incontrano nella pianura di <b>Zama</b>. Annibale ha più soldati e tre file di elefanti; Scipione ha più cavalleria, perché il re dei Numidi, <b>Massinissa</b>, è passato dalla parte di Roma.',
    rulesText: 'Vince chi elimina tutte le truppe nemiche; allo scadere dei 40 giri vince chi ha più punti di truppe ancora in campo. <b>🎺 Le trombe</b>: ogni volta che i Romani colpiscono un Elefante, l’Elefante si spaventa; al <b>5º colpo</b> va in <b>panico</b>. Per 2 giri non obbedisce più: all’inizio di ogni turno dei Cartaginesi scappa all’indietro (2,5 cm verso est) e travolge chi trova sulla sua strada, anche i Cartaginesi (400 danni a testa). Poi si calma e si può spaventare di nuovo, ma ogni Elefante va in panico <b>al massimo 2 volte</b> (poi non ha più paura: 💪). In alto si vede quanto è spaventato ogni Elefante; sopra l’Elefante in panico c’è una 🎺.',
    real: 'Nella storia vera Annibale mandò avanti i suoi <b>80 elefanti</b>. I Romani suonarono trombe e corni: molti elefanti si spaventarono e tornarono indietro, contro la cavalleria cartaginese; gli altri passarono nei <b>corridoi</b> lasciati da Scipione tra i manipoli, colpiti da tutte le parti dai Veliti, senza fare grandi danni. Lelio e Massinissa misero in fuga la cavalleria cartaginese e la inseguirono lontano. Le fanterie combatterono a lungo, e i veterani di Annibale tenevano duro; poi <b>la cavalleria tornò</b> e li attaccò alle spalle. Cartagine perse la guerra: dovette consegnare la flotta e non fare più guerre senza il permesso di Roma.'
  };
  ZA.biome = function (map, x, y) {
    const nz = map.n.nz;
    for (const h of ZA.hills) if (Math.hypot(x - h.x, (y - h.y) * 1.3) < h.r + (nz(x + 41, y + 17, .7) - .5) * 1.2) return 'M';   // le colline basse
    const edge = Math.min(x, 40 - x, y, 28 - y);
    if (edge < 4 && nz(x + 900, y + 900, .4) > .68) return 'G';     // qualche boschetto di ulivi e cespugli, ai bordi
    return 'P';
  };
  // 🎺 le trombe: ogni volta che i Romani colpiscono un Elefante, si spaventa un po'; al 5º colpo va in panico:
  // per 2 giri non obbedisce più, e all'inizio di ogni turno cartaginese scappa all'indietro (verso est) travolgendo chi trova, anche i Cartaginesi.
  // Ogni Elefante va in panico al massimo 2 volte (poi ci ha fatto l'abitudine)
  ZA.FEAR = 5; ZA.MAX_PANIC = 2; ZA.PANIC_TURNS = 2; ZA.RUN = 2.5; ZA.TRAMPLE = 400;
  const panicking = (G, u) => !!u.pn && G.round < u.pn;
  ZA.stuck = (G, u) => u.t === 'T' && panicking(G, u) ? '🎺 L’Elefante è in preda al panico: non obbedisce più fino al giro ' + (u.pn - 1) + ' compreso.' : '';
  ZA.onHit = function (G, by, hurt) {
    if (by.o !== 0) return '';
    let msg = '';
    hurt.filter(u => u.t === 'T' && u.o === 1 && u.hp > 0 && !panicking(G, u) && (u.pc || 0) < ZA.MAX_PANIC).forEach(u => {
      u.fear = (u.fear || 0) + 1;
      if (u.fear >= ZA.FEAR) { u.fear = 0; u.pc = (u.pc || 0) + 1; u.pn = G.round + ZA.PANIC_TURNS; msg += ' 🎺 Trombe e corni: l’Elefante si spaventa e va in <b>panico</b>! Per ' + ZA.PANIC_TURNS + ' giri scappa all’indietro e travolge chi trova, anche i Cartaginesi.' + (u.pc >= ZA.MAX_PANIC ? ' Dopo non avrà più paura.' : ''); }
      else msg += ' 🎺 L’Elefante si spaventa: ' + u.fear + '/' + ZA.FEAR + '.';
    });
    return msg;
  };
  // all'inizio del turno cartaginese: gli Elefanti in panico scappano
  ZA.onTurn = function (G) {
    if (G.p !== 1) return '';
    const run = G.units.filter(u => u.t === 'T' && u.o === 1 && !u.carried && panicking(G, u));
    if (!run.length) return '';
    let hit = 0;
    run.forEach(u => {
      const x0 = u.x, y0 = u.y, fu = DM.footprint(u.t);
      const x1 = Math.min(DM.W - fu / 2 - .05, x0 + ZA.RUN);
      const seg = { x1: x0, y1: y0, x2: x1, y2: y0 };
      G.units.filter(v => v !== u && !v.carried && v.hp > 0 && DM.TROOPS[v.t].kind === 'land' && DM.segD(v.x, v.y, seg) < (fu + DM.footprint(v.t)) / 2).forEach(v => { v.hp -= ZA.TRAMPLE; hit++; });
      // si ferma nel primo posto libero: un po' più avanti, se no tornando indietro lungo la strada fatta
      const free = (x, y) => x < DM.W - fu / 2 && DM.canStand(G, u.t, x, y, u.o) && !DM.battleCrowd(G, u.t, u.o, x, y, u);
      let spot = null;
      for (let d = 0; d <= 1.5 && !spot; d += .1) for (const dy of [0, .4, -.4, .8, -.8]) if (!spot && free(x1 + d, y0 + dy)) spot = [x1 + d, y0 + dy];
      for (let x = x1; x > x0 && !spot; x -= .1) if (free(x, y0)) spot = [x, y0];
      if (spot) { u.x = spot[0]; u.y = spot[1]; }
    });
    const dead = DM.cleanupDead(G);
    return ' 🐘 Gli Elefanti in panico scappano all’indietro' + (hit ? ': travolte ' + hit + (hit === 1 ? ' truppa' : ' truppe') + ' (' + ZA.TRAMPLE + ' danni a testa)' : '') + (dead.length ? ', distrutte ' + dead.length : '') + '.' + (dead.note || '');
  };
  ZA.status = G => {
    const el = G.units.filter(u => u.t === 'T' && u.o === 1);
    return el.length ? '🐘 ' + el.map(u => panicking(G, u) ? '🎺' : (u.pc || 0) >= ZA.MAX_PANIC ? '💪' : (u.fear || 0) + '/' + ZA.FEAR).join(' · ') : '🐘 nessun Elefante';
  };
  ZA.badge = (G, u) => u.t === 'T' && panicking(G, u) ? '🎺' : '';   // la tromba sopra l'Elefante in panico
  ZA.botGoal = (G, u) => u.t === 'T' && panicking(G, u) ? { hold: true } : null;
  ZA.zones = o => o === 0 ? [{ x0: 11, x1: 17.5, y0: 3, y1: 25 }] : [{ x0: 25, x1: 33.5, y0: 3, y1: 25 }];

  DM.HIST = { termopili: TE, zama: ZA };
  DM.histOf = G => (G && G.map && G.map.bat && G.map.bat.hist && DM.HIST[G.map.bat.hist]) || null;

  // ---- il campo ----
  const setup0 = DM.battleMapSetup;
  DM.battleMapSetup = function (map) {
    const H = map.opts.hist && DM.HIST[map.opts.hist];
    if (!H) return setup0.apply(this, arguments);
    map.bat = { hist: H.id, river: null, bridges: (H.bridges || []).map(b => b.slice()) };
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
      if (g.pts) { g.pts.forEach(p => spots.push(p)); const c = g.pts[0]; for (let r = .35; r < 2.5; r += .35) for (let a = 0; a < 6.28; a += .5) spots.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); }   // posti decisi uno per uno (se uno non va bene: lì vicino)
      else if (g.at) { for (let r = 0; r < 2.5; r += .35) for (let a = 0; a < 6.28; a += .5) spots.push([g.at[0] + Math.cos(a) * r, g.at[1] + Math.sin(a) * r]); }
      else for (let x = g.zone[0]; x <= g.zone[1]; x += .35) for (let y = 0; y < DM.H; y += .35) spots.push([x, y]);
      const front = H.front ? H.front(o) : o === 0 ? (p => -p[0] + Math.abs(p[1] - 12.5) * .9) : (p => p[0]);   // i Persiani in un blocco davanti al guado, i Greci davanti a ovest
      if (!g.at && !g.pts) spots.sort((a, b) => front(a) - front(b));
      let placed = 0;
      for (const [x, y] of spots) {
        if (placed >= g.n) break;
        if (!(DM.baseSpeed(G, g.t, x, y, o) > 0) || DM.bAt(G, x, y) === 'L' || DM.battleCrowd(G, g.t, o, x, y, null) || DM.wallBlocks && (G.walls || []).some(w => DM.segD(x, y, w) < .45)) continue;
        if (!g.at && !g.pts && H.coast && o === H.def && !(y > lerp(H.coast, x) && y < H.foot(x))) continue;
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

  // ---- le regole speciali di una battaglia: chi viene colpito (H.onHit), l'inizio del turno (H.onTurn), chi non obbedisce (H.stuck) ----
  const shoot0 = DM.shootAt;
  DM.shootAt = function (G, u, tg) {
    const H = DM.histOf(G);
    if (!H || !H.onHit || !tg || tg.type !== 'units' || !u) return shoot0.apply(this, arguments);
    const before = new Map(G.units.map(v => [v, v.hp])), s0 = G.shots;
    const msg = shoot0.apply(this, arguments);
    if (G.shots === s0) return msg;
    const hurt = [...before].filter(([v, hp]) => v.hp < hp).map(([v]) => v);
    return msg + H.onHit(G, u, hurt);
  };
  const frozenErr0 = DM.frozenError;
  DM.frozenError = function (G, A) {
    const H = DM.histOf(G), e = H && H.stuck && A.map(v => H.stuck(G, v)).find(Boolean);
    return e || (frozenErr0 ? frozenErr0.apply(this, arguments) : '');
  };

  DM.histBadge = (G, u) => { const H = DM.histOf(G); return H && H.badge ? H.badge(G, u) : ''; };

  // ---- chi vince ----
  const landT = u => !u.carried && DM.TROOPS[u.t] && DM.TROOPS[u.t].kind === 'land';
  DM.histPassed = G => { const H = DM.histOf(G); return H && H.exitX ? G.units.filter(u => u.o === H.att && landT(u) && u.x >= H.exitX).length : 0; };
  DM.histStatus = function (G) {
    const H = DM.histOf(G);
    if (!H) return '';
    if (H.status) return H.status(G);
    return [H.pathRound ? (G.round < H.pathRound ? '⛰️ sentiero dal giro ' + H.pathRound : '⛰️ sentiero aperto') : '', H.passN ? '🏁 ' + DM.histPassed(G) + '/' + H.passN : ''].filter(Boolean).join(' · ');
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const H = DM.histOf(G);
    if (!H || !G.bat || G.bat.dep || G.phase !== 'play') return endTurn0.apply(this, arguments);
    if (H.passN && G.p === H.att) { const n = DM.histPassed(G); if (n >= H.passN) { DM.endGame(G, H.att); return H.winAtt(n); } }
    const r0 = G.round, msg = endTurn0.apply(this, arguments);
    if (G.phase === 'play' && H.pathRound && r0 < H.pathRound && G.round >= H.pathRound) return msg + ' ' + H.pathMsg;
    if (G.phase === 'play' && H.onTurn) return msg + H.onTurn(G);
    return msg;
  };
  const timeUp0 = DM.battleTimeUp;
  DM.battleTimeUp = function (G) {
    const H = DM.histOf(G);
    if (!H || H.def === undefined) return timeUp0.apply(this, arguments);
    DM.endGame(G, H.def);
    return ' ' + H.winDef;
  };

  // ---- per i bot ----
  // dove vanno i Persiani: oltre la Porta di levante (il muro sta in mezzo: va abbattuto)
  DM.histDest = function (G, o) {
    const H = DM.histOf(G);
    if (!H || !H.exitX || o !== H.att) return null;
    const x = H.exitX + 1; return { x, y: (lerp(H.coast, x) + H.foot(x)) / 2 };
  };
  // i Persiani del grosso vanno dritti verso chi sta dietro il muro (non per il sentiero, lungo: quello è degli Immortali)
  DM.histStraight = (G, u, e) => { const H = DM.histOf(G); return !!H && !!H.wallX && u.o === H.att && !u.path && u.x < H.wallX && e.x > H.wallX; };
  // gli ordini dei bot: { p, keep, score } (vai lì), { hold: true } (resta), null (come in ogni Battaglia: combatti)
  DM.histBotGoal = function (G, u, E) {
    const H = DM.histOf(G);
    if (!H || u.carried) return null;
    if (H.botGoal) return H.botGoal(G, u, E);
    if (!H.path) return null;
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
    if (!H.exitX) return;
    const x = H.exitX, y0 = lerp(H.coast, x), y1 = H.foot(x);
    cx.setLineDash([.4, .25]); cx.lineWidth = Math.max(.1, 3 * px); cx.strokeStyle = 'rgba(255,214,90,.95)';
    cx.beginPath(); cx.moveTo(x, y0); cx.lineTo(x, y1); cx.stroke(); cx.setLineDash([]);
  };
})(globalThis.DM = globalThis.DM || {});
