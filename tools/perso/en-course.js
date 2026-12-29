#!/usr/bin/env node
'use strict';
/* Le pilote dans sa voiture, vu de près, en vraie course (docs/PERSONNAGES.md).
   node tools/perso/en-course.js dossier kart:road,sprint:… [--q=6 --sec=3 --vues=ar,av,cote,grille] */
const L = require('../harness/lib.js'), fs = require('fs'), arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
(async () => {
  const out = process.argv[2], br = await L.browser(), { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: +arg('q', 6), qv: 3 } }) }, viewport: { width: 1280, height: 720 }, timeout: 90000 }); page.on('console', (m) => { if (m.type() === 'warning' && !/WebGL|GPU/.test(m.text())) console.log(m.text().slice(0, 300)); });
  await page.evaluate(() => Perso.load());
  for (const pr of process.argv[3].split(',')) {
    const [d, t] = pr.split(':'); await page.evaluate(([d, t]) => { const G = NASDES.Game; G.raceDiscId = d; if (t) G.trackOverride = t; G.startRace(4242); }, [d, t]); await L.sim(page, +arg('sec', 3), { drawEvery: 0 });
    const r = await page.evaluate((vues) => {
      const G = NASDES.Game, p = G.player, R = G.renderer, o = {}; G.render(); const cam = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 900), f = [Math.sin(p.th), Math.cos(p.th)], V = { ar: [-2.2, 1.7, 0.9], av: [2.3, 1.3, 0.9], cote: [0.1, 1.2, 2.3], haut: [-0.7, 2.4, 0.2], loin: [-5, 2.2, 0.4] }, h = (p.head || [0, 1, 0]);
      for (const k of vues) { if (k === 'jeu') { G.render(); } else { const [a, u, s] = V[k]; cam.position.set(p.x + f[0] * a + f[1] * s, p.y + u + h[1] - 0.8, p.z + f[1] * a - f[0] * s); cam.lookAt(p.x + f[0] * h[2] * 0.4, p.y + h[1] - 0.3, p.z + f[1] * h[2] * 0.4); R.setRenderTarget(null); R.render(G.scene, cam); } o[k] = R.domElement.toDataURL('image/jpeg', 0.9); }
      const inf = () => { R.info.autoReset = false; R.info.reset(); G.render(); const q = [R.info.render.triangles, R.info.render.calls]; R.info.autoReset = true; return q; }, avec = inf(); let t0 = performance.now(); for (let i = 0; i < 50; i++) Pilotes.step(G); const ms = (performance.now() - t0) / 50, K = G.cars.map((c) => c.pil); G.cars.forEach((c) => { if (c.pil) { c.pil.m.visible = false; c.pil = null; } }); const sans = inf(); G.cars.forEach((c, i) => { c.pil = K[i]; }); return { cout: { avec, sans, ms: +ms.toFixed(2) }, o, pil: G.cars.filter((c) => c.pil).length, n: G.cars.filter((c) => !c.absent).length, t: p.pil && p.pil.p && { H: p.pil.p.H, base: p.pil.p.base } };
    }, arg('vues', 'ar,av,cote').split(','));
    for (const k in r.o) fs.writeFileSync(out + '/' + d + '-' + k + '.jpg', Buffer.from(r.o[k].split(',')[1], 'base64')); console.log(d, r.pil + '/' + r.n, JSON.stringify(r.t), JSON.stringify(r.cout));
  }
  console.log(errs.slice(0, 3).join('\n')); await br.close(); L.close();
})();
