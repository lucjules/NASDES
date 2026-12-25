#!/usr/bin/env node
'use strict';
/* sw.js n'a plus de numéro de version à écrire : le jeu compare lui-même ses fichiers à ceux du serveur (sw.js, docs/TESTS-RAPIDES.md).
   Avant, ce numéro changeait dans chaque branche : chaque fusion mettait toutes les autres pull requests en conflit.
   Ce script reste pour les habitudes et vérifie seulement que chaque fichier de la liste existe. */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const m = /const FILES = (\[[\s\S]*?\]);/.exec(fs.readFileSync(path.join(root, 'sw.js'), 'utf8')); if (!m) { console.error('FILES introuvable dans sw.js'); process.exit(2); }
const files = JSON.parse(m[1].replace(/'/g, '"')), missing = files.filter((f) => f !== './' && !fs.existsSync(path.join(root, f)));
if (missing.length) { console.error('Fichiers absents :', missing.join(', ')); process.exit(1); }
console.log('sw.js : ' + files.length + ' fichiers présents, aucun numéro à changer');
