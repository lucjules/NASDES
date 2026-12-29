'use strict';
/* =====================================================================
   NUIT (projecteurs le long de la piste, phares) et PLUIE (traînées d'eau devant la caméra)
   Tout est instancié : 3 appels de dessin au plus pour la nuit, 1 pour la pluie.
   ===================================================================== */
const Night = (() => {
  let on = false, lite = false, mats = null, lampPools = null, lampGroup = null, cones = null, spot = null, spotTarget = null, nCones = 0, halos = null, pool = [];
  /* position des phares (repère de la voiture) selon la silhouette ; les monoplaces et sprint cars n'en ont pas */
  /* lot 8 : phares du stock-car et du camion avancés de 6 % de moins (carrosseries raccourcies, 15zu-ovales.js) ; Legends reconstruite (05g-cats2.js) */
  const LAMPS = { stock: [0.5, 0.58, 2.31], truck: [0.7, 0.9, 2.62], vintage: [0.6, 0.61, 2.68], hyper: [0.7, 0.52, 2.15], late: [0.6, 0.5, 2.22], gt: [0.62, 0.58, 2.2], proto: [0.66, 0.58, 2.08], rx: [0.6, 0.71, 2.1], drift: [0.54, 0.57, 2.18], derby: [0.73, 0.685, 2.52], legends: [0.42, 0.82, 1.5], monster: [0.74, 2.225, 2.37], tour: [0.62, 0.6, 2.32], heavy: [0.95, 0.86, 2.78] };
  const lampAt = (c) => (Modeles.get(c.kind, c.mdl) || {}).lamp || LAMPS[c.kind || 'stock'];          // phares du modèle (05s-modeles.js), sinon de la silhouette
  const PJ = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 }, QX = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  /* hauteur de la route en (x, z) : relief + virage relevé */
  const surfY = (x, z, hint) => { Track.project(x, z, PJ, hint); return Track.heightAt(PJ.bank || 0, PJ.lat) + (Track.elevAt ? Track.elevAt(PJ.s) : 0); };
  const CL = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), E = new THREE.Euler();
  const glowTex = (w, h, shape) => {                         // texture de lumière : disque doux (projecteur) ou faisceau (phares)
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if (shape === 'disc') { const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,236,190,1)'); r.addColorStop(0.45, 'rgba(255,226,160,.4)'); r.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
    else { const r = g.createLinearGradient(0, h, 0, 0); r.addColorStop(0, 'rgba(255,248,220,.95)'); r.addColorStop(0.5, 'rgba(255,240,200,.35)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(w * 0.42, h); g.lineTo(w * 0.58, h); g.lineTo(w * 0.97, 0); g.lineTo(w * 0.03, 0); g.closePath(); g.fill(); }
    const t = srgbTex(new THREE.CanvasTexture(c)); return t;
  };
  /* lumière posée sur le sol : elle multiplie la couleur qui est dessous (l'asphalte reste gris, le vibreur rouge, l'herbe verte).
     Avant : un jaune ajouté par-dessus, qui changeait la piste en sable */
  const eclaire = (map, k, o) => { const m = new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, toneMapped: false, depthWrite: false, fog: false, side: THREE.DoubleSide }, o)); m.userData.k = k; return m; };
  /* image directe (niveaux bas, 8 bits) : multiplier ne suffit pas, on ajoute une lumière presque blanche */
  function regle(r) { const m = this.material, t = r.getRenderTarget(), h = !!t && t.texture.type === THREE.HalfFloatType, k = m.userData.k, w = h ? 1 : 0.34 / k[0]; m.blending = h ? THREE.CustomBlending : THREE.AdditiveBlending; m.premultipliedAlpha = h; m.color.setRGB(k[0] * w, k[1] * w, k[2] * w, THREE.LinearSRGBColorSpace); }
  /* projecteurs : à chaque genre de lieu les siens (Track.lieu.mats, 02b-lieux.js). Avant : la même poutre noire de 18 m tous les 80 m,
     sans lampe le jour, sur presque tous les circuits.
       'stade' : pylône à deux jambes et rampe de lampes, tous les ~160 m · 'rue' : lampadaire à crosse, tous les ~40 m
       'mobile' : tour d'éclairage sur remorque, sortie seulement pour une course de nuit
     Forme de face vers +z (la piste), pied à y = 0 ; [ce qui se voit le jour, ce qui brille la nuit] */
  const box = (B, x, y, z, w, h, d, col) => B.addGeo(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeTranslation(x, y, z), () => col, 0);
  function mat(genre) {
    const B = new GeoBuilder(), L = new GeoBuilder(), z0 = GeoBuilder.zone, ACIER = rgb(0x8b929c), GRIS = rgb(0x5d646f), VERRE = rgb(0xc9ced6), HOT = rgb(0xffffff); GeoBuilder.zone = null;
    const lampe = (x, y, z, w, h) => { box(B, x, y, z, w, h, 0.35, GRIS); box(B, x, y, z + 0.18, w * 0.86, h * 0.8, 0.04, VERRE); box(L, x, y, z + 0.21, w * 0.9, h * 0.86, 0.04, HOT); };
    if (genre === 'stade') {
      for (const e of [-1, 1]) box(B, e * 1.5, 8.5, 0, 0.34, 21, 0.34, ACIER); for (const y of [4, 8, 12, 16]) box(B, 0, y, 0, 3, 0.16, 0.16, ACIER);
      for (const y of [17.8, 19.3]) { box(B, 0, y - 0.62, 0, 5.8, 0.14, 0.7, GRIS); for (let q = 0; q < 4; q++) lampe(-2.1 + q * 1.4, y, 0.3, 1.1, 0.95); }
    } else if (genre === 'rue') {
      box(B, 0, 0.3, 0, 0.42, 2.6, 0.42, GRIS); box(B, 0, 4.6, 0, 0.18, 9.4, 0.18, GRIS); box(B, 0, 9.25, 1.2, 0.13, 0.13, 2.5, GRIS); box(B, 0, 9.2, 2.6, 0.46, 0.16, 1.1, GRIS); box(L, 0, 9.1, 2.6, 0.4, 0.06, 1, HOT);
    } else {
      const J = rgb(0xe0a526); box(B, 0, 0.75, 0, 1.5, 0.95, 2.5, J); box(B, 0, 0.3, 0, 1.8, 0.5, 0.6, rgb(0x1c1f25)); for (const e of [-1, 1]) box(B, 0, 0.1, e * 1.5, 2.6, 0.16, 0.16, GRIS);
      box(B, 0, 3.2, 0, 0.3, 4.4, 0.3, ACIER); box(B, 0, 6.6, 0, 0.18, 4.4, 0.18, ACIER); box(B, 0, 8.7, 0, 2.6, 0.12, 0.12, GRIS); for (const x of [-0.95, -0.32, 0.32, 0.95]) lampe(x, 9.1, 0.1, 0.54, 0.6);
    }
    GeoBuilder.zone = z0; return [B.build(), L.build()];
  }
  /* Chaque mât est posé sur le vrai sol (relief, vallée) et la tache épouse la route : pente, virages relevés (avant : hauteur fixe,
     mâts enterrés ou en l'air, taches coupées net sous la route) */
  function attach(parent) {
    const T = Track, genre = T.lieu.mats || 'mobile', RUE = genre === 'rue', n = Math.max(8, Math.round(T.total / (RUE ? 40 : 80))), ds = T.total / n, f = {}, SA = Salles.on(), gnd = !SA && typeof groundAt === 'function' ? groundAt : () => 0;
    const nM = genre === 'stade' ? Math.max(4, Math.round(n / 2)) : n, dm = T.total / nM, [gM, gL] = mat(genre);
    const poles = new THREE.InstancedMesh(gM, new THREE.MeshLambertMaterial({ vertexColors: true }), nM), heads = new THREE.InstancedMesh(gL, new THREE.MeshBasicMaterial({ color: RUE ? 0xffe0a8 : 0xfff3c8 }), nM);
    for (let i = 0; i < nM; i++) {
      T.frame(i * dm, f); const lo = Math.min(T.wallLat, Barriers.outer(i * dm)) - (RUE ? 1.2 : 3), px = f.x + f.lx * lo, pz = f.z + f.lz * lo, tun = SA ? Salles.abri(i * dm) : typeof trackTunnel === 'function' && trackTunnel(i * dm);                    // derrière le mur extérieur
      if (tun || (T.bridgeZone && T.bridgeZone(px, pz, 12))) m4.makeScale(0, 0, 0);          // tunnel, pont : pas de mât au milieu de la route du dessous ni à travers le tablier
      else m4.compose(v3.set(px, gnd(px, pz), pz), q.setFromAxisAngle(Y, Math.atan2(f.lx, f.lz)), s3.set(1, 1, 1));
      poles.setMatrixAt(i, m4); heads.setMatrixAt(i, m4);
    }
    // taches : une bande qui suit la piste (21 × 11 points par tache, 13 × 7 en ville où elles sont deux fois plus serrées), à 6 cm au-dessus de la surface réelle
    const R = RUE ? 12 : 20, C = RUE ? 8 : 14, HW = T.HW, BORD = HW + 20, RAD = RUE ? 28 : 35, pos = [], uv = [], cl = [], idx = [];
    for (let i = 0; i < n; i++) {
      const sc = i * ds, b = pos.length / 3; if (SA && Salles.abri(sc)) continue;          // sous le toit d'une salle ouverte, ses lampes suffisent
      for (let r = 0; r <= R; r++) {
        const s = sc + (r / R - 0.5) * RAD * 2; T.frame(s, f); const el = T.elevAt ? T.elevAt(s) : 0, la = Math.max(-BORD, Barriers.outer(s) + 0.2), lb = Math.min(BORD, Barriers.inner(s) - 0.2);          // d'une barrière à l'autre, et un bord fondu si elles sont loin
        for (let c = 0; c <= C; c++) { const lat = la + (lb - la) * c / C; pos.push(f.x + f.lx * lat, T.heightAt(f.bank || 0, lat) + el + 0.06, f.z + f.lz * lat); uv.push(0.5 + (s - sc) / (RAD * 2), 0.5 + (lat - 2) / (RAD * 2)); const k = clamp((BORD - Math.abs(lat)) / 9, 0, 1); cl.push(k, k, k); }
      }
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const a = b + r * (C + 1) + c, d = a + C + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); }
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); pg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); pg.setIndex(idx); pg.computeBoundingSphere();
    const pools = new THREE.Mesh(pg, eclaire(glowTex(128, 128, 'disc'), RUE ? [5.6, 4.7, 3.3] : [7.6, 7.1, 6], { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    pools.onBeforeRender = regle;
    poles.frustumCulled = heads.frustumCulled = false;
    poles.userData.noLift = heads.userData.noLift = pools.userData.noLift = true;          // déjà à la bonne hauteur (le décor soulevé ne les touche plus)
    lampPools = pools; pools.visible = !lite;
    lampGroup = new THREE.Group(); lampGroup.add(heads, pools); lampGroup.visible = on; parent.add(poles, lampGroup); mats = poles; poles.visible = on || Track.lieu.mats;       // les mâts restent visibles le jour là où ils sont permanents (02b-lieux.js) ; au pré, au kartodrome ou en forêt, on ne les installe que pour la nuit
  }
  /* phares : un faisceau au sol par voiture (un seul objet instancié) + un vrai projecteur sur la voiture du joueur */
  function init(scene, count) {
    nCones = count;
    cones = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), eclaire(glowTex(64, 128, 'beam'), [2.6, 2.5, 2.2]), count);
    halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(64, 64, 'disc'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), count * 2);
    halos.frustumCulled = false; halos.visible = false; halos.count = 0; scene.add(halos);
    for (let i = 0; i < 5; i++) { const s = new THREE.SpotLight(0xfff2d0, 1.5 * LUX * 0.6, 120, 0.45, 0.7, 0); s.visible = false; s.target = new THREE.Object3D(); scene.add(s, s.target); pool.push(s); }      // Hyper : phares des adversaires proches
    cones.onBeforeRender = regle; cones.frustumCulled = false; cones.visible = false; cones.count = 0; scene.add(cones);
    spot = new THREE.SpotLight(0xfff2d0, 1.5 * LUX * 0.75, 170, 0.5, 0.7, 0); spot.visible = false; spotTarget = new THREE.Object3D(); spot.target = spotTarget; scene.add(spot); scene.add(spotTarget);
  }
  function apply(night) {
    on = !!night;
    if (lampGroup) lampGroup.visible = on; if (mats) mats.visible = on || Track.lieu.mats;
    if (cones) cones.visible = on && !lite; if (halos) halos.visible = on && Game.profile && Gfx.level(Game.profile.opt) >= 3;
    const lv = Game.profile ? Gfx.level(Game.profile.opt) : 4, nPool = !on ? 0 : lv >= 7 ? 5 : lv >= 6 ? 3 : lv >= 5 ? 2 : 0;          // finitions : Très haut (5) a 2 phares qui éclairent, Hyper 3, Hyper Max 5
    if (spot) spot.visible = on && lv >= 3;      // Moyen et plus : vrai projecteur sur ta voiture
    pool.forEach((s, i) => { s.visible = i < nPool; });          // nombre fixe pendant la course (pas de recompilation des shaders)
  }
  function update(cars, player) {
    if (!on || !cones) return;
    if (Podium.scene) { cones.count = 0; if (halos) halos.count = 0; Podium.lamps([spot].concat(pool).filter((s) => s && s.visible)); return; }          // scène d'arrivée : les phares l'éclairent
    let k = 0;
    if (!lite) for (const c of cars) {
      if (c.gone || k >= nCones || !LAMPS[c.kind || 'stock']) continue;
      const sn = Math.sin(c.th), cs = Math.cos(c.th), h = c.pj.s, px = c.x + sn * 16.5, pz = c.z + cs * 16.5;
      // le faisceau épouse la route : pente (entre 4 et 29 m devant) et dévers (à 4 m de chaque côté) ; avant, il restait à plat et rentrait dans la montée
      const pitch = Math.atan2(surfY(c.x + sn * 29, c.z + cs * 29, h) - surfY(c.x + sn * 4, c.z + cs * 4, h), 25), roll = Math.atan2(surfY(px + cs * 4, pz - sn * 4, h) - surfY(px - cs * 4, pz + sn * 4, h), 8);
      q.setFromEuler(E.set(-pitch, c.th, roll, 'YXZ')); q.multiply(QX);          // partie vive du faisceau contre la voiture, qui s'élargit et s'efface au loin
      v3.set(px, surfY(px, pz, h) + 0.16, pz); s3.set(12, 28, 1); m4.compose(v3, q, s3); cones.setColorAt(k, CL.set(c.lampCol || 0xffffff)); cones.setMatrixAt(k++, m4);
    }
    cones.count = k; cones.instanceMatrix.needsUpdate = true; if (cones.instanceColor) cones.instanceColor.needsUpdate = true;
    if (halos && halos.visible) {          // halos sur les feux avant
      let h = 0; const L = new THREE.Matrix4(), cam = Game.camera;
      for (const c of cars) { const P = lampAt(c); if (!P || c.gone || !c.group.visible || h > 2 * nCones - 2) continue; c.pivot.updateMatrixWorld();
        const sz = c === player ? 0.9 : 1.1; for (const sx of [-1, 1]) { L.makeTranslation(sx * P[0], P[1], P[2] + 0.04); m4.multiplyMatrices(c.pivot.matrixWorld, L); m4.scale(s3.set(sz, sz, 1)); halos.setMatrixAt(h, m4); halos.setColorAt(h, CL.set(c.lampCol || 0xfff4d6)); h++; } }
      halos.count = h; halos.instanceMatrix.needsUpdate = true; if (halos.instanceColor) halos.instanceColor.needsUpdate = true; void cam;
    }
    const act = pool.filter((s) => s.visible);
    if (act.length) {          // les adversaires les plus proches de ta voiture ont un vrai projecteur
      const near = cars.filter((c) => c !== player && !c.gone && LAMPS[c.kind || 'stock']).map((c) => [c, (c.x - player.x) ** 2 + (c.z - player.z) ** 2]).sort((a, b) => a[1] - b[1]);
      act.forEach((s, i) => { const c = near[i] && near[i][0]; if (!c) { s.intensity = 0; return; } s.intensity = 1.5 * LUX * 0.6; const sn = Math.sin(c.th), cs = Math.cos(c.th); s.position.set(c.x + sn * 1.5, c.y + 2.0, c.z + cs * 1.5); s.target.position.set(c.x + sn * 36, surfY(c.x + sn * 36, c.z + cs * 36, c.pj.s), c.z + cs * 36); s.target.updateMatrixWorld(); });
    }
    if (spot && spot.visible) {
      const sn = Math.sin(player.th), cs = Math.cos(player.th);
      spot.color.setHex(player.lampCol || 0xfff2d0);          // couleur des phares choisie dans la personnalisation
      spot.position.set(player.x + sn * 1.5, player.y + 2.2, player.z + cs * 1.5); spotTarget.position.set(player.x + sn * 40, surfY(player.x + sn * 40, player.z + cs * 40, player.pj.s), player.z + cs * 40); spotTarget.updateMatrixWorld();          // vise la route, même en pente
    }
    Grille.eclaire(spot, act);          // présentation de nuit : les mêmes projecteurs éclairent ce que la caméra regarde (15zzha-grille.js)
  }
  /* Ultra bas (15zzq-ultrabas.js) : ni taches de lumière sur la piste ni faisceaux des phares (des surfaces additives qui se superposent) ;
     une lumière constante les remplace. Les mâts et leurs lampes restent */
  function setLite(u) {
    u = !!u; if (u === lite) return; lite = u;
    if (lampPools) lampPools.visible = !u;
    if (cones) { cones.visible = on && !u; if (u) cones.count = 0; }
  }
  return { attach, init, apply, update, setLite, get on() { return on; }, get lite() { return lite; } };
})();

