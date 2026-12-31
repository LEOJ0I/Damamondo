// Prova dell'interfaccia in un browser vero (Chromium, telefono emulato), toccando mappa e pulsanti.
// Avvio: node --test tests/e2e.test.js   (SHOTS=cartella per salvare gli screenshot)
const test = require('node:test'), assert = require('node:assert/strict');
const path = require('path');
const { chromium, devices } = require('playwright');
const { serve } = require('./server');
// gli id delle lettere della 📬 Posta (dal file del gioco: valgono anche per le lettere future)
const MAIL_IDS = (() => { const D = globalThis.DM; globalThis.DM = {}; require('../js/mail.js'); const ids = globalThis.DM.MAIL.map(m => m.id); globalThis.DM = D; return ids; })();
let URL, srv;
const SHOTS = process.env.SHOTS;

let browser, page, errors = [];
const info = () => page.locator('#info').innerText();
const hud = () => page.locator('#hud').innerText();
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name, p) => { if (SHOTS) await (p || page).screenshot({ path: path.join(SHOTS, name + '.png') }); };

// Tocca il punto (x, y) in cm della mappa, come farebbe un dito.
async function tapCm(x, y) {
  await ev(([x, y]) => { const v = document.getElementById('vp'), Z = DM.ui.Z; const c = document.getElementById('c'); v.scrollLeft = c.offsetLeft + x * Z - v.clientWidth / 2; v.scrollTop = c.offsetTop + y * Z - v.clientHeight * .4; }, [x, y]);
  await page.locator('#vp').scrollIntoViewIfNeeded();
  const box = await page.locator('#c').boundingBox(), Z = await ev(() => DM.ui.Z);
  // un tocco "sulla mappa": i pulsanti del fumetto non lo prendono (sono sopra l'edificio, non sulla mappa)
  await ev(() => { if (!document.getElementById('maptapcss')) document.head.insertAdjacentHTML('beforeend', '<style id="maptapcss">body.maptap .bubble .ba { pointer-events: none !important; }</style>'); document.body.classList.add('maptap'); });
  await page.touchscreen.tap(box.x + x * Z, box.y + y * Z);
  await ev(() => document.body.classList.remove('maptap'));
}
// Punto libero (r tra rmin e rmax da c), in Pianura; own = deve essere territorio del giocatore di turno
const freeSpot = (c, rmin, rmax, own) => ev(([c, rmin, rmax, own]) => {
  const G = DM.game;
  for (let r = rmin; r <= rmax; r += .2) for (let a = 0; a < 24; a++) {
    const x = c[0] + Math.cos(a * Math.PI / 12) * r, y = c[1] + Math.sin(a * Math.PI / 12) * r;
    if (DM.bAt(G, x, y) !== 'P' || (own && DM.terrAt(G, x, y) !== G.p)) continue;
    if (G.sites.concat(G.units).some(q => Math.hypot(q.x - x, q.y - y) < 1.2)) continue;
    return [x, y];
  }
}, [c, rmin, rmax, own]);
// Tocca più volte lo stesso punto finché nel pannello compare l'edificio voluto (truppe e edifici sovrapposti)
// (gli edifici tuoi hanno le azioni nel fumetto: si apre "Altro" per vedere tutto nel riquadro)
const more = async () => { const m = page.locator('#bubble [data-act=more]:not(.on)'); if (await m.count() && await m.isVisible()) await m.click(); };
async function selectAt(x, y, re) {
  for (let i = 0; i < 5; i++) { await tapCm(x, y); await more(); if (re.test(await info())) return; }
  throw new Error('non riesco a selezionare ' + re + ': ' + await info());
}
// Dal menu: Gioca → Locale → Nuova partita (fa posto se ci sono già 3 partite)
async function newFromMenu(np, seed) {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  while ((await page.locator('[data-m=elimina]').count()) >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
  await page.click('[data-m=nuova]');
  await page.click(`[data-m=np][data-arg="${np}"]`);
  if (seed) await page.fill('#seed', String(seed));
  await noEvents(); await page.click('[data-m=inizia]');
  await page.waitForSelector('[data-act=kit]');
}
// la tendina (Banco, Vista, Partita, Aiuto)
const side = async tab => { await page.click('#hud [data-side]'); await page.click(`#side [data-tab=${tab}]`); };
const closeSide = () => page.click('#side .x');
// le carte dei giri hanno la loro prova (fx.test.js): qui gli Eventi sono spenti
const noEvents = async () => { if (await page.locator('#evt').count()) await page.selectOption('#evt', '0'); };
// la Riserva: si apre il pannello e si tocca la tessera ('' = Deseleziona)
const pick = async k => {
  if (await page.isHidden('#resSheet')) await page.click('#spT');
  if (!k && !(await page.locator('#resSheet [data-res=""]').count())) { if (!(await page.isHidden('#resSheet'))) await page.click('#resSheet [data-res-close]'); return; }
  await page.click(`#resSheet [data-res="${k}"]`);
};
// le azioni che stanno nel fumetto dell'edificio (Strada, Bomba, Superbomba, Banco)
const BUBBLE = { 'Collega con strada': '[data-act=roadmode]', 'Lancia Bomba': '[data-act=bombmode][data-arg=bomba]', 'Lancia Superbomba': '[data-act=bombmode][data-arg=superbomba]', 'Banco e acquisti': '[data-act=bank]', 'Deseleziona': '[data-act=deselect]' };
const act = async (text) => {
  const tile = page.locator('#info [data-act=kitsel]', { hasText: text });   // la scelta del kit: si tocca il riquadro, poi «Scegli …»
  if (await tile.count()) { await tile.first().click(); await page.click('#info [data-act=kit]'); return; }
  const inInfo = page.locator('#info button', { hasText: text });
  if (await inInfo.count()) { await inInfo.first().click(); return; }
  if (BUBBLE[text] && await page.locator('#bubble:not([hidden]) ' + BUBBLE[text]).count()) {
    const on = page.locator('#bubble [data-act=more].on');
    if (!(await page.locator('#bubble ' + BUBBLE[text]).first().isVisible()) && await on.count()) await ev(() => { DM.ui.more = false; DM.redraw(); });   // con "Altro" aperto il riquadro può coprire l'edificio
    await page.locator('#bubble ' + BUBBLE[text]).first().click(); return;
  }
  await more();
  await inInfo.first().click();
};

// Punto di Pianura con tanta Pianura intorno, lontano da "lontano"
const findSpot = (far, minD) => ev(([far, minD]) => {
  const G = DM.game;
  let best = null, bs = -1;
  for (let y = 4; y < 38; y += .5) for (let x = 4; x < 56; x += .5) {
    if (DM.bAt(G, x, y) !== 'P' || DM.capitalSpotError(G, x, y, G.np)) continue;
    if (far && Math.hypot(x - far[0], y - far[1]) < minD) continue;
    let s = 0;
    for (let a = 0; a < 16; a++) for (const r of [1, 2, 3]) if (DM.bAt(G, x + Math.cos(a / 16 * 6.283) * r, y + Math.sin(a / 16 * 6.283) * r) === 'P') s++;
    if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}, [far, minD]);

test.before(async () => {
  srv = await serve(); URL = srv.url;
  browser = await chromium.launch();
  // i telefoni di prova hanno già impostazioni salvate: per la 📬 Posta "giocavano già" e l'avviso delle novità coprirebbe il menu.
  // Qui gli avvisi sono già stati visti (le lettere restano da leggere); { freshMail: true } = telefono nuovo (prova della Posta)
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (o = {}) => {
    const { freshMail, ...rest } = o, c = await newContext(rest);
    if (!freshMail) await c.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-posta')) localStorage.setItem('damamondo-posta', JSON.stringify({ read: [], pop: ids })); } catch (e) {} }, MAIL_IDS);
    return c;
  };
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  // in queste prove le animazioni sono spente (tutto subito); le animazioni hanno la loro prova (fx.test.js)
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false}'); } catch (e) {} });
  page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  // come dentro claude.ai: le finestrine del browser vengono rifiutate, e il gioco non deve usarle
  page.on('dialog', d => { errors.push('finestrina del browser: ' + d.message()); d.dismiss(); });
  await page.goto(URL);
  await page.waitForSelector('[data-m=gioca]');
});
test.after(async () => { await browser.close(); srv.close(); });

test('partita completa sul telefono', async (t) => {
  let A, B;
  await t.test('menu: titolo, Gioca, Multiplayer, Regole', async () => {
    assert.match(await page.locator('#menu').innerText(), /DAMAMONDO/);
    assert.deepEqual(await page.locator('.social a').evaluateAll(as => as.map(a => a.href)), ['https://www.youtube.com/@Damamondo', 'https://www.tiktok.com/@damamondo']);
    assert.match(await page.locator('.social').innerText(), /@Damamondo[\s\S]*@damamondo/);
    await page.click('[data-m=gioca]');
    await page.click('[data-m=multi]');
    assert.match(await page.locator('#menu').innerText(), /Crea una stanza[\s\S]*Entra con un codice/);
    await page.click('[data-m=gioca]');
    await page.click('[data-m=home]');
    await page.click('[data-m=regole]');
    const r = await page.locator('.rules').innerText();
    assert.match(r, /1\. Introduzione/); assert.doesNotMatch(r, /Scelte del prototipo/); assert.match(r, /0,7 cm usa 1 pezzo/);
    assert.match(r, /Carrarmato\s+2\s+1\.?500/);
    assert.doesNotMatch(r, /undefined|NaN/);
    assert.equal(await page.locator('.rules section').count(), 23);   // 17 capitoli + la modalità Zombie + Antichità, Medioevo e Polvere da sparo + Battaglia e Assedio
    await page.locator('[data-m=home]').first().click();
    await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
    assert.match(await page.locator('#menu').innerText(), /Nessuna partita salvata/);
  });

  await t.test('preparazione: giocatori, kit, Capitali (anche nei punti vietati)', async () => {
    await page.click('[data-m=nuova]');
    await page.fill('#seed', '7');
    await noEvents(); await page.click('[data-m=inizia]');
    await page.waitForSelector('[data-act=kit]');
    assert.match(await info(), /Giocatore 1.*scegli il kit/s);
    await act('Tribù');
    await tapCm(.1, .1);
    assert.match(await info(), /Qui non si può/);
    A = await findSpot();
    await tapCm(A[0], A[1]);
    assert.match(await info(), /Giocatore 2.*scegli il kit/s);
    await act('Minatori');
    await tapCm(A[0] + 3, A[1]);
    assert.match(await info(), /minimo 12 cm/);
    B = await findSpot(A, 16);
    await tapCm(B[0], B[1]);
    assert.match(await hud(), /Giocatore 1.*Giro 1.*Mosse 0\/1.*Spari 0\/1/s);
    await shot('01-inizio');
  });

  await t.test('zoom e limite dei pixel del canvas', async () => {
    const z0 = await ev(() => DM.ui.Z);
    for (let i = 0; i < 20; i++) await page.click('#zi');
    const big = await ev(() => { const c = document.getElementById('c'); return [DM.ui.Z, c.width * c.height]; });
    assert.equal(big[0], 96, 'si può ingrandire fino a 96 px per cm');
    assert.ok(big[1] <= 8.1e6, 'canvas troppo grande per un telefono: ' + big[1]);
    for (let i = 0; i < 20; i++) await page.click('#zo');
    const zmin = await ev(() => DM.ui.Z);
    assert.ok(zmin < z0, 'all’inizio la mappa riempie lo schermo; rimpicciolendo si vede tutta');
    assert.ok(zmin * 60 <= 390 && zmin * 42 <= 844, 'tutta la mappa sta nello schermo');
    while (await ev(() => DM.ui.Z) < 19) await page.click('#zi');   // circa 20 px per cm
  });

  await t.test('schierare dalla riserva, muovere, annullare', async () => {
    await pick('S');
    await tapCm(A[0] + 4, A[1]);
    assert.match(await info(), /Troppo lontano/);
    await pick('S');
    await tapCm(A[0] + 1.5, A[1]);
    assert.match(await info(), /Soldato schierato.*Nella riserva: ancora \d+/s);
    // resta selezionato: se ne mette subito un altro, poi "Deseleziona"
    assert.equal(await ev(() => DM.ui.spawn), 'S');
    await page.click('#spT');
    assert.match(await page.locator('#resSheet [data-res=""]').innerText(), /✕ Deseleziona Soldato/);
    assert.equal(await page.locator('#resSheet .rt.on[data-res=S]').count(), 1, 'la tessera scelta è evidenziata');
    await page.click('#resSheet [data-res-close]');
    await tapCm(A[0] + 1.5, A[1] + .6);
    assert.match(await info(), /Soldato schierato/);
    await act('Deseleziona');
    assert.equal(await ev(() => DM.ui.spawn), '');
    assert.equal(await page.locator('#spT.on').count(), 0, 'la Riserva non è più accesa');
    await tapCm(A[0] + 1.5, A[1]);
    assert.match(await info(), /Tocca la destinazione/);
    assert.match(await page.locator('#bubble').innerText(), /Soldato[\s\S]*danno[\s\S]*Muovi[\s\S]*Spara[\s\S]*Esercito[\s\S]*Lascia/, 'il fumetto della truppa');
    const before = await ev(() => { const u = DM.ui.sel; return [u.id, u.x, u.y]; });
    // direzione con 1,8 cm di Pianura davanti (lontano dagli altri pezzi)
    const dir = await ev(([x, y]) => { for (let a = 0; a < 16; a++) { const dx = Math.cos(a * Math.PI / 8), dy = Math.sin(a * Math.PI / 8);
      if ([.2, .4, .6, .8, 1, 1.2, 1.4, 1.6, 1.8].every(t => DM.bAt(DM.game, x + dx * t, y + dy * t) === 'P') && !DM.game.sites.concat(DM.game.units).some(q => Math.hypot(q.x - x - dx * 3, q.y - y - dy * 3) < 1)) return [dx, dy]; } }, [before[1], before[2]]);
    await tapCm(before[1] + dir[0] * 3, before[2] + dir[1] * 3);
    assert.match(await info(), /Mossa completata/);
    const moved = await ev(id => { const u = DM.unitById(DM.game, id); return [u.x, u.y, u.m]; }, before[0]);
    const d = Math.hypot(moved[0] - before[1], moved[1] - before[2]);
    assert.ok(moved[2] && Math.abs(d - 1.5) < .06, 'si è mosso di 1,5 cm in pianura: ' + d);
    await page.click('#undo');
    assert.match(await info(), /Mossa annullata/);
    assert.deepEqual(await ev(id => { const u = DM.unitById(DM.game, id); return [u.x, u.y]; }, before[0]), [before[1], before[2]]);
    await shot('02-truppe');
  });

  await t.test('esercito: formazione e uscita', async () => {
    await ev(() => { DM.ui.sel = null; DM.ui.selB = null; DM.redraw(); });   // nessuna truppa scelta: il tocco sceglie il Soldato
    await tapCm(A[0] + 1.5, A[1]);
    await page.click('#bubble [data-act=armyu]');   // dal fumetto della truppa
    await tapCm(A[0] + 1.5, A[1] + .6);
    assert.match(await info(), /2 scelte \(2\/100 punti\)/);
    await page.click('#info [data-act=armyok]');
    assert.match(await info(), /Esercito 1 formato/);
    assert.match(await page.locator('#bubble').innerText(), /Esercito 1[\s\S]*2\/100 punti[\s\S]*2× Soldato[\s\S]*Aggiungi[\s\S]*Fai uscire/);
    await page.click('#bubble [data-act=more]');
    assert.match(await info(), /Fai uscire una truppa/);
    await act('Soldato 100');
    assert.match(await info(), /Esercito 1 sciolto/);
    await act('Deseleziona');
    assert.doesNotMatch(await info(), /Soldato su/);
  });

  await t.test('edificio: info, schierare dentro, comprare, vendere al Banco, carico del Carro', async () => {
    await selectAt(A[0], A[1], /^Capitale/m);
    assert.match(await info(), /Capitale.*vita 20\.000\/20\.000/s);
    // fumetto sopra la Capitale: cosa contiene, senza aprire niente
    assert.equal(await page.isVisible('#bubble'), true);
    assert.match(await page.locator('#bubble').innerText(), /Capitale[\s\S]*250\.000 soldi[\s\S]*Dentro: Aeroporto/);
    const bb = await page.locator('#bubble').boundingBox(), cv = await page.locator('#c').boundingBox(), Zb = await ev(() => DM.ui.Z);
    assert.ok(Math.abs(bb.x + bb.width / 2 - (cv.x + A[0] * Zb)) < bb.width / 2, 'il fumetto è sopra la Capitale');
    assert.ok(bb.y + bb.height < cv.y + A[1] * Zb || bb.y > cv.y + A[1] * Zb, 'non copre la Capitale');
    await act('Schiera Carro');
    assert.match(await info(), /Carro schierato/);
    await side('ecoP');
    assert.match(await page.locator('#shop').innerText(), /Soldato[\s\S]*5\.?000[\s\S]*1 t rame[\s\S]*1 t piombo/, 'nel negozio si vedono i costi');
    assert.match(await page.locator('#shop').innerText(), /Superbomba[\s\S]*500\.000[\s\S]*50 kg uranio/);
    assert.equal(await page.locator('#shop .item.no', { hasText: 'Soldato' }).count(), 1, 'senza rame e piombo il Soldato è "spento"');
    await page.click('#shop [data-arg=S]');
    assert.match(await info(), /Non hai abbastanza risorse/);
    await ev(() => { const c = DM.capitalOf(DM.game, 0); c.inv.mat.rame = 2; c.inv.mat.piombo = 2; c.inv.mat.ferro = 1000; DM.redraw(); });
    assert.equal(await page.locator('#shop .item.no', { hasText: 'Soldato' }).count(), 0, 'ora si può comprare');
    await page.click('#shop [data-arg=S]');
    assert.match(await info(), /Soldato creato in Capitale/);
    await ev(() => { DM.capitalOf(DM.game, 0).inv.mat.rame = 1000; DM.redraw(); });
    assert.match(await page.locator('#bancoBox .bk[data-m=ferro]').innerText(), /hai 1 t[\s\S]*500 kg =\s*3\.000\s*soldi[\s\S]*1 × 500 kg[\s\S]*Vendi per 3\.000 soldi/);
    await page.click('#bancoBox [data-arg="ferro|1"]');
    assert.match(await page.locator('#bancoBox .bk[data-m=ferro] .sell').innerText(), /Vendi per 6\.000 soldi/);
    await page.click('#bancoBox [data-act=banksell][data-arg=ferro]');
    assert.match(await info(), /Venduti 1 t di ferro per 6\.000 soldi/);
    assert.match(await page.locator('#ecoMsg').innerText(), /Venduti 1 t di ferro/, 'il messaggio si legge anche nella tendina');
    assert.match(await page.locator('#bancoBox .bk[data-m=rame]').innerText(), /In questo turno vendi solo ferro/, 'dopo il ferro, il rame è bloccato');
    assert.equal(await page.locator('#bancoBox .bk[data-m=rame] [data-act=banksell]').count(), 0);
    await closeSide();
    await page.fill('#cq', '1500');
    await act('Carica soldi');
    assert.match(await info(), /Caricati 1\.?000 soldi/);
    assert.match(await info(), /Carro.*1\.?000 soldi/s);
    await act('Scarica tutto');
    assert.match(await info(), /Scaricato in Capitale/);
  });

  await t.test('Aeroporto dentro la Capitale: si vede e si apre', async () => {
    await selectAt(A[0], A[1], /^Capitale/m);
    assert.match(await page.locator('#bubble').innerText(), /Dentro: Aeroporto/);
    assert.match(await info(), /Apri l’Aeroporto/);
    await act('Apri l’Aeroporto');
    assert.match(await info(), /^Aeroporto \(dentro una città\)/m);
    await act('Torna a Capitale');
    assert.match(await info(), /^Capitale/m);
    await shot('02b-aeroporto');
  });

  await t.test('trasporto: un Soldato sale sul Carro e scende', async () => {
    const ids = await ev(([x, y]) => { const G = DM.game, c = G.units.find(u => u.t === 'C' && u.o === 0), s = G.units.find(u => u.t === 'S' && u.o === 0 && Math.hypot(u.x - c.x, u.y - c.y) <= 1); return [c.id, s.id]; }, A);
    await ev(id => { DM.ui.sel = DM.unitById(DM.game, id); DM.ui.selB = null; DM.redraw(); }, ids[0]);
    assert.match(await info(), /A bordo: nessuno \(0\/4 punti truppa\)/);
    await act('Fai salire Soldato');
    assert.match(await info(), /Soldato è salito su Carro \(1\/4 punti\)/);
    assert.match(await info(), /A bordo: 1× Soldato/);
    await act('Fai scendere Soldato');
    assert.match(await info(), /Soldato è sceso da Carro/);
    await act('Deseleziona');
  });

  await t.test('Bomba dalla Capitale su una truppa nemica, con il cerchio di portata', async () => {
    await ev(([x, y]) => { const G = DM.game; DM.capitalOf(G, 0).inv.mat.bomba = 1; DM.addUnit(G, 'T', 1, x, y); }, [A[0] - 3, A[1]]);
    await selectAt(A[0], A[1], /^Capitale/m);
    await act('Lancia Bomba');
    assert.match(await info(), /portata 15 cm/);
    await shot('03-bomba');
    await tapCm(A[0] - 3, A[1]);
    assert.match(await info(), /Bomba: 5\.?000 danni a 1 truppa \(1 distrutta\) e 0 edifici/);
    assert.match(await hud(), /Spari 3\/1/);
  });

  await t.test('fine turno e giri', async () => {
    await page.click('#end');
    assert.match(await hud(), /Giocatore 2.*Giro 1/s);
    await page.click('#end');
    assert.match(await hud(), /Giocatore 1.*Giro 2/s);
  });

  await t.test('sparo singolo e sparo con esercito', async () => {
    await tapCm(A[0] + 1.5, A[1]);
    await page.click('#bubble [data-act=shootu]');
    assert.match(await info(), /Tocca il bersaglio/);
    await ev(([x, y]) => { DM.addUnit(DM.game, 'S', 1, x, y); }, [A[0] + 1.5, A[1] - .8]);
    await tapCm(A[0] + 1.5, A[1] - .8);
    assert.match(await info(), /1 truppa ha sparato: 70 danni/);
    await page.click('#bubble [data-act=shootu]');
    assert.match(await info(), /Limite di spari/);
  });

  await t.test('costruire un Accampamento, una strada e provare il ponte', async () => {
    // un punto di Pianura nel proprio territorio, vicino alla Capitale (lì accanto c'è un fiume)
    const P = await freeSpot(A, 1.3, 1.9, true);
    await pick('acc');
    await tapCm(P[0], P[1]);
    assert.match(await info(), /Accampamento costruito/);
    await pick('');   // "Deseleziona" nella Riserva
    await selectAt(A[0], A[1], /^Capitale/m);
    await act('Collega con strada');
    await tapCm(P[0], P[1]);
    assert.match(await info(), /Servono \(in totale nei due edifici\)/);
    await ev(() => { const c = DM.capitalOf(DM.game, 0); c.inv.mat.ferro = 5000; c.inv.mat.oro = 500; });
    await selectAt(A[0], A[1], /^Capitale/m);
    await act('Collega con strada');
    await tapCm(P[0], P[1]);
    assert.match(await info(), /Strada costruita/);
    // il ponte si posa dalla riserva con due tocchi (qui non c'è acqua, quindi non si può)
    await pick('ponte1');
    assert.match(await info(), /Ogni cm di ponte usa un pezzo/);
    await tapCm(A[0] + .8, A[1] + .8);
    assert.match(await info(), /dall’altra parte dell’acqua/);
    await tapCm(A[0] + 1.3, A[1] + .9);
    assert.match(await info(), /non c’è acqua|Tocca la terra/);
    await shot('04-strada');
  });

  await t.test('scegliere il bersaglio: l’edificio o le truppe che ci sono dentro', async () => {
    await page.click('#end'); await page.click('#end');
    const P = [A[0] + 1.5, A[1] - .9];
    await ev(([x, y]) => { const G = DM.game; DM.addSite(G, 1, 'acc', x, y); DM.addUnit(G, 'S', 1, x, y); DM.ui.sel = G.units.find(u => u.o === 0 && u.t === 'S' && Math.hypot(u.x - x, u.y - y) <= 1); DM.ui.selB = null; DM.redraw(); }, P);
    await page.click('#bubble [data-act=shootu]');
    await tapCm(P[0], P[1]);
    assert.match(await info(), /A cosa spari\?/);
    assert.match(await info(), /Truppe dentro Accampamento di Giocatore 2/);
    await shot('04b-bersaglio');
    await page.locator('#info button', { hasText: /^Accampamento di Giocatore 2/ }).click();
    assert.match(await info(), /1 truppa ha sparato: 70 danni a Accampamento/);
  });

  await t.test('cessione di territorio a nessuno', async () => {
    await page.click('#ced');
    assert.equal(await page.isChecked('#oR'), true, 'mostra i territori');
    // linea verticale a destra della Capitale e punto di territorio mio oltre la linea
    const side = await ev(([x, y]) => { for (let dx = 2.4; dx < 4; dx += .1) if (DM.terrAt(DM.game, x + dx + .4, y) === 0) return dx; }, A);
    await tapCm(A[0] + side, A[1] - 4.5);
    await tapCm(A[0] + side, A[1] + 4.5);
    await page.click('#ced');
    assert.match(await info(), /dal lato che vuoi cedere/);
    await tapCm(A[0] + side + .4, A[1]);
    assert.match(await info(), /Cessione.*cm².*A chi\?/s);
    await shot('05-cessione');
    await act('Nessuno');
    assert.match(await info(), /Territorio ceduto \(senza proprietario\)/);
    assert.equal(await ev(([x, y]) => DM.terrAt(DM.game, x, y), [A[0] + side + .4, A[1]]), -1);
    assert.equal(await ev(([x, y]) => DM.terrAt(DM.game, x, y), [A[0], A[1]]), 0);
  });

  await t.test('miniera con il dado animato (giocatore 2, Minatori)', async () => {
    await page.click('#end');
    await pick('S');
    await tapCm(B[0] + 1.5, B[1]);
    await pick('min');
    await ev(() => DM.Prefs.set({ anim: true }));   // qui il dado rotola davvero
    await tapCm(B[0] + 1.5, B[1] + 1);
    await page.waitForFunction(() => /Il dado gira/.test(document.getElementById('info').innerText));
    assert.equal(await page.isVisible('#dice'), true, 'il dado si vede sopra la mappa');
    await page.waitForFunction(() => /Miniera costruita: dado \d/.test(document.getElementById('info').innerText), null, { timeout: 5000 });
    await page.waitForFunction(() => document.getElementById('dice').hidden, null, { timeout: 5000 });
    assert.match(await info(), /Miniera/);
    assert.match(await page.locator('#bubble').innerText(), /Miniera[\s\S]*(t|kg|l) /, 'nel fumetto c’è la prima produzione');
    await ev(() => DM.Prefs.set({ anim: false }));
  });

  await t.test('opzioni di visualizzazione e legenda', async () => {
    await side('opt');
    await page.uncheck('#oB');
    assert.equal(await page.isChecked('#oR'), true);
    assert.match(await page.locator('#leg').innerText(), /Terra.*Mare.*Territorio Giocatore 1/s);
    await page.uncheck('#oU');
    await closeSide();
    await tapCm(B[0], B[1]);
    assert.match(await info(), /Truppe nascoste/);
    await side('opt');
    assert.equal(await page.isChecked('#oS'), false, 'i fogli sono nascosti di partenza');
    await page.check('#oS'); await page.uncheck('#oS');
    await page.check('#oU'); await page.check('#oB');
    await page.check('#oG');
    assert.equal(await page.locator('#oD').count(), 0, '"Dettagli quando ingrandisci" è passato nelle Impostazioni');
    assert.match(await page.locator('#leg').innerText(), /✈\s*Aeroporto/);
    await shot('06-vista');
    await closeSide();
  });

  await t.test('Menu e ritorno: la partita resta in Locale e si continua', async () => {
    const round = await ev(() => DM.game.round);
    await page.click('#toMenu');
    await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
    assert.match(await page.locator('#menu').innerText(), new RegExp('Partita 1[\\s\\S]*2 giocatori · giro ' + round));
    await page.click('[data-m=continua]');
    assert.match(await hud(), new RegExp('Giro ' + round));
  });

  await t.test('nessun errore JavaScript nella pagina', () => { assert.deepEqual(errors, []); });
});

test('pulsanti dei pannelli: pozioni, bacche, Superbomba, dado dei Maghi, edifici, cessioni, nuova Capitale', async (t) => {
  // partita nuova sulla mappa numero 7: Maghi contro Tribù
  await newFromMenu(2, 7);
  assert.match(await page.locator('#seedInfo').textContent(), /numero 7/);
  await act('Maghi');
  const A = await findSpot(); await tapCm(A[0], A[1]);
  await act('Tribù');
  const B = await findSpot(A, 16); await tapCm(B[0], B[1]);
  for (let i = 0; i < 5; i++) await page.click('#zi');
  const S1 = await freeSpot(A, 1.2, 1.9, true);
  await pick('S'); await tapCm(S1[0], S1[1]);
  assert.match(await info(), /Soldato schierato/);

  await t.test('miniera: i Maghi scelgono il minerale', async () => {
    const M = await freeSpot(S1, 1.2, 1.9, true);
    await pick('min');
    await tapCm(M[0], M[1]);
    assert.match(await info(), /scegli il minerale.*ancora 2/s);
    const mats = await ev(([x, y]) => DM.MINE_TABLE[DM.bAt(DM.game, x, y)].split(' '), M);
    const want = mats[4];   // un minerale del bioma (quello del 5 sul dado)
    assert.equal(await page.locator('#info button[data-act=minedie]').count(), new Set(mats).size + 1, 'un pulsante per minerale, più "Tira il dado"');
    await page.locator('#info button[data-act=minedie]', { hasText: new RegExp('^' + want + '$', 'i') }).click();
    await page.waitForFunction(w => new RegExp('Miniera costruita: scelto ' + w).test(document.getElementById('info').innerText), want, { timeout: 5000 });
    assert.equal(await ev(() => DM.game.sites.filter(s => s.k === 'min').pop().mt), want);
    assert.equal(await ev(() => DM.cur(DM.game).dice), 1);
    await act('Deseleziona');
  });

  await t.test('pozioni dalla Capitale', async () => {
    await selectAt(A[0], A[1], /^Capitale/m);
    await act('Usa Velocità');
    assert.match(await info(), /Tocca la truppa/);
    await tapCm(S1[0], S1[1]);
    assert.match(await info(), /Velocità potenziata per questo turno \(1 truppa\)/);
    await selectAt(A[0], A[1], /^Capitale/m);
    await act('Usa Stipendio+');
    await tapCm(S1[0], S1[1]);
    assert.match(await info(), /Danni doppi.*ancora 2/s);
    await act('Fatto');
    await selectAt(A[0], A[1], /^Capitale/m);
    await ev(() => { DM.capitalOf(DM.game, 0).hp = 15000; });
    await act('Usa Curacittà');
    assert.match(await info(), /vita 19\.?000/);
    await act('Usa Ignifuga');
    assert.match(await info(), /protetto dalle eruzioni/);
  });

  await t.test('bacca e Superbomba', async () => {
    const E = await freeSpot(A, 3, 8, false);
    await ev(([x, y]) => { const G = DM.game, c = DM.capitalOf(G, 0); c.inv.mat.bacca_tundra = 1; c.inv.mat.superbomba = 1; DM.addUnit(G, 'S', 1, x, y); G.round = 16; }, E);
    await selectAt(A[0], A[1], /^Capitale/m);
    await act('Bacca tundra');
    await tapCm(E[0], E[1]);
    assert.match(await info(), /Bacca tundra lanciata su 1 truppa per 3 giri/);
    await selectAt(A[0], A[1], /^Capitale/m);
    await act('Lancia Superbomba');
    assert.match(await info(), /portata 30 cm, colpisce tutto entro 0,75 cm/);
    await tapCm(E[0], E[1]);
    assert.match(await info(), /Superbomba: 20\.000 danni a 1 truppa \(1 distrutta\).*Area radioattiva/s);
    assert.match(await hud(), /Giocatore 1.*Spari 4\/4/s, 'il turno non finisce');
    await shot('07-superbomba');
  });

  await t.test('Accampamento → Città, Porto e Aeroporto dentro, cedi edificio', async () => {
    const K = await freeSpot(S1, 1.2, 1.9, true);
    await pick('acc'); await tapCm(K[0], K[1]);
    assert.match(await info(), /Accampamento costruito/);
    await selectAt(K[0], K[1], /^Accampamento/m);
    await act('Trasforma in Città');
    assert.match(await info(), /Servono in questo Accampamento: 45\.000 soldi/);
    await ev(([x, y]) => { const s = DM.siteNear(DM.game, x, y, z => z.k === 'acc')[0]; s.inv.mon = 50000; s.inv.mat.argento = 500; s.inv.mat.ferro = 200; }, [K[0], K[1]]);
    await act('Trasforma in Città');
    assert.match(await info(), /ora è una Città/);
    await ev(() => { DM.cur(DM.game).res.aer = 1; });
    await selectAt(K[0], K[1], /^Città/m);
    await act('Aeroporto dentro');
    assert.match(await info(), /Aeroporto costruito dentro la Città/);
    await selectAt(K[0], K[1], /^Città/m);
    await act('Porto dentro');
    assert.match(await info(), /Porto costruito dentro|0,2 cm dall’acqua/);
    await selectAt(K[0], K[1], /^Città/m);
    await act('Cedi edificio');
    await act('Giocatore 2');
    assert.match(await info(), /Città ceduto a Giocatore 2/);
    assert.equal(await ev(([x, y]) => DM.siteNear(DM.game, x, y, z => z.k === 'citta')[0].o, [K[0], K[1]]), 1);
  });

  await t.test('cessione a un nuovo giocatore', async () => {
    // zona di territorio mio lontana dalle Capitali, tagliata da una linea verticale
    const C = await findSpot(A, 16);
    const okB = await ev(([c, b]) => Math.hypot(c[0] - b[0], c[1] - b[1]) >= 8, [C, B]);
    assert.ok(C && okB, 'sulla mappa 7 serve un punto per la nuova Capitale');
    await ev(c => DM.claim(DM.game, 0, c[0], c[1]), C);
    await page.click('#ced');
    await tapCm(C[0] + 1, C[1] - 3); await tapCm(C[0] + 1, C[1] + 3);
    await page.click('#ced');
    await tapCm(C[0], C[1]);
    assert.match(await info(), /Cessione/);
    await act('Nuovo giocatore');
    await act('Navigatori');
    assert.match(await info(), /Giocatore 3 \(kit Navigatori\) è entrato in gioco/);
    const cap = await ev(() => { const c = DM.capitalOf(DM.game, 2); return [c.x, c.y]; });
    assert.ok(Math.hypot(cap[0] - A[0], cap[1] - A[1]) >= 8 && Math.hypot(cap[0] - B[0], cap[1] - B[1]) >= 8);
    await shot('08-nuovo-giocatore');
  });

  await t.test('Capitale distrutta: si sceglie una Città', async () => {
    await page.click('#end');   // tocca al giocatore 2
    await ev(([x, y]) => { const G = DM.game, c = DM.addSite(G, 1, 'citta', x, y); const acc = DM.addSite(G, 1, 'acc', x - 2, y); acc.inv.mon = 300000; c.inv.mon = 1000; DM.destroySite(G, DM.capitalOf(G, 1)); }, [B[0] + 1, B[1] + 1]);
    assert.equal(await ev(() => DM.cur(DM.game).noCap), true);
    await ev(() => DM.redraw());
    assert.match(await hud(), /Senza Capitale!/);
    await selectAt(B[0] + 1, B[1] + 1, /^Città/m);
    await act('Fai diventare Capitale');
    assert.match(await info(), /Servono qui almeno metà dei tuoi soldi/);
    await ev(([x, y]) => { const G = DM.game, c = DM.siteNear(G, x, y, z => z.k === 'citta' && z.o === 1)[0]; c.inv.mon = 200000; DM.sitesOf(G, 1).find(z => z.k === 'acc').inv.mon = 1000; DM.redraw(); }, [B[0] + 1, B[1] + 1]);
    await act('Fai diventare Capitale');
    assert.match(await info(), /Questa Città ora è la tua Capitale/);
    assert.doesNotMatch(await hud(), /Senza Capitale/);
  });

  await t.test('nessun errore JavaScript nella pagina', () => { assert.deepEqual(errors, []); });
});

test('salvataggi: ricaricare la pagina e riprendere, copie, file', async (t) => {
  // partita sulla mappa 7, una mossa, poi ricarico la pagina
  await newFromMenu(2, 7);
  await act('Tribù');
  const A = await findSpot(); await tapCm(A[0], A[1]);
  await act('Tribù');
  const B = await findSpot(A, 16); await tapCm(B[0], B[1]);
  const S1 = await freeSpot(A, 1.2, 1.9, true);
  await pick('S'); await tapCm(S1[0], S1[1]);
  await ev(() => { DM.capitalOf(DM.game, 0).inv.mat.ferro = 4321; });
  await page.click('#end');
  const before = await ev(() => DM.serialize(DM.game));

  await t.test('la pagina si ricarica: da Gioca → Locale la partita è com’era', async () => {
    await page.reload();
    await page.waitForSelector('[data-m=gioca]');
    await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
    const first = page.locator('.card.slot').first();
    assert.match(await first.innerText(), /2 giocatori · giro 1 · tocca a Giocatore 2/);
    await first.locator('[data-m=continua]').click();
    assert.match(await hud(), /Giocatore 2.*Giro 1/s);
    const after = await ev(() => DM.serialize(DM.game));
    assert.equal(JSON.stringify({ ...JSON.parse(after), saved: 0 }), JSON.stringify({ ...JSON.parse(before), saved: 0 }));
  });

  await t.test('al massimo 3 partite; Elimina fa posto', async () => {
    await page.click('#toMenu'); await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
    while ((await page.locator('.card.slot').count()) < 3) {
      await page.click('[data-m=nuova]'); await noEvents(); await page.click('[data-m=inizia]'); await page.waitForSelector('[data-act=kit]');
      await page.click('#toMenu'); await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
    }
    assert.equal(await page.locator('[data-m=nuova]').count(), 0);
    assert.match(await page.locator('#menu').innerText(), /Hai già 3 partite/);
    await page.locator('[data-m=elimina]').last().click();
    assert.match(await page.locator('#menu').innerText(), /Eliminare questa partita\?/);
    await page.click('[data-m=eliminaNo]');
    assert.equal(await page.locator('.card.slot').count(), 3, 'con No non si elimina');
    await page.locator('[data-m=elimina]').last().click();
    await page.click('[data-m=eliminaSi]');
    assert.match(await page.locator('#menu').innerText(), /Partita eliminata/);
    assert.equal(await page.locator('.card.slot').count(), 2);
    assert.equal(await page.locator('[data-m=nuova]').count(), 1);
    // torno alla partita della prova (la più recente con il giro 1 e tocca a Giocatore 2)
    const card = page.locator('.card.slot', { hasText: 'tocca a Giocatore 2' }).first();
    await card.locator('[data-m=continua]').click();
    assert.match(await hud(), /Giocatore 2.*Giro 1/s);
  });

  await t.test('scarica il file e riaprilo', async () => {
    await side('saveP');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#saveT [data-act=download]')]);
    assert.match(dl.suggestedFilename(), /^damamondo-giro1-.*\.json$/);
    const file = await dl.path();
    await closeSide();
    await page.click('#end'); await page.click('#end');
    assert.match(await hud(), /Giro 2/);
    await page.setInputFiles('#openfile', file);
    await page.waitForSelector('[data-act=fileyes]');
    await act('Sì, apri il file');
    await page.waitForFunction(() => /Partita aperta dal file/.test(document.getElementById('info').innerText));
    assert.match(await hud(), /Giocatore 2.*Giro 1/s);
    assert.equal(await ev(() => DM.capitalOf(DM.game, 0).inv.mat.ferro), 4321);
    await shot('09-salvataggi');
  });

  await t.test('Apri da file dal menu: diventa una partita nuova', async () => {
    await side('saveP');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#saveT [data-act=download]')]);
    const file = await dl.path();
    await closeSide();
    await page.click('#toMenu'); await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
    const n = await page.locator('.card.slot').count();
    if (n >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
    await page.setInputFiles('#menufile', file);
    await page.waitForFunction(() => /Partita aperta dal file/.test(document.getElementById('info').innerText));
    assert.equal(await ev(() => DM.capitalOf(DM.game, 0).inv.mat.ferro), 4321);
  });

  await t.test('un file sbagliato dà un messaggio, non rompe la partita', async () => {
    await page.setInputFiles('#openfile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
    await page.waitForSelector('[data-act=fileyes]');
    await act('Sì, apri il file');
    await page.waitForFunction(() => /Non riesco a caricare/.test(document.getElementById('info').innerText));
    assert.match(await hud(), /Giro 1/);
  });

  await t.test('nessun errore JavaScript nella pagina', () => { assert.deepEqual(errors, []); });
});

test('impostazioni: ingranaggio nel menu e in partita, musica sì/no e volume ricordati', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  await page.locator('#menu .gear').click();
  assert.equal(await page.isVisible('#settings'), true);
  await page.waitForFunction(() => DM.Music.playing, null, { timeout: 3000 });   // dopo un tocco la musica suona (l'audio parte in un attimo)
  await page.fill('#setVol', '40'); await page.dispatchEvent('#setVol', 'input');
  assert.match(await page.locator('#setVolOut').innerText(), /40%/);
  await page.click('#setMusic');
  assert.deepEqual(await ev(() => DM.Music.settings), { music: false, volume: .4 });
  await page.click('#setClose');
  assert.equal(await page.isHidden('#settings'), true);
  await page.reload(); await page.waitForSelector('[data-m=gioca]');
  assert.deepEqual(await ev(() => DM.Music.settings), { music: false, volume: .4 }, 'ricordate dopo la ricarica');
  await page.click('[data-m=gioca]');
  assert.equal(await ev(() => DM.Music.playing), false, 'spenta: non riparte');
  await page.click('[data-m=locale]'); await page.click('[data-m=continua] >> nth=0');
  await page.locator('#hud [data-settings]').click();
  await page.click('#setMusic');
  await page.waitForFunction(() => DM.Music.playing, null, { timeout: 3000 });   // riaccesa in partita
  await page.keyboard.press('Escape');
  assert.equal(await page.isHidden('#settings'), true);
  assert.deepEqual(errors, []);
});

test('posta: pallino delle lettere, Privacy in cima, avviso a comparsa una volta sola e mai in partita', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], freshMail: true });   // telefono nuovo: chi arriva adesso
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  assert.equal(await p.locator('#mailBadge').innerText(), '2');
  await p.click('#mailBtn');
  assert.equal((await p.locator('#mail [data-mail]').evaluateAll(l => l.map(b => b.dataset.mail)))[0], 'privacy', 'la Privacy sempre in cima');
  assert.deepEqual(await p.locator('#mail .mitem.new').evaluateAll(l => l.map(b => b.dataset.mail)), ['privacy', 'benvenuto'], 'da leggere solo queste due');
  await p.click('[data-mail=privacy]');
  assert.match(await p.locator('#mailBody').innerText(), /damamondo\.2@gmail\.com/);
  await p.click('[data-mailback]');
  assert.equal(await p.locator('#mail .mitem.new').count(), 1);
  await p.keyboard.press('Escape');
  assert.equal(await p.isHidden('#mail'), true);
  assert.equal(await p.locator('#mailBadge').innerText(), '1');
  await p.reload(); await p.waitForSelector('[data-m=gioca]');
  assert.equal(await p.locator('#mailBadge').innerText(), '1', 'ricordato dopo la ricarica');
  // una lettera grande nuova: si apre da sola nel menu; "Leggi dopo" la lascia da leggere e non si riapre
  await p.evaluate(() => { DM.MAIL.push({ id: 'prova', date: '2026-12-11', icon: '⏳', title: 'Prova', body: '<p>Novità</p>', big: true }); DM.showMenu('home'); });
  assert.equal(await p.isVisible('#mail'), true);
  assert.match(await p.locator('#mailBody').innerText(), /Novità/);
  await p.click('#mailBtns >> text=Leggi dopo');
  assert.equal(await p.locator('#mailBadge').innerText(), '2');
  await p.evaluate(() => DM.showMenu('home'));
  assert.equal(await p.isHidden('#mail'), true, 'una volta sola');
  // in partita no
  await p.evaluate(() => { DM.MAIL.push({ id: 'prova2', date: '2026-12-12', icon: '🌐', title: 'Prova 2', body: '', big: true }); document.getElementById('game').hidden = false; DM.Mail.menuShown(); });
  assert.equal(await p.isHidden('#mail'), true, 'mai durante una partita');
  await p.evaluate(() => { document.getElementById('game').hidden = true; DM.showMenu('home'); });
  await p.click('#mailBtns >> text=Bello!');
  assert.equal(await p.locator('#mailBadge').innerText(), '2');   // letta la 2, restano Benvenuto e Prova
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('schermata di gioco: mappa a tutto schermo, tendina, riquadro, zoom con due dita', async () => {
  if (await page.locator('#game').isHidden()) {
    await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
    await page.locator('[data-m=continua]').first().click();
  }
  // la mappa occupa tutto lo schermo; niente pagina che scorre
  const vp = await page.locator('#vp').boundingBox(), vw = page.viewportSize();
  assert.ok(vp.width >= vw.width - 1 && vp.height >= vw.height - 1, 'mappa a tutto schermo');
  assert.equal(await ev(() => document.scrollingElement.scrollHeight <= innerHeight + 1), true);
  // tendina: si apre dalla borsa, cambia scheda, si chiude con la X e toccando fuori
  await page.click('#hud [data-side]');
  assert.equal(await page.isVisible('#ecoP'), true);
  for (const tab of ['opt', 'saveP', 'helpP']) {
    await page.click(`#side [data-tab=${tab}]`);
    assert.equal(await page.isVisible('#' + tab), true, tab);
    assert.equal(await page.isVisible('#ecoP'), false);
  }
  assert.match(await page.locator('#helpP').innerText(), /due dita/);
  await page.click('#side .x');
  assert.equal(await page.isHidden('#side'), true);
  await page.click('#hud [data-side]');
  await page.mouse.click(20, 400);   // fuori dal pannello
  assert.equal(await page.isHidden('#side'), true);
  // dal pannello di un edificio: "Banco e acquisti" apre la tendina sul Banco
  await ev(() => { DM.ui.selB = DM.game.sites.find(s => s.o === DM.game.p && s.k === 'cap'); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB && DM.ui.selB.id; DM.redraw(); });
  await act('Banco e acquisti');
  assert.equal(await page.isVisible('#ecoP'), true);
  assert.match(await page.locator('#ecoT').innerText(), /Edificio scelto: Capitale/);
  await page.click('#side .x');
  // il riquadro delle informazioni si riduce e si riallarga
  await page.click('#grip');
  assert.equal(await ev(() => document.getElementById('sheet').classList.contains('min')), true);
  await page.click('#grip');
  assert.equal(await ev(() => document.getElementById('sheet').classList.contains('min')), false);
  // riserva: il numero sul pulsante
  assert.match(await page.locator('#spN').innerText(), /^\d+$/);
  // zoom con due dita (allargando) e con Ctrl + rotellina (stringendo)
  const z0 = await ev(() => DM.ui.Z);
  await ev(() => {
    const v = document.getElementById('vp'), t = (id, x, y) => new Touch({ identifier: id, target: v, clientX: x, clientY: y });
    const fire = (type, ts) => v.dispatchEvent(new TouchEvent(type, { touches: ts, targetTouches: ts, changedTouches: ts, bubbles: true, cancelable: true }));
    fire('touchstart', [t(1, 150, 300), t(2, 230, 300)]);
    fire('touchmove', [t(1, 110, 300), t(2, 270, 300)]);   // dita due volte più lontane
    v.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t(1, 110, 300)], bubbles: true }));
  });
  const z1 = await ev(() => DM.ui.Z);
  assert.ok(Math.abs(z1 / z0 - 2) < .05 || z1 === 48, 'con due dita la mappa si ingrandisce: ' + z0 + ' → ' + z1);
  await ev(() => document.getElementById('vp').dispatchEvent(new WheelEvent('wheel', { deltaY: 140, ctrlKey: true, clientX: 190, clientY: 300, bubbles: true, cancelable: true })));
  assert.ok(await ev(() => DM.ui.Z) < z1, 'Ctrl + rotellina rimpicciolisce');
  assert.deepEqual(errors, []);
});

