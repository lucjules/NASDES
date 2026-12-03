'use strict';
/* =====================================================================
   4. DÉCOR (une seule géométrie pour tout : circuit, murs, tribunes, collines...)
   ===================================================================== */
const CROWD = [0xe84b4b, 0xf2c14e, 0x4b9ce8, 0xf4f4f4, 0x6fcf97, 0xb36bd6, 0xff8f3f, 0x3d4a63, 0xe84b4b, 0xf4f4f4].map(rgb);
const SPONSOR = [0xe63946, 0x1d6fd8, 0xf4b400, 0x2a9d5c, 0xffffff, 0xff7a1a].map(rgb);

function makeBannerTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#12182a'; g.fillRect(0, 0, 1024, 128);
  const n = 8, cs = 128 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = (i + j) & 1 ? '#fff' : '#111';
    g.fillRect(j * cs, i * cs, cs, cs); g.fillRect(1024 - (j + 1) * cs, i * cs, cs, cs);
  }
  g.fillStyle = '#ffd23f'; g.font = 'italic 900 78px "Arial Black",Impact,Arial,sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(CFG.brand.name + '  SPEEDWAY', 512, 68);
  const tex = srgbTex(new THREE.CanvasTexture(c)); tex.anisotropy = 4; return tex;
}

function makeSignTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 140;
  const g = c.getContext('2d');
  g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 256, 140); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 128);
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 24px "Arial Black",Impact,Arial,sans-serif'; g.fillText('STANDS', 128, 30);
  g.font = '900 78px "Arial Black",Impact,Arial,sans-serif'; g.fillText('80', 128, 88);
  const t = srgbTex(new THREE.CanvasTexture(c)); t.anisotropy = 4; return t;
}

