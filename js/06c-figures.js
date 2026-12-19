'use strict';
/* =====================================================================
   PERSONNAGES : un seul squelette pour les mécaniciens des stands, les garagistes et les commissaires
   ---------------------------------------------------------------------
   Avant, trois dessins séparés : mécaniciens en 4 blocs (buste, tête ronde, jambes et bras raides), garagistes en 5 blocs,
   commissaires en 2 boîtes (un corps et une tête carrée), soit 11 appels de dessin pour des silhouettes de pantins.
   Maintenant : bassin, buste aux épaules plus larges que la taille, cou et tête, casque à visière ou casquette, bras en deux
   parties (coude) avec gants, jambes en deux parties (genou) avec chaussures. Les genoux et les coudes se plient d'eux-mêmes
   selon l'angle de la cuisse et du bras : la marche, la course, l'appui à genoux et le port d'une pièce ont l'air naturels.
   Tous les personnages partagent 9 maillages (9 appels de dessin, contre 11 avant), placés à la suite :
   commissaires, puis garagistes, puis équipes des stands (on ne dessine que jusqu'au dernier personnage visible).
   ===================================================================== */
const Fig = (() => {
  const RANGES = { marshal: [0, 48], garage: [48, 160], pit: [208, CFG.race.maxCars * 8] };
  const N = RANGES.pit[0] + RANGES.pit[1];
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color();
  /* géométrie d'une pièce, avec couleurs par sommet : 1 = couleur de la tenue (multipliée par la couleur de l'instance), plus sombre = gants, semelles, visière */
  function paint(g, f) {
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  }
  function merge(list) {          // petites géométries non indexées mises bout à bout (position, normale, couleur)
    const gs = list.map((g) => (g.index ? g.toNonIndexed() : g)), n = gs.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
    for (const a of ['position', 'normal', 'color']) { const arr = new Float32Array(n * 3); let o = 0; for (const g of gs) { arr.set(g.attributes[a].array, o); o += g.attributes[a].array.length; } out.setAttribute(a, new THREE.BufferAttribute(arr, 3)); }
    return out;
  }
  const box = (w, h, d, x, y, z, k) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), () => k);
  /* buste : plus large aux épaules qu'à la taille, légèrement bombé devant */
  const torsoG = (() => { const g = new THREE.BoxGeometry(0.44, 0.56, 0.25, 1, 2, 1).translate(0, 0.28, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 0.78 + 0.22 * (y / 0.56); p.setX(i, p.getX(i) * k); if (p.getZ(i) > 0 && y > 0.2 && y < 0.5) p.setZ(i, p.getZ(i) * 1.12); } g.computeVertexNormals(); return merge([paint(g, (x, y) => (y > 0.5 ? 0.9 : 1)), box(0.18, 0.06, 0.2, 0, 0.58, 0, 0.85)]); })();          // col
  const pelvisG = merge([box(0.36, 0.2, 0.23, 0, -0.02, 0, 1), box(0.37, 0.05, 0.24, 0, 0.09, 0, 0.45)]);          // bassin et ceinture
  const headG = merge([paint(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 6).translate(0, 0.04, 0), () => 1), paint(new THREE.SphereGeometry(0.115, 8, 6).scale(0.92, 1.05, 1).translate(0, 0.19, 0.01), () => 1)]);
  /* casque (visière sombre devant) ; une casquette s'obtient en l'aplatissant (voir hat) */
  const helmG = paint(new THREE.SphereGeometry(0.142, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1, 1.02, 1.1).translate(0, 0.17, -0.012), (x, y, z) => (z > 0.07 && y < 0.25 && y > 0.12 ? 0.12 : 1));
  const capG = merge([paint(new THREE.SphereGeometry(0.125, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.45).translate(0, 0.205, 0), () => 1), box(0.17, 0.018, 0.12, 0, 0.215, 0.13, 1)]);
  const uArmG = box(0.11, 0.3, 0.12, 0, -0.15, 0, 1);
  const fArmG = merge([box(0.1, 0.27, 0.1, 0, -0.135, 0, 1), box(0.085, 0.1, 0.075, 0, -0.32, 0.01, 0.28)]);          // avant-bras et gant
  const thighG = box(0.155, 0.42, 0.17, 0, -0.21, 0, 1);
  const shinG = merge([box(0.13, 0.36, 0.14, 0, -0.18, 0, 1), box(0.13, 0.08, 0.27, 0, -0.4, 0.05, 0.16)]);          // tibia et chaussure
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  const mk = (geo, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; for (let i = 0; i < n; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, col.setRGB(1, 1, 1)); } im.count = 0; return im; };
  const mB = new THREE.Matrix4(), mP = new THREE.Matrix4(), mT = new THREE.Matrix4(), mX = new THREE.Matrix4(), mO = new THREE.Matrix4(), mS = new THREE.Matrix4();
  const SKIN = [0xe8c4a0, 0xc99a74, 0x9b6b48, 0xf0d2b6, 0x7a5236];
  /* finitions 6 : une « réserve » de personnages = ses 9 maillages ; celle de la piste (N places) et d'autres, petites, pour d'autres scènes
     (le garage de l'écurie à l'accueil, 15zl-accueil.js) : un maillage ne peut être que dans une seule scène */
  function pool(N) {
  const pelvis = mk(pelvisG, N), torso = mk(torsoG, N), head = mk(headG, N), helm = mk(helmG, N), cap = mk(capG, N), uArm = mk(uArmG, N * 2), fArm = mk(fArmG, N * 2), thigh = mk(thighG, N * 2), shin = mk(shinG, N * 2);
  const ALL = [pelvis, torso, head, helm, cap, uArm, fArm, thigh, shin], K2 = new Set([uArm, fArm, thigh, shin]);
  const on = new Uint8Array(N); let dirty = true, top = 0;
  /* o : { x, y, z, yaw, hip (hauteur du bassin), lean (buste penché en avant), lL, lR (cuisses : + vers l'arrière), kL, kR (genoux, sinon automatiques),
          aL, aR (bras : − vers l'avant), eL, eR (coudes), out (bras écartés), look (tête), suit, pants, helm (couleur, ou −1 : casquette, −2 : rien), skin } */
  function set(i, o) {
    if (i < 0 || i >= N) return;
    on[i] = 1; dirty = true;
    mB.makeRotationY(o.yaw || 0).setPosition(o.x, (o.y || 0) + (o.hip == null ? 0.86 : o.hip), o.z);
    const suit = o.suit != null ? o.suit : 0x3b6fd8, pants = o.pants != null ? o.pants : suit, hk = o.helm == null ? 0xf2f4f7 : o.helm;
    pelvis.setMatrixAt(i, mB); pelvis.setColorAt(i, col.setHex(pants));
    mT.multiplyMatrices(mB, mX.makeRotationX(o.lean || 0)).multiply(mX.makeTranslation(0, 0.1, 0)); torso.setMatrixAt(i, mT); torso.setColorAt(i, col.setHex(suit));
    mO.multiplyMatrices(mT, mX.makeTranslation(0, 0.58, 0)).multiply(mX.makeRotationX((o.look || 0) - (o.lean || 0) * 0.6)); head.setMatrixAt(i, mO); head.setColorAt(i, col.setHex(o.skin != null ? o.skin : SKIN[i % SKIN.length]));
    if (hk >= 0) { helm.setMatrixAt(i, mO); helm.setColorAt(i, col.setHex(hk)); cap.setMatrixAt(i, ZERO); }
    else if (hk === -1) { cap.setMatrixAt(i, mO); cap.setColorAt(i, col.setHex(o.capCol != null ? o.capCol : suit)); helm.setMatrixAt(i, ZERO); }
    else { helm.setMatrixAt(i, ZERO); cap.setMatrixAt(i, ZERO); }
    const out = o.out || 0.08;
    for (let s = 0; s < 2; s++) {
      const sg = s ? -1 : 1, a = (s ? o.aR : o.aL) || 0, e = s ? o.eR : o.eL, l = (s ? o.lR : o.lL) || 0, k = s ? o.kR : o.kL, j = i * 2 + s;
      mO.multiplyMatrices(mT, mX.makeTranslation(sg * 0.255, 0.52, 0)).multiply(mX.makeRotationZ(sg * out)).multiply(mX.makeRotationX(a)); uArm.setMatrixAt(j, mO); uArm.setColorAt(j, col.setHex(suit));
      const el = e != null ? e : 0.22 + Math.max(0, -a - 0.4) * 0.35 + Math.max(0, a) * 0.25;          // coude : un peu plié, davantage quand le bras travaille devant
      mS.multiplyMatrices(mO, mX.makeTranslation(0, -0.3, 0)).multiply(mX.makeRotationX(-el)); fArm.setMatrixAt(j, mS); fArm.setColorAt(j, col.setHex(suit));
      mO.multiplyMatrices(mB, mX.makeTranslation(sg * 0.095, 0, 0)).multiply(mX.makeRotationX(l)); thigh.setMatrixAt(j, mO); thigh.setColorAt(j, col.setHex(pants));
      const kn = k != null ? k : l < 0 ? -l : 0.08 + l * 0.9;          // genou : tibia vertical quand la cuisse est devant (à genoux, pas en avant), plié quand elle est derrière
      mS.multiplyMatrices(mO, mX.makeTranslation(0, -0.42, 0)).multiply(mX.makeRotationX(kn)); shin.setMatrixAt(j, mS); shin.setColorAt(j, col.setHex(pants));
    }
  }
  function off(i) {
    if (i < 0 || i >= N || !on[i]) return; on[i] = 0; dirty = true;
    for (const im of ALL) if (K2.has(im)) { im.setMatrixAt(i * 2, ZERO); im.setMatrixAt(i * 2 + 1, ZERO); } else im.setMatrixAt(i, ZERO);
  }
  function flush() {
    if (!dirty) return; dirty = false;
    let t = N; while (t > 0 && !on[t - 1]) t--; top = t;
    for (const im of ALL) { im.count = K2.has(im) ? top * 2 : top; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }
  function add(scene) { for (const im of ALL) if (!im.parent) scene.add(im); }
  return { set, off, flush, add, get top() { return top; }, meshes: ALL };
  }
  /* marche ou course : cuisses et bras en opposition (genoux et coudes suivent d'eux-mêmes), léger balancement du bassin */
  function gait(ph, amp) { const s = Math.sin(ph); return { lL: s * amp, lR: -s * amp, aL: -s * amp * 0.85, aR: s * amp * 0.85, bob: Math.abs(Math.cos(ph)) * 0.035 * Math.min(1, amp * 1.6) }; }
  const main = pool(N);
  return { RANGES, N, set: main.set, off: main.off, gait, flush: main.flush, add: main.add, get top() { return main.top; }, meshes: main.meshes, pool };
})();
