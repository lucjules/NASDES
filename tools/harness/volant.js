#!/usr/bin/env node
'use strict';
/* Banc du volant par catégorie et de l'écran multifonction (finitions 9).
   Usage : node tools/harness/volant.js [--out=dossier] [--discs=gp,stock,...]
   Vérifie :
   - vue cockpit : chaque catégorie a son volant (papillon à écran et diodes en Grand Prix, rond à trois branches avec compteurs
     à aiguilles, voyant de rapport et filet de fenêtre en Stock-car, petit volant à chronomètre en kart, bas plat en GT…) ;
   - les diodes suivent le régime, et clignotent dans la voie des stands ;
   - écran multifonction : cinq pages (dont la Météo, avec le radar), les conseils de l'ingénieur (★) se suivent avec Entrée
     (et Y à la manette), l'écran du volant montre la page et la ligne choisies, les boutons du volant s'enfoncent ;
   - anglais : aucune clé manquante ; aucune erreur de page ; une capture par catégorie (vue cockpit, écran ouvert). */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', '/tmp/volant-out');
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };
const EXPECT = { gp: 'f1', indy: 'formula', fe: 'formula', proto: 'proto', gt: 'gt', stock: 'stock', late: 'stock', sprint: 'stock', kart: 'kart', rx: 'rally' };
const TRACK = { gp: 'road', indy: 'road', fe: 'city', proto: 'road', gt: 'road', stock: 'inter', late: 'short', sprint: 'short', kart: 'kart', rx: 'road' };
const DISCS = arg('discs', 'gp,stock,kart,gt,indy,proto,rx,sprint').split(',');

