// Damamondo – multiplayer online con il codice stanza: la sala d'attesa (con i suggerimenti e i messaggi veloci) e la partita.
// Chi crea la stanza fa da "capo" (host): tiene l'elenco dei posti e lo manda a tutti. Gli altri entrano con il codice.
// Il collegamento è diretto tra i telefoni (WebRTC, con la libreria PeerJS: lib/peerjs.min.js, caricata solo quando serve);
// il server pubblico di PeerJS serve solo a "presentare" i telefoni. Niente account, niente dati salvati altrove.
// Piano B: se la strada diretta non si apre (modem, estensioni, VPN…), le mosse passano criptate da un server pubblico
// di messaggi (MQTT su WebSocket). Per le prove: 'damamondo-net' = 'mqtt' (solo server) e 'damamondo-mqtt' = [indirizzi].
// Per le prove (e per due schede dello stesso telefono) c'è anche un collegamento finto con BroadcastChannel:
// si accende con localStorage 'damamondo-net' = 'bc'.
(function (DM) {
  'use strict';
  // la Macchina del tempo: uno scenario o (🧪, solo col Laboratorio) una battaglia storica (js/historic.js)
  const scenById = id => DM.scenarioById(id) || (DM.HIST && DM.HIST[id]) || null;
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // senza lettere che si confondono (O/0, I/1)
  const PREFIX = 'damamondo-stanza-';
  const newCode = () => Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
  DM.cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  DM.esc = esc;
  // messaggi veloci: solo frasi ed emoji già pronte (niente testo libero)
  const QUICK = DM.QUICK_CHAT = ['Ciao! 👋', 'Pronto! 👍', 'Dai, inizia! ▶️', 'Aspetta un attimo ⏳', 'Buona fortuna! 🍀', 'Ok!', 'Bella mossa! 👏', 'Ops! 😅', '😀', '😂', '😎', '🤖', '🔥', '🏆'];
  const labOn = () => !!(DM.Prefs && DM.Prefs.get('lab'));   // 🧪 il Laboratorio (Impostazioni) acceso
  const cleanSeed = v => String(v == null ? '' : v).replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15);
  const OPTS = { isl: [0, 2], hum: [0, 4], temp: [0, 4], comp: [0, 4], evt: [0, 1], tmr: [0, 3], dip: [0, 1], sto: [0, 1], g7: [0, 1] };   // opzioni della mappa (min, max)
  const OPT_NAMES = { isl: ['Isole', ['Poche', 'Medie', 'Tante']], hum: ['Umidità', ['Bassa', 'Medio bassa', 'Media', 'Medio alta', 'Alta']], temp: ['Temperatura', ['Calda', 'Medio calda', 'Media', 'Medio fredda', 'Fredda']],
    comp: ['Varietà dei biomi', ['Semplicissima', 'Semplice', 'Media', 'Estrema', 'Estremissima']], evt: ['Eventi', ['No', 'Sì']],
    tmr: ['⏱️ Tempo per turno', ['Nessuno', '1 minuto', '2 minuti', '5 minuti']], dip: ['🧪 Guerra e pace', ['No', 'Sì']], sto: ['🧪 📜 Scrivi la storia', ['No', 'Sì']], g7: ['🧪 Mappa', ['Quella di prima', 'Nuova']] };
  const TIMER_MIN = DM.NET_TIMER_MIN = [0, 1, 2, 5];   // il tempo per turno (minuti); nello schieramento di Battaglia e Assedio il doppio
  const TIMER_WARN = 30000;         // negli ultimi 30 secondi il tempo diventa rosso (e suona una volta)
  DM.NET_OPTS = OPT_NAMES;
  // i messaggi delle mosse arrivano da un altro telefono: si tengono solo pochi tag semplici
  const safeMsg = m => esc(String(m || '').slice(0, 2000)).replace(/&lt;(\/?)(b|i|br|small)( class=&quot;(fact|warn)&quot;)?&gt;/g, (z, sl, t, c, k) => '<' + sl + t + (c ? ' class="' + k + '"' : '') + '>');
  // l'aspetto (premi di Personalizza) che arriva da un altro telefono: solo premi che esistono
  function safeLook(L) {
    if (!L || typeof L !== 'object') return null;
    const R = DM.REWARDS || {}, ok = (k, kind) => typeof k === 'string' && R[k] && R[k].kind === kind ? k : '';
    const st = typeof L.pstyle === 'string' && Object.keys(R).some(z => R[z].kind === 'style' && R[z].style === L.pstyle) ? L.pstyle : '';
    return { comet: !!L.comet, banner: !!L.banner, march: !!L.march, pcolor: ok(L.pcolor, 'color'), ptitle: ok(L.ptitle, 'title'), pcap: ok(L.pcap, 'cap'), pstyle: st, names: !!st && !!L.names, gold: !!L.gold,
      pioneer: !!L.pioneer, medal: ['', '🥉', '🥈', '🥇'].includes(L.medal) ? L.medal : '', name: cleanName(L.name) };
  }
  const newTok = () => Array.from({ length: 16 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
  // per rientrare: l'ospite tiene il suo "biglietto" (codice stanza + segreto del posto); il capo tiene i biglietti dei posti
  const RKEY = 'damamondo-rientro', SKEY = 'damamondo-stanze';
  const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* niente */ } } };
  DM.netTicket = () => { const t = ls.get(RKEY); return t && t.code && t.tok && Date.now() - (t.when || 0) < 7 * 864e5 ? t : null; };
  const cleanName = n => String(n || '').replace(/[<>&"]/g, '').trim().slice(0, 16) || 'Amico';

  // ---------- i due modi di collegarsi: PeerJS (vero) e BroadcastChannel (prove) ----------
  // Interfaccia comune: host(id, onConn) → Promise; join(id) → Promise<conn>; conn = { peer, send(o), onData(f), onClose(f), close() }
  function wrapPeerConn(c) {
    const data = [], close = [];
    c.on('data', d => data.forEach(f => f(d)));
    c.on('close', () => close.forEach(f => f()));
    c.on('error', () => close.forEach(f => f()));
    return { peer: c.peer, via: 'diretto', send: o => { try { c.send(o); } catch (e) { /* niente */ } }, onData: f => data.push(f), onClose: f => close.push(f), close: () => { try { c.close(); } catch (e) { /* niente */ } } };
  }
  let libP = null;
  function loadLib() {
    if (window.Peer) return Promise.resolve();
    if (libP) return libP;
    libP = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => { libP = null; ko(new Error('nolib')); }; document.head.appendChild(s); });
    return libP;
  }
  // Come si trovano due dispositivi su reti diverse (telefono e computer, Wi-Fi e dati…): più server STUN
  // (dicono a ogni dispositivo il suo indirizzo visto da internet) e il TURN di PeerJS anche via TCP
  // (fa da ponte quando il collegamento diretto è bloccato, per esempio da reti che chiudono l'UDP).
  DM.NET_ICE = [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478', 'turn:eu-0.turn.peerjs.com:3478?transport=tcp', 'turn:us-0.turn.peerjs.com:3478?transport=tcp'], username: 'peerjs', credential: 'peerjsp' }
  ];
  const peerOpts = () => Object.assign({ debug: 0, config: { iceServers: DM.NET_ICE, sdpSemantics: 'unified-plan' } }, DM.NET_SERVER || {});
  const PeerNet = {
    peer: null,
    async host(id, onConn) {
      await loadLib();
      return new Promise((ok, ko) => {
        const P = new window.Peer(id, peerOpts());
        P.on('open', () => { this.peer = P; ok(); });
        P.on('error', e => { if (this.peer !== P) { try { P.destroy(); } catch (z) { /* niente */ } ko(new Error(e.type || 'rete')); } });
        P.on('connection', c => c.on('open', () => onConn(wrapPeerConn(c))));
      });
    },
    async join(id) {
      await loadLib();
      return new Promise((ok, ko) => {
        const P = new window.Peer(peerOpts());
        // "timeout": la stanza c'è (il server non ha detto "non esiste"), ma i due dispositivi non riescono a parlarsi
        let found = false;
        const t = setTimeout(() => ko(new Error(found ? 'nopath' : 'timeout')), 25000);
        P.on('error', e => { clearTimeout(t); ko(new Error(e.type || 'rete')); });
        P.on('open', () => {
          this.peer = P;
          const c = P.connect(id, { reliable: true });
          c.on('open', () => { clearTimeout(t); ok(wrapPeerConn(c)); });
          c.on('error', () => { clearTimeout(t); ko(new Error('nopath')); });
          // il collegamento diretto è fallito (anche col ponte TURN): inutile aspettare
          const watch = setInterval(() => {
            const pc = c.peerConnection;
            if (!pc) return;
            if (pc.remoteDescription) found = true;   // la stanza ha risposto
            if (pc.iceConnectionState === 'failed') { clearInterval(watch); clearTimeout(t); ko(new Error('nopath')); }
            if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed' || pc.iceConnectionState === 'closed') clearInterval(watch);
          }, 500);
          setTimeout(() => clearInterval(watch), 26000);
        });
      });
    },
    stop() { if (this.peer) { try { this.peer.destroy(); } catch (e) { /* niente */ } this.peer = null; } }
  };
  const BcNet = {
    ch: null, me: '', conns: {},
    open() {
      this.stop();
      this.ch = new BroadcastChannel('damamondo-net');
      this.ch.onmessage = e => this.recv(e.data);
    },
    recv(m) {
      if (!m || m.to !== this.me) return;
      const c = this.conns[m.from];
      if (m.k === 'hello' && this.onConn) { const n = this.mk(m.from); this.conns[m.from] = n; this.post(m.from, 'ok'); this.onConn(n); return; }
      if (m.k === 'ok' && this.pending) { const p = this.pending; this.pending = null; p.ok(this.conns[m.from] = this.mk(m.from)); return; }
      if (m.k === 'no' && this.pending) { const p = this.pending; this.pending = null; p.ko(new Error('peer-unavailable')); return; }
      if (!c) return;
      if (m.k === 'data') c._data.forEach(f => f(m.d));
      if (m.k === 'close') { delete this.conns[m.from]; c._close.forEach(f => f()); }
    },
    post(to, k, d) { if (this.ch) this.ch.postMessage({ to, from: this.me, k, d }); },
    mk(peer) {
      const c = { peer, _data: [], _close: [] };
      Object.assign(c, { send: o => this.post(peer, 'data', JSON.parse(JSON.stringify(o))), onData: f => c._data.push(f), onClose: f => c._close.push(f), close: () => { this.post(peer, 'close'); delete this.conns[peer]; } });
      return c;
    },
    async host(id, onConn) {
      this.open(); this.me = id; this.onConn = onConn;
    },
    join(id) {
      this.open(); this.me = 'ospite-' + Math.random().toString(36).slice(2, 9); this.onConn = null;
      return new Promise((ok, ko) => { this.pending = { ok, ko }; this.post(id, 'hello'); setTimeout(() => { if (this.pending) { this.pending = null; ko(new Error('peer-unavailable')); } }, 1500); });
    },
    stop() { Object.keys(this.conns).forEach(p => this.post(p, 'close')); this.conns = {}; if (this.ch) { this.ch.close(); this.ch = null; } this.me = ''; this.onConn = null; }
  };

  // ---------- piano B: il server dei messaggi (MQTT su WebSocket, come un normale sito) ----------
  // Quando i dispositivi non riescono a parlarsi direttamente (modem, estensioni, VPN…), le mosse passano da un server
  // pubblico di messaggi. Tutto è criptato (AES-GCM) con una chiave che nasce dal codice della stanza: il server vede
  // solo dati incomprensibili. Il capo ascolta su tutti i server che riesce a raggiungere; chi entra usa il primo che risponde.
  DM.NET_MQTT = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const TE = new TextEncoder(), TD = new TextDecoder();
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  async function mqKeys(id) {
    const S = crypto.subtle;
    const topic = 'damamondo/v1/' + hex(await S.digest('SHA-256', TE.encode('stanza:' + id))).slice(0, 32);
    const base = await S.importKey('raw', TE.encode(id), 'PBKDF2', false, ['deriveKey']);
    const key = await S.deriveKey({ name: 'PBKDF2', salt: TE.encode('damamondo-piano-b'), iterations: 100000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    return { topic, key };
  }
  // le partite pesano ~100 KB: si comprimono (se il browser sa farlo), poi si criptano. Primo byte: 1 = compresso
  async function squeeze(u8, how) {
    const cs = how === 'z' ? new CompressionStream('deflate-raw') : new DecompressionStream('deflate-raw');
    return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(cs)).arrayBuffer());
  }
  async function seal(K, obj) {
    let raw = TE.encode(JSON.stringify(obj)), flag = 0;
    if (typeof CompressionStream === 'function' && raw.length > 512) { try { raw = await squeeze(raw, 'z'); flag = 1; } catch (e) { /* niente */ } }
    const body = new Uint8Array(raw.length + 1); body[0] = flag; body.set(raw, 1);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, K.key, body));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
    return out;
  }
  async function unseal(K, u8) {
    try {
      const body = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.slice(0, 12) }, K.key, u8.slice(12)));
      let raw = body.slice(1);
      if (body[0] === 1) raw = await squeeze(raw, 'u');
      return JSON.parse(TD.decode(raw));
    } catch (e) { return null; }   // non è per noi (o è rovinato)
  }
  // un piccolo client MQTT 3.1.1: CONNECT (con il "testamento"), SUBSCRIBE, PUBLISH (QoS 1), PING
  function mqStr(s) { const b = typeof s === 'string' ? TE.encode(s) : s, o = new Uint8Array(b.length + 2); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; }
  function mqPacket(head, parts) {
    const len = parts.reduce((n, p) => n + p.length, 0), L = [];
    let x = len; do { let d = x % 128; x = Math.floor(x / 128); if (x > 0) d |= 128; L.push(d); } while (x > 0);
    const o = new Uint8Array(1 + L.length + len); o[0] = head; o.set(L, 1);
    let i = 1 + L.length; parts.forEach(p => { o.set(p, i); i += p.length; });
    return o;
  }
  function mqConnect(url, will) {
    return new Promise((ok, ko) => {
      let ws, pid = 1, buf = new Uint8Array(0), done = false, ping = 0;
      const M = { url, onMsg: null, onClose: null, closed: false, subs: [] };
      const fail = e => { if (!done) { done = true; clearTimeout(t); try { ws.close(); } catch (z) { /* niente */ } ko(e); } };
      const t = setTimeout(() => fail(new Error('timeout')), 7000);
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { fail(e); return; }
      ws.binaryType = 'arraybuffer';
      const send = p => { if (ws.readyState === 1) ws.send(p); };
      M.publish = (topic, payload) => { const id = pid = pid % 65535 + 1; send(mqPacket(0x32, [mqStr(topic), new Uint8Array([id >> 8, id & 255]), payload])); };
      M.subscribe = topic => { const id = pid = pid % 65535 + 1; send(mqPacket(0x82, [new Uint8Array([id >> 8, id & 255]), mqStr(topic), new Uint8Array([1])])); };
      M.close = () => { M.closed = true; clearInterval(ping); try { send(new Uint8Array([0xe0, 0])); ws.close(); } catch (e) { /* niente */ } };
      ws.onopen = () => {
        const cid = 'dm-' + Math.random().toString(36).slice(2, 12);
        const flags = 0x02 | (will ? 0x04 | 0x08 : 0);   // sessione pulita; testamento con QoS 1
        const parts = [mqStr('MQTT'), new Uint8Array([4, flags, 0, 30]), mqStr(cid)];
        if (will) parts.push(mqStr(will.topic), mqStr(will.payload));
        send(mqPacket(0x10, parts));
      };
      ws.onmessage = e => {
        const d = new Uint8Array(e.data), nb = new Uint8Array(buf.length + d.length); nb.set(buf); nb.set(d, buf.length); buf = nb;
        for (;;) {
          if (buf.length < 2) return;
          let mul = 1, len = 0, i = 1, b;
          do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
          if (buf.length < i + len) return;
          const h = buf[0], body = buf.slice(i, i + len); buf = buf.slice(i + len);
          const type = h >> 4;
          if (type === 2) {   // CONNACK
            if (body[1] !== 0) { fail(new Error('rifiutato')); return; }
            done = true; clearTimeout(t); ping = setInterval(() => send(new Uint8Array([0xc0, 0])), 20000); ok(M);
          } else if (type === 3) {   // PUBLISH
            const qos = (h >> 1) & 3, tl = (body[0] << 8) | body[1], topic = TD.decode(body.slice(2, 2 + tl));
            let j = 2 + tl;
            if (qos > 0) { send(new Uint8Array([0x40, 2, body[j], body[j + 1]])); j += 2; }
            if (M.onMsg) M.onMsg(topic, body.slice(j));
          }
        }
      };
      ws.onerror = () => fail(new Error('rete'));
      ws.onclose = () => { clearInterval(ping); fail(new Error('rete')); if (done && !M.closed) { M.closed = true; if (M.onClose) M.onClose(); } };
    });
  }
  // una fila: le cose (async) succedono nell'ordine in cui arrivano (cifrare e comprimere richiede tempi diversi)
  const queue = () => { let q = Promise.resolve(); return f => { q = q.then(f).catch(() => {}); return q; }; };
  const brokers = () => { let u = null; try { u = JSON.parse(localStorage.getItem('damamondo-mqtt') || 'null'); } catch (e) { /* niente */ } return Array.isArray(u) && u.length ? u : DM.NET_MQTT; };
  const MqttNet = {
    links: [], K: null, conns: {},
    // un collegamento "finto" sopra il server dei messaggi, con la stessa interfaccia di quello diretto
    mk(peer, out) {
      const c = { peer, via: 'server', _data: [], _close: [], open: true };
      Object.assign(c, {
        send: o => { if (c.open) out({ k: 'data', d: o }); },
        onData: f => c._data.push(f), onClose: f => c._close.push(f),
        close: () => { if (!c.open) return; c.open = false; out({ k: 'close' }); },
        _in(d) { c._data.forEach(f => { try { f(d); } catch (e) { /* niente */ } }); },
        _end() { if (!c.open) return; c.open = false; c._close.forEach(f => { try { f(); } catch (e) { /* niente */ } }); }
      });
      return c;
    },
    async host(id, onConn) {
      this.stop();
      const K = this.K = await mqKeys(id), T = K.topic, me = this.links;
      const will = { topic: T + '/x', payload: await seal(K, { k: 'close' }) };
      const res = await Promise.allSettled(brokers().map(u => mqConnect(u, will)));
      if (this.links !== me) throw new Error('rete');
      res.forEach(r => { if (r.status === 'fulfilled') me.push(r.value); });
      if (!me.length) throw new Error('rete');
      me.forEach(L => {
        const inQ = queue(), outQ = {};
        L.subscribe(T + '/h');
        L.onMsg = (topic, u8) => inQ(async () => {
          const m = await unseal(K, u8);
          if (!m || typeof m.f !== 'string' || !/^[a-z0-9]{6,16}$/.test(m.f)) return;
          const peer = 'mq-' + m.f, q = outQ[m.f] || (outQ[m.f] = queue());
          const out = o => q(async () => L.publish(T + '/g/' + m.f, await seal(K, o)));
          let c = this.conns[peer];
          if (m.k === 'hello') {
            if (c && c.L !== L) return;   // è già collegato da un altro server
            out({ k: 'ok' });
            if (!c) { c = this.conns[peer] = this.mk(peer, out); c.L = L; onConn(c); }
            return;
          }
          if (!c || c.L !== L) return;
          if (m.k === 'data') c._in(m.d);
          if (m.k === 'close') { delete this.conns[peer]; c._end(); }
        });
        L.onClose = () => Object.keys(this.conns).forEach(p => { const c = this.conns[p]; if (c.L !== L) return; delete this.conns[p]; c._end(); });
      });
    },
    async join(id) {
      this.stop();
      const K = this.K = await mqKeys(id), T = K.topic, gid = Math.random().toString(36).slice(2, 12), me = this.links;
      const will = { topic: T + '/h', payload: await seal(K, { f: gid, k: 'close' }) };
      // il primo server che risponde; poi gli altri, uno alla volta, se lì il capo non c'è
      const tries = brokers().map(u => mqConnect(u, will).then(L => { if (this.links !== me) { L.close(); throw new Error('rete'); } me.push(L); return L; }));
      let reached = false;
      for (const pr of tries) {
        let L; try { L = await pr; } catch (e) { continue; }
        reached = true;
        const c = await new Promise(ok => {
          const outQ = queue(), inQ = queue();
          const out = o => outQ(async () => L.publish(T + '/h', await seal(K, Object.assign({ f: gid }, o))));
          let conn = null;
          // prima ci si iscrive, poi si saluta (ogni secondo e mezzo, finché il capo risponde)
          const hi = setInterval(() => out({ k: 'hello' }), 1500);
          const t = setTimeout(() => { clearInterval(hi); ok(null); }, 7000);
          L.onMsg = (topic, u8) => inQ(async () => {
            const m = await unseal(K, u8);
            if (!m) return;
            if (m.k === 'ok' && !conn) { clearTimeout(t); clearInterval(hi); conn = this.conns.host = this.mk('host', out); ok(conn); return; }
            if (!conn) return;
            if (m.k === 'data') conn._in(m.d);
            if (m.k === 'close') conn._end();
          });
          L.onClose = () => { clearInterval(hi); if (conn) conn._end(); };
          L.subscribe(T + '/g/' + gid); L.subscribe(T + '/x');
          setTimeout(() => out({ k: 'hello' }), 300);
        });
        if (c) { me.filter(z => z !== L).forEach(z => z.close()); this.links = [L]; return c; }
        L.onMsg = null; L.onClose = null;
      }
      this.stop();
      throw new Error(reached ? 'peer-unavailable' : 'rete');
    },
    stop() {
      Object.keys(this.conns).forEach(p => { try { this.conns[p].close(); } catch (e) { /* niente */ } });
      this.conns = {};
      const L = this.links; this.links = [];
      setTimeout(() => L.forEach(z => z.close()), 300);   // il tempo di far partire il "ciao"
    }
  };
  // il modo normale: prima il collegamento diretto; se dopo qualche secondo non c'è, anche il server dei messaggi.
  // Vince il primo che si collega; l'altro si chiude.
  const AutoNet = {
    async host(id, onConn) {
      const within = (p, ms) => Promise.race([p, new Promise((z, ko) => setTimeout(() => ko(new Error('rete')), ms))]);
      const [p, m] = await Promise.allSettled([within(PeerNet.host(id, onConn), 15000), within(MqttNet.host(id, onConn), 12000)]);
      if (p.status === 'rejected' && p.reason && p.reason.message === 'unavailable-id') { MqttNet.stop(); throw p.reason; }
      if (p.status === 'rejected' && m.status === 'rejected') throw p.reason;
    },
    join(id) {
      return new Promise((ok, ko) => {
        let won = null, errP = null, errM = null, mStarted = false;
        const win = c => { if (won) { if (c !== won) c.close(); return; } won = c; if (c.via === 'server') PeerNet.stop(); else MqttNet.stop(); ok(c); };
        const lose = () => {
          if (won || !errP || (mStarted && !errM)) return;
          if (!mStarted) { startM(); return; }
          // nessuna delle due strade: l'errore più utile
          ko(errM.message === 'peer-unavailable' && /^(nolib|rete|peer-unavailable|network|server-error|socket-error)$/.test(errP.message) ? errM : errP);
        };
        const startM = () => { if (mStarted || won) return; mStarted = true; MqttNet.join(id).then(win, e => { errM = e; lose(); }); };
        PeerNet.join(id).then(c => { c.via = 'diretto'; win(c); }, e => { errP = e; lose(); });
        setTimeout(startM, 5000);
      });
    },
    stop() { PeerNet.stop(); MqttNet.stop(); }
  };
  const net = () => { let k = ''; try { k = localStorage.getItem('damamondo-net') || ''; } catch (e) { /* niente */ } return k === 'bc' ? BcNet : k === 'mqtt' ? MqttNet : k === 'diretto' ? PeerNet : AutoNet; };

  // ---------- "Prova la rete": quali strade funzionano da questo dispositivo ----------
  // sig: il server che presenta i dispositivi; casa: l'indirizzo nella rete di casa; internet: l'indirizzo visto da fuori (STUN);
  // ponte: il server che fa da ponte quando il collegamento diretto non va (TURN)
  DM.netCheck = async function () {
    const res = { sig: false, casa: false, internet: false, ponte: false, msg: false };
    const sig = (async () => {
      await loadLib();
      await new Promise(ok => {
        let P;
        const end = v => { res.sig = v; try { P.destroy(); } catch (e) { /* niente */ } ok(); };
        const t = setTimeout(() => end(false), 10000);
        P = new window.Peer(peerOpts());
        P.on('open', () => { clearTimeout(t); end(true); });
        P.on('error', () => { clearTimeout(t); end(false); });
      });
    })().catch(() => { res.sig = false; });
    const ice = new Promise(ok => {
      let pc;
      try { pc = new RTCPeerConnection({ iceServers: DM.NET_ICE }); } catch (e) { ok(); return; }
      const end = () => { clearTimeout(t); try { pc.close(); } catch (e) { /* niente */ } ok(); };
      const t = setTimeout(end, 12000);
      pc.onicecandidate = e => {
        if (!e.candidate) { end(); return; }
        const c = e.candidate.candidate || '', typ = (c.match(/ typ (\w+)/) || [])[1];
        if (typ === 'host') res.casa = true;
        if (typ === 'srflx' || typ === 'prflx') res.internet = true;
        if (typ === 'relay') res.ponte = true;
      };
      pc.createDataChannel('prova');
      pc.createOffer().then(o => pc.setLocalDescription(o)).catch(end);
    });
    // il piano B: almeno un server dei messaggi risponde?
    const msg = Promise.all(brokers().map(u => mqConnect(u).then(L => { res.msg = true; L.close(); }, () => {})));
    await Promise.all([sig, ice, msg]);
    return res;
  };

  // ---------- la stanza ----------
  // room = { code, mode, np, seats: [{ kind: 'host'|'peer'|'bot'|'open', name, title, color, lvl }] }
  const R = DM.Online = {
    role: '',            // '' | 'host' | 'guest'
    room: null,
    status: '',          // messaggio per il menu (errori, "collegamento…")
    conns: {},           // host: peer → conn (con il posto)
    hostConn: null,      // ospite: il collegamento con il capo
    seat: -1,            // il mio posto
    inGame: false,       // la partita online è in corso
    tips: [], tipId: 0,  // capo: i suggerimenti arrivati
    log: [], msgId: 0,   // la chat (i messaggi che ho visto)
    subs: [],
    on(f) { this.subs.push(f); },
    changed() { this.subs.forEach(f => { try { f(); } catch (e) { /* niente */ } }); },
    me() {
      const p = DM.Profiles && DM.Profiles.me();
      const look = p && DM.selfLook ? Object.assign({}, DM.selfLook(), { name: p.name, pioneer: DM.isPioneer ? DM.isPioneer(p) : false, medal: DM.Secrets ? DM.Secrets.medal(DM.Secrets.list().filter(id => id !== 'originale').length) : '' }) : null;
      if (look) delete look.self;
      return { name: p ? p.name : 'Giocatore', code: p && DM.Profiles.code ? DM.Profiles.code() : '', look };
    },
    // il nome e il titolo di chi entra, dal codice del suo profilo (se c'è)
    whoFrom(hi) {
      const d = hi.code && DM.readProfileCode ? DM.readProfileCode(hi.code) : null;
      const L = d && DM.lookFromProfile ? DM.lookFromProfile(d) : null;
      return { name: cleanName(d ? d.name : hi.name), title: L && L.ptitle && DM.REWARDS[L.ptitle] ? DM.REWARDS[L.ptitle].title : '', code: d ? hi.code : '' };
    },

    // ---- capo: crea la stanza ----
    async create() {
      this.leave();
      this.role = 'host'; this.status = 'Creo la stanza…'; this.changed();
      const me = this.me();
      for (let tries = 0; tries < 5; tries++) {
        const code = newCode();
        try {
          await net().host(PREFIX + code, c => this.welcome(c));
          this.room = { code, mode: 'normale', np: 2, opts: { isl: 1, hum: 2, temp: 2, comp: 2, evt: 1, tmr: 2, g7: 1 }, seats: [{ kind: 'host', name: me.code ? me.name : 'Giocatore 1', title: this.whoFrom(me).title, look: me.code ? me.look : null }, { kind: 'open' }] };
          this.tips = [];
          this.seat = 0; this.status = ''; this.changed();
          return code;
        } catch (e) {
          if (e.message === 'unavailable-id') continue;   // codice già usato: un altro
          this.role = ''; this.status = e.message === 'nolib' ? 'Non riesco a caricare il multiplayer: serve internet.' : 'Non riesco a creare la stanza: controlla la connessione a internet.'; this.changed();
          return null;
        }
      }
      this.role = ''; this.status = 'Non riesco a creare la stanza, riprova.'; this.changed();
      return null;
    },
    // qualcuno si collega: aspetta il suo "ciao"
    welcome(c) {
      c.onData(m => this.fromGuest(c, m));
      c.onClose(() => this.gone(c));
    },
    fromGuest(c, m) {
      if (!m || typeof m !== 'object' || this.role !== 'host' || !this.room) return;
      if (m.t === 'hi') {
        if (DM.VERSION && m.ver && m.ver !== DM.VERSION) { c.send({ t: 'no', why: 'ver' }); return; }
        if (this.conns[c.peer]) return;
        if (this.inGame) {   // partita già iniziata: si entra solo con il biglietto di un posto (rientro)
          const i = typeof m.rt === 'string' && m.rt ? this.room.seats.findIndex((z, k) => k < this.room.np && z.tok === m.rt && z.kind !== 'peer') : -1;
          if (i < 0) { c.send({ t: 'no', why: 'iniziata' }); return; }
          this.comeBack(c, i);
          return;
        }
        const i = this.room.seats.findIndex((s, k) => k < this.room.np && s.kind === 'open');
        if (i < 0) { c.send({ t: 'no', why: 'piena' }); return; }
        const w = this.whoFrom(m);
        const tok = newTok();
        this.room.seats[i] = { kind: 'peer', name: w.code ? w.name : 'Giocatore ' + (i + 1), title: w.title, peer: c.peer, look: w.code ? safeLook(m.look) : null, tok };   // senza profilo: "Giocatore 2"…
        if (this.room.mode === 'scenario') this.room.seats[i].side = this.freeSide();
        this.conns[c.peer] = { c, seat: i, code: w.code };
        c.send({ t: 'yes', seat: i, tok, code: this.room.code });
        this.share();
      }
      if (m.t === 'bye') this.gone(c, true);
      const k = this.conns[c.peer];
      if (!k) return;
      if (m.t === 'tip') this.addTip(k.seat, m.k, m.v);
      if (m.t === 'side' && !this.inGame) this.pickSide(k.seat, +m.v);
      if (m.t === 'say') this.post(k.seat, m, m.to);
      if (m.t === 'st' && this.inGame && this.lastP === k.seat) this.gotState(m, c.peer);   // solo chi era di turno può mandare la partita
      if (m.t === 'tmx' && this.inGame && (m.key === this.tmKey || m.key === this.tmPrev) && typeof m.key === 'string' && +m.key.split(':')[1] === k.seat) this.tmTell(m.key);
      if (m.t === 'ans' && this.inGame) this.gotAnswer(+m.id, k.seat, !!m.yes);
    },
    gone(c, quit) {
      const k = this.conns[c.peer];
      if (!k || !this.room) return;
      delete this.conns[c.peer];
      const s = this.room.seats[k.seat];
      if (s && s.peer === c.peer) {
        if (this.inGame && quit) {   // è uscito: al suo posto gioca un bot (Normale), per sempre
          this.room.seats[k.seat] = { kind: 'bot', name: s.name, lvl: 'normale' };
          this.botIn(k.seat, s.name);
          this.tell('🚪', '<b>' + esc(s.name) + '</b> è uscito dalla partita: al suo posto gioca un bot.');
          if (DM.redraw) DM.redraw();
        } else if (this.inGame) {   // si è perso il collegamento: il posto lo aspetta (può rientrare)
          s.kind = 'away'; delete s.peer;
          this.tell('📡', '<b>' + esc(s.name) + '</b> si è scollegato. Può rientrare dal Multiplayer (stanza <b>' + esc(this.room.code) + '</b>): il suo posto lo aspetta.');
          if (DM.redraw) DM.redraw();
        } else this.room.seats[k.seat] = { kind: 'open' };
        this.tips = this.tips.filter(t => t.from !== k.seat);
      }
      this.share();
    },
    // manda a tutti la stanza (senza i dati interni)
    share() {
      this.room.lab = labOn() ? 1 : 0;   // 🧪 col Laboratorio del capo: anche Battaglia e Assedio
      const pub = { code: this.room.code, mode: this.room.mode, np: this.room.np, opts: this.room.opts, lab: this.room.lab, seed: this.room.seed || '', scen: this.room.scen || '', lvl: this.room.lvl || '', started: !!this.inGame,
        seats: this.room.seats.slice(0, this.room.np).map(s => Object.assign({ kind: s.kind, name: s.name || '', title: s.title || '', lvl: s.lvl || '', temp: !!s.temp }, s.side !== undefined ? { side: s.side } : {})) };
      Object.values(this.conns).forEach(k => k.c.send({ t: 'room', room: pub, seat: k.seat }));
      this.changed();
    },
    // il capo cambia la stanza
    setNp(n) {
      if (this.role !== 'host' || this.room.mode === 'scenario') return;   // negli scenari i posti sono gli stati
      n = Math.max(2, Math.min(this.maxNp(), +n));
      // chi è già dentro non perde il posto: si scende solo fin dove ci sono persone
      const last = Math.max(1, ...this.room.seats.map((s, i) => s.kind === 'peer' ? i : 0));
      this.room.np = Math.max(n, last + 1);
      while (this.room.seats.length < this.room.np) this.room.seats.push({ kind: 'open' });
      this.share();
    },
    setSeat(i, kind, lvl) {
      if (this.role !== 'host' || i <= 0 || i >= this.room.np || this.room.mode === 'scenario') return;
      const s = this.room.seats[i];
      if (s.kind === 'peer') return;   // le persone collegate non si cambiano
      this.room.seats[i] = kind === 'bot' ? { kind: 'bot', name: DM.BOT_NAMES ? DM.BOT_NAMES[i] : 'Bot', lvl: DM.BOT_LEVELS && DM.BOT_LEVELS[lvl] ? lvl : 'normale' } : { kind: 'open' };
      this.share();
    },
    setMode(m) {
      if (this.role !== 'host' || this.inGame) return;
      const R = this.room, people = () => R.seats.map((z, i) => z.kind === 'host' || z.kind === 'peer' ? i : -1).filter(i => i >= 0);
      if (m === 'scenario' && DM.SCENARIOS && DM.SCENARIOS.length) {
        // scenari: ci sono tanti posti quanti stati; ogni persona sceglie il suo stato, gli altri sono bot
        R.scen = scenById(R.scen) && (!scenById(R.scen).lab || labOn()) ? R.scen : DM.scenarioList(labOn())[0].id;   // all'inizio: la data più antica   // 🧪 gli scenari del Laboratorio solo col Laboratorio del capo
        R.lvl = R.lvl || 'normale';
        if (R.opts.goal === undefined) R.opts.goal = 1;
        R.mode = 'scenario';
        R.np = scenById(R.scen).sides.length;
        while (R.seats.length < R.np) R.seats.push({ kind: 'open' });
        R.seats.forEach((z, i) => { if (z.kind === 'bot') R.seats[i] = { kind: 'open' }; delete R.seats[i].side; });
        people().forEach(i => { R.seats[i].side = this.freeSide(); });
      } else {
        const ps = people();
        if (R.mode === 'scenario' && ps.some(i => i >= 6)) { this.status = 'Ci sono più di 6 persone: questa modalità ne vuole al massimo 6.'; this.changed(); return; }
        if (R.mode === 'scenario') { R.np = Math.max(2, ...ps.map(i => i + 1)); R.seats.forEach(z => { delete z.side; }); R.seats.length = Math.max(R.np, 2); }
        const EP = ['normale', 'antica', 'medioevo', 'polvere'], ep = EP.includes(R.mode) ? R.mode : 'normale';
        // i bottoni della Modalità (Damamondo, Classico, 🧪 👑 Regni) e quelli dell'Epoca (normale = Moderna, antica, medioevo, polvere)
        if (m === 'regni' || m === 'damamondo' || m === 'classico') R.opts.regni = m === 'regni' && labOn() ? 1 : 0;
        R.mode = m === 'classico' && DM.Secrets && DM.Secrets.hasOrig() ? 'classico' : EP.includes(m) ? m : ep;
      }
      this.fixBat();
      this.share();
    },
    // ---- 🧪 Battaglia e Assedio (solo col Laboratorio del capo) ----
    // room.opts.gt: 'guerra' | 'battaglia' | 'assedio'; bs: la grandezza; giri (Battaglia); ring: la città già circondata (Assedio)
    batType() {
      const R = this.room, gt = R && R.opts && R.opts.gt;
      if (!R || !R.lab || R.mode === 'scenario' || (R.opts && R.opts.regni)) return 'guerra';
      if (gt === 'assedio' && DM.SIEGE_MODES && DM.SIEGE_MODES.includes(R.mode)) return 'assedio';
      if (gt === 'battaglia' && DM.BATTLE_MODES && DM.BATTLE_MODES.includes(R.mode)) return 'battaglia';
      return 'guerra';
    },
    maxNp() { const t = this.batType(); return t === 'assedio' ? 2 : t === 'battaglia' ? DM.BATTLE_MAX_PLAYERS || 4 : 6; },
    batOk(k, v) {
      if (k === 'gt') return v === 'guerra' || v === 'battaglia' || v === 'assedio';
      if (k === 'bs') return !!(DM.BATTLE_SIZES && DM.BATTLE_SIZES[v]);
      if (k === 'giri') return !!(DM.BATTLE_ROUNDS && DM.BATTLE_ROUNDS[v]);
      if (k === 'ring') return v === 'si' || v === 'no';
      return false;
    },
    // il tipo di partita che non va con la modalità torna "Guerra"; i giocatori in più (solo posti vuoti o bot) si tolgono
    fixBat() {
      const R = this.room, o = R.opts;
      if (o.gt && o.gt !== 'guerra' && this.batType() === 'guerra') o.gt = 'guerra';
      if (R.mode === 'scenario') return;
      const last = Math.max(1, ...R.seats.map((z, i) => z.kind === 'peer' || z.kind === 'host' ? i : 0));
      R.np = Math.max(2, Math.min(R.np, Math.max(this.maxNp(), last + 1)));
    },
    setBat(k, v) {
      if (this.role !== 'host' || this.inGame || !this.batOk(k, v)) return;
      const o = this.room.opts;
      if (k === 'ring') o.ring = v === 'si' ? 1 : 0; else o[k] = v;
      if (k === 'gt' && v === 'assedio') this.room.np = 2;
      this.fixBat();
      this.share();
    },
    // scenari: il primo stato che nessuno ha ancora scelto
    freeSide() {
      const S = scenById(this.room.scen), used = this.room.seats.map(z => z.side);
      for (let k = 0; S && k < S.sides.length; k++) if (!used.includes(k)) return k;
      return 0;
    },
    // scenari: la persona al posto i sceglie lo stato k (se nessun altro l'ha già preso)
    pickSide(i, k) {
      const R = this.room, S = R && scenById(R.scen), z = R && R.seats[i];
      if (this.role !== 'host' || this.inGame || !S || !z || (z.kind !== 'host' && z.kind !== 'peer') || !Number.isInteger(k) || k < 0 || k >= S.sides.length) return;
      if (R.seats.some((q, j) => j !== i && q.side === k)) return;
      z.side = k;
      this.share();
    },
    // io scelgo il mio stato (chi è entrato lo chiede al capo)
    side(k) {
      if (this.role === 'host') this.pickSide(this.seat, +k);
      else if (this.hostConn) this.hostConn.send({ t: 'side', v: +k });
    },
    setScenOpt(k, v) {   // capo: il livello dei bot e gli obiettivi segreti
      if (this.role !== 'host' || this.room.mode !== 'scenario') return;
      if (k === 'lvl' && DM.BOT_LEVELS && DM.BOT_LEVELS[v]) this.room.lvl = v;
      if (k === 'scen' && scenById(v) && (!scenById(v).lab || labOn()) && v !== this.room.scen) {   // un'altra data: gli stati cambiano, ognuno riprende il primo libero
        const R = this.room;
        R.scen = v; R.np = scenById(v).sides.length;
        while (R.seats.length < R.np) R.seats.push({ kind: 'open' });
        R.seats.forEach(z => { delete z.side; });
        R.seats.forEach(z => { if (z.kind === 'host' || z.kind === 'peer') z.side = this.freeSide(); });
      }
      if (k === 'goal') this.room.opts.goal = +v ? 1 : 0;
      if (k === 'mcard') this.room.opts.mcard = +v ? 1 : 0;   // carte della montagna (se manca: sì)
      this.share();
    },
    // numero della mappa: '' = a caso (solo cifre, al massimo 15)
    setSeed(v) {
      if (this.role !== 'host') return;
      this.room.seed = cleanSeed(v);
      this.share();
    },
    setOpt(k, v) {
      if (this.role !== 'host' || !OPTS[k]) return;
      this.room.opts[k] = Math.max(OPTS[k][0], Math.min(OPTS[k][1], Math.round(+v) || 0));
      this.share();
    },

    // ---- i suggerimenti: chi è entrato propone, il capo dice sì o no ----
    // k: 'mode' | 'np' | 'opt:isl'… | 'bot:2' (v = livello o 'open')
    tipOk(k, v) {
      if (k === 'mode') return v === 'normale' || v === 'damamondo' || v === 'regni' || v === 'classico' || v === 'scenario' || v === 'antica' || v === 'medioevo' || v === 'polvere';
      if (k === 'np') return +v >= 2 && +v <= 6;
      if (k === 'seed') return typeof v === 'string' && cleanSeed(v) === v;
      if (/^opt:/.test(k)) { const o = OPTS[k.slice(4)]; return !!o && +v >= o[0] && +v <= o[1]; }
      if (/^bot:[1-5]$/.test(k)) return v === 'open' || !!(DM.BOT_LEVELS && DM.BOT_LEVELS[v]);
      if (/^bat:/.test(k)) return this.batOk(k.slice(4), v);
      return false;
    },
    tipLabel(k, v) {
      if (k === 'mode') return ({ classico: 'modalità Classico', scenario: 'modalità Macchina del tempo', damamondo: 'modalità Damamondo', regni: 'modalità 👑 Regni', normale: 'epoca Moderna', antica: 'epoca Antichità', medioevo: 'epoca Medioevo', polvere: 'epoca Polvere da sparo' })[v] || 'modalità Damamondo';
      if (k === 'np') return v + ' giocatori';
      if (k === 'seed') return v === '' ? 'mappa a caso' : 'mappa numero ' + v;
      if (/^opt:/.test(k)) { const [n, L] = OPT_NAMES[k.slice(4)]; return n + ': ' + L[+v]; }
      if (k === 'bat:gt') return v === 'battaglia' ? 'una Battaglia' : v === 'assedio' ? 'un Assedio' : 'una partita normale (Guerra)';
      if (k === 'bat:bs') return 'grandezza ' + (DM.BATTLE_SIZES[v] ? DM.BATTLE_SIZES[v].name : v);
      if (k === 'bat:giri') return 'giri: ' + (DM.BATTLE_ROUNDS[v] ? DM.BATTLE_ROUNDS[v].name : v);
      if (k === 'bat:ring') return v === 'si' ? 'la città già circondata' : 'la città non circondata';
      const i = +k.slice(4);
      return v === 'open' ? 'togliere il bot del posto ' + (i + 1) : 'un bot ' + (DM.BOT_LEVELS[v] || v) + ' nel posto ' + (i + 1);
    },
    suggest(k, v) {   // ospite
      if (this.role !== 'guest' || !this.hostConn || !this.tipOk(k, v)) return;
      this.hostConn.send({ t: 'tip', k, v });
      this.statusAt = Date.now();
      this.status = '💡 Suggerimento mandato a ' + (this.room && this.room.seats[0] ? this.room.seats[0].name : 'chi ha creato la stanza') + ': ' + this.tipLabel(k, v) + '.';
      this.changed();
    },
    addTip(from, k, v) {   // capo
      if (!this.tipOk(k, v) || this.inGame) return;
      if (k === 'mode' && v === 'classico' && !(DM.Secrets && DM.Secrets.hasOrig())) return;
      if (k === 'scen' && scenById(v) && scenById(v).lab && !labOn()) return;
      if (k === 'mode' && v === 'regni' && !labOn()) return;
      if (/^(bat:|opt:g7)/.test(k) && !labOn()) return;   // 🧪 Battaglia e Assedio solo col Laboratorio del capo
      this.tips = this.tips.filter(t => !(t.from === from && t.k === k)).concat([{ id: ++this.tipId, from, k, v }]).slice(-6);
      if (DM.Sfx) DM.Sfx.play('select');
      const t = this.tips[this.tips.length - 1], who = this.room.seats[from] ? this.room.seats[from].name : 'Un amico';
      if (DM.announce) DM.announce({ key: 'tip' + from + k, icon: '💡', text: '<b>' + esc(who) + '</b> propone: ' + esc(this.tipLabel(k, v)),
        btns: [['✅ Sì', () => this.tipAnswer(t.id, true), 'go'], ['✖ No', () => this.tipAnswer(t.id, false)]] });
      this.changed();
    },
    tipAnswer(id, yes) {
      const t = this.tips.find(z => z.id === +id);
      if (!t || this.role !== 'host') return;
      if (DM.announce) DM.announce.clear('tip' + t.from + t.k);
      this.tips = this.tips.filter(z => z !== t);
      const who = this.room.seats[t.from] ? this.room.seats[t.from].name : 'Un amico';
      if (yes) {
        if (t.k === 'mode') this.setMode(t.v);
        else if (t.k === 'np') this.setNp(+t.v);
        else if (t.k === 'seed') this.setSeed(t.v);
        else if (/^opt:/.test(t.k)) this.setOpt(t.k.slice(4), t.v);
        else if (/^bat:/.test(t.k)) this.setBat(t.k.slice(4), t.v);
        else { const i = +t.k.slice(4); if (i < this.room.np && this.room.seats[i].kind !== 'peer') this.setSeat(i, t.v === 'open' ? 'open' : 'bot', t.v); }
      }
      this.note((yes ? '✅ Sì a ' : '❌ No a ') + who + ': ' + this.tipLabel(t.k, t.v));
      this.share();
    },

    // ---- la chat (js/chat.js): ognuno tiene i suoi messaggi; passano tutti dal capo ----
    // p = { i: messaggio veloce } oppure { x: testo scritto }; to = posto (messaggio segreto) o -1 (tutti)
    chat(p, to) {
      if (this.role === 'guest') { if (this.hostConn) this.hostConn.send({ t: 'say', i: p.i, x: p.x, to }); return; }
      if (this.role === 'host') this.post(this.seat, p, to);
    },
    post(from, p, to) {
      if (this.role !== 'host' || !this.room) return;
      const s = this.room.seats[from];
      if (!s || !p) return;
      const now = Date.now();   // non più di un messaggio ogni secondo a testa
      this.lastSay = this.lastSay || {};
      if (now - (this.lastSay[from] || 0) < 900) return;
      const q = Number.isInteger(p.i) && p.i >= 0 && p.i < QUICK.length;
      const x = q ? QUICK[p.i] : DM.chatClean ? DM.chatClean(p.x, true) : '';   // le parolacce le nasconde chi legge (se vuole)
      if (!x) return;
      this.lastSay[from] = now;
      to = Number.isInteger(to) && to >= 0 && to < this.room.np && to !== from && this.room.seats[to] && this.room.seats[to].kind !== 'bot' ? to : -1;
      this.deliver({ s: from, n: s.name, x, q: q ? 1 : 0, to }, to < 0 ? null : [from, to]);
    },
    note(text) { this.deliver({ s: -1, n: '', x: text, q: 1, to: -1 }, null); },
    deliver(m, only) {
      m.id = ++this.msgId;
      Object.values(this.conns).forEach(k => { if (!only || only.includes(k.seat)) k.c.send({ t: 'chat', m }); });
      if (!only || only.includes(this.seat)) this.gotChat(m);
    },
    gotChat(m) {
      if (!m || typeof m !== 'object' || typeof m.x !== 'string') return;
      const c = { s: Number.isInteger(m.s) ? m.s : -1, n: cleanName(m.n), q: m.q ? 1 : 0, to: Number.isInteger(m.to) ? m.to : -1 };
      c.x = c.q ? m.x.slice(0, 120) : DM.chatClean ? DM.chatClean(m.x, true) : '';   // il filtro anche qui (non si sa mai)
      if (!c.x) return;
      this.log.push(c); this.log = this.log.slice(-60);
      if (DM.Chat) DM.Chat.got(c);
      this.changed();
    },

    // ---- la partita ----
    // chi muove: il giocatore di turno sul suo telefono (i bot sul telefono del capo).
    // Dopo ogni mossa la partita intera (come un salvataggio) va agli altri, passando dal capo.
    mine(p) {
      if (!this.inGame) return true;
      if (p === this.seat) return true;
      return this.role === 'host' && !!this.room && !!this.room.seats[p] && this.room.seats[p].kind === 'bot';
    },
    start() {
      if (this.role !== 'host' || !this.room || this.inGame) return;
      const R = this.room;
      if (!R.seats.slice(0, R.np).some(s => s.kind === 'peer')) { this.status = 'Aspetta che entri almeno un amico (per giocare da solo usa “Locale”).'; this.changed(); return; }
      if (R.mode === 'scenario') { this.startScenario(); return; }
      if (this.batType() !== 'guerra') { this.startBattle(); return; }
      for (let i = 1; i < R.np; i++) if (R.seats[i].kind === 'open') R.seats[i] = { kind: 'bot', name: DM.BOT_NAMES[i], lvl: 'normale' };   // i posti liberi: bot Normali
      const o = R.opts, cl = R.mode === 'classico';
      const opts = cl ? { isl: o.isl, mode: 'classico' } : { isl: o.isl, hum: o.hum, temp: o.temp, comp: o.comp };
      if (!cl && o.evt) opts.events = 1;
      if (R.lab && o.g7) opts.gen = 7;   // 🧪 la mappa nuova (js/mappa7.js), col Laboratorio del capo
      if (R.mode === 'antica' || R.mode === 'medioevo' || R.mode === 'polvere') opts.mode = R.mode;   // le epoche (Antichità, Medioevo, Polvere da sparo)
      let G = null, special = false;
      // il numero scelto nella stanza; le mappe segrete (e quella del simbolo) però si trovano da soli, in Locale:
      // con quei numeri si gioca su una mappa a caso
      if (R.seed !== undefined && R.seed !== '') {
        G = DM.newGame(opts, +R.seed);
        if (G.map.secret || G.map.symbol || +R.seed === DM.SYMBOL_SEED) { G = null; special = true; }
      }
      for (let t = 0; t < 40 && !G; t++) {   // numero a caso, ma mai una mappa segreta (quelle si trovano da soli!)
        G = DM.newGame(opts, 1 + Math.floor(Math.random() * 9999));
        if (G.map.secret || G.map.symbol) G = t < 39 ? null : G;
      }
      DM.setPlayers(G, R.np);
      G.looks = [];
      R.seats.slice(0, R.np).forEach((s, i) => {
        if (s.kind === 'bot') { DM.setBot(G, i, s.lvl); G.looks.push(null); return; }
        G.names[i] = s.name; G.looks.push(s.look || null);
      });
      if (R.lab && o.regni) G.regni = 1;   // 🧪 👑 Regni (prima della pace: lì i bot cominciano in pace)
      if (R.lab) { DM.dipSetup(G); DM.storySetup(G); }   // 🧪 col Laboratorio del capo: guerra e pace e la Storia ci sono sempre
      this.launch(G, special);
    },
    // 🧪 Battaglia e Assedio: il campo viene dalla grandezza e dal numero (niente mappe segrete: lì non ci sono)
    startBattle() {
      const R = this.room, o = R.opts, siege = this.batType() === 'assedio';
      if (R.np > this.maxNp()) { this.status = siege ? 'L’Assedio si gioca in due: togli i giocatori in più.' : 'La Battaglia si gioca al massimo in ' + this.maxNp() + '.'; this.changed(); return; }
      for (let i = 1; i < R.np; i++) if (R.seats[i].kind === 'open') R.seats[i] = { kind: 'bot', name: DM.BOT_NAMES[i], lvl: 'normale' };
      const bs = DM.BATTLE_SIZES[o.bs] ? o.bs : 'piccola', mode = R.mode === 'normale' ? undefined : R.mode;
      const opts = siege ? { bat: bs, sz: DM.BATTLE_SIZES[bs].sz, mode, siege: true, ring: !!o.ring } : { bat: bs, sz: DM.BATTLE_SIZES[bs].sz, mode, giri: DM.BATTLE_ROUNDS[o.giri] ? o.giri : 'normali' };
      const G = DM.newGame(opts, R.seed !== undefined && R.seed !== '' ? +R.seed : 1 + Math.floor(Math.random() * 9999));
      DM.setPlayers(G, R.np);
      G.looks = [];
      R.seats.slice(0, R.np).forEach((s, i) => {
        if (s.kind === 'bot') { DM.setBot(G, i, s.lvl); G.looks.push(null); return; }
        G.names[i] = s.name; G.looks.push(s.look || null);
      });
      DM.battleSetup(G, bs);   // punti, ponti e schieramento (ognuno vede solo il suo)
      this.launch(G, false);
      if (siege && DM.siegeGroundText) this.tell('🏰', DM.siegeGroundText(G).replace(/^🏰 /, ''));   // com'è il terreno della città, per tutti
    },
    // scenari: ogni persona guida lo stato che ha scelto; i posti diventano gli stati (gli altri: bot)
    startScenario() {
      const R = this.room, S = scenById(R.scen);
      const people = R.seats.map((z, i) => ({ z, i })).filter(q => q.z.kind === 'host' || q.z.kind === 'peer');
      people.forEach(q => { if (!(q.z.side >= 0 && q.z.side < S.sides.length) || people.some(p => p !== q && p.z.side === q.z.side && p.i < q.i)) q.z.side = undefined; });
      people.forEach(q => { if (q.z.side === undefined) { const used = people.map(p => p.z.side); q.z.side = S.sides.findIndex((sd, k) => !used.includes(k)); } });
      const G = DM.HIST && DM.HIST[R.scen] ? DM.newHist(R.scen, people.map(q => q.z.side), R.lvl || 'normale')   // 🧪 una battaglia storica
        : DM.newScenario(R.scen, people.map(q => q.z.side), R.lvl || 'normale', { goals: !!R.opts.goal, mcards: R.opts.mcard !== 0 });
      const seats = S.sides.map(sd => ({ kind: 'bot', name: sd.name, lvl: R.lvl || 'normale' }));
      people.forEach(q => {
        seats[q.z.side] = q.z;
        Object.values(this.conns).forEach(k => { if (k.seat === q.i) k.seat = q.z.side; });
        if (q.z.kind === 'host') this.seat = q.z.side;
      });
      R.seats = seats; R.np = seats.length;
      G.looks = seats.map(z => z.kind === 'bot' ? null : z.look || null);
      this.launch(G, false);
      if (G.bat && G.bat.hist && DM.histOf(G)) this.tell('⚔️', DM.histOf(G).rulesText);   // 🧪 come si vince, per tutti
    },
    launch(G, special) {
      const R = this.room;
      G.nid = newTok();
      const toks = ls.get(SKEY) || {}, keys = Object.keys(toks);
      if (keys.length > 10) delete toks[keys[0]];
      toks[G.nid] = R.seats.slice(0, R.np).map(z => z.tok || '');
      ls.set(SKEY, toks);
      this.inGame = true; this.started0 = true; this.tips = []; this.lastNet = ''; this.lastP = 0; this.force = false;
      this.status = '';
      this.share();
      let slot = null;
      try { slot = DM.Slots ? DM.Slots.create(DM.serialize(G)) : null; } catch (e) { slot = null; }
      DM.playGame(G, slot);
      DM.ui.msg = slot ? '' : '<small class="warn">Hai già 3 partite in Locale: questa partita online non si salva.</small>';
      if (special) DM.ui.msg = '🔒 Il numero ' + esc(R.seed) + ' nel Multiplayer non vale (è un numero speciale: si scopre da soli in Locale): ho scelto una mappa a caso. ' + DM.ui.msg;
      if (DM.announce) DM.announce({ icon: '🌐', text: '<b>La partita online è iniziata!</b> Ognuno gioca dal suo telefono quando è il suo turno.' });
      DM.redraw();
    },
    // al posto o gioca un bot (il nome resta quello della persona)
    botIn(o, name) {
      const G = DM.game;
      if (!G || !G.players[o] || G.players[o].out) return;
      DM.setBot(G, o, 'normale'); if (!G.scen && !(G.bat && G.bat.hist)) G.names[o] = name;   // (negli scenari e nelle battaglie storiche il nome è quello dello stato)
      this.force = true;
    },
    // capo: chi è scollegato tocca a lui → lo fa giocare un bot (finché non rientra)
    botFor(o) {
      const s = this.room && this.room.seats[o];
      if (this.role !== 'host' || !s || s.kind !== 'away') return;
      s.kind = 'bot'; s.lvl = 'normale'; s.temp = true;
      this.botIn(o, s.name);
      this.share();
      this.tell('🤖', 'Un bot gioca al posto di <b>' + esc(s.name) + '</b> finché non rientra.');
      if (DM.redraw) DM.redraw();
    },
    // capo: chi si era scollegato rientra con il suo biglietto
    comeBack(c, i) {
      const s = this.room.seats[i], G = DM.game;
      if (G && G.p === i && DM.botRunning && DM.botRunning()) { c.send({ t: 'no', why: 'aspetta' }); return; }   // il bot sta finendo il suo turno
      s.kind = 'peer'; s.peer = c.peer; delete s.temp;
      if (DM.announce) DM.announce.clear('away');
      this.conns[c.peer] = { c, seat: i, code: '' };
      if (G && DM.isBot(G, i)) { G.bots[i] = null; if (!G.scen && !(G.bat && G.bat.hist)) G.names[i] = s.name; }
      c.send({ t: 'yes', seat: i, tok: s.tok, code: this.room.code });
      this.share();
      this.tmSend(this.conns[c.peer]);
      if (G) {
        this.lastNet = ''; this.force = true;
        this.tell('🔁', '<b>' + esc(s.name) + '</b> è rientrato nella partita!');
        if (DM.redraw) DM.redraw();
      }
    },
    // un avviso sullo schermo per tutti (capo: qui e sui telefoni degli amici)
    tell(icon, text) {
      if (DM.announce) DM.announce({ icon, text });
      if (this.role === 'host') Object.values(this.conns).forEach(k => k.c.send({ t: 'ann', icon, text }));
    },
    seatNote(p) { const s = this.inGame && this.room && this.room.seats[p]; return s && s.kind === 'away' ? ' · 📡 scollegato' : s && s.temp ? ' · 📡 (gioca un bot)' : ''; },
    // capo: riprende una partita online salvata nel telefono; riapre la stanza (con lo stesso codice, se si può)
    async resume(G, slot) {
      this.leave();
      const N = G.net || {}, toks = (ls.get(SKEY) || {})[G.nid] || {};
      this.role = 'host'; this.status = 'Riapro la stanza…'; this.changed();
      let code = DM.cleanCode(N.code), ok = false;
      for (let t = 0; t < 6 && !ok; t++) {
        if (t >= 3 || code.length !== 4) code = newCode();   // il codice di prima non si libera: uno nuovo
        try { await net().host(PREFIX + code, c => this.welcome(c)); ok = true; } catch (e) {
          if (e.message !== 'unavailable-id') { this.role = ''; this.status = 'Non riesco a riaprire la stanza: controlla la connessione a internet.'; this.changed(); return false; }
          await new Promise(r => setTimeout(r, t < 2 ? 2500 : 0));
        }
      }
      if (!ok) { this.role = ''; this.status = 'Non riesco a riaprire la stanza, riprova.'; this.changed(); return false; }
      const kinds = N.seats || [];
      const hs = N.hs || 0;   // il mio posto (negli scenari: il mio stato)
      const hist = G.bat && G.bat.hist;   // 🧪 una battaglia storica: come gli scenari
      this.room = { code, mode: G.scen || hist ? 'scenario' : ['classico', 'antica', 'medioevo', 'polvere'].includes(G.map.opts.mode) ? G.map.opts.mode : 'normale', scen: G.scen || hist || '', lvl: 'normale', np: G.np, opts: N.opts || {}, chat: [], seats: Array.from({ length: G.np }, (_, i) => {
        if (i === hs) return { kind: 'host', name: (kinds[i] && kinds[i].n) || G.names[i], look: G.looks && G.looks[i] };
        const k = kinds[i] || {};
        if (k.h && toks[i]) {   // era una persona: aspetta che rientri (intanto, se è il suo turno, il capo può far giocare un bot)
          const back = DM.isBot(G, i);
          return { kind: back ? 'bot' : 'away', temp: back || undefined, lvl: 'normale', name: k.n || G.names[i], tok: toks[i], look: G.looks && G.looks[i] };
        }
        return { kind: 'bot', name: G.names[i], lvl: (G.bots && G.bots[i]) || 'normale' };
      }) };
      this.seat = hs; this.tips = [];
      this.inGame = true; this.started0 = true; this.lastNet = ''; this.lastP = G.p; this.force = false; this.status = '';
      DM.playGame(G, slot);
      DM.ui.msg = '🌐 Stanza <b>' + esc(code) + '</b> riaperta.';
      if (DM.announce) DM.announce({ icon: '🌐', ms: 9000, text: '<b>Stanza ' + esc(code) + ' riaperta!</b> I tuoi amici toccano «Rientra nella partita» nel Multiplayer' + (code !== N.code ? ' (il codice è cambiato: diglielo, lo scrivono in «Entra con un codice»)' : '') + '.' });
      DM.redraw();
      return true;
    },
    // dopo ogni disegno: se la partita è cambiata per una mia mossa, la mando
    afterRender(G, msg) {
      if (!this.inGame || !G || !this.room) return;
      this.tmTurn(G);
      if (this.role === 'host') {   // nella partita salvata: la stanza (per riaprirla) e chi era una persona
        const net = { code: this.room.code, opts: this.room.opts, hs: this.seat, seats: this.room.seats.slice(0, G.np).map(z => ({ n: z.name || '', h: z.kind === 'peer' || z.kind === 'away' || !!z.temp ? 1 : 0 })) };
        if (JSON.stringify(net) !== JSON.stringify(G.net)) G.net = net;
      }
      let s;
      try { s = DM.serialize(G).replace(/"saved":\d+,/, ''); } catch (e) { return; }
      if (s === this.lastNet) return;
      if (!this.force && !this.mine(G.p) && !this.mine(this.lastP)) return;   // non è una mia mossa
      this.force = false;
      this.lastNet = s; this.lastP = G.p;
      const cards = (G.cardsShown || []).filter(c => !c.net);
      cards.forEach(c => { c.net = 1; });
      if (G.pm && G.pm.x) msg = String(msg || '').split(G.pm.x).join('');   // 👑 le notizie di inizio turno le legge solo il padrone
      const m = { t: 'st', s, msg: String(msg || ''), cards: cards.map(c => ({ deck: c.deck, title: c.title, text: c.text, result: c.result || '' })) };
      this.sendGame(m, '');
    },
    // ---- risposte alle richieste (alleanza, permesso, vittoria insieme) ----
    // la risposta si scrive nella partita dal telefono di chi è di turno: il capo la passa a lui (o la scrive lui)
    answers: {},
    answer(id, yes) {
      this.answers[id] = { yes, at: Date.now() };
      this.sendAnswer(id, yes);
    },
    sendAnswer(id, yes) {
      if (this.role === 'host') this.gotAnswer(id, this.seat, yes);
      else if (this.hostConn) this.hostConn.send({ t: 'ans', id, yes });
    },
    gotAnswer(id, by, yes) {
      if (!Number.isInteger(id) || !(by >= 0)) return;
      const G = DM.game;
      if (!G) return;
      if (this.mine(G.p)) { if (DM.netAnswer) DM.netAnswer(id, by, yes); return; }
      const k = Object.values(this.conns).find(z => z.seat === G.p);
      if (k) k.c.send({ t: 'ans', id, yes, by });
    },
    // la mia risposta si è persa (era cambiato il turno)? quando arriva la partita e la richiesta aspetta ancora me, la rimando
    resendAnswers(G) {
      Object.keys(this.answers).forEach(id => {
        const a = this.answers[id], r = (G.reqs || []).find(z => z.id === +id);
        if (!r || !r.to.includes(this.seat) || r.ok.includes(this.seat)) { delete this.answers[id]; return; }
        if (Date.now() - a.at > 1500) { a.at = Date.now(); this.sendAnswer(+id, a.yes); }
      });
    },
    sendGame(m, except) {
      if (this.role === 'host') Object.values(this.conns).forEach(k => { if (k.c.peer !== except) k.c.send(m); });
      else if (this.hostConn) this.hostConn.send(m);
    },
    gotState(m, from) {
      if (typeof m.s !== 'string' || m.s.length > 3e6) return;
      let H;
      try { H = DM.deserialize(m.s); } catch (e) { return; }
      if (H.np !== (this.room ? this.room.np : H.np)) return;
      this.lastNet = m.s; this.lastP = H.p;
      if (H.phase === 'over' && this.role === 'guest') ls.set(RKEY, null);
      if (this.role === 'host') this.sendGame(m, from);   // il capo lo passa agli altri
      const msg = safeMsg(m.msg);
      const cards = Array.isArray(m.cards) ? m.cards.slice(0, 6).map(c => ({ deck: esc(c.deck), title: safeMsg(c.title), text: safeMsg(c.text), result: safeMsg(c.result), net: 1 })) : [];
      if (!this.started0) {   // ospite: la prima partita che arriva fa partire il gioco
        this.started0 = true; this.inGame = true;
        DM.playGame(H, null);
        DM.ui.msg = msg || '';
        if (DM.announce) DM.announce({ icon: '🌐', text: '<b>Sei nella partita online!</b> Quando è il tuo turno te lo dico io.' });
        DM.redraw();
        return;
      }
      if (DM.netLoad) DM.netLoad(H, msg, cards);
      this.resendAnswers(H);
    },

    // ---- ospite: entra con il codice ----
    async join(code) {
      this.leave();
      code = DM.cleanCode(code);
      if (code.length !== 4) { this.status = 'Il codice ha 4 lettere o numeri.'; this.changed(); return false; }
      this.role = 'guest'; this.status = 'Mi collego alla stanza ' + code + '…'; this.changed();
      let c;
      try { c = await net().join(PREFIX + code); } catch (e) {
        this.role = ''; this.status = e.message === 'nolib' ? 'Non riesco a caricare il multiplayer: serve internet.' :
          e.message === 'peer-unavailable' ? 'Stanza ' + code + ' non trovata: controlla il codice (e che chi l’ha creata abbia il gioco aperto, con lo schermo acceso).' :
          /nopath|timeout/.test(e.message) ? '📡 Non riesco a collegarmi alla stanza ' + code + ': i due dispositivi non riescono a parlarsi. Succede con alcune reti (scuola, ufficio, VPN, blocchi del browser). Prova a collegare il computer all’hotspot del telefono, oppure tutti e due alla stessa rete Wi-Fi, e riprova.' :
          'Non riesco a collegarmi: controlla la connessione a internet.';
        this.changed(); return false;
      }
      this.hostConn = c;
      c.onData(m => this.fromHost(m));
      c.onClose(() => {
        if (this.role !== 'guest') return;
        const was = this.inGame;
        this.role = ''; this.room = null; this.inGame = false; this.hostConn = null;
        this.status = was ? '📡 La partita online si è fermata: chi ha creato la stanza è uscito (o si è perso il collegamento). Quando la riapre, tocca «Rientra nella partita».' : 'La stanza è stata chiusa (o si è perso il collegamento).';
        if (was && DM.announce) DM.announce({ icon: '📡', ms: 8000, text: '<b>La partita online si è fermata.</b> Quando chi ha creato la stanza la riapre, tocca «Rientra nella partita».' });
        if (was && DM.netEnded) DM.netEnded(); else this.changed();
      });
      const me = this.me();
      const tk = DM.netTicket();
      c.send({ t: 'hi', name: me.name, code: me.code, look: me.look, ver: DM.VERSION || '', rt: tk && tk.code === code ? tk.tok : '' });
      return true;
    },
    fromHost(m) {
      if (!m || typeof m !== 'object' || this.role !== 'guest') return;
      if (m.t === 'no') { if (m.why === 'iniziata') ls.set(RKEY, null); this.status = m.why === 'aspetta' ? 'Un bot sta finendo il tuo turno: riprova tra qualche secondo.' : m.why === 'iniziata' ? 'La partita in quella stanza è già iniziata.' : m.why === 'ver' ? 'Tu e chi ha creato la stanza avete versioni diverse del gioco: chiudete e riaprite il gioco tutti e due (Impostazioni → Versione).' : 'La stanza è piena.'; this.role = ''; this.room = null; this.hostConn.close(); this.hostConn = null; this.changed(); return; }
      if (m.t === 'yes') { this.seat = m.seat; this.status = ''; if (m.tok) ls.set(RKEY, { code: DM.cleanCode(m.code), tok: String(m.tok).slice(0, 32), when: Date.now() }); }
      if (m.t === 'room' && m.room) {
        if (this.room && m.room.started && !this.room.started) this.status = '';
        this.room = m.room; this.seat = m.seat; this.inGame = !!m.room.started;
        if (!this.inGame && /^💡/.test(this.status) && Date.now() - (this.statusAt || 0) > 4000) this.status = '';
      }
      if (m.t === 'st') { this.gotState(m, ''); return; }
      if (m.t === 'chat') { this.gotChat(m.m); return; }
      if (m.t === 'ans') { if (DM.netAnswer && Number.isInteger(m.by)) DM.netAnswer(+m.id, m.by, !!m.yes); return; }
      if (m.t === 'ann' && DM.announce) { DM.announce({ icon: esc(String(m.icon || '📣').slice(0, 4)), text: safeMsg(m.text) }); return; }
      if (m.t === 'tm') { this.tmKey = String(m.key || ''); this.tmEnd = +m.left > 0 ? Date.now() + Math.min(+m.left, 6e5) : 0; this.tmWarned = false; this.tmTick(); return; }
      if (m.t === 'tmout') { if (String(m.key) === this.tmKey) this.tmExpire(); return; }
      this.changed();
    },

    // ---- ⏱️ il tempo per turno: lo conta il telefono del capo (agli altri manda quanto manca, non l'ora: così l'orologio del telefono non conta) ----
    tmMs(G) {
      const m = TIMER_MIN[(this.room && this.room.opts && this.room.opts.tmr) || 0] || 0;
      return m * 60000 * (G && G.bat && G.bat.dep ? 2 : 1);
    },
    tmKeyOf(G) { return G.phase === 'play' ? G.round + ':' + G.p + ':' + (G.bat && G.bat.dep ? 1 : 0) : ''; },
    // capo: è cominciato un turno nuovo → il tempo riparte, per tutti
    tmTurn(G) {
      if (this.role !== 'host') return;
      const key = this.tmKeyOf(G), ms = this.tmMs(G), s = this.room.seats[G.p];
      const timed = !!(key && ms && s && (s.kind === 'peer' || s.kind === 'host'));   // i bot non hanno il tempo
      if (key === this.tmKey && timed === !!this.tmEnd) return;
      this.tmPrev = this.tmKey; this.tmKey = key; this.tmEnd = timed ? Date.now() + ms : 0; this.tmWarned = false; this.tmSent = 0;
      this.tmSend();
      this.tmTick();
    },
    tmSend(only) {
      if (this.role !== 'host') return;
      const m = { t: 'tm', key: this.tmKey, left: this.tmEnd ? Math.max(1, this.tmEnd - Date.now()) : 0 };
      Object.values(this.conns).forEach(k => { if (!only || k === only) k.c.send(m); });
    },
    // ogni mezzo secondo: il numero in alto; allo scadere il turno passa
    tmTick() {
      if (!this.tmTimer) this.tmTimer = setInterval(() => this.tmTick(), 500);
      const el = typeof document !== 'undefined' && document.getElementById('netTimer'), G = DM.game;
      const on = this.inGame && G && this.tmEnd && this.tmKeyOf(G) === this.tmKey;
      const left = on ? Math.max(0, this.tmEnd - Date.now()) : 0;
      if (el) {
        el.hidden = !on;
        if (on) { const sec = Math.ceil(left / 1000); el.textContent = '⏱️ ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); el.classList.toggle('late', left <= TIMER_WARN); }
      }
      if (!on) return;
      if (left <= TIMER_WARN && !this.tmWarned) { this.tmWarned = true; if (G.p === this.seat && DM.Sfx) DM.Sfx.play('select'); }
      if (left > 0 || Date.now() - (this.tmLate || 0) < 2000) return;
      this.tmLate = Date.now();   // (si riprova ogni 2 secondi, finché il turno non è passato davvero)
      if (G.p === this.seat) this.tmExpire();
      else if (this.role === 'host') {   // tocca a un amico: gli si dice di finire il turno
        const k = Object.values(this.conns).find(z => z.seat === G.p);
        if (k) k.c.send({ t: 'tmout', key: this.tmKey });
        if (k) this.tmTell(this.tmKey);
      }
    },
    // capo: l'avviso per tutti che il tempo di un amico è scaduto (una volta per turno)
    tmTell(key) {
      if (this.tmTold === key) return;
      this.tmTold = key;
      this.tell('⏱️', '<b>' + esc(DM.game.names[+key.split(':')[1]]) + '</b>: tempo scaduto, il turno passa.');
    },
    // il mio tempo è finito: le mosse fatte restano, il turno passa
    tmExpire() {
      const G = DM.game;
      if (!G || G.p !== this.seat || this.tmKeyOf(G) !== this.tmKey || !DM.netEndTurn) return;
      const name = G.names[G.p], key = this.tmKey;
      if (!DM.netEndTurn()) return;
      if (this.role === 'host') this.tell('⏱️', '<b>' + esc(name) + '</b>: tempo scaduto, il turno passa.');
      else if (this.hostConn) this.hostConn.send({ t: 'tmx', key });   // l'avviso per tutti lo manda il capo (che magari non se n'è ancora accorto)
    },

    // ---- uscire (capo: la stanza si chiude) ----
    // quit = esci davvero (durante la partita al tuo posto andrà un bot); senza quit (app chiusa) il posto ti aspetta
    leave(quit) {
      this.answers = {};
      if (this.role === 'guest' && this.hostConn) {
        if (!this.inGame || quit) this.hostConn.send({ t: 'bye' });
        if (!this.inGame || quit) ls.set(RKEY, null);   // il biglietto per rientrare serve solo se la partita continua
        this.hostConn.close();
      }
      if (this.role === 'host') Object.values(this.conns).forEach(k => k.c.close());
      this.role = ''; this.room = null; this.conns = {}; this.hostConn = null; this.seat = -1;
      this.log = []; if (DM.Chat) DM.Chat.reset();
      this.inGame = false; this.tips = []; this.lastNet = ''; this.lastP = -1; this.force = false; this.started0 = false;
      clearInterval(this.tmTimer); this.tmTimer = 0; this.tmKey = ''; this.tmEnd = 0;
      PeerNet.stop(); BcNet.stop();
    },
    esc
  };
  addEventListener('pagehide', () => { if (R.role) R.leave(false); });
})(globalThis.DM = globalThis.DM || {});
