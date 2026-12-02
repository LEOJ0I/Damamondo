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
  const TROPHY_IDS = 'primi minatore curioso conquistatore magnate gelo muraglia sopravvissuto nostalgico imperatore pacifista fanteria fortunato kit3 kit4 kit1 kit2 kit0 lampo leggenda spaziale'.split(' ');
  const STYLES = ['', 'vichingo', 'maghi', 'miniera', 'mercanti', 'tribu'];   // stili delle truppe (si allunga in fondo: maghi, miniera, mercanti, tribù…)
  const COLORS = ['', 'bronzo', 'argento', 'ghiaccio', 'lava', 'aurora'], TITLES = ['', 'minatore', 'esploratore', 'costruttore'], CAPS = ['', 'oro', 'castello', 'cristallo', 'torre'];
  const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // 32 segni, senza 0/O e 1/I (non si confondono scrivendo)
  const KEYX = [83, 17, 201, 66, 140, 9, 250, 37];   // rimescola i byte: il codice non si legge a occhio
  const DAY0 = Date.UTC(2026, 0, 1), DAY = 864e5;
  const bits = (list, have) => list.reduce((v, id, i) => have.includes(id) ? v + 2 ** i : v, 0);
  const unbits = (list, v) => list.filter((id, i) => Math.floor(v / 2 ** i) % 2 === 1);
  const num = (b, v, n) => { for (let i = n - 1; i >= 0; i--) b.push(Math.floor(v / 256 ** i) % 256); };
  const take = (b, at, n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + b[at + i]; return v; };
  const check = b => b.reduce((s, x, i) => (s * 31 + x + i) % 65521, 7);

  // p = { id (numero), name, created (ms), secrets: [...], trophies: [...], st: {gelo, vulc, kit0…kit4}, look: {pcolor, ptitle, pcap, gold} }
  DM.profileCode = function (p) {
    const b = [2];   // versione 2: con lo stile delle truppe
    num(b, p.id % 16777216, 3);
    num(b, Math.max(0, Math.min(65535, Math.floor(((p.created || Date.now()) - DAY0) / DAY))), 2);
    num(b, bits(SECRET_IDS, p.secrets || []), 2);
    num(b, bits(TROPHY_IDS, p.trophies || []), 3);
    const st = p.st || {}, c = k => Math.max(0, Math.min(255, st[k] || 0));
    b.push(c('gelo'), c('vulc'), c('kit0'), c('kit1'), c('kit2'), c('kit3'), c('kit4'));
    const L = p.look || {}, cap = L.pcap ? CAPS.indexOf(L.pcap) : L.gold ? 1 : 0;
    b.push(Math.max(0, COLORS.indexOf(L.pcolor || '')) * 16 + Math.max(0, TITLES.indexOf(L.ptitle || '')) * 4 + Math.floor(Math.max(0, cap) / 4), Math.max(0, cap) % 4);
    b.push(Math.max(0, STYLES.indexOf(L.pstyle || '')) + (L.pbanner === false ? 0 : 64) + (L.pmarch === false ? 0 : 128));   // stile + Stendardo e Marcia
    const name = Array.from(new TextEncoder().encode(String(p.name || '').slice(0, 16)));
    b.push(name.length, ...name);
    num(b, check(b), 2);
    // rimescola e scrive 5 bit alla volta
    const x = b.map((v, i) => v ^ KEYX[i % KEYX.length] ^ (i * 7 % 256));
    let out = '', acc = 0, n = 0;
    for (const v of x) { acc = acc * 256 + v; n += 8; while (n >= 5) { n -= 5; out += ABC[Math.floor(acc / 2 ** n) % 32]; acc %= 2 ** n; } }
    if (n) out += ABC[(acc * 2 ** (5 - n)) % 32];
    return out.match(/.{1,4}/g).join('-');
  };
  // restituisce il profilo, oppure null se il codice è sbagliato
  DM.readProfileCode = function (code) {
    const s = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (s.length < 30 || [...s].some(ch => !ABC.includes(ch))) return null;
    const x = [];
    let acc = 0, n = 0;
    for (const ch of s) { acc = acc * 32 + ABC.indexOf(ch); n += 5; if (n >= 8) { n -= 8; x.push(Math.floor(acc / 2 ** n) % 256); acc %= 2 ** n; } }
    const b = x.map((v, i) => v ^ KEYX[i % KEYX.length] ^ (i * 7 % 256));
    // versione 1 (prima degli stili) o 2 (con un byte per lo stile delle truppe)
    const v = b[0], o = v === 2 ? 1 : 0;
    if ((v !== 1 && v !== 2) || b.length < 23 + o) return null;
    const nl = b[20 + o];
    if (b.length < 23 + o + nl) return null;
    const body = b.slice(0, 21 + o + nl);
    if (take(b, 21 + o + nl, 2) !== check(body)) return null;
    let name;
    try { name = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(b.slice(21 + o, 21 + o + nl))); } catch (e) { return null; }
    const cap = (b[18] % 4) * 4 + b[19];
    const look = { pcolor: COLORS[Math.floor(b[18] / 16)] || '', ptitle: TITLES[Math.floor(b[18] / 4) % 4] || '', pcap: CAPS[cap] === 'oro' ? '' : CAPS[cap] || '', gold: CAPS[cap] === 'oro', pstyle: o ? STYLES[b[20] % 64] || '' : '', pbanner: o ? b[20] >= 64 && b[20] % 128 >= 64 : true, pmarch: o ? b[20] >= 128 : true };
    const st = {};
    ['gelo', 'vulc', 'kit0', 'kit1', 'kit2', 'kit3', 'kit4'].forEach((k, i) => { if (b[11 + i]) st[k] = b[11 + i]; });
    return { id: take(b, 1, 3), name, created: DAY0 + take(b, 4, 2) * DAY, secrets: unbits(SECRET_IDS, take(b, 6, 2)), trophies: unbits(TROPHY_IDS, take(b, 8, 3)), st, look };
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
  const LOOK = ['pcolor', 'ptitle', 'pcap', 'gold', 'pstyle', 'pbanner', 'pmarch'];
  // i progressi del profilo attivo, presi dalle memorie solite
  const live = () => {
    const P = DM.Prefs, t = jget(TKEY, {});
    return { secrets: jget(SKEY, []), trophies: { got: t.got || {}, st: t.st || {} }, look: P ? Object.fromEntries(LOOK.map(k => [k, P.get(k)])) : {} };
  };
  const putLive = d => {
    ls.set(SKEY, JSON.stringify(d.secrets || []));
    ls.set(TKEY, JSON.stringify(d.trophies || { got: {}, st: {} }));
    if (DM.Prefs) DM.Prefs.set(Object.assign({ pcolor: '', ptitle: '', pcap: '', gold: false, pstyle: '', pbanner: true, pmarch: true }, d.look || {}));
  };
  const newId = () => 1 + Math.floor(Math.random() * 16777214);

  DM.Profiles = {
    // il profilo attivo (con i progressi veri), o null se non hai ancora un profilo
    me() { const a = readAll(), p = a.list.find(z => z.id === a.active); return p ? Object.assign({}, p, live()) : null; },
    others() { const a = readAll(); return a.list.filter(z => z.id !== a.active); },
    all() { const a = readAll(); return a.list.map(z => z.id === a.active ? Object.assign({}, z, live()) : z); },
    // dati del profilo per il codice
    flat(p) { return { id: p.id, name: p.name, created: p.created, secrets: p.secrets, trophies: Object.keys((p.trophies || {}).got || {}), st: (p.trophies || {}).st || {}, look: p.look }; },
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
      const rec = { id: d.id, name: clean(d.name), created: d.created, secrets: d.secrets, trophies: { got, st: d.st }, look: d.look };
      const i = a.list.findIndex(z => z.id === d.id);
      if (i >= 0) a.list[i] = rec; else a.list.push(rec);
      a.active = d.id; this.save(a); putLive(rec);
      return rec;
    }
  };
  const clean = n => String(n || '').replace(/[<>&"]/g, '').trim().slice(0, 16) || 'Giocatore';
})(globalThis.DM = globalThis.DM || {});
