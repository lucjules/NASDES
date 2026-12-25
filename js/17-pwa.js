'use strict';
/* PWA : le service worker met tout le jeu en cache (hors ligne après la première visite). Il ne fonctionne qu'en http(s), pas en file:// : le jeu marche quand même, sans cache.
   Mise à jour : le jeu sert d'abord sa copie hors ligne. Quand une nouvelle version a été téléchargée et prend la main, un bandeau
   propose de recharger (et la page se recharge d'elle-même si l'on est sur l'écran titre) : sans cela, le joueur gardait l'ancienne
   version, corrections comprises, jusqu'à ce qu'il pense à recharger deux fois. */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  const had = !!navigator.serviceWorker.controller;          // première visite : la prise de main initiale n'est pas une mise à jour
  let shown = false;
  const racing = () => { try { const s = Game.race && Game.race.state; return !!s && s !== 'menu' && s !== 'finished'; } catch (e) { return false; } };
  const onTitle = () => { try { const G = Game; return !!G.titleOpen && !(G.quickOpen || G.settingsOpen || G.careersOpen || G.howOpen || G.panelOpen || G.newcOpen); } catch (e) { return false; } };
  const offer = () => {
    if (shown || !had) return; shown = true;
    const b = document.createElement('div'); b.id = 'updBar'; b.setAttribute('role', 'button'); b.tabIndex = 0;
    b.textContent = T('Nouvelle version disponible · toucher pour recharger');
    b.addEventListener('pointerdown', () => location.reload());
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') location.reload(); });
    document.body.appendChild(b);
    const tick = () => { if (!racing() && onTitle() && document.visibilityState === 'visible' && !document.querySelector('input:focus,textarea:focus')) location.reload(); else setTimeout(tick, 3000); };
    setTimeout(tick, 1500);
  };
  navigator.serviceWorker.addEventListener('controllerchange', offer);
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data === 'nouvelle-version') offer(); });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { try { r.update(); } catch (e) {} if (had) navigator.serviceWorker.controller.postMessage('verifier'); }).catch(() => {});
  });
}
