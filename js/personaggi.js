// Damamondo – 🧪 👑 Regni: 🎨 i personaggi del popolo (decisi il 23 dicembre). Raccontano e avvisano: nessun effetto sui numeri.
// - All'inizio del turno, al massimo una riga. Gli avvisi vengono prima: una classe tra 30 e 40 che sta scendendo (uno ogni 6
//   giri per classe). Se no il 15% a giro un personaggio nato da quello che succede nel regno, mai la stessa frase di fila.
// - Chi ha un mestiere resta nel regno e dopo almeno 15 giri può tornare; al ritorno va nella Storia (uno ogni 24 giri).
// - Li legge solo il padrone; i bot non li hanno.
// G.players[o].pg = { l: ultima frase, w: { classe: giro dell'ultimo avviso }, st: ultima volta nella Storia,
//   P: [{ n, f, j: mestiere, c: città, r: ultimo giro, s: quante volte è comparso }] }
// Nei testi: {N} nome, {C} città, {K} sovrano, {P} principe o principessa, {R} religione, {a|b} maschile o femminile. Nessun DOM qui.
(function (DM) {
  'use strict';
  const PG = DM.PG = { chance: .15, warnFrom: 40, warnGiri: 6, back: 15, backP: .35, story: 24, keep: 6 };
  DM.FOLK = {
    m: ['Tullo', 'Barno', 'Nello', 'Duccio', 'Cecco', 'Menico', 'Berto', 'Vanni', 'Lapo', 'Zeno', 'Elmo', 'Tonio', 'Nanni', 'Gildo', 'Memmo', 'Oreste'],
    f: ['Lavia', 'Nerina', 'Oda', 'Gemma', 'Nilla', 'Tosca', 'Rina', 'Bice', 'Zita', 'Mina', 'Delia', 'Norma', 'Alba', 'Nives', 'Pina', 'Iole']
  };
  // ⚠️ gli avvisi: la voce di ogni classe
  DM.PG_WARN = {
    c: ['🌾 {Il contadino|La contadina} {N} di {C} ha smesso di salutare le guardie.', '🌾 {N}, {contadino|contadina} di {C}, borbotta: «Lavoriamo noi e mangiano gli altri».', '🌾 Nei campi di {C} {il vecchio|la vecchia} {N} scuote la testa: «Così non si va avanti».'],
    l: ['⚒️ {Il muratore|La muratrice} {N} di {C} ha posato gli attrezzi prima del tramonto. E non è {il solo|la sola}.', '⚒️ {N}, che lavora in miniera vicino a {C}, conta le ore a voce alta.', '⚒️ All’osteria di {C} {N} chiede a tutti: «Ma noi, quando riposiamo?».'],
    m: ['💰 {Il|La} mercante {N} di {C} chiude bottega prima del solito: dice che così non si va avanti.', '💰 {Il|La} mercante {N} di {C} ha comprato una mappa. Dei regni vicini.', '💰 Al mercato di {C} {N} non fa più sconti a nessuno. Brutto segno.'],
    g: ['⚔️ {Il|La} sergente {N} di {C} non canta più la marcia del mattino.', '⚔️ {N}, che ha combattuto mille battaglie, lucida la spada e tace. A {C} se ne sono accorti tutti.', '⚔️ In caserma a {C} {N} dice piano: «Una volta ci rispettavano».'],
    n: ['👑 {Il conte|La contessa} {N} di {C} non ha accettato l’invito a cena. È la terza volta.', '👑 {Il barone|La baronessa} {N} riceve molte visite, di notte, nel palazzo di {C}.', '👑 Alla festa di {C} {il marchese|la marchesa} {N} non ha brindato al regno.'],
    p: ['🙏 {Il sacerdote|La sacerdotessa} {N} di {C} ha fatto una predica molto corta. E molto arrabbiata.', '🙏 Al tempio di {C} {N} ha spento metà delle candele: «Quando le cose cambieranno, le riaccenderò».', '🙏 {N}, che a {C} prega per tutti, da ieri prega per pochi.']
  };
  // le situazioni: k, quando (x = quello che si sa della città e del regno), frasi; j = il mestiere di chi può tornare (chi è nella prima frase)
  DM.PG_LINES = [
    { k: 'pane', j: 'forno', when: x => x.food, t: ['🍞 {Il fornaio|La fornaia} {N} di {C} è {diventato famoso|diventata famosa}: tutti vogliono il suo pane.', '🥧 {N}, che ha un forno a {C}, ha inventato una torta alta come un Soldato. È durata sei minuti.'] },
    { k: 'raccolto', when: x => x.fields && x.sea !== 'inv', t: ['🎃 {N} di {C} ha portato in piazza una zucca più grande {di lui|di lei}. L’ha chiamata «Generale».', '🌾 A {C} i granai sono pieni e {N} ha messo il gatto a fare la guardia ai topi. Dorme.'] },
    { k: 'vittoria', j: 'arte', when: x => x.win, t: ['🎨 {Il pittore|La pittrice} {N} di {C} ha dipinto la vittoria. I nemici sono venuti molto piccoli.', '🎵 {N} di {C} ha scritto una canzone sulla battaglia vinta. Ha ventidue strofe.'] },
    { k: 'guerra', when: x => x.war, t: ['✉️ {N} di {C} scrive ogni giorno a chi è al fronte. Oggi ha mandato anche i calzini.', '🥁 {N}, dodici anni, suona il tamburo per le strade di {C}. Dalle cinque del mattino.', '🏰 {N} di {C} ha insegnato al suo pappagallo a gridare «Chi va là?».'] },
    { k: 'pace', when: x => x.peace, t: ['🕊️ {N} di {C} ha trasformato un elmo in un vaso di fiori. Fa la sua figura.', '🎣 A {C} c’è così tanta pace che {N} ha pescato tutto il giorno. Non ha preso niente, ed è {contento|contenta} lo stesso.'] },
    { k: 'figlio', when: x => x.kid, t: ['👶 {N}, che fa la guardia al palazzo, dice che {P} strilla più di un generale.', '🧸 {N} di {C} ha intagliato un cavallo di legno per {P}. Ora ne vogliono uno tutti i bambini.'] },
    { k: 'nuovo', when: x => x.fresh, t: ['👑 {N} di {C} ha già cambiato il ritratto in bottega: ora c’è {K}. Il naso non è venuto bene.', '🪙 Sulle monete nuove c’è {K}. {N} di {C} ne ha messa via una, per ricordo.'] },
    { k: 'reggenza', when: x => x.reg, t: ['🪁 {K} ha chiesto un aquilone invece della corona. {N}, che lavora a palazzo, gliel’ha fatto.', '📚 {N} insegna a leggere a {K}. Dice che impara in fretta, quando non scappa in giardino.'] },
    { k: 'fede', when: x => x.R, t: ['🕯️ {N} di {C} accende una candela ogni sera per la sua fede, «{R}». Ha finito i candelieri e usa le bottiglie.', '🔔 A {C} {N} suona la campana di «{R}». Sempre con due minuti di ritardo.'] },
    { k: 'tempio', when: x => x.has('tempio'), t: ['🕊️ Sul tetto del tempio di {C} hanno fatto il nido due colombe. {N} porta loro le briciole.'] },
    { k: 'coloni', when: x => x.colo, t: ['🧳 {N} è {arrivato|arrivata} a {C} con una valigia e una ricetta. La ricetta è già famosa.', '🗣️ {N}, {arrivato|arrivata} da lontano, insegna ai bambini di {C} a contare nella sua lingua.'] },
    { k: 'culture', when: x => x.mix, t: ['🎭 A {C} {N} ha messo insieme i balli di due popoli. Nessuno sa i passi, ballano tutti.'] },
    { k: 'inverno', when: x => x.sea === 'inv', t: ['⛄ I bambini di {C} hanno fatto un pupazzo di neve uguale {al sindaco|alla sindaca} {N}. {Lui|Lei} non ha riso.', '🧣 {N} di {C} ha fatto una sciarpa lunga quanto la via principale. Dice che non è finita.'] },
    { k: 'primavera', when: x => x.sea === 'pri', t: ['🌸 {N} di {C} ha piantato fiori lungo tutta la strada. Le api hanno preso casa in municipio.'] },
    { k: 'estate', when: x => x.sea === 'est', t: ['🍧 {N} di {C} vende neve di montagna con lo sciroppo. La fila arriva alle mura.', '😴 Fa così caldo che a {C} {N} ha tenuto lezione dentro la fontana.'] },
    { k: 'autunno', when: x => x.sea === 'aut', t: ['🌰 {N} di {C} ha raccolto castagne per tutto il quartiere. E un riccio, per sbaglio.'] },
    { k: 'grande', when: x => x.pop > 5000, t: ['🏘️ {C} è così grande che {il postino|la postina} {N} si è {perso|persa}. Le lettere arrivano domani.', '🗺️ {N} vende mappe di {C} a chi ci vive da sempre.'] },
    { k: 'cresce', when: x => x.grew, t: ['🍼 A {C} nascono tanti bambini: {N}, che fa scuola, ha messo i banchi anche sulle scale.'] },
    { k: 'mercato', j: 'bottega', when: x => x.has('mercato'), t: ['🛒 {Il|La} mercante {N} di {C} vende di tutto. Anche una sedia con tre gambe, «quasi nuova».', '⚖️ Al mercato di {C} {N} ha contrattato due ore per una pera. Poi l’ha regalata.'] },
    { k: 'officina', j: 'genio', when: x => x.has('officina'), t: ['⚙️ {L’inventore|L’inventrice} {N} di {C} ha costruito una macchina per sbucciare le mele. Funziona, ma lancia le mele.'] },
    { k: 'caserma', when: x => x.has('caserma'), t: ['🥾 In caserma a {C} {N} ha marciato con le scarpe scambiate. Tutto il reparto l’ha {seguito|seguita}.'] },
    { k: 'carcere', when: x => x.has('carcere'), t: ['🔒 {N} fa la guardia al carcere di {C}. Ieri ha perso le chiavi, e le hanno trovate i prigionieri.'] },
    { k: 'mare', j: 'mare', when: x => x.port, t: ['⛵ {Il capitano|La capitana} {N} è {tornato|tornata} a {C} e giura di aver visto un pesce grande come il porto.', '🐚 {N} di {C} ha trovato una bottiglia con un messaggio. C’era scritto: «Avete visto la mia bottiglia?».'] },
    { k: 'repubblica', when: x => x.gov === 'rep', t: ['🗳️ {N} di {C} si è {candidato|candidata} alle elezioni. Promette più panchine.', '📢 In piazza a {C} {N} ha parlato per tre ore. L’applauso più forte è arrivato alla fine.'] },
    { k: 'militare', when: x => x.gov === 'mil', t: ['🎖️ Ora a {C} anche {il panettiere|la panettiera} {N} saluta sull’attenti. Con la pala in mano.'] },
    { k: 'tasse', when: x => x.law('tasse'), t: ['🧾 {N} di {C} ha pagato le tasse tutte in monetine. Le stanno ancora contando.'] },
    { k: 'lavori', when: x => x.law('lavori'), t: ['🏗️ A {C} {N} guarda i cantieri con le mani dietro la schiena, e spiega a tutti come si fa.'] },
    { k: 'contenti', j: 'festa', when: x => x.avg >= 70, t: ['🎉 A {C} {N} ha organizzato una festa. Nessuno sa per che cosa, ma ci sono andati tutti.', '🎻 {N} suona il violino alla fontana di {C}. Oggi la gente ha perfino cantato.'] },
    { k: 'sempre', t: ['🐈 Il gatto di {N}, a {C}, è salito sul tetto del municipio. Sono serviti sei Soldati e un’aringa.', '🧓 {N} di {C} compie cent’anni. Il segreto? «Farmi gli affari miei.»', '🔭 {N} di {C} passa le notti a contare le stelle. È {arrivato|arrivata} a 4.812.', '♟️ {N} di {C} ha battuto a dama tutto il quartiere, e adesso gioca da {solo|sola}. Ha perso.'] }
  ];
  // chi torna: bene, e quando la città ha fame o guai
  DM.PG_BACK = {
    forno: { ok: ['🍞 Il forno di {N}, a {C}, ha aperto la terza bottega.', '🥐 {N}, il forno più famoso di {C}, ora manda il pane anche a palazzo.'], bad: ['🍞 {N} ha spento il forno di {C}: non c’è più farina.'], st: 'Il pane di {N}, a {C}, era ormai famoso in tutto il regno.' },
    arte: { ok: ['🎨 Le opere di {N} sono in tutte le case di {C}. Anche in quelle senza muri dritti.'], bad: ['🎨 {N} di {C} ora dipinge solo tavole apparecchiate. Vuote.'], st: 'Tutti, a {C}, conoscevano le opere di {N}.' },
    bottega: { ok: ['🛒 {N} ha venduto la sedia con tre gambe. Ora a {C} cerca chi ha la quarta.'], bad: ['🛒 {N} ha gli scaffali vuoti: a {C} non arriva più niente.'], st: 'La bottega di {N}, a {C}, vendeva merci di ogni paese.' },
    genio: { ok: ['⚙️ {N} di {C} ha migliorato la macchina per le mele: adesso le lancia sbucciate.'], bad: ['⚙️ {N} di {C} ha inventato una zuppa di sassi. I sassi li ha trovati, la zuppa no.'], st: 'A {C} {N} fece parlare tutti con le sue invenzioni.' },
    mare: { ok: ['⛵ {N} è {tornato|tornata} a {C}: il pesce gigante c’era davvero, dice, ma è scappato.'], bad: ['⛵ {N} pesca giorno e notte per {C}, ma non basta per tutti.'], st: 'Nei porti si raccontavano i viaggi di {N} di {C}.' },
    festa: { ok: ['🎉 {N} rifà la festa a {C}. Stavolta c’è anche un motivo: la festa dell’altra volta.'], bad: ['🎉 A {C} {N} ha rimandato la festa: nessuno balla a pancia vuota.'], st: 'Le feste di {N}, a {C}, si ricordarono per anni.' }
  };
  const on = G => !!(G && G.regni && DM.mode === 'normale' && !G.bat && G.phase === 'play');
  const rn = G => G.round || 1;
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta') && !s.par && !s.ab;
  const pick = L => L[Math.min(L.length - 1, Math.floor(DM.rand() * L.length))];
  const nm = (G, s) => DM.siteNick(G, s) || { no: DM.nameOf(s.k) };
  const cities = (G, o) => G.sites.filter(s => isCity(s) && s.o === o && s.ct && !(DM.rivOn && DM.rivOn(s)));
  const near = (G, a, n) => a !== undefined && rn(G) - a >= 0 && rn(G) - a <= n;
  // (una città senza nome: «della Capitale», «nella Città»)
  const noName = (t, k) => t.replace(/\bdi \{C\}/g, 'della ' + k).replace(/\ba \{C\}/g, 'nella ' + k).replace(/\bA \{C\}/g, 'Nella ' + k).replace(/([,(]|per|che) \{C\}/g, '$1 la ' + k).replace(/\{C\}/g, 'La ' + k);
  DM.pgFill = (t, z) => (z.city.no ? noName(t, z.city.no) : t).replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (m, a, b) => z.f ? b : a).replace(/\{([NCKPR])\}/g, (m, k) => ({ N: z.n, C: z.city, K: z.K, P: z.P, R: z.R })[k] || '');
  // quello che succede in una città e nel regno
  DM.pgSees = function (G, o, s) {
    const q = G.players[o], c = q.ct || {}, S = DM.dyOf(G, o), I = DM.foodInfo ? DM.foodInfo(G, s) : null, r = DM.relList(G, s)[0], kid = S && (S.kids || []).find(z => near(G, z.b, 3)), V = DM.classesOf(s).map(z => s.ct[z.k]);
    const war = G.players.some((p, i) => i !== o && !p.out && !p.reb && DM.dipWar(G, o, i)), K = S && S.K;
    return { food: !!I && !s.fame && I.giri > 6, fields: (G.fields || []).some(f => f.o === o && f.k === 'campo' && DM.ctCityNear(G, o, f.x, f.y) === s), sea: DM.seasonNow(G), win: near(G, c.win, 3), war, peace: !war && DM.ctAtPeace(G, o),
      kid: !!kid, fresh: !!K && K.r0 > 1 && near(G, K.r0, 3) && !S.reg, reg: !!(S && S.reg), P: kid ? (kid.f ? 'la principessa ' : 'il principe ') + kid.n : '', K: K ? DM.rulerTitle(G, o, K) : '',
      R: r && r.v > 50 ? r.R.n : '', colo: !!s.colG && Object.keys(s.colG).length > 0, mix: DM.cuList(G, s).filter(z => z.v > DM.CU.min).length > 1, pop: s.pop || 0, grew: !!s.grew, has: k => DM.cityHas(G, s, k), port: G.sites.some(z => z.k === 'porto' && z.par === s.id),
      gov: DM.govOf(G, o).rep ? 'rep' : DM.govOf(G, o).k, law: k => DM.lawOn(G, o, k), avg: V.reduce((a, b) => a + b, 0) / V.length };
  };
  const born = (G, o, Q, s) => { const f = DM.rand() < .5 ? 1 : 0, lg = DM.lgPeople && DM.lgPeople(G, o), L = (lg ? lg[f ? 'pf' : 'pm'] : DM.FOLK[f ? 'f' : 'm']).filter(n => !Q.P.some(z => z.n === n)); return { n: pick(L), f, city: nm(G, s) }; };

  // ---- ⚠️ una classe che sta per arrabbiarsi ----
  function warn(G, o, Q) {
    let B = null;
    cities(G, o).forEach(s => {
      if (s.riv) return;   // qui lo sanno già
      const T = DM.ctTargets(G, s);
      DM.classesOf(s).forEach(c => {
        const v = s.ct[c.k];
        if (v < DM.CT.red || v >= PG.warnFrom || T[c.k].t >= v || rn(G) - (Q.w[c.k] === undefined ? -99 : Q.w[c.k]) < PG.warnGiri) return;
        if (!B || v < B.v) B = { v, k: c.k, s };
      });
    });
    if (!B) return '';
    Q.w[B.k] = rn(G);
    const L = DM.PG_WARN[B.k], i = pick(L.map((t, j) => j).filter(j => B.k + j !== Q.lw));
    Q.lw = B.k + i;
    return DM.pgFill(L[i], born(G, o, Q, B.s));
  }
  // ---- 🌟 qualcuno che torna ----
  function back(G, o, Q) {
    const L = Q.P.filter(z => rn(G) - z.r >= PG.back);
    if (!L.length || DM.rand() >= PG.backP) return '';
    const z = pick(L), s = DM.siteById(G, z.c), B = DM.PG_BACK[z.j], x = { n: z.n, f: z.f, city: nm(G, s) }, bad = !!s.fame;
    z.r = rn(G); z.s++;
    if (!bad && !z.h && DM.storyPush && rn(G) - (Q.st === undefined ? -99 : Q.st) >= PG.story) { z.h = 1; Q.st = rn(G); DM.storyPush(G, { k: 'king', a: o, x: DM.pgFill(B.st, x), pv: DM.storyFor(G, o) }); }
    return DM.pgFill(pick(bad ? B.bad : B.ok), x);
  }
  // ---- 🎉 una storia nuova ----
  function tale(G, o, Q) {
    const L = cities(G, o);
    if (!L.length) return '';
    const s = pick(L), x = DM.pgSees(G, o, s), O = [];
    if (s.fame || (s.riv && s.riv.at === undefined)) return '';   // con la fame o i guai niente scherzi
    DM.PG_LINES.forEach(z => { if (!z.when || z.when(x)) z.t.forEach((t, i) => { if (z.k + i !== Q.l) O.push({ z, t, i }); }); });
    // prima la situazione, poi la frase: così chi ha più frasi non esce di più
    const ks = [...new Set(O.map(q => q.z.k))], k = pick(ks), e = pick(O.filter(q => q.z.k === k)), who = born(G, o, Q, s);
    Q.l = k + e.i;
    if (e.z.j && !e.i && !Q.P.some(p => p.j === e.z.j)) { Q.P.push({ n: who.n, f: who.f, j: e.z.j, c: s.id, r: rn(G), s: 1 }); if (Q.P.length > PG.keep) Q.P.shift(); }
    return DM.pgFill(e.t, Object.assign(who, { K: x.K, P: x.P, R: x.R }));
  }
  DM.pgTurn = function (G, o) {
    const q = G.players[o];
    if (!on(G) || !q || q.out || q.reb || (DM.isBot && DM.isBot(G, o))) return '';
    const Q = q.pg = q.pg || { w: {}, P: [] };
    Q.P = Q.P.filter(z => { const s = DM.siteById(G, z.c); return isCity(s) && s.o === o; });   // città persa: il personaggio resta là
    const w = warn(G, o, Q);
    if (w) return ' ' + w;
    if (DM.rand() >= PG.chance) return '';
    const m = back(G, o, Q) || tale(G, o, Q);
    return m ? ' ' + m : '';
  };
  const end0 = DM.endTurn;
  DM.endTurn = function (G) {
    const r = end0.apply(this, arguments);
    if (on(G)) DM.tellOnly(G, G.p, DM.pgTurn(G, G.p));   // lo legge solo il padrone (js/alliance.js)
    return r;
  };
})(globalThis.DM = globalThis.DM || {});
