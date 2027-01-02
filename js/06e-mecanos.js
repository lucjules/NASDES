'use strict';
/* =====================================================================
   6e. LES MÉCANICIENS DU GARAGE (Showroom, 15zl-accueil.js ; docs/MENUS.md)
   Des personnages vus de près : les silhouettes de la piste (06c-figures.js) sont plus simples.
   - Le corps habillé est une seule peau, recalculée à chaque image : le buste se courbe, les coudes et les genoux s'arrondissent,
     le tissu plisse (avant : des tubes emboîtés, avec des raccords en dents de scie). Le tissu est peint (poches, coutures, fermeture).
   - Les mains ont cinq doigts et une prise selon l'objet (pistolet, roue, chiffon, tablette). On dit où est l'objet et comment la
     paume s'y pose : le poignet, le coude et l'épaule suivent. Rien ne flotte à côté de la main.
   - Les pieds et le genou d'appui touchent le sol, jamais dessous.
   - Le pistolet touche l'écrou, son tuyau rejoint la prise d'air (BoxDecor.OUT). Banc : tools/harness/mecanos.js.
   - Dès le niveau Moyen, ils ont le vrai corps du jeu (06g-perso.js) et la tenue de leur sport (Profils.equipe) : habille(m, fiche) le pose, et
     toutes les poses de ce fichier le mènent par les mains, les pieds et le bassin. La peau dessinée ici ne sert plus qu'au niveau Bas ou sans Perso.
   ===================================================================== */
