#!/usr/bin/env node
'use strict';
/* Démarrage et fichiers à la demande (docs/DEMARRAGE.md) : le menu ne construit ni piste ni voitures de course et ne charge que ce qu'il montre ;
   une course charge sa voiture et son arrivée, pas celles des autres ; chaque carrosserie tient avec son seul paquet ; coupure de réseau ; anglais.
   Usage : node tools/harness/demarrage.js     Code de sortie 1 au premier défaut (tous sont listés). */
const L = require('./lib.js');
let bad = 0; const check = (ok, t) => { if (!ok) bad++; console.log((ok ? 'OK     ' : 'ÉCHEC  ') + t); };
const save = (o) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 4, hudv: 2, autoLv: 1, tvintro: 0, lang: 1 }, o) }) });
(async () => {
  const b = await L.browser(), tout = [];
  const ouvre = async (o, init) => { const x = await L.open(b, 'fixedres=1', { defauts: 1, paquets: 0, init, storage: save(o) }); tout.push(x.errs); return x; };

  /* ---------- le menu ---------- */
  {
    const { ctx, page } = await ouvre(); await page.waitForFunction(() => Paquets.faits.length > 3 && !Paquets.enCours, null, { timeout: 30000 });
    const r = await page.evaluate(() => ({ fond: Game.fond, piste: Game.worldLevel != null, pleines: Game.cars.filter((c) => !c.vide).length, faits: Paquets.faits, fr: !('DÉGÂTS' in I18N.en), suretes: !!PaceCar.car,
      charges: performance.getEntriesByType('resource').map((e) => (/js\/([\w-]+)\.js/.exec(e.name) || [])[1]).filter(Boolean), liste: Paquets.fichiers().length }));
    check(r.fond && !r.piste && !r.pleines && !r.suretes, 'menu : aucune piste, aucune voiture de course construite (' + r.pleines + ' voitures)');
    check(!r.faits.includes('en') && r.fr && !r.charges.includes('00b-lang-en'), 'menu en français : pas de dictionnaire anglais');
    check(!r.faits.some((n) => ['kart', 'mono', 'terre', 'lieux', 'endurance'].includes(n)), 'menu, stock-car choisie : pas les autres voitures (' + r.faits.join(', ') + ')');
    /* le départ : tout ce qu'il faut, rien d'autre */
    const c = await page.evaluate(async () => {
      Save.quick.last.cat = 'kart'; Game.quickGo(); const t0 = performance.now(); while ((Loader.busy || Paquets.enCours) && performance.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 50)); Game.render();
      return { f: Paquets.faits, vides: Game.cars.filter((x) => !x.absent && x.vide).length, n: Game.cars.filter((x) => !x.absent).length, tri: Game.player.geo.attributes.position.count, piste: Game.envGroup.children.length, pod: Podium.la(Game) };
    });
    check(!c.vides && c.n > 1 && c.tri > 500 && c.piste > 0 && c.pod, 'course de kart : ' + c.n + ' karts construits, la piste et l\'arrivée prêtes');
    check(c.f.includes('kart') && !c.f.some((n) => ['mono', 'endurance', 'circuit', 'spectacle', 'lieux', 'en'].includes(n)), 'course de kart : pas les fichiers des autres sports (' + c.f.join(', ') + ')');
    /* changer de langue en jouant */
    const l = await page.evaluate(async () => { Game.goHome(); Save.opt.lang = 2; Game.applyOptions(); const a = I18N.lang, t0 = performance.now(); while (I18N.lang !== 'en' && performance.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 50)); return [a, I18N.lang, T('DÉGÂTS'), T('Halcyon Faucon'), document.documentElement.lang]; });
    check(l[1] === 'en' && l[2] === 'DAMAGE' && l[4] === 'en', 'passage à l\'anglais en jouant : ' + l.join(' · '));
    /* tout charger ne change aucune table du jeu : sinon l'anti-triche couperait les envois en ligne */
    const t = await page.evaluate(async () => { const n = Object.keys(TRACKS).length; await Paquets.tout(); return [n, Object.keys(TRACKS).length, Arbitre.watch(Game)]; });
    check(t[0] === t[1] && !t[2], 'tout chargé : ' + t[1] + ' circuits comme au menu, aucune table modifiée' + (t[2] ? ' · ' + t[2] : ''));
    await ctx.close();
  }

  /* ---------- anglais au démarrage ---------- */
  { const { ctx, page } = await ouvre({ lang: 2 }); const r = await page.evaluate(() => [I18N.lang, T('DÉGÂTS'), document.title, /[éèà]/.test($('title').innerText) ? 'accent' : '']); check(r[0] === 'en' && r[1] === 'DAMAGE' && /Racing/.test(r[2]), 'démarrage en anglais : ' + r.join(' · ')); await ctx.close(); }

  /* ---------- chaque carrosserie avec son seul paquet, modèles et époques compris ---------- */
  {
    const fam = (await (async () => { const { ctx, page } = await ouvre(); const f = await page.evaluate(() => { const o = {}; for (const k of [...new Set(DISCIPLINES.map((d) => d.body || 'stock').concat(Object.keys(Paquets.FORMES)))]) for (let m = 0; m < Math.max(1, Modeles.base(k) + Modeles.bodies(k).length); m++) (o[Paquets.forme(k, m)] = o[Paquets.forme(k, m)] || []).push([k, m]); return o; }); await ctx.close(); return f; })());
    const un = async (n) => {
      const { ctx, page } = await ouvre(); const r = await page.evaluate(async ([n, L]) => {
        await Paquets.charge(n); const mal = []; const c = new Car({ num: 7, color: 0xffc400, accent: 0x161b2e });
        for (const [k, m] of L) { try { rebuildCar(c, k, { mdl: m }); if (c.vide || !(c.geo.attributes.position.count > 300)) mal.push(k + m + ' vide'); } catch (e) { mal.push(k + m + ' : ' + e.message); } } return mal;
      }, [n, fam[n]]); check(!r.length, 'paquet ' + n + ' : ' + fam[n].length + ' voitures' + (r.length ? ' · ' + r.join(' ; ') : '')); await ctx.close();
    };
    const N = Object.keys(fam); for (let i = 0; i < N.length; i += 3) await Promise.all(N.slice(i, i + 3).map(un));
  }

  /* ---------- le réseau coupe une fois : on réessaie, la voiture arrive ---------- */
  {
    const { ctx, page } = await ouvre(); let n = 0; await page.route('**/05u-monoplaces.js', (r) => (n++ < 2 ? r.abort() : r.continue()));
    const r = await page.evaluate(async () => { const c = new Car({ num: 7, color: 1, accent: 2 }); rebuildCar(c, 'f1', { mdl: 0 }); const a = c.vide, t0 = performance.now(); while (c.vide && performance.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 100)); return [a, c.vide, c.geo.attributes.position.count]; });
    check(r[0] && !r[1] && r[2] > 500, 'réseau coupé une fois : la voiture attend, puis se construit'); await ctx.close();
  }
  /* ---------- une discussion de la carrière va chercher ses lieux ---------- */
  {
    const { ctx, page } = await ouvre();
    const r = await page.evaluate(async () => { const SC = { s: { at: 'tilleuls' }, st: null, cards: [{ w: 'claire', t: 'Bonjour' }], i: 0 }; let ok = null; const pris = Scene3D.carte(SC, SC.cards[0], (v) => { ok = v; }); const t0 = performance.now(); while (ok == null && performance.now() - t0 < 25000) await new Promise((r) => setTimeout(r, 50)); return [pris, ok, Paquets.pret('lieux'), SC.sans3d ? 'sans 3D' : '']; });
    check(r[0] && r[2], 'discussion : ses lieux sont chargés (' + r.join(' · ') + ')'); await ctx.close();
  }
  const E = tout.flat().filter((e) => !/05u-monoplaces|ERR_FAILED/.test(String(e))); check(!E.length, 'aucune erreur' + (E.length ? ' : ' + E.slice(0, 3).join(' | ') : ''));
  await b.close(); L.close(); console.log(bad ? bad + ' défaut(s)' : 'Tout est bon'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
