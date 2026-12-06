'use strict';
/* =====================================================================
   5c. STANDS : équipe de mécaniciens (6 par boîte, visibles seulement pendant l'arrêt) et trajectoire dans la voie
   ===================================================================== */
const PitCrew = (() => {
  /* OVALIA 5 : une vraie chorégraphie d'arrêt. L'équipe attend au muret quand la voiture arrive (le « sucette » tendu au-dessus de la boîte,
     le cric avant devant), puis saute vers la voiture : cric avant et arrière (la voiture se soulève), changeurs à genoux qui dévissent,
     sortent la vieille roue et posent la neuve (4, 2 ou 0 selon le plan), ravitailleur et son tuyau (seulement là où l'on ravitaille ;
     sinon il nettoie la calandre), sucette levée au départ (rouge → vert). Silhouettes articulées : jambes, bras, buste, casque.
     Nombre de mécaniciens selon le type de stands (2 en karting, 8 aux garages), boîtes jusqu'à 30. */
  const PT = CFG.pit, PER = 8, MAXC = CFG.race.maxCars, N = MAXC * PER, NP = 11, NW = 8;
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), ZAX = new THREE.Vector3(0, 0, 1), YAX = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const mk = (geo, n) => { const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), n); im.frustumCulled = false; for (let i = 0; i < n; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, col.setRGB(1, 1, 1)); } return im; };
  const torso = mk(new THREE.BoxGeometry(0.46, 0.6, 0.28).translate(0, 0.3, 0), N);
  const heads = mk(new THREE.SphereGeometry(0.155, 10, 8), N);
  const legs = mk(new THREE.BoxGeometry(0.17, 0.86, 0.2).translate(0, -0.43, 0), N * 2);
  const arms = mk(new THREE.BoxGeometry(0.12, 0.6, 0.13).translate(0, -0.3, 0), N * 2);
  const wheels = mk(new THREE.CylinderGeometry(0.33, 0.33, 0.26, 14).rotateZ(Math.PI / 2), MAXC * NW);          // roues portées (vieille et neuve)
  const props = mk(new THREE.BoxGeometry(1, 1, 1), MAXC * NP);                                                 // leviers de cric et crics (0–3), tuyau (4–5), pistolets (6–9), manche de la sucette (10)
  const discs = mk(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 18).rotateX(Math.PI / 2), MAXC);               // panneau de la sucette
  const ALL = [torso, heads, legs, arms, wheels, props, discs];
  const mB = new THREE.Matrix4(), mT = new THREE.Matrix4(), mX = new THREE.Matrix4(), mO = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), sc = new THREE.Vector3(), fr = {};
  const cars = new Array(MAXC).fill(null);
  /* [rôle, avant/arrière, côté muret (+1) ou côté voie (−1)] — les premiers servent d'abord :
     0 changeur de roue · 1 cric · 2 ravitailleur (ou nettoyeur) · 3 sucette */
  const ROLES = [[0, 1, 1], [0, -1, 1], [1, 1, 0], [2, 0, 0], [0, 1, -1], [0, -1, -1], [1, -1, 0], [3, 0, 0]];
  const ss = smooth01;
  let dirty = true;
  /* silhouette : hanche en (x, y, z), orientation, buste penché, jambes et bras (angles autour de l'axe des épaules) */
  function pose(i, x, y, z, yaw, hip, lean, lL, lR, aL, aR, suit, helm) {
    mB.makeRotationY(yaw).setPosition(x, y + hip, z);
    mT.multiplyMatrices(mB, mX.makeRotationX(lean)); torso.setMatrixAt(i, mT); torso.setColorAt(i, col.setHex(suit));
    mO.multiplyMatrices(mT, mX.makeTranslation(0, 0.76, 0)); heads.setMatrixAt(i, mO); heads.setColorAt(i, col.setHex(helm));
    mO.multiplyMatrices(mT, mX.makeRotationX(aL).setPosition(0.29, 0.55, 0)); arms.setMatrixAt(i * 2, mO); arms.setColorAt(i * 2, col.setHex(suit));
    mO.multiplyMatrices(mT, mX.makeRotationX(aR).setPosition(-0.29, 0.55, 0)); arms.setMatrixAt(i * 2 + 1, mO); arms.setColorAt(i * 2 + 1, col.setHex(suit));
    mO.multiplyMatrices(mB, mX.makeRotationX(lL).setPosition(0.1, 0, 0)); legs.setMatrixAt(i * 2, mO); legs.setColorAt(i * 2, col.setHex(0x23262d));
    mO.multiplyMatrices(mB, mX.makeRotationX(lR).setPosition(-0.1, 0, 0)); legs.setMatrixAt(i * 2 + 1, mO); legs.setColorAt(i * 2 + 1, col.setHex(0x23262d));
  }
  function off(i) { torso.setMatrixAt(i, ZERO); heads.setMatrixAt(i, ZERO); arms.setMatrixAt(i * 2, ZERO); arms.setMatrixAt(i * 2 + 1, ZERO); legs.setMatrixAt(i * 2, ZERO); legs.setMatrixAt(i * 2 + 1, ZERO); }
  function stick(im, i, ax, ay, az, bx, by, bz, t, hex) {
    v.set(bx - ax, by - ay, bz - az); const len = v.length(); if (len < 1e-3) { im.setMatrixAt(i, ZERO); return; }
    q.setFromUnitVectors(ZAX, v.multiplyScalar(1 / len)); mO.compose(v2.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), q, sc.set(t, t, len)); im.setMatrixAt(i, mO); im.setColorAt(i, col.setHex(hex));
  }
  function wheel(i, x, y, z, yaw, k, flat) {
    q.setFromAxisAngle(YAX, yaw); mO.compose(v.set(x, y, z), q, sc.set(k, k, k));
    if (flat) mO.multiply(mX.makeRotationZ(Math.PI / 2));
    wheels.setMatrixAt(i, mO); wheels.setColorAt(i, col.setHex(0x17181b));
  }
  /* allure : marche / course (jambes et bras en opposition), à genoux, debout prêt */
  const RUN = (ph, a) => [Math.sin(ph) * a, -Math.sin(ph) * a, -Math.sin(ph) * a * 0.9, Math.sin(ph) * a * 0.9];
  /* t ≥ 0 : arrêt en cours depuis t secondes ; t < 0 : la voiture arrive (d = distance restante), l'équipe se tient prête */
  function draw(stall, car, t, d) {
    if (stall < 0 || stall >= MAXC || !car) return;
    cars[stall] = car;
    const p = car.pit || {}, wait = t < 0, n = clamp(PT.crew || 6, 1, PER);
    const f = Track.frame(PT.stall0 + PT.gap * stall, fr), FX = Math.sin(f.th), FZ = Math.cos(f.th), LX = f.lx, LZ = f.lz;
    const ox = wait ? f.x + LX * PT.stallLat : car.x, oz = wait ? f.z + LZ * PT.stallLat : car.z, gy = car.y || 0;
    const hl = car.hl || 2.4, hw = car.hw || 0.95, wb = car.wb || hl * 1.15, wk = clamp(hl / 2.4, 0.5, 1.35);
    const wallDl = Math.max(hw + 1.3, (PT.eqIn || PT.stallLat + 5) - PT.stallLat - 0.55);
    const X = (ds, dl) => ox + FX * ds + LX * dl, Z = (ds, dl) => oz + FZ * ds + LZ * dl;
    const yawTo = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
    const D = Math.max(0.8, p.dur || 3), nT = PitCrew.tyresOf(car), dmg = car.dmg || 0;
    const fuelT = Math.min(D - 0.2, (p.fuelAdd || 0) * FUEL.pitSec), refuel = fuelT > 0.2;
    const tyreT = nT ? clamp((nT === 4 ? CFG.pit.base : CFG.pit.base * 0.6) * (car.P && car.P.pitK || 1), 1.0, Math.max(1.0, D - 0.35)) : 0;
    const t0 = 0.3, t1 = nT ? Math.max(t0 + 0.7, tyreT) : t0, jackOn = nT > 0 || dmg > 8;
    const tDown = jackOn ? Math.min(D - 0.12, Math.max(t1 + 0.08, dmg > 8 ? D - 0.35 : 0)) : 0;
    const lift = wait || !jackOn ? 0 : ss((t - 0.22) / 0.18) * (1 - ss((t - tDown) / 0.12));
    const suit = car.color != null ? car.color : 0x3b6fd8, helm = 0xf2f4f7, rel = !wait && t >= D - 0.32;
    const pi = stall * NP, wi = stall * NW, run = (tt) => (wait ? 0 : 1 - ss((tt - 0.05) / t0));
    for (let k = 0; k < NP; k++) props.setMatrixAt(pi + k, ZERO);
    for (let k = 0; k < NW; k++) wheels.setMatrixAt(wi + k, ZERO);
    discs.setMatrixAt(stall, ZERO);
    let wN = 0;
    for (let j = 0; j < PER; j++) {
      const i = stall * PER + j; if (j >= n) { off(i); continue; }
      const [role, sS, sL] = ROLES[j], bob = Math.sin((t < 0 ? -d * 0.4 : t) * 9 + j * 1.7);
      if (role === 0) {          // changeur de roue
        const both = nT === 4 && n < 5 && sL > 0, mine = nT === 4 || (nT === 2 && sL > 0) || (car.flat && sL > 0);
        const hubDs = sS * wb / 2, side = (u) => (both && u > 0.5 ? -1 : 1) * sL;
        const wx = (sl) => X(hubDs + sS * 0.1, sl * (hw + 0.62)), wz = (sl) => Z(hubDs + sS * 0.1, sl * (hw + 0.62));
        const hx = (sl) => X(hubDs, sl * (hw - 0.1)), hz = (sl) => Z(hubDs, sl * (hw - 0.1));
        const waitX = X(hubDs + sS * 0.3, sL > 0 ? wallDl : wallDl - 0.9), waitZ = Z(hubDs + sS * 0.3, sL > 0 ? wallDl : wallDl - 0.9);
        if (wait) { pose(i, waitX, gy, waitZ, yawTo(waitX, waitZ, ox, oz), 0.86 - 0.04 * Math.max(0, bob), 0.12, -0.15, 0.15, -0.5, -0.5, suit, helm); continue; }
        if (!mine || t > t1 + 0.35) {          // en attente (pas sa roue) ou fini : un pas en arrière, puis aide aux réparations s'il en reste
          const sE = both && t > t1 ? -sL : sL, rep = dmg > 8 && t > t1 + 0.35 && t < D - 0.4 && sE > 0;          // sE : le côté où il a fini
          const bds = sE < 0 && sS > 0 ? 0 : hubDs + sS * 0.5, bdl = sE * (sE < 0 && sS > 0 ? hw + 0.95 : hw + 1.25);          // côté voie, celui de l'avant s'écarte le long de la voiture : la sortie reste libre
          const bx = rep ? X(sS * (hl - 0.25), sE * (hw + 0.5)) : X(bds, bdl), bz = rep ? Z(sS * (hl - 0.25), sE * (hw + 0.5)) : Z(bds, bdl);
          const r = run(t), x = lerp(bx, waitX, r), z = lerp(bz, waitZ, r), R4 = RUN(t * 14, 0.7 * r);
          if (rep) pose(i, x, gy, z, yawTo(x, z, X(sS * (hl - 0.25), 0), Z(sS * (hl - 0.25), 0)), 0.52, 0.45, -1.0, 0.95, -1.2 + 0.15 * bob, -1.1 - 0.15 * bob, suit, helm);
          else pose(i, x, gy, z, yawTo(x, z, ox, oz), 0.88, 0.05, R4[0], R4[1], R4[2] - 0.1, R4[3] - 0.1, suit, helm);
          continue;
        }
        const u = clamp((t - t0) / (t1 - t0), 0, 1), sl = side(u), uu = both ? (u >= 1 ? 1 : (u % 0.5) * 2) : u;
        const r = run(t); let x = lerp(wx(sl), waitX, r), z = lerp(wz(sl), waitZ, r);
        if (both && u > 0.45 && u < 0.55) { const k = ss((u - 0.45) / 0.1); x = lerp(wx(sL), wx(-sL), k); z = lerp(wz(sL), wz(-sL), k); const via = Math.sin(k * Math.PI) * (hl + 0.8 - Math.abs(hubDs)); x += FX * sS * via; z += FZ * sS * via; }
        const kneel = r > 0.3 ? 0 : 1 - ss((uu - 0.9) / 0.1), R4 = RUN(t * 14, 0.7 * r);
        const hip = 0.88 - 0.38 * kneel, yaw = yawTo(x, z, hx(sl), hz(sl));
        const carry = uu > 0.15 && uu < 0.62, armA = kneel > 0.5 ? (carry ? -1.25 : -1.45) : R4[2];
        pose(i, x, gy, z, yaw, hip, 0.35 * kneel, kneel ? -1.0 * kneel : R4[0], kneel ? 0.95 * kneel : R4[1], armA, kneel > 0.5 ? armA : R4[3], suit, helm);
        if (r < 0.2 && wN + 2 <= NW) {
          const out = sl * 0.75, gun = (uu < 0.15 || (uu > 0.62 && uu < 0.88));
          // vieille roue : sort de la voiture puis reste couchée derrière le changeur ; neuve : debout à côté, puis posée sur le moyeu
          if (uu > 0.15) { const k = ss((uu - 0.15) / 0.3), lie = uu > 0.45, dsO = hubDs + sS * (lie ? 0.9 : 0), dlO = sl * (hw - 0.1 + (lie ? 1.3 : out * k)); wheel(wi + wN, X(dsO, dlO), gy + (lie ? 0.13 * wk : 0.33 * wk), Z(dsO, dlO), f.th, wk, lie); }
          if (uu < 0.62) { const k = ss((uu - 0.45) / 0.17), dsN = hubDs - sS * 0.75 * (1 - k), dlN = sl * (hw - 0.1 + 0.95 * (1 - k)); wheel(wi + wN + 1, X(dsN, dlN), gy + 0.33 * wk, Z(dsN, dlN), f.th, wk, false); }
          if (gun) { const hx0 = X(hubDs, sl * (hw + 0.28)), hz0 = Z(hubDs, sl * (hw + 0.28)); stick(props, pi + 6 + (wN >> 1), x + (hx0 - x) * 0.5, gy + 0.62, z + (hz0 - z) * 0.5, hx0, gy + 0.36 * wk, hz0, 0.09, 0x2a2d33); }
          wN += 2;
        }
      } else if (role === 1) {          // cric : devant ou derrière, la voiture se soulève
        const jx = X(sS * (hl + 1.05), 0), jz = Z(sS * (hl + 1.05), 0), waitX = X(sS * (hl + (sS > 0 ? 1.6 : 1.2)), sS > 0 ? 0.2 : wallDl), waitZ = Z(sS * (hl + (sS > 0 ? 1.6 : 1.2)), sS > 0 ? 0.2 : wallDl);
        if (wait) { pose(i, waitX, gy, waitZ, yawTo(waitX, waitZ, ox, oz), 0.86, 0.1, -0.1, 0.1, -0.6, -0.6, suit, helm); continue; }
        const away = !jackOn || t > tDown + 0.12 ? ss((t - tDown - 0.12) / 0.25) : 0, r = run(t), R4 = RUN(t * 14, 0.7 * Math.max(r, away > 0 && away < 1 ? 0.6 : 0));
        const x = lerp(lerp(jx, X(sS * (hl + 1.2), wallDl * 0.8), away), waitX, r), z = lerp(lerp(jz, Z(sS * (hl + 1.2), wallDl * 0.8), away), waitZ, r);
        const push = jackOn ? lift : 0, yaw = yawTo(x, z, ox, oz);
        pose(i, x, gy, z, yaw, 0.88 - 0.12 * push, 0.25 + 0.4 * push, R4[0] - 0.3 * push, R4[1] + 0.2 * push, r > 0.3 ? R4[2] : -1.0 + 0.35 * push, r > 0.3 ? R4[3] : -1.0 + 0.35 * push, suit, helm);
        if (jackOn && r < 0.5 && away < 1) {          // levier du cric : des mains jusque sous la voiture
          const k = 1 - away, hx0 = X(sS * (hl + 0.55 + 0.5 * away), 0), hz0 = Z(sS * (hl + 0.55 + 0.5 * away), 0), cx = X(sS * (hl - 0.3 + 0.9 * away), 0), cz = Z(sS * (hl - 0.3 + 0.9 * away), 0);
          stick(props, pi + (sS > 0 ? 0 : 2), hx0, gy + 0.95 - 0.4 * push, hz0, cx, gy + 0.1 + 0.06 * push * k, cz, 0.07, 0xd8a21c);
          stick(props, pi + (sS > 0 ? 1 : 3), X(sS * (hl - 0.35 + 0.9 * away), 0), gy + 0.07, Z(sS * (hl - 0.35 + 0.9 * away), 0), X(sS * (hl + 0.35 + 0.9 * away), 0), gy + 0.07, Z(sS * (hl + 0.35 + 0.9 * away), 0), 0.22, 0x30343c);
        }
      } else if (role === 2) {          // ravitailleur (tuyau depuis la potence du muret) ou, sans ravitaillement, nettoyage de la calandre
        const fDs = -wb * 0.35, waitX = X(fDs, wallDl), waitZ = Z(fDs, wallDl);
        if (wait) { pose(i, waitX, gy, waitZ, yawTo(waitX, waitZ, ox, oz), 0.88, 0.05, -0.1, 0.1, refuel ? -1.1 : -0.2, refuel ? -1.1 : -0.2, refuel ? 0xd9dde3 : suit, refuel ? suit : helm); }
        else if (refuel) {
          const on = t > t0 && t < t0 + fuelT, back = t > t0 + fuelT ? ss((t - t0 - fuelT) / 0.3) : 0, r = Math.max(run(t), back);
          const x = lerp(X(fDs, hw + 0.62), waitX, r), z = lerp(Z(fDs, hw + 0.62), waitZ, r), R4 = RUN(t * 13, 0.6 * (r > 0 && r < 1 ? 1 : 0));
          pose(i, x, gy, z, yawTo(x, z, X(fDs, 0), Z(fDs, 0)), 0.88, 0.2, R4[0], R4[1], -1.3, -1.15, 0xd9dde3, suit);
          const nx = on ? X(fDs, hw + 0.05) : x + (X(fDs, 0) - x) * 0.25, nz = on ? Z(fDs, hw + 0.05) : z + (Z(fDs, 0) - z) * 0.25, ny = gy + (on ? 0.85 : 1.05);
          const gx = X(fDs - 0.6, wallDl + 0.45), gz = Z(fDs - 0.6, wallDl + 0.45), mx = (gx + nx) / 2, mz = (gz + nz) / 2;
          stick(props, pi + 4, gx, gy + 3.0, gz, mx, gy + 1.5, mz, 0.1, 0x1d1f24); stick(props, pi + 5, mx, gy + 1.5, mz, nx, ny, nz, 0.1, 0x1d1f24);
        } else {
          const r = run(t), cx = X(hl + 0.55, 0.35), cz = Z(hl + 0.55, 0.35), done = t > Math.max(t1, 1.2) ? ss((t - Math.max(t1, 1.2)) / 0.3) : 0, rr = Math.max(r, done);
          const x = lerp(cx, X(hl + 0.9, wallDl * 0.7), rr), z = lerp(cz, Z(hl + 0.9, wallDl * 0.7), rr), R4 = RUN(t * 13, 0.6 * (rr > 0 && rr < 1 ? 1 : 0));
          pose(i, x, gy, z, yawTo(x, z, ox, oz), 0.88 - 0.3 * (1 - rr), 0.5 * (1 - rr), R4[0] - 0.7 * (1 - rr), R4[1] + 0.6 * (1 - rr), -1.3 + 0.3 * bob * (1 - rr), -1.3 - 0.3 * bob * (1 - rr), suit, helm);
        }
      } else {          // « sucette » : panneau rouge au-dessus du nez, levé (vert) quand c'est fini
        const x = X(hl + 0.95, hw + 0.95), z = Z(hl + 0.95, hw + 0.95), up = rel ? ss((t - (D - 0.32)) / 0.25) : 0;
        pose(i, x, gy, z, yawTo(x, z, X(hl, 0), Z(hl, 0)), 0.88, 0.05, -0.05, 0.05, -1.35 - 1.2 * up, -1.25 - 1.2 * up, 0xffd23f, helm);
        const hx0 = x + (X(hl, 0) - x) * 0.18, hz0 = z + (Z(hl, 0) - z) * 0.18, dX = lerp(X(hl - 0.5, 0), x, 0.35 * up), dZ = lerp(Z(hl - 0.5, 0), z, 0.35 * up), dY = gy + 1.25 + 1.3 * up;
        stick(props, pi + 10, hx0, gy + 1.3, hz0, dX, dY, dZ, 0.05, 0x9aa0a8);
        q.setFromAxisAngle(YAX, f.th); mO.compose(v2.set(dX, dY, dZ), q, sc.set(1, 1, 1)); discs.setMatrixAt(stall, mO); discs.setColorAt(stall, col.setHex(up > 0.4 ? 0x3fd46a : 0xe23b3b));
      }
    }
    if (!wait && car.pivot) { car.pivot.position.y = Math.max(car._sunk ? -0.05 : 0, 0.075 * wk * lift); car._jk = lift > 0; }
    dirty = true;
  }
  function show(stall, car, t) { draw(stall, car, Math.max(0, t), 0); }
  function ready(stall, car, d) { draw(stall, car, -1, d); }
  function hide(stall) {
    if (stall < 0 || stall >= MAXC) return;
    for (let j = 0; j < PER; j++) off(stall * PER + j);
    for (let k = 0; k < NP; k++) props.setMatrixAt(stall * NP + k, ZERO);
    for (let k = 0; k < NW; k++) wheels.setMatrixAt(stall * NW + k, ZERO);
    discs.setMatrixAt(stall, ZERO);
    const c = cars[stall]; if (c && c._jk && c.pivot) { c.pivot.position.y = c._sunk ? -0.05 : 0; c._jk = false; } cars[stall] = null;
    dirty = true;
  }
  /* audit 6 : on ne dessine que jusqu'à la dernière boîte occupée (avant : 240 mécaniciens invisibles, soit 47 000 triangles, même au niveau graphique le plus bas) */
  const PER_INST = new Map([[torso, PER], [heads, PER], [legs, PER * 2], [arms, PER * 2], [wheels, NW], [props, NP], [discs, 1]]);
  function flush() {
    if (!dirty) return; dirty = false;
    let top = -1; for (let k = MAXC - 1; k >= 0; k--) if (cars[k]) { top = k; break; }
    for (const im of ALL) { im.count = (top + 1) * PER_INST.get(im); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }
  function clear() { for (let k = 0; k < MAXC; k++) hide(k); flush(); }
  return { add(scene) { for (const im of ALL) scene.add(im); }, show, ready, hide, flush, clear, tyresOf: () => 4 };
})();

