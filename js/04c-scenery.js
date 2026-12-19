'use strict';
/* =====================================================================
   4b. DÉCOR DÉTAILLÉ : bandes de gomme, grillage pare-débris, toits de tribunes, arbres, piles de pneus, panneaux publicitaires, nuages
   Presque tout est fusionné dans la géométrie du décor (1 appel de dessin) ; seuls les panneaux (1 texture) et les nuages ont leur propre objet.
   ===================================================================== */
const GREENS = [0x2f7d3e, 0x3a8f48, 0x2a6e3a, 0x4a9a52, 0x357f45].map(rgb), TRUNK = rgb(0x6b4a2b);
const AD_NAMES = ['NITROX', 'VOLTA BANK', 'NORDIK', 'KESTREL', 'TURBO-COLA', 'APEX OIL'], AD_COL = ['#e63946', '#1d6fd8', '#2a9d5c', '#f4b400', '#ff7a1a', '#7b4dd6'];

/* texture des panneaux : 6 cases de 512×160, chacune une marque fictive */
function makeAdAtlas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 480; const g = c.getContext('2d');
  for (let k = 0; k < 6; k++) {
    const x = (k % 2) * 512, y = Math.floor(k / 2) * 160;
    g.fillStyle = AD_COL[k]; g.fillRect(x, y, 512, 160); g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(x + 330, y); g.lineTo(x + 420, y); g.lineTo(x + 330 - 90 + 40, y + 160); g.lineTo(x + 240, y + 160); g.fill();
    g.fillStyle = '#fff'; g.font = 'italic 900 70px "Arial Black",Impact,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(AD_NAMES[k], x + 256, y + 84);
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 8; g.strokeRect(x + 4, y + 4, 504, 152);
  }
  return AnisoTex.add(srgbTex(new THREE.CanvasTexture(c)));
}
let _adTex = null;

