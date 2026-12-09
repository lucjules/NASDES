'use strict';
/* =====================================================================
   IDÉES POUR LES JOUEURS : traces de pneus, flammes d'échappement, podium à l'arrivée
   - Traces : les roues arrière qui glissent laissent une trace sombre sur l'asphalte (brune sur la terre), qui reste jusqu'à
     être remplacée par de nouvelles (réserve circulaire). Avant : les glissades ne laissaient qu'un son et de la fumée.
   - Flammes : au lever de pied à haute vitesse, quelques flammes sortent de l'échappement (pas sur kart, tondeuse ni électrique),
     avec de petites détonations pour ta voiture.
   - Podium : à l'arrivée, les trois premiers montent sur la boîte, la caméra tourne autour, des confettis tombent.
     « Résultats ▸ », Entrée ou Échap passent directement au tableau des résultats.
   ===================================================================== */
const Skid = (() => {
  const N = 1800;                              // segments en réserve (2 par roue et par mètre de glissade, environ)
  let mesh = null, pos, col, wr = 0, lo = 1e9, hi = -1;
  const pj = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
  function init(scene) {
    if (mesh) { if (!mesh.parent) scene.add(mesh); return; }
    const geo = new THREE.BufferGeometry(); pos = new Float32Array(N * 12); col = new Float32Array(N * 16);
    const ind = new Uint16Array(N * 6);
    for (let i = 0; i < N; i++) { const v = i * 4, k = i * 6; ind[k] = v; ind[k + 1] = v + 1; ind[k + 2] = v + 2; ind[k + 3] = v + 2; ind[k + 4] = v + 1; ind[k + 5] = v + 3; }
    geo.setIndex(new THREE.BufferAttribute(ind, 1));
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
    mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'skidMarks'; mesh.userData.noLift = true;
    scene.add(mesh);
  }
  function clear() { if (!mesh) return; col.fill(0); wr = 0; lo = 0; hi = N - 1; }
  /* hauteur du sol sous un point de la piste (relèvement, relief) ; null hors de l'asphalte et des bas-côtés */
  function ground(x, z, hint) {
    Track.project(x, z, pj, hint);
    if (pj.lat < Track.wallLat + 0.3 || pj.lat > Track.apronLat) return null;
    return Track.heightAt(pj.bank, pj.lat) + (Track.hasRelief || Track.bridge ? Track.elevAt(pj.s) : 0) + 0.02;
  }
  function seg(a, b, w, r, g, bl, al) {
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, px = -dz / L * w / 2, pz = dx / L * w / 2, i = wr, o = i * 12, q = i * 16;
    pos[o] = a.x + px; pos[o + 1] = a.y; pos[o + 2] = a.z + pz; pos[o + 3] = a.x - px; pos[o + 4] = a.y; pos[o + 5] = a.z - pz;
    pos[o + 6] = b.x + px; pos[o + 7] = b.y; pos[o + 8] = b.z + pz; pos[o + 9] = b.x - px; pos[o + 10] = b.y; pos[o + 11] = b.z - pz;
    for (let k = 0; k < 4; k++) { col[q + k * 4] = r; col[q + k * 4 + 1] = g; col[q + k * 4 + 2] = bl; col[q + k * 4 + 3] = k < 2 ? a.a : al; }
    lo = Math.min(lo, i); hi = Math.max(hi, i); wr = (wr + 1) % N;
  }
  function update(G) {
    if (!mesh) init(G.scene);
    const cp = G.camera.position, dirt = Track.dirt, wet = Weather.wet;
    for (const c of G.cars) {
      if (c.gone) { c._sk = null; continue; }
      const spd = Math.hypot(c.vx, c.vz), dv = Math.abs(c.driftVis || 0), slide = Math.max(Math.abs(c.vl || 0), dv > 0.2 ? 3.4 + dv * 9 : 0);          // glissade réelle, ou dérive du mode drift
      c._skOn = slide > (c._skOn ? 2.3 : 3.2);          // un peu d'écart entre le début et la fin : une trace continue, pas des pointillés
      const on = c._skOn && spd > 6 && wet < 0.7 && !c.pit && Math.hypot(c.x - cp.x, c.z - cp.z) < 240;
      if (!on) { c._sk = null; continue; }
      // assez léger : plusieurs passages au même endroit foncent la trace sans la rendre noire
      const al = clamp(0.2 + (slide - 2.3) / 14, 0.2, dirt ? 0.3 : 0.42) * (1 - wet), sn = Math.sin(c.th), cs = Math.cos(c.th), rz = -(c.wb || 2.6) / 2, hx = (c.hw || 0.95) - 0.18;
      if (!c._sk) c._sk = [null, null];
      for (let k = 0; k < 2; k++) {
        const sx = k ? -hx : hx, x = c.x + cs * sx + sn * rz, z = c.z - sn * sx + cs * rz, prev = c._sk[k];
        if (prev && (x - prev.x) ** 2 + (z - prev.z) ** 2 < 0.5) continue;          // un segment tous les 70 cm environ
        const y = ground(x, z, c.pj ? c.pj.s : undefined); if (y === null) { c._sk[k] = null; continue; }
        const p = { x, y, z, a: al };
        if (prev && (x - prev.x) ** 2 + (z - prev.z) ** 2 < 16) seg(prev, p, c.kind === 'kart' || c.kind === 'mower' ? 0.18 : 0.3, dirt ? 0.3 : 0.04, dirt ? 0.22 : 0.04, dirt ? 0.14 : 0.05, al);
        c._sk[k] = p;
      }
    }
    if (hi >= lo) {
      const P = mesh.geometry.attributes.position, C = mesh.geometry.attributes.color;
      if (P.addUpdateRange) { P.clearUpdateRanges(); C.clearUpdateRanges(); P.addUpdateRange(lo * 12, (hi - lo + 1) * 12); C.addUpdateRange(lo * 16, (hi - lo + 1) * 16); }          // n'envoie que la partie modifiée
      else if (P.updateRange) { P.updateRange.offset = lo * 12; P.updateRange.count = (hi - lo + 1) * 12; C.updateRange.offset = lo * 16; C.updateRange.count = (hi - lo + 1) * 16; }
      P.needsUpdate = true; C.needsUpdate = true; lo = 1e9; hi = -1;
    }
  }
  return { init, clear, update, get mesh() { return mesh; } };
})();

