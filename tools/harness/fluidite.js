#!/usr/bin/env node
'use strict';
/* Banc de la fluidité et des bugs du lot 2 (docs/FLUIDITE.md).
   A. cadence : limite de 30 ou 60 images/s sur des écrans de 50 à 240 Hz (intervalle toujours le même, proche de la limite) ; la résolution
      automatique ne baisse pas quand la limite est tenue, baisse quand le jeu rame, et ne fait pas de va-et-vient ;
   B. chocs : six voitures cabossées dans la même image, juste après l'écran de chargement : au plus deux carrosseries refaites par image, et
      toutes finissent par l'être (--mesure : durée des images, à comparer avec OVALIA_ROOT = ancienne copie) ;
   C. affichage : bandeau, message, feux, rétroviseur, pastilles, classement et chrono ne se recouvrent pas (vue cockpit et poursuite) ;
   D. enchaînements lancés par un vrai appui : retour à l'éditeur depuis la pause, coupe de la carrière ;
   E. résultats : place de départ identique partout, leçon sans « victoire », vainqueur de la course d'avant oublié.
   Usage : node tools/harness/fluidite.js [--skip=C] [--mesure] [--levels=4,6] [--out=dossier]. Code de sortie 1 au moindre défaut. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x === '--' + k || x.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.split('=').slice(1).join('=') : '1') : d; };
const SKIP = arg('skip', '').split(','), OUT = arg('out', ''), MES = arg('mesure', '') === '1', LEVELS = arg('levels', '4,6').split(',').map(Number);
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t); };
const save = (o) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 4, weather: 0, laps: 0 }, o), meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) });
const AUTO = 'window.__auto = () => { const G = Game; AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; };';

async function cadence(br) {
  const { ctx, page } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: save() });
  const r = await page.evaluate(() => {
    running = false; const out = [];
    for (const hz of [50, 60, 75, 100, 120, 144, 165, 240]) for (const cap of [30, 60]) {
      Pace.reset(); let last = 0, t = 0; const d = [];
      for (let i = 0; i < 900; i++) { t += 1000 / hz + (i % 2 ? 0.3 : -0.3); if (Pace.go(t, last, cap)) { if (i > 200) d.push(t - last); last = t; } }
      out.push({ hz, cap, fps: 1000 / (d.reduce((a, b) => a + b, 0) / d.length), jig: Math.max(...d) - Math.min(...d) });
    }
    /* résolution automatique : on rejoue des images d'une durée donnée */
    const G = Game, P = G.perf, keep = [G.frameCap, G.renderer.setPixelRatio, G.resize]; G.renderer.setPixelRatio = () => {}; G.resize = () => {};
    const run = (cap, sec, ms) => { Pace.reset(); G.frameCap = () => cap; Object.assign(P, { adaptive: true, min: 0.55, max: 1, ratio: 1, acc: 0, n: 0, good: 0, clock: 0, upAt: null, downAt: null, wait: 0 }); let n = 0, r0 = 1; for (let t = 0; t < sec;) { const d = ms(P.ratio) / 1000; t += d; G.adapt(d); if (P.ratio !== r0) { n++; r0 = P.ratio; } } return { ratio: P.ratio, n }; };
    const a = { cap30: run(30, 60, () => 1000 / 30), lent: run(0, 60, () => 30), bord: run(0, 300, (r) => (r > 0.9 ? 24 : 16.6)) };
    G.frameCap = keep[0]; G.renderer.setPixelRatio = keep[1]; G.resize = keep[2]; P.adaptive = false; return { out, a };
  });
  for (const x of r.out) { const want = Math.min(x.hz, x.cap); ok(x.jig < 1.5 && x.fps > want * 0.8 && x.fps < want * 1.3, 'A. écran ' + x.hz + ' Hz, limite ' + x.cap + ' : ' + x.fps.toFixed(0) + ' images/s, écart entre deux images ' + x.jig.toFixed(1) + ' ms'); }
  ok(r.a.cap30.ratio === 1, 'A. limite à 30 tenue : la résolution reste entière (' + r.a.cap30.ratio.toFixed(2) + ')');
  ok(r.a.lent.ratio < 0.6, 'A. jeu lent (33 images/s) : la résolution descend (' + r.a.lent.ratio.toFixed(2) + ')');
  ok(r.a.bord.n <= 9, 'A. machine à la limite, 5 min : ' + r.a.bord.n + ' changements de résolution');
  await ctx.close();
}
async function chocs(br) {
  for (const lv of LEVELS) for (const [disc, tid] of [['gp', 'road'], ['stock', 'short']]) {
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: save({ quality: lv }), viewport: { width: 192, height: 108 } });
    const r = await page.evaluate(async ([d, t]) => {
      const G = Game; G.raceDiscId = d; G.trackOverride = t; Loader.show(G, false); G.startRace(3); await new Promise((r) => { const f = () => (Loader.busy ? setTimeout(f, 30) : r()); f(); }); running = false;
      for (let i = 0; i < 240; i++) G.update(1 / 60);
      const ts = [], sum = () => G.cars.reduce((a, c) => a + (c.dentN | 0), 0); let most = 0, hits = 0; const n0 = sum();
      for (let i = 0; i < 240; i++) {
        if (i % 60 === 20) for (let k = 0; k < 6; k++) { const c = k ? G.cars[1 + (i / 60 | 0) * 6 + k] : G.player; if (!c || c.absent || c.gone) continue; hits++; hitCar(c, 14, Math.sin(c.th) * c.hl * 0.9, Math.cos(c.th) * c.hl * 0.9, -Math.sin(c.th), -Math.cos(c.th)); }
        const b = sum(), a = performance.now(); G.update(1 / 60); ts.push(performance.now() - a); most = Math.max(most, sum() - b);
      }
      ts.sort((x, y) => x - y); return { med: ts[120], max: ts[239], most, hits, done: sum() - n0, left: G.cars.reduce((a, c) => a + c.pend.length, 0) };
    }, [disc, tid]);
    const n = 'niveau ' + lv + ' ' + disc;
    if (MES) console.log('       B. ' + n + ' : image médiane ' + r.med.toFixed(1) + ' ms, la plus longue ' + r.max.toFixed(0) + ' ms, au plus ' + r.most + ' carrosseries par image');
    else { ok(r.most <= 2 && r.done >= r.hits && r.left === 0, 'B. ' + n + ' : ' + r.hits + ' chocs, ' + r.done + ' bosses faites, au plus ' + r.most + ' par image'); ok(!errs.length, 'B. ' + n + ' : aucune erreur ' + errs.slice(0, 2).join(' | ')); }
    await ctx.close();
  }
}
async function affichage(br) {
  for (const [W, H] of [[1280, 720], [1920, 1080]]) {
    const { ctx, page } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: save({ cam: 3 }), viewport: { width: W, height: H } });
    await page.evaluate(AUTO + 'running = false;'); await page.addStyleTag({ content: '*{transition:none!important}' });
    for (const [disc, tid] of [['stock', 'short'], ['gp', 'road'], ['fe', 'urbain'], ['drift', 'roads'], ['dirt', 'dirt']]) {
      const r = await page.evaluate(async ([disc, tid]) => {
        const G = Game, bad = new Set(), image = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));          // l'écran se range juste avant chaque image : on mesure ce qui est peint
        G.raceDiscId = disc; G.trackOverride = tid; G.startRace(3); ChaseCam.mode = 3; __auto();
        const IDS = ['banner', 'toast', 'lights', 'mirror', 'feHud', 'driftHud', 'tower', 'spdBox', 'lapBox', 'relative'];
        const box = (id) => {
          const e = document.getElementById(id); if (!e) return null; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return null;
          let op = 1; for (let v = e; v && v.nodeType === 1; v = v.parentElement) op *= +getComputedStyle(v).opacity; if (op < 0.3) return null;
          if (id !== 'mirror' && id !== 'lights' && !e.innerText.trim()) return null;
          if (id === 'banner') { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }
          const b = e.getBoundingClientRect(); return b.width > 8 ? b : null;
        };
        for (let k = 0; k < 36; k++) {
          for (let i = 0; i < (k < 24 ? 10 : 45); i++) G.update(1 / 30); if (k === 28) ChaseCam.mode = 0; G.render(); await image();
          const B = IDS.map((id) => [id, box(id)]).filter((x) => x[1]);
          for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i][1], b = B[j][1], ea = document.getElementById(B[i][0]), eb = document.getElementById(B[j][0]); if (eb.contains(ea)) { if (a.left < b.left - 1 || a.right > b.right + 1 || a.bottom > b.bottom + 1) bad.add(B[i][0] + ' dépasse de ' + B[j][0]); continue; } if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 8) bad.add(B[i][0] + ' sur ' + B[j][0] + ' à ' + G.race.t.toFixed(0) + ' s « ' + (document.getElementById(B[i][0]).innerText || '').trim().slice(0, 24).replace(/\n/g, ' ') + ' »'); }
        }
        return [...bad];
      }, [disc, tid]);
      ok(!r.length, 'C. ' + W + '×' + H + ' ' + disc + ' : rien ne se recouvre' + (r.length ? ' — ' + r.slice(0, 4).join(' ; ') : ''));
    }
    if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, 'course-' + W + '.png') }); }
    await ctx.close();
  }
}
async function enchainements(br) {
  const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=3', { storage: save() });
  const tap = async (t) => { const p = await page.evaluate((t) => { for (const e of document.querySelectorAll('button,.btn,[role=button]')) { const b = e.getBoundingClientRect(); if (b.width > 5 && (e.innerText || '').trim().toUpperCase().startsWith(t)) return [b.left + b.width / 2, b.top + b.height / 2]; } return null; }, t); if (p) await page.mouse.click(p[0], p[1]); return !!p; };
  const calm = () => page.waitForFunction(() => !Loader.busy, null, { timeout: 60000 });
  await page.evaluate(() => { Game.menuGo('tQuick'); Game.quickAct('editor'); }); await page.waitForFunction(() => Game.cedOpen); await tap('ESSAYER'); await L.frames(page, 3); await calm();
  await page.waitForFunction(() => Game.race.state !== 'menu' && !Game.cedOpen); await page.keyboard.press('Escape'); await page.waitForFunction(() => Game.paused);
  ok(await tap('RETOUR À L'), 'D. essai d\'un circuit : bouton « Retour à l\'éditeur » dans la pause'); await L.frames(page, 5); await calm();
  ok(await page.evaluate(() => !!Game.cedOpen && !Game.titleOpen), 'D. il ramène à l\'éditeur (et pas à l\'accueil)');
  const log = await page.evaluate(async () => {          // un appui, puis la coupe de la carrière : son classement est en place quand la course se prépare
    const G = Game, L = [], cs = G.cupSwap, sr = G.startRace; G.hideEditor(); G.cupSwap = function (on) { L.push(on ? '+' : '-'); }; G.startRace = function () { L.push('course'); return sr.apply(this, arguments); };
    window.dispatchEvent(new PointerEvent('pointerdown')); G.startSide('cup', null, null, 'kart'); await new Promise((r) => { const f = () => (L.includes('course') && !Loader.busy ? r() : setTimeout(f, 50)); setTimeout(f, 100); });
    G.cupSwap = cs; G.startRace = sr; G.careerSide = null; return L.join(' ');
  });
  ok(log === '+ course -', 'D. coupe de la carrière : classement de la carrière en place au départ (' + log + ')');
  ok(!errs.length, 'D. aucune erreur ' + errs.slice(0, 2).join(' | ')); await ctx.close();
}
async function resultats(br) {
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: save() });
  await page.evaluate(AUTO + 'running = false;');
  const r = await page.evaluate(() => {
    const G = Game, end = (max) => { for (let n = 0; n < 30 * max; n++) { G.update(1 / 30); if (G.race.state === 'finished' && G.race.endT > 15) break; } return $('results').innerText.replace(/\s*\n\s*/g, ' / '); };
    G.raceDiscId = 'gp'; G.trackOverride = 'road'; G.startRace(5); __auto(); for (let i = 0; i < 120; i++) G.update(1 / 30); const deb = [G.startRank, G.player.grid];
    for (const c of G.cars) { c.finished = true; c.finishPos = c.idx === 19 ? 1 : 2; c.bestLap = 20; }          // fin d'une grande course…
    G.startSpecial('lbrk'); G.hideTitle(); const vieux = G.cars.filter((c) => c.finishPos || c.finished || c.bestLap > 0).length; __auto(); const lec = end(120);
    return { deb, vieux, lec };
  });
  ok(r.deb[0] === r.deb[1] && r.deb[0] > 0, 'E. place de départ : ' + r.deb[0] + ' dans les résultats, ' + r.deb[1] + ' au classement');
  ok(r.vieux === 0, 'E. nouvelle course : plus aucun résultat de la précédente (' + r.vieux + ' voitures)');
  ok(/LEÇON TERMINÉE/.test(r.lec) && !/VICTOIRE|PILOTE DU JOUR|ABD|nouveau record/.test(r.lec), 'E. leçon ratée : ni victoire, ni record — ' + r.lec.slice(0, 90));
  ok(!errs.length, 'E. aucune erreur ' + errs.slice(0, 2).join(' | ')); await ctx.close();
}
(async () => {
  const br = await L.browser(), parts = { A: cadence, B: chocs, C: affichage, D: enchainements, E: resultats };
  for (const k in parts) if (MES ? k === 'B' : !SKIP.includes(k)) await parts[k](br);
  await br.close(); L.close(); console.log(MES ? '' : bad ? 'ÉCHEC (' + bad + ')' : 'TOUT PASSE'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
