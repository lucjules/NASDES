'use strict';
/* =====================================================================
   9o. PERFORMANCES (OVALIA 3 · lot 1) : le jeu rame en course → Auto descend d'un niveau (sinon on le propose une fois) ;
   économie de batterie : résolution réduite dans les menus (en plus de la limite d'images/s de la boucle).
   ===================================================================== */
Object.assign(Game, {
  perfWatch() {
    if (/[?&]fixedres=1/.test(location.search) || !this.race || this.race.state !== 'green' || this.paused || (typeof Duo !== 'undefined' && Duo.on)) { this._slow = 0; return; }
    const P = this.perf, cap = this.frameCap(), low = this.fps < Math.min(34, (cap || 60) * 0.7) && (!P.adaptive || P.ratio <= P.min + 0.01);
    this._slow = low ? (this._slow || 0) + 1 : 0;
    if (this._slow < 6) return; this._slow = 0;                  // ~9 s de suite sous 34 images/s
    const o = Save.opt, lv = Gfx.level(o); if (lv <= 1) return;
    if (!o.quality) { o.autoLv = lv - 1; this.persist(); this.applyOptions(); this.toast(T('Le jeu rame : niveau graphique Auto abaissé à {l}', { l: T(GFX_NAMES[lv - 1]) }), 3200); }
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
