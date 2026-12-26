// 🧪 📜 la Storia (Laboratorio): un registro di quello che succede (con nomi e date) e un racconto a capitoli.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

test('storia: le date (1 giro = mezzo mese, si comincia a marzo del primo anno)', () => {
  assert.equal(DM.storyDateText(1), 'nella prima metà di marzo del primo anno');
  assert.equal(DM.storyDateText(2), 'nella seconda metà di marzo del primo anno');
  assert.equal(DM.storyDateText(3), 'nella prima metà di aprile del primo anno');
  assert.equal(DM.storyDateText(25), 'nella prima metà di marzo del secondo anno');
  assert.equal(DM.storyDate(24).m, 1);   // il giro 24 è febbraio: dopo dicembre l'anno cambia
});

test('storia: guerra, città prese, perdite, pace, alleanza; il racconto ha capitoli', () => {
  const G = testGame({ np: 3 });
  DM.storySetup(G); DM.dipSetup(G);
  DM.storyCheck(G, -1);
  assert.equal(G.story.ev[0].k, 'start');
  const c = DM.addSite(G, 1, 'citta', 44, 22), nome = G.story.nm[c.id];
  DM.storyCheck(G, 1);
  assert.ok(G.story.ev.some(e => e.k === 'found' && e.a === 1));
  assert.ok(nome === undefined || typeof nome === 'string');
  DM.declareWar(G, 0, 1); DM.storyCheck(G, 0);
  assert.ok(G.story.ev.some(e => e.k === 'war' && e.a === 0 && e.b === 1));
  c.o = 0; DM.storyCheck(G, 0);
  const tk = G.story.ev.find(e => e.k === 'take');
  assert.ok(tk && tk.a === 0 && tk.b === 1 && tk.n);
  // perdite: almeno 3 unità nel turno di chi attacca
  for (let i = 0; i < 4; i++) DM.addUnit(G, 'S', 1, 30 + i, 30);
  DM.storyCheck(G, -1);
  G.units = G.units.filter(u => !(u.o === 1 && u.y === 30));
  DM.storyCheck(G, 0);
  assert.ok(G.story.ev.some(e => e.k === 'loss' && e.a === 0 && e.b === 1 && e.n >= 3));
  // pace
  DM.askPeace(G, 0, 1); DM.answerReq(G, G.reqs.find(z => z.k === 'peace').id, 1, true);
  DM.storyCheck(G, -1);
  assert.ok(G.story.ev.some(e => e.k === 'peace'));
  // alleanza
  DM.askAlly(G, 0, 2); DM.answerReq(G, G.reqs.find(z => z.k === 'ally').id, 2, true);
  DM.storyCheck(G, -1);
  assert.ok(G.story.ev.some(e => e.k === 'ally'));
  // racconto
  const ch = DM.storyText(G);
  assert.equal(ch[0].title, 'Il primo anno', 'un capitolo per ogni anno');
  assert.match(ch[0].paras[0], /^Nella prima metà di marzo, /);
  const all = ch.map(x => x.title + ' ' + x.paras.join(' ')).join(' ');
  assert.match(all, /la guerra di \S/, 'la guerra ha un nome');
  // due attacchi nello stesso giro senza dichiarazione: ognuno col suo nome
  G.story.ev.push({ k: 'war', a: 2, b: 0, r: G.round }, { k: 'war', a: 2, b: 1, r: G.round });
  assert.doesNotMatch(DM.storyText(G).map(x => x.paras.join(' ')).join(' '), /cominciava \.|scoppiava \.|cominciata \./);
  assert.ok(all.includes(tk.n), 'la città presa ha il suo nome nel racconto');
  assert.match(all, /pace/);
  assert.doesNotMatch(all, /undefined|\{[A-Za-z]+\}|NaN/);
});

