'use strict';
/* =====================================================================
   15zzb. CATÉGORIES SPÉCIALES (plan 2027 · lot 12)
   - Taille des voitures spéciales : Rétro, Indy, rallycross, drift, derby, tondeuse et camion monstre à la taille de
     leur fiche (05m-reel.js) et à l'empattement de leur modèle (VEH_WB : il règle le rayon de braquage à basse vitesse).
     Les modèles sont dans 05c-bodies.js (Rétro), 05e-content.js (Indy) et 05g-cats2.js (les cinq autres).
   ===================================================================== */

/* taille (longueur, largeur, masse plancher) et empattement, d'après les fiches.
   Avant : Rétro, Indy, drift et derby avaient la taille par défaut (4,8 × 1,96 m, empattement 2,9 m) ; rallycross 4,2 × 2,0 m,
   tondeuse 2,05 × 1,45 m, camion monstre 5,1 × 3,4 m (empattement 3,2 m). Les masses plancher ne changent pas. */
Object.assign(VEH_DIM, { vintage: [5.4, 2.0, 700], indy: [5.2, 1.97, 700], rx: [4.2, 1.9, 1000], drift: [4.5, 1.95, 700], derby: [5.5, 2.0, 700], mower: [2.05, 1.25, 220], monster: [5.2, 3.7, 2000] });
Object.assign(VEH_WB, { indy: 3.0, drift: 2.65, derby: 3.05, monster: 3.3 });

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
{
  const mb = makeBannerTexture;
  makeBannerTexture = function () {
    const tex = mb(), d = Track.def; if (!d || !d.theme || !d.name || !tex.image || !tex.image.getContext) return tex;
    const g = tex.image.getContext('2d'), txt = T(d.name).toUpperCase(); let px = 78;
    g.fillStyle = '#12182a'; g.fillRect(64, 0, 896, 128); g.textAlign = 'center'; g.textBaseline = 'middle';
    do { g.font = 'italic 900 ' + px + 'px "Arial Black",Impact,Arial,sans-serif'; if (g.measureText(txt).width <= 860) break; px -= 4; } while (px > 30);
    g.fillStyle = '#ffd23f'; g.fillText(txt, 512, 68); tex.needsUpdate = true; return tex;
  };
}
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
  const jokerMark = (c) => { const J = Track.def.joker; if (!J) return; Cones.joker(); const f = {}; Track.frame(J.u0 * Track.total - 8, f); const lat = Track.HW + 4.5, x = f.x + f.lx * lat, z = f.z + f.lz * lat;
    c.put(c.BOX, x, 1.1, z, 0.2, 2.2, 0.2, 0, rgb(0xf2f4f7)); c.put(c.BOX, x, 2.5, z, 2.6, 1.0, 0.1, Math.atan2(f.lx, f.lz) + Math.PI / 2, rgb(0xff7a1a)); };
  /* nappe de brume : disque translucide au bord flou, posé à faible hauteur (Val d'Ombre) */
  const mistTex = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); };
  Object.assign(THEMES3, {
    pins(c) {
      const { N, LV, MAX, rnd, put, inner, outer, clear, SPH, DODE } = c, TRUNK = rgb(0x8a5a3a), CROWN = [0x2f5a32, 0x3a6a3a, 0x355f2f].map(rgb), PINE = rgb(0x2c5233), SAND = [0xd8c08a, 0xcdb582, 0xe2cc9c].map(rgb);
      woods(c, [120, 300, 560, 820][LV], LV >= 2 ? 3 : 2, 7, 9, (x, z, a, b) => {          // pins parasols (tronc nu, couronne plate) et pins sylvestres
        const h = 13 + b * 8;
        if (a < 0.65) { put(CYL6, x, h * 0.36, z, h * 0.04, h * 0.72, h * 0.04, 0, TRUNK); put(SPH, x, h * 0.8, z, h * 0.5, h * 0.2, h * 0.5, 0, leafShade(CROWN[(b * 3) | 0], h * 0.7, h * 0.2)); }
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
    }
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
