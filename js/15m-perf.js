'use strict';
/* =====================================================================
   9o. PERFORMANCES (OVALIA 3 · lot 1) : le jeu rame en course → Auto descend d'un niveau (sinon on le propose une fois) ;
   économie de batterie : résolution réduite dans les menus (en plus de la limite d'images/s de la boucle).
   ===================================================================== */
/* cadence des images. La limite (30 ou 60 images/s) se fait en gardant une image de l'écran sur n, toujours le même n : le mouvement reste
   régulier. Avant, on attendait un temps fixe : un écran à 75 Hz limité à 60 tombait à 37 images/s, et la résolution automatique visait
   toujours 60, donc avec une limite à 30 elle descendait au minimum et l'image devenait floue. */
const Pace = (() => {
  const N = 32, D = new Float32Array(N); let i = 0, prev = 0, scr = 0, k = 0;          // scr : durée d'une image de l'écran (ms), la plus courte vue
  const every = (cap) => (scr ? Math.max(1, Math.floor(1000 / cap / scr + 0.34)) : 0);
  function go(now, last, cap) {
    D[i++ % N] = now - prev; prev = now;
    if (i % N === 0) { const q = Array.from(D).sort((a, b) => a - b)[N >> 2]; if (q > 2 && (!scr || q < scr)) scr = q; }          // quart le plus court : une machine qui rame saute des images, mais pas toutes
    if (!cap) return true;
    if (now - last < 1000 / cap - 3 && (!scr || ++k < every(cap))) return false;
    k = 0; return true;
  }
  /* images/s attendues : 60, ou moins si la limite ou l'écran (50 Hz) l'imposent */
  function target(cap) { const hz = scr ? 1000 / scr : 60, s = hz > 45 && hz < 60 ? hz : 60; return cap ? Math.min(s, scr ? hz / every(cap) : cap) : s; }
  function reset() { i = 0; scr = 0; k = 0; }          // écran changé (fenêtre glissée sur un autre moniteur) et bancs
  return { go, target, reset, get screen() { return scr; } };
})();
Object.assign(Game, {
  perfWatch() {
    if (/[?&]fixedres=1/.test(location.search) || !this.race || this.race.state !== 'green' || this.paused || (typeof Duo !== 'undefined' && Duo.on)) { this._slow = 0; return; }
    const P = this.perf, want = Pace.target(this.frameCap()), auto = !Save.opt.quality;
    /* Auto : fluide d'abord, puis le plus beau possible. Sous 85 % des images attendues (51 sur 60) alors que la résolution a déjà baissé d'un quart, on perd
       un niveau. Avant, il fallait tomber sous 34 images/s et au plus flou : Auto pouvait rester toute une course à 40. Niveau choisi à la main : seulement un conseil */
    const low = auto ? this.fps < want * 0.85 && (!P.adaptive || P.ratio <= Math.max(P.min, P.max * 0.75) + 0.01) : this.fps < Math.min(34, want * 0.7);
    this._slow = low ? (this._slow || 0) + 1 : 0;
    /* audit 6 : Auto remonte d'un niveau après ~1 min fluide (images/s au plafond, résolution au maximum), jusqu'au niveau du test de performance ;
       s'il faut redescendre peu après une remontée, on ne remonte plus pendant la session (pas de va-et-vient) */
    { const o = Save.opt, ok = !o.quality && !this._noRaise && this.fps >= want * 0.93 && (!P.adaptive || P.ratio >= P.max - 0.01);
      this._fast = ok ? (this._fast || 0) + 1 : 0;
      if (this._fast >= 40) { this._fast = 0; const lv = Gfx.level(o), top = o.autoTop || lv; if (lv < top) { o.autoLv = lv + 1; this._raisedAt = this.time; this.persist(); this.applyOptions(); this.toast(T('Le jeu est fluide : niveau graphique Auto remonté à {l}', { l: T(GFX_NAMES[lv + 1]) }), 3200); } } }
    if (this._slow < 6) return; this._slow = 0;                  // ~9 s de suite
    const o = Save.opt, lv = Gfx.level(o); if (lv <= 1) return;
    if (!o.quality) { if (!o.autoTop) o.autoTop = lv; if (this._raisedAt != null && this.time - this._raisedAt < 120) this._noRaise = true; this._fast = 0; o.autoLv = lv - 1; this.persist(); this.applyOptions(); this.toast(T('Le jeu rame : niveau graphique Auto abaissé à {l}', { l: T(GFX_NAMES[lv - 1]) }), 3200); }
    else if (!this._slowTold) { this._slowTold = true; this.toast(T('Le jeu rame : essaie un niveau graphique plus bas (Réglages)'), 3500); }
  }
});
{
  const ad = Game.adapt; Game.adapt = function (raw) {
    ad.call(this, raw);
    const R = this.renderer; if (!R || !this.race) return;
    const menu = this.race.state === 'menu' || this.overlayOpen(), want = Save.opt.battery && menu ? Math.min(this.perf.ratio, 0.6) : this.perf.ratio;
    if (Math.abs(R.getPixelRatio() - want) > 1e-3) R.setPixelRatio(want);
  };
}
