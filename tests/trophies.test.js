// Trofei: chi li può vincere (una persona contro i bot), conteggi, premi.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

// partita: giocatore 0 persona, gli altri bot del livello scelto
const vsBots = (np, lvl, kits) => {
  const G = testGame({ np, kits });
  for (let i = 1; i < np; i++) DM.setBot(G, i, lvl);
  return G;
};
const win = G => { for (let i = 1; i < G.np; i++) DM.eliminate(G, i); DM.trophyCheck(G); };

test('trofei: solo una persona contro i bot; i semplici con ogni livello', () => {
  DM.Trophies.reset();
  // due persone: niente trofei
  const P = testGame({ np: 2 });
  assert.equal(DM.trophyMe(P), -1);
  DM.addSite(P, 0, 'min', 16, 22, { mt: 'ferro' }); DM.trophyCheck(P);
  assert.ok(!DM.Trophies.has('minatore'));
  // contro un bot Facile: Minatore e Primi passi sì, Conquistatore no
  const G = vsBots(2, 'facile');
  assert.equal(DM.trophyMe(G), 0);
  DM.addSite(G, 0, 'min', 16, 22, { mt: 'ferro' }); DM.trophyCheck(G);
  assert.ok(DM.Trophies.has('minatore'));
  win(G);
  assert.equal(G.phase, 'over');
  assert.ok(DM.Trophies.has('primi'));
  assert.ok(!DM.Trophies.has('pacifista') && !DM.Trophies.has('lampo'), 'contro bot non Difficili niente trofei difficili');
});

test('trofei difficili: vittoria contro 3 bot Difficili, Pacifista, Fanteria, Lampo, conteggio dei kit', () => {
  DM.Trophies.reset();
  const G = vsBots(4, 'difficile', [3, 0, 0, 0]);
  DM.trophyCheck(G);
  win(G);
  for (const id of ['primi', 'conquistatore', 'pacifista', 'fanteria', 'lampo']) assert.ok(DM.Trophies.has(id), id);
  assert.ok(!DM.Trophies.has('imperatore'), 'servono 5 bot');
  assert.equal(DM.Trophies.count('kit3'), 1, 'una vittoria con i Navigatori');
  DM.trophyCheck(G);
  assert.equal(DM.Trophies.count('kit3'), 1, 'la stessa partita conta una volta sola');
  // con una Bomba lanciata e una Nave sulla mappa: niente Pacifista né Fanteria
  DM.Trophies.reset();
  const H = vsBots(2, 'difficile');
  DM.trophyEvent(H, 'bomb', { o: 0 });
  DM.addUnit(H, 'N', 0, 55, 10); DM.trophyCheck(H);
  win(H);
  assert.ok(DM.Trophies.has('primi') && !DM.Trophies.has('pacifista') && !DM.Trophies.has('fanteria'));
  // si salva con la partita (mappa generata: quelle disegnate a mano non si salvano)
  const S = DM.newGame({}, 12); DM.setPlayers(S, 2); DM.setBot(S, 1, 'difficile');
  for (let i = 0; i < 2; i++) { DM.chooseKit(S, 0); let ok = false; for (let y = 5; y < 38 && !ok; y += .5) for (let x = 5 + i * 25; x < 56 && !ok; x += .5) if (!DM.capitalSpotError(S, x, y, 2)) { DM.placeCapital(S, x, y); ok = true; } }
  DM.trophyEvent(S, 'bomb', { o: 0 });
  assert.equal(DM.deserialize(DM.serialize(S)).tstat.bomb, 1);
});

