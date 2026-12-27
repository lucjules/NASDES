#!/usr/bin/env node
'use strict';
/* Vues de conduite (js/09-camera.js, js/15zzzn-vues.js, docs/CAMERAS.md), dans les 25 disciplines :
   A. chaque vue montre la route devant (le centre bas de l'image touche la piste, pas la carrosserie), ne tremble pas, et reste hors de la caisse ;
   B. la touche Caméra passe par toutes les vues, sans TV ni Hélico ; regarder derrière et sur les côtés tourne la vue du bon côté, puis elle revient ;
   C. réglages de chaque vue : le panneau s'ouvre en pause, change la caméra tout de suite, une seule vue à la fois, gardés après rechargement ;
      une ancienne sauvegarde en TV ou Hélico revient en poursuite.
   Usage : node tools/harness/vues.js [--disc=gp,kart] [--part=1/2] */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + m); if (!c) fails.push(m); };
const save = (o) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 4, qualy: 0, tvintro: 0, lang: 1 }, o), meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) });
(async () => {
  const br = await L.browser(), { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: save({}), viewport: { width: 640, height: 360 } });
  const [i, n] = arg('part', '1/1').split('/').map(Number), ONLY = arg('disc', '');
  const D = (await page.evaluate(() => NASDES.DISCIPLINES.map((d) => [d.id, d.tracks[0]]))).filter((d, k) => (ONLY ? ONLY.split(',').includes(d[0]) : k % n === i - 1));
  for (const [d, t] of D) {
    const r = await page.evaluate(([d, t]) => {
      const G = NASDES.Game, p = G.player, cam = G.camera, f = {}, rc = new THREE.Raycaster(), out = [], w = new THREE.Vector3(); G.raceDiscId = d; G.trackOverride = t; G.startRace(5); G.race.state = 'green'; G.paused = true;
      for (const m of ChaseCam.ORDER) {
        ChaseCam.mode = m; ChaseCam.snap(); let road = 0, k = 0, near = 9, jit = 0; const A = []; p.hold = false;
        for (let j = 0; j < 90; j++) {
          const s = Track.total * 0.3 + j * 0.6; Track.frame(s, f); p.x = f.x; p.z = f.z; p.th = f.th; p.vx = Math.sin(f.th) * 36; p.vz = Math.cos(f.th) * 36; p.vf = 36; Track.project(p.x, p.z, p.pj, s); syncCar(p, 1 / 60, null); ChaseCam.update(p, 1 / 60, cam); cam.updateMatrixWorld(); p.group.updateMatrixWorld(true);
          cam.getWorldDirection(w); if (j > 30) A.push([Math.atan2(w.x, w.z), Math.asin(w.y)]); if (j < 40 || j % 10) continue; k++;
          rc.near = 0; rc.far = 60; rc.setFromCamera({ x: 0, y: -0.12 }, cam); if (!rc.intersectObject(p.bodyMesh, false).length && rc.ray.direction.y < 0.02) road++;
          if (m >= 2 && m !== 3) for (const x of [-0.5, 0, 0.5]) { rc.setFromCamera({ x, y: 0 }, cam); const h = rc.intersectObject(p.bodyMesh, false)[0]; if (h) near = Math.min(near, h.distance); }
        }
        for (let q = 1; q < A.length - 1; q++) for (const e of [0, 1]) jit = Math.max(jit, Math.abs(normAngle(A[q + 1][e] - 2 * A[q][e] + A[q - 1][e])));
        out.push([m, +(road / k).toFixed(2), +near.toFixed(2), +(jit * 57.3).toFixed(2)]);
      }
      ChaseCam.mode = 0; return out;
    }, [d, t]);
    const bad = r.filter((x) => (x[0] !== 3 && x[0] > 1 && x[1] < 1) || x[2] < 0.12 || x[3] > 0.6); ok(!bad.length, d + ' : sept vues ' + JSON.stringify(bad.length ? bad : r.map((x) => x[3])));
  }
  if (i === 1) {
    const b = await page.evaluate(() => {
      const G = NASDES.Game, p = G.player, cam = G.camera, S = Input.state, w = new THREE.Vector3(), o = { noms: [] }; G.paused = false; ChaseCam.mode = 0; for (let k = 0; k < 7; k++) o.noms.push(ChaseCam.next()); o.tour = ChaseCam.mode === 0 && new Set(o.noms).size === 7 && !/TV|Hélico/.test(o.noms.join());
      p.vx = Math.sin(p.th) * 30; p.vz = Math.cos(p.th) * 30; const ang = () => { cam.getWorldDirection(w); return normAngle(Math.atan2(w.x, w.z) - p.th); }, run = () => { for (let k = 0; k < 90; k++) ChaseCam.update(p, 1 / 60, cam); };
      o.vue = {}; for (const m of ChaseCam.ORDER) { ChaseCam.mode = m; ChaseCam.snap(); S.back = false; S.lookX = 0; run(); const a0 = ang(); S.back = true; run(); const a1 = ang(); S.back = false; S.lookX = 1; run(); const a2 = ang(); S.lookX = 0; run(); o.vue[m] = Math.abs(a0) < 0.35 && Math.abs(a1) > 2.7 && normAngle(a2 - a0) < -1 && Math.abs(ang() - a0) < 0.03; } ChaseCam.mode = 0; return o;
    });
    ok(b.tour, 'la touche Caméra passe par sept vues : ' + b.noms.join(', ')); ok(Object.values(b.vue).every((x) => x), 'regarder derrière, à droite, puis devant, dans chaque vue ' + JSON.stringify(b.vue));
    const c = await page.evaluate(() => {
      const G = NASDES.Game, cam = G.camera, o = {}, go = () => { for (let k = 0; k < 40; k++) { ChaseCam.update(G.player, 0.05, cam); } return cam.position.distanceTo(G.player.group.position); }; G.setPause(true); G.setGroup = 'drive'; G.showSettings(); const chip = document.querySelector('[data-sa=views]'); o.bouton = !!chip; G.settingsAct('views', chip);
      o.ouvert = Vues.on && !G.settingsOpen; const d0 = go(), v0 = cam.fov; Vues.set(1, 5); Vues.set(0, 5); const d1 = go(); o.loin = d1 > d0 + 1; o.large = cam.fov > v0 + 3; Vues.act('next'); o.autre = ChaseCam.regl(ChaseCam.mode).every((x) => !x); Vues.act('prev'); Vues.act('zero'); const d2 = go(); o.origine = Math.abs(d2 - d0) < 0.1; Vues.set(2, -3); Vues.close(); o.ferme = !Vues.on && G.paused; return o;
    });
    ok(Object.values(c).every((x) => x), 'réglages des vues, en pause ' + JSON.stringify(c));
    const g = await page.evaluate(() => JSON.parse(localStorage.getItem('ovalia.save.v3') || '{}').opt.views); await ctx.close();
    const a = await L.open(br, 'menu=1&fixedres=1', { storage: save({ cam: 5, views: [[0, 9, -3, 0, 0], 'x'] }) }), v = await a.page.evaluate(() => [Save.opt.cam, ChaseCam.mode, JSON.stringify(Save.opt.views)]);
    ok(g && g[0] && g[0][2] === -3 && v[0] === 0 && v[1] === 0 && v[2] === '[[0,5,-3,0,0],null]', 'réglages écrits ' + JSON.stringify(g) + ' et relus bornés ' + v[2] + ', ancienne vue Hélico remise en poursuite');
    errs.push(...a.errs);
  }
  ok(!errs.length, 'aucune erreur ' + errs.slice(0, 3).join(' ; '));
  await br.close(); console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE'); process.exit(fails.length ? 1 : 0);
})();