test('storia: gli episodi (assedio, città che resiste, città che cade dopo l’assedio, riconquista, ritirata)', () => {
  const G = testGame({ np: 3 });
  DM.storySetup(G);
  DM.storyCheck(G, -1);
  const c = DM.addSite(G, 1, 'citta', 44, 22);
  DM.storyCheck(G, -1);
  const ev = k => G.story.ev.filter(e => e.k === k);
  // 4 truppe nemiche intorno alla città per 4 giri: un assedio
  let us = [0, 1, 2, 3].map(i => DM.addUnit(G, 'S', 0, 44 + Math.cos(i) * 1.5, 22 + Math.sin(i) * 1.5));
  for (let i = 0; i < 5; i++) { G.round++; DM.storyCheck(G, -1); }
  assert.equal(ev('siege').length, 1);
  // se ne vanno: la città ha resistito
  G.units = G.units.filter(u => !us.includes(u));
  G.round += 2; DM.storyCheck(G, -1);
  assert.equal(ev('held').length, 1);
  // di nuovo, e questa volta cade
  us = [0, 1, 2, 3].map(i => DM.addUnit(G, 'S', 0, 44 + Math.cos(i) * 1.5, 22 + Math.sin(i) * 1.5));
  for (let i = 0; i < 5; i++) { G.round++; DM.storyCheck(G, -1); }
  assert.ok(ev('siege')[1].ag, 'ancora una volta');
  c.o = 0; G.round++; DM.storyCheck(G, 0);
  assert.ok(ev('take')[0].sg >= 4, 'cadde dopo l’assedio');
  G.units = G.units.filter(u => !us.includes(u)); DM.storyCheck(G, -1);
  // la riprende chi l'aveva
  c.o = 1; G.round++; DM.storyCheck(G, 1);
  assert.ok(ev('take')[1].re, 'riconquista');
  // una battaglia persa e poi la ritirata
  const mine = [0, 1, 2, 3, 4].map(i => DM.addUnit(G, 'S', 2, 20 + i * .5, 30));
  DM.storyCheck(G, -1);
  G.units = G.units.filter(u => !mine.slice(0, 3).includes(u));
  DM.storyCheck(G, 0);
  assert.equal(ev('loss').length, 1);
  mine.slice(3).forEach(u => { u.x = 20; u.y = 37; });
  DM.storyCheck(G, 2);
  assert.equal(ev('retreat').length, 1);
  assert.equal(ev('retreat')[0].b, 2);
  const txt = DM.storyText(G).map(x => x.paras.join(' ')).join(' ');
  assert.match(txt, /assedi/);
  assert.match(txt, /di assedio|resistette|resistito|l’assedio/);
  assert.match(txt, /riconquistò|si riprese|tornò a/);
  assert.match(txt, /ritirarono|ripiegarono/);
  assert.doesNotMatch(txt, /undefined|\{[A-Za-z]+\}|NaN/);
});

