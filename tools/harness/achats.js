#!/usr/bin/env node
'use strict';
/* Banc des achats en carrière de pilote : chaque bouton d'achat du QG doit faire quelque chose. La voiture et le
   personnel se paient avec les points de l'écurie, jamais avec l'argent du pilote ; agent, préparation et casque avec son argent.
   Page Voiture : les améliorations (commande, date de fin, voie au niveau 3, arrêt, accélération payée par le pilote), une pièce de
   département, une innovation, l'équipe technique ; « Mon argent » : essais, mécanicien, installations ;
   préparation physique, changement de voiture ; puis tous les sous-onglets du QG l'un après l'autre, et encore un achat et la livrée
   (un sous-onglet détruisait le panneau commun : les panneaux suivants ne s'ouvraient plus).
   Les vrais appuis (page.mouse) passent par les mêmes gestionnaires que le joueur.
   Usage : node tools/harness/achats.js [--cats=kart,stock,gp] */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const CATS = arg('cats', 'kart,stock,gp').split(',');
let nFail = 0;
async function run(br, CAT) {
  const { page, errs } = await L.open(br, 'fixedres=1&seed=1&online=local', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) } });
  await page.waitForTimeout(1500);
  const tap = async (sel) => { const b = await page.$(sel); if (!b) return 'absent'; await b.scrollIntoViewIfNeeded().catch(() => {}); const r = await b.boundingBox(); if (!r) return 'invisible'; await page.mouse.click(r.x + Math.min(20, r.width / 2), r.y + r.height / 2); await page.waitForTimeout(250); return 'ok'; };
  const toast = () => page.evaluate(() => { const t = document.querySelector('#toast'); const s = t ? t.textContent : ''; if (t) t.textContent = ''; return s; });
  await page.evaluate((cat) => {
    const G = NASDES.Game, c0 = Career.start(1, 2031, { cat, skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c0; G.linkCareer();
    G.mode = 'career'; G.career.money = 5e6; G.career.deleg = 0; Pilote.dcOf(G.career).dev.pts = 2000; G.enterHub();
  }, CAT);
  for (let i = 0; i < 150; i++) { if (!(await page.evaluate(() => !!document.querySelector('#hscene.on,#story.on')))) break; const ch = await page.$('#hscene.on [data-hc], #story.on .btn, #story.on [data-ch]'); if (ch) { const r = await ch.boundingBox(); if (r) await page.mouse.click(r.x + 20, r.y + r.height / 2); } else await page.mouse.click(640, 600); await page.waitForTimeout(250); }
  const S = () => page.evaluate(() => { const G = NASDES.Game, c = G.career; return { pil: Pilote.on(c), money: c.money, up: Object.values(c.up).join(''), br: JSON.stringify(c.br), staff: c.staff.eng + '/' + c.staff.tech, rd: c.rd.engine | 0, jobs: Dev.jobs(c).length, l: Dev.jobs(c)[0] ? Dev.jobs(c)[0].l : 0, tech: (c.tech && c.tech[c.cat] || []).length, pts: Pilote.on(c) ? Pilote.dcOf(c).dev.pts : '-', trained: c.trained === c.season, car: c.car }; });
  const res = []; const ok = (n, b, extra) => { if (!b) nFail++; res.push('  ' + (b ? 'OK    ' : 'ÉCHEC ') + n + (extra ? ' · ' + extra : '')); };
  /* 1. page Voiture : moteur niveaux 1, 2 puis voie au niveau 3. Une pièce est payée à la commande et montée à sa date (fit : les jours passent) */
  const page1 = () => page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'car'; G.hubSubTab.car = 'car'; G.renderHub(); });
  const fit = () => page.evaluate(() => { const G = NASDES.Game, c = G.career; for (let i = 0; i < 400 && Dev.jobs(c).length; i++) { Temps.get(c); Dev.day(c); } G.applyUpgrades(G.player); G.renderHub(); });
  await page1();
  for (let i = 0; i < 2; i++) { const a = await S(), t = await tap('#hubPanel [data-hx="dv:go:u:engine"]'), m = await S(); await fit(); const b = await S(); ok('voiture : moteur niveau ' + (i + 1), m.up === a.up && m.jobs === a.jobs + 1 && b.up[0] === String(+a.up[0] + 1) && b.pts < a.pts && b.money === a.money, t + ' ' + (await toast()) + ' ' + a.pts + ' → ' + b.pts + ' points'); }
  { const a = await S(); await tap('#hubPanel [data-hx="dv:go:u:engine:2"]'); await fit(); const b = await S(); ok('voiture : voie du moteur au niveau 3', b.up[0] === '3' && b.pts < a.pts && JSON.parse(b.br).engine === 2, await toast()); }
  { await tap('#hubPanel [data-hx="dv:way:engine"]'); const b = await S(); ok('voiture : changer de voie', JSON.parse(b.br).engine === 1, await toast()); }
  const stops = await page.evaluate(() => Argent.upsOf(NASDES.Game.career).includes('crew')); ok('voiture : équipe aux stands ' + (stops ? 'proposée' : 'absente, personne ne s\'arrête dans ce sport'), stops === !!(await page.$('#hubPanel [data-hx="dv:go:u:crew"]')));
  for (const k of ['u:tires', 'u:body'].concat(stops ? ['u:crew'] : [])) { const a = await S(); await tap('#hubPanel [data-hx="dv:go:' + k + '"]'); await fit(); const b = await S(); ok('voiture : ' + k, b.pts < a.pts && b.up !== a.up && b.money === a.money, await toast()); }
  { const a = await S(), t = await tap('#hubPanel [data-hx="dv:go:engine"]'); const m = await S(); await fit(); const b = await S(); ok('voiture : pièce de département', m.pts < a.pts && b.rd > a.rd, t + ' ' + (await toast())); }
  { const a = await S(), t = await tap('#hubPanel [data-hx^="dv:go:t:"]'); await fit(); const b = await S(); ok('voiture : une innovation', b.tech > a.tech && b.pts < a.pts, t + ' ' + (await toast())); }
  /* arrêter une pièce qui vient d'être commandée rend tous les points ; l'accélérer coûte l'argent du pilote et avance sa date */
  { const a = await S(); await tap('#hubPanel [data-hx="dv:go:u:engine"]'); const t = await tap('#hubPanel [data-hx="dv:stop:u:engine"]'), b = await S(); ok('voiture : arrêter rend les points', b.pts === a.pts && b.jobs === 0, t + ' ' + a.pts + ' → ' + b.pts); }
  { await tap('#hubPanel [data-hx="dv:go:u:engine"]'); const a = await S(), t = await tap('#hubPanel [data-hx="dv:rush:u:engine"]'), b = await S(); ok('voiture : accélérer', b.money < a.money && b.pts === a.pts && b.l < a.l, t + ' ' + a.l + ' → ' + b.l + ' jours'); await fit(); }
  const P = await page.evaluate(() => { const G = NASDES.Game, c = G.career, up = c.up, v1 = (G.applyUpgrades(G.player), G.player.P.vMax); c.up = { engine: 0, tires: 0, body: 0, crew: 0 }; G.applyUpgrades(G.player); const v0 = G.player.P.vMax; c.up = up; G.applyUpgrades(G.player); return [v0, v1]; });
  ok('la voiture prend les améliorations montées', P[1] > P[0], 'pointe ' + (P[0] * 3.6).toFixed(1) + ' → ' + (P[1] * 3.6).toFixed(1) + ' km/h');
  /* 2. l'équipe technique */
  { const a = await S(); const t = await tap('#hubPanel [data-hx="dv:staff:eng"]'); const b = await S(); ok('voiture : ingénieur', b.staff !== a.staff && b.pts < a.pts && b.money === a.money, t + ' ' + (await toast()) + ' ' + a.staff + ' → ' + b.staff); }
  /* 4. forme : préparation physique */
  await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'money'; G.hubSubTab.money = 'driver'; G.renderHub(); });
  { const lab = await page.evaluate(() => { const e = document.querySelector('#hubPanel [data-hx="train"]'); return e ? e.textContent : ''; }); const a = await S(); const t = await tap('#hubPanel [data-hx="train"]'); const b = await S(); ok('forme : préparation physique', b.trained, t + ' « ' + lab + ' » ' + (await toast()) + ' argent ' + a.money + ' → ' + b.money); }
  /* « Mon argent » : agent, séance, casque ; et la priorité de développement (page Voiture) */
  const purse = () => page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'money'; G.hubSubTab.money = 'purse'; G.renderHub(); });
  for (const [n, sel, chk] of [['agent', 'agent:1', () => Inter.hasAgent(NASDES.Game.career)], ['essais privés', 'perso:test', () => !Argent.testOk(NASDES.Game.career)], ['mécanicien personnel', 'perso:mech', () => Argent.hasMech(NASDES.Game.career)], ['simulateur', 'perso:simu', () => Argent.persoLv(NASDES.Game.career, 'simu') === 1], ['atelier personnel', 'perso:atel', () => Argent.persoLv(NASDES.Game.career, 'atel') === 1], ['salle de sport', 'perso:gym', () => Argent.persoLv(NASDES.Game.career, 'gym') === 1], ['séance de préparation', 'prep:pass', () => NASDES.Game.career.xp.pass > 0], ['casque', 'kit:flam', () => NASDES.Game.root.meta.kit.flam === 1 && NASDES.Game.root.meta.paint.hpat === 7]]) {
    await purse(); const a = await S(), t = await tap('#hubPanel [data-hx="' + sel + '"]'), b = await S(); ok('mon argent : ' + n, b.money < a.money && await page.evaluate(chk), t + ' ' + (await toast()) + ' ' + a.money + ' → ' + b.money);
  }
  await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'car'; G.career.deleg = 1; G.hubSubTab.car = 'car'; G.renderHub(); });
  { const t = await tap('#hubPanel [data-hx="prio:1"]'), r = await page.evaluate(() => { const c = NASDES.Game.career; Pilote.dcOf(c).dev.pts = 400; c.up.engine = c.up.tires = c.up.body = c.up.crew = 1; c.deleg = 0; Career4.manage(c); const off = Dev.jobs(c).length; c.deleg = 1; Career4.manage(c); const L = Dev.jobs(c).map((p) => p.d); c.deleg = 0; return [c.prio, off, L.join(' ')]; }); ok('priorité au moteur : l\'écurie le commande d\'abord, seulement si elle gère', r[0] === 1 && r[1] === 0 && /^(u:)?engine/.test(r[2]), t + ' ' + r.join(' ')); }
  /* 5. voitures : une voiture débloquée */
  await page.evaluate(() => { const G = NASDES.Game, c = G.career; c.totals.wins = 5; G.hubTab = 'car'; G.hubSubTab.car = 'gear'; G.renderHub(); });
  { const lab = await page.evaluate(() => [...document.querySelectorAll('#hubPanel [data-hx^="model:"],#hubPanel [data-hx^="buy:"]')].map((e) => e.dataset.hx + ' ' + e.textContent).join(' | ')); const a = await S(); const t = await tap('#hubPanel [data-hx^="model:"],#hubPanel [data-hx^="buy:"]'); const b = await S(); ok('voitures : changer de voiture', b.car !== a.car, t + ' ' + lab + ' ' + (await toast())); }
  /* tous les onglets du QG, puis un achat dans « Voiture » et la livrée */
  const tabs = await page.evaluate(() => Object.entries(HUB_SUB).flatMap(([t, L]) => L.map(([id]) => t + ':' + id)));
  for (const ts of tabs) { await page.evaluate((ts) => { const G = NASDES.Game, [t, id] = ts.split(':'); G.hubTab = t; G.hubSubTab[t] = id; G.renderHub(); }, ts); }
  ok('tous les sous-onglets du QG affichés', errs.length === 0, tabs.length + ' sous-onglets');
  await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'car'; G.hubSubTab.car = 'car'; G.renderHub(); });
  { await page.evaluate(() => { Pilote.dcOf(NASDES.Game.career).dev.pts = 400; }); const a = await S(); const t = await tap('#hubPanel [data-hx="dv:staff:tech"]'); const b = await S(); ok('voiture après la tournée : directeur technique', b.staff !== a.staff && b.pts < a.pts, t + ' ' + a.staff + ' → ' + b.staff); }
  await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'car'; G.hubSubTab.car = 'gear'; G.renderHub(); });
  { await tap('#hubPanel [data-hx="paint"]'); const o = await page.evaluate(() => document.getElementById('panel').classList.contains('on') && !!document.querySelector('#panel .box')); ok('livrée ouverte depuis le QG', o); }
  /* la voiture du joueur prend bien les améliorations achetées */
  ok('aucune erreur de page', errs.length === 0, errs.slice(0, 2).join(' | '));
  console.log(CAT + (res.some((r) => r.includes('ÉCHEC')) ? '' : ' : tout bon')); console.log(res.join('\n'));
  await page.context().close();
}
(async () => {
  const br = await L.browser(); await L.server();
  for (const c of CATS) await run(br, c);
  console.log(nFail ? nFail + ' ÉCHEC(S)' : 'TOUT PASSE');
  process.exit(nFail ? 1 : 0);
})();
