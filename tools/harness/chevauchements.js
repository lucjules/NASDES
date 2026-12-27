#!/usr/bin/env node
'use strict';
/* Banc des surfaces qui se chevauchent (« doubles textures ») : deux faces presque dans le même plan, à moins de quelques
   millimètres l'une de l'autre et qui se recouvrent, avec des couleurs différentes. À l'écran, la carte de profondeur ne sait pas
   laquelle est devant : elles se mélangent en triangles ou en rayures qui bougent (« comme si deux choses se transperçaient »).
   A. Voitures : chaque silhouette construite en Hyper Max (tous les détails, 15zh-details.js compris), carrosserie, roues et
      pièces rapportées ensemble, dans le repère de la voiture.
   B. Circuits : le sol (piste, bas-côtés, vibreurs, marquages, voie des stands) et les murs près de la piste, faces de couleurs
      ou de matières différentes à moins de 8 mm (1,5 mm au sol, toujours vu en biais).
   C. Sur la piste : rien du décor posé sur l'asphalte, et la couche de gomme jamais cachée sous la route.
   Usage : node tools/harness/chevauchements.js [--skip=A,B,C] [--quality=1..7 (voitures, 7 par défaut)] [--kinds=f1,gt,gp26,stock3 (catégorie ou époque)] [--tracks=road,kart1] [--mdl=1 : autre modèle de la catégorie] [--detail] [--src (ligne de code de chaque pièce)] [--json=fichier (circuits)] */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const JSON_OUT = arg('json', ''), ALL = [];
const GFX_NAMES_H = ['', 'Ultra bas', 'Bas', 'Moyen', 'Haut', 'Très haut', 'Hyper', 'Hyper Max'];
const SKIP = arg('skip', '').split(','), SRC = process.argv.includes('--src'), QA = +arg('quality', 7), MDL = +arg('mdl', 0), KINDS = arg('kinds', ''), TRACKS = arg('tracks', ''), DETAIL = process.argv.includes('--detail');
let nFail = 0;
const say = (s) => console.log(s);

