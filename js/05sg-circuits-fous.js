'use strict';
/* =====================================================================
   05sg. CIRCUITS DU FUN (docs/CIRCUITS-FUN.md)
   Des circuits impossibles : loopings, murs, plafonds, grands vides, pièges qui bougent, passages secrets, piste qui se casse.
   Ils n'existent que dans la Course fun et le Kart fun : ni carrière, ni classements, ni liste des circuits (TRACKS les range à part, FOUS les nomme).
   La course, elle, roule toujours à plat, sur le tracé vu du dessus : c'est l'image seule qui est pliée (plie). Un looping est donc une ligne
   droite pour la physique, les adversaires, le flashback et les fusées ; rien de tout cela n'a besoin de le savoir.
   fiche `fou` d'un circuit (segments : numéros du tracé `segs` ; f : part du segment, de 0 à 1) :
     plis      [{ seg, t: 'loop', R, W }] looping de rayon R ; W : écart en travers entre l'entrée et la sortie
               [{ seg, t: 'rouli', H, tours: [[f, degrés], …], monts: [[f, hauteur], …], r }] la route tourne autour d'un axe à H mètres : vrille, mur, plafond ; monts : bosses et sommets ; r : rayon de sa section (tuyau)
     trous     [{ seg, f, l, cote, tour, per, ph }] vide de l mètres ; cote : 0 toute la largeur, 1 gauche, -1 droite ; tour : la piste s'y casse quand le meneur commence ce tour ; per : ouvert la moitié du temps, toutes les per secondes
     sauts     [{ seg, f, l, w, lat }] tremplin qui fait voler l mètres
     pieges    [{ k, seg, f, … }] ce qui bouge sur la piste (PIEGES)
     passages  [{ de: [seg, f, côté], a: [seg, f, côté], l }] passage secret : on y entre par le bord, on ressort plus loin
     tapis     [{ seg, f, l, x, v }] tapis roulant de l mètres : il pousse de x m/s vers la gauche et de v m/s vers l'avant
     lune      gravité réduite, toujours
   Le décor est dans 05sh-lieux-fous.js, chargé quand on en a besoin.
   ===================================================================== */