/* pluie : traînées verticales qui défilent dans une boîte autour de la caméra (vertex shader : aucune mise à jour par image côté CPU) */
const Rain = (() => {
  let mesh = null, mat = null, t = 0;
  function init(scene) {
    const N = 900, pos = new Float32Array(N * 2 * 3), tip = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const a = hash2(i, 1), b = hash2(i, 2), c = hash2(i, 3); for (let k = 0; k < 2; k++) { const o = (i * 2 + k) * 3; pos[o] = a; pos[o + 1] = b; pos[o + 2] = c; tip[i * 2 + k] = k; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
    mat = new THREE.ShaderMaterial({
      uniforms: { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uAlpha: { value: 0 }, uBox: { value: new THREE.Vector3(70, 40, 70) } },
      vertexShader: 'attribute float tip; uniform vec3 uCam; uniform float uTime; uniform vec3 uBox; varying float vA;\nvoid main(){ vec3 p = uCam + (fract(position + vec3(0.0, -uTime * 0.85, 0.0)) - 0.5) * uBox; p.y += tip * 1.6; p.x += tip * 0.25; vA = 1.0 - tip * 0.6; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'uniform float uAlpha; varying float vA; void main(){ gl_FragColor = vec4(0.78, 0.86, 1.0, uAlpha * vA * 0.55); }',
      transparent: true, depthWrite: false
    });
    mesh = new THREE.LineSegments(g, mat); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  }
  function update(camera, rain, dt) {
    if (!mesh) return; t += dt; mesh.visible = rain > 0.03;
    if (!mesh.visible) return;
    mat.uniforms.uTime.value = t; mat.uniforms.uAlpha.value = Math.min(1, rain * 1.4); mat.uniforms.uCam.value.copy(camera.position);
  }
  return { init, update };
})();
