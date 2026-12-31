'use strict';
/* =====================================================================
   LES 25 ARRIVÉES : une fiche par sport (docs/ARRIVEES.md ; jouées par 15zfa-podium.js, matériel : 06m-fete.js)
   Une fiche :
     titre      ce qui s'écrit dans la bande du bas ; T : durée (s) ; s : où sur la ligne droite (m après la ligne)
     prix       la récompense (Fete.prize) ; bout : la bouteille (Fete.bottle) ; gouttes : ses couleurs
     pilote(F, c)  retouche la fiche d'un pilote de ce sport (Profils)
     decor(K, C)   le décor · gens(C) les proches · pilotes(C) la place et les gestes des trois premiers
     voitures(C)   les voitures garées ({ i : rang } ou { car, brut : 1 } pour une autre voiture, telle quelle, cabossée) · cams(C) les plans · dit(C) les phrases · vie(t, dt, C) ce qui bouge
     facultatif : foule(C) le public debout (Fete.foule) · duo { fiche(F), place(C) } un second pilote par voiture · photo { t, d, txt } la photo souvenir · film : image des années 70
                  debut(C) à l'ouverture · lampes { o, places, face, dos, k } la nuit · dedans(C) : on est sous un toit · min : 2 pour un duel · retour : la fin de course hors podium
     un geste peut porter : porte ('laurier', 'fleurs', 'tablier', 'medaille'), anime(u, a, C) appelée à chaque image, sol : 1 (y règle le geste, pas la place) ; gestes en plus : lance, epaule, poignee, tend, agite (un drapeau), tire, cockpit
   C : me (ta voiture), mi (ton rang, 0 à 2), top (les trois voitures), nuit, pluie, demi (demi-largeur libre), fx (particules), lieu (nom du circuit).
   Repère : +z vers la caméra, x en travers, le circuit derrière.
   ===================================================================== */
const prix = (n) => I18N.lang === 'en' ? '€' + dec(n, 2) : dec(n, 2) + ' €';          // B61 : même format monétaire partout
const PAL_FETE = [0xffd23f, 0xff4d6d, 0x4db5ff, 0x38e07b, 0xffffff, 0xff9f1c];
/* ceux qui entourent la scène : leur fiche (06j-profils.js, 13q-toi.js), leur place, leurs gestes.
   quelquun(fiche, …) · proche('mere', numéro, …) : une personne de Profils.GENS, toujours la même pour un même numéro · equipier(C, n, …) : la n-ième personne de l'équipe de ce sport, à tes couleurs */
const quelquun = (look, x, z, yaw, suite, o) => Object.assign({ look, x, z, yaw, suite }, o);
const proche = (nom, n, x, z, yaw, suite, o) => { const [c, tenue, , h, acc] = Profils.GENS[nom], f = Object.assign(Profils.gens(Profils.rnd(Profils.hash(nom + '/' + n)), c), c, { tenue, coiffe: h ? (typeof h === 'string' ? { type: h, c1: tenue.c1, c2: 0xf0f2f5 } : h) : '', acc: acc || [] }); return quelquun(Object.assign(f, o && o.fiche), x, z, yaw, suite, o); };
const equipier = (C, n, x, z, yaw, suite, o) => quelquun(Object.assign(Profils.equipe(C.sport, n, C.pal), o && o.fiche), x, z, yaw, suite, o);
/* prénom à dire au micro : rien quand le joueur ne s'est pas nommé */
const prenomDe = (c) => { const n = String(c.name || '').trim().split(/[ .]/)[0]; return n === T('Toi') || n === 'Toi' ? '' : n; };

/* la phrase de ta place : une par marche */
const parPlace = (C, L) => L[C.mi];
/* les marches et leurs trois pilotes : place, hauteur, orientation ; suite(i, moi) : leurs gestes ; o(i) : le reste */
const trioDe = (C, X, H, z, suite, o) => [0, 1, 2].map((i) => Object.assign({ x: X[i], y: H[i], z, yaw: [0, 0.1, -0.1][i], suite: suite(i, i === C.mi) }, o && o(i)));
/* le public debout sur la piste, devant la scène : entre deux distances, une allée au milieu si on veut */
const parterre = (w, z0, z1, allee) => (i, r) => { let x = (r() * 2 - 1) * w; if (allee && Math.abs(x) < allee) x = Math.sign(x || 1) * (allee + r() * (w - allee)); return [x, z0 + r() * (z1 - z0), Math.PI]; };
/* un pilote dont la tenue a vécu : saleté de 0 à 1 */
const sali = (k, x) => (F) => { F.tenue = Object.assign({}, F.tenue, { sale: k }, x); return F; };

