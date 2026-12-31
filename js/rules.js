// Damamondo – il regolamento completo da leggere nel menu "Regole".
// Il regolamento è quello del gioco sul telefono, in articoli numerati; si dà del tu a chi legge.
// Le tabelle sono create dai dati del gioco (data.js), così regole e gioco dicono sempre la stessa cosa.
(function (DM) {
  'use strict';
  const n = DM.fmtN, T = DM.TROOPS;
  const table = (head, rows) => '<div class="tw"><table><thead><tr>' + head.map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>' +
    rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
  const ul = items => '<ul>' + items.map(i => `<li>${i}</li>`).join('') + '</ul>';
  const qty = (m, q) => DM.fmtQty(m, q) + ' ' + m;
  const cost = k => DM.COST[k].map(o => n(o.m) + ' soldi' + Object.keys(o.r).map(m => ' + ' + qty(m, o.r[m])).join('')).join('<br>oppure ');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const dec = v => v === undefined ? '' : String(v).replace('.', ',');
  const BIO_LAND = 'PDGLTMAHVZI';

  // ---- gli attrezzi dei capitoli delle altre modalità (Classico, Zombie, epoche) ----
  // ruleBook('A') dà gli articoli A.1, A.2… e le tabelle che si leggono dalla modalità accesa in quel momento (DM.setMode)
  DM.ruleBook = function (letter) {
    const n = DM.fmtN, T = DM.TROOPS, keys = () => DM.TROOP_KEYS.split('');
    const table = (head, rows) => '<div class="tw"><table><thead><tr>' + head.map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
    const ul = items => '<ul>' + items.map(i => `<li>${i}</li>`).join('') + '</ul>';
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1), dec = v => String(v).replace('.', ',');
    const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (/^e/i.test(a[a.length - 1]) ? ' ed ' : ' e ') + a[a.length - 1];
    const qty = (m, q) => DM.fmtQty(m, q) + ' ' + m;
    const mats = r => Object.keys(r).map(m => ' + ' + qty(m, r[m])).join('');
    const cost = k => DM.COST[k].map(o => n(o.m) + ' soldi' + mats(o.r)).join('<br>oppure ');
    const mm = v => dec(Math.floor(v * 10 + 1e-9) / 10);   // al millimetro, per difetto
    let an = 0;
    const art = (text, title) => `<p class="art"><b>${letter}.${++an}</b> ${title ? `<b>${title}.</b> ` : ''}${text}</p>`;
    const box = (kind, text) => `<div class="box ${kind}"><b>${kind === 'ex' ? 'Esempio' : 'Importante'}</b>${text}</div>`;
    const names = f => keys().filter(k => f(T[k])).map(k => T[k].name);
    const landK = () => keys().filter(k => T[k].kind === 'land');
    // solo truppe della modalità: in queste tabelle il Laboratorio aggiunge le sue (es. la Bombarda), che restano segrete
    const shooters = () => keys().filter(k => DM.TUNDRA_RANGE.includes(k)), hitters = () => keys().filter(k => DM.BIOME_DMG[k]);

    // le truppe, con le note della modalità
    const troops = note => table(['Truppa', 'Gittata (cm)', 'Danno', 'Vita', 'Velocità (cm)', 'Note'], keys().map(k => {
      const t = T[k], v = t.kind === 'sea' ? dec(t.sea) + ' in mare' + (t.river ? ', ' + dec(t.river) + ' sui fiumi' : '') : t.kind === 'air' ? dec(t.air) + ' dappertutto' : dec(t.land.P);
      return [t.name, t.range ? dec(t.range) : '–', t.dmg ? n(t.dmg) : '–', n(t.hp), v, note[k]];
    }));
    const speeds = () => '<h4>Velocità nei biomi (cm per turno)</h4>' + table(['Bioma', ...landK().map(k => T[k].name)],
      'PDGLTMAHVZI'.split('').map(b => [DM.BIOME_NAME[b], ...landK().map(k => T[k].land[b] !== undefined ? dec(T[k].land[b]) : '–')]));
    const ranges = () => table(['Truppa', 'Pianura', 'Tundra e Montagna', 'Alta montagna'], shooters().map(k => [T[k].name, dec(T[k].range), mm(T[k].range * 2), mm(T[k].range * DM.RANGE_MULT.A)]));
    const damages = () => '<h4>Danno nei biomi</h4>' + table(['Bioma', ...hitters().map(k => T[k].name)], ['D', 'G'].map(b => [DM.BIOME_NAME[b], ...hitters().map(k => n(DM.BIOME_DMG[k][b]))]));

    // quanto vale ogni truppa in un esercito e sui mezzi
    const points = () => '<h4>Eserciti e trasporto</h4>' +
      art('Un esercito o una flotta arriva al massimo a 100 punti, come sempre. Nella tabella vedi quanti punti <b>vale</b> ogni truppa, quanti ne <b>occupa</b> a bordo di un mezzo e quanti ne <b>porta</b>, tra truppe e merci, chi trasporta.', 'I punti') +
      table(['Truppa', 'Vale', 'Occupa', 'Porta truppe', 'Porta merci'], keys().map(k => {
        const v = DM.TROOP_CAP[k], who = T[k].riders;
        return [T[k].name, DM.LAND_PTS[k] || DM.FLEET_PTS[k] || '–', T[k].kind === 'land' && DM.TROOP_VALUE[k] || '–', v ? v + (who ? ' (solo ' + T[who].plural + ')' : '') : '–', DM.CARGO_CAP[k] || '–'];
      }));

    // chi brucia e che cosa fanno le bacche alle truppe della modalità
    const fire = () => {
      const R = DM.BERRY_RANGE, sg = v => v ? (v > 0 ? '+' : '') + dec(v) : '–', flame = keys().some(k => T[k].burnHit);
      return '<h4>Fuoco e bacche</h4>' +
        art('Chi sta sul Lavico' + (flame ? ' o viene colpito dal Drago' : '') + ' brucia, e a ogni turno perde la vita scritta nella tabella. Le bacche le lanci fino a ' + R.cap + ' cm da ' + DM.nameOf('cap') + ' e Città, ' + R.acc + ' da un Accampamento, e fanno l’effetto di sempre; se però la truppa sta già nel bioma della bacca, si aggiunge o si toglie la quantità della tabella.', 'Bruciature e bacche') +
        table(['Truppa', 'Bruciatura', 'Deserto (danno)', DM.BIOME_NAME.G + ' (danno)', 'Tundra (gittata)', 'Palude (velocità)'], keys().map(k =>
          [T[k].name, DM.BURN[k] && (T[k].kind === 'land' || flame) ? '-' + n(DM.BURN[k]) : '–', ...DM.BERRY_STACK[k].map(sg)]));
    };

    // miniere: la tabella del dado e i materiali che nel gioco normale non ci sono
    const mines = own => table(['Bioma', '1', '2', '3', '4', '5', '6'], Object.keys(DM.MINE_TABLE).map(b => [DM.BIOME_NAME[b], ...DM.MINE_TABLE[b].split(' ').map(cap)])) +
      table(['Materiale', 'Prodotto da una miniera', 'Al Banco'], own.map(m => [cap(m), qty(m, DM.QTY[m]), qty(m, DM.BANK[m][0]) + ' = ' + n(DM.BANK[m][1]) + ' soldi']));
    const prices = more => table(['Cosa', 'Costo'], [['Porto', cost('porto')], ...(more || []), [DM.NAMES.ponte1 + ' (1 cm)', cost('ponte1')], ['Miglioramento ponte (diventa di pietra)', cost('upg_ponte')], ['Pezzo di muro di pietra (1 cm)', cost('muro')],
      ['Strada lastricata (1 cm)', n(DM.ROAD_COST.m) + ' soldi' + mats(DM.ROAD_COST.r)]]);

    const kits = () => {
      const q = f => DM.KITS.map(f), has = k => DM.KITS.some(z => z[k]);
      return table(['', ...q(k => k.name)], [['Soldi', ...q(k => n(k.money))], ...keys().filter(k => k !== 'C' && has(k)).map(t => [T[t].name, ...q(k => k[t] || '–')]),
        ['Accampamenti', ...q(k => k.acc || '–')], ['Città', ...q(k => k.citta || '–')], ['Porti', ...q(k => k.porto || '–')],
        ['Miniere', ...q(k => k.min ? k.min + (k.diceChoice ? ' (*)' : '') : '–')], ['Pezzi di ponte', ...q(k => k.ponte1 || '–')],
        ['Materiali', ...q(k => k.materials ? '1 punto di ogni materiale' : '–')], ['Pozioni', ...q(k => k.potions ? '2 di ogni tipo' : '–')]]) +
        '<p class="note">(*) Per queste miniere il minerale lo scegli tu, tra quelli che il bioma può dare, invece di affidarti al dado.</p>';
    };
    // le carte degli Eventi che cambiano rispetto al gioco normale
    const cards = about => {
      const D = DM.MODE_CARDS[DM.mode], own = ['giri5', 'giri10'].flatMap(d => D[d].filter((c, i) => c !== DM.CARDS_NORMAL[d][i]).map(c => cap(c.text.replace(/^…/, ''))));
      return '<h4>Eventi</h4>' + art('Se scegli gli Eventi, le carte sono quelle del gioco normale, tranne ' + (['zero', 'una', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette'][own.length] || own.length) + ' che parlano ' + about + ':', 'Carte cambiate') + ul(own);
    };

    // dietro le mura: il corpo a corpo non arriva; danno pieno per le macchine da assedio e per chi vola
    const walls = () => {
      const fly = names(t => t.kind === 'air' && t.dmg);
      return art('Chi combatte <b>corpo a corpo</b> (' + list(names(t => t.melee && !t.siege)) + ') non arriva a chi sta dietro un muro nemico: prima devi abbattere il muro. Le macchine da assedio (' + list(names(t => t.siege)) + ') fanno danno pieno anche oltre le mura' +
        (fly.length ? ', come il ' + list(fly) + ' che ci vola sopra' : '') + '. Tutti gli altri fanno metà danno, come nel gioco normale.', 'Dietro le mura');
    };
    return { art, box, table, ul, n, T, B: DM.BOMB, cap, dec, list, qty, cost, troops, shooters: () => list(shooters().map(k => T[k].name)), speeds, ranges, damages, points, fire, mines, prices, kits, cards, walls };
  };

  // scrive un capitolo con le tabelle normali, qualunque partita sia aperta: niente modalità diversa e niente limiti fissi della Battaglia
  DM.plainRules = function (f) {
    const was = DM.mode, lim = DM.batLim;
    if (DM.setMode) DM.setMode('normale');
    DM.batLim = 0;
    try { return f(); } finally { if (DM.setMode) DM.setMode(was); DM.batLim = lim; }
  };

  DM.rulesHTML = function () {
    // il regolamento è sempre quello di Damamondo (anche se l'ultima partita era Classico)
    return DM.plainRules(rulesNormal);
  };
  function rulesNormal() {
    const ch = [];
    // ogni capitolo è fatto di articoli numerati (1.1, 1.2…): art('testo') dà il paragrafo con il suo numero
    let cn = 0, an = 0;
    const art = (text, title) => `<p class="art"><b>${cn}.${++an}</b> ${title ? `<b>${title}.</b> ` : ''}${text}</p>`;
    // riquadri: "Esempio" e "Importante"
    const box = (kind, text) => `<div class="box ${kind}"><b>${kind === 'ex' ? 'Esempio' : 'Importante'}</b>${text}</div>`;
    const add = (title, fn) => { cn = ch.length + 1; an = 0; ch.push({ title, html: fn() }); };

    add('Introduzione e obiettivo', () =>
      art('In Damamondo guidi un popolo contro uno o più avversari, amici o bot. Fondi città, apri miniere, vendi i minerali al Banco, compri truppe e allarghi i tuoi confini finché qualcuno non ti ferma.', 'Il gioco') +
      art('Vince chi sconfigge tutti gli altri. Se preferite, potete accordarvi per una partita aperta, senza vincitore, che va avanti finché ne avete voglia.', 'Obiettivo') +
      art('Sei eliminato quando perdi la Capitale e non hai più nessuna Città dove spostarla (art. 7.5).', 'Sconfitta') +
      art('La mappa normale misura 60 × 42 cm e il suo bordo è sempre mare. Le distanze sono in centimetri e le velocità in centimetri per turno; non ci sono caselle, quindi le truppe si fermano dove vuoi tu. Se ti serve un aiuto per misurare, nella scheda Vista puoi accendere i quadretti da 1 cm. Alcuni scenari della Macchina del tempo usano una mappa più grande, alla stessa scala: <b>90 × 63 cm</b> oppure <b>120 × 84 cm</b>. Lo schermo ne mostra al massimo 60 × 42 cm alla volta e il resto lo vedi scorrendo.', 'Mappa') +
      art('Nelle tabelle «:» vuol dire diviso e «x» vuol dire per. I danni cambiati da biomi e bacche si arrotondano alla decina più vicina.', 'Come si leggono i numeri'));

    add('Preparazione e kit di partenza', () =>
      art('Si gioca da 2 a 6. Qualcun altro può entrare più avanti, se un giocatore gli cede un pezzo del suo territorio (art. 11.4).', 'Giocatori') +
      art('A turno ognuno sceglie un kit dalla tabella e piazza la sua Capitale.', 'Scelta del kit') +
      table(['', ...DM.KITS.map(k => k.name)], [
        ['Soldi', ...DM.KITS.map(k => n(k.money))],
        ['Soldati', ...DM.KITS.map(k => k.S || '–')], ['Navi', ...DM.KITS.map(k => k.N || '–')], ['Navi Carro', ...DM.KITS.map(k => k.X || '–')], ['Elicotteri', ...DM.KITS.map(k => k.E || '–')],
        ['Accampamenti', ...DM.KITS.map(k => k.acc || '–')], ['Città', ...DM.KITS.map(k => k.citta || '–')], ['Porti', ...DM.KITS.map(k => k.porto || '–')],
        ['Miniere', ...DM.KITS.map(k => k.min ? k.min + (k.diceChoice ? ' (*)' : '') : '–')], ['Aeroporti', ...DM.KITS.map(k => k.aer || '–')],
        ['Pezzi di ponte liv. 1', ...DM.KITS.map(k => k.ponte1 || '–')], ['Materiali', ...DM.KITS.map(k => k.materials ? '1 punto di ogni materiale' : '–')],
        ['Pozioni', ...DM.KITS.map(k => k.potions ? '2 di ogni tipo' : '–')]]) +
      '<p class="note">(*) Per queste miniere il minerale lo scegli tu, tra quelli che il bioma può dare, invece di affidarti al dado.</p>' +
      art('Oltre a quello che vedi nella tabella, ogni kit ha la Capitale e un Carro, e la tua prima Città o Capitale ha già dentro un Aeroporto gratis. Il kit standard è Tribù.', 'Uguale per tutti') +
      art('La Capitale non può stare in Mare, Giungla, Palude, Alta montagna, Lavico e Banchisa, e nemmeno su fiumi o laghi. Tra due Capitali ci devono essere almeno <b>' + DM.capitalMinDist(2) + ' cm se giocate in due</b> e <b>' + DM.capitalMinDist(3) + ' cm se siete in tre o più</b>.', 'Dove va la Capitale') +
      art('Truppe ed edifici del kit restano nella riserva finché non li metti sulla mappa. Le truppe di terra si schierano entro <b>2 cm dalla Capitale</b> oppure entro <b>1 cm da una Città o da un Accampamento</b>; per l’Elicottero va bene anche 1 cm da un Aeroporto. Navi e Navi Carro si schierano dentro un Porto, l’Aereo Carro dentro un Aeroporto.', 'Riserva e schieramento'));

    const lim = DM.LIMIT_STEPS;
    const few = lim.filter(([a]) => DM.shotLimit(a) < DM.BOMB.bomba.shots).pop();   // l'ultima fascia con meno spari di quanti ne vale una Bomba
    const dal = a => (a === 8 || a === 11 ? 'dall’' : 'dal ') + a + '°', al = a => (a === 8 || a === 11 ? 'all’' : 'al ') + a + '°';   // dal 3° ma dall’11°
    add('Il turno', () =>
      art('La partita va avanti a giri. In ogni giro giocate un turno a testa, sempre nello stesso ordine.', 'Giri e turni') +
      art('Nel tuo turno muovi le truppe, gli eserciti e le flotte e li fai sparare, fino ai limiti della tabella, che crescono andando avanti con i giri. Puoi anche costruire, comprare, vendere e trasportare, con le regole dei prossimi capitoli. Quando hai finito, premi «Fine turno».', 'Cosa puoi fare') +
      table(['Giro', 'Movimenti', 'Spari'], lim.map(([a, b]) => [b ? dal(a) + ' ' + al(b) : dal(a) + ' in poi', DM.moveLimit(a) + (DM.moveLimit(a) === 1 ? ' (truppa, esercito o flotta)' : ''), DM.shotLimit(a)])) +
      '<h4>Bombe, Superbombe e bacche</h4>' +
      art('Lanciare una <b>Bomba</b> vale 3 spari, e finché resti nel limite puoi lanciarne più di una nello stesso turno. Fino ' + al(few[1]) + ' giro il limite è più basso di 3: puoi lanciarne comunque una, ma in quel turno non spari con nient’altro.', 'Bomba') +
      art('Una <b>Superbomba</b> vale ' + DM.BOMB.superbomba.shots + ' spari e non chiude il turno.', 'Superbomba') +
      art('Lanciare una bacca non conta come sparo, però puoi farlo una volta sola per turno.', 'Bacche') +
      (DM.CARDS_NORMAL ? '<h4>Eventi (facoltativi)</h4>' +
        art('Se all’inizio della partita scegliete gli Eventi, il gioco pesca una carta dal mazzo «5 giri» all’inizio di ogni 5° giro e una dal mazzo «10 giri» all’inizio di ogni 10° (al 10°, al 20° e così via escono tutte e due). Le carte valgono per tutti e tornano nel mazzo, quindi la stessa può uscire di nuovo.', 'Carte dei giri') +
        table(['Mazzo', 'Carta'], [['5 giri', 'giri5'], ['10 giri', 'giri10']].flatMap(([name, k]) => DM.CARDS_NORMAL[k].map(c => [name, c.text.replace(/^…/, '')]))) : '') +
      (DM.mountainRules ? '<h4>Macchina del tempo: le Alpi</h4>' + DM.mountainRules('normale', art) : ''));

    add('Le truppe', () =>
      art('Compri le truppe nei tuoi edifici e le schieri come dice l’art. 2.5. Nella prima tabella trovi quanto valgono, nella seconda quanto costano; la velocità è quella in Pianura.', 'Caratteristiche') +
      table(['Truppa', 'Gittata (cm)', 'Danno', 'Vita', 'Velocità (cm)'], DM.TROOP_KEYS.split('').map(k => {
        const t = T[k];
        const v = t.kind === 'air' ? dec(t.air) : t.kind === 'sea' ? dec(t.sea) + ' in mare' + (t.river ? ', ' + dec(t.river) + ' sui fiumi' : '') : dec(t.land.P);
        return [t.name, t.range ? dec(t.range) : '–', n(t.dmg), n(t.hp), v];
      })) +
      '<h4>Costi</h4>' + table(['Truppa', 'Costo'], DM.TROOP_KEYS.split('').map(k => [T[k].name, cost(k)])) +
      '<h4>Regole particolari</h4>' +
      art('Quando spari scegli tu il bersaglio: una truppa, un esercito, un edificio oppure chi ci sta dentro, che conta come un esercito. Puoi sparare solo a truppe ed edifici degli altri giocatori.', 'Bersaglio') +
      art('Elicottero e Aereo Carro li può colpire qualsiasi truppa.', 'Truppe aeree') +
      art('Si muove in mare e sui fiumi. Parte da un Porto, oppure direttamente da un fiume se hai una Città entro 1 cm.', 'Nave') +
      art('Nasce in acqua entro 1 cm da una tua Capitale, Città, Accampamento o Porto, quindi il Porto non è obbligatorio, e naviga in mare, sui fiumi e sui laghi. È <b>nascosto agli avversari</b>: lo vedono soltanto quando spara (fino al tuo turno successivo) o quando una loro Nave gli arriva entro 2 cm. Chi lo vede può colpirlo con qualsiasi truppa. Trasporta ' + DM.TROOP_CAP.U + ' punti truppa e non entra negli eserciti né nelle flotte.', 'Sottomarino') +
      art('Sui fiumi non va. In compenso sulla Banchisa fa ancora 6 cm, perché rompe il ghiaccio.', 'Nave Carro') +
      art('Fa 4 cm, più altri 2 se parte da un Aeroporto; i 2 cm in più valgono solo per quel movimento.', 'Elicottero') +
      art('Decolla e atterra soltanto negli Aeroporti, ed è lì che carica e scarica truppe e materiali.', 'Aereo Carro') +
      art('Porta materiali, soldi, bombe, pozioni e bacche. Non attacca, e la strada non gli raddoppia la velocità.', 'Carro') +
      art('In un turno puoi muovere il Carro fino a <b>' + DM.MOVES_PER_TURN.C + ' volte</b> e la Nave Carro fino a <b>' + DM.MOVES_PER_TURN.X + ' volte</b>, ogni volta con tutta la sua velocità; l’Aereo Carro una volta sola, come le altre truppe. Ogni mossa conta nel limite dei movimenti (art. 3.2), quindi tre mosse del Carro valgono come tre truppe mosse.', 'Più mosse per i mezzi da carico') +
      box('ex', 'In Pianura il Carro fa ' + dec(T.C.land.P) + ' cm a mossa: con la prima arriva a una miniera e carica i minerali, con la seconda torna verso la Capitale e con la terza va avanti di altri ' + dec(T.C.land.P) + ' cm. Sono 3 movimenti. Al 16° giro ne puoi fare ' + DM.moveLimit(16) + ', quindi te ne restano ' + (DM.moveLimit(16) - 3) + ' per le altre truppe.') +
      art('Se compri una Nave Carro o un Aereo Carro, a bordo trovi già un Carro in regalo.', 'Carro in omaggio') +
      art('Quando una truppa cambia bioma a metà strada, conta la parte di turno che ha già usato: il resto della mossa lo fa con la velocità del terreno nuovo. Se trova un ostacolo, per esempio l’acqua, prova a girarci intorno da sola.', 'Se cambi bioma mentre ti muovi') +
      box('ex', 'Un Soldato fa ' + dec(T.S.land.P) + ' cm in Pianura e ' + dec(T.S.land.M) + ' in Montagna. Se cammina ' + dec(T.S.land.P / 2) + ' cm in Pianura ha usato metà del turno, quindi in Montagna gli resta l’altra metà: ' + dec(T.S.land.M / 2) + ' cm.'));

    add('Eserciti e flotte', () =>
      art('Un esercito è un gruppo di truppe che si muovono e attaccano insieme; se dentro c’è almeno una Nave o una Nave Carro si chiama flotta. Puoi unire le truppe che stanno entro 1 cm l’una dall’altra.', 'Che cosa sono') +
      art('Un esercito va alla velocità della sua truppa più lenta.', 'Movimento') +
      art('Se qualcuno spara a un esercito, o alle truppe dentro un edificio, ogni colpo cade <b>a caso</b> su una di quelle ancora vive, anche se è già stata colpita. Con le Bombe è diverso, perché colpiscono tutte le truppe dell’esercito.', 'Danni subiti') +
      box('ex', '10 Soldati sparano a un esercito di 2 Carrarmati, 1 Elicottero e 10 Soldati. I colpi sono 10, da ' + T.S.dmg + ' ciascuno, e ognuno cade su una truppa a caso: per esempio uno su un Carrarmato e nove sui Soldati, magari due volte sullo stesso.') +
      art('Ogni truppa spara con la sua gittata e il suo danno. Lo sparo di un esercito conta come uno solo, ma le truppe che sparano insieme possono essere al massimo il doppio del limite degli spari.', 'Sparo') +
      box('ex', 'Al 16° giro il limite è ' + DM.shotLimit(16) + ' spari: da un esercito possono sparare fino a ' + DM.shotLimit(16) * 2 + ' truppe, e tu hai usato uno sparo solo.') +
      art('Le Navi si uniscono solo a Navi, Elicotteri e Navi Carro. Le Navi Carro stanno con Navi, Elicotteri e Aerei Carro, mai con Soldati, Carrarmati e Carri. In un esercito di terra possono esserci Soldati, Carrarmati, Carri, Elicotteri e Aerei Carro. Il Sottomarino va sempre da solo.', 'Chi sta con chi') +
      art('Un esercito o una flotta arriva al massimo a 100 punti, contati con questa tabella. I punti servono solo a questo limite.', 'Quanto può essere grande') +
      table(['Truppa', 'Punti in una flotta', 'Punti in un esercito di terra'], DM.TROOP_KEYS.split('').map(k => [T[k].name, DM.FLEET_PTS[k] || '–', DM.LAND_PTS[k] || '–'])));

    const things = DM.MATERIALS.filter(m => m !== 'ossidiana').map(m => [cap(m), qty(m, DM.PER_POINT[m])])
      .concat([['Soldi', n(DM.MONEY_PER_POINT)], ['Bacca (qualsiasi)', '1 bacca'], ['Pozione', '2 punti ciascuna'], ['Bomba', '40 punti ciascuna'], ['Superbomba', '100 punti ciascuna']]);
    add('Trasporto', () =>
      art('Alcuni mezzi portano altre truppe e merci. Quanto ci sta dentro si misura in punti, con le tabelle qui sotto.', 'Capacità') +
      table(['Mezzo', 'Punti truppa', 'Punti merci'], DM.TROOP_KEYS.split('').map(k => [T[k].name, DM.TROOP_CAP[k] || 0, DM.CARGO_CAP[k] || '–'])) +
      '<h4>Ingombro delle truppe</h4>' + table(['Truppa', 'Punti truppa'], Object.keys(DM.TROOP_VALUE).filter(k => DM.TROOP_KEYS.includes(k)).map(k => [T[k].name, n(DM.TROOP_VALUE[k])])) +
      '<h4>Ingombro delle merci (quanta ne sta in 1 punto)</h4>' + table(['Merce', '1 punto'], things) +
      art('I punti sono sempre <b>interi</b> e ogni tipo di merce si arrotonda per eccesso: 20.000 soldi occupano 1 punto, 1,5 t di ferro ne occupano 2. Ti conviene quindi caricare quantità piene, come 30.000 soldi o 1 t di ferro.', 'Arrotondamento') +
      art('Una truppa sale su un mezzo che si trova entro 1 cm. Finché resta a bordo non si muove e non spara.', 'Salire e scendere') +
      art('Sulle navi si sale e si scende soltanto <b>dentro un tuo Porto</b>; dal Porto le truppe arrivano a terra passando dal molo.', 'Navi') +
      art('Se un mezzo viene distrutto, le truppe che portava scendono e con loro c’è un Soldato in più, il conducente. In mare aperto invece si perdono tutte.', 'Mezzo distrutto') +
      art('Nave Carro e Aereo Carro non possono salire su altri mezzi.', 'Limiti') +
      art('Puoi <b>scaricare anche negli edifici degli altri giocatori</b>, per un regalo o per uno scambio. Caricare no: quello si fa solo dai tuoi.', 'Consegne agli altri giocatori') +
      art('Se due edifici non sono collegati da una tua strada (cap. 8, «Strade»), soldi e materiali li deve portare un mezzo, di solito il Carro. I soldi si caricano a multipli di 1.000, i materiali a peso intero.', 'Spostare soldi e materiali'));

    add('Soldi, Città e Capitale', () =>
      art('Capitale e Città ti danno soldi a intervalli regolari.', 'Rendita') +
      table(['Edificio', 'Rendita', 'Ogni'], [['Città', n(DM.INCOME.citta), '10 giri'], ['Capitale', n(DM.INCOME.cap), '10 giri']]) +
      art('I 10 giri si contano da quando costruisci: una Città fondata all’8° giro ti paga per la prima volta al 18°.', 'Da quando si conta') +
      art('In ogni Città devi tenere almeno 5.000 soldi. Se scende sotto questa cifra vale come un Accampamento e non rende niente.', 'Fondo minimo') +
      art('Serve solo a schierare truppe. Pagando la differenza di costo lo trasformi in una Città.', 'Accampamento') +
      art('Se ti distruggono la Capitale, ne prende il posto una tua Città che ha dentro almeno metà dei tuoi soldi. Se nessuna ne ha abbastanza, puoi portarceli tu, per esempio con il Carro, e scegliere la nuova Capitale: non c’è un limite di tempo, ma intanto perdi 10.000 soldi a ogni tuo turno. Chi resta senza Capitale e senza Città è eliminato.', 'Capitale distrutta') +
      art('Con un edificio si perde tutto quello che c’è dentro: soldi, materiali, bacche, pozioni e bombe. Le truppe che erano lì si salvano, a meno che le colpisca una Bomba.', 'Edificio distrutto'));

    add('Edifici e armi', () =>
      table(['Edificio', 'Vita', 'Costo'], [['Capitale', n(DM.BUILDING_HP.cap), 'compresa nel kit'], ['Città', n(DM.BUILDING_HP.citta), cost('citta')],
        ['Accampamento', n(DM.BUILDING_HP.acc), cost('acc')], ['Porto', n(DM.BUILDING_HP.porto), cost('porto')], ['Aeroporto', n(DM.BUILDING_HP.aer), cost('aer')],
        ['Coltivazione', n(DM.BUILDING_HP.col), cost('col')], ['Miniera', n(DM.BUILDING_HP.min), cost('min')],
        ['Ponte liv. 1', n(DM.BRIDGE_HP[1]), cost('ponte1') + ' per pezzo (1 cm)'], ['Ponte liv. 2', n(DM.BRIDGE_HP[2]), 'Miglioramento ponte: ' + cost('upg_ponte') + ' per ogni cm del ponte'],
        ['Muro', n(DM.WALL.hp), cost('muro') + ' per pezzo (1 cm)'], ['Mina', '–', cost('mina')], ['Mina migliorata', '–', 'Miglioramento mina: ' + cost('upg_mina')], ['Muro migliorato', '+' + n(DM.WALL.up), DM.UPG_PACK.upg_muro + ' miglioramenti di muro: ' + cost('upg_muro')],
        ['Strada', '5.000', n(DM.ROAD_COST.m) + ' soldi + ' + Object.keys(DM.ROAD_COST.r).map(m => qty(m, DM.ROAD_COST.r[m])).join(' + ') + ' per tratto (massimo 5 cm)']]) +
      art('Costruisci nel tuo territorio, con una tua truppa entro 2 cm. Su Banchisa e Lavico non si costruisce niente; su mare, fiumi e laghi ci vanno solo Porti e ponti. Capitale, Città e Accampamenti non possono stare in Giungla, Palude e Alta montagna, mentre la Coltivazione sta soltanto in Deserto, Giungla, Palude e Tundra, gli unici biomi che danno bacche.', 'Dove si costruisce') +
      '<h4>Porti</h4>' +
      art('Le Navi partono da un Porto. Sui fiumi puoi farne a meno, se entro 1 cm hai una Città.', 'A cosa serve') +
      art('Il Porto si costruisce in acqua (mare, fiume o lago) con terra tua entro 1 cm, oppure dentro una Città che dista dall’acqua 0,2 cm al massimo.', 'Costruzione del Porto') +
      '<h4>Aeroporti</h4>' +
      art('L’Aereo Carro può decollare e atterrare solo qui, e gli Elicotteri che partono da un Aeroporto fanno 2 cm in più. Puoi costruirlo anche dentro una Città.', 'A cosa serve') +
      '<h4>Ponti</h4>' +
      art('I ponti si comprano a <b>pezzi</b> da 1 cm. Per posarne uno tocchi un punto di terra su ogni riva: il ponte copre l’acqua che c’è in mezzo e usa un pezzo per ogni centimetro, arrotondando per eccesso (un ponte di 0,7 cm usa 1 pezzo, uno di 1,3 cm ne usa 2). Ti servono una truppa entro 2 cm e almeno una riva nel tuo territorio.', 'Posa') +
      art('Attraversa fiumi e laghi, ma non il mare. I Carrarmati non ci passano sopra e le Navi non ci passano sotto.', 'Livello 1') +
      art('Le Navi ci passano sotto e i Carrarmati sopra. Un ponte di livello 2 non si compra già fatto: compri il <b>Miglioramento ponte</b>, lo tieni in un edificio come le pozioni e lo usi toccando un tuo ponte già costruito, uno per ogni centimetro. Se lo colpisce una Bomba, il ponte torna al livello 1.', 'Livello 2') +
      art('Sul mare il ponte deve essere più corto di 2 cm e nasce subito di <b>livello 2</b>. Si posa come gli altri, ma per ogni centimetro usa insieme un pezzo di ponte e un Miglioramento ponte, presi dai tuoi edifici.', 'Ponti sul mare') +
      art('I ponti si possono attaccare soltanto con Bombe, Superbombe e Navi.', 'Attacco ai ponti') +
      '<h4>Strade</h4>' +
      art('Una strada collega due tuoi edifici, oppure un edificio e l’estremità di un tuo ponte. Ogni tratto è lungo al massimo 5 cm e paghi solo la parte sulla terraferma.', 'Tracciato') +
      art('Quando incontra l’acqua la strada si interrompe; se la colleghi a un ponte, il percorso continua sul ponte.', 'Acqua e ponti') +
      art('Sulla strada le truppe vanno al doppio della velocità, tranne Navi, truppe aeree e Carro. Con un viaggio solo puoi attraversare più edifici, se sono collegati tra loro.', 'Velocità') +
      art('Parti da un tuo edificio collegato (sopra o entro 1 cm) oppure da un punto della strada e tocchi l’edificio di arrivo: la truppa segue il percorso da sola. Se la velocità del turno non basta, si ferma lungo la strada e al turno dopo riprende da lì.', 'Viaggio') +
      art('In Giungla, Palude e Alta montagna, dove non si fanno città, la strada costa il doppio. Su Banchisa e Lavico non si costruisce.', 'Costo e limiti') +
      art('Tra due tuoi edifici collegati dalle tue strade (anche passando da altri edifici e dai ponti) soldi e materiali si spostano istantaneamente, senza bisogno del Carro.', 'Spostamenti lungo le strade') +
      art('Se colpiscono un tuo edificio con spari o Bombe, anche solo le truppe che ha dentro, per 2 giri quell’edificio non manda e non riceve niente lungo le strade. In quel caso serve il Carro.', 'Edifici attaccati') +
      art('Se un avversario conquista un edificio collegato, la strada resta al suo posto. È di chi ha tutti e due gli edifici che unisce: finché sono di due giocatori diversi diventa grigia e non la può usare nessuno. Sparisce solo se uno dei due edifici viene distrutto.', 'Strade conquistate') +
      '<h4>Mura</h4>' +
      art('Le mura si comprano a pezzi da 1 cm e vanno nella riserva. Le posi toccando l’inizio e la fine, al massimo ' + DM.WALL.max + ' cm alla volta, nel tuo territorio e con una tua truppa entro 2 cm; mai sull’acqua.', 'Costruzione') +
      art('Bloccano le truppe di terra avversarie. Le tue passano, e passano anche le truppe aeree e quelle di mare. Ogni pezzo si colpisce come un edificio e, quando crolla, lascia un varco.', 'Effetto') +
      art('Oltre le mura si può sparare, ma chi ci sta dietro è al riparo e subisce <b>metà danno</b>, arrotondato per eccesso alla decina (90 diventa 50, non 45). Una truppa o un edificio è <b>dietro le mura</b> quando la linea tra chi spara e il bersaglio passa su un pezzo di muro nemico ancora in piedi. Il danno resta pieno per le truppe che volano, le Bombe e le Superbombe. Il muro stesso lo puoi sempre colpire.', 'Dietro le mura') +
      art('Il <b>Miglioramento muro</b> si compra a ' + DM.UPG_PACK.upg_muro + ' per volta, solo con la criolite; lo tieni in un edificio come le pozioni e lo usi toccando un tuo pezzo di muro, che da quel momento ha ' + n(DM.WALL.up) + ' di vita in più e un congelamento dentro. Il congelamento parte quando il pezzo crolla, oppure quando lo fai scattare tu con un pulsante: il pezzo viene giù e tutte le truppe entro 2 cm restano congelate per 2 giri.', 'Mura migliorate') +
      '<h4>Mine</h4>' +
      art('La mina si compra in un tuo edificio e va nella riserva. La posi entro 1 cm da una tua truppa, sulla terra o in acqua, e da lì in poi è <b>nascosta agli avversari</b>.', 'Posa') +
      art('Quando un esercito avversario passa o si ferma entro ' + dec(DM.MINE_R) + ' cm dalla mina (un cerchio di ' + dec(DM.MINE_R * 2) + ' cm), si blocca lì e ogni sua truppa subisce 1.000 danni, come le altre truppe avversarie nel cerchio; poi la mina sparisce. Le tue truppe e quelle dei tuoi alleati non la fanno esplodere.', 'Esplosione') +
      art('Le truppe aeree passano sopra le mine. Per colpire anche quelle serve il <b>Miglioramento mina</b>, che tieni in un edificio come le pozioni e usi toccando una tua mina già posata.', 'Truppe aeree') +
      '<h4>Bombe e Superbombe</h4>' +
      table(['Arma', 'Danno', 'Gittata', 'Costo'], [['Bomba', n(DM.BOMB.bomba.dmg), '15 cm da Capitale o Città, 10 cm da un Accampamento', cost('bomba')], ['Superbomba', n(DM.BOMB.superbomba.dmg), '30 cm da Capitale o Città', cost('superbomba')]]) +
      art('La gittata si misura dall’edificio dove tieni l’arma. Le Superbombe partono soltanto da Capitale e Città.', 'Lancio') +
      art('Il bersaglio lo scegli tu, e può essere anche un tuo edificio: per esempio una Città che stai per perdere.', 'Bersaglio') +
      art('Colpisce tutte le truppe dell’esercito bersaglio. Se cade su un edificio, colpisce anche quello che c’è dentro, truppe comprese.', 'Effetto della Bomba') +
      art('Colpisce tutto quello che si trova entro ' + dec(DM.BOMB.superbomba.radius) + ' cm dal punto in cui cade. In quel cerchio, che è largo ' + dec(DM.BOMB.superbomba.radR * 2) + ' cm, resta per ' + DM.BOMB.superbomba.radTurns + ' giri un’area radioattiva (art. 13.7).', 'Effetto della Superbomba'));

    add('Miniere', () =>
      art('Per costruire una miniera ti servono una truppa entro 2 cm e almeno ' + DM.MINE_GAP + ' cm di distanza da ogni altra miniera. Costa ' + cost('min') + ' e la costruzione riesce sempre.', 'Costruzione') +
      art('Quando la miniera è pronta il gioco tira un dado: il minerale dipende dal bioma e dal numero uscito, come nella tabella. Con le miniere del kit Maghi lo scegli tu (art. 2.2).', 'Minerale') +
      table(['Bioma', '1', '2', '3', '4', '5', '6'], Object.keys(DM.MINE_TABLE).map(b => [DM.BIOME_NAME[b], ...DM.MINE_TABLE[b].split(' ').map(cap)])) +
      art('La prima quantità arriva subito, poi ne arriva altrettanta ogni 5 giri, finché la miniera non viene distrutta o non finisce fuori dal tuo territorio.', 'Produzione') +
      table(['Materiale', 'Quantità'], DM.MATERIALS.map(m => [cap(m), qty(m, DM.QTY[m])])) +
      art('Una miniera avversaria diventa tua se ne conquisti il territorio, oppure se il proprietario te la vende.', 'Passaggio di proprietà'));

    add('Il Banco e gli scambi', () =>
      art('Il Banco compra i materiali solo a multipli della quantità indicata, e in ogni turno puoi vendergliene un tipo solo. I soldi restano nell’edificio da cui vengono i materiali.', 'Vendita') +
      table(['Materiale', 'Quantità', 'Prezzo'], DM.MATERIALS.map(m => [cap(m), qty(m, DM.BANK[m][0]), n(DM.BANK[m][1])])) +
      art('Tra giocatori potete scambiare quando volete: vi incontrate in un Porto o in una Città e lasciate materiali e soldi dove preferite.', 'Scambi tra giocatori') +
      art('Se durante uno scambio volete una tregua, la decidete tra voi e vi fidate della parola data.', 'Tregua'));

    add('Territori e conquista', () =>
      art('Quando le tue truppe si avvicinano a una terra mai conquistata, diventa tua tutta la parte entro 2 cm, e resta tua anche se poi le truppe se ne vanno.', 'Terre libere') +
      art('Per prendere il territorio di un avversario le tue truppe devono restarci sopra per 3 giri, senza che lui abbia truppe entro 2 cm (quelle degli altri giocatori non contano). Conquisti solo la terra del giocatore su cui ti trovi, con i suoi edifici.', 'Territori nemici') +
      art('Città, Capitali, miniere, coltivazioni e gli altri edifici nell’area conquistata passano a te con tutto quello che contengono, bombe comprese. Le truppe avversarie no.', 'Edifici conquistati') +
      art('Puoi cedere una parte del tuo territorio a un altro giocatore, a nessuno, oppure a un giocatore nuovo che entra in partita proprio lì, con un suo kit. Puoi cedere anche un edificio solo.', 'Cessione'));

    add('Alleanze', () =>
      art('Uno propone l’alleanza e tutti gli altri interessati devono accettare; si può essere anche in più di due. I bot non fanno alleanze.', 'Formare un’alleanza') +
      art('Gli alleati non si conquistano i territori e non si possono sparare. Se una tua Bomba colpirebbe un alleato, il gioco ti chiede conferma. Le mine di un alleato le vedi, e non esplodono quando passano le tue truppe; anche i suoi Sottomarini li vedi sempre.', 'Tra alleati') +
      art('Usi gli edifici di un alleato come se fossero tuoi: ci entri, ci schieri le truppe, ci fai partire e atterrare l’Aereo Carro. I Carri però caricano soltanto nei tuoi; negli edifici degli altri possono solo consegnare.', 'Edifici') +
      art('Anche a chi non è tuo alleato puoi chiedere il permesso di usare un suo edificio, per esempio un Aeroporto. Il permesso vale finché il proprietario non lo toglie, e allora le truppe che sono dentro escono.', 'Permessi') +
      art('Puoi uscire da un’alleanza quando vuoi, anche per tradire. L’uscita vale subito e il gioco lo dice a tutti; le truppe che si trovano negli edifici dell’ex alleato escono.', 'Uscire da un’alleanza') +
      art('Se restano in gioco soltanto giocatori alleati e siete tutti d’accordo, la partita finisce e vince l’alleanza.', 'Vittoria insieme'));

    const spRow = k => DM.TROOP_KEYS.split('').map(t => {
      const d = T[t];
      if (k === 'F') return d.kind === 'land' ? (t === 'C' ? '–' : 'ponte') : d.kind === 'sea' ? (dec(d.river) || '–') : dec(d.air);
      if (d.kind === 'air') return dec(d.air);
      if (d.kind === 'sea') return k === 'I' ? dec(d.ice) : '–';
      return d.land[k] !== undefined ? dec(d.land[k]) : '–';
    });
    add('I biomi', () =>
      art('Ogni bioma cambia a modo suo velocità, gittata e danno delle truppe che ci stanno sopra.', 'Effetti') +
      table(['Bioma', 'Effetti'], [['Pianura', 'nessuno'], ['Deserto', 'danno :1,5'], ['Giungla', 'danno x1,5; niente città'], ['Palude', 'niente città; il livello di umidità più alto'],
        ['Tundra', 'gittata x2, velocità :2'], ['Montagna', 'velocità :2; gittata x2 per Soldato e Carrarmato; niente bacche'], ['Alta montagna', 'gittata x2,5 per Soldato e Carrarmato; niente città, niente bacche; confina soltanto con la Montagna'], ['Fiume / lago', 'Soldati e Carrarmati lo attraversano con i ponti']]) +
      '<h4>Velocità nei biomi (cm per turno)</h4>' + table(['Bioma', ...DM.TROOP_KEYS.split('').map(k => T[k].name)], BIO_LAND.split('').concat('F').map(b => [DM.BIOME_NAME[b], ...spRow(b)])) +
      '<h4>Danno nei biomi</h4>' + table(['Bioma', ...Object.keys(DM.BIOME_DMG).map(k => T[k].name)], ['D', 'G'].map(b => [DM.BIOME_NAME[b], ...Object.keys(DM.BIOME_DMG).map(k => n(DM.BIOME_DMG[k][b]))])) +
      box('imp', 'In Pianura il Soldato fa 1,5 cm. Negli altri biomi la sua velocità si arrotonda al millimetro: per eccesso in Deserto, Giungla e Palude (0,5 cm) e in Tundra e Montagna (0,8 cm), per difetto su Lavico e Banchisa (0,7 cm).') +
      box('imp', 'Nella Tundra la gittata raddoppia per Soldato, Elicottero e Carrarmato. Dall’alto si tira più lontano: in Montagna la gittata di Soldato e Carrarmato raddoppia, in Alta montagna si moltiplica per 2,5 (arrotondata per difetto al millimetro), mentre per l’Elicottero, che vola già, non cambia. Il terreno non rallenta le truppe di mare e quelle aeree. Nave Carro e Aereo Carro cambiano solo per effetto delle bacche.') +
      '<h4>Vulcanico e Lavico</h4>' +
      art('Ogni 10 giri il gioco tira un dado per ciascun vulcano. Se esce 1 la lava scende: il terreno entro ' + DM.LAVA_FLOW + ' cm dal bioma Vulcanico diventa Lavico per 3 giri, e le truppe e gli edifici che ci sono vengono distrutti. La pozione Ignifuga salva un edificio.', 'Eruzioni') +
      art('Velocità :2. Chi ci sta sopra brucia per 3 turni, e a ogni turno il Soldato perde 20 di vita, il Carrarmato e il Carro 500; le bruciature non si sommano. Le truppe aeree non ci possono atterrare. In certe zone la lava c’è sempre.', 'Lavico') +
      art('Né il Vulcanico né il Lavico li cambiano.', 'Gittata e danno') +
      '<h4>Glaciale e Banchisa</h4>' +
      art('Non dà bacche e non cambia velocità, gittata e danno.', 'Glaciale') +
      art('È il ghiaccio su mare, laghi e fiumi. Velocità :2 per le truppe di terra e di mare: la Nave fa 1,5 cm, la Nave Carro 6. Le truppe aeree non ci atterrano e non ci si costruisce niente, nemmeno le strade.', 'Banchisa') +
      '<h4>Area radioattiva</h4>' +
      art('La lascia la Superbomba, anche sul mare: è larga ' + dec(DM.BOMB.superbomba.radR * 2) + ' cm e dura ' + DM.BOMB.superbomba.radTurns + ' giri. Ogni truppa che ci sta dentro perde ' + DM.BOMB.superbomba.radDmg + ' di vita a ogni turno del suo giocatore. La velocità si dimezza dopo l’effetto del bioma, arrotondata per eccesso al millimetro.', 'Area radioattiva') +
      box('ex', 'Nel Deserto un Soldato fa 0,5 cm. Dentro l’area radioattiva diventano 0,5 : 2 = 0,25, che si arrotonda a 0,3 cm.'));

    add('Le bacche', () =>
      art('Ogni Coltivazione dà una bacca ogni 5 giri, del bioma in cui si trova. Pianura, Montagna, Alta montagna, Vulcanico, Glaciale e Banchisa non danno bacche.', 'Produzione') +
      art('Le lanci da Capitale, Città e Accampamenti con la stessa gittata delle Bombe (15 cm, 10 dagli Accampamenti), su qualsiasi truppa, tua o avversaria. L’effetto dura 3 giri e vale per tutto l’esercito colpito.', 'Lancio') +
      art('Puoi lanciare una sola bacca per turno; il lancio non conta come sparo.', 'Limite') +
      table(['Bacca', 'Effetto per 3 giri'], [['Deserto', 'danno :1,5'], ['Giungla', 'danno x1,5'], ['Palude', 'velocità :5'], ['Tundra', 'gittata x2']]) +
      art('Se la truppa si trova già nel bioma della bacca, il bioma fa il suo effetto normale e la bacca aggiunge o toglie la quantità fissa di questa tabella. Una bacca di Deserto e una di Giungla si annullano a vicenda.', 'Effetti cumulati') +
      table(['Truppa', 'Deserto (danno)', 'Giungla (danno)', 'Tundra (gittata)', 'Palude (velocità)'], DM.TROOP_KEYS.split('').map(k => [T[k].name, ...DM.BERRY_STACK[k].map(v => v ? (v > 0 ? '+' : '') + dec(v) : '–')])));

    const PZ = { poz_stipendio: 'Per 1 turno tre truppe o eserciti, scelti da te, fanno danni doppi.', poz_velocita: 'Una truppa o un esercito fa 1 cm in più; nei biomi che la riducono, invece, la velocità raddoppia (dopo la riduzione).',
      poz_curacitta: 'Ridà 1.000 punti vita a un Accampamento, 2.000 a una Città, 4.000 a una Capitale.', poz_concime: 'Una Coltivazione aspetta 2 turni in meno.', poz_miglioracitta: 'Una Città rende 10.000 soldi in più e ha 5.000 punti vita in più.',
      poz_curatruppe: 'Ridà il 50% della vita a una truppa, ovunque si trovi.', poz_congela: 'Scegli un punto qualsiasi della mappa: tutte le truppe entro 2 cm (un cerchio di 4 cm), anche le tue, non possono fare niente per 2 giri, ma si possono colpire. Si fa solo con la criolite.', poz_ignifuga: 'Protegge un edificio dalle eruzioni finché non viene distrutto.' };
    add('Le pozioni', () =>
      art('Compri le pozioni nei tuoi edifici e le usi dall’edificio in cui le tieni.', 'Uso') +
      table(['Pozione', 'Costo', 'Effetto'], Object.keys(PZ).map(k => [DM.POTIONS[k], cost(k), PZ[k]])));

    add('Consigli di gioco', () => '<p class="note">Queste non sono regole: puoi anche fare il contrario.</p>' +
      art('Se stanno per conquistarti una Città, puoi distruggerla tu con una Bomba prima che passi all’avversario, oppure svuotarla caricando soldi e materiali su un Carro.', 'Città in pericolo') +
      art('Sui fiumi il Porto spesso non serve, perché una Nave può partire dal fiume se hai una Città entro 1 cm.', 'Fiumi'));

    add('Glossario', () => table(['Termine', 'Significato'], [
      ['Truppa', 'Un’unità sola: Soldato, Nave, Elicottero, Carrarmato, Sottomarino, Carro, Nave Carro o Aereo Carro.'], ['Esercito', 'Un gruppo di truppe che si muovono e attaccano insieme.'],
      ['Flotta', 'Un esercito con almeno una Nave o una Nave Carro.'], ['Kit', 'Quello che hai all’inizio della partita.'], ['Riserva', 'Le truppe e gli edifici che hai già ma non hai ancora messo sulla mappa.'],
      ['Schierare', 'Mettere una truppa sulla mappa, vicino a Capitale, Città o Accampamento, oppure in un Porto o in un Aeroporto.'], ['Banco', 'Chi compra i tuoi materiali.'],
      ['Gittata', 'Fino a quanti centimetri arriva il colpo di una truppa o di un’arma.'], ['Bonus / malus', 'Aumento o riduzione di velocità, danno o gittata.'], ['Territorio', 'La terra controllata da un giocatore.'],
      ['Turno', 'La parte di gioco di un solo giocatore.'], ['Giro', 'I turni di tutti i giocatori, uno dopo l’altro.']]));

    return '<nav class="toc"><b>Indice</b><ol>' + ch.map((c, i) => `<li><a href="#reg${i + 1}">${c.title}</a></li>`).join('') + '</ol></nav>' +
      ch.map((c, i) => `<section class="rule" id="reg${i + 1}"><h3>${i + 1}. ${c.title}</h3>${c.html}</section>`).join('');
  }
})(globalThis.DM = globalThis.DM || {});
