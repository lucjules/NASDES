'use strict';
/* =====================================================================
   ULTRA BAS : LE STRICT NÉCESSAIRE.
   Mesuré en rendu logiciel (image de 768 × 432, Grand Prix routier, 30 voitures), en temps de dessin d'une image :
   - ciel : une couleur unie (celle de l'horizon) au lieu de la grande sphère dessinée derrière tout : environ 40 % de moins ;
   - pas d'anticrénelage sur l'image (choisi au lancement du jeu, voir Game.init) : environ 25 % de moins ;
   - la nuit, plus de taches de lumière des projecteurs sur la piste ni de faisceaux des phares (des surfaces transparentes qui se
     superposent, environ 15 % de l'image) : une lumière constante les remplace. Les mâts et leurs lampes restent.
   Essayé sans effet : retirer la couleur des bâtiments (elle ne coûte rien), raccourcir la distance de vue (le brouillard cache
   déjà le lointain, presque aucun triangle en moins).
   Le mode photo garde le vrai ciel (jeu en pause : rien à économiser).
   ===================================================================== */
const UltraLow = (() => {
  const NIGHT_LIGHT = 0.6, LAMP = new THREE.Color(0xffe8c4), KEEP = new THREE.Color();          // lumière constante ajoutée la nuit (même unité que les ciels de CFG.career.skies), teintée comme les projecteurs
  let cloudsHid = false, warned = null;
  const on = (o) => !!(o && Gfx.conf(o).ultra);
  /* avant chaque image ; rend l'intensité de la lumière ambiante à remettre après l'image (ou null) */
  function before(G) {
    const u = on(G.profile && G.profile.opt) && !(typeof Photo !== 'undefined' && Photo.on) && !(typeof Duo !== 'undefined' && Duo.on);
    if (G.sky && G.sky.visible === u) G.sky.visible = !u;
    if (G.clouds) {
      if (u && G.clouds.visible) { G.clouds.visible = false; cloudsHid = true; }
      else if (!u && cloudsHid) { cloudsHid = false; G.clouds.visible = !(typeof R2 !== 'undefined' && R2.on(G)); }
    }
    Night.setLite(u);
    const L = G.look, nt = !L ? 0 : L.nt != null ? L.nt : L.night ? 1 : 0;
    if (!u || !(nt > 0) || !G.hemi) return null;
    const b = G.hemi.intensity; KEEP.copy(G.hemi.color); G.hemi.intensity = b + NIGHT_LIGHT * nt * LUX; G.hemi.color.lerp(LAMP, 0.5 * nt); return b;
  }
  /* l'anticrénelage ne change qu'au prochain lancement : on le dit une fois quand le niveau passe à Ultra bas ou le quitte */
  function check(G) {
    const R = G.renderer; if (!R || !R.getContextAttributes) return;
    const a = R.getContextAttributes(), want = !on(G.profile && G.profile.opt);
    if (!a || a.antialias === want) { warned = null; return; }
    if (warned === want) return; warned = want;
    if (G.race && G.toast && performance.now() > 8000) G.toast(T('Réglage graphique ajusté : il prendra effet au prochain lancement du jeu'), 2600);          // B10 : rien au premier lancement (test de performance automatique), vocabulaire simple ensuite
  }
  function after(G, b) { G.hemi.intensity = b; G.hemi.color.copy(KEEP); }
  return { on, before, after, check };
})();

{
  const ren = Game.render;
  Game.render = function () {
    let b = null;
    try { b = UltraLow.before(this); } catch (e) { if (!UltraLow._err) { UltraLow._err = 1; console.warn(e); } }
    try { return ren.apply(this, arguments); } finally { if (b != null) UltraLow.after(this, b); }
  };
  /* finitions (« Raspberry Pi ») : en Ultra bas, « Illimité » devient 30 images par seconde (une cadence régulière plutôt que des à-coups) ; 60 reste 60 si on le choisit */
  const fc = Game.frameCap;
  Game.frameCap = function () { const c = fc.apply(this, arguments), o = Save.opt; return c === 0 && o && (o.fpsCap == null || o.fpsCap === 2) && UltraLow.on(o) ? 30 : c; };
  const ao = Game.applyOptions;
  Game.applyOptions = function () { const r = ao.apply(this, arguments); try { UltraLow.check(this); } catch (e) { /* rien */ } return r; };
}

Object.assign(I18N.en, { 'Réglage graphique ajusté : il prendra effet au prochain lancement du jeu': 'Graphics setting adjusted: it will take effect next time the game starts' });
