'use strict';
/* Service worker : cache d'abord, mise à jour en arrière-plan. VERSION change à chaque publication pour forcer le rafraîchissement : `node tools/sw-version.js` la calcule à partir du contenu des fichiers.
   Les fichiers sont toujours redemandés au serveur (cache: 'reload' / 'no-cache') : sinon la nouvelle version pouvait recopier
   d'anciens fichiers gardés par le cache du navigateur (GitHub Pages : 10 min) et le joueur restait sur l'ancienne version. */
const VERSION = 'ovalia-b6286904dc';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'manifest.en.webmanifest', 'css/style.css', 'vendor/three.min.js', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'js/00-i18n.js', 'js/00b-lang-en.js', 'js/00c-lang-en-2027.js', 'js/01-config.js', 'js/02-utils.js', 'js/03-track.js', 'js/03b-pits.js', 'js/04-world.js', 'js/04f-pits.js', 'js/04g-barriers.js', 'js/04c-scenery.js', 'js/04d-look.js', 'js/04e-gfx.js', 'js/04b-phys.js', 'js/05-car.js', 'js/05b-mech.js', 'js/05c-bodies.js', 'js/05d-livery.js', 'js/05e-content.js', 'js/05f-gp.js', 'js/05g-cats2.js', 'js/05h-tracks3.js', 'js/05i-tracks4.js', 'js/05j-karts.js', 'js/05k-circuits5.js', 'js/05l-ponts.js', 'js/05m-reel.js', 'js/06-fx.js', 'js/06b-night.js', 'js/07-pit.js', 'js/08-input.js', 'js/09-camera.js', 'js/09b-replay.js',
  'js/10-ai.js', 'js/11-assist.js', 'js/12-save.js', 'js/13-career.js', 'js/13b-meta.js', 'js/13c-career2.js', 'js/13d-cats.js', 'js/13e-catcareer.js', 'js/13f-career4.js', 'js/14-sound.js', 'js/14b-audio2.js', 'js/15-game.js', 'js/15b-meta-ui.js', 'js/15c-rules.js', 'js/15d-career-ui.js', 'js/15e-modes.js', 'js/15f-duo.js', 'js/15g-ui.js', 'js/15h-menus.js', 'js/15i-quick.js', 'js/15j-career3.js', 'js/15k-careerlife.js', 'js/15l-ambiance.js', 'js/15m-perf.js', 'js/15n-race.js', 'js/15o-rules2.js', 'js/15p-cats2.js', 'js/15q-custom.js', 'js/15r-tracks3.js', 'js/15s-pitlife.js', 'js/15t-tracks4.js', 'js/15u-ui3.js', 'js/15v-career4.js', 'js/15w-modes3.js', 'js/15x-editor.js', 'js/15y-a11y.js', 'js/15z-incidents.js', 'js/15za-joueur.js', 'js/15zb-vehicules.js', 'js/15zc-decor.js', 'js/15zd-modes.js', 'js/15ze-editor2.js', 'js/15zf-extras.js', 'js/15zg-phone.js', 'js/15zh-details.js', 'js/15zj-strategie.js', 'js/15zk-finitions.js', 'js/15zl-accueil.js', 'js/15zm-rendu2.js', 'js/15zn-matieres.js', 'js/15zo-karting.js', 'js/16-main.js', 'js/17-pwa.js',
  'fonts/barlow-condensed-latin-700-normal.woff2', 'fonts/barlow-condensed-latin-800-normal.woff2', 'fonts/barlow-condensed-latin-800-italic.woff2', 'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2', 'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-latin-700-normal.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  /* une page ouverte avec des paramètres (?utm_source=…, ?fixedres=1, lien partagé) doit aussi marcher hors ligne : pour les pages seulement, on ignore la partie « ? » */
  const nav = e.request.mode === 'navigate', withQuery = nav && new URL(e.request.url).search !== '';
  e.respondWith(caches.match(e.request, nav ? { ignoreSearch: true } : undefined).then((hit) => {
    const net = (nav ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request, { cache: 'no-cache' })).then((r) => { if (r && r.ok && !withQuery) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
