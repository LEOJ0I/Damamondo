// Damamondo – Tutorial "Impara a giocare": una partita guidata su una mappa sempre uguale, contro un bot che sta fermo.
// In alto il Generale spiega; una freccia grande (che saltella) indica cosa toccare, con un cerchio che pulsa.
// Si va avanti facendo davvero la mossa: ogni lezione ha una condizione "fatto" controllata dopo ogni azione.
// Le partite del tutorial non si salvano e non danno trofei, tranne "Allievo" quando lo finisci.
(function (DM) {
  'use strict';
  const $ = id => document.getElementById(id);
  const A = [28, 21], B = [40, 21];   // la tua Capitale (A) e quella nemica (B), in mezzo all'isola

  // La mappa del tutorial, fatta apposta: "l'Isola del Generale". Al centro una grande pianura (le due Capitali),
  // a nord le montagne con la cima innevata, un fiume che scende al mare, un lago con la palude, la giungla a sud-ovest,
  // il deserto a sud-est, la tundra a nord-est e la banchisa nel mare in alto a sinistra.
  // rumore morbido (sempre uguale): rende naturali coste e confini
  const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const sm = t => t * t * (3 - 2 * t);
  function vn(x, y) {
    const i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  const fbm = (x, y) => (vn(x, y) * 4 + vn(x * 2.1 + 5, y * 2.1 + 3) * 2 + vn(x * 4.3 + 9, y * 4.3 + 1)) / 7;
  function island(x0, y0) {
    // coordinate un po' "storte": i confini non sono più linee pulite
    const x = x0 + (fbm(x0 / 5, y0 / 5) - .5) * 4, y = y0 + (fbm(x0 / 5 + 40, y0 / 5 + 40) - .5) * 4;
    const dx = (x - 30) / 25, dy = (y - 21) / 16.5, th = Math.atan2(dy, dx);
    const edge = 1 + .06 * Math.sin(3 * th + 1) + .04 * Math.sin(5 * th + 2) + (fbm(x0 / 3, y0 / 3) - .5) * .28;
    const r = Math.hypot(dx, dy);
    // isolotti
    if (Math.hypot(x0 - 53, y0 - 36) < 1.8 + fbm(x0, y0) * 1.2 || Math.hypot(x0 - 6, y0 - 34) < 1.4 + fbm(x0 + 7, y0) * 1.2) return Math.hypot(x0 - 53, y0 - 36) < 3.5 ? 'D' : 'G';
    if (r > edge) return x0 < 9 + fbm(x0 / 2, y0 / 2) * 6 && y0 < 6 + fbm(x0 / 2 + 3, y0 / 2) * 5 ? 'I' : 'S';
    const ridge = 9 + 1.6 * Math.sin(x / 3.1) + (fbm(x / 2, 3) - .5) * 3;
    if (y < ridge) {
      const top = ridge - 2.2 - Math.abs(x - 31) * .13 - fbm(x / 1.5, y / 1.5) * 1.5;
      if (x > 23 && x < 39 && y < top) return x > 28.5 && x < 34 && y < top - 1.6 ? 'H' : 'A';
      return 'M';
    }
    if (Math.hypot(x0 - 47, y0 - 13) < 1.3 + fbm(x0, y0) * 1.5) return 'M';   // una collina isolata
    const rx = 20.5 + 1.8 * Math.sin(y0 / 2.6) + (fbm(3, y0 / 2) - .5) * 1.5;   // il fiume: dalle montagne al mare, a ovest della tua Capitale
    if (Math.abs(x0 - rx) < .3 + (y0 - ridge) * .01) return 'F';
    if (((x0 - 12.5) / 2.4) ** 2 + ((y0 - 17) / 1.6) ** 2 < .8 + fbm(x0, y0) * .5) return 'F';   // il lago
    if (((x - 12.5) / 4.4) ** 2 + ((y - 17.5) / 3.3) ** 2 < 1) return 'L';  // la palude attorno
    if (x < 16.5 && y > 23) return 'G';
    if (x > 45.5 && y > 21) return 'D';
    if (x > 44 && y < 17.5) return 'T';
    return 'P';
  }
  const ME = 0, BOT = 1;
  let G = null, step = 0, els = null, raf = 0, snap = {};

  // ---- aiutanti ----
  const ui = () => DM.ui;
  const cap = o => DM.capitalOf(G, o === undefined ? ME : o);
  const mine = (o = ME) => G.units.filter(u => u.o === o && !u.carried);
  const soldiers = () => mine().filter(u => u.t === 'S');
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const toward = (p, q, d) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) / L * d, p[1] + (q[1] - p[1]) / L * d]; };
  // un punto dove la truppa t può stare, vicino a (x, y)
  function spot(t, x, y, o) {
    for (let r = 0; r <= 2; r += .25) for (let a = 0; a < 12; a++) {
      const px = x + Math.cos(a * Math.PI / 6) * r, py = y + Math.sin(a * Math.PI / 6) * r;
      if (DM.canStand(G, t, px, py, o)) return [px, py];
      if (!r) break;
    }
    return [x, y];
  }
  const el = q => typeof q === 'string' ? document.querySelector(q) : q;
  const at = (x, y, r) => ({ x, y, r: r || .5 });
  const unitAt = u => u && G.units.includes(u) ? at(u.x, u.y, .45) : null;
  const siteAt = s => s && G.sites.includes(s) ? at(s.x, s.y, .7) : null;
  const sideOpen = () => !$('side').hidden;
  function closeSide() { $('side').hidden = true; }
  function enemyArmy() { return G.units.filter(u => u.o === BOT && u.tutBomb); }
  function mineSite() { return G.sites.find(s => s.o === ME && s.k === 'min'); }
  function cart() { return mine().find(u => u.t === 'C'); }
  // dove costruire la miniera: vicino alla Capitale, dove la miniera si può fare
  function mineSpot() {
    const c = cap();
    for (const r of [1.6, 2.2, 1.2, 2.8]) for (let a = 0; a < 16; a++) {
      const x = c.x + Math.cos(Math.PI + a * Math.PI / 8) * r, y = c.y + Math.sin(Math.PI + a * Math.PI / 8) * r;
      if (!DM.mineError(G, x, y)) return [x, y];
    }
    return [c.x - 1.6, c.y];
  }

  // ---- le lezioni ----
  // text: cosa dice il Generale; target(): dove punta la freccia (selettore, elemento o punto della mappa);
  // done(): lezione fatta; back(): torna indietro di una (es. hai deselezionato la truppa); enter(): prepara la lezione;
  // tools: pulsanti in basso che si possono usare; btn: la lezione va avanti con un pulsante nel fumetto
  const S = [
    { id: 'intro', btn: 'Iniziamo! ▶', text: () => `Ciao, sono il <b>Generale</b>! 🎖️ In pochi minuti ti insegno a giocare a Damamondo. Segui la <b>freccia</b>: ti indica cosa toccare.` },
    { id: 'kit', text: () => `Ogni giocatore comincia con un <b>kit</b>: soldi, truppe ed edifici. Ogni kit gioca in modo diverso. Per ora scegline uno qualsiasi!`,
      target: () => '#info [data-act=kit]', done: () => G.phase !== 'kit' },
    { id: 'cap', text: () => `Ora metti la tua <b>Capitale</b> ⭐: è il cuore del tuo regno. Se la perdi, perdi la partita! Tocca dentro il cerchio.`,
      enter: () => DM.focusMap(A[0], A[1]), target: () => at(A[0], A[1], 2.2), done: () => G.phase === 'play' },
    { id: 'res', text: () => `Le truppe partono dalla <b>Riserva</b>. Tocca <b>Riserva</b> e poi il <b>Soldato</b>.`,
      tools: 'spT', target: () => $('resSheet').hidden ? '#spT' : '#resSheet [data-res=S]', done: () => ui().spawn === 'S' || soldiers().length >= 3 },
    { id: 'deploy', text: () => `Tocca la mappa vicino alla Capitale per schierare i Soldati. Mettine 3! <b>(${Math.min(3, soldiers().length)}/3)</b>`,
      tools: 'spT', target: () => { const c = cap(); return at(c.x + 1.1, c.y + .4, .6); }, done: () => soldiers().length >= 3, back: () => ui().spawn !== 'S' && soldiers().length < 3 && 'res' },
    { id: 'sel', enter: () => { ui().spawn = ''; }, text: () => `Ora muoviamo un Soldato verso il nemico. <b>Tocca un tuo Soldato.</b>`,
      target: () => unitAt(soldiers().sort((a, b) => dist(a, { x: B[0], y: B[1] }) - dist(b, { x: B[0], y: B[1] }))[0]),
      done: () => (ui().sel && ui().sel.o === ME) || mine().some(u => u.m) },
    { id: 'move', text: () => `Tocca dove andare (dentro il cerchio). In pianura un Soldato fa 1,5 cm per mossa. Nei primi giri puoi muovere <b>1 truppa per turno</b>.`,
      target: () => { const u = ui().sel; if (!u) return null; const p = toward([u.x, u.y], B, 1.3); return at(p[0], p[1], .35); },
      done: () => mine().some(u => u.m), back: () => !ui().sel && 'sel' },
    { id: 'end', text: () => `Fatto! Ora tocca <b>Fine turno</b>: poi gioca il nemico.`, tools: 'end', target: () => '#end', done: () => G.round >= 2 && G.p === ME },
    { id: 'shoot1', enter: () => {
      const u = soldiers().sort((a, b) => dist(a, { x: B[0], y: B[1] }) - dist(b, { x: B[0], y: B[1] }))[0];
      const p = spot('S', ...toward([u.x, u.y], B, .8), BOT), e = DM.addUnit(G, 'S', BOT, p[0], p[1]);
      e.hp = 60; e.tutShoot = true; snap.shooter = u; snap.enemy = e; DM.focusMap(u.x, u.y);
    }, text: () => `Attenzione! 😮 Un Soldato nemico ferito si avvicina. <b>Tocca il tuo Soldato</b> vicino a lui.`,
      target: () => unitAt(snap.shooter), done: () => !!ui().sel && ui().sel.o === ME && G.units.includes(snap.enemy) && dist(ui().sel, snap.enemy) <= 1.05 || !G.units.includes(snap.enemy) },
    { id: 'shoot2', text: () => `Nel fumetto sopra il Soldato tocca 🎯 <b>Spara</b>. Un Soldato colpisce fino a 1,5 cm di distanza.`, target: () => '#bubble [data-act=shootu]',
      done: () => ui().mode === 'shoot' || !G.units.includes(snap.enemy), back: () => !ui().sel && 'shoot1' },
    { id: 'shoot3', text: () => `<b>Tocca il nemico!</b> 🎯`, target: () => unitAt(snap.enemy),
      done: () => !G.units.includes(snap.enemy) || snap.enemy.hp < 60, back: () => ui().mode !== 'shoot' && (ui().sel ? 'shoot2' : 'shoot1') },
    { id: 'army1', enter: () => {
      // due Soldati vicini (entro 1 cm) che non hanno mosso: se non ci sono, ne avvicino uno
      const free = soldiers().filter(u => !u.m && !u.g), c = cap();
      free.sort((a, b) => dist(a, c) - dist(b, c));
      if (free.length >= 2 && dist(free[0], free[1]) > .9) { const p = spot('S', free[0].x + .5, free[0].y, ME); free[1].x = free[1].px = p[0]; free[1].y = free[1].py = p[1]; }
      snap.pair = free.slice(0, 2); ui().sel = null; DM.focusMap(c.x, c.y);
    }, text: () => `Preso! 💥 Più truppe insieme formano un <b>esercito</b>: si muovono insieme e sparano insieme. <b>Tocca uno di questi due Soldati</b>.`,
      target: () => unitAt(snap.pair[0]), done: () => ui().mode === 'army' || mine().some(u => u.g) || (!!ui().sel && snap.pair.includes(ui().sel)) },
    { id: 'army1b', text: () => `Nel fumetto tocca 🛡️ <b>Esercito</b>.`, target: () => '#bubble [data-act=armyu]',
      done: () => ui().mode === 'army' || mine().some(u => u.g), back: () => !ui().sel && ui().mode !== 'army' && 'army1' },
    { id: 'army2', text: () => ui().pick.length >= 2 ? `Ora tocca <b>Conferma esercito</b>.` : `Tocca l’altro Soldato vicino (${ui().pick.length}/2).`,
      target: () => ui().pick.length >= 2 ? '#info [data-act=armyok]' : unitAt(snap.pair.find(u => !ui().pick.includes(u)) || snap.pair[0]),
      done: () => mine().some(u => u.g), back: () => ui().mode !== 'army' && 'army1' },
    { id: 'mine1', enter: () => { ui().sel = null; }, text: () => `Hai il tuo primo esercito! 🛡️ Ora pensiamo ai soldi: i materiali arrivano dalle <b>miniere</b> ⛏️. Tocca <b>Riserva</b> e scegli <i>Costruisci Miniera</i>.`,
      tools: 'spT', target: () => $('resSheet').hidden ? '#spT' : '#resSheet [data-res=min]', done: () => ui().spawn === 'min' || !!mineSite() },
    { id: 'mine2', enter: () => { snap.mine = mineSpot(); DM.focusMap(...snap.mine); },
      text: () => ui().mineAt ? `Scegli il minerale (oppure tira il dado).` : `Tocca dentro il cerchio per costruire la miniera: un dado sceglie il minerale.`,
      tools: 'spT', target: () => ui().mineAt ? '#info [data-act=minedie]' : at(snap.mine[0], snap.mine[1], .5), done: () => !!mineSite(), back: () => ui().spawn !== 'min' && !ui().mineAt && 'mine1' },
    { id: 'cart1', enter: () => {
      ui().spawn = ''; ui().selB = null;   // la miniera appena fatta resta da toccare
      const m = mineSite(), q = G.players[ME];
      if (!cart()) { DM.addUnit(G, 'C', ME, m.x, m.y); if (q.res.C > 0) q.res.C--; }
    }, text: () => `Il <b>Carro</b> 🛒 porta materiali e soldi da un edificio all'altro: te l'ho messo sulla miniera. <b>Tocca la miniera</b>.`,
      site: mineSite, target: () => siteAt(mineSite()), done: () => ui().selB === mineSite() },
    { id: 'cart2', text: () => `Tocca <b>Carica</b>: il materiale sale sul Carro.`, target: () => '#info [data-act=load]',
      done: () => { const c = cart(); return !!(c && c.cg && (c.cg.mon || Object.values(c.cg.mat || {}).some(v => v > 0))); }, back: () => ui().selB !== mineSite() && 'cart1' },
    { id: 'cart3', btn: 'Ho capito ▶', text: () => `Perfetto! 📦 Poi il Carro si porta alla Capitale e lì si tocca <b>Scarica</b>. Con soldi e materiali nella Capitale si comprano truppe e armi.` },
    { id: 'shop1', enter: () => {
      ui().selB = null; ui().sel = null;
      const c = cap(); c.inv.mon = Math.max(c.inv.mon, 50000); ['rame', 'piombo'].forEach(m => { c.inv.mat[m] = Math.max(c.inv.mat[m] || 0, 3); });
      snap.res = (G.players[ME].res.S || 0) + soldiers().length; DM.focusMap(c.x, c.y);
    }, text: () => `Ti ho regalato un po' di soldi, rame e piombo. Andiamo a fare acquisti! <b>Tocca la tua Capitale</b> ⭐.`,
      site: cap, target: () => siteAt(cap()), done: () => ui().selB === cap() },
    { id: 'shop2', text: () => `Nel fumetto sopra la Capitale tocca 🛒 <b>Negozio</b>.`, target: () => '#bubble [data-act=shopopen]', done: () => sideOpen(), back: () => ui().selB !== cap() && 'shop1' },
    { id: 'shop3', text: () => `Questo è il <b>negozio</b>. Tocca <b>Compra</b> accanto a Soldato: costa soldi, rame e piombo.`,
      target: () => '#shop [data-act=buyk][data-arg=S]', done: () => (G.players[ME].res.S || 0) + soldiers().length > snap.res, back: () => !sideOpen() && (ui().selB === cap() ? 'shop2' : 'shop1') },
    { id: 'end2', enter: () => setTimeout(() => { closeSide(); DM.redraw(); }, 900),
      text: () => `Comprato! 🎉 Il nuovo Soldato è già nella tua Capitale. Ora tocca <b>Fine turno</b>.`, tools: 'end spT', target: () => '#end', done: () => G.round >= 3 && G.p === ME },
    { id: 'bomb1', enter: () => {
      const c = cap(), m = toward(A, B, 6.6), g = ++G.gid;
      snap.army = [0, 1, 2].map(i => { const p = spot('S', m[0] + (i - 1) * .15, m[1], BOT), u = DM.addUnit(G, 'S', BOT, p[0], p[1]); u.tutBomb = true; return u; });
      snap.army.forEach(u => { u.g = g; u.an = 1; u.x = u.px = snap.army[0].x; u.y = u.py = snap.army[0].y; });
      c.inv.mat.bomba = Math.max(c.inv.mat.bomba || 0, 2); ui().sel = null; ui().selB = null;
      DM.focusMap((c.x + m[0]) / 2, c.y);
    }, text: () => `Arriva un <b>esercito nemico</b>! Ti ho regalato 2 <b>Bombe</b> 💣. <b>Tocca la tua Capitale</b>.`,
      site: cap, target: () => siteAt(cap()), done: () => ui().selB === cap() || !enemyArmy().length },
    { id: 'bomb2', text: () => `Nel fumetto sopra la Capitale tocca 💣 <b>Bomba</b>.`, target: () => '#bubble [data-act=bombmode]', done: () => ui().mode === 'bomb' || !enemyArmy().length, back: () => ui().selB !== cap() && 'bomb1' },
    { id: 'bomb3', text: () => `<b>Tocca l'esercito nemico!</b> La Bomba arriva fino a 15 cm dalla Capitale.`, target: () => unitAt(enemyArmy()[0]),
      done: () => !enemyArmy().length, back: () => ui().mode !== 'bomb' && 'bomb1' },
    { id: 'end3', text: () => `BOOM! 💥 Esercito distrutto. Tocca <b>Fine turno</b>.`, tools: 'end', target: () => '#end', done: () => G.round >= 4 && G.p === ME },
    { id: 'fin1', enter: () => {
      const e = cap(BOT); if (e) { e.hp = Math.min(e.hp, 4000); DM.focusMap((A[0] + B[0]) / 2, A[1]); }
      ui().sel = null; ui().selB = null;
    }, text: () => `Ultima lezione! 🏆 Per vincere devi distruggere la <b>Capitale nemica</b>. Le tue spie l'hanno già indebolita: <b>tocca la tua Capitale</b>.`,
      site: cap, target: () => siteAt(cap()), done: () => ui().selB === cap() || G.phase === 'over' },
    { id: 'fin2', text: () => `Nel fumetto sopra la Capitale tocca 💣 <b>Bomba</b>.`, target: () => '#bubble [data-act=bombmode]', done: () => ui().mode === 'bomb' || G.phase === 'over', back: () => ui().selB !== cap() && 'fin1' },
    { id: 'fin3', text: () => `<b>Tocca la Capitale nemica!</b> ⭐💣`, target: () => siteAt(cap(BOT)), done: () => G.phase === 'over', back: () => ui().mode !== 'bomb' && 'fin1' },
    { id: 'win', enter: () => { if (DM.Trophies) DM.Trophies.unlock('allievo'); DM.Prefs.set({ tutAsk: 'done' }); },
      text: () => `🎉 <b>Hai vinto!</b> Ora sai giocare a Damamondo. Nelle partite vere ci sono molte più cose: navi, elicotteri, città, ponti, pozioni… le trovi nelle <b>Regole</b>. Pronto per una partita vera?`,
      btns: [['Nuova partita ▶', 'nuova'], ['Menu', 'menu']] }
  ];
  const idx = id => S.findIndex(s => s.id === id);

  // ---- il Generale, il fumetto, la freccia e il cerchio ----
  function build() {
    if (els) return els;
    const box = document.createElement('div'); box.id = 'tutBox'; box.className = 'tutbox'; box.setAttribute('role', 'status');
    box.innerHTML = '<canvas width="96" height="96" aria-hidden="true"></canvas><div class="tt"><p></p><div class="tb"></div></div><button type="button" class="tskip" data-tut="skip">Salta</button>';
    const arrow = document.createElement('div'); arrow.id = 'tutArrow'; arrow.className = 'tutarrow'; arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = '<svg viewBox="0 0 60 76" width="46" height="58"><path d="M30 74 4 42h15V4h22v38h15z" fill="#ffcc2e" stroke="#2b1d05" stroke-width="5" stroke-linejoin="round"/><path d="M30 64 14 46h10V10h12v36h10z" fill="none" stroke="#fff6c9" stroke-width="3" stroke-linejoin="round" opacity=".85"/></svg>';
    const ring = document.createElement('div'); ring.id = 'tutRing'; ring.className = 'tutring'; ring.setAttribute('aria-hidden', 'true');
    document.body.append(ring, arrow, box);
    // il Generale: un Soldato con la stella d'oro
    const c = box.querySelector('canvas').getContext('2d');
    c.fillStyle = '#2f6fb3'; c.beginPath(); c.arc(48, 48, 44, 0, 7); c.fill();
    c.lineWidth = 5; c.strokeStyle = '#ffcc2e'; c.stroke();
    c.save(); c.beginPath(); c.arc(48, 48, 41, 0, 7); c.clip();   // il disegno resta dentro il tondo
    if (DM.drawTroopIcon) DM.drawTroopIcon(c, 'S', 48, 52, 36, '', '#2f6fb3');
    c.restore();
    c.fillStyle = '#ffcc2e'; c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(76 + Math.cos(a) * r, 20 + Math.sin(a) * r); }
    c.closePath(); c.fill(); c.lineWidth = 2; c.strokeStyle = '#2b1d05'; c.stroke();
    box.addEventListener('click', e => {
      const sb = e.target.closest('[data-say]');
      if (sb && speech) { const f = speech.btns[+sb.dataset.say]; if (f) f[1](); return; }
      const b = e.target.closest('[data-tut]'); if (!b) return;
      const a = b.dataset.tut;
      if (a === 'next') { go(step + 1); DM.redraw(); }
      else if (a === 'skip') { DM.Prefs.set({ tutAsk: DM.Prefs.get('tutAsk') || 'no' }); quit('home'); }
      else if (a === 'nuova' || a === 'menu') quit(a === 'nuova' ? 'nuova' : 'home');
    });
    els = { box, arrow, ring, text: box.querySelector('p'), btns: box.querySelector('.tb') };
    return els;
  }
  function quit(where) {
    DM.leaveGame();
    DM.showMenu(where === 'nuova' ? 'nuova' : 'home');
  }

  function go(i) {
    step = Math.max(0, Math.min(S.length - 1, i));
    const s = S[step];
    if (s.enter) s.enter();
    if (DM.Sfx && step) DM.Sfx.play('select');
    setTimeout(seen, 60);
  }
  // il bersaglio della lezione sulla mappa: se è fuori dalla parte libera dello schermo, la mappa ci va
  function seen() {
    const s = S[step], t = G && s.target && s.target();
    if (!t || t.x === undefined || $('game').hidden) return;
    const r = rectOf(t), hud = $('hud').getBoundingClientRect(), dock = document.querySelector('.dock').getBoundingClientRect();
    const top = hud.bottom + (els ? els.box.offsetHeight : 0) + 60;
    if (!r || r.top < top || r.bottom > dock.top - 10 || r.left < 10 || r.right > innerWidth - 10) DM.focusMap(t.x, t.y);
  }

  // dopo ogni azione (prima di disegnare): la lezione è fatta? si torna indietro?
  function check() {
    if (!G || G !== DM.game) return;
    // la Capitale nemica la mette il tutorial (sempre nello stesso posto, senza aspettare il bot)
    if (G.phase === 'kit' && G.p === BOT) {
      DM.initPlayer(G, BOT, 0, B[0], B[1]);
      G.sites = G.sites.filter(z => !(z.o === BOT && z.par));   // niente Aeroporto dentro: un solo bersaglio per la Bomba finale
      const q = G.players[ME];
      q.res.S = Math.max(q.res.S || 0, 3); q.res.C = Math.max(q.res.C || 0, 1); q.res.min = Math.max(q.res.min || 0, 1);
      G.p = ME; G.phase = 'play';
      DM.ui.msg = '';
    }
    for (let guard = 0; guard < 8; guard++) {
      const s = S[step];
      if (s.done && s.done()) { go(step + 1); continue; }
      if (s.back) { const b = s.back(); if (b) { go(idx(b)); continue; } }
      break;
    }
  }
  // un tocco sulla mappa che il tutorial non lascia fare (true = fermato)
  function tap(x, y) {
    if (!G || G !== DM.game) return false;
    if (G.phase === 'cap' && Math.hypot(x - A[0], y - A[1]) > 2.2) { DM.ui.msg = 'Per il tutorial, metti la Capitale dentro il cerchio giallo.'; return true; }
    // lezioni "tocca questo edificio": un tocco vicino lo sceglie subito (anche se sopra ci sono truppe o il Carro)
    const z = S[step].site && S[step].site();
    if (z && !DM.ui.mode && !DM.ui.spawn && Math.hypot(x - z.x, y - z.y) < Math.max(.6, G.tapR)) {
      DM.ui.sel = null; DM.ui.selB = z; DM.ui.msg = ''; if (DM.Sfx) DM.Sfx.play('select'); return true;
    }
    return false;
  }

  // posizione sullo schermo del bersaglio
  function rectOf(t) {
    if (!t) return null;
    if (t.x !== undefined) {
      const c = $('c').getBoundingClientRect(), k = c.width / DM.W, px = c.left + t.x * k, py = c.top + t.y * k, r = Math.max(16, t.r * k);
      return { left: px - r, top: py - r, right: px + r, bottom: py + r, round: true };
    }
    const e = el(t);
    if (!e || !e.getClientRects().length) return null;
    const r = e.getBoundingClientRect();
    return r.width ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom } : null;
  }
  function paint() {
    if (!G || G !== DM.game || $('game').hidden) return hide();
    const E = build(), s = S[step], bot = DM.isBot(G, G.p) && G.phase === 'play';
    const txt = bot ? 'Il nemico sta giocando… 🤖' : s.text();
    if (E.text.dataset.k !== txt) { E.text.innerHTML = txt; E.text.dataset.k = txt; }
    const bh = (s.btns || (s.btn ? [[s.btn, 'next']] : [])).map(([l, a], i) => `<button type="button" class="${i ? '' : 'go'}" data-tut="${a}">${l}</button>`).join('');
    if (E.btns.dataset.k !== bh) { E.btns.innerHTML = bh; E.btns.dataset.k = bh; }
    E.box.querySelector('.tskip').hidden = s.id === 'win';
    E.box.hidden = false;
    document.body.classList.add('tut');
    // pulsanti in basso: solo quelli della lezione (Annulla sempre)
    const ok = ('undo ' + (s.tools || '')).split(' ');
    ['spT', 'undo', 'ced', 'end'].forEach(id => { const b = $(id); if (b) b.classList.toggle('tut-lock', s.id !== 'win' && !ok.includes(id)); });
    if (!raf) raf = requestAnimationFrame(place);
  }
  // ogni fotogramma: freccia e cerchio seguono il bersaglio (la mappa si sposta, i pannelli cambiano)
  function place() {
    raf = 0;
    if (!G || G !== DM.game || $('game').hidden || !els) return hide();
    const s = S[step], bot = DM.isBot(G, G.p) && G.phase === 'play';
    let t = !bot && !DM.FX.busy && s.target ? s.target() : null;
    if (!bot && DM.ui.choice) t = '#info [data-act=choose]';   // più bersagli nello stesso punto: si sceglie dall'elenco
    const r = rectOf(t), { arrow, ring, box } = els;
    // il fumetto: in alto, oppure in basso se il bersaglio è in alto
    const hud = $('hud').getBoundingClientRect(), dock = document.querySelector('.dock').getBoundingClientRect();
    const up = (r && r.top < hud.bottom + box.offsetHeight + 70) || s.id === 'win';   // alla vittoria in alto c'è l'avviso del trofeo
    box.style.top = up ? Math.max(hud.bottom + 8, dock.top - box.offsetHeight - 10) + 'px' : (hud.bottom + 8) + 'px';
    if (!r) { arrow.hidden = true; ring.hidden = true; }
    else {
      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
      // pulsanti nei pannelli: la freccia arriva da sinistra (così non copre i pulsanti sopra); bersaglio molto in alto: da sotto
      const e = !r.round && el(t), inPanel = e && e.closest && e.closest('#info, #shop'), side = inPanel && r.left > 60;
      const flip = !side && r.top < hud.bottom + 70;
      arrow.hidden = false; ring.hidden = false;
      arrow.classList.toggle('flip', flip); arrow.classList.toggle('side', !!side);
      arrow.style.left = (side ? r.left - 62 : cx - 23) + 'px';
      arrow.style.top = (side ? cy - 29 : flip ? r.bottom + 6 : r.top - 64) + 'px';
      const pad = r.round ? 0 : 5;
      Object.assign(ring.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.right - r.left + pad * 2) + 'px', height: (r.bottom - r.top + pad * 2) + 'px' });
      ring.classList.toggle('round', !!r.round);
    }
    raf = requestAnimationFrame(place);
  }
  function hide() {
    if (raf) cancelAnimationFrame(raf); raf = 0;
    if (els) { els.box.hidden = true; els.arrow.hidden = true; els.ring.hidden = true; }
    document.body.classList.remove('tut');
    document.querySelectorAll('.tut-lock').forEach(b => b.classList.remove('tut-lock'));
  }

  // ---- il Generale fuori dal tutorial: un fumetto con i pulsanti e un cerchio sulla mappa (es. l'isola "troppo sicura") ----
  let speech = null, sraf = 0;
  function say(o) {
    const E = build(), key = o.text + '|' + o.btns.map(b => b[0]).join('|');
    speech = o;
    if (E.box.dataset.say !== key) {
      E.box.dataset.say = key; E.text.innerHTML = o.text; E.text.dataset.k = '';
      E.btns.innerHTML = o.btns.map(([l], i) => `<button type="button" class="${i ? '' : 'go'}" data-say="${i}">${l}</button>`).join(''); E.btns.dataset.k = '';
      if (DM.Sfx) DM.Sfx.play('select');
    }
    E.box.querySelector('.tskip').hidden = true;
    E.box.hidden = false;
    if (!sraf) sraf = requestAnimationFrame(sayPlace);
  }
  function sayPlace() {
    sraf = 0;
    if (!speech || !els || $('game').hidden) return;
    const { arrow, ring, box } = els, r = speech.at ? rectOf(at(speech.at[0], speech.at[1], speech.at[2] || 1)) : null;
    const hud = $('hud').getBoundingClientRect(), dock = document.querySelector('.dock').getBoundingClientRect();
    const up = r && r.top < hud.bottom + box.offsetHeight + 70;
    box.style.top = up ? Math.max(hud.bottom + 8, dock.top - box.offsetHeight - 10) + 'px' : (hud.bottom + 8) + 'px';
    if (!r) { arrow.hidden = true; ring.hidden = true; }
    else {
      const cx = (r.left + r.right) / 2, flip = r.top < hud.bottom + 70;
      arrow.hidden = false; ring.hidden = false; arrow.classList.toggle('flip', flip); arrow.classList.remove('side');
      arrow.style.left = (cx - 23) + 'px'; arrow.style.top = (flip ? r.bottom + 6 : r.top - 64) + 'px';
      Object.assign(ring.style, { left: r.left + 'px', top: r.top + 'px', width: (r.right - r.left) + 'px', height: (r.bottom - r.top) + 'px' });
      ring.classList.add('round');
    }
    sraf = requestAnimationFrame(sayPlace);
  }
  function hush() {
    if (!speech) return;
    speech = null; if (sraf) cancelAnimationFrame(sraf); sraf = 0;
    if (els) { els.box.dataset.say = ''; if (!G) { els.box.hidden = true; els.arrow.hidden = true; els.ring.hidden = true; } }
  }

  DM.Tutorial = {
    say, hush,
    start() {
      G = DM.newGame({}, 1, DM.mapFromFn(island));
      DM.setPlayers(G, 2);
      const me = DM.Profiles && DM.Profiles.me();
      G.names = [me ? me.name : 'Giocatore', 'Nemico'];
      DM.setBot(G, BOT, 'facile');
      G.tut = true;
      step = 0; snap = {};
      DM.playGame(G, null);
      DM.ui.Z = Math.max(DM.ui.Z, 20);   // più vicino del solito: le truppe si vedono bene
      DM.redraw(); DM.focusMap(A[0], A[1]);
    },
    check, tap, paint,
    stop() { G = null; hide(); hush(); },
    get step() { return S[step].id; },
    // per le prove
    _go: id => { go(idx(id)); DM.redraw(); },
    A, B, island
  };
})(globalThis.DM = globalThis.DM || {});
