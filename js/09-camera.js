'use strict';
/* =====================================================================
   7. CAMÉRA
   ===================================================================== */
const ZERO_VUE = [0, 0, 0, 0, 0];
const ChaseCam = {
  mode: 0, ready: false, heading: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), shake: 0, fovSm: 70,
  hs: { roll: 0, yaw: 0, ox: 0, oz: 0, vx: 0, vz: 0, nod: 0, gear: 0, kerb: 0, soft: 0, ph: 0, vib: 0, pente: 0, car: null }, _f: {},          // roulis de la poursuite, regard et tête du cockpit (repris du lot 13)
  /* les vues pour conduire (docs/CAMERAS.md). TV et Hélico n'y sont plus : on ne conduit pas depuis le ciel ; elles restent à la rediffusion.
     Les numéros sont ceux de la sauvegarde (opt.cam) ; ORDER est l'ordre de la touche Caméra */
  modes: [{ name: 'Poursuite proche', dist: 9.2, h: 3.3, ahead: 14 }, { name: 'Poursuite loin', dist: 13.5, h: 5, ahead: 18 }, { name: 'Capot' }, { name: 'Cockpit' }, { name: 'Nez' }, { name: 'Embarquée' }, { name: 'Embarquée décalée' }],
  ORDER: [0, 1, 4, 3, 5, 6, 2],          // les cinq vues choisies par la personne d'abord : proche, loin, nez, cockpit, embarquée
  /* réglages du joueur, vue par vue (Save.opt.views, écran 15zzzn-vues.js) : champ, distance, hauteur, angle, secousses, de -5 à 5 */
  regl(mode) { const V = Game.profile && Game.profile.opt.views, v = V && V[mode]; return v || ZERO_VUE; },
  snap() { this.ready = false; this.hs.car = null; },          // hs : pente et mouvements de tête repris de zéro
  next(d) { const O = this.ORDER, n = O.length; this.mode = O[(Math.max(0, O.indexOf(this.mode)) + (d || 1) + n) % n]; return this.modes[this.mode].name; },
  orbit(car, cam) {            // menus : la caméra tourne lentement autour de la voiture du joueur sur la grille
    const a = performance.now() * 0.00012, r = 13;
    cam.position.set(car.x + Math.cos(a) * r, car.y + 3.4, car.z + Math.sin(a) * r); Plafonds.borne(cam.position, car); cam.lookAt(car.x, car.y + 0.9, car.z);
    this.ready = false; this.shake = 0; this.fovSm = 58; if (Math.abs(cam.fov - 58) > 0.05) { cam.fov = 58; cam.updateProjectionMatrix(); }
  },
  update(car, dt, cam) {
    if (Game.race.state === 'menu') { this.orbit(car, cam); return; }
    if (Game.qualy && BoxQ.filme(cam)) { this.ready = false; return; }          // qualifications : ton garage (15zzyc-box.js)
    if (Game.qualy && Game.qualy.phase === 'garage') { this.ready = false; BCam.tv(Qualy.watch(Game), cam); return; }          // au garage pendant les qualifications : la retransmission
    const spd = Math.hypot(car.vx, car.vz), fast = clamp(0.6 * spd / CFG.carBase.vMax + 0.45 * spd / Math.max(20, car.P.vMax), 0, 1.25);          // vitesse ressentie : la vraie, et la part de ce que la voiture sait faire (un kart à fond doit sembler rapide)
    // le cap suivi mélange l'orientation de la caisse et la direction réelle (évite les ballottements en glissade)
    const vh = spd > 6 ? Math.atan2(car.vx, car.vz) : car.th;
    const tgt = car.th + normAngle(vh - car.th) * 0.35;
    if (!this.ready) { this.heading = tgt; this.pos.set(car.x, car.y + 4, car.z); this.ready = true; }
    this.heading += normAngle(tgt - this.heading) * (1 - Math.exp(-dt * 6));
    const hx = Math.sin(this.heading), hz = Math.cos(this.heading);
    const mode = this.mode >= 4 && !this.fixe(car, dt) ? 0 : this.mode, U = this.regl(mode), M = this.modes[mode], calm = !!(Game.profile && Game.profile.opt.motion), S = this.hs;
    if (S.car !== car) { S.car = car; S.roll = S.yaw = S.ox = S.oz = S.vx = S.vz = S.nod = S.gear = S.kerb = S.soft = S.vib = 0; S.pente = Math.tan((car.vb || 0) - (car.vp || 0)); }
    S.nod += ((calm ? 0 : clamp((car.aLong || 0) / 30, -1, 1)) - S.nod) * (1 - Math.exp(-dt * 4));          // -1 : gros freinage, 1 : pleine accélération
    /* pente de la route sous la voiture (positive en montée) : la vue se couche avec elle (avant : elle restait à l'horizontale, la voiture semblait monter à plat) */
    S.pente += (Math.tan((car.vb || 0) - (car.vp || 0)) - S.pente) * (1 - Math.exp(-dt * (mode >= 2 ? 14 : 5)));
    if (mode === 3) {       // cockpit : dans les yeux du pilote (position de son casque, propre à chaque véhicule), regard légèrement vers l'intérieur du virage
      const fx = Math.sin(car.th), fz = Math.cos(car.th), h = car.head, ex = h ? h[0] : 0, ey = (h ? h[1] + 0.06 : 1.12) + 0.015 * U[2], ez = (h ? h[2] + 0.12 : 0.15) - 0.03 * U[1];
      this.pos.set(car.x + fx * ez + fz * ex, car.y + ey, car.z + fz * ez - fx * ex);
      this.look.set(car.x + hx * 30 + fz * ex, car.y + ey - 30 * Math.tan((typeof Cockpit !== 'undefined' ? Cockpit.down(car) : 3) * Math.PI / 180), car.z + hz * 30 - fx * ex);
    } else if (mode < 2) {
      /* distance et hauteur à la taille de la voiture (repris du lot 13) : kart 6,5 m derrière et 2,4 m de haut, monster truck 5,2 m de haut ;
         stock-car et GT presque inchangés. Avant : les mêmes pour un kart de 1,9 m et un camion monstre de 3,2 m de haut */
      const L = 2 * (car.hl || 2.4), H = car.head ? car.head[1] : 1.1, ks = clamp(0.45 + 0.55 * L / 4.8, 0.62, 1.3) * (car.kind === 'kart' ? 0.76 : 1),          // kart : plus près encore, on voit le pilote travailler
        kh = Math.max(0, H - 1.1) * 0.9;
      let dist = M.dist * ks + spd * 0.02 + S.nod * 1.15 * ks, hgt = M.h * ks + kh + spd * 0.004; dist *= 1 + 0.08 * U[1]; hgt = Math.max(1.1, hgt + 0.22 * ks * U[2]); if (car.fun) { dist *= 1.14; hgt *= 1.34; } const ahead = M.ahead * ks;
      /* tunnel, pont, portique, toit d'une salle : la caméra passe dessous, et se rapproche d'autant (09c-plafonds.js) */
      const back = car.pj ? dist * Math.cos(this.heading - car.pj.th) : 0, top = car.pj ? Math.min(Plafonds.at(car.pj.s - back), car.fun ? Idees.toit(car) : 99) : 99;
      if (top < hgt) { dist *= 0.55 + 0.45 * Math.max(0, top / hgt); hgt = top; }
      this.pos.x = car.x - hx * dist; this.pos.z = car.z - hz * dist;
      this.pos.y += (car.y + hgt - S.pente * dist * 0.4 - this.pos.y) * (1 - Math.exp(-dt * 6));
      if (top < 99) this.pos.y = Math.min(this.pos.y, Math.max(car.y + 0.9, Track.elevAt(car.pj.s - back) + top));
      Plafonds.dedans(this.pos);
      this.look.set(car.x + hx * ahead, car.y + (car.kind === 'kart' ? 0.75 : 1.1) + S.pente * ahead * 0.6, car.z + hz * ahead);
    } else if (mode === 2) {
      const fx = Math.sin(car.th), fz = Math.cos(car.th);
      const at = (Modeles.get(car.kind, car.mdl) || {}).hood, hz2 = (at ? at[1] : 0.7) - 0.06 * U[1];          // poids lourds : devant le pare-brise, pas dans la cabine (05s-modeles.js)
      const hy = at ? at[0] : typeof Cockpit !== 'undefined' ? Cockpit.hood(car) + 0.04 * Math.max(-2, U[2]) : 1.35;          // au-dessus de la caisse, même sur un camion monstre (15zb-vehicules.js)
      this.pos.set(car.x + fx * hz2, car.y + hy, car.z + fz * hz2);
      this.look.set(car.x + hx * 30, car.y + hy - 0.35, car.z + hz * 30);
    }
    if (mode === 2 || mode === 3) {          // capot, cockpit : l'œil est fixé à la caisse, il bascule avec elle
      const fx = Math.sin(car.th), fz = Math.cos(car.th), ah = (this.pos.x - car.x) * fx + (this.pos.z - car.z) * fz, up = this.pos.y - car.y;
      this.pos.x -= fx * up * S.pente; this.pos.z -= fz * up * S.pente; this.pos.y += ah * S.pente; this.look.y += 30 * S.pente;
    }
    /* secousses : des ondes lentes et douces, plus de sauts au hasard à chaque image (avant : 8 mm par image en cockpit, et jusqu'à 1 m après un choc,
       pendant qu'un vibreur ne se voyait pas). Vibreur : 11 à 15 battements par seconde ; herbe, gravier : 6, plus amples ; chocs : amortis */
    const inside = mode >= 2, kv = 1 + 0.2 * U[4], sfx = (calm ? 0 : Game.profile ? Game.profile.opt.sfx || 0 : 1) * kv, go = !calm && !car.air && car.pj ? clamp(spd / 25, 0, 1) : 0;
    this.shake = calm ? 0 : Math.max(0, this.shake - dt * 2.5);
    const kT = go && car.surface < 2 && Track.kerbAt(car.pj.s, car.pj.lat) ? go : 0, sT = go && car.surface >= 2 ? go : 0;
    S.kerb += (kT - S.kerb) * (1 - Math.exp(-dt * (kT > S.kerb ? 25 : 10))); S.soft += (sT - S.soft) * (1 - Math.exp(-dt * 10));
    S.ph = (S.ph + dt) % 1000;
    const t = S.ph * 2 * Math.PI, wk = Math.sin(t * (11 + 4 * Math.min(1, fast))), ws = Math.sin(t * 6) + 0.6 * Math.sin(t * 9.7 + 1), wv = Math.sin(t * 5.3) + 0.7 * Math.sin(t * 8.1 + 2), hit = this.shake * kv, ha = Math.sin(t * 7.3), hb = Math.sin(t * 9.1 + 1.3);
    S.vib = S.kerb * wk + S.soft * 0.7 * ws;          // le volant du cockpit tremble avec (15zb-vehicules.js)
    const up = ((inside ? 0.004 : 0.016) * S.kerb * wk + (inside ? 0.007 : 0.02) * S.soft * ws) * kv + (inside ? 0.0006 : 0.004) * sfx * Math.min(1, fast * fast) * wv + hit * (inside ? 0.03 : 0.16) * hb, side = hit * (inside ? 0.02 : 0.16) * ha;
    cam.position.set(this.pos.x + hz * side, this.pos.y + up, this.pos.z - hx * side);
    const pitch = inside ? (0.0034 * S.kerb * wk + 0.0045 * S.soft * ws) * kv + 0.012 * hit * hb : 0, tilt = (inside ? 0.0022 : 0.0016) * (S.kerb * Math.sin(t * 7.7) + S.soft * ws) * kv + 0.012 * hit * ha;
    if (mode >= 4) cam.quaternion.copy(this._e.q); else cam.lookAt(this.look);
    if (mode < 2) {          // poursuite : la caméra suit la moitié du roulis de la caisse et du dévers, 4° au plus
      const tgt = calm ? 0 : clamp(0.5 * ((car.dr || 0) + (car.vr || 0)), -0.07, 0.07);
      S.roll += (tgt - S.roll) * (1 - Math.exp(-dt * 4)); if (Math.abs(S.roll) > 1e-4) cam.rotateZ(-S.roll);
    } else if (mode === 3 && !(typeof Photo !== 'undefined' && Photo.on) && !(typeof Replay !== 'undefined' && Replay.on.v)) {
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
    if (U[3]) cam.rotateX(U[3] * 0.021);          // angle choisi par le joueur : 1,2° par cran
    if (pitch) cam.rotateX(pitch); if (tilt) cam.rotateZ(tilt);
    this.regard(car, cam, mode, dt); if (car.fun && mode < 4) Idees.camera(car, cam);
    // champ de vision : élargi avec la vitesse, corrigé selon le format (portrait téléphone / paysage)
    /* cockpit : champ plus serré (82° à l'arrêt, 96° au plus vite) ; avant : 96 à 116°, effet « fish-eye » et bords du halo tranchés par le plan de coupe proche */
    const sfxF = Game.profile ? [0, 4, 8][Game.profile.opt.sfx] || 0 : 0, hfov = 3 * U[0] + (mode >= 3 ? (mode === 4 ? 88 : 82) + fast * (11 + sfxF * 0.75) : (mode === 2 ? 94 : 82) + fast * (17 + sfxF) + (car.fbT > 0 && !calm ? sfxF + (car.fun ? 3 : 0) : 0)) + (car.fun && mode < 2 ? 5 : 0);          // modes fun : plus haute, plus large, et elle s'ouvre d'un coup au turbo
    const asp = cam.aspect, vfov = clamp(2 * Math.atan(Math.tan(hfov * Math.PI / 360) / asp) * 180 / Math.PI, U[0] < 0 ? 40 : 52, 105);
    this.fovSm += (vfov - this.fovSm) * (1 - Math.exp(-dt * 5));
    /* nez, embarquées : la carrosserie est à quelques centimètres de l'objectif */
    const nr = mode >= 4 ? 0.12 : cam.userData.pres ? 0.5 : cam.near; cam.userData.pres = mode >= 4;
    if (Math.abs(cam.fov - this.fovSm) > 0.05 || cam.near !== nr) { cam.fov = this.fovSm; cam.near = nr; cam.updateProjectionMatrix(); }
  },
  /* ---------- nez, embarquée (au-dessus du casque), embarquée décalée : fixées à la caisse, elles penchent avec elle ----------
     La place vient de la carrosserie elle-même : aucune voiture à régler à la main. Rend false si la voiture est couchée ou sur le toit */
  _e: { car: null, m: 0, q: new THREE.Quaternion(), l: new THREE.Vector3(), t: new THREE.Vector3(), u: new THREE.Vector3(), M: new THREE.Matrix4() },
  avant(car) {          // le bout de la voiture : 5 cm devant la carrosserie
    if (car._nez && car._nez.g === car.geo) return car._nez.z;
    const g = car.geo; if (!g.boundingBox) g.computeBoundingBox(); car._nez = { g, z: g.boundingBox.max.z + 0.05 }; return car._nez.z;
  },
  fixe(car, dt) {
    car.pivot.updateWorldMatrix(true, false); const E = this._e, W = car.pivot.matrixWorld, U = this.regl(this.mode), calm = !!(Game.profile && Game.profile.opt.motion);
    if (W.elements[5] < 0.6) { E.car = null; return false; }
    if (this.mode === 4) { const H = car.head ? car.head[1] : 1.1; E.l.set(0, clamp(H * 0.62, 0.34, 1.15) + 0.03 * U[2], this.avant(car) - 0.05 * U[1]); E.t.set(0, E.l.y - 0.35, E.l.z + 14); }
    else {
      const m = BCam.mount(car), d = this.mode === 6 ? (car.kind === 'kart' || car.kind === 'mower' ? 0.42 : Cockpit.closed(car) ? 0.5 : 0.34) : 0;          // décalée : à gauche du casque, on voit le pilote et une roue avant
      E.l.set(m.x + d, m.y - (d ? 0.1 : 0) + 0.04 * U[2], m.z - 0.08 * U[1]); E.t.set(m.x + d * 0.55, E.l.y - m.dn, E.l.z + 14);
    }
    this.pos.copy(E.l).applyMatrix4(W); this.look.copy(E.t).applyMatrix4(W); E.u.set(0, 1, 0); if (!calm) E.u.transformDirection(W);
    E.M.lookAt(this.pos, this.look, E.u); const q = this._q || (this._q = new THREE.Quaternion()); q.setFromRotationMatrix(E.M);
    if (E.car === car && E.m === this.mode && this.ready) E.q.slerp(q, 1 - Math.exp(-dt * 35)); else E.q.copy(q);          // un rien de retard : les petites secousses de la caisse ne font pas trembler l'image
    E.car = car; E.m = this.mode; return true;
  },
  /* ---------- regard : stick droit à gauche et à droite, touche « Regarder derrière » (ou stick droit vers soi) ---------- */
  back: false, side: 0,
  regard(car, cam, mode, dt) {
    const mine = car === Game.player && !Game.paused, L = mine ? Input.state : null, back = !!L && !!L.back, x = L && !back ? (L.lookX || 0) * Miroir.s : 0;
    this.side += (x * 1.4 - this.side) * (1 - Math.exp(-dt * 10)); if (Math.abs(this.side) < 0.002) this.side = 0; this.back = back;
    if (!back && !this.side) return;
    const fx = Math.sin(car.th), fz = Math.cos(car.th);
    if (back && mode >= 2) {          // vues embarquées : une caméra à l'arrière de la voiture (sinon on ne verrait que l'appuie-tête)
      const y = Math.max(0.9, (car.head ? car.head[1] : 1.1) + 0.15), r = (car.hl || 2.4) + 0.1;
      cam.position.set(car.x - fx * r, car.y + y, car.z - fz * r); cam.lookAt(car.x - fx * 40, car.y + y - 1.5, car.z - fz * 40); return;
    }
    const a = back ? Math.PI : this.side;
    if (mode >= 2) { const c = Math.cos(a), s = Math.sin(a), D = this._e.t; cam.getWorldDirection(D); cam.lookAt(cam.position.x + D.x * c - D.z * s, cam.position.y + D.y, cam.position.z + D.z * c + D.x * s); return; }
    /* poursuite : la caméra tourne autour de la voiture */
    const dx = cam.position.x - car.x, dz = cam.position.z - car.z, c = Math.cos(a), s = Math.sin(a); cam.position.x = car.x + dx * c - dz * s; cam.position.z = car.z + dz * c + dx * s;
    Plafonds.borne(cam.position, car); const lx = this.look.x - car.x, lz = this.look.z - car.z; cam.lookAt(car.x + lx * c - lz * s, this.look.y, car.z + lz * c + lx * s);
  }
};

