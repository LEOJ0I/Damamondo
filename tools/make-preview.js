// Damamondo – crea anteprima.png (1200 × 630), l'immagine che compare quando si condivide il link del gioco.
// È la prima schermata del gioco: la partita dello sfondo (img/menu-largo.webp), la stella e il titolo.
// Lo sfondo è un filo sfocato: così il file pesa meno (WhatsApp non mostra le immagini troppo pesanti).
// Avvio: node tools/make-preview.js (serve Playwright)
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const data = (f, type) => `data:${type};base64,` + fs.readFileSync(path.join(ROOT, f)).toString('base64');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.waitForSelector('.brand svg');
  const star = await p.evaluate(() => document.querySelector('.brand svg').outerHTML);
  await p.setContent(`<!DOCTYPE html><html><head><style>
    @font-face { font-family: "Changa One"; src: url(${data('fonts/changa-one.woff2', 'font/woff2')}) format("woff2"); }
    body { margin: 0; width: 1200px; height: 630px; overflow: hidden; font-family: "Changa One", sans-serif; color: #fff; }
    .bg { position: absolute; inset: -6px; filter: blur(2.2px); background: url(${data('img/menu-largo.webp', 'image/webp')}) center 45% / cover; }
    .bg::after { content: ""; position: absolute; inset: 0; background: linear-gradient(rgba(9,40,74,.42), rgba(9,40,74,.12) 45%, rgba(9,40,74,.6)); }
    .t { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    svg { width: 150px; margin-bottom: -2px; filter: drop-shadow(0 8px 10px rgba(4,22,42,.5)); }
    h1 { margin: 0; font-size: 178px; line-height: 1; font-weight: 400; -webkit-text-stroke: 2.5px #fff; text-shadow: 0 7px 0 #f6b62f, 0 14px 0 #f6b62f, 0 21px 0 #b06f0a, 0 34px 44px rgba(4,22,42,.6); }
    p { margin: 46px 0 0; padding: 12px 40px 14px; font-size: 42px; color: #2b1a02; border-radius: 22px; background: linear-gradient(#ffd268, #f6b62f); box-shadow: 0 8px 0 #b06f0a, 0 16px 26px rgba(4,22,42,.4); }
  </style></head><body><div class="bg"></div>
    <div class="t">${star}<h1>DAMAMONDO</h1><p>Gioco di strategia · gioca dal telefono</p></div></body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  // colori arrotondati (l'occhio non se ne accorge): il file pesa molto meno
  const shot = (await p.screenshot()).toString('base64');
  const small = await p.evaluate(async src => {
    const i = new Image(); i.src = 'data:image/png;base64,' + src; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let k = 0; k < d.length; k++) if (k % 4 < 3) d[k] = Math.min(255, Math.round(d[k] / 6) * 6);
    g.putImageData(im, 0, 0);
    return c.toDataURL('image/png').split(',')[1];
  }, shot);
  fs.writeFileSync(path.join(ROOT, 'anteprima.png'), Buffer.from(small, 'base64'));
  await b.close();
  console.log('scritta anteprima.png');
})();
