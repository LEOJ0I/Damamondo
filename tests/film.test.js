// Il film della partita (js/film.js): si registra turno per turno e si rivede uguale, senza toccare la partita.
const test = require('node:test'), assert = require('node:assert');
const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const DM = require('./load')();
require('../js/film.js');

function botGame(seed) {
  const G = DM.newGame({ gen: 5 }, seed); DM.setPlayers(G, 3);
  for (let o = 0; o < 3; o++) DM.setBot(G, o, 'normale');
  for (let i = 0; G.phase !== 'play' && i < 20; i++) DM.botSetup(G);
  return G;
}
const turn = G => { DM.botPlayTurn(G); if (G.phase === 'play') DM.endTurn(G); };

test('film: ogni turno torna uguale, anche riletto dal telefono, e la partita non cambia', () => {
  mem.clear();
  const G = botGame(5), truth = [];
  DM.Film.note(G, 'a');
  while (G.round < 6 && G.phase === 'play') {
    turn(G);
    const before = DM.serialize(G).replace(/"saved":\d+/, '');
    DM.Film.note(G, 'a'); DM.Film.note(G, 'a');   // due volte di fila: lo stesso turno, non due
    assert.equal(DM.serialize(G).replace(/"saved":\d+/, ''), before, 'la partita resta com’era');
    truth.push([G.round, Array.from(G.terr).join()]);
  }
  const film = DM.Film.frames(G, 'a');
  assert.equal(film.length, truth.length + 1);
  truth.forEach(([r, t], i) => { assert.equal(film[i + 1].r, r); assert.equal(film[i + 1].own.join(), t); });
  assert.equal(film[film.length - 1].sites.filter(s => s[0]).length, 3, 'tre Capitali');
  DM.Film.note(botGame(9), 'b');   // un'altra partita, poi si torna alla prima: si rilegge dal telefono
  assert.deepEqual(DM.Film.frames(G, 'a').map(f => f.own.join()), film.map(f => f.own.join()));
  assert.ok(mem.get('damamondo-film').length < 60000, 'pesa poco: ' + mem.get('damamondo-film').length);
});

test('film: se la partita torna indietro i turni dopo spariscono; un’altra partita nello stesso posto ricomincia da capo', () => {
  mem.clear();
  const G = botGame(5); let old = null;
  while (G.round < 6 && G.phase === 'play') { DM.Film.note(G, 'a'); if (G.round === 3 && !old) old = DM.serialize(G); turn(G); }
  const H = DM.deserialize(old);
  DM.Film.note(H, 'a');
  const film = DM.Film.frames(H, 'a');
  assert.ok(film.every(f => f.r <= 3)); assert.equal(film[film.length - 1].own.join(), Array.from(H.terr).join());
  const K = botGame(9); DM.Film.note(K, 'a');
  assert.equal(DM.Film.frames(K, 'a').length, 1);
  DM.Film.drop('a'); assert.equal(mem.get('damamondo-film'), '{}');
});

test('film: le Capitali che cadono; le partite lunghissime si stringono; Battaglia e tutorial non si registrano', () => {
  mem.clear();
  const G = botGame(5); DM.Film.note(G, 'a'); G.round++;
  const lost = DM.capitalOf(G, 1), at = [lost.x, lost.y]; DM.destroySite(G, lost); DM.Film.note(G, 'a');
  const falls = DM.Film.frames(G, 'a').flatMap(f => f.falls);
  assert.equal(falls.length, 1); assert.equal(falls[0][3], 1); assert.ok(Math.abs(falls[0][1] - at[0]) < .06);
  for (let i = 0; i < DM.Film.MAX * 2 + 9; i++) { G.round++; G.terr[(i * 37) % G.terr.length] = i % 3; DM.Film.note(G, 'a'); }
  const film = DM.Film.frames(G, 'a');
  assert.ok(film.length <= DM.Film.MAX && film.length > DM.Film.MAX / 3, String(film.length));
  assert.equal(film[film.length - 1].own.join(), Array.from(G.terr).join(), 'l’ultimo turno è sempre giusto');
  for (const k of ['bat', 'tut']) { const T = botGame(7); T[k] = {}; DM.Film.note(T, 'c' + k); assert.equal(mem.get('damamondo-film').includes('"c' + k), false); }
  mem.set('damamondo-film', 'rotto'); DM.Film.note(botGame(8), 'z');   // salvato male: si riparte, senza errori
});
