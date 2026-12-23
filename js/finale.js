// Damamondo – la schermata di fine partita: la festa, il film della partita (js/film.js), la classifica e la foto da mandare.
// Racconta e basta: non cambia la partita. Con le animazioni spente è tutto fermo, e il film parte solo se lo tocchi.
(function (DM) {
  'use strict';
  const $ = id => document.getElementById(id), LINK = 'leoj0i.github.io/Damamondo';
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n1 = (n, uno, tanti) => DM.fmtN(n) + ' ' + (n === 1 ? uno : tanti);
  const calm = () => !DM.Prefs.get('anim') || (globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let S = null;   // la schermata aperta: { G, o: opzioni, film, stop: fermare le animazioni, … }

  // ---- chi ha vinto e la classifica ----
  const winnersOf = G => (G.bat && G.bat.draw) || (G.winners && G.winners.length ? G.winners : [G.winner]);
  function title(G) {
    const w = winnersOf(G);
    if (G.zb) return ['🧟', 'Gli zombi hanno vinto'];
    if (G.bat && G.bat.draw) return ['🤝', 'Pareggio!'];
    if (w.length > 1) return ['🏆', 'Ha vinto l’alleanza!'];
    const n = G.names[G.winner], H = G.bat && G.bat.hist && DM.histOf(G);
    if (H) return ['🏆', (H.sides.some(s => s.name === n) ? (/^[AEIOU]/.test(n) ? 'Gli ' : 'I ') : '') + n + ' hanno vinto!'];   // «I Persiani», «Gli Alleati»
    return ['🏆', n + ' ha vinto!'];
  }
  // prima chi ha vinto, poi chi ha più terra (in Battaglia: chi ha più truppe in campo); in fondo chi è stato eliminato
  function table(G) {
    const area = new Array(G.np).fill(0), w = winnersOf(G);
    for (let i = 0; i < G.terr.length; i++) if (G.terr[i] >= 0) area[G.terr[i]]++;
    return G.names.slice(0, G.np).map((name, o) => ({ o, name, win: w.includes(o), out: !!(G.players[o] && G.players[o].out), terr: Math.round(area[o] / (DM.TR * DM.TR)),
      sites: DM.sitesOf(G, o).length, money: G.bat ? 0 : DM.moneyOf(G, o), troops: G.units.filter(u => u.o === o).length, points: G.bat ? DM.battleValue(G, o, true) : 0 }))
      .sort((a, b) => b.win - a.win || a.out - b.out || (G.bat ? b.points - a.points : b.terr - a.terr || b.sites - a.sites) || a.o - b.o);
  }
  const facts = (G, q) => (q.out && !q.sites && !q.troops ? 'eliminato' : G.bat ? `${n1(q.troops, 'truppa', 'truppe')} in campo · ${n1(q.points, 'punto', 'punti')}` :
    `${DM.fmtN(q.terr)} cm² · ${n1(q.sites, 'edificio', 'edifici')} · ${DM.fmtN(q.money)} soldi`);
  const sub = G => `${n1(G.round, 'giro', 'giri')} · ${n1(G.np, 'giocatore', 'giocatori')}`;

  // ---- la mappa in piccolo: terra, territori (anche a metà tra un turno e l'altro), Capitali e Città ----
  const grid = () => [Math.round(DM.W * DM.TR), Math.round(DM.H * DM.TR)];
  function tint(own) {
    const [w, h] = grid(), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), im = g.createImageData(w, h), px = new Uint32Array(im.data.buffer);
    const col = DM.PLAYER_COLORS.map(x => { const v = parseInt(x.slice(1), 16), n = (v & 255) << 16 | (v & 0xff00) | v >> 16; return [(135 << 24 | n) >>> 0, (235 << 24 | n) >>> 0]; });
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const o = own[i]; if (o < 0 || !col[o]) continue;
      px[i] = col[o][(x && own[i - 1] !== o) || (x < w - 1 && own[i + 1] !== o) || (y && own[i - w] !== o) || (y < h - 1 && own[i + w] !== o) ? 1 : 0];
    }
    g.putImageData(im, 0, 0); return c;
  }
  function marks(g, W, sites) {
    const k = W / DM.W, u = W / 360;
    sites.forEach(([cap, x, y, o]) => {
      const r = (cap ? 11 : 4) * u; g.beginPath();
      if (cap) for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; g.lineTo(x * k + Math.cos(a) * q, y * k + Math.sin(a) * q); }
      else g.rect(x * k - r, y * k - r, r * 2, r * 2);
      g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3.4 * u; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = DM.PLAYER_COLORS[o] || '#888'; g.fill();
    });
  }
  function units(g, W, G) {   // in Battaglia al posto dei territori ci sono le truppe rimaste
    const k = W / DM.W, u = W / 360;
    G.units.forEach(t => { if (t.carried) return; g.beginPath(); g.arc(t.x * k, t.y * k, 4 * u, 0, 7); g.fillStyle = DM.PLAYER_COLORS[t.o] || '#888'; g.fill(); g.lineWidth = 1.4 * u; g.strokeStyle = '#fff'; g.stroke(); });
  }
  const places = G => G.sites.filter(s => s.o >= 0 && (s.k === 'cap' || s.k === 'citta')).map(s => [s.k === 'cap' ? 1 : 0, s.x, s.y, s.o]);
  function paintMap(g, W, H, G, base) {
    g.imageSmoothingQuality = 'high'; g.drawImage(base || DM.mapImage(G.map), 0, 0, W, H);
    if (G.bat) { units(g, W, G); return; }
    g.drawImage(DM.territoryImage(G, 125), 0, 0, W, H); marks(g, W, places(G));
  }

  // ---- il film ----
  const label = (G, r) => (G.zb ? 'Ondata ' : 'Giro ') + r;
  function still() {   // la mappa com'è adesso
    const { G, cv } = S; paintMap(cv.getContext('2d'), cv.width, cv.height, G, S.base);
  }
  function play() {
    if (S.film.length < 4) return;
    cancelAnimationFrame(S.raf); clearTimeout(S.wait); S.box.className = 'fin-map on';
    const { G, film, cv, base } = S, g = cv.getContext('2d'), W = cv.width, H = cv.height, one = Math.max(45, Math.min(420, Math.max(5000, Math.min(13000, film.length * 150)) / film.length));
    const t0 = performance.now(); let at = -1, a = null, b = null, fall = null;
    const step = t => {
      if (!S || S.cv !== cv) return;
      const q = (t - t0) / one, i = Math.min(film.length - 1, Math.max(0, Math.floor(q))), mix = Math.min(1, Math.max(0, q - i));
      if (i !== at) {
        a = i === at + 1 && b ? b : tint(film[Math.max(0, i - 1)].own); b = tint(film[i].own); at = i;
        S.lab.textContent = label(G, film[i].r);
        if (film[i].falls.length) { const x = film[i].falls[0]; fall = { x, t }; S.note.innerHTML = `💥 Cade la Capitale di <b>${esc(G.names[x[3]])}</b>`; S.note.hidden = false; }
      }
      g.drawImage(base, 0, 0, W, H);
      g.globalAlpha = 1 - mix; g.drawImage(a, 0, 0, W, H); g.globalAlpha = mix; g.drawImage(b, 0, 0, W, H); g.globalAlpha = 1;
      marks(g, W, film[i].sites);
      if (fall) {   // un cerchio che si allarga dov'era la Capitale
        const z = (t - fall.t) / 900, k = W / DM.W;
        if (z < 1) { g.beginPath(); g.arc(fall.x[1] * k, fall.x[2] * k, (8 + 46 * z) * W / 360, 0, 7); g.lineWidth = 7 * (1 - z) * W / 360; g.strokeStyle = '#ffd268'; g.stroke(); }
        if (t - fall.t > 2200) { fall = null; S.note.hidden = true; }
      }
      S.bar.style.width = Math.min(100, q / film.length * 100) + '%';
      if (q < film.length || fall) S.raf = requestAnimationFrame(step); else rest();
    };
    S.raf = requestAnimationFrame(step);
  }
  function rest() { cancelAnimationFrame(S.raf); still(); S.note.hidden = true; S.box.className = 'fin-map' + (S.film.length < 4 ? ' none' : ''); }

  // ---- i coriandoli: del colore di chi ha vinto, oro e bianco ----
  function confetti(cv, cols) {
    const W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'), all = cols.concat(cols, ['#f6b62f', '#fff', '#ffd268']), P = [];
    for (let i = 0; i < 130; i++) P.push({ x: Math.random() * W, y: -20 - Math.random() * H * .9, v: 150 + Math.random() * 170, w: 6 + Math.random() * 7, a: Math.random() * 7, s: 2 + Math.random() * 5, d: 14 + Math.random() * 26, c: all[i % all.length] });
    const t0 = performance.now(); let raf = 0;
    const step = t => {
      const s = (t - t0) / 1000; g.clearRect(0, 0, W, H); let alive = false;
      P.forEach(p => {
        const y = p.y + p.v * s; if (y > H + 20) return; alive = true;
        g.save(); g.translate(p.x + Math.sin(s * 1.8 + p.a) * p.d, y); g.rotate(p.a + s * p.s * .6); g.scale(1, Math.cos(s * p.s + p.a)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.w * .3, p.w, p.w * .6); g.restore();
      });
      if (alive) raf = requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); g.clearRect(0, 0, W, H); };
  }

  // ---- la foto da mandare agli amici ----
  function fit(g, text, size, max) { do { g.font = `${size}px "Changa One", system-ui, sans-serif`; size -= 2; } while (g.measureText(text).width > max && size > 20); }
  async function photo(G, extra) {
    try { await document.fonts.load('60px "Changa One"'); } catch (e) { /* si scrive col carattere del telefono */ }
    const rows = G.zb ? [] : table(G).slice(0, 8), W = 1080, mw = 1000, mh = Math.round(mw * DM.H / DM.W), top = 356, two = rows.length > 3, lines = two ? Math.ceil(rows.length / 2) : rows.length;
    const H = top + mh + 44 + lines * 84 + 108, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2f6aa5'); bg.addColorStop(1, '#0c2c4c'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const col = G.zb ? '#56803a' : DM.PLAYER_COLORS[winnersOf(G)[0]] || '#f6b62f', gl = g.createRadialGradient(W / 2, 200, 40, W / 2, 200, 620); gl.addColorStop(0, col + 'cc'); gl.addColorStop(1, col + '00'); g.fillStyle = gl; g.fillRect(0, 0, W, top + 300);
    const box = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const raised = (t, x, y, d) => { g.fillStyle = '#b06f0a'; g.fillText(t, x, y + d * 1.5); g.fillStyle = '#f6b62f'; g.fillText(t, x, y + d); g.fillStyle = '#fff'; g.fillText(t, x, y); };
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    fit(g, 'DAMAMONDO', 60, 700); raised('DAMAMONDO', W / 2, 92, 5);
    const [ico, t] = title(G); fit(g, `${ico} ${t}`, 112, 1000); raised(`${ico} ${t}`, W / 2, 226, 8);
    g.font = '600 36px system-ui, sans-serif'; g.fillStyle = '#dbe9f6'; g.fillText(extra || sub(G), W / 2, 306);
    g.save(); box(40, top, mw, mh, 34); g.clip(); g.translate(40, top); paintMap(g, mw, mh, G); g.restore();
    box(40, top, mw, mh, 34); g.lineWidth = 10; g.strokeStyle = '#fff'; g.stroke();
    rows.forEach((q, i) => {
      const cw = two ? 490 : 1000, x = 40 + (two ? (i % 2) * 510 : 0), y = top + mh + 44 + (two ? i >> 1 : i) * 84;
      box(x, y, cw, 70, 20); g.fillStyle = q.win ? 'rgba(246,182,47,.28)' : 'rgba(255,255,255,.13)'; g.fill();
      g.beginPath(); g.arc(x + 42, y + 35, 17, 0, 7); g.fillStyle = DM.PLAYER_COLORS[q.o] || '#888'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke();
      const right = q.out && !q.sites && !q.troops ? 'eliminato' : G.bat ? n1(q.troops, 'truppa', 'truppe') : DM.fmtN(q.terr) + ' cm²';
      g.textAlign = 'right'; g.font = '600 30px system-ui, sans-serif'; g.fillStyle = '#dbe9f6'; g.fillText(right, x + cw - 24, y + 46); const rw = g.measureText(right).width;
      g.textAlign = 'left'; fit(g, q.name, 40, cw - 120 - rw); g.fillStyle = '#fff'; g.fillText(q.name, x + 76, y + 48);
    });
    g.textAlign = 'center'; g.font = '600 34px system-ui, sans-serif'; g.fillStyle = '#ffd268'; g.fillText('Gioca anche tu: ' + LINK, W / 2, H - 42);
    return new Promise(r => c.toBlob(r, 'image/jpeg', .9));
  }
  async function send() {
    const mine = S, G = S.G, say = t => { if (S === mine) S.say.textContent = t; };
    const blob = await (S.pic || (S.pic = photo(G, S.o.extra)));
    if (!blob) { S && (S.pic = null); return say('La foto non è riuscita: riprova.'); }
    const file = globalThis.File ? new File([blob], 'damamondo-finale.jpg', { type: 'image/jpeg' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Damamondo', text: title(G)[1] }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }   // hai chiuso il menu di condivisione; se invece non va, si scarica
    }
    const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = 'damamondo-finale.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    say('Foto scaricata.');
  }

  // ---- la schermata ----
  function build() {
    let el = $('finale'); if (el) return el;
    el = document.createElement('div'); el.id = 'finale'; el.className = 'finale'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'finTitle');
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-fin]'); if (!t || !S) return;
      const o = S.o, a = t.dataset.fin;
      if (a === 'film') play();
      else if (a === 'foto') send();
      else if (a === 'storia' || a === 'classifiche') o[a]();   // si aprono sopra: chiudendole si torna qui
      else { close(); if (a === 'menu') o.menu(); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && S && $('story').hidden) close(); }, true);
    return el;
  }
  // o: { slot, menu, storia, classifiche: cosa fanno i pulsanti, extra: una riga in più, real: la storia vera, sound }
  function open(G, o) {
    close();
    const el = build(), w = winnersOf(G), quiet = calm(), [ico, t] = title(G), rows = G.zb ? [] : table(G), best = Math.max(1, ...rows.map(q => (G.bat ? q.points : q.terr)));
    el.className = 'finale' + (G.zb ? ' lost' : '') + (quiet ? ' still' : ''); el.style.setProperty('--c', DM.PLAYER_COLORS[w[0]] || '#f6b62f');
    el.innerHTML = `<canvas class="conf" aria-hidden="true"></canvas><div class="fin-in">
      <div class="fin-top"><span aria-hidden="true">${ico}</span><h2 id="finTitle" tabindex="-1">${esc(t)}</h2><p>${w.length > 1 ? w.map(q => esc(G.names[q])).join(', ') + ' · ' : ''}${o.extra || sub(G)}</p></div>
      <div class="fin-map"><div class="fin-win"><canvas role="img" aria-label="La mappa alla fine della partita"></canvas></div><p class="fin-note" hidden></p>
        <div class="fin-bar"><b></b><i><span></span></i><button type="button" data-fin="film">▶ Rivedi la partita</button></div></div>
      ${rows.length ? `<ol class="fin-list">${rows.map((q, i) => `<li class="${q.win ? 'first' : ''}${q.out ? ' out' : ''}" style="--c:${DM.PLAYER_COLORS[q.o]};--i:${i}"><em>${q.win ? (G.bat && G.bat.draw ? '🤝' : '🏆') : i + 1}</em><div><b>${esc(q.name)}</b><small>${facts(G, q)}</small>${q.out ? '' : `<i><span style="width:${Math.round((G.bat ? q.points : q.terr) / best * 100)}%"></span></i>`}</div></li>`).join('')}</ol>` : ''}
      ${o.real ? `<div class="fin-real"><b>📜 La storia vera</b><p>${o.real}</p></div>` : ''}
      ${o.storia || o.classifiche ? `<div class="fin-more">${o.storia ? '<button type="button" data-fin="storia">📜 Leggi la storia della partita</button>' : ''}${o.classifiche ? '<button type="button" data-fin="classifiche">🏆 Classifiche</button>' : ''}</div>` : ''}
      </div><div class="fin-foot"><p role="status"></p><div><button type="button" data-fin="mappa">🗺️ Mappa</button><button type="button" data-fin="foto">📸 Foto</button><button type="button" class="go" data-fin="menu">Torna al menu</button></div></div>`;
    const q = s => el.querySelector(s), cv = q('.fin-win canvas'), win = q('.fin-win');
    S = { G, o, cv, film: DM.Film ? DM.Film.frames(G, o.slot) : [], box: q('.fin-map'), bar: q('.fin-bar span'), lab: q('.fin-bar b'), note: q('.fin-note'), say: q('.fin-foot p'), raf: 0, stop: null, pic: null, wait: 0 };
    el.hidden = false; document.body.classList.add('infinale'); $('game').inert = true; if (DM.announce && DM.announce.hush) DM.announce.hush();
    const W = Math.round(Math.min(900, win.clientWidth * Math.min(2, devicePixelRatio || 1))), H = Math.round(W * DM.H / DM.W);
    cv.width = W; cv.height = H; win.style.aspectRatio = DM.W + ' / ' + DM.H;
    const base = S.base = document.createElement('canvas'); base.width = W; base.height = H; const bg = base.getContext('2d'); bg.imageSmoothingQuality = 'high'; bg.drawImage(DM.mapImage(G.map), 0, 0, W, H);
    rest();
    const home = DM.capitalOf(G, w[0]);   // si parte da vicino, sulla Capitale di chi ha vinto, e ci si allontana fino a vedere tutto
    cv.style.transformOrigin = home ? `${home.x / DM.W * 100}% ${home.y / DM.H * 100}%` : '50% 50%';
    q('#finTitle').focus({ preventScroll: true });
    if (o.sound && DM.Sfx) DM.Sfx.play(o.sound);
    const mine = S;
    if (!quiet) {
      if (!G.zb) S.stop = confetti(q('.conf'), w.map(i => DM.PLAYER_COLORS[i]));
      if (S.film.length >= 4) S.wait = setTimeout(() => { if (S === mine) play(); }, 2300);
    }
    setTimeout(() => { if (S === mine && !S.pic) S.pic = photo(G, o.extra); }, quiet ? 300 : 1900);   // pronta prima che serva: il menu di condivisione vuole una risposta subito
  }
  function close() {
    if (!S) return;
    cancelAnimationFrame(S.raf); clearTimeout(S.wait); if (S.stop) S.stop(); S = null;
    const el = $('finale'); el.hidden = true; el.innerHTML = ''; document.body.classList.remove('infinale'); $('game').inert = false;
  }

  DM.Finale = { open, close, table, title, photo, get shown() { return !!S; } };
})(globalThis.DM = globalThis.DM || {});
