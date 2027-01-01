'use strict';
/* Audit anti-XSS point par point (D54) : chaque puits HTML du jeu (innerHTML, insertAdjacentHTML, outerHTML)
   est inventorié et classé dans tools/harness/xss-sinks.json ; le banc statique (étape G) échoue si un puits
   nouveau, modifié ou disparu n'est pas reclassé. Classes :
     vide     : effacement (innerHTML = '')
     statique : texte du jeu seulement (aucune interpolation de donnée)
     echappe  : interpolation avec escH/esc visible sur la ligne
     interne  : interpolation de valeurs internes (nombres, énumérations, HTML construit par le jeu)
     relu     : nom/texte possiblement venu d'ailleurs sans escH visible : relu à la main, raison dans le JSON
   Régénérer après relecture : node tools/audit-xss.js --write   (met aussi docs/XSS.md à jour)
   Sans --write : affiche les écarts avec la liste classée, code de sortie 1 s'il y en a. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), LIST = path.join(ROOT, 'tools/harness/xss-sinks.json');
const SINK = /\.innerHTML\s*[+]?=|insertAdjacentHTML|\.outerHTML\s*=/;
const RISKY = /\.(name|n|x|label|title|desc|bio|who|msg|un)\b|Online\.|netName|playerName/;
function sinks() {
  const out = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter((x) => x.endsWith('.js')).sort()) {
    fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').split('\n').forEach((l, i) => {
      if (!SINK.test(l)) return;
      const line = l.trim();
      out.push({ f: 'js/' + f, n: i + 1, line, h: crypto.createHash('sha1').update('js/' + f + '\n' + line).digest('hex').slice(0, 12) });
    });
  }
  return out;
}
function classify(s) {
  const rhs = s.line.slice(s.line.indexOf('=') + 1);
  if (/^\s*''\s*;?\s*$/.test(rhs) || /insertAdjacentHTML\([^,]+,\s*''\)/.test(s.line)) return 'vide';
  if (!/\+|\$\{/.test(rhs.replace(/'[^']*'/g, "''"))) return 'statique';
  if (/escH\(|\besc\(/.test(s.line)) return 'echappe';
  if (RISKY.test(s.line)) return 'relu';
  return 'interne';
}
/* raisons des puits « relu » : pourquoi la donnée ne peut pas injecter de HTML (nettoyée à l'entrée, énumération interne…) */
const REASONS = [
  [/dailyGoal|medalRow/, 'objectif du jour construit par le jeu (m3Goal : nombres et libellés internes)'],
  [/portrait\(who\)|Scene3D\.portrait/, 'portrait généré par le jeu (SVG/data-URL interne), nom en textContent à côté'],
  [/tz tz-/, 'zones tactiles : action interne énumérée, coordonnées numériques bornées'],
  [/hbTro|tic\('trophy'\)/, 'pastille trophées : icône interne + compteur numérique'],
  [/standRows/, 'noms échappés dans le constructeur appelé (standRows : escH sur chaque nom)'],
  [/Tyres\.info/, 'gommes : énumération interne (nom, lettre, couleur du jeu)'],
  [/MGR_STRAT|SET_GROUPS|SPECIAL|DISCIPLINES|DISC\[|TRACK_ORDER|Modes\./, 'énumération interne du jeu, aucune donnée externe'],
  [/dv\.name|nd\.name|nd\.col/, 'division interne (nom et couleur du jeu)'],
  [/inf\.name|inf\.title|songQ/, 'radio générée par le jeu (station et titre internes)'],
  [/TEAMS\[/, 'nom d\'écurie : renommages nettoyés par Ecuries.clean (ni < > " ` { } & \\) et filtrés comme le chat'],
  [/TRACKS\[.*\]\.name/, 'nom de circuit : circuits créés nettoyés à la saisie/import et filtrés comme le chat en salon'],
  [/\.name/, 'nom interne ou nettoyé à l\'entrée (voir docs/XSS.md)']
];
const FILE_REASONS = { 'js/15e-modes.js': 'mode spécial interne (nom et objectif du jeu)', 'js/15zzze-trophees.js': 'pastille trophées : icône interne + compteur numérique' };
const reason = (s) => FILE_REASONS[s.f] && /\.name|ACH\.length/.test(s.line) ? FILE_REASONS[s.f] : (REASONS.find(([re]) => re.test(s.line)) || [null, 'relu à la main'])[1];
const cur = sinks().map((s) => ({ ...s, c: classify(s) }));
if (process.argv.includes('--write')) {
  const list = cur.map((s) => (s.c === 'relu' ? { f: s.f, h: s.h, c: s.c, r: reason(s) } : { f: s.f, h: s.h, c: s.c }));
  fs.writeFileSync(LIST, JSON.stringify(list, null, 1) + '\n');
  const byClass = {}, byFile = {};
  for (const s of cur) { byClass[s.c] = (byClass[s.c] || 0) + 1; (byFile[s.f] = byFile[s.f] || {})[s.c] = ((byFile[s.f] || {})[s.c] || 0) + 1; }
  let md = '# Audit anti-XSS — inventaire point par point (D54)\n\n' +
    'Généré par `node tools/audit-xss.js --write`. Le banc statique (`tools/harness/statique.js`, étape G) ' +
    'compare chaque puits HTML du jeu (`innerHTML`, `insertAdjacentHTML`, `outerHTML`) à la liste classée ' +
    '`tools/harness/xss-sinks.json` (empreinte du fichier + de la ligne) : tout puits nouveau, modifié ou ' +
    'disparu fait échouer le banc tant qu\'il n\'est pas relu et reclassé.\n\n' +
    'Classes : **vide** (effacement), **statique** (texte du jeu), **echappe** (`escH`/`esc` sur la ligne), ' +
    '**interne** (nombres, énumérations, HTML construit par le jeu), **relu** (nom/texte possiblement venu ' +
    'd\'ailleurs sans `escH` visible, relu à la main avec raison).\n\n' +
    'Défenses associées : CSP `script-src \'self\'` sans `unsafe-inline`/`unsafe-eval`, `object-src \'none\'` ; ' +
    'puits interdits (`eval`, `document.write`, `new Function`, gestionnaires en ligne) ; `escH`/`netChatSan`/' +
    '`netFilter` exercés sur charges d\'injection par le banc G ; pseudos, chat, noms de fantômes/défis/circuits/' +
    'écuries filtrés comme le chat à l\'entrée ; toast et `textContent` pour les messages. Le jeton de session ' +
    'reste en `localStorage` : c\'est pour cela que chaque puits est classé.\n\n' +
    '## Totaux\n\n| Classe | Puits |\n|---|---:|\n' +
    Object.entries(byClass).sort().map(([c, n]) => '| ' + c + ' | ' + n + ' |').join('\n') +
    '\n| **total** | **' + cur.length + '** |\n\n## Puits « relu » (à relire à chaque changement)\n\n| Fichier:ligne | Raison |\n|---|---|\n' +
    cur.filter((s) => s.c === 'relu').map((s) => '| `' + s.f + ':' + s.n + '` | ' + reason(s) + ' |').join('\n') +
    '\n\n## Par fichier\n\n| Fichier | vide | statique | echappe | interne | relu |\n|---|---:|---:|---:|---:|---:|\n' +
    Object.keys(byFile).sort().map((f) => '| `' + f + '` | ' + ['vide', 'statique', 'echappe', 'interne', 'relu'].map((c) => byFile[f][c] || 0).join(' | ') + ' |').join('\n') + '\n';
  fs.writeFileSync(path.join(ROOT, 'docs/XSS.md'), md);
  console.log('xss-sinks.json + docs/XSS.md : ' + cur.length + ' puits, ' + JSON.stringify(byClass));
} else {
  const known = JSON.parse(fs.readFileSync(LIST, 'utf8'));
  const bag = (l) => { const m = new Map(); for (const x of l) m.set(x.h, (m.get(x.h) || 0) + 1); return m; };
  const a = bag(cur), b = bag(known); let bad = 0;
  for (const s of cur) if (!b.get(s.h)) { console.log('NON CLASSÉ ' + s.f + ':' + s.n + ' [' + s.c + '] ' + s.line.slice(0, 160)); bad++; } else b.set(s.h, b.get(s.h) - 1);
  for (const [h, n] of b) if (n > 0) { console.log('PÉRIMÉ ' + h + ' ×' + n); bad += n; }
  console.log(bad ? bad + ' écart(s) — relire puis node tools/audit-xss.js --write' : cur.length + ' puits, tous classés');
  process.exit(bad ? 1 : 0);
}
