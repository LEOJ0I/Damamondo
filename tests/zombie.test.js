// Modalità Zombie: tabelle, tane, ondate, zombi che camminano e colpiscono, Soldati che si rialzano, soldi, Boss, record, trofeo.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testBiome } = require('./helpers');

// partita zombie sulla mappa di prova: la tua Capitale a (15, 20); il fiume a x 29,5–30,5
function zgame(lvl = 'normale') {
  const map = DM.mapFromFn(testBiome);
  map.opts.mode = 'zombie';
  const G = DM.newGame(map.opts, 1, map);
  DM.setPlayers(G, 2); DM.setBot(G, 1, lvl);
  G.names[1] = 'Zombi'; G.zb = { o: 1, lvl, nests: 3, regrow: [], pause: 0, best: 0, kills: 0, killed: {} };
  DM.chooseKit(G, 0);
  DM.placeCapital(G, 15, 20);
  return G;
}
const zombieTurn = G => { DM.endTurn(G); const out = []; for (const a of DM.botTurn(G)) out.push(a.msg); DM.endTurn(G); return out; };

test('tabelle della modalità: solo soldi, kit Sopravvissuto, più mosse e spari; si torna alla modalità normale', () => {
  DM.setMode('zombie');
  assert.ok(DM.isZombie());
  assert.deepEqual(DM.COST.S, [{ m: 3000, r: {} }]);
  assert.ok(Object.values(DM.COST).every(c => c.every(o => !Object.keys(o.r).length)), 'niente materiali');
  assert.deepEqual(DM.KITS.map(k => k.name), ['Sopravvissuto']);
  assert.deepEqual([DM.moveLimit(1), DM.shotLimit(1), DM.moveLimit(11), DM.shotLimit(11)], [3, 5, 4, 7]);
  assert.equal(DM.TROOPS.Z.hp, 150);
  assert.equal(DM.BOMB.bomba.area, .6);
  DM.setMode('normale');
  assert.equal(DM.TROOPS.Z, undefined);
  assert.deepEqual([DM.moveLimit(1), DM.shotLimit(1)], [1, 1]);
  assert.equal(DM.BOMB.bomba.area, undefined);
});

test('inizio: dopo la Capitale nascono le tane lontane da te; kit con 6 Soldati e 1 Carrarmato, niente Aeroporto gratis', () => {
  const G = zgame();
  assert.equal(G.phase, 'play'); assert.equal(G.p, 0);
  const ns = G.sites.filter(s => s.k === 'tana');
  assert.ok(ns.length >= 2, 'tane: ' + ns.length);
  ns.forEach(s => { assert.equal(s.o, 1); assert.ok(Math.hypot(s.x - 15, s.y - 20) >= 6); assert.ok(s.x < 29.5, 'dalla tua parte del fiume… o comunque raggiungibile'); });
  assert.deepEqual([G.players[0].res.S, G.players[0].res.T], [6, 1]);
  assert.equal(G.sites.filter(s => s.o === 0).length, 1, 'solo la Capitale');
  assert.equal(DM.capitalOf(G, 0).inv.mon, 20000);
});

test('ondate: quanti zombi, corridori, giganti e il Boss ogni 10; il livello cambia il numero', () => {
  assert.deepEqual(DM.zombieWave(1, 'normale'), { Z: 1, R: 0, G: 0, B: 0 });
  assert.deepEqual(DM.zombieWave(4, 'normale'), { Z: 3, R: 1, G: 0, B: 0 });
  assert.deepEqual(DM.zombieWave(10, 'normale'), { Z: 6, R: 4, G: 2, B: 1 });
  assert.deepEqual(DM.zombieWave(30, 'normale'), { Z: 16, R: 14, G: 9, B: 1 });
  assert.ok(DM.zombieWave(20, 'difficile').Z > DM.zombieWave(20, 'normale').Z && DM.zombieWave(20, 'facile').Z < DM.zombieWave(20, 'normale').Z);
  const G = zgame();
  const msgs = zombieTurn(G);
  assert.match(msgs[0], /Ondata 1: 1 zombi/);
  assert.equal(G.units.filter(u => u.o === 1 && u.t === 'Z').length, 1);
  assert.equal(G.p, 0); assert.equal(G.round, 2);
});

