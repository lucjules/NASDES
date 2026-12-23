'use strict';
/* =====================================================================
   9n. AMBIANCE ET RENDU HYPER (OVALIA 2 · lot 6)
   Tous niveaux, selon le coût : heures de la journée (aube, fin d'après-midi dorée), ciel qui évolue pendant une longue course
   (le soleil se couche, les projecteurs s'allument), nuages qui dérivent, piste qui fonce sous la pluie, gouttes sur la caméra,
   flaques, trajectoire qui sèche en premier.
   Hyper : post-traitement (étalonnage, vignettage, flou de vitesse, profondeur de champ), foule en 3D, décor dense, ombres du décor,
   vitres teintées avec pilote casqué, jantes à rayons et disques de frein qui rougissent, salissures qui s'accumulent.
   Hyper Max : relief généré des surfaces, reflets en temps réel (carrosseries, vitres, piste mouillée, flaques), image suréchantillonnée
   avec anticrénelage, particules doublées.
   ===================================================================== */

/* ---------- heures de la journée ---------- */
Object.assign(CFG.career.skies, {
  dawn: { bg: 0xdcc8c8, hemi: 0.6, sun: 0.42, sunCol: 0xffc9a0, tint: 0xead2d6, fog: 0.55 },
  golden: { bg: 0xf4d09c, hemi: 0.72, sun: 0.74, sunCol: 0xffbd68, tint: 0xffe8d2, fog: 0.9 }
});
for (const k of ['dawn', 'golden']) if (!Save.SKIES.includes(k)) Save.SKIES.push(k);
QUICK_SKIES.length = 0;
QUICK_SKIES.push(['dawn', 'Aube'], ['day', 'Jour'], ['hot', 'Plein soleil'], ['golden', 'Fin d\'après-midi'], ['dusk', 'Crépuscule'], ['night', 'Nuit'], ['grey', 'Couvert']);
/* une course longue (4 min et plus) qui part à l'aube ou en fin de journée voit le ciel changer */
const SKY_PATH = { dawn: ['dawn', 'day'], golden: ['golden', 'dusk', 'night'], dusk: ['dusk', 'night'] };
const SKY_SUN = (k) => (k === 'night' ? -1 : k === 'hot' ? 12 : k === 'grey' ? 2 : k === 'dusk' ? 3 : 8);          // mêmes valeurs que Weather.make
const SKY_AIR = (k) => (k === 'night' ? -9 : k === 'hot' ? 5 : k === 'grey' || k === 'dusk' ? -3 : 0);

/* ---------- foule en 3D (Hyper) : un spectateur par place, instancié, qui se lève quand ça bouge ---------- */
const CROWD_U = { uTime: { value: 0 }, uCheer: { value: 0.35 } };
let CROWD_GEO = null, CROWD_GRP = null;          // CROWD_GRP : la foule du circuit courant (cachée dans le cube de reflets)
function buildCrowd(arr) {
  if (!CROWD_GEO) {
    const B = new GeoBuilder(), M = new THREE.Matrix4(), skin = [[0.93, 0.76, 0.62], [0.78, 0.57, 0.42], [0.55, 0.38, 0.26]];
    B.addGeo(new THREE.BoxGeometry(0.44, 0.56, 0.26), M.makeTranslation(0, 0.3, 0), () => [1, 1, 1], 1);                       // torse : prend la couleur du maillot
    B.addGeo(new THREE.BoxGeometry(0.14, 0.42, 0.14), M.makeTranslation(0.27, 0.42, 0.02), () => [1, 1, 1], 1);
    B.addGeo(new THREE.BoxGeometry(0.14, 0.42, 0.14), M.makeTranslation(-0.27, 0.42, 0.02), () => [1, 1, 1], 1);
    B.addGeo(new THREE.IcosahedronGeometry(0.13, 0), M.makeTranslation(0, 0.72, 0), () => skin[0], 0);                         // tête
    CROWD_GEO = B.build(); CROWD_GEO.setAttribute('cmask', new THREE.BufferAttribute(new Float32Array(CROWD_GEO.userData.mask), 1));
  }
  const n = arr.length / 5, mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.userData.grain = true;          // pas le grain du décor (shader propre)
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = CROWD_U.uTime; sh.uniforms.uCheer = CROWD_U.uCheer;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float cmask; uniform float uTime; uniform float uCheer;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz = color.xyz * mix(vec3(1.0), instanceColor.xyz, cmask);\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23; float up = max(0.0, sin(uTime * (2.0 + fract(ph) * 3.0) + ph * 6.0));\ntransformed.y += up * 0.14 * uCheer; if (cmask > 0.5 && position.y > 0.4 && abs(position.x) > 0.2) transformed.y += up * uCheer * 0.3;');
  };
  /* refonte R15 : la foule est coupée en morceaux de 150 m de côté. D'un seul tenant, sa sphère englobante couvrait tout le circuit :
     les 3 448 spectateurs du circuit routier passaient en entier dans la carte des ombres (115 m autour du joueur) et à l'écran,
     même hors de vue (193 000 triangles par passe en Hyper). Les morceaux partagent la forme et la matière. */
  const T = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const shirts = [0xd83a3a, 0x2f6fd6, 0xf2c230, 0xffffff, 0x2e9e55, 0xf07a1e, 0x8a4fd0, 0x222831, 0x18a8b8, 0xe85d9a];
  const CELL = 150, cells = new Map();
  for (let i = 0; i < n; i++) { const k = Math.floor(arr[i * 5] / CELL) + ',' + Math.floor(arr[i * 5 + 2] / CELL); let c = cells.get(k); if (!c) cells.set(k, (c = [])); c.push(i); }
  const grp = new THREE.Group(); grp.name = 'foule3D'; grp.userData.mat = mat;
  for (const idx of cells.values()) {
    const m = new THREE.InstancedMesh(CROWD_GEO, mat, idx.length);
    idx.forEach((i, j) => {
      const o = i * 5, h = arr[o + 4], sc = 0.92 + ((h * 7919) % 1) * 0.16;
      Q.setFromAxisAngle(Y, arr[o + 3] + (((h * 3571) % 1) - 0.5) * 0.5); T.compose(P.set(arr[o], arr[o + 1], arr[o + 2]), Q, S.set(sc, sc, sc)); m.setMatrixAt(j, T);
      m.setColorAt(j, C.setHex(shirts[Math.floor(((h * 104729) % 1) * shirts.length)]));
    });
    m.castShadow = false; m.receiveShadow = false; grp.add(m);
  }
  CROWD_GRP = grp; return grp;
}

