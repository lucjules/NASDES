'use strict';
/* =====================================================================
   6d. PUBLIC : des spectateurs qui suivent la course (docs/PUBLIC-ET-STANDS.md)
   ---------------------------------------------------------------------
   Avant : chacun sautillait sur place à son rythme, toujours pareil, que la course soit calme ou folle ; tribunes pleines à l'identique
   pour un Grand Prix et pour une course de karting ; aucun drapeau dans la foule, personne ne s'abritait de la pluie.
   Maintenant le public est assis, et se lève là où il se passe quelque chose : passage du joueur et du meneur, bagarre, dépassement,
   gros choc, départ, dernier tour, arrivée. La ola fait le tour de la tribune avant le départ et sous drapeau jaune. Les supporters
   portent les couleurs des voitures en course, ceux du joueur sont groupés. Remplissage selon la catégorie et la séance.
   Tout le mouvement est calculé par la carte graphique : le jeu n'envoie que quelques nombres par image (Foule.update).
   Aucun tirage au sort de la course n'est utilisé : le public ne change jamais le résultat.
   ===================================================================== */
const CROWD_U = {
  uTime: { value: 0 }, uCheer: { value: 0.15 }, uFill: { value: 1 }, uFlash: { value: 0 }, uNight: { value: 0 }, uRain: { value: 0 }, uFans: { value: 0.38 },
  uHot: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) },          // points chauds : x, z, rayon, force
  uOla: { value: new THREE.Vector4(0, 0, 0, 0) },                                  // centre x, z, rayon du front, force
  uTeam: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Color(1, 1, 1)) },        // couleurs des voitures en vue
  uKop: { value: new THREE.Vector4(0, 0, 0, 0) }, uKopC: { value: new THREE.Color(1, 1, 1) }          // supporters du joueur : x, z, rayon, part
};
let CROWD_GRP = null;          // la foule 3D du circuit courant (cachée dans le cube de reflets, sans ombre en Hyper)