test('gli zombi camminano verso di te e colpiscono; un Soldato ucciso diventa Zombi, un Carrarmato Gigante', () => {
  const G = zgame();
  G.sites = G.sites.filter(s => s.k !== 'tana');   // niente ondate: solo gli zombi messi qui
  G.zb.regrow = [99, 99, 99, 99, 99];
  const z = DM.addUnit(G, 'Z', 1, 20, 20), start = Math.hypot(z.x - 15, z.y - 20);
  zombieTurn(G);
  assert.ok(Math.hypot(z.x - 15, z.y - 20) < start - .9, 'si avvicina di circa 1 cm in pianura');
  // un Soldato ferito accanto a uno zombi: cade e si rialza come Zombi
  const s = DM.addUnit(G, 'S', 0, 25, 25); s.hp = 30;
  DM.addUnit(G, 'Z', 1, 25.4, 25);
  const t = DM.addUnit(G, 'T', 0, 25, 15); t.hp = 10;
  DM.addUnit(G, 'R', 1, 25.4, 15);
  const msgs = zombieTurn(G);
  assert.ok(!G.units.includes(s) && !G.units.includes(t));
  assert.ok(G.units.some(u => u.o === 1 && u.t === 'Z' && u.risen && Math.hypot(u.x - 25, u.y - 25) < .01), 'Soldato → Zombi');
  assert.ok(G.units.some(u => u.o === 1 && u.t === 'G' && u.risen && Math.hypot(u.x - 25, u.y - 15) < .01), 'Carrarmato → Gigante');
  assert.match(msgs.join(' '), /si sono rialzate come zombi/);
  // il Gigante fa doppio danno agli edifici
  const cap = DM.capitalOf(G, 0), hp = cap.hp;
  G.units = G.units.filter(u => u.o !== 1);
  DM.addUnit(G, 'G', 1, 15.6, 20);
  zombieTurn(G);
  assert.equal(hp - cap.hp, 1200);
});

test('gli zombi attraversano i fiumi a guado (a metà velocità), non il mare; le mura li fermano e le prendono a pugni', () => {
  DM.setMode('zombie');
  const G = zgame();
  assert.equal(DM.baseSpeed(G, 'Z', 30, 20, 1), .5);
  assert.equal(DM.baseSpeed(G, 'Z', 55, 20, 1), 0, 'il mare no');
  assert.equal(DM.baseSpeed(G, 'S', 30, 20, 0), 0, 'i Soldati no');
  G.sites = G.sites.filter(s => s.k !== 'tana'); G.zb.regrow = [99, 99, 99];
  G.players[0].res.muro = 2;
  DM.addUnit(G, 'S', 0, 17, 20); DM.claim(G, 0, 17.5, 20);
  assert.match(DM.buildWall(G, 17.5, 19, 17.5, 21), /Muro costruito/);
  const z = DM.addUnit(G, 'Z', 1, 18.5, 20), hp = () => G.walls.reduce((t, w) => t + w.hp, 0), h0 = hp();
  zombieTurn(G);
  assert.ok(z.x > 17.5, 'il muro lo ferma');
  assert.ok(hp() < h0, 'e lo colpisce');
});

test('soldi: ogni zombi ucciso ne vale un po’; la tana distrutta 20.000 e ne rinasce un’altra; il Boss caduto ferma le tane un giro', () => {
  const G = zgame();
  const cap = DM.capitalOf(G, 0), m0 = cap.inv.mon;
  const z = DM.addUnit(G, 'Z', 1, 16, 20); z.hp = 0;
  DM.cleanupDead(G);
  assert.equal(cap.inv.mon - m0, 1000);
  assert.equal(G.zb.kills, 1);
  const n = G.sites.find(s => s.k === 'tana'), before = G.sites.filter(s => s.k === 'tana').length;
  assert.match(DM.destroySite(G, n), /Tana distrutta! \+20\.000/);
  assert.equal(cap.inv.mon - m0, 21000);
  assert.equal(G.zb.regrow.length, 1);
  for (let i = 0; i < 3; i++) zombieTurn(G);
  assert.equal(G.sites.filter(s => s.k === 'tana').length, before - 1, 'non ancora');
  zombieTurn(G);
  assert.equal(G.sites.filter(s => s.k === 'tana').length, before, 'dopo 3 giri ne nasce un’altra');
  // il Boss
  const b = DM.addUnit(G, 'B', 1, 16, 21); b.hp = 0; DM.cleanupDead(G);
  const zs = G.units.filter(u => u.o === 1).length;
  const msgs = zombieTurn(G);
  assert.match(msgs[0], /Il Boss è caduto/);
  assert.equal(G.units.filter(u => u.o === 1).length, zs, 'nessuna ondata in quel giro');
});

