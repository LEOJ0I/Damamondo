// Damamondo – la chat delle partite online: messaggi veloci (frasi ed emoji pronte), messaggi scritti (con il filtro
// delle parolacce, dei link e dei numeri di telefono) e messaggi segreti a una sola persona. Si può silenziare chi vuoi.
// La chat scritta si spegne nelle Impostazioni (i messaggi veloci restano). Nella sala d'attesa e in partita (💬).
(function (DM) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // ---------- il filtro ----------
  // si confronta il testo "pulito": minuscolo, senza accenti, numeri al posto delle lettere (c4zz0) e lettere ripetute (caaazzo)
  const norm = w => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/0/g, 'o').replace(/1|!/g, 'i').replace(/3/g, 'e').replace(/4|@/g, 'a').replace(/5|\$/g, 's').replace(/7/g, 't')
    .replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
  // radici (anche dentro una parola) e parole intere
  const STEMS = ['caz', 'minchi', 'stronz', 'fancul', 'vafancul', 'merd', 'putan', 'zocol', 'bastard', 'coglion', 'frocio', 'ricion', 'negr', 'porcodio', 'diocan', 'dioporc',
    'porcamadon', 'mortac', 'pompin', 'scopat', 'fuck', 'shit', 'bitch', 'ashole', 'cunt', 'niger', 'niga', 'whore', 'slut', 'porn'];   // gli insulti leggeri (idiota, cretino…) passano: si gioca tra amici
  const WORDS = ['culo', 'figa', 'fica', 'tete', 'troia', 'dick', 'fag', 'sex', 'pene', 'suca', 'sucami', 'kys', 'seso'];
  const bad = w => { const n = norm(w); return !!n && (STEMS.some(s => n.includes(s)) || WORDS.includes(n)); };
  const STARS = '★★★';
  // keep: le parolacce restano (i link e i numeri di telefono si tolgono sempre). Nella chat si tolgono
  // quando si legge, se nelle Impostazioni personali «Nascondi le parolacce» è acceso (DM.chatShow).
  DM.chatClean = function (text, keep) {
    let t = String(text || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!t) return '';
    // link, indirizzi email e numeri lunghi (telefono): non si mandano
    t = t.replace(/\S*(https?:\/\/|www\.|@\S+\.|\.(com|it|net|org|io|gg|ly|me)\b)\S*/gi, STARS).replace(/(\+?\d[\d\s.\-]{5,}\d)/g, STARS);
    // lettere staccate per imbrogliare il filtro (c a z z o): si riattaccano le lettere da sole e si controlla
    const w = t.split(' '), out = [];
    for (let i = 0; i < w.length;) {
      let j = i;
      while (j < w.length && w[j].length === 1) j++;
      if (j - i >= 3) { const run = w.slice(i, j).join(''); out.push(!keep && bad(run) ? STARS : w.slice(i, j).join(' ')); i = j; continue; }
      out.push(!keep && bad(w[i]) ? STARS : w[i]); i++;
    }
    return out.join(' ');
  };

  // ---------- la chat (sala d'attesa e partita) ----------
  const O = () => DM.Online;
  const written = () => DM.Prefs.get('chat') !== false;
  // il testo di un messaggio come lo legge chi ha questo telefono (i messaggi veloci e gli avvisi sono già puliti)
  DM.chatShow = m => m.q ? m.x : DM.chatClean(m.x, DM.Prefs && DM.Prefs.get('swear') === false);
  const Chat = DM.Chat = {
    open: false, unread: 0, muted: new Set(), to: -1,
    reset() { this.unread = 0; this.muted = new Set(); this.to = -1; this.close(); },
    // un messaggio arrivato (anche i miei): avviso piccolo in partita, se la chat è chiusa
    got(m) {
      if (this.hidden(m)) return;
      const inGame = O().inGame && !document.getElementById('game').hidden;
      if (this.open) { this.paint(); return; }
      if (!inGame || m.s === O().seat) return;
      this.unread++; this.badge();
      const col = m.s >= 0 ? DM.PLAYER_COLORS[m.s] : '#888';
      DM.announce({ small: true, ms: 3800, icon: m.s < 0 ? '📣' : m.to >= 0 ? '🤫' : '💬', onTap: () => this.show(),
        text: m.s < 0 ? esc(m.x) : `<b style="color:${col}">${esc(m.n)}</b>${m.to >= 0 ? ' <small>(solo per te)</small>' : ''}: ${esc(DM.chatShow(m))}` });
    },
    hidden: m => (m.s >= 0 && Chat.muted.has(m.s)) || (!m.q && m.s >= 0 && !written() && m.s !== O().seat),
    // l'elenco dei messaggi, i messaggi veloci, la casella per scrivere (con "a chi") e il silenzio
    html() {
      const o = O(), R = o.room, me = o.seat;
      if (!R) return '';
      const log = o.log.filter(m => !this.hidden(m)).slice(-30);
      const who = R.seats.slice(0, R.np).map((s, i) => ({ s, i })).filter(z => z.i !== me && (z.s.kind === 'host' || z.s.kind === 'peer' || z.s.kind === 'away' || z.s.temp));
      const line = m => m.s < 0 ? `<li class="sys">${esc(m.x)}</li>` :
        `<li${m.to >= 0 ? ' class="pv"' : ''}><i class="dot" style="background:${DM.PLAYER_COLORS[m.s]}"></i><b>${esc(m.n)}${m.s === me ? ' (tu)' : ''}${m.to >= 0 ? ' 🤫 ' + (m.s === me ? '→ ' + esc(R.seats[m.to] ? R.seats[m.to].name : '?') : 'solo per te') : ''}:</b> ${esc(DM.chatShow(m))}</li>`;
      if (this.to >= 0 && !who.some(z => z.i === this.to)) this.to = -1;
      return (log.length ? '<ul class="mchat">' + log.map(line).join('') + '</ul>' : '<small class="sub">Ancora nessun messaggio.</small>') +
        (who.length ? '<label class="chatto">A chi: <select data-chatto aria-label="A chi mandi il messaggio">' + [['-1', '📢 Tutti']].concat(who.map(z => [z.i, '🤫 Solo ' + z.s.name])).map(([v, t]) => `<option value="${v}"${+v === this.to ? ' selected' : ''}>${esc(t)}</option>`).join('') + '</select></label>' : '') +
        '<div class="qchat">' + DM.QUICK_CHAT.map((q, i) => `<button type="button" data-chat="q" data-arg="${i}">${esc(q)}</button>`).join('') + '</div>' +
        (written() ? '<form class="chatw" data-chatform><input type="text" class="chatin" maxlength="120" autocomplete="off" placeholder="Scrivi un messaggio…" aria-label="Messaggio"><button type="submit" class="go">Invia</button></form>' +
          '<small class="sub">Le parolacce, i link e i numeri di telefono diventano ★★★. Scrivi solo ad amici che conosci!</small>'
          : '<small class="sub">La chat scritta è spenta (Impostazioni ⚙️): restano i messaggi veloci.</small>') +
        (who.length ? '<details class="mute"' + (this.muteOpen ? ' open' : '') + '><summary>🔇 Silenzia qualcuno</summary>' + who.map(z => `<button type="button" data-chat="mute" data-arg="${z.i}">${this.muted.has(z.i) ? '🔇' : '🔊'} ${esc(z.s.name)}</button>`).join('') + '</details>' : '');
    },
    // al massimo un messaggio al secondo: se tocchi più in fretta, il messaggio parte un attimo dopo
    last: 0,
    send(q, text) {
      const o = O(), to = this.to, p = q !== undefined ? { i: +q } : { x: DM.chatClean(text, true) };
      if (p.x === '') return;
      const wait = Math.max(0, this.last + 1000 - Date.now());
      if (wait > 3000) return;   // troppi messaggi di fila
      this.last = Date.now() + wait;
      setTimeout(() => o.chat(p, to), wait);
    },
    // il pannello della chat in partita
    show() {
      this.open = true; this.unread = 0; this.badge();
      let p = document.getElementById('chatP');
      if (!p) {
        p = document.createElement('div'); p.id = 'chatP'; p.className = 'chatp'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Chat');
        document.body.appendChild(p);
      }
      p.hidden = false; this.paint();
    },
    close() { this.open = false; const p = document.getElementById('chatP'); if (p) p.hidden = true; },
    paint() {
      const p = document.getElementById('chatP');
      if (p && this.open) {
        const old = p.querySelector('.chatin'), v = old ? old.value : '', f = old && document.activeElement === old;
        p.innerHTML = '<div class="chathead"><b>💬 Chat</b><button type="button" data-chat="close" aria-label="Chiudi la chat">✕</button></div><div class="chatbody">' + this.html() + '</div>';
        const ul = p.querySelector('.mchat'); if (ul) ul.scrollTop = ul.scrollHeight;
        const inp = p.querySelector('.chatin'); if (inp) { inp.value = v; if (f) inp.focus(); }
      }
    },
    badge() { const b = document.getElementById('chatBadge'); if (b) { b.textContent = this.unread > 9 ? '9+' : this.unread; b.hidden = !this.unread; } }
  };
  // i tocchi (vale per la sala d'attesa e per il pannello in partita)
  if (typeof document !== 'undefined') {
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-chat]');
      if (!b) return;
      const a = b.dataset.chat;
      if (a === 'open') Chat.show();
      if (a === 'close') Chat.close();
      if (a === 'q') Chat.send(b.dataset.arg);
      if (a === 'mute') { const i = +b.dataset.arg; if (Chat.muted.has(i)) Chat.muted.delete(i); else Chat.muted.add(i); O().changed(); Chat.paint(); }
    });
    document.addEventListener('submit', e => {
      if (!e.target.matches('[data-chatform]')) return;
      e.preventDefault();
      const i = e.target.querySelector('.chatin'), box = e.target.closest('#chatP, #menu');
      Chat.send(undefined, i.value);
      i.value = '';
      setTimeout(() => { const j = box && box.querySelector('.chatin'); if (j) j.focus(); }, 0);
    });
    document.addEventListener('change', e => { if (e.target.matches('[data-chatto]')) { Chat.to = +e.target.value; } });
    document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('details.mute')) Chat.muteOpen = e.target.open; }, true);
  }
})(globalThis.DM = globalThis.DM || {});
