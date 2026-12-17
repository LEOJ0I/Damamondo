// Damamondo Regni – le truppe nuove (solo in Regni, epoca moderna) e i gradi.
// Fante anticarro, Medico, Carrarmato leggero e pesante, Lanciarazzi multiplo, Contraerea, Caccia, Bombardiere.
// In Regni anche il Carrarmato cambia: 3.500 di vita e colpisce 2 truppe (in Damamondo resta com'è).
// Regola "sasso-carta-forbice": ogni truppa ha qualcosa che la batte (i mezzi temono i Fanti anticarro, chi vola teme
// Contraerea e Caccia, i Fanti temono i Carrarmati e il Lanciarazzi).
// Le lettere nuove NON entrano in DM.TROOP_KEYS: quella lista fa le pagine pubbliche (regole, llms.txt).
(function (DM) {
  'use strict';
  const T = () => DM.TROOPS;
  const NEW = 'IDYHmWJb';
  DM.NEW_TROOPS = NEW;
  const modern = () => DM.mode === 'normale';
  const regni = G => !!(G && G.regni && modern() && !G.bat);
  // le truppe che si comprano in questa partita (le nuove solo in Regni)
  DM.troopKeys = G => DM.TROOP_KEYS + (regni(G) ? NEW : '');

  // i numeri decisi insieme (dicembre 2026)
  DM.REGNI_TANK = { hp: 3500, multi: [1, .5] };   // il Carrarmato in Regni
  DM.GRADES = [{ xp: 3, f: 1.1, name: 'Veterano' }, { xp: 8, f: 1.25, name: 'Élite' }];   // i gradi: dopo 3 e 8 colpi
  const scale = (sp, f) => Object.fromEntries(Object.entries(sp).map(([b, v]) => [b, Math.max(.1, Math.round(v * f * 10) / 10)]));
  const add = () => {
    if (!modern() || !DM.TROOPS || !DM.TROOPS.S || !DM.TROOPS.T) return;
    const S = T().S.land, TK = T().T.land;
    T().T.veh = true; if (T().C) T().C.veh = true;   // i mezzi (il Fante anticarro fa ×8 contro di loro)
    Object.assign(T(), {
      I: { name: 'Fante anticarro', label: 'FA', kind: 'land', range: 1.5, dmg: 70, hp: 100, land: S, vsVeh: 8, foot: true },
      D: { name: 'Medico', label: 'Me', kind: 'land', range: 0, dmg: 0, hp: 100, land: S, heal: 50, healFoot: true, plural: 'Medici', foot: true },
      Y: { name: 'Carrarmato leggero', label: 'CL', kind: 'land', range: 2, dmg: 800, hp: 2000, land: scale(TK, 1.5), veh: true, multi: [1, .5] },
      H: { name: 'Carrarmato pesante', label: 'CP', kind: 'land', range: 2.5, dmg: 2500, hp: 6000, land: scale(TK, .7), veh: true, multi: [1, .5] },
      m: { name: 'Lanciarazzi multiplo', label: 'LR', kind: 'land', range: 5, minRange: 1.5, dmg: 600, hp: 1000, land: TK, veh: true, multi: [1, 1, 1, 1] },
      W: { name: 'Contraerea', label: 'CA', kind: 'land', range: 4, dmg: 50, hp: 1500, land: TK, veh: true, vsAir: 20 },
      J: { name: 'Caccia', label: 'Cc', kind: 'air', range: 4, dmg: 200, hp: 1500, air: 10, vsAir: 5, base: 6 },
      b: { name: 'Bombardiere', label: 'Bo', kind: 'air', range: 2, dmg: 400, hp: 2000, air: 6, siege: 5, base: 10 }
    });
    Object.assign(DM.COST, {
      I: [{ m: 10000, r: { rame: 2, piombo: 2 } }],
      D: [{ m: 8000, r: { rame: 1 } }],
      Y: [{ m: 70000, r: { ferro: 2000, petrolio: 800, piombo: 5 } }],
      H: [{ m: 200000, r: { titanio: 2000, petrolio: 2500, piombo: 15 } }],
      m: [{ m: 90000, r: { ferro: 2000, petrolio: 1000, piombo: 12 } }],
      W: [{ m: 60000, r: { ferro: 1500, petrolio: 800, piombo: 8 } }],
      J: [{ m: 120000, r: { titanio: 1000, petrolio: 2000, piombo: 6 } }],
      b: [{ m: 150000, r: { titanio: 1500, petrolio: 3000, piombo: 10 } }]
    });
    ['cap', 'citta', 'acc'].forEach(k => { if (DM.SPAWNS[k] !== undefined && !DM.SPAWNS[k].includes('I')) DM.SPAWNS[k] += 'IDYHmW'; });
    if (DM.SPAWNS.aer !== undefined && !DM.SPAWNS.aer.includes('J')) DM.SPAWNS.aer += 'Jb';
    Object.assign(DM.LAND_PTS, { I: 1, D: 1, Y: 15, H: 30, m: 20, W: 15, J: 15, b: 25 });
    Object.assign(DM.FLEET_PTS, { J: 15, b: 25 });
    Object.assign(DM.TROOP_VALUE, { I: 1, D: 1, Y: 15, H: 30, m: 20, W: 15 });
    Object.assign(DM.CARGO_CAP, { Y: 1, H: 1 });
    if (DM.FEM) DM.FEM.W = true;
    if (DM.BUYABLE) NEW.split('').forEach(k => { if (!DM.BUYABLE.includes(k)) DM.BUYABLE.push(k); });
  };
  add();
  const setMode0 = DM.setMode;
  if (setMode0) DM.setMode = function () { const r = setMode0.apply(this, arguments); add(); return r; };

  // fuori da Regni le truppe nuove non ci sono
  const banned0 = DM.banned;
  DM.banned = (G, k) => (NEW.includes(k) && k.length === 1 && modern() && !regni(G)) || (banned0 ? banned0(G, k) : false);
  const bannedText0 = DM.bannedText;
  DM.bannedText = k => NEW.includes(k) && k.length === 1 && modern() ? DM.nameOf(k) + ': c’è solo in Regni.' : bannedText0 ? bannedText0(k) : '';

  // il colpo multiplo: [pieno danno, metà…] (il Carrarmato solo in Regni)
  DM.troopMulti = (G, u) => regni(G) && u.t === 'T' ? DM.REGNI_TANK.multi : (T()[u.t] && T()[u.t].multi) || null;
  // il Carrarmato di Regni nasce con 3.500 di vita
  const addUnit0 = DM.addUnit;
  DM.addUnit = function (G, t) {
    const u = addUnit0.apply(this, arguments);
    if (t === 'T' && regni(G)) u.hp = u.mx = DM.REGNI_TANK.hp;
    return u;
  };

  // due parole nel negozio
  const n = x => DM.fmtN(x);
  DM.troopHint = function (G, k) {
    if (!regni(G) || !T()[k] || !(NEW.includes(k) || k === 'T')) return '';
    const t = T()[k];
    if (k === 'T') return 'vita ' + n(DM.REGNI_TANK.hp) + ' · ' + n(t.dmg) + ' di danno, colpisce 2 truppe (la seconda a metà)';
    return {
      I: 'vita 100 · ' + n(t.dmg) + ' di danno, ×8 contro i mezzi (' + n(t.dmg * t.vsVeh) + ')',
      D: 'vita 100 · non spara: cura ' + t.heal + ' a giro chi va a piedi entro 1 cm',
      Y: 'vita ' + n(t.hp) + ' · ' + n(t.dmg) + ' di danno, colpisce 2 truppe · veloce',
      H: 'vita ' + n(t.hp) + ' · ' + n(t.dmg) + ' di danno, colpisce 2 truppe · gittata 2,5 · lento',
      m: 'vita ' + n(t.hp) + ' · colpisce 4 truppe con ' + n(t.dmg) + ' · gittata 5, ma non sotto 1,5 cm',
      W: 'vita ' + n(t.hp) + ' · ' + n(t.dmg * t.vsAir) + ' a chi vola, ' + t.dmg + ' a terra · gittata 4',
      J: 'vita ' + n(t.hp) + ' · ' + n(t.dmg * t.vsAir) + ' a chi vola, ' + t.dmg + ' a terra · torna all’Aeroporto se è a più di ' + t.base + ' cm',
      b: 'vita ' + n(t.hp) + ' · ' + t.dmg + ' alle truppe, ' + n(t.dmg * t.siege) + ' a edifici, mura e ponti · torna all’Aeroporto se è a più di ' + t.base + ' cm'
    }[k];
  };

  // ---- i gradi: dopo 3 colpi Veterano (+10% vita e danno), dopo 8 Élite (+25%) ----
  let notes = null;
  DM.firedBy = function (G, list) {
    if (!regni(G)) return;
    list.forEach(v => {
      v.xp = (v.xp || 0) + 1;
      const g = DM.GRADES.reduce((a, q, i) => v.xp >= q.xp ? i + 1 : a, 0);
      if (g <= (v.gr || 0)) return;
      const base = v.mx0 || v.mx || T()[v.t].hp, mx = Math.round(base * DM.GRADES[g - 1].f);
      v.hp += mx - (v.mx || base); v.mx0 = base; v.mx = mx; v.gr = g;
      if (notes) notes.push((g === 2 ? '🌟 ' : '⭐ ') + DM.trName(v.t, v.o) + ' diventa ' + DM.GRADES[g - 1].name + '!');
    });
  };
  const shootAt0 = DM.shootAt;
  DM.shootAt = function (G) {
    notes = [];
    try { const r = shootAt0.apply(this, arguments); return notes.length ? r + ' ' + notes.join(' ') : r; } finally { notes = null; }
  };
  DM.gradeOf = u => u && u.gr ? DM.GRADES[u.gr - 1] : null;
  const stat0 = DM.stat;
  DM.stat = function (G, u) {
    const r = stat0.apply(this, arguments);
    if (!u.gr || !r || !(r[0] > 0)) return r;
    const out = r.slice(); out[0] = Math.round(r[0] * DM.GRADES[u.gr - 1].f);
    return out;
  };

  // ---- Caccia e Bombardiere: a fine turno, se sono troppo lontani dal loro Aeroporto più vicino, ci tornano da soli ----
  DM.planesHome = function (G, p) {
    if (!regni(G)) return '';
    const msgs = [];
    G.units.filter(u => u.o === p && !u.carried && u.hp > 0 && T()[u.t] && T()[u.t].base).forEach(u => {
      const a = G.sites.filter(s => s.o === p && s.k === 'aer').sort((x, y) => Math.hypot(x.x - u.x, x.y - u.y) - Math.hypot(y.x - u.x, y.y - u.y))[0];
      if (!a) { u.hp = 0; u.lost = true; msgs.push('✈️ ' + DM.trName(u.t, u.o) + ' senza Aeroporto: finisce il carburante e precipita.'); return; }
      if (Math.hypot(a.x - u.x, a.y - u.y) <= T()[u.t].base + 1e-9) return;
      if (u.g) {   // esce dall'esercito (se ne resta uno solo, l'esercito si scioglie)
        const g = u.g; u.g = 0; u.an = 0;
        const rest = G.units.filter(v => v.g === g);
        if (rest.length < 2) rest.forEach(v => { v.g = 0; v.an = 0; });
      }
      u.x = u.px = a.x; u.y = u.py = a.y;
      msgs.push('✈️ ' + DM.trName(u.t, u.o) + ' torna all’Aeroporto.');
    });
    if (msgs.length) DM.cleanupDead(G);
    return msgs.length ? ' ' + msgs.join(' ') : '';
  };
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    const home = G && G.phase === 'play' ? DM.planesHome(G, G.p) : '';
    const r = endTurn0.apply(this, arguments);
    return home ? (r || '') + home : r;
  };

  // ---- i disegni (ingrandendo) ----
  const ICONS = {
    I(c) {   // il fante col tubo del lanciarazzi in spalla
      c.beginPath(); c.arc(-.12, -.42, .15, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-.32, -.22); c.lineTo(.06, -.22); c.lineTo(.04, .3); c.lineTo(-.3, .3); c.closePath(); c.fill();
      c.lineWidth = .1; c.beginPath(); c.moveTo(-.22, .3); c.lineTo(-.26, .62); c.moveTo(-.04, .3); c.lineTo(0, .62); c.stroke();
      c.lineWidth = .16; c.beginPath(); c.moveTo(-.5, -.02); c.lineTo(.62, -.42); c.stroke();
      c.beginPath(); c.moveTo(.6, -.52); c.lineTo(.78, -.48); c.lineTo(.66, -.32); c.closePath(); c.fill();
    },
    D(c, col) {   // la croce del Medico
      c.beginPath(); c.arc(0, 0, .58, 0, 7); c.fill();
      c.fillStyle = '#d32f2f'; c.fillRect(-.12, -.4, .24, .8); c.fillRect(-.4, -.12, .8, .24);
    },
    Y(c, col) {   // il carrarmato leggero: piccolo, cannone corto
      c.beginPath(); c.roundRect ? c.roundRect(-.55, .02, 1.1, .32, .14) : c.rect(-.55, .02, 1.1, .32); c.fill();
      c.beginPath(); c.arc(-.05, -.02, .24, Math.PI, 0); c.fill();
      c.lineWidth = .1; c.beginPath(); c.moveTo(.1, -.12); c.lineTo(.56, -.2); c.stroke();
      c.fillStyle = col; [-.36, -.12, .12, .36].forEach(x => { c.beginPath(); c.arc(x, .18, .07, 0, 7); c.fill(); });
    },
    H(c, col) {   // il carrarmato pesante: grande, cannone lungo e grosso
      c.beginPath(); c.roundRect ? c.roundRect(-.66, .0, 1.32, .4, .16) : c.rect(-.66, 0, 1.32, .4); c.fill();
      c.fillRect(-.38, -.3, .64, .32);
      c.lineWidth = .16; c.beginPath(); c.moveTo(.2, -.16); c.lineTo(.74, -.2); c.stroke();
      c.fillStyle = col; [-.46, -.2, .06, .32].forEach(x => { c.beginPath(); c.arc(x, .2, .08, 0, 7); c.fill(); });
    },
    m(c, col) {   // il camion col blocco di razzi
      c.fillRect(-.62, .02, 1.24, .26);
      c.fillRect(.32, -.24, .3, .28);
      c.save(); c.translate(-.16, -.06); c.rotate(-.45); c.fillRect(-.34, -.22, .68, .3);
      c.fillStyle = col; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(.28, -.15 + i * .07, .025, 0, 7); c.fill(); }
      c.restore();
      c.fillStyle = col; [-.42, -.1, .44].forEach(x => { c.beginPath(); c.arc(x, .3, .1, 0, 7); c.fill(); });
    },
    W(c, col) {   // la contraerea: due canne verso il cielo
      c.beginPath(); c.roundRect ? c.roundRect(-.55, .12, 1.1, .3, .12) : c.rect(-.55, .12, 1.1, .3); c.fill();
      c.beginPath(); c.arc(0, .1, .26, Math.PI, 0); c.fill();
      c.lineWidth = .08; c.beginPath(); c.moveTo(-.06, -.04); c.lineTo(.28, -.66); c.moveTo(.08, .0); c.lineTo(.44, -.6); c.stroke();
      c.fillStyle = col; [-.34, 0, .34].forEach(x => { c.beginPath(); c.arc(x, .27, .07, 0, 7); c.fill(); });
    },
    J(c) {   // il caccia, visto da sopra: ali a freccia
      c.beginPath(); c.moveTo(0, -.72); c.lineTo(.1, -.3); c.lineTo(.62, .18); c.lineTo(.62, .3); c.lineTo(.1, .14); c.lineTo(.08, .44);
      c.lineTo(.28, .6); c.lineTo(-.28, .6); c.lineTo(-.08, .44); c.lineTo(-.1, .14); c.lineTo(-.62, .3); c.lineTo(-.62, .18); c.lineTo(-.1, -.3); c.closePath(); c.fill();
    },
    b(c, col) {   // il bombardiere: ali larghe e diritte, 4 motori
      c.beginPath(); c.ellipse(0, 0, .12, .66, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-.74, -.02); c.lineTo(.74, -.02); c.lineTo(.74, .14); c.lineTo(-.74, .14); c.closePath(); c.fill();
      c.fillRect(-.3, .5, .6, .1);
      c.fillStyle = col; [-.52, -.28, .28, .52].forEach(x => c.fillRect(x - .04, -.12, .08, .12));
    }
  };
  const extra0 = DM.extraIcon;
  DM.extraIcon = t => (modern() && NEW.includes(t) && t.length === 1 && T()[t] && T()[t].name && ICONS[t]) || (extra0 ? extra0(t) : null);

  // la stellina del grado sul pallino (argento Veterano, oro Élite)
  const star = (cx, x, y, r, fill) => {
    cx.fillStyle = fill; cx.strokeStyle = '#111'; cx.lineWidth = r * .18;
    cx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } cx.closePath(); cx.fill(); cx.stroke();
  };
  const drawUnit0 = DM.drawUnit;
  if (drawUnit0) DM.drawUnit = function (cx, G, u, Z, detail, o) {
    const r = drawUnit0.apply(this, arguments);
    const best = u.g ? Math.max(0, ...DM.armyOf(G, u).map(v => v.gr || 0)) : u.gr || 0;
    if (best && !(o && o.alpha === 0)) {
      const ur = Math.max(.42, 7 / Z), R0 = u.g ? ur * 1.3 : ur;
      star(cx, u.x + R0 * .78, u.y - R0 * .78, ur * .5, best === 2 ? '#ffc61a' : '#d9dde3');
    }
    return r;
  };

  // ---- i bot: comprano le truppe nuove contro quelle dei nemici ----
  DM.botWants = function (G, o, L) {
    if (!regni(G)) return L;
    const foeU = G.units.filter(u => u.o !== o && !u.carried && !(DM.allied && DM.allied(G, o, u.o)) && T()[u.t]);
    const nVeh = foeU.filter(u => T()[u.t].veh && u.t !== 'C').length, nAir = foeU.filter(u => T()[u.t].kind === 'air').length;
    const nFoot = foeU.filter(u => T()[u.t].foot || u.t === 'S').length;
    const air = G.sites.some(s => s.o === o && s.k === 'aer');
    const lvl = L.wants.length <= 1 ? 0 : L.wants.includes('superbomba') ? 2 : 1;
    const first = [], last = [];
    if (nVeh >= 2) first.push('I');                                   // tanti mezzi nemici: Fanti anticarro
    if (nAir >= 2) first.push('W');                                   // chi vola: Contraerea…
    if (nAir >= 2 && air && lvl) first.push('J');                     // …e Caccia
    if (lvl && nFoot >= 15) first.push('m');                          // tanti fanti: il Lanciarazzi
    if (lvl) last.push('D', 'Y');
    if (lvl === 2) last.push('H');
    if (lvl === 2 && air) last.push('b');
    const wants = [...new Set(first.concat(L.wants.slice(0, 2), last, L.wants.slice(2)))];
    return Object.assign({}, L, { wants });
  };
})(globalThis.DM = globalThis.DM || {});