test('bot: si sceglie nel menu, gioca da solo il suo turno, poi tocca di nuovo a te', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  while ((await page.locator('[data-m=elimina]').count()) >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
  await page.click('[data-m=nuova]');
  await page.click('[data-m=np][data-arg="3"]');
  assert.match(await page.locator('#whoCard').innerText(), /Giocatore 1[\s\S]*Giocatore 2[\s\S]*Giocatore 3/);
  await page.click('[data-m=who][data-arg="1:normale"]');
  await page.click('[data-m=who][data-arg="2:normale"]');
  await page.selectOption('[data-lvl="2"]', 'facile');
  await page.click('[data-m=who][data-arg="2:"]');          // ci ripenso: il 3 è una persona…
  await page.click('[data-m=who][data-arg="2:facile"]');    // …no, bot facile
  assert.match(await page.locator('#whoCard').innerText(), /Ammiraglia Blu[\s\S]*Barone Verde/);
  await page.fill('#seed', '7'); await noEvents(); await page.click('[data-m=inizia]');
  await page.waitForSelector('[data-act=kit]');
  assert.deepEqual(await ev(() => DM.game.bots), [null, 'normale', 'facile']);
  await act('Tribù');
  const A = await findSpot(); await tapCm(A[0], A[1]);
  // i due bot scelgono kit e Capitale da soli
  await page.waitForFunction(() => DM.game.phase === 'play' && DM.game.p === 0 && !DM.botRunning(), null, { timeout: 20000 });
  assert.equal(await ev(() => DM.game.sites.filter(s => s.k === 'cap').length), 3);
  assert.match(await hud(), /Giocatore 1/);
  // fine turno: gioca Ammiraglia Blu; intanto non si può fare niente (solo guardare)
  await page.click('#end');
  await page.waitForFunction(() => DM.game.p === 1);
  assert.match(await hud(), /Ammiraglia Blu/);
  assert.equal(await page.isDisabled('#end'), true);
  assert.match(await info(), /Ammiraglia Blu 🤖 sta giocando/);
  await page.waitForFunction(() => DM.game.p === 0 && !DM.botRunning(), null, { timeout: 60000 });
  assert.match(await hud(), /Giocatore 1.*Giro 2/s);
  assert.ok(await ev(() => DM.game.units.filter(u => u.o === 1).length) > 0, 'il bot ha schierato truppe');
  assert.equal(await page.isDisabled('#end'), false);
  // "Più veloce"
  await page.click('#end');
  await page.waitForFunction(() => DM.game.p === 1);
  await act('Più veloce');
  await page.waitForFunction(() => DM.game.p === 0 && !DM.botRunning(), null, { timeout: 60000 });
  // si esce al menu mentre gioca un bot: rientrando, il bot finisce il suo turno
  await page.click('#end');
  await page.waitForFunction(() => DM.game.p === 1 && (document.querySelector('#toMenu').click(), true));   // subito: con «Più veloce» il turno del bot dura un attimo
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  await page.locator('.card.slot', { hasText: 'tocca a Ammiraglia Blu' }).first().locator('[data-m=continua]').click();
  await page.waitForFunction(() => DM.game.p === 0 && !DM.botRunning(), null, { timeout: 60000 });
  assert.match(await hud(), /Giocatore 1.*Giro 4/s);
  assert.deepEqual(errors, []);
});

test('partita di soli bot: pausa, si toccano truppe ed edifici di tutti (solo da guardare), poi si riprende', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  while ((await page.locator('[data-m=elimina]').count()) >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
  await page.click('[data-m=nuova]');
  await page.click('[data-m=who][data-arg="0:normale"]');
  await page.click('[data-m=who][data-arg="1:normale"]');
  await page.fill('#seed', '7'); await noEvents(); await page.click('[data-m=inizia]');
  // i bot preparano e giocano da soli; la pausa c'è solo perché giocano tutti bot
  await page.waitForFunction(() => DM.game && DM.game.np === 2 && DM.game.bots && DM.game.bots[0] && DM.game.bots[1] && DM.game.phase === 'play' && DM.game.units.length > 3, null, { timeout: 30000 });
  // mentre i bot giocano il messaggio cambia, ma il pulsante resta lo stesso (rifatto a ogni mossa, un tocco poteva andare perso)
  assert.equal(await ev(() => new Promise(r => {
    const f = document.querySelector('#info'), b = f.querySelector('[data-act=botpause]'), t0 = Date.now(), seen = new Set();
    const id = setInterval(() => { seen.add(f.textContent); if (seen.size < 4 && Date.now() - t0 < 15000) return; clearInterval(id); r(seen.size >= 4 && b === f.querySelector('[data-act=botpause]')); }, 50);
  })), true, 'il pulsante Pausa non viene rifatto');
  await page.locator('#info button', { hasText: 'Pausa' }).click();
  assert.match(await info(), /Partita in pausa/);
  const snap = () => ev(() => DM.serialize(DM.game).replace(/"saved":\d+/, ''));
  const stop = await snap();
  await page.waitForTimeout(1500);
  assert.ok(await snap() === stop, 'in pausa i bot non fanno niente');
  // tocco una Capitale (di chiunque): si vede com'è, con il fumetto, ma senza pulsanti per agire
  const cap = await ev(() => { const c = DM.game.sites.find(s => s.k === 'cap'); return [c.x, c.y, DM.game.names[c.o]]; });
  for (let i = 0; i < 15 && !/^Capitale/m.test(await info()); i++) await tapCm(cap[0], cap[1]);
  const pos = await info();
  assert.match(pos, /Capitale.*vita/s);
  assert.match(pos, new RegExp('Edificio di ' + cap[2]));
  assert.doesNotMatch(pos, /Schiera|Collega con strada|Lancia|Banco e acquisti/, 'niente pulsanti per agire');
  assert.equal(await page.isVisible('#bubble'), true);
  // una truppa
  const u = await ev(() => { const v = DM.game.units.find(x => !x.carried); return [v.x, v.y]; });
  for (let i = 0; i < 12 && !/Truppa di|Esercito/.test(await info()); i++) await tapCm(u[0], u[1]);
  assert.match(await info(), /Truppa di|Esercito/);
  assert.doesNotMatch(await info(), /Fai salire|Fai uscire|Deseleziona/);
  // si riprende: i bot vanno avanti
  await page.locator('#info button', { hasText: 'Riprendi' }).click();
  await page.waitForFunction(s => DM.serialize(DM.game).replace(/"saved":\d+/, '') !== s, stop, { timeout: 20000 });
  await page.locator('#info button', { hasText: 'Pausa' }).click();
  await page.click('#toMenu');
  assert.deepEqual(errors, []);
});

