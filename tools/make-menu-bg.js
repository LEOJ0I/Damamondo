// Damamondo – crea lo sfondo del menu: una partita vera giocata dai bot sulla mappa del simbolo (numero 7, generatore 5).
//   img/menu-alto.webp   per il telefono in verticale      img/menu-largo.webp   per computer e tablet
// Così il menu si apre subito, senza calcolare una mappa. Avvio: node tools/make-menu-bg.js   (serve Playwright)
// Con SCENA=cartella salva anche la mappa intera, per scegliere l'inquadratura.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const GIRI = +process.env.GIRI || 14, Z = 40;   // quanti giri giocano i bot; pixel per cm
// l'inquadratura, in cm: x, y, larghezza, altezza
const CROPS = [{ file: 'menu-alto.webp', r: [16.2, .8, 18.8, 40.6], w: 900 }, { file: 'menu-largo.webp', r: [1.5, 2, 57, 37], w: 1800 }];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(({ GIRI, Z }) => {
    let s = 77; DM.rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };   // sempre la stessa partita
    const map = DM.makeMap({ gen: 5 }, 7); DM.rebuildMap(map, 1);
    const G = DM.newGame({ gen: 5 }, 7, map);
    DM.setPlayers(G, 4); for (let o = 0; o < 4; o++) DM.setBot(G, o, 'difficile');
    for (let i = 0; G.phase !== 'play' && i < 20; i++) DM.botSetup(G);
    for (let i = 0; G.phase === 'play' && G.round < GIRI && i < GIRI * 5; i++) { DM.botPlayTurn(G); DM.endTurn(G); }
    const c = document.createElement('canvas');
    DM.draw(c, G, { pick: [], mode: '', sel: null, selB: null, cede: null, Z }, { biomes: true, units: true, detail: true, terr: false }, Z);
    globalThis.scena = c;
  }, { GIRI, Z });
  const cut = (r, w) => p.evaluate(({ r, w }) => {
    const c = document.createElement('canvas'), k = scena.width / DM.W; c.width = w; c.height = Math.round(w * r[3] / r[2]);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(scena, r[0] * k, r[1] * k, r[2] * k, r[3] * k, 0, 0, c.width, c.height);
    return c.toDataURL('image/webp', .8);
  }, { r, w });
  const save = async (f, r, w) => { const d = Buffer.from((await cut(r, w)).split(',')[1], 'base64'); fs.writeFileSync(f, d); console.log('scritta', f, Math.round(d.length / 1024) + ' KB'); };
  if (process.env.SCENA) await save(path.join(process.env.SCENA, 'scena.webp'), [0, 0, 60, 42], 2000);
  for (const c of CROPS) await save(path.join(ROOT, 'img', c.file), c.r, c.w);
  await b.close();
})();
