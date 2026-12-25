#!/usr/bin/env node
'use strict';
/* Génère js/00d-icones.js : les icônes du jeu, copiées depuis deux jeux d'icônes libres (rien n'est chargé depuis Internet en jeu).
   - Tabler Icons (MIT, https://tabler.io/icons) : icônes d'interface, au trait ;
   - game-icons.net (CC BY 3.0, https://game-icons.net, par Lorc, Delapouite et leurs contributeurs) : logos des catégories,
     emblème de carrière. La licence demande de créditer : c'est fait dans Réglages → Affichage → Crédits.
   Usage : npm i --prefix /tmp/ic @tabler/icons@3 @iconify-json/game-icons@1 ; node tools/icones.js /tmp/ic/node_modules */
const fs = require('fs');
const path = require('path');
const NM = process.argv[2];
if (!NM) { console.error('usage : node tools/icones.js <dossier node_modules>'); process.exit(1); }
const TABLER = ['settings', 'steering-wheel', 'users-group', 'car-garage', 'stopwatch', 'target-arrow', 'trophy', 'flag-3', 'helmet', 'calendar', 'mail', 'chart-bar',
  'file-certificate', 'tool', 'info-circle', 'flask', 'building-factory-2', 'engine', 'wind', 'shield-check', 'cloud-check', 'cloud-off', 'map-2', 'medal', 'news', 'microphone', 'device-mobile', 'door'];
const GAME = { kart: 'steering-wheel', late: 'car-wheel', stock: 'race-car', mod: 'spark-plug', truck: 'truck', retro: 'oil-can', sprint: 'speedometer', gt: 'gear-stick',
  endu: 'stopwatch', indy: 'checkered-flag', gp: 'f1-car', hyper: 'power-lightning', legends: 'laurels', midget: 'tire-tracks', smod: 'circle-sparks', rx: 'mountain-road',
  drift: 'skid-mark', fe: 'car-battery', derby: 'bulldozer', mower: 'farm-tractor', monster: 'jeep', freg: 'tyre', fesp: 'round-star', tour: 'city-car', heavy: 'mine-truck', dirt: 'dust-cloud', proto: 'stopwatch' };
const EXTRA = ['laurels', 'full-motorcycle-helmet'];
const tv = JSON.parse(fs.readFileSync(path.join(NM, '@tabler/icons/package.json'), 'utf8')).version;
const gj = JSON.parse(fs.readFileSync(path.join(NM, '@iconify-json/game-icons/icons.json'), 'utf8'));
const gv = JSON.parse(fs.readFileSync(path.join(NM, '@iconify-json/game-icons/package.json'), 'utf8')).version;
const ti = {};
for (const n of TABLER) {
  const s = fs.readFileSync(path.join(NM, '@tabler/icons/icons/outline', n + '.svg'), 'utf8');
  ti[n] = (s.match(/<(path|circle|rect|line|polyline|ellipse)\b[^>]*\/>/g) || []).filter((x) => !/stroke="none"/.test(x)).map((x) => x.replace(/\s+/g, ' ').replace(' />', '/>')).join('');
}
const gi = {};
for (const n of new Set(Object.values(GAME).concat(EXTRA))) { const b = gj.icons[n]; if (!b) throw new Error('icône absente : ' + n); gi[n] = b.body.replace(/ fill="currentColor"/g, ''); }
const out = `'use strict';
/* =====================================================================
   ICÔNES (fichier généré par tools/icones.js : ne pas modifier à la main)
   - Tabler Icons ${tv} (MIT, https://tabler.io/icons) : icônes d'interface, au trait (TI, tic()).
   - game-icons.net (CC BY 3.0, https://game-icons.net, Lorc, Delapouite et contributeurs ; paquet @iconify-json/game-icons ${gv}) :
     logos des catégories (catLogo()) et emblème de carrière (emblem()). Crédit affiché dans Réglages → Affichage → Crédits.
   ===================================================================== */
const TI = ${JSON.stringify(ti, null, 0).replace(/","/g, '",\n  "')};
const GIC = ${JSON.stringify(gi, null, 0).replace(/","/g, '",\n  "')};
const CAT_GI = ${JSON.stringify(GAME)};
/* icône d'interface (trait, couleur du texte) */
const tic = (n, cls) => '<svg class="ti' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (TI[n] || '') + '</svg>';
/* pictogramme plein (game-icons, 512 × 512) */
const gic = (n, cls) => '<svg class="gi' + (cls ? ' ' + cls : '') + '" viewBox="0 0 512 512" aria-hidden="true" fill="currentColor">' + (GIC[n] || '') + '</svg>';
/* logo d'une catégorie (ou d'une discipline) : pastille à sa couleur, pictogramme blanc */
function catLogo(id, cls) {
  const k = typeof CAT !== 'undefined' && CAT[id] ? CAT[id] : (typeof CATEGORIES !== 'undefined' ? CATEGORIES.find((c) => c.id === id) : null);
  const col = k && k.col ? k.col : '#5c7cfa';
  /* couleur claire (jaune, blanc…) : pictogramme sombre pour rester lisible */
  const m = /^#?([0-9a-f]{6})$/i.exec(String(col)), n = m ? parseInt(m[1], 16) : 0;
  const lum = m ? (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 : 0;
  return '<i class="clogo' + (cls ? ' ' + cls : '') + '" style="--cc:' + col + (lum > 0.66 ? ';--ci:#141a2e' : '') + '" aria-hidden="true">' + gic(CAT_GI[id] || 'checkered-flag') + '</i>';
}
/* emblème de carrière : écusson, bande à damier, lauriers, casque */
function emblem(cls) {
  return '<svg class="emb' + (cls ? ' ' + cls : '') + '" viewBox="0 0 200 224" aria-hidden="true"><defs><linearGradient id="embG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2a52"/><stop offset="1" stop-color="#0b1020"/></linearGradient>' +
    '<pattern id="embK" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#f1f4fa"/><rect width="6" height="6" fill="#0b1020"/><rect x="6" y="6" width="6" height="6" fill="#0b1020"/></pattern></defs>' +
    '<path d="M100 6 186 32v78c0 52-38 88-86 108C52 198 14 162 14 110V32Z" fill="url(#embG)" stroke="var(--y,#ffd23f)" stroke-width="7"/>' +
    '<path d="M100 20 172 42v68c0 44-31 74-72 92-41-18-72-48-72-92V42Z" fill="none" stroke="var(--y,#ffd23f)" stroke-opacity=".35" stroke-width="2"/>' +
    '<rect x="44" y="44" width="112" height="18" fill="url(#embK)" opacity=".95"/>' +
    '<g transform="translate(42 70) scale(.226)" fill="var(--y,#ffd23f)">' + GIC.laurels + '</g>' +
    '<g transform="translate(70 94) scale(.118)" fill="#f1f4fa">' + GIC['full-motorcycle-helmet'] + '</g></svg>';
}
`;
fs.writeFileSync(path.join(__dirname, '..', 'js', '00d-icones.js'), out);
console.log('js/00d-icones.js : ' + Object.keys(ti).length + ' icônes Tabler, ' + Object.keys(gi).length + ' game-icons, ' + Math.round(out.length / 1024) + ' Ko');
