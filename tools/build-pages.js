// Damamondo – crea le pagine statiche dalle regole del gioco:
//   regole.html   il regolamento completo, leggibile da persone, motori di ricerca e AI (senza far partire il gioco)
//   llms.txt      presentazione breve per le AI (formato llmstxt.org)
//   llms-full.txt tutte le regole in testo semplice
// Avvio: npm run pagine   (da rifare quando cambiano le regole: la prova tests/pages.test.js controlla che siano aggiornate)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://leoj0i.github.io/Damamondo/';

function loadDM() {
  for (const f of ['data', 'classic', 'map', 'game', 'territory', 'troops', 'combat', 'economy', 'buildings', 'transport', 'turn', 'save', 'rules',
    'antica', 'medioevo', 'polvere', 'zombie', 'scenario-data', 'scenario', 'bot']) {
    require(path.join(ROOT, 'js', f + '.js'));
  }
  globalThis.DM.setMode('normale');
  return globalThis.DM;
}

const INTRO = 'Damamondo è un gioco di strategia da tavolo per 2 o più giocatori ' +
  'che si gioca su carta (4 fogli A4 con righello, dadi e perline) oppure sul telefono: a turni sullo stesso dispositivo, online con gli amici (con il codice di una stanza), anche contro avversari guidati dal computer (bot, in tre livelli). ' +
  'Ogni giocatore guida un popolo: costruisce città, porti e miniere, vende i minerali al Banco, addestra Soldati, Navi, ' +
  'Elicotteri e Carrarmati e conquista territori su una mappa di 60 × 42 cm con biomi, fiumi e vulcani.';
const FACTS = 'Non si gioca a caselle: la mappa ha biomi con confini morbidi, le truppe si muovono liberamente e le distanze si misurano in centimetri con il righello. ' +
  'I quadretti da 1 cm sono solo un aiuto per misurare (nel gioco si attivano da Visualizza). ' +
  'Il Banco serve solo a vendere i minerali in cambio di soldi; truppe, edifici, bombe e pozioni si comprano dentro i propri edifici (Capitale, Città, Accampamenti). ' +
  'Le truppe si curano con le pozioni, non al Banco. ' +
  'Damamondo è nato a scuola: l\'autore disegnava a mano, su fogli bianchi, la mappa e i quadretti per misurare; poi è diventato questo gioco nel browser.';
const NOT = 'Damamondo non è il gioco della campana (o "mondo"), non è la dama e non ha niente a che fare con i mobili "Dama" di Mondo Convenienza: è un nome proprio inventato per questo gioco.';

