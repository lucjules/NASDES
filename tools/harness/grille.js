#!/usr/bin/env node
'use strict';
/* Banc de la grille habitée (docs/GRILLE.md, js/15zzha-grille.js et 15zzhb-grilles.js), dans les 25 sports :
   A. chaque voiture a du monde autour d'elle, personne n'est dans une voiture ni sur la piste quand les feux s'allument (ou que le peloton part) ;
      la scène du sport se joue sans erreur, chaque phrase a son anglais, tout est rendu à la fin (voitures visibles, personne d'oublié) ;
   B. sans présentation (réglage « Non », ou circuit déjà présenté) : la grille n'est pas vide non plus ;
   C. « Passer le tour de lancement » et « … de formation » : drapeau vert ou feux en quelques secondes, même ordre, personne l'un dans l'autre ;
   D. la course est la même, au bit près, avec et sans ces gens.
   Usage : node tools/harness/grille.js [--only=kart,gp] [--skip=A,B,C,D] [--part=1/2] [--lv=3] [--shots=dossier] [--sky=night] [--pluie] [--w=1280 --h=720] [--intro=2] */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const FIGE = '(() => { const R = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.__fige ? 0 : R(f)); })();';          // le jeu n'avance que par le banc (posé avant lui : l'anti-triche ne voit rien changer)
