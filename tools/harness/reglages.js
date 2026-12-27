'use strict';
/* Banc des réglages : chaque réglage de la page RÉGLAGES est choisi tour à tour, à chaque valeur, dans chaque situation de jeu
   (accueil, course rapide avec ses propres aides et règles, carrière avec ses aides, ancienne partie d'histoire en Découverte,
   défi « leçon des stands », relais d'endurance). Après chaque choix : la valeur relue doit être celle choisie (sinon « bloqué »), et le rester
   après la fin de la session (sinon « perdu au prochain lancement »). Pour les aides, le jeu doit aussi les appliquer (Assist.level).
   Usage : node tools/harness/reglages.js   Code de sortie 1 s'il reste un réglage bloqué ou perdu. */
const L = require('./lib.js');
(async () => {
  const br = await L.browser();
  const { page, errs } = await L.open(br, 'menu=1&fixedres=1&seed=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3 }, meta: { tuto: 1 } }) } });
  const res = await page.evaluate(() => {
    const G = NASDES.Game, out = {};
    const keys = SETTINGS.filter((S) => S.key in Save.OPT_MAX && S.key !== 'lang' && S.key !== 'quality');          // langue et niveau graphique : testés ailleurs (rendu.js, ui.js)
    const vals = (S) => (S.type === 'range' ? S.opts.map((p) => p[0]) : S.opts.map((o, i) => i).filter((i) => !(S.maxFn && i > S.maxFn())));
    const relink = () => { if (G.mode === 'career') { G.linkCareer(); G.profile = G.career; } };
    function run(name) {
      const bad = [];
      for (const S of keys) {
        const k = S.key, orig = G.profile.opt[k];
        for (const v of vals(S)) {
          G.setOpt(k, v);
          const now = G.profile.opt[k];
          if (now !== v) { bad.push(k + '=' + v + ' : bloqué (relu ' + now + ')'); continue; }
          if (k === 'assist' && Assist.level !== v) bad.push(k + '=' + v + ' : pas appliqué (Assist.level ' + Assist.level + ')');
          if (k === 'brakeA' && Assist.brake !== v) bad.push(k + '=' + v + ' : pas appliqué (Assist.brake ' + Assist.brake + ')');
          if (k === 'abs' && !G.player.absOff !== !!v || k === 'tc' && G.player.tcOff !== 2 - v) bad.push(k + '=' + v + ' : pas appliqué');
          Save.clearOver(); relink();
          const later = G.profile.opt[k];
          if (later !== v) bad.push(k + '=' + v + ' : perdu au prochain lancement (relu ' + later + ')');
        }
        G.setOpt(k, orig);
      }
      out[name] = bad;
    }
    /* 1. accueil, réglages par défaut */
    G.setMode(null); run('accueil');
    /* 2. course rapide avec ses propres aides (« Forte », gaz auto, conseils) et des règles réalistes */
    Object.assign(Save.quick.last, { assist: 2, autogas: 1, hint: 1, rules: 'full' }); G.setMode(null); run('course rapide (aides et règles à elle)');
    Object.assign(Save.quick.last, { assist: -1, autogas: -1, hint: -1 });
    /* 3. carrière dont les aides ont été choisies dans le QG */
    { const c = Career.start(1, 4242); G.root.career = c; c.aids.assist = 2; c.aids.hint = 1; G.linkCareer(); G.setMode('career'); run('carrière (aides à elle)'); }
    /* 4. partie d'histoire commencée avant la correction (Découverte : aide « Forte » imposée) */
    { const st = Hist.create({ name: 'Banc', num: 7, diff: 0 }), c = Hist.makeCareer(st, 's1'); c.aids.assist = 2; G.root.career = c; st.cid = c.id; G.linkCareer(); G.setMode('career'); run('histoire Découverte (ancienne partie)');
      out.histAides = { assist: c.aids.assist, autogas: c.aids.autogas, hint: c.aids.hint }; }
    /* 5. leçon des stands (elle force « Pilotés » le temps du défi) : à la fin, rien ne doit rester forcé pour la carrière */
    { Object.assign(Save.quick.last, { rules: 'custom', pitmode: 0 }); G.setMode(null); G.startSpecial('lpit'); const forced = G.profile.opt.pitmode; G.endSpecial();
      const c = Career.start(1, 777); c.rules = Save.sanRules({ rules: 'custom', pitmode: 1 }); G.root.career = c; G.linkCareer(); G.setMode('career');
      const bad = []; if (forced !== 1) bad.push('pendant la leçon : pitmode ' + forced + ' (attendu 1)'); if (G.profile.opt.pitmode !== 1) bad.push('carrière après la leçon : pitmode ' + G.profile.opt.pitmode + ' (attendu 1, le sien)');
      out['leçon des stands puis carrière'] = bad; }
    /* 6. sauvegarde d'avant la correction : une histoire en Découverte (aide « Forte » imposée), une carrière avec un choix fait exprès */
    { const a = Career.start(1, 31), b = Career.start(1, 32);
      a.aids.assist = 2; delete a.aidsV; if (a.rc) { a.rc.diff = 0; a.rc.id = 'hm4k2x9z1a'; } if (a.dc && a.dc.legacy) a.dc.legacy.story = 'hm4k2x9z1a';
      b.aids.assist = 2; delete b.aidsV; if (b.rc) b.rc.diff = 0;
      a.id = b.id = ''; G.root.career = a; G.root.career = b; G.root.career = a; Save.save(G.root); out._ids = [a.id, b.id];
      out._save = localStorage.getItem('ovalia.save.v3'); }
    G.setMode(null);
    return out;
  });
  /* rechargement de cette sauvegarde, puis un vrai clic sur « Aucune » dans RÉGLAGES › Aides */
  const save = res._save, ids = res._ids; delete res._save; delete res._ids;
  {
    const P2 = await L.open(br, 'menu=1&fixedres=1&seed=1', { storage: { 'ovalia.save.v3': save } });
    const r2 = await P2.page.evaluate(([ia, ib]) => {
      const G = NASDES.Game, find = (id) => Save.careers().find((c) => c.id === id), a = find(ia), b = find(ib), bad = [];
      if (!a || !b) return ['carrières du banc introuvables'];
      if (a.aids.assist !== -1) bad.push('histoire Découverte : aide toujours imposée (' + a.aids.assist + ')');
      if (b.aids.assist !== 2) bad.push('carrière normale : choix d\'aide perdu (' + b.aids.assist + ')');
      a.aids.assist = 2; G.root.career = a; G.linkCareer(); G.setMode('career'); G.showSettings(); G.setGroup = 'drive'; G.renderSettings();
      return bad;
    }, ids);
    const chip = P2.page.locator('#setRows .chip[data-k="assist"][data-v="0"]');
    if (!(await chip.count())) r2.push('bouton « Aucune » introuvable dans RÉGLAGES › Aides');
    else {
      await chip.scrollIntoViewIfNeeded({ timeout: 5000 }); await chip.click();
      const r3 = await P2.page.evaluate(() => ({ on: !!document.querySelector('#setRows .chip.on[data-k="assist"][data-v="0"]'), level: Assist.level, opt: NASDES.Game.profile.opt.assist }));
      if (!r3.on || r3.level !== 0 || r3.opt !== 0) r2.push('clic sur « Aucune » : ' + JSON.stringify(r3));
    }
    res['ancienne sauvegarde rechargée, clic dans RÉGLAGES'] = r2;
    errs.push(...P2.errs);
    await P2.ctx.close();
  }
  /* endurance : la boîte manuelle du joueur revient après le relais du coéquipier (qui roule en automatique) */
  {
    await page.evaluate(() => { const G = NASDES.Game; G.setMode(null); G.setOpt('gearbox', 1); Endu.force({ st: ['me', 'mate', 'me'] }); G.raceDiscId = 'proto'; G.trackOverride = 'sarthe'; G.startRace(4); });
    await L.sim(page, 6, { drawEvery: 0 });
    const ok = await page.evaluate(() => !!Endu.on); const bad = [];
    if (!ok) bad.push('pas d\'endurance lancée');
    else {
      await page.evaluate(() => { Endu.on.drv = 'mate'; }); await L.sim(page, 1, { drawEvery: 0 });
      const m1 = await page.evaluate(() => NASDES.Game.player.manual);
      await page.evaluate(() => { Endu.on.drv = 'me'; }); await L.sim(page, 1, { drawEvery: 0 });
      const m2 = await page.evaluate(() => NASDES.Game.player.manual);
      if (m1 !== false) bad.push('coéquipier en boîte manuelle'); if (m2 !== true) bad.push('boîte restée automatique après le relais');
    }
    res['endurance : boîte manuelle après le relais'] = bad;
  }
  /* test de performance : arrêt rapide sur un appareil lent (la page est figée pendant le test), mais une seule image lente ne change pas le verdict.
     Horloge et rendu simulés : durées de chaque image en ms. */
  res['test de performance'] = await page.evaluate(() => {
    const G = NASDES.Game, R = G.renderer, bad = [], now = performance.now, draw = R.render, look = Look.apply, max = Gfx.touch() ? 4 : 7;
    const run = (list) => { let t = 0, k = 0; Look.apply = () => {}; performance.now = () => t; R.render = () => { t += list[Math.min(k++, list.length - 1)]; }; try { return Gfx.bench(G); } finally { performance.now = now; R.render = draw; Look.apply = look; } };
    const see = (n, list, lv, imgs) => { const b = run(list); if (b.lv !== Math.min(lv, max) || b.n !== imgs) bad.push(n + ' : niveau ' + b.lv + ' en ' + b.n + ' images (attendu ' + Math.min(lv, max) + ' en ' + imgs + ')'); };
    see('rapide', [900, 5], 6, 14); see('moyen', [900, 200, 20], 3, 14); see('un seul à-coup', [900, 10, 10, 10, 10, 1500, 10], 4, 14); see('lent', [3000, 160, 160], 1, 3); see('ralentit en route', [900, 10, 10, 10, 400, 400], 1, 6);
    return bad;
  });
  let n = 0;
  for (const [ctx, bad] of Object.entries(res)) {
    if (!Array.isArray(bad)) { console.log(ctx, JSON.stringify(bad)); continue; }
    console.log(ctx + ' : ' + (bad.length ? bad.length + ' problème(s)' : 'tout bon'));
    for (const b of bad) console.log('   ' + b);
    n += bad.length;
  }
  console.log('\nErreurs de la page : ' + errs.length); for (const e of errs) console.log('  ' + e);
  console.log(n || errs.length ? 'ÉCHEC' : 'TOUT PASSE');
  await br.close(); L.close();
  process.exit(n || errs.length ? 1 : 0);
})();
