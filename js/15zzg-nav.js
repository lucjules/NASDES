'use strict';
/* =====================================================================
   Refonte R7 · NAVIGATION DES MENUS AU CLAVIER ET À LA MANETTE
   Tout le jeu se parcourt sans souris :
   - flèches / croix ou stick gauche : passer d'un bouton à l'autre (le plus proche dans la direction, sur l'écran du dessus) ;
   - Entrée / A : choisir ; Échap / B : retour (le bouton « retour » de l'écran, sinon l'échelle de retour habituelle) ;
   - Q, E, Page préc., Page suiv. / LB, RB : onglet précédent, suivant ;
   - Tab marche aussi (le focus du navigateur est suivi).
   Le bouton choisi a un contour visible (.navf). En bas de l'écran, les commandes sont rappelées avec les touches de
   l'appareil utilisé en dernier (clavier ou manette) ; rien à la souris ni au toucher.
   Les boutons de la manette pris ici (A, B, X, Y, LB, RB, croix) ne pilotent pas la voiture tant qu'un menu est ouvert.
   Écran « du dessus » : seuls comptent les boutons visibles qui ne sont pas recouverts (essai au point central), et les
   boutons hors champ des mêmes écrans (ils défilent jusqu'à être visibles).
   ===================================================================== */
const Nav = (() => {
  const SEL = '[role=button],[role=tab],button,input:not([type=hidden]),select,textarea,a[href],summary,[data-nav]';
  let dev = 'mouse', cur = null, shown = false, padPrev = {}, rep = { k: '', t: 0 }, hintsKey = '', raf = 0;
  const G = () => (typeof Game !== 'undefined' ? Game : null);
  const $id = (i) => document.getElementById(i);
  /* un menu est-il ouvert (au lieu de la course) ? */
  function menuOn() {
    const g = G(); if (!g || !g.root) return false;
    if (typeof Photo !== 'undefined' && Photo.on) return Photo.ui && !document.body.classList.contains('phnu');          // réglages de la photo : au clavier et à la manette aussi
    if (typeof Replay !== 'undefined' && Replay.on && Replay.on.v) return false;
    if (g.cedOpen) return false;          // éditeur de circuits : il a ses propres touches
    const res = $id('results'), qr = $id('qres');
    return !!(document.body.classList.contains('inmenu') || (g.overlayOpen && g.overlayOpen()) || g.paused || (res && res.classList.contains('on')) || (qr && qr.classList.contains('on')) || g.qresOpen || (g.qualy && g.qualy.phase === 'garage'));
  }
  const topOf = (e) => { while (e && e.parentElement && e.parentElement !== document.body) e = e.parentElement; return e; };
  function usable(e) {
    if (e.closest('[aria-hidden="true"],[disabled],.off,.legacy')) return null;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null;
    const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.pointerEvents === 'none' || +s.opacity === 0) return null;
    return r;
  }
  /* les boutons de l'écran du dessus */
  function cands() {
    const W = innerWidth, H = innerHeight, layers = new Set(), on = [], off = [];
    for (const e of document.querySelectorAll(SEL)) {
      const r = usable(e); if (!r) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (cx < 0 || cy < 0 || cx > W || cy > H) { off.push(e); continue; }
      const h = document.elementFromPoint(cx, cy);
      if (h && (h === e || e.contains(h))) { on.push(e); layers.add(topOf(e)); } else off.push(e);
    }
    for (const e of off) if (layers.has(topOf(e))) on.push(e);          // hors champ ou en partie recouverts, mais sur le même écran
    return on;
  }
  const live = (e) => !!e && e.isConnected && !!usable(e);
  function primary(list) {
    const pick = (q) => list.find((e) => e.matches(q));
    return pick('#tCont') || pick('#hubGo') || pick('#qGar.on [data-g=out]') || pick('.qtab.on,[role=tab].on') || pick('.btn:not(.alt)') || list[0] || null;
  }
  function focus(e, scroll) {
    if (cur && cur !== e) cur.classList.remove('navf');
    cur = e; if (!e) return;
    if (shown) { e.classList.add('navf'); Paddock.montre(e); }          // à l'accueil, la caméra glisse vers l'entrée choisie
    if (!e.matches('button,input,select,textarea,a[href],summary') && !e.hasAttribute('tabindex')) e.setAttribute('tabindex', '-1');
    try { e.focus({ preventScroll: true }); } catch (x) {}
    if (scroll !== false) try { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (x) {}
  }
  /* le bouton le plus proche dans une direction (dx, dy) */
  function move(dx, dy) {
    const list = cands(); if (!list.length) return false;
    const f = document.activeElement; if (!live(cur) && f && f.dataset && f.dataset.nav === 'first' && list.includes(f)) cur = f;          // l'écran a déjà choisi son point de départ (avant-course)
    if (!live(cur) || !list.includes(cur)) { focus(primary(list)); return true; }
    if (dx && cur.matches('#photo input[type=range]')) { const k = Math.max(1, Math.round((cur.max - cur.min) / 40)); cur.value = +cur.value + dx * k; cur.dispatchEvent(new Event('input', { bubbles: true })); return true; }          // à la manette, gauche et droite bougent le curseur
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    for (const e of list) {
      if (e === cur) continue;
      const r = e.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2;
      /* distance le long de la direction (bords, puis centres) et écart de côté */
      const gap = dx > 0 ? r.left - a.right : dx < 0 ? a.left - r.right : dy > 0 ? r.top - a.bottom : a.top - r.bottom;
      const along = dx ? (bx - ax) * dx : (by - ay) * dy; if (along <= 2) continue;
      const side = dx ? Math.max(0, Math.max(r.top - a.bottom, a.top - r.bottom)) : Math.max(0, Math.max(r.left - a.right, a.left - r.right));
      const sideC = dx ? Math.abs(by - ay) : Math.abs(bx - ax);
      const sc = Math.max(0, gap) + side * 3 + sideC * 0.3 + (gap < -4 ? 40 : 0);
      if (sc < bs) { bs = sc; best = e; }
    }
    if (best) { focus(best); return true; }
    return false;
  }
  /* la barre des menus suit d'écran en écran : appui au clavier ou à la manette sur une de ses entrées, on entre dans l'écran ouvert
     (sinon Entrée ou A rouvrait le même écran sans fin). Appelée juste avant l'appui, ici et dans 15y-a11y.js */
  function suit(e) {
    const bar = e.closest('#mbar'), avant = bar && bar.parentElement; let n = 0; if (!bar) return;
    const go = () => {
      if (!shown || cur !== e || !live(e)) return;
      const l = bar.parentElement === avant ? [] : cands().filter((x) => !bar.contains(x) && !x.matches('.back,[data-nav=back]'));
      if (l.length) focus(l.find((x) => x.matches('[data-nav=first]')) || primary(l)); else if (++n < 12) setTimeout(go, 60);          // écran de chargement : il s'ouvre un peu plus tard
    };
    setTimeout(go, 60);
  }
  /* « clic » sur un bouton : les mêmes événements qu'un vrai clic, au centre du bouton */
  let firing = false;
  function activate(e) {
    if (!e) return;
    if (e.matches('input[type=range]')) return;
    if (e.matches('input:not([type=checkbox]):not([type=radio]),textarea,select')) { e.focus(); return; }
    suit(e);
    const r = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, composed: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    const fire = (T, n) => { try { e.dispatchEvent(new T(n, o)); } catch (x) { e.dispatchEvent(new MouseEvent(n, o)); } };
    fire(PointerEvent, 'pointerdown'); fire(MouseEvent, 'mousedown'); o.buttons = 0; fire(PointerEvent, 'pointerup'); fire(MouseEvent, 'mouseup');
    firing = true; try { e.click(); } finally { firing = false; }          // 15y-a11y.js : l'appui est déjà parti, ce clic ne doit pas en refaire un (Échap reculait de deux écrans)
    if (e.matches('summary')) return;
    setTimeout(() => { if (!live(cur)) { cur = null; if (shown) move(0, 1); } }, 60);          // l'écran a changé : le premier bouton du nouvel écran
  }
  /* retour : le bouton « retour » de l'écran du dessus ; sinon l'échelle de retour du jeu (Échap) */
  function back() {
    const list = cands(), b = list.find((e) => e.matches('.back,[data-nav=back]'));
    if (b) { activate(b); return true; }
    return false;
  }
  /* onglets : le groupe d'onglets de l'écran du dessus ([role=tab], puces .qtab) */
  function tab(d) {
    const list = cands().filter((e) => e.matches('[role=tab],.qtab'));
    if (list.length < 2) return false;
    let i = list.findIndex((e) => e.classList.contains('on') || e.getAttribute('aria-selected') === 'true'); if (i < 0) i = 0;
    const n = list[(i + d + list.length) % list.length]; activate(n); setTimeout(() => { const t = cands().find((e) => e.matches('[role=tab].on,.qtab.on')); if (t) focus(t, false); }, 70);
    return true;
  }
  function setDev(d) {
    if (dev === d) return; dev = d;
    document.body.classList.toggle('dev-pad', d === 'pad'); document.body.classList.toggle('dev-kb', d === 'kb');
    shown = d === 'pad' || d === 'kb';
    if (cur) cur.classList.toggle('navf', shown);
    hints();
  }
  /* ---------- rappel des commandes en bas de l'écran ---------- */
  const K = (k) => '<kbd>' + k + '</kbd>', B = (k, c) => '<i class="pb pb-' + c + '">' + k + '</i>';
  function hints() {
    const el = $id('navHints'); if (!el) return;
    const on = shown && menuOn();
    const list = on ? cands() : [], tabs = list.filter((e) => e.matches('[role=tab],.qtab')).length > 1, bk = list.some((e) => e.matches('.back,[data-nav=back]'));
    const g = G(), paused = !!(g && g.paused); const key = on + dev + tabs + bk + paused + (typeof I18N !== 'undefined' ? I18N.lang : '');
    if (key === hintsKey) return; hintsKey = key;
    el.classList.toggle('on', on);
    if (!on) return;
    const pad = dev === 'pad', item = (k, t) => '<span>' + k + ' ' + T(t) + '</span>';
    el.innerHTML = item(pad ? '✚' : K('↑') + K('↓') + K('←') + K('→'), 'Se déplacer') + item(pad ? B('A', 'a') : K(T('Entrée')), 'Choisir') +
      (bk || pad ? item(pad ? B('B', 'b') : K(T('Échap')), 'Retour') : '') + (tabs ? item(pad ? B('LB', 's') + B('RB', 's') : K('Q') + K('E'), 'Onglets dans les menus') : '') + (paused && !pad ? item(K(T('Retour arrière')), 'En course : replacer la voiture') : '');
  }
  /* ---------- clavier ---------- */
  function onKey(e) {
    if (typeof Input !== 'undefined' && Input.learning) return;
    const g = G(); if (!g || !menuOn()) return;
    const t = e.target, typing = t && t.matches && t.matches('input:not([type=range]):not([type=checkbox]):not([type=radio]),textarea,select');
    const c = e.code, dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[c];
    if (typing && !(c === 'Escape' || c === 'Tab' || ((c === 'ArrowUp' || c === 'ArrowDown') && t.matches('input')) || (dir && t.matches('textarea') && !t.value))) return;          // zone de texte vide : les flèches en sortent
    if (c === 'Tab') { setDev('kb'); return; }
    if (dir) { setDev('kb'); if (t && t.matches && t.matches('input[type=range]') && dir[0]) return; e.preventDefault(); e.stopImmediatePropagation(); move(dir[0], dir[1]); return; }
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') {
      if (shown && live(cur) && cands().includes(cur)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) activate(cur); return; }
      if (c === 'Space') return;
      setDev('kb'); return;          // pas de bouton choisi : Entrée garde son rôle (bouton principal de l'écran)
    }
    if (c === 'PageUp' || c === 'PageDown' || ((c === 'KeyQ' || c === 'KeyE') && !e.ctrlKey && !e.metaKey && !e.altKey)) {
      if (tab(c === 'PageUp' || c === 'KeyQ' ? -1 : 1)) { setDev('kb'); e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if (c === 'Escape' || c === 'Backspace') {
      if (c === 'Backspace' && typing) return;
      setDev('kb');
      if (back()) { e.preventDefault(); e.stopImmediatePropagation(); }
    }
  }
  /* ---------- manette ---------- */
  const NAVB = [0, 1, 2, 3, 4, 5, 12, 13, 14, 15];
  function pad(now) {
    raf = requestAnimationFrame(pad);
    const g = typeof Input !== 'undefined' && Input.firstPad ? Input.firstPad() : null;
    if (!g) { padPrev = {}; return; }
    const on = menuOn(), P = (i) => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5));
    const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
    const st = { up: P(12) || ay < -0.6, down: P(13) || ay > 0.6, left: P(14) || ax < -0.6, right: P(15) || ax > 0.6, a: P(0), b: P(1), lb: P(4), rb: P(5) };
    let any = false; for (const k in st) if (st[k]) any = true;
    if (any && (dev !== 'pad')) setDev('pad');
    if (on) {
      for (const k of ['up', 'down', 'left', 'right']) {
        if (st[k] && (!padPrev[k] || (rep.k === k && now - rep.t > 140 && now - rep.t0 > 380))) {
          rep = { k, t: now, t0: padPrev[k] ? rep.t0 : now };
          move(k === 'left' ? -1 : k === 'right' ? 1 : 0, k === 'up' ? -1 : k === 'down' ? 1 : 0);
        }
      }
      if (st.a && !padPrev.a) { const L = cands(); if (live(cur) && L.includes(cur)) activate(cur); else { const p = primary(L); if (p) { focus(p); activate(p); } } }
      if (st.b && !padPrev.b) { if (!back() && typeof Input !== 'undefined') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }
      if (st.lb && !padPrev.lb) tab(-1);
      if (st.rb && !padPrev.rb) tab(1);
    }
    padPrev = st;
    if ((now | 0) % 6 === 0) hints();
  }
  function init() {
    let hn = $id('navHints'); if (!hn) { hn = document.createElement('div'); hn.id = 'navHints'; hn.setAttribute('aria-hidden', 'true'); document.body.appendChild(hn); }
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointermove', (e) => { if (e.isTrusted && (Math.abs(e.movementX) + Math.abs(e.movementY) > 2)) setDev(e.pointerType === 'touch' ? 'touch' : 'mouse'); }, { passive: true });
    window.addEventListener('pointerdown', (e) => { if (e.isTrusted) setDev(e.pointerType === 'touch' ? 'touch' : 'mouse'); }, { passive: true, capture: true });
    document.addEventListener('focusin', (e) => { const t = e.target; if (t && t !== cur && t.matches && t.matches(SEL) && dev === 'kb') focus(t, false); });
    if (typeof Input !== 'undefined' && Input.setCapture) Input.setCapture((i) => NAVB.includes(i) && menuOn());
    setInterval(hints, 400);
    raf = requestAnimationFrame(pad);
  }
  return { get firing() { return firing; }, init, move, activate, suit, back, tab, cands, menuOn, setDev, focus, get cur() { return cur; }, get dev() { return dev; } };
})();


Object.assign(I18N.en, { 'Onglets dans les menus': 'Tabs in menus', 'En course : replacer la voiture': 'In a race: put the car back' });