const SH = arg('shots', ''), LV = +arg('lv', SH ? 7 : 5), SKIP = arg('skip', '').split(','), SKY = arg('sky', ''), PL = process.argv.includes('--pluie'), INTRO = +arg('intro', 2);
(async () => {
  const br = await L.browser(); let bad = 0; const ko = (s) => { bad++; console.log('ÉCHEC  ' + s); }; if (SH) fs.mkdirSync(SH, { recursive: true });
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { init: FIGE, timeout: 240000, viewport: { width: +arg('w', 1280), height: +arg('h', 720) }, storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: LV, qv: 4, lang: 1, tvintro: INTRO, qualy: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) } });
  await page.evaluate(() => { window.__fige = true; return Perso.load(); });
  const ids = arg('only', '') ? arg('only', '').split(',') : await page.evaluate(() => DISCIPLINES.map((d) => d.id));
  { const m = /^(\d)\/(\d)$/.exec(arg('part', '')); if (m) { const L0 = ids.filter((x, i) => i % +m[2] === +m[1] - 1); ids.length = 0; ids.push(...L0); } }
  await page.evaluate(([sky, pl]) => {
    window.__go = (id, o) => { const G = NASDES.Game; o = o || {}; Podium.end(); G.endSpecial && G.endSpecial(); if (!o.encore) Tele.oublie(); G.setMode('quick'); G.raceDiscId = id; G.trackOverride = DISC[id].tracks[0]; if (sky) G.raceSky = () => sky; G.profile.opt.tvintro = o.intro == null ? 2 : o.intro; G.profile.opt.formation = o.form ? 1 : 0; G.startRace(o.seed || 5); if (pl) { Weather.rain = 0.7; Weather.wet = 0.8; } G.race.laps = 12; G.race.state = 'menu'; G.beginRace(); return G; };
    /* relevé : gens, voitures sans personne, gens dans une voiture, gens sur la piste (rang du premier pris en faute) */
    window.__vu = () => { const G = NASDES.Game, P = Grille.gens.filter((p) => !p.off), cars = G.cars.filter((c) => !c.absent && !c.gone), q = {}, seul = cars.filter((c) => !P.some((p) => p.c === c)).length; let dedans = '', piste = 0, nan = 0, pire = 0;
      for (const p of P) { if (!isFinite(p.x + p.y + p.z + p.yaw)) nan++; Track.project(p.x, p.z, q, p.s); const m = Math.abs(q.lat); if (m < Track.HW - 0.1) { piste++; pire = Math.max(pire, Track.HW - m); } for (const c of cars) { const dx = p.x - c.x, dz = p.z - c.z, a = dx * Math.sin(c.th) + dz * Math.cos(c.th), b = dx * Math.cos(c.th) - dz * Math.sin(c.th); if (Math.abs(a) < c.hl - 0.05 && Math.abs(b) < Math.min(c.hw - 0.08, Grille.flanc(c) + 0.18)) dedans = p.pose + ' de #' + p.c.num + ' dans #' + c.num; } }
      return { n: P.length, cars: cars.length, seul, dedans, piste, nan, pire: +pire.toFixed(1), mode: Grille.mode, state: G.race.state, t: +G.race.t.toFixed(2) }; };
  }, [SKY, PL]);
  if (!SKIP.includes('A')) for (const id of ids) {
    const t0 = Date.now(), n0 = errs.length; await page.evaluate(() => I18N.missing.clear());
    const I = await page.evaluate((id) => { const G = window.__go(id); G.update(1 / 60); return Tele.intro ? { S: Tele.intro.S, T: Tele.intro.T, vu: window.__vu(), start: G.startMode } : null; }, id);
    if (!I) { ko(id + ' : pas de présentation'); continue; }
    const cout = I.S.find((x) => x[2] === 'cout'); if (!cout) ko(id + ' : pas de scène du sport'); if (I.T > 28) ko(id + ' : présentation de ' + I.T + ' s'); if (I.vu.seul) ko(id + ' : ' + I.vu.seul + ' voiture(s) sans personne'); if (I.vu.dedans) ko(id + ' : ' + I.vu.dedans); if (I.vu.nan) ko(id + ' : place invalide');
    const plans = I.S.map((x) => [x[0] + (x[1] - x[0]) * 0.55, x[2]]); if (SH) for (const x of I.S) if (x[2] === 'cout') plans.push([x[0] + (x[1] - x[0]) * 0.2, 'cout-a']); plans.sort((a, b) => a[0] - b[0]); let act = 0, tri = 0;
    for (const [t, k] of plans) {
      const r = await page.evaluate(async ([t, sh]) => { const G = NASDES.Game; let n = 0; while (Tele.intro && Tele.intro.t < t && n++ < 1200) G.update(1 / 30); await Perso.images(); let tri = 0; if (sh) { for (let i = 0; i < 12; i++) { await new Promise((r) => setTimeout(r, 32)); G.update(1 / 900); } const R = G.renderer.info; R.autoReset = false; R.reset(); G.render(); tri = R.render.triangles; R.autoReset = true; } const c = G.camera.position; return { act: Grille.acteurs.length, nan: !isFinite(c.x + c.y + c.z) || Grille.acteurs.some((a) => !isFinite(a.p.root.position.x + a.p.root.position.y)), fr: [...I18N.missing], tri }; }, [t, !!SH]);
      if (r.nan) ko(id + ' : plan ' + k + ' : place invalide'); act = Math.max(act, r.act); tri = Math.max(tri, r.tri); if (SH) await page.screenshot({ path: path.join(SH, id + '-' + k + '.jpg'), type: 'jpeg', quality: 84 });
    }
    if (cout && act < 2) ko(id + ' : la scène n\'a que ' + act + ' personnage(s)');
    /* le départ : la piste est libre à temps */
    const D = await page.evaluate(async (sh) => { const G = NASDES.Game; let n = 0; while (Tele.intro && n++ < 1200) G.update(1 / 30); const p = G.player, hid = G.cars.filter((c) => !c.absent && !c.gone && !c.group.visible).length, arr = Starts.arrested(G.startMode), lim = arr ? 2.5 : 2; let img = 0; while (G.race.state === 'grid' && G.race.t < lim - 0.02 && n++ < 3000) { G.update(1 / 60); if (sh && !img && G.race.t > 0.3) { img = 1; G.render(); window.__img = G.renderer.domElement.toDataURL('image/jpeg', 0.85); } } while (arr && G.race.t < 2.5 && n++ < 4000) G.update(1 / 60); return Object.assign(window.__vu(), { hid, arr }); }, !!SH);
    if (SH) fs.writeFileSync(path.join(SH, id + '-part.jpg'), Buffer.from(String(await page.evaluate(() => window.__img)).split(',')[1] || '', 'base64'));
    if (D.piste) ko(id + ' : ' + D.piste + ' personne(s) sur la piste ' + (D.arr ? 'au premier feu' : 'au départ du peloton') + ' (' + D.pire + ' m du bord)'); if (D.hid) ko(id + ' : ' + D.hid + ' voiture(s) restée(s) cachée(s)');
    const E = await page.evaluate(() => { const G = NASDES.Game; let n = 0; const p = G.player; AI.make(p, G.rng, 0, false); const pc = p.ctrl; p.ctrl = (c, d) => AI.control(c, d, G); while (n++ < 60 * 70 && (G.race.state !== 'green' || G.time - G.race.greenTime < 26)) G.update(1 / 60); p.ctrl = pc; p.ai = null; return { gens: Grille.gens.length, act: Grille.acteurs.length, st: G.race.state, v: Math.round(p.vf || 0) }; });
    if (E.gens || E.act) ko(id + ' : ' + E.gens + ' personne(s) et ' + E.act + ' personnage(s) oubliés en course');
    const en = await page.evaluate((id) => { setLang('en'); I18N.missing.clear(); window.__go(id); const G = NASDES.Game; let n = 0; const c = Tele.intro && Tele.intro.S.find((x) => x[2] === 'cout'); while (c && Tele.intro && Tele.intro.t < c[0] + 0.5 && n++ < 900) G.update(1 / 30); const m = [...I18N.missing]; Tele.skip(); setLang('fr'); return m; }, id);
    if (en.length) ko(id + ' : sans anglais : ' + en.slice(0, 5).join(' | ')); if (errs.length > n0) ko(id + ' : ' + errs[n0]);
    console.log('OK     ' + id.padEnd(8) + I.vu.n + ' personnes pour ' + I.vu.cars + ' voitures · scène : ' + act + ' personnages · ' + I.S.map((x) => x[2]).join(' ') + ' · ' + I.T.toFixed(1) + ' s' + (tri ? ' · ' + Math.round(tri / 1000) + ' k triangles' : '') + ' · ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  }
  if (!SKIP.includes('B')) for (const id of ids.filter((x, i) => ids.length < 8 || i % 4 === 0)) {
    const r = await page.evaluate((id) => { const G = window.__go(id, { intro: 0 }); G.update(1 / 60); const a = window.__vu(); let n = 0; while (G.race.t < 1.95 && n++ < 300) G.update(1 / 60); return { a, b: window.__vu(), intro: !!Tele.intro }; }, id);
    if (r.intro) ko(id + ' : présentation malgré le réglage'); if (r.a.seul) ko(id + ' : sans présentation, ' + r.a.seul + ' voiture(s) sans personne'); if (r.b.pire > 3.6) ko(id + ' : sans présentation, il reste du monde au milieu de la piste (' + r.b.pire + ' m du bord)'); console.log('OK     ' + id.padEnd(8) + 'sans présentation : ' + r.a.n + ' personnes, la piste se vide');
  }
  if (!SKIP.includes('C')) for (const [id, form] of [['stock', 0], ['hyper', 0], ['dirt', 0], ['heavy', 0], ['indy', 1], ['gp', 1]].filter((x) => !arg('only', '') || ids.includes(x[0]))) {
    const r = await page.evaluate(([id, form]) => {
      const G = window.__go(id, { intro: 0, form }), p = G.player; AI.make(p, G.rng, 0, false); const pc = p.ctrl; p.ctrl = (c, d) => AI.control(c, d, G); let n = 0; while (!Grille.peut(G) && n++ < 900) G.update(1 / 60); for (let i = 0; i < 90; i++) G.update(1 / 60);
      const bt = document.getElementById('passe'), vu = !!bt && bt.classList.contains('on') && bt.textContent, avant = G.order.map((c) => c.id).join(), t0 = G.time, ok = Grille.passe(G); let choc = 0; const L = G.cars.filter((c) => !c.absent && !c.gone); for (const a of L) for (const b of L) if (a.id < b.id && Math.abs(Track.wrapDelta(a.pj.s, b.pj.s)) < a.hl + b.hl && Math.abs(a.pj.lat - b.pj.lat) < a.hw + b.hw) choc++;
      const apres = G.order.map((c) => c.id).join(); n = 0; while (!(G.race.state === 'green' && G.race.flag === 'green' && !G.race.rolling && !G.race.formation) && n++ < 60 * 40) G.update(1 / 60); const t = G.time - t0, sol = L.filter((c) => Math.abs(c.pj.lat) > Track.HW + 1).length; for (let i = 0; i < 60 * 8; i++) G.update(1 / 60); const out = { vu, ok, choc, ordre: avant === apres, t: +t.toFixed(1), sol, tour: p.lapNo, dmg: Math.round(Math.max(...L.map((c) => c.dmg || 0))), v: Math.round(p.vf) }; p.ctrl = pc; p.ai = null; return out;
    }, [id, form]);
    if (!r.vu) ko(id + ' : pas de bouton pour passer le tour'); if (!r.ok) ko(id + ' : le tour ne se passe pas'); if (r.choc) ko(id + ' : ' + r.choc + ' voitures l\'une dans l\'autre'); if (!r.ordre) ko(id + ' : l\'ordre a changé'); if (r.t > (form && id === 'gp' ? 10 : 4)) ko(id + ' : encore ' + r.t + ' s avant le départ'); if (r.sol) ko(id + ' : ' + r.sol + ' voitures hors de la piste'); if (r.tour > 1) ko(id + ' : tour ' + r.tour + ' au départ');
    console.log('OK     ' + id.padEnd(8) + '« ' + String(r.vu).trim() + ' » : départ ' + r.t + ' s plus tard, dégâts les plus forts 8 s après : ' + r.dmg + ' %');
  }
  if (!SKIP.includes('D')) for (const id of ['stock', 'gp', 'kart'].filter((x) => !arg('only', '') || ids.includes(x))) {
    const run = (sans) => page.evaluate(([id, sans]) => { const F = {}; if (sans) for (const k in GRILLES) { F[k] = GRILLES[k]; delete GRILLES[k]; } const G = window.__go(id, { intro: 0, seed: 11 }); let n = 0; while (n++ < 60 * 25) G.update(1 / 60); const s = G.cars.filter((c) => !c.absent).map((c) => [c.x, c.z, c.vx, c.vz, c.dmg].join()).join('|'), g = Grille.gens.length; if (sans) Object.assign(GRILLES, F); return { s, g }; }, [id, sans]);
    const a = await run(false), b = await run(true); if (a.s !== b.s) ko(id + ' : la course change avec les gens de la grille'); else console.log('OK     ' + id.padEnd(8) + 'même course avec et sans eux');
  }
  if (errs.length) ko('erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  console.log(bad ? bad + ' ÉCHEC(S)' : 'TOUT PASSE'); await ctx.close(); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
