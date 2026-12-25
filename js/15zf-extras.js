'use strict';
/* =====================================================================
   IDÉES POUR LES JOUEURS : traces de pneus, flammes d'échappement, podium à l'arrivée
   - Traces : les roues arrière qui glissent laissent une trace sombre sur l'asphalte (brune sur la terre), qui reste jusqu'à
     être remplacée par de nouvelles (réserve circulaire). Avant : les glissades ne laissaient qu'un son et de la fumée.
   - Flammes : au lever de pied à haute vitesse, quelques flammes sortent de l'échappement (pas sur kart, tondeuse, poids lourds ni électrique),
     avec de petites détonations pour ta voiture.
   - Podium : à l'arrivée, une célébration propre à chaque famille de séries (R9 : voir plus bas), la caméra tourne autour.
     « Résultats ▸ », Entrée ou Échap passent directement au tableau des résultats.
   ===================================================================== */
const Skid = (() => {
  const N = 1800, N_LOW = 600;                 // segments en réserve (2 par roue et par mètre de glissade, environ) ; refonte R15 : 600 en Ultra bas et Bas
  let mesh = null, pos, col, wr = 0, lo = 1e9, hi = -1, cap = N, used = 0, tw = 0;          // tw : segments écrits depuis le départ (flashback)          // used : segments déjà écrits (seuls ceux-là sont dessinés ; avant, les 1 800 l'étaient dès le départ)
  const pj = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
  function init(scene) {
    if (mesh) { if (!mesh.parent) scene.add(mesh); return; }
    const geo = new THREE.BufferGeometry(); pos = new Float32Array(N * 12); col = new Float32Array(N * 16);
    const ind = new Uint16Array(N * 6);
    for (let i = 0; i < N; i++) { const v = i * 4, k = i * 6; ind[k] = v; ind[k + 1] = v + 1; ind[k + 2] = v + 2; ind[k + 3] = v + 2; ind[k + 4] = v + 1; ind[k + 5] = v + 3; }
    geo.setIndex(new THREE.BufferAttribute(ind, 1)); geo.setDrawRange(0, 0); used = 0;
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
    mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));          // refonte R15 : une passe (traces à plat : l'ordre des deux faces ne compte pas ; avant : deux appels)
    mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'skidMarks'; mesh.userData.noLift = true;
    scene.add(mesh);
  }
  function clear() { tw = 0; if (!mesh) return; col.fill(0); wr = 0; lo = 0; hi = N - 1; used = 0; mesh.geometry.setDrawRange(0, 0); }
  /* flashback (15zzl-flashback.js) : les traces laissées après l'instant choisi s'effacent */
  function fbLoad(t0) {
    const k = Math.min(Math.max(0, tw - t0), cap); tw = t0; if (!mesh || !k) return;
    for (let j = 1; j <= k; j++) { const q = ((wr - j + cap) % cap) * 16; for (let v = 0; v < 4; v++) col[q + v * 4 + 3] = 0; }
    wr = (wr - k + cap) % cap; lo = 0; hi = cap - 1;
  }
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
    lo = Math.min(lo, i); hi = Math.max(hi, i); wr = (wr + 1) % cap; tw++; if (i + 1 > used) { used = i + 1; mesh.geometry.setDrawRange(0, used * 6); }
  }
  function update(G) {
    if (!mesh) init(G.scene);
    { const c2 = CarLOD.lv <= 0 ? N_LOW : N; if (c2 !== cap) { cap = c2; if (wr >= cap) wr = 0; if (used > cap) { used = cap; mesh.geometry.setDrawRange(0, used * 6); } } }          // refonte R15 : budget des niveaux bas
    const cp = G.camera.position, dirt = Track.dirt;
    for (const c of G.cars) {
      if (c.gone) { c._sk = null; continue; }
      const spd = Math.hypot(c.vx, c.vz), dv = Math.abs(c.driftVis || 0), slide = Math.max(Math.abs(c.vl || 0), dv > 0.2 ? 3.4 + dv * 9 : 0);          // glissade réelle, ou dérive du mode drift
      const wet = Weather.wet > 0 ? wetAt(c) : 0; c._skOn = slide > (c._skOn ? 2.3 : 3.2);          // un peu d'écart entre le début et la fin : une trace continue, pas des pointillés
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
  return { init, clear, update, get mesh() { return mesh; }, fbSnap: () => tw, fbLoad };
})();

