// Profili e codice del profilo: il codice contiene tutto e si rilegge uguale; più profili nello stesso telefono; ospiti.
const test = require('node:test'), assert = require('node:assert/strict');
const { DM, testGame } = require('./helpers');

// memoria finta del browser e Impostazioni finte (in Node non ci sono)
const mem = {};
globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const prefs = {};
DM.Prefs = { get: k => prefs[k], set: o => Object.assign(prefs, o) };
DM.Secrets = DM.Secrets || { list: () => JSON.parse(mem['damamondo-segreti'] || '[]'), medal: n => n >= 14 ? '🥇' : n >= 7 ? '🥈' : n >= 3 ? '🥉' : '', hasOrig: () => DM.Secrets.list().includes('originale') };
const clear = () => { Object.keys(mem).forEach(k => delete mem[k]); Object.keys(prefs).forEach(k => delete prefs[k]); };

test('codice del profilo: si rilegge uguale; un errore di battitura si scopre', () => {
  const p = { id: 4242, name: 'Leo ⭐', created: Date.UTC(2026, 11, 1), secrets: ['oggi', 'alpi', 'luna', 'originale'], trophies: ['primi', 'magnate', 'kit3', 'spaziale'],
    st: { gelo: 7, vulc: 2, kit3: 4 }, look: { pcolor: 'argento', ptitle: 'minatore', pcap: 'castello', gold: false, pstyle: 'vichingo', pbanner: true, pmarch: false, pmap: 'pergamena', pcomet: false }, gifts: [] };
  const c = DM.profileCode(p);
  assert.match(c, /^([2-9A-HJ-NP-Z]{4}-)+[2-9A-HJ-NP-Z]{1,4}$/, 'solo lettere e cifre che non si confondono, a gruppi di 4');
  assert.deepEqual(DM.readProfileCode(c), p);
  assert.deepEqual(DM.readProfileCode(c.toLowerCase().replace(/-/g, ' ')), p, 'minuscole e spazi vanno bene');
  // una lettera sbagliata, un pezzo mancante, scritte a caso: codice rifiutato
  const wrong = c.slice(0, 7) + (c[7] === 'A' ? 'B' : 'A') + c.slice(8);
  for (const bad of [wrong, c.slice(0, -5), 'CIAO', '', 'AAAA-'.repeat(12)]) assert.equal(DM.readProfileCode(bad), null, bad);
  // capitale dorata
  assert.equal(DM.readProfileCode(DM.profileCode(Object.assign({}, p, { look: { gold: true } }))).look.gold, true);
});

test('profili nel telefono: il primo tiene i progressi; un secondo profilo è vuoto; si scambiano; codice su un altro telefono', () => {
  clear();
  mem['damamondo-segreti'] = JSON.stringify(['oggi']);
  mem['damamondo-trofei'] = JSON.stringify({ got: { curioso: 1 }, st: {} });
  prefs.ptitle = 'esploratore';
  assert.equal(DM.Profiles.me(), null);
  DM.Profiles.create('Leo');
  const leo = DM.Profiles.me();
  assert.equal(leo.name, 'Leo');
  assert.deepEqual(leo.secrets, ['oggi'], 'le mappe già trovate restano tue');
  assert.ok(leo.trophies.got.curioso);
  // il fratello: profilo nuovo, vuoto
  DM.Profiles.createEmpty('Fratello');
  assert.equal(DM.Profiles.me().name, 'Fratello');
  assert.deepEqual(DM.Secrets.list(), []);
  assert.ok(!DM.Trophies.has('curioso'));
  assert.equal(prefs.ptitle, '');
  DM.Trophies.unlock('primi');
  // si torna a Leo: i suoi progressi tornano, quelli del fratello restano suoi
  DM.Profiles.use(leo.id);
  assert.deepEqual(DM.Secrets.list(), ['oggi']);
  assert.ok(DM.Trophies.has('curioso') && !DM.Trophies.has('primi'));
  assert.equal(prefs.ptitle, 'esploratore');
  const bro = DM.Profiles.others()[0];
  assert.ok(bro.trophies.got.primi);
  // il codice di Leo su un telefono nuovo
  const code = DM.Profiles.code();
  clear();
  const r = DM.Profiles.fromCode(code);
  assert.equal(r.name, 'Leo');
  assert.equal(DM.Profiles.me().id, leo.id);
  assert.deepEqual(DM.Secrets.list(), ['oggi']);
  assert.ok(DM.Trophies.has('curioso'));
  assert.equal(prefs.ptitle, 'esploratore');
  // lo stesso codice di nuovo: aggiorna, non raddoppia
  DM.Profiles.fromCode(code);
  assert.equal(DM.Profiles.all().length, 1);
  assert.equal(DM.Profiles.fromCode('sbagliato'), null);
});

test('in partita: amico ospite con i suoi premi; i trofei solo al profilo attivo', () => {
  clear();
  DM.Profiles.create('Leo');
  // l'aspetto dell'ospite: solo i premi dei trofei che ha davvero
  const look = DM.lookFromProfile({ id: 7, name: 'Amico', secrets: ['oggi', 'alpi', 'luna'], trophies: ['conquistatore'], look: { pcolor: 'argento', ptitle: 'minatore', pcap: 'torre', gold: true } });
  assert.deepEqual([look.pcolor, look.ptitle, look.pcap, look.gold, look.medal], ['argento', '', '', false, '🥉']);
  // partita: Leo (tu) contro un bot
  const G = testGame({ np: 2 }); DM.setBot(G, 1, 'difficile');
  G.looks = [{ self: true }, null]; G.owner = DM.Profiles.me().id;
  assert.equal(DM.trophyMe(G), 0);
  // un amico ospite contro un bot: i trofei non vanno a te
  const H = testGame({ np: 2 }); DM.setBot(H, 1, 'difficile');
  H.looks = [look, null];
  assert.equal(DM.trophyMe(H), -1);
  DM.applyLook(H);
  assert.equal(DM.PLAYER_COLORS[0], DM.REWARDS.argento.col);
  assert.equal(DM.titleOf(H, 0), '');
  assert.equal(DM.medalOf(H, 0), '🥉');
  DM.applyLook(null);
  // la partita di Leo continuata dal profilo del fratello: niente trofei
  DM.Profiles.createEmpty('Fratello');
  assert.equal(DM.trophyMe(G), -1);
  clear();
});

