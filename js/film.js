// Damamondo – il film della partita: di chi era la terra, turno per turno. Si rivede nella schermata finale (js/finale.js).
// Sta a parte dalla partita e dai salvataggi (solo in questo telefono): le regole, i file e l'online non cambiano.
// Di ogni turno si tengono solo le caselle cambiate: una partita intera pesa poche decine di KB. Nessun disegno qui.
(function (DM) {
  'use strict';
  const KEY = 'damamondo-film', MAX = 240;   // oltre 240 turni se ne uniscono due a due: il film resta lungo uguale
  const store = {
    read() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } },
    write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* niente posto: niente film, la partita non c'entra */ } }
  };
  const idOf = G => [G.seed, G.np, G.nid || 0, G.terr.length].join(':');
  let cur = null;   // { slot, id, f: turni, base: la terra prima dell'ultimo turno, last: la terra adesso }

  // le caselle cambiate: «quante saltarne . quante sono . di chi» (numeri in base 36; di chi: 0 = di nessuno)
  function diff(a, b) {
    const out = []; let end = 0;
    for (let i = 0; i < b.length; i++) {
      if (a[i] === b[i]) continue;
      let n = 1; while (i + n < b.length && b[i + n] === b[i] && a[i + n] !== b[i + n]) n++;
      out.push((i - end).toString(36) + '.' + n.toString(36) + '.' + (b[i] + 1).toString(36));
      end = i + n; i = end - 1;
    }
    return out.join(',');
  }
  function apply(own, d) {
    d.split(';').forEach(part => {   // «;» divide i turni uniti
      let i = 0;
      if (part) part.split(',').forEach(t => { const q = t.split('.'), n = parseInt(q[1], 36), o = parseInt(q[2], 36) - 1; i += parseInt(q[0], 36); own.fill(o, i, i + n); i += n; });
    });
    return own;
  }
  const empty = n => new Int8Array(n).fill(-1);
  const land = (f, n) => f.reduce((own, t) => apply(own, t.d), empty(n));
  // le Capitali e le Città: [Capitale o no, x, y, di chi]
  const places = G => JSON.stringify(G.sites.filter(s => s.o >= 0 && (s.k === 'cap' || s.k === 'citta')).map(s => [s.k === 'cap' ? 1 : 0, Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10, s.o]));

  function open(G, slot) {
    const id = idOf(G);
    if (cur && cur.slot === slot && cur.id === id) return cur;
    const old = store.read()[slot], f = old && old.id === id && Array.isArray(old.f) ? old.f : [];
    cur = { slot, id, f, base: land(f.slice(0, -1), G.terr.length), last: land(f, G.terr.length) };
    return cur;
  }
  function thin(f) {
    const out = [];
    for (let i = 0; i < f.length; i += 2) { const a = f[i], b = f[i + 1]; out.push(b ? { r: b.r, p: b.p, d: a.d + ';' + b.d, s: b.s || a.s } : a); if (!out[out.length - 1].s) delete out[out.length - 1].s; }
    return out;
  }

  DM.Film = {
    MAX, diff, apply, thin,
    // a ogni mossa: aggiorna il turno in corso, o ne comincia uno nuovo
    note(G, slot) {
      if (!slot || !G || G.bat || G.tut || !G.map || G.map.custom || (G.phase !== 'play' && G.phase !== 'over')) return;
      const C = open(G, slot), over = G.phase === 'over';
      // partita riaperta da un punto più indietro (un file, «Annulla»): i turni dopo non valgono più
      let cut = C.f.length;
      while (cut && C.f[cut - 1].r > G.round) cut--;
      if (cut < C.f.length) { C.f.length = cut; C.base = land(C.f.slice(0, -1), G.terr.length); C.last = land(C.f, G.terr.length); }
      let t = C.f[C.f.length - 1];
      const fresh = !t || t.r !== G.round || (t.p !== G.p && !over);
      if (fresh) { C.base = C.last.slice(); t = { r: G.round, p: G.p, d: '' }; C.f.push(t); }
      t.d = diff(C.base, G.terr); C.last = Int8Array.from(G.terr);
      const s = places(G); let was = null;
      for (let i = C.f.length - 2; i >= 0 && was === null; i--) if (C.f[i].s) was = C.f[i].s;
      if (s !== was) t.s = s; else delete t.s;
      if (C.f.length > MAX) { C.f = thin(C.f); C.base = land(C.f.slice(0, -1), G.terr.length); }
      if (fresh || over) this.save();
    },
    save() {
      if (!cur) return;
      const o = store.read(), ids = DM.Slots ? DM.Slots.list().map(s => s.id) : null;
      if (ids) Object.keys(o).forEach(k => { if (k !== 'online' && k !== cur.slot && !ids.includes(k)) delete o[k]; });   // le partite eliminate
      o[cur.slot] = { id: cur.id, f: cur.f }; store.write(o);
    },
    clear() { cur = null; store.write({}); },
    drop(slot) { if (cur && cur.slot === slot) cur = null; const o = store.read(); if (o[slot]) { delete o[slot]; store.write(o); } },
    // i turni da rivedere: { r: giro, own: di chi è ogni casella, sites, falls: le Capitali cadute in quel turno }
    frames(G, slot) {
      if (!slot || !G || G.bat) return [];
      const own = empty(G.terr.length), out = []; let sites = [];
      open(G, slot).f.forEach(t => {
        apply(own, t.d);
        const next = t.s ? JSON.parse(t.s) : sites;
        const falls = next === sites ? [] : sites.filter(a => a[0] && !next.some(b => b[1] === a[1] && b[2] === a[2] && b[3] === a[3]));
        sites = next; out.push({ r: t.r, own: own.slice(), sites, falls });
      });
      return out;
    }
  };
})(globalThis.DM = globalThis.DM || {});
