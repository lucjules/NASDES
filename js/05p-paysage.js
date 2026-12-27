'use strict';
/* =====================================================================
   5p. PAYSAGE (finitions 5 : « plus de vide ») — autour de chaque circuit, un vrai pays.
   Avant : au-delà d'une rangée d'arbres, un sol vert uni jusqu'aux montagnes ; l'intérieur des circuits était un grand pré vide.
   Maintenant, selon la famille du lieu (campagne, forêt, montagne, neige, désert, rocaille, zone industrielle, bord de mer) :
   - des forêts en massifs : des arbres peints (8 espèces, atlas dessiné au lancement) sur des cartes tournées vers la caméra,
     2 triangles par arbre, instanciés par tuiles de 500 m ; des bosquets et des arbres isolés ;
   - des champs en mosaïque (prés, blé, orge, labours, colza, maïs, vignes) avec leurs sillons, bordés de haies ;
   - des villages (église, rues, maisons tournées vers la rue, jardins), des fermes (maison, grange, silo, bottes de foin),
     des chalets en montagne, des maisons basses au désert, des entrepôts autour des arènes ;
   - des routes de campagne (bordées d'arbres par endroits), le parking derrière la grande tribune, les camping-cars dans
     l'infield des ovales, des éoliennes sur les hauteurs (leurs pales tournent), des rochers.
   Rien n'est posé n'importe où. Une grille de 8 m donne pour chaque point la distance à la piste et le côté ; on garde ses
   distances avec la barrière (un arbre à 6 m au-delà, une maison à 70 m), les tribunes, les stands et leur paddock, le lac,
   la mer, la gorge, les montagnes du fond et le décor déjà posé (tout objet du décor marque la grille : grille d'occupation).
   Le tout est posé sur le vrai sol (terrain en relief compris) et ne passe pas par liftWorld (noLift).
   Niveaux : rien en Ultra bas ; densité croissante de Bas à Hyper Max (scen 0 à 3).
   ===================================================================== */
