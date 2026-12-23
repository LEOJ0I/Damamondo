// Damamondo – truppe: velocità, danno/gittata, movimento, strade, eserciti (4, 5, 12, 13, 14).
(function (DM) {
  'use strict';
  const T = DM.TROOPS;

  // Velocità del terreno senza ponti né modificatori
  DM.terrainSpeed = function (t, b) {
    const d = T[t];
    if (!b) return 0;
    if (d.kind === 'air') return d.air;
    if (d.kind === 'sea') return b === 'S' ? d.sea : b === 'I' ? d.ice : b === 'F' ? d.river : 0;
    return DM.WATER.includes(b) ? 0 : d.land[b];
  };

  DM.bridgeAt = (G, x, y) => G.bridges.find(r => DM.segD(x, y, r) < .35);
  DM.inRad = (G, x, y) => G.rad.some(z => z.until > G.round && Math.hypot(z.x - x, z.y - y) <= z.r);

  // Velocità di base nel punto, con i ponti (8.3) e i moli dei Porti del giocatore o
  DM.baseSpeed = function (G, t, x, y, o) {
    const d = T[t], b = DM.bAt(G, x, y);
    if (!b) return 0;
    if (d.kind === 'air' || !DM.WATER.includes(b)) return DM.terrainSpeed(t, b);
    // Classico, carta "inverno gelido": fiumi e laghi ghiacciati
    if (b === 'F' && DM.eventOn && DM.eventOn(G, 'gelo')) return DM.isClassic() ? (d.kind === 'sea' ? 0 : d.land.P) : DM.terrainSpeed(t, 'I');   // fiumi ghiacciati (oggi: come la Banchisa)
    if (b === 'I' && DM.eventOn && DM.eventOn(G, 'caldo')) return DM.terrainSpeed(t, 'S');   // ondata di caldo: la Banchisa è mare
    const br = DM.bridgeAt(G, x, y);
    if (d.kind === 'sea') return br && br.lv === 1 ? 0 : DM.terrainSpeed(t, b);
    // a terra sull'acqua: nel proprio Porto e sul suo molo fino alla riva
    if (o !== undefined && DM.onPier(G, o, x, y)) return d.land.P;
    // altrimenti solo sui ponti. Il Carrarmato non passa sul liv. 1, il Carro non attraversa i fiumi.
    // 👑 Regni: sul liv. 2 passa anche il Carro; sul liv. 1 nessun mezzo
    if (br && (G.regni ? br.lv >= 2 || !(t === 'C' || d.veh) : t !== 'C' && !(t === 'T' && br.lv === 1))) return d.land.P;
    // zombi: fiumi e laghi a guado (a metà velocità); del mare solo le strisce sottilissime (terra a 1,5 mm da tutte e due le parti)
    if (d.ford && b === 'F') return d.land.P * d.ford;
    if (d.ford) {
      const L = (px, py) => { const c = DM.bAt(G, px, py); return !!c && !DM.WATER.includes(c); };
      if ((L(x - .15, y) && L(x + .15, y)) || (L(x, y - .15) && L(x, y + .15))) return d.land.P * d.ford;
      // l'acqua bassa vicino alla costa (entro 0,6 cm dalla terra): ci camminano, piano
      for (let k = 0; k < 8; k++) for (const r of [.3, .6]) if (L(x + Math.cos(k * Math.PI / 4) * r, y + Math.sin(k * Math.PI / 4) * r)) return d.land.P * d.ford * .6;
    }
    // Classico: fiumi e laghi si attraversano a guado, a velocità dimezzata
    return DM.isClassic && DM.isClassic() && b === 'F' ? d.land.F || 0 : 0;
  };
  DM.canStand = (G, t, x, y, o) => DM.baseSpeed(G, t, x, y, o) > 0;

  // Velocità effettiva di una truppa nel punto: bioma → strada → pozione → bacca → radioattività
  DM.speedAt = function (G, u, x, y, road) {
    const d = T[u.t], b = DM.bAt(G, x, y);
    let v = DM.baseSpeed(G, u.t, x, y, u.o);
    if (v <= 0) return 0;
    // sulla strada raddoppia chi va a terra, tranne il Carro (nelle epoche antiche tutte le truppe di terra: Arcieri, Cavalieri, Catapulte...)
    const onRoad = u.t === 'S' || u.t === 'T' || ((G.regni || (DM.isOld && DM.isOld())) && d.kind === 'land' && u.t !== 'C');   // (Regni: anche le truppe nuove)
    if (road && onRoad && !(DM.eventOn && DM.eventOn(G, 'strade'))) v *= 2;   // carta "strade allagate"
    if (u.vp === G.round && u.o === G.p) {
      // Pozione Velocità: +1 cm, oppure x2 se il bioma ha un malus (calcolato dopo il malus)
      v = d.kind === 'land' && v < d.land.P ? v * 2 : v + 1;
    }
    if (u.bf && u.bf.until > G.round && u.bf.k === 'L') {
      const st = (DM.BERRY_STACK[u.t] || [0, 0, 0, 0])[3];
      v = d.kind === 'land' && b === 'L' ? Math.max(.05, v + st) : v / 5;
    }
    // Classico, carte: vento forte (Elicotteri) e mare in tempesta (tutte le truppe di mare) a metà velocità
    if (DM.eventOn && ((d.kind === 'air' && DM.eventOn(G, 'vento')) || (d.kind === 'sea' && DM.eventOn(G, 'tempesta')))) v = v / 2;
    if (d.kind === 'sea' && DM.isPolvere && DM.isPolvere() && DM.eventOn && DM.eventOn(G, 'vento')) v = v * 1.5;   // Polvere da sparo: il vento gonfia le vele
    if (DM.inRad(G, x, y)) v = Math.ceil(v / 2 * 10 - 1e-9) / 10;
    return v;
  };

  // Polvere da sparo: c'è una Mongolfiera sua (non a bordo) abbastanza vicina?
  DM.spotted = (G, u) => G.units.some(v => v !== u && v.o === u.o && !v.carried && T[v.t].spotter && Math.hypot(v.x - u.x, v.y - u.y) <= T[v.t].spotter + 1e-9);
  // [danno, gittata] di una truppa dove si trova (12.1, 12.3, 12.4, 13, Stipendio+)
  DM.stat = function (G, u) {
    const t = T[u.t], b = DM.bAt(G, u.x, u.y), D = DM.BIOME_DMG[u.t];
    let d = t.dmg, g = t.range;
    if (D && b === 'D') d = D.D;
    if (D && b === 'G') d = D.G;
    // Damamondo (non nel Classico; le epoche hanno già la loro regola): Soldato e Carrarmato tirano più lontano in Montagna (×2) e Alta montagna (×2,5)
    const high = !DM.RANGE_BIOMES.includes(b) && (b === 'M' || b === 'A') && DM.HIGH_RANGE.includes(u.t) && !(DM.isClassic && DM.isClassic());
    const inRange = ((DM.TUNDRA_RANGE.includes(u.t) && DM.RANGE_BIOMES.includes(b)) || high) && !(DM.noHighRange && DM.noHighRange(G, u, b));   // (🧪 Assedio: non le macchine sulla collina della città)
    if (inRange) g = Math.floor(g * (high ? (b === 'A' ? 2.5 : 2) : DM.RANGE_MULT[b] || 2) * 10 + 1e-9) / 10;   // al millimetro, per difetto
    const f = u.bf && u.bf.until > G.round ? u.bf.k : null, F = DM.BERRY_STACK[u.t] || [0, 0, 0, 0];
    const feels = !!D;   // truppa che subisce i biomi
    if (f === 'D' || f === 'G') {
      if (feels && b === f) d += F[f === 'D' ? 0 : 1];
      else if (feels && (b === 'D' || b === 'G')) d = t.dmg;   // deserto + giungla si annullano
      else d = Math.round((f === 'D' ? t.dmg / 1.5 : t.dmg * 1.5) / 10) * 10;
    }
    if (f === 'T' && !t.melee) g = inRange ? g + F[2] : t.range * 2;   // il corpo a corpo (Antichità) non cambia
    // carta "vista dalla cima" (fuori dal Classico): chi tira da lontano ha almeno la gittata doppia, senza sommarla alla montagna
    if (u.vista > G.round && !(DM.isClassic && DM.isClassic()) && !t.melee && t.range > 0) g = Math.max(g, t.range * 2);
    if (DM.eventOn && (DM.eventOn(G, 'pioggia') || DM.eventOn(G, 'nevicata'))) g = g / 2;
    if (DM.eventOn && DM.isOld && DM.isOld() && !(DM.isPolvere && DM.isPolvere()) && !t.melee && !t.magic && t.kind === 'land' && DM.eventOn(G, 'vento')) g = g / 2;   // Antichità, carta del vento: frecce e massi volano via   // Classico, carta della grande pioggia: gittata dimezzata
    // Polvere da sparo: la polvere bagnata dimezza il danno delle armi da fuoco; la Mongolfiera vicina fa tirare 1 cm più lontano
    if (t.gun && DM.eventOn && DM.eventOn(G, 'bagnata')) d = Math.round(d / 2);
    if (g > 0 && !t.melee && t.kind !== 'air' && DM.isPolvere && DM.isPolvere() && DM.spotted(G, u)) g += 1;
    if (u.vista > G.round && DM.isClassic && DM.isClassic()) g = g * 2;   // Classico, carta "vista dalla cima": gittata doppia
    if (DM.eventOn && DM.eventOn(G, 'aurora') && (b === 'T' || b === 'H')) g = g * 2;   // aurora boreale
    if (DM.eventOn && DM.eventOn(G, 'notte')) g = Math.min(g, Math.max(1, t.minRange || 0));   // carta "notte senza luna": al massimo 1 cm
    return [Math.max(0, d) * (u.dd === G.round && u.o === G.p ? 2 : 1), g];
  };

  const centroid = us => [us.reduce((s, u) => s + u.x, 0) / us.length, us.reduce((s, u) => s + u.y, 0) / us.length];

  // Movimento libero in linea retta: si ferma dove finisce la velocità o il terreno non va bene.
  DM.planStraight = function (G, us, tx, ty, budget) {
    const [mx, my] = centroid(us), dx = tx - mx, dy = ty - my, L = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(L / .05));
    const lone = us.length === 1 ? us[0] : null;
    // Elicottero che parte da un Aeroporto: +2 cm (4 → 6)
    let bud = budget !== undefined ? budget : lone && lone.t === 'E' && G.sites.some(s => s.o === lone.o && s.k === 'aer' && Math.hypot(s.x - lone.x, s.y - lone.y) <= .3) ? 1.5 : 1;
    const bud0 = bud;
    let fx = 0, fy = 0, wall = null, blocked = false;
    for (let i = 1; i <= n; i++) {
      const sx = dx * i / n, sy = dy * i / n;
      let s = Infinity;
      for (const u of us) s = Math.min(s, DM.speedAt(G, u, u.x + sx, u.y + sy));
      if (s <= 0) { blocked = true; break; }
      // Classico: i muri nemici bloccano le truppe di terra (le truppe aeree volano sopra)
      const wb = (G.walls || []).length && us.some(u => T[u.t].kind === 'land') && DM.wallBlocker(G, us[0].o, mx + fx, my + fy, mx + sx, my + sy);
      if (wb) { wall = wb; break; }
      const c = (L / n) / s;
      if (bud < c - 1e-9) break;
      bud -= c; fx = sx; fy = sy;
    }
    // bloccato dal terreno (terra per le navi, acqua per le truppe di terra…) prima di arrivare: cerca il giro intorno.
    // I muri del Classico invece fermano davvero (non si aggirano da soli)
    const stopped = Math.hypot(dx - fx, dy - fy) > .05 && blocked && !wall;
    if (stopped && budget === undefined) {
      const P = DM.planAround(G, us, tx, ty, bud0);
      // si sceglie il giro se alla fine (anche dopo più turni) porta più vicino al punto che fermarsi qui
      if (P && P.near < Math.hypot(tx - (mx + fx), ty - (my + fy)) - .05) return P;
    }
    return { dx: fx, dy: fy, left: bud, path: null, wall };
  };

  // Giro intorno agli ostacoli (per esempio una nave in un canale stretto): il percorso più veloce su una griglia
  // di quadratini da 0,25 cm (Dijkstra con 8 direzioni, senza tagliare gli angoli), poi raddrizzato dove si può.
  // La truppa avanza lungo il percorso finché ha velocità (budget); se non basta si ferma lì (partial).
  // Se il punto toccato non si può raggiungere (una nave che tocca la terra), va il più vicino possibile.
  DM.planAround = function (G, us, tx, ty, budget = 1) {
    if (us.some(u => T[u.t].kind === 'air')) return null;
    const [mx, my] = centroid(us), C = 1 / DM.TR, CW = Math.round(DM.W * DM.TR), CH = Math.round(DM.H * DM.TR);
    const land = us.some(u => T[u.t].kind === 'land') && (G.walls || []).length;
    const spd = new Float32Array(CW * CH).fill(-1);
    const speed = k => {
      if (spd[k] < 0) { const x = (k % CW + .5) * C, y = (Math.floor(k / CW) + .5) * C; let v = Infinity; for (const u of us) v = Math.min(v, DM.speedAt(G, u, x, y)); spd[k] = v > 0 ? v : 0; }
      return spd[k];
    };
    const cell = (x, y) => Math.min(CH - 1, Math.max(0, Math.floor(y / C))) * CW + Math.min(CW - 1, Math.max(0, Math.floor(x / C)));
    const cx = k => (k % CW + .5) * C, cy = k => (Math.floor(k / CW) + .5) * C;
    const start = cell(mx, my), goal = cell(tx, ty), CAP = 8;   // non oltre 8 turni di viaggio
    const dist = new Float64Array(CW * CH).fill(Infinity), prev = new Int32Array(CW * CH).fill(-1);
    // coda con priorità (heap)
    const hk = [], hv = [];
    const push = (k, d) => { hk.push(k); hv.push(d); let i = hk.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hv[p] <= hv[i]) break; [hk[p], hk[i]] = [hk[i], hk[p]]; [hv[p], hv[i]] = [hv[i], hv[p]]; i = p; } };
    const pop = () => { const k = hk[0], d = hv[0], lk = hk.pop(), lv = hv.pop(); if (hk.length) { hk[0] = lk; hv[0] = lv; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < hk.length && hv[l] < hv[m]) m = l; if (r < hk.length && hv[r] < hv[m]) m = r; if (m === i) break; [hk[m], hk[i]] = [hk[i], hk[m]]; [hv[m], hv[i]] = [hv[i], hv[m]]; i = m; } } return [k, d]; };
    // costo di un tratto dritto (Infinity se passa dove non si può)
    const segCost = (a, b) => {
      const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / .05));
      let c = 0;
      for (let q = 0; q < n; q++) {
        const f = (q + .5) / n, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
        let v = Infinity; for (const u of us) v = Math.min(v, DM.speedAt(G, u, x, y));
        if (!(v > 0)) return Infinity;
        c += (L / n) / v;
      }
      if (land && DM.wallBlocker(G, us[0].o, a.x, a.y, b.x, b.y)) return Infinity;
      return c;
    };
    // vicino ai ponti un quadratino è solo in parte percorribile: lì si guarda il passaggio vero, non solo il centro
    // (prima la truppa si fermava sul bordo del ponte e non ripartiva più)
    const nb = new Map(), nearBridge = k => {
      if (!G.bridges.length) return false;
      if (!nb.has(k)) nb.set(k, G.bridges.some(r => DM.segD(cx(k), cy(k), r) < .35 + C));
      return nb.get(k);
    };
    dist[start] = 0;
    if (nearBridge(start)) {   // dal punto vero ai quadratini intorno che si raggiungono dritti
      const i0 = start % CW, j0 = Math.floor(start / CW);
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
        const i = i0 + di, j = j0 + dj, n = j * CW + i;
        if (i < 0 || j < 0 || i >= CW || j >= CH || n === start) continue;
        const c = segCost({ x: mx, y: my }, { x: cx(n), y: cy(n) });
        if (c < dist[n]) { dist[n] = c; prev[n] = start; push(n, c); }
      }
    } else push(start, 0);
    let best = start, bestD = Math.hypot(cx(start) - tx, cy(start) - ty);
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (hk.length) {
      const [k, d] = pop();
      if (d > dist[k] || d > CAP) continue;
      const e = Math.hypot(cx(k) - tx, cy(k) - ty);
      if (e < bestD - 1e-9) { best = k; bestD = e; }
      if (k === goal) break;
      const i = k % CW, j = Math.floor(k / CW), sk = k === start ? Math.max(speed(k), .01) : speed(k);
      for (const [di, dj] of DIRS) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= CW || nj >= CH) continue;
        const n = nj * CW + ni, sn = speed(n);
        if (!sn) continue;
        if (di && dj && (!speed(j * CW + ni) || !speed(nj * CW + i))) continue;   // niente angoli tagliati
        if (land && DM.wallBlocker(G, us[0].o, cx(k), cy(k), cx(n), cy(n))) continue;
        if ((nearBridge(k) || nearBridge(n)) && segCost({ x: cx(k), y: cy(k) }, { x: cx(n), y: cy(n) }) === Infinity) continue;
        const nd = d + C * Math.hypot(di, dj) * (1 / sk + 1 / sn) / 2;
        if (nd < dist[n]) { dist[n] = nd; prev[n] = k; push(n, nd); }
      }
    }
    if (best === start) return null;
    const near = best === goal ? 0 : bestD;   // quanto vicino al punto si arriva alla fine del giro
    // il percorso a quadratini, dalla partenza (il punto vero) all'arrivo (il punto toccato, se ci si arriva)
    const ks = [best]; while (prev[ks[0]] >= 0) ks.unshift(prev[ks[0]]);
    const pts = ks.map(k => ({ x: cx(k), y: cy(k) }));
    pts[0] = { x: mx, y: my };
    if (best === goal && us.every(u => DM.speedAt(G, u, tx, ty) > 0)) pts[pts.length - 1] = { x: tx, y: ty };
    // raddrizza: da ogni punto, il più lontano raggiungibile in linea retta senza costare di più
    const path = [pts[0]];
    for (let i = 0; i < pts.length - 1;) {
      let j = pts.length - 1;
      for (; j > i + 1; j--) {
        const direct = segCost(pts[i], pts[j]);
        if (direct === Infinity) continue;
        let via = 0; for (let q = i; q < j && via !== Infinity; q++) via += segCost(pts[q], pts[q + 1]);
        if (direct <= via + 1e-9) break;
      }
      path.push(pts[j]); i = j;
    }
    // avanza lungo il percorso finché c'è velocità
    let left = budget;
    const out = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], c = segCost(a, b);
      if (c <= left) { left -= c; out.push(b); continue; }
      const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / .05));
      let x = a.x, y = a.y;
      for (let k = 1; k <= n; k++) {
        const nx = a.x + (b.x - a.x) * k / n, ny = a.y + (b.y - a.y) * k / n, cc = segCost({ x, y }, { x: nx, y: ny });
        if (cc > left) break;
        left -= cc; x = nx; y = ny;
      }
      if (Math.hypot(x - a.x, y - a.y) > .01) out.push({ x, y });
      const end = out[out.length - 1];
      return Math.hypot(end.x - mx, end.y - my) < .05 ? null : { dx: end.x - mx, dy: end.y - my, left: 0, path: out, partial: true, around: true, near };
    }
    const end = out[out.length - 1];
    if (Math.hypot(end.x - mx, end.y - my) < .05) return null;
    return { dx: end.x - mx, dy: end.y - my, left, path: out, around: true, short: best !== goal, near };
  };

  // Costo (in frazioni di turno) di un tratto di strada per il gruppo
  function roadCost(G, us, a, b, road = true) {
    const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / .05));
    if (G.regni && !G.bat && (G.walls || []).length && DM.wallBlocker(G, us[0].o, a.x, a.y, b.x, b.y)) return Infinity;   // 👑 Regni: le mura della città si passano solo dalle Porte
    let cost = 0;
    for (let i = 0; i < n; i++) {
      const f = (i + .5) / n, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
      let s = Infinity;
      for (const u of us) s = Math.min(s, T[u.t].kind === 'land' ? DM.speedAt(G, u, x, y, road) : 0);
      if (s <= 0) return Infinity;
      cost += (L / n) / s;
    }
    return cost;
  }

  // Viaggio sulle strade da un edificio a un altro (passando dagli edifici collegati). Solo truppe di terra.
  // La rete: edifici ed estremità dei ponti, unite dalle strade; ogni ponte unisce le sue due estremità.
  // from: nodo di partenza (edificio o estremità di un ponte); senza from si parte da dove sta il gruppo:
  // sopra o vicino (entro 1 cm) a un proprio edificio collegato, oppure sopra una propria strada.
  // to.road: l'arrivo è un punto in mezzo a quella strada (Regni), non un edificio.
  // Se la mossa non basta per arrivare, il gruppo avanza lungo la strada e si ferma dove finisce la velocità (partial: true).
  DM.planRoad = function (G, us, from, to, budget = 1) {
    if (!to || us.some(u => T[u.t].kind !== 'land')) return null;
    if (from && from.id === to.id) return null;
    const o = us[0].o, [mx, my] = centroid(us), S = '@start';
    const dist = new Map(), prev = new Map(), todo = new Set();
    // i collegamenti del nodo di partenza (truppa dove si trova)
    const startLinks = [];
    if (from) { dist.set(from.id, 0); todo.add(from.id); }
    else {
      dist.set(S, 0); todo.add(S);
      G.sites.filter(z => z.o === o && Math.hypot(z.x - mx, z.y - my) <= 1).forEach(z => startLinks.push({ id: z.id, road: false }));
      G.bridges.filter(z => z.o === o).forEach(z => { const id = DM.bridgeId(G, z); [['1', z.x1, z.y1], ['2', z.x2, z.y2]].forEach(([e, x, y]) => { if (Math.hypot(x - mx, y - my) <= .35) startLinks.push({ id: 'b' + id + ':' + e, road: false }); }); });
      // sopra una strada: si può andare verso tutte e due le sue estremità
      G.roads.filter(r => r.o === o && DM.segD(mx, my, r) < .35).forEach(r => { startLinks.push({ id: r.a, road: true }, { id: r.b, road: true }); if (r === to.road) startLinks.push({ id: to.id, road: true }); });
    }
    const posOf = id => id === S ? { x: mx, y: my } : to.road && id === to.id ? { x: to.x, y: to.y } : DM.nodePos(G, id);
    const links = cur => {
      if (cur === S) return startLinks;
      const out = G.roads.filter(r => r.o === o && (r.a === cur || r.b === cur)).map(r => ({ id: r.a === cur ? r.b : r.a, road: true }));
      if (to.road && (to.road.a === cur || to.road.b === cur)) out.push({ id: to.id, road: true });
      if (typeof cur === 'string' && cur[0] === 'b') { const [bid, end] = cur.slice(1).split(':'); out.push({ id: 'b' + bid + ':' + (end === '1' ? '2' : '1'), road: false }); }
      return out;
    };
    while (todo.size) {
      let cur = null;
      todo.forEach(id => { if (cur === null || dist.get(id) < dist.get(cur)) cur = id; });
      todo.delete(cur);
      if (cur === to.id) break;
      const a = posOf(cur);
      if (!a) continue;
      links(cur).forEach(l => {
        const b = posOf(l.id);
        if (!b) return;
        const c = dist.get(cur) + roadCost(G, us, a, b, l.road);
        if (c < (dist.has(l.id) ? dist.get(l.id) : Infinity)) { dist.set(l.id, c); prev.set(l.id, { from: cur, road: l.road }); todo.add(l.id); }
      });
    }
    if (!dist.has(to.id) || dist.get(to.id) === Infinity) return null;
    // il percorso (nodi) dalla partenza all'arrivo
    const ids = [to.id];
    while (prev.has(ids[0])) ids.unshift(prev.get(ids[0]).from);
    if (!from && ids.length === 2 && !prev.get(to.id).road) return null;   // solo il passo dritto fino all'edificio: non è un viaggio su strada
    const pts = ids.map(posOf);
    if (dist.get(to.id) <= budget + 1e-9) return { dx: to.x - mx, dy: to.y - my, left: budget - dist.get(to.id), path: pts };
    // non basta: si avanza lungo il percorso finché c'è velocità
    let left = budget;
    const path = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], road = prev.get(ids[i]).road, c = roadCost(G, us, a, b, road);
      if (c <= left) { left -= c; path.push(b); continue; }
      // dentro questo tratto: a passettini di 0,05 cm
      const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / .05));
      let x = a.x, y = a.y;
      for (let k = 1; k <= n; k++) {
        const nx = a.x + (b.x - a.x) * k / n, ny = a.y + (b.y - a.y) * k / n, cc = roadCost(G, us, { x, y }, { x: nx, y: ny }, road);
        if (cc > left) break;
        left -= cc; x = nx; y = ny;
      }
      path.push({ x, y });
      break;
    }
    const end = path[path.length - 1];
    if (Math.hypot(end.x - mx, end.y - my) < .05) return null;
    return { dx: end.x - mx, dy: end.y - my, left: 0, path, partial: true };
  };
  DM.movesOf = A => Math.min(...A.map(v => DM.MOVES_PER_TURN[v.t] || 1));
  DM.movesLeft = (G, u) => { const A = DM.armyOf(G, u); return Math.max(0, DM.movesOf(A) - Math.max(...A.map(v => v.mc || 0))); };
  // 1 se può ancora muoversi (ogni mossa ha tutta la velocità), altrimenti 0
  DM.moveLeft = (G, u) => DM.armyOf(G, u).some(v => v.zz) ? 0 : DM.movesLeft(G, u) > 0 || DM.armyOf(G, u).every(v => v.free) ? 1 : 0;   // il Drago che dorme non si muove

  // Muove la truppa o l'esercito di u verso (tx, ty). Restituisce un messaggio.
  DM.moveUnit = function (G, u, tx, ty) {
    if (u.o !== G.p) return 'Non è una tua truppa.';
    if (u.carried) return 'È a bordo di un veicolo: prima falla scendere.';
    const A = DM.armyOf(G, u), again = A.some(v => v.m), budget = 1;
    const bonus = again && A.every(v => v.free);   // carta "sentiero nascosto": una mossa in più, che non conta
    if (A.some(v => v.stopR === G.round)) return 'Una frana blocca la strada: l’esercito resta fermo in questo turno.';
    if (again && !bonus && DM.movesOf(A) === 1) return 'Questa truppa ha già mosso in questo turno.';
    if (again && !bonus && !DM.movesLeft(G, u)) return 'Ha già fatto tutte le sue ' + DM.movesOf(A) + ' mosse di questo turno.';
    if (DM.frozenError && DM.frozenError(G, A)) return DM.frozenError(G, A);
    if (DM.sleepError && DM.sleepError(A)) return DM.sleepError(A);   // Medioevo: il Drago che dorme nella Tana
    // ogni mossa conta nel limite, anche la 2ª e la 3ª del Carro (tranne quella del "sentiero nascosto")
    if (!bonus && G.moved >= DM.moveLimit(G.round)) return 'Limite di movimento raggiunto: puoi muovere al massimo ' + DM.moveLimit(G.round) + ' truppe o eserciti.';
    const [mx, my] = centroid(A);
    const own = s => DM.canUseSite ? DM.canUseSite(G, G.p, s) : s.o === G.p;   // i tuoi edifici, quelli degli alleati e quelli col permesso
    let target = DM.siteNear(G, tx, ty, own)[0];
    // 4.3: l'Aereo Carro parte e atterra solo negli Aeroporti
    const plane = A.some(v => v.t === 'A');
    if (plane) {
      if (!G.sites.some(s => own(s) && s.k === 'aer' && Math.hypot(s.x - mx, s.y - my) <= .3)) return 'L’Aereo Carro parte solo da un Aeroporto tuo (o di un alleato, o col permesso).';
      target = DM.siteNear(G, tx, ty, s => own(s) && s.k === 'aer')[0];
      if (!target) return 'L’Aereo Carro atterra solo in un Aeroporto tuo (o di un alleato, o col permesso): tocca l’Aeroporto di arrivo.';
    }
    let plan = null;
    // viaggio sulla rete stradale: si parte da un edificio o dall'estremità di un ponte, si arriva a un altro
    const goal = plane ? null : (target ? { id: target.id, x: target.x, y: target.y } : DM.nodeNear(G, tx, ty));
    if (goal && G.roads.some(r => r.o === G.p)) plan = DM.planRoad(G, A, null, goal, budget);
    if (!plan) plan = DM.planStraight(G, A, target ? target.x : tx, target ? target.y : ty);
    // 👑 Regni: toccando un punto della propria strada (non solo un edificio) si viaggia sulla strada, se porta più vicino
    if (G.regni && !goal && !plane && !plan.path) {
      const r = G.roads.filter(z => z.o === G.p && DM.segD(tx, ty, z) < .25).sort((a, b) => DM.segD(tx, ty, a) - DM.segD(tx, ty, b))[0];
      if (r) {
        const lx = r.x2 - r.x1, ly = r.y2 - r.y1, f = Math.max(0, Math.min(1, ((tx - r.x1) * lx + (ty - r.y1) * ly) / (lx * lx + ly * ly || 1)));
        const P = DM.planRoad(G, A, null, { id: '@road', x: r.x1 + lx * f, y: r.y1 + ly * f, road: r }, budget);
        const far = p => Math.hypot(tx - mx - p.dx, ty - my - p.dy);
        if (P && far(P) < far(plan) - .05) plan = P;
      }
    }
    let { dx, dy } = plan;
    if (plane && Math.hypot(mx + dx - target.x, my + dy - target.y) > .05) return 'Aeroporto troppo lontano per un turno (' + DM.TROOPS.A.air + ' cm).';
    // trofeo "Muraglia": un muro ha fermato questo esercito (prima di arrivare dove voleva)
    if (plan.wall && DM.trophyEvent) DM.trophyEvent(G, 'wallStop', { o: plan.wall.o, army: A[0].o + ':' + (A[0].g ? 'g' + A[0].g : 'u' + A[0].id) });
    if (Math.hypot(dx, dy) < .05) return 'Non puoi muoverti verso quel punto.';
    if (A.some(v => T[v.t].kind === 'air' && 'ZI'.includes(DM.bAt(G, v.x + dx, v.y + dy) || ' '))) return 'Le truppe aeree non possono atterrare su Lavico o Banchisa.';
    // punti del percorso per prendere le terre di nessuno lungo la strada
    let pts = plan.path ? plan.path.map(s => [s.x - mx, s.y - my]) : [[dx, dy]];
    // una mina nemica lungo il percorso ferma l'esercito lì
    const mine = DM.mineOnPath && (G.mines || []).length ? DM.mineOnPath(G, A, mx, my, pts) : null;
    if (mine) { dx = mine.dx; dy = mine.dy; pts = mine.pts; if (plan.path) plan.path = null; }
    // per le animazioni: il percorso sulla strada (non si salva)
    G.lastPath = plan.path ? { ids: A.map(v => v.id), pts: plan.path.map(s => [s.x, s.y]), off: Object.fromEntries(A.map(v => [v.id, [v.x - mx, v.y - my]])) } : null;
    // Classico: i biomi in cui entra (Montagna, Alta montagna, fiumi e laghi) fanno pescare una carta
    const entered = DM.isClassic && DM.isClassic() ? DM.biomesEntered(G, A, mx, my, pts) : DM.mountainCards && DM.mountainCards(G) ? DM.biomesEntered(G, A, mx, my, pts).filter(b => b === 'A') : [];   // negli scenari con le carte della montagna: solo l'Alta montagna
    A.forEach(v => {
      // per annullare l'ultima mossa (anche la seconda o la terza di un Carro)
      v.prev = (v.prev || []).concat([[v.x, v.y, v.cl || []]]); v.cl = []; v.px = v.x; v.py = v.y;
      let ox = 0, oy = 0;
      pts.forEach(([qx, qy]) => {
        const n = Math.max(1, Math.ceil(Math.hypot(qx - ox, qy - oy) / .5));
        for (let i = 1; i <= n; i++) v.cl.push(...DM.claim(G, v.o, v.px + ox + (qx - ox) * i / n, v.py + oy + (qy - oy) * i / n));
        ox = qx; oy = qy;
      });
      v.x += dx; v.y += dy; v.m = true; if (bonus) delete v.free; else v.mc = (v.mc || 0) + 1;
    });
    if (!bonus) G.moved++;
    DM.syncCarried(G);
    const boom = mine ? DM.explodeMine(G, mine.m, A) : '';
    const cards = entered.length ? DM.biomeCards(G, A.filter(v => G.units.includes(v)), entered) : '';
    const n = DM.movesLeft(G, u), more = DM.movesOf(A) > 1 ? (n ? ' Può muoversi ancora ' + (n > 1 ? n + ' volte' : '1 volta') + ' in questo turno.' : ' Mosse finite per questo turno.') : '';
    const said = plan.around ? (plan.partial ? 'Gira intorno agli ostacoli: si ferma qui (velocità esaurita), il prossimo turno continua.' : plan.short ? 'Gira intorno agli ostacoli e si ferma il più vicino possibile al punto scelto.' : 'Mossa completata, girando intorno agli ostacoli.')
      : plan.path ? (plan.partial ? 'In viaggio sulla strada: si ferma qui, il prossimo turno continua.' : 'Viaggio sulla strada completato (' + (plan.path.length - 1) + ' tratti).') : plan.left > .01 ? 'Mossa completata.' : 'Mossa completata: velocità esaurita.';
    const gold = DM.checkTreasures ? DM.checkTreasures(G) : '';   // Polvere da sparo: i tesori
    const wake = DM.dragonWake ? DM.dragonWake(G, G.p) : '';   // Medioevo: un Mago entra nella Tana del Drago
    return said + more + boom + cards + gold + wake;
  };

  DM.undoMove = function (G, u) {
    if (!u || !u.m || u.o !== G.p) return 'Seleziona una truppa che hai appena mosso.';
    const A = DM.armyOf(G, u);
    if (A.some(v => v.s)) return 'Ha già sparato dopo la mossa: non si può annullare.';
    if (A.some(v => v.card)) return 'Hai pescato una carta: questa mossa non si può annullare.';
    if (A.some(v => v.woke)) return 'Il Drago si è svegliato: questa mossa non si può annullare.';
    A.forEach(v => {
      (v.cl || []).forEach(i => { G.terr[i] = -1; });
      const p = (v.prev || []).pop() || [v.px, v.py, []];
      v.x = p[0]; v.y = p[1]; v.cl = p[2]; v.mc = Math.max(0, (v.mc || 1) - 1);
      v.m = !!(v.prev && v.prev.length);   // un Carro torna alla mossa precedente; altrimenti come se non avesse mosso
    });
    G.moved = Math.max(0, G.moved - 1);
    DM.syncCarried(G);
    return 'Mossa annullata, anche i territori presi con quella mossa.';
  };

  // ---- Eserciti (5) ----
  DM.compatible = (a, b) => a !== 'U' && b !== 'U' && compatible0(a, b);   // il sottomarino va sempre da solo
  // le truppe di terra e le navi non stanno nello stesso esercito
  const compatible0 = (a, b) => !(T[a] && T[b] && ((T[a].kind === 'land' && T[b].kind === 'sea') || (T[a].kind === 'sea' && T[b].kind === 'land'))) && !((a === 'N' && 'STCA'.includes(b)) || (b === 'N' && 'STCA'.includes(a)) ||
    (a === 'X' && 'STC'.includes(b)) || (b === 'X' && 'STC'.includes(a)));
  DM.armyPts = us => {
    const t = us.some(u => u.t === 'N' || u.t === 'X' || (T[u.t] && T[u.t].kind === 'sea')) ? DM.FLEET_PTS : DM.LAND_PTS;
    return us.reduce((s, u) => s + (t[u.t] || 0), 0);
  };
  // Controlla se u può aggiungersi alla scelta pick. Restituisce '' se va bene.
  DM.pickError = function (G, pick, u) {
    if (!u || u.o !== G.p) return 'Tocca una tua truppa.';
    if (u.g) return 'Questa truppa è già in un esercito: scioglilo prima.';
    if (u.m) return 'Questa truppa ha già mosso.';
    if (u.carried) return 'È a bordo di un veicolo.';
    if (u.zz) return 'Il Drago dorme nella Tana.';
    if (pick.includes(u)) return 'Già scelta.';
    if (pick.length && Math.hypot(u.x - pick[0].x, u.y - pick[0].y) > 1) return 'Troppo lontana: serve entro 1 cm dalla prima.';
    if (pick.some(q => !DM.compatible(u.t, q.t))) return DM.trName(u.t, u.o) + ' non può stare con queste truppe.';
    if (DM.armyPts(pick.concat(u)) > DM.ARMY_MAX) return 'Tetto di 100 punti superato.';
    return '';
  };
  DM.formArmy = function (G, pick) {
    if (pick.length < 2) return { err: 'Servono almeno 2 truppe.' };
    const pos = pick.find(a => pick.every(u => DM.canStand(G, u.t, a.x, a.y, u.o)));
    if (!pos) return { err: 'Le truppe non possono stare tutte nello stesso punto (terreno non valido).' };
    const g = ++G.gid, used = G.units.filter(u => u.o === G.p && u.g).map(u => u.an);
    let n = 1;
    while (used.includes(n)) n++;
    const px = pos.x, py = pos.y;
    pick.forEach(u => { u.g = g; u.an = n; u.x = u.px = px; u.y = u.py = py; });
    DM.syncCarried(G);
    return { msg: 'Esercito ' + n + ' formato (' + pick.length + ' truppe).', g };
  };
  DM.leaveArmy = function (G, u) {
    if (!u || !u.g || u.o !== G.p) return 'Non è in un tuo esercito.';
    if (u.m) return 'L’esercito ha già mosso: la truppa può uscire dal prossimo turno.';
    const g = u.g, an = u.an;
    u.g = 0; u.an = 0;
    const rest = G.units.filter(v => v.g === g);
    if (rest.length < 2) { rest.forEach(v => { v.g = 0; v.an = 0; }); return 'Esercito ' + an + ' sciolto.'; }
    const spot = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [u.x + Math.cos(i * .785) * .8, u.y + Math.sin(i * .785) * .8]).find(q => DM.canStand(G, u.t, q[0], q[1], u.o));
    if (spot) { u.x = u.px = spot[0]; u.y = u.py = spot[1]; DM.syncCarried(G); }
    return DM.trName(u.t, u.o) + ' ha lasciato l’esercito ' + an + '.';
  };
  DM.composition = us => {
    const c = {};
    us.forEach(u => { const n = DM.trName(u.t, u.o); c[n] = (c[n] || 0) + 1; });
    return Object.entries(c).map(e => e[1] + '× ' + e[0]).join(', ');
  };

  // Schierare una truppa dalla riserva (vicino a Capitale/Città/Accampamento; navi nel Porto; Aereo Carro nell'Aeroporto)
  DM.deploy = function (G, t, x, y) {
    const q = DM.cur(G);
    if (!(q.res[t] > 0)) return 'Non hai ' + DM.trName(t) + ' in riserva.';
    const kinds = T[t].kind === 'sea' ? ['porto'] : t === 'A' || T[t].base ? ['aer'] : T[t].lair ? [T[t].lair] : t === 'E' ? ['cap', 'citta', 'acc', 'aer'] : ['cap', 'citta', 'acc'];
    const inside = T[t].kind === 'sea' || t === 'A' || !!T[t].base;   // Regni: anche Caccia e Bombardiere nascono dentro l'Aeroporto
    // distanza: dentro Porto/Aeroporto per navi e Aereo Carro; 2 cm dalla Capitale; 1 cm da Città, Accampamenti (e Aeroporti per l'Elicottero)
    const use = z => DM.canUseSite ? DM.canUseSite(G, G.p, z) : z.o === G.p;   // anche negli edifici degli alleati (e col permesso)
    let s = G.sites.filter(z => use(z) && kinds.includes(z.k) && Math.hypot(z.x - x, z.y - y) <= (inside ? G.tapR : DM.SPAWN_R[z.k] || 1))
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    // 8.1: sui fiumi il Porto non serve se c'è una tua Città entro 1 cm
    const river = !s && T[t].kind === 'sea' && DM.bAt(G, x, y) === 'F' && G.sites.some(z => z.o === G.p && (z.k === 'cap' || z.k === 'citta') && Math.hypot(z.x - x, z.y - y) <= 1);
    if (!s && !river) return T[t].kind === 'sea' ? 'Le navi nascono dentro un tuo Porto (sui fiumi basta una tua Città entro 1 cm).' : t === 'A' || T[t].base ? DM.trName(t) + ' nasce dentro un tuo Aeroporto: tocca l’Aeroporto.' : 'Troppo lontano: massimo 2 cm dalla Capitale, 1 cm da Città e Accampamenti.';
    if (s && inside) { x = s.x; y = s.y; }
    if (!DM.canStand(G, t, x, y)) return 'Terreno non valido per ' + DM.trName(t) + '.';
    if (T[t].kind === 'air' && 'ZI'.includes(DM.bAt(G, x, y))) return 'Le truppe aeree non possono atterrare su Lavico o Banchisa.';
    DM.addUnit(G, t, G.p, x, y);
    DM.claim(G, G.p, x, y);
    q.res[t]--;
    return DM.trName(t) + ' ' + DM.agr(t, G.p, 'schierat') + '.';
  };
})(globalThis.DM = globalThis.DM || {});