test('trofei a conteggio: Signore del gelo, Sopravvissuto, Muraglia; Spaziale con tutti i difficilissimi', () => {
  DM.Trophies.reset();
  const G = vsBots(2, 'difficile');
  const enemy = Array.from({ length: 12 }, () => ({ o: 1 }));
  DM.trophyEvent(G, 'freeze', { by: 0, hit: enemy.concat([{ o: 0 }]) });
  assert.equal(DM.Trophies.count('gelo'), 12, 'le tue truppe non contano');
  DM.trophyEvent(G, 'freeze', { by: 1, hit: enemy });
  assert.equal(DM.Trophies.count('gelo'), 12, 'il congelamento degli altri non conta');
  DM.trophyEvent(G, 'freeze', { by: 0, hit: enemy });
  assert.ok(DM.Trophies.has('gelo'));
  for (let i = 0; i < 3; i++) DM.trophyEvent(G, 'erupt', { safe: [0] });
  assert.ok(DM.Trophies.has('sopravvissuto'));
  ['1:g1', '1:g1', '1:u5', '1:g2', '1:u7'].forEach(a => DM.trophyEvent(G, 'wallStop', { o: 0, army: a }));
  assert.ok(!DM.Trophies.has('muraglia'), '4 eserciti diversi');
  DM.trophyEvent(G, 'wallStop', { o: 0, army: '1:g3' });
  assert.ok(DM.Trophies.has('muraglia'));
  // Spaziale: tutti i difficilissimi (anche Fortunato, che per ora è solo nel Classico)
  ['imperatore', 'pacifista', 'fanteria'].forEach(id => DM.Trophies.unlock(id));
  assert.ok(!DM.Trophies.has('spaziale'));
  DM.Trophies.unlock('fortunato');
  assert.ok(!DM.Trophies.has('spaziale'), 'manca ancora Ultimo umano (zombie)');
  DM.Trophies.unlock('umano');
  assert.ok(DM.Trophies.has('spaziale'));
});

test('eruzione: la Capitale vicina alla lava che resta in piedi conta per Sopravvissuto', () => {
  DM.Trophies.reset();
  const G = testGame({ np: 2, volc: [[15 + DM.lavaR({}) + 1, 20]] });
  DM.setBot(G, 1, 'difficile');
  DM.erupt(G, 0);
  assert.ok(DM.capitalOf(G, 0), 'la Capitale è fuori dalla lava');
  assert.equal(DM.Trophies.count('vulc'), 1);
});

test('premi: si usano solo se sbloccati, solo per la prima persona', () => {
  DM.Trophies.reset();
  const store = {}; DM.Prefs = { get: k => store[k] };
  const G = vsBots(2, 'difficile');
  store.pcolor = 'argento'; store.ptitle = 'minatore'; store.pcap = 'castello';
  DM.applyLook(G);
  assert.equal(DM.PLAYER_COLORS[0], '#c0392b', 'premi non ancora vinti');
  assert.equal(DM.titleOf(G, 0), '');
  ['conquistatore', 'minatore', 'magnate'].forEach(id => DM.Trophies.unlock(id));
  DM.applyLook(G);
  assert.equal(DM.PLAYER_COLORS[0], DM.REWARDS.argento.col);
  assert.equal(DM.titleOf(G, 0), 'Minatore');
  assert.equal(DM.capStyle(G, 0), 'castello');
  assert.equal(DM.capStyle(G, 1), '', 'mai ai bot');
  DM.applyLook(null);
  assert.equal(DM.PLAYER_COLORS[0], '#c0392b', 'nel menu i colori normali');
  delete DM.Prefs; DM.Trophies.reset();
});

test('Muraglia: il muro che ferma davvero un esercito nemico in una mossa (le prove dei bot non contano)', () => {
  DM.Trophies.reset();
  const G = vsBots(2, 'difficile');
  G.walls = [{ id: 1, o: 0, x1: 34, y1: 25, x2: 34, y2: 27, x: 34, y: 26, hp: 3000, mx: 3000, up: false }];
  G.p = 1;
  const u = DM.addUnit(G, 'S', 1, 35, 26);
  DM.planStraight(G, [u], 33, 26);   // solo una prova: non conta
  assert.equal((G.tstat || {}).walls, undefined);
  DM.moveUnit(G, u, 33, 26);
  assert.ok(u.x > 34, 'il muro lo ferma');
  assert.deepEqual(G.tstat.walls, ['1:u' + u.id]);
});

test('stile vichingo: solo con il trofeo Ammiraglio, solo per le tue truppe', () => {
  DM.Trophies.reset();
  const store = { pstyle: 'vichingo' }; DM.Prefs = { get: k => store[k] };
  const G = vsBots(2, 'difficile');
  assert.equal(DM.troopStyle(G, 0), '', 'premio non ancora vinto');
  DM.Trophies.add('kit3', 10);
  assert.ok(DM.Trophies.has('kit3'));
  assert.equal(DM.troopStyle(G, 0), 'vichingo');
  assert.equal(DM.troopStyle(G, 1), '', 'mai ai bot');
  // l'aspetto di un amico che ha vinto Ammiraglio
  assert.equal(DM.lookFromProfile({ trophies: ['kit3'], look: { pstyle: 'vichingo' } }).pstyle, 'vichingo');
  assert.equal(DM.lookFromProfile({ trophies: [], look: { pstyle: 'vichingo' } }).pstyle, '');
  delete DM.Prefs; DM.Trophies.reset();
});

