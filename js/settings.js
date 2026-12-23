// Damamondo – finestra delle Impostazioni (ingranaggio nel menu e in partita):
// musica (sì/no, volume), effetti sonori (sì/no, volume), animazioni e scosse, vibrazione, dettagli quando ingrandisci, turno dei bot veloce.
// I premi (la sigla e la Capitale dorata) si scelgono in Profilo → Personalizza.
(function (DM) {
  'use strict';
  const $ = id => document.getElementById(id);
  const P = DM.Prefs;
  let back = null;   // elemento da cui si è aperta la finestra (per ridargli il fuoco alla chiusura)
  const pct = v => Math.round(v * 100);

  function show() {
    const s = P.all();
    $('setMusic').checked = s.music;
    $('setVol').value = pct(s.volume); $('setVol').disabled = !s.music; $('setVolOut').textContent = pct(s.volume) + '%';
    $('setSfx').checked = s.sfx;
    $('setSfxVol').value = pct(s.sfxVol); $('setSfxVol').disabled = !s.sfx; $('setSfxOut').textContent = pct(s.sfxVol) + '%';
    $('setAnim').checked = s.anim;
    $('setDetail').checked = s.detail;
    $('setChat').checked = s.chat !== false;
    $('setSwear').checked = s.swear !== false;
    $('setVibra').checked = s.vibra && DM.Sfx.canBuzz;
    $('setVibra').disabled = !DM.Sfx.canBuzz;
    $('setBotFast').checked = !!s.botFast;
    // i premi (la sigla e la Capitale dorata) si scelgono in 👤 Profilo → Personalizza
    // la versione: l'impronta del codice che sta girando e quando è stato pubblicato il sito
    const pub = new Date(document.lastModified);
    $('setVersion').textContent = 'Versione ' + (DM.VERSION ? DM.VERSION.slice(0, 6) : '?') + (isNaN(pub) ? '' : ' · pubblicata il ' + pub.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }) + ' alle ' + pub.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }));
    $('setLabRow').hidden = !s.lab;
    $('setLab').checked = s.lab;
    $('setVibraNote').textContent = DM.Sfx.canBuzz ? 'Per bombe, eruzioni e colpi' : 'Questo telefono o browser non la permette (iPhone e iPad)';
  }
  function lab(on) {
    P.set({ lab: on }); show();
    DM.Sfx.play(on ? 'capNew' : 'select');
    $('setLabNote').textContent = on ? '🧪 Laboratorio acceso: qui arriveranno le prossime prove.' : '🧪 Laboratorio spento.';
    if (DM.showMenu && $('game').hidden && !$('menu').hidden && DM.menuPage) DM.showMenu(DM.menuPage());
  }
  function open(from) { back = from || null; $('setLabNote').textContent = ''; show(); $('settings').hidden = false; $('setClose').focus({ preventScroll: true }); document.querySelector('#settings .sheet').scrollTop = 0; }   // si apre dall'inizio, non dal fondo
  function close() { $('settings').hidden = true; if (back && document.contains(back)) back.focus(); }
  const redraw = () => { if (DM.redraw && !$('game').hidden) DM.redraw(); };

  DM.startSettings = function () {
    document.addEventListener('click', e => { const g = e.target.closest('[data-settings]'); if (g) open(g); });
    $('setClose').onclick = close;
    $('settings').addEventListener('click', e => { if (e.target === $('settings')) close(); });   // tocco fuori dal riquadro
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('settings').hidden) close(); });
    $('setMusic').onchange = e => { DM.Music.setEnabled(e.target.checked); show(); };
    $('setVol').oninput = e => { DM.Music.setVolume(e.target.value / 100); show(); };
    $('setSfx').onchange = e => { DM.Sfx.setEnabled(e.target.checked); show(); if (e.target.checked) DM.Sfx.play('select'); };
    $('setSfxVol').oninput = e => { DM.Sfx.setVolume(e.target.value / 100); show(); };
    $('setSfxVol').onchange = () => DM.Sfx.play('coins');   // per sentire il volume nuovo
    $('setAnim').onchange = e => { P.set({ anim: e.target.checked }); show(); $('menu').classList.toggle('still', !e.target.checked); };
    $('setVibra').onchange = e => { P.set({ vibra: e.target.checked }); show(); if (e.target.checked) DM.Sfx.buzz('hit'); };
    $('setDetail').onchange = e => { P.set({ detail: e.target.checked }); show(); redraw(); };
    $('setChat').onchange = e => { P.set({ chat: e.target.checked }); show(); if (DM.Online) DM.Online.changed(); if (DM.Chat) DM.Chat.paint(); };
    $('setSwear').onchange = e => { P.set({ swear: e.target.checked }); show(); if (DM.Chat) DM.Chat.paint(); };
    // il 🧪 Laboratorio: 5 tocchi sulla versione lo accendono (o lo spengono)
    let taps = 0, tapT = 0;
    $('setVersion').addEventListener('click', () => {
      const now = Date.now(); taps = now - tapT < 1500 ? taps + 1 : 1; tapT = now;
      if (taps < 5) return;
      taps = 0; lab(!P.get('lab'));
    });
    $('setLab').onchange = e => lab(e.target.checked);
    $('setBotFast').onchange = e => { P.set({ botFast: e.target.checked }); show(); if (DM.FX) DM.FX.quick = e.target.checked && !!(DM.ui && DM.game && DM.isBot && DM.isBot(DM.game, DM.game.p)); };
  };
  DM.openSettings = open;
})(globalThis.DM = globalThis.DM || {});
