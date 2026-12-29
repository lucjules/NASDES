'use strict';
/* Refonte F1 25, lot 6 · créer son écurie (docs/CARRIERE.md, « Créer son écurie »).
   A. les huit étapes au doigt, sans lire : le bouton CONTINUER suffit ; le kart, le blason et les offres suivent les choix ;
   B. l'essai d'un châssis part seul en piste, change vraiment la voiture et revient à la même étape, sans record ni médaille ;
   C. la bâche tombe, la saison commence en karting, à la tête de l'écurie, avec le partenaire choisi et le récit ;
   D. les trois passés, la sauvegarde, les sports où emmener l'écurie, et la caisse pour y courir ;
   E. retoucher le visage de son pilote plus tard, au garage : annuler, enregistrer, en anglais.
   Usage : node tools/harness/creation.js [--out=dossier] (OVALIA_RAPIDE=2 suffit) */
const L = require('./lib.js');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6);
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
(async () => {
  const br = await L.browser(); await L.server();
  const { page, errs } = await L.open(br, 'fixedres=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, qv: 4 } }) }, viewport: { width: 1280, height: 720 } });
  const ev = (f, a) => page.evaluate(f, a), tap = (s) => ev((q) => { const e = document.querySelector(q); if (!e) throw new Error('introuvable : ' + q); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }, s);
  const shot = async (n) => { if (OUT) await page.screenshot({ path: OUT + '/creation-' + n + '.png' }); };
  /* A */
  await ev(() => NASDES.Game.careerAct('new'));
  const a0 = await ev(() => ({ t: document.querySelectorAll('.ncst').length, cat: NASDES.Game.nc.cat, title: NASDES.Game.titleOpen })); ok(a0.t === 8 && a0.cat === 'kart' && !a0.title, 'la création s\'ouvre sur huit étapes, en karting');
  await page.fill('#ncName', 'Max'); await tap('[data-nc="lkpeau:3"]'); await tap('[data-nc="fine:1"]'); await ev(() => { const e = document.querySelector('[data-ncr="t.joues"]'); e.value = 0.5; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await tap('[data-nc="tab:body"]'); await tap('[data-nc="lksexe:f"]'); await tap('[data-nc="lkcorps:2"]'); await tap('[data-nc="age:14"]'); await shot('corps'); await tap('#ncGo'); await tap('[data-nc="past:comm"]');
  const lv0 = await ev(() => [NASDES.Game.nc.lv, NASDES.Game.nc.skill]); await tap('[data-nc="lv:0"]'); await tap('#ncGo');
  await page.fill('#ncTeam', 'Écurie Tempête'); await tap('[data-nc="cs:2"]'); await tap('[data-nc="cm:3"]');
  const a2 = await ev(() => ({ n: NASDES.Game.nc.name, d: NASDES.Game.nc.drv.name, s: NASDES.Game.ncSig(NASDES.Game.nc), svg: document.querySelectorAll('#ncBody .blason').length })); ok(a2.n === 'Écurie Tempête' && a2.d === 'Max' && a2.s === 'TEM' && a2.svg > 10, 'nom, sigle tiré du nom et blason (' + JSON.stringify(a2) + ')'); await shot('blason');
  await tap('#ncGo'); await tap('[data-nc="col:' + 0x0f9d58 + '"]'); await tap('#ncGo'); await tap('[data-nc="beng:brasero"]'); await tap('#ncGo'); await tap('[data-nc="bcha:raide"]');
  ok(await ev(() => { const n = NASDES.Game.nc; return n.col === 0x0f9d58 && n.hc1 === n.col && n.eng === 'brasero' && n.ch === 'raide'; }), 'couleurs (le casque suit), moteur et châssis');
  /* B */
  const go = () => ev(() => { const G = NASDES.Game; return { solo: G.cars.filter((c) => !c.absent).length, laps: G.race.laps, v: G.player.P.vMax, g: G.player.P.grip, b: G.player.P.brake, open: G.newcOpen, med: Object.keys(G.root.meta.medals).length }; });
  const aids = () => ev(() => { const o = NASDES.Game.profile.opt; return [o.assist, o.brakeA, o.rline, o.esp, o.hint].join(); }), as0 = await aids();
  await tap('[data-nc="try:1"]'); const b1 = await go(), as1 = await aids(); await ev(() => { const G = NASDES.Game; G.player.bestLap = 41.5; G.essaiBack(); });
  await tap('[data-nc="bcha:souple"]'); await tap('[data-nc="try:1"]'); const b2 = await go(); await ev(() => { const G = NASDES.Game; G.player.bestLap = 42.25; G.report = null; G.resultsBack(); }); const as2 = await aids();
  const b3 = await ev(() => { const G = NASDES.Game; return { step: G.nc.step, laps: G.nc.laps, open: G.newcOpen, sp: G.special, med: Object.keys(G.root.meta.medals).length, rows: document.querySelectorAll('.nctry .row2').length }; });
  ok(b1.solo === 1 && b1.laps === 3 && !b1.open && (b1.g !== b2.g || b1.b !== b2.b || b1.v !== b2.v), 'essai : seul en piste, trois tours, deux châssis différents'); ok(b3.step === 5 && b3.open && !b3.sp && b3.rows === 2 && b3.med === b1.med, 'retour à l\'étape du châssis, les deux temps côte à côte, aucune médaille');
  ok(lv0[0] === 1 && as0 === '0,0,0,1,0' && as1 === '2,2,2,2,1' && as2 === as0, 'niveau au volant : un nouveau joueur part avec un coup de main ; l\'essai se fait avec les aides choisies, puis les rend (' + [as0, as1, as2].join(' · ') + ')');
  /* C */
  await tap('#ncGo'); const off = await ev(() => NASDES.Game.nc._of.map((o) => [o.brand, o.per, o.reward])); ok(off.length === 3 && new Set(off.map((o) => o[0])).size === 3 && off[0][1] > off[2][1] && off[0][2] < off[2][2], 'trois partenaires : la prudence paie à chaque course, l\'ambition à la fin'); await tap('[data-nc="spon:2"]');
  await tap('#ncGo'); await tap('[data-nc="open:1"]'); await tap('[data-nc="season:0"]'); await page.waitForTimeout(300); await shot('bache'); await tap('#ncGo');
  await page.waitForFunction(() => NASDES.Game.nc && NASDES.Game.nc.shown, null, { timeout: 20000 }); await shot('decouvert'); await tap('#ncGo');
  const c = await ev(() => { const G = NASDES.Game, c = G.career, s = Save.sanitize({ career: JSON.parse(JSON.stringify(c)) }).career; return { hub: G.hubOpen, cat: c.cat, boss: Patron.on(c), n: c.boss.name, eng: c.boss.eng.id, ch: c.boss.eng.ch, br: c.contract.brand, rc: !!c.rc, riv: c.drivers[c.rival].name, past: c.past, len: c.seasonLen, pt: G.root.meta.paint.bc, sig: s.boss.sig, crest: JSON.stringify(s.boss.crest) === JSON.stringify(c.boss.crest), lk: s.driver.look, age: s.age, fi: Toi.of(c), old: Toi.of(Career.start(1, 5, { cat: 'gp' })), pj: (() => { const a = Profils.joueur(c, 'gp'), b = Toi.of(c); return a.sexe === b.sexe && a.peau === b.peau && a.cheveux === b.cheveux && a.muscle === b.muscle && a.age >= 18; })(), p2: s.past, dr: c.driver.name, q: c.rc && c.rc.q.length + Object.keys(c.rc.seen || {}).length }; });
  ok(c.hub && c.cat === 'kart' && c.boss && c.n === 'Écurie Tempête' && c.eng === 'brasero' && c.ch === 'souple' && c.br === off[2][0] && c.len === 0 && c.pt === 0x0f9d58 && c.dr === 'Max', 'la première saison commence avec tout ce qui a été choisi (' + JSON.stringify(c) + ')');
  const as3 = await aids(), un = await ev(() => { const G = NASDES.Game, c = G.career; G.setOpt('assist', 0); const v = G.profile.opt.assist; G.setOpt('assist', 2); const n = G.ncNew(); return [c.skill, v, G.profile.opt.assist, n.lv]; }); ok(as3 === '2,2,2,2,1' && un.join() === '25,0,2,-1', '« Je débute » : aides fortes, ligne au sol, adversaires lents ; les Réglages gardent la main, et la carrière suivante ne les change pas (' + un + ')');
  ok(c.rc && c.riv === 'Téo Brandt' && c.q > 0, 'le récit du karting suit, avec Téo'); ok(c.sig === 'TEM' && c.crest && c.p2 === 'comm', 'sigle, blason et passé gardés dans la sauvegarde');
  ok(c.lk.sexe === 'f' && c.lk.peau === 3 && c.lk.corps === 2 && c.lk.t.joues === 0.5 && c.age === 14 && c.fi.age === 14 && c.fi.muscle === 1 && c.fi.tenue.logos.length === 1, 'visage, corps et âge gardés ; la fiche porte le partenaire'); ok(c.pj, 'un seul visage : Profils.joueur rend le même, à l\'âge du sport'); ok(c.old && c.old.taille > 1.5, 'une carrière sans réglage a quand même un visage');
  /* D */
  const d = await ev(() => {
    const mk = (past, cat) => Career.start(1, 9, { cat: cat || 'kart', past, boss: { name: 'Banc', col: 1, c2: 2, cpt: -1, eng: {} } }), m = mk('meca'), k = mk('club'), s = mk('comm'), n = mk(''), pr = (c) => Dev.price(c, Dev.prof(c).depts[0]);
    const seen = new Set(['kart']), bad = [], todo = ['kart'];
    while (todo.length) { const cat = todo.pop(); for (let y = 1; y <= 6; y++) { const c = mk('meca', cat); c.season = y; c.money = Math.max(c.money, 100); const of = Patron.endSeason(c, { rank: 1 }, () => {}).filter((o) => o.kind === 'bossup');
      for (const o of of) { if (o.price > c.money) bad.push(cat + '→' + o.cat + ' trop cher'); const q = mk('meca', cat); q.season = y; if (!Patron.enter(q, o)) bad.push(cat + '→' + o.cat + ' refusé'); else if (q.money < 2 * Patron.W(q) || q.cat !== o.cat || !Motoriste.find(q.cat, 'a', q.boss.eng.id)) bad.push(cat + '→' + o.cat + ' sans moyens'); if (!seen.has(o.cat)) { seen.add(o.cat); todo.push(o.cat); } } } }
    return { price: pr(m) < pr(n), fan: k.boss.fan > n.boss.fan, cash: s.money > n.money, miss: CATEGORIES.filter((q) => !q.fun && !seen.has(q.id)).map((q) => q.id), bad };
  });
  ok(d.price && d.fan && d.cash, 'chaque passé tient sa promesse : pièces, fans, caisse'); ok(!d.miss.length, 'partie du karting, l\'écurie peut atteindre tous les sports' + (d.miss.length ? ' : manque ' + d.miss : '')); ok(!d.bad.length, 'à la montée, elle a toujours de quoi payer et courir' + (d.bad.length ? ' : ' + d.bad.slice(0, 5) : ''));
  /* E : retoucher son visage plus tard, au garage */
  await ev(() => { const G = NASDES.Game; $('story').classList.remove('on'); G.storyOpen = false; G.openPanel('paint', () => { window.__suite = (window.__suite || 0) + 1; G.renderHub(); }); Garage.act(G, 'g3.tab:pilot'); });
  const lit = () => ev(() => { const G = NASDES.Game; return { look: JSON.stringify(G.career.driver.look), nc: G.newcOpen, pn: G.panelOpen && G.panelKind === 'paint', hub: G.hubOpen && $('hub').classList.contains('on'), nom: G.career.driver.name, age: G.career.age, steps: document.querySelectorAll('#ncSteps .ncst').length, champs: !!$('ncName'), suite: window.__suite || 0 }; });
  const e0 = await lit(); await tap('[data-pn="g3.face:1"]'); const e1 = await lit(); await tap('[data-nc="lkpeau:1"]'); await tap('[data-nc="tab:body"]'); await tap('[data-nc="lkcorps:0"]'); await ev(() => NASDES.Game.newcAct('go:4')); await tap('#ncBack'); const e2 = await lit();
  ok(e1.nc && !e1.pn && !e1.hub && !e1.steps && !e1.champs && e2.look === e0.look && e2.pn && e2.hub && !e2.nc && !e2.suite, 'garage, Visage et corps : la même étape seule ; revenir ne change rien');
  await tap('[data-pn="g3.face:1"]'); await tap('[data-nc="lkpeau:1"]'); await tap('[data-nc="lkcoupe:6"]'); await tap('#ncGo'); const e3 = await lit(), l3 = JSON.parse(e3.look), l0 = JSON.parse(e0.look), sv = await ev(() => JSON.parse(JSON.stringify(Save.sanitize({ career: JSON.parse(JSON.stringify(NASDES.Game.career)) }).career.driver.look)));
  ok(l3.peau === 1 && l3.coupe === 6 && l3.corps === l0.corps && l3.t.joues === l0.t.joues && sv.coupe === 6 && e3.nom === e0.nom && e3.age === e0.age && e3.pn && e3.hub, 'ENREGISTRER : le visage change, le reste de la carrière non, la sauvegarde le garde');
  const e4 = await ev(() => { const G = NASDES.Game; I18N.missing.clear(); setLang('en'); G.visageGo(); G.newcAct('tab:body'); const t = $('newc').textContent; G.visageFin(false); setLang('fr'); G.closePanel(); return { t, m: [...I18N.missing], suite: window.__suite }; });
  ok(/SAVE/.test(e4.t) && /Your driver/.test(e4.t) && !/ENREGISTRER|Son visage/.test(e4.t) && e4.suite === 1, 'en anglais aussi ; RETOUR ramène là d\'où on venait' + (e4.m.length ? ' (sans traduction : ' + e4.m.slice(0, 4) + ')' : ''));
  ok(!errs.length, 'aucune erreur' + (errs[0] ? ' : ' + errs[0].slice(0, 300) : ''));
  await br.close(); console.log(fails ? fails + ' échec(s)' : 'Tout est bon'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ÉCHEC  ' + e.message); process.exit(1); });