test('stile dei maghi: con il trofeo Arcimago; nel codice del profilo', () => {
  DM.Trophies.reset();
  const store = { pstyle: 'maghi' }; DM.Prefs = { get: k => store[k] };
  const G = vsBots(2, 'difficile');
  assert.equal(DM.troopStyle(G, 0), '');
  DM.Trophies.add('kit4', 10);
  assert.equal(DM.troopStyle(G, 0), 'maghi');
  const d = DM.readProfileCode(DM.profileCode({ id: 5, name: 'Mago', created: Date.UTC(2026, 11, 1), trophies: ['kit4'], look: { pstyle: 'maghi' } }));
  assert.equal(d.look.pstyle, 'maghi');
  assert.equal(DM.lookFromProfile(d).pstyle, 'maghi');
  delete DM.Prefs; DM.Trophies.reset();
});

test('stile da miniera: con il trofeo Re della miniera; nel codice del profilo', () => {
  DM.Trophies.reset();
  const store = { pstyle: 'miniera' }; DM.Prefs = { get: k => store[k] };
  const G = vsBots(2, 'difficile');
  assert.equal(DM.troopStyle(G, 0), '');
  DM.Trophies.add('kit1', 10);
  assert.equal(DM.troopStyle(G, 0), 'miniera');
  assert.equal(DM.readProfileCode(DM.profileCode({ id: 6, name: 'Minatore', created: Date.UTC(2026, 11, 1), trophies: ['kit1'], look: { pstyle: 'miniera' } })).look.pstyle, 'miniera');
  delete DM.Prefs; DM.Trophies.reset();
});

test('stile dei mercanti: con il trofeo Gran mercante; nel codice del profilo', () => {
  DM.Trophies.reset();
  const store = { pstyle: 'mercanti' }; DM.Prefs = { get: k => store[k] };
  const G = vsBots(2, 'difficile');
  assert.equal(DM.troopStyle(G, 0), '');
  DM.Trophies.add('kit2', 10);
  assert.equal(DM.troopStyle(G, 0), 'mercanti');
  assert.equal(DM.readProfileCode(DM.profileCode({ id: 7, name: 'Mercante', created: Date.UTC(2026, 11, 1), trophies: ['kit2'], look: { pstyle: 'mercanti' } })).look.pstyle, 'mercanti');
  delete DM.Prefs; DM.Trophies.reset();
});

test('stile della tribù: con il trofeo Capotribù; nel codice del profilo', () => {
  DM.Trophies.reset();
  const store = { pstyle: 'tribu' }; DM.Prefs = { get: k => store[k] };
  const G = vsBots(2, 'difficile');
  assert.equal(DM.troopStyle(G, 0), '');
  DM.Trophies.add('kit0', 10);
  assert.equal(DM.troopStyle(G, 0), 'tribu');
  assert.equal(DM.readProfileCode(DM.profileCode({ id: 8, name: 'Capo', created: Date.UTC(2026, 11, 1), trophies: ['kit0'], look: { pstyle: 'tribu' } })).look.pstyle, 'tribu');
  // ogni trofeo dei kit ora ha il suo stile (niente più "in arrivo")
  assert.ok(['kit0', 'kit1', 'kit2', 'kit3', 'kit4'].every(id => DM.REWARDS[DM.TROPHIES.find(t => t.id === id).prize].kind === 'style'));
  delete DM.Prefs; DM.Trophies.reset();
});

test('Fanteria: Stendardo e Marcia solo con il trofeo; si possono spegnere; passano con il codice', () => {
  DM.Trophies.reset();
  const store = { pbanner: true, pmarch: true }; DM.Prefs = { get: k => store[k] };
  const G = vsBots(2, 'difficile');
  assert.ok(!DM.bannerOf(G, 0) && !DM.marchOf(G, 0), 'senza il trofeo niente');
  DM.Trophies.unlock('fanteria');
  assert.ok(DM.bannerOf(G, 0) && DM.marchOf(G, 0));
  assert.ok(!DM.bannerOf(G, 1), 'mai ai bot');
  store.pmarch = false;
  assert.ok(DM.bannerOf(G, 0) && !DM.marchOf(G, 0), 'la Marcia spenta');
  const d = DM.readProfileCode(DM.profileCode({ id: 9, name: 'Fante', created: Date.UTC(2026, 11, 1), trophies: ['fanteria'], look: { pbanner: true, pmarch: false } }));
  assert.deepEqual([d.look.pbanner, d.look.pmarch], [true, false]);
  const L = DM.lookFromProfile(d);
  assert.deepEqual([L.banner, L.march], [true, false]);
  delete DM.Prefs; DM.Trophies.reset();
});

