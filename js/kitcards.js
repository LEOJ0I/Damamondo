// Damamondo – la scelta del kit a inizio partita: cinque riquadri col disegno e, sotto, la scheda del kit toccato.
// Solo aspetto: il kit si sceglie sempre con DM.chooseKit (il pulsante «Scegli …» ha data-act="kit", come prima).
// Il disegno: la città nello stile del kit (tende, miniera, mercato, case lunghe, torre) e, nel tondo, una sua truppa.
(function (DM) {
  'use strict';
  const LOOK = {   // per nome del kit: lo stile dei disegni, il colore di fondo, la frase; pick: la truppa nel tondo nelle epoche antiche
    'Tribù': { st: 'tribu', bg: '#f3e6c8', art: 'drawTribeVillage', pick: ['L', 'S'], line: 'Si allarga in fretta: tanti accampamenti e porti.' },
    'Minatori': { st: 'miniera', bg: '#e6e1da', art: 'drawMineTown', pick: ['F', 'R'], line: 'Pochi soldi, ma 5 miniere e un po’ di ogni materiale.' },
    'Mercanti': { st: 'mercanti', bg: '#f6e3c4', art: 'drawMarket', pick: ['N'], line: 'Il più ricco: tanti soldi e una Città già pronta.' },
    'Navigatori': { st: 'vichingo', bg: '#d8e6f0', art: 'drawLonghouses', pick: ['K'], line: 'Gli esploratori: una nave che porta tanto e arriva lontano, su altre isole.' },
    'Maghi': { st: 'maghi', bg: '#e4def0', art: 'drawMageTower', pick: ['M', 'F', 'R'], line: 'Pozioni pronte e il minerale delle miniere a scelta.' }
  };
  DM.kitLook = k => LOOK[k.name] || null;
  // il plurale dei nomi delle truppe (la prima parola: «Cavaliere in armatura» → «Cavalieri in armatura»)
  const plural = name => name.replace(/^(\S+)/, w => /[gc]o$/.test(w) && w !== 'Elicottero' ? w.slice(0, -1) + 'hi' : /io$/.test(w) ? w.slice(0, -1) : /[eo]$/.test(w) ? w.slice(0, -1) + 'i' : /a$/.test(w) ? w.slice(0, -1) + 'e' : w);
  const many = (n, name) => n + ' ' + (n === 1 ? name : plural(name));
  const ICON = { S: '🪖', N: '⛵', E: '🚁' };
  // le cose con cui si comincia, come pastiglie con l'icona
  DM.kitChips = function (k) {
    const troops = DM.TROOP_KEYS.split('').filter(t => t !== 'C' && k[t] > 0).map(t => [ICON[t] || (DM.TROOPS[t].kind === 'sea' ? '⛵' : '⚔️'), many(k[t], DM.trName(t))]);
    return [['💰', DM.fmtN(k.money) + ' soldi']].concat(troops, [
      k.acc && ['⛺', many(k.acc, 'Accampamento')], k.citta && ['🏘️', many(k.citta, 'Città')], k.porto && ['⚓', many(k.porto, 'Porto')],
      k.min && ['⛏️', many(k.min, 'Miniera')], k.aer && ['🛫', many(k.aer, 'Aeroporto')], k.ponte1 && ['🌉', many(k.ponte1, 'Ponte')],
      k.materials && ['💎', '1 di ogni materiale'], k.potions && ['🧪', '2 pozioni per tipo']].filter(Boolean));
  };
  // l'HTML: i riquadri (data-act="kitsel"), la scheda, il pulsante per scegliere
  DM.kitCardsHTML = function (sel, title, all) {
    const K = DM.KITS, k = K[sel], L = DM.kitLook(k) || {};
    return `<div class="kitpick"><h3>${title}</h3><p class="sub">Ogni kit è un modo diverso di cominciare.</p><div class="kgrid">` +
      K.map((q, i) => `<button type="button" class="kt${i === sel ? ' on' : ''}" data-act="kitsel" data-arg="${i}" aria-pressed="${i === sel}"><canvas class="kitart" data-k="${i}" width="156" height="156"></canvas><b>${q.name}</b>${i === sel ? '<i class="ok">✓</i>' : ''}</button>`).join('') +
      `</div><div class="kdet"><b>${k.name}</b>${L.line ? `<span>${L.line}</span>` : ''}<div class="ch">${DM.kitChips(k).map(([e, t]) => `<em>${e} ${t}</em>`).join('')}</div></div>` +
      `<small class="all">${all}</small><button type="button" class="go kgo" data-act="kit" data-arg="${sel}">Scegli ${k.name}</button></div>`;
  };
  // i disegni nei riquadri (dopo aver messo l'HTML)
  DM.kitCardsDraw = function (root, col) {
    root.querySelectorAll('canvas.kitart').forEach(cv => {
      const k = DM.KITS[+cv.dataset.k], L = DM.kitLook(k), c = cv.getContext('2d');
      c.clearRect(0, 0, 156, 156);
      c.fillStyle = L ? L.bg : '#e9eef2'; c.fillRect(0, 0, 156, 156);
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(70, 120, 66, 22, 0, 0, 7); c.fill();
      if (L && DM[L.art]) { c.save(); try { DM[L.art](c, { x: 66, y: 74, o: 0 }, 118, col); } catch (e) { /* niente */ } c.restore(); }
      // la truppa nel tondo: nel mondo di oggi quella dello stile del kit; nelle epoche antiche la prima truppa del kit
      const old = DM.isOld && DM.isOld(), first = DM.TROOP_KEYS.split('').find(q => q !== 'C' && q !== 'N' && k[q] > 0) || 'N';
      const t = old ? ((L && L.pick || []).find(q => k[q] > 0) || first) : 'S';
      c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(122, 122, 28, 0, 7); c.fill(); c.stroke();
      if (DM.drawTroopIcon) DM.drawTroopIcon(c, t, 122, 122, 25, old || !L ? '' : L.st, col);
    });
  };
})(globalThis.DM = globalThis.DM || {});