/* décor lié à la piste : tout est ajouté à `parent` (un THREE.Group) pour pouvoir être jeté et reconstruit quand on change de circuit */
function buildWorld(parent) {
  const HW = Track.HW, B = new GeoBuilder(), LEVEL = typeof Game !== 'undefined' && Game.sceneryLevel ? Game.sceneryLevel() : 2; Game.worldLevel = LEVEL;
  const N = Math.round(Track.total / 2.5), ds = Track.total / N;
  const X = new Float32Array(N + 1), Z = new Float32Array(N + 1), LX = new Float32Array(N + 1), LZ = new Float32Array(N + 1), BK = new Float32Array(N + 1);
  const o = {};
  for (let i = 0; i <= N; i++) { Track.frame(i * ds, o); X[i] = o.x; Z[i] = o.z; LX[i] = o.lx; LZ[i] = o.lz; BK[i] = o.bank; }
  const UP = [0, 1, 0];
  const pt = (i, lat, y) => [X[i] + LX[i] * lat, y, Z[i] + LZ[i] * lat];
  const hh = (i, lat) => Track.heightAt(BK[i], lat);
  const ptf = (i, f, lat, y) => [X[i] + (X[i + 1] - X[i]) * f + (LX[i] + (LX[i + 1] - LX[i]) * f) * lat, y, Z[i] + (Z[i + 1] - Z[i]) * f + (LZ[i] + (LZ[i + 1] - LZ[i]) * f) * lat];      // point intermédiaire entre deux échantillons

  /* ruban collé à la surface (suit le devers) entre deux écarts latéraux */
  const crossSkip = (i, latA, latB) => { if (!Track.cross) return false; const s = i * ds, road = Math.abs(latA) <= HW + 0.01 && Math.abs(latB) <= HW + 0.01; if (road) return Track.nearCross(s, HW + 3, 'B'); if (Track.nearCross(s, 36)) return true; const p = pt(i, (latA + latB) / 2, 0), q = pt(i, latA, 0), r = pt(i, latB, 0); return Track.onOtherRoad(p[0], p[2], s, 4) || Track.onOtherRoad(q[0], q[2], s, 4) || Track.onOtherRoad(r[0], r[2], s, 4); };
  function strip(latA, latB, yOff, colFn) {
    for (let i = 0; i < N; i++) {
      if (crossSkip(i, latA, latB)) continue;
      const col = colFn(i); if (!col) continue;
      B.quad(pt(i, latA, hh(i, latA) + yOff), pt(i, latB, hh(i, latB) + yOff), pt(i + 1, latB, hh(i + 1, latB) + yOff), pt(i + 1, latA, hh(i + 1, latA) + yOff), col, UP);
    }
  }
  /* ruban à hauteurs explicites */
  function strip2(latA, yA, latB, yB, colFn) {
    for (let i = 0; i < N; i++) {
      if (crossSkip(i, latA, latB)) continue;
      const col = colFn(i); if (!col) continue;
      B.quad(pt(i, latA, yA(i)), pt(i, latB, yB(i)), pt(i + 1, latB, yB(i + 1)), pt(i + 1, latA, yA(i + 1)), col, UP);
    }
  }
  /* paroi verticale à écart latéral fixe, tournée vers `dir` (+1 = vers la gauche/intérieur) */
  function wall(lat, y0, hgt, dir, colFn) {
    for (let i = 0; i < N; i++) {
      if (Track.cross && (Track.nearCross(i * ds, 34) || (() => { const p = pt(i, lat, 0); return Track.onOtherRoad(p[0], p[2], i * ds, 5); })())) continue;      // circuit en 8 : ouverture des murs là où ils couperaient l'autre branche
      const col = colFn(i); if (!col) continue;
      const a = y0(i), b = y0(i + 1);
      B.quad(pt(i, lat, a), pt(i, lat, a + hgt), pt(i + 1, lat, b + hgt), pt(i + 1, lat, b), col, [LX[i] * dir, 0, LZ[i] * dir]);
    }
  }

  const PAL = Track.def.pal || {}, BRG = typeof trackBridge === 'function' ? (i) => trackBridge(i * ds) : () => false;          // couleurs du lieu ; sections en pont (OVALIA 3)
  const DIRT = Track.dirt, A1 = rgb(Track.def.asph ? Track.def.asph[0] : DIRT ? 0x7a5333 : 0x3c424c), A2 = rgb(Track.def.asph ? Track.def.asph[1] : DIRT ? 0x744e30 : 0x383e48), D1 = rgb(0x7a5333), D2 = rgb(0x744e30), WHITE = rgb(0xf2f4f7), YELLOW = rgb(0xffd23f);
  const outerH = (i) => hh(i, -HW);
  // asphalte, bande plate jusqu'au mur, lignes
  strip(-HW, HW, 0, (i) => (Track.def.mixed && Track.dirtAt(i * ds) ? (((i / 12) | 0) & 1 ? D1 : D2) : ((i / 12) | 0) & 1 ? A1 : A2));          // rallycross : portions de terre
  const APR = rgb(PAL.apron || 0x59606c), AO = Track.def.apronOuter, G1o = rgb(PAL.grass ? PAL.grass[0] : 0x3aa25b), G2o = rgb(PAL.grass ? PAL.grass[1] : 0x349655);
  if (AO > 0) {                                                                  // bas-côté goudronné + ligne jaune + herbe jusqu'au mur, côté extérieur
    strip(-HW - AO, -HW, 0, () => APR); strip(-HW - AO, -HW - AO + 0.5, 0.05, () => YELLOW);
    strip(Track.wallLat, -HW - AO, 0, (i) => (BRG(i) ? rgb(0x8d929a) : ((i / 6) | 0) & 1 ? G1o : G2o));
  } else strip2(Track.wallLat, outerH, -HW, outerH, () => A1);
  if (!DIRT) { strip(-HW + 0.3, -HW + 0.9, 0.05, () => WHITE); strip(HW - 0.9, HW - 0.3, 0.05, () => WHITE); }
  // accotement intérieur + ligne jaune + herbe striée
  strip(HW, Track.apronLat, 0, () => APR);
  strip(Track.apronLat - 0.5, Track.apronLat, 0.05, () => YELLOW);
  const G1 = rgb(PAL.grass ? PAL.grass[0] : 0x3aa25b), G2 = rgb(PAL.grass ? PAL.grass[1] : 0x349655);
  strip(Track.apronLat, Track.infLat, 0, (i) => (BRG(i) ? null : ((i / 6) | 0) & 1 ? G1 : G2));
  // barrière intérieure rouge/blanc
  wall(Track.infLat, () => 0, 0.9, -1, (i) => (BRG(i) ? null : ((i / 4) | 0) & 1 ? WHITE : rgb(0xd62839)));
  // mur extérieur : béton + panneaux sponsors, et sa tranche
  wall(Track.wallLat, outerH, 1.3, +1, (i) => {
    const k = (i / 10) | 0, inPanel = (i % 10) < 4;
    return inPanel ? SPONSOR[k % SPONSOR.length] : rgb(0xc9ced6);
  });
  strip2(Track.wallLat, (i) => outerH(i) + 1.3, Track.wallLat - 0.5, (i) => outerH(i) + 1.3, () => rgb(0x6c7380));
  // talus extérieur + pelouse
  const E = Track.wallLat - 0.5;
  strip2(E, (i) => outerH(i), E - 9, () => 0, (i) => (BRG(i) ? null : rgb(PAL.talus || 0x2f7f47)));
  strip2(E - 9, () => 0, E - 30, () => 0, (i) => (BRG(i) ? null : ((i / 6) | 0) & 1 ? G1 : G2));

  // tribunes : marches colorées en « pixels » de public
  const tierD = 1.8, tierH = 1.15, lat0 = E - 30;
  const FRONT_HALF = 240;
  const standTiers = (s) => { let n = 0; for (const z of Track.stands) if (Track.wrap(s - z[0]) <= z[1] - z[0]) n = Math.max(n, z[2]); return n; };      // zones de tribunes définies par la piste
  const dark1 = rgb(0x3a4460), dark2 = rgb(0x323b55), crowd = [];
  for (let i = 0; i < N; i++) {
    const tiers = standTiers(i * ds); if (!tiers || LEVEL < 0) continue;          // Ultra bas : pas de gradins
    const toTrack = [LX[i], 0, LZ[i]];
    for (let t = 0; t < tiers; t++) {
      const la = lat0 - t * tierD, lb = la - tierD, mid = la - tierD / 2, y0 = t * tierH, y1 = y0 + tierH;
      B.quad(pt(i, la, y0), pt(i, la, y0 + 0.45), pt(i + 1, la, y0 + 0.45), pt(i + 1, la, y0), t & 1 ? dark1 : dark2, toTrack);
      if (LEVEL >= 3) for (let k = 0; k < 2; k++) { const hk = hash2(i * 2 + k, t * 3 + 5); if (hk < 0.12) continue; const q = ptf(i, (k + 0.5) / 2, la - 0.3, y0 + 0.45); crowd.push(q[0], q[1], q[2], Math.atan2(LX[i], LZ[i]), hk); }      // Hyper : foule en 3D (instanciée)
      for (let k = 0; k < (LEVEL >= 3 ? 0 : LEVEL === 2 ? 2 : LEVEL === 1 ? 1 : 0); k++) {                                           // spectateurs : un torse coloré par 1,25 m (quelques places vides)
        const nk = LEVEL === 2 ? 2 : 1, hk = hash2(i * 2 + k, t * 3 + 5), f0 = k / nk, f1 = (k + 1) / nk;
        B.quad(ptf(i, f0, la, y0 + 0.45), ptf(i, f0, la, y1), ptf(i, f1, la, y1), ptf(i, f1, la, y0 + 0.45), hk < 0.14 ? (t & 1 ? dark1 : dark2) : CROWD[(hk * 977 | 0) % CROWD.length], toTrack);
      }
      const r1 = hash2(i, t * 2), r2 = hash2(i, t * 2 + 1);
      const empty = LEVEL === 0;          // Bas : gradins vides
      B.quad(pt(i, la, y1), pt(i, mid, y1), pt(i + 1, mid, y1), pt(i + 1, la, y1), empty ? (t & 1 ? dark2 : dark1) : r1 < 0.12 ? dark1 : CROWD[(r1 * 977 | 0) % CROWD.length], UP);
      B.quad(pt(i, mid, y1), pt(i, lb, y1), pt(i + 1, lb, y1), pt(i + 1, mid, y1), empty ? (t & 1 ? dark1 : dark2) : r2 < 0.12 ? dark1 : CROWD[(r2 * 977 | 0) % CROWD.length], UP);
    }
  }

  const M = new THREE.Matrix4();

  // ---- complexe des stands : dalle bétonnée, voie, boîtes aux couleurs des équipes, bâtiment (côté intérieur de la ligne droite)
  const PT = CFG.pit, WHITE2 = rgb(0xf2f4f7), YEL2 = rgb(0xffd23f);
  const quadS = (sA, sB, latA, latB, y, col) => {          // quad exact entre deux abscisses (la ligne droite est rectiligne)
    const a = Track.frame(sA, {}), b = Track.frame(sB, {});
    B.quad([a.x + a.lx * latA, y, a.z + a.lz * latA], [a.x + a.lx * latB, y, a.z + a.lz * latB], [b.x + b.lx * latB, y, b.z + b.lz * latB], [b.x + b.lx * latA, y, b.z + b.lz * latA], col, UP);
  };
  const slabA = rgb(0x4d535e), slabB = rgb(0x484e59);
  for (let sa = PT.entryS - 2, k = 0; sa < PT.exitS + 2; sa += 8, k++) quadS(sa, Math.min(sa + 8, PT.exitS + 2), Track.apronLat, PT.slabOut, 0.05, k & 1 ? slabA : slabB);
  quadS(PT.laneStart, PT.laneEnd, Track.apronLat + 0.35, Track.apronLat + 0.65, 0.07, WHITE2);        // bord de voie côté piste
  quadS(PT.laneStart, PT.laneEnd, 23.35, 23.65, 0.07, WHITE2);                                         // bord de voie côté boîtes
  quadS(PT.laneStart - 0.5, PT.laneStart + 0.5, Track.apronLat, 23.5, 0.07, YEL2);                    // ligne d'entrée du limiteur
  quadS(PT.laneEnd - 0.5, PT.laneEnd + 0.5, Track.apronLat, 23.5, 0.07, YEL2);                        // ligne de sortie du limiteur
  const stallEdge = PT.stall0 - PT.gap / 2;
  for (let k = 0; k <= PT.count; k++) quadS(stallEdge + k * PT.gap - 0.12, stallEdge + k * PT.gap + 0.12, 23.7, 31.6, 0.07, WHITE2);
  quadS(stallEdge, stallEdge + PT.count * PT.gap, 31.5, 31.75, 0.07, WHITE2);
  const poleG = new THREE.BoxGeometry(0.18, 4.4, 0.18), plateG = new THREE.BoxGeometry(1.5, 0.9, 0.12), cartG = new THREE.BoxGeometry(1.4, 0.9, 1.0);
  for (let k = 0; k < PT.count; k++) {
    const sk = PT.stall0 + k * PT.gap, idx = (k + 11) % PT.count;                 // la boîte k est celle de la voiture idx = (k+11) % 22
    const L = idx === 0 ? [0xffc400, 0x161b2e] : LIVERIES[(idx - 1) % LIVERIES.length], col = rgb(L[0]), acc = rgb(L[1]);
    const f = Track.frame(sk, {});
    quadS(sk - 1.0, sk + 1.0, 29.9, 31.2, 0.08, col);                              // repère de la boîte
    B.addGeo(poleG, M.makeTranslation(f.x + f.lx * 32.3, 2.2, f.z + f.lz * 32.3), () => col);
    B.addGeo(plateG, M.makeTranslation(f.x + f.lx * 32.3, 4.4, f.z + f.lz * 32.3), () => col);
    B.addGeo(cartG, M.makeTranslation(f.x + f.lx * 34.2, 0.5, f.z + f.lz * 34.2), () => acc);
  }
  const fc = Track.frame(PT.stall0 + (PT.count - 1) * PT.gap / 2, {}), bx = fc.x + fc.lx * 43, bz = fc.z + fc.lz * 43;
  B.addGeo(new THREE.BoxGeometry(PT.count * PT.gap + 14, 5, 7), M.makeTranslation(bx, 2.5, bz), () => rgb(0x8d95a5));
  B.addGeo(new THREE.BoxGeometry(PT.count * PT.gap + 16, 0.5, 8), M.makeTranslation(bx, 5.25, bz), () => rgb(0x2b3245));
  B.addGeo(new THREE.BoxGeometry(PT.count * PT.gap + 12, 1.3, 0.3), M.makeTranslation(bx, 3.1, fc.z + fc.lz * 39.4), () => rgb(0x1c2a3a));
  const fsg = Track.frame(PT.laneStart - 3, {}), sgx = fsg.x + fsg.lx * 25, sgz = fsg.z + fsg.lz * 25;   // panneau du limiteur, face aux voitures qui arrivent
  for (const d of [-2, 2]) B.addGeo(new THREE.BoxGeometry(0.2, 3.4, 0.2), M.makeTranslation(sgx, 1.7, sgz + d), () => rgb(0x9aa3b2));
  // damier de la ligne d'arrivée
  const cw = (2 * HW) / 16;
  for (let c = 0; c < 16; c++) for (let r = 0; r < 2; r++) {
    const la = -HW + c * cw, lb = la + cw, s0 = -1.5 + r * 1.5, s1 = s0 + 1.5;
    const col = (c + r) & 1 ? rgb(0x101010) : rgb(0xf4f4f4);
    const a = Track.frame(s0, {}), b = Track.frame(s1, {});
    B.quad([a.x + a.lx * la, 0.08, a.z + a.lz * la], [a.x + a.lx * lb, 0.08, a.z + a.lz * lb],
           [b.x + b.lx * lb, 0.08, b.z + b.lz * lb], [b.x + b.lx * la, 0.08, b.z + b.lz * la], col, UP);
  }

  // portique d'arrivée
  const gp = Track.frame(0, {});
  const pil = new THREE.BoxGeometry(1.2, 8.5, 1.2), beam = new THREE.BoxGeometry(1.4, 1.6, 2 * (HW + 4) + 1.2);
  for (const sgn of [-1, 1]) B.addGeo(pil, M.makeTranslation(gp.x, 4.25, gp.z + sgn * (HW + 4)), () => rgb(0x9aa3b2));
  B.addGeo(beam, M.makeTranslation(gp.x, 9.3, gp.z), () => rgb(0x1a2036));
  // collines en cônes bas-poly, loin (estompées par le brouillard)
  const cone = new THREE.ConeGeometry(1, 1, 5, 1);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU + hash2(i, 3) * 0.1, rad = 1250 + hash2(i, 5) * 500;
    const h = (70 + hash2(i, 7) * 130) * (PAL.peaks || 1), r = (150 + hash2(i, 9) * 200) * (PAL.mesa ? 0.7 : 1);
    const col = rgb((PAL.hills || [0x4a8f6a, 0x3f7f5f, 0x5a9a78, 0x35705a])[i & 3]);
    if (PAL.mesa) { B.addGeo(new THREE.CylinderGeometry(0.42, 0.5, 1, 7), new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rad, h * 0.22 - 6, Math.sin(a) * rad), new THREE.Quaternion(), new THREE.Vector3(r, h * 0.45, r)), (cx, cy, cz, nx, ny) => (ny > 0.5 ? col : [col[0] * 0.86, col[1] * 0.8, col[2] * 0.78])); continue; }          // désert : buttes à sommet plat
    if (PAL.snow) B.addGeo(cone, new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rad, h * 0.82 - 6, Math.sin(a) * rad), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash2(i, 11) * 6), new THREE.Vector3(r * 0.37, h * 0.37, r * 0.37)), () => [0.95, 0.97, 1]);          // neiges éternelles
    B.addGeo(cone, new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rad, h / 2 - 6, Math.sin(a) * rad), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash2(i, 11) * 6),
      new THREE.Vector3(r, h, r)), () => col);
  }

  const SCN = { N, ds, pt, hh, E, lat0, tierD, tierH, standTiers, M, UP, strip, outerH, LX, LZ, level: LEVEL };
  buildScenery(B, SCN, parent); if (typeof buildTheme === 'function') buildTheme(B, SCN, parent);          // décor commun, puis celui du lieu                // bandes de gomme, grillage, toits, arbres, panneaux, piles de pneus
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const chunks = B.buildChunks(320), world = new THREE.Group();
  for (const g of chunks) world.add(new THREE.Mesh(g, mat));                                                   // tuiles : seules celles qui sont à l'écran sont dessinées
  parent.add(world);

  // sol, lac de l'infield, bannière du portique
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshLambertMaterial({ color: PAL.ground || 0x3a9b57 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = Track.def.terrain ? -1.6 : -0.4; parent.add(ground);
  if (Track.def.terrain && typeof buildTerrain === 'function') buildTerrain(parent, LEVEL);          // sol en relief autour de la piste (OVALIA 3)   // bien sous la piste : pas de z-fighting
  if (Track.def.id !== 'roval' && !Track.def.noLake && Track.def.id !== 'road') {                                                       // lac de l'infield, proportionné à la piste
    const lr = clamp(Track.R1 * 0.3, 22, 60), lake = new THREE.Mesh(new THREE.CircleGeometry(lr, 28), new THREE.MeshLambertMaterial({ color: 0x3b9ad9 }));
    lake.rotation.x = -Math.PI / 2; lake.scale.set(2.3, 1.0, 1); lake.position.set(0, -0.3, 0); parent.add(lake);
  }
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(2 * (HW + 4), 1.4), new THREE.MeshBasicMaterial({ map: makeBannerTexture(), side: THREE.DoubleSide }));
  banner.rotation.y = -Math.PI / 2; banner.position.set(gp.x - 0.76, 9.3, gp.z); parent.add(banner);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.4), new THREE.MeshBasicMaterial({ map: makeSignTexture(), side: THREE.DoubleSide }));
  sign.rotation.y = -Math.PI / 2; sign.position.set(sgx - 0.15, 3.3, sgz); parent.add(sign);

  Night.attach(parent);                                                              // projecteurs de nuit (cachés le jour)
  if (crowd.length && typeof buildCrowd === 'function') parent.add(buildCrowd(crowd));
  if (Track.hasRelief) liftWorld(parent);                                            // relief : tout le décor suit la hauteur de la piste
  return { world };
}

/* ciel : dôme dégradé qui suit la caméra (indépendant de la piste) */
function buildSky(scene) {
  const sg = new THREE.SphereGeometry(2600, 24, 14), sc = [];
  const top = rgb(0x4a9be0), hor = rgb(0xcfe9f7);
  const sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) { const t = clamp(sp.getY(i) / 2600, 0, 1); const k = Math.pow(t, 0.6); sc.push(lerp(hor[0], top[0], k), lerp(hor[1], top[1], k), lerp(hor[2], top[2], k)); }
  sg.setAttribute('color', new THREE.BufferAttribute(linArr(sc), 3));
  const sky = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1; scene.add(sky);
  return sky;
}

