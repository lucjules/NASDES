'use strict';
/* =====================================================================
   6. CONTRÔLES : clavier + tactile (volant virtuel, flèches ou inclinaison du téléphone, gaz, frein), détection automatique, calibrage (sensibilité, zone morte, retour au centre)
   ===================================================================== */
const Input = (() => {
  const keys = { hand: false, up: false, down: false, left: false, right: false };
  const st = { throttle: 0, brake: 0, hand: 0, steer: 0, touch: false, pad: false, padName: '', tilt: 'off' };
  /* calibrage (réglé par Game.applyOptions) : sens = amplitude de la direction · dead = zone morte autour du centre · ret = vitesse de retour au centre du clavier
     curve = finesse du clavier autour du centre (1 = linéaire) · speedK = le clavier devient plus progressif à haute vitesse */
  const cfg = { sens: 1, dead: 0, ret: 1, curve: 1, speedK: 0, padK: 1, tilt: false, tiltRange: 0.52, tiltInv: false, wheelMax: 1.75 };          // wheelMax : rotation du volant tactile pour braquer à fond (rad)
  /* touches : actions du jeu -> codes clavier. Un code désigne une place sur le clavier, pas une lettre : KeyW, KeyA, KeyS, KeyD se lisent ZQSD sur un clavier français, WASD ailleurs (label).
     On conduit avec ZQSD ; les flèches ouvrent le menu rapide (15zzc-mfd.js) et y circulent. Une touche choisie par le joueur remplace celles de l'action, et passe avant les touches
     d'origine des autres : qui conduit aux flèches navigue dans le menu avec I K J L (ALT).
     Replacer la voiture est loin de la main qui conduit (avant : R, entre E et la direction, un doigt qui glisse perdait la course). */
  const DEFAULT_KEYS = { left: ['KeyA', 'KeyQ'], right: ['KeyD'], gas: ['KeyW', 'KeyZ'], brake: ['KeyS'], hand: ['Space'],
    pit: ['KeyE', 'KeyU'], cam: ['KeyC'], reset: ['Backspace'], pause: ['KeyP', 'Escape'], mirror: ['KeyO', 'KeyM', 'Semicolon'], gearUp: ['KeyF', 'ShiftLeft', 'ShiftRight'], gearDown: ['KeyV', 'ControlLeft', 'ControlRight'], flash: ['KeyB'], boost: ['KeyX'], look: ['KeyR'], report: ['F9'], horn: ['KeyH'],
    mUp: ['ArrowUp'], mDown: ['ArrowDown'], mLeft: ['ArrowLeft'], mRight: ['ArrowRight'], mOk: ['Enter'] };          // m… : menu rapide · boost (audit 8, lot D) : DRS, mode attaque, push-to-pass
  const ALT = { mUp: 'KeyI', mDown: 'KeyK', mLeft: 'KeyJ', mRight: 'KeyL', mOk: 'NumpadEnter' };
  const HOLD = { left: 'left', right: 'right', gas: 'up', brake: 'down', hand: 'hand', look: 'look' };      // action tenue -> champ de `keys`
  const ONCE = { pit: 'pit', cam: 'camera', reset: 'reset', pause: 'pause', mirror: 'mirror', gearUp: 'gearUp', gearDown: 'gearDown', flash: 'flashback', boost: 'boost', report: 'report', horn: 'horn', mUp: 'menuUp', mDown: 'menuDown', mLeft: 'menuLeft', mRight: 'menuRight', mOk: 'menuOk' };      // action ponctuelle -> nom du gestionnaire
  let MAP = {}, CODES = {};          // code -> action · action -> ses codes, le premier est celui qu'on montre
  function buildMap(custom) {
    MAP = {}; CODES = {}; const C = custom || {}, put = (c, a) => { if (!MAP[c]) { MAP[c] = a; (CODES[a] = CODES[a] || []).push(c); } };
    for (const a in DEFAULT_KEYS) if (C[a]) put(C[a], a);
    for (const a in DEFAULT_KEYS) if (!C[a]) for (const c of DEFAULT_KEYS[a]) put(c, a);
    put('Escape', 'pause'); for (const a in ALT) put(ALT[a], a);
  }
  /* nom d'une touche tel qu'il est écrit sur le clavier du joueur : la disposition donnée par le navigateur (Chrome, Edge), sinon ce que la touche a déjà
     tapé, sinon la langue du système (clavier français : AZERTY) */
  const NAMES = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Espace', Escape: 'Échap', Enter: 'Entrée', Backspace: 'Retour arrière', NumpadEnter: 'Entrée', ShiftLeft: 'Maj', ShiftRight: 'Maj', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', PageUp: 'Page haut', PageDown: 'Page bas', Home: 'Début', End: 'Fin', Insert: 'Inser', Delete: 'Suppr' };
  const AZERTY = { KeyQ: 'A', KeyA: 'Q', KeyW: 'Z', KeyZ: 'W', Semicolon: 'M', KeyM: ',' }, typed = {};
  let layout = null;
  if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then((m) => { layout = m; }, () => {});
  function label(c) {
    if (NAMES[c]) return T(NAMES[c]);
    const k = typed[c] || (layout && layout.get(c)) || (/^fr(-FR|-BE)?$/i.test(navigator.language || '') && AZERTY[c]);
    return k ? k.toUpperCase() : String(c).replace(/^Key|^Digit/, '');
  }
  buildMap(null);
  let learnCb = null, learnPad = null, padPrev = [], padMemo = null, tiltWait = 0, tiltZero = 0, tiltRaw = 0, tiltVal = 0;
  let kb = 0, wheel = 0, wheelPtr = -1, wheelLast = 0, wheelRect = null, slideX = 0, gasPtr = -1, brkPtr = -1, lPtr = -1, rPtr = -1, speed = 0;
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const handlers = {};
  /* zones tactiles libres (15zzo-zones.js) : ce que les doigts tiennent en ce moment ; steer : direction glissée (−1 à 1), auto : pas de zone de gaz, on accélère tout seul */
  const zone = { on: false, l: false, r: false, g: false, b: false, steer: null, auto: false };
  const wheelEl = $('wheel'), wheelRot = $('wheelRot'), gasEl = $('btnGas'), brkEl = $('btnBrake'), lEl = $('btnL'), rEl = $('btnR');

  function setTouch(on) { if (st.touch !== on) { st.touch = on; document.body.classList.toggle('touch', on); } }
  let ctrl = false;
  let block = null;          // flashback (15zzl-flashback.js) : pendant le retour en arrière, les actions passent d'abord par lui
  const act = (name) => (typeof Report !== 'undefined' && Report.open && name !== 'report' ? true : block && block(name) ? true : handlers[name] ? handlers[name]() : undefined);          // panneau de report ouvert : aucune action de course derrière (pause, caméra, stands…), seule sa touche le referme          // le menu rapide répond vrai quand il a pris la touche

  function angleOf(e) {
    const cx = wheelRect.left + wheelRect.width / 2, cy = wheelRect.top + wheelRect.height / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    return Math.hypot(dx, dy) < 10 ? null : Math.atan2(dx, -dy);     // 0 = haut, sens horaire positif
  }

  function init() {
    window.addEventListener('keydown', (e) => {
      ctrl = e.ctrlKey;
      if (learnCb) { e.preventDefault(); if (e.code !== 'Escape') { const cb = learnCb; learnCb = null; cb(e.code); } else { const cb = learnCb; learnCb = null; cb(null); } return; }     // apprentissage d'une touche
      if (e.key && e.key.length === 1 && !e.shiftKey && !e.altKey && !e.ctrlKey && /^(Key|Semicolon|Comma|Quote)/.test(e.code)) typed[e.code] = e.key;
      const a = MAP[e.code], typing = e.target && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable);
      if (typing && a !== 'report') return;          // B13 : écrire dans un champ (chat, recherche, report) ne conduit pas — Retour arrière efface du texte, il ne replace pas la voiture
      if (a && /^m[A-Z]/.test(a)) { if (!typing && !(e.repeat && a === 'mOk') && act(ONCE[a])) { e.preventDefault(); return; } if (e.code !== 'Enter') return; }          // touches du menu rapide (tenues : elles se répètent) ; Entrée garde son rôle quand il est fermé
      else if (a && HOLD[a] && (a !== 'look' || !typing)) { keys[HOLD[a]] = true; e.preventDefault(); if (st.touch && !coarse) setTouch(false); return; }
      if (a && e.ctrlKey && !document.body.classList.contains('inmenu')) e.preventDefault();          // Ctrl tenu pour rétrograder : pas de recherche (F), d'impression (P) ni de favori (D) du navigateur en pleine course
      if (e.repeat) return;
      if (e.code === 'Enter' && (!a || a === 'mOk')) act('restart');
      else if (a && ONCE[a]) act(ONCE[a]);
      else if (e.code === 'F3') { e.preventDefault(); document.body.classList.toggle('debug'); }
    });
    window.addEventListener('keyup', (e) => { ctrl = e.ctrlKey; const a = MAP[e.code]; if (a && HOLD[a]) { keys[HOLD[a]] = false; e.preventDefault(); } });
    window.addEventListener('gamepadconnected', (e) => { st.pad = true; st.padName = e.gamepad.id; act('padconnect'); });
    window.addEventListener('gamepaddisconnected', () => { st.pad = !!firstPad(); act('paddisconnect'); });
    window.addEventListener('blur', () => { ctrl = false; for (const k in keys) keys[k] = false; wheelPtr = gasPtr = brkPtr = lPtr = rPtr = -1; for (const el of [gasEl, brkEl, lEl, rEl]) el.classList.remove('on'); });

    // volant : on tourne le doigt autour du centre, comme un vrai volant
    wheelEl.addEventListener('pointerdown', (e) => {
      if (wheelPtr !== -1) return;
      e.preventDefault(); setTouch(true);
      wheelRect = wheelEl.getBoundingClientRect(); wheelPtr = e.pointerId;
      try { wheelEl.setPointerCapture(e.pointerId); } catch (_) {}
      const a = angleOf(e); wheelLast = a == null ? 0 : a; slideX = e.clientX - wheel / cfg.wheelMax * wheelRect.width * 0.42;
    });
    wheelEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== wheelPtr) return;
      if (document.body.classList.contains('slide')) { wheel = clamp((e.clientX - slideX) / (wheelRect.width * 0.42), -1, 1) * cfg.wheelMax; return; }          // glissière : le décalage horizontal du doigt fait la direction
      const a = angleOf(e); if (a == null) return;
      wheel = clamp(wheel + normAngle(a - wheelLast), -cfg.wheelMax, cfg.wheelMax); wheelLast = a;
    });
    const endWheel = (e) => { if (e.pointerId === wheelPtr) wheelPtr = -1; };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => wheelEl.addEventListener(n, endWheel));

    // pédales et flèches
    const bindPedal = (el, get, set) => {
      el.addEventListener('pointerdown', (e) => { if (get() !== -1) return; e.preventDefault(); setTouch(true); set(e.pointerId); el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (_) {} });
      const end = (e) => { if (e.pointerId === get()) { set(-1); el.classList.remove('on'); } };
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => el.addEventListener(n, end));
    };
    bindPedal(gasEl, () => gasPtr, (v) => { gasPtr = v; });
    bindPedal(brkEl, () => brkPtr, (v) => { brkPtr = v; });
    bindPedal(lEl, () => lPtr, (v) => { lPtr = v; });
    bindPedal(rEl, () => rPtr, (v) => { rPtr = v; });
    $('btnPit').addEventListener('pointerdown', (e) => { e.preventDefault(); setTouch(true); act('pit'); });

    window.addEventListener('touchstart', () => setTouch(true), { passive: true });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    /* zoom par pincement : libre dans les menus et en pause (accessibilité), bloqué
       seulement en course active avec commandes tactiles, où il volerait la direction */
    document.addEventListener('gesturestart', (e) => {
      const racing = typeof Game !== 'undefined' && Game.race && Game.race.state !== 'menu' && !Game.paused && !document.body.classList.contains('inmenu');
      if (racing && state.touch) e.preventDefault();
    });
    if (coarse || /[?&]touch=1/.test(location.search)) setTouch(true);
  }

  /* ---- manette / volant de jeu (Gamepad API) ---- */
  const firstPad = () => { try { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of l) if (g && g.connected) return g; } catch (e) {} return null; };
  const isWheel = (g) => /wheel|g29|g920|g923|g27|driving force|t150|t300|t248|fanatec|momo|racing/i.test(g.id || '');
  const ax = (g, i) => (g.axes && i >= 0 && i < g.axes.length ? g.axes[i] : 0);
  /* sensibilité d'une commande analogique : au-dessus de 1, on arrive au braquage complet plus tôt ; en dessous, le centre est plus fin
     mais le bout de course braque toujours à fond (avant : 70 % limitait la voiture à 70 % de son braquage) */
  const feel = (v, k) => (k < 1 ? Math.sign(v) * Math.pow(Math.min(1, Math.abs(v)), 1 / k) : clamp(v * k, -1, 1));
  const dz = (v, d) => { const a = Math.abs(v); return a < d ? 0 : Math.sign(v) * (a - d) / (1 - d); };
  /* axes appris pour un volant : { steer: {i, inv}, gas: {i, rest, full}, brake: {i, rest, full} } (sauvegardés dans les touches) */
  const padMap = {};
  function pedal(g, m) { if (!m) return 0; const v = ax(g, m.i), span = m.full - m.rest; return span === 0 ? 0 : clamp((v - m.rest) / span, 0, 1); }
  const padOut = { steer: 0, fin: 0, gas: 0, brake: 0, hand: 0, any: false };
  /* croix : menu rapide · LB / RB : rapports · Y : caméra (dans la voie des stands : limiteur, mécanos) */
  /* report : aucun bouton par défaut (-1) : L3 (10) ouvre déjà le menu rapide / classement ; le report se remappe ou passe par le menu pause (v7-E) */
  const BTN = { gas: [0, 7], brake: [1, 6], padY: 3, pause: 9, mirror: 8, gearUp: 5, gearDown: 4, boost: 2, report: -1, mUp: 12, mDown: 13, mLeft: 14, mRight: 15 }, PAD_ONCE = Object.assign({ padY: 'padY' }, ONCE), MENU_BTN = ['mUp', 'mDown', 'mLeft', 'mRight'];
  const btnOf = (k) => (padMap.btns && Number.isInteger(padMap.btns[k]) ? padMap.btns[k] : BTN[k]);          // B69 : bouton remappé ou défaut
  let learnBtnCb = null;
  let menuRep = 0;          // audit 8 (lot D) : X = DRS / mode attaque / push-to-pass (avant : un 3e bouton de frein)
  const pressed = (g, i) => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5));
  const captures = [];          // refonte R2 : bouton pris par le menu rapide quand il est ouvert (Y) ; R7 : et par la navigation des menus. capture(i) → vrai
  const free = (g, i) => pressed(g, i) && !captures.some((c) => c(i));
  function pollPad() {
    const g = firstPad(); padOut.steer = padOut.gas = padOut.brake = padOut.hand = padOut.lookX = 0; padOut.back = false; padOut.any = false;
    if (!g) { if (st.pad) st.pad = false; return padOut; }
    if (!st.pad) { st.pad = true; st.padName = g.id; }
    const wheelDev = isWheel(g) || padMap.steer;
    if (wheelDev) {
      const sm = padMap.steer; let s = sm ? ax(g, sm.i) * (sm.inv ? -1 : 1) : ax(g, 0);
      padOut.steer = feel(-dz(s, 0.02 + cfg.dead), cfg.padK);                       // volant à droite (axe +) => steer négatif
      if (padMap.gas) padOut.gas = pedal(g, padMap.gas); else padOut.gas = pressed(g, 7) || pressed(g, 0) ? 1 : 0;
      if (padMap.brake) padOut.brake = pedal(g, padMap.brake); else padOut.brake = pressed(g, 6) ? 1 : 0;
    } else {
      padOut.steer = feel(-dz(ax(g, 0), 0.12 + cfg.dead), cfg.padK);
      const rt = g.buttons[7] ? g.buttons[7].value : 0, lt = g.buttons[6] ? g.buttons[6].value : 0;
      padOut.gas = Math.max(rt, pressed(g, 0) ? 1 : 0); padOut.brake = lt;
    }
    padOut.hand = pressed(g, 1) ? 1 : 0;          // B (rond) : frein à main en drift, frein ailleurs
    { const std = !wheelDev && g.mapping === 'standard', x = std ? ax(g, 2) : 0, y = std ? ax(g, 3) : 0; padOut.lookX = Math.abs(x) > 0.25 ? x : 0; padOut.back = y > 0.75 && Math.abs(x) < 0.6; }          // stick droit : regarder sur les côtés, ou derrière
    if (padOut.gas < 0.05) padOut.gas = 0; if (padOut.brake < 0.05) padOut.brake = 0;
    padOut.any = Math.abs(padOut.steer) > 0.05 || padOut.gas > 0 || padOut.brake > 0 || padOut.hand > 0;
    // boutons ponctuels (front montant)
    const swap = wheelDev && /g29|g920|g923|g27/i.test(g.id || '');          // volants Logitech : la palette de droite est le bouton 4
    if (learnBtnCb) { for (let i = 0; i < g.buttons.length; i++) if (pressed(g, i)) { const cb = learnBtnCb; learnBtnCb = null; cb(i); break; } }
    for (const k of ['padY', 'pause', 'mirror', 'gearUp', 'gearDown', 'boost', 'report']) { const custom = padMap.btns && Number.isInteger(padMap.btns[k]); const on = free(g, custom ? btnOf(k) : swap && k === 'gearUp' ? 4 : swap && k === 'gearDown' ? 5 : BTN[k]); if (on && !padPrev[k] && !learnBtnCb && !(k === 'mirror' && typeof Duo !== 'undefined' && Duo.on)) act(PAD_ONCE[k]); padPrev[k] = on; }          // écran partagé : Select replace la voiture (15f-duo.js), il ne bascule pas aussi le rétro
    for (const k of MENU_BTN) { const on = free(g, BTN[k]), t = performance.now(); if (on && (!padPrev[k] || t > menuRep)) { menuRep = t + (padPrev[k] ? 130 : 400); act(ONCE[k]); } padPrev[k] = on; }
    // apprentissage d'un axe (volant) : on mesure l'axe qui bouge le plus par rapport au repos
    if (learnPad) {
      const L = learnPad, n = g.axes.length;
      if (!L.base) L.base = Array.from(g.axes);
      let bi = -1, bd = 0.45; for (let i = 0; i < n; i++) { const d = Math.abs(g.axes[i] - L.base[i]); if (d > bd) { bd = d; bi = i; } }
      if (bi >= 0) {
        const rest = L.base[bi], full = g.axes[bi];
        if (L.what === 'steer') padMap.steer = { i: bi, inv: full < rest };
        else padMap[L.what] = { i: bi, rest, full: full > rest ? 1 : -1 };
        const cb = L.cb; learnPad = null; cb(true);
      }
    }
    return padOut;
  }
  /* ---- inclinaison du téléphone (docs/INCLINAISON.md) ----
     On lit l'orientation (deviceorientation), pas l'accéléromètre : son signe est le même sur Android et sur iPhone, et les secousses de la main n'y passent pas.
     Il en sort la direction du haut dans le repère de l'écran, puis l'angle du téléphone, positif vers la droite : tenu droit il se tourne comme un volant, tenu à plat il se penche.
     st.tilt : 'off' · 'ask' (iPhone : l'accord se demande au prochain toucher) · 'wait' (aucune mesure reçue) · 'ok' · 'none' (pas de capteur) · 'denied' (refusé) */
  const TILT_DEAD = 0.025, TILT_CURVE = 1.25, TILT_ZERO = 0.44, TILT_FLAT = 0.5;          // zone morte 1,4° · plus fin autour du centre · point zéro à 25° au plus · poids de la gravité quand le téléphone est à plat
  const tiltOk = () => typeof DeviceOrientationEvent !== 'undefined' && (coarse || st.touch);
  const tiltSet = (s) => { if (st.tilt !== s) { st.tilt = s; if (handlers.tilt) handlers.tilt(); } };
  function onOrient(e) {
    if (e.beta == null || e.gamma == null) return;
    const R = Math.PI / 180, b = e.beta * R, g = e.gamma * R, ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b), uz = Math.cos(b) * Math.cos(g);
    const so = window.screen && screen.orientation, a = (typeof window.orientation === 'number' ? window.orientation : (so && so.angle) || 0) * R;
    const sx = ux * Math.cos(a) - uy * Math.sin(a), sy = ux * Math.sin(a) + uy * Math.cos(a);
    tiltRaw = Math.atan2(-sx, Math.hypot(sy, TILT_FLAT * uz));
    if (st.tilt !== 'ok') { tapOff(); tiltSet('ok'); }
  }
  const tiltListen = () => {
    if (!cfg.tilt) return;
    window.addEventListener('deviceorientation', onOrient); if (st.tilt !== 'ok') tiltSet('wait');
    tiltWait = 0;
  };
  /* iPhone (Chrome récent a la même fonction, mais répond sans elle : on écoute donc toujours) : la demande n'est acceptée que pendant un vrai toucher (doigt levé), et il faut la refaire à chaque ouverture du jeu */
  const TAP = ['touchend', 'click'], tapOff = () => { for (const n of TAP) window.removeEventListener(n, tiltAsk, true); };
  function tiltAsk() {
    tapOff();
    DeviceOrientationEvent.requestPermission().then((r) => { if (cfg.tilt) { if (r === 'granted') tiltListen(); else tiltSet('denied'); } }, () => { if (cfg.tilt) tiltSet('denied'); });
  }
  function setTilt(on) {
    on = !!on && tiltOk(); if (on === cfg.tilt) return;
    cfg.tilt = on; tiltZero = tiltVal = 0; tapOff();
    if (!on) { window.removeEventListener('deviceorientation', onOrient); tiltSet('off'); return; }
    if (typeof DeviceOrientationEvent.requestPermission === 'function') { window.addEventListener('deviceorientation', onOrient); tiltSet('ask'); for (const n of TAP) window.addEventListener(n, tiltAsk, true); } else tiltListen();
  }
  /* point zéro : la façon dont le téléphone est tenu ; suivi en douceur sur la grille (dt), pris d'un coup avec le bouton */
  const recenterTilt = (dt) => { const z = clamp(tiltRaw, -TILT_ZERO, TILT_ZERO); tiltZero += (z - tiltZero) * (dt ? 1 - Math.exp(-dt * 4) : 1); };
  function updateTilt(dt) {
    if (st.tilt === 'wait' && (tiltWait += Math.min(dt, 0.05)) > 3) tiltSet('none');          // compté en temps de jeu : un chargement long ne fait pas croire à une panne
    if (st.tilt !== 'ok') { tiltVal = 0; return 0; }
    const d = (tiltRaw - tiltZero) * (cfg.tiltInv ? -1 : 1), k = clamp((Math.abs(d) - TILT_DEAD) / (cfg.tiltRange - TILT_DEAD), 0, 1);
    tiltVal += (-Math.sign(d) * Math.pow(k, TILT_CURVE) - tiltVal) * (1 - Math.exp(-dt * 20));          // lissage de 50 ms, le même à 30 et à 120 images par seconde
    if (k === 0 && Math.abs(tiltVal) < 0.002) tiltVal = 0;
    return tiltVal;
  }
  /* ---- apprentissage : une touche ou un axe de volant ---- */
  const learnKey = (cb) => { learnCb = cb; };
  const cancelLearn = () => { learnCb = null; learnPad = null; learnBtnCb = null; };
  const learnAxis = (what, cb) => { learnPad = { what, cb, base: null }; };
  const learnBtn = (cb) => { learnBtnCb = cb; };          // B69 : prochain bouton manette appuyé
  const setKeys = (custom) => buildMap(custom || null);
  const keyName = (a) => (CODES[a] || DEFAULT_KEYS[a])[0], keyLabel = (a) => label(keyName(a));          // la touche qui fait vraiment l'action, et son nom sur ce clavier

  const frein = () => { const p = typeof Game !== 'undefined' && Game.player; return !!(p && p.P && p.P.drift); };          // la voiture a un frein à main à part
  function update(dt) {
    const tgt = (keys.left || lPtr !== -1 || zone.l ? 1 : 0) - (keys.right || rPtr !== -1 || zone.r ? 1 : 0);
    // le clavier émule un volant analogique : montée progressive, retour au centre rapide ; à haute vitesse la montée est plus lente (micro-corrections plus faciles)
    const sp = clamp((speed - 30) / 40, 0, 1);
    const rate = tgt === 0 ? 6 * cfg.ret : (kb !== 0 && Math.sign(tgt) !== Math.sign(kb) ? 9 : 3.2 * (1 - cfg.speedK * sp)) * (tgt === 0 ? 1 : cfg.sens);          // sensibilité au clavier : la vitesse du braquage
    kb += clamp(tgt - kb, -rate * dt, rate * dt);
    if (wheelPtr === -1 && wheel !== 0) { wheel *= Math.exp(-dt * 12); if (Math.abs(wheel) < 0.004) wheel = 0; }
    const kc = cfg.curve === 1 ? kb : Math.sign(kb) * Math.pow(Math.abs(kb), 1 + (cfg.curve - 1) * (1 + sp));
    const ana = (v) => feel(dz(v, cfg.dead), cfg.sens);
    let s = clamp(kc + ana(-wheel / cfg.wheelMax), -1, 1);     // volant horaire = droite = steer négatif
    if (zone.steer != null) { const z = ana(zone.steer); if (Math.abs(z) > Math.abs(s)) s = z; }
    const P = pollPad(), tl = updateTilt(dt);
    { const p = P.fin = feel(P.steer, cfg.sens); if (Math.abs(p) > Math.abs(s)) s = p; }          // sa zone morte est déjà retirée (pollPad) ; fin : la direction qu'elle demande, lue par le retour de force (08b-volant.js)
    { const t = ana(tl); if (Math.abs(t) > Math.abs(s)) s = t; }
    st.steer = s;
    st.throttle = keys.up || gasPtr !== -1 || zone.g ? 1 : P.gas;
    st.back = !!keys.look || !!P.back; st.lookX = P.lookX || 0;
    st.brake = keys.down || brkPtr !== -1 || zone.b ? 1 : P.brake;
    st.hand = keys.hand || P.hand ? 1 : 0; if (!frein()) st.brake = Math.max(st.brake, st.hand);          // frein à main : la voiture de drift seulement ; ailleurs, sa touche freine comme avant
    if (zone.on && zone.auto && !st.brake && !st.throttle) st.throttle = 1;
    if (st.touch && !document.body.classList.contains('arrows')) wheelRot.style.transform = 'rotate(' + (wheel * 57.2958).toFixed(1) + 'deg)';
  }
  return { state: st, cfg, init, camera: () => act('camera'), update, setSpeed: (v) => { speed = v; }, on: (n, f) => { handlers[n] = f; }, set block(f) { block = f; }, get keys() { return keys; }, get ctrl() { return ctrl; }, setKeys, actionOf: (c) => MAP[c] || null, learnKey, learnAxis, learnBtn, btnOf, BTN, cancelLearn, keyName, keyLabel, label, setTilt, recenterTilt, tiltOk, padMap, DEFAULT_KEYS, firstPad, isWheel, setCapture: (f) => { captures.push(f); }, get learning() { return !!learnCb || !!learnPad || !!learnBtnCb; }, zone, act, setTouch, get padOut() { return padOut; }, get tiltValue() { return tiltVal; } };
})();

