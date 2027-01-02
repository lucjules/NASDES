#!/usr/bin/env node
'use strict';
/* Images des circuits du fun, en vraie course (docs/CIRCUITS-FUN.md). Usage :
   node tools/audit/fous.js --out=dossier --tracks=chambre [--q=4] [--cat=kart] [--vues=ciel,s4_0.5,s0_0.1] [--tour=1]
   ciel : vue oblique de tout le lieu ; sA_B : la voiture du joueur, en pilotage automatique, prise au passage du segment A (part B), caméra de course.
   Affiche les erreurs de la page, le temps au tour, les chutes et les passages. */
const L = require('../harness/lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const out = arg('out', 'fous'), tracks = arg('tracks', 'chambre').split(','), q = +arg('q', 4), cat = arg('cat', 'stock'), vues = arg('vues', 'ciel').split(','), cam = arg('cam', '');
(async () => {
  fs.mkdirSync(out, { recursive: true }); const br = await L.browser();
  for (const id of tracks) {
    const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: q, qv: 4 }, meta: { tuto: 1 } }) };
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=5', { storage, viewport: { width: 960, height: 540 }, timeout: 180000, init: L.CLOCK });
    await page.evaluate(([id, cat]) => { const G = NASDES.Game, q = Save.quick.last; q.cat = cat; q.track = id; q.fmix = 1; q.fspd = 1; G.showQuick('party'); q.cat = cat; q.track = id; G.qFix(q); G.quickAct('go'); G.loopOff = true; }, [id, cat]);
    await page.waitForFunction(() => Paquets.pret('fous') && !Paquets.enCours, null, { timeout: 60000 }); await page.evaluate((cam) => { const G = NASDES.Game; G.player.ai || (G.player.ctrl = null); if (cam !== '') ChaseCam.mode = +cam; for (let i = 0; i < 60; i++) G.update(1 / 60); }, cam);
    const save = async (v) => { const r = await page.evaluate(() => { const c = document.createElement('canvas'), R = NASDES.Game.renderer.domElement; c.width = 960; c.height = 540; NASDES.Game.render(); c.getContext('2d').drawImage(R, 0, 0, 960, 540); return [c.toDataURL('image/jpeg', 0.88), NASDES.Game.renderer.info.render.triangles]; }); fs.writeFileSync(path.join(out, id + '-' + v + (cam ? '-c' + cam : '') + '.jpg'), Buffer.from(r[0].split(',')[1], 'base64')); return r[1]; };
    for (const v of vues) {
      if (v === 'ciel' || v[0] === 'x') {          // ciel, ou x,y,z>x,y,z
        const r = await page.evaluate((v) => { const G = NASDES.Game, T3 = NASDES.THREE, cam = new T3.PerspectiveCamera(58, 16 / 9, 0.5, 3000); let D = 0; const f = {}; for (let s = 0; s < Track.total; s += 8) { Track.frame(s, f); D = Math.max(D, Math.abs(f.x), Math.abs(f.z)); }
          if (v === 'ciel') { cam.position.set(0, D * 0.75, D * 0.98); cam.lookAt(0, 0, D * 0.1); } else { const [a, b] = v.slice(1).split('>').map((p) => p.split('_').map(Number)); cam.position.set(...a); cam.lookAt(...b); }
          const R = G.renderer, c = document.createElement('canvas'), fog = G.scene.fog; G.scene.fog = null; R.setRenderTarget(null); R.render(G.scene, cam); G.scene.fog = fog; c.width = 960; c.height = 540; c.getContext('2d').drawImage(R.domElement, 0, 0, 960, 540); return c.toDataURL('image/jpeg', 0.88); }, v);
        fs.writeFileSync(path.join(out, id + '-' + v.replace(/[>]/g, 'a') + '.jpg'), Buffer.from(r.split(',')[1], 'base64')); continue;
      }
      const [a, b] = v.slice(1).split('_').map(Number), t = await page.evaluate(([a, b]) => { const G = NASDES.Game, p = G.player, s = segS(Track.def, a, b); let t = 0; if (!p._autoOn) { p._autoOn = true; AI.make(p, G.rng, 0, false); p.ctrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; G.playerCtrl = p.ctrl; } while (t < 120) { G.update(1 / 60); t += 1 / 60; if (t > 1 && G.race.state === 'green' && Math.abs(Track.wrapDelta(p.pj.s, s)) < 1.2) break; } return [t.toFixed(1), p.pj.s.toFixed(0), p.vf.toFixed(1), p.rank, p.fh.toFixed(1), p.fxt.toFixed(1), p.fpg]; }, [a, b]);
      console.log('  ', v, t.join(' '), await save(v));
    }
    console.log(await page.evaluate(() => [Track.id, Track.total | 0, NASDES.Game.qm && NASDES.Game.qm.id, Save.quick.last.track, Save.quick.last.cat, NASDES.Game.mode].join(' ')));
    console.log(id, errs.slice(0, 3).join(' ; ')); await ctx.close();
  }
  await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });
