#!/usr/bin/env node
'use strict';
/* Audit 6 : la version du service worker (sw.js) se changeait à la main ; un oubli, et les joueurs gardaient l'ancienne version.
   Ce script calcule VERSION à partir du contenu de tous les fichiers mis en cache (empreinte SHA-1 courte),
   vérifie qu'aucun fichier de la liste ne manque, et réécrit sw.js si la version a changé.
   Usage, avant chaque publication :  node tools/sw-version.js   (ajoute --check pour seulement vérifier, sans écrire) */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), swPath = path.join(root, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8');
const m = /const FILES = (\[[\s\S]*?\]);/.exec(sw); if (!m) { console.error('FILES introuvable dans sw.js'); process.exit(2); }
const files = JSON.parse(m[1].replace(/'/g, '"'));
const h = crypto.createHash('sha1'), missing = [];
for (const f of files) {
  const p = path.join(root, f === './' ? 'index.html' : f);
  if (!fs.existsSync(p)) { missing.push(f); continue; }
  h.update(f + '\0'); h.update(fs.readFileSync(p));
}
h.update(sw.replace(/const VERSION = '[^']*';/, ''));          // le service worker lui-même, sans sa ligne de version
if (missing.length) { console.error('Fichiers absents :', missing.join(', ')); process.exit(1); }
const ver = 'ovalia-' + h.digest('hex').slice(0, 10), cur = (/const VERSION = '([^']*)';/.exec(sw) || [])[1];
if (cur === ver) { console.log('sw.js à jour :', ver); process.exit(0); }
if (process.argv.includes('--check')) { console.error('sw.js pas à jour :', cur, '→', ver); process.exit(1); }
fs.writeFileSync(swPath, sw.replace(/const VERSION = '[^']*';/, "const VERSION = '" + ver + "';"));
console.log('sw.js :', cur, '→', ver, '(' + files.length + ' fichiers)');
