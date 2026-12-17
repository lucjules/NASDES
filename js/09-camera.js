'use strict';
/* =====================================================================
   7. CAMÉRA
   ===================================================================== */
const ChaseCam = {
  mode: 0, ready: false, heading: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), shake: 0, fovSm: 70,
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
    const M = this.modes[this.mode];
    if (this.mode === 3) {       // cockpit : dans les yeux du pilote (position de son casque, propre à chaque véhicule), regard légèrement vers l'intérieur du virage
      const fx = Math.sin(car.th), fz = Math.cos(car.th), h = car.head, ex = h ? h[0] : 0, ey = h ? h[1] + 0.06 : 1.12, ez = h ? h[2] + 0.12 : 0.15;
      this.pos.set(car.x + fx * ez + fz * ex, car.y + ey, car.z + fz * ez - fx * ex);
      this.look.set(car.x + hx * 30 + fz * ex, car.y + ey - 30 * Math.tan((typeof Cockpit !== 'undefined' ? Cockpit.down(car) : 3) * Math.PI / 180), car.z + hz * 30 - fx * ex);
    } else if (this.mode < 2) {
      const dist = M.dist + spd * 0.025, hgt = M.h + spd * 0.012;
      this.pos.x = car.x - hx * dist; this.pos.z = car.z - hz * dist;
      this.pos.y += (car.y + hgt - this.pos.y) * (1 - Math.exp(-dt * 6));
      this.look.set(car.x + hx * M.ahead, car.y + 1.1, car.z + hz * M.ahead);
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
    // champ de vision : élargi avec la vitesse, corrigé selon le format (portrait téléphone / paysage)
    /* cockpit : champ plus serré (82° à l'arrêt, 96° au plus vite) ; avant : 96 à 116°, effet « fish-eye » et bords du halo tranchés par le plan de coupe proche */
    const sfxF = Game.profile ? [0, 4, 8][Game.profile.opt.sfx] || 0 : 0, hfov = this.mode === 3 ? 82 + fast * (8 + sfxF * 0.75) : (this.mode >= 2 ? 96 : 84) + fast * (12 + sfxF);
    const asp = cam.aspect, vfov = clamp(2 * Math.atan(Math.tan(hfov * Math.PI / 360) / asp) * 180 / Math.PI, 52, 105);
    this.fovSm += (vfov - this.fovSm) * (1 - Math.exp(-dt * 5));
    if (Math.abs(cam.fov - this.fovSm) > 0.05) { cam.fov = this.fovSm; cam.updateProjectionMatrix(); }
  }
};

