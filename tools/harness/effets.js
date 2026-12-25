#!/usr/bin/env node
'use strict';
/* Banc des effets de course (js/06-fx.js) : poussière et terre, fumée de pneus, gerbes d'eau, accidents.
   Des scènes préparées, identiques d'une version à l'autre (même graine) : captures, puis coût d'une image pendant l'effet.
   - vérifie que chaque scène montre bien son effet (particules vivantes, au bon endroit), sans erreur de page ;
   - relève la surface couverte par les particules (« ecran » : somme des surfaces / surface de l'image ; compte exact, le même sur toute machine)
     et, avec --mesure, le temps d'une image (mise à jour + dessin, carte graphique vidée ; rendu logiciel : seul le rapport avant / après compte).
   Usage : node tools/harness/effets.js --out=dossier [--scenes=calme,terre,herbe,gravier,derive,depart,pluie,choc,mur] [--levels=4] [--tel] [--mesure] [--nojuge] [--ciel=night] [--tag=avant]
     --tel : téléphone en paysage (844 × 390, écran 3×, tactile) ; --nojuge : ne vérifie rien (pour une ancienne version, avec OVALIA_ROOT=dossier).
   Code de sortie 1 si un effet manque. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x === '--' + k || x.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.split('=').slice(1).join('=') : '1') : d; };
const out = arg('out', 'effets-out'), levels = arg('levels', '4').split(',').map(Number), tel = !!arg('tel', ''), mes = !!arg('mesure', ''), juge = !arg('nojuge', ''), tag = arg('tag', '');
/* t : circuit · d : discipline · wx : météo (0 sec, 2 pluie) · sec : course avant la scène · k : préparation (dans la page) · dt : durée de l'effet avant la capture · min : particules attendues */
const SC = {
  calme: { t: 'road', d: 'gp', sec: 14, dt: 0.3, min: 0 },          // course ordinaire, sans effet : le témoin
  terre: { t: 'dirt', d: 'sprint', sec: 13, dt: 0.5, min: 60 },
  herbe: { t: 'road', d: 'gt', sec: 14, k: 'bord', dt: 0.7, min: 30 },
  gravier: { t: 'road', d: 'gp', sec: 14, k: 'gravier', dt: 0.6, min: 30 },
  derive: { t: 'road', d: 'gt', sec: 14, k: 'derive', dt: 0.9, min: 40 },
  depart: { t: 'road', d: 'gp', sec: 0, k: 'depart', dt: 1.1, min: 40 },
  pluie: { t: 'road', d: 'gp', wx: 2, sec: 15, dt: 0.5, min: 80 },
  choc: { t: 'road', d: 'stock', sec: 24, k: 'choc', dt: 0.35, min: 50 },
  mur: { t: 'short', d: 'stock', sec: 24, k: 'mur', dt: 0.35, min: 40 }
};
/* la boucle d'images du jeu s'arrête quand __fige est levé : rien ne bouge entre la mesure et la capture (posé avant le jeu : l'anti-triche n'y voit rien) */
const FIGE = '(() => { const R = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.__fige ? 0 : R(f)); })();';
const names = arg('scenes', Object.keys(SC).join(',')).split(',');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(), res = []; let bad = 0;
  for (const lv of levels) for (const n of names) {
    const S = SC[n]; if (!S) { console.error('Scène inconnue : ' + n); process.exit(2); }
    const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: lv, qv: 4, weather: S.wx || 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', Object.assign({ storage, init: FIGE, timeout: 120000 }, tel ? { viewport: { width: 844, height: 390 }, dpr: 3, touch: true, mobile: true } : { viewport: { width: 1280, height: 720 } }));
    await page.evaluate(([t, d, wx, ciel]) => { const G = NASDES.Game; window.__fige = 1; G.raceDiscId = d; G.trackOverride = t; G.raceSky = () => ciel || (wx ? 'grey' : 'day'); G.startRace(3); if (wx) { const W = Weather.plan; W.rainAt = 0; W.rainEnd = 1e6; W.peak = 0.9; Weather.reset(); } }, [S.t, S.d, S.wx || 0, arg('ciel', '')]);
    if (S.sec) await L.sim(page, S.sec, { drawEvery: 0 }); else await L.sim(page, 1 / 60, { drawEvery: 0 });
    const r = await page.evaluate(([k, dt, mes]) => {
      const G = NASDES.Game, p = G.player, f = {}, H = 1 / 60; let err = '';
      const step = () => { try { G.update(H); } catch (e) { err = err || String(e.stack || e).slice(0, 300); } };
      /* place la voiture c à l'abscisse s et à l'écart lat, dans l'axe de la piste (+ dth), à v m/s */
      const put = (c, s, lat, v, dth) => { Track.frame(s, f); c.x = f.x + f.lx * lat; c.z = f.z + f.lz * lat; const th = f.th; c.th = th + (dth || 0); c.vx = Math.sin(th) * v; c.vz = Math.cos(th) * v; c.w = 0; Track.project(c.x, c.z, c.pj); };
      let hold = null;
      const far = () => { for (const c of G.cars) if (c !== p && Math.abs(Track.wrapDelta(c.pj.s, p.pj.s)) < 70) put(c, p.pj.s + 200 + c.idx * 9, 0, 30); };          // le joueur seul devant la caméra
      const flat = () => { let b = 0, bk = 1e9; for (let s = 60; s < Track.total - 60; s += 10) { let q = 0; for (let d = -30; d <= 90; d += 10) q += Math.abs(Track.curvAt(s + d)); if (q < bk && !Track.inPit(s, Track.apronLat + 3)) { bk = q; b = s; } } return b; };          // une ligne droite
      if (k === 'bord') { const s = flat(); p.pj.s = s; far(); hold = (t) => put(p, s + t * 45, Track.apronLat + 2.2, 45); }
      if (k === 'gravier') {          // Track.gravelAt : ce que sent la voiture, avec ou sans rambardes variables (Track.gravel est vide sur un circuit à rambardes, 04g-barriers.js)
        let s0 = -1, lat = 0; const plein = (s, l) => { for (let d = 0; d <= 32; d += 2) if (!Track.gravelAt(Track.wrap(s + d), l)) return false; return true; };
        for (let s = 0; s < Track.total && s0 < 0; s += 5) for (let a = Track.HW + 3; a < Track.HW + 30; a += 1) for (const l of [-a, a]) if (s0 < 0 && plein(s, l - 1.5) && plein(s, l + 1.5)) { s0 = s; lat = l; }
        if (s0 >= 0) { p.pj.s = s0; far(); hold = (t) => { if (t > H && p.surface !== 3) err = 'le bac ne ralentit pas (surface ' + p.surface + ')'; put(p, s0 + 4 + t * 32, lat, 32); }; } else err = 'pas de bac à gravier';
      }
      if (k === 'derive') { const s = flat(); p.pj.s = s; far(); hold = (t) => put(p, s + t * 32, 0, 32, 0.55); }
      if (k === 'depart') { for (let i = 0; i < 1500 && G.race.state !== 'green'; i++) step(); }
      if (k === 'choc') { const s = flat(), o = G.cars.find((c) => c !== p && !c.gone); p.pj.s = s; far(); put(p, s, 0, 62); put(o, s + 16, 0.7, 0, 1.2); }
      if (k === 'mur') { const s = flat(); p.pj.s = s; far(); put(p, s, Track.wallLat + 5, 62, 0); p.th -= 0.45; const v = 62; p.vx = Math.sin(p.th) * v; p.vz = Math.cos(p.th) * v; if (Track.project(p.x + p.vx * 0.05, p.z + p.vz * 0.05, f), f.lat > p.pj.lat) { p.th += 0.9; p.vx = Math.sin(p.th) * v; p.vz = Math.cos(p.th) * v; } }
      let t = 0; const hit0 = G.stats.impacts, crash = k === 'choc' || k === 'mur'; let tHit = -1;
      for (let i = 0; i < 240; i++) { if (hold) hold(t); step(); t += H; if (crash) { if (tHit < 0 && G.stats.impacts > hit0) tHit = t; if (tHit >= 0 && t - tHit >= dt) break; } else if (t >= dt) break; }
      if (crash && tHit < 0) err = err || 'pas de choc';
      window.__fx = { hold, t };
      const cov = () => {          // particules vivantes et surface couverte (en images)
        const cv = G.renderer.domElement, cam = G.camera, V = new THREE.Vector3(); let n = 0, a = 0; cam.updateMatrixWorld();
        G.scene.traverse((o) => {
          if (!o.isPoints || !o.geometry.attributes.size) return; const P = o.geometry.attributes.position.array, Z = o.geometry.attributes.size.array, C = o.geometry.attributes.color.array, u = o.material.uniforms, dr = o.geometry.drawRange, m = Math.min(Z.length, dr.count === Infinity ? 1e9 : dr.count);
          for (let i = 0; i < m; i++) {
            if (!(Z[i] > 0) || !(C[i * 4 + 3] > 0.004)) continue; n++; V.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(cam.matrixWorldInverse); if (V.z > -0.3) continue;
            const px = Math.min(Z[i] * u.uScale.value / Math.max(-V.z, 0.5), u.uMax ? u.uMax.value : 200); V.applyMatrix4(cam.projectionMatrix); if (Math.abs(V.x) > 1 || Math.abs(V.y) > 1) continue; a += px * px / (cv.width * cv.height);
          }
        });
        return { n, a: +a.toFixed(2) };
      };
      G.render(); const c = cov(); let ms = null, cpu = null;
      /* objet instancié dessiné au-delà de sa réserve : la carte graphique lit la mémoire voisine (ombres sous les voitures : 30 dessinées pour 26 places, voile sombre sur le ciel) */
      const trop = []; G.scene.traverse((o) => { if (o.isInstancedMesh && o.count > o.instanceMatrix.count) trop.push(o.count + ' dessinés pour ' + o.instanceMatrix.count + ' places'); });
      return { err, n: c.n, ecran: c.a, ms, cpu, trop: trop.join(', ') };
    }, [S.k || '', S.dt, mes]);
    const f = path.join(out, n + '-L' + lv + (tel ? '-tel' : '') + (tag ? '-' + tag : '') + '.jpg');
    await page.evaluate(() => { NASDES.Game.render(); }); await page.screenshot({ path: f, type: 'jpeg', quality: 88 });
    if (mes) Object.assign(r, await page.evaluate(() => {          // l'effet continue ; chaque image est chronométrée
      const G = NASDES.Game, gl = G.renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), F = window.__fx, T = [], U = [];
      for (let i = 0; i < 28; i++) { if (F.hold) F.hold(F.t); F.t += 1 / 60; sync(); const a = performance.now(); G.update(1 / 60); const b = performance.now(); G.render(); sync(); if (i >= 4) { T.push(performance.now() - a); U.push(b - a); } }
      const med = (v) => v.sort((x, y) => x - y)[v.length >> 1]; return { ms: +med(T).toFixed(1), cpu: +med(U).toFixed(2) };
    }));
    const ko = [r.err, errs[0], r.trop && 'réserve dépassée : ' + r.trop, juge && r.n < S.min ? 'effet absent : ' + r.n + ' particules, il en faut ' + S.min : ''].filter(Boolean);
    if (ko.length) bad++;
    console.log((ko.length ? 'ÉCHEC ' : 'ok    ') + n.padEnd(8) + ' L' + lv + (tel ? ' tél' : '') + '  particules ' + String(r.n).padStart(4) + '  écran ' + r.ecran.toFixed(2) + (mes ? '  image ' + r.ms + ' ms (calcul ' + r.cpu + ')' : '') + (ko.length ? '  ' + ko.join(' | ') : ''));
    res.push(Object.assign({ scene: n, level: lv, tel }, r)); await ctx.close();
  }
  fs.writeFileSync(path.join(out, 'effets' + (tel ? '-tel' : '') + (tag ? '-' + tag : '') + '.json'), JSON.stringify(res, null, 1));
  await br.close(); L.close(); console.log(bad ? 'ÉCHEC (' + bad + ')' : 'TOUT PASSE'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
