// Carica i file delle regole (senza DOM) come nel browser, in ordine, e restituisce DM.
const path = require('path');
const FILES = ['data', 'classic', 'zombie', 'antica', 'medioevo', 'polvere', 'map', 'mappa7', 'secret-data', 'secret', 'scenario-data', 'trophies', 'profile', 'game', 'territory', 'alliance', 'troops', 'combat', 'economy', 'buildings', 'transport', 'turn', 'battle', 'siege', 'historic', 'save', 'rules', 'bot', 'scenario', 'story', 'zoom', 'regni', 'forma', 'mare', 'truppe', 'citta', 'assedio', 'contenti', 'rivolta', 'eventi', 'cultura', 'lingue', 'coloni', 'religioni', 'pace', 'botallea', 'botregni', 'botpopolo', 'botnavi', 'botassedio', 'governo', 'dinastie', 'personaggi', 'notizie', 'classifiche'];
module.exports = function load() {
  for (const f of FILES) require(path.join(__dirname, '..', 'js', f + '.js'));
  return globalThis.DM;
};
module.exports.FILES = FILES;
