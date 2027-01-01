'use strict';
/* =====================================================================
   9ze. AUDIT JOUEUR · Lot 7 : un vrai éditeur 2D
   Avant : on empilait des lignes (« Ligne droite 220 m », « Virage 90° ») réglées avec « − + », la fin du tracé
   était ajoutée toute seule, l'aperçu était petit et ne se touchait pas, et rien ne se plaçait à la main.
   Maintenant, un circuit est une BOUCLE DE POINTS posés sur un plan : chaque point est un virage (rayon, relèvement,
   hauteur), entre deux points il y a une ligne droite. On dessine la boucle au doigt ou à la souris, on tire les points,
   on touche la piste pour en ajouter, on choisit la ligne droite des stands et leur côté, et on pose des objets
   (tribunes, arbres, pneus, panneaux, bâtiments) avec l'angle voulu. La boucle est toujours fermée : c'est la tienne.
   Point : [x, z, rayon, relèvement en degrés, hauteur en m] · objet : [type, x, z, angle en degrés]
   Les anciens circuits (liste de pièces) et les anciens codes OVT1 sont convertis en points au chargement.
   ===================================================================== */
const CE2 = (() => {
  const D2R = Math.PI / 180, MAXN = 60, MAXO = 80, XL = 9000;
  const OBJ = [
    { id: 'stand', n: 'Tribune', w: 30, d: 13, col: '#6f8fd8' }, { id: 'tree', n: 'Arbres', w: 14, d: 14, col: '#3f9b4f' },
    { id: 'tyre', n: 'Pneus', w: 8, d: 2.4, col: '#1c1f25' }, { id: 'sign', n: 'Panneau', w: 13, d: 1.4, col: '#ffd23f' },
    { id: 'house', n: 'Bâtiment', w: 18, d: 12, col: '#cdb99a' }
  ];
  const rminOf = (w) => Math.max(20, Math.ceil(w / 2 + 12));
  const int = (x, a, b, d) => (typeof x === 'number' && isFinite(x) ? clamp(Math.round(x), a, b) : d);
  const BORD = CE.BORD;
  const bordOf = (c) => BORD[c.bord] || BORD[0];

  /* ---------- croisements (OVALIA 5) ---------- */
  /* sens de la boucle d'un « 8 » qui porte la ligne des stands : +1 à gauche, -1 à droite (0 : croisement introuvable sur la boucle de points) */
  function loopSign(V, ps, tau) {
    const n = V.length, cr = (a, b, c2, d) => { const r = (b.x - a.x) * (d.z - c2.z) - (b.z - a.z) * (d.x - c2.x); if (Math.abs(r) < 1e-9) return false; const t = ((c2.x - a.x) * (d.z - c2.z) - (c2.z - a.z) * (d.x - c2.x)) / r, v = ((c2.x - a.x) * (b.z - a.z) - (c2.z - a.z) * (b.x - a.x)) / r; return t > 0 && t < 1 && v > 0 && v < 1; };
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (!cr(V[i], V[(i + 1) % n], V[j], V[(j + 1) % n])) continue;
      let m = 0; const inA = ps > i && ps < j; for (let k = 0; k < n; k++) if ((k > i && k <= j) === inA) m += tau[k];
      return Math.sign(m) || 1;
    }
    return 1;
  }
  /* croisements de l'axe tracé (points [x, z, s, …] tous les quelques mètres) : position, abscisses des deux passages, angle */
  function crossings(P) {
    const n = P.length, cell = 12, grid = new Map(), key = (i, j) => i * 73856093 ^ j * 19349663, out = [];
    for (let k = 0; k < n - 1; k++) for (const q of [P[k], P[k + 1]]) { const id = key(Math.floor(q[0] / cell), Math.floor(q[1] / cell)); let a = grid.get(id); if (!a) grid.set(id, a = []); if (a[a.length - 1] !== k) a.push(k); }
    const seen = new Set();
    for (let k = 0; k < n - 1; k++) {
      const A = P[k], Bq = P[k + 1], kx = Math.floor(A[0] / cell), kz = Math.floor(A[1] / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const arr = grid.get(key(kx + a, kz + b)); if (!arr) continue;
        for (const m of arr) {
          if (m <= k + 1 || (k === 0 && m >= n - 2) || seen.has(k * n + m)) continue; seen.add(k * n + m);
          const C = P[m], D = P[m + 1], r = (Bq[0] - A[0]) * (D[1] - C[1]) - (Bq[1] - A[1]) * (D[0] - C[0]); if (Math.abs(r) < 1e-9) continue;
          const t = ((C[0] - A[0]) * (D[1] - C[1]) - (C[1] - A[1]) * (D[0] - C[0])) / r, v = ((C[0] - A[0]) * (Bq[1] - A[1]) - (C[1] - A[1]) * (Bq[0] - A[0])) / r;
          if (t < 0 || t > 1 || v < 0 || v > 1) continue;
          const x = A[0] + (Bq[0] - A[0]) * t, z = A[1] + (Bq[1] - A[1]) * t;
          if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 15)) continue;
          const a1 = Math.atan2(Bq[0] - A[0], Bq[1] - A[1]), a2 = Math.atan2(D[0] - C[0], D[1] - C[1]);
          out.push({ x, z, u1: A[2] + (Bq[2] - A[2]) * t, u2: C[2] + (D[2] - C[2]) * v, ang: Math.abs(Math.asin(clamp(Math.sin(a1 - a2), -1, 1))) });
        }
      }
    }
    return out;
  }
  /* ---------- géométrie : boucle de points → segments du moteur (droites et arcs tangents) ---------- */
  function fail(c, key, p) { return { ok: false, issues: [[key, p || {}]], warns: [], segs: [], total: 0, V: [], n: 0, pts: [] }; }
  function geo(c) {
    const W = c.w, HW = W / 2, rmin = rminOf(W), issues = [], warns = [];
    const raw = c.nd.map((p, k) => ({ x: p[0], z: p[1], r: p[2], bk: p[3] || 0, h: p[4] || 0, k }));
    const V = raw.filter((v, i) => { const w = raw[(i + 1) % raw.length]; return Math.hypot(w.x - v.x, w.z - v.z) > 1; });          // points confondus : on n'en garde qu'un
    const n = V.length; if (n < 3) return fail(c, 'Il faut au moins 3 points.');
    let ps = V.findIndex((v) => v.k === c.ps); if (ps < 0) ps = 0;
    let th = [], tau = [];
    const turns = () => { th = []; tau = []; for (let i = 0; i < n; i++) { const a = V[i], b = V[(i + 1) % n]; th.push(Math.atan2(b.x - a.x, b.z - a.z)); } for (let i = 0; i < n; i++) tau.push(normAngle(th[i] - th[(i - 1 + n) % n])); };
    turns(); const sum = tau.reduce((a, b) => a + b, 0), eight = Math.abs(sum) < 0.2;          // « 8 » : les deux boucles tournent en sens contraire (OVALIA 5 : un pont au croisement)
    if (!eight && Math.abs(Math.abs(sum) - 2 * Math.PI) > 0.2) return fail(c, 'Le tracé fait plusieurs boucles : un seul croisement (avec un pont) est possible. Défais une boucle.');
    const want = c.dir ? -1 : 1;          // stands à l'intérieur : la course tourne à gauche (sens inverse des aiguilles d'une montre) ; à l'extérieur : l'inverse
    if ((eight ? loopSign(V, ps, tau) : Math.sign(sum)) !== want) { V.reverse(); ps = ((n - 2 - ps) % n + n) % n; turns(); }
    const L = th.map((_, i) => { const a = V[i], b = V[(i + 1) % n]; return Math.hypot(b.x - a.x, b.z - a.z); });
    const R = new Array(n).fill(0), t = new Array(n).fill(0);
    for (let i = 0; i < n; i++) { const a = Math.abs(tau[i]); if (a < 0.5 * D2R) continue; R[i] = Math.max(rmin, V[i].r); t[i] = R[i] * Math.tan(Math.min(a, 178 * D2R) / 2); }
    // deux virages voisins qui se chevauchent : on resserre les deux (le rayon réel est alors plus petit que celui demandé)
    for (let it = 0; it < 6; it++) {
      const sc = new Array(n).fill(1); let any = false;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, need = t[i] + t[j]; if (need > L[i] + 1e-6) { const k = L[i] / need; sc[i] = Math.min(sc[i], k); sc[j] = Math.min(sc[j], k); any = true; } }
      if (!any) break;
      for (let i = 0; i < n; i++) if (sc[i] < 1) { t[i] *= sc[i]; R[i] *= sc[i]; }
    }
    const Sx = L.map((l, i) => l - t[i] - t[(i + 1) % n]);
    const tight = []; for (let i = 0; i < n; i++) if (R[i] && R[i] < rmin - 0.5) tight.push(V[i].k + 1);
    if (tight.length) issues.push(['Virage trop serré au point {n} : écarte les points voisins ou adoucis l\'angle.', { n: tight.sort((a, b) => a - b).join(', ') }]);
    const pit = Math.max(0, Sx[ps]);
    if (pit < 150) {          // audit 6 : on dit comment corriger (avant : refus à 136 m sans piste pour s'en sortir)
      let bi = ps; for (let i = 0; i < n; i++) if (Sx[i] > Sx[bi]) bi = i;
      issues.push(['La ligne des stands est trop courte : il faut 150 m de ligne droite (elle en a {n}).', { n: Math.round(pit) }]);
      if (Sx[bi] >= 150) issues.push(['Astuce : la ligne droite entre les points {a} et {b} fait {m} m, choisis-la pour les stands.', { a: V[bi].k + 1, b: V[(bi + 1) % n].k + 1, m: Math.round(Sx[bi]) }]);
      else issues.push(['Astuce : écarte d\'environ {d} m les points {a} et {b}, ou adoucis les virages à leurs bouts.', { d: Math.ceil(150 - pit + 5), a: V[ps].k + 1, b: V[(ps + 1) % n].k + 1 }]);
    }
    // segments, en partant du début de la ligne droite des stands
    const segs = [['S', Math.max(1, pit)]], cor = []; let u = segs[0][1];
    for (let k = 1; k <= n; k++) {
      const v = (ps + k) % n;
      if (R[v] > 0) { const len = Math.abs(tau[v]) * R[v], bank = tau[v] > 0 && V[v].bk >= 2 ? V[v].bk : 0; segs.push(['A', tau[v] / D2R, R[v], bank]); cor.push({ v, s: u + len / 2 }); u += len; }
      else cor.push({ v, s: u });
      if (k < n && Sx[v] > 0.05) { segs.push(['S', Sx[v]]); u += Sx[v]; }
    }
    if (u < CE.LIM.total[0]) issues.push(['Le circuit est trop court (500 m au moins).']);
    if (u > CE.LIM.total[1]) issues.push(['Le circuit est trop long (15 km au plus).']);
    const B = bordOf(c);
    // croisement (« 8 ») : un seul, assez franc, loin des stands ; la branche la plus éloignée des stands passe sur un pont
    let bridge = null;
    if (eight && !issues.length) {
      const X = crossings(CE.trace(segs, 4).pts);
      if (X.length !== 1) issues.push(['Le tracé se croise {n} fois : un seul croisement (avec un pont) est possible.', { n: X.length }]);
      else {
        const x = X[0], deg = Math.round(x.ang / D2R), pitL = segs[0][1], zone = (uu) => { const a = uu - (pitL + 110), b = (u - 40) - uu; return uu < pitL + 110 && uu > -1 ? 0 : Math.max(0, Math.min(a, b)); };
        const up = zone(x.u1) >= zone(x.u2) ? x.u1 : x.u2, low = up === x.u1 ? x.u2 : x.u1, room = zone(up), flat = Math.max(34, Track.bridgeFlat(HW + B.out, HW + B.apron, x.ang)), ramp = Math.min(125, room - flat - 10);
        const lowNeed = Math.round((HW + B.out + 8) / Math.max(0.35, Math.sin(x.ang)) + 46), apart = Math.min(Math.abs(x.u1 - x.u2), u - Math.abs(x.u1 - x.u2));
        if (deg < 30) issues.push(['Le croisement est trop rasant ({n}°) : il faut 30° au moins pour y poser un pont.', { n: deg }]);
        else if (ramp < 70) issues.push(['Le croisement est trop près de la ligne des stands : le pont a besoin de {n} m de route de chaque côté.', { n: flat + 80 }]);
        else if (zone(low) < lowNeed) issues.push(['Le croisement est trop près de la ligne des stands : éloigne-le de {n} m au moins.', { n: lowNeed }]);
        else if (apart < 2 * (flat + ramp) + 40) issues.push(['Les deux passages du croisement sont trop proches l\'un de l\'autre sur le tour : allonge une des boucles.']);
        else { bridge = { uUp: up, uLow: low, flat, ramp: Math.round(ramp), deg }; warns.unshift(['Croisement à {n}° : un pont est construit, la branche la plus loin des stands passe dessus.', { n: deg }]); }
      }
    }
    if (!issues.length && !clearance(segs, W + B.inf + B.out + 6, HW + 78, segs[0][1], bridge)) issues.push(['Le tracé se touche ou se croise : écarte les parties qui se rapprochent, ou allège les virages.']);
    // hauteurs : un point par virage (au sommet), la ligne des stands reste plate
    let prof = null;
    if (V.some((v) => v.h)) {
      prof = cor.map((o) => [Math.round(o.s / u * 10000) / 10000, V[o.v].h]);
      for (let i = 0; i < cor.length; i++) { const a = cor[i], b = cor[(i + 1) % cor.length], ds = ((b.s - a.s) % u + u) % u || u, dh = Math.abs(V[b.v].h - V[a.v].h); if (Math.PI / 2 * dh / ds > 0.16) warns.push(['Pente très raide entre les points {a} et {b}.', { a: V[a.v].k + 1, b: V[b.v].k + 1 }]); }
    }
    const P0 = { x: V[ps].x + Math.sin(th[ps]) * t[ps], z: V[ps].z + Math.cos(th[ps]) * t[ps] }, th0 = th[ps];
    const S = { ok: !issues.length, issues, warns, segs, total: u, V, R, t, tau, th, L, Sx, ps, n, P0, th0, cor, prof, rmin, bridge };
    S.pts = traceFrom(segs, P0, th0, Math.max(3, u / 900));
    return S;
  }
  /* points de l'axe tous les `step` m, dans le repère du plan : [x, z, s, segment, cap] */
  function traceFrom(segs, P0, th0, step) {
    const out = []; let p = { x: P0.x, z: P0.z, th: th0 }, u = 0;
    segs.forEach((s, k) => {
      const len = CE.segLenOf(s), m = Math.max(1, Math.ceil(len / step));
      for (let i = 0; i < m; i++) { const q = CE.adv(p, s[0] === 'S' ? ['S', len * i / m] : ['A', s[1] * i / m, s[2]]); out.push([q.x, q.z, u + len * i / m, k, q.th]); }
      p = CE.adv(p, s); u += len;
    });
    out.push([P0.x, P0.z, u, segs.length - 1, th0]);
    return out;
  }
  /* repère du plan → repère du moteur (départ de la ligne des stands à l'origine, cap est) */
  function toRaw(S, x, z) { const D = Math.PI / 2 - S.th0, vx = x - S.P0.x, vz = z - S.P0.z, c = Math.cos(D), s = Math.sin(D); return [vx * c + vz * s, -vx * s + vz * c]; }
  /* distance minimale entre deux parties éloignées du circuit (même règle que l'ancien éditeur) */
  function clearance(segs, need, pitNeed, L1, br) {
    const P = CE.trace(segs, 5).pts, n = P.length, tot = segs.reduce((a, s) => a + CE.segLenOf(s), 0), cell = Math.max(need, pitNeed), grid = new Map();
    const rx = br ? need / Math.max(0.35, Math.sin(br.deg * D2R)) + 8 : 0, du = (a, b) => { const d = Math.abs(a - b) % tot; return Math.min(d, tot - d); };
    const near = (a, b) => (du(a, br.uUp) < rx && du(b, br.uLow) < rx) || (du(a, br.uLow) < rx && du(b, br.uUp) < rx);
    const key = (i, j) => i * 73856093 ^ j * 19349663;
    for (let k = 0; k < n; k++) { const id = key(Math.floor(P[k][0] / cell), Math.floor(P[k][1] / cell)); let a = grid.get(id); if (!a) grid.set(id, a = []); a.push(k); }
    const gap = Math.max(60, need * 1.6), pitGap = 260;
    for (let i = 0; i < n; i++) {
      const kx = Math.floor(P[i][0] / cell), kz = Math.floor(P[i][1] / cell), inPit = P[i][2] < L1 + 20 || P[i][2] > tot - 30;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const arr = grid.get(key(kx + a, kz + b)); if (!arr) continue;
        for (const j of arr) {
          if (j <= i) continue;
          const ds = Math.min(P[j][2] - P[i][2], tot - (P[j][2] - P[i][2])), pit = inPit || P[j][2] < L1 + 20 || P[j][2] > tot - 30;
          if (ds < (pit ? pitGap : gap)) continue;
          if (br && near(P[i][2], P[j][2])) continue;          // le croisement lui-même (un pont)
          if (Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < (pit ? pitNeed : need)) return false;
        }
      }
    }
    return true;
  }

  /* ---------- nettoyage (sauvegarde, code de partage) ; conversion des anciens circuits ---------- */
  const oldSan = CE.san;
  function san(c, id) {
    if (!c || typeof c !== 'object') return null;
    if (!Array.isArray(c.nd)) { const o = oldSan(c, id); return o ? fromPcs(o) : null; }
    const o = oldSan(Object.assign({}, c, { pcs: [[0, 400]] }), id); if (!o) return null; delete o.pcs;
    const rmin = rminOf(o.w), nd = [];
    for (const p of c.nd.slice(0, MAXN)) { if (!Array.isArray(p)) continue; const bk = int(p[3], 0, 30, 0); nd.push([int(p[0], -XL, XL, 0), int(p[1], -XL, XL, 0), int(p[2], rmin, 400, 60), bk < 2 ? 0 : bk, int(p[4], -30, 60, 0)]); }
    if (nd.length < 3) return Object.assign(o, tplNodes(0));
    o.nd = nd; o.ps = int(c.ps, 0, nd.length - 1, 0); o.dir = c.dir ? 1 : 0; o.st = c.st === 0 ? 0 : 1; o.ob = [];
    if (Array.isArray(c.ob)) for (const q of c.ob.slice(0, MAXO)) { if (!Array.isArray(q) || !OBJ.some((k) => k.id === q[0])) continue; o.ob.push([q[0], int(q[1], -XL, XL, 0), int(q[2], -XL, XL, 0), ((int(q[3], -720, 720, 0) % 360) + 360) % 360]); }
    return o;
  }
  /* ancien circuit (pièces + fermeture automatique) → boucle de points : chaque virage donne un point au croisement de ses tangentes */
  function fromPcs(o) {
    let segs = []; try { const S = CE.solve(o); segs = S.segs && S.segs.length ? S.segs : CE.toSegs(o.pcs); } catch (e) { segs = CE.toSegs(o.pcs || []); }
    let p = { x: 0, z: 0, th: Math.PI / 2 }; const nd = [];
    for (const s of segs) {
      if (s[0] === 'S') { p = CE.adv(p, s); continue; }
      const k = Math.max(1, Math.ceil(Math.abs(s[1]) / 100)), part = s[1] / k, R = s[2];
      for (let j = 0; j < k; j++) { const tt = R * Math.tan(Math.abs(part) * D2R / 2); nd.push([Math.round(p.x + Math.sin(p.th) * tt), Math.round(p.z + Math.cos(p.th) * tt), Math.round(R), 0, 0]); p = CE.adv(p, ['A', part, R]); }
    }
    const out = Object.assign({}, o); delete out.pcs;
    if (nd.length < 3) return Object.assign(out, tplNodes(0));
    return Object.assign(out, { nd, ps: nd.length - 1, dir: 0, st: 1, ob: [] });
  }
  /* modèles de départ : les anciens modèles, convertis en points (l'ovale reçoit des virages relevés) */
  const TPL = [{ n: 'Ovale', i: 0, bank: 12 }, { n: 'Routier', i: 1 }, { n: 'Sinueux', i: 2 }, { n: 'Karting', i: 3 }];
  function tplNodes(i) {
    const T = TPL[i] || TPL[0], src = CE.TEMPLATES[T.i], o = fromPcs({ name: '', w: src.w, bord: src.bord, pcs: src.pcs, dec: 'camp', surf: 0, rel: 0, sd: 1 });
    if (T.bank) for (const q of o.nd) q[3] = T.bank;
    return { nd: o.nd, ps: o.ps, dir: 0, st: 1, ob: [], w: src.w, bord: src.bord };
  }

  /* ---------- définition du circuit pour le moteur ---------- */
  function profAt(P, u) {
    const n = P.length; if (!n) return 0; if (n === 1) return P[0][1];
    let k = n - 1; for (let j = 0; j < n; j++) if (P[j][0] <= u) k = j;
    const a = P[k], b = P[(k + 1) % n], ua = a[0], ub = b[0] <= ua ? b[0] + 1 : b[0], uu = u < ua ? u + 1 : u, f = clamp((uu - ua) / Math.max(1e-6, ub - ua), 0, 1);
    return a[1] + (b[1] - a[1]) * (1 - Math.cos(Math.PI * f)) / 2;
  }
  function elevRange(d, T) {          // point le plus bas et le plus haut (mêmes formules que le moteur de piste)
    const hills = d.hills || [], prof = d.prof || []; if (!hills.length && !prof.length) return [0, 0];
    const flat = d.segs[0][1] / 2 + 25, dist = (a, b) => { const x = Math.abs(a - b) % T; return x > T / 2 ? T - x : x; }; let lo = 1e9, hi = -1e9;
    for (let i = 0; i < T; i += 8) { const sw = i > T / 2 ? i - T : i, m = smooth01((Math.abs(sw) - flat) / 140); let h = prof.length ? profAt(prof, i / T) : 0; for (const [u, hh, w] of hills) { const sg = w * T, dd = dist(i, u * T); h += hh * Math.exp(-0.5 * (dd / sg) * (dd / sg)); } h *= m; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    return [lo, hi];
  }
  function makeDef(c, S) {
    const d = CE.makeDef(c, S), D = Math.PI / 2 - S.th0;
    if (S.prof) d.prof = S.prof;
    if (S.segs.some((s) => s[0] === 'A' && s[3] >= 2)) d.bankRamp = 30;          // relèvement virage par virage (le moteur lit l'angle de chaque arc)
    d.cw = !!c.dir; d.noStands = c.st === 0;
    d.objs = (c.ob || []).map((o) => { const r = toRaw(S, o[1], o[2]); return [o[0], r[0], r[1], o[3] * D2R + D]; });
    const [lo, hi] = elevRange(d, S.total); d.dz = hi - lo;
    if (lo < -0.15) d.terrain = true;          // la route descend sous le sol plat : sol en relief, percé au-dessus d'elle, quel que soit le décor (avant : un toit d'herbe sur sept décors sur dix)
    if (S.bridge) { const h = S.segs[0][1] / 2, w = (x) => ((x - h) % S.total + S.total) % S.total; d.bridge = { h: 8, flat: S.bridge.flat, ramp: S.bridge.ramp, up: w(S.bridge.uUp) < w(S.bridge.uLow) ? 'A' : 'B' }; }          // A : le passage qui vient en premier depuis la ligne
    return d;
  }
  function register(c) {
    if (!c || !Array.isArray(c.nd)) return false;
    const sig = JSON.stringify(c); if (CE.reg[c.id] === sig && TRACKS[c.id]) return true;
    const S = geo(c);
    if (!S.ok) { CE.unregister(c.id); return false; }
    const d = makeDef(c, S), had = c.id in CE.reg; CE.reg[c.id] = sig; TRACKS[c.id] = d;
    if (typeof TRACK_SVG !== 'undefined') TRACK_SVG[c.id] = CE.thumb(S.segs);
    FIELD[c.id] = clamp(Math.round(S.total / 55), 10, 22); REAL_LAPS[c.id] = clamp(Math.round(480000 / S.total), 4, 400);
    for (const D of CE.eligible()) if (!D.tracks.includes(c.id)) D.tracks.push(c.id);
    if (had && typeof Game !== 'undefined' && Game.trackId === c.id) Game.trackId = null;          // le décor est reconstruit à la prochaine course
    return true;
  }

  /* ---------- dessin à main levée → boucle de points ---------- */
  function rdp(P, eps) {          // simplification de Ramer-Douglas-Peucker (ligne ouverte)
    if (P.length < 3) return P.slice();
    const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; const st = [[0, P.length - 1]];
    while (st.length) {
      const [a, b] = st.pop(); let best = -1, bd = eps; const ax = P[a][0], az = P[a][1], dx = P[b][0] - ax, dz = P[b][1] - az, l = Math.hypot(dx, dz) || 1;
      const pt = Math.hypot(dx, dz) < 1e-9;          // boucle fermée : les deux bouts sont confondus, on mesure la distance au point
      for (let i = a + 1; i < b; i++) { const d = pt ? Math.hypot(P[i][0] - ax, P[i][1] - az) : Math.abs((P[i][0] - ax) * dz - (P[i][1] - az) * dx) / l; if (d > bd) { bd = d; best = i; } }
      if (best >= 0) { keep[best] = 1; st.push([a, best], [best, b]); }
    }
    return P.filter((_, i) => keep[i]);
  }
  function fitStroke(pts, w) {
    // 1) points réguliers tous les 5 m
    const P = [pts[0]]; for (const q of pts) { const l = P[P.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) >= 5) P.push(q); }
    if (P.length < 8) return null;
    let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    len += Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]);
    let scale = 1;
    if (len < 800) {          // dessin trop petit : on l'agrandit autour de son centre
      scale = 800 / len; let cx = 0, cz = 0; for (const q of P) { cx += q[0]; cz += q[1]; } cx /= P.length; cz /= P.length;
      for (const q of P) { q[0] = cx + (q[0] - cx) * scale; q[1] = cz + (q[1] - cz) * scale; } len *= scale;
    }
    // 2) moins de points : on simplifie de plus en plus jusqu'à 40 points au plus
    let eps = clamp(len * 0.006, 5, 22), V;
    for (let it = 0; it < 12; it++) {
      V = rdp(P.concat([P[0]]), eps); V.pop();
      // points trop proches : fusionnés
      for (let again = true; again && V.length > 3;) { again = false; for (let i = 0; i < V.length; i++) { const j = (i + 1) % V.length; if (Math.hypot(V[j][0] - V[i][0], V[j][1] - V[i][1]) < 28) { V[i] = [(V[i][0] + V[j][0]) / 2, (V[i][1] + V[j][1]) / 2]; V.splice(j, 1); again = true; break; } } }
      if (V.length <= 40) break; eps *= 1.35;
    }
    // presque alignés : retirés
    for (let again = true; again && V.length > 3;) {
      again = false;
      for (let i = 0; i < V.length; i++) { const a = V[(i - 1 + V.length) % V.length], b = V[i], c = V[(i + 1) % V.length], t1 = Math.atan2(b[0] - a[0], b[1] - a[1]), t2 = Math.atan2(c[0] - b[0], c[1] - b[1]); if (Math.abs(normAngle(t2 - t1)) < 7 * D2R) { V.splice(i, 1); again = true; break; } }
    }
    if (V.length < 3) return null;
    // rayon de chaque virage : les arcs voisins se touchent juste (le dessin reste rond)
    const n = V.length, rmin = rminOf(w), nd = [];
    for (let i = 0; i < n; i++) {
      const a = V[(i - 1 + n) % n], b = V[i], c = V[(i + 1) % n], Lp = Math.hypot(b[0] - a[0], b[1] - a[1]), Ln = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const ang = Math.abs(normAngle(Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1])));
      nd.push([Math.round(b[0]), Math.round(b[1]), clamp(Math.round(0.5 * Math.min(Lp, Ln) / Math.max(0.05, Math.tan(ang / 2))), rmin, 400), 0, 0]);
    }
    let ps = 0, best = -1; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(nd[j][0] - nd[i][0], nd[j][1] - nd[i][1]); if (l > best) { best = l; ps = i; } }          // stands sur la plus longue ligne droite
    return { nd, ps, scale };
  }
  return { OBJ, MAXN, MAXO, TPL, rminOf, geo, traceFrom, toRaw, san, fromPcs, tplNodes, makeDef, register, fitStroke, profAt };
})();
/* les circuits passent tous par les points (sauvegarde, codes, inscription dans le jeu) */
CE.san = CE2.san; CE.register = CE2.register;

