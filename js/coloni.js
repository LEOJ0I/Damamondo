// Damamondo – 🧪 👑 Regni: 🧳 i coloni nel proprio regno (passo 3 delle culture, deciso il 23 dicembre).
// - Un gruppo = 500 abitanti veri della città di partenza; porta la cultura più diffusa lì.
// - Cammina da solo (niente Carri), nessuno lo può attaccare e non si richiama: 1 giro ogni 5 cm, la metà se le città
//   sono collegate dalle strade, il doppio se c'è il mare di mezzo; minimo 1.
// - Un gruppo ogni 3 giri per città; ne restano almeno 1.500; dove arriva serve posto nei Quartieri.
// - Se all'arrivo la città è assediata, in rivolta, piena o non è più tua, il gruppo torna indietro.
// Passo 4 (23 dicembre): i coloni negli altri regni.
// - Non con chi sei in guerra. Il padrone risponde prima della partenza (richiesta 'colo', js/alliance.js); chi manda paga
//   10.000 soldi, che il padrone riceve all'arrivo (tornano indietro col gruppo; con la legge Integrazione non si paga).
// - s.colG = { popolo: { n: gruppi arrivati, i: integrati, u: già ribellati } }, solo se il gruppo è del popolo di chi lo manda.
// - 🏛️ Integrazione: a ogni giro del padrone ogni gruppo ha il 5% di integrarsi: conta come il popolo del padrone. Chi li ha
//   mandati non lo vede.
// - 📣 Sopra il 30% chi li ha mandati può chiamare la rivolta (js/rivolta.js, s.riv.by): se vince, la città passa a lui.
// Nei gruppi: h = il padrone che li ha accettati, f = i soldi che portano.
// G.colo = [{ id, o, a: da, b: a, n, cu: cultura, x0, y0, x1, y1, r0, r1, bk: 1 se torna }]. Nessun DOM qui.
(function (DM) {
  'use strict';
  const CO = DM.CO = { n: 500, keep: 1500, wait: 3, cm: 5, seaCm: 1, anger: 5, angerGiri: 3, fee: 10000, call: 30, integ: .05 };
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const bot = (G, o) => !!(DM.isBot && DM.isBot(G, o));
  const hostile = (G, a, b) => !(DM.allied && DM.allied(G, a, b)) && !(DM.atPeace && DM.atPeace(G, a, b));
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  const rn = G => G.round || 1;
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta') && !s.par && !s.ab;
  const nm = (G, s) => DM.siteCall(G, s);
  const list = G => G.colo || (G.colo = []);
  const giri = n => n + (n === 1 ? ' giro' : ' giri');
  const shut = (G, s) => DM.rsOfCity && DM.rsOfCity(G, s) ? 'è assediata' : DM.rivOn && DM.rivOn(s) ? 'è in rivolta' : '';
  const coming = (G, s) => list(G).filter(c => c.b === s.id && !c.bk).reduce((t, c) => t + c.n, 0);

  // ---- il viaggio ----
  DM.colSea = function (G, a, b) {   // più di 1 cm di mare sulla linea dritta?
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / .1));
    let sea = 0;
    for (let i = 0; i <= n; i++) if (DM.bAt(G, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n) === 'S') sea += d / n;
    return sea > CO.seaCm;
  };
  DM.colTrip = function (G, a, b) {
    const road = !!(a.k && b.k) && DM.roadLinked(G, a).includes(b), sea = !road && DM.colSea(G, a, b);
    return { giri: Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / CO.cm * (road ? .5 : sea ? 2 : 1) * (a.k && DM.relMul ? DM.relMul(G, a, 'trip') : 1) - 1e-9)), road, sea };
  };
  // perché non si può mandare un gruppo ('' = si può); senza b controlla solo la partenza
  DM.colFee = (G, b) => DM.lawOn(G, b.o, 'integ') ? 0 : CO.fee;   // quanto costa entrare in un altro regno
  DM.colError = function (G, a, b, o) {   // o = chi manda (senza: chi è di turno)
    if (o === undefined) o = G.p;
    if (!on(G)) return 'I coloni ci sono solo in Regni.';
    if (!isCity(a) || a.o !== o) return 'I coloni partono da una tua Città o dalla Capitale.';
    if (shut(G, a)) return nm(G, a) + ' ' + shut(G, a) + ': nessuno può partire.';
    if (a.pop === undefined || a.pop - CO.n < CO.keep) return 'Servono almeno ' + DM.fmtN(CO.keep + CO.n) + ' abitanti: ne devono restare ' + DM.fmtN(CO.keep) + '.';
    if (a.colR !== undefined && rn(G) < a.colR + CO.wait) return 'Il prossimo gruppo può partire dal giro ' + (a.colR + CO.wait) + '.';
    if (b === undefined) return '';
    if (!isCity(b) || b === a) return 'Scegli un’altra città.';
    if (b.o !== o) {
      const q = G.players[b.o];
      if (!q || q.out || q.reb) return 'Scegli un’altra città.';
      if (hostile(G, o, b.o)) return 'sei in guerra con ' + G.names[b.o];
    }
    if (shut(G, b)) return shut(G, b);
    if (b.pop === undefined || b.pop + coming(G, b) + CO.n > DM.popLimit(G, b)) return 'non c’è posto: servono Quartieri';
    if (b.o !== o && DM.purse(G, a).mon < DM.colFee(G, b)) return 'servono ' + DM.fmtN(CO.fee) + ' soldi nella cassa di ' + nm(G, a);
    return '';
  };
  DM.colTargets = (G, a) => G.sites.filter(s => isCity(s) && s !== a && s.o === a.o)
    .map(s => Object.assign({ s, err: DM.colError(G, a, s) }, DM.colTrip(G, a, s))).sort((x, y) => x.giri - y.giri || x.s.id - y.s.id);
  // le città degli altri regni (senza guerra); wait = la richiesta aspetta la risposta
  DM.colForeign = (G, a) => G.sites.filter(s => isCity(s) && s.o !== a.o && G.players[s.o] && !G.players[s.o].out && !G.players[s.o].reb && !hostile(G, a.o, s.o))
    .map(s => Object.assign({ s, err: DM.colError(G, a, s), wait: (G.reqs || []).some(r => r.k === 'colo' && r.from === a.o && r.s === s.id) }, DM.colTrip(G, a, s))).sort((x, y) => x.giri - y.giri || x.s.id - y.s.id);
  // quale cultura porta il gruppo, e quanta ce ne sarà dopo
  const share = (s, o) => (s.cu ? s.cu[o] : s.o === o ? 100 : 0) || 0;
  DM.colCulture = (G, a) => DM.cuList(G, a)[0].o;
  DM.colAfter = (s, o, n) => (share(s, o) * s.pop + 100 * n) / (s.pop + n);

  function leave(s, o, n) {   // n abitanti della cultura o vanno via
    const P = s.pop, c = {};
    Object.entries(s.cu || { [s.o]: 100 }).forEach(([k, v]) => { c[k] = P * v / 100; });
    c[o] = Math.max(0, (c[o] || 0) - n);
    const tot = Object.values(c).reduce((a, b) => a + b, 0);
    s.pop = P - n;
    if (tot > 0) { s.cu = {}; Object.keys(c).forEach(k => { if (c[k] > 0) s.cu[k] = c[k] / tot * 100; }); }
  }
  function enter(s, o, n, re) { if (DM.relMove) DM.relMove(s, re || 0, n); DM.cuAdd(s, o, DM.colAfter(s, o, n) - share(s, o)); s.pop += n; }

  function go(G, a, b) {   // il gruppo parte (già controllato)
    const cu = DM.colCulture(G, a), t = DM.colTrip(G, a, b), r = rn(G), re = DM.relTop ? DM.relTop(G, a) : 0;
    if (DM.relMove) DM.relMove(a, re, -CO.n);
    leave(a, cu, CO.n);
    a.colR = r;
    G.coloN = (G.coloN || 0) + 1;
    const c = { id: G.coloN, o: a.o, a: a.id, b: b.id, n: CO.n, cu, x0: a.x, y0: a.y, x1: b.x, y1: b.y, r0: r, r1: r + t.giri };
    if (re) c.re = re;   // 🕯️ la religione che portano
    if (b.o !== a.o) { c.h = b.o; c.f = DM.colFee(G, b); DM.purse(G, a).mon -= c.f; }
    list(G).push(c);
    return { c, msg: '🧳 ' + CO.n + ' ' + DM.cuName(G, cu) + ' partono da ' + nm(G, a) + ' per ' + nm(G, b) + ': arrivano tra ' + giri(t.giri) + '.' };
  }
  DM.colSend = function (G, a, b) {   // in un altro regno: prima si chiede
    const e = DM.colError(G, a, b || null);
    if (e) return { err: b && !/[.]$/.test(e) ? nm(G, b) + ': ' + e + '.' : e };
    if (b.o === a.o) return go(G, a, b);
    if (bot(G, b.o)) {   // il bot risponde subito: sì se la loro cultura lì resta al massimo al 30%
      const cu = DM.colCulture(G, a);
      if (DM.colAfter(b, cu, coming(G, b) + CO.n) > CO.call) return { err: G.names[b.o] + ' 🤖 dice di no: ' + (DM.lgDe ? DM.lgDe(DM.cuName(G, cu), '') : 'i ' + DM.cuName(G, cu)) + ' a ' + nm(G, b) + ' sarebbero troppi.' };
      const no = DM.botColNo ? DM.botColNo(G, b) : '';   // la gente è nervosa o ha fame (js/botpopolo.js)
      if (no) return { err: G.names[b.o] + ' 🤖 dice di no: ' + no + '.' };
      const r = go(G, a, b);
      return { c: r.c, msg: G.names[b.o] + ' 🤖 accetta. ' + r.msg };
    }
    const n0 = G.reqId || 0, msg = DM.makeReq(G, { k: 'colo', from: a.o, b: b.o, to: [b.o], s: b.id, a: a.id });
    return (G.reqId || 0) > n0 ? { msg: '🧳 ' + msg } : { err: msg };
  };
  // la richiesta al padrone della città (js/alliance.js la mostra e riceve la risposta)
  (DM.REQ_MORE = DM.REQ_MORE || {}).colo = {
    name: 'l’arrivo dei coloni',
    ok: (G, r) => { const a = DM.siteById(G, r.a), b = DM.siteById(G, r.s); return on(G) && isCity(a) && a.o === r.from && isCity(b) && b.o === r.b && !hostile(G, r.from, r.b); },
    text: (G, r) => {
      const a = DM.siteById(G, r.a), b = DM.siteById(G, r.s), cu = DM.colCulture(G, a), q = G.players[cu], t = q && q.cu && DM.CULTURES.find(z => z.k === q.cu.t), fee = DM.colFee(G, b);
      return '<b>' + esc(G.names[r.from]) + '</b> vuole mandare ' + CO.n + ' coloni a <b>' + esc(nm(G, b)) + '</b>: ' + esc(DM.cuName(G, cu)) + (t ? ' (' + t.ico + ' ' + t.give + ')' : '') + '. Se accetti hai ' + CO.n + ' abitanti in più' + (fee ? ' e ' + DM.fmtN(fee) + ' soldi' : ' (con Integrazione non pagano)') +
        '. Lì passano dal ' + Math.round(share(b, cu)) + '% al ' + Math.round(DM.colAfter(b, cu, CO.n)) + '%: sopra il ' + DM.CU.min + '% ti danno metà del loro pro' + (cu === r.from ? ' e raccontano le tue notizie a chi li manda' : '') + ', sopra il ' + CO.call + '% possono ribellarsi.';
    },
    yes: (G, r) => {
      const a = DM.siteById(G, r.a), b = DM.siteById(G, r.s), e = DM.colError(G, a, b, r.from);
      if (e) return DM.addNews(G, '🧳', 'I coloni di ' + G.names[r.from] + ' non possono più partire per ' + nm(G, b) + ' (' + e.replace(/[.]$/, '') + ').', [r.from, r.b]);
      return DM.addNews(G, '🧳', G.names[r.b] + ' accoglie i coloni di ' + G.names[r.from] + '. ' + go(G, a, b).msg.replace('🧳 ', ''), [r.from, r.b]);
    }
  };

  // ---- 🏛️ i gruppi arrivati negli altri regni ----
  DM.colGroups = (G, s, o) => (on(G) && s.o !== o && s.colG && s.colG[o]) || null;
  function integrate(G, o) {   // a ogni giro del padrone, con la legge in vigore
    G.sites.filter(s => s.colG).forEach(s => Object.keys(s.colG).forEach(k => {
      if (+k === s.o || !(share(s, +k) > 0)) { delete s.colG[k]; return; }
      if (s.o !== o || s.ab || !DM.lawOn(G, o, 'integ')) return;
      const g = s.colG[k];
      let m = 0;
      for (let z = g.n - g.i, used = g.u; z > 0; z--, used--) if (DM.rand() < CO.integ) { m++; if (used > 0) g.u--; }
      g.i += m;
      if (m) DM.addNews(G, '🏛️', 'A ' + nm(G, s) + ' ' + (m === 1 ? 'un gruppo' : m + ' gruppi') + ' di ' + DM.cuName(G, +k) + (m === 1 ? ' si è integrato' : ' si sono integrati') + ' (' + g.i + ' su ' + g.n + ').', [o]);
    }));
  }
  // ---- 📣 chiama la rivolta (o = chi ha mandato i coloni) ----
  DM.colCallError = function (G, s, o) {
    if (o === undefined) o = G.p;
    const g = DM.colGroups(G, s, o), rest = Math.max(0, (s.rivNo || 0) - rn(G), DM.riotTruce(G, s));
    if (!g || s.ab) return 'Qui non ci sono tuoi coloni.';
    if (DM.allied && DM.allied(G, o, s.o)) return 'È una città di un tuo alleato.';
    if (s.k === 'cap') return 'Nella Capitale non si può.';
    if (!DM.capitalOf(G, s.o)) return G.names[s.o] + ' non ha una Capitale: non si può.';
    if (share(s, o) <= CO.call) return 'Il tuo popolo deve superare il ' + CO.call + '% (ora ' + Math.floor(share(s, o)) + '%).';
    if (DM.rivOn(s)) return 'C’è già una rivolta.';
    if (g.n - g.u <= 0) return 'Questi coloni si sono già ribellati: servono gruppi nuovi.';
    if (rest) return 'La città è tranquilla ancora per ' + giri(rest) + '.';
    return '';
  };
  DM.colCall = function (G, s) {
    const o = G.p, e = DM.colCallError(G, s, o);
    if (e) return { err: e };
    const g = s.colG[o], loyal = Math.max(0, g.n - g.i - g.u), all = g.n - g.u, men = Math.max(1, Math.round(s.pop * share(s, o) / 100 * loyal / g.n / DM.RIV.people));
    g.u += loyal;
    if (loyal * 2 < all) {   // quasi tutti integrati: non li segue nessuno
      s.rivNo = rn(G) + DM.RIV.rest;
      DM.addNews(G, '📣', G.names[o] + ' ha chiamato i coloni di ' + nm(G, s) + ' alla rivolta, ma quasi nessuno lo ha seguito.', G.players.map((q, i) => i).filter(i => i !== o && !G.players[i].out));
      return { msg: '📣 La rivolta a ' + nm(G, s) + ' è fallita subito: ' + (g.i === 1 ? '1 gruppo su ' : g.i + ' gruppi su ') + g.n + (g.i === 1 ? ' si era integrato.' : ' si erano integrati.') };
    }
    return { msg: DM.startRevolt(G, s, 'c', o, men) };
  };

  // all'inizio del turno di o: chi arriva, chi torna
  DM.colTurn = function (G, o) {
    if (!on(G)) return '';
    integrate(G, o);
    if (!list(G).length) return '';
    const r = rn(G), msgs = [];
    G.colo = list(G).filter(c => !(G.players[c.o] || { out: 1 }).out);
    list(G).filter(c => c.o === o && r >= c.r1).forEach(c => {
      const done = () => { G.colo = G.colo.filter(z => z !== c); }, who = '🧳 ' + c.n + ' ' + DM.cuName(G, c.cu);
      const b = DM.siteById(G, c.bk ? c.a : c.b);
      if (c.bk) {   // di nuovo a casa (o nella tua città più vicina, se la loro non c'è più)
        const h = isCity(b) && b.o === o ? b : G.sites.filter(s => isCity(s) && s.o === o && s.pop !== undefined).sort((x, y) => Math.hypot(x.x - c.x1, x.y - c.y1) - Math.hypot(y.x - c.x1, y.y - c.y1))[0];
        if (!h) { done(); msgs.push(who + ' non hanno più una città dove tornare: si disperdono.'); return; }
        if (shut(G, h)) return;   // aspettano fuori
        enter(h, c.cu, c.n, c.re); if (c.f) DM.purse(G, h).mon += c.f; done(); msgs.push(who + ' sono tornati a ' + nm(G, h) + (c.f ? ' coi tuoi ' + DM.fmtN(c.f) + ' soldi' : '') + '.');
        return;
      }
      const out = !!b && c.h !== undefined && b.o === c.h;   // in un altro regno
      const why = !isCity(b) || (b.o !== o && !out) ? (c.h === undefined ? 'la città non è più tua' : 'la città ha cambiato padrone') : out && hostile(G, o, c.h) ? 'siete in guerra' : shut(G, b) || (b.pop + c.n > DM.popLimit(G, b) ? 'non c’è più posto' : '');
      if (why) {
        const from = { x: c.x1, y: c.y1 }, home = { x: c.x0, y: c.y0 };
        Object.assign(c, { bk: 1, x0: from.x, y0: from.y, x1: home.x, y1: home.y, r0: r, r1: r + Math.max(1, c.r1 - c.r0) });
        if (c.h !== undefined) DM.addNews(G, '🧳', 'I coloni di ' + G.names[o] + ' non sono entrati a ' + (b ? nm(G, b) : 'destinazione') + ' (' + why + ').', [c.h]);
        msgs.push(who + ' non sono entrati a ' + (b ? nm(G, b) : 'destinazione') + ' (' + why + '): tornano indietro.');
        return;
      }
      if (DM.cuList(G, b)[0].o !== c.cu) b.colA = r + CO.angerGiri;   // gente diversa: un po' di rabbia
      enter(b, c.cu, c.n, c.re); done();
      if (c.f) DM.purse(G, b).mon += c.f;
      if (out) {
        if (c.cu === o) { const g = (b.colG = b.colG || {})[o] = b.colG[o] || { n: 0, i: 0, u: 0 }; g.n++; }
        DM.addNews(G, '🧳', c.n + ' ' + DM.cuName(G, c.cu) + ' di ' + G.names[o] + ' sono arrivati a ' + nm(G, b) + (c.f ? ' e hanno pagato ' + DM.fmtN(c.f) + ' soldi' : '') + ': ora lì sono il ' + Math.round(share(b, c.cu)) + '%.', [c.h]);
      }
      msgs.push(who + ' sono arrivati a ' + nm(G, b) + ' (ora sono il ' + Math.round(share(b, c.cu)) + '%).');
    });
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    if (on(G)) DM.tellOnly(G, G.p, DM.colTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };
  DM.colAnger = (G, s) => on(G) && s.colA > rn(G) ? CO.anger : 0;   // lo legge DM.ctAnger (js/contenti.js)
  // i gruppi che partono da questa città o ci arrivano
  DM.colOf = (G, s) => on(G) ? list(G).filter(c => (c.o === s.o && (c.a === s.id || c.b === s.id)) || (c.h === s.o && c.b === s.id && !c.bk)) : [];
  DM.colText = (G, c) => {
    const to = DM.siteById(G, c.bk ? c.a : c.b);
    return '🧳 ' + c.n + ' ' + DM.cuName(G, c.cu) + (c.bk ? ' tornano a ' : ' verso ') + (to ? nm(G, to) : 'casa') + ': ' + (c.r1 > rn(G) ? 'tra ' + giri(c.r1 - rn(G)) : 'aspettano di entrare');
  };
  // sulla mappa: una valigia con i giri che mancano (la vedono il padrone e i suoi alleati)
  const badge0 = DM.drawFoodBadges;
  DM.drawFoodBadges = function (cx, G, Z) {
    if (badge0) badge0.apply(this, arguments);
    if (!on(G)) return;
    const me = DM.viewer ? DM.viewer(G) : G.p;
    list(G).filter(c => c.o === me || (c.h === me && !c.bk) || (DM.allied && DM.allied(G, c.o, me))).forEach((c, i) => {
      const f = Math.min(.95, Math.max(.08, (rn(G) - c.r0 + .3) / (c.r1 - c.r0 + .3))), z = 1 / Z;
      const x = c.x0 + (c.x1 - c.x0) * f, y = c.y0 + (c.y1 - c.y0) * f + (i % 3) * 5 * z, left = Math.max(0, c.r1 - rn(G));
      cx.save();
      cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 2 * z; cx.setLineDash([4 * z, 5 * z]); cx.beginPath(); cx.moveTo(x, y); cx.lineTo(c.x1, c.y1); cx.stroke(); cx.setLineDash([]);
      cx.fillStyle = 'rgba(255,255,255,.94)'; cx.strokeStyle = (DM.PLAYER_COLORS || [])[c.o] || '#345'; cx.lineWidth = 2 * z;
      const w = 40 * z, h = 22 * z; cx.beginPath(); if (cx.roundRect) cx.roundRect(x - w / 2, y - h / 2, w, h, 9 * z); else cx.rect(x - w / 2, y - h / 2, w, h); cx.fill(); cx.stroke();
      cx.textBaseline = 'middle'; cx.textAlign = 'center'; cx.fillStyle = '#1b2735';
      cx.font = 14 * z + 'px sans-serif'; cx.fillText(c.bk ? '↩️' : '🧳', x - 8 * z, y);
      cx.font = 'bold ' + 13 * z + 'px sans-serif'; cx.fillText(left, x + 10 * z, y);
      cx.restore();
    });
  };
})(globalThis.DM = globalThis.DM || {});
