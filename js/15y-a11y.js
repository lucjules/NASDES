'use strict';
/* Accès au clavier et aux lecteurs d'écran.
   Tous les menus sont des <div role="button|tab"> qui réagissent au pointeur : sans ce module, Tab n'atteignait
   aucun bouton (audit : le focus tombait sur un champ caché) et Entrée / Espace ne faisaient rien.
   - Tab : au moment où l'on appuie, les boutons ARIA visibles reçoivent tabindex="0" (rien n'est ajouté pendant la course
     et rien ne tourne en continu : pas d'observateur du DOM, donc aucun coût en jeu).
   - Entrée / Espace sur un bouton ayant le focus : même effet qu'un appui (les écrans écoutent « pointerdown »).
   - Clic « sans souris » (lecteur d'écran, element.click()) : même chemin.
   - Après un clic clavier, l'écran est redessiné : le focus est remis sur le même bouton, sinon Tab repartirait du haut. */
{
  const BTN = '[role="button"],[role="tab"]', SKIP = '#touch,#duoTouch,#hud,#mirror,#nowPlay,#flagFrame,#banner';
  const shown = (e) => e.getClientRects().length > 0;
  const live = (e) => e && e.matches && e.matches(BTN) && !e.closest(SKIP) && shown(e) && e.getAttribute('aria-disabled') !== 'true';
  const kbd = (el) => { try { return el.matches(':focus-visible'); } catch (e) { return true; } };        // focus venu du clavier : un bouton cliqué à la souris ne doit pas avaler la touche Entrée (raccourci « DÉPART »)
  const press = (el) => el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse', button: 0, isPrimary: true }));
  const sigOf = (el) => { if (el.id) return '#' + el.id; const a = [...el.attributes].find((x) => x.name.indexOf('data-') === 0); return a ? '[' + a.name + '="' + a.value.replace(/["\\]/g, '\\$&') + '"]' : ''; };
  const refocus = (el) => {
    const sig = sigOf(el); if (!sig) return;
    const go = () => {
      const cur = document.activeElement; if (el.isConnected || (cur && cur !== document.body)) return;
      let n = null; try { n = [...document.querySelectorAll(sig)].find(live); } catch (e) {}
      if (n) { if (!n.hasAttribute('tabindex')) n.setAttribute('tabindex', '0'); n.focus({ preventScroll: true }); }
    };
    go(); setTimeout(go, 60);
  };
  const activate = (el) => { if (typeof Nav !== 'undefined') Nav.suit(el); press(el); refocus(el); };
  const scan = (root) => { if (!root || root.nodeType !== 1 || (root.closest && root.closest(SKIP))) return; const all = root.matches && root.matches(BTN) ? [root] : []; if (root.querySelectorAll) all.push(...root.querySelectorAll(BTN)); for (const el of all) if (!el.hasAttribute('tabindex') && !el.closest(SKIP)) el.setAttribute('tabindex', '0'); };
  scan(document.body);
  if (window.MutationObserver) new MutationObserver((ms) => { for (const mu of ms) for (const n of mu.addedNodes) scan(n); }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { scan(document.body); return; }
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || (e.code !== 'Enter' && e.code !== 'NumpadEnter' && e.code !== 'Space')) return;
    const el = e.target;
    if (!live(el) || el.tagName === 'BUTTON' || el.tagName === 'A' || !kbd(el)) return;
    e.preventDefault(); e.stopImmediatePropagation();           // sinon Entrée lancerait aussi la course (raccourci global)
    activate(el);
  }, true);
  window.addEventListener('click', (e) => {
    if (e.detail !== 0 || (typeof Nav !== 'undefined' && Nav.firing)) return;                                 // un vrai clic souris / doigt a déjà été traité par « pointerdown »
    const el = e.target && e.target.closest ? e.target.closest(BTN) : null;
    if (live(el) && el.tagName !== 'BUTTON') { e.preventDefault(); activate(el); }
  }, true);
  const css = document.createElement('style');
  css.textContent = '[role="button"]:focus-visible,[role="tab"]:focus-visible{outline:3px solid var(--y,#ffd23f);outline-offset:2px;border-radius:10px}';
  document.head.appendChild(css);
}
