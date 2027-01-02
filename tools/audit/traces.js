#!/usr/bin/env node
'use strict';
/* Tracés d'un circuit (docs/VERSIONS.md) : cherche, pour chaque circuit, un petit tracé, un grand, un avec chicane, un sans, et écrit js/05sd-traces.js.
   Un tracé ne touche jamais la ligne des stands. Il remplace la route entre deux lignes droites par une liaison (virage, droite, virage) qui la referme
   exactement ; la liaison garde ses distances avec le reste de la piste, les stands, les tunnels, les ponts, l'eau et les buttes.
   Usage : node tools/audit/traces.js [--only=road,vallon] [--ecrire] [--svg=fichier.html] */
const L = require('../harness/lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; }, ONLY = arg('only', '');
/* lieux qui n'ont pas de variante, et pourquoi (repris dans la fiche) ; et frères déjà dans le jeu : pas de petit ou de grand en double */
const SANS = { derbyarena: 'arène', derbyneige: 'arène', stadium: 'stade', eight: 'huit', lawn: 'pré' };
const REFUS = { cypres: 'droit' };          // la boucle raccordée ne se referme pas au mètre près
const DEJA = { road: 'court long', roads: 'court long', roadl: 'court long', roval: 'long', rovalin: 'court' };
/* ce qu'une liaison ne traverse pas, en mètres depuis le centre du circuit d'origine : [x, z, rayon] */
const PLEIN = { remparts: [[-60, 110, 205], [305, -195, 90]], cypres: [[60, 40, 200]], parc: [[10, 360, 180]], riviere: fil([[-300, 1700], [-420, 1150], [-560, 760], [-640, 500], [-745, 330], [-810, 110], [-770, -70], [-700, -230], [-560, -350], [-440, -470], [-300, -470], [-130, -390], [10, -340], [130, -400], [210, -600], [170, -950], [260, -1600]], 46) };          // villes sur leur butte, rivière (05pb-decors.js)
function fil(P, r) { const o = []; P.forEach((p, i) => { const q = P[i + 1] || p, n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 30) || 1; for (let k = 0; k < n; k++) o.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n, r]); }); return o; }
(async () => {
  const br = await L.browser(), { page } = await L.open(br, 'menu=0&fixedres=1'), ids = (ONLY ? ONLY.split(',') : await page.evaluate(() => Object.keys(TRACKS).filter((k) => !TRACKS[k].user)));
  const infos = await page.evaluate(([ids]) => ids.map((id) => {
    Track.configure(TRACKS[id]); const d = TRACKS[id], f = Track.frame(0, {}), n = Math.ceil(Track.total / 6), P = []; for (let i = 0; i < n; i++) { const q = Track.frame(i * 6, {}); P.push([q.x, q.z, Track.elevAt(i * 6)]); }
    let m = 1e9; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = Math.min(j - i, n - j + i) * 6, e = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (a > 120 && a > e * 1.8 && e < m) m = e; }
    return { id, segs: d.segs, HW: Track.HW, wall: Math.max(-Track.wallLat, Track.infLat), f0: [f.x, f.z], min: m, H: P.map((p) => p[2]), relief: !!d.prof, salle: !!d.salle, kart: !!d.kart || /^kart/.test(id), tunnels: d.tunnels, gorge: d.gorge, sea: d.sea, bridge: d.bridge && [Track.bridge.sUp, Track.bridge.sLow], cross: !!d.cross, joker: d.joker, mixed: d.mixed, hl: d.hl, jumps: !!d.jumps, aiR: d.aiR || 40, grand: id in GRANDS, petit: Object.values(GRANDS).some((g) => g.of === id), dirt: d.surface === 'dirt' || d.surface === 'ice' };
  }), [ids]);
  await br.close(); L.close();
  const out = {}, non = {}, RAD = Math.PI / 180, r3 = (x) => Math.round(x * 1000) / 1000;
  for (const I of infos) { const t0 = Date.now(), q = chercher(I); if (Object.keys(q.v).length) out[I.id] = { f0: I.f0.map(r3), v: q.v }; if (q.non) non[I.id] = q.non; console.log(I.id.padEnd(12), (I.long | 0) + ' m', Object.entries(q.v).map(([k, v]) => k + ' ' + Math.round(v.m) + ' m ×' + v.k).join(' · ') || '—', q.non || '', Date.now() - t0 + ' ms'); }

  function chercher(I) {
    const S = I.segs.map((q) => q.slice()), n = S.length, len = (q) => (q[0] === 'S' ? q[1] : Math.abs(q[1]) * RAD * q[2]), T = S.reduce((a, q) => a + len(q), 0), h0 = S[0][1] / 2, v = {}; I.long = T;
    if (I.salle) return { v, non: 'salle' }; if (SANS[I.id]) return { v, non: SANS[I.id] };
    const ovale = n === 4 && S[0][1] === S[2][1] && S[1][1] === 180 && S[3][1] === 180, pas = (k) => (DEJA[I.id] || '').includes(k) || (REFUS[I.id] || '').includes(k) || (k === 'court' && I.grand) || (k === 'long' && I.petit);
    /* départs de chaque segment */
    const P0 = []; { let x = 0, z = 0, th = Math.PI / 2, u = 0; for (const q of S) { P0.push({ x, z, th, u }); [x, z, th] = bout(x, z, th, q); u += len(q); } }
    const at = (i, m) => ({ x: P0[i].x + Math.sin(P0[i].th) * m, z: P0[i].z + Math.cos(P0[i].th) * m, th: P0[i].th, i, m, u: P0[i].u + m });
    /* gardés tels quels : tunnels, ravin, mer, croisement, tour joker, bosses */
    const garde = new Set(), gu = []; for (const t of I.tunnels || []) garde.add(t[0]); if (I.gorge) garde.add(I.gorge.seg); if (typeof I.sea === 'number') for (const k of [-1, 0, 1]) garde.add(I.sea + k);
    for (const b of I.bridge || []) gu.push([b + h0 - 190, b + h0 + 190]); if (I.joker) gu.push([I.joker.u0 * T + h0 - 20, I.joker.u1 * T + h0 + 20]); for (const q of I.jumps && I.hl ? I.hl : []) garde.add(q[0]);
    const libre = (a, b) => { for (const k of garde) if (P0[k].u < b - 1 && P0[k].u + len(S[k]) > a + 1) return false; for (const [x, y] of gu) if (x < b && y > a) return false; return true; };
    const K = I.kart, X1 = /^rx/.test(I.id), D1 = K ? 7 : X1 ? 12 : 25, R0 = Math.max(I.HW + (K ? 2 : 6), Math.min(...S.filter((q) => q[0] === 'A').map((q) => q[2]))), rs = [...new Set(S.filter((q) => q[0] === 'A' && !(q[3] > 0) && q[2] <= (K ? 30 : 75)).map((q) => q[2]))].sort((a, b) => a - b);
    const RR = rs.length ? [...new Set([rs[0], rs[rs.length >> 1], rs[rs.length - 1]])] : I.dirt ? [26, 40] : [28, 45], need = Math.min(2 * I.wall + 6, Math.max(2 * I.HW + (K ? 6 : 16), I.min)), need0 = K ? 32 : 75;
    const droits = []; for (let i = 0; i < n; i++) if (S[i][0] === 'S' && len(S[i]) > D1) droits.push(i);
    const base = poly(S, 6), tourne = (L0) => L0.reduce((a, q) => a + (q[0] === 'A' ? q[1] : 0), 0), net = tourne(S);
    const plein = (PLEIN[I.id] || []).map(([x, z, r]) => [x - I.f0[0] + h0, z - I.f0[1], r]);
    const xb = bornes(base);

    /* hauteur de la piste d'origine à l'abscisse u (le début du premier segment vaut 0) ; une liaison monte ou descend d'un trait */
    const haut = (u) => I.H[(Math.round((u - h0) / 6) % I.H.length + I.H.length) % I.H.length];
    /* liaison de A à B : virage R1, droite, virage R2 ; toutes les mains */
    function liaisons(A, B, R1, R2) {
      const o = []; for (const sa of [1, -1]) for (const sb of [1, -1]) {
        const ax = A.x + sa * R1 * Math.cos(A.th), az = A.z - sa * R1 * Math.sin(A.th), bx = B.x + sb * R2 * Math.cos(B.th), bz = B.z - sb * R2 * Math.sin(B.th), dx = bx - ax, dz = bz - az, D = Math.hypot(dx, dz), k = sb * R2 - sa * R1; if (D <= Math.abs(k) + 1) continue;
        const l = Math.sqrt(D * D - k * k), ph = Math.atan2(dx, dz) - Math.atan2(k, l), m = (x) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); let t1 = m(sa * (ph - A.th)) / RAD, t2 = m(sb * (B.th - ph)) / RAD; if (t1 > 359.5) t1 = 0; if (t2 > 359.5) t2 = 0;
        if (t1 > 185 || t2 > 185 || l < D1 || (t1 && t1 < 4) || (t2 && t2 < 4)) continue; o.push([t1 ? ['A', sa * t1, R1, 0] : null, ['S', l], t2 ? ['A', sb * t2, R2, 0] : null].filter(Boolean));
      } return o;
    }
    /* le tracé complet, si la liaison est praticable */
    function essai(A, B, lien) {
      const segs = S.slice(0, A.i).concat([['S', A.m]], lien, [['S', len(S[B.i]) - B.m]], S.slice(B.i + 1)); if (Math.abs(tourne(segs) - net) > 0.2) return null;
      const ll = lien.reduce((a, q) => a + len(q), 0), pts = poly(lien, 8, A), N = base.length, a = A.u, b = B.u;
      const ha = haut(a), hb = haut(b); if (Math.abs(ha - hb) / ll > 0.055) return null;
      const bb = bornes(pts); if (bb[1] - bb[0] > 1.6 * (xb[1] - xb[0]) || Math.min(bb[0] - xb[0], bb[2] - xb[2]) < -260 || Math.max(bb[1] - xb[1], bb[3] - xb[3]) > 260) return null;
      for (const [x, z] of pts) for (const [px, pz, r] of plein) if (Math.hypot(x - px, z - pz) < r + I.wall) return null;
      for (const [x, z, , c] of pts) { for (let i = 0; i < N; i++) { const q = base[i], u = q[3]; if (u > a && u < b) continue; const sep = u <= a ? a - u + c : u - b + (ll - c), e = Math.hypot(q[0] - x, q[1] - z); if (e < need && sep > need * 1.9) return null; if (e < 100 && sep > 130 && Math.abs(haut(u) - ha - (hb - ha) * c / ll) / e > 0.24) return null; if (u < S[0][1] + 20 && e < need0 && sep > need0 * 1.6) return null; } }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[j][3] - pts[i][3] > need * 1.9 && Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < need) return null;
      return { segs, m: T - (b - a) + ll, a, b, ll, lien };
    }
    const pose = (i) => { const l = len(S[i]), a = i ? D1 : l - 30, L0 = []; for (let m = a; m <= l - (i ? D1 : 0); m += Math.max(K ? 6 : 20, l / 7)) L0.push(at(i, m)); return L0; }, garder = (k, q) => { const tk = temps(q.segs) / temps(S); v[k] = { m: q.m, k: Math.round(tk * 1000) / 1000, ...(I.relief ? { h: [r3(haut(q.a)), r3(haut(q.b))] } : {}), a: [q.A.i, r3(q.A.m)], b: [q.B.i, r3(q.B.m)], s: q.lien.map((x) => [x[0], r3(x[1])].concat(x[0] === 'A' ? [r3(x[2])] : [])) }; };
    const dr = droits.filter((i) => i), meilleur = (L0) => L0.sort((a, b) => b.note - a.note)[0];

    /* AVEC CHICANE : la plus longue droite (pas celle des stands), freinage d'au moins 120 m avant */
    { const R = K ? Math.max(R0, 9) : I.HW > 8 ? 34 : 26, a = 42, g = K ? 4 : 16, P = 4 * R * Math.sin(a * RAD) + 2 * g * Math.cos(a * RAD) , C = [];
      for (const i of dr) { const l = len(S[i]), av = K ? 28 : 130, ap = K ? 12 : 50; if (l < P + av + ap) continue; for (const sg of [1, -1]) { const m = Math.min(l - P - ap, Math.max(av, l * 0.6 - P / 2)), A = at(i, m), B = at(i, m + P), q = libre(A.u, B.u) && essai(A, B, [['A', -a * sg, R, 0], ['S', g], ['A', 2 * a * sg, R, 0], ['S', g], ['A', -a * sg, R, 0]]); if (q) C.push(Object.assign(q, { A, B, note: l + (sg > 0 ? 1 : 0) })); } }
      const q = meilleur(C); if (q) garder('chic', q); }
    /* SANS CHICANE : une portion tortueuse remplacée par une route presque droite */
    if (!pas('droit')) { const C = []; for (const i of dr) for (const j of dr) { if (j <= i + 2 || P0[j].u - P0[i].u > 0.34 * T) continue; const mid = S.slice(i + 1, j), tot = mid.reduce((a, q) => a + (q[0] === 'A' ? Math.abs(q[1]) : 0), 0), nt = Math.abs(tourne(mid)); if (tot < 90 || nt > 75 || tot - nt < 60) continue;
      for (const A of [at(i, Math.max(D1, len(S[i]) - 1)), at(i, len(S[i]) * 0.6), at(i, Math.min(len(S[i]), D1))]) for (const B of [at(j, 1), at(j, len(S[j]) * 0.4), at(j, len(S[j]) - D1)]) { if (!libre(A.u, B.u) || len(S[j]) - B.m < D1 - 1) continue; for (const R of K ? [20, 35, 60] : [60, 110, 200]) for (const lien of liaisons(A, B, R, R)) { const t = lien.reduce((a, q) => a + (q[0] === 'A' ? Math.abs(q[1]) : 0), 0); if (t > nt + 42) continue; const q = essai(A, B, lien); if (q && q.m > (K || t < 6 ? 0.87 : 0.93) * T) C.push(Object.assign(q, { A, B, note: tot - t - (B.u - A.u) / T * 60 })); } } }
      const q = meilleur(C); if (q) garder('droit', q); }
    /* ovale : droites rallongées ou raccourcies, même dessin */
    if (ovale) { const l = S[0][1]; for (const [k, f] of [['court', 0.62], ['long', 1.6]]) { if (pas(k)) continue; const e = Math.max(k === 'court' ? Math.min(0, 150 - l) : 0, r3(k === 'court' ? -Math.min(l * 0.38, 380) : Math.min(l * 0.6, 420))); if (Math.abs(e) < 15) continue; const segs = S.map((q) => (q[0] === 'S' ? ['S', r3(q[1] + e)] : q)); v[k] = { m: T + 2 * e, k: Math.round(temps(segs) / temps(S) * 1000) / 1000, e: k === 'court' ? Math.max(e, 150 - l < 0 ? e : 0) : e }; } }
    /* PETIT : on coupe à travers */
    if (!v.court && !pas('court')) { const C = []; for (const i of [0].concat(dr)) for (const j of dr) { if (j <= i) continue; const lo = P0[j].u - P0[i].u; if (lo < 0.2 * T || lo > 0.75 * T) continue;
      for (const A of pose(i)) for (const B of pose(j)) { const dd = B.u - A.u; if (dd < 0.22 * T || dd > 0.68 * T || !libre(A.u, B.u)) continue; for (const R of RR) for (const R2 of RR) for (const lien of liaisons(A, B, R, R2)) { const ll = lien.reduce((a, q) => a + len(q), 0), m = T - dd + ll; if (m / T > 0.8 || m / T < 0.42 || m < (K ? 420 : 900) && m / T < 0.6) continue; const note = -Math.abs(m / T - 0.62) * 100 - lien.filter((q) => q[0] === 'A' && Math.abs(q[1]) > 140).length * 6; if (C.length > 6 && note < C[6].note) continue; const q = essai(A, B, lien); if (q) { C.push(Object.assign(q, { A, B, note })); C.sort((a, b) => b.note - a.note); C.length = Math.min(C.length, 12); } } } }
      if (C[0]) garder('court', C[0]); }
    /* GRAND : un détour par un point choisi autour du circuit */
    if (!v.long && !pas('long')) { let g = 12345; const rnd = () => ((g = (g * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), C = [], E = K ? 90 : 240, X = bornes(base); let but = Date.now() + 2500;
      for (let t = 0; t < 300000 && Date.now() < but; t++) {
        const i = dr[(rnd() * dr.length) | 0], j = rnd() < 0.55 ? i : dr[Math.min(dr.length - 1, dr.indexOf(i) + 1 + ((rnd() * 2) | 0))]; if (i == null || j < i) continue; const A = at(i, D1 + rnd() * Math.max(0, len(S[i]) - 2 * D1)), B = at(j, D1 + rnd() * Math.max(0, len(S[j]) - 2 * D1)); if (B.u < A.u + (i === j ? D1 : 0) || B.u - A.u > 0.3 * T || !libre(A.u, B.u)) continue;
        const M = { x: X[0] - E + rnd() * (X[1] - X[0] + 2 * E), z: X[2] - E + rnd() * (X[3] - X[2] + 2 * E), th: A.th + rnd() * 2 * Math.PI }, R = () => RR[(rnd() * RR.length) | 0]; if (Math.hypot(M.x - A.x, M.z - A.z) > 0.3 * T) continue; const l1 = liaisons(A, M, R(), R()), l2 = liaisons(M, B, R(), R());
        for (const p of l1) for (const s of l2) { const lien = fond(p.concat(s)); if (!lien) continue; const ll = lien.reduce((a, q) => a + len(q), 0), m = T - (B.u - A.u) + ll, k = m / T; if (k < 1.16 || k > 1.6) continue; const tn = lien.reduce((a, q) => a + (q[0] === 'A' ? Math.abs(q[1]) : 0), 0), note = -Math.abs(k - 1.36) * 100 - Math.max(0, tn - 420) * 0.05 - lien.reduce((a, q) => a + (q[0] === 'A' ? Math.max(0, Math.abs(q[1]) - 110) * 0.35 : Math.max(0, q[1] - 0.14 * T) / T * 90), 0); if (C.length > 6 && note < C[6].note) continue; const q = essai(A, B, lien); if (q) { C.push(Object.assign(q, { A, B, note })); C.sort((a, b) => b.note - a.note); C.length = Math.min(C.length, 12); } } }
      if (C[0]) garder('long', C[0]); }
    return { v, non: Object.keys(v).length ? '' : 'pas la place' };

    /* deux virages collés : même main et même rayon, un seul ; mains contraires collées, refusé */
    function fond(L0) { const o = []; for (const q of L0) { const p = o[o.length - 1]; if (p && p[0] === 'A' && q[0] === 'A') { if (p[1] * q[1] < 0) return null; if (p[2] !== q[2] || Math.abs(p[1] + q[1]) > 185) return null; p[1] += q[1]; } else o.push(q.slice()); } return o; }
  }
  function bout(x, z, th, q) { if (q[0] === 'S') return [x + Math.sin(th) * q[1], z + Math.cos(th) * q[1], th]; const d = q[1] >= 0 ? 1 : -1, t = th + q[1] * RAD; return [x - d * q[2] * (Math.cos(t) - Math.cos(th)), z + d * q[2] * (Math.sin(t) - Math.sin(th)), t]; }
  function poly(S, pas, A) { let x = A ? A.x : 0, z = A ? A.z : 0, th = A ? A.th : Math.PI / 2, u = 0; const o = []; for (const q of S) { const l = q[0] === 'S' ? q[1] : Math.abs(q[1]) * RAD * q[2], n = Math.max(1, Math.ceil(l / pas)); for (let k = 0; k < n; k++) { const f = k / n, p = bout(x, z, th, q[0] === 'S' ? ['S', q[1] * f] : ['A', q[1] * f, q[2]]); o.push([p[0], p[1], p[2], u + l * f]); } [x, z, th] = bout(x, z, th, q); u += l; } return o; }
  function bornes(P) { const b = [1e9, -1e9, 1e9, -1e9]; for (const [x, z] of P) { b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z); } return b; }
  /* temps au tour d'une voiture type (seul le rapport au tracé d'origine sert) */
  function temps(S) { const D = 4, V = []; for (const q of S) { const l = q[0] === 'S' ? q[1] : Math.abs(q[1]) * RAD * q[2], vm = q[0] === 'S' ? 72 : Math.min(72, Math.sqrt(15 * q[2] * (1 + (q[3] || 0) / 40))); for (let k = 0; k < Math.max(1, Math.round(l / D)); k++) V.push(vm); } const n = V.length; for (let t = 0; t < 2; t++) { for (let i = 1; i < 2 * n; i++) V[i % n] = Math.min(V[i % n], Math.sqrt(V[(i - 1) % n] ** 2 + 2 * 6 * D)); for (let i = 2 * n - 2; i >= 0; i--) V[i % n] = Math.min(V[i % n], Math.sqrt(V[(i + 1) % n] ** 2 + 2 * 15 * D)); } return V.reduce((a, x) => a + D / x, 0); }

  const html = arg('svg', ''); if (html) fs.writeFileSync(html, '<body style="margin:0;background:#10172c;display:grid;grid-template-columns:repeat(8,1fr);color:#fff;font:12px sans-serif">' + infos.flatMap((I) => Object.entries((out[I.id] || { v: {} }).v).map(([k, v]) => {
    const S = tracer(I.segs, v), a = poly(I.segs, 6), b = poly(S, 6), B = bornes(a.concat(b)), w = Math.max(B[1] - B[0], B[3] - B[2]) + 60, p = (P) => 'M' + P.map((q) => q[0].toFixed(0) + ' ' + q[1].toFixed(0)).join('L') + 'Z'; return '<div>' + I.id + ' ' + k + ' ' + Math.round(v.m) + '<svg viewBox="' + [B[0] - 30, B[2] - 30, w, w].join(' ') + '" style="width:100%"><path d="' + p(a) + '" stroke="#456" stroke-width="' + w / 50 + '" fill="none"/><path d="' + p(b) + '" stroke="#fc3" stroke-width="' + w / 110 + '" fill="none"/></svg></div>'; })).join(''));
  function tracer(S, v) { if (v.e) return S.map((q) => (q[0] === 'S' ? ['S', q[1] + v.e] : q)); const B = S[v.b[0]]; return S.slice(0, v.a[0]).concat([['S', v.a[1]]], v.s, [['S', B[1] - v.b[1]]], S.slice(v.b[0] + 1)); }
  if (process.argv.includes('--ecrire')) {
    const f = path.join(__dirname, '../../js/05sd-traces.js'), J = (x) => JSON.stringify(x).replace(/"([a-z][a-z0-9_]*)":/g, '$1: ').replace(/"/g, '\'').replace(/,/g, ', ');
    fs.writeFileSync(f, `'use strict';
/* Tracés de chaque circuit : court, long, chic (chicane en plus), droit (chicane en moins). Fichier écrit par tools/audit/traces.js --ecrire (ne pas le
   corriger à la main), lu par 05se-versions.js. f0 : ligne de départ du circuit d'origine ; a, b : [segment, mètres] où l'on quitte puis retrouve la
   route d'origine ; s : la liaison ; h : hauteurs à ses deux bouts ; e : mètres ajoutés aux droites d'un ovale ; k : temps au tour par rapport à l'original ; m : longueur */
const TRACES = {
` + Object.entries(out).map(([id, q]) => '  ' + id + ': { f0: ' + J(q.f0) + ', v: {' + Object.entries(q.v).map(([k, v]) => '\n    ' + k + ': ' + J(Object.assign({}, v, { m: Math.round(v.m) })).replace(/^\{/, '{ ').replace(/\}$/, ' }')).join(',') + ' } }').join(',\n') + `
};
`); console.log('écrit', f);
  }
})().catch((e) => { console.error(e); process.exit(1); });
