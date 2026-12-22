// Damamondo – 🧪 👑 Regni: 🧳 i coloni nel proprio regno (passo 3 delle culture, deciso il 23 dicembre).
// - Un gruppo = 500 abitanti veri della città di partenza; porta la cultura più diffusa lì.
// - Cammina da solo (niente Carri), nessuno lo può attaccare e non si richiama: 1 giro ogni 5 cm, la metà se le città
//   sono collegate dalle strade, il doppio se c'è il mare di mezzo; minimo 1.
// - Un gruppo ogni 3 giri per città; ne restano almeno 1.500; dove arriva serve posto nei Quartieri.
// - Se all'arrivo la città è assediata, in rivolta, piena o non è più tua, il gruppo torna indietro.
// G.colo = [{ id, o, a: da, b: a, n, cu: cultura, x0, y0, x1, y1, r0, r1, bk: 1 se torna }]. Nessun DOM qui.
(function (DM) {
  'use strict';
  const CO = DM.CO = { n: 500, keep: 1500, wait: 3, cm: 5, seaCm: 1, anger: 5, angerGiri: 3 };
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  const rn = G => G.round || 1;
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta') && !s.par && !s.ab;
  const nm = s => s.name || DM.nameOf(s.k);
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
    return { giri: Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / CO.cm * (road ? .5 : sea ? 2 : 1) - 1e-9)), road, sea };
  };
  // perché non si può mandare un gruppo ('' = si può); senza b controlla solo la partenza
  DM.colError = function (G, a, b) {
    if (!on(G)) return 'I coloni ci sono solo in Regni.';
    if (!isCity(a) || a.o !== G.p) return 'I coloni partono da una tua Città o dalla Capitale.';
    if (shut(G, a)) return nm(a) + ' ' + shut(G, a) + ': nessuno può partire.';
    if (a.pop === undefined || a.pop - CO.n < CO.keep) return 'Servono almeno ' + DM.fmtN(CO.keep + CO.n) + ' abitanti: ne devono restare ' + DM.fmtN(CO.keep) + '.';
    if (a.colR !== undefined && rn(G) < a.colR + CO.wait) return 'Il prossimo gruppo può partire dal giro ' + (a.colR + CO.wait) + '.';
    if (b === undefined) return '';
    if (!isCity(b) || b === a || b.o !== G.p) return 'Scegli un’altra tua città.';
    if (shut(G, b)) return shut(G, b);
    if (b.pop === undefined || b.pop + coming(G, b) + CO.n > DM.popLimit(G, b)) return 'non c’è posto: servono Quartieri';
    return '';
  };
  DM.colTargets = (G, a) => G.sites.filter(s => isCity(s) && s !== a && s.o === a.o)
    .map(s => Object.assign({ s, err: DM.colError(G, a, s) }, DM.colTrip(G, a, s))).sort((x, y) => x.giri - y.giri || x.s.id - y.s.id);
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
  function enter(s, o, n) { DM.cuAdd(s, o, DM.colAfter(s, o, n) - share(s, o)); s.pop += n; }

  DM.colSend = function (G, a, b) {
    const e = DM.colError(G, a, b || null);
    if (e) return { err: b && !/[.]$/.test(e) ? nm(b) + ': ' + e + '.' : e };
    const cu = DM.colCulture(G, a), t = DM.colTrip(G, a, b), r = rn(G);
    leave(a, cu, CO.n);
    a.colR = r;
    G.coloN = (G.coloN || 0) + 1;
    const c = { id: G.coloN, o: a.o, a: a.id, b: b.id, n: CO.n, cu, x0: a.x, y0: a.y, x1: b.x, y1: b.y, r0: r, r1: r + t.giri };
    list(G).push(c);
    return { c, msg: '🧳 ' + CO.n + ' ' + DM.cuName(G, cu) + ' partono da ' + nm(a) + ' per ' + nm(b) + ': arrivano tra ' + giri(t.giri) + '.' };
  };

  // all'inizio del turno di o: chi arriva, chi torna
  DM.colTurn = function (G, o) {
    if (!on(G) || !list(G).length) return '';
    const r = rn(G), msgs = [];
    G.colo = list(G).filter(c => !(G.players[c.o] || { out: 1 }).out);
    list(G).filter(c => c.o === o && r >= c.r1).forEach(c => {
      const done = () => { G.colo = G.colo.filter(z => z !== c); }, who = '🧳 ' + c.n + ' ' + DM.cuName(G, c.cu);
      const b = DM.siteById(G, c.bk ? c.a : c.b);
      if (c.bk) {   // di nuovo a casa (o nella tua città più vicina, se la loro non c'è più)
        const h = isCity(b) && b.o === o ? b : G.sites.filter(s => isCity(s) && s.o === o && s.pop !== undefined).sort((x, y) => Math.hypot(x.x - c.x1, x.y - c.y1) - Math.hypot(y.x - c.x1, y.y - c.y1))[0];
        if (!h) { done(); msgs.push(who + ' non hanno più una città dove tornare: si disperdono.'); return; }
        if (shut(G, h)) return;   // aspettano fuori
        enter(h, c.cu, c.n); done(); msgs.push(who + ' sono tornati a ' + nm(h) + '.');
        return;
      }
      const why = !isCity(b) || b.o !== o ? 'la città non è più tua' : shut(G, b) || (b.pop + c.n > DM.popLimit(G, b) ? 'non c’è più posto' : '');
      if (why) {
        const from = { x: c.x1, y: c.y1 }, home = { x: c.x0, y: c.y0 };
        Object.assign(c, { bk: 1, x0: from.x, y0: from.y, x1: home.x, y1: home.y, r0: r, r1: r + Math.max(1, c.r1 - c.r0) });
        msgs.push(who + ' non sono entrati a ' + (b ? nm(b) : 'destinazione') + ' (' + why + '): tornano indietro.');
        return;
      }
      if (DM.cuList(G, b)[0].o !== c.cu) b.colA = r + CO.angerGiri;   // gente diversa: un po' di rabbia
      enter(b, c.cu, c.n); done();
      msgs.push(who + ' sono arrivati a ' + nm(b) + ' (ora sono il ' + Math.round(share(b, c.cu)) + '%).');
    });
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    return on(G) && typeof r === 'string' ? r + DM.colTurn(G, G.p) : r;
  };
  DM.colAnger = (G, s) => on(G) && s.colA > rn(G) ? CO.anger : 0;   // lo legge DM.ctAnger (js/contenti.js)
  // i gruppi che partono da questa città o ci arrivano
  DM.colOf = (G, s) => on(G) ? list(G).filter(c => c.o === s.o && (c.a === s.id || c.b === s.id)) : [];
  DM.colText = (G, c) => {
    const to = DM.siteById(G, c.bk ? c.a : c.b);
    return '🧳 ' + c.n + ' ' + DM.cuName(G, c.cu) + (c.bk ? ' tornano a ' : ' verso ') + (to ? nm(to) : 'casa') + ': ' + (c.r1 > rn(G) ? 'tra ' + giri(c.r1 - rn(G)) : 'aspettano di entrare');
  };
  // sulla mappa: una valigia con i giri che mancano (la vedono il padrone e i suoi alleati)
  const badge0 = DM.drawFoodBadges;
  DM.drawFoodBadges = function (cx, G, Z) {
    if (badge0) badge0.apply(this, arguments);
    if (!on(G)) return;
    const me = DM.viewer ? DM.viewer(G) : G.p;
    list(G).filter(c => c.o === me || (DM.allied && DM.allied(G, c.o, me))).forEach((c, i) => {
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
