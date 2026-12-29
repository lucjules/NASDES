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
  let mesh = null, pos, col, wr = 0, lo = 1e9, hi = -1, cap = N, used = 0, tw = 0, all = null;          // tw : segments écrits depuis le départ (flashback)          // used : segments déjà écrits (seuls ceux-là sont dessinés ; avant, les 1 800 l'étaient dès le départ)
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
  function clear() { tw = 0; all = null; if (!mesh) return; col.fill(0); wr = 0; lo = 0; hi = N - 1; used = 0; mesh.geometry.setDrawRange(0, 0); }
  /* flashback (15zzl-flashback.js) : les traces laissées après l'instant choisi s'effacent */
  const hide = (k) => { for (let j = 1; j <= k; j++) { const q = ((wr - j + cap) % cap) * 16; for (let v = 0; v < 4; v++) col[q + v * 4 + 3] = 0; } };
  function fbLoad(t0) {
    fbShow(null); const k = Math.min(Math.max(0, tw - t0), cap); tw = t0; if (!mesh || !k) return;
    hide(k); wr = (wr - k + cap) % cap; lo = 0; hi = cap - 1; send();
  }
  /* pendant qu'on choisit l'instant : les traces d'après sont cachées, sans être perdues (null : tout remontrer) */
  function fbShow(t0) {
    if (!mesh || (t0 == null && !all)) return;
    if (all) col.set(all); else all = col.slice();
    if (t0 == null) all = null; else hide(Math.min(Math.max(0, tw - t0), cap));
    lo = 0; hi = cap - 1; send();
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
      const spd = Math.hypot(c.vx, c.vz), slide = Math.abs(sideSpeed(c));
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
    send();
  }
  function send() {
    if (hi >= lo) {
      const P = mesh.geometry.attributes.position, C = mesh.geometry.attributes.color;
      if (P.addUpdateRange) { P.clearUpdateRanges(); C.clearUpdateRanges(); P.addUpdateRange(lo * 12, (hi - lo + 1) * 12); C.addUpdateRange(lo * 16, (hi - lo + 1) * 16); }          // n'envoie que la partie modifiée
      else if (P.updateRange) { P.updateRange.offset = lo * 12; P.updateRange.count = (hi - lo + 1) * 12; C.updateRange.offset = lo * 16; C.updateRange.count = (hi - lo + 1) * 16; }
      P.needsUpdate = true; C.needsUpdate = true; lo = 1e9; hi = -1;
    }
  }
  return { init, clear, update, get mesh() { return mesh; }, fbSnap: () => tw, fbLoad, fbShow };
})();

