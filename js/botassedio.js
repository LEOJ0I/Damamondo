// Damamondo – 🧪 👑 Regni: 🤖 i bot negli assedi (passo 5, deciso il 23 dicembre).
// Chi attacca: parte verso una città murata solo se è abbastanza più forte di chi la difende (Facile mai); tutti aprono lo
// stesso varco (di solito una Porta, che ha metà vita); chi tira da vicino va avanti, chi tira da lontano resta dietro; dentro
// la città tiene la piazza e, se ci sono ancora difensori, tira anche al Municipio. Se sta perdendo si ritira e per un po' non torna.
// Chi difende: entra nell'assedio, sta dalla parte del nemico dietro le sue mura, sale sulle Torri, tiene uno nella piazza quando
// c'è un varco, compra truppe in città e (Difficile) chiama gli eserciti vicini. Dopo ricompra il Municipio e rifà le rovine.
// Usa solo quello che può fare anche una persona (DM.rsEnter, DM.rsMove, DM.rsShoot, DM.rsClimb…): 1 mossa per entrare, poi
// 20 mosse e 20 spari. Nessun DOM qui. Il turno vero e proprio sta in js/bot.js, che chiama DM.botAssedio.
(function (DM) {
  'use strict';
  const T = () => DM.TROOPS;
  const on = G => !!(G && G.regni && !G.bat && G.phase === 'play' && DM.rsEnter);
  // ratio: quante volte più forte deve essere per attaccare; floor: la forza minima; flee: sotto quale parte della forza nemica
  // si ritira; sieges: quanti assedi insieme (attaccando); towers: Torri per città; help: da quanto lontano (cm) arrivano gli
  // aiuti; buys: truppe comprate a turno in una città assediata
  const LV = DM.BOT_ASSEDI = {
    facile: { atk: 0, ratio: Infinity, floor: Infinity, flee: 1, sieges: 0, towers: 0, help: 0, buys: 1 },
    normale: { atk: 1, ratio: 2, floor: 700, flee: .35, sieges: 1, towers: 2, help: 6, buys: 2 },
    difficile: { atk: 1, ratio: 1.3, floor: 500, flee: .6, sieges: 2, towers: 4, help: 14, buys: 3 }
  };
  const REST = 10, LONG = 25;   // giri prima di riprovarci dopo una ritirata; dopo quanti giri un assedio che non va avanti si lascia
  const CELL = .03;
  const isCity = s => s && (s.k === 'cap' || s.k === 'citta');
  const isLand = u => T()[u.t] && T()[u.t].kind === 'land';
  const d2 = (a, x, y) => Math.hypot(a.x - x, a.y - y);
  // la forza di una truppa: vita e danno insieme (un Soldato 84, un Carrarmato 2.739)
  const pow = DM.botPow = u => Math.sqrt(Math.max(0, u.hp) * (T()[u.t].dmg || 0));
  const sum = L => L.reduce((t, u) => t + pow(u), 0);

  // X: quello che serve da js/bot.js (attempt, say, roadMove, netOf, foe, visible, wants)
  DM.botAssedio = function (G, o, X) {
    if (!on(G)) return null;
    const { attempt, say, roadMove, netOf, foe, visible } = X, V = LV[(G.bots || [])[o]] || LV.normale, q = G.players[o], who = G.names[o];
    const mineS = () => G.sites.filter(s => s.o === o && isCity(s));
    const near = (s, f, d) => G.units.filter(u => !u.carried && isLand(u) && f(u) && DM.rsEdge(G, s, u.x, u.y) <= d);
    const wallN = () => (G.walls || []).length + ':' + G.sites.length + ':' + (G.sieges || []).length;
    // le città nemiche murate (si rifà la lista solo quando cambia qualcosa)
    let memo = null;
    const forts = () => { const k = wallN(); if (!memo || memo.k !== k) memo = { k, L: G.sites.filter(z => isCity(z) && !z.ab && foe(z) && DM.cityWalled(G, z)) }; return memo.L; };
    const guards = s => near(s, u => u.o === s.o && visible(u), DM.RS.zone);   // (entrano nell'assedio tutti quelli entro 3 cm)

    // il danno che questo gruppo fa in un turno a un pezzo di mura: chi tira da vicino ci arriva in pochi (6). L'Officina
    // ripara 200 di vita a giro: senza niente di forte (un Carrarmato, un Lanciarazzi) i soli Soldati non aprono il varco
    const far = u => T()[u.t].range / DM.RS.K > .09, hurtW = u => (T()[u.t].dmg || 0) * (T()[u.t].siege || 1);
    const breach = (L, s) => L.filter(far).reduce((t, u) => t + hurtW(u), 0) + L.filter(u => !far(u)).slice(0, 6).reduce((t, u) => t + hurtW(u), 0) - 200 * (DM.cityCount ? DM.cityCount(G, s, 'officina') : 0);
    // --- si può attaccare la città murata s con l'esercito A? ---
    function ok(s, A) {
      if (!V.atk || (q.asNo && q.asNo[s.id] > G.round)) return false;
      const S = DM.rsOfCity(G, s);
      if (S && S.att !== o) return false;   // è già l'assedio di un altro
      if (!S && (G.sieges || []).filter(z => z.att === o).length >= V.sieges) return false;
      const me = A[0], pal = G.units.filter(u => u.o === o && !u.carried && isLand(u) && !A.includes(u) && (S && u.sg === S.id || (!u.sg && u.g && d2(u, me.x, me.y) <= 4)));
      const need = Math.max(V.floor, V.ratio * sum(guards(s)));
      return breach(A.concat(pal), s) >= 350 && sum(A) + sum(pal) >= need && (!!S || sum(A) >= need * .7);   // (chi comincia non può essere un soldato solo)
    }
    // andare a (x, y) farebbe cominciare un assedio che non conviene?
    function bad(A, x, y) {
      if (!A.some(isLand)) return false;
      const Z = DM.RS.zone;
      if (forts().some(s => DM.rsEdge(G, s, x, y) <= Z && !A.every(u => u.rsNo === s.id) && !ok(s, A))) return true;
      return (G.sieges || []).some(S => { const s = DM.rsCity(G, S); return s && !DM.rsSide(G, S, o) && DM.rsEdge(G, s, x, y) <= Z && !A.some(u => DM.rsEdge(G, s, u.x, u.y) <= Z); });
    }

    // --- la strada dentro l'assedio: una griglia fitta dal Municipio in fuori; un pezzo di mura si passa pagando quanto ci vuole a romperlo ---
    function grid(S, s, L) {
      const h = DM.hallOf(s), H = DM.cityR(s, G) + .55, N = Math.ceil(2 * H / CELL), x0 = h[0] - N * CELL / 2, y0 = h[1] - N * CELL / 2;
      const at = c => [x0 + (c % N + .5) * CELL, y0 + (Math.floor(c / N) + .5) * CELL];
      const cell = (x, y) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((y - y0) / CELL); return i >= 0 && j >= 0 && i < N && j < N ? j * N + i : -1; };
      const free = new Int8Array(N * N).fill(-1), can = c => { if (free[c] < 0) { const p = at(c); free[c] = DM.canStand(G, 'S', p[0], p[1], o) ? 1 : 0; } return free[c] === 1; };
      // quali passi attraversano un pezzo di mura nemico
      const W = (G.walls || []).filter(w => w.o !== o && !(DM.allied && DM.allied(G, o, w.o)) && Math.hypot(w.x - h[0], w.y - h[1]) < H + .1), cut = new Map(), DD = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      W.forEach(w => {
        const i0 = Math.floor((Math.min(w.x1, w.x2) - x0) / CELL) - 1, i1 = Math.floor((Math.max(w.x1, w.x2) - x0) / CELL) + 1, j0 = Math.floor((Math.min(w.y1, w.y2) - y0) / CELL) - 1, j1 = Math.floor((Math.max(w.y1, w.y2) - y0) / CELL) + 1;
        for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
          const a = at(j * N + i);
          DD.forEach(([dx, dy], k) => { if (DM.segCross(a[0], a[1], a[0] + dx * CELL, a[1] + dy * CELL, w.x1, w.y1, w.x2, w.y2)) cut.set((j * N + i) * 8 + k, w); });
        }
      });
      const hit = Math.max(70, breach(L, s));
      function run(only) {
        const D = new Float64Array(N * N).fill(Infinity), prev = new Int32Array(N * N).fill(-1), via = new Int8Array(N * N).fill(-1), done = new Uint8Array(N * N), B = [];
        const push = (d, c) => { const k = Math.floor(d / CELL); (B[k] = B[k] || []).push(c); };
        const c0 = cell(h[0], h[1]); D[c0] = 0; push(0, c0);
        for (let k = 0; k < B.length; k++) for (let z = 0; B[k] && z < B[k].length; z++) {
          const c = B[k][z]; if (done[c]) continue; done[c] = 1;
          const i = c % N, j = Math.floor(c / N);
          for (let e = 0; e < 8; e++) {
            const a = i + DD[e][0], b = j + DD[e][1]; if (a < 0 || b < 0 || a >= N || b >= N) continue;
            const n = b * N + a; if (done[n] || !can(n)) continue;
            const w = cut.get(c * 8 + e) || cut.get(n * 8 + (e ^ (e < 4 ? 1 : 3)));
            const d = D[c] + CELL * (e < 4 ? 1 : 1.414) + (!w ? 0 : w === only ? .01 : (.1 + .1 * Math.ceil(w.hp / hit)) * (only ? 5 : 1));
            if (d < D[n]) { D[n] = d; prev[n] = c; via[n] = e; push(d, n); }
          }
        }
        // la strada da u al Municipio: i punti, e il primo pezzo di mura da rompere
        const go = u => {
          let c = cell(u.x, u.y);
          if (c < 0) { const f = (H - .06) / d2(u, h[0], h[1]); c = cell(h[0] + (u.x - h[0]) * f, h[1] + (u.y - h[1]) * f); }
          if (c >= 0 && !(D[c] < Infinity)) { let b = -1; for (let r = 1; r < 4 && b < 0; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const n = c + y * N + x; if (n >= 0 && n < N * N && D[n] < Infinity && (b < 0 || D[n] < D[b])) b = n; } c = b; }
          if (c < 0) return null;
          const P = [at(c)]; let w = null, wi = -1;
          for (let k = 0; k < 900 && prev[c] >= 0; k++) {
            const p = prev[c], e = via[c], x = cut.get(p * 8 + e) || cut.get(c * 8 + (e ^ (e < 4 ? 1 : 3)));
            if (x && !w) { w = x; wi = P.length; }
            c = p; P.push(at(c));
          }
          return { P, w, wi };
        };
        go.far = (x, y) => { const c = cell(x, y); return c < 0 ? Infinity : D[c]; };   // quanta strada manca da lì al Municipio
        return go;
      }
      return { h, run };
    }

    // --- sparare: quanto vale ogni bersaglio per u da (x, y) ---
    // C: { E: nemici, W: il pezzo da rompere, hall: la città se si tira al Municipio, near: solo le mura di questa città (per fare prima) }
    function shot(u, C, x, y, rg) {
      const t = T()[u.t]; if (!t.dmg) return null;
      const st = DM.stat(G, u)[0], min = (t.minRange || 0) / DM.RS.K;
      let best = null, bv = 0;
      const put = (v, tg) => { if (v > bv) { bv = v; best = tg; } };
      for (const e of C.E) {
        if (e.hp <= 0) continue;
        const d = d2(e, x, y); if (d > rg || d < min || t.siegeOnly || !DM.canHit(u, e)) continue;
        const wall = !t.siege && DM.wallBetween(C.near, o, x, y, e.x, e.y);
        if (wall && t.melee) continue;
        let g = st * (DM.hitMul ? DM.hitMul(G, u, e) : 1); if (T()[e.t].armor && !t.bolt) g *= T()[e.t].armor; if (wall) g /= 2;
        const f = Math.min(1, g / e.hp);
        put(f * Math.max(40, pow(e)) * (f >= 1 ? 1.4 : 1) * (d2(e, C.h[0], C.h[1]) < .13 ? 2 : 1), { u: e });
      }
      if (C.W && C.W.hp > 0 && DM.segD(x, y, C.W) <= rg && DM.segD(x, y, C.W) >= min) put(1500 * Math.min(1, st * (t.siege || 1) / C.W.hp), { w: C.W });
      // chi non ha altro da colpire allarga il varco (o ne comincia un altro)
      if (!best && C.walls) for (const w of C.near.walls) if (w.cw === C.s.id && w.o === C.s.o && DM.segD(x, y, w) <= rg && DM.segD(x, y, w) >= min) put(5 + 5 * (1 - w.hp / w.mx) + (w.gate ? 3 : 0), { w });
      if (C.hall && !C.hall.ab && C.hall.hp > 0) { const d = Math.max(0, d2({ x: C.h[0], y: C.h[1] }, x, y) - DM.RS.hallR); if (d <= rg && d >= min) put(3000 * st * (t.siege || 1) / C.hall.hp + 1, { s: C.hall }); }
      return best ? { v: bv, tg: best } : null;
    }
    const alive = u => G.units.includes(u) && u.sg;
    const ctx = (S, s, extra) => {
      const h = DM.hallOf(s), H = DM.cityR(s, G) + 1;
      return Object.assign({ S, s, h, E: G.units.filter(u => foe(u) && !u.carried && visible(u) && (u.sg === S.id || (DM.rsEdge(G, s, u.x, u.y) <= 1 && !u.sg))), near: Object.assign({}, G, { walls: (G.walls || []).filter(w => Math.hypot(w.x - h[0], w.y - h[1]) < H) }) }, extra);
    };
    function fire(u, C, R) {
      if (!alive(u) || u.zs === G.round || C.S.sh[o] <= 0) return false;
      const z = shot(u, C, u.x, u.y, DM.rsRange(G, u)); if (!z) return false;
      const e = z.tg.u, w = z.tg.w, gate = w && w.gate, r = DM.rsShoot(G, u, z.tg);
      if (!r.msg) return false;
      if (w && w.id === C.S.bq) C.S.bt = G.round;
      R.shots++;
      if (e && !G.units.includes(e)) { R.kills++; C.E = C.E.filter(v => v !== e); }
      if (w && !(G.walls || []).includes(w)) { R.broke.push(gate ? 'la Porta' : w.tower ? 'una Torre' : 'le mura'); C.near.walls = C.near.walls.filter(v => v !== w); C.W = null; }
      if (z.tg.s && z.tg.s.ab) R.razed = true;
      return true;
    }
    // un passo verso p (o lì vicino, se c'è già qualcuno)
    function step(u, pts, R) {
      const r = DM.rsReach(G, u) * .999;
      for (const [x, y] of pts) for (let k = 0; k < 9; k++) {
        const a = k * .7854, px = x + (k ? Math.cos(a) * .046 : 0), py = y + (k ? Math.sin(a) * .046 : 0);
        if (Math.hypot(px - u.x, py - u.y) > r) continue;
        const z = DM.rsMove(G, u, px, py); if (z.msg) { R.moves++; return true; }
      }
      return false;
    }

    // --- un turno di attacco ---
    function* attack(S, s, R) {
      const L = DM.rsUnits(G, S, o).filter(u => T()[u.t].dmg > 0).sort((a, b) => pow(b) - pow(a)), C = ctx(S, s, { W: null, walls: true });
      for (let wave = 0; wave < 3 && !R.razed && alive(L.find(alive) || {}); wave++) {
        const F = grid(S, s, L), go0 = F.run(null), votes = new Map();
        let W = (G.walls || []).find(w => w.id === S.bw && w.o === s.o) || null;
        // il pezzo scelto non lo tocca nessuno da 2 turni (non ci si arriva): se ne prende uno che hanno a tiro in tanti
        if (W && !wave) {
          if (S.bq !== W.id) { S.bq = W.id; S.bt = G.round; }
          if (G.round - S.bt >= 2) {
            const near = w => L.filter(u => alive(u) && DM.segD(u.x, u.y, w) <= DM.rsRange(G, u) + DM.rsReach(G, u) * .5).slice(0, 8).reduce((t, u) => t + hurtW(u), 0);
            const Q = C.near.walls.filter(w => w.cw === s.id && w.o === s.o).map(w => [near(w) * (w.gate ? 1.3 : 1) / Math.max(300, w.hp), w]).sort((a, b) => b[0] - a[0])[0];
            if (Q && Q[0] > 0) { W = Q[1]; S.bq = W.id; S.bt = G.round; }
          }
        }
        if (!W) { L.filter(alive).forEach(u => { const p = go0(u); if (p && p.w) votes.set(p.w, (votes.get(p.w) || 0) + pow(u)); }); W = [...votes].sort((a, b) => b[1] - a[1]).map(z => z[0])[0] || null; }
        // il varco c'è già per chi conta di più? allora non si rompe altro
        const open = L.filter(alive).filter(u => { const p = go0(u); return p && !p.w; });
        if (W && sum(open) > sum(L.filter(alive)) * .5) W = null;
        S.bw = W ? W.id : 0; C.W = W; if (!W) S.op = 1;
        const go = W ? F.run(W) : go0, D = sum(C.E.filter(e => DM.rsEdge(G, s, e.x, e.y) < .3));
        C.hall = !W && D > sum(L.filter(alive)) * .15 || G.round - S.r0 > 14 ? s : null;   // ancora difensori: si tira anche al Municipio
        const w0 = C.W;
        L.forEach(u => fire(u, C, R)); yield 0;
        // si muovono prima i più robusti (fanno da scudo), poi chi è più avanti; chi tira da vicino va nella piazza, gli altri si
        // fermano dove arrivano a tirare. Si gira intorno a chi è fermo: ognuno va nel posto libero con meno strada davanti
        const PR = DM.PLAZA_R[s.k] || .1, short = u => DM.rsRange(G, u) <= .11, inPl = C.E.some(e => d2(e, F.h[0], F.h[1]) < PR + .02), big = u => u.hp >= 1000 ? 1 : 0;
        for (const u of L.filter(alive).sort((a, b) => (big(b) - big(a)) || d2(a, F.h[0], F.h[1]) - d2(b, F.h[0], F.h[1]))) {
          if (S.mv[o] <= 0) break;
          if (u.zm === G.round) continue;
          const rg = DM.rsRange(G, u), reach = DM.rsReach(G, u) * .98, dh = d2(u, F.h[0], F.h[1]), tgW = C.W && C.W === w0 ? C.W : null, keepW = tgW ? Math.max(.05, rg * .85) : 0;
          if (tgW ? DM.segD(u.x, u.y, tgW) <= keepW : dh < (inPl ? .06 : PR) || (!short(u) && C.E.length && dh <= rg * .8)) continue;   // è già al suo posto
          const far0 = go.far(u.x, u.y), O = [], put = (x, y) => { const f = go.far(x, y); if (f < far0 - .008 && Math.hypot(x - u.x, y - u.y) <= reach && (!tgW || DM.segD(x, y, tgW) > .03)) O.push([f, x, y]); };
          for (const f of [1, .7, .4]) for (let k = 0; k < 16; k++) put(u.x + Math.cos(k * .3927) * reach * f, u.y + Math.sin(k * .3927) * reach * f);
          if (!(far0 < Infinity)) { const d = Math.max(.001, dh); O.push([0, u.x + (F.h[0] - u.x) * Math.min(1, reach / d), u.y + (F.h[1] - u.y) * Math.min(1, reach / d)]); }   // da più lontano della griglia: dritto
          O.sort((a, b) => a[0] - b[0]);
          for (const [, x, y] of O.slice(0, 24)) if (DM.rsMove(G, u, x, y).msg) { R.moves++; break; }
        }
        yield 0;
        const n0 = R.shots + R.moves; L.forEach(u => fire(u, C, R)); yield 0;
        if (R.shots + R.moves === n0 && w0 === C.W || S.sh[o] <= 0 && S.mv[o] <= 0 || !L.some(u => alive(u) && (u.zm !== G.round || u.zs !== G.round))) break;
      }
      R.plaza = G.sieges.includes(S) && DM.rsPlazaHold(G, S, o);
    }

    // --- un turno di difesa ---
    function* defend(S, s, R) {
      const L = DM.rsUnits(G, S, o).sort((a, b) => pow(b) - pow(a)), C = ctx(S, s, {}), h = C.h, PR = DM.PLAZA_R[s.k] || .1;
      if (!C.E.length) return;
      const ex = C.E.reduce((t, e) => t + e.x, 0) / C.E.length, ey = C.E.reduce((t, e) => t + e.y, 0) / C.E.length, an = Math.atan2(ey - h[1], ex - h[0]);
      const post = [h[0] + Math.cos(an) * DM.cityR(s, G) * .5, h[1] + Math.sin(an) * DM.cityR(s, G) * .5];
      const inP = u => d2(u, h[0], h[1]) <= PR, foeNear = C.E.some(e => d2(e, h[0], h[1]) < DM.cityR(s, G) * .8);
      const foeIn = C.E.some(inP), open = foeNear || !DM.cityWalled(G, s);
      // quanto fa male stare in (x, y): il danno dei nemici che ci arrivano (dietro le mura metà)
      const hurt = (u, x, y) => { let d = 0; for (const e of C.E) if (d2(e, x, y) <= DM.rsRange(G, e) + .02) d += T()[e.t].dmg * (DM.wallBetween(C.near, e.o, e.x, e.y, x, y) ? .5 : 1); return Math.min(1, d / Math.max(1, u.hp)); };
      // la guardia della piazza: con un varco aperto uno ci sta sempre (finché c'è lui la piazza non si perde)
      const keeper = open ? L.filter(alive).sort((a, b) => (inP(b) - inP(a)) || d2(a, h[0], h[1]) - d2(b, h[0], h[1]) || b.hp - a.hp)[0] : null;
      L.forEach(u => { if (foeIn) fire(u, C, R); }); yield 0;
      for (const u of L.filter(alive)) {
        if (S.mv[o] <= 0) break;
        if (u.zm === G.round || u.tw && u.hp > 0) continue;
        const reach = DM.rsReach(G, u), rg = DM.rsRange(G, u), pw = Math.max(40, pow(u)), rush = u === keeper || foeIn;
        if (rush) {
          if (inP(u) && !foeIn) continue;
          const d = d2(u, h[0], h[1]), f = Math.min(1, reach * .98 / Math.max(.001, d));
          if (d > .03 && step(u, [[u.x + (h[0] - u.x) * f, u.y + (h[1] - u.y) * f], [u.x + (h[0] - u.x) * f * .6, u.y + (h[1] - u.y) * f * .6]], R)) continue;
          if (u === keeper) continue;
        }
        if (!DM.rsClimbError(G, u)) {   // 🗼 sulla Torre si tira il doppio più lontano
          const w = DM.rsTowerNear(G, u), a = shot(u, C, w.x, w.y, rg * 2), b = shot(u, C, u.x, u.y, rg);
          if (a && (!b || a.v >= b.v) && w.hp > w.mx * .3 && DM.rsClimb(G, u).msg) { R.moves++; R.tower++; continue; }
        }
        const tw = !T()[u.t].melee && (G.walls || []).filter(w => w.tower && w.cw === s.id && w.o === o && !G.units.some(v => v.tw === w.id)).sort((a, b) => d2(a, ex, ey) - d2(b, ex, ey))[0];
        const P = tw ? [tw.x + (h[0] - tw.x) * .06, tw.y + (h[1] - tw.y) * .06] : post;
        const val = (x, y) => { const z = u.zs === G.round ? null : shot(u, C, x, y, rg); return (z ? z.v : 0) - hurt(u, x, y) * pw * .7 - Math.hypot(x - P[0], y - P[1]) * pw * .8; };
        const O = [[val(u.x, u.y) + pw * .02, null]];
        for (const f of [1, .55]) for (let k = 0; k < 12; k++) {
          const x = u.x + Math.cos(k * .5236) * reach * f * .98, y = u.y + Math.sin(k * .5236) * reach * f * .98;
          if (DM.wallBlocker(C.near, o, u.x, u.y, x, y) || (DM.inCity(G, s, u.x, u.y) && !DM.inCity(G, s, x, y))) continue;   // dalla città non si esce
          O.push([val(x, y), [x, y]]);
        }
        O.sort((a, b) => b[0] - a[0]);
        for (const [, p] of O.slice(0, 4)) if (!p || step(u, [p], R)) break;
      }
      yield 0;
      L.forEach(u => fire(u, C, R)); yield 0;
    }

    const cityName = s => DM.rsName(G, s);
    const list = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1] : L[0];
    // --- tutti i suoi assedi, uno per volta: entra, combatte, un messaggio solo (di più se dall'altra parte c'è una persona) ---
    const done = new Set();
    function* run() {
      for (const S of (G.sieges || []).slice()) {
        const s = DM.rsCity(G, S);
        if (!s || !G.sieges.includes(S) || done.has(S.id) || !DM.rsSide(G, S, o)) continue;
        const def = S.def === o, at = [s.x, s.y], name = cityName(s);
        if (!def) {
          const me = DM.rsUnits(G, S, o); if (!me.length) continue;
          const aP = sum(me), dP = sum(guards(s)), hold = S.pz && S.pz[o] > 0;
          if (!foe(s) || !V.atk || (!hold && (aP < V.flee * dP || aP < 150 || G.round - S.r0 > LONG || (!S.op && breach(me, s) < 350 && (G.round - S.r0 > 9 || aP < V.floor * .7))))) {
            const r = DM.rsRetreat(G, S);
            if (r.msg) { done.add(S.id); (q.asNo = q.asNo || {})[s.id] = G.round + REST; yield say({ msg: '🏳️ ' + who + ' si ritira dall’assedio di ' + name + '.' }, 'act', at, { siege: S.c, side: [S.att, S.def] }); }
            continue;
          }
        } else if (!G.units.some(u => u.sg === S.id && foe(u))) continue;   // (con chi attacca adesso c'è la pace)
        if (DM.rsEnter(G, S).err) continue;
        done.add(S.id);
        const R = { moves: 0, shots: 0, kills: 0, tower: 0, broke: [], razed: false, plaza: false }, X1 = { siege: S.c, side: [S.att, S.def] };
        const human = [S.att, S.def].concat(S.th || []).some(p => p !== o && !DM.isBot(G, p));
        let seen = 0;
        if (human) yield say({ msg: '⚔️ ' + who + (def ? ' difende ' : ' assedia ') + name + '…' }, 'act', at, X1);   // (lo zoom si apre prima che si muova qualcuno)
        for (const z of def ? defend(S, s, R) : attack(S, s, R)) if (human && R.moves + R.shots > seen + z && R.moves + R.shots - seen > 2) {
          seen = R.moves + R.shots;
          yield say({ msg: '⚔️ ' + who + (def ? ' difende ' : ' assedia ') + name + '…' }, 'act', at, X1);
        }
        const did = [];
        if (R.broke.length) did.push('sfonda ' + list([...new Set(R.broke)]));
        if (R.kills) did.push('distrugge ' + (R.kills === 1 ? 'una truppa' : R.kills + ' truppe'));
        if (R.tower) did.push('sale ' + (R.tower === 1 ? 'su una Torre' : 'sulle Torri'));
        if (R.razed) did.push('distrugge ' + (S.def >= 0 && s.k === 'citta' ? 'il Municipio' : 'il Palazzo'));
        else if (R.plaza) did.push('tiene la piazza');
        if (!did.length) did.push(R.shots ? 'spara' : R.moves ? (def ? 'si prepara' : 'si avvicina') : 'aspetta');
        yield say({ msg: '⚔️ Assedio di ' + name + ': ' + who + ' ' + list(did) + '.' }, 'act', at, X1);
      }
    }

    // --- prima di tutto le città assediate: truppe nuove dentro le mura e Torri dalla parte del nemico; dopo l'assedio si rimette a posto ---
    const inside = s => { const P = [], R = DM.cityR(s, G); for (const f of [.45, .7, .25]) for (let k = 0; k < 10; k++) { const x = s.x + Math.cos(k * .6283 + f) * R * f, y = s.y + Math.sin(k * .6283 + f) * R * f; if (DM.inCity(G, s, x, y) && DM.canStand(G, 'S', x, y, o)) P.push([x, y]); } return P; };
    function* rally() {
      const cap = DM.capitalOf(G, o);
      for (const s of mineS()) {
        if (s.ab) {   // il Municipio nuovo (paga la città con gli edifici collegati)
          const r = DM.rsOfCity(G, s) ? {} : DM.rebuildHall(G, s);
          if (r.msg) yield say({ msg: '🏛️ ' + who + ' ricostruisce il Municipio: ' + cityName(s) + ' rinasce.' }, 'act', [s.x, s.y]);
          continue;
        }
        const S = DM.rsOfCity(G, s), E = near(s, u => foe(u) && visible(u), S ? DM.RS.zone : 5), eP = sum(E);
        if (!E.length) { if (!S && DM.moneyOf(G, o) > 60000) { const r = (G.ruins || []).find(z => z.c === s.id); if (r) DM.rebuildRuin(G, r); } continue; }
        if (!S && (eP < 800 || !DM.cityWalled(G, s))) continue;
        // 🗼 le Torri: sui pezzi di mura più vicini al nemico, non attaccate tra loro
        const ex = E.reduce((t, e) => t + e.x, 0) / E.length, ey = E.reduce((t, e) => t + e.y, 0) / E.length, W = DM.ringWalls(G, s), tw = () => W.filter(w => w.tower);
        let up = 0;
        for (const w of W.filter(z => !z.gate && !z.tower && z.hp >= z.mx * .8).sort((a, b) => d2(a, ex, ey) - d2(b, ex, ey)).slice(0, 14)) {
          if (tw().length >= V.towers || up >= 2 || DM.purse(G, s).mon < 12000) break;
          if (tw().some(z => Math.hypot(z.x - w.x, z.y - w.y) < .22) || E.some(e => DM.segD(e.x, e.y, w) < .06)) continue;
          if (DM.cityWallTower(G, w).msg) up++;
        }
        if (up) yield say({ msg: '🗼 ' + who + ' costruisce ' + (up === 1 ? 'una Torre' : up + ' Torri') + ' a ' + cityName(s) + '.' }, 'act', [s.x, s.y]);
        if (!S) continue;
        // truppe nuove: quelle in riserva e quelle che si possono pagare, schierate dentro la città (le più forti prima)
        const land = k => T()[k] && T()[k].kind === 'land' && T()[k].dmg > 0 && !T()[k].siegeOnly, P = inside(s), got = [];
        const put = k => { for (const [x, y] of P) if (!G.units.some(u => !u.carried && d2(u, x, y) < .045)) { const n = q.res[k]; DM.deploy(G, k, x, y); if ((q.res[k] || 0) < n) { got.push(k); return true; } } return false; };
        let dP = sum(near(s, u => u.o === o, 1));
        const keys = Object.keys(q.res).filter(k => land(k) && q.res[k] > 0).sort((a, b) => T()[b].dmg - T()[a].dmg);
        for (const k of keys) while (got.length < 6 && dP < eP * 1.3 && q.res[k] > 0 && put(k)) dP += Math.sqrt(T()[k].hp * T()[k].dmg);
        const shop = [...new Set(X.wants().concat(['S', 'I']))].filter(k => land(k) && DM.COST[k]).sort((a, b) => T()[b].dmg - T()[a].dmg);
        for (let i = 0; i < V.buys && dP < eP * 1.3; i++) {
          const k = shop.find(z => DM.COST[z].some(c => {
            const I = DM.purse(G, s); if (DM.canPay([I], c)) return true;
            if (!cap || s === cap || DM.roadBlocked(G, s) || DM.roadBlocked(G, cap) || !netOf(cap).includes(s) || !DM.canPay([I, DM.purse(G, cap)], c)) return false;
            const items = { mon: Math.max(0, c.m - I.mon) }; Object.keys(c.r).forEach(m => { items[m] = Math.max(0, c.r[m] - (I.mat[m] || 0)); });
            roadMove(cap, s, items); return DM.canPay([DM.purse(G, s)], c);
          }));
          if (!k) break;
          const n = q.res[k] || 0, m = G.units.length; DM.buy(G, s, k);
          if (G.units.length > m) got.push(k);   // (il Soldato nasce già in città)
          else if (!((q.res[k] || 0) > n) || !put(k)) break;
          dP += Math.sqrt(T()[k].hp * T()[k].dmg);
        }
        if (got.length) yield say({ msg: '🛡️ ' + who + ' rinforza ' + cityName(s) + ' con ' + (got.length === 1 ? 'una truppa' : got.length + ' truppe') + '.' }, 'act', [s.x, s.y]);
      }
    }

    // --- sulla mappa grande: { goal, score } per un esercito o una truppa di terra, o null ---
    const HELP = () => mineS().map(s => { const S = DM.rsOfCity(G, s); return S ? { s, S, e: sum(DM.rsUnits(G, S, S.att)), d: sum(near(s, u => u.o === o, DM.RS.zone)) } : null; }).filter(z => z && z.e > z.d);
    let helpL = null;
    function goal(u, A) {
      if (!A.every(v => isLand(v) && T()[v.t].dmg > 0)) return null;
      if (A.some(v => v.rsNo !== undefined)) {   // dopo la ritirata: verso casa, se no si resta sotto le mura
        const z = DM.siteById(G, A.find(v => v.rsNo !== undefined).rsNo), c = mineS().filter(s => !s.ab).sort((a, b) => d2(a, u.x, u.y) - d2(b, u.x, u.y))[0];
        if (z && c && foe(z) && DM.rsEdge(G, z, u.x, u.y) <= DM.RS.zone) return { at: c, keep: .8, score: 32 };
      }
      if (!V.help) return null;
      helpL = helpL || HELP();
      const h = helpL.filter(z => d2(u, z.s.x, z.s.y) <= V.help && DM.rsEdge(G, z.s, u.x, u.y) > DM.RS.zone).sort((a, b) => d2(u, a.s.x, a.s.y) - d2(u, b.s.x, b.s.y))[0];
      return h ? { at: h.s, keep: DM.cityR(h.s, G) + .3, score: 31 - d2(u, h.s.x, h.s.y) * .2 } : null;
    }
    // in guerra con chi ha le mura: prima qualcosa che le sfondi (Carrarmato leggero, Lanciarazzi), finché ce ne sono meno di 3
    function wants(L) {
      if (!V.atk || !forts().length || G.units.filter(u => u.o === o && isLand(u) && far(u) && hurtW(u) >= 500).length >= 3) return L;
      return [...new Set(['Y', 'm'].filter(k => T()[k] && DM.COST[k]).concat(L))];
    }
    return { V, ok, bad, run, rally, goal, forts, wants };
  };
})(globalThis.DM = globalThis.DM || {});
