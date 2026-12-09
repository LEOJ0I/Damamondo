// Mine e Sottomarini nella modalità normale (prima c'erano solo nel Classico): prezzi, nascita, cose nascoste, i bot.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');
require('../js/rules.js');

const RICH = () => ({ rame: 50, piombo: 50, ferro: 20000, petrolio: 20000, titanio: 5000 });
// la Capitale del giocatore 1 a 0,7 cm dal fiume (x 29,5–30,5): lì nasce il Sottomarino
const riverGame = () => testGame({ caps: [[28.8, 20], [45, 20]] });

test('modalità normale: i prezzi di Sottomarino, Mina e Miglioramento mina (soldi e materiali)', () => {
  DM.setMode('normale');
  assert.deepEqual(DM.COST.U, [{ m: 20000, r: { petrolio: 500, piombo: 1, rame: 5 } }, { m: 20000, r: { petrolio: 500, piombo: 1, ferro: 500 } }]);
  assert.deepEqual(DM.COST.mina, [{ m: 15000, r: { ferro: 1000, piombo: 3 } }]);
  assert.deepEqual(DM.COST.upg_mina, [{ m: 5000, r: { ferro: 500, piombo: 2 } }]);
  assert.equal(DM.TROOPS.U.hp, 1500);
  assert.ok(DM.TROOP_KEYS.includes('U'));
  // nel Classico restano i prezzi di prima (solo soldi)
  DM.setMode('classico');
  assert.deepEqual(DM.COST.U, [{ m: 3000, r: {} }]);
  assert.deepEqual(DM.COST.mina, [{ m: 5000, r: {} }]);
  DM.setMode('normale');
  // nel regolamento c'è il Sottomarino tra le truppe e un capitolo per le mine
  const R = DM.rulesHTML();
  assert.match(R, /<b>Sottomarino\.<\/b> Nasce in acqua entro 1 cm/);
  assert.match(R, /<h4>Mine<\/h4>/);
  assert.match(R, /Mina<\/td><td>–<\/td><td>15\.000 soldi \+ 1 t ferro \+ 3 t piombo/);
  assert.doesNotMatch(R, /teletrasport/i);
});

test('modalità normale: il Sottomarino nasce in acqua entro 1 cm (anche dal fiume), con rame o con ferro; nascosto agli avversari', () => {
  const G = riverGame();
  const cap = DM.capitalOf(G, 0);
  assert.match(DM.buy(G, cap, 'U'), /Serve: 20\.000 soldi, 500 l petrolio, 1 t piombo, 5 t rame oppure 20\.000 soldi, 500 l petrolio, 1 t piombo, 500 kg ferro/);
  cap.inv.mon = 100000;
  cap.inv.mat = { petrolio: 1000, piombo: 2, rame: 5, ferro: 500 };
  assert.match(DM.buy(G, cap, 'U'), /Sottomarino creato/);
  assert.deepEqual([cap.inv.mat.rame, cap.inv.mat.ferro], [0, 500]);   // prima con il rame
  assert.match(DM.buy(G, cap, 'U'), /Sottomarino creato/);
  assert.deepEqual([cap.inv.mat.ferro, cap.inv.mat.petrolio, cap.inv.mat.piombo], [0, 0, 0]);   // poi con il ferro
  const u = G.units.find(v => v.t === 'U');
  assert.equal(DM.bAt(G, u.x, u.y), 'F');
  assert.ok(Math.hypot(u.x - cap.x, u.y - cap.y) <= 1.001);
  assert.equal(DM.hiddenFrom(G, u, 1), true);
  assert.equal(DM.hiddenFrom(G, u, 0), false);
  // lontano dall'acqua non nasce
  G.p = 1;
  const cap2 = DM.capitalOf(G, 1);
  cap2.inv.mon = 100000; cap2.inv.mat = RICH();
  assert.match(DM.buy(G, cap2, 'U'), /acqua è troppo lontana/);
});

