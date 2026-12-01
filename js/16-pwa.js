'use strict';
/* PWA : le service worker met tout le jeu en cache (hors ligne après la première visite). Il ne fonctionne qu'en http(s), pas en file:// : le jeu marche quand même, sans cache. */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
