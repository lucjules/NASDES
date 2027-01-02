#!/usr/bin/env node
'use strict';
/* Banc statique (audit 8, lot I) : tout ce qui peut empêcher le jeu de s'ouvrir, vérifié sans navigateur, en une seconde.
   Le jeu est fait d'environ 150 scripts classiques qui partagent une seule portée : une erreur de fusion suffit à tout arrêter.
   A. chaque fichier js se lit sans erreur de syntaxe, sans marque de fusion oubliée (<<<<<<<, =======, >>>>>>>) ;
   B. aucun nom global déclaré deux fois (const, let ou class dans deux scripts : le navigateur refuse alors le second en entier) ;
   C. index.html : chaque script, style, image et manifeste existe ; chaque js/*.js est chargé, une seule fois ; id uniques ;
   D. sw.js : chaque script et style chargé par la page est dans la liste mise en cache, chaque fichier de la liste existe ;
   E. manifestes et fixtures : JSON lisible ;
   F. pas de code avalé par un commentaire de fin de ligne ;
   G. anti-XSS : pas de puits dangereux (eval, document.write, outerHTML, gestionnaires en ligne), CSP stricte,
      chaque puits HTML est classé point par point (D54, docs/XSS.md), et les fonctions d'échappement/filtrage sont exercées sur des charges d'injection ;
   H. confiance/publication : licence, crédits et vie privée présents, aucune promesse fausse dans la vitrine,
      et le banc de déterminisme échoue vraiment quand les courses diffèrent.
   Usage : node tools/harness/statique.js [--root=dossier]     Code de sortie 1 au premier défaut (tous sont listés). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const ROOT = path.resolve(arg('root', process.env.OVALIA_ROOT || path.join(__dirname, '..', '..')));
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), has = (f) => fs.existsSync(path.join(ROOT, f));
let bad = 0; const ko = (t) => { bad++; console.log('ÉCHEC  ' + t); }, ok = (t) => console.log('OK     ' + t);
const step = (name, fn) => { const n = bad; const r = fn(); if (bad === n) ok(name + (r ? ' : ' + r : '')); };

const html = read('index.html');
const scripts = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1].split('?')[0]);
/* chargés à la demande (js/00a-paquets.js), pas par la page : mêmes contrôles */
const paquets = has('js/00a-paquets.js') ? [.../const LISTE = \{([\s\S]*?)\n  \};/.exec(read('js/00a-paquets.js'))[1].matchAll(/'(\d\d[\w-]*)'/g)].map((m) => 'js/' + m[1] + '.js') : [];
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
  let list = scripts.concat(paquets).filter((s) => s.startsWith('js/') && has(s)).map((f) => ({ f, t: read(f) }));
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
  for (const f of paquets) if (!has(f)) ko('C. paquet absent : ' + f);
  for (const u of refs) if (!has(u)) ko('C. index.html appelle un fichier absent : ' + u);
  for (const f of jsDir) { const k = scripts.concat(paquets).filter((s) => s === f).length; if (k !== 1) ko('C. ' + f + (k ? ' chargé ' + k + ' fois' : ' n\'est chargé ni par index.html ni par js/00a-paquets.js')); }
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
  const CODE = [/\s[\w.]+\[[^\]]+\] = .*;/, /\sif \([^)]*\) [\w.]+\(.*;/, /\b\w+\.\w[\w.]*\([^)]*\);/, /\s(?:const|let) \w+ = .*;/, /\s[\w.]+ [-+]?= [^=].*;\s*[})]?$/, /\bthis\.\w+ = [^;]+;/, /(?:\b\w+: -?[\d.]+, ){4}/, /\b[a-zA-Z_]\w*: [^«»]*(?:&&|\|\||===)[^«»]*, \w+: /];          // les trois derniers : réservoir et 36 réglages par défaut perdus le 1er janvier 2027 (jeu muet pour un nouveau joueur), qualifications en ligne perdues le même jour
  for (const f of jsDir) read(f).split('\n').forEach((l, i) => {
    const m = /(?:^|[;{}),]\s*)\/\/ (.*)$/.exec(l); if (!m || /^\s*\/\//.test(l)) return;
    if (CODE.some((re) => re.test(m[1]))) ko('F. ' + f + ':' + (i + 1) + ' : // ' + m[1].slice(-120));
  });
  /* chaque réglage borné (OPT_MAX) a une valeur de départ (optDefaults) : sans elle, il vaut « undefined » chez un nouveau joueur */
  const nu = read('js/12-save.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;,{})])\/\/.*$/gm, '$1'), bloc = (re) => (re.exec(nu) || ['', ''])[1];
  const bornes = bloc(/const OPT_MAX = \{([\s\S]*?)\};/), depart = bloc(/const optDefaults = \(\) => \(\{([\s\S]*?)\}\);/);
  if (!bornes || !depart) return ko('F. OPT_MAX ou optDefaults introuvable dans js/12-save.js');
  for (const m of bornes.matchAll(/(\w+): /g)) if (!new RegExp('\\b' + m[1] + ': ').test(depart)) ko('F. réglage sans valeur de départ : ' + m[1]);
});

