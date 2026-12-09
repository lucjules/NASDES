'use strict';
/* =====================================================================
   LOT 7 · LIGNE DE COURSE
   Pour chaque circuit, y compris ceux de l'éditeur, la trajectoire de courbure minimale dans la largeur de la piste :
   on entre large, on coupe à la corde, on ressort large. Calcul unique au chargement du circuit (quelques millisecondes).
   Méthode : points tous les ~5 m le long de l'axe ; chaque point se déplace en travers, entre deux bornes, pour rendre
   la somme des carrés des « coudes » (différences secondes) la plus petite possible. Résolution par Gauss-Seidel
   projeté avec sur-relaxation, sur une grille grossière (40 m) puis de plus en plus fine (20, 10, 5 m).
   Résultat : un écart latéral (lat > 0 = à gauche) et une courbure signée (> 0 = virage à gauche) tous les ~5 m.
   L'IA (10-ai.js) la suit, la gomme de la piste (15zn-matieres.js) se dépose dessus.
   ===================================================================== */
const Line = (() => {
  const T = Track, F = {};
  let key = '', n = 0, ds = 5, LAT = null, KAP = null, KW = null, LEN = null, W = 0, info = null, PAR = {};
  /* une grille de pas ~h : axe (X, Z), vecteur gauche (LX, LZ), écart N (départ : init(s)) */
  function grid(h, init) {
    const m = Math.max(16, Math.round(T.total / h)), hh = T.total / m;
    const g = { m, hh, X: new Float64Array(m), Z: new Float64Array(m), LX: new Float64Array(m), LZ: new Float64Array(m), N: new Float64Array(m) };
    for (let i = 0; i < m; i++) { T.frame(i * hh, F); g.X[i] = F.x; g.Z[i] = F.z; g.LX[i] = F.lx; g.LZ[i] = F.lz; g.N[i] = init ? init(i * hh) : 0; }
    return g;
  }
  /* balayages : n_i = L_i · (4 P(i−1) + 4 P(i+1) − P(i−2) − P(i+2) − 6 C_i) / 6, borné à ±w (minimum exact en n_i, les autres fixés) */
  function relax(g, w, sweeps) {
    const { m, X, Z, LX, LZ, N } = g, om = 1.7;
    const px = (k) => { k = (k + m) % m; return X[k] + N[k] * LX[k]; }, pz = (k) => { k = (k + m) % m; return Z[k] + N[k] * LZ[k]; };
    let moved = 0;
    for (let it = 0; it < sweeps; it++) {
      moved = 0;
      for (let i = 0; i < m; i++) {
        const sx = 4 * px(i - 1) + 4 * px(i + 1) - px(i - 2) - px(i + 2) - 6 * X[i], sz = 4 * pz(i - 1) + 4 * pz(i + 1) - pz(i - 2) - pz(i + 2) - 6 * Z[i];
        const opt = (LX[i] * sx + LZ[i] * sz) / 6, nv = clamp(N[i] + om * (opt - N[i]), -w, w);
        moved = Math.max(moved, Math.abs(nv - N[i])); N[i] = nv;
      }
      if (moved < 1e-4) break;
    }
    return moved;
  }
  const lerpTab = (A, hh, m, s) => { let u = s / hh; u %= m; if (u < 0) u += m; const i = Math.floor(u), f = u - i; return A[i] + (A[(i + 1) % m] - A[i]) * f; };

  function build(force, mul) {          // mul : multiplie le nombre de balayages (vérification de la convergence)
    if (!T.total) return;
    const k = T.id + ':' + T.total.toFixed(1) + ':' + T.HW;
    if (!force && k === key && LAT) return;
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    W = Math.max(0.2, T.HW - 1.8);                       // marge : demi-largeur de la voiture et un peu d'air avant la bordure
    let g = null, sweeps = 0;
    for (const h of [40, 20, 10, 5]) {
      const prev = g; g = grid(h, prev ? (s) => lerpTab(prev.N, prev.hh, prev.m, s) : null);
      const sw = (h === 40 ? 1500 : h === 20 ? 900 : h === 10 ? 600 : 400) * (mul || 1); relax(g, W, sw); sweeps += sw;
    }
    n = g.m; ds = g.hh; LAT = new Float32Array(g.N);
    let J = 0; { const qx = (i) => { i = (i + n) % n; return g.X[i] + g.N[i] * g.LX[i]; }, qz = (i) => { i = (i + n) % n; return g.Z[i] + g.N[i] * g.LZ[i]; };
      for (let i = 0; i < n; i++) { const ax = qx(i - 1) - 2 * qx(i) + qx(i + 1), az = qz(i - 1) - 2 * qz(i) + qz(i + 1); J += ax * ax + az * az; } }          // critère minimisé (somme des carrés des coudes)
    // courbure signée de la ligne, sur des cordes de 10 m, lissée sur ±5 m (sans écraser le maximum)
    const raw = new Float64Array(n), px = (i) => { i = (i + n) % n; return g.X[i] + g.N[i] * g.LX[i]; }, pz = (i) => { i = (i + n) % n; return g.Z[i] + g.N[i] * g.LZ[i]; };
    for (let i = 0; i < n; i++) { const ax = px(i - 2) - 2 * px(i) + px(i + 2), az = pz(i - 2) - 2 * pz(i) + pz(i + 2); raw[i] = (ax * g.LX[i] + az * g.LZ[i]) / ((2 * ds) * (2 * ds)); }
    KAP = new Float32Array(n); for (let i = 0; i < n; i++) KAP[i] = (raw[(i - 1 + n) % n] + 2 * raw[i] + raw[(i + 1) % n]) / 4;
    // fenêtre de 20 m devant chaque point : la plus forte courbure (pour l'anticipation de l'IA, qui regarde tous les 20 m)
    const nw = Math.max(1, Math.round(20 / ds)); KW = new Float32Array(n);
    for (let i = 0; i < n; i++) { let b = 0; for (let j = 0; j < nw; j++) { const v = KAP[(i + j) % n]; if (Math.abs(v) > Math.abs(b)) b = v; } KW[i] = b; }
    // bilan : courbure de la ligne comparée à celle de l'axe (somme des carrés), rayon le plus serré
    let s2L = 0, s2C = 0, rMin = Infinity;
    for (let i = 0; i < n; i++) { const r = T.cornerRadius(i * ds, 0), kc = r === Infinity ? 0 : 1 / r; s2C += kc * kc; s2L += KAP[i] * KAP[i]; if (Math.abs(KAP[i]) > 1e-6) rMin = Math.min(rMin, 1 / Math.abs(KAP[i])); }
    // longueur de chaque pas le long de la ligne (elle n'a pas la longueur de l'axe : plus courte à la corde, plus longue à l'extérieur)
    LEN = new Float32Array(n); for (let i = 0; i < n; i++) LEN[i] = Math.hypot(px(i + 1) - px(i), pz(i + 1) - pz(i));
    PAR = {};
    key = k;
    info = { J: +J.toExponential(4), n, ds: +ds.toFixed(2), W: +W.toFixed(2), sweeps, ms: +(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0)).toFixed(1), curvRatio: +(s2L / Math.max(1e-12, s2C)).toFixed(3), rMin: +rMin.toFixed(1) };
  }
  /* à appeler avant usage : recalcule si le circuit a changé (éditeur, histoire, carrière… tous passent par Track.configure) */
  let eDef = null, eTot = -1, eHW = -1;
  function ensure() { if (T.def === eDef && T.total === eTot && T.HW === eHW && LAT) return; eDef = T.def; eTot = T.total; eHW = T.HW; build(true); }
  /* écart latéral de la ligne à l'abscisse s */
  const latAt = (s) => (LAT ? lerpTab(LAT, ds, n, s) : 0);
  /* courbure signée de la ligne (1/m, > 0 = à gauche) ; win : la plus forte des 20 m qui suivent */
  const kapAt = (s, win) => { if (!KAP) return 0; let u = s / ds; u %= n; if (u < 0) u += n; return (win ? KW : KAP)[Math.floor(u)]; };
  /* rayon suivi par une voiture décalée de d mètres (vers la gauche) par rapport à la ligne ; Infinity en ligne droite */
  function radiusAt(s, d, win) {
    const k = kapAt(s, win); if (Math.abs(k) < 1 / 3000) return Infinity;
    return Math.max(4, 1 / Math.abs(k) - Math.sign(k) * (d || 0));
  }
  /* temps au tour théorique (profil de vitesse quasi statique) d'une voiture P = {vMax, accel, brake, grip, aero} sur la ligne (path 'line')
     ou sur l'axe ('center'), avec la marge k de l'IA dans les virages : vitesse de virage, accélération jusqu'à vMax, freinage plein */
  function lapTime(P, path, k, outV) {          // outV : reçoit la vitesse à chaque point (pour comparer avec une voiture réelle)
    if (!LAT) return NaN; k = k || 1;
    const V = new Float64Array(n), D = new Float64Array(n), a = P.aero || 0, g = P.grip, cs = (q) => (Math.abs(q) < 1 / 5000 ? 1e9 : cornerSpeed(k, g, a, 1 / Math.abs(q)));
    for (let i = 0; i < n; i++) { const c = path === 'line'; V[i] = Math.min(P.vMax, cs(c ? KAP[i] : T.curvAt(i * ds))); D[i] = c ? LEN[i] : ds; }
    // deux tours de passes avant / arrière : le circuit boucle
    for (let rep = 0; rep < 2; rep++) {
      for (let j = 0; j < n; j++) { const i = j, nx = (j + 1) % n, v = V[i], acc = P.accel * Math.max(0, 1 - Math.pow(Math.min(1.3, v / P.vMax), PH.accelExp)); V[nx] = Math.min(V[nx], Math.sqrt(v * v + 2 * acc * D[i])); }
      for (let j = n - 1; j >= 0; j--) { const i = j, nx = (j + 1) % n; V[i] = Math.min(V[i], Math.sqrt(V[nx] * V[nx] + 2 * P.brake * D[i])); }
    }
    let t = 0; for (let i = 0; i < n; i++) { const v0 = Math.max(1, V[i]), v1 = Math.max(1, V[(i + 1) % n]); t += 2 * D[i] / (v0 + v1); }
    if (outV) { outV.V = V; outV.ds = ds; }
    return t;
  }
  /* compensation (Arcade et Simulation) : marge c telle que la ligne avec c dans les virages donne le temps de l'axe avec 1.
     L'IA garde alors son rythme d'avant (équilibre de la difficulté, réglages de l'histoire) mais le prend comme un vrai pilote */
  function parity(P) {
    if (!LAT) return 1; const kk = [P.vMax, P.accel, P.brake, P.grip, P.aero || 0].map((x) => x.toFixed(2)).join(':');
    if (PAR[kk]) return PAR[kk];
    const tc = lapTime(P, 'center', 1); let lo = 0.6, hi = 1;
    if (!(lapTime(P, 'line', 1) < tc)) return (PAR[kk] = 1);
    for (let it = 0; it < 22; it++) { const m = (lo + hi) / 2; if (lapTime(P, 'line', m) < tc) hi = m; else lo = m; }
    return (PAR[kk] = (lo + hi) / 2);
  }
  /* le circuit ne tourne que d'un côté (ovale) : la ligne compte moins, les couloirs restent */
  function ovalish() { const S = T.def && T.def.segs; if (!S) return false; for (const q of S) if (q[0] !== 'S' && q[1] < 0) return false; return true; }
  return { build, ensure, lapTime, parity, latAt, kapAt, radiusAt, ovalish, get ready() { return !!LAT; }, get W() { return W; }, get info() { return info; }, get key() { return key; } };
})();
