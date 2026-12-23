// I capitoli delle altre modalità (Classico, Zombie, epoche), con tutto il gioco caricato, Laboratorio compreso.
const test = require('node:test'), assert = require('node:assert/strict');
const DM = require('./load.js')();
const EPOCHS = ['antica', 'medioevo', 'polvere'], CAPS = { classico: 'classicRulesHTML', zombie: 'zombieRulesHTML', antica: 'anticaRulesHTML', medioevo: 'medioevoRulesHTML', polvere: 'polvereRulesHTML' };
const plain = h => h.replace(/<\/(p|h\d|tr|li|div)>/g, '\n').replace(/<\/t[dh]>/g, ' | ').replace(/<[^>]+>/g, '');
const chapter = m => { DM.setMode('normale'); const h = DM[CAPS[m]](); assert.equal(DM.mode, 'normale'); return h; };
// le righe della tabella che comincia con queste colonne
const rows = (h, head) => plain(h).split('\n').reduce((s, l) => { if (l.startsWith(head)) s.on = true; else if (s.on && !l.includes('|')) { s.on = false; s.done = true; } else if (s.on && !s.done) s.out.push(l.split(' | ').map(c => c.trim())); return s; }, { out: [] }).out;

test('i capitoli delle altre modalità: danno del tu e non hanno buchi', () => {
  for (const m of Object.keys(CAPS)) {
    const t = plain(chapter(m));
    assert.doesNotMatch(t, /undefined|NaN|\[object|\bnull\b/, m);
    assert.doesNotMatch(t, /del giocatore|il proprietario|propri[aeo] |all’istante|teletrasport|Laboratorio/i, m);
    const nums = [...t.matchAll(/^[A-Z]\.(\d+) /gm)].map(x => +x[1]);
    assert.deepEqual(nums, nums.map((_, i) => i + 1), m + ': articoli in fila');
  }
});

test('le epoche: nelle regole ci sono solo le loro truppe (quelle del Laboratorio restano segrete)', () => {
  for (const m of EPOCHS) {
    DM.setMode(m);
    const mine = DM.TROOP_KEYS.split('').map(k => DM.TROOPS[k].name), secret = Object.keys(DM.TROOPS).filter(k => !DM.TROOP_KEYS.includes(k)).map(k => DM.TROOPS[k].name).filter(n => !mine.includes(n));
    const h = chapter(m);
    for (const name of secret) assert.ok(!plain(h).includes(name), m + ': c’è ' + name);
    // ogni truppa ha la sua riga nelle tabelle dei punti e del fuoco
    assert.deepEqual(rows(h, 'Truppa | Vale').map(r => r[0]), mine, m);
    assert.deepEqual(rows(h, 'Truppa | Bruciatura').map(r => r[0]), mine, m);
  }
  DM.setMode('medioevo');
  assert.ok(Object.values(DM.TROOPS).some(t => t.name === 'Grande Bombarda'), 'la prova guarda davvero le truppe segrete');
  DM.setMode('normale');
});

test('le epoche: punti, bruciature e kit sono quelli del gioco', () => {
  const med = chapter('medioevo'), ant = chapter('antica'), pol = chapter('polvere');
  assert.deepEqual(rows(ant, 'Truppa | Vale').find(r => r[0] === 'Elefante').slice(1, 5), ['20', '20', '3', '1']);
  assert.deepEqual(rows(ant, 'Truppa | Vale').find(r => r[0] === 'Trireme').slice(1, 5), ['20', '–', '100', '10']);
  assert.deepEqual(rows(med, 'Truppa | Vale').find(r => r[0] === 'Drago').slice(1, 5), ['20', '–', '3 (solo Maghi)', '–']);
  assert.equal(rows(ant, 'Truppa | Bruciatura').find(r => r[0] === 'Elefante')[1], '-400');
  assert.equal(rows(pol, 'Truppa | Bruciatura').find(r => r[0] === 'Mongolfiera')[1], '–');   // sul Lavico non atterra
  for (const h of [med, ant, pol]) assert.match(plain(h), /Materiali \| – \| 1 punto di ogni materiale[\s\S]*Pozioni \| – \| – \| – \| – \| 2 di ogni tipo/);
  // le carte della montagna: solo gli scenari giusti
  assert.match(ant, /Nello scenario del 218 a\.C\. una cresta/); assert.match(med, /con le Alpi \(1176 e 1429\)/); assert.match(pol, /con le Alpi \(1756, 1812 e 1860\)/);
});

test('il Classico dice i suoi limiti, che non sono quelli di Damamondo', () => {
  const h = chapter('classico'), R = rows(h, 'Giri | Movimenti');
  assert.deepEqual(R.map(r => r.slice(0, 3)), [['1–4', '1', '1'], ['5–10', '2', '1'], ['11–15', '3', '2'], ['16–20', '5', '5'], ['21 e oltre', '8', '8']]);
  DM.setMode('classico');
  for (const r of [1, 4, 5, 10, 11, 15, 16, 20, 21, 50]) {
    const row = R.find(q => { const [a, b] = q[0].split('–').map(x => parseInt(x, 10)); return r >= a && r <= (b || Infinity); });
    assert.deepEqual([+row[1], +row[2]], [DM.moveLimit(r), DM.shotLimit(r)], 'giro ' + r);
  }
  assert.match(plain(h), new RegExp('Una Superbomba vale ' + DM.BOMB.superbomba.shots + ' spari')); assert.equal(DM.BOMB.superbomba.shots, 5);
  DM.setMode('normale');
  assert.match(plain(h), /quattro, Stipendio\+, Velocità, Curacittà e Congelamento/);
});

test('gli Zombie: l’esempio dell’ondata 8 è quello che esce davvero', () => {
  assert.deepEqual(DM.zombieWave(8, 'normale'), { Z: 5, R: 3, G: 1, B: 0 });
  assert.match(plain(chapter('zombie')), /All’ondata 8, a livello Normale, escono 5 Zombi, 3 Corridori e 1 Gigante\. A livello Difficile sono 7 Zombi, 4 Corridori e 1 Gigante\./);
});
