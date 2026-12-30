#!/usr/bin/env node
'use strict';
/* Banc des arrivées (docs/ARRIVEES.md) : la scène d'après-course de chaque sport, sans courir la course.
   Contrôles : elle s'ouvre, finit seule, se passe d'un appui, rend les voitures, la caméra et les ombres, sans erreur de page ; aucun nombre invalide dans les places.
   Usage : node tools/harness/arrivees.js [--only=kart,gp] [--rang=1,2,3,9,0] (0 : abandon) [--shots=dossier] [--t=1.5,5,8,13] [--lv=7] [--sky=day|night|…] [--track=id] [--w=1280 --h=720] [--lang=en] [--pluie]
   Sans --shots : contrôles seuls, niveau Moyen, premier et neuvième, en français puis en anglais (phrases sans traduction). */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
/* la boucle du jeu s'arrête sans être remplacée en route (l'anti-triche le verrait) : posé avant le jeu */
const FIGE = '(() => { const R = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.__fige ? 0 : R(f)); })();';
const SH = arg('shots', ''), ONLY = arg('only', ''), RG = arg('rang', SH ? '1' : '1,9').split(',').map(Number), TS = arg('t', '1.5,5,8.4,13').split(',').map(Number), LV = +arg('lv', SH ? 7 : 3), SKY = arg('sky', ''), W = +arg('w', 1280), H = +arg('h', 720), TRK = arg('track', '');
(async () => {
  const br = await L.browser(); let bad = 0; const ko = (s) => { bad++; console.log('ÉCHEC  ' + s); }; if (SH) fs.mkdirSync(SH, { recursive: true });
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3' + (process.argv.includes('--pluie') ? '&pluie=1' : ''), { init: FIGE, timeout: 240000, viewport: { width: W, height: H }, locale: arg('lang', 'fr') === 'en' ? 'en-US' : 'fr-FR', storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: LV, qv: 4, lang: arg('lang', 'fr') === 'en' ? 2 : 1, tvintro: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) } });
  await page.evaluate(() => { window.__fige = true; window.__pluie = /[?&]pluie=1/.test(location.search); return Perso.load(); });          // le jeu n'avance plus que par le banc
  const ids = ONLY ? ONLY.split(',') : await page.evaluate(() => DISCIPLINES.map((d) => d.id).filter((id) => ARRIVEES[id]));
  const LG = SH || arg('lang', '') ? [arg('lang', 'fr')] : ['fr', 'en'];
  for (const lg of LG) for (const id of ids) for (const rg of RG) {
    await page.evaluate((l) => { NASDES.Game.profile.opt.lang = l === 'en' ? 2 : 1; setLang(l); }, lg);
    const t0 = Date.now(), n0 = errs.length; await page.evaluate(() => I18N.missing.clear());
    const r = await page.evaluate(async ([id, rg, sky, trk]) => {
      const G = NASDES.Game; Podium.end(); G.endSpecial && G.endSpecial(); G.setMode('quick'); G.raceDiscId = id; G.trackOverride = trk || DISC[id].tracks[0]; G.raceSky = sky ? () => sky : Object.getPrototypeOf(G).raceSky || G.raceSky; G.startRace(3); G.race.state = 'menu'; G.beginRace(); if (typeof Tele !== 'undefined') Tele.skip();
      for (let i = 0; i < 20; i++) G.update(1 / 60); const P = G.player, o = G.order.filter((c) => !c.absent && c !== P); G.race.state = 'finished'; G.race.endT = 0; G.race.finishCount = o.length + 1; const list = rg ? [...o.slice(0, rg - 1), P, ...o.slice(rg - 1)] : [...o, P]; list.forEach((c, i) => { c.finished = !(c === P && !rg); c.finishPos = i + 1; c.finishTime = 100 + i * 1.1; c.rank = i + 1; }); P.out = !rg; P.grid = rg === 9 ? 14 : 5; G.order = list; G.updateRanking && G.updateRanking();
      window.__ombre = G.sun.shadow.camera.right; let n = 0; while (!Podium.on && n++ < 900) G.update(1 / 60); await Perso.images(); return { on: Podium.on, style: Podium.style, wait: G.race.endT, disc: G.curDisc.id, cars: G.cars.filter((c) => !c.gone && !c.absent).length, title: document.getElementById('podTitle').textContent, T: Podium.T, ms: Math.max(...Podium.prepMs) };
    }, [id, rg, SKY, TRK]);
    if (!r.on) { ko(id + ' rang ' + rg + ' : pas de scène'); continue; }
    if (SH) for (const x of TS) { if (x > r.T) continue; const i = await page.evaluate((x) => { const G = NASDES.Game; let n = 0; while (Podium.on && Podium.t < x && n++ < 3000) Podium.update(1 / 30); Podium.frame(G.camera); Podium.update(1 / 60); const R = G.renderer.info; R.autoReset = false; R.reset(); Podium.frame(G.camera); Look.update && Look.update(G); Night.update(G.cars, G.player); if (window.__pluie) { Weather.rain = 0.8; Weather.wet = 0.9; for (let k = 0; k < 20; k++) Rain.update(G.camera, 0.8, 1 / 30); G.weatherLook(0.5); } document.getElementById('podFade').style.display = 'none'; G.render(); return R.render.triangles + ' triangles, ' + R.render.calls + ' dessins'; }, x); await page.screenshot({ path: path.join(SH, id + '-' + rg + '-' + x + (SKY ? '-' + SKY : '') + (process.argv.includes('--pluie') ? '-pluie' : '') + '.jpg'), type: 'jpeg', quality: 88 }); if (x === TS[0]) console.log('       ' + i); }
    const q = await page.evaluate(() => {
      const G = NASDES.Game, bad = []; let n = 0; while (Podium.on && n++ < 1500) { Podium.update(1 / 30); if (!Podium.on) break; if (n % 5 === 0) { Podium.frame(G.camera); const c = G.camera.position; if (!isFinite(c.x + c.y + c.z)) bad.push('caméra'); for (const o of Podium.stage.children) if (o.visible && !isFinite(o.position.x + o.position.y + o.position.z + o.rotation.y)) bad.push('place'); } }
      return { sans: [...I18N.missing], on: Podium.on, bad: [...new Set(bad)], hid: G.cars.filter((c) => !c.gone && !c.absent && !c.group.visible).length, near: G.camera.near, ext: G.sun.shadow.camera.right === window.__ombre, reste: Podium.stage.visible };
    });
    if (q.on) ko(id + ' : la scène ne finit pas'); if (q.bad.length) ko(id + ' : ' + q.bad.join(', ') + ' invalide'); if (q.hid) ko(id + ' : ' + q.hid + ' voitures restées cachées'); if (q.near < 0.2) ko(id + ' : caméra non rendue'); if (!q.ext) ko(id + ' : ombres non rendues'); if (q.sans.length) ko(id + ' : sans anglais : ' + q.sans.slice(0, 8).join(' | ')); if (q.reste) ko(id + ' : décor resté'); if (errs.length > n0) ko(id + ' : ' + errs[n0]);
    console.log('OK     ' + id.padEnd(8) + ' rang ' + rg + ' · ' + r.style + ' · « ' + r.title + ' » · ' + r.T + ' s · prête ' + r.wait.toFixed(1) + ' s après l\'arrivée · étape la plus longue ' + r.ms + ' ms · ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  }
  console.log(bad ? bad + ' ÉCHEC(S)' : 'TOUT PASSE'); await ctx.close(); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