test('mappe segrete: numero 0 = la Terra di oggi, messaggio e Esploratore', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  if (await page.locator('[data-m=gioca]').count() === 0) await page.locator('[data-m=home]').first().click();
  assert.match(await page.locator('.explorer[data-m=segreti]').innerText(), /Mappe segrete: 0 di 14/);
  await ev(() => DM.Trophies.reset());   // le partite di prima tra due persone (con il tuo profilo) hanno già dato trofei semplici
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  while ((await page.locator('[data-m=elimina]').count()) >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
  await page.click('[data-m=nuova]');
  await page.click('[data-m=who][data-arg="0:"]'); await page.click('[data-m=who][data-arg="1:"]');   // due persone (il menu ricorda le scelte di prima)
  await page.fill('#seed', '0'); await noEvents(); await page.click('[data-m=inizia]');
  await page.waitForSelector('[data-act=kit]');
  assert.equal(await ev(() => DM.game.map.secret), 'oggi');
  assert.match(await info(), /Hai trovato una mappa segreta: la Terra di oggi!.*1 di 14/s);
  assert.match(await info(), /Lo sapevi\? Circa il 71%/);
  // il Sahara è deserto anche nella pagina
  assert.equal(await ev(() => { const v = DM.SECRET_MASKS.mondo.view; return DM.bAt(DM.game, (10 - v[0]) / (v[1] - v[0]) * 60, (23 - v[2]) / (v[3] - v[2]) * 42); }), 'D');
  await page.click('#toMenu');
  assert.match(await page.locator('.explorer[data-m=segreti]').innerText(), /1 di 14/);
  await page.click('.explorer[data-m=segreti]');
  const list = await page.locator('#menu').innerText();
  assert.match(list, /Esploratore[\s\S]*1 di 14[\s\S]*la Terra di oggi[\s\S]*\?\?\?/);
  assert.equal(await page.locator('ul.secrets li.no').count(), 13);
  // con 1 mappa trovata si vedono 2 indizi (uno in più per ogni mappa trovata)
  assert.equal(await page.locator('ul.secrets li.hint').count(), 2);
  assert.match(list, /Indizio: Zero… e poche terre/);
  assert.match(list, /la Terra di oggi\s*💡 Circa il 71%/);
  assert.match(list, /Trova tutte le 14 mappe segrete \(1 di 14\)/);
  await page.locator('[data-m=home]').first().click();
  // trofeo "Curioso" (prima mappa segreta): si vede nei Trofei e il titolo si sceglie in Personalizza
  assert.match(await page.locator('[data-m=trofei]').innerText(), /Trofei: 1 di \d+/);
  await page.click('[data-m=trofei]');
  assert.match(await page.locator('li.tr.ok').innerText(), /Curioso/);
  assert.equal(await page.locator('li.tr.ok').count(), 1);
  await page.click('.stack [data-m=personalizza]');
  assert.ok(await page.locator('[data-arg="ptitle:minatore"]').isDisabled(), 'premio non ancora vinto');
  // la sigla sta qui (non più nelle Impostazioni): le sigle segrete non si vedono finché non si sbloccano (con la sola Classica niente scheda)
  assert.equal(await page.locator('[data-arg^="theme:"]').count(), 0, 'niente sigle segrete in vista');
  await page.click('[data-arg="ptitle:esploratore"]');
  assert.equal(await page.locator('[data-arg="ptitle:esploratore"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await ev(() => DM.Prefs.get('ptitle')), 'esploratore');
  await page.evaluate(() => DM.Prefs.set({ ptitle: '' }));
  await page.locator('[data-m=home]').first().click();
  assert.deepEqual(errors, []);
});

test('mappa originale: si sblocca con tutte le mappe segrete (numero 6), poi sigla epica e capitale dorata', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  if (await page.locator('[data-m=gioca]').count() === 0) await page.locator('[data-m=home]').first().click();
  // prima dello sblocco il 6 è una mappa normale
  await newFromMenu(2, 6);
  assert.equal(await ev(() => DM.game.map.secret), undefined);
  assert.equal(await ev(() => DM.game.map.opts.orig), undefined);
  assert.equal(await ev(() => DM.game.map.symbol), true, 'prima dello sblocco il 6 è la mappa del simbolo');
  assert.match(await info(), /mappa del simbolo di Damamondo/);
  assert.match(await info(), /non ha ancora detto la sua ultima parola/);
  // il numero dei 9 prima della mappa originale: "troppo grande", e non parte nessuna partita
  await page.click('#toMenu'); await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  while ((await page.locator('[data-m=elimina]').count()) >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
  await page.click('[data-m=nuova]'); await page.fill('#seed', '999999999999999'); await noEvents(); await page.click('[data-m=inizia]');
  assert.match(await page.locator('#seedMsg').innerText(), /troppo grande… per ora/);
  assert.equal(await page.locator('#game').isHidden(), true);
  // più di 15 cifre non si possono scrivere (anche incollando), e le lettere non entrano
  await page.fill('#seed', ''); await page.locator('#seed').pressSequentially('12345678901234567');
  assert.equal(await page.inputValue('#seed'), '123456789012345');
  await page.fill('#seed', '9a9-9999999999999999999');
  assert.equal(await page.inputValue('#seed'), '999999999999999');
  await page.fill('#seed', '12'); await noEvents(); await page.click('[data-m=inizia]'); await page.waitForSelector('[data-act=kit]');
  // tutte le 14 trovate
  await ev(() => localStorage.setItem('damamondo-segreti', JSON.stringify(DM.SECRETS.map(s => s.id))));
  await page.click('#toMenu');
  if (await page.locator('.explorer[data-m=segreti]').count() === 0) await page.locator('[data-m=home]').first().click();
  assert.match(await page.locator('.explorer[data-m=segreti]').innerText(), /14 di 14 🥇/);
  await page.click('.explorer[data-m=segreti]');
  assert.match(await page.locator('#menu').innerText(), /Sbloccata: la mappa originale\. Il suo numero\? 🎲 È la faccia del dado opposta a quella che fa eruttare i vulcani/);
  await shot('orig-esploratore-1');
  // le Impostazioni non hanno i premi (sono in Personalizza), ma hanno il turno dei bot veloce
  await page.click('#menu [data-settings]');
  assert.equal(await page.locator('#setPrize').count(), 0);
  assert.equal(await page.locator('#setGold').count(), 0);
  await page.check('#setBotFast');
  assert.equal(await ev(() => DM.ui.botFast), true);
  await page.uncheck('#setBotFast');
  assert.equal(await ev(() => DM.ui.botFast), false);
  await page.click('#setClose');
  await page.locator('[data-m=home]').first().click();
  await newFromMenu(2, 6);
  assert.equal(await ev(() => DM.game.map.secret), 'originale');
  assert.match(await info(), /Hai trovato la mappa originale di Damamondo.*sigla epica.*capitale dorata/s);
  await shot('orig-mappa');
  // la partita salvata si riprende sulla stessa mappa
  await page.reload(); await page.waitForSelector('[data-m=gioca]');
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  await page.locator('[data-m=continua]').first().click();
  assert.equal(await ev(() => DM.game.map.secret), 'originale');
  // premi (in Personalizza): sigla epica e capitale dorata
  assert.deepEqual(await ev(() => DM.Music.themes.filter(DM.Music.themeOk)), ['classica', 'epica'], 'le sigle dei trofei segreti solo dopo averli vinti');
  // con i trofei segreti: Lampo, Leggenda e Spaziale (si sentono senza errori)
  const trof = await ev(() => localStorage.getItem('damamondo-trofei'));
  await ev(() => ['lampo', 'leggenda', 'spaziale'].forEach(id => DM.Trophies.unlock(id)));
  assert.deepEqual(await ev(() => DM.Music.themes.filter(DM.Music.themeOk)), ['classica', 'epica', 'lampo', 'leggenda', 'spaziale']);
  for (const t of ['lampo', 'leggenda', 'spaziale']) {
    await ev(t => DM.Music.setTheme(t), t);
    assert.equal(await ev(() => DM.Music.theme), t);
    const rms = await ev(async t => { const b = await DM.Music.render(6, [], null, t); const d = b.getChannelData(0); let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length); }, t);
    assert.ok(rms > .005, t + ' suona');
  }
  await ev(t => { if (t === null) localStorage.removeItem('damamondo-trofei'); else localStorage.setItem('damamondo-trofei', t); }, trof);
  assert.equal(await ev(() => DM.Music.theme), 'classica', 'senza il trofeo torna la sigla classica');
  await ev(() => { DM.Music.setTheme('epica'); DM.Prefs.set({ gold: true, pcap: '' }); });
  assert.deepEqual(await ev(() => [DM.Prefs.get('theme'), DM.Prefs.get('gold')]), ['epica', true]);
  // la capitale dorata si disegna (anche nel disegno: un punto della stella è oro, non del colore del giocatore)
  const G = await ev(() => { const G = DM.game; return G.sites.filter(s => s.k === 'cap').length; });
  if (!G) {   // capitali non ancora messe: le mettono i bot per fare prima
    await ev(() => { DM.setBot(DM.game, 0, 'normale'); DM.setBot(DM.game, 1, 'normale'); while (DM.game.phase !== 'play') DM.botSetup(DM.game); DM.setBot(DM.game, 0, ''); DM.setBot(DM.game, 1, ''); DM.redraw(); });
  }
  assert.equal(await ev(() => DM.goldCap(DM.game, 0)), true);
  const px = await ev(() => {
    const cap = DM.game.sites.find(s => s.k === 'cap' && s.o === 0), cv = document.createElement('canvas'); cv.width = cv.height = 100;
    const cx = cv.getContext('2d'); cx.setTransform(10, 0, 0, 10, 50 - cap.x * 10, 50 - cap.y * 10);
    DM.drawSite(cx, DM.game, cap, 10, false); return Array.from(cx.getImageData(50, 50, 1, 1).data);
  });
  assert.ok(px[0] > 200 && px[1] > 150 && px[2] < 120, 'oro: ' + px);
  await page.evaluate(() => DM.focusMap && DM.focusMap(DM.game.sites.find(s => s.k === 'cap').x, DM.game.sites.find(s => s.k === 'cap').y));
  await shot('orig-capitale');
  // la sigla epica si "registra" senza errori e non satura
  const peak = await ev(async () => { const b = await DM.Music.render(8, [], null, true); let m = 0; for (let c = 0; c < 2; c++) for (const v of b.getChannelData(c)) m = Math.max(m, Math.abs(v)); return m; });
  assert.ok(peak > .05 && peak < 1, 'picco ' + peak);
  // l'Esploratore mostra la catena completa
  await page.click('#toMenu'); await page.click('.explorer[data-m=segreti]');
  assert.match(await page.locator('#menu').innerText(), /Trovata la mappa originale[\s\S]*Premi: la sigla epica[\s\S]*soli 9/);
  await page.locator('[data-m=home]').first().click();
  await newFromMenu(2, 999999999999999);
  assert.deepEqual(await ev(() => [DM.game.seed, DM.game.map.symbol]), [999999999999999, true]);
  assert.doesNotMatch(await info(), /ultima parola/, 'col numero dei 9 niente indizio');
  await page.click('#toMenu');
  // in Personalizza: la Classica e la Epica, le altre (ancora chiuse) non si vedono
  await ev(() => DM.showMenu('personalizza'));
  assert.deepEqual(await page.locator('#menuBody [data-arg^="theme:"]').evaluateAll(b => b.map(x => x.dataset.arg)), ['theme:classica', 'theme:epica']);
  await ev(() => DM.showMenu('home'));
  await page.click('.explorer[data-m=segreti]');
  await ev(() => { localStorage.removeItem('damamondo-segreti'); DM.Prefs.set({ theme: 'classica', gold: false }); });
  await page.locator('[data-m=home]').first().click();
  assert.deepEqual(errors, []);
});

test('computer: la mappa si trascina col mouse, e il trascinamento non conta come clic', async () => {
  await newFromMenu(2);
  await page.click('#grip');   // la scelta del kit occupa quasi tutto lo schermo: si abbassa il riquadro per guardare la mappa
  for (let i = 0; i < 3; i++) await page.click('#zi');
  const box = await page.locator('#vp').boundingBox();
  const before = await ev(() => [document.getElementById('vp').scrollLeft, document.getElementById('vp').scrollTop, DM.ui.msg]);
  const cx = box.x + box.width / 2, cy = box.y + box.height * .35;
  await page.mouse.move(cx, cy); await page.mouse.down();
  await page.mouse.move(cx - 60, cy - 40, { steps: 5 }); await page.mouse.move(cx - 120, cy - 80, { steps: 5 });
  await page.mouse.up();
  const after = await ev(() => [document.getElementById('vp').scrollLeft, document.getElementById('vp').scrollTop, DM.ui.msg, DM.game.phase]);
  assert.ok(Math.abs(after[0] - before[0] - 120) < 3 && Math.abs(after[1] - before[1] - 80) < 3, 'spostata: ' + before + ' → ' + after);
  assert.equal(after[2], before[2], 'nessun clic sulla mappa');
  // la rotellina ingrandisce (senza Ctrl) e rimpicciolisce
  const z1 = await ev(() => DM.ui.Z);
  await page.mouse.move(cx, cy); await page.mouse.wheel(0, -200); await page.waitForTimeout(100);
  const z2 = await ev(() => DM.ui.Z);
  assert.ok(z2 > z1 * 1.1, 'rotellina in su: ingrandisce ' + z1 + ' → ' + z2);
  await page.mouse.wheel(0, 200); await page.waitForTimeout(100);
  assert.ok(Math.abs(await ev(() => DM.ui.Z) - z1) < .5, 'rotellina in giù: torna com’era');
  const t0 = Date.now(); for (let i = 0; i < 25; i++) await page.mouse.wheel(0, -200);
  assert.equal(await ev(() => DM.ui.Z), 96);
  assert.ok(Date.now() - t0 < 8000, 'ingrandire al massimo non è lento: ' + (Date.now() - t0) + ' ms');
  // un clic normale (senza trascinare) funziona ancora: dopo il kit, il clic prova a mettere la Capitale
  await page.click('#grip');   // si riapre il riquadro per scegliere il kit
  await act('Tribù');
  await ev(() => { DM.ui.msg = 'prima'; });
  await page.mouse.click(cx, cy);
  assert.notEqual(await ev(() => DM.game.phase === 'cap' && DM.game.sites.length === 0 ? DM.ui.msg : 'capitale messa'), 'prima');
  assert.deepEqual(errors, []);
});

test('modalità Classico: si sblocca con la mappa originale, 5 biomi, kit unico, niente Banco, soldi da tutte le città', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  if (await page.locator('[data-m=gioca]').count() === 0) await page.locator('[data-m=home]').first().click();
  const go = async () => {
    await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
    while ((await page.locator('[data-m=elimina]').count()) >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
    await page.click('[data-m=nuova]');
  };
  // prima dello sblocco la scelta non c'è
  await ev(() => localStorage.removeItem('damamondo-segreti'));
  await go();
  assert.equal(await page.locator('[data-m=mode][data-arg=classico]').count(), 0, 'il Classico non c’è ancora (Damamondo e Zombie sì)');
  await page.locator('[data-m=locale]').first().click(); await page.locator('[data-m=gioca]').first().click().catch(() => {});
  await page.locator('[data-m=home]').first().click().catch(() => {});
  await ev(() => localStorage.setItem('damamondo-segreti', JSON.stringify(DM.SECRETS.map(s => s.id).concat('originale'))));
  await page.reload(); await page.waitForSelector('[data-m=gioca]');
  await go();
  await page.click('[data-m=mode][data-arg=classico]');
  assert.equal(await page.locator('#hum').count(), 0, 'nel Classico niente umidità, temperatura, varietà');
  // ora anche nel Classico si può scegliere Persona o Bot (qui due persone)
  assert.equal(await page.locator('#whoCard [data-m=who]').count(), 4);
  await page.click('[data-m=who][data-arg="0:"]'); await page.click('[data-m=who][data-arg="1:"]');
  await page.fill('#seed', '12'); await noEvents(); await page.click('[data-m=inizia]');
  await page.waitForSelector('[data-act=kit]');
  assert.deepEqual(await ev(() => [DM.mode, DM.game.map.opts.mode, DM.KITS.length]), ['classico', 'classico', 1]);
  assert.equal(await ev(() => [...new Set(DM.game.map.cells)].map(c => DM.BIOMES[c]).filter(b => !'PSFMA'.includes(b)).length), 0);
  // kit e Capitale per tutti e due
  for (let i = 0; i < 2; i++) {
    await act('Classico');
    const P = await findSpot(i ? await ev(() => { const c = DM.capitalOf(DM.game, 0); return [c.x, c.y]; }) : null, 16);
    await tapCm(P[0], P[1]);
  }
  await page.waitForFunction(() => DM.game.phase === 'play');
  // il negozio: niente Banco, niente Carri/miniere/Aeroporti; si compra in Città con i soldi della Capitale
  const city = await ev(() => { const c = DM.capitalOf(DM.game, 0); const s = DM.addSite(DM.game, 0, 'citta', c.x + 1.4, c.y); DM.ui.selB = s; DM.ui.sel = null; DM.ui.more = true; DM.ui.moreFor = DM.ui.selB && DM.ui.selB.id; DM.redraw(); return [s.x, s.y]; });
  await side('ecoP');
  assert.equal(await page.locator('#ecoTab').innerText(), 'Negozio');
  assert.equal(await page.locator('#bancoBox').isHidden(), true);
  const shopTxt = await page.locator('#shop').innerText();
  assert.doesNotMatch(shopTxt, /Carro|Miniera|Aeroporto|Coltivazione|Ignifuga/);
  assert.doesNotMatch(shopTxt, /Pezzo di ponte liv\. 2/);
  await page.locator('#shop button[data-arg=S]').click();
  assert.equal(await ev(() => DM.moneyOf(DM.game, 0)), 29000);
  await closeSide();
  assert.match(shopTxt, /Sottomarino[\s\S]*Difese[\s\S]*Mina[\s\S]*Pezzo di muro[\s\S]*Miglioramenti[\s\S]*Miglioramento ponte[\s\S]*miglioramenti di muro[\s\S]*Miglioramento mina[\s\S]*Congelamento/i);
  // mina e muro dalla riserva, poi il muro si tocca e si migliora
  await ev(() => { const G = DM.game, q = G.players[0]; q.res.mina = 1; q.res.muro = 2; DM.capitalOf(G, 0).inv.mat.upg_muro = 5; DM.capitalOf(G, 0).inv.mon = 100000; DM.redraw(); });
  const C0 = await ev(() => { const c = DM.capitalOf(DM.game, 0); return [c.x, c.y]; });
  const U0 = await ev(([x, y]) => { const u = DM.addUnit(DM.game, 'S', 0, x, y + 1.3); DM.redraw(); return [u.x, u.y]; }, C0);
  await pick('mina');
  await tapCm(U0[0], U0[1] + .7);
  assert.match(await info(), /Mina posata/);
  assert.equal(await ev(() => DM.game.mines.length), 1);
  await pick('muro');
  await tapCm(C0[0] - 1, C0[1] - .9); await tapCm(C0[0] - 1, C0[1] + .9);
  assert.match(await info(), /Muro costruito: 2 pezzi/);
  await pick('');
  const W = await ev(() => { const w = DM.game.walls[0]; return [w.x, w.y]; });
  await tapCm(W[0], W[1]);
  assert.match(await info(), /Muro · vita 2\.?000/);
  // il miglioramento si usa dalla Capitale, toccando il muro
  await ev(() => { DM.ui.selB = DM.capitalOf(DM.game, 0); DM.ui.selW = null; DM.ui.more = true; DM.ui.moreFor = DM.ui.selB && DM.ui.selB.id; DM.redraw(); });
  await act('Usa Miglioramento muro');
  await tapCm(W[0], W[1]);
  assert.match(await info(), /Muro migliorato/);
  await tapCm(W[0], W[1]);
  assert.match(await info(), /Fai scattare il congelamento/);
  await shot('classico-difese');
  // spostare soldi dalla Capitale alla Città
  await ev(([x, y]) => { DM.ui.selB = DM.game.sites.find(s => s.k === 'citta' && Math.hypot(s.x - x, s.y - y) < .1); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB && DM.ui.selB.id; DM.redraw(); }, city);
  await page.fill('#mq', '5000'); await act('Porta qui dalla Capitale');
  assert.match(await info(), /Spostati 5\.?000 soldi dalla Capitale/);
  // una carta pescata: compare la finestrella, OK la chiude
  await ev(() => { DM.rand = () => .35; DM.drawCard(DM.game, 'M', [DM.addUnit(DM.game, 'S', 0, 30, 20), DM.addUnit(DM.game, 'S', 0, 30, 20.1)]); DM.rand = Math.random; DM.redraw(); });
  assert.equal(await page.locator('#cardPop').isHidden(), false);
  assert.match(await page.locator('#cardPop').innerText(), /Carta Montagna[\s\S]*slavine[\s\S]*2 truppe muoiono/i);
  await shot('classico-carta');
  await page.locator('#cardPop button').click();
  assert.equal(await page.locator('#cardPop').isHidden(), true);
  // mappe "a matita" e "pergamena": premi dei trofei del Classico, solo nelle partite Classico
  const trof = await ev(() => localStorage.getItem('damamondo-trofei'));
  await ev(() => { DM.Prefs.set({ pmap: 'matita' }); DM.redraw(); });
  assert.equal(await ev(() => DM.mapTheme()), '', 'senza il trofeo Nostalgico niente mappa a matita');
  await ev(() => { DM.Trophies.unlock('nostalgico'); DM.Trophies.unlock('fortunato'); DM.ui.selB = null; DM.redraw(); });
  assert.equal(await ev(() => DM.mapTheme()), 'matita');
  await page.waitForTimeout(300); await shot('classico-matita');
  await ev(() => { DM.Prefs.set({ pmap: 'pergamena' }); DM.redraw(); });
  assert.equal(await ev(() => DM.mapTheme()), 'pergamena');
  await page.waitForTimeout(300); await shot('classico-pergamena');
  await ev(() => { const m = DM.mode; DM.mode = 'normale'; const r = DM.mapTheme(); DM.mode = m; return r; }).then(r => assert.equal(r, '', 'fuori dal Classico la mappa resta normale'));
  await ev(t => { DM.Prefs.set({ pmap: '' }); if (t === null) localStorage.removeItem('damamondo-trofei'); else localStorage.setItem('damamondo-trofei', t); DM.redraw(); }, trof);
  // la partita salvata si riprende in Classico; una partita normale rimette tutto com'era
  await page.reload(); await page.waitForSelector('[data-m=gioca]');
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  assert.match(await page.locator('.slot').first().innerText(), /Classico/);
  await page.locator('[data-m=continua]').first().click();
  assert.equal(await ev(() => DM.mode), 'classico');
  // le regole del Classico si leggono nel menu Regole
  await page.click('#toMenu'); await page.locator('[data-m=home]').first().click().catch(() => {});
  await page.click('[data-m=regole]');
  assert.match(await page.locator('.rules').innerText(), /Modalità Damamondo Classico[\s\S]*più della metà[\s\S]*pioggia di meteoriti/);
  assert.match(await page.locator('.rules').innerText(), /250\.000/, 'il regolamento normale resta normale');
  await page.locator('[data-m=home]').first().click();
  await ev(() => { localStorage.removeItem('damamondo-segreti'); });
  assert.deepEqual(errors, []);
});

test('profilo: crea, codice, secondo profilo, ospite in Nuova partita', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  if (await page.locator('[data-m=gioca]').count() === 0) await page.locator('[data-m=home]').first().click();
  await page.click('[data-m=profilo]');
  await page.fill('#pname', 'Prova'); await page.click('[data-m=pcrea]');
  await page.click('[data-m=pcodice]');
  const code = await page.locator('#mycode').innerText();
  assert.deepEqual(await ev(c => DM.readProfileCode(c) && DM.readProfileCode(c).name, code), 'Prova');
  // secondo profilo (vuoto), poi si torna al primo
  await page.click('[data-m=pnuovo]'); await page.fill('#pname2', 'Secondo'); await page.click('[data-m=pnuovoSi]');
  assert.equal(await ev(() => DM.Profiles.me().name), 'Secondo');
  const code2 = await ev(() => DM.Profiles.code());
  await page.click('[data-m=pusa]');
  assert.equal(await ev(() => DM.Profiles.me().name), 'Prova');
  // nuova partita: il secondo profilo come amico ospite (col suo codice)
  await page.locator('[data-m=home]').first().click();
  assert.match(await page.locator('.profbtn').innerText(), /Prova/);
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  while ((await page.locator('[data-m=elimina]').count()) >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
  await page.click('[data-m=nuova]');
  await page.click('[data-m=who][data-arg="0:"]'); await page.click('[data-m=who][data-arg="1:"]');
  await page.selectOption('[data-prof="1"]', 'guest'); await page.fill('[data-gcode="1"]', code2);
  await noEvents(); await page.click('[data-m=inizia]');
  await page.waitForSelector('[data-act=kit]');
  assert.deepEqual(await ev(() => DM.game.names), ['Prova', 'Secondo']);
  assert.match(await hud(), /Prova/);
  await page.click('#toMenu');
  await ev(() => { localStorage.removeItem('damamondo-profili'); });
  assert.deepEqual(errors, []);
});

test('tutorial: il Generale guida una partita intera, dal kit alla vittoria (trofeo Allievo)', async () => {
  const step = () => ev(() => DM.Tutorial.step);
  const want = async (id) => { for (let i = 0; i < 100; i++) { if (await step() === id) return; await page.waitForTimeout(100); } throw new Error('atteso ' + id + ', sono a ' + await step() + ' msg=' + await ev(() => DM.ui.msg + ' choice=' + (DM.ui.choice && DM.ui.choice.title) + ' mode=' + DM.ui.mode + ' tap=' + (() => { const r = document.getElementById('c').getBoundingClientRect(), e = DM.game.units.find(u => u.tutShoot); if (!e) return 'nemico morto'; const el = document.elementFromPoint(r.left + e.x / DM.W * r.width, r.top + e.y / DM.H * r.height); return el ? (el.id || el.className) : '-'; })())); };
  const tapCm = async (x, y) => { const box = await page.locator('#c').boundingBox(), Z = await ev(() => DM.ui.Z); await page.touchscreen.tap(box.x + x * Z, box.y + y * Z); await page.waitForTimeout(350); };
  const settle = async () => { for (let i = 0; i < 80; i++) { if (!(await ev(() => DM.FX.busy || DM.botRunning()))) break; await page.waitForTimeout(100); } };
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  if (await page.locator('[data-m=gioca]').count() === 0) await page.locator('[data-m=home]').first().click();
  const trof = await ev(() => localStorage.getItem('damamondo-trofei'));
  await page.click('[data-m=gioca]');
  await page.locator('[data-m=tutorial]').first().click();
  await want('intro'); 
  await page.click('[data-tut=next]');
  await want('kit'); 
  await page.locator('#info [data-act=kit]').first().click();
  await want('cap'); 
  const A = await ev(() => DM.Tutorial.A);
  await settle(); await page.waitForTimeout(300); await settle();
  await tapCm(A[0] + 3, A[1]); assert.match(await ev(() => DM.ui.msg), /dentro il cerchio/);
  await tapCm(A[0], A[1]); await settle();
  await want('res'); 
  await pick('S');
  await want('deploy'); 
  for (const [dx, dy] of [[1.1, .4], [1.1, -.5], [.4, 1.2]]) { await tapCm(A[0] + dx, A[1] + dy); await settle(); }
  await want('sel'); 
  let u = await ev(() => { const B = DM.Tutorial.B; const s = DM.game.units.filter(u => u.o === 0 && u.t === 'S').sort((a, b) => Math.hypot(a.x - B[0], a.y - B[1]) - Math.hypot(b.x - B[0], b.y - B[1]))[0]; return [s.x, s.y]; });
  await tapCm(u[0], u[1]);
  await want('move'); 
  await tapCm(u[0] + 1.3, u[1]); await settle();
  await want('end'); 
  await page.click('#end'); await settle(); await page.waitForTimeout(500); await settle();
  await want('shoot1'); 
  u = await ev(() => { const s = DM.game.units.filter(u => u.o === 0 && u.t === 'S').sort((a, b) => b.x - a.x)[0]; return [s.x, s.y]; });
  await tapCm(u[0], u[1]);
  await want('shoot2'); 
  await page.click('#bubble [data-act=shootu]');
  await want('shoot3'); 
  const e = await ev(() => { const e = DM.game.units.find(u => u.tutShoot); return [e.x, e.y]; });
  for (let i = 0; i < 3 && await step() === 'shoot3'; i++) { await tapCm(e[0], e[1]); await settle(); }   // se il tocco arriva mentre finisce un'animazione, si ritocca
  if (await ev(() => !!DM.ui.choice)) { await page.locator('#info [data-act=choose]').first().click(); await settle(); }
  await want('army1'); 
  const P0 = await ev(() => { const c = DM.capitalOf(DM.game, 0); return DM.game.units.filter(u => u.o === 0 && u.t === 'S').sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, 2).map(u => [u.x, u.y]); });
  await tapCm(P0[0][0], P0[0][1]);
  await want('army1b');
  await page.click('#bubble [data-act=armyu]');
  await want('army2'); 
  const pair = await ev(() => DM.game.units.filter(u => u.o === 0 && u.t === 'S' && !u.m).sort((a, b) => a.x - b.x).map(u => [u.x, u.y]));
  const P = await ev(() => { const c = DM.capitalOf(DM.game, 0); return DM.game.units.filter(u => u.o === 0 && u.t === 'S').sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, 2).map(u => [u.x, u.y]); });
  for (let i = 0; i < 3 && await ev(() => DM.ui.mode === 'army' && DM.ui.pick.length < 2); i++) { await tapCm(P0[1][0], P0[1][1]); await settle(); }   // un tocco durante un'animazione la salta soltanto: si ritocca
  void P; void pair;
  await page.click('#info [data-act=armyok]'); await settle();
  await want('mine1'); 
  await pick('min');
  await want('mine2'); 
  const ms = await ev(() => { const c = DM.capitalOf(DM.game, 0); for (const r of [1.6, 2.2, 1.2, 2.8]) for (let a = 0; a < 16; a++) { const x = c.x + Math.cos(Math.PI + a * Math.PI / 8) * r, y = c.y + Math.sin(Math.PI + a * Math.PI / 8) * r; if (!DM.mineError(DM.game, x, y)) return [x, y]; } });
  await tapCm(ms[0], ms[1]); await settle();
  if (await ev(() => !!DM.ui.mineAt)) await page.locator('#info [data-act=minedie]').first().click();
  await settle();
  await want('cart1'); 
  const mm = await ev(() => { const s = DM.game.sites.find(s => s.k === 'min'); return [s.x, s.y]; });
  await tapCm(mm[0], mm[1]);
  await want('cart2'); 
  await page.locator('#info [data-act=load]').first().click(); await settle();
  await want('cart3'); 
  await page.click('[data-tut=next]');
  await want('shop1'); 
  const C = await ev(() => { const c = DM.capitalOf(DM.game, 0); return [c.x, c.y]; });
  await tapCm(C[0], C[1]);
  await want('shop2'); 
  await page.locator('#bubble [data-act=shopopen]').click();
  await want('shop3'); 
  await page.locator('#shop [data-act=buyk][data-arg=S]').click(); await settle();
  await want('end2'); await page.waitForTimeout(1100); 
  await page.click('#end'); await settle(); await page.waitForTimeout(500); await settle();
  await want('bomb1'); 
  await tapCm(C[0], C[1]);
  await want('bomb2'); 
  await page.locator('#bubble [data-act=bombmode]').first().click();
  await want('bomb3'); 
  const ea = await ev(() => { const u = DM.game.units.find(u => u.tutBomb); return [u.x, u.y]; });
  await tapCm(ea[0], ea[1]); await settle();
  await want('end3'); 
  await page.click('#end'); await settle(); await page.waitForTimeout(500); await settle();
  await want('fin1'); 
  await tapCm(C[0], C[1]);
  await want('fin2');
  await page.locator('#bubble [data-act=bombmode]').first().click();
  await want('fin3'); 
  const ec = await ev(() => { const c = DM.capitalOf(DM.game, 1); return [c.x, c.y]; });
  await tapCm(ec[0], ec[1]); await settle(); if (await ev(() => !!DM.ui.choice)) { await page.locator('#info [data-act=choose]').first().click(); await settle(); }
  await want('win'); await page.waitForTimeout(800); 
  assert.equal(await page.locator('#tutArrow').isHidden(), true, 'alla vittoria niente freccia');
  assert.equal(await ev(() => DM.Trophies.has('allievo')), true);
  assert.equal(await ev(() => DM.Trophies.has('lampo')), false, 'il tutorial non dà altri trofei');
  await page.click('[data-tut=menu]');
  assert.equal(await page.locator('#tutBox').isHidden(), true);
  assert.equal(await ev(() => DM.Slots.list().some(s => /Nemico/.test(s.text))), false, 'il tutorial non si salva');
  await ev(t => { if (t === null) localStorage.removeItem('damamondo-trofei'); else localStorage.setItem('damamondo-trofei', t); }, trof);
  assert.deepEqual(errors, []);
});

test('modalità Zombie: dal menu, tane, ondate, negozio con soli soldi, fine con le ondate superate e il record', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  if (await page.locator('[data-m=gioca]').count() === 0) await page.locator('[data-m=home]').first().click();
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  while ((await page.locator('[data-m=elimina]').count()) >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
  await page.click('[data-m=nuova]');
  await page.click('[data-m=mode][data-arg=zombie]');
  assert.equal(await page.locator('#whoCard').count(), 0, 'niente "Chi gioca": sei solo contro gli zombi');
  assert.match(await page.locator('#menu').innerText(), /Livello[\s\S]*Facile[\s\S]*Normale[\s\S]*Difficile[\s\S]*Record/);
  await page.click('[data-m=zlvl][data-arg=difficile]');
  await page.fill('#seed', '33'); await page.click('[data-m=inizia]');
  await page.waitForSelector('[data-act=kit]');
  assert.deepEqual(await page.locator('#info [data-act=kit]').allInnerTexts(), ['Sopravvissuto']);
  await page.locator('[data-act=kit]').first().click();
  const P = await ev(() => { const G = DM.game; for (let y = 5; y < 37; y++) for (let x = 5; x < 55; x++) if (!DM.capitalSpotError(G, x, y, 2) && DM.bAt(G, x, y) === 'P') return [x, y]; });
  await ev(([x, y]) => DM.focusMap(x, y), P);
  await tapCm(P[0], P[1]);
  assert.match(await info(), /tane degli zombi/);
  assert.deepEqual(await ev(() => [DM.isZombie(), DM.game.zb.lvl, DM.game.sites.filter(s => s.k === 'tana').length > 0, DM.game.players[0].res.T]), [true, 'difficile', true, 1]);
  assert.match(await page.locator('#hud').innerText(), /Ondata 1 · Mosse 0\/3 · Spari 0\/5/);
  await page.click('#end');
  await page.waitForFunction(() => DM.game.p === 0 && DM.game.round === 2, null, { timeout: 20000 });
  assert.ok(await ev(() => DM.game.units.some(u => u.o === 1 && u.t === 'Z')), 'è arrivata la prima ondata');
  // negozio: niente Banco, solo soldi
  await ev(() => { DM.ui.selB = DM.capitalOf(DM.game, 0); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); });
  await side('ecoP');
  assert.equal(await page.locator('#ecoTab').innerText(), 'Negozio');
  assert.equal(await page.locator('#bancoBox').isHidden(), true);
  assert.doesNotMatch(await page.locator('#shop').innerText(), /rame|piombo|petrolio|Miniera/);
  await closeSide();
  await shot('zombie');
  // la Capitale cade: vincono gli zombi, ondate superate e record
  await ev(() => { localStorage.removeItem('damamondo-zombi'); DM.destroySite(DM.game, DM.capitalOf(DM.game, 0)); DM.redraw(); });
  assert.match(await info(), /Gli zombi hanno vinto[\s\S]*Hai superato 1 ondata \(livello Difficile\)[\s\S]*Nuovo record/);
  assert.equal(await ev(() => DM.ZombieRecord.get('difficile')), 1);
  // la schermata finale degli zombi: niente classifica, le ondate in grande; «Mappa» la chiude
  await page.waitForSelector('#finale:not([hidden])');
  assert.match(await page.locator('#finale').innerText(), /Gli zombi hanno vinto[\s\S]*Hai superato 1 ondata · 🏅 nuovo record!/); assert.equal(await page.locator('.fin-list').count(), 0);
  await page.click('[data-fin=mappa]');
  await ev(() => localStorage.removeItem('damamondo-zombi'));
  await page.click('#toMenu');
  assert.deepEqual(errors, []);
});

test('zombie: Capitale su un’isoletta → il Generale compare con il fumetto, "Scelgo un altro posto" o "Sì, qui"', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  await ev(() => {
    const isle = (x, y) => Math.hypot(x - 12, y - 20) < 2.5 || (x > 25 && x < 55 && y > 4 && y < 38) ? 'P' : 'S';
    const map = DM.mapFromFn(isle); map.opts.mode = 'zombie';
    const G = DM.newGame(map.opts, 1, map); DM.setPlayers(G, 2); DM.setBot(G, 1, 'normale');
    G.names[1] = 'Zombi'; G.zb = { o: 1, lvl: 'normale', nests: 3, regrow: [], pause: 0, best: 0, kills: 0, killed: {} };
    DM.chooseKit(G, 0); DM.playGame(G, null);
  });
  await ev(() => DM.focusMap(12, 20));
  await tapCm(12, 20);
  assert.equal(await page.locator('#tutBox').isVisible(), true);
  assert.match(await page.locator('#tutBox p').innerText(), /fin troppo sicuro/);
  assert.equal(await page.locator('#tutArrow').isVisible(), true, 'la freccia indica il punto');
  await page.click('[data-say="1"]');   // Scelgo un altro posto
  assert.equal(await page.locator('#tutBox').isHidden(), true);
  assert.equal(await ev(() => DM.game.phase), 'cap');
  await tapCm(12, 20);
  await page.click('[data-say="0"]');   // Sì, qui
  assert.deepEqual(await ev(() => [DM.game.phase, DM.game.zb.isle]), ['play', true]);
  assert.equal(await page.locator('#tutBox').isHidden(), true);
  await page.click('#toMenu');
  assert.deepEqual(errors, []);
});

test('impostazioni: la versione del gioco (impronta del codice e data di pubblicazione)', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  await ev(() => DM.openSettings());
  assert.match(await page.locator('#setVersion').innerText(), /^Versione [0-9a-f]{6} · pubblicata il \d+ \w+ alle \d\d:\d\d$/);
  assert.equal(await ev(() => DM.VERSION.length), 12);
  await page.click('#setClose');
  assert.deepEqual(errors, []);
});

test('zombie: l’Ondata Ultra la annuncia il Generale con il fumetto', async () => {
  await ev(() => {
    const isle = (x, y) => Math.hypot(x - 12, y - 20) < 3 || (x > 25 && x < 55 && y > 4 && y < 38) ? 'P' : 'S';
    const map = DM.mapFromFn(isle); map.opts.mode = 'zombie';
    const G = DM.newGame(map.opts, 1, map); DM.setPlayers(G, 2); DM.setBot(G, 1, 'normale');
    G.names[1] = 'Zombi'; G.zb = { o: 1, lvl: 'normale', nests: 3, regrow: [], pause: 0, best: 0, kills: 0, killed: {} };
    DM.chooseKit(G, 0); DM.placeCapital(G, 12, 20); DM.placeCapital(G, 12, 20);
    DM.capitalOf(G, 0).hp = 1e7; G.round = 3; G.zb.trapAt = 3;
    DM.playGame(G, null);
  });
  await page.click('#end');
  await page.waitForFunction(() => DM.game.p === 0 && !DM.botRunning() && !DM.FX.busy, null, { timeout: 30000 });
  await page.waitForSelector('#tutBox:not([hidden])');
  assert.match(await page.locator('#tutBox p').innerText(), /ONDATA ULTRA![\s\S]*nuotare/);
  await page.click('[data-say="0"]');
  assert.equal(await page.locator('#tutBox').isHidden(), true);
  assert.equal(await ev(() => DM.game.zb.alert), null);
  await page.click('#toMenu');
  assert.deepEqual(errors, []);
});

test('consegna: toccando l’edificio di un altro con un tuo Carro carico vicino si può scaricare (regalo)', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  const at = await ev(() => {
    const G = DM.newGame({}, 7); DM.setPlayers(G, 2);
    let p = null; for (let y = 6; y < 36 && !p; y++) for (let x = 6; x < 50 && !p; x++) if (!DM.capitalSpotError(G, x, y, 2) && DM.bAt(G, x, y) === 'P' && DM.bAt(G, x + 2, y) === 'P') p = [x, y];
    DM.chooseKit(G, 0); DM.placeCapital(G, p[0], p[1]); DM.chooseKit(G, 0);
    for (let y = 4; y < 38 && G.phase !== 'play'; y++) for (let x = 4; x < 56 && G.phase !== 'play'; x++) if (!DM.capitalSpotError(G, x, y, 2)) DM.placeCapital(G, x, y);
    const acc = DM.addSite(G, 1, 'acc', p[0] + 2, p[1]);
    const c = DM.addUnit(G, 'C', 0, p[0] + 2.6, p[1]); c.cg = { mon: 30000, mat: {} };
    DM.playGame(G, null); DM.ui.Z = 30; DM.redraw(); DM.focusMap(p[0] + 2, p[1]);
    return [acc.x, acc.y];
  });
  await tapCm(at[0], at[1] - .1);
  assert.match(await info(), /Consegna a Giocatore 2/);
  assert.equal(await page.locator('#info [data-act=load]').count(), 0, 'dagli altri non si carica');
  await page.locator('#info [data-act=unload]', { hasText: 'Scarica tutto' }).click();
  assert.match(await info(), /Consegnato a Giocatore 2/);
  assert.equal(await ev(() => DM.game.sites.find(s => s.k === 'acc').inv.mon), 30000);
  await page.click('#toMenu');
  assert.deepEqual(errors, []);
});

test('Medioevo: il Mago nel fumetto, solo ✨ Cura (non combatte); il fumetto si fa da parte e le truppe vicine guariscono', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  const at = await ev(() => {
    const G = DM.newGame({ mode: 'medioevo' }, 7); DM.setPlayers(G, 2);
    let p = null; for (let y = 6; y < 36 && !p; y++) for (let x = 6; x < 50 && !p; x++) if (!DM.capitalSpotError(G, x, y, 2) && DM.bAt(G, x, y) === 'P' && DM.bAt(G, x + 2, y) === 'P') p = [x, y];
    DM.chooseKit(G, 0); DM.placeCapital(G, p[0], p[1]); DM.chooseKit(G, 0);
    for (let y = 4; y < 38 && G.phase !== 'play'; y++) for (let x = 4; x < 56 && G.phase !== 'play'; x++) if (!DM.capitalSpotError(G, x, y, 2)) DM.placeCapital(G, x, y);
    G.round = 12;
    const m = DM.addUnit(G, 'M', 0, p[0] + 2, p[1]), f = DM.addUnit(G, 'S', 0, p[0] + 2.5, p[1]); f.hp = 30;
    DM.playGame(G, null); DM.ui.Z = 30; DM.redraw(); DM.focusMap(p[0] + 2, p[1]);
    return [m.x, m.y];
  });
  assert.equal(await ev(() => DM.mode), 'medioevo');
  await tapCm(at[0], at[1]);
  const bub = page.locator('#bubble');
  assert.match(await bub.innerText(), /Mago/);
  assert.equal(await bub.locator('[data-act=shootu]').count(), 0, 'il Mago non spara');
  await bub.locator('[data-act=healu]').click();
  for (let i = 0; i < 40 && await ev(() => DM.FX.busy); i++) await page.waitForTimeout(100);
  assert.match(await info(), /Cura: Fante \+120 di vita \(ora 150\)/);
  assert.equal(await ev(() => DM.game.units.find(u => u.t === 'S' && u.o === 0 && u.hp === 150) ? 1 : 0), 1);
  assert.ok(await ev(() => document.getElementById('bubble').hidden), 'dopo la Cura il fumetto si fa da parte');
  await page.click('#toMenu');
  assert.deepEqual(errors, []);
});

test('Medioevo: la Tana del Drago sulla mappa e nel negozio; i Maghi in groppa al Drago si vedono e si scelgono come bersaglio', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  const at = await ev(() => {
    const G = DM.newGame({ mode: 'medioevo' }, 7); DM.setPlayers(G, 2);
    let p = null; for (let y = 6; y < 36 && !p; y++) for (let x = 6; x < 50 && !p; x++) if (!DM.capitalSpotError(G, x, y, 2) && DM.bAt(G, x, y) === 'P' && DM.bAt(G, x + 3, y) === 'P') p = [x, y];
    DM.chooseKit(G, 0); DM.placeCapital(G, p[0], p[1]); DM.chooseKit(G, 0);
    for (let y = 4; y < 38 && G.phase !== 'play'; y++) for (let x = 4; x < 56 && G.phase !== 'play'; x++) if (!DM.capitalSpotError(G, x, y, 2)) DM.placeCapital(G, x, y);
    G.round = 12;
    const lair = DM.addSite(G, 0, 'grotta', p[0] + 1, p[1] + 1.5);
    const d = DM.addUnit(G, 'E', 0, p[0] + 3, p[1]);
    [0, 1].forEach(() => { const m = DM.addUnit(G, 'M', 0, p[0] + 3, p[1]); m.carried = d.id; });
    const ba = DM.addUnit(G, 'F', 1, p[0] + 4.5, p[1]);
    DM.playGame(G, null); DM.ui.Z = 30; DM.redraw(); DM.focusMap(p[0] + 2, p[1]);
    return { d: [d.x, d.y], ba: [ba.x, ba.y], lair: [lair.x, lair.y] };
  });
  // il fumetto della Tana: c'è il Negozio, e nel Negozio il Drago si può comprare solo lì
  await tapCm(at.lair[0], at.lair[1]);
  assert.match(await page.locator('#bubble').innerText(), /Tana del Drago/);
  // il Drago: in groppa 2 Maghi
  await tapCm(at.d[0], at.d[1]);
  assert.match(await info(), /In groppa: 2× Mago \(2 su 3\)/);
  // il turno dell'avversario: il Balestriere spara e può scegliere il Drago o uno dei Maghi in groppa
  const labels = await ev(([x, y]) => { const G = DM.game; G.p = 1; return DM.shootTargets(G, x, y).map(t => t.label); }, at.d);
  assert.equal(labels.filter(l => /Mago in groppa al Drago/.test(l)).length, 2);
  assert.ok(labels.some(l => /^Drago di/.test(l)));
  await ev(() => { DM.game.p = 0; });
  await page.click('#toMenu');
  assert.deepEqual(errors, []);
});

test('Polvere da sparo: ⚓ Arrembaggio nel fumetto della Fregata; i tesori sulla mappa', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  const at = await ev(() => {
    const G = DM.newGame({ mode: 'polvere' }, 7); DM.setPlayers(G, 2);
    DM.chooseKit(G, 0);
    for (let y = 4; y < 38 && G.p === 0; y++) for (let x = 4; x < 56 && G.p === 0; x++) if (!DM.capitalSpotError(G, x, y, 2)) DM.placeCapital(G, x, y);
    DM.chooseKit(G, 0);
    for (let y = 38; y > 4 && G.phase !== 'play'; y--) for (let x = 56; x > 4 && G.phase !== 'play'; x--) if (!DM.capitalSpotError(G, x, y, 2)) DM.placeCapital(G, x, y);
    G.round = 12;
    let p = null; for (let y = 4; y < 38 && !p; y += .5) for (let x = 4; x < 56 && !p; x += .5) if ([0, .4, 1, -1].every(d => DM.bAt(G, x + d, y) === 'S') && DM.bAt(G, x, y - 1) === 'S' && DM.bAt(G, x, y + 1) === 'S') p = [x, y];
    const f = DM.addUnit(G, 'N', 0, p[0], p[1]), v = DM.addUnit(G, 'X', 1, p[0] + .4, p[1]); v.hp = 1000;
    DM.playGame(G, null); DM.ui.Z = 30; DM.redraw(); DM.focusMap(p[0], p[1] + 1);
    return [f.x, f.y, G.treasures.length];
  });
  assert.equal(await ev(() => DM.mode), 'polvere');
  assert.equal(at[2], 5, '5 tesori sulla mappa');
  await tapCm(at[0] - .15, at[1]);
  const bub = page.locator('#bubble');
  assert.match(await bub.innerText(), /Fregata/);
  await bub.locator('[data-act=boardu]').click();
  for (let i = 0; i < 40 && await ev(() => DM.FX.busy); i++) await page.waitForTimeout(100);
  assert.match(await info(), /All’arrembaggio! Galeone da carico di .* ora è tuo/);
  assert.equal(await ev(() => DM.game.units.filter(u => u.t === 'X' && u.o === 0).length), 1);
  await page.click('#toMenu');
  assert.deepEqual(errors, []);
});