/* ---------- flammes d'échappement au lever de pied ---------- */
const Backfire = (() => {
  const NONE = new Set(['kart', 'mower', 'fe', 'heavy']);          // poids lourds : un diesel ne crache pas de flammes, il fume (06-fx.js)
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
      const sn = Math.sin(c.th), cs = Math.cos(c.th), E = engineAt(c), rz0 = -(c.hl || 2.4) + 0.05, outs = Terre.EXH[c.kind] || (REAR.has(c.kind) ? [[0, Math.max(0.45, E[1] * 0.75)]] : [[0.4, 0.3], [-0.4, 0.3]]);
      for (const [ox, oy, oz] of outs) {
        if (rnd() < 0.2) continue;
        const rz = oz == null ? rz0 : oz, x = c.x + cs * ox + sn * rz, z = c.z - sn * ox + cs * rz, blue = rnd() < 0.25;
        FX.smoke(x - sn * 0.3, c.y + oy, z - cs * 0.3, c.vx * 0.85 - sn * 6, 0.25, c.vz * 0.85 - cs * 6, 0.36 + rnd() * 0.24, 0.1 + rnd() * 0.08, 1, 0.42 + rnd() * 0.3, 0.08, 0.92, FX.KIND.FIRE);          // flamme orange
        FX.smoke(x, c.y + oy, z, c.vx * 0.9 - sn * 3, 0.1, c.vz * 0.9 - cs * 3, 0.18 + rnd() * 0.1, 0.07, blue ? 0.55 : 1, blue ? 0.7 : 0.92, blue ? 1 : 0.55, 1, FX.KIND.FIRE);          // cœur clair (parfois bleu)
      }
    }
  }
  return { update };
})();

/* ---------- podium et célébrations à l'arrivée ----------
   R9 : une célébration par famille de séries, toujours passable (Entrée, Échap, Espace, bouton A, « Résultats ▸ ») :
   - podium à 3 marches, trophées et champagne (Grand Prix, GT, prototypes, karting, rallycross, électriques…) ;
   - burnout puis allée de la victoire, confettis (stock-cars, camions, terre) ;
   - monoplaces d'ovale : la cloche du vainqueur et sa couronne de lauriers (tradition inventée pour le jeu) ;
   - endurance à plusieurs classes : un podium par classe ;
   - derby : le survivant sur le tas de ferraille, gerbes d'étincelles ; tondeuses : bottes de foin et pluie d'herbe ;
     monster trucks : le vainqueur cabré sur les voitures écrasées, feu d'artifice.
   La scène est préparée pendant la course, en plusieurs images (construction, programmes, premier dessin) :
   plus d'image figée au moment où elle s'ouvre (avant : 270 ms environ). */
