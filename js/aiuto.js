// Damamondo – l'aiuto della prima volta in Battaglia e in Assedio: un riquadro di 4 righe (come si compra, come si vince), una volta sola
// per telefono. Le stesse righe restano nella scheda «Aiuto» della partita.
(function (DM) {
  'use strict';
  const $ = id => document.getElementById(id);
  // le righe: [emoji, titolo, testo]
  DM.batHelpLines = function (G) {
    const S = G && G.bat && G.bat.siege;
    if (!S) return [
      ['🛍️', 'Compra.', 'La borsa in alto apre il Negozio, dove ogni truppa costa un po’ dei tuoi punti. Quelli che non spendi ti servono dopo, per i rinforzi.'],
      ['🚩', 'Schiera.', 'Dalla 📦 Riserva metti le truppe nella tua striscia colorata, oppure premi «Schiera da solo» nel Negozio. Poi tocca «Pronto».'],
      ['👥', 'Combatti.', 'Tocca una truppa e scegli cosa fare. Con «Gruppo» ne muovi tante insieme.'],
      ['🏆', 'Vinci', 'se resti l’ultimo con truppe che possono colpire. Se finiscono i giri, vince chi ha più punti di truppe in campo.']
    ];
    const now = S.now, wall = now ? 'le barriere' : 'le mura';
    return [
      ['🛍️', 'Compra.', 'La borsa in alto apre il Negozio, dove ogni truppa costa un po’ dei tuoi punti. Chi difende ne ha meno, perché ha ' + wall + '.'],
      ['🚩', 'Schiera.', 'Con la 📦 Riserva chi difende mette le truppe dentro ' + wall + '; chi attacca le mette fuori' + (S.ring ? ', su tutti i lati' : ', dal lato che sceglie') + '. Poi tocca «Pronto».'],
      ['⚔️', 'Chi attacca vince', 'se tiene una truppa di terra nella piazza, il cerchio giallo al centro, per ' + DM.SIEGE_HOLD + ' turni di fila e senza difensori vicino. Oppure se distrugge la città.'],
      ['🛡️', 'Chi difende vince', 'se resiste fino all’ultimo giro.']
    ];
  };
  const html = G => DM.batHelpLines(G).map(([i, t, x]) => `<li>${i} <b>${t}</b> ${x}</li>`).join('');
  const pref = G => G.bat.siege ? 'sieHelp' : 'batHelp';
  let shown = null;   // la preferenza da segnare quando si chiude
  function close() {
    if ($('bathelp').hidden) return;
    $('bathelp').hidden = true;
    if (shown) DM.Prefs.set({ [shown]: true });
    shown = null;
  }
  // a ogni disegno della partita: la scheda «Aiuto» e, mentre schieri per la prima volta, il riquadro. mine: tocca a te su questo telefono
  DM.batHelp = function (G, mine) {
    const bat = !!(G && G.bat && !G.bat.hist), L = $('helpBat');
    if (!L) return;
    L.hidden = !bat;
    document.querySelectorAll('#helpP .nobat').forEach(z => { z.hidden = !!(G && G.bat); });
    if (bat) L.innerHTML = html(G);
    if (!bat || !G.bat.dep || G.phase !== 'play' || !mine || shown || DM.Prefs.get(pref(G))) return;
    shown = pref(G);
    $('bathelpT').textContent = G.bat.siege ? '🏰 Il tuo primo Assedio' : '⚔️ La tua prima Battaglia';
    $('bathelpL').innerHTML = html(G);
    $('bathelpR').href = 'regole.html#' + (G.bat.siege ? 'regE' : 'regB');
    $('bathelp').hidden = false;
    $('bathelp').querySelector('[data-bhx]').focus({ preventScroll: true });
  };
  if (typeof document === 'undefined') return;
  document.addEventListener('click', e => { if (e.target.closest('[data-bhx]') || e.target === $('bathelp')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('bathelp')) close(); });
})(globalThis.DM = globalThis.DM || {});