/* ---------- flammes d'échappement au lever de pied ---------- */
const Backfire = (() => {
  const NONE = new Set(['kart', 'mower', 'fe', 'heavy']);          // poids lourds : un diesel ne crache pas de flammes, il fume (06-fx.js)
  const REAR = new Set(['f1', 'fr', 'fs', 'indy', 'hyper', 'proto', 'gp']);          // échappement central et haut (monoplaces, prototypes)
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
   Finitions, lot 6 : les pilotes sont là, en combinaison aux couleurs de leur voiture : ils saluent, prennent leur coupe, la lèvent, puis sabrent
   le champagne (docs/PUBLIC-ET-STANDS.md). Leurs voitures, vides, sont garées devant eux, avec leurs mécaniciens. Avant : les voitures
   étaient sur les marches, et il n'y avait personne.
   La scène est préparée pendant la course, en plusieurs images (construction, programmes, premier dessin) :
   plus d'image figée au moment où elle s'ouvre (avant : 270 ms environ). */
const PODIUM_FAM = { stock: 'lane', truck: 'lane', late: 'lane', legends: 'lane', smod: 'lane', retro: 'lane', dirt: 'lane', sprint: 'lane', midget: 'lane', indy: 'bell', derby: 'wreck', mower: 'hay', monster: 'crush' };
const Podium = (() => {
  let scene = null, cam = null, t = 0, on = false, G0 = null, style = 'podium', TT = 10, top = [], meIn = false, cls = null, clsI = -1, prep = 0, signLang = '';
  const slots = [null, null, null], grp = {}, prepMs = [], SG = ['podium', 'lane', 'bell', 'wreck', 'hay', 'crush'];          // SG : un décor par style
  const BZ = 4.7, STG = 1.2, H = [0.85, 0.55, 0.35], X = [0, -1.8, 1.8], PZ = -4.2, COLS = ['#ffd23f', '#cfd6e0', '#d68b4f'], CUP = [0xf2c037, 0xd3dae4, 0xc98a4a];
  const R = Math.random;
  const numTex = (n, colr) => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = colr; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(0,0,0,.72)'; g.font = '900 96px "Arial Black",Impact,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 128, 70); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const box = (w, h, d, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.castShadow = k.receiveShadow = true; return k; };
  /* trophée : socle, pied, coupe, deux anses */
  function cup(col, s) {
    const g = new THREE.Group(), m = lam(col, { emissive: col, emissiveIntensity: 0.18 });
    const base = box(0.7, 0.18, 0.7, lam(0x222833)); base.position.y = 0.09; g.add(base);
    const pts = [[0, 0.18], [0.2, 0.18], [0.07, 0.3], [0.06, 0.62], [0.16, 0.7], [0.36, 0.92], [0.42, 1.3], [0.38, 1.3], [0.3, 0.98], [0, 0.9]].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), m));
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 12, Math.PI), m); h.position.set(sx * 0.4, 1.08, 0); h.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(h); }
    g.scale.setScalar(s); g.traverse((o) => { o.castShadow = true; }); return g;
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
  function puff(x, y, z) { const s = S[si]; si = (si + 1) % NS; Object.assign(s, { x, y, z, life: 1.1 + R() * 0.5, max: 2, sz: 0.5 + R() * 0.5, vy: 0.8 + R() * 0.6, vx: (R() - 0.5) * 1.2, vz: (R() - 0.5) * 1.2 }); }
  const PAL = [0xffd23f, 0xff4d6d, 0x4db5ff, 0x38e07b, 0xffffff, 0xc99bff, 0xff9f1c], GOLD = [0xffd23f, 0xfff1b0, 0xffffff, 0xf2c037], GRASS = [0x3f9e3a, 0x6cc24a, 0x2f7d32, 0x9ad65c, 0xd9e86a];
  const pick = (a) => a[Math.floor(R() * a.length)];
  const confetti = (pal, n) => { for (let i = 0; i < n; i++) spawn('c', (R() - 0.5) * 22, 9 + R() * 9, (R() - 0.5) * 9 + 1, 0, -(1.6 + R() * 1.6), 0, 9, 0.12, pick(pal), 0); };
  const spray = (x, y, z, dx, dz) => { for (let i = 0; i < 2; i++) spawn('b', x, y, z, dx * (1.5 + R() * 2) + (R() - 0.5), 1.6 + R() * 2, dz * (1.5 + R() * 2) + (R() - 0.5), 1.1, 0.05, pick([0xfff6d5, 0xffe9a8, 0xffffff]), 7); };
  const sparks = (x, y, z) => { for (let i = 0; i < 3; i++) spawn('b', x, y, z, (R() - 0.5) * 6, 3 + R() * 6, (R() - 0.5) * 6, 0.75, 0.07, pick([0xffb020, 0xffe066, 0xff7a1a]), 12); };
  const burst = (x, y, z) => { const col = pick([0xff4d6d, 0x4db5ff, 0x38e07b, 0xffd23f, 0xc99bff]); for (let i = 0; i < 70; i++) { const a = R() * Math.PI * 2, b = Math.acos(2 * R() - 1), v = 5 + R() * 2; spawn('b', x, y, z, Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v, Math.sin(b) * Math.sin(a) * v, 1.7, 0.14, R() < 0.2 ? 0xffffff : col, 2.5); } };

  /* soleil de la scène ; ses ombres couvrent 20 m, seulement si le niveau graphique a des ombres */
  function sunOf(sh) { const sun = new THREE.DirectionalLight(0xfff4e2, 0.75 * LUX); sun.position.set(7, 14, 11); if (sh) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -11; c.right = c.top = 11; c.near = 2; c.far = 40; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; } return sun; }
  /* les pilotes et leurs mécaniciens : personnages articulés communs (06c-figures.js) ; une coupe et une bouteille par pilote */
  let drv = null, crw = null; const cups = [], bots = [], act = [null, null, null], fans = [], FO = {}, hA = new THREE.Vector3(), hB = new THREE.Vector3(), ss = smooth01;
  function bottle() {
    const pts = [[0, 0], [0.043, 0], [0.045, 0.02], [0.045, 0.17], [0.017, 0.25], [0.017, 0.32], [0.02, 0.32], [0.02, 0.335], [0, 0.335]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 12), lam(0x1f5a34, { emissive: 0x0a2413 }))); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.03, 0.1, 12), lam(0xf2c037)), l = new THREE.Mesh(new THREE.CylinderGeometry(0.0465, 0.0465, 0.08, 12), lam(0xf6efdc)); f.position.y = 0.285; l.position.y = 0.1; g.add(f, l); return g;
  }
  /* marques du panneau de fond : celles des trois premiers, en quinconce, celle du vainqueur la plus présente */
  let wallAds = null;
  function brands() {
    if (!wallAds) return; for (const m of [...wallAds.children]) { m.geometry.dispose(); wallAds.remove(m); }
    const L = [0, 1, 0, 2].map((i) => (top[i] || top[0] || G0.player).spo || [0]), S = Marques.sheet(false);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const x = -3.36 + c * 1.68 + (r & 1 ? 0.4 : -0.4), y = STG + 0.55 + r * 0.8, B = L[(r * 2 + c) % 4], k = B[(r + c) % Math.min(2, B.length)]; if (Math.abs(x) <= 3.45) S.q(k, [x - 0.72, y - 0.24, 0], [x + 0.72, y - 0.24, 0], [x + 0.72, y + 0.24, 0], [x - 0.72, y + 0.24, 0]); }
    const m = S.mesh('mur'); m.position.set(0, 0, PZ - 1.64); m.receiveShadow = true; wallAds.add(m);
  }
  /* un pilote : at (x, y, z, direction), t0 (début), mode : 'pod' (salut, coupe, champagne), 'cup' (salut, coupe), 'clap' (il applaudit), 'bell' (il sonne la cloche, puis la coupe) */
  function actor(i, c, x, y, z, yaw, mode, t0) {
    if (!c) { act[i] = null; return; } const L = c.livery || {}, suit = L.suit >= 0 ? L.suit : c.color;
    act[i] = { x, y, z, yaw, mode, t0: t0 || 0, suit, acc: c.accent, br: (c.spo || [-1])[0], skin: Fig.SKIN[(c.id * 7 + 1) % Fig.SKIN.length], cap: L.hc1 >= 0 ? L.hc1 : c.accent };
  }
  const fan = (c, x, y, z, yaw) => { if (c && fans.length < crw.N) fans.push({ c, x, y, z, yaw, ph: R() * 6, sp: 6 + R() * 2.5 }); };
  function poseDriver(i, dt) {
    const a = act[i], cup0 = cups[i], bot = bots[i]; cup0.visible = bot.visible = false; if (!a || t < a.t0) { drv.off(i); return; }
    const u = (t - a.t0) * (style === 'classes' ? 1.9 : 1), w = Math.sin(u * 7.5 + i), jump = i === 0 ? 0.13 : 0.05; let aL = -0.12, aR = -0.12, eL = 0.2, eR = 0.2, lean = 0, hip = 0.86, hop = 0, yaw = a.yaw, look = 0, out = 0.1, lL = 0.03, lR = -0.03, hold = '';
    const wave = () => { aR = -2.75 + w * 0.12; eR = 0.35 + w * 0.3; aL = -0.2; yaw += Math.sin(u * 0.9) * 0.25; };
    const v = a.mode === 'bell' ? u - 4.2 : u;
    if (a.mode === 'clap') { const k = Math.abs(Math.sin(u * 8 + i)); aL = aR = -1.15; eL = eR = 1.0; out = 0.16 + 0.3 * k; }
    else if (a.mode === 'bell' && v < 0) { if (u < 1.3) wave(); else { const k = Math.sin((u - 1.4) * 7); aL = aR = -2.85 + 0.3 * Math.max(0, k); eL = eR = 0.15 + 0.6 * Math.max(0, k); out = 0.02; look = -0.35; hip = 0.86 - 0.05 * Math.max(0, k); lean = 0.05; } }
    else if (v < 0.9) wave();
    else if (v < 1.9) { const k = v < 1.4 ? ss((v - 0.9) / 0.5) : 1 - ss((v - 1.4) / 0.5); hold = v < 1.4 ? 'sol' : 'cup'; lean = 1.05 * k; hip = 0.86 - 0.2 * k; lL = lR = -0.5 * k; aL = aR = v < 1.4 ? -0.12 - 1.1 * k : -1.22 - 1.5 * (1 - k); eL = eR = 0.25; out = 0.03; look = 0.2 * k; }
    else if (v < 5 || a.mode !== 'pod') { hold = 'cup'; aL = aR = -2.72 - 0.1 * Math.sin(u * 5); eL = eR = 0.2; out = 0.04; look = -0.25; hop = Math.max(0, Math.sin(u * 6.2 + i)) * jump; yaw += Math.sin(u * 0.8 + i) * 0.35; }
    else if (v < 5.8) { const k = Math.sin(ss((v - 5) / 0.8) * Math.PI); hold = v < 5.4 ? 'cup' : 'sol2'; aL = aR = v < 5.4 ? -2.72 + 1.5 * k : -0.9 * k - 0.3; lean = 0.95 * k; hip = 0.86 - 0.18 * k; lL = lR = -0.45 * k; eL = eR = 0.25; out = 0.03; }
    else if (v < 6.7) { hold = 'bot'; aL = -1.35 + Math.sin(u * 26) * 0.12; aR = -1.2 + Math.sin(u * 26) * 0.12; eL = eR = 0.95; out = 0.22; }
    else if (v < 9.6) { hold = 'jet'; aL = -1.75; aR = -1.55; eL = eR = 0.6; out = 0.3; lean = -0.08; yaw += (i === 1 ? 1 : i === 2 ? -1 : Math.sin(u * 2.2)) * 0.75 + Math.sin(u * 3.1) * 0.25; hop = Math.max(0, Math.sin(u * 6)) * 0.04; }
    else { hold = 'sol2'; wave(); }
    Object.assign(FO, { x: a.x, y: a.y + hop, z: a.z, yaw, hip, lean, look, lL, lR, kL: undefined, kR: undefined, aL, aR, eL, eR, out, turn: 0, suit: a.suit, pants: a.suit, acc: a.acc, br: a.br, helm: -1, capCol: a.cap, skin: a.skin }); drv.set(i, FO); drv.hand(i, 0, hA); drv.hand(i, 1, hB);
    /* la coupe : au pied du pilote, dans ses mains (tenue sous la vasque), puis reposée ; la bouteille : dans ses mains */
    if (a.mode !== 'clap') {
      cup0.visible = true; cup0.rotation.set(0, yaw, 0);
      if (hold === 'cup') cup0.position.copy(hA).add(hB).multiplyScalar(0.5).y -= 0.3 * cup0.scale.y / 0.5;
      else { const f = hold === 'sol' || !hold ? 0.36 : 0.3, sd = hold === 'sol' || !hold ? 0 : i === 2 ? -0.5 : 0.5; cup0.position.set(a.x + Math.sin(a.yaw) * f + Math.cos(a.yaw) * sd, a.y, a.z + Math.cos(a.yaw) * f - Math.sin(a.yaw) * sd); }
      if (hold === 'bot' || hold === 'jet') {
        bot.visible = true; bot.position.copy(hB); const tl = hold === 'jet' ? 0.85 : 0.35; bot.rotation.set(tl, yaw, 0, 'YXZ');
        if (hold === 'jet') { const sx = Math.sin(yaw), sz = Math.cos(yaw); if (R() < dt * 55) spray(hB.x + sx * 0.25, hB.y + 0.22, hB.z + sz * 0.25, sx, sz); }
      }
    }
  }
  function people(dt) {
    for (let i = 0; i < 3; i++) poseDriver(i, dt);
    for (let k = 0; k < crw.N; k++) {
      const f = fans[k]; if (!f) { crw.off(k); continue; } const s = Math.sin(t * f.sp + f.ph), up = Math.sin(t * 0.9 + f.ph) > -0.35;
      Object.assign(FO, { x: f.x, y: f.y + (up ? Math.max(0, s) * 0.1 : 0), z: f.z, yaw: f.yaw, hip: 0.86, lean: 0, look: -0.15, lL: 0.04, lR: -0.04, kL: undefined, kR: undefined, aL: up ? -2.7 + s * 0.2 : -1.15, aR: up ? -2.8 - s * 0.2 : -1.15, eL: up ? 0.25 : 1, eR: up ? 0.2 : 1, out: up ? 0.12 : 0.16 + 0.3 * Math.abs(s), turn: 0, suit: f.c.color, pants: 0x1f2633, acc: f.c.accent, br: (f.c.spo || [-1])[0], helm: -1, capCol: f.c.accent, skin: Fig.SKIN[(k * 3 + f.c.id) % Fig.SKIN.length] });
      crw.set(k, FO);
    }
    drv.flush(); crw.flush();
  }
  function build(sh, rich) {
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.5, 400);
    scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x6a6458, 0.62 * LUX));          // LUX : avant, les lumières étaient trois fois trop faibles, la scène était presque noire
    scene.add(sunOf(sh));
    const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), lam(0x4b515c)); floor.receiveShadow = true; scene.add(floor);
    // fond : mur de stand et bandeau de sponsors
    const wall = box(80, 9, 0.6, lam(0x1c2740)); wall.position.set(0, 4.5, -9); scene.add(wall);
    { const S = Marques.sheet(false); for (let k = 0; k < 6; k++) { const x = -17.5 + k * 7; S.q(k * 4 + 1, [x - 3.3, 5.3, -8.68], [x + 3.3, 5.3, -8.68], [x + 3.3, 7.5, -8.68], [x - 3.3, 7.5, -8.68]); } scene.add(grp.ads = new THREE.Group()); grp.ads.add(S.mesh('net')); }
    const mk = (k) => { const g = new THREE.Group(); g.visible = false; scene.add(g); grp[k] = g; return g; };
    /* podium à 3 marches et trophées (aussi pour l'endurance, une classe après l'autre) */
    const pod = mk('podium');
    const stage = box(8.4, STG, 3.4, lam(0x232c42)); stage.position.set(0, STG / 2, PZ); pod.add(stage);
    const lip = box(8.5, 0.09, 3.5, lam(0xd9dde4)); lip.position.set(0, STG - 0.02, PZ); pod.add(lip);
    const chk = (w, h, txt) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g = c.getContext('2d'); for (let i = 0; i < 43; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) & 1 ? '#11151f' : '#f4f6fa'; g.fillRect(i * 24, j * 24, 24, 24); } g.fillStyle = '#0b1020'; g.fillRect(300, 0, 424, 96); g.fillStyle = '#ffd23f'; g.font = 'italic 900 70px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 512, 52); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: srgbTex(new THREE.CanvasTexture(c)) })); };
    const fr = chk(8.4, 0.79, 'OVALIA'); fr.position.set(0, STG / 2 - 0.02, PZ + 1.71); pod.add(fr);
    /* panneau de fond : cadre, fronton et marques en quinconce */
    const back = box(8.4, 4.3, 0.2, lam(0xf1f3f7)); back.position.set(0, STG + 2.15, PZ - 1.75); pod.add(back);
    const top0 = box(8.9, 0.86, 0.34, lam(0x11182a)); top0.position.set(0, STG + 4.55, PZ - 1.72); pod.add(top0);
    const ti = chk(8.5, 0.72, 'PODIUM'); ti.position.set(0, STG + 4.55, PZ - 1.54); pod.add(ti);
    for (const sx of [-1, 1]) { const q = box(0.26, STG + 4.6, 0.26, lam(0x2b3448)); q.position.set(sx * 4.35, (STG + 4.6) / 2, PZ - 1.7); pod.add(q); }
    wallAds = new THREE.Group(); pod.add(wallAds);
    for (let i = 0; i < 3; i++) {
      const side = lam(0xe4e8ee), front = new THREE.MeshLambertMaterial({ map: numTex(i + 1, COLS[i]) }), b = box(1.7, H[i], 1.5, [side, side, lam(0x39435a), side, front, side]); b.position.set(X[i], STG + H[i] / 2, PZ); pod.add(b);
    }
    for (let i = 0; i < 3; i++) { const c = cup(CUP[i], 0.5 - i * 0.05), b = bottle(); c.visible = b.visible = false; scene.add(c, b); cups.push(c); bots.push(b); }
    drv = Fig.pool(3, true, false); crw = Fig.pool(12, rich, true); for (const p of [drv, crw]) { p.add(scene); for (const im of p.meshes) im.castShadow = true; }
    /* allée de la victoire : plateau à damier, portique, traces du burnout */
    const lane = mk('lane');
    const ck = document.createElement('canvas'); ck.width = ck.height = 128; { const g = ck.getContext('2d'); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#1b2233' : '#e9edf5'; g.fillRect(i * 16, j * 16, 16, 16); } }
    const ckt = new THREE.CanvasTexture(ck); ckt.wrapS = ckt.wrapT = THREE.RepeatWrapping; ckt.repeat.set(4, 3);
    const plat = box(12, 0.35, 8, [lam(0x2a3246), lam(0x2a3246), new THREE.MeshLambertMaterial({ map: ckt }), lam(0x2a3246), lam(0xffd23f), lam(0x2a3246)]); plat.position.set(0, 0.175, -2.5); lane.add(plat);
    for (const sx of [-1, 1]) { const post = box(0.5, 6, 0.5, lam(0xffd23f)); post.position.set(sx * 6.5, 3, -6); lane.add(post); }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.7, 0.4), new THREE.MeshBasicMaterial({ color: 0xffffff })); sign.position.set(0, 6.2, -6); lane.add(sign); grp.sign = sign;
    const donut = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.9, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0 })); donut.position.set(0, 0.02, 5); lane.add(donut); grp.donut = donut;
    /* cloche du vainqueur (monoplaces d'ovale) : plateau tournant, portique doré, cloche, couronne de lauriers */
    const bell = mk('bell');
    const tt = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.2, 0.4, 40), lam(0x232a3a)); tt.position.y = 0.2; bell.add(tt);
    const tr = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.08, 6, 48).rotateX(Math.PI / 2), lam(0xffd23f)); tr.position.y = 0.41; bell.add(tr);
    for (const sx of [-1, 1]) { const post = box(0.26, 4.7, 0.26, lam(0xf2c037)); post.position.set(sx * 1.9, 2.35, BZ); bell.add(post); }
    const beam = box(4.3, 0.3, 0.3, lam(0xf2c037)); beam.position.set(0, 4.8, BZ); bell.add(beam);
    const bpiv = new THREE.Group(); bpiv.position.set(0, 4.62, BZ); bell.add(bpiv); grp.bellPiv = bpiv;
    const bpts = [[0, 0], [0.25, -0.05], [0.42, -0.5], [0.55, -1.1], [0.85, -1.45], [0.8, -1.5], [0, -1.35]].map(([x, y]) => new THREE.Vector2(x, y));
    const bm = new THREE.Mesh(new THREE.LatheGeometry(bpts, 24), lam(0xf2c037, { emissive: 0x6b4a00, emissiveIntensity: 0.35, side: THREE.DoubleSide })); bm.scale.setScalar(0.72); bm.castShadow = true; bpiv.add(bm);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.55, 6), lam(0xd9c9a0)); rope.position.y = -1.7; bpiv.add(rope);
    const wr = new THREE.Group(); const leaf = lam(0x2f7d32);
    wr.add(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.2, 8, 28).rotateX(Math.PI / 2), leaf));
    const flw = [lam(0xff4d6d), lam(0xffd23f)];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), flw[i % 2]); f.position.set(Math.cos(a) * 0.95, 0.18, Math.sin(a) * 0.95); wr.add(f); }
    wr.scale.setScalar(0.3); bell.add(wr); grp.wreath = wr;
    /* derby : tas de ferraille */
    const wreck = mk('wreck'), rust = [lam(0x7a4a2a), lam(0x5b5f66), lam(0x8a8f96), lam(0x6b3b22), lam(0x45505e)];
    [[-3.2, 0.5, 0.4], [-1.05, 0.5, -0.3], [1.1, 0.5, 0.35], [3.25, 0.5, -0.2], [-2.1, 1.45, 0], [2.1, 1.45, 0.1], [0, 2.3, 0]].forEach(([x, y, z], i) => {
      const w = box(4.2, 0.95, 1.9, rust[i % rust.length]); w.position.set(x, y, z); w.rotation.set((R() - 0.5) * 0.25, Math.PI / 2 + (R() - 0.5) * 0.5, (R() - 0.5) * 0.3); wreck.add(w);
    });
    /* tondeuses : bottes de foin en podium */
    const hay = mk('hay');
    const bale = (x, y, z) => { const b = Paille.one('round', 1.1, 1.5); b.rotation.y = Math.PI / 2; b.castShadow = b.receiveShadow = true; b.position.set(x, y, z); hay.add(b); };
    for (const x of [-1.15, 0, 1.15]) { bale(x, 0.55, 0); bale(x, 1.65, 0); }
    for (const x of [-0.6, 0.6]) { bale(x - 3.1, 0.55, 0.2); bale(x + 3.1, 0.55, 0.2); }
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
      const sh = Rr.shadowMap.enabled; build(sh, G.sceneryLevel() >= 1); items = [];
      ps = new THREE.Scene(); ps.add(new THREE.HemisphereLight(0xe8f0ff, 0x6a6458, 0.62 * LUX)); ps.add(sunOf(sh));
      for (const k of SG) grp[k].visible = true; for (const o of cups.concat(bots)) o.visible = true; gather(scene); for (const o of cups.concat(bots)) o.visible = false; for (const k of SG) grp[k].visible = false;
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
  /* la voiture garée, sans personne au volant : construite après l'arrivée, une à la fois (parkStep, appelé avant la célébration) ; à défaut, la copie */
  const parked = new Map();
  function parkStep(G, list) {
    for (const c of list) {
      if (parked.has(c)) continue; let g = null; const lv = CarLOD.lv, lg = HEAD_LOG;
      try { CarLOD.park = { off: -1 }; const k = new Car({ num: c.num, color: c.color, accent: c.accent }); k.idx = c.idx; k.tm = c.tm; k.comp = c.comp; k.spoFix = c.spo; rebuildCar(k, c.kind, Object.assign({}, c.livery, { mdl: c.mdl }));
        if (k.brakeMesh) k.brakeMesh.visible = false; k.bodyMesh.material = c.bodyMesh.material; g = k.group; g.traverse((o) => { if (o.isLight) o.visible = false; if (o.isMesh) o.castShadow = o === k.bodyMesh; }); k.bodyMesh.receiveShadow = true; } catch (e) { console.warn(e); } finally { CarLOD.park = null; CarLOD.lv = lv; HEAD_LOG = lg; }
      parked.set(c, g); return;
    }
  }
  const drop = () => { for (const g of parked.values()) if (g) g.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); parked.clear(); };
  const high = (c) => { const b = new THREE.Box3().setFromObject(parked.get(c) || c.group); return b.max.y - b.min.y; };
  const long = (c) => { const g = c.bodyMesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); return (g.boundingBox.max.z - g.boundingBox.min.z) / 2; };          // demi-longueur de la voiture
  function seat(i, c, x, y, z, ry, rx, driven) {
    if (slots[i]) { scene.remove(slots[i]); slots[i] = null; }
    if (!c || !c.group) return;
    const m = !driven && parked.get(c) || carCopy(c); m.visible = true; m.position.set(x, y, z); m.rotation.set(rx || 0, ry, 0); scene.add(m); slots[i] = m;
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
  function podiumSeats(list) {
    fans.length = 0; const tall = list.some((c) => c && high(c) > 1.9);          // trop hautes pour rester devant les marches : une de chaque côté
    if (tall) { seat(0, list[0], -7.6, 0, -2.4, 0.5); seat(1, list[1], 7.6, 0, -2.4, -0.5); seat(2, null); }
    else { const z = (c) => (c ? Math.min(2.7, long(c)) - 0.4 : 0), w = list[0] && long(list[0]) < 1.4 ? 2.4 : 3.7; seat(0, list[0], 0, 0, z(list[0]), 0); seat(1, list[1], -w, 0, z(list[1]) - 0.5, 0.3); seat(2, list[2], w, 0, z(list[2]) - 0.5, -0.3); }          // l'arrière au même endroit, du kart à la monoplace
    for (let i = 0; i < 3; i++) { actor(i, list[i], X[i], STG + H[i], PZ - 0.05, i === 1 ? 0.12 : i === 2 ? -0.12 : 0, 'pod'); if (list[i]) for (let k = 0; k < 4; k++) fan(list[i], (i === 0 ? (k - 1.5) * 0.95 : X[i] * 2.05 + (k - 1.5) * 0.8) , 0, i === 0 ? -0.9 : -1.6 - (k & 1) * 0.5, Math.PI + (i === 0 ? (k - 1.5) * 0.1 : X[i] * 0.2)); }
  }
  function showClass(G, i) {
    clsI = i; const k = cls[i]; podiumSeats(k.top);
    bar(G, k.top, T('PODIUM · {c}', { c: k.name.toUpperCase() }));
  }
  function start(G, top3, me) {
    for (let i = 0; i < 40 && pending(G); i++) prepStep(G);          // pas préparée pendant la course (course très courte, banc) : tout de suite
    for (let i = 0; i < 3; i++) parkStep(G, top3); fans.length = 0; act.fill(null);
    G0 = G; t = 0; on = true; top = top3; meIn = me; brands(); style = styleOf(G); cls = null; clsI = -1; TT = 10;
    if (typeof Cockpit !== 'undefined') Cockpit.set(G, null);          // vue cockpit : la carrosserie du joueur redevient entière avant d'être copiée
    for (const k of SG) grp[k].visible = false;
    for (const p of P) { p.life = 0; p.y = -50; } for (const s of S) { s.life = 0; s.y = -50; }
    const g = style === 'classes' ? 'podium' : style; grp[g].visible = true; if (grp.ads) { grp.ads.visible = g !== 'podium'; grp.ads.position.y = g === 'lane' ? -2.7 : 0; }          // le podium a son propre panneau de fond
    if (style === 'podium') podiumSeats(top3);
    else if (style === 'classes') {
      const by = {}; for (const c of G.order) { if (c.gone || c.absent) continue; const k = c.cls || 0; (by[k] = by[k] || []).push(c); }
      cls = Object.keys(by).map(Number).sort((a, b) => a - b).map((k) => ({ k, name: clsName(G, k), top: by[k].slice(0, 3) }));
      TT = Math.max(10, cls.length * 3.6 + 0.6); showClass(G, 0);
    } else if (style === 'lane') {
      seat(0, top3[0], 0, 0, 5, 0, 0, true); seat(1, top3[1], -7.5, 0, -0.5, 0.5); seat(2, top3[2], 7.5, 0, -0.5, -0.5);
      actor(0, top3[0], 2.5, 0.35, 0.4, 0.25, 'cup', 4.9); actor(1, top3[1], -5.4, 0, 1.7, 0.9, 'clap'); actor(2, top3[2], 5.6, 0, 1.9, -0.9, 'clap');
      for (let k = 0; k < 6; k++) fan(top3[0], -2.6 + k * 0.72 + (k > 2 ? 4.4 : 0) * 0.55, 0.35, -5.4 - (k & 1) * 0.5, 0.1);
      const lang = (G.profile && G.profile.opt && G.profile.opt.lang) + ''; if (signLang !== lang) { signLang = lang; grp.sign.material.map = signTex(T('ALLÉE DE LA VICTOIRE')); grp.sign.material.needsUpdate = true; }
      grp.donut.material.opacity = 0;
    } else if (style === 'bell') {
      seat(0, top3[0], 0, 0.4, 0, 0.4); seat(1, top3[1], -8, 0, 2.5, 0.9); seat(2, top3[2], 8, 0, 2.5, -0.9);
      actor(0, top3[0], 0, 0, BZ - 0.12, 0.1, 'bell'); actor(1, top3[1], -5.2, 0, 3.4, 0.8, 'clap'); actor(2, top3[2], 5.2, 0, 3.4, -0.8, 'clap'); for (let k = 0; k < 6; k++) fan(top3[0], (k < 3 ? -4.4 : 2.6) + (k % 3) * 0.85, 0, 1.9 + (k & 1) * 0.5, k < 3 ? 0.9 : -0.9);
      grp.wreath.position.set(0, 10, 0); grp.bellPiv.rotation.z = 0;
    } else if (style === 'wreck') { seat(0, top3[0], 0, 2.78, 0, 0.5); seat(1, top3[1], -7.5, 0, 2.5, 0.8); seat(2, top3[2], 7.5, 0, 2.5, -0.8); actor(0, top3[0], -0.1, 2.76 + high(top3[0]), -0.15, 0.2, 'cup'); actor(1, top3[1], -4.7, 0, 3.6, 0.7, 'clap'); actor(2, top3[2], 4.7, 0, 3.6, -0.7, 'clap'); for (let k = 0; k < 4; k++) fan(top3[0], -3 + k * 2, 0, 3.6 + (k & 1) * 0.5, Math.PI + (k - 1.5) * -0.2); }
    else if (style === 'hay') { seat(0, top3[0], 0, 0, 2.6, 0.5); seat(1, top3[1], -3.3, 0, 2.5, 0.8); seat(2, top3[2], 3.3, 0, 2.5, -0.8); for (let i = 0; i < 3; i++) actor(i, top3[i], [0, -3.1, 3.1][i], [2.2, 1.1, 1.1][i], i ? 0.2 : 0, 0, 'cup'); for (let k = 0; k < 6; k++) fan(top3[k % 3], (k < 3 ? -6.2 : 5) + (k % 3) * 0.8, 0, 1 + (k & 1) * 0.5, k < 3 ? 0.9 : -0.9); }
    else if (style === 'crush') { seat(0, top3[0], 0, 1.1, 0, 0.5, -0.32); seat(1, top3[1], -8.5, 0, 2.5, 0.8); seat(2, top3[2], 8.5, 0, 2.5, -0.8); actor(0, top3[0], 2.9, 0, 4.2, 0, 'cup'); actor(1, top3[1], -4.9, 0, 4.4, 0.5, 'clap'); actor(2, top3[2], 5.7, 0, 4.6, -0.5, 'clap'); for (let k = 0; k < 4; k++) fan(top3[0], -3.4 + k * 0.8, 0, 4.4 + (k & 1) * 0.4, 0.5); }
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
    drop();
  }
  const ease = (k) => 1 - (1 - k) * (1 - k);
  function update(dt) {
    if (!on) return; const t0 = t; t += dt; if (t > TT) { end(); return; }
    const at = (x) => t0 < x && t >= x, s0 = slots[0];
    /* chorégraphie de chaque style */
    if (style === 'podium' || style === 'classes') {
      if (style === 'classes') { const i = Math.min(cls.length - 1, Math.floor(t / 3.6)); if (i !== clsI) { showClass(G0, i); for (const a of act) if (a) a.t0 = i * 3.6; confetti(PAL, 90); } }
      if (t < 6 && R() < dt * 25) confetti(PAL, 2);
    } else if (style === 'lane') {
      if (at(4.6) && s0) { const p = s0.position.clone(), r = s0.rotation.y; seat(0, top[0], p.x, p.y, p.z, r); }          // la fumée retombe : le pilote est descendu
      if (s0) {
        if (t < 3.6) { const w = 2.5 + t * 1.6; s0.rotation.y += w * dt; const a = s0.rotation.y, rx = s0.position.x - Math.sin(a) * 1.8, rz = s0.position.z - Math.cos(a) * 1.8; if (R() < dt * 22) puff(rx, 0.4, rz); grp.donut.material.opacity = Math.min(0.75, t * 0.25); }
        else if (slots[0]) { const s0 = slots[0], k = ease(Math.min(1, (t - 3.6) / 1.1)); s0.position.set(0, 0.35 * k, 5 - 7.5 * k); s0.rotation.y += (0.45 + Math.PI * 2 * Math.ceil(s0.rotation.y / (Math.PI * 2)) - s0.rotation.y) * Math.min(1, dt * 3); }
      }
      if (at(4.2)) confetti(PAL, 220);
      if (t > 4.2 && t < 9 && R() < dt * 25) confetti(PAL, 2);
    } else if (style === 'bell') {
      const sw = t > 1.4 && t < 4.6 ? Math.sin((t - 1.4) * 7) * 0.45 * Math.min(1, (4.6 - t)) : 0; grp.bellPiv.rotation.z = sw;
      for (const x of [1.6, 2.3, 3.0]) if (at(x)) { if (Sound.beep) { Sound.beep(784, 0.9, 0.2); Sound.beep(1568, 0.6, 0.08); } }
      grp.wreath.position.set(0, t < 3.4 ? 10 : Math.max(1.47, 10 - (t - 3.4) * 9), BZ - 0.12); grp.wreath.rotation.y = t < 4.3 ? t : 4.3;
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
    people(dt);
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
    if (style === 'podium' || style === 'classes') { const z = ease(clamp((t - 1) / 4, 0, 1)); ty = 2.3 + 0.75 * z; tz = -3.2 - 0.9 * z; rad = 17 - 9 * z; hy = 4.6 - 1.2 * z; ang = 0.6 - 0.62 * e + Math.sin(t * 0.35) * 0.09; }
    if (style === 'lane') { const b = t < 3.6; ty = b ? 2 : 2.6; tz = b ? 5 : -1.5; rad = b ? 11.5 : 19 - 3 * ease(Math.min(1, (t - 3.6) / 2)); hy = b ? 3 : 5.5; ang = b ? 0.9 - t * 0.25 : 0.35 + Math.sin(t * 0.3) * 0.1; }
    else if (style === 'bell') { ty = 2.1; tz = 2.6; rad = 16 - 5 * e; hy = 3.6 - 0.9 * e; ang = 0.6 - 0.4 * e + Math.sin(t * 0.3) * 0.08; }
    else if (style === 'wreck') { ty = 2.6; rad = 20 - 5 * e; hy = 5.2 - 1.2 * e; }
    else if (style === 'hay') { ty = 1.8; rad = 15 - 4.5 * e; hy = 5 - 1.5 * e; }
    else if (style === 'crush') { ty = 2.6; rad = 24 - 7 * e; hy = 5.5 - 1.8 * e; }
    if (a < 1.2) rad *= 1.55;
    cam.aspect = a; cam.updateProjectionMatrix(); cam.position.set(Math.sin(ang) * rad, hy, tz + Math.cos(ang) * rad); cam.lookAt(0, ty, tz);
    Rr.render(scene, cam);
  }
  return { start, end, update, render, prepStep, parkStep, get on() { return on; }, get style() { return style; }, get t() { return t; }, pending, get prepMs() { return prepMs.slice(); } };
})();

