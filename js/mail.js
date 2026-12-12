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
    { id: 'benvenuto', date: '2026-12-10', icon: '👋', title: 'Benvenuto su Damamondo!',
      body: '<p>Ciao! Questa è la <b>Posta</b>: qui arrivano le novità del gioco, ogni volta che esce un aggiornamento. Quando c’è una lettera nuova, sul 📬 compare il <b>pallino rosso</b>.</p>' +
        '<p>🎓 Se è la prima volta, in <b>Gioca</b> c’è il tutorial: il Generale ti insegna a giocare in pochi minuti.</p>' +
        '<p>⚔️ Puoi giocare sullo stesso telefono con gli amici o contro i bot, oppure in <b>Multiplayer</b>, ognuno dal suo telefono.</p>' +
        `<p>💡 Hai un’idea per il gioco? Scrivila a <a href="mailto:${EMAIL}">${EMAIL}</a>!</p>` +
        '<p>Buona conquista! 🌍</p>' },
    { id: 'storia2', date: '2026-12-12', icon: '⏳', big: true, title: 'Cinque nuovi viaggi nel tempo… e la Tana del Drago!',
      body: '<p>Nella <b>Macchina del tempo</b> ci sono cinque viaggi nuovi:</p><ul>' +
        '<li>🛡️ <b>Grecia, 480 a.C.</b>: Serse passa l’Ellesponto su un ponte di barche. Atene e Sparta riusciranno a fermarlo?</li>' +
        '<li>🏺 <b>Grecia, 431 a.C.</b>: Atene contro Sparta. Atene si chiude nelle sue mura, con le Lunghe Mura fino al porto del Pireo.</li>' +
        '<li>🔔 <b>Lombardia, 1176</b>: la Lega Lombarda contro il Barbarossa. Milano ha il Carroccio: arriverai fino a Legnano?</li>' +
        '<li>⚜️ <b>Francia, 1429</b>: la guerra dei Cent’anni. Gli Inglesi assediano Orléans: riuscirai a liberarla?</li>' +
        '<li>👑 <b>Europa, 1756</b>: la guerra dei Sette anni. La Prussia contro mezza Europa.</li></ul>' +
        '<p>E poi:</p><ul>' +
        '<li>🗺️ <b>Mappe più grandi</b>: il 1756, il 1429 e Roma contro Cartagine si giocano su 90 × 63 cm. Per vedere tutto basta scorrere.</li>' +
        '<li>🌊 I <b>confini</b> seguono i fiumi e le montagne, come negli atlanti di storia.</li>' +
        '<li>🏔️ Sulle <b>Alpi</b> c’è una cresta di Alta montagna. Chi la attraversa pesca una <b>carta della montagna</b>: valanghe, tormente, sentieri segreti… Se non ti piacciono, puoi toglierle in Nuova partita.</li>' +
        '<li>📜 Negli scenari storici <b>niente magia</b>: niente Mago e niente Drago. Al posto del Mago c’è il <b>Frate</b>, che cura i feriti.</li></ul>' +
        '<p>⚖️ <b>Regole nuove</b>, in tutte le epoche:</p><ul>' +
        '<li>🧱 <b>Dietro le mura</b>: chi combatte corpo a corpo non arriva, chi tira da lontano fa metà danno. Le macchine d’assedio, chi vola e le Bombe fanno danno pieno.</li>' +
        '<li>⛰️ <b>Dall’alto si tira più lontano</b> anche nella modalità Damamondo: Soldato e Carrarmato hanno la gittata ×2 in Montagna e ×2,5 in Alta montagna (nel Classico no).</li>' +
        '<li>🤖 I <b>bot</b> sono più furbi: aprono un varco nelle mura prima di entrare e marciano verso le città del loro obiettivo.</li></ul>' +
        '<p>🐉 <b>Medioevo: la Tana del Drago</b></p><ul>' +
        '<li>Il Drago si compra solo nella sua <b>Tana</b>, che si costruisce in Montagna, Alta montagna o Vulcanico e costa 30.000 soldi + 5 t di pietra.</li>' +
        '<li>Il Drago obbedisce solo ai <b>Maghi</b>: ci vuole un Mago in groppa o entro 4 cm. Senza Mago, a fine turno torna istantaneamente nella Tana e dorme per un turno intero. Poi, per svegliarlo, porta un Mago nella Tana.</li>' +
        '<li>In groppa salgono fino a <b>3 Maghi</b> e volano con lui. Ma attento: i nemici possono colpirli, e se il Drago muore cadono anche loro!</li>' +
        '<li>Nella Tana il Drago guarisce: +500 di vita a ogni turno.</li>' +
        '<li>🧙 Il <b>Mago</b> non combatte più: cura i feriti e comanda il Drago.</li></ul>' +
        '<p>Trovi tutto in <b>Gioca → Locale → Nuova partita</b>, e anche online.</p>' },
    { id: 'epoche2', date: '2026-12-10', icon: '🏛️', big: true, img: 'img/posta/epoche.jpg', title: 'Le epoche arrivano in Damamondo!',
      body: '<p>Adesso puoi giocare in tre epoche nuove, ognuna con le sue truppe e le sue regole:</p><ul>' +
        '<li>🏛️ <b>Antichità</b>: Legionari con lo scudo, Arcieri, Catapulte, Elefanti da guerra… e il Fulmine di Giove ⚡</li>' +
        '<li>🏰 <b>Medioevo</b>: Cavalieri in armatura, Balestrieri, Trabucchi, la magia del Mago e il <b>Drago</b> 🐉</li>' +
        '<li>💥 <b>Polvere da sparo</b>: Moschettieri, Ussari, Cannoni, Fregate e Vascelli, l’arrembaggio, la Mongolfiera 🎈 e 5 tesori nascosti</li></ul>' +
        '<p>⏳ E nella <b>Macchina del tempo</b>:</p><ul>' +
        '<li>🐘 <b>Roma contro Cartagine, 218 a.C.</b>: Annibale parte dalla Spagna con gli Elefanti. Riuscirai a cambiare la storia del Trasimeno e di Canne?</li>' +
        '<li>🇫🇷 <b>1812</b>, 🇮🇹 <b>1860</b> e 🇺🇸 <b>1861</b> adesso si giocano con le truppe della Polvere da sparo, come nella storia vera.</li></ul>' +
        '<p>Le trovi in <b>Gioca → Locale → Nuova partita</b>, e anche online.</p>' },
    { id: 'comandi', date: '2026-12-09', icon: '💬', img: 'img/posta/comandi.jpg', title: 'Tutto in un tocco: il fumetto della truppa',
      body: '<p>Adesso quando tocchi una truppa si apre un <b>fumetto</b> con tutto quello che ti serve:</p><ul>' +
        '<li>❤️ vita, ⚔️ danno, 🎯 gittata e quante mosse le restano;</li>' +
        '<li><b>🦶 Muovi</b>, <b>🎯 Spara</b>, <b>🛡️ Esercito</b> e <b>✕ Lascia</b>, a portata di dito.</li></ul>' +
        '<p>E poi:</p><ul><li>🏦 il <b>Banco</b> è diviso a schede;</li><li>📦 la <b>Riserva</b> è a tessere;</li>' +
        '<li>🔢 i numeri grandi hanno il punto delle migliaia (5.000 invece di 5000).</li></ul>' },
    { id: 'regole', date: '2026-12-09', icon: '⚖️', title: 'Regole ritoccate',
      body: '<p>Qualche cambiamento per rendere le partite più giuste:</p><ul>' +
        '<li>🚶 <b>Mosse:</b> 2 per giro già dal 3° giro (prima dal 5°).</li>' +
        '<li>🎯 <b>Spari:</b> salgono 1 → 2 → 4 → 8 durante la partita.</li>' +
        '<li>💣 La <b>Superbomba</b> costa 4 spari.</li>' +
        '<li>🌊 Il <b>Sottomarino</b> costa 20.000.</li>' +
        '<li>✈️ L’<b>Aereo Carro</b> ha gittata 4 cm e 15.000 di vita.</li></ul>' +
        '<p>Tutti i dettagli sono nelle <b>Regole</b>.</p>' },
    { id: 'tempo', date: '2026-12-05', icon: '⏳', big: true, img: 'img/posta/tempo.jpg', title: 'Viaggia nel tempo!',
      body: '<p>Con la <b>Macchina del tempo</b> giochi le battaglie vere della storia, ognuna con la sua mappa, i suoi stati e i suoi eserciti al posto giusto:</p><ul>' +
        '<li>🇫🇷 <b>Europa, 1812</b>: Napoleone marcia sulla Russia</li>' +
        '<li>🇮🇹 <b>Italia, 1860</b>: i Mille sbarcano a Marsala</li>' +
        '<li>🇺🇸 <b>Stati Uniti, 1861</b>: la guerra di Secessione</li>' +
        '<li>🪖 <b>Europa, 1914</b>: la Grande Guerra</li>' +
        '<li>❄️ <b>Europa, 1941</b>: l’attacco all’Unione Sovietica</li>' +
        '<li>🌊 <b>Pacifico, 1941</b>: da Pearl Harbor alle Hawaii</li>' +
        '<li>🏖️ <b>Europa, 1944</b>: lo sbarco in Normandia</li>' +
        '<li>🇰🇷 <b>Corea, 1950</b>: il confine sul 38° parallelo</li></ul>' +
        '<p>🎯 Ogni stato ha il suo <b>obiettivo segreto</b>: lo vedi solo nel tuo turno.</p>' +
        '<p>💡 Le <b>invenzioni arrivano con la loro data</b>: ogni giro passano 3 mesi, e quando arriva qualcosa di nuovo lo dice la notizia.</p>' +
        '<p>⚡ Si parte subito forte: <b>8 mosse e 8 spari</b> dal primo giro.</p>' +
        '<p>Si gioca da soli contro i bot, in più persone sullo stesso telefono o online. La trovi in <b>Gioca → Locale → Nuova partita → Macchina del tempo</b>.</p>' },
    { id: 'online', date: '2026-12-03', icon: '🌐', big: true, img: 'img/posta/online.jpg', title: 'Gioca con gli amici, ognuno dal suo telefono!',
      body: '<p>Adesso puoi giocare a Damamondo <b>online</b>, ognuno dal suo telefono, senza account.</p><ol>' +
        '<li>Uno va in <b>Gioca → Multiplayer → Crea una stanza</b> e riceve un <b>codice</b>.</li>' +
        '<li>Gli amici scrivono il codice in <b>Entra con un codice</b>.</li>' +
        '<li>Si sceglie la mappa e si parte!</li></ol>' +
        '<p>💬 <b>Chat</b>: messaggi veloci già pronti oppure scritti (la chat scritta si spegne nelle Impostazioni).</p>' +
        '<p>🤝 <b>Alleanze</b>: fate squadra, vincete insieme… o tradite! Tradire si può sempre, ma lo vedono tutti 😈</p>' +
        '<p>🔍 Non riuscite a collegarvi? Premete <b>Prova la rete</b>: in pochi secondi vedete quali strade di collegamento funzionano.</p>' },
    { id: 'zombie', date: '2026-12-02', icon: '🧟', big: true, img: 'img/posta/zombie.jpg', title: 'Modalità Zombie: sopravvivi!',
      body: '<p>Sei solo sulla mappa. Dalle <b>tane</b> escono <b>ondate di zombi</b>, sempre più forti.</p><ul>' +
        '<li>🧟 <b>Zombi</b>: lenti ma tanti</li><li>🏃 <b>Corridori</b>: velocissimi</li>' +
        '<li>💪 <b>Giganti</b>: enormi e resistenti</li><li>👑 <b>Boss</b>: arriva ogni 10 ondate</li></ul>' +
        '<p>⚠️ Attento al <b>contagio</b>: un Soldato ucciso da uno zombi diventa Zombi, un Carrarmato diventa Gigante!</p>' +
        '<p>Distruggi le tane, difendi la Capitale e prova a battere il tuo <b>record di ondate</b>. Chi supera 100 ondate vince il trofeo <b>Ultimo umano</b> 🏆</p>' +
        '<p>La trovi in <b>Gioca → Locale → Nuova partita → Zombie</b>.</p>' }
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
