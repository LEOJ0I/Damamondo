// Damamondo – 🧪 👑 Regni: 🔥 la rivolta (passo 1, deciso il 22 dicembre).
// - ⚠️ Disordini: quando la rabbia di una città (DM.ctAnger) supera 70. Dopo 1, 2 o 3 giri (a caso) scoppia la rivolta;
//   se prima la rabbia torna a 70 o meno, non succede niente. 🕊️ Tregua: mai nei 4 giri dopo la conquista della città.
// - 🔥 La rivolta: nella città compaiono i ribelli (1 Soldato ogni 500 abitanti). Finché ci sono, la città non produce niente.
//   Se resistono 3 giri la città diventa indipendente (la Capitale mai, e nemmeno l'ultima città di chi è senza Capitale).
//   Con la forza (tutti i ribelli battuti) finisce subito, ma la classe si arrabbia ancora di più, un po' anche nelle altre
//   città; con le buone (rabbia fuori dal rosso) i ribelli tornano a casa dopo 2 giri. Poi 6 giri di calma.
// - 🛡️ Il Presidio: ogni truppa di terra che combatte, dentro la città, toglie 5 di rabbia (al massimo 20).
// - Nelle città dei bot per ora non succede (non le sanno calmare).
// I ribelli sono uno «stato» in più in fondo a G.players ({ reb: 1, out: true }): non ha turni, non vince e non conta in G.np.
// Nella città: s.riv = { k: classe, at: giro in cui scoppia } e poi { k, r0, h: giri di resistenza, c: giri di calma, o: padrone };
// s.rivNo = fino a che giro non può ricominciare. Nelle truppe: u.reb = la città. Nessun DOM qui.
(function (DM) {
  'use strict';
  const RV = DM.RIV = { people: 500, max: 20, hold: 3, calm: 2, truce: 4, rest: 6, force: -15, others: -5, foe: 6, color: '#33333d' };
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta') && !s.par;
  const bot = (G, o) => !!(DM.isBot && DM.isBot(G, o));
  const nm = (G, s) => s.name || (G.story && G.story.nm && G.story.nm[s.id]) || DM.nameOf(s.k);
  const rn = G => G.round || 1;
  const cls = k => DM.CLASSES.find(c => c.k === k) || DM.CLASSES[0];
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
  const worst = s => DM.CLASSES.reduce((b, c) => s.ct[c.k] < s.ct[b] ? c.k : b, 'c');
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
  DM.startRevolt = function (G, s, k) {
    const o = rebels(G), n = Math.max(1, Math.min(RV.max, Math.round((s.pop || 0) / RV.people))), p = spot(G, s), us = [];
    for (let i = 0; i < n; i++) { const u = DM.addUnit(G, 'S', o, p[0], p[1]); u.reb = s.id; us.push(u); }
    if (n > 1) {
      const g = ++G.gid, an = 1 + G.units.reduce((m, u) => u.o === o ? Math.max(m, u.an || 0) : m, 0);
      us.forEach(u => { u.g = g; u.an = an; });
    }
    s.riv = { k, r0: rn(G), h: 0, c: 0, o: s.o };
    const c = cls(k);
    if (DM.addNews) DM.addNews(G, '🔥', 'Rivolta a ' + nm(G, s) + ' (' + G.names[s.o] + ')!', G.players.map((q, i) => i).filter(i => i !== s.o && !G.players[i].out));
    return '🔥 RIVOLTA a ' + nm(G, s) + '! ' + c.ico + ' ' + c.name + ' contro di te: ' + nReb(n) + ' in città, che ora non produce niente. ' +
      (canLeave(G, s) ? 'Hai ' + RV.hold + ' giri: poi la città diventa indipendente. ' : '') + 'Batti i ribelli o calma la città.';
  };
  const canLeave = (G, s) => s.k !== 'cap' && !!DM.capitalOf(G, s.o);

  // ---- finisce ----
  const sendHome = (G, s) => { G.units = G.units.filter(u => u.reb !== s.id); };
  const over = (G, s) => { delete s.riv; delete s.ctR; s.rivNo = rn(G) + RV.rest; };
  // con la forza: non c'è più nessun ribelle
  function crushed(G, s) {
    const k = s.riv.k, c = cls(k);
    over(G, s);
    drop(s, k, RV.force);
    G.sites.forEach(z => { if (z !== s && isCity(z) && z.o === s.o && !z.ab) drop(z, k, RV.others); });
    if (DM.addNews) DM.addNews(G, '⚔️', 'La rivolta di ' + nm(G, s) + ' è finita con la forza. ' + c.ico + ' ' + c.name + ' ancora più arrabbiati: ' + RV.force + ' qui, ' + RV.others + ' nelle altre città.', [s.o]);
  }
  // la città diventa indipendente
  function leave(G, s) {
    const o = rebels(G), old = s.o, TR = DM.TR, w = DM.W * TR, h = DM.H * TR, r = 2 * TR, a = Math.floor(s.x * TR), b = Math.floor(s.y * TR);
    for (let j = Math.max(0, b - r); j <= Math.min(h - 1, b + r); j++) for (let i = Math.max(0, a - r); i <= Math.min(w - 1, a + r); i++) {
      const k = j * w + i;
      if (G.terr[k] === old && (i + .5 - s.x * TR) ** 2 + (j + .5 - s.y * TR) ** 2 <= r * r) G.terr[k] = o;
    }
    DM.takeCity(G, s, o);
    delete s.riv; delete s.ctR;
    if (DM.addNews) DM.addNews(G, '🏴', nm(G, s) + ' non è più di ' + G.names[old] + ': ora è indipendente.', G.players.map((z, i) => i).filter(i => i !== old && !G.players[i].out));
    return '🏴 ' + nm(G, s) + ' è diventata indipendente: i ribelli l’hanno tenuta ' + RV.hold + ' giri. Puoi riprenderla come una città nemica.';
  }
  // città cambiata di padrone, abbandonata o distrutta: la rivolta non c'è più. Ribelli tutti battuti: finita con la forza
  DM.rivTidy = function (G) {
    const o = DM.rebOwner(G);
    if (!on(G) || o < 0) return;
    G.sites.forEach(s => {
      if (!DM.rivOn(s)) return;
      if (s.o !== s.riv.o || s.ab) { delete s.riv; return; }
      if (!DM.rebUnits(G, s).length) crushed(G, s);
    });
    const ok = id => { const s = DM.siteById(G, id); return !!s && !s.ab && (s.o === o || DM.rivOn(s)); };
    if (G.units.some(u => u.reb && !ok(u.reb))) G.units = G.units.filter(u => !u.reb || ok(u.reb));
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
      const t = G.units.filter(v => v.o === o && !v.carried && v.hp > 0 && Math.hypot(v.x - u.x, v.y - u.y) <= st[1] + 1e-9 && !(DM.hiddenFrom && DM.hiddenFrom(G, v, u.o)))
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
    if (!bot(G, o)) G.sites.filter(s => isCity(s) && s.o === o && !s.ab && s.ct).forEach(s => {
      const A = DM.ctAnger(G, s);
      if (!A) return;
      if (DM.rivOn(s)) {
        msgs.push(fire(G, s, o));
        const v = s.riv;
        if (!A.red) {
          v.c++;
          if (v.c >= RV.calm) { sendHome(G, s); over(G, s); msgs.push('🕊️ A ' + nm(G, s) + ' i ribelli tornano a casa: la rivolta è finita con le buone.'); }
          else msgs.push('🕊️ A ' + nm(G, s) + ' la gente si calma: se resta così, il prossimo giro i ribelli tornano a casa.');
          return;
        }
        v.c = 0; v.h++;
        if (!canLeave(G, s)) return;
        if (v.h >= RV.hold) msgs.push(leave(G, s));
        else msgs.push('🔥 A ' + nm(G, s) + ' ci sono ancora ' + nReb(DM.rebUnits(G, s).length) + ': ' + (RV.hold - v.h === 1 ? 'manca 1 giro' : 'mancano ' + (RV.hold - v.h) + ' giri') + ' e la città diventa indipendente.');
      } else if (s.riv) {
        if (!A.red) { delete s.riv; msgs.push('🕊️ I disordini a ' + nm(G, s) + ' sono finiti.'); }
        else if (rn(G) >= s.riv.at) msgs.push(DM.startRevolt(G, s, worst(s)));
      } else if (A.red && DM.riotSoon(G, s)) {
        const k = worst(s), c = cls(k), T = DM.ctTargets(G, s)[k], why = T.why.filter(w => w[0] === '−')[0];
        s.riv = { k, at: rn(G) + 1 + Math.min(2, Math.floor(DM.rand() * 3)) };
        msgs.push('⚠️ Disordini a ' + nm(G, s) + '! I più arrabbiati: ' + c.ico + ' ' + c.name + (why ? ' (' + why.slice(1).replace(/^\d+ /, '') + ')' : '') + '. Porta la rabbia a ' + DM.CT.anger.red + ' o meno, o entro 3 giri scoppia la rivolta.');
      }
    });
    return msgs.filter(Boolean).map(m => ' ' + m).join('');
  };
  const end0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = end0.apply(this, arguments);
    return on(G) && typeof r === 'string' ? r + DM.rivTurn(G, G.p) : r;
  };

  // ---- con i ribelli in città non si produce niente: soldi, cibo dei campi, Officine ----
  const inc0 = DM.incomeMul;
  DM.incomeMul = function (G, s) { return on(G) && DM.rivOn(s) ? 0 : inc0.apply(this, arguments); };
  const yield0 = DM.fieldYield;
  DM.fieldYield = function (G, f) {
    const y = yield0.apply(this, arguments);
    if (!y || !on(G) || !G.sites.some(DM.rivOn)) return y;
    return DM.rivOn((f.c !== undefined && DM.siteById(G, f.c)) || DM.ctCityNear(G, f.o, f.x, f.y)) ? 0 : y;
  };
  const work0 = DM.workMul;
  DM.workMul = function (G, s) { return on(G) && DM.rivOn(s) ? 0 : work0.apply(this, arguments); };

  // ---- per lo schermo: cosa succede nella città, in una riga ----
  DM.rivText = function (G, s) {
    if (!on(G) || !s || s.ab) return '';
    if (DM.rivOn(s)) {
      const n = DM.rebUnits(G, s).length, v = s.riv, c = cls(v.k), left = RV.hold - v.h;
      return '🔥 <b>Rivolta</b> (' + c.ico + ' ' + c.name + '): ' + nReb(n) + ' in città, che non produce niente. ' + (v.c ? 'La gente si calma.' : canLeave(G, s) ? 'Indipendente tra ' + left + (left === 1 ? ' giro.' : ' giri.') : 'La Capitale resta tua.');
    }
    if (s.riv) return '⚠️ <b>Disordini</b> (' + cls(s.riv.k).ico + ' ' + cls(s.riv.k).name + '): porta la rabbia a ' + DM.CT.anger.red + ' o meno, o scoppia la rivolta.';
    const t = DM.riotTruce(G, s), A = t && DM.ctAnger(G, s);
    return A && A.red ? '🕊️ <b>Tregua</b>: ancora ' + t + (t === 1 ? ' giro' : ' giri') + ' senza disordini. Lascia un Presidio 🛡️ in città.' : '';
  };
  // il segno sulla mappa grande: ⚠️ (solo per il padrone) e 🔥 (per tutti)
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
      cx.fillStyle = '#000'; cx.fillText(DM.rivOn(s) ? '🔥' : '⚠️', x, y + px);
    });
    cx.restore();
  };
})(globalThis.DM = globalThis.DM || {});
