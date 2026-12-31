// Damamondo – i bot: giocatori guidati dal computer. Usano le stesse regole delle persone e non barano
// (fanno solo quello che si può fare dai pulsanti). Nessun DOM qui: si provano da soli in Node.
// DM.botSetup(G): sceglie il kit e piazza la Capitale.
// DM.botTurn(G): "generatore" che fa UNA azione alla volta; dopo ogni azione restituisce cosa ha fatto
//   ({kind, x, msg, at}), così la pagina può mostrarla con le animazioni. Finite le azioni, si chiama DM.endTurn.
(function (DM) {
  'use strict';
  const T = DM.TROOPS;

  DM.BOT_NAMES = ['Generale Rosso', 'Ammiraglia Blu', 'Barone Verde', 'Duchessa Arancio', 'Mago Viola', 'Capitana Turchese'];
  DM.BOT_LEVELS = { facile: 'Facile', normale: 'Normale', difficile: 'Difficile' };
  // Come gioca ogni livello
  const LEVEL = {
    // wants: le truppe e le armi che il bot vuole comprare (in ordine): i loro materiali non si vendono
    // wave: quante truppe servono in un esercito per partire all'attacco; carts: un Carro ogni quante miniere
    // mines: quante mine (posate o nella riserva) al massimo; subs: quanti Sottomarini; upgMine: migliora le mine contro gli Elicotteri
    // roads: quante strade al massimo (0 = nessuna); roadLen: quanto lunga al massimo una strada nuova (cm)
    facile: { moves: .5, aggro: 5, armies: false, bombs: false, superbomb: false, wants: ['S'], buys: 2, keep: 60000, shootP: .6, defend: false, campaign: 99, wave: 99, carts: 6, freeze: 0, walls: 0, upgWall: false, potions: false, mines: 0, subs: 0, upgMine: false, roads: 0, roadLen: 0 },
    normale: { moves: 1, aggro: 9, armies: true, bombs: true, superbomb: false, wants: ['S', 'T', 'E', 'bomba'], buys: 8, keep: 30000, shootP: 1, defend: true, campaign: 14, wave: 15, carts: 3, freeze: 1, walls: 4, upgWall: false, potions: true, mines: 3, subs: 1, upgMine: false, roads: 4, roadLen: 6 },
    difficile: { moves: 1, aggro: 14, armies: true, bombs: true, superbomb: true, wants: ['T', 'S', 'E', 'bomba', 'superbomba'], buys: 12, keep: 15000, shootP: 1, defend: true, campaign: 8, wave: 20, carts: 2, freeze: 2, walls: 8, upgWall: true, potions: true, mines: 6, subs: 2, upgMine: true, roads: 8, roadLen: 10 }
  };

  DM.isBot = (G, o) => !!(G.bots && G.bots[o]);
  // Fa diventare bot (lvl) o persona (lvl vuoto) il giocatore o; i bot hanno un nome loro
  DM.setBot = function (G, o, lvl) {
    G.bots = G.bots || [];
    while (G.bots.length < G.np) G.bots.push(null);
    G.bots[o] = lvl && LEVEL[lvl] ? lvl : null;
    G.names[o] = G.bots[o] ? DM.BOT_NAMES[o] : 'Giocatore ' + (o + 1);
  };
  // giocatori ancora in gioco (anche quelli che, in preparazione, non hanno ancora scelto il kit)
  DM.alive = G => Array.from({ length: G.np }, (_, i) => i).filter(i => !(G.players[i] && G.players[i].out));

  // ---------- attrezzi ----------
  const rnd = () => DM.rand();
  const pick = a => a[Math.floor(rnd() * a.length)];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const land = (G, x, y) => { const b = DM.bAt(G, x, y); return !!b && !DM.WATER.includes(b); };
  const inMap = (x, y) => x > .3 && y > .3 && x < DM.W - .3 && y < DM.H - .3;
  // punti attorno a (x, y) tra r0 e r1 cm
  function ring(x, y, r0, r1, step, n) {
    const out = [];
    for (let r = r0; r <= r1 + 1e-9; r += step || .5) {
      const k = n || Math.max(8, Math.round(r * 8)), a0 = rnd() * Math.PI * 2;
      for (let i = 0; i < k; i++) { const a = a0 + i / k * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (inMap(px, py)) out.push([px, py]); }
    }
    return out;
  }
  // "Firma" della partita: se non cambia, l'azione non è riuscita (niente da mostrare)
  // (senza "dock": è il molo del Porto, che il gioco calcola la prima volta che serve)
  const sig = G => JSON.stringify([G.units, G.sites, G.players, G.moved, G.shots, G.berried, G.roads.length, G.bridges.length, G.rad.length, G.phase, G.p], (k, v) => k === 'dock' ? undefined : v);
  function attempt(G, fn) {
    const s0 = sig(G);
    let r;
    try { r = fn(); } catch (e) { return null; }
    if (sig(G) === s0) return null;
    return r && typeof r === 'object' ? r : { msg: r || '' };
  }
  const value = m => DM.BANK[m] ? DM.BANK[m][1] / DM.BANK[m][0] : 0;   // soldi per unità di materiale
  // Lista della spesa: per ogni materiale, quanto ne serve per comprare una delle cose volute (la richiesta più alta)
  function needsOf(L) {
    const n = {};
    L.wants.concat(['C']).forEach(k => (DM.COST[k] || []).forEach(o => Object.keys(o.r).forEach(m => { n[m] = Math.max(n[m] || 0, o.r[m]); })));
    return n;
  }
  const SHOPS = ['cap', 'citta', 'acc'];   // dove si comprano le truppe (le bombe solo in Capitale e Città... e Accampamento per la Bomba)
  const enemyOf = (G, o, reb) => x => x.o >= 0 && G.players[x.o] && G.players[x.o].reb ? (reb = reb || DM.botRebFoe(G, o))(x) : x.o !== o && x.o >= 0 && !(G.players[x.o] && G.players[x.o].out) && !(DM.allied && DM.allied(G, o, x.o)) && !(DM.atPeace && DM.atPeace(G, o, x.o));   // (un bot che gioca al posto di un amico non attacca i suoi alleati)

  // ---------- percorsi: griglia di 0,5 cm, tempo per attraversare ogni casella (Dijkstra) ----------
  const CELL = .5;
  const fieldCache = new WeakMap(), riverCache = new WeakMap();
  // le caselle attraversate da un fiume o un lago (una volta per mappa): [casella, x, y di un punto d'acqua]
  function riversOf(G, GW, GH) {
    let R = riverCache.get(G.map);
    if (R) return R;
    R = [];
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      let hit = null;
      for (let a = 0; a < 5 && !hit; a++) for (let b = 0; b < 5; b++) { const x = (i + (a + .5) / 5) * CELL, y = (j + (b + .5) / 5) * CELL; if (DM.bAt(G, x, y) === 'F') { hit = [x, y]; break; } }
      if (hit) R.push([j * GW + i, hit[0], hit[1]]);
    }
    riverCache.set(G.map, R);
    return R;
  }
  // 🗺️ generatore 7: il mare vero (almeno 40 cm² d'acqua tutta collegata). I Porti dei bot vanno lì, non in un laghetto
  // o in un fiume, da dove le Navi non escono più. Una volta per mappa.
  const seaCache = new WeakMap();
  DM.openSea = function (G, x, y) {
    const map = G.map, N = map.W * DM.MR, M = map.H * DM.MR;
    let Z = seaCache.get(map);
    if (!Z) {
      Z = new Uint8Array(N * M);
      const seen = new Uint8Array(N * M), t = map.g7 || map.cells, wet = k => map.g7 ? !t[k] : DM.BIOMES[t[k]] === 'S' || DM.BIOMES[t[k]] === 'I', q = [];
      for (let k = 0; k < Z.length; k++) {
        if (seen[k] || !wet(k)) continue;
        const P = []; q.push(k); seen[k] = 1;
        while (q.length) {
          const z = q.pop(), i = z % N; P.push(z);
          for (const n of [i ? z - 1 : -1, i < N - 1 ? z + 1 : -1, z - N, z + N]) if (n >= 0 && n < Z.length && !seen[n] && wet(n)) { seen[n] = 1; q.push(n); }
        }
        if (P.length >= 4000) P.forEach(z => { Z[z] = 1; });
      }
      seaCache.set(map, Z);
    }
    const i = Math.floor(x * DM.MR), j = Math.floor(y * DM.MR);
    return i >= 0 && j >= 0 && i < N && j < M && Z[j * N + i] === 1;
  };
  // dal punto (sx, sy): tempo minimo per arrivare a ogni casella con il tipo di truppa t (Infinity = non si arriva)
  function field(G, t, o, sx, sy) {
    const GW = Math.round(DM.W / CELL), GH = Math.round(DM.H / CELL);   // la griglia: grande quanto la mappa di questa partita
    let C = fieldCache.get(G);
    const turn = G.round + ':' + G.p + ':' + (G.walls || []).length;   // (un muro che crolla apre la strada)
    if (!C || C.turn !== turn) { C = { turn, m: new Map(), pass: new Map() }; fieldCache.set(G, C); }
    const i0 = Math.max(0, Math.min(GW - 1, Math.floor(sx / CELL))), j0 = Math.max(0, Math.min(GH - 1, Math.floor(sy / CELL)));
    const key = t + ':' + i0 + ':' + j0;
    if (C.m.has(key)) return C.m.get(key);
    let sp = C.pass.get(t);
    if (!sp) {   // velocità di ogni casella (una volta per turno e per tipo)
      sp = new Float32Array(GW * GH);
      for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) sp[j * GW + i] = DM.baseSpeed(G, t, (i + .5) * CELL, (j + .5) * CELL, o);
      // i fiumi sono sottili (1 mm): il centro della casella li manca quasi sempre. Per chi va a terra una casella
      // attraversata da un fiume è chiusa, se lì il fiume non si passa (niente ponte, niente guado)
      if (T[t].kind === 'land') {
        const R = riversOf(G, GW, GH);
        for (const [c, x, y] of R) if (sp[c] > 0 && !(DM.baseSpeed(G, t, x, y, o) > 0) && !DM.bridgeAt(G, ((c % GW) + .5) * CELL, (Math.floor(c / GW) + .5) * CELL)) sp[c] = 0;
        // 🧪 Assedio: le mura chiudono le caselle che attraversano (per chi difende tranne le porte)
        // (🧪 Battaglie storiche: il muro chiude la strada a tutti, tranne la porta a chi ha il muro)
        if (G.bat && (G.bat.siege || G.bat.hist)) for (const w of G.walls || []) {
          if (w.o === o && (G.bat.siege ? o !== G.bat.siege.def || w.gate : w.gate)) continue;
          for (let f = 0; f <= 1.001; f += .2) { const x = w.x1 + (w.x2 - w.x1) * f, y = w.y1 + (w.y2 - w.y1) * f, i = Math.floor(x / CELL), j = Math.floor(y / CELL); if (i >= 0 && j >= 0 && i < GW && j < GH) sp[j * GW + i] = 0; }
        }
        // chi difende: il mezzo delle sue porte resta aperto (i pezzi di muro accanto chiudevano anche le caselle della porta)
        if (G.bat && ((G.bat.siege && o === G.bat.siege.def) || G.bat.hist)) for (const w of G.walls || []) {
          if (!w.gate || w.o !== o) continue;
          for (const f of [.35, .5, .65]) { const x = w.x1 + (w.x2 - w.x1) * f, y = w.y1 + (w.y2 - w.y1) * f, i = Math.floor(x / CELL), j = Math.floor(y / CELL); if (i >= 0 && j >= 0 && i < GW && j < GH) sp[j * GW + i] = Math.max(sp[j * GW + i], DM.baseSpeed(G, t, x, y, o)); }
        }
      }
      C.pass.set(t, sp);
    }
    const dist = new Float32Array(GW * GH).fill(Infinity), prev = new Int32Array(GW * GH).fill(-1);
    const heap = [];   // [costo, casella]
    const push = (d, c) => { heap.push([d, c]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const s0 = j0 * GW + i0;
    dist[s0] = 0; push(0, s0);
    const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    while (heap.length) {
      const [d, c] = pop();
      if (d > dist[c]) continue;
      const ci = c % GW, cj = (c - ci) / GW;
      for (const [di, dj, w] of N8) {
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
        const n = nj * GW + ni, v = sp[n];
        if (!(v > 0)) continue;
        if (di && dj && !(sp[cj * GW + ni] > 0 && sp[nj * GW + ci] > 0)) continue;   // niente scorciatoie tra due caselle chiuse
        const nd = Math.fround(d + w * CELL / v);   // arrotondato come in dist (Float32): sennò con certe velocità (2,5) la stessa casella migliora all'infinito
        if (nd < dist[n]) { dist[n] = nd; prev[n] = c; push(dist[n], n); }   // nell'heap il valore arrotondato come in dist (Float32): sennò la casella si salta
      }
    }
    const F = { dist, prev, sp,
      cellOf: (x, y) => Math.max(0, Math.min(GH - 1, Math.floor(y / CELL))) * GW + Math.max(0, Math.min(GW - 1, Math.floor(x / CELL))),
      // la casella raggiungibile più vicina al punto (entro r cm): [casella, tempo]
      near(x, y, r) {
        let best = -1, bd = Infinity;
        const k = Math.ceil(r / CELL), ci = Math.floor(x / CELL), cj = Math.floor(y / CELL);
        for (let j = cj - k; j <= cj + k; j++) for (let i = ci - k; i <= ci + k; i++) {
          if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
          const c = j * GW + i;
          if (dist[c] < bd && Math.hypot((i + .5) * CELL - x, (j + .5) * CELL - y) <= r) { bd = dist[c]; best = c; }
        }
        return [best, bd];
      },
      // un punto del percorso verso la casella c, a circa "ahead" cm dalla partenza
      step(c, ahead) {
        const path = [];
        for (let k = c; k >= 0 && path.length < 2000; k = prev[k]) path.push(k);
        path.reverse();
        let len = 0, pick = path[path.length - 1];
        for (let k = 1; k < path.length; k++) {
          const a = path[k - 1], b = path[k];
          len += Math.hypot((a % GW) - (b % GW), Math.floor(a / GW) - Math.floor(b / GW)) * CELL;
          if (len >= ahead) { pick = b; break; }
        }
        return [(pick % GW + .5) * CELL, (Math.floor(pick / GW) + .5) * CELL];
      }
    };
    C.m.set(key, F);
    return F;
  }
  DM.botField = field;   // per le prove

  // ---------- preparazione ----------
  DM.botKit = function (G) {
    const lvl = G.bots[G.p];
    if (DM.KITS.length === 1) return 0;   // Classico: un solo kit
    if (lvl === 'facile') return Math.floor(rnd() * DM.KITS.length);
    return pick(lvl === 'difficile' ? [0, 2, 3] : [0, 0, 2, 3, 4]);   // Tribù, Mercanti, Navigatori (e Maghi)
  };
  // Il posto migliore per la Capitale: tanta terra buona attorno, lontano dalle altre
  DM.botCapitalSpot = function (G) {
    let best = null, bs = -Infinity;
    const caps = G.sites.filter(s => s.k === 'cap');
    for (let y = 3; y < DM.H - 3; y += 1) for (let x = 3; x < DM.W - 3; x += 1) {
      const px = x + rnd() * .8 - .4, py = y + rnd() * .8 - .4;
      if (DM.capitalSpotError(G, px, py, G.np)) continue;
      let sc = 0;
      for (let a = 0; a < 12; a++) for (const r of [1, 2.5, 4]) {
        const b = DM.bAt(G, px + Math.cos(a / 12 * 6.283) * r, py + Math.sin(a / 12 * 6.283) * r);
        if (b === 'P' || b === 'D' || b === 'T') sc += 1; else if (b && !DM.WATER.includes(b) && !'ZI'.includes(b)) sc += .5;
        else if (b === 'S' && r === 4) sc += .15;   // un po' di mare vicino serve per i Porti
      }
      // 👑 Regni: meglio dove intorno ci sono i minerali per Città e strade (argento o platino, ferro, oro)
      if (G.regni && DM.COST.citta) {
        const mt = new Set();
        if ('AH'.includes(DM.bAt(G, px, py))) sc -= 10;   // sull'Alta montagna e sul ghiaccio non cresce niente
        for (let a = 0; a < 8; a++) if ('AHZI'.includes(DM.bAt(G, px + Math.cos(a / 8 * 6.283), py + Math.sin(a / 8 * 6.283)) || 'Z')) sc -= .7;
        for (let a = 0; a < 12; a++) for (const r of [1.5, 3, 4.5]) (DM.MINE_TABLE[DM.bAt(G, px + Math.cos(a / 12 * 6.283) * r, py + Math.sin(a / 12 * 6.283) * r)] || '').split(' ').forEach(m => mt.add(m));
        const has = ops => ops.some(c => Object.keys(c.r).every(m => mt.has(m)));
        if (has(DM.COST.citta)) sc += 7;
        if (has([DM.ROAD_COST])) sc += 5;
        if (has(DM.COST.S)) sc += 3;
        // chi comincia senza fanti (i Mercanti) deve avere subito vicino quello che serve per comprarne
        if (!((DM.KITS[DM.cur(G).kit] || {}).S > 0) && ring(px, py, .4, 1.8, .5, 10).filter(([x, y]) => { const t = (DM.MINE_TABLE[DM.bAt(G, x, y)] || '').split(' '); return Object.keys(DM.COST.S[0].r).every(m => t.includes(m)); }).length >= 6) sc += 9;
      }
      if (caps.length) sc += Math.min(30, Math.min(...caps.map(c => Math.hypot(c.x - px, c.y - py)))) * .25;
      sc += rnd() * 2;
      if (sc > bs) { bs = sc; best = [px, py]; }
    }
    return best;
  };
  // Un passo di preparazione: kit, poi Capitale. Restituisce {kind, msg, at} o null.
  DM.botSetup = function (G) {
    if (G.phase === 'kit') { DM.chooseKit(G, DM.botKit(G)); return { kind: 'tap', msg: G.names[G.p] + ' sceglie il kit ' + DM.KITS[G.players[G.p].kit].name + '.' }; }
    if (G.phase === 'cap') {
      const s = DM.botCapitalSpot(G) || [DM.W / 2, DM.H / 2];
      const o = G.p, msg = DM.placeCapital(G, s[0], s[1]);
      return { kind: 'act', msg: G.names[o] + ' ha piazzato la Capitale. ' + (msg || ''), at: s };
    }
    return null;
  };

  // ---------- il turno ----------
  DM.botTurn = function* (G) {
    if (G.zb && G.p === G.zb.o && DM.zombieTurn) { yield* DM.zombieTurn(G); return; }   // modalità Zombie: il turno degli zombi
    if (G.bat && DM.battleBotDeploy) { yield* DM.battleBotDeploy(G); if (G.bat.dep) return; }   // Battaglia (🧪): compra e schiera; poi i rinforzi
    const o = G.p, q = G.players[o];
    let L = LEVEL[(G.bots || [])[o]] || LEVEL.normale;
    // Classico: niente miniere né Banco, solo soldi (pochi): si tiene poco da parte, prima Città (rendono subito) e Soldati
    const classic = !!(DM.isClassic && DM.isClassic());
    // Antichità: al posto di Soldati, Carrarmati ed Elicotteri, Spadaccini, Arcieri, Cavalieri, Elefanti e Catapulte
    if (DM.isAntica && DM.isAntica()) L = Object.assign({}, L, { mines: 0, subs: 0, upgMine: false, wants: { 1: ['S', 'F'], 4: ['S', 'F', 'L', 'K', 'T', 'P', 'bomba'] }[L.wants.length] || ['T', 'K', 'L', 'F', 'S', 'P', 'bomba', 'superbomba'] });
    // Medioevo: Fanti, Balestrieri, Cavalieri, Maghi, Trabucchi, Arieti; il Difficile anche il Drago
    if (DM.isMedioevo && DM.isMedioevo()) L = Object.assign({}, L, { mines: 0, subs: 0, upgMine: false, wants: { 1: ['S', 'F'], 4: ['S', 'F', 'K', 'M', 'O', 'P', 'Q', 'bomba'] }[L.wants.length] || ['K', 'F', 'M', 'O', 'S', 'P', 'Q', 'E', 'bomba', 'superbomba'] });
    // Polvere da sparo: Moschettieri, Granatieri, Ussari, Cannoni, una Mongolfiera (per i tesori e la gittata); il Difficile anche i Vascelli
    if (DM.isPolvere && DM.isPolvere()) L = Object.assign({}, L, { mines: 0, subs: 0, upgMine: false, wants: { 1: ['S', 'R'], 4: ['S', 'R', 'K', 'B', 'P', 'bomba'] }[L.wants.length] || ['B', 'K', 'S', 'R', 'P', 'V', 'bomba', 'superbomba'] });
    if (DM.botWants) L = DM.botWants(G, o, L);   // Regni: le truppe nuove, scelte contro quelle dei nemici (js/truppe.js)
    if (DM.botRegniLevel) L = DM.botRegniLevel(G, o, L);   // Regni: i bot crescono (js/botregni.js)
    if (G.bat) L = Object.assign({}, L, { armies: false });   // 🧪 Battaglia: niente eserciti
    if (classic) L = Object.assign({}, L, { keep: Math.min(L.keep, 3000), wants: L.wants.includes('T') ? ['S', 'T', 'E', 'bomba', 'superbomba'].filter(k => L.wants.includes(k) || k === 'S') : L.wants });
    const saveR = G.tapR; G.tapR = .6;
    const riderOf = new Map();   // Medioevo: il Mago che va in groppa a ogni Drago
    const mine = s => s.o === o, foe = enemyOf(G, o);
    const visible = e => !(e.t && DM.hiddenFrom && DM.hiddenFrom(G, e, o));   // i Sottomarini nascosti: il bot non li vede (come una persona)
    const cap = () => DM.capitalOf(G, o);
    const say = (r, kind, at, x) => ({ kind: kind || 'act', msg: r.msg, at, x: x || {} });
    let r;
    // strade (Normale e Difficile, non nel Classico): tra gli edifici collegati soldi e materiali si spostano istantaneamente
    const roadsOn = !!L.roads && !classic && !!DM.roadSend;
    const ROAD_KEEP = Object.fromEntries(Object.entries(DM.ROAD_COST.r).map(([m, q]) => [m, q * 3]));   // per le strade si tiene da parte un po' di ferro e oro (nell'Antichità pietra e oro)
    const netOf = s => roadsOn && s ? DM.roadLinked(G, s) : [];
    const thing = m => m === 'mon' ? 'soldi' : DM.nameOf(m).toLowerCase();
    // sposta lungo le strade da a a b (items: {mon: quanti, ferro: quanti, ...}); restituisce il messaggio, o null se non si è spostato niente
    function roadMove(a, b, items) {
      const got = [];
      for (const m of Object.keys(items)) {
        const n = Math.floor(items[m]);
        if (n > 0 && (GR ? /^Spostati/.test(DM.roadSend(G, a, b, m, n)) : attempt(G, () => DM.roadSend(G, a, b, m, n)))) got.push(thing(m));
      }
      if (!got.length) return null;
      const list = got.length > 4 ? got.slice(0, 3).join(', ') + ' e altro' : got.length > 1 ? got.slice(0, -1).join(', ') + ' e ' + got[got.length - 1] : got[0];
      return { msg: G.names[o] + ' sposta istantaneamente lungo le strade ' + list + ' da ' + DM.nameOf(a.k) + ' a ' + DM.nameOf(b.k) + '.' };
    }

    // 👑 Regni: gli aiuti per crescere (js/botregni.js); nelle altre modalità è null e non cambia niente
    const GR = DM.botRegni ? DM.botRegni(G, o, L, { attempt, say, roadMove, netOf, foe, ring }) : null;
    if (GR) L = Object.assign({}, L, { wants: GR.wants(L.wants) });

    // 0) senza Capitale: una Città con metà dei soldi diventa Capitale
    if (q.noCap) for (const s of G.sites.filter(s => mine(s) && s.k === 'citta')) if ((r = attempt(G, () => DM.chooseCapital(G, s)))) { yield say(r, 'act', [s.x, s.y]); break; }

    // 1) Banco: si vende solo quello che avanza (i materiali della lista della spesa si tengono, fino a 15 volte il bisogno)
    // nemici oltre il mare (la linea dritta tra le Capitali passa sul mare): servono Elicotteri e Navi
    const myCap = DM.capitalOf(G, o);
    // edifici nemici che si raggiungono a piedi dalla Capitale; se non ce n'è nessuno, la guerra si fa con Navi ed Elicotteri
    const homeF = myCap && L.armies ? field(G, 'S', o, myCap.x, myCap.y) : null;
    const landFoes = homeF ? G.sites.filter(z => foe(z) && !z.par && homeF.near(z.x, z.y, 1.5)[1] < Infinity) : [];
    const overseas = !!homeF && !landFoes.length && (!GR || G.sites.some(foe));   // (Regni: in pace non c'è nessun nemico, neanche oltre il mare)
    if (overseas && L.wants.length > 1) L = Object.assign({}, L, { wants: ['N', 'E'].concat(L.wants.filter(k => k !== 'E' && k !== 'S')) });
    // il fronte: dove si radunano le truppe nuove (verso il nemico più vicino da raggiungere)
    // scenari: gli edifici dell'obiettivo segreto (le città da conquistare, quelle dello stato da eliminare)
    const gc = G.goals && G.goals[o];
    const aim = !gc ? [] : G.sites.filter(z => foe(z) && !z.par && ((gc.c && gc.ids.includes(z.id)) || (gc.elim !== undefined && z.o === gc.elim)));
    const aimLand = aim.filter(z => landFoes.includes(z));
    const front = myCap ? (aimLand.length ? aimLand : landFoes.length ? landFoes : G.sites.filter(z => foe(z) && !z.par)).sort((a, b) => (homeF && landFoes.length ? homeF.near(a.x, a.y, 1.5)[1] - homeF.near(b.x, b.y, 1.5)[1] : dist(a, myCap) - dist(b, myCap)))[0] : null;
    // 👑 Regni: le navi nuove (js/botnavi.js); nelle altre modalità è null
    const NV = GR && DM.botNavi ? DM.botNavi(G, o, { attempt, say, roadMove, netOf, foe, visible, toward, march, ring, over: () => seaFoes }) : null;
    const walk = NV && myCap ? homeF || field(G, 'S', o, myCap.x, myCap.y) : null, seaFoes = walk ? G.sites.filter(z => foe(z) && !z.par && !(walk.near(z.x, z.y, 1.5)[1] < Infinity)) : [];
    if (NV) L = Object.assign({}, L, { wants: NV.wants(L.wants, overseas) });
    // 👑 Regni: gli assedi (js/botassedio.js); nelle altre modalità è null
    const AS = GR && DM.botAssedio ? DM.botAssedio(G, o, { attempt, say, roadMove, netOf, foe, visible, wants: () => L.wants }) : null;
    if (AS) GR.noSg = AS.bad;
    if (AS && !overseas) L = Object.assign({}, L, { wants: AS.wants(L.wants) });
    const need = GR ? GR.needs(NV ? NV.needs(needsOf(L)) : needsOf(L)) : needsOf(L);
    // Polvere da sparo: finché non c'è la Mongolfiera, l'argento è la cosa più importante (miniere d'argento, e non si vende)
    const wantSilver = !!(DM.isPolvere && DM.isPolvere() && DM.COST.B && L.wants.includes('B') && !G.units.some(u => u.o === o && u.t === 'B') && !(q.res.B > 0));
    {
      const have = {};
      G.sites.filter(mine).forEach(s => DM.MATERIALS.forEach(m => { have[m] = (have[m] || 0) + (s.inv.mat[m] || 0); }));
      // con tanti soldi i materiali delle truppe non si vendono più (i soldi non servono, le truppe sì)
      const rich0 = DM.moneyOf(G, o) > 300000;
      const spare = m => GR && !(wantSilver && m === 'argento') ? GR.spare(m, have[m] || 0) : (rich0 && need[m]) || (wantSilver && m === 'argento') ? 0 : Math.max(0, (have[m] || 0) - Math.max((need[m] || 0) * 15, roadsOn && ROAD_KEEP[m] || 0));   // abbastanza per tante truppe
      const m = q.sold || DM.MATERIALS.filter(k => Math.floor(spare(k) / DM.BANK[k][0]) > 0).sort((a, b) => spare(b) * value(b) - spare(a) * value(a))[0];
      let left = m ? spare(m) : 0, sold = 0, from = null, msg = null;
      const cash = GR ? DM.moneyOf(G, o) : 0;
      // si vende prima dalle miniere (lontane), poi dalle città
      if (m) for (const s of G.sites.filter(z => mine(z) && z.k !== 'grotta').sort((a, b) => (SHOPS.includes(a.k) ? 1 : 0) - (SHOPS.includes(b.k) ? 1 : 0))) {
        const n = Math.floor(Math.min(s.inv.mat[m] || 0, left) / DM.BANK[m][0]);
        if (n > 0 && (r = attempt(G, () => DM.sell(G, s, m, n)))) { left -= n * DM.BANK[m][0]; if (GR) { sold++; from = from || s; msg = r; } else yield say(r, 'act', [s.x, s.y]); }
      }
      if (sold) yield say(sold === 1 ? msg : { msg: G.names[o] + ' vende ' + DM.nameOf(m).toLowerCase() + ' al Banco da ' + sold + ' edifici: ' + DM.fmtN(DM.moneyOf(G, o) - cash) + ' soldi.' }, 'act', [from.x, from.y]);   // Regni: un messaggio solo
    }

    // 1b) strade: quello che c'è nelle miniere (e negli altri edifici che non sono negozi) collegate va subito in Capitale;
    //     poi metà dei soldi e dei materiali delle truppe va nella Città (o nell'Accampamento) collegata più vicina al fronte,
    //     così le truppe nuove nascono più vicino al nemico. Un edificio attaccato per 2 giri non manda e non riceve (ci pensa il Carro).
    if (GR && roadsOn) yield* GR.collect();
    if (roadsOn && myCap && !DM.roadBlocked(G, myCap)) {
      if (!GR) for (const s of netOf(myCap).filter(z => !SHOPS.includes(z.k) && z.k !== 'porto' && z.k !== 'grotta' && !z.par)) {   // la Tana del Drago tiene i soldi del Drago
        const items = { mon: s.inv.mon };
        Object.keys(s.inv.mat).forEach(m => { if (s.inv.mat[m] > 0) items[m] = s.inv.mat[m]; });
        if ((r = roadMove(s, myCap, items))) yield say(r, 'act', [s.x, s.y]);
      }
      const fs = front && L.armies && netOf(myCap).filter(z => (z.k === 'citta' || z.k === 'acc') && !z.par && !DM.roadBlocked(G, z) &&
        dist(z, front) < dist(myCap, front) - 5 && z.inv.mon < myCap.inv.mon && !G.units.some(u => foe(u) && !u.carried && dist(u, z) < 4))
        .sort((a, b) => dist(a, front) - dist(b, front))[0];
      if (fs) {
        const items = { mon: Math.floor(Math.max(0, myCap.inv.mon - L.keep) / 2) };
        Object.keys(need).forEach(m => { if (myCap.inv.mat[m] > 0) items[m] = Math.floor(myCap.inv.mat[m] / 2); });
        if ((r = roadMove(myCap, fs, items))) yield say(r, 'act', [fs.x, fs.y]);
      }
    }

    // 1c) 👑 Regni: Città nuove, Miniere dove manca un minerale, strade, guardie ed edifici; per la prossima Città si risparmia
    if (GR) {
      yield* GR.muster();
      if (NV) GR.wantPort(NV.wish().length > 0);
      if (roadsOn) yield* GR.pave(need);   // prima le strade: senza, i minerali restano nelle Miniere
      yield* GR.found();
      yield* GR.dig(need);
      yield* GR.calm();   // la gente: leggi, edifici che calmano, Giustizia (js/botpopolo.js)
      yield* GR.garrison();
      yield* GR.invest();
      if (GR.saving()) L = Object.assign({}, L, { keep: L.keep + GR.saving() });
    }

    if (AS) yield* AS.rally();   // 👑 Regni: le città assediate prima di tutto (truppe dentro, Torri, Municipio nuovo)
    if (NV) yield* NV.shop(L.keep);   // 👑 Regni: Corvette, Corazzate, Sottomarini, Portaerei (poche a turno, prima delle truppe)
    // 2) acquisti nei propri edifici (Capitale, Città e Accampamenti), tenendo da parte qualche soldo:
    //    miniere e Accampamenti per crescere, un Carro ogni 4 miniere, poi le truppe e le armi della lista
    {
      let n = 0;
      // (le miniere collegate alla Capitale da una strada non hanno bisogno di Carri)
      const onRoad = netOf(myCap);
      const nCarts = G.units.filter(u => u.o === o && u.t === 'C').length, nMines = G.sites.filter(z => mine(z) && z.k === 'min' && !onRoad.includes(z)).length;
      const held = k => G.sites.filter(mine).reduce((t, s) => t + (s.inv.mat[k] || 0), 0);
      const threat = myCap && G.units.some(u => foe(u) && !u.carried && T[u.t].kind === 'land' && dist(u, myCap) < 12);
      const extra = [].concat(L.freeze && held('poz_congela') < L.freeze ? ['poz_congela'] : [],
        L.walls && threat && (q.res.muro || 0) < L.walls ? ['muro'] : [],
        L.upgWall && (G.walls || []).some(w => w.o === o && !w.up) && held('upg_muro') < 1 ? ['upg_muro'] : []);
      // Medioevo: un paio di Arieti (contro mura ed edifici) prima dei Fanti, quando comincia la campagna
      const nRams = G.units.filter(u => u.o === o && u.t === 'Q').length + (q.res.Q || 0);
      if (DM.COST.Q && L.armies && L.wants.includes('Q') && G.round >= L.campaign && nRams < 2) extra.push('Q');
      const nCities = G.sites.filter(z => mine(z) && z.k === 'citta').length;
      // mine (dal 6° giro, se c'è un nemico raggiungibile), Sottomarini (se ci sono nemici sull'acqua o oltre il mare), miglioramento mina (contro gli Elicotteri)
      const nMinesSet = (G.mines || []).filter(m => m.o === o).length, nSubs = G.units.filter(u => u.o === o && u.t === 'U').length;
      const foeAir = G.units.some(u => foe(u) && !u.carried && T[u.t].kind === 'air');
      const foeWet = overseas || G.units.some(u => foe(u) && T[u.t].kind === 'sea' && visible(u));
      if (L.mines && DM.COST.mina && G.round >= 6 && front && nMinesSet + (q.res.mina || 0) < L.mines) extra.push('mina');
      if (L.subs && DM.COST.U && foeWet && nSubs < L.subs) extra.push('U');
      if (L.upgMine && DM.COST.upg_mina && foeAir && (G.mines || []).some(m => m.o === o && !m.air) && held('upg_mina') < 1) extra.push('upg_mina');
      const list = (classic && L.armies && nCities + (q.res.citta || 0) < 8 && !(q.res.citta > 0) ? ['citta'] : []).concat(GR ? (GR.camps() ? ['acc'] : []) : ['min', 'acc'], nCarts < Math.min(12, 1 + Math.floor(nMines / L.carts)) ? ['C'] : [], extra, L.wants);
      const shops = G.sites.filter(s => mine(s) && SHOPS.includes(s.k)).sort((a, b) => b.inv.mon - a.inv.mon);
      // Polvere da sparo: un forziere visto e nessuno vicino (più di 8 cm): una truppa nuova nel negozio più vicino al forziere
      for (const t of DM.treasuresSeenBy ? DM.treasuresSeenBy(G, o) : []) {
        const near = Math.min(Infinity, ...G.units.filter(v => v.o === o && !v.carried && T[v.t].kind === 'land' && v.t !== 'C').map(v => dist(v, t)));
        const sh = shops.slice().sort((a, b) => dist(a, t) - dist(b, t))[0];
        if (!sh || near <= 8 || dist(sh, t) > near - 2) continue;
        for (const k of ['K', 'S', 'R']) if (DM.COST[k] && DM.SPAWNS[sh.k].includes(k) && (r = attempt(G, () => DM.buy(G, sh, k)))) { n++; yield say(r, 'act', [sh.x, sh.y]); break; }
        break;   // una sola per turno
      }
      const airports = G.sites.filter(s => mine(s) && s.k === 'aer'), bought = GR ? [] : null;
      for (const k of list) for (const s of T[k] && T[k].base ? airports : shops) {   // Regni: Caccia e Bombardiere si comprano nell'Aeroporto
        if (n >= L.buys) break;
        if (DM.invented && !DM.invented(G, k)) continue;   // macchina del tempo: non ancora inventato
        if (DM.banned && DM.banned(G, k)) continue;   // scenari storici: niente cose di fantasia (al posto del Mago c'è il Frate)
        if ((k === 'bomba' || k === 'superbomba') && !(k === 'bomba' ? L.bombs : L.superbomb)) continue;
        if ((k === 'bomba' || k === 'superbomba') && (s.inv.mat[k] || 0) >= 1) continue;
        if ((k === 'acc' || k === 'min') && (q.res[k] || 0) >= 2) continue;
        if (k === 'U' && G.units.filter(u => u.o === o && u.t === 'U').length >= L.subs) break;
        if (k === 'B' && G.units.filter(u => u.o === o && u.t === 'B').length + (q.res.B || 0) >= 1) break;   // una Mongolfiera basta
        if (k === 'Q' && G.units.filter(u => u.o === o && u.t === 'Q').length + (q.res.Q || 0) >= 2 + Math.floor(G.round / 30)) break;   // pochi Arieti
        if (T[k] && T[k].heal) {   // chi cura (il Mago): circa uno ogni 5 truppe di terra
          const mineU = G.units.filter(u => u.o === o && T[u.t].kind === 'land' && u.t !== 'C');
          const nDr = T[k].magic ? G.units.filter(u => u.o === o && T[u.t].riders).length : 0;   // Medioevo: un Mago in più per il Drago
          if (mineU.filter(u => T[u.t].heal).length + (q.res[k] || 0) >= Math.max(1, Math.ceil(mineU.filter(u => !T[u.t].heal).length / 5)) + nDr) break;
        }
        const ok = DM.COST[k] && (T[k] && T[k].base ? DM.COST[k].some(c => DM.canPay(DM.payInvs(G, s), c)) : DM.COST[k].some(c => DM.purse(G, s).mon - c.m >= (k === 'min' || k === 'acc' ? 0 : L.keep) && DM.canPay([DM.purse(G, s)], c)));
        if (!ok) continue;
        // le truppe: più volte nello stesso turno, finché ci sono soldi e materiali
        for (let k2 = 0; k2 < (T[k] ? (k === 'S' && L.armies ? 10 : k === 'B' || T[k].heal ? 1 : k === 'U' ? L.subs - G.units.filter(u => u.o === o && u.t === 'U').length : 3) : k === 'muro' ? L.walls : 1) && n < L.buys + (k === 'S' && L.armies ? 8 : 0); k2++) {
          if (!(T[k] && T[k].base) && !DM.COST[k].some(c => DM.purse(G, s).mon - c.m >= (T[k] ? L.keep : 0) && DM.canPay([DM.purse(G, s)], c))) break;
          if ((r = attempt(G, () => DM.buy(G, s, k)))) { n++; if (bought) bought.push([k, s]); else yield say(r, 'act', [s.x, s.y]); } else break;
        }
      }
      if (bought && bought.length) {   // Regni: tutta la spesa del turno in un messaggio solo (i turni sono più corti)
        const count = {};
        bought.forEach(b => { count[b[0]] = (count[b[0]] || 0) + 1; });
        yield say({ msg: G.names[o] + ' compra: ' + Object.keys(count).map(k => DM.nameOf(k) + (count[k] > 1 ? ' ×' + count[k] : '')).join(', ') + '.' }, 'act', [bought[0][1].x, bought[0][1].y]);
      }
    }

    // 3) costruzioni dalla riserva: miniere, Accampamenti e Città sul bordo del territorio, un Porto se servono navi
    const own = () => G.units.filter(u => u.o === o && !u.carried);
    const homeSpots = (r0, r1) => {
      const c = cap(), bases = (c ? [c] : []).concat(own().slice(0, 12), G.sites.filter(s => mine(s) && s.k !== 'cap'));
      const out = [];
      bases.forEach(b => ring(b.x, b.y, r0, r1, .6).forEach(p => out.push(p)));
      return out;
    };
    // quanto vale un minerale per questo bot: se è nella lista della spesa vale di più (soprattutto se ne manca)
    const stock = m => G.sites.filter(mine).reduce((t, s) => t + (s.inv.mat[m] || 0), 0);
    const c0 = cap();
    // un materiale della lista che manca (o che nessuna miniera produce ancora) vale più di qualsiasi minerale prezioso
    const made = m => G.sites.some(z => mine(z) && z.k === 'min' && z.mt === m);
    // con tanti soldi contano i materiali delle truppe: si vuole qualche miniera di ognuno (più di rame e piombo, che servono ai Soldati)
    const rich = DM.moneyOf(G, o) > 500000, nMade = m => G.sites.filter(z => mine(z) && z.k === 'min' && z.mt === m).length;
    const worth = m => value(m) * DM.QTY[m] * (rich && !need[m] ? .2 : 1) +
      (need[m] ? (!made(m) ? 300000 : nMade(m) < (L.wave < 10 && (m === 'rame' || m === 'piombo') ? 5 : 2) ? 200000 : stock(m) < need[m] * 20 ? 120000 : 20000) : 0) +
      (roadsOn && ROAD_KEEP[m] && !need[m] && !made(m) ? 150000 : 0) +
      (wantSilver && m === 'argento' ? 500000 : 0);   // per le strade serve anche l'oro: almeno una miniera
    for (let i = 0; i < 3 && q.res.min > 0 && !GR; i++) {
      // vicino ai propri negozi (Capitale, Città, Accampamenti): così i Carri fanno viaggi corti
      // meglio a 1–2 cm dalla Capitale: un Carro fermo in mezzo carica e scarica senza muoversi
      const free = ([x, y]) => !DM.mineError(G, x, y) && !G.sites.some(s => Math.hypot(s.x - x, s.y - y) < 1);
      const close = c0 ? ring(c0.x, c0.y, 1.2, 1.9, .35).filter(free) : [];
      const near = G.sites.filter(z => mine(z) && SHOPS.includes(z.k)).flatMap(b => ring(b.x, b.y, 1, 3.5, .5));
      const ok = close.length ? close : near.concat(homeSpots(1, 2)).filter(free);
      if (!ok.length) break;
      // il posto migliore: il bioma che in media dà i minerali più utili (i Maghi poi scelgono il dado)
      // (un po' meno se è lontana dalla Capitale: il Carro deve fare più strada)
      const score = ([x, y]) => { const tab = DM.MINE_TABLE[DM.bAt(G, x, y)].split(' '); return (q.dice > 0 ? Math.max(...tab.map(worth)) : tab.reduce((t, m) => t + worth(m), 0) / 6) * (1 + rnd() * .2) / (1 + (c0 ? Math.hypot(x - c0.x, y - c0.y) : 0) * .04); };
      const [x, y] = ok.slice(0, 120).map(p => [p, score(p)]).sort((a, b) => b[1] - a[1])[0][0];
      let die;
      if (q.dice > 0) { const tab = DM.MINE_TABLE[DM.bAt(G, x, y)].split(' '); die = 1 + tab.map((m, j) => [worth(m), j]).sort((a, b) => b[0] - a[0])[0][1]; }
      const res = DM.buildMine(G, x, y, die);
      if (res.err) break;
      yield { kind: 'mine', msg: G.names[o] + ' costruisce una Miniera: dado ' + res.die + ', ' + res.mat + '.', at: [x, y], x: { die: res.die } };
    }
    // missione: se in riserva c'è ancora una miniera ma vicino alle truppe non c'è posto, il posto migliore del territorio
    // (a meno di 12 cm dalla Capitale) dove manca solo una truppa: ci si manderà un soldato
    let mission = null;
    if (GR) mission = GR.mission();   // un soldato va dove si può fondare una Città, o dove c'è il minerale che manca
    else if (q.res.min > 0 && c0) {
      let best = -1;
      for (let y = Math.max(1, c0.y - 12); y < Math.min(DM.H - 1, c0.y + 12); y += 1) for (let x = Math.max(1, c0.x - 12); x < Math.min(DM.W - 1, c0.x + 12); x += 1) {
        const px = x + rnd() * .6, py = y + rnd() * .6, e = DM.mineError(G, px, py);
        if (e && !/truppa/.test(e)) continue;
        const tab = DM.MINE_TABLE[DM.bAt(G, px, py)].split(' ');
        const sc = tab.reduce((t, m) => t + worth(m), 0) / 6 / (1 + Math.hypot(px - c0.x, py - c0.y) * .08);
        if (sc > best) { best = sc; mission = [px, py]; }
      }
    }
    for (const k of GR ? ['acc'] : ['citta', 'acc']) for (let i = 0; i < 3 && q.res[k] > 0; i++) {
      const c = cap();
      const ok = homeSpots(.6, 1.9).filter(([x, y]) => !DM.NO_BUILD.includes(DM.bAt(G, x, y) || 'S') && DM.terrAt(G, x, y) === o &&
        !(k === 'citta' && DM.NO_CITY.includes(DM.bAt(G, x, y))) && !G.sites.some(s => Math.hypot(s.x - x, s.y - y) < (SHOPS.includes(s.k) ? 2 : 1)) && DM.troopNear(G, o, x, y, 2));
      if (!ok.length) break;
      // sul confine: dove intorno ci sono più terre di nessuno (e lontano dalla Capitale), il regno si allarga
      const free = ([x, y]) => ring(x, y, 2, 4, 1, 12).filter(([a, b]) => land(G, a, b) && DM.terrAt(G, a, b) === -1).length;
      ok.splice(80);
      ok.sort((a, b) => (free(b) - free(a)) * 3 + (c ? Math.hypot(b[0] - c.x, b[1] - c.y) - Math.hypot(a[0] - c.x, a[1] - c.y) : 0));
      const [x, y] = ok[0];
      if ((r = attempt(G, () => DM.buildSite(G, k, x, y)))) yield say(r, 'act', [x, y]); else break;
    }
    // Medioevo: la Tana del Drago (lì si compra il Drago) in Montagna, Alta montagna o Vulcanico, vicino alle truppe e non lontana
    // dalla Capitale. Si compra solo se c'è già il posto, e solo con le strade: i soldi e i materiali del Drago ci arrivano così
    if (DM.COST.grotta && roadsOn && myCap && L.wants.includes('E') && !(DM.banned && DM.banned(G, 'E')) && !DM.lairOf(G, o) &&
      !G.units.some(u => u.o === o && T[u.t].lair) && DM.moneyOf(G, o) > 250000 && (stock('ossidiana') >= 50 || made('ossidiana'))) {   // senza ossidiana il Drago non si compra
      const ok = [];
      for (let y = myCap.y - L.roadLen; y <= myCap.y + L.roadLen; y += .5) for (let x = myCap.x - L.roadLen; x <= myCap.x + L.roadLen; x += .5) {
        if (Math.hypot(x - myCap.x, y - myCap.y) > L.roadLen || !DM.SITE_BIOMES.grotta.includes(DM.bAt(G, x, y) || 'S') || DM.terrAt(G, x, y) !== o) continue;
        if (!G.sites.some(s => Math.hypot(s.x - x, s.y - y) < 1) && DM.troopNear(G, o, x, y, 2)) ok.push([x, y]);
      }
      if (ok.length) {
        ok.sort((a, b) => Math.hypot(a[0] - myCap.x, a[1] - myCap.y) - Math.hypot(b[0] - myCap.x, b[1] - myCap.y));
        if (!(q.res.grotta > 0) && (r = attempt(G, () => DM.buy(G, myCap, 'grotta')))) yield say(r, 'act', [myCap.x, myCap.y]);
        if (q.res.grotta > 0) for (const [x, y] of ok.slice(0, 10)) if ((r = attempt(G, () => DM.buildSite(G, 'grotta', x, y)))) { yield say({ msg: G.names[o] + ': ' + r.msg }, 'act', [x, y]); break; }
      }
    }
    if (q.res.porto > 0 && (q.res.N > 0 || q.res.X > 0) && !G.sites.some(s => mine(s) && s.k === 'porto')) {
      const ok = homeSpots(.4, 1.6).filter(([x, y]) => G.map.g7 ? DM.openSea(G, x, y) : DM.bAt(G, x, y) === 'S' || DM.bAt(G, x, y) === 'F');
      for (const [x, y] of ok.slice(0, 40)) if ((r = attempt(G, () => DM.buildSite(G, 'porto', x, y)))) { yield say(r, 'act', [x, y]); break; }
    }

    // 3b) cantiere navale (nemici solo oltre il mare): un Porto vicino alla Capitale; un Carro fermo tra i due
    //     porta lì soldi e materiali, e nel Porto si comprano le Navi (le Navi nascono solo nei Porti)
    let yard = null;
    // epoche antiche: qualche nave da guerra anche senza nemici oltre il mare (dal giro 8; una in più ogni 20 giri)
    const navy = G.units.filter(u => u.o === o && T[u.t].kind === 'sea' && T[u.t].dmg > 0).length + (q.res.N || 0) + (q.res.V || 0);
    const wantNavy = !!(DM.isOld && DM.isOld()) && G.round >= 8 && navy < 2 + Math.floor(G.round / 20);
    const fleet = NV ? NV.wish() : [];   // 👑 Regni: le navi nuove che mancano ancora
    if ((overseas || wantNavy || fleet.length) && (L.armies || fleet.length) && myCap) {
      const near = s => mine(s) && s.k === 'porto' && dist(s, myCap) <= 1.9;
      yard = G.sites.find(near) || null;
      if (!yard && q.res.porto > 0) {
        const g7 = G.map.g7, seaIn = !g7 || ring(myCap.x, myCap.y, .1, .2, .1, 12).some(([x, y]) => DM.openSea(G, x, y));   // mappa nuova: solo nel mare vero
        if (seaIn && (r = attempt(G, () => DM.buildInside(G, myCap, 'porto')))) yield say(r, 'act', [myCap.x, myCap.y]);
        else for (const [x, y] of ring(myCap.x, myCap.y, .3, 1.8, .3).filter(([x, y]) => g7 ? DM.openSea(G, x, y) : DM.WATER.includes(DM.bAt(G, x, y) || 'x'))) {
          if ((r = attempt(G, () => DM.buildSite(G, 'porto', x, y)))) { yield say(r, 'act', [x, y]); break; }
        }
        yard = G.sites.find(near) || null;
      }
      const cart = yard && own().find(c => c.t === 'C' && dist(c, myCap) <= 1 && dist(c, yard) <= 1);
      const byRoad = yard && netOf(myCap).includes(yard) && !DM.roadBlocked(G, myCap) && !DM.roadBlocked(G, yard);
      if (cart || byRoad) {
        // quante Navi si possono pagare con quello che c'è in Capitale (al massimo 5 per turno)
        const I = myCap.inv, oil = (I.mat.petrolio || 0) >= 500 && !((I.mat.carbone || 0) >= 5);
        const perOf = k => Object.assign({ mon: DM.COST[k][0].m }, DM.COST[k][0].r);
        const can = per => Math.min(...Object.keys(per).map(k => Math.floor((k === 'mon' ? I.mon - L.keep : (I.mat[k] || 0)) / per[k])));
        // nelle epoche antiche: il Vascello se si può pagare, se no la nave da guerra semplice (Trireme, Drakkar, Fregata)
        const nk = fleet.find(k => can(perOf(k)) > 0);
        const ship = nk || (DM.isOld && DM.isOld() ? (DM.COST.V && can(perOf('V')) > 0 ? 'V' : 'N') : 'N');
        const per = nk || (DM.isOld && DM.isOld()) ? perOf(ship) : oil ? { mon: 15000, petrolio: 500, rame: 3, piombo: 2 } : { mon: 15000, carbone: 5, rame: 3, piombo: 2 };
        const n = nk ? 1 : fleet.length && !overseas ? 0 : Math.min(NV ? 8 - G.units.filter(u => u.o === o && u.t === 'N').length : overseas ? 5 : 1, 5, can(per));   // (in Regni al massimo 8 Navi: il resto dei soldi va alla terra)
        if (n > 0) {
          if (byRoad) {   // con la strada: istantaneamente, senza Carro
            const items = {};
            Object.keys(per).forEach(k => { items[k] = per[k] * n; });
            if ((r = roadMove(myCap, yard, items))) yield say(r, 'act', [yard.x, yard.y]);
          } else {
            if (cart.cg && DM.cargoPts(cart.cg) > 0) attempt(G, () => DM.unloadCargo(G, cart, myCap));
            Object.keys(per).forEach(k => attempt(G, () => DM.loadCargo(G, cart, myCap, k, per[k] * n)));
            attempt(G, () => DM.unloadCargo(G, cart, yard));
          }
          for (let i = 0; i < n; i++) if ((r = attempt(G, () => DM.buy(G, yard, ship)))) yield say(r, 'act', [yard.x, yard.y]); else break;
        }
      }
    }

    // 3c) una strada nuova per turno (se avanzano soldi, ferro e oro): dalla rete della Capitale all'edificio più utile
    //     e più economico da collegare (prima le miniere, poi Porti, Città e Accampamenti). Niente ponti.
    if (roadsOn && !GR && myCap && G.roads.filter(z => z.o === o).length < L.roads) {
      const net = [myCap].concat(netOf(myCap)).filter(z => !z.par);
      const val = { min: 3, grotta: 2.5, porto: 2, citta: 1.6, acc: 1.3, col: 1, aer: 1 };
      let best = null;
      for (const z of G.sites.filter(z => mine(z) && !z.par && val[z.k] && !net.includes(z))) for (const a of net) {
        if (dist(a, z) > L.roadLen) continue;
        const b = { id: z.id, x: z.x, y: z.y, site: z }, pl = DM.roadPlan(G, { id: a.id, x: a.x, y: a.y, site: a }, b);
        if (pl.err) continue;
        const sc = val[z.k] / pl.pieces / (pl.hard ? 2 : 1) + rnd() * .01;
        if (!best || sc > best.sc) best = { sc, a, b, cost: pl.cost };
      }
      // si paga con quello che c'è nei due edifici; restano almeno i soldi da tenere da parte
      if (best && best.a.inv.mon + best.b.site.inv.mon - best.cost.m >= L.keep && DM.canPay([best.a.inv, best.b.site.inv], best.cost) &&
        (r = attempt(G, () => DM.buildRoad(G, best.a, best.b)))) yield say({ msg: G.names[o] + ': ' + r.msg.charAt(0).toLowerCase() + r.msg.slice(1).replace(/\.$/, '') + ' da ' + DM.nameOf(best.a.k) + ' a ' + DM.nameOf(best.b.site.k) + '.' }, 'act', [best.b.x, best.b.y]);
    }

    // 3d) Medioevo: il Drago si compra nella Tana; soldi, oro e ossidiana ci arrivano lungo la strada dalla Capitale
    const lair = DM.lairOf ? DM.lairOf(G, o) : null;
    if (lair && DM.COST.E && L.wants.includes('E') && !DM.maxError(G, 'E') && !(DM.banned && DM.banned(G, 'E'))) {
      const c = DM.COST.E[0];
      if (!DM.canPay([lair.inv], c) && myCap && netOf(myCap).includes(lair) && !DM.roadBlocked(G, lair) && !DM.roadBlocked(G, myCap)) {
        const items = { mon: c.m - lair.inv.mon };
        Object.keys(c.r).forEach(m => { items[m] = c.r[m] - (lair.inv.mat[m] || 0); });
        const can = myCap.inv.mon - Math.max(0, items.mon) >= L.keep && Object.keys(c.r).every(m => (myCap.inv.mat[m] || 0) >= items[m]);
        if (can && (r = roadMove(myCap, lair, items))) yield say(r, 'act', [lair.x, lair.y]);
      }
      if ((r = attempt(G, () => DM.buy(G, lair, 'E')))) yield say(r, 'act', [lair.x, lair.y]);
    }

    // 4) schierare le truppe della riserva vicino alle basi (dal lato libero), le navi nei Porti
    for (const t of ['H', 'T', 'Y', 'm', 'W', 'P', 'Q', 'K', 'L', 'E', 'J', 'b', 'M', 'F', 'R', 'I', 'S', 'D', 'B', 'C', 'N', 'V', 'X']) {
      for (let i = 0; i < 20 && q.res[t] > 0; i++) {
        let done = false;
        if (T[t].base) {   // Regni: Caccia e Bombardiere nascono dentro l'Aeroporto
          for (const s of G.sites.filter(s => mine(s) && s.k === 'aer')) if ((r = attempt(G, () => DM.deploy(G, t, s.x, s.y)))) { yield say(r, 'act', [s.x, s.y]); done = true; break; }
        } else if (T[t].kind === 'sea') {
          for (const s of G.sites.filter(s => mine(s) && s.k === 'porto')) if ((r = attempt(G, () => DM.deploy(G, t, s.x, s.y)))) { yield say(r, 'act', [s.x, s.y]); done = true; break; }
        } else {
          const bases = G.sites.filter(s => mine(s) && ['cap', 'citta', 'acc'].includes(s.k));
          // i bot che fanno eserciti schierano tutto nello stesso punto (verso il fronte): così nasce un esercito grande
          const stack = front && L.armies && t !== 'C';
          const spots = bases.flatMap(b => ring(b.x, b.y, .5, DM.SPAWN_R[b.k] - .15, .4)).filter(([x, y]) => land(G, x, y) && !'ZI'.includes(DM.bAt(G, x, y)) && (stack || !G.units.some(u => Math.hypot(u.x - x, u.y - y) < .7)));
          // con un fronte (bot che fanno eserciti): verso il nemico, tutte vicine; altrimenti verso le terre di nessuno
          if (front && L.armies && t !== 'C') spots.sort((a, b) => Math.hypot(a[0] - front.x, a[1] - front.y) - Math.hypot(b[0] - front.x, b[1] - front.y));
          else spots.sort((a, b) => (DM.terrAt(G, b[0], b[1]) === -1 ? 1 : 0) - (DM.terrAt(G, a[0], a[1]) === -1 ? 1 : 0));
          for (const [x, y] of spots.slice(0, 12)) if ((r = attempt(G, () => DM.deploy(G, t, x, y)))) { yield say(r, 'act', [x, y]); done = true; break; }
        }
        if (!done) break;
      }
    }

    // 5) Carri: caricano soldi e materiali dalle miniere e li portano alla Capitale
    const carts = () => own().filter(u => DM.CARGO_CAP[u.t] && u.t === 'C');
    const goods = s => s.inv.mon + DM.MATERIALS.reduce((t, m) => t + (s.inv.mat[m] || 0) * value(m), 0);
    for (const c of carts()) {
      const here = G.sites.filter(s => mine(s) && dist(s, c) <= 1);
      const home = here.find(s => s.k === 'cap') || (!cap() ? here.find(s => SHOPS.includes(s.k)) : null);   // si scarica tutto in Capitale
      for (const s of here.filter(s => !SHOPS.includes(s.k) && goods(s) > 0)) {
        // prima i materiali della lista della spesa, poi i soldi, poi il resto (il più prezioso)
        for (const m of GR ? GR.loadOrder(need) : DM.MATERIALS.filter(m => need[m]).concat(['mon'], DM.MATERIALS.filter(m => !need[m]).sort((a, b) => value(b) - value(a)))) {
          if ((m === 'mon' ? s.inv.mon : (s.inv.mat[m] || 0)) <= 0) continue;
          if ((r = attempt(G, () => DM.loadCargo(G, c, s, m, 0)))) yield say(r, 'act', [s.x, s.y]);
        }
      }
      if (home && c.cg && DM.cargoPts(c.cg) > 0 && (r = attempt(G, () => DM.unloadCargo(G, c, home)))) yield say(r, 'act', [home.x, home.y]);
    }

    // 6) eserciti: truppe di terra vicine, ancora ferme, si uniscono
    if (NV) yield* NV.fleets();
    const guard = GR ? GR.guards() : null, scouts = GR && !front ? GR.explorers() : null;   // 👑 Regni: chi resta a guardia; in pace chi esplora
    if (L.armies) {
      // i Maghi (chi cura) non fanno eserciti a casa: entrano negli eserciti che combattono (1 ogni 5 truppe), qui sotto
      const free = own().filter(u => !u.g && !u.m && !u.sg && !(guard && guard.has(u.id)) && !(scouts && scouts.has(u.id)) && !DM.frozen(G, u) && !T[u.t].heal && ((T[u.t].kind === 'land' && u.t !== 'C') || (u.t === 'E' && !T[u.t].riders) || u.t === 'N' || u.t === 'V'));   // il Drago del Medioevo va da solo, con i Maghi in groppa
      const used = new Set();
      // epoche antiche: le macchine d'assedio (Catapulta, Trabucco, Ariete, Cannone) sono lente: fanno un esercito a parte,
      // così gli eserciti veloci arrivano davvero alle città nemiche
      const slow = v => !!(DM.isOld && DM.isOld() && T[v.t].land && T[v.t].land.P < 1);
      // prima i Carrarmati e gli Elicotteri (così ogni esercito ha un po' di forza), poi i Soldati
      free.sort((a, b) => (b.t !== 'S') - (a.t !== 'S'));
      for (const u of free) {
        if (used.has(u)) continue;
        const grp = [u];
        for (const v of free) if (v !== u && !used.has(v) && dist(u, v) <= 1 && slow(v) === slow(u) && !DM.pickError(G, grp, v)) grp.push(v);
        // si aspetta di essere in tanti (un'ondata), tranne le Navi (bastano 2) e più avanti nella partita
        const want = u.t === 'N' || u.t === 'V' ? 2 : Math.min(L.wave, 3 + Math.floor(G.round / 4));
        if (grp.length >= want && !DM.pickError(G, [], u)) {
          grp.forEach(v => used.add(v));
          if ((r = attempt(G, () => { const f = DM.formArmy(G, grp); return f.err ? '' : f.msg; }))) yield say(r, 'army', [u.x, u.y]);
        }
      }
      // epoche antiche: chi è rimasto da solo entra in un esercito vicino ancora fermo (della sua stessa velocità), fino a 40 truppe
      if (DM.isOld && DM.isOld()) for (const u of free.filter(v => !used.has(v) && !v.g && T[v.t].kind === 'land')) {
        const v = own().filter(w => w.g && !w.m && T[w.t].kind === 'land' && slow(w) === slow(u) && dist(w, u) <= 1).sort((a, b) => dist(a, u) - dist(b, u))[0];
        const A = v && DM.armyOf(G, v);
        if (!A || A.length >= 40 || A.some(w => w.m) || DM.pickError(G, A, u)) continue;
        if ((r = attempt(G, () => { const f = DM.formArmy(G, A.concat(u)); return f.err ? '' : G.names[o] + ': ' + DM.trName(u.t, o) + ' entra nell’esercito ' + A[0].an + ' (' + (A.length + 1) + ' truppe).'; }))) yield say(r, 'army', [v.x, v.y]);
      }
    }

    // 6a) Medioevo: un Mago sale in groppa al Drago (il Mago libero più vicino al Drago è suo: non entra negli eserciti)
    yield* mount();
    // 6a) chi cura (Medioevo: il Mago) entra in un esercito vicino (entro 1 cm, ancora fermo) che ha pochi curatori
    if (L.armies) yield* joinHealers();

    // 6b) le novità: Congelamento, mura (e muri migliorati), pozioni
    if (L.freeze) yield* freezes();
    if (L.walls) yield* walls();
    if (L.potions) yield* potions();
    if (L.mines) yield* mines();

    // 7) cure (Medioevo: il Mago), arrembaggi (Polvere da sparo: la Fregata), spari e bombe (prima di muoversi, con chi è già in portata)
    if (G.bat && G.bat.siege && DM.siegeBotActs) for (const z of DM.siegeBotActs(G, o)) yield say({ msg: z.msg }, 'act', [z.x, z.y]);   // 🧪 Assedio: torri, scale, torre d'assedio
    if (AS) yield* AS.run();   // 👑 Regni: entra nei suoi assedi e combatte nello zoom
    yield* heals();
    yield* boards();
    if (NV) yield* NV.launch();   // 🛫 gli aerei della Portaerei decollano
    yield* shootAll();
    if (L.bombs) yield* bombs();

    // 8) movimenti: difesa della Capitale, attacco ai nemici vicini, poi conquista di terre libere
    const limit = Math.max(1, Math.round(DM.moveLimit(G.round) * L.moves));
    const movers = () => {
      const seen = new Set(), out = [];
      own().forEach(u => { const key = u.g ? 'g' + u.g : 'u' + u.id; if (!seen.has(key) && !u.m && !u.sg) { seen.add(key); out.push(u); } });
      return out;
    };
    // 🧪 Assedi storici: dove distruggere la città non fa vincere, la città non è un bersaglio
    function razeOk(s) { return !(G.bat && G.bat.siege && G.bat.siege.noRaze && s.id === G.bat.siege.city); }
    const sightSet = () => G.bat && !G.bat.dep && G.phase === 'play' && DM.battleSees ? DM.battleSees(G, o) : null;   // 🧪 Battaglia: chi si vede, calcolato una volta sola
    const enemies = () => (s => G.units.filter(u => foe(u) && !u.carried && (s && T[u.t].kind !== 'sea' ? s.has(u.id) : visible(u))))(sightSet()).concat(G.sites.filter(s => foe(s) && !s.par && razeOk(s)));
    // 🧪 Battaglia: dove andare se non si vede nessuno (la zona di partenza dei nemici, all'altezza di chi si muove)
    const SG = G.bat && G.bat.siege;   // 🧪 l'Assedio (js/siege.js)
    const battleGoals = () => SG ? [{ x: SG.cx, y: SG.cy }] : G.players.map((q2, o2) => o2).filter(o2 => o2 !== o && !G.players[o2].out && !(DM.allied && DM.allied(G, o, o2)))
      .map(o2 => DM.battleZone(G, o2)).map(r2 => ({ x: (r2.x0 + r2.x1) / 2, y: (r2.y0 + r2.y1) / 2 }));
    // 🧪 Battaglia: il campo è fermo? Dopo il primo sangue, 4 giri senza che nessuno perda vita (gli ultimi rimasti non si trovavano più e si arrivava al tempo scaduto)
    let stall = false;
    if (G.bat && !SG && !G.bat.hist && !G.bat.dep) {
      const hp = G.units.reduce((t, v) => t + Math.max(0, v.hp), 0), K = G.bat.calm || (G.bat.calm = { hp0: hp, hp, r: G.round });
      if (hp < K.hp) { K.hp = hp; K.r = G.round; }
      stall = K.hp < K.hp0 && G.round - K.r >= 4;
    }
    // chi non vede nessuno va verso la zona (quadretti da 3 cm) che non si guarda da più tempo, ognuno la sua
    const claims = new Map();
    function hunt(u) {
      if (claims.has(u.id)) return claims.get(u.id);
      const H = G.bat.hunt || (G.bat.hunt = {}), seen = H[o] || (H[o] = {}), F = DM.battleFog(G, o), C = [];
      for (let j = 0; j < Math.floor(DM.H / 3); j++) for (let i = 0; i < Math.floor(DM.W / 3); i++) {
        const x = i * 3 + 1.5, y = j * 3 + 1.5, k = i + ',' + j;
        if (F.vis[Math.floor(y / F.C) * F.W + Math.floor(x / F.C)] && !claims.size) seen[k] = G.round;
        if (seen[k] !== G.round && land(G, x, y) && ![...claims.values()].some(p => p && p.k === k)) C.push({ x, y, k, r: seen[k] || 0 });
      }
      const mid = { x: DM.W / 2, y: DM.H / 2 }, way = q => dist(q, u) + dist(q, mid);   // le più vicine, ma verso il centro: così ci si viene incontro
      const W = T[u.t].kind === 'land' ? field(G, u.t, o, u.x, u.y) : null, ok = W && wide(W);   // solo dove si arriva (se la sua casella è chiusa, si prova lo stesso)
      const p = C.filter(q => !ok || W.dist[W.cellOf(q.x, q.y)] < Infinity).sort((a, b) => a.r - b.r || way(a) - way(b))[0] || null;
      claims.set(u.id, p);
      return p;
    }
    const skip = new Set(guard || []);   // chi non è riuscito a muoversi: non si riprova in questo turno (e chi è di guardia)
    // Polvere da sparo: per ogni forziere che si vede, chi ci va (la truppa di terra o l'esercito di terra più vicino, ancora fermo)
    // il Mago da solo: l'esercito più vicino (entro 10 cm) che ha bisogno di un curatore; se è già lì, resta (entra al prossimo turno)
    const healTarget = u => {
      const seenG = new Set(), arm = [];
      own().forEach(v => { if (v.g && !seenG.has(v.g)) { seenG.add(v.g); const A = DM.armyOf(G, v); if (needsHealer(A)) arm.push(v); } });
      const v = arm.filter(v => dist(v, u) < 10).sort((a, b) => dist(a, u) - dist(b, u))[0];
      return v && dist(v, u) > .6 ? v : null;
    };
    const goldFor = u => {
      if (!DM.treasuresSeenBy) return null;
      const ok = v => { const B = DM.armyOf(G, v); return !v.m && !v.carried && !skip.has(v.id) && v.t !== 'C' && B.every(w => T[w.t].kind === 'land' && w.t !== 'C'); };
      if (!ok(u)) return null;
      return DM.treasuresSeenBy(G, o).find(t => {
        const lim = v => (v.g ? 15 : 25);
        const best = own().filter(v => ok(v) && dist(t, v) < lim(v)).sort((a, b) => dist(t, a) - dist(t, b))[0];
        return best && DM.armyOf(G, best).includes(u);
      }) || null;
    };
    let aid = null;
    let marches = 0, cartMoves = 0;   // mosse degli eserciti all'attacco e dei Carri: metà per uno, se ci sono tutti e due
    for (let step = 0, tries = 0; step < limit && G.moved < DM.moveLimit(G.round) && tries < (G.bat ? limit * 3 + 12 : 12); tries++) {   // in Battaglia fino a 40 mosse
      const c = cap(), E = enemies();
      aid = GR && DM.botAidFoes ? DM.botAidFoes(G, o, E) : null;
      let best = null, front = null;
      const armiesWait = movers().some(v => v.g && !skip.has(v.id) && DM.armyOf(G, v).some(w => T[w.t].kind !== 'air'));
      for (const u of movers().filter(u => !skip.has(u.id))) {
        if (u.t === 'C' && !u.g && armiesWait && cartMoves >= Math.ceil(limit / 2)) continue;
        if (T[u.t].riders && !DM.aboard(G, u).length && !G.bat) continue;   // Medioevo: il Drago senza Mago aspetta il suo Mago (in Battaglia va da solo)
        const A = DM.armyOf(G, u), kind = T[u.t].kind, st = DM.stat(G, u), strong = A.reduce((t, v) => t + v.hp, 0);
        let goal = null, score = 0, isMarch = false;
        // 🧪 Battaglie storiche: gli ordini della battaglia (gli Immortali per il sentiero, i Greci al loro posto)
        const hg = G.bat && G.bat.hist && kind === 'land' && (st[0] > 0 || T[u.t].petard) && !T[u.t].heal && DM.histBotGoal ? DM.histBotGoal(G, u, E) : null;
        const sgx = SG && DM.siegeBotGoal ? DM.siegeBotGoal(G, u) : null;   // 🧪 Assedio: le torri, le scale, la torre d'assedio
        // Polvere da sparo: i tesori. Un forziere che si vede (la Mongolfiera l'ha trovato): ci va la truppa di terra libera più vicina
        const gold = goldFor(u);
        const onlyCarts = !own().some(v => T[v.t].kind === 'land' && v.t !== 'C');
        const nv = NV ? NV.goal(u, A) : null, as = AS && !nv ? AS.goal(u, A) : null;
        const lone = T[u.t].heal && A.length === 1 && healTarget(u), toDragon = A.length === 1 ? riderOf.get(u) : null;
        if (nv) {
          if (!nv.stay) { goal = nv.goal; score = nv.score; }   // 👑 Regni: le navi nuove e gli aerei della Portaerei
        } else if (as && dist(u, as.at) > as.keep) {   // 👑 Regni: in aiuto a una città assediata, o a casa dopo la ritirata
          const F = field(G, 'S', o, u.x, u.y), [c1, d1] = F.near(as.at.x, as.at.y, 1);
          goal = c1 >= 0 && d1 < Infinity && c1 !== F.cellOf(u.x, u.y) ? F.step(c1, 2.5) : toward(u, as.at, as.keep); score = as.score;
        } else if (toDragon && dist(u, toDragon) > .8) {
          goal = [toDragon.x, toDragon.y]; score = 34;   // il Mago del Drago va dal suo Drago (nella Tana lo sveglia)
        } else if (lone) {
          goal = [lone.x, lone.y]; score = 29;   // il Mago raggiunge l'esercito (il prossimo turno ci entra)
        } else if (gold) {
          // lungo il percorso più veloce (gira intorno a paludi e montagne), con il passo della truppa più lenta
          const slow = A.slice().sort((a, b) => T[a.t].land.P - T[b.t].land.P)[0], F = field(G, slow.t, o, u.x, u.y), [c, d] = F.near(gold.x, gold.y, .4);
          if (c >= 0 && d < Infinity) { goal = dist(u, gold) < 1.5 || c === F.cellOf(u.x, u.y) ? [gold.x, gold.y] : F.step(c, 2.5); score = 31; }   // un forziere vale più di quasi tutto
        } else if (G.bat && T[u.t].spotter) {
          // Battaglia e Assedio: la Mongolfiera va dove aiuta di più chi tira da lontano (i Cannoni valgono 5), un po' indietro rispetto al nemico
          const P = own().filter(v => !T[v.t].melee && T[v.t].kind === 'land' && DM.stat(G, v)[1] >= 1.5), W = T[u.t].spotter - .3;
          const val = p => P.reduce((t, v) => t + (dist(v, p) <= W ? (T[v.t].siege ? 5 : 1) : 0), 0);
          const e = E.slice().sort((a, b) => dist(a, u) - dist(b, u))[0], here = val(u);
          const best = P.map(v => { const d = e ? dist(v, e) || 1 : 1, p = e ? { x: v.x + (v.x - e.x) / d * .8, y: v.y + (v.y - e.y) / d * .8 } : { x: v.x, y: v.y + .8 }; return { p, w: val(p) - dist(p, u) * .3 }; }).sort((a, b) => b.w - a.w)[0];
          if (best && best.w > here) { goal = [best.p.x, best.p.y]; score = 14; }
        } else if (T[u.t].spotter && A.length === 1) {
          // la Mongolfiera: prima va a guardare nei cerchi dei tesori non ancora trovati, poi accompagna l'esercito più grande
          const t = (G.treasures || []).filter(z => !z.seen.includes(o)).sort((a, b) => Math.hypot(a.cx - u.x, a.cy - u.y) - Math.hypot(b.cx - u.x, b.cy - u.y))[0];
          const big = own().filter(v => v.g).sort((a, b) => DM.armyOf(G, b).length - DM.armyOf(G, a).length)[0];
          if (t) { goal = [t.cx, t.cy]; score = 24; }
          else if (big && dist(big, u) > 1) { goal = [big.x, big.y]; score = 15; }
        } else if (u.t === 'C' && A.length === 1 && onlyCarts && mission && !mission.taken && !(GR && GR.fetch(need)) && Math.hypot(u.x - mission[0], u.y - mission[1]) > 1.2 && !(u.cg && DM.cargoPts(u.cg) > 0)) {
          goal = mission; score = 25;   // senza soldati, è il Carro ad aprire la strada alle miniere
        } else if (u.t === 'C' && A.length === 1 && yard && c && !(GR && carts().length < 2) && !own().some(v => v !== u && v.t === 'C' && dist(v, c) <= 1 && dist(v, yard) <= 1) &&
          !(dist(u, c) <= 1 && dist(u, yard) <= 1) && !(u.cg && DM.cargoPts(u.cg) > 0)) {
          // il Carro del cantiere: un punto entro 1 cm dalla Capitale e dal Porto
          const m0 = [(yard.x + c.x) / 2, (yard.y + c.y) / 2];
          const mid = [m0].concat(ring(m0[0], m0[1], .2, .6, .2, 10)).find(([x, y]) => DM.canStand(G, 'C', x, y, o) && Math.hypot(x - yard.x, y - yard.y) <= .95 && Math.hypot(x - c.x, y - c.y) <= .95);
          if (mid) { goal = mid; score = 33; }
        } else if (u.t === 'C' && A.length === 1) {   // Carro: verso casa se carico, altrimenti verso la miniera più ricca
          if (u.cg && DM.cargoPts(u.cg) > 0) {   // carico: al negozio più vicino (meglio la Capitale, se non è molto più lontana)
            // tutto in un posto solo (per comprare servono soldi e materiali insieme): la Capitale, se non è troppo lontana
            const sh = c || G.sites.filter(z => mine(z) && SHOPS.includes(z.k)).sort((a, b) => dist(a, u) - dist(b, u))[0];
            if (sh) { goal = [sh.x, sh.y]; score = 32; }   // l'economia prima di tutto: senza materiali in Capitale non si compra niente
          } else {
            // ricchi: i materiali delle truppe valgono molto più dei soldi
            const rich2 = DM.moneyOf(G, o) > 500000;
            const useful = GR ? z => GR.useful(z, need) : z => goods(z) * (rich2 ? .05 : 1) + DM.MATERIALS.reduce((t, m) => t + (need[m] ? (z.inv.mat[m] || 0) * Math.max(value(m), 1000) * (rich2 ? 60 : 3) : 0), 0);
            const s = G.sites.filter(z => mine(z) && !SHOPS.includes(z.k) && (goods(z) > 15000 || useful(z) > 50000) && !G.units.some(v => v !== u && v.t === 'C' && v.o === o && dist(v, z) < 1.5))
              .sort((a, b) => useful(b) / (3 + dist(b, u)) - useful(a) / (3 + dist(a, u)))[0];
            if (s && c && dist(s, c) <= 1.95) {   // miniera vicina alla Capitale: il Carro si ferma in mezzo (entro 1 cm da tutte e due)
              // un punto di terra entro 1 cm da tutte e due (il primo che si trova vicino al punto di mezzo)
              const m0 = [(s.x + c.x) / 2, (s.y + c.y) / 2];
              const mid = [m0].concat(ring(m0[0], m0[1], .2, .6, .2, 10)).find(([x, y]) => land(G, x, y) && Math.hypot(x - s.x, y - s.y) <= .95 && Math.hypot(x - c.x, y - c.y) <= .95);
              if (mid && Math.hypot(u.x - mid[0], u.y - mid[1]) > .25) { goal = mid; score = 24; }
              else if (!mid && dist(s, u) > .8) { goal = [s.x, s.y]; score = 22; }
            } else if (s && dist(s, u) > .8) { goal = [s.x, s.y]; score = 22; }
          }
        } else if (hg) {
          if (hg.p) { goal = () => pathTo(u, hg.p, hg.keep); score = hg.score; }   // ({ hold: true }: resta dov'è)
        } else if (sgx) {
          if (sgx.p) { goal = () => pathTo(u, sgx.p, sgx.keep); score = sgx.score; } else if (sgx.at) { goal = sgx.at; score = sgx.score; }
        } else if (SG && kind === 'land' && st[0] > 0 && !T[u.t].heal && (o === SG.def || T[u.t].siege)) {
          const g = siegeGoal(u, st);   // 🧪 Assedio: chi difende sta dentro le mura; le macchine e gli Arieti vanno alle mura (o alla città)
          if (g) { goal = g.goal; score = g.score; }
        } else if (G.bat && kind !== 'sea' && st[0] > 0 && !T[u.t].heal) {
          // 🧪 Battaglia (niente eserciti): chi ha già un nemico a tiro resta e spara; chi può arrivarci presto va all'attacco;
          // gli altri avanzano, prima quelli davanti (fanno posto), ma non più di 3 cm avanti al grosso (così il fronte non arriva da solo davanti al nemico)
          const ok = e => !e.k && reach(kind, e), fp = e => (DM.footprint(u.t) + DM.footprint(e.t)) / 2;
          // la cavalleria cerca chi tira da lontano e le macchine (danno doppio), anche se c'è qualcuno un po' più vicino
          const far = !SG && DM.isCavalry(u.t) ? e => dist(e, u) - (DM.cavMul(G, u, e) > 1 ? 3 : 0) : e => dist(e, u);
          let e = null, eD = Infinity;   // il più vicino, senza mettere in fila tutti (si fa per ogni truppa a ogni mossa)
          for (const z of E) if (ok(z)) { const d = far(z); if (d < eD) { eD = d; e = z; } }
          if (SG && e && T[u.t].melee && !canReach(u, e)) e = null;   // 🧪 Assedio: dietro le mura chiuse il corpo a corpo va prima alla porta
          const sees = e && (DM.battleArc(u.t) || DM.battleLOS(G, u.x, u.y, e.x, e.y, T[u.t].kind === 'air' || T[e.t].kind === 'air'));
          if (e && sees && dist(u, e) <= st[1] + fp(e)) { /* già a tiro: resta */ }
          else if (e && dist(u, e) <= st[1] + fp(e) + DM.baseSpeed(G, u.t, u.x, u.y, u.o) * 1.5) { goal = () => pathTo(u, e, (st[1] + fp(e)) * .9); score = 22 - dist(u, e) * .2; }
          else if (SG && o === SG.att && (!e || DM.siegeInside(SG, e.x, e.y, 0)) && escortPoint(u)) {
            // 🧪 Assedio: finché le mura sono chiuse, chi attacca scorta le macchine (sparpagliato, la cavalleria più indietro)
            const p = escortPoint(u);
            // chi sta proprio davanti a una macchina (fino a 3 cm, verso la città) si sposta per primo: se no la macchina non passa
            const lane = own().some(m => { if (!T[m.t].siege) return false; const an = Math.atan2(SG.cy - m.y, SG.cx - m.x), dx = u.x - m.x, dy = u.y - m.y, ahead = dx * Math.cos(an) + dy * Math.sin(an); return ahead > 0 && ahead < 3 && Math.abs(-dx * Math.sin(an) + dy * Math.cos(an)) < .9; });
            if (lane) {   // di lato, fuori dalla strada della macchina (e un po' avanti)
              const m = own().filter(v => T[v.t].siege).sort((a, b) => dist(a, u) - dist(b, u))[0], an = Math.atan2(SG.cy - m.y, SG.cx - m.x);
              const sd = (-(u.x - m.x) * Math.sin(an) + (u.y - m.y) * Math.cos(an)) >= 0 ? 1 : -1;
              goal = [u.x - Math.sin(an) * sd * 1.2 + Math.cos(an) * .3, u.y + Math.cos(an) * sd * 1.2 + Math.sin(an) * .3]; score = 23;
            } else if (dist(u, p) > .6) { goal = () => pathTo(u, p, .2); score = 13 - dist(u, p) * .1; }
          } else {
            const target = e || (SG ? siegeTarget(u) : battleGoals().sort((a, b) => dist(a, u) - dist(b, u))[0]);
            if (!front) {   // quanto è lontano dal nemico il grosso delle truppe (la metà): una volta per mossa
              const f = E.filter(ok), Z = battleGoals();
              const S2 = f.length ? f : Z;
              front = { far: v => { let d = Infinity; for (const w of S2) { const x = dist(w, v); if (x < d) d = x; } return d; } };
              const all = own().filter(v => !T[v.t].heal && T[v.t].kind !== 'sea' && !(SG && T[v.t].siege)).map(front.far).sort((a, b) => a - b);   // (🧪 Assedio: senza le macchine, che sono lente)
              front.mid = all[all.length >> 1];
              // chi tira da lontano tra i nemici che si vedono, con la sua portata (da bordo a bordo)
              front.rng = E.filter(v => v.t && !v.k && T[v.t] && !T[v.t].melee).map(v => { const R = DM.stat(G, v); return { v, ok: R[0] > 0 && R[1] > 0, r: R[1] + DM.footprint(v.t) / 2 }; }).filter(z => z.ok);
              // la carica: chi è sotto il tiro nemico o a un passo; si parte tutti insieme (con le mosse di un turno), non uno alla volta
              const reachOf = (v, extra) => { const h = DM.footprint(v.t) / 2 + extra + .3; return front.rng.some(z => dist(z.v, v) <= z.r + h); };
              const mine = own().filter(v => !T[v.t].heal && T[v.t].kind !== 'sea' && DM.stat(G, v)[0] > 0 && !v.carried);
              front.fire = !SG && mine.some(v => reachOf(v, 0));
              front.nearN = SG ? 0 : mine.filter(v => reachOf(v, DM.baseSpeed(G, v.t, v.x, v.y, v.o))).length;
              front.need = Math.min(DM.moveLimit(G.round) - G.moved, Math.max(3, Math.ceil(mine.length / 3)));
              // il raduno (non nell'Assedio, non nelle Battaglie storiche, non il bot Facile): si marcia in gruppo e ci si ferma fuori tiro;
              // quando è arrivato quasi tutto l'esercito (o dopo 6 giri di attesa) si carica tutti nello stesso turno
              if (!SG && !G.bat.hist && G.bots[o] !== 'facile') {
                const M = DM.BATTLE_MUSTER, W = G.bat.muster || (G.bat.muster = {}), w = W[o] || (W[o] = {});
                front.muster = true;
                if (front.rng.length) {
                  const step = v => DM.baseSpeed(G, v.t, v.x, v.y, v.o), here = mine.filter(v => reachOf(v, step(v) + M.slack)).length;
                  if (!mine.some(v => reachOf(v, step(v)))) delete w.wait; else if (w.wait === undefined) w.wait = G.round;
                  front.go = here >= Math.ceil(mine.length * M.part) || (w.wait !== undefined && G.round - w.wait >= M.wait);
                  if (front.go) w.go = G.round; else if (w.go !== undefined && G.round - w.go <= M.keep) front.go = true;   // cominciata la carica, non ci si ferma più a metà
                } else front.go = false;
              }
            }
            const lead = front.mid - front.far(u), keep = e ? st[1] + fp(e) : target && target.x1 !== undefined ? st[1] * .8 : 1;
            // 🧪 Battaglia: sotto il tiro nemico non si aspetta il resto dell'esercito (si carica il nemico più vicino);
            // chi è davanti al grosso aspetta appena fuori dalla portata dei tiratori nemici, non dentro
            const me = DM.footprint(u.t) / 2, fire = !SG && front.rng.some(z => dist(z.v, u) <= z.r + me + .3), stp = SG ? 0 : DM.baseSpeed(G, u.t, u.x, u.y, u.o);
            const near = !SG && front.rng.some(z => dist(z.v, u) <= z.r + me + stp + .3);
            const charge = front.muster && front.rng.length ? front.go || fire || (e && dist(u, e) < 2.2) : fire || (near && (front.fire || front.nearN >= front.need));   // c'è già chi è sotto tiro, o si è in abbastanza
            if (stall) {   // il campo è fermo da un po': basta aspettare, si va dal nemico che si vede o a cercare chi si nasconde
              const h = e || hunt(u);
              if (h) { goal = () => pathTo(u, h, e ? (st[1] + fp(e)) * .9 : .5); score = 21 - dist(u, h) * .1; }
            } else if (charge && e) { goal = () => pathTo(u, e, (st[1] + fp(e)) * .9); score = 21 - dist(u, e) * .1; }
            else if (target && dist(target, u) > Math.max(keep + .3, target.x1 !== undefined ? 0 : 2) && lead < (SG ? 4 : front.muster ? DM.BATTLE_MUSTER.lead : 3) && !(near && (front.muster ? !front.go : lead > .5))) { goal = () => pathTo(u, target, keep); score = 12 + lead * (front.muster ? -.5 : .5); }   // (nel raduno si muove prima chi è rimasto indietro)
          }
        } else if (G.bat && T[u.t].heal) {
          // chi cura segue la truppa sua più vicina al nemico (restando un po' dietro)
          const v = own().filter(w => w !== u && !T[w.t].heal && T[w.t].kind !== 'sea').sort((a, b) => dist(a, u) - dist(b, u))[0];
          if (v && dist(v, u) > DM.HEAL_R * .8) { goal = toward(u, v, DM.HEAL_R * .6); score = 13; }
        } else if (aid && aid.length && marches < Math.max(1, Math.ceil(limit / 2)) && st[0] > 0 && kind !== 'sea' && (u.g || u.t === 'T' || u.t === 'E') && (goal = aidGoal(u, A, st, kind))) {
          score = 29 + (u.g ? 2 : 0); isMarch = true;   // 👑 Regni: il nemico è vicino a una città dell'alleato: si va ad aiutarlo
        } else if (L.armies && marches < Math.max(2, Math.ceil(limit / 2)) && (A.length >= Math.min(L.wave, 4) || G.round >= L.campaign) && st[0] > 0 && (u.g || u.t === 'T' || u.t === 'N' || u.t === 'V' || u.t === 'U') && (goal = march(u, A))) {
          score = 28 + (u.g ? 2 : 0) + Math.min(3, A.length / 25); isMarch = true;   // all'attacco lungo la strada vera (prima i più grandi)
        } else {
          // missione di costruzione: il soldato più vicino va dove si può aprire una miniera
          if (mission && !mission.taken && kind === 'land' && A.length === 1 && (u.t !== 'C' || !GR && !own().some(v => T[v.t].kind === 'land' && v.t !== 'C'))) {
            const d = Math.hypot(u.x - mission[0], u.y - mission[1]);
            if (d > 1.2) { goal = mission; score = 19 - d * .3; }
          }
          // difesa: un nemico vicino alla Capitale (prima della missione)
          const danger = c && L.defend ? E.filter(e => e.hp && !e.k && dist(e, c) < 6).sort((a, b) => dist(a, c) - dist(b, c))[0] : null;
          if (danger && dist(u, c) < 10 && st[0] > 0) { goal = toward(u, danger, st[1] * .8); score = 30 - dist(u, danger); }
          // attacco: il nemico più vicino entro "aggro"
          if (!goal && st[0] > 0) {
            const e = E.filter(e => dist(e, u) < L.aggro && reach(kind, e) && (e.k || !DM.armyOf(G, u).every(v => T[v.t].siegeOnly))).sort((a, b) => dist(a, u) - dist(b, u))[0];
            if (e && (e.k || strong >= (e.hp || 0) * .6)) { goal = toward(u, e, st[1] * .8); score = 20 - dist(u, e); }
          }
          // campagna: più avanti nella partita gli eserciti (e qualche truppa) marciano verso gli edifici nemici
          if (!goal && kind !== 'sea' && st[0] > 0 && G.round >= L.campaign && (u.g || u.t === 'T' || rnd() < .35)) {
            // gli eserciti forti puntano la Capitale nemica più debole (vicina e con poca vita); gli altri l'edificio nemico più vicino
            const big = A.reduce((t, v) => t + DM.stat(G, v)[0], 0) >= 1500 || G.round >= L.campaign + 25;
            const caps = E.filter(e => e.k === 'cap' && reach(kind, e));
            const ga = aim.filter(e => G.sites.includes(e) && reach(kind, e));   // l'obiettivo segreto prima di tutto (gli eserciti forti, e metà degli altri)
            const e = ga.length && (big || rnd() < .5) ? ga.sort((a, b) => dist(a, u) - dist(b, u))[0]
              : big && caps.length ? caps.sort((a, b) => (a.hp / 1000 + dist(a, u)) - (b.hp / 1000 + dist(b, u)))[0]
              : E.filter(e => e.k && reach(kind, e)).sort((a, b) => dist(a, u) - dist(b, u))[0];
            if (e) { goal = toward(u, e, st[1] * .8); score = (L.campaign < 10 ? 16 : 12) + (u.g ? 4 : 0) + (big ? 4 : 0); }
          }
          // Battaglia: non ci sono edifici né territori, si va incontro al nemico più vicino (prima gli eserciti)
          if (!goal && G.bat && st[0] > 0) {
            const e = E.filter(e => !e.k && reach(kind, e)).sort((a, b) => dist(a, u) - dist(b, u))[0];
            if (e) { goal = toward(u, e, st[1] * .8); score = 14 + (u.g ? 4 : 0) - dist(u, e) * .1; }
            else if (kind !== 'sea') {   // non si vede nessuno: verso la zona di partenza del nemico più vicino (lì era schierato)
              const z = G.players.map((q2, o2) => o2).filter(o2 => o2 !== o && !G.players[o2].out && !(DM.allied && DM.allied(G, o, o2))).map(o2 => DM.battleZone(G, o2))
                .map(r2 => ({ x: (r2.x0 + r2.x1) / 2, y: Math.min(Math.max(u.y, r2.y0), r2.y1) })).sort((a, b) => dist(a, u) - dist(b, u))[0];
              if (z && dist(z, u) > 2) { goal = toward(u, z, 1); score = 11 - dist(u, z) * .05; }
            }
          }
          // conquista: terra di nessuno (o, più avanti, del nemico) vicina
          if (!goal && kind !== 'sea') {
            const late = G.round >= 15 && L.defend;
            for (const R of [1.5, 3, 5, 8, 12]) {
              const p = ring(u.x, u.y, R, R, 1, 24).find(([x, y]) => land(G, x, y) && DM.bAt(G, x, y) !== 'Z' && (DM.terrAt(G, x, y) === -1 || (late && foe({ o: DM.terrAt(G, x, y) }))));
              if (p) { goal = p; score = 10 - R * .5 + (u.t === 'S' ? 1 : 0); break; }
            }
          }
          if (!goal && kind === 'sea' && E.length) {   // navi: verso il nemico più vicino sulla costa
            const e = E.filter(e => DM.WATER.includes(DM.bAt(G, e.x, e.y) || 'P') || ring(e.x, e.y, 1, 1, 1, 8).some(([x, y]) => DM.bAt(G, x, y) === 'S')).sort((a, b) => dist(a, u) - dist(b, u))[0];
            if (e) { goal = toward(u, e, st[1] * .8); score = 6; }
          }
        }
        if (AS && Array.isArray(goal) && AS.bad(A, goal[0], goal[1])) goal = null;   // non si comincia un assedio che non conviene
        if (goal && SG && SG.lead === u.id) score += 30;   // 🧪 Assedio: chi apre l'ingorgo passa per primo
        if (goal && (!best || score + rnd() > best.score)) best = { u, goal, score: score + rnd(), march: isMarch };
      }
      if (!best) break;
      const { u } = best, noSg = g => { if (!AS) return false; const A = DM.armyOf(G, u); return [1, .75, .5, .25].some(f => AS.bad(A, u.x + (g[0] - u.x) * f, u.y + (g[1] - u.y) * f)); };   // (Regni) finire lì, o fermarsi a metà strada, farebbe cominciare un assedio che non conviene
      let goal = typeof best.goal === 'function' ? best.goal() : best.goal;   // 🧪 Battaglia: la strada si cerca solo per chi si muove davvero
      // 🧪 Battaglia: se dove va c'è già qualcuno, il posto libero più vicino lì intorno (così non si spreca la mossa fermandosi prima)
      if (G.bat && Array.isArray(goal) && DM.battleCrowd(G, u.t, o, goal[0], goal[1], u)) {
        const g0 = goal, free = ring(g0[0], g0[1], .3, 1.2, .3, 12).filter(([x, y]) => DM.canStand(G, u.t, x, y, o) && !DM.battleCrowd(G, u.t, o, x, y, u))
          .sort((a, b) => Math.hypot(a[0] - g0[0], a[1] - g0[1]) - Math.hypot(b[0] - g0[0], b[1] - g0[1]))[0];
        if (free) goal = free;
      }
      // 🧪 Battaglia, la carica: chi combatte corpo a corpo si porta dietro le truppe corpo a corpo vicine ancora ferme
      // (non chi sta già combattendo, né chi deve restare al suo posto): tutte insieme, con una mossa sola
      if (G.bat && Array.isArray(goal) && !best.march && DM.chargeOk && DM.chargeOk(G, u) && u.path !== 1) {   // (sul sentiero stretto si va in fila, uno alla volta)
        const fighting = v => { const R = DM.stat(G, v)[1]; return E.some(e => e.t && !e.k && dist(e, v) <= R + (DM.footprint(v.t) + DM.footprint(e.t)) / 2 + .2); };   // (la gittata una volta sola, non per ogni nemico: con 150 truppe un turno durava 7 secondi)
        const stays = v => !!(G.bat.hist && DM.histBotGoal && (h => h && h.hold)(DM.histBotGoal(G, v, E)));
        const pool = own().filter(v => v !== u && !v.m && !skip.has(v.id) && DM.chargeOk(G, v) && v.path !== 1 && !fighting(v) && !stays(v)), mates = [u];
        for (let grew = true; grew && mates.length < DM.CHARGE_MAX;) {
          grew = false;
          for (let i = 0; i < pool.length && mates.length < DM.CHARGE_MAX; i++) if (mates.some(w => dist(w, pool[i]) <= DM.CHARGE_R)) { mates.push(pool.splice(i, 1)[0]); i--; grew = true; }
        }
        if (mates.length > 1) {
          const cx = mates.reduce((a, v) => a + v.x, 0) / mates.length, cy = mates.reduce((a, v) => a + v.y, 0) / mates.length;
          if ((r = attempt(G, () => DM.groupMove(G, mates, goal[0] + cx - u.x, goal[1] + cy - u.y)))) { step++; yield say(r, 'act', goal); continue; }
        }
      }
      if (goal === mission) { mission.taken = true; if (GR) mission = GR.mission() || mission; }   // un soldato solo per missione (in Regni poi c'è quella dopo)
      // all'attacco: il punto del percorso è un punto della mappa (non l'edificio vicino), e non si torna indietro
      if (best.march) {
        G.tapR = .05;
        let ok = false;
        for (const g of [goal, [u.x + (goal[0] - u.x) * .5, u.y + (goal[1] - u.y) * .5]]) if (!noSg(g) && (r = attempt(G, () => DM.moveUnit(G, u, g[0], g[1])))) { step++; marches++; ok = true; yield say(r, 'act', g); break; }
        G.tapR = .6;
        if (!ok) DM.armyOf(G, u).forEach(v => skip.add(v.id));
        continue;
      }
      // se la strada è chiusa (acqua, molo, montagne) si prova verso la Capitale o verso la terra libera più vicina
      const gd = ([x, y]) => Math.hypot(x - goal[0], y - goal[1]), d0 = gd([u.x, u.y]);
      const alt = [goal, [u.x + (goal[0] - u.x) * .5, u.y + (goal[1] - u.y) * .5]].concat(c ? [[c.x, c.y]] : [], ring(u.x, u.y, 1, 2.5, .75, 10).filter(([x, y]) => land(G, x, y) && !'ZI'.includes(DM.bAt(G, x, y)))
        .filter(p => !G.bat || gd(p) < d0 - .3).slice(0, 4));   // 🧪 Battaglia: a lato sì, ma mai all'indietro
      let moved = false;
      const x0 = u.x, y0 = u.y;
      // 🧪 Battaglia: c'è un nemico a tiro da dove si trova adesso? (un passo cortissimo vale la mossa se porta a tiro: prima due nemici a 1,4 cm restavano fermi fino alla fine)
      const inReach = () => { const R = DM.stat(G, u); return R[0] > 0 && G.units.some(e => foe(e) && !e.carried && dist(e, u) <= R[1] + (DM.footprint(u.t) + DM.footprint(e.t)) / 2 && visible(e)); };
      const had = !G.bat || inReach();
      for (const g of alt) if (!noSg(g) && (r = attempt(G, () => DM.moveUnit(G, u, g[0], g[1])))) {
        if (G.bat && Math.hypot(u.x - x0, u.y - y0) < Math.min(.5, DM.baseSpeed(G, u.t, x0, y0, u.o) * .6, DM.baseSpeed(G, u.t, u.x, u.y, u.o) * .6) && G.units.includes(u) && !(DM.siegeTowerTouch && DM.siegeTowerTouch(G, u)) && (had || !inReach()) && /annullata/.test(DM.undoMove(G, u))) continue;   // 🧪 Battaglia: un passo di pochi millimetri non vale una mossa (le mosse vanno a chi avanza davvero; nei boschi e nelle paludi il passo è più corto). Ma la torre d'assedio che arriva a toccare le mura sì
        step++; moved = true; if (u.t === 'C') cartMoves++; yield say(r, 'act', g); break;
      }
      if (!moved) DM.armyOf(G, u).forEach(v => skip.add(v.id));
    }
    if (SG && o === SG.att && !G.bat.hist) yield* unjam(skip);
    // 9) di nuovo cure, arrembaggi e spari, con chi si è avvicinato
    yield* mount();
    if (G.bat && G.bat.siege && DM.siegeBotActs) for (const z of DM.siegeBotActs(G, o)) yield say({ msg: z.msg }, 'act', [z.x, z.y]);   // 🧪 Assedio: torri, scale, torre d'assedio
    yield* heals();
    yield* boards();
    yield* shootAll();
    if (NV) yield* NV.land();
    if (AS) yield* AS.run();   // gli assedi cominciati in questo turno, se resta una mossa

    G.tapR = saveR;

    // --- aiuti del turno ---
    // dove c'è una cosa (pozione, miglioramento) da usare: il primo edificio che ce l'ha
    function holder(k) { return G.sites.find(s => mine(s) && (s.inv.mat[k] || 0) > 0) || null; }
    function myBases() { return G.sites.filter(s => mine(s) && (s.k === 'cap' || s.k === 'citta')); }
    // Congelamento: tutte le truppe entro 2 cm si fermano per 2 giri. Normale: per difendersi (nemici vicini a Capitale o Città);
    // Difficile: anche per attaccare (nemici vicini ai suoi eserciti). Si sceglie il punto con più nemici e meno truppe proprie.
    function* freezes() {
      const site = holder('poz_congela');
      if (!site || G.round - (q.fzr || -99) < 3) return;   // al massimo un Congelamento ogni 3 giri
      const R = 2, foes = G.units.filter(e => foe(e) && !e.carried && visible(e) && !DM.frozen(G, e));
      let best = null, bs = 0;
      for (const e of foes) {
        const base = myBases().filter(b => dist(b, e) < 6).sort((a, b) => dist(a, e) - dist(b, e))[0];
        const nearArmy = L.upgWall && own().some(v => v.g && dist(v, e) < 4);
        if (!base && !nearArmy) continue;
        // il punto sul nemico, o 1 cm più in là (dal lato opposto alla base): così le proprie truppe restano fuori
        const pts = [{ x: e.x, y: e.y }].concat(base ? [{ x: e.x + (e.x - base.x) / dist(e, base), y: e.y + (e.y - base.y) / dist(e, base) }] : []);
        for (const p of pts) {
          const hit = foes.filter(f => dist(f, p) <= R), mineHP = own().filter(v => dist(v, p) <= R).reduce((t, v) => t + v.hp, 0);
          const sc = hit.reduce((t, f) => t + f.hp, 0) - mineHP * 1.5;
          if (hit.length >= 3 && sc > bs) { bs = sc; best = p; }
        }
      }
      if (best && (r = attempt(G, () => { const x = DM.potionOnUnit(G, site, 'poz_congela', best.x, best.y, true); return x.err ? '' : x.msg; }))) { q.fzr = G.round; yield say(r, 'act', [best.x, best.y]); }
    }
    // Mura: un nemico di terra si avvicina a una Capitale o Città → un muro di traverso sulla sua strada, nel proprio territorio.
    // Difficile: migliora i muri e li fa scattare (congelano chi è vicino) quando ci sono nemici attorno.
    function* walls() {
      if (L.upgWall) {
        const up = holder('upg_muro');
        for (const w of (G.walls || []).filter(w => w.o === o && !w.up).slice(0, 5)) if (up && (up.inv.mat.upg_muro || 0) > 0 && (r = attempt(G, () => DM.applyUpgrade(G, up, 'upg_muro', w.x, w.y)))) yield say(r, 'act', [w.x, w.y]);
        for (const w of (G.walls || []).filter(w => w.o === o && w.up)) {
          if (G.units.filter(e => foe(e) && !e.carried && Math.hypot(e.x - w.x, e.y - w.y) <= 2).length >= 3 && (r = attempt(G, () => DM.triggerWall(G, w)))) { yield say(r, 'act', [w.x, w.y]); break; }
        }
      }
      if (!((q.res.muro || 0) > 0)) return;
      for (const b of myBases()) {
        const e = G.units.filter(u => foe(u) && !u.carried && T[u.t].kind === 'land' && dist(u, b) < 7 && dist(u, b) > 2.5 && DM.armyOf(G, u).length >= 2)
          .sort((a, c) => dist(a, b) - dist(c, b))[0];
        if (!e) continue;
        const d = dist(e, b), ux = (e.x - b.x) / d, uy = (e.y - b.y) / d;
        if ((G.walls || []).some(w => w.o === o && Math.hypot(w.x - (b.x + ux * 2), w.y - (b.y + uy * 2)) < 2.5)) continue;   // c'è già un muro lì
        const Lw = Math.min(4, q.res.muro);
        for (const k of [2, 2.5, 1.5, 3]) {
          const mx = b.x + ux * k, my = b.y + uy * k, x1 = mx - uy * Lw / 2, y1 = my + ux * Lw / 2, x2 = mx + uy * Lw / 2, y2 = my - ux * Lw / 2;
          if ((r = attempt(G, () => { const m = DM.buildWall(G, x1, y1, x2, y2); return /costruito/.test(m) ? m : ''; }))) { yield say(r, 'act', [mx, my]); return; }
        }
      }
    }
    // Pozioni (soprattutto dei Maghi): Stipendio+ (danni doppi) all'esercito più forte vicino al nemico, Curatruppe sulle truppe grandi ferite,
    // Curacittà sulla Capitale ferita, Ignifuga se la Capitale è vicina a un vulcano, Miglioracittà su una Città
    function* potions() {
      const c = cap();
      let s;
      if (c && (s = holder('poz_curacitta')) && c.hp < DM.maxHp(c) * .6 && (r = attempt(G, () => { const x = DM.usePotion(G, c.inv.mat.poz_curacitta > 0 ? c : s, 'poz_curacitta'); return /curato/.test(x.msg) ? x.msg : ''; }))) yield say(r, 'act', [c.x, c.y]);
      if (c && !c.ign && (c.inv.mat.poz_ignifuga || 0) > 0 && G.map.volc.some(v => Math.hypot(v[0] - c.x, v[1] - c.y) <= DM.lavaR(G.map) + 1) && (r = attempt(G, () => DM.usePotion(G, c, 'poz_ignifuga').msg))) yield say(r, 'act', [c.x, c.y]);
      const city = G.sites.find(z => mine(z) && z.k === 'citta' && (z.inv.mat.poz_miglioracitta || 0) > 0);
      if (city && (r = attempt(G, () => DM.usePotion(G, city, 'poz_miglioracitta').msg))) yield say(r, 'act', [city.x, city.y]);
      if ((s = holder('poz_curatruppe'))) {
        const hurt = own().filter(v => 'TENX'.includes(v.t) && v.hp < T[v.t].hp * .5).sort((a, b) => a.hp / T[a.t].hp - b.hp / T[b.t].hp)[0];
        if (hurt && (r = attempt(G, () => { const x = DM.potionOnUnit(G, s, 'poz_curatruppe', hurt.x, hurt.y, true); return x.err ? '' : x.msg; }))) yield say(r, 'act', [hurt.x, hurt.y]);
      }
      if ((s = holder('poz_stipendio'))) {
        const big = own().filter(v => v.g && v.dd !== G.round && G.sites.some(z => foe(z) && dist(z, v) <= DM.stat(G, v)[1] + .1))
          .map(v => [v, DM.armyOf(G, v).reduce((t, w) => t + DM.stat(G, w)[0], 0)]).sort((a, b) => b[1] - a[1])[0];
        if (big && big[1] >= 700 && (r = attempt(G, () => { const x = DM.potionOnUnit(G, s, 'poz_stipendio', big[0].x, big[0].y, true); return x.err ? '' : x.msg; }))) yield say(r, 'act', [big[0].x, big[0].y]);
      }
    }
    // Mine: sulla strada che il nemico farebbe per arrivare a una propria base (Capitale, Città o Accampamento):
    // poco davanti a una propria truppa vicina alla base, dal lato del nemico più vicino; mai due mine troppo vicine.
    // Difficile: migliora le mine più vicine agli Elicotteri nemici.
    function* mines() {
      if (L.upgMine) {
        const up = holder('upg_mina'), air = G.units.filter(e => foe(e) && !e.carried && visible(e) && T[e.t].kind === 'air');
        const m = air.length && (G.mines || []).filter(z => z.o === o && !z.air).sort((a, b) => Math.min(...air.map(e => dist(e, a))) - Math.min(...air.map(e => dist(e, b))))[0];
        if (up && m && (r = attempt(G, () => { const x = DM.applyUpgrade(G, up, 'upg_mina', m.x, m.y); return /migliorata:/.test(x) ? x : ''; }))) yield say(r, 'act', [m.x, m.y]);
      }
      if (!((q.res.mina || 0) > 0) || !DM.placeMine) return;
      const bases = G.sites.filter(s => mine(s) && ['cap', 'citta', 'acc'].includes(s.k));
      const targets = G.units.filter(e => foe(e) && !e.carried && visible(e) && T[e.t].kind === 'land').concat(G.sites.filter(z => foe(z) && !z.par));
      let placed = 0;
      for (const u of own().filter(u => T[u.t].kind === 'land' && bases.some(b => dist(b, u) <= 5))) {
        if (placed >= 2 || !((q.res.mina || 0) > 0)) return;
        const e = targets.sort((a, b) => dist(a, u) - dist(b, u))[0];
        if (!e || dist(e, u) < 1.5 || dist(e, u) > 20) continue;
        const d = dist(e, u), x = u.x + (e.x - u.x) / d * .9, y = u.y + (e.y - u.y) / d * .9;
        if (!DM.bAt(G, x, y) || (G.mines || []).some(m => m.o === o && Math.hypot(m.x - x, m.y - y) < 1.6)) continue;
        if ((r = attempt(G, () => { const t = DM.placeMine(G, 'mina', x, y); return /posata/.test(t) ? t : ''; }))) { placed++; yield say(r, 'act', [x, y]); }
      }
    }
    // all'attacco lungo il percorso: per terra verso l'edificio nemico più comodo (le Capitali valgono di più),
    // per mare (Navi) verso un edificio nemico vicino alla costa. null = niente da fare
    function march(u, A) {
      const sea = A.every(v => T[v.t].kind === 'sea'), air = A.every(v => T[v.t].kind === 'air');
      if (air) return null;   // gli Elicotteri vanno dritti (ci pensa l'attacco normale)
      const t = sea ? 'N' : A.some(v => v.t === 'T') ? 'T' : 'S';
      const g7 = sea && G.map.g7 && !G.bat, F = g7 ? seaFrom(u, t) : field(G, t, o, u.x, u.y), R = NV && A.some(v => v.t === 'q') ? T.q.range : Math.min(...A.map(v => DM.stat(G, v)[1]).filter(g => g > 0));   // (la Corazzata tira da più lontano della sua scorta)
      let best = null, bs = Infinity;
      // scenari: si marcia verso le città della carta obiettivo (lungo la strada vera); le altre città nemiche
      // contano solo se sono sulla strada (tappe), non se sono fuori mano
      const aims = aim.filter(z => G.sites.includes(z) && foe(z) && !z.par);
      for (const z of G.sites) {
        if (!foe(z) || z.par || (AS && !sea && AS.bad(A, z.x, z.y))) continue;
        // una casella da cui si spara (entro la portata); se non c'è (edificio in acqua), una vicina
        let [c, d] = F.near(z.x, z.y, sea ? Math.max(1, R - .2) : Math.max(.6, R * .8));
        if (c < 0 || d === Infinity) [c, d] = F.near(z.x, z.y, sea ? R + .5 : 1.5);
        if (c < 0 || d === Infinity) continue;
        // per eliminare un giocatore servono la sua Capitale e le sue Città: le altre cose solo se sono proprio lì
        let sc = d + z.hp / 8000 + (z.k === 'cap' ? -8 : z.k === 'citta' ? -6 : z.k === 'acc' ? 0 : 4);
        if (aims.length) sc += aims.includes(z) ? -12 : .6 * Math.min(...aims.map(a => dist(a, z)));
        if (sc < bs) { bs = sc; best = { z, c }; }
      }
      if (!best) return null;
      if (dist(u, best.z) <= R * .9) return null;   // già a tiro: si spara
      if (best.c === F.cellOf(u.x, u.y)) return toward(u, best.z, R * .8);   // il percorso è finito: gli ultimi passi dritti
      if (g7) return seaStep(u, best.c, t) || toward(u, best.z, R * .8);
      return F.step(best.c, sea ? 3 : 2.5);
    }
    // 🧪 Battaglia: verso e lungo la strada vera (i ponti, intorno a paludi e colline), fermandosi a "keep" cm
    // (la strada si cerca a partire dal bersaglio: chi va nello stesso posto usa la stessa ricerca)
    function pathTo(u, e, keep) {
      const ahead = Math.max(1, DM.baseSpeed(G, u.t, u.x, u.y, u.o) * 1.2);
      // vicino all'arrivo si va dritti (il percorso a quadretti di mezzo cm si ferma un quadretto prima: chi combatte corpo a corpo non arrivava mai a colpire)
      if (T[u.t].kind !== 'land' || dist(u, e) <= keep + .3 || (G.bat && dist(u, e) <= keep + ahead) || (DM.histStraight && DM.histStraight(G, u, e))) return toward(u, e, keep);
      const F = field(G, u.t, o, e.x, e.y), GW = Math.round(DM.W / CELL);
      let c = F.cellOf(u.x, u.y);
      if (!(F.dist[c] < Infinity)) {   // sulla riva di un fiume (o accanto alle mura) la sua casella può essere chiusa: si parte dalla casella aperta lì accanto
        const i = c % GW, j = Math.floor(c / GW);
        let b = -1;
        for (let a = -1; a <= 1; a++) for (let d = -1; d <= 1; d++) {
          const n = (j + d) * GW + i + a;
          if ((a || d) && i + a >= 0 && i + a < GW && j + d >= 0 && n < F.dist.length && F.dist[n] < Infinity && (b < 0 || F.dist[n] < F.dist[b])) b = n;
        }
        if (b < 0) return toward(u, e, keep);
        c = b;
      }
      let len = 0, x = u.x, y = u.y;
      for (let k = 0; k < 400 && F.prev[c] >= 0 && len < ahead; k++) {
        const n = F.prev[c], nx = (n % GW + .5) * CELL, ny = (Math.floor(n / GW) + .5) * CELL;
        if (Math.hypot(nx - e.x, ny - e.y) < keep) break;
        len += Math.hypot(nx - x, ny - y); x = nx; y = ny; c = n;
      }
      return len > .2 ? [x, y] : toward(u, e, keep);
    }
    // 👑 Regni: verso il nemico più vicino tra quelli che minacciano le città dell'alleato (js/botallea.js)
    function aidGoal(u, A, st, kind) {
      const R = Math.min(...A.map(v => DM.stat(G, v)[1]).filter(g => g > 0));
      const e = aid.filter(e => dist(e, u) <= DM.BA.far && reach(kind, e)).sort((a, b) => dist(a, u) - dist(b, u))[0];
      if (!e || dist(e, u) <= R * .9 || (kind === 'land' && !canReach(u, e))) return null;
      return pathTo(u, e, R * .8);
    }
    // 🧪 Assedio: si arriva a e (la strada non è chiusa dalle mura)?
    function canReach(u, e) {
      if (T[u.t].kind !== 'land') return true;
      const F = field(G, u.t, o, e.x, e.y);
      return F.dist[F.cellOf(u.x, u.y)] < Infinity;
    }
    // 🧪 Assedio: dove va chi attacca se non c'è un nemico da combattere: la città, se la strada è aperta; se no la porta (o il pezzo di muro) più vicina
    function siegeTarget(u, ram) {
      const city = DM.siegeCity(G), C = city || { x: SG.cx, y: SG.cy };
      if (canReach(u, C)) return C;
      const W = (G.walls || []).filter(w => foe(w));
      if (ram) return W.sort((a, b) => (DM.segD(u.x, u.y, a) - (a.gate ? 8 : 0)) - (DM.segD(u.x, u.y, b) - (b.gate ? 8 : 0)))[0] || C;
      // le macchine: la porta più vicina (di legno, si rompe prima), se non è dall'altra parte della città
      const an = Math.atan2(u.y - SG.cy, u.x - SG.cx), R = DM.siegeRho(SG, an), p = { x: SG.cx + Math.cos(an) * R, y: SG.cy + Math.sin(an) * R };
      if (T[u.t].siege) { const g = W.filter(w => w.gate && dist(w, p) < SG.r).sort((a, b) => dist(a, u) - dist(b, u))[0]; if (g) return g; }
      // gli altri: il pezzo di mura davanti a sé (così non si fa la coda tutti alla stessa porta); la porta se è lì vicino
      const g = W.filter(w => w.gate && dist(w, p) < 3).sort((a, b) => dist(a, p) - dist(b, p))[0];
      return g || W.sort((a, b) => DM.segD(p.x, p.y, a) + (a.tower ? 1 : 0) - DM.segD(p.x, p.y, b) - (b.tower ? 1 : 0))[0] || C;
    }
    // 🧪 Assedio: la cavalleria (corre, combatte corpo a corpo)
    function isCav(t) { return DM.isCavalry(t); }
    // 🧪 Assedio, chi attacca: l'ingorgo. Le macchine sono lente e larghe: strette davanti a un ponte non passava più nessuna, fino alla fine.
    // La più avanti (la strada più corta) ha la precedenza: chi le sta in mezzo si sposta di lato, e al turno dopo si muove per prima (SG.lead)
    function* unjam(skip) {
      const slow = v => T[v.t].kind === 'land' && (T[v.t].siege || T[v.t].siegeTower), stuck = own().filter(v => slow(v) && !v.m && !v.carried && skip.has(v.id));
      delete SG.lead;
      if (!stuck.length || G.moved >= DM.moveLimit(G.round)) return;
      const way = v => { const g = T[v.t].siege ? siegeGoal(v, DM.stat(G, v)) : DM.siegeBotGoal(G, v); return !g ? null : g.goal ? g.goal() : g.p ? pathTo(v, g.p, g.keep) : g.at || null; };
      const w0 = siegeTarget(stuck[0], true), an = Math.atan2(w0.y - SG.cy, w0.x - SG.cx), F = field(G, stuck[0].t, o, w0.x + Math.cos(an) * 1.5, w0.y + Math.sin(an) * 1.5);
      const far = v => { let b = Infinity; for (const [x, y] of [[v.x, v.y]].concat(ring(v.x, v.y, .5, .5, 1, 8))) b = Math.min(b, F.dist[F.cellOf(x, y)]); return b; };
      for (const u of stuck.map(u => ({ u, d: far(u) })).sort((a, b) => a.d - b.d).map(z => z.u)) {
        const g = way(u);
        if (!g || Math.hypot(g[0] - u.x, g[1] - u.y) < .2) continue;
        SG.lead = u.id;
        const a = Math.atan2(g[1] - u.y, g[0] - u.x), end = { x1: u.x, y1: u.y, x2: u.x + Math.cos(a) * 1.3, y2: u.y + Math.sin(a) * 1.3 };
        const room = v => DM.segD(v.x, v.y, end) - (DM.footprint(u.t) + DM.footprint(v.t)) / 2;
        for (const v of own().filter(v => v !== u && !v.m && !v.carried && T[v.t].kind === 'land' && room(v) < .1).sort((x, y) => room(x) - room(y))) {
          const n = DM.baseSpeed(G, v.t, v.x, v.y, o), P = ring(v.x, v.y, Math.min(1, n * .95), Math.min(1, n * .95), 1, 12).filter(([x, y]) => land(G, x, y)).map(([x, y]) => ({ x, y, r: room({ t: v.t, x, y }) })).filter(p => p.r > room(v) + .05).sort((x, y) => y.r - x.r);
          for (const p of P.slice(0, 5)) if ((r = attempt(G, () => DM.moveUnit(G, v, p.x, p.y)))) { yield say(r, 'act', [p.x, p.y]); break; }
        }
        if ((r = attempt(G, () => DM.moveUnit(G, u, g[0], g[1])))) yield say(r, 'act', g);
        return;
      }
    }
    // 🧪 Assedio, chi attacca: dove sta chi scorta le macchine finché le mura sono chiuse. Ognuno ha la sua macchina e il suo posto
    // di fianco (così non stanno tutti ammucchiati); chi corre sta 2,5 cm più indietro. Con la strada aperta (o senza macchine): null
    function escortPoint(u) {
      const city = DM.siegeCity(G);
      if (!city || T[u.t].siege || T[u.t].heal || canReach(u, city)) return null;
      const M = own().filter(v => T[v.t].siege && !v.carried).sort((a, b) => a.id - b.id);
      if (!M.length) return null;
      const X = own().filter(v => !T[v.t].siege && !T[v.t].heal && T[v.t].kind === 'land' && !v.carried).sort((a, b) => a.id - b.id), i = X.indexOf(u);
      if (i < 0) return null;
      const m = M[i % M.length], k = Math.floor(i / M.length), an = Math.atan2(m.y - SG.cy, m.x - SG.cx);
      const back = isCav(u.t) ? 2.5 : T[u.t].melee ? .3 : -.3, lat = (k % 2 ? 1 : -1) * (Math.floor(k / 2) * .8 + 1.3);   // di fianco, mai davanti alla macchina (le chiuderebbe la strada)
      const x = m.x + Math.cos(an) * back - Math.sin(an) * lat, y = m.y + Math.sin(an) * back + Math.cos(an) * lat;
      return { x: Math.min(DM.W - .5, Math.max(.5, x)), y: Math.min(DM.H - .5, Math.max(.5, y)) };
    }
    // 🧪 Assedio, chi difende: i buchi nelle mura (dove c'era un pezzo, sulla terra, e non c'è più): gli angoli dal centro
    function siegeGaps() {
      const W = G.walls || [], memo = siegeGaps.memo;   // (si rifà solo quando cambiano le mura)
      if (memo && memo.n === W.length) return memo.gaps;
      const gaps = [];
      for (let i = 0; i < 120; i++) {
        const a = i / 120 * 2 * Math.PI, R = DM.siegeRho(SG, a), x = SG.cx + Math.cos(a) * R, y = SG.cy + Math.sin(a) * R;
        if (DM.WATER.includes(DM.bAt(G, x, y) || 'S') || [-.6, .6].some(d => DM.WATER.includes(DM.bAt(G, SG.cx + Math.cos(a) * (R + d), SG.cy + Math.sin(a) * (R + d)) || 'S'))) continue;
        if (W.some(w => DM.segD(x, y, w) < .35)) continue;
        if (!gaps.length || a - gaps[gaps.length - 1] > .2) gaps.push(a);   // un buco solo per tratto
      }
      siegeGaps.memo = { n: W.length, gaps };
      return gaps;
    }
    function siegeGoal(u, st) {
      const SGc = { x: SG.cx, y: SG.cy }, seen = DM.battleSees && !G.bat.dep ? DM.battleSees(G, o) : null,   // (chi si vede: una volta sola, non per ogni nemico)
        E = G.units.filter(e => foe(e) && !e.carried && (seen && T[e.t].kind !== 'sea' ? seen.has(e.id) : visible(e))), fp = e => (DM.footprint(u.t) + DM.footprint(e.t)) / 2;
      if (o === SG.def) {   // chi difende: chi è entrato si combatte; gli altri vanno sulle mura dal lato del nemico più vicino, senza uscire
        // moderno: gli Elicotteri e i Carrarmati di chi difende danno la caccia agli Elicotteri nemici vicini alla città (sparano da 4 cm: i Soldati non ci arrivano)
        const heli = SG.now && !u.tw && (T[u.t].kind === 'air' || T[u.t].dmg >= 1000) ? E.filter(v => T[v.t].kind === 'air' && dist(v, SGc) < SG.r + 5).sort((a, b) => dist(a, u) - dist(b, u))[0] : null;
        if (heli) return dist(u, heli) <= st[1] + fp(heli) ? null : { goal: () => T[u.t].kind === 'air' ? toward(u, heli, (st[1] + fp(heli)) * .95) : pathTo(u, heli, (st[1] + fp(heli)) * .9), score: 27 };
        const e = E.sort((a, b) => dist(a, u) - dist(b, u))[0];
        if (!e) return null;
        const at = (a, m) => { const R = DM.siegeRho(SG, a) - m; return { x: SG.cx + Math.cos(a) * R, y: SG.cy + Math.sin(a) * R }; };
        const ang = v => Math.atan2(v.y - SG.cy, v.x - SG.cx), out = v => dist(v, SGc) - DM.siegeRho(SG, ang(v));
        // al riparo dalle macchine nemiche: chi è a tiro di una macchina (e non ha a tiro truppe nemiche, ma solo macchine lontane)
        // si sposta verso l'altro lato della città, finché la fanteria nemica non si avvicina (le macchine, una volta, non le insegue)
        const melee = own().filter(v => T[v.t].melee && !T[v.t].siege && T[v.t].kind === 'land' && !v.carried);
        // la sortita: una macchina nemica vicina a una porta, con al massimo un nemico di scorta (due per la cavalleria), si va a prenderla (pochi alla volta)
        const sortieT = () => {
          const gates = (G.walls || []).filter(w => w.gate && w.o === o);
          const outside = melee.filter(v => out(v) > .3).length, sortie = Math.max(2, Math.ceil(melee.length / 4));
          if (!gates.length || !(out(u) > .3 || outside < sortie)) return null;
          return E.filter(v => T[v.t].siege && out(v) > 0 && gates.some(g => dist(g, v) < 7) && E.filter(w => w !== v && !T[w.t].siege && dist(w, v) < 2.5).length <= (isCav(u.t) ? 2 : 1) && canReach(u, v))
            .sort((a, b) => dist(a, u) - dist(b, u))[0] || null;
        };
        // la guardia della piazza: chi combatte corpo a corpo più vicino al centro (uno nella piccola, due nelle altre) resta lì
        const guards = melee.filter(v => !isCav(v.t)).sort((a, b) => dist(a, SGc) - dist(b, SGc) || a.id - b.id).slice(0, G.bat.k === 'piccola' ? 1 : 2);
        const entered = E.some(v => !T[v.t].siege && T[v.t].kind === 'land' && DM.siegeInside(SG, v.x, v.y, 0));   // il nemico è entrato: niente riparo, si combatte
        if (!T[u.t].siege && !entered && !guards.includes(u) && DM.siegeInside(SG, u.x, u.y, 0) && !(T[u.t].melee && sortieT())) {
          const mR = m => { const A = T[m.t].area; return DM.stat(G, m)[1] + fp(m) + .4 + (A ? A.r || A.len / 2 || 0 : 0); };   // (col danno ad area: anche chi sta vicino al bersaglio)
          const bad = E.filter(m => T[m.t].siege && !T[m.t].siegeOnly && dist(m, u) <= mR(m)).sort((a, b) => dist(a, u) - dist(b, u))[0];
          if (bad && !E.some(v => !T[v.t].siege && dist(v, u) <= st[1] + fp(v) + 1)) {
            const d = dist(bad, u) || 1, need = mR(bad) - d + .3, p = { x: u.x + (u.x - bad.x) / d * need, y: u.y + (u.y - bad.y) / d * need };
            if (DM.siegeInside(SG, p.x, p.y, .5)) return { goal: () => pathTo(u, p, .1), score: 25 };
            const q = { x: SG.cx + (SG.cx - bad.x) / Math.max(1, dist(bad, SGc)) * DM.siegeRho(SG, ang(bad) + Math.PI) * .6, y: SG.cy + (SG.cy - bad.y) / Math.max(1, dist(bad, SGc)) * DM.siegeRho(SG, ang(bad) + Math.PI) * .6 };
            if (dist(u, q) > .6) return { goal: () => pathTo(u, q, .3), score: 24 };
          }
        }
        const sees = DM.battleArc(u.t) || DM.battleLOS(G, u.x, u.y, e.x, e.y, T[e.t].kind === 'air');
        if (sees && dist(u, e) <= st[1] + fp(e)) return null;   // già a tiro
        if (DM.siegeInside(SG, e.x, e.y, 0)) return { goal: () => pathTo(u, e, (st[1] + fp(e)) * .9), score: 24 - dist(u, e) * .2 };
        if (guards.includes(u)) return dist(u, SGc) <= 1 ? null : { goal: () => pathTo(u, SGc, .5), score: 21 };
        if (T[u.t].melee && !T[u.t].siege) {
          const m = sortieT();
          if (m) return { goal: () => pathTo(u, m, (st[1] + fp(m)) * .9), score: 23 - dist(u, m) * .1 };
          // il buco nelle mura: chi combatte corpo a corpo aspetta 2 cm dietro (prima il buco, poi le porte); ognuno al suo posto,
          // un po' distanti (contro il danno ad area). Senza buchi: si aspetta dietro il pezzo di mura più rovinato (sta per crollare)
          const mine2 = melee.filter(v => !guards.includes(v)).sort((a, b) => a.id - b.id), i = Math.max(0, mine2.indexOf(u));
          const slot = (a, m) => at(a + ((i % 3) - 1) * .9 / Math.max(1, DM.siegeRho(SG, a)), m + Math.floor(i / 3) * .8);
          const gaps = siegeGaps();
          if (gaps.length) {
            const a = gaps.slice().sort((x, y) => dist(at(x, .5), u) - dist(at(y, .5), u))[0], p = slot(a, 2);   // 2 cm dentro: non davanti alle macchine nemiche, ma pronti a chi entra
            return dist(u, p) < .6 ? null : { goal: () => pathTo(u, p, .2), score: 22 - dist(u, p) * .1 };
          }
          const hurt = (G.walls || []).filter(w => w.o === o && w.hp < w.mx * .5).sort((a, b) => a.hp / a.mx - b.hp / b.mx)[0];
          if (hurt && !isCav(u.t)) {
            const p = slot(ang(hurt), 1);
            return dist(u, p) < .6 ? null : { goal: () => pathTo(u, p, .2), score: 18 - dist(u, p) * .1 };
          }
        }
        if (T[u.t].melee) {
          // il corpo a corpo: colpisce da sopra le mura chi ci sta attaccato; se no aspetta dietro la porta più vicina
          const w = E.filter(v => out(v) < st[1] + fp(v) && T[v.t].kind === 'land').sort((a, b) => dist(a, u) - dist(b, u))[0];
          if (w) { const p = at(ang(w), .45); return dist(u, p) < .3 ? null : { goal: () => pathTo(u, p, .1), score: 20 - dist(u, p) * .2 }; }
          const g = (G.walls || []).filter(v => v.gate && v.o === o).sort((a, b) => dist(a, u) - dist(b, u))[0], p = g && at(ang(g), 1.3);
          return !p || dist(u, p) < 1.2 ? null : { goal: () => pathTo(u, p, .6), score: 11 - dist(u, p) * .1 };
        }
        // chi tira da lontano: sulle mura dal lato del nemico, sparpagliati lungo le mura (contro il danno ad area);
        // le macchine un po' più indietro (arrivano lontano lo stesso, e gli Arcieri nemici non le prendono)
        const rg = own().filter(v => !T[v.t].melee && !T[v.t].siege && !T[v.t].heal && T[v.t].kind === 'land' && !v.carried).sort((a, b) => a.id - b.id), k = Math.max(0, rg.indexOf(u));
        const p = T[u.t].siege ? at(ang(e), 1.6) : at(ang(e) + ((k % 5) - 2) * .9 / Math.max(1, DM.siegeRho(SG, ang(e))), .7);
        if (dist(u, p) < (T[u.t].siege ? .6 : 1)) return null;
        return { goal: () => pathTo(u, p, .4), score: 14 - dist(u, p) * .1 };
      }
      // le macchine da guerra e gli Arieti di chi attacca
      const city = DM.siegeCity(G);
      if (!city) return null;
      const ram = !!T[u.t].siegeOnly, R = st[1];
      if (!ram && dist(u, city) <= R) return null;   // la città è a tiro
      if (canReach(u, city)) return { goal: () => pathTo(u, city, ram ? .5 : R * .9), score: 24 };
      const w = siegeTarget(u, ram);
      if (!w || w.x1 === undefined) return null;
      if (DM.segD(u.x, u.y, w) <= (ram ? .5 : R * .95)) return null;   // il muro è a tiro
      // si va a un punto fuori dalle mura, davanti al pezzo scelto, alla distanza giusta per tirare (la strada gira intorno alle mura)
      const an = Math.atan2(w.y - SG.cy, w.x - SG.cx), off = ram ? .5 : R * .8, q = { x: w.x + Math.cos(an) * off, y: w.y + Math.sin(an) * off };
      return { goal: () => pathTo(u, q, .2), score: 22 - DM.segD(u.x, u.y, w) * .1 };
    }
    // 🗺️ mappa nuova (coste seghettate, insenature, stretti): le Navi seguono una rotta vera sull'acqua
    function wet(x, y) { return DM.WATER.includes(DM.bAt(G, x, y) || 'x'); }
    function clearSea(u, x, y) { const n = Math.ceil(Math.hypot(x - u.x, y - u.y) / .1); for (let i = 1; i <= n; i++) if (!wet(u.x + (x - u.x) * i / n, u.y + (y - u.y) * i / n)) return false; return true; }
    function wide(F) { if (F.n === undefined) { F.n = 0; for (let k = 0; k < F.dist.length; k++) if (F.dist[k] < Infinity) F.n++; } return F.n >= 150; }
    // la rotta parte dalla Nave; se è in un'insenatura più stretta della griglia, dal primo punto di mare aperto che vede
    function seaFrom(u, t) {
      const F = field(G, t, o, u.x, u.y); if (wide(F)) return F;
      for (const [x, y] of ring(u.x, u.y, .3, 2.1, .3)) if (F.sp[F.cellOf(x, y)] > 0 && clearSea(u, x, y)) { const Q = field(G, t, o, x, y); if (wide(Q)) return Q; }
      return F;
    }
    // il punto che si raggiunge in linea retta sull'acqua e che lascia meno strada fino alla casella c
    function seaStep(u, c, t) {
      const GW = Math.round(DM.W / CELL), F = field(G, t, o, (c % GW + .5) * CELL, (Math.floor(c / GW) + .5) * CELL), v = Math.max(1, DM.baseSpeed(G, t, u.x, u.y, o) || 3);
      const open = DM.openSea(G, u.x, u.y);   // chi è nel mare vero non si infila nei fiumi
      let best = null, bd = F.dist[F.cellOf(u.x, u.y)] - .05;
      for (const [x, y] of ring(u.x, u.y, v / 8, v, v / 8, 32)) { const k = F.cellOf(x, y), d = F.dist[k]; if (d < bd && (!open || DM.openSea(G, x, y)) && F.sp[k] > 0 && clearSea(u, x, y)) { bd = d; best = [x, y]; } }
      return best;
    }
    function seaWay(u, e, keep) {
      const F = seaFrom(u, u.t), [c, d] = F.near(e.x, e.y, Math.max(1, keep));
      return c < 0 || d === Infinity ? null : seaStep(u, c, u.t);
    }
    function toward(u, e, keep) {   // punto verso e, fermandosi a "keep" cm (la portata)
      const d = dist(u, e);
      if (d <= keep) return [u.x, u.y];
      if (G.map.g7 && !G.bat && u.t && T[u.t].kind === 'sea') { const w = seaWay(u, e, keep); if (w) return w; }
      const f = (d - keep) / d;
      return [u.x + (e.x - u.x) * f, u.y + (e.y - u.y) * f];
    }
    function reach(kind, e) {   // una truppa di terra non insegue chi sta in mare, una nave chi sta lontano dalla costa
      const b = DM.bAt(G, e.x, e.y) || 'S';
      if (kind === 'land') return !DM.WATER.includes(b);
      if (kind === 'sea') return DM.WATER.includes(b) || ring(e.x, e.y, 1, 1, 1, 8).some(([x, y]) => DM.WATER.includes(DM.bAt(G, x, y) || 'P'));
      return true;
    }
    function* shootAll() {
      const seen = new Set();
      // 🧪 Assedio, chi attacca: senza macchine da guerra (o nel moderno, dove non ci sono) le mura le aprono tutti; prima chi fa più danno
      const SA = G.bat && G.bat.siege && o === G.bat.siege.att && !G.bat.hist && (G.bat.siege.now || !own().some(v => T[v.t].siege && !v.carried)) ? G.bat.siege : null;
      for (const u of SA ? own().slice().sort((a, b) => T[b.t].dmg - T[a.t].dmg) : own()) {
        if (G.shots >= DM.shotLimit(G.round)) return;
        const key = u.g ? 'g' + u.g : 'u' + u.id;
        if (seen.has(key)) continue; seen.add(key);
        if (DM.shootError(G, u) || rnd() > L.shootP) continue;
        const A = DM.armyOf(G, u), R = Math.max(...A.map(v => DM.stat(G, v)[1])), dmg = A.reduce((t, v) => t + DM.stat(G, v)[0], 0);
        const E = G.units.filter(e => foe(e) && !e.carried && dist(e, u) <= R + (G.bat ? (DM.footprint(u.t) + DM.footprint(e.t)) / 2 : 0) && visible(e)).sort((a, b) => ((a.hp <= dmg ? 0 : 1) - (b.hp <= dmg ? 0 : 1)) || a.hp - b.hp)
          .concat(G.sites.filter(s => foe(s) && !s.par && razeOk(s) && dist(s, u) <= R).sort((a, b) => a.hp - b.hp));
        if (NV) NV.aim(A, E);
        // le mura: chi combatte corpo a corpo e le macchine da assedio prima aprono un varco nel muro tra loro e la città nemica più vicina
        const breach = wallToBreach(u, A, R, !!SA);
        const late = SA && breach && !T[u.t].melee && T[u.t].dmg < 1000 && E.some(e => e.t);   // chi fa poco danno alle mura prima spara ai nemici a tiro
        if (late) E.push(breach);
        else
        if (breach && !(G.bat && G.bat.hist && E.some(e => e.t) && !(G.bat.siege && G.bat.siege.guns && T[u.t].siege))) E.unshift(breach);   // (🧪 Battaglie storiche: prima i nemici a tiro, poi il muro; a Costantinopoli i cannoni tirano prima alle mura)
        if (G.bat && G.bat.siege && T[u.t].siege) E.sort((a, b) => (b.k ? 1 : 0) - (a.k ? 1 : 0));   // 🧪 Assedio: le macchine prima la città (se è a tiro), poi le mura
        if (G.bat && T[u.t].area && DM.areaHits && !breach) { const n = new Map(); E.forEach(e => { if (e.t && !e.k) n.set(e, DM.areaHits(G, u, e).length); }); E.sort((a, b) => (n.get(b) || 0) - (n.get(a) || 0)); }   // 🧪 il danno ad area: dove ci sono più nemici vicini
        if (G.bat && DM.isCavalry(u.t) && !breach) E.sort((a, b) => (b.t && !b.k ? DM.cavMul(G, u, b) : 0) - (a.t && !a.k ? DM.cavMul(G, u, a) : 0));   // la cavalleria: prima chi tira da lontano e le macchine
        // chi difende nel moderno: prima gli Elicotteri; tutti e due: prima le macchine nemiche a tiro che tirano lontano; l'Ariete (fa male solo alle mura) solo quando è vicino alle mura
        if (G.bat && G.bat.siege) { const SG = G.bat.siege, pri = e => SG.now && o === SG.def && e.t && T[e.t].kind === 'air' ? 4 : e.pet ? 3 : !T[e.t] || !T[e.t].siege ? 0 : !T[e.t].siegeOnly ? 2 : Math.hypot(e.x - SG.cx, e.y - SG.cy) - DM.siegeRho(SG, Math.atan2(e.y - SG.cy, e.x - SG.cx)) < 1.5 ? 1 : 0; E.sort((a, b) => pri(b) - pri(a)); }
        for (const e of E) {
          const tg = e.x1 !== undefined ? DM.shootTargets(G, e.x, e.y).find(t => t.type === 'wall' && t.w === e) : DM.shootTargets(G, e.x, e.y).find(t => (t.type === 'units' && t.units.includes(e)) || t.s === e);
          if (!tg) continue;
          const from = A.filter(v => DM.stat(G, v)[0] > 0).map(v => ({ id: v.id, t: v.t, x: v.x, y: v.y }));
          if ((r = attempt(G, () => DM.shootAt(G, u, tg)))) { yield say(r, 'shoot', [tg.x, tg.y], { from: from.slice(0, 6), tx: tg.x, ty: tg.y }); break; }
        }
      }
    }
    // il muro nemico da abbattere: sta tra l'esercito e la città nemica più vicina (entro 8 cm), è a tiro,
    // e nell'esercito c'è chi combatte corpo a corpo o una macchina da assedio (chi tira da lontano spara comunque oltre il muro)
    function wallToBreach(u, A, R, all) {   // (all: nell'Assedio, anche chi tira da lontano)
      if (!DM.wallBetween || !A.some(v => T[v.t].kind === 'land' && (T[v.t].melee || T[v.t].siege || (all && T[v.t].dmg > 0)))) return null;
      if (G.bat && G.bat.siege) {   // 🧪 Assedio: il pezzo a tiro (prima le porte, poi il più rovinato), finché le mura chiudono la strada alla città
        const city = DM.siegeCity(G);
        if (!city || !DM.wallBetween(G, o, u.x, u.y, city.x, city.y)) return null;
        const manned = w => T[u.t].siege && !T[u.t].siegeOnly && w.tower && DM.siegeTowerUnit && DM.siegeTowerUnit(G, w) ? 1 : 0;   // le macchine: prima le torri con qualcuno sopra (crollando, chi c'è sopra cade)
        return (G.walls || []).filter(w => foe(w) && DM.segD(u.x, u.y, w) <= R).sort((a, b) => (manned(b) - manned(a)) || ((b.gate ? 1 : 0) - (a.gate ? 1 : 0)) || a.hp - b.hp)[0] || null;
      }
      if (G.bat && G.bat.hist) {   // 🧪 Battaglie storiche: il muro tra chi attacca e la sua meta (prima la porta, poi il più rovinato)
        const dst = DM.histDest && DM.histDest(G, o);
        if (!dst || !DM.wallBetween(G, o, u.x, u.y, dst.x, dst.y)) return null;
        return (G.walls || []).filter(w => foe(w) && DM.segD(u.x, u.y, w) <= R + DM.footprint(u.t) / 2).sort((a, b) => ((b.gate ? 1 : 0) - (a.gate ? 1 : 0)) || a.hp - b.hp)[0] || null;
      }
      const city = G.sites.filter(s => foe(s) && !s.par && dist(s, u) <= 8).sort((a, b) => dist(a, u) - dist(b, u))[0];
      if (!city) return null;
      const w = DM.wallBetween(G, o, u.x, u.y, city.x, city.y);
      if (!w || !foe(w) || DM.segD(u.x, u.y, w) > R) return null;
      return w;
    }
    // il Mago cura (conta come uno sparo) se c'è parecchia vita da ridare: almeno 80;
    // con un nemico a tiro si preferisce sparare, a meno che i feriti siano tanti (almeno 200 di vita da ridare)
    function* heals() {
      if (!DM.canHeal) return;
      const seen = new Set();
      for (const u of own()) {
        if (G.shots >= DM.shotLimit(G.round)) return;
        const key = u.g ? 'g' + u.g : 'u' + u.id;
        if (seen.has(key)) continue; seen.add(key);
        if (u.carried || !DM.canHeal(G, u) || DM.healError(G, u)) continue;
        const plan = DM.healPlan(G, u), tot = plan.reduce((t, p) => t + p.add, 0);
        if (tot < 80) continue;
        const A = DM.armyOf(G, u), R = Math.max(...A.map(v => DM.stat(G, v)[1]));
        if (tot < 200 && G.units.some(e => foe(e) && !e.carried && visible(e) && dist(e, u) <= R)) continue;
        const from = A.filter(v => T[v.t].heal && !v.carried).map(v => ({ x: v.x, y: v.y, t: v.t })), pts = plan.map(p => ({ x: p.u.x, y: p.u.y, add: p.add }));
        if ((r = attempt(G, () => DM.heal(G, u)))) yield say(r, 'heal', [u.x, u.y], { from, pts });
      }
    }
    // Medioevo: i Draghi senza nessuno in groppa; per ognuno il Mago libero più vicino (riderOf: Mago → Drago)
    function pickRiders() {
      riderOf.clear();
      for (const d of own().filter(u => T[u.t].riders && !DM.aboard(G, u).length)) {
        const m = own().filter(v => T[d.t].riders.includes(v.t) && !v.g && !riderOf.has(v)).sort((a, b) => dist(a, d) - dist(b, d))[0];
        if (m) riderOf.set(m, d);
      }
    }
    function* mount() {
      pickRiders();
      for (const [m, d] of [...riderOf]) if (dist(m, d) <= 1 && (r = attempt(G, () => DM.board(G, d, m)))) yield say({ msg: G.names[o] + ': ' + r.msg }, 'act', [d.x, d.y]);
      pickRiders();
    }
    // un esercito che ha bisogno di un curatore: meno di 1 ogni 5 truppe
    function needsHealer(A) { return A.length > 1 && A.every(v => T[v.t].kind === 'land') && A.filter(v => T[v.t].heal).length < Math.ceil(A.length / 5); }
    function* joinHealers() {
      for (const h of own().filter(u => T[u.t].heal && !u.g && !u.m && !DM.frozen(G, u) && !riderOf.has(u))) {
        const gs = new Map();
        own().filter(v => v.g && !v.m && dist(v, h) <= 1).forEach(v => gs.set(v.g, v));
        for (const v of gs.values()) {
          const A = DM.armyOf(G, v);
          if (!needsHealer(A) || DM.pickError(G, A, h)) continue;
          if ((r = attempt(G, () => { const f = DM.formArmy(G, A.concat(h)); return f.err ? '' : G.names[o] + ': un ' + DM.trName(h.t, o) + ' entra nell’esercito ' + h.an + ' (' + (A.length + 1) + ' truppe).'; }))) { yield say(r, 'army', [v.x, v.y]); break; }
        }
      }
    }
    // Polvere da sparo: la Fregata va all'arrembaggio quando può (una nave nemica ferita vicina vale più di uno sparo)
    function* boards() {
      if (!DM.canRaid) return;
      const seen = new Set();
      for (const u of own()) {
        if (G.shots >= DM.shotLimit(G.round)) return;
        const key = u.g ? 'g' + u.g : 'u' + u.id;
        if (seen.has(key)) continue; seen.add(key);
        if (!DM.canRaid(G, u) || DM.raidError(G, u)) continue;
        const v = DM.raidTarget(G, u), from = DM.armyOf(G, u).filter(w => T[w.t].board && !w.carried).map(w => ({ x: w.x, y: w.y }));
        if ((r = attempt(G, () => DM.raid(G, u)))) yield say(r, 'board', [v.x, v.y], { from, to: { x: v.x, y: v.y } });
      }
    }
    function* bombs() {
      for (const s of G.sites.filter(s => mine(s))) for (const k of ['superbomba', 'bomba']) {
        if (!(s.inv.mat[k] > 0) || (k === 'superbomba' && !L.superbomb) || DM.bombError(G, s, k)) continue;
        const R = DM.bombRange(s, k);
        // il bersaglio che vale di più: un esercito forte o un edificio importante
        const cands = G.units.filter(e => foe(e) && !e.carried && visible(e) && dist(e, s) <= R).map(e => ({ e, v: DM.armyOf(G, e).reduce((t, v) => t + v.hp, 0) }))
          .concat(G.sites.filter(z => foe(z) && !z.par && dist(z, s) <= R).map(z => ({ e: z, v: z.k === 'cap' ? 30000 : z.k === 'citta' ? 15000 : 4000 })))
          .sort((a, b) => b.v - a.v);
        const c = cands[0];
        if (!c || c.v < (k === 'superbomba' ? 15000 : 5000)) continue;
        const tg = DM.anyTargets(G, c.e.x, c.e.y).find(t => (t.type === 'units' && t.units.includes(c.e)) || t.s === c.e) || null;
        if ((r = attempt(G, () => DM.launchBombAt(G, s, k, tg, c.e.x, c.e.y)))) yield say(r, 'bomb', [c.e.x, c.e.y], { k, sx: s.x, sy: s.y, tx: tg ? tg.x : c.e.x, ty: tg ? tg.y : c.e.y });
      }
    }
  };

  // Un turno intero di bot, senza animazioni (per le prove e per far giocare i bot da soli)
  DM.botPlayTurn = function (G) {
    const log = [];
    for (const a of DM.botTurn(G)) log.push(a);
    return log;
  };
})(globalThis.DM = globalThis.DM || {});
