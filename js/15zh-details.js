'use strict';
/* =====================================================================
   15zh. AUDIT JOUEUR 2 · DÉTAILS DES VOITURES EN HYPER MAX (toutes les silhouettes)
   Seulement en Hyper Max, et seulement pour les voitures à moins de 60 m de la caméra (35 m sur téléphone) :
   - roues : disque de frein percé, étrier peint (couleur d'accent de la voiture), écrou central ; les pièces des roues avant braquent,
     le disque et l'écrou tournent avec la roue (la bande ou le lettrage du pneu est dans la carrosserie, 05n-finition.js) ;
   - suspensions apparentes (triangles et biellette) sur les voitures à roues découvertes qui n'ont pas déjà les leurs, calculées d'après la carrosserie ;
   - sorties d'échappement (au même endroit que les flammes de 15zf-extras.js), crochets de remorquage rouges,
     antenne sur le toit des voitures fermées, diffuseur à ailettes (monoplaces, hypercars ; prototypes et GT ont le leur),
     feu de pluie rouge qui clignote sous la pluie (monoplaces).
   Les pièces sont calculées d'après la géométrie de chaque silhouette (pas de position écrite à la main par voiture),
   regroupées en 1 objet pour la caisse et 2 par roue, et refaites quand la carrosserie change.
   Rien sur une roue carénée (arrière de la Formule électrique) ni de frein derrière une jante pleine choisie par le joueur ;
   pas d'échappement en plus là où la voiture a déjà ses tuyaux (stock-cars).
   ===================================================================== */
