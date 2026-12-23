// Damamondo – il ritratto delle partite salvate: la mappa in piccolo, con i territori, le Capitali e le Città.
// Si vede in Gioca → Locale. Sta a parte dai salvataggi: se il telefono non ha posto si perde il ritratto, mai la partita.
(function (DM) {
  'use strict';
  const KEY = 'damamondo-ritratti', W = 236, H = 165, EVERY = 20000;
  const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const write = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* niente posto: niente ritratto */ } };
  let last = { slot: null, t: 0 };

  function paint(G) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), k = W / DM.W, dy = (H - DM.H * k) / 2;
    g.fillStyle = '#4a86c5'; g.fillRect(0, 0, W, H);
    g.imageSmoothingQuality = 'high';
    g.drawImage(DM.mapImage(G.map), 0, dy, W, DM.H * k);
    g.drawImage(DM.territoryImage(G, 120), 0, dy, W, DM.H * k);
    (G.sites || []).forEach(s => {
      if (!(s.o >= 0) || (s.k !== 'cap' && s.k !== 'citta')) return;
      const x = s.x * k, y = s.y * k + dy, r = s.k === 'cap' ? 9 : 4;
      g.beginPath();
      if (s.k === 'cap') for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      else g.rect(x - r, y - r, r * 2, r * 2);
      g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = DM.PLAYER_COLORS[s.o] || '#888'; g.fill();
    });
    return c.toDataURL('image/jpeg', .74);
  }

  DM.MiniMap = {
    get: slot => read()[slot] || '',
    // a ogni salvataggio, ma non più di una volta ogni 20 secondi (now: subito, quando si esce)
    shot(G, slot, now) {
      if (!slot || !G || !G.map || G.map.custom || (!now && last.slot === slot && Date.now() - last.t < EVERY)) return;
      last = { slot, t: Date.now() };
      try {
        const o = read(), ids = DM.Slots.list().map(s => s.id);
        Object.keys(o).forEach(id => { if (!ids.includes(id)) delete o[id]; });   // le partite eliminate
        o[slot] = paint(G); write(o);
      } catch (e) { /* il ritratto non è mai un motivo per fermarsi */ }
    },
    drop(slot) { const o = read(); if (o[slot]) { delete o[slot]; write(o); } }
  };
})(globalThis.DM = globalThis.DM || {});