Object.assign(CFG.career.skies, {
  fouSoir: { bg: 0x6b4a72, hemi: 0.92, sun: 0.5, sol: 0x8a6a7a, sunCol: 0xffc090, tint: 0x6b4a72, el: 30, az: 210, nt: 0, cov: 0 },
  fouEspace: { bg: 0x0d1030, hemi: 0.85, sun: 0.85, sol: 0x56608a, sunCol: 0xfff0d8, tint: 0x0d1030, el: 40, az: 30, nt: 0, cov: 0 },
  fouMer: { bg: 0x1f86b0, hemi: 1.0, sun: 0.55, sol: 0x6fb8c8, sunCol: 0xd8fbff, tint: 0x1f86b0, el: 75, az: 20, nt: 0, cov: 0, fog: 0.2 },
  fouSucre: { bg: 0xffd6ec, hemi: 1.05, sun: 0.6, sol: 0xffc4dd, sunCol: 0xfff3e0, tint: 0xffd6ec, el: 55, az: 40, nt: 0, cov: 0 },
  fouMinuit: { bg: 0x33244f, hemi: 0.95, sun: 0.5, sol: 0x6a5f90, sunCol: 0xcfd0ff, tint: 0x33244f, el: 45, az: 200, nt: 0, cov: 0 },
  fouLave: { bg: 0x8a3422, hemi: 0.9, sun: 0.5, sol: 0xff8a4a, sunCol: 0xffc9a0, tint: 0x8a3422, el: 40, az: 120, nt: 0, cov: 0 },
  fouGlace: { bg: 0x8cc4dc, hemi: 0.95, sun: 0.6, sol: 0xbfe2f2, sunCol: 0xffe6d0, tint: 0x8cc4dc, el: 28, az: 30, nt: 0, cov: 0 },
  fouVille: { bg: 0xffd9a8, hemi: 0.95, sun: 0.75, sol: 0xb09a8a, sunCol: 0xffdca8, tint: 0xffd9a8, el: 38, az: 140, nt: 0, cov: 0 },
  fouVase: { bg: 0x0c120e, hemi: 1.0, sun: 0.35, sol: 0x6a9a50, sunCol: 0xe8ffd0, tint: 0x0c120e, el: 70, az: 20, nt: 0, cov: 0 },
  fouJungle: { bg: 0xd8eec0, hemi: 0.95, sun: 0.75, sol: 0x6a9a50, sunCol: 0xfff0c0, tint: 0xd8eec0, el: 58, az: 60, nt: 0, cov: 0 },
  fouCiel: { bg: 0xbfe0ff, hemi: 1.05, sun: 0.65, sol: 0xe0ecff, sunCol: 0xfff3d8, tint: 0xbfe0ff, el: 48, az: 30, nt: 0, cov: 0 },
  fouGivre: { bg: 0xeaf5fb, hemi: 1.05, sun: 0.55, sol: 0xcfe6f2, sunCol: 0xfffbe6, tint: 0xeaf5fb, el: 80, az: 20, nt: 0, cov: 0 },
  fouNuit: { bg: 0x2a2038, hemi: 0.95, sun: 0.55, sol: 0x8a6a50, sunCol: 0xffe0b0, tint: 0x2a2038, el: 55, az: 200, nt: 0, cov: 0 },
  fouLaiton: { bg: 0x4a3324, hemi: 1.0, sun: 0.65, sol: 0xa87c4a, sunCol: 0xffe2a8, tint: 0x4a3324, el: 60, az: 190, nt: 0, cov: 0 },
  fouNeon: { bg: 0x1a0f3c, hemi: 1.0, sun: 0.5, sol: 0x7a5ad0, sunCol: 0xffc8f0, tint: 0x1a0f3c, el: 50, az: 180, nt: 0, cov: 0 },
  fouJour: { bg: 0xcfe3f2, hemi: 1.05, sun: 0.62, sol: 0xc9b79a, sunCol: 0xfff0d2, tint: 0xcfe3f2, el: 62, az: 35, nt: 0, cov: 1 }
});
const FOUS = [];
{
  const BASE = { bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 3, infield: 10, noLake: true, theme: 'salle', kart: true, record: '' };
  /* un plan dessiné au carré : des coins [x, y, rayon] → les segments de TRACKS ; le premier côté va vers x, le départ est en son milieu */
  const plan = (P) => {
    const n = P.length, o = [], V = (i) => P[(i + n) % n], cap = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), dev = (i) => { const d = cap(V(i), V(i + 1)) - cap(V(i - 1), V(i)); return Math.atan2(Math.sin(d), Math.cos(d)); }, t = (i) => V(i)[2] * Math.tan(Math.abs(dev(i)) / 2);
    for (let i = 0; i < n; i++) o.push(['S', Math.hypot(V(i + 1)[0] - V(i)[0], V(i + 1)[1] - V(i)[1]) - t(i) - t(i + 1)], ['A', dev(i + 1) * 180 / Math.PI, V(i + 1)[2], 0]); return o;
  };
  const fou = (id, d) => { FOUS.push(id); if (d.plan) { d.segs = plan(d.plan); delete d.plan; } d.salle = Object.assign({ h: 90, marge: [40, 40, 40, 40], echo: [0.12, 0.3, 2400], lum: [1, 1], pas: 40, blocs: [0xffffff, 0xff5c8a] }, d.salle); Object.defineProperty(TRACKS, id, { value: Object.assign({}, BASE, { id }, d), enumerable: false }); };
  /* un tapis de jeu, une piste en plastique orange, un lit grand comme un immeuble */
  fou('chambre', { name: 'La Chambre Géante', width: 13, lapEst: 33, speedGoal: 44, asph: [0xf07a1c, 0xe66f12],
    salle: { ciel: 'fouJour' },
    fou: { dit: 'Un looping en plastique, le dessous du lit, et un tube en carton qui ne mène pas n\'importe où.',
      plis: [{ seg: 4, t: 'loop', R: 16, W: 17 }],
      sauts: [{ seg: 2, f: 0.45, l: 24 }],
      pieges: [{ k: 'ballon', seg: 8, f: 0.3, A: 5, per: 4.2 }, { k: 'ballon', seg: 0, f: 0.9, A: 4.6, per: 3.4, ph: 0.5 }],
      passages: [{ de: [8, 0.82, -1], a: [12, 0.34, -1], l: 9 }] },
    segs: [['S', 232], ['A', 90, 24, 0], ['S', 140], ['A', 90, 26, 0], ['S', 204], ['A', 90, 20, 0], ['S', 22], ['A', 90, 18, 0], ['S', 112], ['A', -90, 20, 0], ['S', 25], ['A', -90, 20, 0], ['S', 140], ['A', 90, 20, 0], ['S', 21], ['A', 90, 24, 0]] });
  /* la route monte sur les rails d'un grand huit : une montée, une chute, une vrille, deux bosses */
  fou('foire', { name: 'La Foire aux Vertiges', width: 13, lapEst: 36, speedGoal: 44, asph: [0x4a4f63, 0x434859], salle: { ciel: 'fouSoir' },
    plan: [[-170, -95, 26], [170, -95, 24], [170, -20, 20], [40, -20, 20], [40, 35, 20], [170, 35, 20], [170, 100, 24], [-170, 100, 26]],
    fou: { dit: 'Un vrai grand huit, avec sa montée, sa chute et sa vrille. Des tasses tournent en pleine route.',
      plis: [{ seg: 12, t: 'rouli', H: 5, tours: [[0.5, 0], [0.74, 360]], monts: [[0.03, 0], [0.24, 34], [0.3, 34], [0.47, 5], [0.76, 5], [0.84, 15], [0.9, 6], [0.97, 0]] }],
      pieges: [{ k: 'tasse', seg: 4, f: 0.42, lat: -2.6, A: 2.2, B: 5, per: 5 }, { k: 'tasse', seg: 4, f: 0.42, lat: 2.6, A: 2.2, B: 5, per: 5, ph: 0.5 }, { k: 'tasse', seg: 0, f: 0.9, A: 3.6, per: 4.4, ph: 0.17 }],
      sauts: [{ seg: 14, f: 0.3, l: 26 }],
      passages: [{ de: [4, 0.72, -1], a: [8, 0.42, -1], l: 10 }] } });
  /* des plateformes dans le vide ; l'anneau retourne la route, on roule au plafond */
  fou('espace', { name: 'Station Orbitale Vega', width: 14, lapEst: 36, speedGoal: 44, asph: [0x3c4661, 0x353e57], salle: { ciel: 'fouEspace' },
    plan: [[-230, -90, 28], [80, -90, 28], [140, -40, 24], [215, -40, 24], [215, 40, 24], [170, 90, 26], [-180, 90, 28], [-230, 40, 24]],
    fou: { dit: 'Presque pas de gravité, des sauts au-dessus du vide, et un anneau qui te fait rouler la tête en bas.', lune: 1,
      plis: [{ seg: 10, t: 'rouli', H: 11, tours: [[0.04, 0], [0.26, 180], [0.74, 180], [0.96, 360]] }],
      trous: [{ seg: 0, f: 0.78, l: 24 }, { seg: 14, f: 0.5, l: 20 }, { seg: 6, f: 0.4, l: 12, cote: 1 }],
      sauts: [{ seg: 0, f: 0.73, l: 34 }, { seg: 14, f: 0.38, l: 30 }],
      pieges: [{ k: 'va', forme: 'meteore', how: 'meteore', r: [2, 2], seg: 2, f: 0.5, A: 11, per: 5 }],
      passages: [{ de: [4, 0.5, 1], a: [8, 0.5, 1], l: 10 }] } });
  /* on entre par la bouche d'une baleine et on ressort sous sa queue */
  fou('mer', { name: 'Le Récif de la Baleine', width: 13, lapEst: 33, speedGoal: 44, asph: [0xd9b877, 0xcfae6c], salle: { ciel: 'fouMer' },
    plan: [[-230, -80, 28], [120, -80, 28], [205, -20, 26], [150, 65, 24], [60, 35, 22], [0, 95, 26], [-230, 95, 28]],
    fou: { dit: 'On entre par la bouche d\'une baleine, on ressort sous sa queue. Attention aux méduses.',
      plis: [{ seg: 12, t: 'rouli', monts: [[0.05, 0], [0.3, 9], [0.5, 1], [0.72, 8], [0.95, 0]] }],
      sauts: [{ seg: 0, f: 0.9, l: 24 }],
      pieges: [{ k: 'va', forme: 'meduse', how: 'meduse', r: [1.7, 1.7], seg: 4, f: 0.5, A: 5, per: 5 }, { k: 'va', forme: 'meduse', how: 'meduse', r: [1.7, 1.7], seg: 8, f: 0.5, A: 5, per: 4.4, ph: 0.4 }, { k: 'va', forme: 'meduse', how: 'meduse', r: [1.7, 1.7], seg: 0, f: 0.72, A: 5, per: 6, ph: 0.1 }],
      passages: [{ de: [2, 0.45, 1], a: [6, 0.55, 1], l: 10 }] } });
  /* les tapis poussent vers le bord, les presses tombent en cadence, la crème fait des vagues */
  fou('bonbons', { name: 'La Fabrique Sucrée', width: 13, lapEst: 39, speedGoal: 44, asph: [0xb07a52, 0xa8724b], salle: { ciel: 'fouSucre' },
    plan: [[-155, -98, 26], [150, -98, 26], [150, -35, 22], [-55, -35, 22], [-55, 30, 22], [150, 30, 22], [150, 98, 26], [-155, 98, 26]],
    fou: { dit: 'Les tapis roulants te poussent sur le côté, les presses tombent en cadence, et la crème fait des vagues.',
      plis: [{ seg: 12, t: 'rouli', monts: [[0.05, 0], [0.17, 9], [0.29, 1], [0.41, 11], [0.53, 1], [0.65, 11], [0.77, 1], [0.87, 7], [0.97, 0]] }],
      tapis: [{ seg: 4, f: 0.06, l: 38, x: 5 }, { seg: 4, f: 0.36, l: 38, x: -5 }, { seg: 0, f: 0.68, l: 40, v: 9 }],
      trous: [{ seg: 14, f: 0.5, l: 24 }], sauts: [{ seg: 14, f: 0.36, l: 32 }],
      pieges: [{ k: 'presse', seg: 8, f: 0.3, lat: 3.1, per: 2.6 }, { k: 'presse', seg: 8, f: 0.45, lat: -3.1, per: 2.6, ph: 0.5 }, { k: 'presse', seg: 8, f: 0.6, lat: 3.1, per: 2.6, ph: 0.25 }, { k: 'presse', seg: 8, f: 0.75, lat: -3.1, per: 2.6, ph: 0.75 }],
      passages: [{ de: [4, 0.8, -1], a: [8, 0.14, -1], l: 10 }] } });
  /* la route monte au mur de la salle de bal et la traverse au plafond */
  fou('hante', { name: 'Le Manoir des Soupirs', width: 13, lapEst: 33, speedGoal: 44, asph: [0x5a5470, 0x524c67], salle: { ciel: 'fouMinuit' },
    plan: [[-210, -90, 28], [130, -90, 28], [205, -35, 24], [205, 50, 24], [130, 98, 26], [-130, 98, 26], [-210, 40, 26]],
    fou: { dit: 'La piste traverse la salle de bal au plafond, pendant que les fantômes dansent en bas.',
      plis: [{ seg: 8, t: 'rouli', H: 11, tours: [[0.08, 0], [0.32, 180], [0.68, 180], [0.92, 360]] }],
      sauts: [{ seg: 0, f: 0.86, l: 26 }],
      pieges: [{ k: 'va', forme: 'fantome', how: 'fantome', r: [1.5, 1.5], seg: 0, f: 0.7, A: 6, per: 5 }, { k: 'va', forme: 'fantome', how: 'fantome', r: [1.5, 1.5], seg: 4, f: 0.5, A: 6, per: 4, ph: 0.3 }, { k: 'va', forme: 'fantome', how: 'fantome', r: [1.5, 1.5], seg: 12, f: 0.5, A: 6, per: 4.6, ph: 0.6 }],
      passages: [{ de: [2, 0.5, 1], a: [6, 0.5, 1], l: 10 }] } });
  /* le pont s'effondre morceau par morceau : chaque tour est plus dur que le précédent */
  fou('volcan', { name: 'Le Mont Grondant', width: 14, lapEst: 35, speedGoal: 44, asph: [0x5b4a48, 0x524240], salle: { ciel: 'fouLave' },
    plan: [[-215, -95, 28], [90, -95, 26], [150, -32, 24], [215, -32, 24], [215, 62, 26], [60, 62, 22], [15, 104, 22], [-215, 104, 28]],
    fou: { dit: 'La piste tremble, puis s\'effondre dans la lave. Chaque tour, il en reste un peu moins.',
      trous: [{ seg: 14, f: 0.5, l: 24 }, { seg: 12, f: 0.25, l: 36, cote: 1, tour: 2 }, { seg: 12, f: 0.62, l: 36, cote: -1, tour: 3 }, { seg: 0, f: 0.8, l: 34, cote: -1, tour: 3 }, { seg: 8, f: 0.55, l: 26, cote: 1, tour: 4 }], sauts: [{ seg: 14, f: 0.36, l: 34 }],
      pieges: [{ k: 'geyser', seg: 6, f: 0.45, lat: 3.4, per: 3.6 }, { k: 'geyser', seg: 6, f: 0.45, lat: -3.4, per: 3.6, ph: 0.5 }, { k: 'geyser', seg: 0, f: 0.68, lat: 0, per: 3.2 }],
      passages: [{ de: [4, 0.5, 1], a: [8, 0.22, 1], l: 10 }] } });
  /* un toboggan de bobsleigh qui se balance d'un mur à l'autre, puis des plaques de glace qui se détachent */
  fou('banquise', { name: 'La Banquise Folle', width: 14, lapEst: 34, speedGoal: 44, asph: [0xa9d4ea, 0x9dcbe4], salle: { ciel: 'fouGlace' },
    plan: [[-220, -90, 28], [120, -90, 28], [200, -25, 26], [200, 50, 24], [130, 98, 26], [-150, 98, 26], [-220, 35, 26]],
    fou: { dit: 'Un toboggan de glace qui te colle d\'un mur à l\'autre, puis la banquise qui se casse sous tes roues.',
      plis: [{ seg: 8, t: 'rouli', H: 13, r: 22, tours: [[0.1, 0], [0.24, 62], [0.4, -62], [0.56, 62], [0.72, -62], [0.9, 0]], monts: [[0.02, 0], [0.13, 15], [0.9, 1], [0.97, 0]] }],
      trous: [{ seg: 0, f: 0.76, l: 24 }, { seg: 12, f: 0.1, l: 16, cote: 1, tour: 2 }, { seg: 12, f: 0.68, l: 16, cote: -1, tour: 3 }, { seg: 4, f: 0.45, l: 20, cote: 1, tour: 3 }], sauts: [{ seg: 0, f: 0.71, l: 35 }],
      pieges: [{ k: 'va', forme: 'manchot', how: 'manchot', r: [1.3, 1.1], seg: 2, f: 0.35, A: 11, per: 4.6 }, { k: 'va', forme: 'manchot', how: 'manchot', r: [1.3, 1.1], seg: 2, f: 0.6, A: 11, per: 5.4, ph: 0.4 }, { k: 'va', forme: 'manchot', how: 'manchot', r: [1.3, 1.1], seg: 10, f: 0.5, A: 11, per: 5, ph: 0.2 }],
      passages: [{ de: [2, 0.8, 1], a: [6, 0.5, 1], l: 10 }] } });
  /* de toit en toit : la rue est soixante-dix mètres plus bas */
  fou('toits', { name: 'Les Toits de Hauteville', width: 14, lapEst: 37, speedGoal: 44, asph: [0x6a6f7c, 0x626774], salle: { ciel: 'fouVille' },
    plan: [[-220, -90, 26], [200, -90, 26], [200, 80, 26], [60, 80, 22], [20, 20, 22], [-60, 20, 22], [-100, 80, 22], [-220, 80, 26]],
    fou: { dit: 'On saute d\'immeuble en immeuble, avec la rue soixante-dix mètres plus bas. Prends de l\'élan.',
      trous: [{ seg: 0, f: 0.72, l: 30 }, { seg: 0, f: 0.17, l: 24 }, { seg: 2, f: 0.5, l: 24 }, { seg: 14, f: 0.5, l: 26 }, { seg: 4, f: 0.3, l: 18, cote: 1 }],
      sauts: [{ seg: 0, f: 0.68, l: 41 }, { seg: 0, f: 0.13, l: 35 }, { seg: 2, f: 0.375, l: 35 }, { seg: 14, f: 0.375, l: 37 }],
      pieges: [{ k: 'pendule', seg: 12, f: 0.5, A: 7, per: 4, cg: 1 }],
      passages: [{ de: [4, 0.72, -1], a: [12, 0.25, -1], l: 10 }] } });
  /* un tuyau géant : on roule sur ses parois, et même à l'envers */
  fou('egouts', { name: 'Les Égouts Radieux', width: 13, lapEst: 35, speedGoal: 44, asph: [0x5d665c, 0x555e55], salle: { ciel: 'fouVase' },
    plan: [[-205, -95, 28], [200, -95, 28], [200, 5, 26], [40, 5, 24], [40, 95, 26], [-205, 95, 28]],
    fou: { dit: 'Le grand tuyau se parcourt sur les parois : à gauche, à droite, et un tour complet.',
      plis: [{ seg: 8, t: 'rouli', H: 11, r: 11, tours: [[0.06, 0], [0.22, 95], [0.42, -95], [0.58, 0], [0.9, 360]] }],
      sauts: [{ seg: 0, f: 0.72, l: 26 }],
      pieges: [{ k: 'va', forme: 'rat', how: 'rat', r: [1.5, 1], seg: 0, f: 0.9, A: 9, per: 4 }, { k: 'va', forme: 'rat', how: 'rat', r: [1.5, 1], seg: 4, f: 0.6, A: 9, per: 4.6, ph: 0.3 }, { k: 'va', forme: 'rat', how: 'rat', r: [1.5, 1], seg: 10, f: 0.5, A: 9, per: 3.8, ph: 0.6 }],
      passages: [{ de: [2, 0.3, 1], a: [4, 0.45, 1], l: 10 }] } });
  /* des boules de pierre remontent le couloir du temple, à la rencontre des voitures */
  fou('jungle', { name: 'Le Temple de Zamoa', width: 14, lapEst: 36, speedGoal: 44, asph: [0x9a8458, 0x917b50], salle: { ciel: 'fouJungle' },
    plan: [[-215, -95, 28], [90, -95, 26], [140, -35, 22], [215, -35, 22], [215, 60, 26], [150, 98, 26], [-150, 98, 26], [-215, 40, 26]],
    fou: { dit: 'Dans le couloir du temple, de grosses boules de pierre roulent droit sur toi.',
      plis: [{ seg: 14, t: 'rouli', monts: [[0.05, 0], [0.26, 10], [0.5, 4], [0.74, 10], [0.95, 0]] }],
      trous: [{ seg: 0, f: 0.76, l: 24 }], sauts: [{ seg: 0, f: 0.705, l: 35 }],
      pieges: [{ k: 'boule', seg: 10, f: 0.5, L: 130, A: 3.3, per: 7 }, { k: 'boule', seg: 10, f: 0.5, L: 130, A: -3.3, per: 7, ph: 0.5 }],
      passages: [{ de: [2, 0.7, 1], a: [6, 0.5, 1], l: 10 }] } });
  /* un arc-en-ciel dans le ciel, et un looping qui passe devant le soleil */
  fou('nuages', { name: 'L\'Arc-en-Ciel', width: 15, lapEst: 37, speedGoal: 44, asph: [0xffffff, 0xf4f4ff], salle: { ciel: 'fouCiel' },
    plan: [[-210, -95, 28], [130, -95, 28], [210, -40, 24], [210, 40, 24], [130, 95, 28], [-210, 95, 28]],
    fou: { dit: 'Une route en arc-en-ciel, des sauts de nuage en nuage et un looping devant le soleil.',
      plis: [{ seg: 8, t: 'loop', R: 20, W: 20 }],
      trous: [{ seg: 0, f: 0.76, l: 26 }, { seg: 10, f: 0.5, l: 26 }], sauts: [{ seg: 0, f: 0.71, l: 37 }, { seg: 10, f: 0.385, l: 37 }],
      pieges: [{ k: 'va', forme: 'orage', how: 'orage', r: [1.5, 1.5], seg: 2, f: 0.5, A: 6, per: 5 }, { k: 'va', forme: 'orage', how: 'orage', r: [1.5, 1.5], seg: 6, f: 0.5, A: 6, per: 4.4, ph: 0.4 }],
      passages: [{ de: [2, 0.8, 1], a: [6, 0.2, 1], l: 10 }] } });
  /* un gruyère à traverser de part en part ; les œufs ont quitté leur boîte */
  fou('frigo', { name: 'Le Grand Frigo', width: 13, lapEst: 34, speedGoal: 44, asph: [0x9fc6d6, 0x93bccd], salle: { ciel: 'fouGivre' },
    plan: [[-200, -98, 26], [60, -98, 24], [110, -40, 22], [205, -40, 22], [205, 98, 26], [-70, 98, 22], [-120, 40, 22], [-200, 40, 26]],
    fou: { dit: 'La piste traverse un gruyère grand comme un immeuble. Évite les œufs qui roulent, et glisse sur le beurre.',
      tapis: [{ seg: 0, f: 0.68, l: 44, v: 9 }], trous: [{ seg: 14, f: 0.55, l: 20 }], sauts: [{ seg: 14, f: 0.38, l: 31 }],
      pieges: [{ k: 'va', forme: 'oeuf', how: 'oeuf', r: [1.6, 1.9], seg: 2, f: 0.5, A: 7, per: 4.6 }, { k: 'va', forme: 'oeuf', how: 'oeuf', r: [1.6, 1.9], seg: 6, f: 0.75, A: 7, per: 4, ph: 0.3 }, { k: 'va', forme: 'oeuf', how: 'oeuf', r: [1.6, 1.9], seg: 10, f: 0.5, A: 7, per: 5, ph: 0.6 }],
      passages: [{ de: [4, 0.5, 1], a: [6, 0.35, 1], l: 10 }] } });
  /* la route quitte le sol et roule sur le dos des livres, à la verticale */
  fou('biblio', { name: 'La Bibliothèque de Minuit', width: 13, lapEst: 37, speedGoal: 44, asph: [0x7c2f3c, 0x732a37], salle: { ciel: 'fouNuit' },
    plan: [[-215, -95, 28], [215, -95, 26], [215, -10, 24], [120, -10, 24], [120, 95, 26], [-215, 95, 28]],
    fou: { dit: 'La piste monte sur les rayonnages et roule sur le dos des livres, à la verticale.',
      plis: [{ seg: 8, t: 'rouli', H: 20, tours: [[0.05, 0], [0.26, 90], [0.74, 90], [0.95, 0]] }, { seg: 10, t: 'rouli', monts: [[0.05, 0], [0.28, 6], [0.5, 1], [0.72, 6], [0.95, 0]] }],
      trous: [{ seg: 0, f: 0.7, l: 24 }], sauts: [{ seg: 0, f: 0.665, l: 35 }],
      pieges: [{ k: 'presse', forme: 'livre', how: 'livre', seg: 0, f: 0.86, lat: 3.1, per: 2.8 }, { k: 'presse', forme: 'livre', how: 'livre', seg: 0, f: 0.93, lat: -3.1, per: 2.8, ph: 0.5 }, { k: 'presse', forme: 'livre', how: 'livre', seg: 6, f: 0.5, lat: 3.1, per: 3, ph: 0.3 }],
      passages: [{ de: [2, 0.2, 1], a: [4, 0.45, 1], l: 9 }] } });
  /* le balancier passe au ras du sol, la route se vrille au milieu d'une roue dentée */
  fou('horloge', { name: 'Le Cœur de l\'Horloge', width: 13, lapEst: 40, speedGoal: 44, asph: [0x8a6a42, 0x80623c], salle: { ciel: 'fouLaiton' },
    plan: [[-190, -95, 26], [190, -95, 26], [190, 95, 26], [70, 95, 24], [70, 10, 22], [-70, 10, 22], [-70, 95, 24], [-190, 95, 26]],
    fou: { dit: 'Un balancier géant passe au ras de la piste, et la route se vrille dans une roue dentée.',
      plis: [{ seg: 14, t: 'rouli', H: 9, tours: [[0.1, 0], [0.9, 360]] }],
      tapis: [{ seg: 4, f: 0.25, l: 34, x: 5 }, { seg: 12, f: 0.25, l: 34, x: -5 }], trous: [{ seg: 2, f: 0.5, l: 24 }], sauts: [{ seg: 2, f: 0.39, l: 35 }],
      pieges: [{ k: 'pendule', forme: 'balancier', r: [2.6, 1.4], seg: 0, f: 0.82, A: 8.5, per: 5 }, { k: 'presse', forme: 'pilon', seg: 8, f: 0.3, lat: 3.1, per: 2.4 }, { k: 'presse', forme: 'pilon', seg: 8, f: 0.55, lat: -3.1, per: 2.4, ph: 0.5 }, { k: 'presse', forme: 'pilon', seg: 8, f: 0.8, lat: 3.1, per: 2.4 }],
      passages: [{ de: [6, 0.35, -1], a: [10, 0.65, -1], l: 9 }] } });
  /* les dalles clignotent : toujours un côté solide, jamais le même */
  fou('arcade', { name: 'Pixel Panique', width: 14, lapEst: 37, speedGoal: 44, asph: [0x352a78, 0x2d2368], salle: { ciel: 'fouNeon' },
    plan: [[-210, -100, 26], [120, -100, 22], [120, -40, 22], [210, -40, 22], [210, 100, 26], [-40, 100, 22], [-40, 35, 22], [-210, 35, 24]],
    fou: { dit: 'Les dalles de la piste s\'allument et s\'éteignent. Un côté est toujours solide, mais jamais longtemps.',
      plis: [{ seg: 14, t: 'rouli', monts: [[0.06, 0], [0.16, 4], [0.28, 4], [0.38, 8], [0.52, 8], [0.72, 2], [0.8, 2], [0.94, 0]] }],
      trous: [{ seg: 8, f: 0.16, l: 24, cote: 1, per: 6 }, { seg: 8, f: 0.42, l: 24, cote: -1, per: 6, ph: 0.5 }, { seg: 8, f: 0.68, l: 24, cote: 1, per: 6 }, { seg: 12, f: 0.2, l: 20, cote: -1, per: 5 }, { seg: 12, f: 0.62, l: 20, cote: 1, per: 5, ph: 0.5 }, { seg: 0, f: 0.76, l: 22 }], sauts: [{ seg: 0, f: 0.71, l: 33 }],
      pieges: [{ k: 'va', forme: 'pixel', how: 'pixel', r: [2, 1], seg: 4, f: 0.5, A: 5, per: 4.4 }, { k: 'va', forme: 'pixel', how: 'pixel', r: [2, 1], seg: 0, f: 0.92, A: 5, per: 5, ph: 0.4 }, { k: 'presse', forme: 'bloc', seg: 6, f: 0.72, lat: 3, per: 2.8 }],
      passages: [{ de: [4, 0.6, 1], a: [6, 0.35, 1], l: 10 }] } });
}

