// Damamondo – la modalità Medioevo, con la magia.
// Niente cose moderne: Fanti, Balestrieri, Cavalieri in armatura, Trabucchi, Arieti, Maghi e il Drago (l'unica truppa che vola);
// sul mare Drakkar (vanno anche nei fiumi) e Cocche; il Carro è tirato dai cavalli. Niente Sottomarini, Aeroporti e mine.
// Materiali come nell'Antichità (legno e pietra; niente titanio, uranio, piombo e petrolio).
// La Bomba diventa la Pioggia di fuoco, la Superbomba la Pioggia di meteore (senza radioattività).
// Regole nuove (in combat.js, valgono per tutte le modalità che le usano):
//  - il Mago non combatte: cura (heal), +150 a ogni truppa tua o alleata entro 1 cm (le macchine no), doppio in Giungla, e comanda il Drago;
//  - l'armatura del Cavaliere (armor): 30% di danno in meno da tutti, tranne dal Balestriere (bolt) e dalle macchine da guerra;
//  - il Balestriere fa danno doppio al Drago (vsAir); il Drago incendia quello che colpisce (burnHit);
//  - l'Ariete colpisce solo edifici, mura e ponti (siegeOnly);
//  - il Drago si compra solo nella Tana del Drago (lair), uno per giocatore (max); porta in groppa fino a 3 Maghi (riders);
//    senza un Mago in groppa o entro 4 cm (tamer), alla fine del turno torna istantaneamente nella Tana e dorme per un turno intero.
// Funziona come l'Antichità: DM.setMode('medioevo') cambia sul posto le tabelle; la modalità sta in G.map.opts.mode.
(function (DM) {
  'use strict';
  const clone = o => JSON.parse(JSON.stringify(o));
  // velocità a terra: [Pianura, Deserto, Giungla, Palude, Tundra, Montagna, Alta montagna]; Glaciale e Vulcanico come la Pianura,
  // Lavico e Banchisa la metà (al millimetro, per difetto)
  const land = (P, D, G, L, T, M, A) => ({ P, D, G, L, T, M, A, H: P, V: P, Z: Math.floor(P * 5 + 1e-9) / 10, I: Math.floor(P * 5 + 1e-9) / 10 });
  const SPD = {
    S: land(1.5, .5, .5, .5, .8, .8, .6),     // il fante: veloce come il Balestriere (se no il Balestriere arretra e spara, e il Fante non lo raggiunge mai)
    F: land(1.5, .5, .5, .5, .8, .8, .6),     // il balestriere
    K: land(2.5, .8, .5, .3, 1.2, .6, .3),    // i cavalli con l'armatura: veloci in pianura, lenti in palude e montagna
    P: land(.5, .2, .1, .1, .2, .2, .1),      // il trabucco: lentissimo
    Q: land(.8, .3, .2, .2, .4, .3, .1),      // l'ariete
    M: land(1.5, .5, .5, .5, .8, .8, .6),     // il mago
    O: land(1.2, .4, .4, .4, .7, .7, .5),     // il frate: a piedi con il saio
    C: land(3, .8, .8, .6, 1.5, 1.5, 1)       // il carro coi cavalli
  };
  // melee: corpo a corpo; solo: quando muore non lascia nessuno; siege: moltiplica il danno su edifici, ponti e muri;
  // siegeOnly: colpisce solo edifici, ponti e muri; mech: macchina (il Mago non la cura); heal: quanto cura il Mago;
  // armor: il danno che arriva (tranne dai bolt); bolt: i dardi della balestra passano l'armatura; vsAir: danno ×2 a chi vola;
  // burnHit: chi viene colpito brucia per 2 turni; max: quanti se ne possono avere; lair: l'unico edificio dove si compra (e dove dorme);
  // tamer: chi lo tiene sotto controllo; riders: chi può salirgli in groppa
  const TROOPS = {
    S: { name: 'Fante', label: 'Fa', kind: 'land', range: .5, dmg: 100, hp: 150, land: SPD.S, melee: true },
    F: { name: 'Balestriere', label: 'Ba', kind: 'land', range: 2.5, dmg: 90, hp: 90, land: SPD.F, solo: true, bolt: true, vsAir: 2 },
    K: { name: 'Cavaliere in armatura', label: 'Cv', kind: 'land', range: .5, dmg: 200, hp: 300, land: SPD.K, melee: true, solo: true, armor: .7 },
    P: { name: 'Trabucco', label: 'Tb', kind: 'land', range: 5, dmg: 400, hp: 600, land: SPD.P, siege: 2000 / 400, mech: true, area: { r: .5 } },   // area: cerchio di 1 cm (Battaglia e Assedio)   // 400 alle truppe, 2.000 agli edifici
    Q: { name: 'Ariete', label: 'At', kind: 'land', range: .5, dmg: 3000, hp: 2000, land: SPD.Q, melee: true, siege: 1, siegeOnly: true, mech: true },
    M: { name: 'Mago', label: 'Mg', kind: 'land', range: 0, dmg: 0, hp: 80, land: SPD.M, solo: true, magic: true, heal: 150, plural: 'Maghi' },
    // il Frate: solo negli scenari storici, al posto del Mago; non combatte, cura i feriti
    O: { name: 'Frate', label: 'Fr', kind: 'land', range: 0, dmg: 0, hp: 80, land: SPD.O, solo: true, heal: 150, plural: 'Frati' },
    E: { name: 'Drago', label: 'Dr', kind: 'air', range: 2, dmg: 600, hp: 4000, air: 4.5, solo: true, burnHit: 2, area: { r: .75 }, max: 1, lair: 'grotta', tamer: 'M', riders: 'M' },
    C: { name: 'Carro coi cavalli', label: 'C', kind: 'land', range: 0, dmg: 0, hp: 3000, land: SPD.C, mech: true },
    N: { name: 'Drakkar', label: 'Dk', kind: 'sea', range: 1, dmg: 400, hp: 2000, sea: 3, river: 3, ice: 1, mech: true },
    X: { name: 'Cocca', label: 'Co', kind: 'sea', range: 0, dmg: 0, hp: 8000, sea: 3.5, river: 0, ice: 2, mech: true }
  };
  DM.MEDIOEVO_TROOPS = TROOPS;

  // ---- le tabelle della modalità (quelle che cambiano anche Classico, Zombie e Antichità) ----
  const N = DM.MODE_TABLES.normale.T, M = clone(N);
  M.TROOPS = clone(TROOPS);
  const cost = (m, r) => [{ m, r: r || {} }];
  M.COST = Object.assign({}, clone(N.COST), {
    S: cost(5000, { ferro: 100 }),
    F: cost(5000, { legno: 400, ferro: 100 }),
    K: cost(15000, { ferro: 400 }),
    P: cost(40000, { legno: 3000, pietra: 3 }),
    Q: cost(25000, { legno: 2000, ferro: 200 }),
    M: cost(15000, { argento: 30 }),
    O: cost(15000),
    E: cost(150000, { oro: 200, ossidiana: 50 }),   // l'ossidiana si trova solo nei vulcani: il Drago arriva dal vulcano
    C: cost(25000, { legno: 1200 }),
    N: cost(15000, { legno: 2500, ferro: 100 }),
    X: cost(50000, { legno: 8000 }),
    porto: cost(5000, { legno: 2000, ferro: 100 }),
    grotta: cost(30000, { pietra: 5 }),         // la Tana del Drago
    ponte1: cost(5000, { legno: 400 }),         // il ponte di legno
    upg_ponte: cost(5000, { pietra: 1 }),       // il ponte di pietra (liv. 2)
    muro: cost(10000, { pietra: 5 }),           // le mura di pietra
    bomba: cost(40000, { legno: 4000, carbone: 2 }),        // Pioggia di fuoco
    superbomba: cost(400000, { oro: 300, diamanti: 100 })   // Pioggia di meteore
  });
  ['T', 'U', 'A', 'aer', 'mina', 'upg_mina'].forEach(k => { delete M.COST[k]; });
  M.SPAWNS = { cap: 'SFKPQMOC', citta: 'SFKPQMOC', acc: 'SFKPQC', porto: 'NX', aer: '', col: '', min: '', grotta: 'E' };
  M.BUILDING_HP.grotta = 8000;
  M.UPGRADES = { upg_ponte: 'Miglioramento ponte', upg_muro: 'Miglioramento muro' };
  // Pioggia di fuoco: colpisce tutto entro 0,5 cm; Pioggia di meteore: come la Superbomba, ma senza radioattività
  M.BOMB = {
    bomba: { dmg: 1500, range: 10, rangeAcc: 6, shots: 3, from: ['cap', 'citta', 'acc'], area: .5 },
    superbomba: { dmg: 15000, range: 30, rangeAcc: 0, shots: 4, from: ['cap', 'citta'], radius: .75, noRad: true }
  };
  M.KITS = [
    { name: 'Tribù', money: 250000, S: 3, F: 2, K: 1, N: 1, acc: 5, citta: 0, porto: 12, min: 0, aer: 0, ponte1: 1 },
    { name: 'Minatori', money: 10000, S: 3, F: 2, N: 1, acc: 0, citta: 0, porto: 7, min: 5, aer: 0, materials: true },
    { name: 'Mercanti', money: 650000, S: 0, N: 1, acc: 0, citta: 1, porto: 7, min: 0, aer: 0 },
    { name: 'Navigatori', money: 20000, S: 5, F: 2, K: 1, N: 1, X: 1, acc: 3, citta: 0, porto: 12, min: 0, aer: 0 },
    { name: 'Maghi', money: 50000, S: 3, F: 2, M: 2, N: 1, acc: 1, citta: 0, porto: 2, min: 2, aer: 0, potions: true, diceChoice: 2 }
  ];
  const N0 = DM.MODE_TABLES.normale.S;   // negli scenari (Macchina del tempo) mosse e spari a 8 dal primo giro
  DM.MODE_TABLES.medioevo = { T: M, S: Object.assign({}, N0, { moveLimit: r => DM.scenOn ? Math.max(8, N0.moveLimit(r)) : N0.moveLimit(r), shotLimit: r => DM.scenOn ? Math.max(8, N0.shotLimit(r)) : N0.shotLimit(r) }) };
  DM.isMedioevo = () => DM.mode === 'medioevo';

  // ---- le altre tabelle (come nell'Antichità) ----
  const NX = DM.EXTRA_NORMAL, AX = DM.EXTRA_TABLES.antica, MX = clone(AX);
  Object.assign(MX, {
    TROOP_KEYS: 'SFKPQMOECNX',
    TUNDRA_RANGE: 'FP',   // chi tira da lontano: gittata doppia in Tundra e Montagna, ×2,5 in Alta montagna
    // danno in Deserto e Giungla (circa ×0,7 e ×1,4, alla decina); Mago, Drago e Ariete non cambiano
    BIOME_DMG: { S: { D: 70, G: 140 }, F: { D: 60, G: 130 }, K: { D: 140, G: 280 }, P: { D: 100, G: 210 } },
    // effetto dal secondo in poi: [deserto danno, giungla danno, tundra gittata, palude velocità]
    BERRY_STACK: { S: [-20, 40, 0, -.1], F: [-20, 30, 1, -.1], K: [-40, 60, 0, -.2], P: [-30, 60, 2, -.05], Q: [0, 0, 0, -.05], M: [0, 0, 0, -.1], O: [0, 0, 0, -.1],
      E: [0, 0, 0, 0], C: [0, 0, 0, -.3], N: [-100, 150, 0, -.4], X: [0, 0, 0, -1] },
    BURN: { S: 20, F: 15, K: 30, M: 15, O: 15, E: 300, P: 300, Q: 300, C: 300 },
    FLEET_PTS: { N: 20, X: 35 },
    LAND_PTS: { S: 1, F: 1, K: 2, M: 1, O: 1, E: 20, P: 10, Q: 10, C: 10 },
    CARGO_CAP: { C: 20, X: 50, N: 10 },
    TROOP_CAP: { N: 10, C: 4, X: 50, E: 3 },   // il Drago: 3 Maghi in groppa
    TROOP_VALUE: { S: 1, F: 1, K: 2, M: 1, O: 1, P: 10, Q: 10, C: 10 },   // il Drago non si trasporta
    MOVES_PER_TURN: { C: 3, X: 2 },
    FEM: { X: true }
  });
  Object.assign(MX.NAMES, { bomba: 'Pioggia di fuoco', superbomba: 'Pioggia di meteore', ponte1: 'Pezzo di ponte di legno', ponte2: 'Pezzo di ponte di pietra', cap: 'Castello del Re', grotta: 'Tana del Drago' });
  DM.EXTRA_TABLES.medioevo = MX;
  DM.OLD_MODES.push('medioevo');

  // ---- le carte degli eventi: come nel gioco normale, ma 5 parlano delle cose del Medioevo ----
  const fino = (G, k, text) => { G.events.push({ k, until: G.round + 3 }); return text + ' fino al giro ' + (G.round + 2) + '.'; };
  const T5 = 'È passato un po’ di tempo…';
  const NEW = {
    vento: { fx: 'vento', title: T5, text: '…c’è un vento fortissimo: per 3 giri Balestrieri e Trabucchi tirano a metà gittata e il Drago vola a metà velocità.', play: G => fino(G, 'vento', 'Balestrieri e Trabucchi a metà gittata, Drago a metà velocità') },
    tempesta: { fx: 'tempesta', title: T5, text: '…il mare è in tempesta: per 3 giri Drakkar e Cocche vanno a metà velocità.', play: G => fino(G, 'tempesta', 'Drakkar e Cocche a metà velocità') },
    nebbia: { fx: 'nebbia', title: T5, text: '…c’è una nebbia fitta: per 3 giri nessuno può lanciare Piogge di fuoco, Piogge di meteore e bacche.', play: G => fino(G, 'nebbia', 'Niente Piogge di fuoco, Piogge di meteore e bacche') },
    meteoriti: { fx: 'meteoriti', title: T5, text: '…c’è una pioggia di meteoriti, ricchi di metalli e di pietra: per 3 giri Trabucchi, Arieti, Carri coi cavalli, Drakkar e Cocche costano metà soldi e metà materiali, ma il Banco paga la metà i metalli e la pietra.', play: G => fino(G, 'meteoriti', 'Trabucchi, Arieti, Carri e navi a metà prezzo, metalli e pietra pagati la metà') }
  };
  const epi = DM.CARDS_NORMAL.giri10.find(c => c.fx === 'epidemia');
  NEW.epidemia = { fx: 'epidemia', title: T5, text: '…la peste: in ogni esercito muore il 10% di Fanti, Balestrieri, Cavalieri e Maghi.',
    play: (...a) => epi.play(...a).replace(' Soldato muore.', ' combattente muore.').replace(' Soldati muoiono.', ' combattenti muoiono.') };
  DM.CARDS_MEDIOEVO = {};
  Object.keys(DM.CARDS_NORMAL).forEach(d => { DM.CARDS_MEDIOEVO[d] = DM.CARDS_NORMAL[d].map(c => NEW[c.fx] || c); });
  DM.MODE_CARDS.medioevo = DM.CARDS_MEDIOEVO;
  DM.PLAGUE_KEYS.medioevo = 'SFKMO';        // chi muore con la peste
  DM.METEOR_KEYS.medioevo = 'PQCNX';       // chi costa la metà con i meteoriti

  // ---- il Drago, i Maghi e la Tana del Drago ----
  // Il Drago (lair/tamer/riders) è sotto controllo se ha almeno un Mago in groppa, oppure un tuo Mago entro 4 cm: si guarda alla fine
  // del tuo turno. Senza controllo torna istantaneamente nella sua Tana e si addormenta (se non c'è più la Tana, vola via per sempre).
  // Si sveglia quando un tuo Mago entra nella Tana (o gli sale in groppa). Nella Tana guarisce di 500 a ogni tuo turno.
  // Il Drago che si è addormentato perché era senza Mago dorme per tutto il tuo turno dopo (u.nap): così non può attaccare
  // e tornare a casa al sicuro ogni turno con un Mago fermo nella Tana. Il Drago appena comprato invece si sveglia subito.
  // Se la Tana viene distrutta mentre il Drago dorme, il Drago scompare.
  DM.TAME_R = 4; DM.LAIR_R = .3; DM.LAIR_HEAL = 500;
  DM.SITE_MAX = { grotta: 1 };          // una sola Tana per giocatore
  DM.SITE_BIOMES = { grotta: 'MAV' };   // la Tana: solo in Montagna, Alta montagna e Vulcanico
  const TT = () => DM.TROOPS;
  const tamerOf = u => TT()[u.t] && TT()[u.t].tamer;
  DM.lairOf = (G, o) => G.sites.find(s => s.o === o && s.k === 'grotta') || null;
  const inLair = (u, s) => !!s && Math.hypot(u.x - s.x, u.y - s.y) <= DM.LAIR_R + 1e-9;
  // il Drago (o chi ha bisogno di qualcuno che lo comandi) è sotto controllo?
  DM.tamed = (G, u) => { const tm = tamerOf(u); return !tm || G.units.some(m => m.o === u.o && m.t === tm && m.hp > 0 && (m.carried === u.id || Math.hypot(m.x - u.x, m.y - u.y) <= DM.TAME_R + 1e-9)); };
  // chi sta dormendo non si muove e non attacca
  DM.sleepError = A => !A.some(v => v.zz) ? '' : A.some(v => v.nap) ? 'Il Drago è tornato da solo nella Tana: dorme per tutto questo turno. Dal prossimo turno lo sveglia un tuo Mago nella Tana (o in groppa).'
    : 'Il Drago dorme nella Tana: per svegliarlo porta un tuo Mago nella Tana (o fallo salire in groppa).';
  const dragonName = (G, u) => 'Il ' + DM.trName(u.t, u.o) + ' di ' + G.names[u.o];
  const leaveArmy = (G, u) => {
    if (!u.g) return;
    const g = u.g; u.g = 0; u.an = 0;
    const rest = G.units.filter(v => v.g === g);
    if (rest.length < 2) rest.forEach(v => { v.g = 0; v.an = 0; });
  };
  const gone = (G, u) => { leaveArmy(G, u); G.units = G.units.filter(v => v !== u && v.carried !== u.id); };
  // un Mago del giocatore è nella Tana (o in groppa al Drago che dorme): il Drago si sveglia
  DM.dragonWake = function (G, o) {
    let msg = '';
    G.units.filter(u => u.o === o && u.zz && !u.nap).forEach(u => {
      const s = DM.lairOf(G, o), tm = tamerOf(u);
      const m = s && G.units.find(v => v.o === o && v.t === tm && v.hp > 0 && (v.carried === u.id || inLair(v, s)));
      if (!m) return;
      u.zz = 0; m.woke = true;   // la mossa del Mago che l'ha svegliato non si annulla più
      msg += ' 🐉 ' + dragonName(G, u) + ' si sveglia: è di nuovo ai tuoi ordini.';
    });
    return msg;
  };
  // fine del turno del giocatore o: i Draghi senza Mago tornano nella Tana (o volano via per sempre)
  DM.dragonControl = function (G, o) {
    let msg = '';
    G.units.filter(u => u.o === o && tamerOf(u) && !u.zz && u.hp > 0 && !DM.tamed(G, u)).forEach(u => {
      const s = DM.lairOf(G, o);
      if (!s) { gone(G, u); msg += ' 🐉 ' + dragonName(G, u) + ' è rimasto senza Mago e senza Tana: vola via e non torna più.'; return; }
      leaveArmy(G, u);
      const home = inLair(u, s);
      u.x = u.px = s.x; u.y = u.py = s.y; u.zz = 1; u.nap = 2;   // dorme per tutto il tuo turno dopo: si sveglia da quello dopo ancora
      DM.syncCarried(G);
      msg += ' 🐉 ' + dragonName(G, u) + ' è rimasto senza Mago: ' + (home ? 'si addormenta nella Tana e dorme per un turno intero.' : 'torna istantaneamente nella Tana e dorme per un turno intero.');
    });
    return msg;
  };
  // inizio del turno del giocatore o: il Drago che dorme senza Tana scompare, poi risveglio e guarigione nella Tana
  DM.dragonTurn = function (G, o) {
    let msg = '';
    G.units.filter(u => u.o === o && u.nap).forEach(u => { if (--u.nap <= 0) delete u.nap; });   // il sonno di un turno intero
    G.units.filter(u => u.o === o && u.zz).forEach(u => {
      if (!inLair(u, DM.lairOf(G, o))) { gone(G, u); msg += ' 🐉 ' + dragonName(G, u) + ' non ha più la sua Tana: scompare.'; }
    });
    msg += DM.dragonWake(G, o);
    G.units.filter(u => u.o === o && tamerOf(u) && u.hp < (u.mx || TT()[u.t].hp) && inLair(u, DM.lairOf(G, o))).forEach(u => {
      u.hp = Math.min(u.mx || TT()[u.t].hp, u.hp + DM.LAIR_HEAL);
      msg += ' 🐉 ' + dragonName(G, u) + ' guarisce nella Tana: +' + DM.fmtN(DM.LAIR_HEAL) + ' di vita (ora ' + DM.fmtN(u.hp) + ').';
    });
    return msg;
  };
  // la Tana distrutta: il Drago che ci dorme scompare (quello sveglio resta, ma la prossima volta che perde il Mago vola via)
  DM.lairDestroyed = function (G, s) {
    let msg = '';
    G.units.filter(u => u.o === s.o && u.zz && inLair(u, s)).forEach(u => { gone(G, u); msg += ' Il ' + DM.trName(u.t, u.o) + ' che dormiva nella Tana scompare.'; });
    return msg;
  };

  // ---- il capitolo delle Regole: le tabelle si leggono con la modalità accesa ----
  DM.medioevoRulesHTML = function () {
    const was = DM.mode;
    DM.setMode('medioevo');
    try {
      const { art, box, table, ul, n, T, B, dec, cost, ...R } = DM.ruleBook('M');
      const sd = k => n(Math.round(T[k].dmg * T[k].siege)), tana = DM.nameOf('grotta');
      const note = { S: 'corpo a corpo', F: 'tira da lontano; danno doppio al Drago; passa l’armatura', K: 'corpo a corpo; armatura', P: 'tira da lontano; ' + sd('P') + ' di danno a edifici, ponti e mura',
        Q: 'colpisce solo edifici, ponti e mura', M: 'non combatte: cura e comanda il Drago', O: 'solo cura; solo negli scenari storici', E: 'vola; incendia; uno per giocatore; porta 3 Maghi in groppa', C: 'trasporta', N: 'va anche nei fiumi; può colpire i ponti', X: 'trasporta' };
      const where = k => T[k].lair ? 'solo ' + DM.nameOf(T[k].lair) : T[k].kind === 'sea' ? 'Porto' : ['cap', 'citta', 'acc'].filter(s => DM.SPAWNS[s].includes(k)).map(s => ({ cap: 'Castello', citta: 'Città', acc: 'Accampamento' })[s]).join(', ');
      return '<section class="rule" id="regM"><h3>🏰 Modalità Medioevo</h3>' +
        art('Scegli il Medioevo in «Nuova partita», oppure nella stanza online, alla voce «Epoca». Valgono le regole di Damamondo, tranne dove questo capitolo dice altro.', 'Che cos’è') +
        art('Hai fanti, cavalieri e macchine da assedio, ma anche la magia dei Maghi e un Drago. Di moderno non c’è niente: Soldati, Elicotteri, Carrarmati, Sottomarini, Aerei, Aeroporti e mine restano fuori. In mare navigano Drakkar e Cocche, e il Carro lo tirano i cavalli.', 'Le truppe del Medioevo') +
        art('La Capitale si chiama <b>Castello del Re</b> e la Giungla si chiama <b>Foresta</b> (con la sua bacca di foresta). Cambia solo il nome, le regole sono quelle di sempre.', 'Nomi diversi') +
        R.troops(note) +
        '<h4>Costi</h4>' + table(['Truppa', 'Costo', 'Dove si compra'], DM.TROOP_KEYS.split('').map(k => [T[k].name, cost(k), where(k)])) +
        R.speeds() +
        art('Il Drago fa ' + dec(T.E.air) + ' cm per turno dappertutto, anche sopra mare e montagne, ma su Lavico e Banchisa non atterra. Il Drakkar fa ' + dec(T.N.sea) + ' cm in mare e ' + dec(T.N.river) + ' su fiumi e laghi; la Cocca ' + dec(T.X.sea) + ', solo in mare.', 'Chi vola e chi naviga') +
        '<h4>Gittata nei biomi</h4>' +
        art(R.shooters() + ', che tirano da lontano, hanno la gittata <b>doppia in Tundra e in Montagna</b> e <b>×' + dec(DM.RANGE_MULT.A) + ' in Alta montagna</b>, arrotondata per difetto al millimetro. Per tutti gli altri, Drago compreso, resta uguale.', 'Tirare più lontano') +
        R.ranges() + R.damages() + R.points() + R.fire() +
        '<h4>✨ La magia: il Mago</h4>' +
        art('Il Mago <b>non combatte</b>, perché non ha né danno né gittata. Ti serve a ✨ <b>curare</b> i feriti e a <b>comandare il Drago</b>.', 'A che cosa serve') +
        art('La Cura ridà <b>+' + n(T.M.heal) + '</b> di vita a ogni truppa tua o di un alleato che sta entro <b>' + dec(DM.HEAL_R) + ' cm</b> dal Mago, lui compreso, senza superare la vita massima. In <b>' + DM.BIOME_NAME.G + '</b> vale il doppio (+' + n(T.M.heal * 2) + '). Guarisce persone e animali; per Trabucchi, Arieti, Carri e navi ci vuole la pozione Curatruppe. Da bordo di un Carro o di una nave il Mago non può curare.', 'La Cura') +
        art('A ogni turno un esercito con dei Maghi sceglie una cosa sola: 🎯 <b>Spara</b>, e tirano soltanto le altre truppe, oppure ✨ <b>Cura</b>, e allora nessuno spara. Curare conta come lo sparo del turno. <b>Le cure si sommano</b>, quindi con 2 Maghi vicini ogni truppa prende +' + n(T.M.heal * 2) + '; insieme possono curare al massimo tanti Maghi quanto il doppio del limite degli spari.', 'Il Mago nell’esercito') +
        box('ex', 'Hai un esercito con 4 Fanti feriti (50 di vita su ' + n(T.S.hp) + ') e 1 Mago. Con ✨ Cura ogni Fante torna a ' + n(T.S.hp) + '. Con 🎯 Spara attaccano i 4 Fanti e non guarisce nessuno.') +
        art('Negli scenari storici la fantasia resta fuori: niente Mago, Drago e Pioggia di meteore. I feriti li cura il <b>Frate</b>, perché nel Medioevo lo facevano davvero frati e monaci. Costa ' + cost('O') + ', ha ' + n(T.O.hp) + ' di vita, <b>non combatte</b> e guarisce come il Mago (+' + n(T.O.heal) + ' entro ' + dec(DM.HEAL_R) + ' cm). Lo crei nel Castello del Re e nelle Città; nelle altre partite non c’è.', 'Il Frate') +
        '<h4>🐉 Il Drago e la sua Tana</h4>' +
        art('Puoi averne <b>uno solo</b>, e lo compri soltanto nella sua Tana. Quello che colpisce prende fuoco e brucia per 2 turni, come sul Lavico. Occhio ai Balestrieri, che gli fanno <b>danno doppio</b> (' + n(T.F.dmg * T.F.vsAir) + ').', 'Il Drago') +
        art('La <b>' + tana + '</b> costa ' + cost('grotta') + ', ha ' + n(DM.BUILDING_HP.grotta) + ' di vita e anche di questa puoi averne <b>una sola</b>. La compri come gli altri edifici e la costruisci nel tuo territorio, <b>solo in Montagna, Alta montagna o nel Vulcanico</b>. Per comprare il Drago devi portare dentro la Tana i soldi, l’oro e l’ossidiana, con un Carro o lungo una strada. Appena arrivato il Drago <b>dorme</b>, e finché sta nella Tana <b>guarisce di ' + n(DM.LAIR_HEAL) + '</b> all’inizio di ogni tuo turno.', 'La Tana del Drago') +
        art('Il Drago ubbidisce soltanto ai Maghi. È <b>sotto controllo</b> se ne ha almeno uno <b>in groppa</b>, oppure se un tuo Mago sta <b>entro ' + dec(DM.TAME_R) + ' cm</b>. Il controllo si fa <b>alla fine del tuo turno</b>: se un nemico ti uccide il Mago, hai ancora il tempo di portarne vicino un altro. Se resta senza, il Drago <b>torna istantaneamente nella Tana</b> e dorme <b>per tutto il tuo turno dopo</b>.', 'Il Drago e i Maghi') +
        art('Mentre dorme il Drago non si muove e non attacca. <b>Si sveglia</b> quando un tuo Mago entra nella Tana o gli sale in groppa: subito, se lo hai appena comprato; se invece era tornato a casa perché senza Mago, solo dopo aver dormito <b>un turno intero</b>.', 'Il sonno del Drago') +
        art('Se il nemico <b>distrugge la Tana</b> mentre il Drago dorme, il Drago <b>scompare</b>. Se è sveglio resta con te, ma la prossima volta che rimane senza Mago <b>vola via per sempre</b>, a meno che nel frattempo tu abbia costruito una Tana nuova.', 'Senza la Tana') +
        art('Il Drago porta <b>in groppa fino a ' + DM.TROOP_CAP.E + ' Maghi</b>, e soltanto Maghi. Salgono e scendono come sugli altri mezzi (entro 1 cm) e volano con lui anche sopra mare e montagne. I nemici <b>li vedono e possono colpirli</b> uno per uno. Da lassù <b>curano solo il Drago</b>: lo selezioni, premi ✨ Cura e ogni Mago gli dà +' + n(T.M.heal) + ' di vita (il doppio in ' + DM.BIOME_NAME.G + '), ma in quel turno il Drago non attacca. <b>Se il Drago muore, i Maghi in groppa cadono e muoiono con lui.</b>', 'In groppa al Drago') +
        box('ex', 'Il tuo Drago attacca un castello con 1 Mago in groppa, e i Balestrieri nemici ti uccidono il Mago. Nel tuo turno ne porti un altro entro ' + dec(DM.TAME_R) + ' cm e il Drago resta dov’è. Se non ci riesci, a fine turno torna istantaneamente nella Tana, dove dorme per tutto il tuo turno dopo e guarisce di ' + n(DM.LAIR_HEAL) + '; poi lo sveglia un tuo Mago.') +
        '<h4>Regole particolari</h4>' +
        art('I colpi delle truppe tolgono al Cavaliere in armatura il ' + Math.round((1 - T.K.armor) * 100) + '% in meno: un Fante gli fa ' + n(Math.round(T.S.dmg * T.K.armor)) + ' di danno invece di ' + n(T.S.dmg) + '. Fanno eccezione <b>Balestriere e Trabucco</b>, perché dardi e massi passano l’armatura. Anche Pioggia di fuoco e Pioggia di meteore lo colpiscono in pieno.', 'L’armatura') +
        art('Il masso del Trabucco fa ' + n(T.P.dmg) + ' di danno alle truppe e ' + sd('P') + ' a edifici, mura e ponti. L’Ariete contro le truppe non serve a niente, ma a edifici, mura e ponti toglie ' + n(T.Q.dmg) + '. I ponti li puoi colpire con Trabucchi, Arieti, Drakkar, Piogge di fuoco e Piogge di meteore.', 'Trabucco, Ariete e assedio') +
        R.walls() +
        art('Se ti distruggono un Trabucco, un Ariete, un Carro coi cavalli o una nave, un Fante si salva, purché ci sia terra vicino. Le altre truppe non lasciano nessuno.', 'Chi si salva') +
        '<h4>Pioggia di fuoco e Pioggia di meteore</h4>' +
        table(['Arma', 'Danno', 'Gittata', 'Effetto', 'Costo'], [
          ['Pioggia di fuoco (al posto della Bomba)', n(B.bomba.dmg), B.bomba.range + ' cm da Castello o Città, ' + B.bomba.rangeAcc + ' cm da un Accampamento', 'un incantesimo che colpisce tutto entro ' + dec(B.bomba.area) + ' cm; vale ' + B.bomba.shots + ' spari', cost('bomba')],
          ['Pioggia di meteore (al posto della Superbomba)', n(B.superbomba.dmg), B.superbomba.range + ' cm da Castello o Città', 'colpisce tutto entro ' + dec(B.superbomba.radius) + ' cm; non lascia l’area radioattiva; vale ' + B.superbomba.shots + ' spari', cost('superbomba')]]) +
        '<h4>Materiali e miniere</h4>' +
        art('Come nell’Antichità non trovi titanio, uranio, piombo e petrolio, ma le miniere danno <b>legno</b> e <b>pietra</b>. L’ossidiana, che ti serve per il Drago, sta solo nel Vulcanico.', 'Materiali') +
        R.mines(['legno', 'pietra']) +
        '<h4>Edifici, ponti, mura e strade</h4>' +
        art('Cambiano solo i prezzi qui sotto, più la Tana del Drago che nel gioco normale non c’è. Tutto il resto costa come sempre.', 'Prezzi') +
        R.prices([[tana + ' (vita ' + n(DM.BUILDING_HP.grotta) + ', una sola)', cost('grotta')]]) +
        '<h4>Kit di partenza</h4>' + R.kits() +
        art('In più ogni kit ha il Castello del Re e un Carro coi cavalli. L’Aeroporto gratis non c’è.', 'Uguale per tutti') +
        R.cards('delle cose del Medioevo') +
        '<h4>Macchina del tempo</h4>' +
        art('Gli scenari medievali sono due:', 'Scenari medievali') +
        ul(['<b>Lombardia, primavera 1176.</b> L’imperatore Federico Barbarossa e il Monferrato contro la Lega Lombarda e la Lega Veronese, con Venezia e Cremona neutrali. Milano, Alessandria e Pavia hanno già le loro mura e i fiumi i loro ponti.',
          '<b>Francia, primavera 1429.</b> Siamo nella guerra dei Cent’anni: l’Inghilterra e la Borgogna contro il re di Francia e l’Angiò, mentre Bretagna e Lorena sono neutrali. Gli Inglesi assediano Orléans, che parte con le sue mura. La mappa è quella grande, 90 × 63 cm, e arriva fino al Sud: la Guienna inglese con Bordeaux e Bayonne, Tolosa e la Linguadoca del re, la Provenza degli Angiò. A est c’è la Franca Contea borgognona, con Besançon.']) +
        art('Valgono anche le regole della Macchina del tempo: <b>8 mosse e 8 spari</b> dal primo giro, 3 mesi per ogni giro, obiettivi segreti. Le notizie della storia vera (la battaglia di Legnano, Giovanna d’Arco a Orléans) arrivano ma non cambiano niente nella partita. Mago, Drago e Pioggia di meteore non ci sono; al loro posto hai i Frati.', 'Come si giocano') +
        (DM.mountainRules ? DM.mountainRules('medioevo', art) : '') +
        box('imp', 'Gli stili delle truppe che vinci con i trofei nel Medioevo non si vedono: ogni truppa ha già il suo disegno.') + '</section>';
    } finally { DM.setMode(was); }
  };
})(globalThis.DM = globalThis.DM || {});
