'use strict';
/* =====================================================================
   VOLANT À LA SOURIS (façon simulation de camion) : en course, un clic sur l'image prend la souris (le curseur disparaît) ;
   glisser à gauche ou à droite tourne le volant, qui RESTE où on le laisse (pas de retour au centre). Clic du milieu : volant droit.
   Gaz et frein au clavier ; en option, clic gauche = gaz, clic droit = frein. Échap rend la souris et met la course en pause.
   Une petite jauge en bas de l'écran montre la position du volant.
   Réglages (Commandes) : mouse (Non / Oui), mousek (sensibilité), mousebtn (clics = pédales).
   ===================================================================== */
const MouseWheel = (() => {
  const SENSK = [0.45, 0.7, 1, 1.4, 2];          // fraction du braquage pour 600 px de déplacement, selon la sensibilité
  let m = 0, locked = false, gas = false, brk = false, el = null, bar = null, tip = null, lastState = '', bye = false;
  const opt = () => (Game.profile && Game.profile.opt) || {};
  const fine = () => { try { return matchMedia('(any-pointer: fine)').matches; } catch (e) { return true; } };
  const canvas = () => Game.renderer && Game.renderer.domElement;
  /* la voiture est entre nos mains : course lancée, rien d'ouvert par-dessus */
  function driving() {
    const G = Game, s = G.race && G.race.state;
    if (!opt().mouse || !G.root || !(s === 'grid' || s === 'countdown' || s === 'green' || s === 'qualy')) return false;
    if (G.paused || (typeof Nav !== 'undefined' && Nav.menuOn())) return false;
    if (typeof Photo !== 'undefined' && Photo.on) return false;
    if (typeof Replay !== 'undefined' && Replay.on && Replay.on.v) return false;
    return true;
  }
  function dom() {
    if (el) return;
    el = document.createElement('div'); el.id = 'msWheel'; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:30;pointer-events:none;display:none;text-align:center;font:600 12px/1.3 system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px #000';
    el.innerHTML = '<div style="position:relative;width:220px;height:6px;margin:0 auto;border-radius:3px;background:rgba(0,0,0,.45);box-shadow:0 0 0 1px rgba(255,255,255,.35)"><i style="position:absolute;left:50%;top:-3px;width:2px;height:12px;margin-left:-1px;background:rgba(255,255,255,.45)"></i><b style="position:absolute;left:50%;top:-4px;width:6px;height:14px;margin-left:-3px;border-radius:2px;background:#ffd23f"></b></div><div style="margin-top:6px"></div>';
    bar = el.querySelector('b'); tip = el.lastChild;
    document.body.appendChild(el);
  }
  function grab() { const c = canvas(); if (!c || !c.requestPointerLock) return; try { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* refusé : on réessaiera au prochain clic */ } }
  function release() { if (locked && document.exitPointerLock) { bye = true; document.exitPointerLock(); } }
  function init() {
    document.addEventListener('pointerlockchange', () => {
      const was = locked; locked = document.pointerLockElement === canvas();
      if (!locked) { gas = brk = false; }
      /* Échap (ou la fenêtre perdue) a rendu la souris en pleine course : pause, comme la touche Échap sans souris */
      if (was && !locked && !bye) setTimeout(() => { if (driving() && !Game.paused) { try { Game.setPause(true); if (Game.syncMenu) Game.syncMenu(); } catch (e) { /* rien */ } } }, 60);
      bye = false;
    });
    document.addEventListener('mousemove', (e) => {
      if (!locked) return;
      const dx = e.movementX || 0; if (Math.abs(dx) > 400) return;          // saut parasite connu de certains navigateurs à la prise de la souris
      m = Math.max(-1, Math.min(1, m - dx * SENSK[opt().mousek != null ? opt().mousek : 2] / 600));          // souris à droite = volant à droite = steer négatif
    });
    document.addEventListener('mousedown', (e) => {
      if (!driving()) return;
      if (!locked) {
        if (e.button !== 0) return;
        const t = e.target; if (t && t.closest && t.closest('button,a,input,select,textarea,.btn,.chip,[role=button],[data-act]')) return;          // les boutons de l'écran restent cliquables
        grab(); e.preventDefault(); return;
      }
      if (e.button === 1) { m = 0; e.preventDefault(); return; }
      if (opt().mousebtn) { if (e.button === 0) gas = true; else if (e.button === 2) brk = true; }
    }, true);
    document.addEventListener('mouseup', (e) => { if (e.button === 0) gas = false; else if (e.button === 2) brk = false; }, true);
    document.addEventListener('contextmenu', (e) => { if (locked) e.preventDefault(); }, true);
    window.addEventListener('blur', () => { gas = brk = false; });
  }
  /* après la lecture des autres commandes : la souris s'ajoute (la plus forte direction gagne, comme manette et volant) */
  function update() {
    const s = Game.race && Game.race.state, on = driving();
    if ((s === 'grid' || s === 'qualy') && lastState !== s) m = 0;          // nouvelle course ou séance : volant droit
    lastState = s;
    if (!on) { release(); gas = brk = false; }
    if (locked) {
      const st = Input.state;
      if (Math.abs(m) > Math.abs(st.steer)) st.steer = m;
      if (opt().mousebtn) { if (gas) st.throttle = 1; if (brk) st.brake = 1; }
    }
    show(on);
  }
  function show(on) {
    if (!on && !el) return;
    dom();
    const vis = on && fine();
    el.style.display = vis ? '' : 'none'; if (!vis) return;
    bar.style.left = (50 - m * 50).toFixed(1) + '%';
    const t = locked ? T('Clic du milieu : volant droit · Échap : rendre la souris') : T('Clique sur la course pour prendre le volant à la souris');
    if (tip.textContent !== t) tip.textContent = t;
    tip.style.opacity = locked ? '0.55' : '1';
  }
  return { init, update, release, fine, get value() { return m; }, get locked() { return locked; }, driving };
})();

