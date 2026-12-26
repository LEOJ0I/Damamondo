// Damamondo Regni – le truppe nuove (solo in Regni, epoca moderna) e i gradi.
// Fante anticarro, Medico, Carrarmato leggero e pesante, Lanciarazzi multiplo, Contraerea, Caccia, Bombardiere.
// In Regni anche il Carrarmato cambia: 3.500 di vita e colpisce 2 truppe (in Damamondo resta com'è).
// Regola "sasso-carta-forbice": ogni truppa ha qualcosa che la batte (i mezzi temono i Fanti anticarro, chi vola teme
// Contraerea e Caccia, i Fanti temono i Carrarmati e il Lanciarazzi).
// 🚢 Le navi nuove (18 dicembre): 🚤 Corvetta (caccia ai Sottomarini), 🛡️ Corazzata (bombarda coste, città e mura),
// 🛫 Portaerei (hangar per 6 Caccia e 3 Elicotteri). 🔱 Il Sottomarino fa il doppio contro tutte le navi (anche i Sottomarini).
// 🎖️ I gradi (18 dicembre): ⭐ Veterano dopo 24 giri e la sua impresa, 🌟 Élite dopo 48 giri e l'impresa più grande.
// Le lettere nuove NON entrano in DM.TROOP_KEYS: quella lista fa le pagine pubbliche (regole, llms.txt).
(function (DM) {
  'use strict';
  const T = () => DM.TROOPS;
  const NEW = 'IDYHmWJbkvqp';
  DM.NEW_TROOPS = NEW;
  const modern = () => DM.mode === 'normale';
  const regni = G => !!(G && G.regni && modern() && !G.bat);
  // le truppe che si comprano in questa partita (le nuove solo in Regni)
  DM.troopKeys = G => DM.TROOP_KEYS + (regni(G) ? NEW : '');

  // i numeri decisi insieme (dicembre 2026)
  DM.REGNI_TANK = { hp: 3500, multi: [1, .5] };   // il Carrarmato in Regni
  DM.GRADES = [{ turns: 24, f: 1.1, name: 'Veterano' }, { turns: 48, f: 1.25, name: 'Élite' }];   // i gradi: giri di servizio (da quando è comprata) e l'impresa
  DM.SUB_VS_SEA = 2;   // 🔱 il Sottomarino contro tutte le navi (anche gli altri Sottomarini): 500 → 1.000
  const scale = (sp, f) => Object.fromEntries(Object.entries(sp).map(([b, v]) => [b, Math.max(.1, Math.round(v * f * 10) / 10)]));
  const add = () => {
    if (!modern() || !DM.TROOPS || !DM.TROOPS.S || !DM.TROOPS.T) return;
    const S = T().S.land, TK = T().T.land;
    T().T.veh = true; if (T().C) T().C.veh = true;   // i mezzi (il Fante anticarro fa ×8 contro di loro)
    Object.assign(T(), {
      I: { name: 'Fante anticarro', label: 'FA', kind: 'land', range: 1.5, dmg: 70, hp: 100, land: S, vsVeh: 8, foot: true },
      D: { name: 'Medico', label: 'Me', kind: 'land', range: 0, dmg: 0, hp: 100, land: S, heal: 50, healFoot: true, plural: 'Medici', foot: true },
      k: { name: 'Meccanico', label: 'Mc', kind: 'land', range: 0, dmg: 0, hp: 100, land: S, heal: 300, healVeh: true, plural: 'Meccanici', foot: true },   // ripara i mezzi di terra
      Y: { name: 'Carrarmato leggero', label: 'CL', kind: 'land', range: 2, dmg: 800, hp: 2000, land: scale(TK, 1.5), veh: true, multi: [1, .5] },
      H: { name: 'Carrarmato pesante', label: 'CP', kind: 'land', range: 2.5, dmg: 2500, hp: 6000, land: scale(TK, .7), veh: true, multi: [1, .5] },
      m: { name: 'Lanciarazzi multiplo', label: 'LR', kind: 'land', range: 5, minRange: 1.5, dmg: 600, hp: 1000, land: TK, veh: true, multi: [1, 1, 1, 1] },
      W: { name: 'Contraerea', label: 'CA', kind: 'land', range: 4, dmg: 50, hp: 1500, land: TK, veh: true, vsAir: 20 },
      J: { name: 'Caccia', label: 'Cc', kind: 'air', range: 4, dmg: 200, hp: 2500, air: 10, vsAir: 5, base: true },
      b: { name: 'Bombardiere', label: 'Bo', kind: 'air', range: 2, dmg: 400, hp: 2500, air: 6, siege: 5, base: true, multi: [1, 1, 1] },
      // 🚢 le navi nuove (la Nave va 3 in mare, 4 sui fiumi, 1,5 sul ghiaccio)
      v: { name: 'Corvetta', label: 'Cv', kind: 'sea', range: 2.5, dmg: 300, hp: 1500, sea: 4.5, river: 6, ice: 2.3, vs: { U: 3 }, sonar: 2 },
      q: { name: 'Corazzata', label: 'Cz', kind: 'sea', range: 4, dmg: 1000, hp: 7000, sea: 1.8, river: 2.4, ice: .9, siege: 2, weak: { b: 2 } },
      p: { name: 'Portaerei', label: 'Pa', kind: 'sea', range: 3, dmg: 100, hp: 7000, sea: 2.4, river: 3.2, ice: 1.2, hangar: { J: 6, E: 3 } }
    });
    Object.assign(DM.COST, {
      I: [{ m: 10000, r: { rame: 2, piombo: 2 } }],
      D: [{ m: 8000, r: { rame: 1 } }],
      k: [{ m: 8000, r: { ferro: 1000 } }],
      Y: [{ m: 70000, r: { ferro: 2000, petrolio: 800, piombo: 5 } }, { m: 70000, r: { titanio: 500, petrolio: 800, piombo: 5 } }],   // 500 kg di titanio al posto di 2 t di ferro, come il Carro (22 dicembre)
      H: [{ m: 200000, r: { titanio: 2000, petrolio: 2500, piombo: 15 } }],
      m: [{ m: 90000, r: { ferro: 2000, petrolio: 1000, piombo: 12 } }],
      W: [{ m: 60000, r: { ferro: 1500, petrolio: 800, piombo: 8 } }],
      J: [{ m: 100000, r: { titanio: 1000, petrolio: 2000, piombo: 6 } }],
      b: [{ m: 150000, r: { titanio: 1500, petrolio: 3000, piombo: 10 } }],
      v: [{ m: 8000, r: { petrolio: 300, rame: 2, piombo: 1 } }],
      q: [{ m: 60000, r: { ferro: 3000, petrolio: 2000, piombo: 10 } }],
      p: [{ m: 150000, r: { titanio: 2000, ferro: 3000, petrolio: 3000, piombo: 5 } }]
    });
    if (DM.SPAWNS.porto !== undefined && !DM.SPAWNS.porto.includes('v')) DM.SPAWNS.porto += 'vqp';
    Object.assign(DM.CARGO_CAP, { v: 5, q: 5, p: 20 });     // punti cose
    Object.assign(DM.TROOP_CAP, { v: 50, q: 50, p: 200 });  // punti truppa (la Portaerei ha in più l'hangar)
    Object.assign(DM.TROOP_VALUE, { v: 1000, q: 1000, p: 1000 });   // le navi non si caricano
    if (DM.SEA && !DM.SEA.big.includes('q')) DM.SEA.big += 'qp';   // le navi grandi vanno piano nelle acque basse
    ['cap', 'citta', 'acc'].forEach(k => { if (DM.SPAWNS[k] !== undefined && !DM.SPAWNS[k].includes('I')) DM.SPAWNS[k] += 'IDkYHmW'; });
    if (DM.SPAWNS.aer !== undefined && !DM.SPAWNS.aer.includes('J')) DM.SPAWNS.aer += 'Jb';
    Object.assign(DM.LAND_PTS, { I: 1, D: 1, k: 1, Y: 10, H: 25, m: 20, W: 10, J: 10, b: 20 });
    Object.assign(DM.FLEET_PTS, { J: 10, b: 20, v: 10, q: 30, p: 40 });
    Object.assign(DM.TROOP_VALUE, { I: 1, D: 1, k: 1, Y: 15, H: 30, m: 20, W: 15 });
    Object.assign(DM.CARGO_CAP, { Y: 1, H: 1 });
    if (DM.FEM) Object.assign(DM.FEM, { W: true, v: true, q: true, p: true });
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
    if (!regni(G) || !T()[k] || !(NEW.includes(k) || k === 'T' || k === 'U')) return '';
    const t = T()[k];
    if (k === 'U') return 'vita ' + n(t.hp) + ' · ' + n(t.dmg) + ' di danno, ' + n(t.dmg * DM.SUB_VS_SEA) + ' contro tutte le navi (anche i Sottomarini) · nascosto nel Mare profondo';
    if (k === 'T') return 'vita ' + n(DM.REGNI_TANK.hp) + ' · ' + n(t.dmg) + ' di danno, colpisce 2 truppe (la seconda a metà)';
    return {
      I: 'vita 100 · ' + n(t.dmg) + ' di danno, ×8 contro i mezzi (' + n(t.dmg * t.vsVeh) + ')',
      D: 'vita 100 · non spara: cura ' + t.heal + ' a giro chi va a piedi entro 1 cm',
      k: 'vita 100 · non spara: ripara ' + t.heal + ' a giro i mezzi di terra entro 1 cm (Carri, Carrarmati, Lanciarazzi, Contraerea)',
      Y: 'vita ' + n(t.hp) + ' · ' + n(t.dmg) + ' di danno, colpisce 2 truppe · veloce',
      H: 'vita ' + n(t.hp) + ' · ' + n(t.dmg) + ' di danno, colpisce 2 truppe · gittata 2,5 · lento',
      m: 'vita ' + n(t.hp) + ' · colpisce 4 truppe con ' + n(t.dmg) + ' · gittata 5, ma non sotto 1,5 cm',
      W: 'vita ' + n(t.hp) + ' · ' + n(t.dmg * t.vsAir) + ' a chi vola, ' + t.dmg + ' a terra · gittata 4',
      J: 'vita ' + n(t.hp) + ' · ' + n(t.dmg * t.vsAir) + ' a chi vola, ' + t.dmg + ' a terra · velocissimo · nasce nell’Aeroporto',
      b: 'vita ' + n(t.hp) + ' · ' + t.dmg + ' su 3 truppe, ' + n(t.dmg * t.siege) + ' a edifici, mura e ponti · nasce nell’Aeroporto',
      v: 'vita ' + n(t.hp) + ' · ' + n(t.dmg) + ' di danno, ' + n(t.dmg * (t.vs || {}).U) + ' contro i Sottomarini · li vede entro ' + String(t.sonar).replace('.', ',') + ' cm anche nel Mare profondo · veloce',
      q: 'vita ' + n(t.hp) + ' · ' + n(t.dmg) + ' di danno, ' + n(t.dmg * t.siege) + ' a città, mura e ponti · gittata 4 · lenta · prende il doppio dai Bombardieri',
      p: 'vita ' + n(t.hp) + ' · ' + n(t.dmg) + ' di danno · hangar per ' + (t.hangar || {}).J + ' Caccia e ' + (t.hangar || {}).E + ' Elicotteri, che decollano e atterrano anche in mare e lì dentro si riparano del 10% a giro · se affonda, affondano anche loro'
    }[k];
  };

  // ---- 🔱 🚤 🛡️ i colpi speciali (solo in Regni): il Sottomarino ×2 contro le navi, la Corvetta ×3 contro i Sottomarini,
  // la Corazzata prende il doppio dai Bombardieri (i bonus non si sommano: il Sottomarino fa 1.000 anche alla Corazzata) ----
  DM.hitMul = function (G, a, t) {
    if (!regni(G) || !a || !t || !T()[a.t] || !T()[t.t]) return 1;
    const sa = T()[a.t], ta = T()[t.t];
    let f = 1;
    if (a.t === 'U' && ta.kind === 'sea') f *= DM.SUB_VS_SEA;
    if (sa.vs && sa.vs[t.t]) f *= sa.vs[t.t];
    if (ta.weak && ta.weak[a.t]) f *= ta.weak[a.t];
    return f;
  };
  // 🚤 in Regni solo la Corvetta ha il sonar (2 cm, anche nel Mare profondo): la Nave no
  DM.naveSonar = G => !regni(G);
  // ---- 🎯 i punti degli eserciti e delle flotte in Regni (decisi insieme il 18 dicembre) ----
  // le truppe che ci sono anche nel Damamondo normale cambiano solo qui; i Sottomarini vanno in gruppo tra loro
  DM.REGNI_PTS = { land: { A: 50 }, fleet: { A: 50, U: 15 } };
  let ptsG = null;   // la partita di chi sta formando l'esercito
  const gNow = () => ptsG || DM.game;
  const army0 = DM.armyPts;
  DM.armyPts = function (us) {
    if (!regni(gNow())) return army0.apply(this, arguments);
    const sea = us.some(u => T()[u.t] && T()[u.t].kind === 'sea'), base = sea ? DM.FLEET_PTS : DM.LAND_PTS, R = sea ? DM.REGNI_PTS.fleet : DM.REGNI_PTS.land;
    return us.reduce((s, u) => s + (R[u.t] !== undefined ? R[u.t] : base[u.t] || 0), 0);
  };
  const comp0 = DM.compatible;
  DM.compatible = function (a, b) { return a === 'U' && b === 'U' && regni(gNow()) ? true : comp0.apply(this, arguments); };
  const pick0 = DM.pickError;
  DM.pickError = function (G) { const o = ptsG; ptsG = G; try { return pick0.apply(this, arguments); } finally { ptsG = o; } };

  const hid0 = DM.hiddenFrom;
  if (hid0) DM.hiddenFrom = function (G, u, p) {
    const h = hid0.apply(this, arguments);
    if (!h || !regni(G)) return h;
    return !G.units.some(n => (n.o === p || (DM.allied && DM.allied(G, n.o, p))) && T()[n.t] && T()[n.t].sonar && !n.carried && Math.hypot(n.x - u.x, n.y - u.y) <= T()[n.t].sonar);
  };

  // ---- 🛫 la Portaerei: l'hangar (6 Caccia + 3 Elicotteri) a parte dalla stiva; decollano e atterrano anche in mare ----
  const inHangar = (G, v, k) => G.units.filter(u => u.carried === v.id && u.hg && (k === undefined || u.t === k));
  DM.hangarOf = (G, v) => inHangar(G, v);
  const hangarFits = (G, v, u) => !!(T()[v.t] && T()[v.t].hangar && T()[v.t].hangar[u.t] && inHangar(G, v, u.t).length < T()[v.t].hangar[u.t]);
  const pts0 = DM.aboardPts;
  DM.aboardPts = (G, v) => inHangar(G, v).length ? DM.aboard(G, v).filter(u => !u.hg).reduce((t, u) => t + (DM.TROOP_VALUE[u.t] || 0), 0) : pts0(G, v);
  const bErr0 = DM.boardError;
  DM.boardError = function (G, v, u) {
    if (!(v && u && hangarFits(G, v, u) && regni(G))) return bErr0.apply(this, arguments);
    if (v.o !== G.p || u.o !== G.p) return 'Servono un tuo veicolo e una tua truppa.';
    if (u.carried) return 'Questa truppa è già a bordo.';
    if (u.g) return 'La truppa è in un esercito: falla uscire prima.';
    if (Math.hypot(u.x - v.x, u.y - v.y) > 1) return 'Per atterrare sulla Portaerei bisogna essere entro 1 cm.';
    return '';
  };
  const board0 = DM.board;
  DM.board = function (G, v, u) {
    if (!(v && u && hangarFits(G, v, u) && regni(G))) return board0.apply(this, arguments);
    const e = DM.boardError(G, v, u);
    if (e) return e;
    u.carried = v.id; u.hg = 1;
    DM.syncCarried(G);
    const H = T()[v.t].hangar;
    return '🛬 ' + DM.trName(u.t, u.o) + ' atterra sulla ' + DM.trName(v.t, v.o) + ' (hangar: ' + inHangar(G, v, 'J').length + '/' + H.J + ' Caccia, ' + inHangar(G, v, 'E').length + '/' + H.E + ' Elicotteri).';
  };
  const unb0 = DM.unboard;
  DM.unboard = function (G, v, u) {
    if (!(v && u && u.hg && u.carried === v.id)) {
      const r = unb0.apply(this, arguments);
      if (v && v.t === 'E' && u && !u.carried && regni(G) && G.units.some(z => z.o !== v.o && !z.carried && !(DM.allied && DM.allied(G, v.o, z.o)) && Math.hypot(z.x - v.x, z.y - v.y) <= 3)) { gx(v).dr = (gx(v).dr || 0) + 1; DM.gradeCheck(G, v); }   // 🚁 lo sbarco sotto il fuoco
      return r;
    }
    if (v.o !== G.p) return 'Questa truppa non è a bordo di questo veicolo.';
    u.carried = 0; delete u.hg; u.cv = v.id;
    u.x = u.px = v.x; u.y = u.py = v.y;
    DM.syncCarried(G);
    return '🛫 ' + DM.trName(u.t, u.o) + ' decolla dalla ' + DM.trName(v.t, v.o) + '.';
  };
  const rel0 = DM.releaseOnDeath;
  DM.releaseOnDeath = function (G, v) {
    const H = v && T()[v.t] && T()[v.t].hangar ? inHangar(G, v) : [];
    H.forEach(u => { u.hp = 0; u.lost = true; u.carried = 0; delete u.hg; u.x = u.px = v.x; u.y = u.py = v.y; });
    const r = rel0.apply(this, arguments);
    return H.length ? r + ' Con la ' + DM.trName(v.t, v.o) + ' affondano anche ' + (H.length === 1 ? '1 aereo' : H.length + ' aerei') + ' dell’hangar.' : r;
  };

  // ---- 🎖️ i gradi: ⭐ Veterano dopo 24 giri di servizio e la sua impresa; 🌟 Élite dopo 48 giri e l'impresa più grande.
  // Bonus: +10% vita e danno il Veterano, +25% l'Élite. Carro, Nave Carro e Aereo Carro non prendono gradi. ----
  const GEN = { k: 'fr', v: [5, 15], lo: true };   // la regola generale: ha combattuto in tanti giri diversi (Élite: anche sopravvissuta con meno di metà vita)
  DM.GRADE_TASK = {
    S: GEN, N: GEN,
    I: { k: 'kv', v: [2, 5] }, D: { k: 'hl', v: [1000, 3000] }, Y: { k: 'kt', v: [3, 8] }, T: { k: 'kt', v: [3, 8] },
    H: { k: 'sd', v: [5000, 15000] }, m: { k: 'nh', v: [20, 60] }, W: { k: 'ka', v: [2, 5] }, J: { k: 'ka', v: [2, 5] },
    b: { k: 'sd', v: [10000, 30000] }, E: { k: 'dr', v: [5, 15], alt: { k: 'kt', v: [3, 8] } }, U: { k: 'ks', v: [2, 5] },
    v: { k: 'kb', v: [1, 3] }, q: { k: 'sd', v: [10000, 30000] }, p: { k: 'kp', v: [5, 15] }
  };
  const TASK_TXT = { fr: 'giri in battaglia', kv: 'mezzi distrutti', hl: 'vita curata', kt: 'truppe distrutte', sd: 'danni a edifici, mura e ponti', nh: 'truppe colpite', ka: 'aerei abbattuti', ks: 'navi affondate', kb: 'Sottomarini affondati', kp: 'truppe distrutte dai suoi aerei', dr: 'sbarchi sotto il fuoco' };
  const NOGRADE = 'CXA';
  const task = t => DM.GRADE_TASK[t] || GEN;
  const gx = u => (u.gx = u.gx || {});
  const val = (u, k) => (u.gx && u.gx[k]) || 0;
  const graded = (G, u) => regni(G) && u && T()[u.t] && !NOGRADE.includes(u.t);
  const taskDone = (u, q, i) => (val(u, q.k) >= q.v[i] && !(q.lo && i === 1 && !val(u, 'lo'))) || (!!q.alt && val(u, q.alt.k) >= q.alt.v[i]);
  let notes = null;
  const tell = (G, u, txt) => { if (notes) notes.push(txt); else if (DM.addNews) DM.addNews(G, u.gr === 2 ? '🌟' : '⭐', txt, [u.o]); };
  DM.gradeCheck = function (G, u) {
    if (!graded(G, u) || !G.units.includes(u)) return '';
    if (u.b0 === undefined) u.b0 = G.round;
    const g = u.gr || 0;
    if (g >= 2 || G.round - u.b0 < DM.GRADES[g].turns || !taskDone(u, task(u.t), g)) return '';
    const base = u.mx0 || u.mx || T()[u.t].hp, mx = Math.round(base * DM.GRADES[g].f);
    u.hp += mx - (u.mx || base); u.mx0 = base; u.mx = mx; u.gr = g + 1;
    const txt = (u.gr === 2 ? '🌟 ' : '⭐ ') + DM.trName(u.t, u.o) + ' diventa ' + DM.GRADES[g].name + '!';
    tell(G, u, txt);
    return txt;
  };
  const fought = (G, u) => { if (!graded(G, u)) return; const x = gx(u); if (x.lr !== G.round) { x.lr = G.round; x.fr = (x.fr || 0) + 1; } };
  DM.firedBy = function (G, list) { if (regni(G)) list.forEach(v => { fought(G, v); DM.gradeCheck(G, v); }); };
  // un colpo di a su t (dopo il danno): chi l'ha preso ha combattuto; i distrutti contano per l'impresa di chi ha sparato
  DM.gradeHit = function (G, a, t) {
    if (!regni(G) || !a || !t) return;
    fought(G, t);
    if (graded(G, a)) gx(a).nh = val(a, 'nh') + 1;
    if (t.hp > 0) { if (t.hp < (t.mx || T()[t.t].hp) / 2 && graded(G, t)) gx(t).lo = 1; return; }
    if (t.kb_) return;
    t.kb_ = 1;
    const ta = T()[t.t], add = k => { gx(a)[k] = val(a, k) + 1; };
    if (graded(G, a)) {
      add('kt');
      if (ta.veh) add('kv');
      if (ta.kind === 'air') add('ka');
      if (ta.kind === 'sea') add('ks');
      if (t.t === 'U') add('kb');
      DM.gradeCheck(G, a);
    }
    const cv = a.cv && DM.unitById(G, a.cv);   // 🛫 un aereo decollato dalla Portaerei: conta anche per lei
    if (cv && graded(G, cv)) { gx(cv).kp = val(cv, 'kp') + 1; DM.gradeCheck(G, cv); }
  };
  DM.gradeStruct = function (G, a, d) { if (graded(G, a) && d > 0) { gx(a).sd = val(a, 'sd') + Math.round(d); DM.gradeCheck(G, a); } };
  const heal0 = DM.heal;
  DM.heal = function (G, u) {
    const plan = regni(G) && !DM.healError(G, u) ? DM.healPlan(G, u) : null, H = plan ? DM.armyOf(G, u).filter(v => T()[v.t].heal && !v.carried) : [];
    const r = heal0.apply(this, arguments);
    if (plan && H.length) { const tot = plan.reduce((t, p) => t + p.add, 0); H.forEach(h => { if (graded(G, h)) { gx(h).hl = val(h, 'hl') + Math.round(tot / H.length); fought(G, h); DM.gradeCheck(G, h); } }); }
    return r;
  };
  const shootAt0 = DM.shootAt;
  DM.shootAt = function (G) {
    notes = [];
    try { const r = shootAt0.apply(this, arguments); return notes.length ? r + ' ' + notes.join(' ') : r; } finally { notes = null; }
  };
  // a fine turno: chi ha finito i giri di servizio (con l'impresa già fatta) prende il grado
  const endT0 = DM.endTurn;
  DM.endTurn = function (G) {
    if (regni(G)) G.units.filter(u => u.o === G.p).forEach(u => DM.gradeCheck(G, u));
    return endT0.apply(this, arguments);
  };
  // le truppe nuove: da quando sono comprate si contano i giri di servizio
  const addU1 = DM.addUnit;
  DM.addUnit = function (G) { const u = addU1.apply(this, arguments); if (u && regni(G)) u.b0 = G.round; return u; };
  // nel fumetto: a che punto è («⭐ Veterano: 18/24 giri · 1/2 mezzi distrutti»)
  DM.gradeChip = function (G, u) {
    if (!graded(G, u)) return '';
    const g = u.gr || 0;
    if (g >= 2) return '🌟 Élite';
    const q = task(u.t), need = DM.GRADES[g].turns, age = Math.min(need, G.round - (u.b0 === undefined ? G.round : u.b0));
    const f = DM.fmtN, main = f(val(u, q.k)) + '/' + f(q.v[g]) + ' ' + TASK_TXT[q.k] + (q.alt ? ' (o ' + f(val(u, q.alt.k)) + '/' + f(q.alt.v[g]) + ' ' + TASK_TXT[q.alt.k] + ')' : '') + (q.lo && g === 1 ? (val(u, 'lo') ? ' · ✓ ferita grave' : ' · sopravvivere con meno di metà vita') : '');
    return (g ? '⭐ Veterano · ' : '') + (g ? '🌟 Élite: ' : '⭐ Veterano: ') + age + '/' + need + ' giri · ' + main;
  };
  DM.gradeOf = u => u && u.gr ? DM.GRADES[u.gr - 1] : null;
  const stat0 = DM.stat;
  DM.stat = function (G, u) {
    const r = stat0.apply(this, arguments);
    if (!u.gr || !r || !(r[0] > 0)) return r;
    const out = r.slice(); out[0] = Math.round(r[0] * DM.GRADES[u.gr - 1].f);
    return out;
  };

  // Caccia e Bombardiere: si comprano e nascono solo nell'Aeroporto (base), poi vanno dove vogliono, come l'Elicottero
  // (17 dicembre: tolto il ritorno all'Aeroporto a fine turno)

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
    k(c, col) {   // il Meccanico: la chiave inglese
      c.save(); c.rotate(-.75);
      c.fillRect(-.09, -.2, .18, .78);
      c.beginPath(); c.arc(0, -.36, .27, 0, 7); c.fill();
      c.fillStyle = col; c.fillRect(-.1, -.66, .2, .3);
      c.restore();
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
    v(c, col) {   // la corvetta: piccola e affilata, un cannone
      c.beginPath(); c.moveTo(-.66, -.08); c.lineTo(.5, -.08); c.lineTo(.72, .06); c.lineTo(.5, .22); c.lineTo(-.6, .22); c.closePath(); c.fill();
      c.fillRect(-.2, -.3, .3, .22); c.lineWidth = .07; c.beginPath(); c.moveTo(.1, -.2); c.lineTo(.42, -.28); c.stroke();
    },
    q(c, col) {   // la corazzata: lunga, due torri coi cannoni
      c.beginPath(); c.moveTo(-.78, -.06); c.lineTo(.6, -.06); c.lineTo(.8, .1); c.lineTo(.6, .26); c.lineTo(-.72, .26); c.closePath(); c.fill();
      c.fillRect(-.12, -.34, .26, .3);
      [[-.5, -.06], [.36, -.06]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, .12, Math.PI, 0); c.fill(); });
      c.lineWidth = .08; c.beginPath(); c.moveTo(-.5, -.12); c.lineTo(-.82, -.2); c.moveTo(.36, -.12); c.lineTo(.7, -.2); c.stroke();
    },
    p(c, col) {   // la portaerei: il ponte piatto con la pista
      c.beginPath(); c.moveTo(-.8, -.2); c.lineTo(.66, -.2); c.lineTo(.82, .04); c.lineTo(.66, .28); c.lineTo(-.8, .28); c.closePath(); c.fill();
      c.fillRect(.24, -.44, .2, .26);
      c.strokeStyle = col; c.lineWidth = .04; c.setLineDash([.1, .08]); c.beginPath(); c.moveTo(-.7, .04); c.lineTo(.6, .04); c.stroke(); c.setLineDash([]);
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
    if (G.units.filter(u => u.o === o && T()[u.t] && T()[u.t].veh && u.t !== 'C').length >= 3) last.push('k');   // tanti mezzi: un Meccanico
    if (lvl === 2) last.push('H');
    if (lvl === 2 && air) last.push('b');
    const wants = [...new Set(first.concat(L.wants.slice(0, 2), last, L.wants.slice(2)))];
    return Object.assign({}, L, { wants });
  };
})(globalThis.DM = globalThis.DM || {});