test('alleanze in locale: chiedi dalla Capitale, l’altro accetta sullo schermo, niente spari, Bomba con conferma, uscita', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  const P = await ev(() => {
    const G = DM.newGame({}, 7); DM.setPlayers(G, 2);
    let p = null; for (let y = 6; y < 36 && !p; y++) for (let x = 6; x < 50 && !p; x++) if (!DM.capitalSpotError(G, x, y, 2) && [1, 2, 3].every(d => DM.bAt(G, x + d, y) === 'P')) p = [x, y];
    DM.chooseKit(G, 0); DM.placeCapital(G, p[0], p[1]); DM.chooseKit(G, 0);
    for (let y = 4; y < 38 && G.phase !== 'play'; y++) for (let x = 4; x < 56 && G.phase !== 'play'; x++) if (!DM.capitalSpotError(G, x, y, 2)) DM.placeCapital(G, x, y);
    const cap = DM.capitalOf(G, 0); cap.inv.mat.bomba = 1;
    DM.addUnit(G, 'S', 0, p[0] + 1, p[1]);
    DM.addUnit(G, 'S', 1, p[0] + 2.5, p[1]);
    DM.playGame(G, null); DM.ui.Z = 30; DM.ui.selB = cap; DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); DM.focusMap(p[0] + 1, p[1]);
    return p;
  });
  await act('Chiedi alleanza a Giocatore 2');
  assert.match(await info(), /Richiesta mandata a Giocatore 2/);
  // in locale la richiesta compare subito sullo schermo (per Giocatore 2)
  await page.waitForSelector('#annbox:not([hidden]) [data-ann]');
  assert.match(await page.locator('#annbox').innerText(), /Per Giocatore 2.*Giocatore 1 chiede di fare un’alleanza/s);
  await shot('alleanza-richiesta');
  await page.locator('#annbox button', { hasText: 'Accetta' }).click();
  assert.match(await info(), /ora sono alleati/);
  assert.ok(await ev(() => DM.allied(DM.game, 0, 1)));
  // sparare all'alleato: no
  await tapCm(P[0] + 1, P[1]);
  await page.click('#bubble [data-act=shootu]');
  await tapCm(P[0] + 2.5, P[1]);
  assert.match(await info(), /È un tuo alleato/);
  // la Bomba chiede conferma
  await ev(() => { DM.ui.sel = null; DM.ui.selB = DM.capitalOf(DM.game, 0); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); });
  await act('Lancia Bomba');
  await tapCm(P[0] + 2.5, P[1]);
  assert.match(await info(), /colpirebbe anche Giocatore 2, tuo alleato/);
  await shot('alleanza-bomba');
  await act('Annulla');
  assert.equal(await ev(() => DM.capitalOf(DM.game, 0).inv.mat.bomba), 1, 'annullata: la Bomba è ancora lì');
  // uscire dall'alleanza: chiede conferma, poi lo sanno tutti
  await ev(() => { DM.ui.selB = DM.capitalOf(DM.game, 0); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); });
  assert.match(await info(), /Alleati: Giocatore 2/);
  await act('Esci dall’alleanza');
  await shot('alleanza-capitale');
  await act('Sì, esco');
  assert.match(await info(), /Giocatore 1 è uscito dall’alleanza con Giocatore 2/);
  assert.ok(!(await ev(() => DM.allied(DM.game, 0, 1))));
  await page.click('#toMenu');
  assert.deepEqual(errors, []);
});

test('strade: soldi e materiali si spostano istantaneamente nel pannello; edificio attaccato fermo 2 giri', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  await ev(() => {
    const G = DM.newGame({}, 7); DM.setPlayers(G, 2);
    let p = null; for (let y = 6; y < 36 && !p; y++) for (let x = 6; x < 50 && !p; x++) if (!DM.capitalSpotError(G, x, y, 2) && [1, 2, 3].every(d => DM.bAt(G, x + d, y) === 'P')) p = [x, y];
    DM.chooseKit(G, 0); DM.placeCapital(G, p[0], p[1]); DM.chooseKit(G, 0);
    for (let y = 4; y < 38 && G.phase !== 'play'; y++) for (let x = 4; x < 56 && G.phase !== 'play'; x++) if (!DM.capitalSpotError(G, x, y, 2)) DM.placeCapital(G, x, y);
    const cap = DM.capitalOf(G, 0), acc = DM.addSite(G, 0, 'acc', p[0] + 3, p[1]);
    G.roads.push({ o: 0, a: cap.id, b: acc.id, x1: cap.x, y1: cap.y, x2: acc.x, y2: acc.y });
    DM.playGame(G, null); DM.ui.Z = 30; DM.ui.selB = cap; DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); DM.focusMap(p[0] + 1, p[1]);
  });
  assert.match(await info(), /Sposta lungo le strade/);
  await act('Sposta lungo le strade');
  await page.click('#roadP .rtt:has-text("Accampamento")');
  await page.click('#roadP .rtg[data-arg=mon]');
  await page.fill('#rtQ', '20000');
  assert.match(await page.locator('#rtGo').innerText(), /Sposta 20.?000 soldi in Accampamento/);
  await shot('strade-sposta');
  await page.click('#rtGo');
  assert.match(await page.locator('#roadP .msg').innerText(), /Spostati istantaneamente/); await page.click('#roadP .x');
  assert.match(await info(), /Spostati istantaneamente 20.?000 soldi in Accampamento/);
  assert.equal(await ev(() => DM.game.sites.find(s => s.k === 'acc').inv.mon), 20000);
  await ev(() => { const G = DM.game, cap = DM.capitalOf(G, 0); cap.atk = G.round; DM.ui.selB = cap; DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); });
  assert.match(await info(), /è stato attaccato: fino al giro 3/);
  await page.click('#toMenu');
  assert.deepEqual(errors, []);
});

test('multiplayer: «Prova la rete» dice quali strade funzionano da questo dispositivo', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  await page.evaluate(() => { DM._netCheck = DM.netCheck; DM.netCheck = () => new Promise(ok => setTimeout(() => ok({ sig: true, casa: false, internet: false, ponte: false, msg: true }), 300)); });
  await page.click('[data-m=gioca]'); await page.click('[data-m=multi]');
  await page.click('[data-m=mprova]');
  await page.waitForSelector('.netcheck .chk');
  const t = await page.locator('.netcheck').innerText();
  assert.match(t, /✅ Il servizio che presenta i dispositivi/);
  assert.match(t, /❌ Il ponte/);
  assert.match(t, /✅ Il server dei messaggi/);
  assert.match(t, /blocca i collegamenti diretti[\s\S]*si gioca tramite il server dei messaggi/);
  await page.evaluate(() => { DM.netCheck = DM._netCheck; });
  await page.click('[data-m=gioca]'); await page.click('[data-m=home]');   // di nuovo alla schermata iniziale, come prima
  assert.deepEqual(errors, []);
});

test('multiplayer, piano B: senza strada diretta si gioca tramite il server dei messaggi (criptato); poi la partita a turni', async () => {
  // due dispositivi diversi (due contesti), collegati solo dal server di messaggi finto delle prove
  const mk = async () => {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    await ctx.addInitScript(u => { try { localStorage.setItem('damamondo-net', 'mqtt'); localStorage.setItem('damamondo-mqtt', JSON.stringify([u])); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} }, srv.mqtt);
    const p = await ctx.newPage(); p.ctx = ctx; return p;
  };
  const A = await mk(), B = await mk(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  const until = (p, re, t) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), re.source, { timeout: t || 15000 });
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  const code = await A.locator('.roomcode').innerText();
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode', { timeout: 20000 });
  await until(A, /👤 Giocatore 2/);
  await until(A, /Giocatore 2\s*· 📨 tramite il server dei messaggi/);
  await until(B, /Siete collegati tramite il server dei messaggi/);
  // un messaggio veloce va e viene
  await B.click('[data-chat=q][data-arg="1"]');
  await until(A, /Giocatore 2:\s*Pronto! 👍/);
  // il server vede solo dati criptati: né i nomi né i messaggi
  assert.ok(srv.mqttSeen.length > 3);
  assert.ok(srv.mqttSeen.every(b => !/Pronto|Giocatore|"t":/.test(b.toString('latin1'))));
  // si gioca: la partita (decine di KB, compressa e criptata) passa dal server dei messaggi
  await A.click('[data-m=mvia]');
  await A.waitForSelector('#game:not([hidden])'); await B.waitForSelector('#game:not([hidden])', { timeout: 20000 });
  const setup = async P => {
    await P.waitForSelector('[data-act=kit]', { timeout: 20000 });
    await P.click('[data-act=kit][data-arg="0"]');
    const me = await P.evaluate(() => DM.game.p);
    // la Capitale: se il tocco va perso (computer sotto sforzo), si riprova
    for (let k = 0; k < 5; k++) {
      await P.evaluate(() => {
        const G = DM.game; let xy;
        for (let k = 0; k < 5000 && !xy; k++) { const x = 2 + Math.random() * 56, y = 2 + Math.random() * 38; if ([[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]].every(d => !DM.capitalSpotError(G, x + d[0], y + d[1], G.np))) xy = [x, y]; }
        const c = document.getElementById('c'), r = c.getBoundingClientRect();
        c.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + xy[0] / DM.W * r.width, clientY: r.top + xy[1] / DM.H * r.height }));
      });
      if (await P.waitForFunction(o => DM.game.phase === 'play' || DM.game.p !== o, me, { timeout: 4000 }).then(() => true, () => false)) return;
    }
  };
  await setup(A);
  await until(B, /Tocca a te/, 20000);
  await setup(B);
  for (const P of [A, B]) await P.waitForFunction(() => DM.game.phase === 'play', null, { timeout: 30000 });
  const state = P => P.evaluate(() => DM.serialize(DM.game).replace(/"saved":\d+,/, ''));
  await A.waitForFunction(() => DM.game.p === 0);
  assert.equal(await state(A), await state(B));
  // chi ha creato la stanza chiude il gioco: l'amico lo viene a sapere (il "testamento" sul server)
  await A.ctx.close();
  await until(B, /La partita online si è fermata/, 60000);
  assert.deepEqual(errs, []);
  await B.ctx.close();
});

test('multiplayer, piano B automatico: se la strada diretta non c’è, il gioco passa da solo al server dei messaggi', async () => {
  const mk = async () => {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    // niente "damamondo-net": il modo normale (prima diretto, poi server). Qui la strada diretta non c'è (nessun server PeerJS raggiungibile)
    await ctx.addInitScript(u => { try { localStorage.setItem('damamondo-mqtt', JSON.stringify([u])); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} }, srv.mqtt);
    await ctx.route(/peerjs\.com/, r => r.abort());
    const p = await ctx.newPage(); p.ctx = ctx; return p;
  };
  const A = await mk(), B = await mk(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode', { timeout: 30000 });
  const code = await A.locator('.roomcode').innerText();
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode', { timeout: 45000 });
  assert.equal(await B.evaluate(() => DM.Online.hostConn.via), 'server');
  await A.waitForFunction(() => /Giocatore 2\s*· 📨 tramite il server dei messaggi/.test(document.body.innerText));
  // un codice che non esiste: «non trovata»
  const C = await mk(); await C.goto(URL); await C.waitForSelector('[data-m=gioca]'); await C.click('[data-m=gioca]'); await C.click('[data-m=multi]');
  await C.fill('#mcode', 'ZZZZ'); await C.click('[data-m=mentra]');
  await C.waitForFunction(() => /non trovata|non riescono a parlarsi|connessione/.test(document.getElementById('menu').innerText), null, { timeout: 60000 });
  assert.deepEqual(errs, []);
  for (const p of [A, B, C]) await p.ctx.close();
});

test('multiplayer, sala d’attesa: crea la stanza, un amico entra con il codice, bot, esce (collegamento di prova tra due schede)', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  // chi crea la stanza
  await A.click('[data-m=mcrea]');
  await A.waitForSelector('.roomcode');
  const code = await A.locator('.roomcode').innerText();
  assert.match(code, /^[A-HJ-NP-Z2-9]{4}$/);
  assert.match(await A.locator('#menu').innerText(), /👑 Giocatore 1\s*\(tu\)[\s\S]*In attesa di un amico/);
  // l'amico entra (scrive il codice in minuscolo: va bene lo stesso)
  await B.fill('#mcode', code.toLowerCase());
  await B.click('[data-m=mentra]');
  await B.waitForSelector('.roomcode');
  await A.waitForFunction(() => /👤 Giocatore 2/.test(document.getElementById('menu').innerText));
  assert.match(await B.locator('#menu').innerText(), /👤 Giocatore 2\s*\(tu\)[\s\S]*In attesa che Giocatore 1 inizi/);
  // 3 giocatori, il terzo è un bot difficile: lo vede anche l'amico
  await A.click('[data-m=mnp][data-arg="3"]');
  await A.click('[data-m=mseat][data-arg="2:bot"]');
  await A.selectOption('[data-mlvl="2"]', 'difficile');
  await B.waitForFunction(() => /🤖 Barone Verde\s*\(Difficile\)/.test(document.getElementById('menu').innerText));
  // un codice sbagliato
  const C = await ctx2.newPage(); await C.goto(URL); await C.waitForSelector('[data-m=gioca]'); await C.click('[data-m=gioca]'); await C.click('[data-m=multi]');
  await C.fill('#mcode', 'ZZZZ'); await C.click('[data-m=mentra]');
  await C.waitForFunction(() => /non trovata/.test(document.getElementById('menu').innerText));
  // la stanza è piena (2 persone + 1 bot su 3 posti)
  await C.fill('#mcode', code); await C.click('[data-m=mentra]');
  await C.waitForFunction(() => /piena/.test(document.getElementById('menu').innerText));
  // l'amico esce: il posto torna libero
  await B.click('[data-m=mesci]');
  await A.waitForFunction(() => /In attesa di un amico/.test(document.getElementById('menu').innerText));
  // chi ha creato la stanza la chiude: l'altro (rientrato) lo viene a sapere
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await A.click('[data-m=mesci]');
  await B.waitForFunction(() => /stanza è stata chiusa/.test(document.getElementById('menu').innerText));
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('multiplayer: suggerimenti e messaggi veloci nella stanza, poi la partita online a turni (collegamento di prova)', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  const until = (p, re, t) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), re.source, { timeout: t || 15000 });
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  const code = await A.locator('.roomcode').innerText();
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  // l'amico suggerisce: 3 giocatori (sì), un bot nel posto 3 (sì), tante isole (no); e un messaggio veloce
  await B.click('[data-m=mtip][data-arg="np=3"]');
  await until(B, /Suggerimento mandato a Giocatore 1: 3 giocatori/);
  await until(A, /Giocatore 2\s*propone: 3 giocatori/);
  assert.equal(await A.evaluate(() => DM.Online.room.np), 2);   // finché il capo non dice sì, non cambia niente
  await A.click('[data-m=mtipsi]');
  await until(B, /✅ Sì a Giocatore 2: 3 giocatori/);
  await B.click('[data-m=mtip][data-arg="bot:2=normale"]');
  await until(A, /propone: un bot Normale nel posto 3/);
  await A.click('[data-m=mtipsi]');
  await until(B, /🤖 Barone Verde/);
  await B.selectOption('select[data-mopt=isl]', '2');
  await until(A, /propone: Isole: Tante/);
  await A.click('[data-m=mtipno]');
  await until(B, /❌ No a Giocatore 2: Isole: Tante/);
  assert.equal(await A.evaluate(() => DM.Online.room.opts.isl), 1);
  // il numero della mappa: l'amico lo suggerisce, il capo dice sì
  await B.fill('#mseed', '01234'); await B.dispatchEvent('#mseed', 'change');
  await until(A, /propone: mappa numero 1234/);
  await A.click('[data-m=mtipsi]');
  await B.waitForFunction(() => document.getElementById('mseed').value === '1234');
  await B.click('[data-chat=q][data-arg="1"]');
  await until(A, /Giocatore 2:\s*Pronto! 👍/);
  // chat scritta nella sala: il filtro toglie parolacce, link e numeri di telefono
  await new Promise(r => setTimeout(r, 1000));   // non più di un messaggio al secondo
  await B.fill('#menu .chatin', 'ciao CAZZO guarda www.sito.com 333 1234567');
  await B.press('#menu .chatin', 'Enter');
  await until(A, /Giocatore 2:\s*ciao ★★★ guarda ★★★ ★★★/);
  assert.doesNotMatch(await A.locator('#menu').innerText(), /CAZZO|sito|1234567/);
  // «Nascondi le parolacce» è personale: chi lo spegne le vede (i link e i numeri no), gli altri no
  await A.evaluate(() => { DM.Prefs.set({ swear: false }); DM.Online.changed(); DM.Chat.paint(); });
  await until(A, /Giocatore 2:\s*ciao CAZZO guarda ★★★ ★★★/);
  assert.doesNotMatch(await B.locator('#menu').innerText(), /CAZZO/);
  await A.evaluate(() => { DM.Prefs.set({ swear: true }); DM.Online.changed(); DM.Chat.paint(); });
  await until(A, /Giocatore 2:\s*ciao ★★★ guarda/);
  // si gioca: ognuno fa la sua preparazione sul suo telefono, il bot gioca sul telefono del capo
  await A.click('[data-m=mvia]');
  await A.waitForSelector('#game:not([hidden])'); await B.waitForSelector('#game:not([hidden])');
  const setup = async P => {
    await P.waitForSelector('[data-act=kit]', { timeout: 20000 });
    await P.click('[data-act=kit][data-arg="0"]');
    await P.evaluate(() => {
      const G = DM.game; let xy;
      for (let k = 0; k < 5000 && !xy; k++) { const x = 2 + Math.random() * 56, y = 2 + Math.random() * 38; if ([[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]].every(d => !DM.capitalSpotError(G, x + d[0], y + d[1], G.np))) xy = [x, y]; }
      const c = document.getElementById('c'), r = c.getBoundingClientRect();
      c.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + xy[0] / DM.W * r.width, clientY: r.top + xy[1] / DM.H * r.height }));
    });
  };
  assert.match(await B.locator('#info').innerText(), /Tocca a Giocatore 1/);
  assert.equal(await B.locator('[data-act=kit]').count(), 0);   // non è il suo turno: niente kit da scegliere
  await setup(A);
  await until(B, /Tocca a te/);
  await setup(B);
  for (const P of [A, B]) await P.waitForFunction(() => DM.game.phase === 'play', null, { timeout: 30000 });
  const state = P => P.evaluate(() => DM.serialize(DM.game).replace(/"saved":\d+,/, ''));
  assert.equal(await state(A), await state(B));
  assert.equal(await B.evaluate(() => DM.game.seed), 1234, 'la mappa numero 1234');
  assert.equal(await B.evaluate(() => document.getElementById('end').disabled), true);
  // informazioni nascoste: chi guarda è il suo posto (le sue mine, i sottomarini nascosti a lui); la riserva degli altri non si vede
  assert.deepEqual(await B.evaluate(() => [DM.viewer(DM.game), DM.game.p]), [1, 0]);
  assert.equal(await B.locator('#spN').innerText(), '');
  // chat in partita: messaggio scritto a tutti (avviso piccolo sullo schermo), segreto, silenzio, chat scritta spenta
  await A.click('[data-chat=open]');
  await A.fill('#chatP .chatin', 'Ciao a tutti!'); await A.press('#chatP .chatin', 'Enter');
  await until(B, /Giocatore 1:\s*Ciao a tutti!/);
  assert.equal(await B.locator('#chatBadge').innerText(), '1');
  await B.click('#annbox');   // un tocco sull'avviso apre la chat
  await B.waitForSelector('#chatP:not([hidden])');
  assert.equal(await B.locator('#chatBadge').isHidden(), true);
  await B.selectOption('#chatP [data-chatto]', '0');
  await B.fill('#chatP .chatin', 'segreto'); await B.press('#chatP .chatin', 'Enter');
  await until(A, /Giocatore 2 🤫 solo per te:\s*segreto/);
  await A.click('#chatP details.mute summary'); await A.click('#chatP [data-chat=mute][data-arg="1"]');
  await new Promise(r => setTimeout(r, 1000));   // un messaggio al secondo
  await B.click('#chatP [data-chat=q][data-arg="9"]');
  await new Promise(r => setTimeout(r, 600));
  assert.doesNotMatch(await A.locator('#chatP .mchat').innerText(), /😂/);
  await A.click('#chatP [data-chat=mute][data-arg="1"]');
  assert.match(await A.locator('#chatP .mchat').innerText(), /😂/);
  await A.evaluate(() => { DM.Prefs.set({ chat: false }); DM.Chat.paint(); });
  assert.doesNotMatch(await A.locator('#chatP .mchat').innerText(), /segreto/);
  assert.equal(await A.locator('#chatP .chatin').count(), 0);
  await A.evaluate(() => { DM.Prefs.set({ chat: true }); });
  await A.click('#chatP [data-chat=close]'); await B.click('#chatP [data-chat=close]');
  // alleanza online: il capo chiede, l'amico (non di turno) accetta sul suo telefono; la risposta arriva a chi è di turno
  await A.evaluate(() => { DM.announce.clear(); DM.ui.selB = DM.capitalOf(DM.game, 0); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); });
  await A.locator('#info button', { hasText: 'Chiedi alleanza a Giocatore 2' }).click();
  await B.waitForSelector('#annbox:not([hidden]) [data-ann]');
  assert.match(await B.locator('#annbox').innerText(), /Giocatore 1 chiede di fare un’alleanza/);
  await B.locator('#annbox button', { hasText: 'Accetta' }).click();
  for (const P of [A, B]) await P.waitForFunction(() => DM.allied(DM.game, 0, 1), null, { timeout: 10000 });
  await until(B, /Giocatore 1 e Giocatore 2 ora sono alleati/);
  // tradimento: lo sanno tutti
  await A.evaluate(() => { DM.ui.selB = DM.capitalOf(DM.game, 0); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); });
  await A.locator('#info button', { hasText: 'Esci dall’alleanza' }).click();
  await A.locator('#info button', { hasText: 'Sì, esco' }).click();
  await until(B, /Giocatore 1 è uscito dall’alleanza con Giocatore 2/);
  assert.equal(await state(A), await state(B));
  await A.click('#end');
  await until(B, /Tocca a te/);
  // ora chiede l'amico (di turno) e risponde il capo: la risposta va al telefono dell'amico
  await B.evaluate(() => { DM.announce.clear(); DM.ui.selB = DM.capitalOf(DM.game, 1); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); });
  await B.locator('#info button', { hasText: 'Chiedi alleanza a Giocatore 1' }).click();
  await A.waitForSelector('#annbox:not([hidden]) [data-ann]');
  await A.locator('#annbox button', { hasText: 'Accetta' }).click();
  for (const P of [A, B]) await P.waitForFunction(() => DM.allied(DM.game, 0, 1), null, { timeout: 10000 });
  await shot('alleanza-online');
  assert.equal(await state(A), await state(B));
  await B.click('#end');
  await A.waitForFunction(() => DM.game.p === 0 && DM.game.round === 2 && !DM.botRunning(), null, { timeout: 60000 });
  await B.waitForFunction(() => DM.game.p === 0 && DM.game.round === 2, null, { timeout: 20000 });
  assert.equal(await state(A), await state(B));
  // l'amico esce: al suo posto gioca un bot
  await B.click('#toMenu'); await B.click('[data-act=netquit]');
  await until(A, /è uscito dalla partita: al suo posto gioca un bot/);
  assert.equal(await A.evaluate(() => DM.game.bots[1]), 'normale');
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('multiplayer: Battaglia online: l’amico la suggerisce, ognuno schiera senza vedere l’altro', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","batHelp":true,"sieHelp":true}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); }
  for (const p of [A, B]) { await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  const until = (p, re, t) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), re.source, { timeout: t || 15000 });
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  const code = await A.locator('.roomcode').innerText();
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await until(B, /Tipo di partita/);
  await B.click('[data-m=mtip][data-arg="bat:gt=battaglia"]');
  await until(A, /propone: una Battaglia/);
  await A.click('[data-m=mtipsi]');
  await until(B, /Il campo/);
  assert.equal(await B.locator('[data-m=mtip][data-arg="np=5"]').count(), 0, 'la Battaglia al massimo in 4');
  await A.click('[data-m=mbat][data-arg="giri=pochi"]');
  await until(B, /Al massimo 30 giri/);
  await shot('battaglia-online-stanza', B);
  await A.click('[data-m=mvia]');
  for (const P of [A, B]) await P.waitForFunction(() => DM.game && DM.game.bat && DM.game.bat.dep, null, { timeout: 20000 });
  assert.deepEqual(await B.evaluate(() => [DM.game.bat.k, DM.game.bat.rounds, DM.viewer(DM.game), DM.game.p]), ['piccola', 30, 1, 0]);
  // il capo compra e schiera; l'amico non vede le sue truppe
  await A.click('#hud [data-side=ecoP]');
  for (let i = 0; i < 5; i++) await A.click('#shop [data-act=batbuy][data-arg=S]');
  await A.click('#shop [data-act=batauto]');
  await A.waitForFunction(() => DM.game.units.filter(u => u.o === 0).length === 5);
  await A.click('#side .x');
  await A.click('#end');
  await until(B, /Tocca a te/);
  assert.equal(await B.evaluate(() => DM.game.units.filter(u => u.o === 0).length), 5);
  assert.equal(await B.evaluate(() => DM.game.units.filter(u => u.o === 0).every(u => DM.hiddenFrom(DM.game, u, 1))), true, 'lo schieramento dell’altro non si vede');
  await B.click('#hud [data-side=ecoP]');
  for (let i = 0; i < 5; i++) await B.click('#shop [data-act=batbuy][data-arg=S]');
  await B.click('#shop [data-act=batauto]');
  await B.waitForFunction(() => DM.game.units.filter(u => u.o === 1).length === 5);
  await B.click('#side .x');
  await B.click('#end');
  for (const P of [A, B]) await P.waitForFunction(() => !DM.game.bat.dep, null, { timeout: 20000 });
  const state = P => P.evaluate(() => DM.serialize(DM.game).replace(/"saved":\d+,/, ''));
  await A.waitForFunction(() => !DM.botRunning || !DM.botRunning());
  assert.equal(await state(A), await state(B));
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('multiplayer: Assedio online, in due: il capo attacca, l’amico difende; tutti e due sanno com’è la città', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","batHelp":true,"sieHelp":true}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); }
  for (const p of [A, B]) { await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  const until = (p, re, t) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), re.source, { timeout: t || 15000 });
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  const code = await A.locator('.roomcode').innerText();
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await A.click('[data-m=mnp][data-arg="3"]');
  assert.ok(await A.locator('[data-m=mbat][data-arg="gt=assedio"]').isEnabled(), 'anche in Damamondo (l’Assedio moderno)');
  await A.click('[data-m=mmode][data-arg=medioevo]');
  await A.click('[data-m=mbat][data-arg="gt=assedio"]');
  await until(B, /La città è già circondata/);
  assert.equal(await A.evaluate(() => DM.Online.room.np), 2, 'l’Assedio in due');
  assert.equal(await A.locator('[data-m=mnp]').count(), 1);
  await A.fill('#mseed', '10'); await A.dispatchEvent('#mseed', 'change');
  await A.click('[data-m=mvia]');
  for (const P of [A, B]) await P.waitForFunction(() => DM.game && DM.game.bat && DM.game.bat.siege, null, { timeout: 20000 });
  await until(B, /La città è in pianura/);
  assert.deepEqual(await B.evaluate(() => [DM.game.bat.siege.att, DM.game.bat.siege.def, DM.viewer(DM.game)]), [0, 1, 1]);
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('multiplayer: ⏱️ tempo per turno: si sceglie nella stanza, si vede in alto, allo scadere il turno passa (anche dal telefono dell’amico)', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); }
  await A.evaluate(() => DM.Prefs.set({ lab: true }));
  for (const p of [A, B]) { await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  const until = (p, re, t) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), re.source, { timeout: t || 15000 });
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  assert.equal(await A.locator('select[data-mopt=tmr]').inputValue(), '2', 'all’inizio 2 minuti');
  const code = await A.locator('.roomcode').innerText();
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await B.selectOption('select[data-mopt=tmr]', '1');
  await until(A, /propone: ⏱️ Tempo per turno: 1 minuto/);
  await A.click('[data-m=mtipsi]');
  await B.waitForFunction(() => document.querySelector('select[data-mopt=tmr]').value === '1');
  await A.click('[data-m=mbat][data-arg="gt=battaglia"]');
  await until(B, /Per schierare il tempo è doppio/);
  for (const P of [A, B]) await P.evaluate(() => { DM.NET_TIMER_MIN[1] = .05; });   // per la prova: 3 secondi (6 per schierare)
  await A.click('[data-m=mvia]');
  for (const P of [A, B]) await P.waitForFunction(() => DM.game && DM.game.bat && DM.game.bat.dep, null, { timeout: 20000 });
  // tocca al capo: il tempo si vede anche sul telefono dell'amico; allo scadere il turno passa
  await B.waitForFunction(() => { const t = document.getElementById('netTimer'); return t && !t.hidden && /⏱️ 0:0\d/.test(t.textContent); });
  await until(B, /Giocatore 1: tempo scaduto, il turno passa/, 15000);
  await B.waitForFunction(() => DM.game.p === 1, null, { timeout: 10000 });
  assert.ok(await B.evaluate(() => DM.game.units.some(u => u.o === 0)), 'il capo non aveva comprato niente: l’esercito l’ha comprato e schierato il gioco');
  // tocca all'amico: non fa niente, e il turno passa dal suo telefono
  await A.waitForFunction(() => DM.game.p === 0 && !DM.game.bat.dep, null, { timeout: 20000 });
  await until(A, /Giocatore 2: tempo scaduto, il turno passa/);
  assert.match(await A.locator('#netTimer').innerText(), /⏱️ 0:0\d/);
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('multiplayer: chi si scollega rientra al suo posto; il capo riapre la partita salvata (collegamento di prova)', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const errs = [];
  const open = async () => { const p = await ctx2.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); return p; };
  const A = await open(); let B = await open();
  const until = (p, re, t) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), re.source, { timeout: t || 15000 });
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  const code = await A.locator('.roomcode').innerText();
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await A.click('[data-m=mvia]');
  await B.waitForSelector('#game:not([hidden])');
  const setup = async P => {
    await P.waitForSelector('[data-act=kit]', { timeout: 20000 }); await P.click('[data-act=kit][data-arg="0"]');
    await P.evaluate(() => { const G = DM.game; let xy; for (let k = 0; k < 5000 && !xy; k++) { const x = 2 + Math.random() * 56, y = 2 + Math.random() * 38; if ([[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]].every(d => !DM.capitalSpotError(G, x + d[0], y + d[1], G.np))) xy = [x, y]; } const c = document.getElementById('c'), r = c.getBoundingClientRect(); c.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + xy[0] / DM.W * r.width, clientY: r.top + xy[1] / DM.H * r.height })); });
  };
  await setup(A); await until(B, /Tocca a te/); await setup(B);
  await A.waitForFunction(() => DM.game.phase === 'play');
  const state = P => P.evaluate(() => DM.serialize(DM.game).replace(/"saved":\d+,/, ''));
  // l'amico chiude l'app: il suo posto lo aspetta; al suo turno il capo può far giocare un bot
  await B.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide'))); await B.close(); // pagehide a mano: alla chiusura il messaggio può perdersi
  await until(A, /si è scollegato\. Può rientrare/);
  await A.click('#end');
  await until(A, /Tocca a Giocatore 2 · 📡 scollegato/);
  await A.click('[data-act=netbot]');
  await A.waitForFunction(() => DM.game.p === 0 && DM.game.round === 2 && !DM.botRunning(), null, { timeout: 60000 });
  // riapre il gioco: «Rientra nella partita» lo rimette al suo posto (niente più bot)
  B = await open();
  await until(B, new RegExp('Rientra nella partita[\\s\\S]*|Eri nella stanza ' + code));
  await B.click('[data-m=mrientra]');
  await B.waitForSelector('#game:not([hidden])');
  await until(A, /è rientrato/);
  await B.waitForFunction(() => DM.game.round === 2, null, { timeout: 60000 });
  assert.equal(await state(A), await state(B));
  assert.equal(await A.evaluate(() => DM.isBot(DM.game, 1)), false);
  // il capo esce: la partita si ferma; la ritrova in Locale e la riapre, l'amico rientra
  await A.click('#toMenu'); await A.click('[data-act=netquit]');
  await until(B, /si è fermata/);
  await A.evaluate(() => DM.showMenu('locale'));
  await until(A, /🌐 Online/);
  await A.click('[data-m=continua]');
  await A.waitForSelector('#game:not([hidden])');
  await until(A, new RegExp('Stanza ' + code + ' riaperta'));
  await B.click('[data-m=mrientra]');
  await B.waitForSelector('#game:not([hidden])');
  await B.waitForFunction(() => DM.game.round === 2, null, { timeout: 60000 });
  assert.equal(await state(A), await state(B));
  await A.click('#end'); await until(B, /Tocca a te/);
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('macchina del tempo nell’Antichità: Roma contro Cartagine si vede anche senza Laboratorio e si gioca con Legionari ed Elefanti', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  const toScen = async () => { await p.click('[data-m=gioca]'); await p.click('[data-m=locale]'); await p.click('[data-m=nuova]'); await p.click('[data-m=mode][data-arg=scenario]'); };
  await toScen();
  await p.click('[data-m=scen][data-arg=roma218]');
  assert.match(await p.locator('#menuBody').innerText(), /Annibale[\s\S]*Antichità[\s\S]*Siracusa[\s\S]*Numidi/);
  await p.click('[data-m=sside][data-arg="2"]');   // Roma
  await p.click('[data-m=iniziaScen]');
  await p.waitForFunction(() => DM.game && DM.game.scen === 'roma218' && !document.getElementById('game').hidden, null, { timeout: 60000 });
  assert.deepEqual(await p.evaluate(() => [DM.mode, DM.isBot(DM.game, 2), DM.moveLimit(1), DM.game.units.some(u => u.o === 0 && u.t === 'T')]), ['antica', false, 8, true]);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 macchina del tempo, Battaglie storiche: i filtri (tipo ed epoca), le Termopili coi Greci; senza Laboratorio non ci sono', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  const toScen = async () => { await p.click('[data-m=gioca]'); await p.click('[data-m=locale]'); await p.click('[data-m=nuova]'); await p.click('[data-m=mode][data-arg=scenario]'); };
  await toScen();
  assert.equal(await p.locator('[data-m=tfil]').count(), 0);   // senza Laboratorio: niente filtri e niente battaglie
  assert.equal(await p.locator('[data-m=scen][data-arg=termopili]').count(), 0);
  // col Laboratorio
  await p.evaluate(() => { DM.Prefs.set({ lab: true }); DM.showMenu('nuova'); });
  assert.equal(await p.locator('[data-m=tfil]').count(), 4);
  assert.equal(await p.locator('[data-m=efil]').count(), 5);
  await p.click('[data-m=tfil][data-arg=battaglia]');
  assert.deepEqual(await p.locator('[data-m=scen]').evaluateAll(b => b.map(x => x.dataset.arg)), ['termopili', 'zama', 'waterloo']);
  await p.click('[data-m=efil][data-arg=medioevo]');
  assert.match(await p.locator('#menuBody').innerText(), /non c’è ancora niente/);
  await p.click('[data-m=tfil][data-arg=tutti]');
  assert.ok((await p.locator('[data-m=scen]').evaluateAll(b => b.map(x => x.dataset.arg))).includes('francia1429'));
  await p.click('[data-m=efil][data-arg=antica]');
  const ids = await p.locator('[data-m=scen]').evaluateAll(b => b.map(x => x.dataset.arg));
  assert.ok(ids.indexOf('termopili') === ids.indexOf('grecia480') + 1, ids.join());   // subito dopo la Grecia del 480 a.C.
  await p.click('[data-m=scen][data-arg=termopili]');
  const txt = await p.locator('#menuBody').innerText();
  assert.match(txt, /Leonida[\s\S]*Da che parte stai\?[\s\S]*Persiani[\s\S]*Greci[\s\S]*Come si vince[\s\S]*giro 8/);
  await shot('termopili-menu', p);
  await p.click('[data-m=sside][data-arg="1"]');   // i Greci
  await p.click('[data-m=iniziaScen]');
  await p.waitForFunction(() => DM.game && DM.game.bat && DM.game.bat.hist === 'termopili' && !document.getElementById('game').hidden, null, { timeout: 60000 });
  assert.deepEqual(await p.evaluate(() => [DM.mode, DM.isBot(DM.game, 0), DM.isBot(DM.game, 1), DM.game.names, DM.game.bat.dep]), ['antica', true, false, ['Persiani', 'Greci'], false]);
  // prima muovono i Persiani (bot), poi tocca a te
  await p.evaluate(() => { DM.ui.botFast = true; });
  await p.waitForFunction(() => DM.game.p === 1 && !DM.botRunning(), null, { timeout: 120000 });
  assert.match(await p.locator('#hud').innerText(), /Greci[\s\S]*Giro 1\/40[\s\S]*sentiero dal giro 8[\s\S]*🏁 0\/15/);
  await shot('termopili-partita', p);
  // la fine: la storia vera
  await p.evaluate(() => { DM.game.round = 40; DM.ui.msg = DM.endTurn(DM.game); DM.redraw(); });
  await p.waitForFunction(() => DM.game.phase === 'over');
  assert.match(await p.locator('#info').innerText(), /Vincono i Greci[\s\S]*La storia vera[\s\S]*Efialte/);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 Battaglie storiche: Zama coi Romani; le trombe mandano in panico un Elefante', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.addInitScript(ids => { try { localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.click('[data-m=gioca]'); await p.click('[data-m=locale]'); await p.click('[data-m=nuova]'); await p.click('[data-m=mode][data-arg=scenario]');
  const ids = await p.locator('[data-m=scen]').evaluateAll(b => b.map(x => x.dataset.arg));
  assert.ok(ids.indexOf('zama') === ids.indexOf('roma218') + 1, ids.join());   // subito dopo Roma e Cartagine (218 a.C.)
  await p.click('[data-m=scen][data-arg=zama]');
  assert.match(await p.locator('#menuBody').innerText(), /Scipione[\s\S]*Romani[\s\S]*Cartaginesi[\s\S]*Come si vince[\s\S]*5º colpo/);
  await p.click('[data-m=sside][data-arg="0"]');
  await p.click('[data-m=iniziaScen]');
  await p.waitForFunction(() => DM.game && DM.game.bat && DM.game.bat.hist === 'zama' && !document.getElementById('game').hidden, null, { timeout: 60000 });
  assert.match(await p.locator('#hud').innerText(), /Romani[\s\S]*Giro 1\/40[\s\S]*🐘 0\/5 · 0\/5 · 0\/5/);
  // cinque colpi su un Elefante: va in panico; al turno dei Cartaginesi scappa
  const m = await p.evaluate(() => {
    const G = DM.game, el = G.units.find(u => u.t === 'T'), out = [];
    G.units.filter(u => u.o === 0 && u.t === 'F').slice(0, 5).forEach(a => { a.x = el.x - 1.5; a.y = el.y; out.push(DM.shootAt(G, a, { type: 'units', units: [el], lead: el })); });
    DM.redraw(); return out.join(' ');
  });
  assert.match(m, /4\/5[\s\S]*panico/);
  assert.match(await p.locator('#hud').innerText(), /🐘 🎺/);
  await shot('zama-panico', p);
  await p.evaluate(() => { DM.game.round = 40; DM.game.p = 1; DM.ui.msg = DM.endTurn(DM.game); DM.redraw(); });
  await p.waitForFunction(() => DM.game.phase === 'over');
  assert.match(await p.locator('#info').innerText(), /La storia vera[\s\S]*Massinissa/);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 Battaglie storiche: Waterloo con gli Alleati; il fango, le fattorie, la storia vera', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.addInitScript(ids => { try { localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.click('[data-m=gioca]'); await p.click('[data-m=locale]'); await p.click('[data-m=nuova]'); await p.click('[data-m=mode][data-arg=scenario]');
  const ids = await p.locator('[data-m=scen]').evaluateAll(b => b.map(x => x.dataset.arg));
  assert.ok(ids.indexOf('waterloo') === ids.indexOf('europa1812') + 1, ids.join());
  await p.click('[data-m=scen][data-arg=waterloo]');
  assert.match(await p.locator('#menuBody').innerText(), /Wellington[\s\S]*Francesi[\s\S]*Alleati[\s\S]*Come si vince[\s\S]*Garde recule/);
  await p.click('[data-m=sside][data-arg="1"]');
  await p.click('[data-m=iniziaScen]');
  await p.waitForFunction(() => DM.game && DM.game.bat && DM.game.bat.hist === 'waterloo' && !document.getElementById('game').hidden, null, { timeout: 60000 });
  assert.equal(await p.evaluate(() => DM.mode), 'polvere');
  await p.evaluate(() => { DM.ui.botFast = true; });
  await p.waitForFunction(() => DM.game.p === 1 && !DM.botRunning(), null, { timeout: 120000 });
  assert.match(await p.locator('#hud').innerText(), /Alleati[\s\S]*fango[\s\S]*Prussiani dal giro 24[\s\S]*Guardia 10/);
  await shot('waterloo-partita', p);
  await p.evaluate(() => { DM.game.round = 40; DM.ui.msg = DM.endTurn(DM.game); DM.redraw(); });
  await p.waitForFunction(() => DM.game.phase === 'over');
  assert.match(await p.locator('#info').innerText(), /Vincono gli Alleati[\s\S]*La storia vera[\s\S]*Garde recule/);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 multiplayer: le Termopili online (col Laboratorio del capo): ognuno sceglie la sua parte', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(ids => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} }, MAIL_IDS);
  const A = await ctx2.newPage(), B = await ctx2.newPage(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); }
  await A.evaluate(() => DM.Prefs.set({ lab: true }));
  for (const p of [A, B]) { await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  const until = (p, re, t) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), re.source, { timeout: t || 15000 });
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  const code = await A.locator('.roomcode').innerText();
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await A.click('[data-m=mmode][data-arg=scenario]');
  await A.click('[data-m=msopt][data-arg="scen=termopili"]');
  await until(B, /Chi guida quale parte\?[\s\S]*Persiani · 👑 Giocatore 1[\s\S]*Greci · 👤 Giocatore 2 \(tu\)/);
  assert.match(await B.locator('#menuBody').innerText(), /Come si vince/);
  await shot('termopili-online-stanza', B);
  await A.click('[data-m=mvia]');
  await A.waitForSelector('#game:not([hidden])'); await B.waitForSelector('#game:not([hidden])');
  assert.deepEqual(await B.evaluate(() => [DM.Online.seat, DM.game.bat.hist, DM.game.names, DM.isBot(DM.game, 0), DM.isBot(DM.game, 1), DM.mode]), [1, 'termopili', ['Persiani', 'Greci'], false, false, 'antica']);
  await until(B, /Come si vince|Greci vincono/);
  // i Persiani (il capo) finiscono il turno: tocca ai Greci
  await A.click('#end');
  await B.waitForFunction(() => DM.game.p === 1, null, { timeout: 30000 });
  const state = P => P.evaluate(() => DM.serialize(DM.game).replace(/"saved":\d+,/, ''));
  assert.equal(await state(A), await state(B));
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('macchina del tempo: Nuova partita → Macchina del tempo → Europa 1941 col Regno Unito: la mappa vera, i bot giocano, poi tocca a te', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  while ((await page.locator('[data-m=elimina]').count()) >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
  await page.click('[data-m=nuova]');
  assert.equal((await page.locator('[data-m=mode][data-arg=scenario]').innerText()).replace(/\s+/g, ' '), '⏳ Macchina del tempo');   // l'icona sta sopra il nome
  await page.click('[data-m=mode][data-arg=scenario]');
  assert.match(await page.locator('#menuBody').innerText(), /Grecia, primavera 480 a\.C\.[\s\S]*Persia[\s\S]*Argo/, 'all’inizio è scelta la data più antica');
  await page.click('[data-m=scen][data-arg=europa1941]');
  await shot('macchina-del-tempo');
  assert.match(await page.locator('#menuBody').innerText(), /Europa, 22 giugno 1\.?941[\s\S]*Regno Unito[\s\S]*Francia di Vichy/);
  await page.click('[data-m=sside][data-arg="2"]');
  await page.click('[data-m=slvl][data-arg=facile]');
  await page.click('[data-m=iniziaScen]');
  await page.waitForFunction(() => DM.game && DM.game.scen === 'europa1941' && !document.getElementById('game').hidden);
  assert.deepEqual(await ev(() => [DM.game.np, DM.isBot(DM.game, 2), DM.isBot(DM.game, 0), DM.PLAYER_COLORS[2], DM.PLAYER_COLORS[0]]), [8, false, true, '#c0392b', '#6b6f78']);
  // la carta dell'obiettivo segreto (solo la mia, quando tocca a me: prima giocano i bot), poi la ritrovo in Partita con quanto manca
  await page.evaluate(() => { DM.ui.botFast = true; });
  await page.waitForFunction(() => DM.game.p === 2 && !DM.botRunning(), null, { timeout: 120000 });
  await page.evaluate(() => { DM.ui.botFast = false; });
  await page.waitForSelector('#cardPop:not([hidden]) .goal');
  const goal = await ev(() => DM.goalText(DM.game, 2));
  assert.match(await page.locator('#cardPop').innerText(), /Obiettivo segreto/i);
  assert.ok((await page.locator('#cardPop').innerText()).includes(goal));
  await shot('scenario-obiettivo');
  await page.click('[data-act=goalok]');
  assert.equal(await page.locator('#cardPop').isHidden(), true);
  assert.ok((await page.locator('#saveT .goalbox').innerText()).includes(goal));
  assert.equal(await page.locator('#saveT .goalbox').count(), 1);   // solo il mio
  await page.evaluate(() => { DM.ui.botFast = true; });
  // i bot (Germania e Italia) giocano, poi tocca al Regno Unito
  await page.waitForFunction(() => DM.game.p === 2 && !DM.botRunning(), null, { timeout: 120000 });
  assert.match(await hud(), /Regno Unito/);
  assert.match(await hud(), /Mosse 0\/8 · Spari 0\/8/);   // Macchina del tempo: 8 mosse e 8 spari dal primo giro
  await shot('scenario-europa');
  // i nomi: alla Capitale «Nome dello stato», a una Città «Dai un nome» (si vede anche sulla mappa ingrandita)
  await page.evaluate(() => { DM.announce.clear(); DM.ui.selB = DM.capitalOf(DM.game, 2); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); });
  await page.click('#info [data-act=namestate]');
  await page.fill('#nameIn', 'Regno di Leo'); await page.press('#nameIn', 'Enter');
  await page.waitForFunction(() => DM.game.names[2] === 'Regno di Leo');
  assert.match(await hud(), /Regno di Leo/);
  await page.evaluate(() => { DM.ui.selB = DM.game.sites.find(s => s.o === 2 && s.name === 'Manchester'); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB && DM.ui.selB.id; DM.redraw(); });
  await page.click('#info [data-act=namesite]');
  assert.equal(await page.inputValue('#nameIn'), 'Manchester');
  await page.fill('#nameIn', 'Fortezza Rossa'); await page.click('#info [data-act=nameok]');
  assert.match(await page.locator('#info').innerText(), /ora si chiama «Fortezza Rossa»/);
  assert.ok(await ev(() => DM.game.sites.some(s => s.name === 'Fortezza Rossa')));
  await page.evaluate(() => { const s = DM.game.sites.find(z => z.name === 'Fortezza Rossa'); DM.camera.at(s.x, s.y, 30); DM.ui.selB = s; DM.ui.more = true; DM.ui.moreFor = DM.ui.selB && DM.ui.selB.id; DM.redraw(); });
  await shot('nomi-edifici');
  // tornando al menu i colori tornano quelli normali; la partita è tra quelle salvate
  await page.click('#toMenu');
  assert.equal(await ev(() => DM.PLAYER_COLORS[0]), '#c0392b');
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  assert.match(await page.locator('#menuBody').innerText(), /⏳ Macchina del tempo[\s\S]*8 giocatori/);
  assert.deepEqual(errors, []);
});

