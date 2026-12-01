'use strict';
/* =====================================================================
   3. CIRCUIT — ovale en « stade » : 2 lignes droites + 2 demi-cercles, sens anti-horaire
   Repère : x, z au sol, y vers le haut. Cap θ : avant = (sin θ, cos θ), gauche = (cos θ, -sin θ).
   Coordonnée curviligne s ∈ [0, total), s = 0 sur la ligne d'arrivée (milieu de la ligne droite des stands).
   Écart latéral `lat` : positif vers la GAUCHE (= l'intérieur de l'ovale).
   ===================================================================== */
const Track = (() => {
  const T = CFG.track;
  const L = T.straight, R = T.radius, W = T.width, HW = W / 2;
  const turnLen = Math.PI * R, total = 2 * L + 2 * turnLen, halfL = L / 2;
  const bankMax = T.bankDeg * Math.PI / 180;
  const wallLat = -(HW + T.wallGap);       // mur extérieur
  const apronLat = HW + T.apron;           // fin de l'accotement goudronné
  const infLat = HW + T.infield;           // barrière intérieure

  const bankProfile = (t) => bankMax * smooth01(t / T.bankRamp) * smooth01((turnLen - t) / T.bankRamp);

  /* point de l'axe à l'abscisse s -> o.{x,z,th,lx,lz,bank} (lx,lz = vecteur unitaire vers la gauche) */
  function frame(s, o) {
    let u = (s + halfL) % total; if (u < 0) u += total;
    if (u < L) {                                   // ligne droite des stands (cap +X)
      o.x = -halfL + u; o.z = R; o.th = Math.PI / 2; o.lx = 0; o.lz = -1; o.bank = 0;
    } else if (u < L + turnLen) {                  // virages 1-2
      const t = u - L, phi = t / R, sp = Math.sin(phi), cp = Math.cos(phi);
      o.x = halfL + R * sp; o.z = R * cp; o.th = Math.PI / 2 + phi; o.lx = -sp; o.lz = -cp; o.bank = bankProfile(t);
    } else if (u < 2 * L + turnLen) {              // ligne droite arrière (cap -X)
      const t = u - L - turnLen;
      o.x = halfL - t; o.z = -R; o.th = 1.5 * Math.PI; o.lx = 0; o.lz = 1; o.bank = 0;
    } else {                                       // virages 3-4
      const t = u - 2 * L - turnLen, phi = t / R, sp = Math.sin(phi), cp = Math.cos(phi);
      o.x = -halfL - R * sp; o.z = -R * cp; o.th = 1.5 * Math.PI + phi; o.lx = sp; o.lz = cp; o.bank = bankProfile(t);
    }
    return o;
  }

  /* position monde -> coordonnées piste : o.{s,lat,th,lx,lz,bank} */
  function project(x, z, o) {
    let u, lat, th, lx, lz, bank = 0;
    if (x > halfL) {
      const dx = x - halfL, r = Math.sqrt(dx * dx + z * z) || 1e-6, phi = Math.atan2(dx, z);
      u = L + phi * R; lat = R - r; th = Math.PI / 2 + phi; lx = -dx / r; lz = -z / r; bank = bankProfile(phi * R);
    } else if (x < -halfL) {
      const dx = x + halfL, r = Math.sqrt(dx * dx + z * z) || 1e-6, phi = Math.atan2(-dx, -z);
      u = 2 * L + turnLen + phi * R; lat = R - r; th = 1.5 * Math.PI + phi; lx = -dx / r; lz = -z / r; bank = bankProfile(phi * R);
    } else if (z >= 0) {
      u = x + halfL; lat = R - z; th = Math.PI / 2; lx = 0; lz = -1;
    } else {
      u = L + turnLen + (halfL - x); lat = z + R; th = 1.5 * Math.PI; lx = 0; lz = 1;
    }
    let s = u - halfL; if (s < 0) s += total;
    o.s = s; o.lat = lat; o.th = th; o.lx = lx; o.lz = lz; o.bank = bank;
    return o;
  }

  /* hauteur du revêtement : pivot sur le bord intérieur (y = 0), l'extérieur monte avec le devers */
  const heightAt = (bank, lat) => (HW - clamp(lat, -HW, HW)) * Math.tan(bank);
  /* 0 asphalte · 1 accotement · 2 herbe */
  const surfaceAt = (lat) => (lat > apronLat ? 2 : lat > HW ? 1 : 0);
  const wrap = (s) => { s %= total; return s < 0 ? s + total : s; };
  const sSigned = (s) => { s = wrap(s); return s > total / 2 ? s - total : s; };      // abscisse signée : négative juste avant la ligne
  /* la dalle des stands (voie, boîtes, bretelles) est du béton : adhérence normale */
  const inPit = (s, lat) => { if (lat <= apronLat || lat >= CFG.pit.slabOut) return false; const ss = sSigned(s); return ss > CFG.pit.entryS - 2 && ss < CFG.pit.exitS + 2; };
  /* rayon de l'axe à l'abscisse s (Infinity en ligne droite) */
  function radiusAt(s) {
    let u = (s + halfL) % total; if (u < 0) u += total;
    return (u >= L && u < L + turnLen) || u >= 2 * L + turnLen ? R : Infinity;
  }
  const wrapDelta = (a, b) => { let d = a - b; if (d > total / 2) d -= total; else if (d < -total / 2) d += total; return d; };

  return { L, R, W, HW, total, turnLen, halfL, bankMax, wallLat, apronLat, infLat, frame, project, heightAt, surfaceAt, wrap, wrapDelta, radiusAt, sSigned, inPit };
})();

