'use strict';
/* =====================================================================
   15z. INCIDENTS RÉALISTES (OVALIA 4)
   Avant : le moindre accident sortait la voiture de sécurité, même en karting ; une épave hors course pouvait rester sur la piste
   jusqu'à l'arrivée (rien ne l'enlevait tant que le drapeau restait vert) ; dépasser une voiture accidentée ou au ralenti sous
   drapeau jaune valait une pénalité.
   Maintenant, chaque incident crée une ZONE à l'endroit où il a lieu :
   - drapeau jaune LOCAL (seulement dans la zone) : on ralentit, on ne dépasse pas ; un commissaire agite le drapeau au poste ;
   - des commissaires (en orange) vont à pied ramasser les débris, poussent ou font enlever la voiture arrêtée, puis rentrent ;
   - selon la série :
       karting et catégories de fête (tondeuses, derby, monstres), rallycross, drift : drapeau jaune local seulement ;
       circuits routiers : jaune local ; voiture de sécurité VIRTUELLE (vitesse limitée partout) si une voiture est immobilisée
       sur la piste ; vraie voiture de sécurité seulement pour un gros accident (plusieurs voitures arrêtées sur la piste) ;
       ovales : neutralisation (caution) avec la voiture de sécurité, comme en vrai — y compris pour des débris sur la piste ;
   - dépassement sous jaune (local, virtuel ou voiture de sécurité) : il faut rendre la place, sauf si la voiture dépassée
     est accidentée, arrêtée, au ralenti, hors de la piste ou rentre aux stands — celles-là, on a le droit de les passer.
   ===================================================================== */
const Incidents = (() => {
  const zones = [];
  const LOCAL = /^(kart|mower|derby|monster|rx|drift)$/;
  let vsc = null, scanT = 0;
  /* série : 'local' (jaunes locaux seulement), 'road' (jaune local / VSC / voiture de sécurité), 'oval' (caution) */
  function group(G) {
    const D = G.curDisc || DISC.stock, d = Track.def || {};
    if (LOCAL.test(D.id)) return 'local';
    const road = !!(d.segs && d.segs.some((s) => s[0] === 'A' && s[1] < 0)) && !(d.bankDeg > 0);
    return road ? 'road' : 'oval';
  }
  const onTrack = (c) => Math.abs(c.pj.lat) < Track.HW + 0.5;
  const sevOf = (c, kind, vn) => (kind === 'out' ? 2 : kind === 'crash' ? (vn >= 24 ? 2 : 1) : kind === 'stopped' ? (onTrack(c) ? 1.5 : 0.5) : 0.5);

  /* ---------- commissaires : un poste avec le drapeau jaune, des commissaires qui vont sur place ---------- */
  const MB = new THREE.Matrix4(), MAXF = 40, ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), fr = {};
  let body = null, head = null, flag = null, added = false;
  function meshes(G) {
    if (added || !G.scene) return; added = true;
    body = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1.0, 0.34).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xff7a1a }), MAXF);
    head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshLambertMaterial({ color: 0xf2f4f7 }), MAXF);
    flag = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.62).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color: 0xffd23f, side: THREE.DoubleSide }), 12);
    for (const m of [body, head, flag]) { m.frustumCulled = false; for (let i = 0; i < m.count; i++) m.setMatrixAt(i, ZERO); G.scene.add(m); }
  }
  const at = (s, lat) => { Track.frame(s, fr); return { x: fr.x + fr.lx * lat, z: fr.z + fr.lz * lat }; };
  function edgeLat(s, side) { return side > 0 ? Math.min(Track.innerAt ? Track.innerAt(s) : Track.infLat, Track.apronLat + 4) + 1.2 : Track.wallLat - 1.4; }
  function makeZone(G, c, kind) {
    const s = c.pj.s, side = c.pj.lat > Track.HW * 0.3 ? 1 : -1, sp = Track.wrap(s - 120);
    const z = { s, side, t: 0, kind, sev: 0, cars: [], parts: [], flag: 'none', calm: 0, crew: [], post: at(sp, edgeLat(sp, side)), postS: sp, postYaw: Math.atan2(fr.lx, fr.lz) };
    const n = 3;
    for (let k = 0; k < n; k++) { const hs = Track.wrap(s - 8 + k * 6), h = at(hs, edgeLat(hs, side)); z.crew.push({ hx: h.x, hz: h.z, x: h.x, z: h.z, tx: h.x, tz: h.z, st: 'home', t: 0, job: null, ph: k * 1.7 }); }
    zones.push(z); return z;
  }
  const near = (z, s, d) => Math.abs(Track.wrapDelta(s, z.s)) < d;
  /* une voiture ou des débris : ajout à la zone la plus proche (150 m), sinon nouvelle zone */
  function report(G, c, kind, vn) {
    if (!c || c.absent || (G.race.state !== 'green' && G.race.state !== 'finished')) return null;
    let z = zones.find((q) => !q.end && near(q, c.pj.s, 150));
    if (!z) { if (zones.length >= 8) return null; z = makeZone(G, c, kind); }
    if (kind !== 'debris' && !z.cars.includes(c)) z.cars.push(c);
    // gravité : la pire voiture, plus un demi-point par voiture en plus (un même accident signalé à chaque image ne compte qu'une fois)
    const sv = sevOf(c, kind, vn || 0); z.sevs = z.sevs || new Map(); if (kind !== 'debris') z.sevs.set(c, Math.max(z.sevs.get(c) || 0, sv)); else z.base = Math.max(z.base || 0, sv);
    z.sev = Math.max(z.base || 0, ...z.sevs.values()) + 0.5 * Math.max(0, z.sevs.size - 1); z.calm = 0;
    return z;
  }
  /* décision selon la série et la gravité */
  function decide(G, z, prev) {
    const R = G.race; if (z.end) return;
    if (G.noCautions || (G.special && G.special.id === 'tuto')) { z.flag = 'none'; return; }
    const grp = group(G), stoppedOn = z.cars.filter((c) => !c.gone && (c.out || (c.stillT || 0) > 1.5) && onTrack(c)).length;
    let want = 'local';
    /* ovale : voiture de sécurité pour un gros choc, une voiture qui ne repart pas ou des débris dans la trajectoire ; un accrochage ou un tête-à-queue
       dont on repart = jaune local (audit 6 : avant, le moindre choc à 13 m/s neutralisait, et 41 à 80 % des courses se roulaient au pas) */
    if (grp === 'oval') want = z.sev >= 2 || (stoppedOn >= 1 && z.t > 4) || (z.kind === 'debris' && z.parts.some((p) => Math.abs(p.lat) < Track.HW - 1.5)) ? 'sc' : 'local';
    else if (grp === 'road') want = z.sev >= 3 || stoppedOn >= 2 ? 'sc' : stoppedOn >= 1 && z.t > (z.sev >= 2 ? 5 : 8) ? 'vsc' : 'local';          // d'abord le jaune local : la VSC si la voiture ne repart pas
    if (R.flag === 'yellow') { if (want === 'sc' || z.flag === 'sc') prev.call(G); z.flag = want === 'sc' ? 'sc' : z.flag === 'none' ? 'local' : z.flag; return; }
    if (want === 'sc' && z.flag !== 'sc') {
      const before = R.flag; prev.call(G);                                                      // voiture de sécurité (règles d'origine : pas dans la bagarre du départ, drapeau rouge si besoin)
      if (R.flag === 'yellow' && before !== 'yellow') { z.flag = 'sc'; stopVSC(G, true); return; }
      want = grp === 'road' ? 'vsc' : 'local';                                                // refusée (départ) : on reste en jaune local
    }
    if (want === 'vsc' && G.time - R.greenTime > 8) { z.flag = 'vsc'; startVSC(G); return; }
    if (z.flag === 'none') {
      z.flag = 'local';
      const p = G.player; if (p && !p.gone && Math.abs(Track.wrapDelta(z.s, p.pj.s)) < 900 && !z.cars.includes(p)) G.toast(T('Drapeau jaune local : ralentis, pas de dépassement dans la zone'), 2000);
    }
  }
  /* ---------- voiture de sécurité virtuelle ---------- */
  const vscSpeed = (G) => { const v = G.cars.filter((c) => !c.absent && !c.gone && c.P).map((c) => c.P.vMax).sort((a, b) => a - b); return Math.max(14, 0.5 * (v[v.length >> 1] || 60)); };
  function startVSC(G) {
    if (vsc) { vsc.end = -1; return; }
    vsc = { t: 0, end: -1, v: vscSpeed(G) }; G.race.vsc = true; G.stats.cautions++;
    G.flagBanner = { txt: T('VOITURE DE SÉCURITÉ VIRTUELLE'), cls: 'yel', until: G.time + 2.6 }; G.toast(T('VSC : vitesse limitée sur tout le circuit, dépassements interdits'), 2600); Sound.horn();
  }
  function stopVSC(G, silent) {
    if (!vsc) return; vsc = null; G.race.vsc = false; Caution.cap = 0;
    if (!silent) G.clearYellow();
  }
  /* ---------- chaque image ---------- */
  function update(G, dt) {
    meshes(G); const R = G.race;
    if (R.state !== 'green' && R.state !== 'finished') { if (zones.length) clear(G); return; }
    // débris au repos sur la piste : une zone pour les ramasser
    if ((scanT += dt) > 0.5) {
      scanT = 0;
      for (const p of Parts.list()) {
        if (!p.rest || p.zone) continue; const q = Track.project(p.x, p.z, {});
        if (Math.abs(q.lat) > Track.HW + 3) { p.zone = -1; continue; }
        const fake = { pj: { s: q.s, lat: q.lat }, absent: false }, z = report(G, fake, 'debris', 0); if (!z) continue;
        p.zone = z; p.lat = q.lat; z.parts.push(p); decide(G, z, prevIncident);
      }
    }
    let flagI = 0, fi = 0, anyVsc = false;
    for (let i = zones.length - 1; i >= 0; i--) {
      const z = zones[i]; z.t += dt;
      if (!z.end && (Math.floor(z.t) !== Math.floor(z.t - dt))) decide(G, z, prevIncident);          // une voiture immobilisée trop longtemps : on monte d'un cran
      // commissaires : jobs = épaves à dégager, débris à ramasser
      const jobs = [];
      for (const c of z.cars) if (!c.gone && !c.pit && (c.out || ((c.stillT || 0) > 3 && c !== G.player) || (c === G.player && (c.stillT || 0) > 4 && onTrack(c)))) jobs.push({ car: c });
      for (const p of z.parts) if (p.on && p.zone === z) jobs.push({ part: p });
      for (const m of z.crew) work(G, z, m, jobs, dt);
      const busy = z.crew.some((m) => m.st !== 'home'), live = z.cars.some((c) => !c.gone && !c.out && (c.stillT || 0) > 1 && near(z, c.pj.s, 60)) || jobs.length > 0;
      z.calm = live || busy ? 0 : z.calm + dt;
      if (!z.end && z.calm > 4 && z.t > 6) z.end = z.t;
      if (z.end && z.t - z.end > 2.5) { for (const p of z.parts) if (p.zone === z) p.zone = -1; zones.splice(i, 1); continue; }
      if (z.flag === 'vsc' && !z.end) anyVsc = true;
      // dessin : poste (drapeau jaune agité) + commissaires à pied
      if (body) {
        const wave = z.flag !== 'none' && !z.end, pa = Math.sin(G.time * 7 + i) * 0.9;
        if (fi < MAXF) { Q.setFromAxisAngle(Y, Math.atan2(G.camera.position.x - z.post.x, G.camera.position.z - z.post.z)); M.compose(V.set(z.post.x, 0, z.post.z), Q, S1); body.setMatrixAt(fi, M); M.compose(V.set(z.post.x, 1.15, z.post.z), Q, S1); head.setMatrixAt(fi, M); fi++; }
        if (wave && flagI < flag.count) { Q.setFromAxisAngle(Y, z.postYaw + pa); M.compose(V.set(z.post.x, 1.9 + Math.sin(G.time * 7 + i) * 0.25, z.post.z), Q, S1); flag.setMatrixAt(flagI++, M); }
        for (const m of z.crew) {
          if (fi >= MAXF) break; const walk = m.st === 'go' || m.st === 'back', bob = walk ? Math.abs(Math.sin(G.time * 9 + m.ph)) * 0.08 : m.st === 'work' ? Math.abs(Math.sin(G.time * 5 + m.ph)) * 0.05 : 0;
          Q.setFromAxisAngle(Y, m.yaw || 0); const bend = m.st === 'work' ? 0.45 : 0;
          M.compose(V.set(m.x, bob, m.z), Q, S1); if (bend) M.multiply(MB.makeRotationX(bend)); body.setMatrixAt(fi, M);
          M.compose(V.set(m.x + Math.sin(m.yaw || 0) * bend * 0.6, 1.15 + bob - bend * 0.25, m.z + Math.cos(m.yaw || 0) * bend * 0.6), Q, S1); head.setMatrixAt(fi, M); fi++;
        }
      }
    }
    if (body) { for (let k = fi; k < MAXF; k++) { body.setMatrixAt(k, ZERO); head.setMatrixAt(k, ZERO); } for (let k = flagI; k < flag.count; k++) flag.setMatrixAt(k, ZERO); body.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = flag.instanceMatrix.needsUpdate = true; }
    // VSC : vitesse limitée tant qu'une zone le demande, puis « fin de VSC » et drapeau vert
    if (vsc) {
      vsc.t += dt; if (R.flag === 'yellow' || R.red) { stopVSC(G, true); }
      else {
        Caution.cap = vsc.v;
        if (!anyVsc && vsc.end < 0 && vsc.t > 10) { vsc.end = vsc.t; G.flagBanner = { txt: T('FIN DE LA VSC'), cls: 'yel', until: G.time + 2.4 }; }
        if (anyVsc) vsc.end = -1;
        if (vsc.end >= 0 && vsc.t - vsc.end > 3) stopVSC(G, false);
      }
    }
    // jaune local : les IA ralentissent dans la zone (pas pour le derby : c'est le principe)
    const D = G.curDisc || DISC.stock, slow = D.id !== 'derby' && R.flag !== 'yellow' && !R.red && !R.single && !vsc;
    for (const c of G.cars) {
      if (!c.ai || c.gone || c.absent) continue;
      const z = slow && zoneAt(c.pj.s);
      if (z) { c.capV = Math.max(12, 0.72 * (c.P ? c.P.vMax : 60)); c._zcap = true; }
      else if (c._zcap) { c._zcap = false; if (R.flag !== 'yellow' && !R.red && !R.single) c.capV = 0; }
    }
  }
  /* un commissaire : va au travail le plus proche, s'en occupe, revient à son poste */
  function work(G, z, m, jobs, dt) {
    const sp = m.st === 'go' ? 4.6 : m.st === 'back' ? 2.6 : 0;          // ils courent vers l'incident, rentrent en marchant
    if (m.st === 'home' || m.st === 'back') {
      const j = jobs.find((q) => !z.crew.some((o) => o !== m && o.job && (o.job.car ? o.job.car === q.car : o.job.part === q.part)));
      if (j) { m.job = j; m.st = 'go'; }
    }
    if (m.job && (m.job.car ? m.job.car.gone || m.job.car.pit : !m.job.part.on || m.job.part.zone !== z)) { m.job = null; m.st = 'back'; }
    if (m.st === 'go' && m.job) { const o = m.job.car || m.job.part; const dx = o.x - m.x, dz = o.z - m.z, d = Math.hypot(dx, dz); m.tx = o.x - dx / (d || 1) * (m.job.car ? 2.6 : 0.6); m.tz = o.z - dz / (d || 1) * (m.job.car ? 2.6 : 0.6); }
    if (m.st === 'back') { m.tx = m.hx; m.tz = m.hz; }
    if (sp) {
      const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz); m.yaw = Math.atan2(dx, dz);
      if (d < 0.3) { if (m.st === 'go') { m.st = 'work'; m.t = 0; } else m.st = 'home'; }
      else { const k = Math.min(1, sp * dt / d); m.x += dx * k; m.z += dz * k; }
    }
    if (m.st === 'work') {
      m.t += dt; const j = m.job;
      if (!j) { m.st = 'back'; return; }
      const o = j.car || j.part; m.yaw = Math.atan2(o.x - m.x, o.z - m.z);
      if (j.part && m.t > 2.4) { Parts.remove(j.part); m.job = null; m.st = 'back'; }          // débris ramassé
      if (j.car && m.t > 5) {
        const c = j.car;
        if (!c.pit && (c.out || (c !== G.player && (c.stillT || 0) > 3))) G.tow(c);          // pas une voiture arrêtée à son stand                           // épave évacuée (la dépanneuse / la grue)
        m.job = null; m.st = 'back';
      }
    }
  }
  function zoneAt(s) { for (const z of zones) if (!z.end && z.flag !== 'none' && z.flag !== 'sc') { const d = Track.wrapDelta(s, z.s); if (d > -150 && d < 40) return z; } return null; }
  function clear(G) { zones.length = 0; if (vsc) { vsc = null; G.race.vsc = false; } }

  /* ---------- dépassements sous jaune (le joueur) ---------- */
  const prevRel = new Map(), pend = [];
  function legal(G, c) {
    if (!c || c.gone || c.out || c.absent || c.pit || c.finished) return false;
    if (Math.hypot(c.vx, c.vz) < 9 || (c.stillT || 0) > 0.3 || c.dmg >= 70) return false;              // accidentée, arrêtée, au ralenti
    if (Math.abs(c.pj.lat) > Track.apronLat + 0.5 || Track.inPit(c.pj.s, c.pj.lat)) return false;      // hors piste ou aux stands
    for (const z of zones) if (z.cars.includes(c) && !z.end) return false;                              // impliquée dans l'incident
    return true;
  }
  function passCheck(G, dt) {
    const R = G.race, p = G.player;
    const sc = R.flag === 'yellow' && R.cphase && !R.formation, z = zoneAt(p.pj.s), D = G.curDisc || DISC.stock;
    const active = R.state === 'green' && !p.pit && !p.out && !p.gone && (sc || !!vsc || (z && D.id !== 'derby'));
    if (!active) { prevRel.clear(); pend.length = 0; return; }
    for (const c of G.cars) {
      if (c === p) continue;
      if (!legal(G, c) || Math.abs(Track.wrapDelta(c.pj.s, p.pj.s)) > 60) { prevRel.delete(c); continue; }
      const tol = R.rolling || R.cphase === 'restart' ? 7 : 2.5, was = prevRel.get(c), rel = c.dist > p.dist + tol ? 1 : c.dist < p.dist - tol ? -1 : was || (c.dist > p.dist ? 1 : -1); prevRel.set(c, rel);          // marge : rouler côte à côte (ou se ranger en double file) n'est pas doubler
      if (was === 1 && rel === -1 && !pend.some((q) => q.c === c)) { pend.push({ c, t: 0 }); G.toast(T(R.rolling ? 'Dépassement interdit avant le départ : rends la place à {n} !' : 'Dépassement sous drapeau jaune : rends la place à {n} !', { n: c.name }), 2400); }
    }
    for (let i = pend.length - 1; i >= 0; i--) {          // chaque voiture doublée à tort : 6 s pour rendre la place
      const q = pend[i]; q.t += dt;
      if (!legal(G, q.c) || q.c.dist > p.dist) pend.splice(i, 1);                                          // place rendue, ou la voiture s'est arrêtée / est rentrée
      else if (q.t > 6) { pend.splice(i, 1); Rules.penalize(G, p, 'yellow'); pend.length = 0; break; }   // une seule pénalité à la fois
    }
  }
  return { report, decide, update, passCheck, group, zoneAt, clear, get zones() { return zones; }, get vsc() { return vsc; } };
})();
let prevIncident = null;