test('modalità normale: la mina ferma l’esercito nemico (1.000 danni a truppa); migliorata colpisce gli Elicotteri; gli alleati non la fanno scattare', () => {
  const G = testGame({ np: 3 });
  const cap = DM.capitalOf(G, 0);
  cap.inv.mon = 100000; cap.inv.mat = RICH();
  assert.match(DM.buy(G, cap, 'mina'), /riserva/);
  DM.buy(G, cap, 'mina');
  assert.match(DM.buy(G, cap, 'upg_mina'), /Miglioramento mina/);
  assert.equal(cap.inv.mon, 100000 - 15000 * 2 - 5000);
  DM.addUnit(G, 'S', 0, 20, 25);
  assert.match(DM.placeMine(G, 'mina', 20.8, 25), /Mina posata/);
  DM.addUnit(G, 'S', 0, 20, 23);
  DM.placeMine(G, 'mina', 20.8, 23);
  assert.match(DM.applyUpgrade(G, cap, 'upg_mina', 20.8, 23), /colpisce anche gli Elicotteri/);
  // il giocatore 3 è alleato: la mina non lo ferma
  G.al = [1, 0, 1];
  assert.equal(DM.allied(G, 0, 2), true);
  G.p = 2; G.moved = 0;
  const a = DM.addUnit(G, 'S', 2, 20, 25.05);
  assert.doesNotMatch(DM.moveUnit(G, a, 21.4, 25.05), /mina/);
  assert.equal(G.mines.length, 2);
  // il giocatore 2: un Carrarmato ci passa sopra e si ferma; l'Elicottero sulla mina migliorata pure
  G.p = 1; G.moved = 0;
  const t = DM.addUnit(G, 'T', 1, 19.8, 25.1);
  assert.match(DM.moveUnit(G, t, 22, 25.1), /mina nemica.*1.?000 danni/);
  assert.ok(t.x < 20.9, 'si ferma alla mina: ' + t.x);
  assert.equal(t.hp, DM.TROOPS.T.hp - 1000);
  G.moved = 0;
  const e = DM.addUnit(G, 'E', 1, 18.5, 23);
  assert.match(DM.moveUnit(G, e, 22, 23), /mina nemica/);
  assert.equal(e.hp, DM.TROOPS.E.hp - 1000);
  assert.equal((G.mines || []).length, 0);
});

test('bot Difficile nella modalità normale: compra e posa le mine verso il nemico, compra un Sottomarino, non spara a quelli nascosti', () => {
  DM.rand = (s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; })(7);
  const G = riverGame();
  DM.setBot(G, 0, 'difficile');
  G.round = 8;
  const cap = DM.capitalOf(G, 0);
  cap.inv.mon = 2e6; cap.inv.mat = Object.assign(RICH(), { rame: 200, piombo: 200 });
  DM.addUnit(G, 'S', 0, 27.5, 20.5);
  // una Nave nemica sul fiume (si vede): serve un Sottomarino. Un Sottomarino nemico nascosto vicino: non si spara
  DM.addUnit(G, 'N', 1, 30, 26);
  const hid = DM.addUnit(G, 'U', 1, 30, 21);
  const log = [];
  for (const a of DM.botTurn(G)) {   // il Sottomarino nemico si può colpire solo dopo che il bot l'ha scoperto (per esempio con una sua Nave vicina)
    if (hid.hp < DM.TROOPS.U.hp) assert.ok(hid.lastSeen, 'colpito mentre era nascosto: ' + a.msg);
    hid.lastSeen = !DM.hiddenFrom(G, hid, 0);
    log.push(a);
  }
  const mines = (G.mines || []).filter(m => m.o === 0);
  assert.ok(mines.length >= 1, 'il bot posa almeno una mina: ' + log.map(a => a.msg).join(' | '));
  mines.forEach(m => assert.ok(G.units.some(u => u.o === 0 && Math.hypot(u.x - m.x, u.y - m.y) <= 1.01)));
  assert.ok(G.units.some(u => u.o === 0 && u.t === 'U'), 'il bot compra un Sottomarino: ' + log.map(a => a.msg).join(' | '));
  assert.ok(G.units.filter(u => u.o === 0 && u.t === 'U').length <= 2, 'al massimo 2 Sottomarini');
});

test('partite intere tra bot nella modalità normale con mine e Sottomarini: nessun errore', () => {
  DM.rand = (s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; })(11);
  const G = DM.newGame({ comp: 2 }, 11);
  DM.setPlayers(G, 3);
  ['difficile', 'normale', 'difficile'].forEach((l, o) => DM.setBot(G, o, l));
  let guard = 0;
  while (G.phase !== 'play' && guard++ < 20) DM.botSetup(G);
  const seen = { mine: 0, sub: 0 };
  while (G.round <= 45 && DM.alive(G).length > 1) {
    for (const a of DM.botTurn(G)) {
      assert.equal(typeof a.msg, 'string');
      if (/Mina posata/.test(a.msg)) seen.mine++;
      if (/Sottomarino creato/.test(a.msg)) seen.sub++;
    }
    for (const u of G.units) assert.ok(u.hp > 0);
    DM.endTurn(G);
  }
  assert.ok(seen.mine > 0, 'i bot posano mine');
});
