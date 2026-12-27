#!/usr/bin/env node
'use strict';
/* Banc de l'image (docs/IMAGE.md) : 1 · les pièces de frein ajoutées en Hyper Max restent derrière la jante, sur tous les modèles ;
   2 · autocollants et numéros éclairés comme la peinture (jamais MeshBasicMaterial) ; 3 · toits des maisons fermés vus d'en haut ;
   4 · éditeur : une route qui descend n'est jamais sous l'herbe, dans tous les décors.
   Usage : node tools/harness/image.js */
const L = require('./lib.js');
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + m); if (!c) fails.push(m); };
(async () => {
  const br = await L.browser();
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3&track=kart1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 4 }, meta: { tuto: 1 } }) }, viewport: { width: 320, height: 180 }, timeout: 120000 });
  const R = await page.evaluate(() => {
    const G = NASDES.Game; G.paused = true; G.loopOff = true; Object.defineProperty(Look, 'level', { value: 4, writable: true, configurable: true }); CarLOD.lv = 3;
    const out = { n: 0, roues: 0, bad: [], luit: [] }, bodies = [...new Set(Object.keys(MODELES).concat(Object.values(NASDES.DISC).map((d) => d.body || 'stock')))];
    for (const k of bodies) {
      const ids = (MODELES[k] || [0]).map((_, j) => j); if (!ids.length) ids.push(0);
      for (let j = Modeles.base(k); Modeles.isEra(k, j) && Modeles.get(k, j); j++) if (!ids.includes(j)) ids.push(j);
      for (const i of ids) {
        const c = new Car({ num: 7, color: 0xd62839, accent: 0xf2f4f7 }); c.mdl = i; rebuildCar(c, k, { mdl: i }); c.group.visible = true; out.n++;
        for (let q = 0; q < 3; q++) { CarDetail.frame(0); CarDetail.step(c, { x: c.x, z: c.z }); }
        const P = c.geo.attributes.position.array; c.group.updateMatrixWorld(true);
        for (const w of (c.det ? c.det.wh : [])) {
          const s = w.src, sx = Math.sign(s.x) || 1, tr = s.tr || s.y; let ext = 0;                       // face extérieure du pneu ou de la jante
          for (let o = 0; o < P.length; o += 3) if (P[o] * sx > 0 && Math.hypot(P[o + 1] - s.y, P[o + 2] - s.z) < tr * 0.95) ext = Math.max(ext, P[o] * sx);
          let piece = 0; w.g.traverse((m) => { if (!m.isMesh || !m.visible) return; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; piece = Math.max(piece, (sx > 0 ? b.max.x : -b.min.x) + w.bx * sx); });
          if (piece) { out.roues++; if (piece > ext) out.bad.push(k + ':' + i + ' roue ' + w.k + ' ' + ((piece - ext) * 100).toFixed(1) + ' cm'); }
        }
        c.group.traverse((m) => { if (m.isMesh && m.material.map && m.material.isMeshBasicMaterial && !m.material.transparent) out.luit.push(k + ':' + i); });
      }
    }
    out.decal = decalMat.type;
    /* autocollants et marques : tous les matériaux posés sur une voiture passent par decalSkin */
    for (const x of G.cars) x.group.traverse((m) => { if (m.isMesh && m.material.map && m.material.polygonOffset && m.material.isMeshBasicMaterial) out.luit.push('course ' + (x.num || '')); });
    return out;
  });
  ok(R.roues > 0 && !R.bad.length, R.n + ' modèles, ' + R.roues + ' freins ajoutés : aucun ne dépasse ' + JSON.stringify(R.bad.slice(0, 6)));
  ok(R.decal === 'MeshLambertMaterial' && !R.luit.length, 'autocollants et numéros éclairés comme la peinture ' + JSON.stringify([...new Set(R.luit)].slice(0, 6)));
  /* toits : autant de triangles tournés vers le ciel que de surface de toit, donc rien ne manque vu d'en haut */
  const T = await page.evaluate(() => {
    const G = NASDES.Game; G.setTrack('port'); const g = Paysage.kit.unit().roof;
    const p = g.attributes.position.array, I = g.index ? g.index.array : null, n = (I ? I.length : p.length / 3) / 3; let up = 0, foot = 0;
    for (let t = 0; t < n; t++) { const v = [0, 1, 2].map((k) => (I ? I[t * 3 + k] : t * 3 + k) * 3), [a, b, c] = v, ny = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]); if (ny > 1e-6) up += ny / 2; else foot -= ny / 2; }
    return { up, foot };
  });
  ok(T && T.up > 0.5 && Math.abs(T.up - T.foot) < 0.02 * T.up, 'toit des maisons fermé et tourné vers le ciel ' + JSON.stringify(T));
  for (const dec of await page.evaluate(() => CE.DECORS.map((d) => d.id || d[0] || d.k))) {
    const r = await page.evaluate((dec) => {
      const G = NASDES.Game, c = CE2.san({ id: 'u_t' + dec, name: 'Essai ' + dec, w: 16, dec, surf: 0, rel: 0, bord: 0, sd: 3, nd: [[-350, -200, 70, 0, 0], [350, -200, 80, 0, 0], [420, 150, 70, 0, -14], [60, 240, 70, 0, -20], [-300, 220, 70, 0, -8]], ps: 0 }, 'u_t' + dec);
      if (!CE2.register(c)) return { refus: 1 };
      G.setTrack(c.id); G.envGroup.updateMatrixWorld(true); const o = [], rc = new THREE.Raycaster(), D = new THREE.Vector3(0, -1, 0), f = {}; let bad = 0, n = 0;
      G.envGroup.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && m.visible) o.push(m); });
      for (let s = 0; s < Track.total; s += 45) { Track.frame(s, f); const y = Track.elevAt(s); for (const lat of [-6, 0, 6]) { rc.set(new THREE.Vector3(f.x + f.lx * lat, y + 30, f.z + f.lz * lat), D); rc.far = 60; n++; const h = rc.intersectObjects(o, false)[0]; if (!h || (h.point.y > y + Track.heightAt(f.bank || 0, lat) + 0.35 && h.point.y < y + 29)) bad++; } }
      return { bad, n };
    }, dec);
    ok(r.n > 0 && !r.bad, 'éditeur, décor ' + dec + ' : route visible ' + JSON.stringify(r));
  }
  const E = errs.filter((e) => !/tbl:REAL_LAPS/.test(e));          // le banc ajoute ses circuits de l'extérieur : l'anti-triche le voit, c'est voulu
  ok(!E.length, 'aucune erreur de page ' + (E[0] || ''));
  await br.close(); L.close(); console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
