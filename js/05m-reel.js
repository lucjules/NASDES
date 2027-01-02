'use strict';
/* =====================================================================
   05m. FICHES DE RÉALITÉ (plan 2027, lot 2) : ce que vaut la vraie catégorie. Les deux conduites en partent (le joueur et toutes les IA :
   la course reste équitable) : Réaliste en entier, Facile aux deux tiers pour l'adhérence, les freins et les reprises (Phys.fiche).
   - Une fiche par discipline : vitesse de pointe, temps de 0 à une vitesse, distance de freinage, adhérence en virage
     (sans dévers, à 100 km/h, sur la surface habituelle de la série), masse en ordre de marche avec pilote, puissance, taille.
   - Sources : règlements techniques publics des séries (masse, dimensions), données de constructeurs et relevés publiés
     (puissance, vitesse, accélération, freinage) ; ce sont des ordres de grandeur arrondis, pas des valeurs officielles.
     Aucune série réelle n'est nommée dans le jeu : la fiche dit seulement à quoi la catégorie ressemble.
   - Le mode Kart fun garde ses propres chiffres (kf, 05g-cats2.js).
   - Le dévers des virages relevés porte la voiture (adhérence + inclinaison), comme en vrai : sans lui,
     les ovales seraient bien trop lents avec une adhérence réelle.
   Le banc `tools/harness/real-bench.js` mesure le jeu et compare à ces fiches (écart toléré : 5 % depuis la refonte R14 ; 10 % avant).
   Refonte R14 : fiches revérifiées sur des sources publiques (docs/refonte/R14/sources.md) ; corrigées : midget (masse, longueur, largeur),
   sprint car (largeur), legends (longueur), supermodified (masse).
   ===================================================================== */
