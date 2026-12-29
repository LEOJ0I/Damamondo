// Damamondo – menu iniziale: Gioca (Locale / Multiplayer), Regole; le 3 partite salvate nel telefono.
(function (DM) {
  'use strict';
  const $ = id => document.getElementById(id);
  const MAX = 3, KEY = 'damamondo-partite', OLD = 'damamondo-auto';

  // ---- le partite salvate (al massimo 3) ----
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };
  const read = () => { try { return JSON.parse(store.get(KEY) || '[]'); } catch (e) { return []; } };
  DM.Slots = {
    MAX,
    list: () => read().sort((a, b) => b.when - a.when),
    put(id, text) {
      const l = read(), s = l.find(z => z.id === id);
      if (s) { s.text = text; s.when = Date.now(); } else l.push({ id, when: Date.now(), text });
      return store.set(KEY, JSON.stringify(l));
    },
    create(text) {
      const l = read();
      if (l.length >= MAX) return null;
      const id = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
      return this.put(id, text) ? id : null;
    },
    remove(id) { store.set(KEY, JSON.stringify(read().filter(z => z.id !== id))); DM.MiniMap.drop(id); if (DM.Film) DM.Film.drop(id); }
  };
  // la partita salvata dalla versione precedente diventa la prima delle 3
  if (store.get(KEY) === null && store.get(OLD)) { DM.Slots.create(store.get(OLD)); }

  // ---- mappe segrete trovate (obiettivo "Esploratore") ----
  const SKEY = 'damamondo-segreti';
  DM.Secrets = {
    list: () => { try { const l = JSON.parse(store.get(SKEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
    // segna la mappa come trovata; restituisce true se è la prima volta
    found(id) { const l = this.list(); if (l.includes(id)) return false; l.push(id); store.set(SKEY, JSON.stringify(l)); return true; },
    medal: n => n >= DM.SECRETS.length ? '🥇' : n >= 7 ? '🥈' : n >= 3 ? '🥉' : '',
    // trovate tutte le 14: si sblocca la mappa originale (numero 6)
    allFound() { const l = this.list(); return DM.SECRETS.every(z => l.includes(z.id)); },
    // trovata la mappa originale: premi sbloccati (sigla epica e capitale dorata)
    hasOrig() { return this.list().includes('originale'); }
  };

  const when = t => new Date(t).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const b = (m, label, cls, arg) => `<button type="button" class="big${cls ? ' ' + cls : ''}" data-m="${m}"${arg !== undefined ? ` data-arg="${arg}"` : ''}>${label}</button>`;
  const title = '<h1 class="title">DAMAMONDO</h1>';
  // la stella dell'icona sopra il titolo (prima schermata e Gioca)
  const brand = '<div class="brand"><svg viewBox="0 0 100 96" aria-hidden="true"><defs><linearGradient id="oroS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#f6c432"/><stop offset="1" stop-color="#b97b0c"/></linearGradient></defs>' +
    '<path d="M50 8 61.3 34.5 90 37.1 68.3 56 74.7 84.1 50 69.3 25.3 84.1 31.7 56 10 37.1 38.7 34.5Z" fill="url(#oroS)" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/></svg>' + title + '</div>';
  // pulsante grande con l'icona e una riga che spiega
  const rich = (m, ico, label, sub, cls) => b(m, `<i aria-hidden="true">${ico}</i> <span>${label}<small>${sub}</small></span>`, 'rich' + (cls ? ' ' + cls : ''));
  // le modalità e le epoche: l'icona sopra, il nome sotto
  const icoOver = t => t.replace(/^(\p{Extended_Pictographic}\S*) /u, '<i aria-hidden="true">$1</i> ');
  let msg = '', np = 2, asking = null, mode = 'normale', zlvl = 'normale', regni = false;   // mode: l'epoca (normale, antica, medioevo, polvere) o zombie, scenario, classico; regni: 🧪 👑 Regni
  const EPOCHS = ['normale', 'antica', 'medioevo', 'polvere'];
  const EPOCH_NAMES = [['normale', '🏙️ Moderna'], ['antica', '🏛️ Antichità'], ['medioevo', '🏰 Medioevo'], ['polvere', '💥 Polvere da sparo']];
  const modeDesc = mode => (mode === 'classico' ? '<small class="sub">Damamondo com’era prima dei biomi speciali e delle miniere: solo Pianura, Mare, Fiumi, Montagna e Alta montagna. Le regole sono nel menu Regole.</small>' :
    mode === 'scenario' ? '<small class="sub">Torni in un posto e in un giorno veri del passato: scegli uno stato, gli altri sono bot. Città, truppe, miniere e strade sono già dove erano davvero. Ogni giro sono 3 mesi: le invenzioni (sottomarini, aerei, carri armati…) arrivano nel negozio quando arriva la loro data. Negli scenari antichi e medievali non ci sono invenzioni: arrivano invece le notizie della storia vera.</small>' :
    mode === 'antica' ? '<small class="sub">Niente cose moderne: Spadaccini, Arcieri, Legionari (con lo scudo), Cavalieri, Elefanti e Catapulte; sul mare Triremi e Navi da carico; il Carro è tirato dai buoi. C’è il legno al posto del piombo, e la pietra per muri, ponti, strade e massi delle Catapulte. Le Bombe sono Frecce infuocate, la Superbomba è il Fulmine di Giove. In Montagna e Tundra chi tira da lontano (Arcieri e Catapulte) ha la gittata doppia, in Alta montagna ×2,5.</small>' :
    mode === 'polvere' ? '<small class="sub">Dal 1600 al 1850. Moschettieri, Granatieri, Ussari, Cannoni e la Mongolfiera (fa tirare più lontano e scopre i tesori); sul mare Fregate (vanno all’arrembaggio), Vascelli di linea e Galeoni. Sulla mappa ci sono 5 tesori nascosti. La Capitale è la Reggia; le Bombe sono Razzi, la Superbomba è la Polveriera.</small>' :
    mode === 'medioevo' ? '<small class="sub">Con la magia. Niente cose moderne: Fanti, Balestrieri, Cavalieri in armatura, Trabucchi, Arieti, Maghi (curano e comandano il Drago) e il Drago, uno per giocatore, che si compra nella sua Tana; sul mare Drakkar (vanno anche nei fiumi) e Cocche; il Carro è tirato dai cavalli. Materiali come nell’Antichità. Le Bombe sono Piogge di fuoco, la Superbomba è la Pioggia di meteore.</small>' :
    mode === 'zombie' ? '<small class="sub">Sei solo con il kit Sopravvissuto: dalle tane escono ondate di zombi sempre più forti. Si compra solo con i soldi, e ogni zombi ucciso ne vale un po’. Un Soldato ucciso diventa Zombi, un Carrarmato diventa Gigante! Ogni 10 ondate arriva il Boss. La Capitale è unica (niente Città, solo Accampamenti): se cade, hai perso.</small>' : '');
  const isRegni = () => regni && lab() && EPOCHS.includes(mode);
  const kind = () => isRegni() ? 'regni' : EPOCHS.includes(mode) ? 'normale' : mode;   // il bottone acceso in «Modalità»
  let gtype = 'guerra', bsize = 'piccola', ring = false, giri = 'normali';   // 🧪 Tipo di partita (Guerra, Battaglia o Assedio), grandezza, città già circondata (Assedio)
  let scen = '', sides = [0], smulti = false, slvl = 'normale', sgoal = true, smcard = true;   // scenari: quale, gli stati guidati da persone (più di uno: più persone sullo stesso telefono), il livello dei bot   // mode: 'normale', 'zombie' o 'classico' (dopo la mappa originale); zlvl: livello degli zombi
  let who = ['', '', '', '', '', ''];   // per ogni giocatore: '' = persona, oppure il livello del bot
  // per ogni persona: 'me' = il tuo profilo, un numero = un altro profilo del telefono, 'guest' = amico ospite (col suo codice), '' = senza profilo
  const prof = ['me', '', '', '', '', ''], gcode = ['', '', '', '', '', ''];
  const lastLvl = ['normale', 'normale', 'normale', 'normale', 'normale', 'normale'];   // il livello si ricorda anche passando a "Persona"   // asking: partita di cui si chiede conferma per eliminarla

  const SCREENS = {
    home: () => {
      const S = DM.Secrets, n = S.list().filter(id => id !== 'originale').length, tot = DM.SECRETS.length;
      const me = DM.Profiles.me();
      const promo = !me && Date.now() < DM.PIONEER_END ? '<small>🚀 Entro il 31 dicembre 2026: premio <b>Pioniere 2026</b>!</small>' : '';
      const tile = (m, ico, t) => `<button type="button" class="explorer" data-m="${m}"><i aria-hidden="true">${ico}</i><span>${t}</span></button>`;
      return brand + `<div class="homefoot"><button type="button" class="explorer profbtn" data-m="profilo">👤 ${me ? `<b>${me.name}</b>${DM.profileBadge(me)} ${DM.profileMedal(me)}` : 'Crea il tuo profilo'}${promo}</button>` +
        // la prima volta: l'invito al tutorial (finché non lo fai o dici di no)
        (!DM.Prefs.get('tutAsk') && !DM.Trophies.has('allievo') && !DM.Slots.list().length ? '<div class="card tutask"><b>🎓 È la prima volta?</b><p>Il Generale ti insegna a giocare in pochi minuti.</p><div class="r">' + b('tutorial', 'Sì, prova il tutorial!', 'small go') + b('tutno', 'No, grazie', 'small') + '</div></div>' : '') +
        '<div class="stack">' + b('gioca', 'Gioca', 'go') + b('regole', 'Regole') + '</div>' +
        '<div class="tiles">' + tile('segreti', '🧭', `Mappe segrete: <b>${n} di ${tot}</b>${S.medal(n) ? ' ' + S.medal(n) : ''}${S.hasOrig() ? ' 📜' : ''}`) +
        tile('trofei', '🏆', `Trofei: <b>${DM.Trophies.list().length} di ${visibleTrophies().length}</b>`) + tile('personalizza', '🎨', 'Personalizza') + '</div></div>';
    },
    trofei: () => {
      const T = DM.Trophies, R = DM.REWARDS;
      const sec = Object.keys(DM.TROPHY_TIERS).map(tier => {
        const list = visibleTrophies().filter(t => t.tier === tier);
        const rows = list.map(t => {
          const ok = T.has(t.id), r = R[t.prize];
          if (tier === 'segreto' && !ok) return '<li class="tr no"><span class="ti">❔</span><div><b>Trofeo segreto</b><small>Chissà come si vince…</small></div></li>';
          const k = t.need ? Math.min(T.count(t.st), t.need) : 0;
          const prog = t.need && !ok ? ` <span class="prog">${k} di ${t.need}</span>` : '';
          const later = '';
          return `<li class="tr${ok ? ' ok' : ' no'}"><span class="ti">${ok ? '🏆' : '🔒'}</span><div><b>${t.name}</b>${prog}<small>${t.desc}</small>${k && !ok ? meter(k, t.need) : ''}` +
            `<small class="prize">🎁 ${r.name}${t.prize2 ? ' + ' + R[t.prize2].name : ''}${r.kind === 'soon' ? ' <i>(in arrivo)</i>' : ''}</small>${later}</div></li>`;
        }).join('');
        return `<div class="card"><b>${DM.TROPHY_TIERS[tier]}</b> <span class="prog">${list.filter(t => T.has(t.id)).length} di ${list.length}</span><ul class="trophies">${rows}</ul></div>`;
      }).join('');
      const nT = T.list().length, totT = visibleTrophies().length;
      return `<h2>🏆 Trofei</h2><div class="card total"><b>${nT} di ${totT}</b><small>trofei vinti</small>${meter(nT, totT)}</div>` + '<div class="card"><p class="note"><small>Si vincono contro i bot o contro gli amici online (Multiplayer). I trofei <b>semplici</b> valgono contro avversari di ogni livello; ' +
        'tutti gli altri solo se <b>tutti gli avversari sono Difficili</b>: bot Difficili o amici online. Le persone sullo stesso telefono contano come avversari facili. I premi sono solo estetici: si scelgono in 🎨 Personalizza.</small></p></div>' + sec +
        '<div class="stack">' + b('personalizza', '🎨 Personalizza') + b('home', '← Menu', 'back') + '</div>';
    },
    profilo: () => {
      const P = DM.Profiles, me = P.me(), others = P.others();
      const back = '<div class="stack">' + b('home', '← Menu', 'back') + '</div>';
      const err = msg ? `<p class="msg">${msg}</p>` : '';
      const importCard = '<div class="card"><b>Ho già un profilo</b><small class="sub">Scrivi il codice del tuo profilo (lo trovi in “Il mio codice” sull’altro telefono).</small>' +
        '<input type="text" id="pcode" class="codein" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-…">' +
        '<div class="r">' + b('pimporta', 'Usa questo codice', 'small go') + '</div></div>';
      if (!me) return '<h2>👤 Profilo</h2>' + err +
        '<div class="card"><b>Crea il tuo profilo</b><small class="sub">Basta un nome (non serve altro). Le mappe segrete e i trofei già trovati in questo telefono restano tuoi.' +
        (Date.now() < DM.PIONEER_END ? ' Se lo crei entro il 31 dicembre 2026 ricevi il premio <b>Pioniere 2026</b> 🚀: il distintivo accanto al nome e il colore <b>Aurora</b>. Dopo non si potrà più avere!' : '') + '</small>' +
        '<input type="text" id="pname" maxlength="16" autocomplete="off" placeholder="Il tuo nome">' +
        '<div class="r">' + b('pcrea', 'Crea profilo', 'small go') + '</div></div>' + importCard + back;
      const nT = Object.keys(me.trophies.got).length, nS = me.secrets.filter(id => id !== 'originale').length;
      const day = new Date(me.created).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
      let main = `<div class="card center"><p class="pname">👤 <b>${me.name}</b>${DM.profileBadge(me)} ${DM.profileMedal(me)}</p>` +
        (DM.isPioneer(me) ? '<p class="pioneer-tag">🚀 Pioniere 2026</p>' : '') +
        `<small class="sub">🧭 ${nS} mappe segrete · 🏆 ${nT} trofei · creato il ${day}</small>` +
        '<div class="r">' + b('pcodice', '🔑 Il mio codice', 'small') + b('prinomina', '✏️ Cambia nome', 'small') + '</div>';
      if (pmode === 'codice') main += `<div class="codebox"><code id="mycode">${P.code()}</code>` +
        '<div class="r">' + b('pcopia', 'Copia', 'small') + '<span id="copied" class="ok" hidden>✓ Copiato</span></div>' +
        '<small class="sub">Con questo codice ritrovi il tuo profilo su un altro telefono (“Ho già un profilo”) o giochi da ospite da un amico. ' +
        'Tienilo per te: chi lo ha può usare il tuo profilo. Il codice cambia quando trovi o vinci qualcosa: copia sempre quello nuovo.</small></div>';
      if (pmode === 'rinomina') main += `<input type="text" id="pname" maxlength="16" autocomplete="off" value="${me.name}"><div class="r">${b('psalvanome', 'Salva', 'small go')}</div>`;
      main += '</div>';
      const list = others.map(o => asking === 'p' + o.id ?
        `<li><span>Eliminare il profilo di <b>${o.name}</b>? I suoi progressi si perdono (a meno che abbia il suo codice).</span><span class="r">${b('peliminaSi', 'Sì, elimina', 'small danger', o.id)}${b('peliminaNo', 'No', 'small')}</span></li>` :
        `<li><span>👤 <b>${o.name}</b>${DM.profileBadge(o)} ${DM.profileMedal(o)}</span><span class="r">${b('pusa', 'Usa', 'small', o.id)}${b('pelimina', 'Elimina', 'small', o.id)}</span></li>`).join('');
      const more = '<div class="card"><b>Altri profili in questo telefono</b><small class="sub">Per chi gioca con te sullo stesso telefono: ognuno ha i suoi trofei e le sue mappe segrete.</small>' +
        (list ? `<ul class="profs">${list}</ul>` : '') +
        (pmode === 'nuovo' ? `<input type="text" id="pname2" maxlength="16" autocomplete="off" placeholder="Nome del nuovo profilo"><div class="r">${b('pnuovoSi', 'Crea e usa', 'small go')}${b('pannulla', 'Annulla', 'small')}</div>` :
          '<div class="r">' + b('pnuovo', '➕ Nuovo profilo', 'small') + '</div>') + '</div>';
      const giftCard = '<div class="card"><b>🎁 Riscatta un regalo</b><small class="sub">Se hai ricevuto un codice regalo, scrivilo qui: vale solo per il profilo a cui è stato fatto.</small>' +
        (DM.Gifts.has('creatore') ? '<p class="pioneer-tag creator">👑 Creatore di Damamondo</p>' : '') +
        '<input type="text" id="pgift" class="codein" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Codice regalo">' +
        '<div class="r">' + b('pregalo', 'Riscatta', 'small go') + '</div></div>';
      return '<h2>👤 Profilo</h2>' + err + main + giftCard + more + importCard + back;
    },
    personalizza: () => {
      const T = DM.Trophies, R = DM.REWARDS, P = DM.Prefs;
      const who = k => { if (k === 'aurora') return 'Pioniere 2026 (profilo creato nel 2026)'; const t = DM.TROPHIES.find(z => z.prize === k || z.prize2 === k); return t ? t.name : ''; };
      const opt = (group, k, label, ok, on, extra) => `<button type="button" class="look${on ? ' on' : ''}${ok ? '' : ' locked'}" data-m="look" data-arg="${group}:${k}"${ok ? '' : ' disabled'} aria-pressed="${on}">` +
        `${extra || ''}<span>${label}</span>${ok ? '' : `<small>🔒 ${who(k) || 'Mappa originale'}</small>`}</button>`;
      const cur = { pcolor: T.rewardOk(P.get('pcolor')) ? P.get('pcolor') : '', ptitle: T.rewardOk(P.get('ptitle')) ? P.get('ptitle') : '',
        pcap: T.rewardOk(P.get('pcap')) ? P.get('pcap') : P.get('gold') && T.rewardOk('oro') ? 'oro' : '' };
      const of = kind => Object.keys(R).filter(k => R[k].kind === kind && ((!R[k].gift && !R[k].hidden) || T.rewardOk(k)));   // i premi esclusivi e segretissimi si vedono solo se li hai
      const sw = c => `<i class="sw" style="background:${c}"></i>`;
      const colors = opt('pcolor', '', 'Normale', true, !cur.pcolor, sw('linear-gradient(90deg,#c0392b,#2563a8,#2e8b57)')) +
        of('color').filter(k => k !== 'aurora' || T.rewardOk(k) || Date.now() < DM.PIONEER_END).map(k => opt('pcolor', k, cap1(R[k].name.replace('Colore ', '')), T.rewardOk(k), cur.pcolor === k, sw(R[k].sw || R[k].col))).join('');
      const titles = opt('ptitle', '', 'Nessuno', true, !cur.ptitle) + of('title').map(k => opt('ptitle', k, R[k].title, T.rewardOk(k), cur.ptitle === k)).join('');
      const caps = opt('pcap', '', 'Stella', true, !cur.pcap, '<canvas class="capprev" data-cap=""></canvas>') +
        (T.rewardOk('oro') ? opt('pcap', 'oro', 'Dorata', true, cur.pcap === 'oro', '<canvas class="capprev" data-cap="oro"></canvas>') : '') +
        of('cap').map(k => opt('pcap', k, cap1(R[k].name.replace('Capitale ', '')), T.rewardOk(k), cur.pcap === k, `<canvas class="capprev" data-cap="${k}"></canvas>`)).join('');
      const cok = T.rewardOk('cometa'), onC = cok && (!!P.get('pcomet') || P.get('pcap') === 'cometa');
      const comet = cok ? `<div class="card"><b>Stella cometa ☄️</b><small class="sub">Regalo del Creatore: gira attorno alla tua Capitale, qualunque sia.</small><div class="looks"><button type="button" class="look${onC ? ' on' : ''}" data-m="look" data-arg="pcomet:${onC ? '' : '1'}" aria-pressed="${onC}"><span>☄️ Cometa</span><small>${onC ? 'accesa' : 'spenta'}</small></button></div></div>` : '';
      const fok = T.rewardOk('stendardo'), onB = fok && P.get('pbanner') !== false, onM = fok && P.get('pmarch') !== false;
      const fant = `<button type="button" class="look${onB ? ' on' : ''}${fok ? '' : ' locked'}" data-m="look" data-arg="pbanner:${onB ? '' : '1'}"${fok ? '' : ' disabled'} aria-pressed="${onB}"><span>🚩 Stendardo</span><small>${onB ? 'acceso' : 'spento'}</small></button>` +
        `<button type="button" class="look${onM ? ' on' : ''}${fok ? '' : ' locked'}" data-m="look" data-arg="pmarch:${onM ? '' : '1'}"${fok ? '' : ' disabled'} aria-pressed="${onM}"><span>👣 Marcia</span><small>${onM ? 'accesa' : 'spenta'}</small></button>`;
      const curMap = T.rewardOk(P.get('pmap')) ? P.get('pmap') : '';
      const maps = opt('pmap', '', 'Normale', true, !curMap) + of('map').map(k => opt('pmap', k, k === 'matita' ? '✏️ A matita' : '📜 Pergamena', T.rewardOk(k), curMap === k)).join('');
      const curSt = Object.keys(R).find(k => R[k].kind === 'style' && R[k].style === P.get('pstyle') && T.rewardOk(k)) || '';
      const styles = opt('pstyle', '', 'Normale', true, !curSt, '<canvas class="capprev" data-troops=""></canvas>') +
        of('style').map(k => opt('pstyle', k, cap1(R[k].name.replace('Stile ', '')), T.rewardOk(k), curSt === k, `<canvas class="capprev wide" data-troops="${R[k].style}"></canvas>`)).join('');
      // la sigla (premi della mappa originale e dei trofei segreti): prima stava nelle Impostazioni
      const TH = { classica: 'Classica', epica: '🎺 Epica', lampo: '⚡ Lampo', leggenda: '📜 Leggenda', spaziale: '🚀 Spaziale' }, M = DM.Music;
      // solo quelle già sbloccate (sono segrete: quelle chiuse non si vedono); con la sola Classica la scheda non c'è
      const okT = M ? M.themes.filter(t => TH[t] && M.themeOk(t)) : [];
      const themes = okT.length > 1 ? okT.map(t =>
        `<button type="button" class="look${M.theme === t ? ' on' : ''}" data-m="look" data-arg="theme:${t}" aria-pressed="${M.theme === t}"><span>${TH[t]}</span></button>`).join('') : '';
      return '<h2>🎨 Personalizza</h2><p class="note center"><small>Valgono per la prima persona di ogni partita (non per i bot).</small></p>' +
        `<div class="card"><b>Colore</b><div class="looks">${colors}</div></div>` +
        `<div class="card"><b>Titolo</b><small class="sub">Si legge accanto al tuo nome in partita.</small><div class="looks">${titles}</div></div>` +
        `<div class="card"><b>Capitale</b><div class="looks">${caps}</div></div>` + comet +
        (themes ? `<div class="card"><b>Sigla</b><small class="sub">La musica del gioco. Musica sì o no e volume stanno nelle ⚙️ Impostazioni.</small><div class="looks">${themes}</div></div>` : '') +
        `<div class="card"><b>Fanteria</b><small class="sub">${T.rewardOk('stendardo') ? 'Premi del trofeo Fanteria.' : '🔒 Si sbloccano con il trofeo Fanteria.'}</small><div class="looks">${fant}</div></div>` +
        (DM.Secrets.hasOrig() ? `<div class="card"><b>Mappa (solo nel Classico)</b><small class="sub">Nelle partite Damamondo Classico la mappa si disegna così.</small><div class="looks">${maps}</div></div>` : '') +
        `<div class="card"><b>Stile delle truppe</b><small class="sub">Si vede ingrandendo la mappa.</small><div class="looks">${styles}</div>` +
        (of('style').some(k => T.rewardOk(k)) ? (() => {   // nomi a tema: c'è appena sblocchi uno stile
          const N = curSt && DM.STYLE_NAMES[R[curSt].style], on = !!curSt && !!P.get('pnames');
          const ex = N ? ['U', 'T', 'N'].map(t => N[t][0]).join(', ') : '';
          return `<div class="looks"><button type="button" class="look${on ? ' on' : ''}${curSt ? '' : ' locked'}" data-m="look" data-arg="pnames:${on ? '' : '1'}"${curSt ? '' : ' disabled'} aria-pressed="${on}">` +
            `<span>📛 Nomi a tema</span><small>${!curSt ? 'scegli prima uno stile' : on ? 'accesi' : 'spenti'}</small></button></div>` +
            `<small class="sub">${curSt ? 'Le truppe si chiamano come il loro disegno' + (ex ? ': ' + ex + '…' : '.') : 'Con uno stile scelto, le truppe si chiamano come il loro disegno.'}</small>`;
        })() : '') + '</div>' +
        '<div class="stack">' + b('trofei', '🏆 Trofei') + b('home', '← Menu', 'back') + '</div>';
    },
    segreti: () => {
      const S = DM.Secrets, got = S.list(), n = got.filter(id => id !== 'originale').length, tot = DM.SECRETS.length, md = S.medal(n);
      const all = S.allFound(), orig = S.hasOrig(), O = DM.SECRET_ORIGINAL;
      // la catena dei premi: 14 mappe segrete → la mappa originale → sigla epica e capitale dorata
      const step = (ok, open, html) => `<li class="${ok ? 'ok' : open ? 'open' : 'no'}">${html}</li>`;
      const chain = '<ol class="chain">' +
        step(all, true, all ? '🥇 Tutte le mappe segrete trovate' : `🗺️ Trova tutte le ${tot} mappe segrete (${n} di ${tot})`) +
        step(orig, all, orig ? `${O.emoji} Trovata ${O.name}!<small class="fact">💡 ${O.fact}</small>` : all ? '📜 Sbloccata: <b>la mappa originale</b>. Il suo numero? 🎲 È la faccia del dado opposta a quella che fa eruttare i vulcani…' : '🔒 ??? (si sblocca con tutte le mappe segrete)') +
        step(orig, false, orig ? '🎺 Premi: la <b>sigla epica</b> e la <b>capitale dorata</b> (si accendono in Personalizza 🎨) e la modalità <b>Damamondo Classico</b> 🏛️ (in Nuova partita)' : '🔒 ??? (tre premi)') +
        (orig ? step(true, false, '⭐ La mappa del simbolo si è spostata: ora è al numero più grande fatto di soli 9') : '') + '</ol>';
      return '<h2>🧭 Esploratore</h2><div class="card total"><b>' + n + ' di ' + tot + (md ? ' ' + md : '') + '</b><small>mappe segrete trovate</small>' + meter(n, tot) + '</div><div class="card">' +
        '<p class="note"><small>🥉 con 3 · 🥈 con 7 · 🥇 con tutte. Si trovano scegliendo certi numeri mappa e certe opzioni in “Nuova partita”…</small></p>' +
        '<ul class="secrets">' + (() => {
          // indizi uno alla volta: si vede quello di una mappa ancora da trovare, più uno per ogni mappa trovata
          let left = n + 1;
          return DM.SECRETS.map(s2 => got.includes(s2.id) ? `<li>${s2.emoji} ${s2.name}<small class="fact">💡 ${s2.fact}</small></li>` :
            left-- > 0 ? `<li class="no hint">🔎 Indizio: <i>${s2.hint}</i></li>` : '<li class="no">❔ ???</li>').join('');
        })() + '</ul>' + (n < tot ? '<p class="note"><small>Ogni mappa che trovi sblocca un indizio nuovo.</small></p>' : '') + '</div>' +
        '<div class="card"><b>E dopo?</b>' + chain + '</div>' +
        '<div class="stack">' + b('home', '← Menu', 'back') + '</div>';
    },
    gioca: () => brand + '<div class="homefoot">' + rich('locale', '📱', 'Locale', 'Su questo telefono: contro i bot o in più persone, a turno', 'go') +
      rich('multi', '🌐', 'Multiplayer', 'Online con gli amici, ognuno dal suo telefono') +
      rich('tutorial', '🎓', 'Tutorial: impara a giocare', 'Il Generale ti spiega tutto in pochi minuti') + b('home', '← Indietro', 'back') + '</div>',
    // ---- multiplayer online: crea una stanza o entra con il codice; poi la sala d'attesa ----
    multi: () => {
      const O = DM.Online, e = O.esc, st = O.status ? `<p class="msg">${e(O.status)}</p>` : '';
      if (!O.role || !O.room) {
        return '<h2>🌐 Multiplayer</h2>' + st +
          ((t => t ? `<div class="card tips"><b>🔁 Partita online in corso</b><small class="sub">Eri nella stanza <b>${e(t.code)}</b>: se la partita è ancora aperta, rientri al tuo posto.</small><div class="stack">${b('mrientra', '🔁 Rientra nella partita', 'go', t.code)}</div></div>` : '')(DM.netTicket())) +
          '<div class="card"><b>Crea una stanza</b><small class="sub">Ricevi un codice da dare ai tuoi amici: ognuno gioca dal suo telefono.</small><div class="stack">' + b('mcrea', '➕ Crea una stanza', 'go') + '</div></div>' +
          '<div class="card"><b>Entra con un codice</b><small class="sub">Scrivi il codice che ti ha dato chi ha creato la stanza.</small>' +
          '<input type="text" id="mcode" class="codein" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Es. K7QP"><div class="stack">' + b('mentra', '🚪 Entra') + '</div></div>' +
          netCheckCard() +
          '<p class="note"><small>Serve internet. I telefoni si collegano direttamente tra loro (se non si può, passano da un server di messaggi, tutto criptato): niente account. Gioca solo con gli amici a cui hai dato il codice, e fallo sapere a un genitore. 🙂</small></p>' +
          '<div class="stack">' + b('gioca', '← Indietro', 'back') + '</div>';
      }
      const R = O.room, host = O.role === 'host', sug = !host;   // chi è entrato: i pulsanti mandano un suggerimento al capo
      const capo = e(R.seats[0] ? R.seats[0].name : 'chi ha creato la stanza');
      if (R.started && !host) return '<h2>🌐 Stanza ' + e(R.code) + '</h2><p class="msg center">La partita sta iniziando…</p>';
      const tip = (k, v) => sug ? ` data-m="mtip" data-arg="${k}=${v}"` : '';
      const seat = (s, i) => {
        const me = i === O.seat, name = e(s.name) + (s.title ? ` <small>· ${e(s.title)}</small>` : '');
        let who, ctl = '';
        const lvSel = `<select data-mlvl="${i}" aria-label="Livello del bot">${Object.keys(DM.BOT_LEVELS).map(k => `<option value="${k}"${k === s.lvl ? ' selected' : ''}>${DM.BOT_LEVELS[k]}</option>`).join('')}</select>`;
        if (s.kind === 'host') who = `👑 ${name}${me ? ' <i>(tu)</i>' : ''}`;
        else if (s.kind === 'peer') {
          // come è collegato: diretto, oppure dal server dei messaggi (piano B)
          const c = host ? (Object.values(O.conns).find(k => k.seat === i) || {}).c : me ? O.hostConn : null;
          who = `👤 ${name}${me ? ' <i>(tu)</i>' : ''}` + (c && c.via ? ` <small class="via">· ${c.via === 'server' ? '📨 tramite il server dei messaggi' : '🔗 collegamento diretto'}</small>` : '');
        }
        else if (s.kind === 'bot') {
          who = `🤖 ${name} <small>(${e((DM.BOT_LEVELS || {})[s.lvl] || s.lvl)})</small>`;
          ctl = host ? lvSel + `<button type="button" data-m="mseat" data-arg="${i}:open">✖ Togli</button>` : lvSel + `<button type="button"${tip('bot:' + i, 'open')}>💡 Togli</button>`;
        } else { who = '⏳ <i>In attesa di un amico…</i>'; ctl = host ? `<button type="button" data-m="mseat" data-arg="${i}:bot">🤖 Metti un bot</button>` : `<button type="button"${tip('bot:' + i, 'normale')}>💡 Un bot?</button>`; }
        return `<div class="mrow"><i class="dot" style="background:${DM.PLAYER_COLORS[i]}"></i><span class="mwho">${who}</span>${ctl ? `<span class="mctl">${ctl}</span>` : ''}</div>`;
      };
      const modes = [['damamondo', '⭐ Damamondo']].concat(DM.SCENARIOS && DM.SCENARIOS.length ? [['scenario', '⏳ Macchina del tempo']] : []).concat(DM.Secrets.hasOrig() || R.mode === 'classico' ? [['classico', '📜 Classico']] : []).concat(R.lab ? [['regni', '👑 Regni']] : []);
      const rEp = EPOCHS.includes(R.mode), rKind = rEp ? (R.lab && R.opts && R.opts.regni ? 'regni' : 'damamondo') : R.mode;   // il bottone acceso in «Modalità»
      const segBtn = (on, k, v, t, hostAct) => `<button type="button"${host ? ` data-m="${hostAct}" data-arg="${v}"` : tip(k, v)} aria-pressed="${on}"${on ? ' class="on"' : ''}>${t}</button>`;
      const ON = DM.NET_OPTS, o = R.opts || {};
      const optSel = k => `<label>${ON[k][0]} <select data-mopt="${k}">${ON[k][1].map((t, v) => `<option value="${v}"${+o[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
      const bt = O.batType(), bo = R.opts || {};   // 🧪 Battaglia e Assedio (col Laboratorio del capo)
      const optKeys = bt !== 'guerra' ? [] : (R.lab ? ['g7'] : []).concat(R.mode === 'classico' ? ['isl'] : ['isl', 'hum', 'temp', 'comp', 'evt']);   // 🧪 g7: la mappa nuova   // 🧪 guerra e pace e la Storia, col Laboratorio del capo, ci sono sempre
      const batBtn = (k, v, t, on, off) => `<button type="button"${host ? ` data-m="mbat" data-arg="${k}=${v}"` : tip('bat:' + k, v)} aria-pressed="${on}"${on ? ' class="on"' : ''}${off ? ' disabled' : ''}>${t}</button>`;
      const BS = DM.BATTLE_SIZES, bs = BS && BS[bo.bs] ? bo.bs : 'piccola', giri = DM.BATTLE_ROUNDS && DM.BATTLE_ROUNDS[bo.giri] ? bo.giri : 'normali';
      const batCards = !R.lab || rKind === 'regni' || !DM.BATTLE_MODES || !DM.BATTLE_MODES.includes(R.mode) ? '' :
        '<div class="card"><b>🧪 Tipo di partita</b><span class="seg wide" role="group" aria-label="Tipo di partita">' +
          batBtn('gt', 'guerra', 'Guerra', bt === 'guerra') + batBtn('gt', 'battaglia', '⚔️ Battaglia', bt === 'battaglia') +
          batBtn('gt', 'assedio', '🏰 Assedio', bt === 'assedio', !(DM.SIEGE_MODES && DM.SIEGE_MODES.includes(R.mode))) + '</span>' +
          (bt === 'battaglia' ? '<small class="sub">Ognuno compra il suo esercito con i punti e lo schiera nella sua zona, senza vedere quello degli altri. Vince chi distrugge tutte le truppe nemiche (o, allo scadere dei giri, chi ne ha di più in campo). Al massimo ' + O.maxNp() + ' giocatori.</small>' :
            bt === 'assedio' ? '<small class="sub">In due: il Giocatore 1 (' + capo + ') attacca, il Giocatore 2 difende la città ' + (R.mode === 'normale' ? 'con barriere, posti di blocco e bunker' : 'con le mura') + '.</small>' : '') + '</div>' +
        (bt === 'guerra' ? '' : '<div class="card"><b>Grandezza</b><span class="seg wide" role="group" aria-label="Grandezza">' +
          Object.keys(BS).map(k => batBtn('bs', k, BS[k].name, bs === k)).join('') + '</span>' +
          `<small class="sub">${BS[bs].sz === 30 ? '1 foglio' : (BS[bs].sz / 30) ** 2 + ' fogli'} · ${bt === 'assedio' ? 'chi attacca ' + Math.round(BS[bs].pts * (bo.ring ? DM.SIEGE_RING : 1)) + ' punti, chi difende ' + Math.round(BS[bs].pts * DM.siegeDef(bs, '', R.mode === 'normale')) + ' (in pianura ' + Math.round(BS[bs].pts * DM.siegeDef(bs, 'pianura', R.mode === 'normale')) + ')' : BS[bs].pts + ' punti a testa'} · ${BS[bs].lim} mosse e ${BS[bs].lim} spari per turno</small></div>`) +
        (bt === 'battaglia' ? '<div class="card"><b>Giri</b><span class="seg wide" role="group" aria-label="Quanti giri">' +
          Object.keys(DM.BATTLE_ROUNDS).map(k => batBtn('giri', k, DM.BATTLE_ROUNDS[k].name, giri === k)).join('') + '</span>' +
          `<small class="sub">${DM.battleRounds(bs, giri) ? 'Al massimo ' + DM.battleRounds(bs, giri) + ' giri.' : 'Senza limite: si combatte finché resta un esercito solo.'}</small></div>` : '') +
        (bt === 'assedio' ? '<div class="card"><b>La città è già circondata?</b><span class="seg wide" role="group" aria-label="La città è già circondata">' +
          batBtn('ring', 'no', 'No', !bo.ring) + batBtn('ring', 'si', 'Sì', !!bo.ring) + '</span></div>' : '');
      // suggerimenti arrivati (solo il capo li vede)
      const tips = host && O.tips.length ? '<div class="card tips"><b>💡 Suggerimenti</b>' + O.tips.map(t => `<div class="mrow"><i class="dot" style="background:${DM.PLAYER_COLORS[t.from]}"></i><span class="mwho"><b>${e(R.seats[t.from] ? R.seats[t.from].name : '?')}</b> propone: ${e(O.tipLabel(t.k, t.v))}</span>` +
        `<span class="mctl"><button type="button" class="go" data-m="mtipsi" data-arg="${t.id}">✅ Sì</button><button type="button" data-m="mtipno" data-arg="${t.id}">✖ No</button></span></div>`).join('') + '</div>' : '';
      // la chat (js/chat.js): messaggi veloci, scritti e segreti
      const chat = '<div class="card"><b>💬 Chat</b>' + DM.Chat.html() + '</div>';
      const hint = sug ? `<small class="sub">💡 Tocca un’opzione per suggerirla a ${capo}.</small>` : '';
      return '<h2>🌐 Stanza</h2>' + st + tips +
        `<div class="card center"><small>Il codice della stanza</small><div class="roomcode">${e(R.code)}</div>` +
        (!host && O.hostConn && O.hostConn.via === 'server' ? '<small class="sub via">📨 Siete collegati tramite il server dei messaggi (la strada diretta era chiusa).</small>' : '') +
        (host ? '<div class="r">' + `<button type="button" data-m="mcopia">📋 Copia</button>` + (navigator.share ? `<button type="button" data-m="mcondividi">📤 Condividi</button>` : '') + '</div><small class="sub">Dallo ai tuoi amici: lo scrivono in “Entra con un codice”.</small>' : '') + '</div>' +
        '<div class="card"><b>Modalità</b>' + hint + '<span class="seg wide modes" role="group" aria-label="Modalità">' + modes.map(([k, t]) => segBtn(rKind === k, 'mode', k, icoOver(t), 'mmode')).join('') + '</span>' +
          (rKind === 'regni' ? '<small class="sub">🧪 Il mondo dei regni: stagioni, abitanti e cibo, campi dalla mappa vista da vicino (🔍), guerra e pace e la storia.</small>' : '') + '</div>' +
        (rEp ? '<div class="card"><b>Epoca</b><span class="seg wide modes" role="group" aria-label="Epoca">' + EPOCH_NAMES.map(([k, t]) => segBtn(R.mode === k, 'mode', k, icoOver(t), 'mmode')).join('') + '</span>' +
          (R.mode === 'antica' ? '<small class="sub">Truppe, armi e materiali dell’Antichità (vedi le Regole).</small>' : R.mode === 'medioevo' ? '<small class="sub">Truppe, magia e armi del Medioevo (vedi le Regole).</small>' : R.mode === 'polvere' ? '<small class="sub">Truppe, navi, tesori e armi della Polvere da sparo (vedi le Regole).</small>' : '') + '</div>' : '') +
        batCards +
        (R.mode === 'scenario' ? netScenario(R, O, host) :
        '<div class="card"><b>Quanti giocatori?</b><div class="r">' + [2, 3, 4, 5, 6].filter(n => n <= O.maxNp()).map(n => `<button type="button" class="np${n === R.np ? ' on' : ''}"${host ? ` data-m="mnp" data-arg="${n}"` : tip('np', n)} aria-pressed="${n === R.np}">${n}</button>`).join('') + '</div></div>' +
        '<div class="card"><b>Chi gioca</b>' + R.seats.slice(0, R.np).map(seat).join('') + '</div>' +
        '<div class="card"><b>' + (bt === 'guerra' ? 'La mappa' : bt === 'assedio' ? 'La città' : 'Il campo') + '</b>' + '<div class="opts">' + optKeys.map(optSel).join('') + '</div>' +
          `<label>Numero mappa <input type="text" id="mseed" inputmode="numeric" pattern="[0-9]*" maxlength="15" autocomplete="off" placeholder="a caso" value="${e(R.seed || '')}" aria-label="Numero mappa"></label>` +
          '<small>Vuoto = a caso. Stesse opzioni + stesso numero = stessa mappa.</small></div>') +
        '<div class="card"><b>⏱️ Tempo per turno</b><div class="opts">' + optSel('tmr').replace(/^<label>[^<]*/, '<label>').replace('<select ', '<select aria-label="Tempo per turno" ') + '</div>' +
          `<small>${+o.tmr ? 'Allo scadere il turno passa da solo: le mosse fatte restano.' + (bt !== 'guerra' ? ' Per schierare il tempo è doppio.' : '') : 'Si aspetta chi gioca, senza fretta.'}</small></div>` +
        chat +
        (host ? '<div class="stack">' + b('mvia', '▶ Inizia la partita', 'go') + `<small class="note center">${R.mode === 'scenario' ? 'Gli stati che nessuno ha scelto li guidano i bot.' : 'I posti ancora liberi diventano bot Normali.'}</small>` + b('mesci', 'Chiudi la stanza', 'back') + '</div>'
          : `<p class="note center">⏳ In attesa che ${capo} inizi la partita…</p><div class="stack">` + b('mesci', '🚪 Esci dalla stanza', 'back') + '</div>');
    },
    locale: () => {
      const l = DM.Slots.list();
      const cards = l.map((s, i) => {
        const a = DM.saveSummary(s.text) || {};
        const state = a.phase === 'over' ? `🏆 finita al giro ${a.round}` : a.dep ? 'schieramento' : a.phase === 'play' ? `giro ${a.round} · tocca a ${a.turn}` : 'in preparazione';
        const pic = DM.MiniMap.get(s.id), ico = a.zombie ? '🧟' : a.scen ? '⏳' : a.bat ? '⚔️' : '🗺️';
        const info = (pic ? `<img class="mini" src="${pic}" alt="">` : `<span class="mini" aria-hidden="true">${ico}</span>`) + `<div><b>Partita ${i + 1}</b>${a.online ? ' · 🌐 Online' : ''}${a.scen ? ' · ⏳ Macchina del tempo' : ''}${a.classic ? ' · 🏛️ Classico' : ''}${a.antica && !a.hist ? ' · 🏛️ Antichità' : ''}${a.medioevo ? ' · 🏰 Medioevo' : ''}${a.polvere ? ' · 💥 Polvere da sparo' : ''}${a.zombie ? ' · 🧟 Zombie' : ''}${a.regni ? ' · 👑 Regni' : ''}${a.hist && DM.HIST && DM.HIST[a.hist] ? ' · ⚔️ ' + DM.HIST[a.hist].label : a.bat ? (a.siege ? ' · 🏰 Assedio ' : ' · ⚔️ Battaglia ') + a.bat : ''}<br><small>${a.zombie ? 'ondata ' + a.round : a.np + ' giocatori'} · ${state}<br>salvata ${when(s.when)}</small></div>`;
        if (asking === s.id) return `<div class="card slot ask">${info}<p class="warn">Eliminare questa partita? Non si può tornare indietro.</p>` +
          `<div class="r">${b('eliminaSi', 'Sì, elimina', 'small danger', s.id)}${b('eliminaNo', 'No', 'small')}</div></div>`;
        return `<div class="card slot">${info}<div class="r">${b('continua', '▶ Continua', 'go', s.id)}${b('elimina', 'Elimina', 'small', s.id)}</div></div>`;
      }).join('');
      return '<h2>Partite in questo telefono</h2>' + (msg ? `<p class="msg">${msg}</p>` : '') +
        (cards || '<div class="card empty"><i aria-hidden="true">🗺️</i><b>Nessuna partita salvata</b><small>Le partite si salvano da sole qui, fino a ' + MAX + '.</small></div>') +
        '<div class="stack">' + (l.length < MAX ? b('nuova', '➕ Nuova partita', l.length ? '' : 'go') : `<p class="note">Hai già ${MAX} partite: eliminane una per iniziarne un’altra.</p>`) +
        (l.length < MAX ? '<label class="big small file">📂 Apri da file<input type="file" id="menufile" accept=".json,application/json"></label>' : '') +
        b('gioca', '← Indietro', 'back') + '</div>';
    },
    nuova: () => '<h2>Nuova partita</h2>' + (msg ? `<p class="msg">${msg}</p>` : '') +
      // modalità: Damamondo, Zombie e (dopo la mappa originale) il Classico
      '<div class="card"><b>Modalità</b><span class="seg wide modes" role="group" aria-label="Modalità">' +
        [['normale', '⭐ Damamondo'], ['zombie', '🧟 Zombie'], ['scenario', '⏳ Macchina del tempo']].concat(DM.Secrets.hasOrig() ? [['classico', '📜 Classico']] : []).concat(lab() ? [['regni', '👑 Regni']] : []).map(([k, t]) => { const on = kind() === k; return `<button type="button" data-m="mode" data-arg="${k}" aria-pressed="${on}"${on ? ' class="on"' : ''}>${icoOver(t)}</button>`; }).join('') +
        '</span>' + (isRegni() ? '<small class="sub">🧪 Il mondo dei regni: si comincia a marzo dell’anno 1, con le stagioni. Le città hanno abitanti e mangiano: i campi e gli allevamenti si mettono dalla mappa vista da vicino (🔍). Ci sono anche guerra e pace e la storia. Più avanti: le città da costruire.</small>' : EPOCHS.includes(mode) ? '' : modeDesc(mode)) + '</div>' +
      (EPOCHS.includes(mode) ? '<div class="card"><b>Epoca</b><span class="seg wide modes" role="group" aria-label="Epoca">' +
        EPOCH_NAMES.map(([k, t]) => `<button type="button" data-m="epoch" data-arg="${k}" aria-pressed="${mode === k}"${mode === k ? ' class="on"' : ''}>${icoOver(t)}</button>`).join('') +
        '</span>' + (mode === 'normale' ? '<small class="sub">Il mondo di oggi: Soldati, Carri armati, Navi, Sottomarini, Aerei e Bombe.</small>' : '') + modeDesc(mode) + '</div>' : '') +
      battleCards() +
      (mode === 'scenario' ? scenarioCards() + '<div class="startbar">' + b('iniziaScen', '▶ Inizia', 'go') + '</div><div class="stack">' + b('locale', '← Indietro', 'back') + '</div>' :
      (mode === 'zombie' ? '<div class="card"><b>Livello</b><span class="seg wide" role="group" aria-label="Livello degli zombi">' +
        [['facile', 'Facile'], ['normale', 'Normale'], ['difficile', 'Difficile']].map(([k, t]) => `<button type="button" data-m="zlvl" data-arg="${k}" aria-pressed="${zlvl === k}"${zlvl === k ? ' class="on"' : ''}>${t}</button>`).join('') +
        `</span><small class="sub">Record: ${['facile', 'normale', 'difficile'].map(k => ({ facile: 'Facile', normale: 'Normale', difficile: 'Difficile' })[k] + ' ' + DM.ZombieRecord.get(k)).join(' · ')} ondate. Il trofeo Ultimo umano (100 ondate) vale da Normale in su.</small></div>` :
      '<div class="card"><b>Quanti giocatori?</b><div class="r">' + (isSiege() ? [2] : isBat() ? [2, 3, 4] : [2, 3, 4, 5, 6]).map(n => `<button type="button" class="np${n === np ? ' on' : ''}" data-m="np" data-arg="${n}" aria-pressed="${n === np}">${n}</button>`).join('') + '</div></div>' +
      '<div class="card" id="whoCard">' + whoCard() + '</div>') +
      (isBat() ? `<div class="card"><b>La mappa</b><div class="opts">
        <label>Numero mappa <input type="text" id="seed" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="a caso"></label>
      </div><small>${isSiege() ? 'La città al centro, con le mura intorno: la forma delle mura e il terreno (in pianura, su una collina, col fiume accanto o con la palude intorno) vengono dal numero. Con la palude ci sono più giri (lì ci si avvicina piano); in pianura chi difende ha più punti. Lo stesso numero dà la stessa città.' : 'Un campo di battaglia: pianura, colline, boschi, paludi e spesso un fiume con i ponti. Lo stesso numero dà lo stesso campo.'}</small></div>` :
      mode === 'classico' ? `<div class="card"><b>La mappa</b><div class="opts">
        <label>Mappa <select id="clmap"><option value="gen">Generata</option><option value="orig">La mappa originale</option></select></label>
        ${labMap()}
        <label>Isole <select id="isl"><option value="0">Poche</option><option value="1" selected>Medie</option><option value="2">Tante</option></select></label>
        <label>Numero mappa <input type="text" id="seed" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="a caso"></label>
      </div><small>Con la mappa originale isole e numero non contano.${labMapNote()}${lab() ? ' 🧪 Ci sono sempre guerra e pace (all’inizio nessuno è in guerra, bisogna dichiararla; i bot la dichiarano subito a tutti) e la storia (il gioco racconta la partita come un libro di storia: si legge col bottone 📜 in alto).' : ''}</small></div>` :
      `<div class="card"><b>La mappa</b><div class="opts">
        ${labMap()}
        <label>Isole <select id="isl"><option value="0">Poche</option><option value="1" selected>Medie</option><option value="2">Tante</option></select></label>
        <label>Umidità <select id="hum"><option value="0">Bassa</option><option value="1">Medio bassa</option><option value="2" selected>Media</option><option value="3">Medio alta</option><option value="4">Alta</option></select></label>
        <label>Temperatura <select id="tmp"><option value="0">Calda</option><option value="1">Medio calda</option><option value="2" selected>Media</option><option value="3">Medio fredda</option><option value="4">Fredda</option></select></label>
        ${mode === 'zombie' ? '' : '<label>Eventi (carte dei giri) <select id="evt"><option value="1" selected>Sì</option><option value="0">No</option></select></label>'}
        <label>Varietà dei biomi <select id="cmp"><option value="0">Semplicissima</option><option value="1">Semplice</option><option value="2" selected>Media</option><option value="3">Estrema</option><option value="4">Estremissima</option></select></label>
        <label>Numero mappa <input type="text" id="seed" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="a caso"></label>
      </div><small>Stesse opzioni e stesso numero danno la stessa mappa.${labMapNote()}${lab() && mode !== 'zombie' ? ' 🧪 Ci sono sempre guerra e pace (all’inizio nessuno è in guerra, bisogna dichiararla; i bot la dichiarano subito a tutti) e la storia (il gioco racconta la partita come un libro di storia: si legge col bottone 📜 in alto).' : ''}</small></div>`) +
      '<div class="startbar">' + b('inizia', '▶ Inizia', 'go') + '</div><div class="stack">' + b('locale', '← Indietro', 'back') + '</div>'),
    regole: () => '<h2>Regolamento</h2><div class="stack">' + b('home', '← Menu', 'back') + '</div>' +
      '<p class="center"><a href="regole.html" target="_blank" rel="noopener">Apri le regole in una pagina a parte (da condividere)</a></p>' +
      '<div class="rules" id="indice">' + DM.rulesHTML() + (DM.Secrets.hasOrig() && DM.classicRulesHTML ? DM.classicRulesHTML() : '') + (DM.zombieRulesHTML ? DM.zombieRulesHTML() : '') + (DM.anticaRulesHTML ? DM.anticaRulesHTML() : '') + (DM.medioevoRulesHTML ? DM.medioevoRulesHTML() : '') + (DM.polvereRulesHTML ? DM.polvereRulesHTML() : '') + (lab() && DM.battleRulesHTML ? DM.battleRulesHTML() : '') + (lab() && DM.siegeRulesHTML ? DM.siegeRulesHTML() : '') + (lab() && DM.histRulesHTML ? DM.histRulesHTML() : '') + (lab() && DM.dipRulesHTML ? DM.dipRulesHTML() : '') + (lab() && DM.storyRulesHTML ? DM.storyRulesHTML() : '') + '</div><div class="stack">' + b('home', '← Menu', 'back') + '</div><a class="toidx" href="#indice">↑ Indice</a>'
  };

  // trofei che si vedono: quelli del Classico solo dopo averlo sbloccato
  const meter = (n, tot) => `<span class="meter"><i style="width:${Math.round(100 * Math.min(1, n / (tot || 1)))}%"></i></span>`;
  const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
  const visibleTrophies = () => DM.TROPHIES.filter(t => (!t.classic || DM.Secrets.hasOrig()) && (!t.hidden || DM.Trophies.has(t.id)));   // i segretissimi solo dopo averli vinti
  // anteprime delle Capitali in Personalizza
  function capPreviews() {
    // stile delle truppe: un Soldato e una Nave nel pallino
    document.querySelectorAll('canvas.capprev[data-troops]').forEach(cv => {
      const st = cv.dataset.troops, d = 2, w = 70, h = 34, col = DM.PLAYER_COLORS[0];
      cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px';
      const c = cv.getContext('2d'); c.scale(d, d);
      ['S', 'N'].forEach((t, i) => {
        const x = 17 + i * 36;
        c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, 17, 14, 0, 7); c.fill(); c.stroke();
        DM.drawTroopIcon(c, t, x, 17, 12.5, st, col);
      });
    });
    document.querySelectorAll('canvas.capprev:not([data-troops])').forEach(cv => {
      const k = cv.dataset.cap, d = 2, s = 34;
      cv.width = cv.height = s * d; cv.style.width = cv.style.height = s + 'px';
      const c = cv.getContext('2d'); c.scale(d, d);
      const col = DM.PLAYER_COLORS[0];
      if (k === 'oro' || !k) {   // stella (normale o dorata) come sulla mappa
        c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5.5 : 13; c.lineTo(17 + Math.cos(a) * r, 18 + Math.sin(a) * r); } c.closePath();
        c.fillStyle = k ? '#f2c230' : col; c.fill(); c.lineWidth = 1.6; c.strokeStyle = k ? col : '#fff'; c.stroke();
      } else DM.drawCapPrize(c, k, 17, 18, 13, col);
    });
  }

  // Multiplayer, Scenari: ognuno sceglie il suo stato (nessun doppione); gli stati liberi sono bot del capo
  function netScenario(R, O, host) {
    const S = timeById(R.scen) || DM.SCENARIOS[0], e = O.esc, o = R.opts || {}, hist = !!(DM.HIST && DM.HIST[S.id]);   // 🧪 anche le battaglie storiche
    const L = timeAll().concat(timeAll().some(z => z.id === S.id) ? [] : [{ id: S.id, label: hist ? (S.type === 'assedio' ? '🏰 ' : '⚔️ ') + S.label : S.emoji + ' ' + S.name }]);   // 🧪 gli scenari del Laboratorio: li sceglie solo un capo che l'ha acceso
    const by = k => R.seats.findIndex(z => z.side === k && (z.kind === 'host' || z.kind === 'peer')), mine = R.seats[O.seat] && R.seats[O.seat].side;
    const rows = S.sides.map((sd, k) => {
      const i = by(k), z = R.seats[i], me = i === O.seat && i >= 0;
      const who = z ? (z.kind === 'host' ? '👑 ' : '👤 ') + e(z.name) + (me ? ' <i>(tu)</i>' : '') : `<small>🤖 bot ${e((DM.BOT_LEVELS || {})[R.lvl] || '')}</small>`;
      const ctl = !z ? `<button type="button" data-m="mside" data-arg="${k}">Scegli</button>` : '';
      return `<div class="mrow${me ? ' me' : ''}"><i class="dot" style="background:${sd.col || DM.PLAYER_COLORS[k]}"></i><span class="mwho"><b>${sd.flag ? sd.flag + ' ' : ''}${e(sd.name)}</b> · ${who}</span>${ctl ? `<span class="mctl">${ctl}</span>` : ''}</div>`;
    }).join('');
    const seg = (k, v, t, on) => `<button type="button"${host ? ` data-m="msopt" data-arg="${k}=${v}"` : ' disabled'} aria-pressed="${on}"${on ? ' class="on"' : ''}>${t}</button>`;
    return '<div class="card"><b>⏳ Dove e quando?</b><span class="seg wide dates" role="group" aria-label="Dove e quando">' +
        L.map(z => seg('scen', z.id, e(z.label), z.id === S.id)).join('') + `</span><small class="sub">${hist ? S.intro : e(S.intro)}</small>${hist ? '' : S.era ? eraNote(S) : ''}</div>` +
      '<div class="card"><b>' + (hist ? 'Chi guida quale parte?' : 'Chi guida quale stato?') + '</b><small class="sub">Tocca «Scegli» per prendere ' + (hist ? 'una parte libera' : 'uno stato libero') + '.' + (mine !== undefined && mine >= 0 ? ' ' + (hist ? 'La tua' : 'Il tuo') + ': <b>' + e(S.sides[mine].name) + '</b>.' : '') + '</small>' + rows + '</div>' +
      '<div class="card"><b>Livello dei bot</b><span class="seg wide" role="group" aria-label="Livello dei bot">' +
        Object.keys(DM.BOT_LEVELS).map(k => seg('lvl', k, DM.BOT_LEVELS[k], R.lvl === k)).join('') + '</span>' +
      (hist ? `</div><div class="card"><b>🏆 Come si vince</b><small class="sub">${S.rulesText}</small></div>` :
      '<b>🎯 Obiettivi segreti</b><span class="seg" role="group" aria-label="Obiettivi segreti">' + seg('goal', 1, 'Sì', !!o.goal) + seg('goal', 0, 'No', !o.goal) + '</span>' +
      `<small class="sub">${o.goal ? 'Ognuno pesca una carta obiettivo a caso, che vede solo sul suo telefono. Chi la completa fa vincere tutta la sua alleanza.' : 'Si vince solo eliminando i nemici.'}</small>` +
      (DM.scenAlps(S.id) ? '<b>🏔️ Carte della montagna</b><span class="seg" role="group" aria-label="Carte della montagna">' + seg('mcard', 1, 'Sì', o.mcard !== 0) + seg('mcard', 0, 'No', o.mcard === 0) + '</span>' +
        `<small class="sub">${o.mcard !== 0 ? MCARD_ON : MCARD_OFF}</small>` : '') + '</div>');
  }
  // Scenari: quale scenario, quale stato giochi, il livello dei bot
  // "Prova la rete": quali strade funzionano da questo dispositivo (per capire perché due dispositivi non si collegano)
  let netChk = null;   // null, 'run' oppure il risultato di DM.netCheck
  function netCheckCard() {
    const line = (ok, t) => `<li>${ok ? '✅' : '❌'} ${t}</li>`, r = netChk;
    let h = '<div class="card netcheck"><b>🔍 Prova la rete</b><small class="sub">Non riuscite a collegarvi? Premi qui su ogni dispositivo: in pochi secondi vedi quali strade funzionano.</small>';
    if (r === 'run') h += '<p class="msg">Provo la rete…</p>';
    else if (r) {
      h += '<ul class="chk">' + line(r.sig, 'Il servizio che presenta i dispositivi') + line(r.casa, 'La strada dentro casa (stesso Wi-Fi)') +
        line(r.internet, 'La strada su internet') + line(r.ponte, 'Il ponte (quando le altre strade sono chiuse)') +
        line(r.msg, 'Il server dei messaggi (piano B)') + '</ul>';
      const none = !r.casa && !r.internet && !r.ponte;   // nessuna strada diretta: il browser blocca WebRTC
      h += '<small class="sub">' + (r.msg ? (none ? 'Questo browser blocca i collegamenti diretti (spesso è un’estensione per la privacy o una VPN), ma non importa: si gioca tramite il server dei messaggi.' :
          'Si può giocare: se la strada diretta non va, il gioco passa da solo al server dei messaggi.') :
        !r.sig && none ? 'Non riesco a raggiungere niente: controlla la connessione a internet.' :
        'Il server dei messaggi non risponde: si può giocare solo se la strada diretta funziona. Se non va, riprova più tardi.') + '</small>';
    }
    return h + '<div class="stack">' + b('mprova', r === 'run' ? '⏳ Provo…' : '🔍 Prova la rete') + '</div></div>';
  }
  async function runNetCheck() {
    if (netChk === 'run') return;
    netChk = 'run'; DM.showMenu('multi');
    let r; try { r = await DM.netCheck(); } catch (e) { r = { sig: false, casa: false, internet: false, ponte: false, msg: false }; }
    netChk = r; if (cur === 'multi') DM.showMenu('multi');
  }
  // ⏳ la Macchina del tempo: le guerre (gli scenari) e, col Laboratorio, le battaglie storiche (subito dopo la guerra dello stesso periodo).
  // Due filtri (solo col Laboratorio): il tipo (guerra, battaglia, assedio) e l'epoca
  const TIME_TYPES = [['tutti', 'Tutti'], ['guerra', '🌍 Guerra'], ['battaglia', '⚔️ Battaglia'], ['assedio', '🏰 Assedio']];
  const TIME_ERAS = [['tutte', 'Tutte'], ['antica', '🏛️ Antichità'], ['medioevo', '🏰 Medioevo'], ['polvere', '💥 Polvere da sparo'], ['moderna', '🏭 Moderna']];
  let tFil = 'tutti', eFil = 'tutte';
  function timeAll() {
    const H = DM.histList ? DM.histList(lab()) : [], out = [], hist = h => ({ id: h.id, H: h, type: h.type, era: h.mode, label: (h.type === 'assedio' ? '🏰 ' : '⚔️ ') + h.label });
    DM.scenarioList(lab()).forEach(S => { out.push({ id: S.id, S, type: 'guerra', era: S.era || 'moderna', label: S.emoji + ' ' + S.name }); H.filter(h => h.after === S.id).forEach(h => out.push(hist(h))); });
    H.filter(h => !out.some(z => z.id === h.id)).forEach(h => out.push(hist(h)));
    return out;
  }
  const timeShown = () => timeAll().filter(z => (!lab() || tFil === 'tutti' || z.type === tFil) && (!lab() || eFil === 'tutte' || z.era === eFil));
  const timeById = id => DM.scenarioById(id) || (DM.HIST && DM.HIST[id]) || null;
  function timeFilters() {
    if (!lab()) return '';
    const seg = (act, L, cur, name) => `<span class="seg wide" role="group" aria-label="${name}">` + L.map(([k, t]) => `<button type="button" data-m="${act}" data-arg="${k}" aria-pressed="${cur === k}"${cur === k ? ' class="on"' : ''}>${t}</button>`).join('') + '</span>';
    return '<div class="card"><b>🧪 Cerca</b><small class="sub">Tipo</small>' + seg('tfil', TIME_TYPES, tFil, 'Tipo') + '<small class="sub">Epoca</small>' + seg('efil', TIME_ERAS, eFil, 'Epoca').replace('seg wide', 'seg wide modes') + '</div>';
  }
  function scenarioCards() {
    const A = timeShown(), z0 = A.find(z => z.id === scen) || A[0],   // all'inizio: la data più antica
      e = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);   // 🧪 gli scenari antichi solo col Laboratorio
    if (!z0) return timeFilters() + '<div class="card"><p class="note">Con questi filtri non c’è ancora niente: prova un altro tipo o un’altra epoca.</p></div>';
    if (z0.id !== scen) { scen = z0.id; sides = [0]; }
    const dates = '<div class="card"><b>⏳ Dove e quando vuoi andare?</b><span class="seg wide dates" role="group" aria-label="Dove e quando">' +
      A.map(z => `<button type="button" data-m="scen" data-arg="${z.id}" aria-pressed="${z.id === scen}"${z.id === scen ? ' class="on"' : ''}>${e(z.label)}</button>`).join('') + '</span>';
    const who = '<div class="card"><b>Chi gioca?</b><span class="seg" role="group" aria-label="Chi gioca">' +
        [[0, '👤 Solo io'], [1, '👥 Più persone']].map(([k, t]) => `<button type="button" data-m="smulti" data-arg="${k}" aria-pressed="${smulti === !!k}"${smulti === !!k ? ' class="on"' : ''}>${t}</button>`).join('') + '</span>';
    const lvl = '<div class="card"><b>Livello dei bot</b><span class="seg wide" role="group" aria-label="Livello dei bot">' +
        Object.keys(DM.BOT_LEVELS).map(k => `<button type="button" data-m="slvl" data-arg="${k}" aria-pressed="${slvl === k}"${slvl === k ? ' class="on"' : ''}>${DM.BOT_LEVELS[k]}</button>`).join('') + '</span></div>';
    if (z0.H) {   // 🧪 una battaglia storica: gli eserciti già schierati, si sceglie da che parte stare
      const H = z0.H;
      return timeFilters() + dates + `<small class="sub">${H.intro}</small><small class="sub">Si gioca con le truppe ${({ antica: 'dell’<b>🏛️ Antichità</b>', medioevo: 'del <b>🏰 Medioevo</b>', polvere: 'della <b>💥 Polvere da sparo</b>' })[H.mode] || ''}${H.borrowed ? ', più ' + H.borrowed : ''}, senza comprare niente: gli eserciti sono già schierati come nella storia vera.</small></div>` +
        who + '<small class="sub">' + (smulti ? 'Giocate in due sullo stesso telefono, passandovelo a turno: ognuno tocca la sua parte.' : 'Guidi una parte, l’altra è un bot.') + '</small></div>' +
        '<div class="card"><b>' + (smulti ? 'Quali parti guidate?' : 'Da che parte stai?') + '</b><div class="scenlist">' + H.sides.map((z, o) =>
          `<button type="button" class="scenside${sides.includes(o) ? ' on' : ''}" data-m="sside" data-arg="${o}" aria-pressed="${sides.includes(o)}"><i class="dot" style="background:${DM.PLAYER_COLORS[o]}"></i><b>${z.flag} ${e(z.name)}</b><small>${e(z.desc)}</small></button>`).join('') + '</div></div>' +
        lvl + `<div class="card"><b>🏆 Come si vince</b><small class="sub">${H.rulesText}</small></div>`;
    }
    const S = z0.S;
    const team = o => S.teams[o] ? S.sides.filter((z, i) => i !== o && S.teams[i] === S.teams[o]).map(z => z.name) : [];
    return timeFilters() + dates +
        `<small class="sub">${e(S.intro)}</small>${S.era ? eraNote(S) : ''}</div>` +
      who + '<small class="sub">' + (smulti ? 'Giocate in più persone sullo stesso telefono, passandovelo a turno: ognuno tocca lo stato che vuole guidare. Gli stati che nessuno sceglie sono bot. L’obiettivo segreto di ognuno si vede solo durante il suo turno.' : 'Guidi uno stato, tutti gli altri sono bot.') + '</small></div>' +
      '<div class="card"><b>' + (smulti ? 'Quali stati guidate?' : 'Quale stato vuoi guidare?') + '</b><div class="scenlist">' + S.sides.map((z, o) =>
        `<button type="button" class="scenside${sides.includes(o) ? ' on' : ''}" data-m="sside" data-arg="${o}" aria-pressed="${sides.includes(o)}"><i class="dot" style="background:${z.col}"></i><b>${e(z.name)}</b>` +
        `<small>${e(z.desc)}${team(o).length ? ' Alleati: ' + e(team(o).join(', ')) + '.' : ''}</small></button>`).join('') + '</div></div>' +
      lvl + (S.goals ? goalCard() : '') + (DM.scenAlps(S.id) ? mcardCard() : '');
  }
  // carte della montagna: sì / no (solo negli scenari con le Alpi)
  const MCARD_ON = 'Chi entra in Alta montagna (la cresta delle Alpi) pesca una carta della montagna: valanghe, bufere, frane, ma anche sentieri e cime da cui si vede lontano.', MCARD_OFF = 'Si attraversano le Alpi senza pescare carte.';
  function mcardCard() {
    return '<div class="card"><b>🏔️ Carte della montagna</b><span class="seg" role="group" aria-label="Carte della montagna">' +
      [[1, 'Sì'], [0, 'No']].map(([k, t]) => `<button type="button" data-m="smcard" data-arg="${k}" aria-pressed="${smcard === !!k}"${smcard === !!k ? ' class="on"' : ''}>${t}</button>`).join('') +
      '</span><small class="sub">' + (smcard ? MCARD_ON : MCARD_OFF) + '</small></div>';
  }
  // obiettivi segreti: sì / no
  function goalCard() {
    return '<div class="card"><b>🎯 Obiettivi segreti</b><span class="seg" role="group" aria-label="Obiettivi segreti">' +
      [[1, 'Sì'], [0, 'No']].map(([k, t]) => `<button type="button" data-m="sgoal" data-arg="${k}" aria-pressed="${sgoal === !!k}"${sgoal === !!k ? ' class="on"' : ''}>${t}</button>`).join('') +
      '</span><small class="sub">' + (sgoal ? 'Ogni stato pesca una carta a caso con un obiettivo segreto (solo lui la vede). Chi lo completa fa vincere tutta la sua alleanza. Si vince anche eliminando i nemici.' : 'Si vince solo eliminando i nemici.') + '</small></div>';
  }
  // quale epoca usa lo scenario
  function eraNote(S) { return S.era === 'antica' ? '<small class="sub">Si gioca nell’<b>🏛️ Antichità</b> (Legionari, Cavalieri, Elefanti, Catapulte e Triremi), con 8 mosse e 8 spari dal primo giro. Ogni giro sono 3 mesi: gli anni vanno all’indietro, verso Cristo.</small>' : S.era === 'medioevo' ? '<small class="sub">Si gioca nel <b>🏰 Medioevo</b> (Fanti, Balestrieri, Cavalieri in armatura, Trabucchi e Arieti), con 8 mosse e 8 spari dal primo giro. È uno scenario storico: niente Maghi e Draghi, ma i Frati che curano i feriti.</small>' : S.era === 'polvere' ? '<small class="sub">Si gioca nella <b>💥 Polvere da sparo</b> (Moschettieri, Ussari, Cannoni, Fregate e Vascelli), con 8 mosse e 8 spari dal primo giro.</small>' : ''; }
  // 🧪 una battaglia storica
  function startHist(H) {
    $('menuBody').innerHTML = title + '<p class="msg center">Preparo il campo…</p>';
    setTimeout(() => {
      const G = DM.newHist(H.id, sides.slice(), slvl);
      G.looks = G.players.map((q, i) => i === sides[0] ? { self: true } : null);
      const me = DM.Profiles.me(); if (me) G.owner = me.id;
      const slot = DM.Slots.create(DM.serialize(G));
      DM.playGame(G, slot);
      DM.ui.msg = `${H.type === 'assedio' ? '🏰' : '⚔️'} <b>${H.label}</b>: ${sides.length > 1 ? 'guidate ' + sides.map(o => G.names[o]).join(' e ') : 'guidi i ' + G.names[sides[0]]}.<br>${H.intro}<br><small class="fact">🏆 ${H.rulesText}</small>` +
        (slot ? '' : '<br>Attenzione: qui non riesco a salvare la partita nel telefono. Usa "Scarica file" in Salvataggi.');
      DM.redraw();
    }, 30);
  }
  function startScenario() {
    if (!timeShown().some(z => z.id === scen)) return;   // (con questi filtri non c'è niente)
    if (DM.HIST && DM.HIST[scen]) return startHist(DM.HIST[scen]);
    $('menuBody').innerHTML = title + '<p class="msg center">Preparo la mappa…</p>';
    setTimeout(() => {
      const S = DM.scenarioById(scen), G = DM.newScenario(scen, sides.slice(), slvl, { goals: sgoal, mcards: smcard });   // 1812, 1860, 1861 nella Polvere da sparo, Roma nell'Antichità
      G.looks = G.players.map((q, i) => i === sides[0] ? { self: true } : null);
      const me = DM.Profiles.me(); if (me) G.owner = me.id;
      const slot = DM.Slots.create(DM.serialize(G));
      DM.playGame(G, slot);
      DM.ui.msg = `${S.emoji} <b>${S.name}</b>: ${sides.length > 1 ? 'guidate ' + sides.map(o => G.names[o]).join(', ') : 'guidi ' + G.names[sides[0]]}.` + (!sides.includes(G.p) ? ' Comincia ' + G.names[G.p] + '.' : '') + `<br><small class="fact">💡 Lo sapevi? ${S.fact}</small>` +
        (slot ? '' : '<br>Attenzione: qui non riesco a salvare la partita nel telefono. Usa "Scarica file" in Salvataggi.');
      DM.redraw();
    }, 30);
  }

  // Chi gioca: persona o bot (con il livello), per ogni giocatore
  function whoCard() {
    const lv = DM.BOT_LEVELS;
    // il tuo profilo va sempre a una persona: se il suo giocatore diventa un bot, passa alla prima persona senza profilo
    const person = i => !who[i];
    for (let i = 0; i < 6; i++) if (prof[i] === 'me' && (i >= np || !person(i))) prof[i] = '';
    if (!prof.some(x => x === 'me')) { const i = Array.from({ length: np }, (_, j) => j).find(j => person(j) && !prof[j]); if (i !== undefined) prof[i] = 'me'; }
    // Classico: per ora solo persone (i bot arriveranno più avanti)
    return '<b>Chi gioca?</b><small class="sub">I bot giocano da soli, con le stesse regole.</small>' + Array.from({ length: np }, (_, i) => {
      const bot = who[i], name = bot ? DM.BOT_NAMES[i] : 'Giocatore ' + (i + 1);
      return `<div class="who-row"><span class="pname"><i style="background:${DM.PLAYER_COLORS[i]}"></i>${name}${isSiege() ? (i ? ' 🛡️' : ' ⚔️') : ''}</span>` +
        `<span class="seg" role="group" aria-label="${name}: persona o bot">` +
        `<button type="button" data-m="who" data-arg="${i}:" aria-pressed="${!bot}"${!bot ? ' class="on"' : ''}>Persona</button>` +
        `<button type="button" data-m="who" data-arg="${i}:${bot || lastLvl[i]}" aria-pressed="${!!bot}"${bot ? ' class="on"' : ''}>Bot</button></span>` +
        (bot ? `<select data-lvl="${i}" aria-label="Livello di ${name}">${Object.keys(lv).map(k => `<option value="${k}"${k === bot ? ' selected' : ''}>${lv[k]}</option>`).join('')}</select>` : personSel(i)) + '</div>' + (bot ? '' : guestIn(i));
    }).join('');
  }
  // persona: con quale profilo gioca
  function personSel(i) {
    const me = DM.Profiles.me(), o = DM.Profiles.others();
    const opts = [['me', me ? '👤 ' + me.name + ' (tu)' : '👤 Tu']].concat(o.map(p => [String(p.id), '👤 ' + p.name]), [['', 'Senza profilo'], ['guest', 'Amico ospite (codice)']]);
    return `<select data-prof="${i}" aria-label="Profilo del giocatore ${i + 1}">${opts.map(([v, t]) => `<option value="${v}"${prof[i] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  }
  const guestIn = i => who[i] || prof[i] !== 'guest' ? '' :
    `<input type="text" class="codein guest" data-gcode="${i}" value="${gcode[i]}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Codice dell’amico (giocatore ${i + 1})">`;
  // i profili dei giocatori per la partita: G.looks e i nomi (errore se un codice ospite non va)
  function looksFor(n) {
    const looks = [], names = [];
    for (let i = 0; i < n; i++) {
      if (who[i]) { looks.push(null); names.push(null); continue; }
      const k = prof[i];
      if (k === 'me') { const me = DM.Profiles.me(); looks.push({ self: true }); names.push(me ? me.name : null); }
      else if (k === 'guest') {
        const d = DM.readProfileCode(gcode[i]);
        if (!d) return { err: 'Il codice dell’amico (giocatore ' + (i + 1) + ') non va: controllalo.' };
        const me = DM.Profiles.me();
        if (me && d.id === me.id) return { err: 'Il codice del giocatore ' + (i + 1) + ' è il tuo: l’amico deve scrivere il suo.' };
        if (looks.some(z => z && z.pid === d.id)) return { err: 'Lo stesso codice è scritto due volte.' };
        looks.push(DM.lookFromProfile(d)); names.push(d.name);
      } else if (k) {
        const p = DM.Profiles.others().find(z => String(z.id) === k);
        if (p) { looks.push(DM.lookFromProfile(p)); names.push(p.name); } else { looks.push(null); names.push(null); }
      } else { looks.push(null); names.push(null); }
    }
    return { looks, names };
  }
  const redrawWho = () => { const c = $('whoCard'); if (c) c.innerHTML = whoCard(); };

  // ---- 🧪 la Battaglia: tipo di partita e grandezza (solo col Laboratorio, nelle epoche e in Damamondo) ----
  const isSiege = () => lab() && !regni && gtype === 'assedio' && !!DM.SIEGE_MODES && DM.SIEGE_MODES.includes(mode);   // 🧪 l'Assedio (js/siege.js): in Damamondo (moderno) e nelle epoche antiche
  const isBat = () => isSiege() || (lab() && !regni && gtype === 'battaglia' && DM.BATTLE_MODES && DM.BATTLE_MODES.includes(mode));
  function battleCards() {
    if (!lab() || regni || !DM.BATTLE_MODES || !DM.BATTLE_MODES.includes(mode)) return '';
    const seg = (m, cur, list) => list.map(([k, t, off]) => `<button type="button" data-m="${m}" data-arg="${k}" aria-pressed="${cur === k}"${cur === k ? ' class="on"' : ''}${off ? ' disabled' : ''}>${t}</button>`).join('');
    const S = DM.BATTLE_SIZES, z = S[bsize];
    return '<div class="card"><b>🧪 Tipo di partita</b><span class="seg wide" role="group" aria-label="Tipo di partita">' +
      seg('gtype', gtype, [['guerra', 'Guerra'], ['battaglia', '⚔️ Battaglia'], ['assedio', '🏰 Assedio', !(DM.SIEGE_MODES && DM.SIEGE_MODES.includes(mode))]]) + '</span>' +
      (gtype === 'assedio' ? '<small class="sub">' + (isSiege() && mode === 'normale' ? 'In due: il Giocatore 1 attacca, il Giocatore 2 difende una città di oggi, con barriere di cemento, posti di blocco e bunker. Chi difende ha meno punti e si schiera dentro la città; chi attacca sceglie da che lato arrivare. I Carrarmati aprono le barriere e gli Elicotteri ci volano sopra. Chi attacca vince se tiene la piazza con una truppa di terra per 2 turni o se distrugge la città; chi difende, se resiste fino all’ultimo giro.' : isSiege() ? 'In due: il Giocatore 1 attacca, il Giocatore 2 difende una città con le mura. Chi difende ha meno punti e si schiera dentro le mura; chi attacca sceglie da che lato arrivare e ha le macchine da guerra. Chi attacca vince se tiene la piazza della città per 2 turni o se la distrugge; chi difende, se resiste fino all’ultimo giro.' : 'L’Assedio qui non c’è.') + '</small>' :
      gtype === 'battaglia' ? '<small class="sub">Niente città, miniere e soldi: ognuno ha dei punti per comprare il suo esercito e lo schiera nella sua zona di partenza, senza vedere quello degli altri. Vince chi distrugge tutte le truppe nemiche (o, allo scadere dei giri, chi ne ha di più in campo).</small>' :
        '<small class="sub">La partita di sempre: città, miniere, soldi e conquiste.</small>') + '</div>' +
      (isSiege() ? '<div class="card"><b>Grandezza</b><span class="seg wide" role="group" aria-label="Grandezza dell’assedio">' +
        seg('bsize', bsize, Object.keys(S).map(k => [k, S[k].name])) + '</span>' +
        `<small class="sub">${z.sz === 30 ? '1 foglio' : (z.sz / 30) ** 2 + ' fogli'} (${z.sz} × ${Math.round(z.sz * .7)} cm) · ${mode === 'normale' ? 'città larga' : 'mura larghe'} circa ${DM.SIEGE[bsize].r * 2} cm · chi attacca ${Math.round(z.pts * (ring ? DM.SIEGE_RING : 1))} punti, chi difende ${Math.round(z.pts * DM.siegeDef(bsize, '', mode === 'normale'))} (in pianura ${Math.round(z.pts * DM.siegeDef(bsize, 'pianura', mode === 'normale'))}) · ${z.lim} mosse e ${z.lim} spari per turno · ${DM.SIEGE[bsize].rounds} giri</small></div>` +
        '<div class="card"><b>La città è già circondata?</b><span class="seg wide" role="group" aria-label="La città è già circondata">' +
        seg('ring', ring ? 'si' : 'no', [['no', 'No'], ['si', 'Sì']]) + '</span>' +
        `<small class="sub">${ring ? 'Chi attacca si schiera su tutti e quattro i lati, ma ha l’' + Math.round(DM.SIEGE_RING * 100) + '% dei punti.' : 'Chi attacca arriva da un lato solo, che sceglie lui mettendo la prima truppa.'}</small></div>` : '') +
      (gtype === 'battaglia' ? '<div class="card"><b>Grandezza</b><span class="seg wide" role="group" aria-label="Grandezza della battaglia">' +
        seg('bsize', bsize, Object.keys(S).map(k => [k, S[k].name])) + '</span>' +
        `<small class="sub">${z.pts} punti a testa · ${z.sz === 30 ? '1 foglio' : (z.sz / 30) ** 2 + ' fogli'} (${z.sz} × ${Math.round(z.sz * .7)} cm) · ${z.lim} mosse e ${z.lim} spari per turno</small></div>` +
        '<div class="card"><b>Giri</b><span class="seg wide" role="group" aria-label="Quanti giri">' +
        seg('giri', giri, Object.keys(DM.BATTLE_ROUNDS).map(k => [k, DM.BATTLE_ROUNDS[k].name])) + '</span>' +
        `<small class="sub">${DM.battleRounds(bsize, giri) ? 'Al massimo ' + DM.battleRounds(bsize, giri) + ' giri: allo scadere vince chi ha più punti di truppe in campo.' : 'Senza limite: si combatte finché resta un esercito solo.'}</small></div>` : '');
  }

  let cur = 'home', pmode = '';
  // 🧪 la mappa nuova (generatore 7, js/mappa7.js): col Laboratorio si sceglie, e parte accesa
  const labMap = () => lab() ? '<label>🧪 Mappa <select id="mgen"><option value="7" selected>Nuova</option><option value="6">Quella di prima</option></select></label>' : '';
  const labMapNote = () => lab() ? ' 🧪 La mappa nuova è in prova (coste seghettate, penisole, golfi, isole a gruppi, fiumi e laghi veri): lo stesso numero dà una mappa diversa da quella di prima.' : '';
  const lab = () => !!DM.Prefs.get('lab');   // il 🧪 Laboratorio (Impostazioni: 5 tocchi sulla versione)
  DM.showMenu = function (screen) {
    cur = screen || 'home';
    if (cur !== 'locale' && cur !== 'profilo') asking = null;
    $('game').hidden = true; $('menu').hidden = false; document.body.classList.remove('ingame');
    if (DM.Music) DM.Music.setScene('menu');
    $('menu').className = 'menu p-' + cur + (cur === 'regole' ? ' long' : '') + (DM.Prefs.get('anim') ? '' : ' still');   // still: con le animazioni spente anche lo sfondo sta fermo
    if (DM.applyLook) DM.applyLook(null);   // nel menu i colori normali
    if (DM.Chat) DM.Chat.close();
    if (DM.trophySecrets) DM.trophySecrets();
    $('menuBody').innerHTML = SCREENS[cur]();
    // le date della Macchina del tempo scorrono di lato: si vede sempre quella scelta
    const d = document.querySelector('#menuBody .seg.dates .on');
    if (d) d.parentNode.scrollLeft += d.getBoundingClientRect().left - d.parentNode.getBoundingClientRect().left - 6;
    if (cur === 'personalizza') capPreviews();
    msg = '';
    window.scrollTo(0, 0);
    if (DM.Mail && DM.Mail.menuShown) DM.Mail.menuShown();   // il pallino della 📬 Posta e la lettera grande nuova
  };
  DM.menuPage = () => cur;

  function start() {
    if (isBat()) {   // 🧪 la Battaglia: il campo dipende solo dalla grandezza e dal numero
      const raw = $('seed').value.trim(), seed = raw !== '' && isFinite(+raw) ? Math.max(0, Math.floor(+raw)) : Math.floor(Math.random() * 9999) + 1;
      np = Math.min(np, DM.BATTLE_MAX_PLAYERS);
      if (isSiege()) { np = 2; return startWith({ bat: bsize, sz: DM.BATTLE_SIZES[bsize].sz, mode: mode === 'normale' ? undefined : mode, siege: true, ring }, seed); }   // 🧪 l'Assedio
      return startWith({ bat: bsize, sz: DM.BATTLE_SIZES[bsize].sz, mode: mode === 'normale' ? undefined : mode, giri }, seed);
    }
    const cl = mode === 'classico' && DM.Secrets.hasOrig(), zm = mode === 'zombie';
    const opts = cl ? { isl: +$('isl').value, mode: 'classico' } : { isl: +$('isl').value, hum: +$('hum').value, temp: +$('tmp').value, comp: +$('cmp').value };
    if (lab() && $('mgen') && $('mgen').value === '7') opts.gen = 7;   // 🧪 la mappa nuova
    if (zm) { opts.mode = 'zombie'; np = 2; who[0] = ''; who[1] = zlvl; }   // tu contro gli zombi (il giocatore 2)
    if (mode === 'antica' || mode === 'medioevo' || mode === 'polvere') opts.mode = mode;   // le epoche: Antichità, Medioevo e Polvere da sparo
    if (!cl && !zm && $('evt') && $('evt').value === '1') opts.events = 1;
    const dip = !zm && lab() ? 3 | (isRegni() ? 4 : 0) : 0;   // 🧪 col Laboratorio guerra e pace (1) e la Storia (2) ci sono sempre; 4 = 👑 Regni   // 🧪 guerra e pace (1) e la Storia (2): non vanno nelle opzioni della mappa, si mettono dopo   // carte dei giri (le mappe segrete restano le stesse: "events" non cambia la mappa)
    // numero mappa: vuoto = a caso; lo 0 vale (mappe segrete)
    const raw = $('seed').value.trim(), seed = raw !== '' && isFinite(+raw) ? Math.max(0, Math.floor(+raw)) : Math.floor(Math.random() * 9999) + 1;
    // il 6 dà la mappa originale solo dopo aver trovato tutte le mappe segrete (resta scritto nella partita salvata)
    if (seed === 6 && raw !== '' && DM.Secrets.allFound()) opts.orig = 1;
    if (cl && $('clmap').value === 'orig') { opts.orig = 1; return startWith(opts, 6, false, dip); }
    // numeri troppo grandi: oltre il limite il numero non sarebbe più preciso. Il più grande fatto di soli 9 si apre più avanti.
    const tooBig = raw !== '' && seed === DM.SYMBOL_SEED && !DM.Secrets.hasOrig() ? '🔒 Numero troppo grande… per ora. Ritorna più avanti.' : '';
    if (tooBig) {
      let m = $('seedMsg');
      if (!m) { m = document.createElement('p'); m.id = 'seedMsg'; m.className = 'msg'; $('seed').closest('.card').appendChild(m); }
      m.textContent = tooBig; $('seed').focus();
      return;
    }
    startWith(opts, seed, false, dip);
  }
  function startWith(opts, seed, ready, dip) {
    if (!ready) {   // prima si controllano le firme dei regali (amici ospiti e altri profili del telefono), poi si parte
      const list = DM.Profiles.others().concat(gcode.slice(0, np).map((c, i) => prof[i] === 'guest' ? DM.readProfileCode(c) : null));
      DM.Gifts.prepare(list).then(() => startWith(opts, seed, true, dip), () => startWith(opts, seed, true, dip));
      return;
    }
    const L = looksFor(np);
    if (L.err) {
      let m = $('seedMsg');
      if (!m) { m = document.createElement('p'); m.id = 'seedMsg'; m.className = 'msg'; $('whoCard').appendChild(m); }
      m.textContent = L.err; return;
    }
    $('menuBody').innerHTML = title + '<p class="msg center">Creo la mappa…</p>';
    setTimeout(() => {
      const G = DM.newGame(opts, seed);
      DM.setPlayers(G, np);
      for (let i = 0; i < np; i++) if (who[i]) DM.setBot(G, i, who[i]);
      if (dip & 4) G.regni = 1;   // 🧪 👑 Regni (prima della pace: lì i bot cominciano in pace)
      if (dip & 1) DM.dipSetup(G);
      if (dip & 2) DM.storySetup(G);   // 🧪 📜 la Storia
      if (opts.bat) DM.battleSetup(G, opts.bat);   // 🧪 la Battaglia: punti, ponti e schieramento
      if (opts.mode === 'zombie') { G.names[1] = 'Zombi'; G.zb = { o: 1, lvl: zlvl, nests: 3, regrow: [], pause: 0, best: 0, kills: 0, killed: {} }; }
      // profili: nomi, medaglie e premi di chi gioca; i trofei vanno solo al profilo attivo
      G.looks = L.looks; L.names.forEach((n, i) => { if (n) G.names[i] = n; });
      const me = DM.Profiles.me(); if (me) G.owner = me.id;
      const slot = DM.Slots.create(DM.serialize(G));
      DM.playGame(G, slot);
      if (opts.siege && DM.siegeGroundText) { DM.ui.msg = DM.siegeGroundText(G); DM.redraw(); }   // 🧪 l'Assedio: com'è il terreno della città
      if (G.map.symbol && opts.mode !== 'classico') {   // la mappa del simbolo (sfondo dell'icona e del menu)
        DM.ui.msg = '⭐ Hai trovato la mappa del simbolo di Damamondo: è quella dietro la stella dell’icona e sullo sfondo del menu!' +
          '<br><small class="fact">💡 Lo sapevi? È la mappa numero 7 con tutte le opzioni medie: in Damamondo ogni numero è come un seme, e dallo stesso seme nasce sempre lo stesso mondo.</small>' +
          // col 6 (prima dello sblocco) un indizio: questo numero nasconde ancora qualcosa
          (G.seed === 6 ? '<br><small class="fact">🔒 Questo numero non ha ancora detto la sua ultima parola… Ritorna più avanti.</small>' : '');
        DM.redraw();
      }
      if (G.map.secret && opts.mode !== 'classico') {   // mappa segreta trovata!
        const s2 = DM.secretInfo(G.map.secret), first = DM.Secrets.found(G.map.secret), n = DM.Secrets.list().length;
        if (DM.trophySecrets) DM.trophySecrets();
        if (G.map.secret === 'originale') DM.ui.msg = `${s2.emoji} Hai trovato ${s2.name}!` + (first ? ' Premi sbloccati: la sigla epica 🎺 e la capitale dorata ⭐ (si accendono in Personalizza 🎨), e una modalità nuova: Damamondo Classico 🏛️ (in Nuova partita).' : '');
        else {
          const k = n - (DM.Secrets.hasOrig() ? 1 : 0), tot = DM.SECRETS.length;
          DM.ui.msg = `${s2.emoji} Hai trovato una mappa segreta: ${s2.name}!` + (first ? ` Mappe segrete trovate: ${k} di ${tot} ${DM.Secrets.medal(k)}` + (k === tot ? ' Hai sbloccato qualcosa: guarda nell’Esploratore 🧭' : '') : '');
        }
        if (s2.fact) DM.ui.msg += `<br><small class="fact">💡 Lo sapevi? ${s2.fact}</small>`;
        // fanfara: grande per la mappa originale e quando le hai trovate tutte, normale per una nuova, piccola se l'avevi già trovata
        if (DM.Sfx) DM.Sfx.play(!first ? 'capNew' : G.map.secret === 'originale' || (DM.Secrets.allFound() && !DM.Secrets.hasOrig()) ? 'secretBig' : 'secret');
        DM.redraw();
      }
      if (!slot) { DM.ui.msg = 'Attenzione: qui non riesco a salvare la partita nel telefono. Usa "Scarica file" in Salvataggi.'; DM.redraw(); }
    }, 30);
  }

  const ACT = {
    home: () => DM.showMenu('home'), gioca: () => DM.showMenu('gioca'), multi: () => DM.showMenu('multi'),
    mcrea: () => { DM.Online.create(); },
    mprova: runNetCheck,
    mentra: () => { const v = $('mcode') ? $('mcode').value : ''; DM.Online.join(v); },
    mesci: () => { DM.Online.leave(); DM.Online.status = ''; DM.showMenu('multi'); },
    mnp: n => DM.Online.setNp(+n),
    mseat: a => { const [i, k] = a.split(':'); DM.Online.setSeat(+i, k, 'normale'); },
    mmode: m => DM.Online.setMode(m),
    mbat: a => { const [k, v] = a.split('='); DM.Online.setBat(k, v); },
    mside: k => DM.Online.side(+k),
    msopt: a => { const [k, v] = a.split('='); DM.Online.setScenOpt(k, v); },
    mtip: a => { const [k, v] = a.split('='); DM.Online.suggest(k, k === 'np' ? +v : /^opt:/.test(k) ? +v : v); },
    mtipsi: id => DM.Online.tipAnswer(id, true),
    mtipno: id => DM.Online.tipAnswer(id, false),
    mvia: () => DM.Online.start(),
    mrientra: c => DM.Online.join(c),
    mcopia: () => { const c = DM.Online.room && DM.Online.room.code; if (c && navigator.clipboard) navigator.clipboard.writeText(c).then(() => { DM.Online.status = '📋 Codice copiato: ' + c; DM.Online.changed(); }, () => {}); },
    mcondividi: () => { const c = DM.Online.room && DM.Online.room.code; if (c && navigator.share) navigator.share({ title: 'Damamondo', text: 'Gioca con me a Damamondo! Apri il gioco, vai in Gioca → Multiplayer → Entra con un codice e scrivi: ' + c, url: 'https://leoj0i.github.io/Damamondo/' }).catch(() => {}); },
    tutorial: () => DM.Tutorial.start(), tutno: () => { DM.Prefs.set({ tutAsk: 'no' }); DM.showMenu('home'); },
    locale: () => DM.showMenu('locale'), regole: () => DM.showMenu('regole'), segreti: () => DM.showMenu('segreti'),
    trofei: () => DM.showMenu('trofei'), personalizza: () => DM.showMenu('personalizza'),
    // ---- profilo ----
    profilo: () => { pmode = ''; DM.showMenu('profilo'); },
    pcrea: () => { const n = $('pname').value.trim(); if (!n) { msg = 'Scrivi un nome.'; return DM.showMenu('profilo'); } DM.Profiles.create(n); msg = '👤 Profilo creato! Benvenuto, ' + DM.Profiles.me().name + '.'; DM.showMenu('profilo'); },
    pcodice: () => { pmode = pmode === 'codice' ? '' : 'codice'; DM.showMenu('profilo'); },
    pcopia: () => {
      const t = $('mycode').textContent;
      try { navigator.clipboard.writeText(t).then(() => { const m = $('copied'); if (m) m.hidden = false; }, () => {}); } catch (e) { /* si copia a mano */ }
      const r = document.createRange(); r.selectNodeContents($('mycode')); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    },
    prinomina: () => { pmode = pmode === 'rinomina' ? '' : 'rinomina'; DM.showMenu('profilo'); },
    psalvanome: () => { const n = $('pname').value.trim(); if (n) DM.Profiles.rename(n); pmode = ''; DM.showMenu('profilo'); },
    pnuovo: () => { pmode = 'nuovo'; DM.showMenu('profilo'); },
    pannulla: () => { pmode = ''; DM.showMenu('profilo'); },
    pnuovoSi: () => { const n = $('pname2').value.trim(); if (!n) { msg = 'Scrivi un nome.'; return DM.showMenu('profilo'); } DM.Profiles.createEmpty(n); pmode = ''; msg = '👤 Ora usi il profilo di ' + DM.Profiles.me().name + '.'; DM.showMenu('profilo'); },
    pusa: id => { DM.Profiles.use(+id); prof.fill(''); prof[0] = 'me'; msg = '👤 Ora usi il profilo di ' + DM.Profiles.me().name + '.'; DM.showMenu('profilo'); },
    pelimina: id => { asking = 'p' + id; DM.showMenu('profilo'); },
    peliminaNo: () => { asking = null; DM.showMenu('profilo'); },
    peliminaSi: id => { asking = null; DM.Profiles.remove(+id); prof.forEach((x, j) => { if (x === String(id)) prof[j] = ''; }); msg = 'Profilo eliminato.'; DM.showMenu('profilo'); },
    pregalo: () => {
      DM.Profiles.redeem($('pgift').value).then(r => {
        if (r.ok) { msg = '🎁 Regalo ricevuto: ' + (r.t === 'creatore' ? '👑 Creatore di Damamondo! Trovi il titolo “Creatore”, i colori Galassia e Corallo e la Stella cometa in 🎨 Personalizza.' : r.t); if (DM.Sfx) DM.Sfx.play('secretBig'); }
        else msg = r.err;
        DM.showMenu('profilo');
      });
    },
    pimporta: () => {
      const r = DM.Profiles.fromCode($('pcode').value);
      msg = r ? '👤 Bentornato, ' + r.name + '! Il profilo è pronto in questo telefono.' : 'Questo codice non va: controlla di averlo scritto tutto e giusto.';
      pmode = ''; DM.showMenu('profilo');
    },
    // Personalizza: "gruppo:premio" (la capitale dorata è l'impostazione "gold" di prima)
    look: a => {
      const [g, k] = a.split(':');
      if (g === 'pcomet') { if (!DM.Trophies.rewardOk('cometa')) return; DM.Prefs.set(Object.assign({ pcomet: !!k }, DM.Prefs.get('pcap') === 'cometa' ? { pcap: '' } : {})); if (DM.Sfx) DM.Sfx.play('capNew'); const y = window.scrollY; DM.showMenu('personalizza'); window.scrollTo(0, y); return; }
      if (g === 'pnames') { DM.Prefs.set({ pnames: !!k }); if (DM.Sfx) DM.Sfx.play('capNew'); const y = window.scrollY; DM.showMenu('personalizza'); window.scrollTo(0, y); return; }
      if (g === 'pbanner' || g === 'pmarch') { if (!DM.Trophies.rewardOk('stendardo')) return; DM.Prefs.set({ [g]: !!k }); if (DM.Sfx) DM.Sfx.play('capNew'); const y = window.scrollY; DM.showMenu('personalizza'); window.scrollTo(0, y); return; }
      if (g === 'theme') { if (!DM.Music || !DM.Music.themeOk(k)) return; DM.Music.setTheme(k); if (DM.Sfx) DM.Sfx.play('capNew'); const y = window.scrollY; DM.showMenu('personalizza'); window.scrollTo(0, y); return; }
      if (k && k !== 'oro' && !DM.Trophies.rewardOk(k)) return;
      if (g === 'pcap') DM.Prefs.set({ pcap: k === 'oro' ? '' : k, gold: k === 'oro' });
      else if (g === 'pstyle') DM.Prefs.set({ pstyle: k ? DM.REWARDS[k].style : '' });
      else DM.Prefs.set({ [g]: k });
      if (DM.Sfx) DM.Sfx.play('capNew');
      const y = window.scrollY; DM.showMenu('personalizza'); window.scrollTo(0, y);
    },
    nuova: () => { np = 2; DM.showMenu('nuova'); },
    epoch: k => { if (EPOCHS.includes(k)) mode = k; if (isSiege()) np = 2; if (isBat() && np > DM.BATTLE_MAX_PLAYERS) np = DM.BATTLE_MAX_PLAYERS; DM.showMenu('nuova'); },
    mode: m => { regni = m === 'regni' && lab(); const ep = EPOCHS.includes(mode) ? mode : 'normale'; mode = m === 'classico' && DM.Secrets.hasOrig() ? 'classico' : m === 'zombie' || m === 'scenario' ? m : EPOCHS.includes(m) ? m : ep; if (isSiege()) np = 2; if (isBat() && np > DM.BATTLE_MAX_PLAYERS) np = DM.BATTLE_MAX_PLAYERS; DM.showMenu('nuova'); },
    scen: k => { if (timeById(k)) { scen = k; sides = [0]; } DM.showMenu('nuova'); },
    tfil: k => { if (TIME_TYPES.some(z => z[0] === k)) tFil = k; DM.showMenu('nuova'); },
    efil: k => { if (TIME_ERAS.some(z => z[0] === k)) eFil = k; DM.showMenu('nuova'); },
    sside: k => {
      const S = timeById(scen), o = Math.max(0, Math.min(S.sides.length - 1, +k || 0));
      if (!smulti) sides = [o];
      else if (!sides.includes(o)) sides = sides.concat(o).sort((a, b) => a - b);
      else if (sides.length > 1) sides = sides.filter(x => x !== o);   // almeno uno stato resta a una persona
      DM.showMenu('nuova');
    },
    smulti: k => { smulti = k === '1' || k === 1; if (!smulti) sides = sides.slice(0, 1); DM.showMenu('nuova'); },
    slvl: k => { slvl = DM.BOT_LEVELS[k] ? k : 'normale'; DM.showMenu('nuova'); },
    sgoal: k => { sgoal = k === '1' || k === 1 || k === true; DM.showMenu('nuova'); },
    smcard: k => { smcard = k === '1' || k === 1 || k === true; DM.showMenu('nuova'); },
    iniziaScen: startScenario,
    zlvl: k => { zlvl = DM.ZOMBIE_LEVELS[k] ? k : 'normale'; DM.showMenu('nuova'); },
    gtype: k => { gtype = k === 'battaglia' || k === 'assedio' ? k : 'guerra'; if (isSiege()) np = 2; if (isBat() && np > DM.BATTLE_MAX_PLAYERS) np = DM.BATTLE_MAX_PLAYERS; DM.showMenu('nuova'); },
    ring: k => { ring = k === 'si'; DM.showMenu('nuova'); },
    bsize: k => { bsize = DM.BATTLE_SIZES[k] ? k : 'piccola'; DM.showMenu('nuova'); },
    giri: k => { giri = DM.BATTLE_ROUNDS[k] ? k : 'normali'; DM.showMenu('nuova'); },
    np: n => { np = +n; document.querySelectorAll('[data-m=np]').forEach(x => { x.classList.toggle('on', +x.dataset.arg === np); x.setAttribute('aria-pressed', +x.dataset.arg === np); }); redrawWho(); },
    who: a => { const [i, lvl] = a.split(':'); who[+i] = lvl; if (lvl) lastLvl[+i] = lvl; redrawWho(); },
    inizia: start,
    continua: id => {
      const s = DM.Slots.list().find(z => z.id === id);
      try {
        const H = DM.deserialize(s.text);
        if (H.net && H.nid && H.phase !== 'over') { DM.showMenu('multi'); DM.Online.resume(H, id); return; }   // partita online: si riapre la stanza
        DM.playGame(H, id);
      } catch (e) { msg = 'Questa partita non si apre: ' + e.message; DM.showMenu('locale'); }
    },
    // niente finestrine del browser (dentro alcune pagine sono bloccate): si chiede conferma nella pagina
    elimina: id => { asking = id; DM.showMenu('locale'); },
    eliminaNo: () => { asking = null; DM.showMenu('locale'); },
    eliminaSi: id => {
      asking = null;
      DM.Slots.remove(id);
      msg = DM.Slots.list().some(z => z.id === id) ? 'Non riesco a eliminarla: il telefono non lascia salvare qui.' : 'Partita eliminata.';
      DM.showMenu('locale');
    }
  };

  DM.startMenu = function () {
    // la stanza è cambiata: si ridisegna, tenendo quello che stavi scrivendo (codice e messaggio)
    if (DM.Online) DM.Online.on(() => {
      if (cur !== 'multi' || $('menu').hidden) return;
      const y = window.scrollY, v = $('mcode') ? $('mcode').value : '', sf = !!$('mseed') && document.activeElement === $('mseed'), sv = sf ? $('mseed').value : '', ci = () => document.querySelector('#menu .chatin'), w = ci() ? ci().value : '', f = !!ci() && document.activeElement === ci();
      DM.showMenu('multi'); window.scrollTo(0, y);
      if ($('mcode') && v) $('mcode').value = v;
      if ($('mseed') && sf) { $('mseed').value = sv; $('mseed').focus(); }   // stavi scrivendo il numero della mappa
      if (ci()) { ci().value = w; if (f) ci().focus(); }
      const ul = document.querySelector('#menu .mchat'); if (ul) ul.scrollTop = ul.scrollHeight;
    });
    // i regali firmati si controllano un attimo dopo l'avvio: quando sono pronti si ridisegna
    DM.Gifts.on(() => { if (!$('menu').hidden) DM.showMenu(cur); else if (DM.game) { DM.applyLook(DM.game); DM.redraw(); } });
    // numero mappa: solo cifre, al massimo 15 (oltre, il numero non resterebbe preciso)
    document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.gcode !== undefined) gcode[+e.target.dataset.gcode] = e.target.value; if (e.target.id === 'seed' || e.target.id === 'mseed') { const v = e.target.value.replace(/\D/g, '').slice(0, 15); if (v !== e.target.value) e.target.value = v; } });
    $('menuBody').addEventListener('click', e => {
      const x = e.target.closest('[data-m]');
      if (x && ACT[x.dataset.m]) ACT[x.dataset.m](x.dataset.arg);
    });
    $('menuBody').addEventListener('change', e => {
      if (e.target.dataset.prof !== undefined) {
        const i = +e.target.dataset.prof, v = e.target.value;
        if (v && v !== 'guest') prof.forEach((x, j) => { if (j !== i && x === v) prof[j] = ''; });   // lo stesso profilo non gioca due volte
        prof[i] = v; redrawWho(); return;
      }
      if (e.target.dataset.mlvl !== undefined) { if (DM.Online.role === 'host') DM.Online.setSeat(+e.target.dataset.mlvl, 'bot', e.target.value); else DM.Online.suggest('bot:' + e.target.dataset.mlvl, e.target.value); return; }
      if (e.target.id === 'mseed') { e.target.blur(); const v = e.target.value.replace(/\D/g, '').slice(0, 15); if (DM.Online.role === 'host') DM.Online.setSeed(v); else DM.Online.suggest('seed', v.replace(/^0+(?=\d)/, '')); return; }
      if (e.target.dataset.mopt !== undefined) { const k = e.target.dataset.mopt; if (DM.Online.role === 'host') DM.Online.setOpt(k, +e.target.value); else DM.Online.suggest('opt:' + k, +e.target.value); return; }
      if (e.target.dataset.lvl !== undefined) { who[+e.target.dataset.lvl] = lastLvl[+e.target.dataset.lvl] = e.target.value; redrawWho(); return; }
      if (e.target.id !== 'menufile' || !e.target.files[0]) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const G = DM.deserialize(String(r.result));
          const slot = DM.Slots.create(String(r.result));
          DM.playGame(G, slot);
          DM.ui.msg = 'Partita aperta dal file.'; DM.redraw();
        } catch (err) { msg = 'Non riesco ad aprire il file: ' + err.message; DM.showMenu('locale'); }
      };
      r.readAsText(e.target.files[0]);
    });
    DM.showMenu('home');
  };
})(globalThis.DM = globalThis.DM || {});
