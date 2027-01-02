'use strict';
/* =====================================================================
   4k. LIGNE DE DÉPART : ce qui la marque dépend du lieu (02b-lieux.js, « depart » ; docs/LIEUX.md)
   Avant : le même portique de béton à cinq feux partout, même au-dessus des tondeuses, avec un poteau dans la voie des stands
   sur les circuits étroits. Maintenant :
     grand      circuits permanents : portique en dur, cinq feux ; quatre dessins (poutre, arche, galerie vitrée, potence)
     treillis   circuits démontables (ville, rallycross, drift) : tours et poutre en treillis d'aluminium, cinq feux
     leger      kartodromes : une arche basse en tube, feux à hauteur de kart
     gonflable  glace : arche gonflable
     banderole  tondeuses : deux poteaux de bois et une toile
     nacelle    ovales : pas de portique ; le starter est dans sa nacelle au-dessus du mur, avec le drapeau vert, un feu de chaque côté,
                et le nom du lieu sur un panneau derrière le grillage
     panneau    arènes : le nom seul
   Les poteaux sont derrière le mur d'un côté, et de l'autre entre la piste et la voie des stands.
   StartLights.lamps : lampes allumées par StartLights.set (15n-race.js) ; k : rang du feu (0 à 4). Vide : le starter seul donne le départ.
   ===================================================================== */
