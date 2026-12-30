'use strict';
/* =====================================================================
   LES ARRIVÉES SUR ROUTE, SUITE : endurance, hypercars, tourisme, poids lourds
   Une fiche par sport ; le format est en tête de 15zfb-arrivees.js, le moteur dans 15zfa-podium.js, les meubles dans 06n-fete-lieux.js.
   ===================================================================== */
{
  const PI = Math.PI;
  /* temps de course du vainqueur, en minutes ou en tours : jamais « 24 heures » si on n'a pas couru 24 heures */
  const duree = (C) => { const c = C.top[0], s = c && c.finishTime; return s > 90 ? T('{n} minutes de course', { n: Math.round(s / 60) }) : T('{n} tours de course', { n: C.G.race.laps }); };

  Object.assign(ARRIVEES, {
    /* ---------- ENDURANCE : le balcon au bout de la nuit ; en bas, l'équipe n'en peut plus : l'un dort sur ses pneus, les autres pleurent. Une coupe par classe ---------- */
    proto: {
      titre: 'LE BALCON DE L\'ENDURANCE', T: 24, prix: 'coupe', bout: 'champ', prixO: { k: 1.15 }, pilote: sali(0.55), lampes: { o: [0, 1.6, -0.6] },
      decor(K, C) {
        const nv = 0x12304a, or = K.mat(0xd9b04a, 0.35, 0.8); K.balcon(0.6, -2.6, 10.4, 3.3, 3.5, { txt: T('ENDURANCE'), b: nv, c: 0xd9dee4, H: 3.1 }); K.fond(7.4, 2.4, 0.6, 3.3, -4.15, 0, { titre: T('ENDURANCE'), bt: nv, marques: C.pal.logos.concat([5, 10, 15, 19]), n: 6 }); K.marches([[0.6, 0.48, 1.9, 0xffd23f], [-1.45, 0.32, 1.9, 0xcfd6e0], [2.65, 0.2, 1.9, 0xd68b4f]], 3.3, -2.95, { c: 0xf2f4f7, t: nv });
        /* la tour de l'horloge : le temps du vainqueur, pas un chiffre de légende */
        K.treillis([7.1, 0, -3.4], [7.1, 7.4, -3.4], 0.4, K.mat(0x2c3038, 0.5, 0.5), 11); K.box(2.9, 1.9, 0.3, 7.1, 6.3, -3.2, K.mat(0x14181f, 0.6)); K.box(3, 0.1, 0.4, 7.1, 7.3, -3.2, or);
        K.ecran(2.6, 1.6, 7.1, 6.3, -2.96, -0.12, (g, l, h, t, Q) => { const c = Q.top[0]; g.fillStyle = '#071019'; g.fillRect(0, 0, l, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffb52e'; g.font = '900 ' + h * 0.42 + 'px "Barlow Condensed",Arial'; g.fillText(c.finishTime > 0 ? fmtTime(c.finishTime) : '—', l / 2, h * 0.4); g.fillStyle = '#e8eef5'; g.font = '700 ' + h * 0.17 + 'px "Barlow Condensed",Arial'; g.fillText(T('TEMPS DU VAINQUEUR'), l / 2, h * 0.75); g.fillStyle = '#d02020'; g.fillRect(l * 0.1, h * 0.88, l * 0.8 * ((t % 4) / 4), h * 0.03); }, { px: 384 });
        /* sur le balcon : une coupe par classe */
        K.at(0, 3.3, 0, 0, () => { K.table(4.75, -1.75, 0.35, 1.7, nv); }); ['HYPER', 'PROTO', 'GT'].forEach((n, i) => { const q = Fete.prize('coupe', i ? 1 : 0, K.fin, { k: 0.75 }); q.position.set(4.25 + i * 0.5, 4.065, -1.57 - i * 0.18); K.g.add(q); K.sign(0.42, 0.12, 4.33 + i * 0.48, 3.92, -1.2 - i * 0.18, 0.35, { bg: 0xf4f5f7, fg: 0x1b2130, txt: n }); });
        /* en bas : le lit de pneus, la couverture, le café, les roues de la nuit */
        const P = (x, z, n) => K.pneus(x, 0, z, n, 0.36); P(-4.5, 0.55, 2); P(-3.85, 0.4, 5); P(-4.6, -0.3, 5); P(-5.3, 0.1, 4); P(-3.1, -0.2, 3); K.box(0.8, 0.05, 0.6, -4.5, 0.47, 0.62, K.mat(0xc8452c, 0.95)); K.table(-2.2, 1.35, 0.25, 1.1, 0x2a2f38); K.cyl(0.09, 0.1, 0.34, -2.45, 0.95, 1.35, K.mat(0xc9ced6, 0.3, 0.6)); for (let i = 0; i < 7; i++) K.cyl(0.036, 0.028, 0.09, -2.25 + (i % 4) * 0.12, 0.81, 1.25 + (i >> 2) * 0.14, [0xf5f5f2, 0x8a5a34][i % 2], i === 5 ? 1.5 : 0);
        for (const s of [-1, 1]) K.barriere(s * 1.3 + 0.6, 2.0, 0, 2.3); K.barriere(4.3, 1.9, -0.1, 2.3); K.projecteur(-6.3, -0.6, 4.6, 0.5); K.outils(5.9, -1.2, -0.5);
      },
      foule: (C) => { const w = Math.min(C.demi, 9); return [{ n: 74, place: parterre(w, 4.8, 13.5), tel: 0.3, gai: 0.6 }, { n: 10, fin: 1, graine: 8, place: parterre(4.5, 8.6, 10), tel: 0.3, gai: 0.6 }]; },
      duo: {          // on se relaie à deux ou trois : l'équipier est aussi sale que toi
        fiche(F) { return sali(0.6, { type: 'pilote_ouverte', motif: 0 })(F); },
        place() { const X = [0.6, -1.45, 2.65], H = [3.78, 3.62, 3.5]; return [0, 1, 2].map((i) => ({ x: X[i] + 0.36, y: H[i], z: -2.9, yaw: -0.05, suite: [[0, 'mains_tete', { rire: 0.6 }], [4.4, 'applaudit', { rire: 0.8 }], [7.2, 'epaule', { cote: 'R', rire: 1 }], [11.6, 'secoue', { pris: 'bout', rire: 1 }], [12.5, 'arrose', { pris: 'bout', jet: 1, rire: 1, yaw: [0.4, 0.8, -0.5][i] }], [16, 'embrasse', { yaw: -1.3, pris: null, rire: 0.9 }]] })); }
      },
      gens(C) {
        const nu = { fiche: { coiffe: '' } }; return [
          equipier(C, 0, -4.5, 0.62, 0.35, [[0, 'dort', { h: 0.5, rire: 0, vise: null }], [19.4, 'assis', { h: 0.5, rire: 0.6, vise: 'moi' }]], Object.assign({ id: 'dormeur', role: 'meca', vise: null }, { fiche: { coiffe: { type: 'bonnet', c1: C.pal.c1 } } })),
          equipier(C, 1, 0.15, 1.0, 1.35, [[0, 'mains_tete', { rire: 0.4 }], [5, 'pleure', { rire: 0.2, triste: 0.5 }], [12.2, 'pleure', { triste: 0.4, vise: null }], [18.6, 'acclame', { rire: 1, saut: 0.05, yaw: PI - 0.2 }]], Object.assign({ id: 'meca', role: 'meca' }, nu)),
          equipier(C, 2, 1.0, 1.1, PI - 0.2, [[0, 'applaudit', { rire: 0.8 }], [4.6, 'main_coeur', { rire: 0.8, haut: 0.5 }], [14.2, 'embrasse', { x: 0.57, va: 0.6, yaw: -1.6, rire: 0.6, vise: null }], [19, 'applaudit', { x: 1.1, va: 0.5, yaw: PI, rire: 1 }]], { id: 'chef', role: 'chef' }),
          equipier(C, 4, -1.0, 0.8, PI - 0.4, [[0, 'essuie', { rire: 0.2, triste: 0.3 }], [6, 'applaudit', { rire: 0.6 }], [15, 'essuie', { triste: 0.4, yaw: 0.9 }], [19, 'poing', { rire: 1, yaw: PI }]], Object.assign({ id: 'meca2', role: 'meca' }, nu)),
          proche('cadre', 7, 4.35, -2.5, -0.9, [[0, 'applaudit', { rire: 0.6 }], [9, 'mains_dos', { rire: 0.5 }]], { y: 3.3, id: 'officiel', role: 'cadre', fiche: { age: 64, tenue: { type: 'costume', c1: 0x23324a, c2: 0x8a1f2b }, coiffe: '' } }),
          proche('presse', 5, -3.6, -1.6, 0.8, [[0, 'parle', { pris: 'micro', dit: 1 }], [4.6, 'applaudit', { pris: null, rire: 0.7 }]], { y: 3.3, id: 'presse', role: 'presse', plus: 1 })
        ];
      },
      pilotes(C) {
        const X = [0.6, -1.45, 2.65], H = [3.78, 3.62, 3.5]; return trioDe(C, X, H, -2.9, (i) => [[0, 'essuie', { pris: 'serviette', rire: 0.3 }], [4.4, 'salue', { pris: null, rire: 0.7 }], [7 + i * 0.2, 'tient_devant', { pris: 'prix', large: 0.13, regarde: 1, rire: 0.7 }], [8.6 + i * 0.2, 'leve', { pris: 'prix', large: 0.14, rire: 1, crie: 0.5 }], [11.6, 'secoue', { pris: 'bout', rire: 1 }], [12.5, 'arrose', { pris: 'bout', jet: 1, rire: 1, crie: 0.4, yaw: [-0.4, 0.5, -0.9][i] }], [16, 'embrasse', { yaw: 1.3, pris: null, rire: 0.9 }], [19.4, 'leve', { pris: 'prix', yaw: 0, large: 0.14, rire: 1 }]], (i) => ({ x: X[i] - 0.3, prixAu: [X[i] - 0.8, H[i], -2.55] }));
      },
      voitures: () => [{ i: 0, x: 4.6, z: 4.1, yaw: -1.05 }],
      cams: () => [{ t: 0, de: [-2.9, 1.15, 3.7], a: [-3.4, 1.05, 3.0], vers: [-4.45, 0.75, 0.5], fov: 40 }, { t: 3.4, de: [-4.2, 2.9, 12.8], a: [-2.2, 3.0, 10.6], vers: [1.1, 3.5, -2], fov: 48 }, { t: 7, sujet: 'moi', de: [1.1, 0.85, 3.4], a: [0.7, 1.05, 2.9], vers: [0.3, 1.34, 0], fov: 38 }, { t: 11.6, de: [-3.2, 4.8, 2.6], a: [-1.0, 5.1, 2.4], vers: [0.6, 4.6, -2.7], fov: 48 }, { t: 14.4, de: [2.3, 1.45, 3.7], a: [1.7, 1.5, 3.2], vers: [0.3, 1.35, 1.0], fov: 38 }, { t: 18.8, de: [-4.6, 2.0, 10.6], a: [-2.4, 5.8, 15.2], vers: [0.9, 3.1, -1.6], fov: 48 }],
      vie(t, dt, C) { if (C.at(8.7)) Sfx.cheer(); if (t > 19.4 && Math.random() < dt * 26) C.fx.confettis(3, [0xffd23f, 0xffffff, 0x12304a, C.top[0].color], { y: 7.6, h: 1.4, l: 10, p: 6, z: 1 }); },
      dit(C) {
        C.dit(0.5, T('Ton équipe'), T('Chut. Il a posé la dernière roue, et il s\'est assis.')); C.dit(3.3, '', ''); C.dit(3.9, T('Au micro'), T('{d}, et voici les équipages qui sont allés au bout !', { d: duree(C) })); C.dit(6.9, '', ''); C.dit(7.6, T('Ton équipier'), parPlace(C, [T('On a gagné. Je ne sens plus mes bras, mais on a gagné.'), T('Deuxièmes ! Je dormirai avec la coupe.'), T('Troisièmes, et la voiture roule encore. C\'est déjà un miracle.')])); C.dit(11.4, '', ''); C.dit(14.8, T('Ton mécano'), T('Je ne pleure pas. C\'est la fumée des freins.')); C.dit(18.5, '', ''); C.dit(19.6, T('Le dormeur'), T('Quoi ? C\'est fini ?'));
      },
      retour: { voix: 'Ton ingénieure', qui: ['chef', 'meca', 'meca2'], meuble(K, C) { K.garages(-Math.min(C.demi, 7.5), -1.6, 2, { ry: 1.2, cols: [C.pal.c1, 0x12304a], noms: ['N° ' + C.me.num, T('ENDURANCE')] }); for (let i = 0; i < 3; i++) K.pneus(-3.6 + i * 0.75, 0, -2.6 - i * 0.2, 5 - i, 0.36); K.projecteur(4.4, -2.4, 4, -0.5); } }
    },

    /* ---------- HYPERCARS : au-dessus d'une marée humaine, la voiture sale garée dessous, phares allumés ; puis ta plaque, vissée au mur de l'écurie ---------- */
    hyper: {
      titre: 'AU-DESSUS DE LA FOULE', T: 25, prix: 'grande', bout: 'champ', prixO: { seed: 2 }, dedans: (C) => C.t > 18.2, lampes: (C) => (C.t > 18.2 ? { o: [0, 0.2, -11], k: 0.8 } : { o: [0, 1.8, -1] }),
      decor(K, C) {
        const n = K.mat(0x15181f, 0.5, 0.2), v = K.vain(1.6); K.plancher(9.6, 2.5, 3.2, 0, -2.7, { t: 0x20242d, j: 0x0f1218 }); for (const y of [2.42, 0.5]) K.box(9.62, 0.06, 0.03, 0, y, -1.08, v); K.sign(7.6, 1.15, 0, 1.5, -1.075, 0, { txt: T('HYPERCARS'), fg: 0xffffff, k: 0.92 }); K.marches([[0, 0.5, 1.5, 0xffd23f], [-1.75, 0.32, 1.5, 0xcfd6e0], [1.75, 0.2, 1.5, 0xd68b4f]], 2.5, -2.8, { c: 0x2b303a, t: 0x15181f, m: 0.2 });
        /* le fond, en lames, entre deux pylônes de lumière */
        for (let i = 0; i < 9; i++) K.box(0.86, 2.9 + (i % 2) * 0.3, 0.08, -3.9 + i * 0.975, 4.0, -4.3 + (i % 2) * 0.09, n); K.fond(5.4, 1.9, 0, 2.95, -4.12, 0, { bg: 0xf4f5f7, titre: C.lieu.toUpperCase(), bt: 0x15181f, marques: C.pal.logos.concat([1, 6, 11, 16]), n: 5 }); for (const s of [-1, 1]) { K.box(0.5, 6.4, 0.5, s * 4.75, 3.2, -4.1, n); for (const e of [-1, 1]) K.box(0.05, 6, 0.05, s * 4.75 + e * 0.2, 3.2, -3.83, v); } K.box(10, 0.5, 0.5, 0, 6.5, -4.1, n);
        for (const y of [0.55, 1.05]) K.bar([-4.75, 2.5 + y, -1.14], [4.75, 2.5 + y, -1.14], 0.022, 0xc9ced6); for (let i = 0; i <= 8; i++) K.bar([-4.75 + i * 1.1875, 2.5, -1.14], [-4.75 + i * 1.1875, 3.55, -1.14], 0.02, 0xc9ced6);
        /* les phares : deux disques et deux rayons */
        K.at(0, 0, 1.7, 0.2, () => { for (const s of [-1, 1]) K.add(new THREE.CircleGeometry(0.1, 18), K.lum(0xf4f8ff, 3), s * 0.7, 0.53, 2.26); }); K.phares = [-1, 1].map((s) => { const a = 0.2, g = K.faisceau(s * 0.7 * Math.cos(a) + 2.2 * Math.sin(a), 0.53, 1.7 + 2.2 * Math.cos(a) - s * 0.7 * Math.sin(a), 0.62, 6, true); g.rotation.set(PI / 2 - 0.03, a, 0, 'YXZ'); return g; });
        /* le mur des plaques, à l'atelier */
        K.at(0, 0, -12, 0, () => { const m = K.mat(0x2a2f38, 0.8), la = K.mat(0xc9a24a, 0.35, 0.8); K.box(8, 0.03, 6, 0, 0.015, 2.4, K.mat(0x3b4048, 0.35, 0.1)); K.box(8, 3.4, 0.12, 0, 1.7, -0.4, m); for (const s of [-1, 1]) K.box(0.12, 3.4, 6, s * 4, 1.7, 2.4, m); K.box(8, 0.1, 6, 0, 3.42, 2.4, K.mat(0x1b1e25, 0.8)); for (let i = 0; i < 4; i++) K.box(1.6, 0.04, 0.16, -2.7 + i * 1.8, 3.34, 0.7, K.lum(0xfff4dc, 1.6)); K.sign(4.4, 0.34, 0, 2.92, -0.335, 0, { txt: T('LE MUR DE L\'ÉCURIE'), fg: 0xf0c65a, k: 0.86 });
          for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) { if (r === 1 && c === 3) continue; const x = -2.7 + c * 0.9, y = 2.4 - r * 0.62, plein = r * 7 + c < 13; K.box(0.7, 0.44, 0.03, x, y, -0.325, K.mat('bois', 0.6)); if (plein) K.box(0.6, 0.34, 0.012, x, y, -0.305, la); else K.box(0.6, 0.34, 0.006, x, y, -0.307, K.mat(0x4a3a2a, 0.9)); if (plein) for (let k = 0; k < 3; k++) K.box(0.3 + ((c + k + r) % 3) * 0.07, 0.022, 0.004, x, y + 0.09 - k * 0.08, -0.297, 0x4a3410); } K.box(0.9, 0.62, 0.035, 0, 1.78, -0.322, K.mat('bois', 0.5));
          K.pneus(-3.4, 0.02, 0.4, 4, 0.36); K.outils(3.3, 0.2, -0.3); });
        K.plaque = K.group(0, 0, -12);
      },
      foule: (C) => { const w = Math.min(C.demi, 9.5), autour = (i, r) => { for (let k = 0; k < 9; k++) { const x = (r() * 2 - 1) * w, z = -0.4 + r() * 14, dx = x, dz = z - 1.9; if (dx * dx / 4.6 + dz * dz / 13 > 1 && !(Math.abs(x) < 1.5 && z > 4 && z < 11)) return [x, z, PI + x * 0.02]; } return [w * 0.9, 6, PI]; }; return [{ n: 170, place: autour, tel: 0.34, drap: 0.1, dcols: [C.pal.c1, 0xffffff, 0xffd23f, 0x2f6fd6] }, { n: 14, fin: 1, graine: 6, place: (i, r) => { const s = i & 1 ? 1 : -1; return [s * (1.9 + r() * 1.8), 5.6 + r() * 3, PI + s * 0.1]; }, tel: 0.45 }]; },
      gens(C) {
        return [
          equipier(C, 0, -3.7, -1.75, 0.8, [[0, 'applaudit', { rire: 0.8 }], [8, 'acclame', { rire: 1, saut: 0.06 }], [18.2, 'pointe', { x: 0.95, y: 0.03, z: -11.25, yaw: -2.5, rire: 0.7 }], [21.4, 'pouce', { yaw: -0.5, rire: 1 }]], { y: 2.5, id: 'chef', role: 'chef' }),
          equipier(C, 2, 3.7, -1.75, -0.8, [[0, 'poing', { rire: 0.8 }], [7, 'applaudit', { rire: 1 }], [18.2, 'applaudit', { x: 1.75, y: 0.03, z: -10.7, yaw: -2.3, rire: 0.9 }]], { y: 2.5, id: 'meca', role: 'meca', fiche: { coiffe: '' } }),
          equipier(C, 1, 4.25, -2.5, -0.9, [[0, 'applaudit', { rire: 0.8 }], [18.2, 'applaudit', { x: -1.85, y: 0.03, z: -10.9, yaw: 2.2, rire: 0.9 }]], { y: 2.5, id: 'ingenieure', role: 'chef' }),
          proche('presse', 4, -4.2, -2.5, 0.9, [[0, 'parle', { pris: 'micro', dit: 1 }], [4.4, 'applaudit', { pris: null, rire: 0.7 }]], { y: 2.5, id: 'presse', role: 'presse', plus: 1 })
        ];
      },
      pilotes(C) {
        const X = [0, -1.75, 1.75], H = [3.0, 2.82, 2.7]; return trioDe(C, X, H, -2.8, (i, moi) => { const S = [[0, 'salue', { rire: 0.8 }], [3.4 + i * 0.2, 'tient_devant', { pris: 'prix', large: 0.12, regarde: 1, rire: 0.8 }], [5 + i * 0.2, 'leve', { pris: 'prix', large: 0.13, rire: 1, crie: 0.6 }], [9, 'secoue', { pris: 'bout', rire: 1 }], [9.9, 'arrose', { pris: 'bout', jet: 1, rire: 1, crie: 0.5, yaw: [0.1, 0.8, -0.8][i] }], [13.4, moi ? 'acclame' : 'applaudit', { pris: null, yaw: 0, rire: 1, saut: 0.1 }]]; if (moi) S.push([18.2, 'mains_dos', { x: -0.85, y: 0.03, z: -11.15, yaw: 2.6, rire: 0.6, vise: [0, 1.75, -12.3] }], [21.2, 'main_coeur', { yaw: 0.45, rire: 0.9, vise: null }]); return S; }, (i) => ({ prixAu: [X[i] + 0.5, H[i], -2.4] }));
      },
      voitures: () => [{ i: 0, x: 0, z: 1.7, yaw: 0.2 }],
      cams: () => [{ t: 0, de: [1.0, 0.75, 9.4], a: [-0.3, 0.95, 7.6], vers: [0, 1.7, 0], fov: 46 }, { t: 3.4, sujet: 'moi', de: [0.9, 0.7, 3.2], a: [0.45, 0.95, 2.7], vers: [0, 1.36, 0], fov: 38 }, { t: 7.0, de: [2.6, 5.2, -4.0], a: [1.2, 5.6, -3.9], vers: [-0.5, 1.6, 6], fov: 60 }, { t: 9.9, de: [-2.4, 3.7, 2.6], a: [0.6, 3.9, 2.4], vers: [0, 3.8, -2.7], fov: 48 }, { t: 13.4, de: [4.5, 2.4, 11], a: [1.5, 7.2, 17], vers: [0, 2.2, 0], fov: 50 }, { t: 18.2, de: [0.4, 1.65, -8.3], a: [0.1, 1.62, -9.6], vers: [0, 1.7, -12.3], fov: 40 }, { t: 21.2, de: [0.6, 1.6, -8.9], a: [0.3, 1.6, -8.4], vers: [-0.1, 1.55, -12], fov: 42 }],
      debut(C) {          // la plaque dit ta vraie place, ton vrai circuit
        const g = C.K.plaque; g.clear(); C.K.box(0.8, 0.52, 0.02, 0, 1.78, -0.295, C.K.mat(0xe2b84e, 0.28, 0.85), 0, 0, 0, g); C.K.sign(0.76, 0.48, 0, 1.78, -0.283, 0, { fg: 0x2a1d08, txt: [C.lieu.toUpperCase(), parPlace(C, [T('VAINQUEUR'), T('DEUXIÈME'), T('TROISIÈME')]), '#' + C.me.num + ' ' + C.me.name], k: 0.8, font: '800 ' }, g);
      },
      vie(t, dt, C) {
        if (C.at(5.1) || C.at(13.5)) { Sfx.cheer(); for (const s of [-1, 1]) C.fx.canon(s * 5, 0.2, 60, [C.top[0].color, C.top[0].accent, 0xffffff, 0xffd23f], -s * 0.8); } if (t < 18 && Math.random() < dt * 9) { const s = Math.random() < 0.5 ? -1 : 1; C.fx.fumee(s * (3.6 + Math.random() * 2.4), 1.5, 2 + Math.random() * 5, { c: C.top[0].color, w: 0.8, gr: 2.4, life: 2.8, vy: 0.8 }); }
        C.K.phares.forEach((g) => { g.visible = t < 18.2; }); if (C.foule) C.foule.g.visible = t < 18.2;
      },
      dit(C) {
        C.dit(0.6, T('Au micro'), T('Elle n\'a pas été lavée, et personne n\'y touchera avant demain !')); C.dit(3.9, '', ''); C.dit(7.4, T('Ton ingénieur'), parPlace(C, [T('Regarde en bas. Ils sont là depuis ce matin, et ils crient ton nom.'), T('Deuxième devant tout ce monde. Demain, on parlera de nous.'), T('Un podium en hypercar. Il y a des usines qui attendent ça dix ans.')])); C.dit(12, '', ''); C.dit(18.6, T('À l\'atelier'), T('Une plaque de plus au mur. Celle-là porte ton numéro.')); C.dit(23, '', '');
      },
      retour: { voix: 'Ton ingénieur', qui: ['chef', 'meca', 'ingenieure'], meuble(K, C) { K.garages(-Math.min(C.demi, 7.5), -1.6, 2, { ry: 1.2, cols: [0x15181f, C.pal.c1], noms: [T('HYPERCARS'), 'N° ' + C.me.num] }); K.outils(4.2, -2.2, -0.4); } }
    }
  });
  Object.assign(ARRIVEES, {
    /* ---------- TOURISME : un podium bas, le public à un mètre ; le vainqueur monte sur son toit, les rivaux le chambrent ; la coupe, puis le lest pour la prochaine ---------- */
    tour: {
      titre: 'DEBOUT SUR LE TOIT', T: 22, prix: 'coupe', bout: 'eau', gouttes: [0xdff2ff, 0xffffff], prixO: { k: 1.1 },
      decor(K, C) {
        const bl = 0x1a4f8a, ja = 0xffc21a; K.fond(6.4, 2.2, 0, 0.3, -3.0, 0, { titre: T('VOITURES DE TOURISME'), bt: bl, marques: C.pal.logos.concat([2, 6, 10, 14, 18]), n: 5 }); for (const s of [-1, 1]) { K.bar([s * 3.2, 0, -3.1], [s * 3.2, 2.7, -3.1], 0.045, 0x2b2f37); K.at(s * 4.4, 0, -2.7, -s * 0.3, () => { K.bar([0, 0, 0], [0, 3.6, 0], 0.03, 0xb9bfc8); K.plane(0.8, 2.5, K.mat(s < 0 ? bl : ja, 0.9, 0, { side: THREE.DoubleSide }), s * 0.42, 2.3, 0); K.cyl(0.24, 0.26, 0.06, 0, 0.03, 0, 0x23262d); }); }
        K.marches([[-2.55, 0.2, 1.1, 0xcfd6e0], [2.55, 0.14, 1.1, 0xd68b4f]], 0, 0.9, { c: 0xf4f5f7, t: bl, n: false }); K.sign(0.3, 0.16, -2.55, 0.1, 1.456, 0, { txt: '2', fg: 0x1b2130, font: '900 ', k: 1.1 }); K.sign(0.3, 0.12, 2.55, 0.07, 1.456, 0, { txt: '3', fg: 0x1b2130, font: '900 ', k: 1.1 });
        /* une simple corde, et le public juste derrière */
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (1.5 + i * 1.35), z = 3.3 - i * 0.5; K.bar([x, 0, z], [x, 0.95, z], 0.025, ja); K.cyl(0.14, 0.16, 0.04, x, 0.02, z, 0x23262d); if (i) for (let j = 0; j < 6; j++) { const f = (u) => [x - s * 1.35 * (1 - u), 0.9 - 0.5 * u * (1 - u), z + 0.5 * (1 - u)]; K.bar(f(j / 6), f((j + 1) / 6), 0.014, [0xf2f3f5, 0xc8202c][j & 1]); } }
        /* la balance et les plaques de lest */
        K.table(-4.4, 0.2, 0.7, 1.2, bl); K.at(-4.4, 0.765, 0.2, 0.7, () => { for (let i = 0; i < 3; i++) { K.box(0.34, 0.065, 0.2, -0.32 + (i === 2 ? 0.02 : 0), 0.035 + i * 0.07, 0, K.mat(0x6a7078, 0.5, 0.4)); } K.sign(0.4, 0.2, 0.3, 0.14, 0.1, 0, { bg: ja, fg: 0x1a1a1a, txt: T('LEST'), font: '900 ' }); }); K.pneus(4.6, 0, -1.6, 4, 0.33);
      },
      foule: () => [{ n: 72, place: (i, r) => { const s = i & 1 ? 1 : -1, u = r(); return [s * (1.75 + u * 5), 4.2 - u * 1.9 + r() * 2.6, PI + s * 0.5]; }, tel: 0.34, drap: 0.08, dcols: [0x1a4f8a, 0xffc21a, 0xffffff] }],
      voitures: () => [{ i: 0, brut: 1, x: 0, z: -0.6, yaw: 0.85 }],
      gens(C) {
        return [
          equipier(C, 0, -1.55, 1.7, 1.9, [[0, 'pouce', { rire: 0.9, yaw: 2.6 }], [6, 'applaudit', { rire: 1, yaw: 2.6 }], [14, 'mains_tete', { rire: 0.9, yaw: 1.9 }], [17, 'pouce', { rire: 1, yaw: 0.4 }]], { id: 'meca', role: 'meca' }), equipier(C, 1, 1.9, 1.75, -2.6, [[0, 'applaudit', { rire: 0.9 }], [8, 'poing', { rire: 1 }], [16, 'hausse', { rire: 0.8 }]], { id: 'chef', role: 'chef' }),
          proche('cadre', 8, -3.6, 1.0, 1.2, [[0, 'mains_dos', { rire: 0.4 }], [11.6, 'tend', { x: C.mi ? [0, -1.8, 1.8][C.mi] : 0.95, z: C.mi ? 1.9 : 1.75, va: 1.5, yaw: C.mi ? [0, -2.3, 2.3][C.mi] : -1.5, pris: 'lest', rire: 0.7 }], [15.4, 'pouce', { pris: null, rire: 0.8 }]], { id: 'officiel', role: 'cadre', fiche: { age: 55, tenue: { type: 'polo', c1: 0xffc21a, pant: 0x23262d }, coiffe: { type: 'casquette', c1: 0x1a4f8a, c2: 0xffc21a } } }),
          proche('rival', 3, 4.05, 1.4, -1.6, [[0, 'pointe', { rire: 0.9 }], [6.4, 'cornes', { rire: 1 }], [12, 'applaudit', { rire: 0.8 }]], { id: 'rival', role: 'rival', plus: 1 }), proche('petit', 17, 1.05, 2.75, PI + 0.2, [[0, 'saute', { rire: 1, saut: 0.13 }], [8, 'applaudit', { rire: 1 }]], { role: 'petit', plus: 1 })
        ];
      },
      pilotes(C) {          // le toit de sa voiture ; les deux autres sur une marche à peine plus haute que le trottoir
        const k = C.car(0), h = C.haut(k, 0, -0.25), recoit = (i) => (i === C.mi ? [[13.2, 'tient_devant', { pris: 'lest', large: 0.17, y: -0.22, rire: 0.4, fronce: 0.4 }], [18.4, 'leve', { pris: 'prix', large: 0.13, rire: 1 }]] : [[14, 'pointe', { rire: 1, yaw: [0, 0.9, -0.9][i] }], [18, 'applaudit', { rire: 0.8, yaw: 0 }]]);
        return [0, 1, 2].map((i) => (i ? { x: [0, -2.55, 2.55][i], y: [0, 0.2, 0.14][i], z: 0.9, yaw: [0, 0.25, -0.25][i], prixAu: 'non', suite: [[0, 'hausse', { rire: 0.7, yaw: [0, 0.9, -0.9][i] }], [2.6, 'pointe', { rire: 1, vise: [0, 2.4, -0.6] }], [6.4 + i * 0.2, 'tient_devant', { pris: 'prix', large: 0.13, regarde: 1, rire: 0.8, yaw: 0, vise: null }], [8.2 + i * 0.2, 'leve', { pris: 'prix', large: 0.14, rire: 1 }], [11, 'applaudit', { pris: null, rire: 0.8 }], ...recoit(i)] } : { x: h[0], y: h[1], z: h[2], yaw: 0.05, prixAu: 'non', suite: [[0, 'acclame', { rire: 1, saut: 0.05, crie: 0.7 }], [3.4, 'hausse', { rire: 1, yaw: -0.7 }], [6.2, 'tient_devant', { pris: 'prix', yaw: 0, large: 0.13, regarde: 1, rire: 1 }], [8, 'leve', { pris: 'prix', large: 0.14, rire: 1, crie: 0.7 }]].concat(C.mi === 0 ? [[11.4, 'ecoute', { x: 0.1, z: 1.75, y: 0, yaw: 0.9, pris: null, rire: 0.8 }]] : [], recoit(0)) }));
      },
      cams: (C) => [{ t: 0, de: [0.3, 1.0, 7.6], a: [0.2, 1.15, 5.8], vers: [0, 1.75, -0.4], fov: 50 }, { t: 3.4, de: [-3.4, 1.2, 4.0], a: [-3.1, 1.35, 3.4], vers: [-0.9, 1.75, -0.2], fov: 48 }, { t: 7.2, sujet: 'moi', de: [0.8, 0.6, 3.0], a: [0.4, 0.85, 2.7], vers: [0, 1.38, 0], fov: 42 }, { t: 11.4, sujet: 'moi', de: C.mi ? [[0, 1.2, -1.2][C.mi], 1.35, 3.3] : [-0.7, 1.35, 2.7], a: C.mi ? [[0, 0.9, -0.9][C.mi], 1.35, 3.0] : [-0.5, 1.35, 2.4], vers: C.mi ? [[0, 0.3, -0.3][C.mi], 1.15, 0.4] : [0.4, 1.15, 0], fov: 46, suit: 1 }, { t: 18, de: [-1.2, 1.6, 7.0], a: [1.6, 4.0, 11.6], vers: [0, 1.3, -0.4], fov: 48 }],
      vie(t, dt, C) { if (C.at(0.2) || C.at(8.1)) Sfx.cheer(); if (C.at(8.1)) for (const s of [-1, 1]) C.fx.canon(s * 3.4, -1.6, 55, [0x1a4f8a, 0xffc21a, 0xffffff], -s * 0.5); void dt; },
      dit(C) {
        C.dit(0.5, T('Au micro'), T('Il est sur le toit ! L\'assurance ne va pas aimer !')); C.dit(3.2, '', ''); C.dit(3.8, T('Un rival'), T('Profite de la vue ! La prochaine fois, c\'est ma portière que tu regarderas.')); C.dit(7.2, '', ''); C.dit(12, T('Le commissaire technique'), parPlace(C, [T('Bravo pour la coupe. Et voilà ton cadeau : du lest pour la prochaine.'), T('Deuxième, donc un peu de lest aussi. Ne fais pas cette tête.'), T('Troisième : un petit lest de rien du tout. Attention à tes pieds.')])); C.dit(16, '', ''); C.dit(18.2, T('Ton mécano'), T('On le met où, ce machin ? Sous ton siège.'));
      },
      retour: { qui: ['meca', 'chef', 'rival'], meuble(K, C) { const x = -Math.min(C.demi, 7) + 1.4; K.barnum(x, -2.8, 0.3, 3.6, 2.6, 2.4, 0x1a4f8a, 0xffc21a, null); K.outils(x + 2.8, -2.4, 0.3); K.pneus(x + 3.7, 0, -2.6, 4, 0.33); K.pneus(x - 0.4, 0, -2.6, 3, 0.33); } }
    },

    /* ---------- POIDS LOURDS : la remorque d'un camion sert de scène ; les autres klaxonnent autour ; le grill fume ; un énorme volant doré ---------- */
    heavy: {
      titre: 'LA SCÈNE DES ROUTIERS', T: 23, prix: 'volant', prixO: { k: 1.5 }, lampes: { o: [0, 0.5, 0] },
      decor(K, C) {
        K.camion(4.6, -2.0, PI / 2, { c1: 0xf0f2f5, c2: C.pal.c1, ouvert: true, L: 9.4 }); K.box(9.2, 0.05, 2.4, -0.1, 1.145, -2.0, K.mat('vieux', 0.9)); K.fond(8.6, 2.25, -0.1, 1.17, -3.14, 0, { titre: T('POIDS LOURDS'), bt: 0x8a1f2b, marques: C.pal.logos.concat([0, 5, 11, 17]), n: 6 }); for (const s of [-1, 1]) K.bar([-0.1 + s * 4.55, 1.15, -3.0], [-0.1 + s * 4.55, 3.9, -3.0], 0.05, 0xc9ced6);
        K.guirlande([-4.6, 3.85, -3.0], [4.4, 3.85, -3.0], 28, 0.18, [0xffb84a, 0xff5a3a, 0xfff0cc], 0.055); /* les marches : palettes empilées */ [[0, 3], [-1.7, 2], [1.7, 1]].forEach(([x, n]) => { for (let i = 0; i < n; i++) { for (const z of [-0.35, 0, 0.35]) K.box(1.15, 0.03, 0.2, x, 1.17 + i * 0.14 + 0.125, -2.0 + z, K.mat('bois', 0.85)); for (const e of [-0.5, 0, 0.5]) K.box(0.1, 0.1, 0.95, x + e, 1.17 + i * 0.14 + 0.06, -2.0, K.mat('vieux', 0.9)); } });
        for (let i = 0; i < 4; i++) K.box(1.1, 0.06, 0.3, -3.9, 0.95 - i * 0.26, -0.55 + i * 0.28, K.mat('tole', 0.5, 0.4)); K.grill(-3.4, 2.1, 0.75); K.glaciere(-4.7, 2.0, 0.6, 0xc8202c); K.table(3.9, 1.8, -0.6, 1.7, 'vichy'); for (let i = 0; i < 6; i++) K.cyl(0.04, 0.03, 0.1, 3.4 + (i % 3) * 0.36, 0.815, 1.95 - (i % 3) * 0.24 + (i > 2 ? 0.2 : 0), [0xf2c230, 0xf5f5f2][i % 2]); K.chaise(4.9, 2.3, -0.9, 0x8a1f2b); for (const s of [-1, 1]) K.pneus(s * 2.3, 0, -0.35, 2, 0.52);
        /* deux camions de spectateurs, nez vers la scène */
        K.camion(-Math.min(C.demi, 11) + 1.8, 2.2, 1.1, { c1: 0x23406e, c2: 0x2f5fa8, L: 5.2, txt: '' }); K.camion(Math.min(C.demi, 12) - 0.6, 3.4, -1.2, { c1: 0x2e6f45, c2: 0x3f8f55, L: 5.2, txt: '' });
      },
      foule: () => [{ n: 66, place: (i, r) => [(r() * 2 - 1) * 5.6, 4.6 + r() * 5, PI], tel: 0.25, cap: 0.7, cols: [0x9a3a2a, 0x3a5478, 0x4a6a4a, 0xf2c230, 0x5a6472, 0xb8602a, 0xf2f3f5] }, { n: 8, fin: 1, graine: 6, place: (i, r) => [(i & 1 ? 1 : -1) * (1.6 + r() * 2.6), 4.7 + r() * 0.6, PI], cap: 0.8 }],
      gens(C) {
        return [
          proche('routier', 4, -2.7, 1.85, -1.2, [[0, 'pointe', { y: -0.4, rire: 0.6, vise: null }], [6, 'applaudit', { rire: 1, yaw: 2.4 }], [13, 'boit', { rire: 0.7, yaw: 1.4 }]], { id: 'pere', role: 'routier', fiche: { acc: [{ type: 'tablier' }] } }), proche('routiere', 5, 3.0, 1.45, -2.4, [[0, 'pouce', { rire: 0.9 }], [6.4, 'applaudit', { rire: 1 }], [14, 'poing', { rire: 1 }]], { id: 'routiere', role: 'routiere' }),
          equipier(C, 0, -3.1, -1.75, 0.8, [[0, 'applaudit', { rire: 0.9 }], [8, 'acclame', { rire: 1, saut: 0.05 }], [14, 'epaule', { cote: 'L', autre: 'poing', rire: 1 }]], { y: 1.17, id: 'meca', role: 'meca' }), equipier(C, 1, 3.2, -1.75, -0.8, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.8 }], [4.6, 'applaudit', { pris: null, rire: 0.9 }], [14, 'poing', { rire: 1 }]], { y: 1.17, id: 'chef', role: 'chef' }),
          proche('petit', 19, 0.9, 1.5, PI + 0.2, [[0, 'poing', { rire: 1, anime: (u, a) => { void a; } }], [5, 'saute', { rire: 1, saut: 0.14 }]], { role: 'petit', plus: 1, fiche: { coiffe: { type: 'casquette', filet: true, c1: 0x8a1f2b, c2: 0xe8e4d8 } } })
        ];
      },
      pilotes(C) {
        const X = [0, -1.7, 1.7], H = [1.59, 1.45, 1.31]; return trioDe(C, X, H, -2.0, (i, moi) => [[0, 'salue', { rire: 0.8 }], [3.8, 'tire', { rire: 1, vit: 4.2 }], [7 + i * 0.2, 'tient_devant', { pris: 'prix', large: 0.3, regarde: 1, rire: 0.9 }], [8.8 + i * 0.2, 'leve', { pris: 'prix', large: 0.32, rire: 1, crie: 0.7 }], [13.6, moi ? 'tire' : 'applaudit', { pris: null, rire: 1, vit: 4.2 }], [17.4, moi ? 'leve' : 'poing', { pris: moi ? 'prix' : null, large: 0.32, rire: 1, crie: 0.4 }]], () => ({ prixAu: 'non' }));
      },
      voitures: () => [{ i: 0, brut: 1, x: -6.2, z: -3.4, yaw: 0.55 }],
      cams: () => [{ t: 0, de: [3.4, 3.6, 13.0], a: [1.6, 3.0, 10.6], vers: [0, 1.7, -1.4], fov: 48 }, { t: 3.8, de: [-0.8, 1.3, 3.6], a: [-0.4, 1.5, 2.8], vers: [0, 2.45, -2], fov: 46 }, { t: 7.8, sujet: 'moi', de: [0.8, 0.6, 3.6], a: [0.4, 0.85, 3.2], vers: [0, 1.36, 0], fov: 42 }, { t: 12.8, de: [-4.3, 1.55, 3.9], a: [-4.0, 1.6, 3.6], vers: [-1.9, 1.5, -0.2], fov: 50 }, { t: 17.2, de: [2.0, 2.0, 9.0], a: [4.0, 5.4, 14.5], vers: [0, 1.9, -1], fov: 50 }],
      vie(t, dt, C) {
        for (const q of [0.5, 1.3, 4.1, 5.0, 5.7, 9.0, 9.7, 13.9, 14.9, 15.6, 17.8, 18.6]) if (C.at(q)) C.son.klaxon({ k: q === 4.1 || q === 9.0 ? 1.2 : 0.8 }); if (C.at(9)) { Sfx.cheer(); for (const s of [-1, 1]) C.fx.canon(s * 3.6, -0.6, 55, [0x8a1f2b, 0xffb84a, 0xffffff], -s * 0.5); }
        if (Math.random() < dt * 9) C.fx.fumee(-3.4, 1.05, 2.1, { w: 0.32, gr: 2.8, life: 2.6, vy: 0.75, c: 0xc6c6c6 }); const D = Math.min(C.demi, 11), h = (t > 3.8 && t < 6.6) || (t > 13.6 && t < 16.8); for (const [x, z] of [[-D + 1.6, 1.2], [D + 0.2, 2.6]]) if (Math.random() < dt * (h ? 16 : 4)) C.fx.fumee(x, 3.6, z, { w: 0.5, gr: 2.6, life: 2.4, vy: 1.3, c: 0x7a7a7e });
      },
      dit(C) {
        C.dit(0.5, T('Au micro'), T('Tout le monde connaît le signe ? Alors on tire la corde !')); C.dit(4, '', ''); C.dit(9.4, T('Ton chef d\'équipe'), parPlace(C, [T('Un volant en or, à ta taille. Celui du camion est à peine plus grand.'), T('Deuxième ! Cinq tonnes, et tu les fais danser.'), T('Troisième ! Avec un engin pareil, c\'est de la dentelle.')])); C.dit(12.6, '', ''); C.dit(13.2, T('Le routier au grill'), T('Les saucisses sont prêtes ! Les champions mangent en premier, les autres aussi.')); C.dit(17, '', '');
      },
      retour: { voix: 'Ton chef d\'équipe', qui: ['chef', 'meca', 'pere'], voiture: () => ({ x: 1.5, z: -0.9, yaw: 0.45 }), meuble(K, C) { const x = -Math.min(C.demi, 9) + 1.2; K.camion(x, -3.6, 0.35, { c1: 0xf0f2f5, c2: C.pal.c1, txt: T('POIDS LOURDS') }); K.grill(x + 3.2, -2.4, 0.4); K.pneus(x + 4.8, 0, -2.8, 3, 0.52); } }
    }
  });
  Object.assign(I18N.en, {
    'Ton équipe': 'Your crew', '{n} minutes de course': '{n} minutes of racing', '{n} tours de course': '{n} laps of racing',
    /* endurance */
    'LE BALCON DE L\'ENDURANCE': 'THE ENDURANCE BALCONY', 'TEMPS DU VAINQUEUR': 'WINNER\'S TIME', 'Chut. Il a posé la dernière roue, et il s\'est assis.': 'Shh. He fitted the last wheel, then he sat down.', '{d}, et voici les équipages qui sont allés au bout !': '{d}, and here are the crews who made it to the end!', 'On a gagné. Je ne sens plus mes bras, mais on a gagné.': 'We won. I can\'t feel my arms, but we won.', 'Deuxièmes ! Je dormirai avec la coupe.': 'Second! I\'m sleeping with that cup.', 'Troisièmes, et la voiture roule encore. C\'est déjà un miracle.': 'Third, and the car still runs. That\'s a miracle in itself.', 'Je ne pleure pas. C\'est la fumée des freins.': 'I\'m not crying. It\'s the brake smoke.', 'Le dormeur': 'The sleeper', 'Quoi ? C\'est fini ?': 'What? Is it over?',
    /* hypercars */
    'AU-DESSUS DE LA FOULE': 'ABOVE THE CROWD', 'HYPERCARS': 'HYPERCARS', 'LE MUR DE L\'ÉCURIE': 'THE TEAM WALL', 'Elle n\'a pas été lavée, et personne n\'y touchera avant demain !': 'She hasn\'t been washed, and nobody touches her before tomorrow!', 'Regarde en bas. Ils sont là depuis ce matin, et ils crient ton nom.': 'Look down there. They\'ve been here since this morning, shouting your name.', 'Deuxième devant tout ce monde. Demain, on parlera de nous.': 'Second in front of all these people. They\'ll talk about us tomorrow.', 'Un podium en hypercar. Il y a des usines qui attendent ça dix ans.': 'A hypercar podium. Some factories wait ten years for that.', 'À l\'atelier': 'At the workshop', 'Une plaque de plus au mur. Celle-là porte ton numéro.': 'One more plaque on the wall. This one has your number on it.',
    /* tourisme */
    'DEBOUT SUR LE TOIT': 'UP ON THE ROOF', 'VOITURES DE TOURISME': 'TOURING CARS', 'LEST': 'BALLAST', 'Il est sur le toit ! L\'assurance ne va pas aimer !': 'Up on the roof! The insurance won\'t like that!', 'Un rival': 'A rival', 'Profite de la vue ! La prochaine fois, c\'est ma portière que tu regarderas.': 'Enjoy the view! Next time, you\'ll be looking at my door.', 'Le commissaire technique': 'The scrutineer', 'Bravo pour la coupe. Et voilà ton cadeau : du lest pour la prochaine.': 'Well done on the cup. And here\'s your present: ballast for the next one.', 'Deuxième, donc un peu de lest aussi. Ne fais pas cette tête.': 'Second, so a bit of ballast too. Don\'t look at me like that.', 'Troisième : un petit lest de rien du tout. Attention à tes pieds.': 'Third: just a tiny bit of ballast. Mind your toes.', 'On le met où, ce machin ? Sous ton siège.': 'Where do we put this thing? Under your seat.',
    /* poids lourds */
    'LA SCÈNE DES ROUTIERS': 'THE TRUCKERS\' STAGE', 'POIDS LOURDS': 'HEAVY TRUCKS', 'Tout le monde connaît le signe ? Alors on tire la corde !': 'Everybody knows the sign? Then pull that cord!', 'Un volant en or, à ta taille. Celui du camion est à peine plus grand.': 'A golden steering wheel, just your size. The one in the truck is barely bigger.', 'Deuxième ! Cinq tonnes, et tu les fais danser.': 'Second! Five tonnes, and you make them dance.', 'Troisième ! Avec un engin pareil, c\'est de la dentelle.': 'Third! In a machine like that, it\'s needlework.', 'Le routier au grill': 'The trucker at the grill', 'Les saucisses sont prêtes ! Les champions mangent en premier, les autres aussi.': 'Sausages are ready! Champions eat first, and so does everyone else.'
  });
}
