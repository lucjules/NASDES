'use strict';
/* =====================================================================
   4b. DÉCOR DÉTAILLÉ : bandes de gomme, grillage pare-débris, toits de tribunes, arbres, piles de pneus, panneaux publicitaires, nuages
   Presque tout est fusionné dans la géométrie du décor (1 appel de dessin) ; seuls les panneaux (1 texture) et les nuages ont leur propre objet.
   ===================================================================== */
const GREENS = [0x2f7d3e, 0x3a8f48, 0x2a6e3a, 0x4a9a52, 0x357f45].map(rgb), TRUNK = rgb(0x6b4a2b);
/* S : contexte fourni par buildWorld (maillages d'échantillons de la piste, aides de placement) */
function buildScenery(B, S, parent) {
  const { N, ds, pt, hh, E, lat0, tierD, tierH, standTiers, M, UP, strip, outerH } = S, PT = CFG.pit;
  const LV = S.level == null ? 2 : S.level, dens = LV < 0 ? 0 : [0.35, 0.7, 1, 1.6][LV];          // 3 : Hyper (décor dense)                                            // niveau de détail : 0 léger · 1 moyen · 2 complet
  // ---- bandes de gomme dans les virages (la trajectoire basse et la haute)
  /* La gomme assombrit l'asphalte du circuit au lieu de poser son propre gris (deux dalles noires sur le béton clair, et sur la terre du
     rallycross). Elle monte et s'efface sur une quarantaine de mètres, en long comme en travers, et il n'y en a ni sur la terre ni sur la glace */
  const noRub = Track.dirt || Track.def.surface === 'ice', AS = (Track.def.asph || [0x3c424c, 0x383e48]).map(rgb);
  const RW = Math.max(1, Math.round(42 / ds)), rubK = new Float32Array(N);
  if (!noRub) {
    const bare = (i) => !isFinite(Track.cornerRadius(i * ds, 0)) || Track.dirtAt(i * ds) || (Track.def.mixed && Track.dirtAt(i * ds - 36));
    let d = RW; for (let q = 0; q < 2 * N; q++) { const i = q % N; d = bare(i) ? 0 : Math.min(RW, d + 1); rubK[i] = d / RW; }
    d = RW; for (let q = 2 * N - 1; q >= 0; q--) { const i = q % N; d = bare(i) ? 0 : Math.min(RW, d + 1); rubK[i] = Math.min(rubK[i], d / RW); }
  }
  const rub = (w) => (i) => { const k = 1 - 0.17 * w * rubK[i], c = AS[((i / 12) | 0) & 1]; return rubK[i] > 0.02 ? [c[0] * k, c[1] * k, c[2] * k] : null; };
  /* toujours sur la piste : sur une piste étroite (karting, 9 m), les bandes débordaient sur l'herbe et sur la piste voisine */
  const rIa = Math.min(1.5, Track.HW - 2.5), rIb = Math.min(6.5, Track.HW - 0.5), rOa = Math.max(-8, -Track.HW + 0.5), rOb = Math.max(rOa + 1.5, Math.min(-4, rOa + 4));
  if (!noRub) for (const [a, b] of [[rIa, rIb], [rOa, rOb]]) {
    if (LV < 2) { strip(a, b, 0.03, rub(0.75)); continue; }
    const e = (b - a) * 0.22; strip(a, a + e, 0.03, rub(0.45)); strip(a + e, b - e, 0.03, rub(1)); strip(b - e, b, 0.03, rub(0.45));
  }
  // ---- grillage pare-débris derrière le mur : poteaux + deux lisses
  const postG = new THREE.BoxGeometry(0.14, 4.2, 0.14), RAIL = rgb(0x59606c), POST = rgb(0x7d8594);
  const fl = Track.wallLat - 0.3, inTun = (i) => typeof trackTunnel === 'function' && trackTunnel(i * ds);          // pas de grillage dans un tunnel (OVALIA 3)
  const GR = Track.lieu.grillage, noFence = !!Track.def.rails || GR === 'non', near = (i) => { if (GR !== 'public') return true; for (let q = -5; q <= 5; q++) if (standTiers(((i + q + N) % N) * ds)) return true; return false; };          // le lieu (02b-lieux.js) : grillage partout, devant le public seulement, ou pas du tout
           // rambardes variables : le grillage suit la protection (04g-barriers.js)
  if (!noFence) for (let i = 0; i < N; i += (LV <= 0 ? 6 : 3)) { if (inTun(i) || !near(i)) continue; if (Track.cross && (Track.nearCross(i * ds, 36) || Track.onOtherRoad(pt(i, fl, 0)[0], pt(i, fl, 0)[2], i * ds, 5))) continue; const p = pt(i, fl, outerH(i) + 1.3 + 2.1); B.addGeo(postG, M.makeTranslation(p[0], p[1], p[2]), () => POST, 0); }
  for (const hgt of (noFence || LV <= 0 ? [] : LV === 1 ? [3.9] : [2.0, 3.9])) for (let i = 0; i < N; i++) {
    if (inTun(i) || !near(i)) continue;
    if (Track.cross && (Track.nearCross(i * ds, 36) || Track.onOtherRoad(pt(i, fl, 0)[0], pt(i, fl, 0)[2], i * ds, 5))) continue;
    const a = outerH(i) + 1.3 + hgt, b = outerH(i + 1) + 1.3 + hgt;
    B.quad(pt(i, fl, a), pt(i, fl, a + 0.1), pt(i + 1, fl, b + 0.1), pt(i + 1, fl, b), RAIL, [S.LX[i], 0, S.LZ[i]]);
    B.quad(pt(i, fl, a), pt(i + 1, fl, b), pt(i + 1, fl, b + 0.1), pt(i, fl, a + 0.1), RAIL, [-S.LX[i], 0, -S.LZ[i]]);
  }
  /* toits de tribunes : avec les tribunes, dans js/04h-tribunes.js (audit 8, lot F3) */
  // ---- arbres : en bordure extérieure (hors tribunes) et le long de la barrière intérieure (loin des stands et du lac)
  const cone = new THREE.ConeGeometry(1, 1, 6, 1, true), trunk = new THREE.BoxGeometry(1, 1, 1), T4 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3();
  const onRoad = (x, z) => { const q = Track.project(x, z, {}); return Math.abs(q.lat) < Track.HW + 10; };
  const TS0 = (Track.def.pal || {}).trees, TS = TS0 === 'loin' ? 'none' : TS0;          // arbres du lieu : 'none' (désert, ville, port), 'snow' (sapins enneigés)
  /* plan 2027, lot 4 : 6 espèces (pin, sapin, feuillu, peuplier, bouleau, buisson) au lieu d'un seul sapin, chacune tournée et teintée
     à sa façon ; le feuillage s'assombrit vers le bas et dessous (lumière filtrée), comme un vrai arbre. Moins de pièces en Moyen et Bas */
  const RICH = LV >= 2, ico = new THREE.IcosahedronGeometry(1, 0), oct = new THREE.OctahedronGeometry(1, 0), lump = RICH ? ico : oct, YAX = new THREE.Vector3(0, 1, 0);
  const BIRCH = rgb(0xd8d2c2), LIGHT = rgb(0x6f9f4a);
  const leaf = (col, y0, H) => (cx, cy, cz, nx, ny) => { const k = (0.68 + 0.34 * clamp((cy - y0) / H, 0, 1)) * (ny < -0.25 ? 0.72 : 1); return [col[0] * k, col[1] * k, col[2] * k]; };
  const put = (g, x, y, z, sx, sy, sz, fn) => B.addGeo(g, T4.compose(V.set(x, y, z), Q, SC.set(sx, sy, sz)), fn, 0);
  function tree(x, z, sc, h) {
    if (TS === 'none' || onRoad(x, z) || !Tribunes.treeOk(x, z, 2.6 * sc) || (typeof trackGorge === 'function' && trackGorge(x, z))) return;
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
    if (r < 0.5 * dens) { const lat = E - (tiers ? Track.standGap + tiers * tierD + 9 : 38) - hash2(i, 47) * 60, p = pt(i, lat, 0); tree(p[0], p[2], sc, hash2(i, 49)); }
    if (r > 0.82 && dens > 0.5 && s > -1e9) {                                               // intérieur : une rangée espacée derrière la barrière
      if (nearPit(s, 40)) continue;
      const p = pt(i, Track.infLat + 7 + hash2(i, 53) * 6, 0);
      if (!noLake && (p[0] / (2.3 * lr + 10)) ** 2 + (p[2] / (lr + 10)) ** 2 < 1) continue;
      tree(p[0], p[2], sc * 0.9, hash2(i, 55));
    }
  }
  // ---- publicité (04a-marques.js) : une seule image, un maillage pour les grands panneaux, un pour les murs
  if (LV < 0) return;          // Ultra bas : pas de panneaux
  const AD = Marques.sheet(false), WALLS = Marques.sheet(false), L0 = Marques.pool(PitLayout.want.disc), PQ = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 }, close2 = (x, z, s, m) => { Track.project(x, z, PQ); return Math.abs(Track.wrapDelta(PQ.s, s)) > 40 && Math.abs(PQ.lat) < Track.HW + m; }, brand = (q) => L0[(q * 7 + trackStyle().pan * 3) % L0.length];
  /* grands panneaux sur poteaux : un tous les 200 m environ, là où il n'y a ni public ni stands */
  const pillG2 = new THREE.BoxGeometry(0.3, 6, 0.3), nBoards = clamp(Math.round(Track.total / 200), 4, LV >= 2 ? 26 : 14); let nAd = 0;
  for (let b = 0; b < nBoards; b++) {
    const s = (b + 0.5) * Track.total / nBoards - Track.halfL, f = Track.frame(s, {});
    if (standTiers(s) || nearPit(s, 50)) continue;
    const w = 6.3, h = 2.1, i = Math.round((((s % Track.total) + Track.total) % Track.total) / ds) % N, y = outerH(i) + 6.4, lat = (Track.def.rails ? Barriers.outer(s) : Track.wallLat) - 5.5, x = f.x + f.lx * lat, z = f.z + f.lz * lat, tx = f.lz, tz = -f.lx;
    if (close2(x, z, s, 14)) continue;
    AD.q(brand(nAd++), [x - tx * w, y - h, z - tz * w], [x + tx * w, y - h, z + tz * w], [x + tx * w, y + h, z + tz * w], [x - tx * w, y + h, z - tz * w]);
    for (const d of [-5, 5]) B.addGeo(pillG2, M.makeTranslation(x + tx * d, 3.0, z + tz * d), () => POST, 0);
  }
  /* les murs : des bandes de trois plaques de la même marque, puis un vide ; derrière le rail ou les pneus sur les circuits à rambardes */
  const RL = !!Track.def.rails, MUR = RL ? 'rail' : Track.lieu.mur, bas = MUR === 'bas', pw = RL ? 3.6 : bas ? 1.9 : 3.0, ph = pw / 3, y0 = RL ? 0.95 : bas ? 0.11 : 0.16;
  if (MUR === 'beton' || bas || RL) {
    const at = (s, lat, y) => { const q = ((s % Track.total) + Track.total) % Track.total / ds, i = Math.floor(q) % N, k = q - Math.floor(q), a = pt(i, lat, outerH(i) + y), b = pt(i + 1, lat, outerH(i + 1) + y); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
    const side = (sd, latOf, gap) => { const run = pw * 3 + 0.3, n = Math.floor(Track.total / (run + gap));
      for (let g = 0; g < n; g++) for (let c = 0; c < 3; c++) {
        const s = g * Track.total / n + c * (pw + 0.06) + 0.5, e = s + pw, la = latOf(s), lb = latOf(e); if (!(Math.abs(la - lb) < 0.6) || inTun(Math.floor(s / ds) % N) || Barriers.ouvrage && Barriers.ouvrage(s)) continue;
        const a = at(s, la, y0), b = at(e, lb, y0); if (Track.cross && (Track.nearCross(s, 40) || Track.onOtherRoad(a[0], a[2], s, 5))) continue; if (close2(a[0], a[2], s, RL ? 6 : 1)) continue;
        const up = (p) => [p[0], p[1] + ph, p[2]], fl2 = Math.abs(a[1] - b[1]) < 0.8; if (!fl2) continue;
        const kb = brand(g * 2 + (sd < 0 ? 0 : 1)); if (sd < 0) WALLS.q(kb, b, a, up(a), up(b)); else WALLS.q(kb, a, b, up(b), up(a));
      } };
    side(-1, RL ? (s) => Barriers.outer(s) - 0.95 : () => Track.wallLat + 0.03, RL ? 26 : 14);
    if (RL) side(1, (s) => (nearPit(s, 60) ? NaN : Barriers.inner(s) + 0.95), 34);
  }
  for (const [A, id, two] of [[AD, 'net', 1], [WALLS, 'mur', RL]]) {
    const m = A.mesh(id); if (!m) continue; parent.add(m);
    if (two) { const back = new THREE.Mesh(m.geometry, new THREE.MeshLambertMaterial({ color: 0x7a828e, side: THREE.BackSide })); back.userData.noLift = true; parent.add(back); }          // dos gris : vu de derrière, pas de texte à l'envers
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
