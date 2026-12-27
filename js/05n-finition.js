'use strict';
/* =====================================================================
   5n. FINITION DES VOITURES (refonte R12)
   - Matières : chaque sommet de carrosserie porte sa matière (attribut aMtl, posé par GeoBuilder pendant la construction, 02-utils.js) :
     0 peinture, 1 gomme, 2 carbone, 3 vitre, 4 métal, 5 feu. Le matériau unique de la voiture la lit : peinture vernie, gomme mate,
     carbone tissé (sergé) sous vernis, vitre lisse, métal, feux qui éclairent. Aucun appel de dessin en plus.
   - Carrosserie lissée : les normales sont moyennées entre les faces voisines d'une même pièce quand leur angle est sous 50°
     (formes arrondies, pneus, casques) ; les arêtes vives restent vives. Refait après chaque bosse avec les mêmes groupes de sommets.
   - Moyen : peinture à reflets (carte d'environnement) au lieu de la peinture mate ; Bas et Ultra bas ne changent pas.
   - Pneus : bande de la couleur de la gomme montée (monoplaces) ou lettrage blanc d'une marque inventée sur le flanc (les autres),
     dès le niveau de détail Moyen ; la bande change de couleur avec les gommes.
   - Petites formes pour les silhouettes : tube (halo, arceaux, écran), élément d'aileron profilé.
   ===================================================================== */
