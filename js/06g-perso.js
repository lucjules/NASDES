'use strict';
/* =====================================================================
   6g. LES PERSONNAGES : un vrai corps humain, le même partout (docs/PERSONNAGES.md)
   - Le corps vient de MakeHuman (licence CC0), préparé par tools/perso/fabriquer.py dans perso/corps.bin : visage, mains à cinq doigts,
     tenue qui plisse, chaussures, coiffures. Le jeu le charge à la demande : Perso.load().then(…) ; sans réseau, Perso.ok reste faux.
   - Un personnage = une fiche (LOOK) : âge, sexe, taille, carrure, traits du visage, peau, cheveux, tenue, coiffe. Rien n'est figé : un enfant
     de douze ans et un vétéran sortent du même corps.
   - Il s'anime par des gestes nommés (Perso.GESTES, 06h-gestes.js) : une main va où est l'objet, l'épaule et le coude suivent.
   ===================================================================== */
const Perso = (() => {
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), mix = (a, b, k) => a + (b - a) * k;
  let D = null, job = null; const TX = {}, SHARE = {};
  /* ---------- lecture du fichier ---------- */
  async function read() {
    const r = await fetch('perso/corps.bin'); if (!r.ok) throw new Error('perso ' + r.status);
    const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), n = new DataView(b.buffer).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))), o0 = 8 + n;
    const plane = ([o, len, k]) => { const out = new Int32Array(len), m = len / k; for (let c = 0; c < k; c++) { let v = 0; for (let i = 0; i < m; i++) { const j = o0 + o + c * m + i, z = b[j] | (b[j + len] << 8); v += (z >>> 1) ^ -(z & 1); out[i * k + c] = v; } } return out; };
    const u8 = ([o, len]) => b.slice(o0 + o, o0 + o + len), i16 = ([o, len]) => new Int16Array(b.slice(o0 + o, o0 + o + len * 2).buffer), f = (a, q) => Float32Array.from(a, (v) => v * q);
    const parts = {}; for (const k in H.parts) { const p = H.parts[k]; parts[k] = { n: p.n, k: p.k, refs: plane(p.refs), uv: f(plane(p.uv), 1 / 16384), si: u8(p.si), sw: u8(p.sw), rw: p.rw ? f(i16(p.rw), 1 / 8192) : null, off: p.off ? f(plane(p.off), 0.00005) : null, scale: p.scale, lod: p.lod.map((l) => Uint16Array.from(plane(l))) }; }
    D = { n: H.n, bones: H.bones, parent: H.parent, joints: H.joints, keys: H.keys, face: H.face, pos: f(plane(H.pos), H.qp), del: H.del.map((d) => ({ i: d.i ? plane(d.i) : null, d: f(plane(d.d), H.qd) })), parts, isl: H.isl, bi: {} };
    D.bones.forEach((k, i) => { D.bi[k] = i; }); D.ki = {}; D.keys.forEach((k, i) => { D.ki[k] = i; });
    tex('chaussures'); tex('plis'); await images(); return true;
  }
  /* une seule demande, partagée ; en cas d'échec on pourra réessayer. Renvoie vrai ou faux, sans jamais lever d'erreur */
  const load = () => job || (job = Promise.all([read(), Paquets.charge('gestes')]).then(() => (P.ok = true)).catch(() => { job = null; return false; }));
  const pics = [];
  /* image du dossier perso/ ; srgb : une couleur (sinon un relief) */
  function tex(name, srgb) {
    if (TX[name]) return TX[name]; const t = new THREE.Texture(), im = new Image(); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    pics.push(new Promise((ok) => { im.onload = () => { t.image = im; t.needsUpdate = true; ok(); }; im.onerror = () => ok(); })); im.src = 'perso/' + name + '.webp'; return (TX[name] = t);
  }
  /* toutes les images demandées sont arrivées (avant d'ouvrir une scène) */
  const images = () => Promise.all(pics);

  /* ---------- la fiche → le corps ---------- */
  const PEAU = { clair: {}, claire: {}, age: {}, agee: {}, noir: { afr: 1 }, noire: { afr: 1 }, asie: { asi: 1 }, asief: { asi: 1 } };
  const CHEV = { brun: 0x3a2417, noir: 0x15110f, chatain: 0x6b4527, blond: 0xc79a55, roux: 0x7c3a18, gris: 0x8d8b88, blanc: 0xd8d6d0 };
  /* taille d'un corps, en mètres, selon l'âge et le sexe */
  const TAILLE = [[4, 1.03, 1.02], [6, 1.16, 1.15], [8, 1.28, 1.27], [10, 1.39, 1.39], [12, 1.5, 1.52], [14, 1.64, 1.6], [16, 1.73, 1.63], [18, 1.77, 1.65], [60, 1.76, 1.64], [80, 1.72, 1.6]];
  function tailleOf(age, f) { let i = 0; while (i < TAILLE.length - 2 && age > TAILLE[i + 1][0]) i++; const a = TAILLE[i], b = TAILLE[i + 1], k = clamp((age - a[0]) / (b[0] - a[0]), 0, 1); return mix(a[1 + f], b[1 + f], k); }
  /* L : { sexe: 'h' | 'f', age, taille (m), corpulence (−1 maigre … 1 gros), muscle (0…1), peau, teint (couleur qui multiplie), visage: { rond, carre, fin, joues, nezLarge, nezLong, nezBosse, nezPointe, menton,
     machoire, bouche, levres, yeux, sourcils, oreilles, pommettes, cou : −1…1 }, oeil (0 brun, 1 bleu, 2 vert, 3 noir), cheveux (coupe ou ''), chev (couleur), barbe (0…1), tenue, coiffe } */
  function weights(L) {
    const f = L.sexe === 'f' ? 1 : 0, age = L.age || 28, en = clamp((20 - age) / 9, 0, 1.15), vx = clamp((age - 32) / 48, 0, 1), c = L.corpulence || 0, w = { femme: f, enfant: en, femmeEnfant: f * en, vieux: vx, femmeVieux: f * vx, gros: Math.max(0, c) * 1.5, ventre: Math.max(0, c - 0.15) * 0.42 * (1 - en), maigre: Math.max(0, -c) * 1.2, muscle: (L.muscle || 0) * (1 - en * 0.7), epaules: (L.epaules || 0), joues: Math.max(0, c) * 0.7, ample: L.ample == null ? 0.35 : L.ample };
    Object.assign(w, PEAU[L.peau] || {}); for (const k in L.visage || {}) if (D.ki[k] != null) w[k] = (w[k] || 0) + L.visage[k]; return w;
  }
  const HEADISH = (n) => n.startsWith('ch_');
  /* positions de tous les sommets de la base pour cette fiche */
  function shape(L) {
    const w = weights(L), X = D.pos.slice(); for (const k in w) { const s = w[k], d = D.del[D.ki[k]]; if (!s || !d) continue; if (d.i) for (let j = 0; j < d.i.length; j++) { const i = d.i[j] * 3; X[i] += d.d[j * 3] * s; X[i + 1] += d.d[j * 3 + 1] * s; X[i + 2] += d.d[j * 3 + 2] * s; } else for (let i = 0; i < X.length; i++) X[i] += d.d[i] * s; }
    return X;
  }
  /* sommets d'une pièce ; src : base déformée, ou écarts d'une expression (rel : sans décalage) */
  function place(p, X, out, o, rel) {
    const K = p.k, S = p.scale && !rel ? p.scale.map(([a, b, d], c) => Math.abs(X[a * 3 + c] - X[b * 3 + c]) / d) : null; let any = false;
    for (let i = 0; i < p.n; i++) for (let c = 0; c < 3; c++) {
      let v = 0; if (p.rw) for (let j = 0; j < K; j++) v += X[p.refs[i * K + j] * 3 + c] * p.rw[i * K + j]; else v = X[p.refs[i] * 3 + c];
      if (p.off && !rel) v += p.off[i * 3 + c] * (S ? S[c] : 1); if (rel && v) any = true; out[o + i * 3 + c] = v;
    }
    return any;
  }
  /* réunit des pièces en une géométrie à trois niveaux de détail (mêmes sommets, trois listes de triangles) */
  function fuse(names, X, colr, tweak, morph) {
    const L = names.map((k) => [k, D.parts[k]]); let n = 0; for (const [, p] of L) n += p.n;
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = colr ? new Float32Array(n * 3) : null, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), ix = [[], [], []]; let o = 0; const at = {};
    for (const [k, p] of L) {
      at[k] = o; place(p, X, pos, o * 3); uv.set(p.uv, o * 2); si.set(p.si, o * 4); sw.set(p.sw, o * 4); if (col) { const c = colr(k, p); for (let i = 0; i < p.n; i++) col.set(c, (o + i) * 3); }
      for (let l = 0; l < 3; l++) { const t = p.lod[Math.min(k === 'dents' && l === 1 ? 0 : l, p.lod.length - 1)], a = new Uint32Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t[i] + o; ix[l].push(a); } o += p.n;
    }
    if (tweak) tweak(pos, uv, at);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    const idx = ix.map((q) => { let m = 0; for (const a of q) m += a.length; const out = new Uint32Array(m); let w = 0; for (const a of q) { out.set(a, w); w += a.length; } return new THREE.BufferAttribute(n > 65535 ? out : new Uint16Array(out), 1); });
    g.setIndex(idx[0]); smooth(g, pos);
    if (morph) {          // expressions du visage
      const M = [], E = D.keys.slice(D.face), Y = new Float32Array(D.n * 3); g.morphTargetsRelative = true;
      E.forEach((k) => { const d = D.del[D.ki[k]]; Y.fill(0); if (d.i) for (let j = 0; j < d.i.length; j++) { const i = d.i[j] * 3; Y[i] = d.d[j * 3]; Y[i + 1] = d.d[j * 3 + 1]; Y[i + 2] = d.d[j * 3 + 2]; } else Y.set(d.d); const m = new Float32Array(n * 3); for (const [q, p] of L) place(p, Y, m, at[q] * 3, true); const a = new THREE.BufferAttribute(m, 3); a.name = k.slice(2); M.push(a); });
      g.morphAttributes.position = M;
    }
    const lods = [g, 1, 2].map((q, l) => { if (!l) return g; const h = new THREE.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); if (morph && l < 2) { h.morphAttributes = g.morphAttributes; h.morphTargetsRelative = true; } h.setIndex(idx[l]); return h; });
    const bs = new THREE.Sphere(V(0, 0, 0), 1.6); for (const h of lods) { h.boundingSphere = bs; h.boundingBox = new THREE.Box3(V(-1.2, -1.3, -1.2), V(1.2, 1.3, 1.2)); } return lods;
  }
  /* normales lisses, y compris de part et d'autre d'une couture de la toile */
  function smooth(g, pos) {
    g.computeVertexNormals(); const N = g.attributes.normal.array, M = new Map();
    for (let i = 0; i < pos.length; i += 3) { const k = Math.round(pos[i] * 2e4) + ',' + Math.round(pos[i + 1] * 2e4) + ',' + Math.round(pos[i + 2] * 2e4), q = M.get(k); if (q) q.push(i); else M.set(k, [i]); }
    for (const q of M.values()) if (q.length > 1) { let x = 0, y = 0, z = 0; for (const i of q) { x += N[i]; y += N[i + 1]; z += N[i + 2]; } const l = Math.hypot(x, y, z) || 1; for (const i of q) { N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; } }
  }
  const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

  /* ---------- matières (docs : une fine pour les scènes vues de près, une simple au niveau « Bas ») ---------- */
  let FIN = true; const fin = (v) => { FIN = v; }, finOn = () => FIN;
  const mat = (o, r) => { if (FIN) return new THREE.MeshStandardMaterial(Object.assign({ roughness: r, metalness: 0 }, o)); const q = Object.assign({}, o); delete q.normalMap; delete q.normalScale; return new THREE.MeshLambertMaterial(q); };
  const keyM = (k, f) => { const q = (FIN ? 'f' : 's') + k; return SHARE[q] || (SHARE[q] = f()); };

  /* ---------- le personnage ---------- */
  const BASE = { sexe: 'h', age: 28, peau: 'clair', oeil: 0, cheveux: 'court', chev: 'brun', tenue: { type: 'pilote' }, coiffe: '' };
  const GEO = new Map();
  function body(L, T) {          // le corps ne dépend que de la fiche : deux personnages identiques le partagent
    const hats = [].concat(L.coiffe || []).map((c) => c.type || c), hat = hats.find((c) => c !== 'audio' && c !== 'lunettes') || '', sig = JSON.stringify([L.sexe, L.age, L.taille, L.corpulence, L.muscle, L.epaules, L.ample, L.peau, L.teint, L.visage, L.oeil, L.cheveux, L.chev, L.barbe, T.gants, T.manches, T.pieds, T.col, hat]);
    const c = GEO.get(sig); if (c) { c.n++; return c; }
    const X = shape(L), J = {}, nb = D.bones.length; for (let i = 0; i < nb + 10; i++) { const a = (D.joints + i) * 3; J[i < nb ? D.bones[i] : 'tip' + (i - nb)] = V(X[a], X[a + 1], X[a + 2]); }
    /* pieds au sol, taille demandée */
    const foot = D.parts[T.pieds || 'bottine']; let lo = 9, hi = -9; for (let i = 0; i < foot.n; i++) lo = Math.min(lo, X[foot.refs[i] * 3 + 1]); const hd = D.parts.tete; for (let i = 0; i < hd.n; i++) hi = Math.max(hi, X[hd.refs[i] * 3 + 1]);
    const H = L.taille || tailleOf(L.age || 28, L.sexe === 'f' ? 1 : 0) * 1.015, s = H / (hi - lo); for (let i = 0; i < X.length; i += 3) { X[i] *= s; X[i + 1] = (X[i + 1] - lo) * s; X[i + 2] *= s; } for (const k in J) { J[k].y -= lo; J[k].multiplyScalar(s); }
    const skinN = ['tete', 'yeux', 'sourcils', 'cils', 'dents']; if (T.manches === 'courtes') skinN.push('brasL', 'brasR'); if (!T.gants) skinN.push('mainL', 'mainR');
    const HR = lin(typeof L.chev === 'number' ? L.chev : CHEV[L.chev] || CHEV.brun), te = lin(L.teint || 0xffffff), br = L.age > 66 ? lin(0x9a9894) : HR;
    const col = (k) => (k === 'sourcils' ? br.map((v) => Math.min(0.42, v * 1.3 + 0.02)) : k === 'cils' ? [0.07, 0.05, 0.04] : k === 'yeux' || k === 'dents' ? [1, 1, 1] : te);
    const skin = fuse(skinN, X, col, (pos, uv, at) => {
      const y = D.parts.yeux; for (let i = 0; i < y.n; i++) uv[(at.yeux + i) * 2] += (L.oeil || 0) * 96 / 1024;
    }, true);
    const g = { sig, n: 1, J, H, s, X: null, skin, hair: null, cloth: null };
    const cn = ['v_buste', 'v_manche1', 'v_pantalon']; if (T.manches !== 'courtes') cn.push('v_manche2'); if (T.col !== 0) cn.push('v_col'); if (T.gants) cn.push('gantL', 'gantR'); cn.push(T.pieds || 'bottine'); g.cloth = fuse(cn, X, null, null, false);
    let cut = L.cheveux; const HC = J.head.clone(); { const e = V().addVectors(J.eyeL, J.eyeR).multiplyScalar(0.5); g.crown = V(0, e.y + 0.035 * s, (e.z + J.head.z) / 2 - 0.012); g.eye = e; g.R = (hi - lo) * s; }
    /* tour de tête : demi-largeur, demi-profondeur, hauteur du crâne au-dessus des yeux : la coiffe se règle dessus */
    { let x = 0, zf = -9, zb = 9, t = 0; for (let i = 0; i < hd.n; i++) { const a = hd.refs[i] * 3, y = X[a + 1]; if (y > g.eye.y + 0.045 * s) { x = Math.max(x, Math.abs(X[a])); zf = Math.max(zf, X[a + 2]); zb = Math.min(zb, X[a + 2]); } t = Math.max(t, y); } g.skull = { x, z: (zf - zb) / 2, cz: (zf + zb) / 2, y: g.eye.y, top: t }; }
    const HID = { casque: 1, integral: 1, cagoule: 1 }; if (cut && !HID[hat]) {
      const under = hat ? g.skull : null;          // sous une casquette, les cheveux restent sous la calotte
      const tint = lin(typeof L.chev === 'number' ? L.chev : CHEV[L.chev] || CHEV.brun).map((v) => Math.min(1, v * 1.5));
      g.hair = fuse(['ch_' + cut], X, () => tint, (pos) => { if (!under) return; const S = under; for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1] - (S.y + 0.045 * s); if (y < -0.03) continue; const nx = pos[i] / (S.x + 0.003), nz = (pos[i + 2] - S.cz) / (S.z + 0.003), ny = Math.max(0, y) / (S.top - S.y - 0.045 * s + 0.003), r = Math.hypot(nx, ny, nz); if (r > 1) { pos[i] /= r; pos[i + 2] = S.cz + (pos[i + 2] - S.cz) / r; if (y > 0) pos[i + 1] = S.y + 0.045 * s + y / r; } } }, false); g.cut = cut;
    }
    teinte(g, L, HR); GEO.set(sig, g); return g;
  }
  /* le cuir chevelu prend la couleur des cheveux, la mâchoire celle de la barbe ; « tete » ouvre toujours la géométrie de la peau */
  function teinte(g, L, HR) {
    const P = g.skin[0].attributes.position.array, C = g.skin[0].attributes.color.array, n = D.parts.tete.n, s = g.s, e = g.eye, S = g.skull;
    const dk = clamp(1 - (HR[0] + HR[1]) * 0.9, 0.12, 1); if (g.hair) {
      const H = g.hair[0].attributes.position.array, c = 0.02, M = new Map(), k3 = (x, y, z) => x * 73856093 ^ y * 19349663 ^ z * 83492791; for (let i = 0; i < H.length; i += 3) M.set(k3(Math.floor(H[i] / c), Math.floor(H[i + 1] / c), Math.floor(H[i + 2] / c)), 1);
      for (let i = 0; i < n * 3; i += 3) { if (P[i + 1] < e.y - 0.06 * s || (P[i + 2] > S.cz + S.z * 0.72 && P[i + 1] < e.y + 0.075 * s)) continue; const x = Math.floor(P[i] / c), y = Math.floor(P[i + 1] / c), z = Math.floor(P[i + 2] / c); let q = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) if (M.has(k3(x + a, y + b, z + d))) q++; const k = clamp((q - 5) / 6, 0, 0.85); for (let j = 0; j < 3; j++) C[i + j] *= mix(1, HR[j] * 1.6 + 0.03, k * dk); }
    }
    if (L.barbe) for (let i = 0; i < n * 3; i += 3) { const x = Math.abs(P[i]) / s, y = (P[i + 1] - e.y) / s, z = (P[i + 2] - e.z) / s, lip = Math.exp(-Math.pow(x / 0.026, 4) - Math.pow((y + 0.078) / 0.0095, 2)) * (z > 0 ? 1 : 0), k = smooth01(clamp((-0.052 - y + x * 0.42) / 0.014, 0, 1)) * smooth01(clamp((y + 0.15) / 0.02, 0, 1)) * smooth01(clamp((z + 0.085) / 0.03, 0, 1)) * (1 - lip) * L.barbe; for (let j = 0; j < 3; j++) C[i + j] *= mix(1, HR[j] * 1.3 + 0.12, k * 0.8); }
  }
  function freeBody(g) { if (--g.n > 0) return; GEO.delete(g.sig); for (const q of [g.skin, g.cloth, g.hair]) if (q) for (const h of q) h.dispose(); }

  /* repère de la main : y vers les doigts, z sorti de la paume, x vers l'index */
  const M4 = new THREE.Matrix4();
  function handBasis(J, s) {
    const a = J['hand' + s], y = V().subVectors(J['f31' + s], a).normalize(), x = V().subVectors(J['f21' + s], J['f51' + s]); x.addScaledVector(y, -x.dot(y)).normalize();
    const z = V().crossVectors(x, y); if (s === 'L') z.negate(); const m = M4.makeBasis(s === 'L' ? x.clone().negate() : x, y, z); return { x, y, z, q: new THREE.Quaternion().setFromRotationMatrix(m), len: J['f31' + s].distanceTo(a) };
  }
  let uid = 0;
  /* make(fiche) → { root, …, geste(nom, options), update(dt), visage({…}), regarde(point), tient(objet, 'L' ou 'R'), habille(tenue), lod(niveau), dispose() } */
  function make(look, opt) {
    const L = Object.assign({}, BASE); look = look || {}; for (const k in look) if (look[k] !== undefined) L[k] = look[k]; const T = Tenues.of(L.tenue); if (L.sexe === 'f' && !look.peau) L.peau = 'claire'; if (L.age > 50 && (L.peau === 'clair' || L.peau === 'claire')) L.peau = L.sexe === 'f' ? 'agee' : 'age'; if (L.age > 62 && !look.chev) L.chev = L.age > 72 ? 'blanc' : 'gris'; if (L.sexe === 'f' && look.cheveux == null) L.cheveux = 'queue';
    const G = body(L, T), J = G.J, root = new THREE.Group(), B = {}, bones = D.bones.map((k, i) => { const b = B[k] = new THREE.Bone(); b.name = k; const p = D.parent[i]; b.position.copy(J[k]); if (p >= 0) { b.position.sub(J[D.bones[p]]); B[D.bones[p]].add(b); } else root.add(b); return b; });
    root.updateMatrixWorld(true); const inv = bones.map((b) => new THREE.Matrix4().makeTranslation(-J[b.name].x, -J[b.name].y, -J[b.name].z)), sk = new THREE.Skeleton(bones, inv), I = new THREE.Matrix4();
    const mSkin = mat({ map: tex('peau-' + L.peau, true), vertexColors: true, alphaTest: 0.3, alphaToCoverage: true }, 0.58), mHair = G.hair ? keyM('ch' + G.cut, () => mat({ map: tex('cheveux-' + G.cut, true), vertexColors: true, alphaTest: 0.38, side: THREE.DoubleSide }, 0.62)) : null;
    const add = (lods, m) => { const k = new THREE.SkinnedMesh(lods[0], m); k.bind(sk, I); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; k.userData.lods = lods; root.add(k); return k; };
    const p = { id: ++uid, look: L, tenue: T, root, bones: B, J, H: G.H, G, sk, skin: add(G.skin, mSkin), hair: G.hair ? add(G.hair, mHair) : null, cloth: null, hb: { L: handBasis(J, 'L'), R: handBasis(J, 'R') }, lodN: 0, t: (opt && opt.t) || uid * 3.7, held: {}, face: {}, want: {}, blinkT: 1 + (uid * 0.77) % 3, talk: 0 };
    p.cloth = add(G.cloth, Tenues.material(T, FIN)); p.hold = {};
    for (const s of ['L', 'R']) { const h = p.hold[s] = new THREE.Group(), q = p.hb[s]; h.quaternion.copy(q.q); h.position.copy(q.y).multiplyScalar(q.len * 0.95).addScaledVector(q.z, 0.028 * G.s); B['hand' + s].add(h); }
    p.head = new THREE.Group(); p.head.position.copy(J.head).negate(); B.head.add(p.head); p.coiffe = Coiffes.put(p, L.coiffe);          // p.head : repère du corps au repos, attaché à la tête
    Object.assign(p, METHODS); p.initPose(); p.acc = L.acc && L.acc.length && typeof Accessoires !== 'undefined' ? Accessoires.put(p, L.acc) : []; return p;
  }
  const METHODS = {
    lod(n) { if (n === this.lodN) return; this.lodN = n; for (const m of [this.skin, this.cloth, this.hair]) if (m) m.geometry = m.userData.lods[n]; this.skin.morphTargetInfluences = n < 2 ? (this.skin.morphTargetInfluences || []) : undefined; },
    ombre(v) { this.root.traverse((o) => { if (o.isMesh) o.castShadow = v; }); },
    habille(t) { const T = Tenues.of(t); this.tenue = T; this.cloth.material = Tenues.material(T, FIN); },
    /* expression voulue : { sourire, ouvre, haut, fronce, triste, effort, o } de 0 à 1 ; elle vient en douceur */
    visage(e) { this.want = e || {}; return this; },
    parle(k) { this.talk = k; return this; },
    regarde(pt) { this.eyeTo = pt || null; return this; },
    /* met un objet dans une main : son origine au creux de la paume, son axe y le long de la main fermée (vers le pouce) */
    tient(obj, s, pos, rot) { s = s || 'R'; const h = this.hold[s]; if (this.held[s]) h.remove(this.held[s]); this.held[s] = obj || null; if (!obj) return this; const g = obj; g.position.set(...(pos || [0, 0, 0])); g.rotation.set(...(rot || [0, 0, (s === 'L' ? 1 : -1) * Math.PI / 2])); h.add(g); return this; },
    paume(s, out) { return this.hold[s].getWorldPosition(out || V()); },
    traits(dt) {
      for (const a of this.acc) if (a.step) a.step(this.t);
      const m = this.skin.morphTargetInfluences, d = this.skin.morphTargetDictionary; if (!m || !d) return; this.blinkT -= dt; if (this.blinkT < -0.16) this.blinkT = 1.6 + ((Math.sin(this.t * 91.7) + 1) * 2.2); const cl = this.blinkT < 0 ? Math.sin(clamp(-this.blinkT / 0.16, 0, 1) * Math.PI) : 0, k = 1 - Math.exp(-dt * 7), F = this.face, w = this.want;
      for (const n in d) F[n] = mix(F[n] || 0, w[n] || 0, k); const t = this.t, tk = this.talk ? this.talk * clamp(0.32 + 0.34 * Math.sin(t * 11.3) + 0.3 * Math.sin(t * 17.9 + 1) - 0.35 * (Math.sin(t * 2.1) > 0.75 ? 1 : 0), 0, 1) : 0;
      for (const n in d) m[d[n]] = F[n]; m[d.clin] = Math.max(cl, w.clin || 0); m[d.ouvre] = Math.min(1, F.ouvre + tk * 0.55); m[d.o] = Math.min(1, F.o + tk * 0.3 * (0.5 + 0.5 * Math.sin(t * 6.7)));
    },
    dispose() { if (this.root.parent) this.root.parent.remove(this.root); this.sk.dispose(); this.skin.material.dispose(); freeBody(this.G); },
  };
  const P = { ok: false, load, images, make, fin, finOn, tex, mat, METHODS, V, shape, get D() { return D; }, CHEV, PEAU, tailleOf, lin, lisse: smooth };
  return P;
})();
