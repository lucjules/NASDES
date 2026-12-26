'use strict';
/* ===================== le doigt : appuyer n'est pas glisser =====================
   Tous les menus réagissent à « pointerdown ». Au doigt, faire défiler une liste commence aussi par un « pointerdown » : le bouton
   sous le doigt partait donc avant même que la liste bouge. Ici, un doigt posé sur un menu attend d'être relevé :
   - relevé presque au même endroit : le bouton reçoit son « pointerdown » à ce moment-là ;
   - il a glissé de plus de SLIP pixels, ou le navigateur a pris le geste pour faire défiler : rien ne part.
   La souris, le clavier et la manette ne passent pas par ici. Un menu n'a rien à prévoir : il écoute « pointerdown » comme les autres.
   Ce qui se tient ou se tire (pédales, volant, curseurs, dessin…) répond tout de suite : le déclarer dans TOUT_DE_SUITE.
   Détail : docs/COMMANDES-TACTILES.md, banc tools/harness/doigt.js. */
const Doigt = (() => {
  const SLIP = 12, STOP = 90;          // px de tolérance ; ms : un doigt qui arrête une liste lancée ne choisit rien
  const TOUT_DE_SUITE = '#touch,#hud,.layw,#fbBack,#fbFwd,#tzEd [data-zi],#tzEd [data-zh],input,select,textarea,canvas';
  const tenus = new Map(); let defile = null, quand = 0;
  /* fonds que l'on tire pour tourner autour de la voiture ou longer les murs : seuls leurs boutons attendent */
  const fond = (t) => (t.closest('#troom') && !t.closest('[data-tr],#trBack')) || (document.body.classList.contains('garage3d') && t.closest('#panel') && !t.closest('.box,#mbar'));
  const jeter = (e) => { tenus.delete(e.pointerId); };
  document.addEventListener('pointerdown', (e) => {
    const t = e.target; if (!e.isTrusted || e.pointerType === 'mouse' || !t || !t.closest || t.closest(TOUT_DE_SUITE) || fond(t)) return;
    e.stopImmediatePropagation();
    if (defile && performance.now() - quand < STOP && defile.contains(t)) return;
    tenus.set(e.pointerId, { t, x: e.clientX, y: e.clientY, texte: t.textContent });
  }, true);
  document.addEventListener('pointermove', (e) => { const d = tenus.get(e.pointerId); if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > SLIP) jeter(e); }, true);
  document.addEventListener('pointercancel', jeter, true);
  document.addEventListener('scroll', (e) => { defile = e.target; quand = performance.now(); }, { capture: true, passive: true });
  document.addEventListener('pointerup', (e) => {
    const d = tenus.get(e.pointerId); if (!d) return; jeter(e);
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > SLIP) return;
    let t = d.t;
    if (!t.isConnected) {          // écran redessiné sous le doigt : le même bouton, s'il est toujours là
      const n = document.elementFromPoint(d.x, d.y); if (!n || n.tagName !== t.tagName || n.textContent !== d.texte) return; t = n;
    }
    t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, button: 0, buttons: 1, clientX: d.x, clientY: d.y }));
  }, true);
  return { SLIP };
})();