test('storia: i nomi di guerre, paci, alleanze e battaglie (si votano; chi vince decide da solo; i bot non votano)', () => {
  const G = testGame({ np: 3 });
  DM.storySetup(G); DM.dipSetup(G);
  DM.storyCheck(G, -1);
  const find = k => DM.storyNames(G).find(z => G.story.ev[z.i].k === k);
  // una guerra in corso tra due persone: si vota, devono dire di sì tutti e due
  DM.declareWar(G, 0, 1); DM.storyCheck(G, 0);
  const w = find('war');
  assert.ok(w && /^La guerra /.test(w.name));
  assert.deepEqual(DM.storyNameRight(G, w.i, 0), { to: [1], need: 1 });
  assert.equal(DM.storyNameRight(G, w.i, 2), null, 'chi non c’entra non la nomina');
  assert.match(DM.storyAskName(G, 0, w.i, 'Guerra delle Paludi'), /Richiesta mandata/);
  const r = DM.reqsFor(G, 1).find(z => z.k === 'name');
  assert.match(DM.reqText(G, r), /propone un nuovo nome per «La guerra .*»: «<b>Guerra delle Paludi<\/b>»/);
  assert.match(DM.answerReq(G, r.id, 1, true), /ora si chiama «Guerra delle Paludi»/);
  const txt = () => DM.storyText(G).map(x => x.paras.join(' ')).join(' ');
  assert.match(txt(), /cominciava la Guerra delle Paludi/);
  // un no: con due persone il nome non passa
  DM.storyAskName(G, 1, w.i, 'Grande Guerra');
  assert.match(DM.answerReq(G, DM.reqsFor(G, 0).find(z => z.k === 'name').id, 0, false), /non è passato/);
  assert.equal(G.story.ev[w.i].nm, 'Guerra delle Paludi');
  assert.match(DM.storyAskName(G, 0, w.i, 'p<b>'), /Richiesta/, 'il nome si pulisce');
  G.reqs = [];
  // alleanza: 2 entra con 0; la guerra ora è di tre persone, basta la maggior parte
  DM.askAlly(G, 0, 2); DM.answerReq(G, G.reqs.find(z => z.k === 'ally').id, 2, true);
  DM.storyCheck(G, -1);
  assert.deepEqual(DM.storyNameRight(G, w.i, 0), { to: [1, 2], need: 1 });
  DM.storyAskName(G, 0, w.i, 'La guerra lunga');
  const r2 = G.reqs.find(z => z.k === 'name');
  assert.match(DM.answerReq(G, r2.id, 1, false), /si aspettano gli altri/);
  assert.match(DM.answerReq(G, r2.id, 2, true), /ora si chiama «La guerra lunga»/);
  assert.match(txt(), /cominciava la guerra lunga/);
  const al = find('ally');
  assert.ok(al && /^Il patto di /.test(al.name));
  assert.match(txt(), /il patto di /);
  // pace: la firmano in due e ha un nome
  DM.askPeace(G, 0, 1); DM.answerReq(G, G.reqs.find(z => z.k === 'peace').id, 1, true);
  DM.storyCheck(G, -1);
  const pc = find('peace');
  assert.ok(pc && /^La pace di /.test(pc.name));
  assert.deepEqual(DM.storyNameRight(G, pc.i, 1), { to: [0], need: 1 });
  // battaglia: decide da solo chi l'ha vinta
  DM.declareWar(G, 1, 0); DM.storyCheck(G, 1);
  const us = [0, 1, 2, 3].map(i => DM.addUnit(G, 'S', 0, 30 + i * .3, 30));
  DM.storyCheck(G, -1);
  G.units = G.units.filter(u => !us.includes(u));
  DM.storyCheck(G, 1);
  const bt = find('loss');
  assert.ok(bt && /^La battaglia (di|del|della|delle|dei) /.test(bt.name), bt && bt.name);
  assert.equal(DM.storyNameRight(G, bt.i, 0), null);
  assert.match(DM.storyAskName(G, 1, bt.i, 'Battaglia del Ponte'), /ora si chiama «Battaglia del Ponte»/);
  assert.match(txt(), /la Battaglia del Ponte/);
  // la guerra finisce con uno stato eliminato: decide da solo chi ha vinto
  const w2 = DM.storyNames(G).filter(z => G.story.ev[z.i].k === 'war').pop();
  G.players[0].out = true; DM.storyCheck(G, 1);
  assert.deepEqual(DM.storyNameRight(G, w2.i, 1), { alone: true });
  assert.equal(DM.storyNameRight(G, w2.i, 0), null);
  // i bot non votano: in guerra con un bot si decide da soli
  const B = testGame({ np: 2 }); DM.setBot(B, 1, 'normale'); DM.storySetup(B); DM.dipSetup(B); DM.storyCheck(B, -1);
  const bw = DM.storyNames(B).find(z => B.story.ev[z.i].k === 'war');
  assert.deepEqual(DM.storyNameRight(B, bw.i, 0), { alone: true });
  assert.equal(DM.storyNameRight(B, bw.i, 1), null);
  assert.doesNotMatch(txt(), /undefined|\{[A-Za-z]+\}|NaN/);
});