/* ---------- code de partage OVT2 : points, stands, objets (les codes OVT1 restent lisibles) ---------- */
{
  const PRE = 'OVT2.', K = GhostShare.codec, enc1 = CircShare.encode, dec1 = CircShare.decode, OFF = 20000;
  CircShare.encode = function (c) {
    if (!c.nd) return enc1(c);
    const a = [2]; K.putS(a, c.name); K.putV(a, c.w); K.putV(a, Math.max(0, CE.DECORS.findIndex((d) => d.id === c.dec))); K.putV(a, c.surf); K.putV(a, c.rel); K.putV(a, c.bord); K.putV(a, c.sd);
    K.putV(a, c.dir ? 1 : 0); K.putV(a, c.st === 0 ? 0 : 1); K.putV(a, c.ps); K.putV(a, c.nd.length);
    for (const p of c.nd) { K.putV(a, p[0] + OFF); K.putV(a, p[1] + OFF); K.putV(a, p[2]); K.putV(a, p[3]); K.putV(a, p[4] + 100); }
    const ob = c.ob || []; K.putV(a, ob.length);
    for (const o of ob) { K.putV(a, Math.max(0, CE2.OBJ.findIndex((k) => k.id === o[0]))); K.putV(a, o[1] + OFF); K.putV(a, o[2] + OFF); K.putV(a, o[3]); }
    const h = K.sum(a, a.length); a.push(h >> 8, h & 255);
    return PRE + K.b64(a);
  };
  CircShare.decode = function (code) {
    if (typeof code !== 'string') return null; const s = code.replace(/\s+/g, '');
    if (s.indexOf(PRE) !== 0) return dec1(code);
    if (s.length > 6000) return null;
    const a = K.unb64(s.slice(PRE.length)); if (!a || a.length < 12) return null;
    const end = a.length - 2, h = K.sum(a, end); if ((h >> 8) !== a[end] || (h & 255) !== a[end + 1]) return null;
    let i = 0;
    const getV = () => { let v = 0, m = 1, b; do { if (i >= end || m > 2 ** 28) throw new Error('v'); b = a[i++]; v += (b % 128) * m; m *= 128; } while (b >= 128); return v; };
    const getS = () => { const n = getV(); if (n > 96 || i + n > end) throw new Error('s'); const t = new TextDecoder().decode(new Uint8Array(a.slice(i, i + n))); i += n; return t; };
    try {
      if (getV() !== 2) return null;
      const name = getS(), w = getV(), dec = getV(), surf = getV(), rel = getV(), bord = getV(), sd = getV(), dir = getV(), st = getV(), ps = getV(), n = getV();
      if (n < 3 || n > CE2.MAXN || dec >= CE.DECORS.length) return null;
      const nd = []; for (let j = 0; j < n; j++) nd.push([getV() - OFF, getV() - OFF, getV(), getV(), getV() - 100]);
      const m = getV(); if (m > CE2.MAXO) return null;
      const ob = []; for (let j = 0; j < m; j++) { const k = getV(); if (k >= CE2.OBJ.length) return null; ob.push([CE2.OBJ[k].id, getV() - OFF, getV() - OFF, getV()]); }
      if (i !== end) return null;
      return CE.san({ name, w, dec: CE.DECORS[dec].id, surf, rel, bord, sd, dir, st, ps, nd, ob }, '');
    } catch (e) { return null; }
  };
}

