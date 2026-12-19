'use strict';
/* =====================================================================
   OMBRES PLUS ÉCONOMES (niveaux Haut, Hyper et Hyper Max).
   - Une voiture loin de la caméra ne passe plus dans la carte des ombres : elle reçoit l'ombre douce posée au sol des petits niveaux.
     À cette distance, les deux se confondent ; chaque voiture coûtait autant de triangles dans la carte des ombres qu'à l'écran.
     Distance : 45 m en Haut, 60 m en Hyper, 90 m en Hyper Max (un peu moins sur téléphone). Le joueur garde toujours la vraie ombre.
   - En Hyper, la foule 3D ne projette plus d'ombre (sous les toits des tribunes, elle ne se voyait presque pas) ; Hyper Max la garde.
   - Mode photo : toutes les vraies ombres reviennent.
   ===================================================================== */
const ShadowLod = (() => {
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  let was = false;
  function apply(G, cam) {
    const L = Look.level, on = L >= 2 && !(typeof Duo !== 'undefined' && Duo.on);
    if (!on) { was = false; return; }
    const full = typeof Photo !== 'undefined' && Photo.on;
    // foule : pas d'ombre en Hyper (Look 3), gardée en Hyper Max
    if (typeof CROWD_GRP !== 'undefined' && CROWD_GRP && CROWD_GRP.children.length) {
      const want = L >= 4 || (full && L >= 3), m0 = CROWD_GRP.children[0];
      if (m0.castShadow !== want) for (const o of CROWD_GRP.children) o.castShadow = want;
    }
    const F = (L >= 4 ? 90 : L >= 3 ? 60 : 45) * (Gfx.touch() ? 0.8 : 1), F2 = F * F, cx = cam.position.x, cz = cam.position.z, B = G.blobs;
    let far = 0;
    for (const c of G.cars) {
      if (c.gone || c.absent || c.idx < 0) continue;
      const cast = full || c === G.player || (c.x - cx) * (c.x - cx) + (c.z - cz) * (c.z - cz) < F2;
      if (c.bodyMesh.castShadow !== cast) c.bodyMesh.castShadow = cast;
      if (c.wRig && c.wRig.mesh.castShadow !== cast) c.wRig.mesh.castShadow = cast;
      if (cast) B.setMatrixAt(c.idx, ZERO); else far++;
    }
    B.visible = far > 0; B.instanceMatrix.needsUpdate = true; was = true;
  }
  return { apply, get active() { return was; } };
})();

{
  /* avant chaque image (en mode photo, toutes les ombres : la position de la caméra n'entre pas en compte) */
  const ren = Game.render;
  Game.render = function () {
    if (!(this.careersOpen || this.settingsOpen || this.quickOpen)) { try { ShadowLod.apply(this, this.camera); } catch (e) { if (!ShadowLod._err) { ShadowLod._err = 1; console.warn(e); } } }
    return ren.apply(this, arguments);
  };
}
