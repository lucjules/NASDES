'use strict';
/* =====================================================================
   05sd. LA GRANDE SERRE ET LE HANGAR OUVERT (docs/SALLES.md), deux salles de kart qui laissent voir le ciel
   - La Serre (fiche `verre`) : un jardin d'hiver sous une verrière. Le ciel est celui de la course ; la pluie choisie tape sur le toit
     (Weather.verre : traînées sur les vitres, bruit de grêle), la piste reste sèche.
   - Le Hangar (fiches `ouvert` et `porte`) : la piste sort par la grande porte, tourne sur le tarmac et rentre ; un pont l'enjambe au départ.
     Quand il pleut, ce qui est sous le toit reste sec : TrackState (15zn), lumière et pluie à l'écran (15r-tracks3), caméra (09c-plafonds).
   Salles.BATI : murs et toit, à tous les niveaux de détail · Salles.DECOR : le reste · Salles.VIE : ce qui bouge.
   ===================================================================== */
Object.assign(TRACKS, {
  /* pas une vraie ligne droite, sauf celle du départ : tout s'enchaîne entre les massifs */
  serre: Object.assign({}, TRACKS.halle, { id: 'serre', name: 'La Grande Serre', width: 8, lapEst: 27, speedGoal: 31, field: 10, gripK: 1.02, asph: [0x74736c, 0x6f6e67],
    salle: { record: 'Rose Delaunay', h: 8.6, marge: [9, 9, 9, 13], ciel: '', verre: true, murs: false, toit: false, echo: [0.2, 0.4, 4200], lum: [0.9, 1.06], pas: 9, sol: 0xb7a88c, mur: 0xe6ece6, bande: 0x4f8f5a, plafond: 0xf2f5f2, blocs: [0xe9efe6, 0x3f8f5c], filet: 0xffd98a },
    segs: [['S', 81.229], ['A', 70.71, 18, 0], ['S', 20.043], ['A', 68.689, 14, 0], ['S', 9.495], ['A', 107.768, 13, 0], ['S', 17.879], ['A', -46.129, 13, 0], ['S', 4.943], ['A', -102.291, 14, 0], ['S', 4.471], ['A', -48.036, 10, 0], ['S', 4.977], ['A', 129.289, 9, 0], ['S', 10.139], ['A', 100.62, 14, 0], ['S', 5.223], ['A', -82.185, 12, 0], ['S', 7.625], ['A', 71.565, 10, 0], ['S', 4.792], ['A', 90, 12, 0]] }),
  /* un aérodrome : départ sous le toit, freinage dehors, retour entre les avions, puis un pont de tôle qui saute par-dessus la grille */
  hangar: Object.assign({}, TRACKS.halle, { id: 'hangar', name: 'Le Hangar Ouvert', width: 8, lapEst: 30, speedGoal: 31, field: 10, gripK: 1, asph: [0x6d7178, 0x686c73], etages: true,
    niveaux: [[13, 0.5, 0], [14, 0.72, 5.1], [15, 0.05, 5.1], [19, 0.9, 0]],
    salle: { record: 'Commandant Brisard', h: 12, marge: [9, 9, 10, 12], ciel: '', ouvert: true, porte: 70, murs: false, toit: false, echo: [0.42, 0.6, 2900], lum: [0.62, 1.04], pas: 15, sol: 0x9b9d9f, mur: 0xc3c9ce, bande: 0xd8432f, plafond: 0x8d959d, blocs: [0xd8432f, 0xf1f3f4], filet: 0xffc061,
      pont: 0x7d858e, garde: 0xf2c531, liser: 0xffc061, tole: [0x9aa1a8, 0x8c939a] },
    segs: [['S', 103], ['A', 90, 12, 0], ['S', 24], ['A', 90, 14, 0], ['S', 4], ['A', 90, 12, 0], ['S', 5], ['A', -90, 11, 0], ['S', 25], ['A', -90, 10, 0], ['S', 14], ['A', 90, 10, 0], ['S', 4], ['A', 90, 10, 0], ['S', 56], ['A', -90, 10, 0], ['S', 5], ['A', -90, 9, 0], ['S', 2], ['A', -90, 9, 0]] })
});
SALLES.push('serre', 'hangar'); TRACK_ORDER.push('serre', 'hangar'); addTracks('kart', ['serre', 'hangar']);

