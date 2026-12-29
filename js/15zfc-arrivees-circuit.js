'use strict';
/* =====================================================================
   LES ARRIVÉES SUR CIRCUIT : formules, Grand Prix, électrique, GT, endurance, hypercars, tourisme, poids lourds
   Une fiche par sport ; le format est en tête de 15zfb-arrivees.js, le moteur dans 15zfa-podium.js, les meubles dans 06n-fete-lieux.js.
   ===================================================================== */
{
  const PI = Math.PI, xm = (C, L) => L[C.mi];          // la phrase de ta place
  /* les marches et leurs trois pilotes : place, hauteur, orientation ; suite(i, moi) : leurs gestes */
  const trio = (C, X, H, z, suite, o) => [0, 1, 2].map((i) => Object.assign({ x: X[i], y: H[i], z, yaw: [0, 0.1, -0.1][i], suite: suite(i, i === C.mi) }, o && o(i)));
  /* le public debout sur la piste, devant la scène : entre deux distances, une allée au milieu si on veut */
  const parterre = (w, z0, z1, allee) => (i, r) => { let x = (r() * 2 - 1) * w; if (allee && Math.abs(x) < allee) x = Math.sign(x || 1) * (allee + r() * (w - allee)); return [x, z0 + r() * (z1 - z0), PI]; };

  Object.assign(ARRIVEES, {
    /* ---------- FORMULE RÉGIONALE : podium pliant devant les camions, jus pétillant, l'équipe te lance en l'air, photo du club ---------- */
    freg: {
      titre: 'LE PODIUM DU PADDOCK', T: 20.5, prix: 'coupe', bout: 'jus', gouttes: [0xffe08a, 0xfff2c4, 0xffffff],
      decor(K, C) {
        const w = Math.min(C.demi, 9), n = T('FORMULE RÉGIONALE');
        K.camion(-w + 1.5, -3.4, 0.3, { c1: 0xf0f2f5, c2: C.pal.c1, txt: T('ÉCURIE {n}', { n: C.me.num }) }); K.camion(w - 1.6, -4.2, -0.36, { c1: 0x24406e, c2: 0xe9c23a, txt: n, ft: 0xffffff }); K.camion(-w * 0.2 + 5.2, -13, -0.1, { c1: 0xc9372c, c2: 0xf0f2f5, txt: n, ft: 0xffffff });
        K.fond(3.6, 2.35, 0, 0.28, -1.15, 0, { titre: n, bt: 0x24406e, marques: C.pal.logos.concat([4, 9, 12]) }); for (const s of [-1, 1]) K.bar([s * 1.75, 0, -1.25], [s * 1.75, 2.6, -1.25], 0.03, 0xb9bfc8);
        /* podium pliant : plateaux d'aluminium sur des pieds croisés */
        const al = K.mat(0xc9ced6, 0.35, 0.8), H = [0.5, 0.34, 0.24], X = [0, -1.0, 1.0]; for (let i = 0; i < 3; i++) { K.box(0.94, 0.05, 0.94, X[i], H[i] - 0.025, 0, 0x2b2f38); K.box(0.98, 0.07, 0.98, X[i], H[i] - 0.06, 0, al); for (const e of [-1, 1]) { K.bar([X[i] - 0.42, 0, e * 0.42], [X[i] + 0.42, H[i] - 0.07, e * 0.42], 0.016, al); K.bar([X[i] + 0.42, 0, e * 0.42], [X[i] - 0.42, H[i] - 0.07, e * 0.42], 0.016, al); } K.sign(0.36, H[i] * 0.7, X[i], H[i] * 0.46, 0.492, 0, { bg: 0x24406e, fg: [0xffd23f, 0xeef1f5, 0xe09a5c][i], txt: String(i + 1), font: '900 ', k: 0.95 }); }
        K.barriere(-2.75, 1.7, PI / 2 + 0.12, 2.4); K.barriere(-2.45, 4.0, PI / 2 + 0.12, 2.0); K.pneus(2.05, 0, -0.9, 4, 0.3); K.pneus(2.65, 0, -0.75, 3, 0.3); K.cone(-1.75, 0.9, 0.8); K.cone(1.75, 0.95, 0.8);
        K.table(2.9, 0.2, -0.5, 1.4, 0xf4f5f7); for (let i = 0; i < 8; i++) K.cyl(0.03, 0.025, 0.1, 2.45 + (i % 4) * 0.13, 0.815, 0.12 + (i >> 2) * 0.16 - (i % 4) * 0.02, 0xf0d28a); K.fanions([-w + 1.8, 4.1, -3], [w - 2, 4.1, -3.6], 30, 0.6, [0x24406e, 0xffffff, 0xe9c23a], 0.26);
      },
      gens(C) {
        const E = [[-0.5, 1.72, 0.15], [0.5, 1.72, -0.15], [-0.45, 2.88, PI - 0.15], [0.45, 2.88, PI + 0.15]], lance = (i, d) => [[d, 'applaudit', { x: E[i][0], z: E[i][1], va: 1, yaw: E[i][2], rire: 1 }], [10.6, 'leve', { large: 0.24, rire: 1, crie: 0.5, vise: 'moi' }]], P = [[-1.35, 1.35], [1.35, 1.4], [-2.0, 1.3], [2.0, 1.3], [-0.72, 0.75], [0.72, 0.75]], pose = (i, g, o) => [15, g, Object.assign({ x: P[i][0], z: P[i][1], yaw: 0, rire: 1, vise: null, pris: null }, o)];
        return [
          equipier(C, 0, 2.2, 2.3, -2.5, [[0, 'tablette', { rire: 0.5 }], [3.2, 'applaudit', { rire: 1 }], ...lance(0, 9.5), pose(0, 'epaule', { cote: 'L' })], { id: 'chef', role: 'chef' }),
          equipier(C, 1, 1.65, 2.75, -2.6, [[0, 'applaudit', { rire: 0.8 }], [6.3, 'acclame', { rire: 1, saut: 0.05 }], ...lance(1, 9.6), pose(1, 'pouce')], { id: 'meca', role: 'meca' }),
          equipier(C, 3, 2.75, 1.85, -2.2, [[0, 'poing', { rire: 0.9 }], [4, 'applaudit', { rire: 1 }], ...lance(2, 9.4), pose(2, 'bras_croises')], { id: 'meca2', role: 'meca' }),
          equipier(C, 5, 3.2, 2.5, -2.3, [[0, 'applaudit', { rire: 0.7 }], ...lance(3, 9.5), pose(3, 'poing')], { id: 'meca3', role: 'meca', plus: 1 }),
          quelquun(Toi.mere(C.look), -3.35, 1.35, 1.25, [[0, 'main_coeur', { rire: 0.9, haut: 0.4 }], [4, 'applaudit', { haut: 1, rire: 1 }], [10.6, 'mains_tete', { rire: 0.6, haut: 1, crie: 0.5 }], [13, 'applaudit', { rire: 1 }], pose(4, 'main_coeur')], { id: 'mere', role: 'mere' }),
          quelquun(Toi.pere(C.look), -3.25, 2.15, 1.45, [[0, 'tient_devant', { y: 0.12, large: 0.09, pris: 'tel', rire: 0.8 }], [9, 'poing', { pris: null, rire: 1 }], pose(5, 'epaule', { cote: 'R' })], { id: 'pere', role: 'pere' }),
          proche('presse', 2, 1.25, 1.0, -0.9, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.7 }], [4.4, 'applaudit', { pris: null, rire: 0.6 }], [9, 'repos', { x: 4.2, z: 1.2, yaw: -1.4 }]], { id: 'speaker', role: 'speaker' })
        ];
      },
      pilotes(C) {
        return trio(C, [0, -1.0, 1.0], [0.5, 0.34, 0.24], 0, (i, moi) => { const S = [[0, 'salue', { rire: 0.9 }], [2.4 + i * 0.2, 'tient_devant', { pris: 'prix', regarde: 1, large: 0.12, rire: 0.9 }], [3.9 + i * 0.2, 'leve', { pris: 'prix', large: 0.13, rire: 1, crie: 0.4 }], [6.4, 'secoue', { pris: 'bout', rire: 1 }], [7.3, 'arrose', { pris: 'bout', jet: 1, rire: 1, crie: 0.5, yaw: [0.1, 0.8, -0.8][i] }]];
          if (moi) S.push([10.4, 'lance', { x: 0, z: 2.3, y: 1.05, yaw: PI / 2, rire: 1, crie: 0.9, haut: 1, pris: null, anime: (u, a) => { a.y = 1.02 + Math.abs(Math.sin(u * 2.7)) * 0.62; } }]); else S.push([10.1, 'applaudit', { yaw: 0, pris: null, rire: 0.9 }]);
          S.push([15, moi ? 'leve' : 'tient_devant', { x: [0, -0.75, 0.75][moi ? 0 : i < C.mi ? i + 1 : i], z: 1.95, yaw: 0, pris: 'prix', large: 0.12, rire: 1 }]); return S; }, (i) => ({ prixAu: [[0, -1, 1][i] + 0.3, [0.5, 0.34, 0.24][i], 0.28], casqueAu: [[0, -1, 1][i] - 0.3, [0.5, 0.34, 0.24][i], -0.22, [0.3, 0.7, -0.4][i]] }));
      },
      voitures: (C) => [{ i: 0, x: Math.min(C.demi, 9) - 3.2, z: 2.6, yaw: -0.9 }],
      cams: (C) => [{ t: 0, de: [-3.6, 1.9, 9.6], a: [-1.7, 1.6, 7.6], vers: [0.2, 1.35, -1], fov: 44 }, { t: 3.6, sujet: 'moi', de: [0.8, 0.95, 2.7], a: [0.4, 1.15, 2.2], vers: [0, 1.36, 0], fov: 38 }, { t: 6.2, de: [-0.9, 0.95, 4.6], a: [0.3, 1.1, 4.1], vers: [0, 1.3, 0], fov: 46 }, { t: 10.4, de: [2.4, 1.15, 6.6], a: [1.0, 0.95, 6.2], vers: [0, 1.95, 2.2], fov: 46 }, { t: 15, de: [0.1, 1.5, 6.9], a: [0.1, 1.5, 6.6], vers: [0, 1.12, 1], fov: 38, fixe: 1 }],
      photo: { t: 16.4, d: 3.2, txt: (C) => T('Formule régionale') + ' · ' + C.lieu },
      dit(C) {
        const n = prenomDe(C.me); C.dit(0.5, T('Au micro'), n ? xm(C, [T('Victoire de {n} ! Le paddock est pour toi !', { n }), T('{n}, deuxième ! À une marche du sommet !', { n }), T('{n} monte sur le podium, à la troisième place !', { n })]) : xm(C, [T('Et la victoire ! Le paddock est pour toi !'), T('Deuxième ! À une marche du sommet !'), T('Troisième, et sur le podium !')]));
        C.dit(4.4, '', ''); C.dit(6.6, T('Ta mère'), T('C\'est du jus de pomme, rassurez-moi ?')); C.dit(9.6, '', ''); C.dit(10.7, T('Ton ingénieure'), T('Un, deux, trois… et on rattrape !')); C.dit(14, '', ''); C.dit(15.1, T('Le photographe du club'), T('Tout le monde se serre. On ne bouge plus !')); C.dit(16.3, '', '');
      },
      retour: { voix: 'Ton ingénieure', qui: ['chef', 'meca', 'pere'], meuble(K, C) { const w = Math.min(C.demi, 7.5); K.camion(-w + 0.4, -3.2, 0.28, { c1: 0xf0f2f5, c2: C.pal.c1, txt: T('ÉCURIE {n}', { n: C.me.num }) }); K.barnum(-w + 3.2, -3.6, 0.2, 3, 2.6, 2.4, C.pal.c1, 0xf0f2f5, null); K.pneus(-w + 3.0, 0, -3.4, 4, 0.3); K.outils(-w + 4, -3.6, 0.3); } }
    },

    /* ---------- FORMULE ESPOIRS : le podium officiel est posé sous le balcon des grands ; un patron de Grand Prix te regarde d'en bas ---------- */
    fesp: {
      titre: 'SOUS LE BALCON DES GRANDS', T: 21, prix: 'coupe', bout: 'eau', gouttes: [0xdff2ff, 0xffffff],
      decor(K, C) {
        K.balcon(0, -5.4, 13, 4.2, 3.4, { txt: T('GRAND PRIX'), b: 0x101a30, H: 3.2 }); K.fond(9, 2.7, 0, 4.2, -6.85, 0, { titre: T('GRAND PRIX'), bt: 0x101a30, bg: 0xe9edf2, marques: [1, 6, 11, 16, 20], n: 7 }); K.marches([[0, 0.45, 1.5, 0xffd23f], [-1.6, 0.3, 1.5, 0xcfd6e0], [1.6, 0.2, 1.5, 0xd68b4f]], 4.2, -5.6);
        K.plancher(6.6, 0.55, 2.7, 0, -0.7, { t: 0x1d3f9e, j: 0x122a6b, marche: 1 }); K.fond(5.6, 2.45, 0, 0.55, -1.9, 0, { titre: T('FORMULE ESPOIRS'), bt: 0x1d3f9e, marques: C.pal.logos.concat([2, 7, 13]) }); K.marches([[0, 0.48, 1.05, 0xffd23f], [-1.1, 0.32, 1.05, 0xcfd6e0], [1.1, 0.2, 1.05, 0xd68b4f]], 0.55, -0.75, { c: 0xf4f6fa, t: 0x1d3f9e });
        for (const s of [-1, 1]) { K.barriere(s * 3.4, 1.4, 0.1 * s, 2.2); K.barriere(s * 5.7, 1.25, 0.05 * s, 2.2); for (let i = 0; i < 3; i++) K.box(0.05, 0.6, 0.05, s * 3.05, 0.85, -1.7 + i * 0.9, 0xc9ced6); }
        for (let i = 0; i < 3; i++) K.box(0.8, 0.5, 0.6, -4.6 + i * 0.2, 0.25 + i * 0.52, -2.6, K.mat(0x1c1f26, 0.7)); K.outils(4.6, -2.7, -0.4);
      },
      foule: (C) => [{ n: 46, fin: 1, place: (i, r) => { const s = i & 1 ? 1 : -1; return [s * (4.1 + r() * 4), 2.2 + r() * 2.6, PI + s * 0.3]; }, tel: 0.3 }],
      gens(C) {
        return [
          proche('recruteur', 4, 1.25, 3.3, PI + 0.3, [[0, 'bras_croises', { rire: 0.25 }], [8.6, 'applaudit', { rire: 0.6, v: 5 }], [10.8, 'tend', { x: 0.62, z: 3.1, yaw: -1.4, pris: 'carte', rire: 0.6 }], [15.2, 'poignee', { rire: 0.8, pris: null }]], { id: 'patron', role: 'recruteur', note: [T('GRAND PRIX'), T('DIRECTION')], fiche: { age: 57, sexe: 'h', cheveux: 'peigne', chev: 'gris', barbe: 0, tenue: { type: 'costume', c1: 0x1a2030, cravate: false }, coiffe: '' } }),
          proche('recruteuse', 2, 2.05, 3.5, PI + 0.4, [[0, 'tablette', { rire: 0.3 }], [8.9, 'parle', { rire: 0.5, vise: null, yaw: -2.2 }], [10.8, 'tablette', { x: 1.75, z: 2.7, yaw: -1.5 }]], { id: 'recruteuse', role: 'recruteuse' }),
          equipier(C, 0, -1.6, 2.5, PI - 0.4, [[0, 'applaudit', { rire: 0.8 }], [5, 'poing', { rire: 1 }], [10.8, 'pouce', { x: -1.6, z: 2.3, yaw: 1.2, rire: 1 }]], { id: 'chef', role: 'chef' }),
          equipier(C, 2, -2.25, 2.75, PI - 0.5, [[0, 'acclame', { rire: 1, saut: 0.06 }], [7, 'applaudit', { rire: 1 }]], { id: 'meca', role: 'meca' }),
          equipier(C, 5, -1.0, 2.9, PI - 0.3, [[0, 'applaudit', { rire: 1 }], [10.8, 'applaudit', { x: -2.1, z: 1.7, yaw: 1.3 }]], { id: 'meca2', role: 'meca' }),
          proche('photo', 1, 0.2, 2.2, PI, [[0, 'genou'], [10.8, 'genou', { x: -2.6, z: 4.1, yaw: 2.1 }]], { role: 'photo', plus: 1 }),
          quelquun(Object.assign(Profils.equipe('gp', 0, { c1: 0x20242c, c2: 0xe8c22c }), { coiffe: 'audio' }), -3.6, -5, 0.5, [[0, 'accoude', { y: 1.06 }]], { y: 4.2, z: -4.35, x: -2.2, plus: 1 }), quelquun(Profils.equipe('gp', 1, { c1: 0x20242c, c2: 0xe8c22c }), 2.6, -4.35, -0.2, [[0, 'accoude', { y: 1.06 }], [6.6, 'applaudit', { rire: 0.5 }]], { y: 4.2, plus: 1 })
        ];
      },
      pilotes(C) {
        const H = [1.03, 0.87, 0.75], X = [0, -1.1, 1.1]; return trio(C, X, H, -0.75, (i, moi) => { const S = [[0, 'salue', { rire: 0.8 }], [2.5 + i * 0.2, 'tient_devant', { pris: 'prix', regarde: 1, large: 0.12, rire: 0.8 }], [3.8 + i * 0.2, 'leve', { pris: 'prix', large: 0.13, rire: 1, crie: 0.4 }], [6.4, 'secoue', { pris: 'bout', rire: 0.9 }], [7.1, 'arrose', { pris: 'bout', jet: 1, rire: 1, yaw: [0.1, 0.8, -0.8][i] }]];
          if (moi) S.push([10.8, 'ecoute', { x: -0.3, z: 3.15, yaw: 1.45, pris: null, rire: 0.6, vise: [0.5, 1.65, 3.1] }], [15.2, 'poignee', { rire: 0.9 }], [17.6, 'poing', { yaw: 0.35, rire: 1, crie: 0.5, vise: null }]); else S.push([10.2, 'applaudit', { yaw: 0, pris: null, rire: 0.7 }]); return S; }, (i) => ({ prixAu: [X[i] + 0.32, H[i], -0.45] }));
      },
      cams: () => [{ t: 0, de: [3.4, 1.2, 9.6], a: [2.0, 1.5, 8.6], vers: [0, 3.0, -2.5], fov: 48 }, { t: 3.5, sujet: 'moi', de: [-0.8, 0.9, 2.7], a: [-0.4, 1.1, 2.2], vers: [0, 1.36, 0], fov: 38 }, { t: 6.2, de: [0.62, 2.95, -1.7], a: [0.52, 2.75, -1.5], vers: [1.35, 1.35, 3.4], fov: 46 }, { t: 8.8, sujet: 'patron', de: [-0.7, 1.45, -2.0], a: [-0.45, 1.5, -1.6], vers: [0.1, 1.5, 0], fov: 34 }, { t: 10.8, de: [0.4, 1.55, 6.1], a: [0.25, 1.5, 5.5], vers: [0.1, 1.38, 3], fov: 36 }, { t: 13.0, de: [-0.34, 1.56, 3.72], a: [-0.28, 1.52, 3.62], vers: [0.24, 1.38, 3.1], fov: 38 }, { t: 15.2, de: [-1.5, 1.5, 6.4], a: [-0.9, 1.35, 6.0], vers: [0.1, 1.35, 2.6], fov: 40 }],
      dit(C) {
        const n = prenomDe(C.me); C.dit(0.5, T('Au micro'), n ? xm(C, [T('Le vainqueur de la course Espoirs : {n} !', { n }), T('Deuxième de la course Espoirs : {n} !', { n }), T('Troisième de la course Espoirs : {n} !', { n })]) : xm(C, [T('Voici le vainqueur de la course Espoirs !'), T('Deuxième de la course Espoirs !'), T('Troisième de la course Espoirs !')]));
        C.dit(4.2, '', ''); C.dit(8.7, T('La recruteuse'), T('Ce pilote-là, je l\'ai à l\'œil depuis le départ.')); C.dit(10.7, '', ''); C.dit(11, T('Un patron de Grand Prix'), xm(C, [T('Tu vois ce balcon, au-dessus ? Appelle-moi avant d\'y monter.'), T('Deuxième, et tu n\'as jamais levé le pied. Voilà mon numéro.'), T('J\'aime ta façon de doubler. Garde cette carte.')])); C.dit(15, '', ''); C.dit(17.4, T('Ton ingénieur'), T('Range cette carte. Et ne la perds pas !'));
      },
      retour: { voix: 'Ton ingénieur', qui: ['chef', 'meca', 'meca2'], meuble(K, C) { K.garages(-Math.min(C.demi, 7.5), -1.6, 2, { ry: 1.2, cols: [C.pal.c1, 0x1d3f9e], noms: ['N° ' + C.me.num, T('FORMULE ESPOIRS')] }); } }
    },

    /* ---------- GRAND PRIX : la salle d'attente et ses trois casques, l'hymne, les coupes et le champagne au balcon, la foule sur la piste ---------- */
    gp: {
      titre: 'LE BALCON DU GRAND PRIX', T: 26, prix: 'grande', bout: 'champ', dedans: (C) => C.t < 5.4, lampes: (C) => (C.t < 5.4 ? { o: [0, 0.4, -8.5], k: 0.7 } : { o: [0, 4.4, -2.4] }),
      decor(K, C) {
        const or = K.mat(0xd9b04a, 0.3, 0.9), nuit = 0x0f1830; K.balcon(0, -2.4, 11, 4.4, 3.6, { txt: C.lieu.toUpperCase(), b: nuit, toit: false }); K.fond(8.4, 2.9, 0, 4.4, -4.0, 0, { titre: T('GRAND PRIX'), bt: nuit, marques: [1, 6, 11, 16, 20, 9], n: 7 }); K.box(9.2, 0.14, 0.5, 0, 7.42, -3.9, or); for (const s of [-1, 1]) K.box(0.28, 3.05, 0.3, s * 4.4, 5.9, -3.95, K.mat(nuit, 0.5));
        K.marches([[0, 0.52, 1.35, 0xe9b43a], [-1.5, 0.34, 1.35, 0xcfd6e0], [1.5, 0.22, 1.35, 0xd68b4f]], 4.4, -2.7, { c: nuit, t: 0x30363f, m: 0.2 });
        /* trois mâts : les couleurs des trois premiers montent pendant l'hymne */
        K.mats = [0, 1, 2].map((i) => { const x = [0, -2.1, 2.1][i]; K.bar([x, 7.4, -4.1], [x, 10.4, -4.1], 0.035, 0xe8ebef); const g = K.group(x, 7.6, -4.1), f = new THREE.PlaneGeometry(1.5, 0.95, 16, 3), p = f.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, Math.sin((p.getX(j) + 0.75) * 5) * 0.07 * (p.getX(j) + 0.75)); f.computeVertexNormals(); const m = K.garde(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })), m2 = K.garde(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })); K.add(f, m, 0.78, 0.5, 0, 0, 0, 0, 1, g); K.add(new THREE.PlaneGeometry(1.45, 0.28, 16, 1), m2, 0.78, 0.5, 0.075, 0, 0, 0, 1, g); return { g, m, m2 }; });
        /* la salle d'attente, derrière le bâtiment */
        K.at(0, 0, -9.6, 0, () => {
          const mur = K.mat(0xf2f4f7, 0.7, 0, { emissive: 0xffffff, emissiveIntensity: 0.16 }), b = K.mat(0x23262d, 0.6); K.box(7.6, 0.03, 7, 0, 0.015, 1, K.mat(0x4a505a, 0.6)); K.box(7.6, 2.9, 0.1, 0, 1.45, -2.3, mur); for (const s of [-1, 1]) K.box(0.1, 2.9, 6.8, s * 3.8, 1.45, 1, mur); K.box(7.7, 0.1, 6.8, 0, 2.93, 1, mur); for (let i = 0; i < 6; i++) K.box(1.5, 0.03, 0.22, (i % 3 - 1) * 2.3, 2.87, i < 3 ? -0.6 : 1.6, K.lum(0xffffff, 1.5)); K.box(7.6, 0.5, 0.02, 0, 2.6, -2.24, K.mat(nuit, 0.5)); K.sign(4.4, 0.4, 0, 2.6, -2.225, 0, { txt: T('SALLE DES TROIS PREMIERS'), fg: 0xffffff, k: 0.85 });
          for (let i = 0; i < 3; i++) { const x = [0, -0.95, 0.95][i], h = [1.2, 1.05, 0.95][i]; K.box(0.62, h, 0.46, x, h / 2, -1.9, b); K.box(0.66, 0.03, 0.5, x, h + 0.015, -1.9, K.lum(0xfff4dc, 0.7)); K.sign(0.34, 0.34, x, h * 0.55, -1.665, 0, { txt: String(i + 1), fg: [0xe9b43a, 0xcfd6e0, 0xd68b4f][i], font: '900 ', k: 1 }); K.box(0.7, 0.05, 0.12, x, 2.28, -2.18, K.lum(0xffffff, 1.4)); }
          for (const [x, z, ry] of [[-2.4, -0.7, 0.9], [2.4, -0.7, -0.9]]) K.at(x, 0, z, ry, () => { const f = K.mat(0x2a3446, 0.85); K.box(0.8, 0.2, 0.75, 0, 0.34, 0, f); K.box(0.8, 0.6, 0.18, 0, 0.68, -0.32, f, 0, -0.12); for (const s of [-1, 1]) K.box(0.14, 0.32, 0.75, s * 0.42, 0.5, 0, f); K.box(0.7, 0.24, 0.6, 0, 0.12, 0, b); });
          K.box(0.7, 1.5, 0.6, -3.35, 0.75, -1.8, b); K.box(0.58, 1.3, 0.02, -3.35, 0.78, -1.49, K.lum(0xbfe4ff, 0.7)); for (let i = 0; i < 12; i++) K.cyl(0.03, 0.03, 0.17, -3.55 + (i % 4) * 0.13, 0.35 + ((i / 4) | 0) * 0.36, -1.47, 0x7fc0e8); K.ecran(1.7, 0.95, 2.75, 1.75, -2.2, 0, (g, w, h, t, Q) => { g.fillStyle = '#0d1424'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9b43a'; g.fillRect(0, 0, w, h * 0.2); g.font = '900 ' + h * 0.14 + 'px "Barlow Condensed",Arial'; g.fillStyle = '#14203a'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(T('CLASSEMENT'), w * 0.05, h * 0.105); Q.top.forEach((c, i) => { const y = h * (0.35 + i * 0.22); g.fillStyle = hex6(c.color); g.fillRect(w * 0.05, y - h * 0.08, w * 0.025, h * 0.16); g.fillStyle = '#fff'; g.fillText((i + 1) + '  ' + c.name, w * 0.11, y); }); });
        });
        for (const s of [-1, 1]) { K.projecteur(s * 6.4, -1.2, 5.4, -s * 0.5); K.barriere(s * 1.2, 1.7, 0, 2.3); K.barriere(s * 3.6, 1.7, 0, 2.3); K.barriere(s * 6, 1.75, 0, 2.3); }
      },
      foule: (C) => { const w = Math.min(C.demi, 10); return [{ n: 135, place: parterre(w, 5, 21), tel: 0.3 }, { n: 26, graine: 9, place: parterre(w, 6, 21, 4.5), tel: 0, drap: 1, dcols: [C.pal.c1, 0xffffff, 0xc8202c, 0x2f6fd6, 0xf2c230] }, { n: 24, fin: 1, graine: 5, place: parterre(4.5, 9.6, 13.2), tel: 0.35 }]; },
      gens(C) {
        const eq = (n, x, d, o) => equipier(C, n, x, 2.55, PI, [[0, 'applaudit', { rire: 1 }], [8.5 + d, 'acclame', { rire: 1, saut: 0.12, crie: 0.5 }], [14 + d, 'poing', { rire: 1 }]], Object.assign({ role: 'meca' }, o));
        return [
          eq(1, -0.6, 0, { id: 'chef', role: 'chef' }), eq(0, 0.25, 0.3, { id: 'meca' }), eq(2, 1.05, 0.7, { id: 'meca2' }), eq(3, -1.5, 0.5, { plus: 1 }),
          proche('cadre', 5, -3.0, -1.9, 1.1, [[0, 'mains_dos', { y: 4.4 }], [9.2, 'applaudit', { rire: 0.8 }]], { y: 4.4, id: 'officiel', role: 'cadre', fiche: { age: 61, tenue: { type: 'costume', c1: 0x1b2233, c2: 0x8a1f2b }, coiffe: '' } }),
          proche('presse', 3, -3.9, -1.7, 1.2, [[0, 'parle', { dit: 1, pris: 'micro' }], [5.4, 'ecoute', { dit: 0 }], [9.2, 'applaudit', { pris: null, rire: 0.8 }]], { y: 4.4, id: 'presse', role: 'presse' })
        ];
      },
      pilotes(C) {
        const X = [0, -1.5, 1.5], H = [4.92, 4.74, 4.62], S0 = [[0.15, -8.6, 0.35], [-1.55, -8.9, 0.75], [2.25, -10.15, -0.9]];
        return [0, 1, 2].map((i) => ({ x: S0[i][0], y: 0.03, z: S0[i][1], yaw: S0[i][2], vise: null, prixAu: 'non', suite: [
          [0, i === 2 ? 'assis' : i === C.mi ? 'boit' : 'essuie', { pris: i === 2 || i !== C.mi ? 'serviette' : null, rire: 0.35, h: 0.45 }], [5.4, i === C.mi ? 'main_coeur' : 'mains_dos', { x: X[i], y: H[i], z: -2.7, yaw: 0, pris: null, rire: 0.3, haut: 0.3, vise: [0, 9.4, 14] }], [9.6 + i * 0.25, 'tient_devant', { pris: 'prix', regarde: 1, large: 0.14, rire: 0.9, vise: null }], [11.2 + i * 0.2, 'leve', { pris: 'prix', large: 0.15, rire: 1, crie: 0.6 }], [15.1, 'secoue', { pris: 'bout', rire: 1 }], [16.1, 'arrose', { pris: 'bout', jet: 1, rire: 1, crie: 0.6, yaw: [0, 0.8, -0.8][i] }], [20.2, i === C.mi ? 'leve' : 'salue', { pris: i === C.mi ? 'prix' : null, yaw: 0, large: 0.15, rire: 1, crie: 0.4 }]], casqueAu: [[0, -0.95, 0.95][i], [1.23, 1.08, 0.98][i], -11.5, 0] }));
      },
      cams: () => [{ t: 0, de: [1.7, 1.75, -5.6], a: [1.1, 1.65, -6.2], vers: [-0.1, 1.2, -10], fov: 48 }, { t: 2.9, de: [0.75, 1.42, -9.75], a: [-0.35, 1.45, -9.85], vers: [0, 1.36, -11.5], fov: 44 }, { t: 5.4, de: [-3.2, 2.05, 16.5], a: [-1.8, 2.2, 14.8], vers: [0, 6.0, -3], fov: 40 }, { t: 9.4, sujet: 'moi', de: [0.9, 0.95, 3.6], a: [0.45, 1.15, 3.0], vers: [0, 1.4, 0], fov: 36 }, { t: 12.4, de: [4.6, 6.6, -3.3], a: [4.9, 7.2, -3.1], vers: [-2.2, 4.7, 1.2], fov: 56 }, { t: 15.6, de: [-1.4, 5.9, 3.4], a: [0.5, 6.1, 3.0], vers: [0, 5.75, -2.6], fov: 46 }, { t: 20.2, de: [6, 3.0, 14], a: [2.5, 9.0, 21], vers: [0, 3.9, -1], fov: 46 }],
      debut(C) { C.K.mats.forEach((q, i) => { q.m.color.setHex(C.top[i].color); q.m2.color.setHex(C.top[i].accent); }); },
      vie(t, dt, C) {
        if (C.at(5.6)) C.son.hymne(); C.K.mats.forEach((q, i) => { const k = clamp((t - 5.8) / 4.2, 0, 1); q.g.position.y = 7.5 + (i ? 1.35 : 1.75) * k; q.g.rotation.y = Math.sin(t * 1.3 + i) * 0.14 - 0.2; });
        if (C.at(11.3) || C.at(20.3)) { Sfx.cheer(); for (const s of [-1, 1]) for (let k = 0; k < 2; k++) C.fx.canon(s * (3.4 + k * 1.6), 1.2, 60, [C.top[0].color, C.top[0].accent, 0xffd23f, 0xffffff], -s * 0.4); } if (t > 11.4 && t < 14 || t > 20.4 && t < 24) { if (Math.random() < dt * 34) C.fx.confettis(4, [C.top[0].color, C.top[0].accent, 0xffd23f, 0xffffff], { y: 9.5, h: 1.5, l: 12, p: 9, z: 1 }); }
      },
      dit(C) {
        C.dit(0.6, T('Dans la salle'), T('Trois casques, trois serviettes, et personne ne sait encore quoi dire.')); C.dit(5.2, '', ''); C.dit(5.8, T('Au micro'), T('Mesdames et messieurs, l\'hymne du vainqueur.')); C.dit(9, '', ''); C.dit(12.8, T('Ton ingénieur'), xm(C, [T('Regarde la piste. Ils sont tous venus pour toi.'), T('Deuxième sur ce balcon. Beaucoup n\'y montent jamais.'), T('Le podium d\'un Grand Prix. Savoure, tu l\'as gagné à la régulière.')])); C.dit(15.4, '', '');
      },
      retour: { voix: 'Ton ingénieur', qui: ['chef', 'meca', 'meca2'], meuble(K, C) { K.garages(-Math.min(C.demi, 7.5), -1.6, 2, { ry: 1.2, cols: [C.pal.c1, C.pal.c2], noms: ['N° ' + C.me.num, C.lieu.toUpperCase()] }); K.box(1, 1.1, 0.1, 4.2, 0.55, -2.2, K.mat(0x0f1830, 0.5), -0.5); K.sign(0.9, 0.7, 4.18, 0.7, -2.14, -0.5, { txt: ['GRAND', 'PRIX'], fg: 0xffffff }); } }
    }
  });

  Object.assign(I18N.en, {
    'Au micro': 'On the mic', 'ÉCURIE {n}': 'TEAM {n}', 'Ton ingénieur': 'Your engineer', 'Ton ingénieure': 'Your engineer',
    /* formule régionale */
    'LE PODIUM DU PADDOCK': 'THE PADDOCK PODIUM', 'FORMULE RÉGIONALE': 'REGIONAL FORMULA', 'Victoire de {n} ! Le paddock est pour toi !': 'Victory for {n}! The paddock is yours!', '{n}, deuxième ! À une marche du sommet !': '{n}, second! One step from the top!', '{n} monte sur le podium, à la troisième place !': '{n} steps onto the podium, in third!',
    'Et la victoire ! Le paddock est pour toi !': 'Victory! The paddock is yours!', 'Deuxième ! À une marche du sommet !': 'Second! One step from the top!', 'Troisième, et sur le podium !': 'Third, and on the podium!', 'C\'est du jus de pomme, rassurez-moi ?': 'That is apple juice, right?', 'Un, deux, trois… et on rattrape !': 'One, two, three… and catch!', 'Le photographe du club': 'Club photographer', 'Tout le monde se serre. On ne bouge plus !': 'Squeeze in, everyone. Hold still!',
    /* formule Espoirs */
    'SOUS LE BALCON DES GRANDS': 'BELOW THE BIG BALCONY', 'FORMULE ESPOIRS': 'FUTURES FORMULA', 'GRAND PRIX': 'GRAND PRIX', 'DIRECTION': 'MANAGEMENT', 'Le vainqueur de la course Espoirs : {n} !': 'Winner of the Futures race: {n}!', 'Deuxième de la course Espoirs : {n} !': 'Second in the Futures race: {n}!', 'Troisième de la course Espoirs : {n} !': 'Third in the Futures race: {n}!',
    'Voici le vainqueur de la course Espoirs !': 'Here is the winner of the Futures race!', 'Deuxième de la course Espoirs !': 'Second in the Futures race!', 'Troisième de la course Espoirs !': 'Third in the Futures race!', 'La recruteuse': 'The scout', 'Ce pilote-là, je l\'ai à l\'œil depuis le départ.': 'I\'ve been watching that driver since the start.', 'Un patron de Grand Prix': 'A Grand Prix team boss',
    'Tu vois ce balcon, au-dessus ? Appelle-moi avant d\'y monter.': 'See that balcony up there? Call me before you climb it.', 'Deuxième, et tu n\'as jamais levé le pied. Voilà mon numéro.': 'Second, and you never lifted. Here\'s my number.', 'J\'aime ta façon de doubler. Garde cette carte.': 'I like the way you overtake. Keep this card.', 'Range cette carte. Et ne la perds pas !': 'Put that card away. And don\'t lose it!',
    /* Grand Prix */
    'LE BALCON DU GRAND PRIX': 'THE GRAND PRIX BALCONY', 'SALLE DES TROIS PREMIERS': 'TOP THREE ROOM', 'CLASSEMENT': 'RESULTS', 'Dans la salle': 'In the cooldown room', 'Trois casques, trois serviettes, et personne ne sait encore quoi dire.': 'Three helmets, three towels, and nobody knows what to say yet.', 'Mesdames et messieurs, l\'hymne du vainqueur.': 'Ladies and gentlemen, the winner\'s anthem.',
    'Regarde la piste. Ils sont tous venus pour toi.': 'Look at the track. They all came for you.', 'Deuxième sur ce balcon. Beaucoup n\'y montent jamais.': 'Second on this balcony. Most never get up here.', 'Le podium d\'un Grand Prix. Savoure, tu l\'as gagné à la régulière.': 'A Grand Prix podium. Enjoy it, you earned it fair and square.'
  });
}
