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
      const dirt = Track.dirtAt ? Track.dirtAt(car.pj ? car.pj.s : 0) : !!Track.dirt, k = Math.min(1, imp / 10);
      if (typeof FX !== 'undefined' && FX.smoke) for (let n = 0; n < 3 + k * 5; n++) FX.smoke(car.x + (Math.random() - 0.5) * 2.4, g + 0.3, car.z + (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 3, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 3, 1.6 + k * 1.8, 1.2 + k, dirt ? 0.55 : 0.62, dirt ? 0.47 : 0.6, dirt ? 0.36 : 0.58, 0.45);
      if (car === Game.player) {
        if (typeof ChaseCam !== 'undefined') ChaseCam.shake = Math.max(ChaseCam.shake, 0.25 + k * 0.6);
        if (typeof Sound !== 'undefined' && Sound.thud) Sound.thud(4 + imp);
        if (Game.rumble) Game.rumble('land', 0.4 + k * 0.6, 120 + k * 140);
      }
    }
  }
  const sc = syncCar;
  syncCar = function (car, dt) {
    sc.apply(this, arguments);
    const d = Track.def;
    if (!d || !d.jumps || car.gone || car.hold || !(dt > 0)) { car.air = null; car._gy = null; car._vyG = null; return; }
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
  const sr = Game.startRace;
  Game.startRace = function () { const r = sr.apply(this, arguments); for (const c of this.cars || []) { c.air = null; c._gy = null; c._vyG = null; c.landT = 0; } return r; };
}