// HTML del regolamento → testo semplice (titoli, elenchi, tabelle con " | ")
function htmlToText(html) {
  return html
    .replace(/<nav class="toc">[\s\S]*?<\/nav>/, '')
    .replace(/<h3>(.*?)<\/h3>/g, '\n\n## $1\n')
    .replace(/<h4>(.*?)<\/h4>/g, '\n\n### $1\n')
    .replace(/<div class="box[^"]*"><b>(.*?)<\/b>/g, '\n\n$1: ').replace(/<tr>/g, '\n').replace(/<\/t[hd]><t[hd]>/g, ' | ')
    .replace(/<li>/g, '\n- ')
    .replace(/<p[^>]*>/g, '\n\n').replace(/<br>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n')
    .trim();
}

// le modalità, con le truppe prese dalle tabelle del gioco
function modes(DM) {
  const troops = m => { DM.setMode(m); const t = DM.TROOP_KEYS.split('').map(k => DM.TROOPS[k].name); return t.join(', '); };
  const names = m => { DM.setMode(m); return [DM.NAMES.cap, DM.NAMES.bomba, DM.NAMES.superbomba]; };
  const lines = [
    `Damamondo, la modalità normale (quella principale, nel mondo moderno, con miniere, minerali e Banco): ${DM.TROOP_KEYS.length} truppe (${troops('normale')}).`,
    `🏛️ Antichità: ${troops('antica')}; la Bomba diventa ${names('antica')[1]}, la Superbomba ${names('antica')[2]}; c'è il legno.`,
    `🏰 Medioevo, con la magia: ${troops('medioevo')}; la Capitale è il ${names('medioevo')[0]}; il Cavaliere ha l'armatura.`,
    `💥 Polvere da sparo (1600–1850): ${troops('polvere')}; la Capitale è la ${names('polvere')[0]}; ci sono 5 tesori da trovare.`,
    `🧟 Zombie: da soli contro ondate di ${(DM.setMode('zombie'), Object.values(DM.ZOMBIES).map(z => z.name).join(', '))}; ogni 10 ondate arriva il Boss.`,
    `⏳ Macchina del tempo: ${DM.SCENARIOS.length} scenari che cominciano in un posto e in un giorno veri, con gli stati già al loro posto (${DM.SCENARIOS.map(s => s.name).join('; ')}). Si sceglie uno stato, gli altri sono bot.`,
    'Classico (Damamondo Classico): una modalità a parte, da non confondere con la modalità normale. È Damamondo com\'era all\'inizio e si sblocca trovando la mappa originale. ' +
      'Non ci sono miniere, minerali, Banco, bacche, Coltivazioni, Aeroporti, strade e Carri; i soldi ci sono ma arrivano solo dalla rendita (la Capitale 20.000 e ogni Città 10.000, ogni 10 giri). ' +
      'Un solo kit, uguale per tutti (la Capitale, 30.000 soldi, 2 Soldati, 10 Porti, 5 pezzi di ponte); 5 truppe (Soldato, Nave, Elicottero, Carrarmato, Sottomarino); solo 5 biomi (Pianura, Mare, Fiumi e laghi, Montagna, Alta montagna), niente vulcani. ' +
      'Le sue regole sono nel capitolo «Modalità Damamondo Classico» delle regole complete.'
  ];
  DM.setMode('normale');
  return lines;
}

function build() {
  const DM = loadDM();
  const rules = DM.rulesHTML();
  const desc = 'Regole complete di Damamondo, gioco di strategia da tavolo: kit di partenza, truppe, eserciti, trasporto, città, edifici, miniere, Banco, territori, biomi, bacche e pozioni.';
  const regole = `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Regole di Damamondo – gioco di strategia da tavolo</title>
  <meta name="description" content="${desc}">
  <link rel="canonical" href="${SITE}regole.html">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Damamondo">
  <meta property="og:title" content="Regole di Damamondo">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${SITE}regole.html">
  <meta property="og:image" content="${SITE}anteprima.png">
  <link rel="stylesheet" href="css/style.css">
  <style>
    body { display: block; max-width: 820px; margin: 0 auto; padding: 16px; }
    .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
    .top a.play { background: var(--ac); color: #111; font-weight: 700; padding: 12px 18px; border-radius: 12px; text-decoration: none; }
    h1 { margin: 6px 0; font-size: 30px; }
    .intro { font-size: 17px; }
    .note { opacity: .85; }
    @media print { .top a.play { display: none; } .tw { overflow: visible; } }
  </style>
  <script type="application/ld+json">
  ${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Game', name: 'Damamondo', url: SITE, description: INTRO, inLanguage: 'it', numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 2 } })}
  </script>
</head>
<body>
  <div class="top"><b>DAMAMONDO</b><span><a href="Damamondo_Regolamento.pdf">Regolamento in PDF</a> &nbsp; <a class="play" href="index.html">Gioca a Damamondo</a></span></div>
  <h1>Regole di Damamondo</h1>
  <p class="intro">${INTRO}</p>
  <p class="intro">${FACTS}</p>
  <p class="note">${NOT}</p>
  <div class="rules">
${rules}
  </div>
  <p><a href="index.html">← Torna al gioco</a></p>
</body>
</html>
`;
  const llms = `# Damamondo

> ${INTRO}

${FACTS}

${NOT}

Vince chi sconfigge tutti gli avversari: un giocatore è eliminato quando perde la Capitale e non ha una Città in cui trasferirla. In alternativa i giocatori possono accordarsi per una partita aperta, senza vincitore.

## Pagine

- [Gioca a Damamondo](${SITE}): il gioco nel browser, pensato per il telefono (menu: Gioca → Locale per giocare sullo stesso telefono, anche contro i bot; Gioca → Multiplayer per giocare online con gli amici; Gioca → Tutorial per imparare; Regole)
- [Regole complete](${SITE}regole.html): il regolamento ufficiale con tutte le tabelle
- [Regole in testo semplice](${SITE}llms-full.txt): lo stesso regolamento, in testo
- [Regolamento in PDF](${SITE}Damamondo_Regolamento.pdf): lo stesso regolamento, da stampare

## In breve (la modalità normale)

- Mappa di 60 × 42 cm (4 fogli A4), distanze in cm; biomi: ${['P', 'D', 'G', 'L', 'T', 'M', 'A', 'F', 'V', 'Z', 'H', 'I'].map(b => DM.BIOME_NAME[b]).join(', ')}.
- ${Object.keys(DM.KITS).length} kit di partenza: ${Object.values(DM.KITS).map(k => k.name).join(', ')}.
- ${DM.TROOP_KEYS.length} truppe: ${DM.TROOP_KEYS.split('').map(k => DM.TROOPS[k].name).join(', ')}; eserciti e flotte fino a 100 punti.
- Niente caselle: biomi con confini morbidi, movimento libero, distanze in cm (i quadretti sono solo un aiuto per misurare).
- Economia: soldi e materiali custoditi negli edifici, miniere con il dado (con il kit Maghi il minerale si sceglie), Carri per trasportare. Il Banco compra solo i minerali; tutto il resto si compra negli edifici.
- Armi e oggetti: Bombe, Superbombe, bacche e pozioni.
- Bot in tre livelli: ${Object.values(DM.BOT_LEVELS).join(', ')}.

## Modalità

${modes(DM).map(l => '- ' + l).join('\n')}

Quando si dice «Damamondo» senza altro si parla della modalità normale, non del Classico.

Nel 🧪 Laboratorio ci sono modalità ancora in prova, che possono cambiare: la Battaglia (due eserciti, senza città), l'Assedio (una città con le mura contro chi la attacca) e, nella Macchina del tempo, battaglie e assedi storici (le Termopili, Zama, Waterloo, Gerusalemme 1099, Costantinopoli 1453, Vienna 1683). Le loro regole non sono ancora nel regolamento.
`;
  // in fondo le regole delle altre modalità (come nel PDF; la Battaglia e l'Assedio del Laboratorio no)
  const extra = ['anticaRulesHTML', 'medioevoRulesHTML', 'polvereRulesHTML', 'zombieRulesHTML', 'classicRulesHTML']
    .map(f => htmlToText(DM[f]().replace(/ 🧪/g, ''))).join('\n\n');
  const full = `# Regole di Damamondo\n\n${INTRO}\n\n${FACTS}\n\n${NOT}\n\nFonte: ${SITE}regole.html\n\n${htmlToText(rules)}\n\n# Le altre modalità\n\n${extra}\n`;
  const pages = { 'regole.html': regole, 'llms.txt': llms, 'llms-full.txt': full };
  const sw = serviceWorker(pages);
  pages['sw.js'] = sw.text;
  // la versione del gioco (la stessa impronta del service worker): si legge nelle Impostazioni
  pages['js/version.js'] = `// Damamondo – la versione del gioco. File creato da tools/build-pages.js: non modificarlo a mano.\nglobalThis.DM = globalThis.DM || {};\nDM.VERSION = '${sw.version}';\n`;
  return pages;
}

// File che il telefono tiene in memoria per giocare senza internet
const OFFLINE = ['./', 'index.html', 'regole.html', 'manifest.webmanifest', 'css/style.css',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];
function offlineFiles() {
  const js = fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).sort().map(f => 'js/' + f);
  const posta = fs.readdirSync(path.join(ROOT, 'img', 'posta')).filter(f => f.endsWith('.jpg')).sort().map(f => 'img/posta/' + f);   // copertine della 📬 Posta
  return OFFLINE.concat(js, posta);
}
// Il service worker: prima prova internet (così gli aggiornamenti arrivano subito), senza internet usa la copia salvata.
// La versione è un'impronta dei file: cambia da sola quando cambia il gioco.
function serviceWorker(pages) {
  const files = offlineFiles();
  const hash = require('crypto').createHash('sha256');
  files.filter(f => f !== './' && f !== 'js/version.js').forEach(f => hash.update(f + '\n' + (pages[f] !== undefined ? pages[f] : fs.readFileSync(path.join(ROOT, f)))));   // (version.js no: contiene l'impronta stessa)
  const version = hash.digest('hex').slice(0, 12);
  return { version, text: `// Damamondo – funzionamento senza internet. File creato da tools/build-pages.js: non modificarlo a mano.
const CACHE = 'damamondo-${version}';
const FILES = ${JSON.stringify(files)};

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('damamondo-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined))));
});
` };
}

module.exports = { build, ROOT };

if (require.main === module) {
  const out = build();
  for (const [name, text] of Object.entries(out)) {
    fs.writeFileSync(path.join(ROOT, name), text);
    console.log('scritto', name, text.length, 'caratteri');
  }
}
