'use strict';
/* =====================================================================
   8. IA DES ADVERSAIRES
   Chaque pilote : une ligne (écart latéral visé) suivie en « pure pursuit », une vitesse cible calculée
   d'après la courbure à venir et l'adhérence de SA voiture, un contrôle de distance derrière la voiture
   qui précède, et des décisions de dépassement / blocage. Aucune triche : mêmes commandes que le joueur.
   ===================================================================== */
const LIVERIES = [   // [carrosserie, accent, numéro, nom] — pilotes fictifs
  [0xd62828, 0xffffff, 3, 'Dalton'], [0x1d4ed8, 0xffd23f, 5, 'Reyes'], [0x0f9d58, 0xffffff, 7, 'Voss'], [0xf97316, 0x111827, 8, 'Keller'],
  [0x7c3aed, 0xfde047, 9, 'Moreau'], [0xe11d48, 0x111827, 11, 'Tanaka'], [0xffffff, 0xd62828, 12, 'Brandt'], [0x111827, 0xf97316, 14, 'Okafor'],
  [0x06b6d4, 0xffffff, 17, 'Lindqvist'], [0x84cc16, 0x111827, 18, 'Rossi'], [0xec4899, 0xffffff, 19, 'Navarro'], [0x2563eb, 0xffffff, 20, 'Kowalski'],
  [0x16a34a, 0xfde047, 21, 'Sutter'], [0xdc2626, 0xfde047, 22, 'Marchetti'], [0x9333ea, 0xffffff, 23, 'Hollis'], [0xf59e0b, 0x1e293b, 38, 'Durand'],
  [0x0ea5e9, 0xf97316, 42, 'Petrov'], [0xb91c1c, 0xffffff, 43, 'Quinn'], [0x14b8a6, 0x111827, 48, 'Ibarra'], [0x64748b, 0xfde047, 77, 'Fontaine'],
  [0x1e3a8a, 0xef4444, 88, 'Whitaker'],
  [0xa16207, 0xffffff, 1, 'Lambert'], [0x0d9488, 0xfde047, 2, 'Sato'], [0x9333ea, 0xffffff, 4, 'Novak'], [0xdc2626, 0x0f172a, 6, 'Ferreira'],
  [0x16a34a, 0xffffff, 10, 'Holm'], [0xf59e0b, 0x1e293b, 13, 'Duarte'], [0x3b82f6, 0xf8fafc, 15, 'Kaur'], [0x475569, 0xfacc15, 16, 'Becker']
];
function mulberry32(a) {
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hex6 = (n) => '#' + n.toString(16).padStart(6, '0');

const AIProg = { v: 0, g: 0, a: 0, b: 0, seed: 0, drivers: null, tr: null };   // seed ≠ 0 (carrière) : chaque pilote adverse garde le même niveau et la même agressivité toute la carrière   // les adversaires progressent d'une course à l'autre (fixé par Game.startRace)
const AI = (() => {
  const T = Track, tmp = {};
  const LANE_W = 3.2;
  let LANE_MIN = -T.HW + 2.6, LANE_MAX = T.HW - 2.6;
  const sync = () => { LANE_MIN = -T.HW + 2.6; LANE_MAX = T.HW - 2.6; };      // à rappeler quand la largeur de piste change (Game.setTrack)
  const _aiPerf = { vMax: 0, accel: 0, grip: 0, brake: 0 };
  const gripOf = (car) => carPerf(car, _aiPerf).grip * (car.surface === 0 ? 1 : car.surface === 1 ? PH.gripApron : PH.gripGrass);

  /* personnalité + (optionnel) caractéristiques mécaniques ; le joueur en pilotage auto garde sa voiture */
  function make(car, rng, gridLat, perf) {
    let skill = rng(); const ar = rng();     // l'ordre des tirages reste inchangé : mêmes courses pour la même graine
    const DRV = AIProg.drivers && AIProg.drivers[car.id];
    if (DRV) skill = DRV.skill; else if (AIProg.seed) skill = Career.skillOf(AIProg.seed, car.id);
    const tb = DRV && AIProg.tr ? AIProg.tr[Meta.teamOf(car.id)] - 0.6 : 0;      // force de l'écurie du pilote
    if (perf && AIProg.equal) { const B = CFG.carBase; car.P.vMax = B.vMax; car.P.grip = B.grip; car.P.accel = B.accel; car.P.brake = B.brake; }      // hors carrière : même voiture pour tous, seul le pilotage diffère
    else if (perf) { car.P.vMax = 74 + 3 * skill + AIProg.v + tb * 1.6; car.P.grip = 23.2 + 1.2 * skill + AIProg.g + tb * 0.5; car.P.accel = 10.3 + 1.0 * skill + AIProg.a; car.P.brake = 22 + 3 * skill + AIProg.b; }
    if (perf) { car.P.wear = CFG.carBase.wear; car.P.draftK = 1; car.P.armor = CFG.carBase.armor; }          // plan 2027, lot 2 : remis à la base à chaque course (avant, ils se multipliaient d'une course à l'autre : en GT usure ×1,05 et aspiration ×0,7, en karting dégâts ×0,5 à chaque nouvelle course)
    car.ai = {
      skill, trait: DRV ? DRV.trait : null, car, aggr: clamp((DRV ? DRV.aggr : 0.2 + 0.75 * (AIProg.seed ? Career.aggrOf(AIProg.seed, car.id) : ar)) + (DRV ? TRAITS[DRV.trait].aggr : 0), 0.05, 1), baseLat: clamp(gridLat + (rng() - 0.5) * 2, LANE_MIN, LANE_MAX), lat: car.pj.lat,
      wob: 0.5 + rng() * 0.8, ph: rng() * 6.283, mode: 'follow', cool: 7, block: 0, blockCool: 8 + rng() * 4,
      passTarget: null, passSide: 1, passT: 0, react: 0.1 + 0.4 * rng(), rec: false, recT: 0, recDir: 1, stuckT: 0, backT: 0
    };
  }

  /* vitesse max tenable d'ici ~260 m : limite d'adhérence dans chaque virage à venir, avec anticipation du freinage */
  function speedLimit(car, latT) {
    const ai = car.ai, g = gripOf(car), s = car.pj.s, ab = clamp(0.53 * _aiPerf.brake, 4, 16) * (T.dirt ? 0.88 : 1);     // freinage anticipé selon SA voiture et la piste (avant : 12 m/s² pour toutes, même une Grand Prix ou sous la pluie)
    const k = (0.932 + 0.068 * ai.skill + 0.01 * ai.aggr) * CFG.ai.pace * Diff.pace * Meta.paceMul(ai, Game) * (T.dirt ? 0.93 : 1);        // terre battue : marge, la voiture glisse ; écart de rythme selon le talent élargi (audit 6 : 5 % -> 6,8 %)
    let best = 1e9; const rMin = (T.def && T.def.aiR) || 40;          // épingles et angles de rue (circuits OVALIA 3) : le vrai rayon compte
    const a = car.P.aero || 0, gf = g / (_aiPerf.bankK || 1), g0 = a ? gf / aeroF(a, car.vf) : gf, rb = Phys.real;          // appui : l'adhérence du virage dépend de la vitesse à laquelle on le prendra ; dévers (Réaliste) : celui du virage visé, pas celui d'ici
    for (let d = 0; d <= 260; d += 20) {
      const r = T.cornerRadius(s + d, latT); if (r === Infinity) continue;       // rayon réel du couloir : virage à gauche ou à droite
      const lim = cornerSpeed(k, rb ? g0 * Real.bankAt(g0, s + d) : g0, a, Math.max(rMin, r));
      best = Math.min(best, Math.sqrt(lim * lim + 2 * ab * d));
    }
    return best;
  }

  /* marges qui se resserrent quand on roule au pas (sinon un peloton à l'arrêt ne pourrait jamais contourner un obstacle) */
  const laneWidth = (v) => clamp(2.5 + (v - 10) * 0.04, 2.5, LANE_W);
  function sideFree(G, car, lat, v) {
    const lw = laneWidth(v) + 0.3, ahead = 12 + 0.4 * v, behind = 8 + 0.12 * v;
    for (const o of G.cars) {
      if (o === car || o.gone) continue;
      const ds = T.wrapDelta(o.pj.s, car.pj.s);
      if (ds > -behind && ds < ahead && Math.abs(o.pj.lat - lat) < lw) return false;
    }
    return true;
  }

  function control(car, dt, G) {
    const ai = car.ai, pj = car.pj, R = G.race;
    if (car.out || car.gone) { car.thr = 0; car.brk = 0; car.steer = 0; return; }
    if (car.flip) { car.thr = 0; car.brk = 0; car.steer = 0; return; }
    const yellow = R.flag === 'yellow';
    const zy = !yellow && !!(car._yh || car._zcap);          // audit 7 : jaune local (dans le secteur, ou en file à son approche) : vitesse imposée, pas de dépassement
    const pf = carPerf(car, _aiPerf);
    if (!car.finished && (R.state === 'menu' || R.state === 'qualy' || R.state === 'grid' || R.state === 'countdown' || R.t < R.goTime + ai.react)) { car.thr = 0; car.brk = 0; car.steer = 0; return; }
    const vf = car.vf, v = Math.hypot(car.vx, car.vz), vsOwn = car.vs;   // vs : vitesse le long de la piste (une épave qui glisse de travers avance encore !)
    const pit = car.pit, ss = T.sSigned(pj.s);
    car.hold = false;
    if (pit && pit.stage === 'service') { car.thr = 0; car.brk = 0; car.steer = 0; car.hold = true; return; }   // arrêt aux stands : l'équipe travaille

    // ---- 1. qui est autour de moi ? (toutes les voitures de mon couloir comptent, pas seulement la plus proche)
    let lead = null, leadDs = 1e9, threat = null, threatTtc = 1e9, fol = null, folDs = 1e9, push = 0;
    let vLim = 1e9, emergency = false;
    const packK = v > 50 && !yellow ? (T.def.id === 'super' ? 1 : 0.5) : 0;            // à haute vitesse on colle au pare-chocs pour profiter de l'aspiration (peloton en superspeedway)
    ai.revenge = Math.max(0, (ai.revenge || 0) - dt);
    let gapDes = Math.max(lerp(3.5 + 7 * (1 - ai.aggr) + 0.05 * v, 2 + 4 * (1 - ai.aggr) + 0.02 * v, packK), yellow ? 11 : 0);   // sous drapeau jaune : on se tient à distance
    const st0 = R.state === 'green' && !R.formation && !yellow && !car.finished ? Math.max(clamp(1 - (G.time - (R.greenTime || 0)) / 18, 0, 1), R.rsT ? 0.7 * clamp(1 - (G.time - R.rsT) / 20, 0, 1) : 0) : 0;   // départ : 18 s de prudence, le peloton s'étire avant de se battre (audit 6 : carnage au 1er tour) ; relance : 20 s, un peu moins (en super-ovale, la moitié des gros accidents suivaient une relance)
    if (st0) gapDes += st0 * (2 + 3 * (1 - ai.aggr));
    const LW = laneWidth(v), POFF = clamp(3.4 + (v - 10) * 0.05, 3.4, 4.4);      // largeur de couloir et décalage de dépassement
    for (let i = 0; i < G.cars.length; i++) {
      const o = G.cars[i]; if (o === car || o.gone) continue;
      const ds = T.wrapDelta(o.pj.s, pj.s), dl = o.pj.lat - pj.lat, adl = Math.abs(dl);
      if (ds > 0 && ds < 320 && adl < LW) {
        const gap = ds - car.hl - o.hl, clo = vsOwn - o.vs;
        if (ds < leadDs) { leadDs = ds; lead = o; }
        vLim = Math.min(vLim, o.vs + Math.sqrt(2 * 7 * Math.max(0, gap - gapDes)));        // je dois pouvoir m'arrêter derrière elle (7 m/s²)
        if (clo > (packK ? 0.8 : 0) && gap < clo * clo / (2 * 16) + (packK ? 1.4 : 2.5) + 2 * st0) emergency = true;    // la distance de freinage fort dépasse l'écart
        if (clo > 8) { const ttc = gap / clo; if (ttc < threatTtc) { threatTtc = ttc; threat = o; } }
      } else if (ds <= 0 && ds > -18 && adl < LW) { if (-ds < folDs) { folDs = -ds; fol = o; } }
      if (Math.abs(ds) < 7.5 && adl < 4.4) push -= (dl !== 0 ? Math.sign(dl) : (car.id & 1 ? 1 : -1)) * (4.4 - adl) * 0.55;   // laisser de la place côte à côte
    }
    if (lead && !yellow && (lead.id && car.id && Meta.teamOf(lead.id) === Meta.teamOf(car.id) || (ai.revenge > 0 && lead === G.player))) {     // coéquipier devant : on colle pour l'aspiration ; rancune : on lui colle au pare-chocs
      const g2 = gapDes * (ai.revenge > 0 ? 0.35 : 0.6); if (g2 < gapDes) { vLim = Math.max(vLim, lead.vs + Math.sqrt(2 * 7 * Math.max(0, leadDs - car.hl - lead.hl - g2))); gapDes = g2; }
    }
    if (T.cross && !yellow && v > 8) for (const c of T.cross) {                    // circuit en 8 : celui qui arrive le premier au croisement passe
      for (const [mine, other] of [[c.sA, c.sB], [c.sB, c.sA]]) {
        const d1 = T.wrapDelta(mine, pj.s); if (d1 < 0 || d1 > 90) continue; const t1 = d1 / v;
        for (const o of G.cars) { if (o === car || o.gone) continue; const d2 = T.wrapDelta(other, o.pj.s), v2 = Math.max(5, Math.hypot(o.vx, o.vz)); if (d2 < -4 || d2 > 90) continue; const t2 = d2 / v2; if (Math.abs(t1 - t2) < 0.9 && (t2 < t1 || (t2 === t1 && o.id < car.id))) vLim = Math.min(vLim, v * 0.7); }
      }
    }
    const hazard = threat !== null && threatTtc < 4.5;       // on fonce sur une voiture bien plus lente (arrêtée, accidentée...)

    // ---- 2. quelle ligne ?
    ai.cool = Math.max(0, ai.cool - dt); ai.blockCool = Math.max(0, ai.blockCool - dt);
    let latT = ai.baseLat + ai.wob * Math.sin((G.time - (G.time0 || 0)) * 0.35 + ai.ph);
    const vTop = yellow ? Math.min(pf.vMax + 2, car.capV || CFG.race.paceSpeed) : zy && car.capV ? Math.min(pf.vMax + 2, car.capV) : pf.vMax + 2;      // une voiture abîmée ne peut plus aller aussi vite ; sous neutralisation, vitesse imposée
    if (pit) latT = Pit.targetLat(pit, ss);                                   // aux stands : on suit la trajectoire de la voie
    else if (car.restartLat != null) latT = car.restartLat;                    // relance : file intérieure ou extérieure
    else if (ai.mode === 'pass') {
      ai.passT += dt;
      const tg = ai.passTarget, dsT = tg ? T.wrapDelta(tg.pj.s, pj.s) : -99;
      if (!tg || dsT < -10 || ai.passT > 12 || (zy && !hazard)) { ai.mode = 'follow'; ai.passTarget = null; ai.cool = 1.5 + 2 * G.rand(); }
      else latT = clamp(tg.pj.lat + ai.passSide * POFF, LANE_MIN, LANE_MAX);    // on reste à côté jusqu'à être passé
    } else if ((lead && ai.cool <= 0 && !yellow && !zy) || hazard) {                 // pas de dépassement sous drapeau jaune (sauf pour éviter un danger)
      const tg = hazard ? threat : lead, tgDs = hazard ? 1e9 : leadDs;
      const want = hazard || (tgDs < 28 + 16 * ai.aggr && (vTop > tg.vs + 0.7 + 2.5 * st0 || (car.draft > 0.25 && ai.aggr > 0.45 && !st0)));
      if (want) {
        let bestSide = 0, bestScore = -1;
        for (const sd of [1, -1]) {                                                // gauche (intérieur) ou droite (extérieur)
          const c = clamp(tg.pj.lat + sd * POFF, LANE_MIN, LANE_MAX);
          if (Math.abs(c - tg.pj.lat) < POFF - 0.9 || !sideFree(G, car, c, v)) continue;
          const sc = 1 - Math.abs(c - ai.baseLat) / 24 + (sd > 0 ? 0.05 * ai.aggr : 0);
          if (sc > bestScore) { bestScore = sc; bestSide = sd; }
        }
        if (bestSide) { ai.mode = 'pass'; ai.passTarget = tg; ai.passSide = bestSide; ai.passT = 0; }
        else if (!hazard) ai.cool = 0.4;                                           // coincé : on réessaiera
      }
    }
    if (!pit && !st0 && ai.mode === 'follow' && fol && (ai.aggr > 0.35 || (ai.revenge > 0 && fol === G.player)) && ai.block <= 0 && ai.blockCool <= 0 && !yellow && folDs < 12 && fol.vs > vsOwn - 1.5 && G.rand() < (ai.revenge > 0 && fol === G.player ? 3 : 1) * dt) {
      ai.block = 1.4; ai.blockCool = 5 + 3 * G.rand();                             // on ferme la porte à celui qui nous colle
    }
    if (!pit && ai.block > 0) { ai.block -= dt; if (fol) latT = ai.baseLat + clamp(fol.pj.lat - ai.baseLat, -3, 3); }
    const lmin = pit ? -99 : LANE_MIN, lmax = pit ? 99 : LANE_MAX;           // la voie des stands est hors de la piste
    latT = clamp(latT + (pit ? 0 : push), lmin, lmax);
    // interdit de croiser une voiture : à côté (< 5,5 m) ou devant nous SI on la rattrape (portée = 5,5 m + 1,6 s de vitesse de rapprochement)
    // (une voiture qui suit à vitesse égale n'est pas retenue : elle doit pouvoir changer de côté pour dépasser)
    let lo = lmin, hi = lmax, close = false;
    for (let i = 0; i < G.cars.length; i++) {
      const o = G.cars[i]; if (o === car || o.gone) continue;
      const ds = T.wrapDelta(o.pj.s, pj.s);
      if (ds < -5.5 || ds > 5.5 + 1.6 * Math.max(0, vsOwn - o.vs - 1)) continue;
      const dl = o.pj.lat - pj.lat;
      if (ds > 5.5 && Math.abs(dl) < 1.2) continue;                                // pile dans l'axe : c'est au dépassement de choisir un côté
      if (dl >= 0) hi = Math.min(hi, o.pj.lat - (LW - 0.2)); else lo = Math.max(lo, o.pj.lat + (LW - 0.2));
      if (Math.abs(ds) < 5.5 && Math.abs(dl) < LW + 0.3) close = true;
    }
    latT = lo > hi ? pj.lat : clamp(latT, lo, hi);
    const lr = (pit ? 7 : (hazard ? 2.2 : close ? 2 : 1) * CFG.ai.laneRate) * dt;
    ai.lat += clamp(latT - ai.lat, -lr, lr);
    if (lo <= hi) ai.lat = clamp(ai.lat, lo, hi);

    // ---- 3. quelle vitesse ?
    let vT = Math.min(vTop, speedLimit(car, ai.lat), vLim);
    if (car.surface >= 2) vT = Math.min(vT, car.surface === 3 ? 26 : 38);
    if (pit) vT = Math.min(vT, Pit.speedCap(pit, ss));                         // limiteur, arrêt dans la boîte
    if (car.finished) vT = Math.min(vT, 42);                                       // tour d'honneur
    if (emergency) { car.thr = 0; car.brk = 1; }
    else if (pit) {                                                            // aux stands : régulation fine (limiteur, arrêt pile dans la boîte)
      car.thr = clamp((vT - v) * 0.8, 0, 1); car.brk = clamp((v - vT) * 0.6, 0, 1);
      if (pit.stage === 'in' && pit.sStall - ss < 0.4) { car.thr = 0; car.brk = v > 0.3 ? 1 : 0; }   // jamais de frein à l'arrêt : ce serait la marche arrière
    }
    else { car.thr = clamp(1 + (vT - v) * 0.6, 0, 1); car.brk = v > vT + 2 ? clamp((v - vT - 2) / 5, 0, 1) : 0; }
    if (ai.strat === 'save' && Phys.fuel && !yellow && !pit) car.thr = Math.min(car.thr, 0.95);         // économie de carburant : on lève légèrement

    // ---- 4. direction : poursuite d'un point de la ligne, ~0,5 s devant
    const Ld = Math.max(16, 0.55 * v + 6);
    T.frame(pj.s + Ld, tmp);
    const aimLat = pit ? ai.lat + (Pit.targetLat(pit, ss + Ld) - Pit.targetLat(pit, ss)) : ai.lat;   // aux stands on vise l'écart latéral À VENIR de la trajectoire
    const err = normAngle(Math.atan2(tmp.x + tmp.lx * aimLat - car.x, tmp.z + tmp.lz * aimLat - car.z) - car.th);
    const wDes = v * 2 * Math.sin(err) / Ld, wCap = 1.1 * gripOf(car) / Math.max(v, 4);
    const x = clamp(wDes / wCap, -1, 1);
    car.steer = Math.sign(x) * Math.pow(Math.abs(x), 1 / 1.25);

    // ---- 5. remise en piste (voiture en travers / à l'envers) : demi-tour en trois temps, marche arrière puis avant,
    //         avec un sens de rotation choisi UNE fois à l'entrée (face à la mauvaise direction, le signe de l'erreur oscille autour de ±π)
    if (Math.abs(err) > 1.35 && v < 14) {
      if (!ai.rec) { ai.rec = true; ai.recT = 0; ai.recDir = Math.abs(err) > 2.7 ? (pj.lat < 0 ? -1 : 1) : (Math.sign(err) || 1); }
    } else if (Math.abs(err) < 0.6) ai.rec = false;
    if (ai.rec) {
      ai.recT += dt;
      if (Math.floor(ai.recT / 1.6) % 2 === 0) { car.thr = 0; car.brk = 1; car.steer = -ai.recDir; }   // en arrière, le braquage est inversé
      else { car.thr = 1; car.brk = 0; car.steer = ai.recDir; }
    }

    // ---- 6. collé derrière une voiture à l'arrêt, dans son axe : à l'arrêt on ne peut pas braquer => on recule un peu, nez vers le côté dégagé
    if (ai.backT > 0) {
      ai.backT -= dt; car.thr = 0; car.brk = 1;
      car.steer = ai.mode === 'pass' ? -ai.passSide : 0;       // en marche arrière le braquage est inversé
    } else if (v < 1.5 && lead && leadDs - car.hl - lead.hl < 3 && !ai.rec) {
      ai.stuckT += dt;
      if (ai.stuckT > 2.5) { ai.backT = 1.2 + 1.2 * G.rand(); ai.stuckT = 0; ai.cool = 0; }
    } else ai.stuckT = Math.max(0, ai.stuckT - dt);

    // ---- 7. erreurs de pilotage : rares, bien plus fréquentes dans un peloton serré => perte de contrôle, tête-à-queue, accident
    if (R.flag === 'green' && !pit && !car.finished && !ai.rec && v > 45 && G.time - R.greenTime > 10 && CFG.ai.mistakes * Diff.mist > 0) {
      const tm = ai.trait ? TRAITS[ai.trait].mist : 1, traffic = close || car.draft > 0.35 || leadDs < 14;
      if (G.rand() < 0.00011 * (0.5 + ai.aggr) * (traffic ? 5 : 1) * CFG.ai.mistakes * Diff.mist * (ai.trait ? TRAITS[ai.trait].mist * (ai.trait === 'rain' && Weather.wet > 0.2 ? 0.6 : 1) : 1) * dt) {
        car.w += (G.rand() < 0.5 ? -1 : 1) * (2.2 + 1.5 * G.rand()); G.stats.mistakes++;
      }
    }
  }
  return { make, control, gripOf, speedLimit, sync };
})();

