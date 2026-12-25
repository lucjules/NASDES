'use strict';
/* =====================================================================
   7b. RÉTROVISEUR, CAMÉRAS TV / HÉLICO, REPLAY DE FIN DE COURSE, MODE PHOTO
   ===================================================================== */

/* ---------- rétroviseur : une vue arrière rendue dans une petite texture, puis affichée retournée comme dans un vrai miroir ---------- */
const Mirror = (() => {
  let rt = null, quadScene = null, quadCam = null, rear = null, on = false, odd = false;
  const W = 320, H = 96;
  function init() {
    rt = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, colorSpace: THREE.SRGBColorSpace });
    quadScene = new THREE.Scene();
    quadCam = new THREE.OrthographicCamera(1, -1, 1, -1, 0, 1);                       // gauche/droite inversés : l'image est retournée horizontalement
    quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false, depthWrite: false, side: THREE.DoubleSide })));
    rear = new THREE.PerspectiveCamera(48, W / H, 0.5, 2200);
  }
  /* rect : position du cadre HTML (pixels CSS) ; le canvas occupe toute la fenêtre */
  function render(renderer, scene, car, rect) {
    if (!on) return;
    if (!rt) init();
    const sn = Math.sin(car.th), cs = Math.cos(car.th);
    rear.position.set(car.x - sn * 1.0, car.y + 1.5, car.z - cs * 1.0); rear.lookAt(car.x - sn * 60, car.y + 1.3, car.z - cs * 60);
    /* audit 6 : la scène arrière est redessinée une image sur deux, sans recalculer les ombres (avant : toute la scène une 2e fois, ombres comprises) */
    odd = !odd;
    if (odd) {
      const vis = car.group.visible, su = renderer.shadowMap.autoUpdate; car.group.visible = false;                         // on ne voit pas sa propre carrosserie
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt); renderer.render(scene, rear); renderer.setRenderTarget(null); car.group.visible = vis; renderer.shadowMap.autoUpdate = su;
    }
    const sz = renderer.getSize(new THREE.Vector2()), cv = renderer.domElement.getBoundingClientRect();
    const vx = Math.round(rect.left - cv.left), vw = Math.round(rect.width), vh = Math.round(rect.height), vy = Math.round(sz.y - (rect.top - cv.top) - rect.height);
    const ac = renderer.autoClear; renderer.autoClear = false;
    renderer.setViewport(vx, vy, vw, vh); renderer.setScissor(vx, vy, vw, vh); renderer.setScissorTest(true);
    renderer.clearDepth(); renderer.render(quadScene, quadCam);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, sz.x, sz.y); renderer.autoClear = ac;
  }
  return { init, render, set(v) { on = !!v; }, get on() { return on; } };
})();

/* ---------- caméras de retransmission : fixes au bord de la piste (TV) et en orbite haute (hélico) ---------- */
const BCam = {
  nodes: null, tvNode: 0, trackId: '',
  build() {                     // un poste de caméra tous les ~300 m, au-delà du mur extérieur, en hauteur
    const n = Math.max(6, Math.round(Track.total / 300)), f = {}; this.nodes = [];
    for (let i = 0; i < n; i++) {
      const s = i * Track.total / n - Track.halfL; Track.frame(s, f); const lat = Track.wallLat - Math.min(9, Track.standGap - 1.5);          // entre le mur et le premier rang
      this.nodes.push({ s, x: f.x + f.lx * lat, z: f.z + f.lz * lat, y: 9 + Track.elevAt(s) });
    }
    this.tvNode = 0; this.trackId = Track.id;
  },
  /* TV : le plan fixe le plus proche DEVANT la voiture ; on garde le plan jusqu'à ce qu'elle l'ait dépassé de 40 m */
  tv(car, cam) {
    if (!this.nodes || this.trackId !== Track.id) this.build();
    let best = -1, bd = 1e9;
    for (let i = 0; i < this.nodes.length; i++) { const ds = Track.wrapDelta(this.nodes[i].s, car.pj.s); if (ds > -40 && ds < bd) { bd = ds; best = i; } }
    if (best >= 0) this.tvNode = best;
    const N = this.nodes[this.tvNode] || this.nodes[0];
    cam.position.set(N.x, N.y, N.z); cam.lookAt(car.x, car.y + 1, car.z);
    const d = Math.hypot(car.x - N.x, car.z - N.z), fov = clamp(2 * Math.atan(10 / Math.max(d, 25)) * 180 / Math.PI, 12, 60);      // zoom : la voiture garde une taille à peu près constante
    if (Math.abs(cam.fov - fov) > 0.15) { cam.fov = fov; cam.updateProjectionMatrix(); }
  },
  heli(car, cam, t) {
    if (cam.userData.tvNear) { cam.near = 0.5; cam.userData.tvNear = false; cam.updateProjectionMatrix(); }          // plan proche laissé par la caméra TV (voir Replay, poursuite)
    const a = t * 0.2, r = 66; cam.position.set(car.x + Math.cos(a) * r, car.y + 52, car.z + Math.sin(a) * r); cam.lookAt(car.x + car.vx * 0.2, car.y, car.z + car.vz * 0.2);
    if (Math.abs(cam.fov - 50) > 0.15) { cam.fov = 50; cam.updateProjectionMatrix(); }
  }
};

