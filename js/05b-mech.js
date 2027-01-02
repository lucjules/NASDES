'use strict';
/* =====================================================================
   5d. MÉCANIQUE : boîte de vitesses, pannes (crevaison, surchauffe, casse moteur), pièces qui se détachent, tonneaux
   ===================================================================== */

/* ---------- boîte de vitesses. Automatique pour tous ; le joueur peut passer en manuel ----------
   En automatique la poussée reste celle du modèle de base (équilibre inchangé) : les rapports servent au son et à l'affichage.
   En manuel : rupteur au-delà du régime maxi, moteur qui « s'étouffe » sous-régime, coupure au passage.
   audit 8 (lot H) : chaque catégorie a le nombre de rapports de la vraie (avant : 4 pour toutes, du kart au Grand Prix à huit
   rapports). Le kart est un kart à boîte (six rapports, départ arrêté), comme sa fiche REAL (05m-reel.js). Vitesse en haut de chaque rapport, en fraction de la vitesse max ; la coupure par passage est réglée pour que la montée
   complète coûte à peu près la même chose qu'avant (0,45 s) : aucune catégorie n'est avantagée en manuel. */
const GEARS = (() => {
  const S = { 1: [1.02], 2: [0.62, 1.02], 3: [0.46, 0.74, 1.02], 4: [0.40, 0.60, 0.80, 1.02], 5: [0.34, 0.52, 0.69, 0.86, 1.02], 6: [0.30, 0.45, 0.60, 0.74, 0.88, 1.02], 7: [0.27, 0.40, 0.53, 0.66, 0.78, 0.90, 1.02], 8: [0.25, 0.36, 0.47, 0.58, 0.69, 0.80, 0.91, 1.02] };
  const N = { stock: 5, truck: 4, late: 4, mod: 3, vintage: 4, sprint: 1, midget: 1, smod: 2, legends: 5, gt: 6, hyper: 7, proto: 7, indy: 6, f1: 8, fr: 6, fs: 6, kart: 6, fe: 1, rx: 6, drift: 4, derby: 3, mower: 1, monster: 2, tour: 6, heavy: 5 }, o = {};          // poids lourds : seize rapports en vrai, mais cinq seulement servent en course (les longs)
  for (const k in N) o[k] = S[N[k]]; o.std = S[4]; o.by = S; return o;          // by : par nombre de rapports (époques, 05y-epoques.js)
})();
const Gearbox = {
  list(car) { return GEARS.by[Epoques.gears(car.kind)] || GEARS[car.kind] || GEARS.std; },
  n(car) { return this.list(car).length; },
  cut(car) { return clamp(0.45 / Math.max(1, this.n(car) - 1), 0.06, 0.15); },
  top(car, i) { const S = car.S, k = S ? 1 + 0.008 * S.gear * (car.fx || SETUP_FX).gear * Phys.setupK : 1; return car.P.vMax * this.list(car)[i] * k; },
  /* met à jour car.gear (1 à n) et car.rpm (0..1,05) ; renvoie le facteur de poussée (1 = normal) */
  step(car, vf, h) {
    if (car.gear == null) { car.gear = 1; car.rpm = 0; car.shiftT = 0; }
    const manual = car.manual, v = Math.max(0, vf), n = this.n(car); if (car.gear > n) car.gear = n;
    if (!manual) {                                                   // automatique : on monte à 97 % du régime ; on descend d'autant plus tôt que les rapports sont serrés
      let g = car.gear; const dn = 0.62 + 0.04 * Math.max(0, n - 4);
      while (g < n && v > this.top(car, g - 1) * 0.97) g++;
      while (g > 1 && v < this.top(car, g - 2) * dn) g--;
      if (g !== car.gear) { car.gear = g; car.shiftT = 0.09; }
    }
    car.shiftT = Math.max(0, car.shiftT - h);
    const top = this.top(car, car.gear - 1), lo = car.gear > 1 ? this.top(car, car.gear - 2) * 0.45 : 0;
    car.rpm = clamp(0.18 + 0.82 * v / top, 0, 1.05);
    if (!manual) return 1;
    if (car.shiftT > 0) return 0;                                    // embrayage
    if (v >= top) return 0;                                          // rupteur
    if (v < lo) return 0.55 + 0.45 * v / Math.max(lo, 1);            // sous-régime : le moteur peine
    return 1;
  },
  shift(car, d) {
    if (car.gear == null) car.gear = 1;
    const g = clamp(car.gear + d, 1, this.n(car)); if (g === car.gear) return false;
    car.gear = g; car.shiftT = this.cut(car); return true;
  }
};

