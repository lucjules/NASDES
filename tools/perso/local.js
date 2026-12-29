'use strict';
/* Images du local de l'écurie (docs/LOCAL.md), en vraie partie et en Hyper Max.
   node tools/perso/local.js dossier [--cat=stock] [--niv=1,2,3,4,5] [--lieux=contract,svt,…] [--travaux] [--taille=1280x720] [--q=7] [--accueil] [--lang=2] [--sports=kart,freg]
   Chaque image : <catégorie>-<niveau>-<endroit>.jpg. --accueil : aussi la page « Course ». --nu : sans la fiche. */
const L = require('../harness/lib.js'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x === '--' + k || x.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.split('=').slice(1).join('=') : true) : d; };
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true }); const [w, h] = arg('taille', '1280x720').split('x').map(Number), br = await L.browser(); await L.server();
  const { page, errs } = await L.open(br, 'fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1, cmd: 2, seen: { how: 1, intro: 1 } }, opt: { quality: 1, qv: 4, lang: +arg('lang', 1) } }) }, viewport: { width: w, height: h }, timeout: 200000, touch: w < 900, mobile: w < 900 });
  const cat = arg('cat', 'stock'), sp = arg('sports', 'kart,late').split(',');
  await page.evaluate(([cat, sp, q]) => {
    const G = NASDES.Game, c = Career.start(1, 5, { cat, boss: { name: 'Écurie Zéphyr', col: 0xc8102e, c2: 0xffd23f, cpt: -1, sig: 'ZEP', crest: 2 } }); c.storyKey = null; c.money = 9e6; c.stats.wins = 3; c.stats.podiums = 7; c.hist = [{ season: 1, div: 0, rank: 1, pts: 200, prize: 0, res: [] }]; c.dc.seasons = sp.map((k, i) => ({ season: i + 1, cat: k, team: 0, races: 8, wins: 2, pods: 4, poles: 0, rank: 1, pts: 200 }));
    G.root.career = c; G.linkCareer(); G.setMode('career'); Ecuries.sync(G.root); G.showStory = () => {}; G.hideTitle(); G.hubTab = 'home'; G.enterHub(); const s = document.getElementById('story'); if (s) s.classList.remove('on'); G.storyOpen = false; G.profile.opt.quality = q; const R = G.renderer.render; G.renderer.render = () => {}; G.applyQuality(); G.renderer.render = R; G.renderer.setPixelRatio(1); G.resize(); window.__c = c;
  }, [cat, sp, +arg('q', 7)]);
  for (const n of arg('niv', '1,2,3,4,5').split(',').map(Number)) {
    await page.evaluate(([n, wk]) => { const c = __c, G = NASDES.Game; c.rd.fac = n - 1 + (wk ? 1 : 0); delete c.rd.fn; if (wk) c.rd.fw = { l: 5, n: 8 }; else delete c.rd.fw; G.hubGo('home'); }, [n, !!arg('travaux', false)]);
    if (arg('accueil', false)) { await page.waitForTimeout(2500); await page.screenshot({ path: out + '/' + cat + '-' + n + '-accueil.jpg', type: 'jpeg', quality: 86 }); }
    for (const id of arg('lieux', 'contract,svt,svp,svc,purse,cup,team,driver').split(',')) {
      const t0 = Date.now(), ok = await page.evaluate(([id, nu]) => { const G = NASDES.Game; G._lieuNu = nu; G.hubGo('money', id); return G._lieu.id === id; }, [id, !!arg('nu', false)]); if (!ok) continue;
      await page.waitForFunction(() => { const n = Visite.gens(NASDES.Game, __c, Showroom.info ? Showroom.teamOf(NASDES.Game, __c) : null, Showroom.car, Showroom.niveau).length; return Showroom.people.size >= n; }, null, { timeout: 60000 }).catch(() => {});
      await page.evaluate((p) => { Visite.saute(p); for (let i = 0; i < 4; i++) NASDES.Game.render(); }, +arg('pan', 0)); await page.waitForTimeout(400); await page.screenshot({ path: out + '/' + cat + '-' + n + '-' + id + '.jpg', type: 'jpeg', quality: 86 });
      const r = await page.evaluate(() => { const i = NASDES.Game.renderer.info; return [i.render.triangles, i.render.calls, Showroom.people.size, Showroom.expose]; }); console.log(cat, n, id, 'triangles', r[0], 'dessins', r[1], 'gens', r[2], 'voitures exposées', r[3], ((Date.now() - t0) / 1000).toFixed(1) + ' s', errs.slice(0, 2).join(' | ')); errs.length = 0;
    }
  }
  const miss = await page.evaluate(() => [...I18N.missing]); if (miss.length) console.log('clés anglaises manquantes', JSON.stringify(miss)); await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });
