// Damamondo – funzionamento senza internet. File creato da tools/build-pages.js: non modificarlo a mano.
const CACHE = 'damamondo-ecdf972c1002';
const FILES = ["./","index.html","regole.html","manifest.webmanifest","css/style.css","fonts/changa-one.woff2","img/menu-alto.webp","img/menu-largo.webp","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png","icons/favicon-32.png","js/aiuto.js","js/alliance.js","js/announce.js","js/antica.js","js/assedio.js","js/battle.js","js/bot.js","js/botallea.js","js/botassedio.js","js/botnavi.js","js/botpopolo.js","js/botregni.js","js/buildings.js","js/cardfx.js","js/chat.js","js/citta.js","js/classic.js","js/classifiche.js","js/coloni.js","js/combat.js","js/contenti.js","js/cultura.js","js/data.js","js/decor.js","js/dinastie.js","js/economy.js","js/eventi.js","js/film.js","js/finale.js","js/forma.js","js/fx.js","js/game.js","js/governo.js","js/historic.js","js/kitcards.js","js/lingue.js","js/mail.js","js/main.js","js/map.js","js/mappa7.js","js/mare.js","js/medioevo.js","js/menu.js","js/minimap.js","js/music.js","js/notizie.js","js/online.js","js/pace.js","js/personaggi.js","js/polvere.js","js/prefs.js","js/profile.js","js/regni.js","js/religioni.js","js/render.js","js/rivolta.js","js/rules.js","js/save.js","js/scenario-data.js","js/scenario.js","js/secret-data.js","js/secret.js","js/settings.js","js/sfx.js","js/siege.js","js/siegeart.js","js/story.js","js/territory.js","js/transport.js","js/troops.js","js/trophies.js","js/truppe.js","js/turn.js","js/tutorial.js","js/ui.js","js/version.js","js/zombie.js","js/zoom.js","img/posta/comandi.jpg","img/posta/epoche.jpg","img/posta/online.jpg","img/posta/tempo.jpg","img/posta/zombie.jpg"];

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
