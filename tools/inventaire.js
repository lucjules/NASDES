'use strict';
/* Inventaire mesurable sans navigateur (volet D) : ce qui se compte dans les fichiers.
   Circuits, disciplines, catégories et trophées demandent le jeu chargé :
   tools/harness/inventory.js (navigateur). Ici, aucun chiffre fabriqué.
   Usage : node tools/inventaire.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const walk = (dir, ext) => {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, ext));
    else if (!ext || e.name.endsWith(ext)) out.push(p);
  }
  return out;
};
const size = (files) => files.reduce((a, f) => a + fs.statSync(f).size, 0);
const mio = (n) => (n / 1048576).toFixed(2) + ' Mio';
const countIn = (files, re) => files.reduce((a, f) => a + (fs.readFileSync(f, 'utf8').match(re) || []).length, 0);

const js = walk(path.join(root, 'js'), '.js');
const jsLines = js.reduce((a, f) => a + fs.readFileSync(f, 'utf8').split('\n').length, 0);
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = (index.match(/<script\b/g) || []).length;
const defer = (index.match(/<script defer\b/g) || []).length;

const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const filesBlock = /const FILES = \[([\s\S]*?)\];/.exec(sw)[1];
const swFiles = [...filesBlock.matchAll(/'([^']+)'/g)].map((m) => m[1]);
const swBytes = swFiles.reduce((a, f) => {
  const p = path.join(root, f === './' ? 'index.html' : f);
  return a + (fs.existsSync(p) ? fs.statSync(p).size : 0);
}, 0);

const voix = fs.existsSync(path.join(root, 'voix')) ? walk(path.join(root, 'voix')) : [];
const docs = walk(path.join(root, 'docs'), '.md');

console.log('OVALIA — inventaire statique (' + new Date().toISOString().slice(0, 10) + ')');
console.log('scripts du jeu (js/)        : ' + js.length + ' fichiers, ' + jsLines + ' lignes');
console.log('balises <script> index.html : ' + scripts + ' (dont ' + defer + ' en defer, ' + (scripts - defer) + ' synchrone(s))');
console.log('précache service worker     : ' + swFiles.length + ' fichiers, ' + mio(swBytes));
console.log('voix enregistrées (voix/)   : ' + voix.length + ' fichiers, ' + mio(size(voix)) + ' (hors précache, à la demande)');
console.log('innerHTML dans js/          : ' + countIn(js, /innerHTML/g) + ' occurrences (échappement : escH ×' + countIn(js, /escH\(/g) + ')');
console.log('Math.random dans js/        : ' + countIn(js, /Math\.random/g) + ' occurrences (effets/ambiance compris ; déterminisme : voir README)');
console.log('documentation (docs/*.md)   : ' + docs.length + ' fichiers');
console.log('circuits/disciplines/trophées : jeu chargé requis → tools/harness/inventory.js');