/* trajectoire dans la voie des stands, en (abscisse signée ss, écart latéral) : bretelle d'entrée, voie, approche de la boîte, sortie */
const Pit = (() => {
  const PT = CFG.pit, apr = () => Track.apronLat - 1.5;      // sur l'accotement, juste avant la bretelle
  const stallS = (k) => PT.stall0 + PT.gap * k;
  /* boîte attribuée au départ (PitLayout.assign) ou place prise dans la zone commune (PitLayout.take) */
  const stallOf = (car) => (car.pitSpot != null ? car.pitSpot : car.pitStall != null ? car.pitStall : Math.abs(car.idx | 0) % Math.max(1, PT.count));
  function targetLat(p, ss) {
    if (p.stage === 'in') {
      if (ss < PT.entryS) return lerp(p.lat0, apr(), smooth01((ss - p.takeS) / (PT.entryS - p.takeS)));
      if (ss < PT.laneStart) return lerp(apr(), PT.lat, smooth01((ss - PT.entryS) / (PT.laneStart - PT.entryS)));
      if (ss < p.sStall - 30 || p.pass || p.queue) return PT.lat;          // pénalité : on traverse la voie sans s'arrêter ; zone commune pleine : on attend dans la voie
      return lerp(PT.lat, PT.stallLat, smooth01((ss - (p.sStall - Math.min(30, PT.gap * 2.2 + 8))) / Math.min(23, PT.gap * 2.2 + 1)));     // axe de la boîte atteint 7 m avant l'arrêt (plus court quand les boîtes sont serrées)
    }
    if (ss < p.sStall + 21) return lerp(PT.stallLat, PT.lat, smooth01((ss - (p.sStall - 1.5)) / Math.min(14, PT.gap * 1.3 + 3)));          // on braque tout de suite vers la voie
    if (ss < PT.laneEnd) return PT.lat;
    if (ss < PT.exitS) return lerp(PT.lat, apr(), smooth01((ss - PT.laneEnd) / (PT.exitS - PT.laneEnd)));
    return lerp(apr(), Track.HW * 0.5, smooth01((ss - PT.exitS) / 50));
  }
  /* vitesse maximale à cette abscisse : freinage avant la voie (10 m/s²), 60 km/h dans la voie, arrêt précis dans la boîte */
  function speedCap(p, ss) {
    let v = 1e9;
    if (ss < PT.laneStart) v = Math.sqrt(PT.limit * PT.limit + 2 * 6 * (PT.laneStart - ss));     // freinage progressif (6 m/s²) : ceux qui suivent ont le temps de réagir
    else if (ss < PT.laneEnd) v = PT.limit;
    if (p.stage === 'in' && !p.pass) { const d = p.sStall - ss; if (d < 60) v = Math.min(v, Math.sqrt(2 * 5 * Math.max(d - 0.3, 0)) + 0.3); }
    return v;
  }
  return { stallS, stallOf, targetLat, speedCap };
})();

