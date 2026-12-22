// Damamondo – 🧪 👑 Regni: 🏛️ il governo, passo 1 (deciso il 23 dicembre).
// - Quattro governi: si parte in 👑 Monarchia; poi ⚔️ Governo militare, 🏛️ Repubblica, 💰 Repubblica dei mercanti.
//   Ognuno ha classi contente (+10) e scontente (−10) e un vantaggio.
// - Si cambia dal giro 24, e poi ogni 24 giri. Vale subito, ma per 3 giri ci sono disordini: rabbia +15 in tutte le città.
// - Il colpo di stato (js/rivolta.js): in Monarchia resta la Monarchia; il Governo militare torna Monarchia; una Repubblica
//   diventa Governo militare, ma solo se il regno è scontento (media sotto 50). Non fa ripartire i 24 giri.
// - Il Parlamento, il decreto e le elezioni: passo 2.
// G.players[o].gov = { k: governo, r: giro del cambio scelto, dis: fino a che giro durano i disordini }. Nessun DOM qui.
(function (DM) {
  'use strict';
  const GV = DM.GV = { from: 24, wait: 24, dis: 3, anger: 15, up: 10, down: -10, troop: .9, bank: 1.15, calm: 50 };
  DM.GOVS = [
    { k: 'mon', ico: '👑', name: 'Monarchia', up: 'n', down: '', give: 'comandi solo tu', cost: 'coi Nobili arrabbiati c’è il colpo di stato', coup: 'mon' },
    { k: 'mil', ico: '⚔️', name: 'Governo militare', up: 'g', down: 'cm', give: 'comandi solo tu; le truppe costano il 10% di soldi in meno', cost: 'col colpo di stato torna la Monarchia', coup: 'mon' },
    { k: 'rep', ico: '🏛️', name: 'Repubblica', up: 'cl', down: 'n', give: 'niente colpo di stato se il regno è contento (media 50 o più)', cost: 'col colpo di stato arriva il Governo militare', coup: 'mil', rep: 1 },
    { k: 'mer', ico: '💰', name: 'Repubblica dei mercanti', up: 'm', down: 'l', give: 'il Banco paga il 15% in più; niente colpo di stato se il regno è contento (media 50 o più)', cost: 'col colpo di stato arriva il Governo militare', coup: 'mil', rep: 1 }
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
    G.players[o].gov = { k, r, dis: r + GV.dis };
    if (DM.storyPush) DM.storyPush(G, { k: 'gov', a: o, g: V.name });
    DM.addNews(G, V.ico, G.names[o] + ' cambia governo: ' + V.name + '.', others(G, o));
    return { msg: V.ico + ' Governo nuovo: ' + V.name + '. Per ' + GV.dis + ' giri ci sono disordini: rabbia +' + GV.anger + ' in tutte le città.' };
  };
  // le classi (js/contenti.js): [classe, punti, governo]
  DM.govMood = function (G, o) {
    if (!on(G) || !G.players[o] || G.players[o].reb) return [];
    const V = DM.govOf(G, o), t = V.name + ' ' + V.ico;
    return V.up.split('').map(k => [k, GV.up, t]).concat(V.down.split('').map(k => [k, GV.down, t]));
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
    if (DM.storyPush) DM.storyPush(G, { k: 'gov', a: o, g: N.name, c: 1 });
    return ' ' + N.ico + ' Il governo ora è: ' + N.name + '.';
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
