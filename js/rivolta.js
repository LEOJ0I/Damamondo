// Damamondo – 🧪 👑 Regni: 🔥 la rivolta (decisa il 17 e il 22 dicembre).
// - ⚠️ Disordini: quando la rabbia di una città (DM.ctAnger) supera 70. Dopo 1, 2 o 3 giri (a caso) scoppia la rivolta;
//   se prima la rabbia torna a 70 o meno, non succede niente. 🕊️ Tregua: mai nei 4 giri dopo la conquista della città.
// - 🔥 La rivolta: nella città compaiono i ribelli (1 Soldato ogni 500 abitanti). Finché ci sono, la città non produce niente.
//   Se resistono 3 giri la città diventa indipendente (la Capitale mai, e nemmeno l'ultima città di chi è senza Capitale).
//   Con la forza (tutti i ribelli battuti) finisce subito, ma la classe si arrabbia ancora di più, un po' anche nelle altre
//   città; con le buone (rabbia fuori dal rosso) i ribelli tornano a casa dopo 2 giri. Poi 6 giri di calma.
// - Ogni classe a modo suo (quella più arrabbiata): 🌾 Contadini i ribelli; ⚒️ Lavoratori 3 giri di sciopero (Miniere e
//   Officine ferme), poi i ribelli; 💰 Mercanti se ne vanno: metà soldi per almeno 6 giri, niente ribelli; ⚔️ Guerrieri
//   l'ammutinamento: un terzo delle truppe vicine passa ai ribelli (con le buone tornano dal padrone); 👑 Nobili il colpo di
//   stato nella Capitale: via tutte le leggi, 2 giri senza produrre, poi Nobili contenti (nelle altre città: i ribelli).
//   🙏 Sacerdoti le proteste: +10 di rabbia nelle città vicine (10 cm) dello stesso regno per 4 giri, niente ribelli.
// - 🛡️ Il Presidio: ogni truppa di terra che combatte, dentro la città, toglie 5 di rabbia (al massimo 20).
// - Nelle città dei bot per ora non succede (non le sanno calmare).
// - 📣 La rivolta dei coloni (js/coloni.js): la chiama chi li ha mandati (s.riv.by). Non finisce con le buone, solo battendo i
//   ribelli; se resistono 3 giri la città passa a lui, e i ribelli diventano suoi Soldati. C'è anche nelle città dei bot.
// I ribelli sono uno «stato» in più in fondo a G.players ({ reb: 1, out: true }): non ha turni, non vince e non conta in G.np.
// Nella città: s.riv = { k: classe, at: giro in cui scoppia } e poi { k, r0, h: giri di resistenza, c: giri di calma, o: padrone };
// lo sciopero { k, st: dal giro }, i Mercanti { k, mg: fino al giro }, il colpo di stato { k, cp: fino al giro }, le proteste { k, pr: fino al giro };
// s.rivNo = fino a che giro non può ricominciare. Nelle truppe: u.reb = la città, u.mut = il vecchio padrone (ammutinati). Nessun DOM qui.
(function (DM) {
  'use strict';
  const RV = DM.RIV = { people: 500, max: 20, hold: 3, calm: 2, truce: 4, rest: 6, force: -15, others: -5, foe: 6, color: '#33333d',
    strike: 3, gone: 6, goneMul: .5, mut: 1 / 3, mutR: 2, coup: 2, coupJoy: 80, prot: 4, protAnger: 10, protCm: 10 };
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta') && !s.par;
  const bot = (G, o) => !!(DM.isBot && DM.isBot(G, o));
  const nm = (G, s) => s.name || (G.story && G.story.nm && G.story.nm[s.id]) || DM.nameOf(s.k);
  const rn = G => G.round || 1;
  const cls = k => DM.classOf(k);
  const nReb = n => n + (n === 1 ? ' ribelle' : ' ribelli');

  // ---- lo «stato» dei ribelli ----
  DM.rebOwner = G => G && G.players ? G.players.findIndex(q => q && q.reb) : -1;
  function putReb(G, q) {
    const o = G.players.length;
    G.players.push(q || { kit: 0, res: {}, sold: '', out: true, noCap: false, reb: 1 });
    G.names[o] = 'Ribelli';
    G.bots = G.bots || []; while (G.bots.length < o) G.bots.push(null); G.bots[o] = 'normale';
    G.cols = G.cols || []; while (G.cols.length < o) G.cols.push(null); G.cols[o] = RV.color;
    if (DM.applyLook) DM.applyLook(G);
    return o;
  }
  const rebels = G => { const o = DM.rebOwner(G); return o >= 0 ? o : putReb(G); };
  // un giocatore nuovo (territorio ceduto) prende il numero dei ribelli: loro passano a quello dopo
  const newP0 = DM.cedeNewPlayer;
  DM.cedeNewPlayer = function (G) {
    const o = DM.rebOwner(G);
    if (o < 0) return newP0.apply(this, arguments);
    const q = G.players[o], move = (a, b) => {
      G.sites.forEach(s => { if (s.o === a) s.o = b; if (s.ctO === a) s.ctO = b; });
      [G.units, G.fields, G.ruins, G.walls, G.roads, G.bridges].forEach(L => (L || []).forEach(z => { if (z.o === a) z.o = b; }));
      (G.sieges || []).forEach(S => { if (S.def === a) S.def = b; });
      for (let k = 0; k < G.terr.length; k++) if (G.terr[k] === a) G.terr[k] = b;
    };
    move(o, o + 1);
    [G.players, G.names, G.bots, G.cols].forEach(L => { if (L) L.length = Math.min(L.length, o); });
    try { return newP0.apply(this, arguments); } finally { const n = putReb(G, q); if (n === o) move(o + 1, o); }
  };
  DM.rebUnits = (G, s) => G.units.filter(u => u.reb === s.id);
  DM.rivOn = s => !!(s && s.riv && s.riv.r0 !== undefined);

  // ---- 🛡️ il Presidio ----
  DM.guardOf = function (G, s) {
    const r = Math.max(.5, DM.cityR ? DM.cityR(s, G) : 0);
    return G.units.filter(u => { const t = DM.TROOPS[u.t]; return u.o === s.o && !u.carried && !u.reb && t && t.kind === 'land' && t.dmg > 0 && Math.hypot(u.x - s.x, u.y - s.y) <= r; }).length;
  };

  // ---- quando può scoppiare ----
  DM.riotTruce = (G, s) => s.ctConq !== undefined && s.ctConq !== null ? Math.max(0, s.ctConq + RV.truce - rn(G)) : 0;
  const restOf = (G, s) => Math.max(0, (s.rivNo || 0) - rn(G));
  DM.riotSoon = (G, s) => on(G) && !bot(G, s.o) && !DM.riotTruce(G, s) && !restOf(G, s);   // qui la rabbia alta porta i Disordini
  const worst = s => DM.classesOf(s).reduce((b, c) => s.ct[c.k] < s.ct[b] ? c.k : b, 'c');
  // la classe che si ribella: la più arrabbiata (coi Privilegi dei Nobili, o in una Repubblica contenta, niente colpi di stato)
  const rebel = (G, s) => { const k = worst(s); return k === 'n' && (DM.lawOn(G, s.o, 'priv') || (DM.govNoCoup && DM.govNoCoup(G, s))) ? ['l', 'm', 'g'].concat(s.ct.p !== undefined ? ['p'] : []).reduce((b, c) => s.ct[c] < s.ct[b] ? c : b, 'c') : k; };
  const WILL = { c: 'scoppia la rivolta', l: 'comincia lo sciopero', m: 'se ne vanno dalla città', g: 'si ammutinano', n: 'fanno un colpo di stato', p: 'cominciano le proteste' };
  const will = (s, k) => k === 'n' && s.k !== 'cap' ? WILL.c : WILL[k];
  const drop = (s, k, v) => { if (s.ct) s.ct[k] = Math.max(0, s.ct[k] + v); };

  // ---- scoppia ----
  function spot(G, s) {   // un punto di terra dentro la città, un po' di lato (il centro resta visibile)
    const R = Math.max(.3, Math.min(.45, (DM.cityR ? DM.cityR(s, G) : 0) * .6));
    for (const r of [R, R * .6, R * 1.4]) for (let i = 0; i < 16; i++) {
      const a = Math.PI * (.75 + i / 8), x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r;
      if (DM.canStand(G, 'S', x, y)) return [x, y];
    }
    return [s.x, s.y];
  }
  // ⚔️ l'ammutinamento: un terzo delle truppe del padrone vicine alla città (almeno 1) passa ai ribelli
  function mutiny(G, s, o, p) {
    const T = DM.TROOPS, L = G.units.filter(u => { const t = T[u.t]; return u.o === s.o && !u.carried && !u.sg && !u.reb && t && t.kind === 'land' && t.dmg > 0 && !t.siegeOnly &&
      Math.hypot(u.x - s.x, u.y - s.y) <= RV.mutR && DM.canStand(G, u.t, p[0], p[1]) && !G.units.some(v => v.carried === u.id); });
    const out = [];
    for (let n = Math.ceil(L.length * RV.mut); n > 0; n--) out.push(L.splice(Math.min(L.length - 1, Math.floor(DM.rand() * L.length)), 1)[0]);
    out.forEach(u => {
      const g = u.g; u.g = 0; u.an = 0;
      if (g) { const r = G.units.filter(v => v.g === g); if (r.length < 2) r.forEach(v => { v.g = 0; v.an = 0; }); }
      u.mut = u.o; u.o = o; u.x = u.px = p[0]; u.y = u.py = p[1]; u.oc = 0; delete u.ocO;
    });
    return out;
  }
  DM.startRevolt = function (G, s, k, by, men) {   // by, men = la rivolta dei coloni: chi l'ha chiamata, quanti ribelli
    const o = rebels(G), p = spot(G, s), us = k === 'g' ? mutiny(G, s, o, p) : [], mut = us.length;
    if (!mut) for (let i = Math.max(1, Math.min(RV.max, men || Math.round((s.pop || 0) / RV.people))); i > 0; i--) us.push(DM.addUnit(G, 'S', o, p[0], p[1]));
    const n = us.length;
    us.forEach(u => { u.reb = s.id; });
    if (n > 1) {
      const g = ++G.gid, an = 1 + G.units.reduce((m, u) => u.o === o ? Math.max(m, u.an || 0) : m, 0);
      us.forEach(u => { u.g = g; u.an = an; });
    }
    s.riv = { k, r0: rn(G), h: 0, c: 0, o: s.o };
    const c = cls(k);
    if (by !== undefined) {   // comincia nel turno di un altro: i 3 giri partono dal prossimo turno del padrone
      s.riv.by = by; s.riv.h = -1;
      DM.addNews(G, '🔥', G.names[by] + ' ha chiamato alla rivolta i suoi coloni a ' + nm(G, s) + ' (' + G.names[s.o] + '): ' + nReb(n) + '!', G.players.map((q, i) => i).filter(i => i !== by && !G.players[i].out));
      return '📣 I tuoi coloni a ' + nm(G, s) + ' si ribellano: ' + nReb(n) + '. Se resistono ' + RV.hold + ' giri la città passa a te.';
    }
    if (DM.addNews) DM.addNews(G, '🔥', 'Rivolta a ' + nm(G, s) + ' (' + G.names[s.o] + ')!', G.players.map((q, i) => i).filter(i => i !== s.o && !G.players[i].out));
    return (mut ? '⚔️ AMMUTINAMENTO a ' + nm(G, s) + '! Passano ai ribelli: ' + DM.composition(us) + '. La città ora non produce niente. ' :
      '🔥 RIVOLTA a ' + nm(G, s) + '! ' + c.ico + ' ' + c.name + ' contro di te: ' + nReb(n) + ' in città, che ora non produce niente. ') +
      (canLeave(G, s) ? 'Hai ' + RV.hold + ' giri: poi la città diventa indipendente. ' : '') + 'Batti i ribelli o calma la città.';
  };
  // ⚒️ lo sciopero, 💰 i Mercanti che se ne vanno, 👑 il colpo di stato; gli altri: subito i ribelli
  function outbreak(G, s, k) {
    const r = rn(G), o = s.o;
    if (k === 'l') { s.riv = { k, st: r, o }; DM.cityNews(G, s, '✊ Comincia uno sciopero: Miniere e Officine ferme.'); return '✊ Sciopero a ' + nm(G, s) + '! Miniere e Officine ferme. Se entro ' + RV.strike + ' giri la rabbia non scende a ' + DM.CT.anger.red + ' o meno, arrivano i ribelli.'; }
    if (k === 'm') {   // la rendita arriva ogni 10 giri: restano via almeno fino alla prossima, se no non si sentirebbe
      const until = r + Math.max(RV.gone, 10 - ((r - (s.r0 || 0)) % 10));
      s.riv = { k, mg: until, o };
      DM.cityNews(G, s, '💸 I Mercanti se ne vanno, fino al giro ' + until + '.');
      return '💸 I Mercanti se ne vanno da ' + nm(G, s) + ': fino al giro ' + until + ' la rendita e il Mercato danno metà soldi.';
    }
    if (k === 'p') {
      s.riv = { k, pr: r + RV.prot, o };
      DM.cityNews(G, s, '🙏 I Sacerdoti protestano.');
      return '🙏 Proteste dei Sacerdoti a ' + nm(G, s) + '! Per ' + RV.prot + ' giri la rabbia sale di ' + RV.protAnger + ' nelle tue città vicine.';
    }
    if (k === 'n' && s.k === 'cap') {
      const S = DM.lawsOf(G, o), n = Object.keys(S.on).length;
      Object.keys(S.on).forEach(z => { delete S.on[z]; S.off[z] = r; });
      s.riv = { k, cp: r + RV.coup, o };
      const gov = DM.govCoup ? DM.govCoup(G, o) : '';   // 🏛️ js/governo.js
      if (DM.addNews) DM.addNews(G, '👑', 'Colpo di stato da ' + G.names[o] + '!', G.players.map((q, i) => i).filter(i => i !== o && !G.players[i].out));
      return '👑 COLPO DI STATO! I Nobili prendono il potere' + (n ? ' e tolgono tutte le leggi' : '') + '. Per ' + RV.coup + ' giri la Capitale non produce niente e non si fanno leggi.' + gov + ' Il regno resta tuo.';
    }
    return DM.startRevolt(G, s, k);
  }
  const canLeave = (G, s) => s.k !== 'cap' && !!DM.capitalOf(G, s.o);

  // ---- finisce ----
  // gli ammutinati tornano dal loro padrone (se c'è ancora), gli altri ribelli a casa
  const back = (G, u) => { u.g = 0; u.an = 0; delete u.reb; if (u.mut === undefined || !G.players[u.mut] || G.players[u.mut].out) return false; u.o = u.mut; delete u.mut; u.oc = 0; delete u.ocO; return true; };
  const sendHome = (G, s) => { const n = G.units.length; G.units = G.units.filter(u => u.reb !== s.id || back(G, u)); return n - G.units.length; };
  const over = (G, s) => { delete s.riv; delete s.ctR; s.rivNo = rn(G) + RV.rest; };
  // con la forza: non c'è più nessun ribelle
  function crushed(G, s) {
    const k = s.riv.k, c = cls(k), by = s.riv.by;
    over(G, s);
    if (by === undefined) DM.cityNews(G, s, '⚔️ La rivolta è finita con la forza.');
    if (by !== undefined) { DM.addNews(G, '⚔️', 'La rivolta dei coloni a ' + nm(G, s) + ' è finita: i ribelli sono stati battuti.', [s.o, by]); return; }
    drop(s, k, RV.force);
    G.sites.forEach(z => { if (z !== s && isCity(z) && z.o === s.o && !z.ab) drop(z, k, RV.others); });
    if (DM.addNews) DM.addNews(G, '⚔️', 'La rivolta di ' + nm(G, s) + ' è finita con la forza. ' + c.ico + ' ' + c.name + ' ancora più arrabbiati: ' + RV.force + ' qui, ' + RV.others + ' nelle altre città.', [s.o]);
  }
  // la città diventa indipendente
  function leave(G, s) {
    const by = s.riv && s.riv.by !== undefined && G.players[s.riv.by] && !G.players[s.riv.by].out ? s.riv.by : -1;   // 🧳 i coloni di by
    const o = by >= 0 ? by : rebels(G), old = s.o, TR = DM.TR, w = DM.W * TR, h = DM.H * TR, r = 2 * TR, a = Math.floor(s.x * TR), b = Math.floor(s.y * TR);
    for (let j = Math.max(0, b - r); j <= Math.min(h - 1, b + r); j++) for (let i = Math.max(0, a - r); i <= Math.min(w - 1, a + r); i++) {
      const k = j * w + i;
      if (G.terr[k] === old && (i + .5 - s.x * TR) ** 2 + (j + .5 - s.y * TR) ** 2 <= r * r) G.terr[k] = o;
    }
    DM.takeCity(G, s, o);
    const us = DM.rebUnits(G, s);
    us.forEach(u => { delete u.mut; });
    delete s.riv; delete s.ctR;
    if (by >= 0) {
      us.forEach(u => { u.o = by; u.g = 0; u.an = 0; u.oc = 0; delete u.ocO; delete u.reb; });
      if (s.colG) delete s.colG[by];
      if (DM.rsTidy) DM.rsTidy(G);
      DM.addNews(G, '🏴', 'La rivolta dei coloni ha vinto: ' + nm(G, s) + ' passa da ' + G.names[old] + ' a ' + G.names[by] + '.', G.players.map((z, i) => i).filter(i => i !== old && !G.players[i].out));
      return '🏴 ' + nm(G, s) + ' è passata a ' + G.names[by] + ': i suoi coloni l’hanno tenuta ' + RV.hold + ' giri.';
    }
    if (DM.addNews) DM.addNews(G, '🏴', nm(G, s) + ' non è più di ' + G.names[old] + ': ora è indipendente.', G.players.map((z, i) => i).filter(i => i !== old && !G.players[i].out));
    return '🏴 ' + nm(G, s) + ' è diventata indipendente: i ribelli l’hanno tenuta ' + RV.hold + ' giri. Puoi riprenderla come una città nemica.';
  }
  // città cambiata di padrone, abbandonata o distrutta: la rivolta non c'è più. Ribelli tutti battuti: finita con la forza
  DM.rivTidy = function (G) {
    const o = DM.rebOwner(G);
    if (!on(G)) return;
    G.sites.forEach(s => {
      if (!s.riv) return;
      if (s.o !== s.riv.o || s.ab) { delete s.riv; return; }
      if (DM.rivOn(s) && !DM.rebUnits(G, s).length) crushed(G, s);
    });
    if (o < 0) return;
    const ok = id => { const s = DM.siteById(G, id); return !!s && !s.ab && (s.o === o || DM.rivOn(s)); };
    if (G.units.some(u => u.reb && !ok(u.reb))) G.units = G.units.filter(u => !u.reb || ok(u.reb) || back(G, u));
  };
  const dead0 = DM.cleanupDead;
  DM.cleanupDead = function (G) {
    const d = dead0.apply(this, arguments);
    if (d && d.length && d.some(u => u.reb)) DM.rivTidy(G);
    return d;
  };

  // ---- i ribelli sparano (all'inizio del turno di o): al padrone della città o, se è indipendente, a chi li ha attaccati ----
  const gh0 = DM.gradeHit;
  DM.gradeHit = function (G, a, t) {
    if (on(G) && a && t && t.reb && !a.reb) { const q = G.players[t.o]; if (q) (q.foe = q.foe || {})[a.o] = rn(G); }
    return gh0 ? gh0.apply(this, arguments) : undefined;
  };
  function fire(G, s, o) {
    const us = DM.rebUnits(G, s).slice(0, 2 * DM.shotLimit(G.round));
    let dmg = 0;
    us.forEach(u => {
      const st = DM.stat(G, u);
      const t = G.units.filter(v => v.o === o && !v.carried && v.hp > 0 && Math.hypot(v.x - u.x, v.y - u.y) <= st[1] + 1e-9 && Math.hypot(v.x - u.x, v.y - u.y) >= (DM.TROOPS[u.t].minRange || 0) && !(DM.hiddenFrom && DM.hiddenFrom(G, v, u.o)))
        .sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y) || a.hp - b.hp)[0];
      if (!t) return;
      const d = DM.wallBetween && DM.wallBetween(G, u.o, u.x, u.y, t.x, t.y) ? Math.ceil(st[0] / 20) * 10 : st[0];   // dietro le mura: metà
      t.hp -= d; dmg += d;
    });
    if (!dmg) return '';
    const n = DM.cleanupDead(G).length;
    return '🔥 I ribelli di ' + nm(G, s) + ' ti sparano: ' + DM.fmtN(dmg) + ' danni' + (n ? ', ' + n + (n === 1 ? ' truppa persa' : ' truppe perse') : '') + '.';
  }

  // ---- all'inizio del turno di o ----
  DM.rivTurn = function (G, o) {
    if (!on(G)) return '';
    DM.rivTidy(G);
    const msgs = [], R = DM.rebOwner(G), q = G.players[R];
    const sieged = R >= 0 && (G.sieges || []).some(S => S.def === R && (S.att === o || (S.th || []).includes(o)));   // chi li assedia li attacca
    if (R >= 0 && (sieged || (q.foe && rn(G) - q.foe[o] < RV.foe))) G.sites.filter(s => isCity(s) && s.o === R && !s.ab).forEach(s => msgs.push(fire(G, s, o)));
    G.sites.filter(s => isCity(s) && s.o === o && !s.ab && DM.rivOn(s) && s.riv.by !== undefined).forEach(s => {   // 🧳 la rivolta dei coloni
      msgs.push(fire(G, s, o));
      if (!DM.rivOn(s) || !canLeave(G, s)) return;
      s.riv.h++;
      const left = RV.hold - s.riv.h;
      msgs.push(left <= 0 ? leave(G, s) : '🔥 A ' + nm(G, s) + ' ci sono ' + nReb(DM.rebUnits(G, s).length) + ' tra i coloni di ' + G.names[s.riv.by] + ': battili entro ' + left + (left === 1 ? ' giro' : ' giri') + ' o la città passa a lui.');
    });
    if (!bot(G, o)) G.sites.filter(s => isCity(s) && s.o === o && !s.ab && s.ct && !(s.riv && s.riv.by !== undefined)).forEach(s => {
      const A = DM.ctAnger(G, s);
      if (!A) return;
      if (DM.rivOn(s)) {
        msgs.push(fire(G, s, o));
        const v = s.riv;
        if (!A.red) {
          v.c++;
          if (v.c >= RV.calm) { const mu = DM.rebUnits(G, s).filter(u => u.mut !== undefined).length; sendHome(G, s); over(G, s); DM.cityNews(G, s, '🕊️ La rivolta è finita con le buone.'); msgs.push('🕊️ A ' + nm(G, s) + ' i ribelli tornano a casa: la rivolta è finita con le buone.' + (mu ? ' Tornano con te anche gli ammutinati: ' + mu + '.' : '')); }
          else msgs.push('🕊️ A ' + nm(G, s) + ' la gente si calma: se resta così, il prossimo giro i ribelli tornano a casa.');
          return;
        }
        v.c = 0; v.h++;
        if (!canLeave(G, s)) return;
        if (v.h >= RV.hold) msgs.push(leave(G, s));
        else msgs.push('🔥 A ' + nm(G, s) + ' ci sono ancora ' + nReb(DM.rebUnits(G, s).length) + ': ' + (RV.hold - v.h === 1 ? 'manca 1 giro' : 'mancano ' + (RV.hold - v.h) + ' giri') + ' e la città diventa indipendente.');
      } else if (s.riv && s.riv.st !== undefined) {   // lo sciopero
        const left = s.riv.st + RV.strike - rn(G);
        if (!A.red) { over(G, s); DM.cityNews(G, s, '🕊️ Lo sciopero è finito.'); msgs.push('🕊️ Lo sciopero a ' + nm(G, s) + ' è finito: si torna al lavoro.'); }
        else if (left <= 0) msgs.push(DM.startRevolt(G, s, 'l'));
        else msgs.push('✊ A ' + nm(G, s) + ' continua lo sciopero: tra ' + left + (left === 1 ? ' giro' : ' giri') + ' arrivano i ribelli.');
      } else if (s.riv && s.riv.mg !== undefined) {
        if (rn(G) > s.riv.mg) { over(G, s); DM.cityNews(G, s, '💰 I Mercanti sono tornati.'); msgs.push('💰 I Mercanti tornano a ' + nm(G, s) + '.'); }
      } else if (s.riv && s.riv.pr !== undefined) {
        if (!A.red || rn(G) >= s.riv.pr) { over(G, s); DM.cityNews(G, s, '🙏 Le proteste dei Sacerdoti sono finite.'); msgs.push('🙏 Le proteste dei Sacerdoti a ' + nm(G, s) + ' sono finite.'); }
      } else if (s.riv && s.riv.cp !== undefined) {
        if (rn(G) >= s.riv.cp) {
          over(G, s);
          G.sites.forEach(z => { if (isCity(z) && z.o === o && !z.ab && z.ct) z.ct.n = Math.max(z.ct.n, RV.coupJoy); });
          DM.cityNews(G, s, '👑 Il colpo di stato è finito.');
          msgs.push('👑 Il colpo di stato è finito: la Capitale riprende a lavorare, i Nobili sono contenti e puoi fare di nuovo le leggi.');
        }
      } else if (s.riv) {
        if (!A.red) { delete s.riv; DM.cityNews(G, s, '🕊️ I disordini sono finiti.'); msgs.push('🕊️ I disordini a ' + nm(G, s) + ' sono finiti.'); }
        else if (rn(G) >= s.riv.at) msgs.push(outbreak(G, s, rebel(G, s)));
        else s.riv.k = rebel(G, s);
      } else if (A.red && DM.riotSoon(G, s)) {
        const k = rebel(G, s), c = cls(k), T = DM.ctTargets(G, s)[k], why = T.why.filter(w => w[0] === '−')[0];
        s.riv = { k, o, at: rn(G) + 1 + Math.min(2, Math.floor(DM.rand() * 3)) };
        DM.cityNews(G, s, '⚠️ Disordini! I più arrabbiati: ' + c.ico + ' ' + c.name + '.');
        msgs.push('⚠️ Disordini a ' + nm(G, s) + '! I più arrabbiati: ' + c.ico + ' ' + c.name + (why ? ' (' + why.slice(1).replace(/^\d+ /, '') + ')' : '') + '. Porta la rabbia a ' + DM.CT.anger.red + ' o meno, o entro 3 giri ' + will(s, k) + '.');
      }
    });
    return msgs.filter(Boolean).map(m => ' ' + m).join('');
  };
  const end0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = end0.apply(this, arguments);
    if (on(G)) DM.tellOnly(G, G.p, DM.rivTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };

  // ---- con i ribelli in città (o durante il colpo di stato) non si produce niente: soldi, cibo dei campi, Officine ----
  // 🙏 le proteste: la rabbia in più nelle città vicine (la legge DM.ctAnger)
  DM.rivProtest = (G, s) => on(G) && G.sites.some(z => z !== s && z.o === s.o && z.riv && z.riv.pr !== undefined && z.riv.o === z.o && Math.hypot(z.x - s.x, z.y - s.y) <= RV.protCm) ? RV.protAnger : 0;
  const dead = s => DM.rivOn(s) || !!(s && s.riv && s.riv.cp !== undefined);
  const noWork = s => dead(s) || !!(s && s.riv && s.riv.st !== undefined);
  const gone = s => !!(s && s.riv && s.riv.mg !== undefined);
  const inc0 = DM.incomeMul;
  DM.incomeMul = function (G, s) { return on(G) && dead(s) ? 0 : inc0.apply(this, arguments) * (on(G) && gone(s) ? RV.goneMul : 1); };
  const yield0 = DM.fieldYield;
  DM.fieldYield = function (G, f) {
    const y = yield0.apply(this, arguments);
    if (!y || !on(G) || !G.sites.some(dead)) return y;
    return dead((f.c !== undefined && DM.siteById(G, f.c)) || DM.ctCityNear(G, f.o, f.x, f.y)) ? 0 : y;
  };
  const work0 = DM.workMul;
  DM.workMul = function (G, s) { return on(G) && noWork(s) ? 0 : work0.apply(this, arguments); };
  // le Miniere: ferme con lo sciopero, e poi con la rivolta dei Lavoratori della città più vicina
  const mine0 = DM.mineMul;
  DM.mineMul = function (G, m) {
    const c = on(G) && G.sites.some(z => z.riv && z.riv.k === 'l') ? DM.ctCityNear(G, m.o, m.x, m.y) : null;
    return c && c.riv && c.riv.k === 'l' && noWork(c) ? 0 : mine0.apply(this, arguments);
  };
  const sell0 = DM.sellFood;
  DM.sellFood = function (G, site) {
    const s = site && site.par ? DM.siteById(G, site.par) || site : site;
    if (!on(G) || !gone(s)) return sell0.apply(this, arguments);
    const p0 = DM.FOOD.sell; DM.FOOD.sell = p0 * RV.goneMul;
    try { return sell0.apply(this, arguments); } finally { DM.FOOD.sell = p0; }
  };
  const law0 = DM.lawToggle;
  DM.lawToggle = function (G) {
    const c = on(G) && G.sites.find(s => s.o === G.p && s.riv && s.riv.cp !== undefined);
    return c ? { err: '👑 C’è un colpo di stato: le leggi si rifanno dal giro ' + c.riv.cp + '.' } : law0.apply(this, arguments);
  };

  // ---- per lo schermo: cosa succede nella città, in una riga ----
  DM.rivText = function (G, s) {
    if (!on(G) || !s || s.ab) return '';
    if (DM.rivOn(s)) {
      const n = DM.rebUnits(G, s).length, v = s.riv, c = cls(v.k), left = Math.min(RV.hold, RV.hold - v.h);
      if (v.by !== undefined) return '🔥 <b>Rivolta</b> (🧳 coloni di ' + String(G.names[v.by]).replace(/</g, '&lt;') + '): ' + nReb(n) + ' in città, che non produce niente. ' + (canLeave(G, s) ? 'Passa a lui tra ' + left + (left === 1 ? ' giro.' : ' giri.') : 'Si aspetta che finisca.');
      return '🔥 <b>Rivolta</b> (' + c.ico + ' ' + c.name + '): ' + nReb(n) + ' in città, che non produce niente. ' + (v.c ? 'La gente si calma.' : canLeave(G, s) ? 'Indipendente tra ' + left + (left === 1 ? ' giro.' : ' giri.') : 'La Capitale resta tua.');
    }
    const v = s.riv || {}, r = rn(G), more = n => n + (n === 1 ? ' giro' : ' giri');
    if (v.st !== undefined) return '✊ <b>Sciopero</b> (⚒️ Lavoratori): Miniere e Officine ferme. Porta la rabbia a ' + DM.CT.anger.red + ' o meno, o tra ' + more(v.st + RV.strike - r) + ' arrivano i ribelli.';
    if (v.mg !== undefined) return '💸 <b>I Mercanti se ne sono andati</b>: la rendita e il Mercato danno metà soldi fino al giro ' + v.mg + '.';
    if (v.pr !== undefined) return '🙏 <b>Proteste</b> dei Sacerdoti: rabbia +' + RV.protAnger + ' nelle tue città vicine, ancora per ' + more(v.pr - r) + '.';
    if (v.cp !== undefined) return '👑 <b>Colpo di stato</b>: la Capitale non produce niente e non si fanno leggi ancora per ' + more(v.cp - r) + '. Il regno resta tuo.';
    if (s.riv) return '⚠️ <b>Disordini</b> (' + cls(s.riv.k).ico + ' ' + cls(s.riv.k).name + '): porta la rabbia a ' + DM.CT.anger.red + ' o meno, o ' + will(s, s.riv.k) + '.';
    const t = DM.riotTruce(G, s), A = t && DM.ctAnger(G, s);
    return A && A.red ? '🕊️ <b>Tregua</b>: ancora ' + t + (t === 1 ? ' giro' : ' giri') + ' senza disordini. Lascia un Presidio 🛡️ in città.' : '';
  };
  // il segno sulla mappa grande: ⚠️ ✊ 💸 👑 (solo per il padrone) e 🔥 (per tutti)
  const badge0 = DM.drawFoodBadges;
  DM.drawFoodBadges = function (cx, G, Z) {
    if (badge0) badge0.apply(this, arguments);
    if (!on(G)) return;
    const me = DM.viewer ? DM.viewer(G) : G.p, px = 1 / Z, sz = Math.max(1, 6 * px);
    cx.save(); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = 15 * px + 'px sans-serif';
    G.sites.forEach(s => {
      if (!s.riv || !(DM.rivOn(s) || s.o === me)) return;
      const x = s.x - sz * .95, y = s.y - sz * .8;
      cx.fillStyle = '#fff'; cx.strokeStyle = '#c0392b'; cx.lineWidth = 2 * px; cx.beginPath(); cx.arc(x, y, 11 * px, 0, 7); cx.fill(); cx.stroke();
      cx.fillStyle = '#000'; cx.fillText(DM.rivOn(s) ? '🔥' : s.riv.st !== undefined ? '✊' : s.riv.pr !== undefined ? '🙏' : s.riv.mg !== undefined ? '💸' : s.riv.cp !== undefined ? '👑' : '⚠️', x, y + px);
    });
    cx.restore();
  };
})(globalThis.DM = globalThis.DM || {});
