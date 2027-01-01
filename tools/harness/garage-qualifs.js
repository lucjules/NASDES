#!/usr/bin/env node
'use strict';
/* Banc du garage de qualifications (docs/QUALIFICATIONS.md, js/15zzyc-box.js) :
   A. ta voiture est dans ton box (ou sous ton abri), pilote assis, deux personnes au moins autour, personne dans la voiture ni dans un mur ;
   B. le chrono attend ta sortie (sports sans choix de gommes), le bouton EN PISTE te lance, plus personne n'est oublié en piste ;
   C. rentrer remontre la scène (Grand Prix) ; à la fin des qualifications, tout est rendu ; chaque phrase a son anglais.
   Usage : node tools/harness/garage-qualifs.js [--only=kart,gp] [--lv=3] [--shots=dossier] [--sky=night] [--pluie] [--w=1280 --h=720] [--plans=0,1,2] */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const FIGE = '(() => { const R = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.__fige ? 0 : R(f)); })();';          // le jeu n'avance que par le banc
const SH = arg('shots', ''), LV = +arg('lv', SH ? 6 : 5), SKY = arg('sky', ''), PL = process.argv.includes('--pluie'), PLANS = arg('plans', '0,1,2').split(',').map(Number), SUF = arg('suf', '');
(async () => {
  const br = await L.browser(); let bad = 0; const ko = (s) => { bad++; console.log('ÉCHEC  ' + s); }; if (SH) fs.mkdirSync(SH, { recursive: true });
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { init: FIGE, timeout: 240000, viewport: { width: +arg('w', 1280), height: +arg('h', 720) }, storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: LV, qv: 4, lang: 1, tvintro: 0, qualy: 1, qualyFmt: 3 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) } });
  await page.evaluate(() => { window.__fige = true; return Perso.load(); });
  const ids = arg('only', 'kart,gp,stock,gt,dirt,mower').split(',');
  await page.evaluate(([sky, pl]) => {
    window.__go = (id) => { const G = NASDES.Game; if (G.qresOpen) Qualy.go(G); Podium.end(); G.endSpecial && G.endSpecial(); G.setMode('quick'); G.raceDiscId = id; G.trackOverride = DISC[id].tracks[0]; if (sky) G.raceSky = () => sky; G.profile.opt.qualy = 1; G.startRace(5); if (G.race.state !== 'qualy') G.beginRace(); if (pl) { Weather.rain = 0.7; Weather.wet = 0.8; } for (let i = 0; i < 12; i++) G.update(1 / 60); return G; };
    window.__box = () => { const G = NASDES.Game, B = BoxQ.C, V = BoxQ.voiture, o = { ph: G.qualy && G.qualy.phase, att: !!(G.qualy && G.qualy.att), gar: !!(G.qualy && G.qualy.gar), on: BoxQ.la, n: BoxQ.gens.length, dedans: B && B.L.dedans, voiture: !!V, pilote: !!(V && V.pil && V.pil.p), dans: 0, mur: 0, clock: G.qualy && G.qualy.clock, kind: CFG.pit.kind };
      if (B) for (const a of BoxQ.gens) { const p = a.p.root.position; if (Math.abs(p.x) < B.c.hw - 0.05 && Math.abs(p.z) < B.c.hl) o.dans++; if (B.L.dedans && (Math.abs(p.x) > B.L.gap / 2 - 0.4 || p.z < B.L.fond + 0.4)) o.mur++; if (!isFinite(p.x + p.z)) o.dans++; } return o; };
  }, [SKY, PL]);
  for (const id of ids) {
    const t0 = Date.now(), n0 = errs.length, r = await page.evaluate((id) => { window.__go(id); return window.__box(); }, id);
    if (r.ph !== 'garage') { ko(id + ' : pas de garage (phase ' + r.ph + ')'); continue; } if (!r.on || !r.voiture) ko(id + ' : la scène n\'est pas là'); if (!r.pilote) ko(id + ' : personne au volant'); if (r.n < 2) ko(id + ' : ' + r.n + ' personne(s)'); if (r.dans) ko(id + ' : ' + r.dans + ' personne(s) dans la voiture'); if (r.mur) ko(id + ' : ' + r.mur + ' personne(s) dans un mur'); if (!r.gar && (!r.att || r.clock > 0)) ko(id + ' : le chrono n\'attend pas');
    let tri = 0; if (SH) for (const k of PLANS) {
      tri = await page.evaluate(async (k) => { const G = NASDES.Game; BoxQ.temps = k * 11 + 3; await Perso.images(); for (let i = 0; i < 14; i++) { await new Promise((r) => setTimeout(r, 32)); G.update(1 / 30); } const R = G.renderer.info; R.autoReset = false; R.reset(); G.render(); const t = R.render.triangles; R.autoReset = true; return t; }, k);
      await page.screenshot({ path: path.join(SH, id + '-' + k + SUF + '.jpg'), type: 'jpeg', quality: 84 });
    }
    const s = await page.evaluate((id) => { const G = NASDES.Game, o = {}; Qualy.out(G); if (G.qualy.phase === 'garage') { G.qualy.go = -99; G.qualy.clock += 1; Qualy.out(G); } G.update(1 / 60); o.ph = G.qualy.phase; o.gone = G.player.gone; if (G.qualy.pitOut) { /* séance au temps : départ arrêté devant le box, puis la voie des stands */ const p = G.player, c0 = p.ctrl; p.ctrl = (c) => { c.thr = 1; c.brk = 0; c.steer = 0; }; for (let i = 0; i < 90; i++) G.update(1 / 60); p.ctrl = c0; } o.v = Math.hypot(G.player.vx, G.player.vz); o.on = BoxQ.la; o.vis = BoxQ.stage.visible; o.cl = G.qualy.clock;
      if (id === 'gp') { G.togglePit(); G.update(1 / 60); o.re = window.__box(); } for (let i = 0; i < 6 && G.qualy && G.qualy.phase !== 'over'; i++) Qualy.finish(G, true); G.update(1 / 60); o.reste = BoxQ.gens.length + (BoxQ.voiture ? 1 : 0); setLang('en'); I18N.missing.clear(); window.__go(id); o.en = [...I18N.missing]; setLang('fr'); return o; }, id);
    if (s.ph !== 'out' || s.gone || s.v < 3) ko(id + ' : EN PISTE ne lance pas (' + s.ph + ', ' + s.v.toFixed(1) + ' m/s)'); if (s.on || s.vis) ko(id + ' : la scène reste en piste'); if (s.re && (!s.re.on || s.re.n < 2)) ko(id + ' : la scène ne revient pas'); if (s.reste) ko(id + ' : ' + s.reste + ' chose(s) oubliée(s)'); if (s.en.length) ko(id + ' : sans anglais : ' + s.en.slice(0, 5).join(' | ')); if (errs.length > n0) ko(id + ' : ' + errs[n0]);
    console.log('OK     ' + id.padEnd(8) + (r.dedans ? 'garage du circuit' : 'abri') + ' (' + r.kind + ') · ' + r.n + ' personnes' + (tri ? ' · ' + Math.round(tri / 1000) + ' k triangles' : '') + ' · ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  }
  if (errs.length) ko('erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  console.log(bad ? bad + ' ÉCHEC(S)' : 'TOUT PASSE'); await ctx.close(); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