test('macchina del tempo in più persone sullo stesso telefono: ognuno sceglie il suo stato, l’obiettivo segreto si vede solo nel proprio turno', async () => {
  if (!(await page.locator('#game').isHidden())) await page.click('#toMenu');
  await page.click('[data-m=gioca]'); await page.click('[data-m=locale]');
  while ((await page.locator('[data-m=elimina]').count()) >= 3) { await page.locator('[data-m=elimina]').last().click(); await page.click('[data-m=eliminaSi]'); }
  await page.click('[data-m=nuova]'); await page.click('[data-m=mode][data-arg=scenario]');
  await page.click('[data-m=scen][data-arg=corea1950]');
  assert.match(await page.locator('#menuBody').innerText(), /Quale stato vuoi guidare\?/);
  await page.click('[data-m=smulti][data-arg="1"]');
  assert.match(await page.locator('#menuBody').innerText(), /Quali stati guidate\?/);
  await page.click('[data-m=sside][data-arg="2"]');   // Corea del Nord (già scelta) + Corea del Sud
  assert.equal(await page.locator('.scenside.on').count(), 2);
  await page.click('[data-m=sside][data-arg="0"]'); await page.click('[data-m=sside][data-arg="0"]');   // tolta e rimessa
  await page.click('[data-m=sside][data-arg="2"]'); await page.click('[data-m=sside][data-arg="2"]');
  assert.equal(await page.locator('.scenside.on').count(), 2);
  await page.click('[data-m=iniziaScen]');
  await page.waitForFunction(() => DM.game && DM.game.scen === 'corea1950' && !document.getElementById('game').hidden);
  assert.deepEqual(await ev(() => [0, 1, 2, 3].map(o => DM.isBot(DM.game, o))), [false, true, false, true]);
  // tocca alla Corea del Nord: si vede solo il suo obiettivo
  await page.waitForSelector('#cardPop:not([hidden]) .goal');
  assert.match(await page.locator('#cardPop').innerText(), /Obiettivo segreto per\s+Corea del Nord/i);
  await page.click('[data-act=goalok]');
  assert.equal(await page.locator('#saveT .goalbox').count(), 1);
  assert.match(await page.locator('#saveT .goalbox').innerText(), /di Corea del Nord/);
  // fine turno: gioca la Cina (bot), poi tocca alla Corea del Sud, che vede il suo
  await page.evaluate(() => { DM.ui.botFast = true; });
  await page.click('#end');
  await page.waitForFunction(() => DM.game.p === 2 && !DM.botRunning(), null, { timeout: 120000 });
  await page.waitForSelector('#cardPop:not([hidden]) .goal');
  assert.match(await page.locator('#cardPop').innerText(), /Obiettivo segreto per\s+Corea del Sud/i);
  await page.click('[data-act=goalok]');
  assert.match(await page.locator('#saveT .goalbox').innerText(), /di Corea del Sud/);
  assert.deepEqual(errors, []);
});

