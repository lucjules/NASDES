#!/usr/bin/env node
'use strict';
/* Banc des pièces et des jours (js/13i-dev.js, js/13o-temps.js, js/15zzyc-developpement.js, js/15zzzm-jours.js).
   Vérifie :
   1. chaque catégorie a son profil (départements, pièces en même temps) et propose des pièces, catégories fun comprises ;
   2. une saison où les jours passent : les pièces arrivent à la date annoncée, des messages, les rivaux développent ; règlement suivant ;
   3. la sauvegarde garde pièces, dates, usine, règlement ; un projet d'avant les dates reçoit des jours ; les anciens points sont repris ;
   4. la page « Voiture » : lancer, arrêter ; 5. AVANCER : les jours défilent, un appui les arrête, la pièce prête et la course aussi ;
   6. la journée libre ; 7. aucune erreur de page. Usage : node tools/harness/developpement.js   Code de sortie 1 au moindre problème. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const FIX = path.join(__dirname, 'fixtures', 'saves-v4', 'carriere.json');
(async () => {
  const br = await L.browser(); let bad = 0;
  const fail = (m) => { bad++; console.log('  ✗ ' + m); }, ok = (m) => console.log('  ✓ ' + m);
  const { page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: { 'ovalia.save.v3': fs.readFileSync(FIX, 'utf8') } });
  /* 1 et 2 : profils, et une saison où les jours passent */
  const r = await page.evaluate(() => {
    const G = NASDES.Game, base = G.career, out = {};
    for (const cat of ['kart', 'stock', 'gp', 'indy', 'gt', 'mod', 'derby', 'mower']) {
      const c = JSON.parse(JSON.stringify(base)); c.cat = cat; c.inbox = []; c.up = { engine: 0, tires: 0, body: 0, crew: 0 }; c.tech = {}; c.rd = { aero: 0, engine: 0, chassis: 0, rel: 0, fac: 0, proj: [], reg: null }; c.deleg = 0; c.round = 0; c.wk = null; c.t = null; c.summary = null;
      const P = Dev.prof(c), tr0 = c.tr.slice(), o = { id: P.id, depts: P.depts.length, slots: Dev.slots(c), late: 0, ok: 0, fail: 0, mute: 0, max: 0, days: [], spent: 0 }, due = {};
      const N = Career.races(c); let first = 0;
      while (c.round < N) {
        Pilote.dcOf(c).dev.pts = 60; Dev.auto(c); for (const p of Dev.jobs(c)) if (!due[p.d]) { due[p.d] = Temps.get(c).d + p.l; o.days.push(p.n); if (!Dev.fxOf(c, p.d).length) o.mute++; }
        o.max = Math.max(o.max, Dev.jobs(c).length);
        for (let i = 0; i < 40 && Temps.left(c) > 0; i++) for (const e of Temps.step(c)) if (e.k === 'ok' || e.k === 'fail') { o[e.k]++; if (Temps.get(c).d !== due[e.d]) o.late++; if (e.k === 'ok') { delete due[e.d]; if (!c.round) first = 1; } else due[e.d] = Temps.get(c).d + Dev.job(c, e.d).l; }
        c.round++; Dev.race(c);
      }
      c.round = 0; c.season++; const reg = Dev.season(c); out[cat] = Object.assign(o, { first, mails: c.inbox.length, rivals: c.tr.some((x, i) => i !== c.team && x > tr0[i] + 1e-4), reg: reg ? reg.id : null, made: c.rd.made ? c.rd.made.n : 0 });
    }
    return out;
  });
  const want = { kart: ['kart', 2, 2], stock: ['oval', 4, 3], gp: ['f1', 4, 4], indy: ['formula', 3, 3], gt: ['road', 4, 3], mod: ['dirt', 3, 2], derby: ['dirt', 3, 2], mower: ['dirt', 3, 2] };
  for (const cat in want) {
    const x = r[cat], [id, nd, ns] = want[cat];
    if (x.id !== id || x.depts !== nd || x.slots !== ns) fail(cat + ' : profil ' + JSON.stringify(x) + ', attendu ' + id + ' / ' + nd + ' départements / ' + ns + ' pièces');
    else if (x.ok < 8 || x.made !== x.ok) fail(cat + ' : ' + x.ok + ' pièces montées en une saison, ' + x.made + ' comptées');
    else if (x.late) fail(cat + ' : ' + x.late + ' pièces pas arrivées à la date annoncée');
    else if (x.mute) fail(cat + ' : ' + x.mute + ' pièces qui ne disent pas ce qu\'elles changent');
    else if (!x.first) fail(cat + ' : aucune pièce montée avant la première course');
    else if (x.max > ns) fail(cat + ' : ' + x.max + ' pièces en même temps');
    else if (!x.mails || !x.rivals) fail(cat + ' : aucun message, ou des rivaux qui ne développent pas');
    else ok(cat + ' : ' + x.ok + ' pièces montées, ' + x.fail + ' décevantes, de ' + Math.min(...x.days) + ' à ' + Math.max(...x.days) + ' jours, règlement suivant : ' + (x.reg || 'aucun'));
  }
  if (!r.gp.reg || !r.stock.reg) fail('Grand Prix, ovales : pas de règlement à la nouvelle saison'); if (r.kart.fail) fail('karting : montage pas sûr');
  /* 3 : sauvegarde, et carrières d'avant */
  const s = await page.evaluate(() => {
    const G = NASDES.Game, c = G.career; c.cat = 'gp'; c.rd.proj = []; c.rd.fac = 2; c.rd.rel = 3; c.rd.reg = { s: c.season, id: 'freeze' }; c.wk = null; c.t = { s: c.season, d: Temps.raceDay(c, c.round) - 9, a: 0 }; Pilote.dcOf(c).dev.pts = 200;
    const st = [Dev.start(c, 'aero'), Dev.start(c, 'u:tires'), Dev.start(c, 'engine')]; Temps.step(c); const l = c.rd.proj.map((p) => p.l); G.persist();
    const good = Save.importText(Save.exportText()).ok, d = G.career || Save.data.careers.find((x) => x.id === c.id);
    const old = JSON.parse(JSON.stringify(d)); delete old.t; delete old.perso; old.rd = { aero: 1, engine: 0, chassis: 0, rel: 0, fac: 1, pts: 30, budget: 2, proj: [{ d: 'aero', ph: 'e', pts: 20, n: 40 }, { d: 'chassis', ph: 'f', f: 1 }, { d: 'zut' }] }; old.dc.dev.pts = 7;
    const o = Save.sanitize({ career: old }).career;
    return { good, st, l, rd: d.rd, t: d.t, left: Temps.left(d), old: { proj: o.rd.proj, pts: o.dc.dev.pts, budget: 'budget' in o.rd, t: o.t } };
  });
  const rd = s.rd || {}, q = s.old;
  if (!s.good || s.st.join() !== 'true,true,false' || rd.proj.length !== 2 || rd.proj[0].d !== 'aero' || rd.proj[1].d !== 'u:tires' || rd.proj.map((p) => p.l).join() !== s.l.join() || s.left !== 8 || rd.fac !== 2 || rd.rel !== 3 || !rd.reg || rd.reg.id !== 'freeze') fail('sauvegarde : ' + JSON.stringify(s).slice(0, 400));
  else ok('sauvegarde : pièces, dates, jour, usine, fiabilité et règlement gardés ; moteur gelé refusé');
  if (q.proj.length !== 2 || !q.proj.every((p) => p.l >= 1 && p.l <= 20) || q.pts !== 17 || q.budget || !q.t) fail('ancienne carrière : ' + JSON.stringify(q)); else ok('ancienne carrière : projets repris avec une date (' + q.proj.map((p) => p.l + ' jours').join(', ') + '), points réunis');
  /* 4 : la page Voiture */
  await page.evaluate(() => { const m = document.getElementById('m2'); if (m) m.classList.remove('on'); });
  await page.evaluate(() => document.getElementById('tCont').click());
  for (let i = 0; i < 10 && !(await page.evaluate(() => NASDES.Game.hubOpen)); i++) { await page.waitForTimeout(400); await page.evaluate(() => { for (const b of document.querySelectorAll('#story button, #story .btn')) if (/CONTINUER/i.test(b.textContent)) b.click(); }); }
  const tap = async (sel) => { const e = await page.$(sel); if (!e) return false; await e.scrollIntoViewIfNeeded(); const b = await e.boundingBox(); if (!b) return false; await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(120); return true; };
  const jobs = () => page.evaluate(() => NASDES.Game.career.rd.proj.map((p) => p.d).join());
  await page.evaluate(() => { const G = NASDES.Game, c = G.career; c.cat = 'stock'; c.deleg = 0; c.wk = null; c.rd.proj = []; c.rd.reg = null; c.up = { engine: 0, tires: 0, body: 0, crew: 0 }; c.t = { s: c.season, d: Temps.raceDay(c, c.round) - 14, a: 0 }; Pilote.dcOf(c).dev.pts = 100; G.hubGo('car', 'car'); });
  const n = await page.evaluate(() => [...document.querySelectorAll('.dvshelf')].map((x) => x.querySelectorAll('.dvit').length)), g1 = await tap('[data-hx="dv:go:chassis"]'), j1 = await jobs(), g2 = await tap('[data-hx="dv:stop:chassis"]'), j2 = await jobs(), g3 = await tap('[data-hx="dv:go:u:engine"]'), j3 = await jobs();
  if (n.length !== 4 || n.some((x) => x < 2) || !g1 || !g2 || !g3 || j1 !== 'chassis' || j2 !== '' || j3 !== 'u:engine') fail('page Voiture : ' + JSON.stringify([n, g1, j1, g2, j2, g3, j3])); else ok('page Voiture : quatre rayons (' + n.join(', ') + ' pièces), lancer et arrêter fonctionnent');
  /* 5 et 6 : AVANCER, la journée libre, la pièce prête, la course */
  const st = () => page.evaluate(() => { const G = NASDES.Game, c = G.career; return { tab: G.hubTab, left: Temps.left(c), run: !!G.dayT, free: Temps.free(c), ev: G.dayEv.map((e) => e.k).join(), up: c.up.engine, m: c.money, go: document.getElementById('hubGo').textContent.trim() }; });
  const wait = () => page.waitForFunction(() => !NASDES.Game.dayT, null, { timeout: 15000 });
  await page.evaluate(() => NASDES.Game.hubGo('home')); const a = await st(); await tap('#hubGo'); const b = await st(); await tap('#hubGo'); const c = await st();
  if (a.run || !b.run || c.run || c.left >= a.left || c.left < a.left - 6 || !/ARR/.test(b.go) || !/AVANCER/.test(c.go)) fail('AVANCER puis ARRÊTER : ' + JSON.stringify([a, b, c])); else ok('AVANCER : ' + a.left + ' → ' + c.left + ' jours, un deuxième appui arrête');
  const seen = { free: 0, part: 0, race: 0 };
  for (let i = 0; i < 8; i++) {
    const z = await st(); if (z.tab !== 'home') { seen.race = z.left === 0 ? 1 : 0; break; } if (/ok/.test(z.ev) && z.up === 1) seen.part = 1;
    if (z.free) { await tap('[data-hx="free:spon"]'); const y = await st(); seen.free = y.m > z.m && !y.free ? 1 : 0; }
    await tap('#hubGo'); await wait();
  }
  if (!seen.free || !seen.part || !seen.race) fail('les jours : ' + JSON.stringify(seen)); else ok('les jours s\'arrêtent à la journée libre (choix payé), à la pièce montée et au week-end de course');
  if (errs.length) fail('erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  await br.close(); L.close();
  console.log(bad ? 'ÉCHEC (' + bad + ')' : 'TOUT PASSE');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