test('storia: gli eroi (chi abbatte tante truppe, chi difende da solo, chi prende la capitale) e quando cadono', () => {
  const G = testGame({ np: 2 });
  DM.storySetup(G); DM.storyCheck(G, -1);
  const ev = k => G.story.ev.filter(e => e.k === k);
  // abbatte la quinta truppa nemica: è un eroe
  const u = DM.addUnit(G, 'S', G.p, 30, 30); u.kl = DM.STORY_HERO - 1;
  const e = DM.addUnit(G, 'S', 1 - G.p, 30.6, 30); e.hp = 1;
  DM.shootAt(G, u, DM.shootTargets(G, e.x, e.y).find(t => t.type === 'units'));
  assert.equal(u.kl, DM.STORY_HERO);
  assert.match(u.hn, /^il soldato [A-Z][a-z]+ [A-Z][a-z]+$/);
  assert.equal(ev('hero')[0].w, 'kills');
  assert.ok(G.story.ev.indexOf(ev('war')[0]) < G.story.ev.indexOf(ev('hero')[0]), 'prima la guerra, poi l’eroe');
  // un solo difensore durante l'assedio: se la città resiste è un eroe
  const c = DM.addSite(G, 1, 'citta', 44, 22);
  DM.storyCheck(G, -1);
  const d = DM.addUnit(G, 'T', 1, 44.3, 22);
  let us = [0, 1, 2, 3].map(i => DM.addUnit(G, 'S', 0, 44 + Math.cos(i) * 1.5, 22 + Math.sin(i) * 1.5));
  for (let i = 0; i < 5; i++) { G.round++; DM.storyCheck(G, -1); }
  G.units = G.units.filter(v => !us.includes(v));
  G.round += 2; DM.storyCheck(G, -1);
  assert.ok(d.hn && ev('hero').some(h => h.w === 'def' && h.a === 1), 'chi ha difeso da solo');
  assert.match(d.hn, /«/, 'un carrarmato ha un nome di battaglia');
  // chi prende la capitale: la truppa più vicina
  const cap = G.sites.find(z => z.k === 'cap' && z.o === 1), n = DM.addUnit(G, 'S', 0, cap.x + .5, cap.y);
  G.units = G.units.filter(v => v !== d);
  cap.o = 0; G.round++; DM.storyCheck(G, 0);
  assert.ok(n.hn && ev('hero').some(h => h.w === 'cap' && h.a === 0));
  // il difensore era già sparito: è caduto
  assert.ok(ev('fall').some(f => f.a === 1 && f.h === d.hn));
  const txt = DM.storyText(G).map(x => x.paras.join(' ')).join(' ');
  assert.ok(txt.includes(u.hn) && txt.includes(n.hn) && txt.includes(d.hn));
  assert.doesNotMatch(txt, /undefined|\{[A-Za-z]+\}|NaN/);
  // cade subito dopo essere diventato eroe: niente nome ripetuto; una nave «fu affondata»
  const g2 = testGame({ np: 2 }); DM.storySetup(g2); DM.storyCheck(g2, -1);
  const nv = DM.addUnit(g2, 'N', 0, 30, 30); nv.kl = DM.STORY_HERO - 1;
  const e2 = DM.addUnit(g2, 'S', 1, 30.6, 30); e2.hp = 1;
  DM.shootAt(g2, nv, DM.shootTargets(g2, e2.x, e2.y).find(t => t.type === 'units'));
  assert.match(nv.hn, /^la nave «/);
  g2.units = g2.units.filter(v => v !== nv); DM.storyCheck(g2, 0);
  const t2 = DM.storyText(g2).map(x => x.paras.join(' ')).join(' ');
  assert.match(t2, /Ma (poco dopo fu affondata|la sua fortuna durò poco: andò presto a fondo)\./);
  assert.equal(t2.split(nv.hn).length - 1, 1, 'il nome una volta sola');
  // niente truppe donne
  for (let id = 1; id < 300; id++) assert.doesNotMatch(DM.storyHeroName(g2, { id, t: 'S', o: 0 }), /soldata|Giulia|Sara|Anna/);
  // i nomi cambiano con l'epoca
  const was = DM.mode;
  try {
    for (const [m, t, re] of [['antica', 'F', /^l’arciere [A-Z][a-z]+ [A-Z][a-z]+$/], ['medioevo', 'S', / da [A-Z]/]]) {
      const g = testGame({ np: 2 }); DM.setMode(m); DM.storySetup(g); DM.storyCheck(g, -1);
      const a = g.sites.find(z => z.k === 'cap' && z.o === 1), k = DM.addUnit(g, t, 0, a.x + .5, a.y);
      a.o = 0; g.round++; DM.storyCheck(g, 0);
      assert.match(k.hn || '', re, m + ': ' + k.hn);
    }
  } finally { DM.setMode(was); }
});

