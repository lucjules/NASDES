'use strict';
/* =====================================================================
   LES ARRIVÉES DES OVALES : stock-car, camions, late models, anciennes
   Une fiche par sport ; le format est en tête de 15zfb-arrivees.js, le moteur dans 15zfa-podium.js, les meubles dans 06n-fete-lieux.js.
   ===================================================================== */
{
  const PI = Math.PI;
  /* le lieu commun : une allée de la victoire au bord de l'ovale ; o : txt, c1, c2, sol, w, marques, style 'nuit' (arche de poutrelles), 'bois' (ranch, ampoules) ou 'peint' (planches peintes, années 70) */
  Fete.LIEUX.push((K) => ({
    allee(o) {
      const w = o.w || 8.6, st = o.style, a = K.mat(o.c1, 0.6), b = K.mat(o.c2, 0.6), al = K.mat(0x2b2f37, 0.5, 0.4), bo = K.mat('bois', 0.85), pt = st === 'bois' ? bo : st === 'peint' ? K.mat(0xf2ecdc, 0.8) : al;
      if (o.sol != null) { K.box(w + 0.5, 0.016, 5.8, 0, 0.012, 0.2, K.mat(o.sol, 0.9)); for (let i = 0; i < Math.round(w / 0.3); i++) for (const r of [0, 1]) if ((i + r) & 1) K.box(0.3, 0.004, 0.3, -w / 2 + 0.15 + i * 0.3, 0.023, 2.6 + r * 0.3, 0xf2f3f5); }
      /* le mur du fond et l'arche */
      if (o.marques) K.fond(w - 1, 2.3, 0, 0.35, -3.3, 0, { titre: o.txt, bt: o.c1, ft: o.ft, marques: o.marques, n: 6, bg: o.bg }); else for (let i = 0; i < Math.round(w / 0.32); i++) K.box(0.29, 1.6 + (st === 'peint' ? 0.12 * Math.abs(Math.sin(i * 0.9)) : 0), 0.04, -w / 2 + 0.16 + i * 0.32, 0.8, -3.3, st === 'peint' ? (i & 1 ? a : pt) : bo);
      for (const s of [-1, 1]) { const x = s * (w / 2 + 0.1); if (st === 'nuit') { K.treillis([x, 0, -3.1], [x, 4.4, -3.1], 0.42, al, 7); for (let i = 0; i < 4; i++) K.pneus(x + s * 0.1, i * 0.68, -2.2, 3, 0.36); } else { K.box(0.34, 4.2, 0.34, x, 2.1, -3.1, pt); if (st === 'peint') for (let i = 0; i < 6; i++) K.box(0.36, 0.34, 0.36, x, 0.35 + i * 0.68, -3.1, a); else K.bar([x, 3.4, -3.1], [x - s * 0.9, 4.25, -3.1], 0.07, bo); } }
      if (st === 'nuit') { K.treillis([-w / 2 - 0.1, 4.4, -3.1], [w / 2 + 0.1, 4.4, -3.1], 0.42, al, 14); K.box(w - 0.6, 0.86, 0.12, 0, 4.4, -2.84, a); } else K.box(w + 1, st === 'bois' ? 0.3 : 0.9, 0.2, 0, 4.3, -3.1, st === 'bois' ? bo : a);
      if (st === 'bois') { K.box(w * 0.66, 0.8, 0.08, 0, 3.75, -2.95, K.mat(0x3a2414, 0.9)); for (const s of [-1, 1]) K.bar([s * w * 0.28, 4.2, -2.98], [s * w * 0.28, 4.1, -2.98], 0.015, 0x2b2f37); } K.sign(st === 'bois' ? w * 0.62 : w - 1, st === 'bois' ? 0.62 : 0.72, 0, st === 'bois' ? 3.75 : st === 'nuit' ? 4.4 : 4.3, st === 'bois' ? -2.9 : st === 'nuit' ? -2.77 : -2.99, 0, { txt: o.arche || o.txt, fg: o.ft == null ? 0xffffff : o.ft, k: 0.85, font: st === 'peint' ? '900 ' : null, ff: st === 'peint' ? 'Georgia,"Times New Roman",serif' : null, lum: st === 'nuit' ? 0.5 : 0 });
      void b;
    }
  }));
  /* un rond de gomme brûlée sur la piste */
  const gomme = (K, x, z, r, l) => K.add(new THREE.RingGeometry(r, r + l, 56), K.mat(0x08080a, 0.98, 0, { transparent: true, opacity: 0.62 }), x, 0.028, z, 0, -PI / 2);
  /* le public derrière les barrières, de chaque côté */
  const bords = (x0, l) => (i, r) => { const s = i & 1 ? 1 : -1; return [s * (x0 + r() * l), 4.4 - r() * 6.5, -s * 1.2]; };
  const rail = (K, x) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.barriere(s * x, 3.6 - i * 2.3, PI / 2, 2.2); };
  const rubans = (C, k) => [C.top[0].color, C.top[0].accent, 0xffffff, 0xffd23f].concat(k || []);

  Object.assign(ARRIVEES, {
    /* ---------- STOCK-CAR : le vainqueur brûle ses pneus, prend le drapeau au commissaire, puis l'allée de la victoire : trophée géant, pluie de confettis, casquettes des sponsors ---------- */
    stock: {
      titre: 'L\'ALLÉE DE LA VICTOIRE', T: 25, prix: 'geant', bout: 'soda', prixO: { haut: 1.5 }, gouttes: [0xff9a3a, 0xffd9a0, 0xffffff],
      decor(K, C) {
        K.allee({ txt: T('STOCK-CAR'), arche: T('VICTOIRE'), c1: 0xb01c24, c2: 0xffd23f, style: 'nuit', w: 9.4, marques: C.pal.logos.concat([0, 4, 8, 12, 17]) }); rail(K, 5.6); gomme(K, 0, 4.6, 1.5, 0.32); gomme(K, 0.5, 4.2, 2.0, 0.26); gomme(K, -0.7, 5.1, 1.1, 0.3);
        for (const s of [-1, 1]) { K.projecteur(s * 5.6, -1.9, 4.6, -s * 0.5); K.sono(s * 4.0, -2.7, -s * 0.1, 2); } K.table(3.5, -1.3, -0.5, 1.5, 0xb01c24); for (let i = 0; i < 6; i++) { const h = Coiffes.KIND.casquette({ x: 0.078, z: 0.098, cz: 0, y: -0.03, top: 0.06 }, 1, { c1: [0xb01c24, 0x1d4fa8, 0xffd23f, 0x17191e, 0x2e9e55, 0xf2f3f5][i], c2: 0xf0f2f5, logo: [0, 4, 8, 12, 17, 3][i] }); h.position.set(3.02 + (i % 3) * 0.42, 0.8, -1.28 + (i > 2 ? 0.27 : 0) + (i % 3) * 0.2); h.rotation.y = -0.5; K.g.add(h); }
      },
      foule: () => [{ n: 80, place: bords(6.3, 3.2), tel: 0.28, drap: 0.12, dcols: [0x17191e, 0xffffff, 0xb01c24] }, { n: 10, fin: 1, graine: 5, place: (i, r) => { const s = i & 1 ? 1 : -1; return [s * (6.1 + r() * 0.8), 2.8 - r() * 3.6, -s * 1.3]; }, tel: 0.4 }],
      voitures: (C) => [{ i: 0, x: -0.3, z: -1.3, yaw: 0.95 }, { car: C.top[0], i: 'b', pilote: 1, x: 0, z: 4.4, yaw: 0 }],
      gens(C) {
        return [
          equipier(C, 0, 2.05, 0.9, -2.2, [[0, 'poing', { rire: 0.9, des: 5 }], [8, 'applaudit', { rire: 1 }], [15.4, 'leve', { pris: 'casquette', large: 0.1, rire: 1, yaw: -0.4 }]], { id: 'chef', role: 'chef', des: 5.2 }),
          equipier(C, 1, -2.7, 0.5, 0.9, [[0, 'acclame', { rire: 1, saut: 0.12 }], [10, 'applaudit', { rire: 1 }], [15.6, 'leve', { pris: 'casquette', large: 0.1, rire: 1, yaw: 0.3 }]], { id: 'meca', role: 'meca', des: 5.2, fiche: { coiffe: '' } }),
          equipier(C, 2, 2.75, 0.2, -1.1, [[0, 'applaudit', { rire: 1 }], [9.8, 'acclame', { rire: 1, saut: 0.1 }], [15.5, 'poing', { rire: 1, yaw: -0.3 }]], { id: 'meca2', role: 'meca', des: 5.2, fiche: { coiffe: '' } }),
          equipier(C, 4, -3.4, -0.3, 0.8, [[0, 'poing', { rire: 0.9 }], [9.6, 'acclame', { rire: 1, saut: 0.1 }]], { id: 'meca3', role: 'meca', des: 5.2, plus: 1, fiche: { coiffe: '' } }),
          quelquun({ sexe: 'h', age: 58, corpulence: 0.5, cheveux: 'court', chev: 'gris', barbe: 0.3, tenue: { type: 'chemisette', c1: 0xf4f5f7, pant: 0x17191e, motif: 1 }, coiffe: { type: 'casquette', c1: 0x17191e, c2: 0xffffff } }, -0.95, 2.35, 1.35, [[0, 'tend', { pris: 'drapeau', rire: 0.6 }], [7, 'poignee', { pris: null, rire: 0.8 }], [9, 'applaudit', { x: -1.9, z: 1.7, va: 1.1, yaw: 1.2, rire: 0.8 }]], { id: 'commissaire', role: 'commissaire', des: 5.2 }),
          proche('camera', 3, 3.6, 3.4, -2.4, [[0, 'filme', { rire: 0 }]], { role: 'camera', plus: 1, des: 5.2 })
        ];
      },
      pilotes(C) {
        const R = [[0, 2.3], [-1.55, 1.3], [1.45, 1.35]]; return [0, 1, 2].map((i) => ({ des: 5.2, x: R[i][0], z: R[i][1], yaw: i ? -R[i][0] * 0.15 : -1.35, prixAu: [[-1.35, 0, 0.95], [-2.15, 0, 1.5], [2.15, 0, 1.25]][i], casqueAu: i ? null : [0.75, 0, 1.6, 0.6], suite: i ? [[0, 'applaudit', { rire: 0.6 }], [10.6 + i * 0.3, 'tient_devant', { pris: 'prix', large: 0.16, regarde: 1, rire: 0.8, yaw: 0 }], [12.4 + i * 0.2, 'leve', { pris: 'prix', large: 0.17, rire: 0.9 }], [15.4, 'pouce', { pris: null, rire: 0.8 }]] : [[0, 'ecoute', { rire: 0.9 }], [6.9, 'poignee', { rire: 1 }], [7.7, 'agite', { pris: 'drapeau', autre: 'poing', yaw: 0.1, rire: 1, crie: 0.8 }], [10.6, 'tient_devant', { pris: 'prix', x: 0, z: 1.5, va: 0.6, yaw: 0, large: 0.16, regarde: 1, rire: 1 }], [12.4, 'leve', { pris: 'prix', large: 0.17, rire: 1, crie: 0.7 }], [16, 'leve', { pris: 'casquette', large: 0.1, rire: 1 }], [21, 'cornes', { pris: null, rire: 1, crie: 0.5 }]] }));
      },
      cams: () => [{ t: 0, de: [4.4, 1.1, 11.4], a: [2.2, 1.2, 10.6], vers: [0, 0.8, 4.2], fov: 48 }, { t: 5.2, de: [1.6, 1.5, 6.2], a: [1.0, 1.5, 5.2], vers: [-0.35, 1.35, 2.2], fov: 38 }, { t: 7.7, de: [-0.9, 0.8, 5.6], a: [0.4, 1.0, 5.3], vers: [0, 1.75, 2.2], fov: 48 }, { t: 10.5, de: [2.6, 1.4, 8.2], a: [0.8, 1.3, 6.2], vers: [0, 1.45, 0.6], fov: 42 }, { t: 14, sujet: 'moi', de: [1.0, 0.9, 3.0], a: [0.6, 1.1, 2.7], vers: [0, 1.45, 0], fov: 44 }, { t: 18.6, de: [-4.4, 1.8, 9.6], a: [-1.6, 5.2, 13], vers: [0, 2.2, -0.8], fov: 48 }],
      photo: { t: 17.2, d: 1.3, txt: (C) => T('Stock-car') + ' · ' + C.lieu },
      vie(t, dt, C) {
        const k = C.car('b'); if (k) { if (t < 5.2) { const a = t * 3.1; k.braque = -0.5; C.roule(k, Math.sin(a) * 1.0, 4.4 + Math.cos(a) * 1.0, a + PI * 0.62); const q = k.yaw; for (let i = 0; i < 2; i++) if (t < 3.7 && Math.random() < dt * 34) C.fx.fumee(k.x - Math.sin(q) * 1.9 + (Math.random() - 0.5), 0.35, k.z - Math.cos(q) * 1.9, { w: 1, gr: 2.4, life: 1.5, vy: 0.6, c: 0xe6e6e8 }); } else if (!k.fini) { k.fini = 1; C.cache(k, 1); } } const g = C.car(0); if (g) C.cache(g, t < 5.2);
        if (C.at(0.6) || C.at(2.8)) Sfx.cheer(); if (C.at(7.8) || C.at(12.5)) { Sfx.cheer(); for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) C.fx.canon(s * 4.6, z, 60, rubans(C), -s * 0.9); } if (t > 12.4 && t < 23 && Math.random() < dt * 42) C.fx.confettis(4, rubans(C), { y: 5.4, h: 2, l: 10, p: 7, z: 1.5 }); if (C.nuit) for (const [q, x] of [[8.4, -9], [12.8, 8], [19, -7], [20, 9], [21.2, -2], [22.4, 6]]) if (C.at(q)) C.fx.bouquet(x, 15, -26, rubans(C)[(q * 7 | 0) % 4], 10);
      },
      dit(C) {
        const g = C.top[0]; C.dit(0.6, T('Au micro'), T('{n} brûle ce qui lui reste de pneus !', { n: '#' + g.num + ' ' + g.name })); C.dit(4.8, '', ''); C.dit(5.6, T('Le commissaire'), T('Tiens, le drapeau est à toi. Rends-moi au moins le manche.')); C.dit(10, '', ''); C.dit(14, T('Ton chef d\'équipe'), parPlace(C, [T('Casquette rouge, photo. Casquette bleue, photo. Souris, c\'est eux qui paient les pneus !'), T('Deuxième ! La casquette te va mieux que le casque.'), T('Troisième ! Mets la casquette, on fait la photo quand même.')])); C.dit(18.4, '', '');
      },
      retour: { voix: 'Ton chef d\'équipe', qui: ['chef', 'meca', 'meca2'], meuble(K, C) { const x = -Math.min(C.demi, 7) + 1; K.fond(4.2, 2.1, x + 0.6, 0.2, -3, 0.35, { titre: T('STOCK-CAR'), bt: 0xb01c24, marques: [0, 4, 8, 12] }); for (let i = 0; i < 3; i++) K.pneus(x + 0.2 + i * 0.85, 0, -1.7 - i * 0.25, 4, 0.36); K.outils(x + 3.2, -2.6, 0.3); K.projecteur(x - 0.4, -2.2, 4.2, 0.5); } }
    },

    /* ---------- CAMIONS : la même allée en version ranch, ampoules et musique ; toute l'équipe saute dans la benne, et on lève un ceinturon ---------- */
    truck: {
      titre: 'TOUT LE MONDE DANS LA BENNE', T: 22, prix: 'ceinture', bout: 'soda', prixO: { k: 1.15 },
      decor(K, C) {
        K.allee({ txt: T('CAMIONS'), c1: 0x8a4a1c, c2: 0xf2c230, style: 'bois', w: 9, ft: 0xffe08a }); const L = [0xffd890, 0xffb84a, 0xfff0cc]; for (const s of [-1, 1]) { K.box(0.2, 3.6, 0.2, s * 5.0, 1.8, 3.1, K.mat('bois', 0.85)); K.guirlande([s * 4.6, 4.1, -3], [s * 5.0, 3.5, 3.1], 18, 0.35, L, 0.05); K.guirlande([s * 5.0, 3.5, 3.1], [-s * 0.3, 4.05, -3], 26, 0.5, L, 0.05); }
        for (const [x, z, r] of [[-3.6, -2.2, 0.2], [-2.6, -2.35, -0.1], [-3.1, -2.25, 0.05], [3.5, -2.2, -0.2], [2.6, -2.35, 0.1]]) K.foin(x, x === -3.1 ? 0.42 : 0, z, r, 1); for (const s of [-1, 1]) K.foin(s * 2.6, 0, 1.55, s * 0.25, 1.05); K.glaciere(-3.7, 1.0, 0.7, 0xc8202c); K.chaise(-4.2, 0.1, 0.9); K.chaise(4.1, -0.2, -0.8, 0x8a4a1c); K.grill(4.0, 1.8, -0.9);
        /* fers à cheval et roue de chariot au mur */
        for (const s of [-1, 1]) { K.tor(0.5, 0.05, s * 3.4, 1.5, -3.22, K.mat('vieux', 0.9)); for (let i = 0; i < 4; i++) { const a = i * PI / 4; K.bar([s * 3.4 - Math.cos(a) * 0.5, 1.5 - Math.sin(a) * 0.5, -3.22], [s * 3.4 + Math.cos(a) * 0.5, 1.5 + Math.sin(a) * 0.5, -3.22], 0.025, K.mat('vieux', 0.9)); } } rail(K, 5.8); void C;
      },
      foule: () => [{ n: 60, place: bords(6.4, 2.6), tel: 0.22, cap: 0.7 }, { n: 8, fin: 1, graine: 4, place: (i, r) => { const s = i & 1 ? 1 : -1; return [s * (6.2 + r() * 0.7), 2.6 - r() * 3, -s * 1.3]; }, cap: 0.8 }],
      voitures: () => [{ i: 0, x: 0, z: -0.5, yaw: PI + 0.32 }],
      gens(C) {          // chacun court, puis saute dans la benne ; la hauteur vient du vrai plateau
        const k = C.car && C.car(0), P = [[-0.55, -1.35], [0.55, -1.3], [-0.6, -2.0], [0.62, -2.05]].map(([x, z]) => (k ? C.haut(k, x, z) : [x, 1, z])), S = [[-3.4, 2.2], [3.4, 1.8], [-2.9, 3.0], [2.8, 3.0]], saute = (i, d, S2) => [[0, 'applaudit', { rire: 1 }], [d, 'acclame', { x: P[i][0], y: P[i][1], z: P[i][2], va: 0.95, yaw: 0, rire: 1, saut: 0.1 }], ...S2];
        return [
          equipier(C, 0, S[0][0], S[0][1], 1.2, saute(0, 3.4, [[9.4, 'epaule', { cote: 'L', rire: 1, autre: 'poing' }], [15, 'danse', { rire: 1 }]]), { id: 'chef', role: 'chef' }), equipier(C, 1, S[1][0], S[1][1], -1.2, saute(1, 3.9, [[9.2, 'poing', { rire: 1 }], [15, 'danse', { rire: 1 }]]), { id: 'meca', role: 'meca' }),
          equipier(C, 2, S[2][0], S[2][1], 1.6, saute(2, 4.6, [[12, 'applaudit', { rire: 1 }], [15.4, 'danse', { rire: 1 }]]), { id: 'meca2', role: 'meca' }), equipier(C, 3, S[3][0], S[3][1], -1.6, saute(3, 5.1, [[11, 'cornes', { rire: 1 }], [15.4, 'danse', { rire: 1 }]]), { id: 'meca3', role: 'meca', plus: 1 }),
          proche('annonceur', 6, 4.3, 3.0, -2.2, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.8 }], [3.4, 'applaudit', { pris: null, rire: 1 }], [15, 'danse', { rire: 0.8 }]], { id: 'annonceur', role: 'annonceur', plus: 1, fiche: { age: 56, corpulence: 0.7, barbe: 0.8, chev: 'gris', tenue: { type: 'chemise', c1: 0x8a4a1c, pant: 0x2b3a55 }, coiffe: { type: 'chapeau', cow: true, c1: 0xd8c39a } } }),
          proche('pere', 9, -4.15, 1.55, 1.2, [[0, 'boit', { rire: 0.6 }], [6, 'applaudit', { rire: 0.9 }]], { id: 'pere', role: 'pere', plus: 1, fiche: { coiffe: { type: 'chapeau', cow: true, c1: 0x5a3a22 } } })
        ];
      },
      pilotes(C) {
        const k = C.car(0), b = C.haut(k, 0, -1.75); return [0, 1, 2].map((i) => (i ? { x: [0, -2.6, 2.6][i], y: 0.44, z: 1.5, yaw: [0, 0.35, -0.35][i], prixAu: 'non', suite: [[0, 'applaudit', { rire: 0.6 }], [8.6, 'tient_devant', { pris: 'prix', large: 0.3, regarde: 1, rire: 0.8, yaw: 0 }], [10.4, 'leve', { pris: 'prix', large: 0.32, rire: 0.9 }], [15, 'danse', { pris: null, rire: 0.9 }]] } : { x: b[0], y: b[1], z: b[2], yaw: 0, prixAu: 'non', suite: [[0, 'poing', { rire: 1, crie: 0.4 }], [3.2, 'acclame', { rire: 1, saut: 0.08 }], [7.4, 'tient_devant', { pris: 'prix', large: 0.3, y: -0.12, regarde: 1, rire: 1 }], [9.6, 'leve', { pris: 'prix', large: 0.32, rire: 1, crie: 0.7 }], [15, 'danse', { pris: null, rire: 1 }], [19, 'leve', { pris: 'prix', large: 0.32, rire: 1 }]] }));
      },
      cams: () => [{ t: 0, de: [-4.4, 1.5, 9.4], a: [-2.2, 1.5, 7.6], vers: [0.1, 1.6, 0], fov: 46 }, { t: 6.8, sujet: 'moi', de: [0.7, 0.6, 3.3], a: [0.35, 0.9, 2.8], vers: [0, 1.4, 0], fov: 40 }, { t: 11.4, de: [2.6, 0.9, 6.4], a: [0.2, 1.1, 6.2], vers: [0, 1.9, 0], fov: 46 }, { t: 15.6, de: [-1.4, 1.6, 7.8], a: [1.6, 4.4, 11.5], vers: [0, 1.7, -0.4], fov: 46 }],
      vie(t, dt, C) {
        if (C.at(0.4)) C.son.rythme({ bpm: 116, s: 20, style: 'route' }); for (const q of [4.35, 4.85, 5.55, 6.05]) if (C.at(q)) C.sec = 1; C.sec = Math.max(0, (C.sec || 0) - dt * 2.4); const k = C.car(0); if (k) { k.y = null; k.rx = -Math.sin(C.sec * 9) * 0.018 * C.sec; C.putCar(k); }
        if (C.at(9.7)) { Sfx.cheer(); for (const s of [-1, 1]) C.fx.canon(s * 4.4, 0.6, 60, [0xffd890, 0xc8202c, 0xffffff, 0x2a4fa8], -s * 0.9); } if (Math.random() < dt * 3) C.fx.fumee(4.0, 1.05, 1.8, { w: 0.3, gr: 2.6, life: 2.2, vy: 0.6, c: 0xc8c8c8 });
      },
      dit(C) {
        C.dit(0.5, T('Au micro'), T('Ici, on ne monte pas sur un podium. On monte dans la benne !')); C.dit(3.6, '', ''); C.dit(5.4, T('Ton chef d\'équipe'), T('Poussez-vous, j\'arrive !')); C.dit(7.4, '', ''); C.dit(11.4, T('Ton chef d\'équipe'), parPlace(C, [T('Un ceinturon pareil, ça se porte même au supermarché.'), T('Deuxième. Le ceinturon est à peine plus petit.'), T('Troisième ! On a le ceinturon, il manque le chapeau.')])); C.dit(15.4, '', '');
      },
      retour: { voix: 'Ton chef d\'équipe', qui: ['chef', 'meca', 'pere'], meuble(K, C) { const x = -Math.min(C.demi, 7) + 1; K.pickup(x, -2.4, 0.5, 0x8a4a1c); K.foin(x + 2.2, 0, -2.2, 0.3); K.foin(x + 3.1, 0, -2.4, 0); K.foin(x + 2.6, 0.42, -2.3, 0.15); K.glaciere(x + 2.2, -1.3, 0.3); } }
    },

    /* ---------- LATE MODELS : la ligne de départ d'un petit ovale ; toute la famille descend sur la piste ; le trophée est plus haut que toi ; photo de groupe ---------- */
    late: {
      titre: 'LA FAMILLE SUR LA PISTE', T: 21, prix: 'geant', prixO: { haut: 3.3 },
      decor(K, C) {
        /* une ligne de damier, un panneau de tôle peint à la main, un vieux gradin : rien d'autre */
        K.box(Math.min(C.demi, 7) * 2, 0.006, 0.9, 0, 0.016, -0.3, K.mat('damier', 0.9, 0, { u: 10, v: 0.7 })); K.at(-4.3, 0, -3.0, 0.3, () => { for (const s of [-1, 1]) K.bar([s * 1.5, 0, 0], [s * 1.5, 2.7, 0], 0.05, K.mat('vieux', 0.9)); K.box(3.3, 1.3, 0.05, 0, 2.05, 0, K.mat(0xf2ecdc, 0.85)); K.sign(3.1, 1.2, 0, 2.05, 0.03, 0, { txt: [C.lieu.toUpperCase(), T('CE SOIR : LATE MODELS')], fg: [0xb01c24, 0x1d2f55], k: 0.72, font: '900 ', ff: 'Georgia,"Times New Roman",serif' }); });
        K.gradin(4.7, -2.8, -0.35, 4.2, 4); K.pickup(-6.2, -4.6, 0.6, 0x3a5f7a); K.glaciere(3.2, 1.0, -0.4); K.chaise(4.0, 0.7, -0.9, 0x2e7d4a); K.chaise(4.6, 1.5, -1.1, 0xc8202c); K.projecteur(-5.4, 0.6, 5, 0.6);
      },
      foule: () => [{ n: 22, assis: 1, place: (i, r) => { const g = i % 4, u = (i / 22 - 0.5) * 3.8, a = -0.35; return [4.7 + u * Math.cos(a) - g * 0.72 * Math.sin(a), -2.8 - u * Math.sin(a) - g * 0.72 * Math.cos(a), a, 0.42 + g * 0.38 - 0.1]; }, tel: 0.2, cap: 0.6 }],
      voitures: () => [{ i: 0, x: -1.0, z: -1.7, yaw: 0.85 }],
      gens(C) {          // ils arrivent en courant du bord de la piste, puis se rangent pour la photo
        const vient = (x0, z0, d, x1, z1, g, o, ph) => [[0, 'court', { v: 2, rire: 1 }], [0.05, 'court', { x: x1 + (x1 < 0 ? -1.1 : 1.1), z: z1 + 0.5, va: d, yaw: 0, rire: 1 }], [d + 0.1, g, Object.assign({ yaw: x1 < 0 ? 1.1 : -1.1, rire: 1 }, o)], [12.2, ph || 'repos', { x: x1, z: z1, va: 1, yaw: 0, rire: 1, vise: null, cote: x1 < 0 ? 'L' : 'R' }]], P = (nom, n, x0, z0, d, x1, z1, g, o, id, plus, ph, f) => proche(nom, n, x0, z0, 0, vient(x0, z0, d, x1, z1, g, o, ph), { id, role: nom, plus, fiche: f });
        return [
          equipier(C, 0, -5.4, 3.0, 0, vient(-5.4, 3.0, 2.2, -0.95, 0.95, 'applaudit', {}, 'epaule'), { id: 'meca', role: 'meca' }), quelquun(Toi.mere(C.look), 5.6, 3.2, 0, vient(5.6, 3.2, 2.4, 0.85, 0.95, 'main_coeur', { haut: 0.5 }, 'epaule'), { id: 'mere', role: 'mere' }), quelquun(Toi.pere(C.look), 5.9, 1.8, 0, vient(5.9, 1.8, 2.7, 1.7, 0.75, 'poing', {}, 'bras_croises'), { id: 'pere', role: 'pere' }),
          P('petite', 4, -4.9, 4.2, 1.9, -0.55, 1.75, 'saute', { saut: 0.14 }, 'petite', 0, 'pouce'), P('petit', 6, 4.6, 4.4, 2.0, 0.55, 1.75, 'saute', { saut: 0.16 }, 'petit', 0, 'cornes'), P('mamie', 2, -5.9, 1.8, 3.6, -1.75, 0.8, 'applaudit', {}, 'mamie', 1, 'main_coeur'), P('papi', 3, 6.1, 0.9, 3.9, 2.45, 0.6, 'pouce', {}, 'papi', 1, 'pouce'), P('voisin', 4, -5.8, 0.6, 3.2, -2.5, 0.65, 'boit', {}, 'voisin', 1, 'poing')
        ];
      },
      pilotes(C) {          // le trophée se tient debout tout seul : on passe le bras autour
        const X = [0.12, -3.5, 3.55], Z = [0.85, 0.7, 0.15]; return [0, 1, 2].map((i) => { const moi = i === C.mi, x = moi ? 0.12 : X[i === 0 ? C.mi : i], z = moi ? 0.85 : Z[i === 0 ? C.mi : i]; return { x, z, yaw: 0, prixAu: [x - 0.5, 0, z + 0.02], suite: moi ? [[0, 'poing', { rire: 1, crie: 0.4 }], [3, 'main_coeur', { rire: 1, haut: 0.4 }], [6.2, 'montre', { rire: 0.9, yaw: -0.7, vise: [x - 0.5, 1.9, z] }], [9, 'epaule', { cote: 'R', yaw: 0, rire: 1, vise: null }], [16.4, 'poing', { rire: 1, crie: 0.5 }]] : [[0, 'applaudit', { rire: 0.6 }], [9, 'epaule', { cote: 'R', rire: 0.7 }]] }; });
      },
      photo: { t: 14.4, d: 2.6, txt: (C) => T('La famille, au complet') + ' · ' + C.lieu },
      cams: () => [{ t: 0, de: [-3.8, 1.5, 8.6], a: [-1.8, 1.4, 6.4], vers: [0.4, 1.1, 0], fov: 46 }, { t: 5, sujet: 'moi', de: [0.9, 0.95, 2.9], a: [0.4, 1.0, 2.9], vers: [-0.25, 1.3, 0], fov: 44 }, { t: 9.4, de: [2.4, 1.1, 6.2], a: [0.6, 1.3, 6.2], vers: [0, 1.2, 0.6], fov: 44 }, { t: 13.2, de: [0, 1.45, 7.2], a: [0, 1.45, 7.0], vers: [0, 1.12, 0.8], fov: 42, fixe: 1 }, { t: 17.2, de: [0.4, 1.5, 7.2], a: [2.4, 4.2, 12], vers: [0, 1.2, 0], fov: 44 }],
      vie(t, dt, C) { if (C.at(1.2) || C.at(16.6)) Sfx.cheer(); void dt; },
      dit(C) {
        C.dit(0.5, T('Au haut-parleur'), T('Les familles peuvent descendre. Doucement, on a dit doucement !')); C.dit(4.4, '', ''); C.dit(5.6, T('Ton frère mécano'), parPlace(C, [T('Il est plus grand que toi. Et il ne rentrera jamais dans la camionnette.'), T('Deuxième, et regarde la taille du trophée ! Maman va le mettre où ?'), T('Troisième ! On le posera à côté de la télé. Ou à la place de la télé.')])); C.dit(9.6, '', ''); C.dit(12.4, T('Ta mère'), T('Le voisin aussi, allez, il a prêté sa remorque.')); C.dit(14.2, '', '');
      },
      retour: { voix: 'Ton frère mécano', qui: ['meca', 'pere', 'mere'], meuble(K, C) { const x = -Math.min(C.demi, 7) + 1.2; K.pickup(x, -2.4, 0.55, 0x3a5f7a); K.outils(x + 2.3, -2.0, 0.3); K.chaise(x + 3.4, -2.2, 0.3, 0x2e7d4a); K.glaciere(x + 2.8, -1.3, 0.2); } }
    },

    /* ---------- ANCIENNES : la même allée en planches peintes, l'image usée des années 70 ; moustaches, chapeaux, couronne de fleurs, coupe d'époque ---------- */
    retro: {
      titre: 'L\'ALLÉE DE LA VICTOIRE, 1973', T: 22, prix: 'epoque', bout: 'champ', film: 1, prixO: { k: 1.2 },
      pilote(F, c) { if (F.sexe !== 'f' && (c.id | 0) % 3 !== 2) { F.acc = F.acc.concat([{ type: 'moustache', c1: F.age > 52 ? 0x9a948a : 0x3a2416 }]); F.barbe = 0; } return F; },
      decor(K, C) {
        const cr = 0xf2ecdc, or = 0xe0972c, br = 0x7a2f1c; K.allee({ arche: T('VICTOIRE'), c1: 0xc85a1e, c2: or, style: 'peint', w: 8.4, ft: cr }); /* rayures d'époque : orange, jaune, brun */ [0xc85a1e, or, br].forEach((c, i) => { K.box(8.4, 0.16, 0.03, 0, 1.0 - i * 0.18, -3.26, K.mat(c, 0.8)); K.tor(1.05 - i * 0.18, 0.075, 0, 1.05, -3.24, K.mat(c, 0.8), 0, 0, PI); });
        K.caisse(1.15, 0.5, 0.9, 0, 0, 0.1, 1, '#c85a1e'); K.caisse(1.05, 0.34, 0.9, -1.12, 0, 0.1, 2, '#7a2f1c'); K.caisse(1.05, 0.24, 0.9, 1.12, 0, 0.1, 3, '#7a2f1c'); K.fanions([-4.3, 4.2, -3], [-5.4, 2.8, 2.6], 14, 0.4, [0xc85a1e, cr, or], 0.3); K.fanions([4.3, 4.2, -3], [5.4, 2.8, 2.6], 14, 0.4, [0xc85a1e, cr, or], 0.3);
        /* la corde et ses poteaux dorés, la sono en pavillon, les bouquets */
        for (const s of [-1, 1]) { const m = K.mat(0xc9a24a, 0.4, 0.6); for (let i = 0; i < 3; i++) { const x = s * (2.2 + i * 1.3); K.cyl(0.03, 0.03, 0.95, x, 0.475, 2.0, m); K.cyl(0.17, 0.2, 0.05, x, 0.025, 2.0, m); K.ball(0.055, x, 0.98, 2.0, m); if (i) for (let j = 0; j < 8; j++) { const f = (u) => [x - s * 1.3 * (1 - u), 0.88 - 0.7 * u * (1 - u), 2.0]; K.bar(f(j / 8), f((j + 1) / 8), 0.02, 0x8a1f2b); } } K.bar([s * 4.8, 0, -1.6], [s * 4.8, 3.3, -1.6], 0.04, cr); K.add(new THREE.CylinderGeometry(0.34, 0.06, 0.55, 20, 1, true), K.mat(0xb9b2a0, 0.5, 0.3, { side: THREE.DoubleSide }), s * 4.6, 3.3, -1.3, -s * 0.5, PI / 2); }
        for (const x of [-1.95, 1.95]) { K.cyl(0.2, 0.15, 0.36, x, 0.18, 0.5, br); for (let i = 0; i < 12; i++) K.ball(0.085, x + Math.cos(i * 2.4) * 0.17, 0.44 + (i % 3) * 0.06, 0.5 + Math.sin(i * 2.4) * 0.17, [0xe8562a, cr, 0xffd23f, 0x3f8f45][i % 4]); } void C;
      },
      foule: () => [{ n: 46, place: (i, r) => { const s = i & 1 ? 1 : -1; return [s * (2.6 + r() * 3.6), 2.8 + r() * 2.6, PI + s * 0.25]; }, tel: 0, gai: 0.7, cols: [0xc85a1e, 0xe0972c, 0x7a2f1c, 0xf2ecdc, 0x4a6a4a, 0x3a5f7a, 0xb89a5a], cap: 0.2 }],
      voitures: () => [{ i: 0, x: 5.0, z: -1.7, yaw: -0.6 }],
      gens(C) {
        const mo = (c) => ({ acc: [{ type: 'moustache', c1: c }] }); return [
          equipier(C, 0, -2.45, 0.75, 1.0, [[0, 'applaudit', { rire: 0.7 }], [9.4, 'main_coeur', { rire: 0.8 }], [14, 'applaudit', { rire: 0.9 }]], { id: 'meca', role: 'meca', fiche: mo(0x8a8478) }), equipier(C, 1, -3.1, 0.2, 1.0, [[0, 'essuie', { rire: 0.5 }], [5, 'applaudit', { rire: 0.8 }]], { id: 'meca2', role: 'meca', fiche: Object.assign({ coiffe: { type: 'casquette', c1: 0xf2f2ee, c2: 0xc85a1e } }, mo(0x3a2416)) }),
          proche('ancien', 3, 2.5, 0.6, -1.2, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.6 }], [4.2, 'applaudit', { pris: null, rire: 0.7 }], [9, 'applaudit', { rire: 0.8 }]], { id: 'president', role: 'ancien', fiche: { age: 58, tenue: { type: 'costume', c1: 0x9a6a34, c2: 0xe0972c, pant: 0x7a5230 }, acc: [{ type: 'moustache', c1: 0x6a6258 }] } }),
          quelquun({ sexe: 'f', age: 44, cheveux: 'long', chev: 'roux', tenue: { type: 'costume', c1: 0xe0972c, c2: 0xf2ecdc, cravate: false, pant: 0xf2ecdc } }, -0.5, 1.25, PI - 0.4, [[0, 'tient_devant', { pris: 'fleurs', large: 0.1, rire: 0.8 }], [5.6, 'applaudit', { pris: null, rire: 1 }], [8.4, 'applaudit', { x: -1.8, z: 1.4, va: 1.2, yaw: 0.9, rire: 0.9 }]], { id: 'dame', role: 'dame' }),
          quelquun({ sexe: 'h', age: 38, cheveux: 'long', chev: 'brun', tenue: { type: 'veste', c1: 0x7a2f1c, pant: 0x4a3a2a } }, -2.9, 2.9, PI - 0.7, [[0, 'filme', { rire: 0 }]], { role: 'camera', plus: 1, fiche: mo(0x3a2416) })
        ];
      },
      pilotes(C) {
        const X = [0, -1.12, 1.12], H = [0.5, 0.34, 0.24]; return trioDe(C, X, H, 0.1, (i, moi) => [[0, 'salue', { rire: 0.7 }], [4.8 + i * 0.3, 'main_coeur', { porte: i ? null : 'fleurs', rire: 0.9 }], [7.6 + i * 0.2, 'tient_devant', { pris: 'prix', large: 0.13, regarde: 1, rire: 0.8 }], [9.4 + i * 0.2, 'leve', { pris: 'prix', large: 0.14, rire: 1 }], [13.6, 'secoue', { pris: 'bout', rire: 0.9 }], [14.6, i ? 'boit' : 'arrose', { pris: 'bout', jet: i ? 0 : 1, rire: 1 }], [17.6, moi ? 'leve' : 'salue', { pris: moi ? 'prix' : null, large: 0.14, rire: 1 }]], (i) => ({ prixAu: [X[i] + 0.36, H[i], 0.4], casqueAu: [X[i] - 0.36, H[i], -0.12, 0.4] }));
      },
      cams: () => [{ t: 0, de: [2.6, 1.6, 8.8], a: [1.2, 1.5, 7.0], vers: [0, 1.7, -0.8], fov: 44 }, { t: 4.6, de: [1.5, 1.55, 3.6], a: [1.2, 1.6, 3.1], vers: [-0.1, 1.55, 0.2], fov: 38 }, { t: 8.6, sujet: 'moi', de: [0.7, 0.85, 2.9], a: [0.3, 1.05, 2.5], vers: [0, 1.36, 0], fov: 38 }, { t: 13.2, de: [2.2, 1.0, 5.0], a: [0.4, 1.2, 5.0], vers: [0, 1.35, 0], fov: 44 }, { t: 17.4, de: [-2.0, 1.7, 6.8], a: [-3.0, 2.4, 9.6], vers: [0, 1.7, -0.8], fov: 44 }],
      vie(t, dt, C) { if (C.at(0.6)) C.son.fanfare(); if (C.at(9.6)) Sfx.cheer(); if (t > 5 && t < 12 && Math.random() < dt * 14) C.fx.confettis(2, [0xe8562a, 0xf2ecdc, 0xffd23f, 0xc85a1e], { y: 4.6, h: 1, l: 6, p: 4, z: 0.6, w: 0.07 }); },
      dit(C) {
        C.dit(0.6, T('Au micro'), T('Mesdames, messieurs, chapeau bas pour nos trois pilotes !')); C.dit(4.2, '', ''); C.dit(8.8, T('Ton mécano'), parPlace(C, [T('Une couronne de fleurs et une coupe en laiton. On ne fait pas mieux.'), T('Deuxième. À mon époque, on appelait ça une belle journée.'), T('Troisième, sans direction assistée et sans te plaindre. Bravo, petit.')])); C.dit(13, '', ''); C.dit(17.8, T('Le président'), T('Et ce soir, bal au garage. Moustache conseillée.'));
      },
      retour: { voix: 'Ton mécano', qui: ['meca', 'meca2', 'president'], meuble(K, C) { const x = -Math.min(C.demi, 7) + 1.4; K.barnum(x, -2.6, 0.3, 3.2, 2.4, 2.3, 0xc85a1e, 0xf2ecdc, null); K.caisse(0.7, 0.5, 0.5, x + 2.4, 0, -2.4, 0); K.caisse(0.6, 0.4, 0.5, x + 2.4, 0.5, -2.4, 0); K.pneus(x + 3.3, 0, -2.4, 3, 0.33); K.outils(x, -2.2, 0.3); } }
    }
  });
  Object.assign(I18N.en, {
    'Au haut-parleur': 'On the loudspeaker', 'Le commissaire': 'The marshal', 'Le président': 'The president', 'Ton frère mécano': 'Your brother, the mechanic',
    /* stock-car */
    'L\'ALLÉE DE LA VICTOIRE': 'VICTORY LANE', 'VICTOIRE': 'VICTORY', 'STOCK-CAR': 'STOCK CARS', '{n} brûle ce qui lui reste de pneus !': '{n} is burning what\'s left of those tyres!', 'Tiens, le drapeau est à toi. Rends-moi au moins le manche.': 'Here, the flag is yours. Just give me the stick back.', 'Casquette rouge, photo. Casquette bleue, photo. Souris, c\'est eux qui paient les pneus !': 'Red cap, photo. Blue cap, photo. Smile, they pay for the tyres!', 'Deuxième ! La casquette te va mieux que le casque.': 'Second! The cap suits you better than the helmet.', 'Troisième ! Mets la casquette, on fait la photo quand même.': 'Third! Put the cap on, we\'re taking the photo anyway.',
    /* camions */
    'TOUT LE MONDE DANS LA BENNE': 'EVERYBODY IN THE TRUCK BED', 'CAMIONS': 'TRUCKS', 'Ici, on ne monte pas sur un podium. On monte dans la benne !': 'We don\'t climb podiums around here. We climb in the truck bed!', 'Poussez-vous, j\'arrive !': 'Move over, I\'m coming up!', 'Un ceinturon pareil, ça se porte même au supermarché.': 'A buckle like that, you wear it to the grocery store.', 'Deuxième. Le ceinturon est à peine plus petit.': 'Second. The buckle is only a little smaller.', 'Troisième ! On a le ceinturon, il manque le chapeau.': 'Third! We\'ve got the buckle, now we need the hat.',
    /* late models */
    'LA FAMILLE SUR LA PISTE': 'THE FAMILY ON THE TRACK', 'CE SOIR : LATE MODELS': 'TONIGHT: LATE MODELS', 'La famille, au complet': 'The whole family', 'Les familles peuvent descendre. Doucement, on a dit doucement !': 'Families may come down. Slowly, we said slowly!', 'Il est plus grand que toi. Et il ne rentrera jamais dans la camionnette.': 'It\'s taller than you. And it\'ll never fit in the van.', 'Deuxième, et regarde la taille du trophée ! Maman va le mettre où ?': 'Second, and look at the size of that trophy! Where will Mum put it?', 'Troisième ! On le posera à côté de la télé. Ou à la place de la télé.': 'Third! It goes next to the TV. Or instead of the TV.', 'Le voisin aussi, allez, il a prêté sa remorque.': 'The neighbour too, come on, he lent us his trailer.',
    /* anciennes */
    'L\'ALLÉE DE LA VICTOIRE, 1973': 'VICTORY LANE, 1973', 'Mesdames, messieurs, chapeau bas pour nos trois pilotes !': 'Ladies and gentlemen, hats off to our three drivers!', 'Une couronne de fleurs et une coupe en laiton. On ne fait pas mieux.': 'A wreath of flowers and a brass cup. It doesn\'t get better.', 'Deuxième. À mon époque, on appelait ça une belle journée.': 'Second. In my day, we called that a good day.', 'Troisième, sans direction assistée et sans te plaindre. Bravo, petit.': 'Third, no power steering and no complaints. Well done, kid.', 'Et ce soir, bal au garage. Moustache conseillée.': 'And tonight, a dance at the garage. Moustache advised.'
  });
}
