// Damamondo – multiplayer online con il codice stanza (tappa 1: la sala d'attesa).
// Chi crea la stanza fa da "capo" (host): tiene l'elenco dei posti e lo manda a tutti. Gli altri entrano con il codice.
// Il collegamento è diretto tra i telefoni (WebRTC, con la libreria PeerJS: lib/peerjs.min.js, caricata solo quando serve);
// il server pubblico di PeerJS serve solo a "presentare" i telefoni. Niente account, niente dati salvati altrove.
// Per le prove (e per due schede dello stesso telefono) c'è anche un collegamento finto con BroadcastChannel:
// si accende con localStorage 'damamondo-net' = 'bc'.
(function (DM) {
  'use strict';
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // senza lettere che si confondono (O/0, I/1)
  const PREFIX = 'damamondo-stanza-';
  const newCode = () => Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
  DM.cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  DM.esc = esc;
  const cleanName = n => String(n || '').replace(/[<>&"]/g, '').trim().slice(0, 16) || 'Amico';

  // ---------- i due modi di collegarsi: PeerJS (vero) e BroadcastChannel (prove) ----------
  // Interfaccia comune: host(id, onConn) → Promise; join(id) → Promise<conn>; conn = { peer, send(o), onData(f), onClose(f), close() }
  function wrapPeerConn(c) {
    const data = [], close = [];
    c.on('data', d => data.forEach(f => f(d)));
    c.on('close', () => close.forEach(f => f()));
    c.on('error', () => close.forEach(f => f()));
    return { peer: c.peer, send: o => { try { c.send(o); } catch (e) { /* niente */ } }, onData: f => data.push(f), onClose: f => close.push(f), close: () => { try { c.close(); } catch (e) { /* niente */ } } };
  }
  let libP = null;
  function loadLib() {
    if (window.Peer) return Promise.resolve();
    if (libP) return libP;
    libP = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => { libP = null; ko(new Error('nolib')); }; document.head.appendChild(s); });
    return libP;
  }
  const peerOpts = () => Object.assign({ debug: 0 }, DM.NET_SERVER || {});
  const PeerNet = {
    peer: null,
    async host(id, onConn) {
      await loadLib();
      return new Promise((ok, ko) => {
        const P = new window.Peer(id, peerOpts());
        P.on('open', () => { this.peer = P; ok(); });
        P.on('error', e => ko(new Error(e.type || 'rete')));
        P.on('connection', c => c.on('open', () => onConn(wrapPeerConn(c))));
      });
    },
    async join(id) {
      await loadLib();
      return new Promise((ok, ko) => {
        const P = new window.Peer(peerOpts());
        const t = setTimeout(() => ko(new Error('timeout')), 15000);
        P.on('error', e => { clearTimeout(t); ko(new Error(e.type || 'rete')); });
        P.on('open', () => {
          this.peer = P;
          const c = P.connect(id, { reliable: true });
          c.on('open', () => { clearTimeout(t); ok(wrapPeerConn(c)); });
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
  const net = () => { let k = ''; try { k = localStorage.getItem('damamondo-net') || ''; } catch (e) { /* niente */ } return k === 'bc' ? BcNet : PeerNet; };

  // ---------- la stanza ----------
  // room = { code, mode, np, seats: [{ kind: 'host'|'peer'|'bot'|'open', name, title, color, lvl }] }
  const R = DM.Online = {
    role: '',            // '' | 'host' | 'guest'
    room: null,
    status: '',          // messaggio per il menu (errori, "collegamento…")
    conns: {},           // host: peer → conn (con il posto)
    hostConn: null,      // ospite: il collegamento con il capo
    seat: -1,            // il mio posto
    subs: [],
    on(f) { this.subs.push(f); },
    changed() { this.subs.forEach(f => { try { f(); } catch (e) { /* niente */ } }); },
    me() {
      const p = DM.Profiles && DM.Profiles.me();
      return { name: p ? p.name : 'Giocatore', code: p && DM.Profiles.code ? DM.Profiles.code() : '' };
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
          this.room = { code, mode: 'normale', np: 2, seats: [{ kind: 'host', name: me.code ? me.name : 'Giocatore 1', title: this.whoFrom(me).title }, { kind: 'open' }] };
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
        const i = this.room.seats.findIndex((s, k) => k < this.room.np && s.kind === 'open');
        if (i < 0) { c.send({ t: 'no', why: 'piena' }); return; }
        const w = this.whoFrom(m);
        this.room.seats[i] = { kind: 'peer', name: w.code ? w.name : 'Giocatore ' + (i + 1), title: w.title, peer: c.peer };   // senza profilo: "Giocatore 2"…
        this.conns[c.peer] = { c, seat: i, code: w.code };
        c.send({ t: 'yes', seat: i });
        this.share();
      }
      if (m.t === 'bye') this.gone(c);
    },
    gone(c) {
      const k = this.conns[c.peer];
      if (!k || !this.room) return;
      delete this.conns[c.peer];
      if (this.room.seats[k.seat] && this.room.seats[k.seat].peer === c.peer) this.room.seats[k.seat] = { kind: 'open' };
      this.share();
    },
    // manda a tutti la stanza (senza i dati interni)
    share() {
      const pub = { code: this.room.code, mode: this.room.mode, np: this.room.np, seats: this.room.seats.slice(0, this.room.np).map(s => ({ kind: s.kind, name: s.name || '', title: s.title || '', lvl: s.lvl || '' })) };
      Object.values(this.conns).forEach(k => k.c.send({ t: 'room', room: pub, seat: k.seat }));
      this.changed();
    },
    // il capo cambia la stanza
    setNp(n) {
      if (this.role !== 'host') return;
      n = Math.max(2, Math.min(6, +n));
      // chi è già dentro non perde il posto: si scende solo fin dove ci sono persone
      const last = Math.max(1, ...this.room.seats.map((s, i) => s.kind === 'peer' ? i : 0));
      this.room.np = Math.max(n, last + 1);
      while (this.room.seats.length < this.room.np) this.room.seats.push({ kind: 'open' });
      this.share();
    },
    setSeat(i, kind, lvl) {
      if (this.role !== 'host' || i <= 0 || i >= this.room.np) return;
      const s = this.room.seats[i];
      if (s.kind === 'peer') return;   // le persone collegate non si cambiano
      this.room.seats[i] = kind === 'bot' ? { kind: 'bot', name: DM.BOT_NAMES ? DM.BOT_NAMES[i] : 'Bot', lvl: DM.BOT_LEVELS && DM.BOT_LEVELS[lvl] ? lvl : 'normale' } : { kind: 'open' };
      this.share();
    },
    setMode(m) { if (this.role === 'host') { this.room.mode = m === 'classico' && DM.Secrets && DM.Secrets.hasOrig() ? 'classico' : 'normale'; this.share(); } },

    // ---- ospite: entra con il codice ----
    async join(code) {
      this.leave();
      code = DM.cleanCode(code);
      if (code.length !== 4) { this.status = 'Il codice ha 4 lettere o numeri.'; this.changed(); return false; }
      this.role = 'guest'; this.status = 'Mi collego alla stanza ' + code + '…'; this.changed();
      let c;
      try { c = await net().join(PREFIX + code); } catch (e) {
        this.role = ''; this.status = e.message === 'nolib' ? 'Non riesco a caricare il multiplayer: serve internet.' : /peer-unavailable|timeout/.test(e.message) ? 'Stanza ' + code + ' non trovata: controlla il codice (e che chi l’ha creata abbia il gioco aperto).' : 'Non riesco a collegarmi: controlla la connessione a internet.';
        this.changed(); return false;
      }
      this.hostConn = c;
      c.onData(m => this.fromHost(m));
      c.onClose(() => { if (this.role === 'guest') { this.role = ''; this.room = null; this.status = 'La stanza è stata chiusa (o si è perso il collegamento).'; this.changed(); } });
      const me = this.me();
      c.send({ t: 'hi', name: me.name, code: me.code, ver: DM.VERSION || '' });
      return true;
    },
    fromHost(m) {
      if (!m || typeof m !== 'object' || this.role !== 'guest') return;
      if (m.t === 'no') { this.status = m.why === 'ver' ? 'Tu e chi ha creato la stanza avete versioni diverse del gioco: chiudete e riaprite il gioco tutti e due (Impostazioni → Versione).' : 'La stanza è piena.'; this.role = ''; this.room = null; this.hostConn.close(); this.hostConn = null; this.changed(); return; }
      if (m.t === 'yes') { this.seat = m.seat; this.status = ''; }
      if (m.t === 'room' && m.room) { this.room = m.room; this.seat = m.seat; this.status = ''; }
      this.changed();
    },

    // ---- uscire (capo: la stanza si chiude) ----
    leave() {
      if (this.role === 'guest' && this.hostConn) { this.hostConn.send({ t: 'bye' }); this.hostConn.close(); }
      if (this.role === 'host') Object.values(this.conns).forEach(k => k.c.close());
      this.role = ''; this.room = null; this.conns = {}; this.hostConn = null; this.seat = -1;
      PeerNet.stop(); BcNet.stop();
    },
    esc
  };
  addEventListener('pagehide', () => { if (R.role) R.leave(); });
})(globalThis.DM = globalThis.DM || {});
