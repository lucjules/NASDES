#!/usr/bin/env node
'use strict';
/* Banc des commissaires (js/15z-incidents.js, place) : sur chaque circuit, un accident tous les 36es de tour, de chaque côté. On cherche le vrai sol sous les pieds du
   porteur de drapeau et de l'équipe avec un rayon lancé dans le décor construit, pas avec le calcul du jeu : le calcul prolongeait le plan de la route
   et laissait des commissaires en l'air de un à dix-huit mètres derrière les remblais et les ponts.
   Échec : plus de SEUIL mètres de vide sous les pieds. Usage : OVALIA_RAPIDE=1 node tools/harness/commissaires.js [--only=ring,viaduc] [--n=36] */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; }, SEUIL = 0.7,
  CONNUS = { riviera: 1.6, rivierag: 1.6, ring: 99 },          // cachés de la piste : au-dessus de l'eau derrière le muret du quai ; derrière le haut du virage relevé
  only = arg('only', '').split(',').filter(Boolean);
(async () => {
  let bad = 0; const br = await L.browser(), { page, errs } = await L.open(br, 'fixedres=1&seed=5', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 4, tvintro: 0, lang: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) } });
  const T = await page.evaluate(() => { const vu = {}, o = []; for (const D of DISCIPLINES) for (const t of D.tracks) if (!vu[t]) { vu[t] = 1; o.push([t, D.id]); } return o; });
  for (const [t, d] of T.filter((x) => !only.length || only.includes(x[0]))) {
    const r = await page.evaluate(([t, d, n]) => {
      const G = NASDES.Game; G.endSpecial(); G.setMode('quick'); G.raceDiscId = d; G.trackOverride = t; G.startRace(5); G.race.state = 'green'; G.scene.updateMatrixWorld(true);
      const autos = new Set(G.cars.map((c) => c.group)), M = [], dans = (m) => { for (let q = m; q; q = q.parent) if (!q.visible || autos.has(q)) return true; return false; };
      G.scene.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && m.geometry.attributes.position && !dans(m)) M.push(m); });
      const ray = new THREE.Raycaster(), bas = new THREE.Vector3(0, -1, 0), c = G.player, out = []; let nb = 0, pire = 0;
      const vide = (x, y, z) => { ray.set(new THREE.Vector3(x, y + 1.2, z), bas); ray.far = 60; let b = null; for (const m of M) { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const k = g.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); if (Math.hypot(k.x - x, k.z - z) > g.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis()) continue; const A = [].concat(m.material), S = A.map((a) => a.side); for (const a of A) a.side = 2; const h = ray.intersectObject(m, false)[0]; A.forEach((a, i) => { a.side = S[i]; }); if (h && (!b || h.distance < b.distance)) b = h; } return b ? b.distance - 1.2 : 99; };
      for (let i = 0; i < n; i++) for (const cote of [1, -1]) {
        c.pj.s = Track.total * i / n; c.pj.lat = cote * Track.HW * 0.6; Incidents.clear(G); G.time += 10; Incidents.report(G, c, 'crash', 30); const Z = Incidents.zones[0]; if (!Z) continue;
        for (const [q, x, y, z] of [['poste', Z.post.x, Z.post.y, Z.post.z]].concat(Z.crew.map((m) => ['équipe', m.x + m.ox, m.oy, m.z + m.oz]))) { const v = Math.min(vide(x, y, z), vide(x + 0.2, y, z + 0.15)); nb++;          // deux rayons, un par pied : un seul peut passer dans la couture entre deux morceaux de décor
          pire = Math.max(pire, v); out.push([q, Math.round(c.pj.s), cote, +v.toFixed(2)]); }
      }
      Incidents.clear(G); return { nb, pire: +pire.toFixed(2), out };
    }, [t, d, +arg('n', 36)]);
    const X = r.out.filter((x) => x[3] > (CONNUS[t] || SEUIL)).sort((a, b) => b[3] - a[3]); if (X.length) bad++;
    console.log((X.length ? 'ÉCHEC ' : 'ok    ') + t + ' : ' + r.nb + ' commissaires, au plus ' + r.pire + ' m de vide sous les pieds' + (X.length ? ' ; ' + X.length + ' en l\'air, ' + JSON.stringify(X.slice(0, 4)) : ''));
  }
  if (errs.length) { bad++; console.log('ÉCHEC ' + errs[0]); } await br.close(); L.close(); process.exit(bad ? 1 : 0);
})();
