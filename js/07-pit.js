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
  const PT = CFG.pit, PER = 8, MAXC = CFG.race.maxCars, NP = 36, NW = 8;
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), ZAX = new THREE.Vector3(0, 0, 1), YAX = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const mk = (geo, n, mat) => { const im = new THREE.InstancedMesh(geo, mat || new THREE.MeshLambertMaterial({ color: 0xffffff }), n); im.frustumCulled = false; for (let i = 0; i < n; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, col.setRGB(1, 1, 1)); } return im; };
  /* les mécaniciens eux-mêmes : personnages articulés communs (06c-figures.js), à partir de FB */
  const FB = Fig.RANGES.pit[0];
  const wheels = mk(Fig.wheelGeo(), MAXC * NW, Fig.mat);          // roues portées (vieille et neuve)
  const props = mk(new THREE.BoxGeometry(1, 1, 1), MAXC * NP);                                                 // leviers de cric et crics (0–3), tuyau (4–5), pistolets (6–9), manche de la sucette (10), ailerons changés (11–14 : vieux et neuf, avant puis arrière), tuyaux d'air (15–30 : quatre par pistolet), poignées des crics (31–32), bec du ravitailleur (33–35)
  const discs = mk(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 18).rotateX(Math.PI / 2), MAXC);               // panneau de la sucette
  const guns = mk(Fig.gunGeo(), MAXC * 4, Fig.mat), jacks = mk(Fig.jackGeo(), MAXC * 2, Fig.mat);          // pistolets et crics
  const ALL = [wheels, props, discs, guns, jacks];
  const mX = new THREE.Matrix4(), mO = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), sc = new THREE.Vector3(), fr = {};
  const cars = new Array(MAXC).fill(null);
  /* le matériel (roues, crics, sucette) des boîtes occupées est rangé à la suite : une seule boîte au bout de la voie ne fait plus dessiner toutes les autres */
  const gear = new Array(MAXC).fill(-1), gearOf = (stall) => { let g = gear.indexOf(stall); if (g < 0) { g = gear.indexOf(-1); gear[g] = stall; } return g; };
  /* après l'arrêt, l'équipe regagne le muret en courant (avant : elle disparaissait d'un coup) : dernière place de chacun, départs en cours */
  const LAST = new Float32Array(MAXC * PER * 4), back = new Map();
  /* [rôle, avant/arrière, côté muret (+1) ou côté voie (−1)] — les premiers servent d'abord :
     0 changeur de roue · 1 cric · 2 ravitailleur (ou nettoyeur) · 3 sucette */
  const ROLES = [[0, 1, 1], [0, -1, 1], [1, 1, 0], [2, 0, 0], [0, 1, -1], [0, -1, -1], [1, -1, 0], [3, 0, 0]];
  const ss = smooth01;
  let dirty = true;
  /* silhouette : hanche en (x, y, z), orientation, buste penché, jambes et bras (angles autour de l'axe des épaules) */
  const PO = {}; let accC = 0x1b2130, brC = -1, bandC = 0x17181b;          // seconde couleur et marque de l'équipe qu'on dessine, bande de gomme de ses roues
  function pose(i, x, y, z, yaw, hip, lean, lL, lR, aL, aR, suit, helm, kL, kR, eL, eR) {
    PO.x = x; PO.y = y; PO.z = z; PO.yaw = yaw; PO.hip = hip; PO.lean = lean; PO.lL = lL; PO.lR = lR; PO.aL = aL; PO.aR = aR; PO.suit = suit; PO.pants = suit === 0xd9dde3 ? suit : dark(suit); PO.helm = helm;
    PO.acc = accC; PO.br = brC; PO.kL = kL; PO.kR = kR; PO.eL = eL; PO.eR = eR; PO.skin = undefined; PO.hL = HL; PO.hR = HR; PO.plant = true; if (KN > 0) Fig.kneel(PO, KN); Fig.set(FB + i, PO); HL = HR = null; KN = 0;
    LAST[i * 4] = x; LAST[i * 4 + 1] = y; LAST[i * 4 + 2] = z; LAST[i * 4 + 3] = yaw;
  }
  /* pour la prochaine pose : où vont les mains (points du monde) et combien il est à genoux ; remis à zéro après */
  let HL = null, HR = null, KN = 0; const hold = (l, r, k) => { HL = l; HR = r; KN = k || 0; };
  const darkC = new THREE.Color(), dark = (hex) => darkC.setHex(hex).multiplyScalar(0.55).getHex();          // pantalon de la combinaison : la couleur de l'équipe, plus sombre
  function off(i) { Fig.off(FB + i); }
  function stick(im, i, ax, ay, az, bx, by, bz, t, hex) {
    v.set(bx - ax, by - ay, bz - az); const len = v.length(); if (len < 1e-3) { im.setMatrixAt(i, ZERO); return; }
    q.setFromUnitVectors(ZAX, v.multiplyScalar(1 / len)); mO.compose(v2.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), q, sc.set(t, t, len)); im.setMatrixAt(i, mO); im.setColorAt(i, col.setHex(hex));
  }
  function wheel(i, x, y, z, yaw, k, flat) {          // flat : de debout (0) à couchée (1)
    q.setFromAxisAngle(YAX, yaw); mO.compose(v.set(x, y, z), q, sc.set(k, k, k));
    if (flat) mO.multiply(mX.makeRotationZ(flat * Math.PI / 2));
    wheels.setMatrixAt(i, mO); wheels.setColorAt(i, col.setHex(bandC));
  }
  /* allure : marche / course (jambes et bras en opposition), à genoux, debout prêt */
  const RUN = (ph, a) => [Math.sin(ph) * a, -Math.sin(ph) * a, -Math.sin(ph) * a * 0.9, Math.sin(ph) * a * 0.9];
  /* t ≥ 0 : arrêt en cours depuis t secondes ; t < 0 : la voiture arrive (d = distance restante), l'équipe se tient prête */
  /* où se branche le ravitailleur : un point pris sur la vraie carrosserie, vers l'arrière, côté muret (avant : dans le vide, à un mètre d'une monoplace) */
  const BOU = new Map(), RC = new THREE.Raycaster(), RM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  function bouche(car, sd, wb, hw) {
    const key = (car.kind || '') + '|' + (car.mdl || 0) + '|' + sd; let b = BOU.get(key); if (b) return b; b = { ds: -wb * 0.35, l: hw, y: 0.85 }; let best = -9;
    if (car.restPos || car.geo) { const m = new THREE.Mesh(car.geo, RM); m.updateMatrixWorld(true); for (const k of [0.35, 0.28, 0.2]) for (let y = 0.95; y > 0.34; y -= 0.06) { RC.set(v.set(sd * (hw + 1), y, -wb * k), v2.set(-sd, 0, 0)); RC.far = hw + 1; const h = RC.intersectObject(m, false)[0]; if (!h) continue; const l = Math.abs(h.point.x), n = l - 0.8 * Math.abs(y - 0.85) + 0.1 * k; if (n > best) { best = n; b = { ds: -wb * k, l, y }; } } }
    BOU.set(key, b); return b;
  }
  function draw(stall, car, t, d) {
    if (stall < 0 || stall >= MAXC || !car) return;
    cars[stall] = car; back.delete(stall); accC = car.accent != null ? car.accent : 0x1b2130; brC = (car.spo || [-1])[0]; { const D = car.kind === 'f1' ? { id: 'gp' } : car.kind === 'fs' ? { id: 'fesp' } : car.kind === 'indy' ? { id: 'indy' } : null; bandC = D ? parseInt(String(Tyres.info(car.comp | 0, D).col).replace('#', ''), 16) || 0x17181b : 0x17181b; }
    const gs = gearOf(stall);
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
    const suit = car.color != null ? car.color : 0x3b6fd8, helm = Proches.helm(), rel = !wait && t >= D - 0.32;
    const pi = gs * NP, wi = gs * NW, run = (tt) => (wait ? 0 : 1 - ss((tt - 0.05) / t0));
    for (let k = 0; k < NP; k++) props.setMatrixAt(pi + k, ZERO);
    for (let k = 0; k < NW; k++) wheels.setMatrixAt(wi + k, ZERO);
    discs.setMatrixAt(gs, ZERO);
    for (let k = 0; k < 4; k++) guns.setMatrixAt(gs * 4 + k, ZERO); for (let k = 0; k < 2; k++) jacks.setMatrixAt(gs * 2 + k, ZERO);
    let wN = 0, wOff = 0;
    for (let j = 0; j < PER; j++) {
      const i = stall * PER + j; if (j >= n) { off(i); continue; }
      const [role, sS, sL] = ROLES[j], bob = Math.sin((t < 0 ? -d * 0.4 : t) * 9 + j * 1.7);
      if (role === 0) {          // changeur de roue
        const both = nT === 4 && n < 5 && sL > 0, mine = nT === 4 || (nT === 2 && sL > 0) || (car.flat && sL > 0);
        const hubDs = sS * wb / 2, side = (u) => (both && u > 0.5 ? -1 : 1) * sL;
        /* la vraie roue de la voiture : sa place, son rayon et sa face, pour que l'outil et les mains tombent dessus */
        const wOf = (sl) => { let b = null, n = -1; (car.wheels || []).forEach((w, k) => { if (Math.sign(w.x) === sl && w.z * sS > 0 && (!b || Math.abs(w.z) > Math.abs(b.z))) { b = w; n = k; } }); return b ? { n, ds: b.z, y: b.y, l: Math.abs(b.x) } : { n: -1, ds: hubDs, y: 0.33 * wk, l: hw - 0.04 }; };
        const pres = (w) => w.l + 0.7 + 0.16 * clamp((w.y - 0.14) / 0.16, 0, 1), wx = (sl) => { const w = wOf(sl); return X(w.ds + sS * 0.12, sl * pres(w)); }, wz = (sl) => { const w = wOf(sl); return Z(w.ds + sS * 0.12, sl * pres(w)); };          // petite roue de kart : il s'agenouille plus près
        const hx = (sl) => X(hubDs, sl * (hw - 0.1)), hz = (sl) => Z(hubDs, sl * (hw - 0.1));
        const couchee = (w, sl, k) => { const rk = w.y / 0.33; wheel(k, X(w.ds + sS * 0.95, sl * (w.l + 0.99)), gy + 0.135 * rk, Z(w.ds + sS * 0.95, sl * (w.l + 0.99)), f.th, rk, 1); };
        const waitX = X(hubDs + sS * 0.3, sL > 0 ? wallDl : wallDl - 0.9), waitZ = Z(hubDs + sS * 0.3, sL > 0 ? wallDl : wallDl - 0.9);
        if (wait) { pose(i, waitX, gy, waitZ, yawTo(waitX, waitZ, ox, oz), 0.86 - 0.04 * Math.max(0, bob), 0.12, -0.15, 0.15, -0.5, -0.5, suit, helm); continue; }
        if (!mine || t > t1 + 0.35) {          // en attente (pas sa roue) ou fini : un pas en arrière, puis aide aux réparations s'il en reste
          const sE = both && t > t1 ? -sL : sL, rep = dmg > 8 && t > t1 + 0.35 && t < D - 0.4 && sE > 0;          // sE : le côté où il a fini
          const bds = sE < 0 && sS > 0 ? 0 : hubDs - sS * 0.25, bdl = sE * (sE < 0 && sS > 0 ? hw + 0.95 : hw + 1.25);          // côté voie, celui de l'avant s'écarte le long de la voiture : la sortie reste libre
          const bx = rep ? X(sS * (hl - 0.25), sE * (hw + 0.5)) : X(bds, bdl), bz = rep ? Z(sS * (hl - 0.25), sE * (hw + 0.5)) : Z(bds, bdl);
          if (!mine && !rep) { pose(i, waitX, gy, waitZ, yawTo(waitX, waitZ, ox, oz), 0.88, 0.05, -0.03, 0.03, -0.35, -0.35, suit, helm, undefined, undefined, 1.5, 1.5); continue; }          // pas sa roue : il reste au muret (avant : il courait se planter côté voie, les bras ballants)
          const r = run(t), x = lerp(bx, waitX, r), z = lerp(bz, waitZ, r), R4 = RUN(t * 14, 0.7 * r);
          if (mine) { couchee(wOf(sE), sE, wi + wN); if (both) couchee(wOf(-sE), -sE, wi + 4 + j); wN += 2; }          // les vieilles roues restent par terre jusqu'au départ (avant : elles disparaissaient)
          if (rep) hold([X(sS * (hl - 0.2), sE * (hw - 0.12)), gy + 0.42 + 0.05 * bob, Z(sS * (hl - 0.2), sE * (hw - 0.12))], [X(sS * (hl - 0.45), sE * (hw - 0.05)), gy + 0.5 - 0.05 * bob, Z(sS * (hl - 0.45), sE * (hw - 0.05))], 1); if (rep) pose(i, x, gy, z, yawTo(x, z, X(sS * (hl - 0.25), 0), Z(sS * (hl - 0.25), 0)), 0.52, 0.45, -1.0, 0.95, -1.2 + 0.15 * bob, -1.1 - 0.15 * bob, suit, helm);
          else pose(i, x, gy, z, yawTo(x, z, ox, oz), 0.88, 0.05, R4[0], R4[1], R4[2] - 0.1, R4[3] - 0.1, suit, helm);
          continue;
        }
        const u = clamp((t - t0) / (t1 - t0), 0, 1), sl = side(u), uu = both ? (u >= 1 ? 1 : (u % 0.5) * 2) : u;
        const r = sl < 0 && !both && !wait ? 1 - ss((t - 0.05) / 0.5) : run(t); let x = lerp(wx(sl), waitX, r), z = lerp(wz(sl), waitZ, r);
        if (sl < 0 && !both && r > 0) { const via = Math.min(1, 2.6 * Math.sin(clamp((r - 0.12) / 0.76, 0, 1) * Math.PI)) * (hl + (n > 2 ? 1.75 : 0.75) - Math.abs(hubDs)); x += FX * sS * via; z += FZ * sS * via; }          // côté voie : il contourne le nez ou l'arrière et passe au large du cric (avant : il traversait la voiture)
        if (both && u > 0.45 && u < 0.55) { const k = ss((u - 0.45) / 0.1); x = lerp(wx(sL), wx(-sL), k); z = lerp(wz(sL), wz(-sL), k); const via = Math.sin(k * Math.PI) * (hl + 0.8 - Math.abs(hubDs)); x += FX * sS * via; z += FZ * sS * via; }
        if (both && u > 0.5) couchee(wOf(sL), sL, wi + 4 + j);
        const move = both && u > 0.45 && u < 0.55, go = r >= 0.05 || move, loin = sl < 0 && !both, kneel = r > (loin ? 0.12 : 0.3) || move ? 0 : ss(loin ? (0.12 - r) / 0.1 : (0.3 - r) / 0.2) * (1 - ss((uu - 0.91) / 0.09)), R4 = RUN(t * 14, move ? 0.6 : 0.7 * r),          // go : il court, le pistolet à la main
          w = wOf(sl), WX = (ds, l) => X(ds, sl * l), WZ = (ds, l) => Z(ds, sl * l), yaw = yawTo(x, z, WX(w.ds, 0), WZ(w.ds, 0)), rk = w.y / 0.33;
        /* 0 à 0,15 : il desserre ; 0,15 à 0,42 : il tire la vieille roue et la couche derrière lui ; 0,38 à 0,62 : la neuve ; 0,62 à 0,88 : il resserre */
        const g = r < (loin ? 0.05 : 0.2) ? Math.max(1 - ss((uu - 0.13) / 0.05), ss((uu - 0.6) / 0.05) * (1 - ss((uu - 0.86) / 0.04))) : 0, on = uu < 0.13 || (uu > 0.66 && uu < 0.87), gl = w.l + 0.012 + 0.215 + 0.06 * (1 - (on ? 1 : 0));
        const gx = lerp(WX(w.ds + sS * 0.5, w.l + 0.4), WX(w.ds, gl), g), gy0 = lerp(gy + 0.05, gy + w.y, g), gz = lerp(WZ(w.ds + sS * 0.5, w.l + 0.4), WZ(w.ds, gl), g), gyaw = yawTo(WX(w.ds, 1), WZ(w.ds, 1), WX(w.ds, 0), WZ(w.ds, 0)), sg = Math.sin(gyaw), cg = Math.cos(gyaw), onG = (a, b, c) => [gx + cg * a + sg * c, gy0 + b, gz - sg * a + cg * c];
        const oK = ss((uu - 0.15) / 0.13), oS = ss((uu - 0.28) / 0.14), nK = ss((uu - 0.4) / 0.2), oDs = w.ds + sS * 0.95 * oS, oL = w.l - 0.13 + 0.42 * oK + 0.7 * oS, oY = lerp(w.y, 0.135 * rk, oS), nDs = w.ds - sS * 0.75 * (1 - nK), nL = w.l - 0.13 + 0.62 * (1 - nK);
        if (kneel > 0.5 && !go) { const rim = (ds, l, y, sd) => [WX(ds + sd * 0.3 * rk, l + 0.05), gy + y, WZ(ds + sd * 0.3 * rk, l + 0.05)]; const h0 = [onG(-0.01, -0.05, 0.05), onG(0, -0.09, -0.026)], h1 = uu < 0.4 ? [rim(oDs, oL, oY, sl), rim(oDs, oL, oY, -sl)] : [rim(nDs, nL, w.y, sl), rim(nDs, nL, w.y, -sl)], m = g > 0.5 ? h0 : h1; hold(m[0], m[1], kneel); }
        else if (kneel > 0) hold(null, null, kneel);
        pose(i, x, gy, z, yaw, 0.88, clamp(0.95 + (0.33 - w.y) * 1.7, 0.5, 1.35) * kneel, R4[0], R4[1], R4[2], R4[3], suit, helm);
        if (go && wN + 2 <= NW) { Fig.hand(FB + i, 1, v); q.setFromAxisAngle(YAX, yaw); mO.compose(v, q, sc.set(1, 1, 1)); mO.multiply(mX.makeRotationX(0.9)).multiply(mX.makeTranslation(0, 0.09, 0.026)); guns.setMatrixAt(gs * 4 + (wN >> 1), mO); guns.setColorAt(gs * 4 + (wN >> 1), col.setRGB(1, 1, 1)); wN += 2; }
        else if (wN + 2 <= NW) {
          if (uu > 0.15) wheel(wi + wN, WX(oDs, oL), gy + oY, WZ(oDs, oL), f.th, rk, oS);
          if (uu < 0.62) wheel(wi + wN + 1, WX(nDs, nL), gy + w.y, WZ(nDs, nL), f.th, rk, 0);
          if (w.n >= 0 && uu > 0.15 && uu < 0.62) wOff |= 1 << w.n;          // la roue démontée n'est plus sur la voiture
          const gi = wN >> 1; q.setFromAxisAngle(YAX, gyaw); mO.compose(v.set(gx, gy0, gz), q, sc.set(1, 1, 1)); if (g < 1) mO.multiply(mX.makeRotationZ((1 - g) * 1.5)); guns.setMatrixAt(gs * 4 + gi, mO); guns.setColorAt(gs * 4 + gi, col.setRGB(1, 1, 1));
          /* son tuyau : du pied du pistolet au sol, puis au muret (côté voie : en passant devant ou derrière la voiture) */
          const P0 = g < 0.5 ? [gx, gy0, gz] : onG(0, -0.2, -0.036), far = sS * (hl + 0.75), H = [P0, [WX(w.ds + sS * 0.35, w.l + 0.55), gy + 0.02, WZ(w.ds + sS * 0.35, w.l + 0.55)]]; if (sl < 0) H.push([X(far, -(hw + 0.3)), gy + 0.02, Z(far, -(hw + 0.3))]); H.push([X(sl < 0 ? far : hubDs + sS * 0.6, wallDl), gy + 0.02, Z(sl < 0 ? far : hubDs + sS * 0.6, wallDl)], [X(sl < 0 ? far : hubDs + sS * 0.6, wallDl + 0.4), gy + 0.8, Z(sl < 0 ? far : hubDs + sS * 0.6, wallDl + 0.4)]);
          for (let a = 0; a + 1 < H.length; a++) stick(props, pi + 15 + gi * 4 + a, ...H[a], ...H[a + 1], 0.022, 0xe06a10);
          wN += 2;
        }
      } else if (role === 1) {          // cric : devant ou derrière, la voiture se soulève
        const waitX = X(sS * (hl + (sS > 0 ? 1.6 : 1.2)), sS > 0 ? 0.2 : wallDl), waitZ = Z(sS * (hl + (sS > 0 ? 1.6 : 1.2)), sS > 0 ? 0.2 : wallDl);
        if (wait) { pose(i, waitX, gy, waitZ, yawTo(waitX, waitZ, ox, oz), 0.86, 0.1, -0.1, 0.1, -0.6, -0.6, suit, helm); continue; }
        const away = !jackOn || t > tDown + 0.12 ? clamp((t - tDown - 0.12) / 0.7, 0, 1) : 0, r = run(t), R4 = RUN(t * 14, 0.7 * Math.max(r, away > 0 && away < 1 ? 0.6 : 0));
        const rec = (sS > 0 && n > 7 ? 1.9 : 0.85) * ss(away / 0.45), jl = wallDl * 0.8 * ss((away - 0.3) / 0.7), x = lerp(X(sS * (hl + 1.05 + rec), jl), waitX, r), z = lerp(Z(sS * (hl + 1.05 + rec), jl), waitZ, r);          // il tire le cric à lui, puis le long du muret
        const push = jackOn ? lift : 0, yaw = yawTo(x, z, x - FX * sS, z - FZ * sS), k = 1 - away, held = jackOn && r < 0.5;          // il garde le cric en main (avant : le cric restait seul au milieu, puis disparaissait)
        /* il tient la barre du cric à deux mains, la baisse pour lever la voiture, puis retire le cric avec lui */
        const bd = sS * (hl + 0.62 + rec), bh = gy + 0.98 - 0.38 * push, B0 = [X(bd, jl), bh, Z(bd, jl)], hd = (sd) => [X(bd, jl + sd * 0.13), bh, Z(bd, jl + sd * 0.13)];
        if (held) hold(hd(sS > 0 ? -1 : 1), hd(sS > 0 ? 1 : -1));
        pose(i, x, gy, z, yaw, 0.88 - 0.1 * push, 0.12 + 0.5 * push, R4[0] - 0.25 * push, R4[1] + 0.2 * push, R4[2], R4[3], suit, helm);
        if (held) {
          const jd = sS * (hl - 0.2 + rec), e = sS > 0 ? 0 : 1; q.setFromAxisAngle(YAX, yaw); mO.compose(v.set(X(jd, jl), gy, Z(jd, jl)), q, sc.set(1, 1 + 0.5 * push * k, 1)); jacks.setMatrixAt(gs * 2 + e, mO); jacks.setColorAt(gs * 2 + e, col.setRGB(1, 1, 1));
          stick(props, pi + e * 2, X(jd + sS * 0.32, jl), gy + 0.12, Z(jd + sS * 0.32, jl), ...B0, 0.032, 0xb8bcc4); stick(props, pi + 31 + e, ...hd(-1.5), ...hd(1.5), 0.036, 0x1d1f24);
        }
      } else if (role === 2) {          // ravitailleur (tuyau depuis la potence du muret) ou, sans ravitaillement, nettoyage de la calandre
        const bo = bouche(car, Math.sign(LX * Math.cos(f.th) - LZ * Math.sin(f.th)) || 1, wb, hw), fDs = bo.ds, fL = Math.max(bo.l + 0.6, hw + 0.3), waitX = X(fDs, wallDl), waitZ = Z(fDs, wallDl);
        if (wait) { pose(i, waitX, gy, waitZ, yawTo(waitX, waitZ, ox, oz), 0.88, 0.05, -0.1, 0.1, refuel ? -1.1 : -0.2, refuel ? -1.1 : -0.2, refuel ? 0xd9dde3 : suit, refuel ? suit : helm); }
        else if (refuel) {
          const on = t > t0 && t < t0 + fuelT, back = t > t0 + fuelT ? ss((t - t0 - fuelT) / 0.3) : 0, r = Math.max(run(t), back);
          const x = lerp(X(fDs, fL), waitX, r), z = lerp(Z(fDs, fL), waitZ, r), R4 = RUN(t * 13, 0.6 * (r > 0 && r < 1 ? 1 : 0));
          const nx = on ? X(fDs, bo.l + 0.01) : x + (X(fDs, 0) - x) * 0.25, nz = on ? Z(fDs, bo.l + 0.01) : z + (Z(fDs, 0) - z) * 0.25, ny = gy + (on ? bo.y : 1.05);
          const gx = X(fDs - 0.6, wallDl + 0.45), gz = Z(fDs - 0.6, wallDl + 0.45);
          const fy = yawTo(x, z, X(fDs, 0), Z(fDs, 0)), fs = Math.sin(fy), fc = Math.cos(fy), al = (a, b, c) => [nx - fs * a + fc * c, ny + b, nz - fc * a - fs * c], tl = al(0.42, 0.1, 0), mx = lerp(tl[0], gx, 0.55), mz = lerp(tl[2], gz, 0.55);          // le bec, tenu à deux mains : une sur la poignée, l'autre dessous
          hold(al(0.1, -0.03, 0.03), al(0.34, 0.12, -0.03)); pose(i, x, gy, z, fy, 0.88, 0.16, R4[0] - 0.12, R4[1] + 0.16, -1.3, -1.15, 0xd9dde3, suit);
          stick(props, pi + 33, nx, ny, nz, ...al(0.2, 0.03, 0), 0.05, 0xb8bcc4); stick(props, pi + 34, ...al(0.16, 0.02, 0), ...tl, 0.09, 0xb3202a); stick(props, pi + 35, ...al(0.24, 0.07, 0), ...al(0.36, 0.14, 0), 0.035, 0x1d1f24);
          stick(props, pi + 4, gx, gy + 3.0, gz, mx, gy + 1.35, mz, 0.06, 0x1d1f24); stick(props, pi + 5, mx, gy + 1.35, mz, ...tl, 0.06, 0x1d1f24);
        } else {
          const r = run(t), cx = X(hl + 0.55, 0.35), cz = Z(hl + 0.55, 0.35), done = t > Math.max(t1, 1.2) ? ss((t - Math.max(t1, 1.2)) / 0.3) : 0, rr = Math.max(r, done);
          const x = lerp(cx, X(hl + 0.9, wallDl * 0.7), rr), z = lerp(cz, Z(hl + 0.9, wallDl * 0.7), rr), R4 = RUN(t * 13, 0.6 * (rr > 0 && rr < 1 ? 1 : 0));
          if (rr < 0.1) hold([X(hl - 0.02, 0.05), gy + 0.5 + 0.05 * bob, Z(hl - 0.02, 0.05)], [X(hl - 0.02, 0.45 + 0.1 * bob), gy + 0.52, Z(hl - 0.02, 0.45 + 0.1 * bob)]);
          pose(i, x, gy, z, yawTo(x, z, ox, oz), 0.88 - 0.1 * (1 - rr), 0.7 * (1 - rr), R4[0] - 0.45 * (1 - rr), R4[1] + 0.35 * (1 - rr), -1.3 + 0.3 * bob * (1 - rr), -1.3 - 0.3 * bob * (1 - rr), suit, helm);
        }
      } else {          // « sucette » : panneau rouge au-dessus du nez, levé (vert) quand c'est fini
        const x = X(hl + 0.95, hw + 0.95), z = Z(hl + 0.95, hw + 0.95), up = rel ? ss((t - (D - 0.32)) / 0.25) : 0;
        const hx0 = x + (X(hl, 0) - x) * 0.18, hz0 = z + (Z(hl, 0) - z) * 0.18, dX = lerp(X(hl - 0.5, 0), x, 0.35 * up), dZ = lerp(Z(hl - 0.5, 0), z, 0.35 * up), dY = gy + 1.25 + 1.3 * up, sl = Math.hypot(dX - hx0, dY - gy - 1.3, dZ - hz0) || 1, on = (d) => [lerp(hx0, dX, d / sl), lerp(gy + 1.3, dY, d / sl), lerp(hz0, dZ, d / sl)];
        hold(on(0.34), on(0.06)); pose(i, x, gy, z, yawTo(x, z, X(hl, 0), Z(hl, 0)), 0.88, 0.05, -0.05, 0.05, -1.35, -1.25, 0xffd23f, helm);
        stick(props, pi + 10, hx0, gy + 1.3, hz0, dX, dY, dZ, 0.05, 0x9aa0a8);
        q.setFromAxisAngle(YAX, f.th); mO.compose(v2.set(dX, dY, dZ), q, sc.set(1, 1, 1)); discs.setMatrixAt(gs, mO); discs.setColorAt(gs, col.setHex(up > 0.4 ? 0x3fd46a : 0xe23b3b));
      }
    }
    if (!wait) swap(car, p, t, D, t1, n, X, Z, gy, hl, wallDl, f.th, suit, helm, pi, yawTo, stall);
    if (!wait && car.pivot) { car.pivot.position.y = Math.max(car._sunk ? -0.05 : 0, 0.075 * wk * lift); car._jk = lift > 0; }
    car._whOff = wOff; dirty = true;
  }
  /* changement de pièces (05o-pieces.js) : aileron, lame ou pare-chocs trop abîmé ou perdu. Après les roues, un changeur dévisse la pièce
     abîmée et l'emporte vers le muret ; un autre attendait au muret avec la neuve : il l'apporte, la pose, et les deux la fixent à genoux.
     La vraie pièce de la voiture disparaît quand on la retire et revient, neuve, quand on la pose (la même que celle qui était portée). */
  function boxAt(k, x, y, z, yaw, b, hex) { q.setFromAxisAngle(YAX, yaw); mO.compose(v2.set(x, y, z), q, sc.set(b.sx, b.sy, b.sz)); props.setMatrixAt(k, mO); props.setColorAt(k, col.setHex(hex)); }
  function swap(car, p, t, D, t1, n, X, Z, gy, hl, wallDl, th, suit, helm, pi, yawTo, stall) {
    const chg = PitCrew.partsOf(car); if (!chg.length) return;
    const ta = Math.min(t1 + 0.35, D * 0.45), tb = Math.max(ta + 1.2, D - 0.45), W = p.wing || (p.wing = {});
    for (const which of ['fw', 'rw']) {
      if (!chg.includes(which)) continue;
      const sS = which === 'fw' ? 1 : -1, id = which === 'fw' ? PART.splitter : PART.wing, B = Pieces.partBox(car, id); if (!B) continue;
      const st = W[which] || (W[which] = { had: !(car.lost & (1 << id)), off: false, fit: false }), hex = car.color != null ? car.color : 0xdddddd;
      const jA = which === 'fw' ? 0 : 1, one = n < 6, jB = one ? jA : jA + 4, iA = stall * PER + jA, iB = stall * PER + jB;
      if (jA >= n) continue;
      const u = clamp((t - ta) / (tb - ta), 0, 1), ds0 = B.cz, py = gy + B.cy, R = (tt, a) => RUN(tt * 13, a);
      /* à genoux devant la pièce : les mains sur ses fixations */
      const atPiece = (x, z, sg, k) => { const dx = X(ds0, 0) - x, dz = Z(ds0, 0) - z, d = Math.hypot(dx, dz) || 1, a = Math.min(d, 0.62) / d, w = 0.05 * Math.sin(t * 9); hold([x + dx * a + dz / d * 0.14, Math.min(py, gy + 0.9) + w, z + dz * a - dx / d * 0.14], [x + dx * a - dz / d * 0.14, Math.min(py, gy + 0.9) - w, z + dz * a + dx / d * 0.14], k); };
      const side = Math.max(0.55, B.sx * 0.5 + 0.35), nose = [ds0 + sS * 0.15, side], drop = [sS * (hl + 0.4), wallDl - 0.35], pick = [sS * (hl + 1.1), wallDl - 0.25];
      const lerp2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
      const near = (pt) => [X(pt[0], pt[1]), Z(pt[0], pt[1])];
      /* phases : seul, le même mécanicien enchaîne retrait (0 à 0,45) et pose (0,5 à 1) ; à deux, ils travaillent en même temps */
      const uA = one ? clamp(u / 0.45, 0, 1) : clamp(u / 0.5, 0, 1), uB = one ? clamp((u - 0.5) / 0.5, 0, 1) : clamp((u - 0.25) / 0.75, 0, 1);
      if (t < ta) {          // pendant les roues : la pièce neuve attend contre le muret
        const [x, z] = near(pick); boxAt(pi + 12, x, gy + 0.05 + B.sy / 2, z, th, B, hex); continue;
      }
      // retrait : à genoux devant la pièce (0–0,3), il la soulève et l'emporte (0,3–0,75), la pose au sol près du muret
      if (st.had && (!one || u < 0.5)) {
        if (uA >= 0.3 && !st.off) { st.off = true; Mech.hidePart(car, id); }
        let pos, carry = 0, kneel = 0;
        if (uA < 0.3) { pos = nose; kneel = ss(uA / 0.1); }
        else if (uA < 0.75) { pos = lerp2(nose, drop, ss((uA - 0.3) / 0.45)); carry = 1; }
        else pos = drop;
        const [x, z] = near(pos), yaw = carry ? yawTo(x, z, ...near(drop)) : yawTo(x, z, X(ds0, 0), Z(ds0, 0)), G4 = R(t, carry ? 0.6 : 0), px = Math.sin(yaw), pz = Math.cos(yaw), hw0 = Math.min(0.34, B.sx * 0.45); if (kneel) hold(null, null, kneel); if (kneel > 0.5) atPiece(x, z, 1, kneel); else if (carry && st.off) hold([x + px * 0.42 + pz * hw0, gy + 0.96, z + pz * 0.42 - px * hw0], [x + px * 0.42 - pz * hw0, gy + 0.96, z + pz * 0.42 + px * hw0]);
        if (kneel) pose(iA, x, gy, z, yaw, 0.86 - 0.3 * kneel, 0.35 * kneel, -0.95 * kneel, 0.9 * kneel, -1.25, -1.15, suit, helm);
        else pose(iA, x, gy, z, yaw, 0.86, carry ? 0.12 : 0.05, G4[0], G4[1], carry ? -1.05 : G4[2], carry ? -1.05 : G4[3], suit, helm, undefined, undefined, carry ? 0.9 : undefined, carry ? 0.9 : undefined);
        if (st.off) {          // la vieille pièce : dans les mains, puis au sol
          if (uA < 0.75) boxAt(pi + 11, x + Math.sin(yaw) * 0.42, gy + 0.98, z + Math.cos(yaw) * 0.42, yaw, B, hex);
          else { const [dx, dz] = near(drop); boxAt(pi + 11, dx, gy + 0.05 + B.sy / 2, dz, th + 0.3, B, 0x5a5e66); }
        }
      } else if (st.off) { const [dx, dz] = near(drop); boxAt(pi + 11, dx, gy + 0.05 + B.sy / 2, dz, th + 0.3, B, 0x5a5e66); }
      // pose : il prend la neuve au muret (0–0,2), l'apporte (0,2–0,55), la présente et l'emboîte (0,55–0,75), puis la fixe à genoux
      if (one && u < 0.5) { if (!st.fit) { const [x, z] = near(pick); boxAt(pi + 12, x, gy + 0.05 + B.sy / 2, z, th, B, hex); } continue; }
      if (uB >= 0.72 && !st.fit) { st.fit = true; Pieces.restorePart(car, id); }
      let pos, carry = 0, kneel = 0, lower = 0;
      if (uB < 0.2) { pos = pick; carry = ss(uB / 0.2); }
      else if (uB < 0.55) { pos = lerp2(pick, nose, ss((uB - 0.2) / 0.35)); carry = 1; }
      else if (uB < 0.75) { pos = nose; lower = ss((uB - 0.55) / 0.2); }
      else { pos = nose; kneel = 1; }
      const [x, z] = near(pos), walking = uB > 0.2 && uB < 0.55, yaw = walking ? yawTo(x, z, ...near(nose)) : yawTo(x, z, X(ds0, 0), Z(ds0, 0)), G4 = R(t + 0.4, walking ? 0.6 : 0), qx = Math.sin(yaw), qz = Math.cos(yaw), hw1 = Math.min(0.34, B.sx * 0.45); if (kneel) atPiece(x, z, 1, 1); else if (carry > 0.6 && uB < 0.72) { const h = lerp(gy + 0.96, Math.max(py, gy + 0.35), lower); hold([x + qx * 0.42 + qz * hw1, h, z + qz * 0.42 - qx * hw1], [x + qx * 0.42 - qz * hw1, h, z + qz * 0.42 + qx * hw1]); }
      if (kneel) pose(iB, x, gy, z, yaw, 0.56, 0.35, -0.95, 0.9, -1.3 + 0.12 * Math.sin(t * 9), -1.15, suit, helm);
      else pose(iB, x, gy, z, yaw, 0.86 - 0.22 * lower, 0.1 + 0.45 * lower, G4[0], G4[1], -1.05 + 0.1 * lower, -1.05 + 0.1 * lower, suit, helm, undefined, undefined, 0.9 - 0.5 * lower, 0.9 - 0.5 * lower);
      if (!st.fit) {          // la neuve : dans les mains, puis descendue à sa place
        const hx = x + Math.sin(yaw) * 0.42, hz = z + Math.cos(yaw) * 0.42, cx = X(ds0, 0), cz = Z(ds0, 0);
        if (carry < 1 && uB < 0.2) { const [wx, wz] = near(pick); boxAt(pi + 12, lerp(wx, hx, carry), lerp(gy + 0.05 + B.sy / 2, gy + 0.98, carry), lerp(wz, hz, carry), lerp(th, yaw, carry), B, hex); }
        else boxAt(pi + 12, lerp(hx, cx, lower), lerp(gy + 0.98, py, lower), lerp(hz, cz, lower), lerp(yaw, th, lower), B, hex);
      }
      if (!one && st.had && u >= 0.5 && jA < n) {          // le premier revient aider à fixer, de l'autre côté
        const [x2, z2] = near([nose[0], -nose[1]]); atPiece(x2, z2, -1, 1); pose(iA, x2, gy, z2, yawTo(x2, z2, X(ds0, 0), Z(ds0, 0)), 0.56, 0.35, -0.95, 0.9, -1.2, -1.3 + 0.12 * Math.sin(t * 9 + 1), suit, helm);
      }
    }
  }
  function show(stall, car, t) { draw(stall, car, Math.max(0, t), 0); }
  function ready(stall, car, d) { draw(stall, car, -1, d); }
  function hide(stall) {
    if (stall < 0 || stall >= MAXC) return;
    back.delete(stall); for (let j = 0; j < PER; j++) off(stall * PER + j);
    clearGear(stall);
  }
  function clearGear(stall) {
    const gs = gear.indexOf(stall);
    if (gs >= 0) { for (let k = 0; k < NP; k++) props.setMatrixAt(gs * NP + k, ZERO); for (let k = 0; k < NW; k++) wheels.setMatrixAt(gs * NW + k, ZERO); discs.setMatrixAt(gs, ZERO); for (let k = 0; k < 4; k++) guns.setMatrixAt(gs * 4 + k, ZERO); for (let k = 0; k < 2; k++) jacks.setMatrixAt(gs * 2 + k, ZERO); gear[gs] = -1; }
    const c = cars[stall]; if (c) c._whOff = 0; if (c && c._jk && c.pivot) { c.pivot.position.y = c._sunk ? -0.05 : 0; c._jk = false; } cars[stall] = null;
    dirty = true;
  }
  /* fin de l'arrêt : le matériel est rangé, les mécaniciens repartent en courant ; ceux du côté de la voie laissent d'abord passer la voiture */
  function leave(stall, car) {
    if (stall < 0 || stall >= MAXC) return; if (!cars[stall]) { hide(stall); return; }
    clearGear(stall); const n = clamp(PT.crew || 6, 1, PER), f = Track.frame(PT.stall0 + PT.gap * stall, fr), to = [];
    for (let j = 0; j < n; j++) {
      const i = stall * PER + j, x = LAST[i * 4], z = LAST[i * 4 + 2], ds = (x - f.x) * Math.sin(f.th) + (z - f.z) * Math.cos(f.th), dl = (x - f.x) * f.lx + (z - f.z) * f.lz;
      const wl = PT.eqIn - 0.45, wds = clamp(ds, -PT.gap * 0.42, PT.gap * 0.42), wx = f.x + Math.sin(f.th) * wds + f.lx * wl, wz = f.z + Math.cos(f.th) * wds + f.lz * wl;
      to.push({ x, y: LAST[i * 4 + 1], z, yaw: LAST[i * 4 + 3], wx, wz, d: Math.hypot(wx - x, wz - z), wait: dl < PT.stallLat - 0.3 ? 1.5 : 0.35 + j * 0.09 });
    }
    back.set(stall, { t: 0, to, suit: car && car.color != null ? car.color : 0x3b6fd8, acc: car && car.accent != null ? car.accent : 0x1b2130, br: car && car.spo ? car.spo[0] : -1 });
  }
  function step(dt) {
    for (const [stall, b] of back) {
      b.t += dt; accC = b.acc; brC = b.br; let busy = false;
      b.to.forEach((m, j) => {
        const i = stall * PER + j, k = b.t - m.wait, u = m.d > 0.05 ? k * 4.4 / m.d : 1; if (m.fini) return; busy = true;
        const suit = j === 7 ? 0xffd23f : b.suit;
        if (k < 0) { const g = j % 3 === 0; pose(i, m.x, m.y, m.z, m.yaw, 0.88, 0.04, -0.06, 0.06, g ? -2.9 + Math.sin(b.t * 11) * 0.2 : -0.2, -0.2, suit, Proches.helm()); }          // un sur trois lève le poing vers la voiture
        else if (u < 1) { const R4 = RUN(b.t * 13 + j, 0.75), x = lerp(m.x, m.wx, u), z = lerp(m.z, m.wz, u); pose(i, x, m.y, z, Math.atan2(m.wx - m.x, m.wz - m.z), 0.87, 0.14, R4[0], R4[1], R4[2], R4[3], suit, Proches.helm()); }
        else { m.fini = true; off(i); }
      });
      if (!busy) back.delete(stall);
    }
  }
  /* audit 6 : on ne dessine que jusqu'à la dernière boîte occupée (avant : 240 mécaniciens invisibles, soit 47 000 triangles, même au niveau graphique le plus bas) */
  const PER_INST = new Map([[wheels, NW], [props, NP], [discs, 1], [guns, 4], [jacks, 2]]);
  function flush() {
    Fig.flush();
    if (!dirty) return; dirty = false;
    let top = MAXC - 1; while (top >= 0 && gear[top] < 0) top--;
    for (const im of ALL) { im.count = (top + 1) * PER_INST.get(im); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }
  function clear() { for (let k = 0; k < MAXC; k++) hide(k); flush(); }
  return { add(scene) { for (const im of ALL) scene.add(im); Fig.add(scene); }, show, ready, hide, leave, step, flush, clear, tyresOf: () => 4, partsOf: (car) => Pieces.toChange(car), get guns() { return guns; }, get props() { return props; }, rang: (s) => gear.indexOf(s) * NP };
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