/* ---------- flammes d'échappement au lever de pied ---------- */
const Backfire = (() => {
  const NONE = new Set(['kart', 'mower', 'fe']);
  const REAR = new Set(['f1', 'fr', 'indy', 'hyper', 'proto', 'gp']);          // échappement central et haut (monoplaces, prototypes)
  function update(G, dt) {
    const cp = G.camera.position, rnd = Math.random;
    for (const c of G.cars) {
      if (c.gone || c.out || NONE.has(c.kind)) continue;
      const spd = Math.hypot(c.vx, c.vz), was = c._thrP || 0; c._thrP = c.thr;
      if (c._pfc > 0) c._pfc -= dt;
      if (was > 0.7 && c.thr < 0.15 && spd > 24 && !(c._pfc > 0) && Math.hypot(c.x - cp.x, c.z - cp.z) < 90 && rnd() < (c === G.player ? 0.85 : 0.45)) {
        c._pop = 0.18 + rnd() * 0.2; c._pfc = 1.4 + rnd();
        if (c === G.player && !G.paused) Sound.pops(2 + ((rnd() * 3) | 0));
      }
      if (!(c._pop > 0)) continue;
      c._pop -= dt;
      const sn = Math.sin(c.th), cs = Math.cos(c.th), E = engineAt(c), rz = -(c.hl || 2.4) + 0.05, outs = REAR.has(c.kind) ? [[0, Math.max(0.45, E[1] * 0.75)]] : [[0.4, 0.3], [-0.4, 0.3]];
      for (const [ox, oy] of outs) {
        if (rnd() < 0.2) continue;
        const x = c.x + cs * ox + sn * rz, z = c.z - sn * ox + cs * rz, blue = rnd() < 0.25;
        FX.smoke(x - sn * 0.3, c.y + oy, z - cs * 0.3, c.vx * 0.85 - sn * 6, 0.25, c.vz * 0.85 - cs * 6, 0.36 + rnd() * 0.24, 0.1 + rnd() * 0.08, 1, 0.42 + rnd() * 0.3, 0.08, 0.92);          // flamme orange
        FX.smoke(x, c.y + oy, z, c.vx * 0.9 - sn * 3, 0.1, c.vz * 0.9 - cs * 3, 0.18 + rnd() * 0.1, 0.07, blue ? 0.55 : 1, blue ? 0.7 : 0.92, blue ? 1 : 0.55, 1);          // cœur clair (parfois bleu)
      }
    }
  }
  return { update };
})();

