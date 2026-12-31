'use strict';
/* =====================================================================
   4d. NIVEAUX GRAPHIQUES (OVALIA 2 · lot 5) : Auto, Ultra bas, Bas, Moyen, Haut, Très haut, Hyper, Hyper Max.
   Auto prend le niveau choisi par le test de performance du premier lancement (et adapte la résolution).
   Sur écran tactile, Hyper et Hyper Max se choisissent à la main (Auto ne les propose pas) : sans suréchantillonnage, pour ne pas faire chauffer le téléphone.
   Les voitures ont plusieurs niveaux de détail (formes arrondies).
   ===================================================================== */
const GFX_NAMES = ['Auto', 'Ultra bas', 'Bas', 'Moyen', 'Haut', 'Très haut', 'Hyper', 'Hyper Max'];
/* ce que fait chaque niveau (1 à 7) : résolution maximale, effets (Look), détail du décor, détail des voitures ;
   aniso (refonte R15) : filtrage anisotrope des textures, borné par la carte graphique (avant : 4 à tous les niveaux) */
const GFX_LV = [null,
  { ratio: 0.5, look: 0, scen: -1, lod: 0, ultra: true, aniso: 1 },          // Ultra bas (OVALIA 3 ; finitions : « Raspberry Pi ») : demi-résolution, ni gradins, ni arbres, ni décor de lieu, 30 images par seconde
  { ratio: 0.8, look: 0, scen: 0, lod: 0, aniso: 2 },
  { ratio: 1.25, look: 1, scen: 1, lod: 1, aniso: 4 },
  { ratio: 1.25, look: 2, scen: 2, lod: 2, aniso: 8 },          // Haut : ombres et reflets ; même résolution que Moyen (finitions : marches régulières, tools/harness/niveaux.js)
  { ratio: 1.5, look: 2, scen: 3, lod: 3, sh: 3, aniso: 16 },          // Très haut (finitions) : Haut + décor dense, voitures plus rondes, ombres fines du décor ; pas encore d'effets d'image
  { ratio: 2, look: 3, scen: 3, lod: 3, aniso: 16 },
  { ratio: 2, look: 4, scen: 3, lod: 4, ss: 1.5, aniso: 16 }          // Hyper Max : suréchantillonnage (image ultra nette) ; voitures au niveau de détail 4 (carrosseries et roues plus rondes)
];
const CarLOD = { lv: 2, park: null,
  /* détail d'une voiture de la course (rebuildCar) : en Moyen et en Haut, celle du joueur, la plus grande à l'écran, est aussi fine qu'en Très haut (vitres
     transparentes, habitacle, joints) ; en Moyen, les autres sont au détail Haut de près et au détail Moyen de loin (FarBody, 15zzp-ombres.js). Avant : sur
     téléphone, toutes les voitures étaient des formes nues, sans joints ni jantes */
  of(car) { const l = this.lv; if (l < 1 || l > 2 || typeof Game === 'undefined' || !Game.cars) return l; return car === Game.player ? 3 : l < 2 && Game.cars.includes(car) ? 2 : l; } };          // park : voiture au garage (sans pilote ; off : numéro de la roue démontée, −1 : aucune), le temps d'une construction (Showroom)