test('storia: racconta solo quello che tutti vedono (Sottomarini nascosti, mine)', () => {
  const G = testGame({ np: 2 });
  DM.storySetup(G); DM.storyCheck(G, -1);
  const ev = k => G.story.ev.filter(e => e.k === k);
  DM.addSite(G, 1, 'citta', 44, 22); DM.storyCheck(G, -1);
  // 4 Sottomarini nascosti intorno alla città: nessun assedio
  const subs = [0, 1, 2, 3].map(i => DM.addUnit(G, 'U', 0, 44 + Math.cos(i) * 1.5, 22 + Math.sin(i) * 1.5));
  assert.ok(DM.hiddenFrom(G, subs[0], 1), 'nascosti');
  for (let i = 0; i < 6; i++) { G.round++; DM.storyCheck(G, -1); }
  assert.equal(ev('siege').length, 0);
  G.units = G.units.filter(u => !subs.includes(u)); DM.storyCheck(G, -1);
  // assedio vero, difeso solo da un Sottomarino nascosto: la città resiste ma niente eroe
  const sub = DM.addUnit(G, 'U', 1, 44.4, 22.4);
  const us = [0, 1, 2, 3].map(i => DM.addUnit(G, 'S', 0, 44 + Math.cos(i) * 1.5, 22 + Math.sin(i) * 1.5));
  for (let i = 0; i < 6; i++) { G.round++; DM.storyCheck(G, -1); }
  assert.equal(ev('siege').length, 1, 'il Sottomarino nascosto non conta tra i difensori');
  G.units = G.units.filter(u => !us.includes(u));
  G.round += 2; DM.storyCheck(G, -1);
  assert.equal(ev('held').length, 1);
  assert.ok(!sub.hn && !ev('hero').length, 'un Sottomarino nascosto non diventa eroe');
  // le mine: le truppe saltano nel turno di chi ci passa sopra, e non è una battaglia
  const m = [0, 1, 2].map(i => DM.addUnit(G, 'S', 1, 20 + i, 35));
  DM.storyCheck(G, -1);
  G.units = G.units.filter(u => !m.includes(u)); DM.storyCheck(G, 1);
  assert.equal(ev('loss').length, 0);
  assert.doesNotMatch(DM.storyText(G).map(x => x.paras.join(' ')).join(' '), /[Ss]ottomarin/);
});

test('storia: non c’è negli Zombie e nelle Battaglie; si salva; i bot giocano e il racconto si scrive', () => {
  const Z = testGame({ np: 2 }); Z.zb = { o: 1 }; DM.storySetup(Z); assert.ok(!Z.story);
  const R = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 11);
  DM.setPlayers(R, 3);
  for (let i = 0; i < 3; i++) DM.setBot(R, i, 'normale');
  DM.storySetup(R);
  let g = 0; while (R.phase !== 'play' && g++ < 20) DM.botSetup(R);
  assert.equal(R.story.ev[0] && R.story.ev[0].k, 'start', 'la storia comincia quando le Capitali sono al loro posto');
  let n = 0;
  while (R.phase !== 'over' && n++ < 400 && R.round < 80) { DM.botPlayTurn(R); if (R.phase !== 'over') DM.endTurn(R); }
  assert.ok(R.story.ev.length > 3);
  const H = DM.deserialize(DM.serialize(R));
  assert.deepEqual(H.story.ev, R.story.ev);
  const txt = DM.storyText(H).map(x => x.paras.join(' ')).join(' ');
  assert.ok(txt.length > 100);
  assert.doesNotMatch(txt, /undefined|\{[A-Za-z]+\}|NaN|Città \d/);
});

