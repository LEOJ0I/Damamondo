// Damamondo – interfaccia: tocchi sulla mappa, pannelli, pulsanti.
(function (DM) {
  'use strict';
  const $ = id => document.getElementById(id);
  const T = DM.TROOPS;
  const DICE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

  let G = null;
  const ui = DM.ui = {
    sel: null, selB: null, mode: '', pick: [], spawn: '', msg: '', cede: null, keep: false,
    bombKind: '', berryKind: '', pz: null, choice: null, bridgeA: null, cargoQty: 0, cedeBTo: false, mineAt: null, rolling: false, bankQ: {}, bankFor: '', Z: 10,
    group: null, gshoot: false, gLast: null   // 🧪 Battaglia: il gruppo (truppe che si muovono e sparano insieme)
  };
  // il turno dei bot più veloce: si ricorda nelle Impostazioni (lì si accende e si spegne anche fuori dal turno dei bot)
  Object.defineProperty(ui, 'botFast', { get: () => !!DM.Prefs.get('botFast'), set: v => DM.Prefs.set({ botFast: !!v }), enumerable: true });
  const view = () => ({ sheets: $('oS').checked, biomes: $('oB').checked, terr: $('oR').checked, units: $('oU').checked, grid: $('oG').checked, detail: DM.Prefs.get('detail') !== false });
  const tapR = () => Math.max(.5, Math.min(1.5, 16 / ui.Z));   // circa 16 pixel, tra 0,5 e 1,5 cm
  const pcol = o => DM.PLAYER_COLORS[o];
  const btn = (act, label, arg, cls) => `<button type="button" data-act="${act}"${arg !== undefined ? ` data-arg="${arg}"` : ''}${cls ? ` class="${cls}"` : ''}>${label}</button>`;
  const row = html => html ? `<div class="r">${html}</div>` : '';

  // partita online: posso muovere io il giocatore p? (offline sempre sì)
  const netMine = p => !DM.Online || DM.Online.mine(p);
  const online = () => !!(DM.Online && DM.Online.inGame);
  // chi guarda la mappa: offline chi gioca adesso; online il mio posto (le mie mine, i sottomarini nascosti a me, i miei soldi)
  // 🧪 Battaglia, in locale: nel turno di un bot si guarda con gli occhi della persona che gioca (l'ultima che ha giocato, se sono più d'una),
  // così le truppe del bot che le tue non vedono restano nascoste. Partita di soli bot: si guarda con gli occhi di chi gioca.
  let lastHuman = -1;
  DM.viewer = H => {
    if (DM.Online && DM.Online.inGame && H === DM.game && DM.Online.seat >= 0) return DM.Online.seat;
    if (!H || !(H.bat || H.regni) || !DM.isBot) return H.p;   // (Regni: nel turno di un bot non si guarda coi suoi occhi)
    if (!DM.isBot(H, H.p)) { lastHuman = H.p; return H.p; }
    const hs = H.players.map((q, i) => i).filter(i => !DM.isBot(H, i));
    return hs.length ? (hs.includes(lastHuman) ? lastHuman : hs[0]) : H.p;
  };
  const viewer = () => DM.viewer(G);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // le persone che giocano su questo telefono: online solo il mio posto; in locale tutti quelli che non sono bot
  const localHumans = () => online() ? [DM.Online.seat] : G.players.map((q, i) => i).filter(i => !DM.isBot(G, i));
  const allyMark = o => DM.allied && DM.allied(G, viewer(), o) ? ' <span class="allymark" title="Alleato">🤝</span>' : '';
  const winners = () => G.winners && G.winners.length > 1 ? G.winners : null;
  function resetModes() {
    ui.mode = ''; ui.pick = []; ui.cede = null; ui.pz = null; ui.cedeBTo = false; ui.naming = null; ui.mineAt = null; ui.spawn = ''; ui.choice = null; ui.bridgeA = null;
  }

  // 🧪 👑 Regni: le notizie di inizio turno solo per chi gioca adesso su questo telefono (dinastie, personaggi)
  const turnNote = () => G.phase === 'play' && localHumans().includes(G.p) ? esc(DM.turnNote(G, G.p)) : '';

  // ---------- Disegno e pannelli ----------
  // Prima di un'azione: begin(tipo, dettagli) fa la "foto" della partita; il draw() che segue passa dalle animazioni
  // (js/fx.js), che decidono quando ridisegnare davvero (render).
  let pend = null;
  function begin(kind, x) { if (G) pend = { kind, x: x || {}, before: DM.FX.snap(G, kind) }; return pend; }
  function draw() {
    if (!G) return;
    if (pend) { const p = pend; pend = null; return DM.FX.react(G, p.kind, p.before, p.x, render, ui.msg); }
    render();
    return Promise.resolve();
  }
  function render() {
    if (!G) return;
    if (G.tut && DM.Tutorial) DM.Tutorial.check();   // tutorial: lezione fatta? (prima di disegnare)
    G.tapR = tapR();
    if (ui.sel && !G.units.includes(ui.sel)) ui.sel = null;
    if (ui.group) { ui.group = ui.group.filter(u => G.units.includes(u) && u.o === G.p && !u.carried); if (!ui.group.length || !G.bat || G.bat.dep) { ui.group = null; ui.gshoot = false; ui.gLast = null; } }
    if (ui.selB && !G.sites.includes(ui.selB)) ui.selB = null;
    DM.draw($('c'), G, ui, view(), ui.Z);
    if (DM.trophyCheck) DM.trophyCheck(G);   // trofei: controlla lo stato (prima del salvataggio, che tiene i conteggi della partita)
    hud(); info(); eco(); roadPanel(); reserveMenu(); legend(); buttons();
    if (online()) DM.Online.afterRender(G, ui.msg && ui.msg === ui.priv ? '' : ui.msg);   // online: la mia mossa va agli altri
    // online, capo: tocca a chi si è scollegato → richiesta sullo schermo (aspettare o far giocare un bot)
    if (online() && DM.Online.role === 'host' && waitNet() && / scollegato$/.test(DM.Online.seatNote(G.p))) {
      const k = G.round + ':' + G.p;
      if (ui.annAway !== k) {
        ui.annAway = k;
        const p = G.p;
        DM.announce({ key: 'away', icon: '📡', text: `Tocca a <b style="color:${pcol(p)}">${G.names[p]}</b>, ma si è scollegato. Aspetti che rientri o fai giocare un bot al suo posto (quando rientra, riprende lui)?`,
          btns: [['⏳ Aspetto', () => {}], ['🤖 Fai giocare un bot', () => { if (G && G.p === p) DM.Online.botFor(p); }, 'go']] });
      }
    }
    alliancePrompts();
    if (DM.batHelp) DM.batHelp(G, !waitNet() && !botNow());   // Battaglia e Assedio: l'aiuto della prima volta (js/aiuto.js)
    if (DM.Film) DM.Film.note(G, filmSlot());   // il film della partita: di chi è la terra in questo turno
    autosave(); savesPanel(); bubble(); cardPop();
    if (DM.FX.ambient) DM.FX.ambient();   // Classico: pioggia, nebbia e vento che si muovono
    if (G.tut && DM.Tutorial) DM.Tutorial.paint();   // il Generale, la freccia e il cerchio
    // modalità Zombie: la Capitale su un'isola "troppo sicura" → il Generale chiede se sei sicuro
    else if (DM.Tutorial && G.zb && G.phase === 'cap' && G.zb.warnAt) {
      const [wx, wy] = G.zb.warnAt;
      DM.Tutorial.say({ at: [wx, wy, 1.2], text: '🤔 Hmm… un’isoletta tutta per te. Sembra un posto <b>fin troppo sicuro</b>… Sei proprio sicuro di voler mettere qui la tua Capitale?',
        btns: [['Sì, qui', () => { begin('act'); ui.msg = DM.placeCapital(G, wx, wy); if (G.phase === 'play') focus(); draw(); }],
          ['Scelgo un altro posto', () => { G.zb.warnAt = null; ui.msg = 'Tocca la mappa dove mettere la Capitale.'; render(); }]] });
    } else if (DM.Tutorial && G.zb && G.zb.alert && G.phase === 'play' && !botNow() && !DM.FX.busy) {
      // l'Ondata Ultra (e il Re dell'isola): il Generale lo annuncia con il suo fumetto
      const A = G.zb.alert, home = DM.capitalOf(G, G.p), ok = () => { G.zb.alert = null; render(); };
      const T = {
        1: ['⚠️ <b>ONDATA ULTRA!</b> 😱 Pensavi di essere furbo, eh? Gli zombi hanno imparato a <b>nuotare</b>: stanno sbucando dal mare <b>da tutti i lati</b> della tua isola!', 'Combatto! ⚔️'],
        2: ['⚠️ <b>ONDATA ULTRA, seconda parte!</b> Ne arrivano altri… e c’è anche un <b>Boss</b> 👑!', 'Resisto! 🛡️'],
        3: ['⚠️ <b>ONDATA ULTRA, ultima parte!</b> La più grande: <b>due Boss</b> 👑👑 e un’orda enorme. Se la distruggi tutta diventi il <b>Re dell’isola</b>!', 'Tutti contro tutti! 🔥'],
        re: ['👑🏝️ Incredibile! Hai distrutto <b>tutta l’Ondata Ultra</b>. Da oggi sei il <b>Re dell’isola</b>: il faro è tuo!', 'Evviva! 🎉']
      }[A.k === 're' ? 're' : A.n] || ['⚠️ ONDATA ULTRA!', 'OK'];
      DM.Tutorial.say({ at: home ? [home.x, home.y, 2.5] : null, text: T[0], btns: [[T[1], ok]] });
    } else if (DM.Tutorial) DM.Tutorial.hush();
    if (botNow() && !botBusy) setTimeout(maybeBot, 0);   // tocca a un bot: gioca da solo
  }
  // Classico: la carta pescata, in una finestrella che si gira; un tocco la chiude (e mostra la prossima, se ce n'è)
  const DECK = { giri5: ['⏳', 'Carta 5 giri'], giri10: ['⌛', 'Carta 10 giri'], M: ['⛰️', 'Carta Montagna'], A: ['🏔️', 'Carta Alta montagna'], F: ['🌊', 'Carta Fiume/lago'] };
  function cardPop() {
    const el = $('cardPop');
    if (ui.cardFx && DM.cardFx) {
      const f = ui.cardFx; ui.cardFx = null; ui.cardAnim = true; el.hidden = true; el.dataset.k = '';
      setTimeout(() => DM.cardFx(G, f).then(() => { ui.cardAnim = false; render(); }), 0);
      return;
    }
    const c = !ui.cardAnim && !DM.FX.busy && G && G.cardsShown && G.cardsShown[0];
    if (!c && (culturePop(el) || goalPop(el))) return;
    if (!c) { el.hidden = true; el.dataset.k = ''; return; }
    const k = c.deck + c.text + G.cardsShown.length;
    if (el.dataset.k === k) return;
    el.dataset.k = k;
    const [ic, name] = DECK[c.deck] || ['🃏', 'Carta'];
    el.innerHTML = `<div class="card-in"><div class="deck">${ic} ${name}</div><b>${c.title}</b><p>${c.text}</p>` +
      (c.result ? `<p class="res">${c.result}</p>` : '') + `<button type="button" data-act="cardok" class="go">${G.cardsShown.length > 1 ? 'Avanti (' + (G.cardsShown.length - 1) + ')' : 'OK'}</button></div>`;
    el.hidden = false;
    if (DM.Sfx) DM.Sfx.play('cargo');
    // durante il turno di un bot la carta si legge e poi si chiude da sola (non blocca chi guarda)
    if (botNow()) setTimeout(() => { if (G.cardsShown && G.cardsShown[0] === c) { G.cardsShown.shift(); ui.cardFx = c; render(); } }, ui.botFast ? 1200 : 3500);
  }
  // 🧪 👑 Regni: 🎭 all'inizio del tuo primo turno scegli la cultura del tuo popolo (js/cultura.js)
  function culturePop(el) {
    if (!G || !DM.cuNeeds || !DM.cuNeeds(G, G.p) || waitNet() || ui.cardAnim || (DM.FX && DM.FX.busy)) return false;
    const key = (G.nid || G.seed) + ':' + G.p;
    if (ui.cuFor !== key) { ui.cuFor = key; ui.cuT = ''; ui.cuErr = ''; ui.cuN = ''; ui.lgL = DM.lgNew ? DM.lgNew(DM.LG_STYLES[Math.floor(Math.random() * DM.LG_STYLES.length)].k, Math.floor(Math.random() * 1e9)) : null; ui.lgF = -1; ui.cuA = null; ui.kbCu = false; }
    const k = 'cult' + key + ui.cuT + ui.cuErr + ui.cuN + (ui.lgL ? ui.lgL.k + ui.lgL.s + ':' + ui.lgF : '');
    if (el.dataset.k === k) return true;
    const old = $('cuList'), was = old ? old.scrollTop : 0;   // (se è già aperta non si rigira)
    el.dataset.k = k;
    const many = localHumans().length > 1 ? ` di <b style="color:${pcol(G.p)}">${esc(G.names[G.p])}</b>` : '';
    el.innerHTML = `<div class="card-in goal cult${old && !el.hidden ? ' still' : ''}${ui.kbCu ? ' kb' : ''}"><div class="deck">🎭 La cultura${many}</div><b>Scegli la cultura del tuo popolo</b><div id="cuList" role="radiogroup" aria-label="Le culture">` +
      DM.CULTURES.map(c => `<button type="button" role="radio" aria-checked="${ui.cuT === c.k}" data-act="cupick" data-arg="${c.k}" class="cuo${ui.cuT === c.k ? ' on' : ''}"><i>${c.ico}</i><span><strong>${c.name}</strong><small>✅ ${c.give}<br>❌ ${c.cost}</small></span></button>`).join('') +
      `</div><div class="cul"><label for="cuName">Il nome del popolo</label>${kbBtn('cuName', ui.kbCu)}</div><div class="cun"><input id="cuName"${ui.kbCu ? ' inputmode="none"' : ''} maxlength="${DM.CU.nameMax}" value="${esc(ui.cuN)}" placeholder="Vuoto = a caso" autocomplete="off"><button type="button" data-act="curnd" aria-label="Cultura e nome a caso">🎲 A caso</button></div>` + kbBox(ui.lgL, 'cuName', ui.kbCu, ui.cuN) + lgPick() +
      (ui.cuErr ? `<p class="cue" role="alert">${esc(ui.cuErr)}</p>` : '') + `<button type="button" data-act="cuok" class="go"${ui.cuT ? '' : ' disabled'}>${ui.cuT ? 'Comincia' : 'Scegli una cultura'}</button></div>`;
    el.hidden = false;
    $('cuList').scrollTop = was;
    const pk = el.querySelector('.cuo.on'); if (pk && old) pk.scrollIntoView({ block: 'nearest' });   // quella presa a caso si vede
    return true;
  }
  // ---------- 🧪 👑 Regni: 🗣️ le lingue (js/lingue.js) ----------
  // una parola con le lettere del popolo, come disegno (i segni li dà DM.lgLetters: linee, non un carattere)
  function lgSvg(L, f, cls) {
    const A = DM.lgLetters(L), W = 12.5; let x = 0, h = '';
    f.split('').forEach(c => { if (c === ' ') { x += 7; return; } const g = A[c]; if (!g) return; h += `<path d="${g.d}" transform="translate(${g.mir ? x + 10 : x} 0)${g.mir ? ' scale(-1 1)' : ''}"/>`; x += W; });
    return `<svg class="lgs ${cls || ''}" viewBox="-1.5 -3 ${Math.max(10, x) + .5} 20" aria-hidden="true">${h}</svg>`;
  }
  // il nome proposto dal gioco segue la lingua; quello scritto dal giocatore resta
  function reTribe() { if (ui.cuA && ui.cuA.n === ui.cuN) { ui.cuA = DM.lgTribe(G, G.p, ui.lgL); ui.cuN = ui.cuA ? ui.cuA.n : ''; } }
  // ⌨️ la tastiera con le lettere del popolo: ogni tasto scrive le lettere nostre, sopra si vede il nome coi segni. id = la casella
  const kbBtn = (id, open) => `<button type="button" class="lgkt" data-kbt="${id}" aria-expanded="${!!open}">${open ? '⌨️ Tastiera normale' : '⌨️ Le tue lettere'}</button>`;
  const kbPrev = (L, v) => { const f = DM.lgSigns(v || ''); return f ? lgSvg(L, f) : '<small>Tocca le lettere</small>'; };
  const kbBox = (L, id, open, v) => !L ? '' : `<div class="lgkb" data-kb="${id}" data-k="${esc(L.k)}" data-s="${+L.s || 0}"${open ? '' : ' hidden'}><div class="lgkp">${kbPrev(L, v)}</div><div class="lgks">` +
    DM.lgAlphabet(L).map(c => `<button type="button" data-kbk="${DM.lgLatin(c)}" aria-label="${DM.lgLatin(c)}">${lgSvg(L, c)}<small>${DM.lgLatin(c)}</small></button>`).join('') +
    '<button type="button" class="wide" data-kbk=" " aria-label="Spazio">␣</button><button type="button" class="wide" data-kbk="del" aria-label="Cancella">⌫</button></div></div>';
  const kbLang = o => DM.lgOf && G ? DM.lgOf(G, o) : null;
  const kbShow = inp => { const x = document.querySelector(`[data-kb="${inp.id}"]`); if (x) x.querySelector('.lgkp').innerHTML = kbPrev({ k: x.dataset.k, s: +x.dataset.s }, inp.value); };
  document.addEventListener('input', e => { if (['nameIn', 'cuName', 'storyNameIn'].includes(e.target.id)) kbShow(e.target); });
  document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-kbk]')) e.preventDefault(); });   // (il cursore resta dov'è)
  document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('[data-kbk]')) e.preventDefault(); });
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-kbt]'), k = e.target.closest && e.target.closest('[data-kbk]');
    if (t) {
      const id = t.dataset.kbt, x = document.querySelector(`[data-kb="${id}"]`), inp = $(id);
      if (!x || !inp) return;
      const open = x.hidden; x.hidden = !open; if (id === 'cuName') ui.kbCu = open; else ui.kb = open;
      t.textContent = open ? '⌨️ Tastiera normale' : '⌨️ Le tue lettere'; t.setAttribute('aria-expanded', open);
      const c = x.closest('.cult'); if (c) c.classList.toggle('kb', open);
      if (open) { inp.setAttribute('inputmode', 'none'); inp.blur(); kbShow(inp); if (id !== 'cuName') x.scrollIntoView({ block: 'nearest' }); } else { inp.removeAttribute('inputmode'); inp.focus(); }
    } else if (k) {
      const inp = $(k.closest('[data-kb]').dataset.kb); if (!inp) return;
      const v = inp.value, a = inp.selectionStart === null ? v.length : inp.selectionStart, b = Math.max(a, inp.selectionEnd || 0); let c = k.dataset.kbk, L = v.slice(0, a), R = v.slice(b);
      if (c === 'del') { if (a === b) L = L.replace(/(sh|th|kh|.)$/i, ''); c = ''; } else if (c === ' ') { if (!L || / $/.test(L)) return; } else if (!L || / $/.test(L)) c = c[0].toUpperCase() + c.slice(1);
      if ((L + c + R).length > inp.maxLength && c) return;
      inp.value = L + c + R; const at = L.length + c.length; inp.setSelectionRange(at, at);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  const speakBtn = (L, f, what) => canSpeak() ? `<button type="button" class="lgv" data-lgsay="${esc(f)}" data-lgk="${esc(L.k)}" data-lgs="${+L.s || 0}" aria-label="Ascolta ${esc(what)}">🔊</button>` : '';
  const voices = () => { try { return (speechSynthesis.getVoices && speechSynthesis.getVoices()) || []; } catch (e) { return []; } };
  if (canSpeak()) voices();   // (alcuni telefoni preparano l'elenco solo dopo la prima domanda)
  // che voce userà: { v: la voce o null, lang: in che lingua scriverle le parole }
  const voiceFor = L => { const V = voices(), T = DM.lgTongue(L), v = DM.lgBestVoice(V, T.lang); return v ? { v, lang: T.lang, T } : { v: DM.lgBestVoice(V, 'it'), lang: 'it', T }; };
  const voiceNote = L => { if (!canSpeak() || !voices().length) return ''; const z = voiceFor(L); return `<p class="cno">🔊 ${z.lang === z.T.lang ? 'La legge la voce ' + z.T.name + ' del telefono' + (z.v ? ' (' + esc(z.v.name) + ')' : '') : 'Il telefono non ha la voce ' + z.T.name + ': la legge quella italiana'}.</p>`; };
  let utter = null;   // (tenuta qui: certi telefoni si fermano a metà se sparisce)
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-lgsay]');
    if (!b || !canSpeak()) return;
    try {
      const L = { k: b.dataset.lgk, s: +b.dataset.lgs }, z = voiceFor(L);
      utter = new SpeechSynthesisUtterance(DM.lgVoice(L, b.dataset.lgsay, z.lang));
      if (z.v) { utter.voice = z.v; utter.lang = z.v.lang; } else utter.lang = 'it-IT';
      utter.rate = z.T.rate; utter.pitch = z.T.pitch;
      if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
      speechSynthesis.speak(utter);
    } catch (err) { /* senza voce: resta la pronuncia scritta */ }
  });
  // ⭐ le lingue tenute su questo telefono: [{ k, s, ch, n: nome del popolo }]
  const LGKEY = 'damamondo-lingue';
  const lgFav = () => { try { const L = JSON.parse(localStorage.getItem(LGKEY) || '[]'); return Array.isArray(L) ? L.filter(z => z && typeof z.k === 'string' && DM.LG_STYLES.some(t => t.k === z.k) && Number.isFinite(z.s)) : []; } catch (e) { return []; } };
  const lgSame = (a, b) => a.k === b.k && a.s === b.s && (a.ch || []).length === (b.ch || []).length;
  function lgStar(L, n) {
    const F = lgFav(), i = F.findIndex(z => lgSame(z, L));
    if (i >= 0) F.splice(i, 1); else { F.unshift({ k: L.k, s: L.s, ch: L.ch || [], n }); F.length = Math.min(F.length, 12); }
    try { localStorage.setItem(LGKEY, JSON.stringify(F)); } catch (e) { return '⚠️ Il telefono non ha spazio per tenerla.'; }
    return i >= 0 ? 'Tolta dalle tue lingue.' : '⭐ Tenuta: la ritrovi quando scegli la cultura, nelle prossime partite.';
  }
  // la scelta, sotto la cultura
  function lgPick() {
    if (!ui.lgL || !DM.lgSample) return '';
    const T = DM.lgStyle(ui.lgL.k), Z = DM.lgSample(ui.lgL), F = lgFav();
    return `<div class="lgp"><div class="lgt">🗣️ La lingua: <b>${ui.lgF >= 0 && F[ui.lgF] ? '⭐ ' + esc(F[ui.lgF].n) : T.ico + ' ' + T.name}</b></div>${lgSvg(ui.lgL, Z.f)}<small><b>${esc(Z.n)}</b> = ${Z.mean} · si legge ${esc(Z.say)}</small>` +
      (ui.cuA && ui.cuA.n === ui.cuN ? `<small>Il popolo: <b>${esc(ui.cuN)}</b> = ${ui.cuA.mean}</small>` : '') +
      `<div class="cun"><button type="button" data-act="lgrnd">🎲 Un’altra</button>${speakBtn(ui.lgL, Z.f, Z.n)}${F.length ? `<button type="button" data-act="lgfav">⭐ Le tue (${F.length})</button>` : ''}</div></div>`;
  }
  // nel pannello della città: la scritta, cosa vuol dire e come si legge
  function lgPanel(s) {
    const Z = DM.lgSign ? DM.lgSign(G, s) : null;
    if (!Z) return '';
    return `<div class="ctp lgc"><b>🗣️ ${Z.o === s.o ? 'Il nome' : 'Un nome ' + esc(DM.lgDe(DM.cuName(G, Z.o)))}</b><div class="lgq"><div class="lgr">${lgSvg(Z.L, Z.f)}</div>${Z.mean ? speakBtn(Z.L, Z.f, Z.n) : ''}</div>` +
      `<div class="ctr lgn"><b>${esc(Z.n)}</b>${Z.mean ? ` vuol dire «${Z.mean}»<small>si legge ${esc(Z.say)}</small>` : ` <small>scritto con le lettere ${esc(DM.lgDe(DM.cuName(G, Z.o)))}</small>`}</div>` +
      row(`<button type="button" data-lgopen="${Z.o}">📖 La lingua ${esc(DM.lgDe(DM.cuName(G, Z.o)))}</button>` + (DM.lgCanName(G, s) && !botNow() && !waitNet() ? btn('lgren', '✏️ Nome nella nostra lingua', s.id) : '')) + '</div>';
  }
  // la finestra: lettere, vocabolario, somiglianze
  let lgWho = -1, lgMsg = '';
  function openLingua(o) {
    if (!G || !DM.lgOf) return;
    const P = G.players.map((q, i) => i).filter(i => DM.lgOf(G, i));
    if (!P.length) return;
    const me = viewer(); lgWho = P.includes(o) ? o : P.includes(me) ? me : P[0];
    const L = DM.lgOf(G, lgWho), T = DM.lgStyle(L.k), W = DM.lgWords(L), A = DM.lgLetters(L), name = DM.cuName(G, lgWho), mine = lgWho === me && me === G.p && G.phase === 'play' && !botNow() && !waitNet(), fav = lgFav().some(z => lgSame(z, L));
    const know = lgWho === me || G.phase === 'over' || DM.storyFor(G, lgWho, 1).includes(me);   // 👀 com'è cambiata la lingua di un altro si sa coi coloni nella sua Capitale (js/notizie.js)
    const trip = k => { const J = DM.lgTrip(L, k); return know && J.length > 1 ? `<small class="lgj">${J.map(z => esc(DM.lgLatin(z.f)) + (z.n ? ' (' + esc(DM.lgDe(z.n, 'da')) + ')' : '')).join(' → ')}</small>` : ''; };
    const word = ([k, it]) => `<li>${lgSvg(L, W[k])}<span><b>${esc(DM.lgLatin(W[k]))}</b> <small>${esc(DM.lgSay(L, W[k]))}</small>${trip(k)}</span><em>${it}</em>${speakBtn(L, W[k], it)}</li>`;
    $('linguaBody').innerHTML = `<div class="ccs">${P.map(i => `<button type="button" class="ccp${i === lgWho ? ' on' : ''}" data-lgwho="${i}" aria-pressed="${i === lgWho}"><i style="background:${pcol(i)}"></i>${esc(DM.cuName(G, i))}</button>`).join('')}</div>` +
      (lgMsg ? `<p class="msg">${esc(lgMsg)}</p>` : '') +
      `<p class="lgi">La lingua ${DM.lgDe(name).split(' ')[0]} <b>${esc(name)}</b> è ${T.name === 'Cantato' ? 'cantata' : T.name.toLowerCase().replace(/o$/, 'a')} ${T.ico}${L.lk ? ' · 🔒 custodita dall’Accademia' : ''}</p>` +
      `<div class="r">${lgWho === me ? (mine ? `<button type="button" data-lglock>${L.lk ? '🔓 Lasciala cambiare' : '🔒 Fermala'}</button>` : '') : ''}<button type="button" data-lgstar aria-pressed="${fav}">${fav ? '★ Tenuta' : '⭐ Tienila'}</button></div>` +
      (lgWho === me ? `<p class="cno">${L.lk ? 'L’Accademia della lingua tiene ferme parole e suoni.' : 'Una volta ogni ' + DM.LG.every + ' giri circa la lingua cambia: un suono diventa un altro in tutte le parole e, se in una tua città gli stranieri passano il ' + DM.LG.pct + '%, arriva una loro parola. Le città già fondate tengono il loro nome. Con 🔒 l’Accademia della lingua la ferma; con ⭐ la ritrovi nelle prossime partite.'}</p>` : '') +
      `<h3>✍️ Le lettere</h3><div class="lga">${DM.lgAlphabet(L).map(c => `<div>${lgSvg(L, c)}<b>${DM.lgLatin(c)}</b>${DM.lgHow(c) ? `<small>${DM.lgHow(c)}</small>` : ''}</div>`).join('')}</div>` +
      `<h3>📖 Il vocabolario</h3>` + voiceNote(L) + DM.LG_WORDS.map((g, i) => `<details class="lgw"${i < 2 ? ' open' : ''}><summary>${g[0]}</summary><ul>${g[1].map(word).join('')}</ul></details>`).join('') +
      (P.length > 1 ? `<h3>🤝 Le somiglianze</h3><ul class="lgk">${P.filter(i => i !== lgWho).map(i => { const n = DM.lgLike(L, DM.lgOf(G, i)); return `<li><i style="background:${pcol(i)}"></i>${esc(DM.cuName(G, i))}: ${n ? (n === 1 ? '1 parola si somiglia' : n + ' parole si somigliano') : 'nessuna parola si somiglia'}</li>`; }).join('')}</ul>` : '') +
      (know && (L.ch || []).length ? `<h3>🔄 Com’è cambiata</h3><ul class="lgk">${L.ch.map(c => `<li>${c.r ? 'Giro ' + c.r : 'Prima di questa partita'}: ${esc(DM.lgChangeText(c))}</li>`).join('')}</ul>` : '');
    $('lingua').hidden = false; if (DM.announce.hush) DM.announce.hush();
  }
  DM.openLingua = openLingua;
  document.addEventListener('click', e => {
    const op = e.target.closest && e.target.closest('[data-lgopen]');
    if (op) { lgMsg = ''; openLingua(+op.dataset.lgopen); $('lingua').querySelector('.sheet').scrollTop = 0; $('lingua').querySelector('[data-lgx]').focus(); return; }
    const w = $('lingua');
    if (!w || w.hidden) return;
    if (e.target.closest('[data-lgx]') || e.target === w) { w.hidden = true; return; }
    const who = e.target.closest('[data-lgwho]');
    if (who) { lgMsg = ''; openLingua(+who.dataset.lgwho); return; }
    if (e.target.closest('[data-lgstar]')) { lgMsg = lgStar(DM.lgOf(G, lgWho), DM.cuName(G, lgWho)); openLingua(lgWho); return; }
    if (e.target.closest('[data-lglock]') && lgWho === G.p && !botNow() && !waitNet()) { lgMsg = DM.lgLock(G); ui.priv = ui.msg = lgMsg; openLingua(lgWho); render(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('lingua') && !$('lingua').hidden) $('lingua').hidden = true; });

  // nel fumetto solo se la città è mista
  const cuPc = v => v > 99 && v < 100 ? 99 : Math.max(1, Math.round(v));
  const cuHas = s => G.regni && DM.cuMix && DM.mode === 'normale' && G.phase === 'play' && s.par === undefined && (s.k === 'cap' || s.k === 'citta');
  const cuBubble = s => { const L = cuHas(s) ? DM.cuSeen(G, s, viewer()) : []; return L.length > 1 ? `<div class="bi"><small>🎭 ${L.slice(0, 3).map(c => cuPc(c.v) + '% ' + esc(DM.cuName(G, c.o))).join(' · ')}</small></div>` : ''; };
  // 🎭 nel pannello della città: le percentuali e i bonus (la vedono tutti)
  function cuPanel(s) {
    if (!cuHas(s)) return '';
    const L = DM.cuMix(G, s, viewer()), fx = DM.cuFxText(G, s, viewer());
    return `<div class="ctp cup"><b>🎭 Cultura</b><div class="cub">${L.map(c => `<s style="width:${c.v}%;background:${pcol(c.o)}"></s>`).join('')}</div>` +
      L.map(c => `<div class="ctr"><i style="background:${pcol(c.o)}"></i> ${esc(DM.cuName(G, c.o))} <b>${cuPc(c.v)}%</b>${c.t ? ` <small>${c.t.ico} ${c.t.name}${c.role === 'main' ? ' · la più diffusa: pro e contro' : c.role === 'half' ? ' · metà del pro' : c.twin ? ' · come un’altra: non si somma' : ' · sotto il 20%: nessun bonus'}</small>` : ''}</div>`).join('') +
      (fx ? `<small class="why">In questa città: ${fx}</small>` : '') +
      (s.o === viewer() && s.cu && (s.cu[s.o] || 0) < 100 ? `<small class="why">La tua cultura sale di ${DM.cuSpeed(G, s) >= 1 ? DM.cuSpeed(G, s) + (DM.cuSpeed(G, s) === 1 ? ' punto' : ' punti') + ' a giro' : '1 punto ogni ' + Math.round(1 / DM.cuSpeed(G, s)) + ' giri'}</small>` : '') + colGroupLines(s) + '</div>';
  }
  // 🕯️ le religioni nella città (js/religioni.js): le percentuali e i doni (le vedono tutti)
  const RCOL = ['#d9a441', '#7a5cc0', '#2f9e8f', '#c4577d', '#5a8f3d', '#4a78b8', '#a8683a', '#8a8f2f'];
  const rcol = id => RCOL[(id - 1) % RCOL.length];
  const relBubble = s => { const L = cuHas(s) && DM.relList ? DM.relList(G, s) : []; return L.length ? `<div class="bi"><small>🕯️ ${L.slice(0, 2).map(z => cuPc(z.v) + '% ' + esc(z.R.n)).join(' · ')}</small></div>` : ''; };
  function relPanel(s) {
    if (!cuHas(s) || !DM.relList || !(G.rel || []).length) return '';
    const L = DM.relList(G, s), no = DM.relNone(s), st = DM.relState(G, s.o);
    return `<div class="ctp cup"><b>🕯️ Religioni</b><div class="cub">${L.map(z => `<s style="width:${z.v}%;background:${rcol(z.id)}"></s>`).join('')}<s style="width:${no}%;background:#9994"></s></div>` +
      L.map((z, i) => `<div class="ctr"><i style="background:${rcol(z.id)}"></i> ${esc(z.R.n)} <b>${cuPc(z.v)}%</b> <small>${z.v <= DM.RE.min ? 'sotto il ' + DM.RE.min + '%: ancora niente doni' : i ? 'metà dei doni' : 'doni interi'}<br>${DM.relGiftText(z.R)}${z.R.m && DM.lgMeaning ? '<br>🗣️ il dio ha il nome di «' + DM.lgMeaning(z.R.m) + '»' : ''}</small></div>` +
        (z.R.c === s.id && s.o === G.p && s.o === viewer() && !botNow() ? row(btn('namerel', '✏️ Cambia nome alla religione', z.id)) : '')).join('') +
      (no >= 1 ? `<small class="why">${L.length ? 'Non crede a niente il ' + cuPc(no) + '%' : 'Qui non c’è ancora una religione'}</small>` : '') +
      (st ? `<small class="why">La religione del regno: ${esc(st.R.n)} (${cuPc(st.v)}%)</small>` : '') + '</div>';
  }
  // 👀 chi legge le notizie di questa città (js/notizie.js): lo vede il padrone
  const spyLine = s => { const L = DM.spies(G, s).map(o => esc(G.names[o])); return L.length ? `<small class="why warn">👀 ${L.join(', ')} ${L.length === 1 ? 'sa' : 'sanno'} cosa succede qui${s.k === 'cap' ? ' e in tutto il regno' : ''}: ${L.length === 1 ? 'i suoi coloni sono' : 'i loro coloni sono'} più del ${DM.NW.pct}%.</small>` : ''; };
  // 🏛️ i gruppi di coloni stranieri: il padrone vede quanti si sono integrati, chi li ha mandati no
  function colGroupLines(s) {
    const me = viewer(), n = k => k + (k === 1 ? ' gruppo' : ' gruppi');
    return Object.keys(s.colG || {}).map(Number).filter(o => o !== s.o && (s.o === me || o === me)).map(o => {
      const g = s.colG[o];
      return `<small class="why">🧳 ${o === me ? n(g.n) + ' di tuoi coloni' : n(g.n) + ' di coloni di ' + esc(G.names[o]) + (g.i || DM.lawOn(G, me, 'integ') ? ' · 🏛️ integrati: ' + g.i + ' su ' + g.n : '')}</small>` +
        (o === me ? `<small class="why">👀 Sopra il ${DM.NW.pct}% i coloni ti raccontano cosa succede qui${s.k === 'cap' ? ' e in tutto il regno' : ''} (quelli integrati no).</small>` : '');
    }).join('') + (s.o === me ? spyLine(s) : '');
  }
  // 📣 nella città di un altro regno: chi ha mandato i coloni può chiamare la rivolta
  function colCallUI(s) {
    if (!DM.colGroups || !DM.colGroups(G, s, G.p) || waitNet()) return '';
    const e = DM.colCallError(G, s);
    return e ? `<p class="req">📣 Chiama la rivolta: ${esc(e)}</p>` : row(btn('colcall', '📣 Chiama la rivolta', s.id, 'warn'));
  }
  // 🧳 i coloni: dove mandare il gruppo (quanti giri, e quanto cambia la cultura lì)
  function coloUI(s) {
    const e = DM.colError(G, s), o = DM.colCulture(G, s), T = DM.colTargets(G, s);
    let h = `<div class="colo"><b>🧳 Manda coloni</b><small>Partono ${DM.CO.n} abitanti: <b>${esc(DM.cuName(G, o))}</b>, la cultura più diffusa qui${DM.relTop && DM.relTop(G, s) ? ', e portano la religione <b>' + esc(DM.relOf(G, DM.relTop(G, s)).n) + '</b>' : ''}. Camminano da soli e non si possono richiamare.</small>`;
    if (e) return h + `<p class="req">${esc(e)}</p></div>`;
    const F = DM.colForeign(G, s), war = G.players.some((q, i) => i !== s.o && !q.out && !q.reb && DM.dipWar && DM.dipWar(G, s.o, i));
    const line = t => {
      const was = Math.round(((t.s.cu || { [t.s.o]: 100 })[o]) || 0), now = Math.round(DM.colAfter(t.s, o, DM.CO.n));
      return `<div class="cl"><span><b>${esc(DM.siteCall(G, t.s))}</b> · ${t.giri} ${t.giri === 1 ? 'giro' : 'giri'}${t.road ? ' 🛣️' : t.sea ? ' 🌊' : ''}<br><small>${t.s.o !== s.o ? `<b style="color:${pcol(t.s.o)}">${esc(G.names[t.s.o])}</b> · ` : ''}${t.wait ? '⏳ aspetti la risposta' : t.err ? '❌ ' + esc(t.err) : '👥 ' + DM.fmtN(t.s.pop) + ' · ' + esc(DM.cuName(G, o)) + ' ' + was + '% → ' + now + '%'}</small></span>` +
        `<button type="button" data-act="colgo" data-arg="${t.s.id}"${t.err || t.wait ? ' disabled' : ''}>${t.s.o !== s.o ? 'Chiedi' : 'Manda'}</button></div>`;
    };
    h += T.length ? T.map(line).join('') : '<p class="req">Non hai un’altra città dove mandarli.</p>';
    if (F.length) h += `<b>🌍 Negli altri regni</b><small>Il padrone deve accettare. Entrare costa ${DM.fmtN(DM.CO.fee)} soldi (niente se ha la legge Integrazione). ${o === s.o ? `Sopra il ${DM.NW.pct}% ti raccontano cosa succede lì (dalla Capitale, in tutto il regno); sopra il ${DM.CO.call}% puoi chiamare la rivolta.` : 'Non sono del tuo popolo: non potrai chiamarli alla rivolta.'}</small>` + F.map(line).join('');
    if (war) h += '<small>⚔️ Dove sei in guerra non puoi mandare coloni.</small>';
    return h + '</div>';
  }
  const coloLines = s => (DM.colOf && (s.o === viewer() || (DM.allied && DM.allied(G, s.o, viewer()))) ? DM.colOf(G, s) : []).map(c => `<div class="bi"><small>${esc(DM.colText(G, c))}</small></div>`).join('');
  // scenari: la carta dell'obiettivo segreto, all'inizio, solo a chi la possiede (su questo telefono)
  const goalSeen = new Set();
  const goalKey = o => (G.nid || G.seed) + ':' + o + ':' + G.goals[o].i;
  // più persone sullo stesso telefono: l'obiettivo di ognuno si vede solo nel suo turno (gli altri non guardano)
  const goalOwners = () => { const h = localHumans(); return h.length > 1 ? h.filter(i => i === G.p) : h; };
  // la carta che salta fuori: solo quando è il tuo turno (online e da soli; prima giocano gli altri)
  const goalPopOwners = () => goalOwners().filter(i => i === G.p);
  function goalPop(el) {
    if (!G || !G.goals || G.phase !== 'play' || ui.cardAnim || (DM.FX && DM.FX.busy)) return false;
    const o = goalPopOwners().find(i => G.goals[i] && !goalSeen.has(goalKey(i)) && !G.players[i].out);
    if (o === undefined) return false;
    const k = 'goal' + goalKey(o);
    if (el.dataset.k === k) return true;
    el.dataset.k = k;
    const many = localHumans().length > 1 ? ` per <b style="color:${pcol(o)}">${esc(G.names[o])}</b>` : '';
    el.innerHTML = `<div class="card-in goal"><div class="deck">🎯 Obiettivo segreto${many}</div><b>${esc(DM.goalText(G, o))}</b>` +
      `<p>Solo tu vedi questa carta. Se la completi vince tutta la tua alleanza. La ritrovi in <b>Partita</b>, con quanto ti manca.</p>` +
      `<button type="button" data-act="goalok" data-arg="${o}" class="go">OK</button></div>`;
    el.hidden = false;
    if (DM.Sfx) DM.Sfx.play('cargo');
    return true;
  }
  // l'obiettivo segreto (con quanto manca) nella scheda Partita
  function goalBox() {
    if (!G || !G.goals || !DM.goalProgress) return '';
    return goalOwners().filter(o => G.goals[o]).map(o => {
      const p = DM.goalProgress(G, o);
      return `<div class="goalbox"><b>🎯 Obiettivo segreto${localHumans().length > 1 ? ' di ' + esc(G.names[o]) : ''}</b><p>${esc(DM.goalText(G, o))}</p>` +
        (p ? `<div class="bar"><i style="width:${Math.round(100 * p.have / Math.max(1, p.need))}%"></i></div><small>${p.done ? '✅ Completato!' : esc(p.txt)}</small>` : '') + '</div>';
    }).join('');
  }
  DM.redraw = render;

  const ICON = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const GEAR = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.7 7.7 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.7 7.7 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 1.7-1l2.4 1 2-3.4zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>';
  const cnt = (a, b) => `<em${a >= b ? ' class="end"' : ''}>${a}/${b}</em>`;   // mosse e spari: in evidenza finché ne restano
  function hud() {
    $('seedInfo').textContent = 'Mappa attuale: numero ' + G.seed + ' (stesse opzioni + stesso numero = stessa mappa).';
    const menu = `<button type="button" class="hb" id="toMenu" data-act="tomenu" aria-label="Torna al menu">${ICON('<path d="M4 7h16M4 12h16M4 17h16"/>')}</button>`;
    const side = `<button type="button" class="hb side" data-side="ecoP" aria-label="Risorse, Banco e opzioni">${ICON('<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>')}</button>`;
    const gear = `<button type="button" class="hb gearbtn" data-settings aria-label="Impostazioni">${GEAR}</button>`;
    let who;
    if (G.phase === 'over' && G.bat && G.bat.draw) who = `<b>🤝 Pareggio!</b><small>Partita finita al giro ${G.round}</small>`;
    else if (G.phase === 'over') who = winners() ? `<b>🏆 Vince l’alleanza!</b><small>${winners().map(o => `<span style="color:${pcol(o)}">${G.names[o]}</span>`).join(' · ')} · giro ${G.round}</small>` : `<b style="color:${pcol(G.winner)}">🏆 ${G.bat && G.bat.hist ? 'Vincono i' : 'Vince'} ${G.names[G.winner]}!</b><small>Partita finita al giro ${G.round}</small>`;
    else if (G.phase !== 'play') who = `<b>Preparazione</b><small>${G.phase === 'num' ? 'Quanti giocatori?' : G.names[G.p]}</small>`;
    else {
      const q = DM.cur(G);
      who = `<i style="background:${(R => R && R.metal ? R.sw : pcol(G.p))(DM.lookOf(G, G.p) && DM.REWARDS[DM.lookOf(G, G.p).pcolor])}"></i><b style="color:${pcol(G.p)}">${G.names[G.p]}${DM.isBot(G, G.p) ? ' <span class="botmark" title="Bot">🤖</span>' : ''}${allyMark(G.p)}${DM.pioneerOf(G, G.p) ? ' <span class="pioneer" title="Pioniere 2026">🚀</span>' : ''}${DM.medalOf(G, G.p) ? ' ' + DM.medalOf(G, G.p) : ''}${DM.titleOf(G, G.p) ? ` <span class="ptitle">· ${DM.titleOf(G, G.p)}</span>` : ''}</b>` +
        (G.bat && G.bat.dep ? `<small>⚔️ Schieramento · ${pts(q.pts)}</small>` :   // 🧪 la Battaglia: prima si comprano e si schierano le truppe
        `<small>${G.zb ? '🧟 Ondata' : 'Giro'} ${G.round}${G.bat && G.bat.rounds ? '/' + G.bat.rounds : ''}${G.regni && DM.regniDate ? ' · ' + DM.regniDate(G).label : ''} · Mosse ${cnt(G.moved, DM.moveLimit(G.round))} · Spari ${cnt(G.shots, DM.shotLimit(G.round))}` + (G.bat ? ' · ⚔️ ' + pts(q.pts) : '') + (G.bat && G.bat.siege && DM.siegeStatus ? ' · ' + DM.siegeStatus(G) : '') + (G.bat && G.bat.hist && DM.histStatus ? ' · ' + DM.histStatus(G) : '') +
        (q.noCap ? ' · <span class="warn">Senza Capitale!</span>' : '') + '</small>');
    }
    if (online() && G.phase === 'play') who = who.replace('<small>', '<small><span id="netTimer" class="ntimer" hidden></span>');   // ⏱️ online: il tempo per turno (lo scrive DM.Online ogni mezzo secondo)
    // online: la chat (con i messaggi non letti)
    const chat = online() && DM.Chat ? `<button type="button" class="hb chatbtn" data-chat="open" aria-label="Chat">💬<b id="chatBadge" class="badge"${DM.Chat.unread ? '' : ' hidden'}>${DM.Chat.unread > 9 ? '9+' : DM.Chat.unread}</b></button>` : '';
    const story = G.story || clasOn() ? `<button type="button" class="hb storybtn" data-act="storyopen" aria-label="${clasOn() ? 'La storia e le classifiche' : 'La storia della partita'}">${G.story ? '📜' : '🏆'}</button>` : '';   // 🧪 la Storia e le classifiche
    $('hud').innerHTML = menu + `<div class="who">${who}</div>` + chat + story + side + gear;
    if (online() && DM.Online.tmTick) DM.Online.tmTick();   // (il tempo si vede subito, senza aspettare mezzo secondo)
  }

  function buttons() {
    const play = G.phase === 'play' && !botNow() && !waitNet();
    document.querySelectorAll('.playonly').forEach(b => { b.disabled = !play; });
    if (G.bat) $('ced').disabled = true;   // 🧪 Battaglia: non ci sono territori da cedere
    const label = (id, t, on) => { $(id).querySelector('span').textContent = t; $(id).classList.toggle('on', !!on); };
    label('ced', ui.mode === 'cede' ? 'Conferma' : (ui.mode === 'cedeside' || ui.mode === 'cedeto') ? 'Annulla' : 'Cedi', ui.mode.startsWith('cede'));
    $('ced').title = 'Cedi territorio';
    $('undo').title = 'Annulla mossa'; $('end').title = 'Fine turno';
    const dep = G.bat && G.bat.dep;   // 🧪 Battaglia: finito di schierare si preme «Pronto»
    $('end').querySelector('span').textContent = dep ? 'Pronto' : 'Fine turno'; $('end').title = dep ? 'Pronto: ho finito di schierare' : 'Fine turno';
  }
  const pts = n => (n || 0) + ((n || 0) === 1 ? ' punto' : ' punti');

  // edificio tuo scelto, senza "Altro": il riquadro in basso si fa da parte (le azioni sono nel fumetto)
  function siteCompact(z) {
    if (ui.moreFor !== z.id) ui.more = false;
    return z.o === G.p && G.phase === 'play' && !botNow() && !waitNet() && !ui.more && !ui.cedeBTo && !(DM.FX && DM.FX.busy && false);
  }
  // truppa tua scelta: le azioni sono nel fumetto; nel riquadro resta solo il trasporto (o tutto, con "Fai uscire")
  function unitCompact(u) {
    if (ui.moreFor !== 'u' + u.id) ui.more = false;
    return u.o === G.p && G.phase === 'play' && !botNow() && !waitNet() && !ui.more && !ui.mode && !u.carried;
  }
  function unitCargo(u) {
    const tr = transportUI(u), useful = /data-act/.test(tr) || (DM.TROOP_CAP[u.t] && DM.aboard(G, u).length);   // "A bordo: nessuno" senza niente da far salire: non serve
    const h = (u.cg && DM.cargoPts(u.cg) > 0 ? 'Carico: ' + DM.fmtInv(u.cg) + ` (${DM.cargoPts(u.cg)}/${DM.CARGO_CAP[u.t]} punti)` : '') + (useful ? tr : '');
    return h.replace(/^<br>/, '');
  }
  // il riquadro in basso con solo un messaggio: resta qualche secondo, poi sparisce da solo (senza niente da dire, subito)
  let quietT = 0, quietMsg = null;
  function quiet(msgOnly) {
    const sh = $('sheet');
    if (!msgOnly || !G || G.phase !== 'play') { clearTimeout(quietT); quietMsg = null; sh.classList.remove('quiet'); return; }
    if (!ui.msg) { clearTimeout(quietT); quietMsg = null; sh.classList.add('quiet'); return; }
    if (quietMsg === ui.msg) return;
    quietMsg = ui.msg; clearTimeout(quietT); sh.classList.remove('quiet');
    quietT = setTimeout(() => { if (quietMsg === ui.msg) sh.classList.add('quiet'); }, hitUI() ? 15000 : 6000);   // (la vita delle truppe colpite si legge con calma)
  }
  function info() {
    const f = $('info');
    if (ui.rolling) return;
    $('sheet').classList.toggle('kitbig', !!G && G.phase === 'kit' && DM.KITS.length > 1 && !botNow() && !waitNet());   // la scelta del kit: il riquadro grande
    if (!G || G.phase !== 'play' || botNow() || waitNet() || ui.pendingFile || ui.choice) quiet(false);   // qui il riquadro serve sempre
    if (botNow()) {   // turno di un bot: si guarda (e si può accelerare; se giocano solo bot, anche mettere in pausa)
      const all = allBots(), paused = all && ui.paused;
      const look = paused && (ui.sel && G.units.includes(ui.sel) ? unitInfo(ui.sel, true) : ui.selB && G.sites.includes(ui.selB) ? siteInfo(ui.selB, true) : '');
      const top = (paused ? '<p class="msg">⏸ Partita in pausa</p>' + (look || '<small>Tocca una truppa o un edificio di qualsiasi giocatore per vedere com’è. Qui si guarda soltanto.</small>')
        : `<p class="msg"><span style="color:${pcol(G.p)}">${G.names[G.p]}</span> 🤖 sta giocando…</p>` + (ui.msg ? `<p class="botsays">${ui.msg}</p>` : ''));
      const low = row((all ? btn('botpause', paused ? '▶ Riprendi' : '⏸ Pausa', '', paused ? 'go' : '') : '') +
          (paused ? '' : btn('botfast', ui.botFast ? 'Velocità normale' : 'Più veloce', '', ui.botFast ? 'on' : '')));
      // i pulsanti restano gli stessi finché non cambiano: rifatti a ogni mossa del bot (ogni 0,4 secondi), un tocco proprio in quel momento andava perso
      const head = f.firstElementChild;
      if (head && head.className === 'bothead' && f.botRow === low) head.innerHTML = top;
      else { f.innerHTML = '<div class="bothead">' + top + '</div>' + low; f.botRow = low; }
      return;
    }
    if (waitNet()) {   // online: tocca a un altro telefono; intanto si guarda (toccando le cose si vedono)
      const look = ui.sel && G.units.includes(ui.sel) ? unitInfo(ui.sel, true) : ui.selB && G.sites.includes(ui.selB) ? siteInfo(ui.selB, true) : '';
      const away = DM.Online.seatNote(G.p), capo = DM.Online.role === 'host' && / scollegato$/.test(away);
      f.innerHTML = `<p class="msg">⏳ Tocca a <span style="color:${pcol(G.p)}">${G.names[G.p]}</span>${DM.isBot(G, G.p) ? ' 🤖' : ''}${G.phase === 'play' ? '' : ' (preparazione)'}${away}…</p>` +
        (capo ? '<small>Si è perso il collegamento: puoi aspettare che rientri, oppure far giocare un bot al suo posto (quando rientra, riprende lui).</small>' + row(btn('netbot', '🤖 Fai giocare un bot')) : '') +
        (ui.msg ? `<p class="botsays">${ui.msg}</p>` : '') + (look || '<small>Intanto puoi guardare la mappa: tocca una truppa o un edificio per vedere com’è.</small>');
      return;
    }
    if (G.phase === 'over' && G.zb) {   // modalità Zombie: quante ondate hai superato (e il record)
      const n = DM.wavesSurvived(G), lv = G.zb.lvl, L = { facile: 'Facile', normale: 'Normale', difficile: 'Difficile' }[lv] || lv;
      if (!ui.wonShown) { ui.wonShown = true; ui.newRecord = !G.zb.cheat && DM.ZombieRecord.put(lv, n); party('capLost'); }
      f.innerHTML = `<p class="msg">${ui.msg || ''}</p><div class="win"><b>🧟 Gli zombi hanno vinto.</b>` +
        `<small>Hai superato <b>${n}</b> ${n === 1 ? 'ondata' : 'ondate'} (livello ${L}) · zombi uccisi: ${G.zb.kills || 0}</small>` +
        `<small>${G.zb.cheat ? '🏝️ Partita sull’isola: non vale per il record.' : ui.newRecord ? '🏅 Nuovo record!' : 'Record: ' + DM.ZombieRecord.get(lv) + ' ondate'}</small></div>` +
        row(btn('finale', '🎬 Schermata finale') + btn('tomenu', 'Torna al menu', '', 'go')) + '<small>La mappa resta da guardare.</small>';
      return;
    }
    if (G.phase === 'over' && G.bat && G.bat.draw) {   // 🧪 Battaglia: pareggio allo scadere dei giri
      f.innerHTML = `<p class="msg">${ui.msg || ''}</p><div class="win"><b>🤝 Pareggio!</b><small>${G.bat.draw.map(o => `<b style="color:${pcol(o)}">${G.names[o]}</b>`).join(' e ')} · ${G.round} giri · ${pts(DM.battleValue(G, G.bat.draw[0], true))} in campo a testa</small></div>` +
        row(btn('finale', '🎬 Schermata finale') + btn('tomenu', 'Torna al menu', '', 'go')) + '<small>La mappa resta da guardare.</small>';
      if (!ui.wonShown) { ui.wonShown = true; party('secretBig'); }
      return;
    }
    if (G.phase === 'over') {   // fine partita
      const W = winners();
      f.innerHTML = W ? `<p class="msg">${ui.msg || ''}</p><div class="win"><b>🤝 🏆 Ha vinto l’alleanza!</b><small>${W.map(o => `<b style="color:${pcol(o)}">${G.names[o]}</b>`).join(', ')} · ${G.round} giri</small></div>` +
        row((G.tut ? '' : btn('finale', '🎬 Schermata finale')) + (G.story ? btn('storyopen', '📜 Leggi la storia della partita') : '') + (clasOn() ? btn('clasopen', '🏆 Classifiche') : '') + btn('tomenu', 'Torna al menu', '', 'go')) + '<small>La mappa resta da guardare.</small>' :
        `<p class="msg">${ui.msg || ''}</p><div class="win"><b style="color:${pcol(G.winner)}">🏆 ${G.names[G.winner]} ${G.bat && G.bat.hist ? 'hanno' : 'ha'} vinto!</b>` +
        (G.bat ? `<small>${G.round} giri · ${(n => n + (n === 1 ? ' truppa' : ' truppe'))(G.units.filter(u => u.o === G.winner).length)} ancora in campo (${pts(DM.battleValue(G, G.winner, true))})</small></div>` :
        `<small>${G.round} giri · ${(n => n + (n === 1 ? ' edificio' : ' edifici'))(DM.sitesOf(G, G.winner).length)} · ${DM.fmtN(DM.moneyOf(G, G.winner))} soldi</small></div>`) +
        (G.bat && G.bat.hist && DM.histOf(G) ? `<p class="hist"><b>📜 La storia vera</b><br>${DM.histOf(G).real}</p>` : '') +   // 🧪 Battaglie storiche: com'è andata davvero
        row((G.tut ? '' : btn('finale', '🎬 Schermata finale')) + (G.story ? btn('storyopen', '📜 Leggi la storia della partita') : '') + (clasOn() ? btn('clasopen', '🏆 Classifiche') : '') + btn('tomenu', 'Torna al menu', '', 'go')) + '<small>La mappa resta da guardare.</small>';
      if (!ui.wonShown) { ui.wonShown = true; party('secretBig'); }
      return;
    }
    if (G.phase === 'num') { f.innerHTML = '<b>Quanti giocatori?</b>' + row([2, 3, 4, 5, 6].map(n => btn('players', n, n)).join('')); return; }
    if (G.phase === 'kit' && DM.KITS.length > 1 && DM.kitCardsHTML) {   // i riquadri dei kit (kitcards.js); si sceglie col pulsante in fondo
      if (ui.kitFor !== G.p) { ui.kitFor = G.p; ui.kitSel = 0; $('sheet').classList.remove('min'); }
      const sel = Math.min(ui.kitSel || 0, DM.KITS.length - 1);
      f.innerHTML = (ui.msg ? `<p class="msg">${ui.msg}</p>` : '') + DM.kitCardsHTML(sel, `<span style="color:${pcol(G.p)}">${G.names[G.p]}</span>, scegli il kit`, kitAll());
      DM.kitCardsDraw(f, pcol(G.p));
      return;
    }
    if (G.phase === 'kit') {
      f.innerHTML = (ui.msg ? `<p class="msg">${ui.msg}</p>` : '') + `<b style="color:${pcol(G.p)}">${G.names[G.p]}</b>: scegli il kit` +
        row(DM.KITS.map((k, i) => btn('kit', k.name, i)).join('')) + `<small>${kitHelp()}</small>`;
      return;
    }
    if (G.phase === 'cap') {
      f.innerHTML = `<b style="color:${pcol(G.p)}">${G.names[G.p]}</b> (${DM.KITS[G.players[G.p].kit].name}): tocca la mappa per piazzare la Capitale.` +
        (ui.msg ? `<p class="msg">${ui.msg}</p>` : '');
      return;
    }
    let s = '';
    if (ui.pendingFile) {
      f.innerHTML = '<p class="msg">Aprire il file al posto di questa partita? Questa viene sostituita (scaricala prima se vuoi tenerla).</p>' + row(btn('fileyes', 'Sì, apri il file', '', 'go') + btn('fileno', 'No'));
      return;
    }
    if (ui.choice) {   // più bersagli nello stesso punto: sceglie il giocatore
      f.innerHTML = '<p class="msg">' + ui.choice.title + '</p>' + (ui.choice.sure ? row(btn('choose', ui.choice.sure, 0, 'warn') + btn('cancel', 'Annulla')) :
        ui.choice.list.map((t, i) => row(btn('choose', t.label, i))).join('') + row(btn('cancel', 'Annulla')));
      return;
    }
    if (ui.mode === 'cedeto') s = cedeUI();
    else if (ui.mineAt) {   // kit Maghi: si sceglie direttamente il minerale (tra quelli del bioma)
      const tab = DM.MINE_TABLE[DM.bAt(G, ui.mineAt[0], ui.mineAt[1])].split(' '), mats = [...new Set(tab)];
      s = '<b>Miniera</b>: scegli il minerale (kit Maghi, ancora ' + DM.cur(G).dice + ')' + row(mats.map(m => btn('minedie', m[0].toUpperCase() + m.slice(1), tab.indexOf(m) + 1)).join('') + btn('minedie', 'Tira il dado', 0) + btn('cancel', 'Annulla'));
    }
    else if (ui.naming && ui.naming.k === 'unit' && ui.sel && DM.canNameUnit(G, DM.unitById(G, ui.naming.id)) && DM.armyOf(G, ui.sel).some(v => v.id === ui.naming.id)) s = nameUI();
    else if (ui.naming && (ui.naming.k === 'state' || (ui.selB && ui.selB.id === ui.naming.id && G.sites.includes(ui.selB)))) s = nameUI();
    else if (ui.group) s = groupUI();
    else if (ui.sel) s = unitCompact(ui.sel) ? unitCargo(ui.sel) : unitInfo(ui.sel);   // compatto: solo chi è a bordo e il carico
    else if (ui.selB) s = siteCompact(ui.selB) ? cargoUI(ui.selB) : siteInfo(ui.selB);   // compatto: solo il carico dei Carri vicini, se ci sono
    else if (ui.selW && (G.walls || []).includes(ui.selW)) s = wallInfo(ui.selW);
    if (['road', 'bomb', 'berry', 'pz', 'shoot', 'army', 'upg'].includes(ui.mode) || ui.spawn) s = row((ui.mode === 'road' && ui.selB && G.sites.includes(ui.selB) && roadView(ui.selB).all.length ? btn('roadopen', '🛣️ Sposta lungo le strade', undefined, 'go') : '') + (ui.mode === 'army' ? btn('armyok', '✅ Conferma esercito', '', ui.pick.length >= 2 ? 'go' : '') : '') + btn('cancel', ui.mode === 'pz' && !ui.pz.first ? 'Fatto' : ui.spawn && !ui.mode ? 'Deseleziona' : 'Annulla')) + s;
    const compact = !s && (ui.sel ? G.units.includes(ui.sel) && unitCompact(ui.sel) : ui.selB && siteCompact(ui.selB));   // edificio tuo: le azioni sono nel fumetto, qui solo il messaggio
    f.innerHTML = (ui.msg ? `<p class="msg">${ui.msg}</p>` : '') + hitUI() + (s || (!ui.msg && !compact ? (G.bat && G.bat.dep ? '<small>⚔️ Compra le truppe nel 🛍️ Negozio (in alto), poi mettile dalla 📦 Riserva nella tua striscia colorata. Quando hai finito premi «Pronto».</small>' : G.bat ? '<small>Tocca una tua truppa.</small>' : '<small>Tocca una tua truppa o un tuo edificio.</small>') : ''));
    quiet(!s && (compact || !!ui.msg));
    const ni = $('nameIn');
    if (ni && ui.nameFocus) { ui.nameFocus = false; ni.focus(); ni.setSelectionRange(ni.value.length, ni.value.length); }
  }
  // 🧪 Battaglia: il gruppo. Si toccano le proprie truppe per aggiungerle o toglierle; un tocco altrove è la meta di tutto il gruppo
  function groupUI() {
    const g = ui.group, ready = g.some(u => !u.s && T[u.t].dmg > 0), moves = g.some(u => !u.zz && (!u.m || DM.movesLeft(G, u) > 0));
    return `<b>👥 Gruppo: ${g.length} ${g.length === 1 ? 'truppa' : 'truppe'}</b> <small>(${DM.composition(g)})</small>` +
      row(btn('gnear', '➕ Quelle vicine') + btn('gsame', '➕ Stesso tipo') + btn('gshoot', ui.gshoot ? '✕ Annulla sparo' : '🎯 Sparano tutte', '', ui.gshoot ? 'on' : ready ? 'go' : 'dim') + btn('gend', '✕ Deseleziona')) +
      `<small>${ui.gshoot ? 'Tocca il bersaglio nemico: sparano tutte quelle che ci arrivano (ognuna conta uno sparo).' : (moves ? 'Tocca un punto della mappa: tutto il gruppo ci va tenendo la formazione (ognuna conta una mossa; a blocchi, con una mossa sola, chi carica corpo a corpo e chi è lontano dai nemici). ' : 'Le truppe del gruppo hanno già finito le mosse. ') + 'Tocca una tua truppa per aggiungerla o toglierla. «➕ Quelle vicine»: le tue truppe entro ' + DM.GROUP_NEAR + ' cm; «➕ Stesso tipo»: dello stesso tipo entro ' + DM.GROUP_SAME + ' cm.'}</small>`;
  }
  function groupTap(x, y) {
    const g = ui.group;
    if (ui.gshoot) {
      const ask = t => t ? peaceAsk([t.type === 'units' ? t.lead.o : t.s ? t.s.o : t.b ? t.b.o : t.w.o], G.p, 'sparare') : '';
      ask.sure = 'Sì, sparate';
      const ready = g.filter(v => !v.s && T[v.t].dmg > 0).map(v => ({ id: v.id, t: v.t, x: v.x, y: v.y }));
      let fired = [];
      choose(DM.shootTargets(G, x, y), 'A cosa sparano?', t => {
        if (!t) return DM.allyAt(G, x, y) ? 'È un tuo alleato: per attaccarlo esci prima dall’alleanza.' : 'Tocca un bersaglio nemico (truppa, edificio, ponte o muro).';
        const r = DM.groupShoot(G, g, t); fired = r.fired.map(u => u.id); ui.gshoot = false; return r.msg;
      }, false, t => ['shoot', { from: ready.filter(v => fired.includes(v.id)), tx: t ? t.x : x, ty: t ? t.y : y }], ask);
      return;
    }
    // una tua truppa toccata proprio sul pallino: entra o esce dal gruppo
    const hit = DM.unitNear(G, x, y, v => v.o === G.p && !v.carried);
    if (hit && Math.hypot(hit.x - x, hit.y - y) <= DM.unitRadius(hit, ui.Z) * 1.1) {
      pend.kind = 'tap'; DM.Sfx.play('select');
      if (g.includes(hit)) { ui.group = g.filter(v => v !== hit); ui.msg = DM.trName(hit.t, hit.o) + ' esce dal gruppo.'; }
      else { g.push(hit); ui.msg = DM.trName(hit.t, hit.o) + ' entra nel gruppo.'; }
      ui.gLast = null;
      draw(); return;
    }
    pend.kind = 'act';
    const r = DM.groupMove(G, g, x, y);
    ui.msg = r.msg; ui.gLast = r.moved.length ? r.moved : ui.gLast;
    draw();
  }
  // dare un nome al proprio edificio o al proprio stato
  function nameUI() {
    const KL = kbLang(G.p), st = ui.naming.k === 'state', re = ui.naming.re, dy = ui.naming.dy, un = ui.naming.k === 'unit' ? DM.unitById(G, ui.naming.id) : null, s = ui.selB;
    return `<b>✏️ ${un ? 'Il nome di questa truppa (' + DM.trName(un.t, un.o) + ')' : dy ? 'Il nome della dinastia (dinastia dei…)' : re ? 'Il nome della religione' : st ? 'Il nome del tuo stato' : 'Il nome di questo edificio (' + DM.nameOf(s.k) + ')'}</b>` +
      row(`<input type="text" id="nameIn" class="namein"${KL && ui.kb ? ' inputmode="none"' : ''} maxlength="${DM.NAME_MAX}" autocomplete="off" spellcheck="false" value="${esc(ui.nameVal || '')}" placeholder="${un ? 'Es. Tempesta' : dy ? 'Es. Montebruno' : re ? 'Es. Culto di Velaro' : st ? 'Es. Regno del Nord' : 'Es. Fortezza del Lago'}" aria-label="Nome">` +
        btn('nameok', 'OK', '', 'go') + btn('namecancel', 'Annulla') + (KL ? kbBtn('nameIn', ui.kb) : '')) + kbBox(KL, 'nameIn', ui.kb, ui.nameVal) +
      `<small>Al massimo ${DM.NAME_MAX} lettere.${st || re || (un && un.hn) ? ' Lo vedranno tutti.' : ' Lascia vuoto per togliere il nome.'}</small>`;
  }

  const kitAll = () => DM.isOld && DM.isOld() ? 'Tutti: ' + DM.nameOf('cap') + ' e 1 ' + DM.trName('C') + '.' : 'Tutti: Capitale con Aeroporto gratis e 1 Carro.';
  function kitHelp() {
    const old = DM.isOld && DM.isOld();   // Antichità e Medioevo: le truppe dell'epoca, niente Aeroporto
    const troops = old ? DM.TROOP_KEYS.split('').filter(t => t !== 'C').map(t => [t, '× ' + DM.trName(t)]) : [['S', 'Soldati'], ['N', 'Navi'], ['E', 'Elicotteri']];
    return DM.KITS.map(k => `<b>${k.name}</b>: ${DM.fmtN(k.money)} soldi` + troops.concat([['acc', 'Accampamenti'], ['citta', 'Città'], ['porto', 'Porti'], ['min', 'Miniere'], ['aer', 'Aeroporti'], ['ponte1', 'Ponte liv.1']])
      .filter(e => k[e[0]]).map(e => ', ' + k[e[0]] + (e[1].startsWith('×') ? '' : ' ') + e[1]).join('') + (k.materials ? ', 1 punto di ogni materiale' : '') + (k.potions ? ', 2 pozioni di ogni tipo (1 Stipendio+)' : '')).join('<br>') +
      (old ? '<br>Tutti: ' + DM.nameOf('cap') + ' e 1 ' + DM.trName('C') + '.' : '<br>Tutti: Capitale con Aeroporto gratis e 1 Carro.');
  }

  // look: solo da guardare (partita di soli bot in pausa): niente pulsanti
  function wallInfo(w) {
    const mine = w.o === G.p && !botNow(), q = DM.cur(G);
    let s = `<b style="color:${pcol(w.o)}">${DM.wallName ? DM.wallName(w) : 'Muro'}${w.up ? ' migliorato ❄️' : ''}</b> · vita ${DM.fmtN(w.hp)}/${DM.fmtN(w.mx)}`;
    if (!mine) return s + '<br><small>Blocca le truppe di terra; si può colpire con qualsiasi truppa.' + (G.bat && G.bat.siege && DM.siegeWallNote && DM.siegeWallNote(G, w) ? ' ' + DM.siegeWallNote(G, w) : '') + '</small>';
    const b = [];
    if (w.up) b.push(btn('walltrig', '❄️ Fai scattare il congelamento', '', 'go'));
    const sw = G.bat && G.bat.siege && DM.siegeWallActs ? DM.siegeWallActs(G, w) : [];   // 🧪 Assedio: altre torri
    if (sw.length || (G.bat && G.bat.siege)) return s + row(sw.map(([k, label, no]) => btn('siegewall', label, k, no ? '' : 'go')).join('')) + '<small>' + (DM.siegeWallNote ? DM.siegeWallNote(G, w) : '') + '</small>';
    return s + row(b.join('')) + '<small>' + (w.up ? 'Il pezzo crolla e congela per 2 giri tutte le truppe entro 2 cm, anche le tue.' : 'Blocca le truppe di terra nemiche (gli Elicotteri volano sopra).') + '</small>';
  }
  function unitInfo(u, look) {
    const t = T[u.t], b = DM.bAt(G, u.x, u.y), A = DM.armyOf(G, u), st = DM.stat(G, u);
    const spd = Math.min(...A.map(q => DM.speedAt(G, q, q.x, q.y)));
    let s = `<b style="color:${pcol(u.o)}">${u.g ? 'Esercito ' + u.an + ' (' + DM.composition(A) + ')' : DM.trName(u.t, u.o)}</b> su ${DM.BIOME_NAME[b]}` +
      (u.g ? ` · ${DM.armyPts(A)}/100 punti · vita in tutto ${lifeSum(A).map(DM.fmtN).join('/')}` : ` · vita ${DM.fmtN(u.hp)}/${DM.fmtN(u.mx || t.hp)} · danno ${st[0]} · gittata ${t.minRange ? 'da ' + String(t.minRange).replace('.', ',') + ' a ' : ''}${st[1]} cm`) +
      ` · velocità qui ${spd} cm` + (u.m ? (DM.movesLeft(G, u) ? ' · può muoversi ancora ' + (DM.movesLeft(G, u) > 1 ? DM.movesLeft(G, u) + ' volte' : '1 volta') : ' · già mossa') : DM.movesOf(A) > 1 ? ' · ' + DM.movesOf(A) + ' mosse per turno' : '') + (u.s ? ' · ha sparato' : '') +
      (u.bf && u.bf.until > G.round ? ' · bacca ' + DM.BIOME_NAME[u.bf.k] + ' fino al giro ' + (u.bf.until - 1) : '') +
      (u.bn > 0 ? ' · brucia ancora ' + u.bn + ' turni' : '') + (u.oc ? ' · in territorio nemico da ' + u.oc + ' giri' : '') +
      (G.regni && DM.unitFoodText && u.o === (DM.viewer ? DM.viewer(G) : G.p) ? DM.unitFoodText(G, u) : '');
    const hs = A.filter(v => v.hn).map(v => v.hn);   // 📜 gli eroi (🧪 la Storia)
    if (hs.length) s += '<br>⭐ ' + (hs.length > 1 ? 'Eroi: ' : 'Eroe: ') + hs.map(esc).join(', ');
    const nk = A.filter(v => v.nk);   // 🏷️ i nomi dati a Veterani ed Élite
    if (nk.length) s += '<br>🏷️ ' + nk.map(v => DM.trName(v.t, v.o) + ' «' + esc(v.nk) + '»').join(', ');
    if (u.tr && G.regni) s += '<br>🤝 ' + (u.trGo === 'home' ? 'Torna a casa da sola dopo lo scambio' : 'Fa uno scambio al Deposito') + ': va da sola e non conta nelle mosse (se la muovi tu, ' + (u.trGo === 'home' ? 'torna libera' : 'lo scambio salta') + ').';
    if (u.cg) s += '<br>Carico: ' + DM.fmtInv(u.cg) + (u.cg.cibo > 0 ? ' · 🌾 ' + DM.fmtT(u.cg.cibo) + ' di cibo' : '') + ` (${DM.cargoPts(u.cg)}/${DM.CARGO_CAP[u.t]} punti)`;
    if (look) return s + (u.g ? lifeRows(A.map(v => ({ u: v })), 12) : '') + '<br><small>Truppa di ' + G.names[u.o] + allyMark(u.o) + '.</small>';
    if (u.o === G.p && u.g && !ui.mode) s += '<div class="r"><small>Fai uscire una truppa:</small>' + A.map(v => btn('leave', DM.trName(v.t, v.o) + ' ' + v.hp, v.id)).join('') + '</div>';
    if (u.g && !ui.mode && DM.canNameUnit) { const N = A.filter(v => DM.canNameUnit(G, v)); if (N.length) s += '<div class="r"><small>✏️ I nomi:</small>' + N.map(v => btn('nameunit', DM.trName(v.t, v.o) + (DM.unitNick(v) ? ' «' + esc(DM.unitNick(v)) + '»' : ' ' + (v.gr > 1 ? '🌟' : '⭐')), v.id)).join('') + '</div>'; }
    if (u.o === G.p && !u.g) s += transportUI(u);
    if (u.o === G.p && G.regni && DM.fieldsNear && DM.CARGO_CAP[u.t] && DM.fieldsNear(G, u).length) {   // 🧪 👑 il cibo dei campi lontani
      const t = DM.fieldsNear(G, u).reduce((a, f) => a + f.st, 0);
      s += row(btn('fieldfood', '🌾 Carica dai campi (' + DM.fmtT(t) + ')', u.id));
    }
    if (u.o !== G.p) s += DM.allied && DM.allied(G, G.p, u.o) ? '<br><small>🤝 Truppa di un tuo alleato (' + G.names[u.o] + ').</small>' : DM.noWar && DM.noWar(G, G.p, u.o) ? '<br><small>🕊️ Truppa di ' + G.names[u.o] + ': non siete in guerra.</small>' : '<br><small>Truppa avversaria.</small>';
    else if (u === ui.sel && !ui.mode) s += row(btn('deselect', 'Deseleziona'));
    return s;
  }

  // Trasporto: chi è a bordo (fai scendere) e chi può salire (entro 1 cm)
  function transportUI(v) {
    if (!DM.TROOP_CAP[v.t]) return '';
    const on = DM.aboard(G, v);
    const can = G.units.filter(u => u !== v && !DM.boardError(G, v, u));
    let h = T[v.t].riders ? `<br>In groppa: ${on.length ? DM.composition(on) : 'nessuno'} (${on.length} su ${DM.TROOP_CAP[v.t]})` + (v.zz ? ' · 💤 dorme nella Tana' : '')   // Medioevo: i Maghi in groppa al Drago
      : T[v.t].seats ? `<br>A bordo: ${on.length ? DM.composition(on) : 'nessuno'} (${on.length} su ${T[v.t].seats} truppe a piedi)`   // 🧪 Assedio: la torre d'assedio
      : `<br>A bordo: ${on.length ? DM.composition(on) : 'nessuno'} (${DM.aboardPts(G, v)}/${DM.TROOP_CAP[v.t]} punti truppa)` +
        (T[v.t].hangar && DM.hangarOf ? ` · 🛫 hangar: ${DM.hangarOf(G, v).filter(z => z.t === 'J').length}/${T[v.t].hangar.J} Caccia, ${DM.hangarOf(G, v).filter(z => z.t === 'E').length}/${T[v.t].hangar.E} Elicotteri` : '');   // 🧪 👑 la Portaerei
    h += row(on.map(u => btn('unboard', 'Fai scendere ' + DM.trName(u.t, u.o) + (u.hg && u.hp < mxOf(u) ? ' (vita ' + DM.fmtN(u.hp) + ')' : ''), v.id + ':' + u.id)).join(''));
    h += row(can.map(u => btn('board', 'Fai salire ' + DM.trName(u.t, u.o) + (u.cg || DM.aboard(G, u).length ? ' (carico)' : ''), v.id + ':' + u.id)).join(''));
    return h;
  }

  // 🧪 👑 Regni: gli abitanti e il cibo di una città (la scorta solo per le proprie)
  // la scorta in tonnellate: quanta ce n'è e quanta ce ne sta (la base, 6 giri o 8 all'inizio, più 500 t per Dispensa)
  const scortaText = I => I.capT === undefined ? '' : '<br>🌾 Scorta: ' + DM.fmtT(I.cibo) + ' su ' + DM.fmtT(I.capT) +
    (I.disp ? ' <small>(base ' + DM.fmtT(I.baseT) + ' + 🥫 ' + I.disp + (I.disp === 1 ? ' Dispensa' : ' Dispense') + ' × ' + DM.fmtT(DM.FOOD.dispensa) + ')</small>' : ' <small>(con una 🥫 Dispensa ' + DM.fmtT(DM.FOOD.dispensa) + ' in più)</small>');
  // 🍽️ la varietà del cibo
  const varText = I => I.vr && I.vr.n ? '<br><small>🍽️ ' + I.vr.n + (I.vr.n === 1 ? ' tipo' : ' tipi') + ' di cibo ' + I.vr.ico + (I.vr.pts ? ' · contentezza +' + I.vr.pts : ' · con un altro tipo la gente è più contenta') + '</small>' : '';
  function foodLine(I, own) {
    let h = '<br>👥 ' + DM.fmtN(I.pop) + ' abitanti' + (I.fame ? '' : I.cresce ? ' (cresce)' : '');
    if (!own) return h;
    h += ` · <b style="color:${I.col}">🌾 cibo per ${I.giri > 24 ? 'più di 24' : I.giri} ${I.giri === 1 ? 'giro' : 'giri'}</b>` + (I.fame ? ' · <span class="warn">ha fame!</span>' : '');
    h += scortaText(I);
    h += '<br><small>Mangia ' + DM.fmtT(I.need) + ' a giro' + (I.many > 1 ? ' (con le città collegate: ' + DM.fmtT(I.netNeed) + ')' : '') + ' · i campi collegati ne danno ' + DM.fmtT(I.prod) + ' in questa stagione</small>' + varText(I);
    return h;
  }
  function siteInfo(s, look) {
    const q = DM.cur(G), mine = s.o === G.p && !look, I = DM.purse(G, s);
    const inside = G.units.filter(u => u.o === s.o && Math.hypot(u.x - s.x, u.y - s.y) <= .3);
    // il contenuto dei propri edifici lo dice il fumetto sopra l'edificio; qui restano nome, vita e pulsanti
    let h = `<b style="color:${pcol(s.o)}">${DM.siteNick(G, s) ? '«' + esc(DM.siteNick(G, s)) + '» · ' : ''}${DM.nameOf(s.k)}${s.par ? ' (dentro una città)' : ''}</b> · vita ${DM.fmtN(s.hp)}/${DM.fmtN(DM.maxHp(s))}` +
      (s.k === 'min' ? ' · ' + s.mt : '') + (s.ign ? ' · ignifuga' : '') + (s.up ? ' · migliorata' : '') +
      (G.regni && DM.foodInfo && DM.foodInfo(G, s) ? foodLine(DM.foodInfo(G, s), s.o === G.p || s.o === (DM.viewer ? DM.viewer(G) : G.p)) : '') +
      (!mine ? `<br>Contiene: ${DM.fmtInv(I)}` + (inside.length ? '<br>Truppe dentro: ' + DM.composition(inside) : '') : '') + ctPanel(s) + cuPanel(s) + lgPanel(s) + relPanel(s);
    if (s.siege) return `<b style="color:${pcol(s.o)}">🏰 La città di ${G.names[s.o]}</b> · vita ${DM.fmtN(s.hp)}/${DM.fmtN(DM.maxHp(s))}<br><small>Se la distruggono, vince chi attacca. Il cerchio giallo è la piazza: chi attacca vince anche se la tiene per ${DM.SIEGE_HOLD} turni di fila.<br>${DM.siegeGroundText(G)}</small>`;   // 🧪 Assedio
    if (s.k === 'dep' && G.regni) h += depUI(s);   // 🧪 👑 il Deposito: gli scambi
    const inner = G.sites.filter(z => z.par === s.id);
    if (inner.length && mine) h += row(inner.map(z => btn('opensite', 'Apri ' + (z.k === 'aer' ? 'l’Aeroporto' : 'il Porto'), z.id)).join(''));
    if (s.par && DM.siteById(G, s.par)) h += row(btn('opensite', '← Torna a ' + DM.nameOf(DM.siteById(G, s.par).k), s.par));
    if (s.k === 'citta' && I.mon < DM.CITY_MIN_MONEY) h += '<br><small>Con meno di 5.000 soldi dentro conta come Accampamento (niente rendita).</small>';
    if (s.k === 'col') { const k = DM.BERRY_OF_BIOME[DM.bAt(G, s.x, s.y)]; h += '<br><small>Bacche ' + k + ': prossima al giro ' + (G.round + 5 - ((G.round - s.r0) % 5 + 5) % 5) + '.</small>'; }
    if (!mine) return h + '<br><small>' + (G.players[s.o] && G.players[s.o].reb ? '🏴 Città indipendente, tenuta dai ribelli' : 'Edificio di ' + G.names[s.o] + allyMark(s.o)) + '.</small>' + (look || botNow() ? '' : colCallUI(s) + useUI(s) + cargoUI(s));   // un tuo Carro vicino può consegnargli qualcosa
    const b = [];
    (DM.SPAWNS[s.k] || '').split('').filter(t => q.res[t] > 0).forEach(t => b.push(btn('deployhere', 'Schiera ' + DM.trName(t) + ' (' + q.res[t] + ')', t)));
    if (s.k === 'acc' && DM.COST.citta) b.push(btn('upgrade', 'Trasforma in Città'));   // (con gli zombi le Città non ci sono)
    if (s.k === 'citta' && q.noCap) b.push(btn('makecap', 'Fai diventare Capitale', '', 'go'));
    if ((s.k === 'cap' || s.k === 'citta') && q.res.aer > 0) b.push(btn('inside', 'Aeroporto dentro (' + q.res.aer + ')', 'aer'));
    if ((s.k === 'cap' || s.k === 'citta') && q.res.porto > 0) b.push(btn('inside', 'Porto dentro (' + q.res.porto + ')', 'porto'));
    if (!DM.isClassic() && look) b.push(btn('roadmode', 'Collega con strada'));
    if (look && I.mat.bomba > 0 && DM.BOMB.bomba.from.includes(s.k)) b.push(btn('bombmode', 'Lancia Bomba (' + I.mat.bomba + ')', 'bomba'));
    if (look && I.mat.superbomba > 0 && DM.BOMB.superbomba.from.includes(s.k)) b.push(btn('bombmode', 'Lancia Superbomba (' + I.mat.superbomba + ')', 'superbomba'));
    if (DM.BERRY_RANGE[s.k]) Object.keys(DM.BERRIES).filter(k => I.mat['bacca_' + k] > 0).forEach(k => b.push(btn('berrymode', 'Bacca ' + DM.BIOME_NAME[DM.BERRIES[k]].toLowerCase() + ' (' + I.mat['bacca_' + k] + ')', k)));
    Object.keys(DM.POTIONS).filter(k => I.mat[k] > 0).forEach(k => b.push(btn('potion', 'Usa ' + DM.POTIONS[k] + ' (' + I.mat[k] + ')', k)));
    Object.keys(DM.UPGRADES).filter(k => I.mat[k] > 0).forEach(k => b.push(btn('upg', 'Usa ' + DM.UPGRADES[k] + ' (' + I.mat[k] + ')', k)));
    if (s.k !== 'cap') b.push(btn('cedeb', 'Cedi edificio'));
    if (G.regni && DM.demolish && s.k !== 'cap' && s.k !== 'citta') b.push(btn('demo', '🗑️ Demolisci', s.id, 'warn'));   // 🧪 👑
    if (G.regni && DM.colError && DM.mode === 'normale' && !s.ab && (s.k === 'cap' || s.k === 'citta') && s.par === undefined) b.push(btn('colo', '🧳 Manda coloni', s.id, ui.colo === s.id ? 'on' : ''));   // 🧪 👑
    b.push(btn('namesite', DM.siteNick(G, s) ? '✏️ Cambia nome' : '✏️ Dai un nome'));
    if (s.k === 'cap') b.push(btn('namestate', '✏️ Nome dello stato'));
    if (s.k === 'cap' && DM.dyOf && (DM.dyOf(G, G.p) || {}).d) b.push(btn('namedyn', '✏️ Nome della dinastia'));
    if (ui.demo === s.id && G.regni) {   // la conferma, al posto dei pulsanti
      const full = DM.purseSite(G, s) === s && DM.fmtInv(I) !== 'vuoto', fb = (G.fields || []).filter(f => f.c === s.id).map(f => DM.FIELD[f.k].name);
      h += '<p class="req">Demolisci? È gratis, ma non ricevi niente indietro' + (full ? ' e quello che c’è dentro va perso (' + DM.fmtInv(I) + ')' : '') + (fb.length ? '. Spariscono anche: ' + fb.join(', ') : '') + (G.roads.some(r => r.a === s.id || r.b === s.id) ? '. Spariscono anche le strade che arrivano qui' : '') + '.</p>' +
        row(btn('demoyes', 'Sì, demolisci', s.id, 'warn') + btn('demono', 'No'));
    } else h += row(b.join(''));
    if (ui.colo === s.id) h += coloUI(s);
    // Classico: i soldi si teletrasportano tra la Capitale e le altre città (la Capitale tiene la maggioranza)
    if (DM.isClassic() && s.k !== 'cap' && DM.isCityLike(s) && DM.capitalOf(G, G.p)) h += row('<small>Soldi:</small>' +
      `<input type="number" id="mq" value="${ui.moneyQty || 1000}" min="1000" step="1000" inputmode="numeric" aria-label="Soldi da spostare">` +
      btn('moneyin', 'Porta qui dalla Capitale') + btn('moneyout', 'Manda alla Capitale'));
    if (ui.cedeBTo) h += row('<small>Cedi a:</small>' + G.names.map((n, o) => o !== G.p && !G.players[o].out ? btn('cedebto', n, o) : '').join('') + btn('cancel', 'Annulla'));
    h += roadUI(s) + cargoUI(s) + permUI(s) + (s.k === 'cap' ? dipUI() + allianceUI() : '');
    return h + '<small>Per far entrare una truppa: selezionala e tocca l’edificio.</small>';
  }

  function cargoUI(s) {
    const own = s.o === G.p, full = c => c.cg && DM.cargoPts(c.cg) > 0, seen = {};
    // negli edifici degli altri: solo chi ha qualcosa da consegnare. Delle truppe che portano poco (Nave, Sottomarino, Elicottero,
    // Carrarmato) si vedono quelle cariche e una sola vuota per tipo, così un esercito di 10 Carrarmati non riempie il riquadro
    const cars = DM.cargoNear(G, s).filter(c => own || full(c)).filter(c => 'CXA'.includes(c.t) || full(c) || (!seen[c.t] && (seen[c.t] = 1)));
    if (!cars.length) return '';
    const I = DM.purse(G, s), here = own ? ['mon'].concat(DM.ITEMS).filter(m => m === 'mon' ? I.mon > 0 : I.mat[m] > 0) : [];
    const lab = m => m === 'mon' ? 'soldi' : DM.nameOf(m).toLowerCase();
    return `<div class="cargo">${own ? '' : `<b>🎁 Consegna a ${G.names[s.o]}</b><small> (regali e scambi: si scarica, non si carica)</small><br>`}<label>Quantità (vuoto = il massimo): <input type="number" id="cq" min="0" inputmode="numeric" value="${ui.cargoQty || ''}"></label>` +
      cars.map(c => {
        const g = c.cg || { mon: 0, mat: {} }, on = ['mon'].concat(DM.ITEMS).filter(m => m === 'mon' ? g.mon > 0 : g.mat[m] > 0);
        // 🧪 👑 Regni: il cibo (dalla scorta delle tue città; si scarica in tutte le città)
        const fi = G.regni && DM.foodInfo ? DM.foodInfo(G, s) : null, fc = g.cibo > 0;
        const food = fi ? (own && fi.cibo >= .1 && DM.foodRoom(c) >= .1 ? btn('loadfood', 'Carica cibo', c.id) : '') + (fc ? btn('unloadfood', 'Scarica cibo', c.id) : '') : '';
        return `<div><b>${DM.trName(c.t, c.o)}</b> ${DM.cargoPts(g)}/${DM.CARGO_CAP[c.t]} punti · ${DM.fmtInv(g)}${fc ? ' · 🌾 ' + DM.fmtT(g.cibo) + ' di cibo' : ''}` +
          row(here.filter(m => DM.canLoad(c, m)).map(m => btn('load', 'Carica ' + lab(m), c.id + ':' + m)).join('') + food + on.map(m => btn('unload', 'Scarica ' + lab(m), c.id + ':' + m)).join('') + (on.length ? btn('unload', 'Scarica tutto', c.id + ':') : '')) + '</div>';
      }).join('') + '</div>';
  }

  // 🧪 👑 Regni: il Deposito. Gli scambi di chi guarda e, nel suo turno, la proposta nuova
  function depUI(s) {
    const me = DM.viewer ? DM.viewer(G) : G.p, turn = me === G.p && !waitNet() && !botNow() && G.phase === 'play';
    const st = { prop: 'aspetta la risposta', go: 'le truppe vanno al Deposito', back: 'le truppe tornano a casa' };
    const list = (G.trades || []).filter(t => t.dep === s.id && st[t.st] && (t.a === me || t.b === me));
    let h = '<div class="road"><b>🏪 Scambi</b><small> (la merce viaggia davvero: le truppe dello scambio vanno da sole e non contano nelle mosse)</small>';
    list.forEach(t => {
      const here = [t.inA ? G.names[t.a] : '', t.inB ? G.names[t.b] : ''].filter(Boolean);
      h += `<div class="r"><span>${esc(G.names[t.a])} dà <b>${DM.goodsText(t.give)}</b> ⇄ ${esc(G.names[t.b])} dà <b>${DM.wantText(t.want)}</b><br><small>${st[t.st]}${here.length ? ' · già arrivato: ' + here.map(esc).join(', ') : ''}</small></span></div>`;
      if (!turn || t.st !== 'prop') return;
      if (t.b === me) {
        const us = DM.tradeUnits(G, me, s).filter(u => DM.goodsValue && ((t.want.k === 'mon' ? (u.cg && u.cg.mon) : t.want.k === 'cibo' ? (u.cg && u.cg.cibo) : (u.cg && u.cg.mat[t.want.k])) || 0) >= t.want.q);
        h += us.length ? '<div class="r"><label>Manda: <select id="tdA' + t.id + '">' + us.map(u => `<option value="${u.id}">${DM.trName(u.t, u.o)} (${DM.goodsText(Object.assign({ mat: {} }, u.cg))})</option>`).join('') + '</select></label>' + btn('tradeok', '✅ Accetta', t.id, 'go') + btn('tradeno', 'Rifiuta', t.id) + '</div>'
          : '<div class="r"><small>Per accettare carica ' + DM.wantText(t.want) + ' su una tua truppa che porta cose, poi torna qui.</small>' + btn('tradeno', 'Rifiuta', t.id) + '</div>';
      } else h += row(btn('tradeno', 'Ritira la proposta', t.id));
    });
    if (turn && DM.depUsable(G, me, s)) {
      const who = G.players.map((q, i) => i).filter(i => i !== me && !G.players[i].out && !DM.tradeWar(G, me, i) && DM.depUsable(G, i, s));
      const us = DM.tradeUnits(G, me, s).filter(u => u.cg && DM.cargoPts(u.cg) > 0);
      if (!who.length) h += '<br><small>Non c’è nessuno con cui scambiare (con chi sei in guerra non si scambia).</small>';
      else if (!us.length) h += '<br><small>Per proporre uno scambio carica la merce su una tua truppa che porta cose (Carro, Nave, Elicottero…): poi la proponi qui in cambio di qualcosa.</small>';
      else {
        const things = [['mon', 'soldi'], ['cibo', 'cibo (t)']].concat(DM.MATERIALS.map(m => [m, DM.nameOf(m).toLowerCase() + ' (kg)']));
        h += '<div class="r"><label>Con: <select id="tdP">' + who.map(i => `<option value="${i}">${esc(G.names[i])}</option>`).join('') + '</select></label>' +
          '<label>Mandi: <select id="tdU">' + us.map(u => `<option value="${u.id}">${DM.trName(u.t, u.o)} (${DM.goodsText(Object.assign({ mat: {} }, u.cg))})</option>`).join('') + '</select></label></div>' +
          '<div class="r"><label>Vuoi: <select id="tdW">' + things.map(([k, n]) => `<option value="${k}">${n}</option>`).join('') + '</select></label>' +
          '<label>Quanto: <input type="number" id="tdQ" min="0" inputmode="numeric"></label>' + btn('tradeprop', '📨 Proponi', '', 'go') + '</div>';
      }
    } else if (!DM.depUsable(G, me, s)) h += '<br><small>Sei in guerra con chi ha questo Deposito: non lo puoi usare.</small>';
    return h + '</div>';
  }

  // strade: soldi e materiali vanno istantaneamente negli altri tuoi edifici collegati (idea del giocatore, 26 dicembre: tessere, filtri, colori del Banco).
  // ui.rt = { id: l'edificio, dir: 'to' (manda) o 'from' (porta qui), f: il filtro, to: id o 'all', m: la cosa o 'all', q: quanto }
  const FEMS = ['cap', 'citta', 'min', 'col', 'grotta', 'staz', 'mins'];
  const RT_GROUP = z => z.k === 'cap' || z.k === 'citta' ? 'citta' : z.k === 'min' ? 'min' : 'altro';
  const goodsOf = I => ['mon'].concat(DM.ITEMS).filter(m => m === 'mon' ? I.mon > 0 : I.mat[m] > .0005);
  const isGood = m => m === 'mon' || DM.MATERIALS.includes(m);   // «Tutto» = soldi e materiali: Bombe, pozioni e miglioramenti si scelgono uno per uno
  const goodIco = m => m === 'mon' ? '<i>💰</i>' : DM.MATERIALS.includes(m) ? hexOre(m) : `<i>${m === 'bomba' || m === 'superbomba' ? bombIco(m === 'superbomba') : DM.POTIONS[m] ? '🧪' : m.startsWith('bacca_') ? '🫐' : '🔧'}</i>`;
  const goodQ = (m, q) => m === 'mon' ? DM.fmtN(q) : DM.fmtQty(m, q);
  // quello che si vede e quello che è scelto adesso nel pannello delle strade
  function roadView(s) {
    const own = DM.purseSite(G, s), all = DM.roadLinked(G, s).filter(z => DM.purseSite(G, z) === z && z !== own);   // (gli edifici dentro le città usano la cassa della città)
    if (!ui.rt || ui.rt.id !== s.id) ui.rt = { id: s.id, dir: RT_GROUP(own) === 'citta' && !goodsOf(DM.purse(G, s)).length ? 'from' : 'to', f: '', to: null, m: null, q: '' };
    const R = ui.rt, inv = z => DM.purse(G, z), far = z => Math.hypot(z.x - s.x, z.y - s.y), rank = z => ['citta', 'altro', 'min'].indexOf(RT_GROUP(z));
    const groups = ['citta', 'min', 'altro'].map(k => [k, all.filter(z => RT_GROUP(z) === k)]).filter(g => g[1].length);
    const ores = [...new Set(all.filter(z => z.k === 'min').map(z => z.mt))];
    if (R.f && !groups.some(g => g[0] === R.f) && !ores.includes(R.f)) R.f = '';
    const list = all.filter(z => !R.f || RT_GROUP(z) === R.f || (z.k === 'min' && z.mt === R.f));
    if (R.dir === 'to') list.sort((a, b) => rank(a) - rank(b) || far(a) - far(b));
    else list.sort((a, b) => !!goodsOf(inv(b)).length - !!goodsOf(inv(a)).length || far(a) - far(b));
    const free = list.filter(z => !DM.roadBlocked(G, z)), full = free.filter(z => goodsOf(inv(z)).length);
    if (R.dir === 'to') { if (!free.some(z => z.id === R.to)) R.to = free.length ? free[0].id : null; }
    else if (R.to !== 'all' && !full.some(z => z.id === R.to)) R.to = full.length > 1 ? 'all' : full.length ? full[0].id : null;
    const src = R.dir === 'to' ? [own] : R.to === 'all' ? full : full.filter(z => z.id === R.to);
    const have = {}; src.forEach(z => goodsOf(inv(z)).forEach(m => { have[m] = (have[m] || 0) + (m === 'mon' ? inv(z).mon : inv(z).mat[m]); }));
    const what = ['mon'].concat(DM.ITEMS).filter(m => have[m] > 0), some = what.filter(isGood).length > 1;
    if (!(R.m === 'all' ? some : what.includes(R.m))) R.m = some && R.dir === 'from' ? 'all' : what[0] || null;
    return { R, all, groups, ores, list, full, src, have, what, some };
  }
  const siteTag = z => { const n = DM.siteProper(G, z); return n || DM.nameOf(z.k); };
  function roadLabel(s, V) {
    const { R, have } = V, n = parseFloat(String(R.q).replace(',', '.')) || 0;
    const x = R.m === 'all' ? 'tutto' : goodQ(R.m, n > 0 && R.to !== 'all' ? Math.min(n, have[R.m]) : have[R.m]) + (R.m === 'mon' ? ' soldi' : ' di ' + DM.nameOf(R.m).toLowerCase());
    return R.dir === 'to' ? '⬆️ Sposta ' + x + ' ' + DM.siteTo(G, DM.siteById(G, R.to)) : '⬇️ Porta qui ' + x;
  }
  // nel riquadro dell'edificio: il bottone che apre il pannello
  function roadUI(s) {
    const n = roadView(s).all.length;
    if (!n) return '';
    if (DM.roadBlocked(G, s)) return `<div class="roadb"><b>🛣️ Sposta lungo le strade</b><br><small class="warn">Questo edificio è stato attaccato: fino al giro ${s.atk + DM.ROAD_BLOCK} non manda e non riceve niente lungo le strade (usa un Carro).</small></div>`;
    return '<div class="roadb">' + btn('roadopen', '🛣️ Sposta lungo le strade', undefined, 'go') + `<small>${n === 1 ? 'Un edificio collegato' : n + ' edifici collegati'}: soldi e materiali arrivano istantaneamente.</small></div>`;
  }
  // il pannello: si ridisegna a ogni tocco; si chiude da solo se cambia il turno o l'edificio
  function roadPanel() {
    const P = $('roadP'), s = ui.selB;
    if (P.hidden) return;
    if (!s || s.o !== G.p || s.id !== ui.rtOpen || G.phase !== 'play' || botNow() || waitNet() || DM.roadBlocked(G, s)) { P.hidden = true; return; }
    const f = document.activeElement, k = f && P.contains(f) && f.dataset.act ? `[data-act="${f.dataset.act}"][data-arg="${f.dataset.arg || ''}"]` : '';
    $('roadBody').innerHTML = roadBody(s);
    const b = k && $('roadBody').querySelector(k); if (b) b.focus({ preventScroll: true });
  }
  function roadBody(s) {
    const V = roadView(s), { R, all, groups, ores, list, full, have, what, some } = V;
    if (!all.length) return '<p>Questo edificio non è collegato a niente.</p>';
    let h = `<p class="rth"><b style="color:${pcol(s.o)}">${esc(siteTag(s))}</b> · ${goodsOf(DM.purse(G, s)).length ? DM.fmtInv(DM.purse(G, s)) : 'vuoto'}</p>` + (R.say ? `<p class="msg" role="status">${esc(R.say)}</p>` : '');
    const tab = (k, t) => `<button type="button" data-act="rtdir" data-arg="${k}" aria-pressed="${R.dir === k}"${R.dir === k ? ' class="on"' : ''}>${t}</button>`;
    h += `<div class="rtd">${tab('to', '⬆️ Manda da qui')}${tab('from', '⬇️ Porta qui')}</div>`;
    if (R.dir === 'to' && !what.length) return h + '<small>Qui non c’è niente da mandare.</small>';
    const fb = (k, t, ico) => `<button type="button" data-act="rtf" data-arg="${k}" aria-pressed="${R.f === k}"${R.f === k ? ' class="on"' : ''}${ico ? ` title="Miniere di ${k}" aria-label="Miniere di ${k}"` : ''}>${ico || ''}${t}</button>`;
    const kinds = { citta: '🏙️ Città', min: '⛏️ Miniere', altro: '🏗️ Altri' };
    const filt = groups.length < 2 && ores.length < 2 ? '' : `<div class="rtf">${fb('', 'Tutti ' + all.length)}${groups.length > 1 ? groups.map(g => fb(g[0], kinds[g[0]] + ' ' + g[1].length)).join('') : ''}${ores.length > 1 && (!groups[1] || R.f === 'min' || ores.includes(R.f)) ? ores.map(m => fb(m, all.filter(z => z.mt === m && z.k === 'min').length, hexOre(m))).join('') : ''}</div>`;
    const tile = (id, ico, name, sub, off) => `<button type="button" class="rtt${String(R.to) === String(id) ? ' on' : ''}" data-act="rtto" data-arg="${id}" aria-pressed="${String(R.to) === String(id)}"${off ? ' disabled' : ''}>${ico}<span><b>${name}</b><small>${sub}</small></span></button>`;
    const near = z => { if (z.k !== 'min') return ''; const c = all.concat(s).filter(q => RT_GROUP(q) === 'citta' && DM.siteNick(G, q)).sort((a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y))[0]; return c && groups.some(g => g[0] === 'citta') ? 'vicino a ' + esc(DM.siteNick(G, c)) : ''; };
    const holds = z => { const I = DM.purse(G, z), L = goodsOf(I); return L.length ? L.slice(0, 2).map(m => (m === 'mon' ? '💰 ' : '') + goodQ(m, m === 'mon' ? I.mon : I.mat[m]) + (m === 'mon' || m === z.mt ? '' : ' ' + DM.nameOf(m).toLowerCase())).join(' · ') + (L.length > 2 ? ' …' : '') : 'vuoto'; };
    const head = h; h = '';
    h += `<h5>${R.dir === 'to' ? 'Dove' : 'Da dove'}</h5>` + filt + `<div class="rtl">` + (R.dir === 'from' && full.length > 1 ? tile('all', '<i>🧺</i>', 'Da tutti', full.length + ' edifici con qualcosa') : '') + list.map(z => {
      const blk = DM.roadBlocked(G, z), nm = DM.siteNick(G, z), mine = z.k === 'min' && !nm;
      return tile(z.id, z.k === 'min' ? hexOre(z.mt) : `<i>${resIcon(z.k)}</i>`, esc(mine ? z.mt[0].toUpperCase() + z.mt.slice(1) : siteTag(z)),
        blk ? '⚠️ attaccata: ferma fino al giro '.replace(/a: ferma/, FEMS.includes(z.k) ? 'a: ferma' : 'o: fermo') + (z.atk + DM.ROAD_BLOCK) : [mine ? 'Miniera' : nm ? DM.nameOf(z.k) : '', R.dir === 'to' ? '' : holds(z), near(z)].filter(Boolean).join(' · ') || holds(z), blk || (R.dir === 'from' && !goodsOf(DM.purse(G, z)).length));
    }).join('') + '</div>';
    if (R.to === null || !R.m) return head + h + `<small>${R.dir === 'from' ? 'Non c’è niente da portare qui.' : 'Adesso non può ricevere nessuno.'}</small>`;
    const good = (m, t, q) => `<button type="button" class="rtg${R.m === m ? ' on' : ''}" data-act="rtm" data-arg="${m}" aria-pressed="${R.m === m}">${m === 'all' ? '<i>🧺</i>' : goodIco(m)}<span><b>${t}</b><small>${q}</small></span></button>`;
    let w = '<h5>Cosa</h5><div class="rtw">' + (some ? good('all', 'Tutto', 'soldi e materiali') : '') + what.map(m => good(m, m === 'mon' ? 'Soldi' : DM.nameOf(m), goodQ(m, have[m]))).join('') + '</div>';
    if (R.m !== 'all' && R.to !== 'all') w += `<div class="rtq"><label for="rtQ">Quanto${R.m !== 'mon' && DM.unitOf(R.m) !== '×' ? ' (' + DM.unitOf(R.m) + ')' : ''}</label><input type="number" id="rtQ" min="0" step="any" inputmode="decimal" placeholder="tutto" value="${esc(R.q)}">${btn('rtq', 'Metà', .5)}${btn('rtq', 'Tutto', 1)}</div>`;
    return head + (R.dir === 'to' ? w + h : h + w) + `<button type="button" class="go rtgo" id="rtGo" data-act="roadsend">${esc(roadLabel(s, V))}</button>`;
  }
  // il bottone: uno o tanti edifici, una cosa o tutto
  function roadGo(s) {
    const V = roadView(s), { R, src, what } = V, n = Math.max(0, parseFloat(String(R.q).replace(',', '.')) || 0), dst = R.dir === 'to' ? DM.siteById(G, R.to) : s;
    if (!src.length || !dst || !R.m) return '';
    const L = R.m === 'all' ? what.filter(isGood) : [R.m], got = {}, from = new Set();
    if (src.length === 1 && L.length === 1) { const m = DM.roadSend(G, src[0], dst, L[0], n && DM.unitOf(L[0]) === 't' ? Math.round(n * 1000) / 1000 : Math.floor(n)); if (/^Spostati/.test(m)) R.q = ''; return m; }
    src.forEach(z => { const I = DM.purse(G, z); L.forEach(m => { const q = m === 'mon' ? I.mon : I.mat[m] || 0; if (q > .0005 && /^Spostati/.test(DM.roadSend(G, z, dst, m))) { got[m] = (got[m] || 0) + q; from.add(z.id); } }); });
    const K = Object.keys(got);
    return K.length ? 'Spostati istantaneamente ' + DM.siteTo(G, dst) + (src.length > 1 ? ' da ' + from.size + ' edifici' : '') + ': ' + K.map(m => goodQ(m, got[m]) + (m === 'mon' ? ' soldi' : ' di ' + DM.nameOf(m).toLowerCase())).join(', ') + '.' : 'Non si è spostato niente.';
  }

  // ---- alleanze ----
  // nell'edificio di un altro: se puoi usarlo (alleato o permesso), oppure chiedi di usarlo / chiedi l'alleanza
  function useUI(s) {
    if (G.phase !== 'play' || waitNet() || G.zb || s.o < 0 || !G.players[s.o] || G.players[s.o].out) return '';
    if (DM.allied(G, G.p, s.o)) return '<br><small>🤝 Alleato: puoi usare questo edificio come i tuoi (entrare, partire e atterrare, schierare).</small>';
    const b = [];
    if (DM.permitted(G, G.p, s)) b.push('<small>🔑 Hai il permesso di usarlo.</small>');
    else b.push(btn('askuse', '🙏 Chiedi di usarlo', s.id));
    if (s.k === 'cap' && (!DM.isBot(G, s.o) || DM.botAllyOn(G))) b.push(btn('askally', '🤝 Chiedi alleanza', s.o));
    return row(b.join(''));
  }
  // nel tuo edificio: a chi l'hai prestato (e togli il permesso)
  function permUI(s) {
    const P = (G.perm || []).filter(p => p.s === s.id && G.players[p.o] && !G.players[p.o].out);
    return P.length ? row('<small>🔑 Lo può usare:</small>' + P.map(p => btn('revoke', 'Togli permesso a ' + G.names[p.o], s.id + ':' + p.o)).join('')) : '';
  }
  // nella tua Capitale: alleati, richieste, uscire, vincere insieme
  function allianceUI() {
    if (G.zb || G.phase !== 'play') return '';
    const me = G.p, al = DM.allies(G, me);
    const others = G.players.map((q, i) => i).filter(i => i !== me && !G.players[i].out && (!DM.isBot(G, i) || (DM.botAllyOn(G) && !G.players[i].reb)) && !DM.allied(G, me, i));
    if (!al.length && !others.length && !DM.reqsFor(G, me).length) return '';
    let h = '<div class="ally"><b>🤝 Alleanze</b>';
    if (al.length) h += '<br><small>Alleati: ' + al.map(o => `<b style="color:${pcol(o)}">${G.names[o]}</b>`).join(', ') + '. Non vi conquistate e non vi sparate; gli edifici si usano insieme.</small>';
    else if (!DM.dealsOf || !DM.dealsOf(G, me).length) h += '<br><small>Con un alleato non vi conquistate, non vi sparate e usate gli edifici l’uno dell’altro. Mettetevi d’accordo anche in chat!</small>';
    DM.reqsFor(G, me).forEach(r => { h += '<p class="req">' + DM.reqText(G, r) + '</p>' + row(btn('reqans', 'Rifiuta', r.id + ':' + me + ':0') + btn('reqans', 'Accetta', r.id + ':' + me + ':1', 'go')); });
    al.filter(o => DM.botBye(G, o)).forEach(o => { h += `<br><small class="warn">👋 ${esc(G.names[o])} lascia l’alleanza al giro ${DM.botBye(G, o)}.</small>`; });
    if (ui.allySay && ui.allySay[0] === me && ui.allySay[1] === G.round && !al.length && (!DM.dealsOf(G, me).length || ui.allySay[3])) h += '<p class="req" role="status">' + esc(ui.allySay[2]) + '</p>';   // la risposta del bot, qui vicino al bottone
    const deals = DM.dealsOf ? DM.dealsOf(G, me) : [];   // 👑 cosa chiede un bot in cambio, e i minerali da consegnare (js/botallea.js)
    const fits = o => !DM.allyFits || !DM.botAllyOn(G) || DM.allyFits(G, me, o);
    if (al.length && others.length && !others.some(fits)) h += '<br><small>' + (DM.allyMax(G) === 3 ? 'Siete già in tre: di più, coi bot, non si può.' : 'Con meno di ' + DM.BA.three + ' stati in gioco un’alleanza coi bot è solo in due.') + '</small>';
    deals.forEach(d => {
      const nm = `<b style="color:${pcol(d.b)}">${esc(G.names[d.b])}</b>`;
      h += '<div class="deal">' + (d.end ? `<span class="dico">${hexOre(d.m)}</span><p>${nm} aspetta <b>${esc(DM.dealWhat(G, d))}</b>.<br><small>Consegnati ${DM.fmtQty(d.m, d.got)} su ${DM.fmtQty(d.m, d.q)}, entro il giro ${d.end}. Scaricali in un suo edificio qualsiasi, anche in più viaggi.</small></p><progress max="${d.q}" value="${d.got}"></progress>` + row(btn('dealno', 'Lascia perdere', d.id))
        : `<span class="dico">${d.k === 'mat' ? hexOre(d.m) : d.k === 'mon' ? '💰' : '⚔️'}</span><p>${nm} si allea con te se ${d.k === 'war' ? 'dichiari guerra a <b>' + esc(G.names[d.x]) + '</b>' : 'gli dai <b>' + esc(DM.dealWhat(G, d)) + '</b>'}.<br><small>${d.why ? esc(d.why[0].toUpperCase() + d.why.slice(1)) + '. ' : ''}${d.k === 'war' ? 'La guerra comincia subito.' : d.k === 'mon' ? 'I soldi passano subito a lui.' : 'Hai ' + DM.BA.days + ' giri per portarli in un suo edificio.'}</small></p>` + row(btn('dealno', 'Rifiuta', d.id) + btn('dealyes', d.k === 'mon' ? 'Paga' : d.k === 'war' ? 'Entra in guerra' : 'Accetta', d.id, 'go'))) + '</div>';
    });
    const wait = (G.reqs || []).filter(r => r.from === me && r.k !== 'peace');
    if (wait.length) h += '<br><small>⏳ Aspetti la risposta: ' + wait.map(r => (r.k === 'ally' ? 'alleanza con ' + G.names[r.b] : r.k === 'use' ? 'permesso da ' + G.names[r.to[0]] : r.k === 'colo' ? 'coloni da ' + G.names[r.b] : 'vittoria insieme')).join(', ') + '.</small>';
    const b = others.filter(o => !deals.some(d => d.b === o) && fits(o)).map(o => btn('askally', 'Chiedi alleanza a ' + G.names[o], o));
    if (al.length && DM.onlyAllies(G)) b.unshift(btn('askwin', '🏆 Proponi di vincere insieme', '', 'go'));
    if (al.length) b.push(btn('allyleave', '💔 Esci dall’alleanza', '', 'warn'));
    // uscire chiede conferma (al posto dei pulsanti, così si vede subito)
    h += ui.allyLeave ? '<p class="req">Esci dall’alleanza? Lo sapranno tutti, e le tue truppe dentro gli edifici degli alleati (e le loro nei tuoi) escono subito.' + (DM.leaveIsBetrayal && DM.leaveIsBetrayal(G, me) ? ' <b>Il tuo alleato è in guerra: se lo lasci adesso è un tradimento</b>, e per ' + DM.BA.betray + ' giri non si fiderà più di te.' : '') + '</p>' + row(btn('allyleaveyes', 'Sì, esco', '', 'warn') + btn('allyleaveno', 'No')) : row(b.join(''));
    return h + '</div>';
  }
  // 🧪 guerra e pace: nella tua Capitale, con chi sei in guerra; dichiarare guerra (chiede conferma) e proporre la pace
  function dipUI() {
    if (!G.dip || G.phase !== 'play') return '';
    const me = G.p, rest = G.players.map((q, i) => i).filter(i => i !== me && !G.players[i].out && !DM.allied(G, me, i));
    if (!rest.length) return '';
    const war = rest.filter(o => DM.dipWar(G, me, o)), calm = rest.filter(o => !DM.dipWar(G, me, o));
    const nm = o => `<b style="color:${pcol(o)}">${esc(G.names[o])}</b>`;
    let h = '<div class="ally"><b>⚔️ Guerra e pace</b><br><small>' +
      (war.length ? 'In guerra con ' + war.map(nm).join(', ') + '. ' : 'Non sei in guerra con nessuno. ') +
      (calm.length ? 'In pace con ' + calm.map(nm).join(', ') + ': non vi sparate e non vi conquistate finché qualcuno non dichiara guerra.' : '') + '</small>';
    const wait = (G.reqs || []).filter(r => r.from === me && r.k === 'peace');
    if (ui.dipSay && ui.dipSay[0] === me && ui.dipSay[1] === G.round && !wait.length) h += '<p class="req">' + esc(ui.dipSay[2]) + '</p>';   // la risposta del bot, qui vicino al bottone
    if (wait.length) h += '<br><small>⏳ Aspetti la risposta: la pace con ' + wait.map(r => esc(G.names[r.b])).join(', ') + '.</small>';
    if (ui.dipWar !== undefined && calm.includes(ui.dipWar)) {
      const V = DM.govVote ? DM.govVote(G, me, 'war') : null, no = V && !V.ok;   // 🗳️ in Repubblica vota il Parlamento
      return h + '<p class="req">Dichiari guerra a ' + nm(ui.dipWar) + '? Vale subito e lo sapranno tutti.' + (V ? '<br>' + voteLine(V) + (no ? '<br>' + decText() : '') : '') + '</p>' + row(btn('dipwaryes', no ? '⚡ Guerra col decreto' : 'Sì, guerra', ui.dipWar, 'warn') + btn('dipwarno', 'No')) + '</div>';
    }
    const b = calm.map(o => btn('dipwar', '⚔️ Dichiara guerra a ' + esc(G.names[o]), o, 'warn'))
      .concat(war.filter(o => G.regni || !DM.isBot(G, o)).map(o => btn('dippeace', '🕊️ Proponi la pace a ' + esc(G.names[o]), o)));
    return h + (b.length ? row(b.join('')) : '') + '</div>';
  }
  // le richieste per chi gioca su questo telefono (Accetta / Rifiuta sullo schermo) e gli avvisi per tutti
  const asked = new Set();
  let newsSeen = 0;
  const seenNews = () => { newsSeen = Math.max(newsSeen, G.newsId || 0); };   // le notizie di una mia azione: le ho già nel messaggio
  function alliancePrompts() {
    if (!DM.reqsFor || G.phase === 'num' || G.phase === 'kit' || G.phase === 'cap') return;
    const me = localHumans();
    (G.news || []).filter(n => n.id > newsSeen).forEach(n => {
      newsSeen = n.id;
      if (!n.to || n.to.some(o => me.includes(o))) DM.announce({ icon: n.i, text: esc(n.x), ms: 6000 });
    });
    if (G.phase !== 'play') return;
    me.forEach(o => DM.reqsFor(G, o).forEach(r => {
      const k = (G.nid || '') + ':' + r.id + ':' + o;
      if (asked.has(k)) return;
      asked.add(k);
      const who = me.length > 1 ? `<small>Per <b style="color:${pcol(o)}">${G.names[o]}</b>:</small> ` : '';
      DM.announce({ key: 'req' + r.id + ':' + o, icon: r.k === 'ally' ? '🤝' : r.k === 'use' ? '🙏' : r.k === 'peace' ? '🕊️' : r.k === 'name' ? '📜' : r.k === 'colo' ? '🧳' : '🏆', text: who + DM.reqText(G, r),
        btns: [['Rifiuta', () => answer(r.id, o, false)], ['Accetta', () => answer(r.id, o, true), 'go']] });
    }));
  }
  // la risposta si scrive nella partita dal telefono di chi è di turno (online: ci pensa DM.Online)
  function answer(id, o, yes) {
    if (!G) return;
    DM.announce.clear('req' + id + ':' + o);
    if (online() && !netMine(G.p)) { DM.Online.answer(id, yes); return; }
    const r = DM.answerReq(G, id, o, yes);
    if (r) { ui.msg = r; seenNews(); }
    render();
  }
  // online: la risposta di un altro telefono, arrivata a me che sono di turno
  DM.netAnswer = function (id, by, yes) {
    if (!G || !netMine(G.p)) return false;
    const r = DM.answerReq(G, id, by, yes);
    if (r) render();
    return true;
  };

  function cedeUI() {
    const cd = ui.cede;
    if (cd.newp) return '<b>Nuovo giocatore</b>: scegli il suo kit. La sua Capitale sarà nella zona ceduta.' + row(DM.KITS.map((k, i) => btn('cedenew', k.name, i)).join('') + btn('cedeback', 'Indietro'));
    return `<b>Cessione</b>: ${(cd.cells.length / 16).toFixed(1)} cm²${cd.snap ? ' (il confine segue quello dei biomi)' : ' (linea libera)'}. A chi?` +
      row(btn('cedekeep', 'Non cedere edifici: ' + (ui.keep ? 'Sì' : 'No')) + (cd.auto ? btn('cedesnap', cd.noSnap ? 'Aggancia al bioma' : 'Non agganciare al bioma') : '')) +
      row(G.names.map((n, o) => o !== G.p && !G.players[o].out ? btn('cedeto', n, o) : '').join('') + btn('cedeto', 'Nessuno', -1) +
        (G.np < DM.MAX_PLAYERS ? btn('cedenewp', 'Nuovo giocatore') : '') + btn('cedecancel', 'Annulla'));
  }

  function eco() {
    $('shopT').textContent = G.bat ? 'Negozio' : 'Negozio dell’edificio';
    if (G.bat) return batEco();   // 🧪 la Battaglia: si compra con i punti
    const s = ui.selB;
    $('ecoMsg').textContent = ui.msg && !/[<]/.test(ui.msg) ? ui.msg : '';
    const cl = DM.isClassic() || (DM.isZombie && DM.isZombie());   // con gli zombi, come nel Classico: solo soldi, che si teletrasportano
    const zm = DM.isZombie && DM.isZombie();
    $('bancoBox').hidden = cl || zm; $('ecoTab').textContent = cl || zm ? 'Negozio' : 'Banco';   // nel Classico e con gli zombi il Banco non c'è
    $('ecoT').innerHTML = (s ? `<div class="ecoHead">Edificio scelto: <b style="color:${pcol(s.o)}">${DM.siteNick(G, s) ? esc(DM.siteNick(G, s)) + ' · ' : ''}${DM.nameOf(s.k)}</b> <small>· vita ${DM.fmtN(s.hp)}/${DM.fmtN(DM.maxHp(s))}</small></div><div class="chips">${invChips(s.inv).join('') || chip('vuoto', 'empty')}</div>` : '<small>Prima tocca un tuo edificio sulla mappa: ' + (cl ? 'si compra lì, con i soldi di tutte le tue città.' : 'si vende e si compra con quello che c’è dentro.') + '</small>') +
      (G.phase === 'play' ? (cl ? `<small>Soldi totali: ${DM.fmtN(DM.moneyOf(G, viewer()))}${zm ? '' : ' (la Capitale ne tiene più della metà)'}</small>` :
        `<small>Miniere: ${G.sites.filter(z => z.k === 'min' && z.o === viewer()).length} · soldi totali: ${DM.fmtN(DM.moneyOf(G, viewer()))}</small>`) : '') +
      (G.phase === 'play' && DM.ctAverage && DM.ctAverage(G, viewer()) ? `<div class="ctb">😀 Contentezza media del regno: ${ctBars(DM.ctAverage(G, viewer()))}</div>` + govUI() + dynUI() + lawsUI() : '');
    if (!cl) banco(s);
    shop(s);
  }

  // 🧪 la Battaglia: il negozio a punti (le truppe vanno nella riserva; durante lo schieramento si possono ridare indietro)
  function batEco() {
    $('ecoMsg').textContent = ui.msg && !/[<]/.test(ui.msg) ? ui.msg : '';
    $('bancoBox').hidden = true; $('ecoTab').textContent = 'Negozio';
    const live = G.phase === 'play' && !waitNet() && !botNow(), q = DM.cur(G), dep = G.bat.dep;
    $('ecoT').innerHTML = `<div class="ecoHead">${DM.isSiege && DM.isSiege(G) ? '🏰 Assedio' : '⚔️ Battaglia'} ${DM.battleSize(G).name.toLowerCase()}: <b>${pts(live ? q.pts : 0)}</b> da spendere</div>` +
      (DM.isSiege && DM.isSiege(G) ? `<small class="sub">${DM.siegePointsText(G, viewer())}</small><br>` : '') +
      `<small>${dep ? 'Compra le truppe, poi mettile nella tua zona di partenza (📦 Riserva). Finché non premi «Pronto» puoi ridarle indietro: tornano i punti.' : 'I punti che avanzano sono i rinforzi: le truppe comprate adesso entrano dalla tua zona di partenza e si muovono dal turno dopo.'}</small>`;
    const keys = DM.battleKeys(G), inRes = live ? Object.values(q.res).reduce((t, n) => t + n, 0) : 0;
    // «📍 Schiera da solo» (prima della battaglia, non nell'Assedio)
    const ready = dep && !(DM.isSiege && DM.isSiege(G)) ? `<div class="item"><span class="pic" aria-hidden="true">📍</span><div class="what"><b>Schiera da solo</b><div><small>Le truppe della riserva vanno nella tua zona di partenza: davanti chi combatte, dietro chi tira e chi cura.</small></div></div><button type="button" class="playonly${inRes ? ' go' : ''}" data-act="batauto"${live && inRes ? '' : ' disabled'}>Schiera</button></div>` : '';
    $('shop').innerHTML = ready + '<h4>Truppe</h4>' + STATKEY + keys.map(k => {
      const pr = DM.battlePrice(k), why = live ? DM.battleBuyError(G, k) : 'non tocca a te', n = live ? q.res[k] || 0 : 0;
      return `<div class="item${why ? ' no' : ''}">${T[k] ? shopPic(k) : `<span class="pic" aria-hidden="true">${resIcon(k)}</span>`}<div class="what"><b>${DM.nameOf(k)}</b>${shopStats(k)}<div class="cost">${chip('⚔️ ' + pts(pr), 'gold')}${n ? chip('in riserva ' + n) : ''}</div>${why && live && !/abbastanza/.test(why) ? `<div class="soon">${why}</div>` : ''}</div><div class="btns">` +
        (dep && n ? `<button type="button" class="playonly" data-act="batsell" data-arg="${k}" aria-label="Ridai indietro ${DM.nameOf(k)}">−</button>` : '') +
        `<button type="button" class="playonly${why ? '' : ' go'}" data-act="batbuy" data-arg="${k}">Compra</button></div></div>`;
    }).join('');
    shopFind();
  }

  // Banco: una scheda per materiale, con il prezzo di oggi (meteoriti, crisi, corsa all'oro) e i lotti da vendere
  const ORE_COL = () => Object.assign({ legno: '#8b5a2b', pietra: '#8d8d8d', criolite: '#bfe9f2' }, DM.ORE_COL || {});
  const LIGHT_ORE = ['argento', 'oro', 'platino', 'diamanti', 'criolite', 'uranio'];
  const hexOre = m => `<svg class="ore" viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><path d="${[0, 1, 2, 3, 4, 5].map(i => (i ? 'L' : 'M') + Math.cos(i * Math.PI / 3).toFixed(3) + ' ' + Math.sin(i * Math.PI / 3).toFixed(3)).join(' ')}Z" fill="${ORE_COL()[m] || '#777'}" stroke="#fff" stroke-width=".14"/><text x="0" y=".3" text-anchor="middle" font-size="${(DM.SYMBOL[m] || '').length > 1 ? .78 : .9}" font-weight="800" fill="${LIGHT_ORE.includes(m) ? '#222' : '#fff'}" font-family="sans-serif">${DM.SYMBOL[m] || m[0].toUpperCase()}</text></svg>`;
  const lastRound = k => Math.max(...(G.events || []).filter(e => e.k === k && e.until > G.round).map(e => e.until - 1));
  function bankLots(s, m) { return s ? Math.floor((DM.purse(G, s).mat[m] || 0) / DM.BANK[m][0]) : 0; }
  function banco(s) {
    const live = G.phase === 'play' && !waitNet(), mine = live && s && s.o === G.p, sold = live ? DM.cur(G).sold : '';
    if (ui.bankFor !== (mine ? s.id + '/' + G.round + '/' + G.p : '')) { ui.bankFor = mine ? s.id + '/' + G.round + '/' + G.p : ''; ui.bankQ = {}; }
    const ms = DM.MATERIALS.filter(m => DM.BANK[m]);
    const ban = [];
    if (DM.eventOn && !DM.isClassic()) {
      if (DM.eventOn(G, 'meteoriti')) ban.push(`☄️ <b>Pioggia di meteoriti</b>: ${ms.includes('pietra') ? 'metalli e pietra' : 'metalli'} pagati la metà fino al giro ${lastRound('meteoriti')}.`);
      if (DM.eventOn(G, 'crollo')) ban.push(`📉 <b>Banco in crisi</b>: tutto pagato la metà fino al giro ${lastRound('crollo')}.`);
      (G.events || []).filter(e => e.k === 'corsa' && e.until > G.round).forEach(e => ban.push(`🤑 <b>Corsa all’oro</b>: ${e.m} pagato il triplo fino al giro ${e.until - 1}.`));
    }
    const owned = m => bankLots(mine ? s : null, m) > 0;
    const order = ms.filter(m => m === sold && owned(m)).concat(ms.filter(m => m !== sold && owned(m)), ms.filter(m => !owned(m)));
    const card = m => {
      const [lot, base] = DM.BANK[m], pr = DM.bankPrice ? DM.bankPrice(G, m, mine ? s : null) : base, have = mine ? DM.purse(G, s).mat[m] || 0 : 0, k = bankLots(mine ? s : null, m);
      const locked = !!sold && sold !== m, off = !mine || locked || !k, n = Math.max(1, Math.min(k, ui.bankQ[m] || 1));
      const tag = pr === base ? '' : (pr < base ? (DM.eventOn(G, 'meteoriti') && (DM.METALS || []).includes(m) ? '☄️ ' : '📉 ') : '🤑 ') + (pr * 2 === base ? '½' : pr * 4 === base ? '¼' : pr === base * 3 ? '×3' : '×' + String(Math.round(pr / base * 100) / 100).replace('.', ','));
      const price = pr === base ? `<b>${DM.fmtN(pr)}</b>` : `<s>${DM.fmtN(base)}</s> ${chip(tag + ' ' + DM.fmtN(pr), 'gold')}`;
      return `<div class="bk${off ? ' off' : ''}" data-m="${m}">${hexOre(m)}<div><div class="top"><b>${m.charAt(0).toUpperCase() + m.slice(1)}</b><small>${!mine ? '' : have ? 'hai ' + DM.fmtQty(m, have) : 'non ne hai qui'}</small></div>` +
        `<div class="pr">${DM.fmtQty(m, lot)} = ${price} soldi</div></div>` +
        (mine && locked && k ? `<div class="why">🔒 In questo turno vendi solo ${sold}.</div>` : '') +
        (mine && k && !locked ? `<div class="row"><button type="button" data-act="bankq" data-arg="${m}|-1" aria-label="Un lotto in meno"${n <= 1 ? ' disabled' : ''}>−</button><span class="n">${n} × ${DM.fmtQty(m, lot)}</span><button type="button" data-act="bankq" data-arg="${m}|1" aria-label="Un lotto in più"${n >= k ? ' disabled' : ''}>+</button><button type="button" class="all" data-act="bankq" data-arg="${m}|all"${n >= k ? ' disabled' : ''}>Tutto</button></div>` +
          `<button type="button" class="sell go playonly" data-act="banksell" data-arg="${m}">Vendi per ${DM.fmtN(n * pr)} soldi</button>` : '') + '</div>';
    };
    $('bancoBox').innerHTML = '<h3>Vendi al Banco</h3>' + ban.map(t => `<div class="bkban">${t}</div>`).join('') +
      (mine ? '' : '<small>Tocca un tuo edificio sulla mappa per vendere quello che contiene. Questi sono i prezzi di oggi.</small>') +
      (mine && !ms.some(owned) ? '<small>In questo edificio non ci sono materiali da vendere.</small>' : '') + order.map(card).join('');
  }

  // il disegno di ogni cosa nel Negozio: le truppe col colore di chi compra, il resto con la sua icona
  const pics = new Map();
  function shopPic(k) {
    if (!T[k]) return `<span class="pic" aria-hidden="true">${DM.POTIONS[k] ? '🧪' : k === 'bomba' || k === 'superbomba' ? bombIco(k === 'superbomba') : k.startsWith('upg_') ? '🔧' : resIcon(k)}</span>`;
    const o = viewer(), col = pcol(o >= 0 ? o : G.p), key = [DM.mode, G.regni ? 1 : 0, k, col].join('|');
    if (!pics.has(key)) {
      if (pics.size > 120) pics.clear();   // (il colore Aurora cambia di continuo)
      const cv = document.createElement('canvas'); cv.width = cv.height = 96;
      troopDisc(cv, k, col); pics.set(key, cv.toDataURL());
    }
    return `<img class="pic" src="${pics.get(key)}" alt="">`;
  }
  // una truppa nel suo cerchio colorato, come sulla mappa (Riserva e Negozio)
  function troopDisc(cv, k, col) {
    const c = cv.getContext('2d'); c.scale(cv.width / 2, cv.width / 2);
    c.fillStyle = col; c.beginPath(); c.arc(1, 1, .94, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = .09; c.stroke();
    DM.drawTroopIcon(c, k, 1, 1, .62, '', col);
  }
  // vita, danno, gittata e velocità: quello che serve per scegliere
  function shopStats(k) {
    const t = T[k];
    if (!t || (DM.troopHint && DM.troopHint(G, k))) return '';
    const cm = n => String(Math.round(n * 100) / 100).replace('.', ',') + ' cm', v = t.land ? t.land.P : t.air || t.sea;
    return `<div class="stats"><span title="vita">❤️ ${DM.fmtN(t.hp)}</span>${t.dmg > 0 ? `<span title="danno">⚔️ ${DM.fmtN(t.dmg)}</span><span title="gittata">🎯 ${cm(t.range)}</span>` : ''}${v ? `<span title="velocità">🦶 ${cm(v)}</span>` : ''}</div>`;
  }
  const STATKEY = '<div class="statkey"><span>❤️ vita</span><span>⚔️ danno</span><span>🎯 gittata</span><span>🦶 velocità</span></div>';
  // Negozio: tutto quello che si compra, con il costo; più chiaro quello che qui non si può comprare
  const SHOP = [['Truppe', ['S', 'N', 'E', 'T', 'U', 'C', 'X', 'A']], ['Edifici (vanno nella riserva)', ['acc', 'citta', 'porto', 'aer', 'col', 'min', 'grotta', 'dep', 'staz', 'mins']],
    ['Difese (vanno nella riserva)', ['mina', 'muro']],
    ['Ponti (a pezzi da 1 cm)', ['ponte1']], ['Miglioramenti (restano nell’edificio, come le pozioni)', ['upg_ponte', 'upg_muro', 'upg_mina']], ['Armi', ['bomba', 'superbomba']], ['Pozioni', Object.keys(DM.POTIONS)]];
  // l'icona della Bomba e della Superbomba (Antichità: Frecce infuocate e Fulmine; Medioevo: Pioggia di fuoco e di meteore)
  const bombIco = big => DM.isPolvere && DM.isPolvere() ? (big ? '🛢️' : '🚀') : DM.isMedioevo && DM.isMedioevo() ? (big ? '☄️' : '🔥') : DM.isAntica && DM.isAntica() ? (big ? '⚡' : '🔥') : (big ? '☢️' : '💣');
  const chip = (t, cls) => `<span class="chip${cls ? ' ' + cls : ''}">${t}</span>`;
  const costChips = o => chip('💰 ' + DM.fmtN(o.m)) + Object.keys(o.r).map(m => chip(DM.fmtQty(m, o.r[m]) + ' ' + m)).join('');
  function canBuyHere(s, k) {
    if (!s || s.o !== G.p) return false;
    if (DM.invented && !DM.invented(G, k)) return false;   // macchina del tempo: non ancora inventato
    if (DM.banned && DM.banned(G, k)) return false;   // scenari storici: niente cose di fantasia
    if (DM.maxError && DM.maxError(G, k)) return false;   // Medioevo: un Drago a testa
    if (T[k]) { if (k === 'U') return DM.SPAWNS[s.k].includes(k) && !!DM.waterSpot(G, s); if (k === 'N' && (s.k === 'cap' || s.k === 'citta')) return !!DM.riverSpot(G, s); if (!DM.SPAWNS[s.k].includes(k)) return false; }
    if (k === 'bomba' && !DM.BOMB.bomba.from.includes(s.k)) return false;
    if (k === 'superbomba' && !DM.BOMB.superbomba.from.includes(s.k)) return false;
    return DM.costOf(G, k, s).some(o => DM.canPay(DM.payInvs(G, s), o));
  }
  // 🔎 cerca nel negozio: per nome o per gruppo («pozioni»); se non c'è niente, nelle descrizioni («cura»)
  const flat = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'\s]+/g, ' ').trim();
  function shopFind() {
    const box = $('shop'), q = flat($('shopQ').value), L = [];
    let h = null;
    [...box.children].forEach(e => {
      if (e.tagName === 'H4') h = { e, t: flat(e.textContent), more: [] };
      else if (e.classList.contains('item')) L.push({ e, h, n: flat(e.querySelector('.what > b').textContent), d: flat([...e.querySelectorAll('.thint')].map(z => z.textContent).join(' ')) });
      else if (h && e.classList.contains('statkey')) h.more.push(e);
    });
    const has = z => !q || q.split(' ').every(w => (' ' + z).includes(' ' + w) || (w.length > 2 && z.includes(w)));
    let on = L.filter(z => has(z.n) || (z.h && has(z.h.t)));
    if (!on.length) on = L.filter(z => has(z.d));
    L.forEach(z => { z.e.hidden = !on.includes(z); });
    [...new Set(L.map(z => z.h).filter(Boolean))].forEach(z => { z.e.hidden = !on.some(i => i.h === z); z.more.forEach(m => { m.hidden = z.e.hidden; }); });
    $('shopNo').hidden = !q || !!on.length;
  }
  function shop(s) {
    const cl = DM.isClassic() || (DM.isZombie && DM.isZombie());
    $('shop').innerHTML = (s && s.o === G.p ? '' : '<small>Tocca un tuo edificio sulla mappa per comprare' + (cl ? '.' : ' con quello che contiene.') + '</small>') +
      SHOP.map(([title, ks]) => [title, (title === 'Pozioni' ? Object.keys(DM.POTIONS) : title === 'Truppe' ? (DM.troopKeys ? DM.troopKeys(G) : DM.TROOP_KEYS).split('') : ks).filter(k => DM.COST[k] && !(DM.banned && DM.banned(G, k)))]).filter(([, ks]) => ks.length).map(([title, ks]) => `<h4>${title}</h4>` + (title === 'Truppe' ? STATKEY : '') + ks.map(k => {
        const ok = canBuyHere(s, k), later = DM.invented && !DM.invented(G, k) ? DM.inventRound(G, k) : null;
        return `<div class="item${ok ? '' : ' no'}${later ? ' later' : ''}">${shopPic(k)}<div class="what"><b>${k === 'upg_ponte' ? 'Miglioramento ponte (1 cm al liv. 2)' : k === 'upg_mina' ? 'Miglioramento mina (colpisce anche ' + (DM.planeEra && DM.planeEra(G) ? 'gli Aerei)' : 'gli Elicotteri)') : k === 'upg_muro' ? DM.UPG_PACK.upg_muro + ' miglioramenti di muro (+vita e congelamento)' : k === 'muro' ? 'Pezzo di muro (1 cm)' : DM.nameOf(k)}</b>${DM.troopHint && DM.troopHint(G, k) ? '<small class="thint">' + DM.troopHint(G, k) + '</small>' : ''}${shopStats(k)}<div class="cost">${DM.costOf(G, k, s).map(costChips).join('<small class="or">oppure</small>')}${DM.costOf(G, k, s) !== DM.COST[k] ? chip('☄️ metà prezzo', 'gold') : ''}</div>${later ? `<div class="soon">⏳ Non ancora inventato: ${later.far ? 'arriva solo nel ' + later.year : 'arriva al giro ' + later.r + ' (' + later.date + ')'}</div>` : ''}</div>` +
          `<button type="button" class="playonly${ok ? ' go' : ''}" data-act="buyk" data-arg="${k}">Compra</button></div>`;
      }).join('')).join('');
    shopFind();
  }

  // cosa c'è dentro un edificio, a gettoni
  function invChips(I) {
    const out = [];
    if (I.mon) out.push(chip('💰 ' + DM.fmtN(I.mon) + ' soldi', 'gold'));
    DM.MATERIALS.forEach(m => { if (I.mat[m] > .0005) out.push(chip(DM.fmtQty(m, I.mat[m]) + ' ' + m)); });
    if (I.mat.bomba > 0) out.push(chip(bombIco(false) + ' ' + I.mat.bomba + ' × ' + DM.nameOf('bomba')));
    if (I.mat.superbomba > 0) out.push(chip(bombIco(true) + ' ' + I.mat.superbomba + ' × ' + DM.nameOf('superbomba')));
    Object.keys(DM.POTIONS).forEach(k => { if (I.mat[k] > 0) out.push(chip('🧪 ' + I.mat[k] + ' × ' + DM.POTIONS[k])); });
    Object.keys(DM.BERRIES).forEach(k => { if (I.mat['bacca_' + k] > 0) out.push(chip('🫐 ' + I.mat['bacca_' + k] + ' × bacca ' + DM.BIOME_NAME[DM.BERRIES[k]].toLowerCase())); });
    return out;
  }
  // 🧪 👑 Regni: abitanti e scorta nel fumetto (la scorta solo per le proprie città)
  function foodBubble(s) {
    const I = G.regni && DM.foodInfo ? DM.foodInfo(G, s) : null;
    if (!I) return '';
    const own = s.o === (DM.viewer ? DM.viewer(G) : G.p);
    return `<div class="bi">👥 ${DM.fmtN(I.pop)} abitanti` + (own && I.lim ? ` su ${DM.fmtN(I.lim)}` + (I.full ? ' <b class="warn">(piena: servono Quartieri)</b>' : '') : '') + (own ? ` · <b style="color:${I.col}">🌾 cibo per ${I.giri > 24 ? 'più di 24' : I.giri} ${I.giri === 1 ? 'giro' : 'giri'}</b>` + (I.fame ? ' · <b class="warn">ha fame!</b>' : '') + scortaText(I) + `<br><small>mangia ${DM.fmtT(I.need)} a giro · i campi ne danno ${DM.fmtT(I.prod)}</small>` + varText(I) : '') +
      (I.edifici && I.edifici.length ? '<br><small>' + I.edifici.map(k => { const c = DM.cityCount(G, s, k); return DM.FIELD[k].ico + ' ' + (c > 1 ? c + ' ' + (DM.FIELD[k].pl || DM.FIELD[k].name) : DM.FIELD[k].name); }).join(' · ') + '</small>' : '') + '</div>';
  }
  // 🧪 👑 Regni: 😀 la contentezza delle 5 classi (solo per le città tue e degli alleati)
  function ctBars(L, full) {
    return L.map(c => `<span class="ctc" title="${c.name}: ${c.v}"><i>${c.ico}</i><b><s style="width:${c.v}%;background:${c.col}"></s></b>${c.face}` +
      (full ? ` <small>${c.name} ${c.v}${c.t !== undefined && c.t !== c.v ? (c.t > c.v ? ' ↗' : ' ↘') : ''}</small>` : '') + '</span>').join('');
  }
  // 🔥 disordini, rivolta o tregua (js/rivolta.js)
  const rivLine = (s, tag) => { const t = DM.rivText ? DM.rivText(G, s) : ''; return t ? `<${tag}><small>${t}</small></div>` : ''; };
  function ctBubble(s) {
    const L = DM.ctInfo ? DM.ctInfo(G, s) : null, me = DM.viewer ? DM.viewer(G) : G.p;
    if (!L || !(s.o === me || (DM.allied && DM.allied(G, s.o, me)))) return '';
    const fx = L.filter(c => c.fx && c.v < 30).map(c => c.face + ' ' + c.name + ': ' + c.fx);   // nel fumetto solo i guai; i premi nel pannello
    const A = DM.ctAnger && DM.ctAnger(G, s);
    return `<div class="bi ctb">${ctBars(L)}${A ? `<span class="ctc" title="Rabbia: ${A.v}"><i>🔥</i><b><s style="width:${A.v}%;background:${A.col}"></s></b><small>${A.v}</small></span>` : ''}</div>` + rivLine(s, 'div class="bi rivl"') + (fx.length && !s.riv ? `<div class="bi"><small>${fx.join(' · ')}</small></div>` : '');
  }
  // 🗳️ come voterebbe il Parlamento (js/governo.js)
  const voteLine = V => V ? `<span class="vote">🗳️ ${V.L.map(c => `<span title="${c.name}">${c.ico}${c.w > 1 ? '×' + c.w : ''}${c.yes ? '✅' : '❌'}</span>`).join(' ')} <b class="${V.ok ? 'ok' : 'warn'}">${V.ok ? 'passa' : 'non passa'} ${V.y} a ${V.n}</b></span>` : '';
  const decText = () => `Il Parlamento dice di no. Col decreto d’urgenza lo fai lo stesso, ma tutte le classi −${Math.abs(DM.GV.dec)} per ${DM.GV.decGiri} giri.`;
  // 🧪 👑 Regni: 📜 le leggi (al massimo 3; entrano in vigore il giro dopo)
  function lawsUI() {
    if (!DM.LAWS || !DM.lawsOf) return '';
    const me = viewer(), on = DM.LAWS.filter(L => DM.lawOn(G, me, L.k) || DM.lawPending(G, me, L.k));
    const mine = me === G.p && !botNow() && !waitNet(), CN = { c: 'Contadini', l: 'Lavoratori', m: 'Mercanti', g: 'Guerrieri', n: 'Nobili', p: 'Sacerdoti' };
    const who = (s, sg) => s ? s.split('').map(k => CN[k]).join(', ') + ' ' + sg : '';
    const cu = G.players[me] && G.players[me].cu, ct = cu && DM.CULTURES.find(c => c.k === cu.t);
    let h = (ct ? `<div class="laws"><small>🎭 Il tuo popolo: <b>${esc(cu.n)}</b> · ${ct.ico} ${ct.name} (✅ ${ct.give} · ❌ ${ct.cost})</small></div>` + (DM.lgOf && DM.lgOf(G, me) ? `<div class="laws"><button type="button" class="lawb" data-lgopen="${me}">🗣️ La nostra lingua</button></div>` : '') : '') + `<div class="laws"><button type="button" class="lawb${ui.lawsOpen ? ' on' : ''}" data-act="laws">📜 Leggi ${on.length}/${DM.CT.law.max}${on.length ? ': ' + on.map(L => L.ico).join(' ') : ''}</button>`;
    if (ui.lawsOpen) h += DM.LAWS.map(L => {
      const act = DM.lawOn(G, me, L.k), pend = DM.lawPending(G, me, L.k), w = DM.lawWait(G, me, L.k);
      const st = act ? '<b class="ok">in vigore</b>' : pend ? '<b>dal giro ' + DM.lawsOf(G, me).on[L.k] + '</b>' : w ? 'si rimette dal giro ' + (G.round + w) : '';
      const block = !act && !pend && (w || on.length >= DM.CT.law.max || (L.not && on.some(z => z.k === L.not)));
      const wk = !act && !pend && DM.govWeak && DM.govWeak(G, me), V = mine && !act && !pend && !block && !wk && DM.govVote ? DM.govVote(G, me, L.k) : null;
      const bt = !mine ? '' : V && !V.ok ? (ui.lawAsk === L.k ? `<span class="gvb"><button type="button" data-act="lawdec" data-arg="${L.k}">Sì, decreto</button><button type="button" data-act="lawask" data-arg="">No</button></span>` : `<button type="button" data-act="lawask" data-arg="${L.k}">⚡ Decreto</button>`) : `<button type="button" data-act="lawt" data-arg="${L.k}"${block || wk ? ' disabled' : ''}>${act || pend ? 'Togli' : 'Approva'}</button>`;
      return `<div class="law${act ? ' act' : pend ? ' pend' : ''}"><div><b>${L.ico} ${L.name}</b> ${st}<br><small>✅ ${L.give}${L.cost ? ' · ❌ ' + L.cost : ''}<br>${[who(L.up, '+10'), who(L.down, L.hard ? String(L.hard).replace('-', '−') : '−10'), L.note, L.not ? 'non insieme a ' + DM.LAWS.find(z => z.k === L.not).name : ''].filter(Boolean).join(' · ')}${V ? '<br>' + voteLine(V) + (ui.lawAsk === L.k && !V.ok ? '<br>' + decText() : '') : ''}</small></div>${bt}</div>`;
    }).join('');
    return h + '</div>';
  }
  // 🧪 👑 Regni: 🏛️ il governo (dal giro 24, poi ogni 24; chiede conferma)
  function govUI() {
    if (!DM.GOVS) return '';
    const me = viewer(), V = DM.govOf(G, me), w = DM.govWait(G, me), dis = DM.govRiot(G, me), mine = me === G.p && !botNow() && !waitNet();
    const CN = { c: 'Contadini', l: 'Lavoratori', m: 'Mercanti', g: 'Guerrieri', n: 'Nobili' }, who = (s, sg) => s ? s.split('').map(k => CN[k]).join(', ') + ' ' + sg : '';
    const n = x => x + (x === 1 ? ' giro' : ' giri');
    let h = `<div class="laws gov"><button type="button" class="lawb${ui.govOpen ? ' on' : ''}" data-act="gov">🏛️ Governo: ${V.ico} ${V.name}</button>` + (dis ? ` <small class="warn">disordini ancora per ${n(dis)}: rabbia +${DM.GV.anger}</small>` : '');
    const el = DM.govElect(G, me), wk = DM.govWeak(G, me), nd = DM.govDecrees(G, me), av = Math.round(DM.govMean(G, me));
    if (el) h += `<p class="why">🗳️ Elezioni al giro ${el}: media del regno <b class="${DM.govMean(G, me) >= DM.GV.calm ? 'ok' : 'warn'}">${av}</b>, per vincere serve ${DM.GV.calm}.${wk ? ` <b class="warn">Governo debole ancora per ${n(wk)}: niente leggi nuove.</b>` : ''}</p>`;
    if (nd) h += `<p class="why">⚡ ${nd === 1 ? 'Un decreto pesa' : nd + ' decreti pesano'} ancora: tutte le classi −${nd * Math.abs(DM.GV.dec)}.</p>`;
    if (ui.govOpen) h += `<p class="why">${w ? 'Si può cambiare dal giro ' + (G.round + w) + '.' : 'Puoi cambiare governo: per ' + n(DM.GV.dis) + ' la rabbia sale di ' + DM.GV.anger + ' in tutte le città, e poi non si cambia per ' + n(DM.GV.wait) + '.'}</p>` + DM.GOVS.map(z => {
      const act = z === V, ask = ui.govAsk === z.k && !w && !act;
      const bt = act || !mine ? '' : ask ? `<span class="gvb"><button type="button" data-act="govyes" data-arg="${z.k}">Sì, cambia</button><button type="button" data-act="govask" data-arg="">No</button></span>` : `<button type="button" data-act="govask" data-arg="${z.k}"${w ? ' disabled' : ''}>Scegli</button>`;
      return `<div class="law${act ? ' act' : ''}"><div><b>${z.ico} ${z.name}</b> ${act ? '<b class="ok">adesso</b>' : ''}<br><small>✅ ${z.give} · ❌ ${z.cost}<br>${[who(z.up, '+' + DM.GV.up), who(z.down, '−' + Math.abs(DM.GV.down))].filter(Boolean).join(' · ')}</small></div>${bt}</div>`;
    }).join('');
    return h + '</div>';
  }
  // 🧪 👑 Regni: 👑 la famiglia reale (o chi comanda), con l'erede da scegliere (js/dinastie.js)
  // 🌳 l'albero genealogico: una riga per generazione, dal primo sovrano ai principi di oggi (DM.dyTree, js/dinastie.js)
  function treeSVG(T) {
    const W = 340, H = 62, V = 26, w = 158, X = n => n > 1 ? [W * .25, W * .75] : [W / 2], cut = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
    let y = 4, s = '', from = null;
    T.rows.forEach(R => {
      const xs = X(R.length), my = y - V / 2;
      if (from !== null) {
        const a = Math.min(from, ...xs), b = Math.max(from, ...xs);
        s += `<path class="tl" d="M${from} ${y - V}V${my}M${a} ${my}H${b}${xs.map(x => `M${x} ${my}V${y}`).join('')}"/>`;
      }
      R.forEach((z, i) => {
        const x = xs[i];
        s += `<g class="tc${z.now ? ' now' : z.king ? ' king' : ''}"><rect x="${x - w / 2}" y="${y}" width="${w}" height="${H}" rx="12"/>` +
          `<text class="tn" x="${x}" y="${y + 20}">${z.king ? '👑 ' : ''}${esc(cut(z.name, 17))}</text>` +
          `<text x="${x}" y="${y + 37}">${esc(cut(z.l1, 27))}</text><text x="${x}" y="${y + 52}">${esc(cut(z.l2, 27))}</text></g>`;
      });
      const k = R.findIndex(z => z.king); from = k < 0 ? null : xs[k];
      y += H + V;
    });
    const all = T.rows.map(R => R.map(z => z.name + ', ' + z.l1 + ', ' + z.l2).join('; ')).join('. ');
    return `<svg class="dytree" viewBox="0 0 ${W} ${y - V + 4}" role="img" aria-label="${esc('Albero genealogico della dinastia ' + DM.dyDei(T.d) + ': ' + all)}">${s}</svg>`;
  }
  function dynTree(S) {
    const T = DM.dyTree(G, S), now = S.t === 'mon' ? T[T.length - 1] : null, old = now ? T.slice(0, -1) : T;
    return (now && now.rows.length ? treeSVG(now) : '') + old.reverse().map(z => `<details><summary>Dinastia ${esc(DM.dyDei(z.d))} (caduta)</summary>${treeSVG(z)}</details>`).join('');
  }
  function dynUI() {
    const me = viewer(), S = DM.dyOf ? DM.dyOf(G, me) : null;
    if (!S) return '';
    const mon = S.t === 'mon', r = G.round, mine = me === G.p && !botNow() && !waitNet(), n = x => x + (x === 1 ? ' giro' : ' giri'), K = S.K;
    let h = `<div class="laws dyn"><button type="button" class="lawb${ui.dynOpen ? ' on' : ''}" data-act="dyn">${mon ? '👑 Famiglia reale' : '🎖️ Chi comanda'}: ${K ? esc(DM.rulerTitle(G, me, K)) : 'nessuno'}</button>`;
    if (S.cr) h += ` <small class="warn">crisi di successione fino al giro ${S.cr}: rabbia +${DM.DY.crisis}</small>`;
    if (!ui.dynOpen) return h + '</div>';
    if (mon) h += `<p class="why">Dinastia ${esc(DM.dyDei(S.d))}</p>`;
    if (mon || (S.past || []).length) h += `<button type="button" class="lawb${ui.treeOpen ? ' on' : ''}" data-act="dytree" aria-expanded="${!!ui.treeOpen}">🌳 Albero genealogico</button>` + (ui.treeOpen ? dynTree(S) : '');
    if (K) { const T = DM.traitOf(K.t); h += `<div class="law${S.reg ? ' pend' : ' act'}"><div><b>${T.ico} ${esc(DM.rulerName(K))}, ${DM.traitName(K)}</b><br><small>${T.text}<br>${mon ? (K.f ? 'Regina' : 'Re') + ' da ' : 'Comanda da '}${n(Math.max(0, r - K.r0))}${S.reg ? ` · <b class="warn">reggenza fino al giro ${S.reg}: la caratteristica non vale, Nobili −${Math.abs(DM.DY.reg)}</b>` : ''}</small></div></div>`; }
    if (mon && K) h += (S.kids || []).map((z, i) => {
      const T = DM.traitOf(z.t), a = z.b + DM.DY.adult - r, heir = (S.h || 0) === i;
      return `<div class="law"><div><b>${T.ico} ${esc(z.n)}, ${DM.traitName(z)}</b> ${heir ? '<b class="ok">erede</b>' : ''}<br><small>${T.text}<br>${z.f ? 'Principessa' : 'Principe'} · ${a > 0 ? (z.f ? 'bambina, adulta' : 'bambino, adulto') + ' tra ' + n(a) : z.f ? 'adulta' : 'adulto'}${!heir && i ? ' · se è l’erede: Nobili −' + Math.abs(DM.DY.pick) + ' per ' + n(DM.DY.pickGiri) : ''}</small></div>${!heir && mine ? `<button type="button" data-act="heir" data-arg="${i}">Erede</button>` : ''}</div>`;
    }).join('') || '';
    if (mon && K && !S.reg && !(S.kids || []).length) h += `<p class="why">Ancora nessun figlio. Senza un erede, alla morte ${K.f ? 'della regina' : 'del re'} c’è la crisi: rabbia +${DM.DY.crisis} per ${n(DM.DY.crisisGiri)}.</p>`;
    return h + '</div>';
  }
  function ctPanel(s) {
    const L = DM.ctInfo ? DM.ctInfo(G, s) : null, me = DM.viewer ? DM.viewer(G) : G.p;
    if (!L || !(s.o === me || (DM.allied && DM.allied(G, s.o, me)))) return '';
    const A = DM.ctAnger && DM.ctAnger(G, s);
    return '<div class="ctp"><b>😀 Contentezza</b>' + L.map(c => `<div class="ctr">${ctBars([c], true)}<small class="why">${c.why.length ? c.why.join(' · ') : 'niente di speciale'}${c.fx ? ' → ' + c.fx : ''}</small></div>`).join('') +
      (A ? `<div class="ctr"><span class="ctc"><i>🔥</i><b><s style="width:${A.v}%;background:${A.col}"></s></b> <small>Rabbia ${A.v}${A.red ? ' · <b class="warn">alta</b>' : ''}</small></span><small class="why">${A.why.join(' · ')}</small></div>` : '') + rivLine(s, 'div class="rivl"') +
      (DM.cityHas(G, s, 'patibolo') ? `<small class="why">⚖️ ${DM.justiceOn(G, s) ? 'Giustizia fatta: si rifà dal giro ' + (s.gj + DM.CT.justice.giri) : 'Giustizia pronta (bottone nel fumetto della città)'}</small>` : '') + '</div>';
  }
  // la vita a colpo d'occhio, sotto il nome: verde, arancione sotto il 60%, rossa sotto il 30%
  // ❤️ la vita di ogni truppa di un esercito, le più rovinate per prime; quelle uguali stanno in una riga sola.
  // L = [{ u, was: la vita prima dello sparo }]; dopo uno sparo si legge anche quanto ha perso ognuna
  const mxOf = u => u.mx || T[u.t].hp;
  function lifeRows(L, max) {
    const R = [], by = {};
    L.forEach(z => {
      const hp = Math.max(0, Math.round(z.u.hp)), d = z.was === undefined ? 0 : Math.round(z.was) - hp, k = [z.u.t, z.u.o, hp, mxOf(z.u), d].join();
      if (by[k]) by[k].n++; else R.push(by[k] = { u: z.u, hp, mx: mxOf(z.u), d, n: 1 });
    });
    R.sort((a, b) => a.hp / a.mx - b.hp / b.mx || b.d - a.d);
    const more = R.slice(max).reduce((t, z) => t + z.n, 0);
    return '<div class="alife">' + R.slice(0, max).map(z => `<div class="${z.hp ? '' : 'dead'}"><span>${z.n > 1 ? z.n + '× ' : ''}${DM.trName(z.u.t, z.u.o)}</span>${lifeBar(z.hp, z.mx)}<b>${z.hp ? DM.fmtN(z.hp) + '/' + DM.fmtN(z.mx) : T[z.u.t].kind === 'sea' ? '💥 affondata' : '💥 distrutta'}</b><em>${z.d > 0 ? '−' + DM.fmtN(z.d) : ''}</em></div>`).join('') +
      (more ? `<small>e ${more === 1 ? 'un’altra' : 'altre ' + more} con più vita</small>` : '') + '</div>';
  }
  const lifeSum = A => [A.reduce((t, v) => t + Math.max(0, v.hp), 0), A.reduce((t, v) => t + mxOf(v), 0)];
  // lo sparo, ricordando la vita di prima: la lista sta sotto il messaggio finché non cambia
  function shootSeen(u, t) {
    const was = t && t.type === 'units' ? t.units.map(v => ({ u: v, was: v.hp })) : null, msg = DM.shootAt(G, u, t);
    ui.hit = was && was.some(z => z.u.hp !== z.was) ? { msg, L: was.map(z => ({ u: { t: z.u.t, o: z.u.o, hp: z.u.hp, mx: mxOf(z.u) }, was: z.was })) } : null;
    return msg;
  }
  const hitUI = () => ui.hit && ui.msg && ui.msg === ui.hit.msg ? lifeRows(ui.hit.L, 12) : '';
  function lifeBar(hp, max) {
    const p = Math.max(0, Math.min(1, hp / (max || 1)));
    return `<span class="life${p < .3 ? ' low' : p < .6 ? ' mid' : ''}" aria-hidden="true"><i style="width:${Math.max(p > 0 ? 3 : 0, Math.round(p * 100))}%"></i></span>`;
  }
  // Fumetto sopra l'edificio scelto: cosa c'è dentro
  function bubbleHTML(s) {
    const out = invChips(DM.purse(G, s)), main = DM.purseSite(G, s), inside = G.units.filter(u => u.o === s.o && !u.carried && Math.hypot(u.x - s.x, u.y - s.y) <= .3);
    const inner = G.sites.filter(z => z.par === s.id);
    return `<div class="bt"><b style="color:${pcol(s.o)}">${DM.siteNick(G, s) ? esc(DM.siteNick(G, s)) + ' <small class="sk">' + DM.nameOf(s.k) + '</small>' : DM.nameOf(s.k)}</b><small>❤ ${DM.fmtN(s.hp)}/${DM.fmtN(DM.maxHp(s))}</small></div>` + lifeBar(s.hp, DM.maxHp(s)) +
      `<div class="bc">${out.join('') || chip('vuoto', 'empty')}</div>` +
      (main !== s ? `<div class="bi">💰 Cassa ${main.name ? "di " + esc(main.name) : "della " + DM.nameOf(main.k)}</div>` : '') +
      (inside.length ? `<div class="bi">🪖 ${DM.composition([...new Set(inside.flatMap(u => DM.armyOf(G, u)))])}</div>` : '') +
      (inner.length ? `<div class="bi">🏠 Dentro: ${inner.map(z => DM.nameOf(z.k)).join(', ')}</div>` : '') + foodBubble(s) + ctBubble(s) + cuBubble(s) + relBubble(s) + coloLines(s) + bubbleActs(s);
  }
  // le azioni dell'edificio, a icone, dentro il fumetto (il resto in "Altro", nel riquadro in basso)
  function bubbleActs(s) {
    if (s.o !== G.p || botNow() || waitNet()) return '';
    const I = DM.purse(G, s), r = DM.cur(G).res, cl = DM.isClassic(), zm = DM.isZombie && DM.isZombie(), md = DM.isMedioevo && DM.isMedioevo(), an = DM.isAntica && DM.isAntica(), pv = DM.isPolvere && DM.isPolvere();
    const shopHere = DM.isCityLike(s) || s.k === 'porto' || s.k === 'aer' || s.k === 'min' || s.k === 'grotta';   // nella Tana del Drago si compra il Drago
    const a = (act, ico, label, arg, cls) => `<button type="button" class="${cls || ''}" data-act="${act}"${arg !== undefined ? ` data-arg="${arg}"` : ''}><b>${ico}</b>${label}</button>`;
    const b = [];
    if (Object.keys(r).some(k => r[k] > 0)) b.push(a('resopen', '📦', 'Schiera', undefined, (DM.SPAWNS[s.k] || '').split('').some(t => r[t] > 0) ? 'go' : ''));
    if (shopHere) b.push(a('shopopen', '🛒', 'Negozio'));
    if (shopHere && !cl && !zm) b.push(a('bank', '💰', 'Banco'));
    if (!cl) b.push(a('roadmode', '🛣️', 'Strada'));
    if (I.mat.bomba > 0 && DM.BOMB.bomba.from.includes(s.k)) b.push(a('bombmode', bombIco(false), pv ? 'Razzi' : md ? 'Fuoco' : an ? 'Frecce' : 'Bomba', 'bomba'));
    if (I.mat.superbomba > 0 && DM.BOMB.superbomba.from.includes(s.k)) b.push(a('bombmode', bombIco(true), pv ? 'Polveriera' : md ? 'Meteore' : an ? 'Fulmine' : 'Super', 'superbomba'));
    if (DM.justiceReady && DM.justiceReady(G, s)) b.push(a('justice', '⚖️', 'Giustizia'));   // 🧪 👑 il Patibolo
    if (s.k === 'dep' && G.regni) b.push(a('more', '🤝', ui.more ? 'Chiudi' : 'Scambi', undefined, ui.more ? 'on' : 'go'));   // 🧪 👑 il Deposito
    else b.push(a('more', ui.more ? '✕' : '⋯', ui.more ? 'Chiudi' : 'Altro', undefined, ui.more ? 'on' : ''));
    return `<div class="ba">${b.join('')}</div>`;
  }
  // di chi è il fumetto: l'edificio scelto, la truppa scelta, oppure la truppa avversaria toccata (solo da guardare)
  function bubbleOf() {
    if (!G || G.phase !== 'play' || (botNow() && !(allBots() && ui.paused)) || ui.mode || ui.pz) return null;   // mentre si sceglie un bersaglio, il fumetto si toglie di mezzo
    if (ui.selB && G.sites.includes(ui.selB)) return ui.bubbleOff === 's' + ui.selB.id ? null : ui.selB;   // scelta un'azione, il fumetto si fa da parte
    if (ui.sel && G.units.includes(ui.sel) && !ui.sel.carried) return ui.bubbleOff === 'u' + ui.sel.id ? null : ui.sel;
    if (ui.peek && G.units.includes(ui.peek) && !ui.peek.carried && !ui.selB && !ui.sel) return ui.peek;
    return null;
  }
  const bubbleKey = o => (G.units.includes(o) ? 'u' : 's') + o.id;
  // dove sta il fumetto: sopra l'edificio (o la città che lo contiene) o sopra la truppa
  function anchorOf(o) {
    if (G.units.includes(o)) return { x: o.x, y: o.y, r: Math.max(.3, 13 / ui.Z) };
    const at = o.par ? DM.siteById(G, o.par) || o : o;
    return { x: at.x, y: at.y, r: DM.siteSize(at, ui.Z) };
  }
  function bubble() {
    const b = $('bubble'), s = bubbleOf();
    if (!s) { b.hidden = true; b.dataset.k = ''; b.dataset.sid = ''; return; }
    const html = G.units.includes(s) ? unitBubbleHTML(s) : bubbleHTML(s);
    if (b.dataset.k !== html) { b.innerHTML = html; b.dataset.k = html; }
    b.hidden = false;
    if (b.dataset.sid !== bubbleKey(s)) { b.dataset.sid = bubbleKey(s); roomForBubble(s); }
    placeBubble();
  }
  // il fumetto di una truppa: com'è e cosa può fare (Muovi, Spara, Esercito, Lascia)
  function unitBubbleHTML(u) {
    const t = T[u.t], A = DM.armyOf(G, u), st = DM.stat(G, u), b = DM.bAt(G, u.x, u.y);
    const mine = u.o === G.p && !botNow() && !waitNet();
    const spd = Math.min(...A.map(q => DM.speedAt(G, q, q.x, q.y)));
    const tot = DM.movesOf(A), left = u.m ? DM.movesLeft(G, u) : tot, cm = n => String(Math.round(n * 100) / 100).replace('.', ',');
    const c = [];
    if (u.g) c.push(chip(DM.armyPts(A) + '/100 punti'));
    if (u.g) DM.composition(A).split(', ').forEach(x => c.push(chip(x)));
    else { c.push(chip('⚔️ danno ' + DM.fmtN(st[0]))); c.push(chip('🎯 gittata ' + (t.minRange ? 'da ' + cm(t.minRange) + ' a ' : '') + cm(st[1]) + ' cm')); }
    c.push(chip('🦶 ' + cm(spd) + ' cm qui (' + DM.BIOME_NAME[b] + ')'));
    if (u.zz) c.push(chip('💤 dorme nella Tana'));   // Medioevo: il Drago addormentato
    else if (u.o === G.p && !(G.bat && G.bat.dep)) c.push(left > 0 ? chip(left + '/' + tot + (tot > 1 ? ' mosse' : ' mossa'), 'gold') : chip('già mossa'));
    if (t.riders) { const on = DM.aboard(G, u).length; c.push(chip('🧙 in groppa ' + on + ' su ' + DM.TROOP_CAP[u.t], on ? '' : 'empty')); }   // Medioevo: i Maghi sul Drago
    if (A.some(v => v.s)) c.push(chip(A.every(v => v.s || !(T[v.t].dmg > 0)) ? 'ha sparato' : 'qualcuno ha sparato'));
    if (u.bf && u.bf.until > G.round) c.push(chip('🫐 bacca ' + DM.BIOME_NAME[u.bf.k] + ' fino al giro ' + (u.bf.until - 1)));
    if (u.bn > 0) c.push(chip('🔥 brucia ancora ' + u.bn + ' turni'));
    if (u.oc) c.push(chip('in territorio nemico da ' + u.oc + ' giri'));
    if (u.cg && DM.cargoPts(u.cg) > 0) c.push(chip('📦 ' + DM.fmtInv(u.cg)));
    A.filter(v => v.nk).forEach(v => c.unshift(chip('🏷️ «' + esc(v.nk) + '»', 'gold')));
    A.filter(v => v.hn).forEach(v => c.unshift(chip('⭐ ' + esc(v.hn), 'gold')));   // 📜 gli eroi (🧪 la Storia)
    if (!u.g && DM.cuUnitText && DM.cuUnitText(u)) c.push(chip('🎭 ' + DM.cuUnitText(u)));   // 🧪 👑 Regni: nata in una città con quella cultura
    if (!u.g && DM.gradeChip && DM.gradeChip(G, u)) c.push(chip(DM.gradeChip(G, u), u.gr ? 'grade gold' : 'grade'));   // 🧪 👑 Regni: i gradi
    if (G.bat && G.bat.siege && DM.siegeChip && DM.siegeChip(G, u)) c.push(chip(DM.siegeChip(G, u)));   // 🧪 Assedio: sulla torre, sulla scala
    if (G.bat && G.bat.hist && DM.histChip && DM.histChip(G, u)) c.push(chip(DM.histChip(G, u)));   // 🧪 Battaglie storiche (Gerusalemme: la torre che brucia)
    if (u.o !== G.p) c.push(chip(G.names[u.o]));
    const LS = lifeSum(A), head = `<div class="bt"><b style="color:${pcol(u.o)}">${u.g ? 'Esercito ' + u.an : DM.trName(u.t, u.o)}</b><small>❤ ${DM.fmtN(LS[0])}/${DM.fmtN(LS[1])}</small></div>` + lifeBar(LS[0], LS[1]) + (u.g ? lifeRows(A.map(v => ({ u: v })), 8) : '');
    let h = head + `<div class="bc bs">${c.join('')}</div>`;
    if (!mine) return h + (u.o === G.p ? '' : `<div class="bw">${DM.allied && DM.allied(G, viewer(), u.o) ? '🤝 Truppa di un tuo alleato.' : 'Truppa avversaria · tocca una tua truppa e poi 🎯 Spara per colpirla.'}</div>`);
    const a = (act, ico, label, cls, arg) => `<button type="button" class="${cls || ''}" data-act="${act}"${arg !== undefined ? ` data-arg="${arg}"` : ''}><b>${ico}</b>${label}</button>`;
    if (G.bat && G.bat.dep) return h + `<div class="ba">${a('battake', '↩️', 'Togli')}${a('deselect', '✕', 'Lascia')}</div><div class="bw">Schieramento: «Togli» la rimette nella riserva. Le mosse e gli spari cominciano quando tutti sono pronti.</div>`;
    const why = DM.shootError(G, u), bt = [], heals = DM.canHeal && DM.canHeal(G, u), hwhy = heals ? DM.healError(G, u) : '';
    bt.push(a('movehint', '🦶', 'Muovi', left > 0 && !u.zz ? 'go' : 'dim'));
    const noGun = (heals || t.seats || t.petard) && !u.g && !(t.dmg > 0);   // (🧪 Assedio: nemmeno la torre d'assedio)   // il Mago (Medioevo) e il Frate non combattono: niente Spara
    if (!noGun) bt.push(heals && !u.g && T[u.t].magic ? a('shootu', '🔥', 'Fuoco', why ? 'dim' : '') : a('shootu', '🎯', 'Spara', why ? 'dim' : ''));
    if (heals) bt.push(a('healu', '✨', 'Cura', hwhy ? 'dim' : 'go'));   // il Mago (Medioevo): cura invece di sparare
    const boards = DM.canRaid && DM.canRaid(G, u), bwhy = boards ? DM.raidError(G, u) : '';
    if (boards) bt.push(a('boardu', '⚓', 'Abborda', bwhy ? 'dim' : 'go'));   // la Fregata (Polvere da sparo): prende una nave nemica ferita
    if (u.g) { bt.push(a('armyadd', '➕', 'Aggiungi')); bt.push(a('more', '🚪', 'Fai uscire', ui.more ? 'on' : '')); }
    else if (!G.bat) bt.push(a('armyu', '🛡️', 'Esercito'));   // 🧪 Battaglia: niente eserciti
    else bt.push(a('groupu', '👥', 'Gruppo'));   // 🧪 Battaglia: muovere e sparare con più truppe insieme
    const sAct = G.bat && G.bat.siege && DM.siegeActs ? DM.siegeActs(G, u) : [];   // 🧪 Assedio: sali sulla torre, la scala
    sAct.forEach(([k, ico, label, no]) => bt.push(a('siegeact', ico, label, no ? 'dim' : 'go', k)));
    if (!u.g && DM.canNameUnit && DM.canNameUnit(G, u)) bt.push(a('nameunit', '✏️', 'Nome', '', u.id));   // eroi, Veterani ed Élite che non sono persone
    bt.push(a('deselect', '✕', 'Lascia'));
    const low = s => s.charAt(0).toLowerCase() + s.slice(1);
    return h + `<div class="ba">${bt.join('')}</div>` + (why && !ui.more && !noGun ? `<div class="bw">${u.zz ? '💤 ' + why : 'Spara: ' + low(why)}</div>` : '') + (heals && hwhy && !ui.more && !A.some(v => v.s) ? `<div class="bw">Cura: ${low(hwhy)}</div>` : '') +
      (boards && bwhy && !ui.more && !A.some(v => v.s) && !why ? `<div class="bw">Arrembaggio: ${low(bwhy)}</div>` : '') +
      sAct.filter(z => z[3] && !ui.more).map(z => `<div class="bw">${z[2]}: ${low(z[3])}</div>`).join('');
  }
  // edificio appena scelto: se sopra non c'è posto per il fumetto, la mappa scende un po'
  function roomForBubble(s) {
    const at = anchorOf(s), b = $('bubble'), v = $('vp');
    const c = $('c').getBoundingClientRect(), hud = $('hud').getBoundingClientRect(), dock = document.querySelector('.dock').getBoundingClientRect();
    const py = c.top + at.y * ui.Z, need = hud.bottom + 10 + b.offsetHeight + at.r * ui.Z + 8;
    if (py < need) v.scrollTop -= need - py;
    else if (py > dock.top - 20) v.scrollTop += py - (dock.top - 20);
  }
  // il fumetto sta sopra l'edificio (sotto, se sopra non c'è posto) e segue la mappa
  function placeBubble() {
    const b = $('bubble'), s = G && bubbleOf();
    if (b.hidden || !s) return;
    const at = anchorOf(s);
    const c = $('c').getBoundingClientRect(), v = $('vp').getBoundingClientRect(), hud = $('hud').getBoundingClientRect(), dock = document.querySelector('.dock').getBoundingClientRect();
    const px = c.left + at.x * ui.Z, py = c.top + at.y * ui.Z, gap = at.r * ui.Z + 8;
    const w = b.offsetWidth, h = b.offsetHeight;
    if (px < v.left || px > v.right || py < hud.bottom - 10 || py > dock.top + 10) { b.style.visibility = 'hidden'; return; }
    b.style.visibility = '';
    // sopra se c'è posto; altrimenti sotto, se lì non lo copre il riquadro in basso; altrimenti in alto, dove si vede
    const fitsAbove = py - gap - h >= hud.bottom + 4, fitsBelow = py + gap + h <= dock.top - 4;
    const below = !fitsAbove && fitsBelow;
    const top = fitsAbove ? py - gap - h : below ? py + gap : hud.bottom + 4;
    const left = Math.max(8, Math.min(innerWidth - w - 8, px - w / 2));
    b.style.left = left + 'px';
    b.style.top = top + 'px';
    b.classList.toggle('below', below);
    b.classList.toggle('notip', !fitsAbove && !below);
    b.style.setProperty('--tip', Math.max(14, Math.min(w - 14, px - left)) + 'px');
  }

  // Riserva: un pannello a tessere (truppe col colore del giocatore, edifici, ponti e mura). Si tocca una tessera, poi la mappa.
  const RES_ICON = { acc: '⛺', citta: '🏘️', porto: '⚓', aer: '🛫', col: '🌾', min: '⛏️', mina: '💥', muro: '🧱', cap: '🏰', grotta: '🐉', dep: '🏪', staz: '🦪', mins: '🌋' };
  const resIcon = k => k.startsWith('ponte') ? (DM.isOld && DM.isOld() ? '🪵' : '🌉') : RES_ICON[k] || '🏗️';
  function resWhy(k) {   // perché per ora non si può mettere (la tessera è più chiara, ma si può scegliere lo stesso)
    const own = kk => G.sites.some(z => z.o === G.p && z.k === kk);
    if (G.bat) return '';   // 🧪 Battaglia: tutto si mette nella zona di partenza
    if (T[k] && T[k].kind === 'sea' && k !== 'U' && !own('porto')) return 'serve un Porto';
    if (k === 'A' && !own('aer')) return 'serve un Aeroporto';
    return '';
  }
  function resTile(k, n) {
    const why = resWhy(k), name = T[k] ? DM.nameOf(k) : k === 'muro' ? 'Muro' : k.startsWith('ponte') ? 'Ponte' + (k.slice(5) > 1 ? ' liv. ' + k.slice(5) : '') : DM.nameOf(k);
    return `<button type="button" class="rt${why ? ' off' : ''}${ui.spawn === k ? ' on' : ''}" data-res="${k}"><i>×${n}</i>${T[k] ? `<canvas width="92" height="92" data-t="${k}"></canvas>` : `<span class="e">${resIcon(k)}</span>`}<span>${name}</span>${why ? '<small>' + why + '</small>' : ''}</button>`;
  }
  function reserveMenu() {
    const r = G.phase === 'play' && !waitNet() ? DM.cur(G).res : {};   // online: la riserva degli altri non si vede
    const keys = Object.keys(r).filter(k => r[k] > 0);
    const n = botNow() ? 0 : keys.reduce((t, k) => t + r[k], 0);
    $('spN').textContent = n ? (n > 99 ? '99+' : String(n)) : '';
    $('spT').classList.toggle('off', !n || G.phase !== 'play' || botNow());
    $('spT').classList.toggle('on', !!ui.spawn || !$('resSheet').hidden);
    if ((!n && !ui.spawn) || G.phase !== 'play' || waitNet() || botNow()) $('resSheet').hidden = true;
    if ($('resSheet').hidden) return;
    const col = pcol(G.p);
    const want = [keys.map(k => k + r[k] + resWhy(k)).join(','), ui.spawn, col, DM.TROOP_KEYS].join('|');
    const box = $('resGrid');
    if (box.dataset.k === want) return;
    box.dataset.k = want;
    // le truppe in ordine; poi quelle che non stanno nell'elenco dell'epoca (la Torre d'assedio, il Petardiere dell'Assedio)
    const order = (DM.troopKeys ? DM.troopKeys(G) : DM.TROOP_KEYS).split('');
    const tr = order.filter(k => r[k] > 0).concat(keys.filter(k => T[k] && !order.includes(k))), other = keys.filter(k => !T[k]);
    const bld = other.filter(k => !['mina', 'muro'].includes(k) && !k.startsWith('ponte')), def = other.filter(k => !bld.includes(k));
    const sec = (t, ks) => ks.length ? `<h4>${t}</h4><div class="rgrid">${ks.map(k => resTile(k, r[k])).join('')}</div>` : '';
    box.innerHTML = (ui.spawn ? '<button type="button" class="rdesel" data-res="">✕ Deseleziona ' + (T[ui.spawn] ? DM.nameOf(ui.spawn) : resIcon(ui.spawn) + ' ' + (ui.spawn === 'muro' ? 'il muro' : ui.spawn.startsWith('ponte') ? 'il ponte' : DM.nameOf(ui.spawn))) + '</button>' : '') +
      sec('Truppe', tr) + sec('Edifici', bld) + sec(def.includes('mina') ? 'Ponti, mura e mine' : 'Ponti e mura', def) || '<small>La riserva è vuota.</small>';
    box.querySelectorAll('canvas[data-t]').forEach(cv => troopDisc(cv, cv.dataset.t, col));
  }
  function openRes(open) {
    const sh = $('resSheet');
    if (open === undefined) open = sh.hidden;
    if (open && (G.phase !== 'play' || waitNet() || botNow())) return;
    sh.hidden = !open;
    $('resGrid').dataset.k = '';
    reserveMenu();
  }
  function pickSpawn(k) {
    if (G.phase !== 'play' || waitNet()) return;
    resetModes();
    ui.spawn = k;
    ui.sel = null; if (k) ui.selB = null;   // il fumetto non copre la mappa dove si schiera
    $('resSheet').hidden = true;
    if (!k) { ui.msg = ''; draw(); return; }   // "Deseleziona"
    ui.msg = G.bat && T[k] ? 'Tocca la tua zona di partenza (' + DM.battleZoneHint(G, G.p) + ') per schierare ' + DM.trName(k) + '.' :
      T[k] ? 'Tocca la mappa per schierare ' + DM.trName(k) + (T[k].kind === 'sea' ? ' (dentro un tuo Porto).' : k === 'A' ? ' (dentro un tuo Aeroporto).' : ' (entro 2 cm dalla Capitale, 1 cm da Città e Accampamenti).') :
      k === 'mina' ? 'Tocca dove posare la mina (entro 1 cm da una tua truppa). Gli avversari non la vedranno.' :
      k === 'muro' ? 'Tocca l’inizio del muro, poi la fine (1 pezzo per cm, al massimo 5 cm, nel tuo territorio).' :
      k.startsWith('ponte') ? 'Tocca la terra da una parte dell’acqua, poi dall’altra. Ogni cm di ponte usa un pezzo (anche 0,7 cm usa 1 pezzo, 1,3 cm ne usa 2). Sul mare (meno di 2 cm) il ponte è subito di liv. 2: servono anche i Miglioramenti ponte, uno per cm.' :
      'Tocca la mappa per costruire ' + DM.nameOf(k) + (k === 'porto' ? ' (in acqua, vicino alla tua costa).' : k === 'staz' ? ' (sopra un’Infiltrazione fredda 🦪, con una tua truppa entro 2 cm).' : k === 'mins' ? ' (sopra una Sorgente idrotermale 🌋 che hai trovato, con una tua truppa entro 2 cm).' : ' (nel tuo territorio, con una tua truppa entro 2 cm).');
    draw();
  }
  DM.pickSpawn = k => pickSpawn(k);


  function legend() {
    const v = view();
    const it = v.biomes ? Object.keys(DM.BIOME_NAME).map(k => [DM.BIOME_COLOR[k], DM.BIOME_NAME[k]]) : [['#d9d2b0', 'Terra'], ['#4a86c5', 'Mare'], ['#7ad0e8', 'Fiume/lago'], ['#b9e3ee', 'Banchisa']];
    const pl = v.terr ? G.names.map((n, i) => [pcol(i), 'Territorio ' + n]) : [];
    const sym = [['★', 'Capitale'], ['■', 'Città (grande) / Accampamento'], ['✈', 'Aeroporto'], ['⚓', 'Porto'], ['❀', 'Coltivazione'], ['⬢', 'Miniera'], ['●', 'Truppa (lettera) / esercito (numero)']];
    $('leg').innerHTML = it.concat(pl).map(a => `<span><i style="background:${a[0]}"></i>${a[1]}</span>`).join('') +
      sym.map(a => `<span><i class="sym">${a[0]}</i>${a[1]}</span>`).join('');
  }

  // ---------- Tocchi sulla mappa ----------
  function tap(x, y) {
    if (DM.FX.busy) { DM.FX.skip(); return; }   // un tocco salta l'animazione in corso
    if (botNow() && allBots() && ui.paused) { look(x, y); return; }   // partita di soli bot in pausa: si toccano le cose per vederle
    if (waitNet()) { look(x, y); return; }        // online, turno di un altro: si toccano le cose per vederle
    if (ui.rolling || botNow()) return;          // durante il turno di un bot la mappa si guarda soltanto
    ui.bubbleOff = null;   // ogni tocco sulla mappa fa tornare il fumetto
    if (G.tut && DM.Tutorial && DM.Tutorial.tap(x, y)) { render(); return; }   // il tutorial non lascia fare questo tocco
    begin('act');
    ui.peek = null;
    if (G.phase === 'cap') {
      ui.msg = DM.placeCapital(G, x, y);
      if (G.zb && G.zb.warnAt && G.phase === 'cap') ui.msg = 'Il Generale ha qualcosa da dirti… 👆';
      if (G.phase === 'play') focus();
      draw(); return;
    }
    if (G.phase !== 'play') { pend = null; return; }
    if (!$('oU').checked) { ui.msg = 'Truppe nascoste: riattivale per giocare.'; draw(); return; }
    const m = ui.mode;
    if (['cede', 'cedeside', 'army'].includes(m)) pend.kind = 'tap';
    if (m === 'cede') { ui.cede.pts.push([x, y]); ui.msg = ui.cede.pts.length + ' punti: continua a toccare o premi "Conferma linea".'; draw(); return; }
    if (m === 'cedeside') {
      const r = DM.cedeCompute(G, ui.cede.pts, x, y, ui.cede.noSnap);
      if (r.err) ui.msg = r.err; else { Object.assign(ui.cede, r, { sx: x, sy: y }); ui.mode = 'cedeto'; ui.msg = ''; }
      draw(); return;
    }
    if (m === 'cedeto' || ui.mineAt || ui.choice) { pend = null; return; }
    if (m === 'road') {
      ui.msg = DM.buildRoad(G, ui.selB, DM.nodeNear(G, x, y, ui.selB)); ui.mode = ''; draw(); return;
    }
    if (m === 'bomb') {
      const site = ui.selB, k = ui.bombKind;
      const area = k === 'superbomba' || DM.BOMB[k].area;   // ad area: cade nel punto toccato, niente elenco
      choose(DM.BOMB[k].area ? [] : DM.anyTargets(G, x, y), 'Cosa vuoi colpire con la ' + DM.nameOf(k) + '?', t => DM.launchBombAt(G, site, k, t, x, y), area,
        t => ['bomb', { k, sx: site.x, sy: site.y, tx: t ? t.x : x, ty: t ? t.y : y }],
        // colpirebbe un alleato: prima si chiede conferma
        t => { const a = DM.bombAllies ? DM.bombAllies(G, site, k, t, x, y) : []; return a.length ? '⚠️ La ' + DM.nameOf(k) + ' colpirebbe anche ' + a.map(o => `<b style="color:${pcol(o)}">${G.names[o]}</b>`).join(', ') + ', ' + (a.length > 1 ? 'tuoi alleati' : 'tuo alleato') + '. Vuoi lanciarla lo stesso?' : peaceAsk(DM.bombOwners ? DM.bombOwners(G, site, k, t, x, y) : [], site.o, 'lanciarla'); });
      return;
    }
    if (m === 'berry') {
      const site = ui.selB, k = ui.berryKind;
      choose(DM.berryTargets(G, x, y), 'Su chi lanci la bacca ' + k + '?', t => DM.throwBerryAt(G, site, k, t), false,
        t => ['berry', { sx: site.x, sy: site.y, tx: t ? t.x : x, ty: t ? t.y : y, col: DM.BIOME_COLOR[DM.BERRIES[k]] }]);
      return;
    }
    if (m === 'upg') { ui.msg = DM.applyUpgrade(G, ui.selB, ui.upgK, x, y); if (!/^Tocca/.test(ui.msg)) ui.mode = ''; draw(); return; }
    if (m === 'pz') {
      Object.assign(pend.x, { potion: true, at: [x, y] });
      const r = DM.potionOnUnit(G, ui.selB, ui.pz.k, x, y, ui.pz.first);
      if (r.err) ui.msg = r.err;
      else {
        ui.pz.first = false; ui.pz.left--; ui.msg = r.msg;
        if (r.done || ui.pz.left <= 0) { ui.mode = ''; ui.pz = null; } else ui.msg += ' Puoi sceglierne ancora ' + ui.pz.left + ' (o tocca "Fatto").';
      }
      draw(); return;
    }
    if (m === 'army') {
      const u = DM.unitNear(G, x, y, v => v.o === G.p && !ui.pick.includes(v) && !v.g && !v.m) || DM.unitNear(G, x, y, v => v.o === G.p && !ui.pick.includes(v));
      const err = DM.pickError(G, ui.pick, u);
      if (err) ui.msg = err; else { ui.pick.push(u); ui.msg = ui.pick.length + ' scelte (' + DM.armyPts(ui.pick) + '/100 punti). Tocca altre truppe o premi "Conferma esercito".'; }
      draw(); return;
    }
    if (m === 'shoot') {
      const u = ui.sel, ready = DM.armyOf(G, u).filter(v => !v.s && T[v.t].dmg > 0).map(v => ({ id: v.id, t: v.t, x: v.x, y: v.y }));
      const ask = t => t ? peaceAsk([t.type === 'units' ? t.lead.o : t.s ? t.s.o : t.b ? t.b.o : t.w.o], G.p, 'sparare') : '';
      ask.sure = 'Sì, spara';
      choose(DM.shootTargets(G, x, y), 'A cosa spari?', t => !t && DM.allyAt(G, x, y) ? 'È un tuo alleato: per attaccarlo esci prima dall’alleanza.' : shootSeen(u, t), false, t => {
        const fired = new Set(DM.armyOf(G, u).filter(v => v.s).map(v => v.id));
        // chi ha sparato davvero (non tutto l'esercito spara): i più forti in portata
        const from = t ? ready.filter(v => fired.has(v.id) && Math.hypot(v.x - t.x, v.y - t.y) <= DM.stat(G, DM.unitById(G, v.id) || u)[1] + 1e-9) : [];
        return ['shoot', { from: from.length ? from : ready.slice(0, 1), tx: t ? t.x : x, ty: t ? t.y : y }];
      }, ask);
      return;
    }
    if (ui.spawn) { spawnTap(x, y); return; }
    if (ui.group) { groupTap(x, y); return; }   // 🧪 Battaglia: il gruppo

    const own = v => v.o === G.p;
    // con una truppa selezionata le altre non si possono toccare (così si muove anche in mezzo alla folla):
    // si tocca solo la destinazione, oppure di nuovo la truppa scelta per deselezionarla
    const selA = ui.sel && G.units.includes(ui.sel) ? DM.armyOf(G, ui.sel) : null;
    let hit = DM.unitNear(G, x, y, v => own(v) && (!selA || selA.includes(v)));
    // per deselezionare bisogna toccare proprio il pallino della truppa: poco più in là è una mossa
    if (hit && selA && Math.hypot(hit.x - x, hit.y - y) > DM.unitRadius(ui.sel, ui.Z) * 1.1) hit = null;
    const sites = DM.siteNear(G, x, y, own);
    pend.kind = 'tap';
    if (hit && hit === ui.sel) {   // secondo tocco sulla truppa: passa all'edificio sotto, oppure deseleziona
      ui.sel = null; ui.selB = sites[0] || null; ui.msg = sites.length ? '' : 'Truppa deselezionata.'; draw(); return;
    }
    ui.selW = null;
    if (!hit && !ui.sel && sites.length) { DM.Sfx.play('select'); ui.selB = sites[(sites.indexOf(ui.selB) + 1) % sites.length]; ui.msg = ''; ui.cedeBTo = false; draw(); return; }
    // Classico: un pezzo di muro (proprio o avversario)
    const wall = !hit && !ui.sel ? DM.wallAt(G, x, y) : null;
    if (wall) { DM.Sfx.play('select'); ui.selW = wall; ui.selB = null; ui.msg = ''; draw(); return; }
    if (hit) { DM.Sfx.play('select'); ui.sel = hit; ui.selB = null; ui.msg = hit.zz ? '💤 Il Drago dorme nella Tana.' : !hit.m ? 'Tocca la destinazione.' : DM.movesLeft(G, hit) ? 'Tocca la destinazione: può muoversi ancora in questo turno.' : 'Questa truppa ha già mosso.'; draw(); return; }
    if (!ui.sel) {
      const enemyU = DM.unitNear(G, x, y, u => !DM.hiddenFrom(G, u, G.p)), enemyS = DM.siteNear(G, x, y)[0];
      // l'edificio di un altro con un tuo Carro carico vicino: si sceglie, così si può consegnare (regali e scambi)
      const give = !enemyU && enemyS && DM.cargoNear(G, enemyS).some(c => c.cg && DM.cargoPts(c.cg) > 0);
      ui.selB = give ? enemyS : null;
      ui.peek = enemyU || null;   // una truppa degli altri: si guarda nel fumetto
      ui.msg = give || enemyU ? '' : enemyS ? siteInfo(enemyS) : 'Tocca una tua truppa o un tuo edificio.';
      draw(); return;
    }
    pend.kind = 'act';
    ui.msg = DM.moveUnit(G, ui.sel, x, y);
    if (ui.sel && G.units.includes(ui.sel) && ui.sel.m && !DM.movesLeft(G, ui.sel)) ui.bubbleOff = 'u' + ui.sel.id;   // ha finito le mosse: il fumetto torna solo ritoccandola
    draw();
  }

  // Un solo bersaglio: si colpisce subito. Più bersagli: il giocatore sceglie dall'elenco.
  // emptyOk: si può anche colpire il punto vuoto (Superbomba)
  // fx(t): tipo di animazione e dettagli per il bersaglio t (dopo l'azione)
  // ask(t): se restituisce un testo, prima di colpire t si chiede conferma (Bomba su un alleato)
  // colpire uno stato neutrale (in pace): prima si chiede conferma, perché entra in guerra
  function peaceAsk(os, me, what) {
    const n = DM.peaceHit ? DM.peaceHit(G, me, os) : [];
    return n.length ? '⚠️ ' + n.map(o => `<b style="color:${pcol(o)}">${G.names[o]}</b>`).join(', ') + (n.length > 1 ? ' sono stati neutrali: se attacchi, entrano' : ' è uno stato neutrale: se attacchi, entra') + ' in guerra contro di te. Vuoi ' + what + ' lo stesso?' : '';
  }
  function choose(list, title, run, emptyOk, fx, ask) {
    if (list.length > 1) { pend = null; ui.choice = { list, title, run, fx, ask }; draw(); return; }
    const t = list[0] || null;
    if (!list.length && !emptyOk) { ui.msg = run(null); ui.mode = ''; draw(); return; }
    const q = ask && (list.length || emptyOk) ? ask(t) : '';
    if (q) { pend = null; ui.choice = { list: [t], title: q, run, fx, sure: ask.sure || 'Sì, lanciala' }; draw(); return; }
    ui.msg = run(t); ui.mode = '';
    if (fx && pend) { const [k, x] = fx(t); pend.kind = k; pend.x = x; }
    draw();
  }

  function spawnTap(x, y) {
    const k = ui.spawn;
    if (k === 'mina') { ui.msg = DM.placeMine(G, k, x, y); keepSpawn(k); draw(); return; }
    if (k === 'muro') {   // il muro si posa con due tocchi: inizio e fine
      if (!ui.bridgeA) { ui.bridgeA = [x, y]; ui.msg = 'Ora tocca dove finisce il muro.'; draw(); return; }
      ui.msg = DM.buildWall(G, ui.bridgeA[0], ui.bridgeA[1], x, y);
      ui.bridgeA = null; keepSpawn(k); draw(); return;
    }
    if (k.startsWith('ponte')) {   // il ponte si posa con due tocchi: una riva e poi l'altra
      if (!ui.bridgeA) { ui.bridgeA = [x, y]; ui.msg = 'Ora tocca la terra dall’altra parte dell’acqua.'; draw(); return; }
      ui.msg = DM.buildBridge(G, ui.bridgeA[0], ui.bridgeA[1], x, y, +k.slice(5));
      ui.bridgeA = null; keepSpawn(k); draw(); return;
    }
    if (T[k]) ui.msg = DM.deploy(G, k, x, y);
    else if (k === 'min') {
      const err = DM.mineError(G, x, y);
      if (err) ui.msg = err;
      else if (DM.cur(G).dice > 0) { ui.mineAt = [x, y]; ui.msg = ''; draw(); return; }
      else { mine(x, y); return; }
    } else ui.msg = DM.buildSite(G, k, x, y);
    keepSpawn(k);
    draw();
  }
  // dopo averne messo uno, la stessa cosa resta selezionata finché ce n'è ancora nella riserva
  function keepSpawn(k) {
    const n = G.phase === 'play' ? DM.cur(G).res[k] || 0 : 0;
    ui.spawn = n > 0 ? k : '';
    if (ui.spawn) ui.msg = (ui.msg ? ui.msg + ' ' : '') + 'Nella riserva: ancora ' + n + '. Tocca la mappa per metterne un altro, oppure "Deseleziona".';
  }

  // Miniera: il dado rotola sulla mappa (animazione), poi compare la miniera
  function mine(x, y, die) {
    begin('mine');
    const r = DM.buildMine(G, x, y, die);
    ui.mineAt = null; ui.spawn = '';
    if (r.err) { ui.msg = r.err; keepSpawn('min'); draw(); return; }
    ui.msg = 'Miniera costruita: ' + (die ? 'scelto ' : 'dado ' + r.die + ', ') + r.mat + '. Prima produzione: ' + DM.fmtQty(r.mat, r.qty) + '.';
    ui.selB = r.site; ui.sel = null;
    keepSpawn('min');
    if (die) { draw(); return; }   // minerale scelto (Maghi): niente dado che gira
    pend.x.die = r.die;
    if (DM.FX.on) $('info').innerHTML = `<span class="dice">${DICE[r.die - 1]}</span> Il dado gira…`;
    draw();
  }

  // ---------- Pulsanti nel pannello (delegati) ----------
  const ACT = {
    players: n => { DM.setPlayers(G, +n); },
    kit: i => { DM.chooseKit(G, +i); ui.msg = ''; },
    kitsel: i => { ui.kitSel = +i; },   // tocca un riquadro: si vede la sua scheda
    leave: id => { ui.msg = DM.leaveArmy(G, DM.unitById(G, id)); },
    deployhere: t => { ui.msg = DM.deploy(G, t, ui.selB.x, ui.selB.y); },
    upgrade: () => { ui.msg = DM.upgradeCamp(G, ui.selB); },
    makecap: () => { ui.msg = DM.chooseCapital(G, ui.selB); },
    inside: k => { ui.msg = DM.buildInside(G, ui.selB, k); },
    roadmode: () => { resetModes(); ui.mode = 'road'; ui.msg = 'Tocca l’altro tuo edificio da collegare, oppure l’estremità di un tuo ponte (la strada va in linea retta e si ferma all’acqua).'; },
    choose: i => {
      const c = ui.choice, t = c.list[+i], q = !c.sure && c.ask ? c.ask(t) : '';
      if (q) { ui.choice = { list: [t], title: q, run: c.run, fx: c.fx, sure: c.ask.sure || 'Sì, lanciala' }; render(); return true; }   // prima la conferma
      ui.choice = null; ui.msg = c.run(t); ui.mode = '';
    },
    roadsend: () => { const m = roadGo(ui.selB); ui.msg = esc(m); ui.rt.say = m; $('roadP').querySelector('.panel').scrollTop = 0; },
    roadopen: () => { resetModes(); ui.msg = ''; ui.rtOpen = ui.selB.id; if (ui.rt) ui.rt.say = ''; $('roadP').hidden = false; setTimeout(() => $('roadP').querySelector('.x').focus(), 0); },
    rtdir: k => { Object.assign(ui.rt, { dir: k, to: null, m: null, q: '', say: '' }); },
    rtf: k => { Object.assign(ui.rt, { f: k, say: '' }); if (ui.rt.dir === 'from') ui.rt.to = null; },
    rtto: k => { Object.assign(ui.rt, { to: k === 'all' ? k : +k, q: '', say: '' }); },
    rtm: k => { Object.assign(ui.rt, { m: k, q: '', say: '' }); },
    rtq: f => { const V = roadView(ui.selB), x = V.have[V.R.m] * f; V.R.q = +f === 1 ? '' : String(DM.unitOf(V.R.m) === 't' && V.R.m !== 'mon' ? Math.round(x * 1000) / 1000 : Math.floor(x)); },
    // alleanze e permessi
    askally: o => { ui.msg = DM.askAlly(G, G.p, +o); if (DM.isBot(G, +o)) { ui.allySay = [G.p, G.round, ui.msg]; if (DM.allied(G, G.p, +o)) seenNews(); if (ui.selB && ui.selB.o !== G.p && DM.dealsOf(G, G.p).some(d => d.b === +o)) ui.msg += ' Rispondi nella tua Capitale, sotto «Altro».'; } },
    dealyes: id => { ui.msg = DM.dealAnswer(G, id, true); ui.allySay = [G.p, G.round, ui.msg, DM.dealsOf(G, G.p).some(d => d.id === +id && !d.end)]; seenNews(); },
    dealno: id => { ui.msg = DM.dealAnswer(G, id, false); ui.allySay = [G.p, G.round, ui.msg]; },
    askuse: id => { ui.msg = DM.askUse(G, G.p, DM.siteById(G, id)); },
    askwin: () => { ui.msg = DM.askWin(G, G.p); },
    allyleave: () => { ui.allyLeave = true; },
    allyleaveyes: () => { ui.allyLeave = false; ui.msg = DM.leaveAlliance(G, G.p); seenNews(); },
    allyleaveno: () => { ui.allyLeave = false; },
    // 🧪 👑 demolire un edificio (chiede conferma)
    demo: id => { const e = DM.demolishError(G, DM.siteById(G, id)); if (e) ui.msg = e; else ui.demo = +id; },
    demono: () => { delete ui.demo; },
    colo: id => { ui.colo = ui.colo === +id ? 0 : +id; if (ui.colo) setTimeout(() => { const e = document.querySelector('.colo'); if (e) e.scrollIntoView({ block: 'nearest' }); }, 0); },   // 🧳 i coloni
    colcall: id => { const s = DM.siteById(G, id); ui.msg = `<p class="req">📣 Chiami alla rivolta i tuoi coloni a ${esc(DM.siteCall(G, s))}? Lo sapranno tutti. Se resistono ${DM.RIV.hold} giri la città passa a te; se perdono, quei coloni non si ribellano più.</p>` + row(btn('colcallyes', 'Sì, rivolta', id, 'warn') + btn('colcallno', 'No')); },
    colcallyes: id => { const r = DM.colCall(G, DM.siteById(G, id)); ui.msg = esc(r.err || r.msg); seenNews(); },
    colcallno: () => { ui.msg = ''; },
    colgo: id => { const r = DM.colSend(G, ui.selB, DM.siteById(G, id)); ui.msg = ui.priv = esc(r.err || r.msg); if (!r.err) { ui.colo = 0; ui.more = false; } },
    demoyes: id => { delete ui.demo; const s = DM.siteById(G, id); ui.msg = DM.demolish(G, s); if (!G.sites.includes(s)) { ui.selB = null; ui.more = false; } },
    // 🧪 guerra e pace
    dipwar: o => { ui.dipWar = +o; },
    dipwarno: () => { delete ui.dipWar; },
    dipwaryes: o => { delete ui.dipWar; delete ui.dipSay; ui.msg = DM.declareWar(G, G.p, +o, true); seenNews(); },
    dippeace: o => { ui.msg = DM.askPeace(G, G.p, +o); ui.dipSay = [G.p, G.round, ui.msg]; if (!DM.dipWar(G, G.p, +o)) seenNews(); },
    revoke: a => { const [id, o] = a.split(':'); const s = DM.siteById(G, id); if (s && s.o === G.p) { ui.msg = DM.revokePerm(G, s, +o); seenNews(); } },
    reqans: a => { const [id, o, y] = a.split(':').map(Number); answer(id, o, !!y); return true; },
    bombmode: k => {
      const err = DM.bombError(G, ui.selB, k);
      if (err) { ui.msg = err; return; }
      resetModes(); ui.mode = 'bomb'; ui.bombKind = k;
      ui.msg = 'Tocca il bersaglio (portata ' + DM.bombRange(ui.selB, k) + ' cm' + (k === 'superbomba' ? ', colpisce tutto entro ' + String(DM.BOMB.superbomba.radius).replace('.', ',') + ' cm' : DM.BOMB[k].area ? ', colpisce tutto entro ' + String(DM.BOMB[k].area).replace('.', ',') + ' cm' : '') + ').';
    },
    berrymode: k => {
      if (G.berried) { ui.msg = 'Puoi lanciare una sola bacca per turno.'; return; }
      resetModes(); ui.mode = 'berry'; ui.berryKind = k; ui.msg = 'Tocca la truppa da colpire, tua o nemica (portata ' + DM.BERRY_RANGE[ui.selB.k] + ' cm).';
    },
    potion: k => {
      const r = DM.usePotion(G, ui.selB, k);
      if (r.msg) { ui.msg = r.msg; return; }
      resetModes(); ui.mode = 'pz'; ui.pz = { k, left: r.left, first: true };
      ui.msg = k === 'poz_congela' ? 'Tocca il punto da congelare: tutte le truppe entro 2 cm (anche le tue) si fermano per 2 giri.' : k === 'poz_stipendio' ? 'Tocca fino a 3 tue truppe o eserciti.' : k === 'poz_velocita' ? 'Tocca la truppa o l’esercito.' : 'Tocca la truppa da curare (anche lontana).';
    },
    cedeb: () => { ui.cedeBTo = !ui.cedeBTo; },
    namesite: () => { if (ui.selB) { ui.naming = { k: 'site', id: ui.selB.id }; ui.nameVal = DM.siteNick(G, ui.selB); ui.nameFocus = true; ui.msg = ''; } },
    namerel: id => { if (ui.selB) { ui.naming = { k: 'site', id: ui.selB.id, re: +id }; ui.nameVal = DM.relOf(G, id).n; ui.nameFocus = true; ui.msg = ''; } },
    nameunit: id => { const u = DM.unitById(G, id); if (!DM.canNameUnit(G, u)) return; ui.naming = { k: 'unit', id: u.id }; ui.nameVal = DM.unitNick(u); ui.nameFocus = true; ui.msg = ''; },
    namestate: () => { ui.naming = { k: 'state' }; ui.nameVal = G.names[G.p]; ui.nameFocus = true; ui.msg = ''; },
    namedyn: () => { const S = DM.dyOf(G, G.p); if (!S || !S.d) return; ui.naming = { k: 'state', dy: 1 }; ui.nameVal = S.d; ui.nameFocus = true; ui.msg = ''; },
    dyn: () => { ui.dynOpen = !ui.dynOpen; },
    dytree: () => { ui.treeOpen = !ui.treeOpen; },
    heir: i => { const r = DM.dyHeir(G, +i); ui.msg = ui.priv = r.err || r.msg; },   // ui.priv: online non va agli altri telefoni
    namecancel: () => { ui.naming = null; },
    nameok: () => {
      const n = ui.naming, v = $('nameIn') ? $('nameIn').value : ui.nameVal || '';
      if (!n) return;
      ui.msg = n.k === 'unit' ? DM.nameUnit(G, DM.unitById(G, n.id), v) : n.dy ? DM.dyRename(G, v) : n.re ? DM.relRename(G, n.re, v) : n.k === 'state' ? DM.nameState(G, G.p, v) : DM.nameSite(G, DM.siteById(G, n.id), v);
      if (n.dy || n.re) ui.priv = ui.msg;
      seenNews();
      if (/non va bene|C’è già/.test(ui.msg)) { ui.nameVal = v; ui.nameFocus = true; } else ui.naming = null;
    },
    cedebto: o => { ui.msg = DM.cedeSite(G, ui.selB, +o); ui.cedeBTo = false; ui.selB = null; },
    load: a => { const [id, m] = a.split(':'); ui.msg = DM.loadCargo(G, DM.unitById(G, id), ui.selB, m, ui.cargoQty); },
    unload: a => { const [id, m] = a.split(':'); ui.msg = DM.unloadCargo(G, DM.unitById(G, id), ui.selB, m || undefined, ui.cargoQty); },
    loadfood: id => { ui.msg = DM.loadFood(G, DM.unitById(G, id), ui.selB, ui.cargoQty); },
    unloadfood: id => { ui.msg = DM.unloadFood(G, DM.unitById(G, id), ui.selB, ui.cargoQty); },
    fieldfood: id => { ui.msg = DM.loadFieldFood(G, DM.unitById(G, id)); },
    tradeprop: () => { const r = DM.proposeTrade(G, ui.selB, +$('tdP').value, DM.unitById(G, +$('tdU').value), { k: $('tdW').value, q: +$('tdQ').value }); ui.msg = r.err || r.msg; },
    tradeok: id => { const t = DM.tradeOf(G, +id), sel = $('tdA' + id), r = DM.acceptTrade(G, t, sel ? DM.unitById(G, +sel.value) : null); ui.msg = r.err || r.msg; },
    tradeno: id => { const r = DM.refuseTrade(G, DM.tradeOf(G, +id)); ui.msg = r.err || r.msg; },
    cedekeep: () => { ui.keep = !ui.keep; },
    cedesnap: () => {
      const cd = ui.cede; cd.noSnap = !cd.noSnap;
      const r = DM.cedeCompute(G, cd.pts, cd.sx, cd.sy, cd.noSnap);
      if (r.err) { ui.msg = r.err; ui.mode = 'cedeside'; cd.cells = null; } else Object.assign(cd, r);
    },
    cedeto: o => { const r = DM.cedeApply(G, ui.cede.cells, +o, ui.keep); ui.msg = r.err || r.msg; if (!r.err) resetModes(); },
    cedenewp: () => { ui.cede.newp = true; },
    cedeback: () => { ui.cede.newp = false; },
    cedenew: i => { const r = DM.cedeNewPlayer(G, ui.cede.cells, +i, ui.keep); ui.msg = r.err || r.msg; ui.cede.newp = false; if (!r.err) resetModes(); },
    cedecancel: () => { resetModes(); ui.msg = 'Cessione annullata.'; },
    minedie: d => { const [x, y] = ui.mineAt; mine(x, y, +d || undefined); return true; },
    cancel: () => { resetModes(); ui.msg = ''; },
    download: () => {
      const a = document.createElement('a'), d = new Date();
      a.href = URL.createObjectURL(new Blob([DM.serialize(G)], { type: 'application/json' }));
      a.download = 'damamondo-giro' + G.round + '-' + d.toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      ui.msg = 'File della partita scaricato.';
    },
    deselect: () => { ui.sel = null; ui.msg = ''; },
    groupu: () => { const u = ui.sel; if (!u || !G.bat) return; resetModes(); ui.group = [u]; ui.gshoot = false; ui.gLast = null; ui.sel = null; ui.selB = null; ui.msg = '👥 Gruppo: tocca le altre tue truppe da aggiungere (o usa «➕ Quelle vicine»), poi tocca dove andare.'; },
    gnear: () => { if (!ui.group) return; const n = ui.group.length; ui.group = DM.groupGrow(G, ui.group, false); ui.gLast = null; ui.msg = ui.group.length > n ? 'Aggiunte ' + (ui.group.length - n) + ' truppe vicine (entro ' + DM.GROUP_NEAR + ' cm). Premi ancora per allargare il gruppo.' : 'Nessuna tua truppa entro ' + DM.GROUP_NEAR + ' cm da quelle del gruppo.'; },
    gsame: () => { if (!ui.group) return; const n = ui.group.length; ui.group = DM.groupGrow(G, ui.group, true); ui.gLast = null; ui.msg = ui.group.length > n ? 'Aggiunte ' + (ui.group.length - n) + ' truppe dello stesso tipo (entro ' + DM.GROUP_SAME + ' cm).' : 'Nessuna truppa dello stesso tipo entro ' + DM.GROUP_SAME + ' cm.'; },
    gshoot: () => { if (!ui.group) return; if (ui.gshoot) { ui.gshoot = false; ui.msg = 'Sparo annullato.'; return; } if (!ui.group.some(u => !u.s && T[u.t].dmg > 0)) { ui.msg = 'Nessuna truppa del gruppo può ancora sparare in questo turno.'; return; } if (G.shots >= DM.shotLimit(G.round)) { ui.msg = 'Limite di spari raggiunto per questo turno (' + DM.shotLimit(G.round) + ').'; return; } ui.gshoot = true; ui.msg = 'Tocca il bersaglio nemico.'; },
    gend: () => { ui.group = null; ui.gshoot = false; ui.gLast = null; ui.msg = 'Gruppo sciolto.'; },
    movehint: () => { const u = ui.sel; if (u) ui.bubbleOff = 'u' + u.id; ui.msg = !u ? '' : !u.m || DM.movesLeft(G, u) ? 'Tocca sulla mappa dove andare' + (u.g ? ' (tutto l’esercito si muove insieme).' : '.') : 'Questa truppa ha già mosso: potrà muoversi al prossimo turno.'; },
    shootu: () => { shoot(); return true; },
    boardu: () => {   // la Fregata va all'arrembaggio (conta come lo sparo del turno)
      const u = ui.sel;
      if (!u || G.phase !== 'play') return;
      const err = DM.raidError(G, u);
      if (err) { ui.msg = err; return; }
      const v = DM.raidTarget(G, u), from = DM.armyOf(G, u).filter(w => T[w.t].board && !w.carried).map(w => ({ x: w.x, y: w.y }));
      begin('board', { from, to: { x: v.x, y: v.y } });
      ui.msg = DM.raid(G, u);
      ui.bubbleOff = 'u' + u.id;
      bubble();
    },
    healu: () => {   // il Mago cura (conta come lo sparo del turno)
      const u = ui.sel;
      if (!u || G.phase !== 'play') return;
      const err = DM.healError(G, u);
      if (err) { ui.msg = err; return; }
      const plan = DM.healPlan(G, u), from = DM.armyOf(G, u).filter(v => T[v.t].heal && !v.carried).map(v => ({ x: v.x, y: v.y, t: v.t }));
      begin('heal', { from, pts: plan.map(p => ({ x: p.u.x, y: p.u.y, add: p.add })) });
      ui.msg = DM.heal(G, u);
      ui.bubbleOff = 'u' + u.id;   // scelta l'azione, il fumetto si fa da parte (si vede la cura)
      bubble();
    },
    armyu: () => { const u = ui.sel; if (!u) return; resetModes(); ui.mode = 'army'; ui.pick = [u]; ui.sel = null; ui.msg = '1 scelta (' + DM.armyPts([u]) + '/100 punti). Tocca le altre truppe (entro 1 cm), poi «Conferma esercito».'; },
    armyadd: () => { const u = ui.sel; if (!u) return; const A = DM.armyOf(G, u); resetModes(); ui.mode = 'army'; ui.pick = A.slice(); ui.sel = null; ui.msg = 'Esercito ' + u.an + ': ' + DM.armyPts(A) + '/100 punti. Tocca le truppe da aggiungere (entro 1 cm), poi «Conferma esercito».'; },
    armyok: () => { army(); return true; },
    tomenu: () => {
      if (online() && G.phase !== 'over') {   // online: uscire ferma la partita (per tutti, se sei il capo)
        ui.msg = (DM.Online.role === 'host' ? 'Uscire dalla partita online? <b>La partita si ferma per tutti</b> (hai creato tu la stanza). La ritrovi in «Locale»: da lì la riapri e gli amici rientrano.' : 'Uscire dalla partita online? Al tuo posto giocherà un bot.') +
          row(btn('netquit', 'Sì, esci', '', 'danger') + btn('done', 'No, resto'));
        return;
      }
      DM.leaveGame(); DM.showMenu(online() ? 'multi' : 'home'); return true;
    },
    // 📜 la Storia (🧪): si legge in una finestra sopra la partita
    storyopen: () => { if (clasOn() && (clas.show || !G.story)) openClas(); else openStory(); return true; },
    finale: () => { openFinale(); return true; },   // 🎬 la schermata finale, di nuovo (js/finale.js)
    clasopen: () => { openClas(); return true; },   // 🏆 le classifiche di Regni
    netquit: () => { DM.leaveGame(); DM.showMenu('multi'); return true; },
    netbot: () => { DM.Online.botFor(G.p); return true; },
    fileyes: () => { const t = ui.pendingFile; ui.pendingFile = null; loadText(t, 'Partita aperta dal file.'); return true; },
    fileno: () => { ui.pendingFile = null; ui.msg = 'File non aperto.'; },
    opensite: id => { ui.selB = DM.siteById(G, id); ui.sel = null; ui.msg = ''; ui.cedeBTo = false; if (ui.more) ui.moreFor = ui.selB ? ui.selB.id : null; },
    board: a => { const [v, u] = a.split(':'); ui.msg = DM.board(G, DM.unitById(G, v), DM.unitById(G, u)); },
    unboard: a => { const [v, u] = a.split(':'); ui.msg = DM.unboard(G, DM.unitById(G, v), DM.unitById(G, u)); },
    done: () => { resetModes(); ui.msg = ''; },
    gov: () => { ui.govOpen = !ui.govOpen; ui.govAsk = ''; },
    govask: k => { ui.govAsk = k; },
    govyes: k => { ui.govAsk = ''; const r = DM.govSet(G, k); ui.msg = ui.priv = r.err || r.msg; },
    laws: () => { ui.lawsOpen = !ui.lawsOpen; },
    // 🎭 la scelta della cultura
    cupick: k => { ui.cuN = $('cuName').value.trim(); ui.cuT = k; ui.cuErr = ''; },
    curnd: () => { ui.cuT = DM.CULTURES[Math.floor(Math.random() * DM.CULTURES.length)].k; let T = null; for (let i = 0; i < 20 && (!T || T.n === ui.cuN); i++) T = DM.lgTribe(G, G.p, ui.lgL, 1 + Math.floor(Math.random() * 999)); ui.cuA = T; ui.cuN = T ? T.n : DM.cuFreeName(G, G.p); ui.cuErr = ''; },
    lgrnd: () => { const T = DM.LG_STYLES, i = T.findIndex(z => z.k === ui.lgL.k); ui.cuN = $('cuName').value.trim(); ui.lgF = -1; ui.lgL = DM.lgNew(T[(i + 1) % T.length].k, Math.floor(Math.random() * 1e9)); reTribe(); },   // 🗣️ uno stile dopo l'altro
    lgfav: () => { const F = lgFav(); if (!F.length) return; ui.cuN = $('cuName').value.trim(); ui.lgF = (ui.lgF + 1) % F.length; ui.lgL = F[ui.lgF]; reTribe(); },
    lgren: id => { ui.msg = DM.lgRename(G, DM.siteById(G, id)); seenNews(); },
    cuok: () => { const r = DM.cuChoose(G, G.p, ui.cuT, $('cuName').value, ui.lgL); if (r.err) { ui.cuN = $('cuName').value.trim(); ui.cuErr = r.err; } else { ui.cuErr = ''; ui.msg = r.msg; } },
    lawask: k => { ui.lawAsk = k; },
    lawdec: k => { ui.lawAsk = ''; const r = DM.lawToggle(G, k, true); ui.msg = ui.priv = r.err || r.msg; },
    lawt: k => { const r = DM.lawToggle(G, k); ui.msg = ui.priv = r.err || r.msg; },
    justice: () => { const r = DM.justice(G, ui.selB); ui.msg = ui.priv = r.err || r.msg; },
    bank: () => { if (ui.selB) ui.bubbleOff = 's' + ui.selB.id; openSide('ecoP'); const e = $('bancoBox'); if (e && !e.hidden) setTimeout(() => e.scrollIntoView({ block: 'start' }), 0); },
    shopopen: () => { if (ui.selB) ui.bubbleOff = 's' + ui.selB.id; openSide('ecoP'); setTimeout(() => { const e = $('shop'); if (e) e.previousElementSibling.scrollIntoView({ block: 'start' }); }, 0); },
    resopen: () => { openRes(true); return true; },
    more: () => { ui.more = !ui.more; ui.moreFor = ui.sel ? 'u' + ui.sel.id : ui.selB ? ui.selB.id : null; if (ui.more) $('sheet').classList.remove('min'); $('bubble').dataset.sid = ''; },   // il riquadro cambia altezza: la mappa si sposta se serve
    goalok: o => { if (G.goals && G.goals[+o]) goalSeen.add(goalKey(+o)); const el = $('cardPop'); el.hidden = true; el.dataset.k = ''; },   // si chiude subito, sempre
    cardok: () => { const c = G.cardsShown && G.cardsShown.shift(); if (c) ui.cardFx = c; },   // dopo l'OK: l'animazione della carta
    upg: k => { resetModes(); ui.mode = 'upg'; ui.upgK = k; ui.msg = k === 'upg_ponte' ? 'Tocca il tuo ponte da portare al liv. 2 (serve un miglioramento per ogni cm).' : k === 'upg_mina' ? 'Tocca la tua mina da migliorare.' : 'Tocca il pezzo di muro da migliorare.'; },
    walltrig: () => { ui.msg = DM.triggerWall(G, ui.selW); ui.selW = null; },
    siegewall: k => { ui.msg = DM.siegeWallAct(G, ui.selW, k); },   // 🧪 Assedio: altre torri (schieramento)
    siegeact: k => { ui.msg = DM.siegeAct(G, ui.sel, k); },         // 🧪 Assedio: sali sulla torre, la scala
    moneyin: () => { ui.msg = DM.moveMoney(G, ui.selB, ui.moneyQty || 1000, true); },
    moneyout: () => { ui.msg = DM.moveMoney(G, ui.selB, ui.moneyQty || 1000, false); },
    buyk: k => { if (G.phase === 'play') ui.msg = DM.buy(G, ui.selB, k); },
    batbuy: k => { if (G.phase === 'play' && G.bat) ui.msg = DM.battleBuy(G, k); },   // 🧪 Battaglia: il negozio a punti
    batsell: k => { if (G.phase === 'play' && G.bat) ui.msg = DM.battleRefund(G, k); },
    batauto: () => { if (G.phase === 'play' && G.bat) ui.msg = DM.battleAutoDeploy(G); },   // 🧪 Battaglia: «Schiera da solo»
    battake: () => { const u = ui.sel; if (!u || !G.bat) return; ui.msg = DM.battleTake(G, u); ui.sel = null; },
    bankq: a => { const [m, d] = a.split('|'), k = bankLots(ui.selB, m), n = ui.bankQ[m] || 1; ui.bankQ[m] = d === 'all' ? k : Math.max(1, Math.min(k, n + +d)); },
    banksell: m => { if (G.phase === 'play') { ui.msg = DM.sell(G, ui.selB, m, ui.bankQ[m] || 1); ui.bankQ = {}; } },
    botpause: () => { ui.paused = !ui.paused; if (!ui.paused) { ui.sel = null; ui.selB = null; } else DM.FX.skip(); },
    botfast: () => { ui.botFast = !ui.botFast; DM.FX.quick = ui.botFast && botNow(); if (DM.FX.quick) DM.FX.skip(); }
  };

  // azioni dei pulsanti che mostrano un'animazione (le altre: solo pannelli)
  const FXK = { banksell: 'act', roadsend: 'act', allyleaveyes: 'act', revoke: 'act', buyk: 'act', moneyin: 'act', moneyout: 'act', upg: 'tap', walltrig: 'act', siegewall: 'act', siegeact: 'act', deployhere: 'act', upgrade: 'act', makecap: 'act', inside: 'act', choose: 'act', potion: 'act', cedebto: 'act', load: 'act', unload: 'act',
    cedeto: 'act', cedenew: 'act', board: 'act', unboard: 'act', leave: 'act', batbuy: 'act', batsell: 'act', battake: 'act', batauto: 'act' };
  function onAction(e) {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const a = b.dataset.act, f = ACT[a];
    if (!f) return;
    if (waitNet() && !['tomenu', 'netquit', 'netbot', 'cardok', 'goalok', 'deselect', 'done', 'cancel', 'download', 'storyopen', 'clasopen'].includes(a)) return;   // online: non è il mio turno
    if (G && FXK[a]) {
      begin(FXK[a]);
      if (a === 'potion') pend.x = { potion: true, at: ui.selB ? [ui.selB.x, ui.selB.y] : null };
      if (a === 'choose' && ui.choice && ui.choice.fx) { const c = ui.choice, t = c.list[+b.dataset.arg]; pend.fx = () => c.fx(t); }
    }
    const handled = f(b.dataset.arg);
    if (pend && pend.fx) { const [k, x] = pend.fx(); pend.kind = k; pend.x = x; delete pend.fx; }
    if (!handled) draw(); else pend = null;
  }

  // ---------- 📜 la Storia (🧪 Laboratorio) ----------
  let storyEdit = -1, storyMsg = '';
  // chi può dare i nomi da questo telefono, adesso: chi è di turno (online: solo nel proprio turno); a partita finita
  // (non online) chi ha vinto una guerra o una battaglia, da solo (le votazioni non ci sono più)
  function storyEditors() {
    if (G.phase === 'play') return !waitNet() && !botNow() && !DM.isBot(G, G.p) ? [G.p] : [];
    if (G.phase === 'over' && !online()) return localHumans();
    return [];
  }
  // ✏️ i nomi di guerre, paci, alleanze e battaglie che si possono cambiare da qui
  function storyNamesUI() {
    if (!DM.storyNames) return '';
    const eds = storyEditors();
    let h = '';
    DM.storyNames(G).forEach(z => {
      const o = eds.find(q => { const R = DM.storyNameRight(G, z.i, q); return R && (R.alone || G.phase === 'play'); });
      if (o === undefined) return;
      const R = DM.storyNameRight(G, z.i, o), pend = (G.reqs || []).find(r => r.k === 'name' && r.ev === z.i);
      const how = R.alone ? (eds.length > 1 ? 'decide ' + G.names[o] : 'decidi tu') : 'votano anche ' + R.to.map(q => G.names[q]).join(', ') + ': serve la maggior parte';
      h += `<div class="storyname"><b>${esc(z.name)}</b> <small>(${esc(how)})</small>` +
        (pend ? `<br><small>Proposta in attesa: «${esc(pend.nm)}» (di ${esc(G.names[pend.from])})</small>` : '') +
        (storyEdit === z.i ? `<div class="r"><input id="storyNameIn"${ui.kb && kbLang(o) ? ' inputmode="none"' : ''} maxlength="${DM.STORY_NAME_MAX}" value="${esc(z.name)}" aria-label="Il nuovo nome"><button type="button" class="go" data-storysend="${z.i}:${o}">${R.alone ? 'Cambia' : 'Proponi'}</button>${kbLang(o) ? kbBtn('storyNameIn', ui.kb) : ''}</div>` + kbBox(kbLang(o), 'storyNameIn', ui.kb, z.name)
          : `<div class="r"><button type="button" data-storyname="${z.i}">✏️ Cambia il nome</button></div>`) + '</div>';
    });
    return h ? `<details class="anno nomi"${storyEdit >= 0 || storyMsg ? ' open' : ''}><summary><b>✏️ I nomi</b><small>${(h.match(/class="storyname"/g) || []).length} da cambiare, se vuoi</small></summary><p class="sub">Il nome di una guerra lo decide chi l’ha vinta; finché è in corso (o se finisce con la pace) si vota tra chi la combatte. Le paci e le alleanze: chi le ha firmate. Le battaglie: chi le ha vinte.</p>${h}</details>` : '';
  }
  // 🧪 👑 Regni: 🏆 le classifiche (js/classifiche.js), nella stessa finestra della Storia
  const clas = { show: false, tab: 'stati', voce: {}, mie: false, tutta: false };
  function clasOn() { return !!(G && DM.clasTabs && DM.clasTabs(G).length); }
  const bookTabs = now => G.story && clasOn() ? `<div class="tabs two" role="tablist"><button type="button" role="tab" data-book="storia" aria-selected="${now === 'storia'}">📜 La storia</button><button type="button" role="tab" data-book="clas" aria-selected="${now === 'clas'}">🏆 Classifiche</button></div>` : '';
  function openClas(keep) {
    if (!clasOn()) return;
    clas.show = true;
    const Ts = DM.clasTabs(G), T = Ts.find(t => t.k === clas.tab) || Ts[0], M = T.L.find(m => m.k === clas.voce[T.k]) || T.L[0], who = allBots() ? -1 : viewer();
    const A = DM.clasList(G, T.k, M.k, who), F = clas.mie ? A.filter(z => z.mine) : A, L = clas.tutta ? F.slice() : F.slice(0, 5);
    const best = !clas.tutta && !clas.mie && F.slice(5).find(z => z.mine);   // sei fuori dai primi 5: la tua posizione si vede lo stesso
    const chip = (at, on, x) => `<button type="button" class="ccp${on ? ' on' : ''}" ${at} aria-pressed="${on}">${x}</button>`;
    const arrow = z => z.up > 0 ? `<i class="cup" title="Era ${z.pos + z.up}°">▲${z.up}</i>` : z.up < 0 ? `<i class="cdn" title="Era ${z.pos + z.up}°">▼${-z.up}</i>` : '<i></i>';
    const line = z => `<li class="${z.mine ? 'me' : ''}"><b class="cps">${z.pos < 4 ? ['🥇', '🥈', '🥉'][z.pos - 1] : z.pos + '°'}</b>${arrow(z)}<s style="background:${T.k === 'rel' ? rcol(z.id) : pcol(z.o)}"></s><span>${esc(z.n)}${T.k === 'citta' ? `<small>${esc(G.names[z.o])}${allyMark(z.o)}</small>` : T.k === 're' && (z.v || z.now) ? `<small>${esc(G.names[z.o])}${z.now ? ' · regna adesso' : ''}</small>` : T.k === 'stati' ? allyMark(z.o) : ''}</span><em>${z.v || '<span title="Il numero lo sa solo lui">🔒</span>'}</em></li>`;
    $('storyTitle').textContent = '🏆 Classifiche'; $('storyTitle').hidden = !!G.story;
    $('storyBody').innerHTML = bookTabs('clas') + `<div class="clas"><div class="tabs five" role="tablist" style="grid-template-columns:repeat(${Ts.length},1fr)">${Ts.map(t => `<button type="button" role="tab" data-ctab="${t.k}" aria-selected="${t === T}"><b>${t.ico}</b>${t.name}</button>`).join('')}</div>` +
      `<div class="ccs">${T.L.map(m => chip(`data-cvoce="${m.k}"`, m === M, m.ico + ' ' + m.name)).join('')}</div>` +
      (L.length ? `<ol>${L.map(line).join('')}${best ? '<li class="dots" aria-hidden="true">⋯</li>' + line(best) : ''}</ol>` : `<p class="cno">${A.length ? 'Qui non c’è ancora niente di tuo.' : M.empty || T.empty || 'Non c’è ancora niente da mettere in classifica.'}</p>`) +
      `<div class="ccs flt">${who < 0 ? '' : chip('data-cmie="0"', !clas.mie, T.all) + chip('data-cmie="1"', clas.mie, T.all === 'Tutte' ? 'Solo le mie' : 'Solo i miei')}${F.length > 5 ? chip('data-ctutta', clas.tutta, clas.tutta ? 'Solo i primi 5' : 'Tutta la lista (' + F.length + ')') : ''}</div>` +
      (L.some(z => !z.v) ? '<p class="cno">🔒 La posizione la vedono tutti, il numero solo il padrone e i suoi alleati.</p>' : '') + '</div>';
    $('story').hidden = false; DM.announce.hush();
    if (!keep) { $('story').querySelector('.sheet').scrollTop = 0; const x = $('story').querySelector('[data-storyx]'); if (x) x.focus(); }
  }
  DM.openClas = openClas;
  // i tocchi nella finestra; true se era per le classifiche
  function clasClick(e) {
    const b = e.target.closest('[data-book],[data-ctab],[data-cvoce],[data-cmie],[data-ctutta]'), d = b && b.dataset;
    if (!b) return false;
    if (d.book === 'storia') { clas.show = false; openStory(); return true; }
    if (d.ctab) clas.tab = d.ctab;
    if (d.cvoce) clas.voce[clas.tab] = d.cvoce;
    if (d.cmie) clas.mie = d.cmie === '1';
    if ('ctutta' in d) clas.tutta = !clas.tutta;
    openClas(!d.book);
    return true;
  }
  // i filtri della Storia e le tendine degli anni: valgono finché si guarda la stessa partita
  const book = { id: '', cats: new Set(), who: -1, open: new Map() };
  // un anno è aperto? Se non l'hai toccato: coi filtri accesi sono aperti tutti, se no solo l'ultimo
  const yearOpen = (y, Y) => book.open.has(y) ? book.open.get(y) : book.cats.size > 0 || book.who >= 0 || y === Y[Y.length - 1].y;
  // i nomi degli stati col loro colore
  function storyHi(text) {
    const L = G.names.map((n, o) => [esc(n), o]).filter(z => z[0]).sort((a, b) => b[0].length - a[0].length);
    const re = new RegExp('(^|[^\\p{L}\\d])(' + L.map(z => z[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}\\d])', 'gu');
    return esc(text).replace(re, (m, a, n) => `${a}<b style="color:${pcol(L.find(z => z[0] === n)[1])}">${n}</b>`);
  }
  function storyBookHTML() {
    const id = [G.seed, G.np, G.nid || 0].join(':');
    if (book.id !== id) { book.id = id; book.cats.clear(); book.who = -1; book.open.clear(); }
    const B = DM.storyBook(G), on = B.cats.filter(c => book.cats.has(c.k)).map(c => c.k), who = B.states.includes(book.who) ? book.who : -1, Y = DM.storyFilter(B.years, on, who);
    if (!B.years.length) return '<p class="sub">La storia comincia quando comincia la partita.</p>';
    const chip = (at, sel, x) => `<button type="button" class="ccp${sel ? ' on' : ''}" ${at} aria-pressed="${sel}">${x}</button>`, all = Y.length > 0 && Y.every(y => yearOpen(y.y, Y));
    return (B.cats.length > 1 || B.states.length > 1 ? `<div class="bookbar"><div class="ccs">${chip('data-bcat=""', !on.length, 'Tutto')}${B.cats.map(c => chip(`data-bcat="${c.k}"`, on.includes(c.k), `${c.ico} ${c.name} <small>${c.n}</small>`)).join('')}</div></div><div class="bookrow">` +
      `${B.states.length > 1 ? `<select id="bookWho" aria-label="Di quale stato"><option value="-1">Tutti gli stati</option>${B.states.map(o => `<option value="${o}"${o === who ? ' selected' : ''}>Solo ${esc(G.names[o])}</option>`).join('')}</select>` : ''}` +
      `${Y.length > 1 ? `<button type="button" data-ball="${all ? 0 : 1}">${all ? 'Chiudi tutti' : 'Apri tutti'}</button>` : ''}</div>` : '') +
      (Y.length ? Y.map(y => `<details class="anno" data-y="${y.y}"${yearOpen(y.y, Y) ? ' open' : ''}><summary><b>Anno ${y.y}</b><small>${y.to > y.from ? 'giri ' + y.from + '-' + y.to : 'giro ' + y.from} · ${y.n === 1 ? '1 fatto' : y.n + ' fatti'}</small></summary>` +
        y.days.map(d => (d.gap ? `<p class="gap">${esc(d.gap)}</p>` : '') + `<h4>${d.date}<small>giro ${d.r}</small></h4><ul>${d.items.map(z => `<li><i aria-hidden="true">${z.ico}</i><p>${storyHi(z.text)}</p></li>`).join('')}</ul>`).join('') + '</details>').join('')
        : '<p class="cno">Con questi filtri non c’è ancora niente da raccontare.</p>');
  }
  // i tocchi sui filtri e sulle tendine; true se era per loro
  function bookClick(e) {
    const s = e.target.closest('details.anno[data-y] > summary');
    if (s) { book.open.set(+s.parentNode.dataset.y, !s.parentNode.open); const a = $('storyBody').querySelector('[data-ball]'); if (a) setTimeout(() => { const D = [...$('storyBody').querySelectorAll('.anno[data-y]')], all = D.every(d => d.open); a.dataset.ball = all ? 0 : 1; a.textContent = all ? 'Chiudi tutti' : 'Apri tutti'; }, 0); return true; }
    const b = e.target.closest('[data-bcat],[data-ball]');
    if (!b) return false;
    const d = b.dataset;
    if ('ball' in d) $('storyBody').querySelectorAll('.anno[data-y]').forEach(x => book.open.set(+x.dataset.y, d.ball === '1'));
    else { book.open.clear(); if (!d.bcat) book.cats.clear(); else if (!book.cats.delete(d.bcat)) book.cats.add(d.bcat); }
    openStory(true);
    const f = $('storyBody').querySelector('ball' in d ? '[data-ball]' : `[data-bcat="${d.bcat}"]`); if (f) f.focus({ preventScroll: true });
    return true;
  }
  document.addEventListener('change', e => { if (e.target.id !== 'bookWho') return; book.who = +e.target.value; book.open.clear(); openStory(true); $('bookWho').focus({ preventScroll: true }); });
  function openStory(keep) {
    if (!G || !G.story || !DM.storyText) return;
    if (!keep) { storyEdit = -1; storyMsg = ''; }
    $('storyTitle').textContent = '📜 La storia'; $('storyTitle').hidden = clasOn();
    $('storyBody').innerHTML = bookTabs('storia') + storyBookHTML() + storyNamesUI() + (storyMsg ? `<p class="msg">${esc(storyMsg)}</p>` : '') +
      '<p class="sub">Dai un nome al tuo stato e alle tue città (nella Capitale, sotto «Altro»): la storia userà i tuoi nomi.</p>';
    $('story').hidden = false; DM.announce.hush();
    const inp = $('storyNameIn');
    if (inp) { inp.focus(); inp.select(); return; }
    if (!keep) { const x = $('story').querySelector('[data-storyx]'); if (x) x.focus(); }
  }
  DM.openStory = openStory;
  function storySend(b) {
    const [i, o] = b.dataset.storysend.split(':').map(Number), inp = $('storyNameIn');
    storyMsg = DM.storyAskName(G, o, i, inp ? inp.value : '');
    storyEdit = -1;
    seenNews();
    openStory(true);
    render();
  }
  document.addEventListener('click', e => {
    const st = $('story');
    if (!st || st.hidden || clasClick(e) || bookClick(e)) return;
    const ed = e.target.closest('[data-storyname]'), sd = e.target.closest('[data-storysend]');
    if (ed) { storyEdit = +ed.dataset.storyname; storyMsg = ''; openStory(true); return; }
    if (sd) { storySend(sd); return; }
    if (e.target.closest('[data-storyx]') || e.target === st) st.hidden = true;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'storyNameIn') { const b = $('story').querySelector('[data-storysend]'); if (b) { e.preventDefault(); storySend(b); } } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('story') && !$('story').hidden) $('story').hidden = true; });

  // ---------- Barra dei comandi ----------
  function endTurn(byBot) {
    if (G.phase !== 'play' || ui.rolling || (botNow() && !byBot) || waitNet()) return Promise.resolve();
    resetModes();
    ui.sel = null; ui.selB = null; ui.group = null; ui.gshoot = false; ui.gLast = null;
    begin('turn');
    ui.msg = (DM.endTurn(G) || '') + turnNote();
    DM.FX.quick = false;
    if (DM.isBot(G, G.p)) focusBotHome(); else focus();
    return draw();
  }

  // ⏱️ online: il tempo è scaduto, il turno passa (le mosse fatte restano); false se ora non si può (un dado che gira…)
  DM.netEndTurn = () => {
    if (!G || !online() || G.p !== DM.Online.seat || G.phase !== 'play' || ui.rolling || botNow() || waitNet()) return false;
    const p0 = G.p, r0 = G.round, dep = G.bat && G.bat.dep && DM.battleDeployTimeUp ? DM.battleDeployTimeUp(G) : '';   // 🧪 schieramento: prima si schiera da solo
    endTurn();
    if (dep) ui.msg = '⏱️ Tempo scaduto: ' + dep + '. ' + (ui.msg || '');
    return G.p !== p0 || G.round !== r0 || G.phase !== 'play';
  };

  // ---------- Bot: giocano da soli, un'azione alla volta, con le animazioni ----------
  let botSeq = 0, botBusy = false;
  // tutti i giocatori sono bot: si guarda la partita (e si può mettere in pausa)
  function allBots() { return !!G && !!G.bots && Array.from({ length: G.np }, (_, i) => i).every(i => G.bots[i]); }
  // in pausa: tocco su una truppa o un edificio di chiunque (ripetendo il tocco si passa al prossimo nello stesso punto)
  function look(x, y) {
    const us = G.units.filter(u => (!u.carried || DM.riding(G, u)) && Math.hypot(u.x - x, u.y - y) < G.tapR && !(DM.hiddenFrom && DM.hiddenFrom(G, u, viewer()))).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    const ss = DM.siteNear(G, x, y);
    const all = us.map(u => ['u', u]).concat(ss.map(z => ['s', z]));
    if (!all.length) { ui.sel = null; ui.selB = null; render(); return; }
    const cur = all.findIndex(([k, o]) => (k === 'u' ? ui.sel : ui.selB) === o);
    const [k, o] = all[(cur + 1) % all.length];
    ui.sel = k === 'u' ? o : null; ui.selB = k === 's' ? o : null;
    DM.Sfx.play('select');
    render();
  }
  function botNow() { return !!G && DM.isBot(G, G.p) && netMine(G.p) && ['kit', 'cap', 'play'].includes(G.phase) && DM.alive(G).length > 1; }
  // online: tocca a un altro telefono (persona o bot del capo)
  function waitNet() { return !!G && online() && !netMine(G.p) && ['kit', 'cap', 'play'].includes(G.phase); }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function whilePaused(live) { while (ui.paused && allBots() && live()) await sleep(120); }
  const pause = () => ui.botFast ? 40 : 420;
  function focusBotHome() { const c = DM.capitalOf(G, G.p); if (c) focus(c.x, c.y); }
  // porta sullo schermo il punto dell'azione, se è fuori dalla parte libera
  function showSpot([x, y]) {
    const v = $('vp').getBoundingClientRect(), c = $('c').getBoundingClientRect(), px = c.left + x * ui.Z, py = c.top + y * ui.Z;
    if (px < v.left + 30 || px > v.right - 70 || py < v.top + 90 || py > v.top + v.height * .55) focus(x, y);
  }
  // 👑 Regni: un bot assedia una persona (o si difende da lei): lo zoom si apre da solo sulla città, e alla fine si richiude.
  // Chi lo chiude col dito non se lo vede riaprire in quel turno; con «Più veloce» si resta sulla mappa
  let watch = null;
  function siegeWatch(a) {
    const X = a && a.x && a.x.siege !== undefined ? a.x : null;
    if (!DM.zoomWatch || !DM.zoomState) return false;
    if (watch && watch.mine && !DM.zoomState().on) watch = { off: true };   // l'ha chiuso chi gioca
    if (!X || ui.botFast || !a.at || !localHumans().some(i => X.side.includes(i)) || (watch && watch.off)) { siegeWatchEnd(); return false; }
    if (watch && watch.mine && watch.c !== X.siege) { DM.zoomClose(true); watch = null; }
    const mine = DM.zoomWatch(a.at[0], a.at[1], a.msg);
    watch = { mine: mine || !!(watch && watch.mine), c: X.siege };
    return true;
  }
  function siegeWatchEnd() { if (watch && watch.mine) { if (DM.zoomState().on) DM.zoomClose(true); watch = null; } }
  function maybeBot() {
    if (!botNow() || botBusy || $('game').hidden) return;
    botBusy = true;
    const my = ++botSeq, live = () => my === botSeq && !!G && !$('game').hidden;
    DM.FX.quick = !!ui.botFast;
    (async () => {
      try {
        await sleep(ui.botFast ? 120 : 650);
        while (live() && botNow() && G.phase !== 'play') {   // preparazione: kit e Capitale
          await whilePaused(live);
          begin('act');
          const r = DM.botSetup(G);
          ui.msg = r ? r.msg : '';
          if (r && r.at) { pend.kind = 'act'; focus(r.at[0], r.at[1]); }
          await draw(); await sleep(pause() * 2);
        }
        if (live() && botNow()) {
          const it = G.tut ? [][Symbol.iterator]() : DM.botTurn(G);   // nel tutorial il nemico sta fermo
          while (live()) {
            await whilePaused(live);
            if (!live()) break;
            const before = DM.FX.snap(G, 'act');
            const r = it.next();
            if (r.done) break;
            const a = r.value;
            ui.msg = a.msg; ui.sel = null; ui.selB = null;
            const sg = siegeWatch(a);
            if (a.at && !ui.botFast && !sg && seenSpot(a.at)) showSpot(a.at);   // 🧪 Battaglia: la mappa non va dove chi guarda non vede
            await DM.FX.react(G, a.kind, before, a.x, render, a.msg);
            await sleep(sg ? pause() * 2 + 300 : pause());   // (l'assedio si guarda con calma)
          }
          siegeWatchEnd(); watch = null;
          await whilePaused(live);
          if (live() && botNow()) { await endTurn(true); await sleep(pause()); }
        }
      } catch (e) {
        ui.msg = 'Il bot si è bloccato: ' + e.message;
        if (live() && G.phase === 'play') await endTurn(true);   // per non fermare la partita
      } finally {
        siegeWatchEnd(); watch = null;
        if (my === botSeq) { botBusy = false; DM.FX.quick = false; }
      }
      if (live()) { render(); maybeBot(); }
    })();
  }
  DM.botRunning = () => botBusy;
  // 🧪 Battaglia: chi guarda vede quel punto? (fuori dall'ombra; durante lo schieramento la zona degli altri non si guarda)
  function seenSpot(at) {
    if (!G.bat) return true;
    if (G.bat.dep) return false;
    const C = DM.BATTLE_FOG_CELL, W = Math.ceil(DM.W / C), F = DM.battleFog(G, viewer());
    return !!F[Math.floor(at[1] / C) * W + Math.floor(at[0] / C)];
  }
  function undo() {
    begin('undo');
    if (ui.group && ui.gLast) { ui.msg = DM.groupUndo(G, ui.gLast); ui.gLast = null; draw(); return; }   // 🧪 Battaglia: annulla la mossa di tutto il gruppo
    ui.msg = DM.undoMove(G, ui.sel);
    draw();
  }
  function army() {
    if (G.phase !== 'play') return;
    if (ui.mode === 'army') {
      if (ui.pick.length >= 2) {
        begin('army');
        const r = DM.formArmy(G, ui.pick);
        ui.msg = r.err || r.msg;
        if (!r.err) ui.sel = ui.pick[0];
      } else ui.msg = 'Formazione annullata (servono almeno 2 truppe).';
      ui.mode = ''; ui.pick = [];
    } else if (ui.mode) ui.msg = 'Finisci prima l’azione in corso.';
    else { resetModes(); ui.mode = 'army'; ui.sel = null; ui.selB = null; ui.msg = 'Tocca la prima truppa dell’esercito (le altre entro 1 cm).'; }
    draw();
  }
  function shoot() {
    if (G.phase !== 'play') return;
    if (ui.mode === 'shoot') { ui.mode = ''; ui.msg = 'Sparo annullato.'; }
    else if (ui.mode) ui.msg = 'Finisci prima l’azione in corso.';
    else { const err = DM.shootError(G, ui.sel); if (err) ui.msg = err; else { ui.mode = 'shoot'; ui.msg = 'Tocca il bersaglio nemico (truppa, edificio o ponte).'; } }
    draw();
  }
  function cede() {
    if (G.phase !== 'play') return;
    if (ui.mode === 'cede') {
      if (ui.cede.pts.length < 2) ui.msg = 'Servono almeno 2 punti.';
      else { ui.mode = 'cedeside'; ui.msg = 'Tocca un punto del tuo territorio, dal lato che vuoi cedere.'; }
    } else if (ui.mode === 'cedeside' || ui.mode === 'cedeto') { resetModes(); ui.msg = 'Cessione annullata.'; }
    else if (ui.mode) ui.msg = 'Finisci prima l’azione in corso.';
    else { resetModes(); ui.mode = 'cede'; ui.cede = { pts: [] }; ui.sel = null; ui.selB = null; ui.msg = 'Tocca i punti della linea di cessione, poi premi "Conferma linea".'; $('oR').checked = true; }
    draw();
  }
  // Zoom tenendo fermo il punto (px, py) dello schermo (di solito il centro, oppure tra le due dita)
  function zoomAt(f, px, py) {
    const v = $('vp'), r = v.getBoundingClientRect(), c = $('c').getBoundingClientRect();
    if (px === undefined) { px = r.left + v.clientWidth / 2; py = r.top + v.clientHeight * .45; }
    const mx = (px - c.left) / ui.Z, my = (py - c.top) / ui.Z;   // punto della mappa sotto le dita (cm)
    ui.Z = Math.min(MAXZ, Math.max(minZoom(), ui.Z * f));
    render();
    const c2 = $('c').getBoundingClientRect();
    v.scrollLeft += (c2.left + mx * ui.Z) - px; v.scrollTop += (c2.top + my * ui.Z) - py;
  }
  const zoom = f => zoomAt(f);
  // più piccolo: tutta la mappa sullo schermo; all'inizio: la mappa riempie lo schermo
  // spazio libero (senza la barra in alto, i comandi e i margini)
  const free = () => { const v = $('vp'), st = getComputedStyle($('vpin')), px = k => parseFloat(st[k]) || 0;
    return [v.clientWidth - px('paddingLeft') - px('paddingRight'), v.clientHeight - px('paddingTop') - px('paddingBottom')]; };
  const MAXZ = 96;    // ingrandimento massimo (pixel per cm)
  // sullo schermo al massimo 4 fogli A4 di mappa (60 × 42 cm = 2520 cm²): le mappe più grandi degli scenari si guardano scorrendo
  const VW = () => Math.min(DM.W, 60), VH = () => Math.min(DM.H, 42), SHEETS4 = 60 * 42;
  const shown = Z => { const v = $('vp'); return Math.min(v.clientWidth / Z, DM.W) * Math.min(v.clientHeight / Z, DM.H); };   // cm² di mappa sullo schermo
  const fourSheets = Z => { if (shown(Z) <= SHEETS4 + 1e-6) return Z; let a = Z, b = MAXZ; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (shown(m) > SHEETS4) a = m; else b = m; } return b; };
  const fitZoom = () => { const [w, h] = free(); return Math.max(3, Math.min(w / VW(), h / VH(), MAXZ)); };
  // il massimo che si può rimpicciolire: tutta la mappa grande quanto lo schermo, non più piccola (e mai più di 4 fogli)
  const minZoom = () => { const v = $('vp'); return fourSheets(Math.max(fitZoom(), Math.min(MAXZ, v.clientWidth / VW(), v.clientHeight / VH()))); };
  const coverZoom = () => { const v = $('vp'); return Math.max(minZoom(), Math.min(MAXZ, Math.max(v.clientWidth / VW(), v.clientHeight / VH()))); };
  // porta la Capitale (o il punto x, y) un po' sopra il centro, dove non c'è il riquadro in basso
  function focus(x, y) {
    const c = x === undefined ? G.phase === 'play' && DM.capitalOf(G, G.p) : { x, y }, v = $('vp');
    if (!c) return;
    const cv = $('c'), ox = cv.offsetLeft, oy = cv.offsetTop;
    v.scrollLeft = ox + c.x * ui.Z - v.clientWidth / 2; v.scrollTop = oy + c.y * ui.Z - v.clientHeight * .4;
  }
  DM.focusMap = focus;
  // la "telecamera" per le animazioni delle carte: si sposta sull'evento (o mostra tutta la mappa) e poi torna dov'era
  DM.camera = {
    save: () => { const v = $('vp'); return { Z: ui.Z, l: v.scrollLeft, t: v.scrollTop }; },
    all() { ui.Z = minZoom(); render(); focus(DM.W / 2, DM.H / 2); },
    at(x, y, Z) { ui.Z = Math.min(MAXZ, Math.max(ui.Z, Z || ui.Z)); render(); focus(x, y); },
    restore(s) { ui.Z = s.Z; render(); const v = $('vp'); v.scrollLeft = s.l; v.scrollTop = s.t; }
  };

  // Due dita: si allarga e si stringe la mappa (durante il gesto si ingrandisce l'immagine, alla fine si ridisegna)
  function pinch() {
    const v = $('vp'), cv = $('c');
    let p0 = null;
    const mid = t => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    v.addEventListener('touchstart', e => {
      if (e.touches.length !== 2) return;
      const r = cv.getBoundingClientRect(), m = mid(e.touches);
      p0 = { d: dist(e.touches), m, ox: m[0] - r.left, oy: m[1] - r.top, s: 1 };
      cv.style.transformOrigin = p0.ox + 'px ' + p0.oy + 'px';
    }, { passive: true });
    v.addEventListener('touchmove', e => {
      if (!p0 || e.touches.length !== 2) return;
      e.preventDefault();
      const lo = minZoom() / ui.Z, hi = MAXZ / ui.Z;
      p0.s = Math.min(hi, Math.max(lo, dist(e.touches) / p0.d));
      cv.style.transform = `scale(${p0.s})`;
    }, { passive: false });
    const end = e => {
      if (!p0 || e.touches.length >= 2) return;
      const s = p0.s, m = p0.m; p0 = null;
      cv.style.transform = ''; cv.style.transformOrigin = '';
      if (Math.abs(s - 1) > .02) zoomAt(s, m[0], m[1]);
    };
    v.addEventListener('touchend', end); v.addEventListener('touchcancel', end);
    // computer: si tiene premuto il tasto sinistro e si trascina la mappa (un trascinamento non conta come clic)
    let drag = null;
    v.addEventListener('pointerdown', e => {
      ui.dragged = 0;   // un nuovo clic: quello di prima non era un trascinamento
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, l: v.scrollLeft, t: v.scrollTop, moved: false, id: e.pointerId };
    });
    v.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      if (!drag.moved) { drag.moved = true; v.classList.add('dragging'); try { v.setPointerCapture(e.pointerId); } catch (er) { /* niente */ } }
      v.scrollLeft = drag.l - dx; v.scrollTop = drag.t - dy;
    });
    const stop = e => {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      if (drag.moved) { v.classList.remove('dragging'); ui.dragged = Date.now(); }
      drag = null;
    };
    v.addEventListener('pointerup', stop); v.addEventListener('pointercancel', stop);
    // computer: la rotellina ingrandisce e rimpicciolisce (per spostarsi si trascina la mappa)
    v.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY; zoomAt(Math.exp(-Math.max(-200, Math.min(200, d)) / 300), e.clientX, e.clientY); }, { passive: false });
  }

  // ---------- Tendina: Banco, Vista, Partita, Aiuto ----------
  function openSide(tab) {
    const d = $('side');
    d.hidden = false;
    showTab(tab || d.dataset.tab || 'ecoP');
    const t = d.querySelector('[aria-selected="true"]'); if (t) t.focus();
  }
  function closeSide() { $('side').hidden = true; if ($('shopQ').value) { $('shopQ').value = ''; shopFind(); } }
  function showTab(tab) {
    $('side').dataset.tab = tab;
    document.querySelectorAll('#side [data-tab]').forEach(b => { b.setAttribute('aria-selected', String(b.dataset.tab === tab)); });
    document.querySelectorAll('#side .tab').forEach(p => { p.hidden = p.id !== tab; });
  }
  DM.openSide = openSide;

  // ---------- Salvataggi: la partita sta in uno dei 3 posti (vedi menu.js) ----------
  let lastAuto = '';
  function autosave() {
    if (!ui.slot || G.phase === 'num' || G.map.custom) return;
    const text = DM.serialize(G);
    if (text === lastAuto) return;
    lastAuto = text;
    ui.autoOk = DM.Slots.put(ui.slot, text);
    if (!ui.autoOk && DM.Film) { DM.Film.clear(); ui.autoOk = DM.Slots.put(ui.slot, text); }   // telefono pieno: prima la partita, poi il film
    DM.MiniMap.shot(G, ui.slot);
  }
  // ---------- la schermata finale (js/finale.js) ----------
  const filmSlot = () => online() ? 'online' : ui.slot;
  function openFinale(sound) {
    if (!DM.Finale || !G || G.phase !== 'over') return;
    const n = G.zb ? DM.wavesSurvived(G) : 0, H = G.bat && G.bat.hist && DM.histOf(G);
    DM.Finale.open(G, { slot: filmSlot(), sound, menu: ACT.tomenu, storia: G.story ? () => openStory() : null, classifiche: clasOn() ? () => openClas() : null, real: H ? H.real : '',
      extra: G.zb ? `Hai superato ${n} ${n === 1 ? 'ondata' : 'ondate'}` + (ui.newRecord ? ' · 🏅 nuovo record!' : '') : '' });
  }
  // la partita è appena finita: si aspetta la fine delle animazioni (la Capitale che esplode), poi si fa festa. Nel tutorial parla il Generale
  function party(sound) {
    const H = G;
    if (!DM.Finale || H.tut) { if (DM.Sfx) DM.Sfx.play(sound); return; }
    const go = () => { if (G !== H || $('game').hidden || DM.Finale.shown) return; if (DM.FX.busy) setTimeout(go, 200); else openFinale(sound); };
    setTimeout(go, 1100);
  }
  function savesPanel() {
    if (online()) { $('saveT').innerHTML = goalBox() + '<small>Partita online: per ora non si salva nel telefono.</small>' + row(btn('download', 'Scarica file')); return; }
    $('saveT').innerHTML = goalBox() + (ui.slot && ui.autoOk !== false ? '<small>La partita si salva da sola in questo telefono a ogni mossa. Dal Menu la ritrovi in "Gioca → Locale".</small>' : '<small class="warn">Qui il salvataggio automatico non funziona: usa "Scarica file".</small>') +
      row(btn('download', 'Scarica file') + '<label class="file">Apri file<input type="file" id="openfile" accept=".json,application/json"></label>');
  }
  function loadText(text, msg) {
    try {
      const H = DM.deserialize(text);
      DM.playGame(H, ui.slot);
      ui.msg = msg; lastAuto = ''; draw();
    } catch (e) { ui.msg = 'Non riesco a caricare: ' + e.message; draw(); }
  }

  // Mostra la schermata di gioco con la partita H, salvata nel posto "slot"
  DM.playGame = function (H, slot) {
    botSeq++; botBusy = false; DM.FX.quick = false;
    DM.FX.stopAll(); if (DM.Finale) DM.Finale.close();
    G = DM.game = H;
    DM.useSize(G.map);   // la misura della mappa di questa partita
    if (DM.announce) DM.announce.clear();   // gli avvisi della partita di prima non servono più
    DM.applyLook(G);   // colore scelto in Personalizza
    Object.assign(ui, { sel: null, selB: null, msg: '', slot: slot || null, autoOk: undefined, paused: false, wonShown: H.phase === 'over' });
    resetModes();
    lastAuto = '';
    asked.clear(); newsSeen = H.newsId || 0; ui.allyLeave = false;
    $('menu').hidden = true; $('game').hidden = false; closeSide(); $('roadP').hidden = true;
    document.body.classList.add('ingame');
    if (DM.Music) DM.Music.setScene('game');
    ui.Z = coverZoom();
    draw(); focus();
  };
  DM.leaveGame = function () {
    if (DM.Tutorial) DM.Tutorial.stop(); botSeq++; botBusy = false; DM.FX.quick = false; DM.FX.stopAll(); if (DM.Finale) DM.Finale.close(); if (G) { autosave(); DM.MiniMap.shot(G, ui.slot, true); }
    if (online()) { DM.Online.leave(true); DM.Online.status = ''; }
  };
  // online: arriva la partita dopo la mossa di un altro telefono. Le animazioni nascono dal confronto con la partita di prima.
  DM.netLoad = function (H, msg, cards) {
    if (!G) return;
    if (DM.FX.busy) DM.FX.skip();
    const turn = H.p !== G.p || H.round !== G.round, kind = turn ? 'turn' : 'act';
    const before = DM.FX.snap(G, kind), shown = (G.cardsShown || []).concat(cards || []);
    // i sottomarini nascosti a me: niente animazione (non si deve vedere dove vanno)
    const me = DM.Online.seat;
    H.units.forEach(u => { if (DM.hiddenFrom && DM.hiddenFrom(H, u, me)) { const b = before.units.get(u.id); if (b) Object.assign(b, { x: u.x, y: u.y, hp: u.hp, carried: u.carried }); else before.units.set(u.id, { ref: u, x: u.x, y: u.y, hp: u.hp, carried: u.carried, g: u.g, o: u.o, s: u.s }); } });
    const sel = ui.sel && ui.sel.id, selB = ui.selB && ui.selB.id;
    G = DM.game = H;
    DM.useSize(G.map);
    G.cardsShown = shown;
    DM.applyLook(G);
    if (turn) { resetModes(); ui.sel = null; ui.selB = null; } else { ui.sel = sel ? DM.unitById(G, sel) || null : null; ui.selB = selB ? DM.siteById(G, selB) || null : null; }
    ui.msg = (msg || '') + (turn ? turnNote() : '');
    if (turn && netMine(G.p) && !DM.isBot(G, G.p) && ['kit', 'cap', 'play'].includes(G.phase)) {   // tocca a me!
      DM.announce({ key: 'turno', now: true, icon: '🔔', ms: 2600, text: '<b>Tocca a te!</b>' + (G.phase === 'kit' ? ' Scegli il kit.' : G.phase === 'cap' ? ' Metti la tua Capitale.' : '') });
      if (DM.Sfx) DM.Sfx.play('secret');
      if (G.phase === 'play') focus();
    }
    pend = { kind, x: {}, before };
    return draw();
  };
  // online: la partita si è fermata (chi ha creato la stanza è uscito)
  DM.netEnded = function () {
    if (!G || $('game').hidden) { DM.showMenu('multi'); return; }
    DM.leaveGame(); DM.showMenu('multi');
  };

  DM.startUI = function () {
    // trofeo sbloccato: avviso in alto per qualche secondo (uno alla volta), con la fanfara
    const toasts = [];
    let toastOn = false;
    const nextToast = () => {
      if (toastOn || !toasts.length) return;
      const t = toasts.shift(), r = DM.REWARDS[t.prize];
      let el = $('toast');
      if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
      el.innerHTML = `<span class="big">🏆</span><div><b>Trofeo sbloccato: ${t.name}!</b><small>🎁 ${r.name}${t.prize2 ? ' + ' + DM.REWARDS[t.prize2].name : ''}${r.kind === 'soon' ? ' (in arrivo)' : r.kind === 'theme' ? ' · sceglila in 🎨 Personalizza' : ' · sceglilo in 🎨 Personalizza'}</small></div>`;
      el.hidden = false; toastOn = true;
      if (DM.Sfx) DM.Sfx.play('secret');
      setTimeout(() => { el.hidden = true; toastOn = false; setTimeout(nextToast, 250); }, 4200);
    };
    DM.Trophies.onUnlock(t => { toasts.push(t); nextToast(); });
    // colore aurora (premio Pioniere 2026): ogni secondo la mappa si ridisegna col colore nuovo (non durante le animazioni)
    setInterval(() => {
      if (!G || $('game').hidden || document.hidden || DM.FX.busy || !DM.hasAurora(G)) return;
      DM.applyLook(G);
      DM.draw($('c'), G, ui, view(), ui.Z); hud();
    }, 250);   // 4 volte al secondo: il battito della lava, il riflesso del ghiaccio, la luce del faro e del bunker
    $('spT').onclick = () => openRes();
    document.addEventListener('click', e => {
      const t = e.target.closest('#resSheet [data-res]'); if (t) { pickSpawn(t.dataset.res); return; }
      if (e.target.closest('#resSheet [data-res-close]')) openRes(false);
    });
    $('c').addEventListener('click', e => {
      if (ui.dragged && Date.now() - ui.dragged < 300) return;   // era un trascinamento della mappa
      if (!$('resSheet').hidden) { openRes(false); return; }   // un tocco sulla mappa chiude la Riserva
      const r = $('c').getBoundingClientRect();
      tap((e.clientX - r.left) / r.width * DM.W, (e.clientY - r.top) / r.height * DM.H);
    });
    // durante un'animazione che blocca (la bomba in volo, il dado…), un tocco la salta e basta
    document.addEventListener('click', e => {
      if (!DM.FX.busy || $('game').hidden || e.target.closest('[data-settings], #settings')) return;
      if (e.target.closest('#c')) return;   // sulla mappa ci pensa tap()
      DM.FX.skip(); e.stopPropagation(); e.preventDefault();
    }, true);
    document.addEventListener('click', onAction);
    document.addEventListener('keydown', e => { if (e.target.id === 'nameIn' && e.key === 'Enter') { e.preventDefault(); const b = document.querySelector('#info [data-act=nameok]'); if (b) b.click(); } });
    document.addEventListener('input', e => { if (e.target.id === 'shopQ') shopFind(); if (e.target.id === 'rtQ' && ui.rt && ui.selB) { ui.rt.q = e.target.value; $('rtGo').textContent = roadLabel(ui.selB, roadView(ui.selB)); } if (e.target.id === 'nameIn') ui.nameVal = e.target.value; if (e.target.id === 'cq') ui.cargoQty = Math.max(0, Math.floor(+e.target.value) || 0); if (e.target.id === 'mq') ui.moneyQty = Math.max(0, Math.floor(+e.target.value) || 0); });
    $('end').onclick = endTurn; $('undo').onclick = undo; $('ced').onclick = cede;
    $('zi').onclick = () => zoom(1.25); $('zo').onclick = () => zoom(.8);
    pinch();
    // tendina
    document.addEventListener('click', e => {
      const o = e.target.closest('[data-side]'); if (o) { openSide(o.dataset.side); return; }
      if (e.target.closest('[data-side-close]')) { closeSide(); return; }
      if (e.target.closest('[data-road-close]')) { $('roadP').hidden = true; return; }
      const t = e.target.closest('#side [data-tab]'); if (t) showTab(t.dataset.tab);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('side').hidden && $('settings').hidden) closeSide(); if (e.key === 'Escape') $('roadP').hidden = true; });
    // riquadro delle informazioni: si riduce e si allarga
    $('grip').onclick = () => { const m = $('sheet').classList.toggle('min'); $('grip').setAttribute('aria-expanded', String(!m)); };
    document.addEventListener('change', e => {
      if (e.target.id !== 'openfile' || !e.target.files[0]) return;
      if (!G) return;
      const r = new FileReader();
      r.onload = () => { ui.pendingFile = String(r.result); e.target.value = ''; draw(); };
      r.readAsText(e.target.files[0]);
    });
    ['oS', 'oG', 'oB', 'oR', 'oU'].forEach(i => { $(i).onchange = () => { if (i === 'oB' && !$('oB').checked) $('oR').checked = true; draw(); }; });
    $('vp').addEventListener('scroll', () => { if (G && !$('bubble').hidden) placeBubble(); }, { passive: true });
    let rt = 0;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!$('game').hidden) { ui.Z = Math.max(ui.Z, minZoom()); render(); } }, 150); });
  };
})(globalThis.DM = globalThis.DM || {});