const Foule = (() => {
  /* cr : nombre propre à chaque spectateur (0 à 1) ; il décide de sa place vide ou non, de son calme, de ses couleurs */
  const alea = (h) => (h * 7919) % 1;
  const PARS = 'uniform float uTime, uCheer, uFill, uFlash, uNight, uRain, uFans; uniform vec4 uHot[4]; uniform vec4 uOla, uKop; uniform vec3 uTeam[6]; uniform vec3 uKopC;\n'
    + 'float crFr(float a){ return fract(sin(a * 91.7) * 4375.85); }\n'
    + 'bool crKop(vec2 p, float r){ return crFr(r + 0.13) < uKop.w * (1.0 - smoothstep(uKop.z * 0.6, uKop.z, distance(p, uKop.xy))); }\n'
    + 'float crE(vec2 p, float r){ float e = uCheer; for (int i = 0; i < 4; i++) e += uHot[i].w * (1.0 - smoothstep(uHot[i].z * 0.3, uHot[i].z, distance(p, uHot[i].xy)));\n'
    + '  if (crKop(p, r)) e *= 1.35; return min(1.3, max(e, uOla.w * (1.0 - smoothstep(2.0, 6.5, abs(distance(p, uOla.xy) - uOla.z))))); }\n'
    + 'float crUp(float e, float r){ return smoothstep(r * 0.85 + 0.1, r * 0.85 + 0.28, e); }\n'          // debout : les plus vifs d'abord, tout le monde à l'arrivée
    + 'float crHop(float e, float r){ return max(0.0, sin(uTime * (6.0 + r * 4.0) + r * 40.0)) * 0.13 * e; }\n'
    + 'vec3 crCol(vec2 p, float r, vec3 own){ if (crKop(p, r)) return uKopC; float g = crFr(floor(p.x / 9.0) * 0.37 + floor(p.y / 9.0) * 0.11); return crFr(r + 0.57) < uFans ? uTeam[int(g * 5.99)] : own; }\n';
  function brancher(mat, body, attrs, col) {
    mat.userData.grain = true;          // pas le grain du décor (matière propre)
    mat.onBeforeCompile = (sh) => {
      for (const k in CROWD_U) sh.uniforms[k] = CROWD_U[k];
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + attrs + PARS).replace('#include <color_vertex>', '#include <color_vertex>\n' + col).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body);
    };
    return mat;
  }
  /* téléphones et flashs : la tête s'éclaire un instant (flashs), ou brille doucement la nuit (écrans levés) */
  const LUEUR = 'if (fract(sin((cr * 91.7 + floor(uTime * 5.0)) * 12.9898) * 43758.5) > 1.0 - 0.004 * uFlash) vColor.xyz = vec3(9.0); else if (crFr(cr + 0.31) < 0.05 * uNight) vColor.xyz = vec3(2.2, 2.4, 2.8) * (0.75 + 0.25 * sin(uTime * 1.7 + cr * 60.0));\n';

  /* ---- spectateurs en aplats (Moyen, Haut). Ordre des sommets, par spectateur : buste (6), tête (6), et en Haut deux bras (3 + 3) ----
     bc : { B (GeoBuilder), per, r (nombre propre de chacun) } ; genre du sommet : 0 bas du buste (ne monte pas), 1 buste, 2 tête, 3 main */
  function aplats(BC, per, R) {
    const g = BC.build(), P = g.attributes.position, n = P.count, a = new Float32Array(n * 4);          // nombre propre, genre, place (la même pour tous ses sommets : une seule couleur, un seul mouvement)
    for (let q = 0, j = 0; q < n; q += per, j++) {
      let lo = 1e9; for (let k = 0; k < 6; k++) lo = Math.min(lo, P.getY(q + k));
      for (let k = 0; k < per && q + k < n; k++) { { const o = (q + k) * 4; a[o] = R[j]; a[o + 2] = P.getX(q); a[o + 3] = P.getZ(q); a[o + 1] = k < 6 ? (P.getY(q + k) < lo + 0.01 ? 0 : 1) : k < 12 ? 2 : P.getY(q + k) > lo + 0.75 ? 3 : 1; }
      }
    }
    g.setAttribute('aC', new THREE.BufferAttribute(a, 4));
    const mat = brancher(new THREE.MeshLambertMaterial({ vertexColors: true, side: per > 12 ? THREE.DoubleSide : THREE.FrontSide }),
      'float e = crE(aC.zw, aC.x), up = crUp(e, aC.x); if (aC.x > uFill) transformed = vec3(0.0, -90.0, 0.0); else { if (aC.y > 0.5) transformed.y += up * (0.42 + crHop(e, aC.x)); if (aC.y > 2.5) transformed.y -= (1.0 - up * (0.75 + 0.25 * sin(uTime * 7.0 + aC.x * 50.0))) * 0.78; }',
      'attribute vec4 aC;\n', 'float cr = aC.x; if (aC.y < 1.5 || aC.y > 2.5) { vColor.xyz = crCol(aC.zw, cr, vColor.xyz); if (aC.y < 0.5) vColor.xyz = mix(vColor.xyz, vec3(0.02, 0.025, 0.04), crUp(crE(aC.zw, cr), cr)); } else { ' + LUEUR + '}');
    const m = new THREE.Mesh(g, mat); m.name = 'foulePlate'; m.receiveShadow = false; return m;
  }

  /* ---- foule en 3D (Très haut et au-delà) : buste, deux bras articulés à l'épaule, tête, cheveux ou casquette, jambes ----
     genre : 0 peau, 1 maillot, 2 bras, 3 main, 4 cheveux, 5 haut des jambes, 6 pieds */
  let GEO = null;
  function corps() {
    const B = new GeoBuilder(), M = new THREE.Matrix4(), W = () => [1, 1, 1], kind = [];
    const add = (g, x, y, z, col, k) => { const n0 = B.p.length / 3; B.addGeo(g, M.makeTranslation(x, y, z), col, 1); for (let i = n0; i < B.p.length / 3; i++) kind.push(typeof k === 'function' ? k(B.p[i * 3 + 1]) : k); };
    const sans = (g, faces) => { const ix = g.index.array, out = []; for (let f = 0; f < 6; f++) if (!faces.includes(f)) for (let k = 0; k < 6; k++) out.push(ix[f * 6 + k]); g.setIndex(out); return g; };          // faces d'une boîte : +x −x +y −y +z −z
    const T0 = sans(new THREE.BoxGeometry(0.42, 0.52, 0.24), [3]), p = T0.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setX(i, p.getX(i) * 0.8);
    const z0 = GeoBuilder.zone; GeoBuilder.zone = null;
    try {
      add(T0, 0, 0.32, 0, W, 1);
      for (const s of [-1, 1]) { add(sans(new THREE.BoxGeometry(0.11, 0.3, 0.12), [2]), s * 0.265, 0.41, 0, W, 2); add(sans(new THREE.BoxGeometry(0.09, 0.2, 0.1), [2]), s * 0.265, 0.17, 0, () => [0.82, 0.62, 0.48], 3); }
      add(new THREE.CylinderGeometry(0.1, 0.085, 0.24, 6, 1, true), 0, 0.7, 0, () => [0.82, 0.62, 0.48], 0);
      add(new THREE.ConeGeometry(0.13, 0.11, 6, 1, true), 0, 0.855, -0.01, W, 4);
      add(sans(new THREE.BoxGeometry(0.34, 0.44, 0.26), [3, 5]), 0, -0.14, 0.24, () => [0.1, 0.13, 0.2], (y) => (y > -0.1 ? 5 : 6));
    } finally { GeoBuilder.zone = z0; }
    GEO = B.build(); GEO.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(kind), 1)); return GEO;
  }
  const SHIRTS = [0xd83a3a, 0x2f6fd6, 0xf2c230, 0xffffff, 0x2e9e55, 0xf07a1e, 0x5a6472, 0x222831, 0x18a8b8, 0xf4f4f4, 0x3d4a63, 0xb8c0cc];
  const ANIM = 'float e = crE(crP, aR), up = crUp(e, aR), t2 = aR * 40.0;\n'
    + 'if (aR > uFill) transformed = vec3(0.0); else {\n'
    + '  if (kind > 1.5 && kind < 3.5) { float sg = sign(position.x), a = up * (2.1 + 0.6 * sin(uTime * (5.0 + aR * 3.0) + t2 + sg)) + (1.0 - up) * 0.55, c = cos(a), s = sin(a); vec2 d = vec2(position.y - 0.55, position.z); transformed.y = 0.55 + d.x * c + d.y * s; transformed.z = d.y * c - d.x * s; }\n'
    + '  if (kind < 5.5) { transformed.y += up * (0.42 + crHop(e, aR)); if (kind < 4.5) { transformed.z += up * 0.2; transformed.x += sin(uTime * (0.7 + aR) + t2) * 0.03; } } }';
  /* arr : x, y, z, orientation, nombre au hasard, par spectateur */
  function build3D(arr) {
    const G0 = GEO || corps(), n = arr.length / 5;
    const mat = brancher(new THREE.MeshLambertMaterial({ vertexColors: true }), ANIM, 'attribute float kind; attribute float aR;\n',
      'vec2 crP = vec2(0.0); float cr = aR;\n#ifdef USE_INSTANCING\ncrP = instanceMatrix[3].xz;\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz = color.xyz; float sk = crFr(cr + 0.77); if (kind < 0.5 || (kind > 2.5 && kind < 3.5)) { vColor.xyz *= sk < 0.6 ? vec3(1.12) : sk < 0.82 ? vec3(0.62) : vec3(0.3); }\n'
      + 'else if (kind < 2.5) vColor.xyz = crCol(crP, cr, instanceColor.xyz); else if (kind < 4.5) vColor.xyz = crFr(cr + 0.41) < 0.35 ? crCol(crP, cr, instanceColor.xyz) : sk < 0.5 ? vec3(0.05, 0.03, 0.02) : vec3(0.25, 0.13, 0.05);\n#endif\nif (kind < 0.5) { ' + LUEUR + '}');
    /* refonte R15 : la foule est coupée en morceaux de 150 m de côté. D'un seul tenant, sa sphère englobante couvrait tout le circuit :
       les 3 448 spectateurs du circuit routier passaient en entier dans la carte des ombres (115 m autour du joueur) et à l'écran,
       même hors de vue. Les morceaux partagent la forme et la matière. */
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const CELL = 150, cells = new Map();
    for (let i = 0; i < n; i++) { const k = Math.floor(arr[i * 5] / CELL) + ',' + Math.floor(arr[i * 5 + 2] / CELL); let c = cells.get(k); if (!c) cells.set(k, (c = [])); c.push(i); }
    const grp = new THREE.Group(); grp.name = 'foule3D'; grp.userData.mat = mat;
    for (const idx of cells.values()) {
      const g = new THREE.BufferGeometry(); for (const k in G0.attributes) g.setAttribute(k, G0.attributes[k]);          // mêmes sommets partagés, un nombre propre par spectateur
      g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(idx.map((i) => alea(arr[i * 5 + 4]))), 1));
      const m = new THREE.InstancedMesh(g, mat, idx.length);
      idx.forEach((i, j) => {
        const o = i * 5, h = arr[o + 4], sc = 0.92 + alea(h) * 0.16;
        Q.setFromAxisAngle(Y, arr[o + 3] + (((h * 3571) % 1) - 0.5) * 0.5); M.compose(P.set(arr[o], arr[o + 1], arr[o + 2]), Q, S.set(sc, sc, sc)); m.setMatrixAt(j, M);
        m.setColorAt(j, C.setHex(SHIRTS[Math.floor(((h * 104729) % 1) * SHIRTS.length)]));
      });
      m.castShadow = false; m.receiveShadow = false; grp.add(m);
    }
    CROWD_GRP = grp; return grp;
  }

  /* ---- drapeaux agités et parapluies (Haut et au-delà), tenus par des spectateurs ; list : x, y, z, orientation, nombre au hasard, à l'air libre ---- */
  let umb = null, FG = null, UG = null;
  function accessoires(parent, list) {
    umb = null; const fl = [], um = [];
    for (let i = 0; i < list.length; i += 6) { const v = (list[i + 4] * 613) % 1; if (v < 0.04) fl.push(i); else if (list[i + 5] && v < 0.36) um.push(i); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), C = new THREE.Color();
    const inst = (g0, mat, idx, cols) => {
      const g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(idx.map((i) => alea(list[i + 4]))), 1));
      const m = new THREE.InstancedMesh(g, mat, idx.length); idx.forEach((i, j) => { Q.setFromAxisAngle(Y, list[i + 3]); M.compose(P.set(list[i], list[i + 1], list[i + 2]), Q, S); m.setMatrixAt(j, M); m.setColorAt(j, C.setHex(cols[j % cols.length])); });
      m.castShadow = m.receiveShadow = false; parent.add(m); return m;
    };
    const HEAD = 'attribute float kind; attribute float aR;\n', COL = 'vec2 crP = vec2(0.0);\n#ifdef USE_INSTANCING\ncrP = instanceMatrix[3].xz;\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz = kind < 0.5 ? color.xyz : kind < 1.5 ? crCol(crP, aR * 0.37, instanceColor.xyz) : color.xyz;\n#endif';
    const zone = GeoBuilder.zone; GeoBuilder.zone = null;
    try {
      if (!FG) {          // hampe de 1,5 m, toile de 1,1 × 0,7 m : bande du haut à la couleur du supporter, bande du bas blanche
        const B = new GeoBuilder(), k = []; const quad = (x0, x1, y0, y1, c, kd) => { B.quad([x0, y0, 0], [x0, y1, 0], [x1, y1, 0], [x1, y0, 0], c, [0, 0, 1]); for (let i = 0; i < 6; i++) k.push(kd); };
        quad(-0.02, 0.02, 0, 1.5, [0.75, 0.77, 0.8], 0); for (let j = 0; j < 4; j++) { quad(0.02 + j * 0.275, 0.02 + (j + 1) * 0.275, 1.1, 1.5, [1, 1, 1], 1); quad(0.02 + j * 0.275, 0.02 + (j + 1) * 0.275, 0.8, 1.1, [1, 1, 1], 2); }
        FG = B.build(); FG.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(k), 1));
        const U = new GeoBuilder(), M1 = new THREE.Matrix4(); U.addGeo(new THREE.ConeGeometry(0.62, 0.3, 8, 1, true), M1.makeTranslation(0, 1.14, 0), () => [1, 1, 1], 1); UG = U.build(); UG.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(UG.attributes.position.count).fill(1), 1));
      }
      if (fl.length) inst(FG, brancher(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
        'float e = crE(crP, aR * 0.4), up = crUp(e, aR * 0.4), a = -0.35 + sin(uTime * (1.6 + aR * 1.5 + up * 2.2) + aR * 40.0) * (0.16 + 0.55 * up), c = cos(a), s = sin(a); if (aR > uFill) transformed = vec3(0.0); else { float w = max(0.0, position.x); transformed.z += sin(uTime * 7.0 + position.x * 5.0 + aR * 9.0) * 0.14 * w; vec2 d = transformed.xy; transformed.x = d.x * c - d.y * s + 0.26; transformed.y = d.x * s + d.y * c + 0.35 + up * 0.55; transformed.z += 0.12; }',
        HEAD, COL), fl, SHIRTS);
      if (um.length) umb = inst(UG, brancher(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
        'if (aR > uFill) transformed = vec3(0.0); else { float o = smoothstep(aR * 0.5, aR * 0.5 + 0.12, uRain * 1.6); transformed.xz *= o; if (o < 0.01) transformed = vec3(0.0); transformed.y += crUp(crE(crP, aR), aR) * 0.42; }',
        HEAD, COL), um, [0x222831, 0x3d4a63, 0xd83a3a, 0x2f6fd6, 0xf2c230, 0x2e9e55, 0x222831, 0xe8ebef]);
      if (umb) umb.visible = false;
    } finally { GeoBuilder.zone = zone; }
  }

  /* ---- la course vue des tribunes ---- */
  const FILL = { gp: 1, indy: 0.96, stock: 0.96, monster: 1, hyper: 0.92, derby: 0.9, drift: 0.9, fe: 0.86, truck: 0.86, heavy: 0.9, tour: 0.8, rx: 0.82, sprint: 0.82, proto: 0.76, gt: 0.76, dirt: 0.76, midget: 0.7, late: 0.7, retro: 0.7, mower: 0.6, legends: 0.55, smod: 0.55, freg: 0.5, fesp: 0.8, kart: 0.42 };
  const st = { cheer: 0.15, green: 99, fin: 99, evW: 0, evT: 0, evD: 4, ola: null, olaT: 3, ranks: new Map(), scan: 0, bat: null, prev: '', night: 0 };
  const f = {}, V = CROWD_U.uHot.value;
  function place(v, s, r, w) { Track.frame(s, f); const lat = Track.standLat - 6; v.set(f.x + f.lx * lat, f.z + f.lz * lat, r, w); }          // au milieu des gradins, à hauteur de l'abscisse s
  function start(G) {
    const d = G.curDisc || {}, cr = G.mode === 'career' && !G.special ? G.career : null, p = G.player;
    const base = FILL[d.id] != null ? FILL[d.id] : 0.8, calm = (G.special && G.special.id === 'ta') ? 0.35 : 1;
    CROWD_U.uFill.value = base * calm; CROWD_U.uFans.value = d.id === 'kart' || d.id === 'mower' ? 0.15 : 0.38;
    /* couleurs des supporters : le joueur et cinq adversaires */
    const cars = G.cars.filter((c) => c && !c.absent && c !== p); CROWD_U.uTeam.value.forEach((c, i) => { const k = i ? cars[Math.floor((i - 1) * cars.length / 5)] : p; c.setHex(k && k.color != null ? k.color : 0xffffff); });
    /* les supporters du joueur, groupés sur la grande tribune, un peu après la ligne ; plus nombreux avec la popularité en carrière */
    const fans = cr ? clamp(Math.log10(Math.max(10, cr.fans || 10)) / 5, 0.2, 1) : 0.6, z = (Track.stands || [])[0];
    if (z && calm === 1) { const v = V[3]; place(v, clamp(18, z[0], z[1]), 1, 0); CROWD_U.uKop.value.set(v.x, v.y, 8 + 16 * fans, 0.85); CROWD_U.uKopC.value.setHex(p && p.color != null ? p.color : 0xffd23f); } else CROWD_U.uKop.value.w = 0;
    Object.assign(st, { cheer: 0.15, green: 99, fin: 99, evW: 0, evT: 0, ola: null, olaT: 1.5, scan: 0, bat: null, prev: '' }); st.ranks.clear(); for (const v of V) v.w = 0; CROWD_U.uOla.value.w = 0;
    api.stat = { ola: 0, evt: 0 };
  }
  /* quelque chose vient d'arriver à l'abscisse s : le public proche se lève ; près du joueur, on l'entend */
  function evt(G, s, w, dur) {
    const left = st.evW * (1 - st.evT / st.evD); if (w < left) return;
    place(V[3], s, 75, 0); st.evW = w; st.evT = 0; st.evD = dur; api.stat.evt++;
    const p = G.player; if (p && p.pj && Math.abs(Track.wrapDelta(p.pj.s, s)) < 120) Sfx.gronde(w * 0.8);
  }
  /* choc : les gros seulement (appelé par Game.hurt) */
  function choc(G, car, vn) { if (vn > 12 && G.race.state === 'green') evt(G, car.pj.s, clamp(vn / 22, 0.6, 1), 5); }
  function scan(G, R) {          // quatre fois par seconde : bagarres et changements de place
    const o = (G.order || []).filter((c) => !c.gone && !c.out && !c.absent); let best = null, bg = 14;
    for (let i = 0; i + 1 < o.length && i < 10; i++) { const a = o[i], b = o[i + 1]; if (!a.pj || !b.pj || Math.hypot(a.vx, a.vz) < 10) continue; const g = Math.abs(Track.wrapDelta(a.pj.s, b.pj.s)) + i * 0.6; if (g < bg) { bg = g; best = a; } }
    st.bat = best;
    for (const c of o) { const was = st.ranks.get(c); st.ranks.set(c, c.rank); if (was == null || st.green < 9 || R.flag === 'yellow' || c.pit) continue; if (c.rank < was && (c === G.player || c.rank <= 3)) evt(G, c.pj.s, c === G.player ? 0.85 : 0.6, 3.5); }
  }
  function ola(G, dt, ok) {
    const U = CROWD_U.uOla.value; if (st.ola) {
      const o = st.ola; o.r += Math.min(26, o.L / 2) * dt;          // une petite tribune : au moins deux secondes
      U.set(o.x, o.z, o.r, ok ? 1.2 : 0); if (o.r > o.L || !ok) { st.ola = null; U.w = 0; st.olaT = 5 + (api.stat.ola % 3) * 3; } return;
    }
    if (!ok) return; st.olaT -= dt; if (st.olaT > 0) return; let best = null, bd = 1e9; const ps = G.player && G.player.pj ? G.player.pj.s : 0;          // la tribune la plus proche du joueur
    for (const z of Track.stands || []) { const L = z[1] - z[0]; if (L < 20) continue; const d = Math.abs(Track.wrapDelta((z[0] + z[1]) / 2, ps)); if (d < bd) { bd = d; best = z; } }
    if (!best) { st.olaT = 20; return; } const v = V[3], x = v.x, y = v.y, r = v.z, w = v.w; place(v, best[0] - 6, 1, 0); st.ola = { x: v.x, z: v.y, r: 0, L: best[1] - best[0] + 14 }; v.set(x, y, r, w); api.stat.ola++;
  }
  function update(G, dt) {
    const R = G.race, p = G.player, s = R.state, green = s === 'green', jaune = green && R.flag === 'yellow';
    CROWD_U.uTime.value = (CROWD_U.uTime.value + dt) % 3600;
    if (s !== st.prev) { if (green) st.green = 0; if (s === 'finished') st.fin = 0; st.prev = s; }
    st.green = jaune ? 0 : st.green + dt; st.fin += dt;          // départ lancé et relance : l'ovation part au drapeau vert, pas pendant le tour de lancement
    const lead = G.order && G.order[0], last = green && lead && R.laps > 1 && lead.lapNo >= R.laps;
    const want = s === 'finished' ? (st.fin < 14 ? 1.1 : 0.5) : green ? (jaune ? 0.08 : Math.max(last ? 0.36 : 0.13, 1.1 - st.green * 0.13)) : s === 'countdown' ? 0.6 : s === 'grid' ? 0.22 : 0.15;
    st.cheer += (want - st.cheer) * Math.min(1, dt * (want > st.cheer ? 2.6 : 0.9)); CROWD_U.uCheer.value = st.cheer;
    const run = green && !jaune, hot = (v, c, r, w) => { const k = run && c && c.pj && !c.gone && !c.out && Math.hypot(c.vx, c.vz) > 8 ? w : 0; if (k) place(v, c.pj.s, r, v.w); v.w += (k - v.w) * Math.min(1, dt * 4); };
    if (run && (st.scan -= dt) <= 0) { st.scan = 0.25; scan(G, R); }
    hot(V[0], p, 48, p && p.rank <= 3 ? 0.55 : 0.42); hot(V[1], lead === p ? null : lead, 48, 0.45); hot(V[2], st.bat, 42, 0.5);
    st.evT += dt; V[3].w = st.evW * Math.max(0, 1 - st.evT / st.evD);
    ola(G, dt, s === 'grid' || jaune);
    const L = Look.level, sky = Night.on ? 1 : 0; CROWD_U.uNight.value = sky;
    CROWD_U.uFlash.value = L >= 2 ? (L >= 4 ? 1 : 0.5) * (s === 'finished' ? 2.5 : green ? 1 : 0.4) : 0;
    const rain = Weather.rain || 0; CROWD_U.uRain.value += (rain - CROWD_U.uRain.value) * Math.min(1, dt * 0.5); if (umb) umb.visible = CROWD_U.uRain.value > 0.03;
  }
  const api = { alea, aplats, build3D, accessoires, start, update, evt, choc, st, FILL, stat: { ola: 0, evt: 0 } };
  return api;
})();
