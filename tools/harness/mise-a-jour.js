#!/usr/bin/env node
'use strict';
/* Le joueur reçoit-il bien les nouvelles versions du jeu ? (sw.js, js/17-pwa.js) Le banc sert une copie du jeu, avec le vrai service worker :
   première visite, ouverture hors ligne, rien de nouveau (pas de bandeau, pas de nouvelle copie), un fichier changé (le jeu se recharge tout seul
   sur l'écran titre, avec toute la nouvelle version), mise à jour ratée (un fichier manque : l'ancienne version reste entière).
   Avec --depuis=dossier, la première visite se fait avec le sw.js et le 17-pwa.js de ce dossier (une ancienne version du jeu).
   Usage : node tools/harness/mise-a-jour.js [--depuis=/chemin/ancienne/version]   Code de sortie 1 au premier échec. */
const fs = require('fs'), os = require('os'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const ICI = path.join(__dirname, '..', '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'ovalia-maj-')), depuis = arg('depuis', '');
// les dossiers à copier sont ceux que sw.js garde : un nouveau dossier du jeu n'a pas à être ajouté ici (perso/ manquait, la première visite n'aboutissait pas)
const LISTE = (fs.readFileSync(path.join(ICI, 'sw.js'), 'utf8').match(/const FILES = \[([\s\S]*?)\]/) || [])[1] || '';
const DOSSIERS = new Set(['sw.js', ...[...LISTE.matchAll(/'([^']+)'/g)].map((m) => m[1].replace(/^\.\//, '').split('/')[0]).filter(Boolean)]);
if (DOSSIERS.size < 5) { console.error('liste FILES introuvable dans sw.js'); process.exit(2); }
for (const f of DOSSIERS) fs.cpSync(path.join(ICI, f), path.join(D, f), { recursive: true });
process.env.OVALIA_ROOT = D; process.env.OVALIA_RAPIDE = '';
const { start } = require('./serve.js'), L = require('./lib.js');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t); };
const ecrit = (v) => fs.writeFileSync(path.join(D, 'js/16-main.js'), fs.readFileSync(path.join(ICI, 'js/16-main.js'), 'utf8') + '\nwindow.__essai = ' + v + ';\n');
(async () => {
  ecrit(1); const neufs = ['sw.js', 'js/17-pwa.js']; if (depuis) for (const f of neufs) fs.copyFileSync(path.join(depuis, f), path.join(D, f));
  const srv = await new Promise((r) => { start(0, r, require('./faux-serveur.js').hook); }), url = 'http://127.0.0.1:' + srv.address().port + '/index.html?fixedres=1&online=local';
  const br = await L.browser(), ctx = await br.newContext({ viewport: { width: 960, height: 540 } }), page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript(() => { try { localStorage.setItem('ovalia.save.v3', JSON.stringify({ v: 3, opt: { quality: 1, qv: 3 }, meta: { tuto: 1 } })); } catch (e) {} });
  const pret = () => page.waitForFunction(() => window.__essai && window.NASDES && document.readyState === 'complete', null, { timeout: 60000 }), essai = () => page.evaluate(() => window.__essai);
  const attends = (v) => page.waitForFunction((v) => window.__essai === v, v, { timeout: 60000, polling: 250 }).then(() => true, () => false);
  const copies = () => page.evaluate(async () => (await caches.keys()).sort().join()), dort = (ms) => page.waitForTimeout(ms);
  await page.goto(url); await pret(); await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 60000 }); ok(true, 'première visite : le jeu est gardé');
  if (depuis) { for (const f of neufs) fs.copyFileSync(path.join(ICI, f), path.join(D, f)); ecrit(2); await page.reload(); ok(await attends(2), 'depuis l\'ancienne version : le jeu passe à la nouvelle'); await dort(4000); await page.reload(); await pret(); }
  const v0 = await essai(); await dort(3000);
  await ctx.setOffline(true); await page.reload(); await pret(); ok(await essai() === v0, 'hors ligne : le jeu s\'ouvre'); await ctx.setOffline(false);
  const c0 = await copies(); await page.reload(); await pret(); await dort(5000); ok(await copies() === c0 && !(await page.$('#updBar')), 'rien de nouveau : pas de bandeau, même copie');
  ecrit(3); fs.appendFileSync(path.join(D, 'css/style.css'), '\n:root{--essai:3}\n'); await page.reload(); await pret(); ok(await attends(3), 'un fichier change : le jeu se recharge avec la nouvelle version'); await pret();
  ok(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--essai').trim() === '3'), 'toute la nouvelle version, pas un mélange'); await dort(4000);
  ok((await copies()).split(',').length === 2, 'une seule copie gardée, et son registre');
  const absent = path.join(D, 'js/17-pwa.js'), texte = fs.readFileSync(absent); ecrit(4); fs.unlinkSync(absent); const c1 = await copies(); await page.reload(); await pret(); await dort(5000);
  ok(await essai() === 3 && await copies() === c1, 'mise à jour incomplète sur le serveur : l\'ancienne version reste entière');
  fs.writeFileSync(absent, texte); await page.reload(); ok(await attends(4), 'serveur réparé : la mise à jour arrive');
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs[0].slice(0, 200) : ''));
  await br.close(); srv.close(); fs.rmSync(D, { recursive: true, force: true }); console.log(bad ? bad + ' échec(s)' : 'TOUT PASSE'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); fs.rmSync(D, { recursive: true, force: true }); process.exit(2); });