const CarDetail = (() => {
  const NEAR = 60, NEAR_TOUCH = 35;          // téléphone : moins de voitures détaillées à la fois
  const OPEN = new Set(['fe', 'sprint', 'midget', 'smod']);          // roues découvertes : suspensions apparentes (Grand Prix, Formule régionale et Indy ont déjà les leurs dans la carrosserie : avant, deux jeux de bras se croisaient)
  const RAINL = new Set(['f1', 'fr', 'indy', 'fe']);                                     // feu de pluie
  const COMPRING = new Set(['f1', 'fr', 'indy', 'fe']);                                  // monoplaces : écrou central doré
  const DIFF = new Set(['f1', 'fr', 'indy', 'fe', 'hyper']);          // prototypes et GT ont déjà leur diffuseur (avant : deux jeux d'ailettes l'un dans l'autre)
  const ANT = new Set(['stock', 'late', 'gt', 'truck', 'rx', 'drift', 'derby', 'legends', 'mod']);
  const NOEXH = new Set(['fe', 'kart', 'mower']), REAR = new Set(['f1', 'fr', 'indy', 'hyper', 'proto']);
  const NOHOOK = new Set(['f1', 'fr', 'indy', 'fe', 'kart', 'mower', 'sprint', 'midget', 'smod', 'mod', 'truck']);          // camion : son gros pare-chocs tient lieu de crochet          // lot 10 : pas de crochet sur un modifié de terre (il dépassait de 13 cm à l'arrière)
  const NOBRK = new Set(['kart', 'mower']);
  const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.4 });
  const RAIN = new THREE.MeshBasicMaterial({ color: 0xff2418, toneMapped: false });
  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
  const CARBON = [0.08, 0.08, 0.09], STEEL = [0.34, 0.34, 0.36], DISC = [0.56, 0.56, 0.6], CHROME = [0.72, 0.72, 0.76], HOT = [0.42, 0.36, 0.46], RED = [0.86, 0.08, 0.06];
  const on = () => typeof Look !== 'undefined' && Look.level >= 4 && CarLOD.lv >= 3;
  const hexArr = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

  /* ---- petites formes ---- */
  const add = (B, geo, col) => B.addGeo(geo, M, () => col, 0);
  const box = (B, w, h, l, x, y, z, col, rx) => { M.makeTranslation(x, y, z); if (rx) M.multiply(R.makeRotationX(rx)); add(B, new THREE.BoxGeometry(w, h, l), col); };
  const cylX = (B, r, len, x, y, z, col, seg) => { M.makeTranslation(x, y, z); add(B, new THREE.CylinderGeometry(r, r, len, seg || 16).rotateZ(Math.PI / 2), col); };
  const cylZ = (B, r, len, x, y, z, col) => { M.makeTranslation(x, y, z); add(B, new THREE.CylinderGeometry(r, r, len, 12).rotateX(Math.PI / 2), col); };
  const cylY = (B, r, len, x, y, z, col) => { M.makeTranslation(x, y + len / 2, z); add(B, new THREE.CylinderGeometry(r * 0.6, r, len, 6), col); };
  const bar = (B, a, b, t, col) => {
    V1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = V1.length(); if (L < 0.02) return;
    Q.setFromUnitVectors(Y, V1.normalize()); M.compose(V2.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, ONE); add(B, new THREE.BoxGeometry(t, L, t), col);
  };

  /* ---- lecture de la silhouette : arrière, avant, toit, largeur, flancs des pneus, bord de la caisse près de chaque roue ---- */
  function analyse(car) {
    const g = car.geo, P = g.attributes.position.array, mk = g.userData.mask, n = P.length / 3;
    let minZ = 1e9, maxZ = -1e9;
    for (let i = 0; i < n; i++) { const z = P[i * 3 + 2]; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; }
    const near = (x, y, d, f, body) => { let m = null; for (let i = 0; i < n; i++) { if ((!body || !mk || mk[i]) && Math.abs(P[i * 3] - x) < d && Math.abs(P[i * 3 + 1] - y) < d) { const z = P[i * 3 + 2]; if (m == null || f(z, m)) m = z; } } return m; };
    const rearAt = (x, y, body) => { const z = near(x, y, 0.16, (a, b) => a < b, body); return z == null ? (body ? null : minZ) : z; };          // body : la caisse seule (sans tuyaux ni pare-chocs tubulaires)
    const frontAt = (x, y, body) => { const z = near(x, y, 0.16, (a, b) => a > b, body); return z == null ? (body ? null : maxZ) : z; };
    let bot = 9; for (let i = 0; i < n; i++) if ((!mk || mk[i]) && P[i * 3 + 2] < minZ + 0.5) bot = Math.min(bot, P[i * 3 + 1]);          // bas de la caisse à l'arrière
    if (bot > 2) bot = 0.2;
    let ry = 0, rz = 0; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(x) < 0.25 && Math.abs(z) < 1.3 && y > ry) { ry = y; rz = z; } }
    let hwR = 0.3; for (let i = 0; i < n; i++) if (P[i * 3 + 2] < minZ + 0.35 && P[i * 3 + 1] < 0.45 && (!mk || mk[i])) hwR = Math.max(hwR, Math.abs(P[i * 3]));
    const W = (car.wheels || []).map((w, k) => {
      const sx = Math.sign(w.x) || 1, tr = w.tr || w.y, xi = Math.abs(w.xi != null ? w.xi : w.x - sx * 0.45), ax0 = Math.abs(w.x);
      let edge = 0;
      for (let i = 0; i < n; i++) {
        const x = P[i * 3]; if ((x > 0 ? 1 : -1) !== sx) continue;
        const y = P[i * 3 + 1], z = P[i * 3 + 2], ax = Math.abs(x), m = mk ? mk[i] : 1;
        if (m && Math.abs(z - w.z) < 0.35 && y > w.y - 0.25 && y < w.y + 0.3 && ax < xi) edge = Math.max(edge, ax);
      }
      /* flanc du pneu : la jante dépasse de 8 cm (6 cm devant le repère de la roue) ; roues de kart : le repère est sur le flanc.
         Avant (audit 2) : flanc cherché dans la forme, il se trompait sur la tondeuse (lettrage qui flottait à côté de la roue avant) et le kart (lettrage caché dans le pneu). */
      /* roue carénée (Formule électrique à l'arrière…) : un pan de carrosserie passe devant le moyeu, côté extérieur */
      let cover = false;
      for (let i = 0; i + 2 < n && !cover; i += 3) {          // un pan plat au-delà des rayons de la jante (qui dépassent de 4,5 cm)
        let lo = 1e9, hi = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let j = i; j < i + 3; j++) { const ax = P[j * 3] * sx, y = P[j * 3 + 1], z = P[j * 3 + 2]; lo = Math.min(lo, ax); hi = Math.max(hi, ax); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        cover = lo > ax0 + 0.05 && hi - lo < 0.05 && lo < ax0 + 0.3 && y0 < w.y && y1 > w.y && z0 < w.z && z1 > w.z;
      }
      return { k, w, sx, tr, xi, cover, outer: w.tr ? ax0 : ax0 - 0.06, edge, cx: ((w.xi != null ? w.xi : w.x - sx * 0.45) + w.x) / 2 };
    });
    const topAt = (x, z, d) => { let m = null; for (let i = 0; i < n; i++) if ((!mk || mk[i]) && Math.abs(P[i * 3] - x) < 0.08 && Math.abs(P[i * 3 + 2] - z) < 0.08 && P[i * 3 + 1] < d + 0.05) m = m == null ? P[i * 3 + 1] : Math.max(m, P[i * 3 + 1]); return m == null ? d : m; };
    return { minZ, maxZ, rearAt, frontAt, topAt, bot, roof: [ry, rz], hwR, W };
  }

  function build(car) {
    const A = analyse(car), kind = car.kind || 'stock', root = new THREE.Group(); root.name = 'carDetail';
    const B = new GeoBuilder(), acc = hexArr(car.accent == null ? 0xd62839 : car.accent), lum = 0.3 * acc[0] + 0.59 * acc[1] + 0.11 * acc[2];
    const cal = lum > 0.22 ? acc : RED;
    /* suspensions (roues découvertes) */
    if (OPEN.has(kind)) for (const q of A.W) {
      const { w, sx, xi } = q, e = Math.max(q.edge, 0.12); if (xi - e < 0.12) continue;
      const up = [sx * (xi - 0.05), w.y + 0.1, w.z], lo = [sx * (xi - 0.05), w.y - 0.06, w.z];
      for (const dz of [0.24, -0.24]) { bar(B, [sx * e, w.y + 0.1, w.z + dz], up, 0.032, CARBON); bar(B, [sx * e, w.y - 0.05, w.z + dz], lo, 0.034, CARBON); }
      bar(B, lo, [sx * Math.max(0.1, e * 0.7), w.y + 0.24, w.z - 0.06], 0.026, CARBON);          // biellette
      box(B, 0.05, 0.22, 0.07, sx * (xi - 0.04), w.y + 0.02, w.z, STEEL);                     // porte-moyeu
    }
    /* échappements */
    if (!NOEXH.has(kind)) {
      const E = typeof engineAt === 'function' ? engineAt(car) : [0, 0.9, 1.7];
      const ey = Math.max(0.3, A.bot + 0.1), outs = REAR.has(kind) ? [[0, Math.max(0.45, E[1] * 0.75)]] : [[0.4, ey], [-0.4, ey]];          // camions monstres : sous la caisse, pas au ras du sol
      for (const [x, y] of outs) { const zb = A.rearAt(x, y, true), z = REAR.has(kind) && zb == null ? A.rearAt(x, y) : zb; if (z == null || (!REAR.has(kind) && A.rearAt(x, y) < z - 0.08)) continue;          // la voiture a déjà ses tuyaux à cet endroit (stock-cars…)
        cylZ(B, 0.055, 0.16, x, y, z - 0.05, REAR.has(kind) ? HOT : CHROME); cylZ(B, 0.036, 0.02, x, y, z - 0.125, [0.02, 0.02, 0.02]); }
    }
    /* crochets de remorquage */
    if (!NOHOOK.has(kind)) {
      const hx = 0.32, hy = Math.max(0.34, A.bot + 0.14), zf = A.frontAt(hx, hy, true), zb = A.rearAt(-hx, hy, true);
      if (zf != null) box(B, 0.05, 0.1, 0.09, hx, hy, zf + 0.036, RED); if (zb != null) box(B, 0.05, 0.1, 0.09, -hx, hy, zb - 0.036, RED);          // l'arrière du crochet entre dans la caisse, sans affleurer une de ses faces
    }
    /* antenne */
    if (ANT.has(kind) && A.roof[0] > 0.8) { const [ry0, rz] = A.roof, ry = A.topAt(0.22, rz - 0.25, ry0); box(B, 0.06, 0.03, 0.06, 0.22, ry + 0.003, rz - 0.25, CARBON); cylY(B, 0.009, 0.36, 0.22, ry, rz - 0.25, CARBON); }          // socle posé sur le toit à cet endroit (avant : hauteur du point le plus haut, le socle flottait ou affleurait)
    /* diffuseur à ailettes */
    if (DIFF.has(kind)) {
      const yd = Math.max(0.1, A.bot + 0.06), zr0 = A.rearAt(0, yd + 0.04, true), zr = zr0 == null ? A.minZ : zr0, wd = Math.min(1.5, A.hwR * 1.4);          // sous le pare-chocs, sans descendre plus bas que la caisse
      box(B, wd, 0.1, 0.02, 0, yd + 0.01, zr - 0.006, CARBON);          // plaque 1,6 cm derrière la caisse (avant : sa face arrière affleurait celle de la caisse)
      for (let k = 0; k < 5; k++) box(B, 0.016, 0.1, 0.16, (k - 2) * wd / 5, yd, zr + 0.02, CARBON, 0.25);          // ailettes qui remontent vers l'arrière
    }
    const bg = B.build(); if (bg.attributes.position && bg.attributes.position.count) root.add(new THREE.Mesh(bg, MAT)); else bg.dispose();          // karts, tondeuses : pas de pièce de caisse
    /* feu de pluie */
    let rain = null;
    if (RAINL.has(kind)) {
      const E = NOEXH.has(kind) ? [0, 0.6, 0] : engineAt(car), y = (NOEXH.has(kind) ? 0.42 : Math.max(0.45, E[1] * 0.75)) + 0.14, z = A.rearAt(0, y);
      rain = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.03), RAIN); rain.position.set(0, y, z - 0.02); rain.visible = false; root.add(rain);
    }
    /* roues */
    const lc = car.geo.userData.cust, cust = { rim: !!(lc && lc.rimSt === 2), tyre: !!(lc && lc.tyre) };          // jante pleine choisie par le joueur : pas de frein visible
    const wh = [];
    for (const q of A.W) {
      if (q.cover) continue;          // roue cachée par la carrosserie : rien à montrer
      const { w, sx, tr } = q, g = new THREE.Group(); g.position.set(q.cx, w.y, w.z); root.add(g);
      const dx = (x) => x - q.cx, rd = Math.max(0.08, w.r || tr * 0.5), face = Math.abs(w.x);
      const Bs = new GeoBuilder();
      /* la jante est un bloc plein dont la face dépasse le pneu de 2 cm : disque et étrier se posent contre cette face,
         derrière les rayons (qui dépassent jusqu'à 4,5 cm), pour qu'on les voie entre les branches */
      const rf = face + 0.02, brk = !NOBRK.has(kind) && !cust.rim;
      if (brk) {
        cylX(Bs, rd, 0.006, dx(sx * (rf + 0.004)), 0, 0, DISC, 24);                              // disque
        cylX(Bs, rd * 0.45, 0.006, dx(sx * (rf + 0.007)), 0, 0, [0.2, 0.2, 0.22], 12);          // cloche
        for (let k = 0; k < 10; k++) { const a = k * TAU / 10; cylX(Bs, rd * 0.055, 0.004, dx(sx * (rf + 0.008)), Math.cos(a) * rd * 0.74, Math.sin(a) * rd * 0.74, [0.04, 0.04, 0.05], 6); }      // perçages
      }
      cylX(Bs, Math.max(0.035, tr * 0.13), 0.05, dx(sx * (face + 0.04)), 0, 0, COMPRING.has(kind) ? [0.85, 0.66, 0.16] : CHROME, 6);           // écrou central
      /* plus de bande ni de lettrage ici : chaque carrosserie a déjà les siens (CarFinish.tyreBand, dès le niveau Moyen) ; les deux se superposaient */
      const spin = new THREE.Mesh(Bs.build(), MAT); g.add(spin);
      if (brk) {
        const Bc = new GeoBuilder(), a = 0.62;
        M.makeTranslation(dx(sx * (rf + 0.0145)), Math.cos(a) * rd * 0.8, -Math.sin(a) * rd * 0.8).multiply(R.makeRotationX(-a)); add(Bc, new THREE.BoxGeometry(0.013, rd * 0.36, rd * 0.78), cal);          // devant le disque (avant : collé à sa face, les deux couleurs se mélangeaient)
        g.add(new THREE.Mesh(Bc.build(), MAT));
      }
      wh.push({ k: q.k, g, spin, src: w });
    }
    for (const o of root.children) { o.castShadow = false; o.receiveShadow = false; }
    car.pivot.add(root);
    car.det = { root, wh, rain, geo: car.geo, lv: CarLOD.lv };
  }
  function drop(car) {
    const D = car.det; if (!D) return; car.pivot.remove(D.root);
    D.root.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
    car.det = null;
  }
  let blink = 0, budget = 2;
  function frame(dt) { blink = (blink + (dt || 0)) % 0.5; budget = 2; }          // au plus 2 voitures équipées par image (la grille entière arrive d'un coup)
  function step(car, camPos) {
    const D0 = car.det;
    if (D0 && (D0.geo !== car.geo || D0.lv !== CarLOD.lv)) drop(car);
    const near = Gfx.touch() ? NEAR_TOUCH : NEAR, want = on() && car.group.visible && !car.gone && camPos && (car.x - camPos.x) ** 2 + (car.z - camPos.z) ** 2 < near * near;
    if (!want) { if (car.det) car.det.root.visible = false; return; }
    if (!car.det) { if (budget <= 0) return; budget--; build(car); }
    const D = car.det; D.root.visible = true;
    const bones = car.wRig && car.wRig.mesh.visible ? car.wRig.bones : null;
    for (const w of D.wh) { w.g.rotation.y = w.src.ry || 0; if (bones && bones[w.k + 1]) w.spin.rotation.x = bones[w.k + 1].rotation.x; }
    if (D.rain) D.rain.visible = (Weather.wet > 0.25 || Weather.rain > 0.15) && blink < 0.3;
  }
  return { step, drop, frame, get on() { return on(); } };
})();

{
  /* la carrosserie garde le modèle de jantes et de pneus choisi par le joueur (livrée personnalisée) */
  const bb = buildBody;
  buildBody = function (kind, bodyHex, accentHex, lv) {
    const g = bb.apply(this, arguments);
    if (g && g.userData) g.userData.cust = lv && lv.cust ? { rimSt: lv.rimSt | 0, tyre: lv.tyre | 0 } : null;
    return g;
  };
  const sc = syncCar;
  syncCar = function (car, dt) {
    sc.apply(this, arguments);
    try { const G = Game; CarDetail.step(car, G.camera ? G.camera.position : null); }
    catch (e) { if (!syncCar._derr) { syncCar._derr = 1; console.warn(e); } }
  };
  /* refonte R14 : CarDetail.frame est appelé au début de Game.step (ancienne surcouche) */
}
