// Damamondo – alleanze: squadre di 2 o più giocatori. Tra alleati non si conquista, non si spara (le Bombe chiedono
// conferma), le mine non scoppiano e si vedono (anche i sottomarini), e gli edifici si usano come i propri.
// Chi non è alleato può chiedere il permesso di usare un edificio (vale finché il padrone non lo toglie).
// Le richieste (alleanza, permesso, vittoria insieme) aspettano la risposta di chi le riceve; i bot dicono sempre di no.
// Uscire da un'alleanza (tradire) si può sempre, subito: lo sanno tutti e le truppe dentro gli edifici dell'altro escono.
// Nessun DOM qui. Nella partita: G.al[o] = squadra (0 = nessuna), G.reqs = richieste, G.perm = permessi, G.news = avvisi.
(function (DM) {
  'use strict';
  const alive = (G, o) => o >= 0 && !!G.players[o] && !G.players[o].out;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const list = (G, os) => { const n = os.map(o => G.names[o]); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1]; };
  DM.teamOf = (G, o) => (G.al && G.al[o]) || 0;
  DM.allied = (G, a, b) => a !== b && a >= 0 && b >= 0 && !!DM.teamOf(G, a) && DM.teamOf(G, a) === DM.teamOf(G, b);
  // gli alleati (ancora in gioco) di o
  DM.allies = (G, o) => G.players.map((q, i) => i).filter(i => DM.allied(G, o, i) && alive(G, i));
  const groupOf = (G, o) => [o].concat(DM.allies(G, o));
  DM.permitted = (G, o, s) => (G.perm || []).some(p => p.s === s.id && p.o === o);
  // o può usare l'edificio s (entrarci, partire e atterrare, schierare)? I suoi, quelli degli alleati e quelli col permesso.
  DM.canUseSite = (G, o, s) => !!s && (s.o === o || DM.allied(G, o, s.o) || DM.permitted(G, o, s));
  // restano in gioco solo alleati (almeno 2): possono vincere insieme (un neutrale in pace non conta)
  DM.onlyAllies = G => { const L = G.players.map((q, i) => i).filter(i => alive(G, i) && !(DM.isNeutral(G, i) && !(G.war || []).some(w => w[0] === i))); return L.length > 1 && L.every(i => i === L[0] || DM.allied(G, L[0], i)); };

  // ---- stati neutrali (scenari): G.neutral = chi è neutrale, G.war = le coppie in guerra [neutrale, altro] ----
  // Nessuno attacca un neutrale e lui non attacca nessuno. Chi lo attacca (spara, bombarda, conquista) entra in guerra
  // con lui, solo lui: lo sanno tutti.
  DM.isNeutral = (G, o) => !!G.neutral && G.neutral.includes(o);
  DM.atWar = (G, a, b) => (G.war || []).some(w => (w[0] === a && w[1] === b) || (w[0] === b && w[1] === a));
  DM.atPeace = (G, a, b) => a !== b && a >= 0 && b >= 0 && (DM.isNeutral(G, a) || DM.isNeutral(G, b)) && !DM.atWar(G, a, b);
  DM.breakPeace = function (G, a, b) {
    if (!DM.atPeace(G, a, b) || !alive(G, a) || !alive(G, b)) return '';
    const n = DM.isNeutral(G, b) ? b : a, x = n === b ? a : b;
    (G.war = G.war || []).push([n, x]);
    return ' ' + DM.addNews(G, '⚠️', G.names[n] + ' entra in guerra contro ' + G.names[x] + '!');
  };

  // ---- avvisi per tutti (o solo per alcuni): ogni telefono li fa vedere una volta ----
  DM.addNews = function (G, icon, text, to) {
    G.newsId = (G.newsId || 0) + 1;
    (G.news = G.news || []).push(Object.assign({ id: G.newsId, i: icon, x: text }, to ? { to } : {}));
    if (G.news.length > 12) G.news.shift();
    return text;
  };

  // ---- richieste ----
  const KIND = { ally: 'l’alleanza', use: 'il permesso', win: 'la vittoria insieme' };
  function makeReq(G, r) {
    tidy(G);
    G.reqs = G.reqs || [];
    if (G.reqs.some(z => z.k === r.k && z.from === r.from && z.b === r.b && z.s === r.s)) return 'Hai già mandato questa richiesta: aspetta la risposta.';
    const bot = r.to.find(i => DM.isBot && DM.isBot(G, i));
    if (bot !== undefined) return G.names[bot] + ' 🤖 dice di no: i bot non fanno alleanze e non prestano edifici.';
    r.id = G.reqId = (G.reqId || 0) + 1; r.ok = [];
    G.reqs.push(r);
    return 'Richiesta mandata a ' + list(G, r.to) + ': aspetta la risposta.';
  }
  // alleanza: i due gruppi (giocatore da solo o squadra) diventano una squadra sola; devono dire di sì tutti gli altri
  DM.askAlly = function (G, from, to) {
    if (!alive(G, from) || !alive(G, to) || from === to) return 'Giocatore non valido.';
    if (G.zb) return 'Con gli zombi le alleanze non ci sono.';
    if (DM.allied(G, from, to)) return 'Siete già alleati.';
    const who = groupOf(G, to).concat(DM.allies(G, from));
    return makeReq(G, { k: 'ally', from, b: to, to: who });
  };
  // permesso di usare l'edificio s di un altro (non alleato)
  DM.askUse = function (G, from, s) {
    if (!s || !G.sites.includes(s) || !alive(G, s.o) || s.o === from) return 'Edificio non valido.';
    if (DM.canUseSite(G, from, s)) return 'Puoi già usare questo edificio.';
    return makeReq(G, { k: 'use', from, s: s.id, to: [s.o] });
  };
  // vittoria insieme: quando restano solo alleati, devono essere d'accordo tutti
  DM.askWin = function (G, from) {
    if (!DM.onlyAllies(G) || !DM.teamOf(G, from)) return 'Si vince insieme solo quando restano in gioco soltanto alleati.';
    return makeReq(G, { k: 'win', from, to: DM.allies(G, from) });
  };
  // le richieste che non valgono più (qualcuno ha perso, l'edificio non c'è più, la squadra è cambiata…)
  function tidy(G) {
    if (!G.reqs) return;
    G.reqs = G.reqs.filter(r => {
      if (!alive(G, r.from) || r.to.some(o => !alive(G, o))) return false;
      if (r.k === 'ally') return !DM.allied(G, r.from, r.b) && r.to.every(o => groupOf(G, r.b).includes(o) || DM.allied(G, r.from, o));
      if (r.k === 'use') { const s = DM.siteById(G, r.s); return !!s && s.o === r.to[0] && !DM.canUseSite(G, r.from, s); }
      if (r.k === 'win') return DM.onlyAllies(G) && r.to.every(o => DM.allied(G, r.from, o));
      return false;
    });
    if (!G.reqs.length) delete G.reqs;
  }
  DM.tidyReqs = tidy;
  // le richieste che aspettano la risposta di o
  DM.reqsFor = (G, o) => (G.reqs || []).filter(r => r.to.includes(o) && !r.ok.includes(o));
  DM.reqText = function (G, r) {
    if (r.k === 'ally') return '<b>' + esc(G.names[r.from]) + '</b> chiede di fare un’alleanza' + (r.to.length > 1 ? ' (con ' + esc(list(G, r.to)) + ')' : '') + '. Tra alleati non ci si conquista e non ci si spara, e gli edifici si usano insieme.';
    if (r.k === 'use') { const s = DM.siteById(G, r.s); return '<b>' + esc(G.names[r.from]) + '</b> chiede di usare il tuo ' + (s ? DM.nameOf(s.k) : 'edificio') + ' (finché non togli il permesso).'; }
    return '<b>' + esc(G.names[r.from]) + '</b> propone di vincere insieme: la partita finisce e vince l’alleanza.';
  };
  // risposta di "by" alla richiesta id (sì / no). Restituisce un messaggio.
  DM.answerReq = function (G, id, by, yes) {
    tidy(G);
    const r = (G.reqs || []).find(z => z.id === id);
    if (!r || !r.to.includes(by) || r.ok.includes(by)) return '';
    if (!yes) {
      G.reqs = G.reqs.filter(z => z !== r); tidy(G);
      return DM.addNews(G, '🚫', G.names[by] + ' ha detto di no a ' + KIND[r.k] + ' di ' + G.names[r.from] + '.', [r.from, by]);
    }
    r.ok.push(by);
    if (!r.to.every(o => r.ok.includes(o))) return 'Hai detto di sì: si aspetta ' + list(G, r.to.filter(o => !r.ok.includes(o))) + '.';
    G.reqs = G.reqs.filter(z => z !== r);
    let msg = '';
    if (r.k === 'ally') {
      const all = [...new Set(groupOf(G, r.from).concat(groupOf(G, r.b)))].sort((a, b) => a - b);
      const id2 = DM.teamOf(G, r.b) || DM.teamOf(G, r.from) || Math.max(0, ...(G.al || [])) + 1;
      G.al = G.al || G.players.map(() => 0);
      all.forEach(o => { G.al[o] = id2; });
      msg = DM.addNews(G, '🤝', list(G, all) + ' ora sono alleati!');
    }
    if (r.k === 'use') {
      const s = DM.siteById(G, r.s);
      if (s) { (G.perm = G.perm || []).push({ s: s.id, o: r.from }); msg = DM.addNews(G, '🔑', G.names[s.o] + ' fa usare il suo ' + DM.nameOf(s.k) + ' a ' + G.names[r.from] + '.', [r.from, s.o]); }
    }
    if (r.k === 'win' && DM.onlyAllies(G)) {
      G.winners = groupOf(G, r.from).sort((a, b) => a - b);
      DM.endGame(G, r.from);
      msg = DM.addNews(G, '🏆', 'Vince l’alleanza: ' + list(G, G.winners) + '!');
    }
    tidy(G);
    return msg;
  };

  // ---- uscire dall'alleanza (anche per tradire): subito, e lo sanno tutti ----
  DM.leaveAlliance = function (G, o) {
    if (!DM.teamOf(G, o)) return 'Non sei in un’alleanza.';
    const was = DM.allies(G, o);
    G.al[o] = 0;
    const rest = G.players.map((q, i) => i).filter(i => i !== o && G.al[i] && G.al[i] === DM.teamOf(G, was[0]));
    if (rest.length === 1) G.al[rest[0]] = 0;   // resta da solo: niente più squadra
    if (G.al.every(t => !t)) delete G.al;
    G.reqs = (G.reqs || []).filter(r => r.k !== 'win');
    tidy(G);
    const n = DM.pushOut(G);
    return DM.addNews(G, '💔', G.names[o] + ' è uscito dall’alleanza' + (was.length ? ' con ' + list(G, was) : '') + '!' + (n ? ' Le truppe dentro gli edifici dell’altro sono uscite.' : ''));
  };
  // il padrone toglie il permesso: le truppe di o dentro l'edificio escono
  DM.revokePerm = function (G, s, o) {
    if (!DM.permitted(G, o, s)) return '';
    G.perm = G.perm.filter(p => !(p.s === s.id && p.o === o));
    if (!G.perm.length) delete G.perm;
    DM.pushOut(G);
    return DM.addNews(G, '🔒', G.names[s.o] + ' non fa più usare il suo ' + DM.nameOf(s.k) + ' a ' + G.names[o] + '.', [o, s.o]);
  };
  // le truppe dentro un edificio che non possono più usare escono lì vicino (tutto l'esercito insieme)
  DM.pushOut = function (G) {
    const inBad = (o, x, y) => G.sites.some(s => s.o !== o && Math.hypot(s.x - x, s.y - y) <= .3 && !DM.canUseSite(G, o, s));
    let n = 0;
    const done = new Set();
    G.units.filter(u => !u.carried && inBad(u.o, u.x, u.y)).forEach(u => {
      if (done.has(u.id)) return;
      const A = DM.armyOf(G, u).filter(v => !v.carried);
      A.forEach(v => done.add(v.id));
      let spot = null;
      for (const r of [.6, .9, 1.3, 1.8]) {
        for (let i = 0; i < 12 && !spot; i++) {
          const x = u.x + Math.cos(i * Math.PI / 6) * r, y = u.y + Math.sin(i * Math.PI / 6) * r;
          if (!inBad(u.o, x, y) && A.every(v => DM.canStand(G, v.t, x, y, v.o))) spot = [x, y];
        }
        if (spot) break;
      }
      if (!spot) return;
      A.forEach(v => { v.x = v.px = spot[0]; v.y = v.py = spot[1]; });
      n += A.length;
    });
    if (n) DM.syncCarried(G);
    return n;
  };
})(globalThis.DM = globalThis.DM || {});
