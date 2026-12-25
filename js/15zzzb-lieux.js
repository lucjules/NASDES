'use strict';
/* =====================================================================
   15zzzb. LIEUX DES CIRCUITS (repris du lot 12 du plan 2027, branche annulée en décembre)
   - Les circuits des catégories spéciales habillés : rallycross des Pins, du Val d'Ombre et Park, arène du Môle,
     arène de la Ferraille, stade des Titans, pelouse du Comté.
   - Les 12 circuits d'origine prennent un nom de lieu et un décor (avant : « Short track », « Ovale moyen »…,
     et le seul décor commun).
   - Le portique de départ porte le nom du circuit (04-world.js, makeBannerTexture).
   Les tailles des voitures spéciales, l'autre moitié du lot 12, étaient déjà faites par la refonte R14.
   ===================================================================== */

/* =====================================================================
   CIRCUITS DES CATÉGORIES SPÉCIALES (plan 06-circuits §3.8 et §3.9) : on garde les tracés et les noms, on refait l'habillage.
   - Portique de départ : il porte le nom du lieu (traduit) ; les circuits d'origine sans lieu gardent « OVALIA SPEEDWAY ».
   - Rallycross des Pins : pinède (pins parasols et pins sylvestres), sol de sable, gradins en bois, balisage du tour joker
     (avant : décor de la Forêt des Brumes, et pas de cônes ni de panneau au tour joker).
   - Rallycross du Val d'Ombre : vallon ombragé (sapins et feuillus serrés), rochers moussus, fougères, nappes de brume,
     talus de spectateurs, tour joker (avant : seulement le tour joker).
   - Rallycross Park : gradins, postes de commissaires, arbres, tour joker (avant : seulement le tour joker).
   - Arène du Môle : gradins, tour des juges et tableau des notes, néons de couleur (en plus des conteneurs et des mâts).
   - Arène de la Ferraille : palissades de tôle rouillée, fûts.  Stade des Titans : flancs des rampes de saut à chevrons.
   - Pelouse du Comté : herbe tondue en bandes bien visibles.
   ===================================================================== */