const Depart = (() => {
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 8), SPH = new THREE.SphereGeometry(0.5, 8, 6), YV = new THREE.Vector3(0, 1, 0);
  const STEEL = rgb(0x9aa3b2), DARK = rgb(0x1a2036), ALU = rgb(0xc3c9d1), GREY = rgb(0x5b6270), WH = rgb(0xf2f4f7), BLK = rgb(0x15181f), WOOD = rgb(0x8a6a48);
  function build(B, parent, LV) {
    const kind = Track.lieu.depart, HW = Track.HW, PT = CFG.pit, pit = PT.K && !PT.none, f = Track.frame(0, {}), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), D = new THREE.Vector3();
    const yaw = Math.atan2(f.lx, f.lz), tx = Math.sin(f.th), tz = Math.cos(f.th), wy = Track.heightAt(f.bank || 0, -HW);          // t : sens de la course
    const at = (a, lat) => [f.x + tx * a + f.lx * lat, f.z + tz * a + f.lz * lat];
    const put = (g, a, lat, y, along, h, across, col) => { const p = at(a, lat); Q.setFromAxisAngle(YV, yaw); M.compose(V.set(p[0], y, p[1]), Q, S.set(along, h, across)); B.addGeo(g, M, typeof col === 'function' ? col : () => col, 0); };
    const bar = (a, b, w, col) => { const p = at(a[0], a[1]), q = at(b[0], b[1]); D.set(q[0] - p[0], b[2] - a[2], q[1] - p[1]); const l = D.length(); Q.setFromUnitVectors(YV, D.normalize()); M.compose(V.set((p[0] + q[0]) / 2, (a[2] + b[2]) / 2, (p[1] + q[1]) / 2), Q, S.set(w, l, w)); B.addGeo(BOX, M, () => col, 0); };          // [le long, en travers, hauteur]
    /* poteaux : derrière la protection extérieure, et sur la séparation entre la piste et la voie des stands */
    const lo = Math.min(Barriers.outer(0) - 1.1, -(HW + 1.5)), li = pit ? Math.max(HW + 0.9, PT.laneIn - 0.62) : HW + 3, mid = (lo + li) / 2, span = li - lo;
    let mat = null; const tex = () => mat || (mat = new THREE.MeshBasicMaterial({ map: makeBannerTexture() }));
    /* toile au nom du lieu, lisible des deux côtés ; w : largeur, demi-épaisseur e */
    const banner = (a, lat, y, w, h, e, turn) => { for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tex()), p = at(a + sd * e, lat); m.position.set(p[0], y, p[1]); m.rotation.y = f.th + (sd > 0 ? 0 : Math.PI) + (turn || 0); parent.add(m); } };
    StartLights.lamps = [];
    /* coffret de feux face à la grille : n colonnes de 2 feux */
    const lights = (lat, y, k0, n, gap, r) => {
      const lg = new THREE.Group(), p = at(-0.9, lat); lg.position.set(p[0], 0, p[1]); lg.rotation.y = f.th;          // repère local : z = sens de la course, x = travers
      const panel = new THREE.Mesh(new THREE.BoxGeometry(n * gap + 0.45, r * 5.6, 0.36), new THREE.MeshLambertMaterial({ color: 0x0b0d14 })); panel.position.y = y; lg.add(panel);
      const disc = new THREE.CircleGeometry(r, 16);
      for (let k = 0; k < n; k++) { const m = new THREE.MeshBasicMaterial({ color: StartLights.OFF });
        for (const dy of [r * 1.27, -r * 1.27]) { const L = new THREE.Mesh(disc, m); L.position.set((k - (n - 1) / 2) * gap, y + dy, -0.19); L.rotation.y = Math.PI; L.userData.k = k0 + k; lg.add(L); StartLights.lamps.push(L); } }
      parent.add(lg);
    };
    const nom = (a, lat, y0, w) => {          // panneau au nom du lieu, sur deux pieds, tourné vers ceux qui arrivent
      const h = w / 8; for (const e of [-1, 1]) put(BOX, a + e * w * 0.36, lat - 0.2, (y0 + h / 2) / 2, 0.24, y0 + h / 2, 0.24, GREY);
      put(BOX, a, lat - 0.05, y0, w + 0.4, h + 0.4, 0.16, DARK); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tex()), p = at(a, lat + 0.06); m.position.set(p[0], y0, p[1]); m.rotation.y = yaw; parent.add(m); };
    if (kind === 'grand') {          // quatre portiques en dur, un par circuit (tiré de son nom) et à ses couleurs. Avant : le même partout
      const ST = trackStyle(), ACC = rgb(ST.inner[1]), CLAIR = rgb(ST.wall), v = ([...String(Track.lieuId)].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5) >>> 3) % 4, wb = Math.min(span, 2 * (HW + 4));
      const feux = (y) => { for (const e of [-3, 3]) put(BOX, -0.9, e, y + 1, 0.18, 0.6, 0.18, GREY); lights(0, y, 0, 5, 1.35, 0.3); };
      if (v === 0) {          // poutre pleine et passerelle technique
        for (const lat of [lo, li]) { put(BOX, 0, lat, 4.25, 1.0, 8.5, 0.8, STEEL); if (LV >= 1) put(BOX, 0, lat, 0.35, 1.5, 0.7, 1.1, GREY); }
        put(BOX, 0, mid, 9.3, 1.4, 1.6, span + 0.8, DARK);
        if (LV >= 2) for (const a of [-0.65, 0.65]) { put(BOX, a, mid, 10.95, 0.06, 0.06, span + 0.6, ALU); for (let l = lo; l <= li + 0.01; l += span / 8) put(BOX, a, l, 10.5, 0.06, 0.9, 0.06, ALU); }          // garde-corps de la passerelle technique
        banner(0, mid, 9.3, wb, 1.4, 0.72); feux(7.6);
      } else if (v === 1) {          // arche : deux tubes cintrés aux couleurs du circuit, la toile suspendue dessous
        const n = LV >= 1 ? 16 : 10, y = (u) => 7.4 + 5 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 2.6)));
        for (const a of [-0.8, 0.8]) { for (const l of [lo, li]) put(BOX, a, l, 3.75, 0.55, 7.5, 0.55, ACC); for (let k = 0; k < n; k++) bar([a, lo + span * k / n, y(k / n)], [a, lo + span * (k + 1) / n, y((k + 1) / n)], 0.55, ACC); }
        if (LV >= 1) for (let k = 0; k <= n; k += 2) bar([-0.8, lo + span * k / n, y(k / n)], [0.8, lo + span * k / n, y(k / n)], 0.18, WH);
        const w = Math.min(wb, span * 0.8); put(BOX, 0, mid, 9.5, 0.5, 1.7, w + 0.3, DARK); banner(0, mid, 9.5, w, 1.45, 0.27); for (const e of [-0.36, 0.36]) put(BOX, 0, mid + w * e, 11.1, 0.12, 1.7, 0.12, WH); feux(7.7);
      } else if (v === 2) {          // galerie vitrée posée sur deux tours claires : la direction de course voit la grille d'en haut
        for (const lat of [lo - 0.6, li + (pit ? 0 : 0.6)]) { put(BOX, 0, lat, 6.1, pit && lat > 0 ? 1.2 : 3.4, 12.2, pit && lat > 0 ? 0.9 : 2.2, CLAIR); if (LV >= 1) for (let y = 2; y < 11; y += 2.6) put(BOX, 0, lat, y, pit && lat > 0 ? 1.24 : 3.46, 0.3, pit && lat > 0 ? 0.94 : 2.26, ACC); }
        put(BOX, 0, mid, 8.75, 2.8, 0.5, span, DARK); put(BOX, 0, mid, 10.9, 2.5, 1.5, span, rgb(0x5f8fb4)); put(BOX, 0, mid, 11.85, 3.4, 0.4, span + 1.4, ACC);
        if (LV >= 1) for (let l = lo + 1.5; l < li; l += 2.4) put(BOX, 0, l, 10.92, 2.56, 1.4, 0.12, WH);
        put(BOX, 0, mid, 9.6, 2.66, 1.3, span, DARK); banner(0, mid, 9.55, wb, 1.25, 1.36); feux(7.5);
      } else {          // potence : un mât haubané d'un seul côté
        put(BOX, 0, lo - 0.4, 7, 1.3, 14, 1.0, CLAIR); put(BOX, 0, lo - 0.4, 0.5, 2.6, 1, 2, GREY); put(BOX, 0, lo - 0.4, 14.1, 1.4, 0.3, 1.1, ACC); const lf = Math.min(li, HW + 1.5), w = lf - lo;
        for (const a of [-0.55, 0.55]) for (const h of [8.7, 10.3]) put(BOX, a, (lo + lf) / 2, h, 0.2, 0.2, w, ACC); if (LV >= 1) for (let l = lo + 1, k = 0; l < lf - 1; l += 1.7, k++) for (const a of [-0.55, 0.55]) bar([a, l, k & 1 ? 10.3 : 8.7], [a, Math.min(lf, l + 1.7), k & 1 ? 8.7 : 10.3], 0.1, ACC);
        for (const u of [0.45, 0.95]) for (const a of [-0.5, 0.5]) bar([a, lo - 0.2, 13.8], [a, lo + w * u, 10.4], 0.09, ALU);
        banner(0, (lo + lf) / 2 + 0.6, 9.5, Math.min(wb, w - 2), 1.35, 0.72); feux(7.6);
      }
    } else if (kind === 'treillis') {
      const H = 7.4, w = 0.45, T = 0.09;
      for (const lat of [lo, li]) { for (const a of [-w, w]) for (const l of [-w, w]) put(BOX, a, lat + l, H / 2, T, H, T, ALU); put(BOX, 0, lat, 0.3, 1.9, 0.6, 1.5, rgb(0xb9b3a4));          // lest de béton
        if (LV >= 1) for (let y = 0.6, k = 0; y < H - 0.5; y += 0.95, k++) for (const a of [-w, w]) bar([a, lat + (k & 1 ? w : -w), y], [a, lat + (k & 1 ? -w : w), y + 0.95], 0.05, ALU); }
      for (const a of [-w, w]) for (const y of [H, H + 0.9]) put(BOX, a, mid, y, T, T, span + 1, ALU);
      if (LV >= 1) for (let l = lo, k = 0; l < li - 0.5; l += 1.2, k++) for (const a of [-w, w]) bar([a, l, k & 1 ? H + 0.9 : H], [a, Math.min(li, l + 1.2), k & 1 ? H : H + 0.9], 0.05, ALU);
      const w2 = Math.min(span * 0.8, 2 * HW); banner(0, mid, H + 0.1 + w2 / 18, w2, w2 / 9, 0.52); lights(0, H - 0.85, 0, 5, 1.2, 0.27);
    } else if (kind === 'leger') {
      const H = Track.def.salle ? Math.min(5, Track.def.salle.h - 1.3) : 5; for (const lat of [lo, li]) for (const a of [-0.35, 0.35]) put(CYL, a, lat, H / 2, 0.12, H, 0.12, rgb(0xd62839));
      for (const a of [-0.35, 0.35]) for (const y of [H, H + 0.8]) put(BOX, a, mid, y, 0.1, 0.1, span + 0.2, rgb(0xd62839));
      const w = Math.min(span * 0.9, 9); banner(0, mid, H + 0.4, w, 0.8, 0.42); lights(0, H - 0.45, 0, 5, 0.6, 0.15);
    } else if (kind === 'gonflable') {
      const A = [rgb(0xff7a1a), WH], H = 6, R = 1.7, pts = [[lo, 0]]; for (let y = 1.3; y < H - 1; y += 1.3) pts.push([lo, y]);
      for (let k = 0; k <= 4; k++) { const t = Math.PI - k * Math.PI / 8; pts.push([lo + 1.4 + Math.cos(t) * 1.4, H - 1.4 + Math.sin(t) * 1.4]); }
      for (let k = 1; k < 8; k++) pts.push([lo + 1.4 + (span - 2.8) * k / 8, H]); for (let k = 0; k <= 4; k++) { const t = Math.PI / 2 - k * Math.PI / 8; pts.push([li - 1.4 + Math.cos(t) * 1.4, H - 1.4 + Math.sin(t) * 1.4]); }
      for (let y = H - 2.7; y > 1; y -= 1.3) pts.push([li, y]); pts.push([li, 0]);
      for (let k = 0; k + 1 < pts.length; k++) { const [l0, y0] = pts[k], [l1, y1] = pts[k + 1], p = at(0, l0), q = at(0, l1); D.set(q[0] - p[0], y1 - y0, q[1] - p[1]); const l = D.length(); if (l < 0.05) continue; Q.setFromUnitVectors(YV, D.normalize());
        M.compose(V.set((p[0] + q[0]) / 2, (y0 + y1) / 2, (p[1] + q[1]) / 2), Q, S.set(R, l + 0.25, R)); const c = A[(k >> 1) & 1]; B.addGeo(CYL, M, () => c, 0); }
      const w = Math.min(span - 3, 13); banner(0, mid, H, w, w / 9, 0.9); lights(0, H - 1.25, 0, 5, 0.7, 0.18);
    } else if (kind === 'banderole') {
      const H = 5.6; for (const lat of [lo, li]) { put(CYL, 0, lat, H / 2 + 0.2, 0.2, H + 0.4, 0.2, WOOD); put(SPH, 0, lat, H + 0.45, 0.3, 0.3, 0.3, rgb(0xf2c230)); }
      const n = 12, w = span - 0.5, h = 0.95, g = new THREE.PlaneGeometry(w, h, n, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) / (w / 2); p.setY(k, p.getY(k) - 0.38 * (1 - u * u)); } g.computeVertexNormals();          // la toile pend au milieu
      for (const sd of [-1, 1]) { const m = new THREE.Mesh(g, tex()), q = at(sd * 0.02, mid); m.position.set(q[0], H - 0.5, q[1]); m.rotation.y = f.th + (sd > 0 ? 0 : Math.PI); parent.add(m); }
    } else if (kind === 'nacelle') {
      const y = wy + 3.0, l0 = Track.wallLat - 1.6, l1 = Track.wallLat + 0.7, lm = (l0 + l1) / 2, GRN = rgb(0x1f9d55), CH = (cx, cy, cz) => ((Math.floor(((cx - f.x) * tx + (cz - f.z) * tz) * 2.5 + 40) + Math.floor(cy * 2.5)) & 1 ? WH : BLK);
      put(BOX, 0, lm, y, 2.6, 0.14, l1 - l0, GREY); for (const a of [-1.2, 1.2]) { put(BOX, a, l0 + 0.1, y / 2, 0.16, y, 0.16, GREY); put(BOX, a, l0 + 0.1, y + 1.2, 0.09, 2.4, 0.09, GREY); put(BOX, a, l1 - 0.05, y + 1.2, 0.07, 2.4, 0.07, GREY); bar([a, l0 + 0.1, y - 1.5], [a, l1 - 0.2, y - 0.08], 0.09, GREY); put(BOX, a, lm, y + 0.6, 0.05, 1.0, l1 - l0, WH); }
      put(BOX, 0, lm, y + 2.45, 3.0, 0.1, l1 - l0 + 0.5, rgb(trackStyle().inner[1]));          // petit toit, à la couleur du circuit
      if (LV >= 2) { for (let a = -1.2; a < 1.19; a += 0.4) for (let h = 0; h < 3; h++) put(BOX, a + 0.2, l1, y + 0.27 + h * 0.36, 0.4, 0.36, 0.05, ((Math.round(a * 2.5) + h) & 1) ? WH : BLK); } else put(BOX, 0, l1, y + 0.62, 2.4, 1.08, 0.05, CH);
      /* le starter, bras levé, et son drapeau vert */
      put(BOX, 0.1, lm, y + 0.47, 0.24, 0.8, 0.34, BLK); put(BOX, 0.1, lm, y + 1.13, 0.28, 0.56, 0.46, WH); put(SPH, 0.1, lm, y + 1.58, 0.24, 0.28, 0.24, rgb(0xd9a47a)); put(SPH, 0.1, lm, y + 1.68, 0.27, 0.16, 0.27, BLK);
      bar([0.1, lm + 0.24, y + 1.32], [-0.1, l1 + 0.25, y + 1.75], 0.11, WH); bar([-0.1, l1 + 0.2, y + 1.5], [-0.5, l1 + 0.75, y + 2.3], 0.04, WOOD); put(BOX, -0.75, l1 + 0.72, y + 1.95, 0.8, 0.55, 0.03, GRN);
      for (const a of [-5.4, 4.6]) put(BOX, a, Track.wallLat - 0.9, (wy + 4.4) / 2, 0.16, wy + 4.4, 0.16, GREY);
      lights(Track.wallLat - 0.1, wy + 3.4, 0, 1, 0.8, 0.26);
      nom(26, Track.wallLat - 1.4, wy + 5.0 + 1.6, 15);
    } else nom(0, Track.wallLat - 1.4, wy + 6.6, 15);
    /* pas de drapeau à damier peint au sol dans une arène de derby : on n'y passe pas de ligne */
    StartLights._k = '';
  }
  return { build };
})();
