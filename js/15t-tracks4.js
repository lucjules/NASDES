'use strict';
/* =====================================================================
   15t. OVALIA 3 · LOT 8 : SAUTS (Stade des Titans, Carrière de Roche-Grise, crêtes de la Boucle Sauvage)
   Sur les circuits marqués « jumps », la voiture quitte le sol quand le relief retombe plus vite que la gravité :
   vol balistique (presque plus d'adhérence ni de direction), le nez suit doucement la pente, réception avec poussière,
   choc sourd et caméra qui tremble. Ailleurs, rien ne change : les voitures restent collées à la piste comme avant.
   ===================================================================== */
{
  const GRAV = 9.81;
  /* en l'air : la vitesse est conservée, les pneus ne mordent presque plus */
  const st = stepCar;
  stepCar = function (car, h) {
    if (!car.air) return st(car, h);
    const vx = car.vx, vz = car.vz, w = car.w;
    st(car, h);
    car.vx = vx + (car.vx - vx) * 0.06; car.vz = vz + (car.vz - vz) * 0.06; car.w = w + (car.w - w) * 0.15;
  };
  function land(car, A, g) {
    const imp = Math.max(0, (car._vyG || 0) - A.vy);          // vitesse verticale relative au sol à l'impact
    car.air = null; car._vyG = null; car.landT = 0.25;
    if (imp > 3) {
      car.vx *= 0.985; car.vz *= 0.985;
      const k = Math.min(1, imp / 10); CarFx.land(car, k, g);          // poussière de la réception, selon le sol (06-fx.js)
      if (car === Game.player) {
        if (typeof ChaseCam !== 'undefined') ChaseCam.shake = Math.max(ChaseCam.shake, 0.25 + k * 0.6);
        if (typeof Sound !== 'undefined' && Sound.thud) Sound.thud(4 + imp);
        if (Game.rumble) Game.rumble('land', 0.4 + k * 0.6, 120 + k * 140);
      }
    }
  }
  const sc = syncCar;
  syncCar = function (car, dt) {
    const moved = !car.visInit;          // voiture posée ailleurs (place) : nouveau départ, remise en piste
    sc.apply(this, arguments);
    if (car.ovLift != null) {          // replay, flashback : le vol enregistré, sans rien simuler (avant : un rembobinage rapide des bosses faisait décoller les voitures, 3 m trop haut)
      if (car.ovAir) { car.y += car.ovAir; car.group.position.y += car.ovAir; car.group.rotation.x += car.ovPitch || 0; }
      if (car.landT > 0) car.pivot.position.y = 0; return;
    }
    const d = Track.def;
    if (!d || !d.jumps || car.gone || car.hold || !(dt > 0)) { car.air = null; car._gy = null; car._vyG = null; return; }
    /* une voiture déplacée n'a pas sauté : la différence de hauteur entre les deux endroits passait pour une vitesse, et au nouveau départ après un
       drapeau rouge tout le plateau montait jusqu'à 18 m */
    if (moved || (car._gy != null && Math.abs(car.y - car._gy) > dt * (Math.hypot(car.vx, car.vz) + 3))) { car.air = null; car._gy = car._vyG = null; if (car.landT > 0) { car.landT = 0; car.pivot.position.y = 0; } }
    const g = car.y;          // hauteur du sol sous la voiture (fixée par syncCar)
    if (car.air) {
      const A = car.air; A.vy -= GRAV * dt; A.y += A.vy * dt; A.t += dt;
      if (A.y <= g || A.t > 4) land(car, A, g);
      else { car.group.position.y += A.y - g; car.y = A.y; A.p += (car.vp - A.p) * (1 - Math.exp(-dt * 1.6)) + dt * 0.05; car.group.rotation.x = A.p; }
    } else if (car._gy != null) {
      const vyG = (g - car._gy) / dt;
      if (car._vyG != null && car._vyG > 2 && vyG < car._vyG - GRAV * dt * 1.08) {          // le sol se dérobe plus vite que la chute libre : décollage
        car.air = { y: car._gy + car._vyG * dt - 0.5 * GRAV * dt * dt, vy: car._vyG - GRAV * dt, t: 0, p: car.group.rotation.x };
        if (car.air.y > g) { car.group.position.y += car.air.y - g; car.y = car.air.y; } else car.air = null;
      }
      car._vyG = vyG;
    }
    if (car.landT > 0) { car.landT -= dt; car.pivot.position.y = -0.12 * Math.sin(Math.max(0, car.landT) / 0.25 * Math.PI); }          // la suspension s'écrase à la réception
    car._gy = g;
  };
  Game.airStart = function () { for (const c of this.cars || []) { c.air = null; c._gy = null; c._vyG = null; if (c.landT > 0) c.pivot.position.y = 0; c.landT = 0; } };          // landT : course relancée en pleine réception, la caisse restait enfoncée dans ses roues ; refonte R14 : appelé par Game.startRace
}