Object.assign(TRACKS.rx3, { theme: 'pins' }); TRACKS.rx3.pal = Object.assign({}, TRACKS.rx3.pal, { grass: [0x8f9a5c, 0x87925a], talus: 0xbaa67b, ground: 0x8d945f, rock: 0xb3a17c });
Object.assign(TRACKS.rx4, { theme: 'ombre', pal: { grass: [0x3d6b35, 0x386530], talus: 0x30532a } });
TRACKS.lawn.asph = [0x5aa847, 0x468e38];          // bandes de tonte (avant 0x4f9a3e / 0x4a9339 : presque pareils, la bande ne se voyait pas)
{
  const WOOD = [rgb(0x9a6a40), rgb(0x84593a)], STEEL = [rgb(0x9aa3ad), rgb(0x8a929c)], CROWD = [0xd62839, 0x2f6fd6, 0xf2b134, 0x2a9d8f, 0xeeeeee, 0x8338ec, 0x1a1c20, 0xf28482].map(rgb);
  /* gradins de 4 marches au bord de la piste, à la fraction u du tour, côté intérieur (side 1) ou extérieur (-1) ; rien s'ils n'ont pas la place */
  const bleachers = (c, u, side, col, L) => {
    const { LV, rnd, put, fits, BOX } = c, f = Track.frame(Track.total * u, {}), r = Math.atan2(f.lx, f.lz), at = (t) => { const lat = side > 0 ? Track.infLat + 4 + t * 1.3 : Track.wallLat - 4 - t * 1.3; return [f.x + f.lx * lat, f.z + f.lz * lat]; };
    const a = at(0), b = at(3); if (!fits(a[0], a[1], L, 1.4, r, 3) || !fits(b[0], b[1], L, 1.4, r, 3)) return false;
    const n = Math.floor(L / 2);
    for (let t = 0; t < 4; t++) { const [x, z] = at(t); put(BOX, x, 0.25 + t * 0.5, z, L, 0.5 + t, 1.3, r, col[t & 1]);
      if (LV >= 2) for (let k = 0; k < n; k++) if (rnd(k + t * 31, 7 + Math.round(u * 100)) < 0.62) put(BOX, x + Math.cos(r) * (k - (n - 1) / 2) * 2, 0.95 + t, z - Math.sin(r) * (k - (n - 1) / 2) * 2, 0.5, 0.9, 0.4, r, CROWD[((rnd(k * 5 + t, 13) * CROWD.length) | 0)]); }
    const [x, z] = at(3.6); put(BOX, x, 4.4, z, L, 1.0, 0.08, r, col[1]); return true;
  };
  /* tour joker : cônes que l'on peut renverser (04g-barriers.js) et panneau orange avant l'entrée du couloir (comme à Roche-Grise) */
  const jokerMark = (c) => { const J = Track.def.joker; if (!J) return; Cones.joker(); const f = {}; Track.frame(Track.sOfU(J.u0) - 8, f); const lat = Track.HW + 4.5, x = f.x + f.lx * lat, z = f.z + f.lz * lat;
    c.put(c.BOX, x, 1.1, z, 0.2, 2.2, 0.2, 0, rgb(0xf2f4f7)); c.put(c.BOX, x, 2.5, z, 2.6, 1.0, 0.1, Math.atan2(f.lx, f.lz) + Math.PI / 2, rgb(0xff7a1a)); };
  /* nappe de brume : disque translucide au bord flou, posé à faible hauteur (Val d'Ombre) */
  const mistTex = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); };
  Object.assign(THEMES3, {
    pins(c) {
      const { N, LV, MAX, rnd, put, inner, outer, clear, SPH, DODE } = c, TRUNK = rgb(0x8a5a3a), CROWN = [0x2f5a32, 0x3a6a3a, 0x355f2f].map(rgb), PINE = rgb(0x2c5233), SAND = [0xd8c08a, 0xcdb582, 0xe2cc9c].map(rgb);
      woods(c, [120, 300, 560, 820][LV], LV >= 2 ? 3 : 2, 7, 9, (x, z, a, b) => {          // pins parasols (tronc nu, couronne plate) et pins sylvestres
        const h = 13 + b * 8;
        if (a < 0.65) { if (!Tribunes.treeOk(x, z, h * 0.26)) return; put(CYL6, x, h * 0.36, z, h * 0.04, h * 0.72, h * 0.04, 0, TRUNK); put(SPH, x, h * 0.8, z, h * 0.5, h * 0.2, h * 0.5, 0, leafShade(CROWN[(b * 3) | 0], h * 0.7, h * 0.2)); }
        else pineAt(c, x, z, h, PINE, false);
      });
      for (let k = 0; k < [6, 12, 20, 28][LV]; k++) { const i = (k * 61 + 13) % N, p = (k & 1 ? inner : outer)(i, 3 + rnd(k, 3) * 6), s = 2 + rnd(k, 5) * 3; if (clear(p[0], p[2], 2.5)) put(DODE, p[0], 0, p[2], s * 1.4, 0.35, s, rnd(k, 7) * 6, SAND[k % 3]); }          // bancs de sable
      bleachers(c, 0.1, -1, WOOD, 22); bleachers(c, 0.5, 1, WOOD, 22); if (LV >= 1) bleachers(c, 0.76, -1, WOOD, 18);          // gradins en bois
      jokerMark(c);
      if (MAX) for (let k = 0; k < 12; k++) { const i = (k * 43 + 21) % N, p = (k & 1 ? inner : outer)(i, 9 + rnd(k, 9) * 8); if (clear(p[0], p[2], 4)) put3(c, CYL6, p[0], 0.3, p[2], 0.6, 5 + rnd(k, 11) * 3, 0.6, 0, rnd(k, 13) * 6, Math.PI / 2, TRUNK); }          // troncs couchés
    },
    ombre(c) {
      const { N, LV, MAX, rnd, put, inner, outer, clear, DODE, CONE, parent } = c, LEAF = [0x2f5a2c, 0x3a6431, 0x274d27, 0x46703a].map(rgb), FIR = rgb(0x1f4029), MOSS = rgb(0x4f7a34), STONE = rgb(0x6a6f66), FERN = rgb(0x3f7a33);
      woods(c, [160, 380, 700, 980][LV], LV >= 2 ? 4 : 3, 5, 8, (x, z, a, b) => { const h = 14 + b * 12; if (a < 0.45) pineAt(c, x, z, h * 1.15, FIR, false); else leafyAt(c, x, z, h, LEAF[(b * 4) | 0]); });
      for (let k = 0; k < [8, 18, 30, 44][LV]; k++) { const i = (k * 37 + 5) % N, p = (k & 1 ? inner : outer)(i, 2 + rnd(k, 3) * 10), s = 0.8 + rnd(k, 5) * 2.4; if (clear(p[0], p[2], 2)) put(DODE, p[0], s * 0.3, p[2], s * 1.2, s * 0.75, s, rnd(k, 7) * 6, (cx, cy, cz, nx, ny) => (ny > 0.35 ? MOSS : STONE)); }          // rochers moussus
      if (LV >= 2) for (let k = 0; k < [0, 0, 40, 80][LV]; k++) { const i = (k * 29 + 11) % N, p = (k & 1 ? inner : outer)(i, 1.5 + rnd(k, 15) * 6); if (clear(p[0], p[2], 1.2)) put(CONE, p[0], 0.35, p[2], 1.5, 0.7, 1.5, rnd(k, 17) * 6, FERN); }          // fougères
      bleachers(c, 0.06, -1, STEEL, 20); if (LV >= 1) bleachers(c, 0.55, 1, STEEL, 16);
      jokerMark(c);
      if (LV >= 2) {          // nappes de brume dans le vallon (transparentes, sans écriture de profondeur)
        const mat = new THREE.MeshBasicMaterial({ map: mistTex(), color: 0xdfe6e8, transparent: true, opacity: 0.16, depthWrite: false, fog: true }), geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
        for (let k = 0; k < (MAX ? 16 : 10); k++) { const i = (k * 97 + 31) % N, p = (k & 1 ? inner : outer)(i, 10 + rnd(k, 19) * 26), s = 40 + rnd(k, 21) * 40; if (!clear(p[0], p[2], 6)) continue;
          const m = new THREE.Mesh(geo, mat); m.position.set(p[0], 1.2 + rnd(k, 23) * 2.5, p[2]); m.scale.set(s, 1, s * 0.7); m.rotation.y = rnd(k, 25) * 6; m.renderOrder = 2; parent.add(m); }
      }
    },
    rx(c) {
      const { N, LV, MAX, rnd, put, inner, outer, clear, free, BOX, yaw } = c, LEAF = [0x4f8a3a, 0x5a9640, 0x46803a].map(rgb), WH = rgb(0xf2f4f7), OR = rgb(0xff7a1a);
      woods(c, [40, 110, 200, 300][LV], 2, 10, 10, (x, z, a, b) => leafyAt(c, x, z, 9 + b * 7, LEAF[(a * 3) | 0]));
      bleachers(c, 0.3, -1, STEEL, 24); if (LV >= 1) bleachers(c, 0.66, 1, STEEL, 20);
      for (let i = 0; i < N; i += Math.max(1, Math.round(140 / c.ds))) { if (!free(i, 10)) continue; const p = outer(i, 2.5), r = yaw(i); if (!clear(p[0], p[2], 1.5)) continue;          // postes de commissaires
        put(BOX, p[0], 1.1, p[2], 1.6, 2.2, 1.6, r, WH); put(BOX, p[0], 2.35, p[2], 2.0, 0.3, 2.0, r, OR); }
      jokerMark(c);
      if (MAX) for (let k = 0; k < 8; k++) { const i = (k * 53 + 9) % N, p = inner(i, 6 + rnd(k, 3) * 6); if (clear(p[0], p[2], 3)) for (let h = 0; h < 3; h++) put(c.CYL, p[0], 0.15 + h * 0.3, p[2], 0.84, 0.3, 0.84, 0, rgb(0x1a1c20)); }          // piles de pneus
    },
    /* Rallycross des Sables : le désert (05h-tracks3.js), des gradins et le balisage du tour joker */
    sables(c) { THEMES3.desert(c); bleachers(c, 0.08, -1, WOOD, 22); if (c.LV >= 1) bleachers(c, 0.6, -1, WOOD, 18); jokerMark(c); }
  });
  /* Arène du Môle : gradins, tour des juges avec le tableau des notes, néons */
  const dz = THEMES3.driftzone;
  THEMES3.driftzone = function (c) {
    dz(c);
    const { N, LV, put, outer, clear, free, BOX, yaw, parent } = c, NEON = [0xff2d95, 0x29b6ff, 0xffd23f, 0x9d4dff, 0x1de9b6], B3 = NEON.map(() => new GeoBuilder());          // un maillage par couleur (les couleurs par sommet passent par le grain du décor, 04d-look.js, qui veut des normales)
    bleachers(c, 0.27, -1, STEEL, 24); bleachers(c, 0.72, -1, STEEL, 24);
    { const f = Track.frame(Track.total * 0.12, {}), lat = Track.infLat + 5, x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz);          // tour des juges (devant les conteneurs, posés à 12 m et plus)
      if (c.fits(x, z, 6, 4, r, 4)) {
        for (const [a, b] of [[-2.6, -1.6], [2.6, -1.6], [-2.6, 1.6], [2.6, 1.6]]) put(CYL6, x + Math.cos(r) * a + Math.sin(r) * b, 3, z - Math.sin(r) * a + Math.cos(r) * b, 0.2, 6, 0.2, 0, rgb(0x8c939e));
        put(BOX, x, 6.15, z, 6.2, 0.3, 4.2, r, rgb(0x5a6270)); put(BOX, x, 7.6, z, 6, 2.6, 4, r, (cx, cy, cz, nx, ny, nz) => (ny > 0.5 ? rgb(0x2a3038) : Math.abs(nx * Math.sin(r) + nz * Math.cos(r)) > 0.5 ? rgb(0x9fc3d8) : rgb(0xe8e8e8)));
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const g = cv.getContext('2d'), en = I18N.lang === 'en';
        g.fillStyle = '#0b0e16'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#ffd23f'; g.font = '900 30px "Arial Black",Impact,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T('JUGES'), 256, 24);
        ['9,4', '8,8', '9,7'].forEach((s, k) => { g.strokeStyle = '#29b6ff'; g.lineWidth = 4; g.strokeRect(14 + k * 166, 46, 150, 104); g.fillStyle = '#ff2d95'; g.font = '900 64px "Arial Black",Impact,Arial,sans-serif'; g.fillText(en ? s.replace(',', '.') : s, 89 + k * 166, 100); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.25), new THREE.MeshBasicMaterial({ map: srgbTex(new THREE.CanvasTexture(cv)), toneMapped: false }));
        m.position.set(x - f.lx * 2.2, 10.4, z - f.lz * 2.2); m.rotation.y = Math.atan2(-f.lx, -f.lz); parent.add(m);
        put(BOX, x - f.lx * 2.05, 10.4, z - f.lz * 2.05, 7.4, 2.45, 0.2, r, rgb(0x1a1c20)); for (const a of [-3, 3]) put(BOX, x + Math.cos(r) * a, 9.2, z - Math.sin(r) * a, 0.2, 2.2, 0.2, r, rgb(0x5a6270));
      } }
    if (LV >= 1) for (let i = 0; i < N; i += Math.max(1, Math.round(26 / c.ds))) { if (!free(i, 6)) continue; const p = outer(i, 1.4), r = yaw(i); if (!clear(p[0], p[2], 1)) continue;          // néons sur portiques, le long du mur
      const k1 = (i * 7) % NEON.length, k2 = (i * 7 + 2) % NEON.length; put(BOX, p[0] + Math.cos(r) * 3.6, 2, p[2] - Math.sin(r) * 3.6, 0.15, 4, 0.15, r, rgb(0x2a3038)); put(BOX, p[0] - Math.cos(r) * 3.6, 2, p[2] + Math.sin(r) * 3.6, 0.15, 4, 0.15, r, rgb(0x2a3038));
      c.M.compose(new THREE.Vector3(p[0], 3.9, p[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(7.4, 0.14, 0.14)); B3[k1].addGeo(new THREE.BoxGeometry(1, 1, 1), c.M, () => [1, 1, 1], 0);
      c.M.compose(new THREE.Vector3(p[0], 2.6, p[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(7.4, 0.1, 0.1)); B3[k2].addGeo(new THREE.BoxGeometry(1, 1, 1), c.M, () => [1, 1, 1], 0); }
    B3.forEach((b, k) => { if (b.p.length) parent.add(new THREE.Mesh(b.build(), new THREE.MeshBasicMaterial({ color: NEON[k], toneMapped: false }))); });
  };
  /* Arène de la Ferraille : palissades de tôle rouillée derrière le mur, fûts */
  const sc = THEMES3.scrap;
  THEMES3.scrap = function (c) {
    sc(c);
    const { N, LV, rnd, put, outer, inner, clear, free, BOX, CYL, yaw } = c, RUST = [0x8a4a2a, 0x7a5a44, 0x9a6a4a, 0x6c7380, 0x8a5236].map(rgb);
    for (let i = 0; i < N; i += Math.max(1, Math.round(4 / c.ds))) { if (!free(i, 6) || rnd((i / 40) | 0, 3) > 0.6) continue; const p = outer(i, 1.6); if (!clear(p[0], p[2], 1)) continue;
      put(BOX, p[0], 1.3, p[2], 4.1, 2.6, 0.06, yaw(i), RUST[((rnd(i, 5) * RUST.length) | 0)]); }
    for (let k = 0; k < [3, 6, 10, 14][LV]; k++) { const i = (k * 59 + 17) % N, p = (k & 1 ? inner : outer)(i, 3 + rnd(k, 7) * 4); if (!clear(p[0], p[2], 2)) continue;
      for (let n = 0; n < 3; n++) put(CYL, p[0] + (n - 1) * 0.65, 0.45, p[2] + (n & 1) * 0.6, 0.58, 0.9, 0.58, 0, RUST[(k + n) % RUST.length]); }
  };
  /* Stade des Titans : flancs des rampes de saut, planches à chevrons jaunes et noirs */
  const st = THEMES3.stadium;
  THEMES3.stadium = function (c) {
    st(c);
    const H = Track.def.hills || [], f = {}, Y = rgb(0xf2c230), K = rgb(0x1a1c20);
    for (const [u, , w] of H) { const s0 = u * Track.total, half = Math.max(6, w * Track.total * 1.2);
      for (let s = s0 - half, k = 0; s <= s0 + half; s += 1.5, k++) { Track.frame(s, f); const r = Math.atan2(f.lx, f.lz);
        for (const lat of [Track.HW + 0.5, -(Track.HW + 0.5)]) c.put(c.BOX, f.x + f.lx * lat, 0.6, f.z + f.lz * lat, 1.5, 1.2, 0.1, r, k & 1 ? Y : K); } }
  };
}

/* ---------- les 12 circuits d'origine (06-circuits §3.1 à §3.4) : un nom de lieu, un décor (avant : « OVALIA SPEEDWAY »
   sur le portique et le seul décor commun) ---------- */
{
  const NAMES = { short: 'Short track du Pré-Fleuri', inter: 'Ovale des Grands-Champs', interc: 'Ovale des Grands-Champs (chicane)', super: 'Speedway des Hautes-Terres', tri: 'Tri-ovale des Trois-Croix',
    roval: 'Roval de Bel-Air', rovalin: 'Roval de Bel-Air (intérieur)', dirt: 'Terre battue des Saules', eight: 'Le Huit de la Foire', road: 'Circuit des Collines', roads: 'Circuit des Collines (court)', roadl: 'Circuit des Collines (long)' };
  const THEME = { short: 'prefleuri', inter: 'champs', interc: 'champs', super: 'hautesterres', tri: 'troiscroix', roval: 'belair', rovalin: 'belair', dirt: 'saules', eight: 'foire', road: 'collines', roads: 'collines', roadl: 'collines' };
  for (const id in NAMES) if (TRACKS[id]) Object.assign(TRACKS[id], { name: NAMES[id], theme: THEME[id] });
  { const o = typeof SETTINGS !== 'undefined' && SETTINGS.find((x) => x.key === 'track'); if (o && o.opts.length === TRACK_ORDER.length) o.opts = TRACK_ORDER.map((id) => TRACKS[id].name); }          // réglage « Circuit » de la course rapide : les mêmes noms
  const WH = rgb(0xf2f4f7), DARK = rgb(0x2a3038), GREY = rgb(0x8c939e), TEAM = [0xd62839, 0x2f6fd6, 0xf2b134, 0x2a9d8f, 0x8338ec, 0xf28482].map(rgb);
  /* premier emplacement libre parmi les fractions du tour us, à la distance d du bord (side 1 : intérieur, -1 : extérieur) ;
     sinon, le premier libre en faisant le tour depuis us[0] (pas de 3 %) */
  const spot = (c, us, side, d, w, dep, fn) => { for (const u of us.concat(Array.from({ length: 33 }, (_, k) => us[0] + (k + 1) * 0.03))) { const i = c.wrapI(Math.round(u * c.N)); if (!c.free(i, 25)) continue; const p = side > 0 ? c.inner(i, d) : c.outer(i, d), r = c.yaw(i);
    if (c.clear(p[0], p[2], 4) && c.fits(p[0], p[2], w, dep, r, 3)) { fn(p[0], p[2], r, i); return true; } } return false; };
  /* poteaux de projecteurs le long du mur extérieur */
  const poles = (c, every, d) => { const { N, put, outer, inner, clear, free, BOX, yaw } = c; for (let i = 0; i < N; i += Math.max(1, Math.round(every / c.ds))) {
    const st = c.standTiers(i * c.ds); if (!free(i, 10) && !(st && !c.nearPit(i * c.ds, 10))) continue; const p = st ? inner(i, 2) : outer(i, d); if (!clear(p[0], p[2], 2)) continue;          // le long des tribunes : côté pelouse intérieure
    const r = yaw(i); put(CYL6, p[0], 8, p[2], 0.35, 16, 0.35, 0, GREY); put(BOX, p[0], 16.3, p[2], 3.2, 1.1, 0.5, r, (cx, cy, cz, nx, ny, nz) => (Math.abs(nx * Math.sin(r) + nz * Math.cos(r)) > 0.5 ? rgb(0xfff2c4) : DARK)); } };
  /* tentes d'équipes (toit à quatre pans) dans la pelouse intérieure */
  const tents = (c, n, d0) => { const { N, rnd, put, inner, clear, free, BOX, yaw } = c; let k = 0;
    for (let t = 0; t < n * 4 && k < n; t++) { const i = (t * 47 + 7) % N; if (!free(i, 20)) continue; const p = inner(i, d0 + rnd(t, 3) * 8), r = yaw(i) + rnd(t, 5) * 0.4; if (!clear(p[0], p[2], 6) || !c.fits(p[0], p[2], 5, 5, r, 2)) continue;
      const col = TEAM[t % TEAM.length]; for (const [a, b] of [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]]) put(BOX, p[0] + Math.cos(r) * a + Math.sin(r) * b, 1.2, p[2] - Math.sin(r) * a + Math.cos(r) * b, 0.12, 2.4, 0.12, r, GREY);
      put(PYR, p[0], 3.0, p[2], 5.4, 1.4, 5.4, r, col); put(BOX, p[0], 2.2, p[2], 5.2, 0.4, 5.2, r, (cx, cy, cz, nx, ny) => (ny < -0.5 ? WH : col)); k++; } };
  /* mâts de drapeaux géants */
  const flags = (c, n, d) => { const { N, put, outer, clear, free, BOX, yaw } = c; let k = 0;
    for (let t = 0; t < n * 3 && k < n; t++) { const i = (t * 71 + 19) % N; if (!free(i, 12)) continue; const p = outer(i, d); if (!clear(p[0], p[2], 3)) continue; const r = yaw(i) + 0.5, a = TEAM[k % TEAM.length], b = TEAM[(k + 3) % TEAM.length];
      put(CYL6, p[0], 11, p[2], 0.3, 22, 0.3, 0, GREY); put(BOX, p[0] + Math.cos(r) * 3.2, 19.6, p[2] - Math.sin(r) * 3.2, 6.2, 1.9, 0.06, r, a); put(BOX, p[0] + Math.cos(r) * 3.2, 17.7, p[2] - Math.sin(r) * 3.2, 6.2, 1.9, 0.06, r, b); k++; } };
  /* grande enseigne peinte (marque inventée), sur deux pieds, face à la piste */
  const sign = (c, us, side, d, txt, bg, fg) => spot(c, us, side, d, 26, 3, (x, z, r) => {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 240; const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 240); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let px = 150; do { g.font = 'italic 900 ' + px + 'px "Arial Black",Impact,Arial,sans-serif'; if (g.measureText(txt).width <= 960) break; px -= 6; } while (px > 40); g.fillText(txt, 512, 126);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(24, 5.6), new THREE.MeshBasicMaterial({ map: srgbTex(new THREE.CanvasTexture(cv)), side: THREE.DoubleSide }));
    m.position.set(x, 8.6, z); m.rotation.y = side > 0 ? r + Math.PI : r; c.parent.add(m); for (const a of [-9, 9]) c.put(c.BOX, x + Math.cos(r) * a, 3, z - Math.sin(r) * a, 0.5, 6, 0.5, r, GREY); });          // face lisible côté piste (avant : à l'envers côté intérieur)
  /* tour de chronométrage : fût à bandes jaunes et blanches, cabine vitrée */
  const tower = (c, us, side, d) => spot(c, us, side, d, 5, 5, (x, z, r) => { const { put, BOX } = c;
    put(BOX, x, 9, z, 3.2, 18, 3.2, r, rgb(0xd8dde3)); put(BOX, x, 19.2, z, 5, 2.4, 5, r, (cx, cy, cz, nx, ny) => (ny > 0.5 ? DARK : rgb(0x9fc3d8)));
    for (let k = 0; k < 8; k++) put(BOX, x, 3 + k * 1.7, z, 3.3, 1.1, 3.3, r, k & 1 ? rgb(0xffd23f) : WH); });
  /* panneaux de distance avant les gros freinages (150, 100, 50 m : trois, deux, une barres) et postes de commissaires */
  const boards = (c) => { const d = Track.def, f = {}, { put, BOX, clear } = c;
    for (let k = 1; k < d.segs.length; k++) { const g = d.segs[k], pv = d.segs[k - 1]; if (g[0] !== 'A' || Math.abs(g[1]) < 60 || pv[0] !== 'S' || pv[1] < 170) continue;
      const s0 = segS(d, k, 0), lat = g[1] > 0 ? -(Track.HW + (d.apronOuter || 0) + 2.5) : Track.HW + (d.apron || 0) + 2.5;
      [150, 100, 50].forEach((m, j) => { Track.frame(s0 - m, f); const x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz); if (!clear(x, z, 1.5)) return;
        put(CYL6, x, 0.7, z, 0.14, 1.4, 0.14, 0, GREY); put(BOX, x, 2.0, z, 0.08, 1.5, 1.2, r, WH); for (let b = 0; b < 3 - j; b++) put(BOX, x, 1.6 + b * 0.4, z, 0.1, 0.2, 1.05, r, DARK); }); } };
  const marshals = (c, n) => { const { N, put, outer, clear, free, BOX, yaw } = c, OR = rgb(0xff7a1a); for (let k = 0; k < n; k++) { for (let t = 0; t < 6; t++) { const i = c.wrapI(Math.round((k + 0.5) / n * N) + t * 7); if (!free(i, 10)) continue;
    const p = outer(i, 2.5), r = yaw(i); if (!clear(p[0], p[2], 1.5)) continue; put(BOX, p[0], 1.1, p[2], 1.6, 2.2, 1.6, r, WH); put(BOX, p[0], 2.35, p[2], 2.0, 0.3, 2.0, r, OR); put(CYL6, p[0] + 0.6, 3.4, p[2], 0.06, 2, 0.06, 0, GREY); put(BOX, p[0] + 1.1, 4.0, p[2], 0.9, 0.6, 0.03, r, rgb(0xffd23f)); break; } } };
  Object.assign(THEMES3, {
    /* Short track du Pré-Fleuri (soir) : projecteurs sur poteaux, tentes d'équipes dans la pelouse */
    prefleuri(c) { poles(c, c.LV >= 1 ? 60 : 120, 3); tents(c, [3, 5, 7, 9][c.LV], 8); },
    /* Ovale des Grands-Champs (+ chicane) : tour de chronométrage, drapeaux */
    champs(c) { tower(c, [0.04, 0.96, 0.1, 0.9], 1, 10); flags(c, [2, 4, 6, 8][c.LV], 6); tents(c, [2, 3, 5, 6][c.LV], 14); },
    /* Speedway des Hautes-Terres (fin d'après-midi) : drapeaux géants, mur d'enceinte, tour */
    hautesterres(c) { const { N, put, outer, clear, BOX, yaw } = c; flags(c, [4, 8, 12, 16][c.LV], 6); tower(c, [0.03, 0.97, 0.08], 1, 12);
      for (let i = 0; i < N; i += Math.max(1, Math.round(24 / c.ds))) { if (c.standTiers(i * c.ds)) continue; const p = outer(i, 46); if (!clear(p[0], p[2], 30)) continue; put(BOX, p[0], 2.5, p[2], 24.5, 5, 0.6, yaw(i), (cx, cy, cz, nx, ny) => (ny > 0.5 ? GREY : rgb(0xc9ced6))); } },
    /* Tri-ovale des Trois-Croix : grande enseigne d'une marque inventée, drapeaux */
    troiscroix(c) { sign(c, [0.5, 0.45, 0.55, 0.4], 1, 24, 'PNEUS TORNADE', '#c8102e', '#ffffff'); if (!sign(c, [0.75, 0.25, 0.7, 0.8, 0.2, 0.65, 0.35], -1, 6, 'HUILE ÉCLAIR', '#ffd23f', '#12182a')) sign(c, [0.8, 0.2, 0.75, 0.25], 1, 24, 'HUILE ÉCLAIR', '#ffd23f', '#12182a'); flags(c, [2, 4, 6, 8][c.LV], 6); },
    /* Roval de Bel-Air : piles de pneus à l'extérieur des chicanes, enseigne */
    belair(c) { const d = Track.def, f = {}, { put } = c;
      for (let k = 0; k < d.segs.length; k++) { const g = d.segs[k]; if (g[0] !== 'A' || g[1] > 0 || Math.abs(g[1]) < 30) continue; const [a, b] = segRange(k, 0, 1), lat = Track.HW + (d.apron || 0) + 1.6;
        for (let s = a; s <= b; s += 2.2) { Track.frame(s, f); const x = f.x + f.lx * lat, z = f.z + f.lz * lat; if (!c.clear(x, z, 1)) continue; for (let h = 0; h < 3; h++) put(c.CYL, x, 0.15 + h * 0.3, z, 0.84, 0.3, 0.84, 0, h === 1 ? WH : rgb(0x1a1c20)); } }
      sign(c, [0.3, 0.7, 0.2], -1, 6, 'CAFÉ DU ROND-POINT', '#2a9d8f', '#ffffff'); flags(c, [2, 3, 4, 6][c.LV], 6); },
    /* Terre battue des Saules (soir) : arroseuse et tracteur dans la pelouse, projecteurs, bottes de paille */
    saules(c) { const { put, BOX, CYL } = c, BLK = rgb(0x1a1c20); poles(c, c.LV >= 1 ? 50 : 100, 3);
      const veh = (x, z, r) => { const A = [Math.cos(r), -Math.sin(r)], Lt = [Math.sin(r), Math.cos(r)], at = (a, l) => [x + A[0] * a + Lt[0] * l, z + A[1] * a + Lt[1] * l]; return at; };
      spot(c, [0.3, 0.7, 0.35, 0.65], 1, 9, 9, 4, (x, z, r) => { const at = veh(x, z, r);          // arroseuse : cabine, châssis, citerne
        { const [px, pz] = at(3.2, 0); put(BOX, px, 1.6, pz, 2.0, 2.2, 2.4, r, rgb(0xd8a21f)); }
        { const [px, pz] = at(0.4, 0); put(BOX, px, 0.8, pz, 7.6, 0.4, 2.2, r, BLK); }
        { const [px, pz] = at(-0.8, 0); put3(c, CYL, px, 1.9, pz, 2.2, 5.0, 2.2, 0, r, Math.PI / 2, rgb(0x9aa3ad)); }
        for (const a of [3, -2.5]) for (const l of [-1.1, 1.1]) { const [px, pz] = at(a, l); put3(c, CYL6, px, 0.55, pz, 1.1, 0.5, 1.1, Math.PI / 2, r, 0, BLK); } });
      spot(c, [0.8, 0.2, 0.85], 1, 12, 5, 3, (x, z, r) => { const at = veh(x, z, r), G = rgb(0x2f8f46);          // tracteur
        put(BOX, x, 1.3, z, 2.4, 1.6, 1.6, r, G); { const [px, pz] = at(1.7, 0); put(BOX, px, 1.0, pz, 1.4, 1.1, 1.1, r, G); }
        for (const l of [-1.05, 1.05]) { { const [px, pz] = at(-0.6, l); put3(c, CYL6, px, 0.8, pz, 1.6, 0.5, 1.6, Math.PI / 2, r, 0, BLK); } { const [px, pz] = at(1.8, l * 0.85); put3(c, CYL6, px, 0.45, pz, 0.9, 0.35, 0.9, Math.PI / 2, r, 0, BLK); } } });
      const { N, rnd, outer, clear, free, yaw } = c; for (let k = 0; k < [6, 12, 18, 24][c.LV]; k++) { const i = (k * 41 + 3) % N; if (!free(i, 10)) continue; const p = outer(i, 1.6 + rnd(k, 3)); if (clear(p[0], p[2], 1)) Paille.pile(c.B, p[0], p[2], yaw(i) + rnd(k, 5) - 0.5, k * 7); } },
    /* Le Huit de la Foire : feux et panneaux de croisement, tentes rayées */
    foire(c) { const { put, BOX, clear } = c, f = {}, TRI = new THREE.CylinderGeometry(1, 1, 0.06, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 3), f2 = {};          // triangle pointe en haut
      for (const X of Track.cross || []) for (const sb of [X.sA, X.sB]) for (const side of [-1, 1]) { Track.frame(sb - (Track.HW + 16), f); Track.frame(sb - (Track.HW + 15), f2); const dl = Math.hypot(f2.x - f.x, f2.z - f.z) || 1, dx = (f2.x - f.x) / dl, dz = (f2.z - f.z) / dl, lat = side * (Track.HW + 2.4), x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz); if (!clear(x, z, 1.2)) continue;
        put(CYL6, x, 1.8, z, 0.14, 3.6, 0.14, 0, GREY); put(BOX, x, 3.9, z, 0.42, 1.3, 0.42, r + Math.PI / 2, DARK);
        [rgb(0xff3b30), rgb(0xffb020), rgb(0x34c759)].forEach((col, j) => put(c.SPH, x - dx * 0.24, 4.3 - j * 0.4, z - dz * 0.24, 0.28, 0.28, 0.28, 0, col));
        put(TRI, x, 2.4, z, 0.75, 0.75, 1, r + Math.PI / 2, rgb(0xd62839)); put(TRI, x - dx * 0.04, 2.38, z - dz * 0.04, 0.55, 0.55, 1, r + Math.PI / 2, WH); }
      tents(c, [2, 4, 6, 8][c.LV], 10); },
    /* Circuit des Collines (+ court, + long) : postes de commissaires, panneaux de distance, tour */
    collines(c) { marshals(c, 5); boards(c); if (!tower(c, [0.03, 0.97, 0.06, 0.94, 0.1, 0.9, 0.14], -1, 8)) tower(c, [0.06, 0.94, 0.1, 0.9], 1, 10); flags(c, [2, 3, 4, 6][c.LV], 8); },

    /* ---------- circuits 8 (05s-circuits8.js) ---------- */
    /* Triangle des Moulins : un moulin à vent dans chaque virage, tour de chronométrage, drapeaux */
    moulins(c) { const d = Track.def, { put, inner, clear, CYL, CONE, BOX } = c, WALL = rgb(0xf0e8d8), CAP = rgb(0x6b3f2a), WOOD = rgb(0x5a4030), SAIL = rgb(0xf6f1e4);
      d.segs.forEach((g, k) => { if (g[0] !== 'A') return; const i = c.wrapI(Math.round(segS(d, k, 0.5) / c.ds)), p = inner(i, 10); if (!clear(p[0], p[2], 12)) return;
        const x = p[0], z = p[2], r = c.yaw(i), nx = -Math.sin(r), nz = -Math.cos(r);          // les ailes regardent la piste
        put(CYL, x, 5, z, 9, 10, 9, 0, WALL); put(CYL, x, 13, z, 7.4, 6.4, 7.4, 0, WALL); put(CYL, x, 10, z, 10.4, 0.5, 10.4, 0, WOOD); put(CONE, x, 18.6, z, 8.8, 5, 8.8, 0, CAP); put(BOX, x + nx * 4.6, 1.4, z + nz * 4.6, 1.6, 2.8, 0.3, r, WOOD);
        const hx = x + nx * 5.2, hz = z + nz * 5.2, H = 15.5; put(BOX, x + nx * 4, H, z + nz * 4, 0.7, 0.7, 3.4, r, WOOD);
        for (let q = 0; q < 4; q++) { const a = 0.35 + k * 0.4 + q * Math.PI / 2, u = Math.sin(a), v = Math.cos(a), at = (m) => [hx + Math.cos(r) * u * m, H + v * m, hz - Math.sin(r) * u * m];
          const m1 = at(6), m2 = at(6.8); put3(c, BOX, m1[0], m1[1], m1[2], 0.35, 12, 0.25, 0, r, -a, WOOD); put3(c, BOX, m2[0] + Math.cos(r) * v * 1.1, m2[1] - u * 1.1, m2[2] - Math.sin(r) * v * 1.1, 1.9, 9.6, 0.1, 0, r, -a, SAIL); } });
      tower(c, [0.04, 0.96, 0.08], 1, 14); flags(c, [2, 4, 6, 8][c.LV], 6); tents(c, [2, 3, 5, 6][c.LV], 16); },
    /* Petit Ovale de la Gare : un train de marchandises le long de la ligne arrière, la gare et son château d'eau */
    gare(c) { const d = Track.def, { put, BOX, CYL, CONE, N } = c, a = segS(d, 2, 0.02), b = segS(d, 2, 0.98), f = Track.frame((a + b) / 2, {}), r = Math.atan2(f.lx, f.lz), D = -Track.wallLat + 58, E0 = 3.5, X0 = f.x - f.lx * D, Z0 = f.z - f.lz * D, tx = Math.cos(r), tz = -Math.sin(r), at = (m, w) => [X0 + tx * m + f.lx * (w || 0), Z0 + tz * m + f.lz * (w || 0)];
      const RAIL = rgb(0x8a8f96), TIE = rgb(0x4a3a2c), BAL = rgb(0x857c70), CAR = [0x9a3b2c, 0x2f5f8a, 0x7a6a3a, 0x4a6b4a, 0x8a4a2a].map(rgb);
      put(BOX, X0, E0 / 2, Z0, 322, E0, 7, r, rgb(0x5f7a42)); put(BOX, X0, E0 + 0.12, Z0, 320, 0.24, 4.6, r, BAL); for (const w of [-0.75, 0.75]) { const p = at(0, w); put(BOX, p[0], E0 + 0.42, p[1], 320, 0.16, 0.12, r, RAIL); }
      if (c.LV >= 1) for (let m = -158; m < 160; m += c.LV >= 2 ? 2.5 : 5) { const p = at(m); put(BOX, p[0], E0 + 0.28, p[1], 0.35, 0.14, 2.6, r, TIE); }
      { const p = at(70); put(BOX, p[0], E0 + 1.5, p[1], 15, 0.8, 2.8, r, DARK); put(BOX, p[0], E0 + 3, p[1], 14, 2.4, 2.4, r, rgb(0xd8a21f)); const q = at(75.5); put(BOX, q[0], E0 + 3.5, q[1], 3.4, 3.4, 2.9, r, (cx, cy, cz, nx, ny) => (ny > 0.5 ? DARK : rgb(0xc22f2f))); }          // locomotive
      for (let k = 0; k < [4, 7, 9, 9][c.LV]; k++) { const p = at(55 - k * 15); put(BOX, p[0], E0 + 1, p[1], 13, 0.4, 2.6, r, DARK); if (k % 3 === 2) put3(c, CYL, p[0], E0 + 2.7, p[1], 2.8, 12.4, 2.8, 0, r, Math.PI / 2, rgb(0x9aa3ad)); else put(BOX, p[0], E0 + 2.7, p[1], 12.6, 3, 2.7, r, CAR[k % 5]); }          // wagons couverts et citernes
      { const p = at(-20, -14); put(BOX, p[0], 3, p[1], 34, 6, 9, r, (cx, cy, cz, nx, ny, nz) => rgb(0xb0573c)); put(BOX, p[0], 6.3, p[1], 36, 0.6, 11, r, rgb(0x5a5f68)); put(BOX, p[0], 9, p[1], 8, 5.4, 8, r, rgb(0xb0573c)); put(PYR, p[0], 13, p[1], 9.6, 2.8, 9.6, r, rgb(0x5a5f68));          // gare : corps, pavillon central, horloge
        for (let m = -14; m <= 14; m += 4) put(BOX, p[0] + tx * m + f.lx * 4.55, 2.6, p[1] + tz * m + f.lz * 4.55, 1.8, 3, 0.1, r, rgb(0xf0e2b4)); put3(c, CYL, p[0] + f.lx * 4.1, 10, p[1] + f.lz * 4.1, 2.4, 0.2, 2.4, Math.PI / 2, r, 0, WH); }
      { const p = at(-70, -12); for (const [u, v] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) put(BOX, p[0] + u, 5, p[1] + v, 0.4, 10, 0.4, 0, DARK); put(CYL, p[0], 12, p[1], 7, 5, 7, 0, rgb(0x8a5a3a)); put(CONE, p[0], 15.4, p[1], 7.8, 2, 7.8, 0, rgb(0x5a5f68)); }          // château d'eau
      poles(c, c.LV >= 1 ? 50 : 100, 3); tents(c, [2, 4, 5, 6][c.LV], 6); },
    /* Terre du Vieux-Chêne : le grand chêne au milieu, la grange rouge et ses silos, projecteurs, bottes de paille */
    vieuxchene(c) { const { put, BOX, CYL, SPH, N, rnd, outer, clear, free, yaw } = c, B1 = rgb(0x6a4a30), LEAF = [rgb(0x4f7f35), rgb(0x5a8a3a), rgb(0x47752f)], q = Track.project(0, 0, {});
      if (Math.abs(q.lat) > Track.infLat + 14) { put(CYL, 0, 4.5, 0, 2.6, 9, 2.6, 0, B1); for (const [x, y, z, s] of [[0, 14, 0, 15], [6, 11.5, 2, 10], [-6, 12, -2, 11], [1, 11.5, 6, 10], [-1, 12, -6, 10]]) put(SPH, x, y, z, s, s * 0.7, s, 0, leafShade(LEAF[(Math.abs(x) + y | 0) % 3], 8, 10)); }          // le vieux chêne
      spot(c, [0.62, 0.68, 0.56, 0.75], -1, 46, 26, 14, (x, z, r) => { const RED = rgb(0x9a3226), RF = rgb(0x5a5f68), A = [Math.cos(r), -Math.sin(r)]; put(BOX, x, 4, z, 22, 8, 13, r, RED); put(BOX, x, 9, z, 23, 2.4, 9, r, RF); put(BOX, x, 10.8, z, 23.2, 1.4, 4.4, r, RF); put(BOX, x + Math.sin(r) * 6.6, 2.8, z + Math.cos(r) * 6.6, 5, 5.6, 0.2, r, WH);
        for (const m of [15, 20.5]) { put(CYL, x + A[0] * m, 7, z + A[1] * m, 5, 14, 5, 0, rgb(0xb9bfc6)); put(SPH, x + A[0] * m, 14, z + A[1] * m, 5, 3, 5, 0, rgb(0x9aa3ad)); } });
      poles(c, c.LV >= 1 ? 55 : 110, 3); tents(c, [2, 3, 4, 5][c.LV], 7);
      for (let k = 0; k < [6, 12, 20, 28][c.LV]; k++) { const i = (k * 41 + 3) % N; if (!free(i, 10)) continue; const p = outer(i, 1.6 + rnd(k, 3)); if (clear(p[0], p[2], 1)) Paille.pile(c.B, p[0], p[2], yaw(i) + rnd(k, 5) - 0.5, k * 7); } },
    /* Aérodrome de Clairvent : hangars, tour de contrôle, avions garés, balises bleues, manche à air */
    aero(c) { const { N, LV, MAX, rnd, put, inner, outer, clear, free, fits, BOX, CYL, CONE, yaw } = c, CONC = rgb(0x9a9d9f), TEAL = [0x8fa3ad, 0xa8b2b8, 0x7f9099].map(rgb);
      const plane = (x, z, r, col) => { const F = [Math.sin(r), Math.cos(r)], A = [Math.cos(r), -Math.sin(r)], at = (l, a) => [x + F[0] * l + A[0] * a, z + F[1] * l + A[1] * a], P = (g, l, a, y, sx, sy, sz, cl) => { const p = at(l, a); put(g, p[0], y, p[1], sx, sy, sz, r, cl); };          // petit bimoteur à hélices
        put3(c, CYL, x, 1.9, z, 1.9, 11, 1.9, Math.PI / 2, r, 0, WH); { const p = at(6.2, 0); put3(c, CONE, p[0], 1.9, p[1], 1.9, 1.8, 1.9, Math.PI / 2, r, 0, col); }
        P(BOX, 0.6, 0, 2.3, 16, 0.22, 2.2, WH); P(BOX, -4.9, 0, 2.2, 5.6, 0.16, 1.2, WH); P(BOX, -5, 0, 3.4, 0.18, 2.4, 1.6, col); P(BOX, 3.6, 0, 2.75, 1.3, 0.7, 1.7, DARK);
        for (const s of [-3, 3]) { P(BOX, 1.7, s, 2.2, 0.9, 0.9, 2.6, col); P(BOX, 3.1, s, 2.2, 0.12, 2.6, 0.08, DARK); P(BOX, 1, s, 0.6, 0.3, 1.2, 0.8, DARK); } P(BOX, 4.4, 0, 0.6, 0.25, 1.2, 0.6, DARK); };
      { const A = Track.frame(segS(Track.def, 0, 0.12), {}), E = Track.frame(segS(Track.def, 8, 0.3), {}), dx = E.x - A.x, dz = E.z - A.z, L = Math.hypot(dx, dz), r = Math.atan2(dx, dz), at = (m, w) => [A.x + Math.sin(r) * m + Math.cos(r) * w, A.z + Math.cos(r) * m - Math.sin(r) * w];          // l'ancienne piste d'envol, dans la pelouse intérieure
        const ok = (m) => [-24, 0, 24].every((w) => { const p = at(m, w), q = Track.project(p[0], p[1], {}); return q.lat > Track.infLat + 12 && clear(p[0], p[1], 30); }); let a = -1, b = -1; for (let m = 0; m < L; m += 10) if (ok(m)) { if (a < 0) a = m; b = m; } else if (a >= 0) break;
        if (b - a > 150) { const p = at((a + b) / 2, 0); put(BOX, p[0], 0.02, p[1], 44, 0.08, b - a, r, CONC); for (const e of [a + 14, b - 14]) for (let w = -18; w <= 18; w += 4) { const q = at(e, w); put(BOX, q[0], 0.08, q[1], 2, 0.04, 22, r, WH); } for (let m = a + 50; m < b - 40; m += 40) { const q = at(m, 0); put(BOX, q[0], 0.08, q[1], 1, 0.04, 22, r, WH); } } }
      const row = [0.3, 0.36, 0.42, 0.5, 0.56, 0.64, 0.7, 0.78]; let n = 0;
      for (const u of row) { if (n >= [3, 5, 7, 8][LV]) break; spot(c, [u], -1, 32, 36, 30, (x, z, r) => { const col = TEAL[n % 3]; put(BOX, x, 5, z, 34, 10, 28, r, col); put3(c, CYL, x, 10, z, 9, 34, 28, 0, r, Math.PI / 2, rgb(0x6f7a83)); put(BOX, x + Math.sin(r) * 14.1, 4, z + Math.cos(r) * 14.1, 26, 8, 0.2, r, DARK); if (LV >= 1) for (let m = -9; m <= 9; m += 6) put(BOX, x + Math.sin(r) * 14.25 + Math.cos(r) * m, 4, z + Math.cos(r) * 14.25 - Math.sin(r) * m, 5.4, 7.6, 0.1, r, TEAL[(n + 1) % 3]); n++; }); }          // hangars à toit rond
      let k = 0; for (let t = 0; t < 60 && k < [3, 6, 9, 14][LV]; t++) { const i = (t * 97 + 31) % N, p = (t & 1 ? outer : inner)(i, 16 + rnd(t, 3) * 10), r = yaw(i) + Math.PI / 2 + rnd(t, 5) * 0.8; if (!free(i, 20) || !fits(p[0], p[2], 18, 16, r, 8)) continue; put(BOX, p[0], 0.03, p[2], 21, 0.06, 17, r, CONC); plane(p[0], p[2], r, TEAM[k % TEAM.length]); k++; }
      spot(c, [0.06, 0.94, 0.12, 0.88], -1, 46, 10, 10, (x, z, r) => { put(BOX, x, 3, z, 18, 6, 9, r, rgb(0xe6e2d8)); put(CYL, x, 12, z, 5, 24, 5, 0, rgb(0xe6e2d8)); put(CYL, x, 25.4, z, 9, 3.4, 9, 0, (cx, cy, cz, nx, ny) => (Math.abs(ny) > 0.5 ? DARK : rgb(0x7fb0c8))); put(CYL, x, 27.5, z, 10, 0.7, 10, 0, rgb(0xd0342c)); put(CYL6, x, 31, z, 0.2, 7, 0.2, 0, GREY); });          // tour de contrôle
      if (LV >= 1) for (let i = 0; i < N; i += Math.max(1, Math.round(30 / c.ds))) for (const p of [inner(i, -2), outer(i, -2)]) { if (!free(i, 8) || !clear(p[0], p[2], 4)) continue; put(CYL6, p[0], 0.2, p[2], 0.2, 0.4, 0.2, 0, GREY); put(BOX, p[0], 0.45, p[2], 0.26, 0.2, 0.26, 0, rgb(0x3a7bff)); }          // balises de piste
      spot(c, [0.2, 0.46, 0.8], -1, 12, 4, 4, (x, z) => { put(CYL6, x, 3.5, z, 0.16, 7, 0.16, 0, GREY); for (let m = 0; m < 5; m++) put3(c, CYL, x + 0.6 + m * 0.8, 6.8 - m * 0.12, z, 1.1 - m * 0.13, 0.8, 1.1 - m * 0.13, 0, 0, Math.PI / 2, m & 1 ? WH : rgb(0xff6a1a)); });          // manche à air
      boards(c); marshals(c, 6); void MAX; },
    /* Circuit du Mont-Cendre : le volcan, sa lave et son panache au-dessus du circuit ; blocs de lave et fumerolles au bord de la piste */
    volcan(c) { const { N, LV, rnd, put, inner, outer, clear, parent, DODE } = c, LAVA = [0x2b2827, 0x383230, 0x443a35].map(rgb), f = Track.frame(segS(Track.def, 16, 0.5), {}), D = 900, x0 = f.x - f.lx * D, z0 = f.z - f.lz * D;
      { const G = new GeoBuilder(), S = 40, R = [[760, -20], [560, 45], [390, 130], [250, 240], [150, 345], [92, 410], [70, 398], [40, 375]], M0 = R.map(([r, h], j) => Array.from({ length: S }, (_, s) => { const a = s / S * TAU, w = 1 + (hash2(s % S, j + 5) - 0.5) * (j < 5 ? 0.14 : 0.08); return [x0 + Math.sin(a) * r * w, h + (hash2(s, j + 31) - 0.5) * (j && j < 7 ? 22 : 0), z0 + Math.cos(a) * r * w]; }));
        for (let j = 0; j < R.length - 1; j++) for (let s = 0; s < S; s++) { const s1 = (s + 1) % S, a = M0[j][s], b = M0[j][s1], p = M0[j + 1][s1], q = M0[j + 1][s], e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [q[0] - a[0], q[1] - a[1], q[2] - a[2]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(n[0], n[1], n[2]) || 1, v = 0.85 + hash2(s, j + 61) * 0.3, col = (j < 2 ? rgb(0x3a3633) : j < 4 ? rgb(0x4a3f39) : rgb(0x5a4239)).map((y) => y * v), sg = n[1] < 0 ? -1 : 1; G.quad(a, b, p, q, col, [n[0] / l * sg, n[1] / l * sg, n[2] / l * sg]); }
        const m = new THREE.Mesh(G.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.userData.noLift = true; parent.add(m); }
      const glow = new THREE.MeshBasicMaterial({ color: 0xff6a1e, toneMapped: false, side: THREE.DoubleSide }), hot = new THREE.Mesh(new THREE.CircleGeometry(66, 20).rotateX(-Math.PI / 2), glow); hot.position.set(x0, 392, z0); hot.userData.noLift = true; parent.add(hot);
      { const pos = [], idx = [], a0 = Math.atan2(f.x - x0, f.z - z0); for (const da of [-0.35, 0.12, 0.5]) { const PR = [[96, 412], [150, 350], [250, 246], [390, 136], [500, 84]], b0 = pos.length / 3;          // trois coulées sur le versant du circuit
          PR.forEach(([r, h], j) => { const a = a0 + da + Math.sin(j * 1.7 + da * 9) * 0.07, w = 9 - j * 1.2; for (const s of [-1, 1]) pos.push(x0 + Math.sin(a) * (r + 6) + Math.cos(a) * w * s, h + 14, z0 + Math.cos(a) * (r + 6) - Math.sin(a) * w * s); if (j) { const q = b0 + j * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } }); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, glow); m.userData.noLift = true; parent.add(m); }
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(cv), puff = (x, y, z, s, col, op) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col, transparent: true, opacity: op, depthWrite: false, fog: false })); m.position.set(x, y, z); m.scale.set(s, s * 0.8, 1); m.userData.noLift = true; parent.add(m); };
      for (let k = 0; k < [5, 8, 11, 14][LV]; k++) puff(x0 + k * k * 3.2, 430 + k * 34, z0 + k * 14, 130 + k * 34, k < 2 ? 0x8a6a5a : 0x77726f, 0.5 - k * 0.025);          // panache poussé par le vent
      for (let k = 0; k < [30, 80, 150, 230][LV]; k++) { const i = (k * 61 + 13) % N, p = (k & 1 ? inner : outer)(i, 2 + rnd(k, 3) * 16), s = 0.8 + rnd(k, 5) * 3; if (clear(p[0], p[2], 3 + s)) put(DODE, p[0], s * 0.2, p[2], s * 1.3, s * 0.7, s, rnd(k, 7) * 6, LAVA[k % 3]); }
      if (LV >= 1) for (let k = 0; k < [0, 5, 8, 12][LV]; k++) { const i = (k * 211 + 90) % N, p = (k & 1 ? inner : outer)(i, 22 + rnd(k, 11) * 20); if (!clear(p[0], p[2], 16) || !c.free(i, 20)) continue; const y = Track.reliefAt(i * c.ds); for (let q = 0; q < 3; q++) puff(p[0] + q * 1.5, y + 2 + q * 3.5, p[2], 6 + q * 4, 0xd8d4d0, 0.3 - q * 0.07); }          // fumerolles
      boards(c); marshals(c, 7); }
  });
}