/* ---------- branchements ---------- */
{
  const G = Game;
  prevIncident = G.incident;
  /* incident(voiture, nature, choc) : crash (choc ≥ 13 m/s), out (voiture hors d'usage), stopped (arrêtée sur la piste) */
  G.incident = function (car, kind, vn, other) {
    if (!car) return prevIncident.call(this);
    const z = Incidents.report(this, car, kind || 'crash', vn || 0); if (other && z) Incidents.report(this, other, kind || 'crash', vn || 0);
    if (z) Incidents.decide(this, z, prevIncident); else if (this.race.flag === 'yellow') prevIncident.call(this);
  };
  Rules.yellowPass = function (G2, dt) { Incidents.passCheck(G2, dt); };
  const up = G.update; G.update = function (dt) { up.call(this, dt); try { Incidents.update(this, dt); if (!this.paused) Cones.update(dt, this.cars); } catch (e) { if (!this._incErr) { this._incErr = 1; console.warn(e); } } };          // cônes renversés (04g-barriers.js)
  const sr = G.startRace; G.startRace = function (seed) { Incidents.clear(this); Cones.restore(); return sr.apply(this, arguments); };          // nouvelle course : cônes relevés
  /* bandeau du haut : jaune local près de soi, VSC */
  const hud = G.updateHud; G.updateHud = function (dt) {
    hud.call(this, dt); const R = this.race, p = this.player; if (!p || R.state !== 'green') return;
    const md = $('mode'), ff = $('flagFrame'); if (!md) return;
    let txt = null;
    if (Incidents.vsc) txt = T('VSC');
    else if (R.flag !== 'yellow') { const z = Incidents.zoneAt(p.pj.s + 120) || Incidents.zoneAt(p.pj.s); if (z) txt = T('JAUNE LOCAL'); }
    if (txt) { if (md._v !== txt) { md._v = txt; md.textContent = txt; } md.classList.add('yel'); if (ff) ff.classList.toggle('on', !!Incidents.vsc); }
  };
}
