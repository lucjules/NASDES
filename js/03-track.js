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
    rails: { kind: 'wall', near: 5, run: 'asphalt', depth: 14 },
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
    rails: { kind: 'armco', near: 6, run: 'gravel', depth: 22 },
    segs: [['S', 600], ['A', 90, 50, 0], ['S', 300], ['A', -35, 110, 0], ['A', 35, 110, 0], ['S', 70], ['A', 90, 200, 0], ['S', 248.373], ['A', -40, 55, 0], ['A', 80, 55, 0], ['A', -40, 55, 0], ['S', 150], ['A', 90, 40, 0], ['S', 616.187], ['A', 90, 90, 0]]          // audit 8, lot C : le virage 6 passe de 70 à 200 m de rayon (même sommet, lignes droites voisines raccourcies : tools/audit/elargir.js)
  }
});
const TRACK_ORDER = ['short', 'inter', 'super', 'roval', 'dirt', 'tri', 'eight', 'road'];

const Track = (() => {
  let segs = [], def = null, HW = 12, bankMax = 0, bankRamp = 1, MARGE = 150;          // MARGE : circuits qui se croisent ou à étages, distance (m) au-delà de laquelle un segment n'est plus la suite de celui où l'on roule
  const O = {};
  const norm2pi = (a) => { a %= TAU; return a < 0 ? a + TAU : a; };

  /* paramètres des stands pour cette piste : une boîte par voiture sur la première ligne droite, bretelles d'entrée et de sortie aux extrémités de la droite */
  function makePit(L, R1) {
    const half = L / 2, count = CFG.race.cars, gap = clamp((L - 2 * 45 - 40) / count, 6, 9), ramp = clamp(half * 0.35, 40, 92);
    const stall0 = -count * gap / 2, entryS = -half - 2, exitS = half + 2;
    return { count, gap, stall0, entryS, laneStart: entryS + ramp, laneEnd: stall0 + (count - 1) * gap + 20, exitS, endS: exitS + 68, takeS: -(half + Math.PI * R1 * 0.48) };
  }

  /* audit 8 (lot C) : raccordements progressifs. Sur un vrai circuit, la courbure monte peu à peu (courbe de raccordement, ou clothoïde) :
     sur 20 m environ pour une épingle, 60 à 80 m pour une courbe rapide. Avant, chaque virage était un arc de cercle posé au bout d'une ligne
     droite : le rayon était atteint d'un coup, et le volant devait passer de 0 au braquage du virage en un mètre. Ici, chaque saut de
     courbure (ligne droite → virage, virage → virage) devient une rampe linéaire centrée sur la jonction ; les rampes voisines s'ajoutent
     (dans un S serré, la courbure passe d'un côté à l'autre d'un seul trait), ce qui garde exactement l'angle de chaque virage. Le profil
     est découpé en petits arcs (de 1,5 à 5 m ; entre deux arcs voisins, pas plus d'écart de courbure qu'un rayon de 400 m quand la
     place le permet). Une ligne droite trop courte
     pour séparer deux rampes fait partie du virage. Le groupe de virages entre deux vraies lignes droites est ensuite agrandi ou réduit
     d'un rien (rayons × f) et ces deux lignes droites raccourcies (A, B) pour retomber exactement sur elles : le circuit reste fermé et garde
     sa forme, à 1 ou 2 m près. Restent tels quels : les virages relevés (ovales) et les tracés marqués noEase.
     Track.ease = false coupe tout (bancs : comparer avant / après). */
  const EASE = { on: true, step: 5, minStep: 1.5, dkStep: 1 / 400 };
  const easeLen = (dk) => (Math.abs(dk) < 1 / 3000 ? 0 : clamp(8 + 0.45 / Math.abs(dk), 12, 80));
  const segLenOf = (q) => (q[0] === 'S' ? q[1] : Math.abs(q[1]) * Math.PI / 180 * q[2]);
  const kOf = (q) => (q[0] === 'S' ? 0 : (q[1] >= 0 ? 1 : -1) / q[2]);
  /* renvoie { list, a0, eased } : la liste construite, et de combien le début de la ligne droite des stands a reculé (sa rampe d'arrivée) */
  function easeSegs(d) {
    const src = d.segs, n = src.length, ident = { list: src, a0: 0, eased: false };
    if (!EASE.on || d.noEase || n < 3 || src[0][0] !== 'S') return ident;
    /* vraies lignes droites : la ligne des stands, et celles assez longues pour séparer les rampes de leurs deux bouts */
    const isS = (i) => src[i][0] === 'S', K = src.map(kOf), sIdx = [];
    for (let i = 0; i < n; i++) {
      if (!isS(i)) continue;
      const kp = K[(i + n - 1) % n], kn = K[(i + 1) % n];
      if (i === 0 || src[i][1] >= 0.5 * (easeLen(kp) + easeLen(kn))) sIdx.push(i);
    }
    const len = src.map(segLenOf), trimS = new Array(n).fill(0), trimE = new Array(n).fill(0), repl = new Array(n).fill(null);
    for (let m = 0; m < sIdx.length; m++) {
      const ia = sIdx[m], ib = sIdx[(m + 1) % sIdx.length], ps = [];
      for (let i = (ia + 1) % n; i !== ib; i = (i + 1) % n) ps.push(i);
      if (!ps.some((i) => !isS(i)) || ps.some((i) => src[i][3])) continue;          // pas de virage, ou virage relevé (ovales) : on n'y touche pas
      const g = easeGroup(ps.map((i) => src[i]), len[ia], len[ib]);
      if (!g) continue;
      trimE[ia] += g.A; trimS[ib] += g.B; repl[ps[0]] = { el: g.el, ps };
    }
    if (!repl.some(Boolean)) return ident;
    for (const i of sIdx) { const L = len[i] - trimS[i] - trimE[i]; if (L < Math.max(4, 0.1 * len[i])) return ident; }          // une ligne droite mangée : on renonce (sécurité)
    const list = [], skip = new Set(), inS = new Set(sIdx);
    for (let i = 0; i < n; i++) {
      if (inS.has(i)) { list.push(['S', len[i] - trimS[i] - trimE[i]]); continue; }
      if (repl[i]) { list.push(...repl[i].el); for (const k of repl[i].ps) skip.add(k); continue; }
      if (!skip.has(i)) list.push(src[i]);
    }
    return { list, a0: trimS[0], eased: true };
  }
  /* un groupe de pièces (virages, et courtes lignes droites entre eux) entre deux lignes droites de longueurs sIn et sOut.
     Renvoie { A, B, el } : longueur prise au bout de la ligne droite d'avant, au début de celle d'après, et les éléments du groupe */
  function easeGroup(ps, sIn, sOut) {
    const P = ps.map((q) => ({ k: kOf(q), len: segLenOf(q) })), np = P.length, steps = [];
    let s = 0;
    for (let j = 0; j <= np; j++) {          // sauts de courbure aux jonctions : entrée (0 → k), entre pièces, sortie (k → 0)
      const ka = j ? P[j - 1].k : 0, kb = j < np ? P[j].k : 0;
      if (Math.abs(kb - ka) > 1e-9) {
        let L = easeLen(kb - ka);
        if (j > 0 && P[j - 1].k) L = Math.min(L, 0.8 * P[j - 1].len);
        if (j < np && P[j].k) L = Math.min(L, 0.8 * P[j].len);
        if (j === 0) L = Math.min(L, 0.6 * sIn);
        if (j === np) L = Math.min(L, 0.6 * sOut);
        steps.push({ s, dk: kb - ka, L: L < 4 ? 0 : L });
      }
      if (j < np) s += P[j].len;
    }
    if (steps.every((q) => !q.L)) return null;
    const S0 = steps[0].s - steps[0].L / 2, S1 = steps[steps.length - 1].s + steps[steps.length - 1].L / 2;          // le groupe déborde d'une demi-rampe sur les lignes droites
    const kAt = (x) => { let k = 0; for (const q of steps) k += q.dk * (q.L ? clamp((x - q.s) / q.L + 0.5, 0, 1) : x >= q.s ? 1 : 0); return k; };
    /* profil linéaire par morceaux entre les bouts de rampe ; chaque morceau découpé en arcs de courbure constante (valeur au milieu : l'angle est exact) */
    const knots = [...new Set([S0, S1, ...steps.flatMap((q) => [q.s - q.L / 2, q.s + q.L / 2])])].filter((x) => x >= S0 && x <= S1).sort((a, b) => a - b);
    const el1 = [];
    for (let i = 0; i + 1 < knots.length; i++) {
      const a = knots[i], b = knots[i + 1], l = b - a; if (l < 1e-6) continue;
      const ka = kAt(a + 1e-7), kb = kAt(b - 1e-7), m = Math.abs(kb - ka) < 1e-9 ? 1 : Math.max(1, Math.ceil(l / EASE.step), Math.min(Math.ceil(Math.abs(kb - ka) / EASE.dkStep), Math.floor(l / EASE.minStep)));
      for (let t = 0; t < m; t++) el1.push([l / m, ka + (kb - ka) * (t + 0.5) / m]);
    }
    const disp = (E) => { let x = 0, z = 0, th = 0; for (const [l, k] of E) { if (Math.abs(k) < 1e-12) { x += Math.sin(th) * l; z += Math.cos(th) * l; } else { const th1 = th + k * l, R = 1 / k; x += -R * (Math.cos(th1) - Math.cos(th)); z += R * (Math.sin(th1) - Math.sin(th)); th = th1; } } return { x, z }; };
    const theta = P.reduce((a, q) => a + q.k * q.len, 0), u1x = Math.sin(theta), u1z = Math.cos(theta);
    const D = disp(P.map((q) => [q.len, q.k])), V1 = disp(el1);
    /* le groupe, mis à l'échelle f (longueurs × f, courbures ÷ f : l'angle ne change pas, le déplacement est f × V1), part à A avant la
       jonction d'entrée et doit finir B après celle de sortie : f·V1 − A·u0 − B·u1 = D, u0 = (0, 1). Linéaire en (A, B, F), F = (f − 1) × rayon
       moyen : on prend la plus petite correction (un mètre de A, de B ou de rayon pèse pareil) autour des valeurs naturelles */
    const arcs = P.filter((q) => q.k), Rm = arcs.reduce((a, q) => a + q.len / Math.abs(q.k), 0) / arcs.reduce((a, q) => a + q.len, 0);
    const M = [[0, -u1x, V1.x / Rm], [-1, -u1z, V1.z / Rm]], x0 = [-S0, S1 - s, 0];
    const r = [D.x - V1.x - (M[0][0] * x0[0] + M[0][1] * x0[1] + M[0][2] * x0[2]), D.z - V1.z - (M[1][0] * x0[0] + M[1][1] * x0[1] + M[1][2] * x0[2])];
    /* chicane symétrique (angle total nul, aucun décalage latéral) : la première équation est 0 = 0 ; un rien de régularisation (ε) la neutralise
       au lieu de renoncer (avant, ces chicanes gardaient leurs sauts de courbure) */
    const a0 = M[0][0] ** 2 + M[0][1] ** 2 + M[0][2] ** 2, c0 = M[1][0] ** 2 + M[1][1] ** 2 + M[1][2] ** 2, eps = 1e-7 * (a0 + c0);
    const a = a0 + eps, b = M[0][0] * M[1][0] + M[0][1] * M[1][1] + M[0][2] * M[1][2], c = c0 + eps, det = a * c - b * b;
    if (Math.abs(det) < 1e-12) return null;
    const y0 = (c * r[0] - b * r[1]) / det, y1 = (a * r[1] - b * r[0]) / det, x = x0.map((v, k) => v + M[0][k] * y0 + M[1][k] * y1);
    const [A, B, F] = x, f = 1 + F / Rm;
    if (!(A > -0.3 * sIn && A < 0.45 * sIn && B > -0.3 * sOut && B < 0.45 * sOut && f > 0.8 && f < 1.25)) return null;
    return { A, B, el: el1.map(([l, k]) => (Math.abs(k) < 1e-12 ? ['S', l * f] : ['A', k * l * 180 / Math.PI, f / Math.abs(k), 0])) };
  }
  O.easeSegs = easeSegs;
  Object.defineProperty(O, 'ease', { get: () => EASE.on, set: (v) => { EASE.on = !!v; } });

  /* segments à partir de (0,0), cap est : { sg, x, z, th, u } (fin du tracé : doit retomber sur le départ) */
  function buildSegs(list) {
    const sg = []; let x = 0, z = 0, th = Math.PI / 2, u = 0;
    for (const sd of list) {
      if (sd[0] === 'S') { sg.push({ t: 'S', len: sd[1], u0: u, x0: x, z0: z, th0: th, sn: Math.sin(th), cs: Math.cos(th), d: 0, R: Infinity, banked: false }); x += Math.sin(th) * sd[1]; z += Math.cos(th) * sd[1]; u += sd[1]; }
      else {
        const dir = sd[1] >= 0 ? 1 : -1, R = sd[2], len = Math.abs(sd[1]) * Math.PI / 180 * R, th1 = th + dir * Math.abs(sd[1]) * Math.PI / 180;
        sg.push({ t: 'A', len, u0: u, x0: x, z0: z, th0: th, sn: Math.sin(th), cs: Math.cos(th), d: dir, R, banked: !!sd[3] && dir > 0, bk: sd[3] > 1 ? sd[3] * Math.PI / 180 : bankMax });          // sd[3] > 1 : relèvement propre à ce virage, en degrés (éditeur)
        x += -dir * R * (Math.cos(th1) - Math.cos(th)); z += dir * R * (Math.sin(th1) - Math.sin(th)); th = th1; u += len;
      }
    }
    return { sg, x, z, th, u };
  }
  /* lot C : correspondance entre le tracé d'origine et la piste raccordée. Les repères des circuits (rails, tunnels, rivière, décor,
     relief, zones de terre, tour joker) sont donnés sur le tracé d'origine : chaque point de l'ancien axe, tous les 2 m environ, est
     projeté sur le nouvel axe (recherche locale, vers l'avant : pas de confusion aux croisements des circuits en huit ou à pont).
     O.segPos(i, f) : abscisse depuis la ligne d'arrivée du point à la fraction f du segment i du tracé ; O.sOfU(u) : même chose pour une
     fraction du tour d'origine. Sans raccordement : les formules d'avant, au bit près */
  function easeTable(d, EZ, cx, cz) {
    const dl = d.segs.map(segLenOf), cum = [], Td = dl.reduce((a, b) => (cum.push(a), a + b), 0), h0 = dl[0] / 2;
    const aOf = (i, f) => cum[i] + f * dl[i];
    if (!EZ.eased) { O.segPos = (i, f) => aOf(i, f) - h0; O.sOfU = (uu) => uu * O.total; return; }
    const old = buildSegs(d.segs).sg, N = Math.ceil(Td / 2), tab = new Float32Array(N + 1), p = {}, q = {}, a0 = EZ.a0, step = O.total / N;
    const oldAt = (a) => { a = ((a % Td) + Td) % Td; let lo = 0, hi = old.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (old[m].u0 <= a) lo = m; else hi = m - 1; } return evalSeg(old[lo], a - old[lo].u0, p); };
    let b = 0;
    for (let k = 0; k <= N; k++) {
      oldAt(a0 + k * Td / N); const px = p.x - a0 - cx, pz = p.z - cz;          // l'ancien départ est a0 mètres avant le nouveau, sur la même ligne droite (cap est)
      let t = k ? b + step : b;          // pied du point sur le nouvel axe : on avance le long de la tangente (2 ou 3 pas suffisent)
      for (let it = 0; it < 6; it++) { frameRaw(t, q); const e = (px - q.x) * Math.sin(q.th) + (pz - q.z) * Math.cos(q.th); t += e; if (Math.abs(e) < 0.005) break; }
      if (!(t > b - 1 && t < b + 6)) {          // garde-fou : recherche pas à pas, comme avant
        let bd = 1e18; t = b;
        for (let x = b - 1; x <= b + 6; x += 0.25) { frameRaw(x, q); const dd = (q.x - px) * (q.x - px) + (q.z - pz) * (q.z - pz); if (dd < bd) { bd = dd; t = x; } }
      }
      b = t; tab[k] = b;
    }
    const bOf = (a) => { let r = ((a - a0) % Td + Td) % Td; const t = r / Td * N, k = Math.min(N - 1, Math.floor(t)); let v = tab[k] + (tab[k + 1] - tab[k]) * (t - k); if (a < a0) v -= O.total; return v; };
    O.segPos = (i, f) => bOf(aOf(i, f)) - O.halfL;
    O.sOfU = (uu) => { const s = bOf((((uu * Td + h0) % Td) + Td) % Td) - O.halfL; return ((s % O.total) + O.total) % O.total; };
  }
  /* longueur du tour, notée dans la fiche du circuit. La vignette et la piste la calculent par deux chemins : sur le parking, elles différaient de
     1e-13 m, et l'anti-triche croyait le jeu modifié dès qu'on y roulait (plus rien n'était envoyé en ligne). On garde la première */
  const longueur = (d, u) => { if (!(Math.abs(d.len - u) < 1e-6)) d.len = u; };
  /* l'axe seul d'un circuit, en n points, pour les vignettes des menus (15h-menus.js) : ni relief, ni stands, ni tribunes, et le circuit en cours ne change pas.
     Avant : les 87 circuits étaient construits en entier au démarrage, un quart du temps de lecture du code */
  O.sketch = (d, n) => {
    const EZ = easeSegs(d), B = buildSegs(EZ.list), h = EZ.list[0][1] / 2, o = {}, P = []; longueur(d, B.u);
    for (let i = 0; i < n; i++) { const u = (B.u * i / n + h) % B.u; let k = B.sg.length - 1; while (k > 0 && B.sg[k].u0 > u) k--; evalSeg(B.sg[k], u - B.sg[k].u0, o); P.push([o.x, o.z]); }
    return P;
  };
  function configure(d) {
    def = d; const W = d.width; HW = W / 2; bankMax = d.bankDeg * Math.PI / 180; bankRamp = d.bankRamp;
    // construction des segments à partir de (0,0), cap est ; recentrage ensuite (lot C : depuis la liste avec raccordements)
    let R1 = 0;
    const first = d.segs.find((q) => q[0] === 'A'); if (first) R1 = first[2];          // rayon du premier virage (stands) : celui du tracé, pas d'une rampe
    /* étages (d.etages) : la piste repasse au-dessus d'elle-même tous les 60 m (rampe en hélice). On ne cherche une voiture qu'à 25 m devant et derrière
       elle, et aucun morceau de virage ne fait plus d'un quart de tour */
    O.etages = !!d.etages; MARGE = d.etages ? 25 : 150;
    const EZ = easeSegs(d); if (d.etages) EZ.list = EZ.list.flatMap((q) => { const m = q[0] === 'A' ? Math.ceil(Math.abs(q[1]) / 90 - 1e-6) : 1; return m > 1 ? Array(m).fill([q[0], q[1] / m, q[2], q[3]]) : [q]; });
    const B = buildSegs(EZ.list); segs = B.sg; const x = B.x, z = B.z, th = B.th, u = B.u;
    O.closeErr = Math.hypot(x, z) + Math.abs(normAngle(th - Math.PI / 2)) * 100;          // boucle fermée : doit rester ~0
    let x0 = 0, z0 = 0, xmin = 1e9, xmax = -1e9, zmin = 1e9, zmax = -1e9; const tmp = {};
    O.total = u; O.halfL = EZ.list[0][1] / 2;          // lot C : la ligne droite des stands, raccourcie par ses raccordements
    for (let s = 0; s < u; s += 1) { frameRaw(s, tmp); xmin = Math.min(xmin, tmp.x); xmax = Math.max(xmax, tmp.x); zmin = Math.min(zmin, tmp.z); zmax = Math.max(zmax, tmp.z); }
    const cx = Math.round((xmin + xmax)) / 2, cz = Math.round((zmin + zmax)) / 2;        // centre de la boîte englobante arrondi au demi-mètre (les ovales symétriques retombent exactement sur 0)
    for (const sg of segs) { sg.x0 -= cx; sg.z0 -= cz; if (sg.t === 'A') { sg.cx = sg.x0 + Math.cos(sg.th0) * sg.R * sg.d; sg.cz = sg.z0 - Math.sin(sg.th0) * sg.R * sg.d; } }
    segBoxes();
    easeTable(d, EZ, cx, cz);
    // dimensions publiques
    O.def = d; O.id = d.id; O.lieuId = d.lieuId || d.id; O.W = W; O.HW = HW; O.bankMax = segs.reduce((m, q) => (q.banked ? Math.max(m, q.bk) : m), bankMax); O.R1 = R1; O.cx = cx; O.cz = cz;
    O.apronLat = HW + d.apron; O.wallLat = -(HW + d.wallGap + d.apronOuter); O.infLat = HW + d.infield; O.apronOuterLat = d.apronOuter ? -(HW + d.apronOuter) : -HW;
    O.L = EZ.list[0][1]; O.R = R1; O.turnLen = Math.PI * R1;
    /* audit 8 (lot H) : vibreurs des circuits routiers et des kartodromes, à la corde de chaque virage, en entrée (virages serrés) et en sortie :
       [début, fin, côté (1 = gauche)]. Avant, le bord de piste était le même ruban gris partout et rien ne vibrait. Le revêtement ne change pas (même
       adhérence qu'avant) : on les voit, on les entend (14c-moteurs.js), on les sent dans la manette */
    O.kerbs = []; O.kerbW = 0;
    if (d.apronOuter > 0 && !(d.bankDeg > 0) && !['dirt', 'ice', 'grass', 'mud'].includes(d.surface) && !d.dirt && d.theme !== 'stadium' && d.id !== 'lawn' && !d.cross) {
      O.kerbW = Math.min(1.1, d.apronOuter - 0.6, d.apron - 0.6);
      const A = []; for (const q of segs) { const l = A[A.length - 1]; if (q.t !== 'A' || q.R > 190 || q.banked) continue; if (l && l.d === q.d && q.u0 - l.b < 8) { l.b = q.u0 + q.len; l.R = Math.min(l.R, q.R); } else A.push({ a: q.u0, b: q.u0 + q.len, d: q.d, R: q.R }); }
      if (O.kerbW > 0.3) A.forEach((c, i) => {
        const L = c.b - c.a, nx = A[(i + 1) % A.length], pv = A[(i + A.length - 1) % A.length], gn = Math.max(0, i + 1 < A.length ? nx.a - c.b : u - c.b + nx.a), gp = Math.max(0, i ? c.a - pv.b : u - pv.b + c.a), k = Math.min(L * 0.12, 6), add = (a, b, sd) => { if (b - a > 4) O.kerbs.push([a - O.halfL, b - O.halfL, sd]); };
        if (L < 6) return; add(c.a + k, c.b - k, c.d); add(c.b - Math.min(L * 0.25, 14), c.b + Math.min(gn * 0.45, 26), -c.d); if (c.R < 90) add(c.a - Math.min(gp * 0.4, 18), c.a + Math.min(L * 0.12, 5), -c.d);
      });
    }
    // stands : principale devant les stands, petites tribunes à l'extérieur des virages à gauche banqués et au milieu de la ligne arrière
    O.stands = [[-Math.min(240, O.halfL - 20), Math.min(240, O.halfL - 20), 9]];
    for (const sg of segs) if (sg.t === 'A' && sg.banked) O.stands.push([sg.u0 - O.halfL + sg.len * 0.12, sg.u0 - O.halfL + sg.len * 0.88, 5]);
    const back = segs.filter((q) => q.t === 'S')[1]; if (back && (d.lieuId || d.id) !== 'roval' && !d.cross && !d.bridge) O.stands.push([back.u0 - O.halfL + back.len * 0.3, back.u0 - O.halfL + back.len * 0.7, 5]);
    /* audit 8 (lot F3, § 2.12) : ovale court (moins de 1 300 m, deux virages relevés à gauche) : la tribune principale s'enroule dans les
       deux virages qui l'encadrent, en fer à cheval (9 rangs jusqu'au milieu de chaque virage) ; l'autre moitié des virages et la ligne
       arrière gardent leurs tribunes basses (js/04h-tribunes.js). Avant : 20 m sans tribune au bout de la ligne droite, puis 12 % du virage */
    const arcs = segs.filter((q) => q.t === 'A');
    if (u < 1300 && !d.cross && !d.bridge && arcs.length === 2 && arcs.every((q) => q.d > 0 && q.banked) && !['fair', 'foire', 'scrap', 'stadium'].includes(d.theme)) {
      const e = O.halfL - 4, a1 = arcs[0].u0 - O.halfL, a2 = arcs[1].u0 - O.halfL, m1 = a1 + arcs[0].len / 2, m2 = a2 + arcs[1].len / 2, bk = O.stands.length > 3 ? [O.stands[3]] : [];
      if (e < m1 && m2 < u - e) O.stands = [[-e, e, 9], [e, m1, 9], [m1, a1 + arcs[0].len * 0.88, 5], [a2 + arcs[1].len * 0.12, m2, 5], [m2, u - e, 9]].concat(bk);
    }
    /* le lieu (02b-lieux.js) décide du recul du public, du nombre de rangs et de la longueur de la tribune principale */
    O.lieu = Lieux.fiche(d, u); O.standGap = O.lieu.recul; O.standLat = O.wallLat - 0.5 - O.standGap; O.stands = d.salle ? [] : Lieux.tribunes(O.lieu, O.stands, O.halfL);          // en salle, le public est derrière la vitre du salon (05sb-salles.js)
    O.pit = makePit(O.L, R1); longueur(d, u);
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
    const hills = d.hills || [], bumps = d.bumps || [], prof = d.prof || [], T = O.total; O.hasRelief = hills.length + bumps.length + prof.length > 0 || !!d.sol || !!d.niveaux; EL = null; BUMPS = [];
    O.sauts = []; if (!O.hasRelief) return;
    if (d.niveaux) {          // étages : [[segment du tracé, part, hauteur], …], des droites entre les points, puis une moyenne glissante de 14 m qui arrondit le bas et le haut des rampes
      ELn = Math.ceil(T); EL = new Float32Array(ELn + 1); const P = d.niveaux.map(([i, f, h]) => [O.wrap(O.segPos(i, f)), h]).sort((a, b) => a[0] - b[0]), n = P.length, raw = new Float64Array(ELn);
      for (let i = 0; i < ELn; i++) { let k = n - 1; for (let j = 0; j < n; j++) if (P[j][0] <= i) k = j; const a = P[k], b = P[(k + 1) % n], l = b[0] - a[0] + (k === n - 1 ? T : 0), t = i - a[0] + (i < a[0] ? T : 0); raw[i] = a[1] + (b[1] - a[1]) * clamp(t / Math.max(1e-6, l), 0, 1); }
      for (let i = 0; i <= ELn; i++) { let h = 0; for (let q = -7; q <= 7; q++) h += raw[(i + q + ELn) % ELn]; EL[i] = h / 15; }
      return;
    }
    if (d.sol) { ELn = Math.ceil(T); EL = new Float32Array(ELn + 1); const f = {}, P = []; for (let i = 0; i <= ELn; i++) { frame(i, f); P.push([f.x, f.z]); } const x0 = Math.min(...P.map((p) => p[0])), z0 = Math.min(...P.map((p) => p[1])); for (let i = 0; i <= ELn; i++) EL[i] = d.sol(P[i][0] - x0, P[i][1] - z0, i); return; }          // salle en pente (05sb-salles.js) : la piste suit le sol, ligne de départ comprise
    ELn = Math.ceil(T); EL = new Float32Array(ELn + 1); const flat = O.halfL + 25, dist = (a, b) => { let x = Math.abs(a - b) % T; return x > T / 2 ? T - x : x; };
    const HC = hills.map(([u, hh, w]) => [O.sOfU(u), hh, w * T]);          // centres des collines sur la piste construite (lot C)
    O.sauts = d.jumps ? HC.filter((q) => q[2] < 50).map(([c, , w]) => O.wrap(c - 0.7 * w)) : [];          // où une voiture décolle (15t-tracks4.js) : en l'air on ne freine pas, l'IA le prévoit (10-ai.js)
    for (const [u, a] of bumps) { const s = O.sOfU(u), sw = s > T / 2 ? s - T : s; if (Math.abs(sw) > flat) BUMPS.push({ s, a }); }
    for (let i = 0; i <= ELn; i++) {
      const sw = i > T / 2 ? i - T : i, m = smooth01((Math.abs(sw) - flat) / 140); let h = 0;
      for (const [sc, hh, sg] of HC) { const dd = dist(i, sc); h += hh * Math.exp(-0.5 * (dd / sg) * (dd / sg)); }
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
  function evalSeg(sg, t, o) {                           // point à la distance t le long du segment (sn, cs : sinus et cosinus du cap de départ, calculés une fois à la construction)
    if (sg.t === 'S') { o.th = sg.th0; o.x = sg.x0 + sg.sn * t; o.z = sg.z0 + sg.cs * t; o.bank = 0; o.lx = sg.cs; o.lz = -sg.sn; }
    else {
      const th = sg.th0 + sg.d * t / sg.R, sn = Math.sin(th), cs = Math.cos(th);
      o.th = th; o.x = sg.x0 - sg.d * sg.R * (cs - sg.cs); o.z = sg.z0 + sg.d * sg.R * (sn - sg.sn); o.bank = bankAt(sg, t); o.lx = cs; o.lz = -sn;
    }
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
  let boxes = new Float64Array(0);          // x mini, x maxi, z mini, z maxi de chaque segment, à la suite : `project` les parcourt des milliers de fois par image
  function segBoxes() {
    const p = {}; boxes = new Float64Array(segs.length * 4);
    segs.forEach((sg, i) => { sg.i = i; });
    for (const sg of segs) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      const n = sg.t === 'S' ? 1 : Math.max(1, Math.ceil(sg.len / sg.R / (Math.PI / 90)));
      for (let k = 0; k <= n; k++) { evalSeg(sg, sg.len * k / n, p); if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.z < z0) z0 = p.z; if (p.z > z1) z1 = p.z; }
      const m = 0.01 + (sg.t === 'S' ? 0 : sg.R * (1 - Math.cos(sg.len / sg.R / n / 2)));
      boxes[sg.i * 4] = x0 - m; boxes[sg.i * 4 + 1] = x1 + m; boxes[sg.i * 4 + 2] = z0 - m; boxes[sg.i * 4 + 3] = z1 + m;
    }
  }
  let _t = 0, _hu = -1, _der = 0;
  /* filtre des circuits en 8 / à pont (inchangé) : true si le segment est loin de la branche de l'indice */
  function farFromHint(sg) { let du = _hu - sg.u0; if (du < 0) du += O.total; let de = sg.u0 + sg.len - _hu; if (de < 0) de += O.total; return du > sg.len + MARGE && de > sg.len + MARGE; }
  /* distance² exacte du point au segment (mêmes calculs que l'ancienne boucle) ; t dans _t ; pour un arc, le point est dans `e` */
  function segD2(sg, x, z, e) {
    if (sg.t === 'S') {
      let t = (x - sg.x0) * sg.sn + (z - sg.z0) * sg.cs; t = t < 0 ? 0 : t > sg.len ? sg.len : t; _t = t;
      const px = sg.x0 + sg.sn * t, pz = sg.z0 + sg.cs * t; return (x - px) * (x - px) + (z - pz) * (z - pz);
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
  /* y (facultatif, circuits à étages seulement) : hauteur du point, quand on ne sait pas où il était (débris, morceau de carrosserie) ; on garde les routes à moins de 2 m */
  function project(x, z, o, hint, y) {
    const okHint = hint != null && isFinite(hint), etage = O.etages && !okHint && y != null;
    _hu = (O.cross || O.bridge || O.etages) && okHint ? ((hint + O.halfL) % O.total + O.total) % O.total : -1;     // circuit en 8 : on reste sur la branche où l'on était
    let bd = 1e18, bt = 0, bi = -1, be = _e, se = _e2;          // be : point de l'arc retenu ; se : brouillon
    if (okHint) {                                                // 1) segment de l'indice : une bonne borne tout de suite
      let uu = (hint + O.halfL) % O.total; if (uu < 0) uu += O.total;
      const sg = segAt(uu), i = sg.i;
      if (_hu < 0 || !farFromHint(sg)) { bd = segD2(sg, x, z, be); bt = _t; bi = i; }
    }
    const Q = boxes, n = segs.length;
    if (!okHint && !etage && _der < n) { bd = segD2(segs[_der], x, z, be); bt = _t; bi = _der; }          // sans indice : le décor se pose de proche en proche, le dernier segment trouvé donne une bonne borne (même résultat)
    for (let i = 0, k = 0; i < n; i++, k += 4) {                 // 2) les autres, en sautant ceux dont la boîte est trop loin
      const x0 = Q[k], x1 = Q[k + 1], dx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0; if (dx * dx > bd) continue;
      const z0 = Q[k + 2], z1 = Q[k + 3], dz = z < z0 ? z0 - z : z > z1 ? z - z1 : 0; if (dx * dx + dz * dz > bd || i === bi) continue;
      const sg = segs[i];
      if (_hu >= 0 && farFromHint(sg)) continue;
      const d2 = segD2(sg, x, z, se); if (etage && Math.abs(O.elevAt(sg.u0 + _t - O.halfL) - y) > 2) continue;
      if (d2 < bd || (d2 === bd && i < bi)) { bd = d2; bt = _t; bi = i; const tmp = be; be = se; se = tmp; }
    }
    if (bi < 0) return project(x, z, o);          // aucune route à cette hauteur : la plus proche vue du dessus
    const bsg = segs[bi]; if (!okHint) _der = bi;
    if (bsg.t === 'S') evalSeg(bsg, bt, be);                    // arc : `be` contient déjà evalSeg(bsg, bt)
    return finish(x, z, o, bsg, bt, be);
  }
  /* ancienne version, gardée telle quelle pour vérifier l'égalité (tools/harness, refonte R0) */
  function projectRef(x, z, o, hint) {
    let bd = 1e18, bt = 0, bsg = null;
    const hu = (O.cross || O.bridge || O.etages) && hint != null && isFinite(hint) ? ((hint + O.halfL) % O.total + O.total) % O.total : -1;
    for (let i = 0; i < segs.length; i++) {
      const sg = segs[i]; let t, d2;
      if (hu >= 0) { let du = hu - sg.u0; if (du < 0) du += O.total; let de = sg.u0 + sg.len - hu; if (de < 0) de += O.total; if (du > sg.len + MARGE && de > sg.len + MARGE) continue; }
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
  /* un vibreur sous la voiture (axe à l'écart lat, une roue suffit) ? paint : la seule bande peinte, sans la largeur de la voiture */
  O.kerbAt = (s, lat, paint) => { const w = O.kerbW, al = Math.abs(lat); if (!w || !O.kerbs.length || al < HW - (paint ? 0.3 : 0.75) || al > HW + w + (paint ? 0 : 0.75)) return false; const sd = lat > 0 ? 1 : -1; for (const k of O.kerbs) if (k[2] === sd && O.wrap(s - k[0]) <= k[1] - k[0]) return !O.dirtAt || !O.dirtAt(s); return false; };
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
