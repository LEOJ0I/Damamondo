// Damamondo – 🧪 👑 Regni: 👀 chi sa cosa succede negli altri regni (deciso il 23 dicembre).
// - Le notizie di una città e del regno le legge il padrone (DM.tellOnly, js/alliance.js). Gli altri solo se lì hanno dei coloni
//   non integrati sopra il 20% della gente: nella città per le notizie della città, nella Capitale anche per quelle del regno.
// - Restano per tutti (DM.addNews): guerre, rivolte scoppiate, colpi di stato, cambi di governo, città che cambiano padrone.
// - Si leggono all'inizio del proprio turno, tutte insieme. Anche la Storia segue la regola: alla fine della partita si svela tutto.
// G.players[i].nw = [{ s: città, o: di chi era, n: nome, c: 1 se Capitale, x: testo }]. Negli eventi della Storia: pv = chi li sa.
// Nessun DOM qui.
(function (DM) {
  'use strict';
  const NW = DM.NW = { pct: 20, max: 12 };
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  // quanta gente di i lì racconta ancora (gli integrati no)
  const loyal = (s, i) => { const g = s.colG && s.colG[i]; return g && g.n > 0 && s.cu ? (s.cu[i] || 0) * Math.max(0, g.n - g.i) / g.n : 0; };
  DM.spies = (G, s) => on(G) && s && !s.ab && s.colG ? Object.keys(s.colG).map(Number).filter(i => i !== s.o && G.players[i] && !G.players[i].out && !G.players[i].reb && loyal(s, i) > NW.pct) : [];
  DM.realmSpies = (G, o) => DM.spies(G, DM.capitalOf(G, o));
  DM.cityNews = function (G, s, text) {
    if (text) DM.spies(G, s).forEach(i => {
      const L = G.players[i].nw = G.players[i].nw || [];
      L.push({ s: s.id, o: s.o, n: DM.siteNick(G, s), c: s.k === 'cap' ? 1 : 0, x: text.trim() });
      if (L.length > NW.max) L.shift();
    });
  };
  DM.realmNews = (G, o, text) => DM.cityNews(G, DM.capitalOf(G, o), text);
  // un evento della Storia che non sanno tutti: a chi si racconta adesso (js/story.js)
  DM.storyFor = (G, o, all) => [o].concat(all ? DM.realmSpies(G, o) : []);

  const from = (G, z) => { const who = G.names[z.o]; return z.c ? z.n ? 'a ' + z.n + ' (la Capitale di ' + who + ')' : 'nella Capitale di ' + who : z.n ? 'a ' + z.n + ' (' + who + ')' : 'in una Città di ' + who; };
  DM.newsTurn = function (G, o) {
    const q = G.players[o], L = q && q.nw;
    if (!L) return '';
    delete q.nw;
    const by = [];
    L.forEach(z => { const g = by.find(b => b.z.s === z.s && b.z.o === z.o); if (g) g.t.push(z.x); else by.push({ z, t: [z.x] }); });
    return by.map(b => ' 👀 I tuoi coloni ' + from(G, b.z) + ' raccontano: ' + b.t.join(' ')).join('');
  };
  const end0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = end0.apply(this, arguments);
    if (on(G)) DM.tellOnly(G, G.p, DM.newsTurn(G, G.p));
    return r;
  };
})(globalThis.DM = globalThis.DM || {});