test('mappe a matita e pergamena: premi di Nostalgico e Fortunato; passano con il codice', () => {
  assert.equal(DM.REWARDS.matita.kind, 'map');
  assert.equal(DM.REWARDS.pergamena.kind, 'map');
  DM.Trophies.reset();
  assert.ok(!DM.Trophies.rewardOk('matita'));
  DM.Trophies.unlock('nostalgico');
  assert.ok(DM.Trophies.rewardOk('matita') && !DM.Trophies.rewardOk('pergamena'));
  for (const m of ['', 'matita', 'pergamena']) {
    const d = DM.readProfileCode(DM.profileCode({ id: 10, name: 'Carta', created: Date.UTC(2026, 11, 1), trophies: ['nostalgico', 'fortunato'], look: { pcap: 'cometa', pmap: m } }));
    assert.equal(d.look.pmap, m);
    assert.equal(d.look.pcap, 'cometa', 'la capitale resta la stessa');
  }
  DM.Trophies.reset();
});

test('sigle dei trofei segreti: premi "theme" (non più in arrivo)', () => {
  for (const id of ['lampo', 'leggenda', 'spaziale']) {
    const t = DM.TROPHIES.find(x => x.id === id);
    assert.equal(t.tier, 'segreto');
    assert.equal(DM.REWARDS[t.prize].kind, 'theme');
  }
  assert.deepEqual(Object.keys(DM.REWARDS).filter(k => DM.REWARDS[k].kind === 'soon'), [], 'nessun premio in arrivo');
  const u = DM.TROPHIES.find(t => t.id === 'umano');
  assert.deepEqual([u.prize, u.prize2, DM.REWARDS.bunker.kind, DM.REWARDS.ultimo.title], ['bunker', 'ultimo', 'cap', 'Ultimo umano']);
  DM.Trophies.reset(); assert.ok(!DM.Trophies.rewardOk('bunker') && !DM.Trophies.rewardOk('ultimo'));
  DM.Trophies.unlock('umano'); assert.ok(DM.Trophies.rewardOk('bunker') && DM.Trophies.rewardOk('ultimo'), 'tutti e due i premi'); DM.Trophies.reset();
});

test('Allievo: trofeo del tutorial, titolo nel codice del profilo; le partite del tutorial non danno trofei', () => {
  assert.equal(DM.REWARDS[DM.TROPHIES.find(t => t.id === 'allievo').prize].kind, 'title');
  const d = DM.readProfileCode(DM.profileCode({ id: 11, name: 'Nuovo', created: Date.UTC(2026, 11, 2), trophies: ['allievo'], look: { ptitle: 'allievo' } }));
  assert.deepEqual([d.trophies, d.look.ptitle], [['allievo'], 'allievo']);
  const G = vsBots(2, 'facile'); G.tut = true;
  assert.equal(DM.trophyMe(G), -1);
});

