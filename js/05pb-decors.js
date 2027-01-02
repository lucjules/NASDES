'use strict';
/* =====================================================================
   5pb. DÉCORS QUI TIENNENT LA PROMESSE DU NOM (docs/DECORS.md)
   Avant : la Rivière sans rivière, les Remparts sans remparts, les Dunes sans dunes ni mer (l'herbe la recouvrait), le Parc Royal
   sans château ; et un grand vide gris au milieu de la Ville de nuit, des Halles, des Docks et de Port-Azur.
   Une fiche par circuit (FICHE) :
     eau      cours d'eau : largeur et points de passage approximatifs ; il est repoussé derrière les protections de la piste
     buttes   collines : [x, z, rayon du sommet, rayon du pied, hauteur]
     vue      rectangles [x0, z0, x1, z1] gardés libres d'arbres (perspective)
     lieu(k)  les objets du lieu, posés avant les villages et les forêts, qui les évitent
     apres(k) ceux qui dépendent des routes du pays
   Branchements : le sol (sol, 05h-tracks3.js), la carte des places libres (masque) et la construction (avant, apres) du paysage
   (05p-paysage.js), les arbres des décors de lieu (vue). Tout est posé sur le vrai sol, derrière les protections.
   ===================================================================== */
const Decors = (() => {
  const K = () => Paysage.kit, STONE = rgb(0xb9ab90), STONE2 = rgb(0xa99b82), SLATE = rgb(0x4c5563), TILE = [rgb(0xb5603a), rgb(0xa6552f), rgb(0xc07045)], WH = rgb(0xf2f4f7), WOOD = rgb(0x6b4b2f);
  const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const nearPit = (s, m) => { const p = CFG.pit; return !!p.K && !p.none && Math.abs(Track.wrapDelta(s, (p.entryS + p.exitS) / 2)) < Math.abs(p.exitS - p.entryS) / 2 + m; };

  /* =================== le cours d'eau =================== */
  const EAU_Y = -1.25;          // niveau de l'eau (le sol plat du pays est à -1,6 autour d'un terrain en relief)
  let R0 = null;
  function river() {
    const d = Track.def, F = FICHE[Track.lieuId], E = F && F.eau; if (!E || !d.terrain) return null;
    if (R0 && R0.def === d && R0.total === Track.total) return R0;
    const C = new THREE.CatmullRomCurve3(E.pts.map(([x, z]) => Versions.pt(x, z)).map(([x, z]) => new THREE.Vector3(x, 0, z))), P = C.getSpacedPoints(Math.round(C.getLength() / 12)).map((p) => [p.x, p.z]), q = {}, w = E.w;
    for (let it = 0; it < 8; it++) {          // derrière les protections : la berge commence après le dégagement
      for (const p of P) { Track.project(p[0], p[1], q); const lim = (q.lat < 0 ? Math.max(-Barriers.outer(q.s), Track.HW + 14) : Math.max(Barriers.inner(q.s), Track.HW + 14)) + w / 2 + 19, a = Math.abs(q.lat); if (a < lim) { const m = (lim - a) * (q.lat < 0 ? -1 : 1); p[0] += q.lx * m; p[1] += q.lz * m; } }
      if (it < 7) for (let k = 1; k + 1 < P.length; k++) { P[k][0] = (P[k - 1][0] + P[k][0] * 2 + P[k + 1][0]) / 4; P[k][1] = (P[k - 1][1] + P[k][1] * 2 + P[k + 1][1]) / 4; }
    }
    return (R0 = { def: d, total: Track.total, P, w });
  }
  function riverDist(R, x, z) {
    let b = 1e9; const P = R.P;
    for (let k = 0; k + 1 < P.length; k++) { const ax = P[k][0], az = P[k][1], dx = P[k + 1][0] - ax, dz = P[k + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), e = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2; if (e < b) b = e; }
    return Math.sqrt(b);
  }
  /* l'eau (lac, rivière, bassin, mer) : petites vagues qui avancent, et le ciel de l'heure qui s'y reflète en vue rasante. Avant : un aplat de peinture bleue */
  function eau(col) {
    const m = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide }); m.userData.grain = true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = Decor.U.uTime;
      sh.vertexShader = 'varying vec3 vEau;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEau = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
      sh.fragmentShader = 'varying vec3 vEau;\nuniform float uTime;\nfloat he( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }\nvec3 ve( vec2 p ) { vec2 i = floor( p ), f = fract( p ), u = f * f * ( 3.0 - 2.0 * f ), d = 6.0 * f * ( 1.0 - f ); float a = he( i ), b = he( i + vec2( 1, 0 ) ), c = he( i + vec2( 0, 1 ) ), e = he( i + vec2( 1, 1 ) ), k = a - b - c + e; return vec3( a + ( b - a ) * u.x + ( c - a ) * u.y + k * u.x * u.y, d.x * ( b - a + k * u.y ), d.y * ( c - a + k * u.x ) ); }\n' + sh.fragmentShader
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 vw = cameraPosition - vEau; float de = length( vw ), pr = 1.0 / ( 1.0 + de * de * 0.0006 );
vec3 w1 = ve( vEau.xz * vec2( 0.9, 0.55 ) + vec2( uTime * 0.5, uTime * 0.22 ) ), w2 = ve( vEau.zx * vec2( 2.1, 1.5 ) + vec2( - uTime * 0.6, uTime * 0.45 ) ), w3 = ve( vEau.xz * 0.06 + uTime * 0.02 );
vec3 nE = normalize( vec3( - ( w1.y * 0.16 + w2.z * 0.13 ) * pr, 1.0, - ( w1.z * 0.13 + w2.y * 0.15 ) * pr ) ); normal = normalize( ( viewMatrix * vec4( nE, 0.0 ) ).xyz );
float rz = pow( 1.0 - clamp( dot( vw / de, nE ), 0.0, 1.0 ), 4.0 );`)
        .replace('#include <opaque_fragment>', `outgoingLight *= 0.72 + 0.3 * w3.x + 0.22 * ( w1.x - 0.5 ) * pr;
#ifdef USE_FOG
outgoingLight = mix( outgoingLight, fogColor * ( 0.9 + 0.35 * ( w2.x - 0.5 ) * pr ), 0.08 + 0.62 * rz );
#endif
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'eau'; return m;
  }
  /* lac de l'infield : rive irrégulière, bord de vase, roseaux (avant : une ellipse bleu ciel posée dans l'herbe) */
  function lac(parent, level) {
    const lr = clamp(Track.R1 * 0.3, 22, 60), n = level >= 2 ? 72 : 36, ray = (a, k) => k + 0.07 * Math.sin(a * 3 + 1.3) + 0.045 * Math.sin(a * 5 + 4) + 0.025 * Math.sin(a * 11), disc = (k, d) => { const p = [0, 0, 0], ix = []; for (let q = 0; q < n; q++) { const a = q * TAU / n, r = ray(a, k); p.push(Math.cos(a) * (2.3 * lr * r + d), 0, Math.sin(a) * (lr * r + d)); ix.push(0, 1 + (q + 1) % n, 1 + q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const vase = new THREE.Mesh(disc(0.9, 1.7), new THREE.MeshLambertMaterial({ color: 0x6b6040 })), m = new THREE.Mesh(disc(0.9, 0), eau(0x2c6a80)); vase.position.y = -0.33; m.position.y = -0.29; parent.add(vase); parent.add(m);
    if (level < 1) return; const pj = {}; for (let q = 0, N = [0, 40, 110, 200][level]; q < N; q++) { const a = (q + hash2(q, 3) * 0.8) / N * TAU; if (Math.sin(a * 4 + 0.8) + 0.5 * Math.sin(a * 9) < 0.05) continue; const r = ray(a, 0.9), d = 0.4 + hash2(q, 5) * 1.8, x = Math.cos(a) * (2.3 * lr * r + d), z = Math.sin(a) * (lr * r + d); Track.project(x, z, pj); if (Math.abs(pj.lat) < Track.infLat + 4) continue; Arbres.add(x, z, 14, 1.3 + hash2(q, 7) * 0.9, [1, 1, 1]); }
  }
  function water(R, parent) {
    const pos = [], idx = [], P = R.P, W = R.w / 2 + 5;
    for (let k = 0; k < P.length; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; pos.push(P[k][0] + nx * W, EAU_Y, P[k][1] + nz * W, P[k][0] - nx * W, EAU_Y, P[k][1] - nz * W); if (k) idx.push(k * 2 - 2, k * 2, k * 2 - 1, k * 2 - 1, k * 2, k * 2 + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, eau(0x35708a)); m.userData.noLift = true; parent.add(m);
  }

  /* =================== le sol : appelé pour chaque sommet du terrain (05h-tracks3.js) =================== */
  /* place écrite pour le circuit d'origine → ici (05se-versions.js) ; gardée, car lue à chaque point du sol */
  const PTS = new Map(); let ptsDe = null; const lieuxPt = (x, z) => { if (!Track.def.rev) return [x, z]; if (ptsDe !== Track.def) { ptsDe = Track.def; PTS.clear(); } const k = x + ',' + z; let p = PTS.get(k); if (!p) PTS.set(k, p = Versions.pt(x, z)); return p; };
  let shore = null;
  function sol(h, x, z, pj) {
    const d = Track.def, F = FICHE[Track.lieuId], al = Math.abs(pj.lat);
    if (F && F.buttes) { const c = smooth01((al - (Track.HW + 16) - Barriers.depth(pj.s, pj.lat)) / 45); if (c > 0) for (const [b0, b1, r0, r1, bh] of F.buttes) { const [bx, bz] = lieuxPt(b0, b1); const w = 1 - smooth01((Math.hypot(x - bx, z - bz) - r0) / (r1 - r0)); if (w > 0) h += (bh - h) * w * c; } }
    const R = river(); if (R) { const k = 1 - smooth01((riverDist(R, x, z) - R.w / 2 + 2) / 20); if (k > 0) h += (-4.5 - h) * k; }
    if (d.theme === 'sea') {          // la mer reste visible : avant, le terrain en relief la recouvrait
      if (!shore || shore.def !== d || shore.total !== Track.total) { const f = Track.frame(0, {}); shore = { def: d, total: Track.total, x: f.x, z: f.z, lx: f.lx, lz: f.lz, d: shoreDist(f, 70) }; }
      const e = -((x - shore.x) * shore.lx + (z - shore.z) * shore.lz) - shore.d; if (e > -8) h += (-4 - h) * smooth01((e + 8) / 24);
    }
    return h;
  }
  /* un arbre posé ici aurait-il les pieds dans la rivière ? (avant : 164 sapins et feuillus au milieu de l'eau du Circuit de la Rivière) */
  const noye = () => { const R = river(); return R && ((x, z) => riverDist(R, x, z) < R.w / 2 + 6); };
  /* cases interdites au pays : l'eau et ses berges, le bassin du port, la mer de Port-Azur */
  function masque(cx, cz) {
    const d = Track.def, R = river();
    if (R) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of R.P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const m = R.w / 2 + 12; return (x, z) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m && riverDist(R, x, z) < m; }
    if (d.theme === 'port') { const f = Track.frame(0, {}), D = shoreDist(f, 60) - 34; return (x, z) => -((x - f.x) * f.lx + (z - f.z) * f.lz) > D; }
    if (d.theme === 'riviera') return (x, z) => seaDist(x, z) > Feat4.sea.d0 - 14;
    return null;
  }
  /* places gardées libres d'arbres : entre la piste et l'eau, et les perspectives */
  function vue(x, z) {
    const F = FICHE[Track.lieuId]; if (!F) return false;
    if (F.vue) for (const [a0, b, c0, e] of F.vue) { const p = lieuxPt(a0, b), q = lieuxPt(c0, e); if (x > Math.min(p[0], q[0]) && x < Math.max(p[0], q[0]) && z > p[1] && z < q[1]) return true; }
    const R = F.eau && river(); return !!R && riverDist(R, x, z) < R.w / 2 + 80;
  }

  /* =================== pièces communes =================== */
  const box = (k, x, y, z, sx, sy, sz, r, col) => K().put(k.B, K().unit().box, x, y, z, sx, sy, sz, r, col);
  const part = (k, g, x, y, z, sx, sy, sz, r, col) => K().put(k.B, K().unit()[g], x, y, z, sx, sy, sz, r, col);
  /* couronne de merlons sur un cylindre ou un carré */
  const crown = (k, x, y, z, r, n, col) => { for (let q = 0; q < n; q++) { const a = q * TAU / n; box(k, x + Math.sin(a) * r, y, z + Math.cos(a) * r, Math.max(0.9, r * 2.2 / n * 1.6), 1.3, 0.6, a, col); } };
  function tower(k, x, z, y, r, H, roof) { part(k, 'cyl', x, y - 4, z, r * 2, H + 3.8, r * 2, 0, STONE); part(k, 'cyl', x, y + H - 1.6, z, r * 2 + 0.9, 1.6, r * 2 + 0.9, 0, STONE2); if (roof) part(k, 'cone', x, y + H, z, r * 2 + 1.6, r * 2.4, r * 2 + 1.6, 0, TILE[1]); else if (k.LV >= 1) crown(k, x, y + H, z, r + 0.2, 8, STONE); }
  /* mur d'enceinte crénelé entre deux points, posé au sol */
  function wall(k, a, b, H, y0, y1) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), r = Math.atan2(dx, dz), y = Math.max(y0, y1), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    box(k, x, y - 5, z, 2.4, H + 5, L + 0.3, r, STONE); box(k, x, y + H - 1.2, z, 2.9, 0.35, L + 0.2, r, STONE2);
    if (k.LV >= 1) { const n = Math.max(1, Math.round(L / 2.6)); for (let q = 0; q < n; q++) { const t = (q + 0.5) / n; for (const e of k.LV >= 2 ? [-0.9, 0.9] : [0.9]) box(k, a[0] + dx * t + Math.cos(r) * e, y + H, a[1] + dz * t - Math.sin(r) * e, 0.6, 1.2, 1.5, r, STONE); } }
    if (k.LV >= 2) for (const e of [-1.24, 1.24]) box(k, x + Math.cos(r) * e, y + H * 0.45, z - Math.sin(r) * e, 0.06, 1.5, 0.35, r, rgb(0x3a352c));          // archère
  }
  /* rempart le long de la piste, côté intérieur (side 1) ou extérieur (-1), à `off` mètres derrière la protection */
  function rempart(k, s0, s1, side, off, H) {
    const f = {}, n = Math.max(1, Math.round((s1 - s0) / 9)), at = (s) => { Track.frame(s, f); const lat = side > 0 ? Barriers.inner(s) + off : Barriers.outer(s) - off; return [f.x + f.lx * lat, f.z + f.lz * lat]; };
    let a = null, ya = 0;
    for (let q = 0; q <= n; q++) { const s = s0 + (s1 - s0) * q / n, b = at(s), pj = Track.project(b[0], b[1], {}), ok = !(side > 0 && nearPit(s, 60)) && Math.abs(pj.lat) > Track.HW + 5 && k.libre(b[0], b[1]), yb = Paysage.groundY(b[0], b[1]);
      if (ok) { k.claim(b[0], b[1], 8, 6); if (a) wall(k, a, b, H, ya, yb); if (q % 6 === 0) tower(k, b[0], b[1], yb, 3.6, H + 4, q % 12 === 0); }
      a = ok ? b : null; ya = yb; }
  }
  /* porte de ville au-dessus de la piste : deux tours derrière les protections, passage à plus de 8 m de haut */
  function gate(k, s) {
    const f = Track.frame(s, {}), y = Track.elevAt(Track.wrap(s)), r = Math.atan2(f.lx, f.lz), li = Barriers.inner(s) + 4.4, lo = Barriers.outer(s) - 4.4, at = (l) => [f.x + f.lx * l, f.z + f.lz * l];
    for (const l of [li, lo]) { const p = at(l); box(k, p[0], y - 4, p[1], 7, 21, 7, r, STONE); box(k, p[0], y + 16.6, p[1], 7.8, 0.7, 7.8, r, STONE2); if (k.LV >= 1) for (const [u, v] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) box(k, p[0] + Math.cos(r) * u * 3.3 + f.lx * v * 3.3, y + 17.3, p[1] - Math.sin(r) * u * 3.3 + f.lz * v * 3.3, 1.3, 1.3, 1.3, r, STONE); k.claim(p[0], p[1], 8, 6); }
    const m = at((li + lo) / 2), L = li - lo - 6; box(k, m[0], y + 8.2, m[1], 4.6, 5, L, r, STONE); box(k, m[0], y + 13.2, m[1], 5.2, 0.4, L, r, STONE2);
    if (k.LV >= 1) for (let q = 0, n = Math.round(L / 2.6); q < n; q++) { const p = at((li + lo) / 2 + ((q + 0.5) / n - 0.5) * L); for (const e of [-2.2, 2.2]) box(k, p[0] + Math.cos(r) * e, y + 13.6, p[1] - Math.sin(r) * e, 0.6, 1.2, 1.4, r, STONE); }
    for (const e of [-1, 1]) { const p = at(e * (L / 2 - 2.2) + (li + lo) / 2); for (const q of [-2.36, 2.36]) box(k, p[0] + Math.cos(r) * q, y + 8.8, p[1] - Math.sin(r) * q, 0.08, 3.6, 1.8, r, e > 0 ? rgb(0xb3212f) : rgb(0xd9a62e)); }          // bannières
  }
  /* vieille ville : maisons serrées autour d'une église, ruelles, enceinte (sauf si walls est donné : simple village) */
  function oldTown(k, x, z, rings, walls) {
    const { house } = K(), R = K().R, W = walls || [0xe8d8b8, 0xdcc49c, 0xe4cfae, 0xcfb48c, 0xeee2c8].map(rgb), RT = rings * 17 + 16, P = []; let n = 0;
    for (let t = 0; t < rings * rings * 90; t++) {          // maisons serrées sans ordre, le long de ruelles qui tournent autour de l'église
      const a = R() * TAU, rr = 22 + Math.sqrt(R()) * (RT - 22), px = x + Math.sin(a) * rr, pz = z + Math.cos(a) * rr, st = Math.abs((((a + rr * 0.004) / (TAU / 5)) % 1) - 0.5) * TAU / 5 * rr;
      if (st < 5 || !k.libre(px, pz, 10) || P.some((p) => (p[0] - px) ** 2 + (p[1] - pz) ** 2 < 104)) continue; P.push([px, pz]);
      if (house(k.B, px, pz, a + (R() < 0.75 ? Math.PI / 2 : 0) + (R() - 0.5) * 0.35, 7.5 + R() * 2, 8 + R() * 3, 5.5 + R() * 5, W[(R() * W.length) | 0], TILE[(R() * 3) | 0], { slope: 0.4, chim: k.LV >= 2 && R() < 0.4, win: k.LV >= 1 && (k.LV >= 2 || rr > RT - 24) })) n++; }
    { const N = Math.round(TAU * (RT + 9) / 11), at = (q) => { const a = q * TAU / N; return [x + Math.sin(a) * (RT + 9), z + Math.cos(a) * (RT + 9)]; };          // l'enceinte de la vieille ville
      if (!walls) for (let q = 0; q < N; q++) { const a = at(q), b = at(q + 1), ya = Paysage.groundY(a[0], a[1]), yb = Paysage.groundY(b[0], b[1]); if (!k.libre(a[0], a[1], 8) || !k.libre(b[0], b[1], 8)) continue; wall(k, a, b, 7, ya, yb); if (q % 8 === 0) tower(k, a[0], a[1], ya, 3.4, 11, true); } }
    for (let a = -RT - 14; a <= RT + 14; a += 8) for (let b = -RT - 14; b <= RT + 14; b += 8) if (Math.hypot(a, b) < RT + 14) k.claim(x + a, z + b, 4, 3);
    const y = Paysage.groundY(x, z); box(k, x, y - 2, z, 13, 14, 26, 0.4, STONE); part(k, 'roof', x, y + 12, z, 14, 7, 27, 0.4, (a, b, c, nx, ny) => (Math.abs(ny) < 0.2 ? STONE : TILE[1])); const t = K().loc(x, z, 0.4, 0, -16); box(k, t[0], y - 2, t[1], 7, 34, 7, 0.4, STONE2); part(k, 'pyr', t[0], y + 32, t[1], 7.6, 13, 7.6, 0.4, SLATE);
    return n;
  }
  /* rangées de fenêtres sur une façade : n travées, fl étages */
  function windows(k, x, z, r, w, y, n, fl, dz, fh) { for (let a = 0; a < n; a++) for (let f = 0; f < fl; f++) { const p = K().loc(x, z, r, (a + 0.5) * w / n - w / 2, dz); box(k, p[0], y + 1.2 + f * fh, p[1], 1.3, 2.1, 0.12, r, rgb(0x35424f)); } }

  /* =================== les quartiers : villes et ports =================== */
  let TEX = null;
  function facadeTex() {          // 4 travées × 4 étages : la façade (clair, teinté par immeuble) et les fenêtres allumées
    if (TEX) return TEX; const mk = (fn) => { const c = document.createElement('canvas'); c.width = c.height = 256; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return srgbTex(t); };
    const lit = (a, b) => hash2(a * 3 + 1, b * 5 + 2) < 0.42, day = mk((g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { g.fillStyle = '#d4d4d4'; g.fillRect(a * 64 + 12, b * 64 + 12, 40, 44); g.fillStyle = '#33404e'; g.fillRect(a * 64 + 16, b * 64 + 14, 32, 38); g.fillStyle = '#4d5d6e'; g.fillRect(a * 64 + 16, b * 64 + 14, 32, 10); g.fillStyle = '#e8e8e8'; g.fillRect(a * 64 + 31, b * 64 + 14, 2, 38); } });
    const night = mk((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (lit(a, b)) { g.fillStyle = ['#ffd890', '#ffe9bd', '#bcd9ff'][(a + b * 2) % 3]; g.fillRect(a * 64 + 16, b * 64 + 14, 32, 38); } });
    return (TEX = { day, night });
  }
  function quartiers(k, kind) {
    const R = K().R, f = Track.frame(0, {}), ux = Math.sin(f.th), uz = Math.cos(f.th), vx = -uz, vz = ux, rot = Math.atan2(ux, uz), LV = k.LV, tiles = new Map(), CONT = [], G = k.G;
    const S = kind === 'midi' ? [21, 21, 4] : kind === 'port' ? [46, 40, 14] : [27, 23, 11];          // lot le long de u, de v, et rue tous les deux lots
    const reach = [140, 220, 330, 420][LV] * (kind === 'midi' ? 0.85 : 1), ext = Math.max(G.nx, G.nz) * G.C / 2, mx = G.x0 + G.nx * G.C / 2, mz = G.z0 + G.nz * G.C / 2;
    const WALLS = { ville: [0x59616e, 0x6f675f, 0x4d5664, 0x80868e, 0x6a5348, 0x3f4a5a], halles: [0xc9b7a0, 0xb8664a, 0xd8cfc0, 0x9aa0a8, 0xe2d3b5, 0x8e6e5a], port: [0x9aa3ad, 0x8a929c, 0xb09a7c, 0x7f8f9c], midi: [0xf3e6cf, 0xe8c9a0, 0xf2d4c2, 0xf5efe3, 0xe9b98f, 0xf0dcb4] }[kind].map(rgb);
    const bldg = (x, z, w, d, h, col) => {          // immeuble : 4 façades et le toit, 10 triangles
      const key = Math.floor(x / 400) + ',' + Math.floor(z / 400); let T = tiles.get(key); if (!T) tiles.set(key, T = { p: [], n: [], u: [], c: [] }); const y0 = Paysage.groundY(x, z) - 1, y1 = y0 + 1 + h, C = K().loc;
      const face = (a, b, len, nx, nz) => { const U = Math.max(1, Math.round(len / 3.2)) / 4, V = Math.max(1, Math.round(h / 3.3)) / 4; for (const [q, yy, u, v] of [[a, y0, 0, 0], [b, y0, U, 0], [b, y1, U, V], [a, y0, 0, 0], [b, y1, U, V], [a, y1, 0, V]]) { T.p.push(q[0], yy, q[1]); T.n.push(nx, 0, nz); T.u.push(u, v); T.c.push(lin(col[0]), lin(col[1]), lin(col[2])); } };
      const a = C(x, z, rot, -w / 2, -d / 2), b = C(x, z, rot, w / 2, -d / 2), c = C(x, z, rot, w / 2, d / 2), e = C(x, z, rot, -w / 2, d / 2), cs = Math.cos(rot), sn = Math.sin(rot);
      face(b, a, w, -sn, -cs); face(c, b, d, cs, -sn); face(e, c, w, sn, cs); face(a, e, d, -cs, sn);
      for (const q of [a, e, c, a, c, b]) { T.p.push(q[0], y1, q[1]); T.n.push(0, 1, 0); T.u.push(0.005, 0.005); T.c.push(lin(col[0] * 0.62), lin(col[1] * 0.62), lin(col[2] * 0.62)); }
    };
    const flat = (x, z, w, d, y, col) => { const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => { const p = K().loc(x, z, rot, a, b); return [p[0], Paysage.groundY(p[0], p[1]) + y, p[1]]; }); k.F.quad(c[0], c[1], c[2], c[3], col, [0, 1, 0]); };
    const pos = (n, s) => n * s + Math.floor(n / 2) * S[2], nU = Math.ceil(ext / (S[0] + S[2] / 2)), nV = Math.ceil(ext / (S[1] + S[2] / 2)); let made = 0;
    for (let i = -nU; i < nU; i++) for (let j = -nV; j < nV; j++) {
      const pu = pos(i, S[0]), pv = pos(j, S[1]), x = mx + ux * pu + vx * pv, z = mz + uz * pu + vz * pv, c = k.at(x, z); if (c < 0) continue; const m = G.marg[c]; if (m > reach || m < 8) continue; if (m > reach * 0.6 && R() < (m / reach - 0.6) * 1.6) continue;
      let ok = true; for (const [a, b] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [0, -1], [1, 0], [-1, 0]]) if (!k.free(x + ux * a * S[0] / 2 + vx * b * S[1] / 2, z + uz * a * S[0] / 2 + vz * b * S[1] / 2, 8)) { ok = false; break; } if (!ok) continue;
      const t = R(), col = WALLS[(R() * WALLS.length) | 0], d = S[0] - 2.5, w = S[1] - 2.5; made++;
      if (kind === 'midi') { if (t < 0.82) K().house(k.B, x, z, rot + (R() < 0.5 ? 0 : Math.PI / 2) + (R() - 0.5) * 0.3, 9 + R() * 3, 10 + R() * 4, 4.5 + ((R() * 3) | 0) * 2.8, col, TILE[(R() * 3) | 0], { slope: 0.34, rh: 2.2, win: LV >= 2 ? undefined : false }); else for (let q = 0; q < 2; q++) { const px = x + (R() - 0.5) * 14, pz = z + (R() - 0.5) * 14, h = 8 + R() * 5; Arbres.add(px, pz, 8, h * 1.2, Arbres.tint(8, rgb(0x3f6a34)), Paysage.groundY(px, pz) - 0.15); } continue; }          // pins parasols
      if (kind === 'port') {
        flat(x, z, w + 2, d + 2, 0.1, t < 0.5 ? rgb(0x6d7278) : rgb(0x7a7f85));
        if (t < 0.5) { const rows = Math.floor(w / 9); for (let a = 0; a < rows; a++) for (let b = 0; b < 3; b++) { const hh = 1 + ((R() * 4.4) | 0); for (let q = 0; q < 2; q++) for (let h = 0; h < Math.max(1, hh - (q && R() < 0.5 ? 1 : 0)); h++) { const p = K().loc(x, z, rot, -w / 2 + 3 + a * 9 + q * 2.6, -d / 2 + 7 + b * 13.4); CONT.push(p[0], Paysage.groundY(p[0], p[1]) + 1.38 + h * 2.6, p[1]); } } }          // parc à conteneurs
        else if (t < 0.78) { const p = Paysage.groundY(x, z), h = 9 + R() * 4; box(k, x, p - 1, z, w - 2, h + 1, d - 2, rot, col); part(k, 'roof', x, p + h, z, w - 1, 3.2, d - 1, rot, (a, b, e, nx, ny) => (Math.abs(ny) < 0.2 ? col : rgb(0x5f6a76))); if (LV >= 1) for (let q = -2; q <= 2; q++) for (const e of [-1, 1]) { const a = K().loc(x, z, rot, e * (w / 2 - 0.95), q * d / 5.6); box(k, a[0], p, a[1], 0.14, 4.6, 4, rot, rgb(0x3f4a56)); } }          // entrepôt à quais
        else if (t < 0.92) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = K().loc(x, z, rot, a * w / 4, b * d / 4), y = Paysage.groundY(p[0], p[1]); part(k, 'cyl', p[0], y - 0.5, p[1], 14, 11, 14, 0, a * b > 0 ? WH : rgb(0xd9dde2)); part(k, 'cyl', p[0], y + 8.6, p[1], 14.1, 1, 14.1, 0, rgb(0x2f6fd6)); }          // cuves
        else for (let a = 0; a < 4; a++) { const p = K().loc(x, z, rot, -w / 2 + 5 + a * 8.4, 0), y = Paysage.groundY(p[0], p[1]); box(k, p[0], y + 1.1, p[1], 2.6, 2.8, 13, rot, WH); const q = K().loc(p[0], p[1], rot, 0, 8.2); box(k, q[0], y + 0.5, q[1], 2.5, 2.9, 2.6, rot, TILE[a % 3]); }          // camions
        continue; }
      flat(x, z, w + 1.5, d + 1.5, 0.12, kind === 'ville' ? rgb(0x868b92) : rgb(0xb4ada2));
      if (t < 0.09) { flat(x, z, w - 2, d - 2, 0.2, rgb(0x4f8a45)); for (let q = 0; q < 5; q++) k.treeAt(x + (R() - 0.5) * (w - 6), z + (R() - 0.5) * (d - 6), q & 1, 0.75); continue; }          // square
      if (t < 0.13 && kind === 'ville') { flat(x, z, w - 1, d - 1, 0.2, rgb(0x3d4147)); for (let q = 0; q < 14; q++) { const p = K().loc(x, z, rot, -w / 2 + 3 + (q % 7) * 2.9, q < 7 ? -5 : 5); box(k, p[0], Paysage.groundY(p[0], p[1]) + 0.4, p[1], 1.8, 1.1, 4.2, rot, [WH, rgb(0xd62839), rgb(0x1d6fd8), rgb(0x2a2f3a)][(R() * 4) | 0]); } continue; }          // parc de stationnement
      const tall = kind === 'ville' && m > 45 && R() < 0.16, h = tall ? 62 + R() * 55 : kind === 'ville' ? 14 + R() * 30 : 13 + R() * 12, sh = tall ? 0.72 : 1;
      bldg(x, z, w * sh, d * sh, h, col); if (tall) { bldg(x, z, w * 0.98, d * 0.98, 12, col); box(k, x, Paysage.groundY(x, z) + h, z, 0.4, 12, 0.4, 0, rgb(0x9aa3b2)); } else if (LV >= 2) box(k, x + (R() - 0.5) * 6, Paysage.groundY(x, z) + h, z + (R() - 0.5) * 6, 4, 2.4, 3, rot, rgb(0x5d636b));
      if (kind === 'halles' && LV >= 1) part(k, 'pyr', x, Paysage.groundY(x, z) + h, z, w + 0.5, 3.6, d + 0.5, rot, R() < 0.6 ? SLATE : TILE[1]);
    }
    if (tiles.size) { const X = facadeTex(), mat = new THREE.MeshLambertMaterial({ map: X.day, vertexColors: true, emissive: 0xffffff, emissiveMap: X.night, emissiveIntensity: kind === 'ville' ? 0.8 : 0.1 });
      for (const T of tiles.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(T.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(T.c, 3)); const m = new THREE.Mesh(g, mat); m.userData.noLift = true; k.out.add(m); } }
    if (CONT.length) { const n = CONT.length / 3, m = new THREE.InstancedMesh(new THREE.BoxGeometry(2.45, 2.56, 12.2), new THREE.MeshLambertMaterial({ color: 0xffffff }), n), M = new THREE.Matrix4(), C = new THREE.Color(), PAL = [0xc0392b, 0x2471a3, 0x1e8449, 0xd68910, 0x7d3c98, 0x5d6d7e, 0xe67e22, 0x17a589, 0xe5e7ea];
      for (let q = 0; q < n; q++) { M.makeRotationY(rot); M.setPosition(CONT[q * 3], CONT[q * 3 + 1], CONT[q * 3 + 2]); m.setMatrixAt(q, M); m.setColorAt(q, C.setHex(PAL[(hash2(q >> 1, 9) * PAL.length) | 0])); } m.computeBoundingSphere(); m.userData.noLift = true; k.out.add(m); }
    k.info.lots = made;
  }

  /* =================== les fiches =================== */
  const FICHE = {
    /* Circuit de la Rivière : elle longe la piste sur tout l'ouest, avec ponts, péniches, moulin à eau et peupliers ; belvédère au sommet */
    riviere: { eau: { w: 42, pts: [[-300, 1700], [-420, 1150], [-560, 760], [-640, 500], [-745, 330], [-810, 110], [-770, -70], [-700, -230], [-560, -350], [-440, -470], [-300, -470], [-130, -390], [10, -340], [130, -400], [210, -600], [170, -950], [260, -1600]] },
      lieu(k) {
        const R = river(), P = R.P, q = {}, L = P.map((p) => { Track.project(p[0], p[1], q); return Math.abs(q.lat); }), tg = (i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
        const near = P.map((p, i) => i).filter((i) => L[i] < 170), i0 = near[0], i1 = near[near.length - 1];
        for (const i of [i0 - 4, i1 + 5]) {          // ponts de pierre, avec leur route
          const [tx, tz] = tg(i), p = P[i], r = Math.atan2(-tz, tx), W = R.w + 26, at = (a) => [p[0] - tz * a, p[1] + tx * a], n = 4;
          box(k, p[0], 2.2, p[1], 8, 1.2, W, r, STONE); for (const e of [-3.8, 3.8]) box(k, p[0] + Math.cos(r) * e, 3.4, p[1] - Math.sin(r) * e, 0.4, 1, W, r, STONE2);
          for (let a = 0; a <= n; a++) { const c = at((a / n - 0.5) * (W - 6)); box(k, c[0], -5, c[1], 9, 7.3, 2.6, r, STONE2); }
          for (const sd of [-1, 1]) { const pts = [0, 14, 40, 70, 100, 130].map((a) => at(sd * (W / 2 + a))); for (let a = 0; a < 2; a++) { const c = at(sd * (W / 2 + 4 + a * 8)); box(k, c[0], -4, c[1], 7.5, 7.3 - a * 1.6, 9, r, rgb(0x6f7a58)); } k.roads.push({ pts: pts.slice(1), w: 6 }); for (const c of pts) k.claim(c[0], c[1], 6, 4); }
        }
        for (let i = 2; i < P.length - 2; i++) { const [tx, tz] = tg(i), nx = -tz, nz = tx; for (const sd of [-1, 1]) { const x = P[i][0] + nx * sd * (R.w / 2 + 14), z = P[i][1] + nz * sd * (R.w / 2 + 14); Track.project(x, z, q); const loin = Math.abs(q.lat) > L[i]; if (!loin && L[i] < 170) { for (let a = 14; a < 60; a += 7) k.claim(P[i][0] + nx * sd * (R.w / 2 + a), P[i][1] + nz * sd * (R.w / 2 + a), 5, 7); continue; } if ((i + (sd > 0)) % 2 === 0) k.treeAt(x, z, i % 6 < 4 ? 3 : 0, 0.95); } }          // peupliers sur l'autre rive, vue dégagée côté piste
        const HULL = [rgb(0x1f2a3a), rgb(0x7a2a22), rgb(0x24503a)];
        for (let a = 0; a < [3, 5, 8, 10][k.LV]; a++) { const i = near[Math.floor((a + 0.5) / [3, 5, 8, 10][k.LV] * near.length)], [tx, tz] = tg(i), sd = a & 1 ? 5 : -5, x = P[i][0] - tz * sd, z = P[i][1] + tx * sd, r = Math.atan2(tx, tz);
          if (a % 3) { box(k, x, EAU_Y - 0.4, z, 5, 1.9, 30, r, HULL[a % 3]); box(k, x, EAU_Y + 1.5, z, 4.4, 0.5, 20, r, rgb(0x8a7a5a)); const c = K().loc(x, z, r, 0, -11); box(k, c[0], EAU_Y + 1.5, c[1], 4, 2.6, 5, r, WH); }          // péniche
          else { box(k, x, EAU_Y - 0.2, z, 2.4, 1.1, 8, r, WH); part(k, 'cyl', x, EAU_Y, z, 0.16, 10, 0.16, 0, rgb(0xd8dde4)); part(k, 'pyr', x, EAU_Y + 1.6, z, 0.12, 8, 4.4, r, rgb(0xf6f1e4)); } }          // voilier
        { const i = near[Math.floor(near.length * 0.4)], [tx, tz] = tg(i), pr = Track.project(P[i][0], P[i][1], {}), sd = ((-tz) * pr.lx + tx * pr.lz) * (pr.lat < 0 ? -1 : 1) > 0 ? 1 : -1, x = P[i][0] - tz * sd * (R.w / 2 + 13), z = P[i][1] + tx * sd * (R.w / 2 + 13), r = Math.atan2(tx, tz);          // moulin à eau sur l'autre rive
          K().house(k.B, x, z, r, 12, 20, 9, rgb(0xd9cdb4), TILE[1], { slope: 1, chim: true }); k.claim(x, z, 16, 6); const w = new THREE.TorusGeometry(4.2, 0.45, 6, 20), M = new THREE.Matrix4().makeRotationY(r + Math.PI / 2); const c = [x + tz * sd * 7.4, z - tx * sd * 7.4]; M.setPosition(c[0], 1.6, c[1]); k.B.addGeo(w, M, () => WOOD, 0); for (let a = 0; a < 6; a++) { M.makeRotationFromEuler(new THREE.Euler(a * Math.PI / 6, r, 0, 'YXZ')); M.scale(new THREE.Vector3(1.7, 8.8, 0.3)); M.setPosition(c[0], 1.6, c[1]); k.B.addGeo(new THREE.BoxGeometry(1, 1, 1), M, () => WOOD, 0); } }
        belvedere(k, 12, 0.5, 26);
      } },
    /* Circuit des Remparts : murailles le long de la piste, deux portes au-dessus, vieille ville sur sa butte, citadelle au sommet */
    remparts: { buttes: [[-60, 110, 60, 225, 25], [305, -195, 34, 96, 44]],
      lieu(k) {
        const d = Track.def, S = Versions.S, bout = (a, b) => [a, b].sort((p, q) => p - q);
        gate(k, S(2, 0.45)); gate(k, S(20, 0.4)); rempart(k, ...bout(S(18, 0.1), S(25, 0.9)), 1, 9, 9); rempart(k, ...bout(S(2, 0.05), S(2, 0.95)), 1, 9, 9);
        const [vx, vz] = lieuxPt(-60, 110); oldTown(k, vx, vz, [3, 4, 6, 7][k.LV]);
        for (let a = -330; a <= 330; a += 8) for (let b = -230; b <= 230; b += 8) if (a * a / 1.9 + b * b < 52000) k.claim(vx + a, vz + b, 4, 7);          // prés autour de la ville : on la voit depuis la piste
        const [cx, cz] = lieuxPt(...this.buttes[1]), y = Paysage.groundY(cx, cz), c = [[-27, -27], [27, -27], [27, 27], [-27, 27]].map(([a, b]) => K().loc(cx, cz, 0.35, a, b));          // la citadelle
        for (let q = 0; q < 4; q++) { const a = c[q], b = c[(q + 1) % 4], n = 5; for (let t = 0; t < n; t++) wall(k, [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n], [a[0] + (b[0] - a[0]) * (t + 1) / n, a[1] + (b[1] - a[1]) * (t + 1) / n], 11, y - 2, y - 2); tower(k, a[0], a[1], y - 6, 6, 24, true); }
        box(k, cx, y - 3, cz, 19, 37, 19, 0.35, STONE); box(k, cx, y + 33, cz, 21, 1, 21, 0.35, STONE2); for (let q = -4; q <= 4; q++) for (const [a, b] of [[q * 2.4, -10], [q * 2.4, 10], [-10, q * 2.4], [10, q * 2.4]]) { const p = K().loc(cx, cz, 0.35, a, b); box(k, p[0], y + 34, p[1], 1.4, 1.5, 1.4, 0.35, STONE); }
        for (let q = 0; q < 4; q++) windows(k, cx, cz, 0.35 + q * Math.PI / 2, 17, y + 8, 3, 3, 9.55, 7); part(k, 'cyl', cx, y + 34, cz, 0.3, 14, 0.3, 0, WH); box(k, cx + 3, y + 44, cz, 6, 3.4, 0.1, 0, rgb(0xb3212f)); k.claim(cx, cz, 46, 6);
      } },
    /* Circuit des Dunes : le sable monte dans le terrain (pal.dunes), la mer se voit (sol) ; phare, ganivelles, cabanes de plage */
    dunes: { lieu(k) {
      const f = Track.frame(0, {}), D = shoreDist(f, 70), ux = Math.sin(f.th), uz = Math.cos(f.th), at = (u, o) => [f.x + ux * u - f.lx * (D + o), f.z + uz * u - f.lz * (D + o)], r = Math.atan2(f.lx, f.lz), R = K().R;
      const p = at(230, 6); part(k, 'cyl', p[0], -1, p[1], 13, 3.5, 13, 0, STONE); part(k, 'tow', p[0], 2, p[1], 6.4, 30, 6.4, 0, (x, y) => (((y - 2) / 7.5 | 0) & 1 ? rgb(0xd62839) : WH)); part(k, 'cyl', p[0], 32, p[1], 8, 0.8, 8, 0, rgb(0x2b2f36)); part(k, 'cyl', p[0], 32.8, p[1], 4.6, 4, 4.6, 0, rgb(0xfff2b0)); part(k, 'cone', p[0], 36.8, p[1], 5.8, 3, 5.8, 0, rgb(0xd62839));          // phare
      for (let q = 0; q < [6, 12, 20, 28][k.LV]; q++) { const a = at(-200 + q * 5.2, 9), c = [rgb(0x2f6fd6), rgb(0xd62839), rgb(0x1f8a4a), rgb(0xf2b134)][q % 4]; box(k, a[0], -0.3, a[1], 2.6, 2.7, 2.6, r, q & 1 ? WH : c); part(k, 'pyr', a[0], 2.4, a[1], 3.1, 1.2, 3.1, r, c); }          // cabanes
      const PK = rgb(0x9a8464), g = {}; for (let s = 0, n = 0; s < Track.total; s += k.LV >= 2 ? 1.6 : 5) { if (Math.sin(s * 0.013) < 0.15) continue; Track.frame(s, g); for (const sd of [1, -1]) { const lat = sd > 0 ? Barriers.inner(s) + 7 : Barriers.outer(s) - 7, x = g.x + g.lx * lat, z = g.z + g.lz * lat; if ((sd > 0 && nearPit(s, 50)) || !k.libre(x, z, 0)) continue; const y = Paysage.groundY(x, z); box(k, x, y - 0.2, z, 0.09, 1.35 + (n % 3) * 0.1, 0.12, 0, PK); if (n++ % 2 === 0) box(k, x, y + 0.75, z, 0.05, 0.08, 3.4, g.th, PK); } } void R; } },          // ganivelles qui retiennent le sable
    /* Circuit des Cyprès : ses arbres sont des cyprès (05e-content.js), routes bordées, et un village perché */
    cypres: { buttes: [[60, 40, 60, 250, 30]], lieu(k) { oldTown(k, ...lieuxPt(60, 40), [2, 3, 4, 4][k.LV], [0xe8d8b8, 0xdcc49c, 0xe4cfae].map(rgb)); },
      apres(k) { let n = 0; for (const rd of k.roads) { if (rd.town) continue; for (let q = 1; q < rd.pts.length && n < 420; q++) { const [ax, az] = rd.pts[q - 1], [bx, bz] = rd.pts[q], l = Math.hypot(bx - ax, bz - az) || 1; for (const t of [0.25, 0.75]) for (const sd of [-1, 1]) { const x = ax + (bx - ax) * t - (bz - az) / l * sd * 6, z = az + (bz - az) * t + (bx - ax) / l * sd * 6; if (!k.libre(x, z, 10)) continue; cypress(k, x, z, 11 + K().R() * 5); n++; } } } } },
    /* Autodrome du Parc Royal : le château au bout de sa perspective, bassin et ifs taillés */
    parc: { vue: [[62, 215, 158, 560], [10, 360, 215, 560]], lieu(k) {
      const [x] = lieuxPt(110, 190), z = 190, y = Paysage.groundY(x, z), CR = rgb(0xe9dfc8), CR2 = rgb(0xd8cbb0), G1 = rgb(0x5fa04a), YEW = rgb(0x2f5a30);
      box(k, x, y - 2, z, 74, 17, 17, 0, CR); box(k, x, y + 14.6, z, 75, 0.7, 18, 0, CR2); K().put(k.B, K().unit().roof, x, y + 15.2, z, 18, 8, 75, Math.PI / 2, SLATE);
      for (const e of [-1, 1]) { box(k, x + e * 42, y - 2, z + 3, 18, 21, 24, 0, CR); part(k, 'pyr', x + e * 42, y + 19, z + 3, 18.6, 12, 24.6, 0, SLATE); windows(k, x + e * 42, z, 0, 17, y + 1, 4, 4, 15.05, 4.4); }
      box(k, x, y - 2, z + 2, 16, 23, 21, 0, CR2); part(k, 'dome', x, y + 21, z + 2, 15, 18, 15, 0, SLATE); part(k, 'cyl', x, y + 29, z + 2, 2.4, 5, 2.4, 0, CR); windows(k, x, z, 0, 66, y + 1, 20, 3, 8.6, 4.6); for (let q = -2; q <= 2; q++) part(k, 'cyl', x + q * 3.4, y, z + 13.4, 1.1, 14, 1.1, 0, WH);
      for (let a = 215; a < 515; a += 12) for (let b = -42; b <= 42; b += 12) k.claim(x + b, a, 6, 7); k.claim(x, z, 56, 6);
      for (let a = 366; a < 515; a += 12) for (let b = -96; b <= 96; b += 12) k.claim(x + b, a, 6, 7);
      for (let a = 0; a < 20; a++) { const za = 214 + a * 12; if (!k.libre(x, za + 12, 12)) break; for (const [u, w, col] of [[-27, 26, a & 1 ? G1 : rgb(0x569444)], [27, 26, a & 1 ? G1 : rgb(0x569444)], [-10, 7, rgb(0xd9cba6)], [10, 7, rgb(0xd9cba6)]]) { const v = [[u - w / 2, 0], [u + w / 2, 0], [u + w / 2, 12], [u - w / 2, 12]].map(([p, q]) => [x + p, Paysage.groundY(x + p, za + q) + 0.14, za + q]); k.F.quad(v[0], v[1], v[2], v[3], col, [0, 1, 0]); }
        for (const e of [-1, 1]) { const yy = Paysage.groundY(x + e * 15, za + 6); part(k, 'cone', x + e * 15, yy, za + 6, 3, 5.5, 3, 0, YEW); if (a >= 2 && a < 15) box(k, x + e * 6, yy - 0.4, za + 6, 0.8, 0.95, 12, 0, CR2); } if (a >= 2 && a < 15) box(k, x, Paysage.groundY(x, za + 6) - 0.4, za + 6, 11.4, 0.75, 12, 0, rgb(0x4d8fae)); }
    } },
    /* Tri-ovale des Trois-Croix : trois grandes croix de pierre sur un tertre, derrière la ligne opposée */
    tri: { lieu(k) { const f = Track.frame(Versions.S(4, 0.5), {}), lat = Track.wallLat - 46, x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz), y = Paysage.groundY(x, z); part(k, 'dome', x, y - 1, z, 100, 12, 56, r, rgb(0x4f9a4c)); k.claim(x, z, 60, 6);
      for (const [a, H] of [[-24, 19], [0, 27], [24, 19]]) { const p = K().loc(x, z, r, a, 0), y0 = y + (a ? 4.6 : 6); box(k, p[0], y0 - 1, p[1], 4.6, 2.4, 4.6, r, STONE2); box(k, p[0], y0, p[1], 1.9, H, 1.9, r, STONE); box(k, p[0], y0 + H * 0.66, p[1], H * 0.52, 1.9, 1.7, r, STONE); } } },
    /* Short track du Pré-Fleuri : le pré est en fleurs */
    short: { lieu(k) { flowers(k, [500, 1800, 4000, 6000][k.LV]); } },
    /* Terre battue des Saules : saules pleureurs autour de l'étang */
    dirt: { lieu(k) { const lr = clamp(Track.R1 * 0.3, 22, 60); for (let q = 0; q < 14; q++) { const a = q * TAU / 14 + 0.2, x = Math.cos(a) * (2.3 * lr + 15), z = Math.sin(a) * (lr + 14), c = k.at(x, z); if (c < 0 || k.G.marg[c] < 4) continue; willow(k, x, z, 8 + K().R() * 3); } } },
    /* Forêt des Brumes : nappes de brume entre les arbres */
    foret: { lieu(k) { if (k.LV < 1) return; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const n = [0, 14, 26, 36][k.LV], m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: 0xdfe6e8, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }), n), M = new THREE.Matrix4(), f = {}, R = K().R;
      for (let q = 0; q < n; q++) { const s = (q + R() * 0.6) / n * Track.total; Track.frame(s, f); const lat = (q & 1 ? 1 : -1) * (Track.HW + 18 + R() * 34), x = f.x + f.lx * lat, z = f.z + f.lz * lat, w = 50 + R() * 40; M.makeRotationY(f.th + (R() - 0.5) * 1.2 + (q % 3 ? Math.PI / 2 : 0)); M.scale(new THREE.Vector3(w, 13 + R() * 9, 1)); M.setPosition(x, Paysage.groundY(x, z) + 3 + R() * 2, z); m.setMatrixAt(q, M); } m.frustumCulled = false; m.renderOrder = 2; m.userData.noLift = true; const CB = new THREE.Color(0xdfe6e8); m.onBeforeRender = (r, sc) => { if (sc.fog) m.material.color.copy(sc.fog.color).lerp(CB, 0.55 * Math.min(1, sc.fog.color.getHSL(HSL).l * 1.6)); }; k.out.add(m); } }          // la brume prend la lumière de l'heure (avant : des murs blancs en pleine nuit)
  }, HSL = {};
  /* bords de la rivière : roseaux au ras de l'eau, et de temps en temps un saule pleureur */
  function berges(k, R) {
    if (k.LV < 1) return; const P = R.P, W = R.w / 2;
    for (let q = 1; q < P.length; q++) { const l = Math.hypot(P[q][0] - P[q - 1][0], P[q][1] - P[q - 1][1]) || 1, nx = -(P[q][1] - P[q - 1][1]) / l, nz = (P[q][0] - P[q - 1][0]) / l; for (const sd of [1, -1]) {
      if (q % 6 === (sd > 0 ? 2 : 5) && hash2(q, 9 + sd) < 0.7) { const d = W + 15 + hash2(q, 5) * 5, x = P[q][0] + nx * d * sd, z = P[q][1] + nz * d * sd; if (k.libre(x, z, 7)) willow(k, x, z, 9 + hash2(q, 7) * 3); }
      if (vn1(q * 0.3 + sd * 40) < 0.42) continue; for (let e = 0; e < [0, 2, 4, 6][k.LV]; e++) { const t = hash2(q * 9 + e, sd + 3), u = -1 + hash2(q * 11 + e, sd + 5) * 4, x0 = lerp(P[q - 1][0], P[q][0], t), z0 = lerp(P[q - 1][1], P[q][1], t); for (let d = W + 3; d < W + 14; d += 1.5) { const x = x0 + nx * (d + u * 0.3) * sd, z = z0 + nz * (d + u * 0.3) * sd, y = Paysage.groundY(x, z); if (y < EAU_Y - 0.15) continue; Arbres.add(x, z, 14, 1.3 + hash2(q + e, 13) * 0.9, [1, 1, 1], y - 0.12); break; } } } }
  }
  const vn1 = (x) => { const i = Math.floor(x), t = x - i; return lerp(hash2(i, 71), hash2(i + 1, 71), t * t * (3 - 2 * t)); };
  function belvedere(k, seg, fr, off) {          // terrasse à balustrade et kiosque à colonnes, tournés vers le pays
    const s = Versions.S(seg, fr), f = Track.frame(s, {}); for (const sd of [1, -1]) { const lat = sd > 0 ? Barriers.inner(s) + off : Barriers.outer(s) - off, x = f.x + f.lx * lat, z = f.z + f.lz * lat; if (!k.libre(x, z, 8)) continue; const y = Paysage.groundY(x, z);
      part(k, 'cyl', x, y - 6, z, 24, 7.2, 24, 0, STONE); for (let q = 0; q < 20; q++) { const a = q * TAU / 20; box(k, x + Math.sin(a) * 11.4, y + 1.2, z + Math.cos(a) * 11.4, 3.3, 1, 0.35, a, STONE2); } for (let q = 0; q < 8; q++) { const a = q * TAU / 8; part(k, 'cyl', x + Math.sin(a) * 5, y + 1.2, z + Math.cos(a) * 5, 0.8, 7, 0.8, 0, WH); } part(k, 'cyl', x, y + 8.2, z, 12.4, 1.1, 12.4, 0, STONE); part(k, 'dome', x, y + 9.3, z, 11.6, 9, 11.6, 0, rgb(0x6f9a8a)); part(k, 'cone', x, y + 13.6, z, 0.8, 3, 0.8, 0, rgb(0xd9a62e)); k.claim(x, z, 16, 6); return; } }
  function cypress(k, x, z, h) { Arbres.add(x, z, 3, h, [0.42, 0.52, 0.42], Paysage.groundY(x, z) - 0.15); }
  function willow(k, x, z, h) { if (!Tribunes.treeOk(x, z, h * 0.5)) return; const e = 0.9 + K().R() * 0.2; Arbres.add(x, z, 10, h * 1.25, [e, e, e * 0.92], Paysage.groundY(x, z) - 0.15); k.claim(x, z, 5, 6); }
  /* le pré en fleurs : par taches d'une même couleur ; chaque fleur a sa tige, ses feuilles et une corolle ouverte vers le ciel, un peu penchée (avant : de grands cônes à quatre pans, la pointe en bas) */
  function flowers(k, n) {
    const R = K().R, V = [], T = [], fan = (P, a, b, c) => P.push(...a, ...b, ...c); let f = {}, q = 0;
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5, w = 0.5, r = 1; fan(V, [0, 0.72, 0], [Math.sin(a - w) * r, 0.97, Math.cos(a - w) * r], [Math.sin(a + w) * r, 0.97, Math.cos(a + w) * r]); }          // cinq pétales en coupe
    fan(T, [-0.09, -0.6, 0.04], [0.09, -0.6, -0.04], [0, 0.74, 0]); fan(T, [0, -0.5, 0], [0.45, 0.05, 0.62], [0.35, 0.3, 0.88]);          // tige, feuille
    const geo = (P, nor) => { const g = new THREE.BufferGeometry(), N = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { N[i] = P[i] * nor; N[i + 1] = 1; N[i + 2] = P[i + 2] * nor; } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g; };
    const m = new THREE.InstancedMesh(geo(V, 0.35), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), n), t = new THREE.InstancedMesh(geo(T, 0.2), new THREE.MeshLambertMaterial({ color: 0x4d7a35, side: THREE.DoubleSide }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), VP = new THREE.Vector3(), VS = new THREE.Vector3(), C = new THREE.Color(), PAL = [0xd93a3f, 0xf0c93a, 0xf6f4ee, 0xa56bd0, 0xf08ab4];
    for (let e = 0; e < n * 6 && q < n; e++) {          // dans la pelouse, entre la piste et le muret intérieur, et un peu au-delà
      const s = R() * Track.total, l0 = Track.apronLat + 3, l1 = Track.infLat + 26; if (nearPit(s, 40)) continue; Track.frame(s, f); const lt = l0 + R() * (l1 - l0), col = PAL[(R() * PAL.length) | 0], rr = 2 + R() * 4;
      for (let b = 0, nb = 16 + rr * 5; b < nb && q < n; b++) { const a = R() * TAU, d = Math.sqrt(R()) * rr, lat = Math.max(l0, lt + Math.cos(a) * d), ds = Math.sin(a) * d * 1.7, x = f.x + f.lx * lat + Math.sin(f.th) * ds, z = f.z + f.lz * lat + Math.cos(f.th) * ds; if (Math.abs(lat - Track.infLat) < 1.2) continue;
        const z0 = 0.17 + R() * 0.1; Q.setFromEuler(E.set((R() - 0.5) * 0.7, R() * TAU, (R() - 0.5) * 0.7)); M.compose(VP.set(x, 0.12 + R() * 0.14, z), Q, VS.set(z0, 0.38, z0)); m.setMatrixAt(q, M); t.setMatrixAt(q, M); m.setColorAt(q++, C.setHex(R() < 0.9 ? col : PAL[(R() * PAL.length) | 0])); } }
    for (const o of [m, t]) { o.count = q; o.computeBoundingSphere(); o.userData.noLift = true; k.out.add(o); }
  }

  /* =================== appels du paysage =================== */
  function avant(k) {
    const F = FICHE[Track.lieuId]; k.libre = (x, z, m) => { const c = k.at(x, z); return c >= 0 && k.G.marg[c] >= (m || 0) && !(k.G.block[c] & 14); };          // libre de tout sauf du petit décor
    const R = river(); if (R) { water(R, k.out); berges(k, R); } if (F && F.lieu) F.lieu(k);
    if (k.P.bati) quartiers(k, k.P.bati);
  }
  function apres(k) { const F = FICHE[Track.lieuId]; if (F && F.apres) F.apres(k); }

  /* =================== panneaux de distance avant les gros freinages =================== */
  /* 150, 100 et 50 m (et 200 quand on arrive très vite), du côté extérieur du virage, au-dessus de la protection.
     Pas sur les ovales, les kartodromes ni les arènes : il n'y en a pas en vrai */
  const GENRES = new Set(['routier', 'campagne', 'rue']);
  function freinages() {          // [abscisse du virage, côté, distance de freinage]
    const d = Track.def, out = [], S = d.segs, n = S.length, vC = (r) => Math.min(80, Math.sqrt(1.7 * 9.81 * r)), minR = (k) => (S[k % n][0] === 'A' && Math.abs(S[k % n][1]) >= 20 ? S[k % n][2] : 1e4);
    for (let k = 1; k < n; k++) { const g = S[k], pv = S[k - 1]; if (g[0] !== 'A' || Math.abs(g[1]) < 25 || pv[0] !== 'S') continue; let L = pv[1], b = k - 2; if (b >= 0 && S[b][0] === 'A' && S[b][2] > 170) L += segLen(S[b]) + (b > 0 && S[b - 1][0] === 'S' ? S[b - 1][1] : 0); if (L < 170) continue;
      const v0 = vC(minR(b >= 0 ? b : n - 1)), v1 = Math.min(82, Math.sqrt(v0 * v0 + 2 * 5.5 * L)), v2 = vC(g[2]), brake = (v1 * v1 - v2 * v2) / (2 * 15); if (brake >= 45) out.push([segS(d, k, 0), g[1] > 0 ? -1 : 1, brake, L]); }
    return out;
  }
  let BTEX = null;
  function panneaux(B, parent, LV) {
    const g0 = Track.lieu && Track.lieu.genre; Decors.bornes = []; if (LV < 0 || !GENRES.has(g0)) return;
    if (!BTEX) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const g = cv.getContext('2d'); [200, 150, 100, 50].forEach((m, k) => { g.fillStyle = '#fff'; g.fillRect(k * 128, 0, 128, 128); g.fillStyle = '#12151c'; g.fillRect(k * 128, 0, 128, 6); g.fillRect(k * 128, 122, 128, 6); g.font = '900 66px "Arial Black",Impact,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m, k * 128 + 64, 48, 116); for (let b = 0; b < 4 - k; b++) { g.fillStyle = '#d62839'; g.fillRect(k * 128 + 64 - (4 - k) * 13 + b * 26 + 4, 88, 18, 24); } }); BTEX = Miroir.suivi(cv, srgbTex(new THREE.CanvasTexture(cv)), 4); BTEX.anisotropy = 8; }
    const f = {}, p = [], n = [], u = [], BOX = new THREE.BoxGeometry(1, 1, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), GREY = rgb(0x6b7280), W = 1.5, H = 1.5;
    for (const [s0, side, brake, L] of freinages()) [200, 150, 100, 50].forEach((m, k) => {
      if ((m === 200 && brake < 150) || m > L - 25) return; const s = Track.wrap(s0 - m); if (trackTunnel(s) || trackBridge(s) || Barriers.ouvrage(s)) return;
      const lat = side < 0 ? Barriers.outer(s) - 0.35 : Math.min(Barriers.inner(s), Track.infLat + 30) + 0.35; if (side > 0 && nearPit(s, 12)) return;
      Track.frame(s, f); const x = f.x + f.lx * lat, z = f.z + f.lz * lat, tx = Math.sin(f.th), tz = Math.cos(f.th), y = 2.35, r = Math.atan2(tx, tz);
      for (const e of [-0.5, 0.5]) { Q.setFromAxisAngle(Y, r); M.compose(new THREE.Vector3(x + f.lx * e, 1.2, z + f.lz * e), Q, new THREE.Vector3(0.08, 2.4, 0.08)); B.addGeo(BOX, M, () => GREY, 0); }
      M.compose(new THREE.Vector3(x + tx * 0.04, y, z + tz * 0.04), Q, new THREE.Vector3(W + 0.08, H + 0.08, 0.05)); B.addGeo(BOX, M, () => GREY, 0);
      const a = [x + f.lx * W / 2, z + f.lz * W / 2], b = [x - f.lx * W / 2, z - f.lz * W / 2], u0 = k / 4, u1 = (k + 1) / 4;          // le pilote arrive : sa gauche est du côté +lat
      for (const [q, yy, uu, vv] of [[a, y - H / 2, u0, 0], [b, y - H / 2, u1, 0], [b, y + H / 2, u1, 1], [a, y - H / 2, u0, 0], [b, y + H / 2, u1, 1], [a, y + H / 2, u0, 1]]) { p.push(q[0], yy, q[1]); n.push(-tx, 0, -tz); u.push(uu, vv); }
      Decors.bornes.push([Math.round(s), m, side]); });
    if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); parent.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: BTEX, side: THREE.DoubleSide, color: 0xe6e8ec })));
  }
  /* =================== repères le long des lignes droites (refonte F1 25, lot 12) =================== */
  /* avant : de longues lignes droites vides, sans rien pour sentir la vitesse ni savoir où l'on est. Derrière la protection seulement.
     Chaque ligne droite de 140 m et plus est partagée en places égales : des postes de commissaires numérotés, avec un vrai panneau lumineux
     (feux, plus bas), des groupes d'oriflammes entre eux, une tour de télévision au milieu des plus longues, et sur les routes de campagne
     des bornes à bout rouge tous les 40 m */
  let PTEX = null, VOILE = null, LED = null;
  const POSTES = 24;
  function numeros() {
    if (PTEX) return PTEX; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const g = cv.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 46px "Arial Black",Impact,Arial,sans-serif';
    for (let k = 0; k < POSTES; k++) { const x = (k % 8) * 64, y = (k >> 3) * 64; g.fillStyle = '#f7f8fa'; g.fillRect(x, y, 64, 64); g.fillStyle = '#12151c'; g.fillText(k + 1, x + 32, y + 35, 52); }
    PTEX = new THREE.CanvasTexture(cv); PTEX.colorSpace = THREE.SRGBColorSpace; PTEX.anisotropy = 8; return Miroir.suivi(cv, PTEX, 8);
  }
  function voile() {          // oriflamme : une voile étroite, arrondie en haut, bombée par le vent ; hauteur 1, mât en x = 0
    if (VOILE) return VOILE; const p = [], N = 7, w = (t) => 0.2 * Math.pow(Math.sin(Math.PI * (0.14 + 0.8 * t)), 0.6) * (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1), z = (t, u) => 0.035 * Math.sin(u * 2.6 + t * 5);
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; for (let j = 0; j < 2; j++) { const P = (t, u) => [w(t) * u, 0.2 + 0.8 * t, z(t, u)], A = P(a, j / 2), B = P(a, (j + 1) / 2), C = P(b, (j + 1) / 2), D = P(b, j / 2); for (const T of [[A, B, C], [A, C, D], [B, A, C], [C, A, D]]) for (const q of T) p.push(q[0], q[1], q[2]); } }
    VOILE = new THREE.BufferGeometry(); VOILE.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); VOILE.computeVertexNormals(); return VOILE;
  }
  function diodes() {          // grille de points lumineux du panneau : clairs, la couleur vient de l'état (feux)
    if (LED) return LED; const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const g = cv.getContext('2d'); g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#fff'; for (let i = 0; i < 32; i++) for (let j = 0; j < 20; j++) { g.beginPath(); g.arc(i * 8 + 4, j * 8 + 4, 3.8, 0, 6.3); g.fill(); }
    LED = Miroir.suivi(cv, srgbTex(new THREE.CanvasTexture(cv))); LED.anisotropy = 8; return LED;
  }
  function droites() {          // [début, longueur] des portions presque droites (rayon de plus de 450 m)
    const T = Track.total, n = Math.floor(T / 10), ok = [], out = []; for (let i = 0; i < n; i++) ok.push(Math.abs(Track.cornerRadius(Track.wrap(i * T / n), 0)) >= 450);
    const i0 = ok.indexOf(false); if (i0 < 0) return [[0, T]];
    for (let i = 0, a = -1; i <= n; i++) { const o = i < n && ok[(i0 + i) % n]; if (o && a < 0) a = i; else if (!o && a >= 0) { if ((i - a) * T / n >= 140) out.push([(i0 + a) * T / n, (i - a) * T / n]); a = -1; } }
    return out;
  }
  function jalons(B, parent, LV) {
    const g0 = Track.lieu && Track.lieu.genre; Decors.postes = []; Decors.mats = []; Decors.tours = []; lum = null; if (LV < 0 || !GENRES.has(g0)) return;
    const f = {}, p = [], n = [], u = [], BOX = new THREE.BoxGeometry(1, 1, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), T = Track.total, V = new THREE.Vector3(), S = new THREE.Vector3();
    const ORANGE = rgb(0xf36a10), WHITE = rgb(0xf0f2f4), GREY = rgb(0x6b7280), DARK = rgb(0x23272e), COL = [0xd62839, 0x2f6fd6, 0xf2c230, 0x2e9e55, 0xf07a1e, 0xf4f4f4].map(rgb), PQ = {};
    const ici = (s, sd, m) => {          // place libre derrière la protection ? (ni public, ni stands, ni ouvrage, ni autre portion de piste)
      if (trackTunnel(s) || trackBridge(s) || Barriers.ouvrage(s) || nearPit(s, 40)) return null;
      const lat = sd < 0 ? Math.min(Track.wallLat, Barriers.outer(s)) - m : Math.max(Track.infLat, Barriers.inner(s)) + m;
      if (sd < 0) for (const z of Track.stands) if (Track.wrap(s - z[0] + 12) <= z[1] - z[0] + 24) return null;
      Track.frame(s, f); const x = f.x + f.lx * lat, z = f.z + f.lz * lat; if (GeoBuilder.zone && GeoBuilder.zone(x, z)) return null;
      Track.project(x, z, PQ); if (Math.abs(Track.wrapDelta(PQ.s, s)) > 30 && Math.abs(PQ.lat) < Track.HW + 14) return null;
      return { x, z, r: f.th, sd, s };
    };
    const cherche = (s, sd, m) => { for (const d of [0, 14, -14, 28, -28, 45, -45]) for (const e of [sd, -sd]) { const o = ici(Track.wrap(s + d), e, m); if (o) return o; } return null; };          // la place voulue, sinon la plus proche
    const at = (o, a, b) => { const sn = Math.sin(o.r), cs = Math.cos(o.r); return [o.x + cs * a + sn * b, o.z - sn * a + cs * b]; };          // a : en travers, b : en long
    const box = (o, a, y, b, sx, sy, sz, c) => { const q = at(o, a, b); Q.setFromAxisAngle(Y, o.r); B.addGeo(BOX, M.compose(V.set(q[0], y, q[1]), Q, S.set(sx, sy, sz)), () => c, 0); };
    const face = (o, a, y, b, w, h, u0, v0, u1, v1) => { const sn = Math.sin(o.r), cs = Math.cos(o.r), P = (q, yy) => { const t = at(o, a + q, b); return [t[0], yy, t[1]]; }, A = P(w / 2, y - h / 2), C = P(-w / 2, y - h / 2), D = P(-w / 2, y + h / 2), E = P(w / 2, y + h / 2);
      for (const [q, x, v] of [[A, u0, v0], [C, u1, v0], [D, u1, v1], [A, u0, v0], [D, u1, v1], [E, u0, v1]]) { p.push(q[0], q[1], q[2]); n.push(-sn, 0, -cs); u.push(x, v); } };
    const L = droites(), pas = Math.max(230, L.reduce((a, d) => a + d[1], 0) / (POSTES - 2)), post = [], dr = []; let gr = 0;
    for (const [a, len] of L) {
      const m = Math.max(1, Math.round(len / pas)), e = len / m;
      for (let q = 0; q < m; q++) { const o = cherche(a + (q + 0.5) * e, (post.length & 1) ? 1 : -1, 1.7); if (o) post.push(o); }
      if (LV >= 1) for (let q = 0; q <= m; q++) { if (m > 1 && q === (m >> 1) && len > 380) { dr.push([a + q * e, 1]); continue; } if (q === 0 && len < 260) continue; dr.push([a + clamp(q * e, 45, len - 45), 0]); }
    }
    post.sort((a, b) => a.s - b.s); if (post.length > POSTES) post.length = POSTES;
    const pan = post.length ? new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 0.95), new THREE.MeshBasicMaterial({ map: diodes(), color: 0xffffff, toneMapped: false }), post.length) : null;
    post.forEach((o, k) => { Arbres.garde(o.x, o.z, 3.5);          // le poste : abri blanc et orange, mât, numéro, panneau lumineux face aux voitures
      const c = (k % 8) / 8, r = 1 - (k >> 3) / 3; Decors.postes.push([Math.round(o.s), k + 1, o.sd]);
      box(o, 0, 0.7, 0, 1.7, 1.4, 1.9, WHITE); box(o, 0, 1.15, 0, 1.76, 0.42, 1.96, ORANGE); for (const [a, b] of [[-0.75, -0.85], [0.75, -0.85], [-0.75, 0.85], [0.75, 0.85]]) box(o, a, 1.95, b, 0.08, 1.2, 0.08, GREY); box(o, 0, 2.6, 0, 2.2, 0.12, 2.4, ORANGE);
      for (const a of [-0.6, 0.6]) box(o, a, 1.7, -2.2, 0.1, 3.4, 0.1, GREY); box(o, 0, 3.75, -2.2, 1.72, 1.16, 0.2, DARK); box(o, 0, 4.4, -2.32, 1.72, 0.1, 0.44, DARK);          // caisson et casquette
      box(o, 0, 2.6, -2.2, 1.16, 1.06, 0.1, ORANGE); face(o, 0, 2.6, -2.26, 1.0, 0.9, c + 0.004, r - 0.32, c + 0.121, r - 0.013);
      const q = at(o, 0, -2.31); pan.setMatrixAt(k, M.compose(V.set(q[0], 3.75, q[1]), Q.setFromAxisAngle(Y, o.r + Math.PI), S.set(1, 1, 1))); pan.setColorAt(k, ETEINT);
    });
    if (pan) { pan.name = 'panneaux'; pan.computeBoundingSphere(); pan.boundingSphere.radius += 40; parent.add(pan); lum = { m: pan, s: post.map((o) => o.s), key: '', st: '', t: 0 }; }
    for (const [s0, tour] of dr) {
      if (!tour) {          // oriflammes : cinq mâts, deux couleurs par groupe, la voile tournée vers les voitures qui arrivent
        const C = COL[gr % COL.length], C2 = COL[(gr + 5) % COL.length], sd = hash2(gr++, 5) < 0.5 ? -1 : 1; let k = 0;
        for (let q = -2; q <= 2; q++) { const s = Track.wrap(s0 + q * 8), o = ici(s, sd, 2.4) || ici(s, -sd, 2.4); if (!o) continue; const H = 5.2, a = o.r + Math.PI + (o.sd < 0 ? -0.35 : 0.35) + (hash2(q, gr) - 0.5) * 0.3; k++; Arbres.garde(o.x, o.z, 1.6);
          box(o, 0, H / 2, 0, 0.07, H, 0.07, GREY); B.addGeo(voile(), M.compose(V.set(o.x, 0, o.z), Q.setFromAxisAngle(Y, o.sd < 0 ? a : a + Math.PI), S.set(H, H, H)), (x, y) => { const t = y / H; return t > 0.38 && t < 0.5 || t > 0.9 ? C2 : C; }, 0); }
        if (k) Decors.mats.push([Math.round(s0), k]); continue; }
      const o = cherche(s0, gr & 1 ? 1 : -1, 4.5), H = 6.5, BL = rgb(0x2f6fd6); if (!o) continue; Decors.tours.push([Math.round(o.s), o.sd]); Arbres.garde(o.x, o.z, 3.5);          // tour de télévision : échafaudage, plate-forme, cadreur et sa caméra
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(o, a, H / 2, b, 0.1, H, 0.1, GREY); for (let y = 1.6; y < H; y += 1.6) { box(o, 0, y, -1, 2, 0.07, 0.07, GREY); box(o, 0, y, 1, 2, 0.07, 0.07, GREY); box(o, -1, y, 0, 0.07, 0.07, 2, GREY); box(o, 1, y, 0, 0.07, 0.07, 2, GREY); }
      box(o, 0, H, 0, 2.4, 0.12, 2.4, DARK); for (const [a, b, x, z] of [[0, -1.15, 2.4, 0.05], [0, 1.15, 2.4, 0.05], [-1.15, 0, 0.05, 2.4], [1.15, 0, 0.05, 2.4]]) { box(o, a, H - 0.12, b, x, 0.42, z, BL); for (const y of [0.55, 1.0]) box(o, a, H + y, b, Math.max(x, 0.06), 0.06, Math.max(z, 0.06), GREY); } for (const a of [-1.15, 1.15]) for (const b of [-1.15, 1.15]) box(o, a, H + 0.5, b, 0.07, 1.05, 0.07, GREY);          // garde-corps à deux lisses : on voit le cadreur
      const v = o.sd < 0 ? 1 : -1; box(o, 0.45 * v, H + 0.75, -0.3, 0.09, 1.4, 0.09, DARK); box(o, 0.45 * v, H + 1.55, -0.3, 0.42, 0.42, 0.95, DARK); box(o, 0.45 * v, H + 1.55, -0.95, 0.3, 0.3, 0.4, GREY); box(o, 0.45 * v, H + 1.85, -0.2, 0.2, 0.16, 0.3, rgb(0xd62839));
      box(o, 0.4 * v, H + 0.5, 0.45, 0.36, 0.9, 0.28, rgb(0x2b3346)); box(o, 0.4 * v, H + 1.22, 0.45, 0.5, 0.62, 0.3, rgb(0xe8eaee)); part({ B }, 'dome', o.x + Math.cos(o.r) * 0.4 * v + Math.sin(o.r) * 0.43, H + 1.55, o.z - Math.sin(o.r) * 0.4 * v + Math.cos(o.r) * 0.43, 0.28, 0.32, 0.28, 0, rgb(0xd9a47a)); box(o, 0.4 * v, H + 1.8, 0.4, 0.3, 0.1, 0.36, BL);
    }
    if (g0 === 'campagne') for (let i = 0; i < Math.floor(T / 40); i++) for (const sd of [-1, 1]) { const o = ici(i * 40, sd, 0.6); if (!o) continue; box(o, 0, 0.5, 0, 0.14, 1.0, 0.14, WHITE); box(o, 0, 0.85, 0, 0.16, 0.2, 0.16, rgb(0xd62839)); }
    if (p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: numeros(), side: THREE.DoubleSide, emissive: 0x303030, emissiveMap: numeros() })); m.name = 'postes'; parent.add(m); }
  }
  /* panneaux lumineux : éteints quand tout va bien ; jaune qui clignote avant un accident (300 m) et partout sous voiture de sécurité, réelle ou
     virtuelle ; rouge à l'arrêt de la course ; vert après l'accident, et dix secondes quand la course part ou repart */
  let lum = null; const ETEINT = new THREE.Color(0x0c0f0c), FEUX = { j: new THREE.Color(1.5, 0.85, 0), r: new THREE.Color(1.7, 0.02, 0.01), v: new THREE.Color(0.02, 1.3, 0.12) };
  function feux(G) {
    const L = lum, R = G.race; if (!L || !R || !L.m.parent) return;
    const jaune = R.flag === 'yellow' && !R.rolling && !R.formation || !!Incidents.vsc, live = R.state === 'green' || R.state === 'finished', gen = !live || Replay.on.v ? '' : R.red ? 'r' : jaune ? 'j' : '';
    if (gen !== L.st) { if (!gen && L.st && live) L.t = G.time + 10; L.st = gen; } if (live && !L.go) { L.go = 1; L.t = G.time + 10; } else if (!live) { L.go = 0; L.t = 0; }
    const on = Math.floor(G.time * 2.5) & 1, zs = live && !gen && !Replay.on.v ? Incidents.zones : [], vert = !gen && G.time < L.t && !Replay.on.v; let key = '';
    for (const s of L.s) { let c = gen || (vert ? 'v' : ''); if (!gen) for (const z of zs) { if (z.end || z.flag === 'none') continue; const d = Track.wrapDelta(s, z.s); if (d > -300 && d < 30) c = 'j'; else if (d >= 30 && d < 330 && c !== 'j') c = 'v'; } key += !c || (c !== 'v' && !on) ? '-' : c; }
    if (key === L.key) return; L.key = key; for (let k = 0; k < L.s.length; k++) L.m.setColorAt(k, FEUX[key[k]] || ETEINT); L.m.instanceColor.needsUpdate = true;
  }
  return { eau, lac, noye, sol, masque, vue, avant, apres, panneaux, jalons, feux, droites, freinages, river, bornes: [], postes: [], mats: [], tours: [], FICHE };
})();
