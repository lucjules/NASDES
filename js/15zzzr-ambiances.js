'use strict';
/* =====================================================================
   15zzzr. L'AMBIANCE DES ÉPREUVES SUR INVITATION (docs/EPREUVES.md)
   Ce qu'une grande course a de plus qu'une course ordinaire : des ballons, une fanfare, des fumigènes, une foule au complet…
   Chaque épreuve nomme ses morceaux dans EPREUVES (champ deco, 13p-epreuves.js). Un morceau = une fonction de PIECES : elle reçoit le jeu et l'épreuve, pose ses
   objets dans un groupe à part, et rend { tick(dt, G) } si quelque chose bouge. Tout est pour l'œil et l'oreille : aucun obstacle, aucun hasard de la course touché.
   Monté par Game.invStart, avancé par Game.qmTick, retiré au départ de la course suivante (Game.qmStart) et au retour en carrière.
   ===================================================================== */
const Ambiances = (() => {
  let grp = null, L = [], ev = null, neige = false;
  const f = {}, rnd = (n) => mulberry32(n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), C = new THREE.Color();
  /* point du monde à l'abscisse s, à lat de l'axe (positif : à l'intérieur) ; yaw : tourné vers la piste */
  function at(s, lat, up) { s = Track.wrap(s); Track.frame(s, f); const y = (Track.elevAt ? Track.elevAt(s) : 0) + Track.heightAt(f.bank || 0, lat); return { x: f.x + f.lx * lat, y: y + (up || 0), z: f.z + f.lz * lat, yaw: Math.atan2(-f.lx * Math.sign(lat || 1), -f.lz * Math.sign(lat || 1)), th: f.th }; }
  const own = (m) => { m.userData.amb = 1; return m; };          // matière à nous : effacée avec l'ambiance (celles des personnages sont partagées)
  const mesh = (B, mat) => { const m = new THREE.Mesh(B.build(), mat || own(new THREE.MeshLambertMaterial({ vertexColors: true }))); m.castShadow = false; grp.add(m); return m; };
  const put = (B, g, x, y, z, col, rx, ry, rz) => B.addGeo(g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1)), () => col, 0);

  /* le vrai sol en (x, z), terrain en relief compris */
  const sol = (x, z) => groundAt(x, z) + (TERRAIN && TERRAIN.def === Track.def ? 0.3 : 0);
  /* du public debout ou assis dans l'herbe ; list : { s, lat } : retirés, ceux qui tomberaient sur la piste, dans une tribune ou sur une autre route. Le niveau d'image décide du nombre */
  const _pj = {};
  function monde(G, list, seed) {
    const LV = G.sceneryLevel(), part = [0.15, 0.3, 0.55, 0.85, 1][Math.min(4, LV)], R = rnd(seed), a = [];
    for (const q of list) {
      if (R() > part) continue; const p = at(q.s, q.lat); Track.project(p.x, p.z, _pj); if (Math.abs(_pj.lat) < Track.HW + 3 || Tribunes.dedans(p.x, p.z)) continue;
      a.push(p.x, Math.max(sol(p.x, p.z), q.y || -99) + 0.3, p.z, p.yaw + (R() - 0.5) * 0.7, R());
    }
    if (!a.length) return 0; const keep = CROWD_GRP, g = Foule.build3D(a), m = g.userData.mat; CROWD_GRP = keep; m.userData.amb = 1; if (Night.on) m.emissive.setHex(0x2a1c12); /* la nuit, la lueur des projecteurs et des fumigènes */ grp.add(g); return a.length / 5;
  }
  /* derrière la barrière, du côté sd (1 : intérieur, -1 : extérieur), à d mètres d'elle */
  const derriere = (s, sd, d) => (sd > 0 ? Math.max(Track.HW + 2, Barriers.inner(Track.wrap(s))) + d : Math.min(-Track.HW - 2, Barriers.outer(Track.wrap(s))) - d);
  /* une toile peinte (banderole, panneau) ; draw(g, w, h) */
  function toile(w, h, pw, ph, draw, two) { const c = document.createElement('canvas'); c.width = w; c.height = h; Miroir.nu(() => draw(c.getContext('2d'), w, h)); const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), own(new THREE.MeshLambertMaterial({ map: Miroir.suivi(c, srgbTex(new THREE.CanvasTexture(c))), side: two ? THREE.DoubleSide : THREE.FrontSide }))); grp.add(m); return m; }

  /* ---------- les morceaux ---------- */
  const PIECES = {
    /* toutes les places prises */
    plein() { return { tick() { CROWD_U.uFill.value = 1; } }; },

    /* des centaines de ballons lâchés de l'intérieur de l'ovale pendant le tour de lancement */
    ballons(G) {
      const n = 320, R = rnd(91), p = at(330, Track.HW + 58), g = new THREE.SphereGeometry(0.52, 10, 8); g.scale(1, 1.18, 1);
      const im = new THREE.InstancedMesh(g, own(new THREE.MeshLambertMaterial({ color: 0xffffff })), n), P = [], COL = [0xe8382e, 0xf4f6f8, 0x2f6fd6, 0xffc52e, 0x31b56a]; im.frustumCulled = false;
      for (let i = 0; i < n; i++) { P.push({ x: p.x + (R() - 0.5) * 46, z: p.z + (R() - 0.5) * 46, y: p.y + 0.6 + R() * 1.6, v: 3 + R() * 2.4, t: R() * 5, a: R() * 6.28, r: 0.8 + R() * 0.5 }); im.setColorAt(i, C.setHex(COL[i % COL.length])); im.setMatrixAt(i, ZERO); }
      grp.add(im); let t = -1;
      return { tick(dt, G) {
        const R = G.race; if (R.state === 'green' && t < 0) t = 0; if (t < 0 || t > 70) { if (im.visible && t > 70) im.visible = false; return; }
        t += dt; for (let i = 0; i < n; i++) { const b = P[i], u = Math.max(0, t - b.t), h = b.v * u; V.set(b.x + Weather.windX * u * 0.5 + Math.sin(u * 0.7 + b.a) * 1.6, b.y + h, b.z + Weather.windZ * u * 0.5 + Math.cos(u * 0.6 + b.a) * 1.6); im.setMatrixAt(i, M.compose(V, Q.identity(), S.setScalar(b.r))); }
        S.setScalar(1); im.instanceMatrix.needsUpdate = true;
      } };
    },

    /* course de côte : l'arche du sommet, les panneaux des temps de passage, la ligne peinte sur la route */
    sommet(G, e) {
      const forme = (k) => { const S = new THREE.Shape(); S.moveTo(0, 0); S.lineTo(0.55 * k, 0.35); S.quadraticCurveTo(0.95 * k, 2.2, 0.5 * k, 3.3); S.quadraticCurveTo(0.3 * k, 3.65, 0, 3.6); S.lineTo(0, 0); return new THREE.ShapeGeometry(S, 6); }, plume = forme(1), plumeB = forme(-1);          // oriflamme en plume, vue des deux côtés
      const HW = Track.HW, B = new GeoBuilder(), white = [0.95, 0.96, 0.97], red = [0.78, 0.1, 0.13], blue = [0.1, 0.22, 0.45], top = e.top, a = at(top, HW + 1.3), b = at(top, -(HW + 1.3)), c = at(top, 0), alt = 1200 + Math.round(Track.elevAt(Track.wrap(top)));
      for (const q of [a, b]) { put(B, new THREE.BoxGeometry(0.9, 6.2, 0.9), q.x, q.y + 3.1, q.z, blue, 0, c.th); put(B, new THREE.BoxGeometry(1.3, 0.5, 1.3), q.x, q.y + 0.25, q.z, white, 0, c.th); }
      const W = Math.hypot(a.x - b.x, a.z - b.z), txt = (t, sub) => (g, w, h) => { g.fillStyle = '#14284d'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let i = 0; i < w / 32; i++) { g.fillStyle = i % 2 ? '#c81e2b' : '#ffffff'; g.fillRect(i * 32, h - 16, 32, 16); g.fillRect(i * 32 + 32, 0, 32, 12); } g.fillStyle = '#fff'; g.font = '900 ' + Math.round(h * 0.52) + 'px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h * 0.46); if (sub) { g.font = 'bold ' + Math.round(h * 0.16) + 'px Arial,sans-serif'; g.fillStyle = '#ffd23f'; g.fillText(sub, w / 2, h * 0.79); } };
      { const m = toile(1024, 160, W + 0.9, (W + 0.9) * 160 / 1024, txt(T('SOMMET'), T('altitude {n} m', { n: alt }))); m.position.set((a.x + b.x) / 2, c.y + 5.6, (a.z + b.z) / 2); m.rotation.y = c.th + Math.PI; const k = m.clone(); k.rotation.y = c.th; k.position.set(m.position.x + Math.sin(c.th) * 0.1, m.position.y, m.position.z + Math.cos(c.th) * 0.1); grp.add(k); }
      const n = 13; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const l = -HW + (i + 0.5) * 2 * HW / n, q = at(top + j * 0.9, l); put(B, new THREE.PlaneGeometry(2 * HW / n, 0.9).rotateX(-Math.PI / 2), q.x, q.y + 0.03, q.z, (i + j) % 2 ? white : [0.05, 0.05, 0.06], 0, c.th); }          // damier peint
      [0.3, 0.6, 0.85].forEach((k, i) => { const s = Math.round(k * top), q = at(s, -(HW + 1.6)); put(B, new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), q.x, q.y + 1.3, q.z, white); const t = toile(256, 256, 1.5, 1.5, (g, w) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, w); g.fillStyle = '#14284d'; g.fillRect(14, 14, w - 28, w - 28); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 120px "Arial Black",Impact,sans-serif'; g.fillText(String(i + 1), w / 2, w * 0.42); g.font = 'bold 40px Arial,sans-serif'; g.fillStyle = '#ffd23f'; g.fillText(T('CHRONO'), w / 2, w * 0.8); }); const o = at(s, -(HW + 1.6)); t.position.set(o.x, o.y + 2.6, o.z); t.rotation.y = o.th + Math.PI; });
      for (const sd of [1, -1]) for (let i = 0; i < 9; i++) { const q = at(top - 40 + i * 10, sd * (HW + 2.1)); put(B, new THREE.CylinderGeometry(0.045, 0.045, 5, 6), q.x, q.y + 2.5, q.z, white); for (const ry of [q.th - Math.PI / 2, q.th + Math.PI / 2]) put(B, ry < q.th ? plume : plumeB, q.x, q.y + 1.4, q.z, i % 3 === 0 ? red : i % 3 === 1 ? white : blue, 0, ry); }          // oriflammes
      mesh(B); const L = []; for (const sd of [1, -1]) for (let i = 0; i < 90; i++) L.push({ s: top - 34 + (i % 30) * 2.6 + (i * 7 % 5) * 0.2, lat: derriere(top - 34 + (i % 30) * 2.6, sd, 0.9 + Math.floor(i / 30) * 1.2) }); monde(G, L, 17); return {};
    },

    /* du monde sur les talus, dans les virages : on se presse là où ça tourne */
    talus(G, e) {
      const L = [], R = rnd(23), end = e.top || Track.total, B = e.show ? new GeoBuilder() : null, bois = [0.3, 0.24, 0.2]; let run = 0;          // en ville, derrière un mur : des gradins de planches, sinon on ne verrait que des têtes
      for (let s = 30; s < end; s += 2) { const r = Track.cornerRadius(s, 0), k = Track.curvAt(s); if (r > 90) { run = 0; continue; } if (run++ > 40) continue; const sd = k > 0 ? -1 : 1; for (let j = 0; j < 4; j++) { const q = at(s + 1, derriere(s, sd, 1.1 + j * 1.15)), h = 0.7 + j * 0.62; L.push({ s: s + R() * 2, lat: derriere(s, sd, 0.9 + j * 1.15 + R() * (B ? 0.3 : 0.6)), y: B ? q.y + h : undefined }); if (B && !Tribunes.dedans(q.x, q.z)) { Track.project(q.x, q.z, _pj); if (Math.abs(_pj.lat) > Track.HW + 2) put(B, new THREE.BoxGeometry(2.5, h, 1.15), q.x, q.y + h / 2, q.z, bois.map((v) => v * (0.85 + 0.1 * j)), 0, q.th + Math.PI / 2); } } }
      if (B && B.p.length) mesh(B);
      return { n: monde(G, L, 29) };
    },

    /* la neige à la place de la pluie : les flocons, les congères contre les murs, des bonshommes de neige derrière */
    neige(G) {
      neige = true; const LV = Math.min(3, G.sceneryLevel()), B = new GeoBuilder(), SN = [0.93, 0.95, 0.98], R = rnd(41); if (LV >= 1) { const m = snowfall(LV); m.material.userData.amb = 1; grp.add(m); }
      const tas = new THREE.SphereGeometry(1, 8, 6);
      for (let s = 0; s < Track.total; s += LV >= 2 ? 2.4 : 5) for (const sd of [1, -1]) { const q = at(s, derriere(s, sd, sd < 0 ? 0.7 : 1.1)), g = tas.clone(); g.scale(1.6 + R() * 0.8, (sd < 0 ? 1.15 : 0.6) + R() * 0.45, 0.9 + R() * 0.5); put(B, g, q.x, q.y + (sd < 0 ? 0.25 : 0), q.z, SN, 0, q.th - Math.PI / 2); }
      for (let i = 0; i < 9; i++) { const s = i * Track.total / 9 + 6, q = at(s, derriere(s, 1, 4 + R() * 4)), o = [1, 0.95, 0.9]; put(B, new THREE.SphereGeometry(0.75, 12, 9), q.x, q.y + 0.6, q.z, SN); put(B, new THREE.SphereGeometry(0.52, 12, 9), q.x, q.y + 1.6, q.z, SN); put(B, new THREE.SphereGeometry(0.36, 12, 9), q.x, q.y + 2.35, q.z, SN);          // bonshommes de neige, tournés vers la piste
        const f = (u, v, w) => [q.x + Math.cos(q.yaw) * u + Math.sin(q.yaw) * w, q.y + v, q.z - Math.sin(q.yaw) * u + Math.cos(q.yaw) * w]; put(B, new THREE.ConeGeometry(0.07, 0.42, 8), ...f(0, 2.35, 0.5), [1, 0.5, 0.12], Math.PI / 2, q.yaw); for (const u of [-0.13, 0.13]) put(B, new THREE.SphereGeometry(0.045, 6, 5), ...f(u, 2.47, 0.33), [0.05, 0.05, 0.06]); put(B, new THREE.CylinderGeometry(0.25, 0.27, 0.36, 12), ...f(0, 2.82, 0), [0.1, 0.1, 0.13]); put(B, new THREE.CylinderGeometry(0.42, 0.42, 0.05, 14), ...f(0, 2.65, 0), [0.1, 0.1, 0.13]); put(B, new THREE.TorusGeometry(0.4, 0.09, 6, 14).rotateX(Math.PI / 2), ...f(0, 2.02, 0), i % 2 ? [0.78, 0.1, 0.13] : [0.1, 0.42, 0.24], 0, 0, 0); void o; }
      mesh(B); return { stop() { neige = false; } };
    },

    /* le grand sapin au milieu de l'arène, ses guirlandes et son étoile */
    grandsapin(G) {
      const B = new GeoBuilder(), H = new GeoBuilder(), c = { x: 0, z: 0 }, n = 24, R = rnd(8), COL = [[1, 0.25, 0.2], [1, 0.8, 0.25], [0.3, 0.9, 0.45], [0.35, 0.65, 1], [1, 0.45, 0.85]]; for (let i = 0; i < n; i++) { Track.frame(i * Track.total / n, f); c.x += f.x / n; c.z += f.z / n; }
      put(B, new THREE.CylinderGeometry(0.45, 0.55, 2, 10), c.x, 1, c.z, [0.36, 0.24, 0.15]); for (let i = 0; i < 6; i++) { const r = 4.6 - i * 0.72; put(B, new THREE.ConeGeometry(r, 3.4 - i * 0.22, 18), c.x, 3 + i * 1.75, c.z, [0.07 + i * 0.012, 0.3 + i * 0.025, 0.16]); put(B, new THREE.ConeGeometry(r * 0.72, (3.4 - i * 0.22) * 0.62, 18), c.x, 3.72 + i * 1.75, c.z, [0.9, 0.93, 0.97]); }
      for (let i = 0; i < 150; i++) { const u = i / 150, a = u * 44, r = 4.75 * (1 - u) + 0.35; put(H, new THREE.SphereGeometry(0.13 + R() * 0.05, 6, 5), c.x + Math.cos(a) * r, 2.1 + u * 11, c.z + Math.sin(a) * r, COL[i % 5]); } put(H, new THREE.OctahedronGeometry(0.75), c.x, 14, c.z, [1, 0.86, 0.35]); put(H, new THREE.OctahedronGeometry(0.75), c.x, 14, c.z, [1, 0.86, 0.35], 0, Math.PI / 4, Math.PI / 4);
      for (let i = 0; i < 10; i++) { const a = i * 0.63 + R() * 0.3, r = 4 + R() * 2.4, w = 0.7 + R() * 0.7, k = COL[(i * 3) % 5].map((v) => v * 0.75); put(B, new THREE.BoxGeometry(w, w * 0.8, w), c.x + Math.cos(a) * r, w * 0.4, c.z + Math.sin(a) * r, k, 0, a); put(B, new THREE.BoxGeometry(w * 1.02, w * 0.82, w * 0.18), c.x + Math.cos(a) * r, w * 0.4, c.z + Math.sin(a) * r, [0.96, 0.93, 0.85], 0, a); }          // les paquets au pied
      mesh(B); const l = mesh(H, own(new THREE.MeshBasicMaterial({ vertexColors: true }))); let t = 0; return { tick(dt) { t += dt; l.material.color.setScalar(1.05 + 0.35 * Math.sin(t * 3)); } };
    },

    /* chaque épave a sa décoration sur le toit : sapin, bois de renne, paquet ou bonnet, et une guirlande allumée */
    epaves(G) {
      const TOP = 1.5, COL = [[1, 0.2, 0.16], [1, 0.78, 0.2], [0.25, 0.9, 0.4], [0.35, 0.65, 1]], D = [], pere = (c) => c.pivot || c.group, brun = [0.42, 0.27, 0.15];
      const quoi = [(B) => { put(B, new THREE.CylinderGeometry(0.06, 0.06, 0.2, 6), 0, TOP + 0.1, -0.3, brun); for (let i = 0; i < 3; i++) put(B, new THREE.ConeGeometry(0.42 - i * 0.1, 0.5, 9), 0, TOP + 0.38 + i * 0.28, -0.3, [0.08, 0.36, 0.17]); put(B, new THREE.OctahedronGeometry(0.1), 0, TOP + 1.26, -0.3, [1, 0.85, 0.3]); },
        (B) => { for (const s of [1, -1]) { put(B, new THREE.CylinderGeometry(0.035, 0.05, 0.85, 6), s * 0.5, TOP + 0.36, -0.1, brun, 0, 0, -s * 0.5); put(B, new THREE.CylinderGeometry(0.025, 0.035, 0.42, 6), s * 0.62, TOP + 0.6, 0.06, brun, 0.8, 0, -s * 0.2); put(B, new THREE.CylinderGeometry(0.025, 0.035, 0.42, 6), s * 0.78, TOP + 0.75, -0.24, brun, -0.7, 0, -s * 0.6); } put(B, new THREE.SphereGeometry(0.16, 10, 8), 0, 0.95, 2.42, [0.95, 0.1, 0.1]); },          // bois de renne et nez rouge
        (B) => { put(B, new THREE.BoxGeometry(0.85, 0.6, 0.85), 0, TOP + 0.3, -0.3, [0.75, 0.1, 0.16]); for (const a of [0, 1]) put(B, new THREE.BoxGeometry(a ? 0.16 : 0.87, 0.62, a ? 0.87 : 0.16), 0, TOP + 0.3, -0.3, [0.98, 0.84, 0.36]); for (const s of [1, -1]) put(B, new THREE.TorusGeometry(0.15, 0.045, 6, 12), s * 0.15, TOP + 0.7, -0.3, [0.98, 0.84, 0.36], 0, 0, s * 0.5); },
        (B) => { put(B, new THREE.CylinderGeometry(0.5, 0.52, 0.16, 16), 0, TOP + 0.08, -0.3, [0.96, 0.96, 0.98]); put(B, new THREE.ConeGeometry(0.46, 0.95, 16), 0.06, TOP + 0.58, -0.3, [0.8, 0.08, 0.12], 0, 0, -0.16); put(B, new THREE.SphereGeometry(0.13, 10, 8), 0.16, TOP + 1.1, -0.3, [0.97, 0.97, 0.99]); }];
      const geo = quoi.map((q) => { const B = new GeoBuilder(); q(B); return B.build(); }), H = new GeoBuilder(); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, x = Math.sign(Math.cos(a)) * Math.min(0.66, Math.abs(Math.cos(a)) * 0.95), z = -0.35 + Math.sign(Math.sin(a)) * Math.min(0.85, Math.abs(Math.sin(a)) * 1.1); put(H, new THREE.SphereGeometry(0.045, 6, 5), x, TOP + 0.03, z, COL[i % 4]); } const gl = H.build();
      const m1 = own(new THREE.MeshLambertMaterial({ vertexColors: true })), m2 = own(new THREE.MeshBasicMaterial({ vertexColors: true })); let k = 0;
      for (const c of G.cars) if (!c.absent && c.kind === 'derby') { const g = new THREE.Group(); g.name = 'deco-epave'; g.add(new THREE.Mesh(geo[k++ % 4], m1), new THREE.Mesh(gl, m2)); pere(c).add(g); D.push(g); }
      return { n: D.length, stop() { for (const g of D) if (g.parent) g.parent.remove(g); for (const g of geo.concat(gl)) g.dispose(); m1.dispose(); m2.dispose(); } };
    },

    /* image d'époque : les couleurs passées viennent du style (body.evold), ici le grain du film et les bords assombris */
    pellicule() {
      const d = document.createElement('div'), n = document.createElement('i'), c = document.createElement('canvas'); d.id = 'pellicule'; d.setAttribute('aria-hidden', 'true'); c.width = c.height = 256; const g = c.getContext('2d'), I = g.createImageData(256, 256), R = rnd(77);
      for (let i = 0; i < 65536; i++) { const v = 90 + R() * 120; I.data[i * 4] = v; I.data[i * 4 + 1] = v * 0.97; I.data[i * 4 + 2] = v * 0.9; I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0);
      for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,250,235,.5)'; g.fillRect(R() * 256, R() * 200, 1, 20 + R() * 50); } n.style.backgroundImage = 'url(' + c.toDataURL('image/png') + ')'; d.appendChild(n); $('stage').appendChild(d);          // sous l'affichage de course : les chiffres restent nets
      return { stop() { d.remove(); } };
    },

    /* des bottes de paille devant les barrières, dans les virages, comme sur les circuits d'autrefois */
    paille(G) {
      let n = 0, s0 = -1; const LV = G.sceneryLevel(), max = LV >= 3 ? 900 : LV >= 2 ? 500 : 0; if (!max) return {};
      Paille.reset(Math.min(3, LV));
      for (let s = 0; s < Track.total && n < max; s += 1.14) {
        const near = Math.min(Track.cornerRadius(s, 0), Track.cornerRadius(Track.wrap(s + 20), 0)); if (near > 100) { s0 = -1; continue; } if (s0 < 0) s0 = s; if (s - s0 > 75) continue;
        const k = Track.curvAt(s) || Track.curvAt(Track.wrap(s + 20)), sd = k > 0 ? -1 : 1, l = sd < 0 ? Barriers.outer(s) + 0.42 : Barriers.inner(s) - 0.42; if (Math.abs(l) < Track.HW + 0.6) continue;
        const q = at(s, l), y = Math.max(sol(q.x, q.z) - 0.05, Track.elevAt(s) - 0.1); for (let h = 0; h < 2; h++) { Paille.bale(null, q.x, y + h * Paille.BH, q.z, q.th - Math.PI / 2, n * 3 + h, false, 1); n++; }
      }
      Paille.flush(grp); return { n };
    },

    /* la banderole de toile tendue au-dessus de la piste, entre deux mâts de bois */
    banderole(G, e) {
      const HW = Track.HW, s = 64, a = at(s, HW + 2), b = at(s, -(HW + 1.7)), c = at(s, 0), B = new GeoBuilder(), wood = [0.42, 0.28, 0.16], W = Math.hypot(a.x - b.x, a.z - b.z);
      for (const q of [a, b]) { put(B, new THREE.CylinderGeometry(0.09, 0.12, 7.4, 8), q.x, q.y + 3.7, q.z, wood); for (let i = 0; i < 2; i++) put(B, new THREE.CylinderGeometry(0.02, 0.02, 7.2, 5), q.x + Math.sin(c.th) * (i ? 1.4 : -1.4), q.y + 3.3, q.z + Math.cos(c.th) * (i ? 1.4 : -1.4), [0.75, 0.7, 0.6], i ? -0.4 : 0.4, c.th); } mesh(B);
      const m = toile(1024, 128, W, W / 8, (g, w, h) => { g.fillStyle = '#efe3c4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(120,90,50,' + (0.03 + (i % 5) * 0.012) + ')'; g.fillRect((i * 137) % w, (i * 71) % h, 2 + i % 40, 1); } g.fillStyle = '#8e2a1f'; g.fillRect(0, 6, w, 7); g.fillRect(0, h - 13, w, 7); g.font = 'bold 66px Georgia,"Times New Roman",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T(e.name).toUpperCase(), w / 2, h * 0.53, w - 60); });
      const P = m.geometry.attributes.position; m.position.set((a.x + b.x) / 2, c.y + 6.3, (a.z + b.z) / 2); m.rotation.y = c.th + Math.PI; void P; const k = m.clone(); k.rotation.y = c.th; grp.add(k); return {};
    },

    /* fumigènes rouges et verts tenus dans les virages les plus peuplés : on n'allume que ceux qui sont près de la caméra */
    fumigenes(G) {
      const P = [], r = Math.random, COL = [[1, 0.16, 0.1], [0.2, 0.95, 0.35], [1, 0.45, 0.08], [0.75, 0.3, 1]]; let last = -99;
      for (let s = 20; s < Track.total; s += 4) { if (Track.cornerRadius(s, 0) > 90 || s - last < 16) continue; last = s; const k = Track.curvAt(s), sd = k > 0 ? -1 : 1, q = at(s, derriere(s, sd, 1.3)); q.y = Math.max(q.y, sol(q.x, q.z)) + 1.7; q.c = COL[P.length % 4]; q.a = P.length; P.push(q); }
      let t = 0; return { n: P.length, tick(dt, G) {
        t += dt; if (G.race.state === 'menu') return; const c = G.camera.position; for (const q of P) {
          const d = Math.hypot(q.x - c.x, q.z - c.z); if (d > 170 || r() > dt * (d < 80 ? 26 : 12) * FX.dens) continue;
          const w = Math.sin(t * 2.4 + q.a) * 0.5; FX.smoke(q.x + w, q.y + 0.1, q.z, (r() - 0.5) * 1.1, 1.2 + r(), (r() - 0.5) * 1.1, 0.7 + r() * 0.5, 2.2 + r() * 1.6, q.c[0] * 0.9, q.c[1] * 0.9, q.c[2] * 0.9, 0.4); if (d < 120) FX.smoke(q.x + w, q.y, q.z, 0, 0.6, 0, 0.32, 0.12, 1, 0.55 + q.c[1] * 0.4, 0.4 + q.c[2] * 0.4, 0.95, FX.KIND.FIRE);
        }
      } };
    },

    /* six torchères autour du stade : une gerbe de feu quand une voiture passe devant */
    flammes(G) {
      const B = new GeoBuilder(), P = []; for (let i = 0; i < 6; i++) { const q = at(8 + i * Track.total / 6, Track.HW + 1.9); q.s = Track.wrap(8 + i * Track.total / 6); q.t = 0; q.c = 0; P.push(q); put(B, new THREE.CylinderGeometry(0.16, 0.3, 1.1, 10), q.x, q.y + 0.55, q.z, [0.16, 0.17, 0.2]); put(B, new THREE.CylinderGeometry(0.24, 0.17, 0.2, 10), q.x, q.y + 1.15, q.z, [0.95, 0.6, 0.12]); }
      mesh(B); const r = Math.random;
      return { tick(dt, G) {
        const run = G.race.state === 'green' || G.race.state === 'finished'; for (const q of P) {
          q.c -= dt; if (run && q.c <= 0) for (const c of G.cars) if (!c.absent && !c.gone && Math.hypot(c.vx, c.vz) > 6 && Math.abs(Track.wrapDelta(q.s, c.pj.s) - 12) < 14) { q.t = 0.55; q.c = 2; break; }
          if (q.t > 0) { q.t -= dt; for (let k = 0; k < 3; k++) FX.smoke(q.x + (r() - 0.5) * 0.2, q.y + 1.3, q.z + (r() - 0.5) * 0.2, (r() - 0.5) * 0.9, 8 + r() * 5, (r() - 0.5) * 0.9, 0.55 + r() * 0.5, 0.45 + r() * 0.35, 1, 0.45 + r() * 0.35, 0.08, 0.85, FX.KIND.FIRE); }
        }
      } };
    },

    /* la fanfare du village : neuf musiciens au bord de la piste, et leur air, qu'on entend en passant devant */
    fanfare(G) {
      const s0 = -24, lat = -(Track.HW + 10.5), pool = Fig.pool(9, true), gold = [0.93, 0.72, 0.24], red = [0.72, 0.12, 0.14], white = [0.95, 0.94, 0.9], dark = [0.12, 0.13, 0.16];
      { const B = new GeoBuilder(), c = at(s0 + 0.4, lat - 0.9), wood = [0.62, 0.44, 0.27]; put(B, new THREE.BoxGeometry(9.4, 0.12, 5.6), c.x, c.y + 0.5, c.z, wood, 0, c.yaw); put(B, new THREE.BoxGeometry(9.2, 0.46, 5.4), c.x, c.y + 0.23, c.z, white, 0, c.yaw);          // l'estrade et sa jupe à festons
        for (let i = 0; i < 8; i++) { const u = -4.1 + i * 1.17; put(B, new THREE.CircleGeometry(0.5, 12, Math.PI, Math.PI), c.x + Math.cos(c.yaw) * u + Math.sin(c.yaw) * 2.72, c.y + 0.5, c.z - Math.sin(c.yaw) * u + Math.cos(c.yaw) * 2.72, i % 2 ? red : gold, 0, c.yaw); } mesh(B); }
      pool.add(grp); const UP0 = 0.56, T0 = [], who = ['chef', 'trompette', 'trompette', 'trompette', 'tuba', 'trombone', 'caisse', 'tambour', 'cymbales'];
      who.forEach((k, i) => { const q = i ? at(s0 + ((i - 1) % 4) * 1.7 - 2.1 + (i > 4 ? 0.7 : 0), lat - Math.floor((i - 1) / 4) * 1.5, UP0) : at(s0, lat + 1.45, UP0); T0.push(Object.assign(q, { k, yaw: i ? q.yaw : q.yaw + Math.PI })); });
      const inst = T0.map((q) => {          // chaque instrument, dans le repère du musicien (z : devant lui)
        const B = new GeoBuilder(), cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 10), H = Math.PI / 2;
        if (q.k === 'trompette') { put(B, cyl(0.014, 0.014, 0.42), 0, 1.5, 0.36, gold, H); put(B, cyl(0.065, 0.016, 0.14, 12), 0, 1.5, 0.63, gold, H); put(B, new THREE.BoxGeometry(0.03, 0.09, 0.16), 0, 1.46, 0.36, gold); }
        else if (q.k === 'trombone') { put(B, cyl(0.013, 0.013, 0.8), 0.04, 1.48, 0.5, gold, H); put(B, cyl(0.013, 0.013, 0.6), -0.05, 1.42, 0.45, gold, H); put(B, cyl(0.09, 0.016, 0.2, 12), -0.05, 1.5, 0.75, gold, H); }
        else if (q.k === 'tuba') { put(B, cyl(0.24, 0.05, 0.42, 14), 0.2, 1.86, 0.2, gold, 0.25); put(B, new THREE.TorusGeometry(0.2, 0.06, 8, 14), 0.06, 1.24, 0.26, gold); put(B, cyl(0.05, 0.06, 0.5), 0.2, 1.45, 0.2, gold); }
        else if (q.k === 'caisse') { put(B, cyl(0.38, 0.38, 0.34, 18), 0, 1.12, 0.42, white, 0, 0, H); for (const x of [-0.17, 0.17]) put(B, cyl(0.395, 0.395, 0.035, 18), x, 1.12, 0.42, red, 0, 0, H); }
        else if (q.k === 'tambour') { put(B, cyl(0.19, 0.19, 0.17, 16), 0, 1.02, 0.34, white); put(B, cyl(0.2, 0.2, 0.03, 16), 0, 1.11, 0.34, red); put(B, cyl(0.2, 0.2, 0.03, 16), 0, 0.93, 0.34, red); }
        if (!B.p.length) return null; const m = mesh(B); m.position.set(q.x, q.y, q.z); m.rotation.y = q.yaw; return m;
      });
      const cym = [0, 1].map(() => { const B = new GeoBuilder(); put(B, new THREE.CylinderGeometry(0.17, 0.17, 0.012, 16), 0, 0, 0, gold, 0, 0, Math.PI / 2); return mesh(B); });
      { const B = new GeoBuilder(), a = at(s0 - 4.1, lat - 3.4, 0.5), b = at(s0 + 4.9, lat - 3.4, 0.5), len = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z), mid = [(a.x + b.x) / 2, a.y, (a.z + b.z) / 2];          // la banderole derrière eux, entre deux mâts
        for (const q of [a, b]) put(B, new THREE.CylinderGeometry(0.05, 0.05, 3.4, 8), q.x, q.y + 1.7, q.z, white); mesh(B);
        const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#a81f2a'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#f2c230'; g.fillRect(0, 0, 1024, 10); g.fillRect(0, 118, 1024, 10); g.fillStyle = '#fff6df'; g.font = 'bold 76px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T('FANFARE DU COMTÉ'), 512, 67);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(len, len / 8), own(new THREE.MeshLambertMaterial({ map: Miroir.suivi(c, srgbTex(new THREE.CanvasTexture(c))), side: THREE.DoubleSide }))); m.position.set(mid[0], mid[1] + 2.75, mid[2]); m.rotation.y = T0[1].yaw; grp.add(m); }
      const hl = new THREE.Vector3(), hr = new THREE.Vector3(), o = {}, loc = (q, x, y, z) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [q.x + x * c + z * s, q.y + y, q.z - x * s + z * c]; }; let t = 0;
      function pose() {
        const b = t * (112 / 60) * Math.PI * 2;          // un temps de marche
        T0.forEach((q, i) => {
          const sw = Math.sin(b / 2 + i * 0.2) * 0.05, k = q.k, hit = Math.max(0, Math.sin(b)), hit2 = Math.max(0, -Math.sin(b));
          Object.assign(o, { x: q.x, y: q.y + Math.abs(Math.sin(b / 2)) * 0.02, z: q.z, yaw: q.yaw + sw, hip: 0.86, lean: 0, lL: Math.max(0, Math.sin(b / 2)) * -0.3, lR: Math.max(0, -Math.sin(b / 2)) * -0.3, kL: undefined, kR: undefined, aL: 0, aR: 0, eL: undefined, eR: undefined, hL: null, hR: null, out: 0.1, look: 0, turn: 0, suit: 0xa81f2a, acc: 0xf2c230, pants: 0x1b2130, helm: -1, capCol: 0xa81f2a, skin: undefined });
          if (k === 'chef') { o.suit = 0xf4f1e6; o.capCol = 0xf4f1e6; o.hL = loc(q, 0.42, 1.35 + 0.22 * Math.sin(b), 0.4); o.hR = loc(q, -0.42, 1.35 + 0.22 * Math.sin(b + 0.6), 0.4); }
          else if (k === 'trompette') { o.hL = loc(q, 0.03, 1.45, 0.34); o.hR = loc(q, -0.03, 1.45, 0.44); }
          else if (k === 'trombone') { o.hL = loc(q, 0.05, 1.42, 0.3); o.hR = loc(q, -0.02, 1.42, 0.5 + 0.12 * Math.sin(b / 2)); }
          else if (k === 'tuba') { o.hL = loc(q, 0.22, 1.18, 0.34); o.hR = loc(q, -0.1, 1.28, 0.36); }
          else if (k === 'caisse') { o.hL = loc(q, 0.42 - 0.16 * hit, 1.15, 0.42); o.hR = loc(q, -0.42 + 0.16 * hit2, 1.15, 0.42); }
          else if (k === 'tambour') { o.hL = loc(q, 0.12, 1.16 + 0.1 * Math.abs(Math.sin(b * 2)), 0.34); o.hR = loc(q, -0.12, 1.16 + 0.1 * Math.abs(Math.cos(b * 2)), 0.34); }
          else { const d = 0.06 + 0.3 * (1 - hit2); o.hL = loc(q, d, 1.35, 0.42); o.hR = loc(q, -d, 1.35, 0.42); cym[0].position.set(...o.hL); cym[1].position.set(...o.hR); for (const c of cym) c.rotation.y = q.yaw; }
          pool.set(i, o);
        });
        pool.flush();
      }
      pose(); const mus = marche(T0[4]);
      return { tick(dt, G) { t += dt; const c = G.camera.position, d = Math.hypot(c.x - T0[0].x, c.z - T0[0].z); if (d < 160) pose(); mus.tick(G, d); }, stop() { mus.stop(); }, pool, at: T0[0] };
    }
  };

  /* ---------- l'air de la fanfare : une marche à deux temps, écrite pour le jeu ; jouée note à note, un peu fausse, plus fort quand on est près ---------- */
  const AIR = [[67, 1], [72, 1], [76, 1.5], [74, 0.5], [72, 1], [69, 1], [67, 2], [65, 1], [69, 1], [74, 1.5], [72, 0.5], [71, 1], [67, 1], [72, 2],
    [76, 1], [77, 1], [79, 1.5], [77, 0.5], [76, 1], [72, 1], [74, 2], [71, 1], [74, 1], [77, 1.5], [74, 0.5], [71, 0.5], [72, 0.5], [74, 1], [72, 2]], BASSE = [48, 55, 48, 55, 53, 57, 48, 55, 50, 57, 55, 59, 55, 50, 48, 55, 48, 55, 48, 55, 52, 57, 55, 50, 55, 59, 55, 53, 55, 50, 48, 55];
  function marche(src) {
    let g = null, pan = null, next = 0, i = 0, b = 0, X = null; const beat = 60 / 112, R = rnd(5);
    return {
      tick(G, d) {
        const A = Sound.live() && Sound.api(), v = A ? 0.55 * Math.pow(clamp(1 - d / 150, 0, 1), 2) : 0; if (!A || G.paused) return;
        if (X !== A.ctx) { X = A.ctx; g = X.createGain(); g.gain.value = 0; pan = X.createStereoPanner ? X.createStereoPanner() : null; if (pan) { g.connect(pan); pan.connect(A.fx); } else g.connect(A.fx); next = X.currentTime + 0.1; i = b = 0; }
        g.gain.setTargetAtTime(v, X.currentTime, 0.12); if (pan) { const e = G.camera.matrixWorldInverse.elements, x = e[0] * src.x + e[8] * src.z + e[12]; pan.pan.setTargetAtTime(clamp(Miroir.s * x / Math.max(6, d), -0.8, 0.8), X.currentTime, 0.1); }
        if (v < 0.004) { next = X.currentTime + 0.1; return; } if (next < X.currentTime) next = X.currentTime + 0.05;
        while (next < X.currentTime + 0.35) {          // un temps à la fois
          const t = next, q = b % 32; Synth.note(X, g, t, midiHz(BASSE[q] - 12) * (1 + (R() - 0.5) * 0.008), beat * 0.8, 'sawtooth', 0.34, 420, 0.03); Synth.kick(X, g, t, 0.35);
          for (const k of [0, 4, 7]) Synth.note(X, g, t + beat / 2, midiHz(60 + k), beat * 0.32, 'sawtooth', 0.07, 1300, 0.015); Synth.snare(X, g, t + beat / 2, 0.16); if (q % 4 === 3) Synth.burst(X, g, t, 0.5, 'highpass', 5200, 0.6, 0.12);
          let at0 = 0; for (let k = 0; k < AIR.length; k++) { const [m, len] = AIR[k]; if (at0 >= q && at0 < q + 1) for (const dt of [0, 1]) Synth.note(X, g, t + (at0 - q) * beat + R() * 0.02, midiHz(m + (dt ? -3 : 0)) * (1 + (R() - 0.5) * 0.012), len * beat * 0.9, dt ? 'square' : 'sawtooth', dt ? 0.07 : 0.17, 2300, 0.03); at0 += len; }
          b++; next += beat;
        }
      },
      stop() { if (g) try { g.gain.setTargetAtTime(0, X.currentTime, 0.05); setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 400); } catch (e) {} g = null; X = null; }
    };
  }

  /* ---------- montage et démontage ---------- */
  function clear() {
    for (const p of L) if (p.stop) p.stop(); L = []; ev = null; if (!grp) return;
    grp.traverse((o) => { if ((o.parent && o.parent.userData.mat) || /^paille-/.test(o.name)) o.dispose(); /* foule : ses sommets sont partagés avec celle des tribunes */ else if (o.geometry) o.geometry.dispose(); const m = o.material; if (m && m.userData && m.userData.amb) { if (m.map) m.map.dispose(); m.dispose(); } }); if (grp.parent) grp.parent.remove(grp); grp = null;
  }
  function start(G, e) {
    clear(); ev = e; if (!e || !e.deco || G.sceneryLevel === undefined) return; grp = new THREE.Group(); grp.name = 'ambiance'; G.scene.add(grp);
    for (const k of e.deco) if (PIECES[k]) { const p = PIECES[k](G, e); if (p) { p.k = k; L.push(p); } }
  }
  const tick = (G, dt) => { for (const p of L) if (p.tick) p.tick(dt, G); };
  return { start, tick, clear, PIECES, at, get list() { return L; }, get neige() { return neige; }, get group() { return grp; } };
})();