{
  const up = Input.update;
  Input.update = function () { const r = up.apply(this, arguments); try { MouseWheel.update(); } catch (e) { if (!MouseWheel._err) { MouseWheel._err = 1; console.warn(e); } } return r; };
  const at = (key, ...items) => { const i = SETTINGS.findIndex((s) => s.key === key); SETTINGS.splice(i < 0 ? SETTINGS.length : i + 1, 0, ...items); };
  at('padk',
    { key: 'mouse', g: 'ctrl', only: 'mouse', label: 'Volant à la souris', hint: 'En course, clique sur l\'image puis glisse à gauche ou à droite : le volant reste où tu le laisses. Gaz et frein au clavier', opts: ['Non', 'Oui'] },
    { key: 'mousek', g: 'ctrl', only: 'mouse', label: 'Sensibilité de la souris', hint: 'Distance à parcourir pour braquer à fond. Normale ≈ 100 % au clavier ; Vive ≈ 115 % ; Douce ≈ 85 %', opts: ['Très douce', 'Douce', 'Normale', 'Vive', 'Très vive'] },
    { key: 'mousebtn', g: 'ctrl', only: 'mouse', label: 'Clics de la souris', hint: 'Clic gauche : gaz · clic droit : frein', opts: ['Non', 'Gaz et frein'] });
  MouseWheel.init();
}

Object.assign(I18N.en, {
  'Volant à la souris': 'Mouse steering',
  'En course, clique sur l\'image puis glisse à gauche ou à droite : le volant reste où tu le laisses. Gaz et frein au clavier': 'In a race, click the picture then move left or right: the wheel stays where you leave it. Throttle and brake on the keyboard',
  'Sensibilité de la souris': 'Mouse sensitivity',
  'Distance à parcourir pour braquer à fond. Normale ≈ 100 % au clavier ; Vive ≈ 115 % ; Douce ≈ 85 %': 'How far to move for full lock. Normal \u2248 100% keyboard; Lively \u2248 115%; Soft \u2248 85%',
  'Très douce': 'Very low', 'Douce': 'Low', 'Normale': 'Normal', 'Vive': 'High', 'Très vive': 'Very high',
  'Clics de la souris': 'Mouse buttons',
  'Clic gauche : gaz · clic droit : frein': 'Left click: throttle · right click: brake',
  'Gaz et frein': 'Throttle and brake',
  'Clic du milieu : volant droit · Échap : rendre la souris': 'Middle click: straighten the wheel · Esc: release the mouse',
  'Clique sur la course pour prendre le volant à la souris': 'Click the race to steer with the mouse'
});
