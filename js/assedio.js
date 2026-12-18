// Damamondo – 🧪 👑 Regni: l'Assedio dentro Regni (passo 2, prima parte: la zona, mosse e spari nello zoom).
// - Parte da solo: quando una truppa di terra finisce la mossa entro DM.RS.zone cm dal bordo di una città nemica con un anello
//   di mura chiuso. Le truppe di chi attacca che stanno nella zona entrano nell'assedio (gli eserciti si sciolgono: dentro ogni
//   truppa va per conto suo) e si mettono sulla linea d'assedio, a DM.RS.field cm dal bordo della città, dal lato da cui arrivano.
//   Così lo zoom ha le misure della modalità Assedio: 1 cm della mappa = 20 cm da vicino, e le truppe si muovono e sparano con
//   le loro misure della Battaglia, ma in cm da vicino.
// - Non blocca la partita: nel tuo turno «⚔️ Entra nell'assedio» costa 1 mossa della mappa grande, e dentro hai DM.RS.mv mosse e
//   DM.RS.sh spari (ogni truppa si muove una volta e spara una volta). Chi difende, entrando, porta dentro le sue truppe della zona.
// - Le truppe dell'assedio sulla mappa grande non si muovono e non sparano: si vedono come un unico grande esercito.
// Sta in G.sieges ([{ id, c: città, att, def, r0, e: {o: giro in cui è entrato}, mv: {o: mosse rimaste}, sh: {o: spari rimasti} }])
// e nelle truppe (u.sg = l'assedio, u.zm / u.zs = il giro in cui si è mossa / ha sparato nello zoom).
(function (DM) {
  'use strict';
  DM.RS = { zone: 3, field: .2, mv: 20, sh: 20, K: 20 };
  const T = () => DM.TROOPS;
  const isCity = s => s && (s.k === 'cap' || s.k === 'citta');
  const nm = (G, s) => s.name || (G.story && G.story.nm && G.story.nm[s.id]) || (s.k === 'cap' ? 'Capitale di ' + G.names[s.o] : 'Città di ' + G.names[s.o]);
  DM.rsName = nm;
  const R = (G, s) => DM.cityR ? DM.cityR(s, G) : .5;
  DM.rsEdge = (G, s, x, y) => Math.hypot(x - s.x, y - s.y) - R(G, s);   // quanto si è lontani dal bordo della città (dentro: meno di 0)
  DM.rsById = (G, id) => (G.sieges || []).find(S => S.id === id) || null;
  DM.rsCity = (G, S) => DM.siteById(G, S.c);
  DM.rsOfCity = (G, s) => (G.sieges || []).find(S => S.c === s.id) || null;
  DM.rsOfUnit = (G, u) => u && u.sg ? DM.rsById(G, u.sg) : null;
  DM.rsUnits = (G, S, o) => G.units.filter(u => u.sg === S.id && !u.carried && (o === undefined || u.o === o));
  const foe = (G, o, s) => s.o >= 0 && s.o !== o && !(DM.allied && DM.allied(G, o, s.o)) && !(DM.atPeace && DM.atPeace(G, o, s.o));
  const land = u => T()[u.t] && T()[u.t].kind === 'land';
  const walled = (G, s) => !!(DM.cityWalled && DM.cityWalled(G, s));

  // ---- entrare nell'assedio: l'esercito si scioglie e la truppa va sulla linea d'assedio (se era più lontana) ----
  function leaveArmy(G, u) {
    if (!u.g) return;
    const g = u.g; u.g = 0; u.an = 0;
    const rest = G.units.filter(v => v.g === g);
    if (rest.length < 2) rest.forEach(v => { v.g = 0; v.an = 0; });
  }
  const crowded = (G, u, x, y) => G.units.some(v => v !== u && !v.carried && v.sg && Math.hypot(v.x - x, v.y - y) < (DM.ZOOM_PAWN || .022) * 2);
  function place(G, S, u) {
    const s = DM.rsCity(G, S), d = DM.rsEdge(G, s, u.x, u.y);
    const a0 = Math.atan2(u.y - s.y, u.x - s.x), r0 = R(G, s) + Math.min(Math.max(d, 0), DM.RS.field);
    const ok = (x, y) => DM.canStand(G, u.t, x, y, u.o) && !crowded(G, u, x, y);
    if (d <= DM.RS.field && !crowded(G, u, u.x, u.y)) return;
    for (let k = 0; k < 80; k++) {   // un passo alla volta: più in là sulla stessa linea, poi a destra e a sinistra
      const ring = Math.floor(k / 16), side = k % 16, a = a0 + (side % 2 ? 1 : -1) * Math.ceil(side / 2) * .05, r = r0 + ring * .05;
      const x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r;
      if (ok(x, y)) { u.px = u.x; u.py = u.y; u.x = x; u.y = y; return; }
    }
  }
  function join(G, S, u) {
    leaveArmy(G, u);
    u.sg = S.id;
    place(G, S, u);
  }
  const fresh = (G, S, o) => G.units.filter(u => u.o === o && !u.sg && !u.carried && land(u) && DM.rsEdge(G, DM.rsCity(G, S), u.x, u.y) <= DM.RS.zone);

  // ---- parte da solo: dopo una mossa di chi gioca (o: il giocatore) ----
  DM.rsCheck = function (G, o) {
    if (!G.regni) return '';
    G.sieges = G.sieges || [];
    let msg = '';
    G.units.filter(u => u.o === o && !u.sg && !u.carried && land(u)).forEach(u => {
      if (u.sg) return;
      const s = G.sites.find(z => isCity(z) && foe(G, o, z) && walled(G, z) && DM.rsEdge(G, z, u.x, u.y) <= DM.RS.zone);
      if (!s) return;
      let S = DM.rsOfCity(G, s);
      if (S && S.att !== o) return;   // (i terzi giocatori arriveranno più avanti)
      if (!S) {
        S = { id: (G.sgid = (G.sgid || 0) + 1), c: s.id, att: o, def: s.o, r0: G.round, e: {}, mv: {}, sh: {} };
        G.sieges.push(S);
        const t = G.names[o] + ' ti assedia: ' + nm(G, s) + '!';
        msg += ' ⚔️ Comincia l’assedio! Città assediata: ' + nm(G, s) + '. Le tue truppe vicine vanno sulla linea d’assedio: apri lo zoom (🔍) per combattere.';
        if (DM.addNews) { DM.addNews(G, '⚔️', t + ' Apri lo zoom (🔍) sulla città per difenderla.', [s.o]); }
      }
      fresh(G, S, o).forEach(v => join(G, S, v));
    });
    return msg;
  };

  // ---- entrare (1 mossa della mappa grande), muoversi e sparare nello zoom ----
  DM.rsSide = (G, S, o) => o === S.att || o === S.def;
  DM.rsInside = (G, S, o) => !!S && S.e[o] === G.round && DM.rsSide(G, S, o);
  DM.rsEnterError = function (G, S) {
    if (!S || !DM.rsSide(G, S, G.p)) return 'Non è un tuo assedio.';
    if (DM.rsInside(G, S, G.p)) return '';
    if (G.moved >= DM.moveLimit(G.round)) return 'Mosse della mappa grande finite: entrare nell’assedio costa 1 mossa (al massimo ' + DM.moveLimit(G.round) + ' in questo turno).';
    if (G.p === S.att && !DM.rsUnits(G, S, G.p).length) return 'Non hai truppe in questo assedio.';
    if (G.p === S.def && !DM.rsUnits(G, S, G.p).length && !fresh(G, S, G.p).length) return 'Non hai truppe nella zona dell’assedio.';
    return '';
  };
  DM.rsEnter = function (G, S) {
    const e = DM.rsEnterError(G, S);
    if (e) return { err: e };
    if (DM.rsInside(G, S, G.p)) return { msg: '' };
    G.moved++;
    S.e[G.p] = G.round; S.mv[G.p] = DM.RS.mv; S.sh[G.p] = DM.RS.sh;
    const n0 = fresh(G, S, G.p);
    n0.forEach(v => join(G, S, v));
    return { msg: '⚔️ Sei nell’assedio (' + nm(G, DM.rsCity(G, S)) + '): ' + DM.RS.mv + ' mosse e ' + DM.RS.sh + ' spari in questo turno.' + (n0.length ? ' ' + n0.length + (n0.length === 1 ? ' truppa entra' : ' truppe entrano') + ' nell’assedio.' : '') };
  };
  // quanto va lontano una truppa con una mossa, e fin dove spara (in cm della mappa)
  DM.rsReach = (G, u) => (DM.speedAt ? DM.speedAt(G, u, u.x, u.y) : DM.baseSpeed(G, u.t, u.x, u.y, u.o)) / DM.RS.K;
  DM.rsRange = (G, u) => DM.stat(G, u)[1] / DM.RS.K;
  const common = (G, u) => {
    const S = DM.rsOfUnit(G, u);
    if (!u || u.o !== G.p || !S) return { err: 'Tocca una tua truppa dell’assedio.' };
    if (!DM.rsInside(G, S, G.p)) return { err: 'Prima entra nell’assedio (⚔️ Entra, 1 mossa).' };
    return { S };
  };
  DM.rsMove = function (G, u, x, y) {
    const c = common(G, u);
    if (c.err) return c;
    const S = c.S, s = DM.rsCity(G, S);
    if (u.zm === G.round) return { err: 'Questa truppa si è già mossa in questo turno.' };
    if (S.mv[G.p] <= 0) return { err: 'Mosse finite in questo assedio (' + DM.RS.mv + ' a turno).' };
    const d = Math.hypot(x - u.x, y - u.y), r = DM.rsReach(G, u);
    if (d < .005) return { err: '' };
    if (d > r + 1e-9) return { err: 'Troppo lontano: questa truppa arriva fino al cerchio bianco.' };
    if (DM.rsEdge(G, s, x, y) > DM.RS.zone) return { err: 'Fuori dalla zona dell’assedio.' };
    if (!DM.canStand(G, u.t, x, y, u.o)) return { err: 'Lì questa truppa non può stare.' };
    if (crowded(G, u, x, y)) return { err: 'C’è già un’altra truppa lì.' };
    const w = DM.wallBetween && DM.wallBetween(G, u.o, u.x, u.y, x, y);
    if (w) return { err: w.gate ? 'La porta è chiusa: prima abbattila.' : 'Ci sono le mura in mezzo: prima abbattile.' };
    u.px = u.x; u.py = u.y; u.x = x; u.y = y; u.zm = G.round; S.mv[G.p]--;
    return { msg: '🦶 ' + DM.trName(u.t, u.o) + ' si muove. Mosse rimaste: ' + S.mv[G.p] + '.' };
  };
  // il bersaglio: { u } una truppa nemica, { w } un pezzo di mura nemico
  DM.rsShoot = function (G, u, tg) {
    const c = common(G, u);
    if (c.err) return c;
    const S = c.S, t = T()[u.t];
    if (u.zs === G.round) return { err: 'Questa truppa ha già sparato in questo turno.' };
    if (S.sh[G.p] <= 0) return { err: 'Spari finiti in questo assedio (' + DM.RS.sh + ' a turno).' };
    if (!t.dmg) return { err: DM.trName(u.t, u.o) + ' non combatte.' };
    const o = tg.u ? tg.u.o : tg.w.o;
    if (o === G.p || (DM.allied && DM.allied(G, G.p, o))) return { err: 'Non si spara ai tuoi o agli alleati.' };
    const tx = tg.u ? tg.u.x : (tg.w.x1 + tg.w.x2) / 2, ty = tg.u ? tg.u.y : (tg.w.y1 + tg.w.y2) / 2;
    const d = tg.u ? Math.hypot(tx - u.x, ty - u.y) : DM.segD(u.x, u.y, tg.w), st = DM.stat(G, u), rg = st[1] / DM.RS.K;
    if (d > rg + 1e-9) return { err: 'Fuori portata: questa truppa spara fino al cerchio rosso.' };
    if (t.minRange && d < t.minRange / DM.RS.K) return { err: DM.trName(u.t, u.o) + ': troppo vicino per tirare.' };
    const behind = tg.u && !t.siege && t.kind !== 'air' && DM.wallBetween && !!DM.wallBetween(G, u.o, u.x, u.y, tx, ty);
    if (behind && t.melee) return { err: 'Dietro le mura il corpo a corpo non arriva: prima abbattete il muro.' };
    if (tg.u && t.siegeOnly) return { err: DM.trName(u.t, u.o) + ': colpisce solo mura ed edifici.' };
    if (tg.u && !DM.canHit(u, tg.u)) return { err: 'Questa truppa non può colpire quel bersaglio.' };
    let dmg = st[0];
    const war = DM.breakPeace ? DM.breakPeace(G, G.p, o) : '';
    if (DM.firedBy) DM.firedBy(G, [u]);
    u.zs = G.round; S.sh[G.p]--;
    let msg;
    if (tg.u) {
      const v = tg.u, ta = T()[v.t];
      if (t.vsVeh && ta.veh) dmg *= t.vsVeh;
      if (t.vsAir && ta.kind === 'air') dmg *= t.vsAir;
      if (ta.shield && t.arrow) dmg = Math.round(dmg * ta.shield);
      if (ta.armor && !t.bolt && !(t.siege && !t.siegeOnly)) dmg = Math.round(dmg * ta.armor);
      if (behind) dmg = Math.ceil(dmg / 20) * 10;
      v.hp -= dmg;
      msg = '🎯 ' + DM.trName(u.t, u.o) + ' colpisce ' + DM.trName(v.t, v.o) + ': ' + DM.fmtN(dmg) + ' danni' + (behind ? ' (dietro le mura: metà)' : '') + '.';
      const dead = DM.cleanupDead(G);
      msg += dead.length ? ' Distrutto!' : ' Vita rimasta ' + DM.fmtN(v.hp) + '.';
    } else {
      const w = tg.w;
      dmg = Math.round(dmg * (t.siege || 1));
      w.hp -= dmg;
      msg = '🎯 ' + DM.trName(u.t, u.o) + ' colpisce ' + (w.gate ? 'la porta' : 'le mura') + ': ' + DM.fmtN(dmg) + ' danni.' + (w.hp <= 0 ? DM.breakWall(G, w) : ' Vita rimasta ' + DM.fmtN(w.hp) + '.');
    }
    return { msg: msg + ' Spari rimasti: ' + S.sh[G.p] + '.' + war };
  };

  // ---- sulla mappa grande le truppe dell'assedio stanno ferme (si muovono solo nello zoom) ----
  const move0 = DM.moveUnit;
  DM.moveUnit = function (G, u, tx, ty) {
    if (G.regni && u && DM.armyOf(G, u).some(v => v.sg)) return '⚔️ È nell’assedio: si muove solo nello zoom (🔍), sulla città assediata.';
    const x0 = u && u.x, y0 = u && u.y, r = move0.apply(this, arguments);
    if (G.regni && u && G.units.includes(u) && (u.x !== x0 || u.y !== y0)) return r + DM.rsCheck(G, u.o);
    return r;
  };
  const shootErr0 = DM.shootError;
  DM.shootError = function (G, u) {
    if (G.regni && u && DM.armyOf(G, u).some(v => v.sg)) return '⚔️ È nell’assedio: spara solo nello zoom (🔍).';
    return shootErr0.apply(this, arguments);
  };
  // la mossa che ha fatto cominciare l'assedio non si annulla (le truppe sono già sulla linea d'assedio)
  const undo0 = DM.undoMove;
  if (undo0) DM.undoMove = function (G, u) {
    if (G.regni && u && u.sg) return '⚔️ L’assedio è cominciato: questa mossa non si annulla.';
    return undo0.apply(this, arguments);
  };
  // ---- a fine turno: un assedio senza più chi attacca, o con la città cambiata, finisce ----
  DM.rsTidy = function (G) {
    if (!G.sieges || !G.sieges.length) return;
    G.sieges = G.sieges.filter(S => {
      const s = DM.rsCity(G, S), ok = s && s.o === S.def && DM.rsUnits(G, S, S.att).length > 0;
      if (!ok) {
        G.units.forEach(u => { if (u.sg === S.id) delete u.sg; });
        if (s && DM.addNews) DM.addNews(G, '🏳️', 'L’assedio è finito: ' + nm(G, s) + '.', [S.att, S.def]);
      }
      return ok;
    });
  };
  const end0 = DM.endTurn;
  DM.endTurn = function (G) { if (G.regni) DM.rsTidy(G); return end0.apply(this, arguments); };
})(globalThis.DM = globalThis.DM || {});
