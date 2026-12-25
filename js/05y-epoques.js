'use strict';
/* =====================================================================
   05y. ÉPOQUES : la génération de voiture avec laquelle toute la grille court (docs/EPOQUES.md)
   - Une seule liste pour tout le jeu : conduite, carrosseries, sons, week-end, écran de course et carrière la lisent ici.
   - L'identifiant (« gp22 ») est définitif : il part dans les sauvegardes et sur le réseau. On peut ajouter une époque, jamais en
     renommer ni en retirer une. L'ordre de la liste est celui de l'histoire, il n'est enregistré nulle part.
   - Epoques.now(cat) : l'époque de la voiture à l'écran (course ou menu). null pour une catégorie sans époques.
   ===================================================================== */
/* fiche : mêmes unités que REAL (05m-reel.js) : v km/h · acc [km/h, s] · brk [km/h, m] · g à 100 km/h · m avec pilote (kg) · ch ·
   L, l, wb : longueur, largeur, empattement (m). Ordres de grandeur arrondis de monoplaces de ces années-là.
   engine : cyl (cylindres), turbo, elec (part électrique de la puissance), rev (régime maximal, tr/min)
   rules, ce qui existe à l'époque :
     drs       aileron mobile à moins d'une seconde · active : ailerons actifs avant et arrière, ouverts par tous en ligne droite
     ers       batterie : 0 aucune, 'kers' petit boost par tour, 'hyb' déploiement et récupération, 'half' moitié électrique
     refuel    ravitaillement en course · comps : gommes sèches au choix · twoComp : deux gommes obligatoires
     gears     rapports · shift : 'h' levier et embrayage, 'pal' palettes · tc : antipatinage
     radio, limiter, sc, vsc : radio, limiteur des stands, voiture de sécurité, voiture de sécurité virtuelle
     qualy     'time' meilleur tour d'une séance, 'solo' un tour chacun seul en piste, 'ko' Q1 Q2 Q3 · sprint : week-ends sprint possibles
     limits    limites de piste surveillées · pen : 'stop' arrêt-pénalité, 'sec' secondes ajoutées, '' rien de tout cela
     pts       points des premiers · halo : arceau de protection */
