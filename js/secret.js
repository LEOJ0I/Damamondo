// Damamondo – le mappe segrete (Easter egg). Nessun DOM qui.
// Numero mappa 0 con le opzioni giuste: la Terra di oggi e la Terra com'era davvero in altre epoche.
// Altri numeri (con qualsiasi opzione): posti e momenti veri (39 = prefisso dell'Italia, 1492 = Colombo…).
// I biomi stanno dove sono (o erano) davvero: deserti, giungle, ghiacci, montagne, fiumi, laghi e vulcani,
// scritti con le coordinate vere (longitudine, latitudine) e approssimati alla scala della mappa.
(function (DM) {
  'use strict';
  const { MR } = DM, CR = 4;
  // la misura della mappa che si sta preparando (60 × 42, o più grande negli scenari grandi): la mette DM.secretSetup
  let W = 60, H = 42, CW = 240, CH = 168, FW = W * MR, FH = H * MR;   // CW × CH: griglia delle maschere (0,25 cm); FW × FH: griglia dei biomi (1 mm)
  const sizeOf = map => { W = map.W || 60; H = map.H || 42; CW = W * CR; CH = H * CR; FW = W * MR; FH = H * MR; };
  const MED = o => o.isl == 1 && o.hum == 2 && o.temp == 2 && o.comp == 2;
  const only = (o, k, v) => Object.keys({ isl: 1, hum: 2, temp: 2, comp: 2 }).every(z => z === k ? o[z] == v : o[z] == { isl: 1, hum: 2, temp: 2, comp: 2 }[z]);

  // ---------- l'elenco ----------
  const LIST = [
    { id: 'oggi', n: 0, ok: MED, name: 'la Terra di oggi', emoji: '🌍', hint: 'Il mondo com’è adesso comincia da zero, senza esagerare in niente.', fact: 'Circa il 71% della superficie della Terra è coperto dagli oceani: è per questo che dallo spazio sembra un pianeta blu.' },
    { id: 'pangea', n: 0, ok: o => only(o, 'isl', 0), name: 'la Pangea (250 milioni di anni fa)', emoji: '🦕', hint: 'Zero… e poche terre? No: una terra sola, tutta unita.', fact: '«Pangea» in greco vuol dire «tutta la Terra», e l’oceano che la circondava si chiamava Pantalassa, «tutto il mare». I continenti si muovono ancora oggi, di pochi centimetri all’anno.' },
    { id: 'glaciale', n: 0, ok: o => only(o, 'temp', 4), name: 'l’ultima era glaciale (20.000 anni fa)', emoji: '❄️', hint: 'Zero, e un freddo da mammut.', fact: 'Nell’ultima era glaciale il mare era circa 120 metri più basso di oggi: si poteva andare a piedi dall’Asia all’America e dalla Francia all’Inghilterra.' },
    { id: 'cretaceo', n: 0, ok: o => only(o, 'temp', 0), name: 'la Terra dei dinosauri (Cretaceo, 90 milioni di anni fa)', emoji: '🦖', hint: 'Zero, e un caldo da dinosauri.', fact: 'Nel Cretaceo faceva così caldo che ai poli non c’era ghiaccio, e un mare poco profondo tagliava in due il Nord America. Il Tirannosauro visse proprio alla fine di quest’epoca.' },
    { id: 'saharaverde', n: 0, ok: o => only(o, 'hum', 4), name: 'il Sahara verde (6.000 anni fa)', emoji: '🌿', hint: 'Zero, e tanta pioggia dove oggi c’è solo sabbia.', fact: '6.000 anni fa nel Sahara c’erano laghi, giraffe, elefanti e ippopotami: lo raccontano le pitture sulle rocce lasciate da chi ci viveva.' },
    { id: 'anello', n: 0, ok: o => only(o, 'comp', 4), name: 'l’Anello di fuoco: i vulcani veri della Terra', emoji: '🌋', hint: 'Zero, e la natura più estrema che ci sia.', fact: 'Nell’Anello di fuoco, intorno all’oceano Pacifico, ci sono circa tre quarti dei vulcani attivi della Terra, e lì avviene la maggior parte dei terremoti più forti.' },
    { id: 'italia', n: 39, name: 'l’Italia (39 è il suo prefisso)', emoji: '🇮🇹', hint: 'Lo Stivale risponde al telefono con questo numero.', fact: 'L’Etna, in Sicilia, è il vulcano attivo più alto d’Europa, e lo Stromboli erutta quasi senza sosta da migliaia di anni: i marinai lo chiamavano «il faro del Mediterraneo».' },
    { id: 'napoli', n: 79, name: 'il Golfo di Napoli nell’anno 79, quando il Vesuvio seppellì Pompei', emoji: '🌋', hint: 'L’eruzione più famosa della storia.', fact: 'Un testimone dell’eruzione del 79, Plinio il Giovane, la descrisse in due lettere: per questo le eruzioni di quel tipo si chiamano ancora oggi «pliniane».' },
    { id: 'mediterraneo', n: 753, name: 'il Mediterraneo dei Romani (Roma nasce nel 753 a.C.)', emoji: '🏛️', hint: 'L’anno in cui, secondo la leggenda, due gemelli fondarono una città.', fact: 'I Romani chiamavano il Mediterraneo «Mare Nostrum», cioè «il nostro mare», perché ne controllavano tutte le coste.' },
    { id: 'atlantico', n: 1492, name: 'l’Atlantico di Cristoforo Colombo (1492)', emoji: '⛵', hint: 'Tre caravelle trovano un nuovo mondo.', fact: 'Colombo partì il 3 agosto 1492 e toccò terra il 12 ottobre, alle Bahamas: fino alla fine pensò di essere arrivato in Asia, nelle «Indie».' },
    { id: 'nordatlantico', n: 1912, name: 'il Nord Atlantico del Titanic (1912), con i ghiacci', emoji: '🧊', hint: 'L’anno in cui una nave «inaffondabile» incontrò un iceberg.', fact: 'Il Titanic affondò nella notte tra il 14 e il 15 aprile 1912, durante il suo primo viaggio, dopo aver urtato un iceberg: si diceva che fosse inaffondabile.' },
    { id: 'himalaya', n: 8848, name: 'l’Himalaya (8848 metri: l’Everest)', emoji: '🏔️', hint: 'La montagna più alta del mondo.', fact: 'L’Himalaya cresce ancora di qualche millimetro all’anno, perché l’India continua a spingere contro l’Asia; sulla cima dell’Everest si trovano fossili di animali marini.' },
    { id: 'alpi', n: 4808, name: 'le Alpi (4808 metri: il Monte Bianco)', emoji: '⛰️', hint: 'La montagna più alta delle Alpi.', fact: 'La cima del Monte Bianco è una cupola di ghiaccio: per questo la sua altezza cambia un po’ da un anno all’altro, secondo quanta neve cade.' },
    { id: 'luna', n: 1969, name: 'la Luna (1969: il primo sbarco)', emoji: '🌕', hint: '«Questo è un piccolo passo per un uomo, ma un grande balzo per l’umanità.»', fact: 'Il 20 luglio 1969 Neil Armstrong fu il primo uomo a camminare sulla Luna. Le impronte degli astronauti sono ancora lì, perché sulla Luna non c’è vento.' }
  ];
  DM.SECRETS = LIST.map(s => ({ id: s.id, name: s.name, emoji: s.emoji, fact: s.fact, hint: s.hint }));   // fact: una curiosità vera, si legge quando la trovi
  // La mappa originale: il numero 6, ma solo dopo aver trovato tutte le altre (il menu mette opts.orig).
  // Senza opts.orig il 6 dà una mappa normale.
  const ORIG = { id: 'originale', n: 6, ok: o => !!o.orig, name: 'la mappa originale di Damamondo, disegnata a mano su quattro fogli', emoji: '📜', fact: 'Questa è la mappa su cui è nato Damamondo, a scuola: quattro fogli disegnati a mano e colorati a matita, su cui giocavano sei amici. Per questo il suo numero è il 6.' };
  DM.SECRET_ORIGINAL = { id: ORIG.id, name: ORIG.name, emoji: ORIG.emoji, fact: ORIG.fact };
  // Quale mappa segreta per queste opzioni e questo numero (o null)
  // le mappe degli scenari (opts.scen) non sono segrete da trovare: si scelgono in Nuova partita → Scenari
  DM.secretFor = (opts, seed) => (opts && opts.scen && DM.SCEN_DATA && DM.SCEN_DATA[opts.scen] ? { id: opts.scen, scen: true } : null) || (seed === ORIG.n && ORIG.ok(opts) ? ORIG : null) || LIST.find(s => s.n === seed && (!s.ok || s.ok(opts))) || null;
  DM.secretInfo = id => DM.SECRETS.concat(DM.SECRET_ORIGINAL).find(s => s.id === id) || null;

  // i dati di uno scenario per queste opzioni: quando uno scenario diventa più grande (D.sz), le partite salvate prima
  // (senza opts.sz) tengono la mappa di com'era (D.old: la vista e la terra della mappa 60 × 42)
  DM.scenData = (opts, id) => { const D = DM.SCEN_DATA[id]; return D && D.sz && !(opts && opts.sz) && D.old ? Object.assign({}, D, D.old, { sz: 0 }) : D; };

  // ---------- attrezzi ----------
  const decode = rle => {
    const m = new Uint8Array(CW * CH);
    rle.split(';').forEach((row, j) => { let i = 0, v = 0; row.split(',').forEach(r => { const n = parseInt(r, 36); if (v) m.fill(1, j * CW + i, j * CW + i + n); i += n; v ^= 1; }); });
    return m;
  };
  // proiezione: longitudine/latitudine ↔ cm della mappa
  const proj = v => ({
    x: lon => (lon - v[0]) / (v[1] - v[0]) * W, y: lat => (lat - v[2]) / (v[3] - v[2]) * H,
    lon: x => v[0] + x / W * (v[1] - v[0]), lat: y => v[2] + y / H * (v[3] - v[2]),
    cm: Math.abs(W / (v[1] - v[0]))   // cm per grado (in orizzontale)
  });
  function inPoly(pts, a, b) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > b) !== (yj > b) && a < (xj - xi) * (b - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function segDist(px, py, [ax, ay], [bx, by]) {
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  const lineDist = (pts, x, y) => { let d = Infinity; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(x, y, pts[i - 1], pts[i])); return d; };
  const code = b => DM.BIOMES.indexOf(b);

  // Regole "a zone": ognuna dice un bioma e dove (in gradi). Si guarda in ordine: vince la prima che contiene il punto.
  //  {b, p: [[lon,lat]…]} poligono · {b, e: [lon, lat, raggioLon, raggioLat]} ellisse · {b, l: [[lon,lat]…], w: gradi} linea con larghezza
  //  {b, f: (lon, lat) => vero/falso} funzione. "sea: true": vale per il mare (banchisa); le altre per la terra.
  function zone(rules, lon, lat, sea) {
    for (const r of rules) {
      if (!r.any && !!r.sea !== sea) continue;   // "any": vale per terra e mare (i laghi)
      if (r.p && inPoly(r.p, lon, lat)) return r.b;
      if (r.e && ((lon - r.e[0]) / r.e[2]) ** 2 + ((lat - r.e[1]) / r.e[3]) ** 2 <= 1) return r.b;
      if (r.l && lineDist(r.l, lon, lat) <= r.w) return r.b;
      if (r.f && r.f(lon, lat)) return r.b;
    }
    return sea ? 'S' : 'P';
  }

  // ---------- la Terra (oggi): zone in gradi ----------
  const RIVERS = [
    [[33, -1], [32.6, 3.5], [31.6, 9.5], [32.5, 15.6], [33.5, 18], [32.9, 21.8], [31.3, 25.5], [31.2, 30.5]],                  // Nilo
    [[-77, -4.5], [-73, -4.2], [-70, -3.4], [-65, -3.6], [-60, -3.2], [-55, -2.3], [-52, -1.6], [-50, -.3]],                   // Rio delle Amazzoni
    [[-95, 47.3], [-93, 44.9], [-91, 42], [-90.2, 38.6], [-89.6, 35], [-91, 32], [-90.6, 30], [-89.4, 29.2]],                // Mississippi
    [[-111, 45.9], [-104, 47.8], [-100.8, 46.8], [-96.5, 42.5], [-94.6, 39.1], [-90.2, 38.8]],                                // Missouri
    [[26.5, -8], [25.2, .5], [22, 1.8], [18, 1.2], [16.4, -1.5], [15.3, -4.3], [12.3, -6]],                                   // Congo
    [[-10.8, 10.9], [-8, 12.6], [-4, 14.4], [-3, 16.7], [0, 16.5], [2.3, 14], [4.4, 11.5], [6.5, 8], [6.2, 4.4]],             // Niger
    [[91, 33.5], [97, 32.5], [100, 28], [104, 28.8], [107, 29.7], [111.5, 30.4], [114.3, 30.6], [117, 31], [121.4, 31.4]],    // Fiume Azzurro
    [[96.5, 34.5], [103.6, 36], [106.8, 40], [110, 40.6], [110.5, 35], [114, 34.8], [117, 36.6], [118.9, 37.7]],             // Fiume Giallo
    [[78.5, 30], [80.3, 26.5], [83, 25.3], [87, 25.2], [88.5, 22.5]],                                                         // Gange
    [[79, 32.5], [75, 35], [72.5, 33.7], [71, 30.3], [68.5, 26], [67.5, 24]],                                                 // Indo
    [[33, 57], [38, 57.6], [44, 56.3], [48, 55.8], [49, 53.2], [46.5, 48.5], [47.8, 46.5]],                                   // Volga
    [[8.5, 48], [12, 48.7], [16.4, 48.2], [18.9, 47.5], [20.3, 44.8], [22.5, 44.2], [26, 43.7], [28, 44.5], [29.6, 45.2]],    // Danubio
    [[9.5, 47.5], [7.6, 47.6], [8.4, 49], [7.6, 50.4], [6.8, 51.2], [4.2, 51.9]],                                             // Reno
    [[7.3, 44.9], [8.6, 45.1], [10.6, 45.05], [12.55, 44.95]],                                                               // Po
    [[12, 43.8], [12.45, 42.7], [12.5, 42], [12.25, 41.73]],                                                                 // Tevere
    [[6.2, 46.2], [4.8, 45.7], [4.8, 44], [4.7, 43.4]],                                                                       // Rodano
    [[-3.8, 43], [-1.5, 42.1], [.8, 40.7]],                                                                                   // Ebro
    [[94, 33], [99, 29.5], [100.3, 22], [102.5, 18], [105.8, 15.2], [105.9, 11.5], [106.7, 9.8]],                            // Mekong
    [[86, 51], [84, 55.5], [80, 60.5], [69, 61], [66.5, 66.5]],                                                               // Ob
    [[93, 51.5], [92.5, 56], [90.5, 60], [87, 65], [86.5, 69.5]],                                                             // Enisej
    [[107, 55], [113, 58], [123, 60.5], [129.7, 62], [127, 68], [127, 72.5]],                                                 // Lena
    [[-117, 61], [-121.5, 62.5], [-124, 65.3], [-134, 68.5]],                                                                 // Mackenzie
    [[-47, -19.5], [-51.5, -22.7], [-54.6, -25.5], [-58.6, -27.4], [-59.3, -31], [-58.4, -34]],                               // Paraná
    [[148, -36.5], [144, -35.8], [140.5, -34.2], [139.3, -35.4]],                                                             // Murray
    [[24, -12], [23.5, -15.8], [25.8, -17.9], [28, -16.5], [31.5, -15.6], [35.5, -17.5], [36.3, -18.8]],                     // Zambesi
    [[-65, 3], [-67.5, 6], [-64, 8], [-61, 8.6]],                                                                             // Orinoco
    [[-76.5, 44.2], [-73.5, 45.5], [-71.2, 46.8], [-68, 48.5]],                                                               // San Lorenzo
    [[38.5, 38.5], [40, 36], [43.5, 33], [46, 31], [48, 30]]                                                                  // Tigri ed Eufrate
  ];
  const LAKES0 = [
    { b: 'F', p: [[46.7, 44.6], [47.5, 45.6], [49, 46.6], [51, 47], [53.3, 45.3], [52.8, 42.5], [54, 40.5], [53.9, 37.4], [51, 36.6], [49, 37.7], [48.6, 40.3], [49.5, 41], [47.5, 43]] },  // Caspio
    { b: 'F', e: [-87.5, 47.6, 3.2, 1] }, { b: 'F', e: [-87, 44, .8, 2.2] }, { b: 'F', e: [-82.3, 44.8, 1.5, 1.3] }, { b: 'F', e: [-81.2, 42.2, 2, .5] }, { b: 'F', e: [-77.8, 43.6, 1.4, .4] },  // Grandi Laghi
    { b: 'F', e: [33, -1, 1.4, 1.4] }, { b: 'F', l: [[103.7, 51.6], [109.9, 55.7]], w: .5 }, { b: 'F', e: [60, 45, 1.3, 1] },  // Vittoria, Bajkal, Aral
    { b: 'F', l: [[29.3, -3.3], [31.2, -8.7]], w: .45 }, { b: 'F', e: [31.5, 60.8, 1.2, .8] }, { b: 'F', e: [-69.4, -15.8, .7, .5] },
    { b: 'F', e: [-121, 66, 2.5, 1] }, { b: 'F', e: [-114.5, 61.5, 2.5, .7] }, { b: 'F', l: [[-97.8, 50.5], [-98.5, 53.7]], w: .5 }, { b: 'F', l: [[73.5, 46.2], [79, 46.8]], w: .4 },
    { b: 'F', e: [12.3, 45.4, .1, .12] }, { b: 'F', e: [10.65, 45.65, .12, .3] }, { b: 'F', e: [6.55, 46.45, .35, .1] }  // laguna di Venezia, Garda, Lemano
  ];
  const LAKES = LAKES0.map(r => Object.assign({ any: true }, r));
  // montagne (le alte prima), deserti, giungle, paludi; le larghezze sono in gradi
  const ANDES = [[-78.5, 1], [-77.5, -6], [-75.5, -11], [-71, -15], [-68.5, -19], [-68.2, -24], [-69.8, -30], [-70.3, -33], [-71, -39], [-72, -46], [-73.3, -50]];
  const ALPS = [[7.2, 44.2], [7, 45], [6.9, 45.85], [7.8, 45.95], [8.5, 46.4], [9.8, 46.4], [10.5, 46.5], [11.8, 46.7], [12.7, 47.05], [13.8, 47.1], [15.5, 47.6]];
  // la cresta delle Alpi negli scenari: dalle Alpi Marittime (sopra il Col di Tenda) alle Alpi Giulie, senza buchi.
  // Restano aperte la costa ligure (verso Massalia) e la porta di Lubiana (dalla Carniola al Friuli), come nella storia.
  const ALP_CREST = [[[7.5, 44.2], [7.2, 44.22], [6.95, 44.4], [7.05, 44.7], [6.95, 45.0], [6.9, 45.25], [7.0, 45.5], [6.86, 45.83], [7.17, 45.87], [7.55, 45.98],
    [7.87, 45.94], [8.03, 46.25], [8.4, 46.45], [8.6, 46.55], [9.0, 46.5], [9.33, 46.5], [9.65, 46.4], [9.9, 46.38], [10.2, 46.4], [10.55, 46.5], [11.0, 46.8], [11.5, 47.0], [12.0, 47.05],
    [12.5, 47.08], [13.0, 47.0], [13.5, 46.55], [13.8, 46.38], [14.05, 46.3]], .1];
  const APENNINES = [[8.6, 44.45], [10, 44.3], [11.2, 44.05], [12.1, 43.6], [13, 42.9], [13.55, 42.45], [14.1, 42], [14.8, 41.3], [15.4, 40.6], [16.2, 39.9], [16.3, 39], [15.9, 38.3]];
  const HIGH = [
    { b: 'A', p: [[73, 37], [77, 36.5], [80, 35.8], [86, 35.2], [92, 35], [98, 33.5], [99, 30], [97, 28], [92, 27.5], [88, 27.5], [84, 28.2], [80.5, 29.5], [77, 31.2], [74.5, 34]] },  // Himalaya e Tibet
    { b: 'A', p: [[67, 37.5], [71, 39.5], [75, 39.5], [77, 36.5], [73, 35], [70, 35.5]] },                                  // Pamir e Hindu Kush
    { b: 'A', p: [[-71, -14.5], [-66, -15.5], [-65.5, -21], [-67.5, -24], [-69, -22], [-70.5, -17]] },                      // Altipiano andino
    { b: 'A', l: ANDES, w: .9 }, { b: 'A', l: ALPS, w: .3 }
  ];
  const MOUNT = [
    { b: 'M', l: ANDES, w: 2.2 }, { b: 'M', l: ALPS, w: .9 }, { b: 'M', l: APENNINES, w: .45 },
    { b: 'M', l: [[-138, 61], [-125, 57], [-117, 52], [-113, 48], [-110, 44], [-106.5, 40], [-105.5, 36], [-107, 32]], w: 2.2 },  // Montagne Rocciose
    { b: 'M', l: [[-123, 49], [-121.5, 44], [-120, 38.5]], w: .8 },                                                         // Cascate e Sierra Nevada
    { b: 'M', l: [[-108, 30], [-104, 24], [-100, 20], [-97, 17.5]], w: 1.2 },                                               // Sierra Madre
    { b: 'M', l: [[-85, 34], [-81, 37], [-78, 39.5], [-75, 41.8], [-71, 44.2], [-68, 46]], w: 1 },                          // Appalachi
    { b: 'M', l: [[-1.5, 43], [3, 42.5]], w: .45 }, { b: 'M', l: [[17.5, 48.5], [22, 49.2], [25, 47.8], [26, 45.6], [22.5, 45]], w: .6 },  // Pirenei, Carpazi
    { b: 'M', l: [[38, 44.5], [42, 43.3], [46, 42], [49.5, 40.5]], w: .8 }, { b: 'M', l: [[45.5, 37], [48, 33.5], [51, 30], [55, 27.5]], w: 1.3 },  // Caucaso, Zagros
    { b: 'M', l: [[59.5, 51.5], [59, 56], [59.5, 61], [63, 67.5], [66, 69]], w: .7 }, { b: 'M', l: [[6.5, 58.5], [8.5, 61.5], [12.5, 63.5], [15, 66.5], [18.5, 68.5], [22, 70]], w: 1.2 },  // Urali, Alpi scandinave
    { b: 'M', l: [[-9.5, 30.5], [-5, 32], [-1, 33.5], [3, 35.5], [9, 36.5]], w: .9 }, { b: 'M', e: [39, 10, 4, 4] },       // Atlante, altopiano etiopico
    { b: 'M', l: [[70, 42.3], [76, 42], [80, 42.5], [86, 43.5], [90, 46.5], [90, 49.5], [87, 49.5]], w: 1.6 },              // Tien Shan e Altaj
    { b: 'M', l: [[145.5, -16], [147, -22], [151, -29], [149.5, -34], [147, -37.5]], w: .9 },                               // Grande Catena Divisoria
    { b: 'M', l: [[167, -46], [171, -43.5], [173, -41.5]], w: .6 }, { b: 'M', l: [[-153, 63], [-147, 63.4], [-141, 61.5]], w: 1.2 },  // Alpi neozelandesi, Alaska
    { b: 'M', l: [[27, -31], [29.5, -29], [31, -26]], w: .6 }, { b: 'M', l: [[29.5, 37], [33, 37.2], [36.5, 37.5], [40, 38.5]], w: .7 },  // Drakensberg, Tauro
    { b: 'M', l: [[14.5, 45.8], [15.5, 44.8], [17, 43.8], [18.5, 42.8], [19.8, 42.2], [20.5, 41.2], [21.2, 39.5]], w: .6 },  // Dinaridi e Pindo
    { b: 'M', l: [[138, 36.5], [137.8, 35.5]], w: .6 }                                                                       // Alpi giapponesi
  ];
  const DESERT = [
    { b: 'D', p: [[-17, 21], [-16, 27], [-12, 29], [-5, 30.5], [2, 31.5], [9, 32], [11, 30.5], [20, 30.8], [29, 30.8], [33, 29], [35, 24], [37, 19], [34, 15.5], [27, 15], [20, 15.5], [14, 15.5], [5, 16], [-5, 15.5], [-12, 16], [-16.5, 17]] },  // Sahara
    { b: 'D', p: [[34.8, 29.5], [39, 32], [44, 31], [47.5, 29.8], [50, 26], [56, 24.5], [59, 22.3], [55, 17.5], [52, 16.5], [45, 13.5], [43, 15.5], [39, 21], [36, 26]] },  // Arabia
    { b: 'D', p: [[50, 35], [55, 35.8], [60, 35.5], [61.5, 31], [63, 28], [70, 28.5], [73.5, 27], [72, 24.5], [68, 24], [62, 25.5], [57, 27], [53, 30], [51, 32.5]] },  // Iran e Thar
    { b: 'D', p: [[52.5, 42], [56, 45], [62, 46], [67, 45], [68, 41], [63, 38], [58, 37.5], [54, 38]] }, { b: 'D', e: [83, 39, 7, 2.3] },  // Karakum, Taklamakan
    { b: 'D', p: [[92, 45], [98, 46.5], [106, 45.3], [112, 44], [114, 42.5], [106, 40], [99, 40], [94, 41.5]] },             // Gobi
    { b: 'D', p: [[114.5, -21.5], [118, -20], [126, -19.5], [132, -18], [138, -19.5], [143, -23], [146, -27.5], [143, -31], [138, -31.5], [133, -31.5], [126, -31], [120, -30], [116, -27]] },  // Australia
    { b: 'D', p: [[12, -17], [15, -17.5], [21, -19.5], [25, -21], [27, -24.5], [24, -27.5], [20, -29.5], [16.5, -29], [15, -26], [13, -21]] },  // Kalahari e Namib
    { b: 'D', p: [[-71, -17.5], [-69, -18], [-68.5, -26], [-70.5, -29], [-71.5, -27]] },                                      // Atacama
    { b: 'D', p: [[-120, 36], [-115, 40], [-112, 41.5], [-108, 38], [-106, 33], [-104, 29], [-102, 26], [-106, 24], [-110, 26], [-114, 30], [-117, 32.5]] },  // deserti nordamericani
    { b: 'D', p: [[41, 11], [44, 10.5], [51, 11.8], [50, 6], [47, 4], [42, 2], [40, 4]] }                                    // Corno d'Africa
  ];
  const JUNGLE = [
    { b: 'G', p: [[-79, 2], [-75, 6], [-67, 6], [-60, 6.5], [-53, 4], [-50, 1.5], [-46, -2], [-44, -4], [-47, -8], [-55, -12], [-63, -13], [-69, -12.5], [-74, -10], [-77, -5]] },  // Amazzonia
    { b: 'G', p: [[-92, 18.5], [-88, 18], [-83, 15], [-80, 9], [-77, 8], [-79, 9.5], [-84, 11], [-87, 13.5], [-91, 15]] },   // America centrale
    { b: 'G', p: [[-13, 9.5], [-8, 8], [-2, 7], [3, 7], [9, 6.5], [13, 5], [18, 5.5], [24, 5], [30, 3], [30.5, -2], [28, -6], [22, -6.5], [17, -5], [12.5, -5], [9, -1], [9.5, 3], [6, 4.3], [-2, 4.7], [-8, 4.5], [-13, 7.5]] },  // Congo e Africa occidentale
    { b: 'G', p: [[92, 21], [97, 21], [100, 20.5], [106, 21], [108, 17], [109, 12], [105, 9], [100, 7], [99, 2], [104, 1], [110, -1], [115, -3], [120, -3], [125, -7], [141, -5], [150, -6], [155, -6], [152, -10], [143, -9], [135, -5], [129, -8], [120, -9], [113, -8.5], [106, -7], [100, -3], [95, 3], [97, 9], [97.5, 16]] },  // Sud-est asiatico
    { b: 'G', p: [[108.5, 2], [111, 7.5], [117.5, 7.2], [119.5, 5], [118, -1], [116, -4.5], [110, -3.5]] }, { b: 'G', p: [[95, 5.8], [98, 4], [104, -2], [106, -6], [102, -5.5], [96, 1]] },  // Borneo, Sumatra
    { b: 'G', p: [[118, 5], [127, 6], [126, 13], [124, 18], [120, 18.5], [118, 10]] }, { b: 'G', p: [[89, 27.5], [96, 28], [95, 22], [92, 21.5]] },  // Filippine, India nord-est
    { b: 'G', p: [[48, -14], [50, -15], [49.5, -20], [47, -25], [46.5, -24], [48, -18]] }, { b: 'G', p: [[143, -11], [146, -15], [146.5, -19], [145, -17], [143, -14]] }
  ];
  const SWAMP = [
    { b: 'L', e: [-57, -18, 2.2, 2] }, { b: 'L', e: [89.5, 22, 1.6, .8] }, { b: 'L', p: [[64, 59], [66, 64], [78, 66], [86, 64], [82, 58], [72, 56]] },  // Pantanal, Sundarbans, Siberia
    { b: 'L', e: [30.5, 8, 2.5, 2] }, { b: 'L', e: [-80.8, 26, .9, 1] }, { b: 'L', e: [22.7, -19.3, 1.3, 1] }, { b: 'L', e: [47, 31, 1.2, .8] },  // Sudd, Everglades, Okavango, Mesopotamia
    { b: 'L', p: [[-95, 57.5], [-90, 57], [-82, 55], [-80, 51.5], [-86, 52.5], [-93, 55]] }, { b: 'L', e: [12.25, 44.8, .18, .15] }  // Baia di Hudson, delta del Po
  ];
  const ICE = [{ b: 'H', f: (lon, lat) => lat < -63 }, { b: 'H', p: [[-74, 76], [-60, 82], [-30, 84], [-10, 82], [-18, 75], [-21, 70], [-32, 68], [-40, 64], [-43, 59.5], [-50, 61], [-54, 66], [-58, 75]] }];
  const TUNDRA = [{ b: 'T', f: (lon, lat) => lat > 66 || (lat > 60 && (lon < -60 || lon > 60)) || (lat > 58 && lon > 140) }];
  const SEA_ICE = [{ b: 'I', sea: true, f: (lon, lat) => lat > 78 || lat < -65 }];
  const today = (extra) => [].concat(extra || [], LAKES, ICE, HIGH, MOUNT, DESERT, JUNGLE, SWAMP, TUNDRA, SEA_ICE);

  // vulcani veri: [lon, lat, con la lava (Lavico)]
  const V_TODAY = [[15, 37.75, 1], [138.7, 35.4, 0], [105.4, -6.1, 1], [-98.6, 19, 1], [37.35, -3.07, 0], [-19.7, 63.98, 1]];
  const V_RING = V_TODAY.concat([[14.43, 40.82, 1], [130.66, 31.58, 1], [120.35, 15.13, 0], [123.69, 13.26, 1], [110.45, -7.54, 1], [118, -8.25, 0],
    [175.57, -39.28, 1], [160.64, 56.06, 1], [-163.97, 54.75, 1], [-153.43, 59.36, 0], [-122.18, 46.2, 0], [-103.62, 19.51, 1], [-90.88, 14.47, 1],
    [-84.7, 10.46, 1], [-78.44, -.68, 0], [-71.41, -16.29, 0], [-71.94, -39.42, 1], [-155.29, 19.41, 1], [29.25, -1.52, 1], [40.67, 13.6, 1], [-16.64, 28.27, 0]]);

  // Era glaciale: ponti di terra (mare più basso di 120 m), calotte di ghiaccio, banchisa più a sud
  const BRIDGES = [
    [[95, 6], [100, 8], [105, 10], [109, 9], [110, 4], [117, 6], [119, 1], [117, -4], [115, -8.5], [110, -8], [105, -6.5], [101, -3], [96, 3]],  // Sonda
    [[130, -9], [136, -6], [142, -8.5], [147, -9.5], [142, -12], [136, -12], [131, -11]], [[143.5, -38.5], [148.5, -38.5], [148.5, -40.5], [144, -40.5]],  // Sahul, stretto di Bass
    [[-6, 51], [-5, 49.5], [3, 50.5], [8, 53.5], [8, 55.5], [4, 56], [-1, 56], [-6, 55]],                                     // Doggerland: Gran Bretagna unita all'Europa
    [[48, 30], [51, 27], [56, 26], [56, 24.5], [51.5, 24], [49, 27]], [[117, 40], [122, 40.5], [126, 37], [127, 33], [124, 28], [121, 28], [119, 32], [118, 37]],  // Golfo Persico, Mar Giallo
    [[-81.5, 25], [-79, 27], [-77, 26], [-78, 24]], [[-68, -55], [-64, -55], [-58, -52], [-56, -46], [-58, -40], [-62, -40], [-66, -44], [-66, -48]],  // Florida, Patagonia
    [[105, 73], [140, 73], [150, 72], [150, 76], [110, 77]], [[-169, 63], [-160, 60], [-157, 58], [-163, 54], [-169, 55]], [[178, 62], [191, 63], [191, 56], [178, 58]]  // Siberia, Beringia (ai due bordi)
  ];
  const ICE_AGE = [
    { b: 'H', f: (lon, lat) => lat < -60 }, ICE[1],
    { b: 'H', p: [[-140, 60], [-135, 58], [-128, 50], [-123, 47], [-118, 48], [-110, 48.5], [-102, 46], [-97, 43], [-93, 40], [-89, 38], [-85, 39], [-82, 40], [-78, 41], [-73, 41], [-70, 42], [-63, 44], [-55, 47], [-52, 52], [-60, 60], [-75, 64], [-80, 70], [-90, 77], [-110, 80], [-130, 76], [-140, 69]] },  // Laurentide e Cordigliera
    { b: 'H', p: [[-11, 54], [-6, 51.5], [-2, 52], [2, 53], [8, 53], [13, 52.5], [20, 52.5], [26, 54], [32, 57], [38, 60], [44, 63], [52, 64], [60, 67], [66, 72], [60, 78], [30, 81], [12, 81], [0, 72], [-8, 62], [-12, 57]] },  // Fennoscandia e Isole britanniche
    { b: 'H', p: [[-76, -38], [-71, -38], [-71, -56], [-76, -56]] }, { b: 'H', e: [10, 46.3, 4, 1.2] }                       // Patagonia, Alpi
  ];
  const ICE_AGE_SEA = [{ b: 'I', sea: true, f: (lon, lat) => lat > 58 || lat < -52 || (lat > 46 && lon > -65 && lon < 10) }];
  const COLD = [{ b: 'T', f: (lon, lat) => (lat > 44 && lon > -12 && lon < 140) || (lat > 36 && lon > -125 && lon < -60) || lat > 60 }];
  const DRY = [
    { b: 'D', p: [[-17, 18], [-16, 30], [-10, 33], [10, 34], [33, 32], [37, 25], [40, 14], [30, 12], [15, 12], [0, 13], [-12, 13]] },  // Sahara più grande
    { b: 'G', p: [[-72, 0], [-60, 2], [-52, 1], [-55, -5], [-65, -8], [-72, -6]] }, { b: 'G', p: [[12, 3], [24, 3], [28, 0], [24, -3], [14, -2]] },  // foreste rifugio
    { b: 'G', p: [[95, 5], [119, 6], [118, -4], [105, -6], [100, -2]] }
  ];
  // Sahara verde: savana, il Mega-Ciad, il lago Fezzan e fiumi oggi scomparsi
  const GREEN = [
    { b: 'F', e: [17, 15.5, 4.5, 3.5] }, { b: 'F', e: [13, 26.5, 2, 1.5] }, { b: 'F', e: [36, 3.5, .9, 2.4] },               // Mega-Ciad, Fezzan, Turkana più grande
    { b: 'L', e: [-4, 14.5, 2, 1.3] }, { b: 'L', e: [17, 15.5, 6, 4.8] },                                                    // paludi del delta del Niger interno e attorno al Ciad
    { b: 'D', p: [[22, 23], [30, 23], [31, 30], [24, 30.5], [21, 27]] },                                                     // il Grande Mare di Sabbia resta deserto
    { b: 'P', p: [[-17, 15], [-16, 28], [-5, 31], [10, 33], [33, 31], [37, 18], [34, 14], [0, 14]] }, { b: 'P', p: [[34.8, 29.5], [47.5, 29.8], [59, 22.3], [52, 16.5], [43, 15.5], [36, 26]] }  // savana dove oggi c'è il deserto
  ];
  const GREEN_RIVERS = [[[5, 24], [0, 23], [-6, 21.5], [-12, 20.5], [-16.5, 20.2]], [[24, 17], [30, 17.8], [32.5, 18]], [[11, 24], [13, 26.5], [17, 30], [19, 30.8]]];

  // ---------- costruzione della griglia dei biomi ----------
  // landFine(x, y): terra o mare (con un po' di rumore per coste naturali); zone a 0,25 cm; fiumi e laghi a 1 mm
  function build(map, o) {
    const { nz } = map.n, P = o.view ? proj(o.view) : null;
    const cells = new Uint8Array(FW * FH), coarse = new Array(CW * CH);
    const jit = o.jit || .6;   // spostamento delle zone (gradi), per bordi naturali
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
      const x = (i + .5) / CR, y = (j + .5) / CR, land = o.mask[j * CW + i];
      if (P) {
        const lon = P.lon(x) + (nz(x + 33, y + 7, .7) - .5) * jit, lat = P.lat(y) + (nz(x + 71, y + 19, .7) - .5) * jit;
        coarse[j * CW + i] = zone(o.rules, lon, lat, !land);
      } else coarse[j * CW + i] = o.zone(x, y, !land);
    }
    // terra/mare a 1 mm: media dei quadratini vicini + rumore
    const m = o.mask, mv = (i, j) => m[Math.max(0, Math.min(CH - 1, j)) * CW + Math.max(0, Math.min(CW - 1, i))];
    for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
      const x = (i + .5) / MR, y = (j + .5) / MR, gx = x * CR - .5, gy = y * CR - .5, i0 = Math.floor(gx), j0 = Math.floor(gy), a = gx - i0, b = gy - j0;
      const v = mv(i0, j0) * (1 - a) * (1 - b) + mv(i0 + 1, j0) * a * (1 - b) + mv(i0, j0 + 1) * (1 - a) * b + mv(i0 + 1, j0 + 1) * a * b;
      const land = v + (nz(x + 5, y + 9, 2.2) - .5) * .35 > .5;
      // la zona: quella del quadratino (spostata un po' col rumore), ma terra resta terra e mare resta mare
      const ci = Math.max(0, Math.min(CW - 1, Math.floor((x + (nz(x, y, 1.6) - .5) * .5) * CR))), cj = Math.max(0, Math.min(CH - 1, Math.floor((y + (nz(x + 9, y, 1.6) - .5) * .5) * CR)));
      let z = coarse[cj * CW + ci];
      if (land && (z === 'S' || z === 'I')) z = coarse[Math.floor(y * CR) * CW + Math.floor(x * CR)];
      if (land && (z === 'S' || z === 'I')) z = 'P';
      if (!land && !'SIF'.includes(z)) z = P ? zone(o.rules, P.lon(x), P.lat(y), true) : o.zone(x, y, true);
      cells[j * FW + i] = code(z);
    }
    // fiumi (sulla terra) a 1 mm
    const F = code('F'), wr = o.riverW || .11;
    (o.rivers || []).forEach(line => {
      const pts = P ? line.map(([lo, la]) => [P.x(lo), P.y(la)]) : line;
      for (let k = 1; k < pts.length; k++) {
        const [ax, ay] = pts[k - 1], [bx, by] = pts[k];
        for (let y = Math.min(ay, by) - wr; y <= Math.max(ay, by) + wr; y += 1 / MR) for (let x = Math.min(ax, bx) - wr; x <= Math.max(ax, bx) + wr; x += 1 / MR) {
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const idx = Math.floor(y * MR) * FW + Math.floor(x * MR);
          if (cells[idx] === code('S') || cells[idx] === code('I')) continue;
          if (segDist(x, y, [ax, ay], [bx, by]) <= wr) cells[idx] = F;
        }
      }
    });
    // creste (sulla terra, sopra i fiumi): linee continue di Alta montagna larghe almeno 3 mm, che non si saltano a 1 mm per volta
    const A = code('A');
    (P ? o.ridges || [] : []).forEach(([line, w]) => {
      const pts = line.map(([lo, la]) => [P.x(lo), P.y(la)]), wr = Math.max(.15, w * P.cm);
      for (let k = 1; k < pts.length; k++) {
        const [ax, ay] = pts[k - 1], [bx, by] = pts[k];
        for (let y = Math.min(ay, by) - wr; y <= Math.max(ay, by) + wr; y += 1 / MR) for (let x = Math.min(ax, bx) - wr; x <= Math.max(ax, bx) + wr; x += 1 / MR) {
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const idx = Math.floor(y * MR) * FW + Math.floor(x * MR);
          if (cells[idx] === code('S') || cells[idx] === code('I')) continue;
          if (segDist(x, y, [ax, ay], [bx, by]) <= wr) cells[idx] = A;
        }
      }
    });
    if (o.post) o.post(cells, P);
    return cells;
  }
  const dilate = (m, n) => { let a = m; for (let k = 0; k < n; k++) { const b = a.slice(); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) if (!a[j * CW + i] && ((i > 0 && a[j * CW + i - 1]) || (i < CW - 1 && a[j * CW + i + 1]) || (j > 0 && a[(j - 1) * CW + i]) || (j < CH - 1 && a[(j + 1) * CW + i]))) b[j * CW + i] = 1; a = b; } return a; };
  const maskFrom = fn => { const m = new Uint8Array(CW * CH); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) m[j * CW + i] = fn((i + .5) / CR, (j + .5) / CR) ? 1 : 0; return m; };
  // distanza dal mare (in quadratini da 0,25 cm)
  function coastDist(m) {
    const d = new Int16Array(CW * CH).fill(-1), q = [];
    for (let k = 0; k < m.length; k++) if (!m[k]) { d[k] = 0; q.push(k); }
    for (let h = 0; h < q.length; h++) { const k = q[h], i = k % CW; for (const n of [i > 0 ? k - 1 : -1, i < CW - 1 ? k + 1 : -1, k - CW, k + CW]) if (n >= 0 && n < m.length && d[n] < 0) { d[n] = d[k] + 1; q.push(n); } }
    return d;
  }
  const vToMap = (P, list, lavic) => list.map(([lo, la, z]) => [P.x(lo), P.y(la), !!(lavic === undefined ? z : lavic), .55]);

  // ---------- le mappe ----------
  const MASK = id => decode(DM.SECRET_MASKS[id].rle), VIEW = id => DM.SECRET_MASKS[id].view;
  const MAKERS = {
    // i quattro fogli ricopiati dalle foto: solo pianura, mare, fiumi e laghi, montagna, alta montagna
    originale: map => {
      const cells = new Uint8Array(FW * FH);
      DM.SECRET_ORIG.split(';').forEach((row, j) => { let i = 0; row.replace(/([A-Z])([0-9a-z]+)/g, (_, b, n) => { n = parseInt(n, 36); cells.fill(code(b), j * FW + i, j * FW + i + n); i += n; }); });
      map.volc = [];
      return { cells };
    },
    oggi: map => { const v = VIEW('mondo'); map.volc = vToMap(proj(v), V_TODAY); return { view: v, mask: MASK('mondo'), rules: today(), rivers: RIVERS }; },
    anello: map => { const v = VIEW('mondo'); map.volc = vToMap(proj(v), V_RING); return { view: v, mask: MASK('mondo'), rules: today(), rivers: RIVERS }; },
    saharaverde: map => { const v = VIEW('mondo'); map.volc = vToMap(proj(v), V_TODAY); return { view: v, mask: MASK('mondo'), rules: today(GREEN), rivers: RIVERS.concat(GREEN_RIVERS) }; },
    glaciale: map => {
      const v = VIEW('mondo'), P = proj(v), base = dilate(MASK('mondo'), 1);
      const mask = maskFrom((x, y) => base[Math.floor(y * CR) * CW + Math.floor(x * CR)] || BRIDGES.some(p => inPoly(p, P.lon(x), P.lat(y))));
      map.volc = vToMap(P, V_TODAY);
      return { view: v, mask, rules: [].concat(LAKES.slice(0, 1), ICE_AGE, HIGH, DRY, MOUNT, DESERT, COLD, SWAMP, ICE_AGE_SEA), rivers: RIVERS.filter((r, i) => ![3, 21, 26].includes(i)) };
    },
    pangea: map => {
      // un solo supercontinente al centro, il mare della Tetide che entra da est, l'oceano Pantalassa tutto intorno
      const { nz } = map.n, wob = (x, y) => (nz(x * .9 + 3, y * .9, .35) - .5) * 1.8;
      // Laurasia (a nord) e Gondwana (a sud) sono un solo continente a ovest; a est si apre il mare della Tetide
      const LAUR = [[17, 5], [26, 3.5], [36, 4], [44, 6], [50, 9], [52, 13], [49, 16], [42, 17.5], [36, 18.5], [32, 20], [30, 24], [24, 25], [17, 25], [13, 20], [14, 11]];
      const GOND = [[14, 18], [22, 18], [29, 19], [31, 21], [34, 23], [37, 25], [40, 27], [42, 31], [40, 35], [34, 38.5], [26, 39.5], [18, 38], [13, 34], [11, 28], [12, 23]];
      const ISL = [[38, 21.5, 2, .7], [44, 21, 1.6, .6], [53, 17.5, 2.4, 1.4], [55.5, 12.5, 1.8, 1.6], [7, 12, .9, .6], [6, 30, .7, .5]];
      const mask = maskFrom((x, y) => { const a = x + wob(x, y), b = y + wob(y + 40, x); return inPoly(LAUR, a, b) || inPoly(GOND, a, b) || ISL.some(([cx, cy, rx, ry]) => ((a - cx) / rx) ** 2 + ((b - cy) / ry) ** 2 <= 1); });
      // i Monti Centrali della Pangea: dove si sono scontrati i due continenti (oggi Appalachi, Mauritanidi, Caledonidi)
      const dist = coastDist(mask), MOUNTS = [[13, 27], [16, 24.5], [20, 22.5], [24, 21.5], [28, 20.5], [31, 19.5]], lat = y => 90 - y / H * 180;
      map.volc = [[46, 7, true, .5], [41, 20.4, true, .55], [24, 31, false, .6]];
      return {
        mask, rivers: [[[22, 19], [19, 13], [17.5, 6.5]], [[20, 23], [24, 30], [27, 38.5]], [[33, 23.5], [36, 21.5]]],
        zone: (x, y, sea) => {
          const k = Math.floor(y * CR) * CW + Math.floor(x * CR), d = dist[k] / CR, la = lat(y);
          if (sea) return 'S';   // nel Triassico ai poli non c'era ghiaccio
          const md = lineDist(MOUNTS, x, y);
          if (md < .45) return 'A';
          if (md < 1.3) return 'M';
          if (Math.abs(la) > 62) return 'T';
          if (d > 3 && Math.abs(la) < 40) return 'D';             // l'interno: un deserto enorme (lontano dal mare non piove)
          if (x > 30 && y > 16 && y < 27 && d < 1.2) return 'L';   // le coste calde della Tetide: paludi
          if (Math.abs(la) < 15) return 'G';                       // all'equatore: foreste
          return 'P';
        }
      };
    },
    cretaceo: map => {
      // 90 milioni di anni fa: Atlantico stretto, un mare in mezzo al Nord America, l'India isola, Australia attaccata all'Antartide, niente ghiaccio
      const v = VIEW('mondo'), P = proj(v), { nz } = map.n;
      const LANDS = [
        [[-150, 70], [-130, 72], [-118, 62], [-110, 48], [-108, 38], [-104, 28], [-98, 20], [-102, 18], [-112, 26], [-122, 40], [-130, 52], [-145, 58], [-158, 64]],  // Laramidia
        [[-100, 72], [-85, 74], [-70, 70], [-62, 58], [-58, 48], [-66, 40], [-75, 33], [-82, 28], [-88, 30], [-90, 36], [-92, 44], [-95, 55], [-100, 64]],             // Appalachia
        [[-72, 82], [-40, 82], [-28, 72], [-40, 62], [-50, 60], [-58, 66], [-66, 74]],                                                                                 // Groenlandia
        [[-25, 40], [-17, 43], [-11, 41], [-13, 36], [-21, 35]], [[-8, 72], [10, 72], [25, 68], [25, 58], [12, 55], [0, 58], [-6, 64]],                               // Iberia, Baltica
        [[-5, 52], [5, 53], [8, 48], [0, 46], [-6, 48]], [[10, 50], [18, 51], [20, 47], [12, 45]],                                                                     // isole europee
        [[30, 72], [70, 76], [110, 76], [150, 70], [160, 62], [145, 52], [130, 40], [120, 25], [105, 15], [95, 22], [80, 32], [60, 38], [45, 42], [38, 48], [34, 58]],  // Asia
        [[-25, 25], [-18, 32], [0, 33], [15, 30], [25, 28], [30, 20], [38, 10], [42, 0], [35, -15], [28, -30], [18, -36], [8, -30], [2, -12], [-5, 0], [-15, 2], [-25, 10]],  // Africa
        [[-70, 8], [-55, 7], [-38, -2], [-32, -8], [-34, -20], [-42, -30], [-52, -40], [-62, -52], [-70, -55], [-73, -45], [-72, -30], [-78, -15], [-80, -3]],       // Sud America
        [[50, -5], [58, -3], [62, -12], [58, -25], [50, -22], [47, -12]], [[42, -14], [47, -12], [48, -22], [44, -25], [41, -20]],                                  // India, Madagascar
        [[-60, -62], [-20, -66], [30, -65], [70, -62], [110, -60], [150, -64], [170, -70], [191, -74], [-169, -74], [-120, -72], [-90, -68], [-70, -66]],           // Antartide
        [[110, -40], [125, -35], [140, -38], [155, -42], [155, -55], [140, -58], [118, -58], [108, -50]]                                                             // Australia
      ];
      const SEAS = [[[-2, 20], [8, 22], [12, 10], [8, 5], [2, 8], [-4, 12]], [[-104, 62], [-96, 62], [-96, 30], [-104, 30]]];   // mare trans-sahariano, mare interno nordamericano
      const mask = maskFrom((x, y) => { const lo = P.lon(x) + (nz(x, y, .6) - .5) * 5, la = P.lat(y) + (nz(x + 50, y, .6) - .5) * 4; return LANDS.some(p => inPoly(p, lo, la)) && !SEAS.some(p => inPoly(p, lo, la)); });
      map.volc = vToMap(P, [[55, -15, 1], [-120, 45, 0], [-72, -30, 1], [138, 38, 1]]);   // trappi del Deccan, archi vulcanici
      return {
        view: v, mask, jit: 3, rivers: [[[-62, -5], [-50, -3], [-40, -2]], [[20, 10], [25, 20], [24, 27]]],
        rules: [
          { b: 'M', l: [[-150, 66], [-125, 55], [-114, 45], [-110, 35], [-104, 24]], w: 3 }, { b: 'M', l: [[-79, -3], [-73, -25], [-72, -45]], w: 2.5 },  // montagne del Pacifico
          { b: 'T', f: (lo, la) => Math.abs(la) > 66 },                                    // ai poli foreste fredde, niente ghiaccio
          { b: 'D', f: (lo, la) => Math.abs(la) > 15 && Math.abs(la) < 32 && (lo > -20 && lo < 60) },  // fascia arida
          { b: 'G', f: (lo, la) => Math.abs(la) < 16 }, { b: 'L', f: (lo, la) => (lo > -104 && lo < -88 && la > 28 && la < 64) || (lo > 0 && lo < 25 && la > 44 && la < 56) },  // coste del mare interno: paludi (dinosauri!)
          { b: 'S', sea: true, f: () => true }
        ]
      };
    },
    // scenario di Legnano (primavera 1176): la pianura del Po con i suoi fiumi (gli stessi di tools/mappe-storiche/legnano1176.js), i laghi, le Alpi e l'Appennino
    lombardia: map => {
      const D = DM.scenData(map.opts, 'legnano1176'), v = D.view;
      map.volc = [];
      const lineAt = (L, lo) => { if (lo <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (lo <= L[i][0]) { const [a, b] = L[i - 1], [c, d] = L[i]; return b + (d - b) * (lo - a) / (c - a); } return L[L.length - 1][1]; };
      // dove cominciano le montagne: a nord le Alpi, a sud l'Appennino
      const ALP = [[6.9, 44.3], [7.35, 44.45], [7.45, 44.9], [7.5, 45.15], [7.65, 45.4], [7.9, 45.55], [8.2, 45.68], [8.55, 45.8], [8.85, 45.85], [9.1, 45.86], [9.35, 45.88], [9.6, 45.78], [9.9, 45.75],
        [10.15, 45.64], [10.45, 45.62], [10.8, 45.6], [11.15, 45.62], [11.5, 45.72], [11.8, 45.82], [12.1, 45.92], [12.5, 46.03], [12.9, 46.15], [13.1, 46.2]];
      const APP = [[6.9, 44.0], [7.4, 44.2], [7.75, 44.4], [8.0, 44.6], [8.3, 44.7], [8.7, 44.75], [8.95, 44.83], [9.3, 44.88], [9.6, 44.88], [10.0, 44.72], [10.4, 44.65], [10.8, 44.55],
        [11.1, 44.47], [11.4, 44.42], [11.7, 44.32], [12.1, 44.15], [12.5, 43.95], [13.1, 43.6]];
      return {
        view: v, mask: decode(D.rle), jit: .04, riverW: .1, ridges: [ALP_CREST],
        rivers: [
          [[7.3, 44.75], [7.6, 45.02], [7.89, 45.155], [8.2, 45.14], [8.45, 45.12], [8.64, 45.03], [8.73, 45.0], [9.0, 45.08], [9.27, 45.12], [9.5, 45.1], [9.69, 45.08], [9.88, 45.1], [10.02, 45.105], [10.25, 45.04], [10.45, 44.99], [10.8, 45.0], [11.13, 45.06], [11.4, 44.98], [11.62, 44.92], [12.0, 44.93], [12.25, 44.95], [12.45, 44.96]],   // Po
          [[8.63, 45.73], [8.72, 45.55], [8.8, 45.47], [8.9, 45.37], [9.02, 45.25], [9.16, 45.165], [9.27, 45.12]],   // Ticino
          [[9.4, 45.84], [9.45, 45.74], [9.52, 45.6], [9.52, 45.52], [9.535, 45.31], [9.65, 45.24], [9.79, 45.19], [9.88, 45.1]],   // Adda
          [[10.69, 45.44], [10.67, 45.3], [10.71, 45.2], [10.76, 45.19], [10.84, 45.17], [10.95, 45.05], [11.0, 45.04]],   // Mincio
          [[11.35, 46.5], [11.2, 46.25], [11.1, 46.07], [11.03, 45.89], [10.95, 45.72], [10.88, 45.56], [11.0, 45.435], [11.1, 45.38], [11.31, 45.19], [11.7, 45.1], [12.08, 45.14], [12.31, 45.15]],   // Adige
          [[7.9, 44.55], [8.05, 44.75], [8.2, 44.885], [8.45, 44.92], [8.6, 44.97], [8.73, 45.0]]   // Tanaro
        ],
        rules: [
          { b: 'F', l: [[8.62, 45.73], [8.58, 45.85], [8.55, 45.93], [8.68, 46.05], [8.82, 46.16]], w: .035 }, { b: 'F', l: [[8.85, 45.9], [8.95, 45.97], [9.05, 46.0], [9.1, 46.03]], w: .015 },   // Maggiore, Lugano
          { b: 'F', l: [[9.08, 45.82], [9.17, 45.92], [9.25, 46.0], [9.27, 46.15]], w: .022 }, { b: 'F', l: [[9.26, 45.98], [9.38, 45.86]], w: .015 }, { b: 'F', l: [[10.07, 45.66], [10.08, 45.75], [10.1, 45.82]], w: .025 },   // Como, Lecco, Iseo
          { b: 'F', p: [[10.54, 45.47], [10.72, 45.43], [10.73, 45.55], [10.7, 45.66], [10.86, 45.86], [10.83, 45.89], [10.6, 45.62]] },   // Garda
          { b: 'P', l: [[11.35, 46.5], [11.2, 46.25], [11.1, 46.07], [11.03, 45.89], [10.95, 45.72], [10.88, 45.56]], w: .05 },   // la valle dell'Adige: la strada del Brennero
          { b: 'P', l: [[8.95, 46.45], [9.02, 46.19], [8.93, 46.12], [8.85, 46.08]], w: .03 }, { b: 'P', l: [[9.4, 46.17], [9.87, 46.17], [10.25, 46.3]], w: .03 }, { b: 'P', l: [[7.0, 45.8], [7.32, 45.74], [7.6, 45.6], [7.85, 45.5]], w: .03 },   // Ticino, Valtellina, Val d'Aosta
          { b: 'A', e: [7.27, 45.52, .15, .08] }, { b: 'A', l: [[7.6, 45.93], [7.87, 45.93], [8.1, 46.15]], w: .06 }, { b: 'A', l: [[8.3, 46.42], [8.6, 46.55], [9.0, 46.6]], w: .06 }, { b: 'A', e: [7.9, 46.55, .35, .08] },   // Gran Paradiso, Monte Rosa, Lepontine, Oberland
          { b: 'A', e: [9.9, 46.38, .15, .07] }, { b: 'A', e: [10.55, 46.15, .1, .07] }, { b: 'A', e: [10.55, 46.5, .12, .06] }, { b: 'A', e: [11.85, 46.45, .15, .08] }, { b: 'A', e: [12.3, 46.55, .15, .07] },   // Bernina, Adamello, Ortles, Dolomiti
          { b: 'M', f: (lo, la) => la > lineAt(ALP, lo) || la < lineAt(APP, lo) },
          { b: 'M', e: [11.7, 45.33, .08, .06] }, { b: 'M', e: [11.53, 45.45, .07, .05] },   // Colli Euganei e Berici
          { b: 'L', e: [12.3, 44.92, .17, .1] }, { b: 'L', e: [12.1, 44.62, .15, .07] },   // il delta del Po e le valli di Comacchio
          { b: 'S', sea: true, f: () => true }
        ]
      };
    },
    // scenario della guerra dei Sette anni (agosto 1756): l'Europa centrale con i fiumi di tools/mappe-storiche/europa1756.js,
    // le montagne intorno alla Boemia, i Carpazi e le Alpi
    europa1756: map => {
      const D = DM.scenData(map.opts, 'europa1756'), v = D.view, big = !!D.sz;   // big: la mappa grande (90 × 63), dalla Manica a San Pietroburgo
      map.volc = [];
      const ALPS = [[5.9, 46.4], [6.0, 46.8], [7.0, 47.05], [8.5, 47.35], [9.6, 47.5], [10.5, 47.55], [11.5, 47.6], [12.5, 47.75], [13.3, 47.85], [14.5, 47.75], [15.6, 47.8], [16.1, 47.55], [16.3, 46.9], [16.6, 46.4]]
        .concat(big ? [[15.5, 46.2], [14.5, 46.15], [13.5, 46.2], [12.5, 46.1], [11.5, 45.85], [10.5, 45.8], [9.5, 45.85], [8.6, 45.85], [7.8, 45.6], [7.3, 45.35], [7.35, 44.9], [7.2, 44.5], [7.6, 44.25], [6.8, 44.2], [6.1, 44.4], [5.8, 45.0], [5.85, 45.8]] : []);
      return {
        view: v, mask: decode(D.rle), jit: .12, riverW: .1, ridges: [ALP_CREST],
        rivers: (big ? [
          [[18.95, 46.4], [18.85, 45.9], [19.1, 45.5], [20.3, 45.2], [20.5, 44.82], [21.4, 44.75], [22.0, 44.6], [22.6, 44.6], [22.7, 44.2]],   // Danubio fino alle Porte di Ferro
          [[4.9, 47.9], [4.06, 48.3], [3.3, 48.4], [2.9, 48.55], [2.45, 48.8], [2.35, 48.86], [2.1, 48.95], [1.75, 49.07], [1.3, 49.3], [0.75, 49.42], [0.3, 49.46]],   // Senna
          [[4.05, 46.0], [4.1, 46.6], [3.1, 47.0], [2.85, 47.5], [2.4, 47.85], [1.9, 47.9], [1.33, 47.4], [0.7, 47.39], [-0.55, 47.47], [-1.55, 47.21], [-2.15, 47.28]],   // Loira
          [[-2.0, 51.7], [-1.25, 51.75], [-0.9, 51.55], [-0.5, 51.45], [-0.12, 51.5], [0.3, 51.47], [0.7, 51.5]],   // Tamigi
          [[7.3, 44.75], [7.6, 45.02], [7.89, 45.155], [8.2, 45.14], [8.45, 45.12], [8.64, 45.03], [8.73, 45.0], [9.0, 45.08], [9.27, 45.12], [9.5, 45.1], [9.69, 45.08], [9.88, 45.1], [10.02, 45.105], [10.25, 45.04], [10.45, 44.99], [10.8, 45.0], [11.13, 45.06], [11.4, 44.98], [11.62, 44.92], [12.0, 44.93], [12.25, 44.95], [12.45, 44.96]],   // Po
          [[30.2, 55.6], [28.8, 55.85], [27.5, 55.95], [26.5, 55.9], [25.9, 56.3], [25.0, 56.6], [24.1, 56.95], [24.0, 57.05]],   // Dvina
          [[26.6, 53.6], [25.4, 53.6], [24.4, 53.9], [24.0, 54.3], [23.95, 54.85], [23.6, 55.0], [22.8, 55.07], [22.0, 55.07], [21.5, 55.25], [21.25, 55.3]],   // Niemen
          [[30.4, 54.55], [30.33, 53.9], [30.1, 53.0], [30.4, 52.35], [30.55, 51.3], [30.55, 50.45], [31.2, 49.9]],   // Dnepr
          [[31.2, 59.9], [30.5, 59.85], [30.25, 59.93]]   // Neva
        ] : []).concat([
          [[8.6, 47.6], [7.6, 47.57], [7.55, 47.8], [7.83, 48.58], [8.2, 49.0], [8.45, 49.5], [8.27, 50.0], [7.6, 50.35], [7.1, 50.73], [6.99, 50.94], [6.78, 51.23], [6.58, 51.66], [6.15, 51.85], [5.2, 51.95], [4.5, 51.9]],   // Reno
          [[9.65, 51.42], [9.45, 51.75], [9.36, 52.1], [9.0, 52.25], [8.92, 52.3], [9.15, 52.8], [8.8, 53.08], [8.55, 53.55], [8.4, 53.9]],   // Weser
          [[15.83, 50.25], [15.0, 50.15], [14.47, 50.35], [14.1, 50.55], [13.95, 50.95], [13.74, 51.065], [13.4, 51.18], [13.0, 51.56], [12.65, 51.86], [12.2, 51.9], [11.85, 51.95], [11.68, 52.13], [11.85, 52.5], [11.75, 53.0], [11.3, 53.15], [10.6, 53.38], [9.99, 53.54], [9.3, 53.75], [8.7, 53.88]],   // Elba
          [[17.6, 49.6], [18.2, 50.09], [17.92, 50.67], [17.47, 50.86], [17.03, 51.135], [16.08, 51.66], [15.1, 52.05], [14.58, 52.35], [14.62, 52.58], [14.28, 53.06], [14.64, 53.42], [14.6, 53.7]],   // Oder
          [[19.0, 50.0], [19.94, 50.04], [21.75, 50.68], [21.97, 51.42], [21.03, 52.24], [19.7, 52.55], [19.07, 52.65], [18.6, 53.01], [18.1, 53.12], [18.75, 53.48], [18.85, 53.73], [18.95, 54.3], [18.95, 54.36]],   // Vistola
          [[8.5, 47.95], [9.99, 48.4], [11.42, 48.76], [12.1, 49.02], [13.47, 48.57], [14.29, 48.33], [15.3, 48.2], [16.4, 48.25], [17.11, 48.12], [18.1, 47.76], [18.75, 47.8], [19.07, 47.75], [19.07, 47.5], [18.95, 46.4]]   // Danubio
        ]),
        rules: (big ? [
          { b: 'F', e: [13.3, 58.9, .9, .3] }, { b: 'F', e: [14.55, 58.3, .2, .45] }, { b: 'F', e: [17.0, 59.4, .45, .08] }, { b: 'F', e: [27.5, 58.6, .3, .45] },   // Vänern, Vättern, Mälaren, il lago dei Ciudi
          { b: 'F', e: [6.55, 46.43, .35, .07] }, { b: 'F', l: [[10.7, 45.45], [10.65, 45.85]], w: .06 }, { b: 'F', l: [[8.55, 45.75], [8.75, 46.15]], w: .04 },   // lago di Ginevra, di Garda, Maggiore
          { b: 'A', l: [[6.85, 45.85], [7.05, 45.4], [6.9, 45.0], [7.0, 44.6]], w: .14 },   // le Alpi occidentali (Monte Bianco, Monviso)
          { b: 'M', l: [[8.5, 44.45], [9.3, 44.55], [10.0, 44.4], [10.6, 44.3]], w: .22 }, { b: 'M', l: [[14.5, 45.6], [15.5, 44.8], [16.5, 44.3]], w: .35 },   // l'Appennino, le Alpi Dinariche
          { b: 'M', l: [[25.6, 46.5], [25.9, 45.8], [25.3, 45.45], [24.0, 45.4], [22.8, 45.3], [22.4, 44.9]], w: .35 },   // i Carpazi del sud
          { b: 'M', e: [3.0, 45.4, .9, .8] }, { b: 'M', e: [-4.4, 57.1, 1.0, .65] }, { b: 'M', l: [[-2.1, 53.3], [-2.3, 54.5], [-2.6, 55.0]], w: .25 }, { b: 'M', l: [[-3.8, 51.8], [-3.7, 52.6], [-3.6, 53.1]], w: .3 },   // Massiccio centrale, Highlands, Pennini, Galles
          { b: 'M', p: [[5.6, 58.9], [6.8, 58.3], [8.3, 58.9], [9.2, 59.8], [10.0, 60.6], [5.0, 60.6], [5.3, 59.5]] }   // i monti della Norvegia
        ] : []).concat([
          { b: 'F', e: [9.4, 47.6, .25, .07] }, { b: 'F', e: [17.7, 46.88, .3, .06] }, { b: 'F', e: [21.65, 53.95, .2, .12] },   // lago di Costanza, Balaton, laghi della Masuria
          { b: 'L', e: [25.4, 52.0, 1.1, .45] }, { b: 'L', e: [14.0, 51.85, .2, .08] }, { b: 'L', e: [20.6, 47.2, .3, .15] },   // le paludi del Pripjat, la Sprea, il Tibisco
          { b: 'A', l: [[7.0, 46.5], [8.0, 46.55], [9.0, 46.6], [10.0, 46.7], [11.0, 46.95], [12.3, 47.1], [13.3, 47.1]], w: .18 }, { b: 'A', e: [20.1, 49.2, .25, .08] },   // le Alpi alte, i Tatra
          { b: 'M', p: ALPS },
          { b: 'M', l: [[12.2, 50.3], [13.0, 50.55], [13.8, 50.75]], w: .14 }, { b: 'M', l: [[14.6, 50.85], [15.5, 50.8], [16.3, 50.5], [17.2, 50.2]], w: .17 },   // Monti Metalliferi, Sudeti
          { b: 'M', l: [[12.4, 49.9], [12.9, 49.3], [13.6, 48.85], [14.3, 48.65]], w: .18 }, { b: 'M', e: [15.6, 49.45, .5, .2] },   // Selva Boema, l'altopiano di Boemia e Moravia
          { b: 'M', l: [[17.6, 49.5], [18.5, 49.4], [19.8, 49.25], [21.0, 49.3], [22.3, 49.0], [23.5, 48.4], [24.5, 47.8], [25.3, 47.2], [25.6, 46.5]], w: .38 },   // Carpazi
          { b: 'M', e: [22.8, 46.6, .5, .22] }, { b: 'M', e: [10.6, 51.75, .3, .1] }, { b: 'M', l: [[10.0, 50.8], [11.2, 50.45]], w: .12 },   // Apuseni, Harz, Selva di Turingia
          { b: 'M', e: [7.05, 48.3, .25, .5] }, { b: 'M', e: [8.2, 48.25, .25, .55] }, { b: 'M', l: [[6.0, 46.6], [6.9, 47.3], [7.5, 47.45]], w: .2 },   // Vosgi, Foresta Nera, Giura
          { b: 'M', e: [6.5, 50.3, .5, .2] }, { b: 'M', e: [8.3, 50.6, .45, .2] },   // Eifel, Taunus e Westerwald
          { b: 'S', sea: true, f: () => true }
        ])
      };
    },
    italia: map => {
      const v = VIEW('italia'), P = proj(v);
      map.volc = vToMap(P, [[14.99, 37.75, 1], [14.43, 40.82, 1], [15.21, 38.79, 1]]);
      return {
        view: v, mask: MASK('italia'), jit: .15, riverW: .12, ridges: map.opts && map.opts.scen ? [ALP_CREST] : [],   // la cresta solo nello scenario (la mappa segreta resta com'era)
        rivers: [[[7.3, 44.9], [7.7, 45.05], [8.6, 45.1], [9.7, 45.05], [10.6, 45.05], [11.6, 45], [12.3, 44.95], [12.55, 44.95]], [[12, 43.8], [12.3, 43.3], [12.45, 42.7], [12.5, 42], [12.25, 41.73]],
          [[11.8, 43.8], [11.25, 43.77], [10.3, 43.68]], [[10.5, 46.7], [11.1, 46.2], [11.2, 45.4], [12.3, 45.15]], [[6.2, 46.2], [5.1, 45.8], [4.8, 45.2], [4.8, 44], [4.7, 43.4]],
          [[14.5, 46.1], [16, 45.7], [18, 45.1], [20.4, 44.8]], [[8.6, 46.3], [8.8, 45.7], [9.15, 45.15]], [[15.4, 41.2], [16.3, 41.3]], [[14.6, 41.4], [14.2, 41.1], [13.93, 41.02]]],
        rules: [
          { b: 'F', l: [[10.7, 45.45], [10.65, 45.85]], w: .1 }, { b: 'F', l: [[8.55, 45.75], [8.75, 46.15]], w: .05 }, { b: 'F', l: [[9.3, 45.85], [9.35, 46.15]], w: .04 },  // Garda, Maggiore, Como
          { b: 'F', e: [12.1, 43.13, .12, .08] }, { b: 'F', e: [11.93, 42.6, .1, .1] }, { b: 'F', e: [6.55, 46.45, .35, .09] }, { b: 'F', e: [17.75, 46.85, .4, .1] }, { b: 'F', e: [12.32, 45.42, .1, .12] },
          { b: 'H', e: [6.86, 45.83, .2, .14] }, { b: 'H', e: [7.87, 45.94, .2, .12] }, { b: 'H', e: [9.9, 46.38, .18, .12] }, { b: 'H', e: [12.69, 47.07, .18, .1] },  // ghiacciai
          { b: 'A', l: ALPS, w: .28 }, { b: 'A', e: map.opts && map.opts.scen ? [13.6, 42.47, .12, .08] : [13.57, 42.47, .2, .15] },   // (nello scenario il Gran Sasso più piccolo: L'Aquila resta fuori)                                                    // Alpi, Gran Sasso
          { b: 'M', l: ALPS, w: .75 }, { b: 'M', l: APENNINES, w: .35 }, { b: 'M', e: [9.3, 40.1, .4, .5] }, { b: 'M', e: [9, 42.2, .2, .4] },  // Appennini, Sardegna, Corsica
          { b: 'M', l: [[13.3, 37.9], [14.3, 37.9], [15.3, 38.1]], w: .15 }, { b: 'M', l: [[14.5, 45.8], [15.5, 44.8], [17, 43.8], [18.5, 42.8], [19.8, 42.2], [20.5, 41.2], [21.2, 39.5]], w: .45 },
          { b: 'M', l: [[3, 44.2], [4, 45], [3.2, 45.8]], w: .4 }, { b: 'M', l: [[22.5, 44.5], [23.3, 42.5]], w: .4 },          // Massiccio centrale, Balcani
          { b: 'L', e: [12.25, 44.75, .16, .14] }, { b: 'L', e: [4.6, 43.55, .2, .1] },                                          // delta del Po, Camargue
          { b: 'D', f: (lo, la) => la < 34.6 && lo < 11.5 },                                                                    // Tunisia del sud
          { b: 'S', sea: true, f: () => true }
        ]
      };
    },
    napoli: map => {
      const v = VIEW('napoli'), P = proj(v);
      map.volc = [[P.x(14.426), P.y(40.821), true, .5]];   // il Vesuvio (nel 79 era il Somma-Vesuvio, più grande)
      return {
        view: v, mask: MASK('napoli'), jit: .025, riverW: .15, vr: 3.2, crater: .5,
        rivers: [[[14.62, 40.83], [14.55, 40.77], [14.47, 40.73]], [[14.35, 41.12], [14.05, 41.06], [13.93, 41.02]], [[14.45, 40.98], [14.25, 40.97], [14.05, 40.95]]],   // Sarno, Volturno, Clanio
        rules: [
          { b: 'F', e: [14.08, 40.84, .012, .008] }, { b: 'F', e: [14.04, 40.93, .03, .015] }, { b: 'F', e: [14.05, 40.86, .015, .01] },  // laghi d'Averno, Patria, Lucrino
          { b: 'V', e: [14.14, 40.83, .09, .05] }, { b: 'V', e: [13.9, 40.73, .06, .04] },                                       // Campi Flegrei, Ischia
          { b: 'A', e: [14.5, 40.66, .05, .025] }, { b: 'M', l: [[14.37, 40.63], [14.5, 40.66], [14.62, 40.67], [14.78, 40.69]], w: .05 },  // Monti Lattari, monte Faito
          { b: 'M', e: [14.24, 40.55, .03, .02] }, { b: 'M', p: [[14.8, 40.78], [15.13, 40.86], [15.13, 40.6], [14.9, 40.65]] }, { b: 'M', p: [[14.45, 41.13], [14.7, 41.13], [14.7, 41.03], [14.45, 41.05]] },  // Capri, Picentini, Tifatini
          { b: 'S', sea: true, f: () => true }
        ]
      };
    },
    mediterraneo: map => {
      const v = VIEW('mediterraneo'), P = proj(v);
      map.volc = vToMap(P, [[14.43, 40.82, 1], [14.99, 37.75, 1], [25.4, 36.4, 1], [15.21, 38.79, 1]]);
      return {
        view: v, mask: MASK('mediterraneo'), jit: .4, riverW: .12, rivers: RIVERS,
        rules: today([{ b: 'L', e: [13, 41.4, .3, .15] }, { b: 'F', e: [13.55, 41.99, .1, .07] }, { b: 'F', e: [35.5, 31.5, .1, .4] }, { b: 'F', e: [42.9, 38.6, .4, .25] }, { b: 'L', e: [31, 31, 1, .5] }])  // paludi Pontine, lago Fucino, Mar Morto, lago di Van, delta del Nilo
      };
    },
    // scenari (js/scenario.js): l'Europa del 22 giugno 1941, con i fiumi che contavano (Dnepr, Don, Vistola, Elba) e le paludi del Pripjat
    europa1941: map => {
      const id = map.opts && map.opts.scen && DM.SCEN_DATA[map.opts.scen] ? map.opts.scen : 'europa1941';
      const D = DM.scenData(map.opts, id), v = D.view, P = proj(v), rle = D.rle || DM.SCEN_DATA[D.same].rle;
      map.volc = vToMap(P, [[14.43, 40.82, 1], [14.99, 37.75, 1], [25.4, 36.4, 1], [15.21, 38.79, 1]]);
      const EU_RIVERS = [
        [[33, 55.5], [31, 54], [30.5, 51.5], [31, 49.5], [33, 48.2], [35, 47.8], [34.2, 47], [32.5, 46.6]],   // Dnepr
        [[38.3, 53.9], [39.3, 51], [41, 49.5], [43.5, 48.6], [42, 47.6], [39.5, 47.2]],                    // Don
        [[19, 49.6], [21, 50.8], [21, 52.2], [19.3, 52.8], [18.8, 54.3]],                                  // Vistola
        [[15.5, 50.4], [14.3, 50.8], [12.5, 51.8], [11.5, 53], [9.8, 53.6]],                               // Elba
        [[2.3, 47.1], [1, 47.4], [-.5, 47.4], [-2.1, 47.25]],                                              // Loira
        [[4.9, 48.9], [3.5, 48.5], [2.35, 48.85], [1, 49.3], [.2, 49.45]]                                  // Senna
      ];
      // la Francia 1429 e il Mediterraneo del 218 a.C. grandi (90 × 63): anche la Garonna, la Loira fino alla sorgente e la Saona
      const big = !!D.sz && (id === 'francia1429' || id === 'roma218'), GREECE = big && id === 'roma218';
      const MORE = big ? [
        [[0.7, 42.85], [1.0, 43.1], [1.44, 43.6], [1.1, 44.0], [0.62, 44.2], [0.15, 44.45], [-0.3, 44.65], [-0.57, 44.84], [-0.65, 45.1], [-1.0, 45.5]],   // Garonna
        [[4.22, 44.84], [4.1, 45.4], [4.07, 46.04], [3.75, 46.5], [3.16, 46.99], [2.95, 47.4], [2.63, 47.69], [2.2, 47.85], [1.91, 47.87], [1.6, 47.75], [1.33, 47.57], [1.0, 47.45],
          [0.69, 47.38], [0.2, 47.25], [-0.08, 47.25], [-0.55, 47.4], [-1.0, 47.38], [-1.55, 47.2], [-2.2, 47.27]],   // la Loira vera (da sorgente a foce: Orléans, Blois, Tours, Saumur, Nantes)
        [[5.6, 47.45], [5.2, 47.15], [4.85, 46.78], [4.85, 46.3], [4.83, 45.76]]   // Saona
      ].concat(GREECE ? [
        [[21.4, 42.0], [21.8, 41.7], [22.1, 41.3], [22.5, 40.95], [22.75, 40.6]],   // Assio
        [[21.0, 40.45], [21.6, 40.25], [22.0, 40.3], [22.4, 40.45], [22.65, 40.5]]   // Aliacmone
      ] : []) : [];
      return {
        view: v, mask: decode(rle), jit: .4, riverW: .1, ridges: [ALP_CREST], rivers: RIVERS.concat(EU_RIVERS.filter((r, i) => !(big && i === 4)), MORE),   // le mappe grandi: la Loira vera al posto di quella semplice
        rules: today((GREECE ? [
          { b: 'A', e: [22.35, 40.08, .15, .1] }, { b: 'M', l: [[20.2, 41.6], [20.8, 40.5], [21.2, 39.7], [21.7, 39.0], [22.0, 38.6]], w: .3 },   // l'Olimpo, il Pindo
          { b: 'M', e: [22.2, 37.45, .45, .35] }, { b: 'M', e: [24.4, 41.6, .8, .3] }, { b: 'M', l: [[22.6, 43.5], [24.0, 42.8], [25.5, 42.75], [27.2, 42.75]], w: .3 },   // il Peloponneso, i Rodopi, i Balcani
          { b: 'M', l: [[19.0, 42.7], [19.6, 42.0], [20.2, 41.6]], w: .3 }, { b: 'M', e: [24.9, 35.25, .5, .08] }   // i monti dell'Illiria, Creta
        ] : []).concat(MORE.length ? [
          { b: 'M', e: [3.0, 45.3, .9, .75] }, { b: 'M', e: [3.6, 44.2, .5, .25] },   // il Massiccio centrale e le Cevenne
          { b: 'M', e: [7.05, 48.3, .25, .5] }, { b: 'M', e: [8.2, 48.25, .25, .55] }, { b: 'M', l: [[5.9, 46.3], [6.4, 46.8], [6.9, 47.3], [7.5, 47.45]], w: .2 },   // Vosgi, Foresta Nera, Giura
          { b: 'M', l: [[-3.8, 51.8], [-3.7, 52.6], [-3.6, 53.1]], w: .3 }, { b: 'M', l: [[-2.1, 53.0], [-2.2, 53.6]], w: .2 }   // il Galles, i Pennini
        ] : []).concat([{ b: 'M', l: [[6.9, 43.6], [7.6, 43.8], [8.2, 44.05], [8.9, 44.4]], w: .4 },   // la costa ligure resta passabile (senza Alta montagna), come per Annibale
          { b: 'L', e: [27, 52, 3, .7] }, { b: 'L', e: [13, 41.4, .3, .15] }, { b: 'L', e: [31, 31, 1, .5] }]))   // paludi del Pripjat, Pontine, delta del Nilo
      };
    },
    // scenario del Pacifico (7 dicembre 1941): dall'India alle Hawaii (oltre 180° le longitudini continuano: le Hawaii sono a 202°)
    pacifico: map => {
      const D = DM.scenData(map.opts, 'pacifico1941'), v = D.view, P = proj(v);
      map.volc = vToMap(P, [[138.73, 35.36, 0], [130.66, 31.58, 1], [120.35, 15.13, 0], [123.69, 13.26, 1], [110.45, -7.54, 1], [204.4, 19.48, 1]]);   // Fuji, Sakurajima, Pinatubo, Mayon, Merapi, Mauna Loa
      return { view: v, mask: decode(D.rle), jit: .4, riverW: .1, rivers: RIVERS, rules: today() };
    },
    // scenario della Corea (25 giugno 1950): la penisola, la Manciuria del sud e il Giappone fino a Tokyo
    corea: map => {
      const D = DM.scenData(map.opts, 'corea1950'), v = D.view, P = proj(v);
      map.volc = vToMap(P, [[128.06, 42.0, 0], [126.53, 33.36, 0], [131.1, 32.88, 1], [130.66, 31.58, 1], [138.73, 35.36, 0]]);   // Paektu, Halla, Aso, Sakurajima, Fuji
      const KR = [
        [[128.2, 41.45], [127.3, 41.5], [126.5, 41.15], [125.5, 40.65], [124.9, 40.45], [124.35, 39.95]],    // Yalu
        [[128.1, 42.0], [129.0, 42.3], [129.7, 42.45], [130.2, 42.8], [130.7, 42.3]],                        // Tumen
        [[127.1, 39.9], [126.4, 39.4], [125.75, 39.02], [125.3, 38.72]],                                     // Taedong
        [[128.6, 37.4], [127.8, 37.55], [127.3, 37.55], [126.95, 37.53], [126.6, 37.75]],                    // Han
        [[127.2, 38.6], [126.95, 38.2], [126.7, 37.9], [126.65, 37.78]],                                     // Imjin
        [[128.7, 36.9], [128.3, 36.3], [128.4, 35.7], [128.5, 35.4], [128.95, 35.1]],                        // Naktong
        [[124.2, 43.4], [123.4, 42.4], [122.6, 41.4], [122.2, 40.7]]                                         // Liao
      ];
      return { view: v, mask: decode(D.rle), jit: .3, riverW: .12, rivers: RIVERS.concat(KR), rules: today() };
    },
    secessione: map => {
      const D = DM.scenData(map.opts, 'secessione1861'), v = D.view, P = proj(v), lk = decode(D.lakes);
      map.volc = [];
      const lake = (lo, la) => { const i = Math.floor(P.x(lo) * CR), j = Math.floor(P.y(la) * CR); return i >= 0 && j >= 0 && i < CW && j < CH && !!lk[j * CW + i]; };
      const US = [
        [[-93.2, 45], [-91.6, 44], [-91.2, 43], [-90.6, 42.5], [-91, 41.5], [-91.4, 40.4], [-90.2, 38.8], [-89.5, 37.3], [-89.2, 37], [-89.6, 36.5], [-90.1, 35.1], [-91, 33.9], [-91, 32.4], [-91.5, 31.2], [-91.2, 30.5], [-90.1, 29.95], [-89.4, 29.2]],   // Mississippi
        [[-80, 40.44], [-80.7, 40], [-81.6, 39.3], [-82.6, 38.6], [-83.6, 38.6], [-84.5, 39.1], [-85.4, 38.7], [-85.8, 38.25], [-86.6, 37.9], [-87.6, 37.9], [-88.1, 37.5], [-88.6, 37.1], [-89.18, 37]],   // Ohio
        [[-99.5, 42.9], [-96.4, 42.5], [-95.9, 41.3], [-95, 39.8], [-94.6, 39.1], [-93, 39.2], [-92.2, 38.6], [-91.2, 38.6], [-90.2, 38.82]],   // Missouri
        [[-83.9, 35.95], [-84.8, 35.4], [-85.3, 35.05], [-86.3, 34.6], [-87, 34.7], [-88.1, 34.95], [-88, 35.6], [-88.05, 36.5], [-88.3, 37], [-88.6, 37.08]],   // Tennessee
        [[-84, 36.8], [-85.3, 36.8], [-86, 36.3], [-86.78, 36.16], [-87.4, 36.5], [-88.2, 37.1]],   // Cumberland
        [[-79, 39.6], [-77.8, 39.4], [-77.5, 39.1], [-77.04, 38.85], [-77, 38.4], [-76.6, 38.2], [-76.3, 38.05]],   // Potomac
        [[-77.9, 38.6], [-77.46, 38.3], [-76.9, 37.95], [-76.4, 37.6]],   // Rappahannock
        [[-79.5, 37.6], [-78.5, 37.6], [-77.44, 37.53], [-77, 37.25], [-76.5, 37]],   // James
        [[-99.5, 38.2], [-97.3, 37.7], [-96, 36.1], [-95, 35.5], [-94.4, 35.4], [-93, 35.25], [-92.27, 34.75], [-91.5, 34.2], [-91.15, 33.8]],   // Arkansas
        [[-99.5, 34.4], [-97.5, 33.9], [-95.5, 33.8], [-94, 33.6], [-93.8, 32.5], [-92.4, 31.3], [-91.7, 31]],   // Red
        [[-73.95, 43.3], [-73.7, 42.7], [-73.9, 42], [-73.95, 41.3], [-74, 40.75]],   // Hudson
        [[-75.5, 42], [-76.4, 41.8], [-76.9, 41.2], [-76.9, 40.27], [-76.4, 39.9], [-76.1, 39.55]],   // Susquehanna
        [[-75.1, 41.4], [-75, 40.6], [-75.1, 40], [-75.5, 39.6], [-75.3, 39.2]],   // Delaware
        [[-76.4, 44.15], [-75, 44.95], [-73.6, 45.5], [-72.5, 46.3], [-71.2, 46.8], [-70.5, 47.1]],   // San Lorenzo
        [[-86.3, 32.38], [-87.02, 32.4], [-87.8, 31.5], [-88, 30.9], [-88.04, 30.7]],   // Alabama
        [[-84, 34.4], [-84.4, 33.8], [-85, 32.5], [-85, 31.2], [-84.85, 30.7], [-85, 29.75]],   // Chattahoochee
        [[-82.8, 34.4], [-82, 33.47], [-81.5, 32.8], [-81.1, 32.08]],   // Savannah
        [[-85.5, 40.8], [-86.9, 40.4], [-87.5, 39.5], [-87.6, 38.6], [-88.05, 37.8]],   // Wabash
        [[-99.5, 27.5], [-98.5, 26.3], [-97.5, 25.9], [-97.15, 25.95]]   // Rio Grande
      ];
      const APP = [{ b: 'M', l: [[-85.3, 34.1], [-84, 35.4], [-82.3, 36.3], [-80.6, 37.5], [-79.4, 38.7], [-78.4, 39.8], [-77.3, 40.6], [-76, 41.4], [-74.6, 42.2]], w: .5 },
        { b: 'M', e: [-74.2, 44.1, .6, .45] }, { b: 'M', l: [[-72.8, 43], [-71.4, 44.2], [-70, 45.2]], w: .4 }];   // Appalachi, Adirondack, Montagne Bianche
      const GL = LAKES.slice(1, 6);   // le ellissi dei Grandi Laghi della Terra: qui ci sono quelli veri
      return {
        view: v, mask: decode(D.rle), jit: .25, riverW: .12, rivers: US,
        rules: [{ b: 'F', any: true, f: lake }, { b: 'L', e: [-91.3, 29.8, 1.3, .45] }, { b: 'L', e: [-76.45, 36.6, .3, .22] }]   // i laghi; le paludi della Louisiana e la Great Dismal Swamp
          .concat(APP, today().filter(r => !GL.includes(r) && !(r.l && r.l[0][0] === -85 && r.l[0][1] === 34)))   // gli Appalachi più stretti, alla scala di questa mappa
      };
    },
    atlantico: map => { const v = VIEW('atlantico'), P = proj(v); map.volc = vToMap(P, [[-16.64, 28.27, 0], [-28.4, 38.47, 0], [-61.17, 14.8, 1]]); return { view: v, mask: MASK('atlantico'), jit: .5, rivers: RIVERS, rules: today() }; },
    nordatlantico: map => {
      const v = VIEW('nordatlantico'), P = proj(v), { nz } = map.n, mask = MASK('nordatlantico'), dist = coastDist(mask.map(x => 1 - x));
      const fromLand = (lo, la) => { const i = Math.floor(P.x(lo) * CR), j = Math.floor(P.y(la) * CR); return i < 0 || j < 0 || i >= CW || j >= CH ? 99 : dist[j * CW + i] / CR; };   // cm dalla terra
      map.volc = vToMap(P, [[-19.7, 63.98, 1]]);
      // aprile 1912: il campo di ghiaccio sui Grandi Banchi di Terranova (il Titanic affondò a 41,7° N, 49,9° O) e la banchisa del Labrador e della Groenlandia
      const FIELD = [[-52, 47], [-48, 46.5], [-46, 44], [-47.5, 41.5], [-50, 41.3], [-53, 43], [-54.5, 46]];
      return {
        view: v, mask, jit: .4, rivers: RIVERS,
        rules: today([{ b: 'I', sea: true, f: (lo, la) => (inPoly(FIELD, lo, la) && nz(lo * 3, la * 3, 1.2) > .45) ||   // il campo di ghiaccio e gli iceberg dei Grandi Banchi
          (la > 51 && lo < -50 && fromLand(lo, la) < 2.2 + nz(lo, la, .5) * 2) ||                                         // banchisa del Labrador
          (la > 58 && lo > -48 && lo < -18 && fromLand(lo, la) < 1.5 + nz(lo, la, .5) * 2.5) }])                           // banchisa lungo la Groenlandia
      };
    },
    alpi: map => {
      const v = VIEW('alpi'), P = proj(v);
      const CREST = [[7.25, 43.95], [7.1, 44.35], [6.95, 44.7], [7, 45.1], [6.9, 45.45], [6.87, 45.83], [7.3, 45.92], [7.87, 45.94], [8.4, 46.4], [9, 46.5], [9.9, 46.38], [10.5, 46.5], [11, 46.85], [12, 47], [12.7, 47.08], [13.5, 47.15], [14.5, 47.4], [15.5, 47.6], [16, 47.7]];
      const PEAKS = [[6.865, 45.833], [7.867, 45.937], [7.658, 45.976], [8, 46.5], [9.908, 46.382], [10.54, 46.51], [10.5, 46.15], [12.69, 47.07], [7.27, 45.52], [6.36, 44.92]];
      map.volc = [];
      return {
        view: v, mask: MASK('alpi'), jit: .08, riverW: .13,
        rivers: [[[7, 44.7], [7.65, 45.05], [8.6, 45.1], [9.7, 45.05], [10.6, 45], [11.6, 44.95], [12.3, 44.95], [12.6, 44.95]], [[8.6, 46.3], [8.8, 45.7], [9.15, 45.15]],
          [[10.5, 46.8], [11.15, 46.5], [11.1, 46], [11, 45.45], [11.6, 45.2], [12.3, 45.15]], [[8.3, 46.55], [7.5, 46.25], [6.9, 46.4]], [[6.15, 46.2], [5.8, 46.1], [5.1, 45.75], [4.83, 45.75], [4.8, 45], [4.75, 44], [4.65, 43.5]],
          [[9.6, 46.6], [9.5, 47.1], [9.6, 47.5]], [[8.6, 47.65], [7.6, 47.57], [7.8, 48.5], [8.4, 49], [8.45, 49.25]], [[8.5, 47.95], [9.5, 48.2], [11.4, 48.75], [12.1, 48.95], [13.4, 48.57], [14.3, 48.3], [15.5, 48.4], [16.37, 48.2], [17.1, 48.15]],
          [[9.8, 46.5], [10.5, 46.85], [11.4, 47.27], [12.2, 47.85], [13.45, 48.57]], [[12.3, 46.75], [13.85, 46.6], [15.65, 46.55], [17.1, 45.9]], [[13.9, 46.4], [14.5, 46.05], [15.6, 45.85], [16.4, 45.45], [17.1, 45.15]],
          [[6.9, 45.6], [6.3, 45.4], [5.7, 45.2], [4.9, 44.9]], [[11.9, 46.6], [12.2, 46.1], [12.5, 45.6]]],
        rules: [
          { b: 'F', l: [[10.7, 45.45], [10.65, 45.85]], w: .09 }, { b: 'F', l: [[8.55, 45.75], [8.75, 46.15]], w: .045 }, { b: 'F', l: [[9.25, 45.82], [9.35, 46.15]], w: .035 },
          { b: 'F', l: [[6.15, 46.22], [6.6, 46.4], [6.9, 46.42]], w: .07 }, { b: 'F', l: [[9, 47.75], [9.65, 47.5]], w: .08 }, { b: 'F', l: [[8.55, 47.35], [8.85, 47.2]], w: .035 },
          { b: 'F', l: [[6.65, 46.8], [7.05, 47.05]], w: .05 }, { b: 'F', e: [10.07, 45.73, .03, .06] }, { b: 'F', e: [12.45, 47.87, .07, .04] }, { b: 'F', e: [12.32, 45.42, .1, .13] }, { b: 'F', e: [8.35, 47.02, .1, .03] },
          { b: 'H', f: (lo, la) => PEAKS.some(([a, b]) => ((lo - a) / .2) ** 2 + ((la - b) / .13) ** 2 <= 1) },                 // ghiacciai sulle cime più alte
          { b: 'A', l: CREST, w: .3 }, { b: 'M', l: CREST, w: .85 },
          { b: 'M', l: [[5.6, 46.2], [6.3, 46.7], [7, 47.2], [7.8, 47.5]], w: .18 }, { b: 'M', e: [8.1, 48.2, .35, .5] }, { b: 'M', e: [7, 48.2, .25, .5] },  // Giura, Foresta Nera, Vosgi
          { b: 'M', l: [[8, 44.3], [9, 44.5], [10, 44.3], [11, 44.1], [12, 43.7], [12.8, 43.1]], w: .28 }, { b: 'M', l: [[14, 46], [15, 45.2], [16, 44.4], [17, 43.6]], w: .35 }, { b: 'M', e: [4.3, 45.2, .4, .6] },
          { b: 'L', e: [12.3, 44.85, .2, .16] }, { b: 'L', e: [4.6, 43.55, .25, .1] },
          { b: 'S', sea: true, f: () => true }
        ]
      };
    },
    himalaya: map => {
      const v = VIEW('himalaya'), P = proj(v);
      const CREST = [[76.5, 34], [78, 32.5], [79.5, 30.9], [81, 30], [83.5, 28.7], [85, 28.3], [86.9, 27.99], [88.2, 27.8], [89.5, 28], [91.5, 27.9], [93.5, 28.4], [95, 29.2], [96.5, 29]];
      const crestLat = lon => { for (let i = 1; i < CREST.length; i++) if (lon <= CREST[i][0]) { const [a, b] = CREST[i - 1], [c, d] = CREST[i], t = (lon - a) / (c - a); return b + (d - b) * Math.max(0, Math.min(1, t)); } return CREST[CREST.length - 1][1]; };
      const PEAKS = [[86.925, 27.988], [88.15, 27.7], [79.97, 30.38], [83.82, 28.6], [83.49, 28.7], [87.09, 27.89], [86.66, 28.09], [95.06, 29.63], [85.78, 28.35], [81.5, 30.5]];
      map.volc = [];
      return {
        view: v, mask: MASK('himalaya'), jit: .1, riverW: .14,
        rivers: [[[82, 30.2], [85, 29.3], [88, 29.3], [91, 29.3], [93.5, 29.4], [95, 29.8], [95.3, 28.5], [95, 27.8], [93.5, 26.8], [91.7, 26.2], [90, 25.3], [89.7, 24]],  // Yarlung Tsangpo e Brahmaputra
          [[81, 31], [79.5, 32.4], [77.5, 34.2]], [[78.2, 30], [78.9, 28.3], [80.3, 26.5], [81.9, 25.4], [83.5, 25.4], [85.2, 25.6], [87.3, 25.2], [88.1, 24.3], [88.7, 23.5]],  // Indo, Gange
          [[77.6, 30.4], [77.2, 28.6], [78, 27.2], [79.5, 26.4], [81.8, 25.4]], [[86.9, 27.2], [87, 26.3], [87.2, 25.4]], [[84, 27.7], [84.4, 26.6], [85.2, 25.6]], [[81.2, 28.5], [82.2, 27], [83.3, 26.2], [84.1, 25.7]]],  // Yamuna, Kosi, Gandak, Ghaghara
        rules: [
          { b: 'F', e: [90.6, 30.7, .35, .13] }, { b: 'F', e: [89, 31.75, .4, .13] }, { b: 'F', e: [90.7, 28.95, .2, .08] }, { b: 'F', e: [81.45, 30.7, .12, .09] }, { b: 'F', l: [[78.4, 33.85], [79.6, 33.55]], w: .06 }, { b: 'F', e: [86.3, 31.1, .25, .12] },
          { b: 'H', f: (lo, la) => PEAKS.some(([a, b]) => ((lo - a) / .28) ** 2 + ((la - b) / .2) ** 2 <= 1) },   // ghiacciai sulle cime (Everest, Kangchenjunga, Annapurna…)
          { b: 'A', f: (lo, la) => Math.abs(la - crestLat(lo)) < .55 }, { b: 'A', l: [[77, 35], [82, 35.5], [88, 35.5], [94, 35.3]], w: .6 },  // la catena principale, il Kunlun
          { b: 'M', l: [[80, 31.6], [84, 30.6], [88, 30.4], [92, 30.5]], w: .3 }, { b: 'M', f: (lo, la) => la < crestLat(lo) && la > crestLat(lo) - 1.5 },  // Transhimalaya, colline
          { b: 'T', f: (lo, la) => la > crestLat(lo) },                                                                              // l'altopiano del Tibet: steppa fredda
          { b: 'M', l: [[89.9, 25.5], [92.5, 25.4]], w: .35 },                                                                       // colline del Meghalaya
          { b: 'G', f: (lo, la) => (la > crestLat(lo) - 2.1 && lo > 80) || (lo > 91 && la > 26) },                                // Terai e Assam: foreste
          { b: 'L', l: [[80.5, 28.6], [84, 27.2], [88, 26.4]], w: .2 },                                                              // le paludi del Terai
          { b: 'D', f: (lo, la) => lo < 78.3 && la < 27.3 }                                                                          // il bordo del deserto del Thar
        ]
      };
    },
    luna: map => {
      // la faccia visibile della Luna: i "mari" (pianure scure di basalto) dove sono davvero, gli altopiani chiari, i crateri.
      // Niente acqua: il blu del bordo è lo spazio.
      const { nz } = map.n, lon = x => (x - W / 2) / (W / 2) * 95, lat = y => (H / 2 - y) / (H / 2) * 72;
      const MARIA = [[-17, 33, 18, 13], [17.5, 28, 8.5, 8], [31, 8.5, 10, 9], [59, 17, 6, 5.5], [-57, 18, 18, 24], [-17, -21, 9, 8], [-38, -24, 7.5, 8], [51, -4.5, 8, 10], [36, -15, 6, 6.5], [-10, 3, 6, 5], [-23, -8, 8, 6], [21, -5, 3, 4]];   // Imbrium, Serenitatis, Tranquillitatis, Crisium, Procellarum, Nubium, Humorum, Fecunditatis, Nectaris, Medii, Cognitum, Insularum
      const CRAT = [[-11.4, -43.3, 4], [-20.1, 9.6, 4.5], [-9.3, 51.6, 4], [-47.4, 23.7, 2.2], [-38, 8.1, 2.1], [-1.5, -58.7, 6.5], [26.4, -11.4, 4], [-3.6, -13.4, 4.8], [11.1, 9.6, 2.5], [44.4, 46.8, 4]];   // Tycho, Copernico, Platone, Aristarco, Keplero, Clavius, Teofilo, Tolomeo, Mänder, Atlante
      const mask = maskFrom((x, y) => ((x - W / 2) / (W / 2 - .6)) ** 2 + ((y - H / 2) / (H / 2 - .6)) ** 2 <= 1);
      map.volc = [];
      return {
        mask, rivers: [],
        zone: (x, y, sea) => {
          if (sea) return 'S';
          const lo = lon(x), la = lat(y);
          for (const [a, b, r] of CRAT) { const d = Math.hypot(lo - a, la - b); if (d < r * .45) return 'V'; if (d < r) return 'M'; if (d < r * 1.3) return 'A'; }
          const mare = MARIA.some(([a, b, rx, ry]) => ((lo - a + (nz(x, y, .4) - .5) * 6) / rx) ** 2 + ((la - b + (nz(x + 9, y, .4) - .5) * 6) / ry) ** 2 <= 1);
          if (mare) return 'V';                                 // i mari: basalto scuro
          return nz(x * 2, y * 2, .9) > .72 ? 'M' : 'D';        // gli altopiani: polvere chiara e piccoli crateri
        }
      };
    }
  };

  // Prepara la mappa segreta (una volta sola): griglia dei biomi e vulcani
  DM.secretSetup = function (map) {
    sizeOf(map);
    const o = (MAKERS[map.secret] || (DM.SCEN_DATA && DM.SCEN_DATA[map.secret] ? MAKERS[DM.SCEN_DATA[map.secret].mask || DM.SCEN_DATA[map.secret].maker || 'europa1941'] : null))(map);   // gli scenari: la terra dell'Europa, o quella di una mappa segreta (mask)
    map.sec = { cells: o.cells || build(map, o), vr: o.vr || .6, crater: o.crater || .22, fw: FW, fh: FH };
  };
  // Bioma nel punto (x, y) al giro "round": la griglia preparata, più i vulcani (e le eruzioni in corso)
  DM.secretBiome = function (map, x, y, round) {
    for (let i = 0; i < map.volc.length; i++) {
      const v = map.volc[i], d = Math.hypot(x - v[0], y - v[1]);
      const active = map.erupt.some(z => z.v === i && z.until > round);
      if (active && d < DM.lavaR(map)) return 'Z';
      if (d < map.sec.crater && v[2]) return 'Z';
      if (d < map.sec.vr) return 'V';
    }
    const fw = map.sec.fw, c = map.sec.cells[Math.min(map.sec.fh - 1, Math.floor(y * MR)) * fw + Math.min(fw - 1, Math.floor(x * MR))];
    return DM.BIOMES[c];
  };
})(globalThis.DM = globalThis.DM || {});
