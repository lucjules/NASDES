'use strict';
/* =====================================================================
   3. CIRCUITS — piste décrite par une suite de segments (droites et arcs, virages à gauche OU à droite), sens de course fixe.
   Repère : x, z au sol, y vers le haut. Cap θ : avant = (sin θ, cos θ), gauche = (cos θ, −sin θ).
   Coordonnée curviligne s : s = 0 sur la ligne d'arrivée, au milieu de la PREMIÈRE ligne droite (celle des stands).
   Écart latéral `lat` : positif vers la GAUCHE.
   Les positions sont calculées analytiquement segment par segment (aucun échantillonnage) : `frame` (abscisse → point) et `project` (point → abscisse + écart).
   ===================================================================== */
const TRACKS = {
  short: {
    id: 'short', name: 'Short track', width: 22, bankDeg: 6, bankRamp: 60, apron: 4, apronOuter: 0, wallGap: 1, infield: 36, lapEst: 25, speedGoal: 58,
    segs: [['S', 260], ['A', 180, 100, 1], ['S', 260], ['A', 180, 100, 1]]
  },
  inter: {
    id: 'inter', name: 'Ovale moyen', width: 24, bankDeg: 8, bankRamp: 160, apron: 4, apronOuter: 0, wallGap: 1, infield: 44, lapEst: 35.5, speedGoal: 76.4,
    segs: [['S', 520], ['A', 180, 200, 1], ['S', 520], ['A', 180, 200, 1]]
  },
  super: {
    id: 'super', name: 'Superspeedway', width: 26, bankDeg: 12, bankRamp: 230, apron: 4, apronOuter: 0, wallGap: 1, infield: 50, lapEst: 55, speedGoal: 78,
    segs: [['S', 900], ['A', 180, 320, 1], ['S', 900], ['A', 180, 320, 1]]
  },
  roval: {      // ovale à double chicane sur la ligne arrière : virages à gauche ET à droite, bas-côtés herbeux des deux côtés
    id: 'roval', name: 'Roval', width: 22, bankDeg: 0, bankRamp: 1, apron: 5, apronOuter: 5, wallGap: 5, infield: 44, lapEst: 39, speedGoal: 66,
    segs: [['S', 520], ['A', 180, 170, 0], ['S', 105.725], ['A', -40, 120, 0], ['A', 80, 120, 0], ['A', -40, 120, 0], ['S', 105.725], ['A', 180, 170, 0]]
  }
};
Object.assign(TRACKS, {
  dirt: {       // ovale en terre battue : peu d'adhérence, on conduit en glisse
    id: 'dirt', name: 'Terre battue', width: 20, bankDeg: 9, bankRamp: 50, apron: 3, apronOuter: 0, wallGap: 1, infield: 30, lapEst: 24.5, speedGoal: 44, surface: 'dirt', gripK: 0.66,
    segs: [['S', 270], ['A', 180, 85, 1], ['S', 270], ['A', 180, 85, 1]]
  },
  tri: {        // tri-ovale : ligne droite des stands brisée, virages 1-2 et 3-4 différents
    id: 'tri', name: 'Tri-ovale', width: 26, bankDeg: 14, bankRamp: 200, apron: 4, apronOuter: 0, wallGap: 1, infield: 50, lapEst: 48.4, speedGoal: 79,
    segs: [['S', 520], ['A', 18, 587, 0], ['S', 211.485], ['A', 162, 206, 1], ['S', 965.87], ['A', 180, 248, 1], ['S', 127]]
  },
  eight: {      // circuit en 8 : deux boucles et un croisement au milieu
    id: 'eight', name: 'Circuit en 8', width: 20, bankDeg: 0, bankRamp: 1, apron: 3, apronOuter: 3, wallGap: 2, infield: 40, lapEst: 51, speedGoal: 52, cross: true, noLake: true,
    segs: [['S', 290], ['A', -135, 80, 0], ['S', 570.122], ['A', 135, 80, 0], ['S', 290], ['A', 135, 80, 0], ['S', 570.122], ['A', -135, 80, 0]]
  },
  road: {       // circuit routier : virage 1 serré, enchaînement rapide, chicane, épingle
    id: 'road', name: 'Circuit routier', width: 18, bankDeg: 0, bankRamp: 1, apron: 5, apronOuter: 5, wallGap: 6, infield: 30, lapEst: 59.6, speedGoal: 62,
    segs: [['S', 600], ['A', 90, 50, 0], ['S', 300], ['A', -35, 110, 0], ['A', 35, 110, 0], ['S', 200], ['A', 90, 70, 0], ['S', 378.373], ['A', -40, 55, 0], ['A', 80, 55, 0], ['A', -40, 55, 0], ['S', 150], ['A', 90, 40, 0], ['S', 616.187], ['A', 90, 90, 0]]
  }
});
const TRACK_ORDER = ['short', 'inter', 'super', 'roval', 'dirt', 'tri', 'eight', 'road'];

