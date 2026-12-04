// Damamondo – profili e "codice del profilo" (tutto nel telefono, senza server).
// Il profilo attivo tiene i suoi progressi nelle solite memorie (mappe segrete, trofei, scelte di Personalizza);
// gli altri profili del telefono restano salvati a parte e si scambiano quando si cambia profilo.
// Il codice contiene nome, data di creazione, mappe segrete, trofei, conteggi e scelte: serve per cambiare telefono
// o per giocare da ospite da un amico. DM.profileCode / DM.readProfileCode non usano il DOM (si provano in Node).
(function (DM) {
  'use strict';
  // ---------- il codice ----------
  // ATTENZIONE: gli elenchi qui sotto si possono solo ALLUNGARE in fondo (l'ordine decide i bit del codice)
  const SECRET_IDS = 'oggi pangea glaciale cretaceo saharaverde anello italia napoli mediterraneo atlantico nordatlantico himalaya alpi luna originale'.split(' ');
  const TROPHY_IDS = 'primi minatore curioso conquistatore magnate gelo muraglia sopravvissuto nostalgico imperatore pacifista fanteria fortunato kit3 kit4 kit1 kit2 kit0 lampo leggenda spaziale allievo umano furbetto reisola duello'.split(' ');
  const STYLES = ['', 'vichingo', 'maghi', 'miniera', 'mercanti', 'tribu'];   // stili delle truppe (si allunga in fondo: maghi, miniera, mercanti, tribù…)
  const MAPS = ['', 'matita', 'pergamena'];   // mappe del Classico (si allunga in fondo)
  const COLORS = ['', 'bronzo', 'argento', 'ghiaccio', 'lava', 'aurora', 'galassia', 'corallo'], TITLES = ['', 'minatore', 'esploratore', 'costruttore', 'creatore', 'allievo', 'furbetto', 'ultimo', 'duellante'], CAPS = ['', 'oro', 'castello', 'cristallo', 'torre', 'cometa', 'faro', 'bunker'];
  const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // 32 segni, senza 0/O e 1/I (non si confondono scrivendo)
  const KEYX = [83, 17, 201, 66, 140, 9, 250, 37];   // rimescola i byte: il codice non si legge a occhio
  const DAY0 = Date.UTC(2026, 0, 1), DAY = 864e5;
  const bits = (list, have) => list.reduce((v, id, i) => have.includes(id) ? v + 2 ** i : v, 0);
  const unbits = (list, v) => list.filter((id, i) => Math.floor(v / 2 ** i) % 2 === 1);
  const num = (b, v, n) => { for (let i = n - 1; i >= 0; i--) b.push(Math.floor(v / 256 ** i) % 256); };
  const take = (b, at, n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + b[at + i]; return v; };
  const check = b => b.reduce((s, x, i) => (s * 31 + x + i) % 65521, 7);
  // da byte a lettere (rimescolate, 5 bit alla volta) e ritorno
  const enc = b => {
    const x = b.map((v, i) => v ^ KEYX[i % KEYX.length] ^ (i * 7 % 256));
    let out = '', acc = 0, n = 0;
    for (const v of x) { acc = acc * 256 + v; n += 8; while (n >= 5) { n -= 5; out += ABC[Math.floor(acc / 2 ** n) % 32]; acc %= 2 ** n; } }
    if (n) out += ABC[(acc * 2 ** (5 - n)) % 32];
    return out.match(/.{1,4}/g).join('-');
  };
  const dec = code => {
    const s = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if ([...s].some(ch => !ABC.includes(ch))) return null;
    const x = [];
    let acc = 0, n = 0;
    for (const ch of s) { acc = acc * 32 + ABC.indexOf(ch); n += 5; if (n >= 8) { n -= 8; x.push(Math.floor(acc / 2 ** n) % 256); acc %= 2 ** n; } }
    return { len: s.length, b: x.map((v, i) => v ^ KEYX[i % KEYX.length] ^ (i * 7 % 256)) };
  };

  // ---------- regali firmati (premi esclusivi) ----------
  // Un regalo è legato a UN profilo: firma digitale (ECDSA P-256) del testo "damamondo-regalo:<tipo>:<numero del profilo>".
  // Qui c'è solo la chiave PUBBLICA (serve a controllare la firma); la chiave privata, che serve a firmare, non è nel gioco.
  const GIFT_TYPES = ['creatore'];   // si può solo ALLUNGARE in fondo
  const GIFT_PUB = 'BDAMF+a9k21zC8yW40J43o84bRP02idFBuas8B11rPkdpqojUpc9/9mMN/wOgp8Iig2chg5hUo94eMCiWVYYXv0=';
  const hex = a => Array.from(a, v => v.toString(16).padStart(2, '0')).join('');
  const unhex = h => (String(h).match(/../g) || []).map(x => parseInt(x, 16));
  const giftCache = new Map();
  let pubKey = null;
  DM.GIFT_TYPES = GIFT_TYPES;
  // solo per le prove automatiche: un'altra chiave pubblica (così nei file non c'è mai una firma vera)
  let giftPub = GIFT_PUB;
  DM.giftTestKey = raw => { giftPub = raw || GIFT_PUB; pubKey = null; giftCache.clear(); };
  // la firma è vera per questo tipo e questo profilo? (Promise<boolean>)
  DM.verifyGift = async function (type, id, sigHex) {
    const key = type + ':' + id + ':' + sigHex;
    if (giftCache.has(key)) return giftCache.get(key);
    let ok = false;
    try {
      const S = globalThis.crypto && globalThis.crypto.subtle;
      if (S && GIFT_TYPES.includes(type)) {
        pubKey = pubKey || await S.importKey('raw', Uint8Array.from(atob(giftPub), ch => ch.charCodeAt(0)), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
        ok = await S.verify({ name: 'ECDSA', hash: 'SHA-256' }, pubKey, new Uint8Array(unhex(sigHex)), new TextEncoder().encode('damamondo-regalo:' + type + ':' + id));
      }
    } catch (e) { ok = false; }
    giftCache.set(key, ok);
    return ok;
  };
  // i regali già controllati di un profilo (subito, senza aspettare): solo quelli con la firma giusta
  DM.giftsOk = p => (p && p.gifts || []).filter(g => giftCache.get(g.t + ':' + p.id + ':' + g.s) === true).map(g => g.t);
  DM.checkGifts = p => Promise.all((p && p.gifts || []).map(g => DM.verifyGift(g.t, p.id, g.s)));
  // il codice regalo (da scrivere in "Riscatta un regalo"): tipo + firma
  DM.giftCode = (type, sigHex) => enc([7, GIFT_TYPES.indexOf(type)].concat(unhex(sigHex)));
  DM.readGiftCode = function (code) {
    const d = dec(code);
    if (!d || d.b.length < 66 || d.b[0] !== 7 || !GIFT_TYPES[d.b[1]]) return null;
    return { t: GIFT_TYPES[d.b[1]], s: hex(d.b.slice(2, 66)) };
  };

  // p = { id (numero), name, created (ms), secrets: [...], trophies: [...], st: {gelo, vulc, kit0…kit4}, look: {pcolor, ptitle, pcap, gold} }
  DM.profileCode = function (p) {
    const gifts = (p.gifts || []).filter(g => GIFT_TYPES.includes(g.t) && g.s && g.s.length === 128);
    const tb = bits(TROPHY_IDS, p.trophies || []), more = Math.floor(tb / 16777216);   // i trofei oltre il 24° (byte in più)
    const b = [more ? 4 : gifts.length ? 3 : 2];   // versione 2: con lo stile delle truppe; 3: anche con i regali firmati (codice più lungo); 4: anche più di 24 trofei
    num(b, p.id % 16777216, 3);
    num(b, Math.max(0, Math.min(65535, Math.floor(((p.created || Date.now()) - DAY0) / DAY))), 2);
    num(b, bits(SECRET_IDS, p.secrets || []), 2);
    num(b, tb % 16777216, 3);
    const st = p.st || {}, c = k => Math.max(0, Math.min(255, st[k] || 0));
    b.push(c('gelo'), c('vulc'), c('kit0'), c('kit1'), c('kit2'), c('kit3'), c('kit4'));
    const L = p.look || {}, cap = L.pcap ? CAPS.indexOf(L.pcap) : L.gold ? 1 : 0;
    const ti = Math.max(0, TITLES.indexOf(L.ptitle || ''));
    b.push(Math.max(0, COLORS.indexOf(L.pcolor || '')) * 16 + (ti % 4) * 4 + Math.floor(Math.max(0, cap) / 4), Math.max(0, cap) % 4 + Math.max(0, MAPS.indexOf(L.pmap || '')) * 4 + (L.pcomet ? 16 : 0));   // + la mappa del Classico + la cometa
    // stile (4 bit) + titolo oltre il 3° (2 bit) + Stendardo e Marcia
    b.push(Math.max(0, STYLES.indexOf(L.pstyle || '')) + Math.floor(ti / 4) * 16 + (L.pbanner === false ? 0 : 64) + (L.pmarch === false ? 0 : 128));
    const name = Array.from(new TextEncoder().encode(String(p.name || '').slice(0, 16)));
    b.push(name.length, ...name);
    if (gifts.length || more) { b.push(gifts.length); gifts.forEach(g => { b.push(GIFT_TYPES.indexOf(g.t)); b.push(...unhex(g.s)); }); }
    if (more) b.push(more);
    num(b, check(b), 2);
    return enc(b);
  };
  // restituisce il profilo, oppure null se il codice è sbagliato
  DM.readProfileCode = function (code) {
    const D = dec(code);
    if (!D || D.len < 30) return null;
    const b = D.b;
    // versione 1 (prima degli stili), 2 (con un byte per lo stile delle truppe), 3 (in più i regali firmati, dopo il nome)
    const v = b[0], o = v >= 2 ? 1 : 0;
    if (![1, 2, 3, 4].includes(v) || b.length < 23 + o) return null;
    const nl = b[20 + o];
    if (b.length < 23 + o + nl) return null;
    let end = 21 + o + nl;
    const gifts = [];
    let more = 0;
    if (v >= 3) {
      const ng = b[end]; end++;
      for (let i = 0; i < ng; i++) { if (b.length < end + 65 + 2) return null; gifts.push({ t: GIFT_TYPES[b[end]] || '?', s: hex(b.slice(end + 1, end + 65)) }); end += 65; }
    }
    if (v === 4) { if (b.length < end + 3) return null; more = b[end]; end++; }   // i trofei oltre il 24°
    const body = b.slice(0, end);
    if (take(b, end, 2) !== check(body)) return null;
    let name;
    try { name = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(b.slice(21 + o, 21 + o + nl))); } catch (e) { return null; }
    const cap = (b[18] % 4) * 4 + b[19] % 4;
    const look = { pcolor: COLORS[Math.floor(b[18] / 16)] || '', ptitle: TITLES[Math.floor(b[18] / 4) % 4 + (o ? Math.floor(b[20] / 16) % 4 * 4 : 0)] || '', pcap: CAPS[cap] === 'oro' ? '' : CAPS[cap] || '', gold: CAPS[cap] === 'oro', pstyle: o ? STYLES[b[20] % 16] || '' : '', pbanner: o ? b[20] >= 64 && b[20] % 128 >= 64 : true, pmarch: o ? b[20] >= 128 : true, pmap: MAPS[Math.floor(b[19] / 4) % 4] || '', pcomet: Math.floor(b[19] / 16) % 2 === 1 };
    const st = {};
    ['gelo', 'vulc', 'kit0', 'kit1', 'kit2', 'kit3', 'kit4'].forEach((k, i) => { if (b[11 + i]) st[k] = b[11 + i]; });
    return { id: take(b, 1, 3), name, created: DAY0 + take(b, 4, 2) * DAY, secrets: unbits(SECRET_IDS, take(b, 6, 2)), trophies: unbits(TROPHY_IDS, take(b, 8, 3) + more * 16777216), st, look, gifts: gifts.filter(g => g.t !== '?') };
  };
  DM.profileBadge = p => DM.isPioneer && DM.isPioneer(p) ? ' <span class="pioneer" title="Pioniere 2026">🚀</span>' : '';
  DM.profileMedal = p => { const n = (p.secrets || []).filter(id => id !== 'originale').length; return DM.Secrets ? DM.Secrets.medal(n) : ''; };

  // ---------- i profili del telefono ----------
  const KEY = 'damamondo-profili', SKEY = 'damamondo-segreti', TKEY = 'damamondo-trofei';
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };
  const jget = (k, d) => { try { return JSON.parse(ls.get(k)) || d; } catch (e) { return d; } };
  // { active: id, list: [{ id, name, created, secrets, trophies: {got, st}, look }] } — il profilo attivo ha i dati veri nelle memorie solite
  const readAll = () => { const o = jget(KEY, {}); return { active: o.active || 0, list: Array.isArray(o.list) ? o.list : [] }; };
  const LOOK = ['pcolor', 'ptitle', 'pcap', 'gold', 'pstyle', 'pnames', 'pbanner', 'pmarch', 'pmap', 'pcomet'];
  // i progressi del profilo attivo, presi dalle memorie solite
  const live = () => {
    const P = DM.Prefs, t = jget(TKEY, {});
    return { secrets: jget(SKEY, []), trophies: { got: t.got || {}, st: t.st || {} }, look: P ? Object.fromEntries(LOOK.map(k => [k, P.get(k)])) : {} };
  };
  const putLive = d => {
    ls.set(SKEY, JSON.stringify(d.secrets || []));
    ls.set(TKEY, JSON.stringify(d.trophies || { got: {}, st: {} }));
    if (DM.Prefs) DM.Prefs.set(Object.assign({ pcolor: '', ptitle: '', pcap: '', gold: false, pstyle: '', pnames: false, pbanner: true, pmarch: true, pmap: '', pcomet: false }, d.look || {}));
  };
  const newId = () => 1 + Math.floor(Math.random() * 16777214);

  DM.Profiles = {
    // il profilo attivo (con i progressi veri), o null se non hai ancora un profilo
    me() { const a = readAll(), p = a.list.find(z => z.id === a.active); return p ? Object.assign({}, p, live()) : null; },
    others() { const a = readAll(); return a.list.filter(z => z.id !== a.active); },
    all() { const a = readAll(); return a.list.map(z => z.id === a.active ? Object.assign({}, z, live()) : z); },
    // dati del profilo per il codice
    flat(p) { return { id: p.id, name: p.name, created: p.created, secrets: p.secrets, trophies: Object.keys((p.trophies || {}).got || {}), st: (p.trophies || {}).st || {}, look: p.look, gifts: p.gifts || [] }; },
    // "Riscatta un regalo": il codice regalo vale solo se è firmato per QUESTO profilo (Promise: {ok, t} oppure {err})
    async redeem(code) {
      const g = DM.readGiftCode(code), me = this.me();
      if (!me) return { err: 'Prima crea il tuo profilo.' };
      if (!g) return { err: 'Questo codice regalo non va: controlla di averlo copiato tutto.' };
      if (!(await DM.verifyGift(g.t, me.id, g.s))) return { err: 'Questo regalo non è per il tuo profilo.' };
      const a = readAll(), p = a.list.find(z => z.id === a.active);
      p.gifts = (p.gifts || []).filter(z => z.t !== g.t).concat([g]); this.save(a);
      await DM.Gifts.refresh();
      return { ok: true, t: g.t };
    },
    code(p) { return DM.profileCode(this.flat(p || this.me())); },
    save(a) { return ls.set(KEY, JSON.stringify(a)); },
    // crea il primo profilo: tiene i progressi già fatti in questo telefono
    create(name) {
      const a = readAll(), id = newId();
      a.list.push({ id, name: clean(name), created: Date.now() });
      a.active = id; this.save(a);
      return id;
    },
    // nuovo profilo vuoto (per un'altra persona dello stesso telefono): diventa quello attivo
    createEmpty(name) {
      this.store();
      const a = readAll(), id = newId();
      a.list.push({ id, name: clean(name), created: Date.now(), secrets: [], trophies: { got: {}, st: {} }, look: {} });
      a.active = id; this.save(a); putLive({});
      return id;
    },
    // salva i progressi del profilo attivo nella sua scheda
    store() { const a = readAll(), p = a.list.find(z => z.id === a.active); if (p) { Object.assign(p, live()); this.save(a); } },
    use(id) {
      const a = readAll(), p = a.list.find(z => z.id === id);
      if (!p || id === a.active) return false;
      this.store();
      const b = readAll(); b.active = id; this.save(b); putLive(p);
      return true;
    },
    rename(name) { const a = readAll(), p = a.list.find(z => z.id === a.active); if (p) { p.name = clean(name); this.save(a); } },
    remove(id) { const a = readAll(); if (id === a.active) return false; a.list = a.list.filter(z => z.id !== id); this.save(a); return true; },
    // "Ho già un profilo": il codice diventa il profilo attivo (se c'era già nel telefono si aggiorna)
    fromCode(code) {
      const d = DM.readProfileCode(code);
      if (!d) return null;
      this.store();
      const a = readAll();
      const got = {}; d.trophies.forEach(t => { got[t] = d.created; });
      const rec = { id: d.id, name: clean(d.name), created: d.created, secrets: d.secrets, trophies: { got, st: d.st }, look: d.look, gifts: d.gifts || [] };
      const i = a.list.findIndex(z => z.id === d.id);
      if (i >= 0) a.list[i] = rec; else a.list.push(rec);
      a.active = d.id; this.save(a); putLive(rec);
      DM.Gifts.refresh();
      return rec;
    }
  };
  // i regali del profilo attivo, controllati (la firma si controlla una volta, poi si ricorda)
  const giftSubs = [];
  DM.Gifts = {
    mine: [],
    has: t => DM.Gifts.mine.includes(t),
    on: f => { giftSubs.push(f); },
    async refresh() {
      const me = DM.Profiles.me();
      await DM.checkGifts(me);
      const was = DM.Gifts.mine.join();
      DM.Gifts.mine = DM.giftsOk(me);
      if (was !== DM.Gifts.mine.join()) giftSubs.forEach(f => { try { f(); } catch (e) { /* niente */ } });
    },
    // prima di una partita: controlla i regali degli altri profili e dei codici degli amici
    prepare: list => Promise.all(list.filter(Boolean).map(p => DM.checkGifts(p)))
  };
  if (typeof localStorage !== 'undefined') DM.Gifts.refresh();
  const clean = n => String(n || '').replace(/[<>&"]/g, '').trim().slice(0, 16) || 'Giocatore';
})(globalThis.DM = globalThis.DM || {});