/* dans la page : triangles d'un ensemble de maillages, dans le repère `ref` (matrice inverse fournie), puis recherche des paires */
const PAGE_LIB = (src) => {
  /* --src : chaque triangle garde la ligne de code qui l'a posé (fichier:ligne du constructeur de la silhouette) */
  if (src && !GeoBuilder.prototype.__src) {
    const P = GeoBuilder.prototype, ag = P.addGeo, tr = P.tri, bd = P.build;
    const where = () => { const L = String(new Error().stack).split('\n').slice(2); const o = []; for (const l of L) { const m = l.match(/js\/([\w-]+\.js):(\d+)/); if (m && !/^(02-utils|05n-finition)\.js$/.test(m[1])) { o.push(o.length && m[1] === o[0].split(':')[0] ? m[2] : m[1] + ':' + m[2]); if (o.length === 2) break; } } return o.join('<') || '?'; };
    const mark = function () { const n = this.p.length / 3; if (!this.__s) this.__s = []; const w = where(); const last = this.__s[this.__s.length - 1]; if (!last || last[1] !== w) this.__s.push([n, w]); };
    P.addGeo = function () { mark.call(this); return ag.apply(this, arguments); };
    P.tri = function () { mark.call(this); return tr.apply(this, arguments); };
    P.build = function () { const g = bd.apply(this, arguments); g.userData.src = this.__s || null; return g; };
    P.buildChunks = function () { return this.p.length ? [this.build()] : []; };          // décor : un seul morceau, qui garde les lignes de code (le découpage ne sert qu'à ne pas dessiner ce qui est hors de l'écran)
    P.__src = true;
    /* décor : l'endroit du code qui a posé chaque objet dans la scène */
    const add = THREE.Object3D.prototype.add;
    THREE.Object3D.prototype.add = function () { const w = where(); for (const o of arguments) if (o && !o.__src) o.__src = w; return add.apply(this, arguments); };
    if (typeof splitGlass === 'function') splitGlass = function () {};          // les vitres restent dans la carrosserie : sinon elle est refaite et perd ses lignes de code
  }
  window.__ov = {
    tris(meshes, inv, filter) {
      const out = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4();
      meshes.forEach((m, mi) => {
        const g = m.geometry; if (!g || !g.attributes || !g.attributes.position) return;
        if (m.material && (m.material.transparent || (Array.isArray(m.material)))) return;          // vitres, halos, fumées : mélangés, pas de combat de profondeur
        if (m.material && m.material.polygonOffset) return;          // décalcomanies : décalées exprès
        M.multiplyMatrices(inv, m.matrixWorld);
        const P = g.attributes.position, col = g.attributes.color, idx = g.index, n = idx ? idx.count : P.count;
        const mc = m.material && m.material.color ? [m.material.color.r, m.material.color.g, m.material.color.b] : [1, 1, 1];
        const mid = (m.material && m.material.uuid) || '', back = !!(m.material && m.material.side === THREE.BackSide);
        for (let t = 0; t + 2 < n; t += 3) {
          const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2;
          A.fromBufferAttribute(P, i0).applyMatrix4(M); B.fromBufferAttribute(P, i1).applyMatrix4(M); C.fromBufferAttribute(P, i2).applyMatrix4(M);
          if (back) { const t = B.clone(); B.copy(C); C.copy(t); }          // matière « dos » : c'est l'autre côté de la face qu'on voit
          const c = col ? [(col.getX(i0) + col.getX(i1) + col.getX(i2)) / 3 * mc[0], (col.getY(i0) + col.getY(i1) + col.getY(i2)) / 3 * mc[1], (col.getZ(i0) + col.getZ(i1) + col.getZ(i2)) / 3 * mc[2]] : mc;
          const tri = [A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z];
          if (filter && !filter(tri)) continue;
          let nm = m.name || (m.parent && m.parent.name) || m.__src || (m.parent && m.parent.__src) || '';
          const S = g.userData && g.userData.src; if (S) { let lo = 0, hi = S.length - 1; while (lo < hi) { const md = (lo + hi + 1) >> 1; if (S[md][0] <= i0) lo = md; else hi = md - 1; } nm = (nm ? nm + ' ' : '') + S[lo][1]; }
          out.push({ p: tri, c, m: mi, mat: mid, name: nm });
        }
      });
      return out;
    },
    /* paires de faces parallèles, à moins de `gap` m l'une de l'autre, qui se recouvrent sur plus de `area` m², de couleurs (ou matières) différentes */
    /* gapH : écart toléré entre deux faces horizontales (sol) ; under : faces tournées vers le bas posées au sol, jamais vues */
    pairs(T, gap, area, cell, occl, gapH, under) {
      const V = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
      const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      for (const t of T) {
        const a = V(t.p, 0), b = V(t.p, 1), c = V(t.p, 2), n = cross(sub(b, a), sub(c, a)), l = Math.hypot(n[0], n[1], n[2]);
        t.ar = l / 2; t.n = l > 0 ? [n[0] / l, n[1] / l, n[2] / l] : [0, 0, 0]; t.d = dot(t.n, a); t.g = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
        t.lo = [Math.min(a[0], b[0], c[0]), Math.min(a[1], b[1], c[1]), Math.min(a[2], b[2], c[2])]; t.hi = [Math.max(a[0], b[0], c[0]), Math.max(a[1], b[1], c[1]), Math.max(a[2], b[2], c[2])];
      }
      const grid = new Map(), key = (x, y, z) => x + ',' + y + ',' + z;
      T.forEach((t, i) => { if (t.ar < area * 0.5) return; const x0 = Math.floor(t.lo[0] / cell), x1 = Math.floor(t.hi[0] / cell), y0 = Math.floor(t.lo[1] / cell), y1 = Math.floor(t.hi[1] / cell), z0 = Math.floor(t.lo[2] / cell), z1 = Math.floor(t.hi[2] / cell);
        if ((x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1) > 400) return;
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const k = key(x, y, z); let L = grid.get(k); if (!L) grid.set(k, L = []); L.push(i); } });
      /* recouvrement : points du petit triangle (sommets rapprochés du centre, centre) dans l'autre, projetés dans son plan */
      const inTri = (p, t) => { const a = V(t.p, 0), b = V(t.p, 1), c = V(t.p, 2), n = t.n; const s1 = dot(cross(sub(b, a), sub(p, a)), n), s2 = dot(cross(sub(c, b), sub(p, b)), n), s3 = dot(cross(sub(a, c), sub(p, c)), n); return (s1 >= -1e-9 && s2 >= -1e-9 && s3 >= -1e-9) || (s1 <= 1e-9 && s2 <= 1e-9 && s3 <= 1e-9); };
      const samples = (t) => { const out = [t.g]; for (let k = 0; k < 3; k++) { const v = V(t.p, k); out.push([t.g[0] + (v[0] - t.g[0]) * 0.6, t.g[1] + (v[1] - t.g[1]) * 0.6, t.g[2] + (v[2] - t.g[2]) * 0.6]); } return out; };
      /* face cachée : un rayon parti de la face, dans le sens où elle regarde, bute sur une autre surface à moins de `occl` m
         (dos d'un écrou contre la jante, fond d'une rainure) : personne ne la voit, pas de combat de profondeur à l'écran */
      const og = new Map();
      if (occl) T.forEach((t, i) => { const x0 = Math.floor(t.lo[0] / cell), x1 = Math.floor(t.hi[0] / cell), y0 = Math.floor(t.lo[1] / cell), y1 = Math.floor(t.hi[1] / cell), z0 = Math.floor(t.lo[2] / cell), z1 = Math.floor(t.hi[2] / cell);
        if ((x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1) > 4000) return;
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const k = key(x, y, z); let L = og.get(k); if (!L) og.set(k, L = []); L.push(i); } });
      const rayHit = (o, d, maxD, skip) => {
        const cand = new Set();
        for (let s = 0; s <= maxD + 1e-9; s += cell * 0.5) { const q = [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s], L = og.get(key(Math.floor(q[0] / cell), Math.floor(q[1] / cell), Math.floor(q[2] / cell))); if (L) for (const i of L) cand.add(i); }
        for (const i of cand) {
          const t = T[i]; if (skip.has(i)) continue;
          const a = V(t.p, 0), e1 = sub(V(t.p, 1), a), e2 = sub(V(t.p, 2), a), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-12) continue;
          const f = 1 / det, sv = sub(o, a), u = f * dot(sv, h); if (u < 0 || u > 1) continue;
          const qv = cross(sv, e1), v = f * dot(d, qv); if (v < 0 || u + v > 1) continue;
          const tt = f * dot(e2, qv); if (tt > 0 && tt < maxD) return true;
        }
        return false;
      };
      const hidden = (s, o, iS, iO) => { if (!occl) return false; const skip = new Set([iS, iO]); let h = 0, n = 0;
        for (const p of samples(s).slice(0, 2)) { n++; const st = [p[0] + s.n[0] * (gap + 0.0008), p[1] + s.n[1] * (gap + 0.0008), p[2] + s.n[2] * (gap + 0.0008)]; if (rayHit(st, s.n, occl, skip)) h++; }
        return h === n; };
      const seen = new Set(), hits = [];
      for (const L of grid.values()) {
        if (L.length < 2) continue;
        for (let u = 0; u < L.length; u++) for (let v = u + 1; v < L.length; v++) {
          const i = L[u], j = L[v], pk = i < j ? i + ':' + j : j + ':' + i; if (seen.has(pk)) continue; seen.add(pk);
          const a = T[i], b = T[j];
          const cd = Math.abs(a.c[0] - b.c[0]) + Math.abs(a.c[1] - b.c[1]) + Math.abs(a.c[2] - b.c[2]);
          if (cd < 0.06 && a.mat === b.mat) continue;          // même couleur, même matière : invisible
          const nd = dot(a.n, b.n); if (Math.abs(nd) < 0.996) continue;
          if (a.n[1] < -0.9 && a.g[1] < 0.3 && occl) continue;          // dessous de la voiture : jamais vu pendant la course
          if (under && a.n[1] < -0.9 && a.g[1] < under) continue;          // décor : dessous d'un objet posé au sol
          if (nd < 0) continue;          // faces dos à dos (deux côtés d'une plaque fine) : une seule est visible
          const [s, o] = a.ar < b.ar ? [a, b] : [b, a]; let inside = 0, dist = 0;
          for (const p of samples(s)) { const e = dot(o.n, p) - o.d, q = [p[0] - o.n[0] * e, p[1] - o.n[1] * e, p[2] - o.n[2] * e]; if (inTri(q, o)) { inside++; dist = Math.max(dist, Math.abs(e)); } }          // écart mesuré là où les faces se recouvrent (pas à l'origine : faux pour deux faces un peu inclinées)
          if (inside < 2 || dist > (gapH != null && Math.abs(o.n[1]) > 0.9 ? gapH : gap) || s.ar * inside / 4 < area) continue;
          if (hidden(s, o, s === a ? i : j, s === a ? j : i)) continue;
          hits.push({ at: s.g.map((x) => +x.toFixed(2)), gap: +dist.toFixed(4), ar: +(s.ar).toFixed(4), ca: a.c.map((x) => +x.toFixed(2)), cb: b.c.map((x) => +x.toFixed(2)), na: a.name, nb: b.name, nv: a.n.map((x) => +x.toFixed(2)) });
        }
      }
      return hits;
    }
  };
};

