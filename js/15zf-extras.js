'use strict';
/* =====================================================================
   IDÉES POUR LES JOUEURS : traces de pneus, flammes d'échappement
   - Traces : les roues arrière qui glissent laissent une trace sombre sur l'asphalte (brune sur la terre), qui reste jusqu'à
     être remplacée par de nouvelles (réserve circulaire). Avant : les glissades ne laissaient qu'un son et de la fumée.
   - Flammes : au lever de pied à haute vitesse, quelques flammes sortent de l'échappement (pas sur kart, tondeuse, poids lourds ni électrique),
     avec de petites détonations pour ta voiture.
   (Les fêtes d'arrivée, autrefois ici, ont leur moteur dans 15zfa-podium.js et leurs fiches dans 15zfb à 15zfg : docs/ARRIVEES.md.)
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
      const spd = Math.hypot(c.vx, c.vz), slide = glisse(c);
      const wet = Weather.wet > 0 ? wetAt(c) : 0; c._skOn = slide > (c._skOn ? 2.3 : 3.2);          // un peu d'écart entre le début et la fin : une trace continue, pas des pointillés
      const on = c._skOn && spd > 6 && wet < 0.7 && !c.pit && !c.fpg && !(Fou.on() && Fou.zone(c.pj.s)) && Math.hypot(c.x - cp.x, c.z - cp.z) < 240;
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
  const EXH = { sprint: [[0.58, 0.45, -0.42], [-0.58, 0.45, -0.42]], midget: [[-0.5, 0.37, -0.32]], mod: [[0.73, 0.2, -0.62], [-0.73, 0.2, -0.62]] };          // sorties des voitures de terre (05v-terre.js)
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
      const sn = Math.sin(c.th), cs = Math.cos(c.th), E = engineAt(c), rz0 = -(c.hl || 2.4) + 0.05, outs = EXH[c.kind] || (REAR.has(c.kind) ? [[0, Math.max(0.45, E[1] * 0.75)]] : [[0.4, 0.3], [-0.4, 0.3]]);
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


{
  const G = Game;
  // traces et flammes : après la fumée de chaque image
  const es = G.emitSmoke; G.emitSmoke = function (dt) { const r = es.apply(this, arguments); Skid.update(this); Backfire.update(this, dt); return r; };
  /* R10 : la surcouche de openReplay (traces effacées) est absorbée par Game.openReplay */
}
