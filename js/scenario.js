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
    neutral: [7],   // Vichy: nessuno la attacca e lei non attacca nessuno (chi la attacca entra in guerra con lei)
    // obiettivi segreti: ogni stato pesca una carta a caso dal suo mazzo. c: conquista le città, kill: distruggi truppe,
    // hold: tieni Capitale e città fino al giro, elim: elimina lo stato
    goals: [
      [{ c: ['Mosca'] }, { c: ['Leningrado', 'Kiev'] }, { c: ['Kiev', 'Donbass', 'Krivoj Rog'] }, { elim: 3 }, { kill: 80 }, { c: ['Alessandria', 'Il Cairo'] }],
      [{ c: ['Alessandria', 'Il Cairo'] }, { c: ['Malta', 'Tobruk'] }, { c: ['Gibilterra'] }, { kill: 40 }, { hold: 25 }],
      [{ c: ['Tripoli', 'Bengasi'] }, { c: ['Roma'] }, { elim: 1 }, { c: ['Atene', 'Belgrado'] }, { hold: 25 }, { kill: 60 }],
      [{ c: ['Berlino'] }, { c: ['Varsavia', 'Königsberg'] }, { c: ['Bucarest', 'Ploiești'] }, { c: ['Helsinki'] }, { hold: 25 }, { kill: 80 }],
      [{ c: ['Odessa', 'Sebastopoli'] }, { c: ['Kiev'] }, { hold: 30 }, { kill: 25 }],
      [{ c: ['Kiev'] }, { c: ['Minsk'] }, { hold: 30 }, { kill: 25 }],
      [{ c: ['Leningrado'] }, { c: ['Riga'] }, { hold: 30 }, { kill: 25 }],
      [{ hold: 30 }, { c: ['Gibilterra'] }, { c: ['Malta'] }, { kill: 20 }]
    ],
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
        units: [['S', 8, 22.3, 32.2], ['T', 2, 22.3, 32.2], ['N', 4, 17.6, 39.9], ['N', 2, 14.4, 40.45], ['S', 6, 13.4, 32.6], ['S', 5, 20.2, 40.2], ['S', 4, 22.4, 38.6]]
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
  // 6 giugno 1944: lo sbarco in Normandia. Gli eserciti alleati sono già a terra sulle spiagge (dalle navi si scende
  // solo in un Porto: per portare altre truppe serve prendere Cherbourg); Roma è appena stata liberata; a est i Sovietici
  // sono al confine della Romania. Tocca prima agli Alleati.
  const EUROPA_1944 = {
    id: 'europa1944', name: 'Europa, 6 giugno 1944', short: 'Europa 1944', emoji: '⚓', seed: 1944,
    intro: 'All’alba del 6 giugno 1944 migliaia di navi attraversano la Manica: Americani, Britannici e Canadesi sbarcano sulle spiagge della Normandia. In Italia Roma è appena stata liberata, e a est i Sovietici preparano la loro grande offensiva.',
    fact: 'Lo sbarco in Normandia fu il più grande sbarco dal mare della storia: in un solo giorno arrivarono a terra più di 150.000 soldati, su cinque spiagge chiamate Utah, Omaha, Gold, Juno e Sword.',
    teams: [1, 1, 1, 1, 2, 2, 2, 2],
    goals: [
      [{ c: ['Parigi'] }, { c: ['Cherbourg', 'Caen'] }, { c: ['Firenze', 'Milano'] }, { c: ['Berlino'] }, { kill: 60 }, { elim: 4 }],
      [{ c: ['Caen', 'Anversa'] }, { c: ['Calais', 'Anversa'] }, { c: ['Atene'] }, { c: ['Amburgo'] }, { hold: 25 }, { kill: 60 }],
      [{ c: ['Marsiglia', 'Lione'] }, { c: ['Parigi'] }, { hold: 30 }, { kill: 30 }],
      [{ c: ['Minsk', 'Varsavia'] }, { c: ['Bucarest', 'Ploiești'] }, { c: ['Berlino'] }, { c: ['Budapest'] }, { elim: 7 }, { kill: 80 }],
      [{ hold: 25 }, { kill: 80 }, { c: ['Roma', 'Napoli'] }, { c: ['Kiev'] }, { elim: 2 }],
      [{ hold: 30 }, { kill: 25 }, { c: ['Odessa'] }, { c: ['Kiev'] }],
      [{ hold: 30 }, { kill: 25 }, { c: ['Odessa'] }, { c: ['Sebastopoli'] }],
      [{ hold: 30 }, { kill: 25 }, { c: ['Leningrado'] }, { kill: 40 }]
    ],
    sides: [
      {
        name: 'Stati Uniti', col: '#24447f', money: 500000, mat: { ferro: 6000, carbone: 40, rame: 40, piombo: 40, petrolio: 5000 }, res: { S: 12, T: 3, N: 2, E: 2 },
        desc: 'Sbarcano a Utah e Omaha con la flotta alle spalle, e in Italia hanno appena liberato Roma. Sono i più ricchi, ma lontani da casa.',
        cities: [['Napoli', 14.27, 40.85, 'cap'], ['Roma', 12.5, 41.9], ['Palermo', 13.36, 38.12], ['Foggia', 15.55, 41.46], ['Bari', 16.87, 41.12, 'porto'], ['Cagliari', 9.11, 39.22, 'porto'], ['Plymouth', -4.14, 50.37, 'porto']],
        units: [['S', 10, -1.2, 49.36], ['T', 3, -1.2, 49.36], ['N', 4, -1.05, 49.98], ['S', 10, 12.3, 42.15], ['T', 4, 12.3, 42.15], ['N', 3, 13.8, 40.4], ['E', 3, -3.6, 50.7]]
      },
      {
        name: 'Regno Unito', col: '#c0392b', money: 400000, mat: { ferro: 4000, carbone: 30, rame: 30, piombo: 30, petrolio: 3000 }, res: { S: 10, T: 2, N: 2 },
        desc: 'Con i Canadesi sbarcano a Gold, Juno e Sword, davanti a Caen. Hanno la flotta più grande e l’Ottava Armata in Italia.',
        cities: [['Londra', -.13, 51.5, 'cap'], ['Portsmouth', -1.09, 50.8, 'porto'], ['Manchester', -2.24, 53.48], ['Glasgow', -4.25, 55.86], ['Scapa Flow', -3.1, 58.9, 'porto'], ['Gibilterra', -5.35, 36.14, 'porto'],
          ['Malta', 14.45, 35.9, 'porto'], ['Tripoli', 13.19, 32.89], ['Alessandria', 29.92, 31.2, 'porto'], ['Il Cairo', 31.23, 30.2], ['Galles', -3.4, 51.75, 'min:carbone']],
        units: [['S', 10, -.4, 49.25], ['T', 4, -.4, 49.25], ['N', 5, .05, 49.92], ['N', 4, -2.6, 59.4], ['S', 8, 13.7, 42.1], ['T', 2, 13.7, 42.1], ['E', 3, -.5, 51.2], ['N', 2, 29.3, 31.6]]
      },
      {
        name: 'Francia Libera', col: '#7b8fe0', money: 150000, mat: { ferro: 1500, carbone: 10, rame: 10, piombo: 10, petrolio: 800 }, res: { S: 5 },
        desc: 'Parte dall’Africa del Nord e dalla Corsica, con un corpo d’armata in Italia: vuole tornare in Francia e liberare Parigi.',
        cities: [['Algeri', 3.06, 36.75, 'cap'], ['Orano', -.64, 35.7, 'porto'], ['Casablanca', -7.6, 33.57], ['Tunisi', 10.18, 36.8], ['Ajaccio', 8.74, 41.92, 'porto'], ['Damasco', 36.3, 33.5]],
        units: [['S', 8, 3.2, 36.4], ['T', 2, 3.2, 36.4], ['S', 5, 12.75, 42.3], ['S', 3, 9.1, 42.2], ['N', 2, 5.5, 37.2]]
      },
      {
        name: 'Unione Sovietica', col: '#d98c1f', money: 450000, mat: { ferro: 6000, carbone: 40, rame: 30, piombo: 30, petrolio: 3000 }, res: { S: 20, T: 3 },
        desc: 'Ha già ripreso l’Ucraina e la Crimea e ammassa eserciti enormi davanti alla Bielorussia. Il più grande esercito in campo.',
        cities: [['Mosca', 37.62, 55.75, 'cap'], ['Leningrado', 30.3, 59.94], ['Kiev', 30.52, 50.45], ['Smolensk', 32.05, 54.78], ['Odessa', 30.73, 46.48], ['Sebastopoli', 33.52, 44.6, 'porto'],
          ['Stalingrado', 44.5, 48.7], ['Char’kov', 36.23, 49.99], ['Baku', 49.87, 40.4, 'min:petrolio'], ['Donbass', 38, 48, 'min:carbone'], ['Krivoj Rog', 33.4, 47.9, 'min:ferro']],
        units: [['S', 10, 29.4, 57.4], ['T', 3, 29.4, 57.4], ['S', 10, 31.6, 54.7], ['T', 4, 31.6, 54.7], ['S', 10, 30.9, 52.7], ['T', 3, 30.9, 52.7], ['S', 10, 26.4, 50.4], ['T', 4, 26.4, 50.4],
          ['S', 8, 27, 48.4], ['T', 3, 27, 48.4], ['S', 8, 29.8, 47.2], ['T', 2, 29.8, 47.2], ['S', 8, 30, 60.3], ['N', 3, 33.3, 44], ['E', 2, 32, 55.5]]
      },
      {
        name: 'Germania', col: '#6b6f78', money: 450000, mat: { ferro: 6000, carbone: 40, rame: 30, piombo: 30, petrolio: 1000 }, res: { S: 12, T: 2 },
        desc: 'Occupa mezza Europa ma deve difendersi su tre fronti: Normandia, Italia ed Est. Il suo esercito più forte aspetta lo sbarco a Calais.',
        cities: [['Berlino', 13.4, 52.5, 'cap'], ['Amburgo', 10, 53.55], ['Monaco di Baviera', 11.58, 48.14], ['Vienna', 16.37, 48.21], ['Praga', 14.42, 50.08], ['Königsberg', 20.5, 54.7], ['Varsavia', 21, 52.23],
          ['Minsk', 27.56, 53.9], ['Riga', 24.1, 56.95], ['Parigi', 2.35, 48.86], ['Caen', -.37, 49.18], ['Cherbourg', -1.62, 49.64, 'porto'], ['Calais', 1.86, 50.95], ['Anversa', 4.4, 51.22, 'porto'],
          ['Brest', -4.49, 48.39, 'porto'], ['Lione', 4.84, 45.76], ['Marsiglia', 5.37, 43.3], ['Milano', 9.19, 45.46], ['Firenze', 11.25, 43.77], ['Oslo', 10.75, 59.9], ['Belgrado', 20.46, 44.8], ['Atene', 23.73, 37.98],
          ['Ruhr', 7.2, 51.5, 'min:carbone'], ['Slesia', 18.9, 50.3, 'min:carbone'], ['Lorena', 6.1, 49.2, 'min:ferro']],
        units: [['S', 8, -.7, 48.72], ['T', 3, -.7, 48.72], ['S', 10, 1.9, 50.6], ['T', 4, 1.9, 50.6], ['S', 6, -2.8, 48.2], ['S', 8, 11.7, 43.1], ['T', 3, 11.7, 43.1], ['S', 6, 13.2, 42.9],
          ['S', 10, 27.6, 57.4], ['T', 2, 27.6, 57.4], ['S', 10, 29.3, 54.5], ['T', 3, 29.3, 54.5], ['S', 8, 28.6, 53], ['S', 10, 24.6, 49.8], ['T', 4, 24.6, 49.8], ['S', 6, 28.3, 46.7],
          ['U', 3, -8, 47.5], ['E', 2, 3.2, 50.1], ['S', 4, 10.6, 59.6], ['S', 4, 20.5, 44.6]]
      },
      {
        name: 'Ungheria', col: '#8e44ad', money: 100000, mat: { ferro: 1000, carbone: 10, rame: 10, piombo: 10 }, res: { S: 4 },
        desc: 'Occupata dai Tedeschi a marzo, difende i passi dei Carpazi: il fronte sovietico è a pochi giorni di marcia.',
        cities: [['Budapest', 19.04, 47.5, 'cap'], ['Debrecen', 21.63, 47.53], ['Cluj', 23.6, 46.77], ['Seghedino', 20.15, 46.25]],
        units: [['S', 6, 24.6, 48.3], ['T', 1, 24.6, 48.3], ['S', 4, 19.2, 47.2]]
      },
      {
        name: 'Romania', col: '#d4b106', money: 120000, mat: { petrolio: 3000, ferro: 1000, rame: 10, piombo: 10 }, res: { S: 4 },
        desc: 'Il suo petrolio fa andare i carri armati tedeschi, e i Sovietici sono già sul confine. Deve resistere.',
        cities: [['Bucarest', 26.1, 44.43, 'cap'], ['Iași', 27.6, 47.16], ['Costanza', 28.65, 44.17, 'porto'], ['Timișoara', 21.23, 45.75], ['Ploiești', 26.02, 44.94, 'min:petrolio']],
        units: [['S', 8, 27.2, 47], ['T', 1, 27.2, 47], ['S', 4, 26.1, 45.4]]
      },
      {
        name: 'Finlandia', col: '#16a2b8', money: 80000, mat: { ferro: 1000, rame: 10, piombo: 10 }, res: { S: 4 },
        desc: 'Tiene la Carelia fino al lago Onega, ma Leningrado è libera e i Sovietici stanno per attaccare.',
        cities: [['Helsinki', 24.94, 60.17, 'cap'], ['Turku', 22.27, 60.45, 'porto'], ['Tampere', 23.76, 61.5], ['Oulu', 25.47, 65.01], ['Viipuri', 28.73, 60.71], ['Petrozavodsk', 34.36, 61.79]],
        units: [['S', 8, 29.3, 60.9], ['S', 4, 33.5, 61.2], ['S', 4, 31, 64]]
      }
    ]
  };
  // 4 agosto 1914: la Germania entra nel Belgio neutrale per arrivare a Parigi e il Regno Unito le dichiara guerra.
  // Il Belgio e i paesi neutrali sono terre di nessuno; l'Italia è neutrale (chi la attacca se la trova contro).
  // Niente carri armati né elicotteri all'inizio: non erano ancora stati inventati. Tocca prima alla Germania.
  const EUROPA_1914 = {
    id: 'europa1914', name: 'Europa, 4 agosto 1914', short: 'Europa 1914', emoji: '🎖️', seed: 1914,
    intro: 'Un mese dopo l’attentato di Sarajevo l’Europa è in guerra. Il 4 agosto 1914 l’esercito tedesco entra nel Belgio per arrivare a Parigi, e il Regno Unito dichiara guerra alla Germania. A est i Russi si muovono, a sud l’Austria-Ungheria attacca la Serbia. L’Italia per ora resta a guardare.',
    fact: 'Tutti pensavano che la guerra sarebbe finita “entro Natale”. Durò invece più di quattro anni, fino al novembre 1918, e la chiamarono la Grande Guerra.',
    teams: [1, 1, 1, 2, 2, 2, 2, 0],
    neutral: [7],
    goals: [
      [{ c: ['Parigi'] }, { c: ['Varsavia'] }, { c: ['Londra'] }, { c: ['Verdun', 'Nancy'] }, { kill: 80 }, { elim: 3 }],
      [{ c: ['Belgrado'] }, { c: ['Kiev'] }, { c: ['Varsavia', 'Brest-Litovsk'] }, { hold: 25 }, { kill: 60 }, { elim: 6 }],
      [{ c: ['Il Cairo'] }, { c: ['Tiflis'] }, { c: ['Odessa'] }, { hold: 20 }, { kill: 40 }],
      [{ c: ['Strasburgo', 'Metz'] }, { c: ['Berlino'] }, { c: ['Colonia', 'Saar'] }, { hold: 25 }, { kill: 60 }],
      [{ c: ['Costantinopoli'] }, { c: ['Amburgo'] }, { c: ['Baghdad', 'Gerusalemme'] }, { kill: 50 }, { elim: 2 }],
      [{ c: ['Königsberg', 'Danzica'] }, { c: ['Leopoli', 'Cracovia'] }, { c: ['Costantinopoli'] }, { c: ['Berlino'] }, { kill: 80 }, { elim: 1 }],
      [{ c: ['Sarajevo', 'Zagabria'] }, { c: ['Budapest'] }, { hold: 12 }, { kill: 25 }],
      [{ c: ['Trento', 'Trieste'] }, { c: ['Vienna'] }, { hold: 15 }, { kill: 30 }]
    ],
    sides: [
      {
        name: 'Germania', col: '#6b6f78', money: 450000, mat: { ferro: 5000, carbone: 50, rame: 30, piombo: 30, petrolio: 500 }, res: { S: 12, N: 2 },
        desc: 'Il piano è veloce: passare dal Belgio, prendere Parigi in poche settimane e poi voltarsi contro la Russia. Ha l’esercito più forte d’Europa.',
        cities: [['Berlino', 13.4, 52.5, 'cap'], ['Amburgo', 10, 53.55], ['Kiel', 10.13, 54.32, 'porto'], ['Colonia', 6.96, 50.94], ['Monaco di Baviera', 11.58, 48.14], ['Strasburgo', 7.75, 48.58], ['Metz', 6.18, 49.12],
          ['Breslavia', 17.04, 51.11], ['Danzica', 18.65, 54.35], ['Königsberg', 20.5, 54.7], ['Posen', 16.93, 52.41], ['Ruhr', 7.2, 51.5, 'min:carbone'], ['Saar', 7.0, 49.3, 'min:carbone'], ['Slesia', 18.9, 50.3, 'min:carbone']],
        units: [['S', 12, 6.4, 50.6], ['S', 10, 6.9, 49.6], ['S', 6, 7.5, 48.3], ['S', 8, 21.3, 54.2], ['S', 4, 17.5, 51.4], ['N', 6, 7.8, 54.3], ['U', 3, 4.5, 55.5]]
      },
      {
        name: 'Austria-Ungheria', col: '#c9a227', money: 300000, mat: { ferro: 3000, carbone: 30, rame: 20, piombo: 20, petrolio: 800 }, res: { S: 10, N: 1 },
        desc: 'Un grande impero di tanti popoli, da Praga a Trieste. Ha appena dichiarato guerra alla Serbia, ma deve guardarsi dalla Russia in Galizia.',
        cities: [['Vienna', 16.37, 48.21, 'cap'], ['Budapest', 19.04, 47.5], ['Praga', 14.42, 50.08], ['Cracovia', 19.94, 50.06], ['Leopoli', 24.03, 49.84], ['Trieste', 13.77, 45.65, 'porto'], ['Pola', 13.85, 44.87, 'porto'],
          ['Trento', 11.12, 46.07], ['Zagabria', 15.98, 45.81], ['Sarajevo', 18.41, 43.86], ['Cluj', 23.6, 46.77], ['Boemia', 13.6, 50.5, 'min:carbone']],
        units: [['S', 8, 19.9, 45.1], ['S', 6, 19.0, 44.3], ['S', 10, 23.2, 50.0], ['S', 4, 25.4, 48.6], ['N', 4, 14.2, 44.4]]
      },
      {
        name: 'Impero ottomano', col: '#2e8b57', money: 200000, mat: { ferro: 1500, carbone: 10, rame: 20, piombo: 10, petrolio: 1500 }, res: { S: 8 },
        desc: 'Tiene gli Stretti tra il Mar Nero e il Mediterraneo: senza Costantinopoli, Russia e Alleati non possono aiutarsi. Ha fronti dal Caucaso al canale di Suez.',
        cities: [['Costantinopoli', 28.98, 41.01, 'cap'], ['Smirne', 27.14, 38.42, 'porto'], ['Ankara', 32.85, 39.93], ['Erzurum', 41.27, 39.9], ['Trebisonda', 39.72, 41.0], ['Damasco', 36.3, 33.5], ['Gerusalemme', 35.21, 31.77],
          ['Baghdad', 44.36, 33.31], ['Mosul', 43.13, 36.34, 'min:petrolio']],
        units: [['S', 8, 27.6, 41.4], ['S', 6, 41.6, 39.7], ['S', 5, 34.9, 31.3], ['S', 3, 44.0, 32.6], ['N', 2, 29.4, 41.5]]
      },
      {
        name: 'Francia', col: '#3a6fd8', money: 350000, mat: { ferro: 4000, carbone: 30, rame: 20, piombo: 20, petrolio: 500 }, res: { S: 12, N: 2 },
        desc: 'Vuole riprendersi l’Alsazia e la Lorena, perse nel 1871, ma il grosso dei Tedeschi sta arrivando dal Belgio, verso Parigi.',
        cities: [['Parigi', 2.35, 48.86, 'cap'], ['Lilla', 3.06, 50.63], ['Verdun', 5.38, 49.16], ['Nancy', 6.18, 48.69], ['Lione', 4.84, 45.76], ['Marsiglia', 5.37, 43.3], ['Tolone', 5.93, 43.12, 'porto'], ['Bordeaux', -.58, 44.84],
          ['Brest', -4.49, 48.39, 'porto'], ['Algeri', 3.06, 36.75], ['Tunisi', 10.18, 36.8], ['Briey', 5.94, 49.25, 'min:ferro']],
        units: [['S', 12, 5.9, 48.9], ['S', 8, 3.3, 50.2], ['S', 6, 4.6, 49.6], ['S', 4, 3.2, 36.4], ['N', 4, 6.3, 42.6]]
      },
      {
        name: 'Regno Unito', col: '#c0392b', money: 400000, mat: { ferro: 4000, carbone: 50, rame: 30, piombo: 30, petrolio: 1000 }, res: { S: 6, N: 3 },
        desc: 'Il suo esercito è piccolo, ma la sua flotta è la più grande del mondo. Deve portare i soldati in Francia e tenere chiuso il Mare del Nord.',
        cities: [['Londra', -.13, 51.5, 'cap'], ['Dover', 1.31, 51.13, 'porto'], ['Portsmouth', -1.09, 50.8, 'porto'], ['Manchester', -2.24, 53.48], ['Glasgow', -4.25, 55.86], ['Dublino', -6.26, 53.35],
          ['Scapa Flow', -3.1, 58.9, 'porto'], ['Gibilterra', -5.35, 36.14, 'porto'], ['Malta', 14.45, 35.9, 'porto'], ['Alessandria', 29.92, 31.2, 'porto'], ['Il Cairo', 31.23, 30.2], ['Cipro', 33.36, 35.17], ['Galles', -3.4, 51.75, 'min:carbone']],
        units: [['S', 6, .3, 51.2], ['N', 8, -2.6, 59.4], ['N', 4, 1.6, 50.7], ['N', 3, 15.2, 35.5], ['S', 4, 31.4, 30.9]]
      },
      {
        name: 'Impero russo', col: '#d98c1f', money: 400000, mat: { ferro: 5000, carbone: 40, rame: 30, piombo: 30, petrolio: 3000 }, res: { S: 20, N: 1 },
        desc: 'Lo chiamano il “rullo compressore”: lento a muoversi ma con più soldati di tutti. Attacca la Prussia Orientale e la Galizia.',
        cities: [['San Pietroburgo', 30.3, 59.94, 'cap'], ['Mosca', 37.62, 55.75], ['Varsavia', 21, 52.23], ['Brest-Litovsk', 23.69, 52.1], ['Vilna', 25.28, 54.69], ['Riga', 24.1, 56.95], ['Helsinki', 24.94, 60.17, 'porto'],
          ['Kiev', 30.52, 50.45], ['Odessa', 30.73, 46.48], ['Sebastopoli', 33.52, 44.6, 'porto'], ['Tiflis', 44.79, 41.72], ['Baku', 49.87, 40.4, 'min:petrolio'], ['Donbass', 38, 48, 'min:carbone'], ['Krivoj Rog', 33.4, 47.9, 'min:ferro']],
        units: [['S', 10, 23.6, 54.6], ['S', 8, 21.2, 52.9], ['S', 10, 25.0, 50.7], ['S', 8, 27.0, 49.2], ['S', 6, 43.4, 40.9], ['N', 4, 24, 59.6], ['N', 3, 33.3, 44]]
      },
      {
        name: 'Serbia', col: '#9b2d5c', money: 100000, mat: { ferro: 1000, rame: 20, piombo: 10 }, res: { S: 5 },
        desc: 'Piccola ma con soldati esperti, appena tornati dalle guerre balcaniche. L’Austria-Ungheria la attacca per prima. Con lei c’è il Montenegro.',
        cities: [['Belgrado', 20.46, 44.8, 'cap'], ['Niš', 21.9, 43.32], ['Kragujevac', 20.91, 44.01], ['Skopje', 21.43, 42.0], ['Cettigne', 18.92, 42.39], ['Bor', 22.1, 44.07, 'min:rame']],
        units: [['S', 8, 20.6, 44.4], ['S', 4, 19.6, 43.6], ['S', 3, 19.2, 42.6]]
      },
      {
        name: 'Italia', col: '#2fa84f', money: 250000, mat: { ferro: 2000, carbone: 20, rame: 20, piombo: 20, petrolio: 300 }, res: { S: 8, N: 2 },
        desc: 'Era alleata di Germania e Austria, ma resta neutrale: aspetta di vedere chi vince. Vorrebbe Trento e Trieste. Chi la attacca se la trova contro.',
        cities: [['Roma', 12.5, 41.9, 'cap'], ['Milano', 9.19, 45.46], ['Torino', 7.69, 45.07], ['Venezia', 12.33, 45.44, 'porto'], ['Napoli', 14.27, 40.85, 'porto'], ['Taranto', 17.24, 40.47, 'porto'], ['Palermo', 13.36, 38.12], ['Tripoli', 13.19, 32.89, 'porto']],
        units: [['S', 6, 12.6, 45.9], ['S', 4, 13.3, 32.6], ['N', 4, 17.5, 39.9]]
      }
    ]
  };
  // 24 giugno 1812: la Grande Armata di Napoleone attraversa il fiume Niemen ed entra in Russia. In Spagna Inglesi,
  // Spagnoli e Portoghesi combattono contro i Francesi. L'Impero ottomano e i Balcani sono terre di nessuno.
  // Solo fanteria e navi all'inizio (niente carri armati, elicotteri o sottomarini). Tocca prima alla Francia.
  const EUROPA_1812 = {
    id: 'europa1812', name: 'Europa, 24 giugno 1812', short: 'Europa 1812', emoji: '🦅', seed: 1812,
    era: 'polvere',   // Moschettieri, Ussari, Cannoni, Fregate e Vascelli (le regole della Polvere da sparo)
    intro: 'All’alba del 24 giugno 1812 la Grande Armata di Napoleone, più di mezzo milione di soldati da tutta Europa, attraversa il fiume Niemen ed entra in Russia. Lo Zar ritira i suoi eserciti verso Mosca. Intanto in Spagna gli Inglesi di Wellington avanzano dal Portogallo.',
    fact: 'Napoleone arrivò a Mosca a settembre, ma la trovò vuota e in fiamme. Durante la ritirata, nel freddo dell’inverno russo, la Grande Armata perse quasi tutti i suoi soldati.',
    teams: [1, 1, 1, 1, 2, 2, 2, 2],
    goals: [
      [{ c: ['Mosca'] }, { c: ['San Pietroburgo'] }, { c: ['Lisbona', 'Cadice'] }, { c: ['Londra'] }, { kill: 100 }, { elim: 6 }],
      [{ c: ['Vilna', 'Minsk'] }, { c: ['Kiev'] }, { hold: 12 }, { kill: 30 }],
      [{ c: ['Kiev'] }, { c: ['Odessa'] }, { hold: 20 }, { kill: 30 }],
      [{ c: ['Riga'] }, { c: ['Vilna'] }, { hold: 12 }, { kill: 25 }],
      [{ c: ['Varsavia'] }, { c: ['Parigi'] }, { c: ['Berlino', 'Königsberg'] }, { c: ['Vienna'] }, { kill: 100 }, { elim: 1 }],
      [{ c: ['Madrid'] }, { c: ['Parigi'] }, { c: ['Anversa', 'Amsterdam'] }, { c: ['Napoli'] }, { kill: 50 }],
      [{ c: ['Madrid'] }, { c: ['Barcellona', 'Valencia'] }, { c: ['Siviglia'] }, { hold: 15 }, { kill: 30 }],
      [{ c: ['Amburgo', 'Lubecca'] }, { c: ['Danzica'] }, { hold: 12 }, { kill: 25 }]
    ],
    sides: [
      {
        name: 'Impero francese', col: '#3a6fd8', money: 500000, mat: { ferro: 5000, carbone: 30, rame: 30, piombo: 30 }, res: { S: 20, N: 2 },
        era: { mat: { legno: 20000, pietra: 60, carbone: 30 }, res: { P: 1, K: 2 }, units: [['P', 3, 22.5, 54.3], ['K', 6, 22.5, 54.3], ['R', 4, 22.4, 53.2], ['K', 2, -3.7, 40.6], ['P', 1, -3.7, 40.6]] },   // Polvere da sparo
        desc: 'Napoleone comanda mezza Europa, dall’Olanda a Roma e Napoli. Ha appena passato il Niemen con la Grande Armata: vuole Mosca. Ma in Spagna la guerra non finisce mai.',
        cities: [['Parigi', 2.35, 48.86, 'cap'], ['Lione', 4.84, 45.76], ['Marsiglia', 5.37, 43.3], ['Bordeaux', -.58, 44.84], ['Brest', -4.49, 48.39, 'porto'], ['Tolone', 5.93, 43.12, 'porto'],
          ['Anversa', 4.4, 51.22, 'porto'], ['Amsterdam', 4.9, 52.37], ['Amburgo', 10, 53.55], ['Lubecca', 10.69, 53.87], ['Colonia', 6.96, 50.94], ['Dresda', 13.74, 51.05], ['Monaco di Baviera', 11.58, 48.14],
          ['Milano', 9.19, 45.46], ['Venezia', 12.33, 45.44, 'porto'], ['Roma', 12.5, 41.9], ['Napoli', 14.27, 40.85, 'porto'], ['Lubiana', 14.5, 46.05],
          ['Madrid', -3.7, 40.42], ['Barcellona', 2.17, 41.39], ['Valencia', -.38, 39.47], ['Siviglia', -5.98, 37.39], ['Lorena', 6.1, 49.2, 'min:ferro']],
        units: [['S', 20, 22.5, 54.3], ['S', 10, 22.4, 53.2], ['S', 10, -3.7, 40.6], ['S', 6, -5.6, 40.9], ['S', 4, 2.2, 41.6], ['N', 4, 6.0, 42.8], ['N', 3, -5.2, 48.2]]
      },
      {
        name: 'Ducato di Varsavia', col: '#c0457a', money: 120000, mat: { ferro: 1000, rame: 10, piombo: 10 }, res: { S: 6 },
        era: { mat: { legno: 3000, pietra: 10 }, units: [['K', 4, 22.5, 52.3]] },   // Polvere da sparo
        desc: 'La Polonia rinata grazie a Napoleone. I suoi soldati marciano con la Grande Armata, sperando di riprendersi le terre polacche dalla Russia.',
        cities: [['Varsavia', 21, 52.23, 'cap'], ['Posen', 16.93, 52.41], ['Cracovia', 19.94, 50.06], ['Lublino', 22.57, 51.25], ['Thorn', 18.6, 53.01]],
        units: [['S', 8, 22.5, 52.3], ['S', 3, 20.8, 52.4]]
      },
      {
        name: 'Austria', col: '#e0b030', money: 250000, mat: { ferro: 2500, carbone: 20, rame: 20, piombo: 20 }, res: { S: 8 },
        era: { mat: { legno: 8000, pietra: 30 }, units: [['K', 2, 23.8, 50.2], ['P', 1, 16.6, 48.0]] },   // Polvere da sparo
        desc: 'Sconfitta tre volte da Napoleone, ora è sua alleata per forza: l’imperatore d’Austria è il suocero di Napoleone. Manda un esercito in Galizia, ma senza troppa voglia.',
        cities: [['Vienna', 16.37, 48.21, 'cap'], ['Praga', 14.42, 50.08], ['Budapest', 19.04, 47.5], ['Leopoli', 24.03, 49.84], ['Zagabria', 15.98, 45.81], ['Cluj', 23.6, 46.77], ['Brno', 16.61, 49.2]],
        units: [['S', 6, 23.8, 50.2], ['S', 6, 16.6, 48.0]]
      },
      {
        name: 'Prussia', col: '#4a4f5c', money: 150000, mat: { ferro: 1500, carbone: 10, rame: 10, piombo: 10 }, res: { S: 6 },
        era: { mat: { legno: 5000, pietra: 20 }, units: [['K', 2, 21.6, 54.9], ['P', 1, 21.6, 54.9]] },   // Polvere da sparo
        desc: 'Ha perso metà delle sue terre contro Napoleone e deve dargli soldati. Il suo esercito marcia verso Riga, ma in segreto spera nella rivincita.',
        cities: [['Berlino', 13.4, 52.5, 'cap'], ['Königsberg', 20.5, 54.7], ['Danzica', 18.65, 54.35, 'porto'], ['Stettino', 14.55, 53.43, 'porto'], ['Breslavia', 17.04, 51.11], ['Memel', 21.13, 55.7]],
        units: [['S', 8, 21.6, 54.9], ['S', 3, 13.6, 52.4], ['N', 2, 19.2, 55.0]]
      },
      {
        name: 'Impero russo', col: '#d98c1f', money: 400000, mat: { ferro: 5000, carbone: 30, rame: 30, piombo: 30 }, res: { S: 20, N: 1 },
        era: { mat: { legno: 20000, pietra: 40, carbone: 20 }, res: { K: 4 }, units: [['K', 8, 25.3, 54.8], ['P', 2, 25.3, 54.8], ['K', 4, 36.5, 55.6], ['P', 2, 36.5, 55.6]] },   // Polvere da sparo
        desc: 'Lo Zar Alessandro ha tre eserciti sul confine, più piccoli della Grande Armata. Il suo piano: ritirarsi, bruciare tutto e aspettare l’inverno.',
        cities: [['San Pietroburgo', 30.3, 59.94, 'cap'], ['Mosca', 37.62, 55.75], ['Vilna', 25.28, 54.69], ['Minsk', 27.56, 53.9], ['Smolensk', 32.05, 54.78], ['Riga', 24.1, 56.95], ['Helsinki', 24.94, 60.17, 'porto'],
          ['Kiev', 30.52, 50.45], ['Odessa', 30.73, 46.48], ['Sebastopoli', 33.52, 44.6, 'porto'], ['Borodino', 35.82, 55.52], ['Tula', 37.62, 54.2, 'min:ferro']],
        units: [['S', 14, 25.3, 54.8], ['S', 8, 25.8, 53.2], ['S', 6, 24.8, 51.3], ['S', 8, 36.5, 55.6], ['N', 3, 28.5, 59.9], ['N', 3, 33.3, 44]]
      },
      {
        name: 'Regno Unito', col: '#c0392b', money: 450000, mat: { ferro: 4000, carbone: 50, rame: 30, piombo: 30 }, res: { S: 6, N: 4 },
        era: { mat: { legno: 30000, pietra: 30, carbone: 30, bomba: 1 }, res: { V: 1 }, units: [['V', 2, -3.2, 49.8], ['R', 3, -6.9, 40.7], ['K', 2, -6.9, 40.7]] },   // Polvere da sparo
        desc: 'Padrona dei mari dopo Trafalgar. Il suo esercito, guidato da Wellington, combatte in Spagna insieme a Spagnoli e Portoghesi.',
        cities: [['Londra', -.13, 51.5, 'cap'], ['Portsmouth', -1.09, 50.8, 'porto'], ['Plymouth', -4.14, 50.37, 'porto'], ['Manchester', -2.24, 53.48], ['Glasgow', -4.25, 55.86], ['Dublino', -6.26, 53.35],
          ['Gibilterra', -5.35, 36.14, 'porto'], ['Malta', 14.45, 35.9, 'porto'], ['Palermo', 13.36, 38.12], ['Galles', -3.4, 51.75, 'min:carbone']],
        units: [['S', 10, -6.9, 40.7], ['N', 6, -3.2, 49.8], ['N', 4, 4.5, 41.0], ['N', 3, 11.6, 57.0], ['S', 4, 14.0, 37.5]]
      },
      {
        name: 'Spagna e Portogallo', col: '#d4b106', money: 120000, mat: { ferro: 1000, rame: 20, piombo: 10 }, res: { S: 6 },
        era: { mat: { legno: 4000, pietra: 10 }, units: [['K', 2, -8.0, 42.6]] },   // Polvere da sparo
        desc: 'Mezza Spagna è occupata dai Francesi, ma il governo resiste a Cadice e i guerriglieri non danno tregua. Il Portogallo è libero, con gli Inglesi.',
        cities: [['Cadice', -6.29, 36.53, 'cap'], ['Lisbona', -9.14, 38.72, 'porto'], ['Oporto', -8.61, 41.15], ['La Coruña', -8.41, 43.36, 'porto'], ['Ciudad Rodrigo', -6.53, 40.6], ['Badajoz', -6.97, 38.88], ['Palma', 2.65, 39.57]],
        units: [['S', 6, -8.0, 42.6], ['S', 4, -6.0, 36.7], ['S', 4, -8.4, 40.2]]
      },
      {
        name: 'Svezia', col: '#16a2b8', money: 120000, mat: { ferro: 2000, rame: 20, piombo: 10 }, res: { S: 5, N: 1 },
        era: { mat: { legno: 8000, pietra: 20 }, units: [['P', 1, 13.6, 56.0]] },   // Polvere da sparo
        desc: 'Il suo nuovo principe è un ex generale di Napoleone, ma ha scelto lo Zar: aiuterà la Russia in cambio della Norvegia.',
        cities: [['Stoccolma', 18.07, 59.33, 'cap'], ['Göteborg', 11.97, 57.71, 'porto'], ['Malmö', 13.0, 55.6], ['Uppsala', 17.64, 59.86], ['Luleå', 22.15, 65.58], ['Falun', 15.63, 60.6, 'min:rame']],
        units: [['S', 6, 13.6, 56.0], ['S', 4, 17.6, 59.5], ['N', 3, 19.6, 58.6]]
      }
    ]
  };
  // 11 maggio 1860: i Mille di Garibaldi sbarcano a Marsala per liberare la Sicilia dai Borbone. Il Regno di Sardegna si è
  // appena preso Lombardia, Emilia, Romagna e Toscana. L'Austria (in Veneto) e la Francia (a Nizza, in Savoia e con i soldati
  // a Roma a difesa del Papa) sono neutrali: chi le attacca se le trova contro. Sulla terra della mappa segreta dell'Italia.
  const ITALIA_1860 = {
    id: 'italia1860', name: 'Italia, 11 maggio 1860', short: 'Italia 1860', emoji: '🇮🇹', seed: 1860,
    era: 'polvere',   // Moschettieri, Ussari, Cannoni, Fregate e Vascelli (le regole della Polvere da sparo)
    intro: 'L’11 maggio 1860 due vecchi piroscafi, il Piemonte e il Lombardo, arrivano a Marsala: a bordo ci sono Giuseppe Garibaldi e mille volontari con la camicia rossa. Vogliono liberare la Sicilia e il Sud dai Borbone e fare l’Italia unita.',
    fact: 'I Mille erano in realtà 1.089 (più una donna, Rosalie Montmasson). Partirono da Quarto, vicino a Genova, e in pochi mesi conquistarono tutto il Regno delle Due Sicilie.',
    teams: [1, 1, 2, 2, 0, 0],
    neutral: [4, 5],
    goals: [
      [{ c: ['Palermo', 'Messina'] }, { c: ['Napoli'] }, { c: ['Roma'] }, { kill: 40 }, { elim: 2 }],
      [{ c: ['Ancona', 'Perugia'] }, { c: ['Napoli'] }, { c: ['Roma'] }, { c: ['Venezia'] }, { hold: 20 }, { kill: 40 }],
      [{ c: ['Firenze'] }, { c: ['Cagliari'] }, { c: ['Rimini', 'Bologna'] }, { hold: 20 }, { kill: 40 }],
      [{ c: ['Bologna'] }, { c: ['Firenze'] }, { hold: 8 }, { kill: 20 }],
      [{ c: ['Milano'] }, { c: ['Bologna'] }, { hold: 14 }, { kill: 30 }],
      [{ c: ['Torino', 'Genova'] }, { c: ['Cagliari'] }, { hold: 10 }, { kill: 30 }]
    ],
    sides: [
      {
        name: 'Garibaldini', col: '#d63a2f', money: 60000, mat: { ferro: 500, rame: 5, piombo: 10 }, res: { S: 4 },
        era: { mat: { legno: 1000 } },   // Polvere da sparo
        desc: 'Mille volontari con la camicia rossa e due navi. Sono pochi, ma Garibaldi è il generale più amato d’Europa: devono prendersi la Sicilia città per città.',
        cities: [['Marsala', 12.44, 37.8, 'cap'], ['Porto di Marsala', 12.42, 37.78, 'porto']],
        units: [['S', 10, 12.55, 37.85], ['N', 2, 12.25, 37.85]]
      },
      {
        name: 'Regno di Sardegna', col: '#2f6fc4', money: 300000, mat: { ferro: 3000, carbone: 20, rame: 20, piombo: 20 }, res: { S: 10, N: 2 },
        era: { mat: { legno: 12000, pietra: 30, carbone: 10 }, res: { P: 1 }, units: [['K', 3, 12.3, 43.95], ['P', 2, 12.3, 43.95], ['R', 2, 7.9, 45.0]] },   // Polvere da sparo
        desc: 'Il re Vittorio Emanuele II e il conte di Cavour si sono appena presi la Lombardia, l’Emilia, la Romagna e la Toscana. È il più forte, ma deve stare attento all’Austria.',
        cities: [['Torino', 7.69, 45.07, 'cap'], ['Genova', 8.93, 44.41, 'porto'], ['Milano', 9.19, 45.46], ['Brescia', 10.22, 45.54], ['Parma', 10.33, 44.8], ['Modena', 10.93, 44.65],
          ['Bologna', 11.34, 44.49], ['Ferrara', 11.62, 44.84], ['Rimini', 12.57, 44.06], ['Firenze', 11.25, 43.77], ['Livorno', 10.31, 43.55, 'porto'], ['Siena', 11.33, 43.32],
          ['Cagliari', 9.11, 39.22, 'porto'], ['Sassari', 8.56, 40.73], ['Iglesias', 8.54, 39.31, 'min:piombo'], ['Isola d’Elba', 10.3, 42.78, 'min:ferro']],
        units: [['S', 8, 12.3, 43.95], ['S', 6, 7.9, 45.0], ['S', 4, 10.2, 45.3], ['S', 4, 11.6, 43.5], ['N', 4, 8.9, 44.15]]
      },
      {
        name: 'Regno delle Due Sicilie', col: '#b5651d', money: 280000, mat: { ferro: 2500, carbone: 10, rame: 20, piombo: 20 }, res: { S: 12, N: 2 },
        era: { mat: { legno: 12000, pietra: 30 }, units: [['K', 3, 14.4, 41.0], ['P', 2, 14.4, 41.0], ['P', 1, 13.3, 37.95]] },   // Polvere da sparo
        desc: 'Il regno più grande d’Italia, da Napoli alla Sicilia, con tanti soldati e una bella flotta. Ma il re Francesco II è giovane e i suoi generali sono lenti.',
        cities: [['Napoli', 14.27, 40.85, 'cap'], ['Palermo', 13.36, 38.12], ['Messina', 15.55, 38.19, 'porto'], ['Catania', 15.09, 37.5], ['Siracusa', 15.29, 37.07, 'porto'],
          ['Calatafimi', 12.86, 37.92], ['Reggio Calabria', 15.65, 38.11], ['Salerno', 14.77, 40.68], ['Gaeta', 13.57, 41.21, 'porto'], ['Bari', 16.87, 41.12], ['Taranto', 17.24, 40.47, 'porto'],
          ['Foggia', 15.55, 41.46], ['L’Aquila', 13.4, 42.35], ['Pescara', 14.21, 42.46], ['Cosenza', 16.25, 39.3], ['Mongiana', 16.33, 38.52, 'min:ferro']],
        units: [['S', 10, 13.3, 37.95], ['S', 6, 15.45, 38.1], ['S', 10, 14.4, 41.0], ['S', 6, 13.8, 41.5], ['S', 4, 16.2, 39.0], ['N', 5, 13.2, 38.4], ['N', 3, 14.1, 40.6]]
      },
      {
        name: 'Stato Pontificio', col: '#e9c440', money: 120000, mat: { ferro: 1000, rame: 10, piombo: 10 }, res: { S: 5 },
        era: { mat: { legno: 2000, pietra: 20 }, units: [['P', 1, 12.6, 41.95]] },   // Polvere da sparo
        desc: 'Il Papa Pio IX regna ancora su Lazio, Umbria e Marche. È piccolo e stretto tra tutti, ma a Roma lo proteggono i soldati francesi.',
        cities: [['Roma', 12.5, 41.9, 'cap'], ['Civitavecchia', 11.8, 42.09, 'porto'], ['Ancona', 13.52, 43.62, 'porto'], ['Perugia', 12.39, 43.11], ['Viterbo', 12.1, 42.42], ['Spoleto', 12.74, 42.73], ['Macerata', 13.45, 43.3]],
        units: [['S', 6, 12.6, 41.95], ['S', 4, 13.35, 43.5], ['S', 3, 12.45, 43.05]]
      },
      {
        name: 'Impero d’Austria', col: '#5b6170', money: 300000, mat: { ferro: 3000, carbone: 30, rame: 20, piombo: 20 }, res: { S: 10, N: 2 },
        era: { mat: { legno: 12000, pietra: 40 }, units: [['K', 3, 11.1, 45.35], ['P', 2, 11.1, 45.35]] },   // Polvere da sparo
        desc: 'Ha perso la Lombardia l’anno scorso, ma tiene il Veneto con le fortezze del Quadrilatero. Per ora non si muove: chi la attacca se la trova contro.',
        cities: [['Venezia', 12.33, 45.44, 'cap'], ['Verona', 10.99, 45.44], ['Mantova', 10.79, 45.16], ['Padova', 11.88, 45.41], ['Vicenza', 11.55, 45.55], ['Treviso', 12.24, 45.67], ['Udine', 13.23, 46.06], ['Trento', 11.12, 46.07],
          ['Trieste', 13.77, 45.65, 'porto'], ['Pola', 13.85, 44.87, 'porto'], ['Lubiana', 14.5, 46.05], ['Zagabria', 15.98, 45.81], ['Graz', 15.44, 47.07], ['Spalato', 16.44, 43.51, 'porto'], ['Stiria', 15.1, 47.2, 'min:carbone']],
        units: [['S', 10, 11.1, 45.35], ['S', 6, 10.9, 45.1], ['S', 4, 12.2, 45.5], ['N', 4, 13.0, 44.9]]
      },
      {
        name: 'Francia', col: '#7a5cc4', money: 300000, mat: { ferro: 3000, carbone: 20, rame: 20, piombo: 20 }, res: { S: 8, N: 2 },
        era: { mat: { legno: 12000, pietra: 30 }, units: [['K', 2, 7.0, 43.9], ['P', 1, 7.0, 43.9]] },   // Polvere da sparo
        desc: 'L’imperatore Napoleone III ha appena avuto Nizza e la Savoia per aver aiutato il Piemonte, e i suoi soldati stanno a Roma a difesa del Papa. È neutrale.',
        cities: [['Nizza', 7.27, 43.7, 'cap'], ['Chambéry', 5.92, 45.57], ['Marsiglia', 5.37, 43.3], ['Tolone', 5.93, 43.12, 'porto'], ['Lione', 4.84, 45.76], ['Grenoble', 5.72, 45.19], ['Ajaccio', 8.74, 41.92, 'porto'], ['Bastia', 9.45, 42.7], ['Algeri', 3.06, 36.75]],
        units: [['S', 6, 7.0, 43.9], ['S', 4, 12.4, 41.85], ['S', 4, 5.9, 45.4], ['N', 4, 6.1, 42.9]]
      }
    ]
  };
  // 7 dicembre 1941: la flotta giapponese attacca Pearl Harbor e nelle stesse ore sbarca in Malesia, Thailandia e nelle Filippine.
  // Una mappa nuova, dall'India alle Hawaii: le longitudini oltre 180° continuano (le Hawaii sono a 202°, cioè 158° Ovest).
  // Le isolette (Midway, Wake, Guam, Saipan, Truk…) sono un po' più grandi del vero, perché ci stiano una città e un porto.
  const PACIFICO_1941 = {
    id: 'pacifico1941', name: 'Pacifico, 7 dicembre 1941', short: 'Pacifico 1941', emoji: '🌊', seed: 1207,
    intro: 'All’alba del 7 dicembre 1941 gli aerei partiti dalle portaerei giapponesi attaccano la flotta americana a Pearl Harbor, nelle Hawaii. Nelle stesse ore il Giappone sbarca in Malesia e attacca le Filippine e Hong Kong: vuole il petrolio e la gomma del Sud-est asiatico.',
    fact: 'Le portaerei americane quel giorno non erano a Pearl Harbor ma in mare, e si salvarono. Sei mesi dopo, nella battaglia delle Midway, furono proprio loro ad affondare quattro portaerei giapponesi.',
    teams: [1, 1, 2, 2, 2, 2, 2, 0],
    neutral: [7],
    goals: [
      [{ c: ['Pearl Harbor'] }, { c: ['Singapore', 'Manila'] }, { c: ['Batavia', 'Palembang'] }, { c: ['Port Moresby', 'Darwin'] }, { c: ['Chongqing'] }, { kill: 100 }],
      [{ c: ['Rangoon'] }, { c: ['Kuala Lumpur', 'Penang'] }, { hold: 10 }, { kill: 20 }],
      [{ c: ['Tokyo'] }, { c: ['Saipan', 'Truk'] }, { c: ['Taipei'] }, { kill: 80 }, { elim: 1 }],
      [{ c: ['Bangkok'] }, { c: ['Saigon'] }, { c: ['Canton'] }, { hold: 20 }, { kill: 50 }],
      [{ c: ['Palau'] }, { c: ['Saigon'] }, { hold: 12 }, { kill: 30 }],
      [{ c: ['Shanghai', 'Nanchino'] }, { c: ['Wuhan'] }, { c: ['Pechino'] }, { c: ['Canton'] }, { kill: 80 }],
      [{ c: ['Truk'] }, { c: ['Palau'] }, { hold: 12 }, { kill: 30 }],
      [{ c: ['Harbin', 'Mukden'] }, { c: ['Seul'] }, { hold: 10 }, { kill: 40 }]
    ],
    sides: [
      {
        name: 'Giappone', col: '#d9443a', money: 450000, mat: { ferro: 4000, carbone: 40, rame: 20, piombo: 20, petrolio: 2000 }, res: { S: 12, T: 2, N: 3, E: 2 },
        desc: 'Ha la flotta di portaerei più forte del mondo e un grande impero, dalla Manciuria all’Indocina. Ma il petrolio le manca: deve prenderlo a sud, e in fretta.',
        cities: [['Tokyo', 139.69, 35.69, 'cap'], ['Osaka', 135.5, 34.69], ['Kure', 132.57, 34.25, 'porto'], ['Nagasaki', 129.87, 32.75], ['Sapporo', 141.35, 43.06], ['Seul', 126.98, 37.57],
          ['Mukden', 123.43, 41.8], ['Harbin', 126.63, 45.75], ['Pechino', 116.4, 39.9], ['Shanghai', 121.47, 31.23, 'porto'], ['Nanchino', 118.8, 32.06], ['Wuhan', 114.3, 30.58], ['Canton', 113.26, 23.13],
          ['Taipei', 121.56, 25.03], ['Hanoi', 105.85, 21.03], ['Saigon', 106.7, 10.78, 'porto'], ['Saipan', 145.75, 15.19, 'porto'], ['Truk', 151.85, 7.42, 'porto'], ['Palau', 134.55, 7.5], ['Kwajalein', 167.73, 9.19, 'porto'],
          ['Fushun', 123.9, 41.85, 'min:carbone']],
        units: [['N', 8, 201.3, 25.0], ['E', 3, 135.6, 34.8], ['S', 10, 104.5, 12.5], ['T', 3, 104.5, 12.5], ['S', 8, 121.0, 24.3], ['N', 4, 121.0, 21.2], ['S', 10, 114.6, 31.3],
          ['S', 8, 113.6, 23.6], ['S', 8, 116.5, 38.0], ['S', 10, 125.0, 44.0], ['T', 3, 125.0, 44.0], ['N', 3, 131.0, 33.0], ['U', 3, 198.5, 22.0]]
      },
      {
        name: 'Thailandia', col: '#8e44ad', money: 100000, mat: { ferro: 800, rame: 10, piombo: 20 }, res: { S: 4 },
        desc: 'L’unico paese del Sud-est asiatico ancora libero. Lascia passare i Giapponesi verso la Malesia e la Birmania, e diventa loro alleata.',
        cities: [['Bangkok', 100.5, 13.75, 'cap'], ['Chiang Mai', 98.99, 18.79], ['Korat', 102.1, 14.97], ['Songkhla', 100.6, 7.2, 'porto']],
        units: [['S', 5, 100.6, 14.2], ['S', 3, 99.8, 8.5]]
      },
      {
        name: 'Stati Uniti', col: '#24447f', money: 600000, mat: { ferro: 6000, carbone: 40, rame: 40, piombo: 40, petrolio: 6000 }, res: { S: 10, T: 2, N: 3, E: 2 },
        desc: 'La loro flotta del Pacifico è all’ancora a Pearl Harbor, e nelle Filippine c’è il generale MacArthur. Sono i più ricchi di tutti, ma sono lontani.',
        cities: [['Pearl Harbor', 202.03, 21.42, 'cap'], ['Honolulu', 202.14, 21.25, 'porto'], ['Midway', 182.63, 28.21, 'porto'], ['Wake', 166.62, 19.29, 'porto'], ['Guam', 144.79, 13.44, 'porto'],
          ['Manila', 120.98, 14.6, 'porto'], ['Clark', 120.55, 15.4], ['Cebu', 123.9, 10.3], ['Davao', 125.6, 7.07]],
        units: [['N', 8, 202.0, 20.2], ['S', 4, 202.0, 21.5], ['S', 10, 121.0, 15.6], ['T', 1, 121.0, 15.6], ['E', 2, 120.6, 15.3], ['S', 4, 125.0, 7.6], ['N', 3, 120.4, 13.4], ['S', 1, 182.63, 28.21], ['S', 1, 166.62, 19.29], ['S', 1, 144.79, 13.44]]
      },
      {
        name: 'Regno Unito', col: '#7a2340', money: 350000, mat: { ferro: 3000, carbone: 30, rame: 20, piombo: 30, petrolio: 1500 }, res: { S: 8, N: 2 },
        desc: 'Singapore è la sua grande fortezza, con i cannoni rivolti verso il mare. Ha anche la Malesia, la Birmania, Hong Kong e il Borneo del nord.',
        cities: [['Singapore', 103.82, 1.35, 'cap'], ['Kuala Lumpur', 101.69, 3.14], ['Penang', 100.33, 5.41, 'porto'], ['Kota Bharu', 102.25, 6.13], ['Rangoon', 96.16, 16.84, 'porto'], ['Mandalay', 96.08, 21.97],
          ['Imphal', 93.94, 24.8], ['Hong Kong', 114.17, 22.3, 'porto'], ['Kuching', 110.35, 1.55], ['Suva', 178.44, -18.14, 'porto'], ['Tarawa', 172.98, 1.42],
          ['Yenangyaung', 94.87, 20.46, 'min:petrolio'], ['Miri', 113.99, 4.4, 'min:petrolio']],
        units: [['S', 8, 102.0, 5.6], ['S', 6, 103.6, 1.6], ['N', 3, 104.6, 2.2], ['S', 4, 96.5, 18.0], ['S', 3, 114.15, 22.42], ['S', 6, 94.1, 24.5]]
      },
      {
        name: 'Paesi Bassi', col: '#f08c1a', money: 200000, mat: { ferro: 1500, rame: 20, piombo: 30, petrolio: 6000 }, res: { S: 5, N: 1, U: 1 },
        desc: 'Le Indie orientali olandesi: Giava, Sumatra, il Borneo e le isole delle spezie, piene di petrolio. L’Olanda è occupata dai Tedeschi: qui si combatte da soli.',
        cities: [['Batavia', 106.85, -6.2, 'cap'], ['Bandung', 107.6, -6.9], ['Surabaya', 112.75, -7.25, 'porto'], ['Palembang', 104.75, -2.98], ['Medan', 98.67, 3.6], ['Makassar', 119.42, -5.14, 'porto'],
          ['Ambon', 128.18, -3.7, 'porto'], ['Hollandia', 140.7, -2.53], ['Kupang', 123.6, -10.17], ['Balikpapan', 116.83, -1.27, 'min:petrolio'], ['Tarakan', 117.6, 3.3, 'min:petrolio'], ['Sumatra', 103.8, -2.3, 'min:petrolio']],
        units: [['S', 5, 107.5, -7.0], ['S', 3, 116.4, -1.0], ['S', 2, 101.0, 0.2], ['N', 3, 110.0, -5.5], ['U', 2, 108.0, -2.5]]
      },
      {
        name: 'Cina', col: '#3a9d5d', money: 200000, mat: { ferro: 2000, carbone: 20, rame: 10, piombo: 20 }, res: { S: 20 },
        desc: 'Combatte contro il Giappone da quattro anni e ha perso le coste e le città più grandi. Il governo si è ritirato a Chongqing, tra le montagne: tanti soldati, pochi soldi.',
        cities: [['Chongqing', 106.55, 29.56, 'cap'], ['Chengdu', 104.07, 30.67], ['Kunming', 102.83, 24.88], ['Xi’an', 108.94, 34.34], ['Changsha', 112.94, 28.23], ['Guilin', 110.29, 25.27], ['Yan’an', 109.49, 36.6], ['Gejiu', 103.15, 23.36, 'min:piombo']],
        units: [['S', 12, 110.6, 30.6], ['S', 10, 112.6, 27.6], ['S', 8, 108.6, 34.2], ['S', 6, 110.2, 25.1], ['S', 4, 102.6, 25.2]]
      },
      {
        name: 'Australia', col: '#d4b106', money: 180000, mat: { ferro: 3000, carbone: 20, rame: 30, piombo: 30 }, res: { S: 5, N: 1 },
        desc: 'I suoi soldati migliori combattono in Africa, lontanissimo. Deve difendere Darwin, la Nuova Guinea e Rabaul con quello che le resta.',
        cities: [['Darwin', 130.84, -12.46, 'cap'], ['Port Moresby', 147.18, -9.44, 'porto'], ['Rabaul', 152.18, -4.2, 'porto'], ['Lae', 147.0, -6.73], ['Cairns', 145.77, -16.92, 'porto'], ['Townsville', 146.8, -19.26],
          ['Broome', 122.24, -17.96], ['Alice Springs', 133.88, -23.7], ['Mount Isa', 139.49, -20.73, 'min:rame'], ['Pilbara', 118.6, -21.3, 'min:ferro']],
        units: [['S', 4, 131.0, -12.9], ['S', 3, 147.3, -9.2], ['S', 2, 152.0, -4.4], ['N', 2, 133.5, -10.3]]
      },
      {
        name: 'Unione Sovietica', col: '#7a4b2a', money: 250000, mat: { ferro: 3000, carbone: 30, rame: 20, piombo: 20, petrolio: 1000 }, res: { S: 10, T: 2 },
        desc: 'Ha firmato un patto di neutralità con il Giappone: i suoi soldati servono a ovest, contro la Germania. Chi la attacca se la trova contro.',
        cities: [['Vladivostok', 131.89, 43.12, 'cap'], ['Chabarovsk', 135.07, 48.48], ['Komsomol’sk', 137.0, 50.55], ['Blagoveščensk', 127.53, 50.27], ['Ulan Bator', 106.9, 47.9], ['Ulan-Ude', 107.58, 51.83]],
        units: [['S', 10, 131.2, 44.5], ['S', 8, 114.0, 47.5], ['T', 3, 114.0, 47.5]]
      }
    ]
  };
  // Corea, 25 giugno 1950: la penisola, la Manciuria del sud e il Giappone occupato dagli Americani (mappa propria, 1 cm ≈ 40 km)
  const COREA_1950 = {
    id: 'corea1950', name: 'Corea, 25 giugno 1950', short: 'Corea 1950', emoji: '⛰️', seed: 625,
    intro: 'All’alba del 25 giugno 1950 i carri armati della Corea del Nord passano il 38° parallelo, il confine che divide la Corea in due dal 1945. In tre giorni prendono Seul: l’esercito del Sud non ha carri armati e si ritira verso Pusan. Dal Giappone arrivano gli Americani e gli altri paesi dell’ONU.',
    fact: 'A settembre gli Americani sbarcarono di sorpresa a Inchon, alle spalle dei Nordcoreani, e arrivarono fino al fiume Yalu. Allora entrò in guerra la Cina. Nel 1953 la guerra si fermò con un armistizio quasi sullo stesso confine di partenza: la pace non è mai stata firmata, e le due Coree sono ancora divise.',
    teams: [1, 1, 2, 2, 2, 0],
    neutral: [5],
    goals: [
      [{ c: ['Pusan'] }, { c: ['Taegu', 'Daejon'] }, { c: ['Seul', 'Inchon'] }, { c: ['Gwangju', 'Mokpo'] }, { elim: 2 }, { kill: 40 }],
      [{ c: ['Seul'] }, { c: ['Inchon', 'Kaesong'] }, { c: ['Chuncheon', 'Gangneung'] }, { c: ['Daejon'] }, { hold: 15 }, { kill: 50 }],
      [{ c: ['Pyongyang'] }, { c: ['Sinuiju'] }, { c: ['Wonsan', 'Hungnam'] }, { c: ['Chongjin'] }, { kill: 40 }],
      [{ c: ['Pyongyang'] }, { c: ['Wonsan'] }, { c: ['Chosin', 'Kanggye'] }, { c: ['Dalian'] }, { elim: 0 }, { kill: 60 }],
      [{ c: ['Haeju'] }, { c: ['Sinuiju'] }, { c: ['Hungnam'] }, { hold: 12 }, { kill: 30 }],
      [{ c: ['Chongjin'] }, { c: ['Changchun'] }, { hold: 10 }, { kill: 30 }]
    ],
    sides: [
      {
        name: 'Corea del Nord', col: '#c0392b', money: 220000, mat: { ferro: 2500, carbone: 30, rame: 10, piombo: 20, petrolio: 800 }, res: { S: 12, T: 4, E: 1 },
        desc: 'Kim Il-sung vuole unire la Corea con la forza. Ha i carri armati T-34 avuti dai Sovietici ed è schierata sul 38° parallelo, pronta a partire. Deve vincere in fretta, prima che arrivino gli Americani.',
        cities: [['Pyongyang', 125.75, 39.03, 'cap'], ['Wonsan', 127.45, 39.15, 'porto'], ['Hungnam', 127.62, 39.83, 'porto'], ['Sinuiju', 124.5, 40.03], ['Chongjin', 129.78, 41.8, 'porto'],
          ['Haeju', 125.72, 38.04, 'porto'], ['Kanggye', 126.6, 40.97], ['Chosin', 127.25, 40.45], ['Nampo', 125.4, 38.74, 'porto'], ['Musan', 129.2, 42.23, 'min:ferro']],
        units: [['S', 10, 126.7, 38.25], ['T', 4, 126.7, 38.25], ['S', 7, 127.6, 38.3], ['T', 2, 127.6, 38.3], ['S', 4, 128.4, 38.4], ['S', 3, 125.75, 39.2], ['E', 1, 125.6, 39.0], ['N', 2, 128.4, 38.95]]
      },
      {
        name: 'Cina', col: '#3a9d5d', money: 150000, mat: { ferro: 2000, carbone: 30, rame: 10, piombo: 20 }, res: { S: 25 },
        desc: 'Mao ha appena vinto la guerra civile. Ha tantissimi soldati, pochi soldi e quasi niente navi. Le sue truppe aspettano dietro il fiume Yalu.',
        cities: [['Shenyang', 123.43, 41.8, 'cap'], ['Dalian', 121.6, 38.91, 'porto'], ['Changchun', 125.32, 43.88], ['Jilin', 126.55, 43.84], ['Tonghua', 125.94, 41.73], ['Yantai', 121.45, 37.46, 'porto'],
          ['Qingdao', 120.38, 36.07, 'porto'], ['Yanji', 129.5, 42.9], ['Anshan', 122.99, 41.11, 'min:ferro']],
        units: [['S', 12, 124.6, 40.7], ['S', 10, 126.1, 41.4], ['S', 6, 123.6, 41.6], ['S', 3, 121.6, 39.1]]
      },
      {
        name: 'Corea del Sud', col: '#3b8fd9', money: 120000, mat: { ferro: 1200, carbone: 20, rame: 10, piombo: 20 }, res: { S: 10 },
        desc: 'Il presidente Syngman Rhee governa da Seul, a soli 50 km dal confine. Ha tanti soldati, ma niente carri armati e pochi cannoni: deve resistere finché arrivano gli aiuti.',
        cities: [['Seul', 126.98, 37.57, 'cap'], ['Inchon', 126.63, 37.46, 'porto'], ['Kaesong', 126.55, 37.97], ['Chuncheon', 127.73, 37.88], ['Gangneung', 128.9, 37.75, 'porto'], ['Daejon', 127.38, 36.35],
          ['Taegu', 128.6, 35.87], ['Pusan', 129.08, 35.18, 'porto'], ['Gwangju', 126.85, 35.16], ['Mokpo', 126.39, 34.81, 'porto'], ['Pohang', 129.37, 36.02, 'porto'], ['Jeju', 126.53, 33.5, 'porto'],
          ['Yeongwol', 128.46, 37.18, 'min:carbone']],
        units: [['S', 6, 127.45, 37.15], ['S', 5, 127.95, 37.3], ['S', 3, 129.0, 37.35], ['S', 3, 128.35, 35.35], ['S', 2, 127.1, 35.4], ['N', 1, 129.45, 34.75]]
      },
      {
        name: 'Stati Uniti', col: '#24447f', money: 550000, mat: { ferro: 6000, carbone: 40, rame: 40, piombo: 40, petrolio: 6000 }, res: { S: 8, T: 2, N: 3, E: 2 },
        desc: 'Il generale MacArthur comanda da Tokyo il Giappone occupato. Gli Americani sono i più ricchi e hanno flotta ed elicotteri, ma i loro soldati in Giappone sono pochi e poco allenati.',
        cities: [['Tokyo', 139.69, 35.69, 'cap'], ['Yokosuka', 139.67, 35.28, 'porto'], ['Osaka', 135.5, 34.69, 'porto'], ['Nagoya', 136.9, 35.18], ['Niigata', 139.04, 37.9, 'porto'], ['Fukuoka', 130.4, 33.59],
          ['Sasebo', 129.72, 33.16, 'porto'], ['Nagasaki', 129.87, 32.75], ['Matsuyama', 132.77, 33.84], ['Kanazawa', 136.65, 36.56], ['Miike', 130.44, 33.03, 'min:carbone']],
        units: [['S', 5, 130.8, 33.3], ['E', 3, 130.5, 33.3], ['S', 4, 139.4, 35.7], ['T', 2, 139.4, 35.7], ['N', 6, 129.4, 33.6], ['N', 2, 139.9, 35.0], ['U', 2, 132.5, 37.0]]
      },
      {
        name: 'Regno Unito', col: '#7a2340', money: 180000, mat: { ferro: 2000, carbone: 20, rame: 20, piombo: 30, petrolio: 1000 }, res: { S: 4, N: 2 },
        desc: 'Con l’Australia e gli altri paesi del Commonwealth ha la sua base a Kure, vicino a Hiroshima. Manda una piccola flotta e una brigata ad aiutare gli Americani.',
        cities: [['Kure', 132.57, 34.25, 'cap'], ['Okayama', 133.92, 34.66], ['Matsue', 133.05, 35.47, 'porto'], ['Yamaguchi', 131.47, 34.18], ['Shimonoseki', 130.94, 33.96, 'porto']],
        units: [['S', 4, 132.7, 34.45], ['N', 3, 131.8, 35.0]]
      },
      {
        name: 'Unione Sovietica', col: '#7a4b2a', money: 200000, mat: { ferro: 3000, carbone: 30, rame: 20, piombo: 20, petrolio: 1000 }, res: { S: 8, T: 2 },
        desc: 'Stalin ha dato le armi alla Corea del Nord, ma non vuole una guerra con gli Americani: i suoi piloti combattono di nascosto. Qui resta fuori dalla guerra.',
        cities: [['Vladivostok', 131.89, 43.12, 'cap'], ['Ussuriysk', 131.95, 43.8], ['Nachodka', 132.87, 42.82, 'porto']],
        units: [['S', 6, 132.0, 43.5], ['N', 2, 131.9, 42.8]]
      }
    ]
  };
  // 12 aprile 1861: la Confederazione spara su Fort Sumter, nel porto di Charleston, e comincia la guerra di Secessione.
  // Una mappa nuova, dal Kansas all'Atlantico, con gli stati veri del 1861 (il Missouri e la Virginia Occidentale restano
  // all'Unione), i Grandi Laghi e i grandi fiumi. Il Kentucky si dichiara neutrale; il Canada britannico sta a guardare.
  const SECESSIONE_1861 = {
    id: 'secessione1861', name: 'Stati Uniti, 12 aprile 1861', short: 'Secessione 1861', emoji: '⭐', seed: 1861,
    era: 'polvere',   // Moschettieri, Ussari, Cannoni, Fregate e Vascelli (le regole della Polvere da sparo)
    intro: 'All’alba del 12 aprile 1861 i cannoni del Sud sparano su Fort Sumter, un forte dell’Unione nel porto di Charleston. Gli stati del Sud, che vogliono tenere la schiavitù, si sono staccati dagli Stati Uniti e hanno fatto un paese tutto loro, la Confederazione. Il presidente Abraham Lincoln chiama i volontari per riunire il paese: comincia la guerra di Secessione.',
    fact: 'Fu la guerra più sanguinosa della storia americana. Finì nel 1865 con la vittoria dell’Unione, e la schiavitù fu abolita in tutti gli Stati Uniti. Pochi giorni dopo la fine della guerra Lincoln fu ucciso a teatro, a Washington.',
    teams: [1, 2, 0, 0],
    neutral: [2, 3],
    goals: [
      [{ c: ['Richmond'] }, { c: ['New Orleans', 'Vicksburg'] }, { c: ['Atlanta', 'Savannah'] }, { c: ['Charleston', 'Wilmington'] }, { c: ['Nashville', 'Memphis', 'Chattanooga'] }, { elim: 1 }, { kill: 50 }],
      [{ c: ['Washington'] }, { c: ['Baltimora', 'Harrisburg'] }, { c: ['Louisville', 'Frankfort'] }, { c: ['Saint Louis'] }, { c: ['Cincinnati'] }, { hold: 20 }, { kill: 50 }],
      [{ hold: 15 }, { c: ['Cincinnati'] }, { c: ['Nashville'] }, { kill: 20 }],
      [{ c: ['Portland'] }, { c: ['Detroit'] }, { c: ['Buffalo'] }, { hold: 12 }, { kill: 30 }]
    ],
    sides: [
      {
        name: 'Unione', col: '#2f5fb3', money: 450000, mat: { ferro: 5000, carbone: 40, rame: 30, piombo: 30 }, res: { S: 12, N: 4 },
        era: { mat: { legno: 25000, pietra: 40, argento: 50 }, res: { B: 1 }, units: [['P', 3, -77.55, 39.4], ['K', 3, -77.55, 39.4], ['V', 1, -76.3, 37.0]] },   // Polvere da sparo
        desc: 'Il presidente Abraham Lincoln vuole riunire il paese. L’Unione ha più soldati, più fabbriche, più ferrovie e quasi tutta la flotta: può chiudere i porti del Sud (il «piano Anaconda»). Ma all’inizio i suoi generali sono lenti.',
        cities: [['Washington', -77.04, 38.9, 'cap'], ['New York', -74.0, 40.71, 'porto'], ['Filadelfia', -75.16, 39.95], ['Boston', -71.06, 42.36, 'porto'], ['Baltimora', -76.3, 39.45, 'porto'],
          ['Portland', -70.26, 43.66, 'porto'], ['Harrisburg', -76.88, 40.27], ['Pittsburgh', -79.99, 40.44, 'min:carbone'], ['Buffalo', -78.88, 42.89], ['Cleveland', -81.69, 41.5],
          ['Detroit', -83.05, 42.33], ['Chicago', -87.63, 41.88], ['Cincinnati', -84.51, 39.1], ['Indianapolis', -86.16, 39.77], ['Cairo', -89.18, 37.0], ['Saint Louis', -90.2, 38.63],
          ['Kansas City', -94.58, 39.1], ['Wheeling', -80.72, 40.06], ['Marquette', -87.4, 46.55, 'min:ferro']],
        units: [['S', 12, -77.55, 39.4], ['S', 6, -89.45, 37.45], ['S', 5, -90.7, 38.95], ['S', 4, -84.1, 39.45], ['S', 4, -80.4, 39.3],
          ['N', 4, -75.0, 36.6], ['N', 3, -79.0, 32.1], ['N', 3, -86.6, 29.3]]
      },
      {
        name: 'Confederazione', col: '#8b8f99', money: 300000, mat: { ferro: 2500, carbone: 20, rame: 20, piombo: 20 }, res: { S: 12, N: 1 },
        era: { mat: { legno: 12000, pietra: 30 }, units: [['K', 4, -77.75, 38.45], ['P', 2, -77.75, 38.45], ['P', 1, -80.4, 33.2]] },   // Polvere da sparo
        desc: 'Il presidente Jefferson Davis ha la capitale a Richmond, a poche ore di marcia da Washington. Ha meno soldati, meno fabbriche e quasi niente navi, ma generali bravissimi come Robert E. Lee: deve resistere finché il Nord si stanca.',
        cities: [['Richmond', -77.44, 37.54, 'cap'], ['Norfolk', -76.29, 36.85, 'porto'], ['Raleigh', -78.64, 35.78], ['Wilmington', -77.94, 34.23, 'porto'], ['Charleston', -79.93, 32.78, 'porto'],
          ['Savannah', -81.1, 32.08, 'porto'], ['Atlanta', -84.39, 33.75], ['Chattanooga', -85.31, 35.05], ['Nashville', -86.78, 36.16], ['Memphis', -90.05, 35.15], ['Vicksburg', -90.88, 32.35],
          ['Montgomery', -86.3, 32.38], ['Selma', -87.02, 32.41, 'min:ferro'], ['Mobile', -88.04, 30.69, 'porto'], ['Pensacola', -87.22, 30.42, 'porto'], ['New Orleans', -90.07, 29.95, 'porto'],
          ['Little Rock', -92.29, 34.75], ['Houston', -95.37, 29.76], ['Galveston', -94.8, 29.3, 'porto'], ['Jacksonville', -81.66, 30.33, 'porto']],
        units: [['S', 10, -77.75, 38.45], ['S', 4, -77.0, 36.6], ['S', 5, -80.4, 33.2], ['S', 5, -89.6, 35.6], ['S', 5, -87.2, 36.3], ['S', 3, -90.5, 30.35], ['S', 3, -95.7, 30.2],
          ['N', 1, -76.0, 36.85], ['N', 1, -89.3, 28.9]]
      },
      {
        name: 'Kentucky', col: '#c98a2b', money: 90000, mat: { ferro: 800, carbone: 20, rame: 5, piombo: 10 }, res: { S: 4 },
        era: { mat: { legno: 2000, pietra: 10 }, units: [['K', 2, -84.2, 37.45]] },   // Polvere da sparo
        desc: 'È uno stato di confine, diviso a metà tra Nord e Sud: il governatore vuole che resti neutrale. Ha il fiume Ohio e la strada verso Nashville, e fa gola a tutti e due. Chi lo attacca se lo trova contro.',
        cities: [['Frankfort', -84.87, 38.2, 'cap'], ['Louisville', -85.76, 38.25], ['Owensboro', -87.11, 37.77], ['Bowling Green', -86.44, 36.99], ['Harlan', -83.32, 36.84, 'min:carbone']],
        units: [['S', 4, -84.2, 37.45], ['S', 5, -86.1, 37.5]]
      },
      {
        name: 'Regno Unito', col: '#c0392b', money: 350000, mat: { ferro: 4000, carbone: 40, rame: 30, piombo: 30 }, res: { S: 6, N: 3 },
        era: { mat: { legno: 25000, pietra: 30 }, res: { V: 1 }, units: [['V', 1, -63.2, 44.2]] },   // Polvere da sparo
        desc: 'Il Canada è una colonia britannica, con la capitale a Québec. Le fabbriche inglesi hanno bisogno del cotone del Sud, ma la regina Vittoria resta neutrale. Chi la attacca se la trova contro.',
        cities: [['Québec', -71.21, 46.81, 'cap'], ['Montréal', -73.57, 45.5], ['Ottawa', -75.7, 45.42], ['Kingston', -76.48, 44.23], ['Toronto', -79.38, 43.65], ['Hamilton', -79.87, 43.26],
          ['London', -81.25, 42.98], ['Windsor', -83.03, 42.3], ['Halifax', -63.57, 44.65, 'porto'], ['Saint John', -66.06, 45.27, 'porto'], ['Nassau', -77.35, 25.06, 'porto']],
        units: [['S', 5, -73.7, 45.6], ['S', 3, -79.5, 43.75], ['S', 3, -63.7, 44.8], ['N', 4, -63.2, 44.2], ['N', 2, -76.9, 25.4]]
      }
    ]
  };
  // si gioca nell'Antichità (era), con le sue truppe; gli anni sono avanti Cristo (negativi)
  const ROMA_218 = {
    id: 'roma218', name: 'Mediterraneo, primavera 218 a.C.', short: 'Roma e Cartagine', emoji: '🐘', seed: 218, era: 'antica',
    intro: 'Cartagine ha perso la prima guerra contro Roma, ma in Spagna è cresciuto un giovane generale: Annibale. Ha appena preso Sagunto, alleata di Roma, ed è di nuovo guerra! Roma vuole portarla in Spagna e in Africa; Annibale ha un piano folle: passare i Pirenei e le Alpi con gli Elefanti e attaccare l’Italia da nord.',
    fact: 'Annibale partì con 37 Elefanti. Dopo le Alpi e il primo inverno in Italia ne restava vivo solo uno, Surus.',
    teams: [1, 1, 2, 2, 0, 0, 0],
    neutral: [4, 5, 6],
    goals: [
      [{ c: ['Roma'] }, { c: ['Capua', 'Taranto'] }, { c: ['Massalia', 'Pisa'] }, { kill: 60 }, { elim: 2 }],
      [{ c: ['Messana', 'Panormo', 'Lilibeo'] }, { c: ['Caralis'] }, { c: ['Siracusa'] }, { kill: 40 }, { hold: 25 }],
      [{ c: ['Nuova Cartagine'] }, { c: ['Cartagine'] }, { c: ['Sagunto', 'Gades'] }, { hold: 30 }, { kill: 60 }, { elim: 0 }],
      [{ hold: 25 }, { c: ['Malta'] }, { c: ['Leptis', 'Adrumeto'] }, { kill: 20 }],
      [{ c: ['Rimini', 'Pisa'] }, { c: ['Roma'] }, { hold: 20 }, { kill: 30 }],
      [{ c: ['Cartagine'] }, { c: ['Utica', 'Zama'] }, { hold: 20 }, { kill: 25 }],
      [{ c: ['Apollonia', 'Epidamno'] }, { c: ['Brindisi'] }, { hold: 25 }, { kill: 30 }]
    ],
    // le notizie della storia vera, quando arriva la loro data: [anno (negativo = a.C.), mese, emoji, testo]
    news: [
      [-218, 10, '🏔️', 'nella storia vera, Annibale attraversa le Alpi con gli Elefanti: arriva in Italia con metà del suo esercito.'],
      [-218, 12, '🌊', 'nella storia vera, Annibale batte i Romani sul fiume Trebbia, vicino a Piacenza. I Galli si uniscono a lui.'],
      [-217, 6, '🌫️', 'nella storia vera, nella nebbia del lago Trasimeno Annibale tende un’imboscata ai Romani.'],
      [-216, 8, '⚔️', 'nella storia vera, a Canne, in Puglia, Annibale circonda e distrugge l’esercito romano più grande mai visto.'],
      [-215, 7, '🤝', 'nella storia vera, Filippo V di Macedonia si allea con Annibale: Roma manda una flotta nell’Adriatico a fermarlo.'],
      [-212, 9, '🔥', 'nella storia vera, i Romani assediano Siracusa: le macchine di Archimede li tengono lontani per due anni.'],
      [-205, 6, '🕊️', 'nella storia vera, con la pace di Fenice, in Epiro, Roma e la Macedonia smettono di combattere.'],
      [-202, 10, '🐘', 'nella storia vera, a Zama, in Africa, Scipione batte Annibale: la guerra è finita.']
    ],
    sides: [
      {
        name: 'Annibale', col: '#9c2f8f', money: 250000, mat: { rame: 20, ferro: 3000, legno: 20000, pietra: 20, oro: 120, argento: 500 }, res: { S: 6, K: 2 },
        desc: 'Il giovane generale di Cartagine in Spagna, con i suoi Elefanti, i cavalieri numidi e i frombolieri delle Baleari. Ha un esercito fortissimo ma lontano da casa: la strada per Roma passa dalle Alpi.',
        cities: [['Nuova Cartagine', -0.98, 37.6, 'cap'], ['Porto di Nuova Cartagine', -0.98, 37.56, 'porto'], ['Sagunto', -0.27, 39.68], ['Akra Leuke', -0.48, 38.35, 'porto'],
          ['Gades', -6.29, 36.53, 'porto'], ['Malaca', -4.42, 36.72, 'porto'], ['Ispali', -5.98, 37.39], ['Castulo', -3.63, 38.03, 'min:argento'], ['Rio Tinto', -6.6, 37.7, 'min:rame']],
        units: [['T', 3, -0.9, 37.75], ['K', 6, -0.9, 37.75], ['S', 4, -0.9, 37.75], ['S', 14, -0.35, 39.55], ['F', 4, -0.35, 39.55], ['K', 3, -0.35, 39.55],
          ['T', 1, -5.9, 37.3], ['S', 8, -5.9, 37.3], ['N', 3, -0.7, 37.35]],
        bridges: [[0.687, 40.85, 0.513, 40.699]]   // l'Ebro vicino alla foce, dove Annibale lo passò nella primavera del 218
      },
      {
        name: 'Cartagine', col: '#6b3fc4', money: 400000, mat: { rame: 20, ferro: 3000, legno: 30000, pietra: 30, oro: 150, argento: 1000 }, res: { S: 6, N: 2 },
        desc: 'La città più ricca del Mediterraneo, con la flotta più forte. Il suo senato manda pochi aiuti ad Annibale: preferisce pensare al mare, alla Sicilia e alla Sardegna perdute.',
        cities: [['Cartagine', 10.32, 36.85, 'cap'], ['Porto di Cartagine', 10.34, 36.8, 'porto'], ['Utica', 10.06, 37.06], ['Zama', 9.2, 36.05], ['Adrumeto', 10.64, 35.83, 'porto'],
          ['Leptis', 14.29, 32.64, 'porto'], ['Ebusus', 1.43, 38.91, 'porto'], ['Malta', 14.45, 35.9, 'porto']],
        units: [['S', 12, 10.2, 36.7], ['F', 2, 10.2, 36.7], ['K', 2, 10.2, 36.7], ['N', 6, 10.6, 37.15], ['N', 2, 1.6, 38.7], ['S', 4, 14.1, 32.7]]
      },
      {
        name: 'Roma', col: '#c4302b', money: 350000, mat: { rame: 30, ferro: 4000, legno: 25000, pietra: 40, oro: 60, argento: 300 }, res: { L: 6, N: 2 },
        desc: 'La Repubblica romana: Italia, Sicilia, Sardegna e Corsica, con le Legioni migliori del mondo e una flotta grande. Il console Scipione va in Spagna, Sempronio prepara lo sbarco in Africa.',
        cities: [['Roma', 12.5, 41.9, 'cap'], ['Ostia', 12.29, 41.74, 'porto'], ['Capua', 14.25, 41.08], ['Neapolis', 14.25, 40.84, 'porto'], ['Taranto', 17.24, 40.47, 'porto'],
          ['Brindisi', 17.94, 40.64, 'porto'], ['Rimini', 12.57, 44.0], ['Pisa', 10.4, 43.72, 'porto'], ['Arezzo', 11.88, 43.46], ['Messana', 15.55, 38.19, 'porto'], ['Apollonia', 19.47, 40.72, 'porto'], ['Epidamno', 19.45, 41.32, 'porto'],
          ['Panormo', 13.36, 38.12], ['Lilibeo', 12.44, 37.8, 'porto'], ['Caralis', 9.11, 39.22, 'porto'], ['Aleria', 9.51, 42.1, 'porto'], ['Massalia', 5.37, 43.3, 'porto'],
          ['Elba', 10.3, 42.78, 'min:ferro'], ['Metalla', 8.54, 39.31, 'min:argento']],
        units: [['L', 14, 12.7, 41.85], ['K', 2, 12.7, 41.85], ['P', 1, 12.7, 41.85], ['L', 10, 12.65, 37.9], ['K', 2, 12.65, 37.9], ['L', 8, 10.6, 43.6], ['K', 2, 10.6, 43.6],
          ['L', 6, 12.45, 43.85], ['L', 2, 19.55, 40.75], ['L', 2, 19.5, 41.3], ['N', 6, 12.0, 41.45], ['N', 4, 12.2, 37.55], ['N', 2, 5.3, 43.1]],
        bridges: [[12.359, 41.96, 12.58, 41.852]]   // il ponte Sublicio sul Tevere, il più antico di Roma
      },
      {
        name: 'Siracusa', col: '#d9a520', money: 200000, mat: { rame: 10, ferro: 1500, legno: 15000, pietra: 30, oro: 80, argento: 300 }, res: { S: 3 },
        desc: 'Il vecchio re Gerone è amico di Roma da cinquant’anni. Siracusa è piccola ma ricchissima, con mura fortissime e un genio: Archimede.',
        cities: [['Siracusa', 15.29, 37.07, 'cap'], ['Porto di Siracusa', 15.3, 37.05, 'porto'], ['Leontini', 15.0, 37.28], ['Akrai', 14.9, 37.05]],
        units: [['S', 6, 15.15, 37.1], ['F', 2, 15.15, 37.1], ['P', 1, 15.15, 37.1], ['N', 3, 15.5, 36.95]]
      },
      {
        name: 'Galli', col: '#3f8f3a', money: 120000, mat: { rame: 10, ferro: 2000, legno: 15000, pietra: 10, oro: 100 }, res: { S: 6 },
        desc: 'Insubri e Boi nella pianura del Po, e tante tribù in Gallia. Odiano Roma, che ha appena fondato le colonie di Piacenza e Cremona nelle loro terre: Annibale può allearsi con loro.',
        cities: [['Mediolano', 9.19, 45.46, 'cap'], ['Felsina', 11.34, 44.49], ['Tolosa', 1.44, 43.6], ['Narbona', 3.0, 43.18], ['Genua', 8.93, 44.41, 'porto'],
          ['Vienna', 4.87, 45.52], ['Avarico', 2.4, 47.0], ['Lutezia', 2.35, 48.86], ['Oro di Tolosa', 1.75, 43.35, 'min:oro']],
        units: [['S', 12, 9.3, 45.3], ['K', 4, 9.3, 45.3], ['S', 10, 11.2, 44.6], ['K', 3, 11.2, 44.6], ['S', 8, 1.6, 43.7], ['S', 6, 4.9, 45.4]],
        // il Rodano vicino ad Avignone (Annibale lo passò con le zattere), il Po a Piacenza, la Garonna a Tolosa, la Senna a Lutezia
        bridges: [[4.671, 43.964, 4.929, 43.936], [9.702, 45.159, 9.698, 44.957], [1.56, 43.64, 1.32, 43.56], [2.407, 48.951, 2.293, 48.769]]
      },
      {
        name: 'Numidi', col: '#8a5a2b', money: 80000, mat: { rame: 5, ferro: 800, legno: 6000, pietra: 5 }, res: { K: 3 },
        desc: 'I re dei Numidi, i migliori cavalieri del mondo: velocissimi, senza sella e senza briglie. Oggi stanno con Cartagine, ma chi li paga di più se li porta via.',
        cities: [['Cirta', 6.61, 36.37, 'cap'], ['Ippona', 7.77, 36.9, 'porto'], ['Siga', -1.47, 35.26], ['Icosium', 3.06, 36.75, 'porto'], ['Teveste', 8.12, 35.4]],
        units: [['K', 10, 6.5, 36.2], ['K', 6, -1.3, 35.1], ['S', 4, 6.5, 36.2]]
      },
      {
        name: 'Macedonia', col: '#1f7a8c', money: 150000, mat: { rame: 10, ferro: 2000, legno: 20000, pietra: 20, oro: 120, argento: 200 }, res: { S: 4, K: 1 },
        desc: 'Il giovane re Filippo V, che ha 21 anni, comanda la falange, l’esercito che fu di Alessandro Magno. Vuole cacciare i Romani dall’Illiria, al di là dell’Adriatico: se Annibale vince in Italia, può diventare suo alleato.',
        cities: [['Pella', 22.52, 40.76, 'cap'], ['Demetriade', 22.95, 39.35, 'citta+porto'], ['Calcide', 23.6, 38.46, 'citta+porto'], ['Corinto', 22.88, 37.91]],
        units: [['S', 10, 22.45, 40.7], ['K', 3, 22.45, 40.7], ['S', 4, 22.9, 39.4], ['S', 3, 22.88, 37.95], ['N', 2, 23.1, 39.2]]
      }
    ]
  };

  // la seconda guerra persiana: si gioca nell'Antichità (era), con le sue truppe; gli anni sono avanti Cristo (negativi).
  // 'citta+porto' / 'cap+porto': la città con il suo Porto dentro (sull'acqua accanto); bridges: ponti già fatti [lon1, lat1, lon2, lat2]
  const GRECIA_480 = {
    id: 'grecia480', name: 'Grecia, primavera 480 a.C.', short: 'Grecia 480', emoji: '🛡️', seed: 480, era: 'antica',
    intro: 'Dieci anni fa, a Maratona, Atene ha respinto i Persiani. Ora il Gran Re Serse torna con l’esercito più grande mai visto: ha fatto costruire un ponte di barche sull’Ellesponto per passare dall’Asia all’Europa. Atene ha la flotta, Sparta i soldati migliori: riusciranno i Greci, sempre divisi, a fermarlo?',
    fact: 'Atene costruì le sue 200 triremi con l’argento del Laurio, trovato appena tre anni prima: fu Temistocle a convincere gli Ateniesi a spenderlo per le navi invece di dividerlo tra loro.',
    teams: [1, 1, 2, 2, 0, 0],
    neutral: [4, 5],
    goals: [
      [{ c: ['Atene', 'Corinto'] }, { c: ['Sparta'] }, { c: ['Atene', 'Egina'] }, { kill: 60 }, { elim: 2 }],
      [{ hold: 25 }, { c: ['Tebe'] }, { kill: 30 }, { c: ['Calcide'] }],
      [{ c: ['Abido'] }, { hold: 25 }, { c: ['Mileto'] }, { kill: 50 }, { elim: 0 }],
      [{ hold: 25 }, { c: ['Argo'] }, { c: ['Terme', 'Larissa'] }, { kill: 50 }],
      [{ c: ['Platea'] }, { c: ['Calcide'] }, { hold: 35 }, { kill: 25 }],
      [{ c: ['Sparta'] }, { c: ['Corinto'] }, { hold: 30 }, { kill: 25 }]
    ],
    // le notizie della storia vera, quando arriva la loro data: [anno (negativo = a.C.), mese, emoji, testo]
    news: [
      [-480, 5, '🌉', 'nella storia vera, Serse attraversa l’Ellesponto su due ponti di barche: il suo esercito ci mette sette giorni a passare.'],
      [-480, 8, '🛡️', 'nella storia vera, alle Termopili Leonida, con 300 Spartani e qualche migliaio di Greci, ferma Serse per tre giorni; sul mare, all’Artemisio, la flotta greca resiste.'],
      [-480, 9, '🔥', 'nella storia vera, i Persiani entrano ad Atene e la bruciano; ma a Salamina Temistocle attira la flotta di Serse nello stretto e la distrugge.'],
      [-479, 8, '⚔️', 'nella storia vera, a Platea Spartani e Ateniesi battono l’esercito persiano; lo stesso giorno, a Micale, la flotta greca vince anche in Asia.'],
      [-478, 6, '🏛️', 'nella storia vera, Atene fonda la Lega di Delo con le città delle isole: comincia il suo secolo d’oro.']
    ],
    sides: [
      {
        name: 'Persia', col: '#d08a12', money: 500000, mat: { rame: 30, ferro: 5000, legno: 30000, pietra: 30, oro: 300, argento: 600 }, res: { S: 6, N: 2 },
        desc: 'Il Gran Re Serse e l’impero più grande del mondo: Immortali, arcieri, cavalieri e la flotta dei Fenici. È fortissimo ma lontano da casa: tutto deve passare dall’Ellesponto o dal mare.',
        cities: [['Sardi', 28.04, 38.48, 'cap'], ['Abido', 26.5, 40.12, 'citta+porto'], ['Mileto', 27.28, 37.53, 'citta+porto'], ['Efeso', 27.34, 37.94, 'citta+porto'],
          ['Dorisco', 26.1, 40.87, 'acc'], ['Oro di Sardi', 28.05, 38.62, 'min:oro']],
        units: [['S', 14, 26.55, 40.05], ['F', 8, 26.55, 40.05], ['K', 6, 26.6, 39.95], ['S', 6, 27.9, 38.45], ['F', 4, 27.9, 38.45], ['K', 2, 27.9, 38.45],
          ['S', 4, 26.15, 40.9], ['K', 2, 26.15, 40.9], ['N', 10, 26.1, 39.9], ['N', 4, 27.1, 37.45], ['X', 3, 26.3, 40.1]],
        bridges: [[26.43, 40.275, 26.77, 40.275]]
      },
      {
        name: 'Macedonia', col: '#8a5a2b', money: 150000, mat: { rame: 10, ferro: 1500, legno: 20000, pietra: 15, oro: 120 }, res: { K: 2 },
        desc: 'Il re Alessandro I deve obbedire a Serse, ma di nascosto aiuta i Greci. Ha i cavalieri migliori del nord e l’oro del monte Pangeo; con lui sta la Tessaglia, che ha aperto le porte ai Persiani.',
        cities: [['Ege', 22.32, 40.48, 'cap'], ['Terme', 22.94, 40.64, 'citta+porto'], ['Larissa', 22.42, 39.64], ['Pangeo', 24.0, 40.9, 'min:oro']],
        units: [['K', 6, 22.4, 40.4], ['S', 4, 22.4, 40.4], ['S', 3, 22.45, 39.55], ['K', 2, 22.45, 39.55], ['N', 2, 23.0, 40.45]]
      },
      {
        name: 'Atene', col: '#1e6fd0', money: 300000, mat: { rame: 20, ferro: 2500, legno: 40000, pietra: 40, oro: 60, argento: 1500 }, res: { N: 3 },
        desc: 'La città di Temistocle: con l’argento del Laurio ha appena costruito 200 triremi, la flotta più forte dei Greci. Sulla terra è più debole: se Serse arriva, gli Ateniesi possono salvarsi solo sulle navi.',
        cities: [['Atene', 23.73, 37.98, 'cap'], ['Pireo', 23.62, 37.93, 'porto'], ['Egina', 23.43, 37.75, 'citta+porto'], ['Platea', 23.27, 38.21], ['Calcide', 23.6, 38.46, 'citta+porto'],
          ['Laurio', 24.05, 37.72, 'min:argento']],
        units: [['L', 5, 23.75, 38.05], ['F', 2, 23.75, 38.05], ['L', 2, 23.3, 38.2], ['N', 12, 23.5, 37.85], ['N', 3, 23.85, 38.6]]
      },
      {
        name: 'Sparta', col: '#c4302b', money: 250000, mat: { rame: 20, ferro: 3500, legno: 20000, pietra: 40, oro: 40, argento: 200 }, res: { L: 3 },
        desc: 'Il re Leonida e gli Spartani, i soldati migliori della Grecia, alla guida dei Greci del Peloponneso con Corinto. Sono pochi e non vogliono allontanarsi troppo da casa: il loro muro è l’Istmo di Corinto.',
        cities: [['Sparta', 22.43, 37.07, 'cap'], ['Corinto', 22.93, 37.94, 'citta+porto'], ['Gizio', 22.57, 36.76, 'citta+porto'], ['Olimpia', 21.63, 37.64],
          ['Termopili', 22.53, 38.8, 'acc'], ['Ferro della Laconia', 22.3, 37.3, 'min:ferro']],
        units: [['L', 6, 22.5, 37.15], ['F', 2, 22.5, 37.15], ['L', 2, 22.85, 37.9], ['L', 2, 22.55, 38.75], ['N', 3, 23.05, 37.85]]
      },
      {
        name: 'Tebe', col: '#3f8f3a', money: 120000, mat: { rame: 10, ferro: 1500, legno: 10000, pietra: 20, oro: 30 }, res: { L: 2 },
        desc: 'La città più forte della Beozia. Odia Atene e la sua alleata Platea: quando Serse arriverà, nella storia vera Tebe passerà dalla sua parte.',
        cities: [['Tebe', 23.32, 38.32, 'cap'], ['Tespie', 23.12, 38.3]],
        units: [['L', 4, 23.25, 38.35], ['K', 2, 23.25, 38.35]]
      },
      {
        name: 'Argo', col: '#7a3fc4', money: 100000, mat: { rame: 10, ferro: 1200, legno: 10000, pietra: 20, oro: 20 }, res: { L: 1 },
        desc: 'L’antica rivale di Sparta. Pochi anni fa gli Spartani l’hanno sconfitta duramente: per questo Argo resta neutrale e spera che i Persiani le facciano un favore.',
        cities: [['Argo', 22.73, 37.63, 'cap'], ['Nauplia', 22.8, 37.57, 'citta+porto']],
        units: [['L', 3, 22.7, 37.6], ['F', 1, 22.7, 37.6], ['N', 1, 22.75, 37.45]]
      }
    ]
  };

  // la guerra del Peloponneso: Atene (la Lega di Delo) contro Sparta, Corinto e Tebe (la Lega del Peloponneso).
  // Atene è forte sul mare, Sparta sulla terra. La Sicilia e la Persia non ci sono: arrivano solo nelle notizie.
  const GRECIA_431 = {
    id: 'grecia431', name: 'Grecia, primavera 431 a.C.', short: 'Grecia 431', emoji: '🏺', seed: 431, era: 'antica',
    intro: 'Cinquant’anni dopo Salamina, Atene è diventata ricchissima: le città delle isole le pagano il tributo e la sua flotta comanda tutto l’Egeo. Sparta e i suoi alleati hanno paura di lei. Una notte di marzo i Tebani entrano di nascosto a Platea, alleata di Atene: comincia la guerra del Peloponneso. Atene vince sul mare, Sparta sulla terra: chi riuscirà a battere l’altro?',
    fact: 'La guerra del Peloponneso durò 27 anni. La conosciamo così bene perché un ateniese che ci combatté, Tucidide, ne scrisse la storia: fu mandato in esilio per aver perso Anfipoli, e così ebbe il tempo di scriverla.',
    teams: [1, 2, 2, 2, 0, 0],
    neutral: [4, 5],
    goals: [
      [{ c: ['Potidea', 'Megara'] }, { c: ['Corinto'] }, { c: ['Potidea', 'Leucade'] }, { hold: 25 }, { kill: 60 }, { elim: 2 }],
      [{ c: ['Atene'] }, { c: ['Naupatto', 'Platea'] }, { c: ['Platea', 'Calcide'] }, { kill: 50 }, { elim: 0 }],
      [{ c: ['Corcira'] }, { c: ['Naupatto', 'Calcide'] }, { hold: 30 }, { kill: 40 }],
      [{ c: ['Platea', 'Calcide'] }, { c: ['Platea', 'Pireo'] }, { hold: 35 }, { kill: 30 }],
      [{ c: ['Sparta'] }, { c: ['Corinto'] }, { hold: 30 }, { kill: 25 }],
      [{ c: ['Anfipoli'] }, { c: ['Potidea'] }, { hold: 30 }, { kill: 30 }]
    ],
    news: [
      [-431, 3, '🌙', 'nella storia vera, di notte 300 Tebani entrano a Platea, alleata di Atene, ma i Plateesi li catturano: è l’inizio della guerra del Peloponneso.'],
      [-431, 5, '🔥', 'nella storia vera, il re spartano Archidamo invade l’Attica. Pericle fa entrare tutti gli Ateniesi dentro le Lunghe Mura, e da lì guardano bruciare i loro campi.'],
      [-430, 6, '🦠', 'nella storia vera, ad Atene, piena di gente chiusa dentro le mura, scoppia una terribile peste: muore un ateniese su quattro.'],
      [-429, 9, '⚓', 'nella storia vera, muore Pericle. Davanti a Naupatto l’ammiraglio ateniese Formione, con 20 navi, batte una flotta del Peloponneso molto più grande.'],
      [-427, 8, '🏳️', 'nella storia vera, Platea si arrende dopo due anni di assedio.'],
      [-425, 8, '🛡️', 'nella storia vera, sull’isola di Sfacteria, vicino a Pilo, 120 Spartani si arrendono agli Ateniesi: tutta la Grecia ne è stupita.'],
      [-424, 12, '🌨️', 'nella storia vera, in pieno inverno lo spartano Brasida conquista Anfipoli; Tucidide, che doveva difenderla, viene mandato in esilio.'],
      [-422, 9, '⚔️', 'nella storia vera, sotto Anfipoli muoiono sia Brasida sia Cleone, il capo ateniese che voleva la guerra.'],
      [-421, 3, '🕊️', 'nella storia vera, Atene e Sparta firmano la pace di Nicia: doveva durare 50 anni, ne dura pochissimi.'],
      [-415, 6, '⛵', 'nella storia vera, Atene manda una grande flotta in Sicilia per conquistare Siracusa.'],
      [-413, 9, '💀', 'nella storia vera, la spedizione in Sicilia finisce in un disastro: la flotta è distrutta e i prigionieri ateniesi finiscono nelle cave di pietra di Siracusa. In Attica, gli Spartani si fortificano a Decelea.'],
      [-412, 6, '🪙', 'nella storia vera, il Gran Re di Persia dà oro a Sparta per costruire una flotta contro Atene.'],
      [-405, 9, '⚓', 'nella storia vera, a Egospotami lo spartano Lisandro sorprende la flotta ateniese tirata in secco sulla spiaggia e la distrugge.'],
      [-404, 3, '🧱', 'nella storia vera, Atene si arrende: le Lunghe Mura vengono abbattute al suono dei flauti.']
    ],
    sides: [
      {
        name: 'Atene', col: '#1e6fd0', money: 300000, mat: { rame: 30, ferro: 3000, legno: 50000, pietra: 50, oro: 100, argento: 1500 }, res: { N: 3 },
        desc: 'La città di Pericle, a capo della Lega di Delo: le isole le pagano il tributo e la sua flotta è la più forte di tutte. Sulla terra è più debole di Sparta: il piano di Pericle è chiudersi dentro le mura e colpire dal mare.',
        cities: [['Atene', 23.73, 37.98, 'cap'], ['Pireo', 23.62, 37.93, 'porto'], ['Platea', 23.27, 38.21], ['Calcide', 23.6, 38.46, 'citta+porto'], ['Naupatto', 21.83, 38.39, 'citta+porto'],
          ['Anfipoli', 23.85, 40.82, 'citta+porto'], ['Corcira', 19.92, 39.62, 'citta+porto'], ['Mitilene', 26.55, 39.1, 'citta+porto'], ['Samo', 26.94, 37.69, 'citta+porto'],
          ['Potidea (assedio)', 23.2, 40.45, 'acc'], ['Laurio', 24.05, 37.72, 'min:argento']],
        // le mura di Atene e le Lunghe Mura fino al mare: chiudono la città e il Pireo dalla parte della terra
        walls: [[23.571, 38.014, 23.703, 38.08, 23.805, 38.063, 23.827, 37.982, 23.729, 37.882],
          [23.336, 38.21, 23.317, 38.247, 23.27, 38.262, 23.223, 38.247, 23.204, 38.21, 23.223, 38.173, 23.27, 38.158, 23.317, 38.173, 23.336, 38.21],   // Platea
          [21.896, 38.39, 21.877, 38.427, 21.83, 38.442, 21.783, 38.427, 21.764, 38.39, 21.783, 38.353, 21.83, 38.338, 21.877, 38.353, 21.896, 38.39]],   // Naupatto
        units: [['L', 4, 23.75, 38.05], ['F', 2, 23.75, 38.05], ['K', 2, 23.75, 38.05], ['L', 3, 23.2, 40.45], ['L', 3, 23.27, 38.2], ['F', 1, 23.27, 38.2], ['N', 12, 23.55, 37.88], ['X', 2, 23.55, 37.88],
          ['N', 3, 19.95, 39.55], ['N', 2, 21.83, 38.35], ['L', 3, 21.83, 38.39], ['F', 1, 21.83, 38.39], ['N', 2, 26.95, 37.65]]
      },
      {
        name: 'Sparta', col: '#c4302b', money: 300000, mat: { rame: 20, ferro: 4000, legno: 20000, pietra: 40, oro: 40, argento: 200 }, res: { L: 3 },
        desc: 'Il re Archidamo e gli Spartani, i soldati migliori della Grecia, a capo della Lega del Peloponneso. Non hanno quasi flotta: il loro piano è invadere l’Attica ogni estate e bruciare i campi finché Atene non esce a combattere.',
        cities: [['Sparta', 22.43, 37.07, 'cap'], ['Gizio', 22.57, 36.76, 'citta+porto'], ['Olimpia', 21.63, 37.64], ['Istmo', 23.03, 37.93, 'acc'], ['Ferro della Laconia', 22.3, 37.3, 'min:ferro']],
        units: [['L', 5, 22.5, 37.15], ['F', 2, 22.5, 37.15], ['L', 10, 23.03, 37.93], ['K', 2, 23.03, 37.93], ['N', 1, 22.6, 36.72]]
      },
      {
        name: 'Corinto', col: '#d08a12', money: 180000, mat: { rame: 20, ferro: 2000, legno: 30000, pietra: 30, oro: 30 }, res: { N: 2 },
        desc: 'La città dei due mari, con la seconda flotta della Grecia. È lei che ha spinto Sparta alla guerra: Atene le ha preso Corcira come alleata e ora assedia Potidea, la sua colonia nel nord.',
        cities: [['Corinto', 22.88, 37.92, 'cap+porto'], ['Megara', 23.35, 38.0], ['Leucade', 20.7, 38.83, 'citta+porto'], ['Potidea', 23.33, 40.2, 'citta+porto']],
        units: [['L', 3, 22.88, 37.9], ['N', 6, 22.85, 37.98], ['L', 2, 23.35, 38.0], ['L', 6, 23.33, 40.2], ['F', 2, 23.33, 40.2], ['N', 2, 20.68, 38.78]]
      },
      {
        name: 'Tebe', col: '#3f8f3a', money: 120000, mat: { rame: 10, ferro: 1500, legno: 10000, pietra: 20, oro: 30 }, res: { K: 1 },
        desc: 'La città più forte della Beozia, alleata di Sparta, con i cavalieri migliori della Grecia. Vuole Platea, la piccola città che da sempre sta con Atene.',
        cities: [['Tebe', 23.32, 38.32, 'cap'], ['Tespie', 23.12, 38.3]],
        units: [['L', 5, 23.3, 38.35], ['K', 3, 23.3, 38.35], ['L', 1, 23.12, 38.3]]
      },
      {
        name: 'Argo', col: '#7a3fc4', money: 100000, mat: { rame: 10, ferro: 1200, legno: 10000, pietra: 20, oro: 20 }, res: { L: 1 },
        desc: 'L’antica rivale di Sparta. Ha firmato con lei una tregua di trent’anni e resta neutrale, ma non vede l’ora che finisca.',
        cities: [['Argo', 22.73, 37.63, 'cap'], ['Nauplia', 22.8, 37.57, 'citta+porto']],
        units: [['L', 3, 22.7, 37.6], ['F', 1, 22.7, 37.6], ['N', 1, 22.75, 37.45]]
      },
      {
        name: 'Macedonia', col: '#8a5a2b', money: 150000, mat: { rame: 10, ferro: 1500, legno: 20000, pietra: 15, oro: 150 }, res: { K: 2 },
        desc: 'Il re Perdicca II cambia parte di continuo: un anno sta con Atene, l’anno dopo con Sparta. Ha i cavalieri migliori del nord e l’oro del monte Pangeo, proprio accanto ad Anfipoli.',
        cities: [['Ege', 22.32, 40.48, 'cap'], ['Pidna', 22.55, 40.37, 'citta+porto'], ['Pangeo', 24.05, 40.92, 'min:oro']],
        units: [['K', 6, 22.4, 40.45], ['S', 4, 22.4, 40.45], ['S', 2, 22.5, 40.35], ['K', 1, 22.5, 40.35], ['N', 1, 22.65, 40.35]]
      }
    ]
  };

  // la Lega Lombarda contro Federico Barbarossa nella primavera del 1176, poco prima di Legnano. Si gioca nel Medioevo, senza fantasia.
  // I confini seguono i fiumi (tools/mappe-storiche/legnano1176.js); Milano, Alessandria e Pavia hanno le mura.
  const LEGNANO_1176 = {
    id: 'legnano1176', name: 'Lombardia, primavera 1176', short: 'Legnano 1176', emoji: '🔔', seed: 1176, era: 'medioevo',
    intro: 'L’imperatore Federico I, che gli Italiani chiamano Barbarossa, vuole comandare le ricche città del nord. Nel 1162 ha distrutto Milano, ma i Milanesi l’hanno ricostruita e si sono uniti alle altre città nella Lega Lombarda; hanno perfino fondato una città nuova, Alessandria, che l’anno scorso ha resistito sei mesi al suo assedio. Ora Federico è a Pavia e aspetta i cavalieri che scendono dalla Germania. Suo cugino Enrico il Leone, però, questa volta gli ha detto di no…',
    fact: 'Il Carroccio era un grande carro con lo stendardo e l’altare della città, tirato dai buoi, con sopra la campana chiamata Martinella: finché restava in piedi l’esercito non scappava. A Legnano i fanti milanesi lo difesero dalle cariche dei cavalieri tedeschi, e vinsero.',
    teams: [1, 1, 2, 2, 0, 0],
    neutral: [4, 5],
    goals: [
      [{ c: ['Milano'] }, { c: ['Alessandria'] }, { c: ['Lodi', 'Piacenza'] }, { c: ['Brescia', 'Bergamo'] }, { kill: 70 }, { elim: 2 }],
      [{ c: ['Alessandria'] }, { c: ['Vercelli', 'Novara'] }, { c: ['Tortona'] }, { hold: 30 }, { kill: 30 }],
      [{ c: ['Pavia'] }, { c: ['Como'] }, { c: ['Chivasso', 'Moncalvo'] }, { kill: 50 }],
      [{ c: ['Trento'] }, { c: ['Como'] }, { c: ['Cremona'] }, { hold: 30 }, { kill: 40 }],
      [{ c: ['Ferrara'] }, { c: ['Padova', 'Treviso'] }, { hold: 35 }, { kill: 25 }],
      [{ c: ['Lodi'] }, { c: ['Piacenza'] }, { c: ['Brescia'] }, { hold: 30 }, { kill: 25 }]
    ],
    news: [
      [1176, 5, '🛡️', 'nella storia vera, a Legnano i fanti della Lega difendono il Carroccio e i cavalieri di Brescia e Milano mettono in fuga i Tedeschi. L’imperatore sparisce nella battaglia: per giorni lo credono morto.'],
      [1176, 11, '✉️', 'nella storia vera, ad Anagni Federico tratta la pace con il papa Alessandro III, l’amico della Lega.'],
      [1177, 7, '⛪', 'nella storia vera, a Venezia Federico si inginocchia davanti al papa nella chiesa di San Marco: è la pace.'],
      [1183, 6, '📜', 'nella storia vera, con la pace di Costanza le città si tengono le loro leggi e i loro consoli, e l’imperatore resta il loro signore solo di nome.'],
      [1190, 6, '🌊', 'nella storia vera, Federico Barbarossa annega nel fiume Saleph, in Turchia, mentre va alla crociata.']
    ],
    sides: [
      {
        name: 'Impero', col: '#d4a017', money: 400000, mat: { rame: 20, ferro: 3500, legno: 30000, pietra: 40, oro: 50, argento: 120, carbone: 10 }, res: { K: 3 },
        desc: 'Federico Barbarossa ha pochi Italiani con sé, ma i cavalieri tedeschi sono i più forti d’Europa. Altri stanno scendendo dalle Alpi e aspettano a Bellinzona. Pavia e Como sono con lui da sempre: odiano Milano.',
        cities: [['Pavia', 9.16, 45.2, 'cap'], ['Como', 9.08, 45.81], ['Trento', 11.12, 46.07], ['Bellinzona', 9.02, 46.19, 'acc'], ['Argento del Calisio', 11.2, 46.13, 'min:argento']],
        units: [['K', 8, 9.02, 46.19], ['S', 4, 9.02, 46.19], ['F', 2, 9.02, 46.19], ['S', 5, 9.16, 45.2], ['F', 4, 9.16, 45.2], ['K', 3, 9.16, 45.2], ['P', 1, 9.16, 45.2], ['Q', 1, 9.16, 45.2],
          ['S', 3, 9.08, 45.81], ['F', 2, 9.08, 45.81], ['S', 4, 11.12, 46.07], ['F', 2, 11.12, 46.07], ['K', 2, 11.12, 46.07]],
        bridges: [[9.2, 45.17, 9.2, 45.125], [11.07, 46.06, 11.12, 46.06]],
        // le mura di Pavia, tra la città e il Ticino
        walls: [[9.24, 45.2, 9.22, 45.235, 9.16, 45.25, 9.1, 45.235, 9.08, 45.2, 9.1, 45.178, 9.16, 45.175, 9.22, 45.178, 9.24, 45.2]]
      },
      {
        name: 'Monferrato', col: '#7a3fc4', money: 200000, mat: { rame: 10, ferro: 1500, legno: 15000, pietra: 20, oro: 20, argento: 50 }, res: { K: 1 },
        desc: 'Il marchese Guglielmo il Vecchio è cugino dell’imperatore e gli resta fedele. Il suo marchesato è piccolo, ma è proprio accanto ad Alessandria, la città costruita apposta per fermarlo.',
        cities: [['Chivasso', 7.89, 45.19, 'cap'], ['Moncalvo', 8.26, 45.05]],
        units: [['S', 3, 7.89, 45.19], ['F', 2, 7.89, 45.19], ['K', 2, 7.89, 45.19], ['S', 2, 8.26, 45.05], ['F', 1, 8.26, 45.05], ['K', 1, 8.26, 45.05]],
        bridges: [[8.45, 45.15, 8.45, 45.09]]
      },
      {
        name: 'Lega Lombarda', col: '#c4302b', money: 300000, mat: { rame: 20, ferro: 3000, legno: 30000, pietra: 50, oro: 40, argento: 100, carbone: 10 }, res: { S: 3 },
        desc: 'Milano, Brescia, Bergamo, Lodi, Piacenza, Novara, Vercelli, Tortona e Alessandria hanno giurato di difendersi insieme. Hanno tanti fanti e poche truppe a cavallo; il loro orgoglio è il Carroccio, il carro con lo stendardo di Milano.',
        cities: [['Milano', 9.19, 45.46, 'cap'], ['Brescia', 10.22, 45.54], ['Bergamo', 9.67, 45.7], ['Lodi', 9.5, 45.31], ['Piacenza', 9.69, 45.05], ['Novara', 8.62, 45.45], ['Vercelli', 8.42, 45.32],
          ['Tortona', 8.86, 44.9], ['Alessandria', 8.615, 44.905], ['Ferro della Val Trompia', 10.2, 45.7, 'min:ferro']],
        units: [['S', 8, 9.19, 45.46], ['F', 4, 9.19, 45.46], ['K', 2, 9.19, 45.46], ['C', 1, 9.19, 45.46], ['O', 1, 9.19, 45.46], ['S', 3, 10.22, 45.54], ['F', 2, 10.22, 45.54], ['K', 1, 10.22, 45.54],
          ['S', 2, 9.67, 45.7], ['F', 1, 9.67, 45.7], ['S', 2, 9.5, 45.31], ['F', 1, 9.5, 45.31], ['S', 3, 9.69, 45.05], ['F', 2, 9.69, 45.05], ['K', 1, 9.69, 45.05], ['S', 2, 8.62, 45.45], ['F', 1, 8.62, 45.45],
          ['S', 2, 8.42, 45.32], ['F', 1, 8.42, 45.32], ['S', 2, 8.86, 44.9], ['F', 1, 8.86, 44.9], ['S', 4, 8.615, 44.905], ['F', 3, 8.615, 44.905]],
        bridges: [[8.77, 45.47, 8.83, 45.47], [9.49, 45.53, 9.55, 45.53], [9.51, 45.305, 9.56, 45.305], [9.69, 45.06, 9.69, 45.1], [8.5, 44.96, 8.5, 44.91]],
        // le mura di Milano (ricostruite dal 1171 con il fossato) e di Alessandria
        walls: [[9.29, 45.46, 9.26, 45.506, 9.19, 45.525, 9.12, 45.506, 9.09, 45.46, 9.12, 45.414, 9.19, 45.395, 9.26, 45.414, 9.29, 45.46],
          [8.685, 44.905, 8.665, 44.937, 8.615, 44.95, 8.565, 44.937, 8.545, 44.905, 8.565, 44.873, 8.615, 44.86, 8.665, 44.873, 8.685, 44.905]]
      },
      {
        name: 'Lega Veronese', col: '#1e6fd0', money: 220000, mat: { rame: 10, ferro: 2000, legno: 20000, pietra: 30, oro: 30, argento: 80 }, res: { F: 2 },
        desc: 'Verona, Vicenza, Padova, Treviso, Mantova e Ferrara: nel 1167 sono entrate nella Lega insieme ai Lombardi. Tengono la valle dell’Adige, la strada da cui i Tedeschi scendono dal Brennero.',
        cities: [['Verona', 10.99, 45.44, 'cap'], ['Vicenza', 11.55, 45.55], ['Padova', 11.88, 45.41], ['Treviso', 12.24, 45.67], ['Mantova', 10.79, 45.155], ['Ferrara', 11.62, 44.84]],
        units: [['S', 4, 10.99, 45.44], ['F', 3, 10.99, 45.44], ['K', 2, 10.99, 45.44], ['S', 2, 11.55, 45.55], ['F', 1, 11.55, 45.55], ['S', 3, 11.88, 45.41], ['F', 1, 11.88, 45.41],
          ['S', 2, 12.24, 45.67], ['F', 1, 12.24, 45.67], ['S', 2, 10.79, 45.155], ['F', 2, 10.79, 45.155], ['S', 2, 11.62, 44.84], ['F', 1, 11.62, 44.84]],
        bridges: [[10.97, 45.42, 11.02, 45.46], [10.78, 45.205, 10.78, 45.16], [11.62, 44.94, 11.62, 44.89]]
      },
      {
        name: 'Venezia', col: '#3f8f3a', money: 450000, mat: { rame: 20, ferro: 2000, legno: 40000, pietra: 30, oro: 60, argento: 150 }, res: { N: 1 },
        desc: 'Il doge Sebastiano Ziani governa la città più ricca d’Italia, con le sue navi e i suoi mercanti. Venezia è nella Lega, ma aspetta: nella storia vera, l’anno dopo ospiterà la pace tra il papa e l’imperatore.',
        cities: [['Venezia', 12.33, 45.44, 'cap+porto'], ['Chioggia', 12.28, 45.22, 'citta+porto']],
        units: [['S', 3, 12.33, 45.44], ['F', 3, 12.33, 45.44], ['S', 1, 12.28, 45.22], ['F', 1, 12.28, 45.22], ['N', 3, 12.45, 45.3], ['X', 2, 12.45, 45.3], ['N', 1, 12.4, 45.12]]
      },
      {
        name: 'Cremona', col: '#e0569e', money: 150000, mat: { rame: 10, ferro: 1500, legno: 15000, pietra: 20, oro: 30, argento: 60 }, res: { S: 1 },
        desc: 'Cremona è nella Lega, ma odia Milano e Crema (che nel 1160 aiutò l’imperatore a distruggere). Ora tratta di nascosto con Federico: nella storia vera, l’anno dopo passerà dalla sua parte.',
        cities: [['Cremona', 10.02, 45.13, 'cap']],
        units: [['S', 4, 10.02, 45.13], ['F', 3, 10.02, 45.13], ['K', 1, 10.02, 45.13]],
        bridges: [[10.0, 45.125, 10.0, 45.08], [9.78, 45.21, 9.78, 45.17]]
      }
    ]
  };

  // la guerra dei Cent'anni nel 1429: gli Inglesi assediano Orléans. Si gioca nel Medioevo, senza fantasia (al posto del Mago il Frate).
  // Giovanna d'Arco c'è solo nei testi e nelle notizie, come Napoleone nel 1812.
  const FRANCIA_1429 = {
    id: 'francia1429', name: 'Francia, primavera 1429', short: 'Francia 1429', emoji: '⚜️', seed: 1429, era: 'medioevo',
    intro: 'Da novant’anni Inglesi e Francesi si fanno la guerra per la corona di Francia. Gli Inglesi, alleati del potente duca di Borgogna, hanno già preso Parigi e il nord; da ottobre assediano Orléans, l’ultima grande città prima delle terre di Carlo VII, che non è ancora stato incoronato e che tutti chiamano «il re di Bourges». Ma a marzo una ragazza di 17 anni, Giovanna, arriva a Chinon e gli dice che salverà Orléans…',
    fact: 'La guerra dei Cent’anni in realtà durò 116 anni, dal 1337 al 1453. Gli arcieri inglesi tiravano fino a dieci frecce al minuto con i loro archi lunghi: a Crécy e ad Azincourt fermarono la cavalleria francese.',
    teams: [1, 1, 2, 2, 0, 0],
    neutral: [4, 5],
    goals: [
      [{ c: ['Orléans', 'Tours'] }, { c: ['Bourges'] }, { c: ['Orléans', 'Chinon'] }, { hold: 25 }, { kill: 50 }, { elim: 2 }, { c: ['Tolosa'] }],
      [{ c: ['Lione', 'Nancy'] }, { c: ['Bourges'] }, { c: ['Nancy', 'Bar'] }, { hold: 30 }, { kill: 30 }],
      [{ c: ['Reims'] }, { c: ['Parigi'] }, { c: ['Rouen'] }, { c: ['Bordeaux', 'Le Mans'] }, { kill: 50 }, { c: ['Bordeaux', 'Bayonne'] }],
      [{ c: ['Rouen', 'Caen'] }, { c: ['Le Mans', 'Parigi'] }, { c: ['Bordeaux', 'Le Mans'] }, { kill: 30 }],
      [{ c: ['Angers'] }, { c: ['Le Mans'] }, { hold: 35 }, { kill: 25 }],
      [{ c: ['Digione'] }, { c: ['Reims'] }, { hold: 30 }, { kill: 25 }]
    ],
    news: [
      [1429, 3, '⚜️', 'nella storia vera, Giovanna arriva a Chinon: il re si è nascosto tra i suoi cortigiani, ma lei lo riconosce subito.'],
      [1429, 5, '🏰', 'nella storia vera, Giovanna entra a Orléans e in nove giorni gli Inglesi devono togliere l’assedio.'],
      [1429, 6, '🐎', 'nella storia vera, a Patay i cavalieri francesi sorprendono gli arcieri inglesi prima che possano piantare i pali davanti a sé.'],
      [1429, 7, '👑', 'nella storia vera, Carlo VII viene incoronato re nella cattedrale di Reims, con Giovanna accanto.'],
      [1429, 9, '🏹', 'nella storia vera, l’attacco a Parigi fallisce: Giovanna viene ferita da una freccia di balestra.'],
      [1430, 5, '⛓️', 'nella storia vera, i Borgognoni catturano Giovanna a Compiègne e la vendono agli Inglesi.'],
      [1431, 5, '🕯️', 'nella storia vera, Giovanna viene processata e condannata a Rouen. Venticinque anni dopo un nuovo processo dirà che era innocente.'],
      [1431, 12, '👶', 'nella storia vera, il piccolo Enrico VI d’Inghilterra, che ha 10 anni, viene incoronato re di Francia a Parigi.'],
      [1435, 9, '🤝', 'nella storia vera, con la pace di Arras il duca di Borgogna lascia gli Inglesi e passa dalla parte di Carlo VII.'],
      [1436, 4, '🗼', 'nella storia vera, Parigi torna francese.'],
      [1450, 4, '⚔️', 'nella storia vera, a Formigny i Francesi vincono e si riprendono tutta la Normandia.'],
      [1453, 7, '💥', 'nella storia vera, a Castillon i cannoni francesi vincono l’ultima battaglia: agli Inglesi resta solo Calais, e la guerra dei Cent’anni finisce.']
    ],
    sides: [
      {
        name: 'Inghilterra', col: '#c4302b', money: 250000, mat: { rame: 20, ferro: 3500, legno: 30000, pietra: 40, oro: 40, argento: 100, carbone: 10 }, res: { F: 3 },
        desc: 'Il re Enrico VI ha solo 7 anni: governa per lui lo zio, il duca di Bedford. Gli Inglesi hanno Parigi, la Normandia, la Guienna con Bordeaux e Bayonne e i loro famosi arcieri; ma la Francia è grande, e tutto deve passare dalla Manica.',
        cities: [['Londra', -.12, 51.5, 'cap'], ['Dover', 1.31, 51.13, 'porto'], ['Calais', 1.86, 50.95, 'citta+porto'], ['Rouen', 1.1, 49.44], ['Caen', -.37, 49.18], ['Parigi', 2.35, 48.86],
          ['Reims', 4.03, 49.26], ['Le Mans', .2, 48.0], ['Bordeaux', -.58, 44.84, 'citta+porto'], ['Bayonne', -1.47, 43.49, 'citta+porto'], ['Assedio di Orléans', 1.35, 48.28, 'acc'], ['Ferro del Weald', .3, 51.0, 'min:ferro']],
        units: [['S', 6, 1.35, 48.28], ['F', 8, 1.35, 48.28], ['K', 2, 1.35, 48.28], ['P', 1, 1.35, 48.28], ['S', 3, 2.35, 48.86], ['F', 2, 2.35, 48.86], ['S', 3, 1.1, 49.44], ['F', 3, 1.1, 49.44], ['S', 2, -.37, 49.18], ['F', 2, -.37, 49.18],
          ['S', 2, 1.86, 50.95], ['F', 1, 1.86, 50.95], ['S', 3, -.12, 51.5], ['F', 3, -.12, 51.5], ['K', 2, -.12, 51.5], ['S', 4, -.58, 44.84], ['F', 3, -.58, 44.84], ['K', 1, -.58, 44.84], ['S', 2, -1.47, 43.49], ['F', 1, -1.47, 43.49], ['S', 3, .2, 48.0], ['F', 2, .2, 48.0],
          ['N', 3, 1.4, 51.0], ['X', 2, 1.4, 51.0]]
      },
      {
        name: 'Borgogna', col: '#7a3fc4', money: 350000, mat: { rame: 20, ferro: 3000, legno: 25000, pietra: 40, oro: 60, argento: 150, carbone: 10 }, res: { K: 2 },
        desc: 'Il duca Filippo il Buono è il signore più ricco d’Europa, grazie alle città dei tessuti delle Fiandre. Sta con gli Inglesi perché i Francesi hanno ucciso suo padre; ma pensa soprattutto alla Borgogna.',
        cities: [['Digione', 5.04, 47.32, 'cap'], ['Bruges', 3.22, 51.21, 'citta+porto'], ['Gand', 3.72, 51.05], ['Arras', 2.78, 50.29], ['Lilla', 3.06, 50.63], ['Auxerre', 3.57, 47.8], ['Besançon', 6.02, 47.24]],
        units: [['K', 4, 5.04, 47.32], ['S', 3, 5.04, 47.32], ['F', 2, 5.04, 47.32], ['K', 2, 2.78, 50.29], ['S', 3, 2.78, 50.29], ['F', 2, 2.78, 50.29], ['S', 2, 3.57, 47.8], ['S', 2, 6.02, 47.24], ['N', 2, 3.1, 51.4]]
      },
      {
        name: 'Francia', col: '#1e6fd0', money: 200000, mat: { rame: 20, ferro: 3000, legno: 25000, pietra: 40, oro: 30, argento: 80, carbone: 10 }, res: { K: 2 },
        desc: 'Carlo VII ha perso Parigi e non è ancora stato incoronato. Ha tanti cavalieri e qualche soldato scozzese, ma pochi soldi; Orléans, sulla Loira, è assediata e resiste dietro le sue mura.',
        cities: [['Bourges', 2.4, 47.08, 'cap'], ['Orléans', 1.91, 47.9], ['Chinon', .24, 47.17], ['Tours', .69, 47.39], ['Poitiers', .34, 46.58], ['Lione', 4.83, 45.76], ['La Rochelle', -1.15, 46.16, 'citta+porto'],
          ['Tolosa', 1.44, 43.6], ['Carcassonne', 2.35, 43.21], ['Montpellier', 3.88, 43.61]],
        units: [['S', 4, 1.91, 47.9], ['F', 4, 1.91, 47.9], ['K', 1, 1.91, 47.9], ['K', 4, 2.4, 47.08], ['S', 3, 2.4, 47.08], ['F', 2, 2.4, 47.08], ['K', 2, .24, 47.17], ['S', 2, .24, 47.17], ['F', 2, .24, 47.17], ['O', 1, .24, 47.17],
          ['S', 2, .69, 47.39], ['S', 3, 4.83, 45.76], ['F', 3, 4.83, 45.76], ['N', 2, -1.3, 46.1], ['S', 2, 1.44, 43.6], ['F', 1, 1.44, 43.6], ['K', 1, 1.44, 43.6], ['S', 1, 2.35, 43.21], ['S', 1, 3.88, 43.61]],
        // le mura di Orléans: gli Inglesi le devono sfondare (o aspettare)
        walls: [[2.21, 47.9, 2.122, 48.041, 1.91, 48.1, 1.698, 48.041, 1.61, 47.9, 1.698, 47.759, 1.91, 47.7, 2.122, 47.759, 2.21, 47.9]],
        // i ponti sulla Loira: Orléans (con la fortezza delle Tourelles), Blois e Tours
        bridges: [[1.893, 47.894, 1.927, 47.806], [1.289, 47.597, 1.371, 47.523], [0.664, 47.412, 0.716, 47.328]]
      },
      {
        name: 'Angiò', col: '#3f8f3a', money: 200000, mat: { rame: 10, ferro: 1500, legno: 15000, pietra: 20, oro: 40, argento: 100 }, res: { O: 1 },
        desc: 'La duchessa Iolanda d’Aragona, la suocera di Carlo VII: è una donna furba e ricca, signora dell’Angiò e della Provenza. Nella storia vera è lei a pagare l’esercito con cui Giovanna va a liberare Orléans.',
        cities: [['Angers', -.55, 47.47, 'cap'], ['Saumur', -.08, 47.26], ['Aix', 5.45, 43.53], ['Marsiglia', 5.37, 43.3, 'citta+porto']],
        units: [['S', 3, -.55, 47.47], ['F', 2, -.55, 47.47], ['K', 1, -.55, 47.47], ['S', 1, -.08, 47.26], ['S', 1, 5.45, 43.53], ['S', 1, 5.37, 43.3], ['F', 1, 5.37, 43.3], ['N', 1, 5.3, 43.15]]
      },
      {
        name: 'Bretagna', col: '#d08a12', money: 150000, mat: { rame: 10, ferro: 1500, legno: 20000, pietra: 20, oro: 20, argento: 40 }, res: { S: 2 },
        desc: 'Il duca Giovanni V cambia parte a seconda di chi vince: un anno sta con gli Inglesi, l’anno dopo con il re di Francia. Ha porti, navi e un paese difficile da conquistare.',
        cities: [['Rennes', -1.68, 48.11, 'cap'], ['Nantes', -1.55, 47.22, 'citta+porto'], ['Brest', -4.49, 48.39, 'citta+porto']],
        units: [['S', 3, -1.68, 48.11], ['F', 2, -1.68, 48.11], ['K', 2, -1.68, 48.11], ['S', 1, -1.55, 47.22], ['N', 2, -1.9, 47.15], ['N', 1, -4.6, 48.3]]
      },
      {
        name: 'Lorena', col: '#8a5a2b', money: 100000, mat: { rame: 10, ferro: 1500, legno: 15000, pietra: 20, oro: 20 }, res: { K: 1 },
        desc: 'Un ducato dell’Impero tra la Francia e la Germania. Vicino c’è Domrémy, il villaggio dove è nata Giovanna. Per ora resta fuori dalla guerra.',
        cities: [['Nancy', 6.18, 48.69, 'cap'], ['Bar', 5.16, 48.77]],
        units: [['S', 3, 6.18, 48.69], ['F', 1, 6.18, 48.69], ['K', 2, 6.18, 48.69], ['S', 1, 5.16, 48.77]]
      }
    ]
  };

  // la guerra dei Sette anni: Federico il Grande entra in Sassonia (29 agosto 1756). Si gioca nella Polvere da sparo.
  // I confini seguono i fiumi e i monti (tools/mappe-storiche/europa1756.js); le fortezze famose hanno le mura.
  const EUROPA_1756 = {
    id: 'europa1756', name: 'Europa, agosto 1756', short: 'Europa 1756', emoji: '👑', seed: 1756, era: 'polvere',
    intro: 'Sedici anni fa il giovane re di Prussia, Federico II, ha preso la Slesia all’Austria. Ora l’imperatrice Maria Teresa la rivuole, e ha convinto ad aiutarla perfino la Francia, la nemica di sempre, e poi la Russia, la Svezia e la Sassonia. Federico è circondato, ma ha l’esercito meglio addestrato d’Europa. Decide di non aspettare: il 29 agosto entra in Sassonia senza dichiarare guerra…',
    fact: 'Federico suonava il flauto e scriveva musica: la sera, anche in guerra, faceva concerti nella sua tenda. I soldati lo chiamavano «il vecchio Fritz».',
    teams: [1, 1, 2, 2, 2, 2, 2],
    goals: [
      [{ c: ['Dresda', 'Praga'] }, { c: ['Praga'] }, { c: ['Olmütz'] }, { hold: 30 }, { kill: 70 }, { c: ['Olmütz', 'Presburgo'] }],
      [{ c: ['Stralsund'] }, { c: ['Lipsia'] }, { c: ['Le Havre'] }, { hold: 30 }, { kill: 40 }],
      [{ c: ['Breslavia', 'Schweidnitz'] }, { c: ['Berlino'] }, { c: ['Magdeburgo'] }, { kill: 60 }],
      [{ c: ['Hannover'] }, { c: ['Magdeburgo'] }, { c: ['Brunswick', 'Kassel'] }, { kill: 40 }],
      [{ c: ['Königsberg', 'Colberg'] }, { c: ['Berlino'] }, { c: ['Stettino'] }, { kill: 50 }],
      [{ c: ['Stettino'] }, { c: ['Colberg'] }, { hold: 30 }, { kill: 25 }],
      [{ c: ['Berlino'] }, { c: ['Magdeburgo'] }, { hold: 30 }, { kill: 30 }]
    ],
    news: [
      [1756, 10, '🏳️', 'nella storia vera, a Pirna l’esercito sassone, chiuso nel suo campo, si arrende. Federico mette i soldati sassoni nel suo esercito, ma molti scappano alla prima occasione.'],
      [1757, 6, '⚔️', 'nella storia vera, a Kolín gli Austriaci battono Federico per la prima volta.'],
      [1757, 11, '🏃', 'nella storia vera, a Rossbach in un’ora e mezza i Prussiani mettono in fuga i Francesi e gli Imperiali.'],
      [1757, 12, '🎖️', 'nella storia vera, a Leuthen Federico batte gli Austriaci, che erano il doppio: è il suo capolavoro.'],
      [1758, 1, '🐻', 'nella storia vera, i Russi entrano a Königsberg: la Prussia orientale resterà loro fino alla fine della guerra.'],
      [1759, 8, '💔', 'nella storia vera, a Kunersdorf Russi e Austriaci distruggono l’esercito prussiano. Federico scrive che tutto è perduto.'],
      [1760, 10, '🏙️', 'nella storia vera, Russi e Austriaci entrano per qualche giorno a Berlino.'],
      [1761, 12, '⚓', 'nella storia vera, dopo quattro mesi di assedio i Russi prendono Colberg.'],
      [1762, 1, '✨', 'nella storia vera, muore la zarina Elisabetta. Il nuovo zar Pietro III ammira Federico e fa la pace: è il «miracolo della casa di Brandeburgo».'],
      [1763, 2, '🕊️', 'nella storia vera, con la pace di Hubertusburg la Slesia resta alla Prussia.']
    ],
    sides: [
      {
        name: 'Prussia', col: '#4a4f5c', money: 400000, mat: { rame: 30, ferro: 4000, legno: 30000, pietra: 50, oro: 40, argento: 100, carbone: 40 }, res: { R: 2 },
        desc: 'Federico II ha l’esercito meglio addestrato d’Europa e marcia più veloce di tutti, ma i suoi nemici lo circondano da ogni parte. Deve vincere in fretta, prima che arrivino tutti.',
        cities: [['Berlino', 13.4, 52.52, 'cap'], ['Magdeburgo', 11.6, 52.13], ['Breslavia', 17.03, 51.09], ['Schweidnitz', 16.48, 50.84], ['Stettino', 14.53, 53.43], ['Colberg', 15.57, 54.18, 'citta+porto'],
          ['Königsberg', 20.51, 54.71, 'citta+porto'], ['Carbone della Slesia', 16.12, 50.7, 'min:carbone']],
        units: [['S', 8, 13.4, 52.52], ['R', 3, 13.4, 52.52], ['K', 3, 13.4, 52.52], ['P', 3, 13.4, 52.52], ['S', 4, 11.6, 52.13], ['R', 1, 11.6, 52.13], ['K', 1, 11.6, 52.13], ['P', 1, 11.6, 52.13],
          ['S', 5, 17.03, 51.09], ['K', 2, 17.03, 51.09], ['P', 2, 17.03, 51.09], ['S', 4, 16.48, 50.84], ['R', 1, 16.48, 50.84], ['P', 2, 16.48, 50.84], ['S', 2, 14.53, 53.43], ['S', 2, 15.57, 54.18],
          ['S', 6, 20.51, 54.71], ['K', 2, 20.51, 54.71], ['P', 2, 20.51, 54.71]],
        bridges: [[11.6, 52.13, 11.76, 52.13], [17.03, 51.05, 17.03, 51.2], [14.48, 52.35, 14.66, 52.35], [14.53, 53.43, 14.72, 53.43]],
        // Magdeburgo (con l'Elba davanti), Schweidnitz, Colberg (con il mare davanti), Königsberg
        walls: [[11.74, 52.27, 11.6, 52.27, 11.45, 52.22, 11.39, 52.13, 11.45, 52.04, 11.6, 51.99, 11.81, 51.99],
          [16.68, 50.84, 16.62, 50.93, 16.48, 50.97, 16.34, 50.93, 16.28, 50.84, 16.34, 50.75, 16.48, 50.71, 16.62, 50.75, 16.68, 50.84],
          [15.36, 54.2, 15.4, 54.1, 15.57, 54.05, 15.74, 54.1, 15.78, 54.2],
          [20.71, 54.71, 20.65, 54.8, 20.51, 54.84, 20.37, 54.8, 20.31, 54.71, 20.37, 54.62, 20.51, 54.58, 20.65, 54.62, 20.71, 54.71]]
      },
      {
        name: 'Gran Bretagna e Hannover', col: '#c0392b', money: 350000, mat: { rame: 20, ferro: 2500, legno: 25000, pietra: 30, oro: 60, argento: 120, carbone: 10 }, res: { S: 2 },
        desc: 'Il re Giorgio II regna sulla Gran Bretagna ed è anche principe elettore di Hannover. Ha pochi soldati, ma tanto oro e la flotta più forte del mondo. Con lui ci sono Brunswick e l’Assia.',
        cities: [['Londra', -0.12, 51.51, 'cap+porto'], ['Portsmouth', -1.09, 50.8, 'citta+porto'], ['Hannover', 9.73, 52.37], ['Brunswick', 10.52, 52.27], ['Kassel', 9.49, 51.31], ['Stade', 9.48, 53.6]],
        units: [['S', 3, -0.12, 51.51], ['V', 2, 1.3, 51.6], ['N', 2, 1.3, 51.6], ['X', 1, 1.3, 51.6], ['S', 1, -1.09, 50.8], ['V', 2, -0.9, 50.5],
          ['S', 5, 9.73, 52.37], ['K', 2, 9.73, 52.37], ['P', 1, 9.73, 52.37], ['S', 3, 9.49, 51.31], ['S', 2, 10.52, 52.27], ['S', 1, 9.48, 53.6], ['V', 2, 7.9, 54.1], ['N', 1, 7.9, 54.1]],
        bridges: [[9.2, 52.22, 9.2, 52.11], [-0.12, 51.44, -0.12, 51.56]]
      },
      {
        name: 'Austria', col: '#e0b030', money: 400000, mat: { rame: 30, ferro: 3500, legno: 30000, pietra: 50, oro: 60, argento: 150, carbone: 10 }, res: { K: 2 },
        desc: 'Maria Teresa governa un impero grande e ricco, dalla Boemia all’Ungheria, da Milano a Bruxelles, con i suoi Ussari ungheresi. Vuole una cosa sola: riprendersi la Slesia.',
        cities: [['Vienna', 16.37, 48.2, 'cap'], ['Praga', 14.42, 50.08], ['Olmütz', 17.25, 49.59], ['Presburgo', 17.11, 48.15], ['Buda', 19.03, 47.5], ['Linz', 14.29, 48.3], ['Milano', 9.19, 45.46], ['Bruxelles', 4.35, 50.85],
          ['Argento di Kutná Hora', 15.27, 49.95, 'min:argento']],
        units: [['S', 5, 16.37, 48.2], ['K', 3, 16.37, 48.2], ['P', 2, 16.37, 48.2], ['R', 1, 16.37, 48.2], ['S', 5, 14.42, 50.08], ['K', 2, 14.42, 50.08], ['P', 2, 14.42, 50.08], ['S', 3, 17.25, 49.59], ['P', 1, 17.25, 49.59],
          ['K', 3, 19.03, 47.5], ['S', 1, 19.03, 47.5], ['S', 1, 17.11, 48.15], ['K', 1, 17.11, 48.15], ['S', 1, 14.29, 48.3], ['S', 2, 9.19, 45.46], ['S', 2, 4.35, 50.85]],
        bridges: [[16.37, 48.17, 16.37, 48.31], [14.29, 48.26, 14.29, 48.41], [18.95, 47.5, 19.18, 47.5], [17.11, 48.2, 17.11, 48.04]],
        // Praga e Olmütz
        walls: [[14.63, 50.08, 14.57, 50.17, 14.42, 50.21, 14.27, 50.17, 14.21, 50.08, 14.27, 49.99, 14.42, 49.95, 14.57, 49.99, 14.63, 50.08],
          [17.45, 49.59, 17.39, 49.68, 17.25, 49.72, 17.11, 49.68, 17.05, 49.59, 17.11, 49.5, 17.25, 49.46, 17.39, 49.5, 17.45, 49.59]]
      },
      {
        name: 'Francia', col: '#1e6fd0', money: 350000, mat: { rame: 20, ferro: 3000, legno: 30000, pietra: 40, oro: 50, argento: 120, carbone: 10 }, res: { S: 3 },
        desc: 'Il re Luigi XV ha l’esercito più numeroso d’Europa. Per la prima volta combatte insieme all’Austria, la vecchia nemica: vuole prendere l’Hannover al re d’Inghilterra.',
        cities: [['Parigi', 2.35, 48.86, 'cap'], ['Strasburgo', 7.72, 48.58], ['Metz', 6.18, 49.12], ['Lille', 3.06, 50.63], ['Lione', 4.84, 45.76], ['Le Havre', 0.11, 49.49, 'citta+porto'], ['Colonia', 6.92, 50.94, 'acc']],
        units: [['S', 4, 2.35, 48.86], ['R', 1, 2.35, 48.86], ['K', 1, 2.35, 48.86], ['P', 1, 2.35, 48.86], ['S', 4, 7.72, 48.58], ['P', 1, 7.72, 48.58], ['S', 3, 6.18, 49.12], ['S', 2, 3.06, 50.63], ['S', 1, 4.84, 45.76], ['S', 1, 0.11, 49.49], ['V', 1, -0.3, 49.8], ['N', 2, -0.3, 49.8],
          ['S', 6, 6.92, 50.94], ['K', 2, 6.92, 50.94], ['P', 2, 6.92, 50.94], ['R', 1, 6.92, 50.94]],
        bridges: [[7.74, 48.58, 7.92, 48.58], [6.9, 50.94, 7.08, 50.94], [2.35, 48.81, 2.35, 48.92]]
      },
      {
        name: 'Russia', col: '#3f8f3a', money: 250000, mat: { rame: 20, ferro: 3000, legno: 40000, pietra: 30, oro: 30, argento: 80, carbone: 10 }, res: { S: 4 },
        desc: 'La zarina Elisabetta odia Federico, che la prende in giro. Il suo esercito è enorme e testardo, ma lento: da San Pietroburgo è arrivato a Kaunas, in Lituania, e deve attraversare la Polonia.',
        cities: [['San Pietroburgo', 30.31, 59.94, 'cap+porto'], ['Reval', 24.75, 59.44, 'citta+porto'], ['Riga', 24.1, 56.95, 'citta+porto'], ['Pskov', 28.33, 57.82], ['Kiev', 30.52, 50.45], ['Kaunas', 23.9, 54.9, 'acc']],
        units: [['S', 3, 30.31, 59.94], ['K', 1, 30.31, 59.94], ['N', 2, 29.0, 59.95], ['S', 1, 24.75, 59.44], ['S', 3, 24.1, 56.95], ['N', 2, 20.3, 56.0], ['S', 1, 30.52, 50.45], ['K', 1, 30.52, 50.45],
          ['S', 8, 23.9, 54.9], ['K', 3, 23.9, 54.9], ['P', 3, 23.9, 54.9]],
        bridges: [[18.6, 53.06, 18.6, 52.96]]
      },
      {
        name: 'Svezia', col: '#16a2b8', money: 150000, mat: { rame: 40, ferro: 3000, legno: 25000, pietra: 20, oro: 20, argento: 50, carbone: 10 }, res: { N: 1 },
        desc: 'La Svezia non è più la grande potenza di un tempo, ma ha ancora la Finlandia e la Pomerania svedese, con Stralsund e Wismar, e le sue navi nel Baltico. Spera di prendersi Stettino.',
        cities: [['Stoccolma', 18.07, 59.33, 'cap+porto'], ['Göteborg', 11.97, 57.71, 'citta+porto'], ['Helsingfors', 24.94, 60.17, 'citta+porto'], ['Stralsund', 13.08, 54.31, 'citta+porto'], ['Wismar', 11.47, 53.89, 'citta+porto']],
        units: [['S', 2, 18.07, 59.33], ['N', 1, 19.2, 59.2], ['S', 1, 11.97, 57.71], ['S', 1, 24.94, 60.17], ['S', 4, 13.08, 54.31], ['P', 1, 13.08, 54.31], ['S', 1, 11.47, 53.89], ['N', 2, 13.3, 54.6], ['V', 1, 13.3, 54.6]]
      },
      {
        name: 'Sassonia', col: '#7a3fc4', money: 150000, mat: { rame: 20, ferro: 2000, legno: 20000, pietra: 30, oro: 30, argento: 100, carbone: 20 }, res: { S: 1 },
        desc: 'Augusto III è principe di Sassonia e anche re di Polonia, ma il suo esercito è piccolo. Ha appena radunato i soldati nel campo di Pirna: sarà la prima a essere attaccata.',
        cities: [['Dresda', 13.74, 51.03, 'cap'], ['Lipsia', 12.37, 51.34], ['Pirna', 14.05, 50.92, 'acc']],
        units: [['S', 3, 13.74, 51.03], ['K', 1, 13.74, 51.03], ['S', 6, 14.05, 50.92], ['P', 2, 14.05, 50.92], ['S', 2, 12.37, 51.34]],
        bridges: [[13.74, 51.0, 13.74, 51.13]],
        // Dresda, con l'Elba davanti
        walls: [[13.95, 50.95, 13.92, 50.9, 13.74, 50.88, 13.56, 50.92, 13.52, 51.139]]
      }
    ]
  };

  DM.SCENARIOS = [GRECIA_480, GRECIA_431, ROMA_218, LEGNANO_1176, FRANCIA_1429, EUROPA_1756, EUROPA_1812, ITALIA_1860, SECESSIONE_1861, EUROPA_1914, EUROPA_1941, PACIFICO_1941, EUROPA_1944, COREA_1950];   // in ordine di data
  // Macchina del tempo: le regole di Damamondo, ma la guerra è già cominciata: 8 mosse e 8 spari fin dal primo giro
  if (DM.MODE_TABLES) DM.MODE_TABLES.tempo = { T: DM.MODE_TABLES.normale.T, S: { moveLimit: r => Math.max(8, DM.MODE_TABLES.normale.S.moveLimit(r)), shotLimit: r => Math.max(8, DM.MODE_TABLES.normale.S.shotLimit(r)) } };
  DM.scenarioById = id => DM.SCENARIOS.find(s => s.id === id) || null;
  // gli scenari che si possono scegliere: quelli del 🧪 Laboratorio (lab) solo se è acceso
  DM.scenarioList = labOn => DM.SCENARIOS.filter(s => !s.lab || labOn);

  // ---- le invenzioni: nella macchina del tempo si compra solo quello che era già stato inventato ----
  // Ogni giro sono 3 mesi: le invenzioni arrivano da sole quando arriva la loro data (con la notizia).
  // gli scenari con le Alpi (la cresta di Alta montagna, js/secret.js): lì si possono avere le carte della montagna
  const ALP_SCEN = ['roma218', 'legnano1176', 'francia1429', 'europa1756', 'europa1812', 'italia1860', 'europa1914', 'europa1941', 'europa1944'];
  DM.scenAlps = id => ALP_SCEN.includes(id);
  DM.SCEN_DATES = { grecia480: [-480, 4], grecia431: [-431, 3], roma218: [-218, 4], legnano1176: [1176, 4], francia1429: [1429, 3], europa1756: [1756, 8], europa1812: [1812, 6], italia1860: [1860, 5], secessione1861: [1861, 4], europa1914: [1914, 8], europa1941: [1941, 6], pacifico1941: [1941, 12], europa1944: [1944, 6], corea1950: [1950, 6] };
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  // [anno, mese, cose che arrivano, emoji, notizia]
  DM.INVENTIONS = [
    [1783, 11, ['B'], '🎈', 'a Parigi due uomini volano per la prima volta su una mongolfiera dei fratelli Montgolfier: adesso si possono comprare le Mongolfiere.'],
    [1862, 5, ['mina'], '💥', 'a Yorktown, in Virginia, compaiono le prime mine: adesso si possono comprare.'],
    [1900, 4, ['U'], '🌊', 'la Marina americana compra il suo primo sottomarino, l’Holland: adesso si possono comprare i Sottomarini.'],
    [1911, 11, ['E', 'aer', 'bomba'], '✈️', 'in Libia l’aviatore italiano Giulio Gavotti lancia le prime bombe da un aereo: arrivano l’Aereo, l’Aeroporto e la Bomba.'],
    [1916, 9, ['T'], '🛡️', 'nella battaglia della Somme gli Inglesi usano per la prima volta il carro armato: adesso si possono comprare i Carrarmati.'],
    [1919, 2, ['A'], '🛩️', 'volano i primi aerei da trasporto: adesso si può comprare l’Aereo Carro.'],
    [1945, 7, ['superbomba'], '☢️', 'nel deserto del New Mexico scoppia la prima bomba atomica: adesso si può comprare la Superbomba.'],
    [1950, 1, [], '🚁', 'arrivano gli elicotteri: gli Aerei diventano Elicotteri.']
  ];
  const monthsOf = (y, m) => y * 12 + m - 1;
  // il mese della partita (in mesi dall'anno 0), o null fuori dalla macchina del tempo
  DM.gameMonths = (G, round) => { const d = G && G.scen && DM.SCEN_DATES[G.scen]; return d ? monthsOf(d[0], d[1]) + ((round === undefined ? G.round : round) - 1) * 3 : null; };
  DM.dateText = mo => { const y = Math.floor(mo / 12); return MESI[(mo % 12 + 12) % 12] + ' ' + (y < 0 ? -y + ' a.C.' : y); };   // gli anni avanti Cristo sono negativi
  const invOf = k => DM.INVENTIONS.find(v => v[2].includes(k));
  // negli scenari storici niente cose di fantasia: niente Drago, Mago (c'è il Frate), Fulmine di Giove e Pioggia di meteore;
  // il Frate invece c'è solo negli scenari storici
  DM.FANTASY = { antica: ['superbomba'], medioevo: ['M', 'E', 'grotta', 'superbomba'] };   // la Tana del Drago: senza Drago non serve
  DM.SCEN_ONLY = { medioevo: ['O'] };
  DM.banned = (G, k) => ((G && G.scen ? DM.FANTASY : DM.SCEN_ONLY)[DM.mode] || []).includes(k);
  DM.bannedText = k => k === 'O' ? 'Il Frate c’è solo negli scenari storici della Macchina del tempo (lì prende il posto del Mago).'
    : ({ M: 'Il Mago', E: 'Il Drago', grotta: 'La Tana del Drago' }[k] || (k === 'superbomba' ? (DM.isMedioevo && DM.isMedioevo() ? 'La ' : 'Il ') + DM.nameOf(k) : DM.nameOf(k))) +
      ' è una cosa di fantasia: negli scenari storici non c’è' + (k === 'M' ? ' (al suo posto c’è il Frate, che cura i feriti).' : '.');
  // si può già comprare? (fuori dalla macchina del tempo: sempre)
  DM.invented = (G, k) => { const now = DM.gameMonths(G), v = invOf(k); return now === null || !v || now >= monthsOf(v[0], v[1]); };
  // il giro in cui arriva (e la data), per il negozio
  DM.inventRound = (G, k) => {
    const d = G && G.scen && DM.SCEN_DATES[G.scen], v = invOf(k);
    if (!d || !v) return null;
    const r = Math.ceil((monthsOf(v[0], v[1]) - monthsOf(d[0], d[1])) / 3) + 1;
    return { r, date: DM.dateText(monthsOf(v[0], v[1])), year: v[0], far: r > 40 };   // far: in questa partita non ci si arriva (quasi mai)
  };
  // prima del 1950 l'Elicottero è un Aereo (nome e disegno)
  DM.planeEra = G => { const now = DM.gameMonths(G); return now !== null && now < monthsOf(1950, 1); };
  // all'inizio di ogni giro: le notizie delle invenzioni arrivate
  DM.inventNews = function (G) {
    const now = DM.gameMonths(G);
    if (now === null || G.round < 2) return '';
    const before = now - 3;
    let msg = '';
    DM.INVENTIONS.forEach(v => { const at = monthsOf(v[0], v[1]); if (DM.isOld && DM.isOld() && !v[2].some(k => DM.COST[k])) return;   // nelle epoche mine, aerei e Carrarmati non esistono
      if (at > before && at <= now) msg += ' ' + DM.addNews(G, v[3], DM.dateText(at).replace(/^./, c => c.toUpperCase()) + ': ' + v[4]); });
    const S = DM.scenarioById(G.scen);   // le notizie della storia vera dello scenario (Annibale sulle Alpi…)
    if (S && S.news) S.news.forEach(v => { const at = monthsOf(v[0], v[1]); if (at > before && at <= now) msg += ' ' + DM.addNews(G, v[2], DM.dateText(at).replace(/^./, c => c.toUpperCase()) + ': ' + v[3]); });
    return msg;
  };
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

  // come DM.claim, ma solo vicinissimo: i paesi neutrali accanto (il Belgio vicino a Lilla, la Svizzera…) restano di nessuno
  function claimNear(G, o, x, y) {
    const TR = DM.TR, w = DM.W * TR, h = DM.H * TR, r = .6 * TR, a = x * TR, b = y * TR;
    for (let j = Math.max(0, Math.floor(b - r)); j <= Math.min(h - 1, Math.ceil(b + r)); j++) for (let i = Math.max(0, Math.floor(a - r)); i <= Math.min(w - 1, Math.ceil(a + r)); i++) {
      const k = j * w + i;
      if (G.terr[k] >= 0 || (i + .5 - a) ** 2 + (j + .5 - b) ** 2 > r * r || DM.NO_CLAIM.includes(DM.bAt(G, (i + .5) / TR, (j + .5) / TR))) continue;
      G.terr[k] = o;
    }
  }
  // Crea la partita dello scenario id. human: lo stato scelto (-1 = tutti bot; o un elenco: gli stati delle persone);
  // le carte obiettivo: ogni stato pesca la sua (pick(o, n): quale carta, per le prove)
  DM.dealGoals = function (G, S, pick) {
    G.goals = S.sides.map((sd, o) => {
      const deck = S.goals[o] || [], i = pick ? pick(o, deck.length) : Math.floor(Math.random() * deck.length);
      const c = Object.assign({ i }, deck[i]);
      if (c.c) c.ids = c.c.map(n => (G.sites.find(z => z.name === n && !z.par) || {}).id).filter(Boolean);
      if (c.hold) c.ids = G.sites.filter(z => z.o === o && (z.k === 'cap' || z.k === 'citta')).map(z => z.id);
      if (c.ids) c.pts = c.ids.map(k => { const z = DM.siteById(G, k); return [+z.x.toFixed(2), +z.y.toFixed(2)]; });
      return c;
    });
    G.kills = S.sides.map(() => 0);
  };
  // lvl: il livello dei bot; opts.goals: con gli obiettivi segreti; opts.mcards: con le carte della montagna; opts.pick(o, n): quale carta (per le prove).
  DM.newScenario = function (id, human, lvl, opts) {
    opts = opts || {};
    const people = Array.isArray(human) ? human : [human];
    const S = DM.scenarioById(id), D = DM.SCEN_DATA[id];
    if (!S || !D) throw new Error('Scenario sconosciuto.');
    const era = S.era || '';   // gli scenari con un'epoca si giocano sempre con le sue truppe
    const G = DM.newGame(Object.assign({ scen: id, gen: 5 }, era ? { mode: era } : {}, D.sz ? { sz: D.sz } : {}), S.seed), P = proj(D.view), n = S.sides.length;   // sz: la mappa più grande (90 × 63…)
    DM.setPlayers(G, n);
    G.scen = id;
    G.cols = S.sides.map(s => s.col);
    G.al = S.teams.slice();
    if (S.neutral) { G.neutral = S.neutral.slice(); G.war = []; }
    for (let o = 0; o < n; o++) {
      if (!people.includes(o)) DM.setBot(G, o, lvl || 'normale');
      G.names[o] = S.sides[o].name;
      G.players[o] = { kit: null, sold: '', out: false, noCap: false, dice: 0,
        res: Object.assign({ S: 0, C: 1, N: 0, E: 0, acc: 1, citta: 0, min: 1, porto: 0, aer: 0, col: 0, ponte1: 0, ponte2: 0 }, S.sides[o].res, era && S.sides[o].era ? S.sides[o].era.res : {}) };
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
    // navi e sottomarini: solo in un mare che porta da qualche parte (almeno ~12 cm² collegati), non in una pozza tra le coste
    const SEA_C = 1 / DM.TR, SW = Math.round(DM.W * DM.TR), SH = Math.round(DM.H * DM.TR), seaArea = new Map();
    const openSea = (t, x, y) => {
      const st = Math.floor(y / SEA_C) * SW + Math.floor(x / SEA_C), key = t + ':' + st;
      if (!seaArea.has(key)) {
        const okc = k => DM.canStand(G, t, (k % SW + .5) * SEA_C, (Math.floor(k / SW) + .5) * SEA_C);
        const vis = new Set([st]), q = [st];
        while (q.length && vis.size < 200) {
          const k = q.pop(), i = k % SW, j = Math.floor(k / SW);
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + a, nj = j + b, n = nj * SW + ni; if (ni < 0 || nj < 0 || ni >= SW || nj >= SH || vis.has(n) || !okc(n)) continue; vis.add(n); q.push(n); }
        }
        seaArea.set(key, vis.size >= 200);
      }
      return seaArea.get(key);
    };
    const waterOk = (x, y) => DM.bAt(G, x, y) === 'S';
    // l'acqua entro 0,2 cm (come per costruire un Porto dentro una città)
    const shore = (x, y) => { for (const r of [.05, .1, .15, .2]) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (DM.bAt(G, px, py) === 'S') return [px, py]; } return null; };
    S.sides.forEach((sd, o) => {
      // edifici
      sd.cities.forEach(([name, lo, la, k0]) => {
        const k = (k0 || 'citta').split(':')[0].split('+')[0], mt = (k0 || '').split(':')[1], inPort = /\+porto$/.test(k0 || '');
        const p = near(P.x(lo), P.y(la), k === 'porto' ? waterOk : inPort ? (x, y) => landOk(x, y) && !!shore(x, y) : landOk, 2.5);
        if (!p) return;
        const s = DM.addSite(G, o, k, p[0], p[1], Object.assign({ name, pre: 1 }, mt ? { mt } : {}));   // pre: c'era già (non conta per i trofei)
        if (inPort) { const w = shore(p[0], p[1]); DM.addSite(G, o, 'porto', w[0], w[1], { par: s.id, pre: 1 }); }   // il Porto dentro la città
        if (k === 'cap') {
          s.inv.mon = sd.money; Object.assign(s.inv.mat, sd.mat, era && sd.era ? sd.era.mat : {});
          if (DM.invented(G, 'aer')) DM.addSite(G, o, 'aer', p[0], p[1], { par: s.id });   // l'Aeroporto nella Capitale (come all'inizio delle altre partite), se c'erano già gli aerei
        } else if (k === 'citta') s.inv.mon = 20000;
        else if (k === 'min') s.inv.mat[mt] = DM.QTY[mt];
        if (k !== 'min') claimNear(G, o, p[0], p[1]);   // la terra proprio intorno (solo quella di nessuno: Gibilterra, le isole…)
      });
      // truppe: insieme in un esercito (o una flotta), se possono
      (era && sd.era && sd.era.units ? sd.units.concat(sd.era.units) : sd.units).forEach(([t, k, lo, la]) => {
        const T = DM.TROOPS[t], ok = (x, y) => DM.canStand(G, t, x, y, o) && (T.kind !== 'air' || landOk(x, y)) && (T.kind !== 'sea' || openSea(t, x, y));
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
    // ponti già fatti (il ponte di barche di Serse): di livello 2, come i ponti sul mare
    S.sides.forEach((sd, o) => (sd.bridges || []).forEach(([lo1, la1, lo2, la2]) => {
      const pl = DM.bridgePlan(G, P.x(lo1), P.y(la1), P.x(lo2), P.y(la2), 2);
      if (pl.err) return;
      const br = { o, x: (pl.a[0] + pl.b[0]) / 2, y: (pl.a[1] + pl.b[1]) / 2, x1: pl.a[0], y1: pl.a[1], x2: pl.b[0], y2: pl.b[1], lv: 2, hp: DM.BRIDGE_HP[2] };
      DM.bridgeId(G, br); G.bridges.push(br);
    }));
    // mura già costruite (le Lunghe Mura di Atene): una linea di punti [lon, lat, lon, lat, …], a pezzi da 1 cm al massimo
    G.walls = G.walls || [];
    S.sides.forEach((sd, o) => (sd.walls || []).forEach(line => {
      for (let k = 0; k + 3 < line.length; k += 2) {
        const x1 = P.x(line[k]), y1 = P.y(line[k + 1]), x2 = P.x(line[k + 2]), y2 = P.y(line[k + 3]), n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) - 1e-9));
        for (let i = 0; i < n; i++) {
          const w = { id: G.walls.length + 1, o, x1: x1 + (x2 - x1) * i / n, y1: y1 + (y2 - y1) * i / n, x2: x1 + (x2 - x1) * (i + 1) / n, y2: y1 + (y2 - y1) * (i + 1) / n, hp: DM.WALL.hp, mx: DM.WALL.hp, up: false };
          w.x = (w.x1 + w.x2) / 2; w.y = (w.y1 + w.y2) / 2;
          G.walls.push(w);
        }
      }
    }));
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
    if (opts.goals && S.goals) DM.dealGoals(G, S, opts.pick);   // ogni stato pesca la sua carta obiettivo
    if (opts.mcards && DM.scenAlps(id)) G.mcards = true;   // carte della montagna: chi entra in Alta montagna pesca una carta (js/classic.js)
    G.phase = 'play';
    return G;
  };

  // ---- obiettivi segreti ----
  const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
  DM.goalText = function (G, o) {
    const c = G.goals && G.goals[o];
    if (!c) return '';
    if (c.c) return 'Conquista ' + andList(c.c) + '.';
    if (c.kill) return 'Distruggi ' + c.kill + ' truppe nemiche.';
    if (c.hold) return 'Tieni la tua Capitale e tutte le tue città fino al giro ' + c.hold + '.';
    if (c.elim !== undefined) return 'Elimina ' + (G.names[c.elim] || '?') + '.';
    return '';
  };
  // a che punto è: { done, have, need, txt }
  DM.goalProgress = function (G, o) {
    const c = G.goals && G.goals[o];
    if (!c) return null;
    const ours = x => x === o || (DM.allied && DM.allied(G, o, x));
    // una città è "nostra" se è di o (o di un alleato); se è stata distrutta conta chi ha la terra dove stava
    const held = (k, i) => { const z = DM.siteById(G, k); return z ? ours(z.o) : ours(DM.terrAt(G, c.pts[i][0], c.pts[i][1])); };
    if (c.c) { const n = c.ids.filter(held).length; return { done: n === c.ids.length, have: n, need: c.ids.length, txt: n + ' su ' + c.ids.length + ' conquistat' + (c.ids.length === 1 ? 'a' : 'e') }; }
    if (c.kill) { const n = (G.kills && G.kills[o]) || 0; return { done: n >= c.kill, have: Math.min(n, c.kill), need: c.kill, txt: Math.min(n, c.kill) + ' su ' + c.kill + ' truppe' }; }
    if (c.hold) {
      const ok = c.ids.every(held), left = Math.max(0, c.hold - G.round);
      return { done: ok && G.round >= c.hold, have: Math.min(G.round, c.hold), need: c.hold, txt: (ok ? 'Le hai tutte' : 'Ne hai perse: riprendile') + ' · ' + (left ? 'mancano ' + left + (left === 1 ? ' giro' : ' giri') : 'ultimo giro') };
    }
    if (c.elim !== undefined) { const out = !!(G.players[c.elim] && G.players[c.elim].out); return { done: out, have: out ? 1 : 0, need: 1, txt: out ? 'Eliminato' : 'Ancora in gioco' }; }
    return null;
  };
  // a fine turno: chi ha completato il suo obiettivo vince, con tutta la sua alleanza
  DM.goalCheck = function (G) {
    if (G.phase !== 'play') return '';
    // restano solo alleati (e i neutrali in pace): vince l'alleanza, senza chiederlo ai bot
    const left = G.players.map((q, i) => i).filter(i => !G.players[i].out && !(DM.isNeutral && DM.isNeutral(G, i) && !(G.war || []).some(w => w[0] === i)));
    if (G.scen && left.length && left.every(i => i === left[0] || (DM.allied && DM.allied(G, left[0], i)))) {
      if (left.length > 1) G.winners = left;
      DM.endGame(G, left[0]);
      return DM.addNews(G, '🏆', left.length > 1 ? 'Vince l’alleanza: ' + andList(left.map(x => G.names[x])) + '!' : 'Vince ' + G.names[left[0]] + '!');
    }
    if (!G.goals) return '';
    const order = G.players.map((q, i) => (G.p + i) % G.np);
    for (const o of order) {
      if (G.players[o].out) continue;
      const pr = DM.goalProgress(G, o);
      if (!pr || !pr.done) continue;
      const team = [o].concat(DM.allies ? DM.allies(G, o) : []).sort((a, b) => a - b);
      if (team.length > 1) G.winners = team;
      DM.endGame(G, o);
      return DM.addNews(G, '🎯', G.names[o] + ' ha completato il suo obiettivo segreto: «' + DM.goalText(G, o) + '» ' +
        (team.length > 1 ? 'Vince l’alleanza: ' + andList(team.map(x => G.names[x])) + '!' : 'Vince ' + G.names[o] + '!'));
    }
    return '';
  };
  // truppe nemiche distrutte (per gli obiettivi): le conta chi è di turno
  DM.countKills = function (G, dead) {
    if (!G.kills || !dead.length) return;
    const n = dead.filter(u => u.o !== G.p && !(DM.allied && DM.allied(G, G.p, u.o))).length;
    G.kills[G.p] = (G.kills[G.p] || 0) + n;
  };
})(globalThis.DM = globalThis.DM || {});