const Paysage = (() => {
  /* familles de lieux (thème du circuit) ; ville, halles, port, midi : quartiers bâtis (05pb-decors.js) */
  const FAMILY = { city: 'ville', urban: 'halles', port: 'port', riviera: 'midi',
    forest: 'forest', ring: 'forest', pins: 'forest', ombre: 'forest', alpine: 'mountain', mount: 'mountain', gorge: 'mountain', ice: 'snow', desert: 'desert', quarry: 'rock',
    bowl: 'industrial', scrap: 'industrial', stadium: 'industrial', driftzone: 'industrial', sea: 'sea', sables: 'desert', volcan: 'lava' };
  /* espèces (cartes de l'atlas) : 0 feuillu, 1 chêne, 2 sapin, 3 peuplier, 4 bouleau, 5 buisson, 6 sapin enneigé, 7 broussaille sèche
     h : hauteur de l'arbre (m, min et écart) ; f : part de la carte occupée par l'arbre en hauteur */
  const SP = [{ h: [11, 6], f: 0.97 }, { h: [9, 6], f: 0.95 }, { h: [14, 10], f: 0.98 }, { h: [18, 8], f: 0.98 }, { h: [10, 5], f: 0.97 }, { h: [2.4, 2], f: 0.62 }, { h: [12, 8], f: 0.98 }, { h: [1.2, 1.2], f: 0.55 }];
  /* forest : seuil du bruit au-dessus duquel c'est la forêt (plus bas = plus de forêt) ; mix : espèces et poids */
  const FP = {
    country: { forest: 0.6, mix: [[0, 5], [1, 3], [2, 2], [3, 1], [4, 1]], fields: 1, crops: 1, villages: 1, farms: 1, turbines: 1, hedges: 1 },
    sea: { forest: 0.66, mix: [[0, 4], [1, 3], [2, 3], [4, 1]], fields: 1, crops: 1, villages: 1, farms: 0.7, turbines: 1, hedges: 0.6 },
    forest: { forest: 0.4, mix: [[2, 6], [0, 2], [1, 2], [4, 1.5]], fields: 0.6, crops: 0, villages: 0.6, farms: 0.5, turbines: 0, hedges: 0.3 },
    mountain: { forest: 0.5, mix: [[2, 9], [4, 1], [0, 1]], fields: 0.7, crops: 0, villages: 0.7, farms: 0.6, turbines: 0, hedges: 0, rocks: 1, chalet: 1 },
    snow: { forest: 0.52, mix: [[6, 1]], fields: 0, crops: 0, villages: 0.5, farms: 0.3, turbines: 0, hedges: 0, rocks: 0.5, chalet: 1, snowy: 1 },
    desert: { forest: 9, mix: [], scrub: 1, fields: 0, crops: 0, villages: 0.5, farms: 0.4, turbines: 0, hedges: 0, rocks: 1, adobe: 1 },
    rock: { forest: 0.7, mix: [[2, 4], [4, 1]], scrub: 0.4, fields: 0, crops: 0, villages: 0.3, farms: 0.3, turbines: 0, hedges: 0, rocks: 1.6 },
    plaine: { forest: 0.62, mix: [[0, 5], [1, 3], [3, 1]], fields: 1, crops: 1, villages: 1, farms: 1, turbines: 1, hedges: 0, open: 150 },          // aérodrome : rien de haut à moins de 150 m de la piste (def.scape)
    lava: { forest: 0.86, mix: [[2, 3], [5, 2]], scrub: 0.35, fields: 0, crops: 0, villages: 0.3, farms: 0.2, turbines: 0, hedges: 0, rocks: 1.8 },          // coulées de lave froides : roche noire, quelques pins au loin (def.scape)
    dry: { forest: 0.8, mix: [[1, 5], [5, 3], [7, 2], [0, 1]], scrub: 0.5, fields: 0.8, crops: 1, dry: 1, villages: 0.4, farms: 0.8, turbines: 0.6, hedges: 0, rocks: 0.6 },          // collines sèches : chênes épars, broussailles, foin doré, ranchs (def.scape)
    park: { forest: 0.3, mix: [[0, 5], [1, 4], [4, 1.5], [3, 1]], fields: 0.4, crops: 0, villages: 0.5, farms: 0.3, turbines: 0, hedges: 0.5 },          // parc royal : futaie de feuillus, allées, prés (def.scape)
    ville: { bati: 'ville', mix: [] }, halles: { bati: 'halles', mix: [] }, port: { bati: 'port', mix: [] }, midi: { bati: 'midi', mix: [] },          // des rues et des quartiers, pas de campagne (05pb-decors.js)
    dunes: { forest: 0.8, mix: [[5, 4], [2, 1]], scrub: 1.4, fields: 0, crops: 0, villages: 0.4, farms: 0, turbines: 0.8, hedges: 0 },          // dunes : oyats, buissons, quelques pins (def.scape)
    toscane: { forest: 0.74, mix: [[1, 4], [5, 3], [0, 1]], scrub: 0.2, fields: 1, crops: 1, vignes: 1, villages: 1, farms: 1, turbines: 0, hedges: 0.3 },          // collines de vignes et d'oliviers (def.scape)
    industrial: { forest: 0.72, mix: [[0, 3], [1, 2], [3, 1], [5, 1]], fields: 0, crops: 0, villages: 0, farms: 0, turbines: 0, hedges: 0, sheds: 1 }
  };
  const family = (d) => (d && d.scape && d.scape in FP ? d.scape : d && d.theme && d.theme in FAMILY ? FAMILY[d.theme] : 'country');          // def.scape : paysage choisi par le circuit (finitions 5)
  const clampI = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---------- bruit déterministe ---------- */
  let SEED = 0;
  const hv = (i, j) => hash2(i + SEED * 31, j - SEED * 17);
  function vnoise(x, z) { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = hv(i, j), b = hv(i + 1, j), c = hv(i, j + 1), d = hv(i + 1, j + 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; }
  const fbm = (x, z) => (vnoise(x, z) * 0.55 + vnoise(x * 2.03 + 17, z * 2.03 - 9) * 0.28 + vnoise(x * 4.1 - 31, z * 4.1 + 5) * 0.17);
  let rn = 1; const R = () => { rn = (rn + 0x6D2B79F5) | 0; let t = Math.imul(rn ^ (rn >>> 15), 1 | rn); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* =================== arbres peints : atlas de 8 cartes (1024 × 512) =================== */
  let ATLAS = null;
  function atlas() {
    if (ATLAS) return ATLAS;
    const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    for (let k = 0; k < 8; k++) { x.save(); x.translate((k % 4) * 256, (1 - Math.floor(k / 4)) * 256); x.beginPath(); x.rect(0, 0, 256, 256); x.clip(); rn = 911 + k * 7919; paint(x, k); x.restore(); }
    /* copie dans une texture de données : les bords transparents prennent la couleur de leurs voisins (pas de liseré noir au
       filtrage ni dans les mipmaps), lignes retournées (v = 0 en bas de la toile) */
    const src = x.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4), known = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const a = (y * W + i) * 4, b = ((H - 1 - y) * W + i) * 4; out[b] = src[a]; out[b + 1] = src[a + 1]; out[b + 2] = src[a + 2]; out[b + 3] = src[a + 3]; if (src[a + 3] >= 10) known[(H - 1 - y) * W + i] = 1; }
    for (let pass = 0; pass < 8; pass++) {
      const add = [];
      for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const p = y * W + i; if (known[p]) continue; let r = 0, g = 0, b = 0, n = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = i + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const q = yy * W + xx; if (!known[q]) continue; r += out[q * 4]; g += out[q * 4 + 1]; b += out[q * 4 + 2]; n++; }
        if (n) add.push(p, r / n, g / n, b / n); }
      for (let k = 0; k < add.length; k += 4) { const p = add[k]; out[p * 4] = add[k + 1]; out[p * 4 + 1] = add[k + 2]; out[p * 4 + 2] = add[k + 3]; known[p] = 1; }
    }
    for (let p = 0; p < W * H; p++) if (!known[p]) { out[p * 4] = 52; out[p * 4 + 1] = 70; out[p * 4 + 2] = 40; }
    const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
    return (ATLAS = t);
  }
  const hsl = (h, s, l) => 'hsl(' + h.toFixed(1) + ',' + s.toFixed(1) + '%,' + l.toFixed(1) + '%)';
  function trunk(x, cx, y0, y1, w0, w1, c1, c2) {
    x.fillStyle = c1; x.beginPath(); x.moveTo(cx - w0 / 2, y0); x.lineTo(cx - w1 / 2, y1); x.lineTo(cx + w1 / 2, y1); x.lineTo(cx + w0 / 2, y0); x.fill();
    x.fillStyle = c2; x.beginPath(); x.moveTo(cx + w0 * 0.08, y0); x.lineTo(cx + w1 * 0.08, y1); x.lineTo(cx + w1 / 2, y1); x.lineTo(cx + w0 / 2, y0); x.fill();
  }
  /* houppier : une silhouette en lobes, remplie de touffes de feuilles éclairées d'en haut à gauche (les plus claires devant) */
  function crown(x, cx, cy, rx, ry, n, hue, sat, lo, hi, holes, rmin, rmax) {
    const lobes = [[cx, cy, rx * 0.72, ry * 0.72]];
    for (let i = 0; i < 9; i++) { const a = R() * 6.283, d = 0.32 + R() * 0.38; lobes.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d * 0.9, rx * (0.42 + R() * 0.26), ry * (0.42 + R() * 0.26)]); }
    const inside = (px, py) => lobes.some(([lx, ly, a, b]) => ((px - lx) / a) ** 2 + ((py - ly) / b) ** 2 < 1);
    const L = [];
    for (let i = 0; i < n; i++) {
      let px = 0, py = 0, t = 0; do { px = cx + (R() * 2 - 1) * rx; py = cy + (R() * 2 - 1) * ry; } while (!inside(px, py) && ++t < 40); if (t >= 40) continue;
      const ux = (px - cx) / rx, uy = (py - cy) / ry, li = clamp(0.5 - 0.42 * (ux * 0.5 + uy * 0.86) + (R() - 0.5) * 0.25, 0, 1);
      L.push([px, py, rmin + R() * (rmax - rmin), li]);
    }
    L.sort((a, b) => a[3] - b[3]);
    for (const [px, py, rr, li] of L) {
      x.fillStyle = hsl(hue + (R() - 0.5) * 16, sat + (R() - 0.5) * 12, lo + (hi - lo) * li); x.beginPath(); x.arc(px, py, rr, 0, 6.283); x.fill();
      if (li > 0.55 && R() < 0.5) { x.fillStyle = hsl(hue - 4, sat + 6, Math.min(70, lo + (hi - lo) * li + 9)); x.beginPath(); x.arc(px - rr * 0.3, py - rr * 0.3, rr * 0.45, 0, 6.283); x.fill(); }
    }
    if (holes) { x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < holes; i++) { const a = R() * 6.283, d = 0.55 + R() * 0.4; x.beginPath(); x.arc(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 2 + R() * 6, 0, 6.283); x.fill(); } x.globalCompositeOperation = 'source-over'; }
  }
  function conifer(x, snow) {
    const cx = 128, base = 236, top = 10, tiers = 12;
    trunk(x, cx, 255, 196, 14, 9, '#4a3626', '#2f2218');
    for (let t = 0; t < tiers; t++) {
      const f = t / (tiers - 1), y1 = base - f * (base - top - 26), y0 = y1 - (40 - f * 12), w = (1 - f) * 88 + 9;
      x.beginPath(); x.moveTo(cx + (R() - 0.5) * 4, y0 - 4);
      const n = 11;
      for (let j = 0; j <= n; j++) { const u = j / n, px = cx - w + 2 * w * u, py = y1 + Math.sin(u * Math.PI) * 5 - (j % 2 ? 4 + R() * 7 : 0); x.lineTo(px, py); }
      x.closePath();
      const g = x.createLinearGradient(cx - w, y0, cx + w, y1);
      g.addColorStop(0, snow ? '#4c6f63' : '#3d6b45'); g.addColorStop(0.45, snow ? '#2f5246' : '#28512f'); g.addColorStop(1, snow ? '#1d362e' : '#173520');
      x.fillStyle = g; x.fill();
      x.strokeStyle = snow ? 'rgba(20,40,34,.5)' : 'rgba(10,30,16,.45)'; x.lineWidth = 1.2; x.stroke();
      if (snow) {          // neige posée sur le dessus des branches
        x.fillStyle = '#eef3f6'; x.beginPath(); x.moveTo(cx, y0 - 2);
        for (let j = 0; j <= 8; j++) { const u = j / 8, px = cx - w * 0.92 + 2 * w * 0.92 * u, py = y1 - 6 - Math.sin(u * Math.PI) * 4 - (j % 2) * 3; x.lineTo(px, py); }
        x.lineTo(cx + w * 0.5, y1 - 10); x.lineTo(cx, y0 + 8); x.lineTo(cx - w * 0.5, y1 - 10); x.closePath(); x.globalAlpha = 0.85; x.fill(); x.globalAlpha = 1;
      }
    }
  }
  function paint(x, k) {
    if (k === 0) { trunk(x, 128, 255, 140, 17, 9, '#5c4532', '#3a2b1f'); x.strokeStyle = '#4a3828'; x.lineWidth = 4; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(128, 170); x.quadraticCurveTo(128 + s * 20, 140, 128 + s * 46, 112); x.stroke(); }
      crown(x, 128, 100, 106, 90, 520, 98, 36, 16, 44, 70, 5, 15); }
    else if (k === 1) { trunk(x, 128, 255, 165, 20, 12, '#54402f', '#352719'); crown(x, 128, 112, 112, 96, 560, 104, 28, 13, 38, 50, 6, 16); }
    else if (k === 2) conifer(x, false);
    else if (k === 3) { trunk(x, 128, 255, 214, 12, 8, '#5a4836', '#3a2d20'); crown(x, 128, 116, 40, 114, 360, 92, 34, 17, 43, 30, 4, 10); }
    else if (k === 4) { trunk(x, 128, 255, 70, 11, 6, '#ece8de', '#bfb9ab'); x.fillStyle = '#2a2622'; for (let i = 0; i < 16; i++) { const y = 90 + R() * 160; x.fillRect(122 + R() * 6, y, 4 + R() * 5, 2 + R() * 2); }
      crown(x, 128, 92, 82, 82, 380, 84, 38, 24, 54, 140, 4, 11); }
    else if (k === 5) crown(x, 128, 198, 114, 54, 420, 100, 32, 15, 40, 40, 5, 13);
    else if (k === 6) conifer(x, true);
    else {          // broussaille sèche
      x.strokeStyle = '#6b5a44'; x.lineWidth = 2; for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.2, l = 30 + R() * 60; x.beginPath(); x.moveTo(128 + (R() - 0.5) * 20, 254); x.lineTo(128 + Math.cos(a) * l * 1.4, 254 + Math.sin(a) * l); x.stroke(); }
      crown(x, 128, 210, 104, 42, 260, 62, 22, 22, 46, 90, 3, 9);
    }
    /* grain : petites taches claires et sombres, seulement sur l'arbre */
    x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 900; i++) { x.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,230,.07)'; x.fillRect(R() * 256, R() * 256, 1 + R() * 2, 1 + R() * 2); }
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,220,.06)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.22)');          // plus sombre au pied
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    x.globalCompositeOperation = 'source-over';
  }
  /* matériau des cartes : tournées vers la caméra autour de la verticale (dans le shader), éclairées comme le sol (normale vers le haut) */
  const BB_GLSL = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  vec3 bbB = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;
  float bbW = length( instanceMatrix[ 0 ].xyz ), bbH = length( instanceMatrix[ 1 ].xyz );
  vec3 bbR = normalize( vec3( viewMatrix[ 0 ][ 0 ], 0.0, viewMatrix[ 2 ][ 0 ] ) + vec3( 1e-5, 0.0, 0.0 ) );
  mvPosition = viewMatrix * vec4( bbB + bbR * transformed.x * bbW + vec3( 0.0, transformed.y * bbH, 0.0 ), 1.0 );
#else
  mvPosition = modelViewMatrix * mvPosition;