test('storia e guerra e pace: i capitoli delle Regole (solo nel Laboratorio, mai nelle pagine pubbliche)', () => {
  const T = DM.storyRulesHTML(), W = DM.dipRulesHTML();
  assert.match(T, /id="regT"[\s\S]*📜 La Storia 🧪[\s\S]*mezzo mese[\s\S]*✏️ I nomi/);
  assert.match(W, /id="regG"[\s\S]*Guerra e pace 🧪[\s\S]*Dichiara guerra[\s\S]*Proponi la pace/);
  const fs = require('fs'), path = require('path');
  for (const f of ['regole.html', 'llms.txt', 'llms-full.txt']) {
    const t = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    assert.doesNotMatch(t, /Laboratorio|Scrivi la storia|regT|regG/, f + ': il Laboratorio resta segreto');
  }
});

test('📜 il racconto in ordine: anni coi giri, un tipo per ogni frase, i filtri per tipo e per stato', () => {
  const G = testGame({ np: 3 }); G.names = ['Aldo', 'Bea', 'Ciro']; G.round = 50; G.phase = 'over';
  const ev = [{ k: 'start', r: 1, st: [[0, 'Altavalle'], [1, 'Roccasole'], [2, 'Milano']] }, { k: 'found', r: 2, a: 0, n: 'Porto Lungo' }, { k: 'war', r: 2, a: 1, b: 2 }, { k: 'loss', r: 2, a: 1, b: 2, n: 4, pl: 'del fiume' },
    { k: 'hero', r: 2, a: 1, h: 'il soldato Marco Bellini', w: 'kills', n: 5 }, { k: 'fall', r: 2, a: 1, h: 'il soldato Marco Bellini', c: '', f: 0 }, { k: 'ally', r: 21, os: [0, 1] }, { k: 'win', r: 50, a: 0, ws: [0, 1] }];
  G.story = { ev, nm: {} };
  const B = DM.storyBook(G), all = DM.storyFilter(B.years, [], -1), flat = Y => Y.flatMap(y => y.days.flatMap(d => d.items.map(z => z.text)));
  assert.deepEqual(B.years.map(y => [y.y, y.from, y.to]), [[1, 1, 20], [2, 21, 44], [3, 45, 50]]);
  B.years.forEach(y => [y.from, y.to].forEach(r => assert.equal(DM.storyDate(r).y, y.y)));
  assert.deepEqual(all.map(y => y.n), [5, 1, 1]); assert.equal(all[0].days[0].date, 'Prima metà di marzo'); assert.equal(all[2].days[0].gap, 'Passò più di un anno senza grandi fatti.');
  assert.deepEqual(B.cats.map(c => c.k + c.n), ['guerre2', 'batt1', 'citta1', 'patti1', 'eroi1']); assert.deepEqual(B.states, [0, 1, 2]);
  // la frase dell'eroe che cade subito dopo resta attaccata alla sua
  const hero = flat(DM.storyFilter(B.years, ['eroi'], -1)); assert.equal(hero.length, 1); assert.match(hero[0], /^(Tra|Il) .*Marco Bellini.* Ma .*(cadde|sopravvisse)/);
  // coi filtri: niente «Intanto…» se manca la frase prima, niente anni vuoti, più tipi insieme
  assert.deepEqual(DM.storyFilter(B.years, ['patti'], -1).map(y => y.y), [2]); assert.doesNotMatch(flat(DM.storyFilter(B.years, ['batt'], -1))[0], /^(Intanto|Nello stesso|Poco dopo)/);
  assert.equal(flat(DM.storyFilter(B.years, ['batt', 'eroi'], -1)).length, 2);
  const ciro = flat(DM.storyFilter(B.years, [], 2)); assert.equal(ciro.length, 3); assert.ok(ciro.every(t => /Ciro/.test(t)));
  assert.deepEqual(DM.storyFilter(B.years, ['patti'], 2), []);
  // ogni tipo di fatto ha la sua icona, e i filtri non perdono niente: tutto sta sotto almeno un filtro, tranne l'inizio
  assert.ok(B.years.every(y => y.days.every(d => d.items.every(z => z.ico !== '📜' && (z.cats.length || z.ico === '🏁')))));
});

