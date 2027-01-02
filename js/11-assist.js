'use strict';
/* =====================================================================
   8c. AIDES À LA CONDUITE — uniquement sur la voiture du joueur (niveau 0 : aucune · 1 : légère · 2 : forte)
   Chaque aide a son réglage (docs/AIDES.md) : direction (`assist`), freinage (`brakeA`), stabilité (`esp`), et dans stepCar ABS (`abs`) et antipatinage (`tc`).
   • Tenue de couloir (direction) : quand le joueur lâche la direction, la voiture garde son couloir (poursuite de la ligne, comme l'IA) ; dès qu'il braque, l'aide s'efface.
   • Protection de virage (freinage) : le gaz est coupé (puis un peu de frein au niveau 2) quand la vitesse dépasse ce que l'adhérence permet dans le virage à venir.
   Le but : un clavier ou un doigt ne peut pas doser la direction au centième ; l'aide absorbe les micro-corrections sans supprimer la conduite.
   ===================================================================== */
const Assist = (() => {
  const T = Track, tmp = {}, _p = { vMax: 0, accel: 0, grip: 0, brake: 0 };
  const STEER = [0, 0.72, 0.95];          // poids de l'aide quand le joueur lâche la direction
  const BRAKE = [null, { kLim: 1.04, brake: 0 }, { kLim: 0.95, brake: 1 }];          // légère : coupe le gaz si on va tout droit dans le mur ; forte : freine aussi
  let lane = 0, laneOn = false, level = 0, blv = 0, act = 0, sMem = 0;
  /* vitesse maximale tenable d'ici 260 m dans le couloir latT (limite d'adhérence × k, avec anticipation du freinage) */
  function limitAhead(car, grip, latT, k, dec = 10) {
    const s = car.pj.s, a = car.P.aero || 0, gf = grip / (_p.bankK || 1), g0 = a ? gf / aeroF(a, car.vf) : gf, rb = Phys.bank && !car.fun; let best = 1e9;          // appui : adhérence à la vitesse du virage ; dévers du virage visé (mode Réaliste)
    for (let d = 0; d <= 260; d += 20) {
      const r = T.cornerRadius(s + d, latT); if (r === Infinity) continue;
      const lim = cornerSpeed(k, rb ? g0 * Real.bankAt(g0, s + d) : g0, a, Math.max(40, r));
      best = Math.min(best, Math.sqrt(lim * lim + 2 * dec * d));
    }
    return best;
  }
  /* raw : {steer, thr, brk} bruts du joueur -> out : entrées assistées */
  function apply(car, raw, dt, out) {
    out.steer = raw.steer; out.thr = raw.thr; out.brk = raw.brk;
    act = Math.max(0, act - dt * 2.5);
    help(car, raw, out);
    if (car.esp) stab(car, out);
    return out;
  }
  /* aide de stabilité (audit 8, lot B ; réglage « esp ») : en survirage, passé le seuil de l'aide (ESP_LV, 05-car.js), le gaz est réduit
     (moyenne : jusqu'à −45 %, complète : −80 %) ; le plafond de rotation, lui, est dans stepCar */
  function stab(car, out) {
    const e = espLv(car); if (!e || car.P.slide || Track.dirt || car.vf < 8 || car.w * car.vl >= 0) return;          // pas sur les séries qui glissent exprès (SLIDE_DISC)
    const b = Math.atan2(Math.abs(car.vl), car.vf) * 57.3, b1 = e[1] + (car.P.ap || 0) * (car.esp === 2 ? 0.75 : 0.95); if (b <= b1) return;          // ap : angle où le pneu de cette voiture donne tout
    out.thr *= 1 - (car.esp === 2 ? 0.8 : 0.45) * smooth01((b - b1) / 4); act = Math.max(act, 0.6);
  }
  function help(car, raw, out) {
    const W = STEER[level], L = BRAKE[blv]; if (!W && !L) { laneOn = false; return out; }
    const pj = car.pj, v = Math.hypot(car.vx, car.vz);
    if (car.sd) { laneOn = false; return out; }          // dérapage lancé par le joueur (drift) : il garde la main
    if (car.out || car.pit || car.finished || car.surface !== 0 || v < 20 || Math.abs(car.vl) > Math.max(5.5, 1.6 * (car.P.apT || 0) * v) || Math.abs(pj.lat) > T.HW) { laneOn = false; return out; }   // pas d'aide à l'arrêt, hors piste, en glissade, aux stands
    const pf = carPerf(car, _p), grip = pf.grip, mag = Math.abs(raw.steer);
    // --- direction
    if (!laneOn || mag > 0.2) { lane = pj.lat; laneOn = true; }          // le joueur conduit : le couloir mémorisé suit la voiture
    lane = clamp(lane, -T.HW + 3.4, T.HW - 3.4);                          // jamais plus près que 3,4 m des murs
    const Ld = Math.max(16, 0.55 * v + 6);
    T.frame(pj.s + Ld, tmp);
    const err = normAngle(Math.atan2(tmp.x + tmp.lx * lane - car.x, tmp.z + tmp.lz * lane - car.z) - capRoute(car));
    if (W && Math.abs(err) < 0.5) {
      const wDes = v * 2 * Math.sin(err) / Ld, wCap = 1.1 * grip / Math.max(v, 4), x = clamp(wDes / wCap, -1, 1);
      const xs = Math.sign(x) * Math.pow(Math.abs(x), 1 / 1.25);
      const a = W * (1 - smooth01((mag - 0.05) / 0.45));                // poids de l'aide : 0 si le joueur braque franchement
      out.steer = raw.steer * (1 - a) + xs * a;
      if (a > 0.3 && Math.abs(xs) > 0.15) act = 1;
    }
    // --- vitesse : protection de virage
    if (!L) return out;
    const lim = limitAhead(car, grip, pj.lat, L.kLim);
    if (v > lim) {
      const over = v - lim;
      out.thr = raw.thr * clamp(1 - over / 3, 0, 1);
      if (L.brake && over > 1.5) out.brk = Math.max(raw.brk, clamp((over - 1.5) / 6, 0, 0.9));
      act = 1;
    }
    return out;
  }
  const limit = (car, k, dec) => limitAhead(car, carPerf(car, _p).grip, car.pj.lat, k, dec);          // dec : ralentissement compté (m/s²) ; plus il est doux, plus on est prévenu tôt
  return { apply, limit, set level(v) { level = v; laneOn = false; }, get level() { return level; }, set brake(v) { blv = v | 0; }, get brake() { return blv; }, get active() { return act; }, reset() { laneOn = false; act = 0; } };
})();