const Gfx = (() => {
  /* refonte R0 : la requête « pointeur grossier » est lue une fois puis suivie par son événement `change`
     (avant : un appel à matchMedia par voiture et par image depuis Details.step, ~10 % du temps CPU d'une image) */
  let coarse = null;
  const coarseNow = () => {
    if (coarse === null) {
      coarse = false;
      try { if (window.matchMedia) { const q = matchMedia('(pointer: coarse)'); coarse = !!q.matches; const f = (e) => { coarse = !!e.matches; }; if (q.addEventListener) q.addEventListener('change', f); else if (q.addListener) q.addListener(f); } } catch (e) { coarse = false; }
    }
    return coarse;
  };
  const touch = () => { try { if (typeof Input !== 'undefined' && Input.state && Input.state.touch) return true; return coarseNow(); } catch (e) { return false; } };
  const maxLv = () => 7, autoMax = () => (touch() ? 4 : 7);          // audit 2 : Hyper et Hyper Max aussi sur téléphone (avant : masqués) ; Auto reste prudent
  /* niveau effectif 1..7 d'après les options (0 = Auto : le test de performance, sinon Haut sur ordinateur, Moyen sur tactile) */
  function level(opt) {
    const q = opt ? opt.quality | 0 : 0, auto = opt && opt.autoLv > 0 ? opt.autoLv : touch() ? 3 : 4;
    return clamp(q > 0 ? q : auto, 1, maxLv());
  }
  const conf = (opt) => GFX_LV[level(opt)];
  /* test de performance : on rend la scène plusieurs fois en attendant le GPU (lecture d'un pixel), au niveau Haut et en pleine résolution.
     Le temps médian d'une image donne le niveau proposé. Les seuils sont prudents : Hyper coûte bien plus que Haut.
     Appareil lent : la page est figée pendant le test, donc on s'arrête dès que la réponse est sûre (deux images de suite à plus de 150 ms,
     la première à part : elle compile les programmes ; une seule image lente ne suffit pas). Avant : 14 images dans tous les cas, 7 s sans carte graphique. */
  function bench(G) {
    const R = G.renderer, gl = R.getContext(), px = new Uint8Array(4), times = []; let n = 0, prev = 0;
    const old = { ratio: R.getPixelRatio(), look: Look.level };
    try {
      R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); Look.apply(G, 2);
      for (let i = 0; i < 14; i++) {
        const t0 = performance.now(); R.render(G.scene, G.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const d = performance.now() - t0; n++;
        if (i >= 3) times.push(d); if (d > 150 && prev > 150) { if (!times.length) times.push(d); break; } prev = i ? d : 0;
      }
    } catch (e) { return { lv: 3, ms: -1 }; }
    finally { R.setPixelRatio(old.ratio); if (old.look >= 0) Look.apply(G, old.look); }
    times.sort((a, b) => a - b); const ms = times[times.length >> 1];
    let lv = ms <= 4 ? 7 : ms <= 6 ? 6 : ms <= 9 ? 5 : ms <= 13 ? 4 : ms <= 24 ? 3 : ms <= 45 ? 2 : 1;          // finitions : Très haut entre Haut et Hyper
    return { lv: Math.min(lv, autoMax()), ms: Math.round(ms * 10) / 10, n };
  }
  /* même mesure, mais découpée entre les images : la page ne se fige plus pendant le test
     (premier lancement et Réglages). La version synchrone reste pour les bancs. */
  async function benchAsync(G) {
    const R = G.renderer, gl = R.getContext(), px = new Uint8Array(4), times = []; let n = 0, prev = 0;
    const old = { ratio: R.getPixelRatio(), look: Look.level };
    try {
      R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); Look.apply(G, 2);
      for (let i = 0; i < 14; i++) {
        const t0 = performance.now(); R.render(G.scene, G.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const d = performance.now() - t0; n++;
        if (i >= 3) times.push(d); if (d > 150 && prev > 150) { if (!times.length) times.push(d); break; } prev = i ? d : 0;
        await new Promise((r) => requestAnimationFrame(r));
      }
    } catch (e) { return { lv: 3, ms: -1 }; }
    finally { R.setPixelRatio(old.ratio); if (old.look >= 0) Look.apply(G, old.look); }
    times.sort((a, b) => a - b); const ms = times[times.length >> 1];
    let lv = ms <= 4 ? 7 : ms <= 6 ? 6 : ms <= 9 ? 5 : ms <= 13 ? 4 : ms <= 24 ? 3 : ms <= 45 ? 2 : 1;
    return { lv: Math.min(lv, autoMax()), ms: Math.round(ms * 10) / 10, n };
  }
  return { level, conf, maxLv, touch, bench, benchAsync };
})();

/* ---------- voitures arrondies : la boîte subdivisée est projetée sur une forme de « boîte à coins ronds » (superellipsoïde) ---------- */
const LOD_SEG = { body: [[4, 2, 8], [8, 4, 14], [10, 6, 20], [14, 8, 28], [18, 10, 36]], cab: [[3, 1, 4], [6, 3, 6], [8, 4, 8], [10, 6, 12], [14, 8, 16]], shell: [[3, 2, 6], [6, 4, 10], [8, 5, 14], [10, 6, 18], [14, 8, 24]] };          // niveau 4 : Hyper Max
function roundGeo(g, hx, hy, hz, r) {
  const p = g.attributes.position, n = [Math.max(2.2, 1.6 * hx / r), Math.max(2.2, 1.6 * hy / r), Math.max(2.2, 1.6 * hz / r)];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = [Math.abs(x) / hx, Math.abs(y) / hy, Math.abs(z) / hz];
    const f = (s) => Math.pow(s * a[0], n[0]) + Math.pow(s * a[1], n[1]) + Math.pow(s * a[2], n[2]) - 1;
    if (f(1) <= 0) continue;
    let lo = 0.4, hi = 1; for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
    const s = (lo + hi) / 2; p.setXYZ(i, x * s, y * s, z * s);
  }
  return g;
}
/* boîte de carrosserie au niveau de détail courant ; r = rayon des arrondis (m), 0 en Bas */
function lodBox(w, h, l, kind, r) {
  const L = CarLOD.lv, sg = LOD_SEG[kind || 'body'][L], g = new THREE.BoxGeometry(w, h, l, sg[0], sg[1], sg[2]);
  g.setAttribute('orig', g.attributes.position.clone());          // forme d'origine : sert au calcul des motifs de peinture
  return L > 0 && r > 0 ? roundGeo(g, w / 2, h / 2, l / 2, r * (L >= 2 ? 1 : 0.8)) : g;
}
/* roues : plus de pans quand le détail monte */
const WHEEL_LOD = [8, 10, 14, 20, 28].map((n) => new THREE.CylinderGeometry(0.33, 0.33, 0.34, n).rotateZ(Math.PI / 2));
const RIM_LOD = [6, 8, 12, 16, 24].map((n) => new THREE.CylinderGeometry(0.2, 0.2, 0.36, n).rotateZ(Math.PI / 2));
const wheelG = () => WHEEL_LOD[CarLOD.lv], rimG = () => RIM_LOD[CarLOD.lv];
