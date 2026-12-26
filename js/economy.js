// Damamondo – economia: soldi e materiali negli edifici, Banco, acquisti, carichi, miniere, rendita (6, 7, 9, 10).
(function (DM) {
  'use strict';
  const T = DM.TROOPS;

  DM.fmtInv = function (v) {
    const parts = [];
    if (v.mon) parts.push(DM.fmtN(v.mon) + ' soldi');
    DM.ITEMS.forEach(m => { if (v.mat[m] > 0) parts.push(DM.fmtQty(m, v.mat[m]) + ' ' + DM.nameOf(m).toLowerCase()); });
    return parts.join(' · ') || 'vuoto';
  };
  DM.costText = o => DM.fmtN(o.m) + ' soldi' + Object.keys(o.r).map(m => ', ' + DM.fmtQty(m, o.r[m]) + ' ' + m).join('');
  DM.costsText = k => DM.COST[k].map(DM.costText).join(' oppure ');
  DM.mulCost = (o, n) => ({ m: o.m * n, r: Object.fromEntries(Object.entries(o.r).map(e => [e[0], e[1] * n])) });

  // 👑 Regni (22 dicembre): una Miniera (o un Porto, un Aeroporto) dentro il confine di una tua città è collegata da sola,
  // senza strada, e usa la cassa della città. I Campi no: quelli vogliono la strada.
  const INNER = ['min', 'porto', 'aer'];
  DM.cityAround = (G, s) => {
    if (!s || !G || !G.regni || s.par !== undefined || !INNER.includes(s.k) || !DM.cityAt) return null;
    const c = DM.cityAt(G, s.x, s.y, s.o);
    return c && c.inv ? c : null;
  };
  // le quantità si tengono al chilo: senza, a forza di sommare e togliere mezze tonnellate restavano briciole invisibili («0 t»)
  const r3 = v => Math.round(v * 1000) / 1000;
  // La cassa di un edificio. 👑 Regni: gli edifici dentro una città (Porto, Aeroporto…) usano la cassa della loro città;
  // quello che avevano dentro passa alla città.
  DM.purseSite = (G, s) => {
    if (!s || !G || !G.regni) return s;
    const c = s.par !== undefined ? DM.siteById(G, s.par) : DM.cityAround(G, s);
    return c && c.o === s.o && c.inv ? c : s;
  };
  DM.purse = function (G, s) {
    const c = DM.purseSite(G, s);
    if (c !== s && s.inv) {
      if (s.inv.mon) { c.inv.mon += s.inv.mon; s.inv.mon = 0; }
      Object.keys(s.inv.mat).forEach(m => { if (s.inv.mat[m] > 0) c.inv.mat[m] = r3((c.inv.mat[m] || 0) + s.inv.mat[m]); delete s.inv.mat[m]; });
    }
    return c.inv;
  };

  const canPay = DM.canPay = (invs, o) => invs.reduce((t, I) => t + I.mon, 0) >= o.m &&
    Object.keys(o.r).every(m => invs.reduce((t, I) => t + (I.mat[m] || 0), 0) >= o.r[m]);
  // Paga la prima alternativa possibile prendendo dagli inventari in ordine. Restituisce l'alternativa o null.
  DM.pay = function (invs, ops) {
    const o = ops.find(z => canPay(invs, z));
    if (!o) return null;
    let mon = o.m;
    invs.forEach(I => { const t = Math.min(I.mon, mon); I.mon -= t; mon -= t; });
    for (const m in o.r) {
      let q = o.r[m];
      invs.forEach(I => { const t = Math.min(I.mat[m] || 0, q); I.mat[m] = r3((I.mat[m] || 0) - t); q -= t; });
    }
    return o;
  };

  // ---- Banco (10): un solo materiale per turno, i soldi restano nell'edificio ----
  DM.sell = function (G, site, m, n) {
    const q = DM.cur(G), lot = DM.BANK[m][0], price = DM.bankPrice ? DM.bankPrice(G, m, site) : DM.BANK[m][1];
    n = Math.max(1, Math.floor(n) || 1);
    if (!site || site.o !== G.p) return 'Seleziona prima l’edificio da cui vendere.';
    if (q.sold && q.sold !== m) return 'In un turno puoi vendere un solo tipo di materiale (hai già venduto ' + q.sold + ').';
    if ((DM.purse(G, site).mat[m] || 0) < lot * n) return 'Non hai abbastanza ' + m + ' in questo edificio (servono ' + DM.fmtQty(m, lot * n) + ').';
    DM.purse(G, site).mat[m] = r3(DM.purse(G, site).mat[m] - lot * n);
    DM.purse(G, site).mon += price * n;
    q.sold = m;
    return 'Venduti ' + DM.fmtQty(m, lot * n) + ' di ' + m + ' per ' + DM.fmtN(price * n) + ' soldi.';
  };

  // ---- Acquisti dall'edificio selezionato ----
  DM.BUYABLE = Object.keys(DM.COST);
  DM.FEM_SITES = ['mina', 'min', 'citta', 'col', 'grotta'];   // Mina, Miniera, Città, Coltivazione, Tana del Drago
  // truppe che si possono avere solo in pochi (Medioevo: un Drago a testa), contando anche la riserva
  DM.maxError = function (G, k) {
    if (DM.SITE_MAX && DM.SITE_MAX[k]) {   // Medioevo: una sola Tana del Drago (anche in riserva)
      const n = G.sites.filter(s => s.o === G.p && s.k === k).length + (DM.cur(G).res[k] || 0);
      return n >= DM.SITE_MAX[k] ? 'Puoi avere una sola ' + DM.nameOf(k) + '.' : '';
    }
    const t = T[k];
    if (!t || !t.max) return '';
    const n = G.units.filter(u => u.o === G.p && u.t === k).length + (DM.cur(G).res[k] || 0);
    return n >= t.max ? (t.max === 1 ? 'Puoi avere un solo ' + DM.trName(k) + '.' : 'Puoi avere al massimo ' + t.max + ' ' + DM.trName(k) + '.') : '';
  };
  DM.buy = function (G, site, k) {
    const q = DM.cur(G);
    if (!site || site.o !== G.p) return 'Seleziona prima l’edificio in cui compri (servono i soldi e i materiali lì).';
    if (DM.banned && DM.banned(G, k)) return DM.bannedText(k);   // scenari storici: niente cose di fantasia (prima di dire dove si compra)
    // 8.1: una Nave nasce in un Porto, oppure sul fiume entro 1 cm da una Città
    let at = [site.x, site.y];
    if (k === 'U') {   // il sottomarino nasce in acqua entro 1 cm, senza bisogno del Porto
      at = DM.waterSpot(G, site);
      if (!at) return 'Il Sottomarino nasce in acqua entro 1 cm dall’edificio: qui l’acqua è troppo lontana.';
      if (!DM.SPAWNS[site.k].includes(k)) return 'Qui non si può creare un Sottomarino.';
    } else if (k === 'N' && (site.k === 'cap' || site.k === 'citta')) {
      at = DM.riverSpot(G, site);
      if (!at) return 'Le Navi nascono nei Porti, oppure sul fiume entro 1 cm da una Città.';
    } else if (T[k] && !DM.SPAWNS[site.k].includes(k)) return 'Qui non si può creare ' + DM.nameOf(k) + (T[k].lair ? ': si compra solo nella ' + DM.nameOf(T[k].lair) + '.' : '.');
    if (DM.maxError(G, k)) return DM.maxError(G, k);
    if (T[k] && !DM.canStand(G, k, at[0], at[1])) return DM.nameOf(k) + ' non può stare qui.';
    if (k === 'bomba' && !DM.BOMB.bomba.from.includes(site.k)) return 'Le Bombe si creano in Capitale, Città o Accampamento.';
    if (k === 'superbomba' && !DM.BOMB.superbomba.from.includes(site.k)) return 'Le Superbombe si creano in Capitale o Città.';
    if (!DM.COST[k]) return DM.nameOf(k) + ' non si può comprare in questa modalità.';
    if (DM.invented && !DM.invented(G, k)) { const w = DM.inventRound(G, k); return DM.nameOf(k) + ': non è ancora stato inventato. ' + (w.far ? 'Arriva solo nel ' + w.year + '.' : 'Arriva al giro ' + w.r + ' (' + w.date + ').'); }
    // Classico: il ponte di liv. 2 è un miglioramento di un pezzo di liv. 1 della riserva
    const invs = DM.payInvs ? DM.payInvs(G, site) : [DM.purse(G, site)];
    const cost = DM.costOf ? DM.costOf(G, k, site) : DM.COST[k];
    if (!DM.pay(invs, cost)) return 'Non hai abbastanza risorse ' + (invs.length > 1 ? '' : 'in questo edificio ') + 'per ' + DM.nameOf(k) + '. Serve: ' + cost.map(DM.costText).join(' oppure ') + '.';
    if (DM.balanceMoney) DM.balanceMoney(G, G.p);
    if (DM.UPGRADES[k]) {   // i miglioramenti restano nell'edificio, come le pozioni
      const n = (DM.UPG_PACK && DM.UPG_PACK[k]) || 1;
      DM.purse(G, site).mat[k] = (DM.purse(G, site).mat[k] || 0) + n;
      return (n > 1 ? n + ' × ' : '') + DM.nameOf(k) + ' in ' + DM.nameOf(site.k) + ': selezionalo da qui e tocca la cosa da migliorare.';
    }
    if (T[k]) {
      const nu = DM.addUnit(G, k, G.p, at[0], at[1]);
      DM.claim(G, G.p, site.x, site.y);
      let extra = '';
      // Medioevo: il Drago nasce addormentato nella Tana; si sveglia se lì c'è già un tuo Mago
      if (T[k].lair) { nu.zz = 1; extra = DM.dragonWake(G, G.p) || ' Dorme nella Tana: per svegliarlo porta un tuo Mago nella Tana.'; }
      if (k === 'X' || k === 'A') {   // in regalo un Carro
        const v = G.units[G.units.length - 1];
        DM.addUnit(G, 'C', G.p, at[0], at[1]).carried = v.id;   // parte già a bordo
        extra = ' In regalo un Carro, già a bordo.';
      }
      return DM.nameOf(k) + ' ' + DM.agr(k, G.p, 'creat') + ' in ' + DM.nameOf(site.k) + '.' + extra;
    }
    if (k === 'bomba' || k === 'superbomba' || DM.POTIONS[k]) {
      DM.purse(G, site).mat[k] = (DM.purse(G, site).mat[k] || 0) + 1;
      return DM.nameOf(k) + (k === 'bomba' && DM.isAntica && DM.isAntica() ? ' create in ' : k === 'bomba' && DM.isPolvere && DM.isPolvere() ? ' creati in ' : ' creata in ') + DM.nameOf(site.k) + '.';   // le Frecce infuocate (Antichità)
    }
    q.res[k] = (q.res[k] || 0) + 1;
    return DM.nameOf(k) + (DM.FEM_SITES.includes(k) ? ' comprata: la trovi' : ' comprato: lo trovi') + ' nella riserva.';   // Miniera, Città, Coltivazione, Tana: femminile
  };

  // 7.2: l'Accampamento diventa Città pagando la differenza
  DM.upgradeCamp = function (G, site) {
    if (!site || site.o !== G.p || site.k !== 'acc') return 'Seleziona un tuo Accampamento.';
    if (!DM.COST.citta) return 'In questa modalità gli Accampamenti non diventano Città.';
    if (DM.NO_CITY.includes(DM.bAt(G, site.x, site.y))) return 'Niente città in ' + DM.BIOME_NAME.G + ', Palude o Alta montagna.';
    const ops = DM.COST.citta.map(o => ({ m: o.m - DM.COST.acc[0].m, r: o.r }));
    if (!DM.pay(DM.payInvs ? DM.payInvs(G, site) : [DM.purse(G, site)], ops)) return 'Servono in questo Accampamento: ' + ops.map(DM.costText).join(' oppure ') + '.';
    if (DM.balanceMoney) DM.balanceMoney(G, G.p);
    site.k = 'citta'; site.hp += DM.BUILDING_HP.citta - DM.BUILDING_HP.acc; site.r0 = G.round;
    return 'L’Accampamento ora è una Città.';
  };

  // ---- Carichi (Carro, Nave Carro, Aereo Carro; un po' anche Nave, Sottomarino, Elicottero, Carrarmato): soldi a multipli di 1000, materiali a peso 1 ----
  // Punti occupati da una cosa: sempre interi, arrotondati per eccesso (decisione dell'utente: 20.000 soldi = 1 punto)
  const perOf = m => m === 'mon' ? DM.MONEY_PER_POINT : DM.PER_POINT[m];
  DM.itemPts = (m, q) => q > 0 ? Math.ceil(q / perOf(m) - 1e-9) : 0;
  DM.cargoPts = g => DM.itemPts('mon', g.mon) + DM.ITEMS.reduce((s, m) => s + DM.itemPts(m, g.mat[m] || 0), 0);
  const cargo = c => c.cg || (c.cg = { mon: 0, mat: {} });
  const lotOf = m => m === 'mon' ? 1000 : DM.unitOf(m) === 't' ? .1 : 1;
  DM.cargoNear = (G, site) => G.units.filter(u => u.o === G.p && DM.CARGO_CAP[u.t] && Math.hypot(u.x - site.x, u.y - site.y) <= 1);
  // quanto ci sta ancora della cosa m nel mezzo c: i punti liberi più quelli che questa cosa occupa già, meno quello che c'è già
  DM.cargoRoom = function (c, m) {
    const g = c.cg || { mon: 0, mat: {} }, per = perOf(m), cur = m === 'mon' ? g.mon : (g.mat[m] || 0);
    return (DM.CARGO_CAP[c.t] - DM.cargoPts(g) + DM.itemPts(m, cur)) * per - cur;
  };
  DM.canLoad = (c, m) => DM.cargoRoom(c, m) + 1e-6 >= lotOf(m);   // ci sta almeno un pezzo (1000 soldi o 1 kg)?
  DM.loadCargo = function (G, c, site, m, qty) {
    if (!c || !DM.CARGO_CAP[c.t] || c.o !== G.p) return 'Serve un tuo mezzo che porta merci (Carro, Nave Carro, Aereo Carro, Nave, Sottomarino, Elicottero o Carrarmato).';
    if (!site || site.o !== c.o) return 'Si carica solo dai tuoi edifici (negli edifici degli altri si può solo scaricare).';
    if (Math.hypot(c.x - site.x, c.y - site.y) > 1) return 'Il veicolo deve essere entro 1 cm dall’edificio.';
    if (c.t === 'A' && site.k !== 'aer' && !G.sites.some(s => s.o === G.p && s.k === 'aer' && Math.hypot(s.x - c.x, s.y - c.y) <= .3)) return 'L’Aereo Carro carica e scarica solo in un Aeroporto.';
    const I = DM.purse(G, site), g = cargo(c), lot = lotOf(m), room = DM.cargoRoom(c, m);
    const have = m === 'mon' ? I.mon : (I.mat[m] || 0);
    const n = Math.floor(Math.min(have, room + 1e-6, qty > 0 ? qty : Infinity) / lot + 1e-6) * lot;
    if (n <= 0) return 'Non c’è spazio (o niente da caricare).';
    if (m === 'mon') { I.mon -= n; g.mon += n; } else { I.mat[m] = r3(I.mat[m] - n); g.mat[m] = r3((g.mat[m] || 0) + n); }
    return 'Caricati ' + (m === 'mon' ? DM.fmtN(n) + ' soldi' : DM.fmtQty(m, n) + ' di ' + DM.nameOf(m).toLowerCase()) + '.';
  };
  DM.unloadCargo = function (G, c, site, m, qty) {
    if (!c || !c.cg || c.o !== G.p) return 'Niente da scaricare.';
    if (Math.hypot(c.x - site.x, c.y - site.y) > 1) return 'Il veicolo deve essere entro 1 cm dall’edificio.';
    if (c.t === 'A' && site.k !== 'aer' && !G.sites.some(s => s.o === G.p && s.k === 'aer' && Math.hypot(s.x - c.x, s.y - c.y) <= .3)) return 'L’Aereo Carro carica e scarica solo in un Aeroporto.';
    const I = DM.purse(G, site), g = c.cg, keys = m ? [m] : ['mon'].concat(DM.ITEMS);
    let moved = 0;
    keys.forEach(k => {
      const have = k === 'mon' ? g.mon : (g.mat[k] || 0), lot = lotOf(k);
      const n = Math.floor(Math.min(have, m && qty > 0 ? qty : Infinity) / lot + 1e-6) * lot;
      if (n <= 0) return;
      if (k === 'mon') { g.mon -= n; I.mon += n; } else { g.mat[k] = r3(g.mat[k] - n); I.mat[k] = r3((I.mat[k] || 0) + n); }
      moved++;
    });
    // nell'edificio di un altro giocatore: un regalo (o la sua parte di uno scambio)
    return moved ? (site.o !== c.o ? '🎁 Consegnato a ' + G.names[site.o] + ' (' + DM.nameOf(site.k) + ').' : 'Scaricato in ' + DM.nameOf(site.k) + '.') : 'Niente da scaricare.';
  };

  // ---- Strade: soldi e materiali si spostano istantaneamente tra i tuoi edifici collegati da strade (anche passando dai ponti) ----
  // Un edificio attaccato (colpito da spari o Bombe) per 2 giri non manda e non riceve niente così.
  DM.ROAD_BLOCK = 2;
  DM.roadBlocked = (G, s) => s.atk !== undefined && G.round < s.atk + DM.ROAD_BLOCK;
  const mainOf = (G, s) => s.par ? DM.siteById(G, s.par) || s : s;
  // gli altri tuoi edifici collegati a s dalle tue strade (gli edifici interni valgono come la loro città)
  DM.roadLinked = function (G, s) {
    if (!s || (!G.roads.length && !G.regni)) return [];
    const inn = G.regni ? G.sites.filter(z => z.o === s.o).map(z => [z, DM.cityAround(G, z)]).filter(p => p[1]) : [];   // 👑 dentro la città: collegati da soli
    const o = s.o, start = mainOf(G, s).id, seen = new Set([start]), todo = [start];
    while (todo.length) {
      const cur = todo.pop();
      const next = G.roads.filter(r => r.o === o && (r.a === cur || r.b === cur)).map(r => r.a === cur ? r.b : r.a);
      if (typeof cur === 'string' && cur[0] === 'b') { const [bid, end] = cur.slice(1).split(':'); next.push('b' + bid + ':' + (end === '1' ? '2' : '1')); }
      inn.forEach(([z, c]) => { if (z.id === cur) next.push(c.id); else if (c.id === cur) next.push(z.id); });
      next.forEach(id => { if (!seen.has(id) && DM.nodePos(G, id)) { seen.add(id); todo.push(id); } });
    }
    return G.sites.filter(z => z.o === o && z !== s && seen.has(mainOf(G, z).id));
  };
  // sposta qty (vuoto = tutto) di m ('mon' o un materiale) da a a b
  DM.roadSend = function (G, a, b, m, qty) {
    if (!a || !b || a.o !== G.p || b.o !== G.p) return 'Scegli due tuoi edifici.';
    if (a === b) return 'Scegli un altro edificio.';
    const Ia = DM.purse(G, a), Ib = DM.purse(G, b);
    if (Ia === Ib) return 'Questi due edifici hanno già la stessa cassa.';
    if (!DM.roadLinked(G, a).includes(b)) return 'I due edifici non sono collegati dalle tue strade.';
    const blk = [a, b].find(s => DM.roadBlocked(G, s));
    if (blk) return (DM.siteProper(G, blk) || DM.nameOf(blk.k)) + ' è stato attaccato: fino al giro ' + (blk.atk + DM.ROAD_BLOCK) + ' niente spostamenti istantanei (usa un Carro).';
    const have = m === 'mon' ? Ia.mon : (Ia.mat[m] || 0);
    const n = Math.min(have, qty > 0 ? qty : Infinity);
    if (!(n > 0)) return 'Qui non ce n’è.';
    if (m === 'mon') { Ia.mon -= n; Ib.mon += n; } else { Ia.mat[m] = r3(Ia.mat[m] - n); Ib.mat[m] = r3((Ib.mat[m] || 0) + n); }
    return 'Spostati istantaneamente ' + (m === 'mon' ? DM.fmtN(n) + ' soldi' : DM.fmtQty(m, n) + ' di ' + DM.nameOf(m).toLowerCase()) + ' ' + DM.siteTo(G, b) + ' lungo le strade.';
  };

  // ---- Miniere (9) ----
  DM.mineError = function (G, x, y) {
    const b = DM.bAt(G, x, y);
    if (!(DM.cur(G).res.min > 0)) return 'Non hai Miniere in riserva.';
    if (!b || !DM.MINE_TABLE[b]) return 'Qui non si può scavare (serve terraferma: niente mare, fiumi, Banchisa o Lavico).';
    if (DM.terrAt(G, x, y) !== G.p) return 'Devi costruire dentro il tuo territorio.';
    if (!DM.troopNear(G, G.p, x, y, 2)) return 'Serve una tua truppa entro 2 cm.';
    if (G.sites.some(s => s.k === 'min' && Math.hypot(s.x - x, s.y - y) < DM.MINE_GAP)) return 'Troppo vicina a un’altra miniera (minimo ' + DM.MINE_GAP + ' cm).';
    return '';
  };
  // dice: risultato scelto (kit Maghi) oppure undefined per tirare il dado. Restituisce {err} o {die, mat, qty}.
  DM.buildMine = function (G, x, y, dice) {
    const err = DM.mineError(G, x, y);
    if (err) return { err };
    const q = DM.cur(G);
    let d;
    if (dice && q.dice > 0) { d = dice; q.dice--; } else d = DM.d6();
    const mt = DM.MINE_TABLE[DM.bAt(G, x, y)].split(' ')[d - 1];
    const s = DM.addSite(G, G.p, 'min', x, y, { mt });
    s.inv.mat[mt] = DM.QTY[mt];
    q.res.min--;
    return { die: d, mat: mt, qty: DM.QTY[mt], site: s };
  };

  // ---- Produzione a ogni giro ----
  DM.economyTick = function (G) {
    G.sites.forEach(s => {
      const age = G.round - s.r0;
      if (age <= 0) return;
      // Coltivazioni: una bacca ogni 5 giri, del bioma in cui si trovano
      if (s.k === 'col' && age % 5 === 0) {
        const kind = DM.BERRY_OF_BIOME[DM.bAt(G, s.x, s.y)];
        if (kind) s.inv.mat['bacca_' + kind] = (s.inv.mat['bacca_' + kind] || 0) + 1;
      }
      // Miniere: la stessa quantità ogni 5 giri, se sono ancora nel territorio del proprietario
      if (s.k === 'min' && age % 5 === 0 && DM.terrAt(G, s.x, s.y) === s.o) s.inv.mat[s.mt] = r3((s.inv.mat[s.mt] || 0) + (DM.mineMul ? Math.round(DM.QTY[s.mt] * DM.mineMul(G, s) * 10) / 10 : DM.QTY[s.mt]));   // 🧪 👑 Regni: i Lavoratori (js/contenti.js)
      // Rendita ogni 10 giri dalla costruzione. Una Città con meno di 5.000 soldi conta come Accampamento (7.2).
      if ((s.k === 'cap' || (s.k === 'citta' && s.inv.mon >= DM.CITY_MIN_MONEY)) && age % 10 === 0) s.inv.mon += Math.round((DM.INCOME[s.k] + (s.up || 0)) * (DM.incomeMul ? DM.incomeMul(G, s) : 1));   // 🧪 👑 Regni: la rendita dipende dagli abitanti
    });
    if (DM.balanceAll) DM.balanceAll(G);   // Classico: la Capitale tiene la maggioranza dei soldi
  };
})(globalThis.DM = globalThis.DM || {});
