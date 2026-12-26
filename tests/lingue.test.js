// 🧪 👑 Regni: 🗣️ le lingue inventate (js/lingue.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
const KEYS = DM.LG_WORDS.flatMap(g => g[1].map(w => w[0]));
const game = (np = 2) => { const G = testGame({ np }); G.regni = 1; G.p = 0; G.round = 1; DM.foodInit(G); return G; };
const named = np => { const G = game(np); DM.storySetup(G); DM.storyCheck(G, -1); G.players.forEach((q, o) => { delete q.cu; delete q.lg; DM.cuChoose(G, o, DM.CULTURES[o].k, ['Norreni', 'Velari', 'Doresi'][o], o ? undefined : DM.lgNew('duro', 1234)); }); return G; };

test('🗣️ Le parole: 46, tutte diverse, leggibili, e uguali per la stessa lingua', () => {
  assert.equal(KEYS.length, DM.lgCount);
  DM.LG_STYLES.forEach(T => { for (let s = 0; s < 60; s++) {
    const W = DM.lgWords(DM.lgNew(T.k, s * 991)), v = KEYS.map(k => W[k]);
    assert.equal(new Set(v).size, KEYS.length);
    v.forEach(f => { assert.match(f, /^[a-zšþ]{2,9}$/); assert.match(f, /[aeiou]/); assert.ok(DM.cleanName(DM.lgLatin(f)), f); assert.ok(!['no', 'si', 're', 'mare', 'ok'].includes(DM.lgLatin(f)), f); });
  } });
  assert.deepEqual(DM.lgWords(DM.lgNew('dolce', 5)), DM.lgWords({ k: 'dolce', s: 5, ch: [] }));
  assert.notDeepEqual(DM.lgWords(DM.lgNew('dolce', 5)), DM.lgWords(DM.lgNew('dolce', 6)));
});

test('🗣️ Come si legge: un solo accento, dove lo vuole lo stile; la voce italiana', () => {
  assert.equal(DM.lgSay({ k: 'dolce' }, 'sorelin'), 'so-re-LÌN'); assert.equal(DM.lgSay({ k: 'duro' }, 'skarvold'), 'SKÀR-vold'); assert.equal(DM.lgSay({ k: 'antico' }, 'mogeda'), 'mo-GHÈ-da');
  assert.equal(DM.lgVoice({ k: 'duro' }, 'kerša'), 'chèrscia'); assert.equal(DM.lgLatin('šaþex'), 'shathekh');
  DM.LG_STYLES.forEach(T => { const L = DM.lgNew(T.k, 77), W = DM.lgWords(L); KEYS.forEach(k => assert.equal(DM.lgSay(L, W[k]).match(/[ÀÈÌÒÙ]/g).length, 1)); });
});

test('🔊 La voce: ogni stile la sua, le parole scritte per quella lingua, e l’italiana se manca', () => {
  const v = (k, f, l) => DM.lgVoice({ k }, f, l);
  assert.equal(v('duro', 'kerša', 'de'), 'kerscha'); assert.equal(v('duro', 'zavex', 'de'), 'sawech'); assert.equal(v('duro', 'boh', 'de'), 'boch'); assert.equal(v('duro', 'wose', 'de'), 'uoßeh');
  assert.equal(v('antico', 'mogeda', 'es'), 'moguéda'); assert.equal(v('antico', 'þekis', 'es'), 'zéquis'); assert.equal(v('antico', 'xaz', 'es'), 'jas');
  assert.equal(v('secco', 'šijak', 'tr'), 'şiyak'); assert.equal(v('cantato', 'wuhai', 'fi'), 'uuhai'); assert.equal(v('dolce', 'kel mar', 'it'), 'chèl màr');
  DM.LG_STYLES.forEach(T => { for (let s = 0; s < 40; s++) { const L = DM.lgNew(T.k, s * 7), W = DM.lgWords(L), Z = DM.lgTongue(L); assert.ok(Z.pitch >= .65 && Z.pitch <= 1.15); KEYS.forEach(k => assert.match(DM.lgVoice(L, W[k], Z.lang), /^[a-zàèìòùáéíóúßş]+$/)); } });
  const V = [{ name: 'Eddy (Tedesco)', lang: 'de-DE', localService: true }, { name: 'Anna', lang: 'de-DE', localService: true }, { name: 'Paulina', lang: 'es-MX' }, { name: 'Mónica', lang: 'es-ES' }, { name: 'Alice', lang: 'it-IT' }, { name: 'Alice (Enhanced)', lang: 'it_IT' }];
  assert.equal(DM.lgBestVoice(V, 'de').name, 'Anna'); assert.equal(DM.lgBestVoice(V, 'es').name, 'Mónica'); assert.equal(DM.lgBestVoice(V, 'it').name, 'Alice (Enhanced)'); assert.equal(DM.lgBestVoice(V, 'tr'), null); assert.equal(DM.lgBestVoice([], 'it'), null);
});

