'use strict';
/* =====================================================================
   7. CAMÉRA
   ===================================================================== */
const ChaseCam = {
  mode: 0, ready: false, heading: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), shake: 0, fovSm: 70,
  hs: { roll: 0, yaw: 0, ox: 0, oz: 0, vx: 0, vz: 0, car: null }, _f: {},          // roulis de la poursuite, regard et tête du cockpit (repris du lot 13)
  modes: [{ name: 'Poursuite', dist: 9.2, h: 3.3, ahead: 14 }, { name: 'Poursuite haute', dist: 16, h: 6.8, ahead: 20 }, { name: 'Capot' }, { name: 'Cockpit' }, { name: 'TV' }, { name: 'Hélico' }],
  snap() { this.ready = false; },
  next() { this.mode = (this.mode + 1) % this.modes.length; return this.modes[this.mode].name; },
  orbit(car, cam) {            // menus : la caméra tourne lentement autour de la voiture du joueur sur la grille
    const a = performance.now() * 0.00012, r = 13;
    cam.position.set(car.x + Math.cos(a) * r, car.y + 3.4, car.z + Math.sin(a) * r); cam.lookAt(car.x, car.y + 0.9, car.z);
    this.ready = false; this.shake = 0; this.fovSm = 58; if (Math.abs(cam.fov - 58) > 0.05) { cam.fov = 58; cam.updateProjectionMatrix(); }
  },
  update(car, dt, cam) {
    if (Game.race.state === 'menu') { this.orbit(car, cam); return; }
    if (this.mode >= 4) { this.ready = false; if (this.mode === 4) BCam.tv(car, cam); else BCam.heli(car, cam, performance.now() / 1000); return; }      // retransmission : caméra fixe au bord de la piste / hélicoptère
    const spd = Math.hypot(car.vx, car.vz), fast = clamp(spd / CFG.carBase.vMax, 0, 1.2);
    // le cap suivi mélange l'orientation de la caisse et la direction réelle (évite les ballottements en glissade)
    const vh = spd > 6 ? Math.atan2(car.vx, car.vz) : car.th;
    const tgt = car.th + normAngle(vh - car.th) * 0.35;
    if (!this.ready) { this.heading = tgt; this.pos.set(car.x, car.y + 4, car.z); this.ready = true; }
    this.heading += normAngle(tgt - this.heading) * (1 - Math.exp(-dt * 6));
    const hx = Math.sin(this.heading), hz = Math.cos(this.heading);
    const M = this.modes[this.mode], calm = !!(Game.profile && Game.profile.opt.motion), S = this.hs;
    if (S.car !== car) { S.car = car; S.roll = S.yaw = S.ox = S.oz = S.vx = S.vz = 0; }
    if (this.mode === 3) {       // cockpit : dans les yeux du pilote (position de son casque, propre à chaque véhicule), regard légèrement vers l'intérieur du virage
      const fx = Math.sin(car.th), fz = Math.cos(car.th), h = car.head, ex = h ? h[0] : 0, ey = h ? h[1] + 0.06 : 1.12, ez = h ? h[2] + 0.12 : 0.15;
      this.pos.set(car.x + fx * ez + fz * ex, car.y + ey, car.z + fz * ez - fx * ex);
      this.look.set(car.x + hx * 30 + fz * ex, car.y + ey - 30 * Math.tan((typeof Cockpit !== 'undefined' ? Cockpit.down(car) : 3) * Math.PI / 180), car.z + hz * 30 - fx * ex);
    } else if (this.mode < 2) {
      /* distance et hauteur à la taille de la voiture (repris du lot 13) : kart 6,5 m derrière et 2,4 m de haut, monster truck 5,2 m de haut ;
         stock-car et GT presque inchangés. Avant : les mêmes pour un kart de 1,9 m et un camion monstre de 3,2 m de haut */
      const L = 2 * (car.hl || 2.4), H = car.head ? car.head[1] : 1.1, ks = clamp(0.45 + 0.55 * L / 4.8, 0.62, 1.3), kh = Math.max(0, H - 1.1) * 0.9;
      const dist = M.dist * ks + spd * 0.025, hgt = M.h * ks + kh + spd * 0.012, ahead = M.ahead * ks;
      this.pos.x = car.x - hx * dist; this.pos.z = car.z - hz * dist;
      this.pos.y += (car.y + hgt - this.pos.y) * (1 - Math.exp(-dt * 6));
      this.look.set(car.x + hx * ahead, car.y + 1.1, car.z + hz * ahead);
    } else {
      const fx = Math.sin(car.th), fz = Math.cos(car.th);
      const hy = typeof Cockpit !== 'undefined' ? Cockpit.hood(car) : 1.35;          // au-dessus de la caisse, même sur un camion monstre (15zb-vehicules.js)
      this.pos.set(car.x + fx * 0.7, car.y + hy, car.z + fz * 0.7);
      this.look.set(car.x + hx * 30, car.y + hy - 0.35, car.z + hz * 30);
    }
    this.shake = Math.max(0, this.shake - dt * 2.5);
    const sfx = Game.profile && !Game.profile.opt.motion ? [0, 0.022, 0.045][Game.profile.opt.sfx] || 0 : 0, vib = sfx * fast * fast * (this.mode >= 2 ? 0.6 : 1);     // vibration de la caisse à haute vitesse
    cam.position.copy(this.pos); if (vib > 0.001) cam.position.set(this.pos.x + (Math.random() - 0.5) * vib, this.pos.y + (Math.random() - 0.5) * vib * 1.4, this.pos.z + (Math.random() - 0.5) * vib);
    if (Game.profile && Game.profile.opt.motion) this.shake = 0;
    if (this.shake > 0.001) cam.position.set(this.pos.x + (Math.random() - 0.5) * this.shake, this.pos.y + (Math.random() - 0.5) * this.shake, this.pos.z + (Math.random() - 0.5) * this.shake);
    cam.lookAt(this.look);
    if (this.mode < 2) {          // poursuite : la caméra suit la moitié du roulis de la caisse et du dévers, 4° au plus
      const tgt = calm ? 0 : clamp(0.5 * ((car.dr || 0) + (car.vr || 0)), -0.07, 0.07);
      S.roll += (tgt - S.roll) * (1 - Math.exp(-dt * 4)); if (Math.abs(S.roll) > 1e-4) cam.rotateZ(-S.roll);
    } else if (this.mode === 3 && !(typeof Photo !== 'undefined' && Photo.on) && !(typeof Replay !== 'undefined' && Replay.on.v)) {
      /* cockpit : le regard va vers le point de la trajectoire 28 m devant (12° au plus de chaque côté) et la tête se déplace sous les g
         (vers l'extérieur en virage, vers l'avant au freinage), avec un ressort lent (environ une seconde d'aller-retour) */
      let yawT = 0;
      if (!calm && car.pj && spd >= 3) { const F = this._f; Track.frame(car.pj.s + 28, F); const lat = car.pj.lat || 0; yawT = clamp(normAngle(Math.atan2(F.x + F.lx * lat - car.x, F.z + F.lz * lat - car.z) - car.th), -0.21, 0.21); }
      S.yaw += (yawT - S.yaw) * (1 - Math.exp(-dt * 3));
      const gx = calm ? 0 : clamp(-(car.aLat || 0) * 0.0025, -0.06, 0.06), gz = calm ? 0 : clamp(-(car.aLong || 0) * 0.002, -0.06, 0.06), w = 6, k = Math.min(dt, 0.05);
      S.vx += (w * w * (gx - S.ox) - 2 * w * S.vx) * k; S.ox += S.vx * k; S.vz += (w * w * (gz - S.oz) - 2 * w * S.vz) * k; S.oz += S.vz * k;
      const fx = Math.sin(car.th), fz = Math.cos(car.th); cam.position.x += fz * S.ox + fx * S.oz; cam.position.z += -fx * S.ox + fz * S.oz;
      const dx = this.look.x - this.pos.x, dy = this.look.y - this.pos.y, dz = this.look.z - this.pos.z, c = Math.cos(S.yaw), sn = Math.sin(S.yaw);
      cam.lookAt(cam.position.x + dx * c + dz * sn, cam.position.y + dy, cam.position.z + dz * c - dx * sn);
    }
    // champ de vision : élargi avec la vitesse, corrigé selon le format (portrait téléphone / paysage)
    /* cockpit : champ plus serré (82° à l'arrêt, 96° au plus vite) ; avant : 96 à 116°, effet « fish-eye » et bords du halo tranchés par le plan de coupe proche */
    const sfxF = Game.profile ? [0, 4, 8][Game.profile.opt.sfx] || 0 : 0, hfov = this.mode === 3 ? 82 + fast * (8 + sfxF * 0.75) : (this.mode >= 2 ? 96 : 84) + fast * (12 + sfxF);
    const asp = cam.aspect, vfov = clamp(2 * Math.atan(Math.tan(hfov * Math.PI / 360) / asp) * 180 / Math.PI, 52, 105);
    this.fovSm += (vfov - this.fovSm) * (1 - Math.exp(-dt * 5));
    if (Math.abs(cam.fov - this.fovSm) > 0.05) { cam.fov = this.fovSm; cam.updateProjectionMatrix(); }
  }
};

