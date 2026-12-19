#!/usr/bin/env node
'use strict';
/* Banc du développement par catégorie (finitions, chantier 8 : js/13i-dev.js, js/15zzyc-developpement.js).
   Vérifie :
   1. chaque catégorie a son profil : karting (atelier, 2 départements, 1 projet, montage immédiat et sûr), ovales façon NASCAR
      (4 départements, 2 projets, packages), Grand Prix (usine, 4 départements, 3 projets, règlements), monoplaces (3 départements),
      terre, GT ; pas de R&D pour les catégories fun (derby, tondeuses, camions monstres) ;
   2. une saison de 14 courses fait monter des niveaux, envoie des messages, fait développer les rivaux ; le règlement de la saison
      suivante tombe (Grand Prix, ovales) ;
   3. la sauvegarde garde projets, usine, règlement et fiabilité (export puis import) ;
   4. l'onglet « Recherche et développement » du QG s'affiche, « Lancer l'étude » lance un projet, « Arrêter » l'arrête ;
   5. aucune erreur de page. Usage : node tools/harness/developpement.js   Code de sortie 1 au moindre problème. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const FIX = path.join(__dirname, 'fixtures', 'saves-v4', 'carriere.json');
(async () => {
  const br = await L.browser(); let bad = 0;
  const fail = (m) => { bad++; console.log('  ✗ ' + m); }, ok = (m) => console.log('  ✓ ' + m);
  const { page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: { 'ovalia.save.v3': fs.readFileSync(FIX, 'utf8') } });
  /* 1 et 2 : profils et une saison simulée */
  const r = await page.evaluate(() => {
    const G = NASDES.Game, base = G.career, out = {};
    for (const cat of ['kart', 'stock', 'gp', 'indy', 'gt', 'mod', 'derby', 'mower']) {
      const c = JSON.parse(JSON.stringify(base)); c.cat = cat; c.money = 500000; c.rd.budget = 3; c.inbox = []; c.rd.proj = []; c.rd.reg = null;
      const P = Dev.prof(c); if (!P) { out[cat] = { none: true }; continue; }
      const tr0 = c.tr.slice(), lv0 = P.depts.reduce((a, d) => a + (c.rd[d] | 0), 0); let immediate = null;
      for (let i = 0; i < 14; i++) { c.round = i + 1; const R = { rdGain: 35, levelUps: [] }; Dev.race(c, R); if (i === 1) for (const d of P.depts) Dev.start(c, d);
        if (immediate === null && (R.dev || []).some((e) => e.k === 'fab')) immediate = (R.dev || []).some((e) => e.k === 'ok'); }
      const lv1 = P.depts.reduce((a, d) => a + (c.rd[d] | 0), 0), slotsUsed = c.rd.proj.length;
      c.season++; const reg = Dev.season(c);
      out[cat] = { id: P.id, depts: P.depts.length, slots: P.slots, slotsUsed, risk: P.risk, gained: lv1 - lv0, mails: c.inbox.length, rivals: c.tr.some((x, i) => i !== c.team && x > tr0[i] + 1e-4), reg: reg ? reg.id : null, immediate, lab: P.lab };
    }
    return out;
  });
  const want = { kart: ['kart', 2, 1], stock: ['oval', 4, 2], gp: ['f1', 4, 3], indy: ['formula', 3, 2], gt: ['road', 4, 2], mod: ['dirt', 3, 1] };
  for (const cat in want) {
    const x = r[cat], [id, nd, ns] = want[cat];
    if (!x || x.id !== id || x.depts !== nd || x.slots !== ns) fail(cat + ' : profil ' + JSON.stringify(x) + ', attendu ' + id + ' / ' + nd + ' départements / ' + ns + ' projets');
    else if (x.gained < 2) fail(cat + ' : seulement ' + x.gained + ' niveau(x) gagné(s) en 14 courses');
    else if (!x.mails) fail(cat + ' : aucun message');
    else if (!x.rivals) fail(cat + ' : les rivaux ne développent pas');
    else if (x.slotsUsed > x.slots) fail(cat + ' : ' + x.slotsUsed + ' projets pour ' + x.slots + ' places');
    else ok(cat + ' (' + x.lab + ') : ' + x.gained + ' niveaux en 14 courses, ' + x.mails + ' messages, règlement suivant : ' + (x.reg || 'aucun'));
  }
  if (r.kart && r.kart.immediate !== true) fail('karting : la pièce devrait être montée tout de suite après l\'étude');
  if (!r.gp || !r.gp.reg) fail('Grand Prix : pas de règlement à la nouvelle saison'); if (!r.stock || !r.stock.reg) fail('ovales : pas de package à la nouvelle saison');
  for (const cat of ['derby', 'mower']) if (!r[cat] || !r[cat].none) fail(cat + ' : il ne devrait pas y avoir de R&D'); else ok(cat + ' : pas de R&D');
  /* 3 : sauvegarde */
  const s = await page.evaluate(() => {
    const G = NASDES.Game, c = G.career; c.cat = 'gp'; c.rd.proj = []; c.rd.fac = 2; c.rd.rel = 3; c.rd.reg = { s: c.season, id: 'freeze' };
    Dev.start(c, 'aero'); Dev.start(c, 'chassis'); c.rd.proj[0].pts = 20; c.rd.proj[1].ph = 'f'; c.rd.proj[1].f = 1; G.persist();
    const ok = Save.importText(Save.exportText()); const d = G.career || Save.data.careers.find((x) => x.id === c.id);
    return { ok, rd: d && d.rd };
  });
  const rd = s.rd || {};
  if (!rd.proj || rd.proj.length !== 2 || rd.proj[0].d !== 'aero' || Math.round(rd.proj[0].pts) !== 20 || rd.proj[1].ph !== 'f' || rd.fac !== 2 || rd.rel !== 3 || !rd.reg || rd.reg.id !== 'freeze') fail('sauvegarde : ' + JSON.stringify(rd).slice(0, 300));
  else ok('sauvegarde : projets, usine, fiabilité et règlement gardés');
  /* 4 : l'onglet du QG */
  await page.evaluate(() => { const m = document.getElementById('m2'); if (m) m.classList.remove('on'); });
  await page.evaluate(() => document.getElementById('tCont').click());
  for (let i = 0; i < 10 && !(await page.evaluate(() => NASDES.Game.hubOpen)); i++) { await page.waitForTimeout(400); await page.evaluate(() => { for (const b of document.querySelectorAll('#story button, #story .btn')) if (/CONTINUER/i.test(b.textContent)) b.click(); }); }
  const u = await page.evaluate(() => {
    const G = NASDES.Game, c = G.career; c.cat = 'stock'; c.rd.proj = []; c.rd.reg = null; G.hubTab = 'car'; G.hubSubTab.car = 'mgmt'; G.renderHub();
    const depts = document.querySelectorAll('.dvdept').length, go = document.querySelector('[data-pn^="dvgo:"]'); if (!go) return { depts, go: false };
    const d = go.dataset.pn.split(':')[1]; go.click(); const started = c.rd.proj.some((p) => p.d === d);
    const st = document.querySelector('[data-pn="dvstop:' + d + '"]'); if (st) st.click(); const stopped = !c.rd.proj.some((p) => p.d === d);
    return { depts, go: true, started, stopped, title: document.getElementById('pnTitle').textContent };
  });
  if (u.depts !== 4 || !u.go || !u.started || !u.stopped) fail('QG : ' + JSON.stringify(u)); else ok('QG : ' + u.title + ', ' + u.depts + ' départements, lancer et arrêter fonctionnent');
  if (errs.length) fail('erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  await br.close(); L.close();
  console.log(bad ? 'ÉCHEC (' + bad + ')' : 'TOUT PASSE');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