const CarFinish = (() => {
  const COS = Math.cos(50 * Math.PI / 180);
  const OPEN = new Set(['f1', 'fr', 'fs', 'indy', 'fe']);          // pneus à bande de couleur de gomme
  let cur = null, mid = null;
  const SG = new Map();          // groupes de sommets mis en cache par forme (toutes les voitures d'une discipline ont la même)

  /* ---- groupes de sommets confondus : même position, même matière, même masque (une roue ne se lisse pas avec la caisse) ---- */
  function groups(g) {
    const P = g.attributes.position.array, T = g.attributes.aMtl.array, mk = g.userData.mask, n = P.length / 3;
    let h = n; for (let i = 0; i < n; i += 97) h = (h * 31 + Math.round(P[i * 3] * 1e3) * 7 + Math.round(P[i * 3 + 1] * 1e3) * 13 + Math.round(P[i * 3 + 2] * 1e3) + T[i]) | 0;
    const sig = n + ':' + h; if (SG.has(sig)) return SG.get(sig);
    const map = new Map();
    for (let i = 0; i < n; i++) {
      const k = Math.round(P[i * 3] * 2000) + ',' + Math.round(P[i * 3 + 1] * 2000) + ',' + Math.round(P[i * 3 + 2] * 2000) + ',' + T[i] + (mk && mk[i] > 0.5 ? 'm' : '');
      const l = map.get(k); if (l) l.push(i); else map.set(k, [i]);
    }
    const order = [], start = [0];
    for (const l of map.values()) { if (l.length < 2) continue; for (const i of l) order.push(i); start.push(order.length); }
    const r = { order: new Int32Array(order), start: new Int32Array(start) };
    if (SG.size > 64) SG.clear(); SG.set(sig, r); return r;
  }
  /* normales : faces (pondérées par leur aire), puis moyenne dans chaque groupe entre faces de moins de 50° d'écart.
     moved (facultatif) : sommets déplacés par une bosse ; seuls les triangles qui les touchent et leurs groupes sont refaits */
  function normals(g, moved) {
    const sg = g.userData.sg; if (!sg) { g.computeVertexNormals(); return; }
    const P = g.attributes.position.array, n = P.length / 3, full = !moved || !g.attributes.normal || g.attributes.normal.count !== n;
    if (!g.attributes.normal || g.attributes.normal.count !== n) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const st = g.userData.cfs || (g.userData.cfs = {});          // normales des faces propres à cette géométrie (les groupes, eux, sont partagés entre voitures de même forme)
    const N = g.attributes.normal.array, F = st.F && st.F.length === n * 3 ? st.F : null, U = st.U && st.U.length === n * 3 ? st.U : null;
    if (full || !F || !U) { st.F = new Float32Array(n * 3); st.U = new Float32Array(n * 3); }
    const FF = st.F, UU = st.U, D = full ? null : (st.D && st.D.length === n ? st.D : (st.D = new Uint8Array(n)));
    if (D) D.fill(0);
    for (let t = 0; t < n; t += 3) {
      if (D && F && U && !(moved[t] || moved[t + 1] || moved[t + 2])) continue;
      if (D) D[t] = D[t + 1] = D[t + 2] = 1;
      const o = t * 3, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1;
      for (let k = 0; k < 9; k += 3) { FF[o + k] = x; FF[o + k + 1] = y; FF[o + k + 2] = z; UU[o + k] = x / l; UU[o + k + 1] = y / l; UU[o + k + 2] = z / l; N[o + k] = x / l; N[o + k + 1] = y / l; N[o + k + 2] = z / l; }
    }
    const O = sg.order, S = sg.start;
    for (let k = 0; k + 1 < S.length; k++) {
      const a = S[k], b = S[k + 1];
      if (D) { let any = false; for (let u = a; u < b && !any; u++) any = D[O[u]] === 1; if (!any) continue; }
      for (let u = a; u < b; u++) {
        const i = O[u] * 3; let x = 0, y = 0, z = 0;
        for (let v = a; v < b; v++) { const j = O[v] * 3; if (UU[i] * UU[j] + UU[i + 1] * UU[j + 1] + UU[i + 2] * UU[j + 2] >= COS) { x += FF[j]; y += FF[j + 1]; z += FF[j + 2]; } }
        const l = Math.hypot(x, y, z); if (l > 0) { N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; }
      }
    }
    g.attributes.normal.needsUpdate = true;
  }
  /* à appeler une fois la carrosserie construite (et après chaque changement de géométrie qui garde l'ordre des sommets) */
  function prep(g) {
    if (!g || !g.attributes || !g.attributes.aMtl || CarLOD.lv < 1) { if (g && g.userData) g.userData.sg = null; return g; }          // Bas : facettes, comme avant
    g.userData.sg = groups(g); normals(g); return g;
  }

  /* ---- matériau : chaque matière règle sa rugosité, son côté métal, son vernis ; le carbone a sa trame ; les feux éclairent ---- */
  const PARS_V = 'attribute float aMtl; varying float vMtl; varying vec3 vCfP;', PARS_F = 'varying float vMtl; varying vec3 vCfP;';
  const COLOR = 'if (vMtl > 1.5 && vMtl < 2.5) { vec2 cq = vec2(vCfP.x * 0.8 + vCfP.z, vCfP.y + vCfP.z * 0.35 - vCfP.x * 0.6) * 90.0; float cw = fwidth(cq.x) + fwidth(cq.y), ck = 1.0 - smoothstep(0.25, 0.9, cw);\n'
    + '  float tw = step(2.0, mod(floor(cq.x) + floor(cq.y), 4.0)); diffuseColor.rgb *= 1.0 + (tw - 0.5) * 0.36 * ck; }';          // sergé 2/2 de 1 cm environ, estompé au loin (pas de moiré) ; trame discrète (avant : contraste 0,9, de grands triangles noirs vus de près)
  const ROUGH = 'if (vMtl > 0.5) roughnessFactor = vMtl < 1.5 ? 0.88 : vMtl < 2.5 ? 0.32 : vMtl < 3.5 ? 0.04 : vMtl < 4.5 ? 0.18 : 0.3;';
  const METAL = 'if (vMtl > 0.5) metalnessFactor = vMtl > 3.5 && vMtl < 4.5 ? 1.0 : vMtl > 1.5 && vMtl < 2.5 ? 0.2 : 0.0;';
  const COAT = '#ifdef USE_CLEARCOAT\nif (vMtl > 0.5 && vMtl < 1.5) material.clearcoat = 0.0; else if (vMtl > 1.5 && vMtl < 3.5) material.clearcoat = 1.0;\n#endif';
  const GLOW = 'if (vMtl > 4.5) totalEmissiveRadiance += diffuseColor.rgb * 0.85;';
  function patch(mat) {
    if (!mat || mat.userData.cfP) return mat; mat.userData.cfP = true;
    const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
    mat.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PARS_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvMtl = aMtl; vCfP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS_F).replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOR)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + ROUGH).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + METAL)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + COAT).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + GLOW);
    };
    mat.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|cf2'; };
    mat.needsUpdate = true; return mat;
  }
  /* Moyen : peinture à reflets sans vernis (le vernis et les ombres restent à Haut et plus) */
  function midMat(renderer) {
    if (!mid) mid = patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.18, roughness: 0.4, envMap: Look.envMap(renderer), envMapIntensity: 0.85 }));
    return mid;
  }
  function env(t) { if (mid && t && mid.envMap !== t) { mid.envMap = t; mid.needsUpdate = true; } }

  /* ---- pneus : bande de gomme (monoplaces) ou lettrage (les autres) sur le flanc extérieur ; xo : face extérieure du pneu, r : rayon ---- */
  const WHITE = [0.92, 0.92, 0.9], RUB = [0.05, 0.05, 0.06], M = new THREE.Matrix4(), R = new THREE.Matrix4();
  const LETTERS = { stock: [0.96, 0.78, 0.12], truck: [0.96, 0.78, 0.12], late: [0.96, 0.78, 0.12], tour: [0.55, 0.8, 0.98], derby: null, mower: null, legends: [0.9, 0.88, 0.82] };          // couleur du lettrage selon la catégorie (sinon blanc)
  const hexArr = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
  const KIND_DISC = { f1: 'gp', fs: 'fesp', indy: 'indy' }, compCol = (c, kind) => hexArr(parseInt(String(Tyres.info(c, { id: KIND_DISC[kind] || '' }).col).replace('#', ''), 16) || 0);
  function tyreBand(B, xo, r, z, T) {          // T : pneu d'une autre époque, sans bande de couleur, les lettres seules
    if (CarLOD.lv < 1 || !cur) return;
    const sx = Math.sign(xo) || 1, lv = CarLOD.lv, x = xo + sx * 0.003, ring = (r0, r1, seg, a0, al, col) => { const g = new THREE.RingGeometry(r0, r1, seg, 1, a0, al); g.rotateY(sx > 0 ? Math.PI / 2 : -Math.PI / 2); M.makeTranslation(x, r, z); B.addGeo(g, M, col, 0); };
    if (OPEN.has(cur.kind)) {
      if (!T) {
        const s0 = B.p.length / 3, c = compCol(cur.comp, cur.kind);
        ring(r * 0.66, r * 0.76, lv >= 3 ? 36 : lv >= 2 ? 28 : 20, 0, TAU, () => c);
        (B.bands || (B.bands = [])).push([s0, B.p.length / 3 - s0]);
      }
      if (lv >= 2) for (const a0 of [0.35, 0.35 + Math.PI]) ring(r * 0.8, r * 0.86, 12, a0, 0.9, (cx, cy, cz) => { const a = Math.atan2(cy - r, cz - z); return hash2(Math.floor(a * 26) + 40, 7) > 0.3 ? WHITE : RUB; });
    } else {
      const ink = cur.kind in LETTERS ? LETTERS[cur.kind] : WHITE; if (!ink) return;          // derby, tondeuse : pneus de casse, sans marque
      if (cur.kind === 'legends') { ring(r * 0.6, r * 0.76, lv >= 3 ? 36 : 20, 0, TAU, () => ink); return; }          // flancs blancs des années 30
      const seg = lv >= 2 ? 16 : 10;
      for (const a0 of [0.95, 0.95 + Math.PI]) ring(r * 0.72, r * 0.84, seg, a0, 1.25, (cx, cy, cz) => { const a = Math.atan2(cy - r, cz - z); return hash2(Math.floor(a * (seg / 1.25) * 1.0) + 11, 3) > 0.28 ? ink : RUB; });
    }
  }
  /* la bande suit la gomme montée (appelé par syncCar quand car.comp change) */
  function band(car) {
    car._bandComp = car.comp; const g = car.geo, bd = g && g.userData.bands; if (!bd) return;
    const c = compCol(car.comp, car.kind).map(lin), A = g.attributes.color.array, BC = car.baseCol;
    for (const [s, n] of bd) for (let i = s; i < s + n; i++) for (let k = 0; k < 3; k++) { A[i * 3 + k] = c[k]; if (BC && BC.length === A.length) BC[i * 3 + k] = c[k]; }
    g.attributes.color.needsUpdate = true;
  }

  /* ---- petites formes ---- */
  const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
  /* tube qui passe par des points (halo, arceau, cadre d'écran) */
  function tube(B, pts, rad, col, part) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), lv = CarLOD.lv;
    B.addGeo(new THREE.TubeGeometry(c, lv >= 3 ? 14 : lv >= 2 ? 10 : 6, rad, lv >= 3 ? 8 : lv >= 2 ? 6 : 4, false), M.identity(), () => col, 0, part || 0);
  }
  /* halo des monoplaces (Grand Prix, Formule régionale, Formule électrique) : la même forme à tous les niveaux de détail
     (avant : arceau en boîtes en Bas, tube à 4 pans en Moyen, et pas de pilier sur la Formule électrique).
     Pilier devant le pilote, boucle au-dessus du cockpit, pieds derrière ses épaules. Dessiné assez haut et assez large pour
     que, depuis les yeux du pilote (casque en z = -0,18 + dz), aucune partie visible ne passe à moins de 25 cm devant lui :
     avant, la boucle frôlait la visière et le plan de coupe proche de la caméra la tranchait (on voyait à travers).
     Titane mat (matière métal, sans trame de carbone). */
  const HALO = [0.12, 0.13, 0.15];
  function halo(B, hy, dz) {
    const lv = CarLOD.lv, tb = [8, 9, 12, 15, 24][Math.min(4, lv)], rd = [6, 6, 8, 10, 12][Math.min(4, lv)], y = hy || 0, z = dz || 0;
    const run = (pts, r) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1] + y, p[2] + z))); B.addGeo(new THREE.TubeGeometry(c, tb, r, rd, false), M.identity(), () => HALO, 0); };
    run([[0, 0.54, 0.67], [0, 0.79, 0.5], [0, 0.93, 0.36]], 0.03);          // pilier central
    B.addGeo(new THREE.SphereGeometry(0.0345, rd, Math.max(4, rd >> 1)), M.makeTranslation(0, 0.93 + y, 0.36 + z), () => HALO, 0);          // jonction fermée : sans elle, on voyait à travers les tubes ouverts
    for (const sx of [-1, 1]) run([[0, 0.93, 0.36], [sx * 0.2, 0.955, 0.27], [sx * 0.3, 0.94, 0.06], [sx * 0.31, 0.9, -0.16], [sx * 0.28, 0.78, -0.33], [sx * 0.25, 0.56, -0.43]], 0.032);
  }
  /* petite boîte arrondie peu subdivisée (ailes élargies, prises d'air) : déformable aux chocs mais légère */
  function rbox(w, h, l, r) {
    const L = Math.min(3, CarLOD.lv), sg = [[1, 1, 1], [3, 2, 4], [4, 2, 6], [5, 3, 8]][L], g = new THREE.BoxGeometry(w, h, l, sg[0], sg[1], sg[2]);
    g.setAttribute('orig', g.attributes.position.clone()); return L > 0 && r > 0 ? roundGeo(g, w / 2, h / 2, l / 2, r) : g;
  }
  /* barre droite entre deux points (suspensions, mâts) */
  function bar(B, a, b, t, col, part) {
    V1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = V1.length(); if (L < 0.02) return;
    Q.setFromUnitVectors(Y, V1.normalize()); M.compose(V2.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, ONE);
    B.addGeo(new THREE.BoxGeometry(t, L, t * 0.6), M, () => col, 0, part || 0);
  }
  /* élément d'aileron profilé : épais devant, fin derrière ; ang > 0 : bord d'attaque plus bas que le bord de fuite (appui) */
  function wing(B, span, chord, th, x, y, z, ang, col, part) {
    const g = new THREE.BoxGeometry(span, th, chord, 1, 1, CarLOD.lv >= 2 ? 4 : 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getZ(i) / chord + 0.5, k = 0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)); p.setY(i, p.getY(i) * k + (u - 0.5) * th * 0.6); }
    R.makeRotationX(ang || 0); M.makeTranslation(x, y, z).multiply(R); B.addGeo(g, M, () => col, 0, part || 0);
  }
  /* voiture en construction (rebuildCar) : sa discipline et sa gomme, pour la bande des pneus */
  function begin(kind, comp) { cur = { kind: kind || 'stock', comp: comp | 0 }; GeoBuilder.tagMat = true; }
  function end() { cur = null; GeoBuilder.tagMat = false; }
  return { prep, normals, patch, midMat, env, tyreBand, band, tube, halo, bar, wing, rbox, begin, end, get cur() { return cur; } };
})();
