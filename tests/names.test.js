// I nomi: ognuno può dare un nome ai suoi edifici e al suo stato (in tutte le modalità).
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

test('nomi degli edifici: solo i propri, puliti, si tolgono lasciando vuoto, si salvano', () => {
  const G = DM.newScenario('europa1941', 2, 'normale');
  G.p = 2;
  const mine = G.sites.find(s => s.o === 2 && s.k === 'citta'), other = G.sites.find(s => s.o === 0 && s.k === 'citta');
  assert.match(DM.nameSite(G, mine, '  Fortezza   del Nord '), /ora si chiama «Fortezza del Nord»/);
  assert.equal(mine.name, 'Fortezza del Nord');
  assert.match(DM.nameSite(G, other, 'Mia'), /solo ai tuoi edifici/);
  assert.notEqual(other.name, 'Mia');
  DM.nameSite(G, mine, '<b>Lago</b> & "co"');
  assert.equal(mine.name, 'bLago/b co');   // niente simboli che rompono lo schermo
  DM.nameSite(G, mine, 'x'.repeat(40));
  assert.equal(mine.name.length, DM.NAME_MAX);
  assert.match(DM.nameSite(G, mine, ''), /Nome tolto/);
  assert.equal(mine.name, undefined);
  DM.nameSite(G, mine, 'Porto Sicuro');
  assert.equal(DM.deserialize(DM.serialize(G)).sites.find(s => s.id === mine.id).name, 'Porto Sicuro');
  // anche in una partita normale
  const H = DM.newGame({}, 5);
  DM.setPlayers(H, 2);
  const c = DM.addSite(H, 0, 'citta', 10, 10);
  assert.match(DM.nameSite(H, c, 'Roccaforte'), /Roccaforte/);
});

test('nome dello stato: solo il proprio, nel proprio turno, niente doppioni; lo sanno tutti', () => {
  const G = DM.newScenario('europa1941', 2, 'normale');
  G.p = 2;
  assert.match(DM.nameState(G, 0, 'Pippo'), /solo il nome del tuo stato/);
  assert.match(DM.nameState(G, 2, 'germania'), /C’è già uno stato/);
  assert.match(DM.nameState(G, 2, '   '), /non va bene/);
  assert.match(DM.nameState(G, 2, 'Regno di Leo'), /Regno Unito ora si chiama Regno di Leo/);
  assert.equal(G.names[2], 'Regno di Leo');
  assert.ok(G.news.some(n => /Regno di Leo/.test(n.x)));
  assert.equal(DM.deserialize(DM.serialize(G)).names[2], 'Regno di Leo');
});

test('il nome fatto dal gioco: si legge dappertutto al posto di «Città», finché il giocatore non ne sceglie uno', () => {
  const G = testGame({ np: 2 }); G.p = 0;
  DM.storySetup(G);
  const c = DM.addSite(G, 0, 'citta', 21, 20), p = DM.addSite(G, 0, 'min', 24, 20);
  assert.equal(DM.siteNick(G, c), ''); assert.equal(DM.siteCall(G, c), 'Città');
  DM.storyCheck(G, -1);
  const n = G.story.nm[c.id];
  assert.ok(n); assert.equal(c.name, undefined);
  assert.deepEqual([DM.siteNick(G, c), DM.siteCall(G, c), DM.siteTo(G, c), DM.siteLabel(G, c)], [n, n, 'a ' + n, '«' + n + '» (Città)']);
  assert.equal(DM.siteProper(G, { k: 'porto', par: c.id }), n + ' (Porto)');
  assert.equal(DM.siteNick(G, p), '', 'solo le città hanno un nome da sole');
  DM.nameSite(G, c, n); assert.equal(c.name, undefined, 'lasciato com’è resta quello del gioco');
  DM.nameSite(G, c, 'Osaka'); assert.equal(DM.siteCall(G, c), 'Osaka');
  assert.equal(DM.nameSite(G, c, ''), 'Nome tolto: ora è ' + n + '.'); assert.equal(DM.siteCall(G, c), n);
});
