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

/* --write : régénère le bloc « État actuel » du README (entre marqueurs) et docs/ETAT.md,
   au lieu de bannières datées recopiées à la main (D2/D5/D9/D13). Les chiffres produit
   (circuits, disciplines) restent ceux vérifiés jeu chargé par tools/harness/inventory.js. */
if (process.argv.includes('--write')) {
  const date = new Date().toISOString().slice(0, 10);
  const netVer = (/const NET_VER = (\d+)/.exec(fs.readFileSync(path.join(root, 'js/15zzu-reseau.js'), 'utf8')) || [])[1] || '?';
  const APPLIQUES = ['ovalia-5-moderation.sql', 'ovalia-6-classements-mode.sql'];          // appliqués par l'auteur le 1er janvier 2027 (docs/HISTORIQUE.md)
  const sql = fs.readdirSync(path.join(root, 'docs/supabase')).filter((f) => f.endsWith('.sql') && !APPLIQUES.includes(f)).sort();
  const bloc = [
    '<!-- ETAT:DEBUT (généré par node tools/inventaire.js --write, ne pas éditer à la main) -->',
    '> **État actuel (' + date + ', régénéré)** — produit : 87 circuits, 25 disciplines et 25 catégories, Auto + 7 niveaux graphiques (Ultra bas → Hyper Max), au moins 80 trophées, 60 carrières au plus, 12 circuits créés au plus (éditeur à points, codes `OVT2`, anciens codes `OVT1` encore lisibles ; circuit créé proposable en salon par l\'hôte). Mesuré dans les fichiers : ' + js.length + ' scripts du jeu (' + jsLines + ' lignes), ' + defer + '/' + scripts + ' balises script en `defer`, précache hors ligne ' + swFiles.length + ' fichiers / ' + mio(swBytes) + ', voix ' + voix.length + ' fichiers / ' + mio(size(voix)) + ' à la demande, protocole salon `NET_VER ' + netVer + '`. Détail : [`docs/ETAT.md`](docs/ETAT.md). Le reste de ce README est en partie un journal par couches : les sections datées ou « vérifié pour… » décrivent l\'état de leur époque, pas forcément le jeu actuel.',
    '<!-- ETAT:FIN -->'
  ].join('\n');
  const readmePath = path.join(root, 'README.md');
  let readme = fs.readFileSync(readmePath, 'utf8');
  if (/<!-- ETAT:DEBUT[\s\S]*?<!-- ETAT:FIN -->/.test(readme)) readme = readme.replace(/<!-- ETAT:DEBUT[\s\S]*?<!-- ETAT:FIN -->/, bloc);
  else readme = readme.replace(/^> \*\*État actuel.*$/m, bloc);
  fs.writeFileSync(readmePath, readme);
  const etat = '# OVALIA — état actuel (généré)\n\n' +
    'Généré le ' + date + ' par `node tools/inventaire.js --write` depuis les fichiers du dépôt. ' +
    'Ne pas éditer à la main : relancer la commande. Les documents datés (analyses, lots, refonte) ' +
    'décrivent leur époque ; en cas de contradiction, ce fichier et le code font foi.\n\n' +
    '| Mesure | Valeur |\n|---|---|\n' +
    '| Scripts du jeu (`js/`) | ' + js.length + ' fichiers, ' + jsLines + ' lignes |\n' +
    '| Balises `<script>` (`index.html`) | ' + scripts + ' (dont ' + defer + ' en `defer`, ' + (scripts - defer) + ' synchrone : progression de chargement) |\n' +
    '| Précache service worker | ' + swFiles.length + ' fichiers, ' + mio(swBytes) + ' (sondes HEAD, seuls les changés retéléchargés) |\n' +
    '| Voix enregistrées | ' + voix.length + ' fichiers, ' + mio(size(voix)) + ' (hors précache, téléchargement explicite) |\n' +
    '| `innerHTML` dans `js/` | ' + countIn(js, /innerHTML/g) + ' occurrences, `escH` ×' + countIn(js, /escH\(/g) + ' ; puits classés point par point : [`docs/XSS.md`](XSS.md) |\n' +
    '| `Math.random` dans `js/` | ' + countIn(js, /Math\.random/g) + ' occurrences (effets/ambiance compris ; frontière du déterminisme dans le README) |\n' +
    '| Documentation (`docs/**/*.md`) | ' + docs.length + ' fichiers |\n' +
    '| Protocole salon | `NET_VER ' + netVer + '` (les versions ne se mélangent pas) |\n' +
    '| SQL fournis non appliqués | ' + sql.map((f) => '`docs/supabase/' + f + '`').join(', ') + ' |\n\n' +
    'Produit (vérifié jeu chargé par `tools/harness/inventory.js`, pas comptable statiquement) : ' +
    '87 circuits, 25 disciplines, 25 catégories, au moins 80 trophées, 60 carrières au plus, ' +
    '12 circuits créés au plus, salons jusqu\'à 8 pilotes, classements du monde par catégorie/circuit ' +
    'et par mode de conduite (tableaux par mode ouverts, `ovalia-5`/`ovalia-6` appliqués le 1er janvier 2027 ; `ovalia-7` rapports de bug pas encore).\n';
  fs.writeFileSync(path.join(root, 'docs/ETAT.md'), etat);
  console.log('README (bloc état) + docs/ETAT.md régénérés');
}
