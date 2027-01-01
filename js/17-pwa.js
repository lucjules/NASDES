'use strict';
/* PWA : le service worker met tout le jeu en cache (hors ligne après la première visite). Il ne fonctionne qu'en http(s), pas en file:// : le jeu marche quand même, sans cache.
   Mise à jour : le jeu sert d'abord sa copie hors ligne ; le service worker sonde les fichiers en HEAD et ne retélécharge que les changés (sw.js).
   Quand une nouvelle version a été téléchargée et prend la main, un bandeau propose de recharger (et la page se recharge d'elle-même si l'on est sur l'écran titre).
   Si la vérification échoue (réseau coupé, fichier absent), on le dit une fois avec un bouton Réessayer : avant, l'échec était
   silencieux et le joueur pouvait rester sur une version incompatible sans le savoir.
   window.PWA_ETAT / PWA.verifier() / PWA.etat() : l'état hors ligne, affiché dans Réglages → Partie. */
const PWA = (() => {
  const etat = { dispo: false, installe: false, derniereVerif: 0, echec: false, copie: null };
  const verifier = () => {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return false;
    etat.derniereVerif = Date.now(); navigator.serviceWorker.controller.postMessage('verifier'); return true;
  };
  const demanderEtat = () => new Promise((ok) => {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return ok(null);
    const ch = new MessageChannel(); ch.port1.onmessage = (e) => { etat.copie = e.data; ok(e.data); };
    try { navigator.serviceWorker.controller.postMessage('etat', [ch.port2]); } catch (e) { ok(null); }
    setTimeout(() => ok(etat.copie), 3000);
  });
  /* purge des voix téléchargées (extras hors précache) sans toucher au jeu hors ligne */
  const purgerVoix = async () => { let n = 0; try { if (!window.caches) return 0;
    for (const k of await caches.keys()) { const c = await caches.open(k);
      for (const r of await c.keys()) if (/\/voix\//.test(r.url)) { await c.delete(r); n++; } } } catch (e) {} return n; };
  return { etat, verifier, demanderEtat, purgerVoix };
})();
window.PWA = PWA;
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  PWA.etat.dispo = true;
  const had = !!navigator.serviceWorker.controller;          // première visite : la prise de main initiale n'est pas une mise à jour
  PWA.etat.installe = had || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || !!navigator.standalone;
  let shown = false, echecDit = false;
  const racing = () => { try { const s = Game.race && Game.race.state; return !!s && s !== 'menu' && s !== 'finished'; } catch (e) { return false; } };
  const onTitle = () => { try { const G = Game; return !!G.titleOpen && !(G.quickOpen || G.settingsOpen || G.careersOpen || G.howOpen || G.panelOpen || G.newcOpen); } catch (e) { return false; } };
  const bandeau = (id, texte, action) => {
    let b = document.getElementById(id);
    if (!b) { b = document.createElement('div'); b.id = id; b.setAttribute('role', 'button'); b.tabIndex = 0; document.body.appendChild(b); }
    b.textContent = texte;
    b.onclick = action;
    b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') action(); };
    return b;
  };
  const offer = () => {
    if (shown || !had) return; shown = true; PWA.etat.echec = false;
    bandeau('updBar', T('Nouvelle version disponible · toucher pour recharger'), () => location.reload());
    const tick = () => { if (!racing() && onTitle() && document.visibilityState === 'visible' && !document.querySelector('input:focus,textarea:focus')) location.reload(); else setTimeout(tick, 3000); };
    setTimeout(tick, 1500);
  };
  const echec = () => {
    PWA.etat.echec = true;
    if (echecDit || shown) return; echecDit = true;
    const b = bandeau('updBar', T('Mise à jour impossible pour l\'instant (réseau ?) · toucher pour réessayer'), () => { echecDit = false; b.remove(); PWA.verifier(); });
    if (!echec._retry) { echec._retry = true; setTimeout(() => { echec._retry = false; PWA.verifier(); }, 60000); }   // un réessai automatique, pas de boucle
    setTimeout(() => { if (b.isConnected && !shown) b.remove(); }, 20000);
  };
  navigator.serviceWorker.addEventListener('controllerchange', offer);
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data === 'nouvelle-version') offer(); else if (e.data === 'maj-echec') echec(); });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { try { r.update(); } catch (e) {} if (had) PWA.verifier(); }).catch(() => { PWA.etat.echec = true; });
  });
}