test('la Bomba con gli zombi colpisce tutto entro 0,6 cm; rendita a ogni giro', () => {
  const G = zgame();
  G.sites = G.sites.filter(s => s.k !== 'tana'); G.zb.regrow = [99, 99, 99];
  const cap = DM.capitalOf(G, 0);
  cap.inv.mat.bomba = 1;
  const zs = [[22, 20], [22.3, 20], [22, 20.4], [23, 20]].map(([x, y]) => DM.addUnit(G, 'Z', 1, x, y));
  assert.match(DM.launchBombAt(G, cap, 'bomba', null, 22.1, 20.1), /Bomba: 5\.?000 danni a 3 truppe \(3 distrutte\) e 0 edifici\/ponti\.$/);
  assert.deepEqual(zs.map(z => G.units.includes(z)), [false, false, false, true]);
  const m = cap.inv.mon;
  zombieTurn(G);
  assert.equal(cap.inv.mon - m, 5000, 'la Capitale rende 5.000 a ogni giro');
});

test('fine: senza Capitale vincono gli zombi; ondate superate, record per livello; trofeo Ultimo umano da Normale in su', () => {
  const mem = {};
  globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const G = zgame();
  G.round = 12;
  DM.destroySite(G, DM.capitalOf(G, 0));
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 1);
  assert.equal(DM.wavesSurvived(G), 11);
  assert.equal(DM.ZombieRecord.put('normale', 11), true);
  assert.equal(DM.ZombieRecord.put('normale', 8), false);
  assert.equal(DM.ZombieRecord.get('normale'), 11);
  DM.Trophies.reset();
  const H = zgame(); H.round = 31; DM.trophyCheck(H);
  assert.ok(!DM.Trophies.has('umano'), '30 ondate non bastano più');
  H.round = 101; DM.trophyCheck(H);
  assert.ok(DM.Trophies.has('umano'));
  DM.Trophies.reset();
  const E = zgame('facile'); E.round = 101; DM.trophyCheck(E);
  assert.ok(!DM.Trophies.has('umano'), 'a Facile no');
  assert.ok(!DM.Trophies.has('primi'), 'gli altri trofei no');
  DM.Trophies.reset();
});

test('salvataggio: la partita zombie si riprende uguale (modalità, tane, ondata)', () => {
  const G = DM.newGame({ mode: 'zombie' }, 12);
  DM.setPlayers(G, 2); DM.setBot(G, 1, 'difficile');
  G.zb = { o: 1, lvl: 'difficile', nests: 3, regrow: [], pause: 0, best: 0, kills: 0, killed: {} };
  DM.chooseKit(G, 0);
  let spot = null;
  for (let y = 5; y < 37 && !spot; y++) for (let x = 5; x < 55 && !spot; x++) if (!DM.capitalSpotError(G, x, y, 2)) spot = [x, y];
  DM.placeCapital(G, spot[0], spot[1]);
  zombieTurn(G);
  const text = DM.serialize(G);
  assert.equal(DM.saveSummary(text).zombie, true);
  DM.setMode('normale');
  const H = DM.deserialize(text);
  assert.ok(DM.isZombie());
  assert.equal(H.zb.lvl, 'difficile');
  assert.equal(H.sites.filter(s => s.k === 'tana').length, G.sites.filter(s => s.k === 'tana').length);
  assert.equal(H.units.filter(u => u.t === 'Z').length, 1);
  assert.equal(H.map.secret, undefined);
});