/* ---------- jantes à rayons, pilote casqué (niveau de détail 3) et position des roues (disques de frein) ---------- */
let WHEEL_LOG = [];
function rimSpokes(B, M, x, y, z, r, col) {
  if (CarLOD.lv < 3) return; const R = new THREE.Matrix4(), sx = Math.sign(x) || 1;
  for (let k = 0; k < 5; k++) { R.makeRotationX(k * TAU / 5).premultiply(M.makeTranslation(x + sx * 0.005, y, z)); B.addGeo(new THREE.BoxGeometry(0.03, r * 1.1, 0.05).translate(0, r * 0.45, 0), R, () => col, 0); }
}
function helmet(B, x, y, z, s, col) {
  if (CarLOD.lv < 3) return; const M = new THREE.Matrix4().makeScale(s, s, s).premultiply(new THREE.Matrix4().makeTranslation(x, y, z));
  B.addGeo(new THREE.SphereGeometry(0.16, 10, 8), M, (cx, cy, cz, nx, ny, nz) => (nz > 0.45 && Math.abs(ny) < 0.45 ? [0.06, 0.07, 0.09] : col), 0);
}
/* vitres : en Hyper, les triangles de vitre passent dans un maillage transparent (on voit le pilote) */
const GLASS_LIN = [0.13, 0.19, 0.27].map(lin);
const GLASS_MAT = new THREE.MeshStandardMaterial({ color: 0x2a3a4c, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.42, depthWrite: false });
function splitGlass(car) {
  if (car.glassMesh) { car.pivot.remove(car.glassMesh); car.glassMesh.geometry.dispose(); car.glassMesh = null; }
  if (CarLOD.lv < 3) return;
  const g = car.bodyMesh.geometry, P = g.attributes.position.array, Cc = g.attributes.color.array, mk = g.userData.mask, pq = g.userData.part, n = P.length / 9, A = g.attributes.aMtl ? g.attributes.aMtl.array : null, kept = new Int32Array(n + 1);
  const isG = (o) => { for (let k = 0; k < 3; k++) { const b = o + k * 3; if (Math.abs(Cc[b] - GLASS_LIN[0]) > 2e-3 || Math.abs(Cc[b + 1] - GLASS_LIN[1]) > 2e-3 || Math.abs(Cc[b + 2] - GLASS_LIN[2]) > 2e-3) return false; } return true; };
  const bp = [], bc = [], bm = [], bq = [], gp = [], ba = [];
  for (let t = 0; t < n; t++) { const o = t * 9; kept[t + 1] = kept[t]; if (isG(o)) { for (let k = 0; k < 9; k++) gp.push(P[o + k]); continue; } kept[t + 1]++; for (let k = 0; k < 9; k++) { bp.push(P[o + k]); bc.push(Cc[o + k]); } for (let k = 0; k < 3; k++) { bm.push(mk ? mk[t * 3 + k] : 1); bq.push(pq ? pq[t * 3 + k] : 0); if (A) ba.push(A[t * 3 + k]); } }
  if (!gp.length) return;
  const nb = new THREE.BufferGeometry(); nb.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); nb.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3)); nb.computeVertexNormals();
  nb.userData.mask = new Float32Array(bm); nb.userData.part = new Uint8Array(bq);
  if (A) { nb.setAttribute('aMtl', new THREE.Float32BufferAttribute(ba, 1)); if (g.userData.bands) nb.userData.bands = g.userData.bands.map(([s, c]) => [kept[s / 3] * 3, c]); CarFinish.prep(nb); }          // R12 : matières, bandes des pneus, normales lissées
  g.dispose(); car.geo = nb; car.bodyMesh.geometry = nb;
  car.restPos = nb.attributes.position.array.slice(); car.baseCol = nb.attributes.color.array.slice(); car.dentAmt = new Float32Array(nb.attributes.position.count);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.computeVertexNormals();
  car.glassMesh = new THREE.Mesh(gg, GLASS_MAT); car.glassMesh.renderOrder = 2; car.pivot.add(car.glassMesh);
}
{
  const rb = rebuildCar;
  rebuildCar = function (car, kind, lv) { WHEEL_LOG = []; rb(car, kind, lv); car.wheels = WHEEL_LOG.slice(); car.dirtAp = 0; car.dirt = 0; splitGlass(car); };
}

