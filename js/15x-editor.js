'use strict';
/* =====================================================================
   9x. ÉDITEUR DE CIRCUITS (OVALIA 3 · lot 12)
   Un circuit du joueur est une liste de PIÈCES : droites et virages (à gauche ou à droite). La première pièce est la droite des stands ;
   le jeu ferme la boucle tout seul (trajectoire de Dubins : un arc, une droite, un arc) et vérifie que le tracé ne se touche pas.
   La fermeture n'est jamais enregistrée : elle est recalculée à chaque fois, donc un code de partage ne contient que les pièces.
   Le circuit reçoit ensuite un relief (4 préréglages), un décor (10 lieux), un revêtement (asphalte, terre, glace) et des bordures,
   puis il s'inscrit comme n'importe quel autre circuit (TRACKS) : course rapide, à deux, contre-la-montre, championnat sur mesure.
   Pièce : [0, longueur] droite · [1, angle, rayon] virage à gauche · [2, angle, rayon] virage à droite
   ===================================================================== */
const CE = (() => {
  const D2R = Math.PI / 180, MAXC = 12, MAXP = 40;
  const LIM = { w: [8, 30], first: [200, 1500], len: [10, 1500], deg: [5, 270], rad: [20, 600], total: [500, 15000] };
  const RHO = [110, 90, 72, 58, 46, 38, 31, 26];                // rayons essayés pour fermer la boucle, du plus doux au plus serré
  const BORD = [{ n: 'Larges', apron: 5, apronOuter: 5, wallGap: 6, inf: 14, out: 11 }, { n: 'Serrées', apron: 1.5, apronOuter: 1.5, wallGap: 1.5, inf: 6, out: 3 }];
  const SURF = [{ n: 'Asphalte' }, { n: 'Terre battue', surface: 'dirt', gripK: 0.68 }, { n: 'Glace', surface: 'ice', gripK: 0.56, asph: [0xd5e2ee, 0xcbd9e6] }];
  const RELIEF = [{ n: 'Plat', h: 0, nb: 0, nm: 0 }, { n: 'Léger', h: 0.02, nb: 3, nm: 1 }, { n: 'Vallonné', h: 0.045, nb: 4, nm: 3 }, { n: 'Montagneux', h: 0.075, nb: 5, nm: 5 }];
  /* décors : le thème et les couleurs sont repris d'un circuit existant (jamais d'un tracé précis : tout marche sur n'importe quelle forme) */
  const DECORS = [
    { id: 'camp', n: 'Campagne', src: null }, { id: 'coll', n: 'Collines', own: { theme: 'hills' } }, { id: 'mer', n: 'Bord de mer', own: { theme: 'sea', noLake: true } },
    { id: 'mont', n: 'Montagne', src: 'col' }, { id: 'des', n: 'Désert', src: 'desert' }, { id: 'for', n: 'Forêt', src: 'foret' }, { id: 'nei', n: 'Neige', src: 'glace' },
    { id: 'vil', n: 'Ville', src: 'urbain' }, { id: 'por', n: 'Port', src: 'port' }, { id: 'kar', n: 'Parc de karting', src: 'kart2' }
  ];
  const KEYS = ['theme', 'pal', 'terrain', 'noLake', 'asph'];
  /* modèles de départ (pièces seulement : la fermeture se calcule) */
  const TEMPLATES = [
    { n: 'Ovale', w: 22, bord: 0, pcs: [[0, 500], [1, 180, 100], [0, 500]] },
    { n: 'Routier', w: 16, bord: 0, pcs: [[0, 450], [1, 90, 60], [0, 220], [2, 60, 70], [1, 120, 50], [0, 260], [1, 90, 80]] },
    { n: 'Sinueux', w: 14, bord: 0, pcs: [[0, 350], [1, 90, 45], [0, 140], [2, 90, 35], [0, 100], [1, 180, 30], [0, 260], [1, 90, 60]] },
    { n: 'Karting', w: 10, bord: 1, pcs: [[0, 160], [1, 120, 22], [0, 60], [2, 90, 24], [1, 90, 24], [0, 80]] },
    { n: 'Vide', w: 16, bord: 0, pcs: [[0, 400]] }
  ];
  const mod2pi = (x) => { x %= Math.PI * 2; if (x < 0) x += Math.PI * 2; return x > Math.PI * 2 - 1e-7 ? 0 : x; };
  const segLenOf = (s) => (s[0] === 'S' ? s[1] : Math.abs(s[1]) * D2R * s[2]);
  const turnDeg = (s) => (s[0] === 'S' ? 0 : s[1]);

  /* ---------- pièces → segments du moteur de piste ---------- */
  const toSegs = (pcs) => pcs.map((p) => (p[0] === 0 ? ['S', p[1]] : ['A', p[0] === 1 ? p[1] : -p[1], p[2], 0]));
  function adv(p, s) {          // pose (x, z, cap) après un segment : mêmes formules que Track.configure
    if (s[0] === 'S') return { x: p.x + Math.sin(p.th) * s[1], z: p.z + Math.cos(p.th) * s[1], th: p.th };
    const d = s[1] >= 0 ? 1 : -1, th1 = p.th + d * Math.abs(s[1]) * D2R, R = s[2];
    return { x: p.x - d * R * (Math.cos(th1) - Math.cos(p.th)), z: p.z + d * R * (Math.sin(th1) - Math.sin(p.th)), th: th1 };
  }
  const START = () => ({ x: 0, z: 0, th: Math.PI / 2 });
  function endPose(segs) { let p = START(); for (const s of segs) p = adv(p, s); return p; }
  /* points le long du tracé tous les `step` mètres : [x, z, s, indice du segment] */
  function trace(segs, step) {
    const pts = []; let p = START(), u = 0;
    segs.forEach((s, k) => {
      const len = segLenOf(s), n = Math.max(1, Math.ceil(len / step));
      for (let i = 0; i < n; i++) { const q = adv(p, s[0] === 'S' ? ['S', len * i / n] : ['A', s[1] * i / n, s[2]]); pts.push([q.x, q.z, u + len * i / n, k, q.th]); }
      p = adv(p, s); u += len;
    });
    return { pts, total: u, end: p };
  }

  /* ---------- fermeture de la boucle : arc, droite, arc (Dubins) de la fin du tracé jusqu'à la ligne de départ ---------- */
  const ctr = (p, d, R) => [p.x + Math.cos(p.th) * R * d, p.z - Math.sin(p.th) * R * d];
  function dubins(A, B, R, d1, d2) {
    const c1 = ctr(A, d1, R), c2 = ctr(B, d2, R), dx = c2[0] - c1[0], dz = c2[1] - c1[1], D = Math.hypot(dx, dz);
    let L, ths = Math.atan2(dx, dz);
    if (d1 === d2) L = D; else { if (D < 2 * R + 1e-9) return null; L = Math.sqrt(D * D - 4 * R * R); ths += Math.atan2(2 * d1 * R, L); }
    const f1 = mod2pi(d1 * (ths - A.th)), f2 = mod2pi(d2 * (B.th - ths)), out = [];
    if (L <= 1e-6 && d1 === d2 && f1 + f2 > 1e-7) out.push(['A', d1 * (f1 + f2) / D2R, R, 0]);          // deux arcs bout à bout : un seul virage
    else {
      if (f1 > 1e-7) out.push(['A', d1 * f1 / D2R, R, 0]);
      if (L > 1e-6) out.push(['S', L]);
      if (f2 > 1e-7) out.push(['A', d2 * f2 / D2R, R, 0]);
    }
    return { segs: out, len: L + R * (f1 + f2) };
  }
  /* distance minimale entre deux parties éloignées du circuit (le long de la piste) : les points voisins sont ignorés */
  function clearance(segs, need, pitNeed, L1) {
    const T = trace(segs, 5), P = T.pts, n = P.length, tot = T.total, cell = Math.max(need, pitNeed), grid = new Map();
    const key = (i, j) => i * 73856093 ^ j * 19349663;
    for (let k = 0; k < n; k++) { const kx = Math.floor(P[k][0] / cell), kz = Math.floor(P[k][1] / cell), id = key(kx, kz); let a = grid.get(id); if (!a) grid.set(id, a = []); a.push(k); }
    const gap = Math.max(60, need * 1.6), pitGap = 260;
    for (let i = 0; i < n; i++) {
      const kx = Math.floor(P[i][0] / cell), kz = Math.floor(P[i][1] / cell), inPit = P[i][2] < L1 + 20 || P[i][2] > tot - 30;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const arr = grid.get(key(kx + a, kz + b)); if (!arr) continue;
        for (const j of arr) {
          if (j <= i) continue;
          const ds = Math.min(P[j][2] - P[i][2], tot - (P[j][2] - P[i][2])), jPit = P[j][2] < L1 + 20 || P[j][2] > tot - 30, pit = inPit || jPit;
          if (ds < (pit ? pitGap : gap)) continue;
          const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
          if (d < (pit ? pitNeed : need)) return false;
        }
      }
    }
    return true;
  }

  /* ---------- nettoyage d'un circuit (sauvegarde, code de partage) ---------- */
  const int = (x, a, b, d) => (typeof x === 'number' && isFinite(x) ? clamp(Math.round(x), a, b) : d);
  const txt = (x, n, d) => (typeof x === 'string' ? x.replace(/[<>"&\u0000-\u001f]/g, '').trim().slice(0, n) || d : d);
  function san(c, id) {
    if (!c || typeof c !== 'object' || !Array.isArray(c.pcs)) return null;
    const o = { id: id || '', name: txt(c.name, 24, 'Mon circuit'), w: int(c.w, LIM.w[0], LIM.w[1], 16), pcs: [], dec: DECORS.some((d) => d.id === c.dec) ? c.dec : 'camp',
      surf: int(c.surf, 0, SURF.length - 1, 0), rel: int(c.rel, 0, RELIEF.length - 1, 0), bord: int(c.bord, 0, BORD.length - 1, 0), sd: int(c.sd, 1, 99999, 1) };
    const rmin = Math.max(LIM.rad[0], Math.ceil(o.w / 2 + 12));
    for (const p of c.pcs.slice(0, MAXP)) {
      if (!Array.isArray(p)) continue;
      const k = int(p[0], 0, 2, -1); if (k < 0) continue;
      if (k === 0) o.pcs.push([0, int(p[1], o.pcs.length ? LIM.len[0] : LIM.first[0], o.pcs.length ? LIM.len[1] : LIM.first[1], 100)]);
      else o.pcs.push([k, int(p[1], LIM.deg[0], LIM.deg[1], 90), int(p[2], rmin, LIM.rad[1], Math.max(rmin, 60))]);
    }
    if (!o.pcs.length || o.pcs[0][0] !== 0) o.pcs.unshift([0, 400]);
    return o;
  }

  /* ---------- résolution : fermeture automatique + contrôles ---------- */
  function bordOf(c) { return BORD[c.bord] || BORD[0]; }
  function solve(c) {
    const U = toSegs(c.pcs), W = c.w, HW = W / 2, B = bordOf(c), rmin = Math.max(LIM.rad[0], Math.ceil(HW + 12)), A = endPose(U), B0 = START();
    const need = W + B.inf + B.out + 6, pitNeed = HW + 78, L1 = c.pcs[0][1], issues = [];
    const netU = U.reduce((a, s) => a + turnDeg(s), 0), lenU = U.reduce((a, s) => a + segLenOf(s), 0);
    let best = null, fallback = null;
    const rs = c.pcs.filter((p) => p[0] > 0).map((p) => p[2]).sort((a, b) => a - b), med = rs.length ? rs[rs.length >> 1] : 80;
    const cands = RHO.concat(rs.length ? [med] : []).filter((r) => r >= rmin).sort((a, b) => Math.abs(Math.log(a / med)) - Math.abs(Math.log(b / med)) || b - a);          // on ferme avec des virages de la même taille que les tiens
    for (const R of cands.filter((r, i) => cands.indexOf(r) === i)) {
      const list = [];
      for (const d1 of [1, -1]) for (const d2 of [1, -1]) { const cd = dubins(A, B0, R, d1, d2); if (cd) list.push(cd); }
      list.sort((a, b) => a.len - b.len);
      for (const cd of list) {
        const net = netU + cd.segs.reduce((a, s) => a + turnDeg(s), 0);
        if (Math.abs(net - 360) > 0.05) continue;                                   // le circuit tourne forcément de 360° à gauche (sens inverse des aiguilles d'une montre)
        if (cd.segs.some((s) => s[0] === 'A' && Math.abs(s[1]) > 300)) continue;
        const all = U.concat(cd.segs), tot = lenU + cd.len;
        if (!fallback) fallback = cd;
        if (tot < LIM.total[0] || tot > LIM.total[1]) continue;
        if (!clearance(all, need, pitNeed, L1)) continue;
        best = cd; break;
      }
      if (best) break;
    }
    let closing = best ? best.segs : fallback ? fallback.segs : [];
    const all = U.concat(closing), total = all.reduce((a, s) => a + segLenOf(s), 0);
    if (!best) {
      if (!fallback) issues.push('Impossible de fermer le circuit : il doit tourner de 360° à gauche au total. Ajoute des virages à gauche ou retire des virages à droite.');
      else if (total < LIM.total[0]) issues.push('Le circuit est trop court (500 m au moins).');
      else if (total > LIM.total[1]) issues.push('Le circuit est trop long (15 km au plus).');
      else issues.push('Le tracé se touche ou se croise : écarte les parties qui se rapprochent, ou allège les virages.');
    }
    return { ok: !!best, issues, user: U, closing, segs: all, total, userLen: lenU, net: netU, rmin, need };
  }

  /* ---------- relief : collines et bosses tirées d'une graine (la ligne droite des stands reste plate) ---------- */
  function reliefOf(c, T) {
    const R = RELIEF[c.rel] || RELIEF[0]; if (!R.h) return {};
    const rng = mulberry32(c.sd * 7919 + c.rel), hills = [], bumps = [], sg = clamp(T * 0.05, 70, 230);
    for (let i = 0; i < R.nb; i++) { const u = 0.1 + 0.85 * ((i + 0.15 + 0.7 * rng()) / R.nb), w = sg * (0.8 + 0.5 * rng()), h = R.h * w * 1.65 * (0.5 + 0.5 * rng()); hills.push([Math.round(u * 1000) / 1000, Math.round(h * 10) / 10, Math.round(w / T * 10000) / 10000]); }
    for (let i = 0; i < R.nm; i++) bumps.push([Math.round((0.12 + 0.82 * rng()) * 1000) / 1000, Math.round((0.08 + 0.08 * rng()) * 100) / 100]);
    return { hills, bumps };
  }
  function elevRange(def, T) {          // dénivelé du tracé (mêmes formules que le moteur de piste)
    const hills = def.hills || []; if (!hills.length) return 0;
    const flat = def.segs[0][1] / 2 + 25, dist = (a, b) => { const x = Math.abs(a - b) % T; return x > T / 2 ? T - x : x; }; let lo = 1e9, hi = -1e9;
    for (let i = 0; i < T; i += 8) { const sw = i > T / 2 ? i - T : i, m = smooth01((Math.abs(sw) - flat) / 140); let h = 0; for (const [u, hh, w] of hills) { const sgm = w * T, dd = dist(i, u * T); h += hh * Math.exp(-0.5 * (dd / sgm) * (dd / sgm)); } h *= m; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    return hi - lo;
  }

  /* ---------- temps au tour estimé : profil de vitesse (adhérence latérale, accélération, freinage), constantes calées sur les circuits du jeu ---------- */
  const MODEL = { aLat: 24.3, acc: 9.4, brk: 30.4, vTop: 65.8, k: 1.065 };          // calé sur les tours de l'IA (niveau 0,9, stock-car) de 18 circuits : écart moyen 2 %
  function lapModel(segs, gripK, M) {
    M = M || MODEL; const T = trace(segs, 4), P = T.pts, n = P.length, ds = T.total / n, v = new Float64Array(n), lim = new Float64Array(n), g = Math.pow(gripK || 1, 0.55);
    for (let i = 0; i < n; i++) { const s = segs[P[i][3]], R = s[0] === 'S' ? Infinity : s[2]; lim[i] = Math.min(M.vTop * Math.sqrt(g), R === Infinity ? 1e9 : Math.sqrt(M.aLat * g * R)); v[i] = lim[i]; }
    for (let it = 0; it < 2; it++) {
      for (let i = 1; i <= n; i++) { const a = (i - 1) % n, b = i % n, r = Math.max(0.2, 1 - (v[a] / (M.vTop * 1.08)) ** 2); v[b] = Math.min(v[b], Math.sqrt(v[a] * v[a] + 2 * M.acc * g * r * ds)); }
      for (let i = n - 1; i >= 0; i--) { const a = i, b = (i + 1) % n; v[a] = Math.min(v[a], Math.sqrt(v[b] * v[b] + 2 * M.brk * g * ds)); }
    }
    let t = 0, vm = 0; for (let i = 0; i < n; i++) { t += ds / Math.max(3, v[i]); vm = Math.max(vm, v[i]); }
    return { lap: t * M.k, vmax: vm };
  }

  /* ---------- définition de circuit pour le moteur (TRACKS) ---------- */
  function minLeftR(segs) { let m = 1e9; for (const s of segs) if (s[0] === 'A' && s[1] > 0) m = Math.min(m, s[2]); return m; }
  function hairpins(segs) {
    const L = []; segs.forEach((s, i) => { if (s[0] === 'A' && Math.abs(s[1]) >= 60) L.push([i, s[2]]); });
    L.sort((a, b) => a[1] - b[1]); return L.slice(0, 2).map(([i]) => [i, 0.5]);
  }
  function makeDef(c, S) {
    const B = bordOf(c), sf = SURF[c.surf] || SURF[0], dec = DECORS.find((d) => d.id === c.dec) || DECORS[0], HW = c.w / 2;
    const d = { id: c.id, user: true, aiR: 14, name: c.name, width: c.w, bankDeg: 0, bankRamp: 1, apron: B.apron, apronOuter: B.apronOuter, wallGap: B.wallGap, noLake: true };
    d.infield = Math.max(B.apron + 1, Math.min(B.inf, minLeftR(S.segs) - HW - 3));
    d.segs = S.segs.map((s) => s.slice());
    const src = dec.src ? TRACKS[dec.src] : null; if (src) for (const k of KEYS) if (src[k] !== undefined) d[k] = src[k]; if (dec.own) Object.assign(d, dec.own);
    if (c.surf === 1) { d.surface = sf.surface; d.gripK = sf.gripK; delete d.asph; } else if (c.surf === 2) { d.surface = sf.surface; d.gripK = sf.gripK; d.asph = sf.asph; }
    if (dec.id === 'mont') d.hp = hairpins(d.segs);
    const rl = reliefOf(c, S.total); if (rl.hills) { d.hills = rl.hills; d.bumps = rl.bumps; }
    const est = lapModel(d.segs, d.gripK || 1); d.lapEst = Math.round(est.lap * 2) / 2; d.speedGoal = Math.round(est.vmax * 0.97);
    d.len = S.total; d.dz = elevRange(d, S.total);
    return d;
  }

  /* ---------- vignette : chemin SVG du tracé fermé (même présentation que les autres circuits) ---------- */
  function thumb(segs, open) {
    const T = trace(segs, Math.max(6, segs.reduce((a, s) => a + segLenOf(s), 0) / 180)), P = T.pts.map((p) => [p[0], p[1]]);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const rot = z1 - z0 > x1 - x0, w = rot ? z1 - z0 : x1 - x0, h = rot ? x1 - x0 : z1 - z0, k = Math.min(140 / w, 80 / h), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    return 'M' + P.map(([x, z]) => { const u = rot ? z - cz : x - cx, v = rot ? x - cx : z - cz; return (80 + u * k).toFixed(1) + ' ' + (50 + v * k).toFixed(1); }).join('L') + (open ? '' : 'Z');
  }

  /* ---------- inscription dans le jeu ---------- */
  const reg = {};          // id → signature du circuit inscrit
  const eligible = () => DISCIPLINES.filter((D) => !D.fun && !D.joker);
  function unregister(id) {
    if (!(id in reg)) return; delete reg[id];
    delete TRACKS[id]; if (typeof TRACK_SVG !== 'undefined') delete TRACK_SVG[id]; delete FIELD[id]; delete REAL_LAPS[id];
    for (const D of DISCIPLINES) { const i = D.tracks.indexOf(id); if (i >= 0) D.tracks.splice(i, 1); }
    if (typeof Game !== 'undefined' && Game.trackId === id) Game.trackId = null;
  }
  function register(c) {
    const sig = JSON.stringify(c); if (reg[c.id] === sig && TRACKS[c.id]) return true;
    const S = solve(c);
    if (!S.ok) { unregister(c.id); return false; }
    const d = makeDef(c, S), had = c.id in reg; reg[c.id] = sig; TRACKS[c.id] = d;
    if (typeof TRACK_SVG !== 'undefined') TRACK_SVG[c.id] = thumb(S.segs);
    FIELD[c.id] = clamp(Math.round(S.total / 55), 10, 22); REAL_LAPS[c.id] = clamp(Math.round(480000 / S.total), 4, 400);
    for (const D of DISCIPLINES) if (!D.tracks.includes(c.id) && eligible().includes(D)) D.tracks.push(c.id);
    if (had && typeof Game !== 'undefined' && Game.trackId === c.id) Game.trackId = null;          // le décor est reconstruit à la prochaine course
    return true;
  }
  const newId = (list) => { for (let i = 1; i <= MAXC + 8; i++) if (!list.some((c) => c.id === 'usr' + i)) return 'usr' + i; return 'usr' + Date.now() % 100000; };

  return { TEMPLATES, LIM, MAXC, MAXP, BORD, SURF, RELIEF, DECORS, toSegs, trace, endPose, adv, dubins, solve, san, makeDef, thumb, register, unregister, reg, newId, lapModel, MODEL, elevRange, segLenOf, turnDeg, eligible };
})();

/* ---------- code de partage : OVT1. + base64url(version, nom, largeur, décor, revêtement, relief, bordures, graine, pièces, somme de contrôle) ---------- */
const CircShare = (() => {
  const PRE = 'OVT1.', K = GhostShare.codec;
  function encode(c) {
    const a = [1]; K.putS(a, c.name); K.putV(a, c.w); K.putV(a, Math.max(0, CE.DECORS.findIndex((d) => d.id === c.dec))); K.putV(a, c.surf); K.putV(a, c.rel); K.putV(a, c.bord); K.putV(a, c.sd); K.putV(a, c.pcs.length);
    for (const p of c.pcs) { K.putV(a, p[0]); K.putV(a, p[1]); if (p[0]) K.putV(a, p[2]); }
    const h = K.sum(a, a.length); a.push(h >> 8, h & 255);
    return PRE + K.b64(a);
  }
  function decode(code) {
    if (typeof code !== 'string') return null; const s = code.replace(/\s+/g, '');
    if (s.indexOf(PRE) !== 0 || s.length > 3000) return null;
    const a = K.unb64(s.slice(PRE.length)); if (!a || a.length < 8) return null;
    const end = a.length - 2, h = K.sum(a, end); if ((h >> 8) !== a[end] || (h & 255) !== a[end + 1]) return null;
    let i = 0;
    const getV = () => { let v = 0, m = 1, b; do { if (i >= end || m > 2 ** 28) throw new Error('v'); b = a[i++]; v += (b % 128) * m; m *= 128; } while (b >= 128); return v; };
    const getS = () => { const n = getV(); if (n > 96 || i + n > end) throw new Error('s'); const t = new TextDecoder().decode(new Uint8Array(a.slice(i, i + n))); i += n; return t; };
    try {
      if (getV() !== 1) return null;
      const name = getS(), w = getV(), dec = getV(), surf = getV(), rel = getV(), bord = getV(), sd = getV(), n = getV();
      if (n < 1 || n > CE.MAXP || w < CE.LIM.w[0] || w > CE.LIM.w[1] || dec >= CE.DECORS.length || surf >= CE.SURF.length || rel >= CE.RELIEF.length || bord >= CE.BORD.length) return null;
      const pcs = [];
      for (let j = 0; j < n; j++) { const k = getV(); if (k > 2) return null; const x = getV(); pcs.push(k ? [k, x, getV()] : [0, x]); }
      if (i !== end) return null;
      return CE.san({ name, w, pcs, dec: CE.DECORS[dec].id, surf, rel, bord, sd }, '');
    } catch (e) { return null; }
  }
  return { encode, decode };
})();

/* ---------- sauvegarde : la liste des circuits est rangée dans meta.circ (contrôlée par 12-save.js) ---------- */
function circSan(m, o) {
  o.circ = []; const L = m && Array.isArray(m.circ) ? m.circ : [], seen = {};
  for (const x of L.slice(0, CE.MAXC)) {
    const id = x && typeof x.id === 'string' && /^usr\d{1,5}$/.test(x.id) && !seen[x.id] ? x.id : '';
    const c = CE.san(x, id); if (!c) continue;
    if (!c.id) c.id = CE.newId(o.circ); seen[c.id] = 1; o.circ.push(c); CE.register(c);          // inscrit tout de suite : la course rapide mémorisée peut viser l'un de ces circuits
  }
  circSan.ids = o.circ.map((c) => c.id);
}
circSan.ids = [];
/* chaque discipline garde sa liste d'origine pour les tirages au sort (défi du jour, coupes, semaine, épreuves annexes) : tes circuits n'y entrent pas */
for (const D of DISCIPLINES) D.base = D.tracks.filter((id) => !(TRACKS[id] && TRACKS[id].user));
{
  /* après un chargement, un effacement ou un import : seuls les circuits de la sauvegarde restent inscrits (circSan note ceux qu'elle vient de lire) */
  for (const k of ['load', 'wipe', 'importText']) {
    const f = Save[k];
    Save[k] = function () {
      circSan.ids = []; const r = f.apply(this, arguments);
      if (!(r && r.ok === false)) { const keep = new Set(circSan.ids); for (const id of Object.keys(CE.reg)) if (!keep.has(id)) CE.unregister(id); }          // import refusé : rien n'a changé
      return r;
    };
  }
  /* pas de médaille (ni or de trophée) sur un circuit dessiné par le joueur : le temps de référence n'est qu'une estimation */
  const mf = medalFor; medalFor = function () { const m = mf.apply(this, arguments); return Track.def && Track.def.user ? 0 : m; };
}
ACH.push(
  { id: 'ed_make', name: 'Ingénieur de piste', desc: 'Dessiner un circuit valide dans l\'éditeur.', ok: () => false },
  { id: 'ed_lap', name: 'Pilote d\'essai', desc: 'Boucler un tour sur un circuit que tu as dessiné.', ok: () => false },
  { id: 'ed_share', name: 'Échange de plans', desc: 'Importer le code d\'un circuit reçu d\'un ami.', ok: () => false }
);
Object.assign(ACH_META, { ed_make: ['coll', 2], ed_lap: ['race', 2], ed_share: ['coll', 2] });
QUICK_TABS.push(['edit', 'Éditeur']);

/* ---------- écran de l'éditeur ---------- */
const ED_ACTS = new Set(['edsel', 'edpick', 'edadj', 'edadd', 'edmove', 'eddel', 'edflip', 'edw', 'eddec', 'edsurf', 'edbord', 'edrel', 'edseed', 'edtpl', 'edcopy', 'edimp', 'eddup', 'eddelc', 'edundo', 'edrace', 'edchamp']);
const ED_W = [10, 12, 14, 16, 18, 20, 24];
const ED_STEP = { l: [10, 50], a: [5, 15], r: [5, 20] };
Object.assign(Game, {
  edState: { id: '', sel: 0, undo: [], ask: '', code: '', top: 0, on: false },
  edList() { const m = this.root.meta; return m.circ || (m.circ = []); },
  edCur() { const L = this.edList(), E = this.edState; return L.find((x) => x.id === E.id) || null; },
  edThumb(c) { return TRACK_SVG[c.id] || CE.thumb(CE.toSegs(c.pcs), true); },
  edSvg(c, S) {
    const P = CE.trace(S.segs, 6).pts, W = 400, H = 250, M = 26; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    const k = Math.min((W - 2 * M) / Math.max(1, x1 - x0), (H - 2 * M) / Math.max(1, z1 - z0)), ox = (W - (x1 - x0) * k) / 2 - x0 * k, oz = (H - (z1 - z0) * k) / 2 - z0 * k, X = (x) => (x * k + ox).toFixed(1), Z = (z) => (z * k + oz).toFixed(1);
    const nu = S.user.length, path = (from, to) => { let d = ''; for (let i = 0; i < P.length; i++) if (P[i][3] >= from && P[i][3] <= to) d += (d ? 'L' : 'M') + X(P[i][0]) + ' ' + Z(P[i][1]); const nx = P.find((p) => p[3] === to + 1) || P[0]; return d + (to + 1 >= S.segs.length ? 'L' + X(P[0][0]) + ' ' + Z(P[0][1]) : 'L' + X(nx[0]) + ' ' + Z(nx[1])); };
    const sel = this.edState.sel; let h = '<svg class="edsvg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + T('Aperçu du circuit') + '">';
    if (S.closing.length) h += '<path class="edcl" d="' + path(nu, S.segs.length - 1) + '"/>';
    h += '<path class="edu" d="' + path(0, nu - 1) + '"/>';
    if (sel >= 0 && sel < nu) h += '<path class="eds" d="' + path(sel, sel) + '"/>';
    const f = P[0], fx = +X(c.pcs[0][1] / 2), fz = +Z(0); h += '<path class="edl" d="M' + fx + ' ' + (fz - 11) + 'V' + (fz + 11) + '"/>';
    const seen = {}; for (const p of P) if (p[3] < nu && !seen[p[3]] && nu <= 24) { seen[p[3]] = 1; h += '<g class="edn' + (p[3] === sel ? ' on' : '') + '"><circle cx="' + X(p[0]) + '" cy="' + Z(p[1]) + '" r="8"/><text x="' + X(p[0]) + '" y="' + (+Z(p[1]) + 3.5) + '">' + (p[3] + 1) + '</text></g>'; }
    void f; return h + '</svg>';
  },
  edStep(i, f, v, unit) {
    const s = ED_STEP[f];
    return '<span class="edf"><u class="qsb sm" data-q="edadj:' + i + ':' + f + ':' + -s[1] + '" role="button" aria-label="−' + s[1] + '">«</u><u class="qsb sm" data-q="edadj:' + i + ':' + f + ':' + -s[0] + '" role="button" aria-label="−' + s[0] + '">−</u><s>' + v + unit + '</s>' +
      '<u class="qsb sm" data-q="edadj:' + i + ':' + f + ':' + s[0] + '" role="button" aria-label="+' + s[0] + '">+</u><u class="qsb sm" data-q="edadj:' + i + ':' + f + ':' + s[1] + '" role="button" aria-label="+' + s[1] + '">»</u></span>';
  },
  edRow(c, p, i, n) {
    const first = i === 0, k = p[0], lab = first ? T('Ligne des stands') : k === 0 ? T('Ligne droite') : k === 1 ? T('Virage à gauche') : T('Virage à droite');
    let h = '<div class="edp' + (this.edState.sel === i ? ' on' : '') + '" data-q="edpick:' + i + '" role="button"><em>' + (i + 1) + '</em><b>' + (k ? '<u class="edturn" data-q="edflip:' + i + '" role="button" aria-label="' + T('Changer de sens') + '">' + (k === 1 ? '↰' : '↱') + '</u>' : '') + lab + '</b>';
    if (k === 0) h += this.edStep(i, 'l', p[1], ' m'); else h += this.edStep(i, 'a', p[1], '°') + this.edStep(i, 'r', p[2], ' m');
    h += '<span class="edt">' + (first ? '' : '<u class="qsb sm" data-q="edmove:' + i + ':-1" role="button" aria-label="' + T('Monter') + '">↑</u>') + (first || i >= n - 1 ? '' : '<u class="qsb sm" data-q="edmove:' + i + ':1" role="button" aria-label="' + T('Descendre') + '">↓</u>') +
      (first ? '' : '<u class="qsb sm" data-q="eddel:' + i + '" role="button" aria-label="' + T('Retirer cette pièce') + '">×</u>') + '</span></div>';
    return h;
  },
  quickEdit() {
    const E = this.edState, L0 = this.edList(), c = this.edCur(), S = c ? CE.solve(c) : null, row = (lab, body) => '<div class="srow"><div class="sl"><b>' + lab + '</b></div>' + body + '</div>';
    let L = '<div class="qdaily"><div class="qh">' + T('Éditeur de circuits') + '</div><p>' + T('Assemble des droites et des virages : le jeu ferme la boucle tout seul et vérifie que le tracé ne se touche pas. Tes circuits servent ensuite en course rapide, à deux, en contre-la-montre et en championnat sur mesure.') + '</p></div>';
    L += this.qSection(T('Mes circuits') + ' <b>' + L0.length + ' / ' + CE.MAXC + '</b>', (L0.length ? '<div class="qtracks">' + L0.map((x) => '<div class="qtrk edk' + (x.id === E.id ? ' on' : '') + (CE.reg[x.id] ? '' : ' bad') + '" data-q="edsel:' + x.id + '" role="button"><svg class="trk" viewBox="0 0 160 100" aria-hidden="true"><path d="' + this.edThumb(x) + '"/></svg><span>' + escH(x.name) + '</span></div>').join('') + '</div>' : '<div class="qnote">' + T('Aucun circuit pour l\'instant : pars d\'un modèle ci-dessous.') + '</div>') +
      '<div class="qh" style="margin-top:12px">' + T('Nouveau circuit') + '</div>' + '<div class="qchips">' + CE.TEMPLATES.map((t, i) => '<div class="chip" data-q="edtpl:' + i + '" role="button">' + T(t.n) + '</div>').join('') + '</div>' +
      (L0.length ? '<div class="qchips" style="margin-top:6px"><div class="chip' + (L0.length ? '' : ' off') + '" data-q="edchamp" role="button">' + T('Championnat avec mes circuits') + '</div></div>' : '') +
      '<textarea id="edCode" class="qinput ghcode" rows="2" spellcheck="false" autocomplete="off" placeholder="OVT1.…" aria-label="' + T('Code de circuit') + '">' + escH(E.code || '') + '</textarea>' +
      '<div class="qchips"><div class="chip' + (c ? '' : ' off') + '" data-q="edcopy" role="button">' + T('Copier le code du circuit') + '</div><div class="chip" data-q="edimp" role="button">' + T('Importer ce code') + '</div></div>');
    let R;
    if (!c) {
      R = '<div class="qprev ed">' + trackSvg('inter', 'trk big') + '</div><div class="qpname">' + T('Éditeur de circuits') + '</div><div class="qpsub">' + T('Choisis un modèle pour commencer') + '</div><div class="qnote">' + T('Chaque circuit peut être essayé tout de suite, partagé par un code texte et utilisé en course.') + '</div><div class="btn qgo off" role="button">' + T('ESSAYER') + '</div>';
      return [L, R];
    }
    const n = c.pcs.length, reg = TRACKS[c.id], dec = CE.DECORS.find((d) => d.id === c.dec) || CE.DECORS[0];
    L += this.qSection(T('Nom et largeur'), '<div class="srow"><div class="sl"><b>' + T('Nom') + '</b></div><input id="edName" class="qinput" maxlength="24" value="' + escH(c.name) + '" aria-label="' + T('Nom du circuit') + '"></div>' + row(T('Largeur de la piste'), this.qChips('edw', ED_W.map((v) => [v, v + ' m']), c.w)));
    L += this.qSection(T('Tracé') + ' <b>' + n + ' / ' + CE.MAXP + '</b>', '<div class="edlist">' + c.pcs.map((p, i) => this.edRow(c, p, i, n)).join('') + '</div>' +
      '<div class="qchips edadd"><div class="chip" data-q="edadd:S" role="button">+ ' + T('Ligne droite') + '</div><div class="chip" data-q="edadd:L" role="button">+ ' + T('Virage à gauche') + '</div><div class="chip" data-q="edadd:R" role="button">+ ' + T('Virage à droite') + '</div><div class="chip" data-q="edadd:C" role="button">+ ' + T('Chicane') + '</div><div class="chip" data-q="edadd:E" role="button">+ ' + T('Épingle') + '</div></div>' +
      '<div class="qnote edclose' + (S.ok ? '' : ' bad') + '">' + (S.closing.length ? T('Fermeture automatique : {n} pièce(s), {m} m. Elle se recalcule à chaque changement.', { n: S.closing.length, m: Math.round(S.closing.reduce((a, s) => a + CE.segLenOf(s), 0)) }) : T('Le tracé se referme déjà tout seul.')) + '</div>');
    L += this.qSection(T('Lieu et surface'), row(T('Décor'), this.qChips('eddec', CE.DECORS.map((d) => [d.id, T(d.n)]), c.dec)) + row(T('Revêtement'), this.qChips('edsurf', CE.SURF.map((s, i) => [i, T(s.n)]), c.surf)) +
      row(T('Bordures'), this.qChips('edbord', CE.BORD.map((b, i) => [i, T(b.n)]), c.bord)) + row(T('Relief'), this.qChips('edrel', CE.RELIEF.map((r, i) => [i, T(r.n)]).concat(c.rel ? [['seed', T('Autre relief')]] : []), c.rel)));
    const ok = S.ok, lapE = reg ? reg.lapEst : 0, corners = S.segs.filter((s) => s[0] === 'A').length;
    R = '<div class="qprev ed">' + this.edSvg(c, S) + '</div><div class="qpname">' + escH(c.name) + '</div><div class="qpsub">' + escH(T(dec.n) + ' · ' + T(CE.SURF[c.surf].n) + ' · ' + T(CE.RELIEF[c.rel].n)) + '</div>' +
      '<div class="qtags"><span>' + Math.round(S.total / 10) / 100 + ' km</span><span>' + T('{n} virages', { n: corners }) + '</span>' + (ok ? '<span>' + T('tour ≈ {t}', { t: fmtTime(lapE) }) + '</span>' : '') + (ok && reg && reg.dz > 0.5 ? '<span>' + T('dénivelé {n} m', { n: Math.round(reg.dz) }) + '</span>' : '') + '</div>' +
      (ok ? '<div class="qnote">' + T('Le trait plein est ton tracé, le trait pointillé la fermeture automatique. Le trait blanc est la ligne d\'arrivée.') + '</div>' : '<div class="qnote edissues">' + S.issues.map((x) => '⚠ ' + T(x)).join('<br>') + '</div>') +
      '<div class="btn qgo' + (ok ? '' : ' off') + '" data-q="go" role="button">' + T('ESSAYER') + ' <small>(' + T('Entrée') + ')</small></div>' +
      '<div class="qchips edtools"><div class="chip' + (ok ? '' : ' off') + '" data-q="edrace" role="button">' + T('Faire une course') + '</div><div class="chip' + (E.undo.length ? '' : ' off') + '" data-q="edundo" role="button">' + T('Annuler') + '</div><div class="chip" data-q="eddup" role="button">' + T('Dupliquer') + '</div>' +
      '<div class="chip' + (E.ask === c.id ? ' warn' : '') + '" data-q="eddelc" role="button">' + (E.ask === c.id ? T('Confirmer la suppression') : T('Supprimer')) + '</div></div>';
    return [L, R];
  },
  edRename(v) {
    const c = this.edCur(); if (!c) return; const n = CE.san(Object.assign({}, c, { name: v }), c.id); if (!n || n.name === c.name) return;
    c.name = n.name; if (TRACKS[c.id]) TRACKS[c.id].name = n.name;
  },
  /* modifie le circuit choisi : annulation possible, relief et records remis à zéro si le tracé change */
  edMut(fn) {
    const L = this.edList(), E = this.edState, i = L.findIndex((x) => x.id === E.id); if (i < 0) return;
    const old = JSON.stringify(L[i]), d = JSON.parse(old); fn(d); const n = CE.san(d, E.id); if (!n) return;
    E.undo.push(old); if (E.undo.length > 30) E.undo.shift(); E.ask = ''; L[i] = n; this.edAfter(old, n);
  },
  edAfter(oldJson, n) {
    const geo = (x) => JSON.stringify([x.w, x.pcs, x.surf, x.rel, x.sd, x.bord]);
    if (oldJson && geo(JSON.parse(oldJson)) !== geo(n)) this.edPurge(n.id);
    const ok = CE.register(n); if (ok && oldJson && geo(JSON.parse(oldJson)) !== geo(n) && !this.root.meta.ach.ed_make) this.m3Award('ed_make');          // il faut avoir modifié le tracé soi-même
    this.persist(); this.renderQuick();
  },
  /* records, fantômes et favoris liés à un circuit dont le tracé change ou qui disparaît */
  edPurge(id) {
    const tt = Save.quick.tt; for (const k of Object.keys(tt)) if (k.endsWith(':' + id)) delete tt[k];
    Save.quick.gh = (Save.quick.gh || []).filter((g) => g.track !== id);
    delete this.root.meta.medals['ta:' + id];
  },
  edScrub(id) {
    this.edPurge(id); const q = Save.quick; if (q.last.track === id) q.last.track = 'inter';
    q.favs = q.favs.filter((f) => f.cfg.track !== id);
    const C = this.root.meta.champ; if (C) C.sel = C.sel.filter((t) => t !== id);
  },
  edAct(k, p, el) {
    const E = this.edState, L = this.edList(), q = quickCfg(), c = this.edCur();
    if (k === 'edsel') { if (L.some((x) => x.id === p[0])) { E.id = p[0]; E.sel = 0; E.undo = []; E.ask = ''; } return this.renderQuick(); }
    if (k === 'edtpl') {
      if (L.length >= CE.MAXC) { this.toast(T('{n} circuits au maximum', { n: CE.MAXC }), 1600); return; }
      const t = CE.TEMPLATES[+p[0]]; if (!t) return;
      const n = CE.san({ name: T(t.n) + ' ' + (L.length + 1), w: t.w, bord: t.bord, pcs: t.pcs, dec: 'camp', surf: 0, rel: 0, sd: 1 + Math.floor(Math.random() * 9999) }, CE.newId(L));
      L.push(n); E.id = n.id; E.sel = 0; E.undo = []; E.ask = ''; return this.edAfter('', n);
    }
    if (k === 'edimp') {
      const ta = $('edCode'), r = CircShare.decode(ta ? ta.value : ''); if (!r) { this.toast(T('Code de circuit invalide'), 1800); return; }
      if (L.length >= CE.MAXC) { this.toast(T('{n} circuits au maximum', { n: CE.MAXC }), 1600); return; }
      r.id = CE.newId(L); L.push(r); E.id = r.id; E.sel = 0; E.undo = []; E.ask = ''; E.code = ''; this.m3Award('ed_share'); this.toast(T('Circuit importé : {n}', { n: r.name }), 2400); return this.edAfter('', r);
    }
    if (!c) return;
    if (k === 'edpick') { E.sel = clamp(+p[0] | 0, 0, c.pcs.length - 1); return this.renderQuick(); }
    if (k === 'edcopy') {
      const code = CircShare.encode(c); E.code = code; const ta = $('edCode'); if (ta) { ta.value = code; ta.select && ta.select(); }
      const ok = () => this.toast(T('Code copié : envoie-le à un ami'), 2000), ko = () => this.toast(T('Code affiché : copie-le à la main'), 2200);
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(ok, ko); else ko(); } catch (e) { ko(); }
      return;
    }
    if (k === 'edundo') {
      const s = E.undo.pop(); if (!s) return; const i = L.findIndex((x) => x.id === c.id), cur = JSON.stringify(c), n = CE.san(JSON.parse(s), c.id); if (!n || i < 0) return;
      L[i] = n; E.sel = clamp(E.sel, 0, n.pcs.length - 1); return this.edAfter(cur, n);
    }
    if (k === 'eddup') {
      if (L.length >= CE.MAXC) { this.toast(T('{n} circuits au maximum', { n: CE.MAXC }), 1600); return; }
      const n = CE.san(Object.assign(JSON.parse(JSON.stringify(c)), { name: (c.name.slice(0, 20) + ' 2') }), CE.newId(L)); L.push(n); E.id = n.id; E.undo = []; E.ask = ''; return this.edAfter('', n);
    }
    if (k === 'eddelc') {
      if (E.ask !== c.id) { E.ask = c.id; return this.renderQuick(); }
      const C = this.root.meta.champ; if (C && C.run && C.run.r < C.run.tracks.length && C.run.tracks.includes(c.id)) { E.ask = ''; this.toast(T('Ce circuit sert à un championnat en cours'), 2400); return this.renderQuick(); }
      this.edScrub(c.id); CE.unregister(c.id); L.splice(L.findIndex((x) => x.id === c.id), 1); E.id = L.length ? L[0].id : ''; E.sel = 0; E.undo = []; E.ask = ''; this.persist(); this.toast(T('Circuit supprimé'), 1400); return this.renderQuick();
    }
    if (k === 'edrace') {
      const S = CE.solve(c); if (!S.ok || !TRACKS[c.id]) { this.toast(T('Le circuit n\'est pas valide'), 1800); return; }
      this.edCatFor(c.id); q.track = c.id; this.qTab = 'race'; this._edBack = false; this.persist(); return this.renderQuick();
    }
    if (k === 'edchamp') {
      const ids = L.filter((x) => TRACKS[x.id]).map((x) => x.id).slice(0, 12); if (ids.length < 2) { this.toast(T('Il faut au moins deux circuits valides'), 2000); return; }
      this.edCatFor(ids[0]); champState(this.root.meta).sel = ids; this.qTab = 'champ'; this._edBack = false; this.persist(); return this.renderQuick();
    }
    const i = +p[0] | 0;
    if (k === 'edadj') { const f = p[1], d = +p[2] | 0; return this.edMut((x) => { const pc = x.pcs[i]; if (!pc) return; if (f === 'l') pc[1] += d; else if (f === 'a') pc[1] += d; else pc[2] += d; }); }
    if (k === 'edflip') return this.edMut((x) => { const pc = x.pcs[i]; if (pc && pc[0]) pc[0] = 3 - pc[0]; });
    if (k === 'edmove') { const d = +p[1] < 0 ? -1 : 1, j = i + d; if (i < 1 || j < 1 || j >= c.pcs.length) return; E.sel = j; return this.edMut((x) => { const t = x.pcs[i]; x.pcs[i] = x.pcs[j]; x.pcs[j] = t; }); }
    if (k === 'eddel') { if (i < 1) return; E.sel = clamp(i - 1, 0, 99); return this.edMut((x) => { x.pcs.splice(i, 1); }); }
    if (k === 'edadd') {
      if (c.pcs.length >= CE.MAXP - 2) { this.toast(T('{n} pièces au maximum', { n: CE.MAXP }), 1600); return; }
      const at = clamp(E.sel + 1, 1, c.pcs.length), last = c.pcs.slice().reverse().find((x) => x[0]), R = last ? last[2] : 60, v = p[0];
      const add = v === 'S' ? [[0, 150]] : v === 'L' ? [[1, 90, R]] : v === 'R' ? [[2, 90, R]] : v === 'C' ? [[1, 40, R], [2, 80, R], [1, 40, R]] : [[1, 180, Math.max(30, Math.round(R * 0.6 / 5) * 5)]];
      E.sel = at; return this.edMut((x) => { x.pcs.splice(at, 0, ...add); });
    }
    if (k === 'edw') return this.edMut((x) => { x.w = +p[0]; });
    if (k === 'eddec') return this.edMut((x) => { x.dec = p[0]; });
    if (k === 'edsurf') return this.edMut((x) => { x.surf = +p[0]; });
    if (k === 'edbord') return this.edMut((x) => { x.bord = +p[0]; });
    if (k === 'edrel') return this.edMut((x) => { if (p[0] === 'seed') x.sd = 1 + Math.floor(Math.random() * 99998); else x.rel = +p[0]; });
  },
  /* les catégories « fun » et « joker » n'ont pas tes circuits : on repasse en Stock pour y courir */
  edCatFor(id) { const q = quickCfg(), k = CAT[q.cat]; if (!k || !catPlayable(k) || !DISC[k.disc].tracks.includes(id)) q.cat = 'stock'; },
  /* ESSAYER : contre-la-montre immédiat sur le circuit */
  edTry() {
    const c = this.edCur(); if (!c) return;
    const S = CE.solve(c); if (!S.ok || !TRACKS[c.id]) { this.toast(T(S.issues[0] || 'Le circuit n\'est pas valide'), 2600); return; }
    let k = CAT[quickCfg().cat]; if (!catPlayable(k) || !DISC[k.disc].tracks.includes(c.id)) k = CAT.stock;
    this.persist(); this.hideQuick(); Save.clearOver(); this._edBack = true; this.startTT(c.id, k.disc, k.id + ':' + c.id);
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  const rq = G.renderQuick;
  /* Cet enveloppeur est le plus extérieur : c'est lui qui garde le défilement. Chaque clic redessine tout l'écran
     (innerHTML) : sans ça, les deux colonnes remontaient en haut à CHAQUE bouton (bug signalé : « les boutons
     me replacent au début de la page »). On ne garde la position que si l'on reste sur le même onglet. */
  G.renderQuick = function () {
    const body = $('qkBody'), cols = ['.qmain', '.qside'], same = this._qSeen === this.qTab && this.quickOpen;
    const keep = cols.map((s) => { const e = same && body.querySelector(s); return e ? e.scrollTop : 0; });
    body.classList.toggle('ed', this.qTab === 'edit');
    if (this.qTab !== 'edit') { this.edState.on = false; rq.call(this); }
    else {
      const E = this.edState, tab = this.qTab;
      if (!this.edCur()) { const L = this.edList(); E.id = L.length ? L[0].id : ''; }
      $('qkTabs').innerHTML = QUICK_TABS.map(([id, n]) => '<div class="qtab' + (id === tab ? ' on' : '') + '" data-q="tab:' + id + '" role="tab" aria-selected="' + (id === tab) + '">' + T(n) + '</div>').join('');
      const x = this.quickEdit(); body.innerHTML = '<div class="qmain">' + x[0] + '</div><div class="qside">' + x[1] + '</div>';
      E.on = true;
    }
    cols.forEach((s, i) => { const e = keep[i] && body.querySelector(s); if (e) e.scrollTop = keep[i]; });
    this._qSeen = this.qTab;
  };
  const qa = G.quickAct;
  G.quickAct = function (a, el) {
    const p = a.split(':'), k = p[0];
    if (k === 'tab') { this.edState.ask = ''; if (p[1] !== 'edit') this._edBack = false; }
    if (ED_ACTS.has(k)) return this.edAct(k, p.slice(1), el);
    return qa.call(this, a, el);
  };
  const qg = G.quickGo;
  G.quickGo = function () { if (this.qTab === 'edit') { this.edTry(); return; } this._edBack = false; return qg.call(this); };
  let wired = false;
  const sq = G.showQuick;
  G.showQuick = function (tab) {
    if (!wired) {
      wired = true;
      $('quick').addEventListener('input', (e) => { if (e.target.id === 'edName') this.edRename(e.target.value); });          // le nom est gardé à chaque frappe : un clic ailleurs ne le perd pas
      $('quick').addEventListener('change', (e) => { if (e.target.id === 'edName') { this.edRename(e.target.value); this.persist(); this.renderQuick(); } });
    }
    if (tab && tab !== 'edit') this._edBack = false;
    if (!this.quickOpen) this._qSeen = '';        // écran fermé puis rouvert : on repart du haut
    return sq.call(this, tab);
  };
  /* après un essai : retour à l'éditeur ; un tour bouclé sur ton circuit donne un trophée */
  const rb = G.resultsBack;
  G.resultsBack = function () {
    const sp = this.special;
    if (this._edBack && sp && sp.id === 'ta' && TRACKS[sp.track] && TRACKS[sp.track].user) { $('results').classList.remove('on'); this.edState.id = sp.track; this.showQuick('edit'); return; }
    return rb.call(this);
  };
  /* la course rapide choisit son circuit par un rang dans TRACK_ORDER : un circuit dessiné n'y figure pas, on le passe donc par le circuit imposé */
  const sr = G.startRace;
  G.startRace = function () {
    if (this.mode === 'quick' && !this.trackOverride) { const t = Save.quick.last.track; if (TRACKS[t] && TRACKS[t].user) this.trackOverride = t; }
    return sr.apply(this, arguments);
  };
  const pl = G.onPlayerLap;
  G.onPlayerLap = function (idx, lapTime, rank) { pl.call(this, idx, lapTime, rank); if (idx >= 1 && isFinite(lapTime) && Track.def && Track.def.user) this.m3Award('ed_lap'); };
}
