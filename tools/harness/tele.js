#!/usr/bin/env node
'use strict';
/* Banc de la retransmission télé (refonte R8), dans 3 disciplines (ovale en départ lancé, départ arrêté, karting) :
   A. avant-course : durée ≤ 25 s, la grille attend (chrono de grille à 0, voitures immobiles), les plans s'enchaînent ;
      passable d'un appui : touche Entrée, bouton A de la manette (simulée), toucher ; Entrée ne relance pas la course.
   B. habillage en course (2 min, pilote automatique, 2 tailles d'écran) : aucun bandeau ne couvre la colonne ni la fenêtre
      relative ; relevé des bandeaux montrés ; bagarre mise en avant dans la colonne ; pénalité forcée → bandeau.
   C. caméra télé « Neutralisations » : la caméra de retransmission pendant une neutralisation, puis retour à la caméra d'avant ;
      « Toujours » : caméra télé, et la bagarre filmée en pilote automatique ; chrono de l'arrêt au stand.
   Captures : --shots=dossier (avant-course et course de chaque discipline).
   Usage : node tools/harness/tele.js [--shots=docs/refonte/R8] [--out=fichier.txt] [--lang=fr|en] [--skip=A,B,C] */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const SKIP = arg('skip', '').split(','), SHOTS = arg('shots', ''), OUT = arg('out', ''), LANG = arg('lang', 'fr'), KEY = 'ovalia.save.v3';
const lines = [], fails = [];
const say = (s) => { lines.push(s); console.log(s); };
const fail = (s) => { fails.push(s); say('  ÉCHEC : ' + s); };
const storage = () => ({ [KEY]: JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, qualy: 0, tvintro: 2, msgs: 1, tvgfx: 1, tvcam: 0, lang: LANG === 'en' ? 2 : 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) });
const PAD = () => {
  const gp = { b: new Array(17).fill(false), on: false }; window.__gp = gp;
  const mk = () => ({ id: 'manette simulée', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: gp.b.map((p) => ({ pressed: p, touched: p, value: p ? 1 : 0 })) });
  Object.defineProperty(navigator, 'getGamepads', { value: () => (gp.on ? [mk(), null, null, null] : [null, null, null, null]), configurable: true });
};
/* une course rapide prête sur la grille, par le même chemin que le bouton « Course » (beginRace → avant-course) */
async function go(page, disc, tid, seed, encore) {          // encore : rejouer sans oublier les circuits déjà présentés
  return page.evaluate(([disc, tid, seed, encore]) => {
    if (!encore) Tele.oublie();
    const G = NASDES.Game; G.hideTitle && G.hideTitle(); G.endSpecial(); G.setMode('quick');
    G.trackOverride = tid; G.raceDiscId = disc; G.startRace(seed); G.race.laps = 6; G.race.state = 'menu'; G.beginRace();
    const I = Tele.intro; return I ? { T: I.T, S: I.S.map((x) => x[2]), oval: I.oval, mode: G.startMode } : null;
  }, [disc, tid, seed, encore]);
}
const st = (page) => page.evaluate(() => { const G = NASDES.Game, p = G.player; return { intro: !!Tele.intro, k: Tele.intro ? Tele.intro.k : '', t: Tele.intro ? +Tele.intro.t.toFixed(2) : 0, Rt: +G.race.t.toFixed(3), state: G.race.state, px: +p.x.toFixed(2), pz: +p.z.toFixed(2), enterAt: G._enterAt || 0, cam: ChaseCam.mode }; });
const step = (page, sec) => L.sim(page, sec, { drawEvery: 0, auto: false });

