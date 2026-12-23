// Damamondo – la modalità Polvere da sparo (1600–1850).
// Moschettieri, Granatieri, Ussari, Cannoni e la Mongolfiera (l'unica che vola: non spara, ma fa tirare più lontano chi le sta vicino);
// sul mare Fregate (vanno anche nei fiumi e possono andare all'arrembaggio), Vascelli di linea e Galeoni da carico.
// La Capitale si chiama Reggia. Materiali come nell'Antichità, più il piombo (per le palle dei moschetti).
// La Bomba diventa i Razzi, la Superbomba la Polveriera (senza radioattività).
// Regole nuove (in combat.js, troops.js e qui sotto):
//  - il Granatiere (splash): ogni granata colpisce 2 truppe del gruppo nemico;
//  - il quadrato (square): un gruppo con almeno 3 Moschettieri prende metà danno dagli Ussari (cav);
//  - il Vascello di linea (vsSea): danno doppio alle navi;
//  - la Mongolfiera (spotter): le tue truppe entro 1,5 cm tirano 1 cm più lontano; vede i tesori da 3 cm;
//  - l'arrembaggio (board): la Fregata prende una nave nemica entro 0,5 cm con meno di 1/3 della vita;
//  - i tesori: 5 forzieri sulla mappa, ognuno in un cerchio tratteggiato di 5 cm di diametro;
//  - carte: polvere bagnata (gun a metà danno), vento (Mongolfiera a metà, navi più veloci), epidemia.
// Funziona come l'Antichità e il Medioevo: DM.setMode('polvere') cambia sul posto le tabelle; la modalità sta in G.map.opts.mode.
(function (DM) {
  'use strict';
  const clone = o => JSON.parse(JSON.stringify(o));
  // velocità a terra: [Pianura, Deserto, Giungla, Palude, Tundra, Montagna, Alta montagna]; Glaciale e Vulcanico come la Pianura,
  // Lavico e Banchisa la metà (al millimetro, per difetto)
  const land = (P, D, G, L, T, M, A) => ({ P, D, G, L, T, M, A, H: P, V: P, Z: Math.floor(P * 5 + 1e-9) / 10, I: Math.floor(P * 5 + 1e-9) / 10 });
  const SPD = {
    S: land(1.5, .5, .5, .5, .8, .8, .6),     // il moschettiere
    R: land(1.2, .4, .4, .4, .7, .7, .5),     // il granatiere: le granate pesano
    K: land(3, 1, .6, .4, 1.5, .8, .4),       // l'ussaro: cavalleria leggera
    P: land(.6, .2, .1, .1, .3, .2, .1),      // il cannone
    C: land(3, .8, .8, .6, 1.5, 1.5, 1)       // il carro coi cavalli
  };
  // gun: arma da fuoco (la polvere bagnata la dimezza); square: fa il quadrato contro la cavalleria; splash: quante truppe colpisce
  // ogni colpo; cav: cavalleria (il quadrato la dimezza); spotter: entro quanti cm fa tirare più lontano; board: l'arrembaggio;
  // vsSea: danno moltiplicato contro le navi; bridgeHit: può colpire i ponti. Gli altri come nel Medioevo.
  const TROOPS = {
    S: { name: 'Moschettiere', label: 'Mo', kind: 'land', range: 1.5, dmg: 90, hp: 120, land: SPD.S, gun: true, square: true },
    R: { name: 'Granatiere', label: 'Gr', kind: 'land', range: 1, dmg: 120, hp: 150, land: SPD.R, solo: true, splash: 2 },
    K: { name: 'Ussaro', label: 'Us', kind: 'land', range: .5, dmg: 180, hp: 220, land: SPD.K, melee: true, solo: true, cav: true, plural: 'Ussari' },
    P: { name: 'Cannone', label: 'Cn', kind: 'land', range: 4, dmg: 500, hp: 800, land: SPD.P, siege: 2500 / 500, mech: true, gun: true, area: { len: 2, w: 1 } },   // area: un ovale di 1 × 2 cm dietro il bersaglio, nella direzione del tiro (la palla rimbalza)   // 500 alle truppe, 2.500 agli edifici
    B: { name: 'Mongolfiera', label: 'Mf', kind: 'air', range: 0, dmg: 0, hp: 300, air: 2, solo: true, spotter: 1.5, mech: true },
    C: { name: 'Carro coi cavalli', label: 'C', kind: 'land', range: 0, dmg: 0, hp: 3000, land: SPD.C, mech: true },
    N: { name: 'Fregata', label: 'Fr', kind: 'sea', range: 2.5, dmg: 400, hp: 2500, sea: 4, river: 2, ice: 1, mech: true, gun: true, board: true },
    V: { name: 'Vascello di linea', label: 'Vl', kind: 'sea', range: 3, dmg: 800, hp: 5000, sea: 2.5, river: 0, ice: 1, mech: true, gun: true, vsSea: 2, bridgeHit: true },
    X: { name: 'Galeone da carico', label: 'Ga', kind: 'sea', range: 0, dmg: 0, hp: 8000, sea: 3, river: 0, ice: 2, mech: true }
  };
  DM.POLVERE_TROOPS = TROOPS;

  // ---- le tabelle della modalità ----
  const N = DM.MODE_TABLES.normale.T, M = clone(N);
  M.TROOPS = clone(TROOPS);
  const cost = (m, r) => [{ m, r: r || {} }];
  M.COST = Object.assign({}, clone(N.COST), {
    S: cost(7000, { ferro: 100, piombo: 1 }),
    R: cost(9000, { piombo: 1, carbone: 1 }),
    K: cost(12000, { ferro: 300 }),
    P: cost(45000, { ferro: 1000, carbone: 2 }),
    B: cost(30000, { argento: 50 }),
    C: cost(25000, { legno: 1200 }),
    N: cost(20000, { legno: 3000, piombo: 1 }),
    V: cost(60000, { legno: 8000, ferro: 1000 }),
    X: cost(50000, { legno: 8000 }),
    porto: cost(5000, { legno: 2000, ferro: 100 }),
    ponte1: cost(5000, { legno: 400 }),         // il ponte di legno
    upg_ponte: cost(5000, { pietra: 1 }),       // il ponte di pietra (liv. 2)
    muro: cost(10000, { pietra: 5 }),           // le mura di pietra
    bomba: cost(40000, { carbone: 2, ferro: 500 }),          // Razzi
    superbomba: cost(400000, { carbone: 20, oro: 300 })      // Polveriera
  });
  ['E', 'T', 'U', 'A', 'aer', 'mina', 'upg_mina'].forEach(k => { delete M.COST[k]; });
  M.SPAWNS = { cap: 'SRKPBC', citta: 'SRKPBC', acc: 'SRKPC', porto: 'NVX', aer: '', col: '', min: '' };
  M.UPGRADES = { upg_ponte: 'Miglioramento ponte', upg_muro: 'Miglioramento muro' };
  // Razzi: colpiscono tutto entro 0,5 cm; Polveriera: come la Superbomba, ma senza radioattività
  M.BOMB = {
    bomba: { dmg: 1500, range: 10, rangeAcc: 6, shots: 3, from: ['cap', 'citta', 'acc'], area: .5 },
    superbomba: { dmg: 15000, range: 30, rangeAcc: 0, shots: 4, from: ['cap', 'citta'], radius: .75, noRad: true }
  };
  M.KITS = [
    { name: 'Tribù', money: 250000, S: 3, R: 1, K: 1, N: 1, acc: 5, citta: 0, porto: 12, min: 0, aer: 0, ponte1: 1 },
    { name: 'Minatori', money: 10000, S: 3, R: 2, N: 1, acc: 0, citta: 0, porto: 7, min: 5, aer: 0, materials: true },
    { name: 'Mercanti', money: 650000, S: 0, N: 1, acc: 0, citta: 1, porto: 7, min: 0, aer: 0 },
    { name: 'Navigatori', money: 20000, S: 5, R: 2, K: 1, N: 1, X: 1, acc: 3, citta: 0, porto: 12, min: 0, aer: 0 },
    { name: 'Maghi', money: 50000, S: 3, R: 2, N: 1, acc: 1, citta: 0, porto: 2, min: 2, aer: 0, potions: true, diceChoice: 2 }
  ];
  // negli scenari della Macchina del tempo (1756, 1812, 1860, 1861) la guerra è già cominciata: mosse e spari a 8 dal primo giro
  const N0 = DM.MODE_TABLES.normale.S;
  DM.MODE_TABLES.polvere = { T: M, S: Object.assign({}, N0, { moveLimit: r => DM.scenOn ? Math.max(8, N0.moveLimit(r)) : N0.moveLimit(r), shotLimit: r => DM.scenOn ? Math.max(8, N0.shotLimit(r)) : N0.shotLimit(r) }) };
  DM.isPolvere = () => DM.mode === 'polvere';

  // ---- le altre tabelle (come nell'Antichità, più il piombo) ----
  const AX = DM.EXTRA_TABLES.antica, PX = clone(AX);
  Object.assign(PX, {
    TROOP_KEYS: 'SRKPBCNVX',
    TUNDRA_RANGE: 'SRP',   // chi tira da lontano: gittata doppia in Tundra e Montagna, ×2,5 in Alta montagna
    // danno in Deserto e Giungla (circa ×0,7 e ×1,4, alla decina)
    BIOME_DMG: { S: { D: 60, G: 130 }, R: { D: 80, G: 170 }, K: { D: 130, G: 250 }, P: { D: 210, G: 420 } },
    // effetto dal secondo in poi: [deserto danno, giungla danno, tundra gittata, palude velocità]
    BERRY_STACK: { S: [-20, 30, .5, -.1], R: [-30, 40, .5, -.1], K: [-40, 60, 0, -.2], P: [-60, 100, 2, -.05], B: [0, 0, 0, 0], C: [0, 0, 0, -.3],
      N: [-100, 150, 0, -.4], V: [-200, 300, 0, -.4], X: [0, 0, 0, -1] },
    BURN: { S: 20, R: 20, K: 30, P: 300, B: 300, C: 300 },
    FLEET_PTS: { N: 20, V: 40, X: 35 },
    LAND_PTS: { S: 1, R: 1, K: 2, P: 10, B: 10, C: 10 },
    CARGO_CAP: { C: 20, X: 50, N: 10, V: 10 },
    TROOP_CAP: { N: 10, V: 20, C: 4, X: 50 },
    TROOP_VALUE: { S: 1, R: 1, K: 2, P: 10, C: 10 },   // la Mongolfiera non si trasporta
    MOVES_PER_TURN: { C: 3, X: 2 },
    MATERIALS: ['carbone', 'rame', 'piombo', 'legno', 'pietra', 'ferro', 'oro', 'argento', 'platino', 'diamanti', 'ossidiana', 'criolite'],
    MINE_TABLE: Object.assign({}, AX.MINE_TABLE, {
      P: 'carbone carbone piombo piombo legno legno', D: 'diamanti oro oro rame piombo pietra',
      M: 'argento argento ferro piombo legno pietra'
    }),
    FEM: { N: true, B: true }
  });
  PX.ITEMS = PX.MATERIALS.concat(AX.ITEMS.filter(k => !AX.MATERIALS.includes(k)));
  Object.assign(PX.NAMES, { bomba: 'Razzi', superbomba: 'Polveriera', cap: 'Reggia' });
  DM.EXTRA_TABLES.polvere = PX;
  DM.OLD_MODES.push('polvere');
  DM.PLURAL_BOMB = { polvere: true };   // «Razzi» è plurale: «Razzi creati»

  // ---- le carte degli eventi: come nel gioco normale, ma 6 parlano delle cose della Polvere da sparo ----
  const fino = (G, k, text) => { G.events.push({ k, until: G.round + 3 }); return text + ' fino al giro ' + (G.round + 2) + '.'; };
  const T5 = 'È passato un po’ di tempo…';
  const NEW = {
    pioggia: { fx: 'pioggia', title: T5, text: '…piove a dirotto e la polvere da sparo si bagna: per 3 giri Moschettieri, Cannoni, Fregate e Vascelli fanno metà danno.', play: G => fino(G, 'bagnata', 'Moschettieri, Cannoni, Fregate e Vascelli a metà danno') },
    vento: { fx: 'vento', title: T5, text: '…c’è un vento fortissimo: per 3 giri la Mongolfiera va a metà velocità, ma le navi a vela vanno una volta e mezza più veloci.', play: G => fino(G, 'vento', 'Mongolfiere a metà velocità, navi ×1,5') },
    tempesta: { fx: 'tempesta', title: T5, text: '…il mare è in tempesta: per 3 giri Fregate, Vascelli e Galeoni vanno a metà velocità.', play: G => fino(G, 'tempesta', 'Fregate, Vascelli e Galeoni a metà velocità') },
    nebbia: { fx: 'nebbia', title: T5, text: '…c’è una nebbia fitta: per 3 giri nessuno può lanciare Razzi, Polveriere e bacche.', play: G => fino(G, 'nebbia', 'Niente Razzi, Polveriere e bacche') },
    meteoriti: { fx: 'meteoriti', title: T5, text: '…c’è una pioggia di meteoriti, ricchi di metalli e di pietra: per 3 giri Cannoni, Mongolfiere, Carri coi cavalli e navi costano metà soldi e metà materiali, ma il Banco paga la metà i metalli e la pietra.', play: G => fino(G, 'meteoriti', 'Cannoni, Mongolfiere, Carri e navi a metà prezzo, metalli e pietra pagati la metà') }
  };
  const epi = DM.CARDS_NORMAL.giri10.find(c => c.fx === 'epidemia');
  NEW.epidemia = { fx: 'epidemia', title: T5, text: '…un’epidemia di vaiolo: in ogni esercito muore il 10% di Moschettieri, Granatieri e Ussari.',
    play: (...a) => epi.play(...a).replace(' Soldato muore.', ' combattente muore.').replace(' Soldati muoiono.', ' combattenti muoiono.') };
  DM.CARDS_POLVERE = {};
  Object.keys(DM.CARDS_NORMAL).forEach(d => { DM.CARDS_POLVERE[d] = DM.CARDS_NORMAL[d].map(c => NEW[c.fx] || c); });
  DM.MODE_CARDS.polvere = DM.CARDS_POLVERE;
  DM.PLAGUE_KEYS.polvere = 'SRK';          // chi muore con l'epidemia
  DM.METEOR_KEYS.polvere = 'PBCNVX';       // chi costa la metà con i meteoriti

  // ---- l'arrembaggio: la Fregata prende una nave nemica ferita ----
  DM.RAID_R = .5;
  const foeOf = (G, o) => o !== G.p && !(DM.allied && DM.allied(G, G.p, o)) && !(DM.noWar && DM.noWar(G, G.p, o));   // (🧪 senza guerra niente arrembaggio)
  const maxHp = u => u.mx || DM.TROOPS[u.t].hp;
  const boarders = (G, A) => A.filter(v => DM.TROOPS[v.t].board && !v.carried);
  // la nave nemica che si può prendere (la più vicina a una Fregata dell'esercito), se c'è
  DM.raidTarget = function (G, u) {
    const F = boarders(G, DM.armyOf(G, u));
    let best = null, bd = Infinity;
    G.units.forEach(v => {
      if (v.carried || DM.TROOPS[v.t].kind !== 'sea' || !foeOf(G, v.o) || v.hp * 3 >= maxHp(v)) return;
      F.forEach(f => { const d = Math.hypot(f.x - v.x, f.y - v.y); if (d <= DM.RAID_R + 1e-9 && d < bd) { bd = d; best = v; } });
    });
    return best;
  };
  DM.canRaid = (G, u) => !!u && boarders(G, DM.armyOf(G, u)).length > 0;
  DM.raidError = function (G, u) {
    if (!u || u.o !== G.p) return 'Seleziona prima una tua Fregata.';
    const A = DM.armyOf(G, u);
    if (u.carried) return 'Chi è a bordo non può andare all’arrembaggio.';
    if (!boarders(G, A).length) return 'All’arrembaggio ci va solo la Fregata.';
    if (G.shots >= DM.shotLimit(G.round)) return 'Limite di spari raggiunto per questo giro (' + DM.shotLimit(G.round) + '): l’arrembaggio conta come uno sparo.';
    if (A.some(v => v.s)) return 'Ha già sparato in questo turno.';
    if (DM.frozenError && DM.frozenError(G, A)) return DM.frozenError(G, A);
    if (!DM.raidTarget(G, u)) return 'Serve una nave nemica entro ' + String(DM.RAID_R).replace('.', ',') + ' cm con meno di 1/3 della vita.';
    return '';
  };
  DM.raid = function (G, u) {
    const err = DM.raidError(G, u);
    if (err) return err;
    const A = DM.armyOf(G, u), v = DM.raidTarget(G, u), was = v.o;
    const gone = G.units.filter(w => w.carried === v.id);   // l'equipaggio e le truppe a bordo si buttano in mare e scappano a nuoto
    G.units = G.units.filter(w => !gone.includes(w));
    const og = v.g;
    v.o = G.p; v.g = 0; v.an = 0; v.s = true; v.m = true; v.mc = 9; delete v.bf; delete v.dd; delete v.vp;
    if (og) { const r = G.units.filter(w => w.g === og); if (r.length < 2) r.forEach(w => { w.g = 0; w.an = 0; }); }
    A.forEach(w => { w.s = true; });
    G.shots++;
    const car = v.cg && DM.cargoPts && DM.cargoPts(v.cg) > 0;
    const war = DM.breakPeace ? DM.breakPeace(G, G.p, was) : '';
    return '⚓ All’arrembaggio! ' + DM.trName(v.t, G.p) + ' di ' + G.names[was] + ' ora è ' + (DM.trFem(v.t, G.p) ? 'tua' : 'tuo') + (car ? ', con tutto il carico' : '') + '.' +
      (gone.length ? ' ' + gone.length + (gone.length === 1 ? ' truppa a bordo scappa' : ' truppe a bordo scappano') + ' a nuoto.' : '') + war;
  };

  // ---- i tesori: forzieri nascosti in un cerchio tratteggiato (diametro 5 cm) ----
  DM.TREASURE = { n: 5, circle: 2.5, find: .5, see: 3, far: 8, money: [20000, 50000] };
  // si mettono quando comincia la partita (dopo le Reggie): sulla terra, lontano dalle Reggie e tra loro
  DM.placeTreasures = function (G) {
    const C = DM.TREASURE, W = DM.W, H = DM.H;
    const caps = G.sites.filter(s => s.k === 'cap'), out = [];
    const ok = (x, y) => { const b = DM.bAt(G, x, y); return !!b && !DM.WATER.includes(b) && !'ZI'.includes(b); };
    for (let tries = 0; tries < 4000 && out.length < C.n; tries++) {
      const x = 1 + DM.rand() * (W - 2), y = 1 + DM.rand() * (H - 2);
      if (!ok(x, y) || caps.some(s => Math.hypot(s.x - x, s.y - y) < C.far) || out.some(t => Math.hypot(t.x - x, t.y - y) < 2 * C.circle + 1)) continue;
      // il centro del cerchio è spostato a caso: il forziere non sta in mezzo
      const a = DM.rand() * Math.PI * 2, r = Math.sqrt(DM.rand()) * (C.circle - .3);
      const mat = DM.rand() < .5 ? ['oro', 100 + 50 * Math.floor(DM.rand() * 3)] : ['argento', 200 + 100 * Math.floor(DM.rand() * 4)];
      out.push({ id: out.length + 1, x, y, cx: x + Math.cos(a) * r, cy: y + Math.sin(a) * r, mon: 1e3 * Math.round((C.money[0] + DM.rand() * (C.money[1] - C.money[0])) / 1e3), mat: mat[0], q: mat[1], seen: [] });
    }
    G.treasures = out;
    return out.length;
  };
  // dopo ogni mossa: chi passa vicino al forziere lo prende; la Mongolfiera lo vede (solo per il suo padrone)
  DM.checkTreasures = function (G) {
    if (!G.treasures || !G.treasures.length) return '';
    const C = DM.TREASURE;
    let msg = '';
    G.treasures.slice().forEach(t => {
      G.units.forEach(u => {
        if (u.carried || !G.treasures.includes(t)) return;
        const d = Math.hypot(u.x - t.x, u.y - t.y), k = DM.TROOPS[u.t].kind;
        if (k === 'air') { if (DM.TROOPS[u.t].spotter && d <= C.see + 1e-9 && !t.seen.includes(u.o)) t.seen.push(u.o); return; }
        if (d > C.find + 1e-9) return;
        G.treasures = G.treasures.filter(z => z !== t);
        const home = DM.capitalOf(G, u.o) || DM.sitesOf(G, u.o).filter(DM.isCityLike)[0] || DM.sitesOf(G, u.o)[0];
        if (home) { home.inv.mon += t.mon; home.inv.mat[t.mat] = (home.inv.mat[t.mat] || 0) + t.q; }
        const what = DM.fmtN(t.mon) + ' soldi e ' + DM.fmtQty(t.mat, t.q) + ' ' + t.mat;
        const text = G.names[u.o] + ' ha trovato un tesoro: ' + what + (home ? ', portati istantaneamente ' + (home.k === 'cap' ? 'nella Reggia' : 'in ' + DM.nameOf(home.k)) : '') + '!';
        msg += ' 💰 ' + (DM.addNews ? DM.addNews(G, '💰', text) : text);
        if (DM.trophyEvent) DM.trophyEvent(G, 'treasure', { o: u.o });
      });
    });
    return msg;
  };
  // i forzieri che il giocatore o vede (la sua Mongolfiera ci è passata vicino, o quella di un alleato)
  DM.treasuresSeenBy = (G, o) => (G.treasures || []).filter(t => t.seen.some(p => p === o || (DM.allied && DM.allied(G, o, p))));

  // ---- il capitolo delle Regole: le tabelle si leggono con la modalità accesa ----
  DM.polvereRulesHTML = function () {
    const was = DM.mode;
    DM.setMode('polvere');
    try {
      const { art, box, table, ul, n, T, B, dec, cost, ...R } = DM.ruleBook('P'), C = DM.TREASURE;
      const sd = k => n(Math.round(T[k].dmg * T[k].siege));
      const note = { S: 'tira da lontano; fa il quadrato', R: 'ogni granata colpisce 2 truppe', K: 'corpo a corpo; veloce in Pianura', P: 'tira da lontano; ' + sd('P') + ' di danno a edifici, ponti e mura',
        B: 'vola; non spara; fa tirare più lontano; vede i tesori', C: 'trasporta', N: 'va anche nei fiumi; arrembaggio', V: 'danno doppio alle navi; può colpire i ponti', X: 'trasporta' };
      const where = k => T[k].kind === 'sea' ? 'Porto' : ['cap', 'citta', 'acc'].filter(s => DM.SPAWNS[s].includes(k)).map(s => ({ cap: 'Reggia', citta: 'Città', acc: 'Accampamento' })[s]).join(', ');
      return '<section class="rule" id="regP"><h3>💥 Modalità Polvere da sparo</h3>' +
        art('È l’epoca che va più o meno dal 1600 al 1850. La scegli in «Nuova partita», oppure nella stanza online, alla voce «Epoca». Valgono le regole di Damamondo, tranne dove questo capitolo dice altro.', 'Che cos’è') +
        art('Al posto di Soldati, Elicotteri e Carrarmati hai Moschettieri, Granatieri, Ussari e Cannoni; l’unica che vola è la Mongolfiera. Sottomarini, Aerei, Aeroporti e mine non ci sono. In mare navigano Fregate, Vascelli di linea e Galeoni da carico, e il Carro lo tirano i cavalli. La Capitale si chiama <b>Reggia</b>, con le stesse regole di sempre.', 'Le truppe') +
        R.troops(note) +
        '<h4>Costi</h4>' + table(['Truppa', 'Costo', 'Dove si compra'], DM.TROOP_KEYS.split('').map(k => [T[k].name, cost(k), where(k)])) +
        R.speeds() +
        art('La Mongolfiera fa ' + dec(T.B.air) + ' cm per turno dappertutto, anche sopra mare e montagne, ma su Lavico e Banchisa non atterra. La Fregata fa ' + dec(T.N.sea) + ' cm in mare e ' + dec(T.N.river) + ' su fiumi e laghi. Vascello di linea (' + dec(T.V.sea) + ' cm) e Galeone (' + dec(T.X.sea) + ' cm) vanno solo in mare.', 'Chi vola e chi naviga') +
        '<h4>Gittata nei biomi</h4>' +
        art(R.shooters() + ', che tirano da lontano, hanno la gittata <b>doppia in Tundra e in Montagna</b> e <b>×' + dec(DM.RANGE_MULT.A) + ' in Alta montagna</b>, arrotondata per difetto al millimetro. All’Ussaro, che combatte corpo a corpo, non cambia niente.', 'Tirare più lontano') +
        R.ranges() + R.damages() + R.points() + R.fire() +
        '<h4>Regole particolari</h4>' +
        art('Ogni granata del Granatiere colpisce <b>2 truppe</b> dello stesso esercito, o di quelle dentro un edificio, con ' + n(T.R.dmg) + ' di danno a testa. Se il nemico è da solo ne colpisce una.', 'Le granate') +
        art('Un esercito con <b>almeno 3 Moschettieri</b> fa il quadrato, e vale anche per chi sta dentro un edificio: gli Ussari gli fanno <b>metà danno</b> (' + n(T.K.dmg / 2) + ' invece di ' + n(T.K.dmg) + ').', 'Il quadrato') +
        art('Il Vascello di linea fa <b>danno doppio alle navi</b>, cioè ' + n(T.V.dmg * T.V.vsSea) + ' a colpo. Come la Fregata, può colpire i ponti.', 'Il Vascello di linea') +
        art('La palla del Cannone fa ' + n(T.P.dmg) + ' di danno alle truppe e ' + sd('P') + ' a edifici, mura e ponti. I ponti li puoi colpire con Cannoni, Fregate, Vascelli, Razzi e Polveriere.', 'Cannone e assedio') +
        R.walls() +
        art('La Mongolfiera non spara, ma guida il tiro degli altri: le tue truppe che tirano da lontano, se stanno entro <b>' + dec(T.B.spotter) + ' cm</b> da lei, arrivano <b>1 cm più in là</b> (un Moschettiere ' + dec(T.S.range + 1) + ' cm invece di ' + dec(T.S.range) + '). Due Mongolfiere vicine non raddoppiano l’effetto.', 'La Mongolfiera') +
        art('Se ti distruggono un Cannone, un Carro coi cavalli o una nave, un Moschettiere si salva, purché ci sia terra vicino. Le altre truppe non lasciano nessuno.', 'Chi si salva') +
        '<h4>⚓ L’arrembaggio</h4>' +
        art('Una Fregata, da sola o in una flotta, può andare <b>all’arrembaggio</b> invece di sparare. Serve una nave nemica entro <b>' + dec(DM.RAID_R) + ' cm</b> che abbia <b>meno di 1/3 della sua vita</b>; poi premi ⚓ Abborda. Conta come lo sparo del turno.', 'Come si fa') +
        art('La nave diventa tua con la vita che le resta e con tutto il carico, soldi e materiali. Le truppe che erano a bordo si buttano in mare, scappano a nuoto e spariscono dalla partita. In questo turno la nave presa non si muove e non spara.', 'Il bottino') +
        box('ex', 'Un Vascello nemico è sceso a ' + n(1500) + ' di vita su ' + n(T.V.hp) + ', meno di 1/3. La tua Fregata gli arriva a 0,4 cm e tu premi ⚓ Abborda: adesso il Vascello è tuo, carico compreso.') +
        '<h4>💰 I tesori</h4>' +
        art('Quando comincia la partita il gioco nasconde ' + C.n + ' forzieri, ad almeno ' + C.far + ' cm dalle Reggie. Sulla mappa tutti vedono solo un <b>cerchio tratteggiato di ' + dec(C.circle * 2) + ' cm di diametro</b> per ogni forziere, che sta in un punto a caso lì dentro, non per forza in mezzo.', 'Dove sono') +
        art('Lo prende la prima truppa di terra che ci passa a <b>' + dec(C.find) + ' cm</b>, o la prima nave se è sulla costa. Dentro ci sono da ' + n(C.money[0]) + ' a ' + n(C.money[1]) + ' soldi e un po’ d’oro o d’argento, che arrivano istantaneamente nella Reggia. Il forziere sparisce per tutti, e un avviso dice chi l’ha trovato.', 'Chi lo prende') +
        art('La Mongolfiera vede il punto esatto da <b>' + dec(C.see) + ' cm</b>. Da quel momento tu e i tuoi alleati trovate il forziere segnato sulla mappa con 💰, però a prenderlo deve andarci una truppa.', 'Cercarli dall’alto') +
        '<h4>Razzi e Polveriera</h4>' +
        table(['Arma', 'Danno', 'Gittata', 'Effetto', 'Costo'], [
          ['🚀 Razzi (al posto della Bomba)', n(B.bomba.dmg), B.bomba.range + ' cm da Reggia o Città, ' + B.bomba.rangeAcc + ' cm da un Accampamento', 'i razzi alla Congreve colpiscono tutto entro ' + dec(B.bomba.area) + ' cm; valgono ' + B.bomba.shots + ' spari', cost('bomba')],
          ['🛢️ Polveriera (al posto della Superbomba)', n(B.superbomba.dmg), B.superbomba.range + ' cm da Reggia o Città', 'colpisce tutto entro ' + dec(B.superbomba.radius) + ' cm; non lascia l’area radioattiva; vale ' + B.superbomba.shots + ' spari', cost('superbomba')]]) +
        '<h4>Materiali e miniere</h4>' +
        art('Le miniere danno <b>legno</b> e <b>pietra</b>, come nell’Antichità, e non trovi titanio, uranio e petrolio. Il <b>piombo</b> invece c’è, e ti serve per Moschettieri, Granatieri e Fregate.', 'Materiali') +
        R.mines(['legno', 'pietra', 'piombo']) +
        '<h4>Edifici, ponti, mura e strade</h4>' +
        art('Cambiano solo i prezzi qui sotto. Tutto il resto costa come nel gioco normale.', 'Prezzi') + R.prices() +
        '<h4>Kit di partenza</h4>' + R.kits() +
        art('In più ogni kit ha la Reggia e un Carro coi cavalli. L’Aeroporto gratis non c’è.', 'Uguale per tutti') +
        R.cards('delle cose di quest’epoca') +
        '<h4>Macchina del tempo</h4>' +
        art('Quattro scenari si giocano con le regole della Polvere da sparo, e gli eserciti di partenza hanno anche Ussari, Cannoni, Granatieri e Vascelli:', 'Gli scenari') +
        ul(['<b>Europa 1756.</b> Comincia la guerra dei Sette anni. La mappa è quella grande, 90 × 63 cm, dalla Manica a San Pietroburgo e da Milano a Stoccolma, con le capitali vere: Londra, Parigi, Vienna, Berlino, Dresda, Stoccolma e San Pietroburgo. Le fortezze famose (Magdeburgo, Schweidnitz, Colberg, Königsberg, Praga, Olmütz e Dresda) partono con le loro mura. La Mongolfiera non c’è ancora, perché il primo volo è del 1783.',
          '<b>Europa 1812.</b> Napoleone entra in Russia con la Grande Armata, mentre in Spagna avanzano gli Inglesi di Wellington, che hanno i Razzi.',
          '<b>Italia 1860.</b> Garibaldi sbarca a Marsala con i Mille.', '<b>Secessione 1861.</b> Il Nord contro il Sud degli Stati Uniti; l’Unione ha la Mongolfiera.']) +
        art('Valgono anche le regole della Macchina del tempo: <b>8 mosse e 8 spari</b> dal primo giro, 3 mesi per ogni giro, obiettivi segreti. Tesori nascosti non ce ne sono, e le invenzioni moderne (mine, Sottomarini, aerei) non arrivano.', 'Come si giocano') +
        (DM.mountainRules ? DM.mountainRules('polvere', art) : '') +
        box('imp', 'Gli stili delle truppe che vinci con i trofei nella Polvere da sparo non si vedono: ogni truppa ha già il suo disegno.') + '</section>';
    } finally { DM.setMode(was); }
  };
})(globalThis.DM = globalThis.DM || {});
