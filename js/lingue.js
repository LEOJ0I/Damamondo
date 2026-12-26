// Damamondo – 🧪 👑 Regni: 🗣️ le lingue inventate dei popoli (decise il 25 dicembre).
// - Ogni popolo ha una lingua: sei stili di suoni e un numero da cui nascono le parole e le lettere, nuove a ogni partita.
//   Dentro la partita le lettere non cambiano mai.
// - Da lì nascono i nomi delle città (due parole: il posto e «città», «casa» o «porto»), dei sovrani, delle dinastie e delle
//   religioni. Ogni parola ha scritto come si legge.
// - La lingua cambia una volta ogni 50 giri circa (da 40 a 60): un suono diventa un altro in tutte le parole insieme e, se in una
//   città gli stranieri passano il 20%, arriva una loro parola. Le città già fondate tengono il nome di prima.
// - 🔒 L'Accademia della lingua (un bottone, non un edificio) ferma i cambiamenti: gratis, si riapre quando si vuole.
// - La lingua per ora non dà bonus. ⭐ Le preferite si tengono nel telefono (js/ui.js) e si riusano nelle altre partite.
// Le parole qui dentro sono scritte con un segno per suono: š = sh, þ = th, x = kh, j = y; DM.lgLatin le scrive con le lettere nostre.
// G.players[o].lg = { k: stile, s: numero, nx: giro del prossimo cambiamento, lk: 1 ferma, ch: [cambiamenti] }
//   un cambiamento: { r: giro, a, b, w: '' | 'fine' } (suono) oppure { r, p: parola, v: com'è adesso, n: da che popolo } (prestito)
// G.lgc[id della città] = { o: di che popolo è la lingua, m: [parola, parola], f: il nome coi segni }. Nessun DOM qui.
(function (DM) {
  'use strict';
  const LG = DM.LG = { every: 50, vary: 10, pct: 20 };
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && (G.phase === 'play' || G.phase === 'over'));
  const rn = G => G.round || 1;
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta') && s.par === undefined;
  const hash = (a, b) => { let h = (Math.imul(a | 0, 2654435761) + Math.imul(b | 0, 40503) + 77) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489917) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
  const dice = seed => { let n = 0; return k => hash(seed, ++n) % k; };   // sempre uguale, dallo stesso numero: su ogni telefono la stessa lingua

  // ---- gli stili: on = inizio di sillaba, v = vocali, end = fine di parola, syl = quante sillabe, st = dove cade l'accento ----
  const S = x => x.split(' ').map(z => z === '-' ? '' : z);
  DM.LG_STYLES = [
    { k: 'dolce', ico: '🌸', name: 'Dolce', on: S('l s r v m n f l s š fl'), v: S('a e i o a e'), mid: S('l r v n s m l r'), end: S('- - - n l - -'), syl: [2, 2, 1, 2], st: 'fine' },
    { k: 'duro', ico: '⚔️', name: 'Duro', on: S('sk dr gr k t v b st br g h kr'), v: S('a o u e a o'), mid: S('g d r k ld rn'), end: S('r ld rk n g rd k lm nd t'), syl: [1, 1, 1, 2], st: 'inizio' },
    { k: 'cantato', ico: '🌊', name: 'Cantato', on: S('n m l w j h k t p'), v: S('a i u o e ai a ua'), mid: S('l n k m h w t'), end: S('- -'), syl: [2, 2, 3, 2], st: 'penultima' },
    { k: 'antico', ico: '🏛️', name: 'Antico', on: S('t m n s k p r þ kl fr l d'), v: S('a e i o u e'), mid: S('t n r m s k st nt l'), end: S('s n us os a is on e'), syl: [2, 1, 2, 2], st: 'penultima' },
    { k: 'secco', ico: '🏜️', name: 'Secco', on: S('k t p z s d b tr z'), v: S('i a e a u i'), mid: S('k t z p d r b'), end: S('k t p z s - i'), syl: [1, 2, 2, 1], st: 'fine' },
    { k: 'misterioso', ico: '🌙', name: 'Misterioso', on: S('x š þ z m n g š r j'), v: S('u a i e a u'), mid: S('þ z m r x n g'), end: S('x þ m n - š r u'), syl: [2, 1, 2, 2], st: 'penultima' }
  ];
  const style = k => DM.LG_STYLES.find(z => z.k === k) || DM.LG_STYLES[0];
  DM.lgStyle = style;

  // ---- il vocabolario ----
  DM.LG_WORDS = [
    ['👋 Parlare', [['ciao', 'ciao'], ['grazie', 'grazie'], ['si', 'sì'], ['no', 'no']]],
    ['👑 La gente', [['re', 're'], ['regina', 'regina'], ['popolo', 'popolo'], ['madre', 'madre'], ['amico', 'amico'], ['nemico', 'nemico']]],
    ['🏘️ Costruire', [['citta', 'città'], ['casa', 'casa'], ['porto', 'porto'], ['strada', 'strada'], ['nave', 'nave'], ['spada', 'spada'], ['ferro', 'ferro'], ['oro', 'oro'], ['pane', 'pane']]],
    ['🌍 La terra', [['mare', 'mare'], ['fiume', 'fiume'], ['monte', 'monte'], ['bosco', 'bosco'], ['terra', 'terra'], ['sabbia', 'sabbia'], ['neve', 'neve'], ['fuoco', 'fuoco'], ['vento', 'vento']]],
    ['✨ Il cielo', [['cielo', 'cielo'], ['sole', 'sole'], ['luna', 'luna'], ['stella', 'stella']]],
    ['⚔️ Il regno', [['guerra', 'guerra'], ['pace', 'pace'], ['grande', 'grande'], ['nuovo', 'nuovo']]],
    ['🔢 I numeri', [['n1', 'uno'], ['n2', 'due'], ['n3', 'tre'], ['n4', 'quattro'], ['n5', 'cinque'], ['n6', 'sei'], ['n7', 'sette'], ['n8', 'otto'], ['n9', 'nove'], ['n10', 'dieci']]]
  ];
  const KEYS = [].concat(...DM.LG_WORDS.map(g => g[1].map(w => w[0]))), IT = {};
  DM.LG_WORDS.forEach(g => g[1].forEach(w => { IT[w[0]] = w[1]; }));
  DM.lgMeaning = k => IT[k] || '';

  // ---- scrivere e leggere i segni ----
  const VOW = 'aeiou', isV = c => !!c && VOW.includes(c), LAT = { š: 'sh', þ: 'th', x: 'kh', j: 'y' }, ACC = { a: 'À', e: 'È', i: 'Ì', o: 'Ò', u: 'Ù' };
  const latin = f => f.split('').map(c => LAT[c] || c).join('');
  const Cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  DM.lgLatin = latin;
  // «dei Velari» ma «degli Orbani»; a = 'de' o 'da'
  const of = (n, a) => (a === undefined ? 'de' : a) + (/^([aeiouàèéìòùy]|z|gn|ps|x|s[^aeiou])/i.test(n) ? 'gli ' : 'i ') + n;
  DM.lgDe = of;   // (a = '': «i Velari», «gli Orbani»)
  // un nome scritto dal giocatore, coi segni dei suoni (per le lettere del popolo)
  DM.lgSigns = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/gli(?=[aeiou])/g, 'lj').replace(/gn/g, 'nj').replace(/sch/g, 'sk').replace(/sc(?=[ei])/g, 'š').replace(/sh/g, 'š').replace(/th/g, 'þ')
    .replace(/kh/g, '\u0001').replace(/x/g, 'ks').replace(/\u0001/g, 'x').replace(/ch/g, 'k').replace(/gh/g, 'g').replace(/c(?=[ei])/g, 'š').replace(/[cq]/g, 'k').replace(/y/g, 'j').replace(/[^a-zšþ ]/g, '').replace(/([^aeiou ])\1/g, '$1').trim();
  function syllables(f) {
    const L = f.split(''), vs = L.map((c, i) => isV(c) ? i : -1).filter(i => i >= 0);
    if (!vs.length) return [f];
    const cut = [0];
    for (let i = 1; i < vs.length; i++) {
      const a = vs[i - 1], b = vs[i], n = b - a - 1;
      cut.push(n <= 1 ? a + 1 : n === 2 ? ('rl'.includes(L[a + 2]) && !'rlmn'.includes(L[a + 1]) ? a + 1 : a + 2) : ('rl'.includes(L[b - 1]) ? b - 2 : b - 1));
    }
    return cut.map((c, i) => L.slice(c, cut[i + 1]).join(''));
  }
  // come si legge: sillabe col trattino, quella con l'accento in grande («so-re-LÌN»)
  DM.lgSay = function (L, f) {
    const st = style(L.k).st, hard = s => s.replace(/g(?=[ei])/g, 'gh').split('').map(c => c === 'j' ? 'i' : c === 'w' ? 'u' : LAT[c] || c).join('');
    return f.split(' ').map(w => {
      const P = syllables(w), n = P.length, at = n === 1 ? 0 : st === 'inizio' ? 0 : st === 'penultima' ? n - 2 : n - 1;
      return P.map((s, i) => { if (i !== at) return hard(s); const v = s.split('').findIndex(isV); return hard(s.slice(0, Math.max(0, v))).toUpperCase().replace(/G$/, 'ei'.includes(s[v]) ? 'GH' : 'G') + (v < 0 ? hard(s).toUpperCase() : ACC[s[v]] + hard(s.slice(v + 1)).toUpperCase()); }).join('-');
    }).join(' ');
  };
  // 🔊 ogni stile lo legge la voce straniera che ha i suoni più vicini; le parole si scrivono come le scriverebbe quella lingua.
  // Se il telefono non ha quella voce resta l'italiana. Il tono cambia un po' da un popolo all'altro.
  const TONGUE = { dolce: ['it', 'italiana'], duro: ['de', 'tedesca'], cantato: ['fi', 'finlandese'], antico: ['es', 'spagnola'], secco: ['tr', 'turca'], misterioso: ['de', 'tedesca', -.18, .7] };
  DM.lgTongue = L => { const T = TONGUE[style(L.k).k]; return { lang: T[0], name: T[1], pitch: Math.round((1 + (T[2] || 0) + (hash(L.s || 0, 61) % 7 - 3) * .05) * 100) / 100, rate: T[3] || .82 }; };
  const SPELL = {
    it: (w, L) => DM.lgSay(L, w).toLowerCase().replace(/-/g, '').replace(/sh(?=[aouàòù])/g, 'sci').replace(/sh(?=[eièì])/g, 'sc').replace(/kh/g, 'k').replace(/th/g, 't').replace(/k(?=[eièì])/g, 'ch').replace(/k/g, 'c'),
    // tedesco: «ch» è il nostro «kh»; la «h» dopo una vocale sarebbe muta; «z» si leggerebbe «ts»; «ie» e «ei» sarebbero un suono solo
    de: w => w.replace(/([aeiou])h(?![aeiou])/g, '$1x').replace(/([aeiou])s(?=[aeiou])/g, '$1ß').replace(/z/g, 's').replace(/v/g, 'w!').replace(/w(?!!)/g, 'u').replace(/!/g, '').replace(/ie/g, 'ije').replace(/e(?=[iu])/g, 'eh').replace(/e$/, 'eh').replace(/š/g, 'sch').replace(/þ/g, 'th').replace(/x/g, 'ch'),
    fi: w => w.replace(/w/g, 'u').replace(/š/g, 'sh').replace(/þ/g, 't').replace(/x/g, 'h').replace(/z/g, 's'),
    // spagnolo: «z» è la «th», «j» è la «kh», e l'accento scritto dice dove cade la voce
    es: (w, L) => {
      const P = syllables(w), n = P.length, st = style(L.k).st, at = n === 1 ? -1 : st === 'inizio' ? 0 : st === 'penultima' ? n - 2 : n - 1;
      return P.map((q, i) => i === at ? q.replace(/[aeiou]/, v => 'áéíóú'['aeiou'.indexOf(v)]) : q).join('').replace(/z/g, 's').replace(/þ/g, 'z').replace(/j/g, 'y').replace(/[xh]/g, 'j').replace(/š/g, 'sh').replace(/w/g, 'u').replace(/k(?=[eiéí])/g, 'qu').replace(/k/g, 'c').replace(/g(?=[eiéí])/g, 'gu');
    },
    tr: w => w.replace(/š/g, 'ş').replace(/þ/g, 't').replace(/x/g, 'h').replace(/j/g, 'y').replace(/w/g, 'v')
  };
  DM.lgVoice = (L, f, lang) => f.split(' ').map(w => (SPELL[lang] || SPELL.it)(w, L)).join(' ');
  // la voce migliore di una lingua tra quelle del telefono (null se non ce n'è): [{ name, lang, localService }]
  const HOME = { it: 'it-it', de: 'de-de', fi: 'fi-fi', es: 'es-es', tr: 'tr-tr' };
  DM.lgBestVoice = function (V, lang) {
    const pts = v => (/premium|enhanced|natural|neural|siri|ottimizzat|migliorat/i.test(v.name + ' ' + (v.voiceURI || '')) ? 8 : 0) + (v.lang.toLowerCase().replace('_', '-') === HOME[lang] ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0) -
      (/eloquence|^(eddy|flo|grandma|grandpa|nonna|nonno|reed|rocko|sandy|shelley)\b|espeak/i.test(v.name) || /eloquence/i.test(v.voiceURI || '') ? 20 : 0);
    return V.filter(v => v && v.lang && v.lang.toLowerCase().split(/[-_]/)[0] === lang).sort((a, b) => pts(b) - pts(a))[0] || null;
  };

  // ---- le parole ----
  // niente parole brutte, nemmeno per caso
  const BAD = /kaz|kak+[oi]|kul[oi]|kak|fi[kg]a|figh|mer?d[ae]|puta|put+an|tro[ij]a|stron[sz]|sega|tet+[ae]|pen[ei]$|pi[ps]i|pis+[ao]|ano$|^ano|nazi|hit+l|neg[rh]|ne[gk]r|gaj|se[kx]s|se[kx]$|fro[ck]i|fot+|bok+in|kojon|kol?jon|ku[nt]t|fuk|fak|šit|dik$|kok$|rape|slut|ebre|juden|duče/;
  // niente parole che in italiano vogliono dire un'altra cosa del vocabolario («no» che vuol dire «tre»)
  const TWIN = new Set(Object.values(IT).map(w => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '')).concat(['ok', 'amen']));
  const clean = f => !TWIN.has(latin(f)) && !BAD.test(f) && !BAD.test(latin(f)) && !!(DM.cleanName ? DM.cleanName(latin(f)) : 1);
  const okForm = f => f.length >= 2 && f.length <= 9 && /[aeiou]/.test(f) && !/[^aeiou]{4}/.test(f) && !/^[^aeiou]{4}|[^aeiou]{3}$/.test(f) && !/[aeiou]{3}/.test(f) && !/(.)\1/.test(f) && clean(f);
  function make(T, d, n) {
    let w = '';
    for (let i = 0; i < n; i++) w += (i ? T.mid[d(T.mid.length)] : d(5) ? T.on[d(T.on.length)] : '') + T.v[d(T.v.length)];
    const e = T.end[d(T.end.length)];
    return e && isV(e[0]) ? w.replace(/[aeiou]+$/, '') + e : w + e;
  }
  const memo = new Map();
  function remember(k, f) { if (!memo.has(k)) { if (memo.size > 60) memo.clear(); memo.set(k, f()); } return memo.get(k); }
  const base = L => remember('b' + L.k + L.s, () => {
    const T = style(L.k), W = {}, used = new Set();
    KEYS.forEach((k, i) => {
      const d = dice(hash(L.s, 1000 + i)), short = i < 5 || k[0] === 'n' || ['citta', 'casa', 'mare', 'porto'].includes(k);
      for (let t = 0; ; t++) {
        const f = make(T, d, short && T.syl[0] > 1 ? 1 + d(2) : T.syl[d(T.syl.length)] + (t > 60 ? 1 : 0));
        if (t < 400 && (!okForm(f) || used.has(f) || f.length < (i < 5 && i !== 1 || k[0] === 'n' ? 2 : 3) || (short && f.length > 5) || (['citta', 'casa', 'porto'].includes(k) && /^[^aeiou]{2}/.test(f)))) continue;   // (con «città», «casa» e «porto» finiscono i nomi: più facili da dire)
        W[k] = f; used.add(f); break;
      }
    });
    return W;
  });
  const swap = (f, c) => (c.w === 'fine' ? (f.endsWith(c.a) ? f.slice(0, f.length - c.a.length) + c.b : f) : f.split(c.a).join(c.b)).replace(/(.)\1/g, '$1');
  const step = (W, c) => { const N = {}; KEYS.forEach(k => { N[k] = c.p ? (k === c.p ? c.v : W[k]) : swap(W[k], c); }); return N; };
  // le parole di adesso
  DM.lgWords = L => remember('w' + L.k + L.s + JSON.stringify(L.ch || []), () => (L.ch || []).reduce(step, base(L)));
  // il viaggio di una parola: [{ f, r: giro, n: popolo del prestito }], dalla più vecchia
  DM.lgTrip = function (L, k) {
    let W = base(L); const T = [{ f: W[k] }];
    (L.ch || []).forEach(c => { W = step(W, c); if (W[k] !== T[T.length - 1].f) T.push(c.p ? { f: W[k], r: c.r, n: c.n } : { f: W[k], r: c.r }); });
    return T;
  };
  const sounds = (L, f) => (L.ch || []).filter(c => !c.p).reduce(swap, f);   // un nome antico coi suoni di adesso
  // due parole attaccate («città del mare»)
  function join(a, b) {
    if (isV(a[a.length - 1]) && isV(b[0])) a = a.slice(0, -1);
    let f = (a + b).replace(/(.)\1/g, '$1');
    if (/[^aeiou]{4}/.test(f) || (/[^aeiou]{2}$/.test(a) && /^[^aeiou]{2}/.test(b))) f = a + 'a' + b;
    return f;
  }

  // ---- la lingua di un popolo ----
  const gap = h => LG.every - LG.vary + h % (2 * LG.vary + 1);
  DM.lgNew = (k, s) => ({ k: style(k).k, s: s >>> 0 });
  DM.lgOf = function (G, o) {
    const q = on(G) && G.players[o];
    if (!q || q.reb || !q.cu) return null;
    if (!q.lg) {   // i bot (e le partite cominciate prima delle lingue): dal numero della partita, uguale su tutti i telefoni
      const h = hash(G.seed || 1, 31 + o * 7), free = DM.LG_STYLES.filter(z => !G.players.some(p => p.lg && p.lg.k === z.k)), L = free.length ? free : DM.LG_STYLES;
      const N = DM.lgNew(L[h % L.length].k, hash(h, 5)), T = rn(G) <= 2 && DM.isBot && DM.isBot(G, o) && DM.CU_NAMES.includes(q.cu.n) ? DM.lgTribe(G, o, N) : null;
      if (T) q.cu.n = T.n;   // (nelle partite già cominciate il popolo tiene il suo nome)
      give(G, o, N);
    }
    return q.lg;
  };
  function give(G, o, L) {
    const q = G.players[o];
    q.lg = { k: L.k, s: L.s, ch: (L.ch || []).map(c => Object.assign({}, c, { r: 0 })), nx: rn(G) + gap(hash(L.s, rn(G) + o)) };
    // le città che avevano già un nome a caso (prima della scelta della cultura) lo prendono nella lingua nuova
    if (G.story && G.story.nm) G.sites.filter(s => isCity(s) && s.o === o && !(G.lgc && G.lgc[s.id]) && (rn(G) <= 2 || !G.story.nm[s.id])).forEach(s => {
      const was = G.story.nm[s.id], n = DM.lgCity(G, s);
      if (!n) return;
      G.story.nm[s.id] = n;
      (G.story.ev || []).forEach(e => { if (e.k === 'start' && e.st) e.st.forEach(z => { if (z[0] === o && z[1] === was) z[1] = n; }); });
    });
  }
  DM.lgScan = G => { if (on(G)) G.players.forEach((q, o) => { if (q.cu && !q.lg) DM.lgOf(G, o); }); };

  // ---- i nomi ----
  function place(G, s) {   // che posto è: le parole che gli vanno bene, dalla più adatta
    const n = {}, at = (x, y) => { const b = DM.bAt(G, x, y); if (b) n[b] = (n[b] || 0) + 1; };
    for (let r = 0; r <= 1.2; r += .4) for (let i = 0; i < 12; i++) at(s.x + Math.cos(i * Math.PI / 6) * r, s.y + Math.sin(i * Math.PI / 6) * r);
    const name = b => String((DM.BIOME_NAME || {})[b] || '').toLowerCase(), has = re => Object.keys(n).filter(b => re.test(name(b))).reduce((t, b) => t + n[b], 0), P = [];
    if (has(/^mare|costa/) > 1) P.push('mare');
    if (has(/fium|lag/) > 0) P.push('fiume');
    [['bosco', /bosc|forest|giungl|taiga/], ['neve', /tundra|ghiacc|banchis|nev/], ['sabbia', /desert/], ['fuoco', /lavic|vulcan/], ['monte', /montagn/]].forEach(([k, re]) => { if (has(re) > 5) P.push(k); });
    return P;
  }
  const names = G => new Set(Object.values((G.story && G.story.nm) || {}).concat(G.sites.map(z => z.name)).filter(Boolean).map(z => z.toLowerCase()));
  // il nome di una città nella lingua di chi la fonda ('' se il popolo non ha ancora una lingua)
  DM.lgCity = function (G, s, o) {
    o = o === undefined ? s.o : o;
    const L = isCity(s) ? DM.lgOf(G, o) : null;
    if (!L) return '';
    const W = DM.lgWords(L), P = place(G, s), used = names(G), any = ['sole', 'stella', 'luna', 'vento', 'oro', 'pane', 'terra', 'grande', 'nuovo', 'pace', 'cielo', 'ferro', 'strada', 'amico', 'madre', 'spada', 'mare', 'monte', 'bosco'];
    const d = dice(hash(L.s, s.id * 13 + rn(G)));
    for (let t = 0; t < 80; t++) {
      const a = P.length && t < 12 && d(3) ? P[d(P.length)] : any[d(any.length)], b = a === 'mare' && !d(3) ? 'porto' : d(4) ? 'citta' : 'casa', f = join(W[a], W[b]), n = Cap(latin(f));
      if (f.length > 11 || n.length > 14 || used.has(n.toLowerCase()) || !clean(f)) continue;
      (G.lgc = G.lgc || {})[s.id] = { o, m: [a, b], f };
      return n;
    }
    return '';
  };
  const DEL = { citta: 'Città', casa: 'Casa', porto: 'Porto' }, ART = { mare: 'del mare', fiume: 'del fiume', monte: 'del monte', bosco: 'del bosco', sabbia: 'della sabbia', neve: 'della neve', fuoco: 'del fuoco', sole: 'del sole', stella: 'della stella', luna: 'della luna', vento: 'del vento', oro: 'dell’oro', pane: 'del pane', terra: 'della terra', pace: 'della pace', cielo: 'del cielo', ferro: 'del ferro', strada: 'della strada', amico: 'dell’amico', madre: 'della madre', spada: 'della spada' };
  const mean = m => m[0] === 'grande' ? (m[1] === 'citta' ? 'Grande città' : m[1] === 'casa' ? 'Grande casa' : 'Grande porto') : m[0] === 'nuovo' ? (m[1] === 'citta' ? 'Città nuova' : m[1] === 'casa' ? 'Casa nuova' : 'Porto nuovo') : DEL[m[1]] + ' ' + ART[m[0]];
  // l'assaggio di una lingua, per sceglierla: «Città del mare»
  DM.lgSample = function (L) { const W = DM.lgWords(L), f = join(W.mare, W.citta); return { L, f, n: Cap(latin(f)), mean: mean(['mare', 'citta']), say: DM.lgSay(L, f) }; };
  // la scritta di una città: { o, L, f: i segni, n: il nome, mean: cosa vuol dire, say }. Un nome scelto dal giocatore si scrive con le lettere del suo popolo
  DM.lgSign = function (G, s) {
    if (!on(G) || !isCity(s)) return null;
    const C = (G.lgc || {})[s.id], own = !!s.name, o = own ? (s.nl !== undefined && s.nlT === s.name ? s.nl : s.o) : C ? C.o : -1;
    const L = o >= 0 ? DM.lgOf(G, o) : null;
    if (!L) return null;
    if (own) { const f = DM.lgSigns(s.name); return f ? { o, L, f, n: s.name } : null; }
    return { o, L, f: C.f, n: Cap(latin(C.f)), mean: mean(C.m), say: DM.lgSay(L, C.f) };
  };
  // dopo una conquista: il nome nuovo, nella lingua del padrone
  DM.lgCanName = (G, s) => { const Z = DM.lgSign(G, s); return on(G) && isCity(s) && !s.ab && s.o === G.p && !!DM.lgOf(G, s.o) && (!Z || Z.o !== s.o); };
  DM.lgRename = function (G, s) {
    if (!DM.lgCanName(G, s)) return 'Questa città ha già un nome nella vostra lingua.';
    const was = s.name || (G.story && G.story.nm[s.id]) || DM.nameOf(s.k), n = DM.lgCity(G, s);
    if (!n) return 'Non si trova un nome adatto: scrivilo tu.';
    delete s.name; delete s.nl; delete s.nlT;
    if (G.story) G.story.nm[s.id] = n; else s.name = n;
    return '🗣️ ' + was + ' adesso si chiama ' + n + ' («' + mean(G.lgc[s.id].m) + '»).';
  };
  // i nomi della gente: { m, f, d } come DM.ROYAL (js/dinastie.js), coi suoni di adesso
  DM.lgPeople = function (G, o) {
    const L = DM.lgOf(G, o);
    if (!L) return null;
    return remember('p' + L.k + L.s + (L.ch || []).filter(c => !c.p).map(c => c.a + c.b + (c.w || '')).join(','), () => {
      const T = style(L.k), out = { m: [], f: [], d: [], pm: [], pf: [], c: [] }, used = new Set();   // sovrani, dinastie, poi la gente comune e i cognomi
      Object.keys(out).forEach((g, gi) => {
        const d = dice(hash(L.s, 9000 + gi));
        for (let t = 0; t < 900 && out[g].length < (g === 'd' ? 12 : 14); t++) {
          let f = make(T, d, 2 + (d(3) === 0 ? 1 : 0));
          if (g === 'f' || g === 'pf') f = isV(f[f.length - 1]) ? f.slice(0, -1) + 'aei'[d(3)] : f + 'aei'[d(3)]; else if ((g === 'm' || g === 'pm') && f.endsWith('a')) f = f.slice(0, -1) + 'o';
          f = sounds(L, f);
          if (f.length < 4 || f.length > 8 || !okForm(f) || used.has(f)) continue;
          used.add(f); out[g].push(Cap(latin(f)));
        }
      });
      return Object.values(out).every(z => z.length > 5) ? out : null;
    });
  };
  // 🎖️ un eroe di guerra (js/story.js): nome e cognome, o la parola scritta sul mezzo («Skar»)
  const ARMS = ['fuoco', 'spada', 'ferro', 'vento', 'stella', 'guerra', 'luna', 'sole', 'nemico', 'monte', 'cielo', 'madre'];
  DM.lgHero = function (G, o, person, h) {
    const P = DM.lgPeople(G, o);
    return !P ? '' : person ? P.pm[h % P.pm.length] + ' ' + P.c[(h >>> 8) % P.c.length] : '«' + Cap(latin(DM.lgWords(DM.lgOf(G, o))[ARMS[h % ARMS.length]])) + '»';
  };
  // 🎭 il nome del popolo: una parola della lingua («Skold», mare) o «popolo del…»; i = un altro. { n, mean }
  const FOLKS = ['mare', 'monte', 'bosco', 'fiume', 'sole', 'luna', 'stella', 'vento', 'fuoco', 'ferro', 'neve', 'cielo', 'terra', 'sabbia', 'spada', 'oro'];
  DM.lgTribe = function (G, o, L, i) {
    const W = DM.lgWords(L), d = dice(hash(L.s, 7000 + (i || 0))), used = new Set(G.players.map((q, j) => j !== o && q.cu ? q.cu.n.toLowerCase() : ''));
    for (let t = 0; t < 60; t++) {
      const a = FOLKS[d(FOLKS.length)], one = W[a].length > 3 && d(3) > 0, f = one ? W[a] : join(W[a], W.popolo), n = Cap(latin(f));
      if (n.length < 4 || n.length > Math.min(11, DM.CU.nameMax) || used.has(n.toLowerCase()) || !clean(f)) continue;
      return { n, mean: one ? IT[a] : 'popolo ' + ART[a] };
    }
    return null;
  };
  // il dio di una religione nuova: una cosa del cielo o della terra, nella lingua dei più numerosi { n, m }
  DM.lgGod = function (G, s, i) {
    const L = isCity(s) ? DM.lgOf(G, DM.cuList(G, s)[0].o) : null;
    if (!L) return null;
    const K = ['sole', 'luna', 'mare', 'stella', 'cielo', 'fuoco', 'terra', 'vento', 'monte', 'madre'], k = K[hash(L.s, s.id + (i || 0) * 17 + rn(G)) % K.length];
    return { n: Cap(latin(DM.lgWords(L)[k])), m: k };
  };

  // ---- 🔄 la lingua cambia ----
  const RULES = [['k', 'h'], ['k', 'x'], ['p', 'f'], ['b', 'v'], ['t', 'þ'], ['t', 'd'], ['d', 't'], ['d', 'z'], ['s', 'š'], ['s', 'z'], ['z', 's'], ['v', 'f'], ['v', 'b'], ['w', 'v'], ['g', 'k'], ['g', 'h'], ['h', ''], ['x', 'h'], ['x', 'k'], ['þ', 't'], ['þ', 's'], ['f', 'h'], ['m', 'n'], ['r', 'l'], ['l', 'r'], ['n', 'm'], ['j', 'i'],
    ['e', 'i'], ['o', 'u'], ['a', 'o'], ['a', 'e'], ['i', 'e'], ['u', 'o'], ['ai', 'e'], ['a', '', 'fine'], ['e', '', 'fine'], ['o', '', 'fine'], ['i', '', 'fine'], ['s', '', 'fine'], ['n', '', 'fine'], ['r', '', 'fine'], ['t', '', 'fine'], ['k', '', 'fine']].map(z => z[2] ? { a: z[0], b: z[1], w: z[2] } : { a: z[0], b: z[1] });
  const fits = W => KEYS.every(k => okForm(W[k])) && new Set(KEYS.map(k => W[k])).size === KEYS.length;
  const LOAN = { mar: ['mare', 'nave', 'porto'], guer: ['guerra', 'spada', 'nemico'], lab: ['ferro', 'monte', 'fuoco'], merc: ['oro', 'porto', 'strada'], cont: ['pane', 'terra', 'sole'], prol: ['popolo', 'madre', 'casa'] };
  function sound(G, o, L) {
    const W = DM.lgWords(L), h = hash(L.s, rn(G) * 3 + 1);
    const old = (L.ch || []).filter(z => !z.p), back = (c, n) => old.slice(-n).some(z => z.a === c.b && z.b === c.a);   // un suono non torna subito com'era
    const find = (min, n) => RULES.filter(c => { if (back(c, n)) return false; const N = step(W, c), m = KEYS.filter(k => N[k] !== W[k]).length; return m >= min && m <= KEYS.length * .7 && fits(N); });
    let R = find(4, 99);
    if (!R.length) R = find(2, 3);   // nelle partite lunghissime ci si accontenta di meno
    return R.length ? Object.assign({ r: rn(G) }, R[h % R.length]) : null;
  }
  // la parola di un popolo straniero, detta coi suoni nostri
  function adapt(L, f) {
    const mine = new Set(KEYS.map(k => DM.lgWords(L)[k]).join('')), LIKE = { x: 'kh', š: 's', þ: 't', z: 's', h: 'x', w: 'v', j: 'i', f: 'v', v: 'f', b: 'p', p: 'b', d: 't', t: 'd', g: 'k', k: 'g', r: 'l', l: 'r', m: 'n', n: 'm', s: 'z', o: 'u', u: 'o', e: 'i', i: 'e', a: 'e' };
    return f.split('').map(c => mine.has(c) ? c : (LIKE[c] || '').split('').find(z => mine.has(z)) || c).join('').replace(/(.)\1/g, '$1');
  }
  function loan(G, o, L) {
    const best = {};
    G.sites.filter(s => isCity(s) && s.o === o && !s.ab && s.cu).forEach(s => DM.cuList(G, s).forEach(c => { if (c.o !== o && c.v > LG.pct && G.players[c.o] && G.players[c.o].cu) best[c.o] = Math.max(best[c.o] || 0, c.v); }));
    const from = Object.keys(best).map(Number).sort((a, b) => best[b] - best[a] || a - b), W = DM.lgWords(L);
    for (const i of from) {
      const F = DM.lgOf(G, i), V = F && DM.lgWords(F);
      if (!V) continue;
      const pref = LOAN[G.players[i].cu.t] || [], all = pref.concat(['amico', 'grazie', 'ciao', 'pane', 'strada', 'casa', 'nave', 'oro'].filter(k => !pref.includes(k)));
      for (const k of all) {
        if ((L.ch || []).some(c => c.p === k)) continue;
        const v = adapt(L, V[k]), c = { r: rn(G), p: k, v, n: DM.cuName(G, i) };
        if (v !== W[k] && fits(step(W, c))) return c;
      }
    }
    return null;
  }
  const ex = (A, B) => { const k = ['mare', 'citta', 're', 'casa', 'ciao', 'pane', 'sole'].concat(KEYS).find(z => A[z] !== B[z]); return '«' + latin(A[k]) + '» → «' + latin(B[k]) + '» (' + IT[k] + ')'; };
  const soundText = c => c.w ? 'la «' + latin(c.a) + '» in fondo alle parole non si dice più' : c.b ? 'la «' + latin(c.a) + '» è diventata «' + latin(c.b) + '»' : 'la «' + latin(c.a) + '» non si dice più';
  DM.lgChangeText = c => c.p ? of(c.n, 'da') + ' è arrivata «' + latin(c.v) + '» (' + IT[c.p] + ')' : soundText(c);
  DM.lgTurn = function (G, o) {
    if (!on(G) || G.phase !== 'play') return '';
    DM.lgScan(G);
    G.sites.forEach(s => { if (isCity(s) && s.name && s.nlT !== s.name) { s.nl = s.o; s.nlT = s.name; } else if (!s.name && s.nlT) { delete s.nl; delete s.nlT; } });   // di che popolo sono i nomi scritti a mano
    const q = G.players[o], L = q && !q.out && DM.lgOf(G, o);
    if (!L || rn(G) < L.nx) return '';
    L.nx = rn(G) + gap(hash(L.s, rn(G) + o));
    if (L.lk) return '';
    const W0 = DM.lgWords(L), a = sound(G, o, L), msg = [];
    if (a) { L.ch.push(a); msg.push(soundText(a) + ', per esempio ' + ex(W0, DM.lgWords(L))); }
    const b = loan(G, o, L);
    if (b) { L.ch.push(b); msg.push(DM.lgChangeText(b)); }
    if (!msg.length) return '';
    const t = msg.join('; ');
    if (DM.storyPush) DM.storyPush(G, { k: 'king', a: o, x: 'La lingua ' + of(DM.cuName(G, o)) + ' cambiò: ' + (a ? soundText(a).replace('non si dice più', 'non si disse più').replace('è diventata', 'diventò') : '') + (a && b ? '; ' : '') + (b ? DM.lgChangeText(b).replace('è arrivata', 'arrivò') : '') + '.', pv: DM.storyFor ? DM.storyFor(G, o, 1) : undefined });
    return ' 🗣️ La tua lingua è cambiata: ' + t + '.';
  };
  DM.lgLock = function (G) {
    const L = DM.lgOf(G, G.p);
    if (!L) return '';
    if (L.lk) { delete L.lk; return '🔓 La lingua ' + of(DM.cuName(G, G.p)) + ' può di nuovo cambiare.'; }
    L.lk = 1;
    return '🔒 L’Accademia custodisce la lingua ' + of(DM.cuName(G, G.p)) + ': suoni e parole restano così.';
  };
  // quante parole di due lingue si somigliano (almeno metà dei suoni in comune)
  const lev = (a, b) => { let P = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const N = [i]; for (let j = 1; j <= b.length; j++) N[j] = Math.min(P[j] + 1, N[j - 1] + 1, P[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); P = N; } return P[b.length]; };
  DM.lgLike = (A, B) => { const a = DM.lgWords(A), b = DM.lgWords(B); return KEYS.filter(k => lev(a[k], b[k]) / Math.max(a[k].length, b[k].length) < .5).length; };
  DM.lgCount = KEYS.length;

  // ---- ✍️ le lettere: un disegno per suono (linee in un riquadro 10 × 14), dallo stile e dal numero della lingua ----
  const dot = (x, y) => `M${x - .45} ${y}a.45 .45 0 1 0 .9 0a.45 .45 0 1 0 -.9 0`, ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const INK = {
    dolce: [['M8 3C4 0 1 4 4 7C8 10 5 14 1 12', 'M8 2C1 1 0 13 8 12', 'M2 2C1 13 9 13 8 2', 'M2 12C1 1 9 1 8 12', 'M3 2C10 1 9 8 4 7M4 7C10 7 9 13 2 12', 'M8 12C8 4 7 1 4 2C0 4 3 10 8 7', 'M2 2C4 2 4 12 9 11', 'M2 13C6 11 8 6 6 2C3 0 2 5 8 6'],
      ['', 'M4 7C6 5 8 9 10 6', ring(5, 7, 1.2), 'M2 14.6C4 13 6 16 8 14.4', 'M2 .2C4 -1.4 6 1.4 8 -.3', dot(5, 7), dot(9, 5), dot(3, 15)]],
    duro: [['M3 0V14', 'M7 0V14', 'M2 0V14M8 0V14', 'M5 0V14', 'M2 14L8 0', 'M2 0L8 14'],
      ['M3 1L8 5', 'M3 5L8 9', 'M3 1L8 4L3 8', 'M2 4L8 10', 'M8 4L2 10', 'M5 0L9 4M5 0L1 4', 'M5 14L9 10M5 14L1 10', 'M2 3L8 3M2 7L8 7', 'M3 7L8 3M3 7L8 11', 'M7 3L2 7L7 11']],
    cantato: [['M1 4Q3 0 5 4T9 4', 'M1 7Q3 3 5 7T9 7', 'M1 10Q3 6 5 10T9 10', 'M1 3Q5 15 9 3', 'M1 11Q5 -1 9 11', 'M2 1Q9 4 5 7T8 13', 'M8 1Q1 4 5 7T2 13'],
      ['', dot(5, 0), dot(5, 14), dot(3, 0) + dot(7, 0), dot(3, 14) + dot(7, 14), 'M1 14Q3 11 5 14T9 14', 'M1 0Q3 -3 5 0T9 0', ring(5, 7, 1.3), 'M5 2V12']],
    antico: [['M1 13L5 1L9 13', 'M2 1V13M8 1V13', 'M1 1H9M5 1V13', 'M2 13V1H8', ring(5, 7, 4.4), 'M1 1L5 13L9 1', 'M8 1L2 13H8', 'M8 1H2V13H8', 'M1 13V1L9 13V1'],
      ['', 'M3 7H7', 'M5 4V10', 'M1 15H9', dot(5, 7), 'M1 -1H9', 'M8 4L2 7L8 10', dot(9.5, 13)]],
    secco: [['M1 1H9V13', 'M1 1V13H9', 'M9 1H1V7H9', 'M1 7H9V13H1', 'M1 1H9V13H1Z', 'M1 13V4H9V13', 'M1 1V10H9V1', 'M5 1V13M1 13H9', 'M1 1H9M5 1V9H1'],
      ['', 'M5 4V10', 'M3 7H7', 'M5 7V13', 'M5 1V5', 'M3.5 10H6.5', dot(5, 4), dot(5, 10), 'M1 15H9']],
    misterioso: [[ring(5, 7, 4.5), ring(5, 7, 2.6), 'M1 7A4 4 0 0 1 9 7', 'M1 7A4 4 0 0 0 9 7', 'M5 1V13', ring(5, 4, 3), ring(5, 10, 3), 'M8 2A5.5 5.5 0 1 0 8 12'],
      [dot(5, 7), dot(5, 0), dot(5, 14), dot(3, 7) + dot(7, 7), dot(5, 5) + dot(5, 9), dot(1, 1) + dot(9, 1), 'M5 7V15', 'M5 -1V7', dot(2, 14) + dot(5, 14) + dot(8, 14), 'M1 7H9']]
  };
  const SIGNS = 'aeioujwpbtdkgfvþszšxhmnrl'.split('');
  // { segno: { d: il disegno (path SVG), mir: 1 allo specchio } }
  DM.lgLetters = L => remember('l' + L.k + L.s, () => {
    const d = dice(hash(L.s, 4242)), mix = A => { A = A.slice(); for (let i = A.length - 1; i > 0; i--) { const j = d(i + 1); [A[i], A[j]] = [A[j], A[i]]; } return A; };
    const [B, M] = INK[style(L.k).k], b = mix(B), all = [];
    // ogni tratto di base prende segni diversi: le lettere vicine non si confondono
    const ms = b.map(() => mix(M));
    for (let r = 0; r < M.length; r++) b.forEach((z, i) => all.push(z + ms[i][r]));
    const O = {}; mix(SIGNS).forEach((s, i) => { O[s] = { d: all[i], mir: L.k !== 'antico' && L.s % 2 ? 1 : 0 }; });
    return O;
  });
  // le lettere che servono per le parole di adesso
  DM.lgAlphabet = L => { const T = KEYS.map(k => DM.lgWords(L)[k]).join(''); return SIGNS.filter(s => T.includes(s)); };
  const HOW = { š: 'come «sci»', þ: 'come l’inglese «think», la lingua tra i denti', x: 'una «c» raschiata in gola', h: 'un soffio', j: 'come «ieri»', w: 'come «uomo»', g: 'sempre dura, come «gatto»', k: 'come «casa»', z: 'come «zero»' };
  DM.lgHow = s => HOW[s] || '';

  // ---- la scelta e il turno ----
  const cu0 = DM.cuChoose;
  DM.cuChoose = function (G, o, t, name, L) {
    const T = L && !String(name || '').trim() ? DM.lgTribe(G, o, L) : null, r = cu0.call(this, G, o, t, T ? T.n : name);
    if (r.msg) { if (L && G.players[o].cu) give(G, o, L); DM.lgScan(G); }
    return r;
  };
  const end0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = end0.apply(this, arguments);
    if (on(G) && G.phase === 'play') { const m = DM.lgTurn(G, G.p); if (m) { DM.tellOnly(G, G.p, m); if (DM.realmNews) DM.realmNews(G, G.p, m.replace('La tua lingua', 'La loro lingua')); } }
    return r;
  };
})(globalThis.DM = globalThis.DM || {});
