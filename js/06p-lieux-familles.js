'use strict';
/* =====================================================================
   6p. LES LIEUX PAR FAMILLE DE SPORTS, pour les discussions en 3D (docs/SCENES.md) : un lieu commun bâti une fois, puis ce qui distingue chaque
   sport (l'heure, ses gens, un objet). Outils communs : LieuxSports (06o-lieux-sports.js). Les paroles : 15zqc-recits-familles.js.
   ===================================================================== */
const LieuxFamilles = (() => {
    /* une bande qui éclaire : néon, tube, enseigne ; c : couleur '#rrggbb' */
  const neon = (S, w, h, x, y, z, ry, c) => S.panneau(w, h, x, y, z, ry || 0, (g, a, b) => { g.fillStyle = c; g.fillRect(0, 0, a, b); }, { lum: 1, px: 24, deux: 1 });
  /* un casque posé quelque part ; c : [coque, bandes, visière] */
  const casque = (S, x, y, z, ry, c, m) => { const h = Coiffes.casque({ x: 0.078, z: 0.098, cz: 0, y: 0, top: 0.115 }, 1, { type: 'integral', c1: c[0], c2: c[1], c3: c[2], motif: m || 2 }); h.position.set(x, y, z); h.rotation.y = ry || 0; h.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); S.sc.add(h); return h; };
  /* le casque du pilote, à ses couleurs */
  const mien = (S, x, y, z, ry) => { const c = Profils.joueur(Game.career, (Game.career && Game.career.cat) || 'gt', { casque: false }).casque || {}; return casque(S, x, y, z, ry, [c.c1 == null ? 0xf0f2f5 : c.c1, c.c2 == null ? 0xc8202c : c.c2, c.c3 == null ? 0x15171c : c.c3], c.motif); };
  /* une table et ses chaises, avec de quoi boire */
  const tablee = (S, x, z, c, nappe) => { const K = S.K; K.cyl(0.42, 0.03, x, 0.74, z, nappe || [0.95, 0.94, 0.9]); K.cyl(0.035, 0.72, x, 0.37, z, Plateau.C.INOX); K.cyl(0.24, 0.03, x, 0.02, z, Plateau.C.INOX); for (const [a, b] of [[-0.7, 0.1], [0.7, -0.1]]) Plateau.O.chaise(S, x + a, z + b, a < 0 ? Math.PI / 2 : -Math.PI / 2, c); K.cyl(0.03, 0.11, x - 0.12, 0.81, z + 0.08, [0.85, 0.9, 0.95]); K.cyl(0.03, 0.11, x + 0.14, 0.81, z - 0.06, [0.95, 0.75, 0.3]); };
  /* un arbuste taillé dans un pot */
  const buis = (S, x, z) => { const K = S.K; K.cyl(0.2, 0.42, x, 0.21, z, [0.9, 0.9, 0.88], 0, 0, 0.26); K.ball(0.34, x, 0.72, z, [0.16, 0.3, 0.13]); K.ball(0.24, x + 0.06, 1.0, z, [0.2, 0.36, 0.15]); };
  /* la grande roue, au loin : des ampoules qui tournent */
  const roue = (S, x, y, z, r, cols) => {
    const L = [], halo = Plateau.O.halo; for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.16, 0.24, Math.hypot(y, r * 0.5), 6); g.rotateZ(s * Math.atan2(r * 0.5, y)); S.K.put(g, x + s * r * 0.25, y / 2, z, [0.3, 0.32, 0.4]); }
    for (let i = 0; i < 26; i++) { L.push([halo(S, x, y, z, r * 0.26, cols[i % cols.length], 0.95), i / 26 * Math.PI * 2, r]); if (i % 2 === 0) for (const f of [0.35, 0.68]) L.push([halo(S, x, y, z, r * 0.1, 0xffe2b0, 0.7), i / 26 * Math.PI * 2, r * f]); } halo(S, x, y, z, r * 0.4, 0xffffff, 0.8);
    const put = (t) => { for (const [h, a, q] of L) h.position.set(x + Math.cos(a + t * 0.12) * q, y + Math.sin(a + t * 0.12) * q, z); }; put(0); S.vie.push(put);
  };
  return { neon, casque, mien, tablee, buis, roue };
})();

