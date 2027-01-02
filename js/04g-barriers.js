'use strict';
/* =====================================================================
   4g. PROTECTIONS SOLIDES (OVALIA 4)
   Avant : seuls le mur extérieur et la barrière intérieure arrêtaient les voitures ; les piles de pneus du karting, les murs de
   pneus des virages et les autres protections n'étaient que du décor (on passait au travers), et tous les chocs faisaient
   les mêmes dégâts, contre du béton comme contre des pneus.
   Maintenant chaque bord de piste a une LIGNE DE PROTECTION solide, avec son matériau :
   - béton (murs de ville, ovales de terre, arènes) : rebond franc, dégâts pleins ;
   - mur absorbant des ovales goudronnés (type SAFER) : moins de rebond, dégâts réduits ;
   - rail (barrière intérieure rouge et blanche des circuits routiers) : un peu plus souple que le béton ;
   - pneus (karting, virages serrés des circuits routiers, arène de drift, karts et tondeuses partout) : la voiture s'enfonce
     et ralentit, peu de rebond, beaucoup moins de dégâts ;
   - bottes de paille (pelouse des tondeuses) : la protection la plus douce ;
   - cônes (tour joker du rallycross) : on peut les renverser, ils volent et restent couchés jusqu'à la course suivante.
   La ligne suit exactement ce qui est dessiné : on ne traverse plus des pneus, et on ne bute plus contre un mur invisible.
   ===================================================================== */
const BARRIER_MATS = {
  //        rebond  frottement  dégâts  absorption  dur (étincelles)
  wall:  { e: 0.25, mu: 0.30, k: 1.00, soak: 0.00, hard: true, name: 'béton' },
  safer: { e: 0.16, mu: 0.30, k: 0.70, soak: 0.08, hard: true, name: 'mur absorbant' },
  rail:  { e: 0.30, mu: 0.25, k: 0.90, soak: 0.03, hard: true, name: 'rail' },
  tyre:  { e: 0.10, mu: 0.55, k: 0.45, soak: 0.22, hard: false, puff: [0.16, 0.16, 0.17], name: 'pneus' },
  hay:   { e: 0.04, mu: 0.70, k: 0.30, soak: 0.35, hard: false, puff: [0.86, 0.74, 0.40], name: 'paille' }
};
const BARRIER_LIST = ['wall', 'safer', 'rail', 'tyre', 'hay'];