const Mecanos = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), C = V(0, 0, 0), D = V(0, 0, 0), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M4 = new THREE.Matrix4();
  const mix = (a, b, k) => a + (b - a) * k, ss = (k) => smooth01(k), sh = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const bell = (x, w) => Math.exp(-(x * x) / (w * w));
  /* trois personnes : peau, cheveux, barbe, casque audio, tenue (0 combinaison, 1 chemise de l'ingénieur), queue de cheval */
  const WHO = [{ skin: 0xc98f68, hair: 0x2a1a10, beard: 0.5, set: 1, fit: 0 }, { skin: 0xe2b48f, hair: 0x6b4526, beard: 0, set: 0, fit: 0, tail: 1 }, { skin: 0x7d4f35, hair: 0x120c09, beard: 0.25, set: 1, fit: 1 }];
  const SHADOW = (m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };

  /* finesse : au niveau « Bas », deux fois moins de triangles par personnage ; les pièces fixes sont refaites quand elle change */
  let K = 1, HANDS = {}, BOOTS = {}, CAP = null, BELT = null; const nn = (n) => (K === 1 ? n : Math.max(5, Math.round(n * K)));
  function fine(on) { const k = on ? 1 : 0.6; if (k === K) return; K = k; HANDS = {}; BOOTS = {}; CAP = BELT = null; }

  /* ---------- pièces fixes : bouts de forme colorés, réunis en un seul maillage ---------- */
  const rgbOf = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  function merge(L) {
    let n = 0; const P = L.map(([g, c]) => { const k = g.index ? g.toNonIndexed() : g; n += k.attributes.position.count; return [k, c]; });
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3), k = new Float32Array(n * 3); let o = 0;
    for (const [g, c] of P) { const a = g.attributes.position; p.set(a.array, o * 3); q.set(g.attributes.normal.array, o * 3); for (let i = 0; i < a.count; i++) k.set(typeof c === 'function' ? c(a.getX(i), a.getY(i), a.getZ(i)) : c, (o + i) * 3); o += a.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('color', new THREE.BufferAttribute(k, 3)); return g;
  }
  const ball = (r, x, y, z, a, b, c, n) => new THREE.SphereGeometry(r, nn(n || 12), Math.max(4, nn(n || 12) >> 1)).scale(a || 1, b || 1, c || 1).translate(x, y, z);
  function rod(a, b, r, n) { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); return new THREE.CapsuleGeometry(r, l, K === 1 ? 3 : 1, nn(n || 8)).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l || 1))).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); }
  /* grille de points (rangées × colonnes) aux normales lisses, raccord compris */
  function sheet(rows, cols, f, closed) {
    const p = [], ix = [], n = cols + 1; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) p.push(...f(i / cols, j / rows));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const q = j * n + i; ix.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    if (closed) { const N = g.attributes.normal; for (let j = 0; j <= rows; j++) { const a = j * n, b = a + cols; C.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, C.x, C.y, C.z); N.setXYZ(b, C.x, C.y, C.z); } }
    return g;
  }

  /* la main gantée : poignet à l'origine, doigts vers +y, paume vers +z, pouce du côté t (+1 : main droite). GC : centre de l'objet tenu */
  const GC = { grip: [0, 0.098, 0.03], cup: [0, 0.095, 0.03], flat: [0, 0.095, 0.019], rest: [0, 0, 0], point: [0, 0.168, 0.012] };
  const CURL = { grip: [1.15, 1.45, 0.8], cup: [0.55, 0.75, 0.5], flat: [0.05, 0.1, 0.1], rest: [0.35, 0.5, 0.35], point: [1.25, 1.5, 0.9] };
  function hand(kind, t) {
    const key = kind + t; if (HANDS[key]) return HANDS[key];
    const GL = [0.028, 0.03, 0.036], GL2 = [0.16, 0.17, 0.19], L = [[ball(0.05, 0, 0.05, 0, 0.8, 0.95, 0.34, 14), (x, y, z) => (z < -0.008 && y > 0.03 ? GL2 : GL)], [new THREE.CylinderGeometry(0.031, 0.036, 0.05, 14).scale(1, 1, 0.82).translate(0, -0.002, 0), GL2], [new THREE.CylinderGeometry(0.037, 0.037, 0.012, 14).scale(1, 1, 0.82).translate(0, -0.02, 0), GL], [ball(0.021, t * 0.024, 0.03, 0.012, 1, 1.3, 0.8), GL]];
    const cu = CURL[kind], len = [0.031, 0.024, 0.02];
    for (let i = 0; i < 4; i++) {          // index (côté du pouce) à auriculaire
      const x = t * (0.029 - i * 0.0195), k = [0.95, 1.05, 1, 0.8][i], r = 0.0105 - (i === 3 ? 0.0015 : 0); let y = 0.087 - (i === 3 ? 0.008 : i === 0 ? 0.002 : 0), z = 0, a = 0; const c = kind === 'point' && i === 0 ? [0.1, 0.1, 0.05] : cu;
      for (let j = 0; j < 3; j++) { a += c[j]; const y2 = y + Math.cos(a) * len[j] * k, z2 = z + Math.sin(a) * len[j] * k; L.push([rod([x, y, z], [x, y2, z2], r - j * 0.001), j === 0 && i < 4 ? GL2 : GL]); y = y2; z = z2; }
    }
    const th = kind === 'grip' ? [[t * 0.034, 0.03, 0.012], [t * 0.046, 0.066, 0.034], [t * 0.03, 0.09, 0.054]] : kind === 'flat' ? [[t * 0.034, 0.03, 0.008], [t * 0.06, 0.055, 0.014], [t * 0.07, 0.082, 0.014]] : [[t * 0.034, 0.03, 0.012], [t * 0.05, 0.058, 0.03], [t * 0.046, 0.084, 0.042]];
    L.push([rod(th[0], th[1], 0.0125), GL], [rod(th[1], th[2], 0.0105), GL]); return (HANDS[key] = merge(L));
  }

  /* la chaussure de sécurité : cheville à l'origine, semelle à −0,085 ; `bent` : talon levé, orteils à plat (genou au sol) */
  const ANK = 0.085, BEND = 0.95;
  function boot(bent) {
    if (BOOTS[bent]) return BOOTS[bent];
    const S = [[-0.078, 0.012, 0.03], [-0.07, 0.034, 0.075], [-0.04, 0.043, 0.11], [0.0, 0.043, 0.115], [0.04, 0.042, 0.096], [0.08, 0.047, 0.07], [0.12, 0.051, 0.055], [0.16, 0.048, 0.049], [0.19, 0.036, 0.04], [0.206, 0.012, 0.022]], y0 = -0.062, BK = [0.022, 0.021, 0.022], TOE = [0.05, 0.05, 0.055], SOL = [0.012, 0.012, 0.013], ACC = [0.34, 0.33, 0.32];
    const at = (u) => { const q = u * (S.length - 1), i = Math.min(S.length - 2, Math.floor(q)), k = q - i; return S[i].map((v, j) => mix(v, S[i + 1][j], k)); };
    const L = [[sheet(nn(16), nn(14), (u, v) => { const [z, w, h] = at(v), a = (1 - u) * Math.PI; return [Math.cos(a) * w, y0 + Math.pow(Math.sin(a), 0.75) * h, z]; }), (x, y, z) => (z > 0.125 ? TOE : BK)]];
    for (const [lo, hi, g, c] of [[-0.085, -0.058, 0.004, SOL], [-0.066, -0.06, 0.005, ACC]]) { L.push([sheet(18, 2, (u, v) => { const [z, w] = at(v); return [(u * 2 - 1) * (w + g), lo, z * 1.02]; }).scale(1, 1, 1), c]); for (const s of [1, -1]) L.push([sheet(1, 18, (u, v) => { const [z, w] = at(s > 0 ? u : 1 - u); return [-s * (w + g), v ? lo : hi, z * 1.02]; }), c]); L.push([sheet(18, 1, (u, v) => { const [z, w] = at(v); return [(u * 2 - 1) * (w + g), hi - 0.0005, z * 1.02]; }), c]); }
    L.push([new THREE.CylinderGeometry(0.05, 0.046, 0.09, 16).translate(0, 0.02, -0.018), BK]);
    for (let i = 0; i < 4; i++) { const z = 0.03 + i * 0.022, y = y0 + at((z + 0.078) / 0.284 * 0.98)[2] + 0.001; L.push([rod([-0.02, y - 0.004, z], [0.02, y - 0.004, z + 0.008], 0.0032, 5), ACC]); }          // lacets
    const g = merge(L); if (bent) { const P = g.attributes.position, c = Math.cos(BEND), s = Math.sin(BEND); for (let i = 0; i < P.count; i++) { const z = P.getZ(i) - 0.095, y = P.getY(i) + ANK; if (z > 0) P.setXYZ(i, P.getX(i), y * c + z * s - ANK, z * c - y * s + 0.095); } }
    g.computeVertexNormals(); return (BOOTS[bent] = g);
  }

  /* la tête : visage modelé (arcade, orbites, nez, lèvres, menton, oreilles), cheveux, barbe, casque audio ; base du cou à l'origine */
  function head(w) {
    const SK = rgbOf(w.skin), HR = rgbOf(w.hair), dk = (c, k) => c.map((v) => v * k), LIP = [SK[0] * 0.72, SK[1] * 0.45, SK[2] * 0.45], CY = 0.118, L = [];
    const shape = (u, v) => {
      const q = u * 2 - 1, a = Math.PI * Math.sign(q) * Math.pow(Math.abs(q), 1.55), y = Math.cos(v * Math.PI), r = Math.sqrt(Math.max(0, 1 - y * y)), fz = Math.cos(a), sx = Math.sin(a), Y = y * (y > 0 ? 0.122 : 0.116);
      const jaw = clamp((-0.01 - Y) / 0.1, 0, 1), rr = y < 0 ? Math.pow(r, 0.62) : Math.pow(r, 0.85);
      let X = sx * rr * mix(0.077, 0.053, jaw * jaw), Z = fz * rr * (fz > 0 ? mix(0.093, 0.088, jaw) : mix(0.102, 0.05, Math.min(1, jaw * 1.35))) + (fz > 0 ? 0.004 : 0);
      if (fz > 0) {
        const ax = Math.abs(X); Z -= 0.011 * bell(ax - 0.032, 0.017) * bell(Y - 0.016, 0.013);          // orbites
        Z += 0.0055 * bell(Y - 0.036, 0.009) * bell(X, 0.055) + 0.004 * bell(ax - 0.043, 0.016) * bell(Y + 0.012, 0.018);          // arcades, pommettes
        const n = Y > -0.026 ? clamp((0.03 - Y) / 0.056, 0, 1) : clamp(1 - (-0.026 - Y) / 0.009, 0, 1); Z += n * 0.024 * bell(X, 0.0075 + 0.0055 * n) + 0.006 * bell(Y + 0.024, 0.008) * bell(ax - 0.012, 0.006);          // nez, ailes du nez
        Z += 0.0065 * bell(Y + 0.049, 0.006) * bell(X, 0.02) + 0.0065 * bell(Y + 0.061, 0.006) * bell(X, 0.018) - 0.004 * bell(Y + 0.0552, 0.003) * bell(X, 0.022) + 0.01 * bell(Y + 0.092, 0.018) * bell(X, 0.026);          // lèvres, menton
      }
      const hr = Y > 0.062 || (Z < -0.01 && Y > -0.055); if (hr) { const k = 1.045; X *= k; Z *= k; } return [X, Y + CY, Z];
    };
    const col = (x, y0, z) => {
      const y = y0 - CY, ax = Math.abs(x); if (y > 0.064 || (z < -0.012 && y > -0.055) || (ax > 0.06 && z < 0.014 && y > -0.005)) return HR;
      if (z > 0.05 && y < -0.043 && y > -0.068 && ax < 0.025 - Math.abs(y + 0.055) * 0.6) return Math.abs(y + 0.0552) < 0.0022 ? dk(LIP, 0.35) : LIP;
      const sm = w.beard && y < -0.034 && !(y > -0.045 && ax < 0.008) ? w.beard * clamp((-0.03 - y) / 0.012, 0, 1) : 0, red = 0.06 * bell(ax - 0.042, 0.018) * bell(y + 0.016, 0.02), sh0 = 1 - 0.22 * bell(ax - 0.032, 0.02) * bell(y - 0.016, 0.014);
      return [0, 1, 2].map((i) => mix(SK[i] * sh0 * (i ? 1 - red * 2 : 1 + red), HR[i], sm));
    };
    L.push([sheet(nn(38), nn(40), shape, true), col], [new THREE.CylinderGeometry(0.044, 0.051, 0.15, 18).translate(0, 0.012, -0.018), dk(SK, 0.9)]);
    for (const s of [1, -1]) {
      const ex = s * 0.032, ey = CY + 0.016, ez = 0.0705; L.push([ball(0.0128, ex, ey, ez, 1, 1, 1, 16), [0.86, 0.85, 0.83]], [ball(0.0066, ex - s * 0.0006, ey - 0.0004, ez + 0.0072, 1, 1, 0.9, 12), rgbOf(0x3b2414)], [ball(0.0034, ex - s * 0.0006, ey - 0.0004, ez + 0.0114, 1, 1, 0.75, 8), [0.01, 0.01, 0.012]]);
      L.push([new THREE.SphereGeometry(0.0142, 16, 6, 0, TAU, 0, 1.28).rotateX(0.28).translate(ex, ey, ez), dk(SK, 0.86)], [new THREE.SphereGeometry(0.0138, 16, 5, 0, TAU, 0, 1.12).rotateX(Math.PI - 0.12).translate(ex, ey, ez), dk(SK, 0.92)]);          // paupières
      L.push([rod([s * 0.018, CY + 0.036, 0.0935], [s * 0.034, CY + 0.0405, 0.0885], 0.0034, 6), HR], [rod([s * 0.034, CY + 0.0405, 0.0885], [s * 0.049, CY + 0.036, 0.0745], 0.0028, 6), HR]);
      L.push([ball(0.027, s * 0.079, CY + 0.004, -0.008, 0.32, 1.12, 0.72, 14), SK], [ball(0.017, s * 0.0855, CY + 0.007, -0.005, 0.26, 1.1, 0.7, 10), dk(SK, 0.7)]);
    }
    if (w.tail) { L.push([ball(0.03, 0, CY + 0.012, -0.118, 1, 1, 0.9), HR]); for (let i = 0; i < 5; i++) L.push([ball(0.03 - i * 0.0035, 0, CY - 0.012 - i * 0.034, -0.135 - Math.sin(i * 0.8) * 0.012, 0.85, 1.25, 0.7), HR]); L.push([new THREE.TorusGeometry(0.02, 0.007, 6, 12).rotateX(0.5).translate(0, CY + 0.006, -0.122), [0.02, 0.02, 0.025]]); }
    if (w.set) {          // casque audio : coquilles, coussinets, arceau par-dessus la casquette, micro devant la bouche
      const BK = [0.025, 0.027, 0.032], GR = [0.2, 0.21, 0.23]; for (const s of [1, -1]) L.push([new THREE.CylinderGeometry(0.035, 0.039, 0.024, 20).rotateZ(-s * Math.PI / 2).scale(1, 1.18, 1).translate(s * 0.103, CY + 0.004, -0.006), BK], [new THREE.CylinderGeometry(0.036, 0.036, 0.016, 20).rotateZ(Math.PI / 2).scale(1, 1.15, 0.98).translate(s * 0.087, CY + 0.004, -0.006), GR], [new THREE.CylinderGeometry(0.02, 0.02, 0.004, 16).rotateZ(Math.PI / 2).translate(s * 0.1165, CY + 0.004, -0.006), GR]);
      const T0 = new THREE.CatmullRomCurve3([0, 0.35, 0.75, 1.1, Math.PI / 2, Math.PI - 1.1, Math.PI - 0.75, Math.PI - 0.35, Math.PI].map((a) => V(Math.cos(a) * 0.108, CY + 0.03 + Math.sin(a) * 0.124, -0.012))); L.push([new THREE.TubeGeometry(T0, 28, 0.009, 8).scale(1, 1, 1), BK]);
      L.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.106, CY - 0.015, 0.012), V(0.092, CY - 0.05, 0.062), V(0.05, CY - 0.062, 0.1)]), 12, 0.0032, 6), BK], [ball(0.0095, 0.045, CY - 0.062, 0.103, 1.3, 1, 1), BK]);
    }
    return merge(L);
  }
  /* casquette : calotte à six pans, bouton, œillets, visière galbée */
  function cap() {
    if (CAP) return CAP; const CY = 0.118, W = [1, 1, 1], S = [0.55, 0.55, 0.55];
    const L = [[sheet(nn(11), nn(36), (u, v) => { const a = u * TAU, t = v * 1.45, k = 1 - 0.018 * Math.pow(Math.abs(Math.cos(a * 3)), 24) * Math.sin(t); return [Math.sin(a) * Math.sin(t) * 0.0885 * k, CY + 0.045 + Math.cos(t) * 0.094 * k, Math.cos(a) * Math.sin(t) * 0.108 * k - 0.004]; }, true), W]];
    for (const [d, c] of [[0, W], [-0.0045, S]]) L.push([sheet(8, 20, (u, v) => { const a = (u - 0.5) * 2.5, r = 0.1 + v * 0.066 * Math.pow(Math.max(0, Math.cos(a * 0.62)), 0.6); return [Math.sin(a) * r * 0.86, CY + 0.055 + d - v * 0.014 - 0.03 * Math.pow(Math.abs(Math.sin(a) * r / 0.1), 2) * v * 0.75, Math.cos(a) * r * 1.06 - 0.004]; }).scale(1, 1, 1), c]);
    if (L[1][0].attributes.normal.getY(60) < 0) { for (const i of [1, 2]) { const x = L[i][0].index.array; for (let k = 0; k < x.length; k += 3) { const t = x[k]; x[k] = x[k + 1]; x[k + 1] = t; } L[i][0].computeVertexNormals(); } }
    { const x = L[2][0].index.array; for (let k = 0; k < x.length; k += 3) { const t = x[k]; x[k] = x[k + 1]; x[k + 1] = t; } L[2][0].computeVertexNormals(); }          // dessous de la visière
    L.push([ball(0.008, 0, CY + 0.139, -0.004, 1, 0.5, 1), S]); for (let i = 0; i < 6; i++) { const a = (i + 0.5) * Math.PI / 3, t = 0.62; L.push([ball(0.004, Math.sin(a) * Math.sin(t) * 0.0885, CY + 0.045 + Math.cos(t) * 0.094, Math.cos(a) * Math.sin(t) * 0.108 - 0.004, 1, 0.5, 1, 6), S]); }
    return (CAP = merge(L));
  }
  /* ce qui pend à la ceinture : radio et son antenne, sacoche à outils ; repère du bassin */
  function belt() {
    if (BELT) return BELT; const BK = [0.025, 0.026, 0.03], ST = [0.6, 0.62, 0.66], b = (w, h, d, x, y, z, c, r) => [new THREE.BoxGeometry(w, h, d).rotateY(r || 0).translate(x, y, z), c];
    return (BELT = merge([b(0.055, 0.1, 0.03, -0.1, 0.07, -0.125, BK, 0.45), b(0.034, 0.024, 0.004, -0.108, 0.09, -0.142, [0.25, 0.5, 0.35], 0.45), [rod([-0.118, 0.115, -0.118], [-0.118, 0.21, -0.12], 0.0035, 6), BK], b(0.012, 0.1, 0.09, 0.172, 0.02, -0.01, [0.1, 0.075, 0.05]), b(0.02, 0.07, 0.08, 0.178, 0.0, -0.01, [0.13, 0.1, 0.065]),
      [rod([0.18, 0.03, 0.012], [0.182, 0.1, 0.014], 0.0055, 6), ST], [rod([0.18, 0.03, -0.012], [0.182, 0.085, -0.012], 0.008, 6), [0.65, 0.08, 0.08]], [rod([0.18, 0.03, -0.034], [0.182, 0.09, -0.036], 0.0065, 6), [0.8, 0.55, 0.05]]]));
  }

  /* ---------- le tissu peint (1024 × 1024) : buste en haut (dos aux bords, poitrine au milieu), manche en bas à gauche, jambe en bas à droite.
     Un second dessin en gris donne le relief : coutures, poches, plis ---------- */
  const hx = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6), shade = (n, k) => { const f = (s) => clamp(Math.round(((n >> s) & 255) * k + (k > 1 ? (k - 1) * 40 : 0)), 0, 255); return (f(16) << 16) | (f(8) << 8) | f(0); };
  const TB = 448;          // bas de la zone du buste
  function cloth(x, bump, fit, top, acc, br) {          // br : marque cousue sur la poitrine et dans le dos (04a-marques.js)
    const rnd = (i) => { const v = Math.sin(i * 91.7) * 43758.5453; return v - Math.floor(v); }, G = (v) => 'rgb(' + v + ',' + v + ',' + v + ')';
    const F = (c, X, Y, W, H, g) => { x.fillStyle = bump ? G(g == null ? 128 : g) : hx(c); x.fillRect(X, Y, W, H); };
    const line = (P, c, w, g, dash) => { x.strokeStyle = bump ? G(g == null ? 70 : g) : c; x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); x.setLineDash([]); };
    const pant = fit ? 0x2b2f38 : 0x1b2130, shirt = fit ? 0xdfe3e8 : top, two = Math.abs(((acc >> 8) & 255) - ((top >> 8) & 255)) < 30 ? 0xf2f4f7 : acc, SEW = 'rgba(0,0,0,.35)', dash = [5, 4];
    /* buste : de haut (col, y = 0) en bas (entrejambe, y = 448) ; ceinture vers y = 300 */
    F(shirt, 0, 0, 1024, TB); F(pant, 0, 318, 1024, TB - 318);
    F(fit ? top : two, 0, 0, 1024, fit ? 44 : 92); if (fit) { F(top, 236, 0, 40, 300); F(top, 748, 0, 40, 300); }
    line([[0, fit ? 44 : 92], [1024, fit ? 44 : 92]], SEW, 2, 60); if (!fit) line([[0, 98], [1024, 98]], 'rgba(255,255,255,.35)', 1.5, 100, dash);
    for (const X of [256, 768]) line([[X, 0], [X, 300]], SEW, 2, 70);          // coutures des flancs
    if (fit) {          // chemise : boutonnage, poche, badge
      line([[512, 0], [512, 296]], 'rgba(0,0,0,.25)', 2, 90); for (let i = 0; i < 6; i++) { x.fillStyle = bump ? G(200) : '#7d8590'; x.beginPath(); x.arc(505, 58 + i * 42, 4, 0, 7); x.fill(); }
      line([[468, 20], [500, 170], [512, 176], [524, 170], [556, 20]], bump ? '' : hx(top), 5, 170); F(0xf6f7f9, 488, 176, 48, 62, 175); F(top, 488, 176, 48, 14, 175); F(0x8a6a50, 496, 196, 14, 18, 175); F(0x9aa2ae, 514, 198, 16, 4, 175); F(0x9aa2ae, 514, 208, 16, 4, 175);
    } else {          // combinaison : fermeture, poches de poitrine, manches surpiquées
      F(shade(top, 0.62), 503, 0, 18, 300, 150); line([[512, 0], [512, 300]], '#c9ced6', 5, 230, [3, 3]); F(0xc9ced6, 507, 66, 10, 22, 235);
      for (const X of [398, 560]) { F(shade(top, 0.9), X, 128, 66, 74, 150); F(shade(top, 0.78), X, 122, 66, 20, 168); line([[X, 128], [X, 202], [X + 66, 202], [X + 66, 128]], SEW, 2, 60); line([[X + 4, 142], [X + 62, 142]], 'rgba(255,255,255,.35)', 1.5, 100, dash); }
      F(0xf2f4f7, 566, 100, 54, 16, 160); x.fillStyle = bump ? G(160) : '#30343c'; x.fillRect(572, 105, 30, 6);          // étiquette au nom
    }
    if (!bump && br >= 0) { Marques.draw(x, br, fit ? 600 : 530, fit ? 58 : 34, 132, 44, false); for (const X of [-150, 874]) Marques.draw(x, br, X, 122, 300, 100, false); }
    F(0x101216, 0, 296, 1024, 24, 175); F(0xaab0b8, 496, 293, 32, 30, 210); F(0x101216, 502, 299, 20, 18, 175); for (const X of [150, 360, 660, 870]) F(pant, X, 290, 12, 36, 190);          // ceinture, boucle, passants
    line([[512, 322], [512, TB]], SEW, 2, 60); for (const s of [-1, 1]) line([[512 + s * 90, 324], [512 + s * 150, 372]], SEW, 3, 50);          // braguette, poches
    for (const X of [70, 878]) { F(shade(pant, 1.25), X, 344, 76, 70, 150); line([[X, 344], [X, 414], [X + 76, 414], [X + 76, 344], [X, 344]], SEW, 2, 60); }          // poches arrière
    /* manche : x 0 à 512 (l'arrière du bras aux bords), y 448 (épaule) à 1024 (poignet) */
    F(shirt, 0, TB, 512, 576); if (!fit) { F(two, 0, TB, 512, 120); line([[0, 568], [512, 568]], SEW, 2, 60); F(top, 0, 596, 512, 12); F(two, 0, 596, 512, 7); } else F(top, 0, 960, 512, 12);
    F(shade(shirt, 0.8), 0, 976, 512, 48, 160); line([[0, 974], [512, 974]], SEW, 3, 50); line([[0, 982], [512, 982]], 'rgba(255,255,255,.3)', 1.5, 110, dash); line([[256, TB], [256, 974]], SEW, 2, 80);
    /* jambe : x 512 à 1024 (l'arrière aux bords, le devant à 768) ; bande sur le côté, poche cargo, genouillère */
    F(pant, 512, TB, 512, 576); for (const X of [640, 896]) { if (!fit) F(top, X - 9, TB, 18, 576); line([[X - 11, TB], [X - 11, 1024]], SEW, 2, 70); line([[X + 11, TB], [X + 11, 1024]], SEW, 2, 70); }
    for (const X of [604, 860]) { F(shade(pant, 1.22), X, 590, 72, 92, 155); F(shade(pant, 1.45), X, 584, 72, 24, 175); line([[X, 590], [X, 682], [X + 72, 682], [X + 72, 590]], SEW, 2, 50); }
    if (!fit) { F(0x0d0f14, 700, 716, 136, 132, 170); line([[700, 716], [836, 716], [836, 848], [700, 848], [700, 716]], 'rgba(255,255,255,.25)', 2, 80, dash); for (let i = 0; i < 4; i++) line([[712, 740 + i * 28], [824, 740 + i * 28]], 'rgba(255,255,255,.08)', 3, 90); }
    line([[512, 1006], [1024, 1006]], SEW, 2, 60);
    /* plis (en éventail autour du coude et du genou, au-dessus de la ceinture), grain du tissu, taches d'huile */
    const fold = (X, Y, w, h, k, i) => { const g = x.createLinearGradient(0, Y - h, 0, Y + h); g.addColorStop(0, bump ? 'rgba(128,128,128,0)' : 'rgba(255,255,255,0)'); g.addColorStop(0.35, bump ? 'rgba(210,210,210,' + k * 3 + ')' : 'rgba(255,255,255,' + k * 0.7 + ')'); g.addColorStop(0.65, bump ? 'rgba(40,40,40,' + k * 3 + ')' : 'rgba(0,0,0,' + k + ')'); g.addColorStop(1, bump ? 'rgba(128,128,128,0)' : 'rgba(0,0,0,0)'); x.save(); x.translate(X, Y); x.rotate((rnd(i) - 0.5) * 0.7); x.translate(-X, -Y); x.fillStyle = g; x.beginPath(); x.ellipse(X, Y, w, h, 0, 0, 7); x.fill(); x.restore(); };
    for (let i = 0; i < 26; i++) { fold(rnd(i) * 512, 660 + rnd(i + 0.4) * 170, 40 + rnd(i + 0.2) * 60, 7 + rnd(i + 0.6) * 8, 0.17, i); fold(512 + rnd(i + 7) * 512, 700 + rnd(i + 7.4) * 280, 40 + rnd(i + 0.8) * 60, 7 + rnd(i + 0.1) * 9, 0.2, i + 40); }
    for (let i = 0; i < 22; i++) { fold(rnd(i + 3) * 1024, 228 + rnd(i + 3.3) * 60, 50 + rnd(i) * 60, 6 + rnd(i + 0.3) * 8, 0.16, i + 80); fold(rnd(i + 5) * 1024, 60 + rnd(i + 5.3) * 200, 30 + rnd(i) * 70, 8 + rnd(i + 0.7) * 10, 0.08, i + 120); }
    x.globalAlpha = bump ? 0.12 : 0.05; for (let i = 0; i < 5000; i++) { x.fillStyle = rnd(i) > 0.5 ? '#fff' : '#000'; x.fillRect(rnd(i + 0.11) * 1024, rnd(i + 0.77) * 1024, i & 1 ? 3 : 1, i & 1 ? 1 : 3); } x.globalAlpha = 1;
    if (!bump && !fit) for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(20,18,16,' + (0.05 + rnd(i + 0.9) * 0.1) + ')'; x.beginPath(); x.ellipse(560 + rnd(i + 11) * 420, 640 + rnd(i + 12) * 260, 6 + rnd(i) * 16, 5 + rnd(i + 2) * 9, rnd(i) * 3, 0, 7); x.fill(); }
  }
  /* une toile par tenue, gardée d'une construction du garage à l'autre ; repeinte quand les couleurs de l'écurie changent */
  const TEX = {};
  function fabric(fit, bump) {
    const k = fit + (bump ? 'b' : ''); if (TEX[k]) return TEX[k];
    const c = document.createElement('canvas'); c.width = c.height = 1024; const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (bump) cloth(c.getContext('2d'), true, fit, 0x888888, 0x888888); else t.colorSpace = THREE.SRGBColorSpace;
    return (TEX[k] = { c, t, sig: '' });
  }
  function dress(m, top, capC, br) {
    if (m.p) return; const f = fabric(WHO[m.i].fit), s = top + '|' + capC + '|' + br + '|' + Marques.ready; m.mats.cap.color.setHex(capC); if (f.sig === s) return;
    f.sig = s; f.q = [WHO[m.i].fit, top, capC, br]; cloth(f.c.getContext('2d'), false, WHO[m.i].fit, top, capC, br); f.t.needsUpdate = true;
  }

  Miroir.change(() => { for (const k in TEX) { const f = TEX[k]; if (f.q) { cloth(f.c.getContext('2d'), false, ...f.q); f.t.needsUpdate = true; } } });

  /* ---------- la peau : anneaux de tissu le long du buste et des membres ---------- */
  const NT = 28, NL = 16;
  /* buste : hauteur au-dessus du bassin, demi-largeur, devant, derrière, ligne de la toile */
  const TORSO = [[-0.172, 0.004, 0.004, 0.004, 446], [-0.165, 0.06, 0.05, 0.06, 442], [-0.14, 0.115, 0.085, 0.1, 430], [-0.09, 0.158, 0.11, 0.128, 400], [-0.03, 0.17, 0.115, 0.13, 368], [0.02, 0.165, 0.11, 0.118, 340], [0.048, 0.16, 0.107, 0.11, 322], [0.052, 0.164, 0.111, 0.114, 319], [0.084, 0.162, 0.11, 0.112, 297], [0.088, 0.16, 0.109, 0.111, 295], [0.1, 0.17, 0.12, 0.118, 288], [0.13, 0.172, 0.123, 0.12, 270], [0.18, 0.169, 0.118, 0.117, 238], [0.24, 0.172, 0.12, 0.119, 204], [0.3, 0.181, 0.127, 0.124, 170], [0.36, 0.19, 0.131, 0.127, 134], [0.41, 0.194, 0.126, 0.125, 104], [0.45, 0.189, 0.115, 0.118, 80], [0.485, 0.17, 0.099, 0.108, 58], [0.512, 0.135, 0.083, 0.096, 40], [0.532, 0.095, 0.07, 0.085, 26], [0.542, 0.074, 0.062, 0.076, 20], [0.575, 0.069, 0.064, 0.072, 6], [0.582, 0.064, 0.06, 0.067, 2], [0.565, 0.056, 0.052, 0.06, 2]];
  /* rayon d'un membre selon la distance à l'épaule ou à la hanche */
  const ARM = [[-0.062, 0.006], [-0.056, 0.034], [-0.036, 0.051], [-0.01, 0.064], [0.04, 0.069], [0.12, 0.065], [0.22, 0.058], [0.29, 0.055], [0.36, 0.054], [0.46, 0.046], [0.515, 0.042], [0.52, 0.046], [0.555, 0.045], [0.56, 0.03]], LEG = [[-0.07, 0.04], [-0.03, 0.082], [0.03, 0.095], [0.12, 0.094], [0.26, 0.083], [0.38, 0.075], [0.44, 0.075], [0.52, 0.073], [0.62, 0.07], [0.74, 0.063], [0.8, 0.061], [0.835, 0.064], [0.862, 0.062], [0.868, 0.045]];
  const rad = (T, s) => { let i = 0; while (i < T.length - 2 && s > T[i + 1][0]) i++; const a = T[i], b = T[i + 1]; return mix(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]), 0, 1)); };
  const rows = (T, l1) => { const R = T.map((r) => r[0]); for (let s = -0.03; s < T[T.length - 1][0]; s += Math.abs(s - l1) < 0.13 ? 0.018 : 0.045) if (!R.some((v) => Math.abs(v - s) < 0.006)) R.push(s); return R.sort((a, b) => a - b); };
  const L1 = { arm: [0.29, 0.27], leg: [0.44, 0.43] }, RA = rows(ARM, L1.arm[0]), RL = rows(LEG, L1.leg[0]);
  function skin() {
    const nv = TORSO.length * (NT + 1) + 2 * (RA.length + RL.length) * (NL + 1), g = new THREE.BufferGeometry(), uv = new Float32Array(nv * 2), ix = []; let o = 0;
    const strip = (nr, n, U, W, flip) => { for (let j = 0; j < nr; j++) for (let i = 0; i <= n; i++) { uv[(o + j * (n + 1) + i) * 2] = U(i / n); uv[(o + j * (n + 1) + i) * 2 + 1] = 1 - W(j) / 1024; if (j && i) { const a = o + (j - 1) * (n + 1) + i - 1, b = a + n + 1; if (flip) ix.push(a, a + 1, b, a + 1, b + 1, b); else ix.push(a, b, a + 1, a + 1, b, b + 1); } } o += nr * (n + 1); };
    strip(TORSO.length, NT, (u) => u, (j) => TORSO[j][4], true);
    for (let k = 0; k < 2; k++) { strip(RA.length, NL, (u) => 0.002 + u * 0.496, (j) => mix(450, 1022, clamp((RA[j] + 0.062) / 0.622, 0, 1)), false); strip(RL.length, NL, (u) => 0.502 + u * 0.496, (j) => mix(450, 1022, clamp((RL[j] + 0.07) / 0.938, 0, 1)), false); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  }
  const CS = [NT, NL].map((n) => Array.from({ length: n + 1 }, (_, i) => [-Math.sin(i / n * TAU), -Math.cos(i / n * TAU)]));
  const T1 = V(0, 0, 0), T2 = V(0, 0, 0), T = V(0, 0, 0), X1 = V(0, 0, 0), Z1 = V(0, 0, 0), O = V(0, 0, 0);
  /* membre de a à b par le coude ou le genou k (dir : vers où il pointe ; +1 : le genou, sur le devant ; −1 : le coude, à l'arrière) */
  function limb(pos, nor, o, R, tab, l1, a, k, b, dir, face) {
    T1.subVectors(k, a); const n1 = T1.length() || 1e-4; T1.divideScalar(n1); T2.subVectors(b, k); const n2 = T2.length() || 1e-4; T2.divideScalar(n2);
    const bend = Math.acos(clamp(T1.dot(T2), -1, 1)), d = 0.055; let w = o * 3;
    for (let j = 0; j < R.length; j++) {
      const s = R[j], q = s - l1, r0 = rad(tab, s), dr = (rad(tab, s + 0.006) - rad(tab, s - 0.006)) / 0.012;
      if (q < -d) { O.copy(k).addScaledVector(T1, q * (n1 / l1)); T.copy(T1); } else if (q > d) { O.copy(k).addScaledVector(T2, q); T.copy(T2); } else { const t = (q + d) / (2 * d); O.copy(k).addScaledVector(T1, -d * (1 - t) * (1 - t)).addScaledVector(T2, d * t * t); T.copy(T1).multiplyScalar(1 - t).addScaledVector(T2, t).normalize(); }
      Z1.copy(dir).addScaledVector(T, -dir.dot(T)).normalize().multiplyScalar(face); X1.crossVectors(Z1, T);
      const jn = bell(q, 0.07) * Math.min(1, bend / 1.6), wr = (0.012 + 0.03 * bell(q, 0.12)) * (s > 0.02 ? 1 : 0);
      for (let i = 0; i <= NL; i++) {
        const [cx, cz] = CS[1][i], out = cz * face, f = r0 * (1 + jn * (out > 0 ? 0.2 * out : 0.1 * out)), z0 = s * 88 + 2.2 * cx + 1.3 * cz, wv = wr * Math.sin(z0) * r0, dw = wr * 88 * Math.cos(z0) * r0, r = f + wv, sl = -(dr + dw * 0.7), px = X1.x * cx + Z1.x * cz, py = X1.y * cx + Z1.y * cz, pz = X1.z * cx + Z1.z * cz;
        pos[w] = O.x + px * r; pos[w + 1] = O.y + py * r; pos[w + 2] = O.z + pz * r; const nx = px + T.x * sl, ny = py + T.y * sl, nz = pz + T.z * sl, nn = Math.hypot(nx, ny, nz) || 1; nor[w] = nx / nn; nor[w + 1] = ny / nn; nor[w + 2] = nz / nn; w += 3;
      }
    }
    return o + R.length * (NL + 1);
  }

  /* un personnage : la peau habillée, la tête, la casquette, les mains, les chaussures, la ceinture ; accrochés à un groupe placé au sol */
  function make(mat, i) {
    const w = WHO[i % 3], o = { root: new THREE.Group(), i: i % 3 }, st = mat(0xffffff, 0.62); st.vertexColors = true; const body = mat(0xffffff, 0.88); body.map = fabric(w.fit).t; if (body.isMeshStandardMaterial) { body.bumpMap = fabric(w.fit, true).t; body.bumpScale = 2.2; }
    const cp = mat(0x111827, 0.8); cp.vertexColors = true; o.mats = { top: body, cap: cp, part: st };
    const add = (g, m, p) => { const k = SHADOW(new THREE.Mesh(g, m)); (p || o.root).add(k); return k; };
    o.skin = add(skin(), body); o.head = add(head(w), st); o.cap = add(cap(), cp, o.head); o.belt = add(belt(), st);
    o.L = [1, -1].map((s) => ({ s, hand: add(hand('rest', -s), st), foot: add(boot(0), st), wrist: V(0, 0, 0), knee: V(0, 0, 0), kind: 'rest', want: V(0, 0, 0) })); return o;
  }
  /* articulation du milieu (coude, genou) : os de longueurs l1 et l2 entre a et b, plié du côté de `pole` ; b est ramené à portée. dir : vers où elle pointe */
  function joint(a, b, l1, l2, pole, out, dir) {
    C.subVectors(b, a); let d = C.length(); const mx = (l1 + l2) * 0.995; if (d > mx) { C.multiplyScalar(mx / d); b.copy(a).add(C); d = mx; }
    C.divideScalar(d || 1); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    dir.copy(pole).addScaledVector(C, -pole.dot(C)).normalize(); return out.copy(a).addScaledVector(C, x).addScaledVector(dir, h);
  }
  const P = { sh: V(0, 0, 0), el: V(0, 0, 0), hp: V(0, 0, 0), ft: V(0, 0, 0), pl: V(0, 0, 0), dr: V(0, 0, 0), up: V(0, 0, 0), sd: V(0, 0, 0), fw: V(0, 0, 0) }, EU = new THREE.Euler(0, 0, 0, 'YXZ');
  const setV = (v, a) => v.set(a[0], a[1], a[2]);
  /* o : { x, z, yaw, hip [x, y, z], lean, twist, roll, look [haut-bas, gauche-droite], out (coudes écartés),
           hands (gauche, droite) : [x, y, z] le poignet, main au repos, ou { p : point tenu, f : vers où vont les doigts, n : vers où regarde la paume, k : prise },
           feet [[x, y, z, bascule, talon levé et orteils à plat], …] }, dans le repère du personnage (x vers sa gauche, y haut, z devant) */
  function pose(m, o) {
    if (m.p) return poseCorps(m, o); let L = o; for (let k = 0; k < 7; k++) {          // bras trop court : il se penche et avance le bassin, au lieu de tenir l'objet à distance
      put(m, L); let e = 0; for (const l of m.L) e = Math.max(e, l.want.distanceTo(l.wrist)); if (e < 0.004) return;
      L = Object.assign({}, L, { lean: (L.lean || 0) + e * 1.1, hip: [L.hip[0], L.hip[1] - e * 0.12, L.hip[2] + e * 0.55] });
    }
  }
  /* ---------- le vrai corps ---------- */
  const PRISE = { grip: 'tient', cup: 'large', flat: 'plat', rest: 'repos', point: 'pointe' }, PV = [0, 1].map(() => new THREE.Vector3());
  /* qui travaille là, dans ce sport : 0 celui qui serre, 1 son collègue, 2 celui qui suit la voiture sur sa tablette */
  function fiche(cat, i, c1, c2, logos) {
    const T = Profils.E[Profils.cle(cat)], n = T.length, lit = Math.max(0, T.findIndex((r) => /tablette|radio|montre|bras_croises/.test(r[2]))), k = i === 2 ? lit : T.map((r, j) => j).filter((j) => j !== lit)[i % Math.max(1, n - 1)], q = k == null ? lit + n * (i + 1) : n < 3 && i === 1 ? k + n : k;
    const L = Profils.equipe(cat, q, { c1, c2, c3: 0xf0f2f5, logos }), t = L.tenue; if (L.coiffe && L.coiffe.type === 'integral') L.coiffe = i === 1 ? '' : { type: 'casquette', c1: L.coiffe.c1, c2: L.coiffe.c2, logo: L.coiffe.logo };
    if (i < 2 && t.gants == null && /^(meca|pilote)/.test(t.type)) t.gants = 0x1b1d22; if (i === 2) t.gants = null; if (L.cheveux === 'long') L.cheveux = 'queue'; return L;          // cheveux attachés à l'atelier
  }
  /* met (ou retire, sans fiche) le vrai corps ; il n'est refait que si la fiche change. Vrai s'il vient d'être fait */
  function habille(m, look, ombre) {
    const s = look ? JSON.stringify(look) + ombre + Perso.finOn() : ''; if (m.ps === s) return false; m.ps = s; const t = m.p ? m.p.t : null; if (m.p) m.p.dispose(); m.p = null;
    if (look) { const p = m.p = Perso.make(look, t == null ? null : { t }); p.lod(1); p.ombre(!!ombre); m.root.add(p.root); }
    for (const k of [m.skin, m.head, m.belt, ...m.L.flatMap((l) => [l.hand, l.foot])]) k.visible = !m.p; return !!look;
  }
  /* la même pose, menée par les mains, les pieds et le bassin ; il se penche tant que la main n'est pas sur l'objet, et le genou d'appui descend jusqu'au sol */
  function poseCorps(m, o) {
    const p = m.p, s = p.s, now = performance.now() / 1000, dt = clamp(now - (m.vu || now), 0, 0.1); m.vu = now; m.root.visible = true; m.root.position.set(o.x, o.y || 0, o.z); m.root.rotation.y = o.yaw || 0;
    let ln = o.lean || 0, hy = o.hip[1], hz = o.hip[2]; const tw = o.twist || 0, lk = o.look || [0, 0], out = o.out == null ? 0.5 : o.out, kn = !!o.feet[0][4], G = m.L.map(() => null);
    for (let n = 0; n < 7; n++) {
      const q = { hip: [o.hip[0] / s, hy - 0.955, hz / s], hipR: [ln * 0.35, tw * 0.3, 0], sp: [ln * 0.78, tw * 0.7, o.roll || 0], hd: [lk[0] - ln * 0.48, lk[1], 0], ey: [0, 0] };
      m.L.forEach((l, i) => {
        const g = l.s, k = g > 0 ? 'L' : 'R', H = o.hands[i], F = o.feet[i], el = [out, -0.8, -0.5]; G[i] = null;
        if (Array.isArray(H)) q['a' + k] = { r: 'r', k: 1, t: [H[0] * g, H[1], H[2]], g: 'repos', p: el };
        else { const f = PV[0].set(...H.f).normalize(), nz = PV[1].set(...H.n).normalize(), b = H.k === 'point' ? [-0.088 * s, 0.018 * s] : H.k === 'flat' ? [0, 0.012 * s] : [0, 0]; G[i] = [H.p[0] + f.x * b[0] + nz.x * b[1], H.p[1] + f.y * b[0] + nz.y * b[1], H.p[2] + f.z * b[0] + nz.z * b[1]]; q['a' + k] = { r: 'r', k: 1, palm: 1, t: [G[i][0] * g, G[i][1], G[i][2]], f: [f.x * g, f.y, f.z], n: [nz.x * g, nz.y, nz.z], g: PRISE[H.k || 'grip'], p: el }; }
        q['l' + k] = F[4] ? { t: [F[0] * g / s, F[1] / s, F[2] / s + 0.06], pitch: 1.15, kx: 0.1, ky: -0.6 } : { t: [F[0] * g / s, F[1] / s, F[2] / s], pitch: F[3] || 0, yaw: 0.12 };
      });
      p.pose(q); let e = 0, g = 0, bas = 0; m.L.forEach((l, i) => {
        l.gap = 0; if (!G[i]) return; const k = l.s > 0 ? 'L' : 'R'; p.paume(k, D); m.root.worldToLocal(D); PV[0].set(...G[i]).sub(D); l.gap = PV[0].length(); if (l.gap > g) { g = l.gap; p.bones['arm' + k].getWorldPosition(PV[1]); m.root.worldToLocal(PV[1]); e = PV[0].dot(D.sub(PV[1])) < 0 ? -g : g; }          // trop loin : il se penche ; trop près : il se redresse et recule
      });
      if (kn) { p.bones.shinL.getWorldPosition(D); bas = D.y - m.root.position.y - 0.062 * s; } if (g < 0.006 && Math.abs(bas) < 0.006) break; ln += e * (e < 0 ? 0.8 : 1.5); hz += e * 0.7; hy += (kn ? -bas : -Math.max(0, e) * 0.12);
    }
    p.t += dt; p.traits(dt);
  }
  function put(m, o) {
    m.root.visible = true; m.root.position.set(o.x, o.y || 0, o.z); m.root.rotation.y = o.yaw || 0;
    const [hx0, hy, hz] = o.hip, ln = o.lean || 0, tw = o.twist || 0, G0 = m.skin.geometry, pos = G0.attributes.position.array, nor = G0.attributes.normal.array;
    /* buste : le bassin prend un tiers de l'inclinaison, la taille et le dos se courbent pour le reste */
    let k = 0, y0 = 0; O.set(hx0, hy, hz); Q.setFromEuler(EU.set(ln * 0.35, tw * 0.3, 0)); O.addScaledVector(P.up.set(0, 1, 0).applyQuaternion(Q), TORSO[0][0]); y0 = TORSO[0][0]; const sh0 = P.sh.clone();
    for (let j = 0; j < TORSO.length; j++) {
      const [h, a, f, b] = TORSO[j], u = ss((h + 0.02) / 0.4); Q.setFromEuler(EU.set(ln * (0.35 + 0.78 * u), tw * (0.3 + 0.7 * u), (o.roll || 0) * u)); P.up.set(0, 1, 0).applyQuaternion(Q); P.sd.set(1, 0, 0).applyQuaternion(Q); P.fw.set(0, 0, 1).applyQuaternion(Q);
      O.addScaledVector(P.up, h - y0); y0 = h; if (h === 0.45) sh0.copy(O); const p = TORSO[Math.max(0, j - 1)], q = TORSO[Math.min(TORSO.length - 1, j + 1)], dh = Math.max(0.004, q[0] - p[0]), sa = (q[1] - p[1]) / dh, sb = (q[2] + q[3] - p[2] - p[3]) / 2 / dh, last = j > TORSO.length - 3;
      for (let i = 0; i <= NT; i++) {
        const [cx, cz] = CS[0][i], B = cz > 0 ? f : b, wv = h > 0.1 && h < 0.36 ? 0.004 * Math.sin(h * 120 + 3 * cx + cz * 2) * bell(h - 0.14, 0.12) : 0, X = cx * (a + wv), Z = cz * (B + wv), nx = cx / Math.max(0.01, a) , nz = cz / Math.max(0.01, B), nn = Math.hypot(nx, nz) || 1, sl = last ? 0 : -clamp(sa * cx * cx + sb * cz * cz, -6, 6);
        pos[k] = O.x + P.sd.x * X + P.fw.x * Z; pos[k + 1] = O.y + P.sd.y * X + P.fw.y * Z; pos[k + 2] = O.z + P.sd.z * X + P.fw.z * Z;
        const ax = P.sd.x * nx / nn + P.fw.x * nz / nn + P.up.x * sl, ay = P.sd.y * nx / nn + P.fw.y * nz / nn + P.up.y * sl, az = P.sd.z * nx / nn + P.fw.z * nz / nn + P.up.z * sl, al = Math.hypot(ax, ay, az) || 1; nor[k] = ax / al; nor[k + 1] = ay / al; nor[k + 2] = az / al; k += 3;
      }
    }
    k /= 3; m.head.position.copy(O).addScaledVector(P.up, 0.03).addScaledVector(P.fw, 0.012); const lk = o.look || [0, 0]; m.head.rotation.set(ln * 0.4 + lk[0], tw + lk[1], 0, 'YXZ');
    m.belt.position.set(hx0, hy, hz); m.belt.rotation.set(ln * 0.38, tw * 0.3, 0, 'YXZ'); Q2.setFromEuler(EU.set(ln * 1.1, tw, o.roll || 0));
    m.L.forEach((l, n) => {
      const s = l.s, H = o.hands[n], F = o.feet[n], free = Array.isArray(H), kind = free ? 'rest' : H.k || 'grip';
      if (l.kind !== kind) { l.kind = kind; l.hand.geometry = hand(kind, -s); }
      P.sh.set(s * 0.174, -0.008, 0).applyQuaternion(Q2).add(sh0);
      /* l'objet tenu fixe la main, la main fixe le poignet */
      if (free) setV(l.wrist, H); else { P.fw.copy(setV(T, H.f)).normalize(); setV(Z1, H.n).addScaledVector(P.fw, -Z1.dot(P.fw)).normalize(); X1.crossVectors(P.fw, Z1); l.hand.quaternion.setFromRotationMatrix(M4.makeBasis(X1, P.fw, Z1)); setV(O, GC[kind]).applyQuaternion(l.hand.quaternion); setV(l.wrist, H.p).sub(O); }
      l.want.copy(l.wrist); P.pl.set(s * (o.out == null ? 0.5 : o.out), -0.8, -0.5); joint(P.sh, l.wrist, L1.arm[0], L1.arm[1], P.pl, P.el, P.dr); k = limb(pos, nor, k, RA, ARM, L1.arm[0], P.sh, P.el, l.wrist, P.dr, -1);
      l.hand.position.copy(l.wrist); if (free) { P.fw.subVectors(l.wrist, P.el).normalize(); Z1.set(-s, 0, -0.35); Z1.addScaledVector(P.fw, -Z1.dot(P.fw)).normalize(); X1.crossVectors(P.fw, Z1); l.hand.quaternion.setFromRotationMatrix(M4.makeBasis(X1, P.fw, Z1)); }
      /* pied : jamais sous le sol, quelle que soit la bascule */
      const t = F[3] || 0, bt = F[4] ? 1 : 0; let lo = 0; for (const [z, e] of bt ? [[-0.07, 0], [0.095, 0]] : [[-0.08, 0], [0.1, 0], [0.211, 0]]) lo = Math.min(lo, (e - ANK) * Math.cos(t) - z * Math.sin(t));
      P.hp.set(s * 0.088, -0.05, 0).applyAxisAngle(UP, tw * 0.3); P.hp.x += hx0; P.hp.y += hy; P.hp.z += hz; P.ft.set(F[0], Math.max(-lo, F[1] + ANK), F[2]); P.pl.set(s * 0.12, 0.1, 1); joint(P.hp, P.ft, L1.leg[0], L1.leg[1], P.pl, l.knee, P.dr); k = limb(pos, nor, k, RL, LEG, L1.leg[0], P.hp, l.knee, P.ft, P.dr, 1);
      const bg = boot(bt); if (l.foot.geometry !== bg) l.foot.geometry = bg; l.foot.position.copy(P.ft); l.foot.rotation.set(t, s * 0.12, 0, 'YXZ');
    });
    G0.attributes.position.needsUpdate = G0.attributes.normal.needsUpdate = true;
  }

  /* ---------- le tuyau d'air : du pied du pistolet au sol, puis jusqu'à la prise ---------- */
  function hose(mat) {
    const N = 64, S = 7, g = new THREE.BufferGeometry(), ix = []; for (let j = 1; j < N; j++) for (let i = 1; i <= S; i++) { const a = (j - 1) * (S + 1) + i - 1, b = a + S + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * (S + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
    const m = SHADOW(new THREE.Mesh(g, mat)), A = V(0, 0, 0), B = V(0, 0, 0); m.userData.set = (W) => {          // W : points de passage, dans le monde
      const pos = g.attributes.position.array, nor = g.attributes.normal.array, n = W.length - 1, at = (u, out) => { const q = u * n, i = Math.min(n - 1, Math.floor(q)), t = q - i, p0 = W[Math.max(0, i - 1)], p1 = W[i], p2 = W[i + 1], p3 = W[Math.min(n, i + 2)]; const f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); return out.set(f(p0[0], p1[0], p2[0], p3[0]), Math.max(0.011, f(p0[1], p1[1], p2[1], p3[1])), f(p0[2], p1[2], p2[2], p3[2])); };
      let w = 0; for (let j = 0; j < N; j++) { const u = j / (N - 1); at(Math.min(1, u + 0.004), B); at(Math.max(0, u - 0.004), A); T.subVectors(B, A).normalize(); at(u, O); X1.set(T.z, 0, -T.x); if (X1.lengthSq() < 1e-6) X1.set(1, 0, 0); X1.normalize(); Z1.crossVectors(X1, T); for (let i = 0; i <= S; i++) { const a = i / S * TAU, c = Math.cos(a), s = Math.sin(a); for (const [q, e] of [['x', 0], ['y', 1], ['z', 2]]) { const v = X1[q] * c + Z1[q] * s; nor[w + e] = v; pos[w + e] = O[q] + v * 0.0095; } w += 3; } }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; m.userData.end = W[n]; m.userData.start = W[0];
    }; return m;
  }

  /* ---------- les gestes ---------- */
  const toLoc = (x0, z0, yaw, p) => { const dx = p[0] - x0, dz = p[2] - z0, c = Math.cos(yaw), s = Math.sin(yaw); return [dx * c - dz * s, p[1], dx * s + dz * c]; };
  const GUN = { nose: 0.215, grip: [0, -0.095, -0.026], tail: [0, -0.19, -0.036], belly: [0, -0.052, 0.045] };          // pistolet (06f-garage.js) : bout de la douille, poignée, raccord d'air, dessous du corps
  const gv = V(0, 0, 0), onGun = (gun, a) => { gv.set(a[0], a[1], a[2]).applyQuaternion(gun.quaternion).add(gun.position); return [gv.x, gv.y, gv.z]; }, dirGun = (gun, yaw, x, y, z) => { gv.set(x, y, z).applyQuaternion(gun.quaternion); return toLoc(0, 0, yaw, [gv.x, gv.y, gv.z]); };
  const lerp3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  /* 1. à genoux devant le moyeu, pistolet à la main. o : { hub {x, y, z, nut : bout de l'écrou}, side (+1 : flanc gauche), k : avancée du serrage (0 à 1, −1 : rien à serrer), far (0 : au moyeu, 1 : il a reculé), air : prise d'air, line : tuyau } */
  const CUISSE = [-0.1, 0.6, 0.15];          // à genoux, la main libre : à plat sur la cuisse relevée
  function kneel(m, gun, o, t, still) {
    const { hub, side } = o, u = o.k, work = u >= 0, back = ss(o.far || 0), br = still ? 0 : Math.sin(t * 1.5) * 0.006, nx = o.nut != null ? o.nut : hub.nut, face = Math.max(hub.face == null ? nx * side : hub.face, nx * side) * side;
    /* il approche la douille, l'enfonce sur l'écrou, serre (la main encaisse trois à-coups à la fin), recule */
    const w = work ? ss(u / 0.16) * (1 - ss((u - 0.88) / 0.12)) : 0, on = work && u > 0.26 && u < 0.8 && !still, push = work ? ss((u - 0.14) / 0.08) * (1 - ss((u - 0.82) / 0.06)) : 0, hit = on && u > 0.62 ? Math.max(0, Math.sin(u * 95)) * 0.02 : 0;
    const low = clamp((0.66 - hub.y) / 0.36, 0, 1), px = face + side * (0.64 + 0.03 * low + 0.22 * back), pz = hub.z - 0.1 - 0.52 * back, yaw = side > 0 ? -Math.PI / 2 + 0.22 : Math.PI / 2 - 0.22, high = clamp((hub.y - 0.75) / 0.5, 0, 1);
    const at = [nx + side * (GUN.nose + 0.07 * (1 - push) + (on ? Math.sin(t * 150) * 0.0008 : 0)), hub.y, hub.z], rest = [px - side * 0.33, 0.7, pz + 0.1];
    gun.visible = true; gun.position.set(...lerp3(rest, at, w)); gun.rotation.set(0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0); gun.rotateX(mix(-0.5, 0, w)); gun.rotateZ(hit * 4);
    const L = (p) => toLoc(px, pz, yaw, p), hR = { p: L(onGun(gun, GUN.grip)), f: dirGun(gun, yaw, 0, 0.12, 1), n: dirGun(gun, yaw, 1, 0, 0), k: 'grip' };
    /* la main gauche : sous le pistolet pendant le serrage ; sinon elle nettoie la portée du moyeu ou vérifie la roue, puis se pose sur la cuisse */
    const wipe = [face + side * 0.03, hub.y + 0.085 + (still ? 0 : Math.sin(t * 2.3) * 0.035), hub.z + 0.05 + (still ? 0 : Math.cos(t * 2.3) * 0.035)], hold = L(onGun(gun, GUN.belly)), idle = CUISSE, lf = lerp3(L(wipe), idle, back), kl = w > 0.5 ? 1 : 0;
    const hL = { p: lerp3(lf, hold, w), f: lerp3([-0.25, mix(0.7, -0.25, back), mix(0.55, 0.9, back)], dirGun(gun, yaw, -0.85, 0, 0.5), w), n: lerp3([0.1, mix(-0.35, -1, back), mix(1, -0.1, back)], dirGun(gun, yaw, 0, 1, 0.1), w), k: kl ? 'cup' : 'flat' };
    pose(m, { x: px, z: pz, yaw, hip: [0, 0.548 + br * 0.4, -0.12], lean: 0.34 + 0.66 * low - 0.14 * high + br - 0.2 * back, twist: 0.1, look: [0.12 + 0.12 * low - 0.35 * high - 0.35 * back, 0.05 + 0.2 * back], out: 0.75, hands: [hL, hR], feet: [[0.12, 0, -0.62, BEND, 1], [-0.17, 0, 0.27]] });
    if (o.line) { const a = onGun(gun, GUN.tail), E = o.air; o.line.visible = !!E; if (E) o.line.userData.set([a, [a[0] + side * 0.02, a[1] - 0.08, a[2] + 0.02], [a[0] + side * 0.1, 0.011, a[2] + 0.13], [px + side * 0.12, 0.011, pz + 0.56], [px + side * 0.95, 0.011, pz + 0.58], [px + side * 1.4, 0.011, pz - 0.1], [mix(px, E[0], 0.75), 0.011, mix(pz, E[2], 0.42)], [E[0] + 0.12, 0.011, E[2] + 0.5], [E[0] + 0.02, E[1] * 0.55, E[2] + 0.17], [E[0], E[1], E[2] + 0.02]]); }
    gun.userData.tip = [at[0] - side * GUN.nose, hub.y, hub.z]; gun.userData.on = push > 0.98;
    return on;
  }
  /* 2. debout, il marche de a vers b (une fraction s du chemin), tourné vers yaw ; bend : accroupi (0 à 1) ; hands : mains dans le repère du personnage, ou null (bras le long du corps) */
  function stand(m, o, t, still) {
    const amp = o.amp || 0, ph = (o.dist || 0) / 0.62 * Math.PI, b = o.bend || 0, id = still ? 0 : Math.sin(t * 0.8 + m.i * 2) * 0.012 * (1 - amp) * (1 - b);
    const foot = (k) => { const q = ((ph / Math.PI + k) % 2 + 2) % 2, st = q < 1, w = st ? 0.31 - q * 0.62 : -0.31 + (q - 1) * 0.62; return [(k ? -1 : 1) * (0.1 + 0.07 * b), st ? 0 : Math.sin((q - 1) * Math.PI) * 0.09 * amp, w * amp + (k ? -0.12 : 0.1) * b, st ? (q > 0.75 ? (q - 0.75) * 1.6 * amp : 0) : 0.4 * amp * Math.cos((q - 1) * Math.PI)]; };
    const bob = Math.abs(Math.sin(ph)) * 0.018 * amp, sw = Math.sin(ph) * 0.2 * amp, H = o.hands || [[0.26, 0.87 + bob, 0.06 - sw], [-0.26, 0.87 + bob, 0.06 + sw]];
    pose(m, { x: o.x, z: o.z, yaw: o.yaw, hip: [id, 0.955 - 0.03 * amp + bob - 0.46 * b, -0.12 * b], lean: (o.lean || 0) + 0.03 * amp + 0.55 * b, roll: id, look: o.look || [0.1, 0], out: o.hands ? 0.8 : 0.3, hands: H, feet: [foot(0), foot(1)] });
    return bob;
  }
  /* 3. l'ingénieur : il lit sa tablette, touche l'écran, relève la tête vers la voiture, change d'appui */
  function engineer(m, pad, o, t, still) {
    const u = still ? 0 : t % 11, up = ss((u - 5) / 0.8) * (1 - ss((u - 9.4) / 0.9)), tap = u < 5 ? Math.max(0, Math.sin(u * 4.4)) ** 6 * (Math.floor(u / 1.43) % 2 ? 1 : 0.2) : 0, sw = still ? 0 : Math.sin(t * 0.37), hx0 = sw * 0.03, H = m.p ? m.p.s : 1, c = [0.05, 1.17 * H, 0.34 * H], N = [0, Math.cos(0.75), -Math.sin(0.75)], R = [0, Math.sin(0.75), Math.cos(0.75)];          // la tablette regarde l'ingénieur (avant : elle lui tournait le dos)
    const far = 0.035 * (1 - tap), tip = lerp3([c[0] - 0.05, c[1] + N[1] * (0.008 + far) + R[1] * 0.01, c[2] + N[2] * (0.008 + far) + R[2] * 0.01], [c[0] - 0.17, c[1] - 0.02, c[2] + 0.03], up);          // quand il lève la tête, la main redescend à côté de la tablette
    pose(m, { x: o.x, z: o.z, yaw: o.yaw, hip: [hx0, 0.955 - Math.abs(sw) * 0.006, 0], lean: 0.07 - up * 0.05, roll: -sw * 0.03, twist: up * 0.12, look: [0.4 * (1 - up) - 0.02 * up, up * 0.25], out: 0.35,
      hands: [{ p: [c[0] + 0.112, c[1] - 0.022, c[2] + 0.012], f: [-0.75, 0.1, 0.65], n: N, k: 'cup' }, { p: tip, f: [0.35, -0.45, 0.85], n: [0.35, -0.85, -0.4], k: 'point' }], feet: [[0.12, 0, 0.03], [-0.12, 0, -0.05]] });
    if (pad.parent !== m.root) m.root.add(pad); pad.position.set(...c); pad.rotation.set(-0.75, 0, 0); pad.rotateY(Math.PI);
  }

  /* ---------- le changement de roue, d'un bout à l'autre (voiture sur chandelles, roue démontée) ----------
     le porteur prend une roue au râtelier, l'apporte, la présente sur le moyeu ; l'autre serre l'écrou central, contrôle, desserre ;
     la roue repart au râtelier, et on recommence. Renvoie vrai quand le pistolet tourne. */
  const T0 = { take: 2.2, turn: 1.2, mount: 1.6, nut: 5.2, check: 3.4, un: 4 };
  function wheelJob(A2, B2, gun, wheel, o, t, still) {
    const { hub, side, rack } = o, S = [rack.x, rack.z + 0.75], E1 = [hub.x + side * 0.74, hub.z + 0.42], W1 = [Math.max(E1[0], S[0]) + 0.25, (S[1] + E1[1]) / 2 - 0.6], d1 = Math.hypot(W1[0] - S[0], W1[1] - S[1]), d2 = Math.hypot(E1[0] - W1[0], E1[1] - W1[1]), dist = d1 + d2, tw = dist / 0.95, y1 = Math.atan2(W1[0] - S[0], W1[1] - S[1]), y2 = Math.atan2(E1[0] - W1[0], E1[1] - W1[1]), yH = Math.atan2(hub.x - E1[0], hub.z - E1[1]), P1 = [];          // il contourne l'arrière de la voiture
    const D1 = [T0.take, T0.turn, tw, T0.mount, T0.nut, T0.check, T0.un, T0.mount, T0.turn, tw, T0.turn]; let c = 0; for (const d of D1) { P1.push(c); c += d; }
    let u = still ? P1[4] + 3.1 : (t + P1[3]) % c, k = D1.length - 1; while (k > 0 && u < P1[k]) k--; const f = clamp((u - P1[k]) / D1[k], 0, 1);
    /* le porteur */
    const M1 = [hub.x + side * 0.5, hub.z + 0.06], sq = 0.7 * clamp((1.0 - hub.y) / 0.55, 0, 1); let x = S[0], z = S[1], yaw = Math.PI, amp = 0, d = 0, bend = 0, lean = 0, w = null, look = [0.1, 0]; const HB = [hub.x, hub.y, hub.z];
    const held = (x0, z0, y0, h) => [x0 + Math.sin(y0) * 0.37, h, z0 + Math.cos(y0) * 0.37, y0], RK = [rack.x, rack.y, rack.z, Math.PI];
    const blend = (a, b, q) => [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q), a[3] + sh(b[3] - a[3]) * q], onHub = [HB[0], HB[1], HB[2], side > 0 ? -Math.PI / 2 : Math.PI / 2];
    if (k === 0) { w = blend(RK, held(x, z, yaw, 1.08), ss((f - 0.45) / 0.5)); if (f < 0.45) w = RK; }
    else if (k === 1) { yaw = Math.PI + sh(y1 - Math.PI) * ss(f); w = held(x, z, yaw, 1.08); }
    else if (k === 2 || k === 9) { const s = (k === 2 ? f : 1 - f) * dist, a = s < d1, e = a ? s / d1 : (s - d1) / d2, ty = ss((s - d1 + 0.35) / 0.7), dir = y1 + sh(y2 - y1) * ty; x = a ? mix(S[0], W1[0], e) : mix(W1[0], E1[0], e); z = a ? mix(S[1], W1[1], e) : mix(W1[1], E1[1], e); d = k === 2 ? s : dist - s; amp = Math.min(1, Math.min(f, 1 - f) * 10 + 0.05); yaw = k === 2 ? dir + sh(yH - dir) * ss((f - 0.85) / 0.15) : dir + Math.PI; w = held(x, z, yaw, 1.08); }
    else if (k === 3 || k === 7) { const q = k === 3 ? f : 1 - f, dn = ss(q / 0.7), e = ss((q - 0.4) / 0.45); x = mix(E1[0], M1[0], dn); z = mix(E1[1], M1[1], dn); yaw = yH + sh(onHub[3] - yH) * dn; bend = dn * sq; lean = dn * 0.44;          // il s'avance tout contre l'aile, dos penché
      w = blend(held(x, z, yaw, mix(1.08, hub.y + 0.06, dn)), onHub, e); }
    else if (k >= 4 && k <= 6) { x = M1[0]; z = M1[1]; yaw = onHub[3]; w = onHub; const s = k === 4 ? ss((u - P1[4]) / 1) : k === 6 ? 1 - ss((f - 0.76) / 0.24) : 1; bend = (1 - s) * sq; lean = (1 - s) * 0.44; x += side * 1.05 * s; z += 0.4 * s; yaw += 0.35 * s; amp = 0; look = [0.45, 0]; }
    else if (k === 8) { x = E1[0]; z = E1[1]; yaw = yH + sh(y2 + Math.PI - yH) * ss(f); w = held(x, z, yaw, 1.08); }
    else { yaw = y1 + Math.PI + sh(Math.PI - y1 - Math.PI) * ss(f / 0.5); w = blend(held(x, z, yaw, 1.08), RK, ss((f - 0.5) / 0.5)); }
    /* les paumes serrent la bande de roulement, de chaque côté, tant qu'il porte la roue ; au moyeu et au râtelier, elles la lâchent */
    let hands = null; const free = k === 4 ? ss((u - P1[4]) / 0.5) : k === 6 ? 1 - ss((f - 0.8) / 0.2) : k === 5 ? 1 : k === 0 ? 1 - ss((f - 0.15) / 0.3) : k === 10 ? ss((f - 0.94) / 0.06) * 0.2 : 0;
    if (free < 1) { const q = [x, z, yaw], ry = sh(w[3] - yaw), c1 = Math.cos(ry), s1 = Math.sin(ry), p0 = toLoc(q[0], q[1], yaw, w); hands = [1, -1].map((s) => { const h = [p0[0] + c1 * s * 0.338 - s1 * 0.01, p0[1] - 0.05, p0[2] - s1 * s * 0.338 - c1 * 0.01], r = [s * 0.26, 0.87, 0.06], N = [-c1 * s, 0.1, s1 * s], F = [s1, 0.25, c1]; return { p: lerp3(h, [r[0], r[1] - 0.05, r[2]], free), f: lerp3(F, [0, -1, 0.1], free), n: N, k: 'flat' }; }); if (free > 0.97) hands = null; }
    stand(B2, { x, z, yaw, amp, dist: d, bend, lean, hands, look }, t, still);
    wheel.visible = true; wheel.position.set(w[0], w[1], w[2]); wheel.rotation.set(0, w[3] + Math.PI / 2, 0); wheel.userData.held = !!hands && free < 0.02;
    /* celui qui serre */
    let q = -1, far = 0; if (k === 4) { q = clamp((u - P1[4] - 1) / 4.2, 0, 1); far = 1 - ss((u - P1[4] - 0.2) / 1); } else if (k === 6) { const v = u - P1[6]; q = v < 2.6 ? v / 2.6 : -1; far = ss((v - 2.4) / 0.7); }          // chacun son tour : l'un recule avant que l'autre s'avance
    else if (k === 2) far = ss((f - 0.8) / 0.2); else if (k === 3) far = 1; else if (k === 7) far = 1; else if (k === 8) far = 1 - ss(f);          // le reste du temps, il essuie le moyeu
    return kneel(A2, gun, { hub, side, k: q, far, air: o.air, line: o.line }, t, still);
  }
  /* voiture entière (autres catégories) : l'un resserre l'écrou en place, l'autre essuie la carrosserie au chiffon */
  function tighten(m, gun, o, t, still) { const D0 = 4.4, c = D0 + 4, u = still ? D0 * 0.45 : t % c; return kneel(m, gun, { hub: o.hub, side: o.side, k: u < D0 ? u / D0 : -1, far: 0, air: o.air, line: o.line }, t, still); }
  function polish(m, rag, o, t, still) {          // o : { p : point de la carrosserie, side, w : demi-largeur de la voiture (il reste devant) }
    const a = still ? 0 : t * 2.6, r = still ? 0 : 0.075, lx = Math.sin((still ? 0 : t) * 0.35) * 0.13, h = [o.p.x + o.side * 0.012, o.p.y + Math.sin(a) * r * 0.6, o.p.z + Math.cos(a) * r + lx], at = (d, e) => o.side * Math.max(o.p.x * o.side + d, (o.w || 0) + e), x = at(0.54, 0.26), b = clamp((0.95 - o.p.y) / 0.6, 0, 1);
    const yaw = o.side > 0 ? -Math.PI / 2 : Math.PI / 2, z = o.p.z + o.side * 0.16, L = (p) => toLoc(x, z, yaw, p), rest = L([x - o.side * 0.24, 0.6 + 0.27 * (1 - b), z + o.side * 0.2]);
    if (b > 0.12) { const X = at(0.62, 0.36), l = (p) => toLoc(X, z, yaw, p); pose(m, { x: X, z, yaw, hip: [0, 0.548, -0.12], lean: 0.2 + 0.4 * b, look: [0.2, 0], out: 0.75, hands: [{ p: CUISSE, f: [-0.35, -0.2, 0.9], n: [0, -1, -0.1], k: 'flat' }, { p: l(h), f: [0.25, 0.6, 0.6], n: [0, -0.15, 1], k: 'flat' }], feet: [[0.12, 0, -0.62, BEND, 1], [-0.17, 0, 0.27]] }); } else          // carrosserie basse : un genou au sol
    stand(m, { x, z, yaw, bend: b * 0.85, lean: 0.14 + 0.5 * b, hands: [b > 0.3 ? { p: rest, f: [-0.3, -0.35, 0.9], n: [0, -1, -0.3], k: 'flat' } : rest, { p: L(h), f: [0.25, 0.6, 0.6], n: [0, -0.15, 1], k: 'flat' }], look: [0.35, 0] }, t, still);
    rag.visible = true; rag.position.set(h[0], h[1], h[2]);
  }
  return { fine, make, pose, dress, fiche, habille, engineer, stand, wheelJob, tighten, polish, hose, fabric, WHO, GUN };
})();
