// Damamondo – 🧪 👑 Regni: 🤖 i bot e le navi nuove (passo 4, deciso il 23 dicembre).
// - 🚤 Corvetta: quando un Sottomarino nemico si è fatto vedere negli ultimi 12 giri. Gli dà la caccia; se non ce ne sono fa
//   la scorta a Corazzate e Portaerei (il suo sonar le protegge).
// - 🛡️ Corazzata: i bot ricchi, in guerra con chi sta oltre il mare. Colpisce le città sulla costa da lontano e scappa da
//   Sottomarini e Bombardieri.
// - 🔱 Sottomarini: contro chi ha navi. Vanno in branco (fino a 6) e cercano prima le navi grandi.
// - 🛫 Portaerei: solo Difficile, solo coi milioni. Sta al largo; Caccia ed Elicotteri decollano, colpiscono e tornano.
// - Le navi molto rovinate tornano nel Porto a ripararsi. Facile usa solo la Corvetta.
// - Chi non ha il mare, o non ha nemici oltre il mare, non spende soldi in navi.
// Il bot sa solo quello che vede una persona: i Sottomarini nascosti non li conta. Usa solo DM.buy, DM.formArmy, DM.board…
// Nessun DOM qui. Il turno vero e proprio sta in js/bot.js, che chiama DM.botNavi.
(function (DM) {
  'use strict';
  const T = () => DM.TROOPS;
  const on = G => !!(G && G.regni && !G.bat && G.phase === 'play' && T().v && T().q && T().p);
  // v, N, U, q, p: quante al massimo; rich: da quanti soldi la Corazzata; carrier: da quanti soldi la Portaerei; buys: navi a turno
  const LV = DM.BOT_NAVI = {
    facile: { v: 1, N: 0, U: 0, q: 0, p: 0, rich: Infinity, carrier: Infinity, buys: 1 },
    normale: { v: 2, N: 3, U: 3, q: 1, p: 0, rich: 350000, carrier: Infinity, buys: 2 },
    difficile: { v: 3, N: 4, U: 6, q: 2, p: 1, rich: 250000, carrier: 1600000, buys: 3 }
  };
  const SEEN = 12;   // per quanti giri si ricorda di un Sottomarino visto
  const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const isSea = u => T()[u.t].kind === 'sea';
  const BIG = 'qp';

  // X: quello che serve da js/bot.js (attempt, say, roadMove, netOf, foe, visible, toward, march, ring)
  DM.botNavi = function (G, o, X) {
    if (!on(G)) return null;
    const { attempt, say, roadMove, netOf, foe, visible, toward, march, ring } = X, V = LV[(G.bots || [])[o]] || LV.normale, q = G.players[o], who = G.names[o];
    const mine = z => z.o === o, own = () => G.units.filter(u => u.o === o && !u.carried);
    const count = k => G.units.filter(u => u.o === o && u.t === k).length;
    const foes = () => G.units.filter(u => foe(u) && !u.carried && visible(u));
    const ports = () => G.sites.filter(s => mine(s) && s.k === 'porto' && DM.openSea(G, s.x, s.y));
    const nearest = (L, u) => L.slice().sort((a, b) => d2(a, u) - d2(b, u))[0] || null;
    let r;

    // i Sottomarini nemici che si vedono adesso (hanno appena sparato, o li vede una Corvetta): se li ricorda
    const spotted = foes().filter(u => u.t === 'U');
    if (spotted.length) { const c = DM.capitalOf(G, o) || spotted[0], s = nearest(spotted, c); q.bsub = [G.round, +s.x.toFixed(2), +s.y.toFixed(2)]; }
    const subs = () => !!q.bsub && G.round - q.bsub[0] <= SEEN;

    // over: gli edifici nemici sulla costa che a piedi non si raggiungono (lo dice js/bot.js, che ha la mappa delle strade)
    const coast = z => ring(z.x, z.y, .6, 2.4, .6, 12).some(([x, y]) => DM.openSea(G, x, y));
    let overL = null;
    const over = () => overL || (overL = X.over().filter(coast));

    // --- cosa comprare, in ordine ---
    function wish() {
      const W = [], add = (k, n) => { for (let i = count(k); i < Math.min(n, V[k]); i++) W.push(k); };
      const money = DM.moneyOf(G, o);
      if (subs()) add('v', V.v);
      const wet = foes().filter(isSea), sea = over().length > 0;
      if (V.q && sea && money > V.rich) add('q', 1 + Math.floor(money / (V.rich * 4)));
      if (V.N && sea) add('N', V.N);
      // i Sottomarini costano rame e petrolio: solo contro chi ha navi, di più se sono tante o grandi
      if (V.U && wet.length) add('U', wet.some(u => BIG.includes(u.t)) ? V.U : Math.min(V.U, 1 + Math.floor(wet.length / 2)));
      if (V.v > 1 && count('q') + count('p') > 0) add('v', 1);   // la scorta
      if (V.p && sea && money > V.carrier) add('p', 1);
      return W;
    }
    // chi risparmia petrolio per una nave grande: con i nemici solo oltre il mare non compra Carrarmati (e la Nave la paga col carbone)
    const saving = () => { const W = wish(); return W.includes('q') || W.includes('p'); };
    const oil = () => G.sites.reduce((t, s) => t + (mine(s) ? s.inv.mat.petrolio || 0 : 0), 0);
    function wants(L, overseas) { return overseas && saving() && oil() < 4000 ? L.filter(k => !(T()[k] && T()[k].kind === 'land' && DM.COST[k] && DM.COST[k].every(c => c.r.petrolio))) : L; }
    // i materiali che servono: così non li vende e cerca le Miniere giuste
    function needs(need) {
      [...new Set(wish())].forEach(k => { const c = DM.COST[k][0].r; Object.keys(c).forEach(m => { need[m] = Math.max(need[m] || 0, c[m]); }); });
      return need;
    }
    // i Porti dove arrivano soldi e materiali: dentro una città, o collegati alla Capitale da una strada
    const linked = () => { const c = DM.capitalOf(G, o), N = c ? netOf(c) : []; return ports().filter(p => { const s = DM.purseSite(G, p); return s === c || N.includes(s); }); };
    // un Porto sul mare vero: dentro una città che tocca l'acqua (la Capitale per prima)
    function* harbour() {
      const cap = DM.capitalOf(G, o);
      if (!cap || !wish().length || linked().length) return;
      const L = G.sites.filter(s => mine(s) && (s.k === 'cap' || s.k === 'citta') && !s.ab && (s === cap || netOf(cap).includes(s))).sort((a, b) => (b === cap) - (a === cap));
      const s = L.find(z => {
        if (!DM.troopNear(G, o, z.x, z.y, 2) || G.sites.some(p => p.par === z.id && p.k === 'porto')) return false;
        const W = DM.cityWater ? DM.cityWater(G, z) : [], w = W.find(([x, y]) => !DM.portError(G, x, y));
        return !!w && DM.openSea(G, w[0], w[1]);
      });
      if (!s) return;   // (se c'è già un Porto fuori città, la strada la fa js/botregni.js)
      if (!(q.res.porto > 0) && !attempt(G, () => DM.buy(G, cap || s, 'porto'))) return;
      if (q.res.porto > 0 && (r = attempt(G, () => DM.buildInside(G, s, 'porto')))) yield say({ msg: who + ' costruisce un Porto in città.' }, 'act', [s.x, s.y]);
    }
    // paga nel Porto: quello che manca arriva dalla Capitale lungo le strade. true = si può comprare lì
    function fund(p, k, keep) {
      return (DM.costOf ? DM.costOf(G, k, p) : DM.COST[k]).filter(c => !(k === 'N' && c.r.petrolio && oil() < 3000 && saving())).some(c => afford(p, c, keep));
    }
    function afford(p, cost, keep) {
      const I = DM.purse(G, p), cap = DM.capitalOf(G, o);
      if (DM.canPay([I], cost)) return I.mon - cost.m >= (cap && DM.purse(G, cap) === I ? keep : 0);
      if (!cap || DM.purse(G, cap) === I || !netOf(cap).includes(DM.purseSite(G, p)) || DM.roadBlocked(G, cap) || DM.roadBlocked(G, DM.purseSite(G, p))) return false;
      const C = DM.purse(G, cap), items = { mon: Math.max(0, cost.m - I.mon) };
      Object.keys(cost.r).forEach(m => { items[m] = Math.max(0, cost.r[m] - (I.mat[m] || 0)); });
      if (C.mon - items.mon < keep || Object.keys(cost.r).some(m => (C.mat[m] || 0) < items[m])) return false;
      roadMove(cap, DM.purseSite(G, p), items);
      return DM.canPay([DM.purse(G, p)], cost);
    }
    function* shop(keep) {
      yield* harbour();
      const P = linked().filter(p => !DM.roadBlocked(G, p));
      if (!P.length) return;
      const got = [], no = new Set();
      let at = null;
      for (const k of wish()) {
        if (got.length >= V.buys) break;
        if (no.has(k)) continue;
        const p = P.find(z => fund(z, k, keep) && attempt(G, () => DM.buy(G, z, k)));
        if (p) { got.push(k); at = at || p; } else no.add(k);
      }
      // gli aerei della Portaerei: due a turno, coi soldi che avanzano
      if (count('p')) for (const [k, n] of [['J', 6], ['E', 3]]) {
        if (count(k) >= n || DM.moneyOf(G, o) < 400000) continue;
        const s = G.sites.filter(z => mine(z) && z.k === (k === 'J' ? 'aer' : 'cap')).find(z => fund(z, k, keep) && attempt(G, () => DM.buy(G, z, k)));
        if (s) { got.push(k); at = at || s; }
      }
      if (!got.length) return;
      const c = {}; got.forEach(k => { c[k] = (c[k] || 0) + 1; });
      yield say({ msg: who + ' compra: ' + Object.keys(c).map(k => DM.nameOf(k) + (c[k] > 1 ? ' ×' + c[k] : '')).join(', ') + '.' }, 'act', [at.x, at.y]);
    }

    // --- le flotte: la Corazzata con la sua scorta, i Sottomarini in branco ---
    function* fleets() {
      const free = () => own().filter(u => isSea(u) && !u.g && !u.m && !DM.frozen(G, u) && !weak([u]));
      const join = (u, L, max) => { const g = [u]; for (const v of L) if (g.length < max && v !== u && !DM.pickError(G, g, v)) g.push(v); return g; };
      const make = function* (g) { if (g.length > 1 && (r = attempt(G, () => { const f = DM.formArmy(G, g); return f.err ? '' : f.msg; }))) yield say(r, 'army', [g[0].x, g[0].y]); };
      for (const u of free().filter(v => v.t === 'q')) yield* make(join(u, free().filter(v => v.t === 'v'), 3));
      for (const u of free().filter(v => v.t === 'U')) if (!u.g) yield* make(join(u, free().filter(v => v.t === 'U'), 6));
    }

    // --- le mosse: null = decide js/bot.js; { stay } = resta dov'è (goal: la rotta si calcola solo per chi si muove davvero) ---
    const life = A => A.reduce((t, v) => t + v.hp, 0) / A.reduce((t, v) => t + (v.mx || T()[v.t].hp), 0);
    const weak = A => { const p = nearest(ports(), A[0]), l = life(A); return !!p && (l < .35 || (l < .8 && d2(p, A[0]) < .3)); };
    const stay = { stay: true };
    function goal(u, A) {
      const kind = T()[u.t].kind, has = k => A.some(v => v.t === k);
      if (kind === 'air') return plane(u, A);
      if (kind !== 'sea' || !'vUqpN'.includes(u.t)) return null;
      const home = nearest(ports(), u), F = foes();
      if (weak(A)) return d2(home, u) < .3 ? stay : { goal: [home.x, home.y], score: 31 };   // a ripararsi nel Porto
      const R = DM.stat(G, u)[1];
      if (has('q') || has('p')) {
        // chi le affonda: i Sottomarini che si vedono (se non c'è la Corvetta) e i Bombardieri
        const bad = F.filter(e => (e.t === 'U' && !has('v') && d2(e, u) < 5) || (e.t === 'b' && has('q') && d2(e, u) < 8));
        if (bad.length) { const e = nearest(bad, u), g = away(u, e, home); return g ? { goal: g, score: 30 } : null; }
      }
      if (has('p')) return carrier(u);
      if (has('q')) { const g = march(u, A); return g ? { goal: g, score: 29 } : stay; }
      if (u.t === 'v') {
        const s = nearest(F.filter(e => e.t === 'U' && d2(e, u) < 20), u);
        if (s) return d2(s, u) <= R ? stay : { goal: () => toward(u, s, R * .7), score: 30 };
        if (subs() && G.round - q.bsub[0] <= 4 && Math.hypot(u.x - q.bsub[1], u.y - q.bsub[2]) > 1) return { goal: () => toward(u, { x: q.bsub[1], y: q.bsub[2] }, .5), score: 24 };   // dove l'ha visto l'ultima volta
        const big = nearest(own().filter(w => BIG.includes(w.t)), u);
        if (big) return d2(big, u) <= .8 ? stay : { goal: () => toward(u, big, .5), score: 26 };
        return stay;   // da sola contro le città non serve
      }
      if (u.t === 'U') {
        const s = F.filter(e => isSea(e) && d2(e, u) < 14).sort((a, b) => prey(b) - prey(a) || d2(a, u) - d2(b, u))[0];
        if (s) return d2(s, u) <= R ? stay : { goal: () => toward(u, s, R * .8), score: 29 };
        return A.length > 1 || count('U') < 2 ? null : pack(u);
      }
      return null;
    }
    const prey = e => BIG.includes(e.t) ? 3 : e.t === 'N' || e.t === 'X' ? 2 : e.t === 'U' ? 1 : 0;   // prima le navi grandi
    // un Sottomarino da solo aspetta gli altri (se sono vicini) per fare il branco
    function pack(u) {
      const v = nearest(own().filter(w => w.t === 'U' && w !== u && d2(w, u) < 6), u);
      return !v ? null : d2(v, u) <= .9 ? stay : { goal: () => toward(u, v, .4), score: 25 };
    }
    // via dal pericolo: il punto di mare più lontano, meglio se verso casa
    function away(u, e, home) {
      const v = Math.max(.8, DM.baseSpeed(G, u.t, u.x, u.y, o) || 1);
      const L = ring(u.x, u.y, v * .9, v * .9, 1, 16).filter(([x, y]) => DM.canStand(G, u.t, x, y, o) && DM.openSea(G, x, y));
      const sc = ([x, y]) => Math.hypot(x - e.x, y - e.y) - (home ? Math.hypot(x - home.x, y - home.y) * .3 : 0);
      return L.sort((a, b) => sc(b) - sc(a))[0] || null;
    }

    // --- 🛫 la Portaerei ---
    const REACH = 9, KEEP = 6;   // fin dove vanno a colpire i suoi aerei; quanto resta lontana dalla costa nemica
    const carriers = () => own().filter(u => u.t === 'p');
    const targetFor = c => foes().filter(e => d2(e, c) <= REACH).concat(G.sites.filter(z => foe(z) && !z.par && d2(z, c) <= REACH)).length > 0;
    const room = (c, t) => { const H = T().p.hangar[t]; return !!H && DM.hangarOf(G, c).filter(u => u.t === t).length < H; };
    function carrier(u) {
      const z = nearest(over(), u);
      if (!z || !DM.hangarOf(G, u).length) return stay;   // senza aerei resta nel Porto
      return d2(z, u) <= KEEP + 1 ? stay : { goal: () => toward(u, z, KEEP), score: 27 };
    }
    // gli aerei della Portaerei: chi ha sparato (o non ha niente vicino) torna a bordo; quelli nuovi la raggiungono
    function plane(u, A) {
      if (!V.p || A.length > 1 || !T().p.hangar[u.t]) return null;
      const c = (u.cv && carriers().find(z => z.id === u.cv)) || nearest(carriers().filter(z => room(z, u.t) && d2(z, u) < 30), u);
      if (!c || !room(c, u.t)) return null;
      if (d2(c, u) <= 1) return u.s || !targetFor(c) ? stay : null;
      return u.s || !u.cv || !targetFor(c) ? { goal: [c.x, c.y], score: 27 } : null;
    }
    function* launch() {
      for (const c of carriers()) {
        if (!targetFor(c)) continue;
        const L = DM.hangarOf(G, c).filter(u => !u.m && !u.s && life([u]) > .4).slice(0, 4);
        let n = 0;
        for (const u of L) if (attempt(G, () => DM.unboard(G, c, u))) n++;
        if (n) yield say({ msg: '🛫 ' + who + ': ' + (n === 1 ? 'un aereo decolla' : n + ' aerei decollano') + ' dalla Portaerei.' }, 'act', [c.x, c.y]);
      }
    }
    function* land() {
      for (const c of carriers()) {
        let n = 0;
        for (const u of own().filter(v => T().p.hangar[v.t] && !v.g && d2(v, c) <= 1)) if (room(c, u.t) && attempt(G, () => DM.board(G, c, u))) n++;
        if (n) yield say({ msg: '🛬 ' + who + ': ' + (n === 1 ? 'un aereo atterra' : n + ' aerei atterrano') + ' sulla Portaerei.' }, 'act', [c.x, c.y]);
      }
    }

    // --- a chi sparare prima (E: i bersagli a tiro, già in ordine) ---
    function aim(A, E) {
      const has = k => A.some(v => v.t === k);
      const val = has('U') ? e => e.k ? 0 : isSea(e) ? 2 + prey(e) : 1
        : has('v') && E.some(e => e.t === 'U') ? e => e.t === 'U' ? 1 : 0
        : has('q') ? e => e.k === 'cap' || e.k === 'citta' ? 3 : e.k ? 2 : isSea(e) ? 2.5 : 1
        : has('b') ? e => e.t === 'q' ? 3 : e.k ? 2 : 1 : null;
      return val ? E.sort((a, b) => val(b) - val(a)) : E;   // (l'ordine di prima resta tra quelli uguali)
    }
    return { V, wish, wants, needs, shop, fleets, goal, launch, land, aim, over };
  };
})(globalThis.DM = globalThis.DM || {});
