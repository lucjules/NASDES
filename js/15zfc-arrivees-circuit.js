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
      foule: () => [{ n: 34, place: (i, r) => { const s = i & 1 ? 1 : -1; return [s * (4.4 + r() * 4), 2.2 + r() * 1.6, PI + s * 0.3]; }, tel: 0.3 }, { n: 12, fin: 1, graine: 7, place: (i, r) => { const s = i & 1 ? 1 : -1; return [s * (4.1 + r() * 2.4), 4 + r() * 0.8, PI + s * 0.3]; }, tel: 0.3 }],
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
      foule: (C) => { const w = Math.min(C.demi, 10); return [{ n: 135, place: parterre(w, 5, 21), tel: 0.3 }, { n: 26, graine: 9, place: parterre(w, 6, 21, 4.5), tel: 0, drap: 1, dcols: [C.pal.c1, 0xffffff, 0xc8202c, 0x2f6fd6, 0xf2c230] }, { n: 14, fin: 1, graine: 5, place: parterre(4, 10.8, 13.2), tel: 0.35 }]; },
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

  Object.assign(ARRIVEES, {
    /* ---------- FORMULE ÉLECTRIQUE : une scène de concert en pleine ville, écrans géants, tout prend la couleur du vainqueur ---------- */
    fe: {
      titre: 'LA SCÈNE DE LA VILLE', T: 21, prix: 'verre', bout: 'eau', gouttes: [0xdff2ff, 0xffffff],
      prixO: { k: 1.25 }, lampes: (C) => { const c = C.vive || 0xffffff; return { dos: c, k: 1.1, places: [[-3, 6.4, 6, 0, 1.6, -1], [-6, 5, -3, 0, 2, 0], [6, 5, -3.4, 0, 2, 0], [4, 6.4, 6, 0, 1.6, -1], [-7.5, 6, 9, 0, 0.5, 6], [6, 6, 10, 0, 0.5, 7]] }; },
      decor(K, C) {
        const w = Math.min(C.demi, 8), n = K.mat(0x14161c, 0.75), v = K.vain(1.7); K.plancher(9.4, 0.95, 4.2, 0, -1.6, { t: 0x1b1e26, j: 0x0f1116, marche: 1 }); for (const y of [0.9, 0.12]) K.box(9.44, 0.045, 0.03, 0, y, 0.52, v); for (const s of [-1, 1]) K.box(0.03, 0.045, 4.2, s * 4.72, 0.9, -1.6, v);
        /* trois colonnes de lumière */
        for (let i = 0; i < 3; i++) { const x = [0, -1.7, 1.7][i], h = [0.62, 0.42, 0.26][i]; K.box(1.2, h, 1.2, x, 0.95 + h / 2, -1.5, K.vain(0.75)); K.box(1.26, 0.05, 1.26, x, 0.95 + h, -1.5, n); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(0.06, h, 0.06, x + a * 0.6, 0.95 + h / 2, -1.5 + b * 0.6, n); K.sign(h * 0.9, h * 0.86, x, 0.95 + h / 2, -0.885, 0, { txt: String(i + 1), fg: 0xffffff, font: '900 ', k: 1.05 }); }
        /* écrans : le nom du vainqueur au centre, les deux autres de côté, un égaliseur qui bat */
        const barres = (g, l, h, t, col, y0) => { const N = 28; for (let i = 0; i < N; i++) { const k = 0.25 + 0.75 * Math.abs(Math.sin(t * (3 + (i % 5) * 0.7) + i * 1.3)) * Math.abs(Math.sin(t * 6.5 + i * 0.2)); g.fillStyle = col; g.globalAlpha = 0.35 + 0.65 * k; g.fillRect(i * l / N + 1, h * y0 - k * h * 0.24, l / N - 3, k * h * 0.24); } g.globalAlpha = 1; };
        const fd = (g, l, h, t, c) => { const q = g.createLinearGradient(0, 0, l, h); q.addColorStop(0, '#070a14'); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, l, h); g.globalAlpha = 0.16; g.fillStyle = '#fff'; for (let i = -2; i < 9; i++) { const x = ((i * 0.16 + t * 0.12) % 1.4 - 0.2) * l; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + l * 0.05, 0); g.lineTo(x - l * 0.13, h); g.lineTo(x - l * 0.18, h); g.fill(); } g.globalAlpha = 1; };
        const F = (g, f, s) => { g.font = 'italic 900 ' + f + 'px "Barlow Condensed","Arial Narrow",Impact,Arial'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; return g.measureText(s).width; };
        K.ecran(5.6, 2.9, 0, 3.25, -3.75, 0, (g, l, h, t, Q) => { const c = Q.top[0], col = hex6(Q.vive || c.color), bat = Math.floor(t / 3) % 2; fd(g, l, h, t, col); if (bat || t < 3) { F(g, h * 0.56, ''); g.fillText('#' + c.num, l * 0.5, h * 0.36); const s = String(c.name).toUpperCase(), w0 = F(g, h * 0.24, s); if (w0 > l * 0.9) F(g, h * 0.24 * l * 0.9 / w0, s); g.fillText(s, l * 0.5, h * 0.72); } else { F(g, h * 0.3, ''); g.fillText(T('VAINQUEUR'), l * 0.5, h * 0.3 + Math.sin(t * 6) * h * 0.012); F(g, h * 0.18, ''); g.fillText(Q.lieu.toUpperCase(), l * 0.5, h * 0.58); } barres(g, l, h, t, col, 1); }, { px: 640 });
        for (const s of [-1, 1]) K.ecran(2.6, 2.9, s * 4.55, 3.25, -3.1, -s * 0.42, (g, l, h, t, Q) => { const c = Q.top[s < 0 ? 1 : 2] || Q.top[0], col = hex6(c.color); fd(g, l, h, t + s, col); F(g, h * 0.4, ''); g.fillText(s < 0 ? '2' : '3', l * 0.5, h * 0.3); const n1 = String(c.name).toUpperCase(), w0 = F(g, h * 0.16, n1); if (w0 > l * 0.88) F(g, h * 0.16 * l * 0.88 / w0, n1); g.fillText(n1, l * 0.5, h * 0.58); barres(g, l, h, t + 2, col, 1); }, { px: 384 });
        /* portique de scène et ses projecteurs mobiles */
        const m = K.mat(0x2c3038, 0.5, 0.6); for (const s of [-1, 1]) { K.treillis([s * 5.9, 0, -2.6], [s * 5.9, 6.3, -2.6], 0.34, m, 9); K.sono(s * 5.4, 0.6, -s * 0.2, 3); } K.treillis([-5.9, 6.3, -2.6], [5.9, 6.3, -2.6], 0.36, m, 14); K.rayons = []; for (let i = 0; i < 7; i++) { const x = -5 + i * 1.67; K.cyl(0.11, 0.14, 0.26, x, 6.02, -2.6, n); K.ball(0.09, x, 5.87, -2.6, i % 3 === 1 ? K.lum(0xffffff, 2.2) : K.vain(2.2)); const g = K.faisceau(x, 5.86, -2.6, 0.85, 8.5, i % 3 === 1); K.rayons.push(g); }
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.barriere(s * (1.1 + i * 2.3), 2.0, 0, 2.2);
        /* la platine, sur le côté */
        K.box(1.3, 1, 0.6, -3.6, 1.45, -1.9, n, 0.35); K.box(1.2, 0.04, 0.03, -3.5, 1.5, -1.58, v, 0.35); K.box(1.1, 0.05, 0.45, -3.6, 1.975, -1.9, K.mat(0x3a3f4a, 0.4, 0.5), 0.35); for (const e of [-1, 1]) K.cyl(0.15, 0.15, 0.03, -3.6 + e * 0.32, 2.01, -1.9 - e * 0.11, K.mat(0x0a0b0e, 0.3)); void w;
      },
      foule: (C) => { const w = Math.min(C.demi, 7.5); return [{ n: 100, place: parterre(w, 3, 14), tel: 0.42, cap: 0.15 }, { n: 12, fin: 1, graine: 4, place: parterre(4.6, 8.6, 10), tel: 0.4, cap: 0.15 }]; },
      gens(C) {
        return [
          equipier(C, 0, 3.4, -0.4, -0.6, [[0, 'applaudit', { rire: 0.8 }], [7.5, 'acclame', { rire: 1, saut: 0.08 }], [14, 'applaudit', { rire: 1 }]], { y: 0.95, id: 'chef', role: 'chef' }),
          equipier(C, 1, 4.1, -0.9, -0.7, [[0, 'poing', { rire: 0.8 }], [6, 'applaudit', { rire: 1 }], [13, 'danse', { rire: 0.9 }]], { y: 0.95, id: 'meca', role: 'meca' }),
          proche('annonceur', 2, -2.4, 0.1, 0.5, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.8 }], [4.2, 'applaudit', { pris: null, rire: 0.8 }], [12, 'danse', { rire: 0.8 }]], { y: 0.95, id: 'annonceur', role: 'annonceur', fiche: { age: 34, tenue: { type: 'costume', c1: 0x23262f, c2: 0x35c8ff, cravate: false }, coiffe: '' } }),
          quelquun({ sexe: 'f', age: 27, cheveux: 'long', chev: 'noir', tenue: { type: 'tshirt', c1: 0x17191e, pant: 0x17191e }, coiffe: 'audio' }, -3.8, -2.45, 0.35, [[0, 'danse', { rire: 0.6 }], [8, 'poing', { rire: 0.8 }], [11, 'danse', { rire: 0.7 }]], { y: 0.95, vise: [0, 1, 6], plus: 1 })
        ];
      },
      pilotes(C) {
        const X = [0, -1.7, 1.7], H = [1.6, 1.4, 1.24]; return trio(C, X, H, -1.5, (i, moi) => [[0, 'salue', { rire: 0.9 }], [3 + i * 0.2, 'tient_devant', { pris: 'prix', regarde: 1, large: 0.1, rire: 0.9 }], [4.8 + i * 0.15, 'leve', { pris: 'prix', large: 0.11, rire: 1, crie: 0.6 }], [8.6, moi ? 'acclame' : 'applaudit', { pris: null, rire: 1, saut: 0.12 }], [11.6, 'danse', { rire: 1 }], [15.4, moi ? 'leve' : 'salue', { pris: moi ? 'prix' : null, large: 0.11, rire: 1, crie: 0.5 }]], (i) => ({ prixAu: [X[i] + 0.42, H[i], -1.1] }));
      },
      cams: () => [{ t: 0, de: [-4.6, 2.0, 12.5], a: [-2.4, 2.4, 10], vers: [0, 2.9, -2.5], fov: 50 }, { t: 3.8, sujet: 'moi', de: [0.9, 0.85, 3.0], a: [0.4, 1.05, 2.5], vers: [0, 1.42, 0], fov: 40 }, { t: 7.8, de: [3.7, 2.4, -3.0], a: [2.4, 3.0, -3.2], vers: [-1.2, 1.7, 7], fov: 56 }, { t: 11.4, de: [-2.0, 2.0, 2.7], a: [1.4, 2.15, 2.6], vers: [0, 2.45, -1.8], fov: 54 }, { t: 15.4, de: [3.6, 2.4, 10], a: [1.5, 5.6, 15], vers: [0, 2.7, -2], fov: 48 }],
      debut(C) { C.vive = C.K._v.size ? [...C.K._v.values()][0].emissive.getHex() : C.top[0].color; },
      vie(t, dt, C) {
        if (C.at(0.4)) C.son.rythme({ bpm: 126, s: 19, style: 'club' }); C.K.rayons.forEach((g, i) => { g.rotation.set(Math.PI + 0.55 + Math.sin(t * 0.9 + i) * 0.35, 0, Math.sin(t * 1.3 + i * 1.7) * 0.6); });
        if (t > 4.8 && t < 7.4 || t > 15.4 && t < 18.6) for (const x of [-4.3, -2.6, 2.6, 4.3]) if (Math.random() < dt * 40) C.fx.gerbe(x, 0.25, 3); if (C.at(4.9) || C.at(15.5)) { Sfx.cheer(); for (const s of [-1, 1]) C.fx.canon(s * 4.9, 0.8, 70, [C.vive, 0xffffff, 0xcfe9ff], -s * 0.8); }
        for (const s of [-1, 1]) if (Math.random() < dt * 5) C.fx.fumee(s * (2 + Math.random() * 2.6), 1.1, -2.8, { c: C.vive, w: 0.7, gr: 2.2, life: 2.4, vy: 0.25 });
      },
      dit(C) {
        const n = prenomDe(C.me), b = Math.round(C.me.energy == null ? 0 : C.me.energy); C.dit(0.5, T('Au micro'), n ? xm(C, [T('La ville est à toi ce soir, {n} !', { n }), T('Deuxième : faites du bruit pour {n} !', { n }), T('Troisième : faites du bruit pour {n} !', { n })]) : xm(C, [T('La ville est à toi !'), T('Deuxième ! Faites du bruit !'), T('Troisième ! Faites du bruit !')]));
        C.dit(4.2, '', ''); C.dit(8.2, T('Ton ingénieure'), b > 0 ? T('Batterie à {b} % sur la ligne. On savait ce qu\'on faisait !', { b }) : T('Batterie à zéro sur la ligne. Ne refais jamais ça, mais bravo !')); C.dit(12, '', '');
      },
      retour: { voix: 'Ton ingénieure', qui: ['chef', 'meca'], meuble(K, C) { const w = Math.min(C.demi, 6.5), n = K.mat(0x17191e, 0.6); K.barnum(-w + 1.6, -2.6, 0.35, 3.4, 2.6, 2.5, 0x1b1e26, C.pal.c1, null); K.at(-w + 2.0, 0, -1.5, 0.35, () => { K.box(1.7, 1, 0.55, 0, 0.5, 0, n); for (const e of [-1, 0, 1]) K.box(0.46, 0.3, 0.03, e * 0.52, 1.24, -0.05, K.lum([0x35c8ff, 0x38e07b, 0xffd23f][e + 1], 0.8), 0, -0.15); }); K.box(0.55, 1.7, 0.45, w - 1.6, 0.85, -2.2, K.mat(0xf2f4f7, 0.4), -0.5); K.box(0.4, 0.12, 0.02, w - 1.71, 1.35, -1.99, K.lum(0x38e07b, 1.6), -0.5); K.sign(0.42, 0.42, w - 1.72, 0.9, -1.985, -0.5, { txt: ['CHARGE', '%'], fg: 0x1b7a45, font: '800 ' }); K.outils(-w + 3.6, -2.6, 0.2); } }
    },

    /* ---------- MONOPLACES D'OVALE : l'allée des vainqueurs ; le vainqueur reste assis dans sa voiture, sur un damier : laurier, cloche, grand vase ---------- */
    indy: {
      titre: 'L\'ALLÉE DES VAINQUEURS', T: 21, prix: 'vase', bout: 'eau',
      decor(K, C) {
        const or = K.mat(0xe2b04a, 0.28, 0.95), bl = K.mat(0xf1f0ea, 0.6), nv = 0x14264d; K.cyl(4.1, 4.25, 0.22, 0, 0.11, 0, K.mat(nv, 0.5), 0, 0, 72); K.add(new THREE.CircleGeometry(4.05, 72), K.mat('damier', 0.55, 0, { u: 2.6, v: 2.6 }), 0, 0.224, 0, 0, -PI / 2); K.tor(4.12, 0.05, 0, 0.21, 0, or, PI / 2);
        /* l'arche : deux colonnes, un fronton doré, ses ampoules */
        for (const s of [-1, 1]) { K.box(0.75, 4.3, 0.75, s * 5.1, 2.15, -3.6, bl); K.box(0.95, 0.25, 0.95, s * 5.1, 0.125, -3.6, or); K.box(0.95, 0.2, 0.95, s * 5.1, 4.35, -3.6, or); for (let i = 0; i < 5; i++) K.box(0.05, 3.4, 0.02, s * 5.1 - 0.24 + i * 0.12, 2.2, -3.21, 0xd9d6cc); K.ball(0.32, s * 5.1, 4.78, -3.6, or); }
        K.box(10.9, 1.15, 0.5, 0, 5.05, -3.6, K.mat(nv, 0.5)); K.sign(9.8, 0.95, 0, 5.05, -3.34, 0, { txt: T('ALLÉE DES VAINQUEURS'), fg: 0xf2c65a, k: 0.82 }); for (const y of [4.5, 5.6]) for (let i = 0; i <= 26; i++) K.ball(0.05, -5.2 + i * 0.4, y, -3.33, K.lum(0xffe2a0, 1.6)); K.fanions([-5.1, 4.4, -3.2], [5.1, 4.4, -3.2], 22, 0.7, [0xc8202c, 0xffffff, 0x2a4fa8], 0.34);
        K.fanions([-5.1, 4.7, -3.6], [-9.5, 3.2, 2.5], 16, 0.5, [0xc8202c, 0xffffff, 0x2a4fa8], 0.3); K.fanions([5.1, 4.7, -3.6], [9.5, 3.2, 2.5], 16, 0.5, [0xc8202c, 0xffffff, 0x2a4fa8], 0.3); K.cl = K.cloche(-0.62, 0.72, 0.5, 1.22, 1.75);
        K.cyl(0.36, 0.42, 0.9, 2.55, 0.45, 2.05, bl); K.cyl(0.46, 0.46, 0.06, 2.55, 0.93, 2.05, or); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.barriere(s * (5.0 + i * 1.2), 2.2 - i * 1.9, s * (PI / 2 - 0.55), 2.1);
        for (const [x, z] of [[-4.4, -2.6], [4.4, -2.6], [-3.4, -3.1], [3.4, -3.1]]) { K.cyl(0.24, 0.18, 0.4, x, 0.2, z, 0x8a4a2a); for (let i = 0; i < 9; i++) K.ball(0.09, x + Math.cos(i * 2.4) * 0.17, 0.48 + (i % 3) * 0.05, z + Math.sin(i * 2.4) * 0.17, [0xe83a5a, 0xffffff, 0xffd23f, 0x3f8f45][i % 4]); }
      },
      foule: () => [{ n: 54, place: (i, r) => { const s = i & 1 ? 1 : -1, d = r(); return [s * (5.9 + d * 1.3 + r() * 1.6), 3.2 - d * 5 - r() * 1.2, -s * 1.25]; }, tel: 0.25, drap: 0.12, dcols: [0xc8202c, 0xffffff, 0x2a4fa8] }],
      voitures: () => [{ i: 0, x: 0, y: 0.225, z: 0, yaw: 0.5 }],
      gens(C) {
        const m = C.mi === 0; return [
          equipier(C, 0, 1.15, 0.72, -2.1, [[0, m ? 'tient_devant' : 'applaudit', { pris: m ? 'laurier' : null, large: 0.2, y: -0.25, rire: 0.7 }], [4.1, 'applaudit', { pris: null, rire: 1 }], [9.4, 'acclame', { rire: 1, saut: 0.06 }]], { y: 0.225, id: 'chef', role: 'chef' }),
          equipier(C, 1, -1.9, -1.4, 0.9, [[0, 'acclame', { rire: 1, saut: 0.1 }], [6, 'applaudit', { rire: 1 }], [10, 'poing', { rire: 1 }]], { y: 0.225, id: 'meca', role: 'meca' }),
          equipier(C, 3, 1.5, -1.9, -0.3, [[0, 'applaudit', { rire: 1 }], [9, 'acclame', { rire: 1, saut: 0.09 }]], { y: 0.225, id: 'meca2', role: 'meca', plus: 1 }),
          proche('mere', 5, 1.95, 0.35, -1.8, [[0, 'main_coeur', { rire: 0.8, haut: 0.4 }], [5, 'applaudit', { rire: 1, haut: 1 }], [15.5, 'main_coeur', { rire: 1 }]], { y: 0.225, id: 'mere', role: 'mere' }),
          proche('petit', 3, 1.55, 1.45, -2.4, [[0, 'saute', { rire: 1, saut: 0.12 }], [6.4, 'mains_tete', { rire: 0.8, crie: 0.6 }], [9.6, 'saute', { rire: 1, saut: 0.15 }]], { y: 0.225, id: 'fils', role: 'petit', fiche: { coiffe: { type: 'casquette', c1: C.pal.c1, c2: C.pal.c2 } } }),
          proche('camera', 2, 4.5, 3.3, -2.3, [[0, 'filme', { rire: 0 }]], { role: 'camera', plus: 1 })
        ];
      },
      pilotes(C) {
        const k = C.baquet(C.car(0), { y: 0.17, z: 0.03 }), a = (S, i) => S.map(([t, g, o]) => [t, 'cockpit', Object.assign({ v: k.v, bras: g }, o)]); void a;
        const zero = { x: k.x, y: k.y, z: k.z, yaw: k.yaw, vise: null, prixAu: [2.55, 0.96, 2.05], suite: a([[0, 'salue', { rire: 0.8 }], [2.4, 'hanches', { rire: 0.5, haut: 0.3 }], [4.1, 'main_coeur', { porte: 'laurier', rire: 1, haut: 0.5 }], [6.2, 'tire', { rire: 1, crie: 0.5, haut: 0.5 }], [9.4, 'tient_devant', { pris: 'prix', large: 0.18, y: -0.05, regarde: 0.5, rire: 1 }], [10.8, 'leve', { pris: 'prix', large: 0.19, rire: 1, crie: 0.7 }], [16.4, 'poing', { pris: null, rire: 1 }]]) };
        const cote = (i, s) => ({ x: s * 2.75, y: 0.225, z: 1.15, yaw: -s * 0.75, suite: [[0, 'applaudit', { rire: 0.5 }], [9.6, 'tient_devant', { pris: 'prix', large: 0.16, regarde: 1, rire: 0.7, yaw: -s * 0.2 }], [11.4, 'leve', { pris: 'prix', large: 0.16, rire: 0.9 }], [16.2, 'pouce', { pris: null, rire: 0.8 }]], prixAu: 'non', casqueAu: [s * 3.05, 0.225, 1.35, -s * 0.4] }); return [zero, cote(1, -1), Object.assign(cote(2, 1), { x: 3.05, z: 0.7 })];
      },
      cams: (C) => [{ t: 0, de: [4.6, 1.3, 9.2], a: [2.6, 1.7, 7.6], vers: [0, 1.9, -1], fov: 46 }, { t: 3.3, de: [1.75, 1.75, 3.0], a: [1.35, 1.7, 2.5], vers: [-0.1, 1.42, 0], fov: 38 }, { t: 6.2, de: [1.9, 1.55, 4.2], a: [1.4, 1.75, 3.8], vers: [-0.35, 1.95, 0.2], fov: 46 }, C.mi ? { t: 9.8, sujet: 'moi', de: [0.7, 0.95, 2.7], a: [0.3, 1.1, 2.3], vers: [0, 1.36, 0], fov: 38 } : { t: 9.8, de: [2.2, 1.35, 3.9], a: [1.7, 1.2, 3.4], vers: [-0.05, 1.75, 0.1], fov: 42 }, { t: 14, de: [-3.6, 2.2, 7.4], a: [-1.2, 5.6, 10.5], vers: [0, 1.7, -0.8], fov: 46 }],
      vie(t, dt, C) {
        const u = t > 6.2 && t < 9.6 ? Math.max(0, Math.sin((t - 6.2) * 5.2)) : 0; C.sw = (C.sw || 0) + ((u * 0.5 - (C.sw || 0)) * Math.min(1, dt * 9)); C.K.cl.rotation.z = Math.sin(t * 5.2) * C.sw; C.K.cl.position.y = 2.3 * 1.22 - u * 0.05; for (const x of [6.5, 7.7, 8.9]) if (C.at(x)) C.son.cloche();
        if (C.at(10.9)) { Sfx.cheer(); for (const s of [-1, 1]) for (const z of [-1, 2]) C.fx.canon(s * 3.9, z, 60, [0xc8202c, 0xffffff, 0x2a4fa8, 0xf2c65a], -s * 0.9); } if (t > 11 && t < 17 && Math.random() < dt * 40) C.fx.confettis(4, [0xc8202c, 0xffffff, 0x2a4fa8, 0xf2c65a], { y: 6, h: 2, l: 11, p: 8, z: 1 });
      },
      dit(C) {
        const g = C.top[0]; C.dit(0.6, T('Au micro'), T('Personne ne descend de voiture ici avant d\'avoir sonné la cloche !')); C.dit(3.6, '', ''); C.dit(6.6, T('Au micro'), C.mi ? T('La cloche, pour {n} !', { n: g.name }) : T('Sonne-la, qu\'on t\'entende jusqu\'au virage quatre !')); C.dit(9.6, '', ''); C.dit(12, T('Ton chef d\'équipe'), xm(C, [T('Ce vase est plus lourd que ton moteur. Ne le lâche pas.'), T('Deuxième. On connaît le chemin de cette allée, maintenant.'), T('Troisième sur un ovale pareil : je signe tout de suite.')]));
      },
      retour: { voix: 'Ton chef d\'équipe', qui: ['chef', 'meca', 'mere'], meuble(K, C) { const w = Math.min(C.demi, 8); K.at(-w + 1.2, 0, -2.4, 0.45, () => { K.box(3.2, 1.05, 0.8, 0, 0.55, 0, K.mat(C.pal.c1, 0.4, 0.2)); K.box(3.3, 0.06, 0.9, 0, 1.1, 0, 0x1b1d22); for (const s of [-1, 1]) K.bar([s * 1.4, 1.1, -0.2], [s * 1.4, 2.6, -0.2], 0.03, 0xc9ced6); K.box(3.2, 0.06, 1.6, 0, 2.6, 0, K.mat(0xf1f0ea, 0.7)); for (const e of [-1, 0, 1]) K.box(0.5, 0.34, 0.03, e * 0.6, 1.55, -0.15, K.lum(0x6fb7e8, 0.6)); K.sign(1.4, 0.6, 0, 0.58, 0.41, 0, { txt: '#' + C.me.num, fg: 0xffffff }); }); K.pneus(-w + 3.6, 0, -2.9, 4, 0.34); K.pneus(-w + 4.4, 0, -3.1, 3, 0.34); } }
    },

    /* ---------- GT : devant les stands, les deux pilotes de chaque équipage montent ensemble ; une coupe par catégorie ---------- */
    gt: {
      titre: 'LE PODIUM DES ÉQUIPAGES', T: 20, prix: 'coupe', bout: 'champ', prixO: { k: 1.12 },
      decor(K, C) {
        K.garages(0, -4.6, 3, { cols: [0x23407a, C.pal.c1, 0x8a1f2b], noms: [T('CATÉGORIE {c}', { c: 'PRO-AM' }), T('CATÉGORIE {c}', { c: 'PRO' }), T('CATÉGORIE {c}', { c: 'AM' })] });
        K.plancher(8.2, 0.3, 2.3, 0, -0.8, { t: 0x8a1f2b, j: 0x23262d }); K.marches([[0, 0.52, 2.3, 0xffd23f], [-2.55, 0.34, 2.3, 0xcfd6e0], [2.55, 0.2, 2.3, 0xd68b4f]], 0.3, -0.85, { c: 0xf4f5f7, t: 0x23262d, d: 1.25 });
        for (const s of [-1, 1]) { K.at(s * 4.9, 0, -1.1, -s * 0.25, () => { K.bar([0, 0, 0], [0, 3.4, 0], 0.035, 0xb9bfc8); K.plane(0.85, 2.6, K.mat([0x23407a, 0x8a1f2b][s < 0 ? 0 : 1], 0.9, 0, { side: THREE.DoubleSide }), s * 0.45, 2.0, 0); K.sign(0.8, 2.3, s * 0.45, 2.0, 0.012, 0, { txt: ['G', 'T'], fg: 0xffffff, k: 0.8 }); K.cyl(0.24, 0.26, 0.06, 0, 0.03, 0, 0x23262d); }); }
        /* la table des autres catégories : trois coupes, trois plaques */
        K.table(5.6, 1.5, -0.7, 1.9, 0x23407a); for (let i = 0; i < 3; i++) { const q = Fete.prize('coupe', i, K.fin, { k: 0.8 }); q.position.set(5.05 + i * 0.5, 0.765, 1.12 + i * 0.42); q.rotation.y = -0.7; K.g.add(q); (K.coupes = K.coupes || []).push(q); K.sign(0.4, 0.12, 5.0 + i * 0.5, 0.62, 1.42 + i * 0.42, -0.7, { bg: 0xf4f5f7, fg: 0x1b2130, txt: ['PRO', 'PRO-AM', 'AM'][i] }); }
        /* les invités : mange-debout et parasol */
        for (const [x, z, c] of [[-5.9, 2.2, 0xf4f1ea], [-6.9, 0.3, 0xf4f1ea]]) { K.cyl(0.36, 0.36, 0.04, x, 1.08, z, c); K.cyl(0.03, 0.03, 1.08, x, 0.54, z, 0xb9bfc8); K.cyl(0.26, 0.28, 0.03, x, 0.015, z, 0xb9bfc8); for (let i = 0; i < 3; i++) K.cyl(0.028, 0.02, 0.13, x + Math.cos(i * 2.1) * 0.2, 1.165, z + Math.sin(i * 2.1) * 0.2, K.mat(0xffe9a8, 0.1, 0, { transparent: true, opacity: 0.8 })); } K.bar([-6.9, 1, 0.3], [-6.9, 2.7, 0.3], 0.025, 0xb9bfc8); K.add(new THREE.ConeGeometry(1.35, 0.42, 8, 1, true), K.mat(0x23407a, 0.9, 0, { side: THREE.DoubleSide }), -6.9, 2.6, 0.3);
      },
      duo: {
        /* l'équipier : un amateur passionné, qui paie sa part de la voiture */
        fiche(F) { const r = Profils.rnd(Math.round((F.taille || 1.7) * 9973)); F.age = 44 + Math.round(r() * 14); F.corpulence = 0.25 + r() * 0.3; F.chev = r() < 0.6 ? 'gris' : F.chev; if (F.sexe === 'h') F.cheveux = ['court', 'peigne', ''][(r() * 3) | 0]; F.coiffe = ''; return F; },
        place(C) { const X = [0, -2.55, 2.55], H = [0.82, 0.64, 0.5]; return [0, 1, 2].map((i) => ({ x: X[i] + 0.36, y: H[i], z: -0.8, yaw: -0.05, suite: [[0, 'salue', { rire: 0.9 }], [2.8 + i * 0.2, 'epaule', { cote: 'R', rire: 1 }], [7.4, 'secoue', { pris: 'bout', rire: 1 }], [8.4, 'arrose', { pris: 'bout', jet: 1, rire: 1, crie: 0.4, yaw: [0.5, 0.9, -0.5][i] }], [12.4, i === C.mi ? 'epaule' : 'applaudit', { cote: 'R', pris: null, yaw: 0, rire: 1, autre: 'poing' }]] })); }
      },
      gens(C) {
        return [
          proche('client', 3, -5.55, 2.6, 2.4, [[0, 'boit', { rire: 0.6 }], [4, 'applaudit', { rire: 0.8 }], [10, 'boit', { rire: 0.6 }]], { id: 'client', role: 'client' }), proche('invitee', 2, -6.35, 2.1, 1.7, [[0, 'applaudit', { rire: 0.8 }], [8.6, 'saute', { rire: 1, saut: 0.05 }], [12, 'applaudit', { rire: 0.8 }]], { id: 'invitee', role: 'invitee', plus: 1 }),
          equipier(C, 0, 1.6, 2.6, PI + 0.3, [[0, 'applaudit', { rire: 1 }], [5, 'poing', { rire: 1 }], [9, 'mains_tete', { rire: 1, crie: 0.5 }], [12, 'applaudit', { rire: 1 }]], { id: 'meca', role: 'meca' }), equipier(C, 2, 2.5, 2.2, PI + 0.5, [[0, 'acclame', { rire: 1, saut: 0.07 }], [8, 'applaudit', { rire: 1 }]], { id: 'meca2', role: 'meca' }), equipier(C, 1, -1.9, 2.6, PI - 0.35, [[0, 'applaudit', { rire: 0.9 }], [7, 'pouce', { rire: 0.9 }], [11, 'applaudit', { rire: 0.9 }]], { id: 'chef', role: 'chef' }),
          proche('presse', 6, -4.25, 0.45, 0.9, [[0, 'parle', { pris: 'micro', dit: 1 }], [4.4, 'applaudit', { pris: null, rire: 0.7 }]], { id: 'presse', role: 'presse' }), proche('photo', 4, 0.2, 3.6, PI, [[0, 'genou']], { role: 'photo', plus: 1 })
        ];
      },
      pilotes(C) {
        const X = [0, -2.55, 2.55], H = [0.82, 0.64, 0.5]; return [0, 1, 2].map((i) => ({ x: X[i] - 0.27, y: H[i], z: -0.8, yaw: 0.05, prixAu: [X[i] - 0.95, H[i], -0.5], suite: [[0, 'salue', { rire: 0.9 }], [2.6 + i * 0.2, 'tient_devant', { pris: 'prix', large: 0.13, regarde: 1, rire: 0.9 }], [4.4 + i * 0.2, 'leve', { pris: 'prix', large: 0.14, rire: 1, crie: 0.5 }], [7.4, 'secoue', { pris: 'bout', rire: 1 }], [8.4, 'arrose', { pris: 'bout', jet: 1, rire: 1, crie: 0.5, yaw: [-0.5, 0.5, -0.9][i] }], [12.4, 'leve', { pris: 'prix', yaw: 0, large: 0.14, rire: 1 }]] }));
      },
      voitures: () => [{ i: 0, x: -3.4, z: 5.3, yaw: 2.55 }, { i: 1, x: 6.9, z: 3.6, yaw: -2.2 }],
      cams: () => [{ t: 0, de: [3.8, 1.9, 9.8], a: [1.8, 1.8, 8.4], vers: [0, 2.1, -2.2], fov: 48 }, { t: 3.4, sujet: 'moi', de: [1.0, 0.95, 3.0], a: [0.75, 1.1, 2.6], vers: [0.36, 1.32, 0], fov: 40 }, { t: 7.2, de: [-2.4, 1.2, 5.0], a: [0.6, 1.4, 4.8], vers: [0, 1.5, -0.8], fov: 50 }, { t: 12.4, sujet: 'moi', de: [-0.5, 0.9, 3.6], a: [0.9, 1.15, 3.2], vers: [0.36, 1.3, 0], fov: 40 }, { t: 16.2, de: [-4, 1.7, 9.5], a: [-6, 3.2, 11.5], vers: [0, 1.9, -1.5], fov: 46 }],
      vie(t, dt, C) { if (C.at(4.5)) Sfx.cheer(); if (t > 12.4 && t < 17 && Math.random() < dt * 26) C.fx.confettis(3, [0x23407a, 0xffffff, 0x8a1f2b, 0xffd23f], { y: 5.4, h: 1.4, l: 9, p: 5, z: 1 }); },
      dit(C) {
        C.dit(0.6, T('Au micro'), xm(C, [T('Catégorie Pro : voici l\'équipage vainqueur, les deux ensemble !'), T('Catégorie Pro : deuxième place, l\'équipage au complet !'), T('Catégorie Pro : troisième place, l\'équipage au complet !')])); C.dit(4.4, '', '');
        C.dit(12.8, T('Ton équipier'), xm(C, [T('On l\'a gagnée à deux. La coupe : une semaine chez toi, une chez moi.'), T('Deuxièmes, tous les deux. Mon garagiste va pleurer de joie.'), T('Troisièmes ! Au bureau, personne ne va me croire.')])); C.dit(16.6, '', '');
      },
      retour: { voix: 'Ton chef de stand', qui: ['chef', 'meca', 'client'], meuble(K, C) { K.garages(-Math.min(C.demi, 7.8), -1.4, 2, { ry: 1.2, cols: [C.pal.c1, 0x23407a], noms: ['N° ' + C.me.num, T('CATÉGORIE {c}', { c: 'PRO' })] }); K.pneus(-3.4, 0, -2.8, 4, 0.33); } }
    }
  });
  Object.assign(I18N.en, {
    /* électrique */
    'LA SCÈNE DE LA VILLE': 'THE CITY STAGE', 'VAINQUEUR': 'WINNER', 'CHARGE': 'CHARGE', 'La ville est à toi ce soir, {n} !': 'The city is yours tonight, {n}!', 'Deuxième : faites du bruit pour {n} !': 'Second: make some noise for {n}!', 'Troisième : faites du bruit pour {n} !': 'Third: make some noise for {n}!', 'La ville est à toi !': 'The city is yours!', 'Deuxième ! Faites du bruit !': 'Second! Make some noise!', 'Troisième ! Faites du bruit !': 'Third! Make some noise!',
    'Batterie à {b} % sur la ligne. On savait ce qu\'on faisait !': '{b}% battery at the line. We knew what we were doing!', 'Batterie à zéro sur la ligne. Ne refais jamais ça, mais bravo !': 'Zero battery at the line. Never do that again, but well done!',
    /* monoplaces d'ovale */
    'L\'ALLÉE DES VAINQUEURS': 'WINNERS\' ALLEY', 'ALLÉE DES VAINQUEURS': 'WINNERS\' ALLEY', 'Personne ne descend de voiture ici avant d\'avoir sonné la cloche !': 'Nobody climbs out here before ringing the bell!', 'La cloche, pour {n} !': 'The bell, for {n}!', 'Sonne-la, qu\'on t\'entende jusqu\'au virage quatre !': 'Ring it loud, let them hear you in turn four!', 'Ton chef d\'équipe': 'Your crew chief',
    'Ce vase est plus lourd que ton moteur. Ne le lâche pas.': 'That vase weighs more than your engine. Don\'t drop it.', 'Deuxième. On connaît le chemin de cette allée, maintenant.': 'Second. Now we know the way to this alley.', 'Troisième sur un ovale pareil : je signe tout de suite.': 'Third on an oval like this: I\'d take that any day.',
    /* GT */
    'LE PODIUM DES ÉQUIPAGES': 'THE CREWS\' PODIUM', 'CATÉGORIE {c}': '{c} CLASS', 'Catégorie Pro : voici l\'équipage vainqueur, les deux ensemble !': 'Pro class: here come the winning pair, both of them!', 'Catégorie Pro : deuxième place, l\'équipage au complet !': 'Pro class: second place, the whole crew!', 'Catégorie Pro : troisième place, l\'équipage au complet !': 'Pro class: third place, the whole crew!',
    'Ton équipier': 'Your teammate', 'On l\'a gagnée à deux. La coupe : une semaine chez toi, une chez moi.': 'We won it together. The cup: one week at yours, one at mine.', 'Deuxièmes, tous les deux. Mon garagiste va pleurer de joie.': 'Second, both of us. My mechanic will be crying with joy.', 'Troisièmes ! Au bureau, personne ne va me croire.': 'Third! Nobody at the office will believe me.', 'Ton chef de stand': 'Your pit chief'
  });
}
