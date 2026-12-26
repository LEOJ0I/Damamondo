// Damamondo – dati del regolamento (tabelle, costi, kit).
// Le correzioni del documento di passaggio hanno la precedenza sul PDF.
(function (DM) {
  'use strict';

  DM.W = 60;       // larghezza mappa in cm (2 fogli A4); negli scenari grandi cambia con la partita (DM.useSize)
  DM.H = 42;       // altezza mappa in cm
  DM.TR = 4;       // celle di territorio per cm (0,25 cm)
  DM.MR = 10;      // celle di bioma per cm (1 mm)

  // ---- Biomi ----
  DM.BIOMES = 'PDGLTMASFHIVZ';
  DM.BIOME_NAME = {
    P: 'Pianura', D: 'Deserto', G: 'Giungla', L: 'Palude', T: 'Tundra', M: 'Montagna',
    A: 'Alta montagna', S: 'Mare', F: 'Fiume/lago', H: 'Glaciale', I: 'Banchisa',
    V: 'Vulcanico', Z: 'Lavico'
  };
  DM.BIOME_COLOR = {
    P: '#b9d27a', D: '#e6cf8a', G: '#3e8f4a', L: '#4fb3a1', T: '#c9b3e3', M: '#a08f7c',
    A: '#d8d8de', S: '#4a86c5', F: '#7ad0e8', H: '#f1f5f9', I: '#b9e3ee', V: '#6e3b2a', Z: '#ff5a1f'
  };
  DM.WATER = 'SF';               // mare e fiume/lago
  DM.NO_BUILD = 'SFIZ';          // niente edifici: acqua, Banchisa, Lavico
  DM.NO_CITY = 'GLA';            // niente città: Giungla, Palude, Alta montagna
  DM.NO_CAPITAL = 'SGLAFIZ';     // Capitale vietata qui
  DM.NO_CLAIM = 'SFIZ';          // queste zone non diventano territorio
  DM.HARD_ROAD = 'GLA';          // strada a costo doppio

  // ---- Truppe (4.1) ----
  // Velocità a terra per bioma (12.2, Lavico e Banchisa :2, Glaciale e Vulcanico senza malus).
  const SPD = {
    // Soldato a 1,5 cm (dicembre 2026): i biomi in proporzione, arrotondati al millimetro: per eccesso Deserto, Giungla,
    // Palude (0,45 → 0,5: sennò sarebbero lenti come prima rispetto alla Pianura), Tundra e Montagna (0,75 → 0,8);
    // per difetto Lavico e Banchisa (0,75 → 0,7), che sono terreni pericolosi
    S: { P: 1.5, D: .5, G: .5, L: .5, T: .8, M: .8, A: .6, H: 1.5, V: 1.5, Z: .7, I: .7 },
    T: { P: 1, D: .2, G: .2, L: .2, T: .5, M: .5, A: .2, H: 1, V: 1, Z: .5, I: .5 },
    C: { P: 4, D: 1, G: 1, L: .8, T: 2, M: 2, A: 1.3, H: 4, V: 4, Z: 2, I: 2 }
  };
  DM.TROOPS = {
    S: { name: 'Soldato', label: 'S', kind: 'land', range: 1.5, dmg: 70, hp: 100, land: SPD.S },   // gittata 1,5 cm (dicembre 2026; prima 1)
    N: { name: 'Nave', label: 'N', kind: 'sea', range: 3, dmg: 500, hp: 3500, sea: 3, river: 4, ice: 1.5 },
    // il Sottomarino: nascosto agli avversari (js/classic.js), va anche nei fiumi e nei laghi, niente flotte
    U: { name: 'Sottomarino', label: 'U', kind: 'sea', range: 3, dmg: 500, hp: 1500, sea: 3, river: 3, ice: 1.5 },
    E: { name: 'Elicottero', label: 'E', kind: 'air', range: 4, dmg: 500, hp: 2000, air: 4 },
    T: { name: 'Carrarmato', label: 'T', kind: 'land', range: 2, dmg: 1500, hp: 5000, land: SPD.T },
    C: { name: 'Carro', label: 'C', kind: 'land', range: 0, dmg: 0, hp: 10000, land: SPD.C },
    X: { name: 'Nave Carro', label: 'NC', kind: 'sea', range: 3, dmg: 100, hp: 10000, sea: 8, river: 0, ice: 6 },
    A: { name: 'Aereo Carro', label: 'AC', kind: 'air', range: 4, dmg: 100, hp: 15000, air: 12 }   // dicembre 2026: gittata 4 (prima 6: nessuno poteva rispondergli), vita 15.000; Nave Carro 10.000
  };
  DM.TROOP_KEYS = 'SNETUCXA';
  DM.MINE_GAP = 1;        // distanza minima tra due miniere (cm)
  DM.MOVES_PER_TURN = { C: 3, X: 2, A: 1 };   // mosse per turno (ognuna con tutta la velocità): Carro 3, Nave Carro 2, Aereo Carro 1; le altre truppe 1

  // 12.3 danno nei biomi (correzione: Carrarmato 1000 Deserto, 2200 Giungla).
  DM.BIOME_DMG = { S: { D: 50, G: 100 }, E: { D: 350, G: 800 }, T: { D: 1000, G: 2200 } };
  // 12.4 gittata x2 in Tundra (per le truppe che subiscono i biomi).
  DM.TUNDRA_RANGE = 'SET';
  DM.RANGE_BIOMES = 'T';
  // dicembre 2026: anche in Damamondo (non nel Classico) dall'alto si tira più lontano: Soldato e Carrarmato ×2 in Montagna, ×2,5 in Alta montagna
  DM.HIGH_RANGE = 'ST';
  DM.RANGE_MULT = {};      // in quei biomi la gittata si moltiplica per 2, o per questo numero (Antichità: Alta montagna ×2,5)   // dove vale la gittata doppia (nell'Antichità anche Montagna e Alta montagna)
  // 13.1 effetto dal secondo in poi: [deserto danno, giungla danno, tundra gittata, palude velocità]
  DM.BERRY_STACK = {
    S: [-20, 30, 1.5, -.1], T: [-500, 600, 2, -.1], C: [0, 0, 0, -.7], N: [-150, 250, 3, -.5], U: [-150, 250, 3, -.5],
    X: [-30, 50, 0, -1.5], E: [-150, 250, 4, -.7], A: [-30, 50, 6, -2.3]
  };
  DM.BURN = { S: 20, T: 500, C: 500 };   // 12.5 bruciatura per turno

  // 5.1 punti per il tetto di 100
  DM.FLEET_PTS = { N: 20, E: 15, X: 35, A: 60 };
  DM.LAND_PTS = { S: 1, E: 15, T: 20, C: 10, A: 60 };
  DM.ARMY_MAX = 100;
  DM.CARGO_CAP = { C: 20, X: 50, A: 100, N: 10, U: 5, E: 1, T: 1 };  // 6.1 punti cose (dicembre 2026: anche Nave 10, Sottomarino 5, Elicottero e Carrarmato 1)
  DM.TROOP_CAP = { N: 200, E: 4, T: 3, C: 4, X: 500, A: 500 };   // 6.1 punti truppa trasportabili
  DM.TROOP_VALUE = { S: 1, N: 1000, E: 15, T: 20, C: 10 };        // 6.2 (Nave Carro e Aereo Carro non si trasportano)

  // ---- Limiti per giro (3) – se un numero è in due intervalli vince il precedente ----
  // dicembre 2026: 2 movimenti già dal 3° giro (prima dal 5°); gli spari raddoppiano a ogni gradino: 1, 2, 4, 8 (prima 5 dal 16°)
  // nella Battaglia (🧪, js/battle.js) il limite è fisso: 8, 12 o 16 secondo la grandezza (DM.batLim)
  DM.moveLimit = r => DM.batLim || (r <= 2 ? 1 : r <= 10 ? 2 : r <= 15 ? 3 : r <= 20 ? 5 : 8);
  DM.shotLimit = r => DM.batLim || (r <= 10 ? 1 : r <= 15 ? 2 : r <= 20 ? 4 : 8);
  DM.LIMIT_STEPS = [[1, 2], [3, 10], [11, 15], [16, 20], [21, null]];   // i gradini (per la tabella delle Regole)

  // ---- Materiali ----
  DM.MATERIALS = ['carbone', 'rame', 'piombo', 'ferro', 'oro', 'argento', 'platino', 'diamanti',
    'titanio', 'uranio', 'petrolio', 'ossidiana', 'criolite'];
  DM.UNIT = { carbone: 't', rame: 't', piombo: 't', petrolio: 'l' };     // gli altri in kg
  DM.SYMBOL = { carbone: 'C', rame: 'Cu', piombo: 'Pb', ferro: 'Fe', oro: 'Au', argento: 'Ag',
    platino: 'Pt', diamanti: 'Di', titanio: 'Ti', uranio: 'U', petrolio: 'Pe', ossidiana: 'Os', criolite: 'Cr' };
  // 9.2 produzione di una miniera (= 1 punto cose, 6.3)
  DM.QTY = { carbone: 5, rame: 5, piombo: 10, ferro: 1000, oro: 100, argento: 500, platino: 200,
    diamanti: 50, titanio: 500, uranio: 20, petrolio: 500, ossidiana: 100, criolite: 100 };
  // 10 Banco: [lotto, prezzo]
  DM.BANK = { carbone: [1, 1e3], rame: [1, 1e3], piombo: [1, 1e3], ferro: [500, 3e3], oro: [100, 35e3],
    argento: [500, 25e3], platino: [100, 4e4], diamanti: [50, 4e4], titanio: [500, 5e3],
    uranio: [20, 3e4], petrolio: [500, 15e3], ossidiana: [100, 5e4], criolite: [100, 4e4] };
  // 9.1 minerale per bioma e dado
  DM.MINE_TABLE = {
    G: 'diamanti diamanti ferro ferro oro oro', D: 'diamanti diamanti oro oro petrolio petrolio',
    L: 'titanio titanio uranio uranio petrolio petrolio', T: 'titanio titanio titanio titanio oro criolite',
    M: 'argento argento argento ferro ferro platino', A: 'argento ferro ferro platino platino platino',
    P: 'carbone carbone rame rame piombo piombo', H: 'ferro diamanti diamanti criolite criolite criolite',
    V: 'oro ferro ferro ossidiana ossidiana ossidiana'
  };

  // ---- Oggetti che si tengono negli edifici ----
  DM.BERRIES = { deserto: 'D', giungla: 'G', palude: 'L', tundra: 'T' };
  DM.BERRY_OF_BIOME = { D: 'deserto', G: 'giungla', L: 'palude', T: 'tundra' };
  DM.POTIONS = { poz_stipendio: 'Stipendio+', poz_velocita: 'Velocità', poz_curacitta: 'Curacittà',
    poz_concime: 'Concime', poz_miglioracitta: 'Miglioracittà', poz_curatruppe: 'Curatruppe',
    poz_ignifuga: 'Ignifuga', poz_congela: 'Congelamento' };
  // Miglioramenti: si comprano in un edificio come le pozioni e si usano toccando la cosa da migliorare (già costruita)
  DM.UPGRADES = { upg_ponte: 'Miglioramento ponte', upg_muro: 'Miglioramento muro', upg_mina: 'Miglioramento mina' };
  // Tutto quello che può stare in un inventario, con i punti (6.3): quantità per 1 punto.
  DM.ITEMS = DM.MATERIALS.concat(['bomba', 'superbomba'],
    Object.keys(DM.BERRIES).map(b => 'bacca_' + b), Object.keys(DM.POTIONS), ['upg_ponte', 'upg_muro', 'upg_mina']);
  DM.PER_POINT = Object.assign({}, DM.QTY, { bomba: 1 / 40, superbomba: 1 / 100 });
  Object.keys(DM.BERRIES).forEach(b => { DM.PER_POINT['bacca_' + b] = 1; DM.UNIT['bacca_' + b] = '×'; });
  Object.keys(DM.POTIONS).concat(['upg_ponte', 'upg_muro', 'upg_mina']).forEach(k => { DM.PER_POINT[k] = 0.5; DM.UNIT[k] = '×'; });
  DM.UNIT.bomba = '×'; DM.UNIT.superbomba = '×';
  DM.MONEY_PER_POINT = 30000;
  DM.unitOf = m => DM.UNIT[m] || 'kg';
  // una quantità con la sua unità: i kg dalla tonnellata in su si scrivono «1 t e 200 kg» (4.000 kg = «4 t»)
  DM.fmtQty = (m, q) => {
    const u = DM.unitOf(m), f = DM.fmtN || (v => String(v));
    if (u === 't' && Math.abs(q - Math.round(q)) > .0005) return DM.fmtQty('ferro', Math.round(q * 1000));   // 👑 Regni: le miniere danno anche pezzi di tonnellata (0,4 t = «400 kg»; prima si leggeva «0 t»)
    if (u !== 'kg' || q < 1000) return f(q) + ' ' + u;
    const t = Math.floor(q / 1000 + 1e-9), k = Math.round(q - t * 1000);
    return f(t) + ' t' + (k ? ' e ' + f(k) + ' kg' : '');
  };

  // ---- Edifici (8) ----
  DM.BUILDING_HP = { cap: 2e4, citta: 1e4, acc: 5e3, porto: 5e3, aer: 5e3, col: 5e3, min: 5e3 };
  DM.SPAWN_R = { cap: 2, citta: 1, acc: 1, aer: 1 };   // fin dove si schierano le truppe di terra (cm)
  DM.SPAWNS = { cap: 'STCEU', citta: 'STCEU', acc: 'STCEU', porto: 'NXU', aer: 'AE', col: '', min: '' };   // il Sottomarino nasce in acqua entro 1 cm
  DM.INCOME = { cap: 40000, citta: 20000 };
  DM.CITY_MIN_MONEY = 5000;   // 7.2

  // Costi: lista di alternative {m: soldi, r: {materiale: quantità}}
  DM.COST = {
    S: [{ m: 5e3, r: { rame: 1, piombo: 1 } }],
    N: [{ m: 15e3, r: { petrolio: 500, rame: 3, piombo: 2 } }, { m: 15e3, r: { carbone: 5, rame: 3, piombo: 2 } }],
    E: [{ m: 75e3, r: { petrolio: 1000, ferro: 2000, piombo: 4 } }],
    T: [{ m: 125e3, r: { titanio: 1000, petrolio: 1500, piombo: 10 } }],
    U: [{ m: 2e4, r: { petrolio: 500, piombo: 1, rame: 5 } }, { m: 2e4, r: { petrolio: 500, piombo: 1, ferro: 500 } }],   // 20.000 (dicembre 2026; prima 10.000: nascosto e troppo conveniente)
    C: [{ m: 1e5, r: { titanio: 500, petrolio: 500 } }, { m: 1e5, r: { ferro: 2000, petrolio: 500 } }],
    X: [{ m: 2e5, r: { titanio: 1000, petrolio: 1000 } }, { m: 2e5, r: { ferro: 5000, petrolio: 1000 } }],
    A: [{ m: 5e5, r: { titanio: 2500, petrolio: 2500 } }, { m: 5e5, r: { ferro: 1e4, petrolio: 2500 } }],
    citta: [{ m: 5e4, r: { argento: 500, ferro: 200 } }, { m: 5e4, r: { platino: 200, ferro: 200 } }],
    acc: [{ m: 5e3, r: {} }],
    porto: [{ m: 5e3, r: { petrolio: 200, rame: 1, piombo: 2 } }],
    aer: [{ m: 15e3, r: { petrolio: 1000, titanio: 500 } }, { m: 15e3, r: { petrolio: 1000, ferro: 2000 } }],
    col: [{ m: 25e3, r: { ferro: 200, carbone: 2 } }],
    min: [{ m: 5e3, r: {} }],
    bomba: [{ m: 2e5, r: { uranio: 30 } }],
    superbomba: [{ m: 5e5, r: { uranio: 50 } }],
    ponte1: [{ m: 5e3, r: { ferro: 100 } }],   // un pezzo di ponte = 1 cm
    upg_ponte: [{ m: 5e3, r: { ferro: 100 } }],     // porta al liv. 2 un pezzo (1 cm) di un ponte già costruito
    muro: [{ m: 1e4, r: { ferro: 500 } }],          // un pezzo di muro (1 cm)
    upg_muro: [{ m: 5e4, r: { criolite: 200 } }],   // 5 miglioramenti di muro (solo con la criolite)
    mina: [{ m: 15e3, r: { ferro: 1000, piombo: 3 } }],   // nascosta agli avversari (va nella riserva)
    upg_mina: [{ m: 5e3, r: { ferro: 500, piombo: 2 } }],   // la mina già posata colpisce anche gli Elicotteri
    poz_congela: [{ m: 2e4, r: { criolite: 100 } }],
    poz_stipendio: [{ m: 5e4, r: { oro: 20 } }],
    poz_velocita: [{ m: 1e4, r: { argento: 100 } }],
    poz_curacitta: [{ m: 5e3, r: { platino: 50 } }, { m: 5e3, r: { argento: 100 } }],
    poz_concime: [{ m: 25e3, r: { carbone: 1, ferro: 100 } }],
    poz_miglioracitta: [{ m: 25e3, r: { diamanti: 50, platino: 100 } }, { m: 25e3, r: { diamanti: 50, argento: 200 } }],
    poz_curatruppe: [{ m: 15e3, r: { platino: 100 } }, { m: 15e3, r: { argento: 200 } }],
    poz_ignifuga: [{ m: 2e4, r: { ossidiana: 300 } }]
  };
  // Per cm di ponte, per pezzo di strada (max 5 cm)
  DM.BRIDGE_COST = { 1: { m: 5e3, r: { ferro: 100 } }, 2: { m: 1e4, r: { ferro: 200 } } };
  DM.BRIDGE_HP = { 1: 5e3, 2: 1e4 };
  DM.WALL = { hp: 3000, up: 500, max: 5 };   // mura: vita di un pezzo, vita in più se migliorato, lunghezza massima di un tratto
  DM.UPG_PACK = { upg_muro: 5 };              // quanti miglioramenti si ricevono per ogni acquisto
  DM.ROAD_COST = { m: 1e4, r: { ferro: 200, oro: 50 } };   // prima 2 t di ferro e 100 kg d'oro (deciso il 19-20 dicembre)
  DM.ROAD_PIECE = 5;

  DM.BOMB = {
    bomba: { dmg: 5000, range: 15, rangeAcc: 10, shots: 3, from: ['cap', 'citta', 'acc'] },
    superbomba: { dmg: 20000, range: 30, rangeAcc: 0, shots: 4,   // 4 spari (dicembre 2026: dal 16° giro il limite è 4)
                   from: ['cap', 'citta'], radius: .75, radR: .75, radTurns: 5, radDmg: 100 }   // colpisce tutto nell'area radioattiva: 1,5 cm di diametro, 5 giri, 100 danni a turno
  };
  DM.BERRY_RANGE = { cap: 15, citta: 15, acc: 10 };

  DM.NAMES = Object.assign({
    cap: 'Capitale', citta: 'Città', acc: 'Accampamento', porto: 'Porto', aer: 'Aeroporto',
    col: 'Coltivazione', min: 'Miniera', ponte1: 'Pezzo di ponte liv. 1', ponte2: 'Pezzo di ponte liv. 2', bomba: 'Bomba', superbomba: 'Superbomba', mina: 'Mina', muro: 'Pezzo di muro',
    upg_ponte: 'Miglioramento ponte', upg_muro: 'Miglioramento muro', upg_mina: 'Miglioramento mina'
  }, DM.POTIONS);
  // il nome di una truppa (o = di chi è; senza o, di chi gioca adesso): con i "nomi a tema" di un kit cambia (js/trophies.js)
  DM.trName = (t, o) => DM.TROOPS[t] ? (t === 'E' && DM.planeEra && DM.planeEra(DM.game) ? 'Aereo' : DM.TROOPS[t].name) : t;   // macchina del tempo: prima del 1950 l'Elicottero è un Aereo
  // femminile? (per scrivere "creata", "schierata"…)
  DM.FEM = { N: true, X: true };
  DM.trFem = (t, o) => !!DM.FEM[t];
  DM.agr = (t, o, w) => w + (DM.trFem(t, o) ? 'a' : 'o');   // DM.agr('N', o, 'creat') → "creata"
  DM.nameOf = k => DM.TROOPS[k] ? DM.trName(k) : (DM.NAMES[k] || (k.startsWith('bacca_') ? 'Bacca ' + k.slice(6) : k));

  // ---- Kit di partenza (2) ----
  DM.KITS = [
    { name: 'Tribù', money: 250000, S: 5, N: 1, E: 0, acc: 5, citta: 0, porto: 12, min: 0, aer: 0, ponte1: 1 },
    { name: 'Minatori', money: 10000, S: 5, N: 1, E: 0, acc: 0, citta: 0, porto: 7, min: 5, aer: 0, materials: true },
    { name: 'Mercanti', money: 650000, S: 0, N: 1, E: 0, acc: 0, citta: 1, porto: 7, min: 0, aer: 0 },
    { name: 'Navigatori', money: 20000, S: 7, N: 1, E: 1, X: 1, acc: 3, citta: 0, porto: 12, min: 0, aer: 1 },
    { name: 'Maghi', money: 50000, S: 5, N: 1, E: 0, acc: 1, citta: 0, porto: 2, min: 2, aer: 0, potions: true, diceChoice: 2 }
  ];
  DM.PLAYER_COLORS = ['#c0392b', '#2563a8', '#2e8b57', '#d98c1f', '#8e44ad', '#16a2b8', '#6d4c41', '#c2185b'];   // gli ultimi due: per gli scenari con 8 stati
  DM.MAX_PLAYERS = 6;
  DM.capitalMinDist = np => np <= 2 ? 12 : 8;   // deciso il 22 dicembre (prima 15 e 10); sotto gli 8 un Elicottero colpirebbe una Capitale alla prima mossa
})(globalThis.DM = globalThis.DM || {});