/* ce qui bouge sur la piste. où(q, t, o) : place au temps t, en mètres → o.lat, o.h (hauteur), o.s (décalage le long de la route), o.on (il touche) ;
   r : demi-largeur et demi-longueur ; how : ce qui arrive à la voiture (Fun.hurt) */
const PIEGES = {
  ballon: { r: [2.2, 2.2], how: 'ballon', ou: (q, t, o) => { const u = TAU * (t / q.per + (q.ph || 0)); o.lat = q.A * Math.sin(u); o.s = 0; o.h = 2.3 + 1.6 * Math.abs(Math.sin(u * 2)); o.on = o.h < 3.3; o.tour = -o.lat / 2.3; } },
  /* ce qui tourne en rond sur la route : tasse de manège, toupie */
  tasse: { r: [1.9, 1.9], how: 'tasse', ou: (q, t, o) => { const u = TAU * (t / q.per + (q.ph || 0)); o.lat = (q.lat || 0) + q.A * Math.cos(u); o.s = (q.B || q.A) * Math.sin(u); o.h = 0; o.on = true; o.tour = -u * 2.3; } },
  /* ce qui traverse, aller et retour : fantôme, rat, manchot, méduse… (forme : son dessin ; how : ce qu'on dit) */
  va: { r: [1.2, 1.2], how: 'va', ou: (q, t, o) => { const u = TAU * (t / q.per + (q.ph || 0)); o.lat = (q.lat || 0) + q.A * Math.sin(u); o.s = 0; o.h = (q.h || 0) + (q.saut || 0) * Math.abs(Math.sin(u * 3)); o.on = Math.abs(o.lat) < 9; o.tour = 0; o.dir = Math.cos(u) > 0 ? 1 : -1; } },
  /* ce qui tombe d'en haut, d'un coup, puis remonte : presse, pilon */
  presse: { r: [3, 2], how: 'squash', large: 1, ou: (q, t, o) => { const u = (t / q.per + (q.ph || 0)) % 1; o.lat = q.lat || 0; o.s = 0; o.h = u < 0.5 ? 7 : u < 0.58 ? 7 * (1 - ((u - 0.5) / 0.08) ** 2) : u < 0.72 ? 0 : 7 * smooth01((u - 0.72) / 0.28); o.on = o.h < 1.6; o.tour = 0; } },
  /* ce qui roule le long de la route, à la rencontre des voitures (L mètres), puis recommence */
  boule: { r: [3, 3], how: 'boule', ou: (q, t, o) => { const u = (t / q.per + (q.ph || 0)) % 1; o.s = q.L * (0.5 - u); o.lat = q.A * Math.sin(TAU * u * (q.n || 1.5)); o.h = 0; o.on = u > 0.03 && u < 0.97; o.tour = -q.L * u; } },
  /* balancier : il passe d'un bord à l'autre */
  pendule: { r: [1.9, 1.5], how: 'pendule', ou: (q, t, o) => { const u = Math.sin(TAU * (t / q.per + (q.ph || 0))); o.lat = q.A * u; o.s = 0; o.h = 2.2 * u * u; o.on = o.h < 2; o.tour = u; } },
  /* jet qui sort du sol une partie du temps */
  geyser: { r: [2, 2], how: 'geyser', large: 1, ou: (q, t, o) => { const u = (t / q.per + (q.ph || 0)) % 1; o.lat = q.lat || 0; o.s = 0; o.h = 0; o.on = u < 0.42; o.tour = u; } }
};
/* ce que le jeu dit au joueur touché (Fun.hurt) */
const FOU_DIT = { ballon: 'Un ballon t\'a renversé !', tasse: 'Une tasse t\'a fait tourner !', va: 'Percuté !', meteore: 'Une météorite !', meduse: 'Piqué par une méduse !', fantome: 'Un fantôme t\'a fait peur !', manchot: 'Un manchot en glissade !', orage: 'Foudroyé par un nuage !', rat: 'Un rat t\'a coupé la route !', boule: 'La boule t\'a renversé !', pendule: 'Le balancier t\'a renversé !', geyser: 'Un jet t\'a soulevé !', oeuf: 'Un œuf t\'a renversé !', pixel: 'Un monstre de pixels !', livre: 'Un livre t\'a renversé !' };