/* ---------- post-traitement (Hyper et plus) : une passe plein écran ---------- */
const Post = (() => {
  let rt = null, w = 0, h = 0, ms = -1, mat = null, scene = null, cam = null;
  const V2 = new THREE.Vector2(), PV = new THREE.Vector3();
  /* Hyper Max : air chaud (au-dessus de la piste au loin, derrière les échappements), reflets de la scène sur la piste mouillée,
     rayons du soleil et reflets dans l'objectif. Compilé seulement en Hyper Max : le shader d'Hyper ne change pas */
  const HMAX_FN = 'vec3 vpAt(vec2 q, float d) { vec4 p = uInvProj * vec4(q * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }\n' +
    'vec2 scrOf(vec3 p) { vec4 q = uProj * vec4(p, 1.0); return q.xy / q.w * 0.5 + 0.5; }\n' +
    'float flare(vec2 uv, vec2 p, float r) { float d = length((uv - p) * vec2(uAsp, 1.0)); return (1.0 - smoothstep(r * 0.35, r, d)) * 0.06 + smoothstep(r * 0.86, r, d) * (1.0 - smoothstep(r, r * 1.06, d)) * 0.05; }\n' +
    'vec2 haze(vec2 uv) {\n vec2 o = vec2(0.0); float zc = -1.0;\n' +
    ' if (uShim > 0.0) { zc = vzAt(uv); float m = smoothstep(40.0, 150.0, zc) * (1.0 - smoothstep(700.0, 1500.0, zc)) * uShim;\n' +
    '  if (m > 0.0) { float ph = uv.y * uRes.y * 0.21 + uTime * 7.0 + sin(uv.x * 37.0 + uTime * 2.3) * 3.0; o += vec2(sin(ph) * 1.1, sin(ph * 1.37 + 1.3) * 0.45) * m / uRes; } }\n' +
    ' for (int i = 0; i < 8; i++) { if (float(i) >= uHzN) break; vec4 hz = uHz[i]; vec2 dd = (uv - hz.xy) * vec2(uAsp, 1.0); dd.y -= hz.z * 0.55; float r = length(dd * vec2(1.3, 0.7)) / hz.z;\n' +
    '  if (r < 1.0) { if (zc < 0.0) zc = vzAt(uv); if (zc > hz.w - 0.5) { float f = (1.0 - r) * (1.0 - r) * (1.0 - smoothstep(24.0, 42.0, hz.w)); vec2 q = (uv - hz.xy) / hz.z;\n' +
    '   o += vec2(sin(q.y * 9.0 - uTime * 23.0 + q.x * 3.0), cos(q.x * 8.0 + uTime * 19.0 - q.y * 4.0)) * f * hz.z * 0.04; } } }\n' +
    ' return o;\n}\n';
  const HMAX_MAIN = ' if (uSSR > 0.0) { float d0 = texture2D(tDepth, uv).x; vec3 vp = vpAt(uv, d0); vec3 nn = normalize(cross(dFdx(vp), dFdy(vp))); float up = abs(dot(nn, uUpV));\n' +
    '  if (d0 < 0.99999 && up > 0.95 && vp.z > -150.0) { vec3 vd = normalize(vp), rd = reflect(vd, uUpV), p = vp + uUpV * 0.03; float st = 0.3, got = 0.0; vec2 s = uv;\n' +
    '   for (int i = 0; i < 20; i++) { vec3 pn = p + rd * st; s = scrOf(pn); if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) break; float sz = vzAt(s), rz = -pn.z;\n' +
    '    if (rz > sz + 0.03 && rz - sz < st * 2.0 + 0.4) { vec3 a = p, b = pn; for (int k = 0; k < 4; k++) { vec3 m = (a + b) * 0.5; if (-m.z > vzAt(scrOf(m))) b = m; else a = m; }\n' +
    '     s = scrOf(b); vec2 e = smoothstep(vec2(0.0), vec2(0.07), s) * (1.0 - smoothstep(vec2(0.93), vec2(1.0), s)); got = e.x * e.y * (1.0 - float(i) / 20.0); break; }\n' +
    '    p = pn; st *= 1.25; }\n' +
    '   if (got > 0.0) { float fr = 0.3 + 0.7 * pow(1.0 - max(dot(-vd, uUpV), 0.0), 5.0); c = mix(c, texture2D(tColor, s).rgb * 0.85, got * fr * uSSR * smoothstep(0.95, 0.985, up)); } } }\n' +
    ' if (uRays > 0.0) { c += uRayCol * texture2D(tRays, uv).r * uRays;\n' +
    '  if (uFlare > 0.0) { float vis = clamp(texture2D(tRays, uSun).r * 2.0, 0.0, 1.0) * uFlare; if (vis > 0.002) { vec2 ax = vec2(0.5) - uSun;\n' +
    '   c += (vec3(1.0, 0.62, 0.3) * flare(uv, uSun + ax * 0.6, 0.035) + vec3(0.35, 0.6, 1.0) * flare(uv, uSun + ax * 1.3, 0.075) * 0.55 + vec3(0.55, 1.0, 0.6) * flare(uv, uSun + ax * 1.7, 0.024) * 0.8 + vec3(0.85, 0.5, 0.95) * flare(uv, uSun + ax * 2.1, 0.13) * 0.12) * vis * 0.6; } } }\n';
  /* rayons : au quart de la taille, on marche de chaque point vers le soleil ; seul le ciel proche du soleil éclaire, le reste fait de l'ombre */
  const RAYS_FS = 'uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uSun; uniform float uAsp; varying vec2 vUv;\n' +
    'void main() { vec2 dl = (uSun - vUv) / 36.0;\n' +
    ' vec2 p = vUv + dl * fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453); float il = 1.0, acc = 0.0;\n' +
    ' for (int i = 0; i < 36; i++) { if (p.x >= 0.0 && p.x <= 1.0 && p.y >= 0.0 && p.y <= 1.0) { float sky = step(0.99999, texture2D(tDepth, p).x); vec3 s = texture2D(tColor, p).rgb;\n' +
    '  float pr = max(0.0, 1.0 - length((p - uSun) * vec2(uAsp, 1.0)) / 0.45); acc += sky * pr * pr * (0.3 + dot(s, vec3(0.2126, 0.7152, 0.0722))) * il; } il *= 0.955; p += dl; }\n' +
    ' gl_FragColor = vec4(vec3(acc / 12.0), 1.0); }';
  const FS = '#include <packing>\nuniform sampler2D tColor; uniform sampler2D tDepth; uniform float uNear; uniform float uFar; uniform float uSpeed; uniform float uFocus; uniform float uDof; uniform float uVig; uniform float uSat; uniform float uCon; uniform float uWarm; uniform vec2 uRes; uniform sampler2D tBloom; uniform float uBloom; uniform float uTone; uniform float uExpo; uniform float uAO; uniform float uFoc; varying vec2 vUv;\n' +
    '#if HMAX\nuniform float uTime; uniform float uAsp; uniform sampler2D tRays; uniform float uRays; uniform vec3 uRayCol; uniform vec2 uSun; uniform float uFlare; uniform float uShim; uniform vec4 uHz[8]; uniform float uHzN; uniform float uSSR; uniform mat4 uProj; uniform mat4 uInvProj; uniform vec3 uUpV;\n#endif\n' +
    'vec3 nTone(vec3 c) { float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float pk = max(c.r, max(c.g, c.b)); if (pk < 0.76) return c; float np = 1.0 - 0.0576 / (pk - 0.52); c *= np / pk; float g = 1.0 - 1.0 / (0.15 * (pk - np) + 1.0); return mix(c, vec3(np), g); }\n' +
    'float vzAt(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar); }\n' +
    '#if HMAX\n' + HMAX_FN + '#endif\n' +
    'void main() {\n vec2 uv = vUv;\n#if HMAX\n uv += haze(uv);\n#endif\n vec3 c = texture2D(tColor, uv).rgb;\n' +
    ' vec2 d = uv - vec2(0.5, 0.56); float mb = uSpeed * smoothstep(0.1, 0.6, length(d));\n' +
    ' if (mb > 0.0005) { vec3 a = c; for (int i = 1; i < 7; i++) a += texture2D(tColor, uv - d * mb * float(i) / 7.0).rgb; c = a / 7.0; }\n' +
    ' if (uDof > 0.0) { float z = vzAt(uv); float coc = clamp((z - uFocus) / (uFocus * 9.0), 0.0, 1.0) * uDof; if (coc > 0.04) { vec2 px = coc * 2.4 / uRes; vec3 a = c;\n' +
    '  a += texture2D(tColor, uv + vec2(1.0, 0.0) * px).rgb + texture2D(tColor, uv + vec2(-1.0, 0.0) * px).rgb + texture2D(tColor, uv + vec2(0.0, 1.0) * px).rgb + texture2D(tColor, uv + vec2(0.0, -1.0) * px).rgb;\n' +
    '  a += texture2D(tColor, uv + vec2(0.7, 0.7) * px).rgb + texture2D(tColor, uv + vec2(-0.7, 0.7) * px).rgb + texture2D(tColor, uv + vec2(0.7, -0.7) * px).rgb + texture2D(tColor, uv + vec2(-0.7, -0.7) * px).rgb; c = a / 9.0; } }\n' +
    ' if (uAO > 0.0) { float z = vzAt(uv); if (z < 120.0) { float rp = clamp(0.4 * uFoc / z, 2.0, 24.0), occ = 0.0, ws = 0.0, rg = 0.5 + z * 0.015;\n' +
    '  for (int i = 0; i < 8; i++) { float a = float(i) * 0.3927 + 0.2; vec2 o = vec2(cos(a), sin(a)) * rp / uRes;\n' +
    '   for (int j = 1; j <= 2; j++) { vec2 oo = o * float(j) * 0.5; float za = vzAt(uv + oo), zb = vzAt(uv - oo);\n' +
    '    float w = (1.0 - smoothstep(rg * 0.5, rg, abs(z - za))) * (1.0 - smoothstep(rg * 0.5, rg, abs(z - zb)));\n' +
    '    occ += max(0.0, (z / za + z / zb) * 0.5 - 1.0) * z * w; ws += 1.0; } }\n' +
    '  c *= 1.0 - clamp(occ / ws / 0.12, 0.0, 1.0) * uAO * (1.0 - smoothstep(60.0, 120.0, z)); } }\n' +
    '#if HMAX\n' + HMAX_MAIN + '#endif\n' +
    ' if (uBloom > 0.0) c += texture2D(tBloom, uv).rgb * uBloom;\n if (uTone > 0.5) c = nTone(c * uExpo);\n' +
    ' float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, uSat), 0.0);\n' +
    ' vec3 p = sqrt(c); p = mix(p, p * p * (3.0 - 2.0 * p), uCon); c = p * p;\n' +
    ' c *= vec3(1.0 + uWarm, 1.0 + uWarm * 0.3, 1.0 - uWarm);\n' +
    ' float v = smoothstep(1.0, 0.32, length((uv - 0.5) * vec2(1.15, 1.0))); c *= mix(1.0, v, uVig);\n' +
    ' gl_FragColor = vec4(c, 1.0);\n #include <colorspace_fragment>\n}';
  function init() {
    mat = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null }, tDepth: { value: null }, uNear: { value: 0.5 }, uFar: { value: 4500 }, uSpeed: { value: 0 }, uFocus: { value: 10 }, uDof: { value: 0 }, uVig: { value: 0.32 }, uSat: { value: 1.08 }, uCon: { value: 0.16 }, uWarm: { value: 0.015 }, uRes: { value: new THREE.Vector2(1, 1) }, tBloom: { value: null }, uBloom: { value: 0 }, uTone: { value: 0 }, uExpo: { value: 1 }, uAO: { value: 0 }, uFoc: { value: 600 },
        uTime: { value: 0 }, uAsp: { value: 1 }, tRays: { value: null }, uRays: { value: 0 }, uRayCol: { value: new THREE.Color() }, uSun: { value: new THREE.Vector2(0.5, 0.5) }, uFlare: { value: 0 }, uShim: { value: 0 },
        uHz: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uHzN: { value: 0 }, uSSR: { value: 0 }, uProj: { value: new THREE.Matrix4() }, uInvProj: { value: new THREE.Matrix4() }, uUpV: { value: new THREE.Vector3(0, 1, 0) } },
      defines: { HMAX: 0 }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FS, depthTest: false, depthWrite: false, toneMapped: false
    });
    scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; scene.add(q);
  }
  /* Rendu 2027 : halo autour des lumières fortes (ce qui dépasse le blanc avant la courbe de tons), calculé au quart de la taille */
  let bA = null, bB = null, bq = null, bScene = null, mBright = null, mBlur = null;
  const BVS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  function bloomInit() {
    mBright = new THREE.ShaderMaterial({ uniforms: { tColor: { value: null }, uThr: { value: 1.3 }, uPx: { value: new THREE.Vector2() } }, vertexShader: BVS, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: 'uniform sampler2D tColor; uniform float uThr; uniform vec2 uPx; varying vec2 vUv;\nvec3 bp(vec2 o) { vec3 c = texture2D(tColor, vUv + o * uPx).rgb; float l = max(c.r, max(c.g, c.b)); return c * smoothstep(uThr, uThr * 1.8, l); }\nvoid main() { vec3 c = bp(vec2(-1.5)) + bp(vec2(1.5, -1.5)) + bp(vec2(-1.5, 1.5)) + bp(vec2(1.5)); gl_FragColor = vec4(min(c * 0.25, vec3(16.0)), 1.0); }' });
    mBlur = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: BVS, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: 'uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;\nvoid main() { vec3 c = texture2D(tSrc, vUv).rgb * 0.227 + (texture2D(tSrc, vUv + uDir * 1.385).rgb + texture2D(tSrc, vUv - uDir * 1.385).rgb) * 0.316 + (texture2D(tSrc, vUv + uDir * 3.231).rgb + texture2D(tSrc, vUv - uDir * 3.231).rgb) * 0.07; gl_FragColor = vec4(c, 1.0); }' });
    bScene = new THREE.Scene(); bq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mBright); bq.frustumCulled = false; bScene.add(bq);
  }
  function bloom(R) {
    if (!mBright) bloomInit();
    const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2), B = mBlur.uniforms;
    if (!bA || bA.width !== bw || bA.height !== bh) { if (bA) { bA.dispose(); bB.dispose(); } const o = { type: THREE.HalfFloatType, depthBuffer: false }; bA = new THREE.WebGLRenderTarget(bw, bh, o); bB = new THREE.WebGLRenderTarget(bw, bh, o); }
    bq.material = mBright; mBright.uniforms.tColor.value = rt.texture; mBright.uniforms.uPx.value.set(1 / w, 1 / h); R.setRenderTarget(bA); R.render(bScene, cam);
    bq.material = mBlur;
    for (const k of [1, 2.2]) { B.tSrc.value = bA.texture; B.uDir.value.set(k / bw, 0); R.setRenderTarget(bB); R.render(bScene, cam); B.tSrc.value = bB.texture; B.uDir.value.set(0, k / bh); R.setRenderTarget(bA); R.render(bScene, cam); }
    return bA.texture;
  }
  const GRADE = { day: [0.012, 1.08, 0.16], hot: [0.03, 1.1, 0.2], golden: [0.05, 1.1, 0.17], dusk: [0.045, 1.06, 0.15], dawn: [0.02, 1.02, 0.13], grey: [-0.012, 0.9, 0.1], night: [-0.02, 0.96, 0.18] };          // chaleur, saturation, contraste
  /* Hyper Max : rayons du soleil au quart de la taille, adoucis par le flou du halo (2 passes) */
  let rA = null, rB = null, mRays = null;
  function rays(R) {
    if (!mBright) bloomInit();
    if (!mRays) mRays = new THREE.ShaderMaterial({ uniforms: { tColor: { value: null }, tDepth: { value: null }, uSun: { value: new THREE.Vector2() }, uAsp: { value: 1 } }, vertexShader: BVS, fragmentShader: RAYS_FS, depthTest: false, depthWrite: false, toneMapped: false });
    const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2), U = mat.uniforms, RU = mRays.uniforms, B = mBlur.uniforms;
    if (!rA || rA.width !== bw || rA.height !== bh) { if (rA) { rA.dispose(); rB.dispose(); } const o = { type: THREE.HalfFloatType, depthBuffer: false }; rA = new THREE.WebGLRenderTarget(bw, bh, o); rB = new THREE.WebGLRenderTarget(bw, bh, o); }
    RU.tColor.value = rt.texture; RU.tDepth.value = rt.depthTexture; RU.uSun.value.copy(U.uSun.value); RU.uAsp.value = U.uAsp.value;
    bq.material = mRays; R.setRenderTarget(rA); R.render(bScene, cam);
    bq.material = mBlur; B.tSrc.value = rA.texture; B.uDir.value.set(1.5 / bw, 0); R.setRenderTarget(rB); R.render(bScene, cam); B.tSrc.value = rB.texture; B.uDir.value.set(0, 1.5 / bh); R.setRenderTarget(rA); R.render(bScene, cam);
    return rA.texture;
  }
  /* réglages de chaque image en Hyper Max : soleil à l'écran, air chaud, reflets de la piste mouillée */
  const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const SUNW = new THREE.Vector3(), FWD = new THREE.Vector3(), HV = new THREE.Vector3(), NOHEAT = new Set(['fe', 'mower', 'kart']), SHIM = { hot: 1, day: 0.55, golden: 0.35, dawn: 0.18 }, RAYK = { golden: 1.5, dusk: 1.6, dawn: 1.4, hot: 0.8 }, hz = [];
  function hyper(G, camera, U) {
    const o = G.profile.opt, L = G.look || {}, rain = Weather.rain || 0, wet = Weather.wet || 0, tun = G._tunIn || 0, racing = G.race.state !== 'menu';
    U.uTime.value = G.time || 0; U.uAsp.value = w / Math.max(1, h);
    U.uProj.value.copy(camera.projectionMatrix); U.uInvProj.value.copy(camera.projectionMatrixInverse); U.uUpV.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    // rayons et reflets d'objectif : seulement avec le ciel calculé (il dessine le soleil) ; plus forts quand le soleil est bas
    let ry = 0;
    if (typeof R2 !== 'undefined' && R2.on(G) && o.fxBloom !== 0) {
      SUNW.copy(R2.U.uSunDir.value).normalize(); camera.getWorldDirection(FWD); const f = FWD.dot(SUNW);
      if (f > 0.05) {
        HV.copy(camera.position).addScaledVector(SUNW, 1000).project(camera); const m = Math.max(Math.abs(HV.x), Math.abs(HV.y));
        U.uSun.value.set(HV.x * 0.5 + 0.5, HV.y * 0.5 + 0.5); ry = (R2.U.uSun.value || 0) * (1 - sst(1, 1.8, m)) * sst(0.05, 0.3, f) * (1 - tun) * (1 - 0.8 * rain) * 0.16 * (RAYK[L.id] || 1);
      }
      U.uRayCol.value.copy(G.sun.color);
    }
    U.uRays.value = ry; U.uFlare.value = ry > 0 && !o.motion ? Math.min(1, ry * 3.5) : 0;
    // air chaud : au loin sur la piste (selon le soleil) et derrière les échappements des voitures proches, devant la caméra
    const nt = L.nt != null ? L.nt : L.night ? 1 : 0, sh = !o.motion && racing ? (SHIM[L.id] || 0) * (1 - wet) * (1 - rain) * (1 - nt) * (1 - tun) : 0;
    U.uShim.value = sh; hz.length = 0;
    if (!o.motion && racing && !Photo.on) {
      const tn = Math.tan(camera.fov * Math.PI / 360), cock = ChaseCam.mode === 3;
      for (const c of G.cars) {
        if (c.gone || c.absent || c.out || !c.group.visible || NOHEAT.has(c.kind) || (cock && c === G.player)) continue;
        const hl = (c.hl || 2.3) + 0.12; HV.set(c.x - Math.sin(c.th) * hl, (c.y || 0) + 0.5, c.z - Math.cos(c.th) * hl).applyMatrix4(camera.matrixWorldInverse);
        const z = -HV.z; if (z < 1.5 || z > 42) continue;
        HV.applyMatrix4(camera.projectionMatrix); if (Math.abs(HV.x) > 1.3 || Math.abs(HV.y) > 1.3) continue;
        hz.push([HV.x * 0.5 + 0.5, HV.y * 0.5 + 0.5, 0.5 * 1.1 / (tn * z), z]);
      }
      hz.sort((a, b) => a[3] - b[3]);
    }
    const n = Math.min(8, hz.length); for (let i = 0; i < n; i++) U.uHz.value[i].set(hz[i][0], hz[i][1], hz[i][2], hz[i][3]); U.uHzN.value = n;
    // reflets de la scène (voitures, murs, panneaux) sur la piste mouillée
    U.uSSR.value = racing || Photo.on ? clamp((wet - 0.08) / 0.5, 0, 1) * 0.72 : 0;
  }
  const wanted = (G) => Look.level >= 3 && !Duo.on;
  function render(G, sc, camera) {
    const R = G.renderer; if (!wanted(G)) { R.render(sc, camera); return; }
    if (!mat) init();
    R.getDrawingBufferSize(V2); const samples = Look.level >= 4 ? 4 : 0;
    if (!rt || V2.x !== w || V2.y !== h || samples !== ms) {
      if (rt) rt.dispose(); w = V2.x; h = V2.y; ms = samples;
      rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h) });
      mat.uniforms.tColor.value = rt.texture; mat.uniforms.tDepth.value = rt.depthTexture; mat.uniforms.uRes.value.set(w, h);
    }
    const U = mat.uniforms, p = G.player, o = G.profile.opt, racing = G.race.state === 'green' || G.race.state === 'finished', chase = ChaseCam.mode < 3 && !Photo.on && !Replay.on.v;
    const calm = !!o.motion || !o.sfx || G.paused || !racing || G.overlayOpen();
    U.uNear.value = camera.near; U.uFar.value = camera.far;
    U.uSpeed.value = calm || !o.fxBlur ? 0 : clamp((Math.hypot(p.vx, p.vz) - 45) / 40, 0, 1) * (o.sfx === 2 ? 0.045 : 0.025);
    U.uFocus.value = Math.max(6, camera.position.distanceTo(PV.set(p.x, p.y + 0.8, p.z)) * 2.2); U.uDof.value = !o.fxDof ? 0 : chase && racing && !o.motion ? 1 : Photo.on ? 0.6 : 0;          // chaque effet a son réglage
    U.uVig.value = !o.fxVig ? 0 : Look.level >= 4 ? 0.36 : 0.3; U.uWarm.value = !o.fxGrade ? 0 : G.look && G.look.night ? -0.01 : 0.015; U.uSat.value = o.fxGrade ? 1.08 : 1; U.uCon.value = o.fxGrade ? 0.16 : 0;
    const r2 = typeof R2 !== 'undefined' && R2.on(G), nt = G.look && G.look.nt != null ? G.look.nt : G.look && G.look.night ? 1 : 0;          // Rendu 2027 : courbe de tons et halo des lumières
    U.uTone.value = r2 ? 1 : 0; U.uExpo.value = r2 ? R.toneMappingExposure : 1; U.uBloom.value = r2 && o.fxBloom !== 0 ? 0.12 + 0.1 * nt : 0;
    U.uAO.value = r2 ? (Look.level >= 4 ? 0.62 : 0.5) : 0; U.uFoc.value = 0.5 * h / Math.tan(camera.fov * Math.PI / 360);          // ombrage d'ambiance : recoins, dessous des voitures, pied des murs
    if (r2 && o.fxGrade) { const g = GRADE[G.look && G.look.nt > 0.5 ? 'night' : G.look && G.look.id] || GRADE.day; U.uWarm.value = g[0]; U.uSat.value = g[1]; U.uCon.value = g[2]; }          // étalonnage propre à chaque heure
    const hm = Look.level >= 4 ? 1 : 0; if (mat.defines.HMAX !== hm) { mat.defines.HMAX = hm; mat.needsUpdate = true; }
    if (hm) hyper(G, camera, U); else U.uRays.value = 0;
    R.setRenderTarget(rt); R.render(sc, camera); if (U.uBloom.value > 0) U.tBloom.value = bloom(R); if (U.uRays.value > 0) U.tRays.value = rays(R); R.setRenderTarget(null); R.render(scene, cam);
  }
  return { render, wanted };
})();