test('multiplayer, Antichità: il capo la sceglie, l’amico (senza Laboratorio) gioca con le regole antiche (collegamento di prova)', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); }
  await B.evaluate(() => DM.Prefs.set({ lab: false }));   // l'amico non ha il Laboratorio
  for (const p of [A, B]) { await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  const until = (p, re, t) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), re.source, { timeout: t || 15000 });
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  const code = await A.locator('.roomcode').innerText();
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await A.waitForFunction(() => /👤 Giocatore 2/.test(document.getElementById('menu').innerText));
  await A.click('[data-m=mmode][data-arg=antica]');
  await until(B, /Antichità[\s\S]*Truppe, armi e materiali/);
  await A.click('[data-m=mvia]');
  await A.waitForSelector('#game:not([hidden])'); await B.waitForSelector('#game:not([hidden])');
  const setup = async P => {
    await P.waitForSelector('[data-act=kit]', { timeout: 20000 });
    await P.click('[data-act=kit][data-arg="0"]');
    await P.evaluate(() => {
      const G = DM.game; let xy;
      for (let k = 0; k < 5000 && !xy; k++) { const x = 2 + Math.random() * 56, y = 2 + Math.random() * 38; if ([[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]].every(d => !DM.capitalSpotError(G, x + d[0], y + d[1], G.np))) xy = [x, y]; }
      const c = document.getElementById('c'), r = c.getBoundingClientRect();
      c.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + xy[0] / DM.W * r.width, clientY: r.top + xy[1] / DM.H * r.height }));
    });
  };
  await setup(A); await until(B, /Tocca a te/); await setup(B);
  for (const P of [A, B]) await P.waitForFunction(() => DM.game.phase === 'play', null, { timeout: 30000 });
  for (const P of [A, B]) assert.deepEqual(await P.evaluate(() => [DM.mode, DM.game.map.opts.mode, DM.TROOP_KEYS, DM.game.players[1].res.F]), ['antica', 'antica', 'SFLKTPNCX', 2]);
  const state = P => P.evaluate(() => DM.serialize(DM.game).replace(/"saved":\d+,/, ''));
  assert.equal(await state(A), await state(B));
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('multiplayer, scenari: ognuno sceglie il suo stato, gli altri sono bot del capo; l’obiettivo segreto solo sul proprio telefono', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  const until = (p, re, t) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), re.source, { timeout: t || 15000 });
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  const code = await A.locator('.roomcode').innerText();
  await B.fill('#mcode', code); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await A.click('[data-m=mmode][data-arg=scenario]');
  await until(B, /Chi guida quale stato\?/);
  // il capo cambia data: 6 giugno 1944 (gli stati cambiano), poi torna al 1941
  await A.click('[data-m=msopt][data-arg="scen=europa1944"]');
  await until(B, /Stati Uniti · 👑 Giocatore 1/);
  await shot('scenario-online-1944', B);
  await A.click('[data-m=msopt][data-arg="scen=europa1941"]');
  await until(B, /Germania · 👑 Giocatore 1/);
  // il capo ha la Germania, l'amico l'Italia (i primi liberi); l'amico prende il Regno Unito, il capo non può prenderlo
  assert.deepEqual(await A.evaluate(() => DM.Online.room.seats.slice(0, 2).map(z => z.side)), [0, 1]);
  await B.click('[data-m=mside][data-arg="2"]');
  await A.waitForFunction(() => DM.Online.room.seats[1].side === 2);
  await A.evaluate(() => DM.Online.side(2));
  assert.equal(await A.evaluate(() => DM.Online.room.seats[0].side), 0);
  await until(B, /Regno Unito · 👤 Giocatore 2 \(tu\)/);
  await A.click('[data-m=msopt][data-arg="lvl=facile"]');
  await shot('scenario-online-stanza', B);
  await A.click('[data-m=mvia]');
  await A.waitForSelector('#game:not([hidden])'); await B.waitForSelector('#game:not([hidden])');
  // i posti sono diventati gli stati: Germania (capo, posto 0), Regno Unito (amico, posto 2), il resto bot Facili
  assert.deepEqual(await B.evaluate(() => [DM.Online.seat, DM.game.scen, DM.game.np, DM.isBot(DM.game, 2), DM.isBot(DM.game, 0), DM.game.bots[1], DM.game.names[2]]), [2, 'europa1941', 8, false, false, 'facile', 'Regno Unito']);
  assert.equal(await A.evaluate(() => DM.Online.seat), 0);
  // ognuno vede solo il suo obiettivo, e la carta salta fuori solo quando è il suo turno (con l'OK che chiude sempre)
  const goalSeen = async (P, o) => {
    // (se un bot ha pescato una carta, per esempio in Alta montagna, prima si vede quella: si chiude e poi c'è l'obiettivo)
    for (let z = 0; z < 5; z++) {
      await P.waitForSelector('#cardPop:not([hidden]) .card-in');
      if (await P.locator('#cardPop .goal').count()) break;
      await P.click('#cardPop [data-act=cardok]');
      await P.waitForFunction(() => document.querySelector('#cardPop:not([hidden]) .goal') || (DM.game.cardsShown || []).length, null, { timeout: 15000 });
    }
    await P.waitForSelector('#cardPop:not([hidden]) .goal');
    const g = await P.evaluate(o => DM.goalText(DM.game, o), o);
    assert.ok((await P.locator('#cardPop').innerText()).includes(g));
    await P.click('[data-act=goalok]');
    assert.equal(await P.locator('#cardPop').isHidden(), true);
    assert.equal(await P.locator('#saveT .goalbox').count(), 1);
    assert.ok((await P.locator('#saveT .goalbox').innerText()).includes(g));
  };
  await goalSeen(A, 0);
  await B.waitForTimeout(800);
  assert.equal(await B.locator('#cardPop').isHidden(), true, 'non è il turno dell’amico: niente carta');
  // la Germania (capo) finisce il turno; l'Italia (bot) gioca sul telefono del capo; poi tocca all'amico
  await A.evaluate(() => { DM.ui.botFast = true; });
  await A.click('#end');
  await B.waitForFunction(() => DM.game.p === 2, null, { timeout: 120000 });
  await until(B, /Tocca a te/, 30000);
  await goalSeen(B, 2);
  const state = P => P.evaluate(() => DM.serialize(DM.game).replace(/"saved":\d+,/, ''));
  assert.equal(await state(A), await state(B));
  // Vichy è neutrale anche online
  assert.deepEqual(await B.evaluate(() => [DM.game.neutral, DM.atPeace(DM.game, 2, 7)]), [[7], true]);
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('Assedio: nel Medioevo; chi difende (bot) si schiera dentro le mura, chi attacca sceglie il lato', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","batHelp":true,"sieHelp":true}'); } catch (e) {} });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  for (const m of ['gioca', 'locale', 'nuova']) await p.click(`[data-m=${m}]`);
  assert.ok(await p.locator('[data-m=gtype][data-arg=assedio]').isEnabled(), 'anche in Damamondo (l’Assedio moderno)');
  await p.click('[data-m=epoch][data-arg=medioevo]');
  await p.click('[data-m=gtype][data-arg=assedio]');
  assert.equal(await p.locator('[data-m=np]').count(), 1, 'solo in due');
  assert.match(await p.locator('#menuBody').innerText(), /chi attacca 50 punti, chi difende 43/);
  await p.click('[data-m=who][data-arg^="1:"]:has-text("Bot")');
  await p.fill('#seed', '10');   // una città in pianura (50 punti a chi attacca)
  await p.click('[data-m=inizia]');
  // il bot (chi difende) si schiera per primo, poi tocca a te
  await p.waitForFunction(() => DM.game && DM.game.bat && DM.game.bat.siege && DM.game.p === 0 && !document.getElementById('game').hidden, null, { timeout: 60000 });
  const S = await p.evaluate(() => DM.game.bat.siege);
  assert.ok(await p.evaluate(() => DM.game.units.filter(u => u.o === 1).every(u => DM.siegeInside(DM.game.bat.siege, u.x, u.y, 0))), 'tutti dentro le mura');
  assert.match(await p.locator('#hud').innerText(), /Schieramento · 50 punti/);
  await p.click('#hud [data-side=ecoP]');
  await p.click('#shop [data-act=batbuy][data-arg=Q]');   // l'Ariete
  await p.click('#shop [data-act=batbuy][data-arg=S]');
  await p.click('#shop [data-act=batbuy][data-arg=W]');   // la Torre d'assedio: non sta nell'elenco delle truppe dell'epoca, ma va vista nella riserva
  await p.click('#side .x');
  await p.click('#spT');
  assert.equal(await p.locator('#resSheet [data-res=W]').count(), 1, 'la Torre d’assedio è nella riserva');
  await p.click('#resSheet [data-res=Q]');
  const tap = async (x, y) => {
    await p.evaluate(([x, y]) => { const v = document.getElementById('vp'), Z = DM.ui.Z, c = document.getElementById('c'); v.scrollLeft = c.offsetLeft + x * Z - v.clientWidth / 2; v.scrollTop = c.offsetTop + y * Z - v.clientHeight * .4; }, [x, y]);
    const Z = await p.evaluate(() => DM.ui.Z), vp = await p.locator('#c').boundingBox(); await p.touchscreen.tap(vp.x + x * Z, vp.y + y * Z);
  };
  const R = await p.evaluate(() => DM.siegeStrips(DM.game)[0]);
  await tap(R.x0 + 1.5, (R.y0 + R.y1) / 2);
  assert.match(await p.locator('#info').innerText(), /Attacchi dal lato sinistro/);
  assert.equal(await p.evaluate(() => DM.game.bat.siege.side), 0);
  await p.click('#end');
  await p.waitForFunction(() => !DM.game.bat.dep, null, { timeout: 30000 });
  assert.match(await p.locator('#hud').innerText(), /Giro 1\/30 .*🏰 30\.000\/30\.000/s);
  assert.ok(S.r === 4.5);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('Battaglia: Tipo di partita → Battaglia contro un bot; negozio a punti, schieramento nascosto, «Pronto», rinforzi', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","batHelp":true,"sieHelp":true}'); } catch (e) {} });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  for (const m of ['gioca', 'locale', 'nuova']) await p.click(`[data-m=${m}]`);
  await p.click('[data-m=epoch][data-arg=polvere]');
  await p.click('[data-m=gtype][data-arg=battaglia]');
  assert.equal(await p.locator('[data-m=np]').count(), 3, 'da 2 a 4 giocatori');
  assert.equal(await p.locator('#isl').count(), 0, 'niente opzioni della mappa, solo il numero');
  await p.click('[data-m=who][data-arg^="1:"]:has-text("Bot")');
  await p.fill('#seed', '5');
  await p.click('[data-m=inizia]');
  await p.waitForFunction(() => DM.game && DM.game.bat && !document.getElementById('game').hidden, null, { timeout: 30000 });
  assert.match(await p.locator('#hud').innerText(), /Schieramento · 50 punti/);
  assert.equal(await p.locator('#end span').innerText(), 'Pronto');
  // il negozio a punti
  await p.click('#hud [data-side=ecoP]');
  for (let i = 0; i < 4; i++) await p.click('#shop [data-act=batbuy][data-arg=S]');
  await p.click('#shop [data-act=batsell][data-arg=S]');
  assert.deepEqual(await p.evaluate(() => [DM.game.players[0].pts, DM.game.players[0].res.S]), [47, 3]);
  await p.click('#side .x');
  // schiera dalla Riserva nella zona di partenza
  await p.click('#spT'); await p.click('#resSheet [data-res=S]');
  const tap = async (x, y) => {   // come tapCm: prima la mappa scorre fino al punto
    await p.evaluate(([x, y]) => { const v = document.getElementById('vp'), Z = DM.ui.Z, c = document.getElementById('c'); v.scrollLeft = c.offsetLeft + x * Z - v.clientWidth / 2; v.scrollTop = c.offsetTop + y * Z - v.clientHeight * .4; }, [x, y]);
    const Z = await p.evaluate(() => DM.ui.Z), vp = await p.locator('#c').boundingBox(); await p.touchscreen.tap(vp.x + x * Z, vp.y + y * Z);
  };
  for (const [x, y] of await p.evaluate(() => DM.battleSpots(DM.game, 0, 'S').slice(0, 2))) await tap(x, y);
  assert.equal(await p.evaluate(() => DM.game.units.length), 2);
  await p.click('#end');
  // il bot compra, schiera, poi la battaglia comincia: tocca di nuovo a te
  await p.waitForFunction(() => !DM.game.bat.dep && DM.game.p === 0, null, { timeout: 60000 });
  assert.ok(await p.evaluate(() => DM.game.units.filter(u => u.o === 1).length >= 15), 'il bot ha schierato il suo esercito');
  assert.match(await p.locator('#hud').innerText(), /Giro 1\/60 · Mosse 0\/10 · Spari 0\/10 · ⚔️ 47 punti/);
  // il rinforzo: entra dalla zona di partenza, si muove dal turno dopo
  await p.click('#spT'); await p.click('#resSheet [data-res=S]');
  await tap(...await p.evaluate(() => DM.battleSpots(DM.game, 0, 'S')[0]));
  assert.match(await p.locator('#info').innerText(), /rinforzo, si muove e spara dal prossimo turno/);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('Battaglia e Assedio per tutti, a Laboratorio spento: la scelta c’è, le altre prove no; l’aiuto della prima volta si vede una volta sola', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  const nuova = async () => { for (const m of ['gioca', 'locale', 'nuova']) await p.click(`[data-m=${m}]`); };
  await nuova();
  assert.equal(await p.locator('[data-m=gtype]').count(), 3);
  assert.equal(await p.locator('[data-m=mode][data-arg=regni]').count(), 0, 'Regni resta nel Laboratorio');
  assert.equal(await p.locator('#mgen').count(), 0, 'e anche la mappa nuova');
  assert.doesNotMatch(await p.locator('#menuBody').innerText(), /🧪|Laboratorio|fogli/);
  await p.click('[data-m=mode][data-arg=scenario]');
  assert.equal(await p.locator('[data-m=gtype]').count(), 0);
  assert.equal(await p.locator('[data-m=tfil]').count(), 0, 'le battaglie storiche arrivano più avanti');
  await p.click('[data-m=mode][data-arg=normale]');
  const via = async (t, bot) => {
    await p.click(`[data-m=gtype][data-arg=${t}]`);
    assert.doesNotMatch(await p.locator('#menuBody').innerText(), /🧪|Laboratorio|fogli/);
    if (bot) await p.click('[data-m=who][data-arg^="1:"]:has-text("Bot")');
    await p.click('[data-m=inizia]');
    await p.waitForFunction(() => DM.game && DM.game.bat && DM.game.bat.dep && DM.game.p === 0 && !document.getElementById('game').hidden, null, { timeout: 60000 });
  };
  const menu = async () => { await p.evaluate(() => { DM.leaveGame(); DM.showMenu('home'); }); await nuova(); };
  await via('battaglia', true);
  await p.waitForSelector('#bathelp:not([hidden])');
  assert.match(await p.locator('#bathelp').innerText(), /La tua prima Battaglia[\s\S]*Compra\.[\s\S]*Schiera\.[\s\S]*Vinci/);
  assert.equal(await p.locator('#bathelpL li').count(), 4);
  await p.click('[data-bhx]');
  assert.ok(await p.locator('#bathelp').isHidden());
  await p.click('#hud [data-side=ecoP]'); await p.click('#side [data-tab=helpP]');
  assert.match(await p.locator('#helpP').innerText(), /Schiera\./, 'le stesse righe restano nella scheda Aiuto');
  assert.doesNotMatch(await p.locator('#helpP').innerText(), /dalla Capitale/);
  await menu(); await via('battaglia', false);
  await p.waitForTimeout(300);
  assert.ok(await p.locator('#bathelp').isHidden(), 'la seconda volta non si vede');
  await menu(); await via('assedio', true);
  await p.waitForSelector('#bathelp:not([hidden])');
  assert.match(await p.locator('#bathelp').innerText(), /Il tuo primo Assedio[\s\S]*Chi attacca vince[\s\S]*Chi difende vince/);
  await p.keyboard.press('Escape');
  assert.ok(await p.locator('#bathelp').isHidden());
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('Battaglia: 👥 Gruppo (aggiungi le vicine, si muovono insieme, «Annulla» le riporta indietro); nel turno del bot si guarda con i propri occhi', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","batHelp":true,"sieHelp":true}'); } catch (e) {} });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  for (const m of ['gioca', 'locale', 'nuova']) await p.click(`[data-m=${m}]`);
  await p.click('[data-m=epoch][data-arg=medioevo]');
  await p.click('[data-m=gtype][data-arg=battaglia]');
  await p.click('[data-m=who][data-arg^="1:"]:has-text("Bot")');
  await p.fill('#seed', '5');
  await p.click('[data-m=inizia]');
  await p.waitForFunction(() => DM.game && DM.game.bat && !document.getElementById('game').hidden, null, { timeout: 30000 });
  // tre Fanti vicini nella zona di partenza
  await p.evaluate(() => { const G = DM.game; for (let i = 0; i < 3; i++) { DM.battleBuy(G, 'S'); const s = DM.battleSpots(G, 0, 'S')[0]; DM.deploy(G, 'S', s[0], s[1]); } DM.redraw(); });
  // durante lo schieramento del bot si guarda con gli occhi del Giocatore 1: le truppe del bot non si vedono
  assert.equal(await p.evaluate(() => { const G = DM.game; G.p = 1; const v = DM.viewer(G); G.p = 0; return v; }), 0);
  await p.click('#end');
  await p.waitForFunction(() => !DM.game.bat.dep && DM.game.p === 0, null, { timeout: 60000 });
  assert.equal(await p.evaluate(() => { const G = DM.game; G.p = 1; const v = DM.viewer(G); const hid = G.units.filter(u => u.o === 1).every(u => DM.hiddenFrom(G, u, v)); G.p = 0; return v + ':' + hid; }), '0:true');
  const tap = async (x, y) => {
    await p.evaluate(([x, y]) => { const v = document.getElementById('vp'), Z = DM.ui.Z, c = document.getElementById('c'); v.scrollLeft = c.offsetLeft + x * Z - v.clientWidth / 2; v.scrollTop = c.offsetTop + y * Z - v.clientHeight * .4; }, [x, y]);
    const Z = await p.evaluate(() => DM.ui.Z), vp = await p.locator('#c').boundingBox(); await p.touchscreen.tap(vp.x + x * Z, vp.y + y * Z);
  };
  const mine = () => p.evaluate(() => DM.game.units.filter(u => u.o === 0).map(u => [u.x, u.y]));
  const before = await mine();
  await tap(...before[0]);
  await p.click('#bubble [data-act=groupu]');
  assert.match(await p.locator('#info').innerText(), /Gruppo: 1 truppa/);
  await p.click('#info [data-act=gnear]');
  assert.match(await p.locator('#info').innerText(), /Gruppo: 3 truppe/);
  const c = before.reduce((a, q) => [a[0] + q[0] / 3, a[1] + q[1] / 3], [0, 0]);
  await tap(c[0] + 1, c[1]);
  assert.match(await p.locator("#info").innerText(), /3 truppe del gruppo si muovono insieme[\s\S]*Carica: 3 truppe corpo a corpo vicine si muovono con 1 mossa sola/);
  assert.equal(await p.evaluate(() => DM.game.moved), 1);   // 🧪 la carica: 3 Fanti vicini, una mossa sola
  const after = await mine();
  after.forEach((q, i) => assert.ok(Math.abs(q[0] - before[i][0] - 1) < .1 && Math.abs(q[1] - before[i][1]) < .1, 'tutte avanti di 1 cm, in formazione: ' + JSON.stringify([before, after])));
  await p.click('#undo');
  assert.match(await p.locator('#info').innerText(), /Mossa del gruppo annullata: 3 truppe tornano/);
  assert.deepEqual(await mine(), before);
  assert.equal(await p.evaluate(() => DM.game.moved), 0);
  await p.click('#info [data-act=gend]');
  assert.equal(await p.evaluate(() => DM.ui.group), null);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 Regni (prova): il bottone 🔍 apre la mappa vista da vicino (20 volte), si trascina, «Esci» torna alla mappa; senza Laboratorio non c’è', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  const start = regni => p.evaluate(regni => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    if (regni) G.regni = 1;
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    if (regni) G.players[0].cu = { t: 'guer', n: 'Velari' };
    G.bots[0] = null; G.p = 0; DM.playGame(G, null);
  }, regni);
  await start(true);
  assert.ok(await p.locator('#zr').isHidden(), 'senza Laboratorio niente 🔍');
  await p.evaluate(() => DM.Prefs.set({ lab: true }));
  await start(false);
  assert.ok(await p.locator('#zr').isHidden(), 'fuori da Regni niente 🔍');
  await start(true);
  await p.evaluate(() => { DM.ui.selB = DM.capitalOf(DM.game, 0); });
  await p.click('#zr');
  await p.waitForFunction(() => DM.zoomState().on && !document.getElementById('zv').hidden);
  const z0 = await p.evaluate(() => DM.zoomState()), cap = await p.evaluate(() => { const c = DM.capitalOf(DM.game, 0); return [c.x, c.y]; });
  assert.ok(Math.hypot(z0.x - cap[0], z0.y - cap[1]) < .01, 'si entra sulla Capitale scelta');
  assert.equal(z0.s, 20 * 24);
  assert.match(await p.locator('#zvt').innerText(), /20 volte/);
  // si trascina: il centro si sposta
  const box = await p.locator('#zc').boundingBox();
  await p.mouse.move(box.x + 200, box.y + 300); await p.mouse.down(); await p.mouse.move(box.x + 100, box.y + 300, { steps: 4 }); await p.mouse.up();
  assert.ok((await p.evaluate(() => DM.zoomState().x)) > z0.x, 'trascinando a sinistra si va a destra');
  await shot('regni-zoom', p);
  // ⚔️ un esercito: una pedina per truppa; toccandone una si dice chi è
  const pt = await p.evaluate(() => {
    const G = DM.game, z = DM.zoomState(), A = ['S', 'S', 'S', 'T'].map(t => DM.addUnit(G, t, 0, z.x, z.y)); DM.formArmy(G, A);
    const q = DM.zoomArmy(G, A[0]).pawns[1], cv = document.getElementById('zc'), r = cv.getBoundingClientRect();
    DM.zoomDraw(); return [r.left + cv.clientWidth / 2 + (q.x - z.x) * z.s, r.top + cv.clientHeight / 2 + (q.y - z.y) * z.s, DM.zoomArmy(G, A[0]).pawns.length];
  });
  assert.equal(pt[2], 4);
  await p.mouse.click(pt[0], pt[1]);
  await p.waitForFunction(() => /🪖 .*Esercito \d+ \(4 truppe\)/.test(document.getElementById('zvm').textContent));
  // ⚔️ l'assedio: vicino alla città nemica murata parte da solo; nello zoom «Entra nell'assedio» costa 1 mossa
  const sg = await p.evaluate(() => {
    const G = DM.game, c = DM.capitalOf(G, 1); c.inv.mon = 1e6; G.p = 1; DM.buildCityRing(G, c); G.p = 0; G.moved = 0; G.round = Math.max(G.round, 13);
    if (DM.atPeace(G, 0, 1) && DM.declareWar) DM.declareWar(G, 0, 1);
    const R = DM.cityR(c, G);
    for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283, x = c.x + Math.cos(a) * (R + .5), y = c.y + Math.sin(a) * (R + .5); if (DM.canStand(G, 'S', x, y, 0) && DM.canStand(G, 'S', c.x + Math.cos(a) * (R + .2), c.y + Math.sin(a) * (R + .2), 0)) { DM.addUnit(G, 'S', 0, x, y); break; } }
    DM.rsCheck(G, 0);
    const u = G.units.find(v => v.sg); DM.zoomOpen(u.x, u.y); return G.sieges.length;
  });
  assert.equal(sg, 1);
  await p.waitForSelector('#zvb [data-z=sgin]');
  await p.click('#zvb [data-z=sgin]');
  await p.waitForFunction(() => /20 mosse/.test(document.getElementById('zvm').textContent) && DM.game.moved === 1);
  await p.click('#zvx');
  await p.waitForFunction(() => !DM.zoomState().on && document.getElementById('zv').hidden);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 mappa nuova: la scelta c’è solo col Laboratorio e parte su «Nuova»; la partita salvata la ritrova uguale; con «Quella di prima» resta il generatore 6', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  const play = async pick => {
    await p.evaluate(() => DM.showMenu('nuova'));
    if (pick) await p.selectOption('#mgen', pick);
    await p.fill('#seed', '25'); await p.click('[data-m=inizia]');
    await p.waitForFunction(() => DM.game && !document.getElementById('game').hidden, null, { timeout: 60000 });
    return p.evaluate(() => [DM.game.map.opts.gen, !!DM.game.map.g7, Array.from(DM.game.map.cells).reduce((h, v) => (h * 31 + v) | 0, 7)]);
  };
  await p.evaluate(() => DM.showMenu('nuova'));
  assert.equal(await p.locator('#mgen').count(), 0, 'senza Laboratorio non c’è');
  const old = await play(); assert.deepEqual(old.slice(0, 2), [6, false]);
  await p.evaluate(() => { DM.Prefs.set({ lab: true }); DM.showMenu('nuova'); });
  assert.equal(await p.locator('#mgen').inputValue(), '7', 'parte su Nuova');
  await shot('mappa-nuova-menu', p);
  const now = await play(); assert.deepEqual(now.slice(0, 2), [7, true]); assert.notEqual(now[2], old[2]);
  await shot('mappa-nuova', p);
  assert.equal(await p.evaluate(() => { const H = DM.deserialize(DM.serialize(DM.game)); return Array.from(H.map.cells).reduce((h, v) => (h * 31 + v) | 0, 7); }), now[2], 'salvata e ripresa: la stessa mappa');
  assert.deepEqual(await play('6'), old, 'quella di prima è proprio quella di prima');
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 multiplayer: la mappa nuova (col Laboratorio del capo) è identica sui due telefoni', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(), errs = [];
  [A, B].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of [A, B]) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); }
  await A.evaluate(() => DM.Prefs.set({ lab: true }));
  for (const p of [A, B]) { await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  await B.fill('#mcode', await A.locator('.roomcode').innerText()); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  assert.equal(await A.locator('select[data-mopt=g7]').inputValue(), '1', 'parte su Nuova');
  await B.waitForSelector('select[data-mopt=g7]');
  await A.click('[data-m=mvia]');
  await A.waitForSelector('#game:not([hidden])'); await B.waitForSelector('#game:not([hidden])');
  const look = P => P.evaluate(() => [DM.game.map.opts.gen, !!DM.game.map.g7, Array.from(DM.game.map.cells).reduce((h, v) => (h * 31 + v) | 0, 7)]);
  const a = await look(A); assert.deepEqual(a.slice(0, 2), [7, true]); assert.deepEqual(await look(B), a);
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('🧪 👑 Regni nel menu: è una modalità, l’Epoca si sceglie a parte; guerra e pace e la storia ci sono sempre; il 🔍 solo in Regni', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  for (const m of ['gioca', 'locale', 'nuova']) await p.click(`[data-m=${m}]`);
  assert.equal(await p.locator('[data-m=mode][data-arg=antica]').count(), 0, 'le epoche non sono più nella Modalità');
  assert.equal(await p.locator('[data-m=epoch]').count(), 4);
  assert.equal(await p.locator('#dip, #sto').count(), 0, 'niente scelte per guerra e pace e la storia');
  await p.click('[data-m=mode][data-arg=regni]');
  assert.equal(await p.locator('[data-m=gtype]').count(), 0, 'in Regni niente Battaglia e Assedio');
  assert.equal(await p.locator('[data-m=epoch][data-arg=normale]').getAttribute('aria-pressed'), 'true', 'l’epoca Moderna');
  await p.click('[data-m=epoch][data-arg=medioevo]');
  assert.equal(await p.locator('[data-m=mode][data-arg=regni]').getAttribute('aria-pressed'), 'true', 'cambiando epoca si resta in Regni');
  await p.click('[data-m=who][data-arg^="1:"]:has-text("Bot")');
  if (await p.locator('#evt').count()) await p.selectOption('#evt', '0');
  await p.click('[data-m=inizia]');
  await p.waitForFunction(() => DM.game && !document.getElementById('game').hidden, null, { timeout: 60000 });
  assert.deepEqual(await p.evaluate(() => [DM.game.regni, DM.game.dip, !!DM.game.story, DM.game.map.opts.mode]), [1, 1, true, 'medioevo']);
  assert.ok(await p.locator('#zr').isVisible(), 'in Regni c’è il 🔍');
  // la partita salvata si chiama Regni
  await p.click('#toMenu'); await p.click('[data-m=gioca]'); await p.click('[data-m=locale]');
  assert.match(await p.locator('#menuBody').innerText(), /👑 Regni/);
  assert.match(await p.locator('#menuBody').innerText(), /🏰 Medioevo/);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: «🗑️ Demolisci» chiede conferma; Dispensa e Caserma intorno alle tende dell’Accampamento', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  const at = await p.evaluate(() => {
    for (let z = 0; z < 12; z++) {   // (il posto della Capitale cambia: se lì non c'è spazio si riprova)
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.p = 0; G.regni = 1; G.players[0].cu = { t: 'guer', n: 'Velari' }; DM.playGame(G, null);
    const c = DM.capitalOf(G, 0); let a = null;
    for (let r = 1.2; r < 3 && !a; r += .1) for (let t = 0; t < 6.28 && !a; t += .2) {
      const s = DM.addSite(G, 0, 'acc', c.x + Math.cos(t) * r, c.y + Math.sin(t) * r);
      if (DM.fieldCheck(G, 'granaio', s.x + .23, s.y, 0).err || DM.fieldCheck(G, 'caserma', s.x, s.y + .22, 0).err) G.sites.pop(); else a = s;
    }
    if (!a) continue;
    a.inv.mon = 1e5; DM.foodTurn(G, 0); DM.redraw();
    return [a.x, a.y, a.id];
    }
  });
  await p.evaluate(([x, y]) => DM.zoomOpen(x + .23, y), at);
  await p.waitForFunction(() => DM.zoomState().on && !document.getElementById('zv').hidden);
  await p.click('#zvb [data-z=build]');
  await p.click('#zvb [data-z=k][data-arg=granaio]');
  await p.waitForFunction(() => DM.zoomState().mode === 'place');
  await shot('regni-accampamento-1', p);
  await p.click('#zvb [data-z=put]');
  await p.waitForFunction(id => DM.game.fields.some(f => f.c === id && f.k === 'granaio'), at[2]);
  await p.click('#zvb [data-z=off]');
  await p.evaluate(([x, y]) => { DM.placeField(DM.game, 'caserma', x, y + .22, 0); DM.zoomOpen(x, y); }, at);
  await p.waitForTimeout(300);
  await shot('regni-accampamento-2', p);
  await p.click('#zvx');
  await p.waitForFunction(() => document.getElementById('zv').hidden);
  // demolire: prima la domanda, poi sparisce anche quello che c'è intorno
  await p.evaluate(id => { DM.ui.selB = DM.siteById(DM.game, id); DM.ui.more = true; DM.ui.moreFor = id; DM.redraw(); }, at[2]);
  await p.click('#info [data-act=demo]');
  assert.match(await p.locator('#info').innerText(), /Demolisci\? È gratis.*va perso.*Dispensa, Caserma/);
  await shot('regni-demolisci', p);
  await p.click('#info [data-act=demono]');
  assert.ok(await p.evaluate(id => !!DM.siteById(DM.game, id), at[2]));
  await p.click('#info [data-act=demo]');
  await p.click('#info [data-act=demoyes]');
  assert.deepEqual(await p.evaluate(id => [!!DM.siteById(DM.game, id), DM.game.fields.some(f => f.c === id), DM.ui.selB], at[2]), [false, false, null]);
  await p.evaluate(() => { DM.ui.selB = DM.capitalOf(DM.game, 0); DM.redraw(); });
  assert.match(await p.locator('#bubble').innerText(), /tip[oi] di cibo/);
  await shot('regni-varieta', p);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 🔥 Disordini, rivolta coi ribelli in città e città indipendente (fumetto, mappa, zoom)', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  const id = await p.evaluate(() => {
    for (let z = 0; z < 20; z++) {   // (il posto della Capitale cambia: se lì non c'è spazio si riprova)
      const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
      DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
      let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
      G.bots[0] = null; G.p = 0; G.regni = 1; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.round = 25; DM.playGame(G, null);
      const c = DM.capitalOf(G, 0); let s = null;
      for (let t = 0; t < 6.28 && !s; t += .2) {
        const x = c.x + Math.cos(t) * 5, y = c.y + Math.sin(t) * 5;
        if ([0, 1, 2, 3, 4, 5, 6, 7].every(i => DM.canStand(G, 'S', x + Math.cos(i * .785) * 1.2, y + Math.sin(i * .785) * 1.2)) && !G.sites.some(q => Math.hypot(q.x - x, q.y - y) < 3)) s = DM.addSite(G, 0, 'citta', x, y);
      }
      if (!s) continue;
      s.name = 'Tolosa'; s.inv.mon = 20000; DM.claim(G, 0, s.x, s.y); DM.foodTurn(G, 0); DM.ctTurn(G, 0); s.pop = 3000;
      DM.CLASSES.forEach(k => { s.ct[k.k] = 10; }); DM.rivTurn(G, 0);
      DM.ui.selB = s; DM.redraw(); return s.id;
    }
  });
  assert.match(await p.locator('#bubble').innerText(), /Disordini.*Contadini/);
  await shot('regni-rivolta-1-disordini', p);
  const say = await p.evaluate(id => { const G = DM.game, s = DM.siteById(G, id); G.round = s.riv.at; const m = DM.rivTurn(G, 0); DM.ui.selB = s; DM.redraw(); return m; }, id);
  assert.match(say, /RIVOLTA a Tolosa.*6 ribelli/);
  assert.match(await p.locator('#bubble').innerText(), /Rivolta.*6 ribelli.*Indipendente tra 3 giri/);
  await shot('regni-rivolta-2-ribelli', p);
  await p.evaluate(() => { DM.ui.selB = null; DM.redraw(); });
  await shot('regni-rivolta-2b-mappa', p);
  await p.evaluate(id => { const s = DM.siteById(DM.game, id); DM.zoomOpen(s.x, s.y); }, id);
  await p.waitForFunction(() => DM.zoomState().on && !document.getElementById('zv').hidden);
  await p.waitForTimeout(400);
  await shot('regni-rivolta-3-zoom', p);
  await p.click('#zvx');
  await p.waitForFunction(() => document.getElementById('zv').hidden);
  const free = await p.evaluate(id => { const G = DM.game, s = DM.siteById(G, id); let m = ''; for (let i = 0; i < 3; i++) { G.round++; DM.CLASSES.forEach(k => { s.ct[k.k] = 10; }); m = DM.rivTurn(G, 0); } DM.ui.selB = s; DM.redraw(); return [m, s.o === DM.rebOwner(G)]; }, id);
  assert.match(free[0], /Tolosa è diventata indipendente/); assert.ok(free[1]);
  assert.match(await p.locator('#info').innerText(), /Città indipendente, tenuta dai ribelli/);
  await shot('regni-rivolta-4-indipendente', p);
  // le altre classi: sciopero, Mercanti, colpo di stato
  for (const [k, re] of [['l', /Sciopero.*Miniere e Officine ferme/], ['m', /Mercanti se ne sono andati.*metà soldi/], ['n', /Colpo di stato.*Il regno resta tuo/]]) {
    await p.evaluate(k => {
      const G = DM.game, c = DM.capitalOf(G, 0); delete c.riv; delete c.rivNo; delete c.ctConq;
      const mad = () => { DM.CLASSES.forEach(z => { c.ct[z.k] = z.k === k ? 5 : 10; }); };
      G.units = G.units.filter(u => u.o !== 0); mad(); DM.rivTurn(G, 0); G.round = c.riv.at; mad(); DM.rivTurn(G, 0); DM.ui.selB = c; DM.redraw();
    }, k);
    assert.match(await p.locator('#bubble').innerText(), re);
    await shot('regni-rivolta-5-' + k, p);
  }
  // il gioco va avanti: il turno passa saltando i ribelli
  assert.equal(await p.evaluate(() => { const G = DM.game; DM.endTurn(G); DM.redraw(); return G.p; }), 1);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 🎭 all’inizio si sceglie la cultura (tipo e nome), poi si vede nel pannello della città', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.p = 0; G.regni = 1; G.round = 25; DM.playGame(G, null); DM.foodTurn(G, 0); DM.ctTurn(G, 0); DM.redraw();
  });
  await p.waitForSelector('#cardPop .cult'); await p.waitForTimeout(700);   // (la carta finisce di girarsi)
  assert.equal(await p.locator('#cardPop .cuo').count(), 6);
  assert.ok(await p.locator('[data-act=cuok]').isDisabled());
  await shot('regni-cultura-1-scelta', p);
  await p.fill('#cuName', 'Lunari'); await p.click('[data-act=cupick][data-arg=cont]');
  assert.equal(await p.inputValue('#cuName'), 'Lunari', 'il nome scritto resta');
  const box = await p.locator('[data-act=cuok]').boundingBox(); assert.ok(box.y + box.height <= p.viewportSize().height, 'il bottone si vede tutto');
  await shot('regni-cultura-2-scelta', p);
  await p.click('[data-act=curnd]'); assert.notEqual(await p.inputValue('#cuName'), 'Lunari');
  await p.click('[data-act=cupick][data-arg=lab]'); await p.fill('#cuName', 'Lunari'); await p.click('[data-act=cuok]');
  await p.waitForFunction(() => document.getElementById('cardPop').hidden);
  assert.deepEqual(await p.evaluate(() => DM.game.players[0].cu), { t: 'lab', n: 'Lunari' });
  await p.evaluate(() => { const G = DM.game, c = DM.capitalOf(G, 0); G.players[1].cu = { t: 'prol', n: 'Orbani' }; c.cu = { 0: 70, 1: 30 }; DM.ui.selB = c; DM.redraw(); });
  assert.match(await p.locator('#bubble').innerText(), /🎭 70% Lunari · 30% Orbani/);
  await p.evaluate(() => { DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); });
  assert.match(await p.locator('#info .cup').textContent(), /Lunari 70%.*la più diffusa.*Orbani 30%.*metà del pro.*miniere \+10%/);
  await p.evaluate(() => { const e = document.querySelector('#info .cup'); for (let q = e; q; q = q.parentElement) if (q.tagName === 'DETAILS') q.open = true; e.scrollIntoView({ block: 'center' }); });
  await shot('regni-cultura-3-pannello', p);
  assert.match(await p.locator('#info .cup').textContent(), /1 punto ogni 4 giri/);
  // 📜 le leggi della cultura: una esclude l'altra
  await p.evaluate(() => { DM.game.round++; DM.lawToggle(DM.game, 'unica'); DM.ui.lawsOpen = true; DM.redraw(); });
  assert.equal(await p.locator('[data-act=lawt][data-arg=toll]').first().getAttribute('disabled'), '');
  await p.evaluate(() => { const b = document.querySelector('[data-act=lawt][data-arg=toll]'); for (let q = b; q; q = q.parentElement) { q.hidden = false; if (q.tagName === 'DETAILS') q.open = true; } b.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(500);   // (il pannello finisce di aprirsi)
  await p.evaluate(() => { document.documentElement.scrollLeft = 0; document.body.scrollLeft = 0; });
  await shot('regni-cultura-4-leggi', p);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 🧳 si mandano i coloni da una città all’altra: elenco, viaggio sulla mappa, arrivo', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  const id = await p.evaluate(() => {
    for (let z = 0; z < 20; z++) {   // (il posto della Capitale cambia: se lì non c'è spazio si riprova)
      const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
      DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
      let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
      G.bots[0] = null; G.p = 0; G.regni = 1; G.round = 25; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.playGame(G, null);
      const c = DM.capitalOf(G, 0); let s = null;
      for (let t = 0; t < 6.28 && !s; t += .1) { const x = c.x + Math.cos(t) * 8, y = c.y + Math.sin(t) * 8; if (DM.canStand(G, 'S', x, y) && !DM.colSea(G, c, { x, y }) && !G.sites.some(q => Math.hypot(q.x - x, q.y - y) < 3)) s = DM.addSite(G, 0, 'citta', x, y); }
      if (!s) continue;
      s.name = 'Tolosa'; DM.claim(G, 0, s.x, s.y); DM.foodTurn(G, 0); DM.ctTurn(G, 0); DM.cuTurn(G, 0); c.pop = 6000; s.pop = 3000; s.cu = { 1: 100 }; s.cuQ = 1;
      DM.ui.selB = c; DM.ui.more = true; DM.ui.moreFor = c.id; DM.redraw(); return s.id;
    }
  });
  await p.click('[data-act=colo]');
  assert.match(await p.locator('.colo').innerText(), /500 abitanti: Velari[^]*Tolosa[^]*2 giri[^]*Velari 0% → 14%/);
  await p.evaluate(() => document.querySelector('.colo').scrollIntoView({ block: 'start' }));
  await shot('regni-coloni-1-elenco', p);
  await p.click('[data-act=colgo]');
  assert.match(await p.locator('#info').innerText(), /500 Velari partono.*Tolosa: arrivano tra 2 giri/);
  assert.match(await p.locator('#bubble').textContent(), /500 Velari verso Tolosa: tra 2 giri/);
  await p.evaluate(id => { const G = DM.game, s = DM.siteById(G, id); G.round++; DM.ui.more = false; DM.ui.selB = null; DM.ui.msg = ''; DM.redraw(); const v = document.getElementById('vp'), c = document.getElementById('c'), k = G.colo[0], Z = DM.ui.Z; v.scrollLeft = c.offsetLeft + (k.x0 + k.x1) / 2 * Z - v.clientWidth / 2; v.scrollTop = c.offsetTop + (k.y0 + k.y1) / 2 * Z - v.clientHeight / 2; }, id);
  await p.waitForTimeout(300);
  await shot('regni-coloni-2-viaggio', p);
  const m = await p.evaluate(id => { const G = DM.game; G.round++; const r = DM.colTurn(G, 0); DM.ui.msg = r; DM.ui.selB = DM.siteById(G, id); DM.redraw(); return r; }, id);
  await p.waitForTimeout(200);
  assert.match(m, /arrivati a Tolosa \(ora sono il 14%\)/);
  assert.match(await p.locator('#bubble').textContent(), /86% Orbani · 14% Velari/);
  await shot('regni-coloni-3-arrivo', p);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 🌍 i coloni in un altro regno: si chiede, l’altro accetta, poi 📣 la rivolta', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  const id = await p.evaluate(() => {
    for (let z = 0; z < 20; z++) {
      const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
      DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
      let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
      G.bots = [null, null]; G.p = 0; G.regni = 1; G.dip = 1; G.dw = []; G.round = 25; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.playGame(G, null);
      const c = DM.capitalOf(G, 0); let s = null;
      for (let t = 0; t < 6.28 && !s; t += .1) { const x = c.x + Math.cos(t) * 8, y = c.y + Math.sin(t) * 8; if (DM.canStand(G, 'S', x, y) && !DM.colSea(G, c, { x, y }) && !G.sites.some(q => Math.hypot(q.x - x, q.y - y) < 3)) s = DM.addSite(G, 1, 'citta', x, y); }
      if (!s) continue;
      s.name = 'Orba'; DM.claim(G, 1, s.x, s.y); [0, 1].forEach(o => { DM.foodTurn(G, o); DM.ctTurn(G, o); }); DM.cuTurn(G, 0); c.pop = 6000; c.inv.mon = 50000; s.pop = 3000; s.cu = { 1: 100 }; s.ctConq = null;
      DM.ui.selB = c; DM.ui.more = true; DM.ui.moreFor = c.id; DM.redraw(); return s.id;
    }
  });
  await p.click('[data-act=colo]');
  await p.evaluate(() => document.querySelector('.colo').scrollIntoView({ block: 'start' }));
  assert.match(await p.locator('.colo').innerText(), /Negli altri regni[^]*10\.000 soldi[^]*Orba[^]*0% → 14%/);
  await shot('regni-estero-1-elenco', p);
  await p.click(`[data-act=colgo][data-arg="${id}"]`);
  await p.waitForFunction(() => /500 coloni a Orba/.test(document.body.innerText));
  await p.waitForTimeout(400);
  await shot('regni-estero-2-richiesta', p);
  await p.locator('button:has-text("Accetta")').first().click();
  assert.equal(await p.evaluate(() => DM.game.colo.length + ':' + DM.capitalOf(DM.game, 0).inv.mon), '1:40000');
  // più avanti: quattro gruppi arrivati, il 40%
  await p.evaluate(id => { const G = DM.game, s = DM.siteById(G, id); G.colo = []; G.round = 45; s.pop = 5000; s.cu = { 1: 60, 0: 40 }; s.colG = { 0: { n: 4, i: 1, u: 0 } }; DM.announce.clear && G.news && (G.news = []); DM.ui.colo = 0; DM.ui.more = false; DM.ui.selB = null; DM.redraw();
    const v = document.getElementById('vp'), c = document.getElementById('c'), Z = DM.ui.Z; v.scrollLeft = c.offsetLeft + s.x * Z - v.clientWidth / 2; v.scrollTop = c.offsetTop + s.y * Z - v.clientHeight * .35; }, id);
  await p.waitForTimeout(300);
  const at = await p.evaluate(id => { const s = DM.siteById(DM.game, id), r = document.getElementById('c').getBoundingClientRect(), Z = r.width / DM.W; return [r.left + s.x * Z, r.top + s.y * Z]; }, id);
  await p.touchscreen.tap(at[0], at[1]);
  await p.waitForSelector('[data-act=colcall]');
  const info = await p.locator('#info').textContent();
  assert.match(info, /4 gruppi di tuoi coloni/); assert.doesNotMatch(info, /integrati: \d|\d+ gruppi su|si sono integrati/);
  await p.locator('[data-act=colcall]').scrollIntoViewIfNeeded();
  await shot('regni-estero-3-citta', p);
  await p.click('[data-act=colcall]');
  await p.click('[data-act=colcallyes]');
  assert.match(await p.locator('#info').innerText(), /si ribellano: 3 ribelli/);
  await p.waitForTimeout(300);
  await shot('regni-estero-4-rivolta', p);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 🕯️ le religioni nel pannello della città, si cambia il nome, e il Tempio nello zoom', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  const at = await p.evaluate(() => {
    for (let z = 0; z < 20; z++) {
      const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
      DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
      let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
      G.bots[0] = null; G.p = 0; G.regni = 1; G.round = 25; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.playGame(G, null);
      const c = DM.capitalOf(G, 0); DM.foodTurn(G, 0); DM.ctTurn(G, 0); DM.cuTurn(G, 0); c.pop = 6000; c.inv.mon = 60000; c.name = 'Tolosa';
      G.rel = [{ id: 1, n: 'Culto di Velaro', g: ['fish', 'calm'], c: c.id, r: 14 }, { id: 2, n: 'Voce di Mareva', g: ['money', 'dmg'], c: 0, r: 18 }]; G.relN = 2; c.rel = { 1: 52, 2: 24 }; DM.ctTurn(G, 0); c.ct.p = 25;
      let pos = null;
      for (let r = .1; r < .8 && !pos; r += .03) for (let a = 0; a < 6.28 && !pos; a += .2) { const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (!DM.fieldCheck(G, 'tempio', x, y, DM.fieldAngle(G, x, y)).err) pos = [x, y]; }
      if (!pos) continue;
      DM.ui.selB = c; DM.ui.more = false; DM.redraw(); return pos;
    }
  });
  assert.match(await p.locator('#bubble').textContent(), /52% Culto di Velaro · 24% Voce di Mareva/);
  await p.evaluate(() => { DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); });
  const t = await p.locator('#info').textContent();
  assert.match(t, /Religioni.*Culto di Velaro.*52%.*doni interi.*pesca \+10%.*rabbia −5.*Voce di Mareva.*metà dei doni.*Non crede a niente il 24%.*religione del regno: Culto di Velaro/);
  const view = () => p.evaluate(() => { const e = [...document.querySelectorAll('#info .cup')].pop(); e.scrollIntoView({ block: 'start' }); });
  await view(); await p.waitForTimeout(200);
  await shot('regni-religioni-1-pannello', p);
  // 🙏 i Sacerdoti: la sesta barra, con le ragioni
  assert.match(t, /Sacerdoti 25.*altre religioni in città.*metà velocità/);
  await p.evaluate(() => { const e = document.querySelector('#info .ctp'); e.scrollIntoView({ block: 'end' }); });
  await p.waitForTimeout(200);
  await shot('regni-sacerdoti-1-barre', p);
  await p.evaluate(() => { const G = DM.game, c = DM.capitalOf(G, 0); c.riv = { k: 'p', pr: G.round + 4, o: 0 }; DM.ui.more = false; DM.redraw(); });
  await p.waitForTimeout(200);
  assert.match(await p.locator('#bubble').textContent(), /Proteste dei Sacerdoti: rabbia \+10 nelle tue città vicine, ancora per 4 giri/);
  await shot('regni-sacerdoti-2-proteste', p);
  await p.evaluate(() => { delete DM.capitalOf(DM.game, 0).riv; DM.ui.more = true; DM.redraw(); });
  await p.click('[data-act=namerel]');
  await p.fill('#nameIn', 'Via del Vento');
  await p.click('[data-act=nameok]');
  assert.equal(await p.evaluate(() => DM.game.rel[0].n), 'Via del Vento');
  await p.evaluate(([x, y]) => DM.zoomOpen(x, y), at);
  await p.waitForFunction(() => DM.zoomState().on && !document.getElementById('zv').hidden);
  await p.click('#zvb [data-z=build]');
  await p.locator('#zvb [data-z=k][data-arg=tempio]').scrollIntoViewIfNeeded();
  assert.match(await p.locator('#zvb [data-z=k][data-arg=tempio]').innerText(), /Tempio[^]*15\.000 soldi · max 1/);
  await shot('regni-religioni-2-elenco', p);
  await p.click('#zvb [data-z=k][data-arg=tempio]');
  await p.waitForFunction(() => DM.zoomState().mode === 'place');
  await p.click('#zvb [data-z=put]');
  await p.waitForFunction(() => DM.cityHas(DM.game, DM.capitalOf(DM.game, 0), 'tempio'));
  await p.click('#zvb [data-z=off]');
  await p.waitForTimeout(300);
  await shot('regni-religioni-3-tempio', p);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: ⚔️ se un bot assedia la tua città lo zoom si apre da solo, fa vedere tutti e poi si richiude', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.p = 0; G.regni = 1; G.round = 30; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.dipSetup(G); DM.foodInit(G); DM.declareWar(G, 1, 0);
    const c = DM.capitalOf(G, 0), R = DM.cityR(c, G); c.name = 'Tolosa'; c.inv.mon = 1e6; DM.buildCityRing(G, c);
    let an = 0; for (let k = 0; k < 63; k++) if ([.2, .6, 1.2].every(d => DM.canStand(G, 'S', c.x + Math.cos(k / 10) * (R + d), c.y + Math.sin(k / 10) * (R + d), 1))) { an = k / 10; break; }
    [...'TTYSSSSSSSS'].forEach((t, i) => DM.addUnit(G, t, 1, c.x + Math.cos(an + (i % 4 - 1.5) * .1) * (R + 1), c.y + Math.sin(an + (i % 4 - 1.5) * .1) * (R + 1)));
    [...'SSS'].forEach((t, i) => DM.addUnit(G, t, 0, c.x + Math.cos(i) * R * .5, c.y + Math.sin(i) * R * .5));
    DM.rsCheck(G, 1); DM.playGame(G, null);
  });
  assert.equal(await p.evaluate(() => DM.game.sieges.length), 1);
  assert.equal(await p.evaluate(() => DM.zoomState().on), false);
  await p.evaluate(() => document.getElementById('end').click());   // (una carta può stare davanti al pulsante)
  await p.waitForFunction(() => DM.zoomState().on && /assedia Tolosa|Assedio di Tolosa/.test(document.getElementById('zvm').textContent), null, { timeout: 30000 });
  // la città e tutti gli assedianti stanno nello schermo
  assert.ok(await p.evaluate(() => { const G = DM.game, V = DM.zoomState(), c = document.getElementById('zc'); return G.units.filter(u => u.sg).every(u => Math.abs(u.x - V.x) * V.s < c.clientWidth / 2 && Math.abs(u.y - V.y) * V.s < c.clientHeight / 2); }));
  await shot('regni-assedio-bot', p);
  await p.waitForFunction(() => DM.game.p === 0 && !DM.botRunning(), null, { timeout: 60000 });
  assert.equal(await p.evaluate(() => DM.zoomState().on), false, 'alla fine si richiude');
  assert.equal(await p.evaluate(() => document.getElementById('zv').hidden), true);
  // chi chiude lo zoom col dito non se lo vede riaprire in quel turno
  await p.evaluate(() => document.getElementById('end').click());  await p.waitForFunction(() => DM.zoomState().on, null, { timeout: 30000 });
  await p.evaluate(() => { window.again = 0; DM.zoomClose(true); const o = DM.zoomOpen; DM.zoomOpen = function () { window.again++; return o.apply(this, arguments); }; });
  await p.waitForFunction(() => DM.game.p === 0 && !DM.botRunning(), null, { timeout: 60000 });
  assert.equal(await p.evaluate(() => window.again), 0);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 🕊️ i bot cominciano in pace; si chiede la pace, dicono di no col motivo e poi di sì', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.names[0] = 'Generale Rosso'; G.p = 0; G.regni = 1; G.round = 25; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.dipSetup(G); DM.playGame(G, null);
    const c = DM.capitalOf(G, 0); DM.foodTurn(G, 0); DM.ctTurn(G, 0); c.name = 'Tolosa';
    DM.ui.selB = c; DM.ui.more = true; DM.ui.moreFor = c.id; DM.redraw();
  });
  const box = p.locator('#info .ally', { hasText: 'Guerra e pace' }), see = () => box.evaluate(e => e.scrollIntoView({ block: 'center' }));
  assert.match(await box.textContent(), /Non sei in guerra con nessuno/);
  await see(); await p.waitForTimeout(200); await shot('regni-pace-1', p);
  await p.click('[data-act=dipwar]'); await p.click('[data-act=dipwaryes]');
  await p.click('[data-act=dippeace]'); await p.waitForTimeout(200);
  assert.match(await box.textContent(), /dice di no: la guerra è appena cominciata \(riprova tra 4 giri\)/);
  await see(); await shot('regni-pace-2', p);
  await p.evaluate(() => { const G = DM.game; G.round += 12; G.units = G.units.filter(u => u.o !== 1); DM.capitalOf(G, 0).inv.mon = 300000; DM.capitalOf(G, 1).inv.mon = 0; DM.redraw(); });
  await p.click('[data-act=dippeace]'); await p.waitForTimeout(200);
  assert.ok(await p.evaluate(() => DM.noWar(DM.game, 0, 1)));
  assert.match(await box.textContent(), /In pace con/);
  await see(); await shot('regni-pace-3', p);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 🏛️ il governo sotto la contentezza del regno: si sceglie, si conferma, poi si aspetta', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.names[0] = 'Generale Rosso'; G.p = 0; G.regni = 1; G.round = 25; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.dipSetup(G); DM.playGame(G, null);
    const c = DM.capitalOf(G, 0); DM.foodTurn(G, 0); DM.ctTurn(G, 0); c.name = 'Tolosa';
    c.inv.mon = 60000; DM.redraw();
  });
  await p.click('[data-side=ecoP]'); await p.waitForTimeout(400);
  const box = p.locator('.laws.gov'), view = async n => { await box.evaluate(e => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(250); await shot(n, p); };
  assert.match(await box.textContent(), /Governo: 👑 Monarchia/);
  await p.click('[data-act=gov]'); assert.equal(await box.locator('.law').count(), 4); await view('regni-governo-1');
  await p.click('[data-act=govask][data-arg=rep]'); await view('regni-governo-2');
  await p.click('[data-act=govyes]');
  assert.match(await box.textContent(), /Governo: 🏛️ Repubblica.*disordini ancora per 3 giri: rabbia \+15.*Si può cambiare dal giro 49/);
  assert.ok(await p.locator('[data-act=govask][data-arg=mil]').isDisabled()); await view('regni-governo-3');
  // 🗳️ il Parlamento: il voto si vede prima, col no resta il decreto
  assert.match(await box.textContent(), /Elezioni al giro 49/);
  await p.evaluate(() => { const c = DM.capitalOf(DM.game, 0); Object.assign(c.ct, { c: 72, l: 66, m: 45, g: 50, n: 25 }); DM.redraw(); });
  await p.click('[data-act=gov]'); await p.click('[data-act=laws]');
  const laws = p.locator('.laws:has([data-act=laws])');
  assert.match(await laws.textContent(), /Leva obbligatoria.*passa 3 a 2.*Tasse alte.*non passa 2 a 3/);
  await view('regni-parlamento-1');
  await p.click('[data-act=lawask][data-arg=tasse]'); assert.match(await laws.textContent(), /Col decreto d’urgenza lo fai lo stesso/);
  await p.locator('[data-act=lawdec]').evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200); await shot('regni-parlamento-2', p);
  await p.click('[data-act=lawdec]'); assert.match(await box.textContent(), /Un decreto pesa ancora: tutte le classi −10/);
  await p.click('[data-act=lawt][data-arg=leva]'); assert.ok(await p.evaluate(() => DM.lawPending(DM.game, 0, 'leva') && DM.lawPending(DM.game, 0, 'tasse')));
  await p.click('button[data-side-close]'); await p.waitForTimeout(400);
  await p.evaluate(() => { const c = DM.capitalOf(DM.game, 0); DM.ui.selB = c; DM.ui.more = true; DM.ui.moreFor = c.id; DM.redraw(); });
  await p.click('[data-act=dipwar]'); const dip = p.locator('#info .ally', { hasText: 'Guerra e pace' });
  assert.match(await dip.textContent(), /passa 3 a 2/); await dip.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200); await shot('regni-parlamento-3', p);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 👑 la famiglia reale: il sovrano, i figli, la scelta dell’erede, il nome della dinastia e la Storia', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.names[0] = 'Generale Rosso'; G.p = 0; G.regni = 1; G.round = 25; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.dipSetup(G); DM.playGame(G, null);
    const c = DM.capitalOf(G, 0); DM.foodTurn(G, 0); DM.ctTurn(G, 0); c.name = 'Tolosa';
    c.inv.mon = 60000; DM.redraw();
  });
  await p.evaluate(() => {
    const G = DM.game; DM.storySetup(G); G.players.forEach(q => { delete q.dy; }); DM.dyScan(G);
    const S = G.players[0].dy; DM.dyRename(G, 'Montescuro'); Object.assign(S.K, { n: 'Manfredi', f: 0, t: 'gue', q: 1, r0: 3 }); S.us = { Manfredi: 1 };
    S.kids = [{ n: 'Costanza', f: 1, t: 'sag', b: 10 }, { n: 'Aimone', f: 0, t: 'ava', b: 20 }]; DM.redraw();
  });
  await p.click('[data-side=ecoP]'); await p.waitForTimeout(400);
  const box = p.locator('.laws.dyn');
  assert.match(await box.textContent(), /Famiglia reale: Re Manfredi/);
  await p.click('[data-act=dyn]');
  assert.match(await box.textContent(), /Dinastia dei Montescuro.*Manfredi, guerriero.*Re da 22 giri.*Costanza, saggia erede.*Principessa · adulta.*Aimone, avaro.*bambino, adulto tra 7 giri/);
  const view = async n => { await box.evaluate(e => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(250); await shot(n, p); };
  await view('regni-dinastie-1');
  await p.click('[data-act=heir][data-arg="1"]'); assert.match(await box.textContent(), /Aimone, avaro erede/);
  await p.click('[data-act=dytree]'); assert.equal(await box.locator('svg.dytree .tc').count(), 3); assert.match(await box.locator('svg.dytree .now').textContent(), /Manfredi/);
  await p.evaluate(() => { const G = DM.game, S = G.players[0].dy; G.round = 70; S.K.end = 70; S.kids[1].b = 62; DM.rand = () => .99; DM.dyTurn(G, 0); DM.redraw(); });
  assert.match(await box.textContent(), /Re Aimone.*reggenza fino al giro 74/); await view('regni-dinastie-2');
  // 🌳 l'albero: Manfredi è morto, Aimone regna, sua sorella resta; poi un altro sovrano e due figli
  assert.equal(await box.locator('svg.dytree .king').count(), 1); assert.match(await box.locator('svg.dytree').textContent(), /Manfredi.*Costanza.*Aimone/);
  await p.evaluate(() => { const G = DM.game, S = G.players[0].dy; S.kids = [{ n: 'Ginevra', f: 1, t: 'dip', b: 80 }]; G.round = S.K.end = 125; DM.dyTurn(G, 0); S.kids = [{ n: 'Lotario', f: 0, t: 'gue', b: 131 }, { n: 'Violante', f: 1, t: 'fes', b: 140 }]; G.round = 145; DM.redraw(); });
  await box.locator('svg.dytree').evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(250); await shot('regni-albero', p);
  assert.equal(await box.locator('svg.dytree .tc').count(), 6);
  await p.click('button[data-side-close]'); await p.waitForTimeout(400);
  await p.evaluate(() => { const c = DM.capitalOf(DM.game, 0); DM.ui.selB = c; DM.ui.more = true; DM.ui.moreFor = c.id; DM.redraw(); });
  await p.click('[data-act=namedyn]'); await p.fill('#nameIn', 'Roccalta'); await p.click('[data-act=nameok]');
  await p.evaluate(() => DM.openStory()); await p.waitForTimeout(400);
  assert.match(await p.locator('body').textContent(), /dinastia dei Roccalta[^]*orì re Manfredi[^]*Salì al trono suo figlio Aimone, ancora bambino/);
  await shot('regni-dinastie-3', p);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 🎨 i personaggi all’inizio del turno, e le notizie le legge solo il padrone (anche con due telefoni)', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.names[0] = 'Generale Rosso'; G.p = 0; G.regni = 1; G.round = 25; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.dipSetup(G); DM.playGame(G, null);
    const c = DM.capitalOf(G, 0); DM.foodTurn(G, 0); DM.ctTurn(G, 0); c.name = 'Tolosa';
    c.inv.mon = 60000; DM.redraw();
  });
  const turn = async (sw, n) => {
    await p.evaluate(sw => {
      const G = DM.game, c = DM.capitalOf(G, 0); G.bots = [null, null]; G.p = 1; DM.dyScan(G); G.players.forEach(q => { q.dy.K.r0 = 5; q.dy.K.end = 999; q.dy.kids = [{ n: 'Aimone', f: 0, t: 'sag', b: 9 }]; delete q.pg; });
      if (sw === 'warn') { c.ct.m = 35; G.players[0].ct = { log: [], b: G.round, w0: 1 }; DM.lawsOf(G, 0).on.tasse = 1; } else { G.players[0].pg = { w: {}, P: [{ n: 'Tullo', f: 0, j: 'forno', c: c.id, r: 1, s: 1 }] }; Object.keys(c.ct).forEach(k => { c.ct[k] = 60; }); }
      const r0 = DM.rand; window.r0 = window.r0 || r0; DM.rand = sw === 'warn' ? window.r0 : () => 0; if (sw !== 'warn') G.players[0].dy.kids.push({ n: 'Isotta', f: 1, t: 'sag', b: 9 }); DM.redraw();
    }, sw);
    await p.click('#end'); await p.waitForFunction(() => DM.game.p === 0); await p.waitForTimeout(500);
    const t = await p.locator('#info').textContent(); await shot(n, p); return t;
  };
  assert.match(await turn('back', 'regni-personaggi-1'), /Il forno di Tullo, a Tolosa, ha aperto la terza bottega/);
  assert.match(await turn('warn', 'regni-personaggi-2'), /💰.*(chiude bottega|comprato una mappa|non fa più sconti)/);
  assert.deepEqual(errs, []);
  await ctx.close();
  // online: l'amico finisce il turno, il re del capo muore: lo legge solo il capo
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(); [A, B].forEach(q => q.on('pageerror', e => errs.push(e.message)));
  for (const q of [A, B]) { await q.goto(URL); await q.waitForSelector('[data-m=gioca]'); await q.click('[data-m=gioca]'); await q.click('[data-m=multi]'); }
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode'); await B.fill('#mcode', await A.locator('.roomcode').innerText()); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await A.click('[data-m=mvia]'); await B.waitForSelector('#game:not([hidden])');
  for (const q of [A, B]) {
    await q.waitForSelector('[data-act=kit]', { timeout: 20000 }); await q.click('[data-act=kit][data-arg="0"]');
    await q.evaluate(() => { const G = DM.game; let xy; for (let k = 0; k < 5000 && !xy; k++) { const x = 2 + Math.random() * 56, y = 2 + Math.random() * 38; if (!DM.capitalSpotError(G, x, y, G.np)) xy = [x, y]; } DM.placeCapital(G, xy[0], xy[1]); DM.redraw(); });
  }
  await A.waitForFunction(() => DM.game.phase === 'play' && DM.game.p === 0);
  await A.evaluate(() => { const G = DM.game; G.regni = 1; G.round = 30; G.players.forEach((q, i) => { q.cu = { t: 'guer', n: 'Popolo ' + i }; }); DM.foodInit(G); DM.ctTurn(G, 0); DM.dyScan(G); G.players.forEach(q => { q.dy.K.r0 = 5; q.dy.K.end = 999; }); G.players[0].dy.K.end = 31; DM.redraw(); });
  await A.click('#end'); await B.waitForFunction(() => DM.game.p === 1 && DM.game.regni); await B.waitForTimeout(400);
  await B.click('#end'); await A.waitForFunction(() => DM.game.p === 0 && DM.game.round === 31); await A.waitForTimeout(700); await B.waitForTimeout(400);
  assert.match(await A.locator('#info').textContent(), /È mort[oa] (re|la regina)/);
  assert.doesNotMatch(await B.locator('body').innerText(), /mort[oa] (re|la regina)/);
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('🧪 👑 Regni: 🎯 il Lanciarazzi mostra dove arriva e dove è troppo vicino, come un mortaio', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots = [null, null]; G.p = 0; G.regni = 1; G.round = 30; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.storySetup(G); DM.foodInit(G); G.units.length = 0;
    let c = null; for (let y = 8; y < 32 && !c; y++) for (let x = 8; x < 50 && !c; x++) if ([[0, 0], [.9, 0], [-3, 1]].every(d => ['P', 'D', 'G', 'L'].includes(DM.bAt(G, x + d[0], y + d[1])))) c = [x, y];
    const add = (t, o, x, y) => { const u = { id: 9000 + G.units.length, t, o, x, y, px: x, py: y, hp: DM.TROOPS[t].hp, m: false, s: false, carried: 0 }; G.units.push(u); return u; };
    const m = add('m', 0, c[0], c[1]); add('S', 1, c[0] + .9, c[1]); add('S', 1, c[0] - 3, c[1] + 1);
    DM.playGame(G, null); DM.ui.Z = 32; DM.ui.sel = m; DM.redraw(); DM.focusMap(c[0], c[1]);
  });
  await p.evaluate(() => { const x = document.getElementById('cardPop'); if (x) x.hidden = true; const st = document.createElement('style'); st.textContent = '#toast,#annbox{display:none!important}'; document.head.append(st); });
  assert.match(await p.locator('#bubble').innerText(), /gittata da 1,5 a 5 cm/);
  await p.waitForTimeout(500); await shot('lanciarazzi-1', p);
  assert.deepEqual(await p.evaluate(() => { const G = DM.game, z = DM.deadZone(G, G.units[0]); return [z.min, z.max, z.only, DM.deadZone(G, G.units[1])]; }), [1.5, 5, true, null]);
  await p.evaluate(() => { window.dz = []; const f = DM.drawDeadZone; DM.drawDeadZone = function (cx, x, y, z, full) { dz.push(full); return f.apply(this, arguments); }; });
  await p.locator('#bubble [data-act=shootu]').click(); await p.waitForTimeout(500); await shot('lanciarazzi-2', p);
  assert.equal(await p.evaluate(() => dz.pop()), true);
  assert.deepEqual(errs, []);
  await ctx.close();
});
test('il negozio: 🔎 si cerca cosa comprare; la città si chiama col suo nome nel fumetto, nel Banco e lungo le strade', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots = [null, null]; G.p = 0; DM.storySetup(G); DM.storyCheck(G, -1); DM.playGame(G, null);
    const c = DM.capitalOf(G, 0); c.inv.mon = 90000; DM.ui.selB = c; DM.redraw(); window.nome = G.story.nm[c.id];
  });
  await p.evaluate(() => { const x = document.getElementById('cardPop'); if (x) x.hidden = true; const st = document.createElement('style'); st.textContent = '#toast,#annbox{display:none!important}'; document.head.append(st); });
  const nome = await p.evaluate(() => nome); assert.ok(nome);
  assert.match(await p.locator('#bubble .bt').innerText(), new RegExp('^' + nome + '\\s*Capitale')); await p.waitForTimeout(400); await shot('nome-citta', p);
  await p.click('[data-side=ecoP]'); await p.waitForTimeout(400);
  assert.match(await p.locator('#ecoT .ecoHead').innerText(), new RegExp(nome));
  const vis = () => p.evaluate(() => [...document.querySelectorAll('#shop .item')].filter(e => e.offsetHeight > 0).map(e => e.querySelector('.what > b').textContent)), all = (await vis()).length;
  await p.fill('#shopQ', 'citta'); assert.ok((await vis()).includes('Città') && (await vis()).every(t => /citt/i.test(t)), 'anche senza accento');
  await p.fill('#shopQ', 'pozion'); assert.ok((await vis()).length >= 5, 'tutto il gruppo'); assert.equal(await p.locator('#shop .statkey').isVisible(), false);
  await p.fill('#shopQ', 'zzz'); assert.deepEqual(await vis(), []); assert.ok(await p.locator('#shopNo').isVisible());
  await p.fill('#shopQ', 'carro'); await p.evaluate(() => DM.redraw()); assert.ok((await vis()).length >= 2 && (await vis()).every(t => /carr/i.test(t)), 'resta cercato quando si ridisegna');
  await p.locator('#shopT').evaluate(e => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(250); await shot('negozio-cerca', p);
  await p.click('button[data-side-close]'); await p.click('[data-side=ecoP]'); assert.equal((await vis()).length, all, 'riaperto, c’è di nuovo tutto');
  assert.deepEqual(errs, []);
  await ctx.close();
});
test('🧪 👑 Regni: 🤝 le alleanze coi bot: chiede qualcosa in cambio, si accetta, si portano i minerali', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 3); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.p = 0; G.bots = [null, 'normale', 'normale']; G.regni = 1; DM.dipSetup(G); DM.storySetup(G); DM.foodInit(G); G.round = 20; G.units = []; DM.BP.cm = 999;
    [[0, 5], [1, 5], [2, 12]].forEach(([o, n]) => { const s = DM.capitalOf(G, o); s.inv.mon = 0; for (let i = 0; i < n; i++) DM.addUnit(G, 'T', o, s.x + 1, s.y); });
    const c = DM.capitalOf(G, 0); c.inv.mat.ferro = 9000; DM.playGame(G, null); DM.ui.selB = c; DM.ui.more = true; DM.ui.moreFor = c.id; DM.redraw(); window.cap0 = c;
  });
  await p.evaluate(() => { const x = document.getElementById('cardPop'); if (x) x.hidden = true; const st = document.createElement('style'); st.textContent = '#toast,#annbox{display:none!important}'; document.head.append(st); });
  const box = p.locator('#info .ally').filter({ hasText: 'Alleanze' }), see = async n => { await box.evaluate(e => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(250); await shot(n, p); };
  await p.click('#info [data-act=askally][data-arg="1"]'); assert.match(await box.innerText(), /si allea con te se gli dai 5 t di ferro\.\s+Ha paura di /); await see('alle-1');
  await p.click('#info [data-act=dealyes]'); assert.match(await box.innerText(), /Consegnati 0 kg su 5 t, entro il giro 32/);
  await p.evaluate(() => { const G = DM.game, s = DM.capitalOf(G, 1), u = DM.addUnit(G, 'C', 0, s.x + .5, s.y); u.cg = { mon: 0, mat: { ferro: 3000 } }; DM.unloadCargo(G, u, s, 'ferro'); DM.redraw(); window.car = u; });
  assert.match(await box.innerText(), /Consegnati 3 t su 5 t/); await see('alle-2');
  await p.evaluate(() => { const G = DM.game; car.cg.mat.ferro = 2000; DM.unloadCargo(G, car, DM.capitalOf(G, 1), 'ferro'); DM.declareWar(G, 2, 1); DM.redraw(); });
  assert.match(await box.innerText(), /Alleati: /); assert.equal(await p.locator('#info [data-act=askally]').count(), 0, 'con 3 stati ci si allea solo in due');
  await p.click('#info [data-act=allyleave]'); assert.match(await box.innerText(), /se lo lasci adesso è un tradimento/); await see('alle-3');
  await p.click('#info [data-act=allyleaveno]');
  assert.deepEqual(errs, []);
  await ctx.close();
});
test('Assedio moderno: da «Nuova partita» in Damamondo; barriere, posti di blocco, bunker, un Soldato nel bunker', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","batHelp":true,"sieHelp":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  for (const m of ['gioca', 'locale', 'nuova']) await p.click(`[data-m=${m}]`);
  await p.click('[data-m=gtype][data-arg=assedio]');
  assert.match(await p.locator('#menuBody').innerText(), /barriere di cemento, posti di blocco e bunker[\s\S]*città larga circa 9 cm/);
  await p.click('[data-m=bsize][data-arg=grande]'); assert.match(await p.locator('#menuBody').innerText(), /chi difende 164 .*75 giri/); await p.locator('[data-m=bsize][data-arg=grande]').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await shot('assedio-moderno-menu', p);
  await p.click('[data-m=bsize][data-arg=piccola]');
  await p.click('[data-m=who][data-arg^="0:"]:has-text("Bot")'); await p.fill('#seed', '10'); await p.click('[data-m=inizia]');
  await p.waitForFunction(() => DM.game && DM.game.bat && DM.game.bat.siege && DM.game.p === 1 && !document.getElementById('game').hidden, null, { timeout: 30000 });
  assert.ok(await p.evaluate(() => DM.siegeNow(DM.game)));
  assert.match(await p.locator('#info').innerText(), /La città è in pianura: intorno alle barriere/);
  const see = async (x, y, z) => { await p.evaluate(([x, y, z]) => { if (z) { DM.ui.Z = z; DM.redraw(); } const v = document.getElementById('vp'), Z = DM.ui.Z, c = document.getElementById('c'); v.scrollLeft = c.offsetLeft + x * Z - v.clientWidth / 2; v.scrollTop = c.offsetTop + y * Z - v.clientHeight * .36; }, [x, y, z]); await p.waitForTimeout(250); };
  const tap = async (x, y) => { await see(x, y); const Z = await p.evaluate(() => DM.ui.Z), b = await p.locator('#c').boundingBox(); await p.touchscreen.tap(b.x + x * Z, b.y + y * Z); await p.waitForTimeout(200); };
  const [B, W] = await p.evaluate(() => { const G = DM.game, f = q => { const w = G.walls.filter(q)[0]; return [w.x, w.y]; }; DM.battleBuy(G, 'S'); DM.redraw(); return [f(w => w.tower), f(w => !w.gate && !w.tower)]; });
  await tap(...W); assert.match(await p.locator('#info').innerText(), /Barriera · vita 3\.000\/3\.000[\s\S]*Fai un bunker qui \(3 punti\)/);
  await p.click('#spT'); await p.click('#resSheet [data-res=S]'); await tap(...B);
  assert.match(await p.locator('#info').innerText(), /schierato nel bunker/);
  // una vista di tutto: qualche pezzo rovinato e una breccia, i Carrarmati e l'Elicottero di chi attacca
  await p.evaluate(() => {
    const G = DM.game, S = G.bat.siege; G.bat.dep = false; DM.ui.sel = DM.ui.selW = DM.ui.spawn = null; G.p = 1; DM.ui.msg = '';
    const far = G.walls.slice().sort((a, b) => a.x - b.x), k = far.filter(w => !w.gate && !w.tower); G.walls = G.walls.filter(w => w !== k[0] && w !== k[1]); k[2].hp = 600; k[3].hp = 1300;
    const x = S.cx - DM.siegeRho(S, Math.PI) - 1.6; DM.addUnit(G, 'T', 0, x, S.cy - 1); DM.addUnit(G, 'T', 0, x - .3, S.cy + .6); DM.addUnit(G, 'E', 0, S.cx - 2, S.cy - 2.6); [0, 1, 2].forEach(i => DM.addUnit(G, 'S', 1, S.cx - 1.5 + i * .7, S.cy + 1.5)); DM.redraw();
  });
  const C = await p.evaluate(() => [DM.game.bat.siege.cx, DM.game.bat.siege.cy]); await see(C[0], C[1], 30); await shot('assedio-moderno', p);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 Battaglia: 🥾 la marcia, 20 Moschettieri lontani dai nemici si muovono con 2 mosse', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ mode: 'polvere', bat: 'media', sz: 60 }, 5); DM.setPlayers(G, 2); DM.battleSetup(G, 'media'); G.bat.dep = false; G.units.length = 0; G.p = 0; G.moved = 0;
    window.us = []; for (let i = 0; i < 20; i++) us.push(DM.addUnit(G, 'S', 0, 12 + (i % 5) * .8, 19 + Math.floor(i / 5) * .8)); DM.addUnit(G, 'S', 1, 50, 20);
    DM.playGame(G, null); DM.ui.group = us.slice(); DM.redraw();
  });
  const at = await p.evaluate(() => { const v = document.getElementById('vp'), c = document.getElementById('c'), Z = DM.ui.Z; v.scrollLeft = c.offsetLeft + 14 * Z - v.clientWidth / 2; v.scrollTop = c.offsetTop + 20 * Z - v.clientHeight * .4; return Z; });
  await p.waitForTimeout(300); const b = await p.locator('#c').boundingBox(); await p.touchscreen.tap(b.x + 14.8 * at, b.y + 20.2 * at); await p.waitForTimeout(500);
  assert.match(await p.locator('#info').innerText(), /20 truppe del gruppo si muovono insieme[\s\S]*Marcia: 20 truppe vicine si muovono con 2 mosse/); assert.equal(await p.evaluate(() => DM.game.moved), 2);
  await shot('marcia', p); assert.deepEqual(errs, []);
  await ctx.close();
});
test('strade con tanti edifici: filtri, Miniere colorate come al Banco, si manda e si porta qui (anche da tutte)', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots = [null, null]; G.p = 0; DM.storySetup(G);
    const c = DM.capitalOf(G, 0), mk = (k, dx, dy, mt, inv) => { const z = DM.addSite(G, 0, k, c.x + dx, c.y + dy); if (mt) z.mt = mt; Object.assign(z.inv.mat, inv || {}); G.roads.push({ o: 0, a: c.id, b: z.id, x1: c.x, y1: c.y, x2: z.x, y2: z.y }); return z; };
    mk('min', 3, 0, 'ferro', { ferro: 3500 }); mk('min', 3, 2, 'ferro', { ferro: 1200 }); mk('min', -3, 0, 'oro', { oro: 40 }); mk('min', 0, 3, 'petrolio', { petrolio: 900 }); mk('min', -3, 2, 'rame', { rame: 2.5 }).atk = G.round;
    mk('citta', 5, 3).inv.mon = 30000; mk('acc', -4, -2); DM.storyCheck(G, -1); c.inv.mon = 90000; c.inv.mat.piombo = 4;
    DM.playGame(G, null); DM.ui.selB = c; DM.ui.more = true; DM.ui.moreFor = c.id; DM.redraw(); window.cap0 = c;
  });
  await p.evaluate(() => { const x = document.getElementById('cardPop'); if (x) x.hidden = true; const st = document.createElement('style'); st.textContent = '#toast,#annbox{display:none!important}'; document.head.append(st); });
  await p.click('#info [data-act=roadopen]');
  const see = async n => { await p.waitForTimeout(250); await shot(n, p); }, n = () => p.locator('#roadP .rtt').count(), msg = () => p.locator('#roadP .msg').innerText();
  assert.equal(await n(), 8, 'gli altri 7, e l’Aeroporto dentro la Capitale'); await see('strade-1');
  // si manda: metà dei soldi alla città
  await p.click('#roadP [data-act=rtf][data-arg=citta]'); assert.equal(await n(), 1);
  await p.click('#roadP .rtg[data-arg=mon]'); await p.click('#roadP [data-act=rtq][data-arg="0.5"]'); assert.match(await p.locator('#rtGo').innerText(), /Sposta 45.000 soldi a /);
  await p.click('#rtGo'); assert.match(await msg(), /45.000 soldi a /);
  // si porta qui: da tutte le Miniere di ferro, poi tutto da tutti (la Miniera attaccata resta ferma)
  await p.click('#roadP [data-act=rtdir][data-arg=from]'); await p.click('#roadP [data-act=rtf][data-arg=min]'); await see('strade-2'); assert.equal(await p.locator('#roadP .rtf .ore').count(), 4, 'i minerali, colorati');
  assert.equal(await p.locator('#roadP .rtt[disabled]').count(), 1);
  await p.click('#roadP [data-act=rtf][data-arg=ferro]'); assert.equal(await n(), 3, 'tutte e due, e «Da tutti»');
  await p.click('#rtGo'); assert.match(await msg(), /da 2 edifici: 4 t e 700 kg di ferro/); assert.equal(await p.evaluate(() => cap0.inv.mat.ferro), 4700);
  await p.click('#roadP [data-act=rtf][data-arg=""]'); await p.click('#rtGo');
  assert.deepEqual(await p.evaluate(() => [cap0.inv.mon, cap0.inv.mat.oro, cap0.inv.mat.petrolio, cap0.inv.mat.rame || 0]), [120000, 40, 900, 0]);
  assert.match(await p.locator('#roadBody').innerText(), /Non c’è niente da portare qui/);
  assert.deepEqual(errs, []);
  await ctx.close();
});
test('🧪 👑 Regni: ✏️ il nome di navi e mezzi eroi, Veterani ed Élite (anche negli eserciti e con le lettere del popolo)', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots = [null, null]; G.p = 0; G.regni = 1; G.round = 30; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.storySetup(G); DM.foodInit(G); G.units.length = 0;
    let c = null; for (let y = 6; y < 34 && !c; y++) for (let x = 6; x < 50 && !c; x++) if ([[0, 0], [2, 0], [1, 0], [0, 1], [2, 1]].every(d => DM.isSea ? DM.isSea(DM.bAt(G, x + d[0], y + d[1])) : /mare/i.test(DM.BIOME_NAME[DM.bAt(G, x + d[0], y + d[1])]))) c = [x, y];
    const add = (t, o, g, x, y, hp) => { const u = { id: 9000 + G.units.length, t, o, x, y, px: x, py: y, hp, g, an: g ? 1 : 0, m: false, s: false, carried: 0 }; G.units.push(u); return u; };
    const n = add('q', 0, 0, c[0], c[1], 7000); n.hn = 'la corazzata «Tuono»'; n.gr = 1;
    add('N', 0, 11, c[0] + 2, c[1], 3500).gr = 2; add('N', 0, 11, c[0] + 2, c[1], 3500);
    DM.playGame(G, null); DM.ui.Z = 60; DM.ui.sel = n; DM.redraw(); DM.focusMap(c[0], c[1]);
  });
  await p.evaluate(() => { const x = document.getElementById('cardPop'); if (x) x.hidden = true; const st = document.createElement('style'); st.textContent = '#toast,#annbox{display:none!important}'; document.head.append(st); });
  await p.waitForTimeout(500); await shot('nome-truppa-1', p);
  await p.locator('#bubble [data-act=nameunit]').click();
  assert.equal(await p.inputValue('#nameIn'), 'Tuono');
  assert.equal(await p.locator('#info [data-kbt=nameIn]').count(), 1, 'c’è la tastiera con le lettere del popolo');
  await p.fill('#nameIn', 'Regina del Mare'); await shot('nome-truppa-2', p);
  await p.locator('#info [data-act=nameok]').click();
  assert.match(await p.locator('#bubble').innerText(), /la corazzata «Regina del Mare»/);
  await p.waitForTimeout(300); await shot('nome-truppa-3', p);
  // in un esercito: solo la nave Élite, non quella senza grado
  await p.evaluate(() => { DM.ui.sel = DM.game.units[1]; DM.ui.more = true; DM.ui.moreFor = 'u' + DM.game.units[1].id; DM.redraw(); });
  assert.equal(await p.locator('#info [data-act=nameunit]').count(), 1);
  await p.locator('#info [data-act=nameunit]').click(); await p.fill('#nameIn', 'Skar'); await p.locator('#info [data-act=nameok]').click();
  assert.equal(await p.evaluate(() => DM.game.units[1].nk), 'Skar');
  assert.match(await p.locator('#bubble').innerText(), /«Skar»/);
  assert.deepEqual(errs, []);
  await ctx.close();
});
test('🧪 👑 Regni: ❤️ la vita di ogni nave di un esercito nemico, prima e dopo lo sparo', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots = [null, null]; G.p = 0; G.regni = 1; G.round = 30; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.storySetup(G); DM.foodInit(G); G.units.length = 0;
    let c = null; for (let y = 6; y < 34 && !c; y++) for (let x = 6; x < 50 && !c; x++) if ([[0, 0], [2, 0], [1, 0], [0, 1], [2, 1]].every(d => DM.isSea ? DM.isSea(DM.bAt(G, x + d[0], y + d[1])) : /mare/i.test(DM.BIOME_NAME[DM.bAt(G, x + d[0], y + d[1])]))) c = [x, y];
    const add = (t, o, g, x, y, hp) => { const u = { id: 9000 + G.units.length, t, o, x, y, px: x, py: y, hp, g, an: g ? 1 : 0, m: false, s: false, carried: 0 }; G.units.push(u); return u; };
    [3500, 2100, 400, 3500, 3500].forEach(h => add('N', 1, 77, c[0], c[1], h)); [1, 2, 3].forEach(() => add('v', 0, 11, c[0] + 2, c[1], 1500));
    DM.playGame(G, null); DM.ui.sel = G.units[0]; DM.redraw(); window.at = c;
    const v = document.getElementById('vp'), Z = DM.ui.Z, cv = document.getElementById('c'); v.scrollLeft = cv.offsetLeft + c[0] * Z - v.clientWidth / 2; v.scrollTop = cv.offsetTop + c[1] * Z - v.clientHeight * .4; DM.redraw();   // le navi in vista (il fumetto si nasconde se sono fuori dallo schermo)
  });
  await p.evaluate(() => { const x = document.getElementById('cardPop'); if (x) x.hidden = true; });
  const b = await p.locator('#bubble').innerText();
  assert.match(b, /❤ 13\.000\/17\.500/); assert.match(b, /Nave\s+400\/3\.500\s+Nave\s+2\.100\/3\.500\s+3× Nave\s+3\.500\/3\.500/, 'le più rovinate per prime, le uguali insieme');
  assert.ok(await p.evaluate(() => { const e = document.querySelector('#bubble .alife'); return e.scrollWidth <= e.clientWidth + 1; }));
  await p.waitForTimeout(600); await shot('esercito-vita-1', p);
  // si spara: la lista dice quanto ha perso ognuna
  await p.evaluate(() => { const G = DM.game; DM.rand0 = DM.rand; DM.rand = () => .41; DM.ui.sel = G.units.find(u => u.t === 'v'); DM.ui.mode = 'shoot'; DM.redraw(); });
  await p.evaluate(() => { const [x, y] = at, v = document.getElementById('vp'), Z = DM.ui.Z, c = document.getElementById('c'); v.scrollLeft = c.offsetLeft + x * Z - v.clientWidth / 2; v.scrollTop = c.offsetTop + y * Z - v.clientHeight * .4; });
  const [ax, ay, Z] = await p.evaluate(() => [...at, DM.ui.Z]), bb = await p.locator('#c').boundingBox(); await p.touchscreen.tap(bb.x + ax * Z, bb.y + ay * Z);
  await p.waitForFunction(() => document.querySelector('#info .alife'));
  assert.match(await p.locator('#info').innerText(), /900 danni[\s\S]*💥 affondata\s+−400/); assert.equal(await p.evaluate(() => DM.game.units.filter(u => u.t === 'N').length), 4);
  await p.waitForTimeout(600); await shot('esercito-vita-2', p);
  await p.evaluate(() => { DM.rand = DM.rand0; DM.ui.msg = 'altro'; DM.redraw(); }); assert.equal(await p.locator('#info .alife').count(), 0, 'col messaggio dopo sparisce');
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 🗣️ la lingua si sceglie con la cultura; nome, lettere, vocabolario, 🔒 e ⭐', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.said = []; Object.defineProperty(window, 'speechSynthesis', { value: { cancel() {}, getVoices: () => window.vox || [], speak(u) { window.said.push([u.text, u.lang, u.voice && u.voice.name]); } } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; });
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.p = 0; G.regni = 1; DM.dipSetup(G); DM.storySetup(G); DM.foodInit(G); DM.playGame(G, null);
  });
  await p.waitForSelector('#cardPop .lgp'); await p.waitForTimeout(700);
  const sample = () => p.locator('#cardPop .lgp').innerText(), a = await sample();
  assert.match(a, /La lingua: [\s\S]* = Città del mare · si legge /); assert.ok(await p.locator('#cardPop .lgp svg path').count() >= 5);
  assert.equal(await p.locator('[data-act=lgfav]').count(), 0, 'nessuna lingua tenuta');
  await p.click('[data-act=lgrnd]'); assert.notEqual(await sample(), a);
  await p.click('#cardPop .lgv'); assert.equal((await p.evaluate(() => said)).length, 1);
  await p.fill('#cuName', 'Orbani'); await p.click('[data-act=cupick][data-arg=mar]'); assert.equal(await p.inputValue('#cuName'), 'Orbani');
  const box = await p.locator('[data-act=cuok]').boundingBox(); assert.ok(box.y + box.height <= p.viewportSize().height, 'il bottone si vede tutto');
  const pick = await p.evaluate(() => [DM.ui.lgL.k, DM.ui.lgL.s]);
  // 🎲 il nome del popolo nasce dalla lingua; ⌨️ la tastiera con le sue lettere
  await p.click('[data-act=curnd]'); assert.match(await sample(), new RegExp('Il popolo: ' + await p.inputValue('#cuName') + ' = ')); await p.fill('#cuName', '');
  await p.click('#cardPop [data-kbt]'); assert.ok(await p.locator('#cuList').isHidden()); assert.equal(await p.getAttribute('#cuName', 'inputmode'), 'none');
  const ks = await p.locator('#cardPop [data-kbk]').evaluateAll(b => b.map(x => x.dataset.kbk)); assert.ok(ks.length >= 12 && ks.at(-1) === 'del');
  for (const i of [0, 1, 0]) await p.locator('#cardPop [data-kbk]').nth(i).click();
  assert.equal(await p.inputValue('#cuName'), ks[0].toUpperCase() + ks[1] + ks[0]); assert.equal(await p.locator('#cardPop .lgkp path').count(), 3);
  await p.click('#cardPop [data-kbk=del]'); assert.equal(await p.inputValue('#cuName'), ks[0].toUpperCase() + ks[1]); await shot('regni-lingua-4-tastiera', p);
  await p.click('#cardPop [data-kbt]'); assert.ok(await p.locator('#cuList').isVisible()); await p.fill('#cuName', 'Orbani'); await p.click('[data-act=cupick][data-arg=mar]');
  await p.click('[data-act=cuok]'); await p.waitForFunction(() => document.getElementById('cardPop').hidden);
  assert.deepEqual(await p.evaluate(() => [DM.game.players[0].lg.k, DM.game.players[0].lg.s]), pick);
  // il pannello della città: scritta, significato, pronuncia; poi la finestra
  await p.evaluate(() => { const s = DM.capitalOf(DM.game, 0); DM.ui.selB = s; DM.ui.more = true; DM.ui.moreFor = s.id; DM.redraw(); });
  const name = await p.evaluate(() => DM.lgSign(DM.game, DM.capitalOf(DM.game, 0)).n);
  assert.match(await p.locator('#info .lgc').textContent(), new RegExp(name + ' vuol dire «.+»si legge .+La lingua degli Orbani'));
  assert.ok(await p.locator('#info .lgc svg path').count() >= 3);
  await p.evaluate(() => document.querySelector('#info .lgc').scrollIntoView({ block: 'center' })); await shot('regni-lingua-1-citta', p);
  await p.click('#info [data-lgopen]'); await p.waitForSelector('#lingua:not([hidden])');
  assert.equal(await p.locator('#lingua .lgw li').count(), 46); assert.ok(await p.locator('#lingua .lga > div').count() >= 10); assert.equal(await p.locator('#lingua [data-lgwho]').count(), 2);
  assert.ok(await p.evaluate(() => { const s = document.querySelector('#lingua .sheet'); return s.scrollWidth <= s.clientWidth; }), 'niente scorrimento di lato');
  await shot('regni-lingua-2-finestra', p);
  await p.click('#lingua [data-lglock]'); assert.match(await p.locator('#linguaBody').innerText(), /L’Accademia custodisce la lingua degli Orbani/); assert.equal(await p.evaluate(() => DM.game.players[0].lg.lk), 1);
  await p.click('#lingua [data-lglock]'); assert.equal(await p.evaluate(() => DM.game.players[0].lg.lk), undefined);
  await p.click('#lingua [data-lgstar]'); assert.match(await p.locator('#lingua [data-lgstar]').innerText(), /Tenuta/);
  // ⌨️ il nome della città scritto con le lettere del popolo
  await p.click('#lingua [data-lgx]'); await p.evaluate(() => { const s = DM.capitalOf(DM.game, 0); DM.ui.selB = s; DM.ui.naming = { k: 'site', id: s.id }; DM.ui.nameVal = ''; DM.redraw(); });
  await p.click('#info [data-kbt]'); const want = await p.evaluate(() => { const b = [...document.querySelectorAll('#info [data-kbk]')].map(x => x.dataset.kbk); return [b.find(x => /^[aeiou]$/.test(x)), b.find(x => /^[lnrmtk]$/.test(x))]; });
  for (const x of [want[1], want[0], want[1], want[0]]) await p.click(`#info [data-kbk="${x}"]`);
  await shot('regni-lingua-5-nome', p); await p.click('#info [data-act=nameok]');
  assert.equal(await p.evaluate(() => DM.capitalOf(DM.game, 0).name), want[1].toUpperCase() + want[0] + want[1] + want[0]); assert.ok(await p.evaluate(() => !!DM.lgSign(DM.game, DM.capitalOf(DM.game, 0)).f));
  await p.evaluate(() => { delete DM.capitalOf(DM.game, 0).name; DM.openLingua(0); });
  // 🔊 la voce adatta allo stile, se c'è; se no quella italiana
  const say = async (k, vox) => { await p.evaluate(([k, vox]) => { window.vox = vox; DM.game.players[0].lg.k = k; DM.openLingua(0); }, [k, vox]); await p.locator('#lingua .lgw .lgv').first().click(); return [(await p.evaluate(() => said.at(-1))).slice(1).join(), await p.locator('#linguaBody').innerText()]; };
  const IT = { name: 'Alice', lang: 'it-IT' }, r1 = await say('duro', [IT, { name: 'Anna', lang: 'de-DE' }]), r2 = await say('secco', [IT]);
  assert.equal(r1[0], 'de-DE,Anna'); assert.match(r1[1], /la voce tedesca del telefono \(Anna\)/); assert.equal(r2[0], 'it-IT,Alice'); assert.match(r2[1], /non ha la voce turca: la legge quella italiana/);
  await p.evaluate(k => { DM.game.players[0].lg.k = k; DM.openLingua(0); }, pick[0]);
  // quando cambia si vede il viaggio delle parole; dell'altro popolo non si sa
  await p.evaluate(() => { const G = DM.game; G.players.forEach((q, o) => { G.round = q.lg.nx; DM.lgTurn(G, o); }); G.round = 2; DM.openLingua(0); });
  assert.match(await p.locator('#linguaBody').innerText(), /Com’è cambiata\s+Giro \d+: la «/); assert.ok(await p.locator('#lingua .lgj').count() >= 2);
  await p.click('#lingua [data-lgwho="1"]'); assert.equal(await p.locator('#lingua .lgj').count(), 0); assert.doesNotMatch(await p.locator('#linguaBody').innerText(), /Com’è cambiata/); assert.equal(await p.locator('#lingua [data-lglock]').count(), 0);
  await p.click('#lingua [data-lgx]'); assert.ok(await p.locator('#lingua').isHidden());
  // nello zoom c'è il cartello, senza errori; nella partita dopo si ritrova la lingua tenuta
  await p.evaluate(() => { const s = DM.capitalOf(DM.game, 0); DM.zoomOpen(s.x, s.y + .45); }); await p.waitForTimeout(700); await shot('regni-lingua-3-zoom', p); await p.evaluate(() => DM.zoomClose && DM.zoomClose()); await p.waitForTimeout(500);
  await p.evaluate(() => { const q = DM.game.players[0]; delete q.cu; delete q.lg; DM.game.round = 1; DM.redraw(); });
  await p.waitForSelector('#cardPop [data-act=lgfav]'); await p.waitForTimeout(700); await p.click('#cardPop [data-act=lgfav]');
  assert.match(await sample(), /⭐ Orbani/); assert.deepEqual(await p.evaluate(() => [DM.ui.lgL.k, DM.ui.lgL.s]), pick);
  await p.click('[data-act=cupick][data-arg=mar]'); await p.click('[data-act=cuok]'); assert.deepEqual(await p.evaluate(() => [DM.game.players[0].lg.k, DM.game.players[0].lg.s]), pick);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 👀 coi coloni si sa cosa succede negli altri regni (e con due telefoni gli altri non leggono niente)', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.names[0] = 'Generale Rosso'; G.p = 0; G.regni = 1; G.round = 25; G.players[0].cu = { t: 'guer', n: 'Velari' }; G.players[1].cu = { t: 'prol', n: 'Orbani' }; DM.dipSetup(G); DM.playGame(G, null);
    const c = DM.capitalOf(G, 0); DM.foodTurn(G, 0); DM.ctTurn(G, 0); c.name = 'Tolosa';
    c.inv.mon = 60000; DM.redraw();
  });
  await p.evaluate(() => {
    const G = DM.game, a = DM.capitalOf(G, 0), b = DM.capitalOf(G, 1); G.bots = [null, null]; G.p = 0; a.name = 'Tolosa'; b.name = 'Velia'; b.cu = { 1: 70, 0: 30 }; b.colG = { 0: { n: 4, i: 0, u: 0 } }; a.cu = { 0: 74, 1: 26 }; a.colG = { 1: { n: 3, i: 0, u: 0 } };
    DM.ctTurn(G, 1); DM.dyScan(G); G.players.forEach(q => { q.dy.K.r0 = 5; q.dy.K.end = 999; q.dy.kids = []; }); G.players[1].dy.K.end = 0; G.players[1].dy.kids = [{ n: 'Aimone', f: 0, t: 'sag', b: 1 }]; b.ct.g = 31; G.players[1].ct = { log: [], b: G.round, w0: 1 }; const t0 = DM.ctTargets; DM.ctTargets = (g, s) => { const t = t0(g, s); if (s === b) t.g.t = 5; return t; }; DM.redraw();
  });
  await p.click('#end'); await p.waitForFunction(() => DM.game.p === 1); await p.waitForTimeout(400);
  assert.match(await p.locator('#info').textContent(), /È mort/);
  await p.click('#end'); await p.waitForFunction(() => DM.game.p === 0); await p.waitForTimeout(500);
  assert.match(await p.locator('#info').textContent(), /I tuoi coloni a Velia \(la Capitale di .+\) raccontano:.*Sono arrabbiati: ⚔️ Guerrieri.*È mort.*Aimone/);
  await shot('regni-notizie-1', p);
  await p.evaluate(() => { DM.ui.selB = DM.capitalOf(DM.game, 0); DM.ui.more = true; DM.ui.moreFor = DM.ui.selB.id; DM.redraw(); }); await p.waitForTimeout(300);
  await p.locator('text=/sa cosa succede qui e in tutto il regno/').first().scrollIntoViewIfNeeded(); await shot('regni-notizie-2', p);
  await p.evaluate(() => { DM.ui.selB = DM.capitalOf(DM.game, 1); DM.ui.msg = ''; DM.redraw(); });
  assert.deepEqual(errs, []);
  await ctx.close();
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no"}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(); [A, B].forEach(q => q.on('pageerror', e => errs.push(e.message)));
  for (const q of [A, B]) { await q.goto(URL); await q.waitForSelector('[data-m=gioca]'); await q.click('[data-m=gioca]'); await q.click('[data-m=multi]'); }
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode'); await B.fill('#mcode', await A.locator('.roomcode').innerText()); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await A.click('[data-m=mvia]'); await B.waitForSelector('#game:not([hidden])');
  for (const q of [A, B]) {
    await q.waitForSelector('[data-act=kit]', { timeout: 20000 }); await q.click('[data-act=kit][data-arg="0"]');
    await q.evaluate(() => { const G = DM.game; let xy; for (let k = 0; k < 5000 && !xy; k++) { const x = 2 + Math.random() * 56, y = 2 + Math.random() * 38; if (!DM.capitalSpotError(G, x, y, G.np)) xy = [x, y]; } DM.placeCapital(G, xy[0], xy[1]); DM.redraw(); });
  }
  await A.waitForFunction(() => DM.game.phase === 'play' && DM.game.p === 0);
  // online: A ha i coloni nella Capitale di B; B non ne ha
  await A.evaluate(() => { const G = DM.game; G.regni = 1; G.round = 30; DM.storySetup(G); G.players.forEach((q, i) => { q.cu = { t: 'guer', n: 'Popolo ' + i }; }); DM.foodInit(G); DM.ctTurn(G, 0); DM.dyScan(G); G.players.forEach(q => { q.dy.K.r0 = 5; q.dy.K.end = 999; q.dy.kids = [{ n: 'Aimone', f: 0, t: 'sag', b: 1 }]; }); G.players.forEach(q => { q.dy.K.end = 30; }); const b = DM.capitalOf(G, 1); b.cu = { 1: 70, 0: 30 }; b.colG = { 0: { n: 4, i: 0, u: 0 } }; DM.redraw(); });
  // una legge la legge solo chi la fa
  await A.click('[data-side=ecoP]'); await A.waitForSelector('[data-act=laws]'); await A.click('[data-act=laws]'); await A.click('[data-act=lawt][data-arg=tasse]'); await A.waitForTimeout(400);
  assert.match(await A.locator('body').innerText(), /Tasse alte: approvata/); assert.ok(await B.evaluate(() => DM.lawsOf(DM.game, 0).on.tasse) > 0); assert.doesNotMatch(await B.locator('body').innerText(), /approvata/);
  await A.keyboard.press('Escape'); await A.waitForSelector('#side', { state: 'hidden' });
  await A.click('#end'); await B.waitForFunction(() => DM.game.p === 1 && DM.game.regni); await B.waitForTimeout(600);
  assert.match(await B.locator('#info').textContent(), /È mort/); assert.doesNotMatch(await A.locator('body').innerText(), /È mort/);
  await B.click('#end'); await A.waitForFunction(() => DM.game.p === 0 && DM.game.round === 31); await A.waitForTimeout(700); await B.waitForTimeout(400);
  const ta = await A.locator('#info').textContent();
  assert.match(ta, /I tuoi coloni a .+ \(la Capitale di .+\) raccontano:.*È mort/); assert.match(ta, /in vigore: .*Tasse/);
  assert.doesNotMatch(await B.locator('body').innerText(), /in vigore|raccontano/);
  // la Storia: A sa di tutti e due i re, B solo del suo
  const n = q => q.evaluate(() => { DM.openStory(); const t = document.getElementById('storyBody').textContent; return (t.match(/[Mm]orì/g) || []).length; });
  assert.deepEqual([await n(A), await n(B)], [2, 1]);
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('🧪 👑 Regni: nello zoom «🌾 Costruisci» mette un Campo (bordo verde, soldi pagati), toccandolo si toglie', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  // un posto buono per un campo vicino alla Capitale
  const at = await p.evaluate(() => {
    for (let z = 0; z < 12; z++) {   // (il posto della Capitale cambia: se lì non c'è spazio si riprova)
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 3);
    DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.p = 0; G.regni = 1; G.players[0].cu = { t: 'guer', n: 'Velari' }; DM.playGame(G, null);
    const c = DM.capitalOf(G, 0);
    for (let r = .6; r < 1.5; r += .05) for (let a = 0; a < 6.28; a += .2) { const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (!DM.fieldCheck(G, 'campo', x, y, DM.fieldAngle(G, x, y)).err) return [x, y, c.inv.mon]; }
    }
    return null;
  });
  assert.ok(at, 'c’è un posto per il campo');
  await p.evaluate(([x, y]) => DM.zoomOpen(x, y), at);
  await p.waitForFunction(() => DM.zoomState().on && !document.getElementById('zv').hidden);
  await p.click('#zvb [data-z=build]');
  assert.ok(await p.locator("#zvb [data-z=k][data-arg=granaio]").isVisible(), "c’è anche la Dispensa");
  await p.click('#zvb [data-z=k][data-arg=campo]');
  await p.waitForFunction(() => DM.zoomState().mode === 'place');
  assert.match(await p.locator('#zvm').innerText(), /Campo di/);
  await p.click('#zvb [data-z=put]');
  await p.waitForFunction(() => (DM.game.fields || []).length === 1);
  assert.match(await p.locator('#zvm').innerText(), /costruito \(2\.000 soldi\)/);
  assert.equal(await p.evaluate(() => DM.capitalOf(DM.game, 0).inv.mon), at[2] - 2000);
  await p.click('#zvb [data-z=put]');
  assert.match(await p.locator('#zvm').innerText(), /C’è già un Campo/, 'due nello stesso posto no');
  await p.click('#zvb [data-z=off]');
  // si tocca il campo (al centro dello schermo) e si toglie
  const box = await p.locator('#zc').boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await p.click('#zvb [data-z=del]');
  await p.waitForFunction(() => DM.game.fields.length === 0);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🧪 👑 Regni: 🏆 le classifiche nella finestra della Storia: schede, voci, filtri, i numeri degli altri col lucchetto', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { if (!localStorage.getItem('damamondo-impostazioni')) localStorage.setItem('damamondo-impostazioni', '{"anim":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1 }, 3); DM.setPlayers(G, 2); DM.setBot(G, 0, 'normale'); DM.setBot(G, 1, 'normale');
    let g = 0; while (G.phase !== 'play' && g++ < 20) DM.botSetup(G);
    G.bots[0] = null; G.p = 0; G.regni = 1; G.round = 12; G.players.forEach((q, i) => { q.cu = { t: 'guer', n: ['Velari', 'Orbani'][i] }; });
    DM.dipSetup(G); DM.storySetup(G); DM.foodInit(G); DM.ctTurn(G, 0); DM.dyScan(G);
    G.sites.forEach(s => { if (s.inv) s.inv.mon = 0; }); DM.capitalOf(G, 0).inv.mon = 1000; DM.capitalOf(G, 1).inv.mon = 5000;
    G.clas = { a: { 'stati.soldi': { 0: 1, 1: 2 } }, b: {} }; DM.playGame(G, null);
  });
  await p.evaluate(() => { const x = document.getElementById('cardPop'); if (x) x.hidden = true; });
  await p.click('.storybtn');
  assert.ok(await p.locator('#story [data-book=storia][aria-selected=true]').isVisible(), 'si apre la Storia');
  await p.click('#story [data-book=clas]');
  const rows = p.locator('#story .clas li');
  assert.equal(await rows.count(), 2);
  assert.match(await rows.nth(0).innerText(), /🥇[\s\S]*▲1[\s\S]*🔒/); assert.doesNotMatch(await rows.nth(0).innerText(), /5\.000/);
  assert.match(await rows.nth(1).innerText(), /🥈[\s\S]*▼1[\s\S]*1\.000 soldi/); assert.ok(await rows.nth(1).evaluate(e => e.classList.contains('me')));
  await p.click('#story [data-ctab=citta]'); await p.click('#story [data-cvoce=cont]');
  assert.match(await p.locator('#story .clas ol').innerText(), /su 100/);
  await p.click('#story [data-cmie="1"]'); assert.equal(await rows.count(), await p.evaluate(() => DM.game.sites.filter(s => s.o === 0 && (s.k === 'cap' || s.k === 'citta')).length));
  await p.click('#story [data-cmie="0"]'); await p.click('#story [data-ctab=rel]'); assert.match(await p.locator('#story .cno').first().innerText(), /Non è ancora nata nessuna religione/);
  await p.click('#story [data-ctab=re]'); assert.match(await p.locator('#story .clas ol').innerText(), /regna adesso/); assert.match(await p.locator('#story .clas ol').innerText(), /Un sovrano di /);
  assert.ok(await p.evaluate(() => { const s = document.querySelector('#story .sheet'); return s.scrollWidth <= s.clientWidth; }), 'niente scorrimento di lato');
  // gli avvisi normali aspettano che si chiuda la finestra (coprivano le schede); una richiesta coi pulsanti passa lo stesso
  await p.evaluate(() => { DM.announce.clear(); DM.announce({ icon: '⚔️', text: 'Prima notizia' }); DM.announce({ icon: '🤝', text: 'Una richiesta', btns: [['Accetta', () => {}]] }); });
  assert.match(await p.locator('#annbox').innerText(), /Una richiesta/); await p.click('#annbox button'); assert.ok(await p.locator('#annbox').isHidden());
  await p.evaluate(() => DM.announce({ icon: '🔔', now: true, ms: 200, text: 'Tocca a te' })); assert.match(await p.locator('#annbox').innerText(), /Tocca a te/); await p.waitForFunction(() => document.getElementById('annbox').hidden);
  await p.click('#story [data-storyx]'); await p.waitForSelector('#annbox:not([hidden])'); assert.match(await p.locator('#annbox').innerText(), /Prima notizia/);
  await p.click('.storybtn'); assert.ok(await p.locator('#annbox').isHidden(), 'aprendo la finestra si fa da parte'); await p.evaluate(() => DM.announce.clear());
  // chiusa e riaperta: si ricorda che si guardavano le classifiche; poi si torna alla Storia
  await p.click('#story [data-storyx]'); await p.click('.storybtn'); assert.ok(await p.locator('#story .clas').isVisible());
  await p.click('#story [data-book=storia]'); assert.equal(await p.locator('#story .clas').count(), 0); await p.click('#story [data-storyx]');
  // fuori da Regni le classifiche non ci sono
  await p.evaluate(() => { DM.game.regni = 0; DM.redraw(); }); await p.click('.storybtn'); assert.equal(await p.locator('#story [data-book]').count(), 0); assert.equal(await p.locator('#storyTitle').innerText(), '📜 La storia');
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🎬 fine partita: la festa, il film turno per turno, la classifica, la foto; «Mappa» chiude e si può riaprire', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], acceptDownloads: true });
  await ctx.addInitScript(ids => { try { localStorage.setItem('damamondo-impostazioni', '{"anim":true,"music":false,"tutAsk":"no"}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [], fin = p.locator('#finale');
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    let sd = 12; Math.random = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };   // i 5 giri dei bot sempre uguali (a volte eliminavano anche Bea)
    const G = DM.newGame({ isl: 1, hum: 2, temp: 2, comp: 2 }, 12); DM.setPlayers(G, 3); [0, 1, 2].forEach(o => DM.setBot(G, o, 'normale'));
    for (let i = 0; G.phase !== 'play' && i < 20; i++) DM.botSetup(G);
    const slot = DM.Slots.create(DM.serialize(G)); DM.Film.note(G, slot);
    while (G.round < 5) { DM.botPlayTurn(G); DM.endTurn(G); DM.Film.note(G, slot); }
    G.bots = [null, null, null]; G.names = ['Aldo', 'Bea', 'Ciro']; DM.playGame(G, slot);
  });
  // cade la Capitale di Ciro, poi quella di Bea: vince Aldo. La schermata arriva da sola
  await p.evaluate(() => { const G = DM.game; DM.destroySite(G, DM.capitalOf(G, 2)); G.players[2].out = true; DM.redraw(); DM.endGame(G, 0); DM.redraw(); });
  await p.waitForSelector('#finale:not([hidden])');
  assert.equal(await p.locator('#finTitle').innerText(), 'Aldo ha vinto!');
  assert.equal(await p.evaluate(() => document.getElementById('game').inert), true, 'sotto non si tocca niente');
  const rows = fin.locator('.fin-list li');
  assert.equal(await rows.count(), 3); assert.match(await rows.nth(0).innerText(), /Aldo[\s\S]*cm² · \d+ edifici · [\d.]+ soldi/); assert.match(await rows.nth(2).innerText(), /Ciro/);
  // il film parte da solo, conta i giri, mostra la Capitale che cade e alla fine lascia il pulsante per rivederlo
  await p.waitForSelector('.fin-map.on'); await p.waitForFunction(() => /Giro [234]/.test(document.querySelector('.fin-bar b').textContent));
  await p.waitForSelector('.fin-note:not([hidden])'); assert.match(await p.locator('.fin-note').innerText(), /Cade la Capitale di Ciro/);
  await shot('finale-film', p);
  await p.waitForSelector('.fin-map:not(.on) [data-fin=film]', { timeout: 20000 }); await p.click('[data-fin=film]'); await p.waitForSelector('.fin-map.on');
  assert.ok(await p.evaluate(() => { const f = document.querySelector('#finale'); return [...f.querySelectorAll('.fin-in, .fin-foot')].every(e => e.scrollWidth <= e.clientWidth); }), 'niente scorrimento di lato');
  // la foto (qui il telefono non ha il menu di condivisione: si scarica)
  await p.evaluate(() => { navigator.canShare = () => false; });
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-fin=foto]')]);
  assert.equal(d.suggestedFilename(), 'damamondo-finale.jpg'); assert.match(await p.locator('.fin-foot p').innerText(), /Foto scaricata/);
  // «Mappa»: si torna alla partita com'era; «Schermata finale» la riapre; Esc la chiude; il menu funziona
  await p.click('[data-fin=mappa]'); assert.ok(await fin.isHidden()); assert.equal(await p.evaluate(() => document.getElementById('game').inert), false);
  assert.match(await p.locator('#info').innerText(), /Aldo ha vinto!/);
  await p.click('#info [data-act=finale]'); assert.ok(await fin.isVisible()); await p.keyboard.press('Escape'); assert.ok(await fin.isHidden());
  await p.click('#info [data-act=finale]'); await p.click('[data-fin=menu]'); await p.waitForSelector('#menu:not([hidden])'); assert.ok(await fin.isHidden());
  // ripresa dal menu: la festa non riparte da sola, ma il film c'è ancora; eliminata la partita, sparisce anche il film
  const id = await p.evaluate(() => { const s = DM.Slots.list()[0]; DM.playGame(DM.deserialize(s.text), s.id); return s.id; });
  await p.waitForTimeout(1600); assert.ok(await fin.isHidden());
  assert.ok(await p.evaluate(id => DM.Film.frames(DM.game, id).length > 8, id));
  await p.evaluate(id => { DM.leaveGame(); DM.showMenu('home'); DM.Slots.remove(id); }, id);
  assert.equal(await p.evaluate(() => localStorage.getItem('damamondo-film')), '{}');
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🎬 fine partita con le animazioni spente: tutto fermo; alleanza e pareggio', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.addInitScript(ids => { try { localStorage.setItem('damamondo-impostazioni', '{"anim":false,"music":false,"tutAsk":"no"}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1 }, 3); DM.setPlayers(G, 3); [0, 1, 2].forEach(o => DM.setBot(G, o, 'normale'));
    for (let i = 0; G.phase !== 'play' && i < 20; i++) DM.botSetup(G);
    G.bots = [null, null, null]; G.names = ['Aldo', 'Bea', 'Ciro']; DM.playGame(G, null); G.winners = [0, 1]; DM.endGame(G, 0); DM.redraw();
  });
  await p.waitForSelector('#finale:not([hidden])');
  assert.match(await p.locator('.fin-top').innerText(), /Ha vinto l’alleanza!\s+Aldo, Bea/); assert.equal(await p.locator('.fin-list .first').count(), 2);
  assert.ok(await p.evaluate(() => document.getElementById('finale').classList.contains('still') && document.querySelector('.fin-map').classList.contains('none')), 'niente film: non si è registrato niente');
  const m = await p.locator('.fin-win').boundingBox(), t = await p.locator('.fin-top').boundingBox(); assert.ok(m.x + m.width <= t.x && m.width > 600, 'sul tablet la mappa è grande, di fianco');
  await p.click('[data-fin=mappa]');
  await p.evaluate(() => { const G = DM.newHist('termopili', [0, 1], 'normale', 5); DM.playGame(G, null); G.bat.draw = [0, 1]; DM.endGame(G, 0); DM.redraw(); });
  await p.waitForSelector('#finale:not([hidden])'); assert.match(await p.locator('#finale').innerText(), /Pareggio![\s\S]*Persiani[\s\S]*truppe in campo · \d+ punti[\s\S]*La storia vera/);
  await p.evaluate(() => { delete DM.game.bat.draw; DM.game.winner = 1; }); await p.click('[data-fin=mappa]'); await p.evaluate(() => DM.redraw()); await p.click('#info [data-act=finale]');
  assert.equal(await p.locator('#finTitle').innerText(), 'I Greci hanno vinto!');
  assert.deepEqual(errs, []);
  await ctx.close();
});