const ARRIVEES = {
  /* ---------- KART : trois caisses en bois devant la buvette, les parents filment, on secoue du soda ---------- */
  kart: {
    titre: 'LE PODIUM DES CAISSES EN BOIS', T: 19, prix: 'petite', bout: 'soda', gouttes: [0xffb45a, 0xffe2bd, 0xffffff],
    pilote: (F) => { F.tenue.gants = null; F.acc = []; return F; },          // descendu du kart : plus de protège-côtes ; le casque trop grand est posé à côté
    decor(K, C) {
      const H = [0.52, 0.34, 0.22]; for (let i = 0; i < 3; i++) K.caisse(0.86, H[i], 0.72, [0, -0.92, 0.92][i], 0, 0, i + 1, ['#ffd23f', '#eef1f5', '#e09a5c'][i]);
      const w = Math.min(C.demi, 5.2); K.buvette(-w + 0.6, -1.7, 0.42, T('BUVETTE DU CLUB'), [T('BUVETTE'), T('Crêpe') + ' ' + prix(2), T('Chocolat') + ' ' + prix(1), T('Soda') + ' ' + prix(1.5)]);
      /* fanions entre deux perches, au-dessus des têtes : le circuit reste visible dessous */
      for (const s of [-1, 1]) K.bar([s * 2.7, 0, -1.6], [s * 2.7, 3.0, -1.6], 0.03, 0x9a6a3a); K.fanions([-2.7, 2.95, -1.6], [2.7, 2.95, -1.6], 22, 0.32, [0xe23b3b, 0xffd23f, 0x2f7fd0, 0xffffff, 0x38a85a], 0.2); K.fanions([2.7, 2.95, -1.6], [w + 0.4, 2.4, -0.2], 10, 0.2, [0xe23b3b, 0xffd23f, 0x2f7fd0, 0xffffff, 0x38a85a], 0.2);
      /* la table des coupes et des paniers garnis */
      K.table(w - 1.5, -1.0, -0.35, 1.5); for (let i = 0; i < 3; i++) K.panier(w - 1.95 + i * 0.42, 0.765, -1.13 + i * 0.15, 0.75 - i * 0.08); K.sign(1.2, 0.2, w - 1.62, 0.56, -0.62, -0.35, { bg: 0xf4f1ea, fg: 0xb01c24, txt: C.lieu, k: 0.7 });
      K.pneus(-1.75, 0, -0.35, 2, 0.15); K.pneus(1.78, 0, -0.4, 3, 0.15); K.pneus(2.1, 0, -0.2, 2, 0.15); K.cone(-1.7, 1.0, 0.7); K.cone(1.7, 1.0, 0.7);
    },
    gens(C) {
      const w = Math.min(C.demi, 5.2);
      return [
        quelquun(Toi.pere(C.look), -1.7, 2.1, 2.75, [[0, 'tient_devant', { y: 0.12, large: 0.09, pris: 'tel', rire: 0.8 }], [10.6, 'applaudit', { rire: 1, pris: null }], [13.2, 'applaudit', { x: -0.75, z: 1.55, va: 1.5, yaw: 1.4, haut: 1, rire: 1 }]], { id: 'pere', role: 'pere' }),
        quelquun(Toi.mere(C.look), -1.05, 2.35, 2.95, [[0, 'applaudit', { rire: 0.9 }], [3.4, 'main_coeur', { rire: 1, haut: 0.4 }], [6.2, 'applaudit', { haut: 1, rire: 1 }], [10.8, 'acclame', { saut: 0.03, rire: 1 }]], { id: 'mere', role: 'mere' }),
        quelquun(Toi.sam(C.me.color, C.me.accent), 1.5, 1.7, -2.6, [[0, 'applaudit', { rire: 0.6 }], [6, 'poing', { rire: 0.9 }], [9.8, 'porte', { x: [0, -0.92, 0.92][C.mi], z: 1.15, va: 1.1, yaw: 0, rire: 1 }]], { id: 'meca', role: 'meca', vise: null }),
        proche('petite', 1, -2.25, 1.3, 2.2, [[0, 'saute', { rire: 1, saut: 0.12 }], [4, 'applaudit', { rire: 1 }], [7, 'saute', { rire: 1, saut: 0.16 }]], { id: 'soeur', role: 'soeur' }),
        proche('maire', 2, 2.0, 0.45, -0.7, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.7 }], [4.5, 'applaudit', { pris: null }]], { id: 'president', role: 'president', fiche: { age: 66, tenue: { type: 'veste', c1: 0x1f3a6e, pant: 0x5a5148 }, coiffe: { type: 'chapeau', cow: false, c1: 0xc9b78a }, acc: [{ type: 'badge' }] } }),
        quelquun({ sexe: 'f', age: 52, corpulence: 0.3, cheveux: 'chignon', tenue: { type: 'tshirt', c1: 0xd9343c, pant: 0xf0ede4 } }, -w + 0.5, -1.9, 0.4, [[0, 'accoude', { y: 1.0, rire: 0.6 }], [6, 'applaudit', { rire: 0.8 }]], { plus: 1 }),
        proche('petit', 3, 2.7, 1.2, -2.2, [[0, 'applaudit', { rire: 0.8 }], [6.4, 'saute', { rire: 1, saut: 0.13 }]], { plus: 1, fiche: { age: 11, coiffe: { type: 'casquette', c1: 0xf2c530, envers: true } } })
      ];
    },
    pilotes(C) {
      const X = [0, -0.92, 0.92], H = [0.52, 0.34, 0.22];
      return [0, 1, 2].map((i) => {
        const moi = i === C.mi, S = [[0, 'salue', { rire: 0.9 }], [2.3 + i * 0.25, 'tient_devant', { pris: 'prix', regarde: 1, large: 0.09, rire: 0.9 }], [3.7 + i * 0.2, 'leve', { pris: 'prix', large: 0.09, rire: 1, crie: 0.4 }], [6.2, 'secoue', { pris: 'bout', rire: 1 }], [7.2, 'arrose', { pris: 'bout', jet: 1, rire: 1, crie: 0.5, yaw: [0, 0.75, -0.75][i] }], [10.1, moi ? 'leve' : 'applaudit', { pris: moi ? 'prix' : null, yaw: 0, large: 0.09, rire: 1 }]];
        if (moi) S.push([11.1, 'leve', { sur: 'meca', pris: 'prix', large: 0.09, rire: 1, crie: 0.5 }]); return { x: X[i], y: H[i], z: 0.05, yaw: [0, 0.12, -0.12][i], suite: S, prixAu: [X[i] + 0.27, H[i], 0.24], casqueAu: [X[i] - 0.3, H[i], -0.2, [0.3, 0.7, -0.4][i]] };
      });
    },
    voitures: (C) => [{ i: 0, x: Math.min(C.demi, 5.2) - 0.8, z: 0.9, yaw: -0.75 }],
    cams: (C) => [{ t: 0, de: [2.6, 1.75, 7.4], a: [1.0, 1.55, 5.9], vers: [-0.1, 1.15, -0.5], fov: 40 }, { t: 3.4, sujet: 'moi', de: [0.75, 1.0, 2.5], a: [0.35, 1.15, 2.1], vers: [0, 1.32, 0], fov: 38 }, { t: 6.0, de: [0.75, 0.95, 4.0], a: [-0.15, 1.1, 3.6], vers: [0.02, 1.3, 0], fov: 44 }, { t: 10.2, de: [1.9, 1.2, 5.6], a: [0.9, 1.35, 5.0], vers: [[0, -0.92, 0.92][C.mi] * 0.7, 1.45, 0.8], fov: 42 }],
    dit(C) {
      const n = prenomDe(C.me); C.dit(0.6, T('Le président du club'), (n ? [T('Premier, {n} ! On l\'applaudit bien fort !', { n }), T('Deuxième, {n} ! Quelle course !', { n }), T('Troisième, {n} ! Une belle place sur la caisse !', { n })] : [T('Et voici le vainqueur ! On l\'applaudit bien fort !'), T('Deuxième place ! Quelle course !'), T('Troisième ! Une belle place sur la caisse !')])[C.mi]); C.dit(4.6, '', ''); C.dit(6.3, T('Ta mère'), T('Pas dans les cheveux, le soda !')); C.dit(9.4, '', ''); C.dit(11.2, T('Ton mécano'), [T('Regarde le circuit d\'ici. Aujourd\'hui, il est à toi.'), T('Une coupe, un panier garni, et la prochaine on gagne.'), T('Troisième, et tu tiens déjà ta coupe comme un grand.')][C.mi]);
    },
    retour: { voiture: () => ({ z: -0.3, x: 0.5, yaw: 0.35 }), qui: ['meca', 'pere', 'mere'] }
  }
};

