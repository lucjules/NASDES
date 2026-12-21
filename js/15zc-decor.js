'use strict';
/* =====================================================================
   9zc. AUDIT JOUEUR · Lot 5 : décor
   - Formule électrique : les circuits en ville d'abord (avant : le premier ressemblait à un stade) ;
   - Hyper Max (avant : presque pareil que « Bas ») : touffes d'herbe en 3D qui bougent au vent, drapeaux qui flottent
     au-dessus des tribunes, flashs d'appareils photo dans la foule. Hyper garde un décor dense, sans ces détails.
   ===================================================================== */
if (typeof DISC !== 'undefined' && DISC.fe) {
  const pref = ['urbain', 'city', 'port', 'corniche'], rk = (t) => { const k = pref.indexOf(t); return k < 0 ? 99 : k; };
  DISC.fe.tracks.sort((a, b) => rk(a) - rk(b));
}

const Decor = (() => {
  const U = { uTime: { value: 0 } };
  let group = null, built = '';
  /* ---------- touffe : 5 brins fins en éventail, base sombre et pointe claire (la couleur vient de l'instance) ---------- */
  let TUFT = null;
  function tuftGeo() {
    if (TUFT) return TUFT;
    const pos = [], col = [], nor = [];
    for (let k = 0; k < 5; k++) {
      const a = k * 1.2566 + 0.3, lean = 0.08 + (k % 2) * 0.08, h = 0.28 + (k % 3) * 0.11, w = 0.05, cx = Math.cos(a), cz = Math.sin(a), px = -cz * w, pz = cx * w;
      pos.push(-px, 0, -pz, px, 0, pz, cx * lean, h, cz * lean);
      col.push(0.68, 0.74, 0.6, 0.68, 0.74, 0.6, 1.3, 1.26, 1.04);
      for (let j = 0; j < 3; j++) nor.push(0, 1, 0);          // éclairées comme le sol
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return (TUFT = g);
  }
  /* matériau qui ondule : amplitude proportionnelle à la hauteur du sommet (position.y), phase selon la place de l'instance */
  function swayMat(opts, amp, freq, along) {
    const m = new THREE.MeshLambertMaterial(opts); m.userData.grain = true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = U.uTime;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.17;' +
          (along ? ' transformed.z += sin(uTime * ' + freq + ' - position.x * 2.6 + ph) * ' + amp + ' * position.x; transformed.y += sin(uTime * ' + (freq * 0.7).toFixed(2) + ' + position.x * 1.7 + ph) * 0.05 * position.x; }'
            : ' transformed.x += sin(uTime * ' + freq + ' + ph) * ' + amp + ' * position.y; transformed.z += cos(uTime * ' + (freq * 0.8).toFixed(2) + ' + ph * 1.3) * ' + (amp * 0.6).toFixed(3) + ' * position.y; }'));
    };
    return m;
  }
  const grassy = () => { const P = Track.def.pal || {}, c = P.grass ? P.grass[0] : 0x3aa25b, r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; return g > r * 1.15 && g > b * 1.15 && P.trees !== 'none' && Track.def.surface !== 'ice' && !Track.dirt; };
  function lakeHit(x, z) {
    const d = Track.def; if (d.id === 'roval' || d.noLake || d.id === 'road') return false;
    const lr = clamp(Track.R1 * 0.3, 22, 60); return (x / (lr * 2.3 + 3)) ** 2 + (z / (lr + 3)) ** 2 < 1;
  }
  /* ---------- touffes d'herbe en 3D, le long de la piste, par tronçons de 160 m (ceux hors champ ne sont pas dessinés) ---------- */
  function tufts(G) {
    if (!grassy()) return;
    const HW = Track.HW, AO = Track.def.apronOuter || 0, E = Track.wallLat - 0.5, zone = typeof pitFootprint === 'function' ? pitFootprint() : null;
    const bands = [[Track.apronLat + 0.7, Track.infLat - 0.6, 7], [E - 26, E - 9.5, 4]];
    if (AO > 0) bands.push([Track.wallLat + 0.8, -(HW + AO + 0.7), 4]);
    const P = Track.def.pal || {}, g1 = new THREE.Color(P.grass ? P.grass[0] : 0x3aa25b), g2 = new THREE.Color(P.grass ? P.grass[1] : 0x349655), C = new THREE.Color();
    const f = {}, pj = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), mat = swayMat({ vertexColors: true, side: THREE.DoubleSide }, 0.18, 1.9, false);
    const CH = 160, step = 1.0, chunks = new Map();
    const stands = (s) => { for (const z of Track.stands) if (Track.wrap(s - z[0]) <= z[1] - z[0]) return true; return false; };
    for (let k = 0, n = Math.floor(Track.total / step); k < n; k++) {
      const s = k * step; Track.frame(s, f); const sn = Math.sin(f.th), cs = Math.cos(f.th);
      if ((typeof trackBridge === 'function' && trackBridge(s)) || (typeof trackTunnel === 'function' && trackTunnel(s))) continue;
      for (let bi = 0; bi < bands.length; bi++) {
        const [a, b, per] = bands[bi]; if (b - a < 0.6) continue;
        for (let r = 0; r < per; r++) {
          const lat = a + (b - a) * hash2(k * 7 + r, bi * 31 + 3), ds = (hash2(k * 5 + r, bi * 17 + 9) - 0.5) * step;
          if (bi === 1 && stands(s)) continue;
          const x = f.x + f.lx * lat + sn * ds, z = f.z + f.lz * lat + cs * ds;
          if (Track.gravelAt(s, lat) || (Track.def.rails && Barriers.runoff(s, lat)) || Track.inPit(s, lat) || (zone && zone(x, z)) || lakeHit(x, z)) continue;
          Track.project(x, z, pj, s); if (Math.abs(pj.lat) < HW + 1.5 || (Math.abs(Track.wrapDelta(pj.s, s)) > 40 && Math.abs(pj.lat) < Track.apronLat + 1)) continue;          // pas sur une autre portion de route
          const y = Track.heightAt(f.bank || 0, lat) + decorLift(x, z), sc = 0.9 + hash2(k + r * 13, bi + 41) * 1.0;
          Q.setFromAxisAngle(Y, hash2(k, r + bi * 5) * 6.28); M.compose(V.set(x, y, z), Q, S.set(sc, sc * (0.8 + hash2(r, k) * 0.5), sc));
          const key = Math.floor(s / CH); let L = chunks.get(key); if (!L) chunks.set(key, L = []);
          C.copy(hash2(k, r * 3 + bi) < 0.5 ? g1 : g2).multiplyScalar(0.92 + hash2(k * 3, r + 7) * 0.3); L.push(M.clone(), C.clone());
        }
      }
    }
    for (const L of chunks.values()) {
      const n = L.length / 2, m = new THREE.InstancedMesh(tuftGeo(), mat, n);
      for (let i = 0; i < n; i++) { m.setMatrixAt(i, L[i * 2]); m.setColorAt(i, L[i * 2 + 1]); }
      m.computeBoundingSphere(); m.receiveShadow = true; m.userData.noLift = true; group.add(m);
    }
  }
  /* ---------- drapeaux au-dessus du fond des tribunes : mât + toile qui flotte ---------- */
  let FLAG = null;
  function flags() {
    const N = Math.round(Track.total / 2.5), ds = Track.total / N, lat0 = Track.wallLat - 0.5 - 30, f = {}, L = [];
    for (const [a, b, t] of Track.stands) {
      for (let s = a + 6; s < b - 4; s += 16) {          // audit 8 (lot F3) : au bord haut de chaque type de tribune (toit, garde-corps, bâche, haut du talus, toit d'immeuble)
        const e = typeof Tribunes !== 'undefined' ? Tribunes.edge(s) : { lat: lat0 - t * 1.8 - 1.5, y: t * 1.15 + 4 + 1.3 }; if (!e) continue;
        Track.frame(s, f); const x = f.x + f.lx * e.lat, z = f.z + f.lz * e.lat; L.push([x, e.y + decorLift(x, z), z, f.th]); }
    }
    if (!L.length) return;
    if (!FLAG) { FLAG = new THREE.PlaneGeometry(2.6, 1.5, 10, 2); FLAG.translate(1.3, 0, 0); }
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 6, 6).translate(0, 3, 0), new THREE.MeshLambertMaterial({ color: 0xb8bec8 }), L.length);
    const cloth = new THREE.InstancedMesh(FLAG, swayMat({ side: THREE.DoubleSide }, 0.22, 6.5, true), L.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), C = new THREE.Color();
    const COLS = [0xd62839, 0x2f6fd6, 0xf2c230, 0xffffff, 0x2e9e55, 0xf07a1e, 0x8a4fd0, 0x18a8b8];
    const wind = typeof Weather !== 'undefined' && (Weather.windX || Weather.windZ) ? Math.atan2(-Weather.windZ, Weather.windX) : 0.6;          // la toile part dans le sens du vent
    L.forEach(([x, y, z], i) => {
      M.compose(V.set(x, y, z), Q.identity(), S1); pole.setMatrixAt(i, M);
      Q.setFromAxisAngle(Y, wind + (hash2(i, 3) - 0.5) * 0.4); M.compose(V.set(x, y + 5.1, z), Q, S1); cloth.setMatrixAt(i, M); cloth.setColorAt(i, C.setHex(COLS[i % COLS.length]));
    });
    for (const m of [pole, cloth]) { m.computeBoundingSphere(); m.userData.noLift = true; group.add(m); }
  }
  /* (re)construit le décor Hyper Max quand le circuit change ; caché hors Hyper Max (on ne reconstruit pas pour passer d'Hyper à Hyper Max) */
  function sync(G) {
    if (!G.envGroup || !Track.def) return;
    const want = G.sceneryLevel && G.sceneryLevel() >= 3, key = Track.def.id + '|' + (G.trackId || '') + '|' + (Track.total | 0) + '|' + (G.worldLevel || 0) + '|' + (G.pitKey || '');
    if (!want) { if (group) group.visible = false; return; }
    if (key !== built || !group || !group.parent) {
      if (group && group.parent) group.parent.remove(group);
      group = new THREE.Group(); group.name = 'decorMax'; built = key;
      const t0 = performance.now(); try { tufts(G); flags(); } catch (e) { /* décor facultatif */ } Decor.ms = Math.round(performance.now() - t0);
      G.envGroup.add(group);
    }
    group.visible = typeof Look !== 'undefined' && Look.level >= 4;
  }
  return { sync, U };
})();

