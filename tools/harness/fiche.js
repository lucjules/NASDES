'use strict';
/* La fiche commune des voitures (js/05sx-fiche.js, docs/FICHE-VOITURES.md) :
   A. les données : chaque modèle a un point fort et un point faible différents, des textes traduits ; le tourisme a toute la fiche
      (4 ou 5 voitures, deux secrètes, trois époques) ;
   B. l'équilibre : sur les circuits de sa catégorie, chaque modèle vaut la voiture neutre à 0,75 % près ; une secrète n'est jamais la plus rapide ;
   C. au volant : le point fort change vraiment la voiture, sauf dans les défis à conditions égales ;
   D. les voitures secrètes : cachées, jamais données à une écurie, gagnées par le défi, gardées dans la sauvegarde.
   node tools/harness/fiche.js [--cats=tour,gt] */
const L = require('./lib.js'), arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t + (c || x == null ? '' : ' : ' + JSON.stringify(x))); };
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1, mdl: { tour: 5 }, sec: { fournil: 0, zz: 1 } } }) } });
  const a = await page.evaluate(() => {
    const o = { bad: [], en: [], n: 0 }, AX = Object.keys(Fiche.AX), all = Object.keys(MODELES).flatMap((k) => MODELES[k].map((m) => [k, m])).concat(Object.keys(ERA_BODIES).flatMap((k) => ERA_BODIES[k].map((m) => [k, m])));
    for (const [k, m] of all) { o.n++; if (!AX.includes(m.fort) || !AX.includes(m.faible) || m.fort === m.faible) o.bad.push(k + ' ' + m.name); for (const t of [m.desc, m.secret && m.secret.hint]) if (t && !I18N.en[t]) o.en.push(t); }
    for (const k in MODELES) { let s = 0; for (const m of MODELES[k]) { if (m.secret) s = 1; else if (s) o.bad.push(k + ' : une voiture normale après une secrète'); } }
    for (const k of AX) { Fiche.name(k, 'tour'); } const ids = Fiche.secrets().map((x) => x.id); if (new Set(ids).size !== ids.length) o.bad.push('identifiants secrets en double');
    const f = Fiche.cat('tour'); o.tour = { m: f.models.length, s: f.secrets.length, e: f.eras.map((e) => e.models.length), snd: f.models.concat(f.secrets).length }; return o;
  });
  ok(!a.bad.length && a.n > 40, 'A. ' + a.n + ' voitures, un point fort et un point faible', a.bad); ok(!a.en.length, 'A. textes anglais', a.en); ok(a.tour.m === 5 && a.tour.s === 2 && a.tour.e.join() === '2,2,5', 'A. le tourisme utilise toute la fiche', a.tour);

  const want = arg('cats', ''), cats = await page.evaluate((w) => CATEGORIES.map((k) => k.id).filter((k) => (w ? w.split(',').includes(k) : true) && Fiche.cat(k).models.length > 1 && Concept.on(CAT[k].disc)), want), worst = {};
  for (const k of cats) {
    const r = await page.evaluate((k) => {
      const N = NASDES, G = N.Game, d = CAT[k].disc, D = DISC[d], f = Fiche.cat(k), M = f.models.concat(f.secrets), T = D.tracks.filter((_, i) => i % Math.ceil(D.tracks.length / 6) === 0), o = M.map(() => 0); let n = 0; Save.quick.last.same = 1;
      for (const t of T) {
        G.raceDiscId = d; G.trackOverride = t; G.startRace(4242); const c = G.cars.find((x) => x !== G.player && !x.absent); if (!c || !Line.ready) continue; applyDiscipline((c.P = Object.assign({}, CFG.carBase), c), D); const P0 = Object.assign({}, c.P); n++;
        const lt = (m) => { c.P = Object.assign({}, P0); if (m) Fiche.pose(c.P, m, d); const p = N.carPerf(c), a = c.P.aero || 0; return Line.lapTime({ vMax: p.vMax, accel: p.accel, brake: p.brake, grip: p.grip / (a ? aeroF(a, c.vf) : 1), aero: a }, 'line', 1); }, t0 = lt(null);
        M.forEach((m, i) => { o[i] += (lt(m) / t0 - 1) * 100; });
      }
      Save.quick.last.same = 0; return { n, o: M.map((m, i) => [m.name, +(o[i] / n).toFixed(2), m.secret ? 1 : 0]) };
    }, k);
    const w = Math.max(...r.o.map((x) => Math.abs(x[1]))), best = Math.min(...r.o.filter((x) => !x[2]).map((x) => x[1]));
    ok(r.n > 0 && w <= 0.75 && r.o.every((x) => !x[2] || x[1] >= best), 'B. ' + k + ' : ' + r.o.map((x) => x[0] + ' ' + (x[1] > 0 ? '+' : '') + x[1] + ' %').join(' · '));
  }

  const c = await page.evaluate(() => {
    const G = NASDES.Game, q = Save.quick.last, o = {}, P = () => { const p = G.player.P; return [p.vMax, p.accel, p.grip, p.brake, p.tau].map((x) => +x.toFixed(4)).join(); }, go = (i) => { G.root.meta.mdl = { tour: i }; G.setMode('quick'); G.startRace(5); return P(); };
    Object.assign(q, { cat: 'tour', track: 'combe', field: 0, tm: 0, same: 0 }); G.trackOverride = null; G.raceDiscId = null; const r = [0, 1, 2, 3, 4].map(go); o.diff = new Set(r).size; o.back = go(0) === r[0];
    o.grid = [...new Set(G.cars.filter((x) => !x.absent && x !== G.player).map((x) => x.mdl))].sort().join(); o.ia = new Set(G.cars.filter((x) => !x.absent && x !== G.player).map((x) => x.P.tau.toFixed(4))).size;
    G.root.meta.mdl = { tour: 1 }; G.startSpecial && G.startSpecial({ id: 'ta', cat: 'tour', track: 'combe' }); o.sp = G.special && G.special.id; return o;
  });
  ok(c.diff === 5 && c.back && c.grid === '0,1,2,3,4' && c.ia > 1, 'C. cinq voitures, cinq façons de rouler', c);
  const e = await page.evaluate(() => { const G = NASDES.Game, c = G.player, sp = G.special, P = Object.assign({}, c.P), t = (s) => { G.special = s; c.P = Object.assign({}, P); c.mdl = 1; c.kind = 'tour'; Fiche.apply(c, G, 'tour'); return JSON.stringify(c.P) === JSON.stringify(P); }; const r = [t({ id: 'ta' }), t({ id: 'defi' }), t(null)]; G.special = sp; c.P = P; return r; });
  ok(e[0] && e[1] && !e[2], 'C. défis à conditions égales : la même voiture pour tous', e);

  const d = await page.evaluate(() => {
    const G = NASDES.Game, m = G.root.meta, o = { init: JSON.stringify(m.sec) }; G.special = null; m.sec = {}; m.mdl = { tour: 5 }; o.lock = Modeles.saved(G, 'tour'); o.n = Modeles.choices('tour'); o.opt = Modeles.options(G, 'tour').filter((x) => x.lock).length;
    o.team = Array.from({ length: 30 }, (_, i) => Modeles.ofTeam('tour', i)).every((i) => i < 5);
    G.report = { rank: 1, out: false }; G.player.dmg = 0; G.maxWet = 0; const no = Fiche.found(G, 'tour').length; G.maxWet = 0.8; const oth = Fiche.found(G, 'gt').length; o.f = [no, oth, Fiche.found(G, 'tour').join(), Fiche.found(G, 'tour').length]; o.own = Modeles.saved(G, 'tour'); o.n2 = Modeles.choices('tour');
    Modeles.step(G, 'tour', 1); o.step = m.mdl.tour; o.san = JSON.stringify(Fiche.sane({ fournil: 1, zz: 1, maraude: 0 })); G.report = null; m.mdl = {}; m.sec = {}; return o;
  });
  ok(d.init === '{}' && d.lock === 0 && d.n === 5 && d.opt === 2 && d.team, 'D. secrètes cachées, jamais dans une écurie', d); ok(d.f[0] === 0 && d.f[1] === 0 && d.f[2] === 'Valdoro Fournil' && d.f[3] === 0 && d.own === 5 && d.n2 === 6 && d.step === 0 && d.san === '{"fournil":1}', 'D. gagnée par le défi, une seule fois, et gardée', d);
  ok(!errs.length, 'aucune erreur de page', errs.slice(0, 4)); await br.close(); L.close(); console.log(bad ? bad + ' écart(s)' : 'Tout est bon'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