/* ---------- hors des trois premiers : ta voiture rentre, ton équipe t'attend, une phrase sur ta course ----------
   Une fiche peut changer (retour) : voiture, qui (rôles de gens(C) : le premier te parle), voix, meuble(K, C), phrase(C), bilan(C) ---------- */
const RENTRE = 3.4;          // s : la voiture roule jusqu'à toi, puis tu en descends
const RETOUR = {
  T: (C) => C.D0 + 11.1, titre: (C) => (C.casse ? T('ABANDON') : T('{r} À L\'ARRIVÉE', { r: ord(C.rang).toUpperCase() })),
  voiture: () => ({ x: 0.7, z: -0.4, yaw: 0.45 }), qui: null,
  /* ce que vaut ta course : 'casse', 'belle' (places gagnées), 'dure' (places perdues), 'moyenne' */
  bilan(C) { const p = C.me, r = p.rank, g = p.grid || r, n = C.G.order.length; C.rang = r; if (C.casse) return 'casse'; if (g - r >= Math.max(2, n * 0.12) || r <= 5) return 'belle'; if (r - g >= Math.max(2, n * 0.12)) return 'dure'; return 'moyenne'; },
  jeu(C, gens, joue, moi) {
    const b = C.bilan = C.Z.bilan(C), k = C.auto, D0 = b === 'casse' ? 0 : RENTRE, L = k.W + 0.55, Z = C.Z, q = Z.qui || ['meca', 'pere', 'mere', 'chef'], P = q.map((id) => gens.find((g) => g.id === id)).filter(Boolean), dx = k.x - Math.cos(k.yaw) * L * 0.9 - 0.25, dz = k.z + 0.75, xm = dx - 0.72, plus = (S) => S.map(([t, g, o]) => [t ? t + D0 : 0, g, o]);
    C.D0 = D0;
    /* l'autre vient se mettre à côté de toi, une main sur ton épaule (jamais face à face : ton pilote peut avoir douze ans), puis recule d'un pas */
    const dy = moi && moi.p && P[0] && P[0].p ? (moi.p.H - P[0].p.H) * 1.35 : 0, serre = (t, d, o) => [[t, 'epaule', Object.assign({ x: dx - 0.56, z: dz - 0.04, va: 0.4, yaw: 0.3, cote: 'L', dy, rire: 1, vise: null }, o)], [t + d, 'ecoute', { x: xm, z: dz, va: 0.5, yaw: 1.25, rire: 0.7, vise: 'moi' }]];
    joue(moi, { id: 'p0', vise: null, des: D0, x: dx, z: dz, yaw: 0.3, suite: plus(b === 'casse' ? [[0, 'mains_tete', { rire: 0, triste: 0.7 }], [3.6, 'hanches', { rire: 0, triste: 0.5, yaw: 0.75 }], [6.4, 'hausse', { rire: 0.1, triste: 0.3 }], [8.6, 'ecoute', { rire: 0.2, yaw: 0.1 }], [11, 'repos', { rire: 0.2, yaw: -0.5 }]] : b === 'dure' ? [[0, 'hanches', { rire: 0, triste: 0.4 }], [3.4, 'parle', { rire: 0.05, dit: 1, yaw: -0.9 }], [6.6, 'ecoute', { rire: 0.15, yaw: -0.9 }]] : b === 'belle' ? [[0, 'poing', { rire: 1, crie: 0.5 }], [2.6, 'applaudit', { rire: 1, yaw: 0.2 }], [5, 'salue', { rire: 1, yaw: 0.1 }], [8, 'pouce', { rire: 0.9 }]] : [[0, 'essuie', { rire: 0.3 }], [2.8, 'ecoute', { rire: 0.4, yaw: -0.9 }], [7, 'pouce', { rire: 0.6, yaw: -0.2 }]]) });
    const attend = D0 ? [[0, b === 'dure' ? 'hanches' : 'applaudit', { rire: 0.5, yaw: 0.9 }]] : [];
    if (P[0]) joue(P[0], { id: 'm0', x: xm, z: dz, yaw: 1.25, suite: attend.concat(plus(b === 'belle' ? [[0.01, 'applaudit', { rire: 1, yaw: 1.25 }], ...serre(2.4, 2.4), [6, 'applaudit', { rire: 1, haut: 1 }]] : b === 'casse' ? [[0, 'mains_dos', { rire: 0, triste: 0.4 }], [3.4, 'parle', { dit: 1, rire: 0.1 }], ...serre(8.4, 2.2, { rire: 0.3 })] : [[0.01, 'ecoute', { rire: 0.4, yaw: 1.25 }], [2.6, 'parle', { dit: 1, rire: 0.4 }], [8, 'pouce', { rire: 0.7 }]])) });
    if (P[1]) joue(P[1], { id: 'm1', x: k.x + Math.cos(k.yaw) * (L + 0.25), z: k.z + 0.1, yaw: -1.2 + k.yaw, vise: 'moi', suite: b === 'casse' ? [[0, 'accroupi', { rire: 0, fronce: 0.4, vise: null }], [5, 'hausse', { rire: 0 }]] : [[0, 'salue', { rire: 0.7, yaw: -2.4 }], [D0, 'applaudit', { rire: 0.7, yaw: -1.2 }]] });
    if (P[2]) joue(P[2], { id: 'm2', x: dx - 1.5, z: dz - 0.55, yaw: 1.2, suite: b === 'casse' ? [[0, 'bras_croises', { rire: 0, triste: 0.4 }]] : [[0, 'applaudit', { rire: 0.7 }]] });
  },
  /* la phrase de ton mécano : elle dit ce qui s'est vraiment passé */
  phrase(C) {
    const p = C.me, r = C.rang, g = p.grid || r, b = C.bilan, d = Math.abs(g - r), nx = C.G.order[r - 2], gap = nx && nx.finished && p.finished ? p.finishTime - nx.finishTime : 99, R = ord(r);
    if (b === 'casse') return T('On rentre, on cherche ce qui a cassé, et la prochaine fois tu finis.');
    if (b === 'belle') return g - r >= 2 ? T('Parti {g}, arrivé {r} : {d} places gagnées. Voilà une vraie course !', { g: ord(g), r: R, d }) : T('{r} ! Le podium n\'est plus loin.', { r: R });
    if (b === 'dure') return T('{d} places perdues aujourd\'hui. On regarde ensemble où, et on revient plus fort.', { d });
    return gap > 0 && gap < 1.5 ? T('{r}, à {s} s de la place devant. Ça se joue à rien.', { r: R, s: gap.toFixed(1).replace('.', I18N.lang === 'en' ? '.' : ',') }) : T('{r}, et rien de cassé. On a de quoi travailler pour la prochaine.', { r: R });
  },
  debut(C) {
    C.dit(C.D0 + 2.6, T(C.Z.voix || 'Ton mécano'), C.Z.phrase(C));
    Podium.kitRetour((K) => { const x = Math.min(C.demi, 5) - 0.6; if (C.Z.meuble) C.Z.meuble(K, C); else { K.outils(-x + 0.4, -1.4, 0.4); K.pneus(-x + 1.2, 0, -1.9, 3, C.auto.H < 1 ? 0.15 : 0.32); K.barnum(-x + 0.6, -2.6, 0.2, 3, 2.4, 2.3, C.me.color, C.me.accent, null); } });
  },
  vie(t, dt, C) {
    const k = C.auto, v = C.arrive;
    if (v && t < C.D0) { const u = Math.min(1, t / (C.D0 - 0.5)), e = 1 - (1 - u) * (1 - u), d = 15 * (1 - e); v.braque = (1 - e) * 0.25; C.roule(v, k.x - Math.sin(k.yaw * (1 - (1 - e) * 0.6)) * d, k.z - Math.cos(k.yaw * (1 - (1 - e) * 0.6)) * d, k.yaw * (0.4 + 0.6 * e)); } else if (v && !v.fini) { v.fini = 1; C.cache(v, 1); C.cache(k, 0); }
    if (C.bilan === 'casse' && Math.random() < dt * 20) C.fx.fumee(k.x - Math.sin(k.yaw) * k.L * 0.6, k.H * 0.7, k.z - Math.cos(k.yaw) * k.L * 0.6, { c: 0xa2a2a2, w: 0.22, gr: 3, life: 1.5, vy: 0.55 });
  },
  cams: (C) => {
    const k = C.auto, r = 1 + k.L * 0.55, d = C.D0, L = [];
    if (d) L.push({ t: 0, auto: (c) => (c.arrive && !c.arrive.fini ? { x: (k.x + c.arrive.x) / 2, z: (k.z + c.arrive.z) / 2 } : k), de: [-0.1, 0.85, 2.4 * r + 1.6], a: [0.3, 1.1, 2.1 * r + 1.2], vers: [-0.1, 0.7, 0], fov: 42 }, { t: d, de: [k.x - 0.2, 1.35, k.z + 1.9 * r + 1.9], a: [k.x - 0.5, 1.45, k.z + 1.8 * r + 1.5], vers: [k.x - 0.8, 0.95, k.z], fov: 42 }); else L.push({ t: 0, de: [k.x + 1.2, 1.1, k.z + 2.2 * r + 2], a: [k.x + 0.4, 1.4, k.z + 2 * r + 1.6], vers: [k.x - 0.5, 0.8, k.z], fov: 42 });
    L.push({ t: d + 2.5, sujet: 'p0', de: [1.2, 1.35, 2.9], a: [0.7, 1.4, 2.5], vers: [-0.35, 1.2, 0], fov: 38 }, { t: d + 7.6, sujet: 'p0', de: [0.2, 1.5, 4.2], a: [0, 1.8, 6.4], vers: [0.2, 1.1, 0], fov: 42 }); return L;
  }
};
Object.assign(I18N.en, {
  '{r} À L\'ARRIVÉE': 'FINISHED {r}', 'Ton mécano': 'Your mechanic', 'Ta mère': 'Your mum',
  'On rentre, on cherche ce qui a cassé, et la prochaine fois tu finis.': 'We head home, we find what broke, and next time you finish.',
  'Parti {g}, arrivé {r} : {d} places gagnées. Voilà une vraie course !': 'Started {g}, finished {r}: {d} places gained. Now that\'s a proper race!', '{r} ! Le podium n\'est plus loin.': '{r}! The podium isn\'t far now.',
  '{d} places perdues aujourd\'hui. On regarde ensemble où, et on revient plus fort.': '{d} places lost today. We\'ll look at where, together, and come back stronger.',
  '{r}, à {s} s de la place devant. Ça se joue à rien.': '{r}, {s}s off the next place. It comes down to nothing.', '{r}, et rien de cassé. On a de quoi travailler pour la prochaine.': '{r}, and nothing broken. Plenty to work on for next time.',
  /* écrit sur les récompenses et les objets (06m) */
  'DEUXIÈME': 'SECOND', 'TROISIÈME': 'THIRD', 'LEGENDS': 'LEGENDS', '{n}e PLACE': 'PLACE No. {n}', 'PRIME': 'PRIZE', 'CASSE-1': 'SCRAP-1',
  /* kart */
  'LE PODIUM DES CAISSES EN BOIS': 'THE WOODEN CRATE PODIUM', 'BUVETTE DU CLUB': 'CLUB SNACK BAR', 'BUVETTE': 'SNACK BAR', 'Crêpe 2 €': 'Crêpe €2', 'Chocolat 1 €': 'Cocoa €1', 'Soda 1,50 €': 'Soda €1.50', 'Le président du club': 'Club president',
  'Premier, {n} ! On l\'applaudit bien fort !': 'First place, {n}! Let\'s hear it!', 'Deuxième, {n} ! Quelle course !': 'Second, {n}! What a race!', 'Troisième, {n} ! Une belle place sur la caisse !': 'Third, {n}! A fine spot on the crate!',
  'Et voici le vainqueur ! On l\'applaudit bien fort !': 'And here\'s the winner! Let\'s hear it!', 'Deuxième place ! Quelle course !': 'Second place! What a race!', 'Troisième ! Une belle place sur la caisse !': 'Third! A fine spot on the crate!',
  'Pas dans les cheveux, le soda !': 'Not in your hair, the soda!', 'Regarde le circuit d\'ici. Aujourd\'hui, il est à toi.': 'Look at the track from up here. Today it\'s yours.', 'Une coupe, un panier garni, et la prochaine on gagne.': 'A cup, a food hamper, and next time we win.', 'Troisième, et tu tiens déjà ta coupe comme un grand.': 'Third, and you already hold that cup like a pro.'
});

Object.assign(I18N.en, { 'Crêpe': 'Crêpe', 'Chocolat': 'Cocoa', 'Soda': 'Soda' });          // B61
