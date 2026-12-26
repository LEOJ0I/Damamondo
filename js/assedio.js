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
  DM.RS = { zone: 3, field: .2, mv: 20, sh: 20, K: 20, hallR: .03, climb: .06 };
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

  // ---- parte da solo: dopo una mossa di chi gioca (o: il giocatore). moved: lo fanno cominciare solo le truppe che si sono
  // mosse in questo turno: chi sta fermo a casa sua, in una città vicina a quella nemica, non assedia nessuno ----
  DM.rsCheck = function (G, o, moved) {
    if (!G.regni) return '';
    G.sieges = G.sieges || [];
    let msg = '';
    G.units.filter(u => u.o === o && !u.sg && !u.carried && land(u)).forEach(u => {
      if (u.sg) return;
      if (u.rsNo !== undefined) {   // ritirata: finché non esce dalla zona non rientra da sola
        const z = DM.siteById(G, u.rsNo);
        if (z && DM.rsEdge(G, z, u.x, u.y) <= DM.RS.zone) return;
        delete u.rsNo;
      }
      const old = (G.sieges || []).find(S => { const z = DM.rsCity(G, S); return z && DM.rsEdge(G, z, u.x, u.y) <= DM.RS.zone; });
      if (old) {   // un assedio che c'è già: rinforzi di chi attacca o dei terzi (chi difende entra con ⚔️ Entra)
        if (old.att === o || (old.th || []).includes(o) || (old.def === o && DM.rsInside(G, old, o))) join(G, old, u);
        return;
      }
      if (moved && !u.m) return;
      const s = G.sites.find(z => isCity(z) && !z.ab && foe(G, o, z) && walled(G, z) && DM.rsEdge(G, z, u.x, u.y) <= DM.RS.zone);
      if (!s) return;
      let S = DM.rsOfCity(G, s);
      if (S) return;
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
  DM.rsSide = (G, S, o) => o === S.att || o === S.def || (S.th || []).includes(o);
  DM.rsInside = (G, S, o) => !!S && S.e[o] === G.round && DM.rsSide(G, S, o);
  DM.rsEnterError = function (G, S) {
    if (!S || !DM.rsSide(G, S, G.p)) return 'Non è un tuo assedio.';
    if (DM.rsInside(G, S, G.p)) return '';
    if (G.moved >= DM.moveLimit(G.round)) return 'Mosse della mappa grande finite: entrare nell’assedio costa 1 mossa (al massimo ' + DM.moveLimit(G.round) + ' in questo turno).';
    if (G.p !== S.def && !DM.rsUnits(G, S, G.p).length) return 'Non hai truppe in questo assedio.';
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
  DM.rsRange = (G, u) => DM.stat(G, u)[1] / DM.RS.K * (u.tw ? 2 : 1);   // 🗼 sulla torre: il doppio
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
    // le mura fermano tutti: le tue si passano solo dalle Porte; chi scende dalla torre passa il suo pezzo
    const Gw = u.tw ? Object.assign({}, G, { walls: (G.walls || []).filter(z => z.id !== u.tw) }) : G;
    const w = DM.wallBlocker(Gw, u.o, u.x, u.y, x, y);
    if (w) {
      const mine = w.o === u.o || (DM.allied && DM.allied(G, u.o, w.o));
      return { err: mine ? 'Le tue mura: si passa solo dalle Porte (🚪).' : w.gate ? 'La porta è chiusa: prima abbattila.' : 'Ci sono le mura in mezzo: prima abbattile.' };
    }
    const down = !!u.tw;
    delete u.tw;
    u.px = u.x; u.py = u.y; u.x = x; u.y = y; u.zm = G.round; S.mv[G.p]--;
    return { msg: '🦶 ' + DM.trName(u.t, u.o) + (down ? ' scende dalla torre.' : ' si muove.') + ' Mosse rimaste: ' + S.mv[G.p] + '.' };
  };
  // 🗼 salire su una tua torre (una truppa per torre; chi tira da lontano, anche le macchine da guerra): costa una mossa
  DM.rsTowerNear = (G, u) => (G.walls || []).filter(w => w.tower && (w.o === u.o || (DM.allied && DM.allied(G, u.o, w.o))) && DM.segD(u.x, u.y, w) <= DM.RS.climb && !G.units.some(v => v !== u && v.tw === w.id))
    .sort((a, b) => DM.segD(u.x, u.y, a) - DM.segD(u.x, u.y, b))[0] || null;
  DM.rsClimbError = function (G, u) {
    const c = common(G, u);
    if (c.err) return c.err;
    const t = T()[u.t];
    if (u.tw) return 'È già sulla torre.';
    if (!t.dmg || t.melee || t.siegeOnly || t.kind !== 'land') return DM.trName(u.t, u.o) + ' non sale sulle torri (ci salgono quelli che tirano da lontano).';
    if (u.zm === G.round) return 'Questa truppa si è già mossa in questo turno.';
    if (c.S.mv[G.p] <= 0) return 'Mosse finite in questo assedio.';
    if (!DM.rsTowerNear(G, u)) return 'Nessuna tua torre libera qui vicino.';
    return '';
  };
  DM.rsClimb = function (G, u) {
    const e = DM.rsClimbError(G, u);
    if (e) return { err: e };
    const w = DM.rsTowerNear(G, u), S = DM.rsOfUnit(G, u);
    u.px = u.x; u.py = u.y; u.x = w.x; u.y = w.y; u.tw = w.id; u.zm = G.round; S.mv[G.p]--;
    return { msg: '🗼 ' + DM.trName(u.t, u.o) + ' sale sulla torre: tira il doppio più lontano. Mosse rimaste: ' + S.mv[G.p] + '.' };
  };
  // il bersaglio: { u } una truppa nemica, { w } un pezzo di mura nemico
  DM.rsShoot = function (G, u, tg) {
    const c = common(G, u);
    if (c.err) return c;
    const S = c.S, t = T()[u.t];
    if (u.zs === G.round) return { err: 'Questa truppa ha già sparato in questo turno.' };
    if (S.sh[G.p] <= 0) return { err: 'Spari finiti in questo assedio (' + DM.RS.sh + ' a turno).' };
    if (!t.dmg) return { err: DM.trName(u.t, u.o) + ' non combatte.' };
    const tgo = tg.u || tg.w || tg.f || tg.s;
    if (!tgo || (tg.s && tg.s.ab)) return { err: 'Lì non c’è niente da colpire.' };
    const o = tg.f && tg.f.c !== undefined && DM.siteById(G, tg.f.c) ? DM.siteById(G, tg.f.c).o : tgo.o;
    if (o === G.p || (DM.allied && DM.allied(G, G.p, o))) return { err: 'Non si spara ai tuoi o agli alleati.' };
    const hl = tg.s ? DM.hallOf(tg.s) : null;
    const tx = tg.w ? (tg.w.x1 + tg.w.x2) / 2 : hl ? hl[0] : tgo.x, ty = tg.w ? (tg.w.y1 + tg.w.y2) / 2 : hl ? hl[1] : tgo.y;
    const d = tg.w ? DM.segD(u.x, u.y, tg.w) : tg.f ? DM.fieldRectDist(tg.f, u.x, u.y) : tg.s ? Math.max(0, Math.hypot(tx - u.x, ty - u.y) - DM.RS.hallR) : Math.hypot(tx - u.x, ty - u.y), st = DM.stat(G, u), rg = DM.rsRange(G, u);
    if (d > rg + 1e-9) return { err: 'Fuori portata: questa truppa spara fino al cerchio rosso.' };
    if (t.minRange && d < t.minRange / DM.RS.K) return { err: DM.trName(u.t, u.o) + ': troppo vicino per tirare.' };
    const behind = !tg.w && !t.siege && t.kind !== 'air' && DM.wallBetween && !!DM.wallBetween(G, u.o, u.x, u.y, tx, ty);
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
      if (DM.hitMul) dmg = Math.round(dmg * DM.hitMul(G, u, v));
      if (behind) dmg = Math.ceil(dmg / 20) * 10;
      v.hp -= dmg;
      if (DM.gradeHit) DM.gradeHit(G, u, v);
      msg = '🎯 ' + DM.trName(u.t, u.o) + ' colpisce ' + DM.trName(v.t, v.o) + ': ' + DM.fmtN(dmg) + ' danni' + (behind ? ' (dietro le mura: metà)' : '') + '.';
      const dead = DM.cleanupDead(G);
      msg += dead.length ? ' Distrutto!' : ' Vita rimasta ' + DM.fmtN(v.hp) + '.';
    } else if (tg.f || tg.s) {
      dmg = Math.round(dmg * (t.siege || 1));
      if (behind) dmg = Math.ceil(dmg / 20) * 10;
      const note = behind ? ' (dietro le mura: metà)' : '';
      if (DM.gradeStruct) DM.gradeStruct(G, u, dmg);
      if (tg.f) msg = '🎯 ' + DM.trName(u.t, u.o) + ' colpisce ' + fname(tg.f) + ': ' + DM.fmtN(dmg) + ' danni' + note + '.' + DM.hitField(G, tg.f, dmg);
      else {
        const z = tg.s, hn = z.k === 'cap' ? 'il Palazzo' : 'il Municipio';
        z.hp -= dmg; z.atk = G.round;
        msg = '🎯 ' + DM.trName(u.t, u.o) + ' colpisce ' + hn + ': ' + DM.fmtN(dmg) + ' danni' + note + '.' + (z.hp <= 0 ? DM.destroySite(G, z) : ' Vita rimasta ' + DM.fmtN(z.hp) + '.');
      }
    } else {
      const w = tg.w;
      dmg = Math.round(dmg * (t.siege || 1));
      w.hp -= dmg;
      if (DM.gradeStruct) DM.gradeStruct(G, u, dmg);
      msg = '🎯 ' + DM.trName(u.t, u.o) + ' colpisce ' + (w.gate ? 'la porta' : 'le mura') + ': ' + DM.fmtN(dmg) + ' danni.' + (w.hp <= 0 ? DM.breakWall(G, w) : ' Vita rimasta ' + DM.fmtN(w.hp) + '.');
    }
    return { msg: msg + ' Spari rimasti: ' + S.sh[G.p] + '.' + war };
  };

  // ---- 👥 il gruppo nell'assedio (come nella Battaglia): più truppe si muovono e sparano insieme; ognuna conta una mossa o uno sparo ----
  const gAlive = (G, us) => us.filter(u => G.units.includes(u) && u.o === G.p && !u.carried && u.sg);
  DM.rsGroupGrow = function (G, us, same) {
    const g = gAlive(G, us), r = (same ? DM.GROUP_SAME : DM.GROUP_NEAR) / DM.RS.K, types = new Set(g.map(u => u.t)), sg = g.length ? g[0].sg : 0;
    return g.concat(G.units.filter(v => v.o === G.p && v.sg === sg && !v.carried && !g.includes(v) && (!same || types.has(v.t)) && g.some(u => Math.hypot(u.x - v.x, u.y - v.y) <= r + 1e-9)));
  };
  // tutti verso il punto toccato tenendo la formazione (il centro del gruppo va lì); chi non arriva fin lì si ferma prima;
  // prima chi è più vicino alla meta. Se le mosse finiscono, gli altri restano fermi.
  DM.rsGroupMove = function (G, us, tx, ty) {
    const g = gAlive(G, us), can = g.filter(u => u.zm !== G.round);
    if (!can.length) return { msg: 'Le truppe del gruppo si sono già mosse in questo turno.', moved: [] };
    const cx = can.reduce((a, u) => a + u.x, 0) / can.length, cy = can.reduce((a, u) => a + u.y, 0) / can.length, dx = tx - cx, dy = ty - cy;
    can.sort((a, b) => Math.hypot(a.x + dx - tx, a.y + dy - ty) - Math.hypot(b.x + dx - tx, b.y + dy - ty) || Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty));
    const moved = [];
    let stuck = 0, waiting = 0, short = 0;
    for (const u of can) {
      const S = DM.rsOfUnit(G, u);
      if (S.mv[G.p] <= 0) { waiting++; continue; }
      const L = Math.hypot(dx, dy), r = DM.rsReach(G, u), f0 = L > r ? r / L : 1;
      let ok = false;
      for (const f of [f0, f0 * .75, f0 * .5, f0 * .25]) {
        const res = DM.rsMove(G, u, u.x + dx * f, u.y + dy * f);
        if (res.msg) { ok = true; if (f < 1) short++; break; }
      }
      if (ok) moved.push(u); else stuck++;
    }
    const S = DM.rsOfUnit(G, g[0]), n = moved.length;
    let msg = n ? (n === 1 ? '🦶 1 truppa del gruppo si muove.' : '🦶 ' + n + ' truppe del gruppo si muovono insieme, tenendo la formazione.') + ' Mosse rimaste: ' + S.mv[G.p] + '.' : 'Nessuna truppa del gruppo può andare lì.';
    if (n && short) msg += ' ' + (short === 1 ? '1 si ferma' : short + ' si fermano') + ' prima (non arrivano fin lì in una mossa).';
    if (waiting) msg += ' ' + (waiting === 1 ? '1 resta ferma' : waiting + ' restano ferme') + ': mosse finite.';
    if (stuck && n) msg += ' ' + (stuck === 1 ? '1 non può' : stuck + ' non possono') + ' andare lì.';
    return { msg, moved };
  };
  // sparano tutte quelle che arrivano al bersaglio, la più forte per prima, finché il bersaglio c'è (ognuna conta uno sparo)
  DM.rsGroupShoot = function (G, us, tg) {
    const g = gAlive(G, us), ready = g.filter(u => u.zs !== G.round && T()[u.t].dmg > 0).sort((a, b) => DM.stat(G, b)[0] - DM.stat(G, a)[0]);
    if (!ready.length) return { msg: 'Nessuna truppa del gruppo può ancora sparare in questo turno.', fired: [] };
    const gone = () => tg.u ? !(G.units.includes(tg.u) && tg.u.hp > 0) : tg.w ? !(G.walls || []).includes(tg.w) : tg.f ? !(G.fields || []).includes(tg.f) : !G.sites.includes(tg.s) || tg.s.hp <= 0 || tg.s.ab;
    const hpOf = () => tg.u ? tg.u.hp : tg.w ? tg.w.hp : tg.f ? DM.fieldHp(tg.f) : tg.s.hp;
    const fired = [];
    let last = '', why = '', dmg = 0, full = false;
    for (const u of ready) {
      if (gone()) break;
      const S = DM.rsOfUnit(G, u);
      if (S.sh[G.p] <= 0) { full = true; break; }
      const hp0 = hpOf(), r = DM.rsShoot(G, u, tg);
      if (r.msg) { fired.push(u); last = r.msg; dmg += hp0 - (gone() ? 0 : Math.max(0, hpOf())); } else why = why || r.err;
    }
    if (!fired.length) return { msg: full ? 'Spari finiti in questo assedio.' : 'Nessuna truppa del gruppo arriva a quel bersaglio. ' + why, fired };
    const S = DM.rsOfUnit(G, fired[0]) || { sh: {} };
    let msg = fired.length === 1 ? last : '🎯 Sparano ' + fired.length + ' truppe del gruppo: ' + DM.fmtN(dmg) + ' danni in tutto.' + (gone() ? ' Bersaglio distrutto!' : ' Vita rimasta ' + DM.fmtN(hpOf()) + '.') + (S.sh[G.p] !== undefined ? ' Spari rimasti: ' + S.sh[G.p] + '.' : '');
    if (gone() && ready.length > fired.length && !full) msg += ' Le altre non sparano.';
    return { msg, fired };
  };

  // ---- sulla mappa grande le truppe dell'assedio stanno ferme (si muovono solo nello zoom) ----
  const move0 = DM.moveUnit;
  DM.moveUnit = function (G, u, tx, ty) {
    if (G.regni && u && DM.armyOf(G, u).some(v => v.sg)) return '⚔️ È nell’assedio: si muove solo nello zoom (🔍), sulla città assediata.';
    if (G.regni && u && land(u)) {   // un terzo giocatore che entra nella zona di un assedio: prima l'avviso
      const S = (G.sieges || []).find(S => { const z = DM.rsCity(G, S); return z && !DM.rsSide(G, S, u.o) && DM.rsEdge(G, z, tx, ty) <= DM.RS.zone && DM.rsEdge(G, z, u.x, u.y) > DM.RS.zone; });
      if (S) {
        const w = G.rsWarn;
        if (!(w && w.u === u.id && w.r === G.round && Math.hypot(w.x - tx, w.y - ty) < .3)) {
          G.rsWarn = { u: u.id, r: G.round, x: tx, y: ty };
          return '⚠️ Attenzione: stai entrando in un assedio (' + nm(G, DM.rsCity(G, S)) + '). Sicuro di voler passare di qua? Tocca di nuovo lo stesso punto per confermare, o scegli un’altra strada.';
        }
        delete G.rsWarn;
        S.th = (S.th || []).concat([u.o]);
      }
    }
    const x0 = u && u.x, y0 = u && u.y, r = move0.apply(this, arguments);
    if (G.regni && u && G.units.includes(u) && (u.x !== x0 || u.y !== y0)) return r + DM.rsCheck(G, u.o, true);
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
      const s = DM.rsCity(G, S), ok = s && !s.ab && s.o === S.def && DM.rsUnits(G, S, S.att).length > 0;
      if (!ok) {
        G.units.forEach(u => { if (u.sg === S.id) { delete u.sg; delete u.tw; } });
        if (s && DM.addNews) DM.addNews(G, '🏳️', 'L’assedio è finito: ' + nm(G, s) + '.', [S.att, S.def].concat(S.th || []));
      }
      return ok;
    });
  };
  const end0 = DM.endTurn;
  DM.endTurn = function (G) {
    if (G.regni) DM.rsTidy(G);
    const r = end0.apply(this, arguments);
    if (G.regni && G.sieges && G.sieges.length) { const m = DM.rsPlaza(G, G.p); if (m && DM.addNews) DM.addNews(G, '⚔️', m.trim(), [G.p]); }
    return r;
  };

  // =================== terza parte: la piazza, la ritirata ===================
  // chi attacca (o un terzo) che ha una truppa di terra nella piazza, e lì non c'è nessuno di chi difende, la tiene:
  // se la tiene ancora all'inizio del suo turno per 2 volte di fila, la città è sua.
  DM.RS.plaza = 2;
  DM.rsPlazaHold = function (G, S, o) {
    const s = DM.rsCity(G, S); if (!s || s.ab) return false;
    const h = DM.hallOf(s), r = (DM.PLAZA_R[s.k] || .1) + .02, inP = u => !u.carried && land(u) && Math.hypot(u.x - h[0], u.y - h[1]) <= r;
    return G.units.some(u => u.o === o && u.sg === S.id && inP(u)) &&
      !G.units.some(u => inP(u) && (u.o === S.def || (DM.allied && DM.allied(G, u.o, S.def))) && u.o !== o);
  };
  DM.rsPlaza = function (G, o) {   // all'inizio del turno di o
    let msg = '';
    (G.sieges || []).slice().forEach(S => {
      if (o === S.def || !DM.rsSide(G, S, o)) return;
      S.pz = S.pz || {};
      const s = DM.rsCity(G, S);
      if (!DM.rsPlazaHold(G, S, o)) { S.pz[o] = 0; return; }
      S.pz[o] = (S.pz[o] || 0) + 1;
      if (S.pz[o] < DM.RS.plaza) {
        msg += ' ⚔️ Tieni la piazza di ' + nm(G, s) + ': se è ancora tua all’inizio del prossimo turno, la città è tua.';
        if (DM.addNews) DM.addNews(G, '🔔', G.names[o] + ' ha preso la piazza di ' + nm(G, s) + '! Riprendila entro il suo prossimo turno, o la città cade.', [S.def]);
        return;
      }
      msg += DM.rsCapture(G, S, o);
    });
    return msg;
  };
  DM.rsCapture = function (G, S, o) {
    const s = DM.rsCity(G, S), old = s.o, name = nm(G, s), wasCap = s.k === 'cap';
    if (wasCap) s.k = 'citta';
    takeCity(G, s, o);
    let msg = ' 🏴 ' + name + ' è tua: hai tenuto la piazza.';
    if (DM.addNews) DM.addNews(G, '🏴', name + ' è caduta: ' + G.names[o] + ' ha tenuto la piazza.', [old].concat(S.th || [], [S.att]).filter(p => p !== o));
    if (wasCap) msg += DM.capitalLost(G, old);
    else if (G.players[old] && G.players[old].noCap) msg += DM.checkEliminated(G, old);
    DM.rsTidy(G);
    return msg;
  };
  // 🏳️ la ritirata: le tue truppe escono dall'assedio e restano dove sono (sulla mappa grande si muovono di nuovo)
  DM.rsRetreat = function (G, S) {
    if (!S || !DM.rsSide(G, S, G.p) || G.p === S.def) return { err: 'Da qui non ti ritiri: è la tua città.' };
    const us = DM.rsUnits(G, S, G.p);
    us.forEach(u => { delete u.sg; delete u.tw; u.rsNo = S.c; });
    if (S.th) S.th = S.th.filter(p => p !== G.p);
    const s = DM.rsCity(G, S), att = G.p === S.att;
    DM.rsTidy(G);
    return { msg: '🏳️ Ti ritiri da ' + nm(G, s) + ': ' + us.length + (us.length === 1 ? ' truppa esce' : ' truppe escono') + ' dall’assedio.' + (att ? ' L’assedio è finito.' : '') };
  };

  // =================== seconda parte: gli edifici da colpire, le rovine, il Municipio e le città abbandonate ===================
  // - Ogni edificio piccolo (Campi, Allevamenti, Reti e gli edifici della città) ha come vita metà del suo prezzo.
  //   Distrutto, esce da G.fields e resta in G.ruins come rovina: non funziona, si vede; chi l'aveva lo ricostruisce a metà
  //   prezzo o lo toglie gratis. Un Quartiere distrutto uccide la sua gente (fino a 1.000) e la città ha 1.000 posti in meno.
  // - La vita della città è la vita del Municipio. A 0 (in Regni) la città non sparisce: resta abbandonata (s.ab) e diventa
  //   di chi l'ha distrutta solo se ha una truppa di terra entro 1 cm, se no resta al padrone di prima. Abbandonata non
  //   produce niente (cibo, soldi, truppe), non si costruisce, la gente non cresce. Si ricompra il Municipio: 25.000 soldi
  //   più argento 250 e ferro 100 (oppure platino 100 e ferro 100), dalla città o dagli edifici collegati con le strade.
  // - Le bombe: la Bomba colpisce anche un edificio a caso lì vicino (metà danno), la Superbomba tutti quelli nella sua area.
  DM.HALL_NEW = { m: 25000, r: [{ argento: 250, ferro: 100 }, { platino: 100, ferro: 100 }] };
  DM.fieldMax = f => Math.round(DM.FIELD[f.k].m / 2);
  DM.fieldHp = f => f.hp === undefined ? DM.fieldMax(f) : f.hp;
  const fname = f => (DM.FIELD[f.k].ico ? DM.FIELD[f.k].ico + ' ' : '') + DM.FIELD[f.k].name;
  DM.ruinField = function (G, f) {
    G.fields = (G.fields || []).filter(z => z !== f);
    let msg = ' ' + fname(f) + ' distrutt' + (DM.FIELD[f.k].fem ? 'a' : 'o') + ': resta la rovina.';
    const c = f.c !== undefined && DM.siteById(G, f.c);
    if (f.k === 'quart' && c && c.pop > 0 && DM.popLimit) {   // la gente che ci viveva muore
      const lim = DM.popLimit(G, c) + 1000, kill = Math.min(1000, Math.round(c.pop * 1000 / Math.max(1000, lim)));
      c.pop = Math.max(0, c.pop - kill);
      if (kill) msg += ' Sono morti ' + DM.fmtN(kill) + ' abitanti.';
    }
    delete f.hp; f.ruin = 1;
    (G.ruins = G.ruins || []).push(f);
    return msg;
  };
  DM.hitField = function (G, f, dmg) {
    f.hp = DM.fieldHp(f) - dmg;
    return f.hp <= 0 ? DM.ruinField(G, f) : ' ' + fname(f) + ': vita rimasta ' + DM.fmtN(f.hp) + '.';
  };
  DM.ruinAt = (G, x, y) => (G.ruins || []).slice().reverse().find(r => DM.fieldRectDist(r, x, y) === 0) || null;
  const nearInvs = (G, x, y) => {   // la tua città più vicina (non abbandonata) e gli edifici collegati a lei
    const c = G.sites.filter(z => z.o === G.p && isCity(z) && !z.ab).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    return c ? { c, invs: [c.inv].concat(DM.roadLinked ? DM.roadLinked(G, c).filter(z => z.inv && !z.ab).map(z => z.inv) : []) } : null;
  };
  DM.ruinCost = r => Math.round(DM.FIELD[r.k].m / 2);
  DM.rebuildRuin = function (G, r) {
    if (!r || !(G.ruins || []).includes(r)) return { err: 'Non c’è niente da ricostruire.' };
    const c = r.c !== undefined && DM.siteById(G, r.c);
    if ((c ? c.o : r.o) !== G.p) return { err: 'Non è tuo.' };
    if (c && c.ab) return { err: 'La città è abbandonata: prima compra un Municipio nuovo.' };
    if (G.units.some(u => u.o !== G.p && !u.carried && !(DM.allied && DM.allied(G, G.p, u.o)) && DM.fieldRectDist(r, u.x, u.y) < .05)) return { err: 'C’è un nemico sopra.' };
    const P = c ? { invs: [c.inv].concat(DM.roadLinked ? DM.roadLinked(G, c).filter(z => z.inv && !z.ab).map(z => z.inv) : []) } : nearInvs(G, r.x, r.y), m = DM.ruinCost(r);
    if (!P || !DM.pay(P.invs, [{ m, r: {} }])) return { err: 'Servono ' + DM.fmtN(m) + ' soldi (metà prezzo) nella città o negli edifici collegati.' };
    G.ruins = G.ruins.filter(z => z !== r);
    delete r.ruin; r.o = G.p;
    G.fields.push(r);
    return { msg: '🔨 ' + fname(r) + ' ricostruit' + (DM.FIELD[r.k].fem ? 'a' : 'o') + ' (' + DM.fmtN(m) + ' soldi).' };
  };
  DM.clearRuin = function (G, r) {
    if (!r || !(G.ruins || []).includes(r)) return { err: 'Non c’è niente da togliere.' };
    const c = r.c !== undefined && DM.siteById(G, r.c);
    if ((c ? c.o : r.o) !== G.p) return { err: 'Non è tuo.' };
    G.ruins = G.ruins.filter(z => z !== r);
    return { msg: 'Rovina tolta.' };
  };
  // sopra una rovina non si costruisce (prima si ricostruisce o si toglie); nella città abbandonata niente
  const check0 = DM.fieldCheck;
  DM.fieldCheck = function (G, k, x, y, a, skip) {
    const c = check0.apply(this, arguments);
    if (c.err || !G.regni) return c;
    if (c.city && c.city.ab) return { err: 'La città è abbandonata: prima compra un Municipio nuovo.' };
    const F = DM.FIELD[k];
    if ((G.ruins || []).some(r => r !== skip && Math.hypot(r.x - x, r.y - y) < (Math.max(F.w, F.h) + Math.max(DM.FIELD[r.k].w, DM.FIELD[r.k].h)) / 2 && (DM.fieldRectDist(r, x, y) === 0 || DM.fieldRectDist(Object.assign({}, r, { k, x, y, a: a || 0 }), r.x, r.y) === 0))) return { err: 'C’è una rovina: ricostruiscila (metà prezzo) o toglila.' };
    return c;
  };

  // ---- il Municipio distrutto: la città resta abbandonata ----
  const takeCity = (G, s, by) => {
    G.sites.filter(z => z === s || z.par === s.id).forEach(z => { z.o = by; });
    (G.fields || []).forEach(f => { if (f.c === s.id) f.o = by; });
    (G.ruins || []).forEach(f => { if (f.c === s.id) f.o = by; });
    (G.walls || []).forEach(w => { if (w.cw === s.id) w.o = by; });
    DM.syncRoads(G, G.sites.filter(z => z === s || z.par === s.id).map(z => z.id));   // le strade restano
  };
  DM.takeCity = takeCity;
  DM.abandonCity = function (G, s) {
    const by = G.p, old = s.o, wasCap = s.k === 'cap', name = nm(G, s);
    s.hp = 0; s.ab = 1;
    if (wasCap) s.k = 'citta';
    const take = by >= 0 && by !== old && G.units.some(u => u.o === by && !u.carried && land(u) && DM.rsEdge(G, s, u.x, u.y) <= 1);
    if (take) takeCity(G, s, by);
    let msg = ' 🏚️ Il ' + (wasCap ? 'Palazzo' : 'Municipio') + ' è distrutto: ' + name + ' è abbandonata' + (take ? ' ed è tua (compra un Municipio nuovo per farla rinascere).' : by !== old ? ' (resta a ' + G.names[old] + ': nessuna tua truppa di terra entro 1 cm).' : '.');
    if (DM.storyPush) DM.storyPush(G, { k: 'aband', a: by !== old ? by : -1, b: old, n: name });
    if (DM.addNews && by !== old) DM.addNews(G, '🏚️', name + ' è abbandonata: il suo Municipio è stato distrutto' + (take ? ' e ' + G.names[by] + ' se l’è presa.' : '.'), [old]);
    if (wasCap) msg += DM.capitalLost(G, old);
    else if (G.players[old] && G.players[old].noCap) msg += DM.checkEliminated(G, old);
    DM.rsTidy(G);
    return msg;
  };
  const destroy0 = DM.destroySite;
  DM.destroySite = function (G, s) {
    if (G.regni && !G.bat && isCity(s) && s.hp <= 0 && G.sites.includes(s)) { if (s.ab) { s.hp = 0; return ''; } return DM.abandonCity(G, s); }
    return destroy0.apply(this, arguments);
  };
  const cand0 = DM.capitalCandidate;
  DM.capitalCandidate = function (G, o) {
    const ab = G.sites.filter(z => z.ab && z.o === o && z.k === 'citta');
    ab.forEach(z => { z.k = 'abb'; });   // (per un momento: le città abbandonate non diventano Capitale)
    try { return cand0.apply(this, arguments); } finally { ab.forEach(z => { z.k = 'citta'; }); }
  };
  DM.hallNewError = function (G, s) {
    if (!s || !s.ab) return 'Questa città ha già il suo Municipio.';
    if (s.o !== G.p) return 'Non è tua.';
    return '';
  };
  DM.hallNewCost = () => DM.HALL_NEW.r.map(r => ({ m: DM.HALL_NEW.m, r }));
  DM.rebuildHall = function (G, s) {
    const e = DM.hallNewError(G, s);
    if (e) return { err: e };
    const invs = [s.inv].concat(DM.roadLinked ? DM.roadLinked(G, s).filter(z => z.inv && !z.ab).map(z => z.inv) : []), cost = DM.hallNewCost();
    if (!DM.pay(invs, cost)) return { err: 'Servono ' + cost.map(DM.costText).join(' oppure ') + ' nella città o negli edifici collegati con le strade (o portati con un Carro).' };
    delete s.ab; s.hp = DM.maxHp(s);
    if (DM.storyPush) DM.storyPush(G, { k: 'reborn', a: G.p, n: nm(G, s) });
    return { msg: '🏛️ Municipio nuovo: ' + nm(G, s) + ' rinasce (vita ' + DM.fmtN(s.hp) + ').' };
  };
  // la città abbandonata non produce niente e non si usa
  const mul0 = DM.incomeMul;
  DM.incomeMul = (G, s) => s && s.ab ? 0 : mul0 ? mul0(G, s) : 1;
  const food0 = DM.foodTurn;
  if (food0) DM.foodTurn = function (G, o) {
    const ab = G.regni ? G.sites.filter(z => z.ab && z.o === o).map(z => [z, z.pop, z.cibo]) : [];
    const r = food0.apply(this, arguments);
    ab.forEach(([z, pop, cibo]) => { z.pop = pop; z.cibo = cibo; });   // la gente resta, la scorta è ferma
    return r;
  };
  const ABMSG = 'Città abbandonata: prima compra un Municipio nuovo (toccala nello zoom 🔍).';
  const buy0 = DM.buy;
  DM.buy = function (G, site) { if (site && site.ab) return ABMSG; return buy0.apply(this, arguments); };
  const deploy0 = DM.deploy;
  DM.deploy = function (G, t, x, y) {
    if (G.regni) {
      const near = G.sites.filter(z => z.o === G.p && isCity(z) && Math.hypot(z.x - x, z.y - y) <= (DM.SPAWN_R[z.k] || 1));
      if (near.length && near.every(z => z.ab) && !G.sites.some(z => z.o === G.p && !isCity(z) && Math.hypot(z.x - x, z.y - y) <= 1)) return ABMSG;
    }
    return deploy0.apply(this, arguments);
  };
  const bombErr0 = DM.bombError;
  DM.bombError = function (G, site) { if (site && site.ab) return ABMSG; return bombErr0.apply(this, arguments); };
  const ampErr0 = DM.ampliaError;
  if (ampErr0) DM.ampliaError = function (G, s) { if (s && s.ab) return ABMSG; return ampErr0.apply(this, arguments); };

  const pot0 = DM.usePotion;
  if (pot0) DM.usePotion = function (G, site) { if (site && site.ab) return { msg: ABMSG }; return pot0.apply(this, arguments); };
  const cityTurn0 = DM.cityTurn;   // l'Officina non ripara una città abbandonata
  if (cityTurn0) DM.cityTurn = function (G) { const r = cityTurn0.apply(this, arguments); G.sites.forEach(z => { if (z.ab) z.hp = 0; }); return r; };

  // ---- le bombe colpiscono anche gli edifici piccoli ----
  const bomb0 = DM.launchBombAt;
  DM.launchBombAt = function (G, site, k, tg, x, y) {
    const tx = tg ? tg.x : x, ty = tg ? tg.y : y, before = G.shots, n0 = site && site.inv ? site.inv.mat[k] : 0;
    const r = bomb0.apply(this, arguments);
    if (!G.regni || G.bat || !site || !site.inv || site.inv.mat[k] === n0 || tx === undefined) return r;   // (non è partita)
    const foeF = f => f.o !== G.p && !(DM.allied && DM.allied(G, G.p, f.o));
    let add = '';
    if (k === 'superbomba') {
      const R = DM.BOMB.superbomba.radius, hit = (G.fields || []).filter(f => DM.fieldRectDist(f, tx, ty) <= R);
      hit.forEach(f => { add += DM.hitField(G, f, DM.BOMB.superbomba.dmg); });
      if (hit.length) add = ' Colpiti anche ' + hit.length + (hit.length === 1 ? ' edificio' : ' edifici') + ' nell’area.' + add;
    } else {
      const near = (G.fields || []).filter(f => foeF(f) && DM.fieldRectDist(f, tx, ty) <= .3);
      if (near.length) { const f = near[Math.min(near.length - 1, Math.floor(DM.rand() * near.length))]; add = ' La bomba colpisce anche lì vicino:' + DM.hitField(G, f, Math.round(DM.BOMB[k].dmg / 2)); }
    }
    return typeof r === 'string' ? r + add : r;
  };

  // sulla mappa grande la città abbandonata è grigia, con 🏚️ sopra
  const ds0 = DM.drawSite;
  if (ds0) DM.drawSite = function (cx, G, s, Z) {
    const r = ds0.apply(this, arguments);
    if (s && s.ab) {
      const sz = Math.max(1, 6 / Z);
      cx.save(); cx.fillStyle = 'rgba(60,55,50,.6)'; cx.beginPath(); cx.arc(s.x, s.y, .7 * sz, 0, 7); cx.fill();
      cx.font = (.9 * sz) + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('🏚️', s.x, s.y); cx.restore();
    }
    return r;
  };

  // 🗼 la torre crolla: chi c'era sopra resta lì, a terra
  const brk0 = DM.breakWall;
  DM.breakWall = function (G, w) {
    const r = brk0.apply(this, arguments);
    if (!G.regni || G.bat) return r;
    const on = G.units.filter(u => u.tw === w.id);
    on.forEach(u => { delete u.tw; });
    return on.length ? r + ' ' + DM.trName(on[0].t, on[0].o) + ' cade giù dalla torre.' : r;
  };
})(globalThis.DM = globalThis.DM || {});
