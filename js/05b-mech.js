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

/* ---------- pièces détachées : aileron, lame avant, rétroviseurs. Elles restent sur la piste et gênent ceux qui passent ---------- */
const PART = { wing: 1, splitter: 2, mirrorL: 3, mirrorR: 4 };
const PART_SIZE = { 1: [1.8, 0.1, 0.42], 2: [1.9, 0.07, 0.32], 3: [0.24, 0.14, 0.12], 4: [0.24, 0.14, 0.12] };
const Parts = (() => {
  const N = 28, mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  mesh.frustumCulled = false;
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), fp = {};
  const L = []; for (let i = 0; i < N; i++) { L.push({ on: false }); mesh.setMatrixAt(i, ZERO); mesh.setColorAt(i, C.setRGB(1, 1, 1)); }
  let k = 0;
  function spawn(car, id) {
    const p = L[k], i = k; k = (k + 1) % N;
    const sz = PART_SIZE[id], sn = Math.sin(car.th), cs = Math.cos(car.th), off = id === PART.wing ? -2.2 : id === PART.splitter ? 2.5 : 0.4;
    Object.assign(p, { on: true, zone: null, id, x: car.x + sn * off, y: car.y + 1, z: car.z + cs * off, vx: car.vx * 0.6 + (Game.srand() - 0.5) * 6, vy: 2 + Game.srand() * 4, vz: car.vz * 0.6 + (Game.srand() - 0.5) * 6,
      r: Game.srand() * 6, w: (Game.srand() - 0.5) * 14, sx: sz[0], sy: sz[1], sz: sz[2], age: 0, rest: false, hits: 0, hex: id === PART.wing ? car.accent : id === PART.splitter ? 0x15171c : car.color });
    mesh.setColorAt(i, C.setHex(p.hex)); mesh.instanceColor.needsUpdate = true;
  }
  /* physique simple + contact avec les voitures (un morceau percuté repart, la voiture peut crever ou boucher sa calandre) */
  function update(dt, cars, yellow) {
    for (let i = 0; i < N; i++) {
      const p = L[i]; if (!p.on) continue;
      p.age += dt;
      if (p.age > 120 || (yellow && p.age > 18 && !(p.zone && p.zone !== -1))) { p.on = false; mesh.setMatrixAt(i, ZERO); continue; }       // hors piste, sous neutralisation : enlevée ; sur la piste, elle attend les commissaires (audit 7 : elle disparaissait sous leurs yeux)
      if (!p.rest) {
        p.vy -= 20 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt;
        Track.project(p.x, p.z, fp, null, p.y); const gy = Track.heightAt(fp.bank, fp.lat) + Track.elevAt(fp.s) + p.sy / 2;
        const wl = Barriers.outer(fp.s); if (fp.lat < wl) { const d = wl - fp.lat; p.x += fp.lx * d; p.z += fp.lz * d; p.vx *= -0.3; p.vz *= -0.3; }
        if (p.y < gy) { p.y = gy; if (p.vy < -2) p.vy *= -0.3; else { p.vy = 0; const f = Math.exp(-4 * dt); p.vx *= f; p.vz *= f; p.w *= f; if (p.vx * p.vx + p.vz * p.vz < 0.3) p.rest = true; } }
      }
      for (const c of cars) {
        if (c.gone || c.flip) continue;
        const dx = c.x - p.x, dz = c.z - p.z; if (dx * dx + dz * dz > 2.2 * 2.2 || (Track.etages && Math.abs(Track.elevAt(c.pj.s) - p.y) > 2)) continue;          // deux étages : pas les karts qui roulent au-dessus
        const v = Math.hypot(c.vx, c.vz); if (v < 8 || p.hits > 3) continue;
        p.hits++; p.rest = false; p.vx = c.vx * 1.1 + (Game.srand() - 0.5) * 8; p.vz = c.vz * 1.1 + (Game.srand() - 0.5) * 8; p.vy = 3 + Game.srand() * 4; p.w = (Game.srand() - 0.5) * 20;
        Mech.runOver(c, p);
      }
      E.set(0, p.r, p.rest ? 0 : p.r * 0.6); Q.setFromEuler(E); M.compose(V.set(p.x, p.y, p.z), Q, S.set(p.sx, p.sy, p.sz)); mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  function clear() { k = 0; for (let i = 0; i < N; i++) { L[i].on = false; mesh.setMatrixAt(i, ZERO); } mesh.instanceMatrix.needsUpdate = true; }          // k = 0 : les pièces reprennent les mêmes cases à chaque course (même graine = même course)
  /* débris au repos (pour les commissaires, 15z-incidents.js) ; ramassage d'un débris */
  function list() { return L.filter((p) => p.on); }
  function remove(p) { const i = L.indexOf(p); if (i < 0) return; p.on = false; p.zone = null; mesh.setMatrixAt(i, ZERO); mesh.instanceMatrix.needsUpdate = true; }
  /* flashback (15zzl-flashback.js) : l'état des pièces est copié puis rendu tel quel ; on redessine ensuite chaque case */
  function fbSet(o) {
    k = o.k | 0;
    for (let i = 0; i < N; i++) {
      const p = L[i]; if (!p.on) { mesh.setMatrixAt(i, ZERO); continue; }
      if (p.hex != null) mesh.setColorAt(i, C.setHex(p.hex));
      E.set(0, p.r, p.rest ? 0 : p.r * 0.6); Q.setFromEuler(E); M.compose(V.set(p.x, p.y, p.z), Q, S.set(p.sx, p.sy, p.sz)); mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { spawn, update, clear, list, remove, add: (scene) => scene.add(mesh), get count() { return L.filter((p) => p.on).length; }, fbState: () => ({ L, k }), fbSet };
})();

/* ---------- pannes et accidents spectaculaires ---------- */
const Mech = (() => {
  const rnd = () => Game.srand();          // pannes et accidents : hasard de la graine de course (plan 2027, lot 2)
  /* masque une pièce de la carrosserie (les sommets marqués avec cet identifiant sont repliés sur eux-mêmes) */
  function hidePart(car, id) {
    if (car.lost & (1 << id)) return false;
    const geo = car.geo, part = geo.userData.part; if (!part) return false;
    const a = geo.attributes.position.array; let n = 0;
    for (let i = 0; i < part.length; i++) if (part[i] === id) { a[i * 3] = 0; a[i * 3 + 1] = -0.5; a[i * 3 + 2] = 0; n++; }
    if (!n) return false;
    if (car._dlog) car._dlog.push({ hide: id });          // flashback (15zzl-flashback.js) : arrachée entre deux chocs, elle ne bouge plus avec les suivants
    car.lost |= 1 << id; geo.attributes.position.needsUpdate = true; if (car.logoMesh) overlayFollow(car); return true;
  }
  function detach(car, id) { if (!Salles.on() && hidePart(car, id)) { Parts.spawn(car, id); return true; } return false; }
  function reset(car) { car.flat = 0; car.heat = 88; car.grille = 0; car.lost = 0; car.flip = null; car.roof = false; car.blown = false; car.failMsg = ''; car.exposure = 0; }
  /* effets sur les performances (appelé par carPerf) */
  function perf(car, out, vr) {
    if (car.flat) { out.grip *= 0.58; out.vMax *= 0.82; out.brake *= 0.8; }
    if (car.lost & (1 << PART.wing)) out.grip *= 1 - 0.07 * vr * vr;
    if (car.lost & (1 << PART.splitter)) out.grip *= 1 - 0.035 * vr * vr;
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
    if (zone === 'f' && amount >= 6) car.grille = Math.min(1, (car.grille || 0) + 0.15 * rnd());
    if (vn >= 21 && v > 40 && !car.flip && rnd() < 0.35) startFlip(car, vn);
  }
  function runOver(car, piece) {
    if (car.flip || car.fun) return;
    car.dz.f = Math.min(100, car.dz.f + 1.5); car.dmg = Math.min(100, car.dz.f + car.dz.r + car.dz.l + car.dz.rt);
    if (rnd() < (sim() ? 0.3 : 0.12)) puncture(car, 'debris');
    car.grille = Math.min(1, (car.grille || 0) + 0.3 + 0.3 * rnd()); Pieces.debris(car);
  }
  /* tonneau : animation mise en scène (la physique reste au sol, la voiture glisse sans adhérence pendant la figure) */
  function startFlip(car, power) {
    const turns = power > 27 && rnd() < 0.5 ? 2 : 1, roof = rnd() < 0.35;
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
      if (F.t >= F.dur) { car.flip = null; if (F.roof) { car.roof = true; car.out = true; } else if (car.dmg >= 100) car.out = true; }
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
  return { reset, perf, impact, runOver, step, puncture, blowEngine, detach, startFlip, hidePart, get failOn() { return failOn; }, set failOn(v) { failOn = !!v; } };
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
