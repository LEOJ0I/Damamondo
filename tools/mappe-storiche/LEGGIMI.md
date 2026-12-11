# Mappe storiche della Macchina del tempo

Questi script fanno la terra e i confini degli scenari storici in `js/scenario-data.js`. Non vanno nel gioco.

- La terra viene dai contorni di Natural Earth (pubblico dominio), con i pacchetti `world-atlas` e `topojson-client`.
  Installali in una cartella a parte (`npm install world-atlas topojson-client`) e lancia lo script da lì.
- I confini storici non si tagliano con linee dritte di longitudine e latitudine: si scrivono come linee di punti
  (`hist.js`: `inP`, `lineAt`), seguendo fiumi, montagne e vecchi confini degli atlanti storici. L'onda dolce `wob`
  li rende naturali. Le isole si danno tutte intere a uno stato (`greek.js`: `island`).
- Uso: `node francia1429.js ../../js/scenario-data.js` (e lo stesso per `grecia480.js`, `grecia431.js`, `roma218.js`).
