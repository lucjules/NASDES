#!/usr/bin/env node
'use strict';
/* Banc de perte de contexte WebGL (refonte R15) : pour chaque (discipline:circuit, niveau graphique), une course démarre, l'IA roule
   quelques secondes, puis le jeu est mis en pause et :
   1. image A (canvas, rendu en pause), puis image A2 rendue de nouveau, sans perte : le bruit de fond du rendu ;
   2. perte du contexte (extension WEBGL_lose_context), attente, restauration, attente ;
   3. image B, rendue après la restauration, dans le même état ; puis (refonte R16) une autre 4,5 s plus tard, jeu toujours en pause.
   La perte est « sans image fausse » quand B (et l'image 4,5 s plus tard) ne s'écarte pas plus de A que A2 (écart moyen par canal ≤ seuil, pixels très différents ≤ seuil).
   Vérifie aussi : pause du jeu pendant la perte, message à l'écran, reprise de la course, aucune erreur de page.
   Usage : node tools/harness/contexte.js [--levels=3,4,7] [--discs=gp:road,stock:short,…] [--out=dossier] [--seuil=1.5] */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const FIGER = process.argv.includes('--figer');          // --figer : le banc garde le jeu en pause pendant la perte (compare les images seules, même sans pause automatique)
const levels = arg('levels', '3,4,7').split(',').map(Number), discs = arg('discs', 'gp:road,stock:short,fe:city,kart:kart1').split(','), out = arg('out', ''), SEUIL = +arg('seuil', 1.5);
(async () => {
  if (out) fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(); let bad = 0; const rows = [];
  for (const lv of levels) for (const dt of discs) {
    const [disc, tid] = dt.split(':');
    const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: lv, qv: 4, weather: 0 }, meta: { tuto: 1 } }) };
    const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage, viewport: { width: 640, height: 360 }, timeout: 120000 });
    await page.evaluate(([disc, tid]) => { const G = window.NASDES.Game; G.raceDiscId = disc; G.trackOverride = tid; G.startRace(7); }, [disc, tid]);
    await L.sim(page, 6, { drawEvery: 20 });
    /* image du canvas, rendue en pause (même état, même caméra) */
    const grab = () => page.evaluate(() => {
      const G = window.NASDES.Game, cv = G.renderer.domElement; G.render();
      const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; const x = c2.getContext('2d'); x.drawImage(cv, 0, 0);
      const c = G.camera.position;
      return { w: cv.width, h: cv.height, d: Array.from(x.getImageData(0, 0, cv.width, cv.height).data), url: c2.toDataURL('image/jpeg', 0.85), cam: [c.x, c.y, c.z], st: G.race.state, t: G.race.t, paused: G.paused, ov: G.overlayOpen() };
    });
    await page.evaluate(() => { const G = window.NASDES.Game; G.paused = true; });
    const A = await grab(), A2 = await grab();
    /* perte, puis restauration */
    const lost = await page.evaluate(async (FIGER) => {
      const G = window.NASDES.Game, gl = G.renderer.getContext(), ext = gl.getExtension('WEBGL_lose_context'); if (!ext) return { ok: false, why: 'pas d\'extension WEBGL_lose_context' };
      const wait = (ev) => new Promise((ok) => { const f = () => { G.renderer.domElement.removeEventListener(ev, f); ok(true); }; G.renderer.domElement.addEventListener(ev, f); setTimeout(() => ok(false), 4000); });
      /* la boucle du jeu tourne encore une à trois images avant que l'évènement de perte arrive : le jeu reste donc en pause (même état qu'à
         l'image A) et n'en sort qu'à l'instant où l'évènement est distribué, juste avant que le garde le reçoive (écouteur en capture) ; il doit
         alors se remettre en pause tout seul. (Avant, le banc suspendait Game.update : l'arbitre anti-triche le remettait parfois en place) */
      G.renderer.domElement.addEventListener('webglcontextlost', () => { G.paused = false; }, { capture: true, once: true });
      const p1 = wait('webglcontextlost'); ext.loseContext(); const gotLost = await p1, byGuard = G.paused; await new Promise((ok) => setTimeout(ok, 100)); if (FIGER) G.paused = true;
      const t0 = G.race.t; for (let i = 0; i < 30; i++) { try { if (!G.paused) G.update(1 / 60); G.render(); } catch (e) { return { ok: false, why: 'erreur pendant la perte : ' + e }; } }
      const msg = document.getElementById('glLost'), shown = !!(msg && msg.getClientRects().length), paused = byGuard && G.race.t === t0;
      const p2 = wait('webglcontextrestored'); ext.restoreContext(); const err = gl.getError(), gotBack = await p2;
      await new Promise((ok) => setTimeout(ok, 200));
      const hidden = !(msg && msg.getClientRects().length);
      G.paused = true;
      return { ok: gotLost && gotBack, gotLost, gotBack, shown, paused, hidden, err, stillLost: gl.isContextLost() };
    }, FIGER);
    const B = lost.ok ? await grab() : null;
    /* refonte R16 : encore une image 4,5 s plus tard, jeu toujours en pause : le reflet du ciel est refait au plus toutes les 4 s (15zm-rendu2.js),
       et la peinture des voitures doit suivre (avant R16, elle gardait le reflet libéré et devenait sombre) */
    await page.waitForTimeout(4500); const B4 = lost.ok ? await grab() : null;
    /* reprise de la course */
    await page.evaluate(() => { window.NASDES.Game.paused = false; });
    const run = await L.sim(page, 3, { drawEvery: 10 });
    const diff = (P, Q) => { let s = 0, big = 0; const n = P.d.length / 4; for (let i = 0; i < P.d.length; i += 4) { const e = (Math.abs(P.d[i] - Q.d[i]) + Math.abs(P.d[i + 1] - Q.d[i + 1]) + Math.abs(P.d[i + 2] - Q.d[i + 2])) / 3; s += e; if (e > 40) big++; } return { mean: s / n, big: 100 * big / n }; };
    const base = diff(A, A2), after = B ? diff(A, B) : null, later = B4 ? diff(A, B4) : null;
    const near = (x) => !!x && x.mean <= Math.max(SEUIL, base.mean * 2 + 0.5) && x.big <= Math.max(0.5, base.big * 2 + 0.2), okImg = near(after) && near(later);
    const ok = lost.ok && okImg && lost.shown && lost.paused && lost.hidden && !run.err && !errs.length;
    if (!ok) bad++;
    const line = `${disc}:${tid} niveau ${lv} · bruit ${base.mean.toFixed(2)} (${base.big.toFixed(2)} %) · après restauration ${after ? after.mean.toFixed(2) + ' (' + after.big.toFixed(2) + ' %)' : '—'} · 4,5 s plus tard ${later ? later.mean.toFixed(2) + ' (' + later.big.toFixed(2) + ' %)' : '—'} · message ${lost.shown ? 'oui' : 'non'} · pause ${lost.paused ? 'oui' : 'non'} · reprise ${run.err ? 'ERREUR ' + run.err : 't=' + run.t + ' s'}${lost.why ? ' · ' + lost.why : ''}${lost.ok === false && !lost.why ? ' · événements : perte ' + (lost.gotLost ? 'oui' : 'non') + ', retour ' + (lost.gotBack ? 'oui' : 'non') + ' (erreur GL ' + lost.err + ', encore perdu ' + lost.stillLost + ')' : ''}${errs.length ? ' · erreurs : ' + errs.slice(0, 2).join(' | ') : ''} → ${ok ? 'ok' : 'ÉCHEC'}`;
    const mv = B ? Math.hypot(B.cam[0] - A.cam[0], B.cam[1] - A.cam[1], B.cam[2] - A.cam[2]) : 0;          // la caméra n'a pas bougé : même état, même vue
    console.log(line + (mv > 0.01 || process.env.CTX_DIAG ? ` · caméra déplacée de ${mv.toFixed(2)} m (état ${A.st} → ${B && B.st}, t ${A.t.toFixed(2)} → ${B && B.t.toFixed(2)})` : '')); rows.push({ disc, tid, lv, base, after, later, lost, ok, mv });
    if (!okImg && B && process.env.CTX_DIAG) for (const [k, I] of [['A', A], ['B', B]]) console.log('IMAGE ' + k + ' ' + I.url);          // journal de GitHub : les captures ne sont pas toujours accessibles
    if (out) for (const [k, I] of [['a', A], ['b', B]]) if (I) fs.writeFileSync(path.join(out, `${disc}-${tid}-${lv}-${k}.jpg`), Buffer.from(I.url.split(',')[1], 'base64'));
    await ctx.close();
  }
  console.log('\n' + (bad ? bad + ' cas en échec' : 'TOUT PASSE') + ' sur ' + rows.length);
  if (out) fs.writeFileSync(path.join(out, 'contexte.json'), JSON.stringify(rows.map((r) => ({ disc: r.disc, tid: r.tid, lv: r.lv, base: r.base, after: r.after, ok: r.ok, lost: r.lost })), null, 1));
  await br.close(); L.close(); process.exit(bad ? 1 : 0);
})();