test('🎬 fine partita online: la schermata finale arriva su tutti e due i telefoni, ognuno col suo film (collegamento di prova)', async () => {
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.addInitScript(() => { try { localStorage.setItem('damamondo-net', 'bc'); localStorage.setItem('damamondo-impostazioni', '{"anim":false,"music":false,"tutAsk":"no"}'); } catch (e) {} });
  const A = await ctx2.newPage(), B = await ctx2.newPage(), errs = [], both = [A, B];
  both.forEach(p => p.on('pageerror', e => errs.push(e.message)));
  for (const p of both) { await p.goto(URL); await p.waitForSelector('[data-m=gioca]'); await p.click('[data-m=gioca]'); await p.click('[data-m=multi]'); }
  await A.click('[data-m=mcrea]'); await A.waitForSelector('.roomcode');
  await B.fill('#mcode', await A.locator('.roomcode').innerText()); await B.click('[data-m=mentra]'); await B.waitForSelector('.roomcode');
  await A.waitForFunction(() => !document.querySelector('[data-m=mvia]').disabled); await A.click('[data-m=mvia]');
  for (const p of both) await p.waitForFunction(() => DM.game && DM.game.phase === 'kit', null, { timeout: 20000 });
  // preparazione e due giri, ognuno dal suo telefono (le mosse le sceglie il gioco)
  for (let i = 0; i < 12; i++) {
    const k = await A.evaluate(() => [DM.game.phase, DM.game.p, DM.game.round]); if (k[0] === 'play' && k[2] === 3) break;
    await both[k[1]].evaluate(() => { const G = DM.game; if (G.phase === 'play') { DM.botPlayTurn(G); DM.endTurn(G); } else { const b = G.bots; G.bots = ['normale', 'normale']; DM.botSetup(G); G.bots = b; } DM.redraw(); });
    for (const p of both) await p.waitForFunction(k => [DM.game.phase, DM.game.p, DM.game.round].join() !== k, k.join());
  }
  assert.deepEqual(await A.evaluate(() => [DM.game.phase, DM.game.p, DM.game.round]), ['play', 0, 3]);
  await A.evaluate(() => { const G = DM.game; DM.destroySite(G, DM.capitalOf(G, 1)); if (G.phase !== 'over') DM.endGame(G, 0); DM.redraw(); });
  for (const p of both) {
    await p.waitForSelector('#finale:not([hidden])'); assert.match(await p.locator('#finTitle').innerText(), /Giocatore 1 ha vinto!/);
    assert.ok(await p.evaluate(() => DM.Film.frames(DM.game, 'online').length >= 4), 'il film della partita online');
  }
  await B.click('[data-fin=menu]'); await B.waitForSelector('#menu:not([hidden])'); assert.ok(await A.locator('#finale').isVisible(), 'chi resta continua a guardare');
  await A.click('[data-fin=menu]'); await A.waitForSelector('#menu:not([hidden])');
  assert.deepEqual(errs, []);
  await ctx2.close();
});

