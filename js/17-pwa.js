'use strict';
/* PWA : le service worker met tout le jeu en cache (hors ligne après la première visite). Il ne fonctionne qu'en http(s), pas en file:// : le jeu marche quand même, sans cache.
   Mise à jour : le jeu sert d'abord sa copie hors ligne ; le service worker sonde les fichiers en HEAD et ne retélécharge que les changés (sw.js).
   Quand une nouvelle version est téléchargée et prête, un bandeau bien visible reste affiché (menu compris) avec
   l'explication et deux boutons, Recharger / Plus tard : aucun rechargement automatique (avant, sur l'écran titre,
   la page rechargeait toute seule en ~1,5 s : le bouton semblait avoir disparu, et en course un toucher rechargeait
   en pleine partie). En course, le bandeau attend la fin. Déjà à jour : rien à l'ouverture, mais la vérification
   manuelle (Réglages → Partie) le dit explicitement au lieu de ne rien montrer.
   Si la vérification échoue (réseau coupé, fichier absent), on le dit une fois avec un bouton Réessayer : avant, l'échec était
   silencieux et le joueur pouvait rester sur une version incompatible sans le savoir.
   window.PWA_ETAT / PWA.verifier() / PWA.etat() : l'état hors ligne, affiché dans Réglages → Partie. */
const PWA = (() => {
  const etat = { dispo: false, installe: false, derniereVerif: 0, echec: false, copie: null, majPrete: false, manuel: 0 };
  const verifier = (manuel) => {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return false;
    if (etat.majPrete && manuel && PWA._offer) { PWA._offer(true); return true; }          // déjà prête : remontrer le bandeau, pas revérifier
    etat.derniereVerif = Date.now(); if (manuel) etat.manuel = Date.now();
    navigator.serviceWorker.controller.postMessage('verifier'); return true;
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
  let shown = false, echecDit = false, differe = false;
  const racing = () => { try { const s = Game.race && Game.race.state; return !!s && s !== 'menu' && s !== 'finished'; } catch (e) { return false; } };
  const bandeau = (id, texte, action) => {
    let b = document.getElementById(id);
    if (!b) { b = document.createElement('div'); b.id = id; b.setAttribute('role', 'button'); b.tabIndex = 0; document.body.appendChild(b); }
    b.textContent = texte;
    b.onclick = action;
    b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') action(); };
    return b;
  };
  /* nouvelle version prête : bandeau persistant et explicite, jamais de rechargement surprise.
     En course il est différé jusqu'au retour au menu / à la fin ; « Plus tard » le range, Réglages → Partie le remontre. */
  const offer = (force) => {
    if (!had && !force) return;
    PWA.etat.majPrete = true; PWA.etat.echec = false;
    if (racing() && !force) { if (!differe) { differe = true; const tick = () => { if (racing()) setTimeout(tick, 3000); else { differe = false; offer(); } }; setTimeout(tick, 3000); } return; }
    if (shown && !force) return; shown = true;
    let b = document.getElementById('updBar');
    if (!b) { b = document.createElement('div'); b.id = 'updBar'; b.setAttribute('role', 'alert'); document.body.appendChild(b); }
    b.onclick = null; b.onkeydown = null; b.removeAttribute('tabindex');
    const txt = document.createElement('span');
    txt.textContent = T('Nouvelle version prête : elle est déjà téléchargée. Recharge quand tu veux pour l\'utiliser ; ta partie et ta sauvegarde ne sont pas touchées.');
    const go = document.createElement('button'); go.id = 'updGo'; go.type = 'button'; go.textContent = T('Recharger');
    go.onclick = () => location.reload();
    const later = document.createElement('button'); later.id = 'updLater'; later.type = 'button'; later.textContent = T('Plus tard');
    later.onclick = () => { b.remove(); shown = false; try { Game.toast(T('Mise à jour gardée pour plus tard : Réglages → Partie → Vérifier les mises à jour la remontre.'), 3600); } catch (e) {} };
    b.replaceChildren(txt, go, later);
  };
  PWA._offer = offer;
  const aJour = () => {          // vérification manuelle seulement : dire « déjà à jour » au lieu de ne rien montrer
    if (!PWA.etat.manuel || Date.now() - PWA.etat.manuel > 300000) return; PWA.etat.manuel = 0;
    try { Game.toast(T('Tu as déjà la dernière version du jeu.'), 3200); } catch (e) {}
  };
  const echec = () => {
    PWA.etat.echec = true;
    if (echecDit || shown || PWA.etat.majPrete) return; echecDit = true;
    const b = bandeau('updBar', T('Mise à jour impossible pour l\'instant (réseau ?) · toucher pour réessayer'), () => { echecDit = false; b.remove(); PWA.verifier(); });
    if (!echec._retry) { echec._retry = true; setTimeout(() => { echec._retry = false; PWA.verifier(); }, 60000); }          // un réessai automatique, pas de boucle
    setTimeout(() => { if (b.isConnected && !shown && !PWA.etat.majPrete) b.remove(); }, 20000);
  };
  navigator.serviceWorker.addEventListener('controllerchange', offer);
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data === 'nouvelle-version') offer(); else if (e.data === 'maj-echec') echec(); else if (e.data === 'a-jour') aJour(); });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { try { r.update(); } catch (e) {} if (had) PWA.verifier(); }).catch(() => { PWA.etat.echec = true; });
  });
}