test('✏️ i nomi delle truppe: solo eroi, Veterani ed Élite che non sono persone; il nome cambia anche nella Storia', () => {
  const G = testGame({ np: 2 }); G.p = 0;
  DM.storySetup(G); DM.storyCheck(G, -1);
  const n = DM.addUnit(G, 'N', 0, 30, 30), s = DM.addUnit(G, 'S', 0, 31, 30), T = DM.addUnit(G, 'T', 0, 32, 30), foe = DM.addUnit(G, 'T', 1, 40, 30);
  assert.ok(!DM.canNameUnit(G, n), 'una nave qualunque no');
  n.hn = 'la nave «Tuono»'; s.hn = 'il soldato Marco Bellini'; s.gr = 1; T.gr = 1; foe.gr = 2;
  G.story.he[n.id] = { n: n.hn, o: 0, r: 1, c: 's', f: 1 };
  G.story.ev.push({ k: 'hero', a: 0, h: n.hn, w: 'kills', n: 5, r: 1 });
  assert.deepEqual([n, s, T, foe].map(u => DM.canNameUnit(G, u)), [true, false, true, false]);
  assert.match(DM.nameUnit(G, s, 'Pippo'), /solo alle tue navi/); assert.equal(s.hn, 'il soldato Marco Bellini');
  assert.equal(DM.nameUnit(G, n, ' «Tempesta» '), 'La nave ora si chiama «Tempesta».');
  assert.equal(n.hn, 'la nave «Tempesta»'); assert.equal(DM.unitNick(n), 'Tempesta');
  const txt = () => DM.storyText(G).map(x => x.paras.join(' ')).join(' ');
  assert.match(txt(), /la nave «Tempesta»/); assert.doesNotMatch(txt(), /Tuono/);
  assert.match(DM.nameUnit(G, n, ''), /non va bene/, 'un eroe un nome ce l’ha sempre');
  // un Veterano: il nome è suo, e se poi diventa un eroe lo tiene
  assert.match(DM.nameUnit(G, T, 'tempesta'), /C’è già/);
  assert.equal(DM.nameUnit(G, T, 'Furia'), 'Il carrarmato ora si chiama «Furia».');
  assert.deepEqual([T.nk, T.hn], ['Furia', undefined]);
  assert.equal(DM.nameUnit(G, T, ''), 'Nome tolto.'); assert.equal(T.nk, undefined);
  DM.nameUnit(G, T, 'Furia'); T.kl = DM.STORY_HERO - 1;
  const e = DM.addUnit(G, 'S', 1, 32.6, 30); e.hp = 1;
  DM.shootAt(G, T, DM.shootTargets(G, e.x, e.y).find(t => t.type === 'units'));
  assert.deepEqual([T.hn, T.nk], ['il carrarmato «Furia»', undefined]);
  // caduta: la Storia usa il nome nuovo
  G.units = G.units.filter(u => u !== n); G.round++; DM.storyCheck(G, -1);
  assert.ok(G.story.ev.some(z => z.k === 'fall' && z.h === 'la nave «Tempesta»'));
  G.p = 1; assert.ok(!DM.canNameUnit(G, T), 'solo quando tocca a te');
});
