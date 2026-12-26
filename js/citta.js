// Damamondo – 🧪 👑 Regni: la seconda ondata della città (17 dicembre).
// 🔧 Officina (fino a 3 per città): ripara la città, gli edifici collegati e le mura; costruire in città costa il 20% in meno.
// 🪖 Caserma (1 per città): riposo delle truppe vicine (+10% di vita a giro) e schieramento fino a 1,5 cm.
// 📐 Ampliamento (nessun limite, ogni volta costa 5.000 in più): la zona della città +25%, +5.000 di vita.
// 🧱 Mura della città: pezzi piccoli sul confine della città (1.000 l'uno, 1.500 di vita). Fermano tutti, anche le tue
//    truppe: si passa solo dalle 🚪 Porte (le tue e quelle degli alleati). Chiuso l'anello, una Porta arriva da sola;
//    poi ogni pezzo diventa Porta gratis (750 di vita) o 🗼 Torre per 1.000 (3.000 di vita; nell'assedio ci sale una
//    truppa e tira il doppio più lontano). Nessun limite: solo i pezzi di mura. Con l'anello chiuso la città è «murata».
//    Dopo un Ampliamento o una forma nuova le mura vecchie restano dove sono (si vede la storia della città).
// ⚓ ✈️ 🛫 Navi ferme nel Porto e aerei fermi nell'Aeroporto o nell'hangar della Portaerei si riparano del 10% a giro.
// Le regole dei Quartieri, delle Dispense e del Mercato sono in js/regni.js.
(function (DM) {
  'use strict';
  const T = () => DM.TROOPS;
  const on = G => !!(G && G.regni && G.phase === 'play' && !G.bat);
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta');
  const nm = (G, s) => DM.siteCall(G, s);
  const maxU = u => u.mx || T()[u.t].hp;
  DM.OFF = { city: 500, other: 200 };                 // 🔧 riparazioni a giro, per ogni Officina
  DM.CAS = { heal: .1, near: 1, spawn: 1.5 };          // 🪖 riposo e schieramento
  DM.DOCK = { heal: .1, near: .3 };                    // ⚓ ✈️ nel Porto e nell'Aeroporto
  DM.AMP = { m: 25000, step: 5000, hp: 5000, r: [{ diamanti: 50, platino: 100 }, { diamanti: 50, argento: 200 }] };
  DM.CWALL = { m: 1000, hp: 1500, len: .1, snap: .12, gateHp: 750, towerM: 1000, towerHp: 3000 };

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
    retire(G, s);   // 🧱 le mura che c'erano restano dove sono (le mura vecchie): si costruisce intorno
    s.amp = (s.amp || 0) + 1;
    s.mx = (DM.maxHp0 || DM.maxHp)(s) + DM.AMP.hp; s.hp += DM.AMP.hp;
    return { msg: '📐 ' + nm(G, s) + ' si allarga: c’è più posto per costruire (' + Math.round(s.amp * 25) + '% in più) e +' + DM.fmtN(DM.AMP.hp) + ' di vita.' + (s.old && s.old.some(r => r.rg === curRg(s) - 1) ? ' 🧱 Le mura vecchie restano dove sono: il confine nuovo è più in là.' : '') + ' Il prossimo Ampliamento costa ' + DM.fmtN(DM.ampCost(G, s)[0].m) + ' soldi.' };
  };

  // ======== 🧱 le Mura della città ========
  // Gli anelli: quello di adesso (s.rg, sul confine della città) e quelli vecchi (s.old: dopo un Ampliamento o una
  // forma nuova le mura che c'erano restano dove sono, come le mura vecchie delle città vere; i buchi si possono ancora
  // chiudere). Ogni anello è diviso in pezzi lunghi circa 1 mm; agli angoli della forma il pezzo si spezza.
  const curRg = s => s.rg || 0;
  const ringOf = (G, s, rg) => {
    if (rg === undefined || rg === curRg(s)) return DM.cityOutline(G, s);
    const r = (s.old || []).find(q => q.rg === rg);
    return r ? (r.o || (r.o = { pts: r.p, brk: r.b || [] })) : null;
  };
  const SL = new WeakMap();
  function slotsOf(O) {
    if (!O) return [];
    if (SL.has(O)) return SL.get(O);
    const P = O.pts, n = P.length, out = [];
    const cor = O.brk && O.brk.length ? O.brk.slice().sort((a, b) => a - b) : [0];
    cor.forEach((c0, j) => {
      const c1 = cor.length === 1 ? c0 + n : cor[(j + 1) % cor.length] + (j + 1 === cor.length ? n : 0), R = [];
      for (let i = c0; i <= c1; i++) R.push(P[i % n]);
      const cum = [0];
      for (let i = 1; i < R.length; i++) cum.push(cum[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
      const L = cum[cum.length - 1], m = Math.max(1, Math.round(L / DM.CWALL.len));
      const at = t => { let i = 1; while (i < cum.length - 1 && cum[i] < t) i++; const u = (t - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * u]; };
      for (let k = 0; k < m; k++) { const a = at(L * k / m), b = at(L * (k + 1) / m); out.push([+a[0].toFixed(4), +a[1].toFixed(4), +b[0].toFixed(4), +b[1].toFixed(4)]); }
    });
    SL.set(O, out);
    return out;
  }
  const slotsFor = (G, s, rg) => slotsOf(ringOf(G, s, rg));
  const wet = (G, x, y) => { const b = DM.bAt(G, x, y); return !b || DM.WATER.includes(b); };
  const slotWet = (G, q) => wet(G, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
  const wRg = w => w.rg || 0;
  DM.cityWalls = (G, s) => (G.walls || []).filter(w => w.cw === s.id);
  DM.ringWalls = (G, s, rg) => DM.cityWalls(G, s).filter(w => wRg(w) === (rg === undefined ? curRg(s) : rg));
  DM.cityRings = (G, s) => [curRg(s)].concat((s.old || []).map(r => r.rg));
  DM.ringSlots = slotsFor;
  // il pezzo d'anello più vicino a (x, y), anche degli anelli vecchi: { s, rg, i, q, w } (in una tua città)
  DM.wallSlotAt = function (G, x, y) {
    let best = null, bd = DM.CWALL.snap;
    (G.sites || []).filter(z => isCity(z) && z.o === G.p && Math.hypot(x - z.x, y - z.y) < DM.cityR(z, G) * 1.2 + 1).forEach(z => {
      DM.cityRings(G, z).forEach(rg => slotsFor(G, z, rg).forEach((q, i) => {
        const d = DM.segD(x, y, { x1: q[0], y1: q[1], x2: q[2], y2: q[3] });
        if (d < bd) { bd = d; best = { s: z, rg, i, q }; }
      }));
    });
    if (best) best.w = DM.ringWalls(G, best.s, best.rg).find(w => w.ci === best.i) || null;
    return best;
  };
  DM.cityWallError = function (G, s, i, rg) {
    if (!on(G)) return 'Le mura della città ci sono solo in Regni.';
    if (!isCity(s) || s.o !== G.p) return 'Le mura vanno intorno a una tua Città o alla tua Capitale.';
    if (rg === undefined) rg = curRg(s);
    const q = slotsFor(G, s, rg)[i];
    if (!q) return 'Qui non c’è il giro delle mura.';
    if (DM.ringWalls(G, s, rg).some(w => w.ci === i)) return 'Qui il muro c’è già.';
    if (slotWet(G, q)) return 'Qui c’è l’acqua: dal mare i nemici a piedi non entrano lo stesso.';
    const fl = (G.fields || []).find(f => DM.FIELD[f.k] && !DM.FIELD[f.k].sea && DM.segNear(Object.assign({ w: DM.FIELD[f.k].w, h: DM.FIELD[f.k].h }, f), q, DM.FIELD[f.k].city ? .012 : .03));
    if (fl) return 'Qui c’è ' + (fl.k === 'campo' ? 'un Campo' : fl.k === 'all' ? 'un Allevamento' : DM.FIELD[fl.k].fem ? 'l’' + DM.FIELD[fl.k].name : 'il ' + DM.FIELD[fl.k].name) + ': spostalo o toglilo prima.';
    if (G.units.some(u => u.o !== G.p && !u.carried && DM.segD(u.x, u.y, { x1: q[0], y1: q[1], x2: q[2], y2: q[3] }) < .05)) return 'C’è un nemico proprio lì.';
    return '';
  };
  function addWall(G, s, i, rg) {
    const q = slotsFor(G, s, rg)[i];
    G.walls = G.walls || [];
    const id = G.walls.reduce((t, w) => Math.max(t, w.id), 0) + 1;
    const w = { id, o: s.o, x1: q[0], y1: q[1], x2: q[2], y2: q[3], x: (q[0] + q[2]) / 2, y: (q[1] + q[3]) / 2, hp: DM.CWALL.hp, mx: DM.CWALL.hp, up: false, cw: s.id, ci: i };
    if (rg) w.rg = rg;
    G.walls.push(w);
    return w;
  }
  // 🚪 chiuso l'anello, una Porta da sola: sulla strada che porta più lontano (se no verso il tuo edificio più vicino)
  const kindHp = w => w.gate ? DM.CWALL.gateHp : w.tower ? DM.CWALL.towerHp : DM.CWALL.hp;
  function setKind(w, k) {
    const fr = Math.max(0, Math.min(1, w.hp / (w.mx || kindHp(w))));
    delete w.gate; delete w.tower;
    if (k) w[k] = true;
    w.mx = kindHp(w); w.hp = Math.max(1, Math.round(fr * w.mx));
  }
  function autoGate(G, s, rg) {
    const W = DM.ringWalls(G, s, rg);
    if (!W.length || W.some(w => w.gate) || DM.ringMissing(G, s, rg).length) return null;
    const far = w => Math.max(-1, ...(G.roads || []).filter(r => (r.parts || [[r.x1, r.y1, r.x2, r.y2]]).some(p => DM.segCross(w.x1, w.y1, w.x2, w.y2, p[0], p[1], p[2], p[3])))
      .map(r => { const a = DM.siteById(G, r.a), b = DM.siteById(G, r.b), z = a && a.id !== s.id ? a : b; return z ? Math.hypot(z.x - s.x, z.y - s.y) : 0; }));
    let g = W.slice().sort((a, b) => far(b) - far(a))[0];
    if (far(g) < 0) {
      const z = G.sites.filter(q => q.o === s.o && q !== s && q.par !== s.id).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
      if (z) g = W.slice().sort((a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y))[0];
    }
    setKind(g, 'gate');
    return g;
  }
  DM.cityAutoGate = autoGate;
  const gateNote = g => g ? ' 🚪 Una Porta è arrivata da sola: le tue truppe escono ed entrano solo dalle Porte.' : '';
  const mineWall = (G, w) => { const s = w && w.cw !== undefined && DM.siteById(G, w.cw); return on(G) && s && s.o === G.p ? s : null; };
  DM.cityWallGate = function (G, w) {
    const s = mineWall(G, w);
    if (!s) return { err: 'Tocca un pezzo di mura di una tua città.' };
    if (w.gate) return { err: 'È già una Porta.' };
    if (w.tower) return { err: 'È una Torre: abbattila e rimetti il pezzo di mura.' };
    setKind(w, 'gate');
    return { msg: '🚪 Porta fatta (gratis): da qui passano le tue truppe e quelle degli alleati. Vita ' + DM.fmtN(w.hp) + ' su ' + DM.fmtN(w.mx) + '.' };
  };
  DM.cityWallPlain = function (G, w) {
    const s = mineWall(G, w);
    if (!s || !w.gate) return { err: 'Tocca una Porta di una tua città.' };
    setKind(w, null);
    return { msg: '🧱 La Porta torna un pezzo di mura (gratis).' + (DM.ringWalls(G, s).some(z => z.gate) ? '' : ' Attenzione: questa città non ha più Porte, le tue truppe non escono e non entrano.') };
  };
  DM.cityWallTower = function (G, w) {
    const s = mineWall(G, w);
    if (!s) return { err: 'Tocca un pezzo di mura di una tua città.' };
    if (w.tower) return { err: 'È già una Torre.' };
    if (w.gate) return { err: 'È una Porta: prima falla tornare un pezzo di mura.' };
    if (!DM.pay(invsOf(G, s), [{ m: DM.CWALL.towerM, r: {} }])) return { err: 'Servono ' + DM.fmtN(DM.CWALL.towerM) + ' soldi in questa città (o negli edifici collegati).' };
    setKind(w, 'tower');
    return { msg: '🗼 Torre fatta (' + DM.fmtN(DM.CWALL.towerM) + ' soldi): vita ' + DM.fmtN(w.hp) + ' su ' + DM.fmtN(w.mx) + '. Nell’assedio ci sale una tua truppa e tira il doppio più lontano.' };
  };
  // le mura della città fermano tutti: si passa solo dalle Porte tue o degli alleati (solo in Regni, fuori dalla Battaglia)
  const blk0 = DM.wallBlocker;
  DM.wallBlocker = function (G, o, ax, ay, bx, by) {
    if (!on(G)) return blk0.apply(this, arguments);
    return (G.walls || []).find(w => (w.cw === undefined ? w.o !== o : !(w.gate && (w.o === o || (DM.allied && DM.allied(G, o, w.o))))) && DM.segCross(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2)) || null;
  };
  // fermati dalle tue mura: la truppa va da sola alla Porta più comoda e passa di lì
  const ps0 = DM.planStraight;
  DM.planStraight = function (G, us, tx, ty, budget) {
    const r = ps0.apply(this, arguments);
    if (!on(G) || !r.wall || r.wall.cw === undefined) return r;
    const o = us[0].o, ok = w => w.gate && w.cw === r.wall.cw && (w.o === o || (DM.allied && DM.allied(G, o, w.o)));
    const gates = (G.walls || []).filter(ok);
    if (!gates.length) return r;
    const mx = us.reduce((t, u) => t + u.x, 0) / us.length, my = us.reduce((t, u) => t + u.y, 0) / us.length;
    const seg = (a, b, free) => {
      const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / .05));
      let c = 0;
      for (let q = 0; q < n; q++) {
        const f = (q + .5) / n, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
        let v = Infinity; for (const u of us) v = Math.min(v, DM.speedAt(G, u, x, y));
        if (!(v > 0)) return Infinity;
        c += (L / n) / v;
      }
      return !free && DM.wallBlocker(G, o, a.x, a.y, b.x, b.y) ? Infinity : c;
    };
    let best = null;
    gates.forEach(g => {
      const dx = g.x2 - g.x1, dy = g.y2 - g.y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const sd = Math.sign(nx * (mx - g.x) + ny * (my - g.y)) || 1, e = .04;
      const pts = [{ x: mx, y: my }, { x: g.x + nx * e * sd, y: g.y + ny * e * sd }, { x: g.x - nx * e * sd, y: g.y - ny * e * sd }, { x: tx, y: ty }];
      const cs = [seg(pts[0], pts[1]), seg(pts[1], pts[2], true), seg(pts[2], pts[3])], tot = cs[0] + cs[1] + cs[2];
      if (tot < Infinity && (!best || tot < best.tot)) best = { pts, cs, tot };
    });
    if (!best) return r;
    let left = budget !== undefined ? budget : 1;
    const out = [best.pts[0]];
    for (let i = 1; i < 4; i++) {
      const a = best.pts[i - 1], b = best.pts[i], c = best.cs[i - 1];
      if (c <= left) { left -= c; out.push(b); continue; }
      const k = left / c;
      out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }); left = 0;
      break;
    }
    const end = out[out.length - 1];
    if (Math.hypot(end.x - mx, end.y - my) < .05) return r;
    return { dx: end.x - mx, dy: end.y - my, left, path: out, around: true, partial: Math.hypot(end.x - tx, end.y - ty) > .05 };
  };

  const ringWord = (s, rg) => rg === curRg(s) ? 'L’anello' : 'L’anello vecchio';
  DM.buildCityWall = function (G, s, i, rg) {
    if (rg === undefined) rg = curRg(s);
    const e = DM.cityWallError(G, s, i, rg);
    if (e) return { err: e };
    if (!DM.pay(invsOf(G, s), [{ m: DM.CWALL.m, r: {} }])) return { err: 'Servono ' + DM.fmtN(DM.CWALL.m) + ' soldi in questa città (o negli edifici collegati).' };
    const w = addWall(G, s, i, rg), miss = DM.ringMissing(G, s, rg).length;
    const g = autoGate(G, s, rg);
    return { w, msg: '🧱 Pezzo di mura costruito (' + DM.fmtN(DM.CWALL.m) + ' soldi).' + (!miss ? ' 🏰 ' + ringWord(s, rg) + ' è chiuso' + (rg === curRg(s) ? ': ' + nm(G, s) + ' è murata!' : '.') + gateNote(g) : ' Mancano ' + miss + ' pezzi per chiudere ' + ringWord(s, rg).toLowerCase() + '.') };
  };
  // i pezzi che mancano per chiudere un anello (l'acqua conta come chiusa)
  DM.ringMissing = (G, s, rg) => { if (rg === undefined) rg = curRg(s); const have = new Set(DM.ringWalls(G, s, rg).map(w => w.ci)), out = []; slotsFor(G, s, rg).forEach((q, i) => { if (!have.has(i) && !slotWet(G, q)) out.push(i); }); return out; };
  DM.cityWalled = (G, s) => isCity(s) && DM.ringWalls(G, s).length > 0 && DM.ringMissing(G, s).length === 0;
  DM.ringCost = (G, s, rg) => DM.ringMissing(G, s, rg).length * DM.CWALL.m;
  DM.buildCityRing = function (G, s, rg) {
    if (!on(G)) return { err: 'Le mura della città ci sono solo in Regni.' };
    if (!isCity(s) || s.o !== G.p) return { err: 'Le mura vanno intorno a una tua Città o alla tua Capitale.' };
    if (rg === undefined) rg = curRg(s);
    const list = DM.ringMissing(G, s, rg).filter(i => !DM.cityWallError(G, s, i, rg));
    if (!list.length) return { err: DM.ringMissing(G, s, rg).length ? 'Dove mancano i pezzi c’è un nemico, un Campo o un edificio: liberali prima.' : 'L’anello è già chiuso.' };
    const m = list.length * DM.CWALL.m;
    if (!DM.pay(invsOf(G, s), [{ m, r: {} }])) return { err: 'Per chiudere l’anello servono ' + DM.fmtN(m) + ' soldi (' + list.length + ' pezzi da ' + DM.fmtN(DM.CWALL.m) + ') in questa città o negli edifici collegati.' };
    const ws = list.map(i => addWall(G, s, i, rg)), miss = DM.ringMissing(G, s, rg).length, g = autoGate(G, s, rg);
    return { msg: '🧱 ' + ws.length + ' pezzi di mura per ' + DM.fmtN(m) + ' soldi.' + (!miss ? ' 🏰 ' + ringWord(s, rg) + ' è chiuso' + (rg === curRg(s) ? ': ' + nm(G, s) + ' è murata!' : '.') + gateNote(g) : ' Ne mancano ancora ' + miss + ' (c’è un nemico, un Campo o un edificio).') };
  };
  // 🔨 abbattere un pezzo di mura della tua città: gratis
  DM.razeCityWall = function (G, w) {
    if (!on(G)) return { err: 'Le mura della città ci sono solo in Regni.' };
    const s = w && DM.siteById(G, w.cw);
    if (!s || s.o !== G.p) return { err: 'Puoi abbattere solo le mura delle tue città.' };
    G.walls = G.walls.filter(z => z !== w);
    if (wRg(w) !== curRg(s) && !DM.ringWalls(G, s, wRg(w)).length) s.old = (s.old || []).filter(r => r.rg !== wRg(w));   // l'anello vecchio è sparito
    if (s.old && !s.old.length) delete s.old;
    return { msg: '🔨 ' + (w.gate ? 'Porta abbattuta' : w.tower ? 'Torre abbattuta' : 'Pezzo di mura abbattuto') + ' (gratis).' };
  };
  // dopo un Ampliamento o una forma nuova: l'anello di adesso diventa un anello vecchio (se ha almeno un pezzo)
  function retire(G, s, O) {
    if (!DM.ringWalls(G, s).length) return;
    O = O || DM.cityOutline(G, s); const rg = curRg(s);
    s.old = (s.old || []).concat([{ rg, p: O.pts.map(p => [p[0], p[1]]), b: (O.brk || []).slice() }]);
    s.rg = Math.max(rg, ...s.old.map(r => r.rg)) + 1;
  }
  DM.cityWallsRetire = retire;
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

  // una truppa che si riposa già in Caserma, nel Porto o nell'Aeroporto (il cibo non si somma, js/regni.js)
  const hasCas = s => isCity(s) || s.k === 'acc';
  // 🛫 nell'hangar della Portaerei (come in un Aeroporto)
  const inHangar = (G, u) => { if (!u.carried || !u.hg) return false; const c = DM.unitById(G, u.carried); return !!(c && T()[c.t] && T()[c.t].hangar); };
  DM.restsHere = function (G, u) {
    if (inHangar(G, u)) return true;
    if (G.sites.some(s => hasCas(s) && DM.cityHas(G, s, 'caserma') && (s.o === u.o || (DM.allied && DM.allied(G, u.o, s.o))) && Math.hypot(s.x - u.x, s.y - u.y) <= DM.CAS.near + 1e-9)) return true;
    const kd = (T()[u.t] || {}).kind, k = kd === 'sea' ? 'porto' : kd === 'air' ? 'aer' : '';
    return !!k && G.sites.some(s => s.o === u.o && s.k === k && Math.hypot(s.x - u.x, s.y - u.y) <= DM.DOCK.near + 1e-9);
  };

  // ======== all'inizio del turno di o: Officina, Caserma, Porto e Aeroporto ========
  DM.cityTurn = function (G, o) {
    if (!on(G)) return '';
    syncWalls(G);
    const msgs = [];
    G.sites.filter(s => s.o === o && isCity(s)).forEach(s => {
      const n = DM.cityCount(G, s, 'officina');
      if (!n) return;
      let tot = 0;
      const wm = DM.workMul ? DM.workMul(G, s) : 1;   // 😀 😠 i Lavoratori della città (js/contenti.js)
      const fix = (z, add, mx) => { const d = Math.max(0, Math.min(Math.round(add * wm), mx - z.hp)); z.hp += d; tot += d; };
      fix(s, DM.OFF.city * n, DM.maxHp(s));
      const near = new Set(DM.roadLinked ? DM.roadLinked(G, s) : []);
      G.sites.filter(z => z !== s && z.o === o && (z.par === s.id || near.has(z))).forEach(z => fix(z, DM.OFF.other * n, DM.maxHp(z)));
      (G.walls || []).filter(w => w.o === o && (w.cw === s.id || DM.segD(s.x, s.y, w) < 1.5)).forEach(w => fix(w, DM.OFF.other * n, w.mx || DM.WALL.hp));
      if (tot > 0) msgs.push('🔧 ' + (n > 1 ? 'Le ' + n + ' Officine' : 'L’Officina') + ' di ' + nm(G, s) + ' ripar' + (n > 1 ? 'ano' : 'a') + ' ' + DM.fmtN(tot) + ' di vita.');
    });
    // 🪖 il riposo: le truppe di o vicine a una Caserma (sua o di un alleato; anche in un Accampamento)
    const cas = G.sites.filter(s => hasCas(s) && DM.cityHas(G, s, 'caserma') && (s.o === o || (DM.allied && DM.allied(G, o, s.o))));
    let rested = 0;
    if (cas.length) G.units.filter(u => u.o === o && !u.carried && u.hp < maxU(u) && cas.some(s => Math.hypot(s.x - u.x, s.y - u.y) <= DM.CAS.near + 1e-9)).forEach(u => {
      u.hp = Math.min(maxU(u), u.hp + Math.ceil(maxU(u) * DM.CAS.heal)); rested++;
    });
    if (rested) msgs.push('🪖 Riposo in Caserma: ' + rested + (rested === 1 ? ' truppa recupera' : ' truppe recuperano') + ' vita.');
    // ⚓ ✈️ navi ferme nel Porto, aerei fermi nell'Aeroporto
    let docked = 0, hang = 0;
    G.units.filter(u => u.o === o && u.hp < maxU(u) && T()[u.t] && inHangar(G, u)).forEach(u => { u.hp = Math.min(maxU(u), u.hp + Math.ceil(maxU(u) * DM.DOCK.heal)); hang++; });
    G.units.filter(u => u.o === o && !u.carried && u.hp < maxU(u) && T()[u.t]).forEach(u => {
      const k = T()[u.t].kind === 'sea' ? 'porto' : T()[u.t].kind === 'air' ? 'aer' : '';
      if (!k || !G.sites.some(s => s.o === o && s.k === k && Math.hypot(s.x - u.x, s.y - u.y) <= DM.DOCK.near + 1e-9)) return;
      u.hp = Math.min(maxU(u), u.hp + Math.ceil(maxU(u) * DM.DOCK.heal)); docked++;
    });
    if (docked) msgs.push('⚓ ' + docked + (docked === 1 ? ' mezzo si ripara' : ' mezzi si riparano') + ' nel Porto o nell’Aeroporto.');
    if (hang) msgs.push('🛫 ' + hang + (hang === 1 ? ' aereo si ripara' : ' aerei si riparano') + ' nell’hangar della Portaerei.');
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = endTurn0.apply(this, arguments);
    if (on(G)) DM.tellOnly(G, G.p, DM.cityTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };

  // 🪖 dalla città con la Caserma si schiera fino a 1,5 cm (invece di 1)
  const deploy0 = DM.deploy;
  DM.deploy = function (G, t, x, y) {
    const r = deploy0.apply(this, arguments);
    if (!on(G) || typeof r !== 'string' || !/^Troppo lontano/.test(r)) return r;
    const c = G.sites.find(s => hasCas(s) && s.o === G.p && DM.cityHas(G, s, 'caserma') && Math.hypot(s.x - x, s.y - y) <= DM.CAS.spawn + 1e-9);
    if (!c) return r;
    const old = DM.SPAWN_R[c.k];
    DM.SPAWN_R[c.k] = Math.max(old || 1, DM.CAS.spawn);
    try { return deploy0.apply(this, arguments); } finally { DM.SPAWN_R[c.k] = old; }
  };

  // ======== i bot: Quartieri, Dispense, Officina, Caserma, Mura e il Mercato ========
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
      if (threat && !DM.cityWalled(G, s) && !(DM.rsOfCity && DM.rsOfCity(G, s)) && s.inv.mon >= DM.ringCost(G, s) + 20000 && !DM.buildCityRing(G, s).err) acts++;
    });
  };
})(globalThis.DM = globalThis.DM || {});