const REAL = {
  /* v : vitesse de pointe (km/h) · acc : [vitesse (km/h), temps (s)] depuis l'arrêt · brk : [vitesse (km/h), distance d'arrêt (m)]
     g : adhérence latérale (g) à 100 km/h (ou à la vitesse de brk si plus basse) · m : masse avec pilote (kg) · ch : puissance
     L, l : longueur et largeur (m) · surf : surface de référence (asphalte ou terre) · ref : ce à quoi la fiche correspond */
  stock: { v: 305, acc: [100, 3.4], brk: [100, 30], g: 1.45, m: 1590, ch: 670, L: 4.93, l: 1.97, surf: 'asphalt', ref: 'stock-car de la série reine américaine, génération 2022' },
  truck: { v: 290, acc: [100, 3.8], brk: [100, 33], g: 1.35, m: 1650, ch: 650, L: 5.3, l: 2.03, surf: 'asphalt', ref: 'pick-up de course de la série américaine des camions' },
  dirt: { v: 210, acc: [100, 3.3], brk: [100, 46], g: 1.0, m: 1130, ch: 800, L: 4.3, l: 2.2, surf: 'dirt', ref: 'modified « big block » sur terre battue' },
  retro: { v: 300, acc: [100, 4.2], brk: [100, 45], g: 1.0, m: 1750, ch: 600, L: 5.4, l: 2.0, surf: 'asphalt', ref: 'stock-car des années 1970 (pneus diagonaux, freins de série renforcés)' },
  hyper: { v: 340, acc: [100, 2.8], brk: [100, 26], g: 1.9, m: 1110, ch: 680, L: 5.0, l: 2.0, surf: 'asphalt', ref: 'hypercar d\'endurance hybride, catégorie reine' },
  late: { v: 230, acc: [100, 3.5], brk: [100, 31], g: 1.35, m: 1340, ch: 600, L: 4.8, l: 1.9, surf: 'asphalt', ref: 'super late model sur asphalte' },
  sprint: { v: 260, acc: [100, 2.4], brk: [100, 48], g: 1.2, m: 650, ch: 900, L: 4.3, l: 1.96, surf: 'dirt', ref: 'sprint car 410 à aileron, sur terre battue (pas de freins avant)' },
  indy: { v: 370, acc: [100, 3.0], brk: [100, 23], g: 2.0, m: 800, ch: 700, L: 5.2, l: 1.97, surf: 'asphalt', ref: 'monoplace de la série américaine (ovales et routiers)' },
  gt: { v: 290, acc: [100, 3.3], brk: [100, 28], g: 1.6, m: 1350, ch: 550, L: 4.6, l: 2.04, surf: 'asphalt', ref: 'GT de course (catégorie GT3)' },
  gp: { v: 345, acc: [100, 2.6], brk: [100, 20], g: 2.2, m: 850, ch: 1000, L: 5.6, l: 2.0, surf: 'asphalt', ref: 'monoplace de Grand Prix (règlement 2022)' },
  proto: { v: 330, acc: [100, 3.0], brk: [100, 24], g: 1.9, m: 1010, ch: 600, L: 4.75, l: 1.9, surf: 'asphalt', ref: 'prototype d\'endurance de 2e catégorie (LMP2)' },
  kart: { v: 135, acc: [100, 3.4], brk: [100, 28], g: 2.1, m: 175, ch: 48, L: 1.82, l: 1.4, surf: 'asphalt', ref: 'kart 125 cm³ à boîte (catégorie KZ), pilote compris' },
  rx: { v: 220, acc: [100, 2.1], brk: [100, 31], g: 1.3, m: 1300, ch: 600, L: 4.2, l: 1.9, surf: 'asphalt', ref: 'voiture de rallycross 4 roues motrices (supercar)' },
  fe: { v: 320, acc: [100, 2.8], brk: [100, 26], g: 1.7, m: 854, ch: 470, L: 5.0, l: 1.7, surf: 'asphalt', ref: 'monoplace électrique (3e génération, pneus toutes saisons)' },
  midget: { v: 190, acc: [100, 2.8], brk: [100, 45], g: 1.1, m: 470, ch: 350, L: 3.05, l: 1.65, surf: 'dirt', ref: 'midget sur terre battue' },
  legends: { v: 200, acc: [100, 5.0], brk: [100, 38], g: 1.1, m: 590, ch: 125, L: 3.2, l: 1.55, surf: 'asphalt', ref: 'Legends car (moteur de moto 1 250 cm³, carrosserie des années 1930 à 5/8)' },
  smod: { v: 270, acc: [100, 2.4], brk: [100, 28], g: 1.6, m: 840, ch: 850, L: 4.0, l: 2.1, surf: 'asphalt', ref: 'supermodified à moteur décalé et grand aileron' },
  drift: { v: 250, acc: [100, 3.0], brk: [100, 32], g: 1.2, m: 1350, ch: 900, L: 4.5, l: 1.95, surf: 'asphalt', ref: 'voiture de drift de compétition (propulsion, pneus de route)' },
  tour: { v: 250, acc: [100, 4.9], brk: [100, 33], g: 1.4, m: 1265, ch: 350, L: 4.65, l: 1.95, surf: 'asphalt', ref: 'voiture de tourisme de course (traction, 2 litres turbo, slicks)' },
  heavy: { v: 160, acc: [100, 5.5], brk: [100, 46], g: 1.0, m: 5300, ch: 1200, L: 5.7, l: 2.5, surf: 'asphalt', ref: 'tracteur de course (six cylindres diesel de 13 litres, bridé à 160 km/h, freins refroidis à l\'eau)' },
  derby: { v: 140, acc: [100, 8.5], brk: [100, 55], g: 0.75, m: 2000, ch: 200, L: 5.5, l: 2.0, surf: 'asphalt', ref: 'grosse berline américaine des années 1970 préparée pour le derby' },
  mower: { v: 80, acc: [50, 4], brk: [50, 15], g: 0.6, m: 230, ch: 20, L: 2.05, l: 1.25, surf: 'dirt', ref: 'tondeuse de course (classe ouverte), pilote compris' },
  monster: { v: 110, acc: [80, 4.5], brk: [80, 40], g: 0.7, m: 5400, ch: 1500, L: 5.2, l: 3.7, surf: 'dirt', ref: 'camion monstre (pneus de 1,7 m, suspension à 76 cm de course)' }
};

