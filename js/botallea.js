// Damamondo – 🧪 👑 Regni: 🤝 le alleanze coi bot (idea del giocatore, decise il 26 dicembre).
// - Un bot accetta se gli conviene: un nemico in comune, o un vicino molto più forte che gli fa paura. Se è indeciso chiede qualcosa:
//   soldi (passano subito), minerali (da portare in un suo edificio entro 12 giri, anche in più viaggi) o di entrare nella sua guerra.
// - Dice di no a chi è in guerra con lui, a chi l'ha tradito (per 40 giri) e a chi è troppo forte. Un'alleanza coi bot è in due;
//   con almeno 5 stati in gioco può arrivare a 3 (ne restano fuori almeno 2), e deve andare bene anche al bot che c'è già.
// - Se attaccano il suo alleato entra in guerra entro 2 giri (se non è troppo debole) e manda le truppe a difendere le sue città.
// - Quando è nei guai propone lui l'alleanza. Se non gli serve più avvisa e se ne va 3 giri dopo.
// - Tradire = lasciarlo mentre è in guerra, o dichiarargli guerra entro 10 giri dall'uscita.
// G.ba = { id, deals: [{ id, a: chi chiede, b: il bot, k: 'mon'|'mat'|'war', m, q, x, got, r, end }], tr: [{ o, b, r }], out: { 'a:b': giro },
//          at: { bot: da che giro è alleato }, bye: { bot: giro }, ask: { 'bot:stato': giro }, sad: { 'bot:nemico': giro } }
// (un accordo con "end" è accettato: si aspettano i minerali). Nessun DOM qui.
(function (DM) {
  'use strict';
  const BA = DM.BA = { days: 12, offer: 5, betray: 40, after: 10, bye: 3, stay: 15, fear: 1.6, terror: 2.5, big: 3, weak: .3, help: .5, askWait: 12, ask: .35, aid: 5, far: 30, three: 5, mon: [10000, 30000], pts: 10 };
  const on = DM.botAllyOn = G => !!(G && G.regni && G.dip && !G.bat && !G.zb && G.phase === 'play');
  const rn = G => G.round || 1, bot = (G, o) => !!(DM.isBot && DM.isBot(G, o));
  const live = (G, o) => !!G.players[o] && !G.players[o].out && !G.players[o].reb;
  const key = (a, b) => Math.min(a, b) + ':' + Math.max(a, b), giri = n => n + (n === 1 ? ' giro' : ' giri');
  const st = G => G.ba || (G.ba = { id: 0, deals: [], tr: [], out: {}, at: {}, bye: {}, ask: {}, sad: {} });
  const ratio = (G, a, b) => DM.botPower(G, a) / DM.botPower(G, b);
  const others = (G, ...no) => G.players.map((q, i) => i).filter(i => !no.includes(i) && live(G, i));
  const wars = (G, o) => others(G, o).filter(i => DM.dipWar(G, o, i));
  const isCity = s => (s.k === 'cap' || s.k === 'citta') && !s.par && !s.ab;
  const nice = (m, q) => DM.fmtQty(m, q) + ' di ' + DM.nameOf(m).toLowerCase();
  function near(G, a, b) {
    const A = G.sites.filter(s => s.o === a && isCity(s)), B = G.sites.filter(s => s.o === b && isCity(s));
    return A.some(s => B.some(z => Math.hypot(s.x - z.x, s.y - z.y) <= DM.BP.cm));
  }
  const team = (G, o) => [o].concat(DM.allies(G, o));
  // quanti stati può avere un'alleanza coi bot, e se ci stanno i gruppi di a e di b (tra giocatori veri non c'è limite)
  DM.allyMax = G => G.players.filter((q, i) => live(G, i)).length >= BA.three ? 3 : 2;
  DM.allyFits = (G, a, b) => { const U = new Set(team(G, a).concat(team(G, b))); return ![...U].some(o => bot(G, o)) || U.size <= DM.allyMax(G); };
  const tooMany = G => DM.allyMax(G) === 3 ? 'l’alleanza sarebbe troppo grande (coi bot al massimo 3 stati)' : 'con meno di ' + BA.three + ' stati in gioco un’alleanza coi bot è solo in due';
  const betrayal = (G, o, b) => (G.ba ? G.ba.tr : []).filter(t => t.o === o && (b === undefined || t.b === b) && rn(G) - t.r < BA.betray).pop();

  // quanto conviene al bot b l'alleanza con a: { no } = il motivo del no; se no { s, why }: da 3 in su accetta subito, sotto chiede qualcosa
  DM.botAllyView = function (G, b, a) {
    if (DM.dipWar(G, a, b)) return { no: 'siete in guerra (prima fate la pace)' };
    const t = betrayal(G, a, b);
    if (t) return { no: 'lo hai tradito, e non si fida fino al giro ' + (t.r + BA.betray) };
    if (!DM.allyFits(G, a, b)) return { no: tooMany(G) };
    const ex = DM.allies(G, a).find(x => DM.dipWar(G, b, x));
    if (ex !== undefined) return { no: 'è in guerra con ' + G.names[ex] + ', che è tuo alleato' };
    const W = wars(G, b), both = W.find(x => DM.dipWar(G, a, x)), p = ratio(G, a, b);
    if (p >= BA.big) return { no: 'sei troppo forte: ha paura di te' };
    let s = 0, why = '';
    if (both !== undefined) { s = 3; why = 'avete un nemico in comune, ' + G.names[both]; }
    else {
      if (p < BA.weak) return { no: 'sei troppo debole per dargli una mano' };
      const foe = W.sort((x, y) => ratio(G, y, x) - 1)[0];
      const F = others(G, a, b, ...DM.allies(G, a), ...DM.allies(G, b)).filter(x => near(G, b, x)).map(x => ({ x, p: ratio(G, x, b) })).sort((x, y) => y.p - x.p)[0];
      if (foe !== undefined) { s = 2; why = 'è in guerra con ' + G.names[foe]; }
      if (F && F.p >= BA.fear) { s = F.p >= BA.terror ? 3 : 2; why = 'ha paura di ' + G.names[F.x] + ', che è molto più forte'; }
      if (!s) return { no: 'non gli serve un alleato (non avete nemici in comune e nessun vicino gli fa paura)' };
    }
    const bad = (G.ba ? G.ba.tr : []).filter(t => t.o === a && t.b !== b && rn(G) - t.r < BA.betray).length;
    s -= bad;
    if (s <= 0) return { no: 'non si fida: hai tradito un altro alleato' };
    return { s, why, W };
  };
  // cosa chiede (solo quello che a può dare): una guerra, soldi o minerali che ha o che si scavano nelle sue miniere
  function price(G, b, a, V) {
    const L = [], x = V.W.find(i => !DM.dipWar(G, a, i) && !DM.allied(G, a, i));
    if (x !== undefined) L.push({ k: 'war', x });
    const mon = Math.floor(DM.moneyOf(G, a) * .4 / 5000) * 5000;
    if (mon >= BA.mon[0]) L.push({ k: 'mon', q: Math.min(BA.mon[1], mon) });
    const S = G.sites.filter(s => s.o === a), sum = o => m => G.sites.reduce((t, s) => t + (s.o === o && s.inv && s.inv.mat[m] || 0), 0), mine = sum(a), his = sum(b);
    const M = DM.MATERIALS.map(m => {
      const per = DM.QTY[m], [lot, cost] = DM.BANK[m] || [per, 1000], step = cost > 15000 ? lot / 2 : lot;   // di quelli cari ne chiede poco
      const n = Math.max(mine(m) * .6, S.some(s => s.k === 'min' && s.mt === m) ? per * 2 : 0);
      return { m, q: Math.floor(Math.min(n, BA.pts * per, Math.max(step, BA.mon[1] / cost * lot)) / step) * step, w: his(m) / per };   // mai più di mezzo Carro, né più del valore dei soldi
    }).filter(z => z.q > 0).sort((p, q) => p.w - q.w).slice(0, 3);   // quello che al bot manca di più
    if (M.length) { const z = M[Math.floor(DM.rand() * M.length)]; L.push({ k: 'mat', m: z.m, q: z.q }); }
    return L.length ? L[Math.floor(DM.rand() * L.length)] : null;
  }
  DM.dealWhat = (G, d) => d.k === 'war' ? 'che dichiari guerra a ' + G.names[d.x] : d.k === 'mon' ? DM.fmtN(d.q) + ' soldi' : nice(d.m, d.q);
  // gli accordi che riguardano a (l'offerta da accettare, o i minerali da consegnare)
  DM.dealsOf = (G, a) => (G.ba ? G.ba.deals : []).filter(d => d.a === a);
  const drop = (G, d) => { G.ba.deals = G.ba.deals.filter(z => z !== d); };
  const promised = (G, b, a) => (G.ba ? G.ba.deals : []).find(d => d.b === b && d.a !== a && d.end);

  // il bot b, che è già alleato con uno dei due, lascia entrare o nell'alleanza? '' = sì, se no il motivo
  function veto(G, b, o) {
    const t = betrayal(G, o, b);
    return DM.dipWar(G, b, o) ? 'è in guerra con ' + G.names[o] : t ? 'non si fida di ' + G.names[o] + ', che lo ha tradito' : ratio(G, o, b) >= BA.big ? 'ha paura di ' + G.names[o] + ', che è troppo forte' : '';
  }
  // la risposta dei bot a chi chiede (js/alliance.js, makeReq): undefined = non è Regni, o decidono i giocatori veri (in r.to restano solo loro)
  DM.botAllyReply = function (G, r) {
    const B = r.to.filter(o => bot(G, o)), a = r.from, H = r.to.filter(o => !bot(G, o));
    if (!on(G) || !B.length || !['ally', 'use', 'win'].includes(r.k)) return undefined;
    const b = r.k === 'ally' ? r.b : B[0], who = G.names[b] + ' 🤖 ';
    if (r.k === 'use') return who + 'dice di no: presta i suoi edifici solo a un alleato.';
    if (r.k === 'win') {
      if (H.length) { r.to = H; return undefined; }   // i bot ci stanno: si chiede agli altri
      G.winners = [a].concat(DM.allies(G, a)).sort((x, y) => x - y);
      const m = DM.addNews(G, '🏆', 'Vince l’alleanza: ' + G.winners.map(o => G.names[o]).join(' e ') + '!');
      DM.endGame(G, a);
      return m;
    }
    if (!DM.allyFits(G, a, b)) return 'Non si può: ' + tooMany(G) + '.';
    for (const x of B) if (x !== b) { const no = veto(G, x, DM.allied(G, x, a) ? b : a); if (no) return G.names[x] + ' 🤖 non vuole: ' + no + '.'; }
    if (!bot(G, b)) { r.to = H; return undefined; }
    const P = promised(G, b, a);
    if (P) return who + 'dice di no: sta aspettando i minerali di ' + G.names[P.a] + '.';
    const V = DM.botAllyView(G, b, a);
    if (V.no) return who + 'dice di no: ' + V.no + '.';
    if (H.length) {   // c'è anche un giocatore vero: deve dire di sì lui
      if (V.s < 3) return who + 'dice di no: per entrare in un’alleanza in tre deve convenirgli di più.';
      r.to = H; return undefined;
    }
    if (V.s >= 3) return join(G, a, b) + ' ' + who + 'accetta perché ' + V.why + '.';
    let d = DM.dealsOf(G, a).find(z => z.b === b);
    if (!d) {
      const p = price(G, b, a, V);
      if (!p) return who + 'è indeciso (' + V.why + '), ma adesso non hai niente da offrirgli: né soldi né minerali.';
      d = Object.assign({ id: ++st(G).id, a, b, r: rn(G), got: 0, why: V.why }, p);
      st(G).deals.push(d);
    }
    return d.end ? who + 'aspetta i minerali: consegnati ' + DM.fmtQty(d.m, d.got) + ' su ' + DM.fmtQty(d.m, d.q) + '.' : who + 'ci sta (' + V.why + '), ma in cambio vuole ' + DM.dealWhat(G, d) + '.';
  };
  function join(G, a, b) {
    const S = st(G);
    [a, b].forEach(o => { S.at[o] = rn(G); delete S.bye[o]; });
    const m = DM.makeAlly(G, a, b);
    DM.dealsTidy(G);
    DM.tidyReqs(G);
    return m;
  }
  // chi è di turno risponde all'offerta del bot
  DM.dealAnswer = function (G, id, yes) {
    DM.dealsTidy(G);
    const d = DM.dealsOf(G, G.p).find(z => z.id === +id);
    if (!d) return 'L’offerta non c’è più.';
    const who = G.names[d.b] + ' 🤖';
    if (!yes) { drop(G, d); return d.end ? 'Hai lasciato perdere l’accordo con ' + who + '. Quello che hai già consegnato resta a lui.' : 'Hai detto di no a ' + who + '.'; }
    if (d.end) return '';
    if (d.k === 'mon') {
      if (DM.moneyOf(G, d.a) < d.q) return 'Non hai ' + DM.fmtN(d.q) + ' soldi.';
      pay(G, d.a, d.b, d.q);
      return 'Hai pagato ' + DM.fmtN(d.q) + ' soldi. ' + join(G, d.a, d.b);
    }
    if (d.k === 'war') {
      if (!DM.dipWar(G, d.a, d.x)) { const m = DM.declareWar(G, d.a, d.x); if (!DM.dipWar(G, d.a, d.x)) return m; }
      return join(G, d.a, d.b);
    }
    d.end = rn(G) + BA.days;
    return 'Accordo fatto: porta ' + nice(d.m, d.q) + ' in un edificio qualsiasi di ' + who + ' entro il giro ' + d.end + ' (con un Carro o un’altra truppa che porta merci, anche in più viaggi). Poi siete alleati.';
  };
  function pay(G, a, b, q) {   // prima dalla Capitale, poi dalle altre casse
    let left = q;
    DM.sitesOf(G, a).filter(s => s.inv && s.inv.mon > 0).sort((x, y) => (y.k === 'cap') - (x.k === 'cap') || y.inv.mon - x.inv.mon).forEach(s => { const n = Math.min(left, s.inv.mon); s.inv.mon -= n; left -= n; });
    const to = DM.capitalOf(G, b) || G.sites.find(s => s.o === b && isCity(s)) || DM.sitesOf(G, b)[0];
    if (to) DM.purse(G, to).mon += q - left;
  }
  // i minerali consegnati in un edificio del bot contano per l'accordo
  const unload0 = DM.unloadCargo;
  DM.unloadCargo = function (G, c, site, m, qty) {
    const d = on(G) && c && c.cg && site && site.o !== c.o ? DM.dealsOf(G, c.o).find(z => z.b === site.o && z.end && z.k === 'mat') : null, had = d ? c.cg.mat[d.m] || 0 : 0;
    const r = unload0.apply(this, arguments);
    const n = d ? Math.round((had - (c.cg && c.cg.mat[d.m] || 0)) * 1000) / 1000 : 0;
    if (!(n > 0)) return r;
    d.got = Math.round((d.got + n) * 1000) / 1000;
    if (d.got + 1e-6 < d.q) return r + ' 🤝 Consegnati ' + DM.fmtQty(d.m, d.got) + ' su ' + DM.fmtQty(d.m, d.q) + ' (entro il giro ' + d.end + ').';
    const V = DM.botAllyView(G, d.b, d.a);   // ha ricevuto tutto: mantiene la parola (se nel frattempo non è successo niente di grave)
    if (V.no && (DM.dipWar(G, d.a, d.b) || !DM.allyFits(G, d.a, d.b))) { drop(G, d); return r; }
    return r + ' ' + join(G, d.a, d.b);
  };
  // gli accordi che non valgono più
  DM.dealsTidy = function (G) {
    if (!G.ba) return;
    G.ba.deals = G.ba.deals.filter(d => {
      if (!on(G) || !live(G, d.a) || !live(G, d.b) || DM.allied(G, d.a, d.b)) return false;
      const why = DM.dipWar(G, d.a, d.b) ? 'siete in guerra' : !DM.allyFits(G, d.a, d.b) ? tooMany(G) : '';
      if (!why && !d.end) return rn(G) - d.r < BA.offer && (d.k !== 'war' || (live(G, d.x) && DM.dipWar(G, d.b, d.x)));
      if (!why && rn(G) <= d.end) return true;
      if (d.end) DM.addNews(G, '⌛', 'L’accordo con ' + G.names[d.b] + ' è saltato: ' + (why || 'aveva ricevuto solo ' + DM.fmtQty(d.m, d.got) + ' su ' + nice(d.m, d.q)) + '.', [d.a]);
      return false;
    });
  };

  // ---- chi esce, chi tradisce ----
  const leave0 = DM.leaveAlliance;
  DM.leaveAlliance = function (G, o, fair) {
    const was = on(G) ? DM.allies(G, o).filter(i => bot(G, i)) : [];
    let r = leave0.apply(this, arguments);
    if (was.length || (on(G) && fair)) {
      const S = st(G);
      delete S.bye[o]; was.forEach(b => delete S.bye[b]);
      if (!fair) was.forEach(b => {
        S.out[key(o, b)] = rn(G);
        if (wars(G, b).length) r += betrayed(G, o, b);
      });
    }
    return r;
  };
  // uscire adesso è un tradimento? (lo dice la conferma sullo schermo)
  DM.leaveIsBetrayal = (G, o) => on(G) && DM.allies(G, o).some(b => bot(G, b) && wars(G, b).length > 0);
  function betrayed(G, o, b) {
    if (betrayal(G, o, b)) return '';
    st(G).tr.push({ o, b, r: rn(G) });
    return ' ' + DM.addNews(G, '🗡️', G.names[b] + ' 🤖 si sente tradito da ' + G.names[o] + ': per ' + BA.betray + ' giri non ci farà alleanze, e gli altri bot si fidano di meno.');
  }
  const war0 = DM.declareWar;
  DM.declareWar = function (G, a, b) {
    const calm = on(G) && !DM.dipWar(G, a, b), r = war0.apply(this, arguments), t = G.ba && G.ba.out[key(a, b)];
    return calm && bot(G, b) && DM.dipWar(G, a, b) && t !== undefined && rn(G) - t < BA.after ? r + betrayed(G, a, b) : r;
  };

  // ---- il turno del bot ----
  const diplo0 = DM.botDiplo;
  DM.botDiplo = function (G, o) {
    const r = diplo0.apply(this, arguments);
    if (!on(G) || !bot(G, o) || !live(G, o)) return r;
    const A = DM.allies(G, o);
    if (!A.length) propose(G, o);
    else if (!endOfAll(G, o, A)) { A.forEach(al => help(G, o, al)); goodbye(G, o, A); }
    return r;
  };
  // restano solo bot alleati: vincono insieme (se no la partita non finirebbe mai)
  function endOfAll(G, o, A) {
    if (!A.every(al => bot(G, al)) || !DM.onlyAllies(G)) return false;
    DM.askWin(G, o);
    return true;
  }
  // chi attacca il suo alleato: guerra entro 2 giri, se non è troppo debole
  function help(G, o, al) {
    const S = st(G);
    (G.dw || []).filter(w => w.b === al && live(G, w.a) && w.a !== o && !DM.dipWar(G, o, w.a) && !DM.allied(G, o, w.a)).forEach(w => {
      if (rn(G) - w.r > 6) return;
      if (ratio(G, o, w.a) < BA.help) {
        if (S.sad[o + ':' + w.a] === w.r) return;
        S.sad[o + ':' + w.a] = w.r;
        DM.addNews(G, '😟', G.names[o] + ' 🤖 non entra in guerra contro ' + G.names[w.a] + ': è troppo debole.', [al]);
        return;
      }
      if (rn(G) - w.r < 1 && DM.rand() < .5) return;   // subito, o al giro dopo
      DM.declareWar(G, o, w.a);
      if (DM.dipWar(G, o, w.a)) DM.addNews(G, '🤝', G.names[o] + ' 🤖 mantiene la parola: combatte con te contro ' + G.names[w.a] + '.', [al]);
    });
  }
  // non gli serve più: avvisa, e dopo 3 giri se ne va
  const useful = (G, o, A) => A.every(al => ratio(G, al, o) < BA.big) && (wars(G, o).length > 0 || A.some(al => wars(G, al).length > 0) || others(G, o, ...A).some(x => near(G, o, x) && ratio(G, x, o) >= BA.fear));
  function goodbye(G, o, A) {
    const S = st(G), at = S.at[o];
    if (at === undefined) S.at[o] = rn(G);
    if (DM.onlyAllies(G) || useful(G, o, A)) {
      if (S.bye[o] !== undefined) { delete S.bye[o]; DM.addNews(G, '🤝', G.names[o] + ' 🤖 ci ha ripensato: resta alleato.', A); }
      return;
    }
    if (S.bye[o] !== undefined) {
      if (rn(G) < S.bye[o]) return;
      A.forEach(al => { S.out[key(o, al)] = rn(G); });
      delete S.at[o];
      DM.leaveAlliance(G, o, true);
    } else if (rn(G) - (at === undefined ? rn(G) : at) >= BA.stay) {
      const big = A.find(al => ratio(G, al, o) >= BA.big);
      S.bye[o] = rn(G) + BA.bye;
      DM.addNews(G, '👋', G.names[o] + ' 🤖 tra ' + giri(BA.bye) + ' lascia l’alleanza: ' + (big === undefined ? 'non avete più nemici.' : 'ha paura di ' + G.names[big] + ', che è diventato troppo forte.'), A);
    }
  }
  DM.botBye = (G, o) => G.ba && G.ba.bye[o] !== undefined && bot(G, o) ? G.ba.bye[o] : 0;
  // è nei guai (sta perdendo una guerra, o un vicino gli fa paura): cerca un alleato
  function propose(G, o) {
    const S = st(G), W = wars(G, o), foe = W.find(x => ratio(G, o, x) < 1);
    if ((foe === undefined && !others(G, o).some(x => near(G, o, x) && ratio(G, x, o) >= BA.fear)) || promised(G, o) || DM.rand() >= BA.ask) return;
    const C = others(G, o).filter(c => DM.allyFits(G, o, c) && !DM.allies(G, c).some(x => bot(G, x) && veto(G, x, o)) && !promised(G, c, o) && rn(G) - (S.ask[o + ':' + c] === undefined ? -99 : S.ask[o + ':' + c]) >= BA.askWait)
      .map(c => ({ c, V: DM.botAllyView(G, o, c) })).filter(z => !z.V.no).sort((p, q) => q.V.s - p.V.s || ratio(G, q.c, p.c) - 1);
    if (!C.length) return;
    const { c, V } = C[0];
    S.ask[o + ':' + c] = rn(G);
    if (!bot(G, c)) {
      const n0 = G.reqId || 0, d = DM.dealsOf(G, c).find(z => z.b === o);
      if (!d) DM.askAlly(G, o, c);
      const q = (G.reqs || []).find(z => z.id > n0 && z.k === 'ally');
      if (q) q.why = V.why;
      return;
    }
    const U = DM.botAllyView(G, c, o);
    if (U.no) return;
    if (DM.allies(G, c).some(x => !bot(G, x))) { if (U.s >= 3) DM.askAlly(G, o, c); return; }   // c'è un giocatore vero: decide lui
    if (U.s >= 3) { join(G, o, c); return; }
    const q = 20000;   // tra bot: se è indeciso, soldi
    if (DM.moneyOf(G, o) >= q * 2) { pay(G, o, c, q); join(G, o, c); }
  }
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) { const r = endTurn0.apply(this, arguments); DM.dealsTidy(G); return r; };

  DM.allyRules = () => 'Nella tua Capitale, sotto «Altro», chiedi l’alleanza anche a un bot. Dice di sì se avete un nemico in comune, o se un vicino molto più forte gli fa paura. Se è indeciso vuole qualcosa in cambio: soldi, che passano subito; oppure minerali, che porti con un Carro (o un’altra truppa che porta merci) in un suo edificio qualsiasi entro ' + BA.days + ' giri, anche in più viaggi; oppure che tu entri nella sua guerra. Un’alleanza coi bot è in due; se in gioco ci sono almeno ' + BA.three + ' stati può arrivare a tre, e il terzo deve andare bene anche al bot che è già tuo alleato. Se qualcuno ti dichiara guerra, il tuo alleato entra in guerra con te entro 2 giri (se non è troppo debole) e manda truppe vicino alle tue città. Quando non gli conviene più avvisa, e se ne va dopo ' + BA.bye + ' giri. Se lo lasci mentre è in guerra, o gli dichiari guerra entro ' + BA.after + ' giri da quando sei uscito, è un tradimento: per ' + BA.betray + ' giri non si allea più con te e gli altri bot si fidano di meno.';

  // ---- le truppe: i nemici vicini alle città dell'alleato (js/bot.js manda qualche esercito) ----
  DM.botAidFoes = function (G, o, E) {
    if (!on(G)) return [];
    const C = DM.allies(G, o).flatMap(a => G.sites.filter(s => s.o === a && isCity(s)));
    return C.length ? E.filter(e => e.t && !e.k && !e.carried && DM.dipWar(G, o, e.o) && C.some(s => Math.hypot(s.x - e.x, s.y - e.y) <= BA.aid)) : [];
  };
})(globalThis.DM = globalThis.DM || {});