/* ---------- objets posés à la main : construits dans le décor 3D ---------- */
const UserObjs = (() => {
  let box = null, cone = null, cyl = null;
  function build(parent) {
    const d = Track.def; if (!d || !d.objs || !d.objs.length) return;
    if (!box) { box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); cone = new THREE.ConeGeometry(1, 1, 7).toNonIndexed(); cyl = new THREE.CylinderGeometry(1, 1, 1, 10).toNonIndexed(); }
    const pos = [], nor = [], col = [], tp = [], tu = [], ti = [], STY = trackStyle(), pj = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
    const O = new THREE.Matrix4(), P = new THREE.Matrix4(), W = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), nn = new THREE.Vector3(), N3 = new THREE.Matrix3();
    const put = (g, x, y, z, sx, sy, sz, c, ry) => {
      P.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, ry || 0), S.set(sx, sy, sz)); W.multiplyMatrices(O, P); N3.getNormalMatrix(W);
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(W); nn.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); pos.push(v.x, v.y, v.z); nor.push(nn.x, nn.y, nn.z); const k = nn.y > 0.5 ? 1 : nn.y < -0.5 ? 0.6 : 0.82; col.push(c[0] * k, c[1] * k, c[2] * k); }
    };
    const rnd = mulberry32(((Track.total * 97) | 0) + d.objs.length);
    const SEAT = (STY.seat || [0x3a4460, 0x323b55]).map(rgb), ROOF = rgb(STY.roof), BACK = rgb(STY.back), GREY = rgb(0x8a92a3), DARK = rgb(0x262b33), WHITE = rgb(0xe8ebf0), RED = rgb(0xd62839);
    const PEOPLE = [0xe63946, 0xf1faee, 0x457b9d, 0xffd166, 0x06d6a0, 0xef476f, 0x8d99ae, 0xf4a261].map(rgb);
    for (const [kind, rx, rz, ang] of d.objs) {
      const x = rx - (Track.cx || 0), z = rz - (Track.cz || 0); Track.project(x, z, pj);
      if (Math.abs(pj.lat) < Track.HW + 2) continue;          // jamais sur l'asphalte
      const y = typeof groundAt === 'function' ? groundAt(x, z) : 0; O.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, ang), S.set(1, 1, 1));
      if (kind === 'stand') {          // gradins face à l'avant (+z local), spectateurs, mur du fond, toit sur piliers
        for (let j = 0; j < 6; j++) {
          put(box, 0, 0.45 * (j + 1), 4.5 - j * 1.8, 30, 0.9 * (j + 1), 1.8, SEAT[j & 1]);
          for (let q = 0; q < 16; q++) if (rnd() < 0.75) put(box, -14 + q * 1.85 + rnd() * 0.6, 0.9 * (j + 1) + 0.45, 4.6 - j * 1.8, 0.55, 0.8, 0.5, PEOPLE[(rnd() * PEOPLE.length) | 0]);
        }
        put(box, 0, 5, -6.4, 30.4, 10, 0.5, BACK);
        put(box, 0, 9.9, -0.8, 31, 0.35, 12.5, ROOF, 0);
        for (const px of [-14.5, -5, 5, 14.5]) put(box, px, 4.9, 5.2, 0.4, 9.8, 0.4, GREY);
      } else if (kind === 'tree') {
        for (const [ox, oz, sc] of [[-3.5, -2, 1], [3.2, -3, 0.85], [0.3, 3.4, 1.15], [-4.6, 3.8, 0.7]]) {
          const g = GREENS[(rnd() * GREENS.length) | 0];
          put(box, ox, 1.0 * sc, oz, 0.5 * sc, 2.0 * sc, 0.5 * sc, TRUNK);
          for (const [r, hh, yy] of [[2.3, 3.2, 3.0], [1.8, 2.8, 4.9], [1.25, 2.4, 6.6]]) put(cone, ox, (yy - 0.4) * sc, oz, r * sc, hh * sc, r * sc, g);
        }
      } else if (kind === 'tyre') {          // mur de pneus : 8 piles de 4, bande blanche en haut
        for (let q = 0; q < 8; q++) for (let k = 0; k < 4; k++) put(cyl, -3.5 + q, 0.17 + k * 0.33, 0, 0.46, 0.31, 0.46, k === 3 && q % 2 ? WHITE : k === 3 ? RED : DARK);
      } else if (kind === 'sign') {          // panneau publicitaire sur deux poteaux (face imprimée vers l'avant)
        for (const px of [-5, 5]) put(box, px, 3, -0.62, 0.3, 6, 0.3, GREY);          // poteaux derrière : ils ne cachent pas le logo
        put(box, 0, 4.4, -0.35, 13.2, 4.2, 0.25, rgb(0x7a828e));
        const [u0, v0, u1, v1] = Marques.uv((ti.length / 6) * 5, false), base = tp.length / 3;
        for (const [lx, ly] of [[-6.5, 2.4], [6.5, 2.4], [6.5, 6.4], [-6.5, 6.4]]) { v.set(lx, ly, -0.2).applyMatrix4(O); tp.push(v.x, v.y, v.z); }
        tu.push(u0, v0, u1, v0, u1, v1, u0, v1);
        ti.push(base, base + 1, base + 2, base, base + 2, base + 3);
      } else if (kind === 'house') {          // bâtiment : murs, toit à deux pans, porte et fenêtres
        const wall = rgb([0xd9cbb2, 0xc8d2dc, 0xe3d6c4][(rnd() * 3) | 0]), roof = rgb([0x8c3b2e, 0x4a5568, 0x6b4f3a][(rnd() * 3) | 0]);
        put(box, 0, 3, 0, 16, 6, 10, wall);
        put(box, 0, 6.25, 0, 16.8, 0.5, 10.8, roof); put(box, 0, 7.1, 0, 16.6, 1.2, 6.5, roof); put(box, 0, 7.9, 0, 16.4, 0.6, 2.4, roof);          // toit en gradins
        put(box, -5, 1.3, 5.05, 2.2, 2.6, 0.1, DARK);
        for (const wx of [-1, 3, 6]) put(box, wx, 3.6, 5.05, 1.8, 1.4, 0.1, rgb(0x9fc3e6));
      }
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'userObjs'; m.userData.noLift = true; parent.add(m);
    }
    if (tp.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); g.setIndex(ti); g.computeVertexNormals();
      const m = new THREE.Mesh(g, Marques.mat('net')); m.userData.noLift = true; parent.add(m);
    }
  }
  return { build };
})();
{
  const bw = buildWorld; buildWorld = function (parent) { const r = bw.apply(this, arguments); try { UserObjs.build(parent); } catch (e) { console.warn(e); } return r; };
  const cf = Track.configure; Track.configure = function (d) {
    const O = cf.apply(this, arguments);
    if (d && d.noStands && O.stands) O.stands.length = 0;          // « Tribunes automatiques : non »
    else if (d && d.objs && d.objs.length && O.stands && O.stands.length) {          // une tribune automatique laisse la place aux objets posés à la main
      const pj = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 }, lat0 = O.standLat, cuts = [], out = [];
      for (const o of d.objs) { O.project(o[1] - O.cx, o[2] - O.cz, pj); cuts.push([pj.s, pj.lat]); }
      for (const [a, b, t, main] of O.stands) {
        const l1 = lat0 + 12, l2 = lat0 - t * 1.8 - 16; let parts = [[a, b]];
        for (const [s, lat] of cuts) { if (lat > l1 || lat < l2) continue; const ss = a + ((s - a) % O.total + O.total) % O.total; parts = parts.flatMap(([x, y]) => (ss + 25 <= x || ss - 25 >= y ? [[x, y]] : [[x, ss - 25], [ss + 25, y]].filter(([q0, q1]) => q1 - q0 >= 30))); }
        for (const [x, y] of parts) out.push([x, y, t, main]);
      }
      O.stands = out;
    }
    return O;
  };
}

