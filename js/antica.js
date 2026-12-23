// Damamondo – la modalità Antichità.
// Niente cose moderne: al posto di Soldati, Elicotteri e Carrarmati ci sono Spadaccini, Arcieri, Legionari, Cavalieri, Elefanti e Catapulte;
// sul mare Triremi e Navi da carico; il Carro è tirato dai buoi. Niente Sottomarini, Aerei, Aeroporti e Mine.
// C'è il legno (al posto del piombo); titanio, uranio e petrolio non si trovano. La Bomba diventa Frecce infuocate,
// la Superbomba il Fulmine di Giove (senza radioattività).
// Effetto dei biomi: in Montagna, Alta montagna e Tundra chi tira da lontano (Arciere, Catapulta) ha la gittata doppia;
// chi combatte corpo a corpo (melee) no.
// Funziona come il Classico e gli Zombi: DM.setMode('antica') cambia sul posto le tabelle di data.js; la modalità sta in G.map.opts.mode.
// In più cambia anche le tabelle che le altre modalità non toccano (materiali, miniere, punti, nomi…): EXTRA qui sotto.
(function (DM) {
  'use strict';
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---- velocità a terra nei biomi (cm per turno) ----
  const SPD = {
    S: clone(DM.TROOPS.S.land),
    L: { P: 1, D: .4, G: .4, L: .4, T: .6, M: .6, A: .4, H: 1, V: 1, Z: .5, I: .5 },   // il legionario: armatura e scudo, due terzi dello Spadaccino
    K: { P: 3, D: 1, G: .6, L: .5, T: 1.5, M: .8, A: .4, H: 3, V: 3, Z: 1.4, I: 1.4 },   // i cavalli: veloci in pianura, lenti in montagna e in palude
    T: { P: 1, D: .6, G: .6, L: .3, T: .4, M: .4, A: .2, H: 1, V: 1, Z: .5, I: .5 },     // l'elefante: non soffre deserto e giungla
    P: { P: .6, D: .2, G: .1, L: .1, T: .3, M: .2, A: .1, H: .6, V: .6, Z: .3, I: .3 },  // la catapulta: lentissima
    C: { P: 2, D: .5, G: .5, L: .4, T: 1, M: 1, A: .6, H: 2, V: 2, Z: 1, I: 1 }          // il carro coi buoi
  };
  // melee: corpo a corpo (niente gittata doppia in Montagna e Tundra); siege: moltiplica il danno su edifici, ponti e muri
  const TROOPS = {
    S: { name: 'Spadaccino', label: 'Sp', kind: 'land', range: .5, dmg: 90, hp: 120, land: SPD.S, melee: true },
    F: { name: 'Arciere', label: 'Ar', kind: 'land', range: 2.5, dmg: 60, hp: 80, land: SPD.S, solo: true, arrow: true },   // solo: niente autista quando muore; arrow: frecce (lo scudo del Legionario le dimezza)
    L: { name: 'Legionario', label: 'Lg', kind: 'land', range: .5, dmg: 120, hp: 250, land: SPD.L, melee: true, solo: true, shield: .5 },   // shield: i colpi delle frecce a metà (la testuggine)
    K: { name: 'Cavaliere', label: 'Cv', kind: 'land', range: .5, dmg: 150, hp: 150, land: SPD.K, melee: true, solo: true },
    T: { name: 'Elefante', label: 'El', kind: 'land', range: .5, dmg: 800, hp: 3000, land: SPD.T, melee: true },
    P: { name: 'Catapulta', label: 'Ca', kind: 'land', range: 4, dmg: 300, hp: 500, land: SPD.P, siege: 1500 / 300, area: { r: 1 } },   // area: in Battaglia e Assedio metà danno a chi sta nel cerchio di 2 cm intorno al bersaglio; 300 alle truppe, 1.500 agli edifici
    C: { name: 'Carro coi buoi', label: 'C', kind: 'land', range: 0, dmg: 0, hp: 3000, land: SPD.C },
    N: { name: 'Trireme', label: 'Tr', kind: 'sea', range: 1, dmg: 400, hp: 2000, sea: 2.5, river: 2.5, ice: 1 },
    X: { name: 'Nave da carico', label: 'NC', kind: 'sea', range: 0, dmg: 0, hp: 8000, sea: 4, river: 0, ice: 3 }
  };
  DM.ANTICA_TROOPS = TROOPS;

  // ---- le tabelle della modalità (quelle che cambiano anche Classico e Zombie) ----
  const N = DM.MODE_TABLES.normale.T, A = clone(N);
  A.TROOPS = clone(TROOPS);
  const cost = (m, r) => [{ m, r: r || {} }];
  A.COST = Object.assign({}, clone(N.COST), {
    S: cost(4000, { rame: 1 }),
    F: cost(4000, { legno: 400 }),
    L: cost(7000, { rame: 2, ferro: 200 }),   // il bronzo di scudo ed elmo, il ferro della spada
    K: cost(15000, { ferro: 200 }),
    T: cost(80000, { oro: 50 }),
    P: cost(30000, { legno: 2000, pietra: 2 }),   // i massi da lanciare
    C: cost(20000, { legno: 1200 }),
    N: cost(12000, { legno: 2000, rame: 1 }),
    X: cost(50000, { legno: 8000 }),
    porto: cost(5000, { legno: 2000, rame: 1 }),
    ponte1: cost(5000, { legno: 400 }),         // il ponte di legno
    upg_ponte: cost(5000, { pietra: 1 }),       // il ponte di pietra (liv. 2)
    muro: cost(10000, { pietra: 5 }),           // il muro di pietra
    bomba: cost(40000, { legno: 4000, carbone: 2 }),        // Frecce infuocate
    superbomba: cost(400000, { oro: 300, diamanti: 100 })   // Fulmine di Giove
  });
  ['E', 'U', 'A', 'aer', 'mina', 'upg_mina'].forEach(k => { delete A.COST[k]; });
  A.SPAWNS = { cap: 'SFLKTPC', citta: 'SFLKTPC', acc: 'SFLKTPC', porto: 'NX', aer: '', col: '', min: '' };
  A.UPGRADES = { upg_ponte: 'Miglioramento ponte', upg_muro: 'Miglioramento muro' };
  // Frecce infuocate: una pioggia di frecce che colpisce tutto entro 0,5 cm; Fulmine di Giove: come la Superbomba, ma senza radioattività
  A.BOMB = {
    bomba: { dmg: 1500, range: 10, rangeAcc: 6, shots: 3, from: ['cap', 'citta', 'acc'], area: .5 },
    superbomba: { dmg: 15000, range: 30, rangeAcc: 0, shots: 4, from: ['cap', 'citta'], radius: .75, noRad: true }
  };
  A.KITS = [
    { name: 'Tribù', money: 250000, S: 3, F: 2, L: 1, N: 1, acc: 5, citta: 0, porto: 12, min: 0, aer: 0, ponte1: 1 },
    { name: 'Minatori', money: 10000, S: 3, F: 2, N: 1, acc: 0, citta: 0, porto: 7, min: 5, aer: 0, materials: true },
    { name: 'Mercanti', money: 650000, S: 0, N: 1, acc: 0, citta: 1, porto: 7, min: 0, aer: 0 },
    { name: 'Navigatori', money: 20000, S: 4, F: 2, L: 1, K: 1, N: 1, X: 1, acc: 3, citta: 0, porto: 12, min: 0, aer: 0 },
    { name: 'Maghi', money: 50000, S: 3, F: 2, N: 1, acc: 1, citta: 0, porto: 2, min: 2, aer: 0, potions: true, diceChoice: 2 }
  ];
  const N0 = DM.MODE_TABLES.normale.S;   // negli scenari (Macchina del tempo) mosse e spari a 8 dal primo giro
  DM.MODE_TABLES.antica = { T: A, S: Object.assign({}, N0, { moveLimit: r => DM.scenOn ? Math.max(8, N0.moveLimit(r)) : N0.moveLimit(r), shotLimit: r => DM.scenOn ? Math.max(8, N0.shotLimit(r)) : N0.shotLimit(r) }) };
  DM.isAntica = () => DM.mode === 'antica';

  // ---- le altre tabelle (le altre modalità non le cambiano: qui si mettono e si tolgono) ----
  const EXTRA = ['TROOP_KEYS', 'TUNDRA_RANGE', 'RANGE_BIOMES', 'BIOME_DMG', 'BERRY_STACK', 'BURN', 'FLEET_PTS', 'LAND_PTS', 'CARGO_CAP', 'TROOP_CAP',
    'TROOP_VALUE', 'MOVES_PER_TURN', 'RANGE_MULT', 'ROAD_COST', 'MATERIALS', 'ITEMS', 'QTY', 'BANK', 'SYMBOL', 'UNIT', 'PER_POINT', 'MINE_TABLE', 'NAMES', 'FEM'];
  const NX = {}; EXTRA.forEach(k => { NX[k] = typeof DM[k] === 'object' ? clone(DM[k]) : DM[k]; });
  const AX = clone(NX);
  Object.assign(AX, {
    TROOP_KEYS: 'SFLKTPNCX',
    TUNDRA_RANGE: 'FP',   // chi tira da lontano
    RANGE_BIOMES: 'TMA',  // Tundra, Montagna, Alta montagna: gittata doppia…
    RANGE_MULT: { A: 2.5 },   // …e in Alta montagna ×2,5
    ROAD_COST: { m: 1e4, r: { pietra: 3, oro: 100 } },   // le strade lastricate
    // danno in Deserto e Giungla (circa ×0,7 e ×1,4, alla decina)
    BIOME_DMG: { S: { D: 60, G: 130 }, F: { D: 40, G: 80 }, L: { D: 80, G: 170 }, K: { D: 110, G: 210 }, T: { D: 550, G: 1150 }, P: { D: 140, G: 280 } },
    // effetto dal secondo in poi: [deserto danno, giungla danno, tundra gittata, palude velocità]
    BERRY_STACK: { S: [-20, 30, 0, -.1], F: [-10, 20, 1.2, -.1], L: [-30, 40, 0, -.1], K: [-30, 50, 0, -.2], T: [-150, 300, 0, -.1], P: [-40, 80, 2, -.05],
      C: [0, 0, 0, -.3], N: [-100, 150, 0, -.4], X: [0, 0, 0, -1] },
    BURN: { S: 20, F: 15, L: 25, K: 25, T: 400, P: 300, C: 300 },
    FLEET_PTS: { N: 20, X: 35 },
    LAND_PTS: { S: 1, F: 1, L: 2, K: 2, T: 20, P: 10, C: 10 },
    CARGO_CAP: { C: 20, X: 50, N: 10, T: 1 },
    TROOP_CAP: { N: 100, T: 3, C: 4, X: 500 },
    TROOP_VALUE: { S: 1, F: 1, L: 2, K: 2, T: 20, P: 10, C: 10, N: 1000 },
    MOVES_PER_TURN: { C: 3, X: 2 },
    MATERIALS: ['carbone', 'rame', 'legno', 'pietra', 'ferro', 'oro', 'argento', 'platino', 'diamanti', 'ossidiana', 'criolite'],
    MINE_TABLE: Object.assign({}, NX.MINE_TABLE, {
      P: 'carbone carbone rame rame legno legno', G: 'legno legno diamanti ferro oro oro', L: 'legno legno legno legno ferro ferro',
      T: 'legno legno legno ferro oro criolite', D: 'diamanti oro oro rame rame pietra',
      M: 'argento argento ferro legno legno pietra', A: 'platino platino ferro pietra pietra legno', V: 'oro ferro pietra ossidiana ossidiana ossidiana'
    }),
    FEM: { N: true, X: true, P: true }
  });
  // legno: 2 t per miniera; pietra: 5 t (come carbone e rame). Al Banco 4.000 soldi per una produzione di miniera
  AX.QTY.legno = 2000; AX.BANK.legno = [2000, 4e3]; AX.SYMBOL.legno = 'Le'; AX.PER_POINT.legno = 2000;
  AX.QTY.pietra = 5; AX.BANK.pietra = [5, 4e3]; AX.SYMBOL.pietra = 'Pi'; AX.PER_POINT.pietra = 5; AX.UNIT.pietra = 't';
  AX.ITEMS = AX.MATERIALS.concat(NX.ITEMS.filter(k => !NX.MATERIALS.includes(k) && k !== 'upg_mina'));
  Object.assign(AX.NAMES, { bomba: 'Frecce infuocate', superbomba: 'Fulmine di Giove', ponte1: 'Pezzo di ponte di legno', ponte2: 'Pezzo di ponte di pietra' });
  delete AX.NAMES.aer; delete AX.NAMES.mina; delete AX.NAMES.upg_mina;

  function put(k, src) {
    const t = DM[k];
    if (typeof src !== 'object') { DM[k] = src; return; }
    if (Array.isArray(t)) { t.length = 0; clone(src).forEach(x => t.push(x)); return; }
    Object.keys(t).forEach(q => { delete t[q]; });
    Object.assign(t, clone(src));
  }
  // ---- le carte degli eventi: come nel gioco normale, ma 5 parlano delle cose antiche ----
  const fino = (G, k, text) => { G.events.push({ k, until: G.round + 3 }); return text + ' fino al giro ' + (G.round + 2) + '.'; };
  const T5 = 'È passato un po’ di tempo…';
  const NEW = {
    vento: { fx: 'vento', title: T5, text: '…c’è un vento fortissimo: per 3 giri Arcieri e Catapulte tirano a metà gittata (il vento porta via frecce e massi).', play: G => fino(G, 'vento', 'Arcieri e Catapulte a metà gittata') },
    tempesta: { fx: 'tempesta', title: T5, text: '…il mare è in tempesta: per 3 giri Triremi e Navi da carico vanno a metà velocità.', play: G => fino(G, 'tempesta', 'Triremi e Navi da carico a metà velocità') },
    nebbia: { fx: 'nebbia', title: T5, text: '…c’è una nebbia fitta: per 3 giri nessuno può lanciare Frecce infuocate, Fulmini di Giove e bacche.', play: G => fino(G, 'nebbia', 'Niente Frecce infuocate, Fulmini di Giove e bacche') },
    meteoriti: { fx: 'meteoriti', title: T5, text: '…c’è una pioggia di meteoriti, ricchi di metalli e di pietra: per 3 giri Catapulte, Carri coi buoi, Triremi e Navi da carico costano metà soldi e metà materiali, ma il Banco paga la metà i metalli e la pietra.', play: G => fino(G, 'meteoriti', 'Catapulte, Carri e navi a metà prezzo, metalli e pietra pagati la metà') }
  };
  const epi = DM.CARDS_NORMAL.giri10.find(c => c.fx === 'epidemia');
  NEW.epidemia = { fx: 'epidemia', title: T5, text: '…la peste: in ogni esercito muore il 10% di Spadaccini, Arcieri, Legionari e Cavalieri.',
    play: (...a) => epi.play(...a).replace(' Soldato muore.', ' combattente muore.').replace(' Soldati muoiono.', ' combattenti muoiono.') };
  DM.CARDS_ANTICA = {};
  Object.keys(DM.CARDS_NORMAL).forEach(d => { DM.CARDS_ANTICA[d] = DM.CARDS_NORMAL[d].map(c => NEW[c.fx] || c); });

  // le tabelle in più di ogni epoca (anche il Medioevo, in js/medioevo.js, mette qui le sue)
  DM.EXTRA_KEYS = EXTRA; DM.EXTRA_NORMAL = NX; DM.EXTRA_TABLES = { antica: AX };
  DM.MODE_CARDS = { antica: DM.CARDS_ANTICA };
  DM.PLAGUE_KEYS = { antica: 'SFLK' };   // chi muore con la peste
  DM.METEOR_KEYS = { antica: 'PCNX' };   // chi costa la metà con i meteoriti
  // le epoche del passato (Antichità, Medioevo): niente cose moderne, niente stili delle truppe, niente Aeroporto gratis
  DM.OLD_MODES = ['antica'];
  DM.isOld = () => DM.OLD_MODES.includes(DM.mode);
  let extraOn = '';
  const baseSet = DM.setMode;
  DM.FOREST_MODES = ['antica', 'medioevo'];   // nell'Antichità e nel Medioevo la Giungla si chiama Foresta (stesse regole)
  DM.setMode = function (mode) {
    baseSet(mode);
    DM.BIOME_NAME.G = DM.FOREST_MODES.includes(DM.mode) ? 'Foresta' : 'Giungla';
    const X = DM.EXTRA_TABLES[DM.mode], want = X ? DM.mode : '';
    if (want === extraOn) return;
    EXTRA.forEach(k => put(k, X ? X[k] : NX[k]));
    extraOn = want;
  };
  DM.cloneTables = clone;

  // ---- il capitolo delle Regole: le tabelle si leggono con la modalità accesa ----
  DM.anticaRulesHTML = function () {
    const was = DM.mode;
    DM.setMode('antica');
    try {
      const { art, box, table, ul, n, T, B, dec, cost, ...R } = DM.ruleBook('A');
      const note = { S: 'corpo a corpo', F: 'tira da lontano', L: 'corpo a corpo; lo scudo dimezza i colpi degli Arcieri', K: 'corpo a corpo; veloce in Pianura', T: 'corpo a corpo', P: 'tira da lontano; ' + n(T.P.dmg * T.P.siege) + ' di danno a edifici, ponti e mura', C: 'trasporta', N: 'può colpire i ponti', X: 'trasporta' };
      return '<section class="rule" id="regA"><h3>🏛️ Modalità Antichità</h3>' +
        art('Scegli l’Antichità in «Nuova partita», oppure nella stanza online, alla voce «Epoca». Valgono le regole di Damamondo, tranne dove questo capitolo dice altro.', 'Che cos’è') +
        art('Soldati, Elicotteri, Carrarmati, Sottomarini, Aerei, Aeroporti e mine non esistono ancora. Combatti con Spadaccini, Arcieri, Legionari, Cavalieri, Elefanti e Catapulte; in mare hai Triremi e Navi da carico, e il Carro lo tirano i buoi. Le truppe di terra le compri in Capitale, Città e Accampamenti, le navi nei Porti.', 'Le truppe antiche') +
        art('Qui la Giungla si chiama <b>Foresta</b>. Funziona allo stesso modo, e la sua bacca è la bacca di foresta.', 'La Foresta') +
        R.troops(note) +
        '<h4>Costi</h4>' + table(['Truppa', 'Costo'], DM.TROOP_KEYS.split('').map(k => [T[k].name, cost(k)])) +
        R.speeds() +
        '<h4>Gittata nei biomi</h4>' +
        art(R.shooters() + ', che tirano da lontano, hanno la gittata <b>doppia in Tundra e in Montagna</b> e <b>×' + dec(DM.RANGE_MULT.A) + ' in Alta montagna</b>, arrotondata per difetto al millimetro. A chi combatte corpo a corpo il terreno non allunga il braccio, e nemmeno la bacca di Tundra.', 'Tirare più lontano') +
        R.ranges() + R.damages() + R.points() + R.fire() +
        '<h4>Regole particolari</h4>' +
        art('Il Legionario si ripara sotto lo scudo, come nella testuggine dei Romani: un Arciere gli fa metà danno, ' + n(T.F.dmg * T.L.shield) + ' invece di ' + n(T.F.dmg) + '. Le Frecce infuocate invece lo colpiscono in pieno.', 'Lo scudo') +
        art('Il masso della Catapulta fa ' + n(T.P.dmg) + ' di danno alle truppe e ' + n(T.P.dmg * T.P.siege) + ' (×' + dec(T.P.siege) + ') a edifici, mura e ponti. I ponti li puoi colpire con Catapulte, Triremi, Frecce infuocate e Fulmini di Giove.', 'Catapulta e assedio') +
        R.walls() +
        art('Se ti distruggono un Elefante, una Catapulta, un Carro coi buoi o una nave, uno Spadaccino si salva, purché ci sia terra vicino. Le altre truppe non lasciano nessuno.', 'Chi si salva') +
        '<h4>Frecce infuocate e Fulmine di Giove</h4>' +
        table(['Arma', 'Danno', 'Gittata', 'Effetto', 'Costo'], [
          ['Frecce infuocate (al posto della Bomba)', n(B.bomba.dmg), B.bomba.range + ' cm da Capitale o Città, ' + B.bomba.rangeAcc + ' cm da un Accampamento', 'una pioggia di frecce che colpisce tutto entro ' + dec(B.bomba.area) + ' cm; vale ' + B.bomba.shots + ' spari', cost('bomba')],
          ['Fulmine di Giove (al posto della Superbomba)', n(B.superbomba.dmg), B.superbomba.range + ' cm da Capitale o Città', 'colpisce tutto entro ' + dec(B.superbomba.radius) + ' cm; non lascia l’area radioattiva; vale ' + B.superbomba.shots + ' spari', cost('superbomba')]]) +
        '<h4>Materiali e miniere</h4>' +
        art('Titanio, uranio, piombo e petrolio non li trovi. Le miniere danno invece <b>legno</b> e <b>pietra</b>, e il dado si legge su questa tabella. Gli altri materiali valgono come sempre.', 'Materiali') +
        R.mines(['legno', 'pietra']) +
        '<h4>Edifici, ponti, mura e strade</h4>' +
        art('Cambiano solo i prezzi qui sotto. Tutto il resto costa come nel gioco normale.', 'Prezzi') + R.prices() +
        '<h4>Kit di partenza</h4>' + R.kits() +
        art('In più ogni kit ha la Capitale e un Carro coi buoi. L’Aeroporto gratis non c’è.', 'Uguale per tutti') +
        R.cards('delle cose antiche') +
        '<h4>Macchina del tempo</h4>' +
        art('Gli scenari antichi sono tre, e si giocano sempre con le regole dell’Antichità:', 'Scenari antichi') +
        ul(['<b>Grecia, primavera 480 a.C.</b> Serse e la Macedonia attaccano Atene e Sparta, mentre Tebe e Argo stanno a guardare, neutrali. La Persia ha già il suo ponte di barche sull’Ellesponto.',
          '<b>Grecia, primavera 431 a.C.</b> È la guerra del Peloponneso: Atene, che ha la flotta più forte, contro Sparta, Corinto e Tebe. Argo e la Macedonia sono neutrali. Le mura di Atene e le Lunghe Mura fino al Pireo sono già costruite.',
          '<b>Mediterraneo, primavera 218 a.C.</b> Annibale e Cartagine contro Roma e Siracusa, con i Galli, i Numidi e la Macedonia di Filippo V neutrali. La mappa è quella grande, 90 × 63 cm: dal Portogallo ad Alessandria d’Egitto e dal Sahara alla Manica, Grecia e Illiria romana comprese.']) +
        art('Valgono anche le regole della Macchina del tempo: <b>8 mosse e 8 spari</b> dal primo giro, 3 mesi per ogni giro, obiettivi segreti. Gli anni avanti Cristo scendono (218, 217, 216 a.C.…). Ogni tanto arriva una notizia della storia vera, come le Termopili, Salamina o Canne, che però non cambia niente nella partita. Tesori nascosti e invenzioni non ci sono, e nemmeno il <b>Fulmine di Giove</b>, che è fantasia; le Frecce infuocate restano, perché negli assedi si usavano davvero.', 'Come si giocano') +
        (DM.mountainRules ? DM.mountainRules('antica', art) : '') +
        box('imp', 'Gli stili delle truppe che vinci con i trofei nell’Antichità non si vedono: ogni truppa ha già il suo disegno.') + '</section>';
    } finally { DM.setMode(was); }
  };
})(globalThis.DM = globalThis.DM || {});
