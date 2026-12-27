#!/usr/bin/env node
'use strict';
/* Banc statique (audit 8, lot I) : tout ce qui peut empêcher le jeu de s'ouvrir, vérifié sans navigateur, en une seconde.
   Le jeu est fait d'environ 150 scripts classiques qui partagent une seule portée : une erreur de fusion suffit à tout arrêter.
   A. chaque fichier js se lit sans erreur de syntaxe, sans marque de fusion oubliée (<<<<<<<, =======, >>>>>>>) ;
   B. aucun nom global déclaré deux fois (const, let ou class dans deux scripts : le navigateur refuse alors le second en entier) ;
   C. index.html : chaque script, style, image et manifeste existe ; chaque js/*.js est chargé, une seule fois ; id uniques ;
   D. sw.js : chaque script et style chargé par la page est dans la liste mise en cache, chaque fichier de la liste existe ;
   E. manifestes et fixtures : JSON lisible ;
   F. pas de code avalé par un commentaire de fin de ligne.
   Usage : node tools/harness/statique.js [--root=dossier]     Code de sortie 1 au premier défaut (tous sont listés). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const ROOT = path.resolve(arg('root', process.env.OVALIA_ROOT || path.join(__dirname, '..', '..')));
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), has = (f) => fs.existsSync(path.join(ROOT, f));
let bad = 0; const ko = (t) => { bad++; console.log('ÉCHEC  ' + t); }, ok = (t) => console.log('OK     ' + t);
const step = (name, fn) => { const n = bad; const r = fn(); if (bad === n) ok(name + (r ? ' : ' + r : '')); };

const html = read('index.html');
const scripts = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1].split('?')[0]);
const jsDir = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f);
const tools = ['tools', 'tools/harness', 'tools/audit'].filter(has).flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.js')).map((f) => d + '/' + f));

step('A. syntaxe', () => {
  for (const f of [...new Set(jsDir.concat(scripts.filter((s) => has(s)), 'sw.js'))]) {
    const t = read(f);
    try { new vm.Script(t, { filename: f }); } catch (e) { ko('A. ' + String(e.stack).split('\n').slice(0, 2).join(' : ') + ' : ' + e.message); }
  }
  for (const f of tools) { try { new vm.Script('(function (require, module, exports, __dirname, __filename) {' + read(f).replace(/^#!.*/, '') + '\n})', { filename: f }); } catch (e) { ko('A. ' + f + ' : ' + e.message); } }
  const css = fs.readdirSync(path.join(ROOT, 'css')).filter((f) => f.endsWith('.css')).map((f) => 'css/' + f);
  for (const f of jsDir.concat(tools, css, 'index.html', 'sw.js')) { const m = /^(<{7} .*|={7}|>{7} .*)$/m.exec(read(f)); if (m) ko('A. marque de fusion dans ' + f + ' : ' + m[0].slice(0, 60)); }
  return jsDir.length + ' scripts du jeu, ' + tools.length + ' outils';
});

/* B : les scripts de la page sont mis bout à bout et donnés au moteur JavaScript, qui refuse un nom déclaré deux fois comme le fait le
   navigateur. À chaque refus, le script fautif est signalé puis retiré, et on recommence. Deux fonctions du même nom sont permises par le
   langage (la seconde remplace la première sans rien dire) : elles sont cherchées à part */
step('B. noms globaux', () => {
  let list = scripts.filter((s) => s.startsWith('js/') && has(s)).map((f) => ({ f, t: read(f) }));
  for (;;) {
    let line = 1; for (const x of list) { x.a = line; line += x.t.split('\n').length + 1; }
    try { new vm.Script(list.map((x) => x.t).join('\n;\n'), { filename: 'page' }); break; } catch (e) {
      const at = +(/^page:(\d+)/.exec(e.stack) || [])[1], x = list.filter((q) => q.a <= at).pop(); if (!x) { ko('B. ' + e.message); break; }
      ko('B. ' + x.f + ':' + (at - x.a + 1) + ' : ' + e.message); list = list.filter((q) => q !== x);
    }
  }
  const fn = {}; for (const x of list) for (const m of x.t.matchAll(/^(?:async )?function\s*\*?\s*([\w$]+)/gm)) { if (fn[m[1]]) ko('B. fonction « ' + m[1] + ' » dans deux scripts : ' + fn[m[1]] + ' et ' + x.f); else fn[m[1]] = x.f; }
  return 'aucun doublon';
});