test('trofei con più persone: sullo stesso telefono valgono solo i semplici; online gli amici contano come avversari Difficili', () => {
  DM.Trophies.reset();
  // stesso telefono: tu (profilo attivo) + un'altra persona + un bot Difficile
  const L = testGame({ np: 3 }); DM.setBot(L, 2, 'difficile'); L.looks = [{ self: true }, null, null];
  assert.equal(DM.trophyMe(L), 0);
  for (let i = 1; i < 3; i++) DM.eliminate(L, i); DM.trophyCheck(L);
  assert.ok(DM.Trophies.has('primi'));
  assert.ok(!DM.Trophies.has('pacifista'), 'una persona sullo stesso telefono non è un avversario Difficile');
  // online: il mio posto è il 1; avversari: una persona (online) e due bot Difficili → valgono anche i difficili
  DM.Trophies.reset();
  const G = testGame({ np: 4 }); DM.setBot(G, 2, 'difficile'); DM.setBot(G, 3, 'difficile'); G.nid = 'PROVA' + Date.now();
  const store = {}; globalThis.localStorage = { getItem: k => store[k] === undefined ? null : store[k], setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const old = DM.Online, oldGame = DM.game;
  DM.Online = { inGame: true, seat: 1 }; DM.game = G;
  try {
    assert.equal(DM.trophyMe(G), 1);
    // un vulcano erutta durante il turno di un altro telefono: si scrive nella partita per il giocatore 1…
    DM.Online.seat = 0; DM.trophyEvent(G, 'erupt', { safe: [1] }); DM.Online.seat = 1;
    assert.equal(G.tstat.p[1].vulc, 1);
    assert.equal(DM.Trophies.count('vulc'), 0);
    // …e il telefono del giocatore 1 lo conta una volta sola
    DM.trophyCheck(G); DM.trophyCheck(G);
    assert.equal(DM.Trophies.count('vulc'), 1);
    // la bomba del giocatore 0 non toglie "Pacifista" al giocatore 1
    DM.trophyEvent(G, 'bomb', { o: 0 });
    [0, 2, 3].forEach(i => DM.eliminate(G, i));
    DM.trophyCheck(G);
    assert.equal(G.winner, 1);
    assert.ok(DM.Trophies.has('pacifista') && DM.Trophies.has('conquistatore'));
  } finally { DM.Online = old; DM.game = oldGame; delete globalThis.localStorage; DM.Trophies.reset(); }
});

test('Primo duello: vinci online contro almeno un amico (titolo Duellante, anche nel codice del profilo)', () => {
  DM.Trophies.reset();
  const G = testGame({ np: 3 }); DM.setBot(G, 2, 'facile'); G.nid = 'DUELLO' + Date.now();
  const store = {}; globalThis.localStorage = { getItem: k => store[k] === undefined ? null : store[k], setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const old = DM.Online, oldGame = DM.game;
  DM.Online = { inGame: true, seat: 0 }; DM.game = G;
  try {
    [1, 2].forEach(i => DM.eliminate(G, i)); DM.trophyCheck(G);
    assert.ok(DM.Trophies.has('duello') && DM.Trophies.rewardOk('duellante'));
    assert.ok(!DM.Trophies.has('conquistatore'), 'il bot Facile non è un avversario Difficile');
  } finally { DM.Online = old; DM.game = oldGame; delete globalThis.localStorage; }
  // offline contro i bot: niente duello
  DM.Trophies.reset();
  const L = testGame({ np: 2 }); DM.setBot(L, 1, 'difficile');
  DM.eliminate(L, 1); DM.trophyCheck(L);
  assert.ok(!DM.Trophies.has('duello'));
  const d = DM.readProfileCode(DM.profileCode({ id: 5, name: 'Duello', created: Date.UTC(2026, 11, 3), trophies: ['duello', 'allievo'], look: { ptitle: 'duellante' } }));
  assert.deepEqual([d.trophies.sort(), d.look.ptitle], [['allievo', 'duello'], 'duellante']);
  DM.Trophies.reset();
});

test('nomi a tema: con lo stile e l’interruttore acceso le truppe si chiamano come il disegno (e "creata" al femminile)', () => {
  const { testGame } = require('./helpers');
  const G = testGame();
  G.looks = [{ pstyle: 'maghi', names: true }, { pstyle: 'vichingo', names: false }];
  DM.game = G;
  try {
    assert.equal(DM.trName('U', 0), 'Tartaruga magica');
    assert.equal(DM.trName('U', 1), 'Sottomarino');   // interruttore spento: nomi normali
    assert.equal(DM.trName('S'), 'Mago');             // senza o: chi gioca adesso
    const cap = DM.capitalOf(G, 0);
    cap.inv.mon = 1e6; cap.inv.mat = { rame: 10, piombo: 10 };
    assert.match(DM.buy(G, cap, 'S'), /^Mago creato in Capitale/);
    const u = G.units.find(v => v.o === 0 && v.t === 'S');
    assert.equal(DM.composition([u, u]), '2× Mago');
    G.looks[0] = { pstyle: 'tribu', names: true };
    assert.equal(DM.nameOf('N'), 'Canoa');
    assert.equal(DM.agr('N', 0, 'creat'), 'creata');
    // ogni stile ha un nome per ogni truppa
    Object.keys(DM.STYLE_NAMES).forEach(st => assert.deepEqual(Object.keys(DM.STYLE_NAMES[st]).sort(), DM.TROOP_KEYS.split('').sort(), st));
  } finally { DM.game = undefined; }
  assert.equal(DM.trName('U', 0), 'Sottomarino');   // senza partita: i nomi di sempre
});