const PODIUM_FAM = { stock: 'lane', truck: 'lane', late: 'lane', legends: 'lane', smod: 'lane', retro: 'lane', dirt: 'lane', sprint: 'lane', midget: 'lane', indy: 'bell', derby: 'wreck', mower: 'hay', monster: 'crush' };
const Podium = (() => {
  let scene = null, cam = null, t = 0, on = false, G0 = null, style = 'podium', TT = 10, top = [], meIn = false, cls = null, clsI = -1, prep = 0, signLang = '';
  const slots = [null, null, null], grp = {}, prepMs = [], SG = ['podium', 'lane', 'bell', 'wreck', 'hay', 'crush'];          // SG : un décor par style
  const H = [1.7, 1.2, 0.85], X = [0, -5.8, 5.8], COLS = ['#ffd23f', '#cfd6e0', '#d68b4f'], CUP = [0xf2c037, 0xd3dae4, 0xc98a4a];
  const R = Math.random;
  const numTex = (n, colr) => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = colr; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(0,0,0,.72)'; g.font = '900 96px "Arial Black",Impact,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 128, 70); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  /* trophée : socle, pied, coupe, deux anses */
  function cup(col, s) {
    const g = new THREE.Group(), m = lam(col, { emissive: col, emissiveIntensity: 0.18 });
    const base = box(0.7, 0.18, 0.7, lam(0x222833)); base.position.y = 0.09; g.add(base);
    const pts = [[0, 0.18], [0.2, 0.18], [0.07, 0.3], [0.06, 0.62], [0.16, 0.7], [0.36, 0.92], [0.42, 1.3], [0.38, 1.3], [0.3, 0.98], [0, 0.9]].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), m));
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 12, Math.PI), m); h.position.set(sx * 0.4, 1.08, 0); h.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(h); }
    g.scale.setScalar(s); return g;
  }
  function softTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  function signTex(txt) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#0d1426'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 1024, 10); g.fillRect(0, 118, 1024, 10);
    g.font = '900 64px "Arial Black",Impact,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(txt, 512, 66);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  }
  /* particules : confettis, champagne, étincelles, feu d'artifice (petits rectangles) ; fumée (taches douces tournées vers la caméra) */
  const NP = 900, NS = 90, P = [], S = [];
  let fx = null, smk = null, pi = 0, si = 0;
  const cc = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  function spawn(k, x, y, z, vx, vy, vz, life, w, col, g) { const p = P[pi]; pi = (pi + 1) % NP; Object.assign(p, { k, x, y, z, vx, vy, vz, life, max: life, w, g: g == null ? 9 : g, ph: R() * 6, r: R() * 6, rw: 2 + R() * 5 }); fx.setColorAt(p.i, cc.setHex(col)); }
  function puff(x, y, z) { const s = S[si]; si = (si + 1) % NS; Object.assign(s, { x, y, z, life: 1.6 + R() * 0.6, max: 2, sz: 0.8 + R() * 0.6, vy: 0.8 + R() * 0.6, vx: (R() - 0.5) * 1.2, vz: (R() - 0.5) * 1.2 }); }
  const PAL = [0xffd23f, 0xff4d6d, 0x4db5ff, 0x38e07b, 0xffffff, 0xc99bff, 0xff9f1c], GOLD = [0xffd23f, 0xfff1b0, 0xffffff, 0xf2c037], GRASS = [0x3f9e3a, 0x6cc24a, 0x2f7d32, 0x9ad65c, 0xd9e86a];
  const pick = (a) => a[Math.floor(R() * a.length)];
  const confetti = (pal, n) => { for (let i = 0; i < n; i++) spawn('c', (R() - 0.5) * 22, 9 + R() * 9, (R() - 0.5) * 9 + 1, 0, -(1.6 + R() * 1.6), 0, 9, 0.2, pick(pal), 0); };
  const spray = (x, y, z, d) => { for (let i = 0; i < 2; i++) spawn('b', x, y, z, d * (1.2 + R() * 2.4) + (R() - 0.5), 4 + R() * 3, (R() - 0.5) * 2.4 + 1.2, 1.5, 0.09, pick([0xfff6d5, 0xffe9a8, 0xffffff]), 7); };
  const sparks = (x, y, z) => { for (let i = 0; i < 3; i++) spawn('b', x, y, z, (R() - 0.5) * 6, 3 + R() * 6, (R() - 0.5) * 6, 0.75, 0.07, pick([0xffb020, 0xffe066, 0xff7a1a]), 12); };
  const burst = (x, y, z) => { const col = pick([0xff4d6d, 0x4db5ff, 0x38e07b, 0xffd23f, 0xc99bff]); for (let i = 0; i < 70; i++) { const a = R() * Math.PI * 2, b = Math.acos(2 * R() - 1), v = 5 + R() * 2; spawn('b', x, y, z, Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v, Math.sin(b) * Math.sin(a) * v, 1.7, 0.14, R() < 0.2 ? 0xffffff : col, 2.5); } };

  function build() {
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.5, 400);
    scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x3b3426, 0.95));
    const sun = new THREE.DirectionalLight(0xffffff, 0.8); sun.position.set(8, 14, 12); scene.add(sun);
    scene.add(new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), lam(0x3b414c)));
    // fond : mur de stand et bandeau de sponsors
    const wall = box(44, 9, 0.6, lam(0x1c2740)); wall.position.set(0, 4.5, -9); scene.add(wall);
    if (typeof makeAdAtlas === 'function') {
      if (!_adTex) _adTex = makeAdAtlas();
      for (let k = 0; k < 6; k++) {
        const g = new THREE.PlaneGeometry(6.6, 2.06), u = g.attributes.uv, u0 = (k % 2) * 0.5, v1 = 1 - Math.floor(k / 2) / 3, v0 = v1 - 1 / 3;
        for (let i = 0; i < u.count; i++) u.setXY(i, u0 + u.getX(i) * 0.5, v0 + u.getY(i) * (v1 - v0));
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: _adTex })); m.position.set(-17.5 + k * 7, 6.4, -8.68); scene.add(m);
      }
    }
    const mk = (k) => { const g = new THREE.Group(); g.visible = false; scene.add(g); grp[k] = g; return g; };
    /* podium à 3 marches et trophées (aussi pour l'endurance, une classe après l'autre) */
    const pod = mk('podium');
    const arch = new THREE.Mesh(new THREE.BoxGeometry(20, 1.4, 0.3), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 72; const g = c.getContext('2d'); for (let i = 0; i < 64; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) & 1 ? '#111' : '#fff'; g.fillRect(i * 16, j * 18, 16, 18); } g.fillStyle = 'rgba(11,16,32,.85)'; g.fillRect(352, 0, 320, 72); g.fillStyle = '#ffd23f'; g.font = 'italic 900 52px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PODIUM', 512, 38); return srgbTex(new THREE.CanvasTexture(c)); })() }));
    arch.position.set(0, 3.2, -8.6); pod.add(arch);
    const ring = new THREE.Mesh(new THREE.RingGeometry(13.5, 14, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f })); ring.position.y = 0.01; pod.add(ring);
    for (let i = 0; i < 3; i++) {
      const side = lam(new THREE.Color(COLS[i])), front = new THREE.MeshLambertMaterial({ map: numTex(i + 1, COLS[i]) });
      const b = new THREE.Mesh(new THREE.BoxGeometry(5.6, H[i], 6), [side, side, side, side, front, side]); b.position.set(X[i], H[i] / 2, 0); pod.add(b);
      const c = cup(CUP[i], 1.1 - i * 0.12); c.position.set(X[i] + (i === 2 ? -1.9 : 1.9), H[i], 2.3); pod.add(c);
    }
    /* allée de la victoire : plateau à damier, portique, traces du burnout */
    const lane = mk('lane');
    const ck = document.createElement('canvas'); ck.width = ck.height = 128; { const g = ck.getContext('2d'); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#1b2233' : '#e9edf5'; g.fillRect(i * 16, j * 16, 16, 16); } }
    const ckt = new THREE.CanvasTexture(ck); ckt.wrapS = ckt.wrapT = THREE.RepeatWrapping; ckt.repeat.set(4, 3);
    const plat = box(12, 0.35, 8, [lam(0x2a3246), lam(0x2a3246), new THREE.MeshLambertMaterial({ map: ckt }), lam(0x2a3246), lam(0xffd23f), lam(0x2a3246)]); plat.position.set(0, 0.175, -2.5); lane.add(plat);
    for (const sx of [-1, 1]) { const post = box(0.5, 6, 0.5, lam(0xffd23f)); post.position.set(sx * 6.5, 3, -6); lane.add(post); }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.7, 0.4), new THREE.MeshBasicMaterial({ color: 0xffffff })); sign.position.set(0, 6.2, -6); lane.add(sign); grp.sign = sign;
    const donut = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.9, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0 })); donut.position.set(0, 0.02, 5); lane.add(donut); grp.donut = donut;
    const big = cup(CUP[0], 1.9); big.position.set(4.2, 0.35, -2.5); lane.add(big); grp.bigCup = big;
    /* cloche du vainqueur (monoplaces d'ovale) : plateau tournant, portique doré, cloche, couronne de lauriers */
    const bell = mk('bell');
    const tt = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.2, 0.4, 40), lam(0x232a3a)); tt.position.y = 0.2; bell.add(tt);
    const tr = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.08, 6, 48).rotateX(Math.PI / 2), lam(0xffd23f)); tr.position.y = 0.41; bell.add(tr);
    for (const sx of [-1, 1]) { const post = box(0.45, 8, 0.45, lam(0xf2c037)); post.position.set(sx * 5, 4, -2.5); bell.add(post); }
    const beam = box(10.5, 0.5, 0.5, lam(0xf2c037)); beam.position.set(0, 8, -2.5); bell.add(beam);
    const bpiv = new THREE.Group(); bpiv.position.set(0, 7.75, -2.5); bell.add(bpiv); grp.bellPiv = bpiv;
    const bpts = [[0, 0], [0.25, -0.05], [0.42, -0.5], [0.55, -1.1], [0.85, -1.45], [0.8, -1.5], [0, -1.35]].map(([x, y]) => new THREE.Vector2(x, y));
    const bm = new THREE.Mesh(new THREE.LatheGeometry(bpts, 24), lam(0xf2c037, { emissive: 0x6b4a00, emissiveIntensity: 0.35, side: THREE.DoubleSide })); bpiv.add(bm);
    const wr = new THREE.Group(); const leaf = lam(0x2f7d32);
    wr.add(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.2, 8, 28).rotateX(Math.PI / 2), leaf));
    const flw = [lam(0xff4d6d), lam(0xffd23f)];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), flw[i % 2]); f.position.set(Math.cos(a) * 0.95, 0.18, Math.sin(a) * 0.95); wr.add(f); }
    bell.add(wr); grp.wreath = wr;
    /* derby : tas de ferraille */
    const wreck = mk('wreck'), rust = [lam(0x7a4a2a), lam(0x5b5f66), lam(0x8a8f96), lam(0x6b3b22), lam(0x45505e)];
    [[-3.2, 0.5, 0.4], [-1.05, 0.5, -0.3], [1.1, 0.5, 0.35], [3.25, 0.5, -0.2], [-2.1, 1.45, 0], [2.1, 1.45, 0.1], [0, 2.3, 0]].forEach(([x, y, z], i) => {
      const w = box(4.2, 0.95, 1.9, rust[i % rust.length]); w.position.set(x, y, z); w.rotation.set((R() - 0.5) * 0.25, Math.PI / 2 + (R() - 0.5) * 0.5, (R() - 0.5) * 0.3); wreck.add(w);
    });
    /* tondeuses : bottes de foin en podium */
    const hay = mk('hay'), hm = lam(0xd9b44a), hm2 = lam(0xb8902e);
    const bale = (x, y, z) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.5, 14).rotateX(Math.PI / 2), [hm, hm2, hm2]); b.position.set(x, y, z); hay.add(b); };
    for (const x of [-1.15, 0, 1.15]) { bale(x, 0.55, 0); bale(x, 1.65, 0); }
    for (const x of [-1.15, 0, 1.15]) { bale(x - 4.6, 0.55, 0.4); bale(x + 4.6, 0.55, 0.4); }
    for (let i = 0; i < 3; i++) { const c = cup(CUP[i], 0.75); c.position.set([0, -4.6, 4.6][i] + 1.3, [2.2, 1.1, 1.1][i], 1.2); hay.add(c); }
    /* monster trucks : voitures écrasées */
    const crush = mk('crush'), cm = [lam(0xc23b3b), lam(0x2f6fb5), lam(0x2e8b57), lam(0xd9a400), lam(0x7d7d7d)];
    [[-2.3, 0.3, 0], [0, 0.3, 0.15], [2.3, 0.3, -0.1], [-1.15, 0.85, 0], [1.15, 0.85, 0.05]].forEach(([x, y, z], i) => { const w = box(2.1, 0.5, 4.4, cm[i]); w.position.set(x, y, z); w.rotation.z = (R() - 0.5) * 0.12; crush.add(w); });
    /* particules */
    fx = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NP); fx.frustumCulled = false;
    for (let i = 0; i < NP; i++) { P.push({ i, k: '', life: 0, max: 1, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, w: 0.1, g: 0, ph: 0, r: 0, rw: 0 }); fx.setColorAt(i, cc.setHex(0xffffff)); fx.setMatrixAt(i, _m.makeTranslation(0, -50, 0)); }
    smk = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softTex(), transparent: true, depthWrite: false, color: 0xd6d6d6, opacity: 0.55 }), NS); smk.frustumCulled = false;
    for (let i = 0; i < NS; i++) { S.push({ life: 0, max: 1, x: 0, y: -50, z: 0, sz: 1, vy: 0, vx: 0, vz: 0 }); smk.setMatrixAt(i, _m.makeTranslation(0, -50, 0)); }
    scene.add(fx); scene.add(smk);
  }
  /* préparation pendant la course, par petites étapes espacées (Game.podiumTick) : d'abord la construction, puis chaque sorte de
     matériau (décors, particules, carrosseries du plateau) est compilée et dessinée seule, une fois, dans un coin de 2 × 2 pixels.
     Le premier dessin d'un programme coûte cher (surtout sans carte graphique) : une sorte par quart de seconde, jamais tout à la fois. */
  let items = null, ps = null; const doneK = new Set(), doneS = new Set();
  const kindOf = (c) => (c.kind || '') + ':' + c.lod;
  const OBC = THREE.Material.prototype.onBeforeCompile;
  const sigOf = (o, m) => [m.type, !!m.map, !!m.emissiveMap, !!m.normalMap, !!m.alphaMap, m.alphaTest > 0, m.transparent, m.side, m.vertexColors, m.flatShading, !!o.isInstancedMesh, !!o.instanceColor, m.onBeforeCompile !== OBC ? m.uuid : '', m.defines ? JSON.stringify(m.defines) : ''].join('|');
  function gather(root) {
    root.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh) return;
      for (let v = o; v; v = v.parent) if (!v.visible) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) { const k = sigOf(o, m); if (!doneS.has(k)) { doneS.add(k); items.push({ o }); } }
    });
  }
  function pending(G) { if (!items || prep <= items.length) return true; for (const c of G.cars) if (!c.absent && c.group && !doneK.has(kindOf(c))) return true; return false; }
  function prepStep(G) {
    const t0 = performance.now(), Rr = G.renderer;
    if (prep === 0) {
      build(); items = [];
      ps = new THREE.Scene(); ps.add(new THREE.HemisphereLight(0xe8f0ff, 0x3b3426, 0.95)); const l = new THREE.DirectionalLight(0xffffff, 0.8); l.position.set(8, 14, 12); ps.add(l);
      for (const k of SG) grp[k].visible = true; gather(scene); for (const k of SG) grp[k].visible = false;
    } else {
      if (prep > items.length) { const c = G.cars.find((x) => !x.absent && x.group && !doneK.has(kindOf(x))); if (!c) return; doneK.add(kindOf(c)); const n0 = items.length; gather(carCopy(c)); if (items.length === n0) { prepMs.push(Math.round(performance.now() - t0)); return; } }
      const src = items[prep - 1].o, m = src.clone(false);
      m.position.set(0, 2, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(1); if (m.isInstancedMesh) m.count = 1; m.frustumCulled = false; ps.add(m);
      cam.aspect = G.camera.aspect || 16 / 9; cam.updateProjectionMatrix(); cam.position.set(0, 4, 14); cam.lookAt(0, 2, 0);
      Rr.compile(ps, cam);
      const sz = Rr.getSize(new THREE.Vector2()); Rr.setViewport(0, 0, 2, 2); Rr.setScissor(0, 0, 2, 2); Rr.setScissorTest(true); Rr.render(ps, cam); Rr.setScissorTest(false); Rr.setViewport(0, 0, sz.x, sz.y);
      ps.remove(m);
    }
    prepMs.push(Math.round(performance.now() - t0)); prep++;
  }
  /* copie d'une voiture pour la scène (même géométrie, mêmes matériaux) */
  function carCopy(c) {
    const m = c.group.clone(true); m.visible = true;
    m.traverse((o) => {
      if (o.isLight) o.visible = false;          // phares (projecteurs) : inutiles ici
      /* audit 7 : une voiture proche de la caméra est dessinée par un maillage à squelette (roues qui tournent, 15zb-vehicules.js) ;
         sa copie gardait les os de l'original, restés sur la piste : on ne voyait que les numéros et les logos flotter. On remet la carrosserie simple. */
      else if (o.isSkinnedMesh) o.visible = false;
      else if (o.isMesh && o.geometry === c.geo) o.visible = true;
    });
    return m;
  }
  function seat(i, c, x, y, z, ry, rx) {
    if (slots[i]) { scene.remove(slots[i]); slots[i] = null; }
    if (!c || !c.group) return;
    const m = carCopy(c); m.position.set(x, y, z); m.rotation.set(rx || 0, ry, 0); scene.add(m); slots[i] = m;
  }
  /* familles : le style de célébration de la course */
  function styleOf(G) {
    const E = typeof Endu !== 'undefined' && Endu.on;
    if (E && E.cls) { const ks = new Set(G.order.filter((c) => !c.gone && !c.absent).map((c) => c.cls || 0)); if (ks.size > 1) return 'classes'; }
    return PODIUM_FAM[G.curDisc && G.curDisc.id] || 'podium';
  }
  function clsName(G, k) {
    const E = typeof Endu !== 'undefined' && Endu.on, list = E && E.cfg && E.cfg.classes || [], d = k === 0 ? G.curDisc && G.curDisc.id : list[k - 1] && list[k - 1].disc;
    const N = typeof ENDU_CLS !== 'undefined' ? ENDU_CLS : {}; return T(N[d] || (DISC[d] && DISC[d].name) || 'Classe {n}', { n: k + 1 });
  }
  const TITLE = { lane: 'ALLÉE DE LA VICTOIRE', bell: 'LA CLOCHE DU VAINQUEUR', wreck: 'ROI DE LA FERRAILLE', hay: 'TROPHÉE DE LA PELOUSE', crush: 'ROI DU TAS' };
  function bar(G, list, title) {
    const name = (c) => (c ? '#' + c.num + ' ' + escH(c.name) : '—');
    $('podTitle').textContent = title;
    $('podList').innerHTML = list.map((c, i) => (c ? '<div class="pd p' + (i + 1) + (c === G.player ? ' me' : '') + '"><b>' + (i + 1) + '</b><i style="background:' + hex6(c.color) + '"></i><span>' + name(c) + '</span></div>' : '')).join('');
  }
  function podiumSeats(list) { for (let i = 0; i < 3; i++) seat(i, list[i], X[i], H[i], 0.3, i === 1 ? 0.75 : i === 2 ? -0.75 : 0.45); }
  function showClass(G, i) {
    clsI = i; const k = cls[i]; podiumSeats(k.top);
    bar(G, k.top, T('PODIUM · {c}', { c: k.name.toUpperCase() }));
  }
  function start(G, top3, me) {
    for (let i = 0; i < 40 && pending(G); i++) prepStep(G);          // pas préparée pendant la course (course très courte, banc) : tout de suite
    G0 = G; t = 0; on = true; top = top3; meIn = me; style = styleOf(G); cls = null; clsI = -1; TT = 10;
    if (typeof Cockpit !== 'undefined') Cockpit.set(G, null);          // vue cockpit : la carrosserie du joueur redevient entière avant d'être copiée
    for (const k of SG) grp[k].visible = false;
    for (const p of P) { p.life = 0; p.y = -50; } for (const s of S) { s.life = 0; s.y = -50; }
    const g = style === 'classes' ? 'podium' : style; grp[g].visible = true;
    if (style === 'podium') podiumSeats(top3);
    else if (style === 'classes') {
      const by = {}; for (const c of G.order) { if (c.gone || c.absent) continue; const k = c.cls || 0; (by[k] = by[k] || []).push(c); }
      cls = Object.keys(by).map(Number).sort((a, b) => a - b).map((k) => ({ k, name: clsName(G, k), top: by[k].slice(0, 3) }));
      TT = Math.max(10, cls.length * 3.6 + 0.6); showClass(G, 0);
    } else if (style === 'lane') {
      seat(0, top3[0], 0, 0, 5, 0); seat(1, top3[1], -7.5, 0, -0.5, 0.5); seat(2, top3[2], 7.5, 0, -0.5, -0.5);
      const lang = (G.profile && G.profile.opt && G.profile.opt.lang) + ''; if (signLang !== lang) { signLang = lang; grp.sign.material.map = signTex(T('ALLÉE DE LA VICTOIRE')); grp.sign.material.needsUpdate = true; }
      grp.donut.material.opacity = 0; grp.bigCup.position.y = -3;
    } else if (style === 'bell') {
      seat(0, top3[0], 0, 0.4, 0, 0.4); seat(1, top3[1], -8, 0, 2.5, 0.9); seat(2, top3[2], 8, 0, 2.5, -0.9);
      grp.wreath.position.set(0, 10, 0); grp.bellPiv.rotation.z = 0;
    } else if (style === 'wreck') { seat(0, top3[0], 0, 2.78, 0, 0.5); seat(1, top3[1], -7.5, 0, 2.5, 0.8); seat(2, top3[2], 7.5, 0, 2.5, -0.8); }
    else if (style === 'hay') { seat(0, top3[0], 0, 2.2, 0, 0.5); seat(1, top3[1], -4.6, 1.1, 0.4, 0.8); seat(2, top3[2], 4.6, 1.1, 0.4, -0.8); }
    else if (style === 'crush') { seat(0, top3[0], 0, 1.1, 0, 0.5, -0.32); seat(1, top3[1], -8.5, 0, 2.5, 0.8); seat(2, top3[2], 8.5, 0, 2.5, -0.8); }
    if (style !== 'classes') bar(G, top3, style === 'podium' ? (me ? T('TU ES SUR LE PODIUM !') : T('PODIUM')) : T(TITLE[style]));
    if (style === 'podium' || style === 'classes' || style === 'hay') confetti(style === 'hay' ? GRASS : PAL, 260);
    const bg = G.scene.background; scene.background = bg && bg.isColor ? bg.clone() : new THREE.Color(0x7fb0e0);
    document.body.classList.add('podium');
    $('podGo').textContent = T('RÉSULTATS ▸');
    $('podBar').classList.add('on');
    if (me) Sound.chime();
  }
  function end() {
    if (!on) return; on = false; document.body.classList.remove('podium'); $('podBar').classList.remove('on');
    for (let i = 0; i < 3; i++) if (slots[i]) { scene.remove(slots[i]); slots[i] = null; }
  }
  const ease = (k) => 1 - (1 - k) * (1 - k);
  function update(dt) {
    if (!on) return; const t0 = t; t += dt; if (t > TT) { end(); return; }
    const at = (x) => t0 < x && t >= x, s0 = slots[0];
    /* chorégraphie de chaque style */
    if (style === 'podium' || style === 'classes') {
      let lt = t;
      if (style === 'classes') { const i = Math.min(cls.length - 1, Math.floor(t / 3.6)); if (i !== clsI) { showClass(G0, i); confetti(PAL, 90); } lt = t - i * 3.6; }
      if (lt > 0.8 && lt < (style === 'classes' ? 3 : 5)) for (let i = 0; i < 3; i++) if (slots[i] && R() < dt * 30) spray(X[i] + (i === 2 ? -0.6 : 0.6), H[i] + 1.7, 0.6, i === 2 ? -1 : i === 1 ? 1 : (R() < 0.5 ? -1 : 1));
      if (t < 6 && R() < dt * 25) confetti(PAL, 2);
    } else if (style === 'lane') {
      if (s0) {
        if (t < 3.6) { const w = 2.5 + t * 1.6; s0.rotation.y += w * dt; const a = s0.rotation.y, rx = s0.position.x - Math.sin(a) * 1.8, rz = s0.position.z - Math.cos(a) * 1.8; if (R() < dt * 34) puff(rx, 0.4, rz); grp.donut.material.opacity = Math.min(0.75, t * 0.25); }
        else { const k = ease(Math.min(1, (t - 3.6) / 1.1)); s0.position.set(0, 0.35 * k, 5 - 7.5 * k); s0.rotation.y += (0.45 + Math.PI * 2 * Math.ceil(s0.rotation.y / (Math.PI * 2)) - s0.rotation.y) * Math.min(1, dt * 3); }
      }
      if (t > 4.4) grp.bigCup.position.y = Math.min(0.35, -3 + (t - 4.4) * 4);
      if (at(4.2)) confetti(PAL, 220);
      if (t > 4.2 && t < 9 && R() < dt * 25) confetti(PAL, 2);
    } else if (style === 'bell') {
      if (s0) s0.rotation.y += dt * 0.45;
      const sw = t > 1.4 && t < 4.6 ? Math.sin((t - 1.4) * 7) * 0.45 * Math.min(1, (4.6 - t)) : 0; grp.bellPiv.rotation.z = sw;
      for (const x of [1.6, 2.3, 3.0]) if (at(x)) { if (Sound.beep) { Sound.beep(784, 0.9, 0.2); Sound.beep(1568, 0.6, 0.08); } }
      grp.wreath.position.y = t < 2.8 ? 10 : Math.max(1.85, 10 - (t - 2.8) * 7); grp.wreath.rotation.y = t * 0.45;
      if (s0) { grp.wreath.position.x = s0.position.x; grp.wreath.position.z = s0.position.z; }
      if (at(3.9)) confetti(GOLD, 240);
      if (t > 3.9 && t < 8 && R() < dt * 25) confetti(GOLD, 2);
    } else if (style === 'wreck') {
      if (t > 0.5 && t < 7) { sparks(-2.4, 0.6, 1.4); sparks(2.4, 0.6, 1.4); if (R() < dt * 6) sparks((R() - 0.5) * 7, 1.5, 1); }
      for (const x of [2, 3.5, 5]) if (at(x)) burst((R() - 0.5) * 16, 13 + R() * 4, -4);
    } else if (style === 'hay') {
      if (t < 7 && R() < dt * 30) confetti(GRASS, 3);
    } else if (style === 'crush') {
      if (s0) s0.rotation.x = -0.32 + Math.sin(t * 2.2) * 0.05;
      for (const x of [1, 1.8, 2.6, 3.4, 4.5, 5.5, 6.6]) if (at(x)) burst((R() - 0.5) * 20, 14 + R() * 5, -5 - R() * 3);
    }
    /* particules */
    for (const p of P) {
      if (p.life <= 0) continue; p.life -= dt;
      if (p.k === 'c') { p.y += p.vy * dt; p.ph += dt * 2; p.r += p.rw * dt; if (p.y < 0.05) p.life = 0; _p.set(p.x + Math.sin(p.ph) * 0.4, p.y, p.z + Math.cos(p.ph * 0.7) * 0.3); _s.set(p.w, p.w * 0.6, 1); }
      else { p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.rw * dt; if (p.y < 0.03) p.life = 0; const k = Math.max(0.2, p.life / p.max); _p.set(p.x, p.y, p.z); _s.set(p.w * k, p.w * k, 1); }
      if (p.life <= 0) { _p.set(0, -50, 0); }
      _e.set(p.r, p.r * 0.7, p.r * 0.3); _q.setFromEuler(_e); _m.compose(_p, _q, _s); fx.setMatrixAt(p.i, _m);
    }
    fx.instanceMatrix.needsUpdate = true; if (fx.instanceColor) fx.instanceColor.needsUpdate = true;
    for (let i = 0; i < NS; i++) {
      const s = S[i]; if (s.life > 0) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.sz += dt * 1.6; }
      _p.set(s.x, s.life > 0 ? s.y : -50, s.z); _s.set(s.sz, s.sz, 1); _m.compose(_p, cam.quaternion, _s); smk.setMatrixAt(i, _m);
    }
    smk.instanceMatrix.needsUpdate = true;
  }
  /* caméra : autour de la scène ; le burnout est filmé de plus près */
  function render(G) {
    const Rr = G.renderer, a = G.camera.aspect || 16 / 9, k = Math.min(1, t / 4), e = ease(k);
    let ty = 2.3, tz = 0, rad = 25 - 8 * e, hy = 6.5 - 2.4 * e, ang = 0.55 - 0.7 * e + Math.sin(t * 0.35) * 0.05;
    if (style === 'lane') { const b = t < 3.6; ty = b ? 1 : 1.6; tz = b ? 5 : -1.5; rad = b ? 15 : 19 - 3 * ease(Math.min(1, (t - 3.6) / 2)); hy = b ? 4.5 : 5.5; ang = b ? 0.9 - t * 0.25 : 0.35 + Math.sin(t * 0.3) * 0.1; }
    else if (style === 'bell') { ty = 3.2; rad = 21 - 4 * e; hy = 5.5; ang = 0.6 - 0.5 * e + Math.sin(t * 0.3) * 0.08; }
    else if (style === 'wreck') { ty = 2.8; rad = 24 - 6 * e; }
    else if (style === 'hay') { ty = 1.6; rad = 18 - 4 * e; hy = 5 - 1.5 * e; }
    else if (style === 'crush') { ty = 2.6; rad = 28 - 6 * e; hy = 6.5 - 1.5 * e; }
    if (a < 1.2) rad += 9;
    cam.aspect = a; cam.updateProjectionMatrix(); cam.position.set(Math.sin(ang) * rad, hy, tz + Math.cos(ang) * rad); cam.lookAt(0, ty, tz);
    Rr.render(scene, cam);
  }
  return { start, end, update, render, prepStep, get on() { return on; }, get style() { return style; }, get t() { return t; }, pending, get prepMs() { return prepMs.slice(); } };
})();