/* ---------- replay : on enregistre la position de chaque voiture 15 fois par seconde, puis on la rejoue (vitesse, caméras, réalisateur automatique) ---------- */
const Replay = (() => {
  const STEP = 1 / 15, NV = 6, CHUNK = 900, MAXMIN = 25;                  // 1 minute par bloc ; on garde au plus les 25 dernières minutes (audit 6 : avant, plus rien après 25 min, donc pas l'arrivée des courses longues)
  /* refonte R15 : plafond en octets (16 Mo, 8 Mo sur téléphone) : avec un grand plateau, on garde moins de minutes ; le bloc qui sort est réutilisé (avant : un nouveau bloc chaque minute) */
  const CAP = () => (Gfx.touch() ? 8 : 16) * 1048576;
  let MAXN = CHUNK * MAXMIN, spare = null;
  let chunks = [], n = 0, ncars = 0, acc = 0, events = [], ev0 = 0, savedGone = [], base = 0;          // R10 : base = secondes déjà sorties du tampon (les temps forts gardent un temps absolu)
  const on = { v: false };
  const P = { t: 0, speed: 1, playing: true, cam: 0, focus: 0, fcar: null, clips: null, ci: 0, done: false, keep: false };          // R10 : clips = suite d'extraits (résumé, ralenti instantané)
  const prev = [], o1 = {};
  function reset(cars) { chunks = []; spare = null; n = 0; acc = 0; base = 0; ncars = cars.length; MAXN = CHUNK * clamp(Math.floor(CAP() / (CHUNK * Math.max(1, ncars) * NV * 4)), 5, MAXMIN); events = []; ev0 = 0; on.v = false; for (let i = 0; i < ncars; i++) prev[i] = { x: 0, z: 0, th: 0, v: 0 }; }
  function put(cars) {
    if (n >= MAXN) { spare = chunks.shift(); n -= CHUNK; const d = CHUNK * STEP; base += d; for (const e of events) e.t -= d; events = events.filter((e) => e.t >= 0); }          // la plus vieille minute s'en va
    const ci = (n / CHUNK) | 0; if (!chunks[ci]) { const sz = CHUNK * ncars * NV; chunks[ci] = spare && spare.length === sz ? spare : new Float32Array(sz); spare = null; }
    const o0 = (n % CHUNK) * ncars * NV, ch = chunks[ci];
    for (let i = 0; i < ncars; i++) { const c = cars[i], o = o0 + i * NV; ch[o] = c.x; ch[o + 1] = c.z; ch[o + 2] = c.th; ch[o + 3] = c.gone ? 0 : 1; ch[o + 4] = c.visRoll || 0; ch[o + 5] = c.visLift || 0; }
    n++;
  }
  function record(dt, cars) {                                              // appelé à chaque image de simulation de la course
    if (on.v || !ncars) return;
    acc += dt; while (acc >= STEP) { acc -= STEP; put(cars); }
  }
  const now = () => n * STEP + acc;
  function evt(e) { if (!on.v && ncars) { e.t = now(); events.push(e); if (events.length > 400) events.shift(); } }          // les 400 derniers événements
  function get(i, c, k) { const idx = clamp(i, 0, n - 1) | 0; return chunks[(idx / CHUNK) | 0][(idx % CHUNK) * ncars * NV + c * NV + k]; }
  function sample(c, t, out) {                                             // position interpolée de la voiture c à l'instant t (s)
    const f = clamp(t / STEP, 0, n - 1.001), i = Math.floor(f), a = f - i;
    out.x = lerp(get(i, c, 0), get(i + 1, c, 0), a); out.z = lerp(get(i, c, 1), get(i + 1, c, 1), a);
    const t0 = get(i, c, 2), t1 = get(i + 1, c, 2); out.th = t0 + normAngle(t1 - t0) * a;
    out.vis = get(i, c, 3) > 0.5 && get(i + 1, c, 3) > 0.5; return out;
  }
  const length = () => Math.max(0, (n - 1) * STEP);
  const available = () => n >= 30;
  /* clips (R10) : [{ t0, t1, sp, cam: 'tv' | 'chase' | 'heli', focus }] en temps du tampon ; sans clips, le replay complet */
  function start(G, clips, keep) {          // keep : ralenti instantané en pleine course, les débris restent (ils décident des drapeaux)
    if (!available()) return false;
    on.v = true; P.t = 0; P.speed = 1; P.playing = true; P.cam = 0; P.focus = G.player.idx; P.clips = clips && clips.length ? clips : null; P.ci = 0; P.done = false; P.keep = !!keep;
    savedGone = G.cars.map((c) => c.gone);
    if (!keep) FX.clear(); if (P.clips) clipGo(G, 0); else seek(0, G); return true;
  }
  function clipGo(G, i) {
    const c = P.clips[i]; if (!c) return; P.ci = i; P.speed = c.sp || 1; P.playing = true; P.done = false;
    if (c.focus != null && G.cars[c.focus]) P.focus = c.focus; seek(c.t0, G);
  }
  function stop(G) {
    if (!on.v) return; on.v = false; P.clips = null; P.done = false;
    G.cars.forEach((c, i) => { c.gone = savedGone[i]; c.group.visible = !c.gone; c.ovRoll = c.ovLift = null; });
    if (!P.keep) FX.clear(); P.keep = false; if (G.camera) { G.camera.fov = 70; G.camera.updateProjectionMatrix(); }
  }
  function seek(t, G) { P.t = clamp(t, 0, length()); ev0 = events.findIndex((e) => e.t >= P.t); if (ev0 < 0) ev0 = events.length; place(G, 0, true); direct(G); }
  /* place les voitures à l'instant courant ; dt > 0 : on en déduit vitesse et accélérations (pour le roulis / cabrage de la caisse) */
  function place(G, dt, jump) {
    for (const c of G.cars) {
      sample(c.idx, P.t, o1); const pv = prev[c.idx];
      if (Math.abs(dt) > 1e-4 && !jump) {          // dt < 0 : lecture à l'envers (flashback, 15zzl-flashback.js)
        const vx = (o1.x - pv.x) / dt, vz = (o1.z - pv.z) / dt, w = normAngle(o1.th - pv.th) / dt, sn = Math.sin(o1.th), cs = Math.cos(o1.th), vf = vx * sn + vz * cs;
        c.aLong = clamp((vf - pv.v) / dt, -80, 80); c.brk = c.aLong < -7 ? 1 : 0; c.aLat = clamp(vf * w, -80, 80); c.vx = vx; c.vz = vz; c.vf = vf; c.vl = vx * cs - vz * sn; pv.v = vf;
      } else if (jump) { c.vx = c.vz = c.vf = c.aLong = c.aLat = 0; pv.v = 0; c.visInit = false; }
      c.x = o1.x; c.z = o1.z; c.th = o1.th; pv.x = o1.x; pv.z = o1.z; pv.th = o1.th;
      Track.project(c.x, c.z, c.pj, jump ? undefined : c.pj.s);          // en gardant sa branche (circuit en 8, pont)
      if (!isFinite(c.aLong)) c.aLong = 0; if (!isFinite(c.aLat)) c.aLat = 0;
      c.gone = !o1.vis; { const f = clamp(P.t / STEP, 0, n - 1.001), i = Math.floor(f), a = f - i; c.ovRoll = lerp(get(i, c.idx, 4), get(i + 1, c.idx, 4), a); c.ovLift = lerp(get(i, c.idx, 5), get(i + 1, c.idx, 5), a); }
      syncCar(c, Math.max(Math.abs(dt), 1 / 60), G.blobs);
    }
    G.blobs.count = G.cars.length; G.blobs.instanceMatrix.needsUpdate = true;
  }
  const chase = (car, cam) => {
    if (cam.userData.tvNear) { cam.near = 0.5; cam.userData.tvNear = false; cam.updateProjectionMatrix(); }          // la caméra TV éloigne le plan proche (jusqu'à 12 m) : en poursuite, le sol devant l'objectif disparaissait
    const hx = Math.sin(car.th), hz = Math.cos(car.th), spd = Math.hypot(car.vx, car.vz), dist = 9.5 + spd * 0.02;
    cam.position.set(car.x - hx * dist, car.y + 3.6, car.z - hz * dist); cam.lookAt(car.x + hx * 14, car.y + 1.1, car.z + hz * 14);
    if (Math.abs(cam.fov - 66) > 0.15) { cam.fov = 66; cam.updateProjectionMatrix(); }
  };
  /* caméra du replay : 0 = réalisateur automatique, 1 = poursuite, 2 = TV, 3 = hélico */
  function direct(G) {
    const cam = G.camera; let fc = G.cars[P.focus] || G.player;
    const cl = P.clips && P.cam === 0 ? P.clips[P.ci] : null;
    if (cl) { if (cl.cam === 'heli') BCam.heli(fc, cam, P.t); else if (cl.cam === 'chase') chase(fc, cam); else BCam.tv(fc, cam); }
    else if (P.cam === 0) {
      let hit = null; for (const e of events) { if (e.vn >= 9 && Math.abs(e.t - P.t) < 2.2) { hit = e; break; } }
      if (hit && G.cars[hit.id]) fc = G.cars[hit.id];
      const phase = Math.floor(P.t / 8) % 3;                                // alternance de plans : TV, poursuite, hélico
      if (hit || phase === 0) BCam.tv(fc, cam); else if (phase === 1) chase(fc, cam); else BCam.heli(fc, cam, P.t);
    } else if (P.cam === 1) chase(fc, cam); else if (P.cam === 2) BCam.tv(fc, cam); else BCam.heli(fc, cam, P.t);
    P.fcar = fc;
  }
  function update(dt, G) {
    if (P.playing) {
      const step = dt * P.speed; P.t += step; if (P.t >= length()) { P.t = length(); P.playing = false; P.done = true; }
      const cl = P.clips && P.clips[P.ci];
      if (cl && P.t >= cl.t1) { if (P.ci + 1 < P.clips.length) { clipGo(G, P.ci + 1); direct(G); return; } P.t = cl.t1; P.playing = false; P.done = true; }
      place(G, step, false);
      while (ev0 < events.length && events[ev0].t <= P.t) { const e = events[ev0++]; if (P.t - e.t < 0.4 && !P.keep) { const c = G.cars[e.id]; FX.sparks(e.x, (c ? c.group.position.y : 0) + 0.6, e.z, e.vx, e.vz, Math.min(14, Math.round(e.vn))); CarFx.replay(G, e); } }
    }
    direct(G);
  }
  /* flashback (15zzl-flashback.js) : scrub = aller à l'instant t en douceur (vitesses déduites, dans les deux sens) ;
     fbSnap / fbLoad = le tampon revient à l'instant choisi (images et événements d'après oubliés) */
  function scrub(t, G) { const t0 = P.t; P.t = clamp(t, 0, length()); place(G, P.t - t0, false); direct(G); }
  const fbSnap = () => ({ a: Math.round(base / STEP) + n, acc });
  function fbLoad(v) {
    const k = v.a - Math.round(base / STEP); if (k < 1 || k > n) return false;
    n = k; acc = v.acc; const t = now(); events = events.filter((e) => e.t <= t); ev0 = 0; return true;
  }
  const bytes = () => chunks.reduce((a, c) => a + (c ? c.byteLength : 0), 0) + (spare ? spare.byteLength : 0);          // R10 : mémoire du tampon, bornée à MAXN images (25 min au plus ; R15 : et au plafond en octets)
  const mem = () => ({ bytes: bytes(), cap: MAXN * ncars * NV * 4, budget: CAP(), minutes: n * STEP / 60, maxMin: MAXN / CHUNK, events: events.length });          // refonte R15 : banc tools/harness/memoire.js
  return { on, P, STEP, get MAXN() { return MAXN; }, mem, reset, record, evt, start, stop, seek, update, available, now, clipGo, get abs() { return base + now(); }, get base() { return base; }, get bytes() { return bytes(); }, get cap() { return MAXN * ncars * NV * 4; }, get n() { return n; }, get length() { return length(); }, get events() { return events; }, scrub, fbSnap, fbLoad };
})();