const Barriers = (() => {
  const STREET = /^(city|urban|port|riviera)$/, KART = /^(kart|kartpark)$/;
  const R = { def: null, total: 0, n: 0, oLat: null, oMat: null, iLat: null, iMat: null, runs: [], disc: null, key: '' };
  const f = {}, g = {}, h = {};
  /* côté vers lequel tourne la piste en s : +1 (vers l'intérieur, lat > 0), -1 (vers l'extérieur), 0 en ligne droite ; rayon */
  function turn(s) {
    Track.frame(s - 6, f); Track.frame(s, g); Track.frame(s + 6, h);
    const mx = (f.x + h.x) / 2 - g.x, mz = (f.z + h.z) / 2 - g.z, d = Math.hypot(mx, mz);
    if (d < 1e-4) return { side: 0, r: Infinity };
    const chord = Math.hypot(h.x - f.x, h.z - f.z) / 2, r = (chord * chord + d * d) / (2 * d);
    return { side: mx * g.lx + mz * g.lz > 0 ? 1 : -1, r };
  }
  /* règles : type de circuit et catégorie */
  function plan(d, disc) {
    const th = d.theme || '', dirt = !!Track.dirt, bank = d.bankDeg > 0, road = !!(d.segs && d.segs.some((q) => q[0] === 'A' && q[1] < 0)) && !bank;
    const small = /^(kart|mower)$/.test(disc || '');
    const P = { outer: 'wall', inner: road && !STREET.test(th) ? 'rail' : 'wall', kartLine: KART.test(th) || !!d.kart, hayLine: Track.lieuId === 'lawn', cornerTyres: 0 };
    if (bank && !dirt && !/^(scrap|stadium)$/.test(th)) P.outer = 'safer';                                   // ovale goudronné : murs absorbants
    if (th === 'driftzone') P.cornerTyres = 60;                                                               // arène de drift : pneus dans les virages serrés
    else if (road && !STREET.test(th) && d.apronOuter > 0 && d.wallGap >= 2) P.cornerTyres = 120;            // circuit routier : pneus devant les murs des virages
    if (small && !P.kartLine && !P.hayLine) P.cornerTyres = Math.max(P.cornerTyres, 400);                     // karts et tondeuses sur un grand circuit : pneus dans tous les virages
    return P;
  }
  const idx = (s) => { const k = Math.floor(Track.wrap(s)); return k >= R.n ? R.n - 1 : k; };
  /* rambardes variables (finitions 5, nouveaux circuits : def.rails = { kind, near, run, depth, zones }) : la protection suit la piste
     de près dans les lignes droites (rail sur poteaux, muret de béton et grillage, ou pneus), puis s'écarte en biais à l'extérieur
     des virages pour laisser un dégagement (gravier, asphalte, les deux, ou herbe) ; elle revient en sortie de virage.
     La ligne de base (Track.wallLat, Track.infLat) est la plus proche : la protection ne passe jamais à l'intérieur d'un virage
     (les lignes ne se croisent pas) et le dégagement se réduit s'il approche une autre portion de la piste ou une tribune.
     zones : [[segment début, segment fin, genre, distance]] pour changer de genre ou s'écarter sur une partie du tour.
     Retour par mètre et par côté : profondeur au-delà de la base, genre (0 rail, 1 béton, 2 pneus), dégagement (0 rien, 1 asphalte, 2 gravier, 3 les deux, 4 herbe) */
  const ouvrage = (s) => !!(Track.cross && Track.nearCross(s, 34)) || (!!Track.bridge && Track.bridgeLift(s) > 0) || trackBridge(s) || trackTunnel(s);          // pont, tunnel, croisement : le mur reste au bord, dessiné par 04-world.js
  const KINDS = { armco: 0, wall: 1, tyre: 2 }, RUNS = { none: 0, asphalt: 1, gravel: 2, mixed: 3, grass: 4 };
  function railPlan(d, n) {
    const rl = d.rails, HW = Track.HW, deep = rl.run === 'none' ? 0 : (rl.depth || 22), PT = CFG.pit, pitMid = (PT.entryS + PT.exitS) / 2, pitHalf = Math.abs(PT.exitS - PT.entryS) / 2, kd = KINDS[rl.kind] || 0;
    const D = [new Float32Array(n), new Float32Array(n)], K = [new Uint8Array(n).fill(kd), new Uint8Array(n).fill(kd)], slowR = [new Float32Array(n).fill(1e9), new Float32Array(n).fill(1e9)], base = [new Float32Array(n), new Float32Array(n)];
    for (const [a, b, kind, near] of rl.zones || []) {          // genre et écart propres à une partie du tour
      const s0 = Track.wrap(segS(d, a, 0)), len = Track.wrap(segS(d, b, 1) - segS(d, a, 0)) || Track.total, k0 = Math.floor(s0);
      for (let j = 0; j < len; j++) { const k = (k0 + j) % n; for (const sd of [0, 1]) { if (kind) K[sd][k] = KINDS[kind]; if (near != null) base[sd][k] = Math.max(0, near - rl.near); } }
    }
    const large = Math.max(0, (d.infield || 0) - 8);          // champ intérieur déjà large (anciens circuits : 12 à 44 m) : cette place compte dans le dégagement, la barrière ne recule que du reste
    const tgt = [new Float32Array(n), new Float32Array(n)], F = new Float32Array(n), cap = [new Float32Array(n).fill(1e9), new Float32Array(n).fill(1e9)], baseL = [-Track.wallLat, Track.infLat];
    for (let k = 0; k < n; k++) {
      const t = turn(k + 0.5); if (!(t.r < 1e5)) continue;
      const sd = t.side > 0 ? 0 : 1;          // côté extérieur du virage : 0 = côté du mur (lat < 0), 1 = côté intérieur de la boucle
      cap[1 - sd][k] = Math.max(0, t.r - baseL[1 - sd] - 9);          // côté intérieur d'un virage : la ligne ne passe jamais au-delà du centre (sinon elle se replie)
      if (!(t.r < 420) || !deep || (sd === 0 && Math.abs(g.bank) > 0.035)) continue;          // virage relevé : le mur reste au bord
      const dep = deep * (t.r < 45 ? 0.75 : t.r < 120 ? 1 : t.r < 250 ? 1.15 : 0.75), ext = clamp(t.r * 0.5, 25, 80);
      for (let j = -14; j <= ext; j++) { const q = (k + j + n) % n; const v = sd ? dep - large : dep; if (v > tgt[sd][q]) tgt[sd][q] = v; if (sd && large && dep > F[q]) F[q] = dep; if (t.r < slowR[sd][q]) slowR[sd][q] = t.r; }
    }
    const f = {}, pj = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
    const taper = (o) => { for (let pass = 0; pass < 2; pass++) { for (let k = 1; k < 2 * n; k++) { const a = (k - 1) % n, b = k % n; if (o[b] > o[a] + 0.7) o[b] = o[a] + 0.7; } for (let k = 2 * n - 2; k >= 0; k--) { const a = (k + 1) % n, b = k % n; if (o[b] > o[a] + 0.7) o[b] = o[a] + 0.7; } } };          // biais : 35° au plus
    for (const sd of [0, 1]) {
      const o = D[sd];
      for (let k = 0; k < n; k++) {
        let v = Math.min(Math.max(tgt[sd][k], base[sd][k]), cap[sd][k]); const s = k + 0.5;
        if (sd === 0 && Track.stands.some(([a, b]) => Track.wrap(s - a + 30) <= b - a + 60)) { v = Math.min(v, base[sd][k]); K[0][k] = 1; }          // tribunes : la piste longe le public, derrière un muret et un grillage
        if (sd === 1 && PT.K && !PT.none && Math.abs(Track.wrapDelta(s, pitMid)) < pitHalf + 45) { v = 0; F[k] = 0; }          // stands : rien ne bouge côté voie des stands
        if (ouvrage(s)) { v = 0; F[k] = 0; }          // pont, tunnel, croisement : la protection reste au bord
        o[k] = v;
      }
      for (let k = 0; k < n; k++) o[k] = Math.min(o[k], cap[sd][k]);
      taper(o);
    }
    // une autre portion de la piste (ou son dégagement) derrière la ligne : on recule la ligne, deux passes
    const lineAt = (sd, k) => (sd === 0 ? Track.wallLat - D[0][k] : Track.infLat + D[1][k]);
    for (let pass = 0; pass < 2; pass++) for (const sd of [0, 1]) {
      const o = D[sd], sg = sd === 0 ? -1 : 1;
      for (let k = 0; k < n; k++) {
        if (o[k] <= 0) continue; const s = k + 0.5; Track.frame(s, f);
        for (let it = 0; it < 25 && o[k] > 0; it++) {
          const l = lineAt(sd, k) + sg * 4, x = f.x + f.lx * l, z = f.z + f.lz * l; Track.project(x, z, pj, s);
          if (Math.abs(Track.wrapDelta(pj.s, s)) < 60) break;
          const q = Math.min(n - 1, Math.floor(pj.s)), lim = pj.lat < 0 ? -lineAt(0, q) : lineAt(1, q);
          if (Math.abs(pj.lat) > Math.max(HW + 12, lim + 4)) break;
          o[k] = Math.max(0, o[k] - 2);
        }
      }
      taper(o);
    }
    if (large) { taper(F); for (let k = 0; k < n; k++) F[k] = Math.min(F[k], D[1][k] + large); }
    return { D, F: large ? F : D[1], K, slowR, run: RUNS[rl.run] == null ? 2 : RUNS[rl.run], sand: !!rl.sand || d.theme === 'desert' };
  }
  /* bornes du dégagement au mètre k, côté sd : [près de la piste, contre la protection] (écarts latéraux signés) ; null : aucun.
     Il s'ouvre en coin là où la protection s'écarte (le même dessin et la même surface pour la voiture) */
  function runBounds(k, sd) {
    const RP = R.rails; if (!RP || !RP.run || RP.run === 4) return null; const dp = sd ? RP.F[k] : RP.D[0][k]; if (dp < 0.3) return null;
    if (sd === 1 && R.pitT && R.pitT[k]) return null;
    const AO = Track.def.apronOuter || 0, edge = sd === 0 ? -(Track.HW + AO + (RP.run === 1 ? 0 : 1.2)) : Track.apronLat + (RP.run === 1 ? 0 : 1.2), line = sd === 0 ? R.oLat[k] - 0.3 : Math.min(R.iLat[k] + 0.3, Track.apronLat + 8 + dp);
    return [line + (edge - line) * clamp(dp / 4, 0, 1), line];
  }
  /* zone des stands, côté intérieur : on n'y met ni pneus ni paille (la voie doit rester ouverte) */
  function pitZone(s) { const PT = CFG.pit; if (!PT.K || PT.none) return false; const ss = Track.sSigned(s); return ss > PT.entryS - 12 && ss < PT.exitS + 12; }
  function build(disc) {
    const d = Track.def, n = Math.max(8, Math.ceil(Track.total)), P = plan(d, disc), HW = Track.HW;
    Object.assign(R, { def: d, total: Track.total, n, disc, oLat: new Float32Array(n), oMat: new Uint8Array(n), iLat: new Float32Array(n), iMat: new Uint8Array(n), runs: [], plan: P });
    const M = (m) => BARRIER_LIST.indexOf(m);
    const tyreR = new Float32Array(n), tyreS = new Int8Array(n), regL = new Float32Array(n), regM = new Uint8Array(n), RP = d.rails ? railPlan(d, n) : null;
    R.rails = RP; R.pitT = RP ? new Uint8Array(n) : null;
    if (RP) P.cornerTyres = 0;
    if (P.cornerTyres) for (let k = 0; k < n; k++) { const t = turn(k + 0.5); if (t.r < P.cornerTyres) { tyreR[k] = 1; tyreS[k] = t.side; } }
    // un virage de quelques mètres ne fait pas un mur de pneus ; on prolonge un peu en sortie de virage (là où l'on tire tout droit)
    if (P.cornerTyres) { const ext = new Int8Array(n); for (let k = 0; k < n; k++) if (tyreR[k]) for (let j = 0; j <= 18; j++) { const q = (k + j) % n; if (!tyreR[q] && !ext[q]) ext[q] = tyreS[k]; } for (let k = 0; k < n; k++) if (ext[k] && !tyreR[k]) { tyreR[k] = 1; tyreS[k] = ext[k]; } }
    for (let k = 0; k < n; k++) {
      const s = k + 0.5, pitIn = Track.innerAt ? Track.innerAt(s) : Track.infLat, pz = pitZone(s);
      let oL = Track.wallLat, oM = M(P.outer), iL = pitIn, iM = pitIn !== Track.infLat ? M('wall') : M(P.inner);
      if (P.kartLine) { oL = -(HW + 1.6) + 0.42 - KartFun.widen(s, -1); oM = M('tyre'); if (!pz) { iL = Math.min(iL, HW + 1.6 - 0.42 + KartFun.widen(s, 1)); iM = M('tyre'); } }          // raccourcis du mode Kart fun
      else if (P.hayLine) { oL = -(HW + 1.3) + 0.3; oM = M('hay'); if (!pz) { iL = Math.min(iL, HW + 1.3 - 0.3); iM = M('hay'); } }
      else if (tyreR[k]) {
        if (tyreS[k] > 0) { oL = Track.wallLat + 1.25; oM = M('tyre'); }                                      // virage vers l'intérieur : pneus devant le mur extérieur
        else if (!pz && pitIn === Track.infLat) { iL = Track.infLat - 1.25; iM = M('tyre'); }                 // virage à droite : pneus devant la barrière intérieure
      }
      if (RP) {          // rambardes variables : genre et écart de la ligne (pneus au fond des dégagements des virages lents)
        const km = (sd) => (RP.D[sd][k] > 4 && RP.slowR[sd][k] < 160 ? 2 : RP.K[sd][k]), MAT = ['rail', 'wall', 'tyre'];
        oL = Track.wallLat - RP.D[0][k]; oM = M(MAT[km(0)]);
        if (pitIn === Track.infLat) { iL = Track.infLat + RP.D[1][k]; iM = M(MAT[km(1)]); }
      }
      R.oLat[k] = oL; R.oMat[k] = oM; R.iLat[k] = iL; R.iMat[k] = iM;
      // barrière intérieure « normale » (sans les stands) : sert aux biais d'entrée et de sortie
      let rL = Track.infLat, rM = M(P.inner);
      if (P.kartLine) { rL = HW + 1.6 - 0.42; rM = M('tyre'); } else if (P.hayLine) { rL = HW + 1.3 - 0.3; rM = M('hay'); } else if (tyreR[k] && tyreS[k] < 0) { rL = Track.infLat - 1.25; rM = M('tyre'); }
      else if (RP) { rL = Track.infLat + RP.D[1][k]; rM = iM; }
      regL[k] = rL; regM[k] = rM;
    }
    // entrée et sortie des stands : la barrière intérieure rejoint la ligne du circuit en biais (avant : elle passait d'un coup
    // de 18 m à 7 m, 12 m après la sortie, et éjectait le kart encore dans la voie) ; une ligne de pneus guide vers la piste
    const PT = CFG.pit;
    if (PT.K && !PT.none) {
      const T = clamp(Track.HW * 3, 18, 40), wide = PT.laneOut + 1.2, tyre = M('tyre'), soft = (m) => (BARRIER_LIST[m] === 'hay' ? m : tyre);
      for (let d = 0; d <= T; d += 0.5) {
        const t = smooth01(d / T);
        for (const s of [PT.exitS + d, PT.entryS - d]) {
          const k = idx(s); if (!(regL[k] < wide)) continue;
          R.iLat[k] = lerp(wide, regL[k], t); R.iMat[k] = soft(regM[k]); if (R.pitT) R.pitT[k] = 1;
        }
      }
    }
    // tronçons continus (pour le dessin)
    for (const side of [-1, 1]) {
      const L = side < 0 ? R.oLat : R.iLat, Mt = side < 0 ? R.oMat : R.iMat; let a = -1;
      const base = (k) => (R.pitT ? side < 0 || !R.pitT[k] || Math.abs(L[k] - (Track.innerAt ? Track.innerAt(k + 0.5) : Track.infLat)) < 0.01 : side < 0 ? Math.abs(L[k] - Track.wallLat) < 0.01 : Math.abs(L[k] - (Track.innerAt ? Track.innerAt(k + 0.5) : Track.infLat)) < 0.01);          // rambardes variables : dessinées à part (sauf les biais des stands)
      for (let k = 0; k <= n; k++) {
        const on = k < n && !base(k) && (BARRIER_LIST[Mt[k]] === 'tyre' || BARRIER_LIST[Mt[k]] === 'hay');
        if (on && a < 0) a = k;
        if ((!on || (k < n && a >= 0 && (Mt[k] !== Mt[a] || Math.abs(L[k] - L[a]) > 0.01))) && a >= 0) { R.runs.push({ side, s0: a, s1: k, lat: L[a], mat: BARRIER_LIST[Mt[a]] }); a = on ? k : -1; }
      }
    }
    R.grid = RP ? runoffGrid(n) : null;
    R.key = d.id + '|' + Track.total + '|' + (disc || '') + '|' + (PitLayout.key || '');
    return R;
  }
  /* limites et matériaux à l'abscisse s (repli sur les murs du circuit si rien n'est construit pour ce circuit) */
  const ok = () => R.def === Track.def && R.total === Track.total;
  function outer(s) { const l = ok() ? R.oLat[idx(s)] : Track.wallLat; return Vif.on ? Vif.mur(s, l, -1) : l; }          // barrière mobile du circuit vivant (05sf-vivant.js)
  function inner(s) { const l = ok() ? R.iLat[idx(s)] : (Track.innerAt ? Track.innerAt(s) : Track.infLat); return Vif.on ? Vif.mur(s, l, 1) : l; }
  function outerMat(s) { if (Vif.on && Vif.mat(s, -1)) return BARRIER_MATS.safer; return BARRIER_MATS[ok() ? BARRIER_LIST[R.oMat[idx(s)]] : 'wall']; }
  function innerMat(s) { if (Vif.on && Vif.mat(s, 1)) return BARRIER_MATS.safer; return BARRIER_MATS[ok() ? BARRIER_LIST[R.iMat[idx(s)]] : 'wall']; }
  /* séparation entre la piste et la voie des stands (karting, tondeuses, circuits routiers et de ville), ouverte aux bretelles ; NaN : aucune */
  const DIV_KINDS = { kart: 'tyre', mower: 'hay', garage: 'wall', street: 'wall' };
  let dvC = null, dvA = NaN, dvB = NaN, dvL = NaN, dvKind = '';
  function dividerSpan() { const PT = CFG.pit; if (PT.laneStart === dvA && PT.laneEnd === dvB && PT.laneIn === dvL && PT.kind === dvKind && !PT.none) return dvC; dvA = PT.laneStart; dvB = PT.laneEnd; dvL = PT.laneIn; dvKind = PT.kind; dvC = dividerCalc(); return dvC; }
  function dividerCalc() { const PT = CFG.pit; if (!PT.K || PT.none || !DIV_KINDS[PT.kind] || PT.laneEnd - PT.laneStart < 25) return null; const mat = DIV_KINDS[PT.kind], half = mat === 'tyre' ? 0.42 : mat === 'hay' ? 0.3 : 0.2; return { s0: PT.laneStart + 10, s1: PT.laneEnd - 3, lat: PT.laneIn - 0.2 - half, half, mat }; }
  function divider(s) { const d = dividerSpan(); if (!d) return NaN; const ss = Track.sSigned(s); return ss > d.s0 && ss < d.s1 ? d.lat : NaN; }
  function dividerMat() { const d = dividerSpan(); return BARRIER_MATS[d ? d.mat : 'wall']; }
  /* dégagement à l'abscisse s, au latéral lat : 0 aucun (herbe ordinaire), 1 asphalte, 3 gravier (même code que les surfaces de la voiture) */
  function runoff(s, lat) {
    if (!ok() || !R.rails) return 0; const k = idx(s), sd = lat < 0 ? 0 : 1, bd = runBounds(k, sd); if (!bd) return 0;
    const a = Math.abs(lat), n0 = Math.abs(bd[0]), n1 = Math.abs(bd[1]); if (a < n0 || a > n1 + 0.3) return 0;
    const run = R.rails.run; return run === 1 ? 1 : run === 2 ? 3 : a < Math.abs(sd === 0 ? -(Track.HW + (Track.def.apronOuter || 0)) : Track.apronLat) + 6 ? 1 : 3;
  }
  /* écart de la protection au-delà de la ligne de base (m) : le terrain reste plat sur le dégagement (05h-tracks3.js, 05e-content.js) */
  function depth(s, lat) { return ok() && R.rails ? R.rails.D[lat < 0 ? 0 : 1][idx(s)] : 0; }
  /* zone du dégagement vue du décor (grille de 2 m) : rien n'y est posé (arbres, panneaux…) */
  function runoffGrid(n) {
    const o = {}; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let s = 0; s < Track.total; s += 8) { Track.frame(s, o); x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); z0 = Math.min(z0, o.z); z1 = Math.max(z1, o.z); }
    const C = 2; x0 -= 160; z0 -= 160; x1 += 160; z1 += 160; const nx = Math.ceil((x1 - x0) / C), nz = Math.ceil((z1 - z0) / C), G = new Uint8Array(nx * nz);
    const mark = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < nx && jj < nz) G[jj * nx + ii] = 1; } };
    for (let s = 0; s < n; s += 0.5) { const k = idx(s); Track.frame(s, o);
      for (const sd of [0, 1]) { if (R.rails.D[sd][k] < 0.5) continue; const a = sd === 0 ? Track.wallLat + 0.5 : Track.infLat - 0.5, b = sd === 0 ? R.oLat[k] - 4 : R.iLat[k] + 4, st = sd === 0 ? -1.5 : 1.5;
        for (let l = a; sd === 0 ? l >= b : l <= b; l += st) mark(o.x + o.lx * l, o.z + o.lz * l); } }
    return { x0, z0, C, nx, nz, G };
  }
  const rq = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
  function inRunoff(x, z) {          // grille d'abord (rapide, large), puis position exacte par rapport à la piste
    const Q = ok() && R.rails && R.grid; if (!Q) return false; const i = Math.floor((x - Q.x0) / Q.C), j = Math.floor((z - Q.z0) / Q.C); if (!(i >= 0 && j >= 0 && i < Q.nx && j < Q.nz && Q.G[j * Q.nx + i] === 1)) return false;
    Track.project(x, z, rq, rq.s); const k = idx(rq.s), l = rq.lat;
    return l < 0 ? R.rails.D[0][k] > 0.5 && l < Track.wallLat + 1.5 && l > R.oLat[k] - 4 : R.rails.D[1][k] > 0.5 && l > Track.infLat - 1.5 && l < R.iLat[k] + 4;
  }
  return { build, ouvrage, outer, inner, outerMat, innerMat, divider, dividerMat, dividerSpan, plan, turn, runoff, runBounds, depth, inRunoff, get runs() { return R.runs; }, get data() { return R; } };
})();

