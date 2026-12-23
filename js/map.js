// Damamondo – generazione della mappa (biomi, fiumi, vulcani). Nessun DOM qui.
(function (DM) {
  'use strict';
  const { MR } = DM;
  const W = 60, H = 42;   // le mappe normali sono sempre 60 × 42 cm; gli scenari possono essere più grandi (map.W × map.H)
  // la misura della mappa: 60 × 42 cm, oppure opts.sz × (opts.sz × 0,7) negli scenari grandi (90 × 63, 120 × 84)
  DM.mapSize = o => o && o.sz ? [o.sz, Math.round(o.sz * 7 / 10)] : [60, 42];

  // Parametri delle opzioni (scelte provvisorie, l'utente le può correggere)
  const ISF = [[.07, .2, .5, .5], [.12, .28, .6, .53], [.17, .38, .8, .56]]; // isole: frequenze + livello del mare
  const DT = [.62, .7, 2, 2, 2];          // soglia deserto per temperatura
  const HOFF = [-.14, -.07, 0, .07, .14];  // spostamento umidità
  const RW = [.012, .012, .012, .02, .03]; // larghezza fiumi per umidità
  const LK = [.82, .82, .82, .78, .74];    // soglia laghi per umidità
  const SEA_BORDER = .25;                  // bordo esterno sempre mare

  function noise(seed) {
    const h = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return n - Math.floor(n); };
    const s = t => t * t * (3 - 2 * t);
    const nz = (x, y, f) => {
      x *= f; y *= f;
      const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
      const v = (u, w) => h(i + u, j + w);
      return (v(0, 0) * (1 - s(a)) + v(1, 0) * s(a)) * (1 - s(b)) + (v(0, 1) * (1 - s(a)) + v(1, 1) * s(a)) * s(b);
    };
    return { h, nz };
  }

  // gen 6 (17/12/2026): i biomi nelle proporzioni decise col giocatore: meno Alta montagna, Banchisa, Palude e Giungla;
  // più Pianura, e un po' più Deserto, Glaciale e Tundra (le partite salvate prima tengono la loro mappa)
  DM.GEN6 = { A: .06, M: .04, I: .03, H: -.015, T: -.015, D: 0, Dm: .02, L: .13, G: .19 };
  const g6 = (map, k) => map.opts.gen >= 6 ? DM.GEN6[k] : 0;
  // Umidità → bioma "normale"
  function moisture(comp, m, map) {
    if (comp == 0) return 'P';
    if (comp == 4) return m < .5 ? 'D' : 'L';
    const t = [0, [.14, .82, .7], [.24, .7, .54], [.38, .66, .45]][comp];
    return m < t[0] + g6(map, 'Dm') ? 'D' : m > t[1] + g6(map, 'L') ? 'L' : m > t[2] + g6(map, 'G') ? 'G' : 'P';
  }

  // Altitudine nel punto (x, y): rumore a più scale, che scende verso i bordi (sempre mare).
  function elevation(map, x, y) {
    const { nz } = map.n, f = ISF[map.opts.isl];
    const d0 = Math.min(x, y, W - x, H - y), fe = Math.min(1, d0 / 9), se = fe * fe * (3 - 2 * fe);
    const b = nz(x, y, f[0]) * .5 + nz(x, y, f[1]) * .4 + nz(x, y, f[2]) * .1;
    let e = (.5 + (b - .5) * 1.5) * se;
    // gen 5, "Poche isole": un grande continente (un rialzo largo vicino al centro) e il mare regolato per avere circa il 40% di terra
    if (map.cont) e += map.cont.bias(x, y) - map.cont.shift;
    return e;
  }

  // Fin dove arriva la lava di un'eruzione: 2 cm oltre il bioma Vulcanico del vulcano (che è largo 1,1 cm; nelle mappe segrete il suo raggio)
  DM.LAVA_FLOW = 2;
  DM.lavaR = map => (map.sec ? map.sec.vr : 1.1) + DM.LAVA_FLOW;

  // Bioma nel punto (x, y) in cm, al giro "round".
  function biome(map, x, y, round) {
    if (map.secret) return DM.secretBiome(map, x, y, round);
    if (map.bat) return DM.battleBiome(map, x, y);
    const { isl, hum, temp, comp, gen } = map.opts, { nz } = map.n, f = ISF[isl];
    if (x < SEA_BORDER || y < SEA_BORDER || x > W - SEA_BORDER || y > H - SEA_BORDER) return 'S';
    const d0 = Math.min(x, y, W - x, H - y);
    const g7 = map.g7 ? map.g7[Math.floor(y * MR) * W * MR + Math.floor(x * MR)] : -1;   // gen 7: la terra è già fatta (js/mappa7.js)
    const e = map.g7 ? 0 : elevation(map, x, y);  // altitudine
    const [bx, by] = map.g7 ? map.g7w(x, y) : [x, y];   // gen 7: i confini dei biomi un po' storti
    if (map.g7 ? !g7 : e < f[3]) {
      const ice = comp > 1 && (nz(bx + 600, by + 600, .1) * .8 + nz(bx + 650, by + 650, .35) * .2) >
        .74 + g6(map, 'I') - (temp - 2) * .08 - (comp - 2) * .03 +
        // gen 3: la Banchisa sparisce piano piano prima del bordo, che resta sempre mare aperto
        (gen >= 3 ? Math.max(0, 5 - (map.g7 ? Math.min(d0 + 1, bx + 1.5, by + 1.5, W - bx + 1.5, H - by + 1.5) : d0)) * .22 : Math.max(0, 3 - d0) * .1);
      return ice ? 'I' : 'S';
    }
    if (map.g7 ? g7 === 2 : Math.abs(nz(x + 400, y + 400, .07) - .6) < RW[hum] ||
      (hum > 2 && Math.abs(nz(x + 500, y + 500, .09) - .5) < RW[hum] * .6) ||
      nz(x + 300, y + 300, .22) > LK[hum]) return 'F';
    for (let i = 0; i < map.volc.length; i++) {
      const v = map.volc[i], d = Math.hypot(x - v[0], y - v[1]);
      const active = map.erupt.some(z => z.v === i && z.until > round);
      if (comp > 1 && (d < .4 || (active && d < DM.lavaR(map)))) return 'Z';
      // gen 4: con varietà estrema ed estremissima la lava è più estesa e le colate arrivano più lontano
      const more = gen >= 4 ? comp - 2 : 0, flow = 1.7 + more * .45, thr = v[3] - more * .07;
      if (d < 1.1) return comp > 1 && v[2] && nz(x + 800, y + 800, .9) > thr ? 'Z' : 'V';
      if (comp > 1 && v[2] && d < flow && nz(x + 800, y + 800, .7) > thr + .05) return 'Z';
    }
    // gen 5: il rialzo del continente conta poco per le montagne (altrimenti il centro sarebbe tutto Alta montagna)
    const em = map.cont ? e - map.cont.bias(x, y) * .8 : e;
    if (map.g7 ? g7 === 4 : em > .78 + g6(map, 'A')) return 'A';
    if (map.g7 ? g7 === 3 : em > .7 + g6(map, 'M')) return 'M';
    if (comp > 1 && nz(bx + 700, by + 700, .09) > .77 + g6(map, 'H') - (temp - 2) * .08 - (comp - 2) * .04) return 'H';
    if (comp > 0 && comp < 4 && nz(bx + 200, by + 200, .1) > .76 + g6(map, 'T') - (temp - 2) * .07 + (comp == 1 ? .06 : 0)) return 'T';
    if (comp > 0 && nz(bx + 900, by + 900, .08) > DT[temp] + g6(map, 'D')) return 'D';
    return moisture(comp, nz(bx + 50, by + 50, .09) + HOFF[hum], map);
  }

  // La mappa del simbolo (lo sfondo dell'icona e del menu: numero 7 con tutte le opzioni medie).
  // Si trova col 6 finché non si sblocca la mappa originale, e sempre col 999999999999999 (il numero più grande fatto di soli 9).
  DM.SYMBOL_SEED = 999999999999999;
  DM.isSymbolMap = (opts, seed) => ((opts && opts.gen) || 5) >= 5 && !(opts && opts.bat) && ((seed === 6 && !(opts && opts.orig)) || seed === DM.SYMBOL_SEED);

  DM.makeMap = function (opts, seed) {
    // la mappa del simbolo si fa sempre col generatore 5: così resta uguale all'icona
    if (DM.isSymbolMap(opts, seed) && !(opts && (opts.mode === 'classico' || opts.mode === 'zombie'))) { const m = DM.makeMap(Object.assign({ gen: 5 }, opts && opts.events ? { events: 1 } : {}), 7); m.symbol = true; return m; }
    // gen: versione del generatore. Le partite salvate prima del 25/11/2026 non ce l'hanno (= 1) e tengono la loro mappa.
    // gen 2 (25/11/2026): più vulcani nelle mappe calde. gen 3: Banchisa lontana dai bordi, nessun minimo nelle mappe fredde.
    // gen 4: niente vulcani con varietà semplice; minimo 1/2/3 con media/estrema/estremissima; lava più estesa.
    // gen 5 (27/11/2026): con "Poche isole" un grande continente e circa il 40% di terra (prima poteva essere dal 15% al 47%).
    // gen 6 (17/12/2026): i biomi nelle proporzioni nuove (DM.GEN6, vedi sopra).
    const [mw, mh] = DM.mapSize(opts);
    const map = { opts: Object.assign({ isl: 1, hum: 2, temp: 2, comp: 2, gen: 6 }, opts), seed, n: noise(seed), W: mw, H: mh,
      volc: [], erupt: [], cells: new Uint8Array(mw * MR * mh * MR), version: 0 };
    if (map.opts.bat && DM.battleMapSetup) return DM.battleMapSetup(map);   // Battaglia (🧪): il campo di battaglia (js/battle.js)
    const { h } = map.n, { comp, temp, gen } = map.opts;
    // mappe segrete (numero 0 con certe opzioni, oppure numeri speciali): la Terra vera, la Pangea, l'Italia…
    const classic = map.opts.mode === 'classico';
    // nel Classico niente mappe segrete, tranne la mappa originale (che ha già solo i biomi del Classico)
    const secret = gen >= 5 && DM.secretFor && map.opts.mode !== 'zombie' ? (s => s && (!classic || s.id === 'originale') ? s : null)(DM.secretFor(map.opts, seed)) : null;   // con gli zombi niente mappe segrete
    if (secret) { map.secret = secret.id; DM.secretSetup(map); return map; }
    if (gen >= 7) DM.map7Setup(map);   // gen 7 (js/mappa7.js): penisole, golfi, gruppi di isole, fiumi e laghi veri
    if (gen >= 5 && gen < 7 && map.opts.isl == 0) {
      const cx = W / 2 + (h(31, 17) - .5) * 12, cy = H / 2 + (h(19, 43) - .5) * 8;
      map.cont = { bias: (x, y) => .24 * Math.exp(-(((x - cx) / 16) ** 2 + ((y - cy) / 11) ** 2)), shift: 0 };
      const vals = [];
      for (let y = .25; y < H; y += .5) for (let x = .25; x < W; x += .5) vals.push(elevation(map, x, y));
      vals.sort((a, b) => a - b);
      const land = .4 + (h(5, 9) - .5) * .06;   // tra il 37% e il 43% di terra
      map.cont.shift = vals[Math.floor((1 - land) * vals.length)] - ISF[0][3];
    }
    const ok = (x, y) => !'SFIAM'.includes(biome(map, x, y, 1)) && map.volc.every(v => Math.hypot(v[0] - x, v[1] - y) >= 8);
    const add = (x, y, a, b) => map.volc.push([x, y, h(a + 2, b + 7) > .25, .5 + h(a + 9, b + 3) * .3]);
    // Vulcani: al massimo uno per riquadro di 14 cm
    for (let gx = 0; gx < W - 8; gx += 14) {
      for (let gy = 0; gy < H - 8; gy += 14) {
        if ((gen >= 4 ? comp > 1 : comp > 0) && h(gx * 3.1 + 9, gy * 2.7 + 4) > [1.1, .7, .55, .5, .35][comp] + (temp - 2) * .06) {
          // gen 2, mappe calde: se il primo punto è mare o montagna si provano altri punti del riquadro
          for (let t = 0; t < (gen >= 2 && temp <= 1 ? 3 : 1); t++) {
            const x = gx + 3 + h(gx + t * 17, gy + 1) * 8, y = gy + 3 + h(gx + 5, gy + t * 13) * 8;
            if (gen >= 2 ? ok(x, y) : !'SFIAM'.includes(biome(map, x, y, 1))) { add(x, y, gx, gy); break; }
          }
        }
      }
    }
    // gen 2: con varietà da media in su almeno 1 vulcano; nelle mappe calde con varietà estrema o estremissima almeno 2
    if (gen >= 2 && comp > 1) {
      const min = gen >= 3 && temp >= 3 ? 0                    // gen 3: nelle mappe fredde nessun minimo
        : gen >= 4 ? comp - 1                                   // gen 4: 1 media, 2 estrema, 3 estremissima
          : temp <= 1 && comp >= 3 ? 2 : 1;
      for (let k = 0; k < 400 && map.volc.length < min; k++) {
        const x = 4 + h(k * 3.7, 11) * (W - 8), y = 4 + h(13, k * 5.3) * (H - 8);
        if (ok(x, y)) add(x, y, k, k * 2);
      }
    }
    if (classic) map.volc = [];   // nel Classico non ci sono vulcani
    return map;
  };

  // Ricalcola la griglia dei biomi (all'inizio e quando un'eruzione inizia o finisce).
  DM.rebuildMap = function (map, round) {
    const w = map.W * MR, codes = DM.BIOMES;
    const base = map.custom ? (x, y) => customBiome(map, x, y, round) : (x, y) => biome(map, x, y, round);
    // Classico: solo Pianura, Mare, Fiumi/laghi, Montagna e Alta montagna
    const fn = map.opts && map.opts.mode === 'classico' ? (x, y) => { const b = base(x, y); return DM.CLASSIC_BIOME[b] || b; } : base;
    for (let j = 0; j < map.H * MR; j++) {
      for (let i = 0; i < w; i++) map.cells[j * w + i] = codes.indexOf(fn((i + .5) / MR, (j + .5) / MR));
    }
    if (!map.custom && (map.opts.gen || 1) >= 3) removeIceCrumbs(map);
    map.version++;
  };

  // gen 3: i pezzetti di Banchisa più piccoli di 0,6 cm² diventano mare (niente briciole di ghiaccio)
  function removeIceCrumbs(map) {
    const w = map.W * MR, I = DM.BIOMES.indexOf('I'), S = DM.BIOMES.indexOf('S'), c = map.cells;
    const seen = new Uint8Array(c.length), stack = [];
    for (let k = 0; k < c.length; k++) {
      if (c[k] !== I || seen[k]) continue;
      const part = [];
      stack.push(k); seen[k] = 1;
      while (stack.length) {
        const q = stack.pop(), x = q % w;
        part.push(q);
        for (const n of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) {
          if (n >= 0 && n < c.length && !seen[n] && c[n] === I) { seen[n] = 1; stack.push(n); }
        }
      }
      if (part.length < 60) part.forEach(q => { c[q] = S; });
    }
  }

  // Mappa disegnata da una funzione: le eruzioni attive coprono di Lavico la zona attorno al vulcano (DM.lavaR).
  function customBiome(map, x, y, round) {
    for (let i = 0; i < map.volc.length; i++) {
      const v = map.volc[i];
      if (map.erupt.some(z => z.v === i && z.until > round) && Math.hypot(x - v[0], y - v[1]) < DM.lavaR(map)) return 'Z';
    }
    return map.custom(x, y);
  }

  // Mappa riempita da una funzione (serve ai test e a mappe disegnate a mano).
  // volc: [[x, y], ...] vulcani (il bioma Vulcanico lo disegna la funzione).
  DM.mapFromFn = function (fn, volc) {
    const map = { opts: { isl: 1, hum: 2, temp: 2, comp: 2 }, seed: 0, n: noise(0), volc: volc || [], erupt: [], W, H,
      cells: new Uint8Array(W * MR * H * MR), version: 0, custom: fn };
    DM.rebuildMap(map, 1);
    return map;
  };

  DM.mapAt = function (map, x, y) {
    const mw = map.W || W;
    if (!(x >= 0 && y >= 0 && x < mw && y < (map.H || H))) return null;
    return DM.BIOMES[map.cells[Math.floor(y * MR) * mw * MR + Math.floor(x * MR)]];
  };
})(globalThis.DM = globalThis.DM || {});