/* ---------- podium à l'arrivée ---------- */
const Podium = (() => {
  let scene = null, cam = null, slots = [], conf = null, cv = [], t = 0, on = false, G0 = null;
  const H = [1.7, 1.2, 0.85], X = [0, -5.8, 5.8], COLS = ['#ffd23f', '#cfd6e0', '#d68b4f'];
  const numTex = (n, colr) => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = colr; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(0,0,0,.72)'; g.font = '900 96px "Arial Black",Impact,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 128, 70); return srgbTex(new THREE.CanvasTexture(c)); };
  function build() {
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.5, 400);
    scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x3b3426, 0.95));
    const sun = new THREE.DirectionalLight(0xffffff, 0.8); sun.position.set(8, 14, 12); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3b414c })); scene.add(ground);
    const lines = new THREE.Mesh(new THREE.RingGeometry(13.5, 14, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f })); lines.position.y = 0.01; scene.add(lines);
    // fond : mur de stand et bandeau de sponsors
    const wall = new THREE.Mesh(new THREE.BoxGeometry(44, 9, 0.6), new THREE.MeshLambertMaterial({ color: 0x1c2740 })); wall.position.set(0, 4.5, -9); scene.add(wall);
    if (typeof makeAdAtlas === 'function') {
      if (!_adTex) _adTex = makeAdAtlas();
      for (let k = 0; k < 6; k++) {
        const g = new THREE.PlaneGeometry(6.6, 2.06), u = g.attributes.uv, u0 = (k % 2) * 0.5, v1 = 1 - Math.floor(k / 2) / 3, v0 = v1 - 1 / 3;
        for (let i = 0; i < u.count; i++) u.setXY(i, u0 + u.getX(i) * 0.5, v0 + u.getY(i) * (v1 - v0));
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: _adTex })); m.position.set(-17.5 + k * 7, 6.4, -8.68); scene.add(m);
      }
    }
    const arch = new THREE.Mesh(new THREE.BoxGeometry(20, 1.4, 0.3), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 72; const g = c.getContext('2d'); for (let i = 0; i < 64; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) & 1 ? '#111' : '#fff'; g.fillRect(i * 16, j * 18, 16, 18); } g.fillStyle = 'rgba(11,16,32,.85)'; g.fillRect(352, 0, 320, 72); g.fillStyle = '#ffd23f'; g.font = 'italic 900 52px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PODIUM', 512, 38); return srgbTex(new THREE.CanvasTexture(c)); })() }));
    arch.position.set(0, 3.2, -8.6); scene.add(arch);
    for (let i = 0; i < 3; i++) {
      const tx = numTex(i + 1, COLS[i]), side = new THREE.MeshLambertMaterial({ color: new THREE.Color(COLS[i]) }), front = new THREE.MeshLambertMaterial({ map: tx });
      const b = new THREE.Mesh(new THREE.BoxGeometry(5.6, H[i], 6), [side, side, side, side, front, side]); b.position.set(X[i], H[i] / 2, 0); scene.add(b);
      slots.push(null);
    }
    // confettis : petits rectangles colorés qui tombent en tournant
    const NC = 320; conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NC); conf.frustumCulled = false;
    const PAL = [0xffd23f, 0xff4d6d, 0x4db5ff, 0x38e07b, 0xffffff, 0xc99bff, 0xff9f1c], cc = new THREE.Color();
    for (let i = 0; i < NC; i++) { conf.setColorAt(i, cc.setHex(PAL[i % PAL.length])); cv.push({ x: 0, y: -10, z: 0, vy: 0, ph: 0, w: 0, r: 0 }); }
    scene.add(conf);
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  function dropConfetti(i, top) { const c = cv[i]; c.x = (Math.random() - 0.5) * 22; c.y = top ? 9 + Math.random() * 9 : -10; c.z = (Math.random() - 0.5) * 9 + 1; c.vy = 1.6 + Math.random() * 1.6; c.ph = Math.random() * 6; c.w = 2 + Math.random() * 5; c.r = Math.random() * 6; }
  function start(G, top3, meIn) {
    if (!scene) build();
    G0 = G; t = 0; on = true;
    if (typeof Cockpit !== 'undefined') Cockpit.set(G, null);          // vue cockpit : la carrosserie du joueur redevient entière avant d'être copiée
    for (let i = 0; i < 3; i++) {
      if (slots[i]) { scene.remove(slots[i]); slots[i] = null; }
      const c = top3[i]; if (!c || !c.group) continue;
      const m = c.group.clone(true); m.position.set(X[i], H[i], 0.3); m.rotation.set(0, i === 1 ? 0.75 : i === 2 ? -0.75 : 0.45, 0); m.visible = true;
      m.traverse((o) => {
        if (o.isLight) o.visible = false;          // phares (projecteurs) : inutiles ici
        /* audit 7 : une voiture proche de la caméra est dessinée par un maillage à squelette (roues qui tournent, 15zb-vehicules.js) ;
           sa copie gardait les os de l'original, restés sur la piste : on ne voyait que les numéros et les logos flotter. On remet la carrosserie simple. */
        else if (o.isSkinnedMesh) o.visible = false;
        else if (o.isMesh && o.geometry === c.geo) o.visible = true;
      });
      scene.add(m); slots[i] = m;
    }
    for (let i = 0; i < cv.length; i++) dropConfetti(i, true);
    const bg = G.scene.background; scene.background = bg && bg.isColor ? bg.clone() : new THREE.Color(0x7fb0e0);
    document.body.classList.add('podium');
    const bar = $('podBar'), name = (c) => (c ? '#' + c.num + ' ' + escH(c.name) : '—');
    $('podTitle').textContent = meIn ? T('TU ES SUR LE PODIUM !') : T('PODIUM');
    $('podList').innerHTML = top3.map((c, i) => '<div class="pd p' + (i + 1) + (c === G.player ? ' me' : '') + '"><b>' + (i + 1) + '</b><i style="background:' + hex6(c.color) + '"></i><span>' + name(c) + '</span></div>').join('');
    $('podGo').textContent = T('RÉSULTATS ▸');
    bar.classList.add('on');
    if (meIn) Sound.chime();
  }
  function end() {
    if (!on) return; on = false; document.body.classList.remove('podium'); $('podBar').classList.remove('on');
    for (let i = 0; i < 3; i++) if (slots[i]) { scene.remove(slots[i]); slots[i] = null; }
  }
  function update(dt) {
    if (!on) return; t += dt; if (t > 10) { end(); return; }
    for (let i = 0; i < cv.length; i++) {
      const c = cv[i]; c.y -= c.vy * dt; c.r += c.w * dt; c.ph += dt * 2;
      if (c.y < 0.05) { if (t < 6) dropConfetti(i, true); else c.y = -10; }
      _p.set(c.x + Math.sin(c.ph) * 0.4, c.y, c.z + Math.cos(c.ph * 0.7) * 0.3); _e.set(c.r, c.r * 0.7, c.r * 0.3); _q.setFromEuler(_e); _m.compose(_p, _q, _s); conf.setMatrixAt(i, _m);
    }
    conf.instanceMatrix.needsUpdate = true;
  }
  function render(G) {
    const R = G.renderer, a = G.camera.aspect || 16 / 9, k = Math.min(1, t / 4), e = 1 - (1 - k) * (1 - k), ang = 0.55 - 0.7 * e + Math.sin(t * 0.35) * 0.05, rad = 25 - 8 * e + (a < 1.2 ? 9 : 0);
    cam.aspect = a; cam.updateProjectionMatrix(); cam.position.set(Math.sin(ang) * rad, 6.5 - 2.4 * e, Math.cos(ang) * rad); cam.lookAt(0, 2.3, 0);
    R.render(scene, cam);
  }
  return { start, end, update, render, get on() { return on; }, get scene() { return scene; } };          // scene : lot 13, éclairage du podium (15zzf-habillage.js)
})();

