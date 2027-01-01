#!/usr/bin/env node
'use strict';
/* Le joueur reçoit-il bien les nouvelles versions du jeu ? (sw.js, js/17-pwa.js) Le banc sert une copie du jeu, avec le vrai service worker :
   première visite, ouverture hors ligne, rien de nouveau (pas de bandeau, pas de nouvelle copie ; la vérification manuelle
   dit « déjà la dernière version »), un fichier changé (bandeau explicite et persistant sur le menu, AUCUN rechargement
   automatique, « Plus tard » le range et la vérification manuelle le remontre, « Recharger » donne toute la nouvelle
   version), bandeau différé en pleine course, mise à jour ratée (un fichier manque : l'ancienne version reste entière),
   copie neuve complète avant bascule (registre + fichiers présents).
   Avec --depuis=dossier, la première visite se fait avec le sw.js et le 17-pwa.js de ce dossier (une ancienne version du jeu).
   Rechargements en domcontentloaded (pas 'load', qui peut traîner avec le SW alors que le jeu est prêt).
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
  await page.goto(url, { timeout: 120000, waitUntil: 'domcontentloaded' }); await pret(); await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 60000 }); ok(true, 'première visite : le jeu est gardé');
  if (depuis) { for (const f of neufs) fs.copyFileSync(path.join(ICI, f), path.join(D, f)); ecrit(2); await page.reload({ timeout: 120000, waitUntil: 'domcontentloaded' }); await page.waitForSelector('#updGo', { timeout: 60000 }).then(() => page.click('#updGo'), () => {}); ok(await attends(2), 'depuis l\'ancienne version : bandeau puis nouvelle version'); await dort(4000); await page.reload({ timeout: 120000, waitUntil: 'domcontentloaded' }); await pret(); }
  const v0 = await essai(); await dort(3000);
  await ctx.setOffline(true); await page.reload({ timeout: 120000, waitUntil: 'domcontentloaded' }); await pret(); ok(await essai() === v0, 'hors ligne : le jeu s\'ouvre'); await ctx.setOffline(false);
  const c0 = await copies(); await page.reload({ timeout: 120000, waitUntil: 'domcontentloaded' }); await pret(); await dort(5000); ok(await copies() === c0 && !(await page.$('#updBar')), 'rien de nouveau : pas de bandeau, même copie');
  await page.evaluate(() => PWA.verifier(true));
  ok(await page.waitForFunction(() => /dernière version|latest version/.test(document.getElementById('toast').textContent), null, { timeout: 120000 }).then(() => true, () => false), 'vérification manuelle : « déjà la dernière version » dit explicitement (toast vu : ' + await page.evaluate(() => document.getElementById('toast').textContent) + ')');
  const vAvant = await essai();
  ecrit(3); fs.appendFileSync(path.join(D, 'css/style.css'), '\n:root{--essai:3}\n'); await page.reload({ timeout: 120000, waitUntil: 'domcontentloaded' }); await pret();
  ok(await page.waitForSelector('#updGo', { timeout: 60000 }).then(() => true, () => false), 'un fichier change : bandeau « nouvelle version prête » visible sur le menu');
  await dort(5000); ok(await essai() === vAvant && !!(await page.$('#updGo')), 'aucun rechargement automatique : le bandeau attend le joueur');
  await page.click('#updLater'); await dort(600); ok(!(await page.$('#updBar')), '« Plus tard » range le bandeau');
  await page.evaluate(() => PWA.verifier(true));
  ok(await page.waitForSelector('#updGo', { timeout: 30000 }).then(() => true, () => false), 'vérification manuelle : le bandeau revient');
  await page.click('#updGo'); ok(await attends(3), '« Recharger » : le jeu passe à la nouvelle version'); await pret();
  ok(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--essai').trim() === '3'), 'toute la nouvelle version, pas un mélange'); await dort(4000);
  ok((await copies()).split(',').length === 2, 'une seule copie gardée, et son registre');
  const complet = await page.evaluate(async () => { const reg = await (await caches.open('ovalia-registre')).match('copie-en-cours'); if (!reg) return 'registre absent';
    const nom = await reg.text(), cles = (await (await caches.open(nom)).keys()).map((r) => r.url);
    return cles.length > 250 && cles.some((u) => u.endsWith('/index.html')) && cles.some((u) => u.endsWith('/js/16-main.js')) ? 'ok ' + cles.length : 'incomplet ' + cles.length; });
  ok(/^ok /.test(complet), 'copie de référence complète après bascule (' + complet + ' fichiers)');
  const absent = path.join(D, 'js/17-pwa.js'), texte = fs.readFileSync(absent); ecrit(4); fs.unlinkSync(absent); const c1 = await copies(); await page.reload({ timeout: 120000, waitUntil: 'domcontentloaded' }); await pret(); await dort(5000);
  ok(await essai() === 3 && await copies() === c1, 'mise à jour incomplète sur le serveur : l\'ancienne version reste entière');
  fs.writeFileSync(absent, texte);
  await page.evaluate(() => { Game.race.state = 'green'; PWA.verifier(); });          // en pleine course : pas de bandeau, pas de rechargement surprise
  ok(await page.waitForFunction(() => PWA.etat.majPrete, null, { timeout: 60000 }).then(() => true, () => false), 'serveur réparé : nouvelle version prête');
  await dort(2500); ok(!(await page.$('#updGo')) && await essai() === 3, 'en course : bandeau différé, partie non interrompue');
  await page.evaluate(() => { Game.race.state = 'menu'; });
  ok(await page.waitForSelector('#updGo', { timeout: 30000 }).then(() => true, () => false), 'retour au menu : le bandeau paraît');
  await page.click('#updGo'); ok(await attends(4), '« Recharger » : la mise à jour réparée arrive');
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs[0].slice(0, 200) : ''));
  await br.close(); srv.close(); fs.rmSync(D, { recursive: true, force: true }); console.log(bad ? bad + ' échec(s)' : 'TOUT PASSE'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); fs.rmSync(D, { recursive: true, force: true }); process.exit(2); });
