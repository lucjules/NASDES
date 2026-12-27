'use strict';
/* =====================================================================
   LES 25 ARRIVÉES : une fiche par sport (docs/ARRIVEES.md ; jouées par 15zfa-podium.js, matériel : 06k-fete.js)
   Une fiche :
     titre      ce qui s'écrit dans la bande du bas ; T : durée (s) ; s : où sur la ligne droite (m après la ligne)
     prix       la récompense (Fete.prize) ; bout : la bouteille (Fete.bottle) ; gouttes : ses couleurs
     pilote     { age: [de, à], tenue, coiffe, fiche } : l'allure des pilotes de ce sport
     decor(K, C)   le décor · gens(C) les proches · pilotes(C) la place et les gestes des trois premiers
     voitures(C)   les voitures garées · cams(C) les plans · dit(C) les phrases · vie(t, dt, C) ce qui bouge
   C : me (ta voiture), mi (ton rang, 0 à 2), top (les trois voitures), nuit, pluie, demi (demi-largeur libre), fx (particules), lieu (nom du circuit).
   Repère : +z vers la caméra, x en travers, le circuit derrière.
   ===================================================================== */
const PAL_FETE = [0xffd23f, 0xff4d6d, 0x4db5ff, 0x38e07b, 0xffffff, 0xff9f1c];
/* un proche : graine, fiche, place, gestes */
const proche = (seed, look, x, z, yaw, suite, o) => Object.assign({ look: Gens.autre(seed, look), x, z, yaw, suite }, o);
/* un membre de ton équipe : tenue à tes couleurs */
const equipier = (C, seed, look, x, z, yaw, suite, o) => proche(seed, Object.assign({ tenue: { type: 'meca', c1: C.me.color, c2: C.me.accent, logos: C.me.spo }, coiffe: { type: 'casquette', c1: C.me.accent, c2: C.me.color, logo: (C.me.spo || [0])[0] } }, look), x, z, yaw, suite, o);