/* regroupe les paires proches (même endroit à 10 cm près) pour un rapport lisible */
function group(hits, r) {
  const G = [];
  for (const h of hits) { const g = G.find((x) => Math.hypot(x.at[0] - h.at[0], x.at[1] - h.at[1], x.at[2] - h.at[2]) < r && x.na === h.na && x.nb === h.nb); if (g) { g.n++; g.ar += h.ar; } else G.push(Object.assign({ n: 1 }, h)); }
  return G.sort((a, b) => b.ar - a.ar);
}

async function partA(br) {
  say('A. Voitures (' + GFX_NAMES_H[QA] + (QA === 7 ? ', détails compris)' : ')'));
  const { page, errs } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: QA, qv: 4 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, timeout: 90000 });
  await page.evaluate(PAGE_LIB, SRC);
  const kinds = await page.evaluate(() => DISCIPLINES.flatMap((d) => (d.body === 'f1' ? Epoques.list('gp').map((e) => [d.id, d.body, d.tracks[0], e.id]) : [[d.id, d.body || 'stock', d.tracks[0], '']].concat((ERA_BODIES[d.body || 'stock'] || []).map((e, i) => [d.id, d.body || 'stock', d.tracks[0], (d.body || 'stock') + (MODELES[d.body || 'stock'].length + i)])))));          // Grand Prix : une carrosserie par époque ; « stock3 » : une voiture d'époque (05xa)
  const want = KINDS ? KINDS.split(',') : null, done = new Set();
  for (const [disc, body, track, era] of kinds) {
    if (done.has(body + era) || (want && !want.includes(body) && !want.includes(disc) && !want.includes(era))) continue; done.add(body + era);
    const r = await page.evaluate(([disc, track, era, mdl]) => {
      const G = NASDES.Game; const old = /^(stock|hyper|rx)(\d)$/.exec(era), rk = old ? ERA_BODIES[old[1]][old[2] - 3] : null;
      if (rk) { Epoques.set(old[1], rk.id); (G.root.meta.mdl = G.root.meta.mdl || {})[old[1]] = ERA_BODIES[old[1]].filter((e) => e.id === rk.id).indexOf(rk); } else if (era) Epoques.set('gp', era); else for (const k of ['stock', 'hyper', 'rx']) Epoques.set(k, '');
      { const q = Save.quick || (Save.quick = {}); q.last = Object.assign({}, q.last, { era: rk ? rk.id : era || '' }); }          // startRace relit l'époque dans la dernière course rapide : sans cela, toutes les époques rendraient la voiture d'aujourd'hui
      if (mdl) (G.root.meta.mdl = G.root.meta.mdl || {})[DISC[disc].body || 'stock'] = mdl;
      G.raceDiscId = disc; G.trackOverride = track; G.startRace(3);
      const p = G.player; for (let i = 0; i < 6; i++) { G.update(1 / 60); G.render(); }
      p.pivot.updateWorldMatrix(true, true);
      const inv = new THREE.Matrix4().copy(p.pivot.matrixWorld).invert(), meshes = [];
      p.pivot.traverse((o) => { if (o.isMesh && o.visible) meshes.push(o); });
      const T = __ov.tris(meshes, inv);
      return { kind: p.kind + (p.mdl || ''), n: T.length, det: !!p.pivot.getObjectByName('carDetail'), hits: __ov.pairs(T, 0.002, 0.0004, 0.12, 0.04) };
    }, [disc, track, era, MDL]);
    const G = group(r.hits, 0.12);
    const bad = G.filter((g) => g.ar >= 0.002 || g.n >= 3);
    say('  ' + (bad.length ? 'ÉCHEC ' : 'OK    ') + (/^gp/.test(era) ? era : r.kind).padEnd(8) + ' ' + r.n + ' triangles' + (r.det ? ', détails' : '') + ' · ' + (G.length ? G.length + ' endroit(s)' : 'aucun chevauchement'));
    if (bad.length) nFail++;
    for (const g of (DETAIL ? G : bad).slice(0, DETAIL ? 30 : 8)) say('      ' + JSON.stringify(g));
  }
  if (errs.length) { nFail++; say('  erreurs : ' + errs.slice(0, 3).join(' | ')); }
  await page.context().close();
}

