'use strict';
/* =====================================================================
   PERSONNAGES : un seul squelette pour les mécaniciens des stands, les garagistes et les commissaires
   ---------------------------------------------------------------------
   Avant, trois dessins séparés : mécaniciens en 4 blocs (buste, tête ronde, jambes et bras raides), garagistes en 5 blocs,
   commissaires en 2 boîtes (un corps et une tête carrée), soit 11 appels de dessin pour des silhouettes de pantins.
   Maintenant : bassin, buste aux épaules plus larges que la taille, cou et tête, casque à visière ou casquette, bras en deux
   parties (coude) avec gants, jambes en deux parties (genou) avec chaussures. Les genoux et les coudes se plient d'eux-mêmes
   selon l'angle de la cuisse et du bras : la marche, la course, l'appui à genoux et le port d'une pièce ont l'air naturels.
   Finitions, lot 6 : membres ronds, tenue de deux couleurs, gants et chaussures ; de près, un second dessin plus fin avec un visage.
   Tous les personnages partagent 9 maillages (18 quand la caméra est tout près), placés à la suite :
   commissaires, puis garagistes, puis équipes des stands (on ne dessine que jusqu'au dernier personnage visible).
   ===================================================================== */
const Fig = (() => {
  const RANGES = { marshal: [0, 48], garage: [48, 160], pit: [208, CFG.race.maxCars * 8] };
  const N = RANGES.pit[0] + RANGES.pit[1];
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color(), colA = new THREE.Color();
  /* géométrie d'une pièce : chaque triangle a une teinte (gris, ou [r, g, b]) et une matière aPt : 0 = couleur principale de la tenue,
     1 = seconde couleur de l'équipe, 2 = couleur propre (gants, chaussures, visière), la même pour tous */
  const rgb3 = (k) => (typeof k === 'number' ? [k, k, k] : k);
  function paint(g0, f) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), m = new Float32Array(n);
    for (let i = 0; i < n; i += 3) {
      const r = f((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3), k = rgb3(r[0]);
      for (let j = i; j < i + 3; j++) { c.set(k, j * 3); m[j] = r[1]; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aPt', new THREE.BufferAttribute(m, 1)); return g;
  }
  const SIZE = { position: 3, normal: 3, color: 3, aPt: 1 };
  function merge(gs) {          // petites géométries non indexées mises bout à bout
    const n = gs.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
    for (const a in SIZE) { const arr = new Float32Array(n * SIZE[a]); let o = 0; for (const g of gs) { arr.set(g.attributes[a].array, o); o += g.attributes[a].array.length; } out.setAttribute(a, new THREE.BufferAttribute(arr, SIZE[a])); }
    return out;
  }
  /* tube : anneaux ovales [hauteur, demi-largeur, demi-profondeur, décalage en z], du haut vers le bas, à n côtés, aux normales lisses */
  function tube(S, n, f) {
    const p = [], ix = [];
    S.forEach(([y, a, b, z]) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * Math.PI * 2; p.push(Math.sin(t) * a, y, Math.cos(t) * (b == null ? a : b) + (z || 0)); } });
    for (let j = 0; j + 1 < S.length; j++) for (let i = 0; i < n; i++) { const q = j * n + i, r = j * n + (i + 1) % n; ix.push(q, q + n, r, r, q + n, r + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return paint(g, f);
  }
  const box = (w, h, d, x, y, z, k, m) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), () => [k, m == null ? 2 : m]);
  const ball = (r, u, v, sx, sy, sz, x, y, z, f) => paint(new THREE.SphereGeometry(r, u, v).scale(sx, sy, sz).translate(x, y, z), f);
  const BLACK = 0.035, HAIR = [0.05, 0.035, 0.025], WHITE = 0.85, VISOR = [0.02, 0.03, 0.05];
  /* les pièces, en deux finesses. lo : de loin (370 triangles par personnage, moins qu'avant). fin : de près (visage, casque audio, poches,
     bandes de couleur, genouillères, semelles). Mêmes articulations, donc mêmes gestes */
  function parts(fin, headset) {
    const n = fin ? 16 : 8, m = fin ? 10 : 5, P = {};
    const suit = (x, y) => (y > 0.555 ? [0.05, 2] : y > 0.41 ? [1, 1] : fin && Math.abs(x) > 0.165 ? [1, 1] : [1, 0]);
    P.torso = [tube(fin ? [[0.6, 0.066, 0.064], [0.56, 0.1, 0.078], [0.51, 0.18, 0.103], [0.42, 0.212, 0.126], [0.3, 0.2, 0.13, 0.004], [0.14, 0.172, 0.12, 0.002], [-0.02, 0.17, 0.115]] : [[0.6, 0.07, 0.066], [0.5, 0.185, 0.105], [0.4, 0.212, 0.128], [-0.02, 0.17, 0.115]], n, suit)];
    if (fin) P.torso.push(box(0.012, 0.36, 0.01, 0, 0.2, 0.127, 0.05), box(0.075, 0.11, 0.035, -0.1, 0.03, -0.125, BLACK), box(0.006, 0.12, 0.006, -0.125, 0.14, -0.13, BLACK));          // fermeture, radio à la ceinture (les marques : patchGeo)
    P.pelvis = [tube(fin ? [[0.12, 0.172, 0.118], [0.075, 0.176, 0.122], [0.04, 0.168, 0.118], [-0.05, 0.176, 0.124], [-0.12, 0.13, 0.1], [-0.15, 0.03, 0.03]] : [[0.12, 0.172, 0.118], [0.05, 0.174, 0.12], [-0.13, 0.13, 0.1]], fin ? n : 6, (x, y) => (y > 0.07 ? [BLACK, 2] : [1, 0]))];
    if (fin) P.pelvis.push(box(0.045, 0.036, 0.012, 0, 0.097, 0.12, 0.6));          // boucle
    const face = (x, y, z) => (z < -0.02 && y > 0.15 || y > 0.265 ? [HAIR, 2] : [1, 0]);
    P.head = [tube([[0.12, 0.05, 0.052], [-0.04, 0.056, 0.058]], fin ? 10 : 5, () => [0.92, 0]), fin ? ball(0.105, 18, 14, 0.88, 1.16, 1, 0, 0.19, 0.008, face) : ball(0.108, 7, 5, 0.9, 1.12, 1, 0, 0.19, 0.008, face)];
    if (fin) {
      P.head.push(ball(0.018, 8, 6, 0.85, 1.3, 1, 0, 0.172, 0.112, () => [1.04, 0]), box(0.044, 0.007, 0.012, 0, 0.128, 0.098, [0.32, 0.12, 0.1]));
      for (const s of [1, -1]) P.head.push(ball(0.0115, 8, 6, 1.25, 0.85, 0.7, s * 0.036, 0.204, 0.0975, () => [0.9, 2]), ball(0.0062, 6, 5, 1, 1, 0.7, s * 0.036, 0.204, 0.1045, () => [0.02, 2]), box(0.034, 0.007, 0.01, s * 0.037, 0.225, 0.097, HAIR), ball(0.024, 8, 6, 0.45, 1, 0.75, s * 0.093, 0.185, 0, () => [0.95, 0]));
    }
    /* casque intégral : coque, bande de la seconde couleur, visière sombre */
    const sph = (r, u, v, a0, al, t0, tl) => new THREE.SphereGeometry(r, u, v, a0, al, t0, tl), H0 = Math.PI / 2;
    P.helm = fin ? [paint(sph(0.146, 20, 11, 0, Math.PI * 2, 0, Math.PI * 0.7).scale(0.96, 1.04, 1.08).translate(0, 0.178, -0.004), (x, y, z) => [1, Math.abs(x) < 0.03 && y > 0.2 ? 1 : 0]), paint(sph(0.149, 12, 3, H0 - 1.05, 2.1, Math.PI * 0.37, Math.PI * 0.17).scale(0.96, 1.04, 1.09).translate(0, 0.178, -0.004), () => [VISOR, 2])]
      : [paint(sph(0.146, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.68).scale(0.96, 1.04, 1.08).translate(0, 0.178, -0.004), () => [1, 0]), paint(sph(0.153, 4, 1, H0 - 1, 2, Math.PI * 0.36, Math.PI * 0.18).scale(0.96, 1.04, 1.08).translate(0, 0.178, -0.002), () => [VISOR, 2])];
    P.cap = fin ? [paint(sph(0.114, 18, 7, 0, Math.PI * 2, 0, 1.45).scale(0.93, 1.05, 1.06).translate(0, 0.216, 0), () => [1, 0]), paint(new THREE.CylinderGeometry(0.086, 0.09, 0.012, 16, 1, false, -Math.PI / 2, Math.PI).scale(0.95, 1, 1.2).rotateX(0.14).translate(0, 0.228, 0.085), () => [0.85, 0]), box(0.05, 0.03, 0.008, 0, 0.272, 0.1, WHITE)]
      : [paint(sph(0.12, 7, 2, 0, Math.PI * 2, 0, 1.45).scale(0.93, 1.05, 1.06).translate(0, 0.212, 0), () => [1, 0]), box(0.16, 0.014, 0.12, 0, 0.225, 0.13, 0.85, 0)];
    if (fin && headset) { for (const s of [1, -1]) P.cap.push(paint(new THREE.CylinderGeometry(0.036, 0.04, 0.032, 12).rotateZ(Math.PI / 2).translate(s * 0.106, 0.185, 0), () => [0.06, 2])); P.cap.push(paint(new THREE.TorusGeometry(0.118, 0.008, 5, 14, Math.PI).translate(0, 0.21, -0.01), () => [0.06, 2]), box(0.006, 0.006, 0.09, 0.098, 0.145, 0.05, 0.06)); }          // casque audio et son micro
    P.uArm = [tube(fin ? [[0.068, 0.002], [0.06, 0.03], [0.045, 0.056], [0, 0.071], [-0.07, 0.065], [-0.13, 0.06], [-0.17, 0.058], [-0.3, 0.05], [-0.335, 0.03]] : [[0.055, 0.04], [0, 0.072], [-0.32, 0.05]], m, (x, y) => (fin ? (y > -0.05 || (y < -0.12 && y > -0.17) ? [1, 1] : [1, 0]) : y > -0.02 ? [1, 1] : [1, 0]))];
    P.fArm = [tube(fin ? [[0.035, 0.028], [0.01, 0.049], [-0.07, 0.052], [-0.225, 0.039], [-0.235, 0.045], [-0.28, 0.043], [-0.3, 0.035, 0.025], [-0.345, 0.045, 0.026], [-0.385, 0.041, 0.022], [-0.42, 0.018, 0.012]] : [[0.02, 0.05], [-0.24, 0.042]], m, (x, y) => (y < -0.226 ? [0.05, 2] : [1, 0]))];
    P.fArm.push(fin ? box(0.02, 0.07, 0.022, 0, -0.33, 0.034, 0.05) : box(0.08, 0.15, 0.06, 0, -0.32, 0.005, 0.05));
    P.thigh = [tube(fin ? [[0.05, 0.05], [0.01, 0.088], [-0.1, 0.092], [-0.3, 0.072], [-0.4, 0.064], [-0.46, 0.04]] : [[0.03, 0.088], [-0.44, 0.064]], m, (x, y, z) => (fin && Math.abs(x) > 0.045 && Math.abs(z) < 0.04 ? [1, 1] : [1, 0]))];
    P.shin = [tube(fin ? [[0.04, 0.036], [0.015, 0.061], [-0.06, 0.066], [-0.1, 0.066], [-0.31, 0.049], [-0.35, 0.052]] : [[0.02, 0.063], [-0.36, 0.05]], m, (x, y, z) => (fin && y > -0.09 && z > 0.02 ? [0.07, 2] : [1, 0]))];
    if (fin) P.shin.push(paint(sph(0.055, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(0.95, 1.1, 2.4).translate(0, -0.402, 0.045), () => [0.05, 2]), tube([[-0.3, 0.054], [-0.4, 0.056]], 10, () => [0.05, 2]), box(0.104, 0.028, 0.272, 0, -0.426, 0.045, 0.3)); else P.shin.push(box(0.11, 0.09, 0.26, 0, -0.395, 0.045, 0.05));
    const out = {}; for (const k in P) out[k] = merge(P[k]); return out;
  }
  /* roue portée aux stands (axe x, rayon 0,33) : flancs arrondis, bande de la couleur de la gomme (couleur de l'instance), jante à dix branches, écrou */
  function wheelGeo() {
    const S = [[0.1, 0.2], [0.13, 0.222], [0.131, 0.245], [0.131, 0.268], [0.125, 0.306], [0.1, 0.33], [-0.1, 0.33], [-0.125, 0.306], [-0.131, 0.268], [-0.131, 0.245], [-0.13, 0.222], [-0.1, 0.2]], g = [];
    g.push(tube(S, 18, (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); return Math.abs(y) > 0.128 && r > 0.243 && r < 0.268 && Math.abs(Math.sin(a)) > 0.3 ? [1, 0] : [0.012, 2]; }));
    g.push(tube([[0.105, 0.206], [0.1, 0.19], [-0.1, 0.19], [-0.105, 0.206]], 18, () => [0.3, 2]), paint(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18), () => [0.02, 2]));
    for (let i = 0; i < 5; i++) g.push(paint(new THREE.BoxGeometry(0.39, 0.17, 0.034).rotateY(i * Math.PI / 5), () => [0.45, 2]));
    g.push(paint(new THREE.CylinderGeometry(0.034, 0.034, 0.21, 6), () => [[0.62, 0.42, 0.08], 2]));
    return merge(g).rotateZ(Math.PI / 2);
  }
  /* pistolet pneumatique : douille vers +z (bout à 0,215), poignée sous le corps ; mêmes cotes que celui du garage (06f-garage.js) */
  function gunGeo() {
    const c = (r, r2, h, y, z, k, tilt) => paint(new THREE.CylinderGeometry(r2, r, h, 8).rotateX(Math.PI / 2 + (tilt || 0)).translate(0, y, z), () => [k, 2]);
    return merge([c(0.044, 0.042, 0.18, 0, 0, [0.6, 0.07, 0.08]), c(0.036, 0.024, 0.05, 0, 0.11, 0.55), c(0.02, 0.02, 0.09, 0, 0.17, 0.7), box(0.036, 0.15, 0.048, 0, -0.1, -0.026, 0.035), box(0.02, 0.04, 0.02, 0, -0.185, -0.036, [0.7, 0.5, 0.15])]);
  }
  /* cric rouleur, vu de profil : châssis bas, quatre roulettes, bras de levage et sa coupelle (vers +z) */
  function jackGeo() {
    const w = (x, z, r) => paint(new THREE.CylinderGeometry(r, r, 0.04, 8).rotateZ(Math.PI / 2).translate(x, r, z), () => [0.02, 2]), R = [0.55, 0.06, 0.07];
    return merge([box(0.05, 0.09, 0.8, 0.13, 0.09, 0, R), box(0.05, 0.09, 0.8, -0.13, 0.09, 0, R), box(0.3, 0.05, 0.2, 0, 0.1, -0.3, R), paint(new THREE.BoxGeometry(0.1, 0.05, 0.5).rotateX(-0.12).translate(0, 0.12, 0.12), () => [0.5, 2]), paint(new THREE.CylinderGeometry(0.06, 0.05, 0.03, 10).translate(0, 0.165, 0.34), () => [0.04, 2]), w(0.18, 0.34, 0.055), w(-0.18, 0.34, 0.055), w(0.18, -0.32, 0.04), w(-0.18, -0.32, 0.04)]);
  }
  /* logos de la combinaison (04a-marques.js) : un sur le dos, un sur la poitrine, courbés comme le buste ; la case de la marque dépend du personnage */
  let PATCH = null;
  function patches(n) {
    if (!PATCH) {
      const p = [], t = [], ix = [], nr = [], r = Marques.uv(0, true), add = (w, y, h, sg) => { const S = 6, b = p.length / 3; for (let j = 0; j < 2; j++) for (let i = 0; i <= S; i++) { const k = i / S, x = (k - 0.5) * w * sg, z = sg * (0.142 * Math.sqrt(1 - (x / 0.235) ** 2)); p.push(x, y + (j - 0.5) * h, z); nr.push(x * 3, 0, sg); t.push(lerp(r[0], r[2], k), j ? r[3] : r[1]); } for (let i = 0; i < S; i++) ix.push(b + i, b + i + 1, b + i + S + 1, b + i + 1, b + i + S + 2, b + i + S + 1); };
      add(0.29, 0.335, 0.097, -1); add(0.2, 0.365, 0.067, 1); const g = PATCH = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix);
      PATCH.mat = new THREE.MeshLambertMaterial({ map: Marques.tex(), transparent: true, alphaTest: 0.3 });
      PATCH.mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aBr;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv += aBr;'); }; PATCH.mat.customProgramCacheKey = () => 'marques-tenues';
    }
    const g = PATCH.clone(), im = new THREE.InstancedMesh(g, PATCH.mat, n); g.setAttribute('aBr', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); im.frustumCulled = false; im.count = 0; for (let i = 0; i < n; i++) im.setMatrixAt(i, ZERO); return im;
  }
  const GEO = {}, geos = (fin, hs) => { const k = (fin ? 1 : 0) + (hs ? 2 : 0); return GEO[k] || (GEO[k] = parts(fin, hs)); };
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPt; attribute vec3 aAcc;').replace('#include <color_vertex>', '#include <color_vertex>\nif (aPt > 1.5) vColor.rgb = color; else if (aPt > 0.5) vColor.rgb = color * aAcc;'); };
  mat.customProgramCacheKey = () => 'personnages';
  const mk = (geo, n) => {          // géométrie clonée : la seconde couleur (aAcc) appartient à la réserve
    const g = geo.clone(), im = new THREE.InstancedMesh(g, mat, n); g.setAttribute('aAcc', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); im.frustumCulled = false;
    for (let i = 0; i < n; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, col.setRGB(1, 1, 1)); } im.count = 0; return im;
  };
  const mB = new THREE.Matrix4(), mP = new THREE.Matrix4(), mT = new THREE.Matrix4(), mX = new THREE.Matrix4(), mO = new THREE.Matrix4(), mS = new THREE.Matrix4();
  const mI = new THREE.Matrix4(), vS = new THREE.Vector3(), vH = new THREE.Vector3(), vD = new THREE.Vector3(), vZ = new THREE.Vector3(), vE = new THREE.Vector3(), vX = new THREE.Vector3(), vY = new THREE.Vector3(), vF = new THREE.Vector3();
  /* hauteur du bassin pour que le pied ou le genou le plus bas touche le sol (plant) ; avant : à genoux, un pied était 17 cm sous la piste */
  function plant(o) { let h = 0; for (let s = 0; s < 2; s++) { const l = (s ? o.lR : o.lL) || 0, k = s ? o.kR : o.kL, kn = k != null ? k : l < 0 ? -l : 0.08 + l * 0.9, y = 0.42 * Math.cos(l); h = Math.max(h, y + 0.065, y + 0.44 * Math.cos(l + kn) + (Math.sin(l + kn) > 0 ? 0.16 : -0.08) * Math.sin(l + kn)); } return h; }
  /* un genou au sol, l'autre pied à plat ; k : de debout (0) à genoux (1) */
  function kneel(o, k) { o.lL = -1.5 * k; o.kL = 1.5 * k; o.lR = 0.3 * k; o.kR = 1.5 * k; o.plant = true; return o; }
  const SKIN = [0xe8c4a0, 0xc99a74, 0x9b6b48, 0xf0d2b6, 0x7a5236];
  /* finitions 6 : une « réserve » de personnages = ses 9 maillages ; celle de la piste (N places) et d'autres, petites, pour d'autres scènes
     (le garage de l'écurie à l'accueil, 15zl-accueil.js) : un maillage ne peut être que dans une seule scène */
  function pool(N, fin, headset) {
  const PG = geos(fin, headset), pelvis = mk(PG.pelvis, N), torso = mk(PG.torso, N), head = mk(PG.head, N), helm = mk(PG.helm, N), cap = mk(PG.cap, N), uArm = mk(PG.uArm, N * 2), fArm = mk(PG.fArm, N * 2), thigh = mk(PG.thigh, N * 2), shin = mk(PG.shin, N * 2);
  const logo = fin ? patches(N) : null, U0 = logo && Marques.uv(0, true), ALL = [pelvis, torso, head, helm, cap, uArm, fArm, thigh, shin].concat(logo || []), K2 = new Set([uArm, fArm, thigh, shin]);
  const acc = (im, i) => im.geometry.attributes.aAcc.setXYZ(i, colA.r, colA.g, colA.b);
  const on = new Uint8Array(N); let dirty = true, top = 0;
  /* o : { x, y, z, yaw, hip (hauteur du bassin), lean (buste penché en avant), lL, lR (cuisses : + vers l'arrière), kL, kR (genoux, sinon automatiques),
          aL, aR (bras : − vers l'avant), eL, eR (coudes), out (bras écartés), look (tête), turn (tête, de côté), suit, acc (seconde couleur), br (marque sur la tenue, 04a-marques.js), pants, helm (couleur, ou −1 : casquette, −2 : rien), skin } */
  function set(i, o) {
    if (i < 0 || i >= N) return;
    on[i] = 1; dirty = true; if (o.plant) o.hip = plant(o);
    mB.makeRotationY(o.yaw || 0).setPosition(o.x, (o.y || 0) + (o.hip == null ? 0.86 : o.hip), o.z);
    const suit = o.suit != null ? o.suit : 0x3b6fd8, pants = o.pants != null ? o.pants : suit, hk = o.helm == null ? 0xf2f4f7 : o.helm;
    colA.setHex(o.acc != null ? o.acc : 0x1b2130); acc(pelvis, i); acc(torso, i); acc(helm, i); for (let s = 0; s < 2; s++) { acc(uArm, i * 2 + s); acc(thigh, i * 2 + s); }
    pelvis.setMatrixAt(i, mB); pelvis.setColorAt(i, col.setHex(pants));
    mT.multiplyMatrices(mB, mX.makeRotationX(o.lean || 0)).multiply(mX.makeTranslation(0, 0.1, 0)); torso.setMatrixAt(i, mT); torso.setColorAt(i, col.setHex(suit));
    if (logo) { if (o.br >= 0) { const u = Marques.uv(o.br, true); logo.geometry.attributes.aBr.setXY(i, u[0] - U0[0], u[1] - U0[1]); logo.setMatrixAt(i, mT); } else logo.setMatrixAt(i, ZERO); }
    mO.multiplyMatrices(mT, mX.makeTranslation(0, 0.58, 0)).multiply(mX.makeRotationX((o.look || 0) - (o.lean || 0) * 0.6)); if (o.turn) mO.multiply(mX.makeRotationY(o.turn)); head.setMatrixAt(i, mO); head.setColorAt(i, col.setHex(o.skin != null ? o.skin : SKIN[i % SKIN.length]));
    if (hk >= 0) { helm.setMatrixAt(i, mO); helm.setColorAt(i, col.setHex(hk)); cap.setMatrixAt(i, ZERO); }
    else if (hk === -1) { cap.setMatrixAt(i, mO); cap.setColorAt(i, col.setHex(o.capCol != null ? o.capCol : suit)); helm.setMatrixAt(i, ZERO); }
    else { helm.setMatrixAt(i, ZERO); cap.setMatrixAt(i, ZERO); }
    const out = o.out || 0.08;
    mI.copy(mT).invert();
    for (let s = 0; s < 2; s++) {
      const sg = s ? -1 : 1, H = s ? o.hR : o.hL, a = (s ? o.aR : o.aL) || 0, e = s ? o.eR : o.eL, l = (s ? o.lR : o.lL) || 0, k = s ? o.kR : o.kL, j = i * 2 + s;
      mO.multiplyMatrices(mT, mX.makeTranslation(sg * 0.232, 0.505, 0)).multiply(mX.makeRotationZ(sg * out)).multiply(mX.makeRotationX(a)); uArm.setMatrixAt(j, mO); uArm.setColorAt(j, col.setHex(suit));
      if (H) reach(sg, H, j, suit); else {
      const el = e != null ? e : 0.22 + Math.max(0, -a - 0.4) * 0.35 + Math.max(0, a) * 0.25;          // coude : un peu plié, davantage quand le bras travaille devant
      mS.multiplyMatrices(mO, mX.makeTranslation(0, -0.3, 0)).multiply(mX.makeRotationX(-el)); fArm.setMatrixAt(j, mS); fArm.setColorAt(j, col.setHex(suit));
      }
      mO.multiplyMatrices(mB, mX.makeTranslation(sg * 0.095, 0, 0)).multiply(mX.makeRotationX(l)); thigh.setMatrixAt(j, mO); thigh.setColorAt(j, col.setHex(pants));
      const kn = k != null ? k : l < 0 ? -l : 0.08 + l * 0.9;          // genou : tibia vertical quand la cuisse est devant (à genoux, pas en avant), plié quand elle est derrière
      mS.multiplyMatrices(mO, mX.makeTranslation(0, -0.42, 0)).multiply(mX.makeRotationX(kn)); shin.setMatrixAt(j, mS); shin.setColorAt(j, col.setHex(pants));
    }
  }
  /* la main va où est l'objet : H, point du monde ; l'épaule et le coude suivent (repère du buste, bras 0,30 m, avant-bras et main 0,36 m) */
  function reach(sg, H, j, suit) {
    vS.set(sg * 0.232, 0.505, 0); vH.set(H[0], H[1], H[2]).applyMatrix4(mI).sub(vS); let d = vH.length(); if (d > 0.655) { vH.multiplyScalar(0.655 / d); d = 0.655; } d = Math.max(d, 0.08); vD.copy(vH).normalize();
    const a = clamp((0.09 - 0.1296 + d * d) / (2 * d), -0.3, 0.3), h = Math.sqrt(Math.max(0, 0.09 - a * a)); vZ.set(sg * 0.55, -0.75, -0.5).addScaledVector(vD, -vD.dot(vZ)).normalize(); vE.copy(vD).multiplyScalar(a).addScaledVector(vZ, h);
    bone(vS, vE, mO); mO.premultiply(mT); uArm.setMatrixAt(j, mO); uArm.setColorAt(j, col.setHex(suit)); vE.add(vS); vH.add(vS).sub(vE); bone(vE, vH, mS); mS.premultiply(mT); fArm.setMatrixAt(j, mS); fArm.setColorAt(j, col.setHex(suit));
  }
  /* os accroché en a, couché le long de v (son axe −y), le coude vers l'arrière */
  function bone(a, v, out) { vY.copy(v).normalize().negate(); vX.crossVectors(vY, vZ).negate(); if (vX.lengthSq() < 1e-6) vX.set(1, 0, 0); vX.normalize(); vF.crossVectors(vX, vY); return out.makeBasis(vX, vY, vF).setPosition(a); }
  function off(i) {
    if (i < 0 || i >= N || !on[i]) return; on[i] = 0; dirty = true;
    for (const im of ALL) if (K2.has(im)) { im.setMatrixAt(i * 2, ZERO); im.setMatrixAt(i * 2 + 1, ZERO); } else im.setMatrixAt(i, ZERO);
  }
  function flush() {
    if (!dirty) return; dirty = false;
    let t = N; while (t > 0 && !on[t - 1]) t--; top = t;
    for (const im of ALL) { im.count = K2.has(im) ? top * 2 : top; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; (im.geometry.attributes.aAcc || im.geometry.attributes.aBr).needsUpdate = true; }
  }
  /* centre de la main s (0 gauche, 1 droite) du personnage i : pour lui mettre un objet dans les mains */
  function hand(i, s, out) { fArm.getMatrixAt(i * 2 + s, mS); return out.set(0, -0.36, 0.01).applyMatrix4(mS); }
  function at(i, out) { pelvis.getMatrixAt(i, out); return out; }
  /* point le plus bas des genoux et des chaussures (bancs d'essai) */
  function low(i) { let y = 9; for (let s = 0; s < 2; s++) { shin.getMatrixAt(i * 2 + s, mS); for (const [a, b] of [[-0.06, 0], [-0.44, -0.08], [-0.44, 0.16]]) y = Math.min(y, vS.set(0, a, b).applyMatrix4(mS).y); } return y; }
  function add(scene) { for (const im of ALL) if (!im.parent) scene.add(im); }
  return { N, set, off, flush, add, hand, at, low, get top() { return top; }, meshes: ALL };
  }
  /* marche ou course : cuisses et bras en opposition (genoux et coudes suivent d'eux-mêmes), léger balancement du bassin */
  function gait(ph, amp) { const s = Math.sin(ph); return { lL: s * amp, lR: -s * amp, aL: -s * amp * 0.85, aR: s * amp * 0.85, bob: Math.abs(Math.cos(ph)) * 0.035 * Math.min(1, amp * 1.6) }; }
  /* les personnages de la piste : la réserve de loin, et une petite réserve détaillée pour ceux qui sont tout près de la caméra (dès Haut).
     Un personnage passe de l'une à l'autre quand il est posé : à 17 m il devient détaillé, à 20 m il redevient simple */
  const main = pool(N), FN = 18, fine = pool(FN, true, true), slot = new Int8Array(N).fill(-1), used = new Int16Array(FN).fill(-1);
  for (const im of fine.meshes) im.castShadow = true;
  const free = (i) => { const k = slot[i]; if (k >= 0) { fine.off(k); used[k] = -1; slot[i] = -1; } };
  function set(i, o) {
    if (i < 0 || i >= N) return;
    const G = typeof Game !== 'undefined' ? Game : null, c = G && G.camera && G.sceneryLevel() >= 2 ? G.camera.position : null;
    const d = c ? (c.x - o.x) ** 2 + (c.z - o.z) ** 2 + (c.y - (o.y || 0)) ** 2 : 1e9; let k = slot[i];
    if (d < 400 && Proches.prend(i, o.plant ? Object.assign(o, { hip: plant(o) }) : o, d)) { free(i); main.off(i); return; }          // de tout près : le vrai corps (06l-proches.js)
    if (d >= 400 && Proches.has(i)) Proches.off(i);          // la caméra a changé de place d'un coup : le corps est rendu (avant : il restait figé là-bas, et la réserve se vidait)
    if (d > (k >= 0 ? 400 : 289) || o.simple) { free(i); k = -1; } else if (k < 0 && (k = used.indexOf(-1)) >= 0) { used[k] = i; slot[i] = k; main.off(i); }
    if (k >= 0) fine.set(k, o.skin != null ? o : Object.assign(FO, o, { skin: SKIN[i % SKIN.length] })); else main.set(i, o);
  }
  const FO = {};
  const off = (i) => { if (i >= 0 && i < N) { free(i); main.off(i); Proches.off(i); } }, vrai = (i) => Proches.has(i);
  return { RANGES, N, set, off, gait, flush() { main.flush(); fine.flush(); }, add(sc) { main.add(sc); fine.add(sc); Proches.add(sc); }, get top() { return main.top; }, meshes: main.meshes, fine,
    low: (i) => (vrai(i) ? Proches.low(i) : slot[i] >= 0 ? fine.low(slot[i]) : main.low(i)), hand: (i, s, out) => (vrai(i) ? Proches.hand(i, s, out) : slot[i] >= 0 ? fine.hand(slot[i], s, out) : main.hand(i, s, out)),
    at: (i, out) => (vrai(i) ? Proches.at(i, out) : slot[i] >= 0 ? fine.at(slot[i], out) : main.at(i, out)), pool, wheelGeo, gunGeo, jackGeo, kneel, mat, SKIN, forme: { paint, merge, tube, box } };          // forme : pour dessiner d'autres objets dans la même matière (15zzha-grille.js)
})();
