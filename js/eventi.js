// Damamondo – 🧪 👑 Regni: 🃏 il mazzo degli eventi di Regni (deciso il 22 dicembre). Le altre modalità tengono le loro carte.
// - Ogni carta esce solo nella sua stagione e solo se sulla mappa c'è quello che serve (deserto, ghiacci, vulcani, navi…);
//   la stessa carta non esce due volte di fila. Il maltempo dura 1 giro (mezzo mese), le altre cose 3 giri.
// - Regni nelle epoche: le carte che l'epoca ha di suo (pioggia, vento, meteoriti…) restano con le sue parole.
// La carta appena uscita sta in G.events come { k: 'uscita', d: mazzo, fx, until }. Nessun DOM qui.
(function (DM) {
  'use strict';
  const EV = DM.EVR = { good: 1.5, bad: .5, fair: 2, pest: .1, pestWell: .05, party: 10, preach: 15, preachGiri: 6, refugees: 500, quake: 2000, quakeR: 10, melt: 2000, minHp: 500 };
  const T5 = DM.CARDS_NORMAL.giri5[0].title;
  const on = G => !!(G && G.regni && !G.bat && G.phase === 'play');
  const rn = G => G.round || 1;
  const isCity = s => !!s && (s.k === 'cap' || s.k === 'citta') && !s.par && !s.ab;
  const nm = (G, s) => s.name || (G.story && G.story.nm && G.story.nm[s.id]) || (s.k === 'cap' ? 'Capitale di ' + G.names[s.o] : 'Città di ' + G.names[s.o]);
  const pick = L => L[Math.min(L.length - 1, Math.floor(DM.rand() * L.length))];
  const cities = G => G.sites.filter(isCity);
  const last = (G, k, n, text) => { G.events.push({ k, until: rn(G) + n }); return text + ' fino al giro ' + (rn(G) + n - 1) + '.'; };
  const has = (G, B) => { for (let y = .5; y < DM.H; y++) for (let x = .5; x < DM.W; x++) if (B.includes(DM.bAt(G, x, y) || '-')) return true; return false; };
  const unit = (G, kind) => G.units.some(u => DM.TROOPS[u.t] && DM.TROOPS[u.t].kind === kind);
  const mood = G => DM.mode === 'normale' && cities(G).some(s => s.ct);   // la contentezza c'è (per ora solo nell'epoca di oggi)
  const quiet = s => !s.riv;
  const dmg = (z, n) => { z.hp = Math.max(Math.min(z.hp, EV.minHp), z.hp - n); };

  // quando può uscire una carta: se = stagioni (pri est aut inv), need = cosa serve
  const WHEN = {
    pioggia: { se: 'pri est aut', w: 1 }, vento: { w: 1, need: G => unit(G, 'air') || DM.mode !== 'normale' }, tempesta: { w: 1, need: G => unit(G, 'sea') },
    nebbia: { se: 'pri aut inv', w: 1 }, notte: { w: 1 }, sabbia: { w: 1, need: G => has(G, 'D') }, strade: { w: 1, need: G => G.roads.length > 0 },
    aurora: { se: 'pri aut inv', w: 1, need: G => has(G, 'TH') }, caldo: { se: 'est', need: G => has(G, 'I') }, gelo: { se: 'inv', need: G => has(G, 'F') },
    eruzione: { need: G => G.map.volc.length > 0 }, vena: { need: G => mines(G).length > 0 },
    corsa: { need: G => !DM.eventOn(G, 'crollo') }, crollo: { need: G => !DM.eventOn(G, 'corsa') }
  };
  // il maltempo dura 1 giro: si cambiano le parole e la durata della carta che c'è già
  const oneTurn = c => Object.assign({}, c, {
    text: c.text.replace(/per (i prossimi )?3 giri/, 'per 1 giro'),
    play: function (G) { const n = G.events.length, r = c.play.apply(this, arguments); G.events.slice(n).forEach(e => { e.until = rn(G) + 1; }); return r.replace(/ fino al giro \d+\./, ' per questo giro.'); }
  });
  const mines = G => G.sites.filter(s => (s.k === 'min' || s.k === 'mins') && s.mt && (!DM.mineMul || DM.mineMul(G, s) > 0));
  const inRevolt = (G, o) => { const c = DM.capitalOf(G, o); return !!(c && c.riv && c.riv.at === undefined); };   // rivolta, sciopero, Mercanti via o colpo di stato
  const room = (G, s) => s.pop !== undefined && s.pop + EV.refugees <= DM.popLimit(G, s);
  const preachTo = G => cities(G).filter(s => s.ct && quiet(s) && G.players[s.o] && !G.players[s.o].out && !(DM.isBot && DM.isBot(G, s.o)) && !(DM.riotTruce && DM.riotTruce(G, s)));

  // le carte nuove o rifatte
  const MINE = {
    giri5: [
      { fx: 'nevicata', se: 'inv', text: '…c’è una grande nevicata: per 1 giro la gittata di tutte le truppe diminuisce del 50%.', play: G => { G.events.push({ k: 'nevicata', until: rn(G) + 1 }); return 'Gittata dimezzata per questo giro.'; } },
      { fx: 'nebbia', text: '…c’è una nebbia fitta: per 1 giro nessuno può lanciare Bombe e Superbombe.', only: 'normale', play: G => { G.events.push({ k: 'nebbia', until: rn(G) + 1 }); return 'Niente Bombe e Superbombe per questo giro.'; } },
      { fx: 'festa', need: mood, text: '…è festa nazionale: in tutte le città ogni classe è più contenta (+' + EV.party + ').',
        play: G => { const L = cities(G).filter(s => s.ct); L.forEach(s => Object.keys(s.ct).forEach(k => { s.ct[k] = Math.min(100, s.ct[k] + EV.party); })); return 'Contentezza +' + EV.party + ' in ' + L.length + ' città.'; } },
      { fx: 'raccolto', se: 'pri est aut', need: G => (G.fields || []).length > 0 && !DM.eventOn(G, 'carestia'), text: '…è un’annata buona: per 3 giri Campi e Allevamenti danno il 50% di cibo in più.', play: G => last(G, 'raccolto', 3, 'Campi e Allevamenti +50%') },
      { fx: 'mercanti', need: G => DM.eventOn && !DM.eventOn(G, 'mercanti'), text: '…è arrivata la fiera dei mercanti: per 3 giri il cibo si vende al doppio, e i Mercanti sono più contenti (+' + EV.party + ').',
        play: G => { cities(G).forEach(s => { if (s.ct) s.ct.m = Math.min(100, s.ct.m + EV.party); }); return last(G, 'mercanti', 3, 'Il cibo si vende al doppio'); } },
      { fx: 'profughi', need: G => cities(G).some(s => room(G, s)), text: '…arrivano dei profughi in cerca di una casa: una città a caso accoglie ' + EV.refugees + ' abitanti. Più gente, ma anche più bocche da sfamare.',
        play: G => { const s = pick(cities(G).filter(z => room(G, z))); s.pop += EV.refugees; G.cardAt = [s.x, s.y]; return nm(G, s) + ': +' + EV.refugees + ' abitanti.'; } },
      { fx: 'predicatore', need: G => mood(G) && preachTo(G).length > 0, text: '…un predicatore parla contro il re nelle piazze: in una città a caso la rabbia sale di ' + EV.preach + ' per ' + EV.preachGiri + ' giri.',
        play: G => { const s = pick(preachTo(G)); s.pred = rn(G) + EV.preachGiri; G.cardAt = [s.x, s.y]; return nm(G, s) + ': rabbia +' + EV.preach + ' fino al giro ' + (s.pred - 1) + '.'; } }
    ],
    giri10: [
      { fx: 'meteoriti', only: 'normale', text: '…c’è una pioggia di meteoriti, ricchi di metalli: per 3 giri tutti i mezzi di terra, di mare e d’aria costano metà soldi e metà minerali, ma il Banco paga la metà i metalli.', play: G => last(G, 'meteoriti', 3, 'Mezzi a metà prezzo, metalli pagati la metà') },
      { fx: 'terremoto', text: '…c’è un terremoto: entro ' + EV.quakeR + ' cm dal centro ogni edificio e ogni pezzo di mura perde ' + DM.fmtN(EV.quake) + ' di vita (ne restano almeno ' + EV.minHp + ').',
        play: G => {
          const L = G.sites.filter(s => !s.par), c = L.length ? pick(L) : { x: DM.W / 2, y: DM.H / 2 }, near = (x, y) => Math.hypot(x - c.x, y - c.y) <= EV.quakeR;
          const S = G.sites.filter(s => near(s.x, s.y)), W = (G.walls || []).filter(w => near((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2));
          S.concat(W).forEach(z => dmg(z, EV.quake));
          G.cardAt = [c.x, c.y];
          return (c.k ? 'Centro del terremoto: ' + (isCity(c) ? nm(G, c) : DM.nameOf(c.k) + ' di ' + G.names[c.o]) + '. ' : '') + S.length + (S.length === 1 ? ' edificio danneggiato' : ' edifici danneggiati') + (W.length ? ' e ' + W.length + ' pezzi di mura' : '') + '. Nessuno è crollato.';
        } },
      { fx: 'oro', text: '…è l’età dell’oro: ogni Capitale riceve 80.000 soldi. Niente a chi ha la Capitale in rivolta!',
        play: G => { const A = G.players.map((q, o) => o).filter(o => !G.players[o].out && DM.capitalOf(G, o)), no = A.filter(o => inRevolt(G, o));
          A.filter(o => !no.includes(o)).forEach(o => { DM.capitalOf(G, o).inv.mon += 80000; }); return 'Ogni Capitale tranquilla riceve 80.000 soldi.' + (no.length ? ' Niente a: ' + no.map(o => G.names[o]).join(', ') + '.' : ''); } },
      { fx: 'vena', need: G => mines(G).length > 0, text: '…i minatori trovano una vena ricchissima: tutte le miniere, anche sottomarine, producono subito una quantità in più (quelle in sciopero no).',
        play: G => { const L = mines(G); L.forEach(s => { s.inv.mat[s.mt] = Math.round(((s.inv.mat[s.mt] || 0) + DM.QTY[s.mt] * (s.k === 'min' && DM.mineMul ? DM.mineMul(G, s) : 1)) * 10) / 10; }); return L.length + (L.length === 1 ? ' miniera produce' : ' miniere producono') + ' una quantità in più.'; } },
      { fx: 'epidemia', need: G => cities(G).some(s => s.pop), text: '…un’epidemia: ogni città perde il 10% degli abitanti. Con il Pozzo l’acqua è pulita e se ne perde solo la metà.',
        play: G => { let n = 0; cities(G).filter(s => s.pop).forEach(s => { const d = Math.round(s.pop * (DM.cityHas && DM.cityHas(G, s, 'pozzo') ? EV.pestWell : EV.pest)); s.pop -= d; n += d; }); return 'In tutto ' + DM.fmtN(n) + ' abitanti in meno.'; } },
      { fx: 'carestia', se: 'pri est aut', need: G => (G.fields || []).length > 0 && !DM.eventOn(G, 'raccolto'), text: '…non piove da mesi, è carestia: per 3 giri Campi e Allevamenti danno metà cibo.', play: G => last(G, 'carestia', 3, 'Campi e Allevamenti a metà') }
    ]
  };
  // cambiate solo in parte
  const REDO = {
    caldo: c => Object.assign({}, c, { text: c.text + ' Gli edifici sul ghiaccio perdono ' + DM.fmtN(EV.melt) + ' di vita.',
      play: function (G) { const r = c.play.apply(this, arguments), L = G.sites.filter(s => DM.bAt(G, s.x, s.y) === 'I' && !['porto', 'staz', 'mins'].includes(s.k)); L.forEach(s => dmg(s, EV.melt)); return r + (L.length ? ' ' + L.length + (L.length === 1 ? ' edificio danneggiato.' : ' edifici danneggiati.') : ''); } }),
    strade: c => Object.assign({}, c, { winter: '…le strade sono coperte di neve: per 1 giro le strade non raddoppiano la velocità.' })
  };
  const cache = {};
  function all(deck) {
    const key = DM.mode + deck;
    if (cache[key]) return cache[key];
    const base = DM.CARDS_NORMAL[deck], ep = DM.MODE_CARDS && DM.MODE_CARDS[DM.mode] ? DM.MODE_CARDS[DM.mode][deck] : base;
    const own = MINE[deck].filter(c => !c.only || c.only === DM.mode).map(c => Object.assign({ title: T5 }, c)), taken = new Set(own.map(c => c.fx).concat('primavera', 'fiera'));
    // la festa coi soldi resta nelle epoche (lì la contentezza non c'è ancora)
    const out = ep.filter(c => !taken.has(c.fx) || (c.fx === 'festa' && DM.mode !== 'normale')).map(c => {
      const w = WHEN[c.fx] || {}, d = REDO[c.fx] ? REDO[c.fx](c) : c;
      return Object.assign({}, w.w ? oneTurn(d) : d, { se: w.se, need: w.need });
    }).concat(own.map(c => Object.assign({}, WHEN[c.fx] || {}, c)));
    return (cache[key] = out);
  }
  // il mazzo di questo momento
  DM.regniDeck = function (G, deck) {
    if (!on(G) || !MINE[deck]) return null;
    const se = DM.regniDate(G).se, prev = (G.events || []).filter(e => e.k === 'uscita' && e.d === deck && e.until > rn(G)).map(e => e.fx);
    const ok = all(deck).filter(c => (!c.se || c.se.includes(se)) && (!c.need || c.need(G))), fresh = ok.filter(c => !prev.includes(c.fx));
    return (fresh.length ? fresh : ok).map(c => c.winter && se === 'inv' ? Object.assign({}, c, { text: c.winter }) : c);
  };
  DM.regniCards = deck => all(deck);

  const draw0 = DM.drawCard;
  DM.drawCard = function (G, deck) {
    const c = draw0.apply(this, arguments);
    if (on(G) && MINE[deck]) { G.events = G.events.filter(e => !(e.k === 'uscita' && e.d === deck)); G.events.push({ k: 'uscita', d: deck, fx: c.fx, until: rn(G) + (deck === 'giri5' ? 6 : 11) }); }
    return c;
  };
  // 🥶 il gelo finisce: chi è rimasto sul fiume torna sulla riva più vicina (se no resterebbe bloccato nell'acqua)
  const round0 = DM.roundCards;
  DM.roundCards = function (G) {
    const ice = on(G) && (G.events || []).some(e => e.k === 'gelo' && e.until <= rn(G)), r = round0.apply(this, arguments);
    if (!ice || DM.eventOn(G, 'gelo')) return r;
    let n = 0;
    G.units.forEach(u => {
      if (u.carried || u.sg || DM.TROOPS[u.t].kind !== 'land' || DM.bAt(G, u.x, u.y) !== 'F' || DM.canStand(G, u.t, u.x, u.y, u.o)) return;
      for (let d = .1; d <= 6; d += .1) for (let i = 0; i < 24; i++) {
        const x = u.x + Math.cos(i * Math.PI / 12) * d, y = u.y + Math.sin(i * Math.PI / 12) * d;
        if (!DM.WATER.includes(DM.bAt(G, x, y) || 'S') && DM.canStand(G, u.t, x, y, u.o)) { u.x = u.px = x; u.y = u.py = y; n++; return; }
      }
    });
    if (n && DM.syncCarried) DM.syncCarried(G);
    return r + (n ? ' 🧊 Il ghiaccio si scioglie: ' + n + (n === 1 ? ' truppa torna' : ' truppe tornano') + ' a riva.' : '');
  };

  // ---- gli effetti che durano ----
  const yield0 = DM.fieldYield;
  DM.fieldYield = function (G, f) {
    const y = yield0.apply(this, arguments);
    if (!y || !on(G) || f.k === 'reti') return y;
    const m = (DM.eventOn(G, 'raccolto') ? EV.good : 1) * (DM.eventOn(G, 'carestia') ? EV.bad : 1);
    return m === 1 ? y : Math.round(y * m * 10) / 10;
  };
  const sell0 = DM.sellFood;
  DM.sellFood = function (G) {
    if (!on(G) || !DM.eventOn(G, 'mercanti')) return sell0.apply(this, arguments);
    const p0 = DM.FOOD.sell; DM.FOOD.sell = p0 * EV.fair;
    try { return sell0.apply(this, arguments); } finally { DM.FOOD.sell = p0; }
  };
  // quanto vale oggi una tonnellata al Mercato di questa città (contentezza, leggi, Mercanti andati via, fiera)
  DM.foodPrice = function (G, s) {
    return DM.FOOD.sell * (DM.ctMul ? DM.ctMul(G, s, 'm') : 1) * (DM.lawOn && DM.lawOn(G, s.o, 'comm') ? DM.CT.law.commercio : 1) * (s.riv && s.riv.mg !== undefined ? DM.RIV.goneMul : 1) * (DM.eventOn(G, 'mercanti') ? EV.fair : 1);
  };
  // ☄️ i mezzi nuovi di Regni (quelli vecchi li sconta già js/classic.js)
  const cost0 = DM.costOf;
  DM.costOf = function (G, k) {
    const c = cost0.apply(this, arguments), t = DM.TROOPS[k];
    if (!c || !on(G) || DM.mode !== 'normale' || !t || 'NETCXA'.includes(k) || !(t.kind !== 'land' || t.veh) || !DM.eventOn(G, 'meteoriti')) return c;
    return c.map(o => ({ m: Math.round(o.m / 2), r: Object.fromEntries(Object.entries(o.r || {}).map(([m, q]) => [m, Math.ceil(q / 2)])) }));
  };
  // 📢 il predicatore
  const anger0 = DM.ctAnger;
  DM.ctAnger = function (G, s) {
    const A = anger0.apply(this, arguments);
    if (!A || !(s.pred > rn(G))) return A;
    const v = Math.min(100, A.v + EV.preach);
    return { v, why: A.why.concat('+' + EV.preach + ' un predicatore 📢'), red: v > DM.CT.anger.red, col: v > DM.CT.anger.red ? '#c0392b' : v > 40 ? '#d4a017' : '#2e9e4f' };
  };
  // 🌋 la lava su una città: resta abbandonata (si ricostruisce col Municipio nuovo) invece di sparire
  DM.lavaCity = function (G, s) {
    const p = G.p;
    G.p = s.o; s.hp = 0;
    try { return DM.abandonCity(G, s); } finally { if (G.phase === 'play') G.p = p; }
  };
})(globalThis.DM = globalThis.DM || {});
