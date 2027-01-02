'use strict';
/* Refonte F1 25, lot 6 · l'écurie du joueur : moteur et châssis (docs/CARRIERE.md, « Moteur et châssis »).
   A. chaque sport a ses choix, tous différents : la voiture change vraiment, et reste au niveau du plateau (±4 % par qualité) ;
   B. les deux voitures de l'écurie ont le même moteur, et relancer une course ne fait pas grimper la casse ;
   C. usure, révision, fidélité, moteur d'usine, contrat de deux saisons, changement de catégorie, sauvegarde ;
   D. une écurie d'avant (sans moteur) garde son concept, et peut en choisir un.
   Usage : node tools/harness/mon-ecurie.js (OVALIA_RAPIDE=2 suffit) */
const L = require('./lib.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
(async () => {
  const br = await L.browser(); await L.server();
  const { page, errs } = await L.open(br, 'fixedres=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, qv: 4 } }) }, viewport: { width: 1280, height: 720 } });
  const r = await page.evaluate(() => {
    const G = window.NASDES.Game, out = { flat: [], far: [], same: [], grow: 0, sets: 0 }; Fiche.apply = () => {};          // le moteur seul : le point fort et le point faible de la voiture sont équilibrés à part (fiche.js)
    const go = (cat, boss) => { const c = Career.start(1, 5, { cat, boss: Object.assign({ name: 'Écurie Banc', col: 0x0b1c3a, c2: 0xffd23f, cpt: -1 }, boss) }); G.root.career = c; G.linkCareer(); G.setMode('career'); Ecuries.sync(G.root); G.startRace(3); return c; };
    const P = () => { const p = G.player.P; return [p.vMax, p.accel, p.grip, p.brake]; }, eq = (a, b) => a.every((v, i) => Math.abs(v / b[i] - 1) < 0.0005);
    for (const cat of ['kart', 'freg', 'gp', 'fe', 'indy', 'stock', 'sprint', 'gt', 'heavy']) {
      const S = Motoriste.setOf(cat), seen = []; out.sets++;
      for (const x of S.a.L) {
        const c = go(cat, { eng: { id: x.id, ch: S.b.L[1].id } }), p = P(), m = G.cars[Meta.mateOf(c)], ai = G.cars.filter((q) => q !== G.player && q !== m && !q.absent), av = (k) => ai.reduce((a, q) => a + q.P[k], 0) / ai.length;
        if (seen.some((q) => eq(q, p))) out.flat.push(cat + ' ' + x.id); seen.push(p);
        if (Math.abs(p[0] / av('vMax') - 1) > 0.04 || Math.abs(p[2] / av('grip') - 1) > 0.05) out.far.push(cat + ' ' + x.id);
        if (!m.absent && Math.abs(m.P.fragile - G.player.P.fragile) > 0.01) out.same.push(cat + ' ' + x.id);
      }
    }
    const c = go('kart', { eng: { id: 'petitlouis', ch: 'raide' } }), e = () => c.boss.eng, m = G.cars[Meta.mateOf(c)], f0 = m.P.fragile; G.startRace(3); G.startRace(3); out.grow = m.P.fragile / f0;
    const run = (n) => { for (let i = 0; i < n; i++) Patron.race(c, { rank: 3, out: false, mate: { rank: 9, out: false }, u: 1 }); };
    out.contract = [Motoriste.pick(c, 'a', 'brasero'), Motoriste.pick(c, 'a', 'petitlouis'), Motoriste.setTwo(c, true), e().y];
    const v0 = Motoriste.steps(c).v, k0 = Motoriste.fragile(c); run(8); out.worn = [Motoriste.due(c), Motoriste.steps(c).v < v0, Motoriste.fragile(c) > 2 * k0]; const cash = c.money; out.rev = [Motoriste.service(c), c.money < cash, e().u, Motoriste.steps(c).v === v0];
    c.season++; Patron.season(c, 2); c.round = 0; out.locked = Motoriste.canA(c); c.season++; Patron.season(c, 2); out.works = [Motoriste.canA(c), e().fid, e().wk, Motoriste.steps(c).v > v0 + 0.25];
    const s = Patron.san(JSON.parse(JSON.stringify(c.boss)), c.rd, c.rep); out.save = JSON.stringify(s.eng) === JSON.stringify(e());
    c.money = 1e6; Patron.enter(c, { price: 0, cat: 'late' }); out.move = [c.cat, !!Motoriste.find('late', 'a', e().id), Motoriste.canA(c)];
    const o = go('kart', { cpt: 2 }), p0 = P(); out.old = [o.boss.eng, Concept.forTeam(o.boss.t, o.seed)]; Motoriste.pick(o, 'a', 'brasero'); Ecuries.sync(G.root); G.startRace(3); out.old.push(!eq(p0, P()), Concept.forTeam(o.boss.t, o.seed) === Concept.OWN);
    return out;
  });
  ok(!r.flat.length && r.sets === 9, 'A. chaque moteur change la voiture' + (r.flat.length ? ' : identiques ' + r.flat.join(', ') : ''));
  ok(!r.far.length, 'A. aucun moteur ne sort la voiture du plateau' + (r.far.length ? ' : ' + r.far.join(', ') : ''));
  ok(!r.same.length && Math.abs(r.grow - 1) < 0.01, 'B. les deux voitures ont le même moteur, course après course');
  ok(r.contract.join() === 'true,true,true,2', 'C. on change d\'avis avant la première séance ; contrat de deux saisons (' + r.contract + ')');
  ok(r.worn.join() === 'true,true,true', 'C. révision dépassée : moins de puissance, plus de casse (' + r.worn + ')');
  ok(r.rev.join() === 'true,true,0,true', 'C. la révision se paie et remet le moteur à neuf (' + r.rev + ')');
  ok(r.locked === false && r.works.join() === 'true,2,true,true', 'C. contrat tenu deux saisons, puis fidélité et moteur d\'usine (' + r.locked + ' ; ' + r.works + ')');
  ok(r.save, 'C. le moteur survit à la sauvegarde'); ok(r.move.join() === 'late,true,true', 'C. autre catégorie, autre moteur (' + r.move + ')');
  ok(r.old[0] === null && r.old[1] === 2 && r.old[2] && r.old[3], 'D. une écurie d\'avant garde son concept, puis peut choisir un moteur');
  ok(!errs.length, 'aucune erreur' + (errs.length ? ' : ' + errs[0] : ''));
  await br.close(); L.close(); console.log(fails ? fails + ' défaut(s)' : 'Tout est bon'); process.exit(fails ? 1 : 0);
})();