/* ---------- pièces détachées (docs/FICHE-VOITURES.md) : la vraie forme de la pièce se décroche, vole, rebondit, glisse, se couche, et attend
   les commissaires (15z-incidents.js). 1 à 4 : aileron, lame avant, rétroviseurs, marqués dans la carrosserie. 5 à 12 : panneaux de tôle, pris
   sur la caisse de n'importe quelle voiture fermée, sans rien déclarer (Panneaux) ---------- */
const PART = { wing: 1, splitter: 2, mirrorL: 3, mirrorR: 4, hood: 5, bumpF: 6, bumpR: 7, wingL: 8, wingR: 9, trunk: 10, doorL: 11, doorR: 12 };
/* taille pour les chocs et pour la pose au sol (jamais mesurée sur le dessin : la course ne dépend pas du niveau d'image) */
const PART_SIZE = { 1: [1.8, 0.1, 0.42], 2: [1.9, 0.07, 0.32], 3: [0.24, 0.14, 0.12], 4: [0.24, 0.14, 0.12], 5: [1.2, 0.08, 1], 6: [1.7, 0.3, 0.25], 7: [1.7, 0.3, 0.25], 8: [0.08, 0.4, 0.9], 9: [0.08, 0.4, 0.9], 10: [1.2, 0.08, 0.6], 11: [0.08, 0.5, 1], 12: [0.08, 0.5, 1] };
/* panneaux d'une voiture fermée : où ils sont, d'après ses roues et ses bouts */
const Panneaux = (() => {
  const OPEN = new Set(['kart', 'f1', 'fr', 'fs', 'fe', 'indy', 'sprint', 'midget', 'mower', 'proto', 'mod', 'smod', 'heavy']);
  const ok = (car) => !OPEN.has(car.kind);
  /* panneau auquel appartient chaque sommet (0 : aucun), une fois par carrosserie ; R : forme au repos, 3 sommets par triangle */
  function tag(car) {
    const g = car.geo, R = car.restPos, n = R.length / 3, u = g.userData; if (u.panel && u.panel.length === n) return u.panel;
    const o = (u.panel = new Uint8Array(n)), part = u.part, W = car.wheels || []; if (!ok(car) || W.length < 4) return o; const kp = u.kp, kn = kp ? kp.length : 0;          // kp : pièces du kit (15q1-kits.js), rangées avec leur panneau
    let zf = -9, zr = 9, r = 0.33, z0 = 9, z1 = -9, hw = 0, yT = 0; for (const w of W) { zf = Math.max(zf, w.z); zr = Math.min(zr, w.z); r = w.r || w.tr || w.y || r; }
    for (let i = 0; i < n; i++) { if (part && part[i]) continue; const x = Math.abs(R[i * 3]), y = R[i * 3 + 1], z = R[i * 3 + 2]; if (y > 0.25 && x < 0.5) { if (z > z1) z1 = z; if (z < z0) z0 = z; } if (y > 0.4 && y < 1 && x > hw) hw = x; if (y > yT) yT = y; }
    for (let i = 0; i < n; i += 3) {
      if (kp && i < kn && kp[i]) { o[i] = o[i + 1] = o[i + 2] = kp[i]; continue; } if (part && (part[i] || part[i + 1])) continue; const a = i * 3, x = (R[a] + R[a + 3] + R[a + 6]) / 3, y = (R[a + 1] + R[a + 4] + R[a + 7]) / 3, z = (R[a + 2] + R[a + 5] + R[a + 8]) / 3, ax = Math.abs(x);
      const ux = R[a + 3] - R[a], uy = R[a + 4] - R[a + 1], uz = R[a + 5] - R[a + 2], vx = R[a + 6] - R[a], vy = R[a + 7] - R[a + 1], vz = R[a + 8] - R[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx = Math.abs(nx) / l; ny = Math.abs(ny) / l;
      if (W.some((w) => (z - w.z) ** 2 + (y - (w.y || r)) ** 2 < (r + 0.03) ** 2 && ax > 0.45 * hw)) continue;          // pas un bout de roue
      let id = 0;
      if (z > z1 - 0.24 && y < r * 2.05 && y > 0.12) id = PART.bumpF; else if (z < z0 + 0.24 && y < r * 2.15 && y > 0.12) id = PART.bumpR;
      else if (ny > 0.55 && ax < 0.74 * hw && y > r * 1.9) { if (z > zf - 0.4 && z < z1 - 0.12) id = PART.hood; else if (z < zr - 0.25 && z > z0 + 0.03 && y < 0.8 * yT) id = PART.trunk; }
      else if (nx > 0.5 && ax > 0.8 * hw && y > r * 1.1 && y < 0.78 * yT) { if (z > zf - 0.5 && z < z1 - 0.24) id = x > 0 ? PART.wingL : PART.wingR; else if (z > -0.72 && z < zf - 0.52) id = x > 0 ? PART.doorL : PART.doorR; }
      if (id) o[i] = o[i + 1] = o[i + 2] = id;
    }
    /* un carreau fait deux triangles qui se suivent (même premier sommet, une diagonale commune) : ils vont ensemble, le bord du panneau est droit */
    const eq = (a, b) => Math.abs(R[a * 3] - R[b * 3]) + Math.abs(R[a * 3 + 1] - R[b * 3 + 1]) + Math.abs(R[a * 3 + 2] - R[b * 3 + 2]) < 1e-5;
    for (let i = 0; i + 5 < n; i += 3) if (eq(i, i + 3) && (eq(i + 1, i + 4) || eq(i + 1, i + 5) || eq(i + 2, i + 4) || eq(i + 2, i + 5))) { const id = o[i] || o[i + 3]; if (o[i] !== o[i + 3] && !(part && (part[i] || part[i + 3]))) o[i] = o[i + 1] = o[i + 2] = o[i + 3] = o[i + 4] = o[i + 5] = id; i += 3; }
    return o;
  }
  /* sous la tôle arrachée : le creux noir, 5 cm plus loin, avec la bosse que la tôle avait déjà. Sans toucher aux glaces ni aux roues */
  function strip(car, id) {
    const p = tag(car), g = car.geo, a = g.attributes.position.array, c = g.attributes.color.array, N = g.attributes.normal && g.attributes.normal.array; let n = 0;
    for (let i = 0; i < p.length; i++) if (p[i] === id) { const o = i * 3, s = 0.045; if (N) { a[o] -= N[o] * s; a[o + 1] -= N[o + 1] * s; a[o + 2] -= N[o + 2] * s; } const t = 0.03 + 0.025 * hash2(i / 3 | 0, id); c[o] = c[o + 1] = c[o + 2] = t; n++; }
    if (n) g.attributes.color.needsUpdate = true; return n;
  }
  return { ok, tag, strip };
})();
const Parts = (() => {
  const N = 36, root = new THREE.Group(), MAT = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide });
  const fp = {}, L = [], MS = [], shapes = new Map();          // shapes : forme de chaque pièce tombée depuis le départ (le flashback en a besoin)
  for (let i = 0; i < N; i++) { L.push({ on: false }); const m = new THREE.Mesh(undefined, MAT); m.visible = false; m.rotation.order = 'YXZ'; m.castShadow = true; MS.push(m); root.add(m); }
  let k = 0, serial = 0;
  /* copie les triangles de la pièce id, tels qu'ils sont à cet instant (bosses, suie, couleurs), centrés sur eux-mêmes */
  function shape(car, id) {
    const g = car.geo, tag = id > 4 ? Panneaux.tag(car) : g.userData.part, A = g.attributes.position.array, C = g.attributes.color.array, P = [], K = []; if (!tag) return null;
    const mi = [9, 9, 9], ma = [-9, -9, -9]; for (let i = 0; i < tag.length; i++) if (tag[i] === id) for (let q = 0; q < 3; q++) { const v = A[i * 3 + q]; P.push(v); K.push(C[i * 3 + q]); if (v < mi[q]) mi[q] = v; if (v > ma[q]) ma[q] = v; }
    if (!P.length) return null; const c = mi.map((v, q) => (v + ma[q]) / 2); for (let i = 0; i < P.length; i++) P[i] -= c[i % 3];
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); o.computeVertexNormals(); return { g: o, c };
  }
  /* la pièce part de sa place sur la voiture, avec la vitesse de la voiture, et s'en écarte. F : sa forme (null : trop loin pour être dessinée) */
  function spawn(car, id, F) {
    const p = L[k], i = k, r = () => Game.srand(); k = (k + 1) % N;
    const sz = PART_SIZE[id], sn = Math.sin(car.th), cs = Math.cos(car.th), hl = car.hl || 2.3, hw = car.hw || 0.95, side = id === PART.mirrorL || id === PART.wingL || id === PART.doorL ? 1 : id === PART.mirrorR || id === PART.wingR || id === PART.doorR ? -1 : 0;
    const lz = id === PART.wing || id === PART.trunk ? -hl + 0.25 : id === PART.bumpR ? -hl - 0.1 : id === PART.splitter || id === PART.bumpF ? hl + 0.1 : id === PART.hood || id === PART.wingL || id === PART.wingR ? hl * 0.6 : 0.3, lx = side * (hw + 0.1), up = id === PART.hood || id === PART.trunk || id === PART.wing;
    const key = F ? 'f' + ++serial : ''; if (F) shapes.set(key, F.g); const kv = up ? 0.72 : 0.84;
    Object.assign(p, { on: true, zone: null, id, soft: id > 4, f: key, x: car.x + sn * lz + cs * lx, y: car.y + (up ? 1 : 0.55), z: car.z + cs * lz - sn * lx,
      vx: car.vx * kv + cs * side * (2 + 3 * r()) + (r() - 0.5) * 3, vy: (up ? 3.2 : 1.2) + r() * 2.6, vz: car.vz * kv - sn * side * (2 + 3 * r()) + (r() - 0.5) * 3,
      r: car.th, w: (r() - 0.5) * 7, rx: 0, wx: (up ? -1 : r() < 0.5 ? -1 : 1) * (3 + r() * 7), rz: 0, wz: (r() - 0.5) * 9, sx: sz[0], sy: sz[1], sz: sz[2], age: 0, rest: false, hits: 0 });
    draw(i);
  }
  const flat = (p) => (p.sx < 0.1 ? [0, Math.PI / 2] : [0, 0]);          // panneau de côté : couché sur son flanc
  function draw(i) {
    const p = L[i], m = MS[i]; const g = p.on && p.f ? shapes.get(p.f) : null; if (!g) { m.visible = false; return; }
    if (m.geometry !== g) m.geometry = g; m.visible = true; m.position.set(p.x, p.y, p.z); m.rotation.set(p.rx, p.r, p.rz); m.updateMatrix();
  }
  /* physique simple + contact avec les voitures (un morceau percuté repart, la voiture peut crever ou boucher sa calandre) */
  function update(dt, cars, yellow) {
    for (let i = 0; i < N; i++) {
      const p = L[i]; if (!p.on) continue;
      p.age += dt;
      if (p.age > 120 || (yellow && p.age > 18 && !(p.zone && p.zone !== -1))) { p.on = false; MS[i].visible = false; continue; }       // hors piste, sous neutralisation : enlevée ; sur la piste, elle attend les commissaires (audit 7 : elle disparaissait sous leurs yeux)
      const was = p.rest;
      if (!p.rest) {
        p.vy -= 9.81 * 1.5 * dt; const air = Math.exp(-0.35 * dt); p.vx *= air; p.vz *= air; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; p.rx += p.wx * dt; p.rz += p.wz * dt;
        Track.project(p.x, p.z, fp, null, p.y); const tilt = Math.abs(Math.sin(p.rx)) * p.sz + Math.abs(Math.sin(p.rz)) * p.sx, gy = Track.heightAt(fp.bank, fp.lat) + Track.elevAt(fp.s) + Math.min(0.55, (Math.min(p.sx, p.sy) + 0.5 * tilt) / 2) + 0.02;
        const wl = Barriers.outer(fp.s); if (fp.lat < wl) { const d = wl - fp.lat; p.x += fp.lx * d; p.z += fp.lz * d; p.vx *= -0.3; p.vz *= -0.3; }
        if (p.y < gy) {
          const v = Math.hypot(p.vx, p.vz); p.y = gy;
          if (p.vy < -1.6) { p.vy *= -0.34; p.vx *= 0.86; p.vz *= 0.86; p.wx *= -0.55; p.wz *= 0.6; p.w = p.w * 0.7 + (Game.srand() - 0.5) * 3; if (v > 9 && p.y < 50) FX.sparks(p.x, p.y, p.z, p.vx * 0.5, p.vz * 0.5, 3); }          // elle rebondit, en tournant autrement
          else {          // elle glisse : le bitume la freine, elle se couche à plat
            p.vy = 0; const q = Math.max(0, v - 7.5 * dt) / Math.max(v, 1e-6); p.vx *= q; p.vz *= q; p.w *= Math.exp(-1.6 * dt);
            const F = flat(p), e = 1 - Math.exp(-9 * dt), near = (a, b) => b + Math.round((a - b) / Math.PI) * Math.PI; p.wx = p.wz = 0; p.rx += (near(p.rx, F[0]) - p.rx) * e; p.rz += (near(p.rz, F[1]) - p.rz) * e;
            if (v < 0.5) { p.rest = true; p.rx = near(p.rx, F[0]); p.rz = near(p.rz, F[1]); p.y = Track.heightAt(fp.bank, fp.lat) + Track.elevAt(fp.s) + Math.min(p.sx, p.sy) / 2 + 0.02; }
          }
        }
      }
      for (const c of cars) {
        if (c.gone || c.flip) continue;
        const dx = c.x - p.x, dz = c.z - p.z; if (dx * dx + dz * dz > 2.2 * 2.2 || p.age < 0.6 || (Track.etages && Math.abs(Track.elevAt(c.pj.s) - p.y) > 2)) continue;          // deux étages : pas les karts qui roulent au-dessus ; à peine tombée, elle ne se cogne pas à sa propre voiture
        const v = Math.hypot(c.vx, c.vz); if (v < 8 || p.hits > 3) continue;
        p.hits++; p.rest = false; p.vx = c.vx * 0.9 + (Game.srand() - 0.5) * 8; p.vz = c.vz * 0.9 + (Game.srand() - 0.5) * 8; p.vy = 3 + Game.srand() * 4; p.w = (Game.srand() - 0.5) * 12; p.wx = (Game.srand() - 0.5) * 16; p.wz = (Game.srand() - 0.5) * 12;
        if (!p.soft) Mech.runOver(c, p);          // de la tôle : ça cogne sous la voiture, sans crever
      }
      if (!was || !p.rest) draw(i);
    }
  }
  function clear() { k = 0; for (let i = 0; i < N; i++) { L[i].on = false; L[i].f = ''; MS[i].visible = false; } for (const g of shapes.values()) g.dispose(); shapes.clear(); }          // k = 0 : les pièces reprennent les mêmes cases à chaque course (même graine = même course)
  /* débris au repos (pour les commissaires, 15z-incidents.js) ; ramassage d'un débris */
  function list() { return L.filter((p) => p.on); }
  function remove(p) { const i = L.indexOf(p); if (i < 0) return; p.on = false; p.zone = null; MS[i].visible = false; }
  /* flashback (15zzl-flashback.js) : l'état des pièces est copié puis rendu tel quel ; on redessine ensuite chaque case */
  function fbSet(o) { k = o.k | 0; for (let i = 0; i < N; i++) draw(i); }
  return { spawn, shape, update, clear, list, remove, add: (scene) => scene.add(root), get count() { return L.filter((p) => p.on).length; }, fbState: () => ({ L, k }), fbSet, get meshes() { return MS; } };
})();

