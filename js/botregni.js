// Damamondo – 🧪 👑 Regni: 🤖 i bot che crescono (passo 1, deciso il 22 dicembre).
// Prima, dopo 45 giri, quasi tutti avevano una città sola, tante Miniere lontane e più di un milione di soldi fermi.
// 1. Tengono i minerali che servono (argento, platino e ferro per le Città, ferro e oro per le strade) invece di venderli.
// 2. Fanno le Miniere dove può uscire il minerale che manca, e le collegano con le strade.
// 3. Fondano Città nuove in posti buoni: terra per i campi, qualche minerale vicino, una strada possibile verso casa.
// 4. Non tengono soldi fermi: truppe, mura, Quartieri, Mercato, Ampliamento.
// 5. Lasciano sempre qualche truppa a guardia delle città.
// Usano solo quello che può fare anche una persona (DM.buy, DM.buildMine, DM.buildRoad…). Fuori da Regni non cambia niente.
// Nessun DOM qui. Il turno vero e proprio sta in js/bot.js, che chiama DM.botRegni.
(function (DM) {
  'use strict';
  const T = () => DM.TROOPS;
  const on = G => !!(G && G.regni && !G.bat && G.phase === 'play');
  // cities: quante città al massimo (con la Capitale); extra: quante in più con i milioni fermi (una ogni milione); every: una in più ogni quanti giri; mines: Miniere nuove a turno; maxMines: in tutto
  // roads: strade in tutto; roadsTurn: a turno; roadLen: quanto lunga al massimo (cm)
  // army: [a, b] almeno a truppe, più una ogni b giri (prima di risparmiare per le Città)
  // guard: truppe di guardia in Capitale e in ogni Città; troops: oltre queste compra solo cose grosse; rich: da quanti soldi investe in città
  const LV = DM.BOT_REGNI = {
    facile: { cities: 3, extra: 0, every: 18, first: 1, mines: 1, maxMines: 12, roads: 6, roadsTurn: 1, roadLen: 6, guard: [1, 0], army: [4, 6], troops: 14, rich: 400000, acts: 1 },
    normale: { cities: 7, extra: 3, every: 8, first: 2, mines: 2, maxMines: 32, roads: 60, roadsTurn: 2, roadLen: 10, guard: [2, 1], army: [5, 3], troops: 50, rich: 200000, acts: 2 },
    difficile: { cities: 10, extra: 3, every: 5, first: 2, mines: 4, maxMines: 44, roads: 90, roadsTurn: 3, roadLen: 10, guard: [3, 2], army: [6, 2], troops: 80, rich: 120000, acts: 3 }
  };
  DM.BOT_CITY_GAP = 2.6;   // quanto lontane tra loro le città fondate dai bot (cm): ci devono stare i campi di tutte e due
  const lvl = (G, o) => LV[(G.bots || [])[o]] || LV.normale;
  const isCity = s => (s.k === 'cap' || s.k === 'citta') && s.par === undefined;
  const value = m => DM.BANK[m] ? DM.BANK[m][1] / DM.BANK[m][0] : 0;
  const d2 = (a, x, y) => Math.hypot(a.x - x, a.y - y);

  // il livello del bot in Regni: più strade e più acquisti che nelle altre modalità
  DM.botRegniLevel = function (G, o, L) {
    if (!on(G)) return L;
    const V = lvl(G, o);
    return Object.assign({}, L, { roads: V.roads, roadLen: V.roadLen, buys: L.buys + (DM.moneyOf(G, o) > V.rich * 2 ? 6 : 0) });
  };
  // quante città vuole avere adesso
  DM.botCityGoal = (G, o) => { const V = lvl(G, o), M = DM.moneyOf(G, o); return Math.min(V.cities + Math.min(V.extra, Math.floor(M / 1000000)), V.first + Math.floor((G.round || 1) / V.every) + Math.floor(M / (V.rich * 2))); };

  // si può fare una strada da (x, y) a uno di questi edifici, senza attraversare l'acqua?
  const roadTo = (G, list, x, y, len) => list.map(s => [d2(s, x, y), s]).filter(p => p[0] <= len).sort((a, b) => a[0] - b[0]).slice(0, 3).some(p => p[0] < .3 || !DM.roadPlan(G, { id: p[1].id, x: p[1].x, y: p[1].y, site: p[1] }, { x, y }).err);

  // i posti buoni per una Città nuova: { best, near }, ognuno { x, y, sc } o null. near = dove c'è già una truppa (si costruisce subito)
  DM.botCitySpot = function (G, o) {
    const cap = DM.capitalOf(G, o) || G.sites.find(s => s.o === o && isCity(s));
    if (!cap) return { best: null, near: null };
    const cities = G.sites.filter(s => isCity(s)), mineS = G.sites.filter(s => s.o === o && s.par === undefined);
    const feet = G.units.filter(u => u.o === o && !u.carried && T()[u.t].kind === 'land');
    const farm = { P: 1, V: 1, L: .9, M: .8, G: .8, D: .7, T: .6, S: .35, F: .35 }, R = 15;
    const net = [cap].concat(DM.roadLinked(G, cap).filter(s => s.par === undefined)), all = [];
    for (let y = Math.max(1, cap.y - R); y < Math.min(DM.H - 1, cap.y + R); y += .7) for (let x = Math.max(1, cap.x - R); x < Math.min(DM.W - 1, cap.x + R); x += .7) {
      const b = DM.bAt(G, x, y);
      if (!b || DM.NO_BUILD.includes(b) || DM.NO_CITY.includes(b) || DM.terrAt(G, x, y) !== o) continue;
      if (cities.some(s => d2(s, x, y) < DM.BOT_CITY_GAP) || G.sites.some(s => !isCity(s) && d2(s, x, y) < (s.k === 'acc' ? 1 : s.k === 'min' ? .2 : .5))) continue;
      const walk = feet.length ? Math.min(...feet.map(u => d2(u, x, y))) : 99;
      if ((G.fields || []).some(f => Math.hypot(f.x - x, f.y - y) < .45)) continue;
      let sc = 0;
      for (let a = 0; a < 12; a++) for (const r of [.55, .9, 1.25]) {   // la terra per i campi, tutta intorno
        const px = x + Math.cos(a * .5236) * r, py = y + Math.sin(a * .5236) * r, t = DM.terrAt(G, px, py), k = DM.bAt(G, px, py);
        if (t === o || t === -1 || DM.WATER.includes(k || 'x')) sc += (farm[k] || 0) / 3;
      }
      if (sc < 5) continue;   // troppo poco posto per mangiare
      for (let a = 0; a < 12; a++) for (const r of [2.4, 3.6]) if (DM.terrAt(G, x + Math.cos(a * .5236) * r, y + Math.sin(a * .5236) * r) === -1) sc += .12;   // il regno si allarga
      if (mineS.some(s => s.k === 'min' && d2(s, x, y) >= .2 && d2(s, x, y) < .27)) sc += 2.5;   // una Miniera dentro il confine: è collegata da sola
      sc += Math.min(3, mineS.filter(s => s.k === 'min' && d2(s, x, y) < 3).length) * .7;
      const dc = d2(cap, x, y);
      sc -= Math.max(0, dc - 7) * .5 + Math.min(walk, 12) * .25;
      if (cities.some(s => s.o !== o && d2(s, x, y) < 5)) sc -= 4;   // non sotto il naso di un altro stato
      all.push({ x, y, sc, walk });
    }
    // i dieci posti migliori: conta anche se una strada ci arriva
    all.sort((a, b) => b.sc - a.sc);
    const top = l => { l = l.slice(0, 8); l.forEach(p => { if (p.road === undefined && !(p.road = roadTo(G, net, p.x, p.y, 10))) p.sc -= 3; }); return l.sort((a, b) => b.sc - a.sc)[0] || null; };
    return { best: top(all), near: top(all.filter(p => p.walk <= 1.95)) };
  };

  // gli aiuti per il turno di o. X: quello che serve da js/bot.js (attempt, say, roadMove, netOf, foe, ring)
  DM.botRegni = function (G, o, L, X) {
    if (!on(G)) return null;
    const { attempt, say, roadMove, netOf, foe, ring } = X, V = lvl(G, o), q = G.players[o], who = G.names[o];
    const mine = s => s.o === o, cap = () => DM.capitalOf(G, o), money = () => DM.moneyOf(G, o);
    const mySites = k => G.sites.filter(s => mine(s) && (!k || s.k === k));
    const cities = () => G.sites.filter(s => mine(s) && isCity(s));
    const have = m => mySites().reduce((t, s) => t + (s.inv.mat[m] || 0), 0);
    const land = () => G.units.filter(u => u.o === o && !u.carried && T()[u.t].kind === 'land');
    const soldiers = () => land().filter(u => u.t !== 'C' && !T()[u.t].heal);
    const blocked = s => DM.roadBlocked(G, s);
    const cityOps = DM.COST.citta || [], ampOps = DM.AMP ? DM.AMP.r : [];
    const moreCities = () => cityOps.length && cities().length + (q.res.citta || 0) < DM.botCityGoal(G, o);
    const inS = m => (DM.COST.S || []).some(k => k.r[m]);
    let r;

    // --- 1. i minerali da tenere ---
    // all'inizio, con poche Miniere e pochi soldi, si vende tutto: le Miniere nuove rendono più di qualsiasi altra cosa
    const poor = () => mySites('min').length < 6 && money() < 40000;
    const wantOf = need => {   // quante Miniere si vogliono di ogni minerale
      const w = {}, up = (m, n) => { w[m] = Math.max(w[m] || 0, n); }, big = 1 + Math.floor(cities().length / 4);
      Object.keys(need).forEach(m => up(m, 2 * big));
      Object.keys(DM.ROAD_COST.r).forEach(m => up(m, 3));
      cityOps.forEach((c, i) => Object.keys(c.r).forEach(m => up(m, i ? 1 : 2)));
      ampOps.forEach(c => Object.keys(c).forEach(m => up(m, 1)));
      if (need.rame) up('rame', 3 * big);
      if (need.piombo) up('piombo', 3 * big);
      // soldi fermi: vuol dire che manca un minerale. Per ogni truppa si cerca quello che finisce per primo, e se ne vogliono due Miniere in più
      if (money() > V.rich * .75) ['S', 'Y', 'T'].forEach(k => {
        if (!T()[k] || !DM.COST[k] || (DM.banned && DM.banned(G, k))) return;
        const c = DM.COST[k][0].r, m = Object.keys(c).sort((a, b) => have(a) / c[a] - have(b) / c[b])[0];
        if (m && have(m) / c[m] < 40) up(m, Math.min(12, mySites('min').filter(z => z.mt === m).length + 2));
      });
      return w;
    };
    let army = {};   // quello che serve per le truppe della lista (senza Città e strade)
    function spare(m, h) {
      if (poor()) return h;
      // più è povero, meno tiene da parte: senza soldi i minerali fermi non servono a niente
      const M = money(), k = M < 30000 ? 0 : M < 100000 ? 1 : M < 300000 ? 2 : 3;
      let keep = (army[m] || 0) * [2, 6, 12, 60][k];
      if (inS(m)) keep = Math.max(keep, DM.COST.S[0].r[m] * [20, 40, 80, 200][k] || 0);   // rame e piombo valgono poco al Banco, ma senza non ci sono fanti
      keep = Math.max(keep, (DM.ROAD_COST.r[m] || 0) * [3, 6, 8, 12][k]);
      if (cities().length < V.cities || moreCities()) cityOps.forEach((c, i) => { keep = Math.max(keep, (c.r[m] || 0) * (i && k < 2 ? 0 : [1, 2, 3, 4][k])); });
      if (k > 1) ampOps.forEach(c => { keep = Math.max(keep, (c[m] || 0) * 2); });
      return Math.max(0, h - keep);
    }

    // --- le Miniere collegate mandano tutto in Capitale (una mossa sola da guardare, non una per Miniera) ---
    function* collect() {
      const c = cap();
      if (!c || blocked(c)) return;
      const net = netOf(c).filter(z => z.par === undefined && !blocked(z)), got = [];
      let msg = null;
      for (const s of net) {
        if (['cap', 'citta', 'acc', 'grotta', 'porto'].includes(s.k)) continue;   // la Tana del Drago tiene i soldi del Drago
        const items = { mon: s.inv.mon };
        Object.keys(s.inv.mat).forEach(m => { if (s.inv.mat[m] > 0) items[m] = s.inv.mat[m]; });
        if ((r = roadMove(s, c, items))) { got.push(s); msg = r; }
      }
      // le Città danno alla Capitale i soldi che avanzano; quelle senza soldi non danno rendita: gliene arrivano un po'
      for (const s of net.filter(isCity)) {
        if (s.inv.mon < DM.CITY_MIN_MONEY + 1000 && c.inv.mon > 30000) roadMove(c, s, { mon: 10000 });
        else if (s.inv.mon > 40000) roadMove(s, c, { mon: s.inv.mon - 15000 });
        const items = {};
        Object.keys(s.inv.mat).forEach(m => { if (DM.MATERIALS.includes(m) && s.inv.mat[m] > 0) items[m] = s.inv.mat[m]; });
        roadMove(s, c, items);
      }
      if (got.length === 1) yield say(msg, 'act', [got[0].x, got[0].y]);
      else if (got.length) yield say({ msg: who + ' raccoglie i minerali di ' + got.length + ' Miniere lungo le strade.' }, 'act', [c.x, c.y]);
    }

    // --- 3. le Città nuove ---
    let goCity = null;   // dove mandare un soldato, se lì non c'è nessuno
    function* found() {
      for (let i = 0; i < V.acts; i++) {
        if (!(q.res.citta > 0) && !moreCities()) return;
        const { near: p, best: far } = DM.botCitySpot(G, o);
        if (!(q.res.citta > 0)) {
          if (!far) return;
          const shop = mySites().filter(s => ['cap', 'citta', 'acc'].includes(s.k) && DM.COST.citta.some(c => DM.canPay([DM.purse(G, s)], c))).sort((a, b) => b.inv.mon - a.inv.mon)[0];
          if (!shop || !(r = attempt(G, () => DM.buy(G, shop, 'citta')))) return;
          yield say(r, 'act', [shop.x, shop.y]);
        }
        if (p && (!far || p.sc > far.sc - 4) && (r = attempt(G, () => DM.buildSite(G, 'citta', p.x, p.y)))) {
          yield say({ msg: who + ' fonda una Città nuova.' }, 'act', [p.x, p.y]);
          continue;
        }
        if (far) goCity = [far.x, far.y];
        return;
      }
    }
    // si mettono da parte i soldi per la prossima Città (se i minerali ci sono o stanno arrivando)
    const saving = () => moreCities() && !(q.res.citta > 0) && cityOps.some(c => Object.keys(c.r).every(m => have(m) >= c.r[m])) ? cityOps[0].m : 0;

    // --- 2. le Miniere ---
    const tab = (x, y) => (DM.MINE_TABLE[DM.bAt(G, x, y)] || '').split(' ').filter(Boolean);
    let goMine = null, goBridge = null;
    // il ponte tra due edifici, se in mezzo c'è un fiume solo (niente mare) e non è troppo largo
    function overRiver(a, z) {
      if (!DM.COST.ponte1) return null;
      const b = DM.bridgePlan(G, a.x, a.y, z.x, z.y, 1);
      return b.err || b.sea || b.pieces > 3 || (DM.terrAt(G, ...b.landA) !== o && DM.terrAt(G, ...b.landB) !== o) ? null : b;
    }
    function* dig(need) {
      const w = wantOf(need), made = m => mySites('min').filter(z => z.mt === m).length;
      // prima quello che serve per le strade (senza strade i minerali restano nelle Miniere), poi le Città e i fanti, poi il resto
      const inOps = (ops, m) => (ops || []).some(k => k.r[m]);
      const bare = !soldiers().length && !(q.res.S > 0);   // senza neanche un fante (i Mercanti): prima quello che serve per averne
      const rank = m => bare && !made(m) && inS(m) ? 6 : DM.ROAD_COST.r[m] ? (made(m) < 2 ? 4 : 2) : inOps(cityOps.slice(0, 1), m) || inS(m) ? 2 : 1;
      const lack = m => (w[m] || 0) > made(m);
      const worth = m => value(m) * DM.QTY[m] + (lack(m) ? 200000 * rank(m) * (1 - .6 * made(m) / w[m]) : 0);
      const c0 = cap(), net0 = c0 ? netOf(c0) : [], loose = () => mySites('min').filter(z => !net0.includes(z) && !DM.cityAround(G, z)).length;
      const c = cap() || cities()[0];
      const score = (x, y) => { const t = tab(x, y); return t.length ? (q.dice > 0 ? Math.max(...t.map(worth)) : t.reduce((a, m) => a + worth(m), 0) / t.length) : 0; };
      const homes = cities(), far = (x, y) => homes.reduce((m, s) => Math.min(m, d2(s, x, y)), 20);
      // una Miniera dentro il confine della città è collegata da sola: una per città, le altre fuori dai campi
      const inner = new Set(cities().filter(s => !G.sites.some(z => z.k === 'min' && d2(z, s.x, s.y) < DM.MINE_GAP + DM.cityR(s, G))));
      const inside = (x, y) => [...inner].some(s => d2(s, x, y) > .2 && d2(s, x, y) < DM.cityR(s, G) - .02);
      const free = (x, y) => !G.sites.some(s => d2(s, x, y) < (isCity(s) ? (inner.has(s) && inside(x, y) ? .2 : 1.15) : s.k === 'min' ? DM.MINE_GAP : .6)) && !(G.fields || []).some(f => Math.hypot(f.x - x, f.y - y) < .3);
      for (let i = 0; i < V.mines + (q.res.min > 0 ? 2 : 0); i++) {
        const n = mySites('min').length;
        if (!(q.res.min > 0) && n >= 8 && money() < 25000) break;
        // tante Miniere non ancora collegate: altre solo dove può uscire un minerale che manca
        const only = n >= V.maxMines || loose() >= 5;
        const spots = land().slice(0, 14).flatMap(u => ring(u.x, u.y, .3, 1.9, .4, 10)).concat([...inner].flatMap(s => ring(s.x, s.y, .24, DM.cityR(s, G) - .03, .08, 12)).filter(([x, y]) => DM.troopNear(G, o, x, y, 2))).filter(([x, y]) => tab(x, y).length && DM.terrAt(G, x, y) === o && free(x, y) && (!only || tab(x, y).filter(lack).length >= 2))
          .map(([x, y]) => [x, y, score(x, y) / (1 + far(x, y) * .07) * (inside(x, y) ? 1.8 : n < 4 && c && d2(c, x, y) < 1.9 ? 1.3 : 1)]).sort((a, b) => b[2] - a[2]).slice(0, 12);
        if (!spots.length) break;
        const hub = (c0 ? [c0] : []).concat(net0.filter(z => z.par === undefined));   // dall'altra parte di un fiume la strada non arriva
        if (V.roads) spots.forEach(p => { if (!roadTo(G, hub, p[0], p[1], V.roadLen)) p[2] *= .4; });
        spots.sort((a, b) => b[2] - a[2]);
        if (!(q.res.min > 0)) {
          const shop = mySites().filter(s => ['cap', 'citta', 'acc'].includes(s.k)).sort((a, b) => b.inv.mon - a.inv.mon)[0];
          if (!shop || !attempt(G, () => DM.buy(G, shop, 'min'))) break;
        }
        const [x, y] = spots[0], t = tab(x, y);
        const die = q.dice > 0 ? 1 + t.map((m, j) => [worth(m), j]).sort((a, b) => b[0] - a[0])[0][1] : undefined;
        const res = DM.buildMine(G, x, y, die);
        if (res.err) break;
        yield { kind: 'mine', msg: who + ' costruisce una Miniera: dado ' + res.die + ', ' + res.mat + '.', at: [x, y], x: { die: res.die } };
      }
      // un minerale che manca del tutto: un soldato va verso la terra più vicina dove può uscire (sua o di nessuno)
      const miss = Object.keys(w).filter(m => w[m] >= 2 && !made(m));
      const S = soldiers();
      if (miss.length && c && (S.length || land().length)) {
        let bs = -Infinity;
        for (let y = Math.max(1, c.y - 13); y < Math.min(DM.H - 1, c.y + 13); y += 1) for (let x = Math.max(1, c.x - 13); x < Math.min(DM.W - 1, c.x + 13); x += 1) {
          const t = tab(x, y);
          if (!t.length || !free(x, y)) continue;
          const p = t.reduce((a, m) => a + (miss.includes(m) ? rank(m) : 0), 0) / t.length / 2, te = DM.terrAt(G, x, y);
          if (!p || (te !== o && te !== -1)) continue;
          const sc = p * 25 - d2(c, x, y) * .5 - Math.min(...(S.length ? S : land()).map(u => d2(u, x, y))) * .5;
          if (sc > bs) { bs = sc; goMine = [x, y]; }
        }
      }
    }

    // --- le strade: prima le Città, poi le Miniere coi minerali che servono di più ---
    let port = false;   // serve un Porto collegato (lo dice js/botnavi.js)
    function* pave(need) {
      const c = cap(), w = wantOf(need);
      if (!c || blocked(c)) return;
      const done = [];
      for (let i = 0; i < V.roadsTurn + (money() > V.rich * 3 ? 1 : 0) && G.roads.filter(z => z.o === o).length < V.roads; i++) {
        const linked = netOf(c).filter(z => z.par === undefined && !blocked(z)), net = [c].concat(linked);
        const linkedM = new Set(linked.filter(s => s.k === 'min').map(s => s.mt)), first = z => z.mt && w[z.mt] && !linkedM.has(z.mt) ? 1.5 : 1;   // il primo di ogni minerale vale di più
        const val = z => first(z) * val0(z), val0 = z => z.k === 'citta' ? 6 : z.k === 'min' ? (w[z.mt] ? 3 + (DM.ROAD_COST.r[z.mt] || cityOps.some(k => k.r[z.mt]) ? 2 : 0) : 1.5) : z.k === 'acc' ? .5 : z.k === 'grotta' ? 3 : z.k === 'porto' && port && !linked.some(s => s.k === 'porto') ? 12 : 1;
        // si paga con quello che c'è ai due capi; se la strada parte da un'altra parte, la Capitale manda lì quello che manca
        const hold = linked.filter(s => s.k === 'min').length >= 3 ? saving() : 0;
        const payable = (a, z, cost) => { const I = [...new Set([DM.purse(G, c), DM.purse(G, a), DM.purse(G, z)])]; return DM.canPay(I, { m: cost.m + 5000 + hold, r: cost.r }); };
        let best = null, river = null;
        for (const z of G.sites) {
          if (!mine(z) || z.par !== undefined || net.includes(z) || blocked(z) || DM.cityAround(G, z)) continue;
          for (const a of net.map(n => [d2(n, z.x, z.y), n]).filter(n => n[0] <= V.roadLen && n[0] >= .3).sort((p, s) => p[0] - s[0]).slice(0, 4).map(n => n[1])) {
            const pl = DM.roadPlan(G, { id: a.id, x: a.x, y: a.y, site: a }, { id: z.id, x: z.x, y: z.y, site: z });
            if (pl.err) { const b = overRiver(a, z); if (b && (!river || val(z) / b.pieces > river.sc)) river = { sc: val(z) / b.pieces, a, z, b }; continue; }
            if (!payable(a, z, pl.cost)) continue;
            const sc = val(z) / pl.pieces / (pl.hard ? 2 : 1) - pl.L * .02;
            if (!best || sc > best.sc) best = { sc, a, z, cost: pl.cost };
          }
        }
        // un fiume in mezzo: un ponte sulla stessa linea, poi la strada ci passa sopra (al turno dopo, o subito dopo se bastano i soldi)
        if (river && (!best || val(river.z) > val(best.z)) && !goBridge) {
          const { a, z, b } = river, one = DM.COST.ponte1 && DM.COST.ponte1[0], feet = u => Math.min(...land().map(v => d2(v, u[0], u[1])), 99);
          if (one && Math.min(feet(b.landA), feet(b.landB)) > 1.95) goBridge = feet(b.landA) < feet(b.landB) ? b.landA : b.landB;
          else if (one) {
            const n = b.pieces - (q.res.ponte1 || 0), bill = DM.mulCost(one, Math.max(0, n));
            if (n <= 0 || DM.canPay([DM.purse(G, c)], { m: bill.m + 15000 + hold, r: bill.r })) {
              for (let j = 0; j < n; j++) attempt(G, () => DM.buy(G, c, 'ponte1'));
              if ((r = attempt(G, () => DM.buildBridge(G, a.x, a.y, z.x, z.y, 1)))) { yield say({ msg: who + ' costruisce un ponte.' }, 'act', b.landA); continue; }
            }
          }
        }
        if (!best) break;
        const { a, z, cost } = best;
        if (a !== c) {
          const items = { mon: Math.max(0, cost.m - DM.purse(G, a).mon - DM.purse(G, z).mon) };
          Object.keys(cost.r).forEach(m => { items[m] = Math.max(0, cost.r[m] - (DM.purse(G, a).mat[m] || 0) - (DM.purse(G, z).mat[m] || 0)); });
          if (DM.purse(G, c).mon < items.mon || Object.keys(cost.r).some(m => (DM.purse(G, c).mat[m] || 0) < items[m])) break;
          roadMove(c, a, items);
        }
        if (!DM.canPay([DM.purse(G, a), DM.purse(G, z)], cost) || !(r = attempt(G, () => DM.buildRoad(G, a, { id: z.id, x: z.x, y: z.y, site: z })))) break;
        done.push(z);
        if (z.k === 'citta' && z.inv.mon < DM.CITY_MIN_MONEY + 1000 && DM.purse(G, c).mon > 20000) roadMove(c, z, { mon: 10000 });
      }
      if (done.length) yield say({ msg: who + ' costruisce ' + (done.length === 1 ? 'una strada' : done.length + ' strade') + ' verso ' + (done.length === 1 ? (done[0].k === 'min' ? 'una Miniera' : 'la sua ' + DM.nameOf(done[0].k)) : 'le Miniere e le città') + '.' }, 'act', [done[0].x, done[0].y]);
    }

    // --- 4. con tanti soldi: la città cresce e si difende ---
    function* invest() {
      const did = [], most = V.acts + (money() > V.rich * 3 ? 2 : 0);
      let at = null;
      const put = DM.botCityPut;
      const near = s => { const f = G.sites.filter(z => z.o !== o && z.o >= 0 && isCity(z)).map(z => d2(z, s.x, s.y)); return f.length ? Math.min(...f) : 99; };
      for (const s of cities().filter(z => !z.ab).sort((a, b) => (b.k === 'cap') - (a.k === 'cap') || near(a) - near(b))) {
        if (did.length >= most) break;
        const purse = [s].concat(netOf(s).filter(z => !blocked(z))).reduce((t, z) => t + z.inv.mon, 0);
        if (purse < V.rich) continue;
        const I = DM.foodInfo ? DM.foodInfo(G, s) : null, tell = m => { did.push(m); at = at || [s.x, s.y]; };
        const grow = z => DM.amplia && attempt(G, () => { const x = DM.amplia(G, z); return x.err ? '' : x.msg; }) ? (tell('un Ampliamento'), true) : false;
        if (money() > V.rich * 4 && !(s.amp > 0) && !DM.cityWalled(G, s) && grow(s)) continue;   // tanti soldi: la città si allarga prima di fare le mura
        if (I && I.pop >= I.lim * .8 && !I.fame) {   // più case; se non ci stanno, la città si allarga
          if (put(G, s, 'quart')) { tell('un Quartiere'); continue; }
          if (grow(s)) continue;
        }
        const b = ['mercato', 'granaio', 'caserma', 'pozzo', 'officina'].find(k => !DM.cityHas(G, s, k) && put(G, s, k));
        if (b) { tell((/^[aeio]/i.test(DM.FIELD[b].name) ? 'l’' : DM.FIELD[b].fem ? 'la ' : 'il ') + DM.FIELD[b].name); continue; }
        if (DM.buildCityRing && !DM.cityWalled(G, s) && !(DM.rsOfCity && DM.rsOfCity(G, s)) && near(s) < 16 && (r = attempt(G, () => { const x = DM.buildCityRing(G, s); return x.err ? '' : x.msg; }))) tell('le mura');
      }
      // un messaggio solo per tutti i lavori del turno
      if (did.length) yield say({ msg: who + ' costruisce ' + [...new Set(did)].join(', ').replace(/, ([^,]*)$/, ' e $1') + ' in città.' }, 'act', at);
    }

    // --- 5. la guardia: qualche truppa resta sempre in città ---
    // (di più dove la gente è arrabbiata: ogni truppa in città toglie 5 di rabbia, js/botpopolo.js)
    const calmQ = new Map(), extra = s => { if (!calmQ.has(s)) calmQ.set(s, DM.botGuards ? DM.botGuards(G, s) : 0); return calmQ.get(s); };
    const quota = s => { const n = soldiers().length, g = V.guard[s.k === 'cap' ? 0 : 1]; return Math.max(extra(s), n < 5 ? (s.k === 'cap' && n > 2 ? 1 : 0) : n < 10 ? Math.min(1, g) : g); };
    function guards() {
      const S = new Set();
      for (const s of cities().sort((a, b) => (b.k === 'cap') - (a.k === 'cap'))) {
        if (G.units.some(u => foe(u) && !u.carried && d2(u, s.x, s.y) < 6)) continue;   // un nemico vicino: possono combattere
        soldiers().filter(u => !u.g && !S.has(u.id) && d2(u, s.x, s.y) <= 1.9).sort((a, b) => T()[a.t].hp - T()[b.t].hp).slice(0, quota(s)).forEach(u => S.add(u.id));
      }
      return S;
    }
    // --- 6. la gente: le leggi, gli edifici che calmano, la Giustizia, i soldati dove servono (js/botpopolo.js) ---
    let goCalm = [];
    function* calm() {
      DM.botGov(G, o);   // il governo nuovo lo dice già la notizia per tutti (js/governo.js)
      DM.botColoni(G, o);
      DM.botLaws(G, o);   // le leggi e la Giustizia sono fatti suoi: agli altri non si dicono
      const c = DM.botCalm(G, o), F = k => DM.FIELD[k];
      if (c.did.length) yield say({ msg: who + ' costruisce ' + [...new Set(c.did)].map(k => (F(k).max === 1 ? (/^[aeio]/i.test(F(k).name) ? 'l’' : F(k).fem ? 'la ' : 'il ') : F(k).fem ? 'una ' : 'un ') + F(k).name).join(' e ') + ' in città.' }, 'act', c.at);
      // le guardie si mettono dentro la città: solo lì calmano la gente
      for (const s of cities().filter(z => extra(z) > 0)) {
        const R = Math.max(.5, DM.cityR(s, G)) - .06;
        let n = extra(s) - DM.guardOf(G, s);
        for (const u of soldiers().filter(v => !v.g && !v.m && d2(v, s.x, s.y) > R && d2(v, s.x, s.y) <= 1.9).sort((a, b) => d2(a, s.x, s.y) - d2(b, s.x, s.y))) {
          if (n <= 0) break;
          const f = R * .8 / d2(u, s.x, s.y);
          if (me.noSg && me.noSg([u], s.x + (u.x - s.x) * f, s.y + (u.y - s.y) * f)) continue;   // (così vicino a una città nemica partirebbe un assedio)
          if (attempt(G, () => DM.moveUnit(G, u, s.x + (u.x - s.x) * f, s.y + (u.y - s.y) * f)) && d2(u, s.x, s.y) <= R + .06) n--;
        }
      }
      goCalm = DM.botCalmGo(G, o);
    }
    // un esercito minimo che cresce coi giri: qualche fante in Capitale, prima di risparmiare per le Città
    const least = () => V.army[0] + Math.floor((G.round || 1) / V.army[1]);
    function* muster() {
      const c = cap();
      for (let i = 0; i < V.acts + 1 && c && DM.COST.S && soldiers().length < least(); i++) {
        if (DM.purse(G, c).mon < DM.COST.S[0].m + 5000 || !(r = attempt(G, () => DM.buy(G, c, 'S')))) return;
        yield say(r, 'act', [c.x, c.y]);
      }
    }
    // una città senza guardia: si compra lì il fante più semplice (coi minerali mandati dalla Capitale)
    function* garrison() {
      const c = cap();
      let n = 0;
      if (!DM.COST.S) return;
      for (const s of cities()) {
        if (n >= V.acts || soldiers().filter(u => d2(u, s.x, s.y) <= 1.9).length >= Math.max(s.k === 'cap' ? 1 : 0, quota(s))) continue;
        const cost = DM.COST.S[0];
        if (s !== c && c && !DM.canPay([DM.purse(G, s)], cost) && netOf(c).includes(s) && !blocked(s) && !blocked(c)) {
          const items = { mon: cost.m };
          Object.keys(cost.r).forEach(m => { items[m] = cost.r[m]; });
          if (DM.canPay([DM.purse(G, c)], cost)) roadMove(c, s, items);
        }
        if (DM.canPay([DM.purse(G, s)], cost) && (r = attempt(G, () => DM.buy(G, s, 'S')))) { n++; yield say(r, 'act', [s.x, s.y]); }
      }
    }
    // in pace gli esploratori non fanno eserciti: vanno da soli a prendere terra (e aprono la strada a Miniere e Città)
    function explorers() {
      const S = guards();
      return new Set(soldiers().filter(u => !u.g && !S.has(u.id)).slice(0, 5).map(u => u.id));
    }
    // cosa comprare oltre alla lista: con tanti soldi anche le altre truppe; con troppe truppe solo quelle grosse
    function wants(list) {
      const n = soldiers().length, big = k => DM.COST[k] && DM.COST[k][0].m >= 40000;
      let W = list;
      if (money() > V.rich * 2) W = W.concat(DM.troopKeys ? DM.troopKeys(G).split('').filter(k => T()[k] && T()[k].dmg > 0 && T()[k].kind === 'land' && !T()[k].siegeOnly && DM.COST[k] && !W.includes(k)) : []);
      return n >= V.troops ? W.filter(k => !T()[k] || big(k)) : W;
    }
    // anche quello che serve per Città e strade è nella lista della spesa: il Carro lo va a prendere e il Banco non lo vende
    function needs(need) {
      army = Object.assign({}, need);
      const up = (m, n) => { need[m] = Math.max(need[m] || 0, n); };
      Object.keys(DM.ROAD_COST.r).forEach(m => up(m, DM.ROAD_COST.r[m]));
      if (DM.hallNewCost && G.sites.some(s => s.o === o && s.ab)) Object.entries(DM.hallNewCost()[0].r).forEach(([m, n]) => up(m, n));   // il Municipio nuovo di una città abbandonata
      if (cities().length < V.cities || moreCities()) cityOps.forEach(c => Object.keys(c.r).forEach(m => up(m, c.r[m])));
      return need;
    }
    // il Carro: quanto serve quello che c'è in z (conta di più quello che in Capitale manca) e in che ordine si carica
    const goal = (m, need) => Math.max(need[m] || 0, ((DM.COST.S && DM.COST.S[0].r[m]) || 0) * 12, (DM.ROAD_COST.r[m] || 0) * 4);
    const short = (m, need) => { const c = cap(), h = c ? DM.purse(G, c).mat[m] || 0 : 0, n = goal(m, need); return n ? (h < n * .5 ? 4 : h < n * 2 ? 1.5 : .2) : 0; };
    const useful = (z, need) => DM.MATERIALS.reduce((t, m) => { const h = z.inv.mat[m] || 0; return h > 0 ? t + h * value(m) * (poor() ? 1 : .15) + (need[m] ? Math.min(2, h / goal(m, need)) * 60000 * short(m, need) : 0) : t; }, Math.min(z.inv.mon, 200000));
    // il Carro ha da fare: in una Miniera lontana c'è un minerale che in Capitale manca (prima quello, poi le esplorazioni)
    // (senza neanche un fante conta solo quello che serve per comprarne uno: per il resto il Carro va a esplorare)
    const fetch = need => mySites('min').some(z => DM.MATERIALS.some(m => (z.inv.mat[m] || 0) > 0 && short(m, need) >= 4 && (soldiers().length || inS(m))));
    const loadOrder = need => { const v = m => m === 'mon' ? .5 : short(m, need) + Math.min(.4, value(m) / 1000); return ['mon'].concat(DM.MATERIALS).sort((a, b) => v(b) - v(a)); };
    const camps = () => mySites('acc').length < 3 + Math.floor((G.round || 1) / 3);

    const me = { V, wantPort: v => { port = v; }, needs, fetch, useful, loadOrder, spare, collect, found, dig, pave, invest, muster, garrison, guards, explorers, wants, saving, camps, calm, mission: () => [...goCalm, goCity, goBridge, goMine].find(m => m && !m.taken) || null };
    return me;
  };
})(globalThis.DM = globalThis.DM || {});
