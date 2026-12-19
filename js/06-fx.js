'use strict';
/* =====================================================================
   5b. EFFETS : débris et étincelles (un seul objet instancié), fumée et flammes (un seul nuage de points)
   ===================================================================== */
const FX = (() => {
  const ND = 220, NS = 100, N = ND + NS;              // débris puis étincelles dans la même réserve circulaire
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  mesh.frustumCulled = false;
  const col = new THREE.Color(), q = new THREE.Quaternion(), eul = new THREE.Euler(), vP = new THREE.Vector3(), vS = new THREE.Vector3(), mat = new THREE.Matrix4();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const P = [];
  for (let i = 0; i < N; i++) { P.push({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, sx: 1, sy: 1, sz: 1, rest: false, spark: i >= ND }); mesh.setMatrixAt(i, ZERO); mesh.setColorAt(i, col.setRGB(1, 1, 1)); }
  let di = 0, si = ND;
  const HOLD_MAX = 150;          // au plus 2 min 30 sur la piste, si personne ne vient (course en drapeau vert sans incident)
  const _fp = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
  const rnd = Math.random;
  let drnd = rnd;          // lot 7 : les débris restent sur la piste et décident des drapeaux : leur hasard suit la graine de la course (seed)

  function put(p, x, y, z, vx, vy, vz, sx, sy, sz, life, rgbc, idx) {
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.sx = sx; p.sy = sy; p.sz = sz; p.life = life; p.max = life; p.rest = false; p.hold = false; p.holdT = 0; p.zone = null; p.push = 0;
    p.rx = rnd() * 6; p.ry = rnd() * 6; p.rz = rnd() * 6; p.wx = (rnd() - 0.5) * 18; p.wy = (rnd() - 0.5) * 18; p.wz = (rnd() - 0.5) * 18;
    mesh.setColorAt(idx, col.setRGB(rgbc[0], rgbc[1], rgbc[2], THREE.SRGBColorSpace));
    mesh.instanceColor.needsUpdate = true;
  }
  /* n morceaux de carrosserie autour de (x,y,z), lancés dans la direction (dx,dz) à ~speed m/s ; big : une pièce lourde (roue, capot) */
  function debris(x, y, z, vx, vz, dx, dz, speed, n, palette, big, vis) {          // vis : morceaux en plus pour l'image seulement (niveau Hyper Max), jamais laissés sur la piste
    const rnd = vis ? Math.random : drnd;
    for (let k = 0; k < n; k++) {
      let t = 0; while (P[di].hold && t++ < ND) di = (di + 1) % ND;          // audit 7 : un débris qui attend les commissaires n'est pas recyclé
      const p = P[di], idx = di; di = (di + 1) % ND;
      const sz = (big && k === 0) ? 0.55 : 0.12 + rnd() * 0.32, c = (big && k === 0) ? [0.06, 0.06, 0.07] : palette[(rnd() * palette.length) | 0];
      const sp = speed * (0.4 + rnd() * 0.8);
      put(p, x + (rnd() - 0.5) * 0.8, y + 0.5 + rnd() * 0.5, z + (rnd() - 0.5) * 0.8, vx * 0.7 + dx * sp + (rnd() - 0.5) * 6, 3 + rnd() * 8, vz * 0.7 + dz * sp + (rnd() - 0.5) * 6,
          sz, sz * (0.3 + rnd() * 0.7), sz * (0.5 + rnd() * 0.8), 14 + rnd() * 10, c, idx); p.vis = !!vis;
    }
  }
  function sparks(x, y, z, vx, vz, n) {
    for (let k = 0; k < n; k++) {
      const p = P[si], idx = si; si = si + 1 >= N ? ND : si + 1;
      put(p, x, y + 0.2, z, vx * 0.6 + (rnd() - 0.5) * 10, 1 + rnd() * 5, vz * 0.6 + (rnd() - 0.5) * 10, 0.07, 0.07, 0.16, 0.3 + rnd() * 0.35, [1, 0.65 + rnd() * 0.3, 0.2], idx);
    }
  }
  function updPiece(p, i, dt) {
    if (p.life <= 0) return;
    if (p.hold) { p.holdT += dt; if (p.holdT > HOLD_MAX || !FXS.keep) { p.hold = false; p.life = Math.min(p.life, 6 + rnd() * 4); } }          // personne n'est venu (ou fin de course) : il finit par disparaître
    if (p.push) {          // poussé par le balai vers le bord de la piste
      const k = Math.min(1, dt * 1.6); p.x += p.pvx * k; p.z += p.pvz * k; p.pvx -= p.pvx * k; p.pvz -= p.pvz * k; p.ry += dt * 2;
      Track.project(p.x, p.z, _fp); p.lat = _fp.lat; p.s = _fp.s; p.y = Track.heightAt(_fp.bank, _fp.lat) + Track.elevAt(_fp.s) + p.sy * 0.5;
      if (p.pvx * p.pvx + p.pvz * p.pvz < 0.01) p.push = 0;
    }
    if (!p.hold) p.life -= dt;
    if (p.life <= 0) { mesh.setMatrixAt(i, ZERO); return; }
    if (!p.rest) {
      p.vy -= (p.spark ? 12 : 22) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
      if (!p.spark) {
        Track.project(p.x, p.z, _fp);
        const gy = Track.heightAt(_fp.bank, _fp.lat) + Track.elevAt(_fp.s) + p.sy * 0.5;
        const wl = Barriers.outer(_fp.s); if (_fp.lat < wl) { const d = wl - _fp.lat; p.x += _fp.lx * d; p.z += _fp.lz * d; const vn = p.vx * _fp.lx + p.vz * _fp.lz; if (vn < 0) { p.vx -= 1.4 * vn * _fp.lx; p.vz -= 1.4 * vn * _fp.lz; } }
        if (p.y < gy) {
          p.y = gy;
          if (p.vy < -1.5) { p.vy *= -0.35; p.vx *= 0.72; p.vz *= 0.72; p.wx *= 0.6; p.wy *= 0.6; p.wz *= 0.6; }
          else { p.vy = 0; const f = Math.exp(-3.5 * dt); p.vx *= f; p.vz *= f; p.wx *= f; p.wy *= f; p.wz *= f; if (p.vx * p.vx + p.vz * p.vz < 0.2) { p.rest = true; p.s = _fp.s; p.lat = _fp.lat; if (FXS.keep && !p.vis && Math.abs(_fp.lat) < Track.HW + 0.3) { p.hold = true; p.holdT = 0; } } }
        }
      }
    }
    const fade = p.life < 1.5 ? p.life / 1.5 : 1;
    eul.set(p.rx, p.ry, p.rz); q.setFromEuler(eul); vP.set(p.x, p.y, p.z); vS.set(p.sx * fade, p.sy * fade, p.sz * fade);
    mat.compose(vP, q, vS); mesh.setMatrixAt(i, mat);
  }

  /* ---- fumée / flammes : points à taille et opacité propres, fondus selon l'âge ---- */
  const NSM = 700;
  const spos = new Float32Array(NSM * 3), scol = new Float32Array(NSM * 4), ssize = new Float32Array(NSM);
  const SM = [];
  for (let i = 0; i < NSM; i++) SM.push({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, s0: 1, grow: 1, a0: 1, r: 1, g: 1, b: 1 });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(spos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(scol, 4)); geo.setAttribute('size', new THREE.BufferAttribute(ssize, 1));
  const smat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uScale: { value: 500 } },
    vertexShader: 'attribute float size; attribute vec4 color; varying vec4 vC; uniform float uScale; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(size * uScale / max(-mv.z, 0.5), 200.0); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vC.rgb, vC.a * (1.0 - r * r)); }'
  });
  const points = new THREE.Points(geo, smat); points.frustumCulled = false;
  let mi = 0;
  function smoke(x, y, z, vx, vy, vz, size, life, r, g, b, a) {
    const k = mi, s = SM[k]; mi = (mi + 1) % NSM;
    spos[k * 3] = x; spos[k * 3 + 1] = y; spos[k * 3 + 2] = z;
    s.life = life; s.max = life; s.vx = vx; s.vy = vy; s.vz = vz; s.s0 = size; s.grow = size * 2.2 / life; s.a0 = a; s.r = r; s.g = g; s.b = b;
  }
  function updSmoke(dt) {
    const drag = Math.exp(-1.1 * dt);
    for (let k = 0; k < NSM; k++) {
      const s = SM[k];
      if (s.life <= 0) { ssize[k] = 0; scol[k * 4 + 3] = 0; continue; }
      s.life -= dt; const age = 1 - Math.max(s.life, 0) / s.max;
      spos[k * 3] += s.vx * dt; spos[k * 3 + 1] += s.vy * dt; spos[k * 3 + 2] += s.vz * dt;
      s.vx *= drag; s.vz *= drag; s.vy = s.vy * drag + 1.6 * dt;
      ssize[k] = s.s0 + s.grow * age * s.max;
      scol[k * 4] = s.r; scol[k * 4 + 1] = s.g; scol[k * 4 + 2] = s.b;
      scol[k * 4 + 3] = s.a0 * Math.min(age * 8, 1) * Math.pow(1 - age, 1.3);
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.size.needsUpdate = true;
  }

  function update(dt, camera, pxHeight) {
    for (let i = 0; i < N; i++) updPiece(P[i], i, dt);
    mesh.instanceMatrix.needsUpdate = true;
    updSmoke(dt);
    smat.uniforms.uScale.value = pxHeight / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
  function clear() { for (let i = 0; i < N; i++) { P[i].life = 0; P[i].hold = false; P[i].push = 0; mesh.setMatrixAt(i, ZERO); } for (const s of SM) s.life = 0; mesh.instanceMatrix.needsUpdate = true; }
  function add(scene) { scene.add(mesh); scene.add(points); }
  /* audit 7 : débris restés sur la piste (pour les commissaires, 15z-incidents.js) et coup de balai vers le bord le plus proche */
  function litter() { const out = []; for (let i = 0; i < ND; i++) { const p = P[i]; if (p.life > 0 && p.hold) out.push(p); } return out; }
  function sweep(x, z, r, dt) {
    let left = 0;
    for (let i = 0; i < ND; i++) {
      const p = P[i]; if (p.life <= 0 || !p.hold || (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) > r * r) continue;
      Track.frame(p.s, _fp); const side = p.lat >= 0 ? 1 : -1, inW = (Track.innerAt ? Track.innerAt(p.s) : Track.infLat) - 0.6, edge = side > 0 ? Math.min(inW, Track.HW + 1.6 + rnd() * 1.2) : Math.max(Track.wallLat + 0.5, -(Track.HW + 1.2 + rnd() * 0.6)), d = edge - p.lat;
      if (Math.abs(d) < 0.15 || (side > 0 ? p.lat > Track.HW + 1.2 : p.lat < -(Track.HW + 0.9))) { p.hold = false; p.life = 30 + rnd() * 20; continue; }          // au bord : il y reste un moment
      left++; if (p.push) continue;
      const step = Math.sign(d) * Math.min(Math.abs(d), 0.8 + rnd() * 0.6);          // un coup de balai : 0,8 à 1,4 m vers le bord
      p.pvx = _fp.lx * step; p.pvz = _fp.lz * step; p.push = 1; p.zone = p.zone || -2;
    }
    return left;
  }
  /* flashback (15zzl-flashback.js) : seuls les débris vivants sont copiés (avec leur couleur) ; au retour, le reste s'éteint */
  function fbSnap() {
    const L = [], ca = mesh.instanceColor ? mesh.instanceColor.array : null;
    for (let i = 0; i < ND; i++) { const p = P[i]; if (p.life > 0) L.push(i, Object.assign({}, p), ca ? [ca[i * 3], ca[i * 3 + 1], ca[i * 3 + 2]] : null); }
    return { di, L };
  }
  function fbLoad(s) {
    for (let i = 0; i < N; i++) { const p = P[i]; p.life = 0; p.hold = false; p.push = 0; p.zone = null; mesh.setMatrixAt(i, ZERO); }
    const ca = mesh.instanceColor ? mesh.instanceColor.array : null;
    for (let j = 0; j < s.L.length; j += 3) { const i = s.L[j], c = s.L[j + 2]; Object.assign(P[i], s.L[j + 1]); if (ca && c) { ca[i * 3] = c[0]; ca[i * 3 + 1] = c[1]; ca[i * 3 + 2] = c[2]; } updPiece(P[i], i, 0); }
    di = s.di | 0; si = ND; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  const FXS = { add, update, clear, debris, sparks, smoke, litter, sweep, keep: false, seed(s) { drnd = s ? mulberry32(s) : rnd; }, rand() { return drnd(); }, fbSnap, fbLoad, piece: (i) => P[i] };
  return FXS;
})();

