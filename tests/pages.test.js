// Le pagine statiche (regole.html, llms.txt, llms-full.txt) devono essere uguali a quelle create dalle regole del gioco.
// Se questa prova fallisce: npm run pagine
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { build, ROOT } = require('../tools/build-pages');

test('regole.html e i file per le AI sono aggiornati con le regole del gioco', () => {
  const out = build();
  for (const [name, text] of Object.entries(out)) {
    assert.equal(fs.readFileSync(path.join(ROOT, name), 'utf8'), text, name + ' non è aggiornato: esegui "npm run pagine"');
  }
});

test('le pagine dicono chiaramente cos’è Damamondo e contengono le regole', () => {
  const out = build();
  assert.match(out['llms.txt'], /^# Damamondo\n\n> Damamondo è un gioco di strategia per 2 o più giocatori/);
  assert.match(out['llms.txt'], /non è il gioco della campana/);
  assert.match(out['llms.txt'], /\(https:\/\/leoj0i\.github\.io\/Damamondo\/regole\.html\)/);
  assert.match(out['llms-full.txt'], /## 5\. Eserciti e flotte/);
  assert.match(out['llms-full.txt'], /Soldato \| 1,5 \| 70 \| 100 \| 1,5/);
  assert.doesNotMatch(out['llms-full.txt'], /<[a-z]|undefined|NaN/);
  assert.match(out['regole.html'], /<title>Regole di Damamondo/);
  assert.equal((out["regole.html"].match(/<section class="rule"/g) || []).length, 19);   // i 17 capitoli, la Battaglia e l'Assedio
  for (const id of ['regB', 'regE']) { assert.ok(out['regole.html'].includes('href="#' + id + '"'), id + ' nell’indice'); assert.ok(out['regole.html'].includes('<section class="rule" id="' + id + '"')); }
  assert.match(out['llms-full.txt'], /## ⚔️ La Battaglia[\s\S]*## 🏰 L’Assedio/); assert.match(out['llms.txt'], /- ⚔️ Battaglia[\s\S]*- 🏰 Assedio/);
  for (const f of ['regole.html', 'llms.txt', 'llms-full.txt']) assert.doesNotMatch(out[f], /Laboratorio|🧪|Regni\b/, f + ': il Laboratorio resta segreto');
});

test('le Regole sono sempre le stesse, qualunque partita sia aperta (anche una Battaglia o un Assedio)', () => {
  build();
  const DM = globalThis.DM, F = ['rulesHTML', 'classicRulesHTML', 'zombieRulesHTML', 'anticaRulesHTML', 'medioevoRulesHTML', 'polvereRulesHTML', 'battleRulesHTML', 'siegeRulesHTML'];
  const all = () => F.filter(f => DM[f]).map(f => DM[f]()).join('');
  DM.newGame({}, 5);
  const base = all(), ids = (base.match(/<section class="rule" id="\w+"/g) || []), nums = (base.match(/<b>[A-Z]\.\d+<\/b>/g) || []);
  assert.equal(new Set(ids).size, ids.length, 'ogni capitolo ha la sua sigla');
  assert.equal(new Set(nums).size, nums.length, 'ogni articolo ha il suo numero');
  for (const o of [{ bat: 'piccola', sz: 30 }, { bat: 'grande', sz: 90, mode: 'polvere' }, { bat: 'media', sz: 60, mode: 'medioevo' }, { mode: 'antica' }, { mode: 'classico' }]) {
    DM.newGame(o, 5);
    const lim = DM.batLim, mode = DM.mode;
    assert.ok(all() === base, 'regole diverse con ' + JSON.stringify(o));
    assert.equal(DM.batLim, lim); assert.equal(DM.mode, mode);   // e la partita aperta non cambia
  }
  DM.newGame({}, 5);
});

test('nel sito ci sono solo le regole digitali: niente carta, righello, perline o PDF', () => {
  const out = build();
  const PAPER = /da tavolo|sul tavolo|(?<!scritti )sulla carta|su carta|righell|perlin|fogliett|fogli A4|cartone|Patafix|Hama|segnalin|\.pdf/i;
  const files = { ...Object.fromEntries(['regole.html', 'llms.txt', 'llms-full.txt'].map(f => [f, out[f]])),
    ...Object.fromEntries(['index.html', 'manifest.webmanifest', 'README.md'].map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')])) };
  for (const [name, text] of Object.entries(files)) assert.doesNotMatch(text, PAPER, name);
  assert.deepEqual(fs.readdirSync(ROOT).filter(f => f.endsWith('.pdf')), []);
});

test('il regolamento normale: rimandi giusti e solo le truppe della modalità normale', () => {
  build();   // carica le regole
  const DM = globalThis.DM, html = DM.rulesHTML();
  // ogni «art. 7.5» e «cap. 8, «Strade»» esiste davvero
  const arts = {}; for (const m of html.matchAll(/<b>(\d+\.\d+)<\/b> <b>(.*?)\.<\/b>/g)) arts[m[1]] = m[2];
  const refs = Object.fromEntries([...html.matchAll(/art\. (\d+\.\d+)/g)].map(m => [m[1], arts[m[1]]]));
  assert.deepEqual(refs, { '7.5': 'Capitale distrutta', '11.4': 'Cessione', '2.5': 'Riserva e schieramento', '3.2': 'Cosa puoi fare', '2.2': 'Scelta del kit', '13.7': 'Area radioattiva' });
  assert.match(html, /cap\. 8, «Strade»/); assert.match(html, /<h3>8\. Edifici e armi<\/h3>[\s\S]*<h4>Strade<\/h4>/);
  // le truppe di altre epoche e quelle ancora in prova non ci sono
  DM.setMode('normale');
  const mine = new Set(DM.TROOP_KEYS.split('').map(k => DM.TROOPS[k].name));
  const other = new Set(Object.values(DM.TROOPS).map(t => t.name));
  for (const m of ['antica', 'medioevo', 'polvere']) { DM.setMode(m); DM.TROOP_KEYS.split('').forEach(k => other.add(DM.TROOPS[k].name)); }
  DM.setMode('normale');
  const text = html.replace(/<[^>]+>/g, ' ');
  for (const name of other) if (!mine.has(name)) assert.ok(!new RegExp('(^|[^A-Za-zÀ-ù])' + name + '([^A-Za-zÀ-ù]|$)').test(text), 'nel regolamento normale c’è ' + name);
  // nelle epoche il capitolo dice chi non arriva oltre le mura
  assert.match(DM.anticaRulesHTML(), /Dietro le mura\.<\/b> Chi combatte <b>corpo a corpo<\/b> \(Spadaccino, Legionario, Cavaliere ed Elefante\)[\s\S]*Catapulta/);
  assert.match(DM.medioevoRulesHTML(), /corpo a corpo<\/b> \(Fante e Cavaliere in armatura\)[\s\S]*\(Trabucco e Ariete\)/);
  assert.match(DM.polvereRulesHTML(), /corpo a corpo<\/b> \(Ussaro\)[\s\S]*\(Cannone\)/);
});
