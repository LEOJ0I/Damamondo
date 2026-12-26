// Damamondo – 🧪 👑 Regni: 🕊️ la pace coi bot (decisa il 23 dicembre).
// - In Regni i bot cominciano in pace con tutti (DM.dipSetup, js/alliance.js). Dal giro 12 (Facile 18, Difficile 8) un bot può
//   dichiarare guerra a un vicino, uno alla volta: sceglie chi è vicino e più debole. Più a lungo sta in pace, meno pretende.
// - Accetta la pace che gli chiedi se la guerra dura da almeno 4 giri e sta perdendo, o combatte con più stati, o la guerra è
//   lunga (12 giri) e nessuno vince. Quando perde di brutto la propone lui (tra bot si fa subito).
// - Dopo la pace un bot non attacca lo stesso stato per 10 giri.
// La forza = i soldi delle truppe che combattono, 10.000 per ogni città e un quarto dei soldi in cassa.
// Le alleanze coi bot: js/botallea.js.
// G.pax = { 'a:b': giro dell'ultima pace }; G.bd = { bot: { ask: { stato: giro } } }. Nessun DOM qui.
(function (DM) {
  'use strict';
  const BP = DM.BP = { from: { facile: 18, normale: 12, difficile: 8 }, chance: .2, cm: 25, truce: 10, rest: 6, need: 1.4, ease: .03, min: .7,
    early: 4, lose: .8, two: 1.1, long: 12, even: 1.5, beg: .5, begWait: 6, city: 10000 };
  const on = G => !!(G && G.regni && G.dip && !G.bat && G.phase === 'play');
  const rn = G => G.round || 1;
  const bot = (G, o) => !!(DM.isBot && DM.isBot(G, o));
  const live = (G, o) => !!G.players[o] && !G.players[o].out && !G.players[o].reb;
  const key = (a, b) => Math.min(a, b) + ':' + Math.max(a, b);
  const giri = n => n + (n === 1 ? ' giro' : ' giri');
  const wars = (G, o) => G.players.map((q, i) => i).filter(i => i !== o && live(G, i) && DM.dipWar(G, o, i));
  const warOf = (G, a, b) => (G.dw || []).find(w => (w.a === a && w.b === b) || (w.a === b && w.b === a));
  const isCity = s => (s.k === 'cap' || s.k === 'citta') && !s.par && !s.ab;

  DM.botPower = function (G, o) {
    let p = 0;
    G.units.forEach(u => { const t = DM.TROOPS[u.t]; if (u.o !== o || !t || !(t.dmg > 0)) return; const c = DM.COST[u.t]; p += (c && c[0] ? c[0].m : 1000) * Math.max(.2, Math.min(1, u.hp / t.hp)); });
    G.sites.forEach(s => { if (s.o !== o) return; if (isCity(s)) p += BP.city; p += (s.inv && s.inv.mon || 0) / 4; });
    return Math.max(1, p);
  };
  const ratio = (G, a, b) => DM.botPower(G, a) / DM.botPower(G, b);
  // quanto sono lontane le città più vicine dei due stati
  function gap(G, a, b) {
    const A = G.sites.filter(s => s.o === a && isCity(s)), B = G.sites.filter(s => s.o === b && isCity(s));
    let d = Infinity;
    A.forEach(s => B.forEach(z => { d = Math.min(d, Math.hypot(s.x - z.x, s.y - z.y)); }));
    return d;
  }
  // il bot b accetta la pace di a? '' = sì, se no il motivo del no
  DM.botPeaceNo = function (G, b, a) {
    const w = warOf(G, a, b), age = w ? rn(G) - w.r : 0, x = ratio(G, b, a);
    if (age < BP.early) return 'la guerra è appena cominciata (riprova tra ' + giri(BP.early - age) + ')';
    if (x < BP.lose || (wars(G, b).length > 1 && x < BP.two) || (age >= BP.long && x < BP.even)) return '';
    return x > 1.2 ? 'pensa di vincere' : 'vuole ancora combattere';
  };
  // la risposta di un bot a chi gli chiede la pace (la chiama js/alliance.js)
  DM.botPeace = function (G, b, a) {
    if (!on(G)) return undefined;
    const no = DM.botPeaceNo(G, b, a);
    if (no) return G.names[b] + ' 🤖 dice di no: ' + no + '.';
    return DM.makePeace(G, a, b);
  };
  // a chi il bot o vuole fare guerra (-1 = a nessuno)
  DM.botTarget = function (G, o) {
    const from = BP.from[G.bots[o]] || BP.from.normale, r = rn(G);
    if (r < from || wars(G, o).length) return -1;
    const last = Math.max(from, ...Object.keys(G.pax || {}).filter(k => k.split(':').includes(String(o))).map(k => G.pax[k] + BP.rest));
    if (r < last) return -1;
    const need = Math.max(BP.min, BP.need - BP.ease * (r - last));   // più a lungo è in pace, meno pretende
    const L = G.players.map((q, i) => i).filter(i => i !== o && live(G, i) && DM.noWar(G, o, i) && r - ((G.pax || {})[key(o, i)] || -99) >= BP.truce)
      .map(i => ({ i, d: gap(G, o, i), x: ratio(G, o, i) })).filter(z => z.x >= need && z.d < Infinity);
    const near = L.filter(z => z.d <= BP.cm), all = near.length ? near : r - last > 15 ? L : [];   // lontano solo se vicino non c'è nessuno
    all.sort((a, b) => b.x / (b.d + 5) - a.x / (a.d + 5) || a.i - b.i);
    return all.length ? all[0].i : -1;
  };
  // all'inizio del turno del bot
  DM.botDiplo = function (G, o) {
    if (!on(G) || !bot(G, o) || !live(G, o)) return;
    const B = (G.bd = G.bd || {})[o] = G.bd[o] || { ask: {} };
    wars(G, o).forEach(i => {   // sta perdendo di brutto: chiede la pace
      if (rn(G) - warOf(G, o, i).r < BP.early || ratio(G, o, i) >= BP.beg || rn(G) - (B.ask[i] === undefined ? -99 : B.ask[i]) < BP.begWait) return;
      B.ask[i] = rn(G);
      if (!bot(G, i)) DM.askPeace(G, o, i);
      else if (!DM.botPeaceNo(G, i, o) || DM.rand() < .35) DM.makePeace(G, o, i);
    });
    const t = DM.botTarget(G, o);
    if (t >= 0 && DM.rand() < BP.chance) DM.declareWar(G, o, t);
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    if (on(G)) DM.botDiplo(G, G.p);
    return r;
  };
})(globalThis.DM = globalThis.DM || {});