async function race(br, disc, opts) {
  opts = opts || {};
  const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 3, qv: 4, phys: 1 }, opts.opt || {}), meta: { tuto: 1 } }) };
  const o = await L.open(br, 'menu=0&fixedres=1&seed=4', { storage, viewport: { width: 1280, height: 720 } });
  await o.page.evaluate(([disc, track]) => {
    const G = NASDES.Game; G.setMode('quick'); Save.quick.last.field = 12; Save.quick.last.phys = 1; G.raceDiscId = disc; G.trackOverride = track;
    try { G.startRace(4); } catch (e) { G.trackOverride = null; G.startRace(4); }
    G.race.laps = Math.max(G.race.laps, 12);
  }, [disc, TRACK[disc] || 'road']);
  return o;
}
const step = (page, n, dt) => page.evaluate(([n, dt]) => { const G = NASDES.Game; for (let i = 0; i < n; i++) G.update(dt); G.render(); }, [n, dt || 1 / 60]);

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser();

  /* 1 · un volant par catégorie */
  for (const disc of DISCS) {
    const { ctx, page, errs } = await race(br, disc);
    await step(page, 60 * 12);
    const r = await page.evaluate(() => {
      const G = NASDES.Game; ChaseCam.mode = 3; G.render();
      const p = G.player; p.rpm = 0.99; G.render(); const lit = Cockpit.parts;
      return { kind: p.kind, style: Cockpit.style, parts: lit, steer: p.steer };
    });
    const want = EXPECT[disc];
    ok(r.style === want, disc + ' (' + r.kind + ') : volant « ' + r.style + ' » (attendu ' + want + ') ' + JSON.stringify(r.parts));
    if (want === 'f1') ok(r.parts.leds === 15 && r.parts.btns >= 8 && r.parts.rots === 4, 'Grand Prix : 15 diodes, 8 boutons, 4 molettes');
    if (want === 'stock') ok(r.parts.shift || disc === 'sprint', disc + ' : voyant de changement de rapport sur la planche');
    if (want === 'gt') ok(r.parts.leds === 9 && r.parts.btns === 6, 'GT : diodes et boutons sur le moyeu');
    await page.evaluate(() => { MFD.toggle(NASDES.Game); MFD.nav(NASDES.Game, 'down'); NASDES.Game.render(); });
    await step(page, 20);
    await page.screenshot({ path: path.join(out, 'volant-' + disc + '.png') });
    ok(errs.length === 0, disc + ' : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
    await ctx.close();
  }

  /* 2 · diodes, boutons et écran multifonction (Grand Prix) */
  {
    const { ctx, page, errs } = await race(br, 'gp');
    await step(page, 60 * 30);
    const led = await page.evaluate(() => {
      const G = NASDES.Game, p = G.player; ChaseCam.mode = 3; const cols = () => { const out = []; G.scene.traverse(() => {}); return out; };
      void cols;
      p.rpm = 0.5; G.render(); const lo = Cockpit.ledsOn ? Cockpit.ledsOn() : -1;
      p.rpm = 0.95; G.render(); const hi = Cockpit.ledsOn ? Cockpit.ledsOn() : -1;
      return { lo, hi };
    });
    ok(led.lo === 0 && led.hi >= 10, 'diodes : éteintes à mi-régime, allumées près du rupteur ' + JSON.stringify(led));
    await page.keyboard.press('KeyU');
    const m = await page.evaluate(() => {
      const G = NASDES.Game, el = document.getElementById('mfd');
      const tabs = [...el.querySelectorAll('.tab')].map((x) => x.textContent);
      G.render(); const scr = MFD.screen();
      return { on: el.classList.contains('on'), tabs, scr };
    });
    ok(m.on && m.tabs.length === 6 && /MÉTÉO/.test(m.tabs.join('|')), 'U : écran ouvert, cinq onglets ' + JSON.stringify(m.tabs));
    ok(m.scr && /ARRÊT/.test(m.scr.page) && m.scr.label, 'écran du volant : page et ligne choisies ' + JSON.stringify(m.scr));
    await page.keyboard.press('Digit2');
    const w = await page.evaluate(() => ({ radar: document.querySelectorAll('#mfd .mw i').length, txt: document.querySelector('#mfd .mcorps').textContent.slice(0, 220) }));
    ok(w.radar >= 1 && /Piste/.test(w.txt), 'page 2 · MÉTÉO : radar (' + w.radar + ' tours) et conditions');
    /* conseil : moteur trop chaud → Préservation, suivi avec Entrée ; le bouton du volant s'enfonce */
    const adv = await page.evaluate(() => {
      const G = NASDES.Game, p = G.player; p.heat = 121; p.eng = 2; MFD.close(G); MFD.toggle(G, 2);
      const star = document.querySelector('#mfd .mr.sel .mk:not(.off)'), hint = (document.querySelector('#mfd .mtip') || {}).textContent || '';
      return { star: !!star, hint, eng0: p.eng };
    });
    await page.keyboard.press('Enter');
    const after = await page.evaluate(() => { const G = NASDES.Game, eng = G.player.eng; MFD.nav(G, 'down'); MFD.nav(G, 'right'); G.render(); return { eng, pressed: Cockpit.pressedN(), state: G.race.state }; });
    ok(adv.star && /Préservation/.test(adv.hint), 'conseil affiché (★) : ' + adv.hint);
    ok(adv.eng0 === 2 && after.eng === 0 && after.state !== 'menu', 'Entrée : le conseil est suivi (mode moteur ' + adv.eng0 + ' → ' + after.eng + '), la course continue');
    ok(after.pressed >= 1, 'volant : un bouton s\'enfonce quand on se sert de l\'écran (' + after.pressed + ')');
    /* manette : Y suit le conseil */
    const pad = await page.evaluate(() => {
      const b = []; for (let i = 0; i < 17; i++) b.push({ pressed: false, value: 0 }); window.__pad = { id: 'pad de test', index: 0, connected: true, buttons: b, axes: [0, 0, 0, 0], mapping: 'standard' }; navigator.getGamepads = () => [window.__pad];
      const G = NASDES.Game, p = G.player; p.heat = 121; p.eng = 2; MFD.close(G); MFD.toggle(G, 2);
      const pit0 = G.pitReq; b[3].pressed = true; b[3].value = 1; for (let i = 0; i < 3; i++) G.update(1 / 60); b[3].pressed = false; b[3].value = 0; for (let i = 0; i < 3; i++) G.update(1 / 60);
      return { eng: p.eng, pitSame: G.pitReq === pit0 };
    });
    ok(pad.eng === 0 && pad.pitSame, 'manette : Y suit le conseil (et ne demande pas l\'arrêt quand l\'écran est ouvert) ' + JSON.stringify(pad));
    await step(page, 10);
    await page.screenshot({ path: path.join(out, 'mfd-meteo-gp.png') });
    /* voie des stands : les diodes clignotent */
    const pit = await page.evaluate(() => { const G = NASDES.Game, p = G.player, n = []; MFD.close(G); p.pit = 1; for (let k = 0; k < 8; k++) { const t0 = performance.now(); while (performance.now() - t0 < 45); G.render(); n.push(Cockpit.ledsOn()); } p.pit = 0; return n; });
    ok(new Set(pit).size >= 2, 'voie des stands : les diodes clignotent ' + JSON.stringify(pit));
    ok(errs.length === 0, 'Grand Prix : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
    await ctx.close();
  }

  /* 3 · anglais : clés manquantes (écran, volant, météo) */
  {
    const { ctx, page, errs } = await race(br, 'stock', { opt: { lang: 2 } });
    await step(page, 60 * 20);
    const en = await page.evaluate(() => {
      const G = NASDES.Game; ChaseCam.mode = 3; MFD.toggle(G);
      for (let pg = 0; pg < 5; pg++) { MFD.page = pg; for (let k = 0; k < 6; k++) { MFD.nav(G, 'down'); G.update(1 / 60); } G.render(); }
      Weather.rain = 0.6; Weather.wet = 0.6; MFD.page = 1; MFD.nav(G, 'up'); G.render();
      return { head: document.querySelector('#mfd .mh').textContent, missing: [...I18N.missing].filter((k) => !/^(Plan [ABC]|New controls): /.test(k)) };          // Game.toast repasse un texte déjà traduit
    });
    console.log('anglais :', JSON.stringify(en));
    ok(/WEATHER/.test(en.head) && en.missing.length === 0, 'anglais : onglets traduits, aucune clé manquante ' + JSON.stringify(en.missing.slice(0, 12)));
    await page.screenshot({ path: path.join(out, 'stock-en.png') });
    ok(errs.length === 0, 'anglais : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
    await ctx.close();
  }

  await br.close(); L.close();
  console.log(fails.length ? '\n' + fails.length + ' contrôle(s) en échec' : '\nTOUT PASSE');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
