#!/usr/bin/env node
'use strict';
/* Banc de rendu (refonte R12) : pour chaque (discipline, niveau graphique), une course démarre, l'IA pilote quelques secondes, puis :
   - mesure sur 60 images (update + render, chacune après avoir vidé la file de la carte graphique, hors chronomètre) : appels de dessin de TOUTES les passes (instrumentation WebGL,
     voir docs/OUTILS.md ; renderer.info ne voit que la dernière passe aux niveaux 5-6), triangles dessinés, temps CPU par image (médiane) ;
   - capture « course » (caméra de jeu) et capture « gros plan » (mode photo, trois quarts avant, sans interface).
   Usage : node tools/harness/rendu.js --out=dossier [--tag=avant] [--levels=3,4,6] [--discs=gp:road,stock:short,…] [--frames=60] [--noshots]
   Écrit rendu[-tag].json et une ligne par mesure. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', 'rendu'), tag = arg('tag', ''), levels = arg('levels', '3,4,6').split(',').map(Number), frames = +arg('frames', 60), noShots = process.argv.includes('--noshots');
const discs = arg('discs', 'gp:road,stock:short,truck:inter,indy:super,gt:roads,proto:roadl').split(',');
const W = +arg('w', 1280), H = +arg('h', 720), sec = +arg('sec', 8);
/* compteur d'appels WebGL, installé avant le jeu */
const GLC = () => {
  const C = (window.__GLC = { calls: 0, tri: 0, inst: 0 });
  for (const P of [window.WebGL2RenderingContext && WebGL2RenderingContext.prototype, window.WebGLRenderingContext && WebGLRenderingContext.prototype].filter(Boolean)) {
    const wrap = (name, f) => { const o = P[name]; if (!o) return; P[name] = function (...a) { C.calls++; f(a); return o.apply(this, a); }; };
    wrap('drawElements', (a) => { if (a[0] === 4) C.tri += a[1] / 3; });
    wrap('drawArrays', (a) => { if (a[0] === 4) C.tri += a[2] / 3; });
    wrap('drawElementsInstanced', (a) => { C.inst++; if (a[0] === 4) C.tri += (a[1] / 3) * a[4]; });
    wrap('drawArraysInstanced', (a) => { C.inst++; if (a[0] === 4) C.tri += (a[2] / 3) * a[3]; });
  }
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(), res = [];
  for (const lv of levels) for (const dt of discs) {
    const [disc, tid] = dt.split(':');
    const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: lv, qv: 3 }, meta: { tuto: 1 } }) };
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage, viewport: { width: W, height: H }, init: GLC });
    const st = await page.evaluate(([disc, tid]) => { const G = NASDES.Game; G.raceDiscId = disc; G.trackOverride = tid; G.startRace(3); return G.race.state; }, [disc, tid]);
    const r = await L.sim(page, sec, { drawEvery: 0 });
    const m = await page.evaluate((n) => {
      const G = NASDES.Game, C = window.__GLC, ms = [], calls = [], tri = [], gl = G.renderer.getContext(), px = new Uint8Array(4);
      /* le rendu logiciel prend du retard : sans attente, les images s'empilent, les appels WebGL finissent par bloquer (temps faussés)
         et la page suivante ne se charge plus. On vide la file avant chaque image mesurée, hors chronomètre */
      const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let i = 0; i < 10; i++) { G.update(1 / 60); G.render(); sync(); }          // chauffe (programmes compilés, tampons créés)
      for (let i = 0; i < n; i++) { sync(); const c0 = C.calls, t0 = C.tri, a = performance.now(); G.update(1 / 60); G.render(); ms.push(performance.now() - a); calls.push(C.calls - c0); tri.push(C.tri - t0); }
      sync();
      const med = (v) => { const s = v.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
      return { ms: +med(ms).toFixed(2), calls: med(calls), callsMax: Math.max(...calls), tri: Math.round(med(tri)), lvl: G.profile.opt.quality, body: G.player.kind, cars: G.cars.filter((c) => !c.absent).length };
    }, frames);
    const base = disc + '-L' + lv + (tag ? '-' + tag : '');
    if (!noShots) {
      await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(out, base + '-course.jpg'), type: 'jpeg', quality: 85 });
      await page.evaluate(() => { const G = NASDES.Game, c = G.player; Photo.begin(c); const ph = document.getElementById('photo'); if (ph) ph.style.visibility = 'hidden'; Photo.yaw = c.th + 0.75; Photo.pitch = 0.16; Photo.dist = c.kind === 'truck' ? 7.5 : 6; G.render(); });
      await page.waitForTimeout(100); await page.evaluate(() => NASDES.Game.render());
      await page.screenshot({ path: path.join(out, base + '-gros-plan.jpg'), type: 'jpeg', quality: 88 });
    }
    const row = Object.assign({ disc, track: tid, level: lv, start: st, errors: errs.length, err0: errs[0] || r.err || '' }, m);
    res.push(row);
    console.log(disc.padEnd(6), tid.padEnd(7), 'L' + lv, 'appels ' + String(m.calls).padStart(4) + ' (max ' + m.callsMax + ')', 'triangles ' + String(m.tri).padStart(8), 'CPU ' + m.ms + ' ms', m.body, errs.length ? 'ERREURS ' + errs[0] : '', r.err || '');
    await ctx.close();
  }
  fs.writeFileSync(path.join(out, 'rendu' + (tag ? '-' + tag : '') + '.json'), JSON.stringify(res, null, 1));
  await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });
