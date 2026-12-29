#!/usr/bin/env node
'use strict';
/* Mode photo (js/09d-photo.js, docs/PHOTO.md).
   A. sans aucun réglage, la photo est l'image du jeu, au point près (Hyper Max et Bas) ;
   B. chaque réglage change l'image, ne touche à aucun autre, et son retour à zéro rend l'image d'avant ;
   C. une photo prise en pleine course, avec le flou de vitesse, ne change rien à la course ;
   D. la caméra ne passe pas sous la route et ne flotte pas au-dessus, même sur un circuit sous zéro ;
   E. dans un replay : la voiture n'est pas coupée (plan proche de la caméra télé), ◀ ▶ sans voiture absente, tout est figé, Échap ferme la photo puis le replay ;
   F. le fichier : la bonne taille pour chaque format, la grande taille, et la définition du jeu revient ;
   G. clavier, réglages cachés, point net choisi sur l'image ; H. téléphone et anglais.
   Usage : node tools/harness/photo.js */
const L = require('./lib.js'), fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
const SAVE = (o) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1, seen: { how: 1, intro: 1 } }, opt: Object.assign({ quality: 1, qv: 4, tvintro: 0, lang: 1, qualy: 0 }, o) }), 'ovalia.welcome.v1': '1' });
const PAGE = `window.__lire = () => { const s = NASDES.Game.renderer.domElement, c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const g = c.getContext('2d'); g.drawImage(s, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  window.__ecart = (a, b) => { if (a.length !== b.length) return 999; let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); return d / a.length; };
  window.__finie = () => { for (let i = 0; i < 80; i++) { NASDES.Game.render(); if (Photo.n >= Photo.want) break; } Photo.filtre = Photo.filtre; const v = Photo.lum; Photo.lum = v + 1; NASDES.Game.render(); Photo.lum = v; NASDES.Game.render(); return window.__lire(); };          // redessinée dans la même image : le navigateur efface le dessin après l'avoir montré`;
