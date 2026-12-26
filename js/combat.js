// Damamondo – spari, Bombe, Superbombe (3.1, 5, 8.5), bacche (13) e pozioni (14).
(function (DM) {
  'use strict';
  const T = DM.TROOPS;
  // Decisione dell'utente: tutte le truppe possono colpire anche le truppe aeree.
  DM.canHit = () => true;

  const owner = (G, o) => o >= 0 && G.names[o] ? G.names[o] : 'nessuno';
  // l'edificio (non interno) in cui si trova la truppa, se c'è
  const siteOf = (G, u) => G.sites.filter(s => !s.par && Math.hypot(s.x - u.x, s.y - u.y) <= .3)
    .sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];

  // Tutti i bersagli vicino al punto toccato, divisi in gruppi che si possono scegliere:
  // - truppe: un esercito, una truppa da sola, oppure le truppe dentro un edificio (valgono come un esercito)
  // - edifici e miniere, ponti.
  // unitOk / structOk: quali proprietari si possono colpire. Prima le truppe, poi edifici e ponti, dal più vicino.
  DM.targetsAt = function (G, x, y, unitOk, structOk) {
    const out = [], seen = new Set();
    G.units.filter(u => (!u.carried || DM.riding(G, u)) && unitOk(u.o) && Math.hypot(u.x - x, u.y - y) < G.tapR && !(DM.hiddenFrom && DM.hiddenFrom(G, u, G.p)))
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).forEach(u => {
        const s = u.carried ? null : siteOf(G, u), on = DM.riding(G, u);   // Medioevo: i Maghi in groppa al Drago si colpiscono uno per uno
        let key, units, label;
        if (s) {
          key = 'in' + s.id + ':' + u.o;
          units = G.units.filter(v => !v.carried && v.o === u.o && Math.hypot(v.x - s.x, v.y - s.y) <= .3);
          units = [...new Set(units.flatMap(v => DM.armyOf(G, v)))];
          label = 'Truppe dentro ' + DM.nameOf(s.k) + ' di ' + owner(G, u.o) + ': ' + DM.composition(units);
        } else if (u.g) {
          key = 'g' + u.g; units = DM.armyOf(G, u);
          label = 'Esercito ' + u.an + ' di ' + owner(G, u.o) + ': ' + DM.composition(units);
        } else { key = 'u' + u.id; units = [u]; label = DM.trName(u.t, u.o) + (on ? ' in groppa al ' + DM.trName(on.t, on.o) : '') + ' di ' + owner(G, u.o) + ' (vita ' + u.hp + ')'; }
        if (seen.has(key)) return;
        seen.add(key);
        out.push({ type: 'units', units, lead: u, x: u.x, y: u.y, label, site: s || null });
      });
    const st = [];
    G.sites.forEach(s => { const d = Math.hypot(s.x - x, s.y - y); if (structOk(s.o) && d < G.tapR) st.push({ type: 'site', s, x: s.x, y: s.y, d, label: DM.nameOf(s.k) + (s.par ? ' (dentro la città)' : '') + ' di ' + owner(G, s.o) + ' (vita ' + s.hp + ')' }); });
    G.bridges.forEach(b => { const d = DM.segD(x, y, b); if (structOk(b.o) && d < G.tapR) st.push({ type: 'bridge', b, x: b.x, y: b.y, d, label: 'Ponte liv. ' + b.lv + ' di ' + owner(G, b.o) + ' (vita ' + b.hp + ')' }); });
    // Classico: i pezzi di muro
    (G.walls || []).forEach(w => { const d = DM.segD(x, y, w); if (structOk(w.o) && d < G.tapR) st.push({ type: 'wall', w, x: w.x, y: w.y, d, label: (DM.wallName ? DM.wallName(w) : 'Muro') + (w.up ? ' migliorato' : '') + ' di ' + owner(G, w.o) + ' (vita ' + w.hp + ')' }); });
    st.sort((a, b) => (a.d - b.d) || ((a.s && a.s.par ? 1 : 0) - (b.s && b.s.par ? 1 : 0)));
    return out.concat(st);
  };

  // Danno a un edificio o ponte. Restituisce il testo del risultato.
  function hitStructure(G, z, dmg, bomb) {
    if (z.type === 'wall') {
      const w = z.w;
      if (!(G.walls || []).includes(w)) return '';
      w.hp -= dmg;
      return w.hp <= 0 ? DM.breakWall(G, w) : ' Vita del muro: ' + w.hp + '.';
    }
    if (z.type === 'bridge') {
      const b = z.b;
      if (bomb && b.lv === 2) { b.lv = 1; b.hp = DM.BRIDGE_HP[1]; return ' Il ponte torna di livello 1.'; }
      b.hp -= dmg;
      if (b.hp <= 0) { DM.removeBridge(G, b); return ' Ponte distrutto!'; }
      return ' Vita del ponte: ' + b.hp + '.';
    }
    const s = z.s;
    if (!G.sites.includes(s)) return '';
    s.hp -= dmg;
    s.atk = G.round;   // attaccato: per 2 giri niente spostamenti istantanei lungo le strade
    if (s.hp <= 0) return ' ' + DM.nameOf(s.k) + ' distrutto!' + DM.destroySite(G, s);
    return ' ' + DM.nameOf(s.k) + ': vita rimasta ' + s.hp + '.';
  }

  // Si può sparare con questa truppa/esercito?
  DM.shootError = function (G, u) {
    if (!u || u.o !== G.p) return 'Seleziona prima una tua truppa o un tuo esercito.';
    if (G.shots >= DM.shotLimit(G.round)) return 'Limite di spari raggiunto per questo giro (' + DM.shotLimit(G.round) + ').';
    const A = DM.armyOf(G, u);
    if (u.carried) return 'Le truppe a bordo non possono sparare.';
    if (A.some(v => v.s)) return 'Ha già sparato in questo turno.';
    if (DM.frozenError && DM.frozenError(G, A)) return DM.frozenError(G, A);
    if (DM.sleepError && DM.sleepError(A)) return DM.sleepError(A);   // Medioevo: il Drago che dorme nella Tana
    if (DM.eventOn && DM.eventOn(G, 'sabbia') && A.every(v => DM.bAt(G, v.x, v.y) === 'D')) return 'C’è una tempesta di sabbia: dal Deserto non si spara.';
    if (!A.some(v => T[v.t].dmg > 0)) return A.some(v => v.t === 'O') ? 'Il Frate non combatte: cura i feriti (✨ Cura).' : A.some(v => T[v.t].heal) ? 'Il ' + DM.trName(A.find(v => T[v.t].heal).t, u.o) + ' non combatte: cura i feriti (✨ Cura).' : 'Nessuna truppa qui può sparare (il Carro non ha attacco).';
    return '';
  };

  // Le truppe sparano solo agli avversari (truppe, edifici, ponti), mai alle proprie cose.
  // (e mai agli alleati: per attaccarli si esce prima dall'alleanza)
  const foe = G => o => o !== G.p && !(DM.allied && DM.allied(G, G.p, o));
  DM.shootTargets = (G, x, y) => DM.targetsAt(G, x, y, foe(G), foe(G));
  // c'è un alleato lì (per dire perché non si può sparare)
  DM.allyAt = (G, x, y) => !!DM.allied && DM.targetsAt(G, x, y, o => DM.allied(G, G.p, o), o => DM.allied(G, G.p, o)).length > 0;

  // Sparo a un bersaglio scelto. Un esercito conta 1 sparo ma fa sparare fino a 2 × limite truppe (5).
  DM.shootAt = function (G, u, tg) {
    const err = DM.shootError(G, u);
    if (err) return err;
    if (!tg) return 'Tocca un bersaglio avversario (truppa, edificio o ponte).';
    const tgo = tg.type === 'units' ? tg.lead.o : tg.type === 'site' ? tg.s.o : tg.type === 'bridge' ? tg.b.o : tg.w.o;
    if (DM.allied && DM.allied(G, G.p, tgo)) return 'È un tuo alleato: per attaccarlo esci prima dall’alleanza.';
    if (DM.peaceError && DM.peaceError(G, G.p, tgo)) return DM.peaceError(G, G.p, tgo);   // 🧪 guerra e pace: prima si dichiara guerra
    const war = () => DM.breakPeace ? DM.breakPeace(G, G.p, tgo) : '';   // sparare a un neutrale: entra in guerra
    const A = DM.armyOf(G, u), lim = DM.shotLimit(G.round), maxShooters = A.length > 1 ? 2 * lim : 1;
    const inRange = (q, d) => d <= q.st[1] + 1e-9 && !(T[q.v.t].minRange && d < T[q.v.t].minRange - 1e-9);   // Regni: il Lanciarazzi non tira troppo vicino
    const tooClose = (x, y) => A.find(v => T[v.t].minRange && T[v.t].dmg > 0 && Math.hypot(v.x - x, v.y - y) < T[v.t].minRange - 1e-9);
    const CLOSE_MSG = v => DM.trName(v.t, v.o) + ': troppo vicino, sotto ' + String(T[v.t].minRange).replace('.', ',') + ' cm non può tirare.';
    // dietro le mura: il corpo a corpo non arriva, chi tira da lontano fa metà danno; macchine da assedio e truppe aeree come sempre
    const wallTo = (v, x, y) => DM.wallBetween ? DM.wallBetween(G, v.o, v.x, v.y, x, y) : null;
    const behind = (v, x, y) => !T[v.t].siege && T[v.t].kind !== 'air' && !!wallTo(v, x, y);
    const meleeBlocked = (v, x, y) => T[v.t].melee && behind(v, x, y);
    const halfWall = d => Math.ceil(d / 20) * 10;   // metà danno, arrotondato per eccesso alla decina (45 → 50)
    const WALL_NOTE = ' Dietro le mura: metà danno.', MELEE_MSG = 'Dietro le mura il corpo a corpo non arriva: prima abbattete il muro (o usate chi tira da lontano).';
    if (tg.type === 'units') {
      const TG = tg.units, lead = tg.lead;
      const able = A.map(v => ({ v, st: DM.stat(G, v) }))
        .filter(q => q.st[0] > 0 && !T[q.v.t].siegeOnly && inRange(q, Math.hypot(q.v.x - lead.x, q.v.y - lead.y)) && TG.some(t => DM.canHit(q.v, t)))
        .filter(q => !meleeBlocked(q.v, lead.x, lead.y))
        .sort((a, b) => b.st[0] - a.st[0]).slice(0, maxShooters);
      if (!able.length && A.some(v => meleeBlocked(v, lead.x, lead.y) && Math.hypot(v.x - lead.x, v.y - lead.y) <= DM.stat(G, v)[1] + 1e-9)) return MELEE_MSG;
      if (!able.length && tooClose(lead.x, lead.y)) return CLOSE_MSG(tooClose(lead.x, lead.y));
      if (!able.length) return A.every(v => !T[v.t].dmg || T[v.t].siegeOnly) && A.some(v => T[v.t].siegeOnly) ? DM.trName(A.find(v => T[v.t].siegeOnly).t) + ': colpisce solo edifici, mura e ponti.' : 'Bersaglio fuori portata o non colpibile da queste truppe.';
      // Chi subisce: ogni colpo va su una truppa a caso del gruppo (esercito o truppe dentro l'edificio), solo tra quelle ancora vive.
      let hit = 0, dmg = 0, fired = 0, walled = false, area = 0;
      const got = {};
      // Polvere da sparo: il quadrato (almeno 3 Moschettieri vivi nel gruppo) dimezza i colpi della cavalleria
      // in Battaglia e Assedio non ci sono eserciti: il quadrato è un Moschettiere con almeno altri 2 Moschettieri suoi entro 1 cm (da bordo a bordo)
      const square = TG.filter(t => t.hp > 0 && T[t.t].square).length >= 3 || (!!G.bat && DM.inSquare && TG.length === 1 && DM.inSquare(G, TG[0]));
      for (const q of able) {
        const live = TG.filter(t => t.hp > 0 && DM.canHit(q.v, t));
        if (!live.length) break;
        const sa = T[q.v.t], picks = [];
        fired++;
        // Polvere da sparo: la granata colpisce più truppe diverse del gruppo (splash)
        // Regni: il colpo multiplo (DM.troopMulti: una truppa a pieno danno, le altre con la loro parte, es. [1, .5])
        const mult = DM.troopMulti ? DM.troopMulti(G, q.v) : null;
        for (let i = 0; i < (mult ? mult.length : sa.splash || 1) && picks.length < live.length; i++) {
          const rest = live.filter(t => !picks.includes(t));
          picks.push(rest[Math.min(rest.length - 1, Math.floor(DM.rand() * rest.length))]);
        }
        // il danno di un colpo su una truppa t (sq: se lei fa il quadrato)
        const hitOn = (t, sq, i) => {
          const ta = T[t.t];
          let d = mult && i ? Math.round(q.st[0] * mult[i]) : q.st[0];
          if (sa.vsVeh && ta.veh) d = d * sa.vsVeh;                  // Regni: il Fante anticarro contro i mezzi
          if (ta.shield && sa.arrow) d = Math.round(d * ta.shield);   // Antichità: lo scudo del Legionario dimezza le frecce
          if (ta.armor && !sa.bolt && !(sa.siege && !sa.siegeOnly)) d = Math.round(d * ta.armor);   // Medioevo: l'armatura del Cavaliere (la passano i dardi della balestra e i massi delle macchine)
          if (sa.vsAir && ta.kind === 'air') d = d * sa.vsAir;        // Medioevo: il Balestriere contro il Drago
          if (sa.vsSea && ta.kind === 'sea') d = d * sa.vsSea;        // Polvere da sparo: il Vascello di linea contro le navi
          if (DM.hitMul) d = Math.round(d * DM.hitMul(G, q.v, t));     // Regni: Sottomarino contro le navi, Corvetta contro i Sottomarini, Corazzata e Bombardieri
          if (DM.cavMul && !(sa.cav && sq)) d = d * DM.cavMul(G, q.v, t);   // Battaglia e Assedio: la cavalleria contro chi tira da lontano e le macchine (non contro il quadrato)
          if (sa.cav && sq) d = Math.round(d / 2);                    // Polvere da sparo: il quadrato contro gli Ussari
          if (behind(q.v, t.x, t.y)) { d = halfWall(d); walled = true; }   // al riparo dietro le mura
          return d;
        };
        picks.forEach((t, i) => {
          const d = hitOn(t, square, i);
          t.hp -= d; dmg += d; hit++;
          if (DM.gradeHit) DM.gradeHit(G, q.v, t);                    // Regni: i gradi (chi ha combattuto, chi ha distrutto)
          if (sa.burnHit && t.hp > 0 && DM.BURN[t.t]) t.bn = Math.max(t.bn || 0, sa.burnHit);   // Medioevo: il fuoco del Drago
          got[T[t.t].name] = (got[T[t.t].name] || 0) + 1;
        });
        // 🧪 Battaglia e Assedio: il danno ad area (metà danno a chi sta intorno al bersaglio)
        if (G.bat && sa.area && DM.areaHits) DM.areaHits(G, q.v, lead).forEach(t => {
          const d = Math.round(hitOn(t, false) / 2);
          t.hp -= d; dmg += d; area++;
          if (DM.gradeHit) DM.gradeHit(G, q.v, t);
        });
      }
      if (DM.firedBy) DM.firedBy(G, able.slice(0, fired).map(q => q.v));   // Regni: i colpi contano per i gradi
      A.forEach(v => { v.s = true; if (v.t === 'U') v.rv = true; });   // il sottomarino che spara si vede fino al suo turno dopo
      G.shots++;
      if (tg.site && G.sites.includes(tg.site)) tg.site.atk = G.round;   // sparare alle truppe dentro un edificio è attaccarlo
      const dead = DM.cleanupDead(G);
      const spread = TG.length > 1 ? ' Colpi: ' + Object.entries(got).map(e => e[1] + ' su ' + e[0]).join(', ') + '.' : '';
      return fired + (fired > 1 ? ' truppe hanno sparato: ' : ' truppa ha sparato: ') + DM.fmtN(dmg) + ' danni.' + spread +
        (square && able.some(q => T[q.v.t].cav) ? ' Il quadrato dei Moschettieri dimezza i colpi degli Ussari.' : '') + (area ? ' Danno ad area: ' + (area === 1 ? 'colpita anche 1 truppa vicina' : 'colpite anche ' + area + ' truppe vicine') + ' (metà danno).' : '') + (walled ? WALL_NOTE : '') + (dead.length ? ' Distrutte: ' + dead.length + '.' : '') + (TG.length === 1 && lead.hp > 0 ? ' Il bersaglio ha ' + lead.hp + ' di vita.' : '') + DM.vehicleNote(dead) + war();
    }
    const br = tg.type === 'bridge', wl = tg.type === 'wall';
    const able = A.map(v => ({ v, st: DM.stat(G, v) }))
      .filter(q => q.st[0] > 0 && inRange(q, br ? DM.segD(q.v.x, q.v.y, tg.b) : wl ? DM.segD(q.v.x, q.v.y, tg.w) : Math.hypot(q.v.x - tg.x, q.v.y - tg.y)) && (!br || q.v.t === 'N' || T[q.v.t].siege || T[q.v.t].bridgeHit))
      .filter(q => br || wl || !meleeBlocked(q.v, tg.x, tg.y))
      .sort((a, b) => b.st[0] - a.st[0]).slice(0, maxShooters);
    if (!able.length && !br && !wl && A.some(v => meleeBlocked(v, tg.x, tg.y) && Math.hypot(v.x - tg.x, v.y - tg.y) <= DM.stat(G, v)[1] + 1e-9)) return MELEE_MSG;
    if (!able.length && !br && !wl && tooClose(tg.x, tg.y)) return CLOSE_MSG(tooClose(tg.x, tg.y));
    if (!able.length) return br ? 'I ponti si colpiscono solo con Navi, Bombe e Superbombe (o il ponte è fuori portata).' : wl ? 'Muro fuori portata.' : 'Edificio fuori portata.';
    const half = q => !br && !wl && behind(q.v, tg.x, tg.y);
    const dmg = Math.round(able.reduce((t, q) => t + (half(q) ? halfWall(q.st[0] * (T[q.v.t].siege || 1)) : q.st[0] * (T[q.v.t].siege || 1)), 0));   // la Catapulta (Antichità) fa più danni a edifici, ponti e muri
    if (DM.firedBy) DM.firedBy(G, able.map(q => q.v));
    if (DM.gradeStruct) able.forEach(q => DM.gradeStruct(G, q.v, half(q) ? halfWall(q.st[0] * (T[q.v.t].siege || 1)) : q.st[0] * (T[q.v.t].siege || 1)));   // Regni: i danni a edifici, mura e ponti
    A.forEach(v => { v.s = true; if (v.t === 'U') v.rv = true; });
    G.shots++;
    return able.length + (able.length > 1 ? ' truppe hanno sparato: ' : ' truppa ha sparato: ') + DM.fmtN(dmg) + ' danni a ' + (br ? 'un ponte' : wl ? 'un muro' : DM.nameOf(tg.s.k)) + '.' + (able.some(half) ? WALL_NOTE : '') + hitStructure(G, tg, dmg, false) + war();
  };
  // ---- La cura (Medioevo: il Mago) ----
  // Una truppa con "heal" (o un esercito che ne ha) usa lo sparo del turno per curare: ogni curatore dà T.heal di vita
  // (doppio in Giungla) a ogni truppa sua o alleata entro DM.HEAL_R cm, lui compreso, senza superare la vita massima.
  // Le macchine (mech) non si curano. In un esercito curano fino a 2 × il limite degli spari; le cure si sommano.
  // Medioevo: i Maghi in groppa al Drago curano solo il Drago (con il Drago selezionato; conta come il suo sparo).
  DM.HEAL_R = 1;
  const riding = (G, A) => [].concat(...A.filter(v => T[v.t].riders).map(v => DM.aboard(G, v).filter(w => T[w.t].heal)));
  const healers = (G, A) => A.filter(v => T[v.t].heal && !v.carried).slice(0, A.length > 1 ? 2 * DM.shotLimit(G.round) : 1).concat(riding(G, A));
  const healAmt = (G, h) => T[h.t].heal * (DM.bAt(G, h.x, h.y) === 'G' ? 2 : 1);
  const maxHp = u => u.mx || T[u.t].hp;
  // chi verrebbe curato e di quanto: [{u, add}]
  DM.healPlan = function (G, u) {
    const A = DM.armyOf(G, u), H = healers(G, A), mine = o => o === G.p || !!(DM.allied && DM.allied(G, G.p, o));
    const add = new Map();
    H.forEach(h => G.units.forEach(v => {
      if (h.carried && v.id !== h.carried) return;   // in groppa: solo il Drago
      if (T[h.t].healFoot && (T[v.t].kind !== 'land' || T[v.t].veh)) return;   // Regni: il Medico cura solo chi va a piedi
      if (T[h.t].healVeh && !(T[v.t].kind === 'land' && T[v.t].veh)) return;   // Regni: il Meccanico ripara solo i mezzi di terra
      if (v.carried || !mine(v.o) || T[v.t].mech || v.hp >= maxHp(v) || Math.hypot(v.x - h.x, v.y - h.y) > DM.HEAL_R + 1e-9) return;
      add.set(v, (add.get(v) || 0) + healAmt(G, h));
    }));
    return [...add].map(([v, a]) => ({ u: v, add: Math.min(a, maxHp(v) - v.hp) }));
  };
  DM.canHeal = (G, u) => !!u && healers(G, DM.armyOf(G, u)).length > 0;
  DM.healError = function (G, u) {
    if (!u || u.o !== G.p) return 'Seleziona prima una tua truppa o un tuo esercito.';
    const A = DM.armyOf(G, u);
    if (u.carried) { const c = G.units.find(v => v.id === u.carried); return c && T[c.t].riders === u.t ? 'In groppa i ' + (T[u.t].plural || DM.trName(u.t, u.o)) + ' curano solo il ' + DM.trName(c.t, c.o) + ': seleziona il ' + DM.trName(c.t, c.o) + ' e premi ✨ Cura.' : 'Chi è a bordo non può curare.'; }
    if (!healers(G, A).length) return 'Qui non c’è nessuno che sa curare.';
    if (G.shots >= DM.shotLimit(G.round)) return 'Limite di spari raggiunto per questo giro (' + DM.shotLimit(G.round) + '): curare conta come uno sparo.';
    if (A.some(v => v.s)) return 'Ha già sparato (o curato) in questo turno.';
    if (DM.frozenError && DM.frozenError(G, A)) return DM.frozenError(G, A);
    if (!DM.healPlan(G, u).length) return 'Nessuno da curare qui vicino.';
    return '';
  };
  DM.heal = function (G, u) {
    const err = DM.healError(G, u);
    if (err) return err;
    const A = DM.armyOf(G, u), H = healers(G, A), plan = DM.healPlan(G, u);
    let tot = 0;
    plan.forEach(p => { p.u.hp += p.add; tot += p.add; });
    A.forEach(v => { v.s = true; });
    G.shots++;
    const who = H.length > 1 ? ' (' + H.length + ' ' + (T[H[0].t].plural || DM.trName(H[0].t, H[0].o)) + ')' : '';
    return '✨ Cura' + who + ': ' + (plan.length === 1 ? DM.trName(plan[0].u.t, plan[0].u.o) + ' +' + DM.fmtN(tot) + ' di vita (ora ' + DM.fmtN(plan[0].u.hp) + ').' : plan.length + ' truppe curate, +' + DM.fmtN(tot) + ' di vita in tutto.') +
      (H.some(h => DM.bAt(G, h.x, h.y) === 'G') ? ' Nella ' + DM.BIOME_NAME.G + ' la cura è doppia.' : '');
  };

  // Sparo verso un punto: se ci sono più bersagli, "pick" dice quale (0 = il primo: truppe prima degli edifici)
  DM.shoot = (G, u, x, y, pick) => {
    const err = DM.shootError(G, u);
    if (err) return err;
    return DM.shootAt(G, u, DM.shootTargets(G, x, y)[pick || 0]);
  };
  DM.vehicleNote = dead => dead.note || '';

  // ---- Bombe e Superbombe ----
  DM.bombError = function (G, site, k) {
    const B = DM.BOMB[k], lim = DM.shotLimit(G.round);
    if (!site || site.o !== G.p) return 'Seleziona un tuo edificio.';
    if (!B.from.includes(site.k)) return k === 'bomba' ? 'Le Bombe partono da Capitale, Città o Accampamenti.' : 'Le Superbombe partono da Capitale o Città.';
    if (!(site.inv.mat[k] > 0)) return 'Qui non ci sono ' + (k === 'bomba' ? 'Bombe.' : 'Superbombe.');
    if (DM.eventOn && DM.eventOn(G, 'nebbia')) return 'C’è una nebbia fitta: per ora niente Bombe e Superbombe.';
    // Correzione: la Bomba si può lanciare anche con limite < 3 (una sola, conta 3 spari)
    if (G.shots + B.shots <= lim) return '';
    if (k === 'bomba' && lim < B.shots && G.shots === 0) return '';
    return 'Limite di spari: ' + DM.nameOf(k) + ' vale ' + B.shots + ' spari (usati ' + G.shots + ' su ' + lim + ').';
  };
  DM.bombRange = (site, k) => site.k === 'acc' ? DM.BOMB[k].rangeAcc : DM.BOMB[k].range;

  // Bombe e bacche possono colpire qualsiasi cosa, anche le proprie: decide il giocatore.
  DM.anyTargets = (G, x, y) => DM.targetsAt(G, x, y, () => true, () => true);

  // tg: bersaglio scelto (da DM.anyTargets); per la Superbomba può mancare: allora cade nel punto (x, y)
  DM.launchBombAt = function (G, site, k, tg, x, y) {
    const err = DM.bombError(G, site, k);
    if (err) return err;
    const B = DM.BOMB[k], sb = k === 'superbomba', R = DM.bombRange(site, k);
    const area = sb ? B.radius : B.area || 0;   // colpisce tutto in un cerchio (Superbomba; la Bomba nella modalità Zombie)
    if (!tg && !area) return 'Tocca un bersaglio (truppa, edificio o ponte).';
    const tx = tg ? tg.x : x, ty = tg ? tg.y : y;
    if (Math.hypot(tx - site.x, ty - site.y) > R) return 'Fuori portata: massimo ' + R + ' cm da questo edificio.';
    if (G.dip && DM.peaceError) {   // 🧪 guerra e pace: la Bomba non può colpire chi non è in guerra con te
      const p = [...new Set(DM.bombOwners(G, site, k, tg, x, y))].find(o => DM.peaceError(G, site.o, o));
      if (p !== undefined) return DM.peaceError(G, site.o, p);
    }
    site.inv.mat[k]--;
    G.shots += B.shots;
    if (DM.trophyEvent) DM.trophyEvent(G, 'bomb', { o: site.o });
    let us, zs;
    if (area) {
      us = G.units.filter(v => !v.carried && Math.hypot(v.x - tx, v.y - ty) <= area);
      zs = DM.targetsAt({ ...G, tapR: area + 1e-9 }, tx, ty, () => false, () => true);
    } else if (tg.type === 'units') {
      us = tg.units; zs = [];   // danno ad area: tutto l'esercito (o tutte le truppe dentro l'edificio)
    } else if (tg.type === 'site') {
      // la Bomba su un edificio colpisce tutto quello che c'è dentro: truppe ed edifici interni
      us = G.units.filter(v => !v.carried && Math.hypot(v.x - tg.s.x, v.y - tg.s.y) <= .3);
      const main = tg.s.par ? DM.siteById(G, tg.s.par) || tg.s : tg.s;
      zs = [tg].concat(G.sites.filter(z => z !== tg.s && (z.par === main.id || z === main) && Math.hypot(z.x - tg.s.x, z.y - tg.s.y) <= .3)
        .map(z => ({ type: 'site', s: z, x: z.x, y: z.y })));
    } else { us = []; zs = [tg]; }
    const hitO = new Set(us.map(v => v.o).concat(zs.map(q => q.s ? q.s.o : q.b ? q.b.o : q.w ? q.w.o : -1)));
    us.forEach(v => { v.hp -= B.dmg; });
    if (tg && tg.type === 'site') tg.s.atk = G.round;
    if (tg && tg.site && G.sites.includes(tg.site)) tg.site.atk = G.round;
    if (area) G.sites.forEach(z => { if (Math.hypot(z.x - tx, z.y - ty) <= area) z.atk = G.round; });
    const dead = DM.cleanupDead(G);
    let r = DM.nameOf(k) + ': ' + DM.fmtN(B.dmg) + ' danni a ' + us.length + (us.length === 1 ? ' truppa' : ' truppe') +
      (dead.length ? ' (' + dead.length + (dead.length === 1 ? ' distrutta)' : ' distrutte)') : '') + ' e ' + zs.length + (zs.length === 1 ? ' edificio/ponte.' : ' edifici/ponti.');
    // prima gli edifici interni, poi quello principale (che distrutto porta via gli interni)
    zs.sort((a, b) => (b.s && b.s.par ? 1 : 0) - (a.s && a.s.par ? 1 : 0)).forEach(q => { r += hitStructure(G, q, B.dmg, true); });
    if (sb && !B.noRad) {   // il Fulmine di Giove (Antichità) non lascia radioattività
      const n = B.radTurns || 3;   // 5 giri, e brucia 100 a turno chi ci sta dentro
      G.rad.push({ x: tx, y: ty, r: B.radR || B.radius, until: G.round + n, dmg: B.radDmg || 0, o: site.o });   // o: chi l'ha lanciata (per il colore dello stile)
      r += ' Area radioattiva per ' + n + ' giri' + (B.radDmg ? ' (' + B.radDmg + ' danni a turno a chi ci resta dentro)' : '') + '.';
    }
    if (DM.breakPeace) hitO.forEach(o => { r += DM.breakPeace(G, site.o, o); });   // bombardare un neutrale: entra in guerra
    return r + DM.vehicleNote(dead);
  };
  // i neutrali (in pace) che si colpirebbero: per chiedere conferma
  DM.peaceHit = (G, o, os) => DM.neutralPeace ? [...new Set(os)].filter(x => DM.neutralPeace(G, o, x)) : [];
  // di chi sono le cose che la Bomba colpirebbe
  DM.bombOwners = function (G, site, k, tg, x, y) {
    const B = DM.BOMB[k], area = k === 'superbomba' ? B.radius : B.area || 0, tx = tg ? tg.x : x, ty = tg ? tg.y : y;
    const os = new Set();
    if (area) {
      G.units.forEach(v => { if (!v.carried && Math.hypot(v.x - tx, v.y - ty) <= area) os.add(v.o); });
      DM.targetsAt({ ...G, tapR: area + 1e-9 }, tx, ty, () => false, () => true).forEach(z => os.add(z.s ? z.s.o : z.b ? z.b.o : z.w.o));
    } else if (tg) {
      if (tg.type === 'units') tg.units.forEach(v => os.add(v.o));
      else if (tg.type === 'site') { os.add(tg.s.o); G.units.forEach(v => { if (!v.carried && Math.hypot(v.x - tg.s.x, v.y - tg.s.y) <= .3) os.add(v.o); }); }
      else os.add(tg.b ? tg.b.o : tg.w.o);
    }
    return [...os];
  };
  // gli alleati che la Bomba colpirebbe (per chiedere conferma prima di lanciarla)
  DM.bombAllies = (G, site, k, tg, x, y) => !DM.allied || !site ? [] : DM.bombOwners(G, site, k, tg, x, y).filter(o => DM.allied(G, site.o, o));
  DM.launchBomb = (G, site, k, x, y, pick) => DM.launchBombAt(G, site, k, DM.anyTargets(G, x, y)[pick || 0], x, y);

  // ---- Bacche: su qualsiasi truppa (tutto il gruppo scelto) ----
  DM.berryTargets = (G, x, y) => DM.targetsAt(G, x, y, () => true, () => false);
  DM.throwBerryAt = function (G, site, kind, tg) {
    if (DM.eventOn && DM.eventOn(G, 'nebbia')) return 'C’è una nebbia fitta: per ora niente bacche.';
    if (G.berried) return 'Puoi lanciare una sola bacca per turno.';
    if (!site || site.o !== G.p || !DM.BERRY_RANGE[site.k]) return 'Le bacche si lanciano da Capitale, Città o Accampamenti.';
    const key = 'bacca_' + kind;
    if (!(site.inv.mat[key] > 0)) return 'Qui non ci sono bacche ' + kind + '.';
    if (!tg) return 'Tocca una truppa (tua o di un altro giocatore).';
    const R = DM.BERRY_RANGE[site.k];
    if (Math.hypot(tg.x - site.x, tg.y - site.y) > R) return 'Fuori portata: massimo ' + R + ' cm.';
    site.inv.mat[key]--;
    G.berried = true;
    tg.units.forEach(v => { v.bf = { k: DM.BERRIES[kind], until: G.round + 3 }; });
    return 'Bacca ' + kind + ' lanciata su ' + tg.units.length + (tg.units.length > 1 ? ' truppe' : ' truppa') + ' per 3 giri.';
  };
  DM.throwBerry = (G, site, kind, x, y, pick) => DM.throwBerryAt(G, site, kind, DM.berryTargets(G, x, y)[pick || 0]);

  // ---- Pozioni ----
  // Pozioni che agiscono sull'edificio selezionato. Restituisce {msg} oppure {need:'unit'} se serve toccare truppe.
  DM.usePotion = function (G, site, k) {
    const I = site.inv;
    if (!(I.mat[k] > 0)) return { msg: 'Qui non c’è questa pozione.' };
    if (k === 'poz_curacitta') {
      if (!DM.isCityLike(site)) return { msg: 'Si usa su Capitale, Città o Accampamento.' };
      const h = site.k === 'cap' ? 4000 : site.k === 'citta' ? 2000 : 1000;
      site.hp = Math.min(DM.maxHp(site), site.hp + h); I.mat[k]--;
      return { msg: 'Edificio curato: vita ' + site.hp + '.' };
    }
    if (k === 'poz_miglioracitta') {
      if (site.k !== 'citta') return { msg: 'Si usa solo su una Città.' };
      site.up = (site.up || 0) + 10000; site.mx = (DM.maxHp0 || DM.maxHp)(site) + 5000; site.hp += 5000; I.mat[k]--;
      return { msg: 'Città migliorata: +10.000 di rendita e +5.000 di vita.' };
    }
    if (k === 'poz_ignifuga') { site.ign = true; I.mat[k]--; return { msg: 'Edificio protetto dalle eruzioni.' }; }
    if (k === 'poz_concime') {
      if (site.k !== 'col') return { msg: 'Si usa su una Coltivazione.' };
      site.r0 -= 2; I.mat[k]--;
      return { msg: 'Coltivazione accelerata di 2 giri.' };
    }
    return { need: 'unit', left: k === 'poz_stipendio' ? 3 : 1 };
  };
  // Pozioni su truppe: Stipendio+ (fino a 3 truppe/eserciti, la pozione si consuma alla prima), Velocità, Curatruppe.
  DM.potionOnUnit = function (G, site, k, x, y, first) {
    const I = site.inv;
    if (first && !(I.mat[k] > 0)) return { err: 'Qui non c’è questa pozione.' };
    // Classico, Congelamento: si tocca un punto qualsiasi; tutte le truppe entro 2 cm (tue e avversarie) si fermano per 2 giri
    if (k === 'poz_congela') {
      if (first && !(I.mat[k] > 0)) return { err: 'Qui non c’è questa pozione.' };
      I.mat[k]--;
      return { msg: DM.freezeAt(G, x, y), done: true };
    }
    let c = G.units.filter(v => v.o === G.p && Math.hypot(v.x - x, v.y - y) < G.tapR);
    if (k === 'poz_curatruppe') {
      // la truppa si cura dovunque sia: si tocca lei (la più vicina al tocco tra le tue ferite)
      c = c.filter(v => v.hp < T[v.t].hp).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
      const u = c[0];
      if (!u) return { err: 'Tocca una tua truppa ferita.' };
      u.hp = Math.min(T[u.t].hp, u.hp + T[u.t].hp / 2); I.mat[k]--;
      return { msg: DM.trName(u.t, u.o) + ' ' + DM.agr(u.t, u.o, 'curat') + ': vita ' + u.hp + '.', done: true };
    }
    const u = c.filter(v => !(k === 'poz_stipendio' && v.dd === G.round) && !(k === 'poz_velocita' && v.vp === G.round))
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (!u) return { err: 'Tocca una tua truppa (non ancora potenziata).' };
    const A = DM.armyOf(G, u);
    A.forEach(v => { if (k === 'poz_stipendio') v.dd = G.round; else v.vp = G.round; });
    if (first) I.mat[k]--;
    return { msg: (k === 'poz_stipendio' ? 'Danni doppi' : 'Velocità potenziata') + ' per questo turno (' + A.length + (A.length > 1 ? ' truppe' : ' truppa') + ').' };
  };
})(globalThis.DM = globalThis.DM || {});