test('la trappola dell’isola: il Generale avvisa; poi l’Ondata Ultra dal mare (Furbetto) e, se resisti, Re dell’isola; niente record', () => {
  const mem = {};
  globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  DM.Trophies.reset();
  // un'isoletta (raggio 3 cm attorno a 12,20) e un continente lontano (x 25–55)
  const isle = (x, y) => Math.hypot(x - 12, y - 20) < 3 || (x > 25 && x < 55 && y > 4 && y < 38) ? 'P' : 'S';
  const map = DM.mapFromFn(isle); map.opts.mode = 'zombie';
  const G = DM.newGame(map.opts, 1, map);
  DM.setPlayers(G, 2); DM.setBot(G, 1, 'normale');
  G.zb = { o: 1, lvl: 'normale', nests: 3, regrow: [], pause: 0, best: 0, kills: 0, killed: {} };
  DM.chooseKit(G, 0);
  assert.match(DM.placeCapital(G, 12, 20), /Il Generale.*fin troppo sicuro.*Tocca di nuovo/);
  assert.equal(G.phase, 'cap', 'la Capitale non è ancora messa');
  DM.placeCapital(G, 12.2, 20);   // di nuovo lì: confermato
  assert.equal(G.phase, 'play'); assert.equal(G.zb.isle, true);
  assert.ok(G.sites.filter(s => s.k === 'tana').every(s => s.x > 25), 'le tane sul continente (da lì non arrivano)');
  const cap = DM.capitalOf(G, 0); cap.hp = 1e9;   // resiste (per arrivare alla fine della prova)
  const onIsle = () => G.units.filter(u => u.o === 1 && Math.hypot(u.x - 12, u.y - 20) < 3.2).length;
  for (let i = 0; i < 3; i++) zombieTurn(G);
  assert.equal(onIsle(), 0, 'per 3 giri sembra di essere al sicuro');
  assert.ok(!DM.Trophies.has('furbetto'));
  const msgs = zombieTurn(G);
  assert.match(msgs.join(' '), /Pensavi di essere furbo\?.*ONDATA ULTRA 1\/3/);
  assert.ok(onIsle() >= 8, 'sbucano sulla tua isola: ' + onIsle());
  assert.ok(DM.Trophies.has('furbetto') && G.zb.cheat);
  zombieTurn(G); zombieTurn(G);   // parti 2 e 3
  zombieTurn(G);
  assert.ok(!DM.Trophies.has('reisola'), 'non basta resistere: vanno distrutti tutti');
  G.units.filter(u => u.ultra).forEach(u => { u.hp = 0; }); DM.cleanupDead(G);   // distrutta tutta l'Ondata Ultra
  assert.match(zombieTurn(G).join(' '), /Re dell’isola/);
  assert.ok(DM.Trophies.has('reisola'));
  const later = [zombieTurn(G), zombieTurn(G), zombieTurn(G)].flat().join(' ');
  assert.match(later, /sbucano dal mare/, 'poi (dopo 2 giri di respiro) gli zombi continuano a uscire dal mare');
  G.round = 101; DM.trophyCheck(G);
  assert.ok(!DM.Trophies.has('umano'), 'la partita sull’isola non vale per Ultimo umano');
  DM.Trophies.reset();
});

test('premi dei segretissimi nel codice del profilo: Capitale Faro e titolo Furbetto', () => {
  const d = DM.readProfileCode(DM.profileCode({ id: 12, name: 'Isolano', created: Date.UTC(2026, 11, 3), trophies: ['furbetto', 'reisola'], look: { pcap: 'faro', ptitle: 'furbetto' } }));
  assert.deepEqual([d.look.pcap, d.look.ptitle, d.trophies.sort()], ['faro', 'furbetto', ['furbetto', 'reisola']]);
  assert.ok(DM.TROPHIES.filter(t => t.hidden).every(t => DM.REWARDS[t.prize].hidden), 'i premi dei segretissimi sono nascosti');
});

test('Capitale unica: niente Città da comprare (solo Accampamenti, che non diventano Città); se la Capitale cade si perde', () => {
  const G = zgame();
  assert.equal(DM.COST.citta, undefined);
  assert.deepEqual(DM.COST.acc, [{ m: 8000, r: {} }]);
  const cap = DM.capitalOf(G, 0);
  assert.match(DM.buy(G, cap, 'acc'), /riserva/);
  DM.addUnit(G, 'S', 0, 16, 21);
  assert.match(DM.buildSite(G, 'acc', 16.5, 21), /costruit/i);
  const acc = G.sites.find(s => s.k === 'acc');
  assert.match(DM.upgradeCamp(G, acc), /non diventano Città/);
  DM.destroySite(G, cap);
  assert.equal(G.phase, 'over'); assert.equal(G.winner, 1);
});

test('Elicotteri: gli Zombi li colpiscono da vicino, Giganti e Boss lanciano sassi fino a 2 cm; abbattuti non diventano zombi', () => {
  const G = zgame();
  G.sites = G.sites.filter(s => s.k !== 'tana'); G.zb.regrow = [99, 99, 99];
  const e1 = DM.addUnit(G, 'E', 0, 22, 20); DM.addUnit(G, 'Z', 1, 22.4, 20);
  const e2 = DM.addUnit(G, 'E', 0, 22, 30); const g = DM.addUnit(G, 'G', 1, 23.8, 30), gx = g.x;
  const msgs = zombieTurn(G);
  assert.equal(e1.hp, 2000 - 40, 'lo Zombi lo colpisce');
  assert.equal(e2.hp, 2000 - 600, 'il sasso del Gigante');
  assert.equal(g.x, gx, 'il Gigante lancia invece di camminare');
  assert.match(msgs.join(' '), /Un sasso colpisce i tuoi Elicotteri/);
  e2.hp = 100;
  zombieTurn(G);
  assert.ok(!G.units.includes(e2));
  assert.ok(!G.units.some(u => u.o === 1 && u.risen), 'l’Elicottero abbattuto non si rialza');
});

