#!/usr/bin/env node
'use strict';
/* Banc du doigt et de la pause au téléphone (docs/COMMANDES-TACTILES.md). Vrais touchers (protocole de Chromium), écran 844 × 390.
   A. appuyer ou glisser : une liste défile sans rien choisir ; un appui choisit une fois, au relâchement ; souris inchangée ;
   B. pause : avec chacune des directions tactiles, REPRENDRE est visible sans défiler et reprend la course ; les autres boutons
      sont atteignables ; les pédales répondent toujours tout de suite.
   Usage : node tools/harness/doigt.js [--out=dossier] */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const out = (process.argv.find((x) => x.startsWith('--out=')) || '--out=/tmp/doigt-out').slice(6);
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + m); if (!c) fails.push(m); };
const store = (opt) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 4, qualy: 0, tvintro: 0 }, opt), meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) });
const phone = (br, q, opt) => L.open(br, q + '&fixedres=1&seed=4', { storage: store(opt), viewport: { width: 844, height: 390 }, touch: true, mobile: true });
const doigts = async (ctx, page) => {
  const c = await ctx.newCDPSession(page), pt = (x, y) => [{ x, y, id: 1 }], ev = (type, p) => c.send('Input.dispatchTouchEvent', { type, touchPoints: p });
  return {
    down: (x, y) => ev('touchStart', pt(x, y)), up: () => ev('touchEnd', []), move: (x, y) => ev('touchMove', pt(x, y)),
    async tap(x, y) { await ev('touchStart', pt(x, y)); await ev('touchEnd', []); await page.waitForTimeout(120); },
    async slide(x, y, dx, dy) { await ev('touchStart', pt(x, y)); for (let i = 1; i <= 10; i++) { await ev('touchMove', pt(x + dx * i / 10, y + dy * i / 10)); await page.waitForTimeout(16); } await ev('touchEnd', []); await page.waitForTimeout(250); }
  };
};

(async () => {
  fs.mkdirSync(out, { recursive: true }); const br = await L.browser();
  /* A · les réglages : une longue liste pleine de boutons */
  {
    const { ctx, page, errs } = await phone(br, 'menu=1', {}), d = await doigts(ctx, page);
    await page.evaluate(() => { const G = NASDES.Game; G.setGroup = 'drive'; G.showSettings(); G.setGroup = 'drive'; G.renderSettings(); window.__n = 0; const so = G.setOpt; G.setOpt = function () { window.__n++; return so.apply(this, arguments); }; });
    await page.waitForTimeout(400);
    const chip = () => page.evaluate(() => { const z = document.getElementById('setRows').getBoundingClientRect(); const c = [...document.querySelectorAll('#setRows .chip[data-k]:not(.on)')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, k: e.dataset.k, v: +e.dataset.v }; }).filter((r) => r.y > z.top + 60 && r.y < z.bottom - 20); return c[c.length - 1]; });
    const etat = () => page.evaluate(() => ({ n: window.__n, top: Math.round(document.getElementById('setRows').scrollTop) }));
    let c = await chip(); await d.slide(c.x, c.y, 0, -120); const s = await etat();
    ok(s.n === 0 && s.top > 40, 'glisser sur un bouton fait défiler la liste sans rien changer ' + JSON.stringify(s));
    c = await chip(); await d.slide(c.x, c.y, 60, 0); ok((await etat()).n === 0, 'glisser de côté sur un bouton ne le choisit pas');
    c = await chip(); await d.down(c.x, c.y); const avant = (await etat()).n; await d.up(); await page.waitForTimeout(100); const ap = await page.evaluate((k) => ({ n: window.__n, v: NASDES.Game.profile.opt[k] }), c.k);
    ok(avant === 0 && ap.n === 1 && ap.v === c.v, 'un appui choisit une seule fois, au relâchement ' + JSON.stringify({ avant, ap, c }));
    c = await chip(); await page.evaluate(() => { window.__n = 0; }); await page.mouse.move(c.x, c.y); await page.mouse.down(); const souris = (await etat()).n; await page.mouse.up(); await page.waitForTimeout(80); const fin = (await etat()).n;
    ok(souris === 1 && fin === 1, 'souris : tout de suite, une fois');
    ok(!errs.length, 'sans erreur ' + errs.slice(0, 2).join(' ; ')); await ctx.close();
  }
  /* B · la pause avec chaque direction tactile */
  for (const [scheme, nom] of ['Volant', 'Flèches', 'Glissière', 'Zones libres', 'Inclinaison'].entries()) {
    const { ctx, page, errs } = await phone(br, 'menu=0', { scheme }), d = await doigts(ctx, page);
    await page.evaluate(() => { const G = NASDES.Game; G.setMode('quick'); G.trackOverride = 'road'; G.raceDiscId = 'gp'; G.startRace(4); for (let i = 0; i < 3000 && G.race.state !== 'green'; i++) G.update(1 / 60); });
    await page.waitForFunction(() => { const l = document.getElementById('loading'); return !l || !l.classList.contains('on'); }).catch(() => {}); await page.waitForTimeout(300);
    /* une commande de conduite répond dès que le doigt se pose */
    const g = await page.evaluate((z) => { const e = z ? document.querySelector('#tzLayer .tz-brake') : document.getElementById('btnGas'), r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, scheme === 3);
    await d.down(g.x, g.y); const tenu = await page.evaluate((z) => (z ? Input.zone.b : document.getElementById('btnGas').classList.contains('on')), scheme === 3); await d.up(); ok(tenu, nom + ' : la pédale répond tout de suite');
    const p = await page.evaluate(() => { const r = document.getElementById('tbPause').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await d.tap(p.x, p.y); ok(await page.evaluate(() => NASDES.Game.paused), nom + ' : le bouton met en pause'); await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(out, 'pause-' + scheme + '.png') });
    const b = await page.evaluate(() => { const vus = (e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return { id: e.id || e.textContent.trim().slice(0, 20), x, y, dedans: r.top >= 0 && r.bottom <= innerHeight, vu: !!t && (t === e || e.contains(t)) }; };
      const re = vus(document.getElementById('btnResume')), autres = []; for (const e of document.querySelectorAll('#pause [role=button]')) if (e.offsetParent !== null || e.getClientRects().length) { e.scrollIntoView({ block: 'center' }); const v = vus(e); if (!v.vu) autres.push(v.id); } document.getElementById('pause').scrollTop = 0; return { re, autres }; });
    ok(b.re.dedans && b.re.vu, nom + ' : REPRENDRE est visible sans défiler ' + JSON.stringify(b.re)); ok(!b.autres.length, nom + ' : tous les boutons de la pause sont atteignables ' + b.autres.join(', '));
    await d.slide(420, 300, 0, -120); ok(await page.evaluate(() => NASDES.Game.paused), nom + ' : faire défiler la pause ne la quitte pas');
    await page.evaluate(() => { document.getElementById('pause').scrollTop = 0; }); await page.waitForTimeout(150);
    await d.tap(b.re.x, b.re.y); ok(await page.evaluate(() => !NASDES.Game.paused), nom + ' : REPRENDRE reprend la course');
    ok(!errs.length, nom + ' : sans erreur ' + errs.slice(0, 2).join(' ; ')); await ctx.close();
  }
  await br.close(); console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE'); process.exit(fails.length ? 1 : 0);
})();