/* ---------- cônes que l'on peut renverser ---------- */
const Cones = (() => {
  const L = [], MAX = 160, ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), pj = {};
  let mesh = null, dirty = false;
  function reset() { L.length = 0; mesh = null; }
  function add(x, z, y) { if (L.length < MAX) L.push({ x0: x, z0: z, y0: y || 0, x, z, y: y || 0, vx: 0, vz: 0, vy: 0, rx: 0, ry: 0, w: 0, down: false, fly: false }); }
  function build(parent) {
    if (!L.length) return;
    const geo = new THREE.ConeGeometry(0.22, 0.62, 10).translate(0, 0.31, 0), col = new Float32Array(geo.attributes.position.count * 3), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), band = y > 0.32 && y < 0.44; col[i * 3] = band ? 0.95 : 1; col[i * 3 + 1] = band ? 0.95 : 0.24; col[i * 3 + 2] = band ? 0.95 : 0.02; }          // orange, bande blanche
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), L.length); mesh.frustumCulled = false; parent.add(mesh);
    restore();
  }
  function restore() { for (const c of L) Object.assign(c, { x: c.x0, z: c.z0, y: c.y0, vx: 0, vz: 0, vy: 0, rx: 0, ry: 0, w: 0, down: false, fly: false }); dirty = true; draw(); }
  function draw() {
    if (!mesh) return;
    L.forEach((c, i) => { E.set(c.rx, c.ry, 0, 'YXZ'); Q.setFromEuler(E); M.compose(V.set(c.x, c.y, c.z), Q, S1); mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = true; dirty = false;
  }
  function update(dt, cars) {
    if (!mesh || !L.length) return;
    for (const c of L) {
      for (const car of cars) {
        if (car.gone) continue; const dx = c.x - car.x, dz = c.z - car.z; if (dx * dx + dz * dz > 2.9 * 2.9) continue;
        const sn = Math.sin(car.th), cs = Math.cos(car.th), fwd = dx * sn + dz * cs, side = dx * cs - dz * sn;
        if (Math.abs(fwd) > (car.hl || 2.4) + 0.2 || Math.abs(side) > (car.hw || 0.98) + 0.2) continue;
        const v = Math.hypot(car.vx, car.vz); if (v < 0.8 || c.fly) continue;
        // renversé : il part devant la voiture, tourne sur lui-même et retombe couché
        c.fly = true; c.down = true; c.vx = car.vx * 0.9 + (Game.srand() - 0.5) * 3 + (side >= 0 ? cs : -cs) * 1.5; c.vz = car.vz * 0.9 + (Game.srand() - 0.5) * 3 - (side >= 0 ? sn : -sn) * 1.5; c.vy = 1.5 + Math.min(5, v * 0.12); c.w = 6 + Game.srand() * 8; c.ry = Math.atan2(c.vx, c.vz);
        car.vx *= 0.997; car.vz *= 0.997;                                                                      // un cône ne pèse rien : à peine un frein
        if (car === Game.player && v > 4) Sound.beep && Sound.beep(260, 0.05, 0.08);
      }
      if (c.fly) {
        c.vy -= 18 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.w * dt;
        Track.project(c.x, c.z, pj, null, c.y); const gy = (Track.elevAt ? Track.elevAt(pj.s) : 0) + Track.heightAt(pj.bank || 0, pj.lat);
        if (c.y <= gy) { c.y = gy; if (c.vy < -2.5) { c.vy *= -0.25; c.vx *= 0.6; c.vz *= 0.6; } else { c.fly = false; c.rx = Math.PI / 2; c.vx = c.vz = c.vy = c.w = 0; } }
        dirty = true;
      }
    }
    if (dirty) draw();
  }
  /* rallycross : couloir du tour joker balisé de cônes (des deux côtés) */
  function joker() {
    const J = Track.def.joker; if (!J) return; const s0 = Track.sOfU(J.u0), s1 = Track.sOfU(J.u1), f = {};
    for (let s = s0; s <= s1; s += 6) { Track.frame(s, f); for (const lat of [Track.HW + 0.9, Track.HW + 8.2]) add(f.x + f.lx * lat, f.z + f.lz * lat, (Track.elevAt ? Track.elevAt(s) : 0) + Track.heightAt(f.bank, lat)); }
  }
  return { reset, add, build, restore, update, joker, get list() { return L; }, fbState: () => ({ L }), fbSet() { dirty = true; draw(); } };          // flashback (15zzl-flashback.js)
})();

