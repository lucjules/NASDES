'use strict';
/* =====================================================================
   OMBRES PLUS ÉCONOMES (niveaux Haut, Hyper et Hyper Max).
   - Une voiture loin de la caméra ne passe plus dans la carte des ombres : elle reçoit l'ombre douce posée au sol des petits niveaux.
     À cette distance, les deux se confondent ; chaque voiture coûtait autant de triangles dans la carte des ombres qu'à l'écran.
     Distance : 45 m en Haut, 60 m en Hyper, 90 m en Hyper Max (un peu moins sur téléphone). Le joueur garde toujours la vraie ombre.
   - En Hyper, la foule 3D ne projette plus d'ombre (sous les toits des tribunes, elle ne se voyait presque pas) ; Hyper Max la garde.
   - Mode photo : toutes les vraies ombres reviennent.
   Et VOITURES LOINTAINES (FarBody, plus bas) : au-delà de 40 m, une voiture est dessinée avec sa carrosserie allégée.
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

/* voitures lointaines (niveaux Moyen et plus) : au-delà de 40 m (22 m en Moyen, 50 m en Haut, 70 m en Hyper Max ; plus loin avec un téléobjectif), la carrosserie
   complète (jusqu'à 25 000 triangles) laisse la place à la même en deux fois moins fin, ou trois. Les voitures de même livrée partagent
   cette forme. Les roues tournent et braquent comme sur la vraie (même squelette, 15zb-vehicules.js) ; les salissures suivent. Gardent
   leur carrosserie : le joueur, une voiture personnalisée, et une voiture vraiment abîmée (pièce perdue, tôle enfoncée) */
