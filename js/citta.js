// Damamondo – 🧪 👑 Regni: la seconda ondata della città (17 dicembre).
// 🔧 Officina (fino a 3 per città): ripara la città, gli edifici collegati e le mura; costruire in città costa il 20% in meno.
// 🪖 Caserma (1 per città): riposo delle truppe vicine (+10% di vita a giro) e schieramento fino a 1,5 cm.
// 📐 Ampliamento (nessun limite, ogni volta costa 5.000 in più): la zona della città +25%, +5.000 di vita.
// 🧱 Mura della città: pezzi piccoli sull'anello intorno alla città (1.000 l'uno, 1.500 di vita); dove passa una strada
//    c'è una Porta. Le tue truppe passano, i nemici no (come le mura di sempre). Con l'anello chiuso la città è «murata».
// ⚓ ✈️ Navi ferme nel Porto e aerei fermi nell'Aeroporto si riparano del 10% a giro.
// Le regole dei Quartieri, dei Granai e del Mercato sono in js/regni.js.
(function (DM) {
  'use strict';
  const T = () => DM.TROOPS;
  const on = G => !!(G && G.regni && G.phase === 'play' && !G.bat);
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta');
  const nm = s => s.name || DM.nameOf(s.k);
  const maxU = u => u.mx || T()[u.t].hp;
  DM.OFF = { city: 500, other: 200 };                 // 🔧 riparazioni a giro, per ogni Officina
  DM.CAS = { heal: .1, near: 1, spawn: 1.5 };          // 🪖 riposo e schieramento
  DM.DOCK = { heal: .1, near: .3 };                    // ⚓ ✈️ nel Porto e nell'Aeroporto
  DM.AMP = { m: 25000, step: 5000, hp: 5000, r: [{ diamanti: 50, platino: 100 }, { diamanti: 50, argento: 200 }] };
  DM.CWALL = { m: 1000, hp: 1500, len: .1, snap: .12 };

  // i soldi (e i materiali): dalla città e dagli edifici collegati a lei con le strade
  const invsOf = (G, s) => [s.inv].concat(DM.roadLinked ? DM.roadLinked(G, s).filter(z => z.inv && !(DM.roadBlocked && DM.roadBlocked(G, z))).map(z => z.inv) : []);

  // ======== 📐 l'Ampliamento ========
  DM.ampCost = (G, s) => {
    const m = DM.AMP.m + DM.AMP.step * (s.amp || 0), off = DM.cityHas(G, s, 'officina');
    return DM.AMP.r.map(r => ({ m: off ? Math.round(m * DM.OFF_SCONTO) : m, r }));
  };
  DM.ampliaError = function (G, s) {
    if (!on(G)) return 'L’Ampliamento c’è solo in Regni.';
    if (!isCity(s) || s.o !== G.p) return 'Si amplia solo una tua Città o la tua Capitale.';
    return '';
  };
  DM.amplia = function (G, s) {
    const e = DM.ampliaError(G, s);
    if (e) return { err: e };
    const cost = DM.ampCost(G, s);
    if (!DM.pay(invsOf(G, s), cost)) return { err: 'Servono ' + cost.map(DM.costText).join(' oppure ') + ' in questa città (o negli edifici collegati).' };
    s.amp = (s.amp || 0) + 1;
    s.mx = DM.maxHp(s) + DM.AMP.hp; s.hp += DM.AMP.hp;
    refit(G, s);
    return { msg: '📐 ' + nm(s) + ' si allarga: c’è più posto per costruire (' + Math.round(s.amp * 25) + '% in più) e +' + DM.fmtN(DM.AMP.hp) + ' di vita. Il prossimo Ampliamento costa ' + DM.fmtN(DM.ampCost(G, s)[0].m) + ' soldi.' };
  };

  // ======== 🧱 le Mura della città ========
  const ringN = s => Math.max(8, Math.round(2 * Math.PI * DM.cityR(s) / DM.CWALL.len));
  const slotPts = (s, i) => {
    const R = DM.cityR(s), N = ringN(s), a0 = 2 * Math.PI * i / N, a1 = 2 * Math.PI * (i + 1) / N;
    return [s.x + Math.cos(a0) * R, s.y + Math.sin(a0) * R, s.x + Math.cos(a1) * R, s.y + Math.sin(a1) * R];
  };
  const roadParts = G => [].concat(...(G.roads || []).map(r => r.parts || [[r.x1, r.y1, r.x2, r.y2]]));
  const isGate = (G, q) => roadParts(G).some(p => DM.segCross(q[0], q[1], q[2], q[3], p[0], p[1], p[2], p[3]));
  const wet = (G, x, y) => { const b = DM.bAt(G, x, y); return !b || DM.WATER.includes(b); };
  const slotWet = (G, q) => wet(G, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
  DM.cityWalls = (G, s) => (G.walls || []).filter(w => w.cw === s.id);
  // il pezzo d'anello più vicino a (x, y): { s, i, q } (in una tua città)
  DM.wallSlotAt = function (G, x, y) {
    const s = (G.sites || []).filter(z => isCity(z) && z.o === G.p).map(z => [z, Math.abs(Math.hypot(x - z.x, y - z.y) - DM.cityR(z))]).filter(p => p[1] < DM.CWALL.snap).sort((a, b) => a[1] - b[1])[0];
    if (!s) return null;
    const c = s[0], N = ringN(c), a = (Math.atan2(y - c.y, x - c.x) + 2 * Math.PI) % (2 * Math.PI), i = Math.floor(a / (2 * Math.PI) * N) % N;
    return { s: c, i, q: slotPts(c, i) };
  };
  DM.cityWallError = function (G, s, i) {
    if (!on(G)) return 'Le mura della città ci sono solo in Regni.';
    if (!isCity(s) || s.o !== G.p) return 'Le mura vanno intorno a una tua Città o alla tua Capitale.';
    if (DM.cityWalls(G, s).some(w => w.ci === i)) return 'Qui il muro c’è già.';
    const q = slotPts(s, i);
    if (slotWet(G, q)) return 'Qui c’è l’acqua: dal mare i nemici a piedi non entrano lo stesso.';
    const fl = (G.fields || []).find(f => DM.FIELD[f.k] && !DM.FIELD[f.k].city && !DM.FIELD[f.k].sea && DM.segRectDist(Object.assign({ w: DM.FIELD[f.k].w, h: DM.FIELD[f.k].h }, f), q) < .03);
    if (fl) return 'Qui c’è ' + (fl.k === 'campo' ? 'un Campo' : 'un Allevamento') + ': spostalo o toglilo prima.';
    if (G.units.some(u => u.o !== G.p && !u.carried && DM.segD(u.x, u.y, { x1: q[0], y1: q[1], x2: q[2], y2: q[3] }) < .05)) return 'C’è un nemico proprio lì.';
    return '';
  };
  function addWall(G, s, i) {
    const q = slotPts(s, i);
    G.walls = G.walls || [];
    const id = G.walls.reduce((t, w) => Math.max(t, w.id), 0) + 1;
    const w = { id, o: s.o, x1: q[0], y1: q[1], x2: q[2], y2: q[3], x: (q[0] + q[2]) / 2, y: (q[1] + q[3]) / 2, hp: DM.CWALL.hp, mx: DM.CWALL.hp, up: false, cw: s.id, ci: i };
    if (isGate(G, q)) w.gate = true;
    G.walls.push(w);
    return w;
  }
  DM.buildCityWall = function (G, s, i) {
    const e = DM.cityWallError(G, s, i);
    if (e) return { err: e };
    if (!DM.pay(invsOf(G, s), [{ m: DM.CWALL.m, r: {} }])) return { err: 'Servono ' + DM.fmtN(DM.CWALL.m) + ' soldi in questa città (o negli edifici collegati).' };
    const w = addWall(G, s, i);
    return { w, msg: (w.gate ? '🚪 Porta costruita (qui passa una strada)' : '🧱 Pezzo di mura costruito') + ' (' + DM.fmtN(DM.CWALL.m) + ' soldi).' + (DM.cityWalled(G, s) ? ' 🏰 L’anello è chiuso: ' + nm(s) + ' è murata!' : ' Mancano ' + DM.ringMissing(G, s).length + ' pezzi per chiudere l’anello.') };
  };
  // i pezzi che mancano per chiudere l'anello (l'acqua conta come chiusa)
  DM.ringMissing = (G, s) => { const N = ringN(s), have = new Set(DM.cityWalls(G, s).map(w => w.ci)), out = []; for (let i = 0; i < N; i++) if (!have.has(i) && !slotWet(G, slotPts(s, i))) out.push(i); return out; };
  DM.cityWalled = (G, s) => isCity(s) && DM.cityWalls(G, s).length > 0 && DM.ringMissing(G, s).length === 0;
  DM.ringCost = (G, s) => DM.ringMissing(G, s).length * DM.CWALL.m;
  DM.buildCityRing = function (G, s) {
    if (!on(G)) return { err: 'Le mura della città ci sono solo in Regni.' };
    if (!isCity(s) || s.o !== G.p) return { err: 'Le mura vanno intorno a una tua Città o alla tua Capitale.' };
    const list = DM.ringMissing(G, s).filter(i => !DM.cityWallError(G, s, i));
    if (!list.length) return { err: DM.ringMissing(G, s).length ? 'Dove mancano i pezzi c’è un nemico o un Campo: liberali prima.' : 'L’anello è già chiuso.' };
    const m = list.length * DM.CWALL.m;
    if (!DM.pay(invsOf(G, s), [{ m, r: {} }])) return { err: 'Per chiudere l’anello servono ' + DM.fmtN(m) + ' soldi (' + list.length + ' pezzi da ' + DM.fmtN(DM.CWALL.m) + ') in questa città o negli edifici collegati.' };
    const ws = list.map(i => addWall(G, s, i)), g = ws.filter(w => w.gate).length;
    return { msg: '🧱 ' + ws.length + ' pezzi di mura' + (g ? ' (' + g + (g === 1 ? ' Porta' : ' Porte') + ')' : '') + ' per ' + DM.fmtN(m) + ' soldi.' + (DM.cityWalled(G, s) ? ' 🏰 ' + nm(s) + ' è murata!' : ' Ne mancano ancora ' + DM.ringMissing(G, s).length + ' (c’è un nemico o un Campo).') };
  };
  // dopo un Ampliamento le mura si spostano sull'anello nuovo (più largo: restano dei buchi da chiudere)
  function refit(G, s) {
    const N = ringN(s), used = new Set();
    DM.cityWalls(G, s).forEach(w => {
      const a = (Math.atan2(w.y - s.y, w.x - s.x) + 2 * Math.PI) % (2 * Math.PI);
      let i = Math.floor(a / (2 * Math.PI) * N) % N;
      while (used.has(i)) i = (i + 1) % N;
      used.add(i);
      const q = slotPts(s, i);
      Object.assign(w, { x1: q[0], y1: q[1], x2: q[2], y2: q[3], x: (q[0] + q[2]) / 2, y: (q[1] + q[3]) / 2, ci: i });
      if (isGate(G, q)) w.gate = true; else delete w.gate;
    });
  }
  DM.cityWallRefit = refit;
  // le mura seguono la città: chi la conquista le prende, se è distrutta crollano
  function syncWalls(G) {
    if (!G.walls) return;
    G.walls = G.walls.filter(w => {
      if (w.cw === undefined) return true;
      const s = DM.siteById(G, w.cw);
      if (!isCity(s)) return false;
      w.o = s.o; return true;
    });
  }
  DM.syncWalls = syncWalls;

  // ======== all'inizio del turno di o: Officina, Caserma, Porto e Aeroporto ========
  DM.cityTurn = function (G, o) {
    if (!on(G)) return '';
    syncWalls(G);
    const msgs = [];
    G.sites.filter(s => s.o === o && isCity(s)).forEach(s => {
      const n = DM.cityCount(G, s, 'officina');
      if (!n) return;
      let tot = 0;
      const fix = (z, add, mx) => { const d = Math.max(0, Math.min(add, mx - z.hp)); z.hp += d; tot += d; };
      fix(s, DM.OFF.city * n, DM.maxHp(s));
      const near = new Set(DM.roadLinked ? DM.roadLinked(G, s) : []);
      G.sites.filter(z => z !== s && z.o === o && (z.par === s.id || near.has(z))).forEach(z => fix(z, DM.OFF.other * n, DM.maxHp(z)));
      (G.walls || []).filter(w => w.o === o && (w.cw === s.id || DM.segD(s.x, s.y, w) < 1.5)).forEach(w => fix(w, DM.OFF.other * n, w.mx || DM.WALL.hp));
      if (tot > 0) msgs.push('🔧 ' + (n > 1 ? 'Le ' + n + ' Officine' : 'L’Officina') + ' di ' + nm(s) + ' ripar' + (n > 1 ? 'ano' : 'a') + ' ' + DM.fmtN(tot) + ' di vita.');
    });
    // 🪖 il riposo: le truppe di o vicine a una Caserma (sua o di un alleato)
    const cas = G.sites.filter(s => isCity(s) && DM.cityHas(G, s, 'caserma') && (s.o === o || (DM.allied && DM.allied(G, o, s.o))));
    let rested = 0;
    if (cas.length) G.units.filter(u => u.o === o && !u.carried && u.hp < maxU(u) && cas.some(s => Math.hypot(s.x - u.x, s.y - u.y) <= DM.CAS.near + 1e-9)).forEach(u => {
      u.hp = Math.min(maxU(u), u.hp + Math.ceil(maxU(u) * DM.CAS.heal)); rested++;
    });
    if (rested) msgs.push('🪖 Riposo in Caserma: ' + rested + (rested === 1 ? ' truppa recupera' : ' truppe recuperano') + ' vita.');
    // ⚓ ✈️ navi ferme nel Porto, aerei fermi nell'Aeroporto
    let docked = 0;
    G.units.filter(u => u.o === o && !u.carried && u.hp < maxU(u) && T()[u.t]).forEach(u => {
      const k = T()[u.t].kind === 'sea' ? 'porto' : T()[u.t].kind === 'air' ? 'aer' : '';
      if (!k || !G.sites.some(s => s.o === o && s.k === k && Math.hypot(s.x - u.x, s.y - u.y) <= DM.DOCK.near + 1e-9)) return;
      u.hp = Math.min(maxU(u), u.hp + Math.ceil(maxU(u) * DM.DOCK.heal)); docked++;
    });
    if (docked) msgs.push('⚓ ' + docked + (docked === 1 ? ' mezzo si ripara' : ' mezzi si riparano') + ' nel Porto o nell’Aeroporto.');
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    return on(G) ? (r || '') + DM.cityTurn(G, G.p) : r;
  };

  // 🪖 dalla città con la Caserma si schiera fino a 1,5 cm (invece di 1)
  const deploy0 = DM.deploy;
  DM.deploy = function (G, t, x, y) {
    const r = deploy0.apply(this, arguments);
    if (!on(G) || typeof r !== 'string' || !/^Troppo lontano/.test(r)) return r;
    const c = G.sites.find(s => isCity(s) && s.o === G.p && DM.cityHas(G, s, 'caserma') && Math.hypot(s.x - x, s.y - y) <= DM.CAS.spawn + 1e-9);
    if (!c) return r;
    const old = DM.SPAWN_R[c.k];
    DM.SPAWN_R[c.k] = Math.max(old || 1, DM.CAS.spawn);
    try { return deploy0.apply(this, arguments); } finally { DM.SPAWN_R[c.k] = old; }
  };

  // ======== i bot: Quartieri, Granai, Officina, Caserma, Mura e il Mercato ========
  DM.botCityMore = function (G, o, botCity) {
    if (!on(G) || G.p !== o) return;
    let acts = 0;
    const foes = G.units.filter(u => u.o !== o && !u.carried && !(DM.allied && DM.allied(G, o, u.o)));
    G.sites.filter(s => s.o === o && isCity(s)).forEach(s => {
      if (acts >= 2) return;
      const I = DM.foodInfo ? DM.foodInfo(G, s) : null;
      if (I && I.pop >= I.lim * .9 && botCity(G, s, 'quart')) { acts++; return; }
      if (I && I.giri >= 14 && DM.cityHas(G, s, 'mercato') && !DM.sellFood(G, s, 'resto').err) acts++;
      if (s.hp < DM.maxHp(s) * .8 && !DM.cityHas(G, s, 'officina') && botCity(G, s, 'officina')) { acts++; return; }
      if (s.k === 'cap' && G.round >= 10 && !DM.cityHas(G, s, 'caserma') && botCity(G, s, 'caserma')) { acts++; return; }
      if (I && I.pop > 5000 && DM.cityCount(G, s, 'granaio') === 1 && botCity(G, s, 'granaio')) { acts++; return; }
      const threat = foes.some(u => Math.hypot(u.x - s.x, u.y - s.y) < 6);
      if (threat && !DM.cityWalled(G, s) && s.inv.mon >= DM.ringCost(G, s) + 20000 && !DM.buildCityRing(G, s).err) acts++;
    });
  };
})(globalThis.DM = globalThis.DM || {});