test('Pioniere 2026: distintivo e colore aurora per i profili creati nel 2026 (anche dal codice)', () => {
  clear();
  DM.Profiles.create('Leo');
  const me = DM.Profiles.me();
  assert.ok(DM.isPioneer(me), 'creato a dicembre 2026');
  assert.ok(DM.Trophies.rewardOk('aurora'));
  prefs.pcolor = 'aurora';
  const G = testGame({ np: 2 }); DM.setBot(G, 1, 'difficile'); G.looks = [{ self: true }, null];
  DM.applyLook(G);
  assert.match(DM.PLAYER_COLORS[0], /^#[0-9a-f]{6}$/);
  assert.notEqual(DM.auroraColor(0), DM.auroraColor(3000), 'il colore cambia piano piano');
  assert.ok(DM.hasAurora(G) && DM.pioneerOf(G, 0));
  DM.applyLook(null);
  // dal codice: resta Pioniere; un profilo del 2027 no
  const d = DM.readProfileCode(DM.Profiles.code());
  assert.ok(DM.isPioneer(d));
  assert.equal(d.look.pcolor, 'aurora');
  const late = Object.assign({}, d, { created: Date.UTC(2027, 0, 2) });
  assert.ok(!DM.isPioneer(DM.readProfileCode(DM.profileCode(late))));
  const L = DM.lookFromProfile(Object.assign({}, late, { look: { pcolor: 'aurora' } }));
  assert.equal(L.pcolor, '', 'aurora solo ai pionieri');
  assert.equal(DM.lookFromProfile(d).pioneer, true);
  clear();
});

test('regali firmati: valgono solo per il profilo giusto; entrano nel codice del profilo; i premi del Creatore', async () => {
  clear();
  // chiave di prova (la chiave vera non è nei file)
  const S = globalThis.crypto.subtle;
  const k = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  DM.giftTestKey(Buffer.from(await S.exportKey('raw', k.publicKey)).toString('base64'));
  const sign = async (t, id) => Buffer.from(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privateKey, new TextEncoder().encode('damamondo-regalo:' + t + ':' + id))).toString('hex');
  DM.Profiles.create('Leo');
  const me = DM.Profiles.me();
  assert.ok(!DM.Trophies.rewardOk('creatore'));
  // un regalo fatto per un altro profilo non vale
  assert.match((await DM.Profiles.redeem(DM.giftCode('creatore', await sign('creatore', me.id + 1)))).err, /non è per il tuo profilo/);
  assert.match((await DM.Profiles.redeem('ABCD-EFGH')).err, /non va/);
  const r = await DM.Profiles.redeem(DM.giftCode('creatore', await sign('creatore', me.id)));
  assert.ok(r.ok);
  assert.ok(DM.Trophies.rewardOk('creatore') && DM.Trophies.rewardOk('galassia') && DM.Trophies.rewardOk('corallo') && DM.Trophies.rewardOk('cometa'));
  // il codice del profilo ora contiene il regalo: su un altro telefono il regalo c'è ancora
  prefs.ptitle = 'creatore'; prefs.pcolor = 'corallo'; prefs.pcap = 'cometa';
  const code = DM.Profiles.code();
  assert.ok(code.length > 150, 'codice più lungo');
  clear(); DM.Gifts.mine = [];
  DM.Profiles.fromCode(code);
  await DM.Gifts.refresh();
  assert.ok(DM.Gifts.has('creatore'));
  assert.equal(prefs.ptitle, 'creatore');
  // da ospite: il telefono dell'amico controlla la firma e mostra i premi
  const d = DM.readProfileCode(code);
  await DM.Gifts.prepare([d]);
  const L = DM.lookFromProfile(d);
  assert.deepEqual([L.ptitle, L.pcolor, L.pcap, L.comet], ['creatore', 'corallo', '', true], 'profilo di prima (Capitale "Stella cometa"): la cometa resta, la Capitale torna Stella');
  // la cometa ora è un effetto: va insieme a qualsiasi Capitale (passa con il codice)
  const d3 = DM.readProfileCode(DM.profileCode(Object.assign({}, d, { look: Object.assign({}, d.look, { pcap: 'castello', pcomet: true }) })));
  assert.equal(d3.look.pcomet, true);
  await DM.Gifts.prepare([d3]);
  const L3 = DM.lookFromProfile(d3);
  assert.deepEqual([L3.comet, L3.pcap], [true, ''], 'castello non vinto: Stella, ma la cometa c’è');
  // un codice con la firma "copiata" su un altro numero di profilo non vale
  const fake = Object.assign({}, d, { id: d.id + 7 });
  const d2 = DM.readProfileCode(DM.profileCode(fake));
  await DM.Gifts.prepare([d2]);
  assert.equal(DM.lookFromProfile(d2).ptitle, '');
  assert.match(DM.damaColor(1000), /^#[0-9a-f]{6}$/);
  DM.giftTestKey(null); clear(); DM.Gifts.mine = [];
});