test('📜 la Storia in ordine: gli anni a tendina, i filtri (anche più di uno), uno stato solo, i nomi', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(ids => { try { localStorage.setItem('damamondo-impostazioni', '{"anim":false,"music":false,"tutAsk":"no","lab":true}'); localStorage.setItem('damamondo-posta', JSON.stringify({ read: ids, pop: ids })); } catch (e) {} }, MAIL_IDS);
  const p = await ctx.newPage(), errs = [], years = () => p.locator('#story .anno[data-y]').evaluateAll(D => D.map(d => d.dataset.y + (d.open ? '+' : '-')).join(' '));
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForSelector('[data-m=gioca]');
  await p.evaluate(() => {
    const G = DM.newGame({ isl: 1 }, 3); DM.setPlayers(G, 3); [0, 1, 2].forEach(o => DM.setBot(G, o, 'normale'));
    for (let i = 0; G.phase !== 'play' && i < 20; i++) DM.botSetup(G);
    G.bots = [null, null, null]; G.names = ['Aldo', 'Bea <3', 'Ciro']; G.p = 0; DM.storySetup(G); DM.storyCheck(G, -1); G.round = 50;
    G.story.ev = [{ k: 'start', r: 1, st: [[0, 'Altavalle'], [1, 'Roccasole'], [2, 'Milano']] }, { k: 'found', r: 2, a: 0, n: 'Porto Lungo' }, { k: 'war', r: 2, a: 0, b: 2 }, { k: 'loss', r: 3, a: 0, b: 2, n: 4, pl: 'del fiume' },
      { k: 'found', r: 25, a: 1, n: 'Fonteverde' }, { k: 'take', r: 50, a: 0, b: 2, n: 'Milano' }];
    DM.playGame(G, null); DM.redraw();
  });
  await p.evaluate(() => { const x = document.getElementById('cardPop'); if (x) x.hidden = true; });
  await p.click('.storybtn');
  assert.equal(await years(), '1- 2- 3+', 'aperto solo l’ultimo anno');
  assert.match(await p.locator('#story .anno').first().locator('summary').innerText(), /Anno 1\s+giri 1-20 · 4 fatti/);
  // una tendina si apre e si chiude; «Apri tutti» le apre tutte
  await p.click('#story .anno[data-y="1"] summary'); assert.equal(await years(), '1+ 2- 3+');
  assert.match(await p.locator('#story .anno[data-y="1"]').innerText(), /Prima metà di marzo\s+giro 1[\s\S]*Aldo, con capitale Altavalle[\s\S]*Seconda metà di marzo\s+giro 2[\s\S]*Porto Lungo/);
  assert.equal(await p.locator('#story .anno[data-y="1"] li b').filter({ hasText: 'Bea <3' }).count(), 1, 'il nome dello stato è scritto bene e col suo colore');
  await p.click('#story [data-ball]'); assert.equal(await years(), '1+ 2+ 3+'); assert.equal(await p.locator('#story [data-ball]').innerText(), 'Chiudi tutti');
  await p.click('#story [data-ball]'); assert.equal(await years(), '1- 2- 3-');
  await p.click('#story .anno[data-y="1"] summary'); await p.click('#story .anno[data-y="2"] summary'); await p.click('#story .anno[data-y="3"] summary'); await p.waitForFunction(() => document.querySelector('#story [data-ball]').textContent === 'Chiudi tutti');
  // i filtri: solo i tipi che ci sono; si aprono da soli gli anni con qualcosa; due insieme; «Tutto» li spegne
  assert.deepEqual(await p.locator('#story [data-bcat]').evaluateAll(b => b.map(x => x.dataset.bcat)), ['', 'guerre', 'batt', 'citta']);
  const lines = () => p.locator('#story .anno[data-y] li').count();
  await p.click('#story [data-bcat=batt]'); assert.equal(await years(), '1+'); assert.equal(await lines(), 1);
  await p.click('#story [data-bcat=guerre]'); assert.equal(await years(), '1+ 3+'); assert.equal(await lines(), 3);
  assert.equal(await p.locator('#story [data-bcat].on').count(), 2);
  await p.click('#story [data-bcat=""]'); assert.equal(await years(), '1- 2- 3+');
  await p.selectOption('#bookWho', { label: 'Solo Bea <3' }); assert.equal(await years(), '1+ 2+'); assert.equal(await lines(), 2);
  await p.click('#story [data-bcat=batt]'); assert.match(await p.locator('#storyBody').innerText(), /non c’è ancora niente da raccontare/);
  await p.click('#story [data-bcat=""]'); await p.selectOption('#bookWho', '-1');
  assert.ok(await p.evaluate(() => { const s = document.querySelector('#story .sheet'); return s.scrollWidth <= s.clientWidth; }), 'niente scorrimento di lato');
  // i nomi: in fondo, in una tendina; cambiato il nome, si legge subito nel racconto
  await p.click('#story .nomi summary'); await p.locator('#story .storyname').filter({ hasText: 'battaglia del fiume' }).locator('[data-storyname]').click();   // (chi l'ha vinta decide da solo: niente voto)
   await p.fill('#storyNameIn', 'La grande battaglia'); await p.locator('#story [data-storysend]').click();
  await p.click('#story [data-ball]'); assert.match(await p.locator('#storyBody').innerText(), /[Ll]a grande battaglia/);
  await shot('storia-ordinata', p);
  // chiusa e riaperta i filtri restano; un'altra partita ricomincia da capo
  await p.click('#story [data-bcat=citta]'); await p.click('#story [data-storyx]'); await p.click('.storybtn'); assert.equal(await p.locator('#story [data-bcat=citta].on').count(), 1);
  assert.deepEqual(errs, []);
  await ctx.close();
});
