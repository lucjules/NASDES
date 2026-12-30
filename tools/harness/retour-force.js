#!/usr/bin/env node
'use strict';
/* Retour de force du volant (js/08b-volant.js, docs/VOLANT.md), avec un faux volant (faux-volant.js). Un vrai volant reste à essayer.
   A. sans volant : rien à l'écran, aucune demande au navigateur ; une manette, un volant inconnu, un navigateur sans WebHID : pas de bouton qui ne sert à rien ;
   B. connecter d'un vrai clic, refus, panne ; le volant déjà autorisé revient tout seul après avoir rouvert le jeu ;
   C. « Essayer » : bon sens reconnu, sens inverse corrigé, volant tenu ou débranché du secteur signalé ;
   D. la course est la même, au bit près, avec et sans retour de force ;
   E. la force : du bon côté, plus forte avec le virage, plus légère quand l'avant glisse ou sous la pluie ; vibreurs, herbe, choc ; volant lâché : il revient au centre sans osciller ;
   F. chaque réglage agit seul ; G. la force se coupe : pause, menu, replay, pilote automatique, page cachée, boucle arrêtée, volant débranché ; H. anglais, ancienne sauvegarde.
   Usage : node tools/harness/retour-force.js [--out=dossier]   (avec --out : images des réglages en Hyper Max) */
const L = require('./lib.js'), faux = require('./faux-volant.js'), fs = require('fs'), path = require('path');
const out = (process.argv.find((x) => x.startsWith('--out=')) || '').slice(6), fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
const SAVE = (o) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1, seen: { how: 1, intro: 1 } }, opt: Object.assign({ quality: 1, qv: 4, tvintro: 0, lang: 1, qualy: 0 }, o) }), 'ovalia.welcome.v1': '1' });
const ouvre = (br, v, o, x) => L.open(br, 'menu=0&fixedres=1&seed=3', Object.assign({ init: v ? faux(v) : undefined, storage: SAVE(o), viewport: { width: 1280, height: 720 } }, x));
const reglages = (page) => page.evaluate(async () => { const G = NASDES.Game; await new Promise((r) => setTimeout(r, 250)); if (G.calibOpen) G.closeCalib(); G.showCalib(); await new Promise((r) => setTimeout(r, 150)); const e = $('ffbRow'); return { ligne: e ? e.textContent : '', boutons: e ? e.querySelectorAll('.chip').length : 0, regl: ['ffb', 'ffbv', 'ffbi'].filter((k) => document.querySelector('#calRows [data-k="' + k + '"]')) }; });
const clic = async (page, a) => { const b = page.locator('[data-act="volant:' + a + '"]'); await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(120); };
/* une course, le joueur au volant : des mains suivent la direction que prendrait l'IA */
const AIDE = `window.__course = (disc, track, o) => { const G = NASDES.Game, V = window.__V; o = o || {}; if (G.paused) G.setPause(false); G.setMode('quick'); Object.assign(Save.quick.last, { sky: 'day', era: '', weather: 0 }); G.raceDiscId = disc; G.trackOverride = track; G.startRace(5);
    const p = G.player; AI.make(p, G.rng, 0, false); const tete = p.ai; p.ai = null; const ctrl = (c, dt) => { const s0 = c.steer; c.ai = tete; AI.control(c, dt, G); c.ai = null; const w = c.steer; window.__veut = -w; if (V) V.mains = window.__lache ? null : -w; c.steer = s0 + ((o.main ? w : Input.state.steer) - s0) * (1 - Math.exp(-dt / 0.1)); }; p.ctrl = G.playerCtrl = ctrl; };
  window.__pas = async (n, f) => { const G = NASDES.Game, V = window.__V, dt = 1 / 60; for (let i = 0; i < n; i++) { if (V && V.pas) V.pas(dt); if (!G.paused) G.update(dt); Volant.frame(dt); for (let k = 0; k < 6; k++) await 0; if (f) f(i); } };
  window.__vert = async () => { let n = 0; while (NASDES.Game.race.state !== 'green' && n++ < 1200) await window.__pas(1); };
  window.__fige = () => { running = false; };`;          // la boucle du jeu s'arrête (16-main.js) : seul le banc fait avancer le temps
