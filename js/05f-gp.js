'use strict';
/* =====================================================================
   5g. GRAND PRIX ET ENDURANCE (OVALIA 3 · lot 2) : disciplines, silhouettes (monoplace de Grand Prix, prototype d'endurance), manches.
   start : 'standing' (départ arrêté aux feux) ou 'rolling' (départ lancé derrière la voiture de sécurité, par défaut).
   multi : course multi-classes (une part du plateau court dans une autre discipline, plus lente).
   ===================================================================== */
DISCIPLINES.push(
  { id: 'gp', name: 'Grand Prix', desc: 'Monoplaces de Grand Prix : départ arrêté, aileron mobile, deux gommes obligatoires en course longue.', tracks: ['road', 'roads', 'roadl', 'vallon', 'city', 'corniche', 'rovalin'], body: 'f1', start: 'standing', drs: true, twoComp: true, field: 22,
    k: { vMax: 1.3, accel: 1.45, grip: 1.6, brake: 1.7, mass: -550, draft: 0.55, wear: 1.2 } },
  { id: 'proto', field: 30, fieldDef: 30, name: 'Endurance', desc: 'Prototypes et GT sur la même piste : relais, nuit, trafic à gérer.', tracks: ['road', 'roadl', 'vallon', 'corniche', 'roval', 'rovalin', 'roads'], body: 'proto', start: 'rolling', relay: true, multi: { disc: 'gt', share: 0.45 },
    k: { vMax: 1.2, accel: 1.3, grip: 1.45, brake: 1.55, mass: -300, draft: 0.6, wear: 0.9 } }
);
for (const D of DISCIPLINES) DISC[D.id] = D;
DISC.gt.start = 'standing';          // GT : départ arrêté des courses sprint (série européenne « Sprint », championnat allemand)
DISC.hyper.start = 'rolling'; DISC.hyper.relay = true; DISC.hyper.field = 30; DISC.hyper.fieldDef = 30; DISC.hyper.multi = { disc: 'gt', share: 0.4 }; DISC.gt.relay = true;          // volet E : plateau d'endurance de 30, hypercars et GT sur la même piste, relais aussi en GT          // refonte R14 : comme au championnat du monde d'endurance, départ lancé et relais de pilotes (avant : départ arrêté, sans relais)

CFG.career.venues.push(
  { id: 'fgp', name: 'Grand Prix de la Ville Lumière', track: 'city', laps: 11, sky: 'night', weather: { rainP: 0.2, windMax: 3, temp: 22 }, grip: 1, wear: 1.1, mist: 1.05, pay: 1.4, pts: 1.5, note: 'Finale de nuit en ville · points ×1,5', tone: 'night' },
  { id: 'fendu', name: 'Grande Finale d\'Endurance', track: 'roadl', laps: 16, sky: 'golden', weather: { rainP: 0.35, windMax: 5, temp: 21 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1.5, pts: 1.5, note: 'Du soleil couchant à la nuit · points ×1,5 · relais' }
);

/* ---------- silhouettes : f1, fr et fs dans 05u-monoplaces.js ---------- */
/* volets mobiles (audit 8, lot D) : quand le DRS s'ouvre, le volet arrière pivote autour de son bord de fuite et son bord d'attaque se lève
   d'environ 8 cm (la fente entre le plan principal et le volet s'ouvre, comme en vrai) ; il se referme en 0,1 s au freinage.
   Un volet est l'élément d'aileron (pièce part) posé en (y, z) avec l'angle a et la corde c (Monoplace.flaps, 05u-monoplaces.js et 05u-epoques.js ;
   niveau de détail ≥ 1). Une époque peut n'en avoir aucun, ou deux : en 2026, l'aileron avant s'ouvre aussi. x0 : début du volet depuis l'axe.
   Ses sommets sont repérés une fois sur la forme au repos, puis tournés (positions et normales) seulement quand l'angle change */
function drsFlap(car, dt) {
  const FS = !car.vide && Monoplace.flaps(car.kind, car.mdl); if (!FS || !(car.lod >= 1) || !car.geo) return;
  const geo = car.geo, A = geo.attributes.position.array, N = geo.attributes.normal, NA = N ? N.array : null, R = car.restPos;
  if (!car._flap || car._flap.geo !== geo) {
    const part = geo.userData.part; if (!R || !part) return;
    car._flap = { geo, S: FS.map((F) => {
      const ca = Math.cos(F.a), sa = Math.sin(F.a), idx = [];
      for (let i = 0, n = R.length / 3; i < n; i++) {
        const ax = Math.abs(R[i * 3]); if (part[i] !== F.part || ax > F.w / 2 + 0.005 || ax < (F.x0 || 0) - 0.005) continue;
        const dy = R[i * 3 + 1] - F.y, dz = R[i * 3 + 2] - F.z, ly = dy * ca + dz * sa, lz = -dy * sa + dz * ca;
        if (Math.abs(ly) < 0.028 && Math.abs(lz) < F.c / 2 + 0.006) idx.push(i);
      }
      return { F, idx: Int32Array.from(idx), a: 0, hy: F.y + F.c / 2 * sa, hz: F.z - F.c / 2 * ca, py: 0, pz: 0 };
    }) };
  }
  let moved = false;
  for (const S of car._flap.S) {
    const F = S.F; if (!S.idx.length || (car.lost | 0) & (1 << F.part)) continue;
    const i0 = S.idx[0] * 3;
    if (S.a !== 0 && (Math.abs(A[i0 + 1] - S.py) > 1e-5 || Math.abs(A[i0 + 2] - S.pz) > 1e-5)) {          // forme remise au repos (flashback, réparation) : le volet est fermé
      if (Math.abs(A[i0 + 1] - R[i0 + 1]) < 1e-5 && Math.abs(A[i0 + 2] - R[i0 + 2]) < 1e-5) S.a = 0;
    }
    const want = car.drs ? F.open : 0; if (Math.abs(want - S.a) < 1e-4) continue;
    const na = want > S.a ? Math.min(want, S.a + 5 * dt) : Math.max(want, S.a - 6 * dt), d = -(na - S.a), cd = Math.cos(d), sd = Math.sin(d);
    for (const i of S.idx) {
      const o = i * 3, dy = A[o + 1] - S.hy, dz = A[o + 2] - S.hz;
      A[o + 1] = S.hy + dy * cd - dz * sd; A[o + 2] = S.hz + dy * sd + dz * cd;
      if (NA) { const ny = NA[o + 1], nz = NA[o + 2]; NA[o + 1] = ny * cd - nz * sd; NA[o + 2] = ny * sd + nz * cd; }
    }
    S.a = na; S.py = A[i0 + 1]; S.pz = A[i0 + 2]; moved = true;
  }
  if (moved) { geo.attributes.position.needsUpdate = true; if (N) N.needsUpdate = true; }
}
Object.assign(NEW_BODIES, { f1: { sx: 0.4, y: 0.4, top: 0.62 }, fr: { sx: 0.36, y: 0.4, top: 0.6 }, fs: { sx: 0.385, y: 0.4, top: 0.61 }, proto: { sx: 0.94, y: 0.42, top: 0.98 } });
{
  const bb = buildBody; buildBody = function (kind, bodyHex, accentHex, lv) { return kind === 'f1' || kind === 'fr' || kind === 'fs' ? Monoplace.build(kind, bodyHex, accentHex, lv) : bb(kind, bodyHex, accentHex, lv); };
}
