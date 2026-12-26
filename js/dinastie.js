// Damamondo – 🧪 👑 Regni: 👑 le dinastie (decise il 23 dicembre). Il giocatore non è il re: è lo Stato. I sovrani si succedono.
// - In 👑 Monarchia regna un re o una regina di una dinastia, con una caratteristica. Regna da 40 a 100 giri (non si sa
//   quanto); prima dei 40 può morire giovane, 0,2% a giro. Il primo regna già da 0-30 giri quando comincia la partita.
// - I figli: 5% a giro, al massimo 2, adulti dopo 12 giri. L'erede è il primo; se si sceglie il secondo, Nobili −10 per 6 giri.
//   Erede bambino: reggenza (la caratteristica non vale, Nobili −5). Nessun erede: crisi, rabbia +15 per 3 giri, poi una
//   dinastia nuova. Il colpo di stato cambia la dinastia.
// - ⚔️ Governo militare: un generale; quando muore ne arriva un altro. Repubbliche: un Console (o un Doge); cambia se si
//   perdono le elezioni. Niente figli e niente crisi.
// - Il soprannome arriva alla morte, da quello che è successo. Tutto finisce nella Storia.
// G.players[o].dy = { t: tipo (mon mil rep), d: dinastia, K: chi comanda { n, f, q, t, d, r0, end, rv, sm, nm }, kids: [{ n, f, t, b }],
//   (🌳 per l'albero: K.b nascita, K.i posto tra i fratelli, K.sb il fratello; fam: i sovrani di prima { n, f, t, b, r0, r1, nk, i, sb };
//   past: le dinastie cadute [{ d, fam, kids }]), h: quale figlio è l'erede, hx: fine del malumore dei Nobili, reg: fine della reggenza, cr: fine della crisi, us: { nome: quanti } }
// Nessun DOM qui.
(function (DM) {
  'use strict';
  const DY = DM.DY = { min: 40, max: 100, young: .002, first: 30, born: .05, kids: 2, adult: 12, pick: -10, pickGiri: 6, reg: -5, crisis: 15, crisisGiri: 3, conq: 2, love: 65 };
  // m: le classi; money, build, dmg: moltiplicatori; anger: la rabbia
  DM.TRAITS = [
    { k: 'sag', ico: '🦉', n: ['saggio', 'saggia'], m: { all: 3 }, text: 'tutte le classi +3' },
    { k: 'gen', ico: '🌾', n: ['generoso', 'generosa'], m: { c: 5, l: 5 }, text: 'Contadini e Lavoratori +5' },
    { k: 'cos', ico: '🏗️', n: ['costruttore', 'costruttrice'], build: .9, text: 'gli edifici costano il 10% di soldi in meno' },
    { k: 'dip', ico: '🕊️', n: ['diplomatico', 'diplomatica'], m: { m: 5, n: 5 }, text: 'Mercanti e Nobili +5' },
    { k: 'gue', ico: '⚔️', n: ['guerriero', 'guerriera'], m: { m: -5 }, dmg: 1.05, text: 'danno delle truppe +5%, Mercanti −5' },
    { k: 'ava', ico: '💰', n: ['avaro', 'avara'], m: { c: -5 }, money: 1.1, text: 'le città danno il 10% di soldi in più, Contadini −5' },
    { k: 'cru', ico: '😈', n: ['crudele', 'crudele'], m: { all: -3 }, anger: -10, text: 'rabbia −10, tutte le classi −3' },
    { k: 'fes', ico: '🎉', n: ['festaiolo', 'festaiola'], m: { all: 5 }, money: .9, text: 'tutte le classi +5, le città danno il 10% di soldi in meno' }
  ];
  // nomi nobili, diversi da quelli degli eroi (js/story.js)
  DM.ROYAL = {
    m: ['Aldemaro', 'Berengario', 'Edmondo', 'Leopoldo', 'Galvano', 'Ludovico', 'Manfredi', 'Ottone', 'Sigismondo', 'Teobaldo', 'Valdemaro', 'Alarico', 'Ottaviano', 'Massimiliano', 'Lotario', 'Aimone'],
    f: ['Adelaide', 'Beatrice', 'Costanza', 'Eleonora', 'Ermengarda', 'Ginevra', 'Isotta', 'Matilde', 'Ottavia', 'Teodolinda', 'Violante', 'Berenice', 'Clotilde', 'Guglielmina', 'Leonora', 'Gioconda'],
    d: ['Montebruno', 'Valdoro', 'Roccaforte', 'Torrescura', 'Castelvento', 'Biancaspina', 'Monteleone', 'Serravento', 'Fiordargento', 'Lungaspada', 'Rosaspina', 'Grandelupo', 'Acquachiara', 'Pietranera', 'Selvalta', 'Orsomanno']
  };
  const ROMAN = ['', '', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  const rn = G => G.round || 1;
  const pick = L => L[Math.min(L.length - 1, Math.floor(DM.rand() * L.length))];
  const int = (a, b) => a + Math.min(b - a, Math.floor(DM.rand() * (b - a + 1)));
  const live = (G, o) => !!G.players[o] && !G.players[o].out && !G.players[o].reb;
  const dei = d => (/^([aeiouàèéìòù]|z|gn|ps|x|s[^aeiou])/i.test(d) ? 'degli ' : 'dei ') + d;
  DM.dyDei = dei;
  const giri = n => n + (n === 1 ? ' giro' : ' giri');
  const kind = (G, o) => { const V = DM.govOf(G, o); return V.rep ? 'rep' : V.k; };
  const trait = k => DM.TRAITS.find(t => t.k === k) || DM.TRAITS[0];
  DM.traitOf = trait;
  DM.traitName = z => trait(z.t).n[z.f ? 1 : 0];
  DM.dyOf = (G, o) => (on(G) && G.players[o] && G.players[o].dy) || null;
  const title = (G, o, K) => { const k = DM.govOf(G, o).k; return k === 'mon' ? (K.f ? 'la regina' : 're') : k === 'mil' ? (K.f ? 'la generale' : 'il generale') : k === 'mer' ? (K.f ? 'la doge' : 'il doge') : (K.f ? 'la console' : 'il console'); };
  const cap = t => { t = t.replace(/^(il|la) /, ''); return t.charAt(0).toUpperCase() + t.slice(1); };
  const OLD = { mon: ['Re', 'Regina'], mil: ['Generale', 'Generale'], rep: ['Console', 'Console'] };   // il titolo di prima, quando il governo è già cambiato
  const nameOf = K => K.n + (K.d ? ' ' + K.d : ROMAN[Math.min(10, K.q || 1)]);
  DM.rulerName = nameOf;
  DM.rulerTitle = (G, o, K) => { const t = title(G, o, K).replace(/^(il|la) /, ''); return t.charAt(0).toUpperCase() + t.slice(1) + ' ' + nameOf(K); };
  const royal = (G, o) => (DM.lgPeople && DM.lgPeople(G, o)) || DM.ROYAL;   // 🗣️ i nomi nella lingua del popolo (js/lingue.js)
  const person = (G, o, used) => { const f = DM.rand() < .5 ? 1 : 0, R = royal(G, o)[f ? 'f' : 'm'], L = R.filter(n => !used.includes(n)); return { n: pick(L.length ? L : R), f, t: pick(DM.TRAITS).k }; };
  const house = (G, o) => { const u = G.players.map(q => q.dy && q.dy.d), R = royal(G, o).d, L = R.filter(n => !u.includes(n)); return pick(L.length ? L : R); };
  const tell = (G, o, x) => { if (DM.storyPush) DM.storyPush(G, { k: 'king', a: o, x, pv: DM.storyFor(G, o, 1) }); };   // pv: chi lo sa (js/notizie.js)

  // ---- sale al potere ----
  function rule(G, o, z, r0) {
    const S = G.players[o].dy, r = r0 === undefined ? rn(G) : r0;
    const K = S.K = { n: z.n, f: z.f, t: z.t, r0: r, end: r + int(DY.min, DY.max), sm: 0, nm: 0 };
    if (S.t === 'mon') { S.us = S.us || {}; K.q = S.us[K.n] = (S.us[K.n] || 0) + 1; } else K.d = z.d || pick(royal(G, o).d);
    if (S.t === 'mon' && z.b !== undefined) { const i = S.kids.indexOf(z), sb = S.kids.find(q => q !== z); K.b = z.b; if (i > 0) K.i = i; if (sb) K.sb = { n: sb.n, f: sb.f, t: sb.t, b: sb.b }; }
    S.kids = []; delete S.h; delete S.hx; delete S.reg; delete S.cr;
    return K;
  }
  // 🌳 chi ha finito di regnare entra nell'albero
  function toTree(G, o, S, r1) {
    const K = S.K; if (S.t !== 'mon' || !K) return;
    const z = { n: nameOf(K), f: K.f, t: K.t, r0: K.r0, r1, nk: DM.rulerNick(G, o, K, r1) };
    ['b', 'i', 'sb'].forEach(k => { if (K[k] !== undefined) z[k] = K[k]; });
    (S.fam = S.fam || []).push(z);
  }
  // l'albero, una dinastia dopo l'altra: [{ d, rows: [[{ name, l1, l2, king, now }]] }]; se c'è la Monarchia l'ultima è quella che regna
  DM.dyTree = function (G, S) {
    const r = rn(G), t = z => trait(z.t).ico + ' ' + DM.traitName(z);
    const prin = z => ({ name: z.n, l1: (z.f ? 'principessa ' : 'principe ') + t(z), l2: (z.f ? 'nata' : 'nato') + ' al giro ' + z.b });
    const row = z => {
      const k = { king: 1, name: z.n, l1: z.nk || t(z), l2: z.r1 === undefined ? (z.f ? 'regina' : 're') + (z.r0 < 1 ? ' da prima della partita' : ' dal giro ' + z.r0) : z.r0 < 1 ? 'fino al giro ' + z.r1 : 'giri ' + z.r0 + '-' + z.r1 };
      if (z.r1 === undefined) k.now = 1;
      return !z.sb ? [k] : z.i ? [prin(z.sb), k] : [k, prin(z.sb)];
    };
    const one = (d, fam, K, kids, h) => {
      const rows = (fam || []).map(row);
      if (K) rows.push(row(Object.assign({}, K, { n: nameOf(K) })));
      if (kids && kids.length) rows.push(kids.map((z, i) => { const p = prin(z); if (h === i) p.l2 = '👑 erede · ' + p.l2; else if (h !== undefined && z.b + DY.adult > r) p.l2 += z.f ? ' · bambina' : ' · bambino'; return p; }));
      return { d, rows };
    };
    const L = (S.past || []).map(p => one(p.d, p.fam, null, p.kids));
    if (S.t === 'mon') L.push(one(S.d, S.fam, S.K, S.kids, S.h || 0));
    return L;
  };
  // una dinastia nuova (o un generale, o un capo eletto)
  function start(G, o, r0) {
    const old = G.players[o].dy, S = G.players[o].dy = { t: kind(G, o) };
    if (old && old.t === 'mon') toTree(G, o, old, rn(G));
    const past = ((old && old.past) || []).concat(old && old.t === 'mon' && old.fam ? [{ d: old.d, fam: old.fam, kids: old.kids || [] }] : []);
    if (past.length) S.past = past;
    if (S.t === 'mon') { S.d = house(G, o); if (old && old.d === S.d) S.d = pick(royal(G, o).d.filter(n => n !== old.d)); }
    return rule(G, o, person(G, o, old && old.K ? [old.K.n] : []), r0);
  }
  DM.dyScan = function (G) {
    if (!on(G)) return;
    G.players.forEach((q, o) => {
      if (!live(G, o) || q.dy) return;
      if (DM.cuNeeds && DM.cuNeeds(G, o) && G.players.some(z => z.cu)) return;   // non ha ancora scelto cultura e lingua: il sovrano arriva dopo
      const K = start(G, o, rn(G) - int(0, DY.first)), S = q.dy;
      if (S.t === 'mon') tell(G, o, 'Sul trono di {A} sedeva ' + title(G, o, K) + ' ' + nameOf(K) + ', della dinastia ' + dei(S.d) + '.');
    });
  };
  // il governo è cambiato (js/governo.js); coup: col colpo di stato cambia anche la dinastia
  function gov(G, o, coup) { const m = change(G, o, coup); DM.realmNews(G, o, m); return m; }
  function change(G, o, coup) {
    const S = G.players[o].dy;
    if (!on(G) || !S || (S.t === kind(G, o) && !(coup && S.t === 'mon'))) return '';
    if (S.K && DM.kingGone) DM.kingGone(G, o, OLD[S.t][S.K.f ? 1 : 0] + ' ' + nameOf(S.K));
    const d = S.d, K = start(G, o), N = G.players[o].dy;
    if (N.t === 'mon') {
      tell(G, o, (d ? 'Cadde la dinastia ' + dei(d) + ': su' : 'Su') + 'l trono di {A} salì ' + title(G, o, K) + ' ' + nameOf(K) + ', della dinastia ' + dei(N.d) + '.');
      return ' 👑 ' + (d ? 'La dinastia ' + dei(d) + ' è caduta: ora' : 'Ora') + ' regna ' + who(G, o) + ', della dinastia ' + dei(N.d) + '.';
    }
    tell(G, o, (d ? 'Finì il regno della dinastia ' + dei(d) + ': al' : 'Al') + ' comando di {A} arrivò ' + title(G, o, K) + ' ' + nameOf(K) + '.');
    return ' ' + (d ? 'Finisce la dinastia ' + dei(d) + ': ora' : 'Ora') + ' comanda ' + who(G, o) + '.';
  }
  const who = (G, o) => { const K = G.players[o].dy.K; return title(G, o, K) + ' ' + nameOf(K) + ' (' + trait(K.t).ico + ' ' + DM.traitName(K) + ')'; };
  const set0 = DM.govSet;
  DM.govSet = function (G) { const o = G.p, r = set0.apply(this, arguments); return r.msg ? { msg: r.msg + gov(G, o) } : r; };
  const coup0 = DM.govCoup;
  DM.govCoup = function (G, o) { const m = coup0.apply(this, arguments); return m + gov(G, o, true); };

  // ---- il soprannome, da quello che è successo ----
  DM.dyConq = (G, o, K) => G.sites.filter(s => s.o === o && s.ctConq >= K.r0 && !s.par).length;   // le città conquistate da un sovrano (e tenute)
  DM.rulerNick = function (G, o, K, r) {
    const F = K.f ? 1 : 0, len = r - K.r0;
    if (len < DY.min) return 'il Breve|la Breve'.split('|')[F];
    if (DM.dyConq(G, o, K) >= DY.conq) return 'il Conquistatore|la Conquistatrice'.split('|')[F];
    if (K.rv) return 'l’Odiato|l’Odiata'.split('|')[F];
    if (K.nm && K.sm / K.nm >= DY.love) return 'l’Amato|l’Amata'.split('|')[F];
    const t = trait(K.t).n[F];
    return (/^[aeiou]/.test(t) ? 'l’' : F ? 'la ' : 'il ') + t.charAt(0).toUpperCase() + t.slice(1);
  };
  function die(G, o) {
    const S = G.players[o].dy, K = S.K, r = rn(G), len = r - K.r0, t = title(G, o, K), full = t + ' ' + nameOf(K) + ' ' + DM.rulerNick(G, o, K, r);
    const dead = ' è mort' + (K.f ? 'a' : 'o') + ' ' + full + ', dopo ' + giri(len) + (S.t === 'mon' ? ' di regno' : ' al comando') + '.';
    if (DM.kingGone) DM.kingGone(G, o, cap(full));   // 🏆 le classifiche (js/classifiche.js)
    const morto = 'Morì ' + full + (len < DY.min ? ', ancora giovane' : '') + ', dopo ' + giri(len) + (S.t === 'mon' ? ' di regno' : ' al comando di {A}') + '. ';
    if (S.t !== 'mon') {
      const N = rule(G, o, person(G, o, [K.n]));
      tell(G, o, morto + 'Al suo posto arrivò ' + title(G, o, N) + ' ' + nameOf(N) + '.');
      return '🕯️' + dead.replace(' è', ' È') + ' Ora comanda ' + who(G, o) + '.';
    }
    const E = S.kids[S.h || 0];
    toTree(G, o, S, r);
    if (!E) {
      S.kids = []; delete S.K; delete S.h; delete S.hx; delete S.reg; S.cr = r + DY.crisisGiri;
      tell(G, o, morto + 'Non aveva eredi: finì la dinastia ' + dei(S.d) + ', e in {A} scoppiò la crisi.');
      return '👑' + dead.replace(' è', ' È') + ' Non c’è un erede: crisi di successione per ' + giri(DY.crisisGiri) + ', rabbia +' + DY.crisis + ' in tutte le città.';
    }
    const child = E.b + DY.adult > r, N = rule(G, o, E), figlio = N.f ? 'sua figlia' : 'suo figlio';
    if (child) S.reg = E.b + DY.adult;
    tell(G, o, morto + 'Salì al trono ' + figlio + ' ' + nameOf(N) + (child ? ', ancora ' + (N.f ? 'bambina' : 'bambino') + ': cominciò la reggenza.' : '.'));
    return '👑' + dead.replace(' è', ' È') + ' Sale al trono ' + figlio + ' ' + nameOf(N) + ' (' + trait(N.t).ico + ' ' + DM.traitName(N) + ')' + (child ? ': è ancora ' + (N.f ? 'una bambina' : 'un bambino') + ', reggenza fino al giro ' + S.reg : '') + '.';
  }

  // ---- all'inizio del turno ----
  DM.dyTurn = function (G, o) {
    const m = turn(G, o);
    DM.realmNews(G, o, m.replace(' Puoi scegliere l’erede.', ''));
    return m;
  };
  function turn(G, o) {
    if (!on(G)) return '';
    DM.dyScan(G);
    const S = live(G, o) ? G.players[o].dy : null, r = rn(G), msgs = [];
    if (!S) return '';
    if (S.cr) {
      if (r < S.cr) return '';
      const d = S.d, K = start(G, o), N = G.players[o].dy;
      tell(G, o, 'Finita la crisi, sul trono di {A} salì ' + title(G, o, K) + ' ' + nameOf(K) + ', della dinastia ' + dei(N.d) + '.');
      return ' 👑 La crisi è finita: dopo ' + dei(d).replace(/^de/, '') + ' ora regna ' + who(G, o) + ', della dinastia ' + dei(N.d) + '.';
    }
    const K = S.K;
    if (G.sites.some(s => s.o === o && DM.rivOn && DM.rivOn(s))) K.rv = 1;
    if (DM.ctAverage(G, o)) { K.sm += DM.govMean(G, o); K.nm++; }
    if (r >= K.end || (r - K.r0 < DY.min && DM.rand() < DY.young)) return ' ' + die(G, o);
    if (S.reg && r >= S.reg) { delete S.reg; msgs.push('👑 ' + nameOf(K) + ' è ' + (K.f ? 'cresciuta' : 'cresciuto') + ': la reggenza è finita.'); }
    if (S.t === 'mon' && !S.reg && S.kids.length < DY.kids && DM.rand() < DY.born) {
      const z = person(G, o, [K.n].concat(S.kids.map(k => k.n))); z.b = r; S.kids.push(z);
      msgs.push('👶 È nat' + (z.f ? 'a la principessa ' : 'o il principe ') + z.n + ' (' + trait(z.t).ico + ' ' + DM.traitName(z) + ')' + (S.kids.length === 1 ? ': è l’erede al trono.' : '. Puoi scegliere l’erede.'));
    }
    return msgs.map(m => ' ' + m).join('');
  }
  const end0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = end0.apply(this, arguments);
    if (on(G)) DM.tellOnly(G, G.p, DM.dyTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };
  const cu0 = DM.cuChoose;   // al primo giro la dinastia si vede appena scelta la cultura
  DM.cuChoose = function (G) { const r = cu0.apply(this, arguments); if (r.msg) DM.dyScan(G); return r; };
  // le elezioni perse: un capo nuovo
  const turn0 = DM.govTurn;
  DM.govTurn = function (G, o) {
    const w0 = DM.govRep(G, o) ? G.players[o].gov.weak : 0, m = turn0.apply(this, arguments), S = DM.dyOf(G, o);
    if (!S || S.t !== 'rep' || !DM.govRep(G, o) || !G.players[o].gov.weak || G.players[o].gov.weak === w0) return m;
    const K = S.K, N = rule(G, o, person(G, o, [K.n]));
    tell(G, o, 'Lasciò il comando ' + title(G, o, K) + ' ' + nameOf(K) + ', e fu elett' + (N.f ? 'a ' : 'o ') + nameOf(N) + '.');
    return m + ' Al posto di ' + nameOf(K) + ' ora comanda ' + who(G, o) + '.';
  };

  // ---- quello che decide il giocatore ----
  DM.dyHeir = function (G, i) {
    const S = DM.dyOf(G, G.p);
    if (!S || S.t !== 'mon' || !S.kids || !S.kids[i]) return { err: 'Questo erede non c’è.' };
    if ((S.h || 0) === i) return { err: 'È già l’erede.' };
    const z = S.kids[i];
    if (i) { S.h = i; S.hx = rn(G) + DY.pickGiri; } else delete S.h;
    return { msg: '👑 L’erede ora è ' + z.n + '.' + (i ? ' I Nobili non sono d’accordo: −' + Math.abs(DY.pick) + ' per ' + DY.pickGiri + ' giri.' : '') };
  };
  DM.dyRename = function (G, name) {
    const S = DM.dyOf(G, G.p), n = DM.cleanName(name);
    if (!S || S.t !== 'mon') return 'Una dinastia c’è solo in Monarchia.';
    if (!n) return 'Questo nome non va bene: provane un altro.';
    if (G.players.some(q => q.dy && q.dy !== S && q.dy.d && q.dy.d.toLowerCase() === n.toLowerCase())) return 'C’è già una dinastia con questo nome.';
    const old = S.d; S.d = n;
    if (G.story && G.story.ev) G.story.ev.forEach(e => { if (e.k === 'king' && e.a === G.p) e.x = e.x.split('dinastia ' + dei(old)).join('dinastia ' + dei(n)); });
    return '👑 Ora è la dinastia ' + dei(n) + '.';
  };

  // ---- gli effetti ----
  const act = (G, o) => { const S = o >= 0 ? DM.dyOf(G, o) : null; return S && S.K && !S.reg ? trait(S.K.t) : null; };   // la caratteristica che vale adesso
  DM.dyTrait = act;
  const mood0 = DM.govMood;
  DM.govMood = function (G, o) {
    const L = mood0.apply(this, arguments), S = DM.dyOf(G, o), T = act(G, o);
    if (!S) return L;
    const out = L.slice();
    if (T && T.m) { const t = S.K.n + ', ' + DM.traitName(S.K) + ' ' + T.ico; Object.keys(T.m).forEach(k => (k === 'all' ? 'clmgnp' : k).split('').forEach(z => out.push([z, T.m[k], t]))); }
    if (S.reg) out.push(['n', DY.reg, 'reggenza 👑']);
    if (S.hx > rn(G)) out.push(['n', DY.pick, 'l’erede scelto non è il primo 👑']);
    return out;
  };
  // [punti, perché] per la rabbia (js/contenti.js)
  DM.dyAnger = function (G, s) {
    const S = DM.dyOf(G, s.o), T = act(G, s.o), L = [];
    if (S && S.cr > rn(G)) L.push([DY.crisis, 'crisi di successione 👑']);
    if (T && T.anger) L.push([T.anger, S.K.n + ', ' + DM.traitName(S.K) + ' ' + T.ico]);
    return L;
  };
  const inc0 = DM.incomeMul;
  DM.incomeMul = function (G, s) { const T = s ? act(G, s.o) : null; return inc0.apply(this, arguments) * (T && T.money || 1); };
  const hit0 = DM.hitMul;
  DM.hitMul = function (G, a) { const m = hit0 ? hit0.apply(this, arguments) : 1, T = a && !a.reb ? act(G, a.o) : null; return T && T.dmg ? m * T.dmg : m; };
  const cost0 = DM.costOf;
  DM.costOf = function (G, k) {
    const l = cost0.apply(this, arguments), T = l && !DM.TROOPS[k] && DM.BUILDING_HP && DM.BUILDING_HP[k] !== undefined ? act(G, G.p) : null;
    return T && T.build ? l.map(c => ({ m: Math.round(c.m * T.build), r: c.r || {} })) : l;
  };
  const price0 = DM.fieldPrice;
  DM.fieldPrice = function (G, k, city) {
    const p = price0.apply(this, arguments), T = DM.FIELD[k] && DM.FIELD[k].city ? act(G, city ? city.o : G.p) : null;
    return T && T.build ? Math.round(p * T.build) : p;
  };
})(globalThis.DM = globalThis.DM || {});
