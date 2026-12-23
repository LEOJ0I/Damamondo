// Damamondo – 🧪 👑 Regni: 🤖 i bot e la gente (passi 2 e 3, decisi il 23 dicembre): contentezza, leggi, rivolte, coloni, governo.
// - Contentezza: il bot guarda quanta rabbia c'è in ogni città e quale classe sta peggio, e costruisce quello che le manca
//   (Dispensa, Quartiere, Officina, Mercato, Caserma, Tempio). Se non basta: Carcere, Patibolo con la Giustizia, più guardie.
// - Leggi: prova tutte le combinazioni (Facile 1 legge, Normale 2, Difficile 3) e tiene quella che gli rende di più senza far
//   arrabbiare troppo le città. Le cambia di rado; se una città sta per esplodere ci ripensa prima.
// - Rivolte: ora scoppiano anche nelle città dei bot (js/rivolta.js). Facile se ne accorge quando ci sono già i Disordini,
//   Difficile guarda dove sta andando la rabbia e si muove prima.
// - Coloni: dalle città piene a quelle con poca gente o con un popolo diverso; ogni tanto in un regno in pace (a una persona
//   lo chiede, al massimo una volta ogni 14 giri). A chi manda coloni da lui dice di no se lì la gente è nervosa o ha fame.
// - Governo: dal giro 24 (Normale 28, Facile 48) può cambiare, se conviene di parecchio e le città sono tranquille: militare
//   per chi fa la guerra, le Repubbliche per chi è ricco e contento. In Repubblica il Parlamento vota anche per i bot.
// Usa solo quello che può fare una persona (DM.placeField, DM.justice, DM.lawToggle, DM.colSend, DM.govSet). I fatti privati della città (rabbia, leggi,
// Giustizia) non si dicono agli altri: nei messaggi del turno si vedono solo gli edifici. Nessun DOM qui.
(function (DM) {
  'use strict';
  const on = G => !!(G && G.regni && !G.bat && G.phase === 'play');
  const isCity = s => (s.k === 'cap' || s.k === 'citta') && s.par === undefined && !s.ab;
  const rn = G => G.round || 1;
  // see: da quanta rabbia si muove; ahead: quanto conta la rabbia che arriverà (0 = guarda solo quella di adesso)
  // laws: leggi insieme; from: dal giro; every: ogni quanti giri le riguarda; safe: la rabbia che accetta per una legge
  // acts: lavori a turno; guard: guardie in più al massimo
  // col: gruppi di coloni a turno; out: ogni quanti giri ne manda uno fuori; gov: dal giro; gain: quanto deve convenire (soldi a giro)
  const LV = DM.BOT_POPOLO = {
    facile: { see: 70, ahead: 0, laws: 1, from: 14, every: 12, safe: 60, acts: 1, guard: 1, col: 1, out: 24, gov: 48, gain: 9000 },
    normale: { see: 55, ahead: .5, laws: 2, from: 8, every: 8, safe: 55, acts: 1, guard: 3, col: 1, out: 12, gov: 28, gain: 3500 },
    difficile: { see: 45, ahead: 1, laws: 3, from: 4, every: 6, safe: 50, acts: 2, guard: 4, col: 2, out: 8, gov: 24, gain: 2000 }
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
    // (in Repubblica: le leggi nuove solo se il Parlamento dice di sì)
    const votes = k => { const v = DM.govVote ? DM.govVote(G, o, k) : null; return !(DM.govWeak && DM.govWeak(G, o)) && (!v || v.ok); };
    const can = DM.LAWS.filter(z => S.on[z.k] !== undefined || (!DM.lawWait(G, o, z.k) && votes(z.k))), gain = {};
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
  // ---- 🧳 i coloni ----
  // quanti soldi a giro rende una città con p abitanti (sopra quelli di partenza ognuno rende la metà)
  const rent = (s, p) => { const x = p / DM.FOOD.pop[s.k]; return DM.INCOME[s.k] / 10 * (x <= 1 ? x : 1 + (x - 1) / 2); };
  const fed = (G, s) => { const I = DM.foodInfo(G, s); return !s.fame && !!I && (I.giri >= 3 || I.prod >= I.netNeed); };
  // il bot accetta i coloni di un altro a s? '' = sì, se no il motivo (senza raccontare i fatti suoi)
  DM.botColNo = function (G, s) {
    if (!on(G) || !s.ct) return '';
    if (!fed(G, s)) return 'non è il momento';
    return DM.botWorry(G, s) + DM.CO.anger > lvl(G, s.o).see - 5 ? 'non è il momento' : '';
  };
  // manda i gruppi del turno; rende quanti ne sono partiti (o sono stati chiesti)
  DM.botColoni = function (G, o) {
    if (!on(G) || G.p !== o || !DM.colSend) return 0;
    const V = lvl(G, o), q = G.players[o], L = citiesOf(G, o).filter(s => s.pop !== undefined), r = rn(G);
    let n = 0;
    const from = () => L.filter(s => !DM.colError(G, s)).map(s => ({ s, full: s.pop / Math.max(1, DM.popLimit(G, s)) })).filter(z => z.full >= .8 || z.s.pop >= DM.FOOD.pop[z.s.k] * .9).sort((a, b) => b.full - a.full);
    for (const { s, full } of from()) {   // nel suo regno
      if (n >= V.col) break;
      const mine = DM.colCulture(G, s) === o;
      const T = L.filter(b => b !== s && !DM.colError(G, s, b)).map(b => {
        const alien = b.cu ? 100 - (b.cu[o] || 0) : 0, free = 1 - b.pop / Math.max(1, DM.popLimit(G, b)), t = DM.colTrip(G, s, b);
        const sc = (rent(b, b.pop + DM.CO.n) - rent(b, b.pop)) - (rent(s, s.pop) - rent(s, s.pop - DM.CO.n)) + (mine ? alien * 6 : -200) + (full >= .95 ? 150 : 0) + Math.max(0, free - .3) * 200 - t.giri * 25;
        return { b, sc, alien };
      }).filter(z => z.sc > 80).sort((a, b) => b.sc - a.sc);
      // dove si ha fame non si va; gente nuova in una città già arrabbiata peggiora le cose
      const t = T.find(z => !(z.alien > 50 && DM.botWorry(G, z.b) > V.see) && fed(G, z.b));
      if (t && !DM.colSend(G, s, t.b).err) n++;
    }
    // fuori: ogni tanto, da una città piena, coi soldi che avanzano
    if (n < V.col && r >= 10 && r >= (q.bcN || 0) && r - (q.bcR === undefined ? -99 : q.bcR) >= V.out && DM.moneyOf(G, o) > 80000) {
      const last = q.bcTo || {};
      for (const { s } of from()) {
        if (DM.colCulture(G, s) !== o) continue;
        const T = DM.colForeign(G, s).filter(z => !z.err && !z.wait && z.giri <= 5 && r - (last[z.s.o] === undefined ? -99 : last[z.s.o]) >= 14 && !(G.reqs || []).some(x => x.k === 'colo' && x.from === o));
        const t = T.find(z => { const e = DM.colSend(G, s, z.s); if (e.err) q.bcN = r + 4; return !e.err; });   // chi dice di no: si riprova tra un po’
        if (!t) continue;
        q.bcR = r; q.bcTo = Object.assign({}, last, { [t.s.o]: r }); n++;
        break;
      }
    }
    return n;
  };

  // ---- 🏛️ il governo ----
  // quanto conviene ogni governo, in soldi a giro (a occhio)
  DM.botGovScore = function (G, o, k) {
    const L = citiesOf(G, o), V = lvl(G, o), g = DM.GOVS.find(z => z.k === k), cur = DM.govOf(G, o), mean = DM.govMean(G, o);
    const wars = G.players.filter((q, i) => i !== o && !q.out && !q.reb && DM.dipWar(G, o, i)).length, P = G.players[o].ct || {};
    const fought = wars > 0 || (P.b !== undefined && rn(G) - P.b < 8), men = G.units.filter(u => u.o === o && DM.TROOPS[u.t].kind === 'land' && DM.TROOPS[u.t].dmg > 0).length;
    let sc = 0;
    if (k === 'mil') sc = (G.players[o].bw || 0) * (4500 + Math.min(60, men) * 90) + (wars > 1 ? 1500 : 0);   // conta quanto è stato in guerra negli ultimi giri
    if (k === 'mer') sc = G.sites.filter(s => s.o === o && s.k === 'min').length * 170;
    if (k === 'rep') sc = 3200 + L.length * 400;
    if (g.rep) sc += mean >= 64 ? 1200 : mean < 57 ? -9000 : -1500;   // coi voti contrari il Parlamento blocca tutto e si perdono le elezioni
    if (g.rep && fought) sc -= 2500;   // le guerre le vota il Parlamento
    const c = DM.capitalOf(G, o);
    if (!g.rep && k !== cur.k && c && c.ct && c.ct.n < 35) sc += k === 'mon' ? 5000 : -1000;
    const pts = (z, x) => ((z.up || '').includes(x) ? DM.GV.up : 0) + ((z.down || '').includes(x) ? DM.GV.down : 0);
    L.forEach(s => {
      const M = DM.botMood(G, s);
      if (!M) return;
      let d = 0, bad = 0;
      M.K.forEach(x => { const t1 = clamp(M.T[x].t - pts(cur, x) + pts(g, x)); d += M.T[x].t - t1; if (t1 < DM.CT.red) bad++; });
      const then = M.then + d / M.K.length;
      sc -= then * 15 + Math.max(0, then - V.safe) * 700 + bad * 2500;
    });
    return sc;
  };
  // cambia governo se conviene davvero; rende il governo nuovo o ''
  DM.botGov = function (G, o) {
    if (!on(G) || G.p !== o || !DM.govSet) return '';
    const V = lvl(G, o), q = G.players[o], r = rn(G), last = q.bg === undefined ? -99 : q.bg;
    q.bw = Math.round(((q.bw || 0) * .93 + (G.players.some((z, i) => i !== o && !z.out && !z.reb && DM.dipWar(G, o, i)) ? .07 : 0)) * 1e3) / 1e3;   // quanta guerra fa, da 0 a 1
    if (r < V.gov || r - last < 4 || DM.govWait(G, o) || DM.govOf(G, o) === undefined) return '';
    q.bg = r;
    // per 3 giri la rabbia sale di 15: solo se le città lo reggono
    if (citiesOf(G, o).some(s => s.riv || DM.ctAnger(G, s).v + DM.GV.anger > DM.CT.anger.red - 3)) return '';
    const cur = DM.govOf(G, o).k, S = DM.GOVS.map(g => ({ k: g.k, sc: DM.botGovScore(G, o, g.k) })).sort((a, b) => b.sc - a.sc), now = S.find(z => z.k === cur).sc;
    return S[0].k !== cur && S[0].sc > now + V.gain && !DM.govSet(G, S[0].k).err ? S[0].k : '';
  };

  // 🔥 i ribelli da combattere: quelli nelle sue città, e le città indipendenti vicine alle sue (12 cm)
  DM.botRebFoe = function (G, o) {
    let near = null;
    const ok = s => { near = near || G.sites.filter(z => z.o === o && isCity(z)); return !!s && (s.o === o || near.some(z => Math.hypot(z.x - s.x, z.y - s.y) <= 12)); };
    return x => ok(x.reb ? DM.siteById(G, x.reb) : x.k ? x : null);
  };
})(globalThis.DM = globalThis.DM || {});
