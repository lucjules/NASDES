'use strict';
/* =====================================================================
   0. GARDE-FOUS
   ===================================================================== */
const $ = (id) => document.getElementById(id);
function fatal(msg) {
  const f = $('fatal'); if (!f) return;
  if (window.OVALIA_JOURNAL) OVALIA_JOURNAL.add(msg, 'fatal');
  f.textContent = '';
  const p = document.createElement('div'); p.textContent = T(msg); f.appendChild(p);
  const row = document.createElement('div'); row.className = 'fbtns';
  const mk = (label, alt, fn) => { const b = document.createElement('div'); b.className = 'fbtn' + (alt ? ' alt' : ''); b.setAttribute('role', 'button'); b.textContent = T(label); b.addEventListener('pointerdown', fn); row.appendChild(b); return b; };
  mk('Recharger la page', false, () => location.reload());
  /* exporter la sauvegarde brute avant tout le reste : elle n'est pas touchée par l'erreur d'affichage.
     Clé littérale (CFG n'existe pas encore si Three.js manque) : la même que CFG.brand.key. */
  let raw = null; try { raw = localStorage.getItem('ovalia.save.v3'); } catch (e) { raw = null; }
  if (raw) mk('Exporter ma sauvegarde', true, () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' })); a.download = 'ovalia-sauvegarde.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  if (window.OVALIA_JOURNAL && OVALIA_JOURNAL.list().length) mk('Copier le journal d\'erreurs', true, (e) => {
    const txt = OVALIA_JOURNAL.text(), done = () => { e.target.textContent = T('Journal copié'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => {});
  });
  f.appendChild(row); f.style.display = 'flex';
  const l = $('loading'); if (l) l.remove();
}
if (typeof THREE === 'undefined') {
  fatal("Impossible de charger Three.js (vendor/three.min.js). Vérifie que le dossier du jeu est complet puis recharge la page.");
  throw new Error('Three.js manquant');
}

/* =====================================================================
   1. CONFIGURATION (tout l'équilibrage est ici)
   ===================================================================== */
const CFG = {
  brand: { name: 'OVALIA', key: 'ovalia.save.v3' },     // nom du jeu et clé de sauvegarde : un seul endroit à changer (vérifier la disponibilité du nom avant publication)
  track: {
    straight: 520,      // longueur des lignes droites (m)
    radius: 200,        // rayon des virages, mesuré sur l'axe de la piste (m)
    width: 24,          // largeur de l'asphalte (m)
    bankDeg: 8,         // devers visuel des virages
    bankRamp: 160,      // longueur de la transition du devers (m)
    apron: 4,           // bande d'asphalte intérieure (m)
    wallGap: 1.0,       // distance entre bord d'asphalte et mur extérieur
    infield: 44         // largeur de l'intérieur avant la barrière (m, depuis le bord d'asphalte)
  },
  race: { cars: 22, maxCars: 36, laps: 10, gridGap: 9, playerSlot: 12, goTime: 5, paceSpeed: 30, cautionMin: 35, cautionMax: 90,
    grace: [[0, 1], [6, 0.5], [10, 0.25]] },   // protection du départ du joueur selon l'aide choisie (aucune / légère / forte) : [durée (s) après GO, multiplicateur des dégâts]
  pit: {                // complexe des stands : côté intérieur de la ligne droite des stands (abscisses s signées, 0 = ligne d'arrivée)
    lat: 20, stallLat: 27.2,                  // axe de la voie des stands / des boîtes (écart latéral, + = vers l'intérieur)
    count: 22, stall0: -99, gap: 9,           // une boîte par voiture, tous les 9 m
    entryS: -262, laneStart: -170, laneEnd: 110, exitS: 262, endS: 330,   // bretelle d'entrée, voie, bretelle de sortie, fin du pilotage auto
    limit: 22.2,                              // limiteur dans la voie : 80 km/h (m/s)
    takeS: -560,                              // le pilote auto prend la voiture ici (milieu du virage 4) : assez tôt pour freiner doucement et traverser la piste
    slabOut: 36,                              // bord extérieur de la dalle bétonnée
    base: 3.0, perPct: 0.11                   // durée de l'arrêt : 3 s + 0,11 s par % de dégâts
  },
  ai: { pace: 1.0, laneRate: 3.2, mistakes: 1.0 },   // mistakes : multiplicateur de la fréquence des erreurs de pilotage (multiplié par le réglage de difficulté)
  /* réglages du joueur (menu RÉGLAGES) : se MULTIPLIENT aux valeurs de base ci-dessus */
  diff: [   // pace : allure des adversaires en virage · mist : fréquence de leurs erreurs (un débutant se trompe plus qu'une légende ; avant, c'était l'inverse) · prog : progression d'une course à l'autre · pay : gains de position et dépassements
    { name: 'Facile', pace: 0.965, mist: 1.3, prog: 0.7, pay: 0.8, line: 0.64 },
    { name: 'Normal', pace: 1.005, mist: 1.0, prog: 1.0, pay: 1.0, line: 0.93 },
    { name: 'Difficile', pace: 1.035, mist: 0.75, prog: 1.25, pay: 1.25, line: 0.99 }          // line (lot 7) : un débutant n'utilise pas toute la largeur de la piste ni tout le freinage ; audit 8 (lot A) : 0,6 · 0,85 · 0,95 (avant 0,45 · 0,7 · 0,9 ; puis 0,64 · 0,91 · 0,97 en décembre 2026, adversaires jugés trop lents : au niveau Normal, l'IA ne suivait la ligne qu'à 70 % et finissait 6 % derrière le tour optimal)
  ],
  lapOptions: [8, 10, 15],            // ≈ 5 min, 7 min, 10 min
  dmgLevels: [0.6, 1, 1.4],           // Légers, Réalistes, Extrêmes : multiplicateur des dégâts
  damage: { free: 3, coef: 0.52, exp: 1.4, scrape: 0.02, wall: 0.85, chain: 0.55 },   // wall : les murs absorbent ; chain : chocs en rafale (< 0,35 s) comptés à ce taux   // dégâts (%) = coef·(vitesse d'impact − free)^exp ; frottement : %/s par m/s
  carBase: { vMax: 74.5, accel: 10.6, grip: 23.4, brake: 22.5, wear: 1, armor: 1 },   // voiture du joueur au niveau 0 (wear : vitesse d'usure des pneus, armor : multiplicateur de dégâts)
  eco: {
    startMoney: 2500,
    payTop: 12000, payBase: 600, payDecay: 0.8,   // gain de position : payBase + (payTop - payBase) · payDecay^(rang-1)
    dnfPay: 300, passBonus: 120, passCap: 25,     // abandon ; prime par dépassement (plafonnée)
    repairPerPct: 14, tireChange: 300,            // aux stands : par % de dégâts réparé ; changement des pneus
    maxLevel: 5,
    up: {                                         // base : prix du niveau 1, grow : hausse de prix à chaque niveau
      engine: { base: 2400, grow: 1.65, vMax: 1.2, accel: 0.8 },           // par niveau : vitesse max (m/s) et accélération
      tires: { base: 1800, grow: 1.65, grip: 0.28, brake: 0.3, wear: 0.08 },// par niveau : adhérence, freinage, usure en moins
      body: { base: 1500, grow: 1.65, armor: 0.10, mass: 40 },             // par niveau : dégâts en moins, masse en plus (kg)
      crew: { base: 1200, grow: 1.6, stop: 0.4, perPct: 0.012, repair: 0.08 } // équipe des stands, par niveau : arrêt plus court (s, et s par % de dégâts), réparations moins chères
    }
  },
  tire: { rate: 0.003, base: 0.35, gripLoss: 0.06, cliff: 0.7, cliffLoss: 0.16 },   // usure/s = rate·(base + charge latérale^1,5 + freinage) ; perte d'adhérence : tireWearGrip (04b-phys.js), pente douce puis falaise
  /* mode CARRIÈRE : saisons de 12 manches (`races`), 3 divisions (`divs`), classement aux points, contrat de saison, rival.
     Chaque manche se court sur un vrai circuit de la catégorie (voir Career.venues) ; la durée, la lumière et les conditions changent d'une manche à l'autre. */
  career: {
    races: 12,
    levels: [   // « Et au volant ? », à la création de la carrière (15zzzo-creation.js) : niveau des adversaires (skill) et aides de conduite posées dans les Réglages
      { name: 'Je débute', hint: 'Le jeu t\'aide à tourner et à freiner, la bonne ligne est dessinée sur la piste, et les adversaires roulent doucement.', skill: 25, opt: { assist: 2, brakeA: 2, rline: 2, esp: 2, abs: 1, tc: 2, hint: 1, autogas: 1, gearbox: 0 } },
      { name: 'J\'ai déjà joué', hint: 'Un petit coup de main, la bonne ligne dans les virages, et des adversaires de bon niveau.', skill: 45, opt: { assist: 1, brakeA: 1, rline: 1, esp: 1, abs: 1, tc: 2, hint: 1, autogas: 0, gearbox: 0 } },
      { name: 'Je gère tout', hint: 'Aucune aide : ni direction, ni freinage, ni ligne au sol, ni stabilité, ni ABS, ni antipatinage, ni gaz automatique, boîte manuelle. C\'est toi qui conduis, contre des adversaires rapides.', skill: 65, opt: { assist: 0, brakeA: 0, rline: 0, esp: 0, abs: 0, tc: 0, hint: 0, autogas: 0, gearbox: 1 } }
    ],
    /* niveau ajouté selon la catégorie (refonte 2027, QCM ia-11) : facile en karting, dur en Grand Prix. Il s'ajoute au niveau choisi (Career.level) */
    catLv: { kart: -15, late: -10, midget: -10, legends: -10, mower: -10, freg: -5, truck: -5, mod: -5, tour: -5, fesp: 5, endu: 5, fe: 5, indy: 5, stock: 5, sprint: 5, hyper: 10, gp: 15 },
    divs: [     // 3 divisions par catégorie · pace : allure de base · mist : erreurs · prog : « âge » des adversaires (voir AIProg) · pay : gains · promote : places qui montent · relegate : dernières places qui descendent
      { name: 'Division Régionale', short: 'RÉGIONALE', pace: 0.96, mist: 1.3, prog: 0, pay: 0.58, promote: 5, relegate: 0, col: '#38e07b' },
      { name: 'Division Nationale', short: 'NATIONALE', pace: 0.98, mist: 1.15, prog: 10, pay: 0.8, promote: 4, relegate: 4, col: '#4db5ff' },
      { name: 'Division Élite', short: 'ÉLITE', pace: 1.0, mist: 1.05, prog: 20, pay: 1.0, promote: 0, relegate: 5, col: '#ffb020' }
    ],
    venues: [   // laps : tours · sky : ambiance · grip/wear/mist/pay/pts : multiplicateurs de la manche · note : ce que le joueur doit savoir
      { id: 'riverside', name: 'Riverside 200', track: 'inter', laps: 8, sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 27 }, grip: 1, wear: 1, mist: 1, pay: 1, pts: 1, note: 'Jour · piste neutre' },
      { id: 'sunset', name: 'Sunset Speedway 250', track: 'super', laps: 6, sky: 'dusk', weather: { rainP: 0.15, windMax: 6, temp: 26 }, grip: 0.985, wear: 1.1, mist: 1, pay: 1, pts: 1, note: 'Crépuscule · superspeedway, pack rapide' },
      { id: 'redrock', name: 'Redrock Sprint', track: 'short', laps: 14, sky: 'hot', weather: { rainP: 0.02, windMax: 3, temp: 33 }, grip: 0.965, wear: 1.35, mist: 1.15, pay: 1.1, pts: 1, note: 'Piste brûlante · pneus fragiles · short track serré', tone: 'hot' },
      { id: 'lake', name: 'Lakeside 300', track: 'roval', laps: 8, sky: 'grey', weather: { rainP: 0.5, windMax: 5, temp: 21 }, grip: 1, wear: 0.95, mist: 0.9, pay: 1, pts: 1, note: 'Ciel couvert · circuit mixte à chicanes', tone: 'cool' },
      { id: 'night', name: 'Night Thunder 250', track: 'inter', laps: 8, sky: 'night', weather: { rainP: 0.2, windMax: 3, temp: 22 }, grip: 0.985, wear: 1, mist: 1.2, pay: 1.1, pts: 1, note: 'Nuit · bagarre, plus d\'erreurs', tone: 'night' },
      { id: 'coast', name: 'Windy Plains 300', track: 'inter', laps: 9, sky: 'day', weather: { rainP: 0.25, windMax: 9, temp: 24 }, grip: 1, wear: 1, mist: 1, pay: 1, pts: 1, note: 'Plaine ouverte · vent fort, aspiration capricieuse' },
      { id: 'mount', name: 'Cold Morning 200', track: 'short', laps: 15, sky: 'grey', weather: { rainP: 0.35, windMax: 4, temp: 16 }, grip: 1.01, wear: 0.9, mist: 1, pay: 1, pts: 1, note: 'Petit matin · air frais, pneus froids au départ' },
      { id: 'desert', name: 'Heatwave 500', track: 'super', laps: 7, sky: 'hot', weather: { rainP: 0.02, windMax: 7, temp: 36 }, grip: 0.97, wear: 1.2, mist: 1.05, pay: 1.1, pts: 1, note: 'Chaleur écrasante · moteurs qui chauffent' },
      { id: 'city', name: 'Midnight Roval', track: 'roval', laps: 9, sky: 'night', weather: { rainP: 0.25, windMax: 3, temp: 20 }, grip: 0.99, wear: 1, mist: 1.1, pay: 1.15, pts: 1, note: 'Nuit · virages à droite, freinages forts' },
      { id: 'trio', name: 'Tri-Oval 500', track: 'tri', laps: 6, sky: 'day', weather: { rainP: 0.2, windMax: 6, temp: 28 }, grip: 1, wear: 1.05, mist: 1, pay: 1.1, pts: 1, note: 'Tri-ovale · ligne droite brisée, pelotons à pleine vitesse' },
      { id: 'roadc', name: 'Road Course Classic', track: 'road', laps: 5, sky: 'grey', weather: { rainP: 0.35, windMax: 4, temp: 22 }, grip: 1, wear: 1, mist: 1.05, pay: 1.1, pts: 1, note: 'Circuit routier · freinages forts, virages à droite et chicane' },
      { id: 'final', name: 'Championship Final 400', track: 'super', laps: 8, sky: 'dusk', weather: { rainP: 0.3, windMax: 6, temp: 24 }, grip: 1, wear: 1.15, mist: 1.1, pay: 1.4, pts: 1.5, note: 'Finale · points ×1,5 · course longue' }
    ],
    skies: {    // bg : fond et brouillard · hemi/sun : intensité des lumières · tint : teinte du dôme du ciel
      day: { bg: 0xcfe9f7, hemi: 0.78, sun: 0.62, sunCol: 0xfff1d8, tint: 0xffffff },
      dusk: { bg: 0xf0b48c, hemi: 0.66, sun: 0.5, sunCol: 0xffa860, tint: 0xffc59a },
      hot: { bg: 0xf9e4b0, hemi: 0.85, sun: 0.75, sunCol: 0xfff0c0, tint: 0xfff0c8 },
      grey: { bg: 0xb4c0ca, hemi: 0.78, sun: 0.22, sunCol: 0xe0e8f0, tint: 0xb4c0cc },
      night: { bg: 0x141c36, hemi: 0.4, sun: 0.15, sunCol: 0x8fa6ff, tint: 0x222c52, fog: 0.62 }          // vraie nuit : le décor s'assombrit, les projecteurs et les phares ressortent
    },
    ptsDnf: 0, pointsTop: 42,           // points : 1er 42, puis 37 − rang (2e 35 … 22e 15), abandon 2 (volet C : gagner compte davantage, abandonner ne paie presque plus)
    rivalPay: 500, seasonPay: 4500,     // prime pour avoir devancé le rival ; prime de fin de saison (1er) × gains de division, −15 % par place
    contracts: [  // contrat principal de la saison
      { id: 'top', make: (d) => { const n = [10, 8, 6][d] || 6; return { target: n, reward: 3500, text: 'Finir dans les ' + n + ' premiers du championnat' }; } },
      { id: 'win', make: () => ({ target: 1, reward: 4500, text: 'Gagner au moins une course' }) },
      { id: 'podiums', make: (d) => { const n = d < 2 ? 2 : 3; return { target: n, reward: 5000, text: 'Monter ' + n + ' fois sur le podium' }; } },
      { id: 'clean', make: () => ({ target: 0, reward: 3000, text: 'Aucun abandon de toute la saison' }) },
      { id: 'rival', make: () => ({ target: 1, reward: 4000, text: 'Finir devant ton rival au championnat' }) }
    ],
    coach: { step: 0.006, cap: 0.015 }   // adaptation automatique : ± 0,6 % d'allure adverse à la fin de chaque saison, plafonnée à ± 1,5 %
  },
  car: { length: 4.8, width: 1.96, wheelbase: 2.9, mass: 1500 },
  phys: {
    hz: 120,            // pas de simulation minimal (Hz)
    accelExp: 1.6,      // courbe de puissance : a = accel * (1 - (v/vMax)^exp)
    coastA: 0.6, coastB: 0.00042,   // décélération lâcher de gaz : A + B·v²
    gripApron: 0.9, gripGrass: 0.5,   // adhérence relative (le grip de base est dans carBase)
    grassDrag: 0.55,    // ralentissement herbe (1/s)
    scrub: 0.03,        // perte de vitesse en virage (en plus de celle que l'angle du pneu donne déjà, 05-car.js)
    maxSteer: 0.6,      // braquage max géométrique (rad)
    revMax: 12, revAccel: 7,
    yawTau: 0.11,       // inertie de rotation (s) de référence ; chaque catégorie a la sienne (05ca-conduite.js)
    counterLoss: 0.5,   // perte d'autorité du volant en glissade quand on contre-braque (0.92 sinon)
    steerTau: 0.06, steerTauV: 0.11,   // inertie de la direction du joueur : 0,06 s à l'arrêt, 0,17 s à pleine vitesse
    yawAcc: 4, yawAccLow: 12,   // accélération angulaire max que les pneus peuvent imposer (rad/s²), plus grande à basse vitesse
    draftV: 0.07, draftA: 0.32, draftGrip: 0.045, draftRange: 30, draftTrain: 0.2,   // aspiration : vitesse max, accélération, perte d'appui, portée (m), bonus des trains de voitures
    wallE: 0.25, wallMu: 0.3,
    carE: 0.25, carMu: 0.25   // rebond et frottement voiture/voiture
  }
};

