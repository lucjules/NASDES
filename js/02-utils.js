'use strict';
/* =====================================================================
   2. OUTILS
   ===================================================================== */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/* nom court d'un pilote : son nom de famille ; un pseudo qui finit par un numéro (« Pistard 126 ») garde son mot, pas le numéro */
const nomCourt = (n) => { const m = String(n || '').trim().split(/\s+/); return m.reverse().find((x) => /\p{L}/u.test(x)) || m[0]; };
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const normAngle = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const rgb = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
/* moteur 3D r187 : les couleurs sont gérées (sRGB à l'écran, calculs linéaires). Les couleurs des sommets sont écrites en sRGB dans le code : on les convertit. */
const S2L = new Float32Array(1025); for (let i = 0; i <= 1024; i++) { const x = i / 1024; S2L[i] = x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }
const lin = (x) => S2L[Math.round(clamp(x, 0, 1) * 1024)];
const linArr = (a) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = lin(a[i]); return o; };
const srgbTex = (t) => { t.colorSpace = THREE.SRGBColorSpace; return t; };          // textures dessinées (canvas) : couleurs sRGB
/* refonte R15 : anisotropie des textures dessinées selon le niveau graphique (avant : 4 partout) ; Game.applyQuality la règle (GFX_LV.aniso) */
const AnisoTex = (() => {
  const set = new Set(); let n = 4;
  const add = (t) => { t.anisotropy = n; set.add(t); t.addEventListener('dispose', () => set.delete(t)); return t; };          // une texture jetée (livrée d'une voiture remplacée) sort du registre
  const level = (k) => { k = Math.max(1, k | 0); if (k === n) return; n = k; for (const t of set) { t.anisotropy = n; t.needsUpdate = true; } };
  return { add, level, get n() { return n; }, get count() { return set.size; } };
})();
const LUX = Math.PI;          // les lumières n'ont plus le facteur π implicite de l'ancien moteur
function hash2(a, b) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/* valeurs actives des réglages du joueur (calculées par Game.applyOptions) */
const Diff = { pace: 1, mist: 1, prog: 1, pay: 1, dmg: 1, line: 0.7 };          // line (lot 7) : fidélité des adversaires à la ligne de course et engagement au freinage
/* conditions de piste de la manche en cours (carrière) : adhérence, usure des pneus, erreurs des adversaires, gains, points */
const Cond = { grip: 1, wear: 1, mist: 1, pay: 1, pts: 1 };
/* décimales selon la langue : virgule en français, point en anglais (B45) ; un seul format d'écart signé avec unité (B44) */
const dec = (x, n) => (+x).toFixed(n == null ? 1 : n).replace('.', I18N.lang === 'en' ? '.' : ',');
const fmtPct = (x, n) => (n ? dec(x, n) : String(Math.round(x))) + (I18N.lang === 'en' ? '%' : ' %');          /* B61 : un seul format % (espace en français, collé en anglais) */
const fmtGap = (s) => { const a = Math.abs(s), sg = s < 0 ? '−' : '+'; return a >= 60 ? sg + Math.floor(a / 60) + ':' + String(Math.floor(a % 60)).padStart(2, '0') + ' s' : sg + dec(a, 1) + ' s'; };          // B44 : signé, avec unité, jamais masqué
function fmtTime(t) {
  if (!isFinite(t) || t < 0) return '—';
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + dec(s, 1);
}

/* R12 : matière d'une couleur de pièce, reconnue à sa valeur exacte (les couleurs de peinture viennent d'un code hexadécimal, k/255, et ne tombent jamais sur ces valeurs) :
   0 peinture · 1 gomme · 2 carbone · 3 vitre · 4 métal · 5 feu */
const MAT_TAGS = new Map();
for (const [c, t] of [[[0.05, 0.05, 0.06], 1], [[0.1, 0.1, 0.12], 1], [[0.07, 0.08, 0.1], 2], [[0.08, 0.08, 0.09], 2], [[0.13, 0.19, 0.27], 3], [[0.06, 0.07, 0.09], 3], [[0.82, 0.84, 0.88], 4], [[0.72, 0.74, 0.78], 4], [[0.62, 0.65, 0.7], 4], [[0.12, 0.13, 0.15], 4], [[0.34, 0.34, 0.36], 4],
  [[1, 0.95, 0.7], 5], [[1, 0.15, 0.15], 5], [[0.9, 0.95, 1], 5], [[1, 0.12, 0.12], 5]]) { if (!MAT_TAGS.has(c[0])) MAT_TAGS.set(c[0], []); MAT_TAGS.get(c[0]).push([c[1], c[2], t]); }
