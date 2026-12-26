#!/usr/bin/env node
'use strict';
/* Banc des achats en carrière de pilote : chaque bouton d'achat du QG doit faire quelque chose. La voiture et le
   personnel se paient avec les points de l'écurie, jamais avec l'argent du pilote ; agent, préparation et casque avec son argent.
   Garage (4 améliorations, voie au niveau 3), recherche et développement (personnel, budget), arbre technique (points de développement),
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
  const S = () => page.evaluate(() => { const G = NASDES.Game, c = G.career; return { pil: Pilote.on(c), money: c.money, up: Object.values(c.up).join(''), br: JSON.stringify(c.br), staff: c.staff.eng + '/' + c.staff.tech, bud: c.rd.budget, tech: (c.tech && c.tech[c.cat] || []).length, pts: Pilote.on(c) ? Pilote.dcOf(c).dev.pts : '-', trained: c.trained === c.season, car: c.car }; });
  const res = []; const ok = (n, b, extra) => { if (!b) nFail++; res.push('  ' + (b ? 'OK    ' : 'ÉCHEC ') + n + (extra ? ' · ' + extra : '')); };
  /* 1. garage : moteur niveaux 1, 2 puis voie au niveau 3 */
  await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'car'; G.hubSubTab.car = 'car'; G.renderHub(); });
  await tap('#hubPanel [data-hx="garage"]');
  for (let i = 0; i < 2; i++) { const a = await S(); await tap('#gUp .buy[data-cat="engine"]'); const b = await S(); ok('garage : moteur niveau ' + (i + 1), b.up[0] === String(+a.up[0] + 1) && b.pts < a.pts && b.money === a.money, (await toast()) + ' ' + a.pts + ' → ' + b.pts + ' points'); }
  { const a = await S(); await tap('#gUp .buy[data-cat="engine"][data-br="1"]'); const b = await S(); ok('garage : voie du moteur au niveau 3', b.up[0] === '3' && b.pts < a.pts && JSON.parse(b.br).engine === 1, await toast()); }
  const stops = await page.evaluate(() => Argent.upsOf(NASDES.Game.career).includes('crew')); ok('garage : équipe aux stands ' + (stops ? 'proposée' : 'absente, personne ne s\'arrête dans ce sport'), stops === !!(await page.$('#gUp .buy[data-cat="crew"]')));
  for (const k of ['tires', 'body'].concat(stops ? ['crew'] : [])) { const a = await S(); await tap('#gUp .buy[data-cat="' + k + '"]'); const b = await S(); ok('garage : ' + k, b.pts < a.pts && b.money === a.money, await toast()); }
  const P = await page.evaluate(() => { const G = NASDES.Game, c = G.career, up = c.up, v1 = (G.applyUpgrades(G.player), G.player.P.vMax); c.up = { engine: 0, tires: 0, body: 0, crew: 0 }; G.applyUpgrades(G.player); const v0 = G.player.P.vMax; c.up = up; G.applyUpgrades(G.player); return [v0, v1]; });
  ok('la voiture prend les améliorations achetées', P[1] > P[0], 'pointe ' + (P[0] * 3.6).toFixed(1) + ' → ' + (P[1] * 3.6).toFixed(1) + ' km/h');
  await page.evaluate(() => { const G = NASDES.Game; G.hideGarage(); G.enterHub(); });
  /* 2. recherche et développement : personnel, budget */
  await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'car'; G.hubSubTab.car = 'mgmt'; G.renderHub(); });
  { const a = await S(); const t = await tap('#hubPanel [data-pn="hire:eng"]'); const b = await S(); ok('R&D : ingénieur', b.staff !== a.staff && b.pts < a.pts && b.money === a.money, t + ' ' + (await toast()) + ' ' + a.staff + ' → ' + b.staff); }
  { const a = await S(); const t = await tap('#hubPanel [data-pn="budget:2"]'); const b = await S(); ok('R&D : budget', b.bud === 2, t + ' ' + (await toast()) + ' ' + a.bud + ' → ' + b.bud); }
  /* 3. technique : arbre (points de développement en carrière de pilote) */
  await page.evaluate(() => { const G = NASDES.Game, c = G.career; if (Pilote.on(c)) Pilote.dcOf(c).dev.pts = 500; G.hubTab = 'car'; G.hubSubTab.car = 'tech'; G.renderHub(); });
  { const a = await S(); const t = await tap('#hubPanel .tnode.ok[data-hx^="tech:"]'); const b = await S(); ok('technique : une pièce', b.tech > a.tech, t + ' ' + (await toast()) + ' pts ' + a.pts + ' → ' + b.pts + ' · argent ' + a.money + ' → ' + b.money); }
  /* 4. forme : préparation physique */
  await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'money'; G.hubSubTab.money = 'driver'; G.renderHub(); });
  { const lab = await page.evaluate(() => { const e = document.querySelector('#hubPanel [data-hx="train"]'); return e ? e.textContent : ''; }); const a = await S(); const t = await tap('#hubPanel [data-hx="train"]'); const b = await S(); ok('forme : préparation physique', b.trained, t + ' « ' + lab + ' » ' + (await toast()) + ' argent ' + a.money + ' → ' + b.money); }
  /* « Mon argent » : agent, séance, casque ; et la priorité de développement (page Voiture) */
  const purse = () => page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'money'; G.hubSubTab.money = 'purse'; G.renderHub(); });
  for (const [n, sel, chk] of [['agent', 'agent:1', () => Inter.hasAgent(NASDES.Game.career)], ['séance de préparation', 'prep:pass', () => NASDES.Game.career.xp.pass > 0], ['casque', 'kit:flam', () => NASDES.Game.root.meta.kit.flam === 1 && NASDES.Game.root.meta.paint.hpat === 7]]) {
    await purse(); const a = await S(), t = await tap('#hubPanel [data-hx="' + sel + '"]'), b = await S(); ok('mon argent : ' + n, b.money < a.money && await page.evaluate(chk), t + ' ' + (await toast()) + ' ' + a.money + ' → ' + b.money);
  }
  await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'car'; G.hubSubTab.car = 'car'; G.renderHub(); });
  { const t = await tap('#hubPanel [data-hx="prio:1"]'), r = await page.evaluate(() => { const c = NASDES.Game.career; Pilote.dcOf(c).dev.pts = 400; c.up.engine = c.up.tires = c.up.body = c.up.crew = 1; Career4.manage(c); const off = c.up.engine; c.deleg = 1; Career4.manage(c); c.deleg = 0; return [c.prio, off, c.up.engine, c.up.crew]; }); ok('priorité au moteur : l\'écurie le développe d\'abord, seulement si elle gère', r[0] === 1 && r[1] === 1 && r[2] > r[3], t + ' ' + r.join(' ')); }
  /* 5. voitures : une voiture débloquée */
  await page.evaluate(() => { const G = NASDES.Game, c = G.career; c.totals.wins = 5; G.hubTab = 'car'; G.hubSubTab.car = 'car'; G.renderHub(); });
  { const lab = await page.evaluate(() => [...document.querySelectorAll('#hubPanel [data-hx^="model:"],#hubPanel [data-hx^="buy:"]')].map((e) => e.dataset.hx + ' ' + e.textContent).join(' | ')); const a = await S(); const t = await tap('#hubPanel [data-hx^="model:"],#hubPanel [data-hx^="buy:"]'); const b = await S(); ok('voitures : changer de voiture', b.car !== a.car, t + ' ' + lab + ' ' + (await toast())); }
  /* tous les onglets du QG, puis un achat dans « Recherche et développement » et la livrée */
  const tabs = await page.evaluate(() => Object.entries(HUB_SUB).flatMap(([t, L]) => L.map(([id]) => t + ':' + id)));
  for (const ts of tabs) { await page.evaluate((ts) => { const G = NASDES.Game, [t, id] = ts.split(':'); G.hubTab = t; G.hubSubTab[t] = id; G.renderHub(); }, ts); }
  ok('tous les sous-onglets du QG affichés', errs.length === 0, tabs.length + ' sous-onglets');
  await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'car'; G.hubSubTab.car = 'mgmt'; G.renderHub(); });
  { await page.evaluate(() => { Pilote.dcOf(NASDES.Game.career).dev.pts = 400; }); const a = await S(); const t = await tap('#hubPanel [data-pn="hire:tech"]'); const b = await S(); ok('R&D après la tournée : technicien', b.staff !== a.staff && b.pts < a.pts, t + ' ' + a.staff + ' → ' + b.staff); }
  await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'car'; G.hubSubTab.car = 'car'; G.renderHub(); });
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