{
  const G = Game;
  // traces et flammes : après la fumée de chaque image
  const es = G.emitSmoke; G.emitSmoke = function (dt) { const r = es.apply(this, arguments); Skid.update(this); Backfire.update(this, dt); return r; };
  /* R10 : la surcouche de openReplay (traces effacées) est absorbée par Game.openReplay */
  /* R9 : nouvelle course (traces effacées, podium refermé) dans Game.startRace ; podium à l'arrivée dans Game.updateHud ; Entrée dans Game.onEnter */
  G.extrasStart = function () { Podium.end(); this._podDone = false; this._podPrepT = 0; Skid.clear(); };
  const podOk = (g) => { const sp = g.special; return !Duo.on && !(g.career && g.career.mgr && g.mode === 'career') && (!sp || sp.id === 'endu' || sp.id === 'derby') && (g.fieldN || g.cars.length) >= 3; };
  /* podium : trois secondes après ton arrivée, à la place du tableau (qui s'affiche ensuite) ; la scène se prépare pendant la course */
  G.podiumPrepAll = function () { let n = 0; while (podOk(this) && Podium.pending(this) && n++ < 80) Podium.prepStep(this); };          // tout d'un coup, caché par l'écran de chargement (15zk-finitions.js)
  G.podiumTick = function (dt) {
    const R = this.race;
    { const ro = $('results').classList.contains('on'); if (ro !== this._resOn) { this._resOn = ro; document.body.classList.toggle('resopen', ro); } }          // l'écran de résultats passe devant l'habillage (une classe : un sélecteur :has recalculait le style de toute la page à chaque image)
    /* préparation : derrière l'écran de chargement quand il y en a un (podiumPrepAll), sinon sur la grille et pendant le décompte,
       et pendant le tour de lancement, une étape par quart de seconde ; ce qui reste au départ se fait après les 4 premières secondes de course */
    const pre = R.state === 'grid' || R.state === 'countdown' || (R.state === 'green' && (R.rolling || R.formation));
    if ((pre || (R.state === 'green' && this.time - (R.greenTime || 0) > 4)) && !Replay.on.v && this.time - (this._podPrepT || 0) > 0.25) { this._podPrepT = this.time; if (podOk(this) && Podium.pending(this)) Podium.prepStep(this); }
    if (R.state === 'finished' && R.endT > 2.6 && !this._podDone && !Replay.on.v && !this.garageOpen) {
      this._podDone = true;
      if (podOk(this) && !(this.qm && this.player.rank > 1)) { const top = this.order.filter((c) => !c.gone || this.qm).slice(0, 3);          // élimination : le podium si tu gagnes, avec les deux derniers éliminés
        if (top.length === 3) Podium.start(this, top, top.includes(this.player)); }
    }
    Podium.update(dt);
  };
  const rd = G.render; G.render = function () { if (Podium.on && !this.cedOpen) { Podium.render(this); return; } return rd.apply(this, arguments); };
  window.addEventListener('keydown', (e) => { if (Podium.on && (e.code === 'Escape' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); Podium.end(); } }, true);
  const go = $('podGo'); if (go) go.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Podium.end(); });
}