/* ---------- écran de l'éditeur 2D ---------- */
const CED_TOOLS = [['draw', '✎', 'Dessiner'], ['edit', '●', 'Points'], ['obj', '▲', 'Objets'], ['pit', 'P', 'Stands'], ['set', '⚙', 'Circuit'], ['files', '☰', 'Mes circuits']];
const CED_HINT = {
  draw: 'Dessine la boucle d\'un seul trait, au doigt ou à la souris. Le jeu en fait des lignes droites et des virages.',
  edit: 'Tire un point pour le déplacer. Touche la piste pour ajouter un point. Touche un point pour régler son virage.',
  obj: 'Touche le plan pour poser l\'objet choisi. Tire un objet pour le déplacer.',
  pit: 'Touche une ligne droite pour y mettre les stands et la ligne d\'arrivée.',
  set: 'Fais glisser le plan pour le déplacer, molette ou deux doigts pour zoomer.',
  files: 'Fais glisser le plan pour le déplacer, molette ou deux doigts pour zoomer.'
};
Object.assign(Game, {
  ced: { open: false, tool: 'edit', sel: -1, osel: -1, kind: 'stand', view: null, S: null, drag: null, stroke: null, pts: new Map(), ask: '', code: '', dirty: false, slide: null },
  cedOpen: false,
  cedCur() { return this.edCur(); },
  showEditor(id) {
    this.endSpecial(); this.hideTitle(); this.hideCareers && this.hideCareers(); this.hideQuick(); $('results').classList.remove('on');
    if (this.mode !== 'quick') this.setMode('quick');
    if (this.race.state !== 'menu') this.race.state = 'menu';
    Ghost.hide(); Save.clearOver();
    const E = this.edState, C = this.ced, L = this.edList();
    if (id) E.id = id;
    if (!this.edCur()) E.id = L.length ? L[0].id : '';
    if (!this.edCur()) { this.cedNew(1, true); C.tool = 'draw'; }
    C.sel = -1; C.osel = -1; C.view = null; C.ask = '';
    this.cedOpen = true; C.open = true; $('ced').classList.add('on'); this.syncMenu();
    this.cedSync(); this.cedRender(); requestAnimationFrame(() => this.cedDraw());
  },
  hideEditor() { if (!this.cedOpen) return; this.cedOpen = false; this.ced.open = false; this.ced.drag = null; this.ced.stroke = null; $('ced').classList.remove('on'); this.syncMenu(); },
  /* nouveau circuit à partir d'un modèle */
  cedNew(t, silent) {
    const L = this.edList(); if (L.length >= CE.MAXC) { this.toast(T('{n} circuits au maximum', { n: CE.MAXC }), 1600); return false; }
    const tp = CE2.tplNodes(t), n = CE.san(Object.assign({ name: T(CE2.TPL[t].n) + ' ' + (L.length + 1), dec: 'camp', surf: 0, rel: 0, sd: 1 + Math.floor(Math.random() * 9999) }, tp), CE.newId(L));
    L.push(n); this.edState.id = n.id; this.edState.undo = []; this.ced.sel = -1; this.ced.osel = -1; this.ced.view = null;
    CE.register(n); this.persist(); if (!silent) { this.cedSync(); this.cedRender(); this.cedDraw(); }
    return true;
  },
  /* géométrie du circuit choisi (recalculée à chaque changement) */
  cedSync() { const c = this.edCur(); this.ced.S = c ? CE2.geo(c) : null; },
  /* modification avec annulation ; le circuit est réinscrit et sauvegardé */
  cedMut(fn, noUndo) {
    const L = this.edList(), E = this.edState, i = L.findIndex((x) => x.id === E.id); if (i < 0) return;
    const old = JSON.stringify(L[i]), d = JSON.parse(old); fn(d); const n = CE.san(d, E.id); if (!n) return;
    if (!noUndo) { E.undo.push(old); if (E.undo.length > 40) E.undo.shift(); }
    this.ced.ask = ''; L[i] = n; this.cedAfter(old, n);
  },
  cedAfter(oldJson, n) {
    const geoK = (x) => JSON.stringify([x.w, x.nd, x.ps, x.dir, x.surf, x.rel, x.sd, x.bord]), changed = !oldJson || geoK(JSON.parse(oldJson)) !== geoK(n);
    if (oldJson && changed) this.edPurge(n.id);
    const ok = CE.register(n); if (ok && oldJson && changed && !this.root.meta.ach.ed_make) this.m3Award('ed_make');
    this.persist(); this.cedSync(); this.cedRender(); this.cedDraw();
  },
  /* ---------- vue : mètres → pixels ---------- */
  cedFit() {
    const C = this.ced, S = C.S, cv = $('cedCv'), c = this.edCur(); if (!cv || !c) return;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const add = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
    if (S && S.pts && S.pts.length) for (const p of S.pts) add(p[0], p[1]); for (const p of c.nd) add(p[0], p[1]); for (const o of c.ob || []) add(o[1], o[2]);
    const w = cv.clientWidth || 600, h = cv.clientHeight || 400, mL = 24, mR = 70, mT = 50, mB = 64;          // marges : échelle en haut, zoom à droite, aide en bas
    const k = clamp(Math.min((w - mL - mR) / Math.max(60, x1 - x0), (h - mT - mB) / Math.max(60, z1 - z0)), 0.05, 6);
    C.view = { k, ox: mL + (w - mL - mR) / 2 - (x0 + x1) / 2 * k, oy: mT + (h - mT - mB) / 2 - (z0 + z1) / 2 * k };
  },
  cedW2S(x, z) { const v = this.ced.view; return [x * v.k + v.ox, z * v.k + v.oy]; },
  cedS2W(X, Y) { const v = this.ced.view; return [(X - v.ox) / v.k, (Y - v.oy) / v.k]; },
  cedZoom(f, X, Y) {
    const v = this.ced.view, cv = $('cedCv'); if (!v || !cv) return; if (X == null) { X = cv.clientWidth / 2; Y = cv.clientHeight / 2; }
    const k = clamp(v.k * f, 0.04, 8), r = k / v.k; v.ox = X - (X - v.ox) * r; v.oy = Y - (Y - v.oy) * r; v.k = k; this.cedDraw();
  },
  /* ---------- dessin du plan ---------- */
  cedDraw() {
    const C = this.ced, cv = $('cedCv'), c = this.edCur(); if (!this.cedOpen || !cv || !c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    if (!C.view) this.cedFit();
    const g = cv.getContext('2d'), S = C.S, v = C.view, k = v.k, P = (x, z) => [x * k + v.ox, z * k + v.oy];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const BG = { des: '#b99b62', nei: '#dfe7ef', vil: '#4b525c', por: '#56606b', mer: '#2f6f86', mont: '#5c7550' }[c.dec] || '#2d6b3c';
    g.fillStyle = BG; g.fillRect(0, 0, w, h);
    // quadrillage : 50 m (et 250 m plus marqué)
    const light = c.dec === 'nei' || c.dec === 'des';
    for (const [step, a] of [[50, 0.07], [250, 0.16]]) {
      if (step * k < 9) continue; g.strokeStyle = light ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'; g.lineWidth = 1; g.beginPath();
      const [wx0, wz0] = this.cedS2W(0, 0), [wx1, wz1] = this.cedS2W(w, h);
      for (let x = Math.floor(wx0 / step) * step; x <= wx1; x += step) { const X = x * k + v.ox; g.moveTo(X, 0); g.lineTo(X, h); }
      for (let z = Math.floor(wz0 / step) * step; z <= wz1; z += step) { const Y = z * k + v.oy; g.moveTo(0, Y); g.lineTo(w, Y); }
      g.stroke();
    }
    // objets (sous la piste)
    for (let i = 0; i < (c.ob || []).length; i++) this.cedDrawObj(g, c.ob[i], i === C.osel && C.tool === 'obj');
    if (S && S.pts && S.pts.length > 1) {
      const path = () => { g.beginPath(); S.pts.forEach((p, i) => { const q = P(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); };
      g.lineJoin = 'round'; g.lineCap = 'round';
      const B = CE.BORD[c.bord] || CE.BORD[0];
      path(); g.strokeStyle = 'rgba(210,214,222,.55)'; g.lineWidth = Math.max(4, (c.w + 2 * Math.min(B.apron, 5)) * k); g.stroke();
      path(); g.strokeStyle = S.ok ? (c.surf === 1 ? '#7a5a3a' : c.surf === 2 ? '#c9d8e6' : '#3a3f48') : '#6a2f35'; g.lineWidth = Math.max(3, c.w * k); g.stroke();
      path(); g.setLineDash([6, 8]); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]);
      // relèvement : les virages relevés en orange
      for (const o of S.cor) { const bk = S.V[o.v].bk, sgOk = S.tau[o.v] > 0; if (!bk || !sgOk) continue; g.beginPath(); let first = true; for (const p of S.pts) { if (Math.abs(p[2] - o.s) < S.R[o.v] * Math.abs(S.tau[o.v]) / 2) { const q = P(p[0], p[1]); if (first) { g.moveTo(q[0], q[1]); first = false; } else g.lineTo(q[0], q[1]); } } g.strokeStyle = 'rgba(255,150,40,.85)'; g.lineWidth = Math.max(2, c.w * k * 0.35); g.stroke(); }
      // pont (OVALIA 5) : la branche du dessus est redessinée par-dessus l'autre, bordée de béton, sur toute sa partie relevée
      if (S.bridge && S.ok) {
        const br = S.bridge, du = (x) => { const d = Math.abs(x - br.uUp) % S.total; return Math.min(d, S.total - d); }, R = br.flat + br.ramp, seg = () => { g.beginPath(); let first = true; for (const p of S.pts) { if (du(p[2]) > R) { first = true; continue; } const q = P(p[0], p[1]); if (first) { g.moveTo(q[0], q[1]); first = false; } else g.lineTo(q[0], q[1]); } };
        g.lineCap = 'butt'; seg(); g.strokeStyle = '#c9ccd2'; g.lineWidth = Math.max(5, (c.w + 2 * Math.min(B.apron, 5) + 3) * k); g.stroke();
        seg(); g.strokeStyle = '#3a3f48'; g.lineWidth = Math.max(3, c.w * k); g.stroke(); g.lineCap = 'round';
        const m = S.pts.reduce((a, p) => (du(p[2]) < du(a[2]) ? p : a), S.pts[0]), q = P(m[0], m[1]);
        g.font = 'bold 12px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(T('PONT'), q[0], q[1] - Math.max(14, c.w * k));
      }
      // stands : une bande à gauche du sens de la course (intérieur de la boucle) ou à droite (extérieur)
      const pit = S.segs[0][1], side = 1, lat = (c.w / 2 + 8) * side, thp = S.th0, lx = Math.cos(thp), lz = -Math.sin(thp), fx = Math.sin(thp), fz = Math.cos(thp);
      const a0 = 0.12 * pit, a1 = 0.88 * pit, p0 = P(S.P0.x + fx * a0 + lx * lat, S.P0.z + fz * a0 + lz * lat), p1 = P(S.P0.x + fx * a1 + lx * lat, S.P0.z + fz * a1 + lz * lat);
      g.strokeStyle = '#ffd23f'; g.lineWidth = Math.max(3, 9 * k); g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
      const lab = lat + 4 + 8 / k, pm = P(S.P0.x + fx * pit / 2 + lx * lab, S.P0.z + fz * pit / 2 + lz * lab);          // le texte part du côté opposé à la piste : il ne chevauche plus la barre
      g.font = 'bold 12px Barlow, sans-serif'; g.textAlign = lx > 0.35 ? 'left' : lx < -0.35 ? 'right' : 'center'; g.textBaseline = lz > 0.35 ? 'top' : lz < -0.35 ? 'bottom' : 'middle'; g.fillStyle = '#ffd23f'; g.fillText(T('STANDS'), pm[0], pm[1]);
      // ligne d'arrivée (damier)
      const sx = S.P0.x + fx * pit / 2, sz = S.P0.z + fz * pit / 2, hw = c.w / 2;
      for (let j = 0; j < 8; j++) { const q0 = P(sx + lx * (-hw + j * c.w / 8), sz + lz * (-hw + j * c.w / 8)), q1 = P(sx + lx * (-hw + (j + 1) * c.w / 8), sz + lz * (-hw + (j + 1) * c.w / 8)); g.strokeStyle = j & 1 ? '#111' : '#fff'; g.lineWidth = Math.max(3, 3 * k); g.lineCap = 'butt'; g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.stroke(); }
      g.lineCap = 'round';
      // sens de la course : chevrons
      const step = Math.max(120, 60 / k); let next = step * 0.5;
      for (const p of S.pts) { if (p[2] < next) continue; next += step; const q = P(p[0], p[1]), a = p[4], s = Math.max(4, Math.min(9, c.w * k * 0.35)), dx = Math.sin(a), dz = Math.cos(a), nx = Math.cos(a), nz = -Math.sin(a); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(q[0] - dx * s + nx * s, q[1] - dz * s + nz * s); g.lineTo(q[0] + dx * s * 0.6, q[1] + dz * s * 0.6); g.lineTo(q[0] - dx * s - nx * s, q[1] - dz * s - nz * s); g.stroke(); }
    }
    if (S && (!S.pts || S.pts.length < 2)) { g.strokeStyle = '#ff5a5f'; g.lineWidth = Math.max(3, c.w * k); g.lineJoin = 'round'; g.beginPath(); c.nd.forEach((p, i) => { const q = P(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.stroke(); }          // boucle impossible (un « 8 ») : on montre quand même les points reliés
    // points : la ligne qui les relie, puis les poignées
    const edit = C.tool === 'edit', nd = c.nd;
    if (edit || C.tool === 'pit') { g.strokeStyle = 'rgba(255,255,255,.28)'; g.setLineDash([3, 5]); g.lineWidth = 1; g.beginPath(); nd.forEach((p, i) => { const q = P(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.stroke(); g.setLineDash([]); }
    if (C.tool !== 'obj') {
      const bad = new Set(); if (S && S.ok === false) for (let i = 0; i < S.n; i++) if (S.R[i] && S.R[i] < S.rmin - 0.5) bad.add(S.V[i].k);
      nd.forEach((p, i) => {
        const q = P(p[0], p[1]), r = edit ? (i === C.sel ? 11 : 8) : 5;
        g.beginPath(); g.arc(q[0], q[1], r, 0, Math.PI * 2);
        g.fillStyle = bad.has(i) ? '#ff5a5f' : p[4] > 0 ? 'hsl(' + (40 - p[4] * 0.5) + ',95%,60%)' : p[4] < 0 ? 'hsl(205,85%,' + (62 + p[4] * 0.4) + '%)' : '#f1f4fa'; g.fill();
        g.lineWidth = i === C.sel && edit ? 3 : 1.5; g.strokeStyle = i === C.sel && edit ? '#ffd23f' : '#0b1020'; g.stroke();
        if (edit && (k > 0.18 || i === C.sel)) { g.fillStyle = '#0b1020'; g.font = 'bold 10px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), q[0], q[1] + 0.5); }
        if (edit && (p[3] || p[4]) && k > 0.12) { g.fillStyle = '#fff'; g.font = 'bold 11px Barlow, sans-serif'; g.textAlign = 'left'; g.fillText((p[3] ? '↗' + p[3] + '° ' : '') + (p[4] ? (p[4] > 0 ? '+' : '') + p[4] + ' m' : ''), q[0] + 12, q[1] - 10); }
      });
    }
    // trait en cours de dessin
    if (C.stroke && C.stroke.length > 1) { g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); C.stroke.forEach((p, i) => { const q = P(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); }
    // échelle
    const sc = [10, 20, 50, 100, 200, 500, 1000, 2000].find((m) => m * k > 70) || 2000;
    g.fillStyle = 'rgba(11,16,32,.75)'; g.fillRect(10, 10, sc * k + 20, 26); g.fillStyle = '#fff'; g.fillRect(20, 26, sc * k, 3); g.font = 'bold 11px Barlow, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(sc >= 1000 ? sc / 1000 + ' km' : sc + ' m', 20, 22);
  },
  cedObjPoly(o) {
    const K = CE2.OBJ.find((q) => q.id === o[0]) || CE2.OBJ[0], a = o[3] * Math.PI / 180, fx = Math.sin(a), fz = Math.cos(a), lx = Math.cos(a), lz = -Math.sin(a), hw = K.w / 2, hd = K.d / 2;
    return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, w]) => [o[1] + lx * u + fx * w, o[2] + lz * u + fz * w]);
  },
  cedDrawObj(g, o, sel) {
    const K = CE2.OBJ.find((q) => q.id === o[0]) || CE2.OBJ[0], pts = this.cedObjPoly(o).map((p) => this.cedW2S(p[0], p[1])), k = this.ced.view.k;
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.fillStyle = K.col; g.globalAlpha = 0.92; g.fill(); g.globalAlpha = 1; g.lineWidth = sel ? 3 : 1; g.strokeStyle = sel ? '#ffd23f' : 'rgba(0,0,0,.55)'; g.stroke();
    // l'avant de l'objet (le côté qui regarde) : un trait clair
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(pts[3][0], pts[3][1]); g.lineTo(pts[2][0], pts[2][1]); g.stroke();
    const c = this.cedW2S(o[1], o[2]), a = o[3] * Math.PI / 180, L = Math.max(10, K.d * k * 0.8);
    if (sel || k > 0.25) { g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] + Math.sin(a) * L, c[1] + Math.cos(a) * L); g.stroke(); }
    if (k > 0.3) { g.fillStyle = '#fff'; g.font = 'bold 10px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T(K.n), c[0], c[1] - K.d * k / 2 - 9); }
  },
  /* ---------- panneau de droite ---------- */
  cedRender() {
    const C = this.ced, E = this.edState, c = this.edCur(), S = C.S, side = $('cedSide'); if (!side) return;
    const keep = side.scrollTop; $('cedName').textContent = c ? c.name : '';
    const chip = (on, act, txt, extra) => '<div class="chip' + (on ? ' on' : '') + (extra || '') + '" data-ce="' + act + '" role="button">' + txt + '</div>';
    const card = (title, body) => '<div class="cedcard">' + (title ? '<h3>' + title + '</h3>' : '') + body + '</div>';
    let h = '';
    // état du circuit et actions principales
    if (c && S) {
      const reg = TRACKS[c.id], corners = S.segs.filter((s) => s[0] === 'A').length;
      h += '<div class="cedcard cedstat">' + (S.ok ? '<b class="cedok">✓ ' + T('Circuit valide') + '</b>' : '<b class="cedbad">⚠ ' + T('À corriger') + '</b>') +
        '<div class="qtags"><span>' + Math.round(S.total / 10) / 100 + ' km</span><span>' + T('{n} virages', { n: corners }) + '</span>' + (S.ok && reg ? '<span>' + T('tour ≈ {t}', { t: fmtTime(reg.lapEst) }) + '</span>' : '') + (S.ok && reg && reg.dz > 0.5 ? '<span>' + T('dénivelé {n} m', { n: Math.round(reg.dz) }) + '</span>' : '') + '</div>' +
        (S.issues.length ? '<div class="qnote edissues">' + S.issues.map((x) => '⚠ ' + T(x[0], x[1])).join('<br>') + '</div>' : '') +
        (S.warns.length ? '<div class="qnote">' + S.warns.slice(0, 3).map((x) => '• ' + T(x[0], x[1])).join('<br>') + '</div>' : '') +
        '<div class="btn qgo' + (S.ok ? '' : ' off') + '" data-ce="try" role="button">' + T('ESSAYER') + '</div>' +
        '<div class="chips">' + chip(false, 'race', T('Faire une course'), S.ok ? '' : ' off') + chip(false, 'undo', '↶ ' + T('Annuler le dernier trait'), E.undo.length ? '' : ' off') + chip(false, 'fit', '⤢ ' + T('Tout voir')) + '</div></div>';
    }
    h += '<div class="cedtools" role="toolbar" aria-label="' + T('Outils') + '">' + CED_TOOLS.map(([id, ic, n]) => '<div class="cedtool' + (C.tool === id ? ' on' : '') + '" data-ce="tool:' + id + '" role="button" aria-pressed="' + (C.tool === id) + '"><i aria-hidden="true">' + ic + '</i>' + T(n) + '</div>').join('') + '</div>';
    if (!c) { side.innerHTML = h; return; }
    const range = (id, lab, val, min, max, step, unit, dis, note) => '<div class="cedrow' + (dis ? ' dis' : '') + '"><label for="cei_' + id + '">' + lab + '</label><input type="range" id="cei_' + id + '" data-cei="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"' + (dis ? ' disabled' : '') + '><output id="ceo_' + id + '">' + val + unit + '</output></div>' + (note ? '<div class="qnote">' + note + '</div>' : '');
    if (C.tool === 'draw') {
      h += card(T('Dessiner'), '<p class="qnote">' + T('Dessine la boucle d\'un seul trait, au doigt ou à la souris. Le jeu en fait des lignes droites et des virages, puis tu peux tirer chaque point.') + '</p><p class="qnote">' + T('La boucle se referme toujours : si tu t\'arrêtes avant le départ, le dernier point est relié au premier.') + '</p>');
    } else if (C.tool === 'edit') {
      const i = C.sel, p = c.nd[i];
      if (p) {
        const vi = S ? S.V.findIndex((v) => v.k === i) : -1, tau = vi >= 0 ? S.tau[vi] : 0, realR = vi >= 0 ? S.R[vi] : 0, isTurn = Math.abs(tau) > 0.01, left = tau > 0;
        const onPit = S && vi >= 0 && (vi === S.ps || vi === (S.ps + 1) % S.n);
        h += card(T('Point {n}', { n: i + 1 }) + ' <small>' + (isTurn ? T(left ? 'virage à gauche' : 'virage à droite') + ' ' + Math.round(Math.abs(tau) * 180 / Math.PI) + '°' : T('tout droit')) + '</small>',
          range('r', T('Rayon'), p[2], CE2.rminOf(c.w), 400, 5, ' m', !isTurn, isTurn && realR && realR < p[2] - 1 ? T('Rayon réel : {n} m (les points voisins sont trop près pour plus large).', { n: Math.round(realR) }) : '') +
          range('bk', T('Relèvement'), p[3], 0, 30, 1, '°', !isTurn || !left, isTurn && !left ? T('Le relèvement ne se fait que dans les virages à gauche (vers l\'intérieur de la boucle).') : '') +
          range('h', T('Hauteur'), p[4], -30, 60, 1, ' m', false, onPit ? T('La ligne des stands reste plate : la hauteur de ce point ne compte qu\'en sortant de la ligne droite.') : '') +
          '<div class="chips">' + chip(false, 'nav:-1', '◀ ' + T('Point précédent')) + chip(false, 'nav:1', T('Point suivant') + ' ▶') + '</div>' +
          '<div class="chips" style="margin-top:6px">' + chip(false, 'ndel', '✕ ' + T('Retirer ce point'), c.nd.length > 3 ? ' danger' : ' off') + '</div>');
      } else h += card(T('Points'), '<p class="qnote">' + T('Tire un point pour le déplacer. Touche la piste pour ajouter un point. Touche un point pour régler son virage : rayon, relèvement, hauteur.') + '</p><p class="qnote">' + T('Couleurs : orange = point en hauteur, bleu = point en creux, rouge = virage trop serré.') + '</p>' +
        '<div class="chips">' + chip(false, 'nav:1', T('Choisir le premier point')) + '</div>');
    } else if (C.tool === 'obj') {
      const ob = c.ob || [], o = ob[C.osel];
      h += card(T('Objets') + ' <small>' + ob.length + ' / ' + CE2.MAXO + '</small>', '<div class="chips">' + CE2.OBJ.map((K) => chip(C.kind === K.id, 'kind:' + K.id, '<i class="cedsw" style="background:' + K.col + '"></i>' + T(K.n))).join('') + '</div>' +
        '<p class="qnote">' + T('Touche le plan pour poser l\'objet choisi (jamais sur la piste). Tire un objet pour le déplacer. Le trait blanc montre son avant.') + '</p>');
      if (o) h += card(T((CE2.OBJ.find((K) => K.id === o[0]) || CE2.OBJ[0]).n), range('ang', T('Angle'), o[3], 0, 355, 5, '°') +
        '<div class="chips">' + chip(false, 'rot:-15', '↺ 15°') + chip(false, 'rot:15', '↻ 15°') + chip(false, 'face', T('Tourner vers la piste')) + '</div>' +
        '<div class="chips" style="margin-top:6px">' + chip(false, 'odel', '✕ ' + T('Retirer cet objet'), ' danger') + '</div>');
    } else if (C.tool === 'pit') {
      h += card(T('Stands'), '<p class="qnote">' + T('Touche une ligne droite du plan : les stands et la ligne d\'arrivée y vont (150 m de ligne droite au moins).') + '</p>' +
        '<div class="qh">' + T('Côté des stands') + '</div><div class="chips">' + chip(!c.dir, 'dir:0', T('Intérieur de la boucle')) + chip(!!c.dir, 'dir:1', T('Extérieur de la boucle')) + '</div>' +
        '<p class="qnote">' + T('Les stands sont toujours à gauche de la voiture : changer de côté change aussi le sens de la course.') + '</p>' +
        '<div class="qh">' + T('Tribunes automatiques') + '</div><div class="chips">' + chip(c.st !== 0, 'st:1', T('Oui')) + chip(c.st === 0, 'st:0', T('Non')) + '</div>' +
        '<p class="qnote">' + T('Non : seules les tribunes que tu poses (outil Objets) sont construites.') + '</p>');
    } else if (C.tool === 'set') {
      const qc = (k, opts, cur) => '<div class="chips">' + opts.map(([v, t]) => chip(String(v) === String(cur), k + ':' + v, t)).join('') + '</div>';
      h += card(T('Circuit'), '<div class="cedrow"><label for="cedNameIn">' + T('Nom') + '</label><input id="cedNameIn" class="qinput" maxlength="24" value="' + escH(c.name) + '"></div>' +
        '<div class="qh">' + T('Largeur de la piste') + '</div>' + qc('w', [10, 12, 14, 16, 18, 20, 24].map((v) => [v, v + ' m']), c.w) +
        '<div class="qh">' + T('Décor') + '</div>' + qc('dec', CE.DECORS.map((d) => [d.id, T(d.n)]), c.dec) +
        '<div class="qh">' + T('Revêtement') + '</div>' + qc('surf', CE.SURF.map((s, i) => [i, T(s.n)]), c.surf) +
        '<div class="qh">' + T('Bordures') + '</div>' + qc('bord', CE.BORD.map((b, i) => [i, T(b.n)]), c.bord) +
        '<div class="qh">' + T('Relief automatique') + '</div>' + qc('rel', CE.RELIEF.map((r, i) => [i, T(r.n)]), c.rel) + (c.rel ? '<div class="chips" style="margin-top:6px">' + chip(false, 'seed', T('Autre relief')) + '</div>' : '') +
        '<p class="qnote">' + T('Le relief automatique s\'ajoute à la hauteur que tu donnes à chaque point.') + '</p>');
    } else if (C.tool === 'files') {
      const L0 = this.edList();
      h += card(T('Mes circuits') + ' <small>' + L0.length + ' / ' + CE.MAXC + '</small>', '<div class="cedlist">' + L0.map((x) => '<div class="it' + (x.id === E.id ? ' on' : '') + (CE.reg[x.id] ? '' : ' bad') + '" data-ce="pick:' + x.id + '" role="button"><svg class="trk" viewBox="0 0 160 100" aria-hidden="true"><path d="' + (TRACK_SVG[x.id] || 'M20 50H140') + '"/></svg><span>' + escH(x.name) + '</span></div>').join('') + '</div>' +
        '<div class="qh">' + T('Nouveau circuit') + '</div><div class="chips">' + CE2.TPL.map((t, i) => chip(false, 'new:' + i, T(t.n))).join('') + chip(false, 'newdraw', '✎ ' + T('Dessin libre')) + '</div>' +
        '<div class="chips" style="margin-top:8px">' + chip(false, 'dup', T('Dupliquer')) + chip(C.ask === c.id, 'del', C.ask === c.id ? T('Confirmer la suppression') : T('Supprimer'), ' danger') + chip(false, 'champ', T('Championnat avec mes circuits'), L0.length > 1 ? '' : ' off') + '</div>');
      h += card(T('Code de partage'), '<textarea id="cedCode" class="qinput ghcode" rows="3" spellcheck="false" autocomplete="off" placeholder="OVT2.…" aria-label="' + T('Code de circuit') + '">' + escH(C.code || '') + '</textarea>' +
        '<div class="chips">' + chip(false, 'copy', T('Copier le code du circuit')) + chip(false, 'share', T('Partager le lien')) + chip(false, 'imp', T('Importer ce code')) + '</div>' +
        '<p class="qnote">' + T('Les circuits créés se partagent par code ou par lien ; l\'hôte d\'un salon en ligne peut aussi proposer les siens (leur définition est envoyée aux invités).') + '</p>');
    }
    side.innerHTML = h; side.scrollTop = keep;
    const hn = $('cedHint'), ht = T(CED_HINT[C.tool] || ''); if (hn.textContent !== ht) { hn.textContent = ht; hn.classList.remove('off'); }          // l'aide revient à chaque changement d'outil
  },
  /* ---------- actions des boutons ---------- */
  cedAct(a) {
    const C = this.ced, E = this.edState, c = this.edCur(), p = a.split(':'), k = p[0], L = this.edList();
    if (k === 'tool') { C.tool = p[1]; C.drag = null; C.stroke = null; if (C.tool !== 'files') C.ask = ''; this.cedRender(); this.cedDraw(); return; }
    if (k === 'fit') { this.cedFit(); this.cedDraw(); return; }
    if (k === 'zoom') { this.cedZoom(+p[1]); return; }
    if (k === 'new') { if (this.cedNew(+p[1])) { C.tool = 'edit'; this.cedRender(); } return; }
    if (k === 'newdraw') { if (this.cedNew(1)) { C.tool = 'draw'; this.cedRender(); this.toast(T('Dessine ta boucle sur le plan'), 2000); } return; }
    if (k === 'pick') { if (L.some((x) => x.id === p[1])) { E.id = p[1]; E.undo = []; C.sel = -1; C.osel = -1; C.view = null; C.ask = ''; this.cedSync(); this.cedRender(); this.cedDraw(); } return; }
    if (k === 'imp') {
      const ta = $('cedCode'), raw = ta ? ta.value.trim() : '', r = CircShare.decode(raw);
      if (!r) { this.toast(T(!raw ? 'Colle d\'abord un code de circuit' : !/^OVT[12]\./.test(raw) ? 'Ce code ne commence pas par OVT1. ou OVT2. : ce n\'est pas un code de circuit' : raw.length > 6000 ? 'Code trop long : il a peut-être été collé deux fois' : 'Code de circuit invalide ou abîmé : recopie-le en entier'), 2600); return; }
      if (typeof netFilter === 'function') r.name = netFilter(r.name);          // nom partagé : pas d'insulte ni de coordonnées
      if (L.length >= CE.MAXC) {
        /* plein : proposer de remplacer le circuit choisi, en deux temps (confirmation) */
        if (C.ask !== 'imp-replace') { C.ask = 'imp-replace'; this.toast(T('{n} circuits au maximum : touche encore Importer pour remplacer « {c} » par celui-ci.', { n: CE.MAXC, c: c ? c.name : '' }), 4200); return; }
        C.ask = '';
        const old = this.edCur(); if (!old) return;
        this.edScrub(old.id); CE.unregister(old.id);
        r.id = old.id; L[L.findIndex((x) => x.id === old.id)] = r; E.id = r.id; E.undo = []; C.code = ''; C.view = null;
        this.m3Award('ed_share'); this.toast(T('Circuit importé : {n} (remplace « {c} »)', { n: r.name, c: old.name }), 2800);
        CE.register(r); this.persist(); this.cedSync(); this.cedRender(); this.cedDraw(); return;
      }
      r.id = CE.newId(L); L.push(r); E.id = r.id; E.undo = []; C.code = ''; C.view = null; this.m3Award('ed_share'); this.toast(T('Circuit importé : {n}', { n: r.name }), 2400);
      CE.register(r); this.persist(); this.cedSync(); this.cedRender(); this.cedDraw(); return;
    }
    if (!c) return;
    if (k === 'undo') {
      const s = E.undo.pop(); if (!s) return; const i = L.findIndex((x) => x.id === c.id), cur = JSON.stringify(c), n = CE.san(JSON.parse(s), c.id); if (!n || i < 0) return;
      L[i] = n; if (C.sel >= n.nd.length) C.sel = -1; if (C.osel >= (n.ob || []).length) C.osel = -1; this.cedAfter(cur, n); return;
    }
    if (k === 'try') { this.edTry(); return; }
    if (k === 'race') {
      if (!C.S || !C.S.ok || !TRACKS[c.id]) { this.toast(T('Le circuit n\'est pas valide'), 1800); return; }
      this.edCatFor(c.id); quickCfg().track = c.id; this._edBack = false; this.persist(); this.hideEditor(); this.showQuick('race'); return;
    }
    if (k === 'champ') {
      const ids = L.filter((x) => TRACKS[x.id]).map((x) => x.id).slice(0, 12); if (ids.length < 2) { this.toast(T('Il faut au moins deux circuits valides'), 2000); return; }
      this.edCatFor(ids[0]); champState(this.root.meta).sel = ids; this._edBack = false; this.persist(); this.hideEditor(); this.showQuick('champ'); return;
    }
    if (k === 'copy') {
      const code = CircShare.encode(c); C.code = code; const ta = $('cedCode'); if (ta) { ta.value = code; ta.select && ta.select(); }
      const ok = () => this.toast(T('Code copié : envoie-le à un ami'), 2000), ko = () => this.toast(T('Code affiché : copie-le à la main'), 2200);
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(ok, ko); else ko(); } catch (e) { ko(); }
      return;
    }
    if (k === 'share') {
      const code = CircShare.encode(c), url = location.origin + location.pathname + '#circuit=' + encodeURIComponent(code);
      const ok = () => this.toast(T('Lien copié : envoie-le à un ami'), 2000), ko = () => this.toast(T('Partage impossible ici : copie le code'), 2400);
      if (navigator.share) navigator.share({ title: 'OVALIA', text: T('Mon circuit OVALIA : {n}', { n: c.name }), url }).catch(() => {});
      else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, ko);
      else ko();
      return;
    }
    if (k === 'dup') {
      if (L.length >= CE.MAXC) { this.toast(T('{n} circuits au maximum', { n: CE.MAXC }), 1600); return; }
      const n = CE.san(Object.assign(JSON.parse(JSON.stringify(c)), { name: c.name.slice(0, 20) + ' 2' }), CE.newId(L)); L.push(n); E.id = n.id; E.undo = []; CE.register(n); this.persist(); this.cedSync(); this.cedRender(); this.cedDraw(); return;
    }
    if (k === 'del') {
      if (C.ask !== c.id) { C.ask = c.id; this.cedRender(); return; }
      const CH = this.root.meta.champ; if (CH && CH.run && CH.run.r < CH.run.tracks.length && CH.run.tracks.includes(c.id)) { C.ask = ''; this.toast(T('Ce circuit sert à un championnat en cours'), 2400); this.cedRender(); return; }
      this.edScrub(c.id); CE.unregister(c.id); L.splice(L.findIndex((x) => x.id === c.id), 1); E.undo = []; C.ask = ''; C.sel = -1; C.osel = -1; C.view = null;
      if (!L.length) this.cedNew(1, true); E.id = L[0].id; this.persist(); this.toast(T('Circuit supprimé'), 1400); this.cedSync(); this.cedRender(); this.cedDraw(); return;
    }
    if (k === 'nav') { const n = c.nd.length; C.sel = C.sel < 0 ? 0 : (C.sel + (+p[1]) + n) % n; this.cedRender(); this.cedDraw(); return; }
    if (k === 'ndel') { const i = C.sel; if (i < 0 || c.nd.length <= 3) return; C.sel = -1; this.cedMut((x) => { x.nd.splice(i, 1); const n = x.nd.length; if (x.ps > i || x.ps === n) x.ps = (x.ps - 1 + n) % n; }); return; }
    if (k === 'kind') { C.kind = p[1]; C.osel = -1; this.cedRender(); this.cedDraw(); return; }
    if (k === 'rot') { const i = C.osel; if (i < 0) return; this.cedMut((x) => { const o = x.ob[i]; if (o) o[3] = ((o[3] + (+p[1])) % 360 + 360) % 360; }); return; }
    if (k === 'face') { const i = C.osel; if (i < 0) return; const ang = this.cedFaceAng(c.ob[i]); this.cedMut((x) => { const o = x.ob[i]; if (o) o[3] = ang; }); return; }
    if (k === 'odel') { const i = C.osel; if (i < 0) return; C.osel = -1; this.cedMut((x) => { x.ob.splice(i, 1); }); return; }
    if (k === 'dir') return this.cedMut((x) => { x.dir = +p[1]; });
    if (k === 'st') return this.cedMut((x) => { x.st = +p[1]; });
    if (k === 'w') return this.cedMut((x) => { x.w = +p[1]; });
    if (k === 'dec') return this.cedMut((x) => { x.dec = p[1]; });
    if (k === 'surf') return this.cedMut((x) => { x.surf = +p[1]; });
    if (k === 'bord') return this.cedMut((x) => { x.bord = +p[1]; });
    if (k === 'rel') return this.cedMut((x) => { x.rel = +p[1]; });
    if (k === 'seed') return this.cedMut((x) => { x.sd = 1 + Math.floor(Math.random() * 99998); });
  },
  /* angle qui tourne l'avant d'un objet vers le point le plus proche de la piste */
  cedFaceAng(o) {
    const S = this.ced.S; if (!S || !S.pts.length) return o[3]; let best = null, bd = 1e18;
    for (const p of S.pts) { const d = (p[0] - o[1]) ** 2 + (p[1] - o[2]) ** 2; if (d < bd) { bd = d; best = p; } }
    return ((Math.round(Math.atan2(best[0] - o[1], best[1] - o[2]) * 180 / Math.PI / 5) * 5) % 360 + 360) % 360;
  },
  /* curseurs : l'aperçu suit le doigt ; l'annulation et la sauvegarde se font au lâcher */
  cedSlide(id, val, done) {
    const C = this.ced, c = this.edCur(); if (!c) return;
    const o = $('ceo_' + id); if (o) o.textContent = val + ({ r: ' m', h: ' m', bk: '°', ang: '°' }[id] || '');
    if (!C.slide) C.slide = JSON.stringify(c);
    if (id === 'ang') { const ob = c.ob[C.osel]; if (ob) ob[3] = val; }
    else { const p = c.nd[C.sel]; if (p) p[{ r: 2, bk: 3, h: 4 }[id]] = id === 'bk' && val < 2 ? 0 : val; }
    if (!done) { if (id !== 'ang' && id !== 'h') this.cedSync(); this.cedDraw(); return; }
    const old = C.slide; C.slide = null; const L = this.edList(), i = L.findIndex((x) => x.id === c.id), n = CE.san(JSON.parse(JSON.stringify(c)), c.id); if (!n || i < 0) return;
    this.edState.undo.push(old); if (this.edState.undo.length > 40) this.edState.undo.shift(); L[i] = n; this.cedAfter(old, n);
  },
  /* ---------- souris, doigts, stylet ---------- */
  cedHitNode(X, Y) { const c = this.edCur(); let best = -1, bd = 18 * 18; c.nd.forEach((p, i) => { const q = this.cedW2S(p[0], p[1]), d = (q[0] - X) ** 2 + (q[1] - Y) ** 2; if (d < bd) { bd = d; best = i; } }); return best; },
  cedHitObj(X, Y) {
    const c = this.edCur(), [x, z] = this.cedS2W(X, Y), ob = c.ob || [];
    for (let i = ob.length - 1; i >= 0; i--) { const P = this.cedObjPoly(ob[i]); let ins = false; for (let a = 0, b = 3; a < 4; b = a++) { if ((P[a][1] > z) !== (P[b][1] > z) && x < (P[b][0] - P[a][0]) * (z - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) ins = !ins; } if (ins) return i; const q = this.cedW2S(ob[i][1], ob[i][2]); if ((q[0] - X) ** 2 + (q[1] - Y) ** 2 < 14 * 14) return i; }
    return -1;
  },
  cedTrackDist(x, z) { const S = this.ced.S; if (!S || !S.pts.length) return { d: 1e9 }; let best = null, bd = 1e18; for (const p of S.pts) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = p; } } return { d: Math.sqrt(bd), p: best }; },
  /* arête de la boucle de points la plus proche (pour insérer un point) */
  cedNearEdge(x, z) {
    const nd = this.edCur().nd, n = nd.length; let best = 0, bd = 1e18, bt = 0;
    for (let i = 0; i < n; i++) { const a = nd[i], b = nd[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), d = (a[0] + dx * t - x) ** 2 + (a[1] + dz * t - z) ** 2; if (d < bd) { bd = d; best = i; bt = t; } }
    return { i: best, t: bt };
  },
  cedDown(e) {
    const C = this.ced, cv = $('cedCv'), c = this.edCur(); if (!c || !C.view) return;
    try { cv.setPointerCapture(e.pointerId); } catch (er) { /* pointeur déjà relâché */ } e.preventDefault(); $('cedHint').classList.add('off');          // l'aide s'efface dès qu'on touche le plan (elle cachait le bas du plan sur téléphone)
    const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; C.pts.set(e.pointerId, [X, Y]);
    if (C.pts.size === 2) {          // deux doigts : zoom ; on abandonne le geste commencé
      if (C.drag && C.drag.old) this.cedDragEnd(true); C.stroke = null;
      const [a, b] = [...C.pts.values()]; C.drag = { t: 'pinch', d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k0: C.view.k, ox: C.view.ox, oy: C.view.oy, m0: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return;
    }
    if (C.pts.size > 2) return;
    const [x, z] = this.cedS2W(X, Y), base = { X0: X, Y0: Y, moved: false };
    if (C.tool === 'draw') { C.stroke = [[x, z]]; C.drag = Object.assign(base, { t: 'stroke' }); return; }
    if (C.tool === 'edit') {
      const i = this.cedHitNode(X, Y);
      if (i >= 0) { C.sel = i; C.drag = Object.assign(base, { t: 'node', i, old: JSON.stringify(c) }); this.cedRender(); this.cedDraw(); return; }
      const td = this.cedTrackDist(x, z);
      if (td.d < c.w / 2 + Math.max(6, 14 / C.view.k)) {          // sur la piste : nouveau point, qu'on peut tirer tout de suite
        if (c.nd.length >= CE2.MAXN) { this.toast(T('{n} points au maximum', { n: CE2.MAXN }), 1600); return; }
        const ed = this.cedNearEdge(x, z), a = c.nd[ed.i], b = c.nd[(ed.i + 1) % c.nd.length], old = JSON.stringify(c), at = ed.i + 1;
        c.nd.splice(at, 0, [Math.round(x), Math.round(z), Math.max(CE2.rminOf(c.w), 60), 0, Math.round(a[4] + (b[4] - a[4]) * ed.t)]); if (c.ps >= at) c.ps++;
        C.sel = at; C.drag = Object.assign(base, { t: 'node', i: at, old, moved: true }); this.cedSync(); this.cedRender(); this.cedDraw(); return;
      }
      if (C.sel >= 0) { C.sel = -1; this.cedRender(); }
    }
    if (C.tool === 'obj') {
      const i = this.cedHitObj(X, Y);
      if (i >= 0) { C.osel = i; C.drag = Object.assign(base, { t: 'obj', i, old: JSON.stringify(c), dx: c.ob[i][1] - x, dz: c.ob[i][2] - z }); this.cedRender(); this.cedDraw(); return; }
      const td = this.cedTrackDist(x, z);
      if (td.d > c.w / 2 + 3) {
        if ((c.ob || []).length >= CE2.MAXO) { this.toast(T('{n} objets au maximum', { n: CE2.MAXO }), 1600); return; }
        const old = JSON.stringify(c), o = [C.kind, Math.round(x), Math.round(z), 0]; o[3] = this.cedFaceAng(o); (c.ob || (c.ob = [])).push(o);
        C.osel = c.ob.length - 1; C.drag = Object.assign(base, { t: 'obj', i: C.osel, old, moved: true, dx: 0, dz: 0 }); this.cedRender(); this.cedDraw(); return;
      }
      if (C.osel >= 0) { C.osel = -1; this.cedRender(); }
    }
    if (C.tool === 'pit') { C.drag = Object.assign(base, { t: 'pit', ox: C.view.ox, oy: C.view.oy }); return; }
    C.drag = Object.assign(base, { t: 'pan', ox: C.view.ox, oy: C.view.oy });
  },
  cedMove(e) {
    const C = this.ced, cv = $('cedCv'), c = this.edCur(); if (!c || !C.view || !C.pts.has(e.pointerId)) return;
    const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; C.pts.set(e.pointerId, [X, Y]);
    const D = C.drag; if (!D) return; e.preventDefault();
    if (D.t === 'pinch') { if (C.pts.size < 2) return; const [a, b] = [...C.pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = clamp(D.k0 * d / D.d0, 0.04, 8), rr = k / D.k0; C.view.k = k; C.view.ox = m[0] - (D.m0[0] - D.ox) * rr; C.view.oy = m[1] - (D.m0[1] - D.oy) * rr; this.cedDraw(); return; }
    if (!D.moved && Math.hypot(X - D.X0, Y - D.Y0) < 5) return; D.moved = true;
    const [x, z] = this.cedS2W(X, Y);
    if (D.t === 'stroke') { const l = C.stroke[C.stroke.length - 1]; if (Math.hypot(x - l[0], z - l[1]) * C.view.k >= 3) { C.stroke.push([x, z]); this.cedDraw(); } return; }
    if (D.t === 'node') { const p = c.nd[D.i]; if (!p) return; p[0] = Math.round(x); p[1] = Math.round(z); this.cedQueue(); return; }
    if (D.t === 'obj') { const o = c.ob[D.i]; if (!o) return; o[1] = Math.round(x + D.dx); o[2] = Math.round(z + D.dz); this.cedDraw(); return; }
    if (D.t === 'pan' || D.t === 'pit') { C.view.ox = D.ox + X - D.X0; C.view.oy = D.oy + Y - D.Y0; this.cedDraw(); }
  },
  /* pendant qu'on tire un point : un seul calcul par image */
  cedQueue() { const C = this.ced; if (C.dirty) return; C.dirty = true; requestAnimationFrame(() => { C.dirty = false; this.cedSync(); this.cedDraw(); }); },
  cedUp(e) {
    const C = this.ced, c = this.edCur(); C.pts.delete(e.pointerId); const D = C.drag; if (!D || !c) return;
    if (D.t === 'pinch') { if (C.pts.size < 2) C.drag = null; return; }
    C.drag = null;
    if (D.t === 'stroke') {
      const st = C.stroke; C.stroke = null;
      if (!D.moved || !st || st.length < 10) { this.cedDraw(); this.toast(T('Dessine la boucle d\'un seul trait sans lever le doigt'), 2000); return; }
      const f = CE2.fitStroke(st, c.w); if (!f) { this.cedDraw(); this.toast(T('Tracé trop court : dessine une boucle plus grande'), 2000); return; }
      C.sel = -1; this.cedMut((x) => { x.nd = f.nd; x.ps = f.ps; x.ob = x.ob || []; });
      if (f.scale > 1.05) this.toast(T('Tracé agrandi pour faire au moins 800 m'), 2200);
      C.tool = 'edit'; this.cedFit(); this.cedRender(); this.cedDraw(); return;          // recadre le plan sur le nouveau tracé
    }
    if (D.t === 'node' || D.t === 'obj') { if (D.moved) this.cedDragEnd(); else { this.cedRender(); this.cedDraw(); } return; }
    if (D.t === 'pit' && !D.moved) {
      const cv = $('cedCv'), r = cv.getBoundingClientRect(), [x, z] = this.cedS2W(e.clientX - r.left, e.clientY - r.top), td = this.cedTrackDist(x, z);
      if (td.d > c.w / 2 + Math.max(10, 18 / C.view.k)) return;
      const ed = this.cedNearEdge(x, z), a = c.nd[ed.i], b = c.nd[(ed.i + 1) % c.nd.length];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 180) { this.toast(T('Cette ligne droite est trop courte pour les stands'), 2000); return; }
      this.cedMut((x2) => { x2.ps = ed.i; }); this.toast(T('Stands et ligne d\'arrivée déplacés'), 1600);
    }
  },
  cedDragEnd(cancel) {
    const C = this.ced, D = C.drag, c = this.edCur(); C.drag = null; if (!D || !D.old || !c) return;
    const L = this.edList(), i = L.findIndex((x) => x.id === c.id);
    if (cancel) { const n = CE.san(JSON.parse(D.old), c.id); if (n && i >= 0) L[i] = n; this.cedSync(); this.cedDraw(); return; }
    const n = CE.san(JSON.parse(JSON.stringify(c)), c.id); if (!n || i < 0) return;
    this.edState.undo.push(D.old); if (this.edState.undo.length > 40) this.edState.undo.shift(); L[i] = n; this.cedAfter(D.old, n);
  },
  cedKey(e) {
    const C = this.ced, tag = e.target && e.target.tagName, typing = tag === 'INPUT' || tag === 'TEXTAREA';
    if (e.code === 'Escape') { e.preventDefault(); this.hideEditor(); this.showTitle(); return; }
    if (typing) return;
    const c = this.edCur(); if (!c) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); this.cedAct('undo'); return; }
    if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); if (C.tool === 'edit' && C.sel >= 0) this.cedAct('ndel'); else if (C.tool === 'obj' && C.osel >= 0) this.cedAct('odel'); return; }
    if (e.key === '+' || e.code === 'NumpadAdd' || e.code === 'Equal') { e.preventDefault(); this.cedZoom(1.25); return; }
    if (e.key === '-' || e.code === 'NumpadSubtract' || e.code === 'Minus') { e.preventDefault(); this.cedZoom(0.8); return; }
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (mv) {
      e.preventDefault(); const st = e.shiftKey ? 25 : 5;
      if (C.tool === 'edit' && C.sel >= 0) this.cedMut((x) => { const p = x.nd[C.sel]; if (p) { p[0] += mv[0] * st; p[1] += mv[1] * st; } });
      else if (C.tool === 'obj' && C.osel >= 0) this.cedMut((x) => { const o = x.ob[C.osel]; if (o) { o[1] += mv[0] * st; o[2] += mv[1] * st; } });
      else { C.view.ox -= mv[0] * 40; C.view.oy -= mv[1] * 40; this.cedDraw(); }
    }
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  // l'éditeur a sa propre page (porte « Éditeur » de l'accueil) : il quitte les onglets de Course rapide
  { const ix = QUICK_TABS.findIndex((t) => t[0] === 'edit'); if (ix >= 0) QUICK_TABS.splice(ix, 1); }
  const sq = G.showQuick; G.showQuick = function (tab) {
    if (tab === 'edit') return this.showEditor();
    if (this.qTab === 'edit') this.qTab = 'race';
    this.hideEditor(); return sq.apply(this, arguments);
  };
  const st = G.showTitle; G.showTitle = function () { this.hideEditor(); return st.apply(this, arguments); };
  /* ESSAYER : contre-la-montre tout de suite sur le circuit (avant : l'ancien calcul de pièces) */
  G.edTry = function () {
    const c = this.edCur(); if (!c) return;
    const S = CE2.geo(c); if (!S.ok || !TRACKS[c.id]) { const x = S.issues[0]; this.toast(x ? T(x[0], x[1]) : T('Le circuit n\'est pas valide'), 2600); return; }
    let k = CAT[quickCfg().cat]; if (!catFree(k) || !DISC[k.disc].tracks.includes(c.id)) k = CAT.stock;
    this.persist(); this.hideQuick(); this.hideEditor(); Save.clearOver(); this._edBack = true; this.startTT(c.id, k.disc, k.id + ':' + c.id);
  };
  const rq = G.renderQuick; G.renderQuick = function () { if (this.qTab === 'edit') this.qTab = 'race'; return rq.apply(this, arguments); };
  const sm = G.syncMenu; G.syncMenu = function () { sm.apply(this, arguments); if (this.cedOpen) document.body.classList.add('inmenu'); };
  const rd = G.render; G.render = function () { if (this.cedOpen) return; return rd.apply(this, arguments); };          // écran opaque : inutile de dessiner la scène dessous
  const rl = G.relang; G.relang = function () { const r = rl.apply(this, arguments); if (this.cedOpen) { this.cedRender(); this.cedDraw(); } return r; };
  let wired = false;
  const wire = () => {
    if (wired) return; wired = true;
    const root = $('ced'), cv = $('cedCv');
    $('cedBack').addEventListener('click', () => { this_.hideEditor(); this_.showTitle(); });
    root.addEventListener('click', (e) => { const t = e.target.closest('[data-ce]'); if (!t || t.classList.contains('off')) return; this_.cedAct(t.getAttribute('data-ce')); });
    root.addEventListener('input', (e) => { const t = e.target; if (t.id === 'cedNameIn') { G.edRename(t.value); $('cedName').textContent = t.value; return; } if (t.dataset && t.dataset.cei) G.cedSlide(t.dataset.cei, +t.value, false); });
    root.addEventListener('change', (e) => { const t = e.target; if (t.id === 'cedNameIn') { G.edRename(t.value, true); G.persist(); G.cedRender(); return; } if (t.dataset && t.dataset.cei) G.cedSlide(t.dataset.cei, +t.value, true); });
    cv.addEventListener('pointerdown', (e) => G.cedDown(e)); cv.addEventListener('pointermove', (e) => G.cedMove(e));
    cv.addEventListener('pointerup', (e) => G.cedUp(e)); cv.addEventListener('pointercancel', (e) => { G.ced.pts.delete(e.pointerId); if (G.ced.drag && G.ced.drag.old) G.cedDragEnd(true); G.ced.drag = null; G.ced.stroke = null; G.cedDraw(); });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); G.cedZoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    $('cedZoom').addEventListener('click', (e) => { const t = e.target.closest('[data-z]'); if (!t) return; const z = t.getAttribute('data-z'); if (z === 'fit') { G.cedFit(); G.cedDraw(); } else G.cedZoom(+z); });
    window.addEventListener('keydown', (e) => { if (!G.cedOpen) return; G.cedKey(e); e.stopPropagation(); }, true);          // les touches ne pilotent pas le jeu derrière
    window.addEventListener('resize', () => { if (G.cedOpen) G.cedDraw(); });
  };
  const this_ = G;
  const se = G.showEditor; G.showEditor = function () { wire(); return se.apply(this, arguments); };
  /* lien #circuit=OVT2.… : on ouvre l'éditeur sur l'onglet Fichiers, code prérempli ;
     l'import reste un geste explicite (rien n'est ajouté tout seul) */
  const readCircuitLink = () => {
    const m = /[#?&]circuit=([^&]+)/.exec(location.hash || ''); if (!m) return false;
    let code = ''; try { code = decodeURIComponent(m[1]); } catch (e) { code = m[1]; }
    if (!/^OVT[12]\./.test(code) || code.length > 6000) return false;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    G.showEditor(); G.ced.tool = 'files'; G.ced.code = code; G.cedRender(); G.cedDraw();
    G.toast(T('Circuit reçu par lien : touche « Importer ce code » pour l\'ajouter.'), 4200);
    return true;
  };
  window.addEventListener('hashchange', readCircuitLink);
  setTimeout(readCircuitLink, 600);
  // après un essai : retour au nouvel éditeur
  G.backEditor = function () {          // R9 : appelé par Game.resultsBack
    const sp = this.special;
    if (!(this._edBack && sp && sp.id === 'ta' && TRACKS[sp.track] && TRACKS[sp.track].user)) return false;
    $('results').classList.remove('on'); this.showEditor(sp.track); return true;
  };
  // pendant un essai, « RETOUR À L'ÉDITEUR » est dans le menu pause (15zzzl-pause.js)
}

Object.assign(I18N.en, { 'Annuler le dernier trait': 'Undo last stroke' });