const Track = (() => {
  let segs = [], def = null, HW = 12, bankMax = 0, bankRamp = 1;
  const O = {};
  const norm2pi = (a) => { a %= TAU; return a < 0 ? a + TAU : a; };

  /* paramètres des stands pour cette piste : une boîte par voiture sur la première ligne droite, bretelles d'entrée et de sortie aux extrémités de la droite */
  function makePit(L, R1) {
    const half = L / 2, count = CFG.race.cars, gap = clamp((L - 2 * 45 - 40) / count, 6, 9), ramp = clamp(half * 0.35, 40, 92);
    const stall0 = -count * gap / 2, entryS = -half - 2, exitS = half + 2;
    return { count, gap, stall0, entryS, laneStart: entryS + ramp, laneEnd: stall0 + (count - 1) * gap + 20, exitS, endS: exitS + 68, takeS: -(half + Math.PI * R1 * 0.48) };
  }

  function configure(d) {
    def = d; const W = d.width; HW = W / 2; bankMax = d.bankDeg * Math.PI / 180; bankRamp = d.bankRamp;
    // construction des segments à partir de (0,0), cap est ; recentrage ensuite
    segs = []; let x = 0, z = 0, th = Math.PI / 2, u = 0, R1 = 0;
    for (const sd of d.segs) {
      if (sd[0] === 'S') { segs.push({ t: 'S', len: sd[1], u0: u, x0: x, z0: z, th0: th, d: 0, R: Infinity, banked: false }); x += Math.sin(th) * sd[1]; z += Math.cos(th) * sd[1]; u += sd[1]; }
      else {
        const dir = sd[1] >= 0 ? 1 : -1, R = sd[2], len = Math.abs(sd[1]) * Math.PI / 180 * R, th1 = th + dir * Math.abs(sd[1]) * Math.PI / 180;
        segs.push({ t: 'A', len, u0: u, x0: x, z0: z, th0: th, d: dir, R, banked: !!sd[3] && dir > 0, bk: sd[3] > 1 ? sd[3] * Math.PI / 180 : bankMax });          // sd[3] > 1 : relèvement propre à ce virage, en degrés (éditeur)
        x += -dir * R * (Math.cos(th1) - Math.cos(th)); z += dir * R * (Math.sin(th1) - Math.sin(th)); th = th1; u += len; if (!R1) R1 = R;
      }
    }
    O.closeErr = Math.hypot(x, z) + Math.abs(normAngle(th - Math.PI / 2)) * 100;          // boucle fermée : doit rester ~0
    let x0 = 0, z0 = 0, xmin = 1e9, xmax = -1e9, zmin = 1e9, zmax = -1e9; const tmp = {};
    O.total = u; O.halfL = d.segs[0][1] / 2;
    for (let s = 0; s < u; s += 1) { frameRaw(s, tmp); xmin = Math.min(xmin, tmp.x); xmax = Math.max(xmax, tmp.x); zmin = Math.min(zmin, tmp.z); zmax = Math.max(zmax, tmp.z); }
    const cx = Math.round((xmin + xmax)) / 2, cz = Math.round((zmin + zmax)) / 2;        // centre de la boîte englobante arrondi au demi-mètre (les ovales symétriques retombent exactement sur 0)
    for (const sg of segs) { sg.x0 -= cx; sg.z0 -= cz; if (sg.t === 'A') { sg.cx = sg.x0 + Math.cos(sg.th0) * sg.R * sg.d; sg.cz = sg.z0 - Math.sin(sg.th0) * sg.R * sg.d; } }
    segBoxes();
    // dimensions publiques
    O.def = d; O.id = d.id; O.W = W; O.HW = HW; O.bankMax = segs.reduce((m, q) => (q.banked ? Math.max(m, q.bk) : m), bankMax); O.R1 = R1; O.cx = cx; O.cz = cz;
    O.apronLat = HW + d.apron; O.wallLat = -(HW + d.wallGap + d.apronOuter); O.infLat = HW + d.infield; O.apronOuterLat = d.apronOuter ? -(HW + d.apronOuter) : -HW;
    O.L = d.segs[0][1]; O.R = R1; O.turnLen = Math.PI * R1;
    // stands : principale devant les stands, petites tribunes à l'extérieur des virages à gauche banqués et au milieu de la ligne arrière
    O.stands = [[-Math.min(240, O.halfL - 20), Math.min(240, O.halfL - 20), 9]];
    for (const sg of segs) if (sg.t === 'A' && sg.banked) O.stands.push([sg.u0 - O.halfL + sg.len * 0.12, sg.u0 - O.halfL + sg.len * 0.88, 5]);
    const back = segs.filter((q) => q.t === 'S')[1]; if (back && d.id !== 'roval' && !d.cross && !d.bridge) O.stands.push([back.u0 - O.halfL + back.len * 0.3, back.u0 - O.halfL + back.len * 0.7, 5]);
    O.pit = makePit(O.L, R1); d.len = u;
    O.gripK = d.gripK || 1; O.dirt = d.surface === 'dirt'; O.cross = null; O.bridge = null;
    if (d.cross || d.bridge) {                                                       // croisement : abscisses des deux passages au même point
      const a = {}, b = {}, n = Math.ceil(u / 3); let best = null;          // (j < i + n - 30 : la fin du tour n'est pas un croisement avec son début)
      for (let i = 0; i < n; i++) { frame(i * 3, a); for (let j = i + 30; j < Math.min(n, i + n - 30); j++) { frame(j * 3, b); const dd = (a.x - b.x) ** 2 + (a.z - b.z) ** 2; if (dd < 9 && (!best || dd < best.d)) best = { d: dd, sA: i * 3, sB: j * 3, x: a.x, z: a.z }; } }
      if (best && d.bridge) {                                                        // pont (OVALIA 5) : une branche passe au-dessus de l'autre, plus de croisement à plat
        const bd = d.bridge, upB = bd.up === 'B', fa = {}, fb = {}; frame(best.sA, fa); frame(best.sB, fb);
        const ang = Math.abs(Math.asin(clamp(Math.sin(fa.th - fb.th), -1, 1)));
        O.bridge = { sUp: wrapS(upB ? best.sB : best.sA), sLow: wrapS(upB ? best.sA : best.sB), x: best.x, z: best.z, H: bd.h || 8, flat: Math.max(bd.flat || 40, bridgeFlat(-O.wallLat, O.apronLat, ang)), ramp: bd.ramp || 120, ang };
      } else if (best) O.cross = [{ sA: wrapS(best.sA), sB: wrapS(best.sB), x: best.x, z: best.z }];
    }
    Object.assign(CFG.pit, O.pit);
    buildElev(d);
    return O;
  }
  /* partie plate d'un pont : assez longue pour enjamber la route du dessous et ses murs, même en biais (wo : mur extérieur, wi : bas-côté intérieur) */
  function bridgeFlat(wo, wi, ang) { const sn = Math.max(0.35, Math.sin(ang)), tn = Math.max(0.37, Math.tan(ang)), Wc = wo + wi + 3.3, Wd = wo + wi + 0.9; return Math.ceil(0.5 * Wc / sn + 0.5 * Wd / tn + 6); }
  O.bridgeFlat = bridgeFlat;
  /* relief (OVALIA 2) : collines douces (gaussiennes) et bosses courtes, en mètres selon s ; la ligne droite des stands reste plate */
  let EL = null, ELn = 0, BUMPS = [];
  function buildElev(d) {
    const hills = d.hills || [], bumps = d.bumps || [], prof = d.prof || [], T = O.total; O.hasRelief = hills.length + bumps.length + prof.length > 0; EL = null; BUMPS = [];
    if (!O.hasRelief) return;
    ELn = Math.ceil(T); EL = new Float32Array(ELn + 1); const flat = O.halfL + 25, dist = (a, b) => { let x = Math.abs(a - b) % T; return x > T / 2 ? T - x : x; };
    for (const [u, a] of bumps) { const s = u * T, sw = s > T / 2 ? s - T : s; if (Math.abs(sw) > flat) BUMPS.push({ s, a }); }
    for (let i = 0; i <= ELn; i++) {
      const sw = i > T / 2 ? i - T : i, m = smooth01((Math.abs(sw) - flat) / 140); let h = 0;
      for (const [u, hh, w] of hills) { const sg = w * T, dd = dist(i, u * T); h += hh * Math.exp(-0.5 * (dd / sg) * (dd / sg)); }
      if (prof.length) h += profAt(prof, i, T);          // hauteur point par point (éditeur 2D)
      h *= m; for (const b of BUMPS) { const dd = dist(i, b.s); if (dd < 4) h += b.a * 0.5 * (1 + Math.cos(Math.PI * dd / 4)); }
      EL[i] = h;
    }
    if (O.bridge) {          // pont sur un circuit en relief : au croisement, les deux routes partent du même sol (le pont fait seul la différence de hauteur ; le décor posé d'après la carte du sol ne sait pas sur quelle branche il est)
      const B = O.bridge, ix = (q) => Math.min(ELn, Math.max(0, Math.round(q))), hA = EL[ix(B.sUp)], hB = EL[ix(B.sLow)], mid = (hA + hB) / 2;
      for (const [c, h0] of [[B.sUp, hA], [B.sLow, hB]]) for (let i = 0; i <= ELn; i++) { const dd = dist(i, c); if (dd >= 220) continue; const sw = i > T / 2 ? i - T : i; EL[i] += (mid - h0) * (1 - smooth01((dd - 50) / 170)) * smooth01((Math.abs(sw) - flat) / 140); }
    }
  }
  /* profil [u, h] (u de 0 à 1 le long du tour, trié) : on passe d'un point au suivant en douceur (cosinus), en bouclant */
  function profAt(P, i, T) {
    const u = i / T, n = P.length; if (n === 1) return P[0][1];
    let k = n - 1; for (let j = 0; j < n; j++) if (P[j][0] <= u) k = j;
    const a = P[k], b = P[(k + 1) % n], ua = a[0], ub = b[0] <= ua ? b[0] + 1 : b[0], uu = u < ua ? u + 1 : u;
    const f = clamp((uu - ua) / Math.max(1e-6, ub - ua), 0, 1); return a[1] + (b[1] - a[1]) * (1 - Math.cos(Math.PI * f)) / 2;
  }
  O.reliefAt = (s) => { if (!EL) return 0; const u = ((s % O.total) + O.total) % O.total, i = Math.floor(u), f = u - i; return EL[i] + (EL[Math.min(i + 1, ELn)] - EL[i]) * f; };
  /* pont : la branche du dessus monte en douceur (cosinus) sur `ramp` mètres, reste à H mètres sur ±flat autour du croisement, puis redescend */
  O.bridgeLift = (s) => { const B = O.bridge; if (!B) return 0; const d = Math.abs(O.wrapDelta(s, B.sUp)); return d <= B.flat ? B.H : d >= B.flat + B.ramp ? 0 : B.H * 0.5 * (1 + Math.cos(Math.PI * (d - B.flat) / B.ramp)); };
  O.elevAt = (s) => (EL ? O.reliefAt(s) : 0) + (O.bridge ? O.bridgeLift(s) : 0);
  O.slopeAt = (s) => (EL || O.bridge ? (O.elevAt(s + 1.5) - O.elevAt(s - 1.5)) / 3 : 0);
  /* le relief ou un pont : la hauteur de la route varie le long du tour */
  O.raised = () => O.hasRelief || !!O.bridge;
  /* hauteur du pont à poser directement par un constructeur, seulement là où le relevage d'après coup (bridgeLiftWorld) ne saurait pas choisir la branche */
  O.bridgeY = (s, x, z) => { if (!O.bridge) return 0; const l = O.bridgeLift(s); return l > 0 && O.bridgeZone(x, z) ? l : 0; };
  /* près du pont, là où les deux routes se superposent vues du ciel (rayon r en plus de la largeur des murs) */
  /* (là où les deux bandes |écart| ≤ W se recoupent : un losange de demi-diagonale W / sin(angle / 2)) */
  O.bridgeZone = (x, z, r) => { const B = O.bridge; if (!B) return false; const R = Math.max(-O.wallLat + 0.3, O.apronLat + 2) / Math.sin(Math.max(0.35, B.ang || 1.57) / 2) + 6 + (r || 0); return (x - B.x) * (x - B.x) + (z - B.z) * (z - B.z) < R * R; };
  O.bumpAt = (s) => { let m = 0; for (const b of BUMPS) { let x = Math.abs(s - b.s) % O.total; if (x > O.total / 2) x = O.total - x; if (x < 4) m = Math.max(m, b.a * (1 - x / 4)); } return m; };
  O.hasRelief = false;

  /* profil du devers le long d'un arc banqué */
  const bankAt = (sg, t) => (sg.banked ? sg.bk * smooth01(t / bankRamp) * smooth01((sg.len - t) / bankRamp) : 0);

  function segAt(uu) {                                   // segment contenant l'abscisse curviligne uu ∈ [0, total)
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (segs[mid].u0 <= uu) lo = mid; else hi = mid - 1; }
    return segs[lo];
  }
  function evalSeg(sg, t, o) {                           // point à la distance t le long du segment
    if (sg.t === 'S') { o.th = sg.th0; o.x = sg.x0 + Math.sin(sg.th0) * t; o.z = sg.z0 + Math.cos(sg.th0) * t; o.bank = 0; }
    else {
      const th = sg.th0 + sg.d * t / sg.R;
      o.th = th; o.x = sg.x0 - sg.d * sg.R * (Math.cos(th) - Math.cos(sg.th0)); o.z = sg.z0 + sg.d * sg.R * (Math.sin(th) - Math.sin(sg.th0)); o.bank = bankAt(sg, t);
    }
    o.lx = Math.cos(o.th); o.lz = -Math.sin(o.th);
    return o;
  }
  function frameRaw(s, o) { let uu = s % O.total; if (uu < 0) uu += O.total; const sg = segAt(uu); return evalSeg(sg, uu - sg.u0, o); }
  /* abscisse s -> point de l'axe : o.{x,z,th,lx,lz,bank} (lx,lz = vecteur unitaire vers la gauche) */
  function frame(s, o) { let uu = (s + O.halfL) % O.total; if (uu < 0) uu += O.total; const sg = segAt(uu); return evalSeg(sg, uu - sg.u0, o); }

  /* position monde -> coordonnées piste : o.{s,lat,th,lx,lz,bank} (segment le plus proche)
     Refonte R0 : même résultat, au bit près, que l'ancienne boucle sur tous les segments (gardée en `projectRef` pour les tests),
     mais on commence par le segment de l'indice `hint` (là où était la voiture) et on saute les segments dont la boîte englobante
     est déjà plus loin que le meilleur candidat. Égalité de distance : le segment de plus petit indice gagne, comme avant. */
  const _e = { x: 0, z: 0, th: 0, lx: 0, lz: 0, bank: 0 }, _e2 = { x: 0, z: 0, th: 0, lx: 0, lz: 0, bank: 0 };
  /* boîte englobante de chaque segment, élargie d'une marge (arcs échantillonnés tous les 2° + flèche maximale) */
  function segBoxes() {
    const p = {};
    segs.forEach((sg, i) => { sg.i = i; });
    for (const sg of segs) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      const n = sg.t === 'S' ? 1 : Math.max(1, Math.ceil(sg.len / sg.R / (Math.PI / 90)));
      for (let k = 0; k <= n; k++) { evalSeg(sg, sg.len * k / n, p); if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.z < z0) z0 = p.z; if (p.z > z1) z1 = p.z; }
      const m = 0.01 + (sg.t === 'S' ? 0 : sg.R * (1 - Math.cos(sg.len / sg.R / n / 2)));
      sg.bx0 = x0 - m; sg.bx1 = x1 + m; sg.bz0 = z0 - m; sg.bz1 = z1 + m;
    }
  }
  let _t = 0, _hu = -1;
  /* filtre des circuits en 8 / à pont (inchangé) : true si le segment est loin de la branche de l'indice */
  function farFromHint(sg) { let du = _hu - sg.u0; if (du < 0) du += O.total; let de = sg.u0 + sg.len - _hu; if (de < 0) de += O.total; return du > sg.len + 150 && de > sg.len + 150; }
  /* distance² exacte du point au segment (mêmes calculs que l'ancienne boucle) ; t dans _t ; pour un arc, le point est dans `e` */
  function segD2(sg, x, z, e) {
    if (sg.t === 'S') {
      let t = (x - sg.x0) * Math.sin(sg.th0) + (z - sg.z0) * Math.cos(sg.th0); t = t < 0 ? 0 : t > sg.len ? sg.len : t; _t = t;
      const px = sg.x0 + Math.sin(sg.th0) * t, pz = sg.z0 + Math.cos(sg.th0) * t; return (x - px) * (x - px) + (z - pz) * (z - pz);
    }
    const vx = x - sg.cx, vz = z - sg.cz, thp = sg.d > 0 ? Math.atan2(vz, -vx) : Math.atan2(-vz, vx);          // cap dont la radiale passe par le point
    let ph = sg.d > 0 ? norm2pi(thp - sg.th0) : norm2pi(sg.th0 - thp); const max = sg.len / sg.R;
    if (ph > max) ph = ph - max < TAU - ph ? max : 0;                                                           // hors de l'arc : extrémité la plus proche
    const t = ph * sg.R; _t = t; evalSeg(sg, t, e); return (x - e.x) * (x - e.x) + (z - e.z) * (z - e.z);
  }
  function finish(x, z, o, bsg, bt, e) {
    o.lat = (x - e.x) * e.lx + (z - e.z) * e.lz; o.th = e.th; o.lx = e.lx; o.lz = e.lz; o.bank = e.bank;
    let s = bsg.u0 + bt - O.halfL; s %= O.total; if (s < 0) s += O.total; o.s = s;
    return o;
  }
  function project(x, z, o, hint) {
    const okHint = hint != null && isFinite(hint);
    _hu = (O.cross || O.bridge) && okHint ? ((hint + O.halfL) % O.total + O.total) % O.total : -1;     // circuit en 8 : on reste sur la branche où l'on était
    let bd = 1e18, bt = 0, bi = -1, be = _e, se = _e2;          // be : point de l'arc retenu ; se : brouillon
    if (okHint) {                                                // 1) segment de l'indice : une bonne borne tout de suite
      let uu = (hint + O.halfL) % O.total; if (uu < 0) uu += O.total;
      const sg = segAt(uu), i = sg.i;
      if (_hu < 0 || !farFromHint(sg)) { bd = segD2(sg, x, z, be); bt = _t; bi = i; }
    }
    for (let i = 0; i < segs.length; i++) {                      // 2) les autres, en sautant ceux dont la boîte est trop loin
      if (i === bi) continue;
      const sg = segs[i];
      if (_hu >= 0 && farFromHint(sg)) continue;
      const dx = x < sg.bx0 ? sg.bx0 - x : x > sg.bx1 ? x - sg.bx1 : 0, dz = z < sg.bz0 ? sg.bz0 - z : z > sg.bz1 ? z - sg.bz1 : 0;
      if (dx * dx + dz * dz > bd) continue;
      const d2 = segD2(sg, x, z, se);
      if (d2 < bd || (d2 === bd && i < bi)) { bd = d2; bt = _t; bi = i; const tmp = be; be = se; se = tmp; }
    }
    const bsg = segs[bi];
    if (bsg.t === 'S') evalSeg(bsg, bt, be);                    // arc : `be` contient déjà evalSeg(bsg, bt)
    return finish(x, z, o, bsg, bt, be);
  }
  /* ancienne version, gardée telle quelle pour vérifier l'égalité (tools/harness, refonte R0) */
  function projectRef(x, z, o, hint) {
    let bd = 1e18, bt = 0, bsg = null;
    const hu = (O.cross || O.bridge) && hint != null && isFinite(hint) ? ((hint + O.halfL) % O.total + O.total) % O.total : -1;
    for (let i = 0; i < segs.length; i++) {
      const sg = segs[i]; let t, d2;
      if (hu >= 0) { let du = hu - sg.u0; if (du < 0) du += O.total; let de = sg.u0 + sg.len - hu; if (de < 0) de += O.total; if (du > sg.len + 150 && de > sg.len + 150) continue; }
      if (sg.t === 'S') {
        t = (x - sg.x0) * Math.sin(sg.th0) + (z - sg.z0) * Math.cos(sg.th0); t = t < 0 ? 0 : t > sg.len ? sg.len : t;
        const px = sg.x0 + Math.sin(sg.th0) * t, pz = sg.z0 + Math.cos(sg.th0) * t; d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
      } else {
        const vx = x - sg.cx, vz = z - sg.cz, thp = sg.d > 0 ? Math.atan2(vz, -vx) : Math.atan2(-vz, vx);
        let ph = sg.d > 0 ? norm2pi(thp - sg.th0) : norm2pi(sg.th0 - thp); const max = sg.len / sg.R;
        if (ph > max) ph = ph - max < TAU - ph ? max : 0;
        t = ph * sg.R; evalSeg(sg, t, _e2); d2 = (x - _e2.x) * (x - _e2.x) + (z - _e2.z) * (z - _e2.z);
      }
      if (d2 < bd) { bd = d2; bt = t; bsg = sg; }
    }
    evalSeg(bsg, bt, _e2);
    return finish(x, z, o, bsg, bt, _e2);
  }

  /* hauteur du revêtement : pivot sur le bord intérieur (y = 0), l'extérieur monte avec le devers */
  O.heightAt = (bank, lat) => (HW - clamp(lat, -HW, HW)) * Math.tan(bank);
  /* 0 asphalte · 1 accotement · 2 herbe (des deux côtés si la piste a un bas-côté extérieur) */
  O.surfaceAt = (lat) => (lat > O.apronLat ? 2 : lat > HW ? 1 : (def.apronOuter && lat < -HW) ? (lat < O.apronOuterLat ? 2 : 1) : 0);
  O.wrap = (s) => { s %= O.total; return s < 0 ? s + O.total : s; };
  function wrapS(s) { return O.wrap(s); }
  /* près du croisement (abscisse s dans la convention de frame), dans une fenêtre de d mètres ; branch : 'A', 'B' ou les deux */
  /* un point du décor tombe-t-il sur l'autre branche du circuit en 8 ? (projection globale loin de s) */
  const _oq = {};
  O.onOtherRoad = (x, z, s, m) => { if (!O.cross) return false; project(x, z, _oq); return Math.abs(O.wrapDelta(_oq.s, s)) > 60 && Math.abs(_oq.lat) < HW + (m || 3); };
  O.nearCross = (s, d, branch) => { if (!O.cross) return false; for (const c of O.cross) { if (branch !== 'B' && Math.abs(O.wrapDelta(s, c.sA)) < d) return true; if (branch !== 'A' && Math.abs(O.wrapDelta(s, c.sB)) < d) return true; } return false; };
  O.sSigned = (s) => { s = O.wrap(s); return s > O.total / 2 ? s - O.total : s; };      // abscisse signée : négative juste avant la ligne
  /* la dalle des stands (voie, boîtes, bretelles) est du béton : adhérence normale */
  O.inPit = (s, lat) => { if (lat <= O.apronLat || lat >= CFG.pit.slabOut) return false; const ss = O.sSigned(s); return ss > CFG.pit.entryS - 2 && ss < CFG.pit.exitS + 2; };
  /* rayon effectif du virage à l'abscisse s pour un couloir d'écart lat (Infinity en ligne droite) : un virage à gauche raccourcit le rayon à l'intérieur (lat > 0), un virage à droite l'allonge */
  O.cornerRadius = (s, lat) => { let uu = (s + O.halfL) % O.total; if (uu < 0) uu += O.total; const sg = segAt(uu); return sg.t === 'S' ? Infinity : sg.R - sg.d * lat; };
  O.radiusAt = (s) => O.cornerRadius(s, 0);
  O.curvAt = (s) => { let uu = (s + O.halfL) % O.total; if (uu < 0) uu += O.total; const sg = segAt(uu); return sg.t === 'S' ? 0 : sg.d / sg.R; };          // courbure signée de l'axe (1/m, > 0 = à gauche ; lot 7)
  O.bankAtS = (s) => { let uu = (s + O.halfL) % O.total; if (uu < 0) uu += O.total; const sg = segAt(uu); return sg.t === 'S' ? 0 : bankAt(sg, uu - sg.u0); };          // dévers à l'abscisse s (plan 2027 : mode Réaliste)
  O.wrapDelta = (a, b) => { let d = a - b; if (d > O.total / 2) d -= O.total; else if (d < -O.total / 2) d += O.total; return d; };
  O.frame = frame; O.project = project; O.projectRef = projectRef; O.configure = configure;
  return O;
})();
Track.configure(TRACKS.inter);
