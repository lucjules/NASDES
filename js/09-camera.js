'use strict';
/* =====================================================================
   7. CAMÉRA
   ===================================================================== */
const ChaseCam = {
  mode: 0, ready: false, heading: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), shake: 0, fovSm: 70,
  hs: { roll: 0, yaw: 0, ox: 0, oz: 0, vx: 0, vz: 0, nod: 0, gear: 0, kerb: 0, soft: 0, ph: 0, vib: 0, pente: 0, car: null }, _f: {},          // roulis de la poursuite, regard et tête du cockpit (repris du lot 13)
  modes: [{ name: 'Poursuite', dist: 9.2, h: 3.3, ahead: 14 }, { name: 'Poursuite haute', dist: 16, h: 6.8, ahead: 20 }, { name: 'Capot' }, { name: 'Cockpit' }, { name: 'TV' }, { name: 'Hélico' }],
  snap() { this.ready = false; this.hs.car = null; },          // hs : pente et mouvements de tête repris de zéro
  next() { this.mode = (this.mode + 1) % this.modes.length; return this.modes[this.mode].name; },
  orbit(car, cam) {            // menus : la caméra tourne lentement autour de la voiture du joueur sur la grille
    const a = performance.now() * 0.00012, r = 13;
    cam.position.set(car.x + Math.cos(a) * r, car.y + 3.4, car.z + Math.sin(a) * r); Plafonds.borne(cam.position, car); cam.lookAt(car.x, car.y + 0.9, car.z);
    this.ready = false; this.shake = 0; this.fovSm = 58; if (Math.abs(cam.fov - 58) > 0.05) { cam.fov = 58; cam.updateProjectionMatrix(); }
  },
  update(car, dt, cam) {
    if (Game.race.state === 'menu') { this.orbit(car, cam); return; }
    if (Game.qualy && Game.qualy.phase === 'garage') { this.ready = false; BCam.tv(Qualy.watch(Game), cam); return; }          // au garage pendant les qualifications : la retransmission
    if (this.mode >= 4) { this.ready = false; if (this.mode === 4) BCam.tv(car, cam); else BCam.heli(car, cam, performance.now() / 1000, BCam.WIDE); return; }      // retransmission : caméra fixe au bord de la piste / hélicoptère
    const spd = Math.hypot(car.vx, car.vz), fast = clamp(spd / CFG.carBase.vMax, 0, 1.2);
    // le cap suivi mélange l'orientation de la caisse et la direction réelle (évite les ballottements en glissade)
    const vh = spd > 6 ? Math.atan2(car.vx, car.vz) : car.th;
    const tgt = car.th + normAngle(vh - car.th) * 0.35;
    if (!this.ready) { this.heading = tgt; this.pos.set(car.x, car.y + 4, car.z); this.ready = true; }
    this.heading += normAngle(tgt - this.heading) * (1 - Math.exp(-dt * 6));
    const hx = Math.sin(this.heading), hz = Math.cos(this.heading);
    const M = this.modes[this.mode], calm = !!(Game.profile && Game.profile.opt.motion), S = this.hs;
    if (S.car !== car) { S.car = car; S.roll = S.yaw = S.ox = S.oz = S.vx = S.vz = S.nod = S.gear = S.kerb = S.soft = S.vib = 0; S.pente = Math.tan((car.vb || 0) - (car.vp || 0)); }
    S.nod += ((calm ? 0 : clamp((car.aLong || 0) / 30, -1, 1)) - S.nod) * (1 - Math.exp(-dt * 4));          // -1 : gros freinage, 1 : pleine accélération
    /* pente de la route sous la voiture (positive en montée) : la vue se couche avec elle (avant : elle restait à l'horizontale, la voiture semblait monter à plat) */
    S.pente += (Math.tan((car.vb || 0) - (car.vp || 0)) - S.pente) * (1 - Math.exp(-dt * (this.mode >= 2 ? 14 : 5)));
    if (this.mode === 3) {       // cockpit : dans les yeux du pilote (position de son casque, propre à chaque véhicule), regard légèrement vers l'intérieur du virage
      const fx = Math.sin(car.th), fz = Math.cos(car.th), h = car.head, ex = h ? h[0] : 0, ey = h ? h[1] + 0.06 : 1.12, ez = h ? h[2] + 0.12 : 0.15;
      this.pos.set(car.x + fx * ez + fz * ex, car.y + ey, car.z + fz * ez - fx * ex);
      this.look.set(car.x + hx * 30 + fz * ex, car.y + ey - 30 * Math.tan((typeof Cockpit !== 'undefined' ? Cockpit.down(car) : 3) * Math.PI / 180), car.z + hz * 30 - fx * ex);
    } else if (this.mode < 2) {
      /* distance et hauteur à la taille de la voiture (repris du lot 13) : kart 6,5 m derrière et 2,4 m de haut, monster truck 5,2 m de haut ;
         stock-car et GT presque inchangés. Avant : les mêmes pour un kart de 1,9 m et un camion monstre de 3,2 m de haut */
      const L = 2 * (car.hl || 2.4), H = car.head ? car.head[1] : 1.1, ks = clamp(0.45 + 0.55 * L / 4.8, 0.62, 1.3) * (car.kind === 'kart' ? 0.76 : 1),          // kart : plus près encore, on voit le pilote travailler
        kh = Math.max(0, H - 1.1) * 0.9;
      let dist = M.dist * ks + spd * 0.025 + S.nod * 0.7 * ks, hgt = M.h * ks + kh + spd * 0.012; const ahead = M.ahead * ks;
      /* tunnel, pont, portique, toit d'une salle : la caméra passe dessous, et se rapproche d'autant (09c-plafonds.js) */
      const back = car.pj ? dist * Math.cos(this.heading - car.pj.th) : 0, top = car.pj ? Plafonds.at(car.pj.s - back) : 99;
      if (top < hgt) { dist *= 0.55 + 0.45 * Math.max(0, top / hgt); hgt = top; }
      this.pos.x = car.x - hx * dist; this.pos.z = car.z - hz * dist;
      this.pos.y += (car.y + hgt - S.pente * dist * 0.4 - this.pos.y) * (1 - Math.exp(-dt * 6));
      if (top < 99) this.pos.y = Math.min(this.pos.y, Math.max(car.y + 0.9, Track.elevAt(car.pj.s - back) + top));
      Plafonds.dedans(this.pos);
      this.look.set(car.x + hx * ahead, car.y + (car.kind === 'kart' ? 0.75 : 1.1) + S.pente * ahead * 0.6, car.z + hz * ahead);
    } else {
      const fx = Math.sin(car.th), fz = Math.cos(car.th);
      const at = (Modeles.get(car.kind, car.mdl) || {}).hood, hz2 = at ? at[1] : 0.7;          // poids lourds : devant le pare-brise, pas dans la cabine (05s-modeles.js)
      const hy = at ? at[0] : typeof Cockpit !== 'undefined' ? Cockpit.hood(car) : 1.35;          // au-dessus de la caisse, même sur un camion monstre (15zb-vehicules.js)
      this.pos.set(car.x + fx * hz2, car.y + hy, car.z + fz * hz2);
      this.look.set(car.x + hx * 30, car.y + hy - 0.35, car.z + hz * 30);
    }
    if (this.mode >= 2) {          // capot, cockpit : l'œil est fixé à la caisse, il bascule avec elle
      const fx = Math.sin(car.th), fz = Math.cos(car.th), ah = (this.pos.x - car.x) * fx + (this.pos.z - car.z) * fz, up = this.pos.y - car.y;
      this.pos.x -= fx * up * S.pente; this.pos.z -= fz * up * S.pente; this.pos.y += ah * S.pente; this.look.y += 30 * S.pente;
    }
    /* secousses : des ondes lentes et douces, plus de sauts au hasard à chaque image (avant : 8 mm par image en cockpit, et jusqu'à 1 m après un choc,
       pendant qu'un vibreur ne se voyait pas). Vibreur : 11 à 15 battements par seconde ; herbe, gravier : 6, plus amples ; chocs : amortis */
    const inside = this.mode >= 2, sfx = calm ? 0 : Game.profile ? Game.profile.opt.sfx || 0 : 1, go = !calm && !car.air && car.pj ? clamp(spd / 25, 0, 1) : 0;
    this.shake = calm ? 0 : Math.max(0, this.shake - dt * 2.5);
    const kT = go && car.surface < 2 && Track.kerbAt(car.pj.s, car.pj.lat) ? go : 0, sT = go && car.surface >= 2 ? go : 0;
    S.kerb += (kT - S.kerb) * (1 - Math.exp(-dt * (kT > S.kerb ? 25 : 10))); S.soft += (sT - S.soft) * (1 - Math.exp(-dt * 10));
    S.ph = (S.ph + dt) % 1000;
    const t = S.ph * 2 * Math.PI, wk = Math.sin(t * (11 + 4 * Math.min(1, fast))), ws = Math.sin(t * 6) + 0.6 * Math.sin(t * 9.7 + 1), wv = Math.sin(t * 5.3) + 0.7 * Math.sin(t * 8.1 + 2), hit = this.shake, ha = Math.sin(t * 7.3), hb = Math.sin(t * 9.1 + 1.3);
    S.vib = S.kerb * wk + S.soft * 0.7 * ws;          // le volant du cockpit tremble avec (15zb-vehicules.js)
    const up = (inside ? 0.004 : 0.016) * S.kerb * wk + (inside ? 0.007 : 0.02) * S.soft * ws + (inside ? 0.0006 : 0.004) * sfx * Math.min(1, fast * fast) * wv + hit * (inside ? 0.03 : 0.16) * hb, side = hit * (inside ? 0.02 : 0.16) * ha;
    cam.position.set(this.pos.x + hz * side, this.pos.y + up, this.pos.z - hx * side);
    const pitch = inside ? 0.0034 * S.kerb * wk + 0.0045 * S.soft * ws + 0.012 * hit * hb : 0, tilt = (inside ? 0.0022 : 0.0016) * (S.kerb * Math.sin(t * 7.7) + S.soft * ws) + 0.012 * hit * ha;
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
      if (car.gear !== S.gear) { if (!calm && S.gear > 0 && car.gear > S.gear && (car.thr || 0) > 0.5) S.vz -= 0.16; S.gear = car.gear || 0; }          // rapport monté : la tête part un peu en arrière
      S.vx += (w * w * (gx - S.ox) - 2 * w * S.vx) * k; S.ox += S.vx * k; S.vz += (w * w * (gz - S.oz) - 2 * w * S.vz) * k; S.oz += S.vz * k;
      const fx = Math.sin(car.th), fz = Math.cos(car.th); cam.position.x += fz * S.ox + fx * S.oz; cam.position.z += -fx * S.ox + fz * S.oz;
      const dx = this.look.x - this.pos.x, dy = this.look.y - this.pos.y, dz = this.look.z - this.pos.z, c = Math.cos(S.yaw), sn = Math.sin(S.yaw);
      cam.lookAt(cam.position.x + dx * c + dz * sn, cam.position.y + dy, cam.position.z + dz * c - dx * sn);
      if (S.nod) cam.rotateX(S.nod * (S.nod < 0 ? 0.02 : 0.01));          // la tête plonge au freinage, se relève à l'accélération
    }
    if (pitch) cam.rotateX(pitch); if (tilt) cam.rotateZ(tilt);
    // champ de vision : élargi avec la vitesse, corrigé selon le format (portrait téléphone / paysage)
    /* cockpit : champ plus serré (82° à l'arrêt, 96° au plus vite) ; avant : 96 à 116°, effet « fish-eye » et bords du halo tranchés par le plan de coupe proche */
    const sfxF = Game.profile ? [0, 4, 8][Game.profile.opt.sfx] || 0 : 0, hfov = this.mode === 3 ? 82 + fast * (8 + sfxF * 0.75) : (this.mode >= 2 ? 96 : 84) + fast * (12 + sfxF) + (car.fbT > 0 && !calm ? sfxF : 0);
    const asp = cam.aspect, vfov = clamp(2 * Math.atan(Math.tan(hfov * Math.PI / 360) / asp) * 180 / Math.PI, 52, 105);
    this.fovSm += (vfov - this.fovSm) * (1 - Math.exp(-dt * 5));
    if (Math.abs(cam.fov - this.fovSm) > 0.05) { cam.fov = this.fovSm; cam.updateProjectionMatrix(); }
  }
};

