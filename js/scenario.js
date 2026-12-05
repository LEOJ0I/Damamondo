// Damamondo – scenari: partite che cominciano in un posto e in un giorno veri, con gli stati, le città, le truppe,
// le miniere e le strade già al loro posto. Scegli uno stato: gli altri sono bot. Nessun DOM qui.
// Coordinate in gradi (longitudine, latitudine): diventano cm con la vista della mappa (js/scenario-data.js).
// Niente simboli politici né persone: si gioca alla mappa, con i nomi degli stati e i loro colori.
(function (DM) {
  'use strict';

  // [nome, lon, lat, tipo, soldi] (tipo: cap, citta, acc, porto; min con il minerale: 'min:petrolio')
  // truppe: [tipo, quante, lon, lat] (le truppe di terra o le navi insieme formano un esercito o una flotta)
  const EUROPA_1941 = {
    id: 'europa1941', name: 'Europa, 22 giugno 1941', short: 'Europa 1941', emoji: '🗺️', seed: 1941,
    intro: 'All’alba del 22 giugno 1941 la Germania attacca l’Unione Sovietica lungo un fronte di quasi tremila chilometri. In Africa del Nord Italiani e Tedeschi assediano i Britannici a Tobruk, e nel Mediterraneo le flotte si danno la caccia.',
    fact: 'Il 22 giugno 1941 tre grandi gruppi di eserciti (Nord, Centro e Sud) passarono il confine sovietico: fu la più grande invasione della storia, con milioni di soldati su un fronte dal Mar Baltico al Mar Nero.',
    // squadre di partenza (G.al): l'Asse, gli Alleati; Vichy da sola
    teams: [1, 1, 2, 2, 1, 1, 1, 0],
    sides: [
      {
        name: 'Germania', col: '#6b6f78', money: 400000, mat: { ferro: 6000, carbone: 40, rame: 30, piombo: 30, petrolio: 1500 }, res: { S: 10, T: 2 },
        desc: 'La più forte all’inizio: tre grandi eserciti sul confine sovietico, i sottomarini nell’Atlantico. Ma ha nemici da tutte le parti.',
        cities: [['Berlino', 13.4, 52.5, 'cap'], ['Amburgo', 10, 53.55], ['Monaco di Baviera', 11.58, 48.14], ['Vienna', 16.37, 48.21], ['Varsavia', 21, 52.23], ['Königsberg', 20.5, 54.7],
          ['Parigi', 2.35, 48.86], ['Brest', -4.49, 48.39, 'porto'], ['Oslo', 10.75, 59.9], ['Praga', 14.42, 50.08], ['Belgrado', 20.46, 44.8], ['Atene', 23.73, 37.98], ['Ruhr', 7.2, 51.5, 'min:carbone'], ['Slesia', 18.9, 50.3, 'min:carbone'], ['Lorena', 6.1, 49.2, 'min:ferro']],
        units: [['S', 10, 21.6, 54.4], ['T', 4, 21.6, 54.4], ['S', 10, 23.3, 52.2], ['T', 4, 23.3, 52.2], ['S', 10, 23.6, 50.8], ['T', 4, 23.6, 50.8], ['E', 2, 22, 52.6],
          ['T', 2, 23.4, 32], ['S', 3, 23.4, 32], ['U', 3, -6, 47.2], ['E', 2, 2.3, 50.4], ['S', 6, 2.2, 49.6], ['S', 4, 10.6, 59.6]]
      },
      {
        name: 'Italia', col: '#2e8b57', money: 250000, mat: { ferro: 2000, carbone: 15, rame: 15, piombo: 20, petrolio: 1000 }, res: { S: 6 },
        desc: 'Il Mediterraneo: la flotta a Taranto, l’esercito in Libia contro Tobruk, le isole e i Balcani da tenere.',
        cities: [['Roma', 12.5, 41.9, 'cap'], ['Milano', 9.19, 45.46], ['Torino', 7.68, 45.07], ['Napoli', 14.27, 40.85], ['Palermo', 13.36, 38.12], ['Taranto', 17.24, 40.47, 'porto'],
          ['Tripoli', 13.19, 32.89], ['Bengasi', 20.07, 32.12], ['Tirana', 19.82, 41.33]],
        units: [['S', 8, 22.3, 32.2], ['T', 2, 22.3, 32.2], ['N', 4, 17.6, 39.9], ['N', 2, 15.6, 38.6], ['S', 6, 13.4, 32.6], ['S', 5, 20.2, 40.2], ['S', 4, 22.4, 38.6]]
      },
      {
        name: 'Regno Unito', col: '#c0392b', money: 400000, mat: { ferro: 4000, carbone: 30, rame: 30, piombo: 30, petrolio: 3000 }, res: { S: 10, N: 2 },
        desc: 'Un’isola con la flotta più forte: Scapa Flow, Gibilterra, Malta e Alessandria. Deve resistere a Tobruk e difendere l’Egitto.',
        cities: [['Londra', -.13, 51.5, 'cap'], ['Manchester', -2.24, 53.48], ['Glasgow', -4.25, 55.86], ['Belfast', -5.93, 54.6], ['Plymouth', -4.14, 50.37, 'porto'], ['Scapa Flow', -3.1, 58.9, 'porto'],
          ['Gibilterra', -5.35, 36.14, 'porto'], ['Malta', 14.45, 35.9, 'porto'], ['Tobruk', 23.96, 32.08], ['Alessandria', 29.92, 31.2], ['Il Cairo', 31.23, 30.2], ['Galles', -3.4, 51.75, 'min:carbone']],
        units: [['N', 5, -2.6, 59.4], ['N', 2, -5.8, 35.9], ['N', 4, 28.8, 32.2], ['N', 1, 14.7, 35.6], ['S', 6, 23.8, 32], ['T', 2, 23.8, 32], ['S', 8, 26.8, 31.3], ['T', 3, 26.8, 31.3],
          ['S', 8, 1, 51.2], ['E', 3, .6, 52.2], ['S', 4, 35.3, 32.7]]
      },
      {
        name: 'Unione Sovietica', col: '#d98c1f', money: 400000, mat: { ferro: 6000, carbone: 40, rame: 30, piombo: 30, petrolio: 3000 }, res: { S: 20, T: 2 },
        desc: 'Enorme e presa di sorpresa: deve fermare l’attacco, poi contrattaccare. Ha il petrolio di Baku e il carbone del Donbass.',
        cities: [['Mosca', 37.62, 55.75, 'cap'], ['Leningrado', 30.3, 59.94], ['Kiev', 30.52, 50.45], ['Minsk', 27.56, 53.9], ['Riga', 24.1, 56.95], ['Odessa', 30.73, 46.48], ['Sebastopoli', 33.52, 44.6, 'porto'],
          ['Stalingrado', 44.5, 48.7], ['Char’kov', 36.23, 49.99], ['Smolensk', 32.05, 54.78], ['Baku', 49.87, 40.4, 'min:petrolio'], ['Donbass', 38, 48, 'min:carbone'], ['Krivoj Rog', 33.4, 47.9, 'min:ferro']],
        units: [['S', 10, 25.6, 55.2], ['T', 3, 25.6, 55.2], ['S', 10, 25.5, 52.6], ['T', 3, 25.5, 52.6], ['S', 10, 25.6, 50.2], ['T', 3, 25.6, 50.2], ['S', 8, 28.8, 47.4], ['T', 2, 28.8, 47.4],
          ['S', 6, 30.6, 61.4], ['N', 2, 27.6, 59.8], ['N', 3, 32.6, 44], ['E', 2, 30, 53]]
      },
      {
        name: 'Romania', col: '#d4b106', money: 120000, mat: { petrolio: 3000, ferro: 1000, rame: 10, piombo: 10 }, res: { S: 4 },
        desc: 'Piccola ma con il petrolio di Ploiești, che serve a tutti. Attacca verso Odessa insieme alla Germania.',
        cities: [['Bucarest', 26.1, 44.43, 'cap'], ['Iași', 27.6, 47.16], ['Costanza', 28.65, 44.17, 'porto'], ['Timișoara', 21.23, 45.75], ['Ploiești', 26.02, 44.94, 'min:petrolio']],
        units: [['S', 8, 27.6, 47.6], ['T', 1, 27.6, 47.6], ['S', 4, 26.1, 45.4]]
      },
      {
        name: 'Ungheria', col: '#8e44ad', money: 100000, mat: { ferro: 1000, carbone: 10, rame: 10, piombo: 10 }, res: { S: 4 },
        desc: 'In mezzo all’Europa, tra Germania, Romania e Unione Sovietica: alleata della Germania.',
        cities: [['Budapest', 19.04, 47.5, 'cap'], ['Debrecen', 21.63, 47.53], ['Cluj', 23.6, 46.77], ['Kassa', 21.26, 48.72]],
        units: [['S', 6, 22.6, 48.3], ['T', 1, 22.6, 48.3], ['S', 4, 19.2, 47.2]]
      },
      {
        name: 'Finlandia', col: '#16a2b8', money: 80000, mat: { ferro: 1000, rame: 10, piombo: 10 }, res: { S: 4 },
        desc: 'Laghi e foreste a nord, Leningrado a un passo. Vuole riprendersi le terre perse l’anno prima.',
        cities: [['Helsinki', 24.94, 60.17, 'cap'], ['Turku', 22.27, 60.45, 'porto'], ['Tampere', 23.76, 61.5], ['Oulu', 25.47, 65.01]],
        units: [['S', 8, 28.9, 61.6], ['S', 4, 29.2, 63]]
      },
      {
        name: 'Francia di Vichy', col: '#2563a8', money: 120000, mat: { ferro: 1500, carbone: 10, rame: 10, piombo: 10 }, res: { S: 4 },
        desc: 'Il sud della Francia e l’Africa del Nord, con la flotta a Tolone. Non è alleata di nessuno: decide lei da che parte stare.',
        cities: [['Vichy', 3.43, 46.13, 'cap'], ['Marsiglia', 5.37, 43.3], ['Lione', 4.84, 45.76], ['Tolosa', 1.44, 43.6], ['Tolone', 5.93, 43.12, 'porto'], ['Algeri', 3.06, 36.75], ['Tunisi', 10.18, 36.8], ['Casablanca', -7.6, 33.57], ['Damasco', 36.3, 33.5]],
        units: [['N', 3, 6.1, 42.8], ['S', 5, 3.1, 36.4], ['S', 3, 36.1, 33.3], ['S', 4, 4.2, 45.2]]
      }
    ]
  };
  DM.SCENARIOS = [EUROPA_1941];
  DM.scenarioById = id => DM.SCENARIOS.find(s => s.id === id) || null;
  const LETTERS = 'ABCDEFGH';   // nei dati: la lettera del giocatore 0, 1, 2…

  const proj = v => ({ x: lon => (lon - v[0]) / (v[1] - v[0]) * DM.W, y: lat => (lat - v[2]) / (v[3] - v[2]) * DM.H });
  // il punto valido più vicino (a spirale): ok(x, y) dice se va bene
  function near(x, y, ok, max) {
    if (ok(x, y)) return [x, y];
    for (let r = .1; r <= (max || 2); r += .1) for (let k = 0, n = Math.max(8, Math.round(r * 20)); k < n; k++) {
      const a = k / n * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (px > .2 && py > .2 && px < DM.W - .2 && py < DM.H - .2 && ok(px, py)) return [px, py];
    }
    return null;
  }

  // Crea la partita dello scenario id. human: lo stato scelto (-1 = tutti bot); lvl: il livello dei bot.
  DM.newScenario = function (id, human, lvl) {
    const S = DM.scenarioById(id), D = DM.SCEN_DATA[id];
    if (!S || !D) throw new Error('Scenario sconosciuto.');
    const G = DM.newGame({ scen: id, gen: 5 }, S.seed), P = proj(D.view), n = S.sides.length;
    DM.setPlayers(G, n);
    G.scen = id;
    G.cols = S.sides.map(s => s.col);
    G.al = S.teams.slice();
    for (let o = 0; o < n; o++) {
      if (o !== human) DM.setBot(G, o, lvl || 'normale');
      G.names[o] = S.sides[o].name;
      G.players[o] = { kit: null, sold: '', out: false, noCap: false, dice: 0,
        res: Object.assign({ S: 0, C: 1, N: 0, E: 0, acc: 1, citta: 0, min: 1, porto: 0, aer: 0, col: 0, ponte1: 0, ponte2: 0 }, S.sides[o].res) };
    }
    // il territorio: chi controllava ogni pezzo di terra quel giorno
    const TW = DM.W * DM.TR;
    D.terr.split(';').forEach((row, j) => {
      let i = 0;
      row.replace(/([A-Z])([0-9a-z]+)/g, (_, c, k) => {
        k = parseInt(k, 36);
        const o = LETTERS.indexOf(c);
        if (o >= 0) for (let q = i; q < i + k; q++) {
          if (!DM.NO_CLAIM.includes(DM.bAt(G, (q + .5) / DM.TR, (j + .5) / DM.TR))) G.terr[j * TW + q] = o;
        }
        i += k;
      });
    });
    const landOk = (x, y) => { const b = DM.bAt(G, x, y); return !!b && !DM.NO_CLAIM.includes(b); };
    const waterOk = (x, y) => DM.bAt(G, x, y) === 'S';
    S.sides.forEach((sd, o) => {
      // edifici
      sd.cities.forEach(([name, lo, la, k0]) => {
        const k = (k0 || 'citta').split(':')[0], mt = (k0 || '').split(':')[1];
        const p = near(P.x(lo), P.y(la), k === 'porto' ? waterOk : landOk, 2.5);
        if (!p) return;
        const s = DM.addSite(G, o, k, p[0], p[1], Object.assign({ name, pre: 1 }, mt ? { mt } : {}));   // pre: c'era già (non conta per i trofei)
        if (k === 'cap') {
          s.inv.mon = sd.money; Object.assign(s.inv.mat, sd.mat);
          DM.addSite(G, o, 'aer', p[0], p[1], { par: s.id });   // l'Aeroporto nella Capitale (come all'inizio delle altre partite)
        } else if (k === 'citta') s.inv.mon = 20000;
        else if (k === 'min') s.inv.mat[mt] = DM.QTY[mt];
        if (k !== 'min') DM.claim(G, o, p[0], p[1]);   // la terra intorno (solo quella di nessuno)
      });
      // truppe: insieme in un esercito (o una flotta), se possono
      sd.units.forEach(([t, k, lo, la]) => {
        const T = DM.TROOPS[t], ok = (x, y) => DM.canStand(G, t, x, y, o) && (T.kind !== 'air' || landOk(x, y));
        const p = near(P.x(lo), P.y(la), ok, 3);
        if (!p) return;
        const same = G.units.filter(u => u.o === o && Math.abs(u.x - p[0]) < 1e-6 && Math.abs(u.y - p[1]) < 1e-6 && !u.carried);
        let g = same.length && same[0].g ? same[0].g : 0, an = same.length && same[0].g ? same[0].an : 0;
        for (let i = 0; i < k; i++) {
          const u = DM.addUnit(G, t, o, p[0], p[1]);
          const team = G.units.filter(v => v.o === o && v.x === p[0] && v.y === p[1]);
          const okArmy = t !== 'U' && team.length > 1 && team.every(v => DM.compatible(v.t, t)) && DM.armyPts(team) <= DM.ARMY_MAX;
          if (okArmy) {
            if (!g) {
              g = ++G.gid;
              const used = G.units.filter(v => v.o === o && v.g).map(v => v.an);
              an = 1; while (used.includes(an)) an++;
              team.forEach(v => { v.g = g; v.an = an; });
            } else { u.g = g; u.an = an; }
          } else if (team.length > 1) {   // non ci sta: un po' più in là, da sola
            const q = near(p[0] + .5, p[1], ok, 2);
            if (q) { u.x = u.px = q[0]; u.y = u.py = q[1]; }
          }
        }
      });
    });
    // strade: le città di ogni stato collegate tra loro (le più vicine, se tra le due non c'è il mare; i fiumi hanno già i loro ponti)
    const landPath = (a, b) => { const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(L / .05); for (let i = 1; i < n; i++) { const k = DM.bAt(G, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n); if (!k || 'SIZ'.includes(k)) return false; } return true; };
    S.sides.forEach((sd, o) => {
      const towns = G.sites.filter(s => s.o === o && !s.par && (s.k === 'cap' || s.k === 'citta' || s.k === 'min'));
      const cap = towns.find(s => s.k === 'cap');
      if (!cap) return;
      const net = [cap], left = towns.filter(s => s !== cap);
      for (let guard = 0; guard < 40 && left.length; guard++) {
        let best = null;
        for (const a of net) for (const b of left) {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > 9 || (best && d >= best.d)) continue;
          if (landPath(a, b)) best = { a, b, d };
        }
        if (!best) break;
        G.roads.push({ o, a: best.a.id, b: best.b.id, x1: best.a.x, y1: best.a.y, x2: best.b.x, y2: best.b.y });
        net.push(best.b); left.splice(left.indexOf(best.b), 1);
      }
    });
    G.phase = 'play';
    return G;
  };
})(globalThis.DM = globalThis.DM || {});