const EPOQUES = {
  gp: [
    { id: 'gp60', name: 'Années 60', tag: 'Sans ailerons', desc: 'Pas d\'ailerons et des pneus étroits : elle glisse tout le temps, et c\'est au volant qu\'on la tient.',
      sheet: { v: 285, acc: [100, 4.2], brk: [100, 42], g: 1.15, m: 590, ch: 410, L: 4.05, l: 1.75, wb: 2.42 }, engine: { cyl: 8, turbo: false, elec: 0, rev: 9500 },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 1, twoComp: false, gears: 5, shift: 'h', tc: false, radio: false, limiter: false, sc: false, vsc: false, qualy: 'time', sprint: false, limits: false, pen: '', pts: [9, 6, 4, 3, 2, 1], halo: false } },
    { id: 'gp70', name: 'Fin des années 70', tag: 'Premier effet de sol', desc: 'Le fond aspire la voiture vers le sol et les pneus arrière sont énormes. Boîte à levier.',
      sheet: { v: 300, acc: [100, 3.6], brk: [100, 32], g: 1.6, m: 655, ch: 480, L: 4.45, l: 2.14, wb: 2.75 }, engine: { cyl: 8, turbo: false, elec: 0, rev: 11000 },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 2, twoComp: false, gears: 5, shift: 'h', tc: false, radio: false, limiter: false, sc: false, vsc: false, qualy: 'time', sprint: false, limits: false, pen: '', pts: [9, 6, 4, 3, 2, 1], halo: false } },
    { id: 'gp80', name: 'Années 80, turbo', tag: 'Turbo', desc: 'Très légère, avec une puissance énorme qui arrive d\'un coup : il faut accélérer avant d\'en avoir besoin.',
      sheet: { v: 335, acc: [100, 3.2], brk: [100, 29], g: 1.7, m: 615, ch: 900, L: 4.45, l: 2.14, wb: 2.8 }, engine: { cyl: 6, turbo: true, elec: 0, rev: 12000 },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 3, twoComp: false, gears: 6, shift: 'h', tc: false, radio: true, limiter: false, sc: false, vsc: false, qualy: 'time', sprint: false, limits: false, pen: 'stop', pts: [9, 6, 4, 3, 2, 1], halo: false } },
    { id: 'gp00', name: 'Début des années 2000, V10', tag: 'V10', desc: 'Moteur hurlant, pneus rainurés et ravitaillement : de courts relais, toujours à fond.',
      sheet: { v: 350, acc: [100, 2.7], brk: [100, 21], g: 2.0, m: 605, ch: 900, L: 4.55, l: 1.8, wb: 3.08 }, engine: { cyl: 10, turbo: false, elec: 0, rev: 19000 },
      rules: { drs: false, active: false, ers: 0, refuel: true, comps: 2, twoComp: false, gears: 7, shift: 'pal', tc: true, radio: true, limiter: true, sc: true, vsc: false, qualy: 'solo', sprint: false, limits: false, pen: 'stop', pts: [10, 8, 6, 5, 4, 3, 2, 1], halo: false } },
    { id: 'gp10', name: 'Début des années 2010, V8', tag: 'V8', desc: 'Pneus lisses, un petit boost électrique à chaque tour et le premier aileron mobile.',
      sheet: { v: 325, acc: [100, 2.7], brk: [100, 21], g: 2.1, m: 645, ch: 750, L: 5.0, l: 1.8, wb: 3.25 }, engine: { cyl: 8, turbo: false, elec: 0.1, rev: 18000 },
      rules: { drs: true, active: false, ers: 'kers', refuel: false, comps: 3, twoComp: true, gears: 7, shift: 'pal', tc: false, radio: true, limiter: true, sc: true, vsc: false, qualy: 'ko', sprint: false, limits: true, pen: 'stop', pts: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], halo: false } },
    { id: 'gp18', name: 'Fin des années 2010, hybride', tag: 'Hybride', desc: 'Large et longue, avec énormément d\'appui : la plus rapide en virage. Une batterie à gérer.',
      sheet: { v: 345, acc: [100, 2.6], brk: [100, 19], g: 2.3, m: 745, ch: 1000, L: 5.55, l: 2.0, wb: 3.65 }, engine: { cyl: 6, turbo: true, elec: 0.16, rev: 12500 },
      rules: { drs: true, active: false, ers: 'hyb', refuel: false, comps: 3, twoComp: true, gears: 8, shift: 'pal', tc: false, radio: true, limiter: true, sc: true, vsc: true, qualy: 'ko', sprint: false, limits: true, pen: 'sec', pts: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], halo: true } },
    { id: 'gp22', name: '2022 à 2025, effet de sol', tag: 'Effet de sol', desc: 'Grosses roues et appui sous la voiture : on suit de plus près. Lourde dans les virages lents.',
      sheet: { v: 345, acc: [100, 2.6], brk: [100, 20], g: 2.2, m: 850, ch: 1000, L: 5.6, l: 2.0, wb: 3.6 }, engine: { cyl: 6, turbo: true, elec: 0.16, rev: 12500 },
      rules: { drs: true, active: false, ers: 'hyb', refuel: false, comps: 3, twoComp: true, gears: 8, shift: 'pal', tc: false, radio: true, limiter: true, sc: true, vsc: true, qualy: 'ko', sprint: true, limits: true, pen: 'sec', pts: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], halo: true } },
    { id: 'gp26', name: '2026', tag: 'Ailerons actifs', desc: 'Plus petite, à moitié électrique, avec des ailerons qui bougent devant et derrière.',
      sheet: { v: 350, acc: [100, 2.5], brk: [100, 21], g: 2.05, m: 800, ch: 1000, L: 5.3, l: 1.9, wb: 3.4 }, engine: { cyl: 6, turbo: true, elec: 0.48, rev: 12500 },
      rules: { drs: false, active: true, ers: 'half', refuel: false, comps: 3, twoComp: true, gears: 8, shift: 'pal', tc: false, radio: true, limiter: true, sc: true, vsc: true, qualy: 'ko', sprint: true, limits: true, pen: 'sec', pts: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], halo: true } }
  ]
};
const Epoques = (() => {
  const DEF = { gp: 'gp22' }, cur = {};          // l'époque par défaut est celle de la voiture d'avant les époques : rien ne change sans choix
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const list = (cat) => (own(EPOQUES, cat) ? EPOQUES[cat] : []), has = (cat) => list(cat).length > 1;
  /* l'époque id de la catégorie ; un identifiant absent ou inconnu (vieille sauvegarde, version plus récente) rend l'époque par défaut */
  const get = (cat, id) => list(cat).find((e) => e.id === id) || list(cat).find((e) => e.id === DEF[cat]) || null;
  const clean = (cat, id) => { const e = get(cat, id); return e ? e.id : ''; };
  return { list, has, get, clean, def: (cat) => get(cat), now: (cat) => get(cat, cur[cat]), set(cat, id) { if (list(cat).length) cur[cat] = clean(cat, id); return get(cat, cur[cat]); } };
})();
