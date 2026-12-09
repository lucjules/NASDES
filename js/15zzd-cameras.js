'use strict';
/* =====================================================================
   15zzd. CAMÉRAS (plan 2027 · lot 13 · 07-interface-son-camera.md §3)
   - Régie télé : pas de plan de moins de 2 s quand la voiture reste visible, une ligne de vue vérifiée à chaque image,
     et l'hélicoptère ou une caméra embarquée quand aucun poste ne voit la voiture (tunnels).
   - Poursuite : distance et hauteur à la taille de la voiture (kart, monster truck…), légère inclinaison en virage.
   - Cockpit : la tête tourne vers l'intérieur du virage (±12° au plus) et bouge sous les g (ressort lent).
   ===================================================================== */
{
  const G = Game;

  /* ---------- régie télé ----------
     Avant (15zk, audit 7) : la ligne de vue d'un poste était mesurée une fois par tranche de 30 m de piste ; un plan pouvait
     durer 0,1 s ; quand aucun poste ne voyait la voiture, l'hélicoptère prenait le relais, même dans un tunnel.
     Mesuré (lancer de rayons, 90 s de course) : voiture cachée 15,6 % du temps au Viaduc des Gorges, 6,6 % au Quartier des
     Halles, 6,8 % à la Boucle Sauvage ; jusqu'à 13 plans de moins de 2 s en 90 s. */
  const RC = new THREE.Raycaster(), VA = new THREE.Vector3(), VB = new THREE.Vector3(), BK = 10, seen = new Map();
  let statics = null, staticsOf = null, budget = 0;
  const staticList = () => {
    const env = G.envGroup; if (statics && staticsOf === env) return statics;
    statics = []; staticsOf = env; seen.clear();
    if (env) env.traverseVisible((o) => { if (!o.isMesh || !o.geometry) return; const m = o.material; if (m && !Array.isArray(m) && (m.depthWrite === false || (m.transparent && m.opacity < 0.6))) return; statics.push(o); });
    return statics;
  };
  /* un rayon de P vers la voiture (décalé de o mètres sur le côté) est-il coupé par le décor ? */
  const cut = (P, car, o) => {
    const dx = car.x - P.x, dz = car.z - P.z, l = Math.hypot(dx, dz) || 1;
    VA.set(P.x, P.y, P.z); VB.set(car.x - dz / l * o, car.y + 1, car.z + dx / l * o).sub(VA);
    const L = VB.length(); if (L < 4) return false;
    RC.set(VA, VB.divideScalar(L)); RC.near = 1.5; RC.far = L - 3; return RC.intersectObjects(staticList(), false).length > 0;
  };
  /* cachée = le centre et un côté coupés (un fil ou un poteau fin au loin ne coupe qu'un rayon : il reste à l'image) */
  const hidden = (P, car) => cut(P, car, 0) && (cut(P, car, 1) || cut(P, car, -1));
  /* ligne de vue d'un poste vers la voiture placée à l'abscisse s (même écart latéral), gardée par tranche de 10 m
     (null : pas encore mesurée et plus de budget dans cette image) */
  const FS = {}, Q = { x: 0, y: 0, z: 0 };
  const sees = (ni, ai, car, s) => {
    const T = Track.total, b = Math.floor((((s % T) + T) % T) / BK), k = (ni * 4 + ai) * 100000 + b;
    if (seen.has(k)) return seen.get(k);
    if (budget <= 0) return null; budget--;
    let tgt = car;
    if (Math.abs(Track.wrapDelta(s, car.pj.s)) > 1) { Track.frame(s, FS); const lat = car.pj.lat || 0, rel = Track.hasRelief || Track.bridge; Q.x = FS.x + FS.lx * lat; Q.z = FS.z + FS.lz * lat; Q.y = car.y + (rel ? Track.elevAt(s) - Track.elevAt(car.pj.s) : 0); tgt = Q; }
    const ok = !hidden(BCam.nodes[ni].alt[ai], tgt); seen.set(k, ok); return ok;
  };
  const HELI_R = 66, HELI_H = 52;
  const heliPos = (car, t) => { const a = t * 0.2; return { x: car.x + Math.cos(a) * HELI_R, y: car.y + HELI_H, z: car.z + Math.sin(a) * HELI_R }; };
  const chasePos = (car) => { const hx = Math.sin(car.th), hz = Math.cos(car.th), d = 9.5 + Math.hypot(car.vx || 0, car.vz || 0) * 0.02; return { x: car.x - hx * d, y: car.y + 3.6, z: car.z - hz * d }; };
  const posOf = (pk, car, t) => (pk.heli ? heliPos(car, t) : pk.chase ? chasePos(car) : BCam.nodes[pk.n].alt[pk.a]);
  const setNear = (cam, nn) => { if (Math.abs(cam.near - nn) > 0.25) { cam.near = nn; cam.updateProjectionMatrix(); } };
  BCam.stats = { cuts: 0, why: { vue: 0, fin: 0, heli: 0, principal: 0 } };          // changements de plan et leur raison (bancs)
  BCam.tv = function (car, cam) {
    if (!this.nodes || this.trackId !== Track.id || !this.nodes[0].alt) this.build();
    staticList(); budget = 0;
    const now = Replay.on.v ? Replay.P.t : G.time, NS = this.nodes, ds = (ni) => Track.wrapDelta(NS[ni].s, car.pj.s);
    let cur = this.pick; if (cur && (cur.car !== car || now < cur.t0 || (cur.n != null && !NS[cur.n]))) cur = null;
    const dtf = cur && cur.lt != null ? clamp(now - cur.lt, 0, 0.1) : 0;
    if (cur) { cur.ct = (cur.ct || 0) + dtf; cur.lt = now; if (cur.ct >= 0.1) { cur.blk = hidden(posOf(cur, car, now), car) ? (cur.blk || 0) + cur.ct : 0; cur.ct = 0; } }          // la ligne de vue du plan en cours, 10 fois par seconde
    const age = cur ? now - cur.t0 : 1e9, v = Math.max(8, Math.hypot(car.vx || 0, car.vz || 0)), need = 2 * v - 40;          // un nouveau poste doit garder la voiture 2 s : elle le dépasse de 40 m au bout de (d + 40) / v
    const order = []; for (let i = 0; i < NS.length; i++) { const d = ds(i); if (d > -40 && d < 420) order.push(i); }
    order.sort((a, b) => NS[a].tier - NS[b].tier || ds(a) - ds(b));          // postes principaux d'abord, le plus proche devant
    /* un poste qui voit la voiture maintenant ; ahead : et aussi dans 1 et 2 s, tant qu'elle ne l'a pas dépassé (un plan qui dure) */
    const find = (min, mainOnly, ahead) => {
      for (const i of order) {
        if (ds(i) < min || (mainOnly && NS[i].tier)) continue;
        for (let a = 0; a < NS[i].alt.length; a++) {
          if (sees(i, a, car, car.pj.s) !== true) continue;
          if (ahead) { let ok = true; for (const k of [1, 2]) { const s2 = car.pj.s + v * k; if (Track.wrapDelta(NS[i].s, s2) < -40) break; if (sees(i, a, car, s2) !== true) { ok = false; break; } } if (!ok) continue; }
          return { n: i, a, tier: NS[i].tier, car, t0: now, lt: now };
        }
      }
      return null;
    };
    const lim = age < 2 ? 0.3 : 0.1;          // un plan de moins de 2 s supporte un obstacle bref (un tronc, un poteau) avant de couper
    const fixedOk = cur && cur.n != null && ds(cur.n) > -40 && ds(cur.n) <= 420 && cur.blk <= lim;
    const softOk = cur && cur.n == null && cur.blk <= lim;
    let pick = null;
    if (fixedOk) {
      pick = cur; budget = 2;
      if (cur.tier > 0 && age > 6) pick = find(need, true, true) || cur;          // retour à un poste principal qui voit la voiture
    } else if (softOk && age < 2.5) pick = cur;
    else {
      budget = 6;          // il faut un plan : jusqu'à six lignes de vue nouvelles dans cette image
      pick = find(need, false, true) || find(-40, false, true);          // un poste qui ne verra pas la voiture 2 s : hélicoptère ou embarquée plutôt qu'un plan trop court
      if (!pick) {
        if (softOk) pick = cur;
        else { const h = { heli: true, car, t0: now, lt: now }; pick = cur && cur.heli && !softOk ? { chase: true, car, t0: now, lt: now } : hidden(heliPos(car, now), car) ? { chase: true, car, t0: now, lt: now } : h; }          // sous un tunnel : caméra embarquée
      }
    }
    if (pick !== cur) { pick.blk = 0; if (cur) { const W = BCam.stats.why; BCam.stats.cuts++; W[cur.blk > lim ? 'vue' : cur.n == null ? 'heli' : fixedOk ? 'principal' : 'fin']++; } }
    this.pick = pick;
    if (pick.heli) { cam.userData.tvNear = false; setNear(cam, 0.5); this.heli(car, cam, now); return; }
    if (pick.chase) {
      cam.userData.tvNear = false; setNear(cam, 0.5); const P = chasePos(car), hx = Math.sin(car.th), hz = Math.cos(car.th);
      cam.position.set(P.x, P.y, P.z); cam.lookAt(car.x + hx * 14, car.y + 1.1, car.z + hz * 14);
      if (Math.abs(cam.fov - 66) > 0.15) { cam.fov = 66; cam.updateProjectionMatrix(); }
      return;
    }
    this.tvNode = pick.n;
    const A = NS[pick.n].alt[pick.a];
    cam.position.set(A.x, A.y, A.z); cam.lookAt(car.x, car.y + 1, car.z);
    const d = Math.hypot(car.x - A.x, car.z - A.z, (car.y - A.y) * 0.5), fov = clamp(2 * Math.atan(10 / Math.max(d, 25)) * 180 / Math.PI, 12, 60);          // la voiture garde à peu près la même taille
    const nn = clamp(d * 0.3, 0.5, 12);          // ce qui frôle l'objectif (poteau, grillage) n'est pas dessiné
    if (Math.abs(cam.fov - fov) > 0.15 || Math.abs(cam.near - nn) > 0.25) { cam.fov = fov; cam.near = nn; cam.updateProjectionMatrix(); }
    cam.userData.tvNear = true;
  };

  /* ---------- poursuite et cockpit ---------- */
  const up = ChaseCam.update;
  const S = { roll: 0, yaw: 0, ox: 0, oz: 0, vx: 0, vz: 0, car: null };
  const F = {};
  ChaseCam.update = function (car, dt, cam) {
    const m = this.mode, M = this.modes[m], live = G.race && G.race.state !== 'menu', calm = !!(G.profile && G.profile.opt.motion);
    if (S.car !== car) { S.car = car; S.roll = S.yaw = S.ox = S.oz = S.vx = S.vz = 0; }
    if (m < 2 && M && live) {
      /* distance et hauteur à la taille de la voiture (avant : les mêmes pour un kart de 1,9 m et un monster truck de 3,2 m de haut) */
      const L = 2 * (car.hl || 2.4), H = car.head ? car.head[1] : 1.1, ks = clamp(0.45 + 0.55 * L / 4.8, 0.62, 1.3), kh = Math.max(0, H - 1.1) * 0.9;
      const d0 = M.dist, h0 = M.h, a0 = M.ahead; M.dist = d0 * ks; M.h = h0 * ks + kh; M.ahead = a0 * ks;
      try { up.apply(this, arguments); } finally { M.dist = d0; M.h = h0; M.ahead = a0; }
      /* inclinaison : la caméra suit la moitié du roulis de la caisse et du dévers (moins de 4°) */
      const tgt = calm ? 0 : clamp(0.5 * ((car.dr || 0) + (car.vr || 0)), -0.07, 0.07);
      S.roll += (tgt - S.roll) * (1 - Math.exp(-dt * 4));
      if (Math.abs(S.roll) > 1e-4) cam.rotateZ(-S.roll);
      return;
    }
    up.apply(this, arguments);
    if (m !== 3 || !live || Photo.on || Replay.on.v) return;
    /* cockpit : le regard va vers le point de la trajectoire 28 m devant (±12° au plus), la tête se déplace sous les g */
    let yawT = 0;
    if (!calm && car.pj && Track.frame) {
      Track.frame(car.pj.s + 28, F); const lat = car.pj.lat || 0, px = F.x + F.lx * lat, pz = F.z + F.lz * lat;
      yawT = clamp(normAngle(Math.atan2(px - car.x, pz - car.z) - car.th), -0.21, 0.21);
      if (Math.hypot(car.vx || 0, car.vz || 0) < 3) yawT = 0;
    }
    S.yaw += (yawT - S.yaw) * (1 - Math.exp(-dt * 3));
    const gx = calm ? 0 : clamp(-(car.aLat || 0) * 0.0025, -0.06, 0.06), gz = calm ? 0 : clamp(-(car.aLong || 0) * 0.002, -0.06, 0.06);          // virage : la tête part vers l'extérieur ; freinage : vers l'avant
    const w = 6, k = Math.min(dt, 0.05);          // ressort amorti, lent (période d'environ 1 s)
    S.vx += (w * w * (gx - S.ox) - 2 * w * S.vx) * k; S.ox += S.vx * k;
    S.vz += (w * w * (gz - S.oz) - 2 * w * S.vz) * k; S.oz += S.vz * k;
    const fx = Math.sin(car.th), fz = Math.cos(car.th);
    cam.position.x += fz * S.ox + fx * S.oz; cam.position.z += -fx * S.ox + fz * S.oz;
    const dx = this.look.x - this.pos.x, dy = this.look.y - this.pos.y, dz = this.look.z - this.pos.z, c = Math.cos(S.yaw), s = Math.sin(S.yaw);
    cam.lookAt(cam.position.x + dx * c + dz * s, cam.position.y + dy, cam.position.z + dz * c - dx * s);
  };
  ChaseCam.head = S;          // pour les bancs (angle de la tête, déplacement)
}