async function partB(br) {
  say('B. Circuits (sol et murs près de la piste : faces à moins de 8 mm, 1,5 mm au sol)');
  const { page, errs } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 4, qv: 3 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, timeout: 90000 });
  await page.evaluate(PAGE_LIB, SRC);
  const list = await page.evaluate(() => { const out = []; for (const d of DISCIPLINES) for (const t of d.tracks) if (!out.some((x) => x[1] === t)) out.push([d.id, t]); return out; });
  const want = TRACKS ? TRACKS.split(',') : null;
  for (const [disc, track] of list) {
    if (want && !want.includes(track)) continue;
    const r = await page.evaluate(([disc, track]) => {
      const G = NASDES.Game; G.raceDiscId = disc; G.trackOverride = track; G.startRace(3); G.update(1 / 60); G.render();
      const pts = [], f = {};
      /* 16 zones de 70 m réparties le long de la piste (stands compris : la grille est au début) */
      for (let k = 0; k < 16; k++) { Track.frame((k / 16) * Track.total, f); pts.push([f.x, f.z]); }
      const near = (x, z) => pts.some((p) => Math.abs(p[0] - x) < 35 && Math.abs(p[1] - z) < 35);
      const meshes = []; G.scene.traverse((o) => { if (o.isMesh && o.visible && !o.isInstancedMesh && !(o.userData && o.userData.car)) meshes.push(o); });
      const carMeshes = new Set(); for (const c of G.cars) c.pivot && c.pivot.traverse((o) => carMeshes.add(o));
      const ms = meshes.filter((m) => !carMeshes.has(m) && m !== G.sky);
      const T = __ov.tris(ms, new THREE.Matrix4(), (t) => near((t[0] + t[3] + t[6]) / 3, (t[2] + t[5] + t[8]) / 3));
      /* un mur vu de face : 8 mm restent séparés jusqu'à 290 m (caméra de poursuite). Le sol est vu en biais : l'écart le long du
         regard vaut l'écart réel × distance / hauteur de l'œil ; 1,5 mm suffisent encore à 300 m vus de l'hélicoptère (30 m) */
      return { n: T.length, pts: pts.length, hits: __ov.pairs(T, 0.008, 0.02, 1.5, 0, 0.0015, 0.1) };
    }, [disc, track]);
    const G = group(r.hits, 3);
    const bad = G.filter((g) => g.ar >= 0.2 || g.n >= 3);
    if (JSON_OUT) for (const g of G) ALL.push(Object.assign({ track }, g));
    say('  ' + (bad.length ? 'ÉCHEC ' : 'OK    ') + track.padEnd(10) + ' ' + r.n + ' faces · ' + (G.length ? G.length + ' endroit(s)' : 'aucun chevauchement'));
    if (bad.length) nFail++;
    for (const g of (DETAIL ? G : bad).slice(0, DETAIL ? 20 : 5)) say('      ' + JSON.stringify(g));
  }
  if (errs.length) { nFail++; say('  erreurs : ' + errs.slice(0, 3).join(' | ')); }
  await page.context().close();
}

