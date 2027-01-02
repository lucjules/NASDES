#!/usr/bin/env node
'use strict';
/* Banc du paddock de l'accueil (06m-paddock.js, 15zl-accueil.js) :
   A. chaque entrée du menu a son lieu, à chaque niveau de local : la caméra y arrive, rien ne se dresse juste devant elle ;
   B. Course, FUN et En ligne gardent le lieu de leur entrée ; une page avec sa propre caméra, le garage et la carrière cachent le paddock ;
   C. « Mouvements réduits » : la caméra saute, elle ne glisse pas ; les voitures garées se construisent une par une ; tout se défait et se refait.
   Usage : node tools/harness/paddock.js */
const L = require('./lib.js'), fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'fixedres=1&seed=4', { viewport: { width: 800, height: 450 } });
  const r = await page.evaluate(() => {
    const G = NASDES.Game, o = { loin: [], mur: [], n: 0 }; G.root.meta.tuto = 1; G.storyOpen = false; document.getElementById('story').classList.remove('on'); if (G.m2Open) { G.m2Open = false; document.getElementById('m2').classList.remove('on'); } G.showTitle();
    const old = Save.careers; let c = null, t = 0; Save.careers = () => (c ? [c] : []); Showroom.clock = 0; const R = G.renderer, draw = R.render; R.render = () => {}; const pas = (n) => { for (let i = 0; i < n; i++) { Showroom.clock = t += 0.05; Showroom.render(G); } };
    for (let lv = 0; lv <= 5; lv++) {
      c = lv ? Career.start(1, 5, { cat: lv < 2 ? 'kart' : 'stock', boss: { name: 'Écurie Banc', col: 0xc8102e, c2: 0xffd23f, cpt: -1 } }) : null; if (c) { c.storyKey = null; c.rd.fac = lv - 1; G.root.career = c; Ecuries.sync(G.root); } pas(2); const V = Paddock.vues(lv);
      for (const [id, k] of [['', 'accueil'], ['tHome', 'carriere'], ['tQuick', 'course'], ['tFun', 'fun'], ['tMulti', 'ligne'], ['tGar', 'garage']]) {
        Paddock.montre(id ? document.getElementById(id) : null); pas(90); o.n++; const p = Paddock.cur, v = V[k]; if (Paddock.lieu(G) !== k || Math.abs(p[0] - v.c[0]) > 1.2 || Math.abs(p[2] - v.c[2]) > 0.3) o.loin.push(lv + ' ' + k);
        Showroom.scene.updateMatrixWorld(true); const a = new THREE.Vector3(...v.c), d = new THREE.Vector3(...v.a).sub(a), ray = new THREE.Raycaster(a, d.clone().normalize(), 0, d.length() * 0.5); if (ray.intersectObject(Paddock.groupe, true).length) o.mur.push(lv + ' ' + k);
      }
    }
    o.cars = Paddock.cars.filter((x) => x.o).length; const vu = () => !!(Paddock.groupe && Paddock.groupe.visible);
    Paddock.montre(null); c = null; pas(3); G.showQuick(); o.b = [Paddock.lieu(G)]; pas(3); o.b.push(vu()); G.menuGo('tFun'); o.b.push(Paddock.lieu(G)); pas(3); G.showQuick('race', 'cat'); pas(4); o.glisse = vu(); pas(40); o.b.push(Paddock.lieu(G), vu()); G.menuGo('tMulti'); o.b.push(Paddock.lieu(G)); pas(2); G.menuGo('tHome'); pas(2); o.b.push(Paddock.lieu(G), vu()); G.menuGo('tGar'); pas(40); o.b.push(Paddock.lieu(G), vu()); G.menuGo('tHome'); pas(60);
    G.profile.opt.motion = 1; Paddock.montre(document.getElementById('tFun')); pas(1); o.saut = Math.abs(Paddock.cur[0] - Paddock.vues(0).fun.c[0]); G.profile.opt.motion = 0;
    Showroom.reset(); o.vide = !Paddock.groupe && !Paddock.cars.length; pas(20); o.refait = vu() && Paddock.cars.length > 0; R.render = draw; Showroom.render(G); o.tri = R.info.render.triangles; Save.careers = old; return o;
  });
  ok(!r.loin.length, 'A. ' + r.n + ' trajets : la caméra arrive à chaque lieu' + (r.loin.length ? ' : ' + r.loin.join(', ') : '')); ok(!r.mur.length, 'A. rien juste devant la caméra' + (r.mur.length ? ' : ' + r.mur.join(', ') : ''));
  ok(r.b.join() === 'course,true,fun,,false,ligne,accueil,true,,false', 'B. le lieu suit l\'écran ouvert (' + r.b.join() + ')'); ok(r.glisse, 'B. de FUN au choix de la voiture, la caméra glisse');
  ok(r.saut < 0.01, 'C. mouvements réduits : pas de glissade'); ok(r.cars >= 3, 'C. voitures garées : ' + r.cars); ok(r.vide && r.refait, 'C. tout se défait et se refait'); ok(r.tri < 260000, 'C. ' + r.tri + ' triangles en qualité basse'); ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); L.close(); console.log(fails.length ? fails.length + ' défaut(s)' : 'Tout est bon'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