const Fou = (() => {
  let def = null, tot = 0, Z = [], H = [], S = [], OB = [], PA = [], TA = [], mene = 0;
  const f = {}, on = () => !!(Track.def && Track.def.fou);

  /* ---------- le circuit, lu une fois ---------- */
  function lis() {
    if (def === Track.def && tot === Track.total) return; def = Track.def; tot = Track.total; Z = []; H = []; S = []; OB = []; PA = []; TA = []; if (!def || !def.fou) return;
    const F = def.fou, at = (i, k) => Track.wrap(segS(def, i, k));
    for (const p of F.plis || []) {          // toute la vraie ligne droite, sans les raccordements des virages
      const m = at(p.seg, 0.5), droit = (s) => Math.abs(Track.curvAt(Track.wrap(s))) < 1e-9; let a = 0, b = 0; while (a < 400 && droit(m - a - 1)) a++; while (b < 400 && droit(m + b + 1)) b++; a -= 3; b -= 3;
      const z = { p, s0: Track.wrap(m - a), len: a + b }; Track.frame(z.s0, f); Object.assign(z, { x: f.x, y: sol(z.s0), z: f.z, tx: Math.sin(f.th), tz: Math.cos(f.th), lx: f.lx, lz: f.lz }); table(z); Z.push(z);
    }
    for (const q of F.trous || []) H.push({ q, s0: at(q.seg, q.f), len: q.l, lo: q.cote > 0 ? 0 : -99, hi: q.cote < 0 ? 0 : 99 });
    for (const q of F.sauts || []) S.push({ s: at(q.seg, q.f), lat: q.lat || 0, w: q.w || Track.W - 0.6, run: q.l + 14, vol: q.l });
    for (const q of F.pieges || []) { const k = PIEGES[q.k]; OB.push({ q, k, r: q.r || k.r, how: q.how || k.how, s: at(q.seg, q.f), loin: 30 + (q.L || 0) / 2 }); }
    for (const q of F.tapis || []) TA.push({ q, s0: at(q.seg, q.f), len: q.l });
    for (const q of F.passages || []) PA.push(passage(at(q.de[0], q.de[1]), q.de[2], at(q.a[0], q.a[1]), q.a[2], q.l));
  }
  const sol = (s) => (Track.hasRelief || Track.bridge ? Track.elevAt(s) : 0);

  /* ---------- plier la route ---------- */
  /* table d'un pli, tous les mètres, dans le repère de la ligne droite (x en avant, y en haut, l à gauche) : 0-2 place, 3-5 avant, 6-8 gauche, 9-11 dessus, 12 courbure de la section */
  function table(z) {
    const n = z.len, P = [], p = z.p; z.n = n; z.T = new Float32Array((n + 1) * 13);
    if (p.t === 'loop') {
      const R = p.R, e = 0.9 * R, h = TAU * R - e, Lp = h + 2 * e, k = (s) => (s < e ? s / e : s > Lp - e ? (Lp - s) / e : 1) / R, C = [[0, 0]], d = 0.25; let fi = 0, x = 0, y = 0;
      for (let s = 0; s < Lp; s += d) { fi += k(s + d / 2) * d; x += Math.cos(fi - k(s) * d / 2) * d; y += Math.sin(fi - k(s) * d / 2) * d; C.push([x, y]); }
      const a = (n - x) / 2, tot2 = 2 * a + Lp, b = 0.16, K = (tot2 / n - 1) / (1 - b), pent = (u) => (u < b ? smooth01(u / b) : u > 1 - b ? smooth01((1 - u) / b) : 1); z.etire = tot2 / n;
      let s = 0; for (let i = 0; i <= n; i++) { const q = s - a; let c; if (q <= 0) c = [s, 0]; else if (q >= Lp) c = [a + x + q - Lp, 0]; else { const j = Math.min(C.length - 2, Math.floor(q / d)), t = q / d - j; c = [a + lerp(C[j][0], C[j + 1][0], t), Math.max(0, lerp(C[j][1], C[j + 1][1], t))]; }
        const W = (p.W || 16) / 2, l = q <= 0 ? -W * smooth01(clamp(s / a, 0, 1)) : q >= Lp ? W * smooth01(clamp((tot2 - s) / a, 0, 1)) : W * Math.sin(Math.PI * (clamp(q / Lp, 0, 1) - 0.5)); P.push([c[0], c[1], l, 0, 1, 0]); s += 1 + K * pent((i + 0.5) / n); }
      { const r = s - (1 + K * pent((n + 0.5) / n)), g = n / P[n][0]; if (Math.abs(r - tot2) > 2) console.warn('pli', def.id, r, tot2); for (const q of P) q[0] *= g; }
    } else {
      const cle = (K, u) => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return lerp(x, y, smooth01(clamp((u - a) / (b - a), 0, 1))); }, ang = (u) => (p.tours ? cle(p.tours, u) * Math.PI / 180 : 0), mt = (u) => (p.monts ? cle(p.monts, u) : 0), AX = p.H || 0;
      for (let i = 0; i <= n; i++) { const u = i / n, a = ang(u), q = smooth01(Math.min(1, Math.min(i, n - i) / 22)); P.push([i, AX * (1 - Math.cos(a)) + mt(u), AX * Math.sin(a), Math.sin(a), Math.cos(a), p.r ? q / p.r : 0]); }
    }
    for (let i = 0; i <= n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m = Math.hypot(...t); for (let k = 0; k < 3; k++) t[k] /= m; if (i < 1 || i >= n) { t[0] = 1; t[1] = t[2] = 0; }
      const l = [0, P[i][3], P[i][4]], d = l[1] * t[1] + l[2] * t[2]; for (let k = 0; k < 3; k++) l[k] -= d * t[k]; const q = Math.hypot(...l); for (let k = 0; k < 3; k++) l[k] /= q;
      z.T.set([P[i][0], P[i][1], P[i][2], t[0], t[1], t[2], l[0], l[1], l[2], l[1] * t[2] - l[2] * t[1], l[2] * t[0] - l[0] * t[2], l[0] * t[1] - l[1] * t[0], P[i][5]], i * 13);
    }
  }
  /* repère plié à u mètres de l'entrée et v en travers → E : place (0-2), avant (3-5), gauche (6-8), dessus (9-11), dans le monde */
  const E = new Float64Array(12), B = new Float64Array(13);
  function repere(z, u, v) {
    u = clamp(u, 0, z.n); const i = Math.min(z.n - 1, Math.floor(u)), t = u - i, T = z.T; for (let k = 0; k < 13; k++) B[k] = T[i * 13 + k] * (1 - t) + T[i * 13 + 13 + k] * t;
    const c = B[12]; let a = v, h = 0, cs = 1, sn = 0; if (c > 1e-5) { cs = Math.cos(c * v); sn = Math.sin(c * v); a = sn / c; h = (1 - cs) / c; }
    const w = (o, x, y, l) => { E[o] = x * z.tx + l * z.lx; E[o + 1] = y; E[o + 2] = x * z.tz + l * z.lz; }, m = (x, y) => 1 / (Math.hypot(B[x], B[x + 1], B[x + 2]) || 1) * (y || 1), L = m(6), N = m(9), A = m(3);
    w(0, B[0] + B[6] * a + B[9] * h, B[1] + B[7] * a + B[10] * h, B[2] + B[8] * a + B[11] * h); E[0] += z.x; E[1] += z.y; E[2] += z.z;
    w(3, B[3] * A, B[4] * A, B[5] * A); w(6, B[6] * L * cs + B[9] * N * sn, B[7] * L * cs + B[10] * N * sn, B[8] * L * cs + B[11] * N * sn); w(9, B[9] * N * cs - B[6] * L * sn, B[10] * N * cs - B[7] * L * sn, B[11] * N * cs - B[8] * L * sn); return E;
  }
  const zone = (s) => { for (const z of Z) if (Track.wrap(s - z.s0) <= z.len) return z; return null; };
  /* point de la route, comme il se voit : s, lat, hauteur au-dessus de la route → [x, y, z] */
  function at(s, lat, h) {
    lis(); s = Track.wrap(s); const z = zone(s); if (z) { repere(z, Track.wrap(s - z.s0), lat); return [E[0] + E[9] * h, E[1] + E[10] * h, E[2] + E[11] * h]; }
    Track.frame(s, f); return [f.x + f.lx * lat, sol(s) + h, f.z + f.lz * lat];
  }
  /* dessus de la route à cet endroit */
  const haut = (s, lat) => { const z = zone(Track.wrap(s)); if (!z) return [0, 1, 0]; repere(z, Track.wrap(s - z.s0), lat || 0); return [E[9], E[10], E[11]]; };
  /* un point à plat est-il au-dessus d'une zone pliée ? → zone, et UV (u, v) */
  const UV = [0, 0], LARGE = 9;
  function dans(x, z) { for (const q of Z) { const dx = x - q.x, dz = z - q.z, u = dx * q.tx + dz * q.tz; if (u < -0.5 || u > q.len + 0.5) continue; const v = dx * q.lx + dz * q.lz; if (Math.abs(v) > Track.HW + LARGE) continue; UV[0] = u; UV[1] = v; return q; } return null; }
  /* matrice qui amène ce qui est posé à plat en (x, z) à sa place pliée, d'un bloc */
  const MA = new THREE.Matrix4(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
  function plie(x, z, o) {
    const q = dans(x, z); if (!q) return null; repere(q, UV[0], UV[1]);
    M1.set(E[3], E[9], E[6], E[0], E[4], E[10], E[7], E[1], E[5], E[11], E[8], E[2], 0, 0, 0, 1); M2.set(q.tx, 0, q.tz, -(x * q.tx + z * q.tz), 0, 1, 0, -q.y, q.lx, 0, q.lz, -(x * q.lx + z * q.lz), 0, 0, 0, 1); return o.multiplyMatrices(M1, M2);
  }
  /* juste avant chaque image (principale, rétroviseur, écran partagé) : les voitures, les objets et la caméra prennent leur place pliée. Rien n'est gardé : Three.js recalcule tout à l'image suivante */
  const VP = new THREE.Vector3(), VC = new THREE.Vector3(), VU = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q1 = new THREE.Matrix4(), Q2 = new THREE.Matrix4(), MC = new THREE.Matrix4();
  const pousse = (o, m) => o.traverse((x) => { x.matrixWorld.premultiply(m); if (x.isSkinnedMesh && x.bindMode === 'attached') x.bindMatrixInverse.copy(x.matrixWorld).invert(); });          // roues à os : leur repère inverse suit, sinon elles restent à plat
  function avant(r, scene, cam) {
    if (!Z.length || !on()) return; const G = Game, cars = G.cars || [];
    for (const c of cars) if (c.group.visible && plie(c.group.position.x, c.group.position.z, MA)) pousse(c.group, MA);
    for (const o of Fun.objets()) if (o.visible && plie(o.position.x, o.position.z, MA)) pousse(o, MA);
    const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14]; let c = null, bd = 1e9;
    for (const o of [G.player, Replay.on.v ? Replay.P.fcar : null].concat(Duo.on ? cars.slice(0, 4) : [])) { if (!o || !o.group) continue; const g = o.group.position, d = Math.hypot(g.x - x, g.z - z); if (d < bd) { bd = d; c = o; } } if (!c) return;
    const g = c.group.position;
    if (bd < 4.2) { if (plie(g.x, g.z, MA)) cam.matrixWorld.premultiply(MA); else return; }          // vue fixée à la voiture : elle tourne avec elle
    else {
      const a = plie(x, z, MA); VC.set(x, y, z); VU.copy(UP); if (a) { VC.applyMatrix4(MA); VU.transformDirection(MA); }
      const b = plie(g.x, g.z, MA); VP.set(g.x, g.y + 1, g.z); MC.lookAt(Q0.set(x, y, z), VP, UP); if (b) { VP.applyMatrix4(MA); VU.add(V0.copy(UP).transformDirection(MA)).normalize(); } if (!a && !b) return;
      Q2.lookAt(VC, VP, VU); Q1.copy(MC).transpose(); Q2.multiply(Q1); Q1.extractRotation(cam.matrixWorld); Q2.multiply(Q1); cam.matrixWorld.copy(Q2).setPosition(VC);
    }
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  }
  const Q0 = new THREE.Vector3(), V0 = new THREE.Vector3();
  const pose = (scene) => { lis(); scene.onBeforeRender = on() && Z.length ? avant : () => {}; };
  /* particules (FX.smoke) : place et vitesse pliées ; rend faux si rien n'est à plier */
  const PT = [0, 0, 0, 0, 0, 0];
  function bouffee(x, y, z, vx, vy, vz) { if (!Z.length || !on() || !plie(x, z, MA)) return null; VP.set(x, y, z).applyMatrix4(MA); const e = MA.elements; PT[0] = VP.x; PT[1] = VP.y; PT[2] = VP.z; PT[3] = e[0] * vx + e[4] * vy + e[8] * vz; PT[4] = e[1] * vx + e[5] * vy + e[9] * vz; PT[5] = e[2] * vx + e[6] * vy + e[10] * vz; return PT; }
  const ombre = (m) => { if (Z.length && on() && plie(m.elements[12], m.elements[14], MA)) m.premultiply(MA); return m; };

  /* ---------- passages secrets ---------- */
  function passage(sa, ca, sb, cb, l) {
    const HW = Track.HW, a = Track.frame(sa, {}), b = Track.frame(sb, {}), A = [a.x + a.lx * ca * (HW - 0.5), a.z + a.lz * ca * (HW - 0.5)], D = [b.x + b.lx * cb * (HW - 2.5), b.z + b.lz * cb * (HW - 2.5)], k = Math.hypot(A[0] - D[0], A[1] - D[1]) * 0.45;
    const dir = (g, c, m) => { const x = Math.sin(g.th) * m + g.lx * c, z = Math.cos(g.th) * m + g.lz * c, n = Math.hypot(x, z); return [x / n, z / n]; }, da = dir(a, ca, 0.9), db = dir(b, -cb, 0.9), P = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t, q = (j) => u * u * u * A[j] + 3 * u * u * t * (A[j] + da[j] * k) + 3 * u * t * t * (D[j] - db[j] * k) + t * t * t * D[j]; P.push([q(0), q(1)]); }
    let L = 0; P[0].push(0); for (let i = 1; i <= 40; i++) P[i].push(L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { sa, ca, sb, cb, l, P, L, y0: sol(sa), y1: sol(sb) };
  }
  function suit(G, c, dt) {
    const p = PA[c.fpg - 1]; if (!p) { c.fpg = 0; return; } const v = clamp(Math.hypot(c.vx, c.vz), 20, 34); c.fpu += v * dt; let i = 1; while (i < 40 && p.P[i][2] < c.fpu) i++;
    const a = p.P[i - 1], b = p.P[i], n = b[2] - a[2], t = clamp((c.fpu - a[2]) / n, 0, 1), dx = (b[0] - a[0]) / n, dz = (b[1] - a[1]) / n; c.x = lerp(a[0], b[0], t) - dx * v * dt; c.z = lerp(a[1], b[1], t) - dz * v * dt; c.vx = dx * v; c.vz = dz * v; c.th = Math.atan2(dx, dz); c.w = c.sb = c.sd = 0; c.steer = 0; c.brk = 0; c.fdir = c.fvs = 0;
    if (c.fpu >= p.L) { c.fpg = 0; Track.project(c.x, c.z, c.pj, p.sb); if (c === G.player) { Fun.boost(c, 0.9); Sound.beep(660, 0.1, 0.2); Sound.beep(990, 0.2, 0.18); } }
  }
  const ouverture = (s, cote) => PA.some((p) => p.ca === cote && Math.abs(Track.wrapDelta(s, p.sa)) < p.l / 2 || p.cb === cote && Math.abs(Track.wrapDelta(s, p.sb)) < p.l / 2);

  /* ---------- un pas de course, pour chaque voiture de cet appareil (Fun.step) ---------- */
  const CHUTE = 1.35, o = { lat: 0, h: 0, s: 0, on: false, tour: 0 };
  const ouvert = (h, t) => (h.q.per ? (((t == null ? Game.time : t) / h.q.per + (h.q.ph || 0)) % 1) < 0.5 : !h.q.tour || mene >= h.q.tour);          // mene : tour du meneur
  const vide = (s, lat) => { for (const h of H) if (Track.wrap(s - h.s0) < h.len && lat > h.lo + 0.6 && lat < h.hi - 0.6 && ouvert(h)) return h; return null; };          // 60 cm de grâce : une roue dans le vide ne suffit pas
  function pas(G) { if (!on()) return; lis(); let d = 0; for (const c of G.cars) if (!c.absent && !c.gone && c.dist > d) d = c.dist; mene = Math.floor(d / Track.total) + 1; }
  function voiture(G, c, dt) {
    if (!on() || c.net) return; const p = c === G.player;
    if (c.fpg) { suit(G, c, dt); return; }
    if (c.fxt > 0) {          // tombée dans le vide : elle disparaît, puis revient juste après
      c.fxt -= dt; c.thr = 0; c.steer = 0; c.brk = 0; const k = Math.exp(-1.2 * dt); c.vx *= k; c.vz *= k; if (c.fxt > 0) return; c.fxt = 0; const s = c.fxs; Track.frame(s, f); c.x = f.x; c.z = f.z; c.th = f.th; c.vx = Math.sin(f.th) * 12; c.vz = Math.cos(f.th) * 12; c.w = c.sb = c.sd = 0; c.fh = c.fhv = 0; Track.project(c.x, c.z, c.pj, s); c.visInit = false; c.fim = 2; c.fgh = 1.6; if (p) ChaseCam.snap(); return;
    }
    if (c.fh < 0.1 && !c.frp) { const h = vide(c.pj.s, c.pj.lat); if (h) { c.fxt = CHUTE; c.fxs = Track.wrap(h.s0 + h.len + 9); c.fgh = CHUTE + 1; c.fdir = c.fvs = c.fch = c.fbT = 0; if (p) { G.toast(T('Tombé ! On te remonte'), 1500); Sound.beep(300, 0.25, 0.2); Sound.beep(180, 0.4, 0.2); } return; } }
    if (c.fh < 0.1) for (const t of TA) if (Track.wrap(c.pj.s - t.s0) < t.len) { const a = (t.q.v || 0) * dt, b = (t.q.x || 0) * dt; c.x += Math.sin(c.pj.th) * a + c.pj.lx * b; c.z += Math.cos(c.pj.th) * a + c.pj.lz * b; }
    for (let i = 0; i < PA.length; i++) { const q = PA[i]; if (c.pj.lat * q.ca > Track.HW - 1.5 && Math.abs(Track.wrapDelta(c.pj.s, q.sa)) < q.l / 2 && c.vf > 4 && (c.vx * c.pj.lx + c.vz * c.pj.lz) * q.ca > 2.5) { c.fpg = i + 1; c.fpu = 0; if (p) G.toast(T('Passage secret !'), 1600); return; } }
    if (c.fim > 0 || c.fgh > 0) return;
    for (const b of OB) { if (Math.abs(Track.wrapDelta(c.pj.s, b.s)) > b.loin) continue; b.k.ou(b.q, G.time, o); if (!o.on || Math.abs(Track.wrapDelta(c.pj.s, b.s) - o.s) > b.r[1] + c.hl || Math.abs(c.pj.lat - o.lat) > b.r[0] + c.hw * 0.8 || c.fh > o.h + b.r[0]) continue; Fun.hurt(c, b.how, null); break; }
  }
  /* adversaires : se ranger du côté libre (10-ai.js) */
  function bornes(s, v, B) {
    if (!on()) return false; let vu = false; const HW = Track.HW;
    const serre = (lo, hi) => { if (HW - hi > lo + HW) B.lo = Math.max(B.lo, Math.min(hi + 1.4, HW - 1.3)); else B.hi = Math.min(B.hi, Math.max(lo - 1.4, 1.3 - HW)); vu = true; };
    let pr = null, pd = 1e9;          // le vide le plus proche seulement : deux vides de côtés opposés ne laisseraient aucune place
    for (const h of H) { if (h.lo < -50 && h.hi > 50) continue; const d = Track.wrapDelta(h.s0, s); if (d >= pd || d > 3 * v + 15 || d < -h.len - 3 || ![0, h.len].some((e) => ouvert(h, Game.time + Math.max(0, d + e) / Math.max(8, v)))) continue; pr = h; pd = d; }
    if (pr) serre(Math.max(-HW, pr.lo) - (pr.lo > -50 ? 1.4 : 0), Math.min(HW, pr.hi) + (pr.hi < 50 ? 1.4 : 0));
    for (const b of OB) { const d = Track.wrapDelta(b.s, s); const L = (b.q.L || 0) / 2; if (d < -3 - L || d > 2.2 * v + 8 + L) continue; const qd = b.q.L ? 0 : Math.max(0, d) / Math.max(8, v); b.k.ou(b.q, Game.time + qd, o); if (L && (d + o.s < -3 || d + o.s > 3 * v + 8)) continue; if (b.r[0] < HW * 0.8 && (o.on || b.k.large)) serre(o.lat - b.r[0], o.lat + b.r[0]); }
    return vu;
  }
  /* l'image d'une voiture qui tombe */
  const chute = (c) => { const t = CHUTE - c.fxt; return c.fxt > 0 ? 13 * t * t : 0; };
  const libre = (s, m) => !zone(Track.wrap(s)) && !H.some((h) => { const u = Track.wrapDelta(s, h.s0); return u > -m && u < h.len + m; });          // pas de boîte ni de tapis au-dessus d'un vide
  const ouvreVide = (s) => H.some((h) => h.lo < -50 && h.hi > 50 && !h.q.tour && Track.wrap(s - h.s0) < h.len), trouA = (s, lat) => { for (const h of H) if (Track.wrap(s - h.s0) < h.len && lat > h.lo && lat < h.hi) return h; return null; };
  const plat = (s) => { const a = haut(s - 4, 0), b = haut(s + 5, 0); return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };          // 1 : la route y est plane
  return { plat, ouvreVide, trouA, on, lis, at, haut, zone, plie, pose, bouffee, ombre, pas, voiture, bornes, chute, libre, ouverture, ouvert, vide, get mene() { return mene; }, get plis() { lis(); return Z; }, get trous() { lis(); return H; }, get sauts() { lis(); return S; }, get pieges() { lis(); return OB; }, get passages() { lis(); return PA; }, get tapis() { lis(); return TA; }, lune: () => on() && !!Track.def.fou.lune };
})();

