// Damamondo – 🧪 👑 Regni: 🤖 i bot e la gente (passo 2, deciso il 23 dicembre): contentezza, leggi e rivolte.
// - Contentezza: il bot guarda quanta rabbia c'è in ogni città e quale classe sta peggio, e costruisce quello che le manca
//   (Dispensa, Quartiere, Officina, Mercato, Caserma, Tempio). Se non basta: Carcere, Patibolo con la Giustizia, più guardie.
// - Leggi: prova tutte le combinazioni (Facile 1 legge, Normale 2, Difficile 3) e tiene quella che gli rende di più senza far
//   arrabbiare troppo le città. Le cambia di rado; se una città sta per esplodere ci ripensa prima.
// - Rivolte: ora scoppiano anche nelle città dei bot (js/rivolta.js). Facile se ne accorge quando ci sono già i Disordini,
//   Difficile guarda dove sta andando la rabbia e si muove prima.
// Usa solo quello che può fare una persona (DM.placeField, DM.justice, DM.lawToggle). I fatti privati della città (rabbia, leggi,
// Giustizia) non si dicono agli altri: nei messaggi del turno si vedono solo gli edifici. Nessun DOM qui.
(function (DM) {
  'use strict';
  const on = G => !!(G && G.regni && !G.bat && G.phase === 'play');
  const isCity = s => (s.k === 'cap' || s.k === 'citta') && s.par === undefined && !s.ab;
  const rn = G => G.round || 1;
  // see: da quanta rabbia si muove; ahead: quanto conta la rabbia che arriverà (0 = guarda solo quella di adesso)
  // laws: leggi insieme; from: dal giro; every: ogni quanti giri le riguarda; safe: la rabbia che accetta per una legge
  // acts: lavori a turno; guard: guardie in più al massimo
  const LV = DM.BOT_POPOLO = {
    facile: { see: 70, ahead: 0, laws: 1, from: 14, every: 12, safe: 60, acts: 1, guard: 1 },
    normale: { see: 55, ahead: .5, laws: 2, from: 8, every: 8, safe: 55, acts: 1, guard: 3 },
    difficile: { see: 45, ahead: 1, laws: 3, from: 4, every: 6, safe: 50, acts: 2, guard: 4 }
  };
  const lvl = (G, o) => LV[(G.bots || [])[o]] || LV.normale;
  const citiesOf = (G, o) => G.sites.filter(s => s.o === o && isCity(s) && s.ct);
  const clamp = v => Math.max(0, Math.min(100, v));

  // la rabbia di adesso e quella che arriverà se tutto resta com'è (le classi vanno verso il loro livello giusto)
  DM.botMood = function (G, s) {
    const A = DM.ctAnger(G, s), T = A && DM.ctTargets(G, s);
    if (!A) return null;
    const K = Object.keys(T), now = K.reduce((t, k) => t + s.ct[k], 0) / K.length, then = K.reduce((t, k) => t + T[k].t, 0) / K.length;
    return { now: A.v, then: clamp(A.v + now - then), red: A.red, T, K };
  };
  // quanto preoccupa una città (0-100), con gli occhi di questo livello
  DM.botWorry = function (G, s) {
    const M = DM.botMood(G, s), V = lvl(G, s.o);
    if (!M) return 0;
    return s.riv ? Math.max(71, M.now) : Math.max(M.now, M.now + (M.then - M.now) * V.ahead);
  };
  // le guardie in più che servono in città (ogni truppa dentro toglie 5 di rabbia)
  DM.botGuards = function (G, s) {
    const V = lvl(G, s.o), w = on(G) && s.ct ? DM.botWorry(G, s) : 0;
    return w > V.see ? Math.min(V.guard, Math.ceil((w - V.see + 5) / 5)) : 0;
  };

  // ---- 📜 le leggi ----
  // quanto rende una legge, in soldi a giro (a occhio)
  DM.botLawGain = function (G, o, k) {
    const L = citiesOf(G, o), n = L.length, M = DM.moneyOf(G, o), rich = M > 200000;
    const inc = L.reduce((t, s) => t + DM.INCOME[s.k] / 10, 0), mines = G.sites.filter(s => s.o === o && s.k === 'min').length;
    const war = G.players.some((q, i) => i !== o && !q.out && !q.reb && DM.dipWar(G, o, i));
    if (k === 'tasse') return inc * .25;
    if (k === 'comm') return mines * 240;
    if (k === 'leva') return (war ? 9000 : rich ? 3500 : 500) - mines * 60;
    if (k === 'lavori') return (rich ? 5500 : n < 3 ? 1000 : 2500) - 500 * n;
    if (k === 'raz') {   // solo quando manca il cibo
      let g = -1500;
      L.forEach(s => { const I = DM.foodInfo(G, s); if (s.fame) g += 9000; else if (I && I.giri < 3 && I.prod < I.netNeed) g += 4000; });
      return g;
    }
    if (k === 'priv') { const c = DM.capitalOf(G, o); return (c && c.ct && c.ct.n < 35 ? 9000 : 0) - inc * .1; }   // niente colpo di stato
    if (k === 'toll') return -200 + L.reduce((t, s) => t + (DM.cuAnger ? DM.cuAnger(G, s) : 0) * (DM.lawOn(G, o, 'toll') ? 2 : 1) * 150, 0);
    if (k === 'unica') return L.some(s => s.cuQ) ? 1200 : 200;
    if (k === 'integ') return -500 + L.reduce((t, s) => t + Object.values(s.colG || {}).reduce((a, g) => a + Math.max(0, (g.n || 0) - (g.i || 0)), 0) * 900, 0);   // coloni stranieri: meglio integrarli
    return 0;
  };
  // la combinazione migliore: { set: [leggi], sc }
  DM.botLawPlan = function (G, o) {
    const V = lvl(G, o), S = DM.lawsOf(G, o), L = citiesOf(G, o).map(s => ({ s, M: DM.botMood(G, s) })).filter(z => z.M);
    const can = DM.LAWS.filter(z => S.on[z.k] !== undefined || !DM.lawWait(G, o, z.k)), gain = {};
    can.forEach(z => { const g = DM.botLawGain(G, o, z.k); gain[z.k] = S.on[z.k] !== undefined ? g + Math.abs(g) * .25 + 300 : g; });   // quella che c'è già vale un po' di più: si cambia poco
    // quanto cambia il livello giusto di una classe rispetto alle leggi che pesano adesso
    const push = (z, k) => ((z.up || '').includes(k) ? DM.CT.law.up : 0) + ((z.down || '').includes(k) ? z.hard || DM.CT.law.down : 0);
    const score = set => {
      let sc = set.reduce((t, z) => t + gain[z.k], 0);
      const sw = DM.LAWS.filter(z => DM.lawOn(G, o, z.k) !== set.includes(z));
      L.forEach(({ s, M }) => {
        let sum0 = 0, sum1 = 0, bad = 0;
        M.K.forEach(k => {
          const t0 = M.T[k].t, t1 = clamp(t0 + sw.reduce((t, z) => t + (set.includes(z) ? 1 : -1) * push(z, k), 0));
          sum0 += t0; sum1 += t1; if (t1 < DM.CT.red) bad++;
        });
        const then = M.then + (sum0 - sum1) / M.K.length;
        sc -= then * 15 + Math.max(0, then - V.safe) * 700 + Math.max(0, then - 66) * 3000 + bad * 2500;
      });
      return sc;
    };
    let best = { set: [], sc: score([]) };
    const go = (from, set) => {
      for (let i = from; i < can.length; i++) {
        const z = can[i];
        if (gain[z.k] <= -4000 || set.some(y => y.not === z.k || z.not === y.k)) continue;
        const next = set.concat(z), sc = score(next);
        if (sc > best.sc + 1e-9) best = { set: next, sc };
        if (next.length < V.laws) go(i + 1, next);
      }
    };
    go(0, []);
    return { set: best.set.map(z => z.k), sc: best.sc };
  };
  // il bot riguarda le leggi: ogni tanto, o prima se una città preoccupa. Rende quante ne ha cambiate
  DM.botLaws = function (G, o) {
    if (!on(G) || G.p !== o) return 0;
    const V = lvl(G, o), q = G.players[o], S = DM.lawsOf(G, o), r = rn(G), last = q.bl === undefined ? -99 : q.bl;
    const alarm = V.ahead > 0 && Object.keys(S.on).length > 0 && citiesOf(G, o).some(s => DM.botWorry(G, s) > 66);
    if (r < V.from || r - last < (alarm ? 3 : V.every)) return 0;
    q.bl = r;
    const plan = DM.botLawPlan(G, o).set;
    let n = 0;
    Object.keys(S.on).filter(k => !plan.includes(k)).forEach(k => { if (!DM.lawToggle(G, k).err) n++; });
    plan.filter(k => S.on[k] === undefined).forEach(k => { if (!DM.lawToggle(G, k).err) n++; });
    return n;
  };

  // ---- 😀 calmare una città ----
  // quello che manca a una classe (il primo che si può costruire)
  const FIX = { c: ['granaio'], l: ['quart', 'officina'], m: ['mercato'], g: ['caserma'], n: [], p: ['tempio'] };
  DM.botCalm = function (G, o) {   // rende { did: [edifici], at }
    const V = lvl(G, o), out = { did: [], at: null }, put = DM.botCityPut;
    if (!on(G) || G.p !== o) return out;
    const L = citiesOf(G, o).map(s => ({ s, w: DM.botWorry(G, s) })).filter(z => z.w > V.see).sort((a, b) => b.w - a.w);
    for (const { s, w } of L) {
      if (out.did.length >= V.acts) break;
      const M = DM.botMood(G, s), hot = M.red || s.riv || w > 62;
      if (hot && DM.justiceReady(G, s)) { DM.justice(G, s); if (!DM.ctAnger(G, s).red && !DM.rivOn(s)) continue; }   // basta così, per ora
      const need = k => {
        if (k === 'quart') { const lim = DM.popLimit(G, s); return lim > 0 && (s.pop || 0) >= lim * DM.CT.l.roomPct; }
        return k === 'officina' ? DM.cityCount(G, s, k) < 2 : !DM.cityHas(G, s, k);
      };
      const cls = M.K.filter(k => M.T[k].t < 65).sort((a, b) => Math.min(s.ct[a], M.T[a].t) - Math.min(s.ct[b], M.T[b].t));
      const soft = cls.flatMap(k => FIX[k] || []), hard = ['carcere', 'patibolo'];
      const todo = (hot ? hard.concat(soft) : soft.concat(w > V.see + 5 ? ['carcere'] : [])).filter(need);
      const k = todo.find(z => put(G, s, z));
      if (!k) continue;
      out.did.push(k); out.at = out.at || [s.x, s.y];
      if (k === 'patibolo' && hot && DM.justiceReady(G, s)) DM.justice(G, s);   // appena fatto si può già usare
    }
    return out;
  };
  // dove mandare soldati: le città più arrabbiate con poche guardie, [[x, y]…] (un posto per ogni soldato; contro i ribelli anche 3)
  DM.botCalmGo = function (G, o) {
    const L = citiesOf(G, o).map(s => ({ s, n: DM.botGuards(G, s) - DM.guardOf(G, s), w: DM.botWorry(G, s) })).filter(z => z.n > 0).sort((a, b) => b.w - a.w);
    return L.slice(0, 3).flatMap(z => Array.from({ length: DM.rivOn(z.s) ? Math.min(3, z.n) : 1 }, () => [z.s.x, z.s.y]));
  };
  // 🔥 i ribelli da combattere: quelli nelle sue città, e le città indipendenti vicine alle sue (12 cm)
  DM.botRebFoe = function (G, o) {
    let near = null;
    const ok = s => { near = near || G.sites.filter(z => z.o === o && isCity(z)); return !!s && (s.o === o || near.some(z => Math.hypot(z.x - s.x, z.y - s.y) <= 12)); };
    return x => ok(x.reb ? DM.siteById(G, x.reb) : x.k ? x : null);
  };
})(globalThis.DM = globalThis.DM || {});
