// Damamondo – 🧪 👑 Regni: 🏛️ il governo e il Parlamento (decisi il 23 dicembre).
// - Quattro governi: si parte in 👑 Monarchia; poi ⚔️ Governo militare, 🏛️ Repubblica, 💰 Repubblica dei mercanti.
//   Ognuno ha classi contente (+10) e scontente (−10) e un vantaggio.
// - Si cambia dal giro 24, e poi ogni 24 giri. Vale subito, ma per 3 giri ci sono disordini: rabbia +15 in tutte le città.
// - Il colpo di stato (js/rivolta.js): in Monarchia resta la Monarchia; il Governo militare torna Monarchia; una Repubblica
//   diventa Governo militare, ma solo se il regno è scontento (media sotto 50). Non fa ripartire i 24 giri.
// - 🗳️ Il Parlamento, solo nelle due Repubbliche: vota le leggi nuove e le guerre che dichiari tu (togliere una legge è
//   libero; se ti attaccano ti difendi senza voto). Un voto per classe, con la media del regno: sopra 60 sì, sotto 30 no, in
//   mezzo sì solo se la proposta le piace. I Mercanti contano doppio nella loro Repubblica. A pari voti passa.
// - ⚡ Il decreto d'urgenza salta il voto: tutte le classi −10 per 6 giri (più decreti si sommano).
// - Le elezioni ogni 24 giri: con la media del regno sotto 50 si perdono, e per 6 giri niente leggi nuove.
// G.players[o].gov = { k: governo, r: giro del cambio scelto, dis: fine dei disordini, el: giro delle elezioni,
//   weak: fine del governo debole, dec: [fine di ogni decreto] }. Nessun DOM qui.
(function (DM) {
  'use strict';
  const GV = DM.GV = { from: 24, wait: 24, dis: 3, anger: 15, up: 10, down: -10, troop: .9, bank: 1.15, calm: 50,
    yes: 60, no: 30, war: 'gn', dec: -10, decGiri: 6, el: 24, elSoon: 3, weak: 6 };
  DM.GOVS = [
    { k: 'mon', ico: '👑', name: 'Monarchia', up: 'n', down: '', give: 'comandi solo tu', cost: 'coi Nobili arrabbiati c’è il colpo di stato', coup: 'mon' },
    { k: 'mil', ico: '⚔️', name: 'Governo militare', up: 'g', down: 'cm', give: 'comandi solo tu; le truppe costano il 10% di soldi in meno', cost: 'col colpo di stato torna la Monarchia', coup: 'mon' },
    { k: 'rep', ico: '🏛️', name: 'Repubblica', up: 'cl', down: 'n', give: 'niente colpo di stato se il regno è contento (media 50 o più)', cost: 'leggi nuove e guerre le vota il Parlamento; elezioni ogni 24 giri; col colpo di stato arriva il Governo militare', coup: 'mil', rep: 1 },
    { k: 'mer', ico: '💰', name: 'Repubblica dei mercanti', up: 'm', down: 'l', give: 'il Banco paga il 15% in più; niente colpo di stato se il regno è contento (media 50 o più)', cost: 'leggi nuove e guerre le vota il Parlamento; elezioni ogni 24 giri; col colpo di stato arriva il Governo militare', coup: 'mil', rep: 1 }
  ];
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  const rn = G => G.round || 1;
  const find = k => DM.GOVS.find(z => z.k === k) || DM.GOVS[0];
  const st = (G, o) => (G.players[o] && G.players[o].gov) || {};
  DM.govOf = (G, o) => find(st(G, o).k);
  DM.govIs = (G, o, k) => on(G) && !!G.players[o] && !G.players[o].reb && DM.govOf(G, o).k === k;
  // tra quanti giri si può cambiare (0 = adesso)
  DM.govWait = (G, o) => Math.max(0, (st(G, o).r === undefined ? GV.from : st(G, o).r + GV.wait) - rn(G));
  // i disordini del cambio: quanti giri mancano
  DM.govRiot = (G, o) => on(G) ? Math.max(0, (st(G, o).dis || 0) - rn(G)) : 0;
  DM.govAnger = (G, s) => DM.govRiot(G, s.o) ? GV.anger : 0;
  const others = (G, o) => G.players.map((q, i) => i).filter(i => i !== o && !G.players[i].out && !G.players[i].reb);
  DM.govSet = function (G, k) {
    const o = G.p, V = DM.GOVS.find(z => z.k === k), r = rn(G);
    if (!on(G) || !V) return { err: 'I governi ci sono solo in Regni.' };
    if (DM.govOf(G, o).k === k) return { err: 'Il tuo governo è già questo.' };
    if (G.sites.some(s => s.o === o && s.riv && s.riv.cp !== undefined)) return { err: '👑 C’è un colpo di stato: aspetta che finisca.' };
    if (DM.govWait(G, o)) return { err: 'Si può cambiare governo dal giro ' + (r + DM.govWait(G, o)) + '.' };
    G.players[o].gov = { k, r, dis: r + GV.dis, dec: st(G, o).dec || [] };
    if (V.rep) G.players[o].gov.el = r + GV.el;
    if (DM.storyPush) DM.storyPush(G, { k: 'gov', a: o, g: V.name });
    DM.addNews(G, V.ico, G.names[o] + ' cambia governo: ' + V.name + '.', others(G, o));
    return { msg: V.ico + ' Governo nuovo: ' + V.name + '. Per ' + GV.dis + ' giri ci sono disordini: rabbia +' + GV.anger + ' in tutte le città.' + (V.rep ? ' Le prime elezioni: giro ' + (r + GV.el) + '.' : '') };
  };
  const decs = (G, o) => (st(G, o).dec || []).filter(r => r > rn(G));   // i decreti che pesano ancora
  // le classi (js/contenti.js): [classe, punti, governo]
  DM.govMood = function (G, o) {
    if (!on(G) || !G.players[o] || G.players[o].reb) return [];
    const V = DM.govOf(G, o), t = V.name + ' ' + V.ico;
    const D = 'clmgnp'.split('').flatMap(k => decs(G, o).map(() => [k, GV.dec, 'decreto d’urgenza ⚡']));
    return V.up.split('').map(k => [k, GV.up, t]).concat(V.down.split('').map(k => [k, GV.down, t]), D);
  };
  // ---- il colpo di stato (js/rivolta.js) ----
  DM.govMean = function (G, o) { const L = DM.ctAverage(G, o); return L ? L.reduce((t, c) => t + c.v, 0) / L.length : 100; };
  DM.govNoCoup = (G, s) => on(G) && s.k === 'cap' && !!DM.govOf(G, s.o).rep && DM.govMean(G, s.o) >= GV.calm;
  // cambia il governo dopo il colpo di stato; rende il testo ('' = resta uguale)
  DM.govCoup = function (G, o) {
    if (!on(G)) return '';
    const V = DM.govOf(G, o), N = find(V.coup);
    if (N === V) return '';
    G.players[o].gov = Object.assign({}, st(G, o), { k: N.k, dis: 0 });
    delete G.players[o].gov.el; delete G.players[o].gov.weak;
    if (DM.storyPush) DM.storyPush(G, { k: 'gov', a: o, g: N.name, c: 1 });
    return ' ' + N.ico + ' Il governo ora è: ' + N.name + '.';
  };
  // ---- 🗳️ il Parlamento ----
  DM.govRep = (G, o) => on(G) && !!G.players[o] && !G.players[o].reb && !!DM.govOf(G, o).rep;   // anche i bot (js/botpopolo.js)
  DM.govWeak = (G, o) => DM.govRep(G, o) ? Math.max(0, (st(G, o).weak || 0) - rn(G)) : 0;
  DM.govElect = (G, o) => DM.govRep(G, o) ? st(G, o).el || 0 : 0;
  DM.govDecrees = (G, o) => on(G) ? decs(G, o).length : 0;
  // il voto su una proposta (una legge, o 'war'); null = non serve. { L: [{ ico, name, w: quanto conta, yes }], y, n, ok }
  DM.govVote = function (G, o, what) {
    const A = DM.govRep(G, o) ? DM.ctAverage(G, o) : null;
    if (!A) return null;
    const law = DM.LAWS.find(z => z.k === what), like = what === 'war' ? GV.war : (law && law.up) || '';
    const L = A.map(c => ({ k: c.k, ico: c.ico, name: c.name, w: c.k === 'm' && DM.govOf(G, o).k === 'mer' ? 2 : 1, yes: c.v > GV.yes || (c.v >= GV.no && like.includes(c.k)) }));
    const y = L.reduce((t, c) => t + (c.yes ? c.w : 0), 0), n = L.reduce((t, c) => t + (c.yes ? 0 : c.w), 0);
    return { L, y, n, ok: y >= n };
  };
  const score = V => V.y + ' sì e ' + V.n + ' no';
  const decree = (G, o) => { G.players[o].gov.dec = decs(G, o).concat(rn(G) + GV.decGiri); return ' ⚡ Decreto d’urgenza: tutte le classi ' + String(GV.dec).replace('-', '−') + ' per ' + GV.decGiri + ' giri.'; };
  // dec = col decreto d'urgenza, se il Parlamento dice di no
  const law0 = DM.lawToggle;
  DM.lawToggle = function (G, k, dec) {
    const o = G.p;
    if (!DM.govRep(G, o) || !DM.LAWS.some(z => z.k === k) || DM.lawsOf(G, o).on[k] !== undefined) return law0.apply(this, arguments);   // togliere è libero
    if (DM.govWeak(G, o)) return { err: '🗳️ Hai perso le elezioni: niente leggi nuove fino al giro ' + st(G, o).weak + '.' };
    const V = DM.govVote(G, o, k), r = law0.apply(this, arguments);
    if (r.err || !V) return r;
    if (V.ok) return { msg: r.msg + ' 🗳️ Il Parlamento: ' + score(V) + '.' };
    if (!dec) { delete DM.lawsOf(G, o).on[k]; return { err: '🗳️ Il Parlamento dice di no: ' + score(V) + '.' }; }
    return { msg: r.msg + decree(G, o) };
  };
  const war0 = DM.declareWar;
  DM.declareWar = function (G, a, b, dec) {
    const V = G.dip && DM.noWar(G, a, b) ? DM.govVote(G, a, 'war') : null;
    if (!V || V.ok) return war0.apply(this, arguments) + (V && DM.dipWar(G, a, b) ? ' 🗳️ Il Parlamento: ' + score(V) + '.' : '');
    if (!dec) return '🗳️ Il Parlamento dice di no alla guerra: ' + score(V) + '.';
    const m = war0.apply(this, arguments);
    return DM.dipWar(G, a, b) ? m + decree(G, a) : m;
  };
  // ---- le elezioni, all'inizio del turno ----
  DM.govTurn = function (G, o) {
    if (!on(G) || !G.players[o] || G.players[o].out || !DM.govRep(G, o)) return '';
    const S = G.players[o].gov, r = rn(G), m = Math.round(DM.govMean(G, o));
    if (!S.el) S.el = r + GV.el;
    if (S.weak && S.weak === r) return ' 🗳️ Il governo è di nuovo forte: si possono fare leggi nuove.';
    if (r === S.el - GV.elSoon) DM.realmNews(G, o, '🗳️ Tra ' + GV.elSoon + ' giri ci sono le elezioni.');
    if (r === S.el - GV.elSoon) return ' 🗳️ Tra ' + GV.elSoon + ' giri ci sono le elezioni: la media del regno è ' + m + ', per vincere serve ' + GV.calm + '.';
    if (r < S.el) return '';
    S.el = r + GV.el;
    const win = DM.govMean(G, o) >= GV.calm;
    if (DM.storyPush) DM.storyPush(G, { k: 'elez', a: o, c: win ? 1 : 0, pv: DM.storyFor(G, o, 1) });
    DM.realmNews(G, o, '🗳️ ' + G.names[o] + (win ? ' ha vinto le elezioni.' : ' ha perso le elezioni: niente leggi nuove fino al giro ' + (r + GV.weak) + '.'));
    if (win) return ' 🗳️ Hai vinto le elezioni (media del regno ' + m + ')! Le prossime: giro ' + S.el + '.';
    S.weak = r + GV.weak;
    return ' 🗳️ Hai perso le elezioni (media del regno ' + m + ', ne serviva ' + GV.calm + '): niente leggi nuove fino al giro ' + S.weak + '. Il regno resta tuo.';
  };
  const end0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = end0.apply(this, arguments);
    if (on(G)) DM.tellOnly(G, G.p, DM.govTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };
  // ---- i vantaggi ----
  const cost0 = DM.costOf;
  DM.costOf = function (G, k) {
    const l = cost0.apply(this, arguments);
    return l && DM.TROOPS[k] && DM.govIs(G, G.p, 'mil') ? l.map(o => ({ m: Math.round(o.m * GV.troop), r: o.r || {} })) : l;   // solo i soldi
  };
  const bank0 = DM.bankPrice;
  DM.bankPrice = function (G) {
    const p = bank0.apply(this, arguments);
    return DM.govIs(G, G.p, 'mer') ? Math.round(p * GV.bank) : p;
  };
})(globalThis.DM = globalThis.DM || {});
