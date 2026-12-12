// Damamondo – trofei e premi (solo estetici). Nessun DOM qui: si provano anche in Node.
// Regola: i trofei li vince il profilo attivo del telefono. I "semplici" valgono contro avversari di ogni livello,
// gli altri solo se TUTTI gli avversari sono Difficili: bot Difficili o persone online (ognuno dal suo telefono).
// Le persone sullo stesso telefono contano come avversari facili (potresti giocare tu per loro).
// I progressi restano in questo telefono (più avanti: profilo con codice).
(function (DM) {
  'use strict';
  const KEY = 'damamondo-trofei';
  let mem = null;   // senza memoria del browser (Node, finestre private): vale solo per questa visita
  const store = {
    get() { try { if (typeof localStorage !== 'undefined') return localStorage.getItem(KEY); } catch (e) { /* niente */ } return mem; },
    set(v) { mem = v; try { if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, v); } catch (e) { /* niente */ } }
  };
  const read = () => { try { const o = JSON.parse(store.get() || '{}'); return { got: o.got || {}, st: o.st || {} }; } catch (e) { return { got: {}, st: {} }; } };

  // premi: color (colore del giocatore), title (titolo), cap (aspetto della Capitale), theme (sigla, nelle Impostazioni), soon (arriva più avanti)
  DM.REWARDS = {
    bronzo: { kind: 'color', name: 'Colore bronzo', col: '#a8692e', metal: true, sw: 'linear-gradient(135deg,#b0702f 0%,#f3c48f 30%,#b0702f 45%,#5a3010 75%,#b0702f 100%)' },   // metallico
    argento: { kind: 'color', name: 'Colore argento', col: '#8d99a6', metal: true, sw: 'linear-gradient(135deg,#a9b4bf 0%,#ffffff 30%,#a9b4bf 45%,#4c5763 75%,#a9b4bf 100%)' },
    ghiaccio: { kind: 'color', name: 'Colore ghiaccio', col: '#4fc3e8', metal: true, sw: 'linear-gradient(135deg,#bff0ff 0%,#5cc8ee 30%,#ffffff 42%,#2386c4 65%,#0f4f80 100%)' },   // animato (riflessi e fiocchi)
    lava: { kind: 'color', name: 'Colore lava', col: '#ff4b14', metal: true, sw: 'radial-gradient(circle at 50% 50%,#ffe08a 0%,#ff7a10 35%,#d8320a 70%,#5a1000 100%)' },   // animato (crepe di fuoco e braci)
    aurora: { kind: 'color', name: 'Colore aurora', col: '#2fd6a0', aurora: true, sw: 'linear-gradient(90deg,#2fd6a0,#3cc3e8,#8e5cf0)' },   // premio Pioniere 2026: sfuma tra verde, azzurro e viola
    minatore: { kind: 'title', name: 'Titolo “Minatore”', title: 'Minatore' },
    esploratore: { kind: 'title', name: 'Titolo “Esploratore”', title: 'Esploratore' },
    costruttore: { kind: 'title', name: 'Titolo “Costruttore”', title: 'Costruttore' },
    castello: { kind: 'cap', name: 'Capitale castello' },
    cristallo: { kind: 'cap', name: 'Capitale cristallo' },
    torre: { kind: 'cap', name: 'Capitale torre' },
    // premi esclusivi (regali firmati): il Creatore di Damamondo
    allievo: { kind: 'title', name: 'Titolo “Allievo”', title: 'Allievo' },
    duellante: { kind: 'title', name: 'Titolo “Duellante”', title: 'Duellante' },
    creatore: { kind: 'title', name: 'Titolo “Creatore”', title: 'Creatore', gift: 'creatore' },
    // regali del Creatore: Galassia (stelle e nebulosa) e Corallo (dal rosa all'azzurro, rametti e bollicine ingrandendo)
    galassia: { kind: 'color', name: 'Colore galassia', col: '#4b2a9e', metal: true, gift: 'creatore', sw: 'radial-gradient(circle at 60% 40%,#ff8fd8 0%,#9b4dff 30%,#3a2aa0 65%,#120a3a 100%)' },
    corallo: { kind: 'color', name: 'Colore corallo', col: '#ff6f61', metal: true, gift: 'creatore', sw: 'linear-gradient(135deg,#ff6f61,#ff9a8b,#40d6c8,#1ea0be)' },
    cometa: { kind: 'fx', name: 'Stella cometa (gira attorno a qualsiasi Capitale)', gift: 'creatore' },   // un effetto: si accende e spegne da solo
    faro: { kind: 'cap', name: 'Capitale Faro', hidden: true },                                  // premi dei segretissimi: non si vedono finché non li vinci
    furbetto: { kind: 'title', name: 'Titolo “Furbetto”', title: 'Furbetto', hidden: true },
    stendardo: { kind: 'fanteria', name: 'Stendardo e Marcia dei Soldati' },
    matita: { kind: 'map', name: 'Mappa “a matita” (nel Classico)' },
    pergamena: { kind: 'map', name: 'Mappa “pergamena” (nel Classico)' },
    kitNav: { kind: 'style', name: 'Stile vichingo', style: 'vichingo', troops: 'tutte le truppe, Città, colpi e Bombe' },
    kitMag: { kind: 'style', name: 'Stile dei maghi', style: 'maghi', troops: 'tutte le truppe, Città, colpi e Bombe' },
    kitMin: { kind: 'style', name: 'Stile da miniera', style: 'miniera', troops: 'tutte le truppe, Città, miniere e Bombe' },
    kitMer: { kind: 'style', name: 'Stile dei mercanti', style: 'mercanti', troops: 'tutte le truppe, Città, colpi e Bombe' },
    kitTri: { kind: 'style', name: 'Stile della tribù', style: 'tribu', troops: 'tutte le truppe, Città, Accampamenti, colpi e Bombe' },
    bunker: { kind: 'cap', name: 'Capitale Bunker' },
    ultimo: { kind: 'title', name: 'Titolo “Ultimo umano”', title: 'Ultimo umano' },
    lampo: { kind: 'theme', name: 'Sigla “Lampo”' },
    leggenda: { kind: 'theme', name: 'Sigla “Leggenda”' },
    spaziale: { kind: 'theme', name: 'Sigla “Spaziale”' }
  };
  // tier: semplice, difficile, difficilissimo, kit, segreto. classic: si vede solo dopo aver sbloccato il Classico.
  // need: per i trofei a conteggio (st = chiave del conteggio)
  DM.TROPHIES = [
    { id: 'primi', tier: 'semplice', name: 'Primi passi', desc: 'Finisci una partita.', prize: 'bronzo' },
    { id: 'minatore', tier: 'semplice', name: 'Minatore', desc: 'Costruisci la tua prima miniera in una partita.', prize: 'minatore' },
    { id: 'allievo', tier: 'semplice', name: 'Allievo', desc: 'Finisci il tutorial.', prize: 'allievo' },
    { id: 'duello', tier: 'semplice', name: 'Primo duello', desc: 'Vinci una partita online (Multiplayer) contro almeno un amico.', prize: 'duellante' },
    { id: 'curioso', tier: 'semplice', name: 'Curioso', desc: 'Trova la tua prima mappa segreta.', prize: 'esploratore' },
    { id: 'conquistatore', tier: 'difficile', name: 'Conquistatore', desc: 'Vinci contro 3 avversari Difficili nella stessa partita (bot Difficili o amici online).', prize: 'argento' },
    { id: 'magnate', tier: 'difficile', name: 'Magnate', desc: 'Arriva a 1.000.000 di soldi in una partita.', prize: 'castello' },
    { id: 'gelo', tier: 'difficile', name: 'Signore del gelo', desc: 'Congela 20 truppe nemiche (in tutto, anche in più partite).', prize: 'ghiaccio', need: 20, st: 'gelo' },
    { id: 'muraglia', tier: 'difficile', name: 'Muraglia', desc: 'In una partita ferma con le tue mura 5 eserciti nemici diversi.', prize: 'costruttore' },
    { id: 'sopravvissuto', tier: 'difficile', name: 'Sopravvissuto', desc: 'Un vulcano erutta a meno di 2 cm dalla lava alla tua Capitale e lei resta in piedi: 3 volte. L’Ignifuga non vale.', prize: 'lava', need: 3, st: 'vulc' },
    { id: 'nostalgico', tier: 'difficile', classic: true, name: 'Nostalgico', desc: 'Vinci a Damamondo Classico.', prize: 'matita' },
    { id: 'imperatore', tier: 'difficilissimo', name: 'Imperatore', desc: 'Vinci contro 5 avversari Difficili (bot Difficili o amici online).', prize: 'cristallo' },
    { id: 'pacifista', tier: 'difficilissimo', name: 'Pacifista', desc: 'Vinci senza lanciare Bombe né Superbombe.', prize: 'torre' },
    { id: 'fanteria', tier: 'difficilissimo', name: 'Fanteria', desc: 'Vinci usando solo Soldati (niente Navi, Elicotteri e Carrarmati sulla mappa; i Carri sì).', prize: 'stendardo' },
    { id: 'umano', tier: 'difficilissimo', name: 'Ultimo umano', desc: 'Nella modalità Zombie supera 100 ondate (livello Normale o Difficile).', prize: 'bunker', prize2: 'ultimo' },   // due premi
    { id: 'fortunato', tier: 'difficilissimo', classic: true, name: 'Fortunato', desc: 'Nel Classico sopravvivi a una valanga con almeno 6 truppe.', prize: 'pergamena' },
    { id: 'kit3', tier: 'kit', kit: 3, name: 'Ammiraglio', desc: 'Vinci 10 partite con i Navigatori.', prize: 'kitNav', need: 10, st: 'kit3' },
    { id: 'kit4', tier: 'kit', kit: 4, name: 'Arcimago', desc: 'Vinci 10 partite con i Maghi.', prize: 'kitMag', need: 10, st: 'kit4' },
    { id: 'kit1', tier: 'kit', kit: 1, name: 'Re della miniera', desc: 'Vinci 10 partite con i Minatori.', prize: 'kitMin', need: 10, st: 'kit1' },
    { id: 'kit2', tier: 'kit', kit: 2, name: 'Gran mercante', desc: 'Vinci 10 partite con i Mercanti.', prize: 'kitMer', need: 10, st: 'kit2' },
    { id: 'kit0', tier: 'kit', kit: 0, name: 'Capotribù', desc: 'Vinci 10 partite con la Tribù.', prize: 'kitTri', need: 10, st: 'kit0' },
    // segretissimi: non si vedono nemmeno come "???" finché non li sblocchi (la trappola dell'isola, modalità Zombie)
    { id: 'furbetto', tier: 'segreto', hidden: true, name: 'Furbetto', desc: 'Hai provato a nasconderti dagli zombi su un’isola… e gli zombi hanno imparato a nuotare.', prize: 'furbetto' },
    { id: 'reisola', tier: 'segreto', hidden: true, name: 'Re dell’isola', desc: 'Sei sopravvissuto all’Ondata Ultra sulla tua isola.', prize: 'faro' },
    { id: 'lampo', tier: 'segreto', name: 'Lampo', desc: 'Vinci in meno di 15 giri.', prize: 'lampo' },
    { id: 'leggenda', tier: 'segreto', name: 'Leggenda', desc: 'Vinci sulla mappa originale contro 5 bot Difficili.', prize: 'leggenda' },
    { id: 'spaziale', tier: 'segreto', name: 'Spaziale', desc: 'Ottieni tutti i trofei difficilissimi.', prize: 'spaziale' }
  ];
  DM.TROPHY_TIERS = { semplice: 'Semplici', difficile: 'Difficili', difficilissimo: 'Difficilissimi', kit: 'Un trofeo per kit', segreto: 'Segreti' };
  const byId = id => DM.TROPHIES.find(t => t.id === id);

  // Pioniere 2026: profilo creato entro il 2026 (distintivo 🚀 e colore aurora, che dopo non si possono più avere)
  DM.PIONEER_END = Date.UTC(2027, 0, 1);
  DM.isPioneer = p => !!(p && p.created && p.created < DM.PIONEER_END);
  // il colore aurora di adesso: va piano da verde ad azzurro a viola e torna (un giro ogni 12 secondi)
  DM.auroraColor = function (t) {
    const k = (Math.sin((t === undefined ? Date.now() : t) / 12000 * Math.PI * 2) + 1) / 2, h = 150 + k * 125, s = .8, l = .6;
    const f = n => { const a = (n + h / 30) % 12, c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(a - 3, 9 - a, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); };
    return '#' + f(0) + f(8) + f(4);
  };
  const listeners = [];
  DM.Trophies = {
    has: id => !!read().got[id],
    list: () => Object.keys(read().got),
    count: k => read().st[k] || 0,
    // per le prove: ricomincia da zero
    reset() { store.set('{}'); },
    onUnlock: f => { listeners.push(f); },
    // il premio si può usare? (trofeo vinto; "oro" = capitale dorata della mappa originale)
    rewardOk(r) { if (r === 'oro') return !!(DM.Secrets && DM.Secrets.hasOrig()); if (DM.REWARDS[r] && DM.REWARDS[r].gift) return !!(DM.Gifts && DM.Gifts.has(DM.REWARDS[r].gift)); if (r === 'aurora') return DM.isPioneer(DM.Profiles && DM.Profiles.me()); return DM.TROPHIES.some(t => (t.prize === r || t.prize2 === r) && this.has(t.id)); },
    unlock(id) {
      const s = read();
      if (s.got[id] || !byId(id)) return false;
      s.got[id] = Date.now(); store.set(JSON.stringify(s));
      listeners.forEach(f => { try { f(byId(id)); } catch (e) { /* niente */ } });
      // tutti i difficilissimi → Spaziale
      if (DM.TROPHIES.filter(t => t.tier === 'difficilissimo').every(t => s.got[t.id])) this.unlock('spaziale');
      return true;
    },
    add(k, n) {
      const s = read(); s.st[k] = (s.st[k] || 0) + n; store.set(JSON.stringify(s));
      DM.TROPHIES.filter(t => t.st === k && s.st[k] >= t.need).forEach(t => this.unlock(t.id));
    }
  };

  // partita online in corso (questa partita): ognuno vince i trofei sul suo telefono, per il suo posto
  const netGame = G => !!(DM.Online && DM.Online.inGame && G === DM.game);
  const humans = G => G.players.map((q, i) => i).filter(i => !DM.isBot(G, i));
  // chi è "te": la persona del profilo attivo (online: il tuo posto). -1 = niente trofei
  DM.trophyMe = G => {
    if (!G || G.tut || G.np < 2) return -1;   // il tutorial non dà trofei (solo "Allievo", alla fine)
    if (netGame(G)) { const s = DM.Online.seat; return s >= 0 && s < G.np && !DM.isBot(G, s) ? s : -1; }
    const ppl = humans(G);
    if (!ppl.length) return -1;
    // la persona deve essere il profilo attivo del telefono (non un amico ospite o un altro profilo)
    const me = G.looks ? ppl.find(i => G.looks[i] && G.looks[i].self) : ppl.length === 1 ? ppl[0] : undefined;
    if (me === undefined) return -1;
    const prof = DM.Profiles && DM.Profiles.me();
    if (G.owner && (!prof || prof.id !== G.owner)) return -1;
    return me;
  };
  // tutti gli avversari sono Difficili? (bot Difficili; online anche le persone)
  const hard = (G, me) => me >= 0 && G.players.every((q, i) => i === me || (G.bots && G.bots[i] === 'difficile') || (netGame(G) && !DM.isBot(G, i)));
  // i conteggi della partita: con più persone, uno per persona (G.tstat.p[o])
  const tst = (G, o) => {
    G.tstat = G.tstat || {};
    if (humans(G).length <= 1) return G.tstat;
    const p = G.tstat.p = G.tstat.p || {};
    return (p[o] = p[o] || {});
  };
  // online: cosa ho già contato di questa partita (sta nel telefono, non nella partita che passa tra i telefoni)
  const LKEY = 'damamondo-trofei-online';
  const ledger = G => { try { const all = JSON.parse(localStorage.getItem(LKEY) || '{}'); return all[G.nid + ':' + DM.Online.seat] || {}; } catch (e) { return {}; } };
  const ledgerPut = (G, L) => { try { const all = JSON.parse(localStorage.getItem(LKEY) || '{}'), k = Object.keys(all); if (k.length > 30) delete all[k[0]]; all[G.nid + ':' + DM.Online.seat] = L; localStorage.setItem(LKEY, JSON.stringify(all)); } catch (e) { /* niente */ } };

  // eventi dalle regole: freeze {by, x, y, hit}, wallStop {o, army}, bomb {o}, erupt {safe: [o…]}, valanga {o, left}
  // Online le regole girano sul telefono di chi muove: per gli altri giocatori l'evento si scrive nella partita
  // (G.tstat.p[o]) e il loro telefono lo conta quando la riceve (trophyCheck).
  DM.trophyEvent = function (G, kind, d) {
    if (!G || G.tut || G.zb || G.bat) return;   // modalità Zombie (e la 🧪 Battaglia): congelare zombi, fermarli con le mura… non vale per questi trofei
    const me = DM.trophyMe(G), T = DM.Trophies;
    const who = netGame(G) ? humans(G) : me >= 0 ? [me] : [];
    who.forEach(o => {
      const here = o === me, s = tst(G, o);
      if (kind === 'bomb' && d.o === o) s.bomb = 1;
      if (!hard(G, o)) return;
      if (kind === 'freeze' && d.by === o) { const n = d.hit.filter(u => u.o !== o).length; if (n) { if (here) T.add('gelo', n); else s.gelo = (s.gelo || 0) + n; } }
      if (kind === 'wallStop' && d.o === o) { s.walls = s.walls || []; if (!s.walls.includes(d.army)) s.walls.push(d.army); if (here && s.walls.length >= 5) T.unlock('muraglia'); }
      if (kind === 'erupt' && d.safe.includes(o)) { if (here) T.add('vulc', 1); else s.vulc = (s.vulc || 0) + 1; }
      if (kind === 'valanga' && d.o === o && d.left >= 6 && DM.isClassic && DM.isClassic()) { if (here) T.unlock('fortunato'); else s.fort = 1; }
    });
  };

  // controllo dello stato della partita (dopo ogni azione)
  DM.trophyCheck = function (G) {
    const me = DM.trophyMe(G);
    if (me < 0 || G.phase === 'num' || G.phase === 'kit') return;
    const T = DM.Trophies, H = hard(G, me), s = tst(G, me), q = G.players[me];
    if (G.bat) return;   // 🧪 la Battaglia (Laboratorio): per ora niente trofei
    // modalità Zombie: conta solo "Ultimo umano" (100 ondate superate, non a livello Facile)
    if (G.zb) { if (G.phase === 'play' && G.round > 100 && G.zb.lvl !== 'facile' && !G.zb.cheat && q && !q.out) T.unlock('umano'); return; }
    if (G.sites.some(x => x.o === me && x.k === 'min' && !x.pre)) T.unlock('minatore');   // (negli scenari le miniere di partenza non contano)
    if (H && G.phase === 'play' && DM.moneyOf(G, me) >= 1e6) T.unlock('magnate');
    // Fanteria: sulla mappa mai truppe da combattimento diverse dai Soldati (i Carri sono trasporti)
    if (G.units.some(u => u.o === me && 'NETU'.includes(u.t))) s.mix = 1;
    let L = null;
    if (netGame(G) && G.nid) {   // online: gli eventi scritti dagli altri telefoni per me
      L = ledger(G);
      const was = JSON.stringify(L);
      ['gelo', 'vulc'].forEach(k => { const n = (s[k] || 0) - (L[k] || 0); if (n > 0) { T.add(k, n); L[k] = s[k]; } });
      if (s.walls && s.walls.length >= 5) T.unlock('muraglia');
      if (s.fort) T.unlock('fortunato');
      if (JSON.stringify(L) !== was) ledgerPut(G, L);
    }
    const over = G.phase === 'over' || (q && q.out);
    if (!over || (L ? L.done : s.done)) return;
    if (L) { L.done = 1; ledgerPut(G, L); } else s.done = 1;
    T.unlock('primi');
    // vittoria insieme (alleanza): valgono solo i trofei semplici (Primi passi e Primo duello)
    const shared = !!(G.winners && G.winners.length > 1), won = G.phase === 'over' && (shared ? G.winners.includes(me) : G.winner === me);
    // Primo duello: vinci online contro almeno un amico (anche se poi è uscito e al suo posto ha giocato un bot)
    if (netGame(G) && won && (humans(G).length > 1 || (G.net && (G.net.seats || []).some((z, i) => i !== me && z.h)))) T.unlock('duello');
    if (!won || shared || !H) return;
    const bots = G.np - 1, cl = DM.isClassic && DM.isClassic();
    if (bots >= 3) T.unlock('conquistatore');
    if (bots >= 5) T.unlock('imperatore');
    if (!s.bomb) T.unlock('pacifista');
    if (!s.mix) T.unlock('fanteria');
    if (G.round < 15) T.unlock('lampo');
    if (bots >= 5 && G.map.opts.orig) T.unlock('leggenda');
    if (cl) T.unlock('nostalgico');
    if (q && q.kit !== undefined && q.kit !== null && !cl) T.add('kit' + q.kit, 1);
  };
  // ---- i premi scelti in "Personalizza" (Prefs: pcolor, ptitle, pcap) ----
  const pref = k => DM.Prefs ? DM.Prefs.get(k) : '';
  const BASE = (DM.PLAYER_COLORS || []).slice();
  const okPrize = (k, kind) => k && DM.REWARDS[k] && DM.REWARDS[k].kind === kind && DM.Trophies.rewardOk(k) ? k : '';
  // il tuo aspetto (profilo attivo): le scelte di Personalizza, solo con i premi vinti
  const styleOk = k => { const r = Object.keys(DM.REWARDS).find(z => DM.REWARDS[z].kind === 'style' && DM.REWARDS[z].style === k); return r && DM.Trophies.rewardOk(r) ? k : ''; };
  const fanteria = () => DM.Trophies.rewardOk('stendardo');
  // la cometa: accesa in Personalizza (o, nei profili di prima, scelta come Capitale "Stella cometa")
  const cometOn = () => DM.Trophies.rewardOk('cometa') && (!!pref('pcomet') || pref('pcap') === 'cometa');
  const selfLook = () => ({ self: true, comet: cometOn(), banner: fanteria() && !!pref('pbanner'), march: fanteria() && !!pref('pmarch'), pcolor: okPrize(pref('pcolor'), 'color'), ptitle: okPrize(pref('ptitle'), 'title'), pcap: okPrize(pref('pcap'), 'cap'), pstyle: styleOk(pref('pstyle')), names: !!styleOk(pref('pstyle')) && !!pref('pnames'),
    gold: !!pref('gold') && DM.Trophies.rewardOk('oro') && !okPrize(pref('pcap'), 'cap') });
  DM.selfLook = selfLook;
  // l'aspetto di un altro profilo (dal telefono o dal codice di un amico): solo i premi dei suoi trofei
  DM.lookFromProfile = function (p) {
    const tr = Array.isArray(p.trophies) ? p.trophies : Object.keys((p.trophies || {}).got || {}), L = p.look || {};
    const won = k => k === 'aurora' ? DM.isPioneer(p) : DM.REWARDS[k] && DM.REWARDS[k].gift ? !!DM.giftsOk && DM.giftsOk(p).includes(DM.REWARDS[k].gift) : DM.TROPHIES.some(t => (t.prize === k || t.prize2 === k) && tr.includes(t.id));
    const ok = (k, kind) => k && DM.REWARDS[k] && DM.REWARDS[k].kind === kind && won(k) ? k : '';
    const orig = (p.secrets || []).includes('originale');
    const stR = Object.keys(DM.REWARDS).find(z => DM.REWARDS[z].kind === 'style' && DM.REWARDS[z].style === L.pstyle);
    const fant = tr.includes('fanteria');
    return { comet: won('cometa') && (!!L.pcomet || L.pcap === 'cometa'), banner: fant && L.pbanner !== false, march: fant && L.pmarch !== false, pid: p.id, name: p.name, medal: DM.profileMedal ? DM.profileMedal(p) : '', pioneer: DM.isPioneer(p), pstyle: stR && won(stR) ? L.pstyle : '', names: !!(stR && won(stR) && L.pnames), pcolor: ok(L.pcolor, 'color'), ptitle: ok(L.ptitle, 'title'), pcap: ok(L.pcap, 'cap'),
      gold: !!L.gold && orig && !ok(L.pcap, 'cap') };
  };
  // G.looks[i]: {self: true} = il profilo attivo; {name, medal, pcolor…} = un altro profilo o un amico ospite; null = persona senza profilo.
  // Partite di prima (senza looks): i premi vanno alla prima persona.
  DM.lookOwner = G => { if (!G) return -1; for (let i = 0; i < G.np; i++) if (!DM.isBot(G, i)) return i; return -1; };
  DM.lookOf = function (G, o) {
    if (!G || o < 0 || o >= G.np || DM.isBot(G, o)) return null;
    if (G.looks) { const L = G.looks[o]; return L ? (L.self ? selfLook() : L) : null; }
    return o === DM.lookOwner(G) ? selfLook() : null;
  };
  // colore: si cambia la tabella dei colori per questa partita (senza G si torna ai colori normali)
  DM.applyLook = function (G) {
    BASE.forEach((c, i) => { DM.PLAYER_COLORS[i] = (G && G.cols && G.cols[i]) || c; });   // scenari: i colori degli stati
    if (!G) return;
    for (let o = 0; o < G.np; o++) { const L = DM.lookOf(G, o), R = L && L.pcolor && DM.REWARDS[L.pcolor]; if (R) DM.PLAYER_COLORS[o] = R.aurora ? DM.auroraColor() : R.anim ? DM.damaColor() : R.col; }
  };
  DM.titleOf = (G, o) => { const L = DM.lookOf(G, o); return L && L.ptitle && DM.REWARDS[L.ptitle] ? DM.REWARDS[L.ptitle].title : ''; };
  // Fanteria: stendardo sugli eserciti con almeno 10 Soldati, orme dei Soldati che marciano
  DM.bannerOf = (G, o) => { const L = DM.lookOf(G, o); return !!(L && L.banner); };
  DM.marchOf = (G, o) => { const L = DM.lookOf(G, o); return !!(L && L.march); };
  DM.troopStyle = (G, o) => { if (DM.isOld && DM.isOld()) return ''; const L = DM.lookOf(G, o); return (L && L.pstyle) || ''; };   // nell'Antichità niente stili
  // nomi a tema (Personalizza, con uno stile scelto): ogni truppa si chiama come il suo disegno. [nome, femminile]
  DM.STYLE_NAMES = {
    tribu: { S: ['Guerriero'], N: ['Canoa', 1], E: ['Uccello del tuono'], T: ['Mammut'], U: ['Coccodrillo'], C: ['Slitta', 1], X: ['Zattera', 1], A: ['Aquilone'] },
    mercanti: { S: ['Guardia', 1], N: ['Nave mercantile', 1], E: ['Falco'], T: ['Elefante'], U: ['Balena', 1], C: ['Carovana', 1], X: ['Galeone'], A: ['Galeone volante'] },
    miniera: { S: ['Minatore'], N: ['Chiatta', 1], E: ['Dirigibile'], T: ['Trivella', 1], U: ['Pesce lanterna'], C: ['Carrello da miniera'], X: ['Battello a vapore'], A: ['Gru volante', 1] },
    maghi: { S: ['Mago'], N: ['Barca della luna', 1], E: ['Scopa volante', 1], T: ['Golem'], U: ['Tartaruga magica', 1], C: ['Unicorno'], X: ['Nave fantasma', 1], A: ['Tappeto volante'] },
    vichingo: { S: ['Vichingo'], N: ['Drakkar'], E: ['Drago'], T: ['Catapulta', 1], U: ['Serpente marino'], C: ['Carro del bue'], X: ['Knarr'], A: ['Mongolfiera', 1] }
  };
  const themed = (t, o) => {
    const G = DM.game;
    if (!G || !G.players || (DM.isOld && DM.isOld())) return null;   // nell'Antichità le truppe hanno i loro nomi
    if (o === undefined || o === null) o = G.p;
    const L = DM.lookOf(G, o), N = L && L.names && DM.STYLE_NAMES[L.pstyle];
    return (N && N[t]) || null;
  };
  const baseName = DM.trName, baseFem = DM.trFem;
  DM.trName = (t, o) => { const n = themed(t, o); return n ? n[0] : baseName(t, o); };
  DM.trFem = (t, o) => { const n = themed(t, o); return n ? !!n[1] : baseFem(t, o); };
  DM.capStyle = (G, o) => { const L = DM.lookOf(G, o); return L && L.pcap && DM.REWARDS[L.pcap] ? L.pcap : ''; };
  // c'è un colore aurora in partita? (allora si ridisegna piano piano)
  DM.hasAurora = G => !!G && Array.from({ length: G.np }, (_, o) => DM.lookOf(G, o)).some(L => L && (L.pcolor === 'aurora' || L.pcolor === 'galassia' || L.pcolor === 'corallo' || L.pcolor === 'bronzo' || L.pcolor === 'argento' || L.pcap === 'faro' || L.pcap === 'bunker' || L.comet || L.pcolor === 'lava' || L.pcolor === 'ghiaccio'));   // (bronzo e argento: il luccichio; il faro: la luce che gira)   // (bronzo e argento: il luccichio)
  // colore Damamondo (premio del Creatore): passa piano tra i colori dei biomi (un giro ogni 20 secondi)
  const DAMA = [[58, 166, 85], [224, 181, 74], [47, 154, 208], [138, 111, 209], [217, 83, 79]];
  DM.damaColor = function (t) {
    const x = ((t === undefined ? Date.now() : t) / 4000) % DAMA.length, i = Math.floor(x), f = x - i, a = DAMA[i], b = DAMA[(i + 1) % DAMA.length];
    return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * f).toString(16).padStart(2, '0')).join('');
  };
  DM.pioneerOf = (G, o) => { const L = DM.lookOf(G, o); return !!L && (L.self ? DM.isPioneer(DM.Profiles && DM.Profiles.me()) : !!L.pioneer); };
  DM.medalOf = (G, o) => {
    const L = DM.lookOf(G, o);
    if (!L) return '';
    if (L.self) { const n = DM.Secrets ? DM.Secrets.list().filter(id => id !== 'originale').length : 0; return DM.Secrets ? DM.Secrets.medal(n) : ''; }
    return L.medal || '';
  };

  // mappe segrete: la prima trovata
  DM.trophySecrets = () => { if (DM.Secrets && DM.Secrets.list().some(id => id !== 'originale')) DM.Trophies.unlock('curioso'); };
})(globalThis.DM = globalThis.DM || {});