#endif
gl_Position = projectionMatrix * mvPosition;`;
  function bbMaterial() {
    const m = new THREE.MeshLambertMaterial({ map: atlas(), alphaTest: 0.42 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute float aSprite;\n' + sh.vertexShader
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = vec2( ( vMapUv.x + mod( aSprite, 4.0 ) ) * 0.25, ( vMapUv.y + floor( aSprite * 0.25 + 0.01 ) ) * 0.5 );\n#endif')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );\n#ifdef USE_TANGENT\n  vec3 objectTangent = vec3( tangent.xyz );\n#endif')
        .replace('#include <project_vertex>', BB_GLSL);
    };
    m.customProgramCacheKey = () => 'paysage-arbres';
    return m;
  }
  let BB_GEO = null;
  function bbGeo() { if (!BB_GEO) { BB_GEO = new THREE.PlaneGeometry(1, 1); BB_GEO.translate(0, 0.5, 0); } return BB_GEO; }

  /* =================== la grille : distance à la piste, côté, place libre =================== */
  let G = null;
  /* hauteur exacte du sol en (x, z) : mêmes triangles que le maillage du terrain (05h-tracks3.js), sinon le sol plat */
  function groundY(x, z) {
    const T = typeof TERRAIN !== 'undefined' ? TERRAIN : null;
    if (T && T.def === Track.def) {
      const gx = clamp((x - T.x0) / T.cell, 0, T.nx - 1e-6), gz = clamp((z - T.z0) / T.cell, 0, T.nz - 1e-6), i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, H = T.H, W = T.W;
      const a = H[j * W + i], b = H[j * W + i + 1], c = H[(j + 1) * W + i], e = H[(j + 1) * W + i + 1];
      return (fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : e + (c - e) * (1 - fx) + (b - e) * (1 - fz)) - 0.32;
    }
    const fy = G ? G.flatY : -0.4;
    if (!Track.hasRelief) return fy;
    /* relief sans terrain : près de la piste, côté extérieur, la pelouse monte avec la route (liftWorld) ; ailleurs, le sol plat */
    const ix = Math.round(x / 4), iz = Math.round(z / 4), key = ix * 100003 + iz; let v = RC.get(key);
    if (v === undefined) { Track.project(ix * 4, iz * 4, PJ, PJ.s); const a = Math.abs(PJ.lat) - (Track.HW + 14);
      v = PJ.lat < 0 && PJ.lat > Track.wallLat - 31 ? Math.max(0, Track.reliefAt(PJ.s) * (a <= 0 ? 1 : 1 - smooth01(a / 90))) : 0; RC.set(key, v); }
    return fy + v;
  }
  const RC = new Map(), PJ = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
  /* prepare : appelé pendant la construction du décor (04-world.js), quand tout le décor commun et celui du lieu sont posés */
  function prepare(B, S, parent) {
    G = null; RC.clear(); Paysage.last = null;
    const d = Track.def, fam = family(d), LV = S.level == null ? 2 : S.level;
    if (!fam || LV < 0 || d.noScape) return null;
    const P = FP[fam], PAL = d.pal || {}, noTrees = PAL.trees === 'none';
    SEED = 0; for (let k = 0; k < d.id.length; k++) SEED = (SEED * 31 + d.id.charCodeAt(k)) % 100003;
    rn = 7 + SEED;
    const C = LV >= 2 ? 8 : 12, MG = LV >= 2 ? 1300 : LV >= 1 ? 1050 : 800, f = {};
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    const ns = Math.ceil(Track.total / 3), PX = new Float32Array(ns), PZ = new Float32Array(ns), LXs = new Float32Array(ns), LZs = new Float32Array(ns), CO = new Float32Array(ns), CI = new Float32Array(ns), SS = new Float32Array(ns);
    const PT = CFG.pit, pitMid = (PT.entryS + PT.exitS) / 2, pitHalf = Math.abs(PT.exitS - PT.entryS) / 2, pitOn = PT.K && !PT.none;
    const deep = Math.max(PT.slabOut || 0, PT.bldOut || 0, Track.apronLat + 10);
    const lat0 = Track.standLat;
    for (let k = 0; k < ns; k++) {
      const s = k * Track.total / ns; Track.frame(s, f); PX[k] = f.x; PZ[k] = f.z; LXs[k] = f.lx; LZs[k] = f.lz; SS[k] = s;
      x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z);
      const tiers = S.standTiers(s);
      CO[k] = tiers ? -lat0 + tiers * 1.8 + 10 : Math.max(-Track.wallLat, -Barriers.outer(s)) + 2;          // rambardes variables : derrière la protection, là où elle est
      CI[k] = Math.max(Track.infLat, Barriers.inner(s)) + 2;
      if (pitOn && Math.abs(Track.wrapDelta(s, pitMid)) < pitHalf + 40) CI[k] = Math.max(CI[k], deep + 34);          // stands et paddock
    }
    x0 = Math.max(x0 - MG, -4400); x1 = Math.min(x1 + MG, 4400); z0 = Math.max(z0 - MG, -4400); z1 = Math.min(z1 + MG, 4400);
    const nx = Math.ceil((x1 - x0) / C) + 1, nz = Math.ceil((z1 - z0) / C) + 1, n = nx * nz;
    const near = new Int32Array(n).fill(-1), dist = new Float32Array(n).fill(1e9);
    const cx = (i) => x0 + (i + 0.5) * C, cz = (j) => z0 + (j + 0.5) * C;
    for (let k = 0; k < ns; k++) { const i = Math.floor((PX[k] - x0) / C), j = Math.floor((PZ[k] - z0) / C); if (i < 0 || j < 0 || i >= nx || j >= nz) continue; const c = j * nx + i, dd = Math.hypot(cx(i) - PX[k], cz(j) - PZ[k]); if (dd < dist[c]) { dist[c] = dd; near[c] = k; } }
    /* plus proche échantillon de piste pour chaque case (propagation en deux passes, 8 voisins) */
    const relax = (c, i, j, nb) => { const k = near[nb]; if (k < 0) return; const dd = Math.hypot(cx(i) - PX[k], cz(j) - PZ[k]); if (dd < dist[c]) { dist[c] = dd; near[c] = k; } };
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = j * nx + i; if (i > 0) relax(c, i, j, c - 1); if (j > 0) { relax(c, i, j, c - nx); if (i > 0) relax(c, i, j, c - nx - 1); if (i < nx - 1) relax(c, i, j, c - nx + 1); } }
      for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const c = j * nx + i; if (i < nx - 1) relax(c, i, j, c + 1); if (j < nz - 1) { relax(c, i, j, c + nx); if (i < nx - 1) relax(c, i, j, c + nx + 1); if (i > 0) relax(c, i, j, c + nx - 1); } }
    }
    /* marge : mètres au-delà de la zone gardée (barrière, tribunes, stands) ; côté +1 : intérieur (gauche) */
    const marg = new Float32Array(n), side = new Int8Array(n), block = new Uint8Array(n), use = new Uint8Array(n);
    for (let c = 0; c < n; c++) { const k = near[c]; if (k < 0) { marg[c] = 1e4; continue; } const i = c % nx, j = (c / nx) | 0, lat = (cx(i) - PX[k]) * LXs[k] + (cz(j) - PZ[k]) * LZs[k]; side[c] = lat >= 0 ? 1 : -1; marg[c] = dist[c] - (lat >= 0 ? CI[k] : CO[k]); }
    /* intérieur de la boucle (règle pair-impair, ligne par ligne) */
    const inside = new Uint8Array(n);
    for (let j = 0; j < nz; j++) { const z = cz(j), xs = [];
      for (let k = 0; k < ns; k++) { const k2 = (k + 1) % ns, za = PZ[k], zb = PZ[k2]; if ((za <= z) !== (zb <= z)) xs.push(PX[k] + (z - za) / (zb - za) * (PX[k2] - PX[k])); }
      xs.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xs.length; q += 2) { const ia = Math.max(0, Math.ceil((xs[q] - x0) / C - 0.5)), ib = Math.min(nx - 1, Math.floor((xs[q + 1] - x0) / C - 0.5)); for (let i = ia; i <= ib; i++) inside[j * nx + i] = 1; } }
    const cellOf = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
    /* occupation : tout objet déjà posé (sommet à plus de 40 cm au-dessus du sol de la piste) bloque sa case et ses voisines */
    const occ = (x, z, r) => { const ia = Math.floor((x - r - x0) / C), ib = Math.floor((x + r - x0) / C), ja = Math.floor((z - r - z0) / C), jb = Math.floor((z + r - z0) / C);
      for (let j = Math.max(0, ja); j <= Math.min(nz - 1, jb); j++) for (let i = Math.max(0, ia); i <= Math.min(nx - 1, ib); i++) block[j * nx + i] |= 1; };
    /* un triangle couvre toutes les cases sous lui (points tous les 4 m), plus 3 m autour : un mur, un toit, une place, un lac gelé */
    const tri = (ax, az, bx, bz, qx, qz) => {
      const mnx = Math.min(ax, bx, qx), mxx = Math.max(ax, bx, qx), mnz = Math.min(az, bz, qz), mxz = Math.max(az, bz, qz);
      if (mxx - mnx < 6 && mxz - mnz < 6) { occ((ax + bx + qx) / 3, (az + bz + qz) / 3, 3); return; }
      const d = (bz - qz) * (ax - qx) + (qx - bx) * (az - qz); if (Math.abs(d) < 1e-6) return;
      for (let z = mnz; z <= mxz + 0.01; z += 4) for (let x = mnx; x <= mxx + 0.01; x += 4) {
        const l1 = ((bz - qz) * (x - qx) + (qx - bx) * (z - qz)) / d, l2 = ((qz - az) * (x - qx) + (ax - qx) * (z - qz)) / d; if (l1 >= -0.05 && l2 >= -0.05 && l1 + l2 <= 1.05) occ(x, z, 3); }
    };
    for (let q = 0; q < B.p.length; q += 9) { if (Math.max(B.p[q + 1], B.p[q + 4], B.p[q + 7]) < 0) continue;          // (la pelouse, sous 0, reste libre)
      tri(B.p[q], B.p[q + 2], B.p[q + 3], B.p[q + 5], B.p[q + 6], B.p[q + 8]); }
    /* les objets que le décor du lieu a ajoutés à part (lac gelé, téléphérique, bâtiments, flaques…) ; pas le sol ni la mer (plus de 2,5 km) */
    if (parent) { parent.updateMatrixWorld(true); const V = new THREE.Vector3(), M4 = new THREE.Matrix4(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
      parent.traverse((o) => {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        const sc = o.matrixWorld.getMaxScaleOnAxis(), rad = g.boundingSphere.radius * sc; if (rad > 2500) return;
        if (o.isInstancedMesh) { for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, M4); V.setFromMatrixPosition(M4).applyMatrix4(o.matrixWorld); occ(V.x, V.z, Math.min(rad * M4.getMaxScaleOnAxis(), 30) + 2); } return; }
        const P = g.attributes.position, I = g.index, n = I ? I.count : P.count; if (n > 600000) return;
        for (let k = 0; k + 2 < n; k += 3) { const a = I ? I.getX(k) : k, b = I ? I.getX(k + 1) : k + 1, c = I ? I.getX(k + 2) : k + 2;
          V.fromBufferAttribute(P, a).applyMatrix4(o.matrixWorld); V2.fromBufferAttribute(P, b).applyMatrix4(o.matrixWorld); V3.fromBufferAttribute(P, c).applyMatrix4(o.matrixWorld); tri(V.x, V.z, V2.x, V2.z, V3.x, V3.z); }
      }); }
    /* eau et reliefs : lac de l'infield, mer, rivière de la gorge, montagnes du fond */
    const lake = !(d.id === 'roval' || d.noLake || d.id === 'road'), lr = clamp(Track.R1 * 0.3, 22, 60);
    let seaN = null; if (d.theme === 'sea') { const f0 = Track.frame(0, {}), dd = shoreDist(f0, 70); seaN = { x: f0.x - f0.lx * dd, z: f0.z - f0.lz * dd, nx: -f0.lx, nz: -f0.lz }; }
    const pitZ = typeof pitFootprint === 'function' ? pitFootprint() : null, eau = Decors.masque();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const c = j * nx + i, x = cx(i), z = cz(j);
      if (lake && (x / (2.3 * lr + 18)) ** 2 + (z / (lr + 18)) ** 2 < 1) block[c] |= 2;
      if (seaN && (x - seaN.x) * seaN.nx + (z - seaN.z) * seaN.nz > -12) block[c] |= 2;
      if (typeof trackGorge === 'function' && trackGorge(x, z)) block[c] |= 2;
      if (eau && eau(x, z)) block[c] |= 2;
      if (marg[c] < 60 && pitZ && pitZ(x, z)) block[c] |= 4;
      for (const m of MOUNTS) if ((x - m[0]) ** 2 + (z - m[1]) ** 2 < (m[2] * 0.8) ** 2) block[c] |= 8;
    }
    G = { d, fam, P, LV, C, x0, z0, nx, nz, n, near, dist, marg, side, block, use, inside, cellOf, PX, PZ, LXs, LZs, SS, ns, noTrees, PAL,
      flatY: d.terrain ? -1.6 : -0.4, oval: d.bankDeg > 0 && !d.segs.some((q) => q[0] === 'A' && q[1] < 0), lake, lr };
    return G;
  }
  /* montagnes du fond (04-world.js les y range) : rien n'est posé dessous */
  let MOUNTS = [];
  function mountains(list) { MOUNTS = list; }

  /* =================== construction =================== */
  /* géométries unitaires non indexées (GeoBuilder.addGeo n'a plus à les convertir) */
  let U = null;
  function unit() {
    if (U) return U;
    const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); box.translate(0, 0.5, 0);
    const roof = new THREE.BufferGeometry(), rp = [-0.5, 0, -0.5, 0, 1, 0.5, 0, 1, -0.5, -0.5, 0, -0.5, -0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, 0.5, 0, 1, -0.5, 0, 1, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5, -0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5];          // faces tournées vers le dehors, et le dessous fermé (avant : tournées vers le dedans, on voyait à travers le toit depuis le haut)
    roof.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1).toNonIndexed(); cyl.translate(0, 0.5, 0);
    const cone = new THREE.ConeGeometry(0.5, 1, 10, 1).toNonIndexed(); cone.translate(0, 0.5, 0);
    const pyr = new THREE.ConeGeometry(0.71, 1, 4, 1).toNonIndexed(); pyr.rotateY(Math.PI / 4); pyr.translate(0, 0.5, 0);
    const dome = new THREE.SphereGeometry(0.5, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
    const rock = new THREE.DodecahedronGeometry(1, 0).toNonIndexed(), tow = new THREE.CylinderGeometry(0.5, 1, 1, 12, 1, true).toNonIndexed(); tow.translate(0, 0.5, 0);
    return (U = { box, roof, cyl, cone, pyr, dome, rock, tow });
  }
  const MT = new THREE.Matrix4(), QT = new THREE.Quaternion(), VT = new THREE.Vector3(), ST = new THREE.Vector3(), YA = new THREE.Vector3(0, 1, 0);
  const put = (B, g, x, y, z, sx, sy, sz, rot, col) => { QT.setFromAxisAngle(YA, rot || 0); MT.compose(VT.set(x, y, z), QT, ST.set(sx, sy, sz)); B.addGeo(g, MT, typeof col === 'function' ? col : () => col, 0); };
  /* point local (lx le long de la largeur, lz le long de la profondeur) d'un objet tourné de rot autour de la verticale */
  const loc = (x, z, rot, lx, lz) => [x + lx * Math.cos(rot) + lz * Math.sin(rot), z - lx * Math.sin(rot) + lz * Math.cos(rot)];
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  /* sol sous une emprise : le plus bas des coins (on enterre le pied plutôt que de laisser flotter un coin) ; NaN si trop pentu */
  function footY(x, z, rot, w, d, maxSlope) {
    let lo = 1e9, hi = -1e9; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const p = loc(x, z, rot, a * w / 2, b * d / 2), y = groundY(p[0], p[1]); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    return hi - lo > (maxSlope || 0.22) * Math.max(w, d) ? NaN : lo;
  }
  /* une maison : murs, toit à deux pans (faîte le long de la profondeur), fenêtres et porte, cheminée */
  function house(B, x, z, rot, w, d, h, wall, roof, o) {
    o = o || {}; const y = footY(x, z, rot, w + 1, d + 1, o.slope); if (!isFinite(y)) return false; const u = unit(), sink = 1.2;
    put(B, u.box, x, y - sink, z, w, h + sink, d, rot, wall);
    const rh = o.flat ? 0.5 : (o.rh || w * 0.42);
    if (o.flat) put(B, u.box, x, y + h, z, w + 0.4, rh, d + 0.4, rot, roof);
    else put(B, u.roof, x, y + h, z, w + (o.over || 0.9), rh, d + (o.over || 0.9), rot, (cx, cy, cz, nx, ny) => (ny < -0.2 ? shade(roof, 0.55) : Math.abs(ny) < 0.2 ? wall : roof));
    if (o.win !== false) {          // fenêtres sur les longs côtés, porte au pignon
      const WIN = o.winCol || rgb(0x2b3442), nw = Math.max(1, Math.floor(d / 3.6)), fl = Math.max(1, Math.round(h / 3));
      for (const sd of [-1, 1]) for (let k = 0; k < nw; k++) for (let fy = 0; fy < fl; fy++) {
        const lz = -d / 2 + (k + 0.5) * d / nw, lx = sd * (w / 2 + 0.04), yb = y + 0.9 + fy * 3, a = loc(x, z, rot, lx, lz - 0.55), b = loc(x, z, rot, lx, lz + 0.55);
        B.quad([a[0], yb, a[1]], [b[0], yb, b[1]], [b[0], yb + 1.25, b[1]], [a[0], yb + 1.25, a[1]], WIN, [Math.cos(rot) * sd, 0, -Math.sin(rot) * sd]);
      }
      const a = loc(x, z, rot, -0.55, d / 2 + 0.04), b = loc(x, z, rot, 0.55, d / 2 + 0.04);
      B.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 2.1, b[1]], [a[0], y + 2.1, a[1]], o.door || rgb(0x5a3b28), [Math.sin(rot), 0, Math.cos(rot)]);
    }
    if (o.chim) { const p = loc(x, z, rot, w * 0.22, -d * 0.25); put(B, u.box, p[0], y + h + rh * 0.3, p[1], 0.8, rh * 0.9, 0.8, rot, shade(wall, 0.8)); }
    return true;
  }
  /* champs : bandes de sillons qui suivent le sol (subdivisées tous les ~16 m) */
  function fieldRect(F, x, z, rot, L, W, cols, rowW, far) {
    const T = typeof TERRAIN !== 'undefined' && TERRAIN && TERRAIN.def === Track.def ? TERRAIN : null, sl = (T ? Math.max(16, T.cell * 2) : Track.hasRelief ? 24 : 1e9) * (far ? 2 : 1);          // sur le plat, une seule bande
    const nr = Math.max(1, Math.round(W / rowW)), seg = Math.max(1, Math.round(L / sl)), rw = W / nr;
    for (let r = 0; r < nr; r++) {
      const col = cols[r % cols.length], la = -W / 2 + r * rw, lb = la + rw;
      for (let k = 0; k < seg; k++) {
        const za = -L / 2 + k * L / seg, zb = za + L / seg, p = [loc(x, z, rot, la, za), loc(x, z, rot, lb, za), loc(x, z, rot, lb, zb), loc(x, z, rot, la, zb)];
        const v = p.map((q) => [q[0], groundY(q[0], q[1]) + 0.1, q[1]]); F.quad(v[0], v[1], v[2], v[3], col, [0, 1, 0]);
      }
    }
  }
  /* ruban (route, parking) le long d'une polyligne */
  function ribbon(F, pts, w, col, yOff) {
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, px = -dz / l * w / 2, pz = dx / l * w / 2;
      const v = [[ax + px, az + pz], [ax - px, az - pz], [bx - px, bz - pz], [bx + px, bz + pz]].map((q) => [q[0], groundY(q[0], q[1]) + (yOff || 0.16), q[1]]);
      F.quad(v[0], v[1], v[2], v[3], col, [0, 1, 0]);
    }
  }

  function build(parent) {
    if (!G || G.d !== Track.def) return null;
    const t0 = performance.now(), { P, LV, C, nx, nz, marg, block, use, inside, cellOf, fam } = G, x0 = G.x0, z0 = G.z0;
    const cx = (i) => x0 + (i + 0.5) * C, cz = (j) => z0 + (j + 0.5) * C;
    const at = (x, z) => cellOf(x, z);
    const free = (x, z, m, u) => { const c = at(x, z); return c >= 0 && marg[c] >= m && !block[c] && (u === undefined ? !use[c] : use[c] === u); };
    const claim = (x, z, r, u) => { const ia = Math.floor((x - r - x0) / C), ib = Math.floor((x + r - x0) / C), ja = Math.floor((z - r - z0) / C), jb = Math.floor((z + r - z0) / C);
      for (let j = Math.max(0, ja); j <= Math.min(nz - 1, jb); j++) for (let i = Math.max(0, ia); i <= Math.min(nx - 1, ib); i++) if (!use[j * nx + i]) use[j * nx + i] = u; };
    const areaFree = (x, z, r, m) => { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) if (!free(x + a * r, z + b * r, m)) return false; return true; };
    const B = new GeoBuilder(), F = new GeoBuilder(), Bt = [], k3 = [0.35, 0.6, 0.85, 1][LV];
    const trees = new Map();          // tuiles de 500 m → { p, s, c, k }
    const tree = (x, z, sp, h, tint) => {
      if ((G.noTrees && sp !== 7) || !Tribunes.treeOk(x, z, h * 0.3)) return; const y = groundY(x, z) - 0.25, key = Math.floor(x / 500) + ',' + Math.floor(z / 500); let t = trees.get(key); if (!t) trees.set(key, t = { p: [], s: [], c: [], k: [] });
      const S = h / SP[sp].f; t.p.push(x, y, z); t.s.push(S); t.k.push(sp); t.c.push(tint[0], tint[1], tint[2]);
    };
    const tint = (k) => { const a = 0.82 + R() * 0.3, y = (R() - 0.4) * 0.12; return k === 6 ? [a + 0.06, a + 0.06, a + 0.08] : [a + y, a + y * 0.5, a - y * 0.4]; };
    const pickSp = (x, z) => { const mix = P.mix; if (!mix.length) return -1; const v = vnoise(x / 240 + 50, z / 240 - 20) * 0.75 + R() * 0.25; let tot = 0; for (const m of mix) tot += m[1]; let a = v * tot; for (const m of mix) { a -= m[1]; if (a <= 0) return m[0]; } return mix[mix.length - 1][0]; };
    const treeAt = (x, z, sp, hk) => { if (sp < 0) return; const s = SP[sp]; tree(x, z, sp, (s.h[0] + R() * s.h[1]) * (hk || 1), tint(sp)); };
    const snowy = !!P.snowy, area = (G.nx * G.nz * C * C) / 1e6;
    const WALLS = fam === 'desert' ? [rgb(0xd8b98c), rgb(0xcfae80), rgb(0xe2c9a2)] : snowy || P.chalet ? [rgb(0x8a5a3a), rgb(0x7a4e32), rgb(0xa06a44)] : [rgb(0xeee6d6), rgb(0xe6dcc6), rgb(0xd9d2c4), rgb(0xf2ece0), rgb(0xd6c2a4), rgb(0xc9c3b8)];
    const ROOFS = snowy ? [rgb(0xf2f5f8)] : P.chalet ? [rgb(0x5a5048), rgb(0x4a4540)] : fam === 'desert' ? [rgb(0xc9a678)] : [rgb(0x9a4a32), rgb(0xa85a3a), rgb(0x5a5f68), rgb(0x8a3f2c), rgb(0x6b6f78)];
    const pick = (a) => a[Math.floor(R() * a.length) % a.length];
    /* candidats : points au hasard, loin de la piste entre m0 et m1 mètres, sur une case libre */
    const spots = (count, m0, m1, gap, taken) => { const out = []; for (let t = 0; t < count * 40 && out.length < count; t++) {
      const x = x0 + R() * G.nx * C, z = z0 + R() * G.nz * C, c = at(x, z); if (c < 0 || block[c] || use[c] || marg[c] < m0 || marg[c] > m1) continue;
      if (taken.concat(out).some((q) => Math.hypot(q[0] - x, q[1] - z) < gap)) continue; out.push([x, z]); } return out; };
    const towns = [], roads = [], out = new THREE.Group(); out.name = 'paysage';
    const kit = { B, F, G, P, LV, at, free, claim, areaFree, treeAt, roads, out, info: {} }; Decors.avant(kit);          // ce que le nom du circuit promet, et les quartiers des villes : le reste du pays se range autour
    /* ---------- villages ---------- */
    if (P.villages && LV >= 0) {
      const nv = clampI(Math.round(area * 0.12 * P.villages), 1, LV >= 2 ? 5 : 3);
      for (const [vx, vz] of spots(nv, 180, 1100, 650, [])) {
        const Rv = (85 + R() * 70) * (P.chalet || fam === 'desert' ? 0.7 : 1), th = R() * Math.PI, streets = [th, th + Math.PI / 2 + (R() - 0.5) * 0.5].concat(R() < 0.5 ? [th + Math.PI * 0.25] : []);
        towns.push([vx, vz, Rv]); let nh = 0;
        for (const a of streets) {
          const dx = Math.cos(a), dz = Math.sin(a), pts = []; for (let t = -Rv; t <= Rv; t += 12) pts.push([vx + dx * t, vz + dz * t]);
          const ok = pts.filter((q) => free(q[0], q[1], 90) || (at(q[0], q[1]) >= 0 && use[at(q[0], q[1])] === 3));
          if (ok.length < pts.length * 0.7) continue; roads.push({ pts: ok, w: 5, town: true }); for (const q of ok) claim(q[0], q[1], 4, 3);
          for (let t = -Rv + 10; t <= Rv - 8; t += 13 + R() * 6) for (const sd of [-1, 1]) {
            if (Math.abs(t) < 14 && streets[0] === a) continue;          // la place de l'église
            const w = 7 + R() * 4, dd = 8 + R() * 5, off = 6.5 + dd / 2 + R() * 2, hx = vx + dx * t - dz * sd * off, hz = vz + dz * t + dx * sd * off;
            if (!areaFree(hx, hz, Math.max(w, dd) * 0.6, 80) && !(at(hx, hz) >= 0 && use[at(hx, hz)] === 3 && marg[at(hx, hz)] > 80 && !block[at(hx, hz)])) continue;
            const rot = Math.atan2(dx, dz) + (sd > 0 ? Math.PI / 2 : -Math.PI / 2);          // pignon (porte) vers la rue
            if (house(B, hx, hz, rot, w, dd, P.chalet ? 5.5 : fam === 'desert' ? 3.2 : 5 + R() * 3.5, pick(WALLS), pick(ROOFS), { flat: fam === 'desert', chim: !P.chalet && fam !== 'desert' && R() < 0.5, over: P.chalet ? 2.2 : 0.9, rh: P.chalet ? w * 0.36 : undefined })) {
              nh++; claim(hx, hz, 9, 3);
              if (LV >= 1 && !G.noTrees && R() < 0.55) { const g = loc(hx, hz, rot, (R() - 0.5) * w, -dd / 2 - 5 - R() * 4); if (free(g[0], g[1], 60, 3) || free(g[0], g[1], 60)) treeAt(g[0], g[1], R() < 0.6 ? 5 : pickSp(g[0], g[1]), 0.9); }
            }
          }
        }
        if (nh > 3 && fam !== 'desert') {          // église : nef, clocher, flèche
          const rot = th, y = footY(vx, vz, rot, 12, 24);
          if (isFinite(y)) { const u = unit(), stone = snowy ? rgb(0xd8d2c8) : rgb(0xd6ccb8), sl = snowy ? rgb(0xf0f3f6) : rgb(0x5a5f68);
            put(B, u.box, vx, y - 1, vz, 10, 10, 22, rot, stone); put(B, u.roof, vx, y + 9, vz, 11, 5, 23, rot, (a, b, c, nX, nY) => (Math.abs(nY) < 0.2 ? stone : sl));
            const tp = loc(vx, vz, rot, 0, -13); put(B, u.box, tp[0], y - 1, tp[1], 5.5, 23, 5.5, rot, stone); put(B, u.pyr, tp[0], y + 22, tp[1], 6, 11, 6, rot, sl); claim(vx, vz, 18, 3); }
        }
      }
    }
    /* ---------- fermes (chalets en montagne, ranchs au désert) ---------- */
    if (P.farms && LV >= 0) {
      const nf = clampI(Math.round(area * 0.35 * P.farms), 1, [3, 6, 9, 12][LV]);
      for (const [fx, fz] of spots(nf, 110, 1200, 260, towns)) {
        const rot = R() * Math.PI * 2, u = unit();
        if (!house(B, fx, fz, rot, 9 + R() * 3, 12 + R() * 4, P.chalet ? 6 : fam === 'desert' ? 3.4 : 6, pick(WALLS), pick(ROOFS), { flat: fam === 'desert', chim: !P.chalet && fam !== 'desert', over: P.chalet ? 2.4 : 0.9 })) continue;
        claim(fx, fz, 40, 6);
        const bp = loc(fx, fz, rot, 22, 6), barn = P.chalet ? rgb(0x6f4a30) : fam === 'desert' ? rgb(0xb89a70) : R() < 0.5 ? rgb(0x9a3a2a) : rgb(0x7a6a58);
        house(B, bp[0], bp[1], rot, 14, 24, 7, barn, P.chalet || snowy ? pick(ROOFS) : rgb(0x5a5f66), { win: false, rh: 6 });
        if (fam === 'country' || fam === 'sea' || fam === 'dry') {
          const sp = loc(fx, fz, rot, 34, -6), y = groundY(sp[0], sp[1]); put(B, u.cyl, sp[0], y - 0.5, sp[1], 6, 16, 6, 0, rgb(0xc8ccd2)); put(B, u.dome, sp[0], y + 15.5, sp[1], 6, 3, 6, 0, rgb(0xaab0b8));
          if (LV >= 1) for (let k = 0; k < 8; k++) { const q = loc(fx, fz, rot, -14 - (k % 4) * 2.2, 14 + Math.floor(k / 4) * 2.4); const yy = groundY(q[0], q[1]); QT.setFromEuler(new THREE.Euler(Math.PI / 2, rot, 0, 'YXZ')); MT.compose(VT.set(q[0], yy + 0.7, q[1]), QT, ST.set(1.5, 1.4, 1.5)); B.addGeo(u.cyl, MT, () => rgb(0xd8c06a), 0); }
        }
        if (!G.noTrees) for (let k = 0; k < (LV >= 2 ? 5 : 2); k++) { const q = loc(fx, fz, rot, -18 + R() * 50, -18 - R() * 14); if (free(q[0], q[1], 60) || free(q[0], q[1], 60, 6)) treeAt(q[0], q[1], pickSp(q[0], q[1]) < 0 ? 0 : pickSp(q[0], q[1])); }
      }
    }
    /* ---------- routes : de chaque village vers le large (elles contournent la piste) ---------- */
    if (!P.bati) {
      const grow = (sx, sz, ang, len, w) => { const pts = [[sx, sz]]; let x = sx, z = sz, a = ang, bend = 0;
        for (let t = 0; t < len; t += 24) {
          bend = bend * 0.8 + (R() - 0.5) * 0.18; a += bend;
          let best = null; for (const da of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) { const nxp = x + Math.cos(a + da) * 24, nzp = z + Math.sin(a + da) * 24, c = at(nxp, nzp); if (c < 0) { best = null; break; } if (marg[c] >= 45 && !(block[c] & 10)) { best = [nxp, nzp, a + da]; break; } }
          if (!best) break; [x, z, a] = best; pts.push([x, z]);
        }
        if (pts.length > 3) { roads.push({ pts, w }); for (const q of pts) claim(q[0], q[1], 5, 4); } return pts; };
      for (const [vx, vz] of towns) { const c = at(vx, vz), k = G.near[c], ax = vx - G.PX[k], az = vz - G.PZ[k]; grow(vx, vz, Math.atan2(az, ax), 2600, 6); grow(vx, vz, Math.atan2(az, ax) + Math.PI * (0.6 + R() * 0.5), 1600, 6); }
      if (!towns.length && LV >= 1) { const sp = spots(1, 120, 400, 0, []); if (sp.length) { const [vx, vz] = sp[0], k = G.near[at(vx, vz)]; grow(vx, vz, Math.atan2(vz - G.PZ[k], vx - G.PX[k]), 2400, 6); } }
    }
    /* ---------- parking derrière la grande tribune ; camping-cars dans l'infield des ovales ---------- */
    const carCols = [0xd62839, 0x1d6fd8, 0xf2f4f7, 0x2a2f3a, 0x8a929e, 0xc9ced8, 0x2a9d5c, 0xf2b134, 0x5a3a8a, 0x7a1a1a].map(rgb);
    const parkLot = (sx, sz, ux, uz, L, D, kind) => {          // rectangle : coin (sx, sz), le long de (ux, uz) sur L m, profondeur D m vers la normale
      const vx = -uz, vz = ux, rot = Math.atan2(ux, uz), u = unit(); let nCar = 0;
      const lotCol = kind === 'rv' ? rgb(0x7f9a5a) : rgb(0x4d525a);
      for (let a = 0; a < L; a += 12) for (let b = 0; b < D; b += 12) { const p = [sx + ux * a + vx * b, sz + uz * a + vz * b], q = [sx + ux * (a + 12) + vx * (b + 12), sz + uz * (a + 12) + vz * (b + 12)]; if (!free((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0, 5)) continue;
        const c4 = [p, [sx + ux * (a + 12) + vx * b, sz + uz * (a + 12) + vz * b], q, [sx + ux * a + vx * (b + 12), sz + uz * a + vz * (b + 12)]].map((r) => [r[0], groundY(r[0], r[1]) + 0.12, r[1]]); if (kind !== 'rv') F.quad(c4[0], c4[1], c4[2], c4[3], lotCol, [0, 1, 0]); }
      const rowGap = kind === 'rv' ? 16 : 7, slot = kind === 'rv' ? 11 : 2.9;
      for (let b = 4; b < D - 3; b += rowGap) for (let a = 3; a < L - 3; a += slot) {
        if (R() < (kind === 'rv' ? 0.3 : 0.18)) continue; const x = sx + ux * a + vx * b, z = sz + uz * a + vz * b; if (!free(x, z, 0, 5)) continue; const y = groundY(x, z), col = pick(carCols);
        if (kind === 'rv') { put(B, u.box, x, y + 0.3, z, 2.5, 3.0, 8, rot + Math.PI / 2, rgb(0xeef0f2)); put(B, u.box, x, y + 1.4, z, 2.56, 0.5, 8.06, rot + Math.PI / 2, col); const aw = loc(x, z, rot + Math.PI / 2, 2.4, 0); put(B, u.box, aw[0], y + 2.6, aw[1], 2.4, 0.12, 5, rot + Math.PI / 2, col); nCar++; }
        else { put(B, u.box, x, y + 0.25, z, 1.8, 0.75, 4.3, rot + Math.PI / 2 * 0, col); put(B, u.box, x, y + 1.0, z - 0, 1.6, 0.55, 2.3, rot, shade(col, 0.45)); nCar++; }
      }
      return nCar;
    };
    if (LV >= 1 && !P.bati) {
      const st = (Track.stands || [])[0];
      if (st) {          // la grande tribune : sur la ligne droite des stands, côté extérieur
        const sA = st[0], sB = st[1], f = Track.frame((sA + sB) / 2, {}), L = Math.min(sB - sA, 360), m0 = (() => { let best = null; for (let off = 0; off < 140; off += 8) { const x = f.x - f.lx * (-Track.wallLat + 40 + off), z = f.z - f.lz * (-Track.wallLat + 40 + off), c = at(x, z); if (c >= 0 && marg[c] > 4 && !block[c] && !use[c]) { best = off; break; } } return best; })();
        if (m0 != null) { const lat = -Track.wallLat + 40 + m0, ux = Math.sin(f.th), uz = Math.cos(f.th), sx = f.x - f.lx * lat - ux * L / 2, sz = f.z - f.lz * lat - uz * L / 2;
          for (let a = 0; a < L; a += 12) for (let b = 0; b < 70; b += 12) { const x = sx + ux * a - f.lx * b, z = sz + uz * a - f.lz * b, c = at(x, z); if (c >= 0 && marg[c] > 2 && !block[c] && !use[c]) use[c] = 5; }
          parkLot(sx, sz, ux, uz, L, 70, 'car'); roads.push({ pts: [[sx + ux * L / 2 - f.lx * 70, sz + uz * L / 2 - f.lz * 70], [sx + ux * L / 2 - f.lx * 160, sz + uz * L / 2 - f.lz * 160]], w: 7 }); }
      }
      if (G.oval && G.lake) {          // ovale : camping-cars des deux côtés du lac
        const f = Track.frame(0, {}), ux = Math.sin(f.th), uz = Math.cos(f.th), lw = 2.3 * G.lr + 30;
        for (const sd of [-1, 1]) { const L = Math.min(Track.L * 0.55, 420), D = 60, cxp = sd * (lw + 10), sx = cxp * ux - ux * 0 - L / 2 * ux - f.lx * D / 2 * 0, sz = cxp * uz - L / 2 * uz;
          for (let a = 0; a < L; a += 12) for (let b = -D / 2; b < D / 2; b += 12) { const x = sx + ux * a + f.lx * b, z = sz + uz * a + f.lz * b, c = at(x, z); if (c >= 0 && marg[c] > 10 && !block[c] && !use[c] && G.inside[c]) use[c] = 5; }
          parkLot(sx - f.lx * D / 2, sz - f.lz * D / 2, ux, uz, L, D, 'rv'); }
      }
    }
    /* ---------- champs, prés et vignes : une mosaïque continue (parcelles de 80 à 190 m, chemins de 6 m entre elles) ---------- */
    const hedges = [];
    const claimRect = (x, z, rot, L, W, u) => {          // marque les cases du rectangle (L le long de rot, W en travers)
      const r = Math.hypot(L, W) / 2, ia = Math.floor((x - r - x0) / C), ib = Math.floor((x + r - x0) / C), ja = Math.floor((z - r - z0) / C), jb = Math.floor((z + r - z0) / C), cs = Math.cos(rot), sn = Math.sin(rot);
      for (let j = Math.max(0, ja); j <= Math.min(nz - 1, jb); j++) for (let i = Math.max(0, ia); i <= Math.min(nx - 1, ib); i++) {
        const dx = cx(i) - x, dz = cz(j) - z, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs; if (Math.abs(lx) <= W / 2 && Math.abs(lz) <= L / 2 && !use[j * nx + i]) use[j * nx + i] = u; } };
    if (P.fields && LV >= 0) {
      const phi = hv(3, 5) * Math.PI, ux = Math.cos(phi), uz = Math.sin(phi), vx = -uz, vz = ux, ext = Math.hypot(G.nx, G.nz) * C / 2, mx = x0 + G.nx * C / 2, mz = z0 + G.nz * C / 2;
      const cut = (span, a, b) => { const o = [-span]; while (o[o.length - 1] < span) o.push(o[o.length - 1] + a + R() * b); return o; };
      const U1 = cut(ext, 80, 110), V1 = cut(ext, 70, 80), hills = Track.def.theme === 'hills' || Track.def.theme === 'country';
      const CROPS = P.vignes ? [['vine', 5], ['wheat', 1.5], ['hay', 1.5], ['meadow', 1]] : P.dry ? [['hay', 3], ['wheat', 2.5], ['barley', 1.5], ['plow', 1], ['meadow', 1], ['vine', 1.4]] : P.crops ? [['meadow', 3], ['hay', 1.5], ['wheat', 3], ['barley', 2], ['plow', 2], ['corn', 1.5], ['colza', 0.7]].concat(hills ? [['vine', 1.6]] : []) : [['meadow', 2], ['hay', 1]];
      const INNER = [['meadow', 4], ['hay', 1]];          // dans l'infield : des prés fauchés, pas de cultures
      const pal = rgb(G.PAL.ground || 0x3a9b57), mix2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      const g0 = fam === 'dry' ? rgb(0xa8a466) : fam === 'mountain' ? rgb(0x7f9e55) : fam === 'forest' ? rgb(0x6f9448) : rgb(0x6d9c4c);
      const mw = mix2(pal, g0, 0.45);
      const C3 = { meadow: [mw, shade(mw, 0.93)], hay: [mix2(mw, rgb(0xa9b065), 0.55), mix2(mw, rgb(0x9ea65c), 0.5)], wheat: [rgb(0xcdb56c), rgb(0xc2aa60)], barley: [rgb(0xbdb67a), rgb(0xb3ac70)],
        plow: [rgb(0x7d6146), rgb(0x6d5440)], corn: [rgb(0x5d8a37), rgb(0x4c7630)], colza: [rgb(0xd9c93c), rgb(0xcfbf36)], vine: [rgb(0x9a7c58), rgb(0x5f7a3a)] };
      const ROW = { meadow: 9, hay: 6, wheat: 4, barley: 4, plow: 2.4, corn: 2.2, colza: 5, vine: 2.6 }, u = unit();
      let nFields = 0;
      for (let a = 0; a + 1 < U1.length; a++) for (let b = 0; b + 1 < V1.length; b++) {
        const ua = U1[a] + 3, ub = U1[a + 1] - 3, va = V1[b] + 3, vb = V1[b + 1] - 3, cu = (ua + ub) / 2, cv = (va + vb) / 2, x = mx + ux * cu + vx * cv, z = mz + uz * cu + vz * cv, L = ub - ua, W = vb - va;
        let ok = true; for (const [p, q] of [[0, 0], [-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42], [0, 0.42], [0, -0.42], [0.42, 0], [-0.42, 0]]) { const xx = x + ux * p * L + vx * q * W, zz = z + uz * p * L + vz * q * W; if (!free(xx, zz, 16)) { ok = false; break; } } if (!ok) continue;
        if (fbm(x / 420 + 7, z / 420 - 3) > (fam === 'forest' || fam === 'park' ? 0.5 : 0.72)) continue;          // la forêt garde ses clairières
        const list = G.inside[at(x, z)] ? INNER : CROPS; let tot = 0; for (const c of list) tot += c[1]; let r = R() * tot, crop = 'meadow'; for (const c of list) { r -= c[1]; if (r <= 0) { crop = c[0]; break; } }
        const far = marg[at(x, z)] > 450, alongU = crop === 'vine' || R() < 0.5, rowW = (LV >= 3 ? ROW[crop] : LV >= 2 ? ROW[crop] * 2.5 : LV >= 1 ? Math.max(ROW[crop] * 2, 9) : 1e3) * (far ? 2.5 : 1);
        /* les sillons suivent l'un ou l'autre côté de la parcelle (loin de la piste : moins de sillons, plus larges) */
        if (alongU) fieldRect(F, x, z, Math.atan2(ux, uz), L, W, C3[crop], rowW, far); else fieldRect(F, x, z, Math.atan2(vx, vz), W, L, C3[crop], rowW, far);
        if (crop === 'vine' && LV >= 2) for (let q = -W / 2 + 1.3; q < W / 2 - 1; q += far ? 10.4 : LV >= 3 && !P.vignes ? 2.6 : 5.2) for (let p = -L / 2 + 2; p < L / 2 - 10; p += 18) {          // rangs de vigne ; un sur deux au pays des vignes, un sur quatre au loin (12 triangles par botte de rang)
          const xx = x + ux * (p + 8) + vx * q, zz = z + uz * (p + 8) + vz * q; put(B, u.box, xx, groundY(xx, zz) - 0.1, zz, 0.8, 1.35, 16, Math.atan2(ux, uz), rgb(0x3f6a2e)); }
        if ((crop === 'hay' || (crop === 'wheat' && R() < 0.3)) && LV >= 2) for (let k = 0; k < 4 + R() * 10; k++) {          // bottes rondes dans les prés fauchés
          const p = (R() - 0.5) * L * 0.8, q = (R() - 0.5) * W * 0.8, xx = x + ux * p + vx * q, zz = z + uz * p + vz * q; Paille.roll(B, xx, groundY(xx, zz) - 0.03, zz, R() * 6, 1.6, 1.3, k + nFields * 17, true); }
        claimRect(x, z, Math.atan2(ux, uz), L, W, 2);
        if (P.hedges && LV >= 1) { const pt = (p, q) => [x + ux * p + vx * q, z + uz * p + vz * q];          // haies dans le chemin, le long de deux côtés
          if (R() < 0.5 * P.hedges) hedges.push([...pt(-L / 2, -W / 2 - 3), ...pt(L / 2, -W / 2 - 3)]); if (R() < 0.5 * P.hedges) hedges.push([...pt(L / 2 + 3, -W / 2), ...pt(L / 2 + 3, W / 2)]); }
        nFields++;
      }
      G.nFields = nFields;
    }
    /* ---------- forêts, bosquets, arbres isolés ---------- */
    let nTrees = 0;
    if (!G.noTrees && P.mix.length) {
      const sp0 = [16, 12.5, 10, 8.5][LV], jit = 0.8;
      for (let gz = z0; gz < z0 + G.nz * C; gz += sp0) for (let gx = x0; gx < x0 + G.nx * C; gx += sp0) {
        const x = gx + (R() - 0.5) * sp0 * jit * 2, z = gz + (R() - 0.5) * sp0 * jit * 2, c = at(x, z); if (c < 0 || block[c] || (use[c] && use[c] !== 1)) continue;
        const m = marg[c], fo = fbm(x / 380, z / 380) + (m < 120 ? (120 - m) / 1200 : 0);          // un peu moins de forêt au bord de la piste
        if (P.open && m < P.open) continue; if (fo > P.forest && m > 16) { use[c] = 1; if (m > 900 && R() < 0.35) continue; treeAt(x, z, pickSp(x, z), m > 600 ? 1.15 : 1); nTrees++; continue; }
        if (m > 6 && fo > P.forest - 0.12 && R() < 0.18) { treeAt(x, z, pickSp(x, z), 0.95); nTrees++; continue; }          // lisières, bosquets
        if (m > 6 && !use[c] && R() < 0.012 * (fam === 'forest' ? 2 : 1)) { for (let q = 0; q < 3 + R() * 4; q++) { const xx = x + (R() - 0.5) * 22, zz = z + (R() - 0.5) * 22; if (free(xx, zz, 6) || free(xx, zz, 6, 2)) { treeAt(xx, zz, pickSp(xx, zz)); nTrees++; } } }
      }
      /* haies (bocage) : buissons serrés, un arbre de temps en temps */
      const hs = [6, 4.5, 3.4, 2.8][LV];
      for (const [ax, az, bx, bz] of hedges) { const L = Math.hypot(bx - ax, bz - az); for (let t = 0; t < L; t += hs) { const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L; if (!free(x, z, 10) && !free(x, z, 10, 2)) continue; if (R() < 0.08) treeAt(x, z, R() < 0.5 ? 0 : 3); else treeAt(x, z, 5, 1 + R() * 0.4); nTrees++; } }
      /* routes : alignements d'arbres sur une route sur deux (campagne) */
      if (LV >= 1 && (fam === 'country' || fam === 'sea' || fam === 'park')) for (const r of roads) { if (r.town || R() < 0.5) continue; for (let k = 1; k < r.pts.length; k += 1) for (const sd of [-1, 1]) { const [ax, az] = r.pts[k - 1], [bx, bz] = r.pts[k], l = Math.hypot(bx - ax, bz - az) || 1, x = (ax + bx) / 2 - (bz - az) / l * sd * 6.5, z = (az + bz) / 2 + (bx - ax) / l * sd * 6.5; if (free(x, z, 12) || free(x, z, 12, 2) || free(x, z, 12, 4)) { treeAt(x, z, 3, 0.9); nTrees++; } } }
    }
    /* broussailles (désert, rocaille) */
    if (P.scrub && LV >= 0) for (let t = 0; t < [500, 1100, 2000, 3200][LV] * P.scrub; t++) { const x = x0 + R() * G.nx * C, z = z0 + R() * G.nz * C; if (!free(x, z, 5)) continue; if (vnoise(x / 90, z / 90) < 0.35) continue; tree(x, z, 7, 1 + R() * 1.4, tint(7)); nTrees++; }
    /* rochers (montagne, désert, neige, rocaille) */
    if (P.rocks && LV >= 0) { const u = unit(), RK = fam === 'desert' ? [rgb(0xb8693e), rgb(0xc27a4a), rgb(0xa95f38)] : fam === 'lava' ? [rgb(0x35302e), rgb(0x433b37), rgb(0x2b2827)] : snowy ? [rgb(0x8a8e96), rgb(0x9aa0a8)] : [rgb(0x8a867e), rgb(0x9b968c), rgb(0x77736b)];
      for (let t = 0; t < [60, 140, 260, 400][LV] * P.rocks; t++) { const x = x0 + R() * G.nx * C, z = z0 + R() * G.nz * C; if (!free(x, z, 8) && !free(x, z, 8, 1)) continue; const s = 0.8 + R() * R() * 6;
        QT.setFromEuler(new THREE.Euler(R() * 0.5, R() * 6, R() * 0.5)); MT.compose(VT.set(x, groundY(x, z) + s * 0.15, z), QT, ST.set(s * (0.8 + R() * 0.6), s * (0.5 + R() * 0.4), s)); B.addGeo(u.rock, MT, (a, b, c, nX, nY) => (snowy && nY > 0.6 ? [0.94, 0.96, 0.99] : pick(RK)), 0); } }
    /* entrepôts (arènes, zones industrielles) */
    if (P.sheds && LV >= 0) for (const [hx, hz] of spots([4, 8, 12, 16][LV], 50, 900, 70, [])) { const w = 24 + R() * 30, dd = 30 + R() * 40, rot = R() * Math.PI;
      if (!areaFree(hx, hz, Math.max(w, dd) * 0.6, 40)) continue; if (house(B, hx, hz, rot, w, dd, 8 + R() * 5, pick([rgb(0xa8adb5), rgb(0x8f959e), rgb(0xc2b8a8), rgb(0x6f7a86)]), rgb(0x5f6670), { flat: true, win: false, slope: 0.1 })) claim(hx, hz, Math.max(w, dd) * 0.7, 6); }
    /* éoliennes sur les hauteurs (au loin) */
    const rot0 = [];
    if (P.turbines && LV >= 1) {
      const c0 = spots(1, 650, 1250, 0, towns)[0];
      if (c0) { const a = R() * Math.PI, u = unit(); for (let k = -3; k <= 3; k++) { const x = c0[0] + Math.cos(a) * k * 230, z = c0[1] + Math.sin(a) * k * 230, c = at(x, z); if (c < 0 || marg[c] < 500 || (block[c] & 10) || use[c] === 3) continue;
        const y = groundY(x, z), H = 78; put(B, u.tow, x, y - 1, z, 3.6, H + 1, 3.6, 0, rgb(0xe8ebef)); const yaw = a + Math.PI / 2; put(B, u.box, x, y + H, z, 3.2, 3.4, 9, yaw, rgb(0xe2e5ea)); rot0.push([x + Math.sin(yaw) * 5, y + H + 1.7, z + Math.cos(yaw) * 5, yaw, R() * 6]); } }
    }
    Decors.apres(kit);
    /* ---------- routes dessinées ---------- */
    const ROAD = rgb(0x52565d), LINE = rgb(0xe9ecef);
    for (const r of roads) { ribbon(F, r.pts, r.w, r.town ? rgb(0x6a6d72) : ROAD, 0.16);
      if (LV >= 2 && !r.town) for (let k = 0; k + 1 < r.pts.length; k++) { const [ax, az] = r.pts[k], [bx, bz] = r.pts[k + 1]; ribbon(F, [[ax + (bx - ax) * 0.2, az + (bz - az) * 0.2], [ax + (bx - ax) * 0.55, az + (bz - az) * 0.55]], 0.2, LINE, 0.2); } }

    /* ---------- maillages ---------- */
    if (B.p.length) { const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); for (const g of B.buildChunks(320)) { const m = new THREE.Mesh(g, mat); m.userData.noLift = true; out.add(m); } }
    if (F.p.length) { const mat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); for (const g of F.buildChunks(400)) { const m = new THREE.Mesh(g, mat); m.userData.noLift = true; m.userData.flat = true; out.add(m); } }
    if (trees.size) {
      const mat = bbMaterial(), base = bbGeo(), M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), V0 = new THREE.Vector3(), S0 = new THREE.Vector3();
      for (const t of trees.values()) {
        const nI = t.k.length, g = new THREE.BufferGeometry(); g.setIndex(base.index); for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, base.attributes[a]);
        g.setAttribute('aSprite', new THREE.InstancedBufferAttribute(new Float32Array(t.k), 1));
        const m = new THREE.InstancedMesh(g, mat, nI); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(t.c), 3);
        for (let q = 0; q < nI; q++) { const sc = t.s[q]; M4.compose(V0.set(t.p[q * 3], t.p[q * 3 + 1], t.p[q * 3 + 2]), Q0, S0.set(sc, sc, 1)); m.setMatrixAt(q, M4); }
        m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); if (m.boundingSphere) m.boundingSphere.radius += 30;
        m.userData.noLift = true; m.castShadow = false; m.receiveShadow = false; out.add(m);
      }
    }
    if (rot0.length) {          // pales des éoliennes : elles tournent (heure absolue : même vitesse dans le rétroviseur et les reflets)
      const bl = new THREE.BufferGeometry(), bp = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3, c = Math.cos(a), s = Math.sin(a), L = 40, w0 = 1.6, w1 = 0.4;
        const P4 = [[-w0 / 2, 1.5], [w0 / 2, 1.5], [w1 / 2, L], [-w1 / 2, L]].map(([px, py]) => [px * c - py * s, px * s + py * c]); for (const [i0, i1, i2] of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) for (const i of [i0, i1, i2]) bp.push(P4[i][0], P4[i][1], 0); }
      bl.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bl.computeVertexNormals();
      const m = new THREE.InstancedMesh(bl, new THREE.MeshLambertMaterial({ color: 0xf2f4f6, side: THREE.DoubleSide }), rot0.length), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
      const set = () => { const tt = performance.now() / 1000; rot0.forEach(([x, y, z, yaw, ph], k) => { E.set(0, yaw, tt * 1.1 + ph, 'YXZ'); Q.setFromEuler(E); M4.compose(V.set(x, y, z), Q, S1); m.setMatrixAt(k, M4); }); m.instanceMatrix.needsUpdate = true; };
      set(); m.computeBoundingSphere(); if (m.boundingSphere) m.boundingSphere.radius += 45; m.onBeforeRender = set; m.userData.noLift = true; out.add(m);
    }
    parent.add(out);
    let nInst = 0; for (const t of trees.values()) nInst += t.k.length;
    const info = { fam, lv: LV, trees: nInst, towns: towns.length, roads: roads.length, fields: G.nFields || 0, lots: kit.info.lots || 0, tris: (B.p.length + F.p.length) / 9, ms: Math.round(performance.now() - t0) };
    Paysage.last = info; G = null;
    return info;
  }
  /* le sol plat (9 km) : avant, un vert uni ; maintenant des nuances lentes (prés plus jaunes, creux plus sombres), comme vu d'avion */
  function tintGround(m) {
    if (!G || G.LV < 1 || !m || !m.material) return;
    const n = G.LV >= 2 ? 120 : 72, g = new THREE.PlaneGeometry(9000, 9000, n, n), p = g.attributes.position, col = new Float32Array(p.count * 3), b = m.material.color, dry = G.fam === 'desert' || G.fam === 'rock' || G.fam === 'lava';
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), z = -p.getY(k), v = fbm(x / 650 + 11, z / 650 - 4), w = vnoise(x / 160 - 3, z / 160 + 8), y = smooth01((vnoise(x / 1100 + 40, z / 1100) - 0.45) / 0.4);
      const kk = 0.84 + 0.26 * v + 0.08 * (w - 0.5), dr = dry ? 0 : y * 0.35;          // dr : herbe plus sèche, plus jaune
      col[k * 3] = b.r * kk * (1 + dr * 0.55); col[k * 3 + 1] = b.g * kk * (1 + dr * 0.12); col[k * 3 + 2] = b.b * kk * (1 - dr * 0.3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.geometry.dispose(); m.geometry = g; m.material.vertexColors = true; m.material.color.setRGB(1, 1, 1); m.material.needsUpdate = true;
  }
  return { prepare, build, mountains, tintGround, family, groundY, atlas, kit: { unit, put, loc, shade, house, footY, R }, last: null };
})();
