// Damamondo – la modalità Classico (si sblocca trovando la mappa originale): Damamondo com'era prima dei biomi speciali e delle miniere.
// Niente miniere, Banco, bacche, Coltivazioni, Aeroporti, strade, Carri, vulcani; solo Pianura, Mare, Fiumi/laghi, Montagna e Alta montagna.
// I soldi "si teletrasportano" tra le città del giocatore, ma la Capitale deve sempre tenerne più della metà.
// Funziona come un interruttore: DM.setMode('classico') cambia sul posto le tabelle di data.js (gli altri file tengono
// gli stessi oggetti), DM.setMode('normale') rimette quelle di sempre. La modalità sta in G.map.opts.mode (si salva con la partita).
(function (DM) {
  'use strict';
  const clone = o => JSON.parse(JSON.stringify(o));
  const KEYS = ['TROOPS', 'COST', 'BUILDING_HP', 'INCOME', 'BOMB', 'SPAWNS', 'POTIONS', 'KITS', 'SPAWN_R', 'UPGRADES', 'WALL'];
  const NORMAL = {}; KEYS.forEach(k => { NORMAL[k] = clone(DM[k]); });
  const NORMAL_SCALARS = { CITY_MIN_MONEY: DM.CITY_MIN_MONEY, moveLimit: DM.moveLimit, shotLimit: DM.shotLimit };

  // ---- le tabelle del Classico ----
  const C = clone(NORMAL);
  // velocità a terra: Montagna :2, Alta montagna :4, fiumi e laghi a guado :2 (gli altri biomi non ci sono)
  const land = p => ({ P: p, M: p / 2, A: p / 4, F: p / 2, D: p, G: p, L: p, T: p, H: p, V: p, Z: p, I: p });
  Object.assign(C.TROOPS.S, { range: 2, dmg: 70, hp: 100, land: land(2) });
  Object.assign(C.TROOPS.N, { range: 3, dmg: 500, hp: 3500, sea: 3, river: 3, ice: 1.5 });
  Object.assign(C.TROOPS.E, { range: 3, dmg: 160, hp: 2000, air: 3 });
  Object.assign(C.TROOPS.T, { range: 3, dmg: 1500, hp: 7000, land: land(1) });
  // il sottomarino (solo nel Classico): nascosto agli avversari, va anche nei fiumi e nei laghi, niente flotte
  C.TROOPS.U = { name: 'Sottomarino', label: 'U', kind: 'sea', range: 3, dmg: 500, hp: 1500, sea: 3, river: 3, ice: 1.5 };
  const money = m => [{ m, r: {} }];
  C.COST = {
    S: money(1000), N: money(5000), E: money(7000), T: money(15000),
    citta: money(10000), acc: money(5000), porto: money(5000),
    ponte1: money(1000), upg_ponte: money(1000),   // il miglioramento porta al liv. 2 un pezzo di un ponte già costruito
    bomba: money(25000), superbomba: money(100000),
    poz_stipendio: money(4000), poz_velocita: money(2000), poz_curacitta: money(1000), poz_congela: money(3000),
    U: money(3000),
    mina: money(5000), upg_mina: money(2000),   // il miglioramento si usa su una mina già posata: colpisce anche gli Elicotteri
    muro: money(2000), upg_muro: money(12000)   // 5 miglioramenti di muro
  };
  Object.assign(C.BUILDING_HP, { cap: 20000, citta: 10000 });
  C.INCOME = { cap: 20000, citta: 10000 };
  C.BOMB.bomba.dmg = 2500;
  Object.assign(C.BOMB.superbomba, { dmg: 10000, radTurns: 5, radDmg: 100, shots: 5 });
  // il Classico resta com'era (le correzioni di dicembre 2026 valgono solo per Damamondo)
  Object.assign(C.TROOPS.X, { hp: 20000 }); Object.assign(C.TROOPS.A, { range: 6, hp: 20000 });
  C.SPAWNS = { cap: 'SETU', citta: 'SETU', acc: 'SETU', porto: 'NU', aer: '', col: '', min: '' };
  C.SPAWN_R = { cap: 2, citta: 1, acc: 1, aer: 1 };
  C.POTIONS = { poz_stipendio: 'Stipendio+', poz_velocita: 'Velocità', poz_curacitta: 'Curacittà', poz_congela: 'Congelamento' };
  C.UPGRADES = { upg_ponte: 'Miglioramento ponte', upg_muro: 'Miglioramento muro', upg_mina: 'Miglioramento mina' };
  C.WALL = { hp: 2000, up: 500, max: 5 };
  DM.TROOP_CAP.U = 20;   // il sottomarino porta 20 punti truppa (20 Soldati o 1 Carrarmato)
  C.FREEZE_R = 2; C.FREEZE_TURNS = 2; C.MINE_R = .75;   // la mina scatta in un cerchio di 1,5 cm di diametro
  DM.MINE_R = C.MINE_R; C.MINE_DMG = 1000; C.SONAR = 2;
  C.KITS = [{ name: 'Classico', money: 30000, S: 2, N: 0, E: 0, C: 0, acc: 0, citta: 0, porto: 10, min: 0, aer: 0, ponte1: 5 }];
  const CLASSIC_SCALARS = { CITY_MIN_MONEY: 0, moveLimit: r => r <= 4 ? 1 : r <= 10 ? 2 : r <= 15 ? 3 : r <= 20 ? 5 : 8, shotLimit: r => r <= 10 ? 1 : r <= 15 ? 2 : r <= 20 ? 5 : 8 };

  // cambia le tabelle sul posto (stessi oggetti: gli altri file ne tengono il riferimento)
  function put(target, src) {
    if (Array.isArray(target)) { target.length = 0; clone(src).forEach(x => target.push(x)); return; }
    Object.keys(target).forEach(k => { delete target[k]; });
    Object.assign(target, clone(src));
  }
  DM.mode = 'normale';
  DM.isClassic = () => DM.mode === 'classico';
  // le modalità: tabelle (T) e valori semplici o funzioni (S). La modalità Zombie si aggiunge in js/zombie.js.
  DM.MODE_TABLES = { normale: { T: NORMAL, S: NORMAL_SCALARS }, classico: { T: C, S: Object.assign({}, NORMAL_SCALARS, CLASSIC_SCALARS) } };
  DM.setMode = function (mode) {
    mode = DM.MODE_TABLES[mode] ? mode : 'normale';
    if (mode === DM.mode) return;
    const m = DM.MODE_TABLES[mode];
    KEYS.forEach(k => put(DM[k], m.T[k]));
    Object.assign(DM, NORMAL_SCALARS, m.S);
    DM.BUYABLE = Object.keys(DM.COST);
    DM.mode = mode;
  };
  // i biomi del Classico: tutto quello che non c'era diventa Pianura, Montagna, Alta montagna o Mare
  DM.CLASSIC_BIOME = { D: 'P', G: 'P', L: 'P', T: 'P', H: 'A', I: 'S', V: 'M', Z: 'M' };

  // ---- le carte del Classico ----
  // Carte dei giri: ogni 5 giri si pesca dal mazzo "5 giri", ogni 10 dal mazzo "10 giri" (al 10°, 20°… tutte e due).
  // Carte dei biomi: ogni volta che una truppa (o un esercito) entra in Montagna, Alta montagna o in un fiume/lago, se ne pesca una
  // del mazzo di quel bioma. Le carte si rimettono nel mazzo: ogni volta se ne pesca una a caso.
  // le carte dei biomi colpiscono le truppe che non volano (gli Elicotteri sono esclusi)
  const ground = A => A.filter(u => DM.TROOPS[u.t].kind !== 'air');
  // quanti ne muoiono: la percentuale (per difetto) ma almeno "min" (e non più di quanti ce ne sono)
  const howMany = (n, pct, min) => Math.min(n, Math.max(min, Math.floor(n * pct / 100)));
  const killSome = (G, list, n) => {
    list.slice().sort(() => DM.rand() - .5).slice(0, n).forEach(u => { G.units.filter(v => v.carried === u.id).forEach(v => { v.hp = 0; v.lost = true; }); u.hp = 0; u.lost = true; });
    return n;
  };
  const fine = (G, p, each) => {   // paga "each" a ogni altro giocatore ancora in gioco
    const others = G.players.map((q, o) => o).filter(o => o !== p && !G.players[o].out);
    let paid = 0;
    others.forEach(o => {
      const have = DM.moneyOf(G, p), t = Math.min(each, have);
      if (t <= 0) return;
      DM.takeMoney(G, p, t); const c = DM.capitalOf(G, o) || DM.sitesOf(G, o)[0]; if (c) c.inv.mon += t; paid += t;
    });
    DM.balanceAll(G);
    return paid;
  };
  const gain = (G, p, n) => { const c = DM.capitalOf(G, p); if (!c) return 'Senza Capitale non ricevi niente.'; c.inv.mon += n; DM.balanceMoney(G, p); return 'Ricevi ' + DM.fmtN(n) + ' soldi nella Capitale.'; };
  const lose = (G, p, n) => { const t = Math.min(n, DM.moneyOf(G, p)); DM.takeMoney(G, p, t); DM.balanceMoney(G, p); return 'Paghi ' + DM.fmtN(t) + ' soldi.'; };
  const deathCard = (pct, min, verb) => (G, A) => {
    const S = ground(A), n = killSome(G, S, howMany(S.length, pct, min));
    if (pct === 90 && A.length && DM.trophyEvent) DM.trophyEvent(G, 'valanga', { o: A[0].o, left: A.filter(u => G.units.includes(u)).length });
    return n ? n + (n === 1 ? ' truppa ' + verb : ' truppe ' + (verb === 'muore' ? 'muoiono' : 'scompaiono')) + '.' : 'Nessuna truppa a terra nell’esercito: per questa volta niente.';
  };
  const ev = (k, text) => G => { G.events.push({ k, until: G.round + 3 }); return text + ' fino al giro ' + (G.round + 2) + '.'; };
  const alive = G => G.players.map((q, o) => o).filter(o => !G.players[o].out);
  const T5 = 'È passato un po’ di tempo…', TM = 'Ti sei addentrato in Montagna…', TF = 'Ti sei addentrato in un fiume/lago…', TA = 'Ti sei addentrato in Alta montagna…';
  DM.CARDS = {
    giri5: [
      { title: T5, text: '…c’è una grande pioggia: per i prossimi 3 giri la gittata di tutte le truppe diminuisce del 50%.', play: ev('pioggia', 'Gittata dimezzata') },
      { title: T5, text: '…c’è un vento fortissimo: per 3 giri gli Elicotteri vanno a metà velocità.', play: ev('vento', 'Elicotteri a metà velocità') },
      { title: T5, text: '…il mare è in tempesta: per 3 giri tutte le navi, anche i Sottomarini, vanno a metà velocità.', play: ev('tempesta', 'Tutte le navi a metà velocità') },
      { title: T5, text: '…è festa nazionale: ogni Capitale riceve 5.000 soldi.', play: G => { alive(G).forEach(o => gain(G, o, 5000)); return 'Ogni Capitale riceve 5.000 soldi.'; } },
      { title: T5, text: '…c’è una nebbia fitta: per 3 giri nessuno può lanciare Bombe e Superbombe.', play: ev('nebbia', 'Niente Bombe e Superbombe') },
      { title: T5, text: '…è una notte senza luna, buio pesto: per 3 giri nessuno può sparare oltre 1 cm.', play: ev('notte', 'Gittata al massimo 1 cm') }
    ],
    giri10: [
      { title: T5, text: '…c’è una pioggia di meteoriti: per i prossimi 3 giri costruire Elicotteri, Navi e Carrarmati costa la metà.', play: ev('meteoriti', 'Elicotteri, Navi e Carrarmati a metà prezzo') },
      { title: T5, text: '…c’è stato un terremoto: ogni edificio perde 2.000 di vita.',
        play: G => { let m = ''; m = hitSites(G, G.sites.slice(), 2000); return 'Ogni edificio perde 2.000 di vita.' + m; } },
      { title: T5, text: '…è arrivato un inverno gelido: per 3 giri fiumi e laghi ghiacciano. Le truppe di terra ci camminano sopra a velocità piena, Navi e Sottomarini non ci navigano.', play: ev('gelo', 'Fiumi e laghi ghiacciati') },
      { title: T5, text: '…è l’età dell’oro: ogni Capitale riceve 20.000 soldi.', play: G => { alive(G).forEach(o => gain(G, o, 20000)); return 'Ogni Capitale riceve 20.000 soldi.'; } }
    ],
    M: [
      { title: TM, text: '…alcune tue truppe hanno mangiato delle piante protette: paga 1.000 soldi a ogni giocatore.', play: (G, A, p) => 'Pagati ' + DM.fmtN(fine(G, p, 1000)) + ' soldi.' },
      { title: TM, text: '…il 10% delle truppe che ti hanno fatto pescare questa carta ha mangiato delle bacche velenose, quindi muore (deve morire almeno 1 truppa).', play: deathCard(10, 1, 'muore') },
      { title: TM, text: '…oh no, ci sono delle slavine: il 50% delle truppe dell’esercito che ti ha fatto pescare questa carta muore (devono morire almeno 3 truppe).', play: deathCard(50, 3, 'muore') },
      { title: TM, text: '…c’è stata una nevicata: il 20% delle truppe dell’esercito che ti ha fatto pescare questa carta è scomparso (devono scomparire almeno 2 truppe).', play: deathCard(20, 2, 'scompare') },
      { title: TM, text: '…in una grotta trovi un tesoro nascosto: ricevi 3.000 soldi.', play: (G, A, p) => gain(G, p, 3000) },
      { title: TM, text: '…le tue guide trovano un sentiero nascosto: l’esercito può muoversi ancora una volta in questo turno.',
        play: G => { const A = G.cardArmy || []; A.forEach(v => { v.free = true; }); return 'L’esercito può muoversi ancora una volta (non conta nel limite).'; } },
      { title: TM, text: '…una frana blocca la strada: l’esercito non può muoversi nel prossimo turno.',
        play: G => { (G.cardArmy || []).forEach(v => { v.stopR = G.round + 1; }); return 'L’esercito resta fermo nel prossimo turno.'; } }
    ],
    F: [
      { title: TF, text: '…la tua Nave uccide un banco di pesci protetti: paga una multa di 2.000 soldi a ogni giocatore.', play: (G, A, p) => 'Pagati ' + DM.fmtN(fine(G, p, 2000)) + ' soldi di multa.' },
      { title: TF, text: '…il 10% delle Navi nella flotta che ti ha fatto pescare questa carta affonda (deve affondare almeno una Nave, a meno che nella flotta ci siano meno di 2 Navi) e annegano tutte le truppe a bordo.',
        play: G => G.cardArmy ? (() => {
          const N = G.cardArmy.filter(u => u.t === 'N');
          const n = N.length < 2 ? 0 : howMany(N.length, 10, 1);
          let drowned = 0;
          N.slice().sort(() => DM.rand() - .5).slice(0, n).forEach(v => { G.units.filter(u => u.carried === v.id).forEach(u => { u.hp = 0; u.lost = true; drowned++; }); v.hp = 0; v.lost = true; });
          return n ? n + (n === 1 ? ' Nave affonda' : ' Navi affondano') + (drowned ? ', annegano ' + drowned + ' truppe a bordo' : '') + '.' : 'Nella flotta ci sono meno di 2 Navi: si salvano tutte.';
        })() : '' },
      { title: TF, text: '…il 10% delle truppe dell’esercito che ti ha fatto pescare questa carta è caduto nel fiume ed è morto (deve morire almeno 1 truppa).', play: deathCard(10, 1, 'muore') },
      { title: TF, text: '…i tuoi soldati pescano tantissimo: ricevi 2.000 soldi.', play: (G, A, p) => gain(G, p, 2000) },
      { title: TF, text: '…la corrente è fortissima e trascina l’esercito: si ferma subito, dove è entrato nel fiume.',
        play: (G, A, p, at) => {
          const B = G.cardArmy || [];
          if (!at || !B.length) return 'Per fortuna la corrente si calma.';
          const cx = B.reduce((t, u) => t + u.x, 0) / B.length, cy = B.reduce((t, u) => t + u.y, 0) / B.length;
          B.forEach(u => { u.x += at[0] - cx; u.y += at[1] - cy; });
          DM.syncCarried(G);
          return 'L’esercito si ferma dove è entrato nel fiume.';
        } },
      { title: TF, text: '…coccodrilli! Il 20% delle truppe dell’esercito che ti ha fatto pescare questa carta viene mangiato (almeno 1 truppa).', play: deathCard(20, 1, 'muore') }
    ],
    A: [
      { title: TA, text: '…sei così in alto che manca l’ossigeno: muore il 50% delle truppe dell’esercito che ti ha fatto pescare questa carta (devono morire almeno 4 truppe).', play: deathCard(50, 4, 'muore') },
      { title: TA, text: '…oh no, una valanga! Il 90% delle truppe dell’esercito che ti ha fatto pescare questa carta muore (devono morire almeno 6 truppe).', play: deathCard(90, 6, 'muore') },
      { title: TA, text: '…fa tanto freddo: il 60% delle truppe dell’esercito che ti ha fatto pescare questa carta muore di ipotermia (devono morire almeno 5 truppe).', play: deathCard(60, 5, 'muore') },
      { title: TA, text: '…c’è stata una grande nevicata: il 50% delle truppe dell’esercito che ti ha fatto pescare questa carta scompare (devono scomparire almeno 5 truppe).', play: deathCard(50, 5, 'scompare') },
      { title: TA, text: '…da lassù vedi lontanissimo: per 2 giri la gittata delle truppe di questo esercito raddoppia.',
        play: G => { (G.cardArmy || []).forEach(v => { v.vista = G.round + 2; }); return 'Gittata doppia per 2 giri.'; } },
      { title: TA, text: '…trovi un rifugio di montagna: le tue truppe si riposano e non succede niente.', play: () => 'Per fortuna non succede niente.' },
      { title: TA, text: '…lo Yeti ha rubato le vostre provviste: paga 3.000 soldi.', play: (G, A, p) => lose(G, p, 3000) }
    ]
  };
  // ---- le carte dei giri del Damamondo di oggi (facoltative: "Eventi" in Nuova partita) ----
  const METALS = ['ferro', 'rame', 'piombo', 'oro', 'argento', 'platino', 'titanio', 'pietra'];   // pietra: solo nell'Antichità (i meteoriti sono di pietra)
  DM.METALS = METALS;
  const pick = list => list[Math.min(list.length - 1, Math.floor(DM.rand() * list.length))];
  const giftMats = () => DM.MATERIALS.filter(m => m !== 'ossidiana' && m !== 'criolite');
  // toglie vita a tanti edifici; se ne cadono tanti dice quanti per tipo (una riga per edificio riempiva la carta)
  const QUAKE_MIN = 500;   // 👑 Regni (22 dicembre): terremoto e maremoto lasciano almeno 500 di vita
  const hitSites = (G, list, dmg) => {
    const lost = {}; let n = 0, more = '';
    list.forEach(s => {
      if (!G.sites.includes(s)) return;
      s.hp = G.regni ? Math.max(Math.min(s.hp, QUAKE_MIN), s.hp - dmg) : s.hp - dmg;   // 👑 Regni: danneggia ma non distrugge
      if (s.hp <= 0) { const k = s.k; lost[k] = (lost[k] || 0) + 1; n++; more += DM.destroySite(G, s); }
    });
    if (!n) return G.regni ? ' Nessuno è crollato.' : '';
    const ks = Object.keys(lost), fem = k => k === 'cap' || k === 'staz' || k === 'mins' || (DM.FEM_SITES || []).includes(k);
    return (n === 1 ? ' ' + DM.nameOf(ks[0]) + ' distrutt' + (fem(ks[0]) ? 'a' : 'o') + '!'
      : ' ' + n + ' edifici distrutti: ' + ks.sort((a, b) => lost[b] - lost[a]).map(k => DM.nameOf(k) + ' ×' + lost[k]).join(', ') + '.') + more;
  };
  DM.CARDS_NORMAL = {
    giri5: [
      { fx: 'pioggia', title: T5, text: '…c’è una grande pioggia: per i prossimi 3 giri la gittata di tutte le truppe diminuisce del 50%.', play: ev('pioggia', 'Gittata dimezzata') },
      { fx: 'vento', title: T5, text: '…c’è un vento fortissimo: per 3 giri Elicotteri e Aerei Carro vanno a metà velocità.', play: ev('vento', 'Elicotteri e Aerei Carro a metà velocità') },
      { fx: 'tempesta', title: T5, text: '…il mare è in tempesta: per 3 giri tutte le navi, anche i Sottomarini, vanno a metà velocità.', play: ev('tempesta', 'Tutte le navi a metà velocità') },
      { fx: 'festa', title: T5, text: '…è festa nazionale: ogni Capitale riceve 20.000 soldi.', play: G => { alive(G).forEach(o => gain(G, o, 20000)); return 'Ogni Capitale riceve 20.000 soldi.'; } },
      { fx: 'nebbia', title: T5, text: '…c’è una nebbia fitta: per 3 giri nessuno può lanciare Bombe, Superbombe e bacche.', play: ev('nebbia', 'Niente Bombe, Superbombe e bacche') },
      { fx: 'notte', title: T5, text: '…è una notte senza luna, buio pesto: per 3 giri nessuno può sparare oltre 1 cm.', play: ev('notte', 'Gittata al massimo 1 cm') },
      { fx: 'caldo', title: T5, text: '…c’è un’ondata di caldo: per 3 giri la Banchisa si scioglie e diventa mare. Le truppe di terra che ci stanno sopra annegano!',
        play: G => { G.events.push({ k: 'caldo', until: G.round + 3 }); let n = 0;
          G.units.forEach(u => { if (!u.carried && DM.TROOPS[u.t].kind === 'land' && DM.bAt(G, u.x, u.y) === 'I') { u.hp = 0; u.lost = true; n++; G.units.filter(v => v.carried === u.id).forEach(v => { v.hp = 0; v.lost = true; }); } });
          return 'La Banchisa è mare fino al giro ' + (G.round + 2) + '.' + (n ? ' ' + n + (n === 1 ? ' truppa annega.' : ' truppe annegano.') : ''); } },
      { fx: 'primavera', title: T5, text: '…è arrivata la primavera: ogni Coltivazione produce subito una bacca in più.',
        play: G => { let n = 0; G.sites.filter(s => s.k === 'col').forEach(s => { const k = DM.BERRY_OF_BIOME[DM.bAt(G, s.x, s.y)]; if (k) { s.inv.mat['bacca_' + k] = (s.inv.mat['bacca_' + k] || 0) + 1; n++; } }); return n ? n + (n === 1 ? ' Coltivazione produce' : ' Coltivazioni producono') + ' una bacca in più.' : 'Nessuna Coltivazione sulla mappa.'; } },
      { fx: 'sabbia', title: T5, text: '…c’è una tempesta di sabbia: per 3 giri le truppe nel Deserto non possono sparare.', play: ev('sabbia', 'Niente spari dal Deserto') },
      { fx: 'strade', title: T5, text: '…le strade sono allagate: per 3 giri le strade non raddoppiano la velocità.', play: ev('strade', 'Strade senza velocità doppia') },
      { fx: 'fiera', title: T5, text: '…è arrivata la fiera degli alchimisti: per 3 giri le pozioni costano la metà.', play: ev('fiera', 'Pozioni a metà prezzo') },
      { fx: 'carovana', title: T5, text: '…passa una carovana di mercanti: ogni Capitale riceve 1 punto di un minerale a caso.',
        play: G => alive(G).map(o => { const c = DM.capitalOf(G, o); if (!c) return ''; const m = pick(giftMats()); c.inv.mat[m] = (c.inv.mat[m] || 0) + DM.QTY[m]; return G.names[o] + ': ' + DM.fmtQty(m, DM.QTY[m]) + ' ' + m; }).filter(Boolean).join(' · ') + '.' }
    ],
    giri10: [
      { fx: 'meteoriti', title: T5, text: '…c’è una pioggia di meteoriti, ricchi di metalli: per 3 giri tutti i veicoli (Navi, Elicotteri, Carrarmati, Carri, Navi Carro, Aerei Carro) costano metà soldi e metà minerali, ma il Banco paga la metà i metalli.',
        play: ev('meteoriti', 'Veicoli a metà prezzo, metalli pagati la metà') },
      { fx: 'terremoto', title: T5, text: '…c’è stato un terremoto: ogni edificio perde 2.000 di vita, anche le miniere.', play: G => 'Ogni edificio perde 2.000 di vita.' + hitSites(G, G.sites.slice(), 2000) },
      { fx: 'gelo', title: T5, text: '…è arrivato un inverno gelido: per 3 giri fiumi e laghi diventano Banchisa (si cammina sopra a metà velocità, le Navi rallentano).', play: ev('gelo', 'Fiumi e laghi sono Banchisa') },
      { fx: 'oro', title: T5, text: '…è l’età dell’oro: ogni Capitale riceve 80.000 soldi.', play: G => { alive(G).forEach(o => gain(G, o, 80000)); return 'Ogni Capitale riceve 80.000 soldi.'; } },
      { fx: 'eruzione', title: T5, text: '…un vulcano si risveglia: un vulcano a caso erutta subito.',
        play: G => { const v = G.map.volc; if (!v.length) return 'Sulla mappa non ci sono vulcani: per fortuna non succede niente.'; const i = Math.min(v.length - 1, Math.floor(DM.rand() * v.length)); const m = DM.erupt(G, i); DM.rebuildMap(G.map, G.round); return m.trim(); } },
      { fx: 'corsa', title: T5, text: '…è scoppiata la corsa all’oro: per 3 giri il Banco paga il triplo un minerale a caso.',
        play: G => { const m = pick(DM.MATERIALS); G.events.push({ k: 'corsa', m, until: G.round + 3 }); return 'Il Banco paga il triplo: ' + m + ', fino al giro ' + (G.round + 2) + '.'; } },
      { fx: 'vena', title: T5, text: '…i minatori trovano una vena ricchissima: tutte le miniere producono subito una quantità in più.',
        play: G => { const ms = G.sites.filter(s => s.k === 'min'); ms.forEach(s => { s.inv.mat[s.mt] = (s.inv.mat[s.mt] || 0) + DM.QTY[s.mt]; }); return ms.length ? ms.length + (ms.length === 1 ? ' miniera produce' : ' miniere producono') + ' una quantità in più.' : 'Nessuna miniera sulla mappa.'; } },
      { fx: 'maremoto', title: T5, text: '…un maremoto! Gli edifici entro 1 cm dal mare perdono 3.000 di vita, anche i Porti.',
        play: G => { const near = s => s.k === 'porto' || Array.from({ length: 16 }, (_, i) => DM.bAt(G, s.x + Math.cos(i * Math.PI / 8), s.y + Math.sin(i * Math.PI / 8))).includes('S');
          const list = G.sites.filter(near); return list.length + (list.length === 1 ? ' edificio sulla costa colpito.' : ' edifici sulla costa colpiti.') + hitSites(G, list, 3000); } },
      { fx: 'epidemia', title: T5, text: '…un’epidemia: in ogni esercito muore il 10% dei Soldati.',
        play: G => { let n = 0; new Set(G.units.filter(u => u.g).map(u => u.g)).forEach(g => { const S = G.units.filter(u => u.g === g && ((DM.PLAGUE_KEYS && DM.PLAGUE_KEYS[DM.mode]) || 'S').includes(u.t)); n += killSome(G, S, Math.floor(S.length / 10)); }); return n ? n + (n === 1 ? ' Soldato muore.' : ' Soldati muoiono.') : 'Per fortuna nessun esercito è abbastanza grande da ammalarsi.'; } },
      { fx: 'aurora', title: T5, text: '…in cielo c’è l’aurora boreale: per 3 giri nella Tundra e nel Glaciale la gittata raddoppia.', play: ev('aurora', 'Gittata doppia in Tundra e Glaciale') },
      { fx: 'crollo', title: T5, text: '…il Banco è in crisi: per 3 giri paga la metà tutti i minerali.', play: ev('crollo', 'Il Banco paga la metà') }
    ]
  };
  // gli Eventi valgono nel Classico (sempre) e nel Damamondo di oggi se scelti in Nuova partita
  DM.eventsOn = G => !!G && (DM.isClassic() || !!(G.map && G.map.opts && G.map.opts.events));
  // ---- le carte della montagna degli scenari (facoltative: "Carte della montagna" in Nuova partita → Scenari) ----
  // Chi entra in Alta montagna (la cresta delle Alpi) pesca una carta: più leggere di quelle del Classico, con il sapore dell'epoca.
  const mount = (cold, extra) => [
    { title: TA, text: '…oh no, una valanga! Il 20% delle truppe dell’esercito che ti ha fatto pescare questa carta muore (almeno 1 truppa).', play: deathCard(20, 1, 'muore') },
    cold,
    { title: TA, text: '…i pastori del posto vi mostrano un sentiero: l’esercito può muoversi ancora una volta in questo turno.',
      play: G => { (G.cardArmy || []).forEach(v => { v.free = true; }); return 'L’esercito può muoversi ancora una volta (non conta nel limite).'; } },
    { title: TA, text: '…una frana blocca il passo: l’esercito non può muoversi nel prossimo turno.',
      play: G => { (G.cardArmy || []).forEach(v => { v.stopR = G.round + 1; }); return 'L’esercito resta fermo nel prossimo turno.'; } },
    { title: TA, text: '…dalla cima vedi tutta la pianura: per 2 giri chi tira da lontano in questo esercito ha la gittata doppia anche quando scende (non si somma a quella della montagna).',
      play: G => { (G.cardArmy || []).forEach(v => { v.vista = G.round + 2; }); return 'Per 2 giri gittata doppia per chi tira da lontano.'; } },
    { title: TA, text: '…il passo è libero e il tempo è bello: non succede niente.', play: () => 'Per fortuna non succede niente.' },
    extra
  ];
  const coldCard = text => ({ title: TA, text, play: deathCard(10, 1, 'muore') });
  DM.MOUNTAIN_CARDS = {
    antica: mount({ title: TA, text: '…fa un freddo terribile: muore il 10% delle truppe dell’esercito che ti ha fatto pescare questa carta (almeno 1 truppa); se ci sono Elefanti, ne muore anche uno.',
      play: (G, A) => { const El = ground(A).filter(u => u.t === 'T'), e = killSome(G, El, Math.min(1, El.length)); return deathCard(10, 1, 'muore')(G, A.filter(u => G.units.includes(u) && !u.lost)) + (e ? ' Muore anche un Elefante.' : ''); } },
      { title: TA, text: '…i montanari vi tendono un’imboscata dall’alto e fanno rotolare i massi: muore il 10% delle truppe dell’esercito (almeno 1 truppa).', play: deathCard(10, 1, 'muore') }),
    medioevo: mount(coldCard('…una tormenta di neve: il 10% delle truppe dell’esercito che ti ha fatto pescare questa carta muore di freddo (almeno 1 truppa).'),
      { title: TA, text: '…i signori del passo chiedono il pedaggio: paga 2.000 soldi.', play: (G, A, p) => lose(G, p, 2000) }),
    polvere: mount(coldCard('…una bufera di neve: il 10% delle truppe dell’esercito che ti ha fatto pescare questa carta muore assiderato (almeno 1 truppa).'),
      { title: TA, text: '…i muli con le provviste cadono in un burrone: paga 2.000 soldi per ricomprarle.', play: (G, A, p) => lose(G, p, 2000) }),
    normale: mount(coldCard('…una bufera di neve: il 10% delle truppe dell’esercito che ti ha fatto pescare questa carta muore assiderato (almeno 1 truppa).'),
      { title: TA, text: '…la nebbia scende sul ghiacciaio: il 10% delle truppe dell’esercito si perde e scompare (almeno 1 truppa).', play: deathCard(10, 1, 'scompare') })
  };
  // il testo delle regole: art(testo, titolo) è quello del regolamento che lo usa
  // (gli anni degli scenari con le Alpi vengono da js/scenario.js)
  DM.mountainRules = (mode, art) => {
    const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
    const years = DM.SCENARIOS ? DM.SCENARIOS.filter(s => !s.lab && DM.scenAlps(s.id) && (s.era || 'normale') === mode).map(s => DM.SCEN_DATES[s.id][0]).map(y => y < 0 ? -y + ' a.C.' : '' + y) : [];
    const which = years.length > 1 ? 'Negli scenari con le Alpi (' + years.slice(0, -1).join(', ') + ' e ' + years[years.length - 1] + ')' : years.length ? 'Nello scenario del ' + years[0] : 'Negli scenari con le Alpi';
    return art(which + ' una cresta di Alta montagna va dalle Alpi Marittime alle Alpi Giulie. Per scendere nella pianura del Po ' + (mode === 'antica' ? 'dalla Gallia' : 'dalla Francia, dalla Svizzera o dalla Germania') + ' devi attraversarla, oppure passare dalla costa ligure o dalla porta di Lubiana, che restano aperte. In «Nuova partita» trovi «Carte della montagna», già su Sì: con quelle, ogni volta che un tuo esercito di terra entra in Alta montagna o ci si muove dentro peschi una carta, che poi torna nel mazzo.', 'Carte della montagna') +
      '<ul>' + (DM.MOUNTAIN_CARDS[mode] || DM.MOUNTAIN_CARDS.normale).map(c => '<li>' + cap(c.text.replace(/^…/, '')) + '</li>').join('') + '</ul>';
  };
  // le carte della montagna valgono solo negli scenari che le hanno (G.mcards), fuori dal Classico, per l'Alta montagna
  DM.mountainCards = G => !!(G && G.mcards) && !DM.isClassic();
  const deckOf = (G, deck) => (DM.regniDeck && DM.regniDeck(G, deck)) || deckFor(G, deck);   // 🧪 👑 Regni ha il suo mazzo (js/eventi.js)
  const deckFor = (G, deck) => DM.isClassic() ? DM.CARDS[deck] : deck === 'A' && DM.mountainCards(G) ? DM.MOUNTAIN_CARDS[DM.mode] || DM.MOUNTAIN_CARDS.normale : DM.MODE_CARDS && DM.MODE_CARDS[DM.mode] ? DM.MODE_CARDS[DM.mode][deck] : DM.CARDS_NORMAL[deck];
  // quanto paga il Banco adesso (corsa all'oro ×3, meteoriti: metalli a metà, crollo del Banco a metà)
  DM.bankPrice = (G, m) => {
    let p = DM.BANK[m][1];
    if (DM.eventOn(G, 'crollo')) p /= 2;
    if (!DM.isClassic() && DM.eventOn(G, 'meteoriti') && METALS.includes(m)) p /= 2;
    if ((G.events || []).some(e => e.k === 'corsa' && e.m === m && e.until > G.round)) p *= 3;
    return Math.round(p);
  };
  // costo di una cosa adesso (Classico, pioggia di meteoriti: Elicotteri, Navi e Carrarmati a metà)
  const halfAll = o => ({ m: o.m / 2, r: Object.fromEntries(Object.entries(o.r).map(([m, q]) => [m, Math.ceil(q / 2)])) });
  DM.costOf = (G, k) => {
    const c = DM.COST[k];
    if (!c) return c;
    if (DM.isClassic()) return DM.eventOn(G, 'meteoriti') && k.length === 1 && 'ENT'.includes(k) ? c.map(o => ({ m: o.m / 2, r: o.r })) : c;
    if (DM.eventOn(G, 'meteoriti') && k.length === 1 && ((DM.METEOR_KEYS && DM.METEOR_KEYS[DM.mode]) || 'NETCXA').includes(k)) return c.map(halfAll);   // veicoli a metà (Antichità: Catapulte, Carri coi buoi, Triremi, Navi da carico)
    if (DM.eventOn(G, 'fiera') && DM.POTIONS[k]) return c.map(halfAll);                                   // pozioni a metà
    return c;
  };
  DM.eventOn = (G, k) => !!(G.events || []).some(e => e.k === k && e.until > G.round);
  // pesca una carta dal mazzo e la gioca. A = l'esercito che l'ha fatta pescare (per le carte dei biomi)
  DM.drawCard = function (G, deck, A, p, at) {
    const list = deckOf(G, deck), idx = Math.min(list.length - 1, Math.floor(DM.rand() * list.length)), c = list[idx];
    // dove succede (per l'animazione): l'esercito che ha pescato
    const where = A && A.length ? [A.reduce((t, u) => t + u.x, 0) / A.length, A.reduce((t, u) => t + u.y, 0) / A.length] : null;
    G.events = G.events || [];
    G.cardArmy = A || null;
    const result = c.play(G, A || [], p === undefined ? G.p : p, at);
    G.cardArmy = null;
    const dead = DM.cleanupDead(G);
    const card = { deck, idx, fx: c.fx, title: c.title, text: c.text, result, at: where || G.cardAt || null };
    delete G.cardAt;
    (G.cardsShown = G.cardsShown || []).push(card);   // per la finestrella della carta (non si salva)
    return card;
  };
  // inizio giro: le carte dei giri
  DM.roundCards = function (G) {
    if (!DM.eventsOn(G)) return '';
    G.events = (G.events || []).filter(e => e.until > G.round);
    let msg = '';
    if (G.round % 5 === 0) msg += ' 🃏 ' + DM.drawCard(G, 'giri5', null, -1).result;
    if (G.round % 10 === 0) msg += ' 🃏 ' + DM.drawCard(G, 'giri10', null, -1).result;
    return msg;
  };
  // dopo una mossa: i biomi in cui l'esercito è entrato (Montagna, Alta montagna, fiume/lago fuori dai ponti)
  DM.biomesEntered = function (G, A, x0, y0, pts) {
    if (A.every(u => DM.TROOPS[u.t].kind === 'air')) return [];
    const kindOf = (x, y) => { const b = DM.bAt(G, x, y); return b === 'F' && DM.bridgeAt(G, x, y) ? 'ponte' : b; };
    let prev = kindOf(x0, y0), px = 0, py = 0;
    const out = [];
    for (const [qx, qy] of pts) {
      const L = Math.hypot(qx - px, qy - py), n = Math.max(1, Math.ceil(L / .1));
      for (let i = 1; i <= n; i++) {
        const k = kindOf(x0 + px + (qx - px) * i / n, y0 + py + (qy - py) * i / n);
        // ogni mossa che passa (o resta) dentro Montagna, Alta montagna o un fiume fa pescare, anche se l'esercito c'era già
        if ('MAF'.includes(k) && k.length === 1 && !out.includes(k)) { out.push(k); out.at = out.at || {}; out.at[k] = [x0 + px + (qx - px) * i / n, y0 + py + (qy - py) * i / n]; }
        prev = k;
      }
      px = qx; py = qy;
    }
    return out;
  };
  DM.biomeCards = function (G, A, entered) {
    let msg = '';
    entered.forEach(b => { if (G.units.some(u => A.includes(u))) msg += ' 🃏 ' + DM.drawCard(G, b, A.filter(u => G.units.includes(u)), G.p, entered.at && entered.at[b]).result; });
    if (msg) A.forEach(u => { u.card = true; });   // dopo una carta la mossa non si annulla
    return msg;
  };

  // ---- congelamento: tutte le truppe (tue e avversarie) entro 2 cm non fanno niente per 2 giri ----
  DM.frozen = (G, u) => !!(u && u.fz > G.round);
  DM.freezeAt = function (G, x, y, by) {
    const hit = G.units.filter(u => Math.hypot(u.x - x, u.y - y) <= C.FREEZE_R + 1e-9);
    if (DM.trophyEvent) DM.trophyEvent(G, 'freeze', { by: by === undefined ? G.p : by, hit });
    hit.forEach(u => { u.fz = Math.max(u.fz || 0, G.round + ((DM.TROOPS[u.t] && DM.TROOPS[u.t].thaw) || C.FREEZE_TURNS)); });   // (Giganti e Boss degli zombi: 1 giro)
    // l'area congelata resta disegnata sulla mappa finché dura (si salva con la partita)
    (G.freezes = (G.freezes || []).filter(z => z.until > G.round)).push({ x, y, r: C.FREEZE_R, until: G.round + C.FREEZE_TURNS });
    return hit.length ? '❄️ Congelate ' + hit.length + (hit.length === 1 ? ' truppa' : ' truppe') + ' fino al giro ' + (G.round + C.FREEZE_TURNS - 1) + '.' : '❄️ Nessuna truppa nel cerchio.';
  };
  DM.frozenError = (G, A) => A.some(v => DM.frozen(G, v)) ? 'Congelata ❄️: non può fare niente fino al giro ' + (Math.max(...A.map(v => v.fz || 0)) - 1) + '.' : '';

  // ---- sottomarino (Classico e modalità normale): nascosto agli avversari; si vede quando spara (fino al suo turno dopo) e dalle Navi nemiche entro 2 cm ----
  // (gli alleati si vedono sempre, e le Navi alleate fanno da sonar)
  const ally = (G, a, b) => a === b || (!!DM.allied && DM.allied(G, a, b));
  DM.hiddenFrom = (G, u, p) => u.t === 'U' && !ally(G, u.o, p) && !u.rv &&
    ((DM.naveSonar && !DM.naveSonar(G)) || !G.units.some(n => ally(G, n.o, p) && n.t === 'N' && !n.carried && Math.hypot(n.x - u.x, n.y - u.y) <= C.SONAR));   // in Regni la Nave non ha il sonar
  // un punto d'acqua entro 1 cm dall'edificio (dove nasce il sottomarino)
  DM.waterSpot = function (G, s) {
    for (let r = .2; r <= 1.001; r += .2) for (let a = 0; a < 24; a++) {
      const x = s.x + Math.cos(a * Math.PI / 12) * r, y = s.y + Math.sin(a * Math.PI / 12) * r;
      if (DM.WATER.includes(DM.bAt(G, x, y) || ' ') && DM.canStand(G, 'U', x, y)) return [x, y];
    }
    return null;
  };

  // ---- mine (Classico, normale e Zombie): nascoste; un esercito nemico che ci passa si ferma lì e ogni sua truppa prende 1.000 danni ----
  DM.placeMine = function (G, k, x, y) {
    const q = DM.cur(G);
    if (!(q.res[k] > 0)) return 'Non hai mine nella riserva.';
    if (!DM.bAt(G, x, y)) return 'Fuori dalla mappa.';
    if (!G.units.some(u => u.o === G.p && !u.carried && Math.hypot(u.x - x, u.y - y) <= 1)) return 'Serve una tua truppa entro 1 cm.';
    if ((G.mines || []).some(m => Math.hypot(m.x - x, m.y - y) < .3)) return 'C’è già una mina lì.';
    if (DM.ZOMBIE_MINES && DM.isZombie && DM.isZombie() && (G.mines || []).filter(m => m.o === G.p).length >= DM.ZOMBIE_MINES) return 'Con gli zombi puoi avere al massimo ' + DM.ZOMBIE_MINES + ' mine posate insieme.';
    q.res[k]--;
    G.mines = G.mines || [];
    G.mines.push({ id: (G.mines.reduce((t, m) => Math.max(t, m.id), 0) || 0) + 1, o: G.p, x, y, air: false });
    return '💣 Mina posata. Gli avversari non la vedono.';
  };
  const airOnly = A => A.every(u => DM.TROOPS[u.t].kind === 'air');
  // la prima mina nemica lungo il percorso: restituisce dove si ferma l'esercito
  DM.mineOnPath = function (G, A, x0, y0, pts) {
    const ms = (G.mines || []).filter(m => !ally(G, m.o, A[0].o) && !(DM.noWar && DM.noWar(G, m.o, A[0].o)) && (m.air || !airOnly(A)));   // (🧪 senza guerra la mina non scoppia)
    if (!ms.length) return null;
    let px = 0, py = 0;
    const done = [];
    for (const [qx, qy] of pts) {
      const L = Math.hypot(qx - px, qy - py), n = Math.max(1, Math.ceil(L / .05));
      for (let i = 1; i <= n; i++) {
        const x = px + (qx - px) * i / n, y = py + (qy - py) * i / n;
        const m = ms.find(z => Math.hypot(x0 + x - z.x, y0 + y - z.y) <= C.MINE_R);
        if (m) return { m, dx: x, dy: y, pts: done.concat([[x, y]]) };
      }
      done.push([qx, qy]); px = qx; py = qy;
    }
    return null;
  };
  DM.explodeMine = function (G, m, A) {
    G.mines = G.mines.filter(z => z !== m);
    const hit = new Set(A.filter(u => m.air || DM.TROOPS[u.t].kind !== 'air'));
    G.units.forEach(u => { if (!ally(G, u.o, m.o) && !(DM.noWar && DM.noWar(G, m.o, u.o)) && !u.carried && Math.hypot(u.x - m.x, u.y - m.y) <= C.MINE_R && (m.air || DM.TROOPS[u.t].kind !== 'air')) hit.add(u); });
    hit.forEach(u => { u.hp -= C.MINE_DMG; });
    (G.boomFx = G.boomFx || []).push({ x: m.x, y: m.y });
    const dead = DM.cleanupDead(G);
    return ' 💥 Una mina nemica! L’esercito si ferma: ' + DM.fmtN(C.MINE_DMG) + ' danni a ' + hit.size + (hit.size === 1 ? ' truppa' : ' truppe') + (dead.length ? ' (' + dead.length + (dead.length === 1 ? ' distrutta)' : ' distrutte)') : '') + '.' + DM.vehicleNote(dead);
  };

  // ---- mura: pezzi da 1 cm che bloccano le truppe di terra nemiche; si spara oltre, ma chi sta dietro è al riparo ----
  const cross = (ax, ay, bx, by, cx, cy, dx, dy) => {
    const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
    if (Math.abs(d) < 1e-12) return false;
    const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  };
  DM.segCross = cross;
  // il muro (di un nemico di o) che sta tra (ax, ay) e (bx, by): chi ci sta dietro è al riparo
  DM.wallBetween = (G, o, ax, ay, bx, by) => (G.walls || []).find(w => w.o !== o && !(DM.allied && DM.allied(G, o, w.o)) && cross(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2)) || null;
  DM.wallBlocker = (G, o, ax, ay, bx, by) => (G.walls || []).find(w => w.o !== o && cross(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2)) || null;
  DM.wallBlocks = (G, o, ax, ay, bx, by) => !!DM.wallBlocker(G, o, ax, ay, bx, by);
  DM.buildWall = function (G, x1, y1, x2, y2) {
    const q = DM.cur(G), L = Math.hypot(x2 - x1, y2 - y1);
    if (L < .3) return 'Tocca due punti un po’ distanti: il muro è la linea tra i due.';
    if (L > DM.WALL.max + 1e-9) return 'Un muro si costruisce al massimo ' + DM.WALL.max + ' cm alla volta.';
    const n = Math.ceil(L - 1e-9);
    for (let i = 0; i <= 20; i++) { const x = x1 + (x2 - x1) * i / 20, y = y1 + (y2 - y1) * i / 20, b = DM.bAt(G, x, y); if (!b || DM.WATER.includes(b)) return 'Il muro non si costruisce sull’acqua.'; }
    if (DM.terrAt(G, x1, y1) !== G.p || DM.terrAt(G, x2, y2) !== G.p) return 'Il muro va costruito nel tuo territorio.';
    if (!DM.troopNear(G, G.p, (x1 + x2) / 2, (y1 + y2) / 2, 2 + L / 2)) return 'Serve una tua truppa entro 2 cm dal muro.';
    if ((q.res.muro || 0) < n) return 'Il muro è lungo ' + L.toFixed(1).replace('.', ',') + ' cm: servono ' + n + (n > 1 ? ' pezzi' : ' pezzo') + ' di muro, ne hai ' + (q.res.muro || 0) + '.';
    q.res.muro -= n;
    G.walls = G.walls || [];
    let id = G.walls.reduce((t, w) => Math.max(t, w.id), 0);
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, w = { id: ++id, o: G.p, x1: x1 + (x2 - x1) * a, y1: y1 + (y2 - y1) * a, x2: x1 + (x2 - x1) * b, y2: y1 + (y2 - y1) * b, hp: DM.WALL.hp, mx: DM.WALL.hp, up: false };
      w.x = (w.x1 + w.x2) / 2; w.y = (w.y1 + w.y2) / 2;
      G.walls.push(w);
    }
    return '🧱 Muro costruito: ' + n + (n > 1 ? ' pezzi.' : ' pezzo.');
  };
  DM.wallAt = (G, x, y, r) => (G.walls || []).filter(w => DM.segD(x, y, w) <= (r || G.tapR)).sort((a, b) => DM.segD(x, y, a) - DM.segD(x, y, b))[0] || null;
  // ---- miglioramenti: si usano da un edificio, toccando la cosa (già costruita) da migliorare ----
  DM.applyUpgrade = function (G, site, k, x, y) {
    const I = site && site.inv;
    if (!site || site.o !== G.p) return 'Seleziona un tuo edificio.';
    if (!(I.mat[k] > 0)) return 'Qui non c’è questo miglioramento.';
    if (k === 'upg_muro') {
      const w = DM.wallAt(G, x, y);
      if (!w || w.o !== G.p) return 'Tocca un tuo pezzo di muro.';
      if (w.up) return 'Questo pezzo è già migliorato.';
      I.mat[k]--; w.up = true; w.mx += DM.WALL.up; w.hp += DM.WALL.up;
      return 'Muro migliorato: +' + DM.WALL.up + ' di vita e un congelamento dentro.';
    }
    if (k === 'upg_mina') {
      const m = (G.mines || []).find(z => z.o === G.p && Math.hypot(z.x - x, z.y - y) <= Math.max(.5, G.tapR));
      if (!m) return 'Tocca una tua mina.';
      if (m.air) return 'Questa mina è già migliorata.';
      I.mat[k]--; m.air = true;
      return 'Mina migliorata: ora colpisce anche gli Elicotteri.';
    }
    if (k === 'upg_ponte') {
      const b = G.bridges.filter(r => r.o === G.p && DM.segD(x, y, r) < G.tapR).sort((p, q) => DM.segD(x, y, p) - DM.segD(x, y, q))[0];
      if (!b) return 'Tocca un tuo ponte.';
      if (b.lv === 2) return 'Questo ponte è già di livello 2.';
      const n = Math.max(1, Math.ceil(Math.hypot(b.x2 - b.x1, b.y2 - b.y1) - 1e-9));
      if (I.mat[k] < n) return 'Questo ponte è lungo ' + n + ' cm: servono ' + n + ' miglioramenti, qui ne hai ' + I.mat[k] + '.';
      I.mat[k] -= n; b.lv = 2; b.hp = DM.BRIDGE_HP[2];
      return 'Ponte portato al livello 2 (' + n + (n > 1 ? ' miglioramenti usati' : ' miglioramento usato') + '): ora ci passano i Carrarmati sopra e le Navi sotto.';
    }
    return 'Miglioramento sconosciuto.';
  };
  // il pezzo crolla; se era migliorato libera il congelamento
  DM.breakWall = function (G, w) {
    G.walls = (G.walls || []).filter(z => z !== w);
    return w.up ? ' Il muro crolla e libera il congelamento! ' + DM.freezeAt(G, w.x, w.y, w.o) : ' Il muro crolla.';
  };
  DM.triggerWall = function (G, w) {
    if (!w || w.o !== G.p || !w.up) return 'Seleziona un tuo pezzo di muro migliorato.';
    return 'Hai fatto scattare il muro:' + DM.breakWall(G, w);
  };

  // ---- il regolamento del Classico (si legge nel menu Regole solo dopo averlo sbloccato) ----
  DM.classicRulesHTML = function () {
    const { art, table, n, dec } = DM.ruleBook('C'), T = C.TROOPS, K = C.KITS[0], keys = 'SNETU'.split('');
    const euro = k => n(C.COST[k][0].m), S = CLASSIC_SCALARS, hp = C.BUILDING_HP;
    // le fasce dei limiti (giri in cui movimenti e spari restano uguali)
    const lim = [];
    for (let r = 1; r <= 40; r++) { const l = lim[lim.length - 1]; if (l && l.m === S.moveLimit(r) && l.s === S.shotLimit(r)) l.b = r; else lim.push({ a: r, b: r, m: S.moveLimit(r), s: S.shotLimit(r) }); }
    const speed = (k, b) => { const t = T[k]; return t.kind === 'air' ? dec(t.air) : t.kind === 'land' ? (b === 'S' ? '–' : dec(t.land[b])) : b === 'S' ? dec(t.sea) : b === 'F' ? dec(t.river) : '–'; };
    return '<section class="rule" id="regC"><h3>🏛️ Modalità Damamondo Classico</h3>' +
      art('È Damamondo com’era all’inizio, prima delle miniere e dei biomi speciali. Montagne e fiumi sono pericolosi, perché ogni volta che ci entri peschi una carta. Valgono le regole di Damamondo, tranne dove questo capitolo dice altro.', 'Che cos’è') +
      art('Giochi sulla mappa originale, oppure su una generata con cinque biomi: Pianura, Mare, Fiumi e laghi, Montagna e Alta montagna. Vulcani non ce ne sono.', 'Mappa') +
      art('Miniere, minerali, Banco, bacche, Coltivazioni, Aeroporti, strade, Carro, Nave Carro e Aereo Carro non esistono: tutto si paga in soldi. Le pozioni sono quattro, Stipendio+, Velocità, Curacittà e Congelamento.', 'Cosa non c’è') +
      art(`Il kit è uno solo, uguale per tutti: la Capitale, ${n(K.money)} soldi, ${K.S} Soldati, ${K.porto} Porti e ${K.ponte1} pezzi di ponte liv. 1.`, 'Kit') +
      '<h4>Il turno</h4>' +
      art('Movimenti e spari crescono andando avanti con i giri, ma con numeri un po’ diversi da quelli di Damamondo.', 'Limiti') +
      table(['Giri', 'Movimenti', 'Spari'], lim.map((l, i) => [i === lim.length - 1 ? l.a + ' e oltre' : l.a + '–' + l.b, l.m, l.s])) +
      art(`Una Superbomba vale <b>${C.BOMB.superbomba.shots} spari</b>. La Bomba ne vale ${C.BOMB.bomba.shots}, come in Damamondo.`, 'Bomba e Superbomba') +
      '<h4>Soldi e città</h4>' +
      art('I soldi passano istantaneamente da una tua città all’altra (Capitale, Città e Accampamenti), e puoi pagare da quella che vuoi. La Capitale però deve tenere sempre <b>più della metà</b> dei tuoi soldi. Il fondo minimo nelle Città qui non c’è.', 'Dove stanno i soldi') +
      art(`Ogni 10 giri la Capitale rende ${n(C.INCOME.cap)} soldi e ogni Città ${n(C.INCOME.citta)}.`, 'Rendita') +
      art('Se ti distruggono una città perdi i soldi che c’erano dentro. Quando cade la Capitale, il suo posto lo prende la tua Città più ricca; se non hai Città sei eliminato, anche se ti restano degli Accampamenti.', 'Città e Capitale distrutte') +
      '<h4>Le truppe</h4>' +
      art('Soldati, Elicotteri e Carrarmati nascono da Capitale, Città e Accampamenti, le Navi dai Porti.', 'Schieramento') +
      table(['Truppa', 'Gittata (cm)', 'Danno', 'Vita', 'Costo'], keys.map(k => [T[k].name, dec(T[k].range), n(T[k].dmg), n(T[k].hp), euro(k)])) +
      art('A terra la velocità si divide per 2 in Montagna e per 4 in Alta montagna; gittata e danno non cambiano mai. Fiumi e laghi li attraversi anche a guado, a metà velocità, ma peschi una carta. Sul ponte vai a velocità piena e non peschi niente.', 'I biomi') +
      table(['Velocità (cm per turno)', ...keys.map(k => T[k].name)], [['Pianura', 'P'], ['Montagna', 'M'], ['Alta montagna', 'A'], ['Fiume / lago', 'F'], ['Mare', 'S']].map(([name, b]) => [name, ...keys.map(k => speed(k, b))])) +
      art(`Nasce in acqua entro 1 cm da una tua città, senza bisogno del Porto, e va dappertutto: mare, fiumi e laghi. È <b>nascosto agli avversari</b>, che lo vedono solo quando spara (fino al tuo turno successivo) o quando una loro Nave gli arriva entro 2 cm. Chi lo vede può colpirlo con qualsiasi truppa. Porta ${DM.EXTRA_NORMAL ? DM.EXTRA_NORMAL.TROOP_CAP.U : DM.TROOP_CAP.U} punti truppa e non entra nelle flotte.`, 'Sottomarino') +
      '<h4>Edifici, armi e pozioni</h4>' +
      table(['Cosa', 'Costo', 'Note'], [
        ['Città', euro('citta'), 'vita ' + n(hp.citta)], ['Accampamento', euro('acc'), 'vita ' + n(hp.acc) + '; serve a schierare truppe'], ['Porto', euro('porto'), 'vita ' + n(hp.porto)],
        ['Pezzo di ponte liv. 1', euro('ponte1'), '1 cm; attraversa fiumi e laghi'], ['Miglioramento ponte', euro('upg_ponte'), 'porta al liv. 2 un pezzo (1 cm) di un ponte già costruito: sopra passano i Carrarmati, sotto le Navi'],
        ['Pezzo di muro', euro('muro'), '1 cm; vita ' + n(C.WALL.hp)], ['5 miglioramenti di muro', euro('upg_muro'), 'ogni pezzo migliorato ha ' + n(C.WALL.up) + ' di vita in più e un congelamento dentro'],
        ['Mina', euro('mina'), '1.000 di danno a ogni truppa'], ['Miglioramento mina', euro('upg_mina'), 'la mina colpisce anche gli Elicotteri'],
        ['Bomba', euro('bomba'), 'danno ' + n(C.BOMB.bomba.dmg)], ['Superbomba', euro('superbomba'), 'danno ' + n(C.BOMB.superbomba.dmg) + '; lascia per ' + C.BOMB.superbomba.radTurns + ' giri un’area radioattiva, che toglie ' + C.BOMB.superbomba.radDmg + ' di vita a turno a chi ci resta dentro'],
        ['Stipendio+', euro('poz_stipendio'), 'per 1 turno tre truppe o eserciti, scelti da te, fanno danni doppi'],
        ['Velocità', euro('poz_velocita'), 'una truppa o un esercito fa 1 cm in più; dove il terreno la rallenta, invece, la velocità raddoppia'],
        ['Curacittà', euro('poz_curacitta'), 'ridà 1.000 punti vita a un Accampamento, 2.000 a una Città, 4.000 alla Capitale'],
        ['Congelamento', euro('poz_congela'), 'ferma per 2 giri tutte le truppe entro 2 cm da un punto']]) +
      art('Scegli un punto qualsiasi della mappa: le truppe entro 2 cm, anche le tue, per 2 giri non si muovono, non sparano e non salgono o scendono dai mezzi. Colpirle però si può.', 'Congelamento') +
      art('La mina la compri in una città e la posi entro 1 cm da una tua truppa, sulla terra o in acqua. Gli avversari non la vedono. Quando un loro esercito passa o si ferma entro 0,75 cm, si blocca lì e ogni sua truppa subisce 1.000 di danno, come le altre truppe avversarie nel cerchio; poi la mina sparisce. Le tue truppe non la fanno esplodere, e gli Elicotteri ci passano sopra se non l’hai migliorata.', 'Mine') +
      art(`Le mura le compri a pezzi da 1 cm e le posi toccando l’inizio e la fine, al massimo ${C.WALL.max} cm alla volta, nel tuo territorio e mai sull’acqua. Bloccano le truppe di terra avversarie; passano invece le tue, gli Elicotteri e chi va per mare. Oltre il muro si può sparare, ma chi sta al riparo prende metà danno. Ogni pezzo si colpisce come un edificio e quando crolla apre un varco.`, 'Mura') +
      art('I miglioramenti di ponti, mura e mine li compri in una città come le pozioni, poi tocchi la cosa già costruita. Quando un pezzo di muro migliorato crolla, il congelamento che ha dentro ferma tutte le truppe entro 2 cm. Puoi anche farlo scattare tu quando vuoi, con un pulsante: il pezzo viene giù e congela.', 'Miglioramenti') +
      '<h4>Le carte</h4>' +
      art('All’inizio di ogni 5° giro il gioco pesca una carta dal mazzo «5 giri», e all’inizio di ogni 10° una dal mazzo «10 giri» (al 10°, al 20° e così via escono tutte e due). Valgono per tutti.', 'Carte dei giri') +
      art('Ogni volta che una truppa o un esercito si muove dentro la Montagna, l’Alta montagna o un fiume o lago (non sui ponti) peschi una carta del mazzo di quel bioma, anche se ci era già. Se nella stessa mossa attraversi più biomi, ne peschi una per ognuno. Gli Elicotteri da soli non pescano. Dopo una carta la mossa non si può annullare.', 'Carte dei biomi') +
      art('Ogni carta torna nel suo mazzo, quindi può uscire di nuovo. Le percentuali si arrotondano per difetto, ma valgono i minimi scritti sulla carta: se le truppe sono meno del minimo, le perdi tutte.', 'Mazzi e percentuali') +
      table(['Mazzo', 'Carta'], [['5 giri', 'giri5'], ['10 giri', 'giri10'], ['Montagna', 'M'], ['Fiume/lago', 'F'], ['Alta montagna', 'A']]
        .flatMap(([name, k]) => DM.CARDS[k].map(c => [name, c.text.replace(/^…/, '')]))) +
      '</section>';
  };

  // ---- i soldi del Classico ----
  const cityLike = s => s.k === 'cap' || s.k === 'citta' || s.k === 'acc';
  DM.moneyOf = (G, p) => G.sites.filter(s => s.o === p && cityLike(s)).reduce((t, s) => t + s.inv.mon, 0);
  // inventari da cui si paga: prima l'edificio scelto, poi le altre città del giocatore (i soldi si teletrasportano)
  DM.payInvs = (G, site) => !DM.isClassic() && !(DM.isZombie && DM.isZombie()) ? [DM.purse ? DM.purse(G, site) : site.inv]   // nel Classico e con gli zombi i soldi si teletrasportano
    : [site.inv].concat(G.sites.filter(s => s !== site && s.o === site.o && cityLike(s)).sort((a, b) => (a.k === 'cap') - (b.k === 'cap')).map(s => s.inv));
  // la Capitale deve avere più della metà dei soldi: se non ce l'ha, le città le mandano il necessario
  DM.balanceMoney = function (G, p) {
    if (!DM.isClassic()) return;
    const cap = DM.capitalOf(G, p);
    if (!cap) return;
    const others = G.sites.filter(s => s.o === p && s !== cap && cityLike(s)).sort((a, b) => b.inv.mon - a.inv.mon);
    let tot = DM.moneyOf(G, p);
    for (const s of others) {
      if (cap.inv.mon * 2 > tot || tot === 0) break;
      const need = Math.floor(tot / 2) + 1 - cap.inv.mon, t = Math.min(need, s.inv.mon);
      s.inv.mon -= t; cap.inv.mon += t;
    }
  };
  DM.balanceAll = G => { if (DM.isClassic()) G.players.forEach((q, p) => DM.balanceMoney(G, p)); };
  // sposta soldi tra la Capitale e un'altra città (in un senso o nell'altro), lasciando alla Capitale la maggioranza
  DM.moveMoney = function (G, site, amount, toSite) {
    if (!DM.isClassic()) return 'Solo nel Classico i soldi si spostano da soli.';
    const cap = DM.capitalOf(G, G.p);
    amount = Math.floor(+amount / 1000) * 1000;
    if (!site || site.o !== G.p || !cityLike(site) || site === cap) return 'Scegli una tua Città o un tuo Accampamento.';
    if (!cap) return 'Senza Capitale i soldi non si spostano.';
    if (!(amount > 0)) return 'Scrivi quanti soldi spostare (a multipli di 1.000).';
    const from = toSite ? cap : site, to = toSite ? site : cap;
    if (from.inv.mon < amount) return 'Lì ci sono solo ' + DM.fmtN(from.inv.mon) + ' soldi.';
    const tot = DM.moneyOf(G, G.p), capAfter = cap.inv.mon + (toSite ? -amount : amount);
    if (capAfter * 2 <= tot) return 'La Capitale deve tenere più della metà dei tuoi soldi: puoi spostare al massimo ' + DM.fmtN(Math.max(0, Math.floor((cap.inv.mon - Math.floor(tot / 2) - 1) / 1000) * 1000)) + ' soldi.';
    from.inv.mon -= amount; to.inv.mon += amount;
    return 'Spostati ' + DM.fmtN(amount) + ' soldi ' + (toSite ? 'dalla Capitale a ' + DM.nameOf(site.k) : 'alla Capitale') + '.';
  };
})(globalThis.DM = globalThis.DM || {});