/* foule 3D (Hyper) : en Hyper Max, quelques flashs d'appareils photo, surtout quand la course est lancée */
if (typeof CROWD_U !== 'undefined') CROWD_U.uFlash = { value: 0 };
{
  const bc = typeof buildCrowd === 'function' ? buildCrowd : null;
  if (bc) buildCrowd = function (arr) {
    const m = bc(arr), mat = m.userData.mat || m.material, ob = mat.onBeforeCompile;          // refonte R15 : un groupe de morceaux qui partagent la matière
    mat.onBeforeCompile = (sh) => {
      ob(sh); sh.uniforms.uFlash = CROWD_U.uFlash;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uFlash;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\nif (uFlash > 0.0) { float fh = fract(sin(dot(vec3(instanceMatrix[3].xz, floor(uTime * 5.0)), vec3(12.9898, 78.233, 37.719))) * 43758.5453); if (fh > 1.0 - 0.004 * uFlash && position.y > 0.6) vColor.xyz = vec3(9.0); }\n#endif');
    };
    return m;
  };
}

{
  const G = Game;
  G.decorStep = function (dt) {          // refonte R14 : appelé par Game.step (ancienne surcouche)
    Decor.U.uTime.value += dt;
    if (typeof CROWD_U !== 'undefined' && CROWD_U.uFlash) { const R = this.race; CROWD_U.uFlash.value = Look.level >= 4 ? (R.state === 'green' ? 1 : R.state === 'finished' ? 2.5 : 0.4) : 0; }
  };
  const rd = G.render; if (rd) G.render = function () { Decor.sync(this); return rd.apply(this, arguments); };
}
