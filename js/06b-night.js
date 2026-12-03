'use strict';
/* =====================================================================
   NUIT (projecteurs le long de la piste, phares) et PLUIE (traînées d'eau devant la caméra)
   Tout est instancié : 3 appels de dessin au plus pour la nuit, 1 pour la pluie.
   ===================================================================== */
const Night = (() => {
  let on = false, lampGroup = null, cones = null, spot = null, spotTarget = null, nCones = 0, halos = null, pool = [];
  /* position des phares (repère de la voiture) selon la silhouette ; les monoplaces et sprint cars n'en ont pas */
  const LAMPS = { stock: [0.6, 0.5, 2.43], truck: [0.62, 0.95, 2.8], mod: [0.35, 0.65, 1.95], vintage: [0.62, 0.6, 2.53], hyper: [0.6, 0.42, 2.47], late: [0.55, 0.4, 2.29], gt: [0.6, 0.45, 2.33], proto: [0.7, 0.55, 2.33], rx: [0.6, 0.72, 2.04], drift: [0.6, 0.55, 2.24], derby: [0.62, 0.72, 2.55], legends: [0.45, 0.85, 1.76], monster: [0.7, 2.25, 2.36] };
  const CL = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), E = new THREE.Euler();
  const glowTex = (w, h, shape) => {                         // texture de lumière : disque doux (projecteur) ou faisceau (phares)
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if (shape === 'disc') { const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,236,190,1)'); r.addColorStop(0.45, 'rgba(255,226,160,.4)'); r.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
    else { const r = g.createLinearGradient(0, h, 0, 0); r.addColorStop(0, 'rgba(255,248,220,.95)'); r.addColorStop(0.5, 'rgba(255,240,200,.35)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(w * 0.42, h); g.lineTo(w * 0.58, h); g.lineTo(w * 0.97, 0); g.lineTo(w * 0.03, 0); g.closePath(); g.fill(); }
    const t = srgbTex(new THREE.CanvasTexture(c)); return t;
  };
  /* projecteurs : un mât tous les ~80 m à l'extérieur, une tache de lumière sur la piste ; ajouté au décor du circuit (jeté avec lui) */
  function attach(parent) {
    const T = Track, n = Math.max(8, Math.round(T.total / 80)), ds = T.total / n, f = {};
    const poles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 16, 0.4), new THREE.MeshLambertMaterial({ color: 0x2b3245 }), n);
    const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.7, 1.3), new THREE.MeshBasicMaterial({ color: 0xfff3c8 }), n);
    const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(128, 128, 'disc'), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), n);
    for (let i = 0; i < n; i++) {
      T.frame(i * ds, f); const lo = T.wallLat - 3;                    // derrière le mur extérieur
      m4.makeTranslation(f.x + f.lx * lo, 8, f.z + f.lz * lo); poles.setMatrixAt(i, m4);
      m4.makeTranslation(f.x + f.lx * (lo + 2.5), 16.2, f.z + f.lz * (lo + 2.5)); heads.setMatrixAt(i, m4);
      q.setFromEuler(E.set(-Math.PI / 2, 0, 0)); s3.set(70, 70, 1); v3.set(f.x + f.lx * 2, 0.13, f.z + f.lz * 2); m4.compose(v3, q, s3); pools.setMatrixAt(i, m4);
    }
    poles.frustumCulled = heads.frustumCulled = pools.frustumCulled = false;
    lampGroup = new THREE.Group(); lampGroup.add(heads, pools); lampGroup.visible = on; parent.add(poles, lampGroup);       // les mâts restent visibles le jour
  }
  /* phares : un faisceau au sol par voiture (un seul objet instancié) + un vrai projecteur sur la voiture du joueur */
  function init(scene, count) {
    nCones = count;
    cones = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(64, 128, 'beam'), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), count);
    halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(64, 64, 'disc'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), count * 2);
    halos.frustumCulled = false; halos.visible = false; halos.count = 0; scene.add(halos);
    for (let i = 0; i < 5; i++) { const s = new THREE.SpotLight(0xfff2d0, 1.5 * LUX * 0.6, 120, 0.45, 0.7, 0); s.visible = false; s.target = new THREE.Object3D(); scene.add(s, s.target); pool.push(s); }      // Hyper : phares des adversaires proches
    cones.frustumCulled = false; cones.visible = false; cones.count = 0; scene.add(cones);
    spot = new THREE.SpotLight(0xfff2d0, 1.5 * LUX * 0.75, 170, 0.5, 0.7, 0); spot.visible = false; spotTarget = new THREE.Object3D(); spot.target = spotTarget; scene.add(spot); scene.add(spotTarget);
  }
  function apply(night) {
    on = !!night;
    if (lampGroup) lampGroup.visible = on;
    if (cones) cones.visible = on; if (halos) halos.visible = on && Game.profile && Gfx.level(Game.profile.opt) >= 3;
    const lv = Game.profile ? Gfx.level(Game.profile.opt) : 4, nPool = !on ? 0 : lv >= 6 ? 5 : lv >= 5 ? 3 : 0;
    if (spot) spot.visible = on && lv >= 3;      // Moyen et plus : vrai projecteur sur ta voiture
    pool.forEach((s, i) => { s.visible = i < nPool; });          // nombre fixe pendant la course (pas de recompilation des shaders)
  }
  function update(cars, player) {
    if (!on || !cones) return;
    let k = 0;
    for (const c of cars) {
      if (c.gone || k >= nCones || !LAMPS[c.kind || 'stock']) continue;
      const sn = Math.sin(c.th), cs = Math.cos(c.th);
      q.setFromEuler(E.set(Math.PI / 2, 0, 0)); const qy = new THREE.Quaternion().setFromAxisAngle(Y, c.th); qy.multiply(q);          // partie vive du faisceau contre la voiture, qui s'élargit et s'efface au loin
      v3.set(c.x + sn * 16.5, c.y + 0.16, c.z + cs * 16.5); s3.set(12, 28, 1); m4.compose(v3, qy, s3); cones.setColorAt(k, CL.set(c.lampCol || 0xffffff)); cones.setMatrixAt(k++, m4);
    }
    cones.count = k; cones.instanceMatrix.needsUpdate = true; if (cones.instanceColor) cones.instanceColor.needsUpdate = true;
    if (halos && halos.visible) {          // halos sur les feux avant
      let h = 0; const L = new THREE.Matrix4(), cam = Game.camera;
      for (const c of cars) { const P = LAMPS[c.kind || 'stock']; if (!P || c.gone || !c.group.visible || h > 2 * nCones - 2) continue; c.pivot.updateMatrixWorld();
        const sz = c === player ? 0.9 : 1.1; for (const sx of [-1, 1]) { L.makeTranslation(sx * P[0], P[1], P[2] + 0.04); m4.multiplyMatrices(c.pivot.matrixWorld, L); m4.scale(s3.set(sz, sz, 1)); halos.setMatrixAt(h, m4); halos.setColorAt(h, CL.set(c.lampCol || 0xfff4d6)); h++; } }
      halos.count = h; halos.instanceMatrix.needsUpdate = true; if (halos.instanceColor) halos.instanceColor.needsUpdate = true; void cam;
    }
    const act = pool.filter((s) => s.visible);
    if (act.length) {          // les adversaires les plus proches de ta voiture ont un vrai projecteur
      const near = cars.filter((c) => c !== player && !c.gone && LAMPS[c.kind || 'stock']).map((c) => [c, (c.x - player.x) ** 2 + (c.z - player.z) ** 2]).sort((a, b) => a[1] - b[1]);
      act.forEach((s, i) => { const c = near[i] && near[i][0]; if (!c) { s.intensity = 0; return; } s.intensity = 1.5 * LUX * 0.6; const sn = Math.sin(c.th), cs = Math.cos(c.th); s.position.set(c.x + sn * 1.5, c.y + 2.0, c.z + cs * 1.5); s.target.position.set(c.x + sn * 36, c.y, c.z + cs * 36); s.target.updateMatrixWorld(); });
    }
    if (spot && spot.visible) {
      const sn = Math.sin(player.th), cs = Math.cos(player.th);
      spot.color.setHex(player.lampCol || 0xfff2d0);          // couleur des phares choisie dans la personnalisation
      spot.position.set(player.x + sn * 1.5, player.y + 2.2, player.z + cs * 1.5); spotTarget.position.set(player.x + sn * 40, player.y, player.z + cs * 40); spotTarget.updateMatrixWorld();
    }
  }
  return { attach, init, apply, update, get on() { return on; } };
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