const ARRIVEES = {
  /* ---------- KART : trois caisses en bois devant la buvette, les parents filment, on secoue du soda ---------- */
  kart: {
    titre: 'LE PODIUM DES CAISSES EN BOIS', T: 19, prix: 'petite', bout: 'soda', gouttes: [0xff8a2a, 0xffa84a, 0xffd9a0],
    pilote: { age: [12, 15], tenue: { gants: null }, coiffe: (c, R) => (R() < 0.35 ? { type: 'casquette' } : null) },
    decor(K, C) {
      const H = [0.52, 0.34, 0.22]; for (let i = 0; i < 3; i++) K.caisse(0.86, H[i], 0.72, [0, -0.92, 0.92][i], 0, 0, i + 1, ['#ffd23f', '#eef1f5', '#e09a5c'][i]);
      const w = Math.min(C.demi, 5.2); K.buvette(-w + 0.6, -1.7, 0.42, T('BUVETTE DU CLUB'), [T('BUVETTE'), T('Crêpe 2 €'), T('Chocolat 1 €'), T('Soda 1,50 €')]);
      /* fanions entre deux perches, au-dessus des têtes : le circuit reste visible dessous */
      for (const s of [-1, 1]) K.bar([s * 2.7, 0, -1.6], [s * 2.7, 3.0, -1.6], 0.03, 0x9a6a3a); K.fanions([-2.7, 2.95, -1.6], [2.7, 2.95, -1.6], 22, 0.32, [0xe23b3b, 0xffd23f, 0x2f7fd0, 0xffffff, 0x38a85a], 0.2); K.fanions([2.7, 2.95, -1.6], [w + 0.4, 2.4, -0.2], 10, 0.2, [0xe23b3b, 0xffd23f, 0x2f7fd0, 0xffffff, 0x38a85a], 0.2);
      /* la table des coupes et des paniers garnis */
      K.table(w - 1.5, -1.0, -0.35, 1.5); for (let i = 0; i < 3; i++) K.panier(w - 1.95 + i * 0.42, 0.765, -1.13 + i * 0.15, 0.75 - i * 0.08); K.sign(1.2, 0.2, w - 1.62, 0.56, -0.62, -0.35, { bg: 0xf4f1ea, fg: 0xb01c24, txt: C.lieu, k: 0.7 });
      K.pneus(-1.75, 0, -0.35, 2, 0.15); K.pneus(1.78, 0, -0.4, 3, 0.15); K.pneus(2.1, 0, -0.2, 2, 0.15); K.cone(-1.7, 1.0, 0.7); K.cone(1.7, 1.0, 0.7);
    },
    gens(C) {
      const w = Math.min(C.demi, 5.2), v = 'moi';
      return [
        proche(11, { sexe: 'h', age: 43, tenue: { type: 'veste', c1: 0x2f5a46, pant: 0x34496a } }, -1.7, 2.1, 2.75, [[0, 'tient_devant', { y: 0.12, large: 0.09, pris: 'tel', rire: 0.8 }], [10.6, 'applaudit', { rire: 1, pris: null }], [13.2, 'applaudit', { x: -0.75, z: 1.55, va: 1.5, yaw: 1.4, haut: 1, rire: 1 }]], { id: 'pere', role: 'pere' }),
        proche(12, { sexe: 'f', age: 41, cheveux: 'long', chev: 'chatain', tenue: { type: 'veste', motif: 2, c1: 0xa83a55, pant: 0x2a3550 } }, -1.05, 2.35, 2.95, [[0, 'applaudit', { rire: 0.9 }], [3.4, 'main_coeur', { rire: 1, haut: 0.4 }], [6.2, 'applaudit', { haut: 1, rire: 1 }], [10.8, 'acclame', { saut: 0.03, rire: 1 }]], { id: 'mere', role: 'mere' }),
        equipier(C, 13, { sexe: 'h', age: 34, corpulence: 0.25 }, 1.5, 1.7, -2.6, [[0, 'applaudit', { rire: 0.6 }], [6, 'poing', { rire: 0.9 }], [9.8, 'porte', { x: [0, -0.92, 0.92][C.mi], z: 1.15, va: 1.1, yaw: 0, rire: 1 }]], { id: 'meca', role: 'meca', vise: null }),
        proche(14, { sexe: 'f', age: 8, cheveux: 'queue', chev: 'chatain', tenue: { type: 'tshirt', motif: 1, c1: 0xffffff, c2: 0xe23b6b, pant: 0x4a6a9a } }, -2.25, 1.3, 2.2, [[0, 'saute', { rire: 1, saut: 0.12 }], [4, 'applaudit', { rire: 1 }], [7, 'saute', { rire: 1, saut: 0.16 }]], { id: 'soeur', role: 'soeur' }),
        proche(15, { sexe: 'h', age: 66, corpulence: 0.5, tenue: { type: 'veste', c1: 0x1f3a6e, pant: 0x5a5148 }, coiffe: { type: 'chapeau', cow: false, c1: 0xc9b78a } }, 2.0, 0.45, -0.7, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.7 }], [4.5, 'applaudit', { pris: null }]], { id: 'president', role: 'president' }),
        proche(16, { sexe: 'f', age: 52, corpulence: 0.3, cheveux: 'chignon', tenue: { type: 'tshirt', c1: 0xd9343c, pant: 0xf0ede4 } }, -w + 0.5, -1.9, 0.4, [[0, 'accoude', { y: 1.0, rire: 0.6 }], [6, 'applaudit', { rire: 0.8 }]], { plus: 1 }),
        proche(17, { sexe: 'h', age: 11, tenue: { type: 'tshirt', c1: 0x2f9a5a, pant: 0x3a3f4a }, coiffe: { type: 'casquette', c1: 0xf2c530, envers: true } }, 2.7, 1.2, -2.2, [[0, 'applaudit', { rire: 0.8 }], [6.4, 'saute', { rire: 1, saut: 0.13 }]], { plus: 1 })
      ];
    },
    pilotes(C) {
      const X = [0, -0.92, 0.92], H = [0.52, 0.34, 0.22];
      return [0, 1, 2].map((i) => {
        const moi = i === C.mi, S = [[0, 'salue', { rire: 0.9 }], [2.3 + i * 0.25, 'tient_devant', { pris: 'prix', regarde: 1, large: 0.09, rire: 0.9 }], [3.7 + i * 0.2, 'leve', { pris: 'prix', large: 0.09, rire: 1, crie: 0.4 }], [6.2, 'secoue', { pris: 'bout', rire: 1 }], [7.2, 'arrose', { pris: 'bout', jet: 1, rire: 1, crie: 0.5, yaw: [0, 0.75, -0.75][i] }], [10.1, moi ? 'leve' : 'applaudit', { pris: moi ? 'prix' : null, yaw: 0, large: 0.09, rire: 1 }]];
        if (moi) S.push([11.1, 'leve', { sur: 'meca', pris: 'prix', large: 0.09, rire: 1, crie: 0.5 }]); return { x: X[i], y: H[i], z: 0.05, yaw: [0, 0.12, -0.12][i], suite: S, prixAu: [X[i] + 0.27, H[i], 0.24] };
      });
    },
    voitures: (C) => [{ i: 0, x: Math.min(C.demi, 5.2) - 0.8, z: 0.9, yaw: -0.75 }],
    cams: (C) => [{ t: 0, de: [2.6, 1.75, 7.4], a: [1.0, 1.55, 5.9], vers: [-0.1, 1.15, -0.5], fov: 40 }, { t: 3.4, sujet: 'moi', de: [0.75, 1.0, 2.5], a: [0.35, 1.15, 2.1], vers: [0, 1.32, 0], fov: 38 }, { t: 6.0, de: [-2.5, 1.3, 4.6], a: [-1.4, 1.45, 4.3], vers: [0.1, 1.25, 0], fov: 40 }, { t: 10.2, de: [1.9, 1.2, 5.6], a: [0.9, 1.35, 5.0], vers: [[0, -0.92, 0.92][C.mi] * 0.7, 1.45, 0.8], fov: 42 }],
    dit(C) {
      const n = Gens.prenom(C.me); C.dit(0.6, T('Le président du club'), [T('Premier, {n} ! On l\'applaudit bien fort !', { n }), T('Deuxième, {n} ! Quelle course !', { n }), T('Troisième, {n} ! Une belle place sur la caisse !', { n })][C.mi]); C.dit(4.6, '', ''); C.dit(6.3, T('Ta mère'), T('Pas dans les cheveux, le soda !')); C.dit(9.4, '', ''); C.dit(11.2, T('Ton mécano'), [T('Regarde le circuit d\'ici. Aujourd\'hui, il est à toi.'), T('Une coupe, un panier garni, et la prochaine on gagne.'), T('Troisième, et tu tiens déjà ta coupe comme un grand.')][C.mi]);
    },
    retour: { voiture: () => ({ z: -0.3, x: 0.5, yaw: 0.35, pilote: 0 }), chariot: 1, qui: ['pere', 'meca'] }
  }
};