/* S : contexte fourni par buildWorld (maillages d'échantillons de la piste, aides de placement) */
function buildScenery(B, S, parent) {
  const { N, ds, pt, hh, E, lat0, tierD, tierH, standTiers, M, UP, strip, outerH } = S, PT = CFG.pit;
  const LV = S.level == null ? 2 : S.level, dens = LV < 0 ? 0 : [0.35, 0.7, 1, 1.6][LV];          // 3 : Hyper (décor dense)                                            // niveau de détail : 0 léger · 1 moyen · 2 complet
  // ---- bandes de gomme dans les virages (la trajectoire basse et la haute)
  const RUB = rgb(0x30353d), RUB2 = rgb(0x343a43);
  const inCorner = (i) => isFinite(Track.cornerRadius(i * ds, 0));
  const noRub = Track.dirt || Track.def.surface === 'ice';          // pas de gomme sur la terre ni sur la glace
  /* toujours sur la piste : sur une piste étroite (karting, 9 m), les bandes débordaient sur l'herbe et sur la piste voisine */
  const rIa = Math.min(1.5, Track.HW - 2.5), rIb = Math.min(6.5, Track.HW - 0.5), rOa = Math.max(-8, -Track.HW + 0.5), rOb = Math.max(rOa + 1.5, Math.min(-4, rOa + 4));
  if (!noRub) strip(rIa, rIb, 0.03, (i) => inCorner(i) ? (((i / 12) | 0) & 1 ? RUB : RUB2) : null);
  if (!noRub) strip(rOa, rOb, 0.03, (i) => inCorner(i) ? (((i / 12) | 0) & 1 ? RUB2 : RUB) : null);
  // ---- grillage pare-débris derrière le mur : poteaux + deux lisses
  const postG = new THREE.BoxGeometry(0.14, 4.2, 0.14), RAIL = rgb(0x59606c), POST = rgb(0x7d8594);
  const fl = Track.wallLat - 0.3, inTun = (i) => typeof trackTunnel === 'function' && trackTunnel(i * ds);          // pas de grillage dans un tunnel (OVALIA 3)
  const noFence = !!Track.def.rails;          // rambardes variables : le grillage suit la protection (04g-barriers.js)
  if (!noFence) for (let i = 0; i < N; i += (LV <= 0 ? 6 : 3)) { if (inTun(i)) continue; if (Track.cross && (Track.nearCross(i * ds, 36) || Track.onOtherRoad(pt(i, fl, 0)[0], pt(i, fl, 0)[2], i * ds, 5))) continue; const p = pt(i, fl, outerH(i) + 1.3 + 2.1); B.addGeo(postG, M.makeTranslation(p[0], p[1], p[2]), () => POST, 0); }
  for (const hgt of (noFence || LV <= 0 ? [] : LV === 1 ? [3.9] : [2.0, 3.9])) for (let i = 0; i < N; i++) {
    if (inTun(i)) continue;
    if (Track.cross && (Track.nearCross(i * ds, 36) || Track.onOtherRoad(pt(i, fl, 0)[0], pt(i, fl, 0)[2], i * ds, 5))) continue;
    const a = outerH(i) + 1.3 + hgt, b = outerH(i + 1) + 1.3 + hgt;
    B.quad(pt(i, fl, a), pt(i, fl, a + 0.1), pt(i + 1, fl, b + 0.1), pt(i + 1, fl, b), RAIL, [S.LX[i], 0, S.LZ[i]]);
    B.quad(pt(i, fl, a), pt(i + 1, fl, b), pt(i + 1, fl, b + 0.1), pt(i, fl, a + 0.1), RAIL, [-S.LX[i], 0, -S.LZ[i]]);
  }
  // ---- toits de tribunes : auvent incliné, sous-face sombre, mur du fond, piliers
  const STY = trackStyle(), ROOF = rgb(STY.roof), UNDER = rgb(0x262c3d), BACKW = rgb(STY.back), PIL = rgb(0x8a92a3), pilG = new THREE.BoxGeometry(0.4, 1, 0.4), RK = STY.roof3;
  const wave = (i) => (RK === 2 ? 0.9 * (1 + Math.sin(i * 0.8)) : 0), ROOF2 = ROOF.map((v) => v * 0.82);
  for (let i = 0; i < N; i++) {
    const tiers = standTiers(i * ds); if (!tiers || LV < 0) continue;
    const yf = tiers * tierH + 4.0, yb = yf + 1.3, la = lat0 + 2.5, lb = lat0 - tiers * tierD - 1.5, w0 = wave(i), w1 = wave(i + 1), rc = RK === 2 && ((i >> 1) & 1) ? ROOF2 : ROOF;
    if (RK === 1) {          // auvent courbe : il se relève vers l'avant
      const lm = la + (lb - la) * 0.35, ym = yf + 1.5;
      B.quad(pt(i, la, yf + 0.9), pt(i, lm, ym), pt(i + 1, lm, ym), pt(i + 1, la, yf + 0.9), ROOF, UP); B.quad(pt(i, lm, ym), pt(i, lb, yb), pt(i + 1, lb, yb), pt(i + 1, lm, ym), ROOF2, UP);
      B.quad(pt(i, la, yf + 0.75), pt(i + 1, la, yf + 0.75), pt(i + 1, lm, ym - 0.15), pt(i, lm, ym - 0.15), UNDER, [0, -1, 0]); B.quad(pt(i, lm, ym - 0.15), pt(i + 1, lm, ym - 0.15), pt(i + 1, lb, yb - 0.15), pt(i, lb, yb - 0.15), UNDER, [0, -1, 0]);
    } else {
      B.quad(pt(i, la, yf + w0), pt(i, lb, yb + w0 * 0.4), pt(i + 1, lb, yb + w1 * 0.4), pt(i + 1, la, yf + w1), rc, UP);
      B.quad(pt(i, la, yf - 0.15 + w0), pt(i + 1, la, yf - 0.15 + w1), pt(i + 1, lb, yb - 0.15 + w1 * 0.4), pt(i, lb, yb - 0.15 + w0 * 0.4), UNDER, [0, -1, 0]);
    }
    B.quad(pt(i, lb, 0), pt(i, lb, yb + w0 * 0.4), pt(i + 1, lb, yb + w1 * 0.4), pt(i + 1, lb, 0), BACKW, [S.LX[i], 0, S.LZ[i]]);
    if (i % 8 === 0) { const p = pt(i, la, 0), ph = yf + (RK === 1 ? 0.75 : w0); B.addGeo(pilG, new THREE.Matrix4().compose(new THREE.Vector3(p[0], ph / 2, p[2]), new THREE.Quaternion(), new THREE.Vector3(1, ph, 1)), () => PIL, 0); }
  }
  // ---- arbres : en bordure extérieure (hors tribunes) et le long de la barrière intérieure (loin des stands et du lac)
  const cone = new THREE.ConeGeometry(1, 1, 6, 1, true), trunk = new THREE.BoxGeometry(1, 1, 1), T4 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3();
  const onRoad = (x, z) => { const q = Track.project(x, z, {}); return Math.abs(q.lat) < Track.HW + 10; };
  const TS = (Track.def.pal || {}).trees;          // arbres du lieu : 'none' (désert, ville, port), 'snow' (sapins enneigés)
  /* plan 2027, lot 4 : 6 espèces (pin, sapin, feuillu, peuplier, bouleau, buisson) au lieu d'un seul sapin, chacune tournée et teintée
     à sa façon ; le feuillage s'assombrit vers le bas et dessous (lumière filtrée), comme un vrai arbre. Moins de pièces en Moyen et Bas */
  const RICH = LV >= 2, ico = new THREE.IcosahedronGeometry(1, 0), oct = new THREE.OctahedronGeometry(1, 0), lump = RICH ? ico : oct, YAX = new THREE.Vector3(0, 1, 0);
  const BIRCH = rgb(0xd8d2c2), LIGHT = rgb(0x6f9f4a);
  const leaf = (col, y0, H) => (cx, cy, cz, nx, ny) => { const k = (0.68 + 0.34 * clamp((cy - y0) / H, 0, 1)) * (ny < -0.25 ? 0.72 : 1); return [col[0] * k, col[1] * k, col[2] * k]; };
  const put = (g, x, y, z, sx, sy, sz, fn) => B.addGeo(g, T4.compose(V.set(x, y, z), Q, SC.set(sx, sy, sz)), fn, 0);
  function tree(x, z, sc, h) {
    if (TS === 'none' || onRoad(x, z) || (typeof trackGorge === 'function' && trackGorge(x, z))) return;
    const id = (h * 1000) | 0, snowy = TS === 'snow', sp = snowy ? 0 : Math.floor(hash2(id, 7) * 6), j = 0.86 + hash2(id, 11) * 0.26, yel = hash2(id, 13) * 0.1;
    const g0 = GREENS[(h * 977 | 0) % GREENS.length], col = snowy && h > 0.35 ? [0.93, 0.96, 1] : [g0[0] * j + yel * 0.6, g0[1] * j + yel * 0.3, g0[2] * j];
    Q.setFromAxisAngle(YAX, hash2(id, 17) * 6.283);
    const ox = (k) => (hash2(id, 20 + k) - 0.5), trunk2 = (w, hh, c) => put(trunk, x, hh / 2 * sc, z, w * sc, hh * sc, w * sc, () => c);
    if (sp <= 1) {          // pin (3 étages) ou sapin (plus étroit, plus haut, 4 étages en Haut)
      trunk2(0.5, 2.0, TRUNK);
      const lv = sp === 0 ? [[2.3, 3.2, 3.0], [1.8, 2.8, 4.9], [1.25, 2.4, 6.6]] : (RICH ? [[1.75, 3.0, 3.2], [1.4, 2.7, 5.0], [1.05, 2.4, 6.7], [0.7, 2.0, 8.2]] : [[1.7, 3.2, 3.3], [1.25, 2.9, 5.5], [0.8, 2.4, 7.6]]);
      const top = (lv[lv.length - 1][2] + 0.8) * sc;
      for (const [r, hh2, y] of lv) put(cone, x, (y - 0.4) * sc, z, r * sc, hh2 * sc, r * sc, snowy ? (cx, cy, cz, nx, ny) => (ny > 0.5 ? col : [col[0] * 0.82, col[1] * 0.82, col[2] * 0.82]) : leaf(col, 1.2 * sc, top - 1.2 * sc));
    } else if (sp === 2) {          // feuillu : un houppier en plusieurs masses
      trunk2(0.55, 3.4, TRUNK); const f = leaf(col, 2.4 * sc, 5.2 * sc);
      put(lump, x, 5.0 * sc, z, 2.6 * sc, 2.2 * sc, 2.6 * sc, f);
      put(lump, x + ox(0) * 2.4 * sc, 6.3 * sc, z + ox(1) * 2.4 * sc, 1.9 * sc, 1.7 * sc, 1.9 * sc, f);
      if (RICH) put(lump, x + ox(2) * 3 * sc, 4.4 * sc, z + ox(3) * 3 * sc, 1.7 * sc, 1.5 * sc, 1.7 * sc, f);
    } else if (sp === 3) {          // peuplier : haut et étroit
      trunk2(0.45, 2.4, TRUNK); put(lump, x, 6.2 * sc, z, 1.35 * sc, 4.6 * sc, 1.35 * sc, leaf(col, 1.8 * sc, 9 * sc));
    } else if (sp === 4) {          // bouleau : tronc clair, feuillage plus tendre
      trunk2(0.32, 4.6, BIRCH); const c2 = [LIGHT[0] * j, LIGHT[1] * j, LIGHT[2] * j], f = leaf(c2, 3.2 * sc, 3.8 * sc);
      put(lump, x, 5.2 * sc, z, 1.7 * sc, 2.0 * sc, 1.7 * sc, f);
      if (RICH) put(lump, x + ox(4) * 1.8 * sc, 6.4 * sc, z + ox(5) * 1.8 * sc, 1.2 * sc, 1.3 * sc, 1.2 * sc, f);
    } else {          // buisson : bas, sans tronc
      const f = leaf(col, 0, 2.4 * sc);
      put(lump, x, 0.9 * sc, z, 1.7 * sc, 1.2 * sc, 1.7 * sc, f); put(lump, x + ox(6) * 2.2 * sc, 0.8 * sc, z + ox(7) * 2.2 * sc, 1.3 * sc, 1.0 * sc, 1.3 * sc, f);
    }
    Q.identity();
  }
  const lr = clamp(Track.R1 * 0.3, 22, 60), noLake = Track.def.id === 'roval', pitMid = (PT.entryS + PT.exitS) / 2, pitHalf = Math.abs(PT.exitS - PT.entryS) / 2;
  const nearPit = (s, m) => Math.abs(Track.wrapDelta(s, pitMid)) < pitHalf + m;
  for (let i = 0; i < N; i += 2) {
    const s = i * ds, tiers = standTiers(s), r = hash2(i, 41), sc = 0.8 + hash2(i, 43) * 0.7;
    if (r < 0.5 * dens) { const lat = E - (tiers ? 30 + tiers * tierD + 9 : 38) - hash2(i, 47) * 60, p = pt(i, lat, 0); tree(p[0], p[2], sc, hash2(i, 49)); }
    if (r > 0.82 && dens > 0.5 && s > -1e9) {                                               // intérieur : une rangée espacée derrière la barrière
      if (nearPit(s, 40)) continue;
      const p = pt(i, Track.infLat + 7 + hash2(i, 53) * 6, 0);
      if (!noLake && (p[0] / (2.3 * lr + 10)) ** 2 + (p[2] / (lr + 10)) ** 2 < 1) continue;
      tree(p[0], p[2], sc * 0.9, hash2(i, 55));
    }
  }
  // ---- panneaux publicitaires hors de la piste : une seule texture, un seul maillage
  if (LV < 0) return;          // Ultra bas : pas de panneaux
  if (!_adTex) _adTex = makeAdAtlas();
  const pos = [], uv = [], idx = [], pillG2 = new THREE.BoxGeometry(0.3, 6, 0.3), nBoards = Math.max(4, Math.round(Track.total / 420));
  let nAd = 0;
  for (let b = 0; b < nBoards && nAd < 10; b++) {
    const s = (b + 0.5) * Track.total / nBoards - Track.halfL, f = Track.frame(s, {});
    if (standTiers(s) || nearPit(s, 50)) continue;
    const k = nAd % 6, w = 6.5, h = 2.0, u0 = (k % 2) / 2, v1 = 1 - Math.floor(k / 2) / 3, v0 = v1 - 1 / 3, base = pos.length / 3;
    const i = Math.round((((s % Track.total) + Track.total) % Track.total) / ds) % N, y = outerH(i) + 6.4, lat = E - 5, x = f.x + f.lx * lat, z = f.z + f.lz * lat, tx = f.lz, tz = -f.lx;
    pos.push(x - tx * w, y - h, z - tz * w, x + tx * w, y - h, z + tz * w, x + tx * w, y + h, z + tz * w, x - tx * w, y + h, z - tz * w);
    uv.push(u0, v0, u0 + 0.5, v0, u0 + 0.5, v1, u0, v1); idx.push(base, base + 1, base + 2, base, base + 2, base + 3); nAd++;
    for (const d of [-5, 5]) B.addGeo(pillG2, M.makeTranslation(x + tx * d, 3.0, z + tz * d), () => POST, 0);
  }
  if (nAd) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals(); const back = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x7a828e, side: THREE.BackSide })); back.userData.noLift = true; parent.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: _adTex })), back);          // texte côté piste ; dos gris (avant : « XORTIN » vu de derrière)
  }
}

/* nuages : une seule grappe instanciée, accrochée au ciel (elle suit la caméra) */
function buildClouds(sky) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  for (const [x, y, r] of [[40, 38, 22], [64, 30, 28], [90, 38, 22], [60, 44, 26]]) { const gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); }
  const tex = srgbTex(new THREE.CanvasTexture(c)), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, opacity: 0.85 });
  const n = 16, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.5), mat, n), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(Math.PI / 2, 0, 0), V = new THREE.Vector3(), SC = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash2(i, 61) * 0.3, rad = 900 + hash2(i, 63) * 1300, y = 280 + hash2(i, 65) * 380, w = 520 + hash2(i, 67) * 560;
    Q.setFromEuler(E); T.compose(V.set(Math.cos(a) * rad, y, Math.sin(a) * rad), Q, SC.set(w, w, 1)); m.setMatrixAt(i, T);
  }
  m.frustumCulled = false; m.renderOrder = -0.5; sky.add(m); return m;
}