/* ---------- pannes et accidents spectaculaires ---------- */
const Mech = (() => {
  const rnd = () => Game.srand();          // pannes et accidents : hasard de la graine de course (plan 2027, lot 2)
  /* masque une pièce de la carrosserie (les sommets marqués avec cet identifiant sont repliés sur eux-mêmes) */
  function hidePart(car, id) {
    if (car.lost & (1 << id)) return false;
    if (id > 4) {          // panneau de tôle : toujours perdu, même si la voiture est trop loin pour que ça se voie (la course ne dépend pas de l'image)
      if (!Panneaux.ok(car)) return false; if (car._dlog) car._dlog.push({ hide: id }); car.lost |= 1 << id; if (car.geo && car.restPos && Panneaux.strip(car, id)) { car.geo.attributes.position.needsUpdate = true; overlayFollow(car); } return true;
    }
    const geo = car.geo, part = geo.userData.part; if (!part) return false;
    const a = geo.attributes.position.array; let n = 0;
    for (let i = 0; i < part.length; i++) if (part[i] === id) { a[i * 3] = 0; a[i * 3 + 1] = -0.5; a[i * 3 + 2] = 0; n++; }
    if (!n) return false;
    if (car._dlog) car._dlog.push({ hide: id });          // flashback (15zzl-flashback.js) : arrachée entre deux chocs, elle ne bouge plus avec les suivants
    car.lost |= 1 << id; geo.attributes.position.needsUpdate = true; if (car.logoMesh) overlayFollow(car); return true;
  }
  function detach(car, id) {
    if (Salles.on() || car.lost & (1 << id) || (id > 4 && !Panneaux.ok(car))) return false;
    const F = car.geo && car.restPos ? Parts.shape(car, id) : null; if (!hidePart(car, id)) { if (F) F.g.dispose(); return false; }
    Parts.spawn(car, id, F); return true;
  }
  /* tôle arrachée par un choc : plus le coup est fort, plus le coin était déjà abîmé, plus elle part. Le derby, c'est fait pour ça */
  const LOOSE = { derby: 1.9, monster: 1.5, stock: 1.15, tour: 1.15, late: 1.15, rx: 1.15 };
  function tear(car, amount, zone) {
    if (!Panneaux.ok(car)) return; const k = (LOOSE[car.kind] || 1) * (0.45 + 0.55 * Math.min(1, (car.dz[zone] || 0) / 30)), p = (a, b) => amount >= a && rnd() < Math.min(0.85, b * k * (0.6 + amount / 30));
    if (zone === 'f') { if (p(4, 0.5)) detach(car, PART.bumpF); if (p(9, 0.42)) detach(car, PART.hood); }
    else if (zone === 'r') { if (p(4, 0.5)) detach(car, PART.bumpR); if (p(9, 0.42)) detach(car, PART.trunk); }
    else { const l = zone === 'l'; if (p(5, 0.45)) detach(car, l ? PART.wingL : PART.wingR); if (car.kind === 'derby' && p(7, 0.4)) detach(car, l ? PART.doorL : PART.doorR); }
  }
  function reset(car) { car.flat = 0; car.heat = 88; car.grille = 0; car.lost = 0; car.flip = null; car.roof = false; car.blown = false; car.failMsg = ''; car.exposure = 0; }
  /* effets sur les performances (appelé par carPerf) */
  function perf(car, out, vr) {
    if (car.flat) { out.grip *= 0.58; out.vMax *= 0.82; out.brake *= 0.8; }
    if (car.lost & (1 << PART.wing)) out.grip *= 1 - 0.07 * vr * vr;
    if (car.lost & (1 << PART.splitter)) out.grip *= 1 - 0.035 * vr * vr;
    if (car.lost >> 5) { let n = 0; for (let b = car.lost >> 5; b; b &= b - 1) n++; out.vMax *= 1 - 0.006 * Math.min(5, n); }          // sans sa tôle, elle fend moins bien l'air
    if (car.heat > 118) out.vMax *= 1 - Math.min(0.14, 0.011 * (car.heat - 118));
    if (car.flip) { out.grip *= 0.18; out.accel = 0; }
    Pieces.perf(car, out, vr);
  }
  const sim = () => Phys.sim;
  let failOn = true;                     // pannes (crevaisons, casse moteur, surchauffe) : désactivables en course rapide
  function puncture(car, why) {
    if (!failOn || car.fun || car.flat || car.gone || car.out) return false;
    car.flat = 1; car.pull = clamp(car.pull + (rnd() < 0.5 ? -1 : 1) * 0.12, -0.25, 0.25); car.failMsg = why || 'flat';
    if (typeof Game !== 'undefined' && Game.onMech) Game.onMech(car, 'flat');
    return true;
  }
  function blowEngine(car) {
    if (!failOn || car.fun || car.blown || car.gone) return;
    car.blown = true; car.out = true; car.failMsg = 'engine';
    if (typeof Game !== 'undefined' && Game.onMech) Game.onMech(car, 'engine');
  }
  /* un choc : crevaison possible, pièces arrachées, tonneau sur les très gros chocs */
  function impact(car, ev, amount, zone) {
    if (car.gone || car.fun) return;          // modes fun : rien ne casse
    const vn = ev.vn, v = Math.hypot(car.vx, car.vz);
    if (vn > (sim() ? 11 : 15) && (zone === 'l' || zone === 'rt') && rnd() < (sim() ? 0.25 : 0.12)) puncture(car, 'hit');
    if (amount >= 11 && zone === 'r' && rnd() < 0.6) detach(car, PART.wing);
    if (amount >= 11 && zone === 'f' && rnd() < 0.55) detach(car, PART.splitter);
    if (amount >= 8 && (zone === 'l' || zone === 'rt') && rnd() < 0.5) detach(car, zone === 'l' ? PART.mirrorL : PART.mirrorR);
    tear(car, amount, zone);
    if (zone === 'f' && amount >= 6) car.grille = Math.min(1, (car.grille || 0) + 0.15 * rnd());
    if (vn >= 21 && v > 40 && !car.flip && rnd() < 0.35) startFlip(car, vn);
  }
  /* une voiture très abîmée roule encore : au volant, en dégâts Légers ou Réalistes, on peut toujours finir ou rentrer au stand. En dégâts Extrêmes et dans les
     épreuves de démolition, 100 % l'arrête. Les adversaires, eux, abandonnent */
  const human = (car) => car === Game.player || (typeof Duo !== 'undefined' && Duo.has(car));
  const limp = (car) => human(car) && Diff.dmg < CFG.dmgLevels[2] && !KO.has(car.kind) && !(Game.derby && Game.derby.on), KO = new Set(['derby']);
  function runOver(car, piece) {
    if (car.flip || car.fun) return;
    car.dz.f = Math.min(100, car.dz.f + 1.5); car.dmg = Math.min(100, car.dz.f + car.dz.r + car.dz.l + car.dz.rt);
    if (rnd() < (sim() ? 0.3 : 0.12)) puncture(car, 'debris');
    car.grille = Math.min(1, (car.grille || 0) + 0.3 + 0.3 * rnd()); Pieces.debris(car);
  }
  /* tonneau : animation mise en scène (la physique reste au sol, la voiture glisse sans adhérence pendant la figure) */
  function startFlip(car, power) {
    const turns = power > 27 && rnd() < 0.5 ? 2 : 1, roof = rnd() < 0.35 && !limp(car);
    car.flip = { t: 0, dur: 1.4 + 0.5 * turns, roll: (rnd() < 0.5 ? -1 : 1) * Math.PI * 2 * (turns + (roof ? 0.5 : 0)), lift: 1.5 + rnd() * 2.5 * Math.min(1, power / 28), roof };
    car.dz.f = Math.min(100, car.dz.f + 12); car.dz.r = Math.min(100, car.dz.r + 12); car.dz.l = Math.min(100, car.dz.l + 8); car.dz.rt = Math.min(100, car.dz.rt + 8);
    car.dmg = Math.min(100, car.dz.f + car.dz.r + car.dz.l + car.dz.rt); detach(car, PART.wing); Pieces.flip(car);
    if (typeof Game !== 'undefined' && Game.onMech) Game.onMech(car, 'flip');
  }
  /* pas de simulation : surchauffe, usure qui crève, casse moteur, envols en marche arrière à haute vitesse */
  function step(car, dt, race) {
    if (car.gone) return;
    if (car.heat == null) reset(car);
    if (car.flip) {
      const F = car.flip; F.t += dt;
      if (F.t >= F.dur) { car.flip = null; if (F.roof) { car.roof = true; car.out = true; } else if (car.dmg >= 100 && !limp(car)) car.out = true; }
      return;
    }
    if (!race || car.out) return;
    const v = Math.hypot(car.vx, car.vz);
    // envol : une voiture qui tourne en marche arrière très vite se soulève
    if (v > 45 && (car.vf < -18 || Math.abs(car.vl) > 32) && rnd() < 0.35 * dt) startFlip(car, 22 + rnd() * 6);
    /* mode moteur : « Puissance » chauffe dans tous les modes de conduite ; après 40 s environ, au-dessus de 118 °C, le moteur perd plus qu'il ne gagne (Mech.perf)
       et il faut le laisser refroidir. Avant : +10 °C seulement en simulation, rien en arcade, donc un gain gratuit */
    const eng = car.eng === 2 ? 34 : car.eng === 0 ? -10 : 0;
    if (!sim() || !failOn) { car.heat += (88 + eng - car.heat) * Math.min(1, dt / 18); return; }
    // crevaison d'usure
    if (car.tire > 0.86 && !car.flat && rnd() < 0.03 * (car.tire - 0.86) / 0.14 * dt * (v > 30 ? 1 : 0)) puncture(car, 'wear');
    // surchauffe : calandre bouchée, aspiration prolongée, air chaud
    car.exposure = clamp((car.exposure || 0) + (car.draft > 0.6 ? dt : -dt * 0.6), 0, 60);
    if (car.draft > 0.7 && rnd() < 0.004 * dt) car.grille = Math.min(1, (car.grille || 0) + 0.25);           // papier, gomme, débris collés sur la calandre
    const target = 88 + (car.P.heatAdd || 0) + eng + 26 * (car.grille || 0) + 0.3 * (car.pz ? car.pz.cool : 0) + 0.35 * car.exposure + 0.4 * (Weather.tAir - 25) - (car.draft < 0.2 ? 4 : 0);
    car.heat += (target - car.heat) * Math.min(1, dt / 18);
    // casse moteur : très rare, beaucoup plus probable en surchauffe ou avec un moteur poussé
    const fragile = (car.P.fragile || 1) * (car.eng === 2 ? 1.8 : car.eng === 0 ? 0.5 : 1) * (1 + (car.pz ? car.pz.eng : 0) / 20),          // moteur touché par un choc : il casse bien plus facilement          // R2 : mode moteur « puissance » = moteur plus chaud et plus fragile
           hot = car.heat > 132 ? 1 + (car.heat - 132) * 4 : 1;
    if (rnd() < 7.6e-6 * fragile * hot * dt) blowEngine(car);                             // ≈ 1 casse pour 10 courses de 10 min à 22 voitures
  }
  return { reset, limp, perf, impact, runOver, step, puncture, blowEngine, detach, startFlip, hidePart, get failOn() { return failOn; }, set failOn(v) { failOn = !!v; } };
})();