/* Constructeur de géométrie : fusionne des triangles colorés (couleurs par sommet)
   en UNE géométrie => 1 seul appel de dessin pour tout le décor / toute une voiture. */
class GeoBuilder {
  /* GeoBuilder.zone : zone interdite pour tous les constructeurs pendant la pose du décor (les stands, 04-world.js) */
  constructor() { this.p = []; this.c = []; this.m = []; this.q = []; this.mt = GeoBuilder.tagMat ? [] : null; this.tk = null; }          // R12 : mt, matière de chaque sommet (carrosseries seulement, voir 05n-finition.js)      // q : identifiant de pièce détachable (0 = aucune)   // m : 1 = sommet qui peut se déformer (carrosserie), 0 = rigide (roues, feux)
  tri(a, b, c, col, hint) {
    const sk = this.skip || GeoBuilder.zone; if (sk && sk((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3)) return;          // zone interdite (stands)
    if (hint) {   // oriente le triangle pour que sa face avant regarde dans la direction `hint`
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { const t = b; b = c; c = t; }
    }
    if (this.tk && a.length > 3) this.tk.set(this.p.length / 9, [a[3], a[4], b[3], b[4], c[3], c[4]]);          // surface de la piste : place dans les coordonnées de la piste (04-world.js)
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.c.push(col[0], col[1], col[2], col[0], col[1], col[2], col[0], col[1], col[2]);
    this.m.push(1, 1, 1); this.q.push(0, 0, 0); if (this.mt) { const t = GeoBuilder.matOf(col); this.mt.push(t, t, t); }
  }
  quad(a, b, c, d, col, hint) { this.tri(a, b, c, col, hint); this.tri(a, c, d, col, hint); }
  static matOf(c) { const l = MAT_TAGS.get(c[0]); if (l) for (const e of l) if (e[0] === c[1] && e[1] === c[2]) return e[2]; return 0; }
  /* ajoute une THREE.BufferGeometry ; colorFn(cx,cy,cz,nx,ny,nz) -> [r,g,b] par triangle */
  addGeo(geo, matrix, colorFn, mask, part) {
    const mk = mask === undefined ? 1 : mask, pq = part || 0;
    const skz = this.skip || GeoBuilder.zone;
    if (skz) {          // petit objet dont le centre tombe dans la zone interdite : on ne le pose pas
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const bs = geo.boundingSphere, e = matrix.elements, sx = Math.hypot(e[0], e[1], e[2]), sz = Math.hypot(e[8], e[9], e[10]), r = bs.radius * Math.max(sx, sz);
      if (r < 16) { const c = bs.center, x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14]; if (skz(x, z)) return; }
    }
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pa = g.attributes.position;
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], og = g.attributes.orig, ov = new THREE.Vector3(), ow = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < pa.count; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pa, i + k).applyMatrix4(matrix);
      const ux = v[1].x - v[0].x, uy = v[1].y - v[0].y, uz = v[1].z - v[0].z;
      const wx = v[2].x - v[0].x, wy = v[2].y - v[0].y, wz = v[2].z - v[0].z;
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      let cx = (v[0].x + v[1].x + v[2].x) / 3, cy = (v[0].y + v[1].y + v[2].y) / 3, cz = (v[0].z + v[1].z + v[2].z) / 3, col;
      if (og) {          // carrosserie arrondie : le motif se calcule sur la boîte d'origine, par carreau (2 triangles), pour des bords nets à tous les niveaux de détail
        const q0 = i - (i % 6); let ax = 0, ay = 0, az = 0; for (let k = 0; k < 6; k++) { ov.fromBufferAttribute(og, q0 + k).applyMatrix4(matrix); ax += ov.x; ay += ov.y; az += ov.z; }
        for (let k = 0; k < 3; k++) ow[k].fromBufferAttribute(og, i + k);
        ow[1].sub(ow[0]); ow[2].sub(ow[0]); ow[1].cross(ow[2]).transformDirection(matrix);
        if (colorFn.fine) {          // motif aux bords fins (05d-livery.js) : les triangles à cheval sur un bord sont recoupés
          const N = [ow[1].x, ow[1].y, ow[1].z], W = [], O = []; for (let k = 0; k < 3; k++) { W.push([v[k].x, v[k].y, v[k].z]); ov.fromBufferAttribute(og, i + k).applyMatrix4(matrix); O.push([ov.x, ov.y, ov.z]); }
          this.fineTri(W, O, N, colorFn, mk, pq, colorFn.fine); continue;
        }
        col = colorFn(ax / 6, ay / 6, az / 6, ow[1].x, ow[1].y, ow[1].z);
      } else col = colorFn(cx, cy, cz, nx, ny, nz);
      for (let k = 0; k < 3; k++) { this.p.push(v[k].x, v[k].y, v[k].z); this.c.push(col[0], col[1], col[2]); this.m.push(mk); this.q.push(pq); }
      if (this.mt) { const t = GeoBuilder.matOf(col); this.mt.push(t, t, t); }
    }
  }
  fineTri(W, O, N, fn, mk, pq, d) {
    const at = (a, b, c) => fn(a, b, c, N[0], N[1], N[2]), m = at((O[0][0] + O[1][0] + O[2][0]) / 3, (O[0][1] + O[1][1] + O[2][1]) / 3, (O[0][2] + O[1][2] + O[2][2]) / 3), df = (c) => Math.abs(c[0] - m[0]) + Math.abs(c[1] - m[1]) + Math.abs(c[2] - m[2]) > 0.12;
    if (d > 0 && O.some((p) => df(at(p[0], p[1], p[2])))) {
      const h = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], w = [h(W[0], W[1]), h(W[1], W[2]), h(W[2], W[0])], o = [h(O[0], O[1]), h(O[1], O[2]), h(O[2], O[0])];
      this.fineTri([W[0], w[0], w[2]], [O[0], o[0], o[2]], N, fn, mk, pq, d - 1); this.fineTri([w[0], W[1], w[1]], [o[0], O[1], o[1]], N, fn, mk, pq, d - 1); this.fineTri([w[2], w[1], W[2]], [o[2], o[1], O[2]], N, fn, mk, pq, d - 1); this.fineTri(w, o, N, fn, mk, pq, d - 1); return;
    }
    const t = this.mt ? GeoBuilder.matOf(m) : 0; for (const p of W) { this.p.push(p[0], p[1], p[2]); this.c.push(m[0], m[1], m[2]); this.m.push(mk); this.q.push(pq); if (this.mt) this.mt.push(t); }
  }
  /* découpe la géométrie en tuiles carrées (cell mètres) : chaque tuile a sa propre sphère englobante, donc le GPU ignore celles qui sont hors champ */
  buildChunks(cell) {
    const P = this.p, C = this.c, n = P.length / 9, bk = new Map();
    for (let t = 0; t < n; t++) { const o = t * 9, key = Math.floor((P[o] + P[o + 3] + P[o + 6]) / (3 * cell)) + ',' + Math.floor((P[o + 2] + P[o + 5] + P[o + 8]) / (3 * cell)); let b = bk.get(key); if (!b) bk.set(key, b = []); b.push(t); }
    const out = [];
    for (const tris of bk.values()) {
      const pos = new Float32Array(tris.length * 9), col = new Float32Array(tris.length * 9);
      for (let j = 0; j < tris.length; j++) for (let k = 0; k < 9; k++) { pos[j * 9 + k] = P[tris[j] * 9 + k]; col[j * 9 + k] = lin(C[tris[j] * 9 + k]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if (this.tk && this.tk.size) { const A = new Float32Array(tris.length * 6); for (let j = 0; j < tris.length; j++) { const q = this.tk.get(tris[j]); if (q) A.set(q, j * 6); } g.setAttribute('aTk', new THREE.BufferAttribute(A, 2)); }
      g.computeVertexNormals(); g.computeBoundingSphere(); out.push(g);
    }
    return out;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(linArr(this.c), 3));
    g.computeVertexNormals();   // géométrie non indexée => normales par face (aspect « low poly »)
    g.userData.mask = new Float32Array(this.m); g.userData.part = new Uint8Array(this.q);
    if (this.mt) { g.setAttribute('aMtl', new THREE.Float32BufferAttribute(this.mt, 1)); if (this.bands) g.userData.bands = this.bands; }          // R12 : matières et bandes de gomme des pneus
    return g;
  }
}


/* nombre ordinal : 1er, 2e… en français ; 1st, 2nd, 3rd, 4th… en anglais */
const ord = (n) => (I18N.lang === 'en' ? n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')) : (n === 1 ? '1er' : n + 'e'));

const GREY = new THREE.Color(0x8e98a6);      // teinte du ciel pluvieux
