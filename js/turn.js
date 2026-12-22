// Damamondo – fine turno, giri, eruzioni (12.5), bruciature e penalità senza Capitale.
(function (DM) {
  'use strict';

  DM.erupt = function (G, i) {
    const v = G.map.volc[i];
    G.map.erupt.push({ v: i, until: G.round + 3 });
    const near = (x, y) => Math.hypot(x - v[0], y - v[1]) <= DM.lavaR(G.map);
    G.units = G.units.filter(u => !near(u.x, u.y));
    let msg = ' Un vulcano è eruttato!';
    // trofeo "Sopravvissuto": Capitali vicine alla lava (entro 2 cm dal bordo) senza Ignifuga
    const close = G.sites.filter(s => s.k === 'cap' && !s.ign && Math.hypot(s.x - v[0], s.y - v[1]) <= DM.lavaR(G.map) + 2);
    G.sites.filter(s => near(s.x, s.y) && !s.ign).forEach(s => { msg += G.regni && !G.bat && DM.lavaCity && !s.par && !s.ab && (s.k === 'cap' || s.k === 'citta') ? DM.lavaCity(G, s) : DM.destroySite(G, s); });   // 🧪 👑 Regni: la città resta abbandonata
    if (DM.trophyEvent) DM.trophyEvent(G, 'erupt', { safe: close.filter(s => G.sites.includes(s) && s.k === 'cap').map(s => s.o) });
    return msg;
  };

  // Eventi di inizio giro
  DM.tick = function (G) {
    let msg = '';
    const m = G.map, before = m.erupt.length;
    m.erupt = m.erupt.filter(z => z.until > G.round);
    let changed = m.erupt.length !== before;
    if (G.round % 10 === 0 && m.opts.comp > 1) {
      m.volc.forEach((v, i) => { if (DM.d6() === 1) { msg += DM.erupt(G, i); changed = true; } });
    }
    if (changed) DM.rebuildMap(m, G.round);
    G.rad = G.rad.filter(z => z.until > G.round);
    if (DM.roundCards) msg += DM.roundCards(G);   // Classico: carte dei 5 e dei 10 giri
    DM.economyTick(G);
    if (G.zb && DM.zombieTick) msg += DM.zombieTick(G);
    msg += DM.conquestTick(G);
    return msg;
  };

  DM.endTurn = function (G) {
    // partite salvate prima della correzione: se è rimasto un solo giocatore la partita finisce qui
    if (G.phase === 'play') { const left = G.players.map((q, i) => i).filter(i => !G.players[i].out); if (left.length === 1) { DM.endGame(G, left[0]); return ' Vince ' + G.names[left[0]] + '!'; } }
    if (G.phase !== 'play') return '';
    if (G.scen && DM.goalCheck) { const w = DM.goalCheck(G); if (w) return w; }   // scenari: obiettivo segreto completato
    let msg = '';
    const q0 = G.p;
    if (G.players.every(q => q.out)) return '';
    // Medioevo: alla fine del turno il Drago senza Mago (in groppa o entro 4 cm) torna nella Tana
    const tamed = DM.dragonControl ? DM.dragonControl(G, q0) : '';
    do { G.p = (G.p + 1) % G.np; } while (G.players[G.p].out);
    G.players.forEach(q => { q.sold = ''; });
    if (G.p <= q0) { G.round++; msg += DM.tick(G); if (DM.inventNews) msg += DM.inventNews(G); }
    G.berried = false; G.moved = 0; G.shots = 0;
    G.units.forEach(u => { u.m = false; u.s = false; delete u.mc; delete u.prev; delete u.card; delete u.free; delete u.woke; if (u.o === G.p) u.rv = false; });   // il sottomarino torna nascosto al suo turno
    // Bruciature del Lavico (3 turni, non si sommano) per le truppe del giocatore di turno
    G.units.filter(u => u.o === G.p && !u.carried).forEach(u => {
      if (DM.bAt(G, u.x, u.y) === 'Z' && DM.TROOPS[u.t].kind !== 'air') u.bn = 3;
      if (u.bn > 0) { u.hp -= DM.BURN[u.t] || 0; u.bn--; }
      // Classico: l'area radioattiva fa danni a ogni turno a chi ci sta dentro
      G.rad.forEach(z => { if (z.dmg && z.until > G.round && Math.hypot(z.x - u.x, z.y - u.y) <= z.r) u.hp -= z.dmg; });
    });
    const burnt = DM.cleanupDead(G);
    if (burnt.length) msg += ' ' + burnt.length + ' truppe bruciate (Lavico o area radioattiva).' + DM.vehicleNote(burnt);
    if (DM.dragonTurn) msg += DM.dragonTurn(G, G.p);   // Medioevo: il Drago nella Tana (risveglio e guarigione)
    const q = DM.cur(G);
    if (q.noCap) { DM.takeMoney(G, G.p, 10000); msg += ' Senza Capitale: −10.000 soldi.'; }
    return 'Turno di ' + G.names[G.p] + '.' + tamed + msg;
  };
})(globalThis.DM = globalThis.DM || {});
