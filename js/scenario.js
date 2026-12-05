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
        desc: 'Napoleone comanda mezza Europa, dall’Olanda a Roma e Napoli. Ha appena passato il Niemen con la Grande Armata: vuole Mosca. Ma in Spagna la guerra non finisce mai.',
        cities: [['Parigi', 2.35, 48.86, 'cap'], ['Lione', 4.84, 45.76], ['Marsiglia', 5.37, 43.3], ['Bordeaux', -.58, 44.84], ['Brest', -4.49, 48.39, 'porto'], ['Tolone', 5.93, 43.12, 'porto'],
          ['Anversa', 4.4, 51.22, 'porto'], ['Amsterdam', 4.9, 52.37], ['Amburgo', 10, 53.55], ['Lubecca', 10.69, 53.87], ['Colonia', 6.96, 50.94], ['Dresda', 13.74, 51.05], ['Monaco di Baviera', 11.58, 48.14],
          ['Milano', 9.19, 45.46], ['Venezia', 12.33, 45.44, 'porto'], ['Roma', 12.5, 41.9], ['Napoli', 14.27, 40.85, 'porto'], ['Lubiana', 14.5, 46.05],
          ['Madrid', -3.7, 40.42], ['Barcellona', 2.17, 41.39], ['Valencia', -.38, 39.47], ['Siviglia', -5.98, 37.39], ['Lorena', 6.1, 49.2, 'min:ferro']],
        units: [['S', 20, 22.5, 54.3], ['S', 10, 22.4, 53.2], ['S', 10, -3.7, 40.6], ['S', 6, -5.6, 40.9], ['S', 4, 2.2, 41.6], ['N', 4, 6.0, 42.8], ['N', 3, -5.2, 48.2]]
      },
      {
        name: 'Ducato di Varsavia', col: '#c0457a', money: 120000, mat: { ferro: 1000, rame: 10, piombo: 10 }, res: { S: 6 },
        desc: 'La Polonia rinata grazie a Napoleone. I suoi soldati marciano con la Grande Armata, sperando di riprendersi le terre polacche dalla Russia.',
        cities: [['Varsavia', 21, 52.23, 'cap'], ['Posen', 16.93, 52.41], ['Cracovia', 19.94, 50.06], ['Lublino', 22.57, 51.25], ['Thorn', 18.6, 53.01]],
        units: [['S', 8, 22.5, 52.3], ['S', 3, 20.8, 52.4]]
      },
      {
        name: 'Austria', col: '#e0b030', money: 250000, mat: { ferro: 2500, carbone: 20, rame: 20, piombo: 20 }, res: { S: 8 },
        desc: 'Sconfitta tre volte da Napoleone, ora è sua alleata per forza: l’imperatore d’Austria è il suocero di Napoleone. Manda un esercito in Galizia, ma senza troppa voglia.',
        cities: [['Vienna', 16.37, 48.21, 'cap'], ['Praga', 14.42, 50.08], ['Budapest', 19.04, 47.5], ['Leopoli', 24.03, 49.84], ['Zagabria', 15.98, 45.81], ['Cluj', 23.6, 46.77], ['Brno', 16.61, 49.2]],
        units: [['S', 6, 23.8, 50.2], ['S', 6, 16.6, 48.0]]
      },
      {
        name: 'Prussia', col: '#4a4f5c', money: 150000, mat: { ferro: 1500, carbone: 10, rame: 10, piombo: 10 }, res: { S: 6 },
        desc: 'Ha perso metà delle sue terre contro Napoleone e deve dargli soldati. Il suo esercito marcia verso Riga, ma in segreto spera nella rivincita.',
        cities: [['Berlino', 13.4, 52.5, 'cap'], ['Königsberg', 20.5, 54.7], ['Danzica', 18.65, 54.35, 'porto'], ['Stettino', 14.55, 53.43, 'porto'], ['Breslavia', 17.04, 51.11], ['Memel', 21.13, 55.7]],
        units: [['S', 8, 21.6, 54.9], ['S', 3, 13.6, 52.4], ['N', 2, 19.2, 55.0]]
      },
      {
        name: 'Impero russo', col: '#d98c1f', money: 400000, mat: { ferro: 5000, carbone: 30, rame: 30, piombo: 30 }, res: { S: 20, N: 1 },
        desc: 'Lo Zar Alessandro ha tre eserciti sul confine, più piccoli della Grande Armata. Il suo piano: ritirarsi, bruciare tutto e aspettare l’inverno.',
        cities: [['San Pietroburgo', 30.3, 59.94, 'cap'], ['Mosca', 37.62, 55.75], ['Vilna', 25.28, 54.69], ['Minsk', 27.56, 53.9], ['Smolensk', 32.05, 54.78], ['Riga', 24.1, 56.95], ['Helsinki', 24.94, 60.17, 'porto'],
          ['Kiev', 30.52, 50.45], ['Odessa', 30.73, 46.48], ['Sebastopoli', 33.52, 44.6, 'porto'], ['Borodino', 35.82, 55.52], ['Tula', 37.62, 54.2, 'min:ferro']],
        units: [['S', 14, 25.3, 54.8], ['S', 8, 25.8, 53.2], ['S', 6, 24.8, 51.3], ['S', 8, 36.5, 55.6], ['N', 3, 28.5, 59.9], ['N', 3, 33.3, 44]]
      },
      {
        name: 'Regno Unito', col: '#c0392b', money: 450000, mat: { ferro: 4000, carbone: 50, rame: 30, piombo: 30 }, res: { S: 6, N: 4 },
        desc: 'Padrona dei mari dopo Trafalgar. Il suo esercito, guidato da Wellington, combatte in Spagna insieme a Spagnoli e Portoghesi.',
        cities: [['Londra', -.13, 51.5, 'cap'], ['Portsmouth', -1.09, 50.8, 'porto'], ['Plymouth', -4.14, 50.37, 'porto'], ['Manchester', -2.24, 53.48], ['Glasgow', -4.25, 55.86], ['Dublino', -6.26, 53.35],
          ['Gibilterra', -5.35, 36.14, 'porto'], ['Malta', 14.45, 35.9, 'porto'], ['Palermo', 13.36, 38.12], ['Galles', -3.4, 51.75, 'min:carbone']],
        units: [['S', 10, -6.9, 40.7], ['N', 6, -3.2, 49.8], ['N', 4, 4.5, 41.0], ['N', 3, 11.6, 57.0], ['S', 4, 14.0, 37.5]]
      },
      {
        name: 'Spagna e Portogallo', col: '#d4b106', money: 120000, mat: { ferro: 1000, rame: 20, piombo: 10 }, res: { S: 6 },
        desc: 'Mezza Spagna è occupata dai Francesi, ma il governo resiste a Cadice e i guerriglieri non danno tregua. Il Portogallo è libero, con gli Inglesi.',
        cities: [['Cadice', -6.29, 36.53, 'cap'], ['Lisbona', -9.14, 38.72, 'porto'], ['Oporto', -8.61, 41.15], ['La Coruña', -8.41, 43.36, 'porto'], ['Ciudad Rodrigo', -6.53, 40.6], ['Badajoz', -6.97, 38.88], ['Palma', 2.65, 39.57]],
        units: [['S', 6, -8.0, 42.6], ['S', 4, -6.0, 36.7], ['S', 4, -8.4, 40.2]]
      },
      {
        name: 'Svezia', col: '#16a2b8', money: 120000, mat: { ferro: 2000, rame: 20, piombo: 10 }, res: { S: 5, N: 1 },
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
    intro: 'L’11 maggio 1860 due vecchi piroscafi, il Piemonte e il Lombardo, arrivano a Marsala: a bordo ci sono Giuseppe Garibaldi e mille volontari con la camicia rossa. Vogliono liberare la Sicilia e il Sud dai Borbone e fare l’Italia unita.',
    fact: 'I Mille erano in realtà 1.089 (più una donna, Rosalie Montmasson). Partirono da Quarto, vicino a Genova, e in pochi mesi conquistarono tutto il Regno delle Due Sicilie.',
    teams: [1, 1, 2, 2, 0, 0],
    neutral: [4, 5],
    goals: [
      [{ c: ['Palermo', 'Messina'] }, { c: ['Napoli'] }, { c: ['Roma'] }, { kill: 40 }, { elim: 2 }],
      [{ c: ['Ancona', 'Perugia'] }, { c: ['Napoli'] }, { c: ['Roma'] }, { c: ['Venezia'] }, { hold: 20 }, { kill: 40 }],
      [{ c: ['Marsala'] }, { c: ['Firenze'] }, { c: ['Cagliari'] }, { hold: 20 }, { elim: 0 }, { kill: 40 }],
      [{ c: ['Bologna'] }, { c: ['Firenze'] }, { hold: 8 }, { kill: 20 }],
      [{ c: ['Milano'] }, { c: ['Bologna'] }, { hold: 14 }, { kill: 30 }],
      [{ c: ['Torino', 'Genova'] }, { c: ['Cagliari'] }, { hold: 10 }, { kill: 30 }]
    ],
    sides: [
      {
        name: 'Garibaldini', col: '#d63a2f', money: 60000, mat: { ferro: 500, rame: 5, piombo: 10 }, res: { S: 4 },
        desc: 'Mille volontari con la camicia rossa e due navi. Sono pochi, ma Garibaldi è il generale più amato d’Europa: devono prendersi la Sicilia città per città.',
        cities: [['Marsala', 12.44, 37.8, 'cap'], ['Porto di Marsala', 12.42, 37.78, 'porto']],
        units: [['S', 10, 12.55, 37.85], ['N', 2, 12.25, 37.85]]
      },
      {
        name: 'Regno di Sardegna', col: '#2f6fc4', money: 300000, mat: { ferro: 3000, carbone: 20, rame: 20, piombo: 20 }, res: { S: 10, N: 2 },
        desc: 'Il re Vittorio Emanuele II e il conte di Cavour si sono appena presi la Lombardia, l’Emilia, la Romagna e la Toscana. È il più forte, ma deve stare attento all’Austria.',
        cities: [['Torino', 7.69, 45.07, 'cap'], ['Genova', 8.93, 44.41, 'porto'], ['Milano', 9.19, 45.46], ['Brescia', 10.22, 45.54], ['Parma', 10.33, 44.8], ['Modena', 10.93, 44.65],
          ['Bologna', 11.34, 44.49], ['Ferrara', 11.62, 44.84], ['Rimini', 12.57, 44.06], ['Firenze', 11.25, 43.77], ['Livorno', 10.31, 43.55, 'porto'], ['Siena', 11.33, 43.32],
          ['Cagliari', 9.11, 39.22, 'porto'], ['Sassari', 8.56, 40.73], ['Iglesias', 8.54, 39.31, 'min:piombo'], ['Isola d’Elba', 10.3, 42.78, 'min:ferro']],
        units: [['S', 8, 12.3, 43.95], ['S', 6, 7.9, 45.0], ['S', 4, 10.2, 45.3], ['S', 4, 11.6, 43.5], ['N', 4, 8.9, 44.15]]
      },
      {
        name: 'Regno delle Due Sicilie', col: '#b5651d', money: 280000, mat: { ferro: 2500, carbone: 10, rame: 20, piombo: 20 }, res: { S: 12, N: 2 },
        desc: 'Il regno più grande d’Italia, da Napoli alla Sicilia, con tanti soldati e una bella flotta. Ma il re Francesco II è giovane e i suoi generali sono lenti.',
        cities: [['Napoli', 14.27, 40.85, 'cap'], ['Palermo', 13.36, 38.12], ['Messina', 15.55, 38.19, 'porto'], ['Catania', 15.09, 37.5], ['Siracusa', 15.29, 37.07, 'porto'],
          ['Calatafimi', 12.86, 37.92], ['Reggio Calabria', 15.65, 38.11], ['Salerno', 14.77, 40.68], ['Gaeta', 13.57, 41.21, 'porto'], ['Bari', 16.87, 41.12], ['Taranto', 17.24, 40.47, 'porto'],
          ['Foggia', 15.55, 41.46], ['L’Aquila', 13.4, 42.35], ['Pescara', 14.21, 42.46], ['Cosenza', 16.25, 39.3], ['Mongiana', 16.33, 38.52, 'min:ferro']],
        units: [['S', 10, 13.3, 37.95], ['S', 6, 15.45, 38.1], ['S', 10, 14.4, 41.0], ['S', 6, 13.8, 41.5], ['S', 4, 16.2, 39.0], ['N', 5, 13.2, 38.4], ['N', 3, 14.1, 40.6]]
      },
      {
        name: 'Stato Pontificio', col: '#e9c440', money: 120000, mat: { ferro: 1000, rame: 10, piombo: 10 }, res: { S: 5 },
        desc: 'Il Papa Pio IX regna ancora su Lazio, Umbria e Marche. È piccolo e stretto tra tutti, ma a Roma lo proteggono i soldati francesi.',
        cities: [['Roma', 12.5, 41.9, 'cap'], ['Civitavecchia', 11.8, 42.09, 'porto'], ['Ancona', 13.52, 43.62, 'porto'], ['Perugia', 12.39, 43.11], ['Viterbo', 12.1, 42.42], ['Spoleto', 12.74, 42.73], ['Macerata', 13.45, 43.3]],
        units: [['S', 6, 12.6, 41.95], ['S', 4, 13.35, 43.5], ['S', 3, 12.45, 43.05]]
      },
      {
        name: 'Impero d’Austria', col: '#5b6170', money: 300000, mat: { ferro: 3000, carbone: 30, rame: 20, piombo: 20 }, res: { S: 10, N: 2 },
        desc: 'Ha perso la Lombardia l’anno scorso, ma tiene il Veneto con le fortezze del Quadrilatero. Per ora non si muove: chi la attacca se la trova contro.',
        cities: [['Venezia', 12.33, 45.44, 'cap'], ['Verona', 10.99, 45.44], ['Mantova', 10.79, 45.16], ['Padova', 11.88, 45.41], ['Vicenza', 11.55, 45.55], ['Treviso', 12.24, 45.67], ['Udine', 13.23, 46.06], ['Trento', 11.12, 46.07],
          ['Trieste', 13.77, 45.65, 'porto'], ['Pola', 13.85, 44.87, 'porto'], ['Lubiana', 14.5, 46.05], ['Zagabria', 15.98, 45.81], ['Graz', 15.44, 47.07], ['Spalato', 16.44, 43.51, 'porto'], ['Stiria', 15.1, 47.2, 'min:carbone']],
        units: [['S', 10, 11.1, 45.35], ['S', 6, 10.9, 45.1], ['S', 4, 12.2, 45.5], ['N', 4, 13.0, 44.9]]
      },
      {
        name: 'Francia', col: '#7a5cc4', money: 300000, mat: { ferro: 3000, carbone: 20, rame: 20, piombo: 20 }, res: { S: 8, N: 2 },
        desc: 'L’imperatore Napoleone III ha appena avuto Nizza e la Savoia per aver aiutato il Piemonte, e i suoi soldati stanno a Roma a difesa del Papa. È neutrale.',
        cities: [['Nizza', 7.27, 43.7, 'cap'], ['Chambéry', 5.92, 45.57], ['Marsiglia', 5.37, 43.3], ['Tolone', 5.93, 43.12, 'porto'], ['Lione', 4.84, 45.76], ['Grenoble', 5.72, 45.19], ['Ajaccio', 8.74, 41.92, 'porto'], ['Bastia', 9.45, 42.7], ['Algeri', 3.06, 36.75]],
        units: [['S', 6, 7.0, 43.9], ['S', 4, 12.4, 41.85], ['S', 4, 5.9, 45.4], ['N', 4, 6.1, 42.9]]
      }
    ]
  };
  DM.SCENARIOS = [EUROPA_1812, ITALIA_1860, EUROPA_1914, EUROPA_1941, EUROPA_1944];   // in ordine di data
  // Macchina del tempo: le regole di Damamondo, ma la guerra è già cominciata: 8 mosse e 8 spari fin dal primo giro
  if (DM.MODE_TABLES) DM.MODE_TABLES.tempo = { T: DM.MODE_TABLES.normale.T, S: { moveLimit: r => Math.max(8, DM.MODE_TABLES.normale.S.moveLimit(r)), shotLimit: r => Math.max(8, DM.MODE_TABLES.normale.S.shotLimit(r)) } };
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
  // lvl: il livello dei bot; opts.goals: con gli obiettivi segreti; opts.pick(o, n): quale carta (per le prove).
  DM.newScenario = function (id, human, lvl, opts) {
    opts = opts || {};
    const people = Array.isArray(human) ? human : [human];
    const S = DM.scenarioById(id), D = DM.SCEN_DATA[id];
    if (!S || !D) throw new Error('Scenario sconosciuto.');
    const G = DM.newGame({ scen: id, gen: 5 }, S.seed), P = proj(D.view), n = S.sides.length;
    DM.setPlayers(G, n);
    G.scen = id;
    G.cols = S.sides.map(s => s.col);
    G.al = S.teams.slice();
    if (S.neutral) { G.neutral = S.neutral.slice(); G.war = []; }
    for (let o = 0; o < n; o++) {
      if (!people.includes(o)) DM.setBot(G, o, lvl || 'normale');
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
        if (k !== 'min') claimNear(G, o, p[0], p[1]);   // la terra proprio intorno (solo quella di nessuno: Gibilterra, le isole…)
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
    if (opts.goals && S.goals) {   // ogni stato pesca la sua carta obiettivo
      G.goals = S.sides.map((sd, o) => {
        const deck = S.goals[o] || [], i = opts.pick ? opts.pick(o, deck.length) : Math.floor(Math.random() * deck.length);
        const c = Object.assign({ i }, deck[i]);
        if (c.c) c.ids = c.c.map(n => (G.sites.find(z => z.name === n && !z.par) || {}).id).filter(Boolean);
        if (c.hold) c.ids = G.sites.filter(z => z.o === o && (z.k === 'cap' || z.k === 'citta')).map(z => z.id);
        if (c.ids) c.pts = c.ids.map(k => { const z = DM.siteById(G, k); return [+z.x.toFixed(2), +z.y.toFixed(2)]; });
        return c;
      });
      G.kills = S.sides.map(() => 0);
    }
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