{
  const G = Game;
  // traces et flammes : après la fumée de chaque image
  const es = G.emitSmoke; G.emitSmoke = function (dt) { const r = es.apply(this, arguments); Skid.update(this); Backfire.update(this, dt); return r; };
  /* R10 : la surcouche de openReplay (traces effacées) est absorbée par Game.openReplay */
  /* R9 : nouvelle course (traces effacées, podium refermé) dans Game.startRace ; podium à l'arrivée dans Game.updateHud ; Entrée dans Game.onEnter */
  G.extrasStart = function () { Podium.end(); Comptoir.end(); this._podDone = false; this._podPrepT = 0; Skid.clear(); };
  const podOk = (g) => { const sp = g.special; return !Duo.on && !Soiree.now() && !(g.career && g.career.mgr && g.mode === 'career') && (!sp || sp.id === 'endu' || sp.id === 'derby') && (g.fieldN || g.cars.length) >= 3; };
  /* podium : trois secondes après ton arrivée, à la place du tableau (qui s'affiche ensuite) ; la scène se prépare pendant la course */
  G.podiumPrepAll = function () { let n = 0; while (podOk(this) && Podium.pending(this) && n++ < 80) Podium.prepStep(this); };          // tout d'un coup, caché par l'écran de chargement (15zk-finitions.js)
  G.podiumTick = function (dt) {
    const R = this.race;
    { const ro = $('results').classList.contains('on'); if (ro !== this._resOn) { this._resOn = ro; document.body.classList.toggle('resopen', ro); } }          // l'écran de résultats passe devant l'habillage (une classe : un sélecteur :has recalculait le style de toute la page à chaque image)
    /* préparation : derrière l'écran de chargement quand il y en a un (podiumPrepAll), sinon sur la grille et pendant le décompte,
       et pendant le tour de lancement, une étape par quart de seconde ; ce qui reste au départ se fait après les 4 premières secondes de course */
    const pre = R.state === 'grid' || R.state === 'countdown' || (R.state === 'green' && (R.rolling || R.formation));
    if ((pre || (R.state === 'green' && this.time - (R.greenTime || 0) > 4)) && !Replay.on.v && this.time - (this._podPrepT || 0) > 0.25) { this._podPrepT = this.time; if (podOk(this) && Podium.pending(this)) Podium.prepStep(this); }
    if (R.state === 'finished' && !this._podDone && R.endT > 0.6 && podOk(this) && !Replay.on.v && this.time - (this._podPrepT || 0) > 0.5) { this._podPrepT = this.time; Podium.parkStep(this, this.order.filter((c) => !c.gone || c.finished).slice(0, 3)); }          // les voitures garées, une par demi-seconde
    if (Soiree.now()) { Comptoir.arrivee(this); return; }          // soirée en salle : tout se fête au comptoir (15zzzl-comptoir.js)
    if (R.state === 'finished' && R.endT > 2.6 && !this._podDone && !Replay.on.v) {
      this._podDone = true;
      if (podOk(this) && !(this.qm && (this.qm.id === 'inv' ? !this.qm.last || this.qm.top || this.qm.duel : this.player.rank > 1))) { const top = this.order.filter((c) => !c.gone || c.finished || this.qm).slice(0, 3);          // élimination : le podium si tu gagnes, avec les deux derniers éliminés
        if (top.length === 3) Podium.start(this, top, top.includes(this.player)); }
    }
    Podium.update(dt);
  };
  const rd = G.render; G.render = function () { if (Podium.on && !this.cedOpen) { Podium.render(this); return; } return rd.apply(this, arguments); };
  window.addEventListener('keydown', (e) => { if (Podium.on && (e.code === 'Escape' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); Podium.end(); } }, true);
  const go = $('podGo'); if (go) go.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Podium.end(); });
}