/* ---------- 1. LE CIRCUIT : GT, endurance, hypercars, tourisme, poids lourds (les monoplaces d'ovale ont déjà le grand ovale, 06o) ---------- */
{
  const { O, rgb, C } = Plateau, { HP, T_, kind, gens, lieu, roues, auvent, ecran, courbes, classement, garages, remorque, HEURE } = LieuxSports, { neon, casque, mien, tablee, buis, roue } = LieuxFamilles;
  const COLS = [0x14213d, 0xe8a21c, 0xe9ebee, 0x1f4d3a, 0x0b6e8a, 0xc8202c, 0x5a1f2b], NOMS = ['KERVRAN GT', 'BRANDT SPORT', 'CASTELLAN', 'ARBELOT', 'VAUCLAIR', 'VOLTA CORSE', 'STELLAIRE'];
  /* la voie des stands, avec ses garages ouverts ; o : cat, ciel, sol, nuit, mur, balcon, moi */
  function voie(S, o) {
    S.ciel(o.ciel); S.sol('herbe', 300, 300, 0, 0, -0.02); S.sol(o.sol || 'asphalte', 120, 30, 0, 4, 0, o.sol === 'mouille' ? { r: 0.3, m: 0.1 } : null); const K = S.K;
    garages(S, { cat: o.cat, n: 3, mur: o.mur || 0xe9e6de, cols: COLS, noms: NOMS, nuit: o.nuit, balcon: o.balcon, moi: o.moi == null ? 9 : o.moi, tube: o.nuit ? [1, 0.95, 0.85] : null });
    for (const [x, c, i] of [[-6.2, o.nuit ? 0xffeccc : 0xffffff, 5], [0.2, 0xffffff, o.nuit ? 6 : 4], [6.6, o.nuit ? 0xffeccc : 0xffffff, 4]]) S.point(x, 2.7, -7, c, i, 8);
    K.box(0.7, 1.1, 40, 26, 0.55, 2, C.BLANC); O.tribune(S, 44, -4, 30, 12, -HP * 0.82, { toit: 1, siege: 0x1f4d8a, plein: 0.85 }); O.tribune(S, -44, 2, 30, 12, HP * 0.82, { toit: 1, siege: 0x8a8f98, plein: 0.85 }); S.lisiere(170, 15, 0x4c6a3a, { seed: 71, voile: o.nuit ? 0.1 : 0.34 });
    if (o.nuit) { S.lampe(-7, 7.6, 3, 0, 0.8, 0, 0xfff0d8, 48, 0.62, true); S.lampe(7, 7.4, 4.6, 0, 1, -0.4, 0xffe2b8, 32, 0.6); for (const x of [-22, 13.5, 24]) O.projecteur(S, x, -3.4, 9.5, x * 0.4, 0, 6); }
  }
  /* GT : les hospitalités, tapis et parasols, les clients et leurs invités ; ta voiture sortie devant le garage */
  lieu('hospi', 'gt', (S) => {
    voie(S, { cat: 'gt', balcon: 1.2, ciel: { haut: 0x3f80cc, bas: 0xf4ead6, soleil: [-5, 5, 6], sc: 0xfff0d4, si: 0.92, hi: 0.38, face: 0.13, nuages: 0.4, sol: 0x9a968c, brume: [0xe2e2dc, 60, 340] } }); const K = S.K;
    S.sol('moquette', 9.5, 3.6, 8.6, -2.6, 0.014); for (const x of [4.0, 13.2]) for (const z of [-4.2, -1.0]) buis(S, x, z); for (const [x, z, c] of [[6.1, -2.7, 0xf2f2ee], [10.6, -2.3, 0x1f3a5c]]) { O.parasol(S, x, z, c, 0xf2f2ee, 2.5); tablee(S, x, z, [0.93, 0.92, 0.88]); }
    for (let i = 0; i < 4; i++) { const x = 4.4 + i * 2.9; K.cyl(0.03, 0.95, x, 0.48, -0.7, [0.86, 0.68, 0.32]); K.cyl(0.14, 0.03, x, 0.02, -0.7, [0.86, 0.68, 0.32]); K.ball(0.05, x, 0.97, -0.7, [0.86, 0.68, 0.32]); if (i < 3) K.tube([[x, 0.88, -0.7], [x + 1.45, 0.62, -0.7], [x + 2.9, 0.88, -0.7]], 0.022, [0.45, 0.06, 0.1]); }
    S.voiture('gt', -4.9, -3.0, 0.95, { moi: 1 }); roues(S, -8.2, -2.6, 4, 0.34, 0.3); roues(S, -2.0, -4.6, 4, 0.34, 0.3); BoxDecor.P.chest(K, -8.8, -4.2, 0.4, [0.13, 0.14, 0.18], 1.2, 1); for (let i = 0; i < 4; i++) O.drapeau(S, -21 + i * 14, -1.8 - (i % 2) * 0.6, 6.6, [0x14213d, 0xe8a21c, 0x1f4d3a, 0xc8202c][i], 0xf2f2ee, 1.5);
    const c1 = 0x7a1f2b, c2 = 0xf0ece4; S.figurants = [gens('gt', 'equipe', 0, -6.6, -3.9, 0.9, { c1, c2 }), gens('gt', 'equipe', 1, -3.0, -4.6, -0.5, { c1, c2 }), gens('gt', 'autour', 0, 4.9, -3.4, 0.7), gens('gt', 'autour', 1, 7.4, -3.3, -0.9), gens('gt', 'autour', 2, 2.5, -3.6, -0.6), gens('hyper', 'autour', 0, 9.5, -3.2, 0.9), gens('retro', 'autour', 1, 11.8, -3.0, -1.0), gens('gt', 'pilote', 5, 3.4, -5.0, 0.2, { c1: 0x14213d, c2: 0xe8a21c })];
    S.cams.terrasse = { p: [0.6, 1.7, 3.6], l: [7.4, 1.4, -4.2], f: 46 }; S.cams.voiture = { p: [-1.4, 1.35, 0.4], l: [-4.9, 0.55, -3.0], f: 42 }; S.son = 'foule';
  });
  /* Endurance : les stands à trois heures du matin, la pluie fine, un lit de camp, la grande roue allumée derrière les toits */
  lieu('stands', 'endu', (S) => {
    voie(S, { cat: 'endu', nuit: 1, sol: 'mouille', mur: 0x6a6c74, balcon: 0.5, ciel: Object.assign({}, HEURE.nuit, { nuages: 0.6, bas: 0x20263e, face: 0.17, env: 0.75 }) }); const K = S.K; if (S.q) O.chute(S, 700, { pluie: 1 }); roue(S, 58, 17, -14, 12.5, [0xff5a7a, 0xffd23f, 0x5ac8ff, 0x7affa0]);
    /* le lit de camp : toile, pieds croisés, couverture, oreiller ; ton casque dessus */
    K.at(-3.1, 0, -2.5, 0.32); K.rbox(1.95, 0.05, 0.72, 0.02, 0, 0.44, 0, [0.28, 0.32, 0.2]); for (const s of [-1, 1]) { K.box(1.95, 0.035, 0.035, 0, 0.45, s * 0.35, C.INOX); for (const x of [-0.8, 0, 0.8]) { K.box(0.03, 0.5, 0.03, x, 0.22, s * 0.16, C.INOX, 0, 0, 0); } } K.rbox(0.42, 0.12, 0.56, 0.05, -0.72, 0.52, 0, [0.9, 0.9, 0.88]); K.rbox(0.8, 0.07, 0.7, 0.03, 0.5, 0.5, 0, [0.16, 0.3, 0.24]); K.rbox(0.78, 0.05, 0.66, 0.02, 0.5, 0.56, 0, [0.19, 0.35, 0.28]); K.at(0, 0, 0); mien(S, -2.95, 0.6, -2.42, 0.9);
    O.parasol(S, -3.4, -3.1, 0x1f4d3a, 0xe8e4d8, 2.6); K.rbox(0.44, 0.44, 0.44, 0.02, -1.75, 0.22, -3.0, [0.2, 0.2, 0.22]); K.cyl(0.04, 0.1, -1.8, 0.49, -2.95, [0.85, 0.84, 0.8]); K.cyl(0.03, 0.26, -1.64, 0.57, -3.05, [0.7, 0.72, 0.76]);
    roues(S, 3.0, -4.4, 2, 0.35, 0.33); roues(S, 3.75, -4.5, 2, 0.35, 0.33); roues(S, 4.6, -4.4, 4, 0.35, 0.33); BoxDecor.P.chest(K, -8.8, -3.8, 0.4, [0.12, 0.3, 0.22], 1.2, 1); const c1 = 0x1f4d3a, c2 = 0xe8e4d8;
    S.passage('proto', 3.6 + 8, { tous: 9, v: 24, cols: [0x5a1f2b, 0xe9ebee] }); S.figurants = [gens('endu', 'equipe', 0, 3.0, -4.35, 0.1, { c1, c2, g: 'dort', o: { h: 0.62 } }), gens('endu', 'equipe', 3, 3.75, -4.45, -0.3, { c1, c2, g: 'dort', o: { h: 0.62 } }), gens('endu', 'equipe', 2, -5.6, -4.0, 0.7, { c1, c2 }), gens('endu', 'equipe', 1, 6.4, -4.0, -0.8, { c1: 0x5a1f2b, c2: 0xd8dce2 }), gens('endu', 'autour', 2, 1.6, -5.0, -0.2), gens('hyper', 'equipe', 0, -7.4, -6.6, 1.0, { c1, c2 })];
    S.cams.lit = { p: [-1.0, 1.3, 0.1], l: [-3.05, 0.55, -2.5], f: 40 }; S.cams.roue = { p: [-2.7, 1.6, 4.4], l: [22, 6.6, -4], f: 46 }; S.son = 'ville';
  });
  /* Hypercars : un garage noir, les disques encore rouges, des ingénieurs par rangées */
  lieu('boxhyper', 'hyper', (S) => {
    S.interieur({ haut: 0xcfe0ff, sol: 0x24262e, hi: 0.2, contre: 0.24, face: 0.17, fond: 0x06070a, reflets: [[-3, 3.4, -3, 4, 0.3, 0xdfeaff, 20], [3, 3.4, -3, 4, 0.3, 0xdfeaff, 20], [0, 3.4, 1.4, 6, 0.3, 0xbfd4ff, 12], [-6, 2, 0, 0.3, 3, 0x7ab4ff, 8]] }); const K = S.K, KM = S.KM, NR = [0.075, 0.08, 0.1];
    S.sol('resine', 20, 15, 0, -1.4, 0, { r: 0.24 }).material.color.set(0x565b68); K.box(20, 3.9, 0.1, 0, 1.95, -7.7, NR); for (const s of [-1, 1]) K.box(0.1, 3.9, 15, s * 8.4, 1.95, -1.4, NR); K.box(20, 0.1, 15, 0, 3.9, -1.4, [0.05, 0.055, 0.07]);
    for (const x of [-5.4, -1.8, 1.8, 5.4]) { neon(S, 0.09, 7, x, 3.8, -3.6, 0, '#eaf2ff').rotation.set(HP, 0, 0); } for (const z of [-6.4, -0.6]) neon(S, 14, 0.07, 0, 3.8, z, 0, '#eaf2ff').rotation.set(HP, 0, 0); neon(S, 16.6, 0.05, 0, 3.1, -7.62, 0, '#5a8cff'); neon(S, 13, 0.05, -8.32, 3.1, -1.4, HP, '#5a8cff'); neon(S, 13, 0.05, 8.32, 3.1, -1.4, -HP, '#5a8cff');
    for (const [x, z, i] of [[-3.6, -3, 11], [3.2, -4, 11], [0.4, 1.6, 7]]) S.point(x, 3.3, z, 0xe6efff, i, 11); S.lampe(-3.4, 3.6, 2.6, 0, 1, 0, 0xf2f6ff, 20, 0.7, true);
    /* ta voiture sur ses chandelles, les disques qui rougeoient encore ; un disque chaud sur l'établi */
    const A = 1.22; S.voiture('hyper', -4.5, -4.0, A, { moi: 1, y: 0.1 }); for (const b of [1.42, -1.36]) { const X = -4.5 - 1.06 * Math.cos(A) + b * Math.sin(A), Z = -4.0 + 1.06 * Math.sin(A) + b * Math.cos(A); O.halo(S, X, 0.46, Z, 0.72, 0xff4a18, 0.9); O.halo(S, X, 0.46, Z, 0.34, 0xffb060, 0.8); if (b > 0) S.point(X, 0.5, Z + 0.25, 0xff5a28, 0.9, 2.4); }
    K.rbox(1.7, 0.9, 0.6, 0.03, -1.3, 0.45, -6.9, [0.16, 0.17, 0.2]); for (const [x, r] of [[-1.7, 0.19], [-1.0, 0.17]]) { KM.cyl(r, 0.035, x, 1.1, -6.9, [0.95, 0.3, 0.08], HP - 0.25, 0); K.cyl(r * 0.45, 0.05, x, 1.1, -6.88, C.NOIR, HP - 0.25, 0); O.halo(S, x, 1.1, -6.8, 0.7, 0xff4a18, 0.6); } BoxDecor.P.chest(K, -6.9, -6.7, 0, [0.12, 0.13, 0.17], 1.3, 1); BoxDecor.P.chest(K, -7.7, -3.0, HP, [0.28, 0.16, 0.5], 1.2, 1); for (let i = 0; i < 3; i++) roues(S, -7.7, -1.4 + i * 0.85, 4, 0.36, 0.33);
    /* les ingénieurs : deux rangées d'écrans, le mur des courbes, les plaques des grandes victoires */
    for (const [z, n] of [[-3.9, 4], [-5.9, 4]]) { O.table(S, 4.9, z, 0, 5.0, 0.7, [0.14, 0.15, 0.18]); for (let i = 0; i < n; i++) { ecran(S, 0.84, 0.48, 3.1 + i * 1.2, 1.12, z + 0.05, 0, courbes(2 + (i % 3))); K.rbox(0.3, 0.02, 0.14, 0.005, 3.1 + i * 1.2, 0.76, z + 0.26, [0.05, 0.05, 0.06]); } }
    ecran(S, 3.4, 1.7, 4.8, 2.35, -7.6, 0, classement(['HALDEN', 'ALEX', 'KERVRAN', 'VOLTA', 'ARBELOT', 'BRANDT', 'VAUCLAIR', 'NOVAK'])); ecran(S, 2.4, 1.4, 1.2, 2.35, -7.6, 0, courbes(4)); S.panneau(3.6, 0.6, -4.6, 2.75, -7.6, 0, T_('PROGRAMME HYPERCAR'), { fond: '#14161d', encre: '#e8ecf4', px: 120, lum: 1 }); for (let i = 0; i < 4; i++) S.panneau(0.62, 0.44, -5.9 + i * 0.86, 2.0, -7.6, 0, (x, w, h) => { x.fillStyle = '#c9a24a'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1408'; x.textAlign = 'center'; x.font = '900 ' + h * 0.3 + 'px sans-serif'; x.fillText(T_('LES PEUPLIERS'), w / 2, h * 0.42, w * 0.9); x.fillText(2018 + i * 2, w / 2, h * 0.82); }, { px: 220 });
    for (const [z, t] of [[-4.4, 3], [-1.2, 4]]) ecran(S, 2.2, 1.2, 8.3, 1.95, z, -HP, courbes(t)); K.rbox(0.62, 1.7, 0.6, 0.04, 7.9, 0.85, 0.9, [0.1, 0.11, 0.14]); neon(S, 0.05, 1.3, 7.57, 0.9, 0.7, -HP, '#39d98a');
    const c1 = 0x20222c, c2 = 0x7b4dd6; S.figurants = [gens('hyper', 'equipe', 0, 3.2, -4.6, -0.1, { c1, c2 }), gens('hyper', 'equipe', 1, 4.5, -4.7, 0.2, { c1, c2 }), gens('hyper', 'equipe', 0, 5.8, -4.6, 0, { c1: 0x20222d, c2 }), gens('hyper', 'equipe', 1, 3.6, -6.7, 0.2, { c1: 0x21222c, c2 }), gens('hyper', 'equipe', 0, 5.4, -6.7, -0.2, { c1: 0x22222c, c2 }), gens('hyper', 'equipe', 2, -1.5, -5.4, -0.9, { c1, c2 }), gens('hyper', 'equipe', 2, -6.0, -2.6, 1.3, { c1: 0x20232c, c2 }), gens('hyper', 'autour', 0, 1.7, -3.2, -0.7)];
    S.cams.disques = { p: [-2.4, 1.05, -0.2], l: [-4.3, 0.5, -3.6], f: 44 }; S.cams.ecrans = { p: [0.2, 1.7, 2.6], l: [4.4, 1.6, -6.4], f: 46 }; S.son = 'atelier';
  });
  /* Tourisme : le paddock des tentes serrées, le public accoudé à deux mètres, les rivaux qui se taquinent, les remparts au fond */
  lieu('paddocktour', 'tour', (S) => {
    S.ciel({ haut: 0x4a88c4, bas: 0xf0e8da, soleil: [-5, 5, 6], sc: 0xfff0d8, si: 0.88, hi: 0.38, face: 0.13, nuages: 0.6, sol: 0x8a8880, brume: [0xdcdfe0, 50, 300] }); S.sol('herbe', 300, 300, 0, 0, -0.02); S.sol('asphalte', 90, 20, 0, -2.4, 0); const K = S.K, V = [0x14b8c4, 0xe8a21c, 0xd8403a, 0x2f7a4a, 0x5a4aa0];
    O.piste(S, -15.4, 9); S.passage('tour', -15.4, { tous: 5, v: 28, cols: [V[1], V[2], V[4], 0xe9ebee], ecart: 0.22 }); S.relief(240, 30, 0x7a9470, { seed: 33, voile: 0.55 }); S.lisiere(150, 13, 0x55773f, { seed: 24 });
    /* les remparts de la vieille ville : murs crénelés et tours rondes */
    for (let i = 0; i < 5; i++) { const x = -44 + i * 22, p = [0.72, 0.66, 0.54]; K.box(22, 8, 1.4, x + 11, 4, -38, p); for (let j = 0; j < 9; j++) K.box(1.3, 1.1, 1.4, x + 1.4 + j * 2.4, 8.5, -38, p); K.cyl(3.2, 11, x, 5.5, -37.4, p.map((v) => v * 0.96)); for (let j = 0; j < 9; j++) K.box(1.0, 1.1, 0.7, x + Math.cos(j * 0.7) * 3, 11.5, -37.4 + Math.sin(j * 0.7) * 3, p); } O.tribune(S, 20, -24, 26, 7, 0, { siege: 0x2f5d9b, plein: 0.9 });
    /* chacun sa tente, portière contre portière */
    for (let i = 0; i < 5; i++) { const x = -10.4 + i * 5.2, me = i === 1; O.tente(S, x, -5.2, 0, me ? 0x7a1f2b : V[(i + 1) % 5], 4.4, 4.6); S.voiture('tour', x + (me ? 0.2 : 0), -5.0, i & 1 ? 0.35 : -0.3, me ? { moi: 1 } : { col: V[(i + 1) % 5], acc: 0xf0f2f5, num: 12 + i * 9 }); roues(S, x + 1.9, -3.4, 4, 0.31, 0.24); BoxDecor.P.chest(K, x - 1.8, -6.9, 0, rgb(V[(i + 1) % 5]).map((v) => v * 0.7 + 0.05), 1.0); }
    O.fourgon(S, -15.5, -2.8, 1.2, 0xe8e4d8, { texte: 'PÉRALTA', encre: '#d8403a' }); O.camion(S, 19.5, -6.5, -0.5, 0x14b8c4, 'VAUCLAIR'); O.barriere(S, 3.0, -1.9, 13.5, -1.3); O.fanions(S, [-13, 3.5, -2.7], [3, 3.4, -2.7], 26); O.fanions(S, [3, 3.4, -2.7], [16, 3.5, -2.4], 22); K.cyl(0.05, 3.5, 3, 1.75, -2.7, C.INOX); K.rbox(1.3, 0.5, 0.42, 0.03, -2.6, 0.25, -2.3, [0.2, 0.22, 0.26]);
    /* le lest : des plaques de plomb pour celui qui gagne */
    for (let i = 0; i < 4; i++) K.rbox(0.46, 0.07, 0.3, 0.01, -2.9 + (i % 2) * 0.02, 0.54 + i * 0.075, -2.3, [0.42, 0.44, 0.5]); S.panneau(0.44, 0.2, -2.35, 0.64, -2.12, 0.2, T_('LEST : 40 KG'), { fond: '#f2c230', encre: '#1b2130', px: 380 });
    const c1 = 0x7a1f2b, c2 = 0xf0ece4; S.figurants = [gens('tour', 'equipe', 0, -3.4, -3.8, 0.3, { c1, c2 }), gens('tour', 'equipe', 1, -7.6, -3.3, 1.0, { c1, c2 }), gens('tour', 'autour', 1, 3.9, -2.7, -0.4), gens('tour', 'autour', 2, 4.7, -2.7, -0.6), gens('tour', 'autour', 1, 6.6, -2.4, -0.8), gens('tour', 'pilote', 3, 1.9, -3.2, 0.2, { c1: V[1], c2: 0x15171c }), gens('tour', 'pilote', 6, 2.7, -3.5, -0.9, { c1: V[4], c2: 0xf0f2f5, g: 'hausse' }), gens('stock', 'autour', 3, 7.6, -2.3, -0.9)];
    S.cams.tentes = { p: [2.4, 1.75, 4.4], l: [-3.6, 1.3, -6], f: 48 }; S.cams.lest = { p: [-1.5, 1.2, 0.1], l: [-2.7, 0.55, -2.4], f: 38 }; S.son = 'foule';
  });
  /* Poids lourds : le parc des routiers au coucher du soleil, grill, guirlandes, chromes ; ton vieux camion prêté */
  lieu('routiers', 'heavy', (S) => {
    S.ciel(Object.assign({}, HEURE.soir, { haut: 0x3a5488, bas: 0xffbc80 })); S.sol('herbe', 300, 300, 0, 0, -0.02); S.sol('asphalte', 90, 22, 0, -2.4, 0); const K = S.K; S.relief(240, 34, 0x6a7a68, { seed: 9, voile: 0.5 }); S.lisiere(150, 14, 0x4c6236, { seed: 44, voile: 0.4 });
    O.camion(S, -11, -13.4, 0.04, 0x8a2b1f, 'BASTIDE TRANSPORTS'); O.camion(S, 6.5, -13.0, -0.04, 0x2a4a3a, 'MÉREL TRANSPORTS'); O.camion(S, 24, -9.5, -0.5, 0xe8a21c, 'FRET DU SUD'); O.camion(S, -29, -8, 0.6, 0x1f3a5c, 'ROUTE 9'); for (const x of [-18.5, -4, 14]) O.projecteur(S, x, -10.6, 9, x * 0.3, -2, 5);
    S.voiture('heavy', -5.4, -4.6, 0.8, { moi: 1 }); S.voiture('heavy', 7.2, -6.4, -0.75, { col: 0xe07a1f, acc: 0x15171c, num: 8 }); S.voiture('heavy', 14, -3.4, -1.1, { col: 0x1f4d8a, acc: 0xf0f2f5, num: 40 });
    /* le grill : un demi-tonneau, ses braises, sa fumée ; la table et ses bancs sous les ampoules */
    K.at(4.0, 0, -3.2, -0.2); for (const x of [-0.5, 0.5]) for (const z of [-0.2, 0.2]) K.cyl(0.025, 0.8, x, 0.4, z, C.NOIR); K.cyl(0.32, 1.3, 0, 0.82, 0, [0.16, 0.15, 0.15], 0, HP); K.box(1.24, 0.03, 0.56, 0, 1.0, 0, [0.95, 0.35, 0.1]); for (let i = 0; i < 6; i++) K.cyl(0.03, 0.2, -0.45 + i * 0.18, 1.04, 0.04, [0.5, 0.2, 0.12], HP, 0); K.at(0, 0, 0); S.point(4.0, 1.3, -3.0, 0xff8a3a, 2.4, 4); O.fumee(S, 4.0, 1.2, -3.2, { h: 4, a: 0.2 }); O.table(S, 8.6, -2.2, 0.1, 2.2, 0.8); for (const z of [-2.9, -1.5]) K.box(2.2, 0.05, 0.28, 8.6, 0.45, z, C.BOIS); for (let i = 0; i < 5; i++) K.cyl(0.04, 0.14, 7.9 + i * 0.35, 0.82, -2.1 - (i % 2) * 0.2, [[0.8, 0.2, 0.15], [0.9, 0.75, 0.2], [0.3, 0.45, 0.2]][i % 3]);
    for (const [x, z] of [[2.2, -5.2], [11.4, -4.6], [-9.6, -6.6]]) K.cyl(0.05, 3.8, x, 1.9, z, C.BOIS); const am = (a, b, n) => { for (let i = 0; i <= n; i++) { const u = i / n, y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 0.55; K.ball(0.05, a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u, [1, 0.86, 0.55]); if (i % 2 === 0) O.halo(S, a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u, 0.5, 0xffc870, 0.55); } }; am([2.2, 3.7, -5.2], [11.4, 3.7, -4.6], 16); am([2.2, 3.7, -5.2], [-9.6, 3.7, -6.6], 18);
    S.lampe(-6, 6.5, 4, 0, 0.9, 0, 0xffe2b8, 15, 0.62, true); S.lampe(6, 6, 4, 0, 1, -0.4, 0xffc890, 9, 0.6); roues(S, -8.6, -2.6, 3, 0.5, 0.34); roues(S, -1.6, -5.6, 2, 0.5, 0.34); BoxDecor.P.chest(K, -8.9, -4.2, 0.6, [0.6, 0.2, 0.08], 1.2);
    const c1 = 0x9a3a2a, c2 = 0xe8dcc0; S.figurants = [gens('heavy', 'equipe', 0, -2.4, -4.4, -0.5, { c1, c2 }), gens('heavy', 'equipe', 1, -7.2, -2.7, 1.2, { c1, c2 }), gens('heavy', 'autour', 0, 4.4, -4.0, 0.1, { g: 'parle' }), gens('heavy', 'autour', 1, 2.7, -4.0, 0.5), gens('heavy', 'autour', 2, 5.6, -2.4, -0.9), gens('heavy', 'autour', 3, 6.4, -2.9, -0.5), gens('heavy', 'pilote', 4, 9.4, -3.7, -0.4, { c1: 0xe07a1f, c2: 0x15171c })];
    S.cams.grill = { p: [0.8, 1.6, 2.6], l: [4.6, 1.5, -5], f: 46 }; S.cams.voiture = { p: [-0.6, 1.5, 1.6], l: [-5.4, 1.3, -4.6], f: 46 }; S.son = 'foule';
  });
}
Object.assign(I18N.en, { 'PROGRAMME HYPERCAR': 'HYPERCAR PROGRAMME', 'LES PEUPLIERS': 'PEUPLIERS', 'LEST : 40 KG': 'BALLAST: 40 KG' });
