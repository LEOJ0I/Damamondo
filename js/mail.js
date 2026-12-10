// Damamondo – la 📬 Posta: le lettere con le novità del gioco (in alto a sinistra nel menu, di fronte all'ingranaggio).
// Le lettere sono scritte qui nel codice (nessun server): cosa hai già letto resta nel telefono (localStorage).
// Una lettera: { id, date: 'AAAA-MM-GG', icon, title, body (HTML), pin (sempre in cima), big (avviso a comparsa
// una volta sola, nel menu), lab (si vede solo col 🧪 Laboratorio acceso), img (copertina, facoltativa) }.
// Chi gioca per la prima volta trova da leggere solo il Benvenuto e la Privacy; chi giocava già trova anche le novità.
(function (DM) {
  'use strict';
  const KEY = 'damamondo-posta';
  const FIRST = ['benvenuto', 'privacy'];   // da leggere anche per chi arriva adesso
  const EMAIL = 'damamondo.2@gmail.com';

  DM.MAIL = [
    { id: 'privacy', date: '2026-12-10', icon: '🔒', pin: true, title: 'Privacy: cosa succede ai tuoi dati',
      body: '<p><b>In breve:</b> Damamondo non raccoglie nessun dato su di te. Niente cookie, niente pubblicità, niente statistiche.</p>' +
        '<p>📱 <b>Partite, impostazioni, profili e trofei</b> restano solo nel tuo telefono. Se vuoi tenerli al sicuro, usa “Scarica file” in Salvataggi.</p>' +
        '<p>🌐 <b>Online:</b> per collegare i telefoni si usano:</p><ul>' +
        '<li><b>PeerJS</b>, per far presentare i dispositivi;</li>' +
        '<li><b>Google e Cloudflare</b>, per aprire il collegamento diretto;</li>' +
        '<li><b>EMQX, HiveMQ e Mosquitto</b>, server di messaggi usati solo se il collegamento diretto non va.</li></ul>' +
        '<p>Questi servizi vedono l’indirizzo IP, ma non la chat né la partita. Il collegamento diretto va da telefono a telefono; sui server di messaggi tutto viaggia criptato con il codice della stanza. Se non giochi online, nessuno di questi servizi viene usato.</p>' +
        '<p>🏠 Il sito è ospitato da <b>GitHub Pages</b>, che registra gli indirizzi IP dei visitatori.</p>' +
        '<p>▶️ <b>YouTube e TikTok</b> sono solo link.</p>' +
        `<p>✉️ <b>Scrivici:</b> <a href="mailto:${EMAIL}">${EMAIL}</a>, per domande sulla privacy ma anche per mandare <b>idee e concept per il gioco</b>: nuove truppe, modalità, mappe, quello che vuoi!</p>` +
        '<p><small>Ultimo aggiornamento: dicembre 2026</small></p>' },
    { id: 'benvenuto', date: '2026-12-10', icon: '👋', title: 'Benvenuto nel Damamondo!',
      body: '<p>Ciao! Questa è la <b>Posta</b>: qui arrivano le novità del gioco, ogni volta che esce un aggiornamento. Quando c’è una lettera nuova, sul 📬 compare il <b>pallino rosso</b>.</p>' +
        '<p>🎓 Se è la prima volta, in <b>Gioca</b> c’è il tutorial: il Generale ti insegna a giocare in pochi minuti.</p>' +
        '<p>⚔️ Puoi giocare sullo stesso telefono con gli amici o contro i bot, oppure in <b>Multiplayer</b>, ognuno dal suo telefono.</p>' +
        `<p>💡 Hai un’idea per il gioco? Scrivila a <a href="mailto:${EMAIL}">${EMAIL}</a>!</p>` +
        '<p>Buona conquista! 🌍</p>' }
  ];

  const lab = () => !!(DM.Prefs && DM.Prefs.get('lab'));
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } },
    set(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* senza memoria: vale solo per questa visita */ } }
  };
  // chi ha già partite, impostazioni, profili… nel telefono giocava già prima che arrivasse la Posta
  function oldPlayer() {
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('damamondo-') && k !== KEY) return true; } } catch (e) { /* niente */ }
    return false;
  }
  function state() {
    let s = store.get();
    if (s && Array.isArray(s.read) && Array.isArray(s.pop)) return s;
    // la prima volta: chi arriva adesso ha da leggere solo Benvenuto e Privacy (le novità vecchie per lui non sono nuove)
    const fresh = !oldPlayer();
    s = { read: fresh ? DM.MAIL.filter(m => !FIRST.includes(m.id)).map(m => m.id) : [], pop: fresh ? DM.MAIL.map(m => m.id) : [] };
    store.set(s);
    return s;
  }
  // le lettere che si vedono: la Privacy (pin) in cima, poi dalla più nuova; quelle del Laboratorio solo se è acceso
  function list() {
    return DM.MAIL.filter(m => !m.lab || lab()).slice().sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }
  const isRead = id => state().read.includes(id);
  const unread = () => list().filter(m => !isRead(m.id)).length;
  function markRead(id) { const s = state(); if (!s.read.includes(id)) { s.read.push(id); store.set(s); } }
  // l'avviso a comparsa: la lettera grande più nuova non ancora mostrata (le altre grandi non si mostrano più: una sola)
  function nextPop() {
    const s = state(), big = list().filter(m => m.big && !m.pin && !s.pop.includes(m.id) && !s.read.includes(m.id));
    if (!big.length) return null;
    big.forEach(m => s.pop.push(m.id)); store.set(s);
    return big[0];
  }
  DM.Mail = { list, unread, isRead, markRead, nextPop, state, KEY, EMAIL };

  // ---- la finestra (solo nel browser) ----
  if (typeof document === 'undefined') return;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = d => new Date(d + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  let back = null;

  function badge() {
    const b = $('mailBadge'), n = unread();
    if (!b) return;
    b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n);
    $('mailBtn').setAttribute('aria-label', 'Posta' + (n ? ': ' + n + (n === 1 ? ' lettera nuova' : ' lettere nuove') : ''));
  }
  function showList() {
    $('mailTitle').textContent = '📬 Posta';
    $('mailBody').innerHTML = '<div class="mlist">' + list().map(m =>
      `<button type="button" class="mitem${isRead(m.id) ? '' : ' new'}${m.pin ? ' pin' : ''}" data-mail="${esc(m.id)}">` +
      `<span class="mi">${m.icon}</span><span class="mt"><b>${esc(m.title)}</b><small>${m.pin ? '📌 Sempre qui · ' : ''}${fmt(m.date)}${m.lab ? ' · 🧪 Laboratorio' : ''}</small></span>` +
      (isRead(m.id) ? '' : '<i class="dot" aria-label="da leggere"></i>') + '</button>').join('') + '</div>';
    $('mailBtns').innerHTML = '<button type="button" class="go" data-mailx>Chiudi</button>';
  }
  function showLetter(m, pop) {
    if (!pop) { markRead(m.id); badge(); }   // l'avviso a comparsa: letta solo con "Bello!"
    $('mailTitle').textContent = m.icon + ' ' + m.title;
    $('mailBody').innerHTML = (pop ? '<p class="mnew">📬 Novità!</p>' : '') +
      (m.img ? `<img class="mimg" src="${esc(m.img)}" alt="">` : '') +
      `<small class="mdate">${fmt(m.date)}</small><div class="mtext">${m.body}</div>`;
    $('mailBtns').innerHTML = pop
      ? `<button type="button" data-mailx>Leggi dopo</button><button type="button" class="go" data-mailok="${esc(m.id)}">Bello!</button>`
      : '<button type="button" data-mailback>← Tutte le lettere</button><button type="button" class="go" data-mailx>Chiudi</button>';
    $('mailBody').scrollTop = 0;
  }
  function open(from) { back = from || null; showList(); $('mail').hidden = false; const c = $('mail').querySelector('[data-mailx]'); if (c) c.focus(); }
  function close() { $('mail').hidden = true; badge(); if (back && document.contains(back)) back.focus(); back = null; }
  // nel menu (mai in partita): la lettera grande nuova si apre da sola, una volta
  function menuShown() {
    badge();
    if (!$('game').hidden || $('menu').hidden || !$('mail').hidden || ($('settings') && !$('settings').hidden)) return;
    const m = nextPop();
    if (!m) return;
    back = null; showLetter(m, true); $('mail').hidden = false;
    if (DM.Sfx) DM.Sfx.play('capNew');
  }

  DM.startMail = function () {
    $('mailBtn').onclick = e => open(e.currentTarget);
    $('mail').addEventListener('click', e => {
      if (e.target === $('mail')) return close();   // tocco fuori dal riquadro
      const it = e.target.closest('[data-mail]');
      if (it) { const m = list().find(z => z.id === it.dataset.mail); if (m) { showLetter(m); if (DM.Sfx) DM.Sfx.play('select'); } return; }
      if (e.target.closest('[data-mailback]')) return showList();
      const ok = e.target.closest('[data-mailok]');
      if (ok) { markRead(ok.dataset.mailok); return close(); }
      if (e.target.closest('[data-mailx]')) close();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('mail').hidden) close(); });
    badge();
  };
  DM.Mail.open = open;
  DM.Mail.menuShown = menuShown;
  DM.Mail.badge = badge;
})(globalThis.DM = globalThis.DM || {});
