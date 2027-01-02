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
     'seq' : levier séquentiel · comps 0 : les gommes de la catégorie
     engine.line : cylindres en ligne, et non en V
     pts       points des premiers · halo : arceau de protection
   drive, la conduite (null : la voiture d'avant les époques, inchangée) :
     aero, stab, wear, draft comme pour une discipline (05c-bodies.js) · dirty : perte d'appui dans l'air sale (× celle de gp22)
     pwr       part de l'adhérence arrière que la puissance prend en sortie de virage : trop de gaz, l'arrière part
     lag       part de la puissance qui attend le turbo · ersK : force de la batterie · loose : dérive laissée par l'aide de stabilité moyenne (× la normale) · flat : pas d'ailerons, donc pas de réglage d'appui
     pushV, pushA  vitesse de pointe et poussée quand le bouton de puissance est tenu
   push, ce bouton : lab son nom · race : réserve pour la course (part de sa durée) · lap : secondes rendues à chaque tour ·
     gap : secondes données à qui passe la détection à moins d'une seconde · from : premier tour permis
   nostop : on finissait la course sur un seul train de pneus */
const EPOQUES = {
  gp: [
    { id: 'gp60', name: 'Années 60', tag: 'Sans ailerons', desc: 'Pas d\'ailerons et des pneus étroits : elle glisse tout le temps, et c\'est au volant qu\'on la tient.',
      sheet: { v: 285, acc: [100, 4.2], brk: [100, 42], g: 1.15, m: 590, ch: 410, L: 4.05, l: 1.75, wb: 2.42 }, engine: { cyl: 8, turbo: false, elec: 0, rev: 9500 },
      lapK: 1.41, drive: { aero: 0, dirty: 0, draft: 0.85, wear: 0.7, stab: [6, 14, 1.02], pwr: 0.22, loose: 3.2, flat: true }, nostop: true,
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 1, twoComp: false, gears: 5, shift: 'h', tc: false, radio: false, limiter: false, sc: false, vsc: false, qualy: 'time', sprint: false, limits: false, pen: '', pts: [9, 6, 4, 3, 2, 1], halo: false } },
    { id: 'gp70', name: 'Fin des années 70', tag: 'Premier effet de sol', desc: 'Le fond aspire la voiture vers le sol et les pneus arrière sont énormes. Boîte à levier.',
      sheet: { v: 300, acc: [100, 3.6], brk: [100, 32], g: 1.6, m: 655, ch: 480, L: 4.45, l: 2.14, wb: 2.75 }, engine: { cyl: 8, turbo: false, elec: 0, rev: 11000 },
      lapK: 1.225, drive: { aero: 0.26, dirty: 0.7, draft: 0.75, wear: 0.8, stab: [3, 8, 0.99], pwr: 0.14, loose: 1.6 }, nostop: true,
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 2, twoComp: false, gears: 5, shift: 'h', tc: false, radio: false, limiter: false, sc: false, vsc: false, qualy: 'time', sprint: false, limits: false, pen: '', pts: [9, 6, 4, 3, 2, 1], halo: false } },
    { id: 'gp80', name: 'Années 80', tag: 'Turbo', desc: 'Très légère, avec une puissance énorme qui arrive d\'un coup : il faut accélérer avant d\'en avoir besoin.',
      sheet: { v: 335, acc: [100, 3.2], brk: [100, 29], g: 1.7, m: 615, ch: 900, L: 4.45, l: 2.14, wb: 2.8 }, engine: { cyl: 6, turbo: true, elec: 0, rev: 12000 },
      lapK: 1.17, drive: { aero: 0.32, dirty: 1, draft: 0.75, wear: 1.1, stab: [2.5, 7, 0.98], pwr: 0.26, loose: 1.4, lag: 0.6, pushV: 1.04, pushA: 1.16 }, push: { lab: 'TURBO', race: 0.1 },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 3, twoComp: false, gears: 6, shift: 'h', tc: false, radio: true, limiter: false, sc: false, vsc: false, qualy: 'time', sprint: false, limits: false, pen: 'stop', pts: [9, 6, 4, 3, 2, 1], halo: false } },
    { id: 'gp00', name: 'Début des années 2000', tag: 'V10', desc: 'Moteur hurlant, pneus rainurés et ravitaillement : de courts relais, toujours à fond.',
      sheet: { v: 350, acc: [100, 2.7], brk: [100, 21], g: 2.0, m: 605, ch: 900, L: 4.55, l: 1.8, wb: 3.08 }, engine: { cyl: 10, turbo: false, elec: 0, rev: 19000 },
      lapK: 1.04, drive: { aero: 0.5, dirty: 2, draft: 0.5, wear: 1.1, stab: [1.5, 4, 0.94], pwr: 0 },
      rules: { drs: false, active: false, ers: 0, refuel: true, comps: 2, twoComp: false, gears: 7, shift: 'pal', tc: true, radio: true, limiter: true, sc: true, vsc: false, qualy: 'solo', sprint: false, limits: false, pen: 'stop', pts: [10, 8, 6, 5, 4, 3, 2, 1], halo: false } },
    { id: 'gp10', name: 'Début des années 2010', tag: 'V8', desc: 'Pneus lisses, un petit boost électrique à chaque tour et le premier aileron mobile.',
      sheet: { v: 325, acc: [100, 2.7], brk: [100, 21], g: 2.1, m: 645, ch: 750, L: 5.0, l: 1.8, wb: 3.25 }, engine: { cyl: 8, turbo: false, elec: 0.1, rev: 18000 },
      lapK: 1.04, drive: { aero: 0.48, dirty: 1.9, draft: 0.55, wear: 1.25, stab: [1.5, 4, 0.95], pwr: 0.08, pushV: 1.025, pushA: 1.08 }, push: { lab: 'KERS', lap: 6.7, from: 1 },
      rules: { drs: true, active: false, ers: 'kers', refuel: false, comps: 3, twoComp: true, gears: 7, shift: 'pal', tc: false, radio: true, limiter: true, sc: true, vsc: false, qualy: 'ko', sprint: false, limits: true, pen: 'stop', pts: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], halo: false } },
    { id: 'gp18', name: 'Fin des années 2010', tag: 'Hybride', desc: 'Large et longue, avec énormément d\'appui : la plus rapide en virage. Une batterie à gérer.',
      sheet: { v: 345, acc: [100, 2.6], brk: [100, 19], g: 2.3, m: 745, ch: 1000, L: 5.55, l: 2.0, wb: 3.65 }, engine: { cyl: 6, turbo: true, elec: 0.16, rev: 12500 },
      lapK: 0.997, drive: { aero: 0.6, dirty: 2.4, draft: 0.65, wear: 1.2, stab: [1.5, 4, 0.95], pwr: 0 },
      rules: { drs: true, active: false, ers: 'hyb', refuel: false, comps: 3, twoComp: true, gears: 8, shift: 'pal', tc: false, radio: true, limiter: true, sc: true, vsc: true, qualy: 'ko', sprint: false, limits: true, pen: 'sec', pts: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], halo: true } },
    { id: 'gp22', name: '2022 à 2025', tag: 'Effet de sol', desc: 'Grosses roues et appui sous la voiture : on suit de plus près. Lourde dans les virages lents.',
      sheet: { v: 345, acc: [100, 2.6], brk: [100, 20], g: 2.2, m: 850, ch: 1000, L: 5.6, l: 2.0, wb: 3.6 }, engine: { cyl: 6, turbo: true, elec: 0.16, rev: 12500 },
      drive: null,
      rules: { drs: true, active: false, ers: 'hyb', refuel: false, comps: 3, twoComp: true, gears: 8, shift: 'pal', tc: false, radio: true, limiter: true, sc: true, vsc: true, qualy: 'ko', sprint: true, limits: true, pen: 'sec', pts: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], halo: true } },
    { id: 'gp26', name: '2026', tag: 'Ailerons actifs', desc: 'Plus petite, à moitié électrique, avec des ailerons qui bougent devant et derrière.',
      sheet: { v: 350, acc: [100, 2.5], brk: [100, 21], g: 2.05, m: 800, ch: 1000, L: 5.3, l: 1.9, wb: 3.4 }, engine: { cyl: 6, turbo: true, elec: 0.48, rev: 12500 },
      lapK: 1.01, drive: { aero: 0.4, dirty: 0.9, draft: 0.5, wear: 1.15, stab: [1.6, 4.5, 0.95], pwr: 0.06, ersK: 2, pushV: 1.04, pushA: 1.12 }, push: { lab: 'DÉPASS.', gap: 7 },
      rules: { drs: false, active: true, ers: 'half', refuel: false, comps: 3, twoComp: true, gears: 8, shift: 'pal', tc: false, radio: true, limiter: true, sc: true, vsc: true, qualy: 'ko', sprint: true, limits: true, pen: 'sec', pts: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], halo: true } }
  ],
  stock: [
    { id: 'sk70', name: 'Vers 1970', tag: 'Aileron géant', desc: 'Lourde et brutale : le grand aileron la tient droite à fond, mais les virages et les freinages se préparent de loin.',
      sheet: { v: 315, acc: [100, 4.8], brk: [100, 47], g: 0.98, m: 1800, ch: 600, L: 5.45, l: 1.96, wb: 2.97 }, engine: { cyl: 8, turbo: false, elec: 0, rev: 7000 },
      lapK: 1.17, drive: { aero: 0.08, dirty: 0.6, draft: 1.2, wear: 1.05, stab: [5, 11, 1], pwr: 0.2, loose: 2.2 },
      rules: { drs: false, active: false, ers: 0, refuel: true, comps: 0, twoComp: false, gears: 4, shift: 'h', tc: false, radio: false, limiter: false, sc: true, limits: true, pen: 'pos', halo: false } },
    { id: 'sk87', name: 'Fin des années 80', tag: 'Grandes vitesses', desc: 'Très rapide et carrée : elle flotte à fond et se rattrape au volant.',
      sheet: { v: 335, acc: [100, 3.9], brk: [100, 40], g: 1.12, m: 1680, ch: 650, L: 5.08, l: 1.9, wb: 2.79 }, engine: { cyl: 8, turbo: false, elec: 0, rev: 7600 },
      lapK: 1.09, drive: { aero: 0.02, dirty: 0.4, draft: 1.25, wear: 1.1, stab: [4.5, 10, 1], pwr: 0.16, loose: 1.8 },
      rules: { drs: false, active: false, ers: 0, refuel: true, comps: 0, twoComp: false, gears: 4, shift: 'h', tc: false, radio: true, limiter: false, sc: true, limits: true, pen: 'pos', halo: false } },
    { id: 'sk03', name: 'Début des années 2000', tag: 'Plus de 800 chevaux', desc: 'Beaucoup de puissance pour peu d\'adhérence : il faut doser les gaz à chaque sortie de virage.',
      sheet: { v: 320, acc: [100, 3.3], brk: [100, 34], g: 1.32, m: 1630, ch: 850, L: 5.08, l: 1.9, wb: 2.79 }, engine: { cyl: 8, turbo: false, elec: 0, rev: 9500 },
      lapK: 1.01, drive: { aero: 0.09, dirty: 1.4, draft: 1.05, wear: 1.15, stab: [3, 7, 0.98], pwr: 0.2, loose: 1.4 },
      rules: { drs: false, active: false, ers: 0, refuel: true, comps: 0, twoComp: false, gears: 4, shift: 'h', tc: false, radio: true, limiter: false, sc: true, limits: true, pen: 'pos', halo: false } },
    { id: 'sk22', name: 'Depuis 2022', tag: 'Génération actuelle', desc: 'Grandes roues, boîte à cinq rapports et suspension moderne : plus précise, plus facile à placer.',
      sheet: { v: 305, acc: [100, 3.4], brk: [100, 30], g: 1.45, m: 1590, ch: 670, L: 4.93, l: 1.97, wb: 2.79 }, engine: { cyl: 8, turbo: false, elec: 0, rev: 9000 },
      drive: null,
      rules: { drs: false, active: false, ers: 0, refuel: true, comps: 0, twoComp: false, gears: 5, shift: 'seq', tc: false, radio: true, limiter: false, sc: true, limits: true, pen: 'pos', halo: false } }
  ],
  hyper: [
    { id: 'en70', name: 'Vers 1970', tag: 'Douze cylindres', desc: 'Une longue ligne droite et presque pas d\'appui : très rapide, longue à arrêter.',
      sheet: { v: 365, acc: [100, 2.9], brk: [100, 36], g: 1.35, m: 900, ch: 620, L: 4.15, l: 1.98, wb: 2.3 }, engine: { cyl: 12, turbo: false, elec: 0, rev: 8500 },
      lapK: 1.1, drive: { aero: 0.1, dirty: 0.5, draft: 1.1, wear: 0.85, stab: [3.5, 8, 1], pwr: 0.16, loose: 2 },
      rules: { drs: false, active: false, ers: 0, refuel: true, comps: 0, twoComp: false, gears: 5, shift: 'h', tc: false, radio: false, limiter: false, sc: false, halo: false } },
    { id: 'en88', name: 'Fin des années 80', tag: 'Turbo et effet de sol', desc: 'Le sol l\'aspire dans les courbes rapides, et le turbo pousse avec un temps de retard.',
      sheet: { v: 380, acc: [100, 2.8], brk: [100, 28], g: 1.6, m: 960, ch: 750, L: 4.8, l: 2, wb: 2.8 }, engine: { cyl: 6, turbo: true, elec: 0, rev: 8400 },
      lapK: 1.005, drive: { aero: 0.42, dirty: 1.2, draft: 1, wear: 1, stab: [2, 5.5, 0.97], pwr: 0.2, loose: 1.3, lag: 0.5 },
      rules: { drs: false, active: false, ers: 0, refuel: true, comps: 0, twoComp: false, gears: 5, shift: 'h', tc: false, radio: true, limiter: true, sc: true, halo: false } },
    { id: 'en14', name: 'Milieu des années 2010', tag: 'Hybride de pointe', desc: 'La plus rapide de toutes en virage : énormément d\'appui, et une batterie qui double la poussée en sortie.',
      sheet: { v: 340, acc: [100, 2.3], brk: [100, 21], g: 2.15, m: 950, ch: 1000, L: 4.65, l: 1.9, wb: 2.95 }, engine: { cyl: 4, turbo: true, elec: 0.4, rev: 9000 },
      lapK: 0.975, drive: { aero: 0.52, dirty: 1.6, draft: 0.8, wear: 1.05, stab: [1.5, 4, 0.95], pwr: 0, ersK: 1.8 },
      rules: { drs: false, active: false, ers: 'hyb', refuel: true, comps: 0, twoComp: false, gears: 7, shift: 'pal', tc: false, radio: true, limiter: true, sc: true, halo: false } },
    { id: 'en23', name: 'Depuis 2021', tag: 'Hypercar', desc: 'Grosse, lourde et stable : des voitures très proches, qui se battent en course.',
      sheet: { v: 340, acc: [100, 2.8], brk: [100, 26], g: 1.9, m: 1110, ch: 680, L: 5, l: 2, wb: 3.15 }, engine: { cyl: 8, turbo: true, elec: 0.25, rev: 8000 },
      drive: null,
      rules: { drs: false, active: false, ers: 'hyb', refuel: true, comps: 0, twoComp: false, gears: 7, shift: 'pal', tc: false, radio: true, limiter: true, sc: true, halo: false } }
  ],
  rx: [
    { id: 'rx86', name: 'Années 80', tag: 'Monstres turbo', desc: 'Courte et brutale : rien pendant une seconde, puis toute la puissance d\'un coup.',
      sheet: { v: 215, acc: [100, 2.8], brk: [100, 40], g: 1.1, m: 1080, ch: 600, L: 4, l: 1.86, wb: 2.4 }, engine: { cyl: 4, turbo: true, elec: 0, rev: 8000 },
      lapK: 1.14, drive: { aero: 0.03, dirty: 1, draft: 1, wear: 1, stab: [5, 11, 1], pwr: 0.2, loose: 1.8, lag: 0.65 },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 0, twoComp: false, gears: 5, shift: 'h', tc: false, radio: false, limiter: false, sc: false, halo: false } },
    { id: 'rx15', name: 'Années 2010', tag: 'Supercar', desc: 'Quatre roues motrices et 600 chevaux : elle bondit et change de direction d\'un geste.',
      sheet: { v: 220, acc: [100, 2.1], brk: [100, 31], g: 1.3, m: 1300, ch: 600, L: 4.2, l: 1.9, wb: 2.55 }, engine: { cyl: 4, turbo: true, elec: 0, rev: 8000 },
      drive: null,
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 0, twoComp: false, gears: 6, shift: 'seq', tc: false, radio: true, limiter: false, sc: false, halo: false } },
    { id: 'rxe', name: 'Depuis 2022', tag: 'Électrique', desc: 'Deux moteurs et aucun rapport à passer : toute la poussée tout de suite, mais plus de poids à arrêter.',
      sheet: { v: 205, acc: [100, 1.8], brk: [100, 33], g: 1.3, m: 1420, ch: 680, L: 4.1, l: 1.85, wb: 2.55 }, engine: { cyl: 0, turbo: false, elec: 1, rev: 13000 },
      lapK: 1.03, drive: { aero: 0.04, dirty: 1, draft: 1, wear: 1.12, stab: [3, 7, 0.97], pwr: 0.08 },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 0, twoComp: false, gears: 1, shift: 'seq', tc: false, radio: true, limiter: false, sc: false, halo: false } }
  ],
  /* tourisme : catégorie d'essai de la fiche commune (docs/FICHE-VOITURES.md) */
  tour: [
    { id: 'to70', name: 'Années 70', tag: 'Ailes élargies', desc: 'De vraies voitures de route, allégées et élargies. Elles penchent, elles glissent, elles amusent.',
      sheet: { v: 225, acc: [100, 6], brk: [100, 42], g: 1.14, m: 1080, ch: 270, L: 4.25, l: 1.74, wb: 2.5 }, engine: { cyl: 6, line: true, turbo: false, elec: 0, rev: 8000 },
      lapK: 1.075, drive: { aero: 0.02, dirty: 1, draft: 0.9, wear: 0.85, stab: [4.5, 10, 1], pwr: 0.1, loose: 2.2 },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 0, twoComp: false, gears: 5, shift: 'h', tc: false, radio: false, limiter: false, sc: false, halo: false } },
    { id: 'to95', name: 'Années 90', tag: 'Super tourisme', desc: 'Deux litres sans turbo qui hurlent, des berlines au ras du sol : précises et nerveuses.',
      sheet: { v: 238, acc: [100, 5.6], brk: [100, 37], g: 1.26, m: 1050, ch: 300, L: 4.45, l: 1.76, wb: 2.64 }, engine: { cyl: 4, line: true, turbo: false, elec: 0, rev: 8500 },
      lapK: 1.005, drive: { aero: 0.06, dirty: 1, draft: 0.9, wear: 0.95, stab: [3, 7, 0.98], pwr: 0.05, loose: 1.2 },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 0, twoComp: false, gears: 6, shift: 'seq', tc: false, radio: true, limiter: true, sc: true, halo: false } },
    { id: 'to20', name: 'Aujourd\'hui', tag: 'Turbo et slicks', desc: 'Un moteur turbo, de gros slicks et un grand aileron : les portières se touchent, tout le monde se suit.',
      sheet: { v: 250, acc: [100, 4.9], brk: [100, 33], g: 1.4, m: 1265, ch: 350, L: 4.65, l: 1.95, wb: 2.7 }, engine: { cyl: 4, line: true, turbo: true, elec: 0, rev: 7000 },
      drive: null,
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 0, twoComp: false, gears: 6, shift: 'seq', tc: false, radio: true, limiter: true, sc: true, halo: false } }
  ],
  /* karting : des karts différents, pas des années (kinds). Une salle impose le sien (def.salleKart, 05sb-salles.js). acc et brk sont donnés à 50 km/h :
     accK et brkK remplacent alors le rapport des fiches · cell : une batterie à surveiller, sans mode attaque ·
     dur : part des dégâts qu'il encaisse vraiment (1 : comme les autres) */
  kart: [
    { id: 'kmini', name: 'Mini-kart', tag: 'Première course', desc: 'Le kart des débuts : 50 km/h, un petit moteur et rien pour rattraper la vitesse perdue. Qui freine a déjà perdu.',
      sheet: { v: 52, acc: [50, 8.5], brk: [50, 10], g: 1.45, m: 105, ch: 5, L: 1.6, l: 1.2, wb: 0.9 }, engine: { cyl: 1, turbo: false, elec: 0, rev: 4200 },
      lapK: 2.06, drive: { aero: 0, dirty: 0, draft: 0.6, wear: 0.25, stab: null, pwr: 0, accK: 0.36, brkK: 0.62 },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 0, twoComp: false, gears: 1, shift: 'seq', tc: false, radio: false, limiter: false, sc: true, halo: false } },
    { id: 'kloc', name: 'Location électrique', tag: 'En salle', desc: 'Silencieux et lourd, il bondit au démarrage puis plafonne vite : tout se joue sur la trajectoire. Une batterie à surveiller.',
      sheet: { v: 70, acc: [50, 2.9], brk: [50, 9.5], g: 1.35, m: 245, ch: 14, L: 1.95, l: 1.45, wb: 1.08 }, engine: { cyl: 0, turbo: false, elec: 1, rev: 6500 },
      lapK: 1.55, drive: { aero: 0, dirty: 0, draft: 0.1, wear: 0.4, stab: null, pwr: 0, accK: 0.72, brkK: 0.72, cell: true },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 0, twoComp: false, gears: 1, shift: 'seq', tc: false, radio: false, limiter: false, sc: true, halo: false } },
    { id: 'kendu', name: 'Kart d\'endurance', tag: 'Dehors et en salle', indoor: true, desc: 'Deux moteurs, 270 kg et un carénage plein : il plonge au freinage, pousse sans broncher et ne s\'arrête jamais. On se le passe de pilote en pilote.',
      sheet: { v: 92, acc: [50, 4.2], brk: [50, 13], g: 1.5, m: 270, ch: 28, L: 2.02, l: 1.5, wb: 1.1 }, engine: { cyl: 1, turbo: false, elec: 0, rev: 5200 },
      lapK: 1.32, drive: { aero: 0, dirty: 0, draft: 0.25, wear: 0.22, stab: null, pwr: 0, accK: 0.6, brkK: 0.55, dur: 0.35 },
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 0, twoComp: false, gears: 1, shift: 'seq', tc: false, radio: false, limiter: false, sc: true, halo: false } },
    { id: 'k125', name: '125 à boîte', tag: 'Compétition', desc: 'Six vitesses, aucun confort et une adhérence énorme : le kart des championnats.',
      sheet: { v: 135, acc: [100, 3.4], brk: [100, 28], g: 2.1, m: 175, ch: 48, L: 1.82, l: 1.4, wb: 1.05 }, engine: { cyl: 1, turbo: false, elec: 0, rev: 14000 },
      drive: null,
      rules: { drs: false, active: false, ers: 0, refuel: false, comps: 0, twoComp: false, gears: 6, shift: 'seq', tc: false, radio: false, limiter: false, sc: true, halo: false } }
  ]
};
const Epoques = (() => {
  /* l'époque par défaut est la voiture d'avant les époques, celle dont `drive` est vide : rien ne change sans choix. Une catégorie a des époques dès
     qu'elle a deux entrées dans EPOQUES : rien d'autre à déclarer */
  const DEF = {}, KIND = {}, cur = {}, made = new Map(); for (const c in EPOQUES) DEF[c] = EPOQUES[c].find((e) => !e.drive).id;
  const catOfKind = (k) => { if (!(k in KIND)) { const d = DISCIPLINES.find((x) => (x.body || 'stock') === k && own(EPOQUES, x.id)); KIND[k] = d ? d.id : ''; } return KIND[k]; };          // silhouette → catégorie à époques
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const list = (cat) => (own(EPOQUES, cat) ? EPOQUES[cat] : []), has = (cat) => list(cat).length > 1;
  /* l'époque id de la catégorie ; un identifiant absent ou inconnu (vieille sauvegarde, version plus récente) rend l'époque par défaut */
  const get = (cat, id) => list(cat).find((e) => e.id === id) || list(cat).find((e) => e.id === DEF[cat]) || null;
  const clean = (cat, id) => { const e = get(cat, id); return e ? e.id : ''; }, now = (cat) => get(cat, cur[cat]);
  const set = (cat, id) => { if (list(cat).length) cur[cat] = clean(cat, id); return now(cat); };
  const kinds = (cat) => cat === 'kart', ages = (cat) => has(cat) && !kinds(cat);          // kinds : des modèles à choisir et non des années ; ages : la catégorie change d'époque au fil d'une carrière
  /* le kart qu'impose le circuit t (id ou définition) quand on a choisi id : en salle, pas de moteur à essence de course */
  const hall = (t) => { const d = typeof t === 'string' ? TRACKS[t] : t; return d && d.salle ? d.salleKart : ''; };
  const fit = (cat, id, t) => { const h = cat === 'kart' && hall(t); return h ? ((get(cat, id) || {}).indoor ? id : h) : id; };
  /* ce qu'on enregistre : rien pour l'époque par défaut (les anciennes sauvegardes ne changent pas) */
  const keep = (cat, id) => { const s = clean(cat, id); return s && s !== DEF[cat] ? s : ''; };
  const odd = (cat) => { const e = now(cat); return e && e.drive ? e : null; };          // l'époque en cours si elle change la conduite
  const aero = (id) => { const e = odd(id); return e ? e.drive.aero : AERO_OF[id] || 0; };
  /* la discipline telle qu'elle était à l'époque en cours : même identifiant, mêmes circuits, autres caractéristiques et autres règles.
     DISC n'est jamais modifié : l'anti-triche le surveille (15zzz-arbitre.js) */
  function disc(D) {
    const e = D && !D.era ? odd(D.id) : null; if (!e) return D;
    if (made.has(e.id)) return made.get(e.id);
    const a = e.sheet, b = get(D.id).sheet, k = D.k, d = e.drive, r = e.rules, a0 = AERO_OF[D.id] || 0, x = (v) => aeroF(a0, v) / aeroF(d.aero, v);
    const o = Object.assign({}, D, { era: e.id, desc: e.desc, drs: r.drs, active: r.active, twoComp: r.twoComp, refuel: r.refuel, ers: r.ers === 'hyb' || r.ers === 'half', push: e.push || null, nostop: !!e.nostop, sc: r.sc, elec: e.engine.elec >= 1, energy: !!(D.energy || d.cell), atk: !d.cell, dmgK: d.dur || D.dmgK,
      aero: d.aero, stab: d.stab, drive: d, minM: Math.round(a.m * 0.75),
      k: Object.assign({}, k, { vMax: k.vMax * a.v / b.v, accel: k.accel * (d.accK || b.acc[1] / a.acc[1]), grip: k.grip * a.g / b.g * x(100 / 3.6), brake: k.brake * (d.brkK || b.brk[1] / a.brk[1]) * x(65 / 3.6), draft: d.draft, wear: d.wear,
        mass: Math.round((CFG.car.mass + k.mass) * a.m / b.m) - CFG.car.mass }) });
    made.set(e.id, o); return o;
  }
  /* taille d'une carrosserie à l'époque en cours : [longueur, largeur, masse minimale, empattement], ou null */
  const dim = (kind) => { const c = catOfKind(kind), e = c && odd(c), s = e && e.sheet; return s ? [s.L, s.l, Math.round(s.m * 0.75), s.wb] : null; };
  const gears = (kind) => { const c = catOfKind(kind), e = c && odd(c); return e ? e.rules.gears : 0; };
  const comps = (id) => { const e = odd(id); return e ? e.rules.comps : 0; };
  /* temps au tour et vitesse de pointe face à l'époque par défaut (lapK : mesuré, tools/harness/epoques.js) ; t : en salle, le temps de référence est celui du kart de location */
  const lapK = (id, t) => { const e = odd(id), h = id === 'kart' && hall(t), k = e ? e.lapK || 1 : 1; return h ? (e ? k / get(id, h).lapK : 1) : k; }, spdK = (id) => { const e = odd(id); return e ? e.sheet.v / get(id).sheet.v : 1; };
  /* l'époque que veut l'écran : celle de la carrière, de la course rapide, du salon en ligne ou du mode ; à appeler avant de bâtir les voitures */
  function pick(G) {
    if (G.mode === 'career' && G.career) return Inter.eraOf(G.career);
    const sp = G.special, q = Save.quick && Save.quick.last;
    return sp && sp.id !== 'duo' ? sp.era : q && q.era;          // défis du jour et de la semaine : la même voiture pour tous, celle par défaut
  }
  /* circuit que montre l'écran ou que la course va charger */
  const where = (G) => (G.quickOpen && G.mode !== 'career' ? Save.quick.last.track : G.mode === 'career' && !G.special ? G.venue && G.venue.track : G.trackOverride || (G.special ? '' : Save.quick.last.track));
  const sync = (G) => { const id = pick(G), t = where(G); for (const c in EPOQUES) set(c, has(c) ? (KartFun.active() && c === 'kart' ? '' : fit(c, id, t)) : ''); };          // un identifiant d'une autre catégorie rend l'époque par défaut
  /* clé des records du contre-la-montre : « gp:road », ou « gp60:road » pour une autre époque (chacune a ses records) */
  const tkey = (cat, id, t) => { const h = cat === 'kart' && hall(t), k = fit(cat, id, t); return h && k === h ? cat : keep(cat, k) || cat; }, catOf = (k) => { for (const c in EPOQUES) if (EPOQUES[c].some((e) => e.id === k)) return c; return k; };
  /* ce que l'écran de choix montre d'une époque : quelques chiffres et ce qui existe alors */
  const MOTOR = (e) => e.engine.elec >= 1 ? T('électrique') : e.engine.cyl === 1 ? T('1 cylindre') : T(e.engine.line ? '{n} cylindres en ligne' : 'V{n}', { n: e.engine.cyl }) + (e.engine.elec > 0.12 ? ' ' + T('hybride') : e.engine.turbo ? ' ' + T('turbo') : '');
  function facts(e) {
    const s = e.sheet, r = e.rules;
    return [[T('Moteur'), MOTOR(e)], [T('Puissance'), T('{n} ch', { n: s.ch })], [T('Poids'), T('{n} kg', { n: s.m })], [T('Boîte'), T(r.gears < 2 ? 'un seul rapport' : r.shift === 'h' ? '{n} vitesses, levier' : r.shift === 'seq' ? '{n} vitesses, séquentielle' : '{n} vitesses, palettes', { n: r.gears })]];
  }
  const has2 = (e) => { const r = e.rules, o = []; if (e.drive && e.drive.flat) o.push(T('Sans aileron')); if (r.drs) o.push(T('Aileron mobile')); if (r.active) o.push(T('Ailerons actifs')); if (e.push) o.push(T(e.push.lap ? 'Boost à chaque tour' : e.push.gap ? 'Bouton de dépassement' : 'Bouton turbo'));
    if (r.ers === 'hyb' || r.ers === 'half' || (e.drive && e.drive.cell)) o.push(T('Batterie')); if (r.refuel) o.push(T('Ravitaillement')); if (e.nostop) o.push(T('Sans arrêt')); if (r.twoComp) o.push(T('Deux gommes en course longue')); return o; };
  /* les cartes de choix : key, l'action envoyée au clic (« era », ou « olera » dans un salon) */
  const cards = (cat, id, key) => '<div class="qel' + (list(cat).length < 5 ? ' few' : '') + '" role="listbox" aria-label="' + T(kinds(cat) ? 'Kart' : 'Époque') + '">' + list(cat).map((e) => '<div class="qec' + (e.id === clean(cat, id) ? ' on' : '') + '" data-q="' + key + ':' + e.id + '" role="button"><b>' + escH(T(e.name)) + '</b><small>' + escH(T(e.tag)) + '</small></div>').join('') + '</div>';
  const card = (cat, id) => { const e = get(cat, id); return '<div class="qei"><p>' + escH(T(e.desc)) + '</p><div class="qer"><div class="qef">' + facts(e).map(([a, b]) => '<span>' + a + ' <b>' + escH(b) + '</b></span>').join('') + '</div><div class="qtags">' + has2(e).map((x) => '<span>' + escH(x) + '</span>').join('') + '</div></div></div>'; };
  return { catOfKind, cards, card, list, has, kinds, ages, hall, fit, get, clean, keep, def: (cat) => get(cat), now, set, sync, disc, dim, gears, comps, aero, lapK, spdK, tkey, catOf, flat: (id) => { const e = odd(id); return !!e && !!e.drive.flat; } };
})();
