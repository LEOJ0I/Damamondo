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
  const neutralPeace = (G, a, b) => a !== b && a >= 0 && b >= 0 && (DM.isNeutral(G, a) || DM.isNeutral(G, b)) && !DM.atWar(G, a, b);
  DM.atPeace = (G, a, b) => neutralPeace(G, a, b) || DM.noWar(G, a, b);
  DM.neutralPeace = neutralPeace;
  DM.breakPeace = function (G, a, b) {
    if (!neutralPeace(G, a, b) || !alive(G, a) || !alive(G, b)) return '';
    const n = DM.isNeutral(G, b) ? b : a, x = n === b ? a : b;
    (G.war = G.war || []).push([n, x]);
    return ' ' + DM.addNews(G, '⚠️', G.names[n] + ' entra in guerra contro ' + G.names[x] + '!');
  };

  // ---- 🧪 guerra e pace (Laboratorio, nel Damamondo normale, nelle epoche e nel Classico) ----
  // G.dip: all'inizio nessuno è in guerra; la guerra si dichiara (subito, lo sanno tutti), la pace si fa in due.
  // G.dw = le guerre: { a: chi l'ha dichiarata, b: contro chi, r: il giro }. Finché due stati non sono in guerra
  // non si sparano, non si bombardano, non si conquistano (e le mine dell'uno non scoppiano sotto l'altro).
  // I bot dichiarano guerra a tutti al primo giro e non fanno la pace; in 👑 Regni no: vedi js/pace.js.
  const inWar = (G, a, b) => (G.dw || []).some(w => (w.a === a && w.b === b) || (w.a === b && w.b === a));
  const reb = (G, o) => !!(G.players[o] && G.players[o].reb);   // (🧪 👑 Regni: coi ribelli si combatte sempre, js/rivolta.js)
  DM.noWar = (G, a, b) => !!G.dip && a !== b && a >= 0 && b >= 0 && !reb(G, a) && !reb(G, b) && !DM.allied(G, a, b) && !inWar(G, a, b);
  DM.dipWar = (G, a, b) => !!G.dip && inWar(G, a, b);
  const endWars = (G, os) => { if (G.regni) (G.dw || []).filter(w => os.includes(w.a) && os.includes(w.b)).forEach(w => { (G.pax = G.pax || {})[Math.min(w.a, w.b) + ':' + Math.max(w.a, w.b)] = G.round; }); if (G.dw) G.dw = G.dw.filter(w => !(os.includes(w.a) && os.includes(w.b))); };
  DM.dipSetup = function (G) {
    if (G.zb || G.scen || G.bat) return '';
    G.dip = 1; G.dw = [];
    if (G.regni) return '';   // 👑 Regni: anche i bot cominciano in pace (js/pace.js)
    const bots = G.players.map((q, i) => i).filter(i => DM.isBot && DM.isBot(G, i));
    bots.forEach(o => G.players.forEach((q, i) => { if (i !== o && !inWar(G, o, i)) G.dw.push({ a: o, b: i, r: 1 }); }));
    return bots.length ? DM.addNews(G, '⚔️', (bots.length > 1 ? 'I bot dichiarano' : list(G, bots) + ' 🤖 dichiara') + ' guerra a tutti!') : '';
  };
  DM.declareWar = function (G, a, b) {
    if (!G.dip) return '';
    if (!alive(G, a) || !alive(G, b) || a === b) return 'Giocatore non valido.';
    if (DM.allied(G, a, b)) return 'È un tuo alleato: per dichiarargli guerra esci prima dall’alleanza.';
    if (inWar(G, a, b)) return 'Siete già in guerra.';
    G.dw.push({ a, b, r: G.round });
    tidy(G);
    return DM.addNews(G, '⚔️', G.names[a] + ' dichiara guerra a ' + G.names[b] + '!');
  };
  DM.makePeace = function (G, a, b) { endWars(G, [a, b]); const m = DM.addNews(G, '🕊️', G.names[a] + ' e ' + G.names[b] + ' hanno fatto la pace!'); tidy(G); return m; };
  DM.askPeace = function (G, from, to) {
    if (!alive(G, from) || !alive(G, to) || from === to) return 'Giocatore non valido.';
    if (!inWar(G, from, to)) return 'Non siete in guerra.';
    return makeReq(G, { k: 'peace', from, b: to, to: [to] });
  };
  // ---- il capitolo delle Regole (🧪: si legge nel menu Regole solo col Laboratorio acceso) ----
  DM.dipRulesHTML = function () {
    let an = 0;
    const art = (text, title) => `<p class="art"><b>G.${++an}</b> ${title ? `<b>${title}.</b> ` : ''}${text}</p>`;
    return '<section class="rule" id="regG"><h3>⚔️ Guerra e pace 🧪</h3>' +
      art('C’è sempre quando il 🧪 Laboratorio è acceso, anche nel Multiplayer (col Laboratorio di chi crea la stanza), in Damamondo, nelle epoche e nel Classico. Non c’è nello Zombie, nella Macchina del tempo, nella Battaglia e nell’Assedio.', 'Dove si gioca') +
      art('All’inizio della partita nessuno è in guerra. Finché due stati non sono in guerra non si sparano, non si bombardano, non si conquistano le città e il territorio, non si fa l’arrembaggio e le mine dell’uno non scoppiano sotto le truppe dell’altro.', 'All’inizio, la pace') +
      art('Nella tua Capitale, sotto «Altro», c’è il riquadro <b>⚔️ Guerra e pace</b>: dice con chi sei in guerra e con chi in pace. «Dichiara guerra» chiede una conferma e poi vale subito: lo sanno tutti. A un alleato non si dichiara guerra: prima bisogna uscire dall’alleanza.', 'Dichiarare guerra') +
      art('«Proponi la pace» manda una richiesta all’altro stato: la pace c’è solo se accetta. Con la pace la guerra finisce, e per attaccarsi di nuovo bisogna dichiararla un’altra volta.', 'Fare la pace') +
      art('Un’alleanza finisce le guerre tra chi ne fa parte. Chi esce da un’alleanza resta in pace con gli ex alleati, finché qualcuno non dichiara guerra.', 'Le alleanze') +
      art('I bot dichiarano guerra a tutti al primo giro e non accettano la pace (come non accettano le alleanze). In 👑 Regni invece cominciano in pace: più avanti attaccano un vicino alla volta, e accettano la pace quando stanno perdendo o la guerra è lunga.', 'I bot') +
      (DM.allyRules ? art(DM.allyRules(), 'Allearsi con un bot (solo in 👑 Regni)') : '') +
      '</section>';
  };
  // il motivo per cui non si può attaccare o ('' = si può)
  DM.peaceError = (G, a, b) => DM.noWar(G, a, b) ? 'Non sei in guerra con ' + G.names[b] + ': prima dichiaragli guerra (nella tua Capitale).' : '';

  // ---- avvisi per tutti (o solo per alcuni): ogni telefono li fa vedere una volta ----
  DM.addNews = function (G, icon, text, to) {
    G.newsId = (G.newsId || 0) + 1;
    (G.news = G.news || []).push(Object.assign({ id: G.newsId, i: icon, x: text }, to ? { to } : {}));
    if (G.news.length > 12) G.news.shift();
    return text;
  };

  // ---- 🧪 👑 Regni: le notizie di inizio turno che legge solo o (online il testo del turno va a tutti i telefoni) ----
  // G.pm = { o, r: giro, x: testo }
  DM.tellOnly = function (G, o, text) {
    if (!text) return;
    if (!G.pm || G.pm.o !== o || G.pm.r !== G.round) G.pm = { o, r: G.round, x: '' };
    G.pm.x += text;
  };
  DM.turnNote = (G, o) => G.pm && G.pm.o === o && G.pm.r === G.round ? G.pm.x : '';

  // ---- richieste ----
  const KIND = { ally: 'l’alleanza', use: 'il permesso', win: 'la vittoria insieme', peace: 'la pace', name: 'il nuovo nome' };
  function makeReq(G, r) {
    tidy(G);
    G.reqs = G.reqs || [];
    if (G.reqs.some(z => z.k === r.k && z.from === r.from && z.b === r.b && z.s === r.s)) return 'Hai già mandato questa richiesta: aspetta la risposta.';
    const bot = r.to.find(i => DM.isBot && DM.isBot(G, i));
    if (bot !== undefined && r.k === 'peace' && DM.botPeace) { const m = DM.botPeace(G, bot, r.from); if (m !== undefined) return m; }   // 👑 in Regni i bot ci pensano
    if (bot !== undefined && DM.botAllyReply) { const m = DM.botAllyReply(G, bot, r); if (m !== undefined) return m; }   // 👑 in Regni i bot fanno alleanze (js/botallea.js)
    if (bot !== undefined) return G.names[bot] + (r.k === 'peace' ? ' 🤖 dice di no: i bot non fanno la pace.' : ' 🤖 dice di no: i bot non fanno alleanze e non prestano edifici.');
    r.id = G.reqId = (G.reqId || 0) + 1; r.ok = [];
    G.reqs.push(r);
    return 'Richiesta mandata a ' + list(G, r.to) + ': aspetta la risposta.';
  }
  const more = r => (DM.REQ_MORE || {})[r.k];   // richieste di altri file (🧳 i coloni): { name, ok, text, yes }
  DM.makeReq = makeReq;   // (📜 la Storia: i nomi di guerre, paci, alleanze si votano)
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
      if (r.k === 'ally') return !DM.allied(G, r.from, r.b) && !(DM.botAllyOn && DM.botAllyOn(G) && DM.isBot(G, r.from) && (DM.allies(G, r.from).length || DM.allies(G, r.b).length || inWar(G, r.from, r.b))) && r.to.every(o => groupOf(G, r.b).includes(o) || DM.allied(G, r.from, o));
      if (r.k === 'use') { const s = DM.siteById(G, r.s); return !!s && s.o === r.to[0] && !DM.canUseSite(G, r.from, s); }
      if (r.k === 'win') return DM.onlyAllies(G) && r.to.every(o => DM.allied(G, r.from, o));
      if (r.k === 'peace') return inWar(G, r.from, r.b);
      if (r.k === 'name') { const R = DM.storyNameRight && DM.storyNameRight(G, r.ev, r.from); return !!R && !R.alone && r.to.every(o => R.to.includes(o)); }
      if (more(r)) return more(r).ok(G, r);
      return false;
    });
    if (!G.reqs.length) delete G.reqs;
  }
  DM.tidyReqs = tidy;
  // le richieste che aspettano la risposta di o
  DM.reqsFor = (G, o) => (G.reqs || []).filter(r => r.to.includes(o) && !r.ok.includes(o) && !(r.no || []).includes(o));
  DM.reqText = function (G, r) {
    if (more(r)) return more(r).text(G, r);
    if (r.k === 'ally') return '<b>' + esc(G.names[r.from]) + '</b> chiede di fare un’alleanza' + (r.to.length > 1 ? ' (con ' + esc(list(G, r.to)) + ')' : '') + '. Tra alleati non ci si conquista e non ci si spara, e gli edifici si usano insieme.' + (r.why ? ' Te lo chiede perché ' + esc(r.why) + '.' : '');
    if (r.k === 'use') { const s = DM.siteById(G, r.s); return '<b>' + esc(G.names[r.from]) + '</b> chiede di usare il tuo ' + (s ? DM.nameOf(s.k) : 'edificio') + ' (finché non togli il permesso).'; }
    if (r.k === 'name') return '<b>' + esc(G.names[r.from]) + '</b> propone un nuovo nome per «' + esc(DM.storyItemName ? DM.storyItemName(G, r.ev) : '') + '»: «<b>' + esc(r.nm) + '</b>».' + (r.to.length > 1 ? ' Il nome cambia se dice di sì la maggior parte.' : '');
    if (r.k === 'peace') return '<b>' + esc(G.names[r.from]) + '</b> propone la pace: la guerra finisce, e per attaccarvi di nuovo bisognerà dichiarare guerra.';
    return '<b>' + esc(G.names[r.from]) + '</b> propone di vincere insieme: la partita finisce e vince l’alleanza.';
  };
  // a e b (coi loro gruppi) diventano una squadra sola
  DM.makeAlly = function (G, a, b) {
    const all = [...new Set(groupOf(G, a).concat(groupOf(G, b)))].sort((x, y) => x - y);
    const id2 = DM.teamOf(G, b) || DM.teamOf(G, a) || Math.max(0, ...(G.al || [])) + 1;
    G.al = G.al || G.players.map(() => 0);
    all.forEach(o => { G.al[o] = id2; });
    endWars(G, all);   // 🧪 un'alleanza finisce le guerre tra chi ne fa parte
    return DM.addNews(G, '🤝', list(G, all) + ' ora sono alleati!');
  };
  // risposta di "by" alla richiesta id (sì / no). Restituisce un messaggio.
  DM.answerReq = function (G, id, by, yes) {
    tidy(G);
    const r = (G.reqs || []).find(z => z.id === id);
    if (!r || !r.to.includes(by) || r.ok.includes(by) || (r.no || []).includes(by)) return '';
    if (r.k === 'name') {   // 📜 i nomi: basta la maggior parte (chi propone conta come sì; i bot non votano)
      if (!yes) {
        r.no.push(by);
        if (r.no.length <= r.to.length - r.need) return 'Hai detto di no: si aspettano gli altri.';
        G.reqs = G.reqs.filter(z => z !== r); tidy(G);
        return DM.addNews(G, '🚫', 'Il nome «' + r.nm + '» proposto da ' + G.names[r.from] + ' non è passato.', [r.from].concat(r.to));
      }
      r.ok.push(by);
      if (r.ok.length < r.need) return 'Hai detto di sì: si aspettano gli altri.';
      G.reqs = G.reqs.filter(z => z !== r);
      const m = DM.storySetName(G, r.ev, r.nm);
      tidy(G);
      return m;
    }
    if (!yes) {
      G.reqs = G.reqs.filter(z => z !== r); tidy(G);
      return DM.addNews(G, '🚫', G.names[by] + ' ha detto di no a ' + (more(r) ? more(r).name : KIND[r.k]) + ' di ' + G.names[r.from] + '.', [r.from, by]);
    }
    r.ok.push(by);
    if (!r.to.every(o => r.ok.includes(o))) return 'Hai detto di sì: si aspetta ' + list(G, r.to.filter(o => !r.ok.includes(o))) + '.';
    G.reqs = G.reqs.filter(z => z !== r);
    let msg = more(r) ? more(r).yes(G, r) : '';
    if (r.k === 'ally') {
      msg = DM.makeAlly(G, r.from, r.b);
    }
    if (r.k === 'use') {
      const s = DM.siteById(G, r.s);
      if (s) { (G.perm = G.perm || []).push({ s: s.id, o: r.from }); msg = DM.addNews(G, '🔑', G.names[s.o] + ' fa usare il suo ' + DM.nameOf(s.k) + ' a ' + G.names[r.from] + '.', [r.from, s.o]); }
    }
    if (r.k === 'peace') {
      msg = DM.makePeace(G, r.from, r.b);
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