async function partA(br, D) {
  const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: storage(), init: PAD, locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  await page.waitForTimeout(800);
  const I = await go(page, D.disc, D.track, 7);
  if (!I) { fail(D.name + ' : pas d\'avant-course'); await ctx.close(); return; }
  if (I.T > 25) fail(D.name + ' : avant-course de ' + I.T + ' s (> 25 s)');
  const s0 = await st(page); let sec = 0, moved = false, rt = false; const seen = [];
  while (sec < 40) {
    await step(page, 0.5); sec += 0.5; const s = await st(page);
    if (!s.intro) break;
    if (!seen.includes(s.k)) {
      seen.push(s.k);
      if (SHOTS) { const w = s.k === 'grid' ? 3.5 : 0.6; await step(page, w); sec += w; /* la grille se remplit rangée par rangée : capture à mi-plan */ await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(SHOTS, 'avant-course-' + D.id + '-' + s.k + '.jpg'), type: 'jpeg', quality: 80 }); }
    }
    if (Math.abs(s.px - s0.px) + Math.abs(s.pz - s0.pz) > 0.05) moved = true;
    if (s.Rt > 0) rt = true;
  }
  const s1 = await st(page);
  if (s1.intro) fail(D.name + ' : l\'avant-course ne se termine pas');
  if (moved) fail(D.name + ' : les voitures ont bougé pendant l\'avant-course');
  if (rt) fail(D.name + ' : le chrono de la grille a tourné pendant l\'avant-course');
  await step(page, 3); const s2 = await st(page);
  if (!(s2.Rt > 0)) fail(D.name + ' : la grille ne repart pas après l\'avant-course');
  say('  ' + D.name + ' (' + D.track + ', départ ' + I.mode + ') : ' + I.S.join(' → ') + ' · ' + I.T + ' s au plus · grille immobile, chrono arrêté, puis départ (t ' + s2.Rt + ' s)');
  if (await go(page, D.disc, D.track, 7, true)) fail(D.name + ' : l\'avant-course revient alors que ce circuit vient d\'être présenté');
  /* passer : Entrée, bouton A, toucher */
  const how = [];
  for (const [nm, act] of [['Entrée', async () => { await page.keyboard.press('Enter'); }], ['bouton A', async () => { await page.evaluate(() => { window.__gp.on = true; window.__gp.b[0] = true; }); await step(page, 0.05); await page.evaluate(() => { window.__gp.b[0] = false; }); }], ['toucher', async () => { await page.mouse.click(640, 300); }]]) {
    await go(page, D.disc, D.track, 8); await step(page, 2);
    const a = await st(page); if (!a.intro) { fail(D.name + ' : avant-course absente avant « ' + nm + ' »'); continue; }
    const t0 = Date.now(); await act(); await page.waitForTimeout(60);
    const b = await st(page);
    if (b.intro) fail(D.name + ' : « ' + nm + ' » ne passe pas l\'avant-course');
    else if (b.state !== 'grid') fail(D.name + ' : « ' + nm + ' » a changé la course (' + b.state + ')');
    else if (b.enterAt) fail(D.name + ' : Entrée a aussi demandé de recommencer la course');
    else how.push(nm + ' (' + (Date.now() - t0) + ' ms)');
    await page.evaluate(() => { window.__gp.on = false; });
  }
  say('    passée d\'un appui : ' + how.join(' · '));
  if (errs.length) fail(D.name + ' : erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  await ctx.close();
}