const Real = (() => {
  const G9 = 9.81, cache = {};
  const discOf = (id) => Epoques.disc((typeof DISC !== 'undefined' && DISC[id]) || DISCIPLINES.find((d) => d.id === id)), sheetOf = (id, d) => (d && d.era ? Epoques.get(id, d.era).sheet : REAL[id]);          // fiche de l'époque en cours (05y-epoques.js)
  /* surface de référence de la fiche : adhérence de la piste (terre : celle du premier circuit de terre de la discipline) */
  function surfK(d, R) {
    if (R.surf !== 'dirt') return { lat: 1, brk: 1, dirtK: 1 };
    const tid = d.surfTrack || (d.tracks || []).find((t) => TRACKS[t] && TRACKS[t].surface === 'dirt'), gk = tid ? TRACKS[tid].gripK || 0.66 : 0.66;
    return { lat: gk * (d.k.dirt || 1), brk: 0.8, dirtK: d.k.dirt || 1 };          // freinage sur la terre : ×0,8 dans carPerf
  }
  /* temps pour atteindre v1 depuis l'arrêt avec la loi du jeu : dv/dt = A·(1 − (v/vMax)^e) (stepCar, boîte automatique, plein gaz) */
  function tAcc(A, vMax, v1) { if (v1 >= vMax * 0.995) return Infinity; let v = 0, t = 0; const h = 0.004, e = CFG.phys.accelExp; while (v < v1 && t < 60) { v += A * (1 - Math.pow(Math.min(v / vMax, 1.3), e)) * h; t += h; } return t; }
  /* distance d'arrêt depuis v1 : décélération B·aero(v)·surface (carPerf : le freinage suit l'adhérence des pneus, appui compris) */
  function dBrk(B, a, v1) { let v = v1, x = 0; const h = 0.002; while (v > 0.05) { const d = B * aeroF(a, v); v -= d * h; x += v * h; } return x; }
  /* facteurs à appliquer aux caractéristiques « jeu » d'une discipline pour qu'elle ait celles de sa fiche */
  function factors(id, w) {          // w : part de la fiche (1 : toute la fiche)
    w = w == null ? Phys.fiche : w; const sim = w === 1;
    const d = discOf(id), R = sheetOf(id, d), key = (d && d.era ? d.era : id) + ':' + w; if (cache[key]) return cache[key]; if (!R || !d) return null;
    const B = CFG.carBase, k = d.k, a = Epoques.aero(id), S = surfK(d, R);
    const vT = R.v / 3.6, v1 = R.acc[0] / 3.6, vb = R.brk[0] / 3.6, vg = Math.min(100, R.brk[0]) / 3.6;
    let lo = 0.5, hi = 40; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (tAcc(m, vT, v1) > R.acc[1]) lo = m; else hi = m; }
    const A = (lo + hi) / 2;
    const brake = dBrk(1, a, vb) / R.brk[1];          // la distance d'arrêt est inversement proportionnelle à B : B = dBrk(1) / distance visée
    /* refonte R14 : en Réaliste, le carburant alourdit la voiture (carPerf, 05-car.js : accélération × (1 − 0,9 fm), freinage × (1 − 0,6 fm),
       adhérence × (1 − 0,35 fm), pointe × (1 − 0,08 fm)). La fiche vaut à mi-course, réservoir à moitié plein : sans cette correction,
       la voiture était 4 % trop lente en accélération et freinait 3 % trop long, dans toutes les disciplines */
    const fm0 = !sim ? 0 : 0.5 * FUEL.tank * FUEL.kg / 1500;
    const part = (x) => Math.max(x, Math.pow(x, w));          // jamais moins bien que la vraie voiture (kart : il accroche plus en vrai que dans l'ancien jeu)
    const F = {
      v: vT / (B.vMax * k.vMax) / (1 - 0.08 * fm0),
      a: Math.pow(A / (B.accel * k.accel), w) / (1 - 0.9 * fm0),
      b: part(brake / (B.brake * k.brake * S.brk)) / (1 - 0.6 * fm0),
      g: part(R.g * G9 / (B.grip * k.grip * S.lat * aeroF(a, vg))) / (1 - 0.35 * fm0),
      m: R.m, base: Math.max(d.minM ? d.minM : (typeof VEH_DIM !== 'undefined' && VEH_DIM[d.body] ? VEH_DIM[d.body][2] : 700), CFG.car.mass + (k.mass || 0))
    };
    return (cache[key] = F);
  }
  /* dévers : avec un frottement μ et une pente β, la voiture tient à μ' = (μ + tan β) / (1 − μ tan β) ; on renvoie μ'/μ */
  function bankK(grip, bank) {
    if (!(bank > 0.002)) return 1;
    const mu = Math.max(0.2, grip / G9), tb = Math.tan(Math.min(bank, 0.6)), den = Math.max(0.25, 1 - mu * tb);
    return Math.min(2.2, (mu + tb) / den / mu);
  }
  const bankAt = (grip, s) => (Track.bankAtS ? bankK(grip, Track.bankAtS(s)) : 1);
  /* applique la fiche à une voiture (après applyDiscipline) : ses écarts propres (talent, améliorations, classe) sont gardés */
  function apply(car, d, sign) {
    const F = factors(d.id); if (!F) return;
    const P = car.P, e = sign || 1, p = (x) => Math.pow(x, e);
    P.vMax *= p(F.v); P.accel *= p(F.a); P.brake *= p(F.b); P.grip *= p(F.g);
    if (e > 0) { car.mass = Math.max(60, F.m + ((car.mass || F.base) - F.base)); car.realOf = d.id; }
    else { car.mass = Math.max(car.minMass || 60, F.base + ((car.mass || F.m) - F.m)); car.realOf = null; }
    car.inertia = carInertia(car);
  }
  /* mesure « jeu » d'une discipline, de façon analytique (le banc mesure, lui, la vraie voiture en course) */
  function gameSheet(id, real) {
    const d = discOf(id), R = sheetOf(id, d); if (!R || !d) return null;
    const B = CFG.carBase, k = d.k, a = Epoques.aero(id), S = surfK(d, R), F = real ? factors(id, 1) : { v: 1, a: 1, b: 1, g: 1, m: null };
    const fm = real ? 0.5 * FUEL.tank * FUEL.kg / 1500 : 0;          // R14 : à mi-course, réservoir à moitié plein (voir factors)
    const vMax = B.vMax * k.vMax * F.v * (1 - 0.08 * fm), A = B.accel * k.accel * F.a * (1 - 0.9 * fm), Br = B.brake * k.brake * S.brk * F.b * (1 - 0.6 * fm), vg = Math.min(100, R.brk[0]) / 3.6;
    return { v: vMax * 3.6, acc: tAcc(A, vMax, R.acc[0] / 3.6), brk: dBrk(Br, a, R.brk[0] / 3.6), g: B.grip * k.grip * S.lat * aeroF(a, vg) * F.g * (1 - 0.35 * fm) / G9, m: real ? F.m : Math.max(VEH_DIM[d.body] ? VEH_DIM[d.body][2] : 700, CFG.car.mass + (k.mass || 0)) };
  }
  const on = () => !(typeof KartFun !== 'undefined' && KartFun.active());          // le Kart fun garde ses propres chiffres
  return { on, factors, apply, bankK, bankAt, gameSheet, surfK };
})();

/* ---------- branchements ---------- */
{
  /* caractéristiques de la vraie catégorie, appliquées à chaque voiture quand sa discipline est posée */
  const ad = applyDiscipline;
  applyDiscipline = function (car, d) { ad(car, d); if (Real.on()) Real.apply(car, d || DISCIPLINES[0]); };
  /* plateau multi-classes : reDiscipline (15n-race.js) retire la fiche de la classe d'origine et pose celle de la nouvelle */
  /* dévers : dans les virages relevés, la voiture tient plus fort (carPerf est lu par la physique, l'IA et les aides) */
  const cp = carPerf;
  carPerf = function (car, out) {
    out = cp(car, out); out.bankK = 1;
    if (Phys.bank && !car.fun && car.pj && car.pj.bank > 0.002) { out.bankK = Real.bankK(out.grip, car.pj.bank); out.grip *= out.bankK; }
    return out;
  };
}
