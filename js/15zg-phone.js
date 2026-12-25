'use strict';
/* =====================================================================
   15zg. AUDIT JOUEUR 2 · TÉLÉPHONE
   - en course, sur écran tactile : barre de boutons PAUSE, CAMÉRA, PLEIN ÉCRAN en haut au milieu
     (avant : aucun moyen de mettre en pause ni de changer de caméra au doigt) ; elle se déplace dans l'éditeur de disposition ;
   - plein écran aussi sur l'accueil et dans la pause ; en plein écran, le téléphone se bloque à l'horizontale s'il le permet ;
   - le témoin DRS est collé au compteur de vitesse (avant : au milieu de l'écran, juste devant la voiture) ;
   - radio et commentateurs en haut de l'écran sur téléphone (avant : en bas, par-dessus la voiture) ;
   - Hyper et Hyper Max se choisissent aussi sur téléphone (04e-gfx.js) : un avertissement s'affiche la première fois.
   ===================================================================== */
TOUCH_W.push({ id: 'tBar', name: 'Pause, caméra, plein écran' });
{
  const G = Game;
  const ICON = {
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>',
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="7" width="13" height="10" rx="2.2"/><path d="M16.5 11.2l5-3v7.6l-5-3z"/></svg>',
    fs: '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    fsOff: '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'
  };
  const fsOk = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const appMode = () => { try { return matchMedia('(display-mode: fullscreen)').matches || !!navigator.standalone; } catch (e) { return false; } };          // jeu installé : déjà en plein écran
  const editing = () => document.body.classList.contains('layedit');

  /* plein écran : la promesse refusée ne laisse plus d'erreur dans la console ; à l'entrée, orientation bloquée à l'horizontale (Android) */
  G.toggleFullscreen = function () {
    const d = document, el = d.documentElement, fail = () => this.toast(T('Plein écran indisponible'), 1500);
    try {
      const pr = fsOn() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen();
      if (pr && pr.catch) pr.catch(fail);
    } catch (e) { fail(); }
  };
  const onFs = () => {
    const on = fsOn();
    for (const id of ['tbFs', 'tFs']) { const b = $(id); if (b) { b.innerHTML = on ? ICON.fsOff : ICON.fs; b.setAttribute('aria-label', T(on ? 'Quitter le plein écran' : 'Plein écran')); } }
    const pb = $('btnPauseFs'); if (pb) pb.textContent = T(on ? 'QUITTER LE PLEIN ÉCRAN' : 'PLEIN ÉCRAN');
    if (on && Input.state.touch) { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) {} }
  };
  document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);

  /* barre de boutons en course */
  const bar = document.createElement('div'); bar.id = 'tBar';
  const mk = (id, icon, label, fn) => {
    const b = document.createElement('div'); b.className = 'tbb'; b.id = id; b.setAttribute('role', 'button'); b.dataset.lab = label; b.setAttribute('aria-label', T(label)); b.innerHTML = icon;
    b.addEventListener('pointerdown', (e) => { if (editing()) return; e.preventDefault(); e.stopPropagation(); fn(); });
    bar.appendChild(b); return b;
  };
  mk('tbPause', ICON.pause, 'Pause', () => { if (G.race.state === 'menu' || (G.overlayOpen && G.overlayOpen())) return; G.setPause(!G.paused); });
  mk('tbCam', ICON.cam, 'Caméra', () => { if (G.paused || Replay.on.v || Photo.on) return; G.toast(T('Caméra : {n}', { n: T(ChaseCam.next()) })); G.profile.opt.cam = ChaseCam.mode; G.persist(); });
  const fsb = mk('tbFs', ICON.fs, 'Plein écran', () => G.toggleFullscreen());
  $('touch').appendChild(bar);

  /* direction à l'inclinaison (08-input.js) : dès que le capteur répond, le volant disparaît, le frein passe sous l'autre pouce,
     un bouton recentre et une petite jauge montre où en est la direction. Capteur absent ou refusé : le volant reste, on le dit une fois */
  ICON.zero = '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="9" rx="2"/><path d="M12 3v3M12 11v3"/></svg>';
  mk('tbZero', ICON.zero, 'Recentrer l\'inclinaison', () => { Input.recenterTilt(); G.toast(T('Point zéro défini'), 1000); });
  const gauge = document.createElement('div'); gauge.id = 'tiltBar'; gauge.setAttribute('aria-hidden', 'true'); gauge.innerHTML = '<i></i><b></b>'; $('touch').appendChild(gauge);
  const dot = gauge.lastChild; let dotX = null, told = '';
  Input.on('tilt', () => {
    const s = Input.state.tilt; document.body.classList.toggle('tilt', s === 'ok');
    if (G.root && G.root.meta) Lay.apply(G);
    if (G.calibOpen) G.renderCalib();
    if ((s === 'none' || s === 'denied') && told !== s) { told = s; G.toast(T(s === 'denied' ? 'Capteur de mouvement refusé : le volant tactile reste affiché. Pour l\'autoriser, ferme le jeu puis rouvre-le.' : 'Ce téléphone ne donne pas son inclinaison : le volant tactile reste affiché.'), 4500); }
  });
  const tiltTick = () => { if (Input.state.tilt !== 'ok') return; const x = Math.round(-Input.tiltValue * 50); if (x !== dotX) { dotX = x; dot.style.transform = 'translateX(' + x + 'px)'; } };

  /* l'écran ne s'éteint pas en course : on conduit à l'inclinaison ou à la manette sans toucher l'écran */
  let wake = null, wakeT = 0, wakeBusy = false;
  const wakeTick = (dt) => {
    wakeT -= dt || 0.016; if (wakeT > 0 || !navigator.wakeLock) return; wakeT = 2;
    const s = G.race.state, want = (Input.state.tilt === 'ok' || Input.state.pad) && s !== 'menu' && !G.paused && document.visibilityState === 'visible';
    if (want && !wake && !wakeBusy) { wakeBusy = true; navigator.wakeLock.request('screen').then((w) => { wake = w; wakeBusy = false; w.addEventListener('release', () => { if (wake === w) wake = null; }); }, () => { wakeBusy = false; wakeT = 30; }); }
    else if (!want && wake) wake.release().catch(() => {});
  };

  /* accueil : bouton plein écran en haut à droite */
  const title = $('title');
  if (title) {
    const b = document.createElement('div'); b.id = 'tFs'; b.className = 'tbb'; b.setAttribute('role', 'button'); b.setAttribute('aria-label', T('Plein écran')); b.innerHTML = ICON.fs;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); G.toggleFullscreen(); });
    title.appendChild(b);
  }
  /* pause : bouton plein écran, et « touche l'écran » au lieu de « P » sur téléphone */
  const pb = document.querySelector('#pause .pbtns');
  if (pb) {
    const b = document.createElement('div'); b.className = 'btn alt'; b.id = 'btnPauseFs'; b.setAttribute('role', 'button'); b.textContent = T('PLEIN ÉCRAN');
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); G.toggleFullscreen(); });
    pb.appendChild(b);
    /* replacer la voiture (touche R au clavier) : avant, aucun moyen au doigt de se sortir d'un tonneau ou d'un mur */
    const r = document.createElement('div'); r.className = 'btn alt'; r.id = 'btnPauseReset'; r.setAttribute('role', 'button'); r.textContent = T('REPLACER LA VOITURE');
    r.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); G.setPause(false); G.replacePlayer(); });
    pb.insertBefore(r, $('btnPauseSet') || null);
  }
  const syncFs = () => {
    const show = fsOk() && !appMode();
    fsb.style.display = show ? '' : 'none'; const t = $('tFs'); if (t) t.style.display = show ? '' : 'none'; const p = $('btnPauseFs'); if (p) p.style.display = show ? '' : 'none';
    for (const k of bar.children) k.setAttribute('aria-label', T(k.dataset.lab));
    onFs();
  };
  syncFs();
  const sp = G.setPause; G.setPause = function (p) {
    sp.call(this, p); document.body.classList.toggle('paused', !!p); if (p && wake) wake.release().catch(() => {});
    if (p) { const rb = $('btnPauseReset'), pl = this.player; if (rb) rb.style.display = this.race.state === 'green' && pl && !pl.out && !pl.finished && !pl.pit ? '' : 'none';
      const s = document.querySelector('#pause > small'); if (s) s.textContent = T(Input.state.touch ? 'Touche l\'écran pour reprendre' : 'P ou toucher l\'écran pour reprendre'); syncFs(); }
  };

  /* témoin DRS : à côté du compteur (à droite, ou à gauche si le compteur a été déplacé à droite de l'écran) ;
     sur téléphone, la batterie de la Formule électrique et les points de drift s'y rangent aussi (avant : en haut au milieu, sous la radio),
     et le bouton ATTAQUE se place au-dessus de la pédale GAZ, à côté de STANDS, sous le pouce droit */
  const sb = $('spdBox'), side = document.createElement('div'); side.id = 'spdSide';
  if (sb) { sb.appendChild(side); const drs = $('drsTag'); if (drs) side.appendChild(drs); }
  const drsSide = () => { if (!sb) return; const r = sb.getBoundingClientRect(); side.classList.toggle('drsl', r.left + r.width / 2 > innerWidth * 0.6); };
  window.addEventListener('resize', () => setTimeout(drsSide, 60));
  const fe = $('feHud'), dh = $('driftHud'), atk = fe && fe.querySelector('button'), pz = $('pedalRow');          // ATTAQUE : au-dessus de la pédale GAZ (place libre, sous le pouce droit)
  const sideSync = () => {
    const touch = document.body.classList.contains('touch');
    for (const el of [fe, dh]) if (el && el.parentNode !== side) side.appendChild(el);          // batterie et points de drift : toujours avec les instruments
    Lay.dock(G);
    if (atk && pz) {
      if (touch && atk.parentNode !== pz) { atk.classList.add('pedal'); atk.id = 'btnAtk'; pz.appendChild(atk); }
      else if (!touch && atk.parentNode === pz) { atk.classList.remove('pedal'); fe.appendChild(atk); }
      if (atk.parentNode === pz) atk.hidden = !!fe.hidden || fe.classList.contains('hyb');          // le mode attaque n'existe qu'en Formule électrique (avant : un bouton sans effet en Grand Prix)
    }
  };

  /* Hyper / Hyper Max sur téléphone : prévenir une fois */
  let lastQ = null;
  const aq = G.applyQuality; G.applyQuality = function () {
    const q = this.profile.opt.quality | 0;
    if (lastQ != null && q !== lastQ && q >= 6 && Gfx.touch() && !(this.root.meta && this.root.meta.hyperWarn)) {
      this.toast(T('Sur téléphone, Hyper et Hyper Max font chauffer et vident la batterie plus vite. Si ça saccade, reviens à Haut.'), 5200);
      if (this.root.meta) { this.root.meta.hyperWarn = 1; this.persist(); }
    }
    lastQ = q; return aq.apply(this, arguments);
  };

  /* téléphone : les commentateurs se rangent sous la radio (avant : deux messages sur deux lignes se chevauchaient) */
  const BASE = 'calc(max(6px, env(safe-area-inset-top)) + 48px)';
  let stackT = 0;
  const stack = () => {
    const ra = $('radio'), ca = $('cast'); if (!ra || !ca) return;
    if (!document.body.classList.contains('touch') || ca.classList.contains('lfree') || ra.classList.contains('lfree')) { if (ca._stk) { ca.style.top = ''; ca._stk = 0; } return; }
    const top = ra.classList.contains('on') ? Math.round(ra.getBoundingClientRect().bottom + 6) + 'px' : BASE;
    if (ca._stk !== top) { ca.style.top = top; ca._stk = top; }
  };
  G.phoneHudTick = function (dt) { stackT -= dt || 0.016; if (stackT <= 0) { stackT = 0.2; stack(); sideSync(); } tiltTick(); wakeTick(dt); };          // R7 : appelé par Game.updateHud

  /* résultats et grille de départ ouverts : la course est finie ou pas commencée, on range les commandes et la radio */
  const resSync = () => document.body.classList.toggle('resopen', ['results', 'qres'].some((id) => { const e = $(id); return e && e.classList.contains('on'); }));
  for (const id of ['results', 'qres']) { const e = $(id); if (e) new MutationObserver(resSync).observe(e, { attributes: true, attributeFilter: ['class'] }); }

  const ao = G.applyOptions; G.applyOptions = function () { const r = ao.apply(this, arguments); syncFs(); return r; };
  G.phoneStart = function () { setTimeout(drsSide, 50); };          // R7 : appelé par Game.startRace
}