async function partB(br, D, vp, tag) {
  const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: storage(), viewport: vp, locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  await page.waitForTimeout(800);
  await go(page, D.disc, D.track, 11); await page.evaluate(() => { Tele.skip(); NASDES.Game.race.laps = 30; });
  const kinds = {}; let over = 0, samples = 0, tvb = 0, shot = false, pen = false, n = 0;
  for (let i = 0; i < 480; i++) {
    await L.sim(page, 0.25, { drawEvery: 0, auto: true });
    if (i === 160 && !pen) { pen = true; await page.evaluate(() => { const G = NASDES.Game, c = G.order[3]; if (c) { const np = G.noPen; G.noPen = false; c.pen = null; Rules.penalize(G, c, 'contact'); G.noPen = np; } }); }
    await L.frames(page, 2);          // l'écran se range juste avant chaque image (15zzzk-place.js) : on mesure ce qui est peint
    const r = await page.evaluate(() => {
      const box = (id) => { const e = document.getElementById(id); if (!e) return null; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return null; const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 ? { l: b.left, r: b.right, t: b.top, b: b.bottom } : null; };
      const K = [box('tower'), box('relative')].filter(Boolean), V = ['tvg', 'tvPit', 'tvFlag'].map((id) => [id, box(id)]).filter((x) => x[1]);
      const hit = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
      const tvg = document.getElementById('tvg');
      return { over: V.filter(([, v]) => K.some((k) => hit(v, k))).map((x) => x[0]), shown: V.map((x) => x[0]), k: tvg && tvg.classList.contains('on') ? (tvg.className.match(/k-(\w+)/) || [])[1] : '', txt: tvg ? tvg.textContent : '', tvb: document.querySelectorAll('#tower .row.tvb').length, done: NASDES.Game.player.finished || NASDES.Game.race.state === 'finished' };
    });
    samples++;
    if (r.shown.length) n++;
    if (r.over.length) { over++; if (over <= 3) fail(D.name + ' ' + tag + ' : bandeau ' + r.over.join(', ') + ' sur la colonne ou la fenêtre relative (« ' + r.txt + ' »)'); }
    if (r.k) kinds[r.k] = (kinds[r.k] || 0) + 1;
    if (r.tvb) tvb++;
    if (SHOTS && !shot && tag === '1280' && r.k === 'bat') { shot = true; await page.evaluate(() => { NASDES.Game.towerT = 9; NASDES.Game.update(1 / 60); NASDES.Game.render(); }); await page.screenshot({ path: path.join(SHOTS, 'course-' + D.id + '-bagarre.jpg'), type: 'jpeg', quality: 80 }); }
    if (r.done) break;
  }
  if (!kinds.bat) fail(D.name + ' ' + tag + ' : aucune bagarre montrée en 2 min');
  if (!kinds.pen) fail(D.name + ' ' + tag + ' : la pénalité forcée n\'a pas eu de bandeau');
  if (kinds.bat && !tvb) fail(D.name + ' ' + tag + ' : la bagarre n\'est pas mise en avant dans la colonne');
  say('  ' + D.name + ' · ' + tag + ' : ' + samples + ' relevés, bandeau visible ' + n + ' fois, sur la colonne ou la fenêtre relative : ' + over + ' · bandeaux : ' + Object.keys(kinds).map((k) => k + ' ×' + kinds[k]).join(', ') + ' · colonne mise en avant : ' + tvb + ' relevés');
  if (errs.length) fail(D.name + ' ' + tag + ' : erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  await ctx.close();
}

async function partC(br, D) {
  const s = storage(), o = JSON.parse(s[KEY]); o.opt.tvcam = 1; s[KEY] = JSON.stringify(o);
  const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: s });
  await page.waitForTimeout(800);
  await go(page, D.disc, D.track, 12); await page.evaluate(() => { Tele.skip(); NASDES.Game.race.laps = 30; });
  await L.sim(page, 40, { drawEvery: 0, auto: true });
  const c0 = (await st(page)).cam;
  await page.evaluate(() => { const G = NASDES.Game; Rules.caution(G, 'debris'); });
  await L.sim(page, 2, { drawEvery: 0, auto: true });
  const c1 = await page.evaluate(() => ({ cam: ChaseCam.mode, flag: NASDES.Game.race.flag, ph: NASDES.Game.race.cphase }));
  let k = 0, c2 = null; while (k++ < 240) { await L.sim(page, 0.5, { drawEvery: 0, auto: true }); c2 = await page.evaluate(() => ({ cam: ChaseCam.mode, flag: NASDES.Game.race.flag })); if (c2.flag !== 'yellow') break; }
  await L.sim(page, 1, { drawEvery: 0, auto: true }); const c3 = (await st(page)).cam;
  if (c1.flag !== 'yellow') fail(D.name + ' : la neutralisation forcée n\'a pas eu lieu');
  else if (c1.cam !== 4) fail(D.name + ' : pas de caméra télé pendant la neutralisation (caméra ' + c1.cam + ')');
  if (c3 !== c0) fail(D.name + ' : la caméra ne revient pas à la caméra d\'avant (' + c3 + ' au lieu de ' + c0 + ')');
  say('  ' + D.name + ' : caméra ' + c0 + ' → neutralisation : caméra télé (' + c1.cam + ') → drapeau vert après ' + (k / 2) + ' s : caméra ' + c3);
  /* « Toujours » : la caméra télé toute la course ; en pilote automatique, elle suit la bagarre (ou la tête) */
  const al = await page.evaluate(() => { const G = NASDES.Game; Save.opt.tvcam = 2; for (let i = 0; i < 60; i++) G.update(1 / 60); const r = { cam: ChaseCam.mode, other: Tele.subject(G) !== G.player, auto: !!G.player._autoOn }; Save.opt.tvcam = 0; for (let i = 0; i < 30; i++) G.update(1 / 60); r.back = ChaseCam.mode; return r; });
  if (al.cam !== 4) fail(D.name + ' : « Toujours » sans caméra télé (' + al.cam + ')');
  if (al.auto && !al.other) fail(D.name + ' : « Toujours » en pilote automatique filme encore ta voiture');
  if (al.back !== c0) fail(D.name + ' : la caméra ne revient pas après « Toujours »');
  say('  ' + D.name + ' : « Toujours » : caméra télé (' + al.cam + '), voiture filmée ' + (al.other ? 'la bagarre ou la tête (pilote automatique)' : 'la tienne') + ', puis retour à la caméra ' + al.back);
  /* chrono de l'arrêt au stand : l'arrêt du joueur, sans le simuler (seul l'habillage tourne) */
  const pit = await page.evaluate(() => {
    const G = NASDES.Game, p = G.player, keep = p.pit; p.pit = { stage: 'service' };
    for (let i = 0; i < 12; i++) { G.time += 0.25; Tele.tick(G, 0.25); }
    const e = document.getElementById('tvPit'), b = e.getBoundingClientRect(), on = e.classList.contains('on'), txt = e.textContent;
    const K = ['tower', 'relative'].map((id) => document.getElementById(id).getBoundingClientRect()).filter((r) => r.width > 2);
    const over = K.some((k) => b.left < k.right && b.right > k.left && b.top < k.bottom && b.bottom > k.top);
    p.pit = keep; for (let i = 0; i < 20; i++) { G.time += 0.25; Tele.tick(G, 0.25); }
    return { on, txt, over, gone: !e.classList.contains('on') };
  });
  if (!pit.on) fail(D.name + ' : pas de chrono d\'arrêt au stand'); else if (pit.over) fail(D.name + ' : le chrono d\'arrêt couvre la colonne ou la fenêtre relative');
  if (!pit.gone) fail(D.name + ' : le chrono d\'arrêt reste affiché');
  say('  ' + D.name + ' : chrono d\'arrêt « ' + pit.txt + ' », hors de la colonne et de la fenêtre relative, retiré après l\'arrêt');
  if (errs.length) fail(D.name + ' (caméra) : erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  await ctx.close();
}

