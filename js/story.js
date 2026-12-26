// Damamondo – 📜 la Storia (🧪 Laboratorio): il racconto della partita, scritto come un libro di storia.
// Niente intelligenza artificiale: frasi già pronte e variate, solo cose successe davvero nella partita.
// Il registro: alla fine di ogni turno (e quando la partita finisce) si guarda cosa è cambiato rispetto a prima
// (città nuove, conquistate, distrutte; capitali; stati sconfitti; guerre, paci e alleanze; battaglie con tante perdite).
// Gli episodi: gli assedi (truppe nemiche intorno a una città per almeno 2 mesi), le città che resistono, le
// riconquiste, le ritirate dopo una battaglia persa (verso dove: montagne, paludi, oltre il fiume, una città).
// Gli eroi: una truppa che abbatte tante truppe nemiche, che prende una capitale o che difende da sola una città assediata
// riceve un nome (secondo l'epoca: «il soldato Marco Bellini», «il legionario Gaio Valerio»; i mezzi un nome di battaglia,
// «il carrarmato «Tuono»») e entra nella Storia; se poi cade, la Storia lo dice. u.hn = il nome dell'eroe.
// Il racconto: in ordine di tempo, a capitoli (uno per anno). Ogni frase ha il suo tipo (guerre, battaglie, città…) e gli stati
// di cui parla: servono ai filtri della finestra 📜 (DM.storyBook). Il tempo: 1 giro = mezzo mese, si comincia a marzo dell'anno 1.
// Nella partita: G.story = { ev: eventi, nm: nomi delle città, sn: com'era alla fine dell'ultimo controllo, hot: guerre senza dichiarazione,
//   own: chi ha avuto ogni città, sg: gli assedi in corso, rt: le battaglie appena perse (per le ritirate) }.
// Nessun DOM qui.
(function (DM) {
  'use strict';
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const ORD = ['primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto', 'settimo', 'ottavo', 'nono', 'decimo'];
  const CITY = ['cap', 'citta'];
  DM.STORY_LOSS = 3;   // una battaglia entra nella Storia da 3 truppe perse in un turno
  DM.STORY_SIEGE = 4;  // un assedio: truppe nemiche intorno a una città per almeno 4 giri (2 mesi)
  DM.STORY_HERO = 5;   // un eroe: almeno 5 truppe nemiche abbattute
  const SIEGE_R = 2.5; // quanto vicino alla città (almeno 3 truppe nemiche, più di quelle che la difendono)

  // ---- il tempo ----
  DM.storyDate = r => { const h = Math.max(0, r - 1), m0 = 2 + Math.floor(h / 2); return { half: h % 2, m: m0 % 12, y: 1 + Math.floor(m0 / 12) }; };
  DM.storyDateText = r => {
    const d = DM.storyDate(r);
    return (d.half ? 'nella seconda metà di ' : 'nella prima metà di ') + MESI[d.m] + (d.y <= ORD.length ? ' del ' + ORD[d.y - 1] + ' anno' : ' dell’anno ' + d.y);
  };
  const shortDate = r => { const d = DM.storyDate(r); return (d.half ? 'nella seconda metà di ' : 'nella prima metà di ') + MESI[d.m]; };
  const yearTitle = y => y <= ORD.length ? 'Il ' + ORD[y - 1] + ' anno' : 'L’anno ' + y;

  // ---- i nomi delle città (se il giocatore non ne ha dato uno) ----
  const A1 = ['Alta', 'Bella', 'Rocca', 'Monte', 'Valle', 'Fonte', 'Castel', 'Borgo', 'Pian', 'Serra', 'Torre', 'Villa', 'Pietra', 'Colle'];
  const A2 = ['valle', 'fiore', 'bruna', 'chiara', 'fosco', 'verde', 'luce', 'sole', 'vento', 'ferro', 'rosa', 'mare', 'nera', 'lupo', 'quercia', 'stella'];
  const PORT = ['Porto Ventoso', 'Porto Azzurro', 'Porto Sereno', 'Porto Antico', 'Porto Nuovo', 'Porto Lungo', 'Porto Chiaro', 'Porto Salvo'];
  const hash = (a, b) => { let h = (a * 2654435761 + b * 40503) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
  const coast = (G, s) => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = DM.bAt(G, s.x + Math.cos(a), s.y + Math.sin(a)); if (b && DM.WATER.includes(b)) return true; } return false; };
  function genName(G, s) {
    const lg = DM.lgCity ? DM.lgCity(G, s) : '';   // 🧪 👑 Regni: nella lingua del popolo (js/lingue.js)
    if (lg) return lg;
    const used = new Set(Object.values(G.story.nm).concat(G.sites.map(z => z.name).filter(Boolean)));
    for (let t = 0; t < 60; t++) {
      const h = hash(G.seed * 31 + s.id, t);
      const n = coast(G, s) && t < 30 ? PORT[h % PORT.length] : A1[h % A1.length] + A2[(h >>> 8) % A2.length];
      if (!used.has(n) && n.toLowerCase().slice(0, 4) !== n.toLowerCase().slice(-4)) return n;
    }
    return 'Città ' + s.id;
  }
  const siteName = (G, s) => s.name || G.story.nm[s.id] || (G.story.nm[s.id] = genName(G, s));

  // ---- il registro ----
  DM.storySetup = function (G) {
    if (G.zb || G.scen || G.bat) return;
    G.story = { ev: [], nm: {}, sn: null, hot: [], own: {}, sg: {}, rt: [], he: {} };
  };
  const pair = (a, b) => a < b ? a + '-' + b : b + '-' + a;
  const snap = G => ({
    s: G.sites.filter(s => CITY.includes(s.k)).map(s => [s.id, s.o, s.k, siteName(G, s)]),
    out: G.players.map(q => !!(q && q.out)),
    al: G.players.map((q, o) => (G.al && G.al[o]) || 0),
    dw: (G.dw || []).map(w => w.a + '>' + w.b),
    u: G.players.map((q, o) => G.units.filter(v => v.o === o).length),
    up: G.units.filter(v => !v.carried).map(v => [v.id, v.o, Math.round(v.x * 10) / 10, Math.round(v.y * 10) / 10])
  });
  // due stati nemici: non alleati e (con 🧪 Guerra e pace) in guerra
  const isReb = (G, o) => !!(G.players[o] && G.players[o].reb);   // (🧪 👑 Regni: i ribelli non sono uno stato in guerra)
  const foes = (G, a, b) => a !== b && a >= 0 && b >= 0 && !isReb(G, a) && !isReb(G, b) && !(DM.allied && DM.allied(G, a, b)) && !(G.dip && DM.noWar && DM.noWar(G, a, b));
  const months = g => { const m = Math.max(1, Math.round(g / 2)); return g >= 24 ? 'più di un anno' : m === 1 ? 'un mese' : m + ' mesi'; };
  const push = (G, e) => { e.r = G.round; G.story.ev.push(e); return e; };
  // una guerra senza dichiarazione (senza 🧪 Guerra e pace): comincia al primo colpo tra due stati
  function hostile(G, a, b) {
    const S = G.story;
    if (!S || G.dip || a === b || a < 0 || b < 0 || G.phase === 'over' || (DM.allied && DM.allied(G, a, b))) return;
    if ((G.players[a] && G.players[a].out) || (G.players[b] && G.players[b].out)) return;   // (il colpo che ha finito uno stato non apre una guerra nuova)
    if (S.hot.includes(pair(a, b))) return;
    S.hot.push(pair(a, b));
    push(G, { k: 'war', a, b });
  }
  const cool = (G, a, b) => { const S = G.story; S.hot = S.hot.filter(p => p !== pair(a, b)); };
  // ---- gli eroi ----
  const NAMES = {
    normale: [['Marco', 'Luca', 'Andrea', 'Paolo', 'Davide', 'Matteo', 'Simone', 'Giorgio', 'Stefano', 'Roberto', 'Fabio', 'Alessandro', 'Pietro', 'Tommaso'],
      ['Bellini', 'Ferri', 'Galli', 'Conti', 'Rinaldi', 'Marchetti', 'Serra', 'Neri', 'Caruso', 'Fabbri', 'Testa', 'Villa', 'Monti', 'Sala']],
    antica: [['Gaio', 'Lucio', 'Marco', 'Quinto', 'Tito', 'Publio', 'Aulo', 'Servio', 'Gneo', 'Decimo'],
      ['Valerio', 'Cornelio', 'Fabio', 'Claudio', 'Emilio', 'Sempronio', 'Licinio', 'Fulvio', 'Manlio', 'Postumio']],
    medioevo: [['Corrado', 'Ugolino', 'Bonifacio', 'Arnolfo', 'Rinaldo', 'Ildebrando', 'Folco', 'Bernardo', 'Guido', 'Ruggero', 'Aldobrando', 'Gualtiero', 'Oddone', 'Tancredi'], null],
    polvere: [['Giovanni', 'Carlo', 'Luigi', 'Giuseppe', 'Antonio', 'Vittorio', 'Federico', 'Alberto', 'Enrico', 'Lorenzo', 'Gaspare', 'Ignazio'],
      ['Moretti', 'Ferraris', 'Cattaneo', 'Barbieri', 'Fontana', 'Mancini', 'Bassi', 'Colombo', 'Gatti', 'Riva']]
  };
  const PEOPLE = { normale: 'SIDk', classico: 'S', antica: 'SFLK', medioevo: 'SFKMOY', polvere: 'SRKD' };
  const BATTLE = ['Tuono', 'Tempesta', 'Saetta', 'Ardita', 'Indomita', 'Audace', 'Fortuna', 'Vittoria', 'Valorosa', 'Fulmine', 'Uragano', 'Leone'];
  const FEM = /^(nave|corvetta|corazzata|portaerei|contraerea|trireme|catapulta|torre|cocca|fregata|mongolfiera|grande bombarda|balestra)/;
  const defArt = w => FEM.test(w) ? (/^[aeiou]/.test(w) ? 'l’' : 'la ') : /^[aeiou]/.test(w) ? 'l’' : /^(s[^aeiou]|z|gn|ps|x)/.test(w) ? 'lo ' : 'il ';
  const heroWord = t => String(DM.TROOPS[t] ? DM.TROOPS[t].name : 'truppa').toLowerCase();
  // il nome di un eroe: «il soldato Marco Bellini», «il carrarmato «Tuono»»
  function heroName(G, u) {
    const S = G.story, mode = DM.mode === 'classico' ? 'normale' : DM.mode, used = new Set(Object.values(S.he).map(h => h.n));
    const people = (PEOPLE[DM.mode] || 'S').includes(u.t), N = NAMES[mode] || NAMES.normale;
    const w = heroWord(u.t);
    let n = '';
    for (let t = 0; t < 40 && (!n || used.has(defArt(w) + w + ' ' + n)); t++) {
      const h = hash(G.seed * 7 + u.id, t + 3);
      const lg = DM.lgHero ? DM.lgHero(G, u.o, people, h) : '';   // 🧪 👑 Regni: nella lingua del popolo (js/lingue.js)
      n = lg || (!people ? '«' + BATTLE[h % BATTLE.length] + '»' : N[0][h % N[0].length] + (N[1] ? ' ' + N[1][(h >>> 8) % N[1].length] : ' da ' + genPlace(h)));
    }
    return defArt(w) + w + ' ' + n;
  }
  const genPlace = h => A1[(h >>> 4) % A1.length] + A2[(h >>> 12) % A2.length];
  DM.storyHeroName = heroName;
  // ✏️ il nome dato dal giocatore (deciso il 26 dicembre): solo a navi, mezzi, macchine, aerei e animali che sono eroi, Veterani o Élite.
  // Le persone tengono il nome che hanno. u.hn = l'eroe («il carrarmato «Tuono»»); u.nk = il nome di chi non è (ancora) un eroe.
  DM.isPersonTroop = t => (PEOPLE[DM.mode] || 'S').includes(t);
  DM.unitNick = u => { const m = u && u.hn ? /«(.+)»$/.exec(u.hn) : null; return m ? m[1] : (u && u.nk) || ''; };
  DM.canNameUnit = (G, u) => !!(u && G.units.includes(u) && u.o === G.p && G.phase === 'play' && DM.TROOPS[u.t] && !DM.isPersonTroop(u.t) && (u.hn || u.gr));
  DM.nameUnit = function (G, u, name) {
    if (!DM.canNameUnit(G, u)) return 'Puoi dare un nome solo alle tue navi, ai mezzi, alle macchine e agli aerei che sono eroi, Veterani o Élite.';
    const raw = String(name == null ? '' : name).trim(), w = heroWord(u.t);
    if (!raw && !u.hn) { delete u.nk; return 'Nome tolto.'; }
    const n = DM.cleanName(raw).replace(/[«»]/g, '').trim();
    if (!n) return 'Questo nome non va bene: scegline un altro.';
    if (G.units.some(v => v !== u && v.o === u.o && DM.unitNick(v).toLowerCase() === n.toLowerCase())) return 'C’è già una tua truppa con questo nome.';
    if (u.hn) {   // l'eroe cambia nome anche nella Storia
      const old = u.hn, S = G.story;
      u.hn = defArt(w) + w + ' «' + n + '»';
      if (S && S.he && S.he[u.id]) S.he[u.id].n = u.hn;
      if (S && S.ev) S.ev.forEach(e => { if (e.h === old && e.a === u.o) e.h = u.hn; });
    } else u.nk = n;
    const s = defArt(w) + w; return s.charAt(0).toUpperCase() + s.slice(1) + ' ora si chiama «' + n + '».';
  };
  function makeHero(G, u, e) {
    const S = G.story;
    if (!u || u.hn) return false;
    const hl = u.nk ? defArt(heroWord(u.t)) + heroWord(u.t) + ' «' + u.nk + '»' : heroName(G, u);   // (se ha già un nome dato dal giocatore, tiene quello)
    u.hn = hl; delete u.nk;
    const T0 = DM.TROOPS[u.t] || {};
    S.he[u.id] = { n: hl, o: u.o, r: G.round, c: T0.sea ? 's' : T0.air ? 'a' : '', f: FEM.test(heroWord(u.t)) ? 1 : 0 };   // c: nave o aereo; f: femminile («la nave»)
    push(G, Object.assign({ k: 'hero', a: u.o, h: hl }, e));
    return true;
  }
  // il posto di una battaglia: la città più vicina, se no il fiume o il bioma («di Altavalle», «del fiume», «delle montagne»)
  const PLACE = { M: 'delle montagne', A: 'delle montagne', L: 'della palude', G: 'della giungla', D: 'del deserto', T: 'della tundra', H: 'dei ghiacci', I: 'dei ghiacci', S: 'del mare', F: 'del fiume', P: 'della pianura', V: 'del vulcano', Z: 'del vulcano' };
  function placeName(G, x, y) {
    const c = G.sites.filter(z => CITY.includes(z.k) && Math.hypot(z.x - x, z.y - y) <= 5).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
    if (c) return 'di ' + siteName(G, c);
    for (let i = 0; i < 8; i++) for (const r of [1, 1.5]) if (DM.bAt(G, x + Math.cos(i * Math.PI / 4) * r, y + Math.sin(i * Math.PI / 4) * r) === 'F') return 'del fiume';
    return PLACE[DM.bAt(G, x, y)] || 'della pianura';
  }
  // una ritirata: almeno 2 truppe che erano vicino alla battaglia persa ora sono lontane; verso dove
  function retreats(G, who, was, now) {
    const S = G.story, at = new Map(now.up.map(q => [q[0], q]));
    S.rt = S.rt.filter(b => G.round - b.r <= 2);
    S.rt.filter(b => b.b === who).forEach(b => {
      const near = was.up.filter(q => q[1] === who && Math.hypot(q[2] - b.x, q[3] - b.y) <= 4 && at.has(q[0]));
      if (near.length < 2) return;
      const after = near.map(q => at.get(q[0])), d0 = near.reduce((t, q) => t + Math.hypot(q[2] - b.x, q[3] - b.y), 0) / near.length;
      const d1 = after.reduce((t, q) => t + Math.hypot(q[2] - b.x, q[3] - b.y), 0) / after.length;
      if (d1 - d0 < 2.5 || after.filter(q => Math.hypot(q[2] - b.x, q[3] - b.y) <= 3).length > after.length / 3) return;
      const mx = q => q.reduce((t, z) => t + z[2], 0) / q.length, my = q => q.reduce((t, z) => t + z[3], 0) / q.length;
      const x0 = mx(near), y0 = my(near), x1 = mx(after), y1 = my(after);
      let to = '';
      const city = G.sites.filter(z => z.o === who && CITY.includes(z.k) && Math.hypot(z.x - x1, z.y - y1) <= 3).sort((p, q) => Math.hypot(p.x - x1, p.y - y1) - Math.hypot(q.x - x1, q.y - y1))[0];
      let river = false;
      if (!DM.WATER.includes(DM.bAt(G, x0, y0) || 'S') && !DM.WATER.includes(DM.bAt(G, x1, y1) || 'S')) for (let i = 1; i < 12; i++) if (DM.bAt(G, x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12) === 'F') river = true;
      const bm = DM.bAt(G, x1, y1);
      if (city) to = 'a ' + siteName(G, city);
      else if (river) to = 'oltre il fiume';
      else to = { M: 'verso le montagne', A: 'verso le montagne', L: 'nelle paludi', G: 'nella giungla', D: 'nel deserto', T: 'nella tundra', H: 'tra i ghiacci' }[bm] || '';
      push(G, { k: 'retreat', a: b.a, b: who, to });
      b.done = 1;
    });
    S.rt = S.rt.filter(b => !b.done && b.b !== who);
  }
  // gli assedi: truppe nemiche intorno a una città giro dopo giro
  // la Storia racconta solo quello che tutti possono vedere: una truppa nascosta a p (un Sottomarino) non conta
  const secret = (G, id, p) => { const u = DM.hiddenFrom && G.units.find(v => v.id === id); return !!(u && DM.hiddenFrom(G, u, p)); };
  function sieges(G, now) {
    const S = G.story;
    now.s.forEach(z => {
      const c = G.sites.find(q => q.id === z[0]);
      if (!c) return;
      const cnt = {};
      now.up.forEach(q => { if (foes(G, q[1], z[1]) && Math.hypot(q[2] - c.x, q[3] - c.y) <= SIEGE_R && !secret(G, q[0], z[1])) cnt[q[1]] = (cnt[q[1]] || 0) + 1; });
      const def = now.up.filter(q => (q[1] === z[1] || (DM.allied && DM.allied(G, q[1], z[1]))) && Math.hypot(q[2] - c.x, q[3] - c.y) <= SIEGE_R && !now.out.some((x, o) => !x && o !== z[1] && foes(G, o, z[1]) && secret(G, q[0], o))).length;
      const best = Object.keys(cnt).map(Number).filter(o => cnt[o] >= 3 && cnt[o] > def).sort((p, q) => cnt[q] - cnt[p])[0];
      let sg = S.sg[z[0]];
      if (best !== undefined) {
        if (!sg || (sg.a !== best && !cnt[sg.a])) sg = S.sg[z[0]] = { a: best, b: z[1], r0: G.round, last: G.round };
        sg.last = G.round;
        if (!sg.said && sg.last - sg.r0 >= DM.STORY_SIEGE) { sg.said = 1; const e = push(G, { k: 'siege', a: sg.a, b: z[1], n: z[3] }); if (S.ev.some(q => q !== e && q.k === 'siege' && q.n === z[3])) e.ag = 1; }
      } else if (sg && G.round - sg.last >= 2) {   // gli assedianti se ne sono andati: la città ha resistito
        if (sg.said && !now.out[sg.b]) {
          push(G, { k: 'held', a: sg.a, b: sg.b, n: z[3], g: sg.last - sg.r0 });
          const def = G.units.filter(v => !v.carried && v.o === sg.b && Math.hypot(v.x - c.x, v.y - c.y) <= SIEGE_R && !secret(G, v.id, sg.a));
          if (def.length === 1) makeHero(G, def[0], { w: 'def', n: z[3] }) || push(G, { k: 'hero', w: 'def', a: sg.b, h: def[0].hn, n: z[3], ag: 1 });
        }
        delete S.sg[z[0]];
      }
    });
    Object.keys(S.sg).forEach(id => { if (!now.s.some(z => String(z[0]) === id)) delete S.sg[id]; });
  }
  // cosa è cambiato da prima; who = chi stava giocando (-1: è successo tra un turno e l'altro)
  DM.storyPush = (G, e) => G.story && G.story.ev ? push(G, e) : null;   // (🧪 👑 Regni: le città abbandonate e rinate)
  DM.storyCheck = function (G, who) {
    const S = G.story;
    if (!S || (G.phase !== 'play' && G.phase !== 'over')) return;
    const now = snap(G), was = S.sn;
    S.sn = now;
    if (!was) {   // all'inizio: gli stati e le loro capitali
      push(G, { k: 'start', st: now.s.filter(z => z[2] === 'cap').map(z => [z[1], z[3]]) });
      if (!S.own) Object.assign(S, { own: {}, sg: {}, rt: [] });
      if (!S.he) S.he = {};
      now.s.forEach(z => { S.own[z[0]] = [z[1]]; });
      now.dw.forEach(k => { const [a, b] = k.split('>').map(Number); push(G, { k: 'war', a, b, d: 1 }); });   // (🧪 Guerra e pace: i bot la dichiarano subito)
      return;
    }
    const old = new Map(was.s.map(z => [z[0], z])), cur = new Map(now.s.map(z => [z[0], z]));
    // le guerre dichiarate e le paci (🧪 Guerra e pace)
    now.dw.filter(k => !was.dw.includes(k)).forEach(k => { const [a, b] = k.split('>').map(Number); push(G, { k: 'war', a, b, d: 1 }); });
    // le alleanze nuove e quelle finite
    const teams = al => { const T = {}; al.forEach((t, o) => { if (t) (T[t] = T[t] || []).push(o); }); return Object.values(T).filter(t => t.length > 1); };
    const together = (al, a, b) => al[a] && al[a] === al[b];
    teams(now.al).forEach(t => { if (t.some((a, i) => t.some((b, j) => j > i && !together(was.al, a, b)))) { push(G, { k: 'ally', os: t }); t.forEach(a => t.forEach(b => { if (a < b) cool(G, a, b); })); } });
    was.al.forEach((t, a) => { if (!t) return; was.al.forEach((t2, b) => { if (a < b && t2 === t && !together(now.al, a, b) && !now.out[a] && !now.out[b]) push(G, { k: 'leave', a: now.al[a] ? b : a, b: now.al[a] ? a : b }); }); });
    was.dw.filter(k => !now.dw.includes(k)).forEach(k => { const [a, b] = k.split('>').map(Number); if (!now.out[a] && !now.out[b] && !together(now.al, a, b)) push(G, { k: 'peace', a, b }); });
    // le città: fondate, conquistate, distrutte; le capitali
    now.s.forEach(z => {
      const o = old.get(z[0]);
      if (!o) { S.own[z[0]] = [z[1]]; if (z[2] !== 'cap' || was.s.some(q => q[1] === z[1])) push(G, { k: 'found', a: z[1], n: z[3] }); return; }
      if (o[1] !== z[1] && isReb(G, z[1])) push(G, { k: 'indip', a: z[1], b: o[1], n: z[3] });   // 🧪 👑 Regni: la città ribelle
      else if (o[1] !== z[1]) {
        if (!G.dip) hostile(G, z[1], o[1]);
        const e = push(G, { k: 'take', a: z[1], b: o[1], n: z[3], cap: o[2] === 'cap' }), had = S.own[z[0]] || [];
        if (e.cap) {   // chi ha preso la capitale: la truppa più vicina
          const c = G.sites.find(q => q.id === z[0]), by = c && G.units.filter(v => !v.carried && v.o === z[1] && Math.hypot(v.x - c.x, v.y - c.y) <= 3 && !secret(G, v.id, o[1])).sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y))[0];
          if (by) makeHero(G, by, { w: 'cap', n: z[3] }) || push(G, { k: 'hero', w: 'cap', a: z[1], h: by.hn, n: z[3], ag: 1 });
        }
        if (had.includes(z[1])) e.re = 1;   // era già sua: una riconquista
        const sg = S.sg[z[0]];
        if (sg && sg.a === z[1] && sg.last - sg.r0 >= DM.STORY_SIEGE) e.sg = G.round - sg.r0;   // cadde dopo un assedio
        delete S.sg[z[0]];
      }
      S.own[z[0]] = (S.own[z[0]] || []).filter(q => q !== z[1]).concat([z[1]]);
      if (o[1] !== z[1]) return;
      if (o[2] !== 'cap' && z[2] === 'cap') push(G, { k: 'newcap', a: z[1], n: z[3] });
    });
    was.s.forEach(o => { if (!cur.has(o[0]) && !now.out[o[1]]) { const a = who >= 0 && who !== o[1] ? who : -1; if (a >= 0) hostile(G, a, o[1]); push(G, { k: 'raze', a, b: o[1], n: o[3] }); } });
    // le battaglie: chi ha perso tante truppe nel turno di un altro
    if (who >= 0) now.u.forEach((n, o) => {
      const d = (was.u[o] || 0) - n;
      if (o !== who && d >= DM.STORY_LOSS && !now.out[o]) {
        hostile(G, who, o);
        const e = push(G, { k: 'loss', a: who, b: o, n: d });
        // dove: in mezzo alle truppe perse (il nome della battaglia; e per vedere se le altre poi si ritirano)
        const ids = new Set(now.up.map(q => q[0])), lost = (was.up || []).filter(q => q[1] === o && !ids.has(q[0]));
        if (lost.length) {
          const x = lost.reduce((t, q) => t + q[2], 0) / lost.length, y = lost.reduce((t, q) => t + q[3], 0) / lost.length;
          e.pl = placeName(G, x, y);
          S.rt.push({ a: who, b: o, x, y, r: G.round });
        }
      }
    });
    // le ritirate: nel suo turno, chi ha appena perso una battaglia porta via le truppe rimaste lì vicino
    if (who >= 0 && was.up) retreats(G, who, was, now);
    sieges(G, now);
    // gli stati sconfitti
    now.out.forEach((x, o) => { if (x && !was.out[o]) { const by = [...S.ev].reverse().find(e => (e.k === 'take' || e.k === 'loss' || e.k === 'raze') && e.b === o && e.a >= 0); push(G, { k: 'out', b: o, a: by ? by.a : who >= 0 && who !== o ? who : -1 }); S.hot = S.hot.filter(p => !p.split('-').map(Number).includes(o)); } });
    // la fine
    // gli eroi caduti
    if (S.he) Object.keys(S.he).forEach(id => {
      const h = S.he[id];
      if (h.x || G.units.some(v => String(v.id) === id)) return;
      h.x = 1;
      if (!now.out[h.o]) push(G, { k: 'fall', a: h.o, h: h.n, c: h.c || '', f: h.f || 0 });
    });
    if (G.phase === 'over' && !S.ev.some(e => e.k === 'win')) push(G, { k: 'win', a: G.winner, ws: G.winners ? G.winners.slice() : null });
  };

  // ---- quando si controlla: alla fine di ogni turno, quando la partita finisce; i colpi aprono le guerre ----
  const endTurn0 = DM.endTurn;
  DM.endTurn = function (G) {
    if (!G.story) return endTurn0.apply(this, arguments);
    DM.storyCheck(G, G.p);
    const r = endTurn0.apply(this, arguments);
    DM.storyCheck(G, -1);
    return r;
  };
  // appena tutte le Capitali sono al loro posto comincia la storia
  const place0 = DM.placeCapital;
  DM.placeCapital = function (G) {
    const r = place0.apply(this, arguments);
    if (G.story && !G.story.sn && G.phase === 'play') DM.storyCheck(G, -1);
    return r;
  };
  const endGame0 = DM.endGame;
  DM.endGame = function (G) {
    const who = G.p, r = endGame0.apply(this, arguments);
    if (G.story) DM.storyCheck(G, who);
    return r;
  };
  const shoot0 = DM.shootAt;
  DM.shootAt = function (G, u, tg) {
    const S = G.story, foes0 = S && u ? G.units.filter(v => v.o !== u.o).map(v => v.id) : null;
    const n = G.shots, r = shoot0.apply(this, arguments);
    if (G.story && G.shots > n && tg) { const o = tg.type === 'units' ? tg.lead.o : tg.type === 'site' ? tg.s.o : tg.type === 'bridge' ? tg.b.o : tg.w ? tg.w.o : -1; hostile(G, G.p, o); }
    if (S && foes0 && G.shots > n && G.units.includes(u)) {   // le truppe abbattute da u: tante, ed è un eroe
      const ids = new Set(G.units.map(v => v.id)), k = foes0.filter(id => !ids.has(id)).length;
      if (k) { u.kl = (u.kl || 0) + k; if (u.kl >= DM.STORY_HERO && !u.hn && G.phase === 'play' && S.sn) makeHero(G, u, { w: 'kills', n: u.kl }); }
    }
    return r;
  };
  const bomb0 = DM.launchBombAt;
  DM.launchBombAt = function (G, site, k, tg, x, y) {
    const os = G.story && DM.bombOwners ? [...new Set(DM.bombOwners(G, site, k, tg, x, y))] : [], n = G.shots, r = bomb0.apply(this, arguments);
    if (G.story && G.shots > n) os.forEach(o => hostile(G, site.o, o));
    return r;
  };

  // ---- il racconto ----
  const pick = (L, i, r) => L[hash(i + 7, r + 3) % L.length];
  const and = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
  const low = t => t.charAt(0).toLowerCase() + t.slice(1);
  const up = t => t.charAt(0).toUpperCase() + t.slice(1);
  // le frasi: {A} e {B} sono gli stati, {N} la città, {n} il numero. Una frase che comincia con un nome non si cambia mai.
  const T = {
    start1: ['All’inizio c’era un solo stato: {L}.'],
    start: ['Sulla mappa nacquero {n} stati: {L}.', 'Tutto cominciò con {n} stati: {L}.', 'In principio i regni erano {n}: {L}.'],
    found: ['{A} fondò la città di {N}.', '{A} costruì una nuova città, {N}.', 'Nacque {N}, nuova città di {A}.', 'Sulle terre di {A} sorse una nuova città: {N}.'],
    warD: ['{A} dichiarò guerra a {B}: cominciava {W}.', '{A} ruppe la pace e dichiarò guerra a {B}: scoppiava {W}.', 'Fu {A} a dichiarare guerra a {B}: cominciava {W}.'],
    warAll: ['{A} dichiarò guerra a tutti: {B}.'],
    war: ['{A} attaccò {B}: cominciava {W}.', 'Senza preavviso, {A} attaccò {B}: scoppiava {W}.', 'Le truppe di {A} aprirono il fuoco su {B}: era cominciata {W}.'],
    take: ['{A} conquistò {N}, che era di {B}.', '{N} cadde nelle mani di {A}.', 'Le truppe di {A} entrarono a {N}, strappandola a {B}.'],
    takeN: ['{A} conquistò {N}, che erano di {B}.', 'Le città di {N} caddero nelle mani di {A}.'],
    takeCap: ['{A} conquistò {N}, la capitale di {B}!', 'Cadde {N}, la capitale di {B}: l’aveva presa {A}.', 'Il colpo più duro per {B}: {A} prese la sua capitale, {N}.'],
    newcap: ['{A} spostò la capitale a {N}.', '{N} divenne la nuova capitale di {A}.'],
    raze: ['{A} rase al suolo {N}, città di {B}.', '{N}, città di {B}, fu distrutta da {A}.'],
    raze0: ['{N}, città di {B}, andò distrutta.'],
    aband: ['{A} distrusse il Municipio di {N}: la città, di {B}, rimase abbandonata.', 'Il Municipio di {N} crollò sotto i colpi di {A}: la città restò vuota e abbandonata.'],
    indip: ['{N} si ribellò a {B} e diventò indipendente.', 'La gente di {N} cacciò i governanti di {B}: la città diventò indipendente.'],
    aband0: ['Il Municipio di {N} crollò: la città di {B} rimase abbandonata.'],
    gov: ['{A} cambiò governo: {G}.', 'Un governo nuovo per {A}: {G}.'],
    elezY: ['{A} andò al voto, e il governo vinse le elezioni.', 'Elezioni in {A}: il governo fu confermato.'],
    elezN: ['{A} andò al voto, e il governo perse le elezioni.', 'Elezioni in {A}: il popolo era scontento e il governo ne uscì debole.'],
    coup: ['Colpo di stato in {A}! Il nuovo governo: {G}.', 'I Nobili di {A} presero il potere con un colpo di stato. Il nuovo governo: {G}.'],
    reborn: ['{A} costruì un Municipio nuovo a {N}: la città rinacque.', '{N} rinacque: {A} le diede un Municipio nuovo.'],
    lossN: ['{A} vinse {W}: {B} perse {n} truppe.', 'Fu {W}: {B} perse {n} truppe contro {A}.', 'Ci fu {W}, e la vinse {A}: {B} perse {n} truppe.'],
    lossBigN: ['Ci fu {W}, terribile: {A} distrusse ben {n} truppe di {B}.', 'Fu {W}, una strage: {B} perse {n} truppe contro {A}.'],
    loss: ['In una battaglia {A} distrusse {n} truppe di {B}.', '{B} perse {n} truppe contro {A}.', 'Le truppe di {A} ebbero la meglio: {B} ne perse {n}.'],
    lossBig: ['Ci fu una battaglia terribile: {A} distrusse ben {n} truppe di {B}.', 'Fu una strage: {B} perse {n} truppe contro {A}.'],
    out: ['{A} vinse {W}: di {B} non restava più niente.', 'Fu la fine per {B}: tutte le sue terre erano perdute, e {A} aveva vinto.'],
    out0: ['Fu la fine per {B}: non restava più niente del suo stato.', 'Lo stato di {B} scomparve dalla mappa.'],
    series: ['cominciò una lunga serie di {k} battaglie tra {A} e {B}, che durò fino {fine}: {B} perse {nb} truppe, {A} {na}.',
      'scoppiarono {k} battaglie tra {A} e {B}, una dopo l’altra, fino {fine}: alla fine {B} aveva perso {nb} truppe e {A} {na}.'],
    ally: ['{L} firmarono {P} e diventarono alleati.', '{L} decisero di combattere insieme e strinsero {P}.', '{L} strinsero {P}: ora erano alleati.'],
    leave: ['{A} uscì dall’alleanza con {B}.', 'L’alleanza tra {A} e {B} si ruppe: fu {A} ad andarsene.'],
    siege: ['Le truppe di {A} misero sotto assedio {N}, città di {B}.', 'Da settimane le truppe di {A} stringevano d’assedio {N}.', '{N}, città di {B}, era assediata dalle truppe di {A}.'],
    siege2: ['Ancora una volta {N} fu assediata dalle truppe di {A}.', 'Di nuovo {N} era sotto assedio: c’erano le truppe di {A}.'],
    held: ['{N} resistette: dopo {m} di assedio le truppe di {A} se ne andarono.', 'L’assedio di {N} finì: {B} aveva resistito per {m}.', '{N} non si arrese, e dopo {m} l’assedio di {A} fu tolto.'],
    takeSg: ['Dopo {m} di assedio, {N} cadde nelle mani di {A}.', '{N} resistette per {m}, poi si arrese a {A}.'],
    retake: ['{A} riconquistò {N}.', '{A} si riprese {N}, che era stata sua.', '{N} tornò a {A}.'],
    retreat: ['Dopo la sconfitta, le truppe di {B} si ritirarono {D}.', 'Le truppe di {B} ripiegarono {D}.', 'Battute, le truppe di {B} si ritirarono {D}.'],
    retreat0: ['Dopo la sconfitta, le truppe di {B} si ritirarono.', 'Battute, le truppe di {B} ripiegarono.'],
    heroKills: ['{H} di {A} si distinse in battaglia: abbatté {n} truppe nemiche.', 'Tra le truppe di {A} si fece un nome {H}, che abbatté {n} nemici.', '{H} di {A} entrò nella leggenda: {n} truppe nemiche abbattute.'],
    heroCap: ['Tra le truppe che presero {N} si distinse {H}.', '{N} fu presa grazie a {H}.'],
    heroDef: ['Il merito fu di {H} di {B}, l’unica truppa rimasta a difendere {N}.', 'A difendere {N} c’era solo {H} di {B}, e bastò.'],
    fall: ['In battaglia {A} perse {H}.', 'Cadde in battaglia {H} di {A}.'],
    fallS: ['{H} di {A} fu affondat{o}.', 'In battaglia {A} perse {H}, che andò a fondo.'],
    fallA: ['{H} di {A} fu abbattut{o}.', 'In battaglia {A} perse {H}, abbattut{o} dal nemico.'],
    // l'eroe cade subito dopo la frase che lo racconta: niente nome ripetuto
    soon: ['Ma poco dopo cadde in battaglia.', 'Ma la sua fortuna durò poco: cadde presto in battaglia.', 'Ma non sopravvisse a lungo: poco dopo cadde in battaglia.'],
    soonS: ['Ma poco dopo fu affondat{o}.', 'Ma la sua fortuna durò poco: andò presto a fondo.'],
    soonA: ['Ma poco dopo fu abbattut{o}.', 'Ma la sua fortuna durò poco: presto fu abbattut{o}.'],
    peace: ['{A} e {B} firmarono {P}: finiva {W}.', 'Finiva {W}: {A} e {B} firmarono {P}.', 'Dopo tanto combattere, {A} e {B} firmarono {P}.'],
    win: ['Restava un solo stato, {A}: la vittoria era sua.', 'Non restava nessun altro: la vittoria era di {A}.'],
    winAl: ['Restavano solo alleati: {L} vinsero insieme.']
  };
  const fill = (G, t, e) => t.replace(/\{A\}/g, G.names[e.a] || '').replace(/\{B\}/g, e.bs || G.names[e.b] || '').replace(/\{N\}/g, e.ns || e.n || '').replace(/\{n\}/g, e.n2 || e.n || '').replace(/\{L\}/g, e.L || '');
  const SAME = ['Intanto ', 'Nello stesso periodo ', 'Poco dopo ', ''];
  // il nome della guerra: un nome dato (G.story.wn) o la prima città presa o distrutta, o la capitale di chi è stato attaccato
  // (un nome già usato da un'altra guerra tra altri stati non si riusa; tra gli stessi due: «la seconda guerra di…»)
  function warName(G, w, from, seen) {
    const S = G.story, pk = pair(w.a, w.b);
    const free = n => !seen[n] || seen[n].pk === pk;
    const st = S.ev.find(e => e.k === 'start'), cap = o => { const z = st && st.st.find(q => q[0] === o); return z && 'La guerra di ' + z[1]; };
    const cand = S.ev.slice(from).filter(e => (e.k === 'take' || e.k === 'raze') && pair(e.a, e.b) === pk).map(e => 'La guerra di ' + e.n).concat([cap(w.b), cap(w.a)]);
    return cand.find(n => n && free(n)) || 'La guerra tra ' + G.names[w.a] + ' e ' + G.names[w.b];
  }
  // ---- il capitolo delle Regole (🧪: si legge nel menu Regole solo col Laboratorio acceso) ----
  DM.storyRulesHTML = function () {
    let an = 0;
    const art = (text, title) => `<p class="art"><b>T.${++an}</b> ${title ? `<b>${title}.</b> ` : ''}${text}</p>`;
    return '<section class="rule" id="regT"><h3>📜 La Storia 🧪</h3>' +
      art('C’è sempre quando il 🧪 Laboratorio è acceso, anche nel Multiplayer (col Laboratorio di chi crea la stanza), in Damamondo, nelle epoche e nel Classico. Non cambia le regole: racconta soltanto. Non c’è nello Zombie, nella Macchina del tempo, nella Battaglia e nell’Assedio (lì c’è già il loro racconto).', 'Che cos’è') +
      art('Il gioco scrive la partita come un libro di storia, solo con cose successe davvero: gli stati e le loro capitali, le città fondate, prese e distrutte, le guerre, le battaglie (da ' + DM.STORY_LOSS + ' truppe perse in un turno; tante di fila diventano «una lunga serie di battaglie»), gli assedi (truppe nemiche intorno a una città per almeno 2 mesi), le città che resistono, le riconquiste, le ritirate dopo una battaglia persa, le alleanze, le paci, chi viene sconfitto e chi vince. Racconta solo quello che tutti possono vedere sulla mappa: i Sottomarini nascosti e le mine non ci finiscono, così la storia non svela segreti (anche online, dove la leggono tutti).', 'Cosa racconta') +
      art('Un giro è mezzo mese: la partita comincia nella prima metà di marzo del primo anno, 6 giri sono una stagione e 24 un anno. Ogni anno è una tendina: toccala per aprirla o chiuderla (all’inizio è aperto l’ultimo).', 'Il tempo') +
      art('Si legge col bottone <b>📜</b> in alto, durante la partita, e alla fine con «📜 Leggi la storia della partita». Si salva insieme alla partita. In alto ci sono i filtri: guerre, battaglie, città, alleanze e paci, eroi (se ne possono accendere più di uno), e i fatti di uno stato solo.', 'Dove si legge') +
      art('La storia usa i nomi che dai al tuo stato e alle tue città (nella Capitale, sotto «Altro»). Le città senza nome ne ricevono uno inventato.', 'I nomi delle città') +
      art('Guerre, paci, alleanze e battaglie hanno un nome dato dal gioco («La guerra di Altavalle», «La pace di Roccasole», «Il patto di Fonteverde», «La battaglia del fiume»). Si cambia nella finestra 📜, riquadro «✏️ I nomi», nel proprio turno. Una guerra finita con uno stato eliminato la rinomina da solo chi l’ha vinta; una guerra in corso o finita con la pace si vota tra chi la combatte (i due stati e i loro alleati): chi propone conta come sì e il nome cambia se dice di sì più della metà (in due, tutti e due). Le paci e le alleanze le votano chi le ha firmate; una battaglia la rinomina da solo chi l’ha vinta. I bot e gli stati sconfitti non votano. Un nome nuovo lo sanno tutti.', 'I nomi di guerre, paci, alleanze e battaglie') +
      art('Una truppa che fa qualcosa di speciale diventa un eroe ed entra nella Storia: se abbatte almeno ' + DM.STORY_HERO + ' truppe nemiche, se è l’unica a difendere una città assediata che resiste, o se è la più vicina quando il suo stato prende una capitale. Riceve un nome a caso, secondo l’epoca: le persone un nome e un cognome («il soldato Marco Bellini», «il fante Corrado da Roccanera»), i mezzi un nome di battaglia («il carrarmato «Tuono»»). Il nome si vede toccando la truppa (⭐). Ai tuoi eroi che non sono persone (navi, mezzi, macchine, aerei, animali) puoi cambiarlo con ✏️ Nome, quando tocca a te. Se l’eroe viene abbattuto, la Storia racconta che è caduto. Non cambia niente nel gioco.', 'Gli eroi') +
      '</section>';
  };
  // ---- i nomi che danno i giocatori (guerre, paci, alleanze, battaglie): e.nm sull'evento ----
  DM.STORY_NAME_MAX = 40;
  DM.storyClean = function (t) {
    t = String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>&"`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, DM.STORY_NAME_MAX).trim();
    if (t && DM.chatClean && DM.chatClean(t).includes('★')) return '';
    return t;
  };
  // come si dice nel racconto un nome dato da un giocatore: «la Grande Guerra», «la guerra «Guerra delle Paludi»»…
  const ART = /^(il|lo|la|i|gli|le)\s|^l['’]/i;
  const WORD = { war: ['guerra', 'la '], peace: ['pace', 'la '], loss: ['battaglia', 'la '], ally: ['patto', 'il '] };
  function phrase(k, n) {
    if (ART.test(n)) return low(n);
    if (new RegExp('^' + WORD[k][0], 'i').test(n)) return WORD[k][1] + n;
    if (k === 'ally' && /^alleanza/i.test(n)) return 'l’' + n;
    return WORD[k][1] + WORD[k][0] + ' «' + n + '»';
  }
  const NTH = ['seconda', 'terza', 'quarta', 'quinta'];
  let lastNames = [];
  // chi può cambiare il nome dell'evento i: { alone: true } (decide da solo), { to: chi vota, need: quanti sì servono } o null
  // guerra finita con uno stato eliminato: chi ha vinto; se no (in corso, finita con la pace) votano le persone della
  // guerra (i due stati e i loro alleati); paci e alleanze: chi le ha firmate; battaglie: chi l'ha vinta. I bot non votano.
  DM.storyNameRight = function (G, i, o) {
    const S = G.story, e = S && S.ev[i];
    if (!e || !['war', 'peace', 'ally', 'loss'].includes(e.k)) return null;
    const alive = q => !!G.players[q] && !G.players[q].out, human = q => !(DM.isBot && DM.isBot(G, q));
    const me = q => q === o && alive(q) && human(q) ? { alone: true } : null;
    if (e.k === 'loss') return me(e.a);
    let P;
    if (e.k === 'war') {
      const pk = pair(e.a, e.b), end = S.ev.slice(i + 1).find(z => (z.k === 'out' && (z.b === e.a || z.b === e.b)) || (z.k === 'peace' && pair(z.a, z.b) === pk) || (z.k === 'ally' && z.os.includes(e.a) && z.os.includes(e.b)));
      if (end && end.k === 'out') return me(end.b === e.a ? e.b : e.a);
      P = [e.a, e.b].concat(...[e.a, e.b].map(q => DM.allies ? DM.allies(G, q) : []));
    } else P = e.k === 'peace' ? [e.a, e.b] : e.os;
    const H = [...new Set(P)].filter(q => alive(q) && human(q));
    if (!H.includes(o)) return null;
    return H.length === 1 ? { alone: true } : { to: H.filter(q => q !== o), need: Math.floor(H.length / 2) };
  };
  // i nomi che si leggono nella storia: [{ i, k, name }]
  DM.storyNames = G => { DM.storyText(G); return lastNames; };
  DM.storyItemName = (G, i) => { const z = DM.storyNames(G).find(q => q.i === i); return z ? z.name : ''; };
  DM.storySetName = function (G, i, n) {
    const was = DM.storyItemName(G, i), e = G.story.ev[i];
    e.nm = n;
    return DM.addNews ? DM.addNews(G, '📜', was + ' ora si chiama «' + n + '».') : '';
  };
  // o propone (o, se può, mette subito) un nome nuovo
  DM.storyAskName = function (G, o, i, raw) {
    if (!G.story || G.phase === 'num' || G.phase === 'kit' || G.phase === 'cap') return '';
    const n = DM.storyClean(raw);
    if (!n) return 'Questo nome non va bene: scegline un altro.';
    if (!DM.storyNames(G).some(z => z.i === i)) return 'Questo non ha un nome da cambiare.';
    const R = DM.storyNameRight(G, i, o);
    if (!R) return 'Non puoi cambiare questo nome.';
    if (G.story.ev[i].nm === n) return 'Si chiama già così.';
    if (R.alone) return DM.storySetName(G, i, n);
    if (G.phase !== 'play') return 'La partita è finita: non si vota più.';
    G.reqs = (G.reqs || []).filter(r => !(r.k === 'name' && r.ev === i));   // una proposta alla volta: la vecchia decade
    return DM.makeReq(G, { k: 'name', from: o, ev: i, nm: n, to: R.to, need: R.need, no: [] });
  };
  // ---- i tipi delle frasi, per i filtri: [icona, tipi] ----
  DM.STORY_CATS = [['guerre', '⚔️', 'Guerre'], ['batt', '💥', 'Battaglie'], ['citta', '🏙️', 'Città'], ['patti', '🤝', 'Alleanze e paci'], ['eroi', '🎖️', 'Eroi'], ['regno', '👑', 'Il regno']];
  const KIND = { start: ['🏁', []], win: ['🏆', ['guerre']], war: ['⚔️', ['guerre']], out: ['🏳️', ['guerre']], peace: ['🕊️', ['guerre', 'patti']],
    ally: ['🤝', ['patti']], leave: ['💔', ['patti']], loss: ['💥', ['batt']], retreat: ['🏃', ['batt']], siege: ['🏰', ['batt', 'citta']], held: ['🛡️', ['batt', 'citta']],
    take: ['🚩', ['citta', 'guerre']], raze: ['🔥', ['citta', 'guerre']], found: ['🏙️', ['citta']], newcap: ['⭐', ['citta']], indip: ['✊', ['citta']], aband: ['🏚️', ['citta']], reborn: ['🏗️', ['citta']],
    hero: ['🎖️', ['eroi']], fall: ['🕯️', ['eroi']], king: ['👑', ['regno']], gov: ['🏛️', ['regno']], elez: ['🗳️', ['regno']] };
  // il racconto a capitoli: [{ title, y: anno, paras: [{ r: giro, gap, s: le frasi di seguito, items: le stesse, una per una }] }]
  function tell(G) {
    const S = G.story;
    if (!S) return [];
    const ch = [];
    let lastR = -1, para = null, n = 0, curY = 0, prevE = null;
    const seen = {}, warOf = {}, placeOf = {}, bseen = {};   // seen: i nomi delle guerre già usati («La seconda guerra di…»); warOf: il nome della guerra in corso tra due stati
    const names = lastNames = [];
    const st0 = S.ev.find(e => e.k === 'start'), capName = q => { const z = st0 && st0.st.find(c => c[0] === q); return z ? z[1] : G.names[q]; };
    const E = S.ev, who = DM.viewer ? DM.viewer(G) : G.p;
    const say = (e, text) => {
      if (!text) return;
      const lead = /^\{[ABNL]\}/, bare = up(fill(G, text, e));
      let s = text, link = '';
      if (e.r !== lastR) {
        const y = DM.storyDate(e.r).y;
        if (y !== curY) { ch.push({ title: yearTitle(y), y, paras: [] }); curY = y; }   // un capitolo per ogni anno
        para = { r: e.r, gap: '', s: [], items: [] }; ch[ch.length - 1].paras.push(para);
        const gap = lastR > 0 ? e.r - lastR : 0;   // tanto tempo senza niente da raccontare
        if (gap >= 24) para.s.push(para.gap = gap >= 48 ? 'Passarono ' + Math.floor(gap / 24) + ' anni senza grandi fatti.' : 'Passò più di un anno senza grandi fatti.');
        s = up(shortDate(e.r)) + ', ' + (lead.test(text) ? fill(G, text, e) : low(fill(G, text, e)));
        lastR = e.r;
      } else {
        const c = pick(SAME, n, e.r);
        s = c ? c + (lead.test(text) ? fill(G, text, e) : low(fill(G, text, e))) : fill(G, text, e);
        s = link = up(s);
      }
      const K = KIND[e.k] || ['📜', []], os = [e.a, e.b].concat(e.os || [], e.ws || [], e.bo || [], (e.st || []).map(z => z[0]));
      para.items.push({ ico: K[0], cats: K[1], os: [...new Set(os)].filter(o => o >= 0), text: bare, link: link || bare });   // link: la frase con «Intanto», «Poco dopo»…
      para.s.push(s); n++; prevE = e;
    };
    for (let i = 0; i < E.length; i++) {
      const e = E[i];
      if (e.pv && G.phase === 'play' && !e.pv.includes(who)) continue;   // 🧪 👑 Regni: chi non lo sa lo legge alla fine (js/notizie.js)
      if (e.k === 'start') {
        const L = e.st.map(([o, c]) => G.names[o] + ', con capitale ' + c);
        say(e, pick(e.st.length > 1 ? T.start : T.start1, i, e.r).replace('{L}', and(L)).replace('{n}', e.st.length));
        continue;
      }
      if (e.k === 'war') {
        // più dichiarazioni dello stesso stato nello stesso giro: una frase sola (i bot la dichiarano a tutti)
        const same = [e];
        while (e.d && E[i + 1] && E[i + 1].k === 'war' && E[i + 1].a === e.a && E[i + 1].r === e.r && E[i + 1].d) same.push(E[++i]);
        let W = '';
        if (same.length === 1) {   // il nome della guerra; lo stesso nome un'altra volta: «la seconda guerra di…»
          const base = warName(G, e, i, seen), k = (seen[base] = { pk: pair(e.a, e.b), k: seen[base] ? seen[base].k + 1 : 1 }).k;
          const nm = k > 1 ? base.replace(/^La guerra/, 'La ' + NTH[Math.min(k - 2, 3)] + ' guerra') : base;
          W = e.nm ? phrase('war', e.nm) : low(nm);
          warOf[pair(e.a, e.b)] = W;
          const pm = /^La guerra di (.+)$/.exec(base);
          placeOf[pair(e.a, e.b)] = pm ? pm[1] : capName(e.a);
          names.push({ i, k: 'war', name: e.nm || nm });
        }
        const B = and(same.map(w => G.names[w.b]));
        say(Object.assign({}, e, { bo: same.map(w => w.b) }), pick(same.length > 1 && e.d ? T.warAll : e.d ? T.warD : T.war, i, e.r).replace('{B}', B).replace('{W}', W));
        continue;
      }
      if (e.k === 'take') {   // più città prese nello stesso giro allo stesso stato: una frase sola (le capitali a parte)
        if (e.cap) { say(e, pick(T.takeCap, i, e.r)); continue; }
        if (e.sg) { say(e, pick(T.takeSg, i, e.r).replace('{m}', months(e.sg))); continue; }
        if (e.re) { say(e, pick(T.retake, i, e.r)); continue; }
        const same = [e];
        while (E[i + 1] && E[i + 1].k === 'take' && !E[i + 1].cap && !E[i + 1].sg && !E[i + 1].re && E[i + 1].a === e.a && E[i + 1].b === e.b && E[i + 1].r === e.r) same.push(E[++i]);
        say(Object.assign({}, e, { ns: and(same.map(z => z.n)) }), pick(same.length > 1 ? T.takeN : T.take, i, e.r));
        continue;
      }
      if (e.k === 'found') say(e, pick(T.found, i, e.r));
      else if (e.k === 'newcap') say(e, pick(T.newcap, i, e.r));
      else if (e.k === 'raze') say(e, pick(e.a >= 0 ? T.raze : T.raze0, i, e.r));
      else if (e.k === 'indip') say(e, pick(T.indip, i, e.r));   // 🧪 👑 Regni: la rivolta riuscita
      else if (e.k === 'aband') say(e, pick(e.a >= 0 ? T.aband : T.aband0, i, e.r));   // 🧪 👑 Regni: il Municipio distrutto
      else if (e.k === 'reborn') say(e, pick(T.reborn, i, e.r));
      else if (e.k === 'elez') say(e, pick(e.c ? T.elezY : T.elezN, i, e.r));
      else if (e.k === 'king') say(e, e.x);   // 👑 le dinastie: il testo è già pronto (js/dinastie.js)
      else if (e.k === 'gov') say(e, pick(e.c ? T.coup : T.gov, i, e.r).replace(/\{G\}/g, e.g));   // 🏛️ js/governo.js
      else if (e.k === 'loss') {
        // tante battaglie di fila tra gli stessi due stati: una frase sola, con le perdite di tutti e due
        const same = [e], pk = pair(e.a, e.b);
        while (E[i + 1] && E[i + 1].k === 'loss' && pair(E[i + 1].a, E[i + 1].b) === pk) same.push(E[++i]);
        if (same.length < 3) {
          same.forEach((z, j) => {
            const zi = i - same.length + 1 + j;
            if (!z.pl) { say(Object.assign({}, z, { n2: String(z.n) }), pick(z.n >= 8 ? T.lossBig : T.loss, zi, z.r)); return; }
            const base = 'La battaglia ' + z.pl, k = bseen[base] = (bseen[base] || 0) + 1, nm = k > 1 ? base.replace(/^La battaglia/, 'La ' + NTH[Math.min(k - 2, 3)] + ' battaglia') : base;
            names.push({ i: zi, k: 'loss', name: z.nm || nm });
            say(Object.assign({}, z, { n2: String(z.n) }), pick(z.n >= 8 ? T.lossBigN : T.lossN, zi, z.r).replace('{W}', z.nm ? phrase('loss', z.nm) : low(nm)));
          });
          continue;
        }
        const lost = o => same.filter(z => z.b === o).reduce((t, z) => t + z.n, 0), b = lost(e.b) >= lost(e.a) ? e.b : e.a, a = b === e.b ? e.a : e.b;
        const end = same[same.length - 1].r, na = lost(a);
        const txt = pick(T.series, i, e.r).replace('{k}', same.length).replace('{fine}', (DM.storyDate(end).y === DM.storyDate(e.r).y ? shortDate(end) : DM.storyDateText(end)).replace(/^nella /, 'alla ')).replace('{nb}', lost(b)).replace('{na}', na ? 'ne perse ' + na : 'quasi nessuna');
        say(Object.assign({}, e, { a, b }), txt);
        lastR = end;
        continue;
      }
      else if (e.k === 'out') say(e, pick(e.a >= 0 ? T.out : T.out0, i, e.r).replace('{W}', warOf[pair(e.a, e.b)] || 'la guerra'));
      else if (e.k === 'ally') {
        const nm = 'Il patto di ' + capName(e.os[0]);
        names.push({ i, k: 'ally', name: e.nm || nm });
        say(Object.assign({}, e, { L: and(e.os.map(o => G.names[o])) }), pick(T.ally, i, e.r).replace('{P}', e.nm ? phrase('ally', e.nm) : low(nm)));
      }
      else if (e.k === 'hero') say(Object.assign({}, e, { b: e.a }), pick(e.w === 'kills' ? T.heroKills : e.w === 'cap' ? T.heroCap : T.heroDef, i, e.r).replace(/\{H\}/g, e.h));
      else if (e.k === 'fall') {
        const X = e.c === 's' ? 'S' : e.c === 'a' ? 'A' : '', o = t => t.replace(/\{o\}/g, e.f ? 'a' : 'o');
        if (prevE && prevE.k === 'hero' && prevE.h === e.h && prevE.r === e.r && e.r === lastR) { const t = o(pick(T['soon' + X], i, e.r)), it = para.items[para.items.length - 1]; para.s.push(t); it.text += ' ' + t; it.link += ' ' + t; n++; prevE = e; }
        else say(e, o(pick(T['fall' + X] || T.fall, i, e.r)).replace(/\{H\}/g, e.h));
      }
      else if (e.k === 'siege') say(e, pick(e.ag ? T.siege2 : T.siege, i, e.r));
      else if (e.k === 'held') say(e, pick(T.held, i, e.r).replace('{m}', months(e.g)));
      else if (e.k === 'retreat') say(e, pick(e.to ? T.retreat : T.retreat0, i, e.r).replace('{D}', e.to));
      else if (e.k === 'leave') say(e, pick(T.leave, i, e.r));
      else if (e.k === 'peace') {
        const pk = pair(e.a, e.b), nm = 'La pace di ' + (placeOf[pk] || capName(e.a));
        names.push({ i, k: 'peace', name: e.nm || nm });
        say(e, pick(T.peace, i, e.r).replace('{W}', warOf[pk] || 'la guerra').replace('{P}', e.nm ? phrase('peace', e.nm) : low(nm)));
        delete warOf[pk];
      }
      else if (e.k === 'win') say(Object.assign({}, e, { L: e.ws ? and(e.ws.map(o => G.names[o])) : '' }), pick(e.ws ? T.winAl : T.win, i, e.r));
    }
    return ch.filter(c => c.paras.length);
  }
  // il racconto di seguito, come in un libro: [{ title, paras: [testo…] }]
  DM.storyText = G => tell(G).map(c => ({ title: c.title, paras: c.paras.map(p => p.s.join(' ')) }));
  // lo stesso racconto in ordine, per la finestra 📜: { cats: i tipi che ci sono (con quanti fatti), states: gli stati di cui si parla,
  //   years: [{ y, from, to: i giri, days: [{ r, date, gap, items: [{ ico, cats, os, text, link }] }] }] }
  DM.storyBook = function (G) {
    const last = Math.max(1, G.round), years = tell(G).map(c => {
      const from = c.y === 1 ? 1 : 21 + 24 * (c.y - 2), to = c.y === 1 ? 20 : from + 23;   // l'anno 1 comincia a marzo
      return { y: c.y, from, to: Math.max(from, Math.min(to, last)), days: c.paras.map(p => ({ r: p.r, date: up(shortDate(p.r).replace(/^nella /, '')), gap: p.gap, items: p.items })) };
    });
    const all = [].concat(...years.map(y => [].concat(...y.days.map(d => d.items))));
    return { years, states: [...new Set([].concat(...all.map(z => z.os)))].filter(o => G.names[o] && !isReb(G, o)).sort((a, b) => a - b),
      cats: DM.STORY_CATS.map(([k, ico, name]) => ({ k, ico, name, n: all.filter(z => z.cats.includes(k)).length })).filter(c => c.n) };
  };
  // i filtri: cats = i tipi scelti (nessuno = tutti), who = solo i fatti di uno stato (-1 = di tutti). Restano i giri e gli anni con qualcosa da leggere
  DM.storyFilter = function (years, cats, who) {
    const any = cats.length || who >= 0, ok = z => (!cats.length || z.cats.some(c => cats.includes(c))) && (who < 0 || z.os.includes(who));
    return years.map(y => {
      const days = y.days.map(d => {
        const items = d.items.map((z, i) => ok(z) ? { ico: z.ico, text: i && ok(d.items[i - 1]) ? z.link : z.text } : null).filter(Boolean);   // «Intanto…» solo se si vede la frase prima
        return { r: d.r, date: d.date, gap: any ? '' : d.gap, items };
      }).filter(d => d.items.length);
      return { y: y.y, from: y.from, to: y.to, days, n: days.reduce((t, d) => t + d.items.length, 0) };
    }).filter(y => y.n);
  };
})(globalThis.DM = globalThis.DM || {});