test('Ondata Ultra anche su un’isoletta minuscola: gli zombi sbucano dall’acqua bassa vicino alla costa', () => {
  const tiny = (x, y) => Math.hypot(x - 12, y - 20) < 1.2 || (x > 25 && x < 55 && y > 4 && y < 38) ? 'P' : 'S';
  const map = DM.mapFromFn(tiny); map.opts.mode = 'zombie';
  const G = DM.newGame(map.opts, 1, map);
  DM.setPlayers(G, 2); DM.setBot(G, 1, 'normale');
  G.zb = { o: 1, lvl: 'normale', nests: 3, regrow: [], pause: 0, best: 0, kills: 0, killed: {} };
  DM.chooseKit(G, 0);
  DM.placeCapital(G, 12, 20); DM.placeCapital(G, 12, 20);
  assert.equal(G.zb.isle, true);
  assert.ok(DM.baseSpeed(G, 'Z', 12, 21.5, 1) > 0, 'acqua bassa vicino alla costa');
  assert.equal(DM.baseSpeed(G, 'Z', 12, 24, 1), 0, 'il mare aperto no');
  for (let i = 0; i < 3; i++) zombieTurn(G);
  const m = zombieTurn(G).join(' ');
  assert.match(m, /ONDATA ULTRA 1\/3: 1\d zombi/);
  assert.ok(G.units.filter(u => u.o === 1 && Math.hypot(u.x - 12, u.y - 20) < 2).length >= 10);
});

test('mine care e limitate, Giganti e Boss congelati 1 giro solo, Ondata Ultra da tutti i lati e con 3 Boss', () => {
  const G = zgame();
  assert.deepEqual(DM.COST.mina, [{ m: 5000, r: {} }]);
  G.players[0].res.mina = 10;
  DM.addUnit(G, 'S', 0, 20, 20);
  for (let i = 0; i < 8; i++) assert.match(DM.placeMine(G, 'mina', 19.5 + (i % 4) * .4, 19.5 + Math.floor(i / 4) * .6), /Mina posata/);
  assert.match(DM.placeMine(G, 'mina', 20.5, 20.8), /al massimo 8 mine/);
  // congelamento
  const z = DM.addUnit(G, 'Z', 1, 30, 30), g = DM.addUnit(G, 'G', 1, 30.5, 30), b = DM.addUnit(G, 'B', 1, 31, 30);
  DM.freezeAt(G, 30.5, 30, 0);
  assert.deepEqual([z.fz, g.fz, b.fz], [G.round + 2, G.round + 1, G.round + 1]);
  // l'Ondata Ultra: 3 Boss in tutto
  assert.equal(DM.ULTRA.reduce((t, w) => t + w.B, 0), 3);
});

test('l’Ondata Ultra sbuca da tutti i lati dell’isola', () => {
  const isle = (x, y) => Math.hypot(x - 12, y - 20) < 3.5 || (x > 25 && x < 55 && y > 4 && y < 38) ? 'P' : 'S';
  const map = DM.mapFromFn(isle); map.opts.mode = 'zombie';
  const G = DM.newGame(map.opts, 1, map);
  DM.setPlayers(G, 2); DM.setBot(G, 1, 'normale');
  G.zb = { o: 1, lvl: 'normale', nests: 3, regrow: [], pause: 0, best: 0, kills: 0, killed: {} };
  DM.chooseKit(G, 0); DM.placeCapital(G, 12, 20); DM.placeCapital(G, 12, 20);
  for (let i = 0; i < 4; i++) zombieTurn(G);
  const zs = G.units.filter(u => u.ultra), q = new Set(zs.map(u => (u.x > 12 ? 1 : 0) + (u.y > 20 ? 2 : 0)));
  assert.ok(zs.length >= 10);
  assert.equal(q.size, 4, 'zombi in tutti e quattro i quarti dell’isola');
});

test('con gli zombi congelamenti, mura ed eruzioni non contano per i trofei (Signore del gelo, Muraglia, Sopravvissuto)', () => {
  const mem = {};
  globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  DM.Trophies.reset();
  const G = zgame('difficile');
  for (let i = 0; i < 25; i++) DM.addUnit(G, 'Z', 1, 30 + (i % 5) * .2, 30 + Math.floor(i / 5) * .2);
  DM.freezeAt(G, 30.4, 30.4, 0);
  assert.equal(G.units.filter(u => u.fz).length, 25);
  assert.ok(!DM.Trophies.has('gelo'), 'Signore del gelo no');
  assert.equal((JSON.parse(mem['damamondo-trofei'] || '{}').st || {}).gelo || 0, 0, 'e il conteggio resta a zero');
  DM.Trophies.reset();
});
