// Damamondo – la Battaglia (🧪 Laboratorio): due o più eserciti uno contro l'altro, senza economia.
// Si sceglie in Nuova partita (Tipo di partita: Battaglia) nelle epoche e in Damamondo, non nel Classico e con gli zombi.
//  - La grandezza decide i punti, la mappa e il limite di mosse e spari: piccola 50 punti, 1 foglio (30 × 21 cm), 10;
//    media 100 punti, 4 fogli (60 × 42), 20; grande 200 punti, 9 fogli (90 × 63), 40 (in scala con i punti).
//  - I giri si scelgono in Nuova partita: Pochi, Normali (60, 80, 100), Tanti o Senza limite.
//  - «Schiera da solo» (DM.battleAutoDeploy) per fare prima lo schieramento.
//  - Il movimento (punto 2): niente eserciti, ogni truppa una mossa; ogni truppa occupa un cerchio (fanteria 0,6 cm, cavalleria 0,8,
//    truppe grandi e navi 1): non ci si sovrappone e non si passa in mezzo ai nemici (in mezzo ai propri sì, senza fermarsi sopra).
//  - La visuale: boschi e colline bloccano la vista e i tiri dritti; da una collina si vede sopra boschi e colline, dalla cima tutto;
//    chi vola vede sopra tutto. Chi tira a parabola tira sopra, a danno pieno, se il bersaglio lo vede una qualsiasi tua truppa.
//    Nei boschi si resta nascosti finché un nemico non arriva a 2 cm (o finché non si spara). Quello che le tue truppe non vedono è in ombra.
//  - Le truppe si comprano con i punti: il prezzo è il costo della truppa diviso quello della truppa base (il Soldato, il Fante…),
//    arrotondato, almeno 1. Il Drago del Medioevo vale 35. Niente Carri e navi da carico, niente Arieti (servono contro le mura).
//  - Schieramento: a turno ognuno compra e mette le truppe nella sua zona di partenza (una striscia di 3 cm lungo il suo bordo);
//    le truppe degli altri non si vedono finché la battaglia non comincia. I punti che avanzano sono i rinforzi: si comprano
//    durante la battaglia ed entrano dalla zona di partenza (in quel turno non si muovono e non sparano).
//  - Perde chi non ha più truppe (in campo e in riserva) né punti per comprarne; allo scadere dei giri vince chi ha più punti in campo.
// La battaglia sta in G.bat ({ k: grandezza, dep: schieramento in corso, sides: il bordo di ognuno }) e in G.map.opts.bat (la mappa).
(function (DM) {
  'use strict';
  const T = () => DM.TROOPS;
  DM.BATTLE_SIZES = {
    piccola: { name: 'Piccola', pts: 50, sz: 30, lim: 10, rounds: 60 },
    media: { name: 'Media', pts: 100, sz: 60, lim: 20, rounds: 80, gap: 20 },
    grande: { name: 'Grande', pts: 200, sz: 90, lim: 40, rounds: 100, gap: 26 }
  };
  // i giri: si scelgono in Nuova partita (Pochi, Normali, Tanti, Senza limite); 0 = senza limite
  DM.BATTLE_ROUNDS = { pochi: { name: 'Pochi', f: .5 }, normali: { name: 'Normali', f: 1 }, tanti: { name: 'Tanti', f: 1.5 }, senza: { name: 'Senza limite', f: 0 } };
  DM.battleRounds = (k, giri) => { const S = DM.BATTLE_SIZES[k] || DM.BATTLE_SIZES.piccola, R = DM.BATTLE_ROUNDS[giri] || DM.BATTLE_ROUNDS.normali; return Math.round(S.rounds * R.f); };
  DM.BATTLE_MODES = ['normale', 'antica', 'medioevo', 'polvere'];   // dove c'è la Battaglia (non nel Classico, con gli zombi e negli scenari)
  DM.BATTLE_MAX_PLAYERS = 4;
  DM.BATTLE_ZONE = 3;          // la zona di partenza: 3 cm dal bordo
  const NO_BATTLE = 'CXA';     // Carri, navi da carico e Aereo Carro: senza economia non servono
  const FIXED = { medioevo: { E: 35, F: 2 } };   // prezzi decisi a mano (il Drago; il Balestriere, che vale due Fanti)
  // le macchine da guerra che tirano lontano (Catapulta, Trabucco, Cannone): in Battaglia una ogni 50 punti, e sulle colline
  // non tirano più lontano. (Decisi insieme il 27 dicembre: 2 o più vincevano quasi sempre. Nell'Assedio il limite non c'è.)
  DM.BATTLE_MACHINE_PTS = 50;
  DM.isMachine = t => !!T()[t] && T()[t].kind === 'land' && !!T()[t].siege && !T()[t].siegeOnly && T()[t].range > 1;
  DM.battleMachines = G => Math.floor(DM.battleSize(G).pts / DM.BATTLE_MACHINE_PTS);
  // il raduno dei bot (js/bot.js): quanta parte dell'esercito, entro quanti cm dal tiro nemico, quanti giri si aspetta, quanto può stare
  // avanti chi marcia (cm), per quanti giri si continua la carica. (Misurato: vince circa 6-8 volte su 10 contro i bot di prima.)
  DM.BATTLE_MUSTER = { part: .6, slack: 2, wait: 6, lead: 1, keep: 3 };
  // la cavalleria (Cavaliere, Cavaliere in armatura, Ussaro) fa danno doppio a chi tira da lontano e alle macchine da guerra,
  // in Battaglia e nell'Assedio (non nelle Battaglie storiche, che hanno le loro regole)
  DM.isCavalry = t => { const u = T()[t]; return !!u && (!!u.cav || (!!u.melee && !u.siege && !!u.land && u.land.P >= 2.5)); };
  DM.cavMul = (G, a, t) => { if (!G.bat || G.bat.hist || !DM.isCavalry(a.t)) return 1; const u = T()[t.t]; return u && u.kind === 'land' && (u.siege || (!u.melee && u.dmg > 0 && u.range > .5)) ? 2 : 1; };
  const SIDE_NAME = ['sinistro', 'destro', 'in alto', 'in basso'];

  DM.isBattle = G => !!(G && G.bat);
  DM.battleSize = G => DM.BATTLE_SIZES[(G && G.bat && G.bat.k) || 'piccola'];
  DM.battleDeploying = G => !!(G && G.bat && G.bat.dep);

  // ---- il prezzo in punti ----
  DM.battlePrice = function (t) {
    const f = FIXED[DM.mode] && FIXED[DM.mode][t];
    if (f) return f;
    const c = DM.COST[t], b = DM.COST.S;
    return c && b ? Math.max(1, Math.round(c[0].m / b[0].m)) : 0;
  };
  // le truppe che si comprano in questa battaglia (le navi solo se nella mappa c'è acqua per loro)
  DM.battleKeys = function (G) {
    return DM.TROOP_KEYS.split('').filter(t => DM.COST[t] && T()[t] && !NO_BATTLE.includes(t) && !T()[t].siegeOnly && !(DM.banned && DM.banned(G, t)) &&
      (T()[t].kind !== 'sea' || (G.bat && (G.bat.water || []).length)));
  };
  DM.battleCheapest = G => Math.min(...DM.battleKeys(G).map(DM.battlePrice));

  // ---- la zona di partenza: una striscia lungo il bordo (sinistra, destra, in alto, in basso) ----
  // (nella media e nella grande le zone sono più vicine al centro: tra l'una e l'altra restano DM.BATTLE_SIZES[k].gap cm)
  DM.battleZones = function (G, o) {
    const z = DM.BATTLE_ZONE, W = DM.W, H = DM.H, s = G.bat.sides[o], gap = (DM.BATTLE_SIZES[G.bat.k] || {}).gap;
    if (!gap) return [[{ x0: 0, y0: 0, x1: z, y1: H }, { x0: W - z, y0: 0, x1: W, y1: H }, { x0: z, y0: 0, x1: W - z, y1: z }, { x0: z, y0: H - z, x1: W - z, y1: H }][s]];
    const g = gap / 2, cx = W / 2, cy = H / 2, four = G.np > 2;   // con 3 o 4 giocatori le zone fanno una cornice intorno al centro
    const ya = four ? Math.max(0, cy - g - z) : 0, yb = four ? Math.min(H, cy + g + z) : H;
    return [[{ x0: cx - g - z, y0: ya, x1: cx - g, y1: yb }, { x0: cx + g, y0: ya, x1: cx + g + z, y1: yb },
      { x0: cx - g, y0: Math.max(0, cy - g - z), x1: cx + g, y1: cy - g }, { x0: cx - g, y0: cy + g, x1: cx + g, y1: Math.min(H, cy + g + z) }][s]];
  };
  DM.battleZone = (G, o) => DM.battleZones(G, o)[0];
  DM.inBattleZone = (G, o, x, y) => DM.battleZones(G, o).some(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
  DM.battleSideName = (G, o) => SIDE_NAME[G.bat.sides[o]];
  DM.battleZoneHint = (G, o) => 'la striscia colorata sul lato ' + DM.battleSideName(G, o);   // (l'Assedio la cambia: js/siege.js)

  // ---- la preparazione: punti a tutti, ponti sul fiume, si comincia a schierare ----
  DM.battleSetup = function (G, k) {
    const S = DM.BATTLE_SIZES[k] || DM.BATTLE_SIZES.piccola;
    G.bat = { k: DM.BATTLE_SIZES[k] ? k : 'piccola', dep: true, sides: Array.from({ length: G.np }, (_, i) => i), rounds: DM.battleRounds(k, G.map && G.map.opts && G.map.opts.giri) };
    for (let o = 0; o < G.np; o++) G.players[o] = { kit: 0, sold: '', out: false, noCap: false, dice: 0, res: {}, pts: S.pts };
    // i ponti già fatti sul fiume (di livello 2: ci passano tutti)
    (G.map.bat ? G.map.bat.bridges : []).forEach(([x1, y1, x2, y2]) => {
      const pl = DM.bridgePlan(G, x1, y1, x2, y2, 2);
      if (pl.err) return;
      const br = { o: -1, x: (pl.a[0] + pl.b[0]) / 2, y: (pl.a[1] + pl.b[1]) / 2, x1: pl.a[0], y1: pl.a[1], x2: pl.b[0], y2: pl.b[1], lv: 2, hp: DM.BRIDGE_HP[2] };
      DM.bridgeId(G, br); G.bridges.push(br);
    });
    // dove possono stare le navi: l'acqua dentro le zone di partenza
    G.bat.water = G.players.map((q, o) => DM.battleZones(G, o).some(r => { for (let y = r.y0 + .25; y < r.y1; y += .5) for (let x = r.x0 + .25; x < r.x1; x += .5) if (DM.WATER.includes(DM.bAt(G, x, y))) return true; return false; }) ? o : -1).filter(o => o >= 0);
    G.phase = 'play'; G.p = 0; G.round = 1;
    return '';
  };

  // ---- il negozio a punti ----
  const count = (G, o, t) => G.units.filter(u => u.o === o && u.t === t).length + (G.players[o].res[t] || 0);
  DM.battleBuyError = function (G, t) {
    const q = DM.cur(G);
    if (!G.bat || G.phase !== 'play') return 'Qui non si comprano truppe con i punti.';
    if (!DM.battleKeys(G).includes(t)) return 'In questa battaglia non c’è ' + DM.trName(t) + '.';
    if (T()[t].kind === 'sea' && !(G.bat.water || []).includes(G.p)) return 'Nella tua zona di partenza non c’è acqua per le navi.';
    if (T()[t].max && count(G, G.p, t) >= T()[t].max) return 'Puoi avere un solo ' + DM.trName(t) + '.';
    if (DM.isMachine(t) && !G.bat.siege && !G.bat.hist) {
      const n = DM.battleMachines(G);
      if (DM.TROOP_KEYS.split('').filter(DM.isMachine).reduce((a, k) => a + count(G, G.p, k), 0) >= n) return 'In questa battaglia puoi avere al massimo ' + n + (n === 1 ? ' macchina' : ' macchine') + ' da guerra (una ogni ' + DM.BATTLE_MACHINE_PTS + ' punti).';
    }
    const pr = DM.battlePrice(t);
    if ((q.pts || 0) < pr) return 'Non hai abbastanza punti: ' + DM.trName(t) + ' ne costa ' + pr + ', ne hai ' + (q.pts || 0) + '.';
    return '';
  };
  DM.battleBuy = function (G, t) {
    const e = DM.battleBuyError(G, t);
    if (e) return e;
    const q = DM.cur(G), pr = DM.battlePrice(t);
    q.pts -= pr; q.res[t] = (q.res[t] || 0) + 1;
    return DM.trName(t) + ' ' + DM.agr(t, G.p, 'comprat') + ' (' + pr + (pr === 1 ? ' punto' : ' punti') + '): va nella riserva. Ti restano ' + q.pts + (q.pts === 1 ? ' punto.' : ' punti.');
  };
  // durante lo schieramento una truppa ancora in riserva si può ridare indietro (tornano i punti)
  DM.battleRefund = function (G, t) {
    const q = DM.cur(G);
    if (!G.bat || !G.bat.dep) return 'Le truppe si ridanno indietro solo durante lo schieramento.';
    if (!(q.res[t] > 0)) return 'Non hai ' + DM.trName(t) + ' in riserva.';
    q.res[t]--; q.pts += DM.battlePrice(t);
    return DM.trName(t) + ' ridato indietro: ti restano ' + q.pts + (q.pts === 1 ? ' punto.' : ' punti.');
  };
  // durante lo schieramento una truppa già messa torna nella riserva
  DM.battleTake = function (G, u) {
    if (!G.bat || !G.bat.dep) return 'Le truppe si tolgono dal campo solo durante lo schieramento.';
    if (!u || u.o !== G.p || !G.units.includes(u)) return 'Puoi togliere solo le tue truppe.';
    const q = DM.cur(G), on = G.units.filter(v => v.carried === u.id);   // chi è a bordo torna nella riserva con lui
    G.units = G.units.filter(v => v !== u && v.carried !== u.id);
    [u].concat(on).forEach(v => { q.res[v.t] = (q.res[v.t] || 0) + 1; });
    return DM.trName(u.t) + ' ' + DM.agr(u.t, G.p, 'tornat') + ' nella riserva' + (on.length ? ', con chi era a bordo (' + DM.composition(on) + ').' : '.');
  };

  // ---- schierare: nella tua zona di partenza (prima della battaglia e con i rinforzi) ----
  const deploy0 = DM.deploy;
  DM.deploy = function (G, t, x, y) {
    if (!G.bat) return deploy0(G, t, x, y);
    const q = DM.cur(G);
    if (!(q.res[t] > 0)) return 'Non hai ' + DM.trName(t) + ' in riserva.';
    if (!DM.inBattleZone(G, G.p, x, y)) return 'Le truppe si mettono solo nella tua zona di partenza: ' + DM.battleZoneHint(G, G.p) + '.';
    if (!DM.canStand(G, t, x, y)) return 'Terreno non valido per ' + DM.trName(t) + '.';
    if (T()[t].kind === 'air' && 'ZI'.includes(DM.bAt(G, x, y))) return 'Le truppe aeree non possono atterrare su Lavico o Banchisa.';
    const near = DM.battleCrowd(G, t, G.p, x, y);
    if (near) return 'Troppo vicino a ' + DM.trName(near.t, near.o) + ': ogni truppa occupa un cerchio (' + DM.trName(t) + ' ' + DM.fmtCm(DM.footprint(t)) + ' cm, ' + DM.trName(near.t, near.o) + ' ' + DM.fmtCm(DM.footprint(near.t)) + ' cm).';
    const u = DM.addUnit(G, t, G.p, x, y);
    q.res[t]--;
    if (!G.bat.dep) { u.m = true; u.s = true; u.rf = true; }   // i rinforzi: in questo turno arrivano e basta
    return DM.trName(t) + ' ' + DM.agr(t, G.p, 'schierat') + (G.bat.dep ? '.' : ': è un rinforzo, si muove e spara dal prossimo turno.');
  };

  // ---- durante lo schieramento niente mosse e niente spari ----
  const DEP = 'Prima si schierano le truppe: la battaglia comincia quando tutti hanno premuto «Pronto».';
  const wrapErr = name => { const f = DM[name]; if (f) DM[name] = function (G) { return G && G.bat && G.bat.dep ? DEP : f.apply(this, arguments); }; };
  ['moveUnit', 'shootError', 'healError', 'pickError'].forEach(wrapErr);   // salire e scendere dai veicoli invece si può già

  // ---- in battaglia non ci sono territori da conquistare, e il Drago combatte anche senza Mago (non c'è la Tana) ----
  const noBat = (name, empty) => { const f = DM[name]; if (f) DM[name] = function (G) { return G && G.bat ? empty() : f.apply(this, arguments); }; };
  noBat('claim', () => []); noBat('conquer', () => ''); noBat('conquestTick', () => '');
  noBat('dragonControl', () => ''); noBat('dragonTurn', () => '');

  // durante lo schieramento le truppe degli altri non si vedono (e non si toccano)
  // poi si vede solo quello che vedono le proprie truppe (vedi «la visuale», più giù)
  const hidden0 = DM.hiddenFrom;
  DM.hiddenFrom = function (G, u, p) {
    if (G && G.bat && G.phase === 'play' && u.o !== p) {
      if (G.bat.dep) return true;
      if (!(DM.allied && DM.allied(G, u.o, p)) && !DM.battleSees(G, p).has(u.carried || u.id)) return true;
    }
    return hidden0.apply(this, arguments);
  };

  // ======== il movimento in battaglia (punto 2) ========
  // niente eserciti: ogni truppa si muove da sola
  const army0 = DM.formArmy;
  DM.formArmy = function (G) {
    if (G && G.bat) return { err: G.bat.dep ? DEP : 'In Battaglia non ci sono eserciti: ogni truppa si muove da sola.' };
    return army0.apply(this, arguments);
  };
  // l'ingombro: il cerchio che una truppa occupa sul campo (diametro, in cm)
  const fpMemo = {};
  DM.footprint = function (t) {
    const k = DM.mode + t;
    if (fpMemo[k] === undefined) {
      const a = T()[t];
      fpMemo[k] = !a ? .6 : a.kind !== 'land' || a.hp >= 500 || a.siege || a.mech ? 1 : a.cav || (a.melee && a.land && a.land.P >= 2.5) ? .8 : .6;
    }
    return fpMemo[k];
  };
  // ---- il danno ad area (Battaglia e Assedio): Catapulta, Trabucco, Cannone e Drago ----
  // oltre al bersaglio, metà danno alle truppe nemiche nell'area (basta che il loro cerchio la tocchi); le proprie truppe mai.
  // area.r: un cerchio di raggio r intorno al bersaglio; area.len × area.w: l'ovale del Cannone, che parte dal bersaglio e va avanti nella direzione del tiro
  DM.areaHits = function (G, u, lead) {
    const a = T()[u.t] && T()[u.t].area;
    if (!G.bat || !a || !lead) return [];
    const d = Math.hypot(lead.x - u.x, lead.y - u.y) || 1, dx = (lead.x - u.x) / d, dy = (lead.y - u.y) / d;
    const cx = lead.x + dx * (a.len ? a.len / 2 - .3 : 0), cy = lead.y + dy * (a.len ? a.len / 2 - .3 : 0);   // (il bersaglio sta in cima all'ovale)
    return G.units.filter(v => v !== lead && v.hp > 0 && !v.carried && !friend(G, u.o, v.o) && DM.canHit(u, v) && (() => {
      const fr = DM.footprint(v.t) / 2, px = v.x - cx, py = v.y - cy;
      if (!a.len) return Math.hypot(px, py) <= a.r + fr + 1e-9;
      const al = px * dx + py * dy, pe = -px * dy + py * dx, A = a.len / 2 + fr, B = a.w / 2 + fr;
      return (al / A) ** 2 + (pe / B) ** 2 <= 1 + 1e-9;
    })());
  };
  const isAir = t => !!T()[t] && T()[t].kind === 'air';
  const friend = (G, o, p) => o === p || !!(DM.allied && DM.allied(G, o, p));
  // chi sta troppo vicino a una truppa t (del giocatore o) messa in (x, y): a terra con chi è a terra, in volo con chi vola
  DM.battleCrowd = function (G, t, o, x, y, skip, foesOnly) {
    const f = DM.footprint(t), air = isAir(t);
    return G.units.find(v => v !== skip && !v.carried && isAir(v.t) === air && (!foesOnly || !friend(G, o, v.o)) &&
      Math.hypot(v.x - x, v.y - y) < (f + DM.footprint(v.t)) / 2 - .01) || null;
  };
  // i nemici bloccano la strada: dentro il loro cerchio la velocità è 0 (così la mossa si ferma o gira intorno)
  // (durante una mossa i nemici vicini sono già divisi in quadretti da 1 cm: si guardano solo quelli attorno)
  let block = null;
  const blockFor = (G, u) => {
    const B = new Map(), f = DM.footprint(u.t);
    G.units.forEach(v => {
      if (v === u || v.carried || isAir(v.t) || friend(G, u.o, v.o)) return;
      const k = Math.floor(v.x) + Math.floor(v.y) * 1000;
      if (!B.has(k)) B.set(k, []);
      B.get(k).push([v.x, v.y, (f + DM.footprint(v.t)) / 2 - .01]);
    });
    return { u, B };
  };
  const speed0 = DM.speedAt;
  DM.speedAt = function (G, u, x, y) {
    const s = speed0.apply(this, arguments);
    if (s <= 0 || !G || !G.bat || G.bat.dep || G.phase !== 'play' || !u || u.o === undefined || isAir(u.t)) return s;
    const bk = block && block.u === u ? block : blockFor(G, u), i = Math.floor(x), j = Math.floor(y);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const l = bk.B.get(i + a + (j + b) * 1000);
      if (l) for (const [vx, vy, g] of l) if ((vx - x) * (vx - x) + (vy - y) * (vy - y) < g * g) return 0;
    }
    return s;
  };
  // la mossa: se si ferma sopra un'altra truppa (sua o di un alleato) si ferma un po' prima, lungo la strada fatta
  const move0 = DM.moveUnit;
  DM.moveUnit = function (G, u, tx, ty) {
    if (!G || !G.bat || G.bat.dep || !u) return move0.apply(this, arguments);
    const m0 = G.moved, x0 = u.x, y0 = u.y;
    const snap = DM.armyOf(G, u).map(v => [v, v.x, v.y, v.prev ? v.prev.slice() : v.prev, v.px, v.py, v.cl, v.m, v.mc, v.free]);   // per rimettere tutto com'era (anche dopo uno sparo)
    let msg;
    block = blockFor(G, u);
    try { msg = move0.apply(this, arguments); } finally { block = null; }
    if (G.moved === m0 || !G.units.includes(u) || !DM.battleCrowd(G, u.t, u.o, u.x, u.y, u)) return msg;
    const dx = u.x - x0, dy = u.y - y0, L = Math.hypot(dx, dy), fx = u.x, fy = u.y;
    for (let back = .05; back < L - .02; back += .05) {
      const x = fx - dx / L * back, y = fy - dy / L * back;
      if (DM.canStand(G, u.t, x, y, u.o) && !DM.battleCrowd(G, u.t, u.o, x, y, u)) { u.x = x; u.y = y; DM.syncCarried(G); return msg + ' Si ferma un po’ prima: lì c’è già un’altra truppa.'; }
    }
    snap.forEach(([v, x, y, prev, px, py, cl, m, mc, free]) => { Object.assign(v, { x, y, prev, px, py, cl, m, mc }); if (free === undefined) delete v.free; else v.free = free; });
    G.moved = m0; DM.syncCarried(G);
    return 'Lì non c’è posto: ogni truppa occupa un cerchio (' + DM.trName(u.t, u.o) + ' ' + DM.fmtCm(DM.footprint(u.t)) + ' cm). Scegli un punto libero.';
  };

  // si scende da un veicolo in un posto libero, entro 1 cm (nello schieramento: dentro la zona di partenza)
  const unboard0 = DM.unboard;
  DM.unboard = function (G, v, u) {
    if (!G || !G.bat || !v || !u || u.carried !== v.id) return unboard0.apply(this, arguments);
    const msg = unboard0.apply(this, arguments);
    if (u.carried) return msg;
    const ok = (x, y) => DM.canStand(G, u.t, x, y, u.o) && !DM.battleCrowd(G, u.t, u.o, x, y, u) && (!G.bat.dep || DM.inBattleZone(G, u.o, x, y));
    if (ok(u.x, u.y)) return msg;
    for (let r = .3; r <= 1.001; r += .1) for (let k = 0; k < 16; k++) {
      const x = v.x + Math.cos(k * Math.PI / 8) * r, y = v.y + Math.sin(k * Math.PI / 8) * r;
      if (ok(x, y)) { u.x = u.px = x; u.y = u.py = y; return msg; }
    }
    u.carried = v.id; DM.syncCarried(G);
    return 'Qui ' + DM.trName(u.t, u.o) + ' non può scendere: entro 1 cm non c’è un posto libero (ogni truppa occupa un cerchio).';
  };

  // ======== la visuale ========
  DM.BATTLE_VIEW = 12; DM.BATTLE_VIEW_AIR = 16; DM.BATTLE_VIEW_SPOT = 20;   // quanto lontano si vede (cm): a terra, in volo, la Mongolfiera
  DM.BATTLE_WOODS = 2;   // nei boschi si vede (e si è visti) solo da vicino
  const ELEV = { M: 1, A: 2 };   // le colline (Montagna) e le cime (Alta montagna)
  // nella piccola si vede meno lontano (8 cm a terra): sennò a metà partita si vede quasi tutto il campo
  DM.battleView = G => G && G.bat && G.bat.k === 'piccola' ? [8, 11, 13] : [DM.BATTLE_VIEW, DM.BATTLE_VIEW_AIR, DM.BATTLE_VIEW_SPOT];
  const viewR = (G, t) => DM.battleView(G)[T()[t].spotter ? 2 : isAir(t) ? 1 : 0];
  // si vede da (ax, ay) a (bx, by)? I boschi sono alti come le colline; si guarda sopra a quello che è più basso di chi guarda
  // o di chi è guardato: dalla collina si vede sopra boschi e colline, dalla cima tutto. Chi vola (o è in volo) si vede sempre.
  DM.battleLOS = function (G, ax, ay, bx, by, air) {
    if (air) return true;
    const top = Math.max(ELEV[DM.bAt(G, ax, ay)] || 0, ELEV[DM.bAt(G, bx, by)] || 0);
    if (top >= 2) return true;
    const L = Math.hypot(bx - ax, by - ay);
    for (let d = .5; d < L - .5; d += .25) {
      const b = DM.bAt(G, ax + (bx - ax) * d / L, ay + (by - ay) * d / L);
      // nel bosco si vede per 2 cm (dentro, o da fuori verso dentro): più in là il bosco copre
      if ((b === 'G' ? (d > DM.BATTLE_WOODS && L - d > DM.BATTLE_WOODS ? 1 : 0) : ELEV[b] || 0) > top) return false;
    }
    return true;
  };
  // chi tira a parabola: le macchine da guerra (Catapulta, Trabucco, Cannone) e il Granatiere
  DM.battleArc = t => !!T()[t] && (!!(T()[t].siege && T()[t].range > 1) || !!T()[t].splash);
  // un'impronta dello stato delle truppe (per non rifare i conti a ogni disegno)
  const stamp = G => { let h = G.units.length * 7 + G.round * 3 + (G.p || 0); for (const u of G.units) h = (h * 31 + Math.round(u.x * 40) * 3 + Math.round(u.y * 40) * 5 + u.o + (u.rv ? 11 : 0) + (u.carried ? 13 : 0)) % 2147483647; return h; };
  const cache = new WeakMap();
  const cached = (G, kind, p, make) => {
    let c = cache.get(G);
    const h = stamp(G);
    if (!c || c.h !== h) { c = { h }; cache.set(G, c); }
    const k = kind + p;
    if (!(k in c)) c[k] = make();
    return c[k];
  };
  const eyesOf = (G, p) => G.units.filter(v => !v.carried && v.hp > 0 && friend(G, v.o, p));
  // le truppe nemiche che il giocatore p vede adesso (gli id)
  DM.battleSees = (G, p) => cached(G, 's', p, () => {
    const eyes = eyesOf(G, p), set = new Set();
    G.units.forEach(e => {
      if (e.carried || friend(G, e.o, p)) return;
      const ea = isAir(e.t), woods = !ea && !e.rv && DM.bAt(G, e.x, e.y) === 'G';
      if (eyes.some(v => {
        const d = Math.hypot(v.x - e.x, v.y - e.y);
        return d <= viewR(G, v.t) && (!woods || d <= DM.BATTLE_WOODS) && DM.battleLOS(G, v.x, v.y, e.x, e.y, ea || isAir(v.t));
      })) set.add(e.id);
    });
    return set;
  });
  // l'ombra: le caselle da 0,5 cm che il giocatore p non vede (1 = vista). Nei boschi si vede solo entro 2 cm.
  DM.BATTLE_FOG_CELL = .5;
  DM.battleFog = (G, p) => cached(G, 'f', p, () => {
    const C = DM.BATTLE_FOG_CELL, W = Math.ceil(DM.W / C), H = Math.ceil(DM.H / C), vis = new Uint8Array(W * H);
    eyesOf(G, p).forEach(v => {
      const R = viewR(G, v.t), air = isAir(v.t);
      for (let j = Math.max(0, Math.floor((v.y - R) / C)); j <= Math.min(H - 1, Math.floor((v.y + R) / C)); j++) {
        for (let i = Math.max(0, Math.floor((v.x - R) / C)); i <= Math.min(W - 1, Math.floor((v.x + R) / C)); i++) {
          const k = j * W + i;
          if (vis[k]) continue;
          const x = (i + .5) * C, y = (j + .5) * C, d = Math.hypot(x - v.x, y - v.y);
          if (d > R) continue;
          if (DM.bAt(G, x, y) === 'G' ? d <= DM.BATTLE_WOODS && DM.battleLOS(G, v.x, v.y, x, y, air) : DM.battleLOS(G, v.x, v.y, x, y, air)) vis[k] = 1;
        }
      }
    });
    return { C, W, H, vis };
  });
  // si spara: dritto solo se si vede il bersaglio; a parabola sopra boschi e colline (a danno pieno).
  // La gittata in battaglia si misura da bordo a bordo (ogni truppa occupa il suo cerchio). Chi spara si fa vedere fino al suo turno dopo.
  const stat0 = DM.stat;
  let aimAt = null;
  DM.stat = function (G, u) {
    const r = stat0.apply(this, arguments);
    return G && G.bat && aimAt && r[1] > 0 ? [r[0], r[1] + (DM.footprint(u.t) + DM.footprint(aimAt.t)) / 2] : r;
  };
  const shoot0 = DM.shootAt;
  DM.shootAt = function (G, u, tg) {
    if (!G || !G.bat || G.bat.dep || !u || !tg || tg.type !== 'units') return shoot0.apply(this, arguments);
    const lead = tg.lead;
    if (u.o === G.p && T()[u.t].dmg > 0 && !DM.battleArc(u.t) && !DM.battleLOS(G, u.x, u.y, lead.x, lead.y, isAir(u.t) || isAir(lead.t)))
      return DM.trName(u.t, u.o) + ' non vede il bersaglio: in mezzo c’è un bosco o una collina. Chi tira a parabola (' + arcNames() + ') invece ci tira sopra.';
    const s0 = G.shots, lx = lead.x, ly = lead.y, lf = DM.footprint(lead.t);
    let msg;
    aimAt = lead;
    try { msg = shoot0.apply(this, arguments); } finally { aimAt = null; }
    if (G.shots > s0) u.rv = true;
    if (G.shots > s0 && T()[u.t].splash) msg += battleSplash(G, u, lead, lx, ly, lf);
    return msg;
  };
  // il quadrato (Polvere da sparo) in battaglia, senza eserciti: un Moschettiere con almeno altri 2 Moschettieri suoi entro 1 cm (da bordo a bordo)
  DM.SQUARE_R = 1;
  DM.inSquare = (G, u) => !!T()[u.t].square && G.units.filter(v => v !== u && v.o === u.o && v.hp > 0 && !v.carried && T()[v.t].square &&
    Math.hypot(v.x - u.x, v.y - u.y) - (DM.footprint(u.t) + DM.footprint(v.t)) / 2 <= DM.SQUARE_R + 1e-9).length >= 2;
  // il Granatiere in battaglia (non ci sono eserciti): metà danno anche a ogni altra truppa nemica a terra entro 1 cm dal bersaglio
  DM.SPLASH_R = 1;
  function battleSplash(G, u, lead, lx, ly, lf) {
    const d = Math.ceil(DM.stat(G, u)[0] / 20) * 10, hit = G.units.filter(v => v !== lead && v.hp > 0 && !v.carried && !isAir(v.t) && !friend(G, u.o, v.o) &&
      Math.hypot(v.x - lx, v.y - ly) - (lf + DM.footprint(v.t)) / 2 <= DM.SPLASH_R + 1e-9);
    if (!hit.length) return '';
    let walled = 0;
    hit.forEach(v => { const w = DM.wallBetween && DM.wallBetween(G, u.o, u.x, u.y, v.x, v.y); v.hp -= w ? Math.ceil(d / 20) * 10 : d; if (w) walled++; });   // dietro le mura: metà
    const dead = DM.cleanupDead(G);
    return ' 💥 Schegge: ' + d + ' di danno a ' + hit.length + (hit.length > 1 ? ' altre truppe' : ' altra truppa') + ' lì vicino' + (walled ? ' (' + (walled === hit.length ? 'dietro le mura: metà' : walled + ' dietro le mura: metà') + ')' : '') + (dead.length ? ' (distrutte: ' + dead.length + ')' : '') + '.';
  }
  const arcNames = () => DM.TROOP_KEYS.split('').filter(DM.battleArc).map(t => DM.trName(t)).join(', ') || 'macchine da guerra';

  // ---- fine del turno: durante lo schieramento tocca al prossimo; poi la battaglia ----
  DM.battleReady = function (G) {
    const o = G.p, q = G.players[o];
    if (!G.units.some(u => u.o === o)) return 'Schiera almeno una truppa nella tua zona di partenza, poi premi «Pronto».';
    q.ready = true;
    const next = G.players.findIndex((z, i) => !z.out && !z.ready);
    if (next >= 0) { G.p = next; return G.names[o] + ' è pronto. Ora schiera ' + G.names[next] + '.'; }
    G.bat.dep = false; G.p = G.players.findIndex(z => !z.out); G.round = 1; G.moved = 0; G.shots = 0;
    G.players.forEach(z => { delete z.ready; });
    G.units.forEach(u => { u.m = false; u.s = false; });
    return '⚔️ Tutti pronti: la battaglia comincia! Tocca a ' + G.names[G.p] + '.';
  };

  // il valore in punti di quello che un giocatore ha ancora (in campo, in riserva e i punti da spendere)
  DM.battleValue = (G, o, field) => G.units.filter(u => u.o === o).reduce((t, u) => t + DM.battlePrice(u.t), 0) +
    (field ? 0 : Object.keys(G.players[o].res || {}).reduce((t, k) => t + (T()[k] ? (G.players[o].res[k] || 0) * DM.battlePrice(k) : 0), 0) + (G.players[o].pts || 0));
  // chi non ha più truppe (in campo e in riserva) né punti per comprarne ha perso
  DM.battleCheck = function (G) {
    if (!G.bat || G.bat.dep || G.phase !== 'play') return '';
    let msg = '';
    const low = DM.battleCheapest(G);
    G.players.forEach((q, o) => {
      if (q.out) return;
      const res = Object.keys(q.res || {}).some(k => T()[k] && q.res[k] > 0);
      if (!G.units.some(u => u.o === o) && !res && (q.pts || 0) < low) msg += DM.eliminate(G, o);
    });
    return msg;
  };
  // allo scadere dei giri vince chi ha più punti di truppe in campo
  DM.battleTimeUp = function (G) {
    const left = G.players.map((q, i) => i).filter(i => !G.players[i].out);
    const best = left.slice().sort((a, b) => DM.battleValue(G, b, true) - DM.battleValue(G, a, true))[0], top = DM.battleValue(G, best, true);
    const tied = left.filter(o => DM.battleValue(G, o, true) === top);
    DM.endGame(G, best);
    if (tied.length > 1) { G.bat.draw = tied; return ' ⌛ Tempo scaduto (giro ' + G.bat.rounds + '): pareggio tra ' + tied.map(o => G.names[o]).join(' e ') + ', con ' + top + ' punti di truppe in campo a testa.'; }
    return ' ⌛ Tempo scaduto (giro ' + G.bat.rounds + '): vince ' + G.names[best] + ', con ' + top + ' punti di truppe ancora in campo.';
  };

  const cleanup0 = DM.cleanupDead;
  DM.cleanupDead = function (G) {
    const dead = cleanup0.apply(this, arguments);
    if (G.bat && dead.length) dead.note = (dead.note || '') + DM.battleCheck(G);
    return dead;
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    if (!G.bat || G.phase !== 'play') return endTurn0.apply(this, arguments);
    if (G.bat.dep) return DM.battleReady(G);
    const chk = DM.battleCheck(G);
    if (G.phase !== 'play') return chk;
    const r0 = G.round, msg = endTurn0.apply(this, arguments);
    if (G.phase === 'play' && G.round > r0 && G.bat.rounds > 0 && G.round > G.bat.rounds) return msg + DM.battleTimeUp(G);   // (0: senza limite)
    return chk + msg;
  };

  // ---- i bot: comprano un esercito misto e lo schierano (davanti chi combatte, dietro chi tira e chi cura) ----
  DM.battleBotArmy = function (G, o) {
    const q = G.players[o], keys = DM.battleKeys(G).filter(t => T()[t].kind !== 'sea'), pr = DM.battlePrice, rnd = DM.rand;
    const pick = [];
    let pts = q.pts;
    const buy = t => { if (pr(t) <= pts && !(T()[t].max && (count(G, o, t) + pick.filter(k => k === t).length) >= T()[t].max)) { pick.push(t); pts -= pr(t); return true; } return false; };
    const healers = keys.filter(t => T()[t].heal), siege = keys.filter(t => T()[t].siege && T()[t].dmg > 0), spot = keys.filter(t => T()[t].spotter);
    const ranged = keys.filter(t => t !== 'S' && !T()[t].siege && T()[t].dmg > 0 && T()[t].range >= 1.5 && T()[t].kind === 'land');
    const heavy = keys.filter(t => t !== 'S' && !T()[t].siege && T()[t].dmg > 0 && !ranged.includes(t));
    const tot = q.pts;
    for (let i = 0; i < Math.floor(tot / 50); i++) healers.forEach(buy);        // un curatore ogni 50 punti
    for (let i = 0; i < Math.floor(tot / 100); i++) siege.forEach(buy);         // una macchina da guerra ogni 100
    if (tot >= 100) spot.forEach(buy);                                          // la Mongolfiera
    let hb = tot * .4 - (tot - pts);
    for (let k = 0; k < 40 && hb > 0; k++) {                                    // i pezzi forti, a caso tra quelli che ci stanno
      const ok = heavy.filter(t => pr(t) <= Math.max(hb, 3) && pr(t) <= pts);
      if (!ok.length) break;
      const t = ok[Math.floor(rnd() * ok.length)];
      if (buy(t)) hb -= pr(t); else break;
    }
    let rb = tot * .25;
    for (let k = 0; k < 200 && rb > 0 && ranged.length; k++) { const t = ranged[k % ranged.length]; if (!buy(t)) break; rb -= pr(t); }
    for (let k = 0; k < 400 && pts > 0; k++) if (!buy(keys.includes('S') ? 'S' : keys[0])) break;   // il resto: la truppa base
    return pick;
  };
  // i posti liberi nella zona di partenza, dal davanti (verso il centro della mappa) al dietro
  DM.battleSpots = function (G, o, t) {
    const out = [], cx = DM.W / 2, cy = DM.H / 2, st = Math.max(DM.footprint(t), .6) + .1;
    DM.battleZones(G, o).forEach(r => {
      for (let y = r.y0 + .4; y <= r.y1 - .4; y += st) for (let x = r.x0 + .4; x <= r.x1 - .4; x += st) {
        if (!DM.inBattleZone(G, o, x, y) || !DM.canStand(G, t, x, y) || ('ZI'.includes(DM.bAt(G, x, y)) && T()[t].kind === 'air')) continue;
        if (DM.battleCrowd(G, t, o, x, y)) continue;
        out.push([x, y]);
      }
    });
    const fr = DM.battleFront && DM.battleFront(G, o);   // l'Assedio: davanti è verso la città o verso le mura (js/siege.js)
    if (fr) return out.sort((a, b) => fr(a) - fr(b));
    const front = G.bat.sides[o] < 2 ? ([x, y]) => Math.abs(x - cx) * 3 + Math.abs(y - cy) : ([x, y]) => Math.abs(y - cy) * 3 + Math.abs(x - cx);
    return out.sort((a, b) => front(a) - front(b));
  };
  // (🧪 Assedio: chi attacca mette le macchine davanti, così le sue truppe non chiudono loro la strada; le scortano di fianco)
  const back = (t, G) => G && G.bat.siege && T()[t].siege && G.p === G.bat.siege.att ? 0 : T()[t].heal || T()[t].siege || T()[t].spotter ? 2 : T()[t].range >= 1.5 && T()[t].kind === 'land' ? 1 : 0;
  // mette in campo tutte le truppe della riserva, come i bot: davanti chi combatte, dietro chi tira, chi cura e le macchine
  // il posto di una macchina: dietro la prima fila di almeno 1,2 cm e vicino al centro delle proprie truppe (non da sola in un angolo)
  function rearSpot(G, t, sp) {
    const L = G.units.filter(u => u.o === G.p && T()[u.t].kind === 'land' && !DM.isMachine(u.t));
    if (!L.length || G.bat.siege || !DM.isMachine(t)) return null;
    const ax = G.bat.sides[G.p] < 2 ? 0 : 1, c = ax ? DM.H / 2 : DM.W / 2, dep = p => Math.abs(p[ax] - c), at = L.map(u => [u.x, u.y]);
    const front = Math.min(...at.map(dep)), mid = at.reduce((a, p) => a + p[1 - ax], 0) / at.length;
    return sp.filter(p => dep(p) >= front + 1.2 - 1e-9).sort((a, b) => Math.abs(a[1 - ax] - mid) + dep(a) - Math.abs(b[1 - ax] - mid) - dep(b))[0] || null;
  }
  function placeAll(G) {
    const q = DM.cur(G), keys = Object.keys(q.res).filter(t => T()[t] && q.res[t] > 0).sort((a, b) => back(a, G) - back(b, G));
    let placed = 0, at = null;
    for (const t of keys) {
      while (q.res[t] > 0) {
        const sp = DM.battleSpots(G, G.p, t);
        // chi sta dietro lascia i primi posti a chi combatte
        const s = rearSpot(G, t, sp) || sp[Math.min(sp.length - 1, back(t, G) ? Math.floor(sp.length * .15 * back(t, G)) : 0)];
        if (!s || /^(Troppo|Le truppe|Terreno)/.test(DM.deploy(G, t, s[0], s[1]))) break;
        placed++; at = at || s;
      }
    }
    return { placed, at };
  }
  // «📍 Schiera da solo»: le truppe della riserva vanno nella zona di partenza (poi si possono togliere e rimettere a mano)
  DM.battleAutoDeploy = function (G) {
    if (!G.bat || !G.bat.dep) return 'Si schiera da solo solo prima della battaglia.';
    const q = DM.cur(G), n0 = Object.values(q.res).reduce((t, n) => t + n, 0);
    if (!n0) return 'Nella riserva non c’è nessuna truppa da schierare: prima comprala nel negozio.';
    const { placed } = placeAll(G), left = n0 - placed;
    if (!placed) return 'Nella tua zona di partenza non c’è più posto.';
    return (placed === 1 ? '1 truppa schierata' : placed + ' truppe schierate') + ' nella tua zona di partenza (davanti chi combatte, dietro chi tira e chi cura).' +
      (left ? ' ' + (left === 1 ? '1 è rimasta' : left + ' sono rimaste') + ' nella riserva: non c’è più posto.' : ' Puoi ancora spostarle: «Togli» e rimettile dove vuoi.');
  };
  // ⏱️ online: il tempo è scaduto durante lo schieramento. Chi non ha comprato niente: compra e schiera come un bot;
  // chi ha già comprato: la riserva si schiera da sola (i punti che avanzano restano)
  DM.battleDeployTimeUp = function (G) {
    if (!G || !G.bat || !G.bat.dep) return '';
    const o = G.p, q = DM.cur(G), has = G.units.some(u => u.o === o) || Object.values(q.res || {}).some(n => n > 0);
    const army = DM.battleBotArmy;
    if (has) DM.battleBotArmy = () => [];
    try { for (const _ of DM.battleBotDeploy(G)) { /* tutto subito */ } } finally { DM.battleBotArmy = army; }
    return has ? 'la riserva si è schierata da sola' : 'l’esercito l’ha comprato e schierato il gioco, come un bot';
  };
  DM.battleBotDeploy = function* (G) {
    const o = G.p, q = G.players[o];
    if (G.bat.dep) {
      const list = DM.battleBotArmy(G, o);
      list.forEach(t => DM.battleBuy(G, t));
      if (list.length) yield { kind: 'act', msg: G.names[o] + ' compra il suo esercito: ' + DM.composition(list.map(t => ({ t, o }))) + '.', x: {} };
    }
    const { placed, at } = placeAll(G);
    if (placed) yield { kind: 'act', msg: G.names[o] + (G.bat.dep ? ' schiera ' : ' fa entrare ') + placed + (placed === 1 ? ' truppa' : ' truppe') + (G.bat.dep ? ' nella sua zona di partenza.' : ' di rinforzo.'), at, x: {} };
  };

  // ---- il gruppo: più truppe che si muovono o sparano insieme (con un tocco solo; ognuna conta la sua mossa o il suo sparo) ----
  DM.GROUP_NEAR = 2;   // «+ Quelle vicine»: le tue truppe entro 2 cm da una del gruppo
  DM.GROUP_SAME = 5;   // «+ Stesso tipo»: le truppe dello stesso tipo entro 5 cm da una del gruppo
  const groupAlive = (G, us) => us.filter(u => G.units.includes(u) && u.o === G.p && !u.carried);
  // aggiunge al gruppo le truppe vicine (same: solo dello stesso tipo di quelle che ci sono già)
  DM.groupGrow = function (G, us, same) {
    const g = groupAlive(G, us), R = same ? DM.GROUP_SAME : DM.GROUP_NEAR, types = new Set(g.map(u => u.t));
    const add = G.units.filter(v => v.o === G.p && !v.carried && !g.includes(v) && (!same || types.has(v.t)) && g.some(u => Math.hypot(u.x - v.x, u.y - v.y) <= R + 1e-9));
    return g.concat(add);
  };
  // ---- la carica (🧪): chi combatte corpo a corpo (anche la cavalleria), in un blocco di truppe vicine (ognuna entro 1 cm
  // da un'altra del blocco), fino a 10, si muove tutto insieme con UNA mossa sola. Tutti fanno la stessa strada, lunga al massimo quanto
  // la velocità in pianura del tipo più lento (così la formazione resta; il bosco e la palude rallentano solo chi ci sta). Non nell'Assedio, non per le macchine.
  // ---- la marcia (decisa il 26 dicembre): lontano dai nemici che si vedono (più di 6 cm) si muove a blocchi anche chi tira da lontano.
  // Prima una battaglia media della Polvere da sparo (80 truppe, 20 mosse) finiva quasi sempre per tempo scaduto. Non nelle Battaglie storiche.
  DM.CHARGE_MAX = 10; DM.CHARGE_R = 1;
  DM.MARCH_FAR = 6;
  DM.marchOk = (G, u) => !G.bat.hist && !G.units.some(v => v.o !== u.o && !v.carried && Math.abs(v.x - u.x) <= DM.MARCH_FAR && Math.hypot(v.x - u.x, v.y - u.y) <= DM.MARCH_FAR &&
    !(DM.allied && DM.allied(G, v.o, u.o)) && !DM.hiddenFrom(G, v, u.o));
  DM.chargeOk = (G, u) => !!(G && G.bat && !G.bat.siege && !G.bat.dep && u && T()[u.t] && T()[u.t].kind === 'land' && !T()[u.t].siege && !u.carried && (T()[u.t].melee || DM.marchOk(G, u)));
  // i blocchi della carica tra le truppe us (prima quelle più vicine alla meta); una truppa da sola non è una carica
  DM.chargeChunks = function (G, us, tx, ty) {
    const left = us.filter(u => DM.chargeOk(G, u)).sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty)), out = [];
    while (left.length) {
      const c = [left.shift()];
      for (let grew = true; grew && c.length < DM.CHARGE_MAX;) {
        grew = false;
        for (let i = 0; i < left.length && c.length < DM.CHARGE_MAX; i++) if (c.some(v => Math.hypot(v.x - left[i].x, v.y - left[i].y) <= DM.CHARGE_R + 1e-9)) { c.push(left.splice(i, 1)[0]); i--; grew = true; }
      }
      if (c.length > 1) out.push(c);
    }
    return out;
  };
  // la mossa del gruppo: tutti verso il punto toccato, ognuno tenendo il suo posto nella formazione (il centro del gruppo va lì).
  // Prima chi è più vicino alla meta (così chi sta dietro non trova la strada chiusa); se le mosse non bastano, gli altri restano fermi.
  // 🧪 Chi è in un blocco della carica non usa una mossa sua: tutto il blocco ne usa una.
  DM.groupMove = function (G, us, tx, ty) {
    const g = groupAlive(G, us), lim = DM.moveLimit(G.round);
    const can = g.filter(u => !u.zz && (!u.m || DM.movesLeft(G, u) > 0));
    if (!can.length) return { msg: 'Nessuna truppa del gruppo può ancora muoversi in questo turno.', moved: [] };
    if (G.moved >= lim) return { msg: 'Limite di movimento raggiunto: hai già fatto tutte le ' + lim + ' mosse di questo turno.', moved: [] };
    const cx = can.reduce((a, u) => a + u.x, 0) / can.length, cy = can.reduce((a, u) => a + u.y, 0) / can.length;
    const clamp = (v, M) => Math.max(.3, Math.min(M - .3, v));
    can.sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty));
    const chunks = DM.chargeChunks(G, can, tx, ty), inC = new Map();
    chunks.forEach((c, k) => c.forEach(u => inC.set(u, k)));
    const caps = chunks.map(c => Math.min(...c.map(u => T()[u.t].land.P || 1)));   // la velocità (in pianura) del tipo più lento: i Cavalieri non scappano avanti (il bosco e la palude rallentano solo chi ci sta)
    const dx = tx - cx, dy = ty - cy, L = Math.hypot(dx, dy), paid = new Set(), charged = new Set();
    const moved = [];
    let stuck = 0, waiting = 0, last = '', cost = 0;
    for (const u of can) {
      const k = inC.get(u);
      if (G.moved >= lim && !(k !== undefined && paid.has(k))) { waiting++; continue; }
      const f = k !== undefined && L > caps[k] ? caps[k] / L : 1, m0 = G.moved;
      if (k !== undefined && paid.has(k)) G.moved = Math.min(m0, lim - 1);   // il blocco ha già pagato la sua mossa
      const m1 = G.moved, msg = DM.moveUnit(G, u, clamp(u.x + dx * f, DM.W), clamp(u.y + dy * f, DM.H));
      const ok = G.moved > m1;
      if (k !== undefined && paid.has(k)) G.moved = m0;
      if (ok) { moved.push(u); last = msg; if (k === undefined || !paid.has(k)) cost++; if (k !== undefined) { paid.add(k); charged.add(u); } } else stuck++;
    }
    moved.cost = cost;   // (per annullare: le mosse usate davvero)
    const n = moved.length, done = g.length - can.length;
    let msg = n ? (n === 1 ? '1 truppa del gruppo si muove.' : n + ' truppe del gruppo si muovono insieme, tenendo la formazione.') +
        (charged.size > 1 ? (!G.bat.hist && [...charged].some(u => !T()[u.t].melee) ? ' 🥾 Marcia: ' + charged.size + ' truppe vicine' : ' ⚔️ Carica: ' + charged.size + ' truppe corpo a corpo vicine') + ' si muovono con ' + (paid.size === 1 ? '1 mossa sola' : paid.size + ' mosse (una per blocco da ' + DM.CHARGE_MAX + ')') + '.' : '') +
        ' Mosse usate: ' + G.moved + ' su ' + lim + '.'
      : 'Nessuna truppa del gruppo può andare lì.';
    if (waiting) msg += ' ' + (waiting === 1 ? '1 resta ferma' : waiting + ' restano ferme') + ': le mosse di questo turno sono finite (si sono mosse prima le più vicine alla meta).';
    if (stuck && n) msg += ' ' + (stuck === 1 ? '1 non può' : stuck + ' non possono') + ' andare lì.';
    if (done) msg += ' ' + (done === 1 ? '1 aveva' : done + ' avevano') + ' già finito le mosse.';
    if (n === 1 && /Si ferma un po’ prima|Gira intorno/.test(last)) msg += ' ' + last;
    return { msg, moved };
  };
  // lo sparo del gruppo: ogni truppa che arriva al bersaglio (e lo vede, o tira a parabola) spara, la più forte per prima;
  // ognuna conta uno sparo. Ci si ferma quando il bersaglio è distrutto o gli spari del turno sono finiti.
  DM.groupShoot = function (G, us, tg) {
    const g = groupAlive(G, us), lim = DM.shotLimit(G.round);
    const gone = () => tg.type === 'units' ? !tg.units.some(v => v.hp > 0 && G.units.includes(v)) : tg.type === 'site' ? !G.sites.includes(tg.s)
      : tg.type === 'bridge' ? !G.bridges.includes(tg.b) : !(G.walls || []).includes(tg.w);
    const ready = g.filter(u => !u.s && T()[u.t].dmg > 0).sort((a, b) => DM.stat(G, b)[0] - DM.stat(G, a)[0]);
    if (!ready.length) return { msg: 'Nessuna truppa del gruppo può ancora sparare in questo turno.', fired: [] };
    const fired = [], said = [], hp0 = tg.type === 'units' ? tg.units.reduce((a, v) => a + Math.max(0, v.hp), 0) : 0;
    let out = 0, full = false, why = '';
    for (const u of ready) {
      if (gone()) break;
      if (G.shots >= lim) { full = true; break; }
      const s0 = G.shots, msg = DM.shootAt(G, u, tg);
      if (G.shots > s0) { fired.push(u); said.push(msg); } else { out++; why = why || msg; }
    }
    if (!fired.length) return { msg: full ? 'Limite di spari raggiunto per questo turno (' + lim + ').' : 'Nessuna truppa del gruppo può colpire quel bersaglio. ' + why, fired };
    const head = (fired.length === 1 ? 'Spara 1 truppa del gruppo' : 'Sparano ' + fired.length + ' truppe del gruppo') + ' (spari usati: ' + G.shots + ' su ' + lim + '). ';
    let msg = head + (fired.length > 1 && tg.type === 'units' && !gone()
      ? 'In tutto ' + DM.fmtN(hp0 - tg.units.reduce((a, v) => a + Math.max(0, v.hp), 0)) + ' danni: ' + DM.trName(tg.lead.t, tg.lead.o) + ' ha ancora ' + DM.fmtN(tg.lead.hp) + ' di vita.'
      : said[said.length - 1]);
    if (gone() && ready.length > fired.length + out) msg += ' Il bersaglio non c’è più: le altre non sparano.';
    else if (full) msg += ' Gli spari di questo turno sono finiti.';
    else if (out) msg += ' ' + (out === 1 ? '1 non arriva' : out + ' non arrivano') + ' al bersaglio (troppo lontano o non si vede).';
    return { msg, fired };
  };
  // annulla l'ultima mossa del gruppo (ogni truppa torna dov'era)
  DM.groupUndo = function (G, moved) {
    let n = 0, err = '';
    const before = G.moved;
    for (const u of moved.slice().reverse()) {
      if (!G.units.includes(u) || !u.m) continue;
      G.moved = 1000;   // (le mosse si contano alla fine)
      const msg = DM.undoMove(G, u);
      if (G.moved < 1000) n++; else err = err || msg;
    }
    if (moved.cost !== undefined) G.moved = Math.max(0, before - Math.min(n, moved.cost));   // 🧪 la carica: torna indietro solo la mossa usata
    else G.moved = Math.max(0, before - n);
    return n ? 'Mossa del gruppo annullata: ' + (n === 1 ? '1 truppa torna' : n + ' truppe tornano') + ' dov’erano.' + (err ? ' Qualcuna no: ' + err.charAt(0).toLowerCase() + err.slice(1) : '') : err || 'Non c’è una mossa del gruppo da annullare.';
  };

  // ---- il capitolo delle Regole (🧪: si legge nel menu Regole solo col Laboratorio acceso) ----
  DM.battleRulesHTML = function () {
    const was = DM.mode;
    let an = 0;
    const art = (text, title) => `<p class="art"><b>B.${++an}</b> ${title ? `<b>${title}.</b> ` : ''}${text}</p>`;
    const table = (head, rows) => '<div class="tw"><table><thead><tr>' + head.map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
    const S = DM.BATTLE_SIZES, EP = { normale: 'Damamondo', antica: 'Antichità', medioevo: 'Medioevo', polvere: 'Polvere da sparo' };
    try {
      const prices = DM.BATTLE_MODES.map(m => {
        DM.setMode(m);
        const G0 = { bat: { water: [0] } };
        return [EP[m], DM.battleKeys(G0).map(t => DM.TROOPS[t].name + ' ' + DM.battlePrice(t)).join(' · ')];
      });
      return '<section class="rule" id="regB"><h3>⚔️ La Battaglia 🧪</h3>' +
        art('Si sceglie in «Nuova partita», alla voce «Tipo di partita» (solo col 🧪 Laboratorio acceso), anche nel Multiplayer (col Laboratorio di chi crea la stanza), in Damamondo e nelle epoche (Antichità, Medioevo, Polvere da sparo). Da 2 a ' + DM.BATTLE_MAX_PLAYERS + ' giocatori. Valgono le regole di Damamondo sulle truppe (mosse, spari, biomi), ma non ci sono città, miniere, soldi, territori e carte dei giri, e nemmeno gli eserciti: ogni truppa si muove da sola.', 'Che cos’è') +
        art('La grandezza decide i punti a testa, la misura del campo e quante mosse e quanti spari si fanno a ogni turno (sempre gli stessi, dal primo all’ultimo giro).', 'Grandezza') +
        table(['Grandezza', 'Punti', 'Campo', 'Mosse e spari'], Object.keys(S).map(k => [S[k].name, S[k].pts, (S[k].sz === 30 ? '1 foglio' : (S[k].sz / 30) ** 2 + ' fogli') + ' (' + S[k].sz + ' × ' + Math.round(S[k].sz * .7) + ' cm)', S[k].lim])) +
        art('In «Nuova partita» si sceglie anche quanti giri al massimo: Pochi, Normali, Tanti o Senza limite. Allo scadere dei giri vince chi ha più punti di truppe in campo; senza limite si combatte finché resta un esercito solo.', 'Giri') +
        table(['Giri'].concat(Object.keys(S).map(k => S[k].name)), Object.keys(DM.BATTLE_ROUNDS).map(g => [DM.BATTLE_ROUNDS[g].name].concat(Object.keys(S).map(k => DM.battleRounds(k, g) || '—')))) +
        art('Il campo è una pianura con colline, boschi e paludi, e spesso un fiume con due o tre ponti già fatti (di livello 2: ci passano tutti). Lo stesso numero mappa dà sempre lo stesso campo.', 'Il campo di battaglia') +
        art('Le truppe si comprano con i punti. Il prezzo è il costo della truppa diviso quello della truppa base (Soldato, Spadaccino, Fante, Moschettiere), arrotondato, almeno 1 punto; il Drago vale 35 e il Balestriere del Medioevo 2 (vale due Fanti). Non si comprano i Carri, le navi da carico e l’Aereo Carro (senza economia non servono) né l’Ariete (serve contro le mura). Le navi solo se nella tua zona di partenza c’è acqua.', 'Il negozio a punti') +
        table(['Epoca', 'Prezzi (punti)'], prices) +
        art('Catapulta, Trabucco e Cannone: al massimo <b>una ogni ' + DM.BATTLE_MACHINE_PTS + ' punti</b>, contando quelle in campo e quelle in riserva (' + Object.keys(S).map(k => Math.floor(S[k].pts / DM.BATTLE_MACHINE_PTS) + ' nella ' + S[k].name.toLowerCase()).join(', ') + '). Se una viene distrutta, puoi ricomprarla. In Battaglia sulle colline tirano come in pianura: la gittata doppia ce l’hanno solo gli altri tiratori.', 'Le macchine da guerra') +
        art('Ognuno ha una zona di partenza: una striscia di ' + DM.BATTLE_ZONE + ' cm (il primo a sinistra, il secondo a destra, il terzo in alto, il quarto in basso). Nella piccola sta lungo il bordo; nella media e nella grande è più vicina al centro, perché ci si incontri presto: tra le due zone restano ' + S.media.gap + ' cm nella media e ' + S.grande.gap + ' nella grande (con 3 o 4 giocatori le zone fanno una cornice intorno al centro). A turno ognuno compra le truppe e le mette nella sua zona, senza sovrapporle (vedi «Quanto spazio occupa una truppa»); poi preme «Pronto». Le truppe degli altri non si vedono finché la battaglia non comincia. Prima di «Pronto» una truppa si può togliere (torna nella riserva) e quelle in riserva si possono ridare indietro (tornano i punti). Già nello schieramento le truppe possono salire sui veicoli (e scendere); se togli un veicolo carico, torna nella riserva insieme a chi c’era a bordo.', 'Lo schieramento') +
        art('Per fare prima, nel 🛍️ Negozio c’è «📍 Schiera da solo»: le truppe della riserva vanno nella zona di partenza, davanti chi combatte e dietro chi tira, chi cura e le macchine. Poi si possono togliere e rimettere a mano.', 'Schiera da solo') +
        art('Ogni truppa occupa un cerchio sul campo: <b>0,6 cm</b> la fanteria, <b>0,8 cm</b> la cavalleria, <b>1 cm</b> le truppe grandi (macchine, mezzi, navi e chi ha 500 di vita o più). Due cerchi non si sovrappongono: chi vola sta sopra e non dà fastidio a chi è a terra (né viceversa). Se una truppa arriva dove c’è già qualcuno, si ferma un po’ prima.', 'Quanto spazio occupa una truppa') +
        art('Non si passa attraverso i nemici: per andare oltre bisogna girargli intorno (la strada la trova il gioco). Attraverso le proprie truppe e quelle alleate si passa, ma non ci si ferma sopra. Chi vola passa sopra a tutti.', 'Non si passa') +
        art('In Battaglia la gittata si misura <b>da bordo a bordo</b> dei due cerchi, non dal centro: le truppe grandi sono un bersaglio più facile.', 'La gittata') +
        art('Ogni truppa vede fino a <b>' + DM.BATTLE_VIEW + ' cm</b> (chi vola ' + DM.BATTLE_VIEW_AIR + ', la Mongolfiera ' + DM.BATTLE_VIEW_SPOT + '); nella piccola meno: <b>' + DM.battleView({ bat: { k: 'piccola' } })[0] + ' cm</b> (chi vola ' + DM.battleView({ bat: { k: 'piccola' } })[1] + ', la Mongolfiera ' + DM.battleView({ bat: { k: 'piccola' } })[2] + '). I <b>boschi</b> (la Giungla, che nell’Antichità e nel Medioevo si chiama Foresta) e le <b>colline</b> (Montagna) coprono la vista: quello che c’è dietro non si vede. Da una collina si vede sopra i boschi e le altre colline (non sopra una più alta), da una cima (Alta montagna) si vede tutto, e chi vola vede sopra ogni cosa.', 'Che cosa si vede') +
        art('Chi sta in un bosco è nascosto: lo si vede solo da ' + DM.BATTLE_WOODS + ' cm o meno (o se vola). Chi spara si fa vedere da tutti fino al suo turno seguente, anche dal bosco.', 'Nascosti nei boschi') +
        art('Le parti del campo che le tue truppe non vedono sono coperte da un’ombra grigia: il terreno si vede, ma le truppe nemiche lì dentro no. A turno, ognuno vede quello che vedono le sue truppe e quelle dei suoi alleati.', 'L’ombra') +
        art('Chi tira dritto (frecce, fucili, cannoni dei mezzi…) non può colpire un bersaglio che non vede da dove si trova: un bosco o una collina in mezzo lo copre. Chi tira <b>a parabola</b> (le macchine d’assedio che tirano lontano, come Catapulta, Trabucco e Cannone, e il Granatiere) tira sopra boschi e colline, <b>con il danno pieno</b>, purché il bersaglio lo veda almeno una truppa sua o di un alleato.', 'Tiri dritti e tiri a parabola') +
        art('I punti che avanzano restano: durante la battaglia si comprano altre truppe, che entrano dalla tua zona di partenza. In quel turno arrivano e basta: si muovono e sparano dal turno dopo.', 'I rinforzi') +
        art('Il Drago combatte anche senza Mago (non c’è la Tana in cui tornare).', 'Il Drago') +
        art('Perde chi non ha più truppe, né in campo né in riserva, e non ha abbastanza punti per comprarne. Vince l’ultimo che resta. Allo scadere dei giri vince chi ha più punti di truppe ancora in campo; a pari punti è <b>pareggio</b>.', 'Chi vince') +
        art('Nella Polvere da sparo, senza eserciti, il <b>quadrato</b> lo fa un Moschettiere con almeno altri 2 Moschettieri tuoi entro ' + DM.SQUARE_R + ' cm (da bordo a bordo): i colpi degli Ussari contro di lui fanno metà danno.', 'Il quadrato') +
        art('Catapulta, Trabucco, Cannone e Drago fanno il <b>danno ad area</b>: oltre al bersaglio, colpiscono con <b>metà danno</b> le truppe nemiche vicine (basta che il loro cerchio tocchi l’area). La Catapulta in un cerchio largo 2 cm intorno al bersaglio, il Trabucco in un cerchio di 1 cm, il Drago in un cerchio di 1,5 cm. Il Cannone in un ovale largo 1 cm e lungo 2, che parte dal bersaglio e va avanti nella direzione del tiro: la palla rimbalza e prende chi sta dietro. Le tue truppe non vengono mai colpite; mura, porte e città prendono un colpo solo. Valgono le solite regole: dietro le mura metà danno, e così via.', 'Il danno ad area') +
        art('Cavaliere, Cavaliere in armatura e Ussaro fanno <b>danno doppio</b> a chi tira da lontano e alle macchine da guerra. Contro il quadrato dei Moschettieri il raddoppio non c’è. Vale anche nell’Assedio.', 'La cavalleria') +
        art('Il Granatiere in Battaglia non ha eserciti da colpire due volte: la sua granata fa il danno pieno al bersaglio e <b>metà danno</b> a ogni altra truppa nemica a terra entro ' + DM.SPLASH_R + ' cm dal bersaglio (da bordo a bordo); chi sta dietro le mura ne prende la metà. Le tue truppe e quelle degli alleati non si fanno male.', 'Le schegge del Granatiere') +
        art('Per non muovere le truppe una alla volta: tocca una tua truppa e poi <b>👥 Gruppo</b>. Tocca le altre tue truppe per aggiungerle o toglierle, oppure «➕ Quelle vicine» (entro ' + DM.GROUP_NEAR + ' cm da una del gruppo) e «➕ Stesso tipo» (dello stesso tipo, entro ' + DM.GROUP_SAME + ' cm). Poi tocca un punto della mappa: tutto il gruppo ci va tenendo la formazione, e <b>ognuna conta una mossa</b> (tranne nella carica e nella marcia, qui sotto); se le mosse non bastano si muovono prima quelle più vicine alla meta. «Annulla» riporta indietro tutto il gruppo. Con <b>🎯 Sparano tutte</b> e un bersaglio sparano tutte quelle che ci arrivano (e lo vedono, o tirano a parabola), prima la più forte: <b>ognuna conta uno sparo</b>, e quando il bersaglio non c’è più le altre non sparano. Il gruppo resta finché non premi «Deseleziona» o finisci il turno.', 'Il gruppo') +
        art('Nel gruppo, le truppe che combattono <b>corpo a corpo</b> (anche la cavalleria, non le macchine da guerra) e stanno vicine (ognuna entro ' + DM.CHARGE_R + ' cm da un’altra) fanno una <b>carica</b>: fino a ' + DM.CHARGE_MAX + ' si muovono insieme con <b>una mossa sola</b>. Fanno tutte la stessa strada, lunga al massimo quanto la velocità in pianura della più lenta (così la formazione resta; il bosco e la palude rallentano solo chi ci sta dentro). Se sono più di ' + DM.CHARGE_MAX + ', ogni blocco da ' + DM.CHARGE_MAX + ' usa una mossa. Nell’Assedio la carica non c’è.', '⚔️ La carica') +
        art('Finché non vedi nemici entro ' + DM.MARCH_FAR + ' cm, si muove così anche chi <b>tira da lontano</b>: a blocchi di ' + DM.CHARGE_MAX + ' con una mossa sola. Quando un nemico è più vicino, chi tira da lontano torna a usare una mossa per uno. Le macchine da guerra vanno sempre da sole. Nell’Assedio e nelle Battaglie storiche la marcia non c’è.', '🥾 La marcia') +
        '</section>';
    } finally { DM.setMode(was); }
  };

  // ---- la mappa del campo di battaglia: pianura con colline, boschi, un fiume con i ponti, qualche palude ----
  // (dalle opzioni e dal numero: la stessa battaglia dà sempre la stessa mappa)
  DM.battleBiome = function (map, x, y) {
    const { nz } = map.n, B = map.bat, W = map.W, H = map.H;
    // il fiume: scende da un bordo all'altro (in verticale tra chi sta a sinistra e chi sta a destra), con le anse
    if (B.river) {
      const along = B.river.v ? y / H : x / W, c = B.river.c + (nz(along * 9 + 40, 3, 1) - .5) * B.river.w;
      if (Math.abs((B.river.v ? x : y) - c) < .22 + nz(x + 77, y + 77, .5) * .12) return 'F';
    }
    const edge = Math.min(x, W - x, y, H - y), calm = Math.max(0, 1 - edge / 5) * .12;   // vicino ai bordi (le zone di partenza) meno colline
    const hill = nz(x + 500, y + 500, .14) * .7 + nz(x + 520, y + 510, .45) * .3 - calm;
    if (hill > .8) return 'A';                                      // qualche cima
    if (hill > .67) return 'M';                                     // le colline
    if (nz(x + 900, y + 900, .22) * .7 + nz(x + 930, y + 910, .6) * .3 > .7) return 'G';   // i boschi
    if (nz(x + 100, y + 100, .3) > .84) return 'L';                // le paludi
    return 'P';
  };
  DM.battleMapSetup = function (map) {
    const { h } = map.n, W = map.W, H = map.H;
    // il fiume a metà campo, un po' spostato; due o tre ponti (uno ogni 15 cm circa)
    const v = true, c = W * (.4 + h(3, 5) * .2), w = Math.min(8, W * .15);
    map.bat = { river: h(7, 11) > .25 ? { v, c, w } : null, bridges: [] };
    if (map.bat.river) {
      const n = Math.max(2, Math.round(H / 15));
      for (let i = 0; i < n; i++) {
        const y = H * (i + .5) / n + (h(i + 21, 9) - .5) * 3;
        const along = y / H, cx = c + (map.n.nz(along * 9 + 40, 3, 1) - .5) * w;
        map.bat.bridges.push([cx - 1.2, y, cx + 1.2, y]);
      }
    }
    return map;
  };
})(globalThis.DM = globalThis.DM || {});