test('🗣️ Le lettere: un disegno diverso per ogni suono, nuove con un’altra lingua, ferme quando la lingua cambia', () => {
  DM.LG_STYLES.forEach(T => { for (let s = 0; s < 40; s++) {
    const A = DM.lgLetters(DM.lgNew(T.k, s * 31)), d = Object.values(A).map(z => z.d);
    assert.equal(d.length, 25); assert.ok(d.every(z => /^M/.test(z))); assert.equal(new Set(d).size, 25, T.k + s);
  } });
  const L = DM.lgNew('misterioso', 9), a = JSON.stringify(DM.lgLetters(L)); L.ch = [{ r: 50, a: 'a', b: 'o' }];
  assert.equal(JSON.stringify(DM.lgLetters(L)), a); assert.notEqual(JSON.stringify(DM.lgLetters(DM.lgNew('misterioso', 10))), a);
});

test('🗣️ Scegliendo la cultura si ha la lingua; la Capitale prende un nome che vuol dire qualcosa, anche nella Storia', () => {
  const G = named(2), c = DM.capitalOf(G, 0), Z = DM.lgSign(G, c), W = DM.lgWords(G.players[0].lg);
  assert.equal(G.players[0].lg.k, 'duro'); assert.equal(G.players[0].lg.s, 1234); assert.notEqual(G.players[1].lg.k, 'duro', 'gli altri un altro stile');
  assert.equal(G.story.nm[c.id], Z.n); assert.ok(Z.mean && Z.say); assert.ok(Z.f.startsWith(W[G.lgc[c.id].m[0]].slice(0, 2)));
  assert.ok(DM.storyText(G).map(t => t.paras.join(' ')).join(' ').includes(Z.n));
  c.name = 'Fortezza Cielo'; const Y = DM.lgSign(G, c); assert.equal(Y.n, 'Fortezza Cielo'); assert.equal(Y.mean, undefined); assert.equal(Y.f, 'fortesa šjelo'.replace('esa', 'eza').replace('šj', 'ši'));
  const H = testGame({ np: 2 }); DM.storySetup(H); assert.equal(DM.lgOf(H, 0), null, 'fuori da Regni niente'); assert.equal(DM.lgSign(H, DM.capitalOf(H, 0)), null);
});

test('🗣️ Una città conquistata tiene il nome di prima; il padrone nuovo può cambiarlo', () => {
  const G = named(2), c = DM.capitalOf(G, 1), was = G.story.nm[c.id]; assert.equal(DM.lgCanName(G, c), false);
  c.k = 'citta'; c.o = 0; assert.equal(DM.lgSign(G, c).n, was); assert.equal(DM.lgSign(G, c).o, 1); assert.equal(DM.lgCanName(G, c), true);
  assert.match(DM.lgRename(G, c), new RegExp(was + ' adesso si chiama ')); assert.equal(DM.lgSign(G, c).o, 0); assert.notEqual(G.story.nm[c.id], was); assert.equal(DM.lgCanName(G, c), false);
});

test('🗣️ Sovrani, dinastie e religioni coi nomi della lingua', () => {
  const G = named(2), P = DM.lgPeople(G, 0); DM.dyScan(G); const S = G.players[0].dy;
  assert.ok(P.m.concat(P.f).includes(S.K.n)); assert.ok(P.d.includes(S.d)); assert.ok(P.f.every(n => /[aei]$/.test(n)));
  const c = DM.capitalOf(G, 0), g = DM.lgGod(G, c, 1); assert.equal(g.n.toLowerCase(), DM.lgLatin(DM.lgWords(G.players[0].lg)[g.m]));
});

