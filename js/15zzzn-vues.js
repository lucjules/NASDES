'use strict';
/* =====================================================================
   RÉGLER LES VUES (docs/CAMERAS.md)
   Avant : quatre vraies vues, aucune à sa main. Ici, chaque vue a ses cinq réglages (champ, distance, hauteur, angle, secousses), et le résultat
   se voit tout de suite sur la course en pause. Réglages → Pilotage → « Régler les vues ». Gardé dans Save.opt.views, lu par ChaseCam.regl.
   ===================================================================== */
const Vues = (() => {
  const G = Game, P = [
    ['Champ de vision', 'serré', 'large'], ['Distance', 'près', 'loin'], ['Hauteur', 'bas', 'haut'], ['Angle', 'vers le sol', 'vers le ciel'], ['Secousses', 'aucune', 'fortes']];
  let on = false, el = null, mode0 = 0, t0 = 0;
  const get = () => ChaseCam.regl(ChaseCam.mode);
  function build() {
    el = document.createElement('div'); el.id = 'camset'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'csT'); document.body.appendChild(el);
    el.addEventListener('pointerdown', (e) => { const b = e.target.closest ? e.target.closest('[data-cs]') : null; if (!b) return; e.preventDefault(); e.stopPropagation(); act(b.dataset.cs); });
    el.addEventListener('input', (e) => { const i = e.target.dataset && e.target.dataset.i; if (i != null) set(+i, +e.target.value); });
  }
  function render() {
    const v = get(), n = ChaseCam.modes[ChaseCam.mode].name;
    el.innerHTML = '<h2 id="csT">' + T('RÉGLER LES VUES') + '</h2><div class="csv"><div class="btn sm alt" data-cs="prev" role="button" aria-label="' + T('Vue précédente') + '">◀</div><b>' + T(n) + '</b><div class="btn sm alt" data-cs="next" role="button" aria-label="' + T('Vue suivante') + '">▶</div></div>' +
      P.map((p, i) => '<label class="csr"><span><b>' + T(p[0]) + '</b><em id="csv' + i + '">' + txt(v[i]) + '</em></span><input type="range" min="-5" max="5" step="1" value="' + v[i] + '" data-i="' + i + '" aria-label="' + T(p[0]) + '"><small><i>' + T(p[1]) + '</i><i>' + T(p[2]) + '</i></small></label>').join('') +
      '<div class="csb"><div class="btn sm alt" data-cs="zero" role="button">' + T('VUE D\'ORIGINE') + '</div><div class="btn sm" data-cs="close" data-nav="back" role="button">' + T('OK') + '</div></div>';
  }
  const txt = (x) => (x > 0 ? '+' + x : x < 0 ? '−' + -x : '0');
  function set(i, x) {
    const V = Save.opt.views || (Save.opt.views = []), m = ChaseCam.mode; while (V.length <= m) V.push(null);
    const v = (V[m] || [0, 0, 0, 0, 0]).slice(); v[i] = clamp(Math.round(x), -5, 5); V[m] = v.some((k) => k) ? v : null; const e = $('csv' + i); if (e) e.textContent = txt(v[i]);
  }
  function act(a) {
    if (a === 'close') { close(); return; }
    if (a === 'zero') { if (Save.opt.views) Save.opt.views[ChaseCam.mode] = null; } else { ChaseCam.next(a === 'prev' ? -1 : 1); ChaseCam.snap(); }
    render();
  }
  function open() {
    if (on || G.race.state === 'menu' || !G.paused || Duo.on || Replay.on.v) return false;
    if (!el) build(); on = true; mode0 = ChaseCam.mode; t0 = performance.now(); document.body.classList.add('camset'); el.classList.add('on'); render(); return true;
  }
  function close() {
    if (!on) return; on = false; document.body.classList.remove('camset'); el.classList.remove('on');
    if (ChaseCam.mode !== mode0) { Save.opt.cam = ChaseCam.mode; G.profile.opt.cam = ChaseCam.mode; } G.persist();
    const e = document.querySelector('#pzMain .btn'); if (e && (Nav.dev === 'kb' || Nav.dev === 'pad')) Nav.focus(e);
  }
  /* appelé à chaque image dessinée (Game.render) : la course est arrêtée, la caméra seule bouge */
  function frame() { if (!on) return; if (!G.paused || G.race.state === 'menu') { close(); return; } const t = performance.now(), dt = clamp((t - t0) / 1000, 0.001, 0.1); t0 = t; ChaseCam.update(G.player, dt, G.camera); }
  return { open, close, frame, set, act, get on() { return on; } };
})();

Object.assign(I18N.en, {
  'Poursuite proche': 'Close chase', 'Poursuite loin': 'Far chase', 'Nez': 'Nose', 'Embarquée': 'Onboard', 'Embarquée décalée': 'Offset onboard', 'Regarder derrière': 'Look behind',
  'Auto : visible quand la caméra est sur la voiture · touche M': 'Auto: shown when the camera is on the car · M key',
  'RÉGLER LES VUES': 'ADJUST THE VIEWS', 'Régler les vues': 'Adjust the views', 'Champ, distance, hauteur, angle et secousses de chaque caméra, avec le résultat sous les yeux': 'Field of view, distance, height, angle and shake of each camera, with the result in front of you',
  'Champ, distance, hauteur, angle et secousses : ouvre ce réglage en pause, pendant une course, pour voir le résultat': 'Field of view, distance, height, angle and shake: open this while paused in a race to see the result',
  'Vue précédente': 'Previous view', 'Vue suivante': 'Next view', 'Champ de vision': 'Field of view', 'serré': 'narrow', 'large': 'wide', 'Distance': 'Distance', 'près': 'near', 'loin': 'far', 'Hauteur': 'Height', 'bas': 'low', 'haut': 'high',
  'Angle': 'Angle', 'vers le sol': 'down', 'vers le ciel': 'up', 'Secousses': 'Shake', 'aucune': 'none', 'fortes': 'strong', 'VUE D\'ORIGINE': 'ORIGINAL VIEW'
});