{
  const C = (h) => rgb(h), UP = [0, 1, 0], DOWN = [0, -1, 0];
  const instances = (parent, geo, mat, L) => { if (!L.length) return null; const m = new THREE.InstancedMesh(geo, mat, L.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), K = new THREE.Color(), V = new THREE.Vector3(), S = new THREE.Vector3(); L.forEach(([x, y, z, r, s, col], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, r || 0, 0)), S.set(s || 1, s || 1, s || 1))); m.setColorAt(i, col ? K.setRGB(...linArr(col)) : K.setRGB(1, 1, 1)); }); m.computeBoundingSphere(); m.userData.noLift = m.userData.plain = true; parent.add(m); return m; };
  /* coque ronde : anneaux [z, y du centre, demi-largeur, demi-hauteur], n points par anneau, bouts fermés ; normales douces */
  function fuseau(R, n, col) {
    const P = [], I = [], K = []; for (const [z, y, a, b, c] of R) for (let k = 0; k < n; k++) { const t = k / n * TAU; P.push(Math.cos(t) * a, y + Math.sin(t) * b, z); const q = linArr(c || col); K.push(q[0], q[1], q[2]); }
    for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < n; k++) { const a = j * n + k, b = j * n + (k + 1) % n, c = a + n, d = b + n; I.push(a, b, c, b, d, c); }
    for (let k = 1; k < n - 1; k++) { I.push(0, k + 1, k); const e = (R.length - 1) * n; I.push(e, e + k, e + k + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  /* réunit des géométries (position, normal, color) en une seule, sans indice */
  function unir(L) {
    const p = [], n = [], c = []; for (const g0 of L) { const g = g0.index ? g0.toNonIndexed() : g0, k = g.attributes; if (!k.normal) g.computeVertexNormals(); p.push(...k.position.array); n.push(...g.attributes.normal.array); if (k.color) c.push(...k.color.array); else for (let i = 0; i < k.position.count; i++) c.push(1, 1, 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
  }

  /* =============== LA GRANDE SERRE =============== */
  const PENTE = 2.3; let gouttes = null, vitres = null;          // hauteur des faîtages au-dessus des chéneaux
  /* des traînées d'eau : les plus fines ruissellent, les gouttes frappent */
  function eau() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) { const x = hash2(i, 3) * 256, y = hash2(i, 5) * 256, l = 30 + hash2(i, 7) * 90, w = 0.8 + hash2(i, 9) * 1.6; for (const dy of [0, -256]) { const q = g.createLinearGradient(0, y + dy, 0, y + dy + l); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.85, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = q; g.fillRect(x + Math.sin(i) * 2, y + dy, w, l); } }
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.35 * hash2(i, 13)).toFixed(2) + ')'; g.beginPath(); g.arc(hash2(i, 15) * 256, hash2(i, 17) * 256, 0.8 + hash2(i, 19) * 1.8, 0, 6.2832); g.fill(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  }
  Salles.BATI.serre = (c) => {
    const { H, LV, D, put, put3, lit, BOX, CYL, parent } = c, BL = C(0xf4f7f4), FER = C(0xdfe6e1), BR = C(0x9b5a44), BR2 = C(0x8a4e3b), h = H.h, n = Math.max(3, Math.round((H.x1 - H.x0) / 10.5)), w = (H.x1 - H.x0) / n, zz = [H.z0, H.z1], VP = [], VU = [];
    /* vitres : une seule nappe transparente (murs et toit) ; la même, avec l'eau qui coule, quand il pleut */
    const vitre = (a, b, d, e, uw, vh) => { VP.push(...a, ...b, ...d, ...a, ...d, ...e); VU.push(0, 0, 0, vh, uw, vh, 0, 0, uw, vh, uw, 0); };
    const mur = (ax, az, bx, bz, nx, nz) => { const L = Math.hypot(bx - ax, bz - az), k = Math.round(L / 2.1), r = Math.atan2(-(bz - az), bx - ax); vitre([ax, 0.9, az], [ax, h, az], [bx, h, bz], [bx, 0.9, bz], L / 5, h / 5);
      for (let i = 0; i < k; i += 2) { const f = (i + 1) / k, x = ax + (bx - ax) * f, z = az + (bz - az) * f; put(BOX, x + nx * 0.1, 0.45, z + nz * 0.1, L / k * 2, 0.9, 0.32, r, lit((i >> 1) & 1 ? BR : BR2, x + nx * 2, z + nz * 2)); }
      put(BOX, (ax + bx) / 2, 0.94, (az + bz) / 2, L, 0.1, 0.42, r, BL); for (const y of LV >= 1 ? [3.4, 5.9, h] : [h]) put(BOX, (ax + bx) / 2, y, (az + bz) / 2, L, y === h ? 0.22 : 0.07, y === h ? 0.3 : 0.1, r, BL);
      for (let i = 0; i <= k; i += LV >= 1 ? 1 : 3) { const f = i / k, g = i % 5 === 0; put(BOX, ax + (bx - ax) * f, (h + 0.9) / 2, az + (bz - az) * f, g ? 0.16 : 0.06, h - 0.9, g ? 0.2 : 0.09, r, BL); } };
    mur(H.x0, H.z0, H.x1, H.z0, 0, 1); mur(H.x0, H.z1, H.x1, H.z1, 0, -1); mur(H.x0, H.z0, H.x0, H.z1, 1, 0); mur(H.x1, H.z0, H.x1, H.z1, -1, 0);
    const pz = LV >= 2 ? 2.1 : LV >= 1 ? 4.2 : 8.4, L = H.z1 - H.z0, sl = Math.hypot(w / 2, PENTE), an = Math.atan2(PENTE, w / 2);
    for (let i = 0; i < n; i++) {
      const x = H.x0 + i * w, m = x + w / 2; vitre([x, h, H.z0], [m, h + PENTE, H.z0], [m, h + PENTE, H.z1], [x, h, H.z1], L / 5, sl / 5); vitre([x + w, h, H.z0], [m, h + PENTE, H.z0], [m, h + PENTE, H.z1], [x + w, h, H.z1], L / 5, sl / 5);
      put(BOX, m, h + PENTE + 0.04, (H.z0 + H.z1) / 2, 0.2, 0.16, L, 0, BL); if (i) put(BOX, x, h, (H.z0 + H.z1) / 2, 0.34, 0.26, L, 0, FER);          // faîtage, chéneau
      for (let z = H.z0; z <= H.z1 + 0.01; z += pz) for (const s of [-1, 1]) put3(BOX, m + s * w / 4, h + PENTE / 2, Math.min(z, H.z1), sl, 0.07, 0.05, 0, 0, -s * an, BL);
      for (const z of zz) vitre([x, h, z], [m, h + PENTE, z], [m, h + PENTE, z], [x + w, h, z], w / 5, PENTE / 5);
    }
    /* poteaux fins et tirants, tous les dix mètres, là où aucune piste ne passe */
    for (let i = 0; i <= n; i++) for (let z = H.z0 + 10, k = 0; z < H.z1 - 4; z += 10, k++) { const x = H.x0 + i * w; if (i && i < n) { for (const e of [0, 2.5, -2.5]) if (H.libre(x, z + e, 0.3)) { put(CYL, x, h / 2, z + e, 0.2, h, 0.2, 0, lit(BL, x, z)); put(CYL, x, 0.2, z + e, 0.42, 0.4, 0.42, 0, FER); if (LV >= 1) for (const s of [-1, 1]) put3(BOX, x + s * 0.62, h - 0.66, z + e, 1.7, 0.07, 0.07, 0, 0, s * 0.8, BL); break; } } if (i < n && LV >= 0) put(BOX, x + w / 2, h + 0.02, z, w, 0.06, 0.06, 0, FER); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(VP, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(VU, 2));
    const pose = (mat, vis, o) => { const m = new THREE.Mesh(g, mat); m.userData.noLift = m.userData.plain = m.userData.ceilOff = true; m.renderOrder = o; m.visible = vis; m.frustumCulled = false; parent.add(m); return m; };
    vitres = pose(new THREE.MeshBasicMaterial({ color: Game.raceSky() === 'night' ? 0x2b3a4c : 0xd9ecef, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, fog: false }), true, 3);
    gouttes = LV >= 0 ? pose(new THREE.MeshBasicMaterial({ map: eau(), color: 0x7d929d, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, fog: false }), false, 4) : null;
    /* plafond invisible au niveau des chéneaux : les caméras restent sous le verre (09c-plafonds.js) */
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(H.x1 - H.x0, L).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial()); m.position.set((H.x0 + H.x1) / 2, h, (H.z0 + H.z1) / 2); m.userData.noLift = m.userData.plain = true; m.layers.set(31); parent.add(m); }
  };
  Salles.VIE.serre = (G, dt) => { if (vitres) vitres.material.color.setHex(G.look && G.look.night ? 0x2b3a4c : 0xd9ecef); if (!gouttes) return; const k = Weather.verre; gouttes.material.color.setHex(G.look && G.look.night ? 0x51616e : 0x7d929d); gouttes.visible = k > 0.05; if (!gouttes.visible) return; gouttes.material.opacity = 0.4 + 0.55 * k; const o = gouttes.material.map.offset; o.y = (o.y + dt * (0.35 + 0.5 * k)) % 1; };

  /* une plante à grandes feuilles (bananier, strelitzia) : des lames qui montent puis retombent */
  function grande(nf, seed, ns = 5) {          // ns : morceaux par feuille (3 au fond des massifs, où l'on ne voit pas le pli)
    const P = [], K = [], N = [], V1 = C(0x2f7a35), V2 = C(0x79b84a), R = (a) => hash2(seed * 7 + a, 19), tri = (a, b, c, k) => { P.push(...a, ...b, ...c); for (const v of [a, b, c]) { const l = Math.hypot(v[0], 0.8, v[2]) || 1; N.push(v[0] / l, 0.8 / l, v[2] / l); } const q = linArr(k); for (let i = 0; i < 3; i++) K.push(q[0], q[1], q[2]); };
    for (let f = 0; f < nf; f++) {
      const a = f / nf * TAU * 1.62 + R(f) * 0.5, up = 0.55 + 0.45 * R(f + 40), l = 0.75 + 0.35 * R(f + 80), cs = Math.cos(a), sn = Math.sin(a), k = lerp(0, 1, R(f + 120)), col = [0, 1, 2].map((i) => lerp(V1[i], V2[i], k)), dk = col.map((v) => v * 0.78);
      const pt = (t, s) => { const r = l * (0.12 + 0.62 * t * t + 0.1 * t), y = up * (1.35 * t - 0.62 * t * t * t), w = 0.17 * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)) ** 0.7; return [cs * r - sn * w * s, y - Math.abs(s) * w * 0.35, sn * r + cs * w * s]; };
      for (let j = 0; j < ns; j++) { const t0 = (0.8 + j / ns * 5) / 6, t1 = (0.8 + (j + 1) / ns * 5) / 6; for (const s of [-1, 1]) { tri(pt(t0, 0), pt(t0, s), pt(t1, s), s < 0 ? col : dk); tri(pt(t0, 0), pt(t1, s), pt(t1, 0), s < 0 ? col : dk); } } tri(pt(0.02, -0.12), pt(0.02, 0.12), pt(0.2, 0), dk);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
  }
  /* une touffe de fleurs : des feuilles basses et une douzaine de fleurs */
  function fleurs(seed) {
    const L = [], M = new THREE.Matrix4(), R = (a) => hash2(seed * 11 + a, 23), pet = [], q = (g, k) => { const c = linArr(k), a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(c[0], c[1], c[2]); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); return g; };
    for (let i = 0; i < 6; i++) { const a = R(i) * TAU, r = 0.32 * Math.sqrt(R(i + 20)); L.push(q(new THREE.SphereGeometry(0.18, 5, 3).applyMatrix4(M.makeScale(1, 0.75, 1).setPosition(Math.cos(a) * r, 0.12, Math.sin(a) * r)).toNonIndexed(), C(i & 1 ? 0x3f7f3c : 0x2f6a34))); }
    for (let i = 0; i < 13; i++) { const a = R(i + 60) * TAU, r = 0.4 * Math.sqrt(R(i + 90)); pet.push(new THREE.SphereGeometry(0.06, 4, 2).applyMatrix4(M.makeScale(1, 0.6, 1).setPosition(Math.cos(a) * r, 0.27 + 0.07 * R(i + 130), Math.sin(a) * r)).toNonIndexed()); }
    return [unir(L), unir(pet)];
  }
  Salles.DECOR.serre = (c) => {
    const { H, LV, B, D, G, FI, put, put3, lit, rnd, BOX, CYL, SPH, parent } = c, TER = C(0x4a3524), TER2 = C(0x57402c), PIE = C(0xc9bda6), PIE2 = C(0xb8ab93), BOIS = C(0x8a6342), POT = C(0xb5643c);
    /* un bassin là où il y a le plus de place */
    let bx = 0, bz = 0, br = 0; for (let x = H.tx0 + 8; x < H.tx1 - 8; x += 2) for (let z = H.tz0 + 6; z < H.tz1 - 6; z += 2) { let r = 1e9; for (const p of H.P) r = Math.min(r, (p[0] - x) ** 2 + (p[1] - z) ** 2); r = Math.sqrt(r) - Track.HW - 4.2; if (r > br) { br = r; bx = x; bz = z; } } br = Math.min(br, 7.5);
    if (br > 2.5) {
      const n = 40, F = (r, y, a, k) => [bx + Math.cos(a) * r * (1 + 0.12 * Math.sin(3 * a)), y, bz + Math.sin(a) * r * (1 + 0.12 * Math.sin(3 * a))], w = new GeoBuilder(); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; w.tri([bx, 0.2, bz], F(br, 0.2, a), F(br, 0.2, b), C(0x2f6f6a), UP); const m = (a + b) / 2, p = F(br + 0.2, 0, m); put(BOX, p[0], 0.18, p[2], 0.62, 0.42 + 0.14 * rnd(i, 3), br * TAU / n * 1.12, -m, lit(i & 1 ? PIE : PIE2, p[0], p[2])); }
      const m = new THREE.Mesh(w.build(), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: 0x9fb8c0, transparent: true, opacity: 0.92 })); m.userData.noLift = m.userData.plain = true; parent.add(m);
      for (let i = 0; i < 16; i++) { const a = rnd(i, 5) * TAU, p = F(br * (0.25 + 0.62 * rnd(i, 7)), 0, a), s = 0.3 + 0.3 * rnd(i, 9); put(CYL, p[0], 0.215, p[2], s * 2, 0.02, s * 2, 0, C(i & 1 ? 0x4c9447 : 0x5da552)); if (i % 3 === 0) put(SPH, p[0], 0.27, p[2], 0.2, 0.13, 0.2, 0, C(0xf3b6cf)); }
      put(CYL, bx, 0.75, bz, 0.5, 1.2, 0.5, 0, lit(PIE, bx, bz)); put(CYL, bx, 1.35, bz, 1.7, 0.16, 1.7, 0, lit(PIE, bx, bz)); put(CYL, bx, 1.75, bz, 0.26, 0.8, 0.26, 0, lit(PIE2, bx, bz)); put(CYL, bx, 2.15, bz, 0.9, 0.12, 0.9, 0, lit(PIE, bx, bz));
    }
    /* massifs : de la terre entre des bordures de pierre, partout où il n'y a ni piste ni allée */
    const st = 1.6, nx = Math.floor((H.x1 - H.x0 - 2) / st), zf = H.z1 - 9.4, nz = Math.floor((zf - H.z0 - 1) / st), ok = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return false; const x = H.x0 + 1 + (i + 0.5) * st, z = H.z0 + 1 + (j + 0.5) * st; if (Math.hypot(x - bx, z - bz) < br + 2.4 || !H.libre(x, z, 1.5)) return false; return !(((i % 17) === 8 || (j % 15) === 9) && H.libre(x, z, 4)); }, bed = [], GR = [], FL = [], PO = [], pal = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (!ok(i, j)) continue; const x = H.x0 + 1 + (i + 0.5) * st, z = H.z0 + 1 + (j + 0.5) * st, k = i * 131 + j; bed.push([x, z, k]); B.quad([x - st / 2, 0.14, z - st / 2], [x - st / 2, 0.14, z + st / 2], [x + st / 2, 0.14, z + st / 2], [x + st / 2, 0.14, z - st / 2], lit(rnd(k, 11) < 0.5 ? TER : TER2, x, z), UP);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!ok(i + di, j + dj)) put(BOX, x + di * st / 2, 0.12, z + dj * st / 2, di ? 0.24 : st + 0.2, 0.26, di ? st + 0.2 : 0.24, 0, lit((i + j) & 1 ? PIE : PIE2, x, z)); }
    /* du plus grand au plus petit : palmiers, grandes feuilles, buissons, fleurs vers la piste */
    const bord = (x, z) => { let r = 1e9; for (const p of H.P) r = Math.min(r, (p[0] - x) ** 2 + (p[1] - z) ** 2); return Math.sqrt(r) - Track.HW; }, dens = [0.35, 0.6, 0.85, 1][clamp(LV, 0, 3)], VG = [C(0xffffff), C(0xe4f0d0), C(0xcfe6c4)], ROSE = [0xe8506a, 0xf5b53d, 0xf4f0ea, 0xb45bd0, 0xff7d4a].map(C);
    for (const [x, z, k] of bed) {
      const d = bord(x, z), u = x + (rnd(k, 13) - 0.5) * 0.8, v = z + (rnd(k, 15) - 0.5) * 0.8, lu = lit([1, 1, 1], x, z)[0], T = VG[(rnd(k, 17) * 3) | 0].map((q) => q * lu);
      if (d > 4.2 && rnd(k, 19) < 0.3 && !pal.some((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 26)) { const h = 5 + rnd(k, 21) * 2.4; pal.push([x, z]); Arbres.add(u, v, 9, h, [1, 1, 1], 0.1); }
      if (d > 2.9 && rnd(k, 23) < 0.5 * dens) GR.push([u, 0.12, v, rnd(k, 25) * TAU, 1.1 + rnd(k, 27) * (d > 5 ? 1.9 : 0.7), T, (rnd(k, 29) * 3) | 0, d > 6 ? 3 : 5]); else if (d > 2.6 && rnd(k, 31) < 0.42 * dens) Arbres.add(u, v, 5, 0.8 + rnd(k, 33) * 0.7, Arbres.tint(5, [0.34, 0.52, 0.27]), 0.1);
      if (d < 5.5 && rnd(k, 35) < 0.8 * dens) FL.push([u, 0.13, v, rnd(k, 37) * TAU, 0.9 + rnd(k, 39) * 0.5, ROSE[(rnd((x / 9) | 0, (z / 9) | 0) * 5) | 0], (rnd(k, 41) * 2) | 0]);
    }
    const gm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), fm = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (let j = 0; j < 3; j++) for (const ns of [5, 3]) instances(parent, grande([9, 12, 7][j], j + 1, ns), gm, GR.filter((q) => q[6] === j && q[7] === ns)); for (let j = 0; j < 2; j++) { const [a, b] = fleurs(j + 1), L = FL.filter((q) => q[6] === j); instances(parent, a, fm, L.map((q) => q.slice(0, 5))); instances(parent, b, fm, L); }
    /* pots suspendus sous les tirants, guirlandes le long des chéneaux (elles restent allumées à la finale) */
    const n = Math.max(3, Math.round((H.x1 - H.x0) / 10.5)), w = (H.x1 - H.x0) / n; for (let i = 0; i < n; i++) for (let z = H.z0 + 10, k = 0; z < H.z1 - 8; z += 10, k++) { const x = H.x0 + (i + 0.5) * w; if (LV < 1) break; for (const e of [-w / 4, w / 4]) { if (rnd(i * 9 + k, 43 + e) < 0.45) continue; const y = H.h - 1.25; put(CYL, x + e, y, z, 0.5, 0.34, 0.5, 0, POT); put(BOX, x + e, y + 0.72, z, 0.02, 1.1, 0.02, 0, C(0x6b6f6b)); PO.push([x + e, y - 0.35, z, rnd(i, k) * TAU, 0.75, [0.95, 1, 0.9], 0]); } }
    instances(parent, grande(11, 9), gm, PO);
    for (let i = 1; i < n; i++) for (let z = H.z0 + 1, k = 0; z < H.z1 - 1; z += 1.3, k++) { const x = H.x0 + i * w; put(SPH, x, H.h - 0.42 - 0.28 * Math.sin(Math.PI * ((k % 8) / 8)), z, 0.13, 0.15, 0.13, 0, C(0xffe2a0), FI); }
    /* bancs, arrosoirs, une brouette au bord des allées ; volières et lanternes de verre */
    for (const [x, z, r] of [[H.x0 + 2.4, H.z1 - 11, 0], [H.x1 - 2.6, H.z1 - 11, 0]]) { put(BOX, x, 0.45, z, 1.7, 0.07, 0.5, r, BOIS); put(BOX, x, 0.78, z + 0.24, 1.7, 0.4, 0.06, r, BOIS); for (const e of [-0.7, 0.7]) put(BOX, x + e, 0.22, z, 0.08, 0.44, 0.46, r, C(0x39423c)); }
    dehors(c, 'serre');
  };

  /* =============== DEHORS : ce qu'on voit par les vitres ou par la porte =============== */
  function dehors(c, qui) {
    const { H, LV, B, D, put, rnd, BOX, CYL } = c, V1 = C(0x4f8a45), V2 = C(0x4a8241), R = 420, P = 30, cx = (H.x0 + H.x1) / 2, cz = (H.z0 + H.z1) / 2, X0 = H.x0 - 0.2, X1 = qui === 'hangar' ? H.tx1 + 46 : H.x1 + 0.2, Z0 = H.z0 - (qui === 'hangar' ? 30 : 0.2), Z1 = H.z1 + (qui === 'hangar' ? 30 : 0.2);
    /* l'herbe : quatre grands morceaux autour du bâtiment (jamais dessous), en carreaux pour la lumière et le brouillard */
    const pre = (x0, z0, x1, z1) => { const nx = Math.max(1, Math.round((x1 - x0) / P)), nz = Math.max(1, Math.round((z1 - z0) / P)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = lerp(x0, x1, i / nx), b = lerp(x0, x1, (i + 1) / nx), e = lerp(z0, z1, j / nz), f = lerp(z0, z1, (j + 1) / nz); B.quad([a, -0.14, e], [a, -0.14, f], [b, -0.14, f], [b, -0.14, e], (i + j) & 1 ? V1 : V2, UP); } };
    pre(cx - R, cz - R, cx + R, Z0); pre(cx - R, Z1, cx + R, cz + R); pre(cx - R, Z0, X0, Z1); pre(X1, Z0, cx + R, Z1);
    /* une couronne d'arbres, plus loin du côté des pistes de l'aérodrome */
    const n = [60, 120, 220, 300][clamp(LV, 0, 3)]; for (let k = 0; k < n; k++) { const a = rnd(k, 101) * TAU, est = Math.cos(a) > 0.15 && qui === 'hangar', d = est ? 230 + rnd(k, 103) * 90 : (qui === 'serre' ? 74 : 92) + rnd(k, 103) ** 1.6 * 150, x = cx + Math.cos(a) * d * (qui === 'serre' ? 1.12 : 1), z = cz + Math.sin(a) * d * (qui === 'serre' ? 0.86 : 1); if (x > X0 - 6 && x < X1 + 6 && z > Z0 - 6 && z < Z1 + 6) continue; const sp = [0, 0, 1, 3, 4, 2][(rnd(k, 105) * 6) | 0]; Arbres.add(x, z, sp, 8 + rnd(k, 107) * 9, Arbres.tint(sp, [0.3 + rnd(k, 109) * 0.12, 0.46 + rnd(k, 111) * 0.1, 0.2]), -0.15); }
    if (qui === 'hangar') for (let k = 0, m = [50, 110, 170, 230][clamp(LV, 0, 3)]; k < m; k++) { const x = H.tx1 + 150 + rnd(k, 141) * 46, z = cz - 400 + 800 * (k + rnd(k, 143)) / m, sp = [2, 0, 3, 1, 4][(rnd((z / 60) | 0, 145) * 5) | 0]; Arbres.add(x, z, sp, 9 + rnd(k, 147) * 8, Arbres.tint(sp, [0.27 + rnd(k, 149) * 0.1, 0.42 + rnd(k, 151) * 0.1, 0.19]), -0.15); }          // la lisière, derrière la piste d'envol
    if (qui === 'serre' && LV >= 1) for (const [x, z, l, w2] of [[H.x0 - 34, cz - 10, 46, 13], [H.x1 + 32, cz + 6, 50, 13], [cx - 30, H.z0 - 32, 52, 13], [cx + 40, H.z0 - 30, 44, 13]]) for (let k = 0; k < 2; k++) { const zz = z + k * 14.5; put(BOX, x, 1.6, zz, l, 3.2, w2, 0, C(0xcfe0de)); put3x(c, x, 3.6, zz, l, w2); }          // serres de production, en rangs
  }
  const put3x = (c, x, y, z, l, w) => { for (const s of [-1, 1]) c.put3(c.BOX, x, y, z + s * w / 4, l, 0.1, w / 2 + 0.3, s * 0.32, 0, 0, C(0xdbe9e7)); };

  /* =============== LE HANGAR OUVERT =============== */
  let plaques = null; Salles.VIE.hangar = (G) => { const L = G.look; if (!plaques || !L) return; plaques.material.color.copy(L.bg).lerp(BLANC, L.night ? 0 : 0.35).multiplyScalar((L.night ? 0.5 : 0.92) * (1 - 0.35 * Weather.rain)); }; const BLANC = new THREE.Color(1, 1, 1);
  const PORTE = { z0: 21, z1: 66, h: 8.2 };          // la grande porte, comptée depuis le coin z- de la piste
  const voute = (H, z) => 8.8 + 6.4 * Math.sin(Math.PI * clamp((z - H.z0) / (H.z1 - H.z0), 0, 1)) ** 0.85;
  Salles.BATI.hangar = (c) => {
    const { H, S, LV, D, LA, put, put3, lit, BOX, CYL, parent } = c, T1 = C(S.plafond).map((v) => Math.min(1, v * 1.75)), T2 = T1.map((v) => v * 0.9), VER = C(0xe3edf2), M1 = C(S.mur), BA = C(S.bande), AC = C(0x6b737b), OUT = C(0xa9b1b8), OUT2 = C(0x9aa3ab), n = LV >= 1 ? 26 : 14, nx = Math.round((H.x1 - H.x0) / 9), px = (H.x1 - H.x0) / nx, Z = (j) => lerp(H.z0, H.z1, j / n), Y = (j) => voute(H, Z(j)), JO = new GeoBuilder();          // JO : plaques translucides du toit, à la clarté du ciel
    /* la voûte est éclairée comme les murs : de jour, une surface tournée vers le sol serait noire */
    for (let j = 0; j < n; j++) for (let i = 0; i < nx; i++) {
      const a = H.x0 + i * px, b = a + px, z = Z(j), e = Z(j + 1), y = Y(j), f = Y(j + 1), jour = (i & 1) && Math.abs(Math.abs(j + 0.5 - n / 2) - n * 0.17) < n * 0.06, k = lit((i + j) & 1 ? T1 : T2, (a + b) / 2, (z + e) / 2, 0.92);
      (jour ? JO : D).quad([a, y, z], [b, y, z], [b, f, e], [a, f, e], jour ? VER : k, [0, -0.3, (z + e) / 2 > (H.z0 + H.z1) / 2 ? -1 : 1]); D.quad([a, y + 0.35, z], [b, y + 0.35, z], [b, f + 0.35, e], [a, f + 0.35, e], jour ? VER : (i + j) & 1 ? OUT : OUT2, [0, 1, (z + e) / 2 > (H.z0 + H.z1) / 2 ? 0.4 : -0.4]);
    }
    { const m = plaques = new THREE.Mesh(JO.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.userData.noLift = m.userData.plain = true; parent.add(m); }
    /* fermes en arc : deux membrures et leurs diagonales */
    for (let i = 0; i <= nx; i++) for (let j = 0; j < n; j++) { const x = Math.min(H.x0 + i * px, H.x1 - 0.12), z = Z(j), e = Z(j + 1), y = Y(j), f = Y(j + 1), l = Math.hypot(e - z, f - y), r = -Math.atan2(f - y, e - z), mz = (z + e) / 2, my = (y + f) / 2; put3(BOX, x, my - 0.12, mz, 0.2, 0.14, l + 0.05, r, 0, 0, AC); put3(BOX, x, my - 1.05, mz, 0.16, 0.12, l + 0.05, r, 0, 0, AC); if (LV >= 1) put3(BOX, x, my - 0.58, mz, 0.07, 0.07, Math.hypot(l, 0.9), r + (j & 1 ? 0.24 : -0.24), 0, 0, AC); }
    /* murs de tôle : bas sombre, bandeau, ondes de lumière ; dedans et dehors */
    const pan = (ax, az, bx, bz, nn, haut) => { const L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(L / 3.4)); for (let i = 0; i < k; i++) { const p = [lerp(ax, bx, i / k), lerp(az, bz, i / k)], q = [lerp(ax, bx, (i + 1) / k), lerp(az, bz, (i + 1) / k)], hp = haut(p[1]), hq = haut(q[1]), mx = (p[0] + q[0]) / 2 + nn[0] * 3, mz = (p[1] + q[1]) / 2 + nn[2] * 3, W = M1.map((v) => v * (i & 1 ? 0.96 : 1)); let y = -0.2; for (const [h, col] of [[1.5, W.map((v) => v * 0.55)], [1.95, BA], [5, W], [99, W.map((v) => v * 0.84)]]) { const u = Math.min(h, hp), v = Math.min(h, hq); D.quad([p[0], y, p[1]], [p[0], u, p[1]], [q[0], v, q[1]], [q[0], y, q[1]], lit(col, mx, mz, 0.94), nn); y = h; } const o = -0.35; D.quad([p[0] + nn[0] * o, -0.2, p[1] + nn[2] * o], [p[0] + nn[0] * o, hp + 0.35, p[1] + nn[2] * o], [q[0] + nn[0] * o, hq + 0.35, q[1] + nn[2] * o], [q[0] + nn[0] * o, -0.2, q[1] + nn[2] * o], i & 1 ? OUT : OUT2, [-nn[0], 0, -nn[2]]); } };
    const bas = () => 8.8, arc = (z) => voute(H, z); pan(H.x0, H.z0, H.x1, H.z0, [0, 0, 1], bas); pan(H.x0, H.z1, H.x1, H.z1, [0, 0, -1], bas); pan(H.x0, H.z0, H.x0, H.z1, [1, 0, 0], arc);
    const a = H.tz0 + PORTE.z0, b = H.tz0 + PORTE.z1; pan(H.x1, H.z0, H.x1, a, [-1, 0, 0], arc); pan(H.x1, b, H.x1, H.z1, [-1, 0, 0], arc);
    { const k = 14; for (let i = 0; i < k; i++) { const p = lerp(a, b, i / k), q = lerp(a, b, (i + 1) / k); D.quad([H.x1, PORTE.h, p], [H.x1, arc(p), p], [H.x1, arc(q), q], [H.x1, PORTE.h, q], lit(M1.map((v) => v * 0.84), H.x1 - 3, (p + q) / 2, 0.9), [-1, 0, 0]); D.quad([H.x1 + 0.35, PORTE.h, p], [H.x1 + 0.35, arc(p) + 0.35, p], [H.x1 + 0.35, arc(q) + 0.35, q], [H.x1 + 0.35, PORTE.h, q], OUT, [1, 0, 0]); } }
    put(BOX, H.x1 + 0.17, PORTE.h, (a + b) / 2, 0.8, 0.5, b - a + 24, 0, AC); for (const z of [a, b]) put(BOX, H.x1 + 0.17, PORTE.h / 2, z, 0.8, PORTE.h, 0.6, 0, C(0xf2c531)); for (const z of [a, b]) for (let y = 0.5; y < 7.6; y += 1.2) put(BOX, H.x1 + 0.17, y, z, 0.84, 0.5, 0.64, 0, C(0x22262c));
    /* vantaux coulissants, repliés de chaque côté */
    for (const [z, s] of [[a, -1], [b, 1]]) for (let k = 0; k < 3; k++) { const x = H.x1 + 0.75 + k * 0.34, zz = z + s * (4.1 + k * 1.2); put(BOX, x, 4, zz, 0.22, 8, 7.4, 0, k & 1 ? C(0xe9ecee) : BA); for (let q = -2; q <= 2; q++) { put(BOX, x + 0.12, 5.9, zz + q * 1.35, 0.03, 1.1, 1.05, 0, C(0x2c3a46)); if (LV >= 1) put(BOX, x + 0.12, 2.6, zz + q * 1.45, 0.05, 5, 0.09, 0, k & 1 ? C(0xc9ced2) : C(0xb23a2c)); } }
    /* cloches suspendues */
    for (let x = H.x0 + 8; x < H.x1 - 3; x += 14) for (let z = H.z0 + 9; z < H.z1 - 6; z += 14.5) { const y = voute(H, z) - 2.1; if (Etages.passe(H, x, z, 3, 3, 9) && y < 12) continue; put(CYL, x, y, z, 1.1, 0.07, 1.1, 0, C(0xfff2d4), LA); put(CYL, x, y + 0.2, z, 1.25, 0.34, 1.25, 0, C(0x3a4148)); put(BOX, x, y + 1.2, z, 0.04, 1.7, 0.04, 0, C(0x24282e)); }
    { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 176; const g = cv.getContext('2d'); g.fillStyle = '#d8432f'; g.fillRect(0, 0, 1024, 176); g.strokeStyle = '#f1f3f4'; g.lineWidth = 10; g.strokeRect(14, 14, 996, 148); g.fillStyle = '#f1f3f4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 118px Arial,sans-serif'; g.fillText('HANGAR 4', 512, 94); const m = new THREE.Mesh(new THREE.PlaneGeometry(17, 2.92), new THREE.MeshLambertMaterial({ map: srgbTex(new THREE.CanvasTexture(Miroir.face(cv))) })); m.position.set(H.x1 + 0.75, PORTE.h + 2.6, (a + b) / 2); m.rotation.y = Math.PI / 2; m.userData.noLift = m.userData.plain = true; parent.add(m); }
  };

  /* un avion léger (k = 0 : aile haute ; 1 : biplan), nez vers +z, roues à y = 0 ; ac : couleur des filets */
  function avion(k, ac) {
    const W = C(0xf1f3f4), A = C(ac), V = C(0x18222c), N = C(0x1b1d20), G = C(0x9aa3ab), L = [], M = new THREE.Matrix4(), E = new THREE.Euler(), q = (g, col, x, y, z, rx, ry, rz) => { if (col) { const u = linArr(col), a = []; g = g.index ? g.toNonIndexed() : g; for (let i = 0; i < g.attributes.position.count; i++) a.push(u[0], u[1], u[2]); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); } M.makeRotationFromEuler(E.set(rx || 0, ry || 0, rz || 0)).setPosition(x || 0, y || 0, z || 0); L.push(g.applyMatrix4(M)); }, bx = (a, b, c) => new THREE.BoxGeometry(a, b, c), cy = (r, l, n) => new THREE.CylinderGeometry(r, r, l, n || 12);
    const aile = (sp, co, ep, x, y, z, bout) => { const s = sp / 2; q(fuseau([[-s, 0, co * 0.32, ep * 0.5, bout || A], [-s + 0.18, 0, co * 0.44, ep * 0.8, bout || A], [-s + 0.9, 0, co * 0.48, ep, bout || A], [-s + 0.92, 0, co * 0.48, ep, W], [0, 0, co * 0.5, ep, W], [s - 0.92, 0, co * 0.48, ep, W], [s - 0.9, 0, co * 0.48, ep, bout || A], [s - 0.18, 0, co * 0.44, ep * 0.8, bout || A], [s, 0, co * 0.32, ep * 0.5, bout || A]], 10), null, x, y, z, 0, Math.PI / 2, 0); };
    if (!k) {
      q(fuseau([[-4.1, 1.5, 0.07, 0.1, A], [-3.2, 1.42, 0.16, 0.2, A], [-3.18, 1.42, 0.16, 0.2, W], [-1.6, 1.28, 0.42, 0.46, W], [-0.4, 1.2, 0.56, 0.62, W], [0.7, 1.16, 0.56, 0.58, W], [1.5, 1.08, 0.5, 0.46, W], [1.52, 1.08, 0.5, 0.46, A], [2.2, 1.04, 0.42, 0.38, A], [2.45, 1.03, 0.26, 0.26, A]], 16));
      q(fuseau([[-1.5, 1.6, 0.26, 0.1], [-0.95, 1.7, 0.48, 0.34], [0.55, 1.7, 0.49, 0.36], [1.25, 1.4, 0.44, 0.16]], 12, V)); aile(10.6, 1.55, 0.1, 0, 2.12, 0.05); aile(3.3, 0.85, 0.05, 0, 1.55, -3.65);
      for (const e of [-1, 1]) q(bx(0.06, 2.35, 0.14), G, e * 1.5, 1.42, 0.1, 0, 0, -e * 1.02); q(bx(0.08, 1.35, 0.8), A, 0, 2.15, -3.85, -0.3);
    } else {
      q(fuseau([[-3.6, 1.35, 0.06, 0.12, A], [-2.6, 1.28, 0.2, 0.28, A], [-1, 1.2, 0.4, 0.48, A], [0.4, 1.18, 0.46, 0.52, A], [1.5, 1.18, 0.5, 0.5, A], [1.52, 1.18, 0.52, 0.52, W], [1.75, 1.18, 0.52, 0.52, W], [1.76, 1.18, 0.4, 0.4, N], [2.1, 1.18, 0.34, 0.34, N]], 16));
      aile(8.4, 1.3, 0.08, 0, 2.55, 0.6, W); aile(7.8, 1.25, 0.08, 0, 0.9, 0.35, W); aile(2.8, 0.8, 0.05, 0, 1.42, -3.2, W); q(bx(0.07, 1.05, 0.75), W, 0, 1.85, -3.4, -0.25);
      for (const e of [-1, 1]) { for (const z of [0.05, 0.95]) q(bx(0.05, 1.6, 0.1), C(0x7a5533), e * 2.9, 1.72, z); q(bx(0.04, 1, 0.06), G, e * 0.42, 2.05, 0.7, 0, 0, e * 0.15); } for (const z of [-0.9, -0.05]) { q(new THREE.TorusGeometry(0.27, 0.05, 6, 14).rotateX(Math.PI / 2), N, 0, 1.68, z); q(bx(0.36, 0.2, 0.02), G, 0, 1.8, z + 0.32, -0.4); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; q(cy(0.07, 0.3, 8), G, Math.cos(a) * 0.42, 1.18 + Math.sin(a) * 0.42, 1.9, 0, 0, a - Math.PI / 2); }
    }
    const zn = k ? 2.15 : 2.5, yn = k ? 1.18 : 1.03; q(new THREE.ConeGeometry(0.17, 0.36, 12).rotateX(Math.PI / 2), k ? A : W, 0, yn, zn + 0.16); q(bx(0.14, 1.95, 0.045), N, 0, yn, zn + 0.1, 0, 0, 0.6);
    for (const [x, z, r] of k ? [[-0.85, 0.75, 0.32], [0.85, 0.75, 0.32], [0, -3.3, 0.12]] : [[-1.05, -0.35, 0.24], [1.05, -0.35, 0.24], [0, 1.7, 0.2]]) { q(cy(r, 0.14, 16).rotateZ(Math.PI / 2), N, x, r, z); q(cy(r * 0.45, 0.16, 10).rotateZ(Math.PI / 2), W, x, r, z); q(bx(0.07, 0.95, 0.09), G, x * 0.75, r + 0.38, z, 0, 0, x ? Math.sign(x) * 0.55 : 0); }
    return unir(L);
  }
  Salles.DECOR.hangar = (c) => {
    const { H, LV, B, D, G, put, put3, glow, lit, rnd, BOX, CYL, SPH, parent, personne } = c, DK = C(0x24282e), JA = C(0xf2c531), GR = C(0x8f979f), BL = C(0xeef1f3), X = (x) => H.tx0 + x, Zz = (z) => H.tz0 + z, BE = [0x9ea1a2, 0x999c9d, 0xa3a6a7].map(C), x1 = H.tx1 + 46, za = H.z0 - 30, zb = H.z1 + 30;
    /* le tarmac : dalles de béton, lignes jaunes, places d'avion */
    for (let x = H.x1, i = 0; x < x1 - 0.1; x += 6, i++) for (let z = za, j = 0; z < zb - 0.1; z += 6, j++) { const a = Math.min(x + 6, x1), b = Math.min(z + 6, zb); B.quad([x, -0.05, z], [x, -0.05, b], [a, -0.05, b], [a, -0.05, z], BE[(hash2(i, j) * 3) | 0], UP); }
    for (const [z0, z1] of [[za, H.z0], [H.z1, zb]]) for (let x = H.x0; x < H.x1 - 0.1; x += 6) for (let z = z0; z < z1 - 0.1; z += 6) { const a = Math.min(x + 6, H.x1), b = Math.min(z + 6, z1); B.quad([x, -0.05, z], [x, -0.05, b], [a, -0.05, b], [a, -0.05, z], BE[(hash2(x, z) * 3) | 0], UP); }
    const trait = (ax, az, bx, bz, w, col) => { const l = Math.hypot(bx - ax, bz - az), ux = (bz - az) / l * w / 2, uz = -(bx - ax) / l * w / 2, k = Math.max(1, Math.round(l / 3)); for (let i = 0; i < k; i++) { const p = [lerp(ax, bx, i / k), lerp(az, bz, i / k)], q = [lerp(ax, bx, (i + 1) / k), lerp(az, bz, (i + 1) / k)]; if (!H.libre((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -0.1)) continue; B.quad([p[0] - ux, -0.02, p[1] - uz], [p[0] + ux, -0.02, p[1] + uz], [q[0] + ux, -0.02, q[1] + uz], [q[0] - ux, -0.02, q[1] - uz], col, UP); } };
    trait(x1 - 26, za, x1 - 26, zb, 0.22, JA); trait(H.x1, Zz(45), X(124), Zz(45), 0.18, JA);
    /* la piste d'envol, au loin : axe, seuils, balises */
    { const a = x1 + 46, w = 30, AS = C(0x5a5e64); for (let z = -390; z < 390; z += 30) B.quad([a, -0.04, z], [a, -0.04, z + 30], [a + w, -0.04, z + 30], [a + w, -0.04, z], AS, UP); for (let z = -380; z < 380; z += 26) put(BOX, a + w / 2, 0, z, 0.7, 0.03, 14, 0, BL); for (const z of [-300, 300]) for (let i = 0; i < 8; i++) put(BOX, a + 3 + i * 3.4, 0, z, 1.5, 0.03, 22, 0, BL); for (const s of [0, 1]) put(BOX, a + 0.7 + s * (w - 1.4), 0, 0, 0.5, 0.03, 770, 0, BL); if (LV >= 1) for (let z = -300; z <= 300; z += 24) for (const s of [-1, w + 1]) { put(CYL, a + s, 0.15, z, 0.14, 0.4, 0.14, 0, GR); glow(a + s, 0.42, z, 0.2, 0.18, 0.2, 0, C(0xfff0b8)); } }
    /* avions : rangée au bord du tarmac, un au milieu de la boucle, un biplan sous le toit, un autre en révision */
    const PL = [[X(157), Zz(4), -1.5, 0], [X(158), Zz(19), -1.62, 1], [X(156), Zz(35), -1.5, 2], [X(158), Zz(51), -1.6, 0], [X(157), Zz(67), -1.52, 1], [X(109), Zz(37), 2.2, 2], [X(46), Zz(69.5), -2.0, 3], [X(36), Zz(27), 0.35, 1]], TA = LV < 1 ? [0] : [0, 1, 2, 3], ge = [[0, 0xc8372c], [0, 0x2a5fa8], [0, 0x3a8a55], [1, 0xe2a42a]].map(([k, a]) => avion(k, a)), am = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x222629, side: THREE.DoubleSide });
    for (const t of TA) instances(parent, ge[t], am, PL.filter((p) => (LV < 1 ? 0 : p[3]) === t).map(([x, z, r]) => { const l = lit([1, 1, 1], x, z)[0]; return [x, -0.02, z, r, t === 3 ? 1 : 1.05, [l, l, l]]; })); for (const [x, z] of PL) if (LV >= 1) for (const e of [-1.1, 1.1]) put(BOX, x + e, 0.1, z + 0.3, 0.2, 0.2, 0.5, 0, JA);
    /* atelier : établi le long du mur du fond, armoires, fûts, moteur sur son chariot, échelle, caisses */
    for (let z = H.z0 + 5, k = 0; z < H.z1 - 12; z += 5.2, k++) { const x = H.x0 + 1.1; if (k % 3 === 2) { put(BOX, x, 1, z, 0.9, 2, 1.1, 0, lit(C(0xc33a2d), x + 2, z)); for (let y = 0.4; y < 1.9; y += 0.32) put(BOX, x + 0.46, y, z, 0.03, 0.03, 0.95, 0, DK); } else { put(BOX, x, 0.92, z, 1, 0.1, 4, 0, lit(C(0x8d6a45), x + 2, z)); for (const e of [-1.8, 1.8]) put(BOX, x, 0.45, z + e, 0.8, 0.9, 0.12, 0, DK); put(BOX, H.x0 + 0.12, 2.4, z, 0.08, 1.5, 3.8, 0, lit(C(0x7c868f), x + 2, z)); if (LV >= 1) for (let q = 0; q < 9; q++) put(BOX, H.x0 + 0.2, 2.1 + 0.6 * rnd(q, k), z - 1.7 + q * 0.42, 0.05, 0.3 + 0.35 * rnd(k, q), 0.07, 0, q % 3 ? C(0xb9c0c6) : C(0xc33a2d)); } }
    const fut = (x, z, k) => { put(CYL, x, 0.45, z, 0.6, 0.9, 0.6, 0, lit([C(0x2a5fa8), C(0xc8372c), C(0x3a8a55)][k % 3], x, z)); put(CYL, x, 0.62, z, 0.63, 0.05, 0.63, 0, DK); }; let n = 0;
    for (let x = H.x0 + 4, k = 0; x < H.x1 - 3; x += 1.9) for (let z = H.z0 + 2.5; z < H.z1 - 10; z += 1.9, k++) { const q = rnd(Math.round(x * 7), Math.round(z * 5)); if (q > (x < H.x0 + 11 || z < H.z0 + 9 ? 0.07 : 0.014) || !H.libre(x, z, 1.1) || PL.some((p) => Math.hypot(p[0] - x, p[1] - z) < 7.5)) continue; n++; if (q < 0.005 || (q > 0.014 && q < 0.032)) { fut(x, z, n); fut(x + 0.66, z + 0.1, n + 1); } else if (q < 0.011 || (q > 0.032 && q < 0.055)) { put(BOX, x, 0.45, z, 1.2, 0.9, 1, q * 30, lit(C(0xa9834f), x, z)); put(BOX, x, 1.2, z, 0.8, 0.6, 0.75, q * 60, lit(C(0xb58e58), x, z)); } else { put(BOX, x, 0.5, z, 0.7, 0.8, 0.45, q * 50, lit(C(0xc33a2d), x, z)); put(BOX, x, 0.94, z, 0.74, 0.06, 0.5, q * 50, DK); } }
    { const x = X(41), z = Zz(30.5); if (H.libre(x, z, 1)) { put(BOX, x, 0.3, z, 1.1, 0.1, 1.3, 0.4, JA); put3(CYL, x, 0.95, z, 0.7, 0.7, 0.7, Math.PI / 2, 0.4, 0, C(0x5e666e)); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; put(CYL, x + Math.cos(a) * 0.42, 0.95 + Math.sin(a) * 0.42, z, 0.18, 0.24, 0.18, 0, C(0xa7afb6)); } } for (const e of [-0.3, 0.3]) put3(BOX, X(32.5) + e, 1.1, Zz(30), 0.05, 2.4, 0.07, 0.3, 0, 0, GR); for (let y = 0.3; y < 2.1; y += 0.32) put(BOX, X(32.5), y, Zz(30.33) - y * 0.3, 0.6, 0.04, 0.07, 0, GR); }
    /* drapeaux de signaux sous la voûte */
    if (LV >= 1) for (const x of [X(8), X(44)]) for (let k = 0; k < 22; k++) { const z = lerp(H.z0 + 14, H.z1 - 12, k / 21); put(BOX, x, voute(H, z) - 2.6, z, 0.03, 0.8, 1.15, 0, [C(0xd8432f), BL, C(0x2a5fa8), JA][k % 4]); }
    /* dehors : camion-citerne, manche à air, clôture et curieux, tour de contrôle, deuxième hangar */
    { const x = X(150), z = Zz(-14); put(BOX, x, 1.35, z, 2.4, 1.9, 1.9, 0, C(0xe9ecee)); put(BOX, x + 0.02, 1.75, z + 0.98, 2.1, 0.8, 0.06, 0, C(0x1c2630)); put3(CYL, x, 1.75, z - 4, 2.2, 5.8, 2.2, Math.PI / 2, 0, 0, C(0xc8372c)); put(BOX, x, 0.75, z - 3, 2.2, 0.3, 8, 0, DK); for (const a of [0, -4.6, -5.9]) for (const e of [-1, 1]) put3(CYL, x + e, 0.5, z + a, 1, 0.35, 1, 0, 0, Math.PI / 2, C(0x17191d)); }
    { const x = X(138), z = Zz(84); put(CYL, x, 3.5, z, 0.14, 7, 0.14, 0, BL); for (let k = 0; k < 5; k++) put3(CYL, x + 0.5 + k * 0.62, 6.7 - k * 0.16, z, 0.72 - k * 0.09, 0.64, 0.72 - k * 0.09, 0, 0, Math.PI / 2 - 0.25, k & 1 ? BL : C(0xf0672c)); }
    { const zc = Zz(66), GRI = C(0xaab2b8); for (let x = H.x1 + 14; x < X(118); x += 2.4) { put(BOX, x, 0.55, zc, 0.06, 1.1, 0.06, 0, GRI); for (const y of [0.35, 0.7, 1.08]) put(BOX, x + 1.2, y, zc, 2.4, 0.045, 0.045, 0, GRI); } const m = [6, 12, 24, 34][clamp(LV, 0, 3)]; for (let k = 0; k < m; k++) personne(H.x1 + 14.5 + rnd(k, 121) * (X(118) - H.x1 - 16), -0.05, zc + 0.7 + rnd(k, 123) * 1.6, Math.PI, k + 700); }
    { const x = x1 + 20, z = Zz(-70); put(BOX, x, 6.5, z, 5, 13, 5, 0, C(0xe2e5e7)); put(BOX, x, 9.4, z, 5.1, 0.6, 5.1, 0, C(0xd8432f)); put(BOX, x, 14.6, z, 7.4, 3, 7.4, 0, C(0x263442)); put(BOX, x, 16.3, z, 8.2, 0.5, 8.2, 0, C(0xe2e5e7)); for (const a of [-3.7, 0, 3.7]) for (const e of [-3.72, 3.72]) { put(BOX, x + a, 14.6, z + e, 0.2, 3, 0.1, 0, C(0xe2e5e7)); put(BOX, x + e, 14.6, z + a, 0.1, 3, 0.2, 0, C(0xe2e5e7)); } put(CYL, x + 2, 19, z, 0.1, 5, 0.1, 0, C(0xd8432f)); glow(x + 2, 21.6, z, 0.3, 0.3, 0.3, 0, C(0xff4a3a)); }
    { const x = x1 - 24, z = za - 34, l = 34, w = 30; for (let j = 0; j < 12; j++) { const f = (t) => [z + (t - 0.5) * w, 5 + 4.6 * Math.sin(Math.PI * t) ** 0.8], [a0, y0] = f(j / 12), [b0, y1] = f((j + 1) / 12); D.quad([x - l / 2, y0, a0], [x + l / 2, y0, a0], [x + l / 2, y1, b0], [x - l / 2, y1, b0], j & 1 ? C(0x7f98a8) : C(0x768f9f), [0, 1, (j - 5.5) * 0.1]); for (const s of [-1, 1]) D.quad([x + s * l / 2, 0, a0], [x + s * l / 2, y0, a0], [x + s * l / 2, y1, b0], [x + s * l / 2, 0, b0], C(0xb7c0c7), [s, 0, 0]); } put(BOX, x, 2.5, z + w / 2, l, 5, 0.3, 0, C(0xb7c0c7)); put(BOX, x, 2.2, z + w / 2 + 0.2, l * 0.6, 4.4, 0.2, 0, C(0x5a6a78)); }
    dehors(c, 'hangar');
  };
  Salles.dehors = dehors; Salles.outils = { instances, fuseau, unir };
}
