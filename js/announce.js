// Damamondo – avvisi sullo schermo: un riquadro in alto (come il fumetto del Generale, ma senza di lui) per le cose
// importanti: un amico si scollega o rientra, tocca a te, una richiesta con i pulsanti (sì/no)…
// DM.announce({ icon, text, btns: [[testo, funzione, classe]], ms, key, small, onTap })
//  - con i pulsanti resta finché non se ne tocca uno; senza, sparisce da solo dopo ms (o con un tocco)
//  - key: un avviso con la stessa chiave prende il posto di quello vecchio (in coda o sullo schermo)
//  - small: avviso piccolo (i messaggi della chat), onTap: cosa fa il tocco sull'avviso, now: subito (davanti agli altri)
(function (DM) {
  'use strict';
  const queue = [];
  let cur = null, timer = 0, el = null;
  function box() {
    if (el) return el;
    el = document.createElement('div');
    el.id = 'annbox'; el.className = 'annbox'; el.hidden = true;
    el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      if (!cur) return;
      const b = e.target.closest('button[data-ann]');
      const a = cur;
      if (b) { const f = a.btns[+b.dataset.ann]; next(); if (f && f[1]) f[1](); return; }
      if (a.btns && a.btns.length) return;   // una richiesta: si risponde con i pulsanti
      next();
      if (a.onTap) a.onTap();
    });
    return el;
  }
  // mentre si legge la finestra della Storia e delle classifiche, o si guarda la schermata finale, gli avvisi normali aspettano (coprivano le schede in alto);
  // richieste coi pulsanti, chat e avvisi urgenti (now, come «tocca a te») passano lo stesso
  const waits = a => { const open = id => { const s = document.getElementById(id); return !!s && !s.hidden; }; return (open('story') || open('lingua') || !!(DM.Finale && DM.Finale.shown)) && !a.small && !a.now && !(a.btns && a.btns.length); };
  function show() {
    clearTimeout(timer);
    const b = box();
    if (!cur) { b.hidden = true; return; }
    const a = cur;
    if (waits(a)) {
      const i = queue.findIndex(z => !waits(z));   // chi non può aspettare passa davanti
      if (i >= 0) { cur = queue.splice(i, 1)[0]; queue.unshift(a); show(); return; }
      b.hidden = true; timer = setTimeout(show, 300); return;
    }
    b.className = 'annbox' + (a.small ? ' small' : '') + (a.btns && a.btns.length ? ' ask' : '');
    b.innerHTML = `<span class="ai">${a.icon || '📣'}</span><div class="at"><p>${a.text}</p>` +
      (a.btns && a.btns.length ? '<div class="ab">' + a.btns.map((z, i) => `<button type="button" data-ann="${i}"${z[2] ? ` class="${z[2]}"` : ''}>${z[0]}</button>`).join('') + '</div>' : '') + '</div>';
    b.hidden = false;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    if (!(a.btns && a.btns.length)) timer = setTimeout(next, a.ms || 4500);
  }
  function next() { cur = queue.shift() || null; show(); }
  DM.announce = function (a) {
    if (typeof document === 'undefined' || !a) return;
    if (a.key) {
      const i = queue.findIndex(z => z.key === a.key);
      if (i >= 0) queue.splice(i, 1);
      if (cur && cur.key === a.key) { cur = a; show(); return; }
    }
    // now: subito (prende il posto di un avviso senza pulsanti; una richiesta aperta resta e questo viene subito dopo)
    if (a.now) { if (!cur || !(cur.btns && cur.btns.length)) { if (cur && waits(cur)) queue.unshift(cur); cur = a; show(); } else queue.unshift(a); return; }
    // le richieste (con i pulsanti) passano davanti ai messaggi piccoli; se c'è un messaggio piccolo, lascia il posto subito
    if (!cur) { cur = a; show(); return; }
    if (waits(cur) && !waits(a)) { queue.push(a); show(); return; }
    if (cur.small && !a.small && !waits(a)) { queue.unshift(a); next(); return; }
    if (a.small && queue.filter(z => z.small).length > 3) queue.splice(queue.findIndex(z => z.small), 1);   // chat veloce: non troppi in coda
    queue.push(a);
  };
  DM.announce.clear = function (key) {
    for (let i = queue.length - 1; i >= 0; i--) if (!key || queue[i].key === key) queue.splice(i, 1);
    if (cur && (!key || cur.key === key)) next();
  };
  DM.announce.current = () => cur;
  DM.announce.hush = () => { if (cur && waits(cur)) show(); };   // si è appena aperta la Storia: l'avviso sullo schermo si fa da parte e torna dopo
})(globalThis.DM = globalThis.DM || {});
