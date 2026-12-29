'use strict';
/* =====================================================================
   7c. PLAFONDS : ce qui passe au-dessus de la piste (tunnel, pont, passerelle, portique, toit d'une salle)
   Avant, la caméra ne connaissait pas ces obstacles : en Poursuite haute elle entrait dans la roche des tunnels et dans le tablier des ponts.
   La hauteur libre est mesurée une fois par circuit, sur les vrais triangles du décor : un nouveau décor n'a rien à déclarer.
   La caméra commence à descendre avant l'obstacle (PENTE), se rapproche de la voiture, puis remonte derrière lui.
   Une salle fermée (kart en salle) pose aussi `mesh.userData.salle = { x, z, a, hw, hl, y }` sur un objet de son décor : centre, angle du grand
   côté (comme le cap d'une voiture), demi-largeur, demi-longueur et hauteur du plafond ; la caméra reste alors entre les murs. `ouvert` : grande porte du côté x+ ; dehors, la caméra est libre (Salles.prof).
   Détail : docs/CAMERAS.md
   ===================================================================== */
const Plafonds = (() => {
  const PAS = 1, CASE = 12, PENTE = 0.04, LIBRE = 99, BAS = 1.6, HAUT = 14, MARGE = 0.45, LONG = 60;          // mètres ; PENTE : descente de la caméra par mètre de piste
  let of = null, n = 0, raw = null, doux = null, sous = null, salles = [], any = false;

  /* lit le décor : pour chaque mètre de piste et sur trois lignes (milieu, deux bords), le triangle le plus bas au-dessus de la route */
  function mesure(env) {
    of = env; n = Math.max(1, Math.ceil(Track.total / PAS)); raw = new Float32Array(n).fill(LIBRE); doux = raw; sous = new Uint8Array(n); salles = []; any = false;
    const f = {}, PX = [], PY = [], PZ = [], cases = new Map(), key = (i, j) => i * 65536 + j; let y0 = 1e9;
    for (let i = 0; i < n; i++) {
      Track.frame(i * PAS, f); const el = Track.elevAt(i * PAS);
      for (const lat of [-Track.HW + 1.5, 0, Track.HW - 1.5]) {
        const x = f.x + f.lx * lat, z = f.z + f.lz * lat, y = el + Track.heightAt(f.bank || 0, lat), k = key(Math.floor(x / CASE), Math.floor(z / CASE)), p = PX.length;
        PX.push(x); PY.push(y); PZ.push(z); if (y < y0) y0 = y; const L = cases.get(k); if (L) L.push(p); else cases.set(k, [p]);
      }
    }
    const M = new THREE.Matrix4(), I = new THREE.Matrix4(), S = new THREE.Sphere();
    const pres = (x, z, r) => { for (let i = Math.floor((x - r) / CASE); i <= Math.floor((x + r) / CASE); i++) for (let j = Math.floor((z - r) / CASE); j <= Math.floor((z + r) / CASE); j++) if (cases.has(key(i, j))) return true; return false; };
    /* triangle debout : ses bords, pris tous les mètres, comptent pour les points de la route à moins de 1,1 m */
    const bord = (q) => {
      const lo = Math.min(q[1], q[4], q[7]);
      for (let a = 0; a < 3; a++) {
        const b = (a + 1) % 3, dx = q[b * 3] - q[a * 3], dy = q[b * 3 + 1] - q[a * 3 + 1], dz = q[b * 3 + 2] - q[a * 3 + 2], m = Math.min(80, Math.ceil(Math.hypot(dx, dz)));
        for (let k = 0; k <= m; k++) {
          const t = m ? k / m : 0, x = q[a * 3] + dx * t, z = q[a * 3 + 2] + dz * t, y = q[a * 3 + 1] + dy * t, L = cases.get(key(Math.floor(x / CASE), Math.floor(z / CASE))); if (!L) continue;
          for (const p of L) { const ex = PX[p] - x, ez = PZ[p] - z, h = y - PY[p]; if (ex * ex + ez * ez > 1.21 || h <= BAS || h >= HAUT || lo - PY[p] <= BAS) continue; const s = (p / 3) | 0; if (h < raw[s]) { raw[s] = h; any = true; } }
        }
      }
    };
    const lire = (g) => {
      const A = g.attributes.position, X = g.index, nt = ((X ? X.count : A.count) / 3) | 0, e = M.elements, q = new Float64Array(9);
      for (let t = 0; t < nt; t++) {
        for (let k = 0; k < 3; k++) { const v = X ? X.getX(t * 3 + k) : t * 3 + k, x = A.getX(v), y = A.getY(v), z = A.getZ(v); q[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
        if (Math.max(q[1], q[4], q[7]) < y0 + BAS) continue;
        const x0 = Math.min(q[0], q[3], q[6]), x1 = Math.max(q[0], q[3], q[6]), z0 = Math.min(q[2], q[5], q[8]), z1 = Math.max(q[2], q[5], q[8]);
        const D = (q[5] - q[8]) * (q[0] - q[6]) + (q[6] - q[3]) * (q[2] - q[8]); if ((x1 - x0) * (z1 - z0) > 4e5) continue;          // immense (ciel, fond)
        if (Math.abs(D) < 1.5 * Math.max(x1 - x0, z1 - z0)) { bord(q); if (Math.abs(D) < 1e-7) continue; }          // debout ou très étroit (banderole d'un portique) : il passe entre les points de mesure
        for (let i = Math.floor(x0 / CASE); i <= Math.floor(x1 / CASE); i++) for (let j = Math.floor(z0 / CASE); j <= Math.floor(z1 / CASE); j++) {
          const L = cases.get(key(i, j)); if (!L) continue;
          for (const p of L) {
            const x = PX[p], z = PZ[p]; if (x < x0 || x > x1 || z < z0 || z > z1) continue;
            const u = ((q[5] - q[8]) * (x - q[6]) + (q[6] - q[3]) * (z - q[8])) / D, v = ((q[8] - q[2]) * (x - q[6]) + (q[0] - q[6]) * (z - q[8])) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
            const h = u * q[1] + v * q[4] + (1 - u - v) * q[7] - PY[p], s = (p / 3) | 0; if (h > BAS && h < HAUT && h < raw[s]) { raw[s] = h; any = true; }
          }
        }
      }
    };
    env.updateMatrixWorld(true);
    env.traverseVisible((o) => {
      if (o.userData.salle) salles.push(o.userData.salle);
      const g = o.geometry, m = o.material; if (!o.isMesh || !g || !g.attributes.position || !m || o.userData.ceilOff) return;
      if (!Array.isArray(m) && (m.depthWrite === false || (m.transparent && m.opacity < 0.6))) return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
        M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, I); M.multiply(I); }
        S.copy(g.boundingSphere).applyMatrix4(M); if (!(S.radius > 0) || S.center.y + S.radius < y0 + BAS) continue;
        if (S.radius < 60 && !pres(S.center.x, S.center.z, S.radius)) continue;
        lire(g);
      }
    });
    if (!any) return;
    /* descente douce : la hauteur permise baisse de PENTE par mètre à l'approche d'un obstacle, des deux côtés */
    doux = raw.slice(); const d = PENTE * PAS;
    for (let k = 0; k < 2 * n; k++) { const i = k % n, a = doux[(i + n - 1) % n] + d; if (a < doux[i]) doux[i] = a; }
    for (let k = 2 * n - 1; k >= 0; k--) { const i = k % n, a = doux[(i + 1) % n] + d; if (a < doux[i]) doux[i] = a; }
    /* vraiment couvert : au moins LONG mètres de suite (un tunnel, une salle), pas un pont ni un portique */
    let st = 0; while (st < n && raw[st] < LIBRE) st++;
    if (st === n) sous.fill(1);
    else for (let k = 0; k < n;) { let l = 0; while (l < n && raw[(st + k + l) % n] < LIBRE) l++; if (l * PAS >= LONG) for (let j = 0; j < l; j++) sous[(st + k + j) % n] = 1; k += l + 1; }
  }
  const pret = () => { const env = Game.envGroup; if (env && env !== of) mesure(env); return !!raw; };
  const idx = (s) => (((Math.floor(s / PAS) % n) + n) % n);

  /* hauteur permise à la caméra au-dessus de la route, à l'abscisse s (99 : rien au-dessus) */
  const at = (s) => (pret() && any ? doux[idx(s)] - (doux[idx(s)] < LIBRE ? MARGE : 0) : LIBRE);
  const libre = (s) => (pret() ? raw[idx(s)] : LIBRE);
  /* la voiture est-elle sous un toit (tunnel, salle) ? L'hélicoptère n'y voit rien */
  const couvert = (s) => pret() && any && !!sous[idx(s)];
  /* ramène un point entre les murs et sous le plafond de la salle ; false s'il n'y a pas de salle */
  function dedans(p, m) {
    if (!pret() || !salles.length || (salles[0].ouvert && !(Salles.prof(p.x) > 0))) return false; m = m == null ? 0.6 : m; let R = null, bd = 1e9;
    for (const q of salles) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; R = q; } }
    const sn = Math.sin(R.a || 0), cs = Math.cos(R.a || 0), dx = p.x - R.x, dz = p.z - R.z, l = clamp(dx * sn + dz * cs, -R.hl + m, R.hl - m), w = clamp(dx * cs - dz * sn, -R.hw + m, R.hw - m);
    p.x = R.x + sn * l + cs * w; p.z = R.z + cs * l - sn * w; if (R.y != null) p.y = Math.min(p.y, R.y - MARGE); return true;
  }
  /* pour toute caméra posée près d'une voiture : sous ce qui couvre la piste (si elle est au-dessus de la piste), et entre les murs d'une salle */
  const PJ = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
  function borne(p, car) {
    if (!car || !car.pj || !pret() || !any) return; Track.project(p.x, p.z, PJ, car.pj.s);
    if (PJ.lat > Track.wallLat && PJ.lat < Track.apronLat + 1) { const h = at(PJ.s); if (h < LIBRE) p.y = Math.min(p.y, Track.elevAt(PJ.s) + h); }
    dedans(p);
  }
  return { at, libre, couvert, dedans, borne, mesure, get salles() { pret(); return salles; } };
})();
