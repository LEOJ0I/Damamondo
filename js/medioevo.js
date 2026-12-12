// Damamondo – la modalità Medioevo, con la magia.
// Niente cose moderne: Fanti, Balestrieri, Cavalieri in armatura, Trabucchi, Arieti, Maghi e il Drago (l'unica truppa che vola);
// sul mare Drakkar (vanno anche nei fiumi) e Cocche; il Carro è tirato dai cavalli. Niente Sottomarini, Aeroporti e mine.
// Materiali come nell'Antichità (legno e pietra; niente titanio, uranio, piombo e petrolio).
// La Bomba diventa la Pioggia di fuoco, la Superbomba la Pioggia di meteore (senza radioattività).
// Regole nuove (in combat.js, valgono per tutte le modalità che le usano):
//  - il Mago può curare invece di sparare (heal): +150 a ogni truppa tua o alleata entro 1 cm (le macchine no), doppio in Giungla;
//  - l'armatura del Cavaliere (armor): 30% di danno in meno da tutti, tranne dal Balestriere (bolt);
//  - il Balestriere fa danno doppio al Drago (vsAir); il Drago incendia quello che colpisce (burnHit);
//  - l'Ariete colpisce solo edifici, mura e ponti (siegeOnly); il Drago si compra solo nel Castello del Re, uno per giocatore (max).
// Funziona come l'Antichità: DM.setMode('medioevo') cambia sul posto le tabelle; la modalità sta in G.map.opts.mode.
(function (DM) {
  'use strict';
  const clone = o => JSON.parse(JSON.stringify(o));
  // velocità a terra: [Pianura, Deserto, Giungla, Palude, Tundra, Montagna, Alta montagna]; Glaciale e Vulcanico come la Pianura,
  // Lavico e Banchisa la metà (al millimetro, per difetto)
  const land = (P, D, G, L, T, M, A) => ({ P, D, G, L, T, M, A, H: P, V: P, Z: Math.floor(P * 5 + 1e-9) / 10, I: Math.floor(P * 5 + 1e-9) / 10 });
  const SPD = {
    S: land(1.2, .4, .4, .4, .7, .7, .5),     // il fante: spada e scudo, un po' più lento del Balestriere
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
  // burnHit: chi viene colpito brucia per 2 turni; max: quanti se ne possono avere; capOnly: si compra solo nella Capitale
  const TROOPS = {
    S: { name: 'Fante', label: 'Fa', kind: 'land', range: .5, dmg: 100, hp: 150, land: SPD.S, melee: true },
    F: { name: 'Balestriere', label: 'Ba', kind: 'land', range: 2.5, dmg: 90, hp: 90, land: SPD.F, solo: true, bolt: true, vsAir: 2 },
    K: { name: 'Cavaliere in armatura', label: 'Cv', kind: 'land', range: .5, dmg: 200, hp: 300, land: SPD.K, melee: true, solo: true, armor: .7 },
    P: { name: 'Trabucco', label: 'Tb', kind: 'land', range: 5, dmg: 150, hp: 600, land: SPD.P, siege: 2000 / 150, mech: true },   // 150 alle truppe, 2.000 agli edifici
    Q: { name: 'Ariete', label: 'At', kind: 'land', range: .5, dmg: 3000, hp: 2000, land: SPD.Q, melee: true, siege: 1, siegeOnly: true, mech: true },
    M: { name: 'Mago', label: 'Mg', kind: 'land', range: 2.5, dmg: 120, hp: 80, land: SPD.M, solo: true, magic: true, heal: 150, plural: 'Maghi' },
    // il Frate: solo negli scenari storici, al posto del Mago; non combatte, cura i feriti
    O: { name: 'Frate', label: 'Fr', kind: 'land', range: 0, dmg: 0, hp: 80, land: SPD.O, solo: true, heal: 150, plural: 'Frati' },
    E: { name: 'Drago', label: 'Dr', kind: 'air', range: 2, dmg: 600, hp: 4000, air: 4.5, solo: true, burnHit: 2, max: 1, capOnly: true },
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
    M: cost(20000, { argento: 50 }),
    O: cost(15000),
    E: cost(150000, { oro: 200, ossidiana: 50 }),   // l'ossidiana si trova solo nei vulcani: il Drago arriva dal vulcano
    C: cost(25000, { legno: 1200 }),
    N: cost(15000, { legno: 2500, ferro: 100 }),
    X: cost(50000, { legno: 8000 }),
    porto: cost(5000, { legno: 2000, ferro: 100 }),
    ponte1: cost(5000, { legno: 400 }),         // il ponte di legno
    upg_ponte: cost(5000, { pietra: 1 }),       // il ponte di pietra (liv. 2)
    muro: cost(10000, { pietra: 5 }),           // le mura di pietra
    bomba: cost(40000, { legno: 4000, carbone: 2 }),        // Pioggia di fuoco
    superbomba: cost(400000, { oro: 300, diamanti: 100 })   // Pioggia di meteore
  });
  ['T', 'U', 'A', 'aer', 'mina', 'upg_mina'].forEach(k => { delete M.COST[k]; });
  M.SPAWNS = { cap: 'SFKPQMOEC', citta: 'SFKPQMOC', acc: 'SFKPQC', porto: 'NX', aer: '', col: '', min: '' };
  M.UPGRADES = { upg_ponte: 'Miglioramento ponte', upg_muro: 'Miglioramento muro' };
  // Pioggia di fuoco: colpisce tutto entro 0,5 cm; Pioggia di meteore: come la Superbomba, ma senza radioattività
  M.BOMB = {
    bomba: { dmg: 1500, range: 10, rangeAcc: 6, shots: 3, from: ['cap', 'citta', 'acc'], area: .5 },
    superbomba: { dmg: 15000, range: 30, rangeAcc: 0, shots: 4, from: ['cap', 'citta'], radius: .75, noRad: true }
  };
  M.KITS = [
    { name: 'Tribù', money: 250000, S: 3, F: 2, K: 1, N: 1, acc: 5, citta: 0, porto: 12, min: 0, aer: 0, ponte1: 1 },
    { name: 'Minatori', money: 5000, S: 3, F: 2, N: 1, acc: 0, citta: 0, porto: 7, min: 5, aer: 0, materials: true },
    { name: 'Mercanti', money: 650000, S: 0, N: 1, acc: 0, citta: 1, porto: 7, min: 0, aer: 0 },
    { name: 'Navigatori', money: 20000, S: 10, F: 5, K: 2, N: 4, acc: 10, citta: 0, porto: 12, min: 0, aer: 0 },
    { name: 'Maghi', money: 30000, S: 3, F: 2, M: 2, N: 1, acc: 1, citta: 0, porto: 2, min: 2, aer: 0, potions: true, diceChoice: 2 }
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
    TROOP_CAP: { N: 10, C: 4, X: 50 },
    TROOP_VALUE: { S: 1, F: 1, K: 2, M: 1, O: 1, P: 10, Q: 10, C: 10 },   // il Drago non si trasporta
    MOVES_PER_TURN: { C: 3, X: 2 },
    FEM: { X: true }
  });
  Object.assign(MX.NAMES, { bomba: 'Pioggia di fuoco', superbomba: 'Pioggia di meteore', ponte1: 'Pezzo di ponte di legno', ponte2: 'Pezzo di ponte di pietra', cap: 'Castello del Re' });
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

  // ---- il capitolo delle Regole: le tabelle si leggono con la modalità accesa ----
  DM.medioevoRulesHTML = function () {
    const was = DM.mode, T = DM.TROOPS, n = DM.fmtN;
    const table = (head, rows) => '<div class="tw"><table><thead><tr>' + head.map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1), dec = v => String(v).replace('.', ',');
    const qty = (m, q) => DM.fmtQty(m, q) + ' ' + m;
    const cost = k => DM.COST[k].map(o => n(o.m) + ' soldi' + Object.keys(o.r).map(m => ' + ' + qty(m, o.r[m])).join('')).join('<br>oppure ');
    const BIO_LAND = 'PDGLTMAHVZI';
    let an = 0;
    const art = (text, title) => `<p class="art"><b>M.${++an}</b> ${title ? `<b>${title}.</b> ` : ''}${text}</p>`;
    const box = (kind, text) => `<div class="box ${kind}"><b>${kind === 'ex' ? 'Esempio' : 'Importante'}</b>${text}</div>`;
    DM.setMode('medioevo');
    try {
      const K = DM.TROOP_KEYS.split(''), B = DM.BOMB, mm = v => dec(Math.floor(v * 10 + 1e-9) / 10);
      const sd = k => n(Math.round(T[k].dmg * T[k].siege));
      const note = { S: 'corpo a corpo', F: 'tira da lontano; danno doppio al Drago; passa l’armatura', K: 'corpo a corpo; armatura', P: 'tira da lontano; ' + sd('P') + ' di danno a edifici, ponti e mura',
        Q: 'colpisce solo edifici, ponti e mura', M: 'palla di fuoco oppure cura', O: 'solo cura; solo negli scenari storici', E: 'vola; incendia; uno per giocatore', C: 'trasporta', N: 'va anche nei fiumi; può colpire i ponti', X: 'trasporta' };
      const vel = t => t.kind === 'sea' ? dec(t.sea) + ' in mare' + (t.river ? ', ' + dec(t.river) + ' sui fiumi' : '') : t.kind === 'air' ? dec(t.air) + ' dappertutto' : dec(t.land.P);
      const landK = K.filter(k => T[k].kind === 'land');
      const where = k => k === 'E' ? 'solo Castello del Re' : T[k].kind === 'sea' ? 'Porto' : ['cap', 'citta', 'acc'].filter(s => DM.SPAWNS[s].includes(k)).map(s => ({ cap: 'Castello', citta: 'Città', acc: 'Accampamento' })[s]).join(', ');
      return '<section class="rule" id="regM"><h3>🏰 Modalità Medioevo</h3>' + art('Il Medioevo si sceglie in «Nuova partita» (o nella stanza online). Valgono tutte le regole di Damamondo, con le differenze di questo capitolo.', 'Che cos’è') +
        art('Non ci sono le cose moderne: niente Soldati, Elicotteri, Carrarmati, Sottomarini, Aerei, Aeroporti e mine. Al loro posto ci sono le truppe della tabella, con la magia del Mago e il Drago; sul mare navigano Drakkar e Cocche e il Carro è tirato dai cavalli.', 'Niente cose moderne') +
        table(['Truppa', 'Gittata (cm)', 'Danno', 'Vita', 'Velocità (cm)', 'Note'], K.map(k => { const t = T[k]; return [t.name, t.range ? dec(t.range) : '–', t.dmg ? n(t.dmg) : '–', n(t.hp), vel(t), note[k]]; })) +
        '<h4>Costi</h4>' + table(['Truppa', 'Costo', 'Dove si compra'], K.map(k => [T[k].name, cost(k), where(k)])) +
        '<h4>Velocità nei biomi (cm per turno)</h4>' + table(['Bioma', ...landK.map(k => T[k].name)], BIO_LAND.split('').map(b => [DM.BIOME_NAME[b], ...landK.map(k => T[k].land[b] !== undefined ? dec(T[k].land[b]) : '–')])) +
        art('Il Drago vola a ' + dec(T.E.air) + ' cm per turno dappertutto, anche sopra mare e montagne (ma non atterra su Lavico e Banchisa). Il Drakkar va ' + dec(T.N.sea) + ' cm in mare e anche nei fiumi e nei laghi; la Cocca ' + dec(T.X.sea) + ' cm in mare, nei fiumi non entra.', 'Chi vola e chi naviga') +
        '<h4>Gittata nei biomi</h4>' +
        art('Chi tira da lontano (Balestriere e Trabucco) ha la gittata <b>doppia in Tundra e in Montagna</b> e <b>×' + dec(DM.RANGE_MULT.A) + ' in Alta montagna</b>, arrotondata per difetto al millimetro. Il Mago e chi combatte corpo a corpo no.', 'Dall’alto si tira più lontano') +
        table(['Truppa', 'Pianura', 'Tundra e Montagna', 'Alta montagna'], DM.TUNDRA_RANGE.split('').map(k => [T[k].name, dec(T[k].range), mm(T[k].range * 2), mm(T[k].range * DM.RANGE_MULT.A)])) +
        '<h4>Danno nei biomi</h4>' + table(['Bioma', ...Object.keys(DM.BIOME_DMG).map(k => T[k].name)], ['D', 'G'].map(b => [DM.BIOME_NAME[b], ...Object.keys(DM.BIOME_DMG).map(k => n(DM.BIOME_DMG[k][b]))])) +
        '<h4>✨ La magia: il Mago</h4>' +
        art('Ogni turno il Mago sceglie: 🔥 <b>Palla di fuoco</b> (spara come le altre truppe: ' + n(T.M.dmg) + ' di danno, ' + dec(T.M.range) + ' cm) oppure ✨ <b>Cura</b>. Tutte e due contano come lo sparo del turno: non si possono fare insieme.', 'Spara o cura') +
        art('La Cura dà <b>+' + n(T.M.heal) + '</b> di vita a ogni truppa entro <b>' + dec(DM.HEAL_R) + ' cm</b> dal Mago (lui compreso), tua o di un alleato, senza superare la vita massima. Nella <b>Giungla</b> la cura è doppia (+' + n(T.M.heal * 2) + '). Il Mago cura persone e animali, non le macchine: Trabucchi, Arieti, Carri e navi si curano solo con la pozione Curatruppe. Un Mago a bordo di un Carro o di una nave non cura.', 'La Cura') +
        art('In un esercito con dei Maghi si sceglie per tutto l’esercito: 🔥 <b>Spara</b> (spara come sempre, i Maghi tirano le palle di fuoco insieme agli altri) oppure ✨ <b>Cura</b> (nessuno spara e cura ogni Mago, fino a 2 × il limite degli spari). <b>Le cure di più Maghi si sommano</b>: con 2 Maghi ogni truppa prende +' + n(T.M.heal * 2) + '.', 'Il Mago nell’esercito') +
        box('ex', 'Un esercito di 4 Fanti feriti (vita 50 su ' + n(T.S.hp) + ') e 1 Mago sceglie ✨ Cura: ogni Fante torna a ' + n(T.S.hp) + '. Se sceglie 🔥 Spara, sparano tutti e 5 e nessuno guarisce.') +
        art('Negli scenari storici della Macchina del tempo non ci sono le cose di fantasia: niente Mago, Drago e Pioggia di meteore. Al posto del Mago c’è il <b>Frate</b> (nel Medioevo i feriti li curavano frati e monaci): costa ' + cost('O') + ', ha ' + n(T.O.hp) + ' di vita, <b>non combatte</b> ma cura come il Mago (+' + n(T.O.heal) + ' di vita a chi è entro ' + dec(DM.HEAL_R) + ' cm). Si crea nel Castello del Re e nelle Città. Fuori dagli scenari storici il Frate non c’è.', 'Il Frate') +
        '<h4>Regole particolari</h4>' +
        art('Il Cavaliere in armatura prende il 30% di danno in meno dai colpi delle truppe (' + n(Math.round(T.S.dmg * T.K.armor)) + ' invece di ' + n(T.S.dmg) + ' da un Fante), <b>tranne dal Balestriere</b>: i dardi della balestra passano l’armatura. Pioggia di fuoco e Pioggia di meteore lo colpiscono in pieno.', 'L’armatura') +
        art('Il Balestriere fa <b>danno doppio al Drago</b> (' + n(T.F.dmg * T.F.vsAir) + '). Quello che il Drago colpisce prende fuoco e brucia per 2 turni, come sul Lavico. Si compra solo nel Castello del Re e <b>se ne può avere uno solo</b>.', 'Il Drago') +
        art('Il masso del Trabucco fa ' + n(T.P.dmg) + ' di danno alle truppe e ' + sd('P') + ' a edifici, mura e ponti. L’Ariete alle truppe non fa niente, ma colpisce edifici, mura e ponti con ' + n(T.Q.dmg) + ' di danno. I ponti si possono colpire con Trabucchi, Arieti, Drakkar, Piogge di fuoco e Piogge di meteore.', 'Trabucco, Ariete e assedio') +
        art('Quando vengono distrutti un Trabucco, un Ariete, un Carro coi cavalli o una nave, si salva un Fante (come l’autista nel gioco normale), se c’è terra vicino. Balestrieri, Cavalieri, Maghi e Draghi non lasciano nessuno.', 'Chi si salva') +
        '<h4>Pioggia di fuoco e Pioggia di meteore</h4>' +
        table(['Arma', 'Danno', 'Gittata', 'Effetto', 'Costo'], [
          ['Pioggia di fuoco (al posto della Bomba)', n(B.bomba.dmg), B.bomba.range + ' cm da Castello o Città, ' + B.bomba.rangeAcc + ' cm da un Accampamento', 'un incantesimo che colpisce tutto entro ' + dec(B.bomba.area) + ' cm; vale ' + B.bomba.shots + ' spari', cost('bomba')],
          ['Pioggia di meteore (al posto della Superbomba)', n(B.superbomba.dmg), B.superbomba.range + ' cm da Castello o Città', 'colpisce tutto entro ' + dec(B.superbomba.radius) + ' cm; non lascia l’area radioattiva; vale ' + B.superbomba.shots + ' spari', cost('superbomba')]]) +
        '<h4>Materiali e miniere</h4>' +
        art('Come nell’Antichità: titanio, uranio, piombo e petrolio non si trovano; ci sono invece il <b>legno</b> e la <b>pietra</b>. L’ossidiana, che serve per il Drago, si trova solo nel Vulcanico.', 'Materiali') +
        table(['Bioma', '1', '2', '3', '4', '5', '6'], Object.keys(DM.MINE_TABLE).map(b => [DM.BIOME_NAME[b], ...DM.MINE_TABLE[b].split(' ').map(cap)])) +
        '<h4>Edifici, ponti, mura e strade</h4>' +
        art('La Capitale si chiama <b>Castello del Re</b>; le regole degli edifici sono quelle di sempre.', 'Il Castello') +
        table(['Cosa', 'Costo'], [['Porto', cost('porto')], [DM.NAMES.ponte1, cost('ponte1')], ['Miglioramento ponte (diventa di pietra)', cost('upg_ponte')], ['Mura di pietra (1 cm)', cost('muro')],
          ['Strada lastricata (1 cm)', n(DM.ROAD_COST.m) + ' soldi + ' + Object.keys(DM.ROAD_COST.r).map(m => qty(m, DM.ROAD_COST.r[m])).join(' + ')]]) +
        '<h4>Kit di partenza</h4>' +
        table(['', ...DM.KITS.map(k => k.name)], [['Soldi', ...DM.KITS.map(k => n(k.money))], ...['S', 'F', 'K', 'M', 'N'].map(t => [T[t].name, ...DM.KITS.map(k => k[t] || '–')]),
          ['Accampamenti', ...DM.KITS.map(k => k.acc || '–')], ['Città', ...DM.KITS.map(k => k.citta || '–')], ['Porti', ...DM.KITS.map(k => k.porto || '–')], ['Miniere', ...DM.KITS.map(k => k.min || '–')]]) +
        art('Ogni kit ha anche il Castello del Re e un Carro coi cavalli; non c’è l’Aeroporto gratis.', 'Dotazione comune') +
        '<h4>Eventi</h4>' + art('Le carte sono quelle del gioco normale; cinque parlano delle cose del Medioevo:', 'Carte cambiate') +
        '<ul>' + ['giri5', 'giri10'].flatMap(d => DM.CARDS_MEDIOEVO[d].filter((c, i) => c !== DM.CARDS_NORMAL[d][i]).map(c => c.text.replace(/^…/, ''))).map(t => `<li>${cap(t)}</li>`).join('') + '</ul>' +
        '<h4>Macchina del tempo</h4>' +
        art('Nella Macchina del tempo ci sono due scenari medievali: <b>Lombardia, primavera 1176</b> (l’imperatore Federico Barbarossa e il Monferrato contro la Lega Lombarda e la Lega Veronese, con Venezia e Cremona neutrali; Milano, Alessandria e Pavia partono con le loro mura e i fiumi con i loro ponti) e <b>Francia, primavera 1429</b> (la guerra dei Cent’anni: l’Inghilterra e la Borgogna contro il re di Francia e l’Angiò, con la Bretagna e la Lorena neutrali; gli Inglesi assediano Orléans, che parte con le sue mura; la mappa è quella grande, 90 × 63 cm, con il Sud: la Guienna inglese con Bordeaux e Bayonne, Tolosa e la Linguadoca del re, la Provenza degli Angiò, la Franca Contea borgognona con Besançon). Si giocano con le regole del Medioevo e con quelle della Macchina del tempo: <b>8 mosse e 8 spari</b> dal primo giro, ogni giro sono 3 mesi, gli obiettivi segreti, le notizie della storia vera (la battaglia di Legnano, Giovanna d’Arco a Orléans…) che non cambiano niente. Sono scenari storici: niente Mago, Drago e Pioggia di meteore, ma ci sono i Frati.', 'Scenario medievale') +
        (DM.mountainRules ? DM.mountainRules('medioevo', art) : '') +
        box('imp', 'Gli stili delle truppe (trofei) nel Medioevo non si vedono: ogni truppa ha il suo disegno.') + '</section>';
    } finally { DM.setMode(was); }
  };
})(globalThis.DM = globalThis.DM || {});
