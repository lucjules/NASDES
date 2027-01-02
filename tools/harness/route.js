#!/usr/bin/env node
'use strict';
/* Banc de la route (docs/RELIEF.md) : sur chaque circuit, un rayon tiré vers le bas tous les 12 m, au milieu et près des deux bords,
   doit toucher la route en premier (ni herbe ni décor par-dessus, ni trou), et la couche de gomme doit suivre le tracé.
   Bosses : aucune sur le goudron, sauf hauteur minuscule ; la voiture se couche sur la pente au même instant qu'elle monte.
   --circuits=traces : tous les petits, grands tracés et chicanes (05sd-traces.js) ; --sens=inv : à l'envers. Objets répétés (arbres, immeubles, panneaux) : aucun
   ne doit couvrir la route à hauteur de voiture.
   Usage : node tools/harness/route.js [--part=1/2] [--circuits=a,b|traces] [--sens=inv] [--niveau=3] */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + m); if (!c) fails.push(m); };
(async () => {
  const br = await L.browser(), q = +arg('niveau', 3), save = JSON.stringify({ v: 3, opt: { quality: q, qv: 4 }, meta: { tuto: 1 } });
  const { page } = await L.open(br, 'menu=1&fixedres=1&seed=4', { storage: { 'ovalia.save.v3': save }, viewport: { width: 320, height: 180 } });
  const [i, n] = arg('part', '1/1').split('/').map(Number);
  const CI = arg('circuits', ''), sens = arg('sens', ''), ids = (CI && CI !== 'traces' ? CI.split(',') : await page.evaluate((t) => (t ? Object.keys(TRACES).flatMap((l) => Object.keys(TRACES[l].v).map((k) => l + '_' + k)) : Object.keys(TRACKS)), CI === 'traces')).filter((_, k) => k % n === i - 1).map((t) => t + (sens ? '_' + sens : ''));
  for (const id of ids) {
    const r = await page.evaluate((id) => {
      const G = NASDES.Game, f = {}, ray = new THREE.Raycaster(), bas = new THREE.Vector3(0, -1, 0), o = new THREE.Vector3(), out = { id, n: 0, dessus: 0, trou: 0, ou: [], obj: 0 };
      G.setTrack(id); G.envGroup.updateMatrixWorld(true);
      /* triangles du décor rangés par cases de 24 m : bien plus rapide que de laisser le lancer de rayon tout parcourir */
      const C = 24, B = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), pts = [];
      for (let s = 0; s < Track.total; s += 12) { Track.frame(s, f); for (const lat of [0, -Track.HW + 1, Track.HW - 1]) { const x = f.x + f.lx * lat, z = f.z + f.lz * lat; pts.push({ s, lat, x, z, y: Track.elevAt(s) + Track.heightAt(f.bank || 0, lat), d: [] }); } }
      for (const p of pts) { const k = Math.floor(p.x / C) + '_' + Math.floor(p.z / C); if (!B.has(k)) B.set(k, []); B.get(k).push(p); }
      G.envGroup.traverse((m) => {
        if (!m.isMesh || m.isInstancedMesh || !m.visible || !m.geometry.attributes.position || m.material.transparent) return;
        const P = m.geometry.attributes.position, I = m.geometry.index, nt = (I ? I.count : P.count) / 3;
        for (let t = 0; t < nt; t++) {
          const g = (v, k) => v.fromBufferAttribute(P, I ? I.getX(t * 3 + k) : t * 3 + k).applyMatrix4(m.matrixWorld); g(a, 0); g(b, 1); g(c, 2);
          const D = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(D) < 1e-7) continue;
          const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z);
          const voir = (L) => { for (const p of L) { if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue; const u = ((b.z - c.z) * (p.x - c.x) + (c.x - b.x) * (p.z - c.z)) / D, v = ((c.z - a.z) * (p.x - c.x) + (a.x - c.x) * (p.z - c.z)) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; p.d.push(u * a.y + v * b.y + (1 - u - v) * c.y - p.y); } };
          if ((x1 - x0) * (z1 - z0) > 4e5) { voir(pts); continue; }
          for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) { const L = B.get(i + '_' + j); if (L) voir(L); }
        }
      });
      { const M = new THREE.Matrix4(), I = new THREE.Matrix4(), v = new THREE.Vector3(), E = new THREE.Box3();          // objets répétés : un point de la route, 1,2 m au-dessus du sol, dans la boîte de l'un d'eux
        G.envGroup.traverse((m) => { if (!m.isInstancedMesh || !m.visible || m.material.transparent) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox;
          for (let k = 0; k < m.count; k++) { m.getMatrixAt(k, M); M.premultiply(m.matrixWorld); if (Math.abs(M.determinant()) < 1e-9) continue; E.copy(bb).applyMatrix4(M); I.copy(M).invert(); for (let i = Math.floor(E.min.x / C); i <= Math.floor(E.max.x / C); i++) for (let j = Math.floor(E.min.z / C); j <= Math.floor(E.max.z / C); j++) for (const p of B.get(i + '_' + j) || []) { v.set(p.x, p.y + 1.2, p.z).applyMatrix4(I); if (bb.containsPoint(v)) { out.obj++; if (out.ou.length < 4) out.ou.push(['objet', Math.round(p.s), +p.lat.toFixed(1), (m.name || m.geometry.type) + ' ' + bb.max.toArray().map((x) => x.toFixed(1))]); } } } }); }
      for (const p of pts) { out.n++; const sur = p.d.filter((d) => d > 0.12 && d < 2.6), la = p.d.some((d) => Math.abs(d) <= 0.12);          // 2,6 m et plus : passerelle, tunnel, pont
        if (sur.length) { out.dessus++; if (out.ou.length < 4) out.ou.push([p.s, +p.lat.toFixed(1), +Math.max(...sur).toFixed(2)]); } if (!la) { out.trou++; if (out.ou.length < 4) out.ou.push(['trou', p.s, +p.lat.toFixed(1)]); } }
      return out;
    }, id);
    ok(!r.dessus && !r.trou && !r.obj, id + ' : ' + r.n + ' points, route cachée ' + r.dessus + ', absente ' + r.trou + (r.obj ? ', objets ' + r.obj : '') + (r.ou.length ? ' ' + JSON.stringify(r.ou) : ''));
  }
  /* la voiture, avancée à 55 m/s sur le circuit : sa pente est celle de la route, et la seule bosse courte admise est sur la terre ou en rallycross */
  const D = await page.evaluate((ids) => { const G = NASDES.Game, f = {}, p = G.player, r = []; for (const id of ids) { const d = TRACKS[id]; if (d.bumps && d.bumps.length && d.surface !== 'dirt' && !d.mixed) r.push([id, 'bosse sur le goudron']);
    Track.configure(d); if (!Track.raised() || d.jumps) continue; let e = 0, at = 0; p.hold = false; for (let s = 0; s < Track.total; s += 55 / 60) { Track.frame(s, f); p.x = f.x; p.z = f.z; p.th = f.th; Track.project(p.x, p.z, p.pj, s); syncCar(p, 1 / 60, null);
      const L = p.hl * 0.6, v = Math.abs(Math.atan((Track.elevAt(s + L) - Track.elevAt(s - L)) / (2 * L)) + p.vp - p.vb) * 57.3; if (v > e) { e = v; at = s; } } if (e > 0.5) r.push([id, +e.toFixed(1), Math.round(at)]); } return r; }, ids);
  ok(!D.length, 'la voiture se couche sur la pente sans retard, aucune bosse sur le goudron ' + JSON.stringify(D));
  await br.close(); console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE'); process.exit(fails.length ? 1 : 0);
})();