/* nom de la pièce perdue, selon le véhicule (n° 1 : à l'arrière ou sur le toit, n° 2 : à l'avant) : plus de « lame avant » sur un kart */
const PART_LOST = {
  _: ['AILERON PERDU', 'LAME AVANT PERDUE'], truck: ['AILERON PERDU', 'PARE-CHOCS AVANT PERDU'], vintage: ['BECQUET PERDU', 'PARE-CHOCS AVANT PERDU'],
  mod: ['AILERON DE TOIT PERDU', 'BAVETTE AVANT PERDUE'], sprint: ['AILERON DE TOIT PERDU', 'AILERON AVANT PERDU'], smod: ['AILERON DE TOIT PERDU', 'PIÈCE AVANT PERDUE'],
  f1: ['AILERON ARRIÈRE PERDU', 'AILERON AVANT PERDU'], fr: ['AILERON ARRIÈRE PERDU', 'AILERON AVANT PERDU'], fs: ['AILERON ARRIÈRE PERDU', 'AILERON AVANT PERDU'], indy: ['AILERON ARRIÈRE PERDU', 'AILERON AVANT PERDU'], fe: ['AILERON ARRIÈRE PERDU', 'AILERON AVANT PERDU'],
  kart: ['PARE-CHOCS ARRIÈRE PERDU', 'CARÉNAGE AVANT PERDU'], midget: ['PARE-CHOCS ARRIÈRE PERDU', 'PIÈCE AVANT PERDUE'], legends: ['PIÈCE ARRIÈRE PERDUE', 'PARE-CHOCS AVANT PERDU'],
  derby: ['PIÈCE ARRIÈRE PERDUE', 'PARE-CHOCS AVANT PERDU'], monster: ['AILERON PERDU', 'PIÈCE AVANT PERDUE'], mower: ['PIÈCE ARRIÈRE PERDUE', 'PIÈCE AVANT PERDUE'], heavy: ['DÉFLECTEUR DE TOIT PERDU', 'PARE-CHOCS AVANT PERDU'],
};
const partLost = (car, id) => (PART_LOST[car.kind] || PART_LOST._)[id === 1 ? 0 : 1];