/* ---------- gouttes sur la caméra (Moyen et plus) ---------- */
const Drops = (() => {
  let cv = null, cx = null, spr = null, list = [], acc = 0, tick = 0, shown = false;
  function sprite() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(28, 26, 4, 32, 32, 30);
    r.addColorStop(0, 'rgba(255,255,255,0.05)'); r.addColorStop(0.7, 'rgba(210,225,240,0.18)'); r.addColorStop(0.92, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(24, 22, 5, 0, TAU); g.fill(); return c;
  }
  function ensure() {
    if (cv) return; cv = document.createElement('canvas'); cv.id = 'drops'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;display:none';
    $('stage').insertAdjacentElement('afterend', cv); cx = cv.getContext('2d'); spr = sprite();
  }
  function update(G, dt) {
    const on = Look.level >= 1 && Weather.rain > 0.05 && ChaseCam.mode < 4 && !Replay.on.v && !Photo.on && !Duo.on && G.race.state !== 'menu' && !G.overlayOpen() && !G.profile.opt.motion;
    if (!on) { if (shown) { shown = false; cv.style.display = 'none'; list.length = 0; } return; }
    ensure(); if (!shown) { shown = true; cv.style.display = 'block'; }
    const W = Math.round(innerWidth / 2), H = Math.round(innerHeight / 2); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const v = Math.hypot(G.player.vx, G.player.vz), max = Look.level >= 3 ? 70 : 40;
    acc += dt * Weather.rain * (1 - (G._tunIn || 0)) * (14 + v * 0.25);          // lot 9 : pas de nouvelles gouttes sous un tunnel (celles qui sont là glissent) while (acc > 1 && list.length < max) { acc -= 1; list.push({ x: Math.random() * W, y: Math.random() * H * 0.9, r: (4 + Math.random() * 10) * H / 540, t: 0, life: 1.2 + Math.random() * 2.5, vy: 0 }); }
    if (acc > 1) acc = 1;
    for (const d of list) { d.t += dt * (1 + 2 * (G._tunIn || 0)); d.vy += dt * (6 + v * 0.9) * (d.r > 9 ? 1 : 0.3); d.y += d.vy * dt; if (v > 30) d.x += (d.x - W / 2) * dt * v / 90; }
    list = list.filter((d) => d.t < d.life && d.y < H + 20);
    if ((tick = (tick + 1) % 2) !== 0) return;                    // dessin une image sur deux
    cx.clearRect(0, 0, W, H);
    for (const d of list) { const a = Math.min(1, (d.life - d.t) * 2, d.t * 8); cx.globalAlpha = a * 0.9; cx.drawImage(spr, d.x - d.r, d.y - d.r * (1 + Math.min(1.5, d.vy / 40)), d.r * 2, d.r * 2 * (1 + Math.min(1.5, d.vy / 40))); }
    cx.globalAlpha = 1;
  }
  return { update };
})();