/* G : le jeton de session vit dans localStorage et l'interface est construite en innerHTML avec des données
   d'autres joueurs (pseudos, chat, noms) : un seul oubli d'échappement peut voler le compte. Ce banc ne prouve
   pas que chaque innerHTML est sûr ; il verrouille les puits interdits, la CSP, et le comportement réel des
   fonctions qui protègent les entrées les plus exposées (chat, pseudos). */
step('G. anti-XSS', () => {
  for (const f of jsDir) {
    const t = read(f);
    /* outerHTML : deux usages connus, avec du HTML interne généré (titre échappé, blason) ; tout nouvel usage doit être relu */
    const outerOk = ['js/15zzt-classements.js', 'js/15zzzd-ecurie.js'].includes(f);
    for (const [re, nom] of [[/\beval\s*\(/, 'eval'], [/document\.write\s*\(/, 'document.write'], [/new Function\s*\(/, 'new Function'], [/on(click|error|load|mouseover)\s*=\s*\\?["']/, 'gestionnaire en ligne']])
      if (re.test(t)) ko('G. ' + nom + ' dans ' + f + ' (puits XSS interdit, le jeton de session est en localStorage)');
    if (!outerOk && /\.outerHTML\s*=/.test(t)) ko('G. outerHTML nouveau dans ' + f + ' : à relire (données externes échappées ?) puis à ajouter à la liste blanche du banc');
  }
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(html);
  if (!csp) ko('G. CSP absente de index.html');
  else {
    if (!/script-src 'self'/.test(csp[1])) ko("G. CSP : script-src doit rester 'self'");
    if (/script-src[^;]*(unsafe-inline|unsafe-eval)/.test(csp[1])) ko('G. CSP : unsafe-inline/unsafe-eval interdit dans script-src');
    if (!/object-src 'none'/.test(csp[1])) ko("G. CSP : object-src 'none' attendu");
    for (const d of ["default-src 'self'", "frame-src 'none'", "script-src-attr 'none'", "base-uri 'none'", "form-action 'none'", 'connect-src '])
      if (!csp[1].includes(d)) ko('G. CSP : directive ' + d + ' absente (durcissement N-D10, ne pas rouvrir sans relecture)');
    if (/connect-src[^;]*\*/.test(csp[1])) ko('G. CSP : connect-src ne doit pas contenir de joker');
  }
  /* les fonctions réelles du jeu, extraites et exercées */
  const menus = read('js/15h-menus.js'), chat = read('js/15zzx-menus.js');
  const grab = (src, from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); return i >= 0 && j > i ? src.slice(i, j) : ''; };
  const code = grab(menus, 'const escH', '\n') + '\n' + grab(chat, 'const netChatSan', '\n') + '\n' + grab(chat, 'const NET_BAD', 'const netPingTxt');
  const ctx = { localStorage: { getItem: () => null, setItem: () => {} } };
  try {
    vm.runInNewContext(code + '\nthis.__f = { escH, netChatSan, netFilter };', ctx);
    const { escH, netChatSan, netFilter } = ctx.__f;
    const payloads = ['<script>alert(1)</script>', '"><img src=x onerror=alert(1)>', "';alert(1);//", '<svg onload=alert(1)>'];
    for (const x of payloads) if (/[<>"']/.test(escH(x))) ko('G. escH laisse passer ' + x);
    if (/[\u0000-\u001f\u202a-\u202e]/.test(netChatSan('a\u0000b\u202ec'))) ko('G. netChatSan laisse passer un caractère de contrôle/bidi');
    for (const [x, doit] of [['salut les copains', 'salut'], ['espèce de connard', '***'], ['c0nn4rd', '***'], ['écris à moi@exemple.fr', '***'], ['appelle le 06 12 34 56 78', '***'], ['content de te voir', 'content'], ['concombre frais', 'concombre'],
      /* contournements de l'audit D : lettres espacées, domaines nus, adresse postale */
      ['c o n n a r d', '***'], ['p u t e', '***'], ['va sur exemple.fr', '***'], ['discord.gg/abc', '***'], ['j\'habite 12 rue des Lilas', '***'], ['on se voit à 12 h rue barrée', 'barrée']])
      if (!netFilter(x).includes(doit)) ko('G. netFilter(' + JSON.stringify(x) + ') = ' + JSON.stringify(netFilter(x)) + ', attendu contenant ' + doit);
  } catch (e) { ko('G. extraction des fonctions du chat impossible : ' + e.message); }
  if (!/escH\(m\.n\)/.test(chat) || !/escH\(m\.q \? netQuickTxt\(m\.q\) : m\.x\)/.test(chat)) ko('G. la discussion du salon doit afficher pseudo et texte échappés (escH)');
  /* D54 : chaque puits HTML est classé point par point (tools/audit-xss.js, docs/XSS.md) ;
     un puits nouveau/modifié/disparu sans relecture fait échouer le banc */
  const crypto = require('crypto');
  let classified = [];
  try { classified = JSON.parse(read('tools/harness/xss-sinks.json')); } catch (e) { ko('G. liste des puits XSS illisible : ' + e.message); }
  const bag = new Map(); for (const x of classified) bag.set(x.h, (bag.get(x.h) || 0) + 1);
  let sinks = 0; const byClass = {};
  for (const x of classified) byClass[x.c] = (byClass[x.c] || 0) + 1;
  for (const f of jsDir) read(f).split('\n').forEach((l, i) => {
    if (!/\.innerHTML\s*[+]?=|insertAdjacentHTML|\.outerHTML\s*=/.test(l)) return;
    sinks++;
    const h = crypto.createHash('sha1').update(f + '\n' + l.trim()).digest('hex').slice(0, 12);
    if (!bag.get(h)) ko('G. puits HTML non classé ' + f + ':' + (i + 1) + ' : relire puis node tools/audit-xss.js --write');
    else bag.set(h, bag.get(h) - 1);
  });
  for (const [h, n] of bag) if (n > 0) ko('G. puits XSS classé mais disparu (' + h + ') : régénérer la liste après relecture');
  /* noms reçus d'ailleurs filtrés comme le chat (D50) : fantôme/défi via ghName, écurie via cleanF */
  const modes3 = read('js/15w-modes3.js'), ecuries = read('js/13l-ecuries.js');
  const code2 = grab(menus, 'const escH', '\n') + '\n' + grab(chat, 'const netChatSan', '\n') + '\n' + grab(chat, 'const NET_BAD', 'const netPingTxt')
    + '\n' + grab(modes3, 'const m3s', '\n') + '\n' + grab(modes3, 'const ghName', '\n')
    + '\n' + grab(ecuries, 'const clean =', '\n') + '\n' + grab(ecuries, 'const cleanF', '\n');
  try {
    const ctx2 = { localStorage: { getItem: () => null, setItem: () => {} } };
    vm.runInNewContext(code2 + '\nthis.__g = { ghName, cleanF };', ctx2);
    for (const x of ['connard', 'c o n n a r d', 'moi@exemple.fr', '06 12 34 56 78', '<img src=x onerror=alert(1)>'])
      if (!ctx2.__g.ghName(x).includes('***') && /[<]/.test(ctx2.__g.ghName(x))) ko('G. ghName laisse passer ' + x + ' → ' + ctx2.__g.ghName(x));
    if (ctx2.__g.ghName('Pilote sympa') !== 'Pilote sympa') ko('G. ghName abîme un nom propre');
    if (!ctx2.__g.cleanF('Écurie connard', 24).includes('***')) ko('G. cleanF (écuries) ne filtre pas');
  } catch (e) { ko('G. extraction ghName/cleanF impossible : ' + e.message); }
  return 'puits interdits absents, CSP stricte, ' + sinks + ' puits HTML classés (' + Object.entries(byClass).map(([c, n]) => c + ' ' + n).join(', ') + '), échappement et filtres exercés';
});

/* H : les promesses de la vitrine (README, publication, manifestes, page) ne doivent pas contredire le jeu réel */
step('H. confiance', () => {
  for (const f of ['LICENSE', 'CREDITS.md', 'docs/VIE-PRIVEE.md']) if (!has(f)) ko('H. fichier de confiance absent : ' + f);
  const vitrine = ['README.md', 'docs/PUBLIER.md', 'manifest.webmanifest', 'manifest.en.webmanifest', 'index.html'];
  for (const f of vitrine) {
    const t = read(f);
    for (const re of [/aucune donnée (n'est )?collectée/i, /ne collecte aucune donnée/i, /aucun serveur/i, /no data (is )?collected/i, /collects no data/i])
      if (re.test(t)) ko('H. promesse fausse dans ' + f + ' : ' + re.source + ' (le jeu a des comptes, une présence et des courses en ligne)');
  }
  if (!/process\.exit\(allErr\.length \|\| diff \? 1 : 0\)/.test(read('tools/harness/determinism.js')))
    ko('H. determinism.js doit sortir en échec quand les courses diffèrent');
  /* garde-fous volet D : les correctifs ne doivent pas régresser en silence */
  if (!/ETAT:DEBUT/.test(read('README.md')) || !has('docs/ETAT.md') || !has('docs/XSS.md')) ko('H. bloc état généré du README, docs/ETAT.md ou docs/XSS.md absent (node tools/inventaire.js --write)');
  if (!/property="og:image"/.test(html)) ko('H. og:image absent de index.html');
  if (/salons? privés?/.test(read('README.md'))) ko('H. README dit encore « salon privé » (qui a le code peut entrer)');
  if (/De 6 à 72 caractères/.test(read('js/15zzw-comptes.js'))) ko('H. indice mot de passe de récupération revenu à 6 caractères');
  if (/id="m2Keep" checked/.test(read('js/15zzw-comptes.js'))) ko('H. envoi automatique de la sauvegarde recoché par défaut (opt-in)');
  if (!/restoreAvantImport/.test(read('js/12-save.js')) || !/restoreimp/.test(read('js/15h-menus.js'))) ko('H. restauration de la copie d\'avant import débranchée');
  for (const f of ['docs/PROMPT_REFONTE.md', 'docs/ANALYSE_OUTILLEE.md', 'docs/AUDIT.md', 'docs/AUDIT_3.md', 'docs/AUDIT_4.md', 'docs/AUDIT_5.md', 'docs/AUDIT_6.md', 'docs/AUDIT_7.md', 'docs/AUDIT_8.md', 'docs/AUDIT_JOUEUR.md', 'docs/AUDIT_JOUEUR_2.md', 'docs/CORRECTIONS_6.md', 'docs/PLAN_REFONTE.md', 'docs/SUITE-VOLANT-REPLAYS.md'])
    if (!/bannière ajoutée/.test(read(f))) ko('H. ' + f + ' sans bannière de document historique (docs/HISTORIQUE.md)');
  if (!has('docs/HISTORIQUE.md')) ko('H. docs/HISTORIQUE.md absent (index des documents datés)');
  /* manifestes : captures wide + narrow déclarées, fichiers présents, taille PNG = taille déclarée (N-D9) */
  for (const mf of ['manifest.webmanifest', 'manifest.en.webmanifest']) {
    const man = JSON.parse(read(mf)), shots = man.screenshots || [];
    for (const form of ['wide', 'narrow']) if (!shots.some((x) => x.form_factor === form)) ko('H. ' + mf + ' sans capture ' + form);
    for (const x of shots) {
      if (!has(x.src)) { ko('H. capture absente : ' + x.src); continue; }
      const b = fs.readFileSync(path.join(ROOT, x.src));
      if (b.length > 24 && b.toString('ascii', 1, 4) === 'PNG') { const dim = b.readUInt32BE(16) + 'x' + b.readUInt32BE(20); if (dim !== x.sizes) ko('H. capture ' + x.src + ' : ' + dim + ' réel, ' + x.sizes + ' déclaré'); }
    }
  }
  return 'licence, crédits, vie privée présents ; vitrine sans promesse fausse';
});

step('I. i18n', () => {
  const unesc = (s) => s.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  const T = new Set(), EN = new Set(), allow = new Set(['OK', '{n} min', '{t} · P{n}', '{w} V']);
  for (const f of scripts.concat(paquets).filter((s) => s.startsWith('js/') && has(s))) {
    const t = read(f);
    for (const m of t.matchAll(/\bT\('((?:\\.|[^'\\])*)'/g)) T.add(unesc(m[1]));
    for (const m of t.matchAll(/\bT\("((?:\\.|[^"\\])*)"/g)) T.add(unesc(m[1]));
    for (const m of t.matchAll(/'((?:\\.|[^'\\])*)'\s*:\s*'/g)) EN.add(unesc(m[1]));
    for (const m of t.matchAll(/"((?:\\.|[^"\\])*)"\s*:\s*"/g)) EN.add(unesc(m[1]));
  }
  for (const k of T) if (!EN.has(k) && !allow.has(k)) ko('I. clé T() sans traduction EN : ' + k);
  return T.size + ' clés T(), aucune fuite hors liste neutre';
});

console.log(bad ? bad + ' défaut(s)' : 'Tout est bon');
process.exit(bad ? 1 : 0);
