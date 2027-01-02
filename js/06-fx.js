'use strict';
/* =====================================================================
   5b. EFFETS : débris et étincelles (un seul objet instancié), fumée, poussière, gerbes d'eau, mottes et flammes (un seul nuage de points).
   FX : les réserves de particules, leur mouvement et leur dessin. CarFx (plus bas) : ce que chaque voiture soulève selon le sol
   et la météo (poussière, terre, gravier, neige, fumée de pneus, embruns) et la mise en scène des accidents.
   Coût borné : nombre de particules par niveau graphique, et surface couverte à l'écran surveillée à chaque image (FX.load).
   ===================================================================== */
const FX = (() => {
  const ND = 220, NS = 100, NV = 90, N = ND + NS + NV;              // débris, étincelles, puis éclats (verre, carbone : pour l'image seulement), chacun sa réserve circulaire
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  mesh.frustumCulled = false;
  const col = new THREE.Color(), q = new THREE.Quaternion(), eul = new THREE.Euler(), vP = new THREE.Vector3(), vS = new THREE.Vector3(), mat = new THREE.Matrix4();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const P = [];
  for (let i = 0; i < N; i++) { P.push({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, sx: 1, sy: 1, sz: 1, rest: false, spark: i >= ND && i < ND + NS }); mesh.setMatrixAt(i, ZERO); mesh.setColorAt(i, col.setRGB(1, 1, 1)); }
  let di = 0, si = ND, vi = ND + NS, boxes = 0;          // boxes : cubes vivants (aucun : rien à envoyer à la carte graphique)
  const HOLD_MAX = 150;          // au plus 2 min 30 sur la piste, si personne ne vient (course en drapeau vert sans incident)
  const _fp = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
  const rnd = Math.random;
  let drnd = rnd;          // lot 7 : les débris restent sur la piste et décident des drapeaux : leur hasard suit la graine de la course (seed)

  function put(p, x, y, z, vx, vy, vz, sx, sy, sz, life, rgbc, idx) {
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.sx = sx; p.sy = sy; p.sz = sz; p.life = life; p.max = life; p.rest = false; p.hold = false; p.holdT = 0; p.zone = null; p.push = 0; boxes++;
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
      const p = P[si], idx = si; si = si + 1 >= ND + NS ? ND : si + 1;
      put(p, x, y + 0.2, z, vx * 0.6 + (rnd() - 0.5) * 10, 1 + rnd() * 5, vz * 0.6 + (rnd() - 0.5) * 10, 0.07, 0.07, 0.16, 0.3 + rnd() * 0.35, [1, 0.65 + rnd() * 0.3, 0.2], idx);
    }
  }
  /* éclats de verre et de carbone d'un choc : fins, brefs, jamais laissés sur la piste (ils ne comptent ni pour les drapeaux ni pour les commissaires) */
  function shards(x, y, z, vx, vz, n, palette) {
    for (let k = 0; k < n; k++) {
      const idx = vi, p = P[idx]; vi = vi + 1 >= N ? ND + NS : vi + 1;
      const a = rnd() * 6.283, sp = 2 + rnd() * 9, sz = 0.05 + rnd() * 0.13;
      put(p, x + (rnd() - 0.5) * 0.8, y + 0.3 + rnd() * 0.7, z + (rnd() - 0.5) * 0.8, vx * (0.35 + rnd() * 0.5) + Math.cos(a) * sp, 2.5 + rnd() * 7, vz * (0.35 + rnd() * 0.5) + Math.sin(a) * sp, sz, sz * 0.18, sz * (0.6 + rnd()), 2.6 + rnd() * 1.6, palette[(rnd() * palette.length) | 0], idx);
      p.gy = y + 0.03;
    }
  }
  function updPiece(p, i, dt) {
    if (p.life <= 0) return;
    if (p.hold) { p.holdT += dt; if (p.holdT > HOLD_MAX || !FXS.keep) { p.hold = false; p.life = Math.min(p.life, 6 + rnd() * 4); } }          // personne n'est venu (ou fin de course) : il finit par disparaître
    if (p.push) {          // poussé par le balai vers le bord de la piste
      const k = Math.min(1, dt * 1.6); p.x += p.pvx * k; p.z += p.pvz * k; p.pvx -= p.pvx * k; p.pvz -= p.pvz * k; p.ry += dt * 2;
      Track.project(p.x, p.z, _fp, null, p.y); p.lat = _fp.lat; p.s = _fp.s; p.y = Track.heightAt(_fp.bank, _fp.lat) + Track.elevAt(_fp.s) + p.sy * 0.5;
      if (p.pvx * p.pvx + p.pvz * p.pvz < 0.01) p.push = 0;
    }
    if (!p.hold) p.life -= dt;
    if (p.life <= 0) { mesh.setMatrixAt(i, ZERO); return; }
    boxes++;
    if (!p.rest) {
      p.vy -= (p.spark ? 12 : 22) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
      if (i >= ND + NS) { if (p.y < p.gy) { p.y = p.gy; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; p.wx *= 0.5; p.wy *= 0.5; p.wz *= 0.5; if (Math.abs(p.vy) < 0.4) { p.rest = true; p.rx = p.rz = 0; } } }          // éclat : un sol plat suffit
      else if (!p.spark) {
        Track.project(p.x, p.z, _fp, null, p.y);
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

  /* ---- fumée, poussière, eau, mottes, flammes : points à taille et opacité propres, fondus selon l'âge ----
     genres : 0 fumée (monte) · 1 flamme (n'est pas assombrie la nuit) · 2 poussière (reste au ras du sol, s'étale) · 3 embruns (retombent)
              4 motte, caillou, goutte (petit grain net, lancé et qui retombe) · 5 braise (grain net lumineux) */
  const KIND = { SMOKE: 0, FIRE: 1, DUST: 2, MIST: 3, GRIT: 4, EMBER: 5 };
  const RISE = [1.6, 1.6, 0.35, -0.9, -12, -13], DRAG = [1.1, 1.1, 1.7, 1.5, 0.25, 0.5], GROW = [2.2, 1.3, 2.8, 3, 0, 0], WIND = [0.7, 0.3, 0.8, 0.6, 0, 0];
  const NSM = 2200;
  /* par niveau graphique (1 à 7) : particules vivantes au plus, densité des effets, surface couverte au plus (en écrans), taille d'une particule (part de la hauteur) */
  const CAP = [0, 260, 460, 900, 1400, 1600, 1900, NSM], DENS = [0, 0.35, 0.55, 0.8, 1, 1.1, 1.2, 1.2], COVER = [0, 0.35, 0.6, 1, 1.6, 1.9, 2.2, 2.6], BIG = [0, 0.16, 0.2, 0.26, 0.32, 0.34, 0.36, 0.36];
  const spos = new Float32Array(NSM * 3), scol = new Float32Array(NSM * 4), ssize = new Float32Array(NSM), saux = new Float32Array(NSM * 2);
  const SM = [];
  for (let i = 0; i < NSM; i++) SM.push({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, grow: 1, a0: 1, r: 1, g: 1, b: 1, k: 0, rot: 0, spin: 0, gy: 0 });
  /* bouffées : quatre nuages de bruit (128 × 128, calculés ici, aucune image), tournés au hasard : la fumée a du volume au lieu d'être un disque flou */
  const puffs = (() => {
    const S = 128, H = S / 2, d = new Uint8Array(S * S * 4), h = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
    const vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(h(i, j, s), h(i + 1, j, s), a), lerp(h(i, j + 1, s), h(i + 1, j + 1, s), a), b); };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const f = (x >= H ? 1 : 0) + (y >= H ? 2 : 0), u = ((x % H) + 0.5) / H * 2 - 1, v = ((y % H) + 0.5) / H * 2 - 1, r = Math.hypot(u, v);
      const n = vn(u * 2.2 + 9, v * 2.2 + 9, f) * 0.55 + vn(u * 4.6 + 9, v * 4.6 + 9, f + 4) * 0.3 + vn(u * 9 + 19, v * 9 + 19, f + 8) * 0.15;
      const e = clamp((1 - r) * 1.5 + (n - 0.5) * 1.3 * Math.min(1, r * 1.6), 0, 1) * clamp((1 - r) * 5, 0, 1), o = (y * S + x) * 4;
      d[o] = Math.round(255 * e * e * (3 - 2 * e) * (0.7 + 0.3 * n)); d[o + 1] = Math.round(255 * n); d[o + 3] = 255;
    }
    const t = new THREE.DataTexture(d, S, S); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  })();
  const geo = new THREE.BufferGeometry();
  const ATT = [['position', spos, 3], ['color', scol, 4], ['size', ssize, 1], ['aux', saux, 2]].map(([n, a, k]) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); return b; });
  geo.setDrawRange(0, 1);
  const smat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uScale: { value: 500 }, uMax: { value: 200 }, uLit: { value: new THREE.Vector3(1, 1, 1) }, tPuff: { value: puffs } },
    /* aux : rotation, genre */
    vertexShader: 'attribute float size; attribute vec4 color; attribute vec2 aux; varying vec4 vC; varying vec4 vR; uniform float uScale; uniform float uMax; uniform vec3 uLit;\n' +
      'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(-mv.z, 0.5), k = aux.y;\n' +
      ' bool lum = k > 4.5 || (k > 0.5 && k < 1.5), grain = k > 3.5; vC = vec4(lum ? color.rgb : color.rgb * uLit, color.a);\n' +
      ' vR = vec4(cos(aux.x), sin(aux.x), mod(floor(aux.x * 7.0), 4.0), grain ? 2.0 : lum ? 1.0 : 0.0);\n' +
      ' gl_PointSize = clamp(size * uScale / d, grain ? 1.5 : 1.0, uMax); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec4 vC; varying vec4 vR; uniform sampler2D tPuff;\n' +
      'void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard;\n' +
      ' if (vR.w > 1.5) gl_FragColor = vec4(vC.rgb, vC.a * (1.0 - r * r));\n' +
      ' else { vec2 p = vec2(q.x * vR.x - q.y * vR.y, q.x * vR.y + q.y * vR.x) * 0.485 + 0.5; vec2 t = texture2D(tPuff, (p + vec2(mod(vR.z, 2.0), floor(vR.z * 0.5))) * 0.5).rg;\n' +
      '  float a = vC.a * t.r; if (a < 0.004) discard; float sh = vR.w > 0.5 ? 1.0 : (0.86 - q.y * 0.2) * (0.78 + 0.44 * t.g); gl_FragColor = vec4(vC.rgb * sh, a); }\n' +
      ' #include <colorspace_fragment>\n}'
  });
  const points = new THREE.Points(geo, smat); points.frustumCulled = false;
  let mi = 0, lvl = 4, load = 1, cover = 0, alive = 0;
  function smoke(x, y, z, vx, vy, vz, size, life, r, g, b, a, k) {
    { const q = Fou.bouffee(x, y, z, vx, vy, vz); if (q) [x, y, z, vx, vy, vz] = q; }          // looping, mur, plafond (05sg-circuits-fous.js)
    const s = SM[mi]; mi = (mi + 1) % CAP[lvl]; k = k || 0;
    s.x = x; s.y = y; s.z = z; s.life = life; s.max = life; s.vx = vx; s.vy = vy; s.vz = vz; s.s0 = size; s.grow = size * GROW[k]; s.a0 = a; s.k = k; s.gy = y - 0.35;
    s.r = lin(r); s.g = lin(g); s.b = lin(b); s.rot = rnd() * 6.283; s.spin = k < 4 ? (rnd() - 0.5) * 1.6 : 0;
  }
  function updSmoke(dt, camera, pxH) {
    const wx = Weather.windX || 0, wz = Weather.windZ || 0, D = DRAG.map((d) => Math.exp(-d * dt)), e = camera.matrixWorldInverse.elements, tan = Math.tan(camera.fov * Math.PI / 360), big = BIG[lvl] * pxH, sc = pxH / (2 * tan), tw = tan * (camera.aspect || 1.6);
    let n = 0, area = 0;
    for (let i = 0; i < NSM; i++) {
      const s = SM[i]; if (s.life <= 0) continue;
      s.life -= dt; if (s.life <= 0) continue;
      const k = s.k, age = 1 - s.life / s.max, d = D[k], w = WIND[k], ax = wx * w, az = wz * w;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      s.vx = ax + (s.vx - ax) * d; s.vz = az + (s.vz - az) * d; s.vy = s.vy * d + RISE[k] * dt;
      if (k > 3 && s.y < s.gy) { if (k === 5 && s.vy < -1) { s.y = s.gy; s.vy *= -0.35; } else { s.life = 0; continue; } }          // le grain touche le sol
      s.rot += s.spin * dt;
      /* une bouffée s'efface quand la caméra est dedans (sinon elle couvre tout l'écran : coûteux, et on ne voit plus la route) */
      const z = -(e[2] * s.x + e[6] * s.y + e[10] * s.z + e[14]), size = s.s0 + s.grow * (k > 3 ? 0 : Math.sqrt(Math.max(0, age))), nr = k > 3 ? 1 : clamp((Math.abs(z) - 0.9) / 2.5, 0, 1);
      const al = (k > 3 ? s.a0 * Math.min(1, (1 - age) * 4) : s.a0 * clamp(age * 30, 0, 1) * Math.pow(1 - age, 1.2)) * nr * nr * (3 - 2 * nr);
      if (!(al > 0.003) || !(size > 0)) continue;          // invisible : pas envoyée (derrière la caméra, elle peut se voir dans le rétroviseur ou chez le joueur 2)
      const o = n * 3, c = n * 4; spos[o] = s.x; spos[o + 1] = s.y; spos[o + 2] = s.z; scol[c] = s.r; scol[c + 1] = s.g; scol[c + 2] = s.b; scol[c + 3] = al; ssize[n] = size; saux[n * 2] = s.rot; saux[n * 2 + 1] = k; n++;
      if (k < 4 && z > 1) { const X = e[0] * s.x + e[4] * s.y + e[8] * s.z + e[12]; if (Math.abs(X) < z * tw) { const q = Math.min(size * sc / z, big); area += q * q; } }
    }
    alive = n; geo.setDrawRange(0, Math.max(1, n)); if (!n) ssize[0] = scol[3] = 0;
    for (const a of ATT) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * a.itemSize); a.needsUpdate = true; }          // seules les particules vivantes partent à la carte graphique
    /* surface couverte : au-delà du budget du niveau, on émet moins et les bouffées se resserrent (dix voitures dans la poussière sur un téléphone) */
    cover = area / (pxH * pxH * (camera.aspect || 1.6)); const want = clamp(COVER[lvl] / Math.max(cover, 0.01), 0.3, 1); load += (want - load) * Math.min(1, dt * (want < load ? 8 : 1.5));
    smat.uniforms.uMax.value = Math.min(500, big * Math.sqrt(load));
  }
  /* lumière du moment sur la fumée et la poussière : la nuit et dans les tunnels, elles ne brillent plus toutes seules */
  function light() {
    const G = Game, h = G.hemi, s = G.sun; if (!h || !s) return; const nt = G.look && G.look.nt != null ? G.look.nt : G.look && G.look.night ? 1 : 0, k = clamp((h.intensity + s.intensity * 0.4) / LUX * (1 - 0.35 * nt), 0.12, 1.05), u = smat.uniforms.uLit.value, c = s.color, m = 0.35 * Math.min(1, s.intensity / (0.5 * LUX));
    u.set(k * lerp(1, c.r, m), k * lerp(1, c.g, m), k * lerp(1, c.b, m));
  }

  function update(dt, camera, pxHeight) {
    const had = boxes; boxes = 0; lvl = Gfx.level(Game.profile && Game.profile.opt);
    if (had) { for (let i = 0; i < N; i++) updPiece(P[i], i, dt); mesh.instanceMatrix.needsUpdate = true; }
    mesh.count = boxes || had ? N : 1;          // aucun débris : un seul cube, de taille nulle
    updSmoke(dt, camera, pxHeight); light();
    smat.uniforms.uScale.value = pxHeight / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
  /* une autre vue de la même image (rétroviseur) : la taille des points est en pixels, il faut celle de cette vue-là ; vue() revient à la caméra de course.
     Avant : dans le rétroviseur, flammes et poussière cinq fois trop grosses, le cadre tout brun sur la terre */
  let _us = 0, _um = 0;
  function vue(h, fov) {
    const u = smat.uniforms; if (!h) { u.uScale.value = _us; u.uMax.value = _um; return; }
    _us = u.uScale.value; _um = u.uMax.value; u.uScale.value = h / (2 * Math.tan(fov * Math.PI / 360)); u.uMax.value = h * BIG[lvl];
  }
  function clearSmoke() { for (const s of SM) s.life = 0; load = 1; }
  function clear() { for (let i = 0; i < N; i++) { P[i].life = 0; P[i].hold = false; P[i].push = 0; mesh.setMatrixAt(i, ZERO); } clearSmoke(); boxes = 0; di = 0; si = ND; mesh.instanceMatrix.needsUpdate = true; }
  function add(scene) { scene.add(mesh); scene.add(points); }
  function show(v) { mesh.visible = points.visible = v; }          // scène d'arrivée (15zfa-podium.js) : ni débris ni fumée de la course
  /* audit 7 : débris restés sur la piste (pour les commissaires, 15z-incidents.js) et coup de balai vers le bord le plus proche */
  function litter() { const out = []; for (let i = 0; i < ND; i++) { const p = P[i]; if (p.life > 0 && p.hold) out.push(p); } return out; }
  function sweep(x, z, r, dt) {
    let left = 0;          // drnd : le temps du balayage décide de la fin du drapeau jaune, son hasard suit donc la graine de la course
    for (let i = 0; i < ND; i++) {
      const p = P[i]; if (p.life <= 0 || !p.hold || (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) > r * r) continue;
      Track.frame(p.s, _fp); const side = p.lat >= 0 ? 1 : -1, inW = (Track.innerAt ? Track.innerAt(p.s) : Track.infLat) - 0.6, edge = side > 0 ? Math.min(inW, Track.HW + 1.6 + drnd() * 1.2) : Math.max(Track.wallLat + 0.5, -(Track.HW + 1.2 + drnd() * 0.6)), d = edge - p.lat;
      if (Math.abs(d) < 0.15 || (side > 0 ? p.lat > Track.HW + 1.2 : p.lat < -(Track.HW + 0.9))) { p.hold = false; p.life = 30 + drnd() * 20; continue; }          // au bord : il y reste un moment
      left++; if (p.push) continue;
      const step = Math.sign(d) * Math.min(Math.abs(d), 0.8 + drnd() * 0.6);          // un coup de balai : 0,8 à 1,4 m vers le bord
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
    boxes = 1; clearSmoke();          // la fumée d'avant le retour en arrière n'a plus lieu d'être
    di = s.di | 0; si = ND; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  const FXS = { add, show, update, vue, clear, debris, sparks, smoke, shards, KIND, litter, sweep, keep: false, seed(s) { drnd = s ? mulberry32(s) : rnd; }, rand() { return drnd(); }, fbSnap, fbLoad, piece: (i) => P[i],
    get dens() { return DENS[lvl] * load; }, get level() { return lvl; }, get load() { return load; }, get cover() { return cover; }, get alive() { return alive; } };
  return FXS;
})();


/* =====================================================================
   Ce que chaque voiture soulève (Game.emitSmoke, une fois par image) et la mise en scène des chocs (Game.processImpacts).
   Tout est pour l'image : hasard à part (Math.random), rien ne touche à la course ni aux débris qui décident des drapeaux.
   ===================================================================== */
const CarFx = (() => {
  const rnd = Math.random, K = FX.KIND, mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const ELEC = new Set(['fe']), SMALL = new Set(['kart', 'mower']);
  /* sols : couleur de la poussière et des mottes, quantité de l'une et de l'autre, opacité */
  let key = null, SOIL = null;
  function soils() {
    const d = Track.def; if (key === d) return SOIL; key = d;
    const P = d.pal || {}, g = rgb(P.grass ? P.grass[0] : 0x3aa25b), green = g[1] > g[0] * 1.08 && g[1] > g[2] * 1.08, white = Math.min(g[0], g[1], g[2]) > 0.85, tan = [0.93, 0.79, 0.6];
    const base = rgb(Track.dirt && d.asph ? d.asph[0] : 0x86664a), ice = d.surface === 'ice';
    SOIL = {
      dirt: { c: mix(base, tan, 0.72), m: mix(base, [0.2, 0.12, 0.07], 0.35), dust: 1.3, grit: 1.3, a: 0.6, sz: 1.35 },
      grass: green ? { c: [0.7, 0.62, 0.44], m: mix(g, [0.26, 0.17, 0.09], 0.6), dust: 1.2, grit: 2, a: 0.55, sz: 1.3 } : white ? { c: [0.94, 0.96, 1], m: [0.9, 0.94, 1], dust: 1.3, grit: 1, a: 0.42 } : { c: mix(g, [0.95, 0.85, 0.68], 0.3), m: mix(g, [0.3, 0.24, 0.18], 0.4), dust: 1.3, grit: 0.8, a: 0.38 },
      gravel: { c: [0.9, 0.82, 0.66], m: [0.62, 0.55, 0.43], dust: 2.4, grit: 2.8, a: 0.7, sz: 1.75 },
      snow: { c: [0.93, 0.96, 1], m: [0.95, 0.97, 1], dust: 0.9, grit: 0.7, a: 0.34 }
    };
    if (ice) SOIL.grass = SOIL.snow; return SOIL;
  }
  /* sol sous la voiture : null sur l'asphalte et le béton */
  function soil(c) {
    const S = soils(), f = c.surface | 0; if (f === 3) return S.gravel; if (f === 2) return S.grass;
    if (Track.def.surface === 'ice') return S.snow; return Track.dirtAt(c.pj ? c.pj.s : 0) ? S.dirt : null;
  }
  /* position des roues dans le repère de la voiture (lue une fois par carrosserie) */
  function axles(c) {
    const w = c.wheels, o = c._fxW; if (o && o.w === w) return o;
    const r = { w, rx: 0.86, rz: -1.5, fx: 0.8, fz: 1.4 };
    if (w && w.length >= 4) { let a = 0, b = 0; r.rx = r.fx = r.rz = r.fz = 0; for (const q of w) if (q.z < 0) { a++; r.rx += Math.abs(q.x); r.rz += q.z; } else { b++; r.fx += Math.abs(q.x); r.fz += q.z; } if (a && b) { r.rx /= a; r.rz /= a; r.fx /= b; r.fz /= b; } else { r.rx = 0.86; r.rz = -1.5; r.fx = 0.8; r.fz = 1.4; } }
    return (c._fxW = r);
  }
  /* débit : combien de particules cette image pour n par seconde (le reste est gardé pour l'image suivante) */
  const flow = (c, k, n) => { const v = (c[k] || 0) + n, i = Math.min(12, v | 0); c[k] = v - (v | 0); return i; };
  const at = (c, x, z, sn, cs) => [c.x + sn * z + cs * x, c.z + cs * z - sn * x];

  /* fumée choisie au garage (CUSTOM.SMK, 15q-custom.js) ; -2 : arc-en-ciel */
  const _hsl = new THREE.Color();
  function smokeCol(c) { const q = (CUSTOM.SMK[c.smk] || [])[1]; if (q == null) return null; if (q >= 0) return mix([1, 1, 1], rgb(q), 0.85); _hsl.setHSL(performance.now() / 2600 % 1, 1, 0.6); return [_hsl.r, _hsl.g, _hsl.b]; }
  /* fumée de pneus : épaisse, elle reste sur place, s'étale et monte lentement ; p : force (0 à 1) ; front : roues avant */
  function tyre(c, dt, p, dc, front) {
    const th = c.th, sn = Math.sin(th), cs = Math.cos(th), W = axles(c), sm = SMALL.has(c.kind) ? 0.6 : 1, dn = FX.dens;
    const n = flow(c, front ? '_fxF' : '_fxT', (16 + 60 * p) * dt * dn * (dc > 60 ? 0.55 : 1)), S = 0.62 * sm * (dc > 60 ? 1.35 : 1) * (dn < 0.7 ? 1.25 : 1);
    for (let i = 0; i < n; i++) {
      const sd = rnd() < 0.5 ? 1 : -1, q = at(c, sd * (front ? W.fx : W.rx) + (rnd() - 0.5) * 0.25, (front ? W.fz : W.rz) - rnd() * 0.5, sn, cs), g = 0.86 + rnd() * 0.1, u = rnd() * dt, C = c.smk ? smokeCol(c) : Game.qm && Game.qm.show !== undefined && Game.qm.show ? mix([1, 1, 1], rgb(c.color == null ? 0xffffff : c.color), 0.72) : null;          // Tour des Géants : la fumée prend la couleur du camion
      FX.smoke(q[0] - c.vx * u, c.y + 0.22, q[1] - c.vz * u, c.vx * 0.55 + (rnd() - 0.5) * 1.8, 0.35 + rnd() * 0.8, c.vz * 0.55 + (rnd() - 0.5) * 1.8, S * (C ? 1.5 : 1) * (0.8 + rnd() * 0.5), (C ? 2 : 1.5) + rnd() * 1.3 * (0.5 + p * 0.5), C ? g * C[0] : g, C ? g * C[1] : g, C ? g * C[2] : g + 0.02, 0.36 + 0.26 * p);
    }
  }
  /* poussière, mottes et cailloux arrachés par les roues */
  function ground(c, dt, S, spd, slip, dc, wet) {
    const sn = Math.sin(c.th), cs = Math.cos(c.th), W = axles(c), v = Math.min(1, spd / 45), dn = FX.dens * (dc > 70 ? 0.4 : dc > 35 ? 0.7 : 1), sm = SMALL.has(c.kind) ? 0.6 : 1;
    const nd = flow(c, '_fxD', (5 + 26 * v + Math.min(22, slip * 3)) * S.dust * (1 - 0.9 * wet) * sm * dt * dn), far = dc > 70 ? 1.5 : 1;
    for (let i = 0; i < nd; i++) {
      const sd = rnd() < 0.5 ? 1 : -1, q = at(c, sd * W.rx * (0.6 + rnd() * 0.6), W.rz + 0.1 - rnd() * 0.7, sn, cs), l = 0.92 + rnd() * 0.14, u = rnd() * dt;
      FX.smoke(q[0] - c.vx * u, c.y + 0.25, q[1] - c.vz * u, c.vx * 0.62 + (rnd() - 0.5) * 2.4, 0.6 + rnd() * (1 + 1.4 * v), c.vz * 0.62 + (rnd() - 0.5) * 2.4, (0.6 + 0.35 * v) * (S.sz || 1) * sm * far * (0.8 + rnd() * 0.5), 1.1 + rnd() * 1.1, S.c[0] * l, S.c[1] * l, S.c[2] * l, S.a * (0.75 + 0.25 * v), K.DUST);
    }
    if (dc > 55) return;
    const ng = flow(c, '_fxG', (6 + 26 * v + Math.min(24, slip * 4)) * S.grit * (1 + 0.6 * wet) * sm * dt * dn), dk = 1 - 0.35 * wet;
    for (let i = 0; i < ng; i++) {          // lancés vers l'arrière et vers le haut, moins vite que la voiture
      const sd = rnd() < 0.5 ? 1 : -1, q = at(c, sd * (W.rx + (rnd() - 0.5) * 0.3), W.rz - 0.3, sn, cs), l = (0.75 + rnd() * 0.5) * dk, b = 0.55 + rnd() * 0.4;
      FX.smoke(q[0], c.y + 0.15, q[1], c.vx * b + (rnd() - 0.5) * 3.5, 1.6 + rnd() * (2 + 3.4 * v), c.vz * b + (rnd() - 0.5) * 3.5, 0.06 + rnd() * rnd() * 0.17, 1.4, Math.min(1, S.m[0] * l), Math.min(1, S.m[1] * l), Math.min(1, S.m[2] * l), 0.95, K.GRIT);
    }
  }
  /* piste mouillée : un panache d'eau fine derrière chaque voiture (plus haut avec la vitesse, plus fort derrière les roues nues), des gouttes lancées par les pneus */
  function spray(c, dt, wet, spd, dc) {
    const sn = Math.sin(c.th), cs = Math.cos(c.th), W = axles(c), v = clamp((spd - 9) / 55, 0, 1), w = clamp((wet - 0.1) / 0.6, 0, 1), sm = SMALL.has(c.kind) ? 0.55 : 1, own = c === Game.player ? 0.6 : 1;
    const dn = FX.dens * (dc > 80 ? 0.45 : dc > 40 ? 0.7 : 1), n = flow(c, '_fxS', w * (6 + 40 * v) * sm * own * dt * dn), far = dc > 60 ? 1.4 : 1;
    for (let i = 0; i < n; i++) {
      const sd = rnd() < 0.5 ? 1 : -1, q = at(c, sd * W.rx * (0.35 + rnd() * 0.85), W.rz - 0.5 - rnd(), sn, cs), g = rnd() * 0.06, u = rnd() * dt;
      FX.smoke(q[0] - c.vx * u, c.y + 0.3 + rnd() * 0.3, q[1] - c.vz * u, c.vx * 0.62 + (rnd() - 0.5) * 2.2, 1.1 + (1.4 + 3.2 * rnd()) * v, c.vz * 0.62 + (rnd() - 0.5) * 2.2, (0.5 + 0.5 * v) * sm * far * (0.8 + rnd() * 0.5), 0.8 + rnd() * 0.8, 0.9 + g, 0.93 + g, 0.95 + g * 0.8, (0.18 + 0.22 * v) * (0.5 + 0.5 * w) * (c === Game.player ? 1 : 1.45), K.MIST);
    }
    if (c.fq > 0.25 && spd > 12 && dc < 70) {          // flaque : deux gerbes d'eau de chaque côté
      const ne = flow(c, '_fxQ', 130 * c.fq * (0.4 + v) * sm * dt * dn);
      for (let i = 0; i < ne; i++) { const sd = rnd() < 0.5 ? 1 : -1, q = at(c, sd * W.rx, rnd() < 0.5 ? W.fz : W.rz, sn, cs), o = sd * (2.5 + rnd() * 5); FX.smoke(q[0], c.y + 0.15, q[1], c.vx * 0.5 + cs * o, 1.8 + rnd() * 3.2, c.vz * 0.5 - sn * o, 0.2 + rnd() * 0.35, 0.7, 0.86, 0.9, 0.95, 0.5, K.MIST); }
    }
    if (dc > 45) return;
    const nd = flow(c, '_fxR', w * (8 + 44 * v) * sm * dt * dn);
    for (let i = 0; i < nd; i++) {
      const fr = rnd() < 0.3, sd = rnd() < 0.5 ? 1 : -1, q = at(c, sd * ((fr ? W.fx : W.rx) + (rnd() - 0.5) * 0.3), fr ? W.fz : W.rz - 0.3, sn, cs), b = 0.45 + rnd() * 0.35, o = sd * (0.6 + rnd() * 2.4);
      FX.smoke(q[0], c.y + 0.15, q[1], c.vx * b + cs * o, 1.4 + rnd() * (1.4 + 3.4 * v), c.vz * b - sn * o, 0.035 + rnd() * 0.05, 0.8, 0.86, 0.91, 0.96, 0.6, K.GRIT);
    }
  }
  /* poids lourds : fumée noire aux cheminées quand le diesel est chargé, vapeur des freins refroidis à l'eau */
  function diesel(c, dt, spd, dc) {
    if (dc > 90) return;
    const sn = Math.sin(c.th), cs = Math.cos(c.th), dn = FX.dens * (dc > 40 ? 0.6 : 1), S = (Modeles.get(c.kind, c.mdl) || {}).stack || [1.08, 2.7, 0.12], load = c.thr > 0.6 && !c.out ? clamp(1.15 - spd / 38, 0.12, 1) * (c.shiftT > 0 ? 1.6 : 1) : 0;
    let n = load ? flow(c, '_fxN', 26 * load * dt * dn) : 0;
    for (let i = 0; i < n; i++) { const q = at(c, (rnd() < 0.5 ? 1 : -1) * S[0], S[2], sn, cs), g = 0.03 + rnd() * 0.05; FX.smoke(q[0], c.y + S[1] + 0.1, q[1], c.vx * 0.75 + (rnd() - 0.5) * 0.8, 2.2 + rnd() * 1.6, c.vz * 0.75 + (rnd() - 0.5) * 0.8, 0.3 + 0.3 * load, 0.7 + rnd() * 0.7, g, g, g, 0.3 + 0.34 * load); }
    if (!(c.brk > 0.4 && spd > 9)) return; const W = axles(c); n = flow(c, '_fxV', 30 * dt * dn);
    for (let i = 0; i < n; i++) { const f = rnd() < 0.65, q = at(c, (rnd() < 0.5 ? 1 : -1) * (f ? W.fx : W.rx) * 1.1, f ? W.fz : W.rz, sn, cs); FX.smoke(q[0], c.y + 0.5, q[1], c.vx * 0.7 + (rnd() - 0.5) * 1.6, 0.9 + rnd(), c.vz * 0.7 + (rnd() - 0.5) * 1.6, 0.45 + rnd() * 0.25, 0.7 + rnd() * 0.6, 0.93, 0.95, 0.97, 0.3, K.MIST); }
  }
  /* une voiture, une image */
  function step(G, c, dt, dc, wet) {
    if (dc > 130 || !Track.def) return;
    const spd = Math.hypot(c.vx, c.vz), slip = glisse(c);
    if (c.flip) { tumble(c, dt, spd); return; }
    if (c.air || spd < 2) return;
    const S = soil(c);
    if (S) { if (spd > 7) ground(c, dt, S, spd, Math.max(0, slip - 1), dc, wet); }
    else {
      const dry = 1 - 0.85 * wet;
      if (spd > 9 && slip > 4) tyre(c, dt * dry, clamp((slip - 4) / 9, 0, 1), dc);                          // glissade
      else if (spd < 24 && c.thr > 0.7 && !c.out && G.race.state === 'green' && G.time - G.race.greenTime < 4 && !ELEC.has(c.kind) && !Salles.on()) tyre(c, dt * dry * 0.8, 0.75 * (1 - spd / 24), dc);          // patinage au départ
      if (Game.qm && Game.qm.show && spd > 9 && (slip > 2 || c.brk > 0.5)) tyre(c, dt * dry, clamp(0.35 + slip / 9, 0, 1), dc, slip <= 2);          // Tour des Géants : pneus tendres et colorés, ils fument au moindre freinage
      if (c.spinK > 0.12 && spd > 2) tyre(c, dt * dry, clamp(c.spinK * 1.6, 0, 0.8), dc);          // sans antipatinage
      if ((c.lockT > 0 || c.lockK > 0.3) && spd > 9) tyre(c, dt * dry, 0.55, dc, true);                                         // refonte R13 : roues avant bloquées (erreur de l'IA, 10-ai.js)
    }
    if (wet > 0.12 && spd > 10) spray(c, dt, wet, spd, dc);
    if (c.kind === 'heavy') diesel(c, dt, spd, dc);
  }
  /* tonneau : la voiture laboure le sol, des étincelles sur l'asphalte */
  function tumble(c, dt, spd) {
    if (spd < 4) return; const S = soil(c), C = S ? S.c : [0.6, 0.59, 0.57], n = flow(c, '_fxB', (18 + spd * 0.7) * dt * FX.dens);
    for (let i = 0; i < n; i++) FX.smoke(c.x + (rnd() - 0.5) * 2.4, c.y + 0.3, c.z + (rnd() - 0.5) * 2.4, c.vx * 0.3 + (rnd() - 0.5) * 4, 0.8 + rnd() * 2, c.vz * 0.3 + (rnd() - 0.5) * 4, 0.9 + rnd() * 0.5, 1.3 + rnd(), C[0], C[1], C[2], 0.42, K.DUST);
    if (S) return; const e = flow(c, '_fxE', spd * 1.1 * dt); if (e) embers(c.x, c.y + 0.25, c.z, c.vx, c.vz, e * 2);
  }
  /* braises : des étincelles qui brillent, à tous les niveaux graphiques */
  function embers(x, y, z, vx, vz, n) {
    for (let i = 0; i < n; i++) { const h = rnd(); FX.smoke(x, y + rnd() * 0.3, z, vx * (0.35 + rnd() * 0.5) + (rnd() - 0.5) * 11, 1.5 + rnd() * 6.5, vz * (0.35 + rnd() * 0.5) + (rnd() - 0.5) * 11, 0.05 + rnd() * 0.06, 0.4 + rnd() * 0.7, 1, 0.6 + h * 0.35, 0.18 + h * 0.4, 1, K.EMBER); }
  }
  const GLASS = [[0.78, 0.9, 0.96], [0.6, 0.74, 0.82], [0.08, 0.08, 0.09], [0.16, 0.16, 0.18]];
  /* un choc : bouffée de poussière ou de béton, éclats, braises ; au-delà de 15 m/s, une gerbe de flammes et de la fumée noire.
     vn : vitesse du choc (m/s) ; S : sol (null : route) ; soft : pneus ou paille ; calm : véhicule sans essence ou minuscule */
  function burst(x, y, z, vx, vz, nx, nz, vn, S, soft, calm, wall) {
    if (wall) { x += nx * 0.9; z += nz * 0.9; const d = vx * nx + vz * nz; if (d < 0) { vx -= d * nx; vz -= d * nz; } }          // contre un mur : la gerbe reste du côté de la piste (n : du mur vers la piste)
    const out = (v) => { if (wall) { const d = v[0] * nx + v[1] * nz; if (d < 0) { v[0] -= 1.6 * d * nx; v[1] -= 1.6 * d * nz; } } return v; };
    const cp = Game.camera.position, dc = Math.hypot(x - cp.x, z - cp.z); if (dc > 220) return;
    const dn = Math.max(0.35, FX.dens) * (dc > 90 ? 0.5 : 1), f = clamp((vn - 5) / 20, 0, 1), C = S ? S.c : [0.66, 0.65, 0.62];
    let n = Math.round((3 + 20 * f) * dn);
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, sp = (1.5 + 6 * f) * (0.4 + rnd()), l = 0.85 + rnd() * 0.2, o = out([Math.cos(a) * sp, Math.sin(a) * sp]);
      FX.smoke(x + (rnd() - 0.5), y + 0.3 + rnd() * 0.5, z + (rnd() - 0.5), vx * 0.3 + nx * 2 + o[0], 0.6 + rnd() * (1 + 2.6 * f), vz * 0.3 + nz * 2 + o[1], 0.7 + 0.7 * f, 1.2 + rnd() * (0.8 + f), C[0] * l, C[1] * l, C[2] * l, 0.34 + 0.18 * f, K.DUST);
    }
    if (soft) return;
    embers(x, y + 0.4, z, vx, vz, Math.round((4 + 30 * f) * dn));
    if (vn > 7) FX.shards(x, y, z, vx, vz, Math.round((4 + 26 * f) * dn), GLASS);
    if (vn < 15) return;
    n = Math.round((5 + 12 * f) * dn);
    for (let i = 0; i < n; i++) {          // fumée noire, puis flammes par-dessus
      const g = calm ? 0.5 + rnd() * 0.2 : 0.09 + rnd() * 0.12, o = out([(rnd() - 0.5) * 4, (rnd() - 0.5) * 4]); FX.smoke(x + (rnd() - 0.5) * 1.4, y + 0.6 + rnd() * 0.6, z + (rnd() - 0.5) * 1.4, vx * 0.35 + o[0], 1.6 + rnd() * 2.6, vz * 0.35 + o[1], 0.9 + 0.5 * f, 1.8 + rnd() * 1.6, g, g, g, 0.55);
    }
    if (calm) return;
    n = Math.round((6 + 14 * f) * dn);
    for (let i = 0; i < n; i++) { const o = out([(rnd() - 0.5) * 6, (rnd() - 0.5) * 6]); FX.smoke(x + (rnd() - 0.5) * 1.2, y + 0.4 + rnd() * 0.5, z + (rnd() - 0.5) * 1.2, vx * 0.55 + o[0], 1.6 + rnd() * 3.4, vz * 0.55 + o[1], 0.45 + 0.5 * f, 0.25 + rnd() * 0.4, 1, 0.42 + rnd() * 0.4, 0.08 + rnd() * 0.12, 0.85, K.FIRE); }
  }
  /* un choc de la course (Impacts) ; un contact qui dure ne relance pas la gerbe à chaque image */
  function impact(G, ev) {
    const c = ev.a, t = G.time; if (ev.vn < 5 || c.gone || (t - (c._fxHit || -9) < 0.3 && t >= (c._fxHit || 0) && ev.vn < (c._fxVn || 0) * 1.4)) return; c._fxHit = t; c._fxVn = ev.vn; if (ev.b) { ev.b._fxHit = t; ev.b._fxVn = ev.vn; }
    const b = ev.b, vx = b ? (c.vx + b.vx) / 2 : c.vx, vz = b ? (c.vz + b.vz) / 2 : c.vz;
    burst(c.x + ev.rx, c.y, c.z + ev.rz, vx, vz, ev.nx || 0, ev.nz || 0, ev.vn, soil(c), ev.mat && !ev.mat.hard, calmCar(c), !b);
  }
  const calmCar = (c) => !!c && (ELEC.has(c.kind) || SMALL.has(c.kind));
  /* replay : le même choc, d'après l'événement enregistré */
  function replay(G, e) { const c = G.cars[e.id]; if (e.vn >= 5) burst(e.x, c ? c.group.position.y : 0, e.z, e.vx, e.vz, 0, 0, e.vn, c ? soil(c) : null, false, calmCar(c)); }
  /* frottement contre un mur : poussière de béton */
  function scrape(c, dt) {
    const n = flow(c, '_fxM', Math.min(24, c.scrapeSpd * 0.6) * dt * FX.dens), side = c.pj && c.pj.lat < 0 ? 1 : -1, sn = Math.sin(c.th), cs = Math.cos(c.th);
    for (let i = 0; i < n; i++) { const q = at(c, -side * 0.95, (rnd() - 0.5) * 3.6, sn, cs); FX.smoke(q[0], c.y + 0.4 + rnd() * 0.4, q[1], c.vx * 0.4, 0.5 + rnd(), c.vz * 0.4, 0.5, 0.9 + rnd() * 0.7, 0.7, 0.69, 0.66, 0.3, K.DUST); }
  }
  /* réception d'un saut (15t-tracks4.js) : k = force, de 0 à 1 */
  function land(c, k, g) {
    const S = soil(c), C = S ? S.c : [0.62, 0.6, 0.58], n = Math.round((6 + 14 * k) * Math.max(0.4, FX.dens));
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = 2 + rnd() * 3 * (0.5 + k); FX.smoke(c.x + Math.cos(a) * 1.1, g + 0.3, c.z + Math.sin(a) * 1.1, c.vx * 0.3 + Math.cos(a) * v, 0.8 + rnd() * 1.6, c.vz * 0.3 + Math.sin(a) * v, 1 + k * 0.9, 1.2 + k + rnd() * 0.5, C[0], C[1], C[2], 0.42, K.DUST); }
  }
  return { step, tyre, impact, replay, scrape, land, soil };
})();
