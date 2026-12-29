#!/usr/bin/env node
'use strict';
/* Banc des mécaniciens vus de près (06e-mecanos.js, 06f-garage.js, 15zl-accueil.js) : rien ne flotte, rien ne passe sous le sol.
   Pour chaque catégorie, le garage est posé à une suite d'instants, d'un bout à l'autre des gestes, et on mesure :
   A. l'écrou : quand le pistolet serre, le bout de sa douille touche l'écrou lu sur la voiture (rayon lancé dans l'axe du moyeu) ;
   B. le tuyau : il part du pied du pistolet et finit sur la prise d'air ;
   C. les mains : l'objet tenu est à portée de bras (le poignet voulu est le poignet dessiné) ;
    D. les pieds, les genoux et le tuyau : jamais sous le sol, et un genou au sol quand on est à genoux.
   E. aux stands, pendant un arrêt (07-pit.js, 06c-figures.js) : pistolet en face de l'écrou, mains sur le pistolet, personne sous la piste,
      roue démontée cachée sur la voiture puis rendue.
   Usage : node tools/harness/mecanos.js [--cats=stock,gp,…] [--stands=gp:road,…] [--shots=dossier] */
const fs = require('fs'), path = require('path');
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const CATS = arg('cats', 'stock,truck,gt,gp,hyper,sprint,rx,kart,monster,mower').split(','), SHOTS = arg('shots', '');
const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/saves-v4/carriere.json'), 'utf8')), fails = [];
const ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };

(async () => {
  const br = await L.browser(), s = JSON.parse(JSON.stringify(base)); s.opt.quality = 4; s.opt.qv = 4;
  const { page, errs } = await L.open(br, 'fixedres=1&seed=4', { storage: { 'ovalia.save.v3': JSON.stringify(s) }, viewport: { width: 960, height: 540 } });
  await page.evaluate(() => NASDES.Game.titleEnter());
  await page.waitForFunction(() => { const l = document.getElementById('raceLoad'); return NASDES.Game.hubOpen && (!l || !l.classList.contains('on')); });
  await page.evaluate(() => { const G = NASDES.Game; if (G.storyOpen) { G.storyOpen = false; document.getElementById('story').classList.remove('on'); } G.hubGo('home'); });
  ok(await page.evaluate(() => Perso.load()), 'le corps se charge');
  for (const cat of CATS) {
    const r = await page.evaluate((cat) => {
      const G = NASDES.Game, V = (x, y, z) => new THREE.Vector3(x, y, z); G.career.cat = cat; Showroom.clock = 0; for (let i = 0; i < 4; i++) G.render();          // une personne par image
      const R = G.renderer, draw = R.render; R.render = () => {};          // on ne mesure que les poses
      const o = { nut: 0, nutN: 0, hose: 0, hand: 0, low: 9, knee: 9, at: '', ms: 0 }, v = V(0, 0, 0), ray = new THREE.Raycaster();
      try {
        for (let t = 0; t < 46; t += 0.23) {
          const t0 = performance.now(); Showroom.clock = t; G.render(); o.ms += performance.now() - t0; const sc = Showroom.scene, T = Showroom.tools, U = Showroom.car.userData; sc.updateMatrixWorld(true);
          if (T.gun.visible && T.gun.userData.on) {
            const tip = v.set(0, 0, 0.215).applyMatrix4(T.gun.matrixWorld).clone(), own = T.wheel; ray.set(V(U.hub.x + 1.5, U.hub.y, U.hub.z + 0.003), V(-1, 0, 0)); const h = ray.intersectObject(own || Showroom.car, !own).filter((k) => k.object.visible)[0];
            o.nutN++; const e = h ? Math.hypot(tip.x - h.point.x, tip.y - U.hub.y, tip.z - U.hub.z) : 9; if (e > o.nut) o.nut = e;
          }
          if (T.gun.visible) { const a = v.set(0, -0.19, -0.036).applyMatrix4(T.gun.matrixWorld), P = T.line.geometry.attributes.position, n = P.count, E = BoxDecor.OUT[Showroom.tier]; const c0 = V(0, 0, 0), c1 = V(0, 0, 0), q = V(0, 0, 0); for (let i = 0; i < 7; i++) { c0.add(q.fromBufferAttribute(P, i)); c1.add(q.fromBufferAttribute(P, n - 8 + i)); } c0.divideScalar(7); c1.divideScalar(7); o.hose = Math.max(o.hose, T.line.visible ? c0.distanceTo(a) : 9, Math.hypot(c1.x - E[0], c1.y - E[1], c1.z - E[2])); }
          for (const m of Showroom.crew) if (m.root.visible) {
            if (m.p) {          // le vrai corps : la paume est sur l'objet, la semelle et le genou au sol (un point sur sept, une fois sur quatre)
              o.corps = (o.corps || 0) + 1; for (const l of m.L) if (l.gap > o.hand) { o.hand = l.gap; o.at = 'personne ' + m.i + ', main ' + (l.s > 0 ? 'gauche' : 'droite') + ', t = ' + t.toFixed(1); }
              if (o.corps % 4 < 1.01) { const C = m.p.cloth, P = C.geometry.attributes.position; m.p.sk.update(); for (let i = 0; i < P.count; i += 7) { C.applyBoneTransform(i, v.fromBufferAttribute(P, i)); o.low = Math.min(o.low, v.applyMatrix4(C.matrixWorld).y); } }
              if (m.i === 0 && T.gun.visible) o.knee = Math.max(o.knee === 9 ? 0 : o.knee, m.p.bones.shinL.getWorldPosition(v).y); continue;
            }
            for (const l of m.L) { const e = l.want.distanceTo(l.wrist); if (e > o.hand) { o.hand = e; o.at = 'personne ' + m.i + ', main ' + (l.s > 0 ? 'gauche' : 'droite') + ', t = ' + t.toFixed(1); } l.foot.geometry.computeBoundingBox(); const P = l.foot.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) o.low = Math.min(o.low, v.fromBufferAttribute(P, i).applyMatrix4(l.foot.matrixWorld).y); }
            const P = m.skin.geometry.attributes.position; for (let i = 0; i < P.count; i++) o.low = Math.min(o.low, P.getY(i)); if (m.i === 0 && T.gun.visible) o.knee = o.knee === 9 ? m.L[0].knee.y : Math.max(o.knee, m.L[0].knee.y);
          }
        }
      } finally { R.render = draw; }
      return o;
    }, cat), t = '[' + cat + '] ', cm = (x) => (x * 100).toFixed(1) + ' cm';
    ok(r.corps > 100, t + 'les mécaniciens ont le vrai corps');
    ok(r.nutN > 5 && r.nut < 0.012, t + 'la douille touche l\'écrou (écart ' + cm(r.nut) + ', ' + r.nutN + ' instants)');
    ok(r.hose < 0.03, t + 'le tuyau relie le pistolet à la prise d\'air (écart ' + cm(r.hose) + ')');
    ok(r.hand < 0.025, t + 'les mains tiennent les objets (écart ' + cm(r.hand) + (r.hand >= 0.025 ? ' : ' + r.at : '') + ')');
    ok(r.low > -0.012, t + 'rien sous le sol (' + cm(r.low) + ')'); ok(r.knee < 0.11, t + 'le genou touche le sol (' + cm(r.knee) + ')');
    console.log('      pose et décor : ' + (r.ms / 200).toFixed(2) + ' ms par image');
    if (SHOTS) for (const k of [5, 25, 31]) { await page.evaluate((k) => { Showroom.clock = k; NASDES.Game.render(); }, k); fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'garage-' + cat + '-' + k + '.png') }); }
  }
  const cas = arg('stands', 'gp:road,stock:short,gt:road,kart:kart1').split(',').filter(Boolean);
  for (const c of cas) for (const vrai of [false, true]) {          // une page à la fois : quatre chargements ensemble figent une machine de GitHub ; de loin (Fig), puis de tout près avec le vrai corps (06l-proches.js)
    const o = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: vrai ? 5 : 4, qv: 4, weather: 0, laps: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, viewport: { width: 480, height: 270 } });
    if (vrai) await o.page.evaluate(() => Perso.load());
    const r = await o.page.evaluate(async ([disc, track]) => {
      const G = Game; running = false; G.raceDiscId = disc; G.trackOverride = track; G.startRace(3); for (let i = 0; i < 20; i++) G.update(1 / 60);
      const PT = CFG.pit, k = Math.floor(PT.count / 2), c = G.cars[1], f = Track.frame(PT.stall0 + PT.gap * k, {}), F0 = Fig.RANGES.pit[0] + k * 8, M = new THREE.Matrix4(), v = new THREE.Vector3(), g = new THREE.Vector3(), o = { nut: 0, n: 0, hand: 0, low: 9, off: 0, end: 1 };
      c.x = f.x + f.lx * PT.stallLat; c.z = f.z + f.lz * PT.stallLat; c.y = 0; c.th = f.th; c.vx = c.vz = 0; c.dmg = 0; c.group.position.set(c.x, 0, c.z); c.group.rotation.set(0, f.th, 0); c.group.updateMatrixWorld(true); c.pit = { dur: 4, fuelAdd: 0, stall: k, stage: 'stop' };
      const cam = G.camera.position.set(c.x + 3, 2, c.z + 3), hubs = c.wheels.map((w) => new THREE.Vector3(w.x, w.y, w.z).applyMatrix4(c.group.matrixWorld)), n = PT.crew;
      for (let i = 0; i < 6; i++) { PitCrew.show(k, c, 0.02); await new Promise((r) => setTimeout(r, 40)); }          // les tenues se peignent une à une
      for (let t = 0.02; t < 4; t += 0.05) {
        PitCrew.show(k, c, t); PitCrew.flush(); if (c._whOff) o.off++; o.corps = Math.max(o.corps || 0, Proches.n);
        for (let j = 0; j < Math.min(8, n); j++) { const y = Fig.low(F0 + j); if (y < o.low) { o.low = y; o.lt = j + ' à ' + t.toFixed(2); } }
        for (let i = 0; i < 4; i++) {
          PitCrew.guns.getMatrixAt(i, M); if (Math.abs(M.determinant()) < 0.5) continue; v.set(0, 0, 0.215).applyMatrix4(M); if (v.y < 0.1 || M.elements[5] < 0.99) continue;          // posé par terre
          const e = Math.min(...hubs.map((h) => Math.hypot(h.x - v.x, h.y - v.y, h.z - v.z))); o.n++; o.nut = Math.max(o.nut, e); g.set(0, -0.09, -0.026).applyMatrix4(M); let d = 9; for (let j = 0; j < Math.min(8, n); j++) d = Math.min(d, Fig.hand(F0 + j, 1, v).distanceTo(g)); if (d > o.hand) { o.hand = d; o.ht = i + ' à ' + t.toFixed(2); }
        }
      }
      PitCrew.hide(k); PitCrew.flush(); o.end = c._whOff; void cam; return o;
    }, c.split(':')), t = '[arrêt ' + c + (vrai ? ', de près' : '') + '] ', cm = (x) => (x * 100).toFixed(1) + ' cm';
    ok(vrai ? r.corps >= 2 : !r.corps, t + r.corps + ' personne(s) avec le vrai corps'); ok(r.n > 10 && r.nut < 0.1, t + 'le pistolet est sur l\'écrou (' + cm(r.nut) + ', ' + r.n + ' instants)'); ok(r.hand < 0.06, t + 'la main tient le pistolet (' + cm(r.hand) + ', pistolet ' + r.ht + ' s)');
    ok(r.low > -0.03, t + 'personne sous la piste (' + cm(r.low) + ', mécanicien ' + r.lt + ' s' + ')'); ok(r.off > 3 && !r.end, t + 'la roue démontée quitte la voiture, puis revient'); errs.push(...o.errs); await o.ctx.close();
  }
  ok(!errs.length, 'aucune erreur' + (errs.length ? ' : ' + errs[0] : ''));
  await br.close(); L.close(); console.log(fails.length ? fails.length + ' ÉCHEC(S)' : 'TOUT EST BON'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