(async () => {
  const t0 = Date.now(), br = await L.browser();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  /* 3 disciplines : un ovale en départ lancé, un départ arrêté, le karting */
  const { page, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: storage() });
  const picks = await page.evaluate(() => {
    const D = NASDES.DISCIPLINES, T = NASDES.TRACKS, out = [];
    const oval = (t) => { const d = T[t]; if (!d || !d.segs) return false; const A = d.segs.filter((s) => s[0] === 'A'); return A.length && A.every((s) => s[3] === A[0][3]); };
    const st = D.find((d) => d.id === 'stock'); out.push({ id: 'ovale', name: 'Stock-car (ovale)', disc: 'stock', track: st.tracks.find(oval) || st.tracks[0] });
    const sd = D.find((d) => d.start === 'standing' && d.id !== 'kart'); if (sd) out.push({ id: 'arrete', name: sd.name + ' (départ arrêté)', disc: sd.id, track: sd.tracks.find((t) => !oval(t)) || sd.tracks[0] });
    const k = D.find((d) => d.id === 'kart') || D.find((d) => d.start === 'single'); if (k) out.push({ id: 'kart', name: k.name, disc: k.id, track: k.tracks[0] });
    return out;
  });
  await ctx.close();
  try {
    if (!SKIP.includes('A')) { say('A. Avant-course (' + LANG + ')'); for (const D of picks) await partA(br, D); }
    if (!SKIP.includes('B')) { say('B. Habillage en course'); for (const D of picks) { await partB(br, D, { width: 1280, height: 720 }, '1280'); await partB(br, D, { width: 844, height: 390 }, '844'); } }
    if (!SKIP.includes('C')) { say('C. Caméra télé, chrono d\'arrêt'); await partC(br, picks[0]); }
  } catch (e) { fail('exception : ' + (e && e.stack || e)); }
  await br.close();
  say(fails.length ? fails.length + ' ÉCHEC(S) · ' + Math.round((Date.now() - t0) / 1000) + ' s' : 'TOUT PASSE · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  if (OUT) fs.writeFileSync(OUT, lines.join('\n') + '\n');
  if (L.close) L.close();
  process.exit(fails.length ? 1 : 0);
})();