/* ---------- mode photo : caméra libre en orbite autour d'une voiture, capture en PNG ---------- */
const Photo = {
  on: false, yaw: 0.6, pitch: 0.22, dist: 11, fov: 55, target: null, shot: false,
  begin(car) { this.on = true; this.target = car; this.yaw = car.th + Math.PI * 0.75; this.pitch = 0.22; this.dist = 11; this.fov = 55; document.body.classList.add('photo'); $('photo').classList.add('on'); },
  end() { this.on = false; document.body.classList.remove('photo'); $('photo').classList.remove('on'); },
  orbit(dx, dy) { this.yaw -= dx * 0.008; this.pitch = clamp(this.pitch + dy * 0.006, -0.05, 1.3); },
  zoom(k) { this.dist = clamp(this.dist * k, 4, 60); },
  apply(cam) {
    const c = this.target; if (!c) return; const cp = Math.cos(this.pitch);
    cam.position.set(c.x + Math.sin(this.yaw) * cp * this.dist, Math.max(0.6, c.y + 0.9 + Math.sin(this.pitch) * this.dist), c.z + Math.cos(this.yaw) * cp * this.dist); cam.lookAt(c.x, c.y + 0.9, c.z);
    if (Math.abs(cam.fov - this.fov) > 0.1) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
  },
  save(canvas) {                // à appeler juste après le rendu, dans la même image
    this.shot = false;
    try {
      canvas.toBlob((b) => {
        if (!b) return; const a = document.createElement('a'), u = URL.createObjectURL(b);
        a.href = u; a.download = (CFG.brand.slug || 'ovalia') + '-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
      }, 'image/png');
    } catch (e) { console.warn(e); }
  }
};
