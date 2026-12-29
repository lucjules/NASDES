#!/usr/bin/env node
'use strict';
/* Plafonds et caméra (js/09c-plafonds.js, docs/CAMERAS.md) : la voiture passe sous chaque tunnel, pont, passerelle et portique, avec toutes les vues
   de poursuite, à deux vitesses. À chaque image : rien entre la voiture et la caméra, la caméra n'est pas dans le décor, aucun saut de hauteur.
   Puis une salle fermée d'essai (toit à 3,2 m, murs), et la rediffusion dans un tunnel.
   Usage : node tools/harness/plafonds.js [--circuits=a,b] [--part=1/2] [--niveau=3] */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + m); if (!c) fails.push(m); };
(async () => {
  const br = await L.browser(), save = JSON.stringify({ v: 3, opt: { quality: +arg('niveau', 3), qv: 4, tvintro: 0, lang: 1 }, meta: { tuto: 1 } });
  const { page, errs } = await L.open(br, 'menu=1&fixedres=1&seed=4', { storage: { 'ovalia.save.v3': save }, viewport: { width: 320, height: 180 } });
  await page.evaluate(() => {
    /* triangles du décor à moins de 60 m de la piste couverte, rangés par cases : un rayon ne lit que les siens */
    window.__banc = (id) => {
      const G = NASDES.Game; G.setTrack(id); G.race.state = 'green'; const p = G.player, cam = G.camera, f = {}, r = { id, n: 0, cache: 0, saut: 0, ou: [], zones: 0 };
      const T = Track.total, bas = (s) => Plafonds.libre(s) < 99, z = []; for (let s = 0; s < T; s++) if (bas(s) && !bas(s - 1)) { let e = s; while (bas(e) && e - s < T) e++; z.push([s, e]); } if (bas(0) && !z.length) z.push([0, T]); r.zones = z.length;
      const solid = [], rc = new THREE.Raycaster(), a = new THREE.Vector3(), d = new THREE.Vector3(), box = new THREE.Box3(), pts = [];
      for (const [a0, b0] of z) for (let s = a0 - 40; s < b0 + 40; s += 10) { Track.frame(s, f); pts.push([f.x, Track.elevAt(s), f.z]); }
      const P0 = [], nr = (x, z) => { for (const q of pts) if (Math.abs(q[0] - x) < 26 && Math.abs(q[2] - z) < 26) return true; return false; }, v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      G.envGroup.traverseVisible((o) => { const m = o.material, g = o.geometry; if (!o.isMesh || o.isInstancedMesh || !g || !g.attributes.position || !m || Array.isArray(m) || m.depthWrite === false || (m.transparent && m.opacity < 0.6)) return;
        const A = g.attributes.position, X = g.index, nt = (X ? X.count : A.count) / 3; for (let t = 0; t < nt; t++) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(A, X ? X.getX(t * 3 + k) : t * 3 + k).applyMatrix4(o.matrixWorld); if (v.some((q) => nr(q.x, q.z)) || (v[0].distanceTo(v[1]) > 40 && v[0].distanceTo(v[1]) < 600)) for (const q of v) P0.push(q.x, q.y, q.z); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); r.tri = P0.length / 9;
      for (const mode of ChaseCam.modes.map((m, i) => i).filter((i) => ChaseCam.modes[i].dist)) for (const V of TRACKS[id].salle ? [12, 22] : [25, 80]) for (const [a0, b0] of z) {
        ChaseCam.mode = mode; ChaseCam.snap(); let py = null; p.hold = false;
        for (let s = a0 - 70; s < Math.min(b0, a0 + 260) + 50; s += V / 30) {
          Track.frame(s, f); p.x = f.x; p.z = f.z; p.th = f.th; p.vx = Math.sin(f.th) * V; p.vz = Math.cos(f.th) * V; p.vf = V; p.aLong = p.aLat = 0; Track.project(p.x, p.z, p.pj, s); syncCar(p, 1 / 30, null); ChaseCam.update(p, 1 / 30, cam);
          const y = cam.position.y - Track.elevAt(s); if (py != null && s > a0 - 40 && Math.abs(y - py) > 0.45) { r.saut = Math.max(r.saut, +Math.abs(y - py).toFixed(2)); } py = y;
          if (Math.round(s * 30 / V) % 2 || s < a0 - 30) continue; a.set(p.x, p.y + 1.3, p.z); d.copy(cam.position).sub(a); const l = d.length(); rc.set(a, d.normalize()); rc.near = 0.5; rc.far = l + 0.4; r.n++;
          if (rc.intersectObject(me, false).length) { r.cache++; if (r.ou.length < 4) r.ou.push([mode, V, Math.round(s), +y.toFixed(1), +Plafonds.libre(s).toFixed(1)]); }
        }
      }
      ChaseCam.mode = 0; g.dispose(); return r;
    };
  });
  const [i, n] = arg('part', '1/1').split('/').map(Number), all = await page.evaluate(() => Object.keys(TRACKS));
  const ids = arg('circuits', '') ? arg('circuits', '').split(',') : all.filter((_, k) => k % n === i - 1);
  for (const id of ids) { const r = await page.evaluate((id) => window.__banc(id), id); ok(!r.cache && !r.saut, id + ' : ' + r.zones + ' passage(s) couvert(s), ' + r.n + ' images, caméra cachée ' + r.cache + (r.saut ? ', saut ' + r.saut + ' m' : '') + (r.ou.length ? ' ' + JSON.stringify(r.ou) : '')); }
  if (i === 1) {
    const h = await page.evaluate(() => {          // une salle d'essai autour d'une piste de karting : 3,2 m sous plafond
      const G = NASDES.Game; G.setTrack('kart1'); const f = {}, p = G.player; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, e = -1e9;
      for (let s = 0; s < Track.total; s += 2) { Track.frame(s, f); x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z); e = Math.max(e, Track.elevAt(s)); }
      const m = 7, S = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, a: 0, hw: (x1 - x0) / 2 + m, hl: (z1 - z0) / 2 + m, y: e + 3.2 }, toit = new THREE.Mesh(new THREE.BoxGeometry(2 * S.hw, 0.3, 2 * S.hl), new THREE.MeshBasicMaterial()); toit.position.set(S.x, S.y + 0.15, S.z); toit.userData.salle = S; G.envGroup.add(toit); Plafonds.mesure(G.envGroup);
      const o = { n: 0, hors: 0, haut: 0, couvert: Plafonds.couvert(p.pj.s), helico: 0 }; G.race.state = 'green';
      for (const mode of ChaseCam.modes.map((q, i) => i).filter((i) => ChaseCam.modes[i].dist)) { ChaseCam.mode = mode; ChaseCam.snap(); for (let s = 0; s < Track.total; s += 0.5) { Track.frame(s, f); p.x = f.x; p.z = f.z; p.th = f.th; p.vx = Math.sin(f.th) * 15; p.vz = Math.cos(f.th) * 15; Track.project(p.x, p.z, p.pj, s); syncCar(p, 1 / 30, null); ChaseCam.update(p, 1 / 30, G.camera); const c = G.camera.position; o.n++;
        if (Math.abs(c.x - S.x) > S.hw || Math.abs(c.z - S.z) > S.hl) o.hors++; if (c.y > S.y - 0.3) o.haut++; } }
      BCam.heli(p, G.camera, 0); if (G.camera.position.y > S.y) o.helico = 1; ChaseCam.mode = 0; BCam.nodes = null; BCam.build(); o.regie = BCam.nodes.every((q) => q.alt.every((a) => a.y < S.y)); G.envGroup.remove(toit); return o;
    });
    ok(h.couvert && !h.hors && !h.haut && !h.helico && h.regie, 'salle fermée : la caméra reste entre les murs et sous le toit ' + JSON.stringify(h));
  }
  ok(!errs.length, 'aucune erreur ' + errs.slice(0, 3).join(' ; '));
  await br.close(); console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE'); process.exit(fails.length ? 1 : 0);
})();