{
  const G = Game;
  // traces et flammes : après la fumée de chaque image
  const es = G.emitSmoke; G.emitSmoke = function (dt) { const r = es.apply(this, arguments); Skid.update(this); Backfire.update(this, dt); return r; };
  // nouvelle course : traces effacées, podium refermé
  const sr = G.startRace; G.startRace = function () { Podium.end(); this._podDone = false; Skid.clear(); return sr.apply(this, arguments); };
  const or = G.openReplay; if (or) G.openReplay = function () { Skid.clear(); return or.apply(this, arguments); };
  // podium : trois secondes après ton arrivée, à la place du tableau (qui s'affiche ensuite)
  const podOk = (g) => { const sp = g.special; return !Duo.on && !(g.career && g.career.mgr && g.mode === 'career') && (!sp || sp.id === 'endu' || sp.id === 'derby') && (g.fieldN || g.cars.length) >= 3 && !g.practice; };
  const uh = G.updateHud; G.updateHud = function (dt) {
    const R = this.race;
    if (R.state === 'finished' && R.endT > 2.6 && !this._podDone && !Replay.on.v && !this.garageOpen) {
      this._podDone = true;
      if (podOk(this)) { const top = this.order.filter((c) => !c.gone).slice(0, 3); if (top.length === 3) Podium.start(this, top, top.includes(this.player)); }
    }
    Podium.update(dt);
    return uh.apply(this, arguments);
  };
  const rd = G.render; G.render = function () { if (Podium.on && !this.cedOpen) { Podium.render(this); return; } return rd.apply(this, arguments); };
  const oe = G.onEnter; G.onEnter = function () { if (Podium.on) { Podium.end(); return; } return oe.apply(this, arguments); };
  window.addEventListener('keydown', (e) => { if (Podium.on && (e.code === 'Escape' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); Podium.end(); } }, true);
  const go = $('podGo'); if (go) go.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Podium.end(); });
  const gh = G.goHome; if (gh) G.goHome = function () { Podium.end(); return gh.apply(this, arguments); };
}
