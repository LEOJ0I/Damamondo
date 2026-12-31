// Damamondo – la modalità Zombie: sei solo sulla mappa con il kit "Sopravvissuto"; dalle tane escono ondate di zombi
// sempre più forti. Si compra solo con i soldi (come nel Classico): la rendita delle città e gli zombi uccisi.
// Un Soldato ucciso da uno zombi diventa Zombi, un Carrarmato diventa Gigante. Ogni 10 ondate arriva il Boss.
// Funziona come il Classico: DM.setMode('zombie') cambia le tabelle di data.js; la modalità sta in G.map.opts.mode.
// Il giocatore degli zombi è un "bot" (G.bots[1] = livello): il suo turno lo gioca DM.zombieTurn. Nessun DOM qui.
(function (DM) {
  'use strict';
  const clone = o => JSON.parse(JSON.stringify(o));
  const r1 = x => Math.round(x * 10) / 10;

  // ---- gli zombi: camminano solo sulla terra (nei fiumi e nei laghi a metà velocità) ----
  // velocità nei biomi: gli zombi non si stancano, i terreni difficili li rallentano poco (al millimetro)
  const land = p => ({ P: p, D: r1(p * .8), G: r1(p * .8), L: r1(p * .8), T: p, M: r1(p * .8), A: r1(p * .6), H: p, V: p, Z: r1(p * .6), I: r1(p * .6) });
  // reach: fin dove arriva il colpo (cm); siege: moltiplica il danno sugli edifici; bounty: soldi a chi lo uccide
  const ZOMBIES = {
    Z: { name: 'Zombi', label: 'Z', kind: 'land', range: .6, dmg: 40, hp: 150, land: land(1), zombie: true, ford: .5, bounty: 1000 },
    R: { name: 'Corridore', label: 'R', kind: 'land', range: .6, dmg: 30, hp: 80, land: land(3), zombie: true, ford: .5, bounty: 1500 },
    G: { name: 'Gigante', label: 'G', kind: 'land', range: .8, dmg: 600, hp: 2500, land: land(.7), zombie: true, ford: .5, bounty: 8000, siege: 2, thaw: 1 },
    B: { name: 'Boss', label: 'B', kind: 'land', range: 1, dmg: 2000, hp: 15000, land: land(.9), zombie: true, ford: .5, bounty: 50000, siege: 2, thaw: 1 }   // thaw: congelati 1 giro solo (troppo grossi)
  };
  DM.ZOMBIES = ZOMBIES;
  DM.ZOMBIE_LEVELS = { facile: .7, normale: 1, difficile: 1.4 };
  DM.ZOMBIE_NEST = { hp: 8000, bounty: 20000, regrow: 3 };   // vita della tana, soldi se la distruggi, giri prima che ne nasca un'altra
  DM.ZOMBIE_INCOME = { cap: 5000 };                           // soldi a ogni giro (solo la Capitale: le Città qui non ci sono)

  // ---- le tabelle della modalità (come il Classico: si cambiano sul posto) ----
  const N = DM.MODE_TABLES.normale.T, Zm = clone(N);
  Object.assign(Zm.TROOPS, clone(ZOMBIES));
  const money = m => [{ m, r: {} }];
  Zm.COST = { S: money(3000), T: money(25000), E: money(20000), acc: money(8000), muro: money(2000), mina: money(5000),
    poz_congela: money(10000), bomba: money(15000), superbomba: money(60000) };
  DM.ZOMBIE_MINES = 8;   // mine posate al massimo, tutte insieme (e costano 5.000)
  Zm.INCOME = { cap: 0, citta: 0 };   // la rendita qui è a ogni giro (DM.zombieTick), non ogni 10
  Zm.SPAWNS = { cap: 'STE', citta: 'STE', acc: 'STE', porto: '', aer: 'E', col: '', min: '', tana: '' };
  Zm.BUILDING_HP.tana = DM.ZOMBIE_NEST.hp;
  Zm.POTIONS = { poz_congela: 'Congelamento' };
  Zm.UPGRADES = {};
  // niente Città: la Capitale è unica (se cade, hai perso). Gli Accampamenti servono per schierare le truppe più avanti
  Zm.BOMB.bomba.area = .6;   // contro le orde: la Bomba colpisce tutto entro 0,6 cm (senza radioattività)
  Zm.KITS = [{ name: 'Sopravvissuto', money: 20000, S: 6, T: 1, N: 0, E: 0, C: 0, acc: 0, citta: 0, porto: 0, min: 0, aer: 0 }];
  // mosse e spari: 3 mosse (una in più ogni 10 ondate) e 5 spari (uno in più ogni 5 ondate)
  const moveLimit = r => 3 + Math.floor((r - 1) / 10), shotLimit = r => 5 + Math.floor((r - 1) / 5);
  DM.MODE_TABLES.zombie = { T: Zm, S: { CITY_MIN_MONEY: 0, moveLimit, shotLimit } };
  DM.isZombie = () => DM.mode === 'zombie';
  DM.NAMES.tana = 'Tana degli zombi';

  // ---- aiutanti ----
  const ZO = 1;   // il giocatore degli zombi
  const zb = G => G.zb || (G.zb = { o: ZO, lvl: 'normale', nests: 3, regrow: [], pause: 0, best: 0, kills: 0, killed: {} });
  DM.zombieOwner = G => (G.zb ? G.zb.o : -1);
  DM.isZombieUnit = u => !!(u && DM.TROOPS[u.t] && DM.TROOPS[u.t].zombie);
  const human = G => G.players.findIndex((q, i) => i !== zb(G).o);
  const homeOf = G => { const o = human(G); return DM.capitalOf(G, o) || G.sites.find(s => s.o === o && s.k === 'citta') || null; };
  const nests = G => G.sites.filter(s => s.o === zb(G).o && s.k === 'tana');
  const wantNests = w => 3 + (w >= 10 ? 1 : 0) + (w >= 20 ? 1 : 0);

  // un punto di terra lontano dal giocatore per una nuova tana (almeno minD cm dalla Capitale, 8 dalle altre tane),
  // da cui gli zombi arrivano a piedi fino a te (stessa isola): le tane dall'altra parte del mare non servirebbero a niente
  function nestSpot(G, minD, any) {
    const home = homeOf(G), others = nests(G), mine = G.sites.filter(s => s.o === human(G));
    const F = home && DM.botField ? DM.botField(G, 'Z', zb(G).o, home.x, home.y) : null;
    let best = null, bs = -Infinity;
    for (let k = 0; k < 500; k++) {
      const x = 3 + DM.rand() * (DM.W - 6), y = 3 + DM.rand() * (DM.H - 6), b = DM.bAt(G, x, y);
      if (!b || DM.WATER.includes(b) || 'ZI'.includes(b) || !DM.canStand(G, 'Z', x, y)) continue;
      const dHome = home ? Math.hypot(home.x - x, home.y - y) : 99;
      if (dHome < minD || mine.some(s => Math.hypot(s.x - x, s.y - y) < 6)) continue;
      if (others.some(s => Math.hypot(s.x - x, s.y - y) < 8)) continue;
      if (F && !any && !(F.dist[F.cellOf(x, y)] < Infinity)) continue;   // any: anche dove non si arriva (l'isola del furbetto)
      const sc = -Math.abs(dHome - 13) + DM.rand() * 4;   // meglio a circa 13 cm: le prime ondate arrivano presto
      if (sc > bs) { bs = sc; best = [x, y]; }
    }
    return best;
  }
  function addNest(G) {
    const p = nestSpot(G, 11) || nestSpot(G, 8) || nestSpot(G, 6) || (zb(G).isle ? nestSpot(G, 8, true) : null);   // isola piccola: le tane un po' più vicine
    if (!p) return null;
    return DM.addSite(G, zb(G).o, 'tana', p[0], p[1]);
  }

  // ---- la trappola dell'isola (segretissima) ----
  // Capitale su un'isola dove gli zombi non arrivano a piedi: il Generale avvisa (un secondo tocco conferma). Per 3 giri
  // sembra di essere al sicuro; poi l'Ondata Ultra sbuca dal mare sulla tua isola (trofeo "Furbetto") e, se la distruggi
  // tutta, "Re dell'isola". Da lì gli zombi escono dal mare a ogni ondata, e la partita non vale per il record.
  function isleAt(G, x, y) {
    const F = DM.botField(G, 'Z', ZO, x, y);
    for (let j = 0; j < Math.round(DM.H / .5); j++) for (let i = 0; i < Math.round(DM.W / .5); i++) {
      const c = j * Math.round(DM.W / .5) + i;
      if (F.dist[c] < Infinity && Math.hypot((i + .5) * .5 - x, (j + .5) * .5 - y) >= 6) return false;   // c'è posto per una tana raggiungibile
    }
    return true;
  }
  DM.zombieCapWarn = function (G, x, y) {
    const Z = zb(G);
    if (!isleAt(G, x, y)) { Z.warnAt = null; return ''; }
    if (Z.warnAt && Math.hypot(Z.warnAt[0] - x, Z.warnAt[1] - y) < 1.5) { Z.isle = true; return ''; }
    Z.warnAt = [x, y];
    return '🤔 Il Generale: «Hmm… un’isoletta tutta per te. Sembra un posto fin troppo sicuro…» Sei sicuro? Tocca di nuovo lo stesso punto per mettere qui la Capitale, oppure scegli un altro posto.';
  };
  // punti della tua isola lungo la costa, dove gli zombi sbucano dal mare
  function coastSpots(G, F) {
    const home = homeOf(G), out = [], mine = G.units.filter(u => u.o === human(G));
    if (!home) return out;
    for (let r = .6; r <= 9; r += .3) for (let a = 0; a < 40; a++) {   // (anche vicinissimo: sulle isolette minuscole)
      const x = home.x + Math.cos(a * Math.PI / 20) * r, y = home.y + Math.sin(a * Math.PI / 20) * r;
      if (!DM.canStand(G, 'Z', x, y) || !(F.dist[F.cellOf(x, y)] < Infinity)) continue;
      if (![0, 1, 2, 3, 4, 5].some(k => DM.WATER.includes(DM.bAt(G, x + Math.cos(k * 1.047) * .45, y + Math.sin(k * 1.047) * .45) || 'S'))) continue;
      if (mine.some(u => Math.hypot(u.x - x, u.y - y) < .4)) continue;
      out.push([x, y]);
    }
    return out;
  }
  // l'Ondata Ultra: 3 parti, una per giro (con il livello)
  DM.ULTRA = [{ Z: 10, R: 4, G: 1, B: 0 }, { Z: 10, R: 5, G: 2, B: 1 }, { Z: 12, R: 6, G: 3, B: 2 }];   // 3 Boss in tutto
  DM.ULTRA_BOSS = 15000;   // il Boss dell'Ondata Ultra (come quello dell'ondata 10)
  function fromSea(G, wave, F) {
    const spots = coastSpots(G, F), o = zb(G).o;
    if (!spots.length) return 0;
    // sbucano da tutti i lati: ogni zombi dal punto della costa più vicino alla sua direzione (giro completo attorno alla Capitale)
    const home = homeOf(G), tot = ['B', 'G', 'R', 'Z'].reduce((t, k) => t + (wave[k] || 0), 0), a0 = DM.rand() * Math.PI * 2;
    const ang = p => Math.atan2(p[1] - home.y, p[0] - home.x), gap = (a, b) => Math.abs(((a - b) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
    let k = 0;
    ['B', 'G', 'R', 'Z'].forEach(t => { for (let i = 0; i < (wave[t] || 0); i++, k++) {
      const want = a0 + (k * 2.399963) % (2 * Math.PI);   // l'angolo d'oro: punti sparsi in modo uniforme
      const p = spots.reduce((b, q) => gap(ang(q), want) < gap(ang(b), want) ? q : b), u = DM.addUnit(G, t, o, p[0] + (DM.rand() - .5) * .3, p[1] + (DM.rand() - .5) * .3);
      if (zb(G).ultra && !zb(G).ultraEnd) u.ultra = true;   // zombi dell'Ondata Ultra (per "Re dell'isola" vanno distrutti tutti)
      if (!DM.canStand(G, t, u.x, u.y)) { u.x = u.px = p[0]; u.y = u.py = p[1]; }
      if (t === 'B') { u.hp = DM.ULTRA_BOSS; u.mx = u.hp; }
    } });
    return k;
  }
  const mine0 = G => DM.trophyMe && DM.trophyMe(G) >= 0;

  // ---- inizio: dopo la Capitale del giocatore nascono gli zombi e le prime tane ----
  DM.zombieStart = function (G, lvl) {
    const Z = zb(G); Z.o = ZO; Z.lvl = DM.ZOMBIE_LEVELS[lvl] ? lvl : (G.bots && G.bots[ZO]) || Z.lvl;
    G.players[ZO] = { kit: 0, sold: '', out: false, noCap: false, dice: 0, res: {}, zombie: true };
    const q = G.players[human(G)];
    q.res.T = (q.res.T || 0) + (DM.KITS[0].T || 0);
    G.sites = G.sites.filter(s => !(s.o === human(G) && s.par));   // niente Aeroporto gratis: qui gli Elicotteri si comprano
    for (let i = 0; i < wantNests(1); i++) addNest(G);
    if (Z.isle) Z.trapAt = G.round + 3;   // l'isola del furbetto: la sorpresa arriva all'ondata 4
    G.p = human(G); G.phase = 'play';
    return '🧟 Le tane degli zombi sono comparse! Schiera le truppe e preparati: alla fine del tuo turno arriva la prima ondata.';
  };

  // ---- le ondate: quanti zombi (con il livello) ----
  DM.zombieWave = function (w, lvl) {
    const f = DM.ZOMBIE_LEVELS[lvl] || 1, n = x => x > 0 ? Math.max(1, Math.round(x * f)) : 0;
    return { Z: n(1 + Math.floor(w / 2)), R: w >= 4 ? n(1 + Math.floor((w - 4) / 2)) : 0, G: w >= 6 ? n(1 + Math.floor((w - 6) / 3)) : 0, B: w % 10 === 0 ? 1 : 0 };
  };
  // un punto libero vicino alla tana dove lo zombi t può stare
  // (F: la mappa dei percorsi verso casa tua: lo zombi nasce dove può arrivare fino a te)
  function spawnAt(G, s, t, k, F) {
    for (let r = .4; r <= 1.6; r += .2) for (let a = 0; a < 12; a++) {
      const ang = (k * 2.4 + a * Math.PI / 6), x = s.x + Math.cos(ang) * r, y = s.y + Math.sin(ang) * r;
      if (DM.canStand(G, t, x, y) && (!F || F.dist[F.cellOf(x, y)] < Infinity)) return [x, y];
    }
    return [s.x, s.y];
  }

  // ---- soldi per gli zombi uccisi (li chiama cleanupDead) ----
  DM.zombieBounty = function (G, dead) {
    if (!G.zb || !dead.length) return;
    const Z = zb(G), home = homeOf(G);
    let n = 0;
    dead.forEach(u => {
      if (u.o !== Z.o || !DM.TROOPS[u.t] || !DM.TROOPS[u.t].zombie) return;
      n += DM.TROOPS[u.t].bounty || 0; Z.kills++; Z.killed[u.t] = (Z.killed[u.t] || 0) + 1;
      if (u.t === 'B') Z.pause = G.round + 1;   // battuto il Boss: le tane si fermano per un giro
    });
    if (n && home) { home.inv.mon += n; Z.earned = (Z.earned || 0) + n; }
  };
  // una tana distrutta: soldi, e fra 3 giri ne nasce un'altra (la chiama destroySite)
  DM.nestDestroyed = function (G, s) {
    const Z = zb(G), home = homeOf(G);
    if (home) home.inv.mon += DM.ZOMBIE_NEST.bounty;
    Z.regrow.push(G.round + DM.ZOMBIE_NEST.regrow);
    return ' 🕳️ Tana distrutta! +' + DM.fmtN(DM.ZOMBIE_NEST.bounty) + ' soldi. Fra ' + DM.ZOMBIE_NEST.regrow + ' giri ne nasce un’altra.';
  };
  // a ogni giro: la rendita delle città (la chiama DM.tick)
  DM.zombieTick = function (G) {
    if (!G.zb) return '';
    G.sites.filter(s => s.o !== zb(G).o && DM.ZOMBIE_INCOME[s.k]).forEach(s => { s.inv.mon += DM.ZOMBIE_INCOME[s.k]; });
    return '';
  };

  // ---- il turno degli zombi ----
  // bersagli: le truppe di terra e di mare del giocatore (non gli Elicotteri: volano) e i suoi edifici
  function targets(G) {
    const o = human(G);
    // (anche gli Elicotteri: Zombi e Corridori ci saltano sopra quando volano bassi per sparare)
    return G.units.filter(u => u.o === o && !u.carried && u.hp > 0).map(u => ({ u, x: u.x, y: u.y }))
      .concat(G.sites.filter(s => s.o === o && !s.par).map(s => ({ s, x: s.x, y: s.y })));
  }
  const reach = (z, t) => DM.TROOPS[z.t].range + (t.s ? .35 : 0);   // gli edifici sono un po' più grandi
  DM.ZOMBIE_ROCK = 2;   // Giganti e Boss lanciano sassi agli Elicotteri fino a 2 cm
  // colpo di uno zombi: sulla truppa o sull'edificio; i Soldati uccisi diventano Zombi, i Carrarmati Giganti
  function hit(G, z, t, turned) {
    const d = DM.TROOPS[z.t];
    if (t.u) {
      if (!G.units.includes(t.u) || t.u.hp <= 0) return '';   // già caduto in questo turno: si rialza una volta sola
      t.u.hp -= d.dmg;
      if (t.u.hp <= 0 && (t.u.t === 'S' || t.u.t === 'T')) turned.push({ t: t.u.t === 'S' ? 'Z' : 'G', x: t.u.x, y: t.u.y });
      return '';
    }
    if (!G.sites.includes(t.s)) return '';
    t.s.hp -= d.dmg * (d.siege || 1);
    return t.s.hp <= 0 ? DM.destroySite(G, t.s) : '';
  }
  DM.zombieTurn = function* (G) {
    const Z = zb(G), o = Z.o, w = G.round;
    const name = G.names[o];
    // 1. le tane: quelle distrutte ricrescono, e con le ondate ne nascono di nuove
    Z.regrow = Z.regrow.filter(r => { if (r > G.round) return true; addNest(G); return false; });
    while (nests(G).length + Z.regrow.length < wantNests(w)) if (!addNest(G)) break;
    // 2. l'ondata (non se è appena caduto il Boss)
    const f = DM.ZOMBIE_LEVELS[Z.lvl] || 1, scale = W => Object.fromEntries(Object.entries(W).map(([t, n]) => [t, t === 'B' ? n : Math.round(n * f)]));
    const Fh = Z.isle && homeOf(G) ? DM.botField(G, 'Z', o, homeOf(G).x, homeOf(G).y) : null;
    // l'isola: distrutti tutti gli zombi dell'Ondata Ultra (Boss compreso) con la Capitale ancora in piedi → Re dell'isola
    if (Z.ultraEnd && !Z.king && !G.units.some(u => u.ultra) && !G.players[human(G)].out) { Z.king = true; Z.alert = { k: 're' }; if (mine0(G)) DM.Trophies.unlock('reisola'); yield { kind: 'act', msg: '👑🏝️ Hai distrutto tutta l’Ondata Ultra! Sei il Re dell’isola.' }; }
    if (Z.isle && w >= Z.trapAt && (Z.ultra || 0) < DM.ULTRA.length) {   // la sorpresa: l'Ondata Ultra sbuca dal mare
      Z.ultra = (Z.ultra || 0) + 1; Z.cheat = true;
      Z.alert = { k: 'ultra', n: Z.ultra };   // il Generale lo annuncia all'inizio del tuo turno
      if (Z.ultra === 1 && mine0(G)) DM.Trophies.unlock('furbetto');
      const n = fromSea(G, scale(DM.ULTRA[Z.ultra - 1]), Fh);
      if (Z.ultra === DM.ULTRA.length) Z.ultraEnd = w;
      yield { kind: 'act', msg: (Z.ultra === 1 ? '😏 Pensavi di essere furbo? Gli zombi hanno imparato a nuotare… ' : '') + '⚠️ ONDATA ULTRA ' + Z.ultra + '/' + DM.ULTRA.length + ': ' + n + ' zombi sbucano dal mare sulla tua isola!', at: [homeOf(G).x, homeOf(G).y] };
    } else if (Z.pause >= G.round) yield { kind: 'act', msg: '😮‍💨 Il Boss è caduto: le tane tacciono per un giro.' };
    else if (Z.isle && Z.ultra && w >= Z.ultraEnd + 3) {   // dopo la sorpresa (e 2 giri di respiro): ogni ondata esce dal mare
      const n = fromSea(G, DM.zombieWave(w, Z.lvl), Fh);
      yield { kind: 'act', msg: '🌊🧟 Ondata ' + w + ': ' + n + ' zombi sbucano dal mare!', at: [homeOf(G).x, homeOf(G).y] };
    } else {
      const wave = DM.zombieWave(w, Z.lvl), ns = nests(G), h0 = homeOf(G), F0 = h0 && DM.botField ? DM.botField(G, 'Z', o, h0.x, h0.y) : null;
      if (ns.length) {
        let k = 0;
        ['B', 'G', 'R', 'Z'].forEach(t => {
          for (let i = 0; i < wave[t]; i++, k++) {
            const s = ns[k % ns.length], p = spawnAt(G, s, t, k, F0), u = DM.addUnit(G, t, o, p[0], p[1]);
            if (t === 'B') { u.hp = DM.TROOPS.B.hp * Math.max(1, w / 10); u.mx = u.hp; }
          }
        });
        Z.best = Math.max(Z.best || 0, w);
        const parts = [['Z', 'zombi'], ['R', 'corridori'], ['G', 'giganti'], ['B', 'BOSS']].filter(([t]) => wave[t]).map(([t, n]) => wave[t] + ' ' + (wave[t] === 1 && t !== 'B' ? { Z: 'zombi', R: 'corridore', G: 'gigante' }[t] : n));
        yield { kind: 'act', msg: (wave.B ? '👑 ' : '🧟 ') + 'Ondata ' + w + ': ' + parts.join(', ') + '!', at: [ns[0].x, ns[0].y] };
      }
    }
    // 3. ogni zombi va verso la cosa tua più vicina e la colpisce se ci arriva (le mura li fermano, le mine scoppiano)
    const turned = [];
    let moved = 0, hits = 0, msg = '';
    // la strada verso casa tua: una mappa dei percorsi dalla tua Capitale (per tutti gli zombi, aggira mare e laghi)
    const home = homeOf(G), F = home && DM.botField ? DM.botField(G, 'Z', o, home.x, home.y) : null, GW = Math.round(DM.W / .5);
    // i punti del percorso (uno ogni casella di 0,5 cm) dallo zombi verso casa tua, per circa "ahead" cm
    const pathPts = (z, ahead) => {
      if (!F) return [];
      let c = F.cellOf(z.x, z.y);
      if (!(F.dist[c] < Infinity)) { const n = F.near(z.x, z.y, 1.5); if (n[0] < 0) return []; c = n[0]; }
      const out = [];
      let len = 0;
      for (let k = c, i = 0; i < 200 && F.prev[k] >= 0 && len < ahead; i++) {
        const nx = F.prev[k];
        len += Math.hypot((k % GW) - (nx % GW), Math.floor(k / GW) - Math.floor(nx / GW)) * .5;
        k = nx; out.push([(k % GW + .5) * .5, (Math.floor(k / GW) + .5) * .5]);
      }
      return out;
    };
    // un pezzo di strada: con la velocità che resta (bud), le mura fermano, le mine scoppiano. Restituisce quanto resta, o -1 se fermo
    const step = (z, x, y, bud) => {
      const plan = DM.planStraight(G, [z], x, y, bud);
      let dx = plan.dx, dy = plan.dy;
      const mine = DM.mineOnPath(G, [z], z.x, z.y, [[dx, dy]]);
      if (mine) { dx = mine.dx; dy = mine.dy; }
      if (Math.hypot(dx, dy) > .005) { z.x += dx; z.y += dy; z.px = z.x; z.py = z.y; moved++; }
      if (mine) { msg += DM.explodeMine(G, mine.m, [z]); return -1; }
      // fermato da un muro: lo colpisce
      if (plan.wall) { const wl = plan.wall; wl.hp -= DM.TROOPS[z.t].dmg * (DM.TROOPS[z.t].siege || 1); if (wl.hp <= 0) msg += DM.breakWall(G, wl); hits++; return -1; }
      return Math.hypot(z.x - x, z.y - y) < .02 ? plan.left : plan.left > .02 ? -2 : -1;   // -2: sbarrato dal terreno (ma resta velocità)
    };
    const zs = G.units.filter(u => u.o === o && DM.TROOPS[u.t] && DM.TROOPS[u.t].zombie);
    let rocks = 0;
    for (const z of zs) {
      if (!G.units.includes(z) || DM.frozen(G, z) || G.phase !== 'play') continue;
      // Giganti e Boss: un sasso all'Elicottero più vicino (fino a 2 cm), invece di camminare
      if (z.t === 'G' || z.t === 'B') {
        const h = G.units.filter(u => u.o === human(G) && !u.carried && u.hp > 0 && DM.TROOPS[u.t].kind === 'air' && Math.hypot(u.x - z.x, u.y - z.y) <= DM.ZOMBIE_ROCK)
          .sort((a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y))[0];
        if (h) { h.hp -= DM.TROOPS[z.t].dmg; rocks++; hits++; continue; }
      }
      const T = targets(G);
      if (!T.length) break;
      const t = T.reduce((a, b) => Math.hypot(b.x - z.x, b.y - z.y) < Math.hypot(a.x - z.x, a.y - z.y) ? b : a);
      let d = Math.hypot(t.x - z.x, t.y - z.y), bud = 1;
      const spd = DM.TROOPS[z.t].land.P;
      // verso casa tua segue la strada (aggira l'acqua) fino a poco prima del bersaglio; poi, o per bersagli altrove, dritto.
      // Se la via dritta è sbarrata dall'acqua, riprende la strada verso casa tua.
      const follow = (until) => {
        for (const [x, y] of pathPts(z, spd * 2 + 1)) {
          if (Math.hypot(t.x - z.x, t.y - z.y) <= until) break;
          let r = step(z, x, y, bud);
          // un angolo d'acqua: prova a "girarci attorno" (prima in orizzontale e poi in verticale, o il contrario)
          if (r === -2) { const x0 = z.x, y0 = z.y; for (const [mx, my] of [[x, y0], [x0, y]]) { const r1 = step(z, mx, my, bud); if (r1 >= 0) { r = step(z, x, y, r1); if (r !== -2) break; } } }
          if (r === -2) { skips++; if (skips > 4) break; continue; }   // ancora niente: prova il punto dopo
          bud = r;
          if (bud <= 1e-6 || !G.units.includes(z)) break;
        }
      };
      let skips = 0;
      const nearHome = home && Math.hypot(t.x - home.x, t.y - home.y) < 3;
      if (F && nearHome && d > reach(z, t) + .6) follow(reach(z, t) + .6);
      if (!G.units.includes(z)) continue;
      d = Math.hypot(t.x - z.x, t.y - z.y);
      // dritto solo se il bersaglio non è casa tua, oppure se la strada l'ha già portato lì vicino (sennò torna contro l'acqua)
      if (bud > 1e-6 && d > reach(z, t) * .9 && (!F || !nearHome || d <= reach(z, t) + .7)) {
        // si ferma poco prima del bersaglio (non ci sale sopra)
        const stop = Math.max(0, d - reach(z, t) * .8), x0 = z.x, y0 = z.y;
        const left = step(z, z.x + (t.x - z.x) / d * stop, z.y + (t.y - z.y) / d * stop, bud);
        if (!G.units.includes(z)) continue;
        if (left < 0 && F && Math.hypot(z.x - x0, z.y - y0) < .1) { bud = 1; follow(reach(z, t) + .6); }   // sbarrato: la strada
        if (!G.units.includes(z)) continue;
        d = Math.hypot(t.x - z.x, t.y - z.y);
      }
      if (d <= reach(z, t) + 1e-9) { msg += hit(G, z, t, turned); hits++; }
      else if ((G.walls || []).length) {   // davanti a un muro che lo separa dal bersaglio: lo prende a pugni
        const wl = DM.wallBlocker(G, o, z.x, z.y, t.x, t.y);
        if (wl && DM.segD(z.x, z.y, wl) <= reach(z, t)) { wl.hp -= DM.TROOPS[z.t].dmg * (DM.TROOPS[z.t].siege || 1); if (wl.hp <= 0) msg += DM.breakWall(G, wl); hits++; }
      }
    }
    // i morti: i Soldati e i Carrarmati uccisi si rialzano come zombi
    const dead = DM.cleanupDead(G);
    turned.forEach(c => { const u = DM.addUnit(G, c.t, o, c.x, c.y); u.risen = true; });
    const lost = dead.filter(u => u.o !== o).length;
    yield { kind: 'act', msg: '🧟 Gli zombi avanzano' + (hits ? ' e attaccano' : '') + '.' + (rocks ? ' 🪨 ' + (rocks === 1 ? 'Un sasso colpisce' : rocks + ' sassi colpiscono') + ' i tuoi Elicotteri!' : '') + (lost ? ' Hai perso ' + lost + (lost === 1 ? ' truppa' : ' truppe') + '.' : '') +
      (turned.length ? ' 😱 ' + turned.length + (turned.length === 1 ? ' si è rialzata come zombi!' : ' si sono rialzate come zombi!') : '') + msg };
    void name; void moved;
  };

  // ---- il capitolo delle regole (menu Regole) ----
  DM.zombieRulesHTML = () => DM.plainRules(function () {
    const { art, box, table, n, dec } = DM.ruleBook('Z'), K = Zm.KITS[0], Z = ZOMBIES, NE = DM.ZOMBIE_NEST, L = DM.ZOMBIE_LEVELS;
    const W = lvl => { const w = DM.zombieWave(8, lvl), q = (v, one, many) => v + ' ' + (v === 1 ? one : many); return q(w.Z, 'Zombi', 'Zombi') + ', ' + q(w.R, 'Corridore', 'Corridori') + ' e ' + q(w.G, 'Gigante', 'Giganti'); };
    return '<section class="rule" id="regZ"><h3>🧟 Modalità Zombie</h3>' +
      art('Sei da solo contro gli zombi, su una mappa generata (senza mappe segrete). Conta quante ondate resisti: il gioco si ricorda il tuo record per ogni livello, Facile, Normale e Difficile. Valgono le regole di Damamondo, tranne dove questo capitolo dice altro.', 'Che cos’è') +
      art(`Il kit è uno solo, «Sopravvissuto»: la Capitale, ${n(K.money)} soldi, ${K.S} Soldati e ${K.T} Carrarmato.`, 'Kit') +
      art(`Cominci con ${moveLimit(1)} mosse e ${shotLimit(1)} spari a turno. Guadagni una mossa ogni 10 ondate e uno sparo ogni 5.`, 'Mosse e spari') +
      art('Se cade la Capitale la partita è finita. Città nuove non ne puoi fare: compri solo Accampamenti, per schierare le truppe più lontano, e non si trasformano in Città.', 'Una sola Capitale') +
      '<h4>Gli zombi</h4>' +
      art(`Escono dalle tane, che nascono lontano dalla Capitale, dove possono arrivare da te a piedi. Sono 3 all’inizio, 4 dall’ondata 10 e 5 dall’ondata 20, con ${n(NE.hp)} di vita ciascuna. Se ne distruggi una prendi ${n(NE.bounty)} soldi, però dopo ${NE.regrow} giri ne nasce un’altra.`, 'Le tane') +
      art(`A ogni giro, finito il tuo turno, arriva un’ondata. Gli Zombi sono 1 più la metà del numero dell’ondata; dalla 4 si aggiungono i Corridori, dalla 6 i Giganti. Ogni 10 ondate c’è il Boss, con ${n(Z.B.hp)} di vita all’ondata 10, ${n(Z.B.hp * 2)} alla 20 e così via; quando lo abbatti, le tane si fermano per un giro. Al livello Facile gli zombi sono il ${Math.round(L.facile * 100)}% del Normale, al Difficile il ${Math.round(L.difficile * 100)}%.`, 'Le ondate') +
      box('ex', `All’ondata 8, a livello Normale, escono ${W('normale')}. A livello Difficile sono ${W('difficile')}.`) +
      table(['Zombi', 'Vita', 'Danno', 'Portata (cm)', 'Velocità (cm)', 'Soldi se lo uccidi'], 'ZRGB'.split('').map(k => { const t = Z[k]; return [t.name, n(t.hp), n(t.dmg) + (t.siege ? ' (doppio sugli edifici)' : ''), dec(t.range), dec(t.land.P), n(t.bounty)]; })) +
      art(`Ogni zombi va verso la tua truppa o il tuo edificio più vicino e lo colpisce appena ci arriva. Cammina solo sulla terra, ma fiumi e laghi li attraversa a guado, a metà velocità. I terreni difficili lo rallentano poco: uno Zombi fa ${dec(Z.Z.land.P)} cm in Pianura, ${dec(Z.Z.land.M)} in Montagna e ${dec(Z.Z.land.A)} in Alta montagna. Le tue mura lo fermano finché non le butta giù, e le mine gli scoppiano sotto i piedi.`, 'Come si muovono') +
      art('Un Soldato ucciso da uno zombi si rialza come Zombi, un Carrarmato come Gigante.', 'Contagio') +
      art(`Zombi e Corridori arrivano anche agli Elicotteri, che per sparare volano bassi. Giganti e Boss, se ne hanno uno entro ${DM.ZOMBIE_ROCK} cm, invece di camminare gli tirano un sasso. Un Elicottero abbattuto non diventa zombi.`, 'Elicotteri') +
      '<h4>Soldi e difese</h4>' +
      art(`Paghi tutto in soldi: Banco, miniere e materiali non ci sono. La Capitale ne rende ${n(DM.ZOMBIE_INCOME.cap)} a ogni giro, il resto lo guadagni uccidendo zombi e distruggendo tane. I soldi passano istantaneamente dalla Capitale agli Accampamenti e viceversa.`, 'I soldi') +
      table(['Cosa', 'Prezzo'], Object.keys(Zm.COST).map(k => [k === 'muro' ? 'Pezzo di muro (1 cm)' : DM.nameOf(k), n(Zm.COST[k][0].m)])) +
      art(`Contro le orde la Bomba è diversa: colpisce tutto entro ${dec(Zm.BOMB.bomba.area)} cm dal punto che tocchi, senza lasciare radioattività.`, 'Bomba') +
      art(`Sulla mappa puoi avere al massimo ${DM.ZOMBIE_MINES} mine insieme. Il Congelamento ferma Zombi e Corridori per 2 giri, ma Giganti e Boss sono troppo grossi e restano fermi per 1 solo.`, 'Mine e Congelamento') +
      art('Se superi 100 ondate a livello Normale o Difficile vinci il trofeo «Ultimo umano».', 'Trofeo') +
      '</section>';
  });

  // record di ondate (per livello): lo tiene il telefono
  const KEY = 'damamondo-zombi';
  DM.ZombieRecord = {
    get(lvl) { try { return (JSON.parse(localStorage.getItem(KEY) || '{}')[lvl]) || 0; } catch (e) { return 0; } },
    put(lvl, n) { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (n > (o[lvl] || 0)) { o[lvl] = n; localStorage.setItem(KEY, JSON.stringify(o)); return true; } } catch (e) { /* niente */ } return false; }
  };
  // ondate superate: quelle arrivate prima del giro in corso (l'ondata del giro in cui perdi non conta)
  DM.wavesSurvived = G => Math.max(0, (G.phase === 'over' ? G.round - 1 : G.round - 1));
})(globalThis.DM = globalThis.DM || {});