step('C. page', () => {
  const refs = [...html.matchAll(/<(?:link|img|script)[^>]*\s(?:src|href)="([^"#]+)"/g)].map((m) => m[1].split('?')[0]).filter((u) => !/^(https?:|data:|\/\/)/.test(u));
  for (const u of refs) if (!has(u)) ko('C. index.html appelle un fichier absent : ' + u);
  for (const f of jsDir) { const k = scripts.filter((s) => s === f).length; if (k !== 1) ko('C. ' + f + (k ? ' chargé ' + k + ' fois' : ' n\'est pas chargé par index.html')); }
  const ids = {}; for (const m of html.matchAll(/\sid="([^"]+)"/g)) ids[m[1]] = (ids[m[1]] || 0) + 1;
  if (scripts[scripts.length - 1] !== 'js/16-main.js') ko('C. js/16-main.js doit être le dernier script : il lance le jeu, ce qui viendrait après attendrait son tour');
  for (const k in ids) if (ids[k] > 1) ko('C. id en double dans index.html : ' + k);
  return refs.length + ' fichiers, ' + Object.keys(ids).length + ' id uniques';
});

step('D. service worker', () => {
  const m = /const FILES = (\[[\s\S]*?\]);/.exec(read('sw.js')); if (!m) return ko('D. liste FILES introuvable dans sw.js');
  const files = JSON.parse(m[1].replace(/'/g, '"')), css = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((x) => x[1].split('?')[0]);
  for (const f of files) if (f !== './' && !has(f)) ko('D. sw.js garde un fichier absent : ' + f);
  for (const f of scripts.concat(css)) if (!files.includes(f)) ko('D. ' + f + ' n\'est pas dans la liste de sw.js (jeu incomplet hors ligne)');
  if (/const VERSION\b/.test(read('sw.js'))) ko('D. sw.js a retrouvé un numéro de version (fusion ratée) : il n\'en faut plus');
  return files.length + ' fichiers en cache';
});

step('E. JSON', () => {
  const l = fs.readdirSync(ROOT).filter((f) => /\.(webmanifest|json)$/.test(f)).concat(has('tools/harness/fixtures') ? fs.readdirSync(path.join(ROOT, 'tools/harness/fixtures')).filter((f) => f.endsWith('.json')).map((f) => 'tools/harness/fixtures/' + f) : []);
  for (const f of l) { try { JSON.parse(read(f)); } catch (e) { ko('E. ' + f + ' : ' + e.message); } }
  return l.length + ' fichiers';
});
/* F : du code après un commentaire « // … » sur la même ligne ne tourne pas. Vu cinq fois le 26 décembre 2026 (couche de gomme en travers de la piste,
   jet d'eau, texte des panneaux de l'éditeur…) : un retour à la ligne perdu, et rien ne le signale */
step('F. code avalé par un commentaire', () => {
  const CODE = [/\s[\w.]+\[[^\]]+\] = .*;/, /\sif \([^)]*\) [\w.]+\(.*;/, /\b\w+\.\w[\w.]*\([^)]*\);/, /\s(?:const|let) \w+ = .*;/, /\s[\w.]+ [-+]?= [^=].*;\s*[})]?$/];
  for (const f of jsDir) read(f).split('\n').forEach((l, i) => {
    const m = /(?:^|[;{}),]\s*)\/\/ (.*)$/.exec(l); if (!m || /^\s*\/\//.test(l)) return;
    if (CODE.some((re) => re.test(m[1]))) ko('F. ' + f + ':' + (i + 1) + ' : // ' + m[1].slice(-120));
  });
});
console.log(bad ? bad + ' défaut(s)' : 'Tout est bon');
process.exit(bad ? 1 : 0);