const FarBody = (() => {
  const DIST = [0, 22, 50, 40, 70], GAP = 4, DMG = 12;          // GAP : marge pour ne pas alterner à la limite ; DMG : dégâts à partir desquels la tôle se voit enfoncée de loin
  const shapes = new Map();
  let st = new WeakMap(), budget = 0;
  /* carrosserie allégée, partagée. Construite comme rebuildCar (05c-bodies.js), sans toucher aux repères notés pour les vraies */
  function shape(car, lod) {
    const lk = teamLook(car), key = [car.kind, car.color, car.accent, car.mdl | 0, car.comp, lod, lk.pat, lk.rim].join('|'); let S = shapes.get(key); if (S) return S;
    if (budget <= 0 || car.vide) return null; budget--;
    const lv = CarLOD.lv, W = WHEEL_LOG, H = HEAD_LOG, P = WIPE_LOG, C = CABIN_LOG; let g, wheels;
    CarLOD.lv = lod; WHEEL_LOG = [];
    try {
      CarFinish.begin(car.kind, car.comp); try { g = buildBody(car.kind, car.color, car.accent, car.mdl ? Object.assign(lk, { mdl: car.mdl }) : lk); } finally { CarFinish.end(); }
      CarFinish.prep(g); wheels = WHEEL_LOG;
    } finally { CarLOD.lv = lv; WHEEL_LOG = W; HEAD_LOG = H; WIPE_LOG = P; CABIN_LOG = C; }
    const t = WheelRig.tag({ geo: g, wheels });
    if (t) WheelRig.skin(g, t.wi);
    S = { g, bones: t ? t.W.length : 0 }; shapes.set(key, S); return S;
  }
  function drop(car) {
    const F = st.get(car); if (!F) return; st.delete(car);
    for (const m of [F.still, F.roll]) if (m) car.pivot.remove(m);
    if (F.own) { for (const k of Object.keys(F.g.attributes)) if (k !== 'color') F.g.deleteAttribute(k); F.g.dispose(); }          // seules les couleurs sont à elle : le reste sert encore aux autres
  }
  function make(car, S) {
    const F = { S, g: S.g, of: car.geo, comp: car.comp, own: false, dirt: 0, still: new THREE.Mesh(S.g, car.bodyMesh.material), roll: null, sk: null };
    F.still.visible = false; car.pivot.add(F.still); st.set(car, F); return F;
  }
  /* salissures : même calcul que wearUpdate (15l-ambiance.js) ; la voiture prend alors ses propres couleurs, par paliers */
  function soil(car, F) {
    const d = car.dirtAp || 0; if (Math.abs(d - F.dirt) < 0.1) return; F.dirt = d;
    const b = F.S.g.attributes;
    if (!F.own) {
      const g = new THREE.BufferGeometry(); for (const k in b) if (k !== 'color') g.setAttribute(k, b[k]); g.setAttribute('color', b.color.clone()); g.boundingSphere = F.S.g.boundingSphere;
      F.own = true; F.g = g; F.still.geometry = g; if (F.roll) F.roll.geometry = g;
    }
    const mud = Amb.mud(), A = F.g.attributes.color.array, B = b.color.array, P = b.position.array;
    for (let i = 0; i < A.length; i += 3) { const w = clamp(1.05 - (P[i + 1] - 0.1) / 0.85, 0.12, 1) * d; for (let k = 0; k < 3; k++) A[i + k] = B[i + k] + (mud[k] - B[i + k]) * w; }
    F.g.attributes.color.needsUpdate = true;
  }
  function show(car, F, cam2) {
    const R = car.wRig, rolls = !!R && R.bones.length === F.S.bones + 1 && cam2 < WheelRig.NEAR * WheelRig.NEAR;
    if (rolls && (!F.roll || F.sk !== R.mesh.skeleton)) {
      if (F.roll) car.pivot.remove(F.roll);
      F.roll = new THREE.SkinnedMesh(F.g, car.bodyMesh.material); F.roll.bind(R.mesh.skeleton, new THREE.Matrix4()); F.sk = R.mesh.skeleton; car.pivot.add(F.roll);
    }
    if (F.roll) F.roll.visible = rolls; F.still.visible = !rolls;
    const m = rolls ? F.roll : F.still; m.material = car.bodyMesh.material; m.castShadow = car.bodyMesh.castShadow; m.receiveShadow = car.bodyMesh.receiveShadow;
    car.bodyMesh.visible = false; if (R) R.mesh.visible = false; if (car.glassMesh) car.glassMesh.visible = false;
    F.on = true;
  }
  function hide(car, F, cam2) {
    if (!F.on) return; F.on = false; F.still.visible = false; if (F.roll) F.roll.visible = false;
    const R = car.wRig, near = !!R && cam2 < WheelRig.NEAR * WheelRig.NEAR; if (R) R.mesh.visible = near; car.bodyMesh.visible = !near; if (car.glassMesh) car.glassMesh.visible = true;
  }
  function apply(G, cam) {
    const lv = CarLOD.lv, on = lv >= 1 && !(typeof Photo !== 'undefined' && Photo.on) && !(typeof Duo !== 'undefined' && Duo.on);
    const zoom = Math.max(1, 0.625 / Math.tan(Math.max(1, cam.fov) * Math.PI / 360)), lim = DIST[Math.min(4, lv)] * (Gfx.touch() ? 0.8 : 1) * zoom;
    budget = 1;          // une forme neuve par image au plus : pas d'à-coup sur la grille
    for (const c of G.cars) {
      if (c.absent || !c.pivot || !c.geo) continue;
      let F = st.get(c); if (F && (F.of !== c.geo || F.comp !== c.comp)) { hide(c, F, 0); drop(c); F = null; }
      const d2 = (c.x - cam.position.x) ** 2 + (c.z - cam.position.z) ** 2, r = lim - (F && F.on ? GAP : 0);
      const far = on && c !== G.player && !c.livery && !c.gone && !c.lost && !(c.dmg > DMG) && d2 > r * r;
      if (!far) { if (F) hide(c, F, d2); continue; }
      if (!F) { const S = shape(c, lv >= 3 ? 2 : 1); if (!S) continue; F = make(c, S); }
      soil(c, F); show(c, F, d2);
    }
  }
  /* derrière l'écran de chargement : les formes de la grille, 5 à 15 ms chacune (sinon une par image, en course) */
  function warm(G) { if (CarLOD.lv < 1) return; for (const c of G.cars) if (!c.absent && c !== G.player && !c.livery && c.geo) { budget = 1; shape(c, CarLOD.lv >= 3 ? 2 : 1); } }
  /* nouvelle course : tout est rendu, les formes utiles sont refaites */
  function reset(G) { for (const c of G.cars || []) { const F = st.get(c); if (F) { hide(c, F, 0); drop(c); } } st = new WeakMap(); for (const S of shapes.values()) S.g.dispose(); shapes.clear(); }
  return { apply, warm, reset, get count() { return shapes.size; }, of: (c) => { const F = st.get(c); return !!(F && F.on); } };
})();

{
  /* avant chaque image (en mode photo, toutes les ombres : la position de la caméra n'entre pas en compte) */
  const ren = Game.render;
  Game.render = function () {
    if (!(this.careersOpen || this.settingsOpen || this.quickOpen)) { try { ShadowLod.apply(this, this.camera); } catch (e) { if (!ShadowLod._err) { ShadowLod._err = 1; console.warn(e); } } }
    return ren.apply(this, arguments);
  };
}