Object.assign(I18N.en, {
  'Foudroyé par un nuage !': 'Zapped by a cloud!', 'La Banquise Folle': 'The Crazy Ice Floe', 'Un toboggan de glace qui te colle d\'un mur à l\'autre, puis la banquise qui se casse sous tes roues.': 'An ice chute that throws you from wall to wall, then the floe breaks up under your wheels.', 'Les Toits de Hauteville': 'The Hauteville Rooftops', 'On saute d\'immeuble en immeuble, avec la rue soixante-dix mètres plus bas. Prends de l\'élan.': 'Jump from building to building, with the street seventy metres below. Take a run-up.', 'Les Égouts Radieux': 'The Glowing Sewers', 'Le grand tuyau se parcourt sur les parois : à gauche, à droite, et un tour complet.': 'Drive the big pipe on its walls: left, right, and one full turn.', 'Le Temple de Zamoa': 'The Temple of Zamoa', 'Dans le couloir du temple, de grosses boules de pierre roulent droit sur toi.': 'In the temple corridor, huge stone balls roll straight at you.', 'L\'Arc-en-Ciel': 'The Rainbow', 'Une route en arc-en-ciel, des sauts de nuage en nuage et un looping devant le soleil.': 'A rainbow road, jumps from cloud to cloud and a loop in front of the sun.',
  'Le Grand Frigo': 'The Giant Fridge', 'La piste traverse un gruyère grand comme un immeuble. Évite les œufs qui roulent, et glisse sur le beurre.': 'The track goes through a cheese as big as a building. Dodge the rolling eggs and slide on the butter.', 'La Bibliothèque de Minuit': 'The Midnight Library', 'La piste monte sur les rayonnages et roule sur le dos des livres, à la verticale.': 'The track climbs the bookshelves and runs sideways along the spines of the books.', 'Le Cœur de l\'Horloge': 'The Heart of the Clock', 'Un balancier géant passe au ras de la piste, et la route se vrille dans une roue dentée.': 'A giant pendulum sweeps across the track, and the road twists inside a cogwheel.', 'Pixel Panique': 'Pixel Panic', 'Les dalles de la piste s\'allument et s\'éteignent. Un côté est toujours solide, mais jamais longtemps.': 'The track tiles switch on and off. One side is always solid, but never for long.',
  'La Chambre Géante': 'The Giant Bedroom', 'Tombé ! On te remonte': 'You fell! Lifting you back', 'Passage secret !': 'Secret passage!', 'Un ballon t\'a renversé !': 'A ball knocked you over!',
  'Un looping en plastique, le dessous du lit, et un tube en carton qui ne mène pas n\'importe où.': 'A plastic loop, the underside of the bed, and a cardboard tube that leads somewhere useful.',
  'Un vrai grand huit, avec sa montée, sa chute et sa vrille. Des tasses tournent en pleine route.': 'A real roller coaster, with its climb, its drop and its corkscrew. Teacups spin in the middle of the road.',
  'Presque pas de gravité, des sauts au-dessus du vide, et un anneau qui te fait rouler la tête en bas.': 'Almost no gravity, jumps over the void, and a ring that has you driving upside down.',
  'On entre par la bouche d\'une baleine, on ressort sous sa queue. Attention aux méduses.': 'Drive in through a whale\'s mouth and out under its tail. Watch out for jellyfish.',
  'Les tapis roulants te poussent sur le côté, les presses tombent en cadence, et la crème fait des vagues.': 'Conveyor belts push you sideways, presses slam down in rhythm, and the cream makes waves.',
  'La piste traverse la salle de bal au plafond, pendant que les fantômes dansent en bas.': 'The track crosses the ballroom on its ceiling, while ghosts dance below.',
  'La piste tremble, puis s\'effondre dans la lave. Chaque tour, il en reste un peu moins.': 'The track shakes, then collapses into the lava. Every lap, there is a little less of it.'
});
/* Game.setTrack → buildWorld : le décor arrive avec son fichier ; en attendant (écran de chargement), rien */
function batirFou(parent) {
  if (Paquets.pret('fous')) return LieuxFous.world(parent);
  Arbres.reset(); Cones.reset(); PitPaint.reset(); Barriers.build(PitLayout.want.disc); const id = Track.id; Paquets.charge('fous').then(() => { if (Track.id === id && !Game.fond) Game.refaitDecor(); }); return { world: parent };
}