/* ---------- hors des trois premiers : ta voiture, ton équipe, une phrase sur ta course ---------- */
const RETOUR = {
  T: 11, titre: (C) => (C.me.out && !C.me.finished ? 'ABANDON' : 'TON ARRIVÉE'),
  voiture: () => ({ x: 0.7, z: -0.4, yaw: 0.45 }), qui: null,
  /* ce que vaut ta course : 'casse', 'belle' (places gagnées), 'dure' (places perdues), 'moyenne' */
  bilan(C) { const p = C.me, r = p.rank, g = p.grid || r, n = C.G.order.length; C.rang = r; if (p.out && !p.finished) return 'casse'; if (g - r >= Math.max(2, n * 0.12) || r <= 5) return 'belle'; if (r - g >= Math.max(2, n * 0.12)) return 'dure'; return 'moyenne'; },
  jeu(C, gens, joue, moi) {
    const b = C.bilan = RETOUR.bilan(C), k = C.auto, L = k.W + 0.55, Z = C.Z, q = Z.qui || ['meca', 'pere', 'mere', 'chef'], P = q.map((id) => gens.find((g) => g.id === id)).filter(Boolean), dx = k.x - Math.cos(k.yaw) * L * 0.9 - 0.25, dz = k.z + 0.75;
    joue(moi, { id: 'p0', vise: null, x: dx, z: dz, yaw: 0.3, suite: b === 'casse' ? [[0, 'mains_tete', { rire: 0, triste: 0.7 }], [3.6, 'hanches', { rire: 0, triste: 0.5, yaw: 0.75 }], [6.4, 'hausse', { rire: 0.1, triste: 0.3 }], [8.6, 'embrasse', { rire: 0.2, yaw: -1.3 }]] : b === 'dure' ? [[0, 'hanches', { rire: 0, triste: 0.4 }], [3.4, 'parle', { rire: 0.05, dit: 1, yaw: -0.9 }], [6.6, 'ecoute', { rire: 0.15, yaw: -0.9 }]] : b === 'belle' ? [[0, 'poing', { rire: 1, crie: 0.5 }], [2.6, 'embrasse', { rire: 1, yaw: -1.25 }], [5.4, 'salue', { rire: 1, yaw: 0.1 }], [8, 'pouce', { rire: 0.9 }]] : [[0, 'essuie', { rire: 0.3 }], [2.8, 'ecoute', { rire: 0.4, yaw: -0.9 }], [7, 'pouce', { rire: 0.6, yaw: -0.2 }]] });
    if (P[0]) joue(P[0], { id: 'm0', x: dx - 0.72, z: dz + 0.1, yaw: 1.25, suite: b === 'belle' ? [[0, 'applaudit', { rire: 1 }], [2.5, 'embrasse', { rire: 1 }], [5.4, 'applaudit', { rire: 1, haut: 1 }]] : b === 'casse' ? [[0, 'mains_dos', { rire: 0, triste: 0.4 }], [3.4, 'parle', { dit: 1, rire: 0.1 }], [8.4, 'embrasse', { rire: 0.3 }]] : [[0, 'ecoute', { rire: 0.4 }], [2.6, 'parle', { dit: 1, rire: 0.4 }], [8, 'pouce', { rire: 0.7 }]] });
    if (P[1]) joue(P[1], { id: 'm1', x: k.x + Math.cos(k.yaw) * (L + 0.1), z: k.z - 0.1, yaw: -1.2 + k.yaw, vise: null, suite: b === 'casse' ? [[0, 'accroupi', { rire: 0, fronce: 0.4 }], [5, 'hausse', { rire: 0 }]] : [[0, 'accroupi', { rire: 0.2 }], [4.5, 'applaudit', { rire: 0.6, vise: 'moi' }]] });
    if (P[2]) joue(P[2], { id: 'm2', x: dx - 1.5, z: dz - 0.55, yaw: 1.2, suite: b === 'casse' ? [[0, 'bras_croises', { rire: 0, triste: 0.4 }]] : [[0, 'applaudit', { rire: 0.7 }]] });
  },
  debut(C) {
    const p = C.me, r = C.rang, g = p.grid || r, n = Gens.prenom(p), b = C.bilan, Z = C.Z, who = T(Z.voix || 'Ton mécano'), d = Math.abs(g - r), nx = C.G.order[r - 2], gap = nx && nx.finished && p.finished ? p.finishTime - nx.finishTime : 99; let s;
    if (b === 'casse') s = T('On ramène la voiture et on trouve ce qui a cassé. La prochaine fois, elle finira.'); else if (b === 'belle') s = g - r >= 2 ? T('Parti {g}e, arrivé {r}e : {d} places gagnées. Voilà une vraie course !', { g, r, d }) : T('{r}e ! Le podium n\'est plus loin.', { r }); else if (b === 'dure') s = T('{d} places perdues aujourd\'hui. On regarde ensemble où, et on revient plus fort.', { d }); else s = gap < 1.5 ? T('{r}e, à {s} s de la place devant. Ça se joue à rien.', { r, s: gap.toFixed(1).replace('.', I18N.lang === 'en' ? '.' : ',') }) : T('{r}e et une voiture entière. On a de quoi travailler pour la prochaine.', { r });
    C.dit(2.7, who, s); void n;
    Podium.kitRetour((K) => { const x = Math.min(C.demi, 5) - 0.6; if (C.Z.meuble) C.Z.meuble(K, C); else { K.outils(-x + 0.4, -1.4, 0.4); K.pneus(-x + 1.2, 0, -1.9, 3, C.auto.H < 1 ? 0.15 : 0.32); K.barnum(-x + 0.6, -2.6, 0.2, 3, 2.4, 2.3, C.me.color, C.me.accent, null); } });
  },
  vie(t, dt, C) { if (C.bilan === 'casse' && Math.random() < dt * 9) { const k = C.auto; C.fx.fumee(k.x - Math.sin(k.yaw) * k.L * 0.6, k.H * 0.7, k.z - Math.cos(k.yaw) * k.L * 0.6, { c: 0x8a8a8a, w: 0.35, gr: 2.5, life: 2.4 }); } },
  cams: (C) => { const k = C.auto, r = 1 + k.L * 0.55; return [{ t: 0, de: [k.x + 1.2, 1.1, k.z + 2.2 * r + 2], a: [k.x + 0.4, 1.4, k.z + 2 * r + 1.6], vers: [k.x - 0.5, 0.8, k.z], fov: 42 }, { t: 3, sujet: 'p0', de: [1.2, 1.35, 2.9], a: [0.7, 1.4, 2.5], vers: [-0.3, 1.2, 0], fov: 38 }, { t: 8.2, sujet: 'p0', de: [0.2, 1.5, 4.2], a: [0, 1.8, 6.4], vers: [0.2, 1.1, 0], fov: 42 }]; }
};
ARRIVEES.defaut = ARRIVEES.kart;