const course = (page, o) => page.evaluate((o) => { const G = NASDES.Game; if (Photo.on) G.closePhoto(true); if (Replay.on.v) G.closeReplay(true); if (G.paused) G.setPause(false); G.profile.opt.quality = o.q || 1; G.applyOptions(); G.setMode('quick'); Object.assign(Save.quick.last, { sky: 'day', era: '' }); G.raceDiscId = o.disc || 'gt'; G.trackOverride = o.track || 'road'; G.startRace(5); if (G.race.state === 'menu') G.race.state = 'grid'; }, o);
(async () => {
  const br = await L.browser(), { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: SAVE(), viewport: { width: 640, height: 360 }, timeout: 200000 }); await page.evaluate(PAGE);
  /* A */
  for (const q of [7, 1]) {
    await course(page, { q, disc: 'gp' }); await L.sim(page, 14, { drawEvery: 0 }); await L.image(page, true);
    const d = await page.evaluate(() => { const G = NASDES.Game, o = G.profile.opt, s = [o.fxVig, o.fxDof]; G.setPause(true); o.fxVig = o.fxDof = 0; const r0 = G.perf.ratio, r1 = Math.max(G.perf.max, 1); G.perf.ratio = r1; G.renderer.setPixelRatio(r1); G.resize(); /* la photo prend toute la définition de l'écran, même en Ultra bas */ Photo.begin(G.player); Photo.yaw = G.player.th + 2.4; G.render(); const a = __lire(); Photo.end(); Photo.N = 1; G.openPhoto(G.player); Photo.yaw = G.player.th + 2.4; G.render(); const b = __lire(); [o.fxVig, o.fxDof] = s; G.closePhoto(); G.perf.ratio = r0; G.renderer.setPixelRatio(r0); G.resize(); return __ecart(a, b); });
    ok(d < 0.6, 'niveau ' + q + ' : sans réglage, la photo est l\'image du jeu (écart moyen ' + d.toFixed(3) + ' sur 255)');
  }
  /* B, C : la course est au niveau 1, en pause */
  await page.setViewportSize({ width: 320, height: 180 }); await page.waitForTimeout(300);          // petite image : une trentaine de réglages à comparer sans carte graphique
  const B = await page.evaluate(() => {
    const G = NASDES.Game, etat = () => JSON.stringify(G.cars.map((c) => [c.x, c.y, c.z, c.th, c.vx, c.vz, c.pj, c.visRoll, c.group.position.toArray()])); const avant = etat(), pr = G.renderer.getPixelRatio(), cam0 = [G.camera.near, G.camera.fov];
    Photo.N = 4; G.openPhoto(G.player); const CLES = ['yaw', 'pitch', 'dist', 'fov', 'haut', 'cote', 'roul', 'nette', 'file', 'filtre', 'force', 'lum', 'con', 'coul', 'chal', 'bord', 'grain', 'flou', 'format', 'cadre', 'logo', 'grand'], lu = () => CLES.map((k) => Photo[k]);
    Photo.flou = 40; Photo.bord = 0; Photo.filtre = 'cinema'; Photo.peint(); const base = lu(), I0 = __finie(), out = [];
    for (const k of Object.keys(Photo.reg)) {
      const page = { zoom: 'cam', dist: 'cam', haut: 'cam', cote: 'cam', roul: 'cam', flou: 'net', nette: 'net', file: 'net' }[k] || 'img'; Photo.act('tab:' + page); const i = document.querySelector('[data-pr="' + k + '"]'), v0 = k === 'nette' ? null : i.value; i.value = k === 'force' ? 30 : k === 'nette' ? 90 : +i.max * 0.7; i.dispatchEvent(new Event('input', { bubbles: true }));
      const I1 = __finie(), autres = CLES.filter((c, j) => Photo[c] !== base[j]).length; CLES.forEach((c, j) => { Photo[c] = base[j]; }); const I2 = __finie(); out.push([k, +__ecart(I0, I1).toFixed(2), autres, +__ecart(I0, I2).toFixed(2)]); void v0;
    }
    for (const f of Object.keys(Photo.FILTRES)) { if (f === 'cinema') continue; Photo.act('filtre:' + f); out.push(['filtre ' + f, +__ecart(I0, __finie()).toFixed(2), CLES.filter((c, j) => Photo[c] !== base[j]).length, 0]); Photo.filtre = 'cinema'; }
    Photo.file = 80; Photo.flou = 30; __finie(); const pendant = etat() === avant; G.closePhoto(); return { out, pendant, apres: etat() === avant, pr: G.renderer.getPixelRatio() === pr, cam: G.camera.near === cam0[0], pause: G.paused, classes: /photo|phnu/.test(document.body.className) };
  });
  for (const [k, d, a, r] of B.out) ok(d > 0.15 && a === 1 && r < 0.05, k + ' : change l\'image (' + d + '), seul (' + a + '), et revient (' + r + ')');
  ok(B.pendant && B.apres, 'la course n\'a pas bougé : mêmes voitures au même endroit, pendant et après'); ok(B.pr && B.cam && B.pause && !B.classes, 'fermée : définition, caméra et pause comme avant');
  /* D */
  await page.setViewportSize({ width: 640, height: 360 });  await L.image(page, false);
  for (const id of ['vallees', 'plateau', 'road', 'kart2']) {          // Vallées et Plateau descendent à plus de vingt mètres sous zéro
    await course(page, { track: id, disc: id === 'kart2' ? 'kart' : 'gt' }); await L.sim(page, 6, { drawEvery: 0 });
    const r = await page.evaluate(() => { const G = NASDES.Game, c = G.player, f = {}, x0 = [c.x, c.y, c.z, c.th], p0 = Object.assign({}, c.pj); G.setPause(true); G.openPhoto(c); let bas = 1e9, haut = 0; for (let k = 0; k < 40; k++) { const s = k / 40 * Track.total; Track.frame(s, f); c.x = f.x; c.z = f.z; c.th = f.th; Track.project(c.x, c.z, c.pj, s); c.y = Track.elevAt(s) + Track.heightAt(f.bank || 0, 0); Photo.pitch = -0.3; Photo.dist = 6; for (const a of [0, 1.5, 3.1, 4.6]) { Photo.yaw = c.th + a; Photo.apply(G.camera); const h = G.camera.position.y - Photo.sol(G.camera.position.x, G.camera.position.z, c); bas = Math.min(bas, h); haut = Math.max(haut, G.camera.position.y - c.y); } } G.closePhoto(true); [c.x, c.y, c.z, c.th] = x0; Object.assign(c.pj, p0); G.setPause(false); let lo = 1e9; for (let s = 0; s < Track.total; s += 10) lo = Math.min(lo, Track.elevAt(s)); return { bas, haut, lo }; });
    ok(r.bas > 0.15 && r.haut < 4, id + ' (point bas ' + r.lo.toFixed(1) + ' m) : au ras du sol, jamais dessous (' + r.bas.toFixed(2) + ' m), jamais en l\'air (' + r.haut.toFixed(2) + ' m au-dessus de la voiture)');
  }
  /* E */
  await course(page, {}); await L.sim(page, 20, { drawEvery: 0 });
  const E = await page.evaluate(async () => { const G = NASDES.Game; G.race.state = 'finished'; G.race.endT = 99; G._podDone = true; G.openReplay(); Replay.P.cam = 2; Replay.seek(12, G); G.replayPlay(); for (let i = 0; i < 4; i++) G.update(1 / 60); G.render(); Sound.gesture(); await new Promise((r) => setTimeout(r, 200)); const s0 = Sound.state, near = G.camera.near; G.openPhoto(Replay.P.fcar); G.render(); await new Promise((r) => setTimeout(r, 200)); const o = { son: [s0, Sound.state], near, photo: G.camera.near, t0: Replay.P.t, abs: 0, vit: Math.hypot(...Replay.vitesse(G.player.idx)) }; Replay.P.playing = true; for (let i = 0; i < 20; i++) G.update(1 / 30); o.t1 = Replay.P.t; Replay.P.playing = false; for (let i = 0; i < 45; i++) { G.photoTarget(1); if (Photo.target.absent || Photo.target.gone) o.abs++; } return o; });
  ok(E.photo < 0.5 && E.t0 === E.t1 && !E.abs, 'replay : plan proche ' + E.near + ' m rendu à ' + E.photo + ' m, tout est figé, aucune voiture absente'); ok(E.vit > 15, 'replay arrêté : la vitesse de la voiture est connue (' + E.vit.toFixed(0) + ' m/s) pour le flou de vitesse');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300); const e1 = await page.evaluate(() => [Photo.on, Replay.on.v, Sound.state]); ok(E.son.join() === 'running,suspended' && e1[2] === 'running', 'le son se tait pendant la photo, puis revient (' + E.son + ',' + e1[2] + ')'); await page.keyboard.press('Escape'); await page.waitForTimeout(200); ok(!e1[0] && e1[1] && !(await page.evaluate(() => Replay.on.v)), 'Échap ferme la photo, puis le replay');
  /* F */
  await course(page, {}); await L.sim(page, 8, { drawEvery: 0 }); await L.image(page, true); await page.evaluate(() => { const G = NASDES.Game; G.setPause(true); Photo.N = 3; G.openPhoto(G.player); Photo.act('tab:cad'); });
  const prend = async () => { const [d] = await Promise.all([page.waitForEvent('download'), page.click('#phShot')]); return Object.assign(await page.evaluate(() => Object.assign({ pr: NASDES.Game.renderer.getPixelRatio() }, Photo.last)), { f: d.suggestedFilename(), taille: require('fs').statSync(await d.path()).size }); };
  for (const [f, w, h] of [['ecran', 640, 360], ['carre', 360, 360], ['portrait', 288, 360], ['cine', 640, 268]]) { await page.click('[data-ph="format:' + f + '"]'); const r = await prend(); ok(r.w === w && r.h === h && /^ovalia-\d+\.png$/.test(r.f) && r.taille > 5000, 'fichier ' + f + ' : ' + r.w + ' × ' + r.h + ', ' + Math.round(r.taille / 1024) + ' Ko'); }
  await page.evaluate(() => { Photo.N = 1; Photo.act('format:ecran'); Photo.act('grand:1'); }); const pr = await page.evaluate(() => NASDES.Game.renderer.getPixelRatio()), g = await prend(); ok(g.w === 3840 && g.h === 2160 && g.pr === pr, 'grande taille : ' + g.w + ' × ' + g.h + ', puis la définition du jeu revient');
  /* G */
  await page.evaluate(() => { Photo.act('grand:0'); Photo.act('tab:net'); Photo.flou = 40; Photo.peint(); }); await page.mouse.click(60, 250); const v = await page.evaluate(() => [Photo.nette, Photo.page]); ok(v[0] > 1 && v[1] === 'net', 'un appui sur l\'image choisit le point net (' + v[0].toFixed(1) + ' m)');
  await page.click('#phHide'); await page.waitForTimeout(100); const c1 = await page.evaluate(() => getComputedStyle($('photo')).display); await page.mouse.click(200, 200); const c2 = await page.evaluate(() => [getComputedStyle($('photo')).display, Photo.nette]); ok(c1 === 'none' && c2[0] !== 'none' && c2[1] === v[0], 'réglages cachés, puis rendus d\'un appui sur l\'image');
  const y0 = await page.evaluate(() => Photo.yaw); await page.mouse.move(100, 200); await page.mouse.down(); await page.mouse.move(180, 200, { steps: 5 }); await page.mouse.up(); ok(Math.abs(await page.evaluate(() => Photo.yaw) - y0) > 0.3, 'glisser tourne autour de la voiture');
  await page.evaluate(() => Photo.act('tab:cam')); await page.keyboard.press('ArrowDown'); for (let i = 0; i < 12 && !(await page.evaluate(() => document.activeElement.dataset.pr === 'zoom')); i++) await page.keyboard.press(i < 8 ? 'ArrowUp' : 'ArrowDown'); const f0 = await page.evaluate(() => Photo.fov); await page.keyboard.press('ArrowRight'); ok(await page.evaluate((f) => document.activeElement.dataset.pr && Photo.fov !== f, f0), 'au clavier : les flèches vont au curseur et le bougent'); await ctx.close();
  /* H */
  for (const [w, h, lang] of [[568, 320, 2], [844, 390, 1]]) {
    const t = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: SAVE({ lang }), viewport: { width: w, height: h }, touch: true, mobile: true }); await L.sim(t.page, 6, { drawEvery: 0 });
    const r = await t.page.evaluate(() => { const G = NASDES.Game; I18N.missing.clear(); G.setPause(true); G.openPhoto(G.player); const o = []; for (const p of ['cam', 'net', 'img', 'cad']) { Photo.act('tab:' + p); const a = $('phPan').getBoundingClientRect(), E = [...document.querySelectorAll('#photo .rpBar .btn')].map((e) => e.getBoundingClientRect()); if (a.left < 0 || a.top < 0 || a.right > innerWidth || E.some((b) => b.right > innerWidth || b.bottom > innerHeight || b.left < 0 || b.height < 34) || E.some((b) => b.left < a.right && b.right > a.left && b.top < a.bottom - 1)) o.push(p); } Photo.cache(true); return { o, m: [...I18N.missing] }; });
    ok(!r.o.length, 'téléphone ' + w + ' × ' + h + ' : réglages et boutons dans l\'écran, sans se toucher ' + r.o); ok(lang === 1 || !r.m.length, 'anglais complet ' + r.m.join(' | ')); errs.push(...t.errs); await t.ctx.close();
  }
  ok(!errs.length, 'aucune erreur ' + (errs[0] || '')); await br.close(); L.close(); console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