/* ---------- l'ambiance de la course ---------- */
const Amb = (() => {
  let evo = null, green = 0, trackId = null, bins = null, strip = null, stripT = 0, pud = null, cube = null, cubeCam = null, cubeN = 0, pmrem = null, pmRT = null, brakes = null, heat = null, rr = 0, fxK = 1, frame = 0;
  const C1 = new THREE.Color(), F = {}, M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), CC = new THREE.Color(), V = new THREE.Vector3(), Vn = new THREE.Vector3(), Vt = new THREE.Vector3(), Vl = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  const surfY = (f, lat, s) => Track.heightAt(f.bank || 0, lat) + (s != null ? Track.elevAt(s) : 0);
  /* ---- ciel qui évolue ---- */
  function skyBlend(G, u) {
    const P = evo.path, x = clamp(u, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(x)), f = x - i, a = CFG.career.skies[P[i]], b = CFG.career.skies[P[i + 1]], L = G.look; if (!L) return;
    L.bg.setHex(a.bg).lerp(C1.setHex(b.bg), f); L.tint.setHex(a.tint).lerp(C1.setHex(b.tint), f); L.hemi = lerp(a.hemi, b.hemi, f); L.sun = lerp(a.sun, b.sun, f); L.fog = lerp(a.fog || 1, b.fog || 1, f);
    if (a.el != null && b.el != null) { L.el = lerp(a.el, b.el, f); L.az = lerp(a.az, b.az, f); L.nt = lerp(a.nt || 0, b.nt || 0, f); L.cov = lerp(a.cov, b.cov, f); }          // Rendu 2027 : le soleil descend avec le ciel (15zm-rendu2.js)
    G.sun.color.setHex(a.sunCol).lerp(C1.setHex(b.sunCol), f); if (G.clouds) G.clouds.material.color.copy(L.tint);
    // l'air et la piste se refroidissent avec le ciel (avant : piste à 37 °C une fois la nuit tombée)
    if (evo.sun0 == null) { evo.sun0 = Weather.sun; evo.air0 = Weather.tAir; }
    Weather.sun = Math.max(-1, evo.sun0 + lerp(SKY_SUN(P[i]), SKY_SUN(P[i + 1]), f) - SKY_SUN(P[0]));
    Weather.tAir = evo.air0 + lerp(SKY_AIR(P[i]), SKY_AIR(P[i + 1]), f) - SKY_AIR(P[0]);
    const night = P[i] === 'night' ? P[i + 1] === 'night' || f < 0.4 : P[i + 1] === 'night' && f > 0.6;          // lot 11 : plusieurs heures de nuit de suite (avant : les projecteurs s'éteignaient au début de chaque tranche), et l'aube les éteint
    if (night !== !!L.night) { L.night = night; Night.apply(night); G.detail(night ? T('Les projecteurs s\'allument') : T('Le jour se lève : les projecteurs s\'éteignent'), 1800); }
  }
  /* ---- trajectoire : position latérale moyenne des voitures, par tranche de 8 m ---- */
  function lineReset() { const n = Math.max(8, Math.ceil(Track.total / 8)); bins = { n, sum: new Float32Array(n), cnt: new Float32Array(n) }; }
  function lineFeed(G) {
    for (let k = 0; k < 4; k++) {
      const c = G.cars[rr = (rr + 1) % G.cars.length]; if (!c || c.absent || c.out || c.gone || !c.pj) continue;
      const b = Math.floor(Track.wrap(c.pj.s) / 8) % bins.n; bins.sum[b] += c.pj.lat; bins.cnt[b] += 1; if (bins.cnt[b] > 120) { bins.sum[b] *= 0.5; bins.cnt[b] *= 0.5; }
    }
  }
  const latAt = (b) => { let s = 0, n = 0; for (let k = -2; k <= 2; k++) { const j = (b + k + bins.n) % bins.n; s += bins.sum[j]; n += bins.cnt[j]; } return n > 0.5 ? clamp(s / n, -Track.HW + 1.5, Track.HW - 1.5) : 0; };
  /* ---- bande qui sèche : elle éclaircit l'image (mélange multiplicatif) là où passent les voitures ---- */
  function buildStrip(G) {
    if (strip) { strip.parent && strip.parent.remove(strip); strip.geometry.dispose(); }
    const n = bins.n + 1, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
    const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    strip = new THREE.Mesh(g, m); strip.frustumCulled = false; strip.visible = false; G.envGroup.add(strip); stripT = 99;
  }
  function placeStrip() {
    const pa = strip.geometry.attributes.position, A = pa.array, HWd = 1.15;
    for (let i = 0; i <= bins.n; i++) {
      const b = i % bins.n, f = Track.frame(b * 8, F), lat = latAt(b), o = i * 6;
      A[o] = f.x + f.lx * (lat + HWd); A[o + 1] = surfY(f, lat + HWd, b * 8) + 0.035; A[o + 2] = f.z + f.lz * (lat + HWd);
      A[o + 3] = f.x + f.lx * (lat - HWd); A[o + 4] = surfY(f, lat - HWd, b * 8) + 0.035; A[o + 5] = f.z + f.lz * (lat - HWd);
    }
    pa.needsUpdate = true;
  }
  /* ---- flaques : au bas des virages relevés, le long des bords sur les circuits plats ---- */
  function buildPuddles(G) {
    if (pud) { pud.parent && pud.parent.remove(pud); }
    const n = 34, rng = mulberry32((Track.total * 1000) | 0), HW = Track.HW, banked = Track.bankMax > 0.05;
    const mat = new THREE.MeshStandardMaterial({ color: 0x1b222b, roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0, depthWrite: false, envMap: Look.envMap(G.renderer), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    pud = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), mat, n); pud.frustumCulled = false; pud.visible = false; pud.renderOrder = 1;
    for (let i = 0; i < n; i++) {
      const s = rng() * Track.total, f = Track.frame(s, F), side = banked ? 1 : rng() < 0.5 ? 1 : -1, lat = side * (HW - 0.9 - rng() * 2.2);
      Vt.set(-f.lz, 0, f.lx).normalize(); const dh = surfY(f, lat + 0.5, s) - surfY(f, lat - 0.5, s); Vl.set(f.lx, dh, f.lz).normalize(); Vn.crossVectors(Vt, Vl).normalize(); if (Vn.y < 0) Vn.negate();
      M4.makeBasis(Vt, Vl, Vn); Q.setFromRotationMatrix(M4); const ln = 1.4 + rng() * 2.6, wd = 0.7 + rng() * 1.1;
      M4.compose(V.set(f.x + f.lx * lat, surfY(f, lat, s) + 0.03, f.z + f.lz * lat).addScaledVector(Vn, 0.01), Q, S.set(ln, wd, 1)); pud.setMatrixAt(i, M4);
    }
    G.envGroup.add(pud);
  }
  /* ---- reflets en temps réel (Hyper Max) : un cube de reflets autour de la voiture du joueur ---- */
  /* refonte R15 : une face du cube par image, à tour de rôle (le cube entier est refait toutes les 6 images) ; avant, les 6 faces et le
     prétraitement des reflets tombaient sur la même image, une image sur 5 : 940 appels de dessin au lieu de 260, un à-coup régulier.
     all : les 6 faces d'un coup (création du cube, retour du contexte WebGL) */
  function cubeFace(R, scene, f) {
    if (cubeCam.coordinateSystem !== R.coordinateSystem) { cubeCam.coordinateSystem = R.coordinateSystem; cubeCam.updateCoordinateSystem(); }
    const old = R.getRenderTarget(), oF = R.getActiveCubeFace(), oM = R.getActiveMipmapLevel(), tex = cube.texture, au = tex.mipmapsAutoUpdate;
    tex.mipmapsAutoUpdate = f === 5 && au;          // niveaux de détail refaits après la dernière face seulement
    R.setRenderTarget(cube, f, 0); R.render(scene, cubeCam.children[f]); R.setRenderTarget(old, oF, oM);
    tex.mipmapsAutoUpdate = au; if (f === 5) cubePM(R);
  }
  /* préfiltrage des reflets (PMREM), fait ici après la dernière face, et non plus laissé à three.js : il le faisait au premier dessin qui
     lisait le cube, et quand ce dessin était celui d'une face du cube suivant (simulation sans image entre deux pas), le préfiltrage
     était faux */
  function cubePM(R) { if (!pmrem) pmrem = new THREE.PMREMGenerator(R); const old = R.getRenderTarget(), oF = R.getActiveCubeFace(), oM = R.getActiveMipmapLevel(); pmRT = pmrem.fromCubemap(cube.texture, pmRT); R.setRenderTarget(old, oF, oM); }
  function cubeUpdate(G, all) {
    if (!cube) { cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); cubeCam = new THREE.CubeCamera(1, 1600, cube); all = true; }
    const p = G.player, vis = p.group.visible;
    p.group.visible = false; if (strip) strip.visible = false; const env = WET.uEnv.value; WET.uEnv.value = null;          // le cube ne doit pas s'échantillonner lui-même
    /* refonte R15 : ni la foule 3D ni les voitures à plus de 35 m dans le cube (128 pixels par face : une dizaine de pixels chacune).
       Avec 30 voitures, la face tournée vers le peloton faisait jusqu'à 300 appels de dessin, 11 par voiture */
    const hid = [], cg = CROWD_GRP && CROWD_GRP.visible ? CROWD_GRP : null; if (cg) cg.visible = false;
    for (const c of G.cars) { if (c === p || !c.group.visible) continue; const dx = c.x - p.x, dz = c.z - p.z; if (dx * dx + dz * dz > 35 * 35) { c.group.visible = false; hid.push(c); } }
    cubeCam.position.set(p.x, (p.y || 0) + 1.1, p.z); cubeCam.updateMatrixWorld();
    if (all) { cubeCam.update(G.renderer, G.scene); cubePM(G.renderer); cubeN = 0; } else { cubeFace(G.renderer, G.scene, cubeN); cubeN = (cubeN + 1) % 6; }
    p.group.visible = vis; WET.uEnv.value = env; if (cg) cg.visible = true; for (const c of hid) c.group.visible = true;
  }
  function envSet(G, on) {
    const pm = Look.paint, env = on && cube && pmRT ? pmRT.texture : Look.envMap(G.renderer);          // reflets préfiltrés du cube (cubePM)
    if (pm && pm.envMap !== env) { pm.envMap = env; pm.needsUpdate = true; }
    if (GLASS_MAT.envMap !== env) { GLASS_MAT.envMap = env; GLASS_MAT.needsUpdate = true; }
    if (pud && pud.material.envMap !== env) { pud.material.envMap = env; pud.material.needsUpdate = true; }
    WET.uEnv.value = on && cube ? cube.texture : null;
  }
  /* ---- disques de frein qui rougissent (Hyper) ; ceux des roues avant braquent avec elles (15zb-vehicules.js) ---- */
  function buildBrakes(G) {
    const n = G.cars.length * 4; heat = new Float32Array(G.cars.length);
    brakes = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.025, 18).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), n);
    brakes.frustumCulled = false; brakes.count = 0; G.scene.add(brakes);
  }
  function brakesUpdate(G, dt) {
    if (!brakes) buildBrakes(G); let k = 0;
    if (Look.level >= 3) for (let i = 0; i < G.cars.length; i++) {
      const c = G.cars[i]; if (!c || c.absent || c.gone || !c.group.visible || !c.wheels) continue;
      const v = Math.abs(c.vf || 0), h = heat[i] = clamp(heat[i] + (c.brk > 0.2 ? c.brk * v / 55 * 1.4 : 0) * dt - (0.18 + v * 0.004) * dt, 0, 1); if (h < 0.04) continue;
      CC.setRGB(h, h * h * 0.42, h * h * h * h * 0.12); c.pivot.updateMatrixWorld();
      for (const w of c.wheels) { if (k >= brakes.instanceMatrix.count) break; M5.makeScale(0.24, w.r, w.r).premultiply(M4.makeTranslation(w.x + Math.sign(w.x) * 0.029, w.y, w.z));          /* audit 2 : contre la face de la jante, derrière les rayons (avant : à l'intérieur de la jante pleine, donc invisible) */ if (w.ry) M5.premultiply(M4.makeTranslation(-w.cx, 0, -w.z)).premultiply(M4.makeRotationY(w.ry)).premultiply(M4.makeTranslation(w.cx, 0, w.z)); M5.premultiply(c.pivot.matrixWorld); brakes.setMatrixAt(k, M5); brakes.setColorAt(k, CC); k++; }
    }
    brakes.count = k; if (k) { brakes.instanceMatrix.needsUpdate = true; if (brakes.instanceColor) brakes.instanceColor.needsUpdate = true; }
  }
  /* ---- salissures et gomme (Hyper et plus) : le bas de caisse se couvre de terre ou de gomme, une voiture par image ---- */
  function wearUpdate(G, dt) {
    const dirtT = Track.def && Track.def.surface === 'dirt', base = dirtT ? [0.36, 0.26, 0.17].map(lin) : [0.1, 0.1, 0.11].map(lin);
    for (const c of G.cars) { if (!c || c.absent || c.gone) continue; const v = Math.abs(c.vf || 0), off = c.pj && Math.abs(c.pj.lat) > Track.HW; c.dirt = Math.min(0.7, (c.dirt || 0) + dt * v / 60 * (0.0025 * (dirtT ? 5 : 1) + Weather.wet * 0.006 + (off ? 0.03 : 0))); }
    const c = G.cars[frame % G.cars.length]; if (!c || c.absent || !c.restPos || (c.dirt || 0) - (c.dirtAp || 0) < 0.03) return;
    const ca = c.bodyMesh.geometry.attributes.color, A = ca.array, R = c.restPos, d0 = c.dirtAp || 0, d1 = c.dirt;
    for (let i = 0; i < A.length / 3; i++) { const y = R[i * 3 + 1], wgt = clamp(1.05 - (y - 0.1) / 0.85, 0.12, 1), t = wgt * (d1 - d0) / Math.max(0.05, 1 - wgt * d0); for (let k = 0; k < 3; k++) A[i * 3 + k] += (base[k] - A[i * 3 + k]) * t; }
    ca.needsUpdate = true; c.dirtAp = d1;
  }
  /* ---- branchements ---- */
  function onStart(G) {
    const sky = G.raceSky(), path = SKY_PATH[sky], dur = G.race.laps * lapRef(Track.def, G.curDisc);
    // le ciel évolue aussi en endurance et sur les manches courtes (avant : jamais sous 4 min, jamais en mode Endurance)
    evo = path && dur >= 150 && (!G.special || G.special.id === 'endu') && !G.practice && !(typeof Tuto !== 'undefined' && Tuto.on) ? { path, dur } : null; green = 0;
    if (Track.id !== trackId || !bins || !strip || strip.parent !== G.envGroup) { trackId = Track.id; lineReset(); buildStrip(G); buildPuddles(G); }
    if (heat) heat.fill(0);
    fxK = Look.level >= 4 ? 2 : 1;
    if (evo) skyBlend(G, 0);
  }
  function update(G, dt) {
    frame++; const R = G.race, L = Look.level;
    if (evo && R.state === 'green') {          // avance selon le temps ou selon la distance du meneur (les voitures rapides finissaient avant la nuit) : la nuit tombe vers 85 % de la course
      green += dt; let lead = 0; for (const c of G.cars) if (!c.absent && !c.gone && c.dist > lead) lead = c.dist;
      skyBlend(G, Math.max(green / evo.dur, lead / Math.max(1, R.laps * Track.total) / (evo.k || 0.85)));          // k : part de la course où le ciel arrive au bout de son chemin (endurance, lot 11 : 1)
    }
    if (G.clouds) G.clouds.rotation.y += dt * (0.004 + (Weather.windSpd || 0) * 0.0012);          // les nuages dérivent
    CROWD_U.uTime.value += dt; CROWD_U.uCheer.value = R.state === 'finished' ? 1 : R.state === 'green' ? 0.45 : 0.25;
    if (typeof Tribunes !== 'undefined') Tribunes.tick(G, dt);          // audit 8 (lot F3) : grande roue, carrousel, pylône des positions, écran géant
    const w = Weather.wet || 0; WET.uWet.value = w; WET.uWetR.value = L >= 4 ? w * 0.55 : 0;
    if (bins && R.state !== 'menu') lineFeed(G);
    /* bande qui sèche : visible quand la pluie a cessé et que la piste est encore mouillée */
    if (strip) {
      const r = Weather.rain || 0, wl = w * lerp(0.4, 1, clamp(r * 6, 0, 1)), on = L >= 2 && w > 0.04 && wl < w - 0.02 && R.state !== 'menu';
      strip.visible = on;
      if (on) {
        const lin2 = Post.wanted(G), fw = 1 - 0.28 * w, fl = 1 - 0.28 * wl, k = (lin2 ? fl / fw : Math.pow(fl / fw, 1 / 2.2)) - 1;
        strip.material.color.setRGB(k, k, k, lin2 ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace);
        if ((stripT += dt) > 2) { stripT = 0; placeStrip(); }
      }
    }
    if (pud) { const op = L >= 1 ? clamp((w - 0.3) / 0.45, 0, 1) * 0.78 : 0; pud.visible = op > 0.01 && R.state !== 'menu'; pud.material.opacity = op; }
    if (L >= 4 && R.state !== 'menu' && !Duo.on) { cubeUpdate(G); envSet(G, true); } else envSet(G, false);
    brakesUpdate(G, dt);
    if (L >= 2 && (R.state === 'green' || R.state === 'caution')) wearUpdate(G, dt);
    Drops.update(G, dt);
  }
  /* lot 11 (plan 2027) : chemin du ciel imposé (endurance : le jour, la nuit puis l'aube, en temps accéléré), parcouru sur toute la course */
  function setPath(G, path, k) { if (!path || path.length < 2) return; evo = { path, dur: Math.max(150, G.race.laps * lapRef(Track.def, G.curDisc)), k: k || 1 }; green = 0; skyBlend(G, 0); }
  const progress = (G) => { if (!evo) return 0; let lead = 0; for (const c of G.cars) if (!c.absent && !c.gone && c.dist > lead) lead = c.dist; return clamp(Math.max(green / evo.dur, lead / Math.max(1, G.race.laps * Track.total) / (evo.k || 0.85)), 0, 1); };
  /* refonte R15 : après une perte du contexte WebGL, remettre tout de suite les reflets sur la peinture, le vitrage et les flaques
     (Hyper Max : le cube de reflets est recalculé), sans attendre l'image de simulation suivante (rien ne bouge en pause) */
  function envSync(G) { const on = Look.level >= 4 && G.race.state !== 'menu' && !Duo.on; if (on && cube) cubeUpdate(G, true); envSet(G, on); }
  function envRefresh(G) { const R = G.race; envSet(G, Look.level >= 4 && !!R && R.state !== 'menu' && !Duo.on); }          // refonte R16 : le reflet du ciel vient d'être refait (15zm-rendu2.js), sans refaire le cube
  return { onStart, update, setPath, progress, envSync, envRefresh, get fxK() { return fxK; }, skyBlend };
})();