test('🗣️ Popoli, gente ed eroi coi nomi della lingua; le partite già cominciate tengono i loro', () => {
  DM.LG_STYLES.forEach(T => { for (let s = 0; s < 30; s++) {
    const G = game(2), L = DM.lgNew(T.k, s * 53), Z = DM.lgTribe(G, 0, L); assert.ok(Z && Z.n.length >= 4 && Z.n.length <= 11 && Z.mean); assert.deepEqual(DM.lgTribe(G, 0, L), Z);
    const W = DM.lgWords(L); assert.ok(Z.mean.startsWith('popolo ') || Object.values(W).some(f => DM.lgLatin(f) === Z.n.toLowerCase()), 'una parola vera, senza niente in fondo');
  } });
  const G = game(2); G.players.forEach(q => { delete q.cu; }); const L = DM.lgNew('duro', 1234), n = DM.lgTribe(G, 0, L).n; assert.match(DM.cuChoose(G, 0, 'guer', '', L).msg, new RegExp(n)); assert.equal(DM.cuName(G, 0), n);
  DM.cuChoose(G, 1, 'mar', 'Velari', DM.lgNew('dolce', 5)); assert.equal(DM.cuName(G, 1), 'Velari', 'quello scritto resta');
  const P = DM.lgPeople(G, 0), all = Object.values(P).flat(); assert.equal(new Set(all).size, all.length); assert.ok(P.pm.length > 5 && P.pf.length > 5 && P.c.length > 5);
  const H = DM.lgHero(G, 0, true, 12345).split(' '); assert.ok(P.pm.includes(H[0]) && P.c.includes(H[1])); assert.match(DM.lgHero(G, 0, false, 7), /^«[A-Z][a-z]+»$/);
  const B = r => { const K = game(2); K.round = r; DM.setBot(K, 1, 'normale'); K.players[1].cu = { t: 'mar', n: 'Velari' }; delete K.players[1].lg; DM.lgOf(K, 1); return DM.cuName(K, 1); };
  assert.notEqual(B(1), 'Velari'); assert.equal(B(20), 'Velari'); assert.equal(DM.lgDe('Skold', ''), 'gli Skold'); assert.equal(DM.lgDe('Velari', ''), 'i Velari');
});

test('🔄 La lingua cambia una volta ogni 40-60 giri; le parole restano diverse e le città tengono il nome', () => {
  DM.LG_STYLES.forEach((T, n) => {
    const G = named(2), L = G.players[0].lg = Object.assign(DM.lgNew(T.k, 50 + n), { ch: [], nx: 50 }), c = DM.capitalOf(G, 0), was = G.story.nm[c.id], at = [];
    for (G.round = 1; G.round <= 600; G.round++) if (DM.lgTurn(G, 0)) at.push(G.round);
    assert.ok(at.length >= 7, T.k + ' ' + at); at.slice(1).forEach((r, i) => assert.ok(r - at[i] >= 40, at.join()));
    const W = DM.lgWords(L); assert.equal(new Set(KEYS.map(k => W[k])).size, KEYS.length); assert.equal(G.story.nm[c.id], was);
    assert.ok(KEYS.some(k => DM.lgTrip(L, k).length > 2)); KEYS.forEach(k => assert.equal(DM.lgTrip(L, k).pop().f, W[k]));
  });
});

test('🔄 I prestiti: solo con gli stranieri sopra il 20%, prima le parole in cui sono bravi', () => {
  const G = named(2), c = DM.capitalOf(G, 0), L = G.players[0].lg; G.players[1].cu.t = 'mar';
  c.cu = { 0: 80, 1: 20 }; G.round = L.nx; DM.lgTurn(G, 0); assert.ok(!L.ch.some(z => z.p), 'al 20% no');
  c.cu = { 0: 79, 1: 21 }; G.round = L.nx; const m = DM.lgTurn(G, 0), p = L.ch.find(z => z.p);
  assert.match(m, /dai Velari è arrivata «/); assert.ok(['mare', 'nave', 'porto'].includes(p.p)); assert.equal(p.n, 'Velari'); assert.equal(DM.lgTrip(L, p.p).pop().n, 'Velari');
});

test('🔒 L’Accademia ferma suoni e prestiti; riaperta, il cambiamento arriva al prossimo appuntamento', () => {
  const G = named(2), L = G.players[0].lg; assert.match(DM.lgLock(G), /Accademia/); const W = DM.lgWords(L), nx = L.nx;
  G.round = nx; assert.equal(DM.lgTurn(G, 0), ''); assert.deepEqual(DM.lgWords(L), W); assert.ok(L.nx >= nx + 40);
  assert.match(DM.lgLock(G), /di nuovo/); assert.equal(DM.lgTurn(G, 0), ''); G.round = L.nx; assert.match(DM.lgTurn(G, 0), /è cambiata/);
});

test('🗣️ La lingua si salva con la partita, e l’avviso lo legge solo il padrone', () => {
  const G = named(2), M = DM.newGame({ isl: 1, gen: 7 }, 7); DM.setPlayers(M, 2); M.players = G.players; M.players[0].lg = G.players[0].lg; M.lgc = G.lgc;
  const H = DM.deserialize(DM.serialize(M)); assert.deepEqual(H.players[0].lg, G.players[0].lg); assert.deepEqual(H.lgc, G.lgc);
  G.round = G.players[0].lg.nx; const m = DM.lgTurn(G, 0); assert.ok(m); const e = G.story.ev.filter(z => /La lingua dei/.test(z.x || '')).pop(); assert.deepEqual(e.pv, [0]);
});
