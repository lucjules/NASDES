'use strict';
/* Banc des époques (js/05y-epoques.js, docs/EPOQUES.md) :
   A. la liste : identifiants définitifs, textes anglais, règles complètes ;
   B. gp22, la voiture d'avant les époques : mêmes caractéristiques au bit près avec et sans la table ;
   C. chaque époque en course : bons rapports, gommes, aileron, batterie, bouton de puissance ; temps au tour dans l'ordre attendu, près de l'estimation ;
   D. sauvegarde : époque gardée, inconnue refusée, records du contre-la-montre à part ; la table du jeu n'est jamais modifiée (anti-triche) ;
   E. carrière : époque de départ, passage à la suivante, règlement retouché après la dernière ;
   G. stock-car, hypercars, rallycross, tourisme : mêmes contrôles ;
   F. écran de choix (ouvert après la catégorie) et salon en ligne.
   Usage : node tools/harness/epoques.js [--track=vallon] [--part=gp|autres]   Code de sortie 1 au premier écart. */
const L = require('./lib.js'), arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const IDS = ['gp60', 'gp70', 'gp80', 'gp00', 'gp10', 'gp18', 'gp22', 'gp26'];
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t + (c || x == null ? '' : ' : ' + JSON.stringify(x))); };
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'menu=0', { init: L.CLOCK });
  const a = await page.evaluate(() => { const E = Epoques.list('gp'), R = Object.keys(E[0].rules).sort().join();
    return { ids: E.map((e) => e.id), en: E.flatMap((e) => [e.name, e.tag, e.desc]).filter((t) => !I18N.en[t] && !/^(V\d+|\d+)$/.test(t)), rules: E.filter((e) => Object.keys(e.rules).sort().join() !== R).map((e) => e.id) }; });
  ok(a.ids.join() === IDS.join(), 'A. identifiants', a.ids); ok(!a.en.length, 'A. textes anglais', a.en); ok(!a.rules.length, 'A. règles complètes', a.rules);
  const start = `(era, track, cat) => { const G = Game, q = Save.quick.last; delete q.era; Object.assign(q, { cat: cat || 'gp', track, field: 8, laps: 0, phys: 0, skill: 70, rules: 'simple', weather: 0 }); if (era) q.era = era; G.endSpecial(); G.setMode('quick'); G.trackOverride = null; G.raceDiscId = null; G.startRace(7); AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, d) => AI.control(c, d, G); }`;          // le joueur roule : arrêté sur la grille, il prolongeait le drapeau jaune du départ lancé, et le tour mesuré était un tour derrière la voiture de sécurité
  const track = arg('track', 'vallon'), part = arg('part', '');
  const b = await page.evaluate(([s, t]) => { const go = eval(s); go('', t); const x = JSON.stringify(Game.cars.filter((c) => !c.absent).map((c) => [c.id, c.P, c.mass])), same = Game.curDisc === DISC.gp; go('gp60', t); const y = JSON.stringify(Game.cars.filter((c) => !c.absent).map((c) => [c.id, c.P, c.mass])); go('', t);
    return { back: x === JSON.stringify(Game.cars.filter((c) => !c.absent).map((c) => [c.id, c.P, c.mass])), diff: x !== y, same }; }, [start, track]);
  ok(b.same && b.back && b.diff, 'B. gp22 inchangée, avant et après une autre époque', b);
  const T0 = await page.evaluate(() => JSON.stringify([DISC, AERO_OF, REAL, GEARS, VEH_DIM, LAP_K, COMP], (k, v) => (typeof v === 'function' ? undefined : v))), med = {};
  for (const e of part === 'autres' ? [] : IDS) {
    const r = await page.evaluate(([s, t, e]) => { eval(s)(e, t); const G = Game; let tm = 0; while (tm < 200 && G.cars.filter((c) => !c.absent && c.lapNo >= 3).length < 5) { G.update(1 / 60); tm += 1 / 60; }
      const l = G.cars.filter((c) => c !== G.player && !c.absent && isFinite(c.bestLap)).map((c) => c.bestLap).sort((x, y) => x - y), E = Epoques.get('gp', e), R = E.rules, c = G.cars.find((x) => x.ai && !x.absent && x !== G.player);
      /* le meilleur tour : il bouge de 1 % d'une course à l'autre, le deuxième de 6 % (trois graines mesurées, janvier 2027) */
      return { t: l[0], ref: lapRef(t, 'gp') / lapRef(t, 'gt'), k: E.lapK || 1, out: G.cars.filter((x) => !x.absent && x.out).length, gears: Gearbox.n(c) === R.gears, comps: Tyres.list(G.curDisc).length === R.comps + (R.comps > 0 ? 1 : 0) + (Tyres.inter(G.curDisc) ? 1 : 0) && Tyres.inter(G.curDisc) === /^gp(00|1|2)/.test(e),          // intermédiaires : depuis les années 2000
        drs: !!G._drsOn === (R.drs || R.active), ers: (c.ers != null) === (R.ers === 'hyb' || R.ers === 'half'), push: !!G._p2p === !!E.push, size: Math.abs(c.hl * 2 - E.sheet.L) < 0.01, fuel: RaceK.noRefuel === !R.refuel, sc: !!G.noCautions, era: G.curDisc.era || 'gp22' }; }, [start, track, e]);
    med[e] = r.t; ok(r.era === e && r.gears && r.comps && r.drs && r.ers && r.push && r.size && r.fuel && r.out < 3, 'C. ' + e + ' : ' + (r.t || 0).toFixed(1) + ' s au tour', r); r.k && (med['k' + e] = r.k);
  }
  if (part !== 'autres') for (const e of IDS) ok(Math.abs(med[e] / med.gp22 / med['k' + e] - 1) < 0.08, 'C. ' + e + ' : durée de tour estimée à 8 % près', [med[e] / med.gp22, med['k' + e]]);
  if (part !== 'autres') ok(med.gp60 > med.gp70 && med.gp70 > med.gp80 && med.gp80 > med.gp00 && med.gp18 < med.gp22, 'C. les époques dans le bon ordre de vitesse');
  const d = await page.evaluate(() => { const s = (x) => Save.sanQCfg(Object.assign(Save.QUICK_DEF(), { cat: 'gp', track: 'road' }, x)); return { a: s({ era: 'gp60' }).era, b: s({ era: 'zz' }).era, c: 'era' in s({}), d: 'era' in s({ era: 'gp22' }), k: Game.qKey({ cat: 'gp', track: 'road', era: 'gp60' }), k0: Game.qKey({ cat: 'gp', track: 'road' }), ks: Game.qKey({ cat: 'stock', track: 'inter', era: 'gp60' }) }; });
  ok(d.a === 'gp60' && !d.b && !d.c && !d.d && d.k === 'gp60:road' && d.k0 === 'gp:road' && d.ks === 'stock:inter', 'D. sauvegarde et records', d);
  ok(T0 === await page.evaluate(() => JSON.stringify([DISC, AERO_OF, REAL, GEARS, VEH_DIM, LAP_K, COMP], (k, v) => (typeof v === 'function' ? undefined : v))), 'D. tables du jeu jamais modifiées');
  const c = await page.evaluate(() => { const c = { cat: 'gp', era: 'gp00', season: 1, seed: 5, story: null, dc: { team: 1 }, team: 1, rd: {}, cars: {}, car: 'std', mode: 'pilot' }, L = []; for (let n = 0; n < 8; n++) L.push(Inter.specAt('gp', n, c)); const o = {}; Inter.san({ era: 'gp80', cgen: {} }, o); const o2 = {}; Inter.san({ era: 'x' }, o2);
    return { e: L.map((x) => x.era), rev: L[5].name, k: !!L[5].k.v, san: o.era, san2: o2.era, fe: Inter.specAt('fe', 1).name }; });
  ok(c.e.join() === 'gp00,gp10,gp18,gp22,gp26,gp26,gp26,gp26' && /retouché/.test(c.rev) && c.k && c.san === 'gp80' && !c.san2 && c.fe, 'E. carrière', c);
  const f = await page.evaluate(() => { const G = Game; Save.quick.last.cat = 'stock'; G.showQuick('race'); G.quickAct('view:cat'); G.quickAct('cat:gp'); G.quickAct('view:era'); const v = G.qView, n = document.querySelectorAll('#quick .qec').length; G.quickAct('era:gp60'); const on = (document.querySelector('#quick .qec.on b') || {}).textContent; G.quickAct('view:'); G.quickAct('eram:1');
    const e = Save.quick.last.era, s = NetRoom.cfgSan({ cat: 'gp', track: 'road', era: 'gp80' }).era, s2 = NetRoom.cfgSan({ cat: 'gp', era: 'nul' }).era, s3 = NetRoom.cfgSan({ cat: 'gt', era: 'gp80' }).era; G.hideQuick(); return { v, n, on, e, s, s2, s3 }; });
  ok(f.v === 'era' && f.n === 8 && f.on === 'Années 60' && f.e === 'gp70' && f.s === 'gp80' && f.s2 === 'gp22' && f.s3 === '', 'F. écran de choix et salon', f);
  const n = await page.evaluate(() => { const R = NetRoom; R.on = true; R.host = true; R.cfg = R.cfgSan({ cat: 'gp', track: 'road' }); Game.showM2('edit'); const k = document.querySelectorAll('[data-m^="eera:"]').length;
    M2.data.cfg.era = 'gp60'; Game.m2Redraw(); const on = (document.querySelector('[data-m^="eera:"].on') || { dataset: {} }).dataset.m; R.on = false; R.host = false; R.cfg = null; Game.m2Leave && Game.m2Leave(); return { k, on }; });
  ok(n.k === 8 && n.on === 'eera:gp60', 'F. écran « Modifier la course » de l\'hôte', n);
  /* G. les autres catégories à époques : voiture d'origine inchangée, boîte, batterie, essence, taille, durée de tour, carrière, sauvegarde */
  if (part !== 'gp') await Promise.all([['stock', 'inter'], ['hyper', 'road'], ['rx', 'rx1'], ['tour', 'road']].map(async ([cat, tr]) => {
    const X = await L.open(br, 'menu=0', { init: L.CLOCK }), g = await X.page.evaluate(([s, cat, tr]) => { const go = eval(s), G = Game, P = () => JSON.stringify(G.cars.filter((c) => !c.absent).map((c) => [c.id, c.P, c.mass])), L = Epoques.list(cat), D = Epoques.get(cat), o = [];
      const en = L.flatMap((e) => [e.name, e.tag, e.desc]).filter((t) => !I18N.en[t] && !/^(Hyper|Super)car$/.test(t)); go('', tr, cat); const x = P(), same = G.curDisc === DISC[cat]; go(L[0].id, tr, cat); const y = P(); go('', tr, cat); const back = x === P();
      for (const e of L) { go(e.id, tr, cat); let tm = 0; while (tm < 280 && G.cars.filter((c) => !c.absent && c.lapNo >= 4).length < 4) { G.update(1 / 60); tm += 1 / 60; }
        const l = G.cars.filter((c) => c !== G.player && !c.absent && isFinite(c.bestLap)).map((c) => c.bestLap).sort((a, b) => a - b), c = G.cars.find((x) => x.ai && !x.absent && x !== G.player), R = e.rules;
        o.push({ id: e.id, t: l[1], k: e.lapK || 1, ok: Epoques.now(cat).id === e.id && Gearbox.n(c) === R.gears && (c.ers != null) === (R.ers === 'hyb') && Math.abs(c.hl * 2 - e.sheet.L) < 0.12 && (RaceK.fuel > 0) === (e.engine.elec < 1) && G.cars.filter((x) => !x.absent && x.out).length < 2 && Epoques.now('gp').id === 'gp22' }); }
      const c = { cat, era: L[0].id, season: 1, seed: 5, story: null, team: 1, rd: {}, cars: {}, car: 'std', mode: 'pilot' }, first = Inter.specAt(cat, 0, c).era, last = Inter.specAt(cat, 9, c).era, sv = Save.sanQCfg(Object.assign(Save.QUICK_DEF(), { cat, track: tr, era: L[0].id })).era;
      return { en, same, back, diff: x !== y, o, def: D.id, car: first === L[0].id && last === L[L.length - 1].id, sv: sv === L[0].id, net: NetRoom.cfgSan({ cat, era: L[0].id }).era === L[0].id }; }, [start, cat, tr]);
    const t0 = g.o.find((x) => x.id === g.def).t; ok(!g.en.length && g.same && g.back && g.diff && g.car && g.sv && g.net, 'G. ' + cat + ' : voiture actuelle inchangée, carrière, sauvegarde, en ligne', g);
    for (const x of g.o) ok(x.ok && Math.abs(x.t / t0 / x.k - 1) < 0.08, 'G. ' + cat + ' ' + x.id + ' : ' + (x.t || 0).toFixed(1) + ' s au tour', x);
    errs.push(...X.errs); await X.ctx.close();
  }));
  ok(!errs.length, 'aucune erreur de page', errs.slice(0, 4));
  await br.close(); L.close(); console.log(bad ? bad + ' écart(s)' : 'Tout est bon'); process.exit(bad ? 1 : 0);
})();