/* ---------- branchements ---------- */
{
  const G = Game;
  G.ambStart = function () { try { Amb.onStart(this); } catch (e) { console.warn(e); } for (const c of this.cars) { if (c.dirt) { c.dirt = 0; c.dirtAp = 0; } } };          // refonte R14 : appelé par Game.startRace (ancienne surcouche)
  G.ambStep = function (dt) { try { Amb.update(this, dt); } catch (e) { if (!this._ambErr) { this._ambErr = 1; console.warn(e); } } };          // refonte R14 : appelé par Game.step (ancienne surcouche)
  /* Hyper Max : particules doublées */
  const sp = FX.sparks, db = FX.debris, sm = FX.smoke;
  FX.sparks = (x, y, z, vx, vz, n) => sp(x, y, z, vx, vz, Math.round(n * Amb.fxK));
  FX.debris = (x, y, z, vx, vz, dx, dz, speed, n, pal, big) => { db(x, y, z, vx, vz, dx, dz, speed, n, pal, big); const more = Math.round(n * Amb.fxK) - n; if (more > 0) db(x, y, z, vx, vz, dx, dz, speed, more, pal, false, true); };          // lot 7 : les morceaux en plus (niveaux Haut et plus) ne restent pas sur la piste : même course quel que soit le niveau graphique
  FX.smoke = (x, y, z, vx, vy, vz, size, life, r, g, b, a, k) => { sm(x, y, z, vx, vy, vz, size, life, r, g, b, a, k); if (Amb.fxK > 1) sm(x + (Math.random() - 0.5) * 0.6, y + 0.2, z + (Math.random() - 0.5) * 0.6, vx * 0.9, vy * 1.2, vz * 0.9, size * 0.8, life * 1.2, r, g, b, a * 0.7, k); };
  /* voiture remise en état : plus de salissures */
  const pl = Car.prototype.place; Car.prototype.place = function (s, lat) { const r = pl.call(this, s, lat); this.dirt = 0; this.dirtAp = 0; return r; };
}
