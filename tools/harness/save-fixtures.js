#!/usr/bin/env node
'use strict';
/* Fabrique des sauvegardes de test (refonte R0) avec la version du jeu servie (OVALIA_ROOT=dossier pour une ancienne version) :
   reglages · carriere (une vraie course de carrière jouée) · patron (écurie fondée) · histoire (saison d'histoire) · manager.
   Chaque fichier contient la sauvegarde brute telle que le jeu l'écrit dans localStorage.
   Usage : OVALIA_ROOT=/copie/v3 node tools/harness/save-fixtures.js --out=tools/harness/fixtures/saves-v3 */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', 'fixtures');
const KEY = 'ovalia.save.v3';
const SCEN = {
  reglages: () => {
    const G = NASDES.Game, o = G.profile.opt; o.quality = 4; o.laps = 3; o.units = 1; G.profile.money = 12345;
    G.profile.meta.tuto = 1; Save.save(G.profile);
  },
  carriere: () => {
    const G = NASDES.Game, c = Career.start(1, 4242, { cat: 'stock', skill: 40 }); c.driver.name = 'Alex Test'; c.driver.num = 42;
    G.profile.career = c; G.career = G.profile.career; Save.save(G.profile);          // G.career : la carrière que la course règle
    G.mode = 'career'; G.startRace(4242); G.race.laps = 1;
    const AI = NASDES.AI, auto = (car, d) => AI.control(car, d, G); AI.make(G.player, G.rng, 0, false); G.player.ctrl = auto; G.playerCtrl = auto;
    for (let i = 0; i < 60 * 600; i++) { G.update(1 / 60); if (G.race.state === 'finished' && G.race.endT > 4) break; }
    if (!G.report) G.settle();
    Save.save(G.profile);
  },
  patron: () => {
    const G = NASDES.Game, c = Career.start(2, 777, { cat: 'stock', skill: 60 }); c.season = 4; c.div = CFG.career.divs.length - 1; c.totals.titles = 1; c.money = 250000;
    G.profile.career = c; Career2.found(c, 'Equipe Test', 3); Save.save(G.profile);
  },
  histoire: () => {
    const G = NASDES.Game, st = Hist.create({ name: 'Camille', num: 7, diff: 1 }); const c = Hist.makeCareer(st, 's1');
    G.profile.career = c; st.cid = c.id; st.stage = 's1'; Save.save(G.profile);
  },
  manager: () => {
    const G = NASDES.Game, c = Career.start(1, 99, { cat: 'gt', skill: 50 }); c.season = 6;
    G.profile.career = c; Career4.toManager(c); Save.save(G.profile);
  },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(); let bad = 0;
  for (const [name, fn] of Object.entries(SCEN)) {
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { [KEY]: JSON.stringify({ v: 3, opt: { quality: 1, qv: 3 }, meta: { tuto: 1 } }) } });
    let err = null;
    try { await page.evaluate('(' + fn.toString() + ')()'); } catch (e) { err = String(e).split('\n')[0]; }
    const raw = await page.evaluate((k) => localStorage.getItem(k), KEY);
    const d = JSON.parse(raw), c = (d.careers || [])[0];
    console.log(name.padEnd(9), err ? 'ERREUR ' + err : 'ok', '·', raw.length, 'octets ·', (d.careers || []).length, 'carrière(s)',
      c ? '· saison ' + c.season + ' manche ' + c.round + (c.owner ? ' · patron' : '') + (c.mgr ? ' · manager' : '') + (c.storySlot ? ' · histoire' : '') : '', errs.length ? '· erreurs de page : ' + errs.slice(0, 2).join(' ; ') : '');
    if (err || errs.length) bad++;
    fs.writeFileSync(path.join(out, name + '.json'), raw);
    await ctx.close();
  }
  await br.close(); process.exit(bad ? 1 : 0);
})();
