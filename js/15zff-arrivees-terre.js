'use strict';
/* =====================================================================
   LES ARRIVÉES DES PETITS OVALES ET DE LA TERRE : legends, super-modifieds, modifieds, sprint cars, midgets
   Une fiche par sport ; le format est en tête de 15zfb-arrivees.js, le moteur dans 15zfa-podium.js, les meubles dans 06n-fete-lieux.js.
   ===================================================================== */
{
  const PI = Math.PI;
  /* le lieu commun : le bord d'un petit ovale. Un gradin en bois, un panneau peint à la main, deux mâts d'éclairage, une camionnette ; o : txt (deux lignes), c1, sol ('terre', 'boue', ou rien), g : côté du gradin (1 ou −1), mats */
  Fete.LIEUX.push((K) => ({
    bordovale(o) {
      const g = o.g || 1; if (o.sol) K.nappe(K.mat(o.sol, 0.96, 0), 0, 0.6, 6.4, 4.4, o.q || 2, 0.013, 0.05);
      K.gradin(g * 5.0, -2.9, -g * 0.42, 4.6, 5); K.at(-g * 4.5, 0, -3.2, g * 0.3, () => { for (const s of [-1, 1]) K.bar([s * 1.6, 0, 0], [s * 1.6, 3.0, 0], 0.055, K.mat('vieux', 0.9)); K.box(3.5, 1.35, 0.05, 0, 2.3, 0, K.mat(o.c1, 0.75)); K.box(3.6, 0.07, 0.08, 0, 3.0, 0, K.mat('vieux', 0.9)); K.sign(3.3, 1.25, 0, 2.3, 0.03, 0, { txt: o.txt, fg: o.ft || [0xffffff, 0xffe08a], k: 0.74, font: '900 ' }); });
      if (o.mats !== false) for (const s of [-1, 1]) K.projecteur(s * 6.3, -3.4, 5.6, -s * 0.45); for (let i = 0; i < 4; i++) K.pneus(-g * (6.1 + (i % 2) * 0.1), 0, -1.6 + i * 1.15, 3, 0.36);
    }
  }));
  /* ceux du gradin, assis, rang par rang */
  const rangs = (g) => (i, r) => { const k = i % 5, u = (r() - 0.5) * 4.2, a = -g * 0.42; return [g * 5.0 + u * Math.cos(a) - k * 0.72 * Math.sin(a), -2.9 - u * Math.sin(a) - k * 0.72 * Math.cos(a), a, 0.32 + k * 0.38]; };
  /* un pneu couché : une marche */
  const pneuCouche = (K, x, z, r, h, n) => { const m = K.mat(0x1b1c20, 0.95); K.cyl(r * 0.96, r, h, x, h / 2, z, m, 0, 0, 30); K.tor(r * 0.86, h * 0.3, x, h * 0.7, z, m, PI / 2); for (let i = 0; i < 20; i++) { const a = i * TAU / 20; K.box(0.05, h * 0.8, 0.12, x + Math.sin(a) * r, h * 0.45, z + Math.cos(a) * r, m, a + 0.35); } K.cyl(r * 0.66, r * 0.66, 0.03, x, h - 0.01, z, K.mat('vieux', 0.9)); if (n) K.sign(h * 0.8, h * 0.8, x, h * 0.48, z + r + 0.03, 0, { txt: String(n), fg: [0xffd23f, 0xeef1f5, 0xe09a5c][n - 1], font: '900 ', k: 1 }); };

  Object.assign(ARRIVEES, {
    /* ---------- LEGENDS : un soir de semaine ; tour d'honneur au ralenti, drapeau par la fenêtre ; puis une plaque en bois, entre copains du club ---------- */
    legends: {
      titre: 'LE TOUR D\'HONNEUR', T: 23, prix: 'plaque', prixO: { k: 1.35 },
      decor(K, C) {
        K.bordovale({ txt: [C.lieu.toUpperCase(), T('LE SOIR DES LEGENDS')], c1: 0x1d3f7a, g: 1 }); K.table(-3.1, 0.3, 0.45, 1.9, 'vichy'); for (let i = 0; i < 3; i++) K.at(-3.6 + i * 0.5, 0.775, 0.5 - i * 0.22, 0.4 + i * 0.3, () => { K.box(0.4, 0.035, 0.4, 0, 0.018, 0, 0xc9a06a); K.box(0.4, 0.4, 0.012, 0, 0.2, -0.2, 0xd8b684); K.cyl(0.17, 0.17, 0.02, 0, 0.045, 0, 0xe0a040); for (let j = 0; j < 6; j++) K.cyl(0.026, 0.026, 0.006, Math.cos(j * 1.05) * 0.1, 0.057, Math.sin(j * 1.05) * 0.1, 0xb8301c); }); K.glaciere(-3.6, 1.5, 0.5, 0x2a62c9); K.chaise(-4.6, 0.9, 0.9); K.chaise(4.5, 1.0, -0.9, 0xc8202c); K.guirlande([-4.6, 3.1, -2.6], [5.4, 3.5, -3.6], 26, 0.5, [0xffe2a0, 0xff9a5a, 0x9ad0ff], 0.05);
        /* le drapeau à damier, tenu par la fenêtre de la voiture du vainqueur */
        const d = K.drap = K.group(), f = new THREE.PlaneGeometry(1.0, 0.7, 14, 4), p = f.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getX(i) + 0.5; p.setZ(i, Math.sin(z * 8) * 0.07 * z); } f.computeVertexNormals(); K.bar([0, 0, 0], [0.32, 1.15, 0], 0.013, 0xd8c79a, d); K.add(f, K.mat('damier', 0.9, 0, { side: THREE.DoubleSide }), 0.24, 0.82, -0.5, PI / 2, 0, 0, 1, d);
      },
      foule: () => [{ n: 34, assis: 1, place: rangs(1), tel: 0.12, cap: 0.4 }, { n: 12, graine: 6, place: (i, r) => [(i & 1 ? 1 : -1) * (4.6 + r() * 1.4), 2.2 + r() * 2.4, (i & 1 ? -1 : 1) * 1.3], tel: 0.15 }],
      voitures: (C) => [{ i: 0, x: 1.75, z: -0.9, yaw: -0.55 }, { car: C.top[0], i: 'b', pilote: 1, x: 0, z: -30, yaw: 0 }],
      gens(C) {
        const vers = (x, z, d, g, o) => [d, g, Object.assign({ x, z, va: 1.3, yaw: 0, rire: 1, vise: null }, o)]; return [
          equipier(C, 0, -1.9, 0.6, 1.1, [[0, 'acclame', { rire: 1, saut: 0.05, yaw: 2.4 }], [7.6, 'applaudit', { rire: 1, yaw: 1 }], vers(-1.45, 1.2, 14.6, 'epaule', { cote: 'L' })], { id: 'meca', role: 'meca' }), equipier(C, 1, 2.9, 1.3, -1.2, [[0, 'salue', { rire: 0.9, yaw: -2.6 }], [7.6, 'applaudit', { rire: 0.9, yaw: -1.2 }], vers(1.5, 1.2, 14.8, 'epaule', { cote: 'R' })], { id: 'meca2', role: 'meca' }),
          proche('voisin', 5, -2.35, 0.1, 1.2, [[0, 'poing', { rire: 0.9, yaw: 2.6 }], [7, 'tend', { pris: 'gobelet', rire: 0.7, yaw: 1.0 }], [14, 'boit', { rire: 0.8 }]], { id: 'pere', role: 'voisin' }),
          proche('papi', 6, 2.0, 2.1, -2.4, [[0, 'pouce', { rire: 0.7, yaw: -2.9 }], [7.3, 'parle', { pris: 'micro', dit: 1, rire: 0.7 }], [11, 'applaudit', { pris: null, rire: 0.9 }]], { id: 'president', role: 'president', fiche: { age: 68, tenue: { type: 'polo', c1: 0x1d3f7a, pant: 0x6a6250 }, coiffe: { type: 'casquette', c1: 0xf2f3f5, c2: 0x1d3f7a }, acc: [{ type: 'badge' }] } }),
          proche('petite', 7, 3.1, 1.9, -1.6, [[0, 'saute', { rire: 1, saut: 0.13, yaw: -2.6 }], [7.6, 'applaudit', { rire: 1 }], [14, 'saute', { rire: 1, saut: 0.1 }]], { role: 'petite', plus: 1 })
        ];
      },
      pilotes() {
        const X = [0, -0.85, 0.85]; return [0, 1, 2].map((i) => ({ x: X[i], z: 1.05, yaw: [0, 0.1, -0.1][i], des: i ? 0 : 7.2, prixAu: 'non', casqueAu: i ? null : [0.45, 0, 1.55, 0.5], suite: [[0, 'applaudit', { rire: 0.8, yaw: i ? PI : 0 }], [7.3, 'salue', { rire: 0.9, yaw: 0 }], [9.2 + i * 0.4, 'tient_devant', { pris: 'prix', large: 0.17, regarde: 1, rire: 0.9 }], [11.6 + i * 0.2, 'leve', { pris: 'prix', large: 0.18, rire: 1, crie: 0.4 }], [15.6, 'tient_devant', { pris: 'prix', large: 0.17, y: -0.05, rire: 1 }]] }));
      },
      cams: () => [{ t: 0, auto: (C) => C.car('b'), de: [3.0, 1.25, 5.4], a: [2.4, 1.1, 4.6], vers: [0, 0.8, 0], fov: 42 }, { t: 4.4, de: [-2.7, 2.7, 6.4], a: [-2.0, 2.4, 5.8], vers: [1.1, 0.8, -2], fov: 44 }, { t: 7.2, de: [-2.0, 1.5, 6.2], a: [-0.8, 1.45, 5.6], vers: [0, 1.15, 0.6], fov: 42 }, { t: 11, sujet: 'moi', de: [0.7, 1.0, 2.9], a: [0.35, 1.1, 2.5], vers: [0, 1.4, 0], fov: 38 }, { t: 14.4, de: [0.6, 1.45, 6.4], a: [2.6, 2.6, 9.6], vers: [0, 1.25, 0.2], fov: 44 }],
      vie(t, dt, C) {
        const k = C.car('b'), d = C.K.drap, g = C.car(0); if (k) { if (t < 7.2) { const u = Math.min(1, t / 6.6), e = u < 0.7 ? u * 1.18 : 0.826 + (1 - Math.pow(1 - (u - 0.7) / 0.3, 2)) * 0.174, z = -26 + 25.1 * e, x = 1.75 * Math.pow(Math.max(0, (u - 0.45) / 0.55), 2); k.braque = u > 0.75 ? -0.3 : 0; C.roule(k, x, z, -0.55 * Math.max(0, (u - 0.72) / 0.28)); const q = k.yaw; d.visible = true; d.position.set(k.x + Math.cos(q) * 0.62, 1.0 + C.sol(k.x, k.z), k.z - Math.sin(q) * 0.62); d.rotation.set(0, q, Math.sin(t * 5) * 0.16); } else if (!k.fini) { k.fini = 1; C.cache(k, 1); d.visible = false; } } if (g) C.cache(g, t < 7.2);
        if (C.at(0.4) || C.at(11.8)) Sfx.cheer(); void dt;
      },
      dit(C) {
        C.dit(0.6, T('Au haut-parleur'), C.nuit ? T('Un tour pour saluer tout le monde. Pas trop vite, les voisins dorment !') : T('Un tour pour saluer tout le monde. Prends ton temps, on t\'attend !')); C.dit(5, '', ''); C.dit(7.6, T('Le président du club'), T('Les plaques sont faites maison. La colle est encore fraîche.')); C.dit(11, '', ''); C.dit(14.6, T('Un ami du club'), parPlace(C, [T('Bravo ! Maintenant, les pizzas refroidissent, et le vainqueur range les chaises.'), T('Deuxième ! Ça te fait une plaque, et une part de pizza en plus.'), T('Troisième ! Viens manger avant qu\'il n\'y ait plus rien.')])); C.dit(20, '', '');
      },
      retour: { voix: 'Un ami du club', qui: ['meca', 'meca2', 'pere'], meuble(K, C) { const x = -Math.min(C.demi, 7) + 1.4; K.barnum(x, -2.8, 0.3, 3, 2.4, 2.2, 0x1d3f7a, 0xf2f3f5, null); K.table(x + 0.1, -2.5, 0.3, 1.5, 'vichy'); K.chaise(x + 2.2, -1.9, 0.3); K.glaciere(x + 2.9, -2.1, 0.2); K.pneus(x + 3.7, 0, -2.5, 3, 0.3); } }
    },

    /* ---------- SUPER-MODIFIEDS : les projecteurs, le moteur énorme ; le vainqueur répond au micro debout sur sa roue ; une enveloppe, puis la coupe ---------- */
    smod: {
      titre: 'DEBOUT SUR LA ROUE', T: 21.5, prix: 'coupe', prixO: { k: 1.15 },
      decor(K, C) {
        K.bordovale({ txt: [C.lieu.toUpperCase(), T('SUPER-MODIFIEDS')], c1: 0x6a1a1f, g: -1, mats: false }); K.rais = []; for (const s of [-1, 1]) { K.treillis([s * 5.4, 0, 1.2], [s * 5.4, 6.2, 1.2], 0.36, K.mat(0x2c3038, 0.5, 0.5), 9); K.box(1.7, 0.95, 0.25, s * 5.2, 6.2, 1.2, 0x23262d, -s * 0.8); for (let i = 0; i < 6; i++) K.at(s * 5.2, 6.2, 1.2, -s * 0.8, () => { K.box(0.44, 0.34, 0.03, -0.54 + (i % 3) * 0.54, i > 2 ? 0.22 : -0.22, 0.13, K.lum(0xfff6df, 2.4)); }); const g = K.faisceau(s * 5.1, 6.1, 1.2, 1.9, 7.4, true); g.rotation.set(PI + 0.12, 0, -s * 0.72); K.rais.push(g); }
        K.outils(-3.2, -1.7, 0.4); K.pneus(3.4, 0, -1.7, 4, 0.42); K.pneus(4.3, 0, -1.5, 3, 0.42); /* moteur de rechange sur son chevalet */ K.at(3.3, 0, 0.6, -0.6, () => { const al = K.mat(0xb9bfc8, 0.35, 0.6), r = K.mat(0xb3261e, 0.4, 0.3); for (const s of [-1, 1]) { K.bar([s * 0.35, 0, 0.35], [s * 0.18, 0.62, 0], 0.03, 0x2b2f37); K.bar([s * 0.35, 0, -0.35], [s * 0.18, 0.62, 0], 0.03, 0x2b2f37); K.box(0.2, 0.2, 0.66, s * 0.2, 0.95, 0, r, 0, 0, -s * 0.7); for (let i = 0; i < 4; i++) K.bar([s * 0.3, 0.9, -0.25 + i * 0.17], [s * 0.42, 0.62, -0.2 + i * 0.16], 0.026, al); } K.box(0.36, 0.42, 0.66, 0, 0.76, 0, al); K.box(0.24, 0.16, 0.5, 0, 1.1, 0, al); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) K.cyl(0.05, 0.035, 0.2, s * 0.07, 1.27, -0.2 + i * 0.135, K.mat(0xd0d5dc, 0.25, 0.7)); });
      },
      foule: () => [{ n: 38, assis: 1, place: rangs(-1), tel: 0.2, cap: 0.6 }, { n: 16, graine: 5, place: (i, r) => [(i & 1 ? 1 : -1) * (4.4 + r() * 1.6), 2.6 + r() * 2.2, (i & 1 ? -1 : 1) * 1.4], tel: 0.3, cap: 0.6 }],
      voitures: () => [{ i: 0, x: 0.25, z: -0.5, yaw: 0.5 }],
      gens(C) {
        return [
          proche('annonceur', 3, -0.92, 1.85, 2.2, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.8 }], [3.8, 'tend', { hy: 0.42, rire: 0.7 }], [8.2, 'applaudit', { x: -1.7, z: 1.7, va: 0.8, yaw: 1.6, pris: null, rire: 0.9 }], [16, 'pouce', { yaw: 0.3, rire: 0.9 }]], { id: 'speaker', role: 'annonceur', fiche: { age: 47, corpulence: 0.5, tenue: { type: 'veste', c1: 0x6a1a1f, pant: 0x23262d }, coiffe: { type: 'casquette', c1: 0x23262d, c2: 0xffe08a } } }),
          equipier(C, 0, 1.95, 1.0, -1.4, [[0, 'poing', { rire: 0.9 }], [6, 'applaudit', { rire: 1 }], [13, 'cornes', { rire: 1 }]], { id: 'meca', role: 'meca' }), equipier(C, 1, 2.55, 0.35, -1.3, [[0, 'applaudit', { rire: 0.8 }], [8, 'hanches', { rire: 0.8 }], [13, 'poing', { rire: 1 }]], { id: 'meca2', role: 'meca' }),
          proche('voisin', 8, 2.2, 1.9, -1.9, [[0, 'boit', { rire: 0.6 }], [8.4, 'applaudit', { rire: 0.9 }]], { id: 'pere', role: 'voisin', plus: 1 }), proche('camera', 6, -2.7, 2.7, 2.2, [[0, 'filme', { rire: 0 }]], { role: 'camera', plus: 1 })
        ];
      },
      pilotes(C) {          // la roue avant, du côté de la caméra (l'aileron couvre l'arrière)
        const k = C.car(0), r = C.haut(k, -0.84, 1.25, 1.5); return [0, 1, 2].map((i) => (i ? { x: [0, -2.35, 1.5][i], z: [0, 0.6, 1.5][i], yaw: [0, 0.5, -0.4][i], prixAu: 'non', suite: [[0, 'applaudit', { rire: 0.6 }], [11.6, 'tient_devant', { pris: 'prix', large: 0.13, regarde: 1, rire: 0.8, yaw: 0 }], [13.4, 'leve', { pris: 'prix', large: 0.14, rire: 0.9 }]] } : { x: r[0], y: r[1], z: r[2], yaw: 0.05, prixAu: 'non', suite: [[0, 'poing', { rire: 1, crie: 0.5 }], [3.4, 'parle', { rire: 0.8, dit: 1, yaw: -0.25, vise: null }], [8.0, 'leve', { pris: 'enveloppe', large: 0.12, yaw: 0, rire: 1, crie: 0.5 }], [11.4, 'tient_devant', { pris: 'prix', large: 0.13, regarde: 1, rire: 1 }], [13.2, 'leve', { pris: 'prix', large: 0.14, rire: 1, crie: 0.7 }], [18, 'cornes', { pris: null, rire: 1 }]] }));
      },
      cams: () => [{ t: 0, de: [3.0, 1.2, 8.6], a: [1.4, 1.3, 7.2], vers: [-0.2, 1.5, -0.4], fov: 46 }, { t: 3.6, de: [1.5, 1.25, 4.8], a: [1.1, 1.35, 4.2], vers: [-0.25, 1.75, 1.1], fov: 42 }, { t: 7.8, sujet: 'moi', de: [0.8, 0.5, 3.0], a: [0.4, 0.75, 2.7], vers: [0, 1.4, 0], fov: 42 }, { t: 13, de: [-2.8, 1.0, 6.4], a: [-0.6, 1.0, 6.2], vers: [0, 1.6, 0], fov: 46 }, { t: 17.4, de: [2.2, 1.6, 8.2], a: [3.4, 4.6, 11.5], vers: [0, 1.7, -0.4], fov: 46 }],
      vie(t, dt, C) { C.K.rais.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * (0.72 + Math.sin(t * 0.8 + i) * 0.07); }); if (C.at(8.1) || C.at(13.3)) Sfx.cheer(); if (C.at(13.3)) for (const s of [-1, 1]) C.fx.canon(s * 3.6, 1, 50, [0xffd23f, 0xffffff, 0xb3261e], -s * 0.6); if (Math.random() < dt * 5) { const k = C.car(0); C.fx.fumee(k.x + Math.sin(k.yaw) * 0.7, 0.95, k.z + Math.cos(k.yaw) * 0.7, { w: 0.25, gr: 3, life: 1.8, vy: 0.6, c: 0xb8b8b8 }); } },
      dit(C) {
        const g = C.top[0]; C.dit(0.5, T('Au micro'), T('Grimpe là-dessus, {n}, qu\'on te voie !', { n: g.name })); C.dit(3.6, g.name, T('Elle freine quand elle veut, elle tourne quand elle veut. Aujourd\'hui, elle voulait bien.')); C.dit(7.8, '', ''); C.dit(8.4, T('Ton mécano'), parPlace(C, [T('L\'enveloppe est pour le moteur. La coupe est pour toi.'), T('Deuxième : l\'enveloppe est plus petite, mais elle passe quand même dans le moteur.'), T('Troisième ! De quoi payer l\'essence du retour, et peut-être une vis.')])); C.dit(13, '', '');
      },
      retour: { qui: ['meca', 'meca2', 'pere'], meuble(K, C) { const x = -Math.min(C.demi, 7) + 1.2; K.pickup(x, -2.8, 0.55, 0x3a3f49); K.outils(x + 2.4, -2.2, 0.3); K.pneus(x + 3.4, 0, -2.4, 3, 0.42); K.projecteur(x + 0.2, -0.9, 4.6, 0.6); } }
    },

    /* ---------- MODIFIEDS : la boue séchée devant la tribune ; on essuie la visière avant les photos ; des pneus de tracteur pour marches, une coupe en forme de roue ---------- */
    dirt: {
      titre: 'DANS LA BOUE JUSQU\'AU COU', T: 21, prix: 'roue', bout: 'eau', gouttes: [0xdff2ff, 0xffffff], prixO: { k: 1.2 }, pilote: (F) => { F.tenue = Object.assign({}, F.tenue, { sale: 0.95, c1: 0x4a3422, c2: 0x2a1c10 }); return F; },
      decor(K, C) {
        K.bordovale({ txt: [C.lieu.toUpperCase(), T('MODIFIEDS')], c1: 0x5a3a1e, sol: 'boue', g: 1, q: 3 }); K.tracteur(-3.6, -1.2, 0.75, 0x2f7a3a); pneuCouche(K, 0, 0, 0.62, 0.5, 1); pneuCouche(K, -1.25, 0.05, 0.56, 0.36, 2); pneuCouche(K, 1.25, 0.05, 0.56, 0.26, 3);
        K.flaque(-1.9, 2.5, 0.9, 0.45, 1); K.flaque(2.3, 2.9, 0.7, 0.35, 4); K.flaque(0.4, 3.9, 0.6, 0.28, 2); /* mottes et traces de pneus */ const R = mulberry32(19), m = K.mat('boue', 0.97); for (let i = 0; i < 46; i++) K.ball(0.03 + R() * 0.07, (R() - 0.5) * 11, 0.02, -2 + R() * 6.4, m, [1.3, 0.6, 1]); /* le bidon d'eau et ses chiffons */ K.cyl(0.29, 0.29, 0.85, 2.35, 0.425, 0.75, K.mat(0x2a62a8, 0.5, 0.2)); for (const y of [0.25, 0.6]) K.tor(0.292, 0.014, 2.35, y, 0.75, 0x1c4678, PI / 2); K.cyl(0.27, 0.27, 0.01, 2.35, 0.845, 0.75, K.mat(0x8a7050, 0.1, 0.3)); K.box(0.3, 0.02, 0.2, 2.5, 0.87, 0.75, 0xd9d2bd, 0.4); void C;
      },
      foule: () => [{ n: 40, assis: 1, place: rangs(1), tel: 0.15, cap: 0.65 }, { n: 16, graine: 8, place: (i, r) => [(i & 1 ? 1 : -1) * (4.6 + r() * 1.5), 2.6 + r() * 2.2, (i & 1 ? -1 : 1) * 1.4], tel: 0.2, cap: 0.6 }],
      voitures: () => [{ i: 0, x: 3.5, z: -0.9, yaw: -0.75 }],
      gens(C) {
        return [
          equipier(C, 0, -0.7, 0.95, 2.5, [[0, 'ecoute', { pris: 'chiffon', rire: 0.6 }], [1.4, 'tend', { hy: 0.2, pris: 'chiffon', rire: 0.7 }], [6.6, 'applaudit', { x: -2.0, z: 1.0, va: 0.9, yaw: 1.2, pris: null, rire: 1 }], [13, 'poing', { rire: 1 }]], { id: 'meca', role: 'meca' }), equipier(C, 1, -2.85, 0.6, 1.1, [[0, 'salue', { rire: 0.8 }], [5, 'applaudit', { rire: 0.8 }], [14.4, 'pouce', { rire: 1, yaw: 0.4 }]], { id: 'chef', role: 'chef' }),
          proche('fermier', 5, -2.3, 1.65, 1.6, [[0, 'hanches', { rire: 0.6 }], [6.6, 'applaudit', { rire: 0.9 }]], { id: 'pere', role: 'fermier' }), equipier(C, 2, 2.95, 1.35, -1.9, [[0, 'essuie', { rire: 0.6 }], [6.8, 'applaudit', { rire: 1 }], [13, 'acclame', { rire: 1, saut: 0.08 }]], { id: 'meca2', role: 'meca', plus: 1 }),
          proche('petit', 9, 3.3, 2.2, -2.2, [[0, 'saute', { rire: 1, saut: 0.12 }], [5, 'applaudit', { rire: 1 }], [13, 'saute', { rire: 1, saut: 0.14 }]], { role: 'petit', plus: 1, fiche: { tenue: { type: 'tshirt', c1: 0x2f7a3a, sale: 0.8 } } })
        ];
      },
      pilotes(C) {
        const X = [0, -1.25, 1.25], H = [0.5, 0.36, 0.26]; return trioDe(C, X, H, 0, (i, moi) => [[0, 'essuie', { pris: 'chiffon', rire: 0.3 }], [4.6 + i * 0.3, 'secoue', { pris: 'chiffon', rire: 0.6 }], [6.4, 'salue', { pris: null, rire: 0.9 }], [8 + i * 0.2, 'tient_devant', { pris: 'prix', large: 0.19, regarde: 1, rire: 0.9 }], [9.8 + i * 0.2, 'leve', { pris: 'prix', large: 0.2, rire: 1, crie: 0.5 }], [13.4, 'arrose', { pris: 'bout', jet: 1, rire: 1, crie: 0.5, yaw: [0.1, 0.8, -0.8][i] }], [16.6, moi ? 'leve' : 'essuie', { pris: moi ? 'prix' : null, yaw: 0, large: 0.2, rire: 1 }]], (i) => ({ prixAu: [X[i] + 0.05, 0, 0.95 + i * 0.05], casqueAu: [X[i] + 0.38, H[i], 0.12, 0.3] }));
      },
      cams: () => [{ t: 0, de: [0.9, 1.5, 3.2], a: [0.55, 1.6, 2.7], vers: [-0.05, 1.7, 0], fov: 38 }, { t: 4.0, de: [-3.0, 0.9, 8.4], a: [-1.0, 1.1, 7.2], vers: [0, 1.2, -0.3], fov: 48 }, { t: 7.8, sujet: 'moi', de: [0.8, 0.85, 3.0], a: [0.4, 1.0, 2.5], vers: [0, 1.36, 0], fov: 38 }, { t: 12.8, de: [2.2, 0.7, 5.6], a: [-0.4, 0.9, 5.2], vers: [0, 1.3, 0], fov: 46 }, { t: 16.6, de: [-1.6, 1.5, 8.0], a: [-3.6, 4.4, 11.4], vers: [0, 1.3, -0.6], fov: 48 }],
      vie(t, dt, C) { if (C.at(9.9) || C.at(16.7)) { Sfx.cheer(); for (const s of [-1, 1]) C.fx.brins(s * 3.2, 0.2, 1.8, 34, [0x6b5138, 0x4d3925, 0x86694c], { vy: 6.5, lourd: 1, w: 0.05, h: 1.1, g: 11 }); } if (Math.random() < dt * 4) C.fx.fumee((Math.random() - 0.5) * 9, 0.3, -2.5, { c: 0xc9a06a, w: 1.1, gr: 2.2, life: 3, vy: 0.25 }); },
      dit(C) {
        C.dit(0.5, T('Ton mécano'), T('Attends, je t\'essuie. Je veux voir si c\'est bien toi.')); C.dit(4, '', ''); C.dit(4.6, T('Au haut-parleur'), T('Ne montez pas en chaussures propres, vous n\'en redescendrez pas !')); C.dit(7.6, '', ''); C.dit(10.4, T('Le conducteur du tracteur'), parPlace(C, [T('Belle victoire. Mais tu m\'as mis des ornières partout.'), T('Deuxième ! Je t\'ai préparé la meilleure ornière, pourtant.'), T('Troisième sur ma piste. Elle ne se laisse pas faire, hein ?')])); C.dit(14.6, '', '');
      },
      retour: { qui: ['meca', 'pere', 'chef'], meuble(K, C) { const x = -Math.min(C.demi, 7) + 1.4; K.tracteur(x, -2.6, 0.6, 0x2f7a3a); K.outils(x + 2.6, -2.2, 0.3); K.flaque(x + 1.8, -0.6, 0.8, 0.4, 2); K.pneus(x + 3.6, 0, -2.4, 3, 0.4); } }
    },

    /* ---------- SPRINT CARS : la ligne de départ, le moteur fume encore ; le vainqueur danse sur son grand aileron et lève la coupe de là-haut ---------- */
    sprint: {
      titre: 'LA DANSE SUR L\'AILERON', T: 21, prix: 'coupe', prixO: { k: 1.25 }, lampes: { o: [0, 0.6, 0] },
      decor(K, C) {
        K.bordovale({ txt: [C.lieu.toUpperCase(), T('SPRINT CARS')], c1: 0x17191e, ft: [0xffffff, 0xff9a3a], sol: 'terre', g: 1, q: 1 }); K.box(9.6, 0.012, 0.8, 0, 0.024, 1.5, K.mat('damier', 0.9, 0, { u: 6, v: 0.5 })); K.pickup(-4.3, -0.9, 0.7, 0x23262d); /* la remorque plate, rampes baissées */ K.at(-6.4, 0, -4.2, 0.7, () => { const n = K.mat(0x2b2f37, 0.6, 0.3); K.box(2.1, 0.1, 4.4, 0, 0.55, 0, n); for (const s of [-1, 1]) { K.roue(s * 1.15, 0.36, -0.3, 0.36, 0.24); K.roue(s * 1.15, 0.36, -1.1, 0.36, 0.24); K.box(0.35, 0.05, 1.8, s * 0.7, 0.28, 3.0, n, 0, 0.33); } K.box(1.8, 0.02, 4.2, 0, 0.61, 0, K.mat('vieux', 0.9)); }); K.pneus(3.2, 0, -1.4, 3, 0.44); K.outils(4.1, -1.0, -0.5); void C;
      },
      foule: () => [{ n: 44, assis: 1, place: rangs(1), tel: 0.2, cap: 0.55 }, { n: 26, graine: 4, place: (i, r) => { const s = i & 1 ? 1 : -1; return [s * (3.6 + r() * 2.6), 3.2 + r() * 2.2, PI + s * 0.5]; }, tel: 0.35, cap: 0.5, drap: 0.08, dcols: [0xffffff, 0xff9a3a] }],
      voitures: () => [{ i: 0, x: 0, z: -0.9, yaw: 0.38 }],
      gens(C) {
        return [
          equipier(C, 0, -1.75, 0.7, 1.5, [[0, 'acclame', { rire: 1, saut: 0.1 }], [6, 'applaudit', { rire: 1 }], [12, 'danse', { rire: 1 }]], { id: 'meca', role: 'meca' }), equipier(C, 1, 1.85, 0.5, -1.5, [[0, 'poing', { rire: 1 }], [5, 'applaudit', { rire: 1 }], [12.4, 'danse', { rire: 1 }]], { id: 'meca2', role: 'meca' }), equipier(C, 2, 2.6, -0.2, -1.2, [[0, 'mains_tete', { rire: 0.8, crie: 0.4 }], [4.4, 'applaudit', { rire: 1 }], [13, 'cornes', { rire: 1 }]], { id: 'chef', role: 'chef' }),
          proche('presse', 9, -2.6, 1.7, 1.9, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.7 }], [4, 'applaudit', { pris: null, rire: 0.9 }]], { role: 'presse', plus: 1, fiche: { tenue: { type: 'veste', c1: 0xff7a1a, pant: 0x23262d } } })
        ];
      },
      pilotes(C) {
        const k = C.car(0), a = C.haut(k, 0, -0.35); return [0, 1, 2].map((i) => (i ? { x: [0, -1.5, 1.55][i], z: 1.75, yaw: [0, 0.2, -0.2][i], prixAu: 'non', suite: [[0, 'applaudit', { rire: 0.7 }], [7.4 + i * 0.3, 'tient_devant', { pris: 'prix', large: 0.14, regarde: 1, rire: 0.8, yaw: 0 }], [9.2, 'leve', { pris: 'prix', large: 0.15, rire: 0.9 }], [12.6, 'danse', { pris: null, rire: 0.9 }]] } : { x: a[0], y: a[1], z: a[2], yaw: 0.1, prixAu: 'non', casqueAu: [a[0] + 0.45, a[1], a[2] - 0.1, 0.4], suite: [[0, 'danse', { rire: 1, crie: 0.4, v: 7 }], [5, 'poing', { rire: 1, crie: 0.7 }], [7, 'tient_devant', { pris: 'prix', large: 0.14, regarde: 1, rire: 1 }], [8.8, 'leve', { pris: 'prix', large: 0.15, rire: 1, crie: 0.8 }], [12.4, 'danse', { pris: null, rire: 1, v: 7.5 }], [17, 'leve', { pris: 'prix', large: 0.15, rire: 1, crie: 0.6 }]] }));
      },
      cams: () => [{ t: 0, de: [2.9, 0.7, 7.2], a: [1.3, 0.8, 6.4], vers: [0, 2.2, -0.8], fov: 52 }, { t: 4.4, de: [-2.6, 1.0, 5.2], a: [-1.8, 1.1, 4.8], vers: [-0.1, 2.5, -0.9], fov: 52 }, { t: 8.4, sujet: 'moi', de: [0.7, 0.35, 3.6], a: [0.3, 0.6, 3.3], vers: [0, 1.4, 0], fov: 42 }, { t: 12.2, de: [-1.0, 0.45, 5.6], a: [1.6, 0.6, 5.4], vers: [0, 2.3, -0.8], fov: 56 }, { t: 16.8, de: [-2.4, 2.2, 8.4], a: [-4.2, 5.2, 11.4], vers: [0, 1.9, -0.8], fov: 48 }],
      vie(t, dt, C) {
        if (C.at(0.4)) C.son.rythme({ bpm: 138, s: 19, style: 'rock' }); const k = C.car(0), s = t % 6.2 < 0.01; void s; k.rx = Math.sin(t * 7) * 0.006 * (t < 5 || t > 12.4 ? 1 : 0.2); C.putCar(k); for (const e of [-1, 1]) if (Math.random() < dt * 8) C.fx.fumee(k.x + Math.sin(k.yaw) * 0.75 + Math.cos(k.yaw) * e * 0.45, 0.75, k.z + Math.cos(k.yaw) * 0.75 - Math.sin(k.yaw) * e * 0.45, { w: 0.28, gr: 3.2, life: 2, vy: 0.75, c: 0xc4c4c4 });
        if (C.at(8.9) || C.at(17.1)) { Sfx.cheer(); for (const q of [-1, 1]) { C.fx.canon(q * 3.4, 1.0, 50, [0xff9a3a, 0xffffff, 0x17191e, 0xffd23f], -q * 0.6); C.fx.brins(q * 2.6, 0.2, 0.6, 26, [0x8a6240, 0x75512f, 0xa57b54], { vy: 6, lourd: 1, w: 0.045, h: 1.1, g: 11 }); } }
      },
      dit(C) {
        C.dit(0.5, T('Au micro'), T('Il danse sur son aileron ! Que quelqu\'un vérifie les vis !')); C.dit(4.2, '', ''); C.dit(9, T('Ton chef d\'équipe'), parPlace(C, [T('Descends de là, c\'est moi qui l\'ai redressé, cet aileron !'), T('Deuxième. La prochaine fois, c\'est toi qui danses là-haut.'), T('Troisième, avec de la terre jusque dans les oreilles. Bien roulé !')])); C.dit(13.6, '', '');
      },
      retour: { voix: 'Ton chef d\'équipe', qui: ['chef', 'meca', 'meca2'], meuble(K, C) { const x = -Math.min(C.demi, 7) + 1.2; K.pickup(x, -2.6, 0.55, 0x23262d); K.pneus(x + 2.6, 0, -2.2, 3, 0.44); K.outils(x + 3.6, -2.4, 0.3); } }
    },

    /* ---------- MIDGETS : tout près des gradins ; les enfants descendent toucher la voiture, l'un d'eux s'assoit au volant ; photo avec lui ---------- */
    midget: {
      titre: 'LES ENFANTS D\'ABORD', T: 21.5, prix: 'petite', prixO: { k: 1.7 }, photo: { t: 16.6, d: 2.8, txt: (C) => T('Mon premier volant') + ' · ' + C.lieu },
      decor(K, C) {
        K.bordovale({ txt: [C.lieu.toUpperCase(), T('MIDGETS')], c1: 0x2e6f55, sol: 'terre', g: 1, q: 5, mats: false }); K.gradin(-3.3, -3.9, 0.12, 4.0, 4); K.gradin(1.2, -4.2, 0, 4.4, 4); K.fanions([-5.6, 3.2, -2.6], [5.8, 3.4, -2.8], 34, 0.5, [0x2e6f55, 0xf2c230, 0xffffff, 0xd8482c], 0.26); K.box(1.1, 0.28, 0.5, -1.75, 0.14, 1.5, K.mat('bois', 0.85)); K.box(1.1, 0.2, 0.5, 2.0, 0.1, 1.35, K.mat('bois', 0.85)); /* l'escabeau des petits, la caisse à trésors du collectionneur */ K.caisse(0.4, 0.22, 0.34, 0.98, 0, 0.62, 0); K.table(3.4, 0.6, -0.6, 1.3, 0x2e6f55); for (let i = 0; i < 4; i++) K.at(2.95 + i * 0.3, 0.77, 0.42 + i * 0.18, 0.5 + i, () => { K.box(0.08, 0.05, 0.17, 0, 0.04, 0, [0xc8202c, 0x2a62c9, 0xf2c230, 0xf2f3f5][i]); for (const a of [-1, 1]) for (const b of [-1, 1]) K.cyl(0.022, 0.022, 0.02, a * 0.05, 0.022, b * 0.055, 0x17181b, 0, PI / 2, 10); }); void C;
      },
      foule: () => [{ n: 34, assis: 1, place: rangs(1), tel: 0.15, cap: 0.35 }, { n: 56, assis: 1, graine: 7, place: (i, r) => { const k = i % 4, g = i % 2; return [(g ? 1.2 : -3.3) + (r() - 0.5) * 3.9, (g ? -4.2 : -3.9) - k * 0.72, g ? 0 : 0.12, 0.32 + k * 0.38]; }, tel: 0.15, cap: 0.35 }],
      voitures: () => [{ i: 0, x: 0, z: -0.2, yaw: 0.62 }],
      gens(C) {
        const k = C.car && C.car(0), b = k ? C.baquet(k, { y: 0.42, z: 0.1, pieds: 0.62 }) : { x: 0, y: 0.3, z: 0, yaw: 0, v: {} }, court = (x0, z0, d, x, z, yaw, S) => [[0, 'court', { v: 2, rire: 1 }], [0.05, 'ecoute', { x, z, va: d, yaw, rire: 1, vise: null }], [d + 0.1, 'accoude', { y: 0.6, yaw, rire: 1 }], ...S]; return [
          proche('petit', 11, b.x, b.z, b.yaw, [[0, 'cockpit', { v: b.v, rire: 1, vise: null }], [6, 'cockpit', { v: b.v, bras: 'poing', rire: 1, crie: 0.5 }], [9, 'cockpit', { v: b.v, rire: 1 }], [15.4, 'cockpit', { v: b.v, bras: 'leve', rire: 1, crie: 0.5 }]], { y: b.y, id: 'enfant', role: 'petit', fiche: { age: 8, tenue: { type: 'tshirt', c1: 0xf2c230, motif: 1, c2: 0xd8482c }, coiffe: { type: 'casquette', c1: 0xd8482c, c2: 0xf2f3f5, envers: true } } }),
          proche('petite', 12, -2.8, 2.6, 0, court(-2.8, 2.6, 1.7, -0.85, 0.55, 1.6, [[6, 'saute', { rire: 1, saut: 0.12 }], [14.8, 'pouce', { x: -1.0, z: 1.15, va: 0.8, yaw: 0.2, rire: 1 }]]), { id: 'petite', role: 'petite' }), proche('petit', 13, 3.0, 2.8, 0, court(3.0, 2.8, 2.0, 1.5, 0.35, -1.9, [[7, 'pointe', { rire: 1 }], [14.6, 'cornes', { x: 1.75, z: 0.85, va: 0.8, yaw: -0.2, rire: 1 }]]), { id: 'petit2', role: 'petit', fiche: { age: 10, tenue: { type: 'tshirt', c1: 0x2a62c9, motif: 2, c2: 0xffffff } } }),
          proche('petite', 14, -3.4, 1.8, 0, court(-3.4, 1.8, 2.4, -1.25, -0.35, 1.4, [[7.4, 'applaudit', { rire: 1 }]]), { role: 'petite', plus: 1, fiche: { age: 6, tenue: { type: 'tshirt', c1: 0x55a630, c2: 0xffffff } } }),
          proche('collec', 4, 2.6, 0.95, -1.3, [[0, 'mains_dos', { rire: 0.6 }], [7.4, 'applaudit', { rire: 0.8 }], [13, 'montre', { rire: 0.7 }]], { id: 'pere', role: 'collec' }), equipier(C, 1, -1.95, 0.35, 1.2, [[0, 'hanches', { rire: 0.7 }], [7, 'applaudit', { rire: 1 }]], { id: 'meca', role: 'meca' }), equipier(C, 0, 3.0, 1.5, -1.5, [[0, 'applaudit', { rire: 0.7 }], [9, 'mains_dos', { rire: 0.6 }]], { id: 'chef', role: 'chef', plus: 1 })
        ];
      },
      pilotes(C) {          // toi près du cockpit, la main sur l'épaule du petit ; les deux autres sur leur planche
        const P = [[1.05, 0.8, 0], [-1.75, 1.5, 0.28], [2.0, 1.35, 0.2]]; return [0, 1, 2].map((i) => { const q = P[i === C.mi ? 0 : i === 0 ? C.mi : i], m = i === C.mi; return { x: q[0], z: q[1], y: q[2] || null, yaw: m ? -0.35 : [0, 0.25, -0.2][i === 0 ? C.mi : i], prixAu: 'non', suite: [[0, m ? 'pointe' : 'applaudit', { rire: 0.9 }], [4.6, 'ecoute', { rire: 0.9 }], [8 + i * 0.2, 'tient_devant', { pris: 'prix', large: 0.13, regarde: 1, rire: 0.9, yaw: 0 }], [9.8 + i * 0.2, 'leve', { pris: 'prix', large: 0.13, rire: 1, crie: 0.5 }], [14.4, m ? 'tient_devant' : 'applaudit', { pris: m ? 'prix' : null, large: 0.13, yaw: m ? -0.15 : 0, rire: 1 }]] }; });
      },
      cams: () => [{ t: 0, de: [-3.2, 1.3, 6.6], a: [-1.4, 1.2, 5.0], vers: [0, 0.75, 0], fov: 44 }, { t: 4, de: [-0.9, 1.75, 2.7], a: [-0.5, 1.7, 2.4], vers: [-0.05, 1.0, -0.1], fov: 42 }, { t: 7.6, sujet: 'moi', de: [0.5, 0.9, 3.1], a: [0.2, 1.05, 2.6], vers: [0, 1.36, 0], fov: 38 }, { t: 12, de: [2.4, 1.2, 6.0], a: [1.0, 1.2, 5.4], vers: [0, 1.0, 0.2], fov: 44 }, { t: 15.6, de: [-0.75, 1.6, 3.9], a: [-0.75, 1.6, 3.8], vers: [0.3, 1.0, 0.1], fov: 42, fixe: 1 }, { t: 19.4, de: [0.6, 1.4, 6], a: [2.4, 3.4, 10], vers: [0, 1, -0.5], fov: 46 }],
      vie(t, dt, C) { if (C.at(0.7) || C.at(9.9)) Sfx.cheer(); if (t > 9.8 && t < 14 && Math.random() < dt * 22) C.fx.confettis(3, [0x2e6f55, 0xf2c230, 0xffffff, 0xd8482c], { y: 4.4, h: 1.4, l: 8, p: 4, z: 0.8 }); },
      dit(C) {
        C.dit(0.6, T('Au haut-parleur'), T('Les enfants peuvent descendre voir les voitures. Le pot est chaud, on ne touche pas !')); C.dit(4.2, T('Un petit'), T('Elle est à ma taille ! Je peux la garder ?')); C.dit(7.4, '', ''); C.dit(10.6, T('Le collectionneur'), parPlace(C, [T('J\'ai vu gagner des grands noms ici. Aujourd\'hui, j\'en note un de plus.'), T('Deuxième dans un si petit bolide, il faut un grand cœur.'), T('Troisième ! Je garderai le programme du jour.')])); C.dit(14.6, '', ''); C.dit(15.7, T('Un petit'), T('Le trophée devant ! Non, moi devant !')); C.dit(16.5, '', '');
      },
      retour: { qui: ['meca', 'pere', 'petite'], meuble(K, C) { const x = -Math.min(C.demi, 7) + 1.4; K.pickup(x, -2.7, 0.55, 0x2e6f55); K.outils(x + 2.4, -2.2, 0.3); K.pneus(x + 3.4, 0, -2.4, 4, 0.34); K.chaise(x + 2.4, -1.2, 0.4, 0x2e6f55); } }
    }
  });
  Object.assign(I18N.en, {
    'Un ami du club': 'A friend from the club', 'Le conducteur du tracteur': 'The tractor driver', 'Un petit': 'A kid', 'Le collectionneur': 'The collector',
    /* legends */
    'LE TOUR D\'HONNEUR': 'THE VICTORY LAP', 'LE SOIR DES LEGENDS': 'LEGENDS NIGHT', 'Un tour pour saluer tout le monde. Pas trop vite, les voisins dorment !': 'One lap to wave at everyone. Not too fast, the neighbours are asleep!', 'Un tour pour saluer tout le monde. Prends ton temps, on t\'attend !': 'One lap to wave at everyone. Take your time, we\'ll wait!', 'Les plaques sont faites maison. La colle est encore fraîche.': 'The plaques are homemade. The glue is still wet.', 'Bravo ! Maintenant, les pizzas refroidissent, et le vainqueur range les chaises.': 'Well done! Now the pizza\'s getting cold, and the winner puts the chairs away.', 'Deuxième ! Ça te fait une plaque, et une part de pizza en plus.': 'Second! That\'s a plaque, and an extra slice of pizza.', 'Troisième ! Viens manger avant qu\'il n\'y ait plus rien.': 'Third! Come and eat before it\'s all gone.',
    /* super-modifieds */
    'DEBOUT SUR LA ROUE': 'STANDING ON THE WHEEL', 'SUPER-MODIFIEDS': 'SUPERMODIFIEDS', 'Grimpe là-dessus, {n}, qu\'on te voie !': 'Climb up there, {n}, let us see you!', 'Elle freine quand elle veut, elle tourne quand elle veut. Aujourd\'hui, elle voulait bien.': 'She brakes when she likes, she turns when she likes. Today, she was in the mood.', 'L\'enveloppe est pour le moteur. La coupe est pour toi.': 'The envelope is for the engine. The cup is for you.', 'Deuxième : l\'enveloppe est plus petite, mais elle passe quand même dans le moteur.': 'Second: a smaller envelope, but it\'s still going into the engine.', 'Troisième ! De quoi payer l\'essence du retour, et peut-être une vis.': 'Third! Enough for the petrol home, and maybe one bolt.',
    /* modifieds */
    'DANS LA BOUE JUSQU\'AU COU': 'UP TO THE NECK IN MUD', 'MODIFIEDS': 'MODIFIEDS', 'Attends, je t\'essuie. Je veux voir si c\'est bien toi.': 'Hold on, let me wipe you off. I want to see if it\'s really you.', 'Ne montez pas en chaussures propres, vous n\'en redescendrez pas !': 'Don\'t come up in clean shoes, they won\'t stay that way!', 'Belle victoire. Mais tu m\'as mis des ornières partout.': 'Fine win. But you left ruts all over my track.', 'Deuxième ! Je t\'ai préparé la meilleure ornière, pourtant.': 'Second! And I made you the best rut out there.', 'Troisième sur ma piste. Elle ne se laisse pas faire, hein ?': 'Third on my track. She puts up a fight, doesn\'t she?',
    /* sprint cars */
    'LA DANSE SUR L\'AILERON': 'THE WING DANCE', 'SPRINT CARS': 'SPRINT CARS', 'Il danse sur son aileron ! Que quelqu\'un vérifie les vis !': 'Dancing on the wing! Somebody check those bolts!', 'Descends de là, c\'est moi qui l\'ai redressé, cet aileron !': 'Get down from there, I\'m the one who straightened that wing!', 'Deuxième. La prochaine fois, c\'est toi qui danses là-haut.': 'Second. Next time, you\'re the one dancing up there.', 'Troisième, avec de la terre jusque dans les oreilles. Bien roulé !': 'Third, with dirt right up to your ears. Good drive!',
    /* midgets */
    'LES ENFANTS D\'ABORD': 'KIDS FIRST', 'MIDGETS': 'MIDGETS', 'Mon premier volant': 'My first steering wheel', 'Les enfants peuvent descendre voir les voitures. Le pot est chaud, on ne touche pas !': 'Kids can come down and see the cars. The exhaust is hot, don\'t touch!', 'Elle est à ma taille ! Je peux la garder ?': 'It\'s just my size! Can I keep it?', 'J\'ai vu gagner des grands noms ici. Aujourd\'hui, j\'en note un de plus.': 'I\'ve seen big names win here. Today I\'m writing down one more.', 'Deuxième dans un si petit bolide, il faut un grand cœur.': 'Second in such a tiny car takes a big heart.', 'Troisième ! Je garderai le programme du jour.': 'Third! I\'m keeping today\'s programme.', 'Le trophée devant ! Non, moi devant !': 'The trophy in front! No, me in front!'
  });
}
