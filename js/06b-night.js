'use strict';
/* =====================================================================
   NUIT (projecteurs le long de la piste, phares) et PLUIE (traînées d'eau devant la caméra)
   Tout est instancié : 3 appels de dessin au plus pour la nuit, 1 pour la pluie.
   ===================================================================== */
const Night = (() => {
  let on = false, lampGroup = null, cones = null, spot = null, spotTarget = null, nCones = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), E = new THREE.Euler();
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
    cones = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(64, 128, 'beam'), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), count);
    cones.frustumCulled = false; cones.visible = false; cones.count = 0; scene.add(cones);
    spot = new THREE.SpotLight(0xfff2d0, 1.5 * LUX * 0.75, 170, 0.5, 0.7, 0); spot.visible = false; spotTarget = new THREE.Object3D(); spot.target = spotTarget; scene.add(spot); scene.add(spotTarget);
  }
  function apply(night) {
    on = !!night;
    if (lampGroup) lampGroup.visible = on;
    if (cones) cones.visible = on;
    if (spot) spot.visible = on && Game.profile && Gfx.level(Game.profile.opt) > 1;      // niveau Bas : pas de projecteur dynamique
  }
  function update(cars, player) {
    if (!on || !cones) return;
    let k = 0;
    for (const c of cars) {
      if (c.gone || k >= nCones) continue;
      const sn = Math.sin(c.th), cs = Math.cos(c.th);
      q.setFromEuler(E.set(-Math.PI / 2, 0, 0)); const qy = new THREE.Quaternion().setFromAxisAngle(Y, c.th); qy.multiply(q);
      v3.set(c.x + sn * 16.5, c.y + 0.16, c.z + cs * 16.5); s3.set(12, 28, 1); m4.compose(v3, qy, s3); cones.setMatrixAt(k++, m4);
    }
    cones.count = k; cones.instanceMatrix.needsUpdate = true;
    if (spot && spot.visible) {
      const sn = Math.sin(player.th), cs = Math.cos(player.th);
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
