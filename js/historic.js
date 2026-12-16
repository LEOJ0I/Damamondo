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

  // ======== le truppe prese in prestito ========
  // Negli scenari storici conta la storia vera: se una truppa c'era davvero e nel gioco esiste in un'altra epoca, si prende da lì
  // (con la sua icona e le sue regole). Non si compra nei negozi: c'è solo dove lo scenario la mette. key: la lettera nella nuova epoca.
  DM.borrowTroop = function (mode, key, from, fromKey, patch) {
    const D = DM.MODE_TABLES[mode], S = DM.MODE_TABLES[from], DX = DM.EXTRA_TABLES[mode], SX = DM.EXTRA_TABLES[from];
    if (!D || !S || !S.T.TROOPS[fromKey] || D.T.TROOPS[key]) return;
    D.T.TROOPS[key] = Object.assign({}, S.T.TROOPS[fromKey], { from: [from, fromKey], borrowed: true }, patch || {});
    // le tabelle delle truppe (non quelle dei biomi: la P della Pianura non è la P del Cannone)
    if (DX && SX) Object.keys(SX).forEach(k => {
      if (k === 'TROOP_KEYS') return;
      const v = SX[k];
      if (typeof v === 'string' && typeof DX[k] === 'string' && v.includes(fromKey) && !DX[k].includes(key)) DX[k] += key;   // TUNDRA_RANGE (chi tira da lontano)
      else if (v && typeof v === 'object' && !Array.isArray(v) && v[fromKey] !== undefined && DX[k] && typeof DX[k] === 'object' && Object.keys(v).every(t => S.T.TROOPS[t])) DX[k][key] = JSON.parse(JSON.stringify(v[fromKey]));
    });
  };
  // il Medioevo: l'Arciere (dall'Antichità; con la Y, perché la A è dell'Aereo Carro e il gioco la riconosce), il Cannone e la Grande Bombarda (dalla Polvere da sparo)
  DM.borrowTroop('medioevo', 'Y', 'antica', 'F');
  DM.borrowTroop('medioevo', 'B', 'polvere', 'P');
  DM.borrowTroop('medioevo', 'G', 'polvere', 'P', { name: 'Grande Bombarda', label: 'GB', range: 6, dmg: 600, hp: 2000, siege: 5000 / 600, max: 1, bombarda: true,
    land: { P: .2, D: .1, G: .1, L: .1, T: .1, M: .1, A: 0, H: .2, V: .2, Z: .1, I: .1 }, plural: 'Grandi Bombarde' });
  if (DM.EXTRA_TABLES.medioevo) DM.EXTRA_TABLES.medioevo.FEM.G = true;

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

  // ======== Waterloo ========
  // il campo: 40 × 28 cm, girato di lato come le altre battaglie: i Francesi a ovest, gli Alleati a est (verso Bruxelles).
  // la cresta di Mont-Saint-Jean (colline: chi sta dietro non si vede), tre fattorie fortificate (mura con una porta), la strada per Bruxelles;
  // i Prussiani arrivano da sud, dal bosco di Paris
  const block = (x0, y0, cols, rows, dx, dy) => { const P = []; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) P.push([x0 + i * dx, y0 + j * dy]); return P; };
  const WA = {
    id: 'waterloo', lab: true, name: 'Waterloo', label: 'Waterloo, 18 giugno 1815', after: 'europa1812', year: 1815, date: '18 giugno 1815', emoji: '🦅', mode: 'polvere', type: 'battaglia',
    sz: 40, k: 'media', rounds: 40, seed: 1815,
    att: 0, def: 1,
    exitX: 35.5, passN: 10,     // i Francesi vincono se 10 truppe passano la linea (sulla strada per Bruxelles)
    prussRound: 24,             // il giro in cui arrivano i Prussiani
    lowRidge: true,             // la cresta è una collina bassa: da lì non si tira più lontano (copre la vista come sempre)
    mud: 3,                     // 🌧️ il fango: nei primi 3 giri i Cannoni non si muovono e la cavalleria va a metà velocità
    guardRound: 20,             // i bot tengono la Guardia di riserva fino a questo giro
    prussZone: { x0: 29.2, x1: 35, y0: 25.6, y1: 27.6 },
    sides: [{ name: 'Francesi', flag: '🇫🇷', desc: 'Napoleone: 68 truppe. 40 Moschettieri, la Guardia imperiale (10 Granatieri), i corazzieri di Ney (12 Ussari) e la Grande Batteria (6 Cannoni). Bisogna sfondare prima che arrivino i Prussiani.' },
      { name: 'Alleati', flag: '🇬🇧', desc: 'Wellington: 50 truppe dietro la cresta e nelle tre fattorie fortificate. Dal giro 24 arrivano da sud i Prussiani di Blücher (26 truppe): bisogna resistere.' }],
    ridge: [[27.6, 2], [28.4, 6], [28, 10], [28.6, 14], [28.2, 18], [28.8, 22], [28.4, 26]],   // la cresta di Mont-Saint-Jean (il centro)
    ridgeF: [[11.6, 3], [12.4, 8], [11.8, 13], [12.6, 18], [12, 24]],                               // la cresta di La Belle Alliance (più bassa, a pezzi)
    road: [[0, 15.6], [9, 15.4], [16, 15.6], [24, 15.5], [30, 15.2], [40, 15]],               // la strada Charleroi – Bruxelles
    // le fattorie: il centro, il lato, dove sta la porta (verso gli Alleati)
    forts: [{ name: 'Hougoumont', x: 21.5, y: 7, w: 2.4, gate: 'e' }, { name: 'La Haye Sainte', x: 24.6, y: 14, w: 1.8, gate: 'e' }, { name: 'Papelotte', x: 25.6, y: 21.4, w: 1.8, gate: 'e' }],
    woods: [{ x: 18.6, y: 7.2, rx: 1.8, ry: 3 }, { x: 34, y: 27, rx: 5, ry: 2.2 }],               // il bosco di Hougoumont, il bosco di Paris
    houses: [{ name: 'Plancenoit', x: 11, y: 25 }, { name: 'Mont-Saint-Jean', x: 37, y: 15.8 }, { name: 'La Belle Alliance', x: 13.6, y: 14.4 }],
    armies: [
      // i Francesi (110 punti): Reille contro Hougoumont, d'Erlon al centro-destra, Lobau di riserva, Ney coi corazzieri, la Grande Batteria, la Guardia
      [{ t: 'P', n: 6, pts: line(18, 11.4, 19.4, 6) },
        { t: 'S', n: 14, pts: block(15.8, 3.6, 2, 7, .8, .9) },
        { t: 'S', n: 16, pts: block(15.8, 17, 2, 8, .8, .85) },
        { t: 'S', n: 10, pts: block(13.2, 19.6, 2, 5, .8, .85) },
        { t: 'K', n: 12, pts: block(13.6, 7.6, 2, 6, 1, 1) },
        { t: 'R', n: 10, pts: block(10, 13, 2, 5, .8, .8) }],
      // gli Alleati (68 punti): le Guardie a Hougoumont, i tedeschi della Legione a La Haye Sainte, i nassoviani a Papelotte; dietro la cresta il grosso, i cannoni in cima, la cavalleria dietro
      [{ t: 'R', n: 4, pts: block(21.15, 6.65, 2, 2, .7, .7) },
        { t: 'R', n: 1, pts: [[24.2, 7]] },
        { t: 'S', n: 3, pts: [[24.2, 6], [24.2, 8], [24.9, 7]] },
        { t: 'S', n: 4, pts: block(24.25, 13.65, 2, 2, .7, .7) },
        { t: 'S', n: 4, pts: block(25.25, 21.05, 2, 2, .7, .7) },
        { t: 'S', n: 24, pts: block(31.3, 4.6, 2, 12, .8, 1.6) },
        { t: 'P', n: 2, pts: [[28.6, 11], [28.6, 18]] },
        { t: 'K', n: 4, pts: block(33, 8.6, 2, 2, 1, 1) },
        { t: 'K', n: 4, pts: block(33, 17.4, 2, 2, 1, 1) }]
    ],
    // i Prussiani (40 punti, li guida chi ha gli Alleati): entrano dal bordo sud al giro 24
    winAtt: n => '🏁 ' + n + ' truppe francesi hanno passato la cresta: la strada per Bruxelles è aperta. Vincono i Francesi!',
    winDef: '⌛ Gli Alleati hanno tenuto la cresta fino a sera. Vincono gli Alleati!',
    pruss: [{ t: 'S', n: 20 }, { t: 'K', n: 4 }, { t: 'P', n: 2 }],
    intro: '18 giugno 1815. <b>Napoleone</b> è tornato dall’esilio dell’isola d’Elba e ha di nuovo un esercito. A sud di Bruxelles, vicino al villaggio di <b>Waterloo</b>, lo aspetta il duca di <b>Wellington</b> con inglesi, olandesi e tedeschi, nascosti dietro una cresta e dentro tre fattorie fortificate. Ha piovuto tutta la notte e il terreno è fango. Da est sta arrivando, lentamente, l’esercito prussiano di <b>Blücher</b>: Napoleone deve vincere prima che arrivi.',
    rulesText: 'I Francesi vincono se portano <b>10 truppe</b> oltre la linea gialla (la strada per Bruxelles, dietro la cresta) o se eliminano gli Alleati. Gli Alleati vincono se resistono fino al giro 40, se eliminano i Francesi o se distruggono <b>tutta la Guardia imperiale</b> (i 10 Granatieri francesi): «La Garde recule!» e i Francesi scappano. Le tre fattorie (Hougoumont, La Haye Sainte, Papelotte) hanno le mura: nella porta passano solo gli Alleati. La cresta di Mont-Saint-Jean è una collina bassa: copre la vista, ma da lì non si tira più lontano. <b>🌧️ Il fango</b>: nei primi 3 giri i Cannoni non si muovono e la cavalleria va a metà velocità (e non carica). <b>🥁 Le colonne</b>: i Moschettieri francesi vicini (ognuno entro 1 cm da un altro) si muovono insieme con una mossa sola, come nella carica (fino a 10 per mossa). <b>I Prussiani</b>: all’inizio del giro 24 entrano dal bosco di Paris, a sud (20 Moschettieri, 4 Ussari, 2 Cannoni); li guida chi ha gli Alleati.',
    real: 'Nella storia vera Napoleone aspettò mezzogiorno per far asciugare il fango. I Francesi attaccarono <b>Hougoumont</b> tutto il giorno senza prenderla; la fanteria di d’Erlon fu respinta dalla cavalleria inglese; i corazzieri di Ney caricarono più volte i <b>quadrati</b> inglesi senza romperli. Verso sera cadde <b>La Haye Sainte</b>, ma intanto i <b>Prussiani</b> erano arrivati a Plancenoit, alle spalle dei Francesi. Napoleone mandò all’attacco la <b>Guardia imperiale</b>: fu respinta, e il grido «La Garde recule!» fece scappare tutto l’esercito. Napoleone perse il trono e fu mandato in esilio a Sant’Elena, in mezzo all’oceano.'
  };
  WA.biome = function (map, x, y) {
    const nz = map.n.nz;
    for (const w of WA.woods) if (Math.hypot((x - w.x) / w.rx, (y - w.y) / w.ry) < 1 + (nz(x + 61, y + 29, .8) - .5) * .5) return 'G';
    const rx = lerp(WA.ridge.map(p => [p[1], p[0]]), y);   // la cresta: una striscia di colline lungo tutto il campo
    if (Math.abs(x - rx) < .9 + (nz(x + 13, y + 7, .6) - .5) * .5) return 'M';
    const fx = lerp(WA.ridgeF.map(p => [p[1], p[0]]), y);
    if (Math.abs(x - fx) < .7 + (nz(x + 33, y + 3, .5) - .5) * .6 && nz(x + 81, y + 5, .25) > .42 && polyD(WA.road, x, y) > 1) return 'M';
    return 'P';
  };
  const WAG = G => G.units.filter(u => u.o === 0 && u.t === 'R').length;   // quanti Granatieri della Guardia restano
  WA.column = (G, u) => u.o === 0 && u.t === 'S';   // 🥁 le colonne: i Moschettieri francesi vicini si muovono insieme, come la carica
  WA.inMud = G => G.round <= WA.mud;
  WA.noMove = (G, u) => WA.inMud(G) && u.t === 'P' ? '🌧️ Il fango: i Cannoni non si muovono fino al giro ' + (WA.mud + 1) + '.' : '';
  WA.speedF = (G, u) => WA.inMud(G) && u.t === 'K' ? .5 : 1;
  WA.status = G => [WA.inMud(G) ? '🌧️ fango fino al giro ' + WA.mud : '', G.round < WA.prussRound ? 'Prussiani dal giro ' + WA.prussRound : '', '🏁 ' + DM.histPassed(G) + '/' + WA.passN, '🎖️ Guardia ' + WAG(G)].filter(Boolean).join(' · ');
  // la Guardia distrutta: «La Garde recule!»
  WA.check = function (G) {
    if (G.phase !== 'play' || WAG(G) > 0) return '';
    DM.endGame(G, 1);
    return ' 🎖️ «La Garde recule!» La Guardia imperiale è distrutta: i Francesi scappano. Vincono gli Alleati!';
  };
  // all'inizio del giro 24 (tocca ai Francesi) arrivano i Prussiani, dal bordo sud
  WA.onTurn = function (G) {
    if (G.p !== 0 || G.round < WA.prussRound || G.bat.pruss) return '';
    G.bat.pruss = true;
    const z = WA.prussZone, spots = [];
    for (let y = z.y1; y >= z.y0 - 3; y -= .35) for (let x = z.x0; x <= z.x1; x += .35) spots.push([x, y]);
    let n = 0;
    WA.pruss.slice().sort((a, b) => (a.t === 'P') - (b.t === 'P')).forEach(g => {   // i Cannoni per ultimi (più indietro)
      let placed = 0;
      const order = g.t === 'P' ? spots.slice() : spots.slice().sort((a, b) => a[1] - b[1]);   // la fanteria davanti (verso nord)
      for (const [x, y] of order) {
        if (placed >= g.n) break;
        if (y > z.y1 + 1e-9 || !(DM.baseSpeed(G, g.t, x, y, 1) > 0) || DM.battleCrowd(G, g.t, 1, x, y, null)) continue;
        if (y < z.y0 && G.units.some(e => e.o === 0 && Math.hypot(e.x - x, e.y - y) < 2)) continue;   // fuori dal bosco solo se non ci sono Francesi vicino
        const u = DM.addUnit(G, g.t, 1, x, y); placed++; n++;
        if (u) u.pr = true;
      }
    });
    return ' ⚔️ Arrivano i <b>Prussiani</b> di Blücher: ' + n + ' truppe escono dal bosco di Paris, a sud. Li guida chi ha gli Alleati.';
  };
  // i bot: gli Alleati restano al loro posto (si combatte chi arriva vicino); la Guardia aspetta di riserva fino al giro 20; il resto attacca
  WA.botGoal = function (G, u, E) {
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), st = DM.stat(G, u), fp = e => (DM.footprint(u.t) + DM.footprint(e.t)) / 2;
    const e = E.filter(v => v.t && !v.k).sort((a, b) => d(a, u) - d(b, u))[0];
    const close = !!e && d(u, e) <= st[1] + fp(e) + DM.baseSpeed(G, u.t, u.x, u.y, u.o) * 2;
    const home = () => { if (!u.home) return null; const h = { x: u.home[0], y: u.home[1] }; return d(u, h) > 1.2 ? { p: h, keep: .3, score: 18 } : { hold: true }; };
    if (u.o === 1) {
      if (u.pr) return null;
      const fort = u.home && WA.forts.some(f => Math.abs(u.home[0] - f.x) < f.w / 2 && Math.abs(u.home[1] - f.y) < f.w / 2);
      if (u.t === 'P' || fort) return e && d(u, e) <= st[1] + fp(e) ? null : home();   // i Cannoni restano sulla cresta e chi è nelle fattorie resta dentro (sparano a chi arriva a tiro)
      return close ? null : home();
    }
    if (u.t === 'P') {   // la Grande Batteria: avanza finché la cresta è a tiro, poi spara
      if (e && d(u, e) <= st[1] + fp(e)) return null;
      const p = { x: 24, y: Math.min(23, Math.max(5, u.home ? u.home[1] : u.y)) };
      return d(u, p) > .6 ? { p, keep: .3, score: 23 } : { hold: true };
    }
    if (u.t === 'R' && G.round < WA.guardRound && !close) return home();
    // gli altri Francesi: chi ha un nemico a tiro (o lo raggiunge con una mossa, la cavalleria) combatte; gli altri avanzano dritti verso la strada per Bruxelles
    if (e && d(u, e) <= st[1] + fp(e) + (DM.TROOPS[u.t].melee ? DM.baseSpeed(G, u.t, u.x, u.y, u.o) : .3)) return null;
    const hy = u.home ? u.home[1] : u.y, p = { x: WA.exitX + 1, y: u.t === 'R' ? 15 : Math.min(23, Math.max(5, hy)) };
    return d(u, p) > 1 ? { p, keep: .5, score: 20 } : null;
  };
  WA.zones = o => o === 0 ? [{ x0: 9, x1: 19, y0: 3, y1: 25 }] : [{ x0: 28, x1: 35, y0: 3, y1: 25 }];
  // il disegno: la strada, le case, i nomi delle fattorie, dove arrivano i Prussiani
  WA.draw = function (G, cx, px) {
    cx.save(); cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.strokeStyle = 'rgba(150,110,60,.55)'; cx.lineWidth = .45; cx.setLineDash([]);
    cx.beginPath(); WA.road.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
    WA.houses.forEach(h => { for (let i = 0; i < 5; i++) { const a = i * 1.3, d = i ? .55 : 0; cx.fillStyle = '#b5523b'; cx.fillRect(h.x + Math.cos(a) * d - .2, h.y + Math.sin(a) * d - .2, .4, .4); } });
    cx.fillStyle = 'rgba(205,170,120,.45)'; WA.forts.forEach(f => cx.fillRect(f.x - f.w / 2, f.y - f.w / 2, f.w, f.w));
    const font = Math.max(.42, 11 * px);
    cx.font = 'bold ' + font + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = font * .25; cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.fillStyle = '#3b2a1a';
    WA.forts.concat(WA.houses).forEach(f => { const y = f.y - (f.w || 1.2) / 2 - font * .9; cx.strokeText(f.name, f.x, y); cx.fillText(f.name, f.x, y); });
    if (G.round < WA.prussRound) {   // dove arrivano i Prussiani
      const z = WA.prussZone;
      cx.setLineDash([.3, .25]); cx.lineWidth = Math.max(.08, 2 * px); cx.strokeStyle = 'rgba(30,30,30,.8)';
      cx.strokeRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0); cx.setLineDash([]);
      cx.lineWidth = font * .25; cx.strokeStyle = 'rgba(255,255,255,.85)';
      const t = 'Prussiani dal giro ' + WA.prussRound;
      cx.strokeText(t, (z.x0 + z.x1) / 2, z.y0 - font); cx.fillText(t, (z.x0 + z.x1) / 2, z.y0 - font);
    }
    cx.restore();
  };

  // ======== Gerusalemme (luglio 1099): il primo Assedio storico ========
  // il campo: 40 × 28 cm, il nord in alto. La città sulla sua collina, con le mura dei Fatimidi: quattro porte e la Torre di Davide.
  // A est la valle del Cedron (rupi: non si passa), a ovest e a sud la valle di Hinnom (il pendio: si va piano).
  // Si attacca davvero solo da nord (in piano) e dal Monte Sion (a sud, tra le mura e la valle di Hinnom).
  const GE = {
    id: 'gerusalemme', lab: true, name: 'Gerusalemme', label: 'Gerusalemme, luglio 1099', after: 'roma218', year: 1099, date: 'Luglio 1099', emoji: '✝️', mode: 'medioevo', type: 'assedio',
    sz: 40, k: 'media', rounds: 30, seed: 1099,
    att: 0, def: 1,
    // le mura: un poligono disegnato a mano (in cm); il centro è la piazza del Santo Sepolcro
    siege: {
      cx: 17.8, cy: 12.8, r: 6, shape: 'poly', rot: 0, k: 4, ground: 'collina', noRaze: true,
      holdTxt: '✝️ I Crociati sono nella piazza del Santo Sepolcro: se la tengono anche alla fine del prossimo turno, Gerusalemme è presa.',
      winTxt: '✝️ I Crociati tengono la piazza del Santo Sepolcro per 2 turni di fila: Gerusalemme è presa! Vincono i Crociati.',
      poly: [[13.6, 8.6], [19.4, 8.3], [25.2, 8], [25.4, 14], [25.8, 19.4], [21.5, 20.2], [14.6, 19.6], [14, 14]],
      gates: [{ name: 'Porta di Damasco', x: 18.6, y: 8.34 }, { name: 'Porta di Erode', x: 22.6, y: 8.13 }, { name: 'Porta di Giaffa', x: 13.85, y: 12.2 }, { name: 'Porta di Sion', x: 17.6, y: 19.86 }],
      towers: [{ x: 13.6, y: 8.6, name: 'Torre di Golia' }, { x: 25.2, y: 8, name: 'Torre delle Cicogne' }, { x: 25.8, y: 19.4 }, { x: 14.6, y: 19.6 }, { x: 25.4, y: 14 }, { x: 21.5, y: 20.2 },
        { x: 13.97, y: 13.7, name: 'Torre di Davide', hp: 9000 }]
    },
    kidron: [[26.6, 5.2], [27.1, 9], [27.3, 14], [27.1, 19], [26.6, 23], [26.9, 28]],                                   // la valle del Cedron (le rupi)
    hinnom: [[11.4, 9.2], [11.9, 13], [12.2, 17], [13.2, 21.2], [16, 22.8], [21, 23.2], [24.8, 22.9], [26.6, 23]],     // la valle di Hinnom (il pendio)
    temple: { x0: 22, x1: 24.9, y0: 10.4, y1: 15.6 },   // la Spianata del Tempio (solo disegnata)
    labels: [{ name: 'Valle del Cedron', x: 28.6, y: 12, v: 1 }, { name: 'Monte degli Ulivi', x: 32, y: 6.5 }, { name: 'Valle di Hinnom', x: 12.1, y: 17.6, v: 1 },
      { name: 'Monte Sion', x: 17.4, y: 22.2 }, { name: 'Campo di Goffredo', x: 9.4, y: 2 }, { name: 'Campo di Raimondo', x: 9.4, y: 26.6 }],
    sides: [{ name: 'Crociati', flag: '✝️', desc: 'Goffredo di Buglione a nord, Raimondo di Tolosa a sud: 59 truppe. Dal giro 10 arrivano le due torri d’assedio. Bisogna prendere la piazza del Santo Sepolcro.' },
      { name: 'Fatimidi', flag: '🌙', desc: 'Il governatore Iftikhar: 30 truppe dietro le mura, i Balestrieri sulle torri. Bisogna resistere fino al giro 30, quando arriva l’esercito egiziano.' }],
    armies: [
      // i Crociati: a nord Goffredo (con i due Roberti e Tancredi), a sud Raimondo di Tolosa
      [{ t: 'F', n: 10, pts: block(14.8, 2.1, 10, 1, 1, 1) },
        { t: 'S', n: 20, pts: block(14.8, .6, 10, 2, 1, .75) },
        { t: 'K', n: 4, pts: [[12.8, .8], [12.8, 2], [26, .8], [26, 2]] },
        { t: 'P', n: 1, pts: [[11, 1.2]] }, { t: 'Q', n: 1, pts: [[28, 1.2]] }, { t: 'O', n: 1, pts: [[24.9, 2.1]] },
        { t: 'F', n: 6, pts: block(14.4, 26, 6, 1, 1, 1) },
        { t: 'S', n: 12, pts: block(14.4, 26.75, 6, 2, 1, .7) },
        { t: 'K', n: 2, pts: [[12.6, 26.8], [21.2, 26.8]] },
        { t: 'P', n: 1, pts: [[23.2, 27]] }, { t: 'O', n: 1, pts: [[20.4, 26.1]] }],
      // i Fatimidi: 6 Balestrieri sulle torri (la Torre di Davide, gli angoli, le porte di nord), gli altri dietro le mura
      [{ t: 'F', n: 6, tw: [[13.97, 13.7], [13.6, 8.6], [25.2, 8], [18.6, 8.34], [22.6, 8.13], [17.6, 19.86]] },
        { t: 'F', n: 6, pts: [[16, 9.5], [20.6, 9.3], [24.2, 9.3], [15.1, 15.8], [20.2, 18.9], [24.4, 17]] },
        { t: 'S', n: 6, pts: block(16.4, 10.1, 6, 1, 1.25, 1) },
        { t: 'S', n: 6, pts: block(15.8, 18.4, 6, 1, 1.2, 1) },
        { t: 'K', n: 4, pts: block(18.6, 13.2, 2, 2, 1, 1) },
        { t: 'P', n: 2, pts: [[20.2, 11.4], [18.4, 16.6]] }]
    ],
    towersRound: 10, towerHp: 6000,   // il giro in cui arrivano le torri d'assedio (il legno da Samaria)
    camps: [{ x: 19.5, y: 3.6 }, { x: 18, y: 24.9 }],   // dove arrivano: al campo di Goffredo (nord) e a quello di Raimondo (sud)
    winDef: '⌛ È arrivato l’esercito egiziano: Gerusalemme ha resistito. Vincono i Fatimidi!',
    intro: 'Luglio 1099. Dopo tre anni di cammino dall’Europa, quello che resta dei <b>Crociati</b> arriva davanti a <b>Gerusalemme</b>: sono stanchi, hanno sete, e il caldo è terribile. La città è sulla sua collina, con mura alte e la <b>Torre di Davide</b>; la tiene il governatore <b>Iftikhar</b> per i <b>Fatimidi</b> d’Egitto, che hanno avvelenato i pozzi intorno. A nord si accampa <b>Goffredo di Buglione</b>, a sud, sul Monte Sion, <b>Raimondo di Tolosa</b>. Il legno per le torri d’assedio arriva da lontano. E dall’Egitto sta arrivando un esercito per liberare la città.',
    rulesText: 'I Crociati vincono se tengono la <b>piazza del Santo Sepolcro</b> (una loro truppa entro 2 cm dal centro della città, nessun Fatimide entro 2 cm) alla fine di 2 loro turni di fila. Distruggere la città non basta. I Fatimidi vincono se resistono fino al giro 30 (arriva l’esercito egiziano) o se eliminano i Crociati. Valgono le regole dell’Assedio: la città è sulla collina, le torri, le scale. A est la <b>valle del Cedron</b> ha le rupi: non si passa. A ovest e a sud la <b>valle di Hinnom</b> è un pendio: si va piano. La <b>Torre di Davide</b>, accanto alla Porta di Giaffa, ha il doppio della vita delle altre torri. <b>🪵 Le torri d’assedio</b>: all’inizio del giro 10 arrivano due Torri d’assedio, una al campo di Goffredo (nord) e una al campo di Raimondo (sud). Sono grandi e coperte di pelli: hanno il doppio della vita (6.000). <b>🔥 Il fuoco greco</b>: quando un Trabucco fatimide colpisce una Torre d’assedio, la torre brucia e per 1 giro non si muove. Le pelli bagnate nell’aceto spengono il fuoco: il giro dopo, la torre non riprende fuoco.',
    real: 'Nella storia vera il primo assalto (13 giugno), con poche scale, fallì. I Crociati aspettarono il legno, arrivato con le navi genovesi a Giaffa, e costruirono due grandi torri d’assedio. L’8 luglio fecero una processione a piedi nudi intorno alle mura. Nella notte del 13 luglio spostarono la torre di Goffredo verso un tratto di mura meno difeso, a nord-est. I Fatimidi lanciavano il fuoco greco, ma le torri erano coperte di pelli bagnate nell’aceto. Il 15 luglio la torre di Goffredo toccò le mura: i primi Crociati scesero in città e aprirono le porte. Raimondo, a sud, entrò poco dopo; Iftikhar si arrese nella Torre di Davide. Fu un massacro terribile. Poche settimane dopo, ad Ascalona, i Crociati sconfissero l’esercito egiziano.'
  };
  GE.biome = function (map, x, y) {
    const nz = map.n.nz, S = GE.siege;
    if (DM.siegeInside(S, x, y, 0)) return 'M';   // la città sulla collina (dentro le mura ci sono le strade: si va come in pianura)
    const dw = Math.hypot(x - S.cx, y - S.cy) - DM.siegeRho(S, Math.atan2(y - S.cy, x - S.cx));   // quanto fuori dalle mura
    const kx = lerp(GE.kidron.map(p => [p[1], p[0]]), y);
    if (y > GE.kidron[0][1] - .4 && Math.abs(x - kx) < .62 + (nz(x + 17, y + 9, .9) - .5) * .3) return 'A';   // le rupi del Cedron
    if (x > kx && x < 34.5 + (nz(x + 5, y + 41, .4) - .5) * 3 && y > 3) return nz(x + 71, y + 13, .7) > .62 ? 'G' : 'M';   // il Monte degli Ulivi (con gli ulivi)
    if (polyD(GE.hinnom, x, y) < .95 + (nz(x + 29, y + 3, .8) - .5) * .4) return 'M';   // la valle di Hinnom
    if (x > 21.2 && y > 19 && x < kx && y < 23) return 'M';   // il pendio verso il Cedron (sotto la Spianata)
    if (dw > 5 && (y < .2 || y > 4) && (y < 24.5 || x < 11 || x > 24) && nz(x + 91, y + 57, .5) > .76) return 'G';   // qualche boschetto lontano dalle mura e dai campi (vicino li hanno tagliati)
    return 'P';
  };
  GE.zones = o => o === 0 ? [{ x0: 12.5, x1: 26.5, y0: .3, y1: 3.2 }, { x0: 13.2, x1: 23, y0: 25, y1: 27.8 }] : [{ x0: 14.5, x1: 25, y0: 9, y1: 19 }];
  // 🪵 le torri d'assedio: all'inizio del giro 10 (tocca ai Crociati) arrivano ai due campi. Se i Crociati sono un bot, ci salgono subito i Fanti più vicini
  GE.onTurn = function (G) {
    if (G.p !== GE.att || G.round < GE.towersRound || G.bat.wt) return '';
    G.bat.wt = true;
    const k = DM.SIEGE_WT.k;
    let n = 0;
    GE.camps.forEach(c => {
      for (let r = 0; r < 4; r += .35) {
        const a = [0, 1.6, 3.1, 4.7].find(a => !DM.battleCrowd(G, k, GE.att, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, null) && DM.baseSpeed(G, k, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, GE.att) > 0);
        if (a === undefined) continue;
        const u = DM.addUnit(G, k, GE.att, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
        if (u) { u.home = [u.x, u.y]; u.hp = u.mx = GE.towerHp; n++; }   // le torri grandi, coperte di pelli: il doppio della vita
        break;
      }
    });
    if (DM.isBot(G, GE.att)) DM.siegeBotLoad(G, GE.att);
    return ' 🪵 È arrivato il legno: ' + (n === 1 ? 'una Torre d’assedio è pronta' : n + ' Torri d’assedio sono pronte') + ', al campo di Goffredo e al campo di Raimondo. Ognuna porta ' + DM.SIEGE_WT.seats + ' truppe a piedi fino alle mura.';
  };
  // 🔥 il fuoco greco: la Torre d'assedio colpita da un Trabucco fatimide brucia e per 1 giro non si muove
  const burning = (G, u) => !!u.fire && G.round <= u.fire;
  GE.onHit = function (G, u, hurt) {
    if (u.o !== GE.def || u.t !== 'P') return '';
    const W = hurt.filter(v => v.t === DM.SIEGE_WT.k && v.hp > 0 && (!v.fire || G.round > v.fire));   // il giro dopo il fuoco le pelli sono ancora bagnate: non riprende fuoco
    W.forEach(v => { v.fire = G.round + 1; });
    return W.length ? ' 🔥 Il fuoco greco: la Torre d’assedio brucia e per 1 giro non si muove (le pelli bagnate nell’aceto spengono il fuoco).' : '';
  };
  GE.noMove = (G, u) => burning(G, u) ? '🔥 La Torre d’assedio brucia: si muove di nuovo dal giro ' + (u.fire + 1) + '.' : '';
  GE.badge = (G, u) => burning(G, u) ? '🔥' : '';
  GE.chip = (G, u) => burning(G, u) ? '🔥 brucia: ferma fino al giro ' + u.fire : '';
  GE.status = G => G.round < GE.towersRound ? '🪵 torri d’assedio dal giro ' + GE.towersRound : '';
  // i bot: i Crociati aspettano le torri d'assedio ai loro campi (combattono chi arriva vicino); poi all'assalto come in ogni Assedio.
  // I Fatimidi: chi tira da lontano va sulle torri (come in ogni Assedio), gli altri restano al loro posto finché i Crociati non sono vicini
  GE.botGoal = function (G, u, E) {
    if (u.carried || u.t === DM.SIEGE_WT.k) return null;
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), st = DM.stat(G, u), fp = e => (DM.footprint(u.t) + DM.footprint(e.t)) / 2;
    const e = E.filter(v => v.t && !v.k).sort((a, b) => d(a, u) - d(b, u))[0];
    const close = !!e && d(u, e) <= st[1] + fp(e) + DM.baseSpeed(G, u.t, u.x, u.y, u.o) * 2;
    const home = () => { if (!u.home) return null; const h = { x: u.home[0], y: u.home[1] }; return d(u, h) > 1.2 ? { p: h, keep: .3, score: 18 } : { hold: true }; };
    if (u.o === GE.att) {
      if (G.round < GE.towersRound) return close ? null : home();
      // poi: le macchine fanno come in ogni Assedio; gli altri aspettano al campo finché una torre d'assedio non è a meno di 2,5 cm dalle mura
      const t = DM.TROOPS[u.t], S = G.bat.siege, out = v => Math.hypot(v.x - S.cx, v.y - S.cy) - DM.siegeRho(S, Math.atan2(v.y - S.cy, v.x - S.cx));
      if (t.siege && !t.siegeOnly) return null;
      const W = G.units.filter(v => v.o === u.o && v.t === DM.SIEGE_WT.k);
      if (!W.length || W.some(v => out(v) < 2.5) || out(u) < 2.5) return null;   // (senza più torri: all'assalto lo stesso)
      return e && d(u, e) <= st[1] + fp(e) ? null : home();
    }
    if (u.tw || close) return null;
    const t = DM.TROOPS[u.t];
    return DM.siegeFoot(u.t) && !t.melee && t.dmg > 0 ? null : home();
  };
  // il disegno: la Spianata del Tempio, i nomi (porte, torri, valli, campi)
  GE.draw = function (G, cx, px) {
    const S = GE.siege, T0 = GE.temple, font = Math.max(.42, 11 * px);
    cx.save();
    cx.fillStyle = 'rgba(225,205,160,.55)'; cx.fillRect(T0.x0, T0.y0, T0.x1 - T0.x0, T0.y1 - T0.y0);
    cx.font = 'bold ' + font + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = font * .25; cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.fillStyle = '#3b2a1a';
    const say = (t, x, y) => { cx.strokeText(t, x, y); cx.fillText(t, x, y); };
    say('Spianata del Tempio', (T0.x0 + T0.x1) / 2, (T0.y0 + T0.y1) / 2);
    say('Santo Sepolcro', S.cx, S.cy - 1.1);
    (G.walls || []).filter(w => w.name && w.hp > 0).forEach(w => {   // le porte e le torri coi nomi: il nome fuori dalle mura
      const a = Math.atan2(w.y - S.cy, w.x - S.cx), d = 1.2 + Math.abs(Math.cos(a)) * w.name.length * font * .25;
      say(w.name, w.x + Math.cos(a) * d, w.y + Math.sin(a) * 1.5);
    });
    cx.font = 'italic bold ' + font + 'px serif';
    GE.labels.forEach(l => {
      if (!l.v) return say(l.name, l.x, l.y);
      cx.save(); cx.translate(l.x, l.y); cx.rotate(-Math.PI / 2); say(l.name, 0, 0); cx.restore();
    });
    cx.restore();
  };

  // ======== Costantinopoli (29 maggio 1453): il secondo Assedio storico ========
  // il campo: 40 × 28 cm, il nord in alto. La città è un triangolo che si stringe verso est (la punta dell'Acropoli):
  // a nord il Corno d'Oro (chiuso dalla catena), a sud il mare di Marmara, a est il Bosforo. Da terra si attacca solo da ovest,
  // dove ci sono le mura di Teodosio: il fossato, il muro esterno, il corridoio, il muro interno. La piazza è Santa Sofia.
  // Le truppe del Medioevo, più l'Arciere (dall'Antichità), il Cannone e la Grande Bombarda (dalla Polvere da sparo).
  const CO = {
    id: 'costantinopoli', lab: true, name: 'Costantinopoli', label: 'Costantinopoli, maggio 1453', after: 'francia1429', year: 1453, date: 'Maggio 1453', emoji: '🌙', mode: 'medioevo', type: 'assedio',
    sz: 40, k: 'media', rounds: 40, seed: 1453,
    att: 0, def: 1,
    borrowed: 'Arcieri (dall’Antichità), Cannoni e la Grande Bombarda (dalla Polvere da sparo)',
    siege: {
      cx: 31.4, cy: 11.8, r: 8, shape: 'poly', rot: 0, k: 4, ground: 'pianura', noRaze: true, wallHp: 7500, towerHp: 9000, guns: true,   // il muro interno di Teodosio: alto e spesso (più vita del solito)
      holdTxt: '🌙 Gli Ottomani sono nella piazza di Santa Sofia: se la tengono anche alla fine del prossimo turno, Costantinopoli è presa.',
      winTxt: '🌙 Gli Ottomani tengono la piazza di Santa Sofia per 2 turni di fila: Costantinopoli è presa! Vincono gli Ottomani.',
      // il muro interno (e le mura sul mare): il poligono della città
      poly: [[16.4, 4.6], [22, 3.8], [28, 4.6], [33, 6.6], [37.6, 11], [35.8, 15.2], [30.5, 20.2], [24, 23.2], [19, 24.4], [16.5, 24.6], [16.2, 18], [16.5, 11]],
      gates: [{ name: 'Kerkoporta', x: 16.45, y: 7.2, hp: 800 }, { name: 'Porta di Adrianopoli', x: 16.49, y: 10.2 }, { name: 'Porta di San Romano', x: 16.35, y: 14.5 }, { name: 'Porta d’Oro', x: 16.38, y: 22 }],
      towers: [{ x: 16.4, y: 4.6 }, { x: 16.27, y: 17.6 }, { x: 16.5, y: 24.6, name: 'Torre di Marmo' },
        { x: 22, y: 3.8 }, { x: 28, y: 4.6 }, { x: 33, y: 6.6 }, { x: 37.6, y: 11 }, { x: 30.5, y: 20.2 }, { x: 24, y: 23.2 }],
      // il muro esterno: più basso (meno vita), con le sue porte davanti a quelle del muro interno; chiude il corridoio dal Corno d'Oro al mare
      outer: [{ pts: [[16.4, 4.6], [15.3, 4.8], [15.4, 11], [15.1, 18], [15.3, 24.8], [16.5, 24.6]], hp: 2000, towerHp: 3000,
        gates: [{ x: 15.38, y: 7.2, hp: 1000 }, { x: 15.39, y: 10.2 }, { x: 15.27, y: 14.5 }, { x: 15.2, y: 22 }],
        towers: [{ x: 15.18, y: 18 }] }]
    },
    moat: { x0: 14.2, x1: 14.9 },   // il fossato, davanti al muro esterno
    labels: [{ name: 'Corno d’Oro', x: 26, y: 2.3 }, { name: 'Galata', x: 28, y: .6 }, { name: 'Mar di Marmara', x: 26, y: 25.8 }, { name: 'Bosforo', x: 39.3, y: 19, v: 1 },
      { name: 'Palazzo delle Blacherne', x: 19.4, y: 5.6 }, { name: 'Mura di Teodosio', x: 15.4, y: 3.2 }, { name: 'Tenda del Sultano', x: 2.6, y: 14.6 }],
    chain: [[35, 6.4], [35.6, 1.3]],   // la catena del Corno d'Oro (solo disegnata)
    sides: [{ name: 'Ottomani', flag: '🌙', desc: 'Il sultano Maometto II: 63 truppe, i Giannizzeri, 6 Cannoni e la Grande Bombarda di Orban. Al giro 12 le navi trascinate sui colli portano altri 6 Arcieri nel Corno d’Oro. Bisogna prendere Santa Sofia.' },
      { name: 'Bizantini', flag: '✝️', desc: 'L’imperatore Costantino XI e i Genovesi di Giustiniani: 25 truppe dietro le tre file delle mura di Teodosio. Bisogna resistere fino al giro 40.' }],
    armies: [
      // gli Ottomani: davanti le batterie dei Cannoni e la Grande Bombarda (appena fuori tiro dalle torri), dietro i Fanti (gli azap),
      // poi gli Arcieri (anche i Giannizzeri), in fondo i Cavalieri (i sipahi)
      [{ t: 'S', n: 28, pts: block(8.4, 4.6, 2, 14, .7, 1.25) },
        { t: 'Y', n: 20, pts: block(6.9, 5.2, 2, 10, .7, 1.7) },
        { t: 'K', n: 8, pts: block(4.9, 6.5, 2, 4, .9, 4) },
        { t: 'B', n: 6, pts: [[10.3, 6.5], [10.3, 9.8], [10.3, 12.6], [10.3, 17], [10.3, 19.8], [10.3, 22.6]] },
        { t: 'G', n: 1, pts: [[9.5, 14.8]] }],
      // i Bizantini: i 6 Balestrieri genovesi di Giustiniani sulle torri (sopra tutto vicino a San Romano), gli altri 4 in città, i Fanti nel corridoio tra i due muri,
      // Giustiniani (un Cavaliere) dietro la Porta di San Romano, 2 Cavalieri e 2 Cannoni in città
      [{ t: 'F', n: 6, gen: true, tw: [[16.35, 13.5], [16.35, 15.5], [16.27, 17.6], [16.49, 9.2], [16.49, 11.2], [16.38, 21]] },
        { t: 'F', n: 4, pts: [[17.2, 6.4], [17.3, 9], [17.1, 17.6], [17.2, 21]] },
        { t: 'S', n: 10, pts: [[15.85, 6.4], [15.85, 8.4], [15.9, 10.2], [15.9, 12], [15.8, 13.6], [15.8, 15.4], [15.7, 17.2], [15.7, 19.2], [15.75, 21], [15.8, 23]] },
        { t: 'K', n: 1, pts: [[17.6, 14.5]], gius: true },
        { t: 'K', n: 2, pts: [[18.2, 10.2], [18.2, 20.4]] },
        { t: 'B', n: 2, pts: [[18.4, 12.8], [18.4, 16.8]] }]
    ],
    winDef: '⌛ Costantinopoli ha resistito fino all’arrivo della flotta veneziana. Vincono i Bizantini!',
    intro: 'Aprile 1453. Il giovane sultano <b>Maometto II</b> arriva sotto <b>Costantinopoli</b> con un esercito enorme. La città, ultima capitale dell’Impero romano d’oriente, ha le mura più famose del mondo, le <b>mura di Teodosio</b>: un fossato e due muri, uno dietro l’altro. Dentro l’imperatore <b>Costantino XI</b> ha pochi soldati, aiutati dai Genovesi di <b>Giovanni Giustiniani</b>. Ma il sultano ha una cosa nuova: i <b>cannoni</b>, e una bombarda gigante costruita dall’ungherese Orban. E una catena chiude il porto del Corno d’Oro… per ora.',
    rulesText: 'Gli Ottomani vincono se tengono la <b>piazza di Santa Sofia</b> (una loro truppa entro 2 cm dal centro della città, nessun Bizantino entro 2 cm) alla fine di 2 loro turni di fila. Distruggere la città non basta. I Bizantini vincono se resistono fino al giro 40 (arriva la flotta veneziana) o se eliminano gli Ottomani. Valgono le regole dell’Assedio (le torri, le scale). <b>Le mura di Teodosio</b>: prima il fossato (si va piano, come in palude), poi il <b>muro esterno</b> (più basso: meno vita), poi un corridoio, poi il <b>muro interno</b>, alto e con tante torri. Il muro interno è più forte del solito (vita 7.500, le torri 9.000). Sul Corno d’Oro e sul mare le mura si possono attaccare solo dall’acqua. Si gioca con le truppe del Medioevo, più gli Arcieri (dall’Antichità), i Cannoni e la <b>Grande Bombarda</b> (dalla Polvere da sparo). Le regole speciali: <b>la Grande Bombarda</b> tira un giro sì e uno no (deve ricaricare); <b>le navi</b>: al giro 12 gli Ottomani sbarcano 6 Arcieri nel Corno d’Oro, sulla riva stretta sotto le mura del porto; <b>la Kerkoporta</b>: in un giro segreto tra il 15 e il 25 la porticina resta aperta, e per tutto quel giro ci passano anche gli Ottomani; <b>Giustiniani</b>: se muore il Cavaliere di Giustiniani, i suoi Genovesi (i 6 Balestrieri sulle torri) si ritirano e lasciano la battaglia.',
    real: 'Nella storia vera l’assedio durò quasi due mesi. I cannoni di Maometto aprivano brecce nelle mura ogni giorno, e ogni notte i difensori le chiudevano con legno, terra e botti. Il 22 aprile gli Ottomani trascinarono le loro navi su per i colli dietro Galata, fino dentro il Corno d’Oro, oltre la catena. All’alba del 29 maggio venne l’assalto finale: Giustiniani fu ferito e i suoi Genovesi si ritirarono; intanto alcuni Ottomani entrarono da una porticina rimasta aperta, la <b>Kerkoporta</b>. Costantino XI morì combattendo. Maometto II entrò in Santa Sofia, e da allora la città è la capitale degli Ottomani: oggi si chiama Istanbul.'
  };
  const coPoly = CO.siege.poly.concat([CO.siege.poly[0]]);
  CO.biome = function (map, x, y) {
    const nz = map.n.nz, S = CO.siege;
    if (DM.siegeInside(S, x, y, 0)) return 'P';   // la città
    // il mare: a est delle mura di terra, tutto quello che è più lontano di 1 cm dalle mura (tranne Galata, a nord del Corno d'Oro)
    if (x > 16.6 && polyD(coPoly, x, y) > 1) return y < 1.3 && x < 37.2 ? 'P' : 'S';
    if (x > 12 && x <= 16.6 && y < 4.5 && y > 1.3) return 'S';   // la fine del Corno d'Oro (più a est, sotto le mura del porto, una riva stretta: ci sbarcano le navi al giro 12)
    if (y > 24.85) return 'S';   // il mare di Marmara
    if (x >= CO.moat.x0 && x <= CO.moat.x1 && y > 4) return 'L';   // il fossato
    if (x > CO.moat.x0 - .8) return 'P';   // davanti alle mura: sgombro
    if (nz(x + 41, y + 17, .45) > .74 && Math.abs(x - 6.5) > 1.5) return 'G';   // qualche boschetto
    if (nz(x + 11, y + 73, .3) > .68 && x < 4.5) return 'M';   // le colline dolci (lontane dalle mura: da lassù si tirerebbe il doppio più lontano)
    return 'P';
  };
  // ---- le regole speciali di Costantinopoli ----
  CO.shipsRound = 12;
  // 🚪 la Kerkoporta: il giro (segreto) in cui resta aperta, tra il 15 e il 25, viene dal numero della mappa
  CO.setup = G => { G.bat.kerk = 15 + Math.floor(G.map.n.h(77, 5) * 11) % 11; };
  const kerkGates = G => { const k = (G.walls || []).find(w => w.name === 'Kerkoporta'); return k ? (G.walls || []).filter(w => w.gate && Math.abs(w.y - k.y) < .6 && w.x < k.x + .1) : []; };
  // ⛵ le navi trascinate sui colli: al giro 12 sbarcano nel Corno d'Oro, sotto le mura del porto
  const northEdge = x => lerp([[16.4, 4.6], [22, 3.8], [28, 4.6], [33, 6.6]], x);
  CO.onTurn = function (G) {
    if (G.p !== CO.att) return '';
    let m = '';
    if (G.round >= CO.shipsRound && !G.bat.ships) {
      G.bat.ships = true;
      const want = ['Y', 'Y', 'Y', 'Y', 'Y', 'Y'];
      let n = 0;
      for (let x = 19; x <= 27.5 && n < want.length; x += .55) {
        const y = northEdge(x) - .62, t = want[n];
        if (!(DM.baseSpeed(G, t, x, y, CO.att) > 0) || DM.battleCrowd(G, t, CO.att, x, y, null) || (G.walls || []).some(w => DM.segD(x, y, w) < .42)) continue;
        const u = DM.addUnit(G, t, CO.att, x, y); if (u) { u.ship = true; n++; }
      }
      m += ' ⛵ Le navi trascinate sui colli: gli Ottomani hanno portato le loro navi oltre la catena, dentro il Corno d’Oro! Sotto le mura del porto sbarcano ' + n + ' Arcieri.';
    }
    if (G.round === G.bat.kerk && !G.bat.kerkOpen) {
      G.bat.kerkOpen = true;
      kerkGates(G).forEach(w => { w.openR = G.round; });
      m += ' 🚪 La <b>Kerkoporta</b> è rimasta aperta! Per tutto questo giro ci passano anche gli Ottomani (la porticina del muro interno e la porta del muro esterno davanti).';
    }
    return m;
  };
  // 🛡️ Giustiniani: se muore, i suoi Genovesi lo portano alle navi e lasciano la battaglia
  CO.check = function (G) {
    if (G.phase !== 'play' || G.bat.giusGone || G.units.some(u => u.gius && u.hp > 0)) return '';
    G.bat.giusGone = true;
    const n = G.units.filter(u => u.gen).length;
    G.units = G.units.filter(u => !u.gen);
    return ' 🛡️ <b>Giustiniani</b> è caduto! ' + (n ? 'I suoi Genovesi (' + n + ' Balestrieri) lo portano alle navi e lasciano la battaglia: la Porta di San Romano resta scoperta.' : 'I suoi Genovesi non ci sono più.');
  };
  // 💣 la Grande Bombarda: spara un giro sì e uno no (ci vuole tanto a ricaricarla)
  const loading = (G, u) => u.t === 'G' && u.reload !== undefined && G.round <= u.reload;
  CO.noShoot = (G, u) => loading(G, u) ? '⏳ La Grande Bombarda sta ricaricando: spara di nuovo al giro ' + (u.reload + 1) + '.' : '';
  CO.afterShot = (G, u) => { if (u.t === 'G') u.reload = G.round + 1; };
  CO.badge = (G, u) => loading(G, u) ? '⏳' : u.gius ? '🛡️' : '';
  CO.chip = (G, u) => loading(G, u) ? '⏳ ricarica: spara di nuovo al giro ' + (u.reload + 1) : u.gius ? '🛡️ Giustiniani' : u.gen ? 'Genovese di Giustiniani' : '';
  CO.status = G => [G.round < CO.shipsRound ? '⛵ navi dal giro ' + CO.shipsRound : '', (G.walls || []).some(w => w.openR === G.round) ? '🚪 Kerkoporta aperta' : '', G.bat.giusGone ? '' : '🛡️ Giustiniani'].filter(Boolean).join(' · ');
  // i bot. Gli Ottomani: chi è vicino alla Kerkoporta aperta ci corre dentro; il resto come in ogni Assedio.
  // I Bizantini: chi tira da lontano va sulle torri (come in ogni Assedio); gli altri al loro posto finché gli Ottomani non sono vicini
  // un varco nel muro interno di terra: un pezzo che c'era all'inizio e non c'è più
  const coInner = G => (G.walls || []).filter(w => !w.outer && w.o === CO.def && w.x < 17 && w.y > 4 && w.y < 25.2).map(w => w.id);
  const coGap = G => { if (!G.bat.inner0) G.bat.inner0 = coInner(G); const now = new Set(coInner(G)); return G.bat.inner0.some(id => !now.has(id)); };
  CO.botGoal = function (G, u, E) {
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), st = DM.stat(G, u), fp = e => (DM.footprint(u.t) + DM.footprint(e.t)) / 2;
    if (u.o === CO.att) {
      const k = kerkGates(G).find(w => w.openR === G.round && !w.outer);
      if (k && DM.TROOPS[u.t].melee && d(u, k) < 9) return { p: { x: k.x + 1.2, y: k.y }, keep: .3, score: 28 };
      const t = DM.TROOPS[u.t];
      if (t.siege || u.ship || !u.home || DM.siegeInside(CO.siege, u.x, u.y, 0)) return null;
      // i Fanti, i Cavalieri e gli Arcieri aspettano all'accampamento, fuori tiro dalle torri (da lassù i Balestrieri tirano il doppio più lontano),
      // finché i cannoni non hanno aperto un varco anche nel muro interno (o finché la Kerkoporta non è aperta)
      if (!coGap(G) && !k) { const h = { x: u.home[0], y: u.home[1] }; return u.x > h.x + .6 ? { p: h, keep: .3, score: 19 } : { hold: true }; }
      return null;
    }
    const e = E.filter(v => v.t && !v.k).sort((a, b) => d(a, u) - d(b, u))[0];
    const close = !!e && d(u, e) <= st[1] + fp(e) + DM.baseSpeed(G, u.t, u.x, u.y, u.o) * 2;
    if (u.tw || close) return null;
    const t = DM.TROOPS[u.t];
    if (DM.siegeFoot(u.t) && !t.melee && t.dmg > 0) return null;
    if (!u.home) return null;
    const h = { x: u.home[0], y: u.home[1] };
    return d(u, h) > 1.2 ? { p: h, keep: .3, score: 18 } : { hold: true };
  };
  CO.zones = o => o === 0 ? [{ x0: 3, x1: 11, y0: 4.5, y1: 24 }] : [{ x0: 15.4, x1: 30, y0: 5, y1: 23 }];
  CO.draw = function (G, cx, px) {
    const S = CO.siege, font = Math.max(.42, 11 * px);
    cx.save();
    cx.strokeStyle = 'rgba(70,70,70,.85)'; cx.lineWidth = Math.max(.08, 2.5 * px); cx.setLineDash([.18, .12]);   // la catena
    cx.beginPath(); cx.moveTo(CO.chain[0][0], CO.chain[0][1]); cx.lineTo(CO.chain[1][0], CO.chain[1][1]); cx.stroke(); cx.setLineDash([]);
    cx.font = 'bold ' + font + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = font * .25; cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.fillStyle = '#3b2a1a';
    const say = (t, x, y) => { cx.strokeText(t, x, y); cx.fillText(t, x, y); };
    say('Santa Sofia', S.cx, S.cy - 1.1);
    (G.walls || []).filter(w => w.openR === G.round).forEach(w => { cx.fillStyle = '#c62828'; say('🚪 aperta!', w.x - 1.6, w.y - .9); cx.fillStyle = '#3b2a1a'; });
    if (G.bat && G.bat.ships) [[21, 2.4], [24.4, 2.2], [27.6, 2.6]].forEach(([x, y]) => {   // le navi nel Corno d'Oro
      cx.fillStyle = '#6d4c2f'; cx.beginPath(); cx.moveTo(x - .7, y); cx.lineTo(x + .7, y); cx.lineTo(x + .45, y + .35); cx.lineTo(x - .45, y + .35); cx.closePath(); cx.fill();
      cx.fillStyle = '#c62828'; cx.beginPath(); cx.moveTo(x, y - .05); cx.lineTo(x, y - .8); cx.lineTo(x + .45, y - .1); cx.closePath(); cx.fill();
    });
    cx.fillStyle = '#3b2a1a';
    (G.walls || []).filter(w => w.name && w.hp > 0).forEach(w => { const r = w.x < 17 ? -1 : 1; say(w.name, w.x + r * (1.3 + w.name.length * font * .25), w.y); });
    cx.font = 'italic bold ' + font + 'px serif';
    CO.labels.forEach(l => {
      if (!l.v) return say(l.name, l.x, l.y);
      cx.save(); cx.translate(l.x, l.y); cx.rotate(-Math.PI / 2); say(l.name, 0, 0); cx.restore();
    });
    cx.restore();
  };

  // ======== Vienna (luglio–settembre 1683): il terzo Assedio storico ========
  // il campo: 40 × 28 cm, il nord in alto. La città è una stella di 8 bastioni (la fortezza «alla moderna» della Polvere da sparo),
  // col fossato asciutto tutto intorno e il rivellino davanti alla Porta del Castello. A nord il Danubio, a nord-ovest il Kahlenberg
  // e il bosco di Vienna (di lì arriva Sobieski), a sud-ovest l'accampamento ottomano. La piazza è Santo Stefano.
  const viStar = (() => {   // i bastioni: per ognuno la spalla sinistra, la punta, la spalla destra
    const cx = 24, cy = 12.5, P = [], T = [], d2r = Math.PI / 180;
    for (let k = 0; k < 8; k++) {
      const a = 22.5 + 45 * k, at = (b, R) => [Math.round((cx + Math.cos(b * d2r) * R) * 100) / 100, Math.round((cy + Math.sin(b * d2r) * R) * 100) / 100];
      P.push(at(a - 10, 4.9), at(a, 6.3), at(a + 10, 4.9));
      T.push({ a, tip: at(a, 6.3), l: at(a - 10, 4.9), r: at(a + 10, 4.9) });
    }
    return { P, T };
  })();
  const viB = a => viStar.T.find(b => b.a === a);   // il bastione all'angolo a (in gradi, 0 = est, 90 = sud)
  const viPt = (p, extra) => Object.assign({ x: p[0], y: p[1] }, extra || {});
  const VI = {
    id: 'vienna', lab: true, name: 'Vienna', label: 'Vienna, settembre 1683', after: 'francia1429', year: 1683, date: 'Luglio – settembre 1683', emoji: '🦅', mode: 'polvere', type: 'assedio',
    sz: 40, k: 'media', rounds: 40, seed: 1683,
    att: 0, def: 1,
    siege: {
      cx: 24, cy: 12.5, r: 6, shape: 'poly', rot: 0, k: 4, ground: 'pianura', noRaze: true, guns: true,
      holdTxt: '🌙 Gli Ottomani sono nella piazza di Santo Stefano: se la tengono anche alla fine del prossimo turno, Vienna è presa.',
      winTxt: '🌙 Gli Ottomani tengono la piazza di Santo Stefano per 2 turni di fila: Vienna è presa! Vincono gli Ottomani.',
      poly: viStar.P,
      // le porte, sulle cortine tra un bastione e l'altro
      gates: [{ name: 'Porta del Castello', x: 19.25, y: 12.5 }, { name: 'Porta degli Scozzesi', x: 20.64, y: 9.14 }, { name: 'Porta di Carinzia', x: 24, y: 17.25 },
        { name: 'Porta di Stuben', x: 28.75, y: 12.5 }, { name: 'Torre Rossa', x: 24, y: 7.75 }],
      // le torri: la punta di ogni bastione; sul lato dell'attacco anche le spalle
      towers: viStar.T.map(b => viPt(b.tip, b.a === 157.5 ? { name: 'Bastione del Castello' } : b.a === 202.5 ? { name: 'Bastione Löwel' } : b.a === 247.5 ? { name: 'Bastione Mölker' } : {}))
        .concat([viB(157.5).l, viB(157.5).r, viB(202.5).l, viB(202.5).r, viB(112.5).r, viB(247.5).l].map(p => viPt(p))),
      // il rivellino: un piccolo forte a punta davanti alla Porta del Castello, tra i due bastioni dell'attacco
      outer: [{ pts: [[17.75, 11.1], [16.1, 12.5], [17.75, 13.9]], hp: 3000, towerHp: 4500, towers: [{ x: 16.3, y: 12.5 }] }]
    },
    danube: [[0, .9], [10, 1.3], [16, 2.6], [20, 4.1], [24, 4.8], [29, 5.1], [33, 6.6], [37, 9.4], [40, 12.4]],   // la riva sud del Danubio (il canale)
    labels: [{ name: 'Danubio', x: 33, y: 3.2 }, { name: 'Kahlenberg', x: 3.6, y: 3.4 }, { name: 'Bosco di Vienna', x: 4.6, y: 5.6 },
      { name: 'Hofburg', x: 21.3, y: 14.4 }, { name: 'Accampamento ottomano', x: 7, y: 25.4 }, { name: 'Tenda di Kara Mustafa', x: 4.2, y: 22.6 }],
    tent: { x: 4.2, y: 23.6 },
    hills: [[11, 8.9, 1.1], [11, 16.1, 1.1], [15.5, 22.8, 1.1], [10.9, 12.5, .9]],   // le colline dove gli Ottomani mettono le batterie (da lassù i Cannoni tirano il doppio più lontano)
    sides: [{ name: 'Ottomani', flag: '🌙', desc: 'Il gran visir Kara Mustafa: 58 truppe, i Giannizzeri, 4 Cannoni e 6 Petardieri (i minatori). Bisogna prendere Santo Stefano prima che arrivi Sobieski.' },
      { name: 'Viennesi', flag: '🦅', desc: 'Il conte Starhemberg: 25 truppe sui bastioni e in città. Al giro 28 dal Kahlenberg arriva Sobieski con gli Ussari alati. Bisogna resistere.' }],
    armies: [
      // gli Ottomani: davanti i Cannoni (appena fuori tiro dai bastioni), dietro i Moschettieri (i Giannizzeri), i Granatieri e i Petardieri, in fondo gli Ussari (i sipahi)
      [{ t: 'P', n: 4, pts: [[11, 8.9], [10.9, 12.5], [11, 16.1], [15.5, 22.8]] },
        { t: 'S', n: 30, pts: block(8.6, 6.4, 2, 15, .8, 1.15) },
        { t: 'R', n: 6, pts: block(7.4, 8.2, 1, 6, 0, 2.2) },
        { t: 'D', n: 6, pts: block(7.4, 9.3, 1, 6, 0, 2.2) },
        { t: 'K', n: 12, pts: block(5.2, 7.6, 2, 6, 1, 2.3) }],
      // i Viennesi: 2 Cannoni sulle punte dei due bastioni dell'attacco e 2 di riserva in città, i Moschettieri sulle torri del lato dell'attacco e dietro le mura,
      // i Granatieri dietro il Bastione del Castello e il Bastione Löwel, Starhemberg (un Ussaro) in mezzo
      [{ t: 'P', n: 2, tw: [viB(157.5).tip, viB(202.5).tip] },
        { t: 'P', n: 2, pts: [[21.3, 11.3], [21.3, 13.7]] },
        { t: 'S', n: 6, tw: [viB(157.5).l, viB(157.5).r, viB(202.5).l, viB(202.5).r, viB(112.5).r, viB(247.5).l] },
        { t: 'S', n: 10, pts: [[19.9, 11.4], [19.9, 13.6], [20.6, 15.7], [20.6, 9.3], [21.6, 17.2], [21.6, 7.9], [23, 16.5], [23, 8.5], [26.5, 10], [26.5, 15]] },
        { t: 'R', n: 4, pts: [[21, 12.5], [21.7, 14.7], [21.7, 10.3], [22.4, 12.5]] },
        { t: 'K', n: 1, pts: [[23.2, 12.5]] }]
    ],
    winDef: '⌛ Vienna ha resistito fino al giro 40. Vincono i Viennesi!',
    intro: 'Luglio 1683. Il gran visir <b>Kara Mustafa</b> arriva sotto <b>Vienna</b> con il più grande esercito ottomano mai visto in Europa. La città è una fortezza moderna, a forma di stella: i <b>bastioni</b> sporgono uno accanto all’altro e si coprono a vicenda. Dentro il conte <b>Starhemberg</b> ha pochi soldati e i cittadini armati. Gli Ottomani hanno pochi cannoni grandi: per aprire le mura scavano <b>gallerie</b> sotto i bastioni e le riempiono di polvere da sparo. Intanto, lontano, il re di Polonia <b>Giovanni Sobieski</b> raduna un esercito di soccorso…',
    rulesText: 'Gli Ottomani vincono se tengono la <b>piazza di Santo Stefano</b> (una loro truppa entro 2 cm dal centro della città, nessun Viennese entro 2 cm) alla fine di 2 loro turni di fila. Distruggere la città non basta. I Viennesi vincono se resistono fino al giro 40 o se eliminano gli Ottomani. Valgono le regole dell’Assedio (le torri, le scale, il petardo). <b>La fortezza a stella</b>: 8 bastioni a punta, con le torri sulle punte (e sulle spalle dal lato dell’attacco); tutto intorno il <b>fossato asciutto</b> (si va piano, come in palude); davanti alla Porta del Castello il <b>rivellino</b>, un piccolo forte a punta. Sul Danubio non si combatte. Si gioca con le truppe della Polvere da sparo. <b>Le colline</b> davanti alla città: lassù i Cannoni ottomani tirano il doppio più lontano. <b>⛏️ Le mine</b>: un Petardiere ottomano che resta fermo fuori dalle mura, entro 0,8 cm da un pezzo di muro (non una porta), scava una galleria: all’inizio di ogni turno degli Ottomani avanza (1/3, 2/3) e alla terza volta il pezzo salta in aria (chi è entro 1,2 cm prende 150 di danno). Se il Petardiere si muove la galleria è persa. <b>La contromina</b>: se una truppa viennese dentro le mura sta entro 1 cm da quel pezzo, trova la galleria e la mina non c’è più. <b>🦅 Sobieski</b>: all’inizio del giro 28 dal Kahlenberg (a nord-ovest) arrivano 12 Ussari alati, 10 Moschettieri e 2 Cannoni, guidati da chi ha i Viennesi; gli Ussari alati vicini caricano insieme, con una mossa sola. <b>La tenda di Kara Mustafa</b>: se all’inizio del turno dei Viennesi una loro truppa è entro 1 cm dalla tenda e nessun Ottomano è entro 1 cm, gli Ottomani scappano e vincono i Viennesi.',
    real: 'Nella storia vera l’assedio durò due mesi, dal 14 luglio al 12 settembre 1683. I minatori ottomani scavavano gallerie sotto il Bastione del Castello e il Bastione Löwel e le facevano saltare; i Viennesi scavavano altre gallerie per trovarle e fermarle. All’inizio di settembre le mura erano quasi aperte e in città c’era la fame. Il 12 settembre Sobieski scese dal Kahlenberg con l’esercito polacco e imperiale: la carica dei suoi <b>Ussari alati</b> fu la più grande carica di cavalleria della storia. Gli Ottomani scapparono lasciando tutto l’accampamento, e Kara Mustafa fu punito dal sultano. Fu l’ultima volta che un esercito ottomano arrivò a Vienna.'
  };
  const viPoly = VI.siege.poly.concat([VI.siege.poly[0]]);
  VI.biome = function (map, x, y) {
    const nz = map.n.nz, S = VI.siege;
    if (DM.siegeInside(S, x, y, 0)) return 'P';   // la città
    if (y < lerp(VI.danube, x)) return 'F';       // il Danubio
    const d = polyD(viPoly, x, y);
    if (d < 1.3) return 'L';                       // il fossato asciutto, tutto intorno ai bastioni
    if (d < 4.5) return 'P';                       // lo spiazzo davanti alle mura (le case dei sobborghi sono state bruciate)
    if (VI.hills.some(h => Math.hypot(x - h[0], y - h[1]) < h[2] + (nz(x + 3, y + 9, .9) - .5) * .5)) return 'M';   // le colline delle batterie ottomane
    if (x < 6.2 && y < 6.5 && nz(x + 5, y + 31, .5) > .45) return 'M';   // il Kahlenberg
    if (x < 7 && y < 7 && nz(x + 41, y + 17, .45) > .45) return 'G';  // il bosco di Vienna (dietro il Kahlenberg)
    if (nz(x + 23, y + 7, .45) > .8 && (x > 30 || y > 21)) return 'G';   // qualche boschetto, lontano dalle trincee
    return 'P';
  };
  VI.zones = o => o === 0 ? [{ x0: 2.5, x1: 11, y0: 5.5, y1: 26 }] : [{ x0: 17, x1: 31, y0: 6, y1: 19 }];
  VI.draw = function (G, cx, px) {
    const S = VI.siege, font = Math.max(.42, 11 * px);
    cx.save();
    cx.font = 'bold ' + font + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = font * .25; cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.fillStyle = '#3b2a1a';
    const say = (t, x, y) => { cx.strokeText(t, x, y); cx.fillText(t, x, y); };
    say('Santo Stefano', S.cx, S.cy - DM.SIEGE_PLAZA - .45);   // sopra il cerchio della piazza: in mezzo c'è sempre gente
    // la tenda di Kara Mustafa
    const t = VI.tent;
    cx.fillStyle = '#c62828'; cx.beginPath(); cx.moveTo(t.x - .55, t.y + .3); cx.lineTo(t.x, t.y - .45); cx.lineTo(t.x + .55, t.y + .3); cx.closePath(); cx.fill();
    cx.fillStyle = '#f4e3b2'; cx.beginPath(); cx.moveTo(t.x - .12, t.y + .3); cx.lineTo(t.x, t.y); cx.lineTo(t.x + .12, t.y + .3); cx.closePath(); cx.fill();
    cx.fillStyle = '#3b2a1a';
    (G.walls || []).filter(w => w.name && w.hp > 0).forEach(w => {
      const a = Math.atan2(w.y - S.cy, w.x - S.cx), d = 1.1 + Math.abs(Math.cos(a)) * w.name.length * font * .25;
      say(w.name, w.x + Math.cos(a) * d, w.y + Math.sin(a) * 1.1);
    });
    cx.font = 'italic bold ' + font + 'px serif';
    VI.labels.forEach(l => say(l.name, l.x, l.y));
    cx.restore();
  };

  // ---- le regole speciali di Vienna ----
  // ⛏️ le mine: un Petardiere ottomano fuori dalle mura, entro 0,8 cm da un pezzo di muro (non una porta), scava una galleria.
  // All'inizio di ogni turno degli Ottomani: se è ancora lì, fermo, la galleria va avanti (1/3, 2/3); alla terza volta il pezzo salta.
  // Se intanto una truppa viennese, dentro le mura, sta entro 1 cm da quel pezzo, la galleria è scoperta e non c'è più.
  VI.mine = { r: .8, find: 1, turns: 3, blast: 1.2, dmg: 150 };
  VI.sobRound = 28;
  VI.sob = [{ t: 'K', n: 12 }, { t: 'S', n: 10 }, { t: 'P', n: 2 }];
  VI.sobZone = { x0: 1, x1: 7.5, y0: 1.6, y1: 8 };
  const viWall = (G, id) => (G.walls || []).find(w => w.id === id) || null;
  const viMineWall = (G, u) => DM.siegeInside(VI.siege, u.x, u.y, 0) ? null : (G.walls || []).filter(w => w.o === VI.def && !w.gate && DM.segD(u.x, u.y, w) <= VI.mine.r + 1e-9)
    .sort((a, b) => DM.segD(u.x, u.y, a) - DM.segD(u.x, u.y, b))[0] || null;
  const viMiners = G => G.units.filter(u => u.o === VI.att && u.t === 'D' && u.hp > 0);
  const viFinder = (G, w) => G.units.find(v => v.o === VI.def && v.hp > 0 && !v.carried && !v.tw && DM.siegeInside(VI.siege, v.x, v.y, 0) && DM.segD(v.x, v.y, w) <= VI.mine.find + 1e-9);
  const viNear = (G, o, p, r) => G.units.filter(v => v.o === o && v.hp > 0 && !v.carried && Math.hypot(v.x - p.x, v.y - p.y) <= r + DM.footprint(v.t) / 2);
  VI.onTurn = function (G) {
    let m = '';
    if (G.p === VI.att) {
      // la tenda di Kara Mustafa: se una truppa viennese c'è arrivata e c'è ancora (nessun Ottomano accanto), gli Ottomani scappano
      // (si guarda all'inizio del turno dei Viennesi: vedi sotto). Qui: le mine
      viMiners(G).forEach(u => {
        const w = u.mine && viWall(G, u.mine.w);
        if (u.mine && (!w || u.x !== u.mine.x || u.y !== u.mine.y)) delete u.mine;   // si è mosso, o il muro non c'è più: la galleria è persa
        if (u.mine && viFinder(G, w)) { delete u.mine; m += ' ⛏️ I Viennesi hanno trovato una galleria sotto ' + DM.wallName(w).replace(/^(Bastione|Torre|Muro|Porta)/, s0 => ({ Bastione: 'il Bastione', Torre: 'la torre', Muro: 'il muro', Porta: 'la porta' })[s0]) + ': la mina non c’è più!'; return; }
        const w2 = u.mine ? w : viMineWall(G, u);
        if (!w2) return;
        if (!u.mine) { if (viFinder(G, w2)) return; u.mine = { w: w2.id, n: 0, x: u.x, y: u.y }; }
        u.mine.n++;
        if (u.mine.n < VI.mine.turns) { m += ' ⛏️ Una galleria ottomana avanza sotto le mura (' + u.mine.n + '/' + VI.mine.turns + ').'; return; }
        // BUM: il pezzo di muro salta; chi sta vicino (tranne il minatore) prende danno
        delete u.mine;
        const hit = G.units.filter(v => v !== u && !v.carried && v.hp > 0 && DM.TROOPS[v.t].kind !== 'air' && Math.hypot(v.x - w2.x, v.y - w2.y) <= VI.mine.blast + DM.footprint(v.t) / 2 + 1e-9);
        hit.forEach(v => { v.hp -= VI.mine.dmg; });
        G.walls = G.walls.filter(z => z !== w2);
        (G.boomFx = G.boomFx || []).push({ x: w2.x, y: w2.y });
        const dead = DM.cleanupDead(G);
        m += ' ⛏️💥 BUM! La mina fa saltare ' + (w2.tower ? 'una torre' : 'un pezzo di muro') + ': c’è una breccia!' + (hit.length ? ' ' + hit.length + (hit.length === 1 ? ' truppa era' : ' truppe erano') + ' troppo vicin' + (hit.length === 1 ? 'a' : 'e') + ' (' + VI.mine.dmg + ' di danno' + (dead.length ? ', ' + dead.length + (dead.length === 1 ? ' morta' : ' morte') : '') + ').' : '') + (DM.siegeFall ? DM.siegeFall(G) : '');
      });
      return m;
    }
    // 🦅 all'inizio del giro 28 (tocca ai Viennesi) arriva Sobieski dal Kahlenberg
    if (G.round >= VI.sobRound && !G.bat.sob) {
      G.bat.sob = true;
      const z = VI.sobZone, spots = [];
      for (let x = z.x1; x >= z.x0; x -= .4) for (let y = z.y0; y <= z.y1; y += .4) spots.push([x, y]);
      let n = 0;
      VI.sob.forEach(g => {
        let placed = 0;
        for (const [x, y] of spots) {
          if (placed >= g.n) break;
          if (!(DM.baseSpeed(G, g.t, x, y, VI.def) > 0) || DM.battleCrowd(G, g.t, VI.def, x, y, null) || G.units.some(e => e.o === VI.att && Math.hypot(e.x - x, e.y - y) < 1.5)) continue;
          const u = DM.addUnit(G, g.t, VI.def, x, y); placed++; n++;
          if (u) u.sob = true;
        }
      });
      m += ' 🦅 Dal Kahlenberg scende <b>Sobieski</b>, re di Polonia, con gli <b>Ussari alati</b>: ' + n + ' truppe arrivano a nord-ovest! Gli Ussari alati vicini caricano insieme, con una mossa sola. Li guida chi ha i Viennesi.';
    }
    return m;
  };
  // 🏆 la tenda: all'inizio del turno dei Viennesi, se una loro truppa è entro 1 cm dalla tenda di Kara Mustafa (arrivata il turno prima e ancora lì)
  // e nessun Ottomano è entro 1 cm, gli Ottomani scappano
  VI.check = function (G) {
    if (G.phase !== 'play' || G.p !== VI.def || G.bat.tentR === G.round) return '';
    G.bat.tentR = G.round;
    if (!viNear(G, VI.def, VI.tent, 1).length || viNear(G, VI.att, VI.tent, 1).length) return '';
    DM.endGame(G, VI.def);
    return ' 🦅 I Viennesi hanno preso la <b>tenda di Kara Mustafa</b>! Gli Ottomani scappano e lasciano tutto l’accampamento. Vincono i Viennesi!';
  };
  // gli Ussari alati di Sobieski caricano insieme (come le colonne di Waterloo, ma solo loro)
  VI.column = (G, u) => !!u.sob && u.t === 'K';
  VI.chargeTxt = '🪽 Carica degli Ussari alati: ';
  VI.badge = (G, u) => u.mine ? '⛏️' : '';
  VI.chip = (G, u) => u.mine ? '⛏️ mina ' + u.mine.n + '/' + VI.mine.turns : u.sob && u.t === 'K' ? '🪽 Ussaro alato di Sobieski' : u.sob ? 'di Sobieski' : '';
  VI.status = G => [G.bat.sob ? '🦅 Sobieski è arrivato' : '🦅 Sobieski al giro ' + VI.sobRound, viMiners(G).some(u => u.mine) ? '⛏️ ' + viMiners(G).filter(u => u.mine).length + ' gallerie' : ''].filter(Boolean).join(' · ');
  // i bot. Gli Ottomani: i Petardieri scavano sotto i bastioni dell'attacco (ognuno il suo pezzo); i Cannoni tirano alle mura;
  // gli altri aspettano fuori tiro finché c'è una breccia, poi ci vanno dritti e corrono a Santo Stefano; arrivato Sobieski, i Cavalieri tornano a difendere la tenda.
  // I Viennesi: chi è più vicino a una galleria la va a cercare; chi tira da lontano sulle torri; gli altri al riparo dalla parte est
  // finché gli Ottomani non entrano in città, poi tutti a difendere la piazza; Sobieski: gli Ussari alati verso la tenda
  const viMain = G => (G.walls || []).filter(w => !w.outer && w.o === VI.def).map(w => w.id);
  const viGap = G => { if (!G.bat.main0) G.bat.main0 = viMain(G); const now = new Set(viMain(G)); return G.bat.main0.some(id => !now.has(id)); };
  VI.setup = G => {   // le mura all'inizio (per sapere quando c'è una breccia, e dove)
    G.bat.main0 = viMain(G);
    G.bat.main0p = {}; (G.walls || []).filter(w => !w.outer && w.o === VI.def).forEach(w => { G.bat.main0p[w.id] = [w.x, w.y]; });
  };
  // la breccia più vicina: il punto appena dentro, dove c'era un pezzo che non c'è più
  const viBreach = (G, u) => {
    const now = new Set(viMain(G)), S = VI.siege;
    const P = G.bat.main0.filter(id => !now.has(id)).map(id => G.bat.main0p[id]).filter(Boolean)
      .sort((a, b) => Math.hypot(a[0] - u.x, a[1] - u.y) - Math.hypot(b[0] - u.x, b[1] - u.y))[0];
    if (!P) return null;
    const a = Math.atan2(S.cy - P[1], S.cx - P[0]);
    return { x: P[0] + Math.cos(a) * 1.2, y: P[1] + Math.sin(a) * 1.2 };
  };
  VI.botGoal = function (G, u, E) {
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), st = DM.stat(G, u), fp = e => (DM.footprint(u.t) + DM.footprint(e.t)) / 2, t = DM.TROOPS[u.t], S = VI.siege;
    if (u.o === VI.att) {
      // finché i Viennesi hanno Cannoni (sulle torri tirano a 8 cm; in città fanno strage nella breccia) si aspetta fuori tiro;
      // dal giro 20 si va lo stesso (arriva Sobieski). Le batterie restano sulle colline finché sulle torri ci sono Cannoni, poi avanzano
      const vg = v => v.o === VI.def && DM.TROOPS[v.t].siege && !v.sob, towerGuns = G.units.some(v => vg(v) && v.tw);
      const guns = G.round < 20 && G.units.some(vg);
      const wait = () => { if (!u.home) return null; const h = { x: u.home[0], y: u.home[1] }; return u.x > h.x + .6 ? { p: h, keep: .3, score: 19 } : { hold: true }; };
      if (u.t === 'D') {
        if (u.mine || viMineWall(G, u)) return { hold: true };
        if (guns) return wait();
        const C = { x: 17.2, y: 12.5 };   // l'attacco: il Bastione del Castello e il Bastione Löwel
        const P = (G.walls || []).filter(w => w.o === VI.def && !w.gate && !w.outer && w.x < 21).sort((a, b) => d(a, C) - d(b, C));
        const team = viMiners(G).sort((a, b) => a.id - b.id), w = P.filter(w => !viMiners(G).some(v => v !== u && v.mine && v.mine.w === w.id))[team.indexOf(u)] || P[0];
        if (!w) return null;
        const a = Math.atan2(w.y - S.cy, w.x - S.cx);
        return { p: { x: w.x + Math.cos(a) * .55, y: w.y + Math.sin(a) * .55 }, keep: .05, score: 25 };
      }
      if (t.siege && towerGuns && DM.bAt(G, u.x, u.y) === 'M' && (G.walls || []).some(w => w.o === VI.def && DM.segD(u.x, u.y, w) <= st[1])) return { hold: true };   // le batterie restano sulle colline
      if (t.siege) return null;
      if (DM.siegeInside(S, u.x, u.y, 0)) {   // dentro: alla piazza di Santo Stefano (chi ha un nemico vicino combatte)
        const e = E.filter(v => v.t && !v.k).sort((a, b) => d(a, u) - d(b, u))[0];
        if (e && d(u, e) <= st[1] + fp(e) + DM.baseSpeed(G, u.t, u.x, u.y, u.o)) return null;
        const C = { x: S.cx, y: S.cy };
        return d(u, C) > 1.2 ? { p: C, keep: .8, score: 22 } : { hold: true };
      }
      if (G.bat.sob && u.t === 'K') {   // la guardia della tenda
        const near = E.filter(e => e.t && d(e, u) <= st[1] + fp(e) + 2);
        if (near.length) return null;
        const g = { x: VI.tent.x + 1, y: VI.tent.y - .6 };
        return d(u, g) > 1.5 ? { p: g, keep: .5, score: 24 } : { hold: true };
      }
      if (guns || !viGap(G)) return wait();
      // c'è una breccia: dritti dentro (senza aspettare il resto dell'esercito), poi si combatte
      const e = E.filter(v => v.t && !v.k).sort((a, b) => d(a, u) - d(b, u))[0];
      if (e && d(u, e) <= st[1] + fp(e) + DM.baseSpeed(G, u.t, u.x, u.y, u.o) * 1.5) return null;
      const g = viBreach(G, u);
      return g && d(u, g) > 1 ? { p: g, keep: .4, score: 21 - d(u, g) * .1 } : null;   // prima chi è davanti (fa posto)
    }
    if (u.sob) {   // Sobieski: gli Ussari alati verso la tenda; gli altri combattono chi trovano
      if (u.t === 'K') { const e = E.filter(v => v.t && d(v, u) <= st[1] + fp(v)); return e.length ? null : { p: VI.tent, keep: .3, score: 26 }; }
      return null;
    }
    // la contromina: il Viennese più vicino (non sulle torri, non i Cannoni) va dentro le mura accanto alla galleria
    const mines = viMiners(G).filter(v => v.mine).map(v => viWall(G, v.mine.w)).filter(Boolean);
    if (mines.length && !u.tw && !t.siege) {
      const free = G.units.filter(v => v.o === VI.def && !v.tw && !v.sob && !DM.TROOPS[v.t].siege && DM.siegeInside(S, v.x, v.y, 0));
      for (const w of mines) {
        if (viFinder(G, w)) continue;
        const who = free.sort((a, b) => d(a, w) - d(b, w))[0];
        if (who !== u) continue;
        const a = Math.atan2(S.cy - w.y, S.cx - w.x);
        return { p: { x: w.x + Math.cos(a) * .6, y: w.y + Math.sin(a) * .6 }, keep: .05, score: 27 };
      }
    }
    const e = E.filter(v => v.t && !v.k).sort((a, b) => d(a, u) - d(b, u))[0];
    const close = !!e && d(u, e) <= st[1] + fp(e) + DM.baseSpeed(G, u.t, u.x, u.y, u.o) * 2;
    if (u.tw) return null;
    // il riparo: sotto il bombardamento chi è in città (non sulle torri) aspetta dalla parte est, lontano dai Cannoni;
    // quando gli Ottomani entrano in città corre a difendere la piazza di Santo Stefano
    const C = { x: S.cx, y: S.cy };
    // gli Ottomani sono in città: tutti a difendere la piazza di Santo Stefano (chi ha un nemico vicino combatte)
    if (G.units.some(v => v.o === VI.att && !DM.TROOPS[v.t].siege && DM.siegeInside(S, v.x, v.y, 0))) {
      if (close) return null;
      return d(u, C) > 1.2 ? { p: C, keep: .8, score: 22 } : { hold: true };
    }
    if (u.home && DM.siegeInside(S, u.x, u.y, 0) && !t.siege) {
      let p = { x: 25.6 + (u.home[0] - 19.9) * .35, y: S.cy + (u.home[1] - S.cy) * .8 };
      for (let k = 0; k < 6 && !DM.siegeInside(S, p.x, p.y, .6); k++) p = { x: (p.x + S.cx) / 2, y: (p.y + S.cy) / 2 };
      return d(u, p) > .8 ? { p, keep: .3, score: 18 } : { hold: true };
    }
    if (t.siege && u.home) { const h = { x: u.home[0], y: u.home[1] }; return d(u, h) > 1 ? { p: h, keep: .3, score: 18 } : { hold: true }; }   // i Cannoni di riserva restano dietro le mura dell'attacco
    if (close) return null;
    if (DM.siegeClimb(u.t) && !t.melee && t.dmg > 0) return null;   // sulle torri
    if (!u.home) return null;
    const h = { x: u.home[0], y: u.home[1] };
    return d(u, h) > 1.2 ? { p: h, keep: .3, score: 18 } : { hold: true };
  };

  DM.HIST = { termopili: TE, zama: ZA, waterloo: WA, gerusalemme: GE, costantinopoli: CO, vienna: VI };
  DM.histOf = G => (G && G.map && G.map.bat && G.map.bat.hist && DM.HIST[G.map.bat.hist]) || null;

  // ---- il campo ----
  const setup0 = DM.battleMapSetup;
  DM.battleMapSetup = function (map) {
    const H = map.opts.hist && DM.HIST[map.opts.hist];
    if (!H) return setup0.apply(this, arguments);
    map.bat = { hist: H.id, river: null, bridges: (H.bridges || []).map(b => b.slice()) };
    if (H.siege) map.bat.siege = JSON.parse(JSON.stringify(H.siege));   // un Assedio storico: le mura disegnate a mano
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
    return (G.walls || []).find(w => (w.o !== o || !w.gate) && !(w.gate && w.openR === G.round) && DM.segCross(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2)) || null;   // (openR: la porta rimasta aperta, per quel giro passano tutti)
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
    // le fattorie fortificate: un quadrato di mura, con una porta sul lato verso chi le tiene
    (H.forts || []).forEach(f => {
      G.walls = G.walls || [];
      let id = G.walls.reduce((t, w) => Math.max(t, w.id), 0);
      const h = f.w / 2, C = { n: [[-h, -h], [h, -h]], e: [[h, -h], [h, h]], s: [[h, h], [-h, h]], w: [[-h, h], [-h, -h]] };
      Object.keys(C).forEach(side => {
        const [[ax, ay], [bx, by]] = C[side], n = Math.max(2, Math.round(f.w / .8));
        for (let i = 0; i < n; i++) {
          const x1 = f.x + ax + (bx - ax) * i / n, y1 = f.y + ay + (by - ay) * i / n, x2 = f.x + ax + (bx - ax) * (i + 1) / n, y2 = f.y + ay + (by - ay) * (i + 1) / n;
          const gate = side === f.gate && i === Math.floor(n / 2), hp = gate ? 1500 : DM.WALL.hp;
          const w = { id: ++id, o: H.def, x1, y1, x2, y2, x: (x1 + x2) / 2, y: (y1 + y2) / 2, hp, mx: hp, up: false };
          if (gate) w.gate = true;
          G.walls.push(w);
        }
      });
    });
    // gli eserciti: ognuno nella sua zona, i primi davanti (verso il nemico)
    H.armies.forEach((list, o) => list.forEach(g => {
      if (g.tw) {   // sulle torri (l'Assedio): ognuno sulla torre libera più vicina al suo punto
        g.tw.slice(0, g.n).forEach(([x, y]) => {
          const w = (G.walls || []).filter(w => w.tower && w.o === o && !G.units.some(v => v.tw === w.id)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
          const u = w && DM.addUnit(G, g.t, o, w.x, w.y);
          if (u) { u.tw = w.id; u.home = [w.x, w.y]; if (g.gen) u.gen = true; }
        });
        return;
      }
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
        if (u) { if (g.gius) u.gius = true; if (g.gen) u.gen = true; if (g.path) u.path = 1; u.home = [Math.round(x * 100) / 100, Math.round(y * 100) / 100]; }   // gli Immortali e i Focesi; il posto di ogni greco (per i bot)
      }
    }));
    if (H.setup) H.setup(G);
    G.p = 0; G.round = 1; G.moved = 0; G.shots = 0;
    return H.intro;
  };

  // ---- una battaglia nuova: il campo, chi è un bot, gli eserciti ----
  DM.newHist = function (id, human, lvl, seed) {
    const H = DM.HIST[id];
    const G = DM.newGame(Object.assign({ mode: H.mode, bat: H.k, sz: H.sz, hist: id }, H.siege ? { siege: true } : {}), seed || H.seed);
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
  const shootC0 = DM.shootAt;
  DM.shootAt = function (G) {
    const msg = shootC0.apply(this, arguments), H = DM.histOf(G);
    return H && H.check ? msg + H.check(G) : msg;
  };
  // chi non può sparare (Costantinopoli: la Grande Bombarda che ricarica) e cosa succede dopo uno sparo (H.noShoot, H.afterShot)
  const shootErr0 = DM.shootError;
  DM.shootError = function (G, u) {
    const e = shootErr0.apply(this, arguments), H = !e && u && DM.histOf(G);
    return e || (H && H.noShoot && DM.armyOf(G, u).map(v => H.noShoot(G, v)).find(Boolean)) || '';
  };
  const shootS0 = DM.shootAt;
  DM.shootAt = function (G, u) {
    const H = DM.histOf(G), s0 = G.shots, msg = shootS0.apply(this, arguments);
    if (H && H.afterShot && u && G.shots !== s0) DM.armyOf(G, u).forEach(v => H.afterShot(G, v));
    return msg;
  };
  const frozenErr0 = DM.frozenError;
  DM.frozenError = function (G, A) {
    const H = DM.histOf(G), e = H && H.stuck && A.map(v => H.stuck(G, v)).find(Boolean);
    return e || (frozenErr0 ? frozenErr0.apply(this, arguments) : '');
  };

  const moveU0 = DM.moveUnit;
  DM.moveUnit = function (G, u) {
    const H = DM.histOf(G), e = H && H.noMove && u && H.noMove(G, u);
    return e || moveU0.apply(this, arguments);
  };
  const speedAt0 = DM.speedAt;
  DM.speedAt = function (G, u) {
    const s = speedAt0.apply(this, arguments), H = s > 0 && u && DM.histOf(G);
    return H && H.speedF ? s * H.speedF(G, u) : s;
  };
  const noHigh0 = DM.noHighRange;
  DM.noHighRange = function (G, u, b) {
    const H = DM.histOf(G);
    return !!(H && H.lowRidge && b === 'M') || (noHigh0 ? noHigh0.apply(this, arguments) : false);
  };
  const chargeOk0 = DM.chargeOk;
  DM.chargeOk = function (G, u) {
    const H = DM.histOf(G);
    const col = !!(H && H.column && G.bat && !G.bat.dep && u && !u.carried && H.column(G, u));   // Waterloo: le colonne francesi
    return (chargeOk0.apply(this, arguments) || col) && !(H && H.speedF && H.speedF(G, u) < 1);   // chi è rallentato (il fango) non carica
  };
  const group0 = DM.groupMove;
  DM.groupMove = function (G) {
    const r = group0.apply(this, arguments), H = DM.histOf(G);
    const fix = m => H && H.chargeTxt ? m.replace('⚔️ Carica: ', H.chargeTxt) : m.replace('⚔️ Carica: ', '🥁 Carica e colonne: ').replace('truppe corpo a corpo vicine', 'truppe vicine');
    if (!H || !H.column) return r;
    if (typeof r === 'string') return fix(r);
    if (r && typeof r.msg === 'string') r.msg = fix(r.msg);
    return r;
  };
  DM.histBadge = (G, u) => { const H = DM.histOf(G); return H && H.badge ? H.badge(G, u) : ''; };
  DM.histChip = (G, u) => { const H = DM.histOf(G); return H && H.chip ? H.chip(G, u) : ''; };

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
    if (G.phase === 'play' && H.onTurn) { const m2 = msg + H.onTurn(G); return H.check ? m2 + H.check(G) : m2; }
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
    const x = H.exitX + 1; return { x, y: H.coast ? (lerp(H.coast, x) + H.foot(x)) / 2 : DM.H / 2 };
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
  let topText = [];
  DM.histDrawTop = function (cx) {
    topText.forEach(o => { cx.save(); cx.setTransform(o.m); Object.assign(cx, o.s); cx[o.p](...o.a); cx.restore(); });
  };
  DM.histDraw = function (G, cx, px) {
    const H = DM.histOf(G);
    if (!H) return;
    cx.lineCap = 'round';
    if (H.path) {
      cx.setLineDash([.25, .3]); cx.lineWidth = Math.max(.07, 2 * px);
      cx.strokeStyle = DM.histPathOpen(G) ? 'rgba(255,214,90,.9)' : 'rgba(198,40,40,.75)';
      cx.beginPath(); H.path.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
    }
    // le scritte (i nomi dei posti) non si disegnano qui ma dopo, sopra muri e truppe (DM.histDrawTop): qui si mettono da parte
    topText = [];
    const tx = new Proxy(cx, {
      get(t, p) {
        if (p === 'fillText' || p === 'strokeText') return (...a) => topText.push({ p, a, m: t.getTransform(), s: { font: t.font, fillStyle: t.fillStyle, strokeStyle: t.strokeStyle, lineWidth: t.lineWidth, textAlign: t.textAlign, textBaseline: t.textBaseline, lineJoin: t.lineJoin } });
        const v = t[p];
        return typeof v === 'function' ? v.bind(t) : v;
      },
      set(t, p, v) { t[p] = v; return true; }
    });
    if (H.draw) H.draw(G, tx, px);
    if (!H.exitX) return;
    const x = H.exitX, y0 = H.coast ? lerp(H.coast, x) : 0, y1 = H.foot ? H.foot(x) : DM.H;
    cx.setLineDash([.4, .25]); cx.lineWidth = Math.max(.1, 3 * px); cx.strokeStyle = 'rgba(255,214,90,.95)';
    cx.beginPath(); cx.moveTo(x, y0); cx.lineTo(x, y1); cx.stroke(); cx.setLineDash([]);
  };
})(globalThis.DM = globalThis.DM || {});
