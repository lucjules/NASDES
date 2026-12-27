#!/usr/bin/env node
'use strict';
/* Le pilote dans les autres écrans, en vraie partie et en Hyper Max (docs/PERSONNAGES.md) : cockpit, nez, Kart fun, garage (vue casque), replay, écran partagé.
   node tools/perso/contextes.js dossier [--quoi=cockpit:kart,nez:kart,jeu:gp,fun,garage:kart,replay:kart,duo:kart] [--q=7 --sec=5] */
const L = require('../harness/lib.js'), fs = require('fs'), arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const VUE = { jeu: 0, loin: 1, capot: 2, cockpit: 3, nez: 4 };
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true }); const br = await L.browser();
  for (const w of arg('quoi', 'cockpit:kart,cockpit:sprint,fun,garage:kart,replay:kart,duo:kart').split(',')) {
    const [k, d] = w.split(':'), t0 = Date.now(), { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1, seen: { how: 1, intro: 1 } }, opt: { quality: +arg('q', 7), qv: 4, qualy: 0, tvintro: 0 } }) }, viewport: { width: 1100, height: 620 }, timeout: 120000 });
    page.on('console', (m) => { if (m.type() === 'warning' && !/WebGL|GPU|GL Driver/.test(m.text())) console.log(m.text().slice(0, 300)); }); await page.evaluate(() => Perso.load());
    await page.evaluate(([k, d]) => { const G = NASDES.Game; window.__dessine = G.renderer.render; G.renderer.render = () => {}; const disc = d && DISCIPLINES.find((x) => x.id === d);
      if (k === 'fun') { G.funGo(); } else if (k === 'duo') Duo.start(G, disc.tracks[0], d, 4, 2); else { G.raceDiscId = d || 'kart'; G.trackOverride = (disc || DISCIPLINES.find((x) => x.id === 'kart')).tracks[0]; G.startRace(4242); } }, [k, d]);
    await page.waitForFunction(() => !NASDES.Game._loadHold, null, { timeout: 90000 }).catch(() => console.log('chargement long'));
    if (k !== 'garage') await L.sim(page, k === 'replay' ? 14 : +arg('sec', 6), { drawEvery: 0 });
    const r = await page.evaluate(async ([k, d, vue]) => {
      const G = NASDES.Game, dessine = () => { G.renderer.render = window.__dessine; };
      if (k === 'garage') { dessine(); if (d) { try { G.livery; } catch (e) {} } G.showTitle(); G.panelOpenPaint && G.panelOpenPaint(); const e = document.querySelector('#tGar'); e && e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await new Promise((o) => setTimeout(o, 1500)); const c = document.querySelector('[data-pn="g3.view:helmet"]'); c && c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await new Promise((o) => setTimeout(o, 3500)); const s = Showroom.car; return { garage: !!c, pil: !!(s && s.pil) }; }
      if (k === 'replay') { const ok = G.openReplay(); Replay.P.playing = false; Replay.P.cam = 1; Replay.seek(Replay.length * 0.7, G); }
      if (vue != null) { ChaseCam.mode = vue; ChaseCam.snap(); for (let i = 0; i < 20; i++) G.update(1 / 60); }
      dessine(); for (let i = 0; i < 4; i++) { if (k === 'replay') { Replay.seek(Replay.length * 0.7, G); G.updateReplayUi(1, true); } G.render(); await new Promise((o) => setTimeout(o, 30)); } G.paused = true;
      return { pil: G.cars.filter((c) => c.pil).length, n: G.cars.filter((c) => !c.absent).length, moi: !!(G.player.pil && G.player.pil.m.visible) };
    }, [k, d, VUE[k]]);
    if (k !== 'garage') await page.evaluate(() => { const G = NASDES.Game; G.render(); }); await page.screenshot({ path: out + '/' + w.replace(':', '-') + '.jpg', type: 'jpeg', quality: 88 }); console.log(w.padEnd(16), JSON.stringify(r), errs.slice(0, 2).join(' | '), ((Date.now() - t0) / 1000).toFixed(0) + ' s'); await ctx.close();
  }
  await br.close(); L.close();
})();