(async () => {
  const br = await L.browser(); if (out) fs.mkdirSync(out, { recursive: true });
  /* A */
  for (const [nom, v, attendu, bout] of [['aucune manette', { branche: false }, '', 0], ['une manette ordinaire', { id: 'Xbox 360 Controller (STANDARD GAMEPAD Vendor: 045e Product: 028e)' }, '', 0], ['un volant d\'une autre famille', { id: 'T300RS Racing Wheel (Vendor: 044f Product: b66e)' }, 'Pas encore possible', 0], ['un navigateur sans WebHID', { hid: false }, 'Chrome ou Edge', 0], ['un volant compatible', {}, 'Connecter', 1]]) {
    const { ctx, page, errs } = await ouvre(br, v); if (v.branche !== false) { const t = await page.evaluate(() => { const G = NASDES.Game, t0 = G.toast; let m = ''; G.toast = (x) => { m = x; }; __V.manette(true); G.toast = t0; return m; }); ok(bout ? /Retour de force/.test(t) : /^Manette connectée/.test(t), nom + ', branché : « ' + t + ' »'); }
    const r = await reglages(page), haut = await page.evaluate(() => { const e = $('ffbRow'), k = document.querySelector('#calRows [data-act^="key:"]'); return !e || !!(e.compareDocumentPosition(k) & 4); }), d = await page.evaluate(() => [__V.demandes, __V.ordres.length, Volant.pret]);
    ok((attendu ? r.ligne.includes(attendu) : !r.ligne) && r.boutons === bout && !r.regl.length && haut && d.join() === '0,0,false' && !errs.filter((x) => !/anti-triche/.test(x)).length, nom + ' : ' + (r.ligne ? '« ' + r.ligne.slice(0, 60) + '… »' : 'rien à l\'écran') + ', aucune demande' + (errs[0] ? ' ' + errs[0] : '')); await ctx.close();
  }
  /* B, C */
  const { ctx, page, errs } = await ouvre(br, { refus: true }); await page.evaluate(AIDE); await reglages(page); await clic(page, 'connecte'); let r = await reglages(page);
  ok(/Aucun volant choisi/.test(r.ligne) && !r.regl.length, 'fenêtre du navigateur refermée : « Aucun volant choisi »');
  await page.evaluate(() => { __V.refus = false; __V.panne = 'ouvrir'; }); await clic(page, 'connecte'); r = await reglages(page); ok(/refuse l'accès|pas pu ouvrir/.test(r.ligne), 'accès refusé par le système : le jeu dit pourquoi');
  await page.evaluate(() => { __V.panne = ''; return Volant.connecte(); }); await page.waitForTimeout(1200);
  await page.evaluate(() => { __V.panne = 'clic'; return Volant.connecte(); }); r = await reglages(page); ok(/avec la souris/.test(r.ligne) || (await page.evaluate(() => Volant.pret)), 'bouton pressé à la manette : le jeu demande un clic'); await page.evaluate(() => { __V.panne = ''; });
  if (!(await page.evaluate(() => Volant.pret))) await clic(page, 'connecte'); r = await reglages(page); const f = await page.evaluate(() => [__V.filtres.every((x) => x.vendorId === 0x046d && x.productId), __V.dev.opened, __V.ordres.every((o) => o[0] === 0 && o.length === 8)]);
  ok(r.regl.join() === 'ffb,ffbv,ffbi' && r.boutons === 2 && f.every(Boolean), 'un clic, et il est connecté : trois réglages, « Essayer », « Déconnecter »');
  await page.evaluate(() => { let t = performance.now(); const f = () => { const n = performance.now(); if (!window.__main) __V.pas(Math.min(1, (n - t) / 1000)); t = n; setTimeout(f, 16); }; f(); });          // le volant vit au rythme de l'horloge, même sur une machine lente
  const essai = async (x) => { await page.evaluate((x) => { Object.assign(__V, { x: 0, v: 0, mains: null, sens: 1 }, x); }, x); await reglages(page); await clic(page, 'essai'); await page.waitForFunction(() => !Volant.essai, null, { timeout: 60000 }); await page.waitForTimeout(80); return page.evaluate(() => [Volant.dit, NASDES.Game.profile.opt.ffbi, __V.f, Math.abs(__V.x)]); };
  let e = await essai({}); ok(/bon sens/.test(e[0]) && e[1] === 0 && e[2] === 0, 'essai, bon sens : « ' + e[0] + ' »');
  e = await essai({ sens: -1 }); ok(/corrigé/.test(e[0]) && e[1] === 1 && e[2] === 0, 'essai, volant qui part à l\'envers : « ' + e[0] + ' »'); e = await essai({ sens: -1 }); ok(/bon sens/.test(e[0]) && e[1] === 1, 'essai refait : « ' + e[0] + ' »');
  e = await essai({ mains: 0 }); ok(/Aucun mouvement/.test(e[0]) && e[1] === 1, 'essai, volant tenu : « ' + e[0] + ' »'); await page.evaluate(() => { __V.sens = 1; NASDES.Game.setOpt('ffbi', 0); });
  if (out) { await page.evaluate(() => { Object.assign(__V, { mains: 0 }); }); await reglages(page); await page.evaluate(() => $('ffbRow').scrollIntoView({ block: 'center' })); await page.screenshot({ path: path.join(out, 'reglages.png') }); }
  /* E */
  await page.evaluate(() => { __fige(); window.__main = true; if (NASDES.Game.calibOpen) NASDES.Game.closeCalib(); }); await page.waitForTimeout(300);
  const E = await page.evaluate(async () => {
    const G = NASDES.Game, V = __V, p = G.player, R = {}; __course('gt', 'road'); await __vert(); let k = 0, bon = 0, max = 0; const paquets = [[], [], []];
    await __pas(60 * 50, () => { if (G.race.state !== 'green' || p.surface || p.vf < 25 || Math.abs(p.vl) > 1 || Math.abs(V.mains) < 0.12) return; k++; if (V.f * V.x > 0) bon++; max = Math.max(max, Math.abs(V.f)); const a = Math.abs(V.mains); paquets[a < 0.3 ? 0 : a < 0.6 ? 1 : 2].push(Math.abs(V.f)); });
    const moy = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length); R.bon = bon / k; R.max = max; R.moy = paquets.map(moy); R.k = k; R.inconnu = V.inconnu || null; R.ressort = V.ressort;
    /* la courbe, à vitesse tenue : braquage, pluie, roues bloquées, arrière qui part */
    const F = (o, st) => Volant.force(Object.assign({}, p, { vf: 45, vl: 0, sb: 0, aLat: 0, pull: 0, lockK: 0, brk: 0, surface: 0, air: false, flip: false, tire: 0, dmg: 0 }, o), st, true, 1 / 60), o = {}; carPerf(p, o); const g = o.grip;
    R.courbe = [0, 0.2, 0.45, 0.75, 0.93, 1].map((s) => +F({ aLat: g * Math.pow(s, 1.25) * 1.08 }, s).toFixed(3)); R.droite = +F({ aLat: -g * 0.5 }, -0.6).toFixed(3); R.bloque = F({ aLat: g * 0.6, lockK: 1 }, 0.75); R.herbe = F({ aLat: g * 0.3, surface: 2 }, 0.75); R.arret = F({ vf: 0 }, 0.75); R.air = F({ air: true }, 0.75);
    R.survirage = F({ vl: -8, aLat: g * 0.8 }, 0.1); R.tire = F({ pull: 0.4 }, 0); const wet = Weather.wet; Weather.wet = 1; R.pluie = F({ aLat: g * 0.6 }, 0.75); Weather.wet = wet; return R;
  });
  ok(E.k > 400 && E.bon > 0.97 && E.max <= 0.61 && !E.inconnu && !E.ressort, 'cinquante secondes de course GT : la force ramène au centre ' + Math.round(E.bon * 100) + ' % du temps, ' + Math.round(E.max * 100) + ' % au plus (réglage à 60 %)');
  ok(E.moy[0] < E.moy[1] && E.moy[1] < E.moy[2], 'plus on tourne, plus il durcit : ' + E.moy.map((x) => Math.round(x * 100) + ' %').join(', '));
  const C = E.courbe; ok(Math.abs(C[0]) < 0.01 && C[1] < 0 && C[2] < C[1] && C[3] < C[2] && E.droite > 0, 'à gauche il pousse à droite, et l\'inverse : ' + C.join(' ')); ok(C[4] > C[3] && C[5] > C[4] * 0.9, 'à la limite (' + C[4] + ') et au-delà (' + C[5] + ') il s\'allège : ' + C[3] + ' avant');
  ok(E.bloque > C[3] * 0.4 && E.pluie > C[3] && E.herbe > C[3], 'plus léger roues bloquées (' + E.bloque.toFixed(2) + '), sous la pluie (' + E.pluie.toFixed(2) + '), dans l\'herbe (' + E.herbe.toFixed(2) + ')'); ok(E.arret === 0 && E.air === 0, 'à l\'arrêt et en l\'air : rien'); ok(E.survirage < C[1] - 0.2 && E.tire > 0.1, 'l\'arrière part : il tire vers le contre-braquage (' + E.survirage.toFixed(2) + ') ; direction faussée : il tire du même côté (' + E.tire.toFixed(2) + ')');
  const S = await page.evaluate(async () => {
    const G = NASDES.Game, V = __V, p = G.player, T0 = [Track.surfaceAt, Track.kerbAt, collideWalls], R = {}; collideWalls = () => {};          // une grande dalle plate, sans mur
    Track.kerbAt = () => false; Track.surfaceAt = () => 0; window.__lache = true;
    /* lâché : il revient au centre, sans osciller */
    const lance = (v) => { p.out = p.gone = p.hold = false; p.pull = 0; p.x = p.z = 0; p.vx = Math.sin(p.th) * v; p.vz = Math.cos(p.th) * v; p.w = p.vl = 0; p.thr = 0; }, c0 = p.ctrl; p.ctrl = G.playerCtrl = (c, dt) => { c.thr = 0.5; c.brk = 0; c.steer += (Input.state.steer - c.steer) * (1 - Math.exp(-dt / 0.1)); V.mains = null; };
R.lache = []; for (const [v, x] of [[20, 0.5], [30, 1], [50, 0.5], [85, 0.5]]) { V.mains = null; Object.assign(V, { x, v: 0 }); lance(v); Volant.M.f = 0; let fin = 0, min = 1; await __pas(150, (i) => { min = Math.min(min, V.x); if (i > 110) fin = Math.max(fin, Math.abs(V.x)); }); R.lache.push([+fin.toFixed(3), +min.toFixed(3)]); }
    /* secousses, volant tenu droit : écart entre deux images, sur vibreur, dans l'herbe, sur route */
    const secoue = async (surf, kerb, o) => { Object.assign(G.profile.opt, { ffb: 3, ffbv: 2, ffbi: 0 }, o); p.ctrl = G.playerCtrl = (c) => { c.thr = 0.5; c.brk = 0; c.steer = 0; V.mains = 0; }; Track.surfaceAt = () => surf; Track.kerbAt = () => kerb; lance(45); await __pas(40); lance(45); let a = 0, n = 0; await __pas(60, () => { a += Math.abs(V.f); n++; }); return +(a / n).toFixed(3); };
    R.route = await secoue(0, false); R.vibreur = await secoue(0, true); R.herbe = await secoue(2, false); R.sans = await secoue(0, true, { ffbv: 0 }); R.fort = await secoue(0, true, { ffbv: 3 }); R.moitie = await secoue(0, true, { ffb: 1 });
    await secoue(0, false); lance(45); p.impact = 9; let ch = 0; await __pas(6, () => { ch = Math.max(ch, Math.abs(V.f)); }); R.choc = +ch.toFixed(2);
    /* F : chaque réglage seul, braquage tenu */
    const tient = async (o) => { Object.assign(G.profile.opt, { ffb: 3, ffbv: 2, ffbi: 0 }, o); p.ctrl = G.playerCtrl = (c, dt) => { c.thr = 0.6; c.brk = 0; V.mains = -0.45; c.steer += (Input.state.steer - c.steer) * (1 - Math.exp(-dt / 0.1)); }; Track.surfaceAt = () => 0; Track.kerbAt = () => false; Object.assign(V, { x: -0.45, v: 0 }); lance(45); await __pas(90); return +(-V.f).toFixed(3); };          // positif : vers le centre
    R.niv = []; for (const n of [0, 1, 2, 3, 4, 5]) R.niv.push(await tient({ ffb: n })); R.ressort = [V.ressort]; await tient({ ffb: 0 }); R.ressort.push(V.ressort); R.inv = await tient({ ffbi: 1 }); R.sec = await tient({ ffbv: 0 });
    Object.assign(G.profile.opt, { ffb: 3, ffbv: 2, ffbi: 0 }); await tient({}); R.f0 = V.f;
    /* G : la force se coupe tout de suite */
    const apres = async (f, g) => { await tient({}); const a = -V.f; f(); await __pas(2); const b = V.f; if (g) g(); return [+a.toFixed(2), +b.toFixed(2)]; };
    R.coupe = { pause: await apres(() => G.setPause(true), () => G.setPause(false)), auto: await apres(() => { p.ai = {}; p.ctrl = () => {}; }, () => { p.ai = null; }), abandon: await apres(() => { p.out = true; }, () => { p.out = false; }), menu: await apres(() => document.body.classList.add('inmenu'), () => document.body.classList.remove('inmenu')), replay: await apres(() => { Replay.on.v = true; }, () => { Replay.on.v = false; }) };
    await tient({}); const a = -V.f; window.dispatchEvent(new Event('pagehide')); R.coupe.fermée = [+a.toFixed(2), V.f];
    await tient({}); const b = -V.f; await new Promise((r) => setTimeout(r, 700)); R.coupe['boucle arrêtée'] = [+b.toFixed(2), V.f];
    await tient({}); V.manette(false); V.evt('disconnect'); await __pas(3); R.debranche = [Volant.pret, V.dev.opened]; V.manette(true); V.accord = true; V.evt('connect'); await new Promise((r) => setTimeout(r, 60)); R.rebranche = [Volant.pret, V.dev.opened];
    V.panne = 'envoyer'; await tient({}); await __pas(30); R.muet = [Volant.pret, Volant.dit]; V.panne = '';
    Track.surfaceAt = T0[0]; Track.kerbAt = T0[1]; collideWalls = T0[2]; return R;
  });
  ok(S.lache.every(([fin, min]) => fin < 0.15 && min > -0.15), 'volant lâché à moitié tourné à 70, 180 et 300 km/h, et en butée à 110 : il revient au centre sans osciller, à son frottement près (il reste ' + S.lache.map((x) => x[0]).join(', ') + ' ; il dépasse de ' + S.lache.map((x) => Math.max(0, -x[1])).join(', ') + ')');
  ok(S.route < 0.03 && S.vibreur > 0.06 && S.herbe > 0.04 && S.choc > 0.12, 'secousses : route ' + S.route + ', vibreur ' + S.vibreur + ', herbe ' + S.herbe + ', choc ' + S.choc);
  ok(S.sans < 0.03 && S.fort > S.vibreur * 1.2 && S.moitie < S.vibreur * 0.6 && Math.abs(S.sec - S.niv[3]) < 0.03, 'les secousses se règlent sans toucher à la force : ' + [S.sans, S.vibreur, S.fort].join(', '));
  ok(S.niv[0] === 0 && S.niv.every((v, i) => !i || v > S.niv[i - 1]) && Math.abs(S.niv[5] / S.niv[1] - 5) < 0.8, 'force de 0 à 100 % : ' + S.niv.join(' ')); ok(S.ressort.join() === 'false,true', 'coupée : le volant retrouve son propre ressort'); ok(Math.abs(S.inv + S.niv[3]) < 0.03, 'sens inversé : ' + S.inv);
  for (const k in S.coupe) ok(Math.abs(S.coupe[k][0]) > 0.1 && S.coupe[k][1] === 0, 'force coupée, ' + k + ' : ' + S.coupe[k].join(' → ')); ok(!S.debranche[0] && S.rebranche.every(Boolean), 'débranché en course, puis rebranché : il revient tout seul'); ok(!S.muet[0] && /ne répond plus/.test(S.muet[1]), 'volant muet : le jeu continue et le dit');
  { const e = errs.filter((x) => !/anti-triche/.test(x)); ok(!e.length, 'aucune erreur de page ' + (e[0] || '')); } await ctx.close();          // l'anti-triche voit la dalle du banc (route et murs remplacés) : c'est son travail
  /* B, fin : rouvrir le jeu */
  { const o = await ouvre(br, { accord: true }); await o.page.waitForTimeout(300); const d = await o.page.evaluate(() => [Volant.pret, __V.demandes]); ok(d[0] && !d[1], 'jeu rouvert : le volant revient sans rien redemander'); await reglages(o.page); await clic(o.page, 'oublie'); const z = await o.page.evaluate(() => [Volant.pret, __V.dev.oublie, __V.dev.opened]); ok(z.join() === 'false,true,false', '« Déconnecter » : l\'accord est rendu'); await o.ctx.close(); }
  /* D : même conduite, avec et sans le retour de force. La boucle du jeu est arrêtée avant l'ouverture : pas une image de plus d'une page à l'autre */
  const etat = async (v, o) => { const x = await ouvre(br, v, o, { init: 'window.requestAnimationFrame = () => 0;' + faux(v) }); await x.page.evaluate(AIDE); const h = await x.page.evaluate(async () => { __fige(); __course('gt', 'road', { main: true }); await __vert(); await __pas(60 * 25); const G = NASDES.Game; return [JSON.stringify(G.cars.map((c) => [c.x, c.z, c.th, c.vx, c.vz, c.tire, c.rank])), Volant.envois, G.player.dist]; }); ok(!x.errs.length, 'pas d\'erreur ' + (x.errs[0] || '')); await x.ctx.close(); return h; };
  const h0 = await etat({ branche: false }), h1 = await etat({ accord: true }), h2 = await etat({ accord: true }, { ffb: 0 }); ok(h0[0] === h1[0] && h0[0] === h2[0] && h0[1] === 0 && h1[1] > 100 && h0[2] > 300, 'vingt-cinq secondes de course : les mêmes voitures au même endroit, sans volant (0 ordre), avec (' + h1[1] + ' ordres) et force coupée (' + h2[1] + ')');
  /* H */
  { const o = await ouvre(br, { accord: true }, { lang: 2 }); await o.page.waitForTimeout(300); const t = await reglages(o.page), q = await o.page.evaluate(() => [$('calRows').textContent, [NASDES.Game.profile.opt.ffb, NASDES.Game.profile.opt.ffbv, NASDES.Game.profile.opt.ffbi].join()]); ok(/Force feedback/.test(t.ligne) && /Wheel force/.test(q[0]) && !/Secousses|Essayer|Coupée/.test(q[0]), 'anglais : ' + t.ligne.slice(0, 70)); ok(q[1] === '3,2,0', 'ancienne sauvegarde : force à 60 %, secousses normales, sens normal'); await o.ctx.close(); }
  await br.close(); L.close(); console.log(fails.length ? fails.length + ' échec(s)' : 'Tout est bon'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.log('ÉCHEC ' + (e && e.stack || e)); process.exit(1); });
