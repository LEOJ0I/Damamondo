// Damamondo – la Battaglia (🧪 Laboratorio): due o più eserciti uno contro l'altro, senza economia.
// Si sceglie in Nuova partita (Tipo di partita: Battaglia) nelle epoche e in Damamondo, non nel Classico e con gli zombi.
//  - La grandezza decide i punti, la mappa e il limite di mosse e spari: piccola 50 punti, 1 foglio (30 × 21 cm), 8;
//    media 100 punti, 4 fogli (60 × 42), 12; grande 200 punti, 9 fogli (90 × 63), 16. I giri massimi sono provvisori.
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
    piccola: { name: 'Piccola', pts: 50, sz: 30, lim: 8, rounds: 60 },
    media: { name: 'Media', pts: 100, sz: 60, lim: 12, rounds: 80 },
    grande: { name: 'Grande', pts: 200, sz: 90, lim: 16, rounds: 100 }
  };
  DM.BATTLE_MODES = ['normale', 'antica', 'medioevo', 'polvere'];   // dove c'è la Battaglia (non nel Classico, con gli zombi e negli scenari)
  DM.BATTLE_MAX_PLAYERS = 4;
  DM.BATTLE_ZONE = 3;          // la zona di partenza: 3 cm dal bordo
  DM.BATTLE_SPACE = .6;        // due truppe schierate: almeno 0,6 cm tra l'una e l'altra
  const NO_BATTLE = 'CXA';     // Carri, navi da carico e Aereo Carro: senza economia non servono
  const FIXED = { medioevo: { E: 35 } };   // prezzi decisi a mano (il Drago)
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
  DM.battleZone = function (G, o) {
    const z = DM.BATTLE_ZONE, W = DM.W, H = DM.H, s = G.bat.sides[o];
    return [{ x0: 0, y0: 0, x1: z, y1: H }, { x0: W - z, y0: 0, x1: W, y1: H }, { x0: z, y0: 0, x1: W - z, y1: z }, { x0: z, y0: H - z, x1: W - z, y1: H }][s];
  };
  DM.inBattleZone = (G, o, x, y) => { const r = DM.battleZone(G, o); return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1; };
  DM.battleSideName = (G, o) => SIDE_NAME[G.bat.sides[o]];

  // ---- la preparazione: punti a tutti, ponti sul fiume, si comincia a schierare ----
  DM.battleSetup = function (G, k) {
    const S = DM.BATTLE_SIZES[k] || DM.BATTLE_SIZES.piccola;
    G.bat = { k: DM.BATTLE_SIZES[k] ? k : 'piccola', dep: true, sides: Array.from({ length: G.np }, (_, i) => i), rounds: S.rounds };
    for (let o = 0; o < G.np; o++) G.players[o] = { kit: 0, sold: '', out: false, noCap: false, dice: 0, res: {}, pts: S.pts };
    // i ponti già fatti sul fiume (di livello 2: ci passano tutti)
    (G.map.bat ? G.map.bat.bridges : []).forEach(([x1, y1, x2, y2]) => {
      const pl = DM.bridgePlan(G, x1, y1, x2, y2, 2);
      if (pl.err) return;
      const br = { o: -1, x: (pl.a[0] + pl.b[0]) / 2, y: (pl.a[1] + pl.b[1]) / 2, x1: pl.a[0], y1: pl.a[1], x2: pl.b[0], y2: pl.b[1], lv: 2, hp: DM.BRIDGE_HP[2] };
      DM.bridgeId(G, br); G.bridges.push(br);
    });
    // dove possono stare le navi: l'acqua dentro le zone di partenza
    G.bat.water = G.players.map((q, o) => { const r = DM.battleZone(G, o); for (let y = r.y0 + .25; y < r.y1; y += .5) for (let x = r.x0 + .25; x < r.x1; x += .5) if (DM.WATER.includes(DM.bAt(G, x, y))) return o; return -1; }).filter(o => o >= 0);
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
    G.units = G.units.filter(v => v !== u);
    const q = DM.cur(G); q.res[u.t] = (q.res[u.t] || 0) + 1;
    return DM.trName(u.t) + ' ' + DM.agr(u.t, G.p, 'tornat') + ' nella riserva.';
  };

  // ---- schierare: nella tua zona di partenza (prima della battaglia e con i rinforzi) ----
  const deploy0 = DM.deploy;
  DM.deploy = function (G, t, x, y) {
    if (!G.bat) return deploy0(G, t, x, y);
    const q = DM.cur(G);
    if (!(q.res[t] > 0)) return 'Non hai ' + DM.trName(t) + ' in riserva.';
    if (!DM.inBattleZone(G, G.p, x, y)) return 'Le truppe si mettono solo nella tua zona di partenza: la striscia colorata sul lato ' + DM.battleSideName(G, G.p) + '.';
    if (!DM.canStand(G, t, x, y)) return 'Terreno non valido per ' + DM.trName(t) + '.';
    if (T()[t].kind === 'air' && 'ZI'.includes(DM.bAt(G, x, y))) return 'Le truppe aeree non possono atterrare su Lavico o Banchisa.';
    const near = G.units.find(u => !u.carried && Math.hypot(u.x - x, u.y - y) < DM.BATTLE_SPACE);
    if (near) return 'Troppo vicino a un’altra truppa: lascia almeno ' + DM.fmtCm(DM.BATTLE_SPACE) + ' cm.';
    const u = DM.addUnit(G, t, G.p, x, y);
    q.res[t]--;
    if (!G.bat.dep) { u.m = true; u.s = true; u.rf = true; }   // i rinforzi: in questo turno arrivano e basta
    return DM.trName(t) + ' ' + DM.agr(t, G.p, 'schierat') + (G.bat.dep ? '.' : ': è un rinforzo, si muove e spara dal prossimo turno.');
  };

  // ---- durante lo schieramento niente mosse e niente spari ----
  const DEP = 'Prima si schierano le truppe: la battaglia comincia quando tutti hanno premuto «Pronto».';
  const wrapErr = name => { const f = DM[name]; if (f) DM[name] = function (G) { return G && G.bat && G.bat.dep ? DEP : f.apply(this, arguments); }; };
  ['moveUnit', 'shootError', 'healError', 'board', 'boardError', 'unboard', 'formArmy', 'pickError'].forEach(wrapErr);

  // ---- in battaglia non ci sono territori da conquistare, e il Drago combatte anche senza Mago (non c'è la Tana) ----
  const noBat = (name, empty) => { const f = DM[name]; if (f) DM[name] = function (G) { return G && G.bat ? empty() : f.apply(this, arguments); }; };
  noBat('claim', () => []); noBat('conquer', () => ''); noBat('conquestTick', () => '');
  noBat('dragonControl', () => ''); noBat('dragonTurn', () => '');

  // durante lo schieramento le truppe degli altri non si vedono (e non si toccano)
  const hidden0 = DM.hiddenFrom;
  DM.hiddenFrom = function (G, u, p) { return G && G.bat && G.bat.dep && u.o !== p ? true : hidden0.apply(this, arguments); };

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
    const best = left.slice().sort((a, b) => DM.battleValue(G, b, true) - DM.battleValue(G, a, true) || DM.battleValue(G, b) - DM.battleValue(G, a))[0];
    DM.endGame(G, best);
    return ' ⌛ Tempo scaduto (giro ' + G.bat.rounds + '): vince ' + G.names[best] + ', con ' + DM.battleValue(G, best, true) + ' punti di truppe ancora in campo.';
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
    if (G.phase === 'play' && G.round > r0 && G.round > G.bat.rounds) return msg + DM.battleTimeUp(G);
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
    const r = DM.battleZone(G, o), out = [], cx = DM.W / 2, cy = DM.H / 2, st = DM.BATTLE_SPACE + .1;
    for (let y = r.y0 + .4; y <= r.y1 - .4; y += st) for (let x = r.x0 + .4; x <= r.x1 - .4; x += st) {
      if (!DM.canStand(G, t, x, y) || ('ZI'.includes(DM.bAt(G, x, y)) && T()[t].kind === 'air')) continue;
      if (G.units.some(u => !u.carried && Math.hypot(u.x - x, u.y - y) < DM.BATTLE_SPACE)) continue;
      out.push([x, y]);
    }
    const front = G.bat.sides[o] < 2 ? ([x, y]) => Math.abs(x - cx) * 3 + Math.abs(y - cy) : ([x, y]) => Math.abs(y - cy) * 3 + Math.abs(x - cx);
    return out.sort((a, b) => front(a) - front(b));
  };
  const back = t => T()[t].heal || T()[t].siege || T()[t].spotter ? 2 : T()[t].range >= 1.5 && T()[t].kind === 'land' ? 1 : 0;
  DM.battleBotDeploy = function* (G) {
    const o = G.p, q = G.players[o];
    if (G.bat.dep) {
      const list = DM.battleBotArmy(G, o);
      list.forEach(t => DM.battleBuy(G, t));
      if (list.length) yield { kind: 'act', msg: G.names[o] + ' compra il suo esercito: ' + DM.composition(list.map(t => ({ t, o }))) + '.', x: {} };
    }
    const keys = Object.keys(q.res).filter(t => T()[t] && q.res[t] > 0).sort((a, b) => back(a) - back(b));
    let placed = 0, at = null;
    for (const t of keys) {
      while (q.res[t] > 0) {
        const sp = DM.battleSpots(G, o, t);
        // chi sta dietro lascia i primi posti a chi combatte
        const s = sp[Math.min(sp.length - 1, back(t) ? Math.floor(sp.length * .15 * back(t)) : 0)];
        if (!s || /^(Troppo|Le truppe|Terreno)/.test(DM.deploy(G, t, s[0], s[1]))) break;
        placed++; at = at || s;
      }
    }
    if (placed) yield { kind: 'act', msg: G.names[o] + (G.bat.dep ? ' schiera ' : ' fa entrare ') + placed + (placed === 1 ? ' truppa' : ' truppe') + (G.bat.dep ? ' nella sua zona di partenza.' : ' di rinforzo.'), at, x: {} };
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
        art('Si sceglie in «Nuova partita», alla voce «Tipo di partita» (solo col 🧪 Laboratorio acceso), in Damamondo e nelle epoche (Antichità, Medioevo, Polvere da sparo). Da 2 a ' + DM.BATTLE_MAX_PLAYERS + ' giocatori. Valgono le regole di Damamondo sulle truppe (mosse, spari, eserciti, biomi), ma non ci sono città, miniere, soldi, territori e carte dei giri.', 'Che cos’è') +
        art('La grandezza decide i punti a testa, la misura del campo e quante mosse e quanti spari si fanno a ogni turno (sempre gli stessi, dal primo all’ultimo giro). I giri massimi sono provvisori: si decidono giocando.', 'Grandezza') +
        table(['Grandezza', 'Punti', 'Campo', 'Mosse e spari', 'Giri max'], Object.keys(S).map(k => [S[k].name, S[k].pts, (S[k].sz === 30 ? '1 foglio' : (S[k].sz / 30) ** 2 + ' fogli') + ' (' + S[k].sz + ' × ' + Math.round(S[k].sz * .7) + ' cm)', S[k].lim, S[k].rounds])) +
        art('Il campo è una pianura con colline, boschi e paludi, e spesso un fiume con due o tre ponti già fatti (di livello 2: ci passano tutti). Lo stesso numero mappa dà sempre lo stesso campo.', 'Il campo di battaglia') +
        art('Le truppe si comprano con i punti. Il prezzo è il costo della truppa diviso quello della truppa base (Soldato, Spadaccino, Fante, Moschettiere), arrotondato, almeno 1 punto; il Drago vale 35. Non si comprano i Carri, le navi da carico e l’Aereo Carro (senza economia non servono) né l’Ariete (serve contro le mura). Le navi solo se nella tua zona di partenza c’è acqua.', 'Il negozio a punti') +
        table(['Epoca', 'Prezzi (punti)'], prices) +
        art('Ognuno ha una zona di partenza: una striscia di ' + DM.BATTLE_ZONE + ' cm lungo il suo bordo (il primo a sinistra, il secondo a destra, il terzo in alto, il quarto in basso). A turno ognuno compra le truppe e le mette nella sua zona, ad almeno ' + DM.fmtCm(DM.BATTLE_SPACE) + ' cm l’una dall’altra; poi preme «Pronto». Le truppe degli altri non si vedono finché la battaglia non comincia. Prima di «Pronto» una truppa si può togliere (torna nella riserva) e quelle in riserva si possono ridare indietro (tornano i punti).', 'Lo schieramento') +
        art('I punti che avanzano restano: durante la battaglia si comprano altre truppe, che entrano dalla tua zona di partenza. In quel turno arrivano e basta: si muovono e sparano dal turno dopo.', 'I rinforzi') +
        art('Il Drago combatte anche senza Mago (non c’è la Tana in cui tornare).', 'Il Drago') +
        art('Perde chi non ha più truppe, né in campo né in riserva, e non ha abbastanza punti per comprarne. Vince l’ultimo che resta. Allo scadere dei giri vince chi ha più punti di truppe ancora in campo.', 'Chi vince') +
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