/* ---------- dessin des pneus et de la paille (le béton et la barrière intérieure sont dessinés par 04-world.js) ---------- */
function buildBarriers(B, LEVEL) {
  const f = {}, TY = rgb(0x1a1c20), TYD = rgb(0x111214), RED = rgb(0xd62839), WH = rgb(0xf2f4f7), BELT = [rgb(0xd62839), rgb(0xf2f4f7)];
  // pile de 2 pneus = un seul cylindre ouvert + le dessus (plan 2027, lot 3) : le dessous et le contact entre les deux pneus ne se voient jamais ;
  // avant : 2 cylindres fermés, 56 triangles par pile en Ultra bas (115 000 sur un kartodrome), maintenant 21, à l'image identique.
  // En Ultra bas, les bordures de karting deviennent un muret continu de même hauteur (6 triangles tous les 2 m au lieu de 50)
  const segs = LEVEL >= 2 ? 10 : 7, cyl = new THREE.CylinderGeometry(0.42, 0.42, 0.6, segs, 1, true).toNonIndexed(), cap = new THREE.CircleGeometry(0.42, segs).rotateX(-Math.PI / 2).translate(0, 0.3, 0).toNonIndexed(), Mx = new THREE.Matrix4(), Qy = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  const P = (s, lat, y) => { Track.frame(s, f); const x = f.x + f.lx * lat, z = f.z + f.lz * lat; return [x, y + Track.heightAt(f.bank, lat) + Track.bridgeY(s, x, z), z]; };          // pont : voir 04-world.js
  const tyreStack = (x, y0, z, top) => { Mx.makeTranslation(x, y0 + 0.3, z); B.addGeo(cyl, Mx, () => TY); B.addGeo(cap, Mx, () => top); };
  const D = Barriers.data, kartish = D.plan && (D.plan.kartLine);
  const STK = new Map(), sk = (x, z) => Math.floor(x) + ',' + Math.floor(z);
  const stackNear = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = STK.get(sk(x + a, z + b)); if (L) for (const q of L) if (Math.hypot(q[0] - x, q[1] - z) < 0.86) return true; } return false; };
  const stackAdd = (x, z) => { const k = sk(x, z); let L = STK.get(k); if (!L) STK.set(k, L = []); L.push([x, z]); };
  for (const r of Barriers.runs) {
    const toTrack = r.side < 0 ? 1 : -1, back = r.lat - toTrack * (r.mat === 'hay' ? 0.6 : 0.84);          // face côté piste à r.lat ; épaisseur vers l'extérieur
    if (r.mat === 'tyre' && kartish && LEVEL >= 0) {
      // karting : vraies piles de pneus (2 de haut), bande rouge et blanche sur le dessus
      /* piles espacées de 86 cm mesurés sur place (avant : 86 cm le long de la piste ; à l'intérieur d'un virage serré, ou là où deux
         alignements se rejoignent, les piles s'emboîtaient et leurs dessus rouge et blanc se mélangeaient) */
      const LN = r.side < 0 ? D.oLat : D.iLat, line = (s) => { const k = Math.floor(s - 0.5), a = LN[(k + D.n) % D.n], b = LN[(k + 1 + D.n) % D.n]; return Math.abs(a - b) < 1.2 ? lerp(a, b, s - 0.5 - k) : r.lat; };          // dans un biais (stands, raccourcis), la ligne est continue : plus de trou entre deux mètres
      for (let s = r.s0; s < r.s1; s += 0.08) { const c = line(s) - toTrack * 0.42; Track.frame(s, f); const x = f.x + f.lx * c, z = f.z + f.lz * c;
        if (stackNear(x, z)) continue;
        const y0 = Track.heightAt(f.bank, c) + Track.bridgeY(s, x, z); stackAdd(x, z); tyreStack(x, y0, z, ((s / 6) | 0) & 1 ? WH : RED); }
    } else if (r.mat === 'tyre') {
      // mur de pneus (3 de haut, 2 rangées) recouvert d'une bande rouge et blanche, comme sur les grands circuits
      const H = kartish ? 0.6 : 1.0;          // Ultra bas au karting : muret à la hauteur des piles de 2 pneus
      for (let s = r.s0; s < r.s1; s += 2) { const s2 = Math.min(r.s1, s + 2), col = BELT[((s / 4) | 0) & 1]; Track.frame(s, f); const nf = [f.lx * toTrack, 0, f.lz * toTrack], nb = [-nf[0], 0, -nf[2]];
        B.quad(P(s, r.lat, 0), P(s, r.lat, H), P(s2, r.lat, H), P(s2, r.lat, 0), col, nf);
        B.quad(P(s, r.lat, H), P(s, back, H), P(s2, back, H), P(s2, r.lat, H), TYD, [0, 1, 0]);
        B.quad(P(s, back, 0), P(s2, back, 0), P(s2, back, H), P(s, back, H), TY, nb); }
      for (const [s, dir] of [[r.s0, -1], [r.s1, 1]]) { if (D.pitT && r.side > 0 && D.pitT[((dir < 0 ? r.s0 - 1 : r.s1) % D.n + D.n) % D.n]) continue;          // rambardes variables : bout caché contre le tronçon voisin ou le muret des stands
        Track.frame(s, f); B.quad(P(s, r.lat, 0), P(s, back, 0), P(s, back, H), P(s, r.lat, H), TY, [Math.sin(f.th) * dir, 0, Math.cos(f.th) * dir]); }
    } else if (r.mat === 'hay') {
      // bottes de paille couchées le long de la piste, deux rangs décalés comme des briques (avant : posées en travers, avec des trous)
      const step = 1.15, c = r.lat - toTrack * 0.3;
      for (let s = r.s0; s < r.s1; s += step) { Track.frame(s, f); const y0 = Track.heightAt(f.bank, c) + Track.bridgeY(s, f.x + f.lx * c, f.z + f.lz * c);
        for (let k = 0; k < (LEVEL >= 1 ? 2 : 1); k++) { const ds = k ? step / 2 : 0; Track.frame(s + ds, f); Paille.bale(B, f.x + f.lx * c, y0 + k * Paille.BH, f.z + f.lz * c, Math.atan2(f.lx, f.lz), Math.round(s * 7) + k * 5003, !k); } }
    }
  }
  // rambardes variables (finitions 5) : chaque protection dessinée sur sa ligne, mètre par mètre, et le dégagement devant elle
  if (D.rails) {
    const RP = D.rails, n = D.n, TT = Track.total, step = 2, GALV = rgb(0xb9bfc6), GALVD = rgb(0x7d848c), POSTC = rgb(0x6f757c), CON = rgb(0xd5d3cd), CON2 = rgb(0xc4c2bb), CONT = rgb(0xa9a7a0), FEN = rgb(0x59606c);
    const GV = Track.def.theme === 'volcan' ? rgb(0x6b635d) : RP.sand ? rgb(0xe0c691) : rgb(0xc0b59d), GVE = Track.def.theme === 'volcan' ? rgb(0x544d48) : RP.sand ? rgb(0xcfb27c) : rgb(0xa99c82), RA = [rgb(0x464c55), rgb(0x4b515a)];
    const postG = new THREE.BoxGeometry(0.12, 1.55, 0.12).translate(0, 0.78 - 0.4, 0), fpG = new THREE.BoxGeometry(0.1, 3.4, 0.1).translate(0, 1.7, 0);
    const skip = Barriers.ouvrage;
    const lat = (sd, s) => { const k = Math.min(n - 1, Math.floor(Track.wrap(s))); return sd === 0 ? D.oLat[k] : D.iLat[k]; };
    const mat = (sd, s) => { const k = Math.min(n - 1, Math.floor(Track.wrap(s))); return BARRIER_LIST[sd === 0 ? D.oMat[k] : D.iMat[k]]; };
    const own = (sd, s) => sd === 0 || !(D.pitT && D.pitT[Math.min(n - 1, Math.floor(Track.wrap(s)))]);          // biais des stands : pneus (plus haut)
    const beams = LEVEL >= 1 ? [[0.42, 0.72], [0.8, 1.1]] : [[0.45, 0.78]];
    for (const sd of [0, 1]) {
      const tt = sd === 0 ? 1 : -1;          // vers la piste
      for (let s = 0; s < TT; s += step) {
        const s2 = Math.min(TT, s + step); if (skip(s) || !own(sd, s) || !own(sd, Math.min(n - 0.01, s2))) continue;          // le dernier morceau s'arrête sur la ligne (avant : 0,7 m de trop, par-dessus le premier)
        if (sd === 1 && Track.innerAt && Track.innerAt(s + 0.5) !== Track.infLat) continue;          // voie des stands : son mur est dessiné par 04f-pits.js
        const m = mat(sd, s), l1 = lat(sd, s), l2 = lat(sd, Math.min(n - 0.01, s2)); Track.frame(s, f); const nf = [f.lx * tt, 0, f.lz * tt], nb = [-nf[0], 0, -nf[2]];
        if (m === 'rail') {          // rail de sécurité sur poteaux (deux lisses à partir de Moyen)
          for (const [y0, y1] of beams) {
            B.quad(P(s, l1, y0), P(s, l1, y1), P(s2, l2, y1), P(s2, l2, y0), GALV, nf);
            B.quad(P(s, l1 - tt * 0.12, y0), P(s2, l2 - tt * 0.12, y0), P(s2, l2 - tt * 0.12, y1), P(s, l1 - tt * 0.12, y1), GALVD, nb);
            B.quad(P(s, l1, y1), P(s, l1 - tt * 0.12, y1), P(s2, l2 - tt * 0.12, y1), P(s2, l2, y1), GALVD, [0, 1, 0]);
          }
          if ((s / step) % 2 === 0) { const q = P(s, l1 - tt * 0.2, 0); Mx.makeTranslation(q[0], q[1], q[2]); B.addGeo(postG, Mx, () => POSTC); }
        } else if (m === 'wall') {          // muret de béton (blocs) surmonté d'un grillage
          const H = 1.0, c = ((s / 4) | 0) & 1 ? CON : CON2, lb1 = l1 - tt * 0.5, lb2 = l2 - tt * 0.5;
          B.quad(P(s, l1, -0.4), P(s, l1, H), P(s2, l2, H), P(s2, l2, -0.4), c, nf);
          B.quad(P(s, l1, H), P(s, lb1, H), P(s2, lb2, H), P(s2, l2, H), CONT, [0, 1, 0]);
          B.quad(P(s, lb1, -0.4), P(s2, lb2, -0.4), P(s2, lb2, H), P(s, lb1, H), CON2, nb);
          if (LEVEL >= 0) { const fl1 = l1 - tt * 0.3, fl2 = l2 - tt * 0.3;
            if ((s / step) % 2 === 0) { const q = P(s, fl1, H); Mx.makeTranslation(q[0], q[1], q[2]); B.addGeo(fpG, Mx, () => POSTC); }
            for (const hy of LEVEL >= 2 ? [2.2, 4.3] : [4.3]) { B.quad(P(s, fl1, hy), P(s, fl1, hy + 0.1), P(s2, fl2, hy + 0.1), P(s2, fl2, hy), FEN, nf); B.quad(P(s, fl1, hy), P(s2, fl2, hy), P(s2, fl2, hy + 0.1), P(s, fl1, hy + 0.1), FEN, nb); } }
        } else if (m === 'tyre') {          // mur de pneus (bande rouge et blanche) au fond du dégagement des virages lents
          const H = 1.0, col = BELT[((s / 4) | 0) & 1], lb1 = l1 - tt * 0.84, lb2 = l2 - tt * 0.84;
          B.quad(P(s, l1, 0), P(s, l1, H), P(s2, l2, H), P(s2, l2, 0), col, nf);
          B.quad(P(s, l1, H), P(s, lb1, H), P(s2, lb2, H), P(s2, l2, H), TYD, [0, 1, 0]);
          B.quad(P(s, lb1, 0), P(s2, lb2, 0), P(s2, lb2, H), P(s, lb1, H), TY, nb);
        }
        // fin d'un genre : la tranche
        const mn = mat(sd, Math.min(n - 0.01, s2)); if (mn !== m && m !== 'rail') { const th = m === 'wall' ? 0.5 : 0.84, H = 1.0; Track.frame(s2, f); B.quad(P(s2, l2, 0), P(s2, l2 - tt * th, 0), P(s2, l2 - tt * th, H), P(s2, l2, H), m === 'wall' ? CON2 : TY, [Math.sin(f.th), 0, Math.cos(f.th)]); }
      }
      // dégagement : gravier, asphalte, ou asphalte puis gravier (en coin là où la protection s'écarte)
      if (RP.run && RP.run !== 4 && LEVEL >= -1) for (let s = 0; s < TT; s += step) {
        const k1 = Math.min(n - 1, Math.floor(s)), k2 = Math.min(n - 1, Math.floor(s + step) % n), b1 = Barriers.runBounds(k1, sd), b2 = Barriers.runBounds(k2, sd); if (!b1 && !b2) continue; if (skip(s)) continue;
        /* en bandes de 3 m au plus : le relief n'est pas plat en travers, une grande dalle passait sous l'herbe par endroits (taches vertes) ;
           le gravier un peu plus haut que l'asphalte (on s'y enfonce) */
        const s2 = Math.min(TT, s + step), q1 = b1 || [b2[1], b2[1]], q2 = b2 || [q1[1], q1[1]], tg = (p, s, a, on) => { if (on) p.push(-10 - Math.abs(a), s); return p; }, piece = (a1, c1, a2, c2, col, y) => { const G = col === GV;          // place du gravier dans les coordonnées de la piste : sillons de râteau (04d-look.js)
          const k = Math.max(1, Math.ceil(Math.max(Math.abs(c1 - a1), Math.abs(c2 - a2)) / 3));
          for (let j = 0; j < k; j++) { const t0 = j / k, t1 = (j + 1) / k, A1 = a1 + (c1 - a1) * t0, C1 = a1 + (c1 - a1) * t1, A2 = a2 + (c2 - a2) * t0, C2 = a2 + (c2 - a2) * t1; B.quad(tg(P(s, A1, y), s, A1, G), tg(P(s, C1, y), s, C1, G), tg(P(s2, C2, y), s2, C2, G), tg(P(s2, A2, y), s2, A2, G), col, [0, 1, 0]); } };
        if (RP.run === 1) piece(q1[0], q1[1], q2[0], q2[1], RA[(k1 >> 3) & 1], 0.04);
        else if (RP.run === 2) { piece(q1[0], q1[1], q2[0], q2[1], GV, 0.07); const e = -tt * 0.35; piece(q1[0], q1[0] + e, q2[0], q2[0] + e, GVE, 0.08); }
        else { const e = sd === 0 ? -(Track.HW + (Track.def.apronOuter || 0) + 6) : Track.apronLat + 6, cl = (q, v) => (sd === 0 ? Math.max(Math.min(v, q[0]), q[1]) : Math.min(Math.max(v, q[0]), q[1]));
          const m1 = cl(q1, e), m2 = cl(q2, e); piece(q1[0], m1, q2[0], m2, RA[(k1 >> 3) & 1], 0.04); piece(m1, q1[1], m2, q2[1], GV, 0.07); }
      }
    }
  }
  // séparation entre la piste et la voie des stands : piles de pneus (karting), bottes de paille (tondeuses), muret de béton (circuits)
  const dv = Barriers.dividerSpan && Barriers.dividerSpan();
  if (dv) {
    const GR = rgb(0xc9ccd2), GRD = rgb(0x9a9ea6);
    for (let s = dv.s0; s < dv.s1; s += dv.mat === 'wall' ? 2 : dv.mat === 'hay' ? 1.15 : 0.86) {
      const sw = Track.wrap(s); Track.frame(sw, f); const x = f.x + f.lx * dv.lat, z = f.z + f.lz * dv.lat, y0 = Track.heightAt(f.bank, dv.lat);
      if (dv.mat === 'tyre') tyreStack(x, y0, z, ((s / 6) | 0) & 1 ? WH : RED);
      else if (dv.mat === 'hay') Paille.bale(B, x, y0, z, Math.atan2(f.lx, f.lz), Math.round(s * 7), true);
      else { const s2 = Track.wrap(Math.min(dv.s1, s + 2)), a = dv.lat - dv.half, b = dv.lat + dv.half, H = 0.9, col = ((s / 8) | 0) & 1 ? GR : GRD;
        B.quad(P(sw, a, 0), P(sw, a, H), P(s2, a, H), P(s2, a, 0), col, [-f.lx, 0, -f.lz]); B.quad(P(sw, a, H), P(sw, b, H), P(s2, b, H), P(s2, a, H), GR, [0, 1, 0]); B.quad(P(sw, b, 0), P(s2, b, 0), P(s2, b, H), P(sw, b, H), col, [f.lx, 0, f.lz]); }
    }
  }
}
