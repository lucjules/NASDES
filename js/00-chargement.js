'use strict';
/* Chargement + journal d'erreurs local (volet D, D14/D20).
   Ce petit script est le seul synchrone : tous les autres sont en `defer`
   (téléchargés en parallèle, exécutés dans l'ordre du document, comme avant),
   donc l'écran de chargement peut s'afficher et avancer pendant le téléchargement.
   Le journal garde au plus 20 erreurs sur l'appareil (jamais envoyées) : message,
   fichier et ligne, sans l'adresse complète (un lien de salon/défi n'y entre pas).
   « Tout effacer » le supprime comme les autres clés ovalia.*. */
const OVALIA_JOURNAL = (() => {
  const KEY = 'ovalia.erreurs.v1';
  const list = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const add = (msg, src) => {
    try {
      const l = list();
      l.push({ at: new Date().toISOString(), msg: String(msg || 'erreur').slice(0, 300), src: String(src || '').split('/').pop().slice(0, 80) });
      localStorage.setItem(KEY, JSON.stringify(l.slice(-20)));
    } catch (e) { /* stockage bloqué : le journal vaut pour cette visite */ }
  };
  window.addEventListener('error', (e) => add(e.message, (e.filename || '') + (e.lineno ? ':' + e.lineno : '')));
  window.addEventListener('unhandledrejection', (e) => add(e.reason && e.reason.message || e.reason, 'promesse'));
  const text = () => list().map((x) => x.at + ' · ' + x.msg + (x.src ? ' (' + x.src + ')' : '')).join('\n');
  return { list, add, text, clear: () => { try { localStorage.removeItem(KEY); } catch (e) {} } };
})();
window.OVALIA_JOURNAL = OVALIA_JOURNAL;
(() => {
  const bar = document.getElementById('loadBar'), txt = document.getElementById('loadTxt');
  if (!bar || !txt) return;
  const t0 = Date.now();
  const tick = () => {
    const box = document.getElementById('loading');
    if (!box || box.classList.contains('off')) return;
    const total = Math.max(1, document.scripts.length);
    let done = 0;
    try { done = performance.getEntriesByType('resource').filter((r) => r.initiatorType === 'script' && r.responseEnd > 0).length; } catch (e) { done = 0; }
    const pct = Math.min(99, Math.round(done / total * 100));
    bar.style.width = pct + '%';
    txt.textContent = pct + ' %' + (Date.now() - t0 > 15000 ? ' · connexion lente, ça continue…' : '');
    setTimeout(tick, 250);
  };
  tick();
})();