/* C. Sur la piste, sur toute sa longueur (tous les 1,5 m, 7 points en travers) : (1) rien du décor ne se dresse sur l'asphalte
   entre 9 cm et 4 m (herbe d'une autre portion, sapin, pylône, terrain d'une épingle en pente…) ; (2) la couche de gomme
   (15zn-matieres.js, 4 cm au-dessus de la route) n'est jamais sous une autre surface de la route (elle disparaissait par triangles) */
async function partC(br) {
  say('C. Piste (rien sur l\'asphalte, gomme jamais cachée)');
  const { page, errs } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 4, qv: 3 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, timeout: 90000 });
  await page.evaluate(PAGE_LIB, SRC);
  const list = await page.evaluate(() => { const out = []; for (const d of DISCIPLINES) for (const t of d.tracks) if (!out.some((x) => x[1] === t)) out.push([d.id, t]); return out; });
  const want = TRACKS ? TRACKS.split(',') : null;
  for (const [disc, track] of list) {
    if (want && !want.includes(track)) continue;
    const r = await page.evaluate(([disc, track]) => {
      const G = NASDES.Game; G.raceDiscId = disc; G.trackOverride = track; G.startRace(3); G.update(1 / 60);
      const carM = new Set(); for (const c of G.cars) c.pivot && c.pivot.traverse((o) => carM.add(o));
      const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
      const CELL = 3, grid = new Map(), ov = new Map(), V = new THREE.Vector3(), vert = [];
      const addT = (map, t) => { const x0 = Math.floor(Math.min(t[0], t[3], t[6]) / CELL), x1 = Math.floor(Math.max(t[0], t[3], t[6]) / CELL), z0 = Math.floor(Math.min(t[2], t[5], t[8]) / CELL), z1 = Math.floor(Math.max(t[2], t[5], t[8]) / CELL);
        if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) return; for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = a * 65536 + b; let L = map.get(k); if (!L) map.set(k, (L = [])); L.push(t); } };
      G.scene.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || carM.has(o) || o === G.sky || !o.geometry || !o.geometry.attributes.position) return;
        const isOv = o.name === 'trackState'; if (!isOv && ((o.material && o.material.transparent) || !shown(o))) return; o.updateMatrixWorld();
        const g = o.geometry, P = g.attributes.position, idx = g.index, n = idx ? idx.count : P.count, S = g.userData && g.userData.src;
        if (!isOv) { if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius > 2500) return; }
        for (let t = 0; t + 2 < n; t += 3) {
          const ii = [idx ? idx.getX(t) : t, idx ? idx.getX(t + 1) : t + 1, idx ? idx.getX(t + 2) : t + 2], T = [];
          for (const i of ii) { V.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); T.push(V.x, V.y, V.z); }
          if (!isOv) { let nm = o.name || o.__src || (o.parent && o.parent.__src) || ''; if (S) { let lo = 0, hi = S.length - 1; while (lo < hi) { const md = (lo + hi + 1) >> 1; if (S[md][0] <= ii[0]) lo = md; else hi = md - 1; } nm = S[lo][1]; } T.nm = nm; }
          const ux = T[3] - T[0], uy = T[4] - T[1], uz = T[5] - T[2], vx = T[6] - T[0], vy = T[7] - T[1], vz = T[8] - T[2], cy = uz * vx - ux * vz, nl = Math.hypot(uy * vz - uz * vy, cy, ux * vy - uy * vx);
          if (!isOv && nl > 1e-9 && Math.abs(cy) / nl < 0.6) { vert.push(T); continue; }          // face presque verticale (pylône, tronc, mur) : vérifiée à part, point par point
          if (Math.abs(cy) < 1e-6) continue;
          addT(isOv ? ov : grid, T);
        }
      });
      const yAt = (T, x, z) => { const ux = T[3] - T[0], uz = T[5] - T[2], vx = T[6] - T[0], vz = T[8] - T[2], d = ux * vz - uz * vx, u = ((x - T[0]) * vz - vx * (z - T[2])) / d, v = (ux * (z - T[2]) - (x - T[0]) * uz) / d;
        return u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6 ? null : T[1] + (T[4] - T[1]) * u + (T[7] - T[1]) * v; };
      const f = {}, over = new Map(), hid = new Map(); let pts = 0;
      const note = (m, nm, d, s, lat) => { const e = m.get(nm) || { n: 0, max: 0, at: null }; e.n++; if (d > e.max) { e.max = +d.toFixed(3); e.at = [+s.toFixed(0), +lat.toFixed(1)]; } m.set(nm, e); };
      for (let s = 3; s < Track.total - 3; s += 1.5) {
        Track.frame(s, f); if (Track.bridgeZone && Track.bridgeZone(f.x, f.z, 8)) continue;          // sous le pont, le tablier est au-dessus de la route du bas
        const ry0 = Track.elevAt ? Track.elevAt(s) : 0;
        for (let k = 0; k < 7; k++) {
          const lat = -Track.HW + 1 + k * (2 * Track.HW - 2) / 6; if (Track.inPit && Track.inPit(s, lat)) continue;
          const x = f.x + f.lx * lat, z = f.z + f.lz * lat, key = Math.floor(x / CELL) * 65536 + Math.floor(z / CELL), ry = ry0 + Track.heightAt(f.bank || 0, lat); pts++;
          let oy = null; for (const T of ov.get(key) || []) { const y = yAt(T, x, z); if (y != null) { oy = y; break; } }
          let top = -1e9, tn = '';
          for (const T of grid.get(key) || []) { const y = yAt(T, x, z); if (y == null) continue; const dy = y - ry; if (dy > 0.09 && dy < 4) note(over, T.nm, dy, s, lat); else if (oy != null && y < oy + 0.3 && y > top) { top = y; tn = T.nm; } }
          if (oy != null && top - oy > 0.002) note(hid, tn, top - oy, s, lat);
        }
      }
      const pj = { s: 0, lat: 0, bank: 0 };
      for (const T of vert) {
        const ux = T[3] - T[0], uy = T[4] - T[1], uz = T[5] - T[2], vx = T[6] - T[0], vy = T[7] - T[1], vz = T[8] - T[2], ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2, k = ar > 20 ? 5 : ar > 2 ? 3 : 1;
        for (let a = 0; a <= k; a++) for (let b = 0; a + b <= k; b++) { const u = (a + 0.33) / (k + 1), v = (b + 0.33) / (k + 1); if (u + v > 1) continue;
          const x = T[0] + ux * u + vx * v, y = T[1] + uy * u + vy * v, z = T[2] + uz * u + vz * v;
          if (Track.bridgeZone && Track.bridgeZone(x, z, 4)) continue; Track.project(x, z, pj); if (Math.abs(pj.lat) > Track.HW - 0.4 || (Track.inPit && Track.inPit(pj.s, pj.lat))) continue;
          Track.frame(pj.s, f); const dy = y - (Track.elevAt ? Track.elevAt(pj.s) : 0) - Track.heightAt(f.bank || 0, pj.lat); if (dy > 0.09 && dy < 4) note(over, T.nm, dy, pj.s, pj.lat); }
      }
      return { pts, over: [...over.entries()], hid: [...hid.entries()] };
    }, [disc, track]);
    const bad = r.over.length + r.hid.length;
    say('  ' + (bad ? 'ÉCHEC ' : 'OK    ') + track.padEnd(10) + ' ' + r.pts + ' points' + (bad ? '' : ' · rien sur la piste, gomme visible partout'));
    if (bad) nFail++;
    for (const [nm, e] of r.over.slice(0, 5)) say('      sur l\'asphalte : ' + (nm || '?') + ' ' + JSON.stringify(e));
    for (const [nm, e] of r.hid.slice(0, 5)) say('      gomme cachée par : ' + (nm || '?') + ' ' + JSON.stringify(e));
  }
  if (errs.length) { nFail++; say('  erreurs : ' + errs.slice(0, 3).join(' | ')); }
  await page.context().close();
}

(async () => {
  const br = await L.browser();
  if (!SKIP.includes('A')) await partA(br);
  if (!SKIP.includes('B')) await partB(br);
  if (!SKIP.includes('C')) await partC(br);
  if (JSON_OUT) require('fs').writeFileSync(JSON_OUT, JSON.stringify(ALL));          // --json=fichier : tous les endroits trouvés sur les circuits
  say(nFail ? nFail + ' ÉCHEC(S)' : 'TOUT PASSE');
  await br.close(); L.close(); process.exit(nFail ? 1 : 0);
})();
