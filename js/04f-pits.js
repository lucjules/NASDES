'use strict';
/* =====================================================================
   4f. DÉCOR DES STANDS (OVALIA 4) — dessiné d'après la disposition calculée pour la course (03b-pits.js)
   - garages permanents (circuits routiers) : boxes profonds, bâtiment à étage (les garages eux-mêmes : 15s-pitlife.js)
   - ovales : muret des stands, chariots d'équipe avec leur mât, camions des équipes derrière quand il y a la place
   - ville et petits ovales : barrières, tentes des équipes, piles de pneus, caisses à outils
   - karting : petite barrière plastique, parasol, chariot à kart, quatre pneus, une chaise — deux mécaniciens
   - tondeuses : bottes de paille, cabanons de jardin, bidons, brouette
   - derby : blocs de béton, tas de ferraille, dépanneuse
   - camions monstres : blocs de béton hauts, pneus géants, grue
   Les éléments aux couleurs des équipes sont repeints au départ avec les vraies couleurs des voitures (PitPaint),
   y compris celles du joueur : changer sa peinture change aussi sa boîte. La boîte du joueur est signalée par un
   repère lumineux au sol et une flèche (PitMarker).
   La barrière intérieure s'ouvre devant les stands et passe derrière les boîtes : ce que l'on voit est ce qui arrête la voiture.
   ===================================================================== */

/* éléments aux couleurs des équipes : une seule série d'instances, repeinte à chaque départ */
const PitPaint = (() => {
  const UNIT = new THREE.BoxGeometry(1, 1, 1), M = new THREE.Matrix4(), C = new THREE.Color(), NEUTRAL = [0x2a7fd4, 0xf2f4f7], NEUTRAL2 = 0x1c2433;
  let list = [], mesh = null, hooks = [];
  function reset() { list = []; mesh = null; hooks = []; }
  /* stall : numéro de boîte ; role : 0 couleur principale, 1 couleur secondaire ; m : matrice (copiée) */
  function add(stall, role, m) { list.push({ stall, role, m: m.clone() }); }
  function hook(fn) { hooks.push(fn); }
  function build(parent) {
    if (!list.length) return;
    mesh = new THREE.InstancedMesh(UNIT, new THREE.MeshLambertMaterial({ color: 0xffffff }), list.length);
    list.forEach((e, i) => { mesh.setMatrixAt(i, e.m); mesh.setColorAt(i, C.setHex(0xffffff)); });
    mesh.frustumCulled = false; mesh.receiveShadow = true; parent.add(mesh);
  }
  /* voiture de chaque boîte (aucune en zone commune) */
  function owners(G) {
    const PT = CFG.pit, by = new Array(PT.count || 0).fill(null);
    if (!PT.pool && G && G.cars) for (const c of G.cars) if (c && !c.absent && c.pitStall != null && c.pitStall < by.length) by[c.pitStall] = c;
    return by;
  }
  function paint(G) {
    const by = owners(G);
    if (mesh) {
      list.forEach((e, i) => { const c = by[e.stall]; mesh.setColorAt(i, C.setHex(c ? (e.role === 1 ? c.accent : c.color) : e.role === 1 ? NEUTRAL2 : NEUTRAL[e.stall & 1])); });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    for (const h of hooks) { try { h(by); } catch (e) { /* décor en cours de reconstruction */ } }
  }
  return { reset, add, hook, build, paint, owners, get count() { return list.length; } };
})();

/* repère de la boîte du joueur : rectangle lumineux au sol, cadre, faisceau et flèche qui flotte au-dessus */
const PitMarker = (() => {
  let g = null, glow = null, frame = null, arrow = null, beam = null, t = 0;
  const C = new THREE.Color(), fr = {};
  function reset() { g = null; }
  function build(parent) {
    const PT = CFG.pit; if (!PT.K || PT.none) { g = null; return; }
    const w = Math.max(3.2, Math.min(PT.gap - 0.6, 7)), d = PT.K.box * 0.86;
    const mat = (o) => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false });
    g = new THREE.Group(); g.visible = false;
    glow = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat(0.3)); glow.position.y = 0.1; g.add(glow);
    frame = new THREE.Group();
    for (const [a, b, x, z] of [[w, 0.22, 0, d / 2], [w, 0.22, 0, -d / 2], [0.22, d, w / 2, 0], [0.22, d, -w / 2, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(a, b).rotateX(-Math.PI / 2), mat(0.95)); m.position.set(x, 0.12, z); frame.add(m); }
    g.add(frame);
    beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 7, 12, 1, true), mat(0.16)); beam.position.y = 3.5; g.add(beam);
    arrow = new THREE.Group();
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.2, 4).rotateX(Math.PI), mat(0.95)), shaft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.0, 0.42), mat(0.95));
    head.position.y = 0; shaft.position.y = 1.05; arrow.add(head, shaft); arrow.position.y = 4.2; g.add(arrow);
    g.traverse((o) => { if (o.material) { o.material.fog = true; o.renderOrder = 3; } });
    parent.add(g);
  }
  function spotFor(G, p) {
    const PT = CFG.pit;
    if (!PT.pool) return p.pitStall != null ? p.pitStall : Pit.stallOf(p);
    if (p.pitSpot != null) return p.pitSpot;
    const S = G.pitSpots || []; for (let k = PT.count - 1; k >= 0; k--) { const o = S[k]; if (!o || o.gone || o.pitSpot !== k) return k; }       // place qui serait prise en entrant
    return -1;
  }
  function update(G, dt) {
    if (!g || !G.player) return;
    const PT = CFG.pit, p = G.player, R = G.race, st = R && R.state;
    if (PT.none || !PT.K || p.absent || p.gone || BoxQ.la || !st || st === 'menu' || st === 'finished' || (G.special && G.special.id === 'ta')) { g.visible = false; return; }
    t += dt;
    const k = spotFor(G, p), wait = k < 0, s = wait ? G.pitHoldS(p) : PT.stall0 + PT.gap * k, lat = wait ? PT.lat : (PT.boxIn + PT.boxOut) / 2;
    Track.frame(s, fr); g.position.set(fr.x + fr.lx * lat, Track.elevAt ? Track.elevAt(s) : 0, fr.z + fr.lz * lat); g.rotation.y = Math.atan2(fr.lx, fr.lz);
    const ss = Track.sSigned(p.pj.s), inArea = Track.inPit(p.pj.s, p.pj.lat), coming = !!G.pitReq || (inArea && !(p.pit && p.pit.stage !== 'in')) || (p.pit && p.pit.stage === 'in');
    const serving = p.pit && p.pit.stage === 'service', near = Math.abs(Track.wrapDelta(p.pj.s, s)) < 400 || ss > PT.takeS - 200 && ss < PT.exitS;
    C.setHex(wait ? 0xff3b30 : p.color || 0xffc400);
    const pulse = 0.5 + 0.5 * Math.sin(t * 6);
    g.traverse((o) => { if (o.material) o.material.color.copy(C); });
    glow.material.opacity = serving ? 0.45 : coming ? 0.32 + 0.3 * pulse : 0.16;
    frame.children.forEach((m) => { m.material.opacity = coming || serving ? 0.95 : 0.55; });
    beam.visible = coming && !serving; beam.material.opacity = 0.1 + 0.12 * pulse;
    arrow.visible = coming && !serving; arrow.position.y = 4.0 + Math.sin(t * 3.2) * 0.45; arrow.rotation.y = t * 1.6;
    g.visible = near || coming || serving;
  }
  return { reset, build, update };
})();

/* profondeur des garages permanents (0 : pas de garages, un bloc les remplace) */
function PitGarageDepth() {
  const PT = CFG.pit; if (PT.kind !== 'garage' || !PT.K || PT.none) return 0;
  const d = Math.max(PT.eqOut, (PT.bldOut || 0) - 0.6) - PT.eqIn; return d >= 3.5 ? Math.min(d, 12) : 0;
}

/* panneau du limiteur à la vitesse de la catégorie */
function makePitSignTexture(kmh) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 140;
  const g = c.getContext('2d');
  g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 256, 140); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 128);
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 24px "Arial Black",Impact,Arial,sans-serif'; g.fillText(T('STANDS'), 128, 30);
  g.font = '900 78px "Arial Black",Impact,Arial,sans-serif'; g.fillText(String(Math.round(kmh)), 128, 88);
  return Miroir.suivi(c, AnisoTex.add(srgbTex(new THREE.CanvasTexture(c))));
}

/* empreinte des stands (dalle, matériel, bâtiments) : le décor commun et celui du lieu n'y posent rien */
function pitFootprint() {
  const PT = CFG.pit; if (!PT.K || PT.none) return null;
  const a = PT.stall0 - PT.gap * 0.5 - 4, b = PT.stall0 + (PT.count - 1) * PT.gap + PT.gap * 0.5 + 4, ramp = PT.laneOut + 1.2;
  const deep = Math.max(PT.slabOut, PT.bldOut || 0) + 2.5, q = {}, f = {};
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let s = PT.entryS - 4; s <= PT.exitS + 4; s += 4) for (const lat of [Track.apronLat, deep]) { Track.frame(s, f); const x = f.x + f.lx * lat, z = f.z + f.lz * lat; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  x0 -= 4; x1 += 4; z0 -= 4; z1 += 4;
  return (x, z) => {
    if (x < x0 || x > x1 || z < z0 || z > z1) return false;
    Track.project(x, z, q); const ss = Track.sSigned(q.s);
    if (ss < PT.entryS - 3 || ss > PT.exitS + 3 || q.lat < Track.apronLat + 0.2) return false;
    return q.lat < (ss > a - 2 && ss < b + 2 ? deep : ramp + 1.2);
  };
}

/* le complexe des stands, dans le décor du circuit (B : GeoBuilder du monde) ; renvoie la position du panneau du limiteur */
function buildPitArea(B, LEVEL, parent) {
  PitPaint.reset(); PitMarker.reset(); Enseignes.reset(LEVEL);
  const PT = CFG.pit, K = PT.K; if (!K || PT.none) return null;
  const kind = PT.kind, fr = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), UP = [0, 1, 0];
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), CYL6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), CONE = new THREE.ConeGeometry(0.5, 1, 8);
  const P = (s, lat, y) => { Track.frame(s, fr); return [fr.x + fr.lx * lat, y, fr.z + fr.lz * lat]; };
  const LV = LEVEL, rich = LV >= 1, full = LV >= 2;
  /* bande au sol entre deux abscisses (suit les virages) */
  const band = (sA, sB, latA, latB, y, col, step) => {
    const n = Math.max(1, Math.ceil(Math.abs(sB - sA) / (step || 4)));
    for (let i = 0; i < n; i++) {
      const s0 = sA + (sB - sA) * i / n, s1 = sA + (sB - sA) * (i + 1) / n, la0 = typeof latA === 'function' ? latA(s0) : latA, la1 = typeof latA === 'function' ? latA(s1) : latA, lb0 = typeof latB === 'function' ? latB(s0) : latB, lb1 = typeof latB === 'function' ? latB(s1) : latB;
      if (lb0 - la0 < 0.01 && lb1 - la1 < 0.01) continue;
      B.quad(P(s0, la0, y), P(s0, lb0, y), P(s1, lb1, y), P(s1, la1, y), typeof col === 'function' ? col(i) : col, UP);
    }
  };
  /* objet posé : a le long de la piste, h hauteur, d en travers ; y = centre */
  const mtx = (s, lat, y, a, h, d, rot, geo) => { Track.frame(s, fr); Q.setFromAxisAngle(Y, Math.atan2(fr.lx, fr.lz) + (rot || 0)); return M.compose(V.set(fr.x + fr.lx * lat, y, fr.z + fr.lz * lat), Q, SC.set(a, h, d)); };
  const put = (geo, s, lat, y, a, h, d, col, rot) => B.addGeo(geo, mtx(s, lat, y, a, h, d, rot), typeof col === 'function' ? col : () => col, 0);
  const paint = (k, role, s, lat, y, a, h, d, rot) => PitPaint.add(k, role, mtx(s, lat, y, a, h, d, rot));
  /* nom de l'écurie, numéro, face de roue : voir 04i-enseignes.js (vus depuis la piste, 1 cm devant leur support) */
  const nom = (k, s, lat, y, w, rot) => Enseignes.name(k, mtx(s, lat, y, 1, 1, 1, rot), w, -1), numero = (k, s, lat, y, w) => Enseignes.num(k, mtx(s, lat, y, 1, 1, 1), w, -1), TILT = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  const dessus = (s, lat, y, r, c) => Enseignes.wheel(c, mtx(s, lat, y, 1, 1, 1).multiply(TILT), r, 1);
  const tyres = (s, lat, n, r, col) => { dessus(s, lat, r * 0.72 * n + 0.012, r * 0.98, n % 3); for (let i = 0; i < n; i++) put(CYL, s, lat, r * 0.36 + i * r * 0.72, r * 2, r * 0.7, r * 2, (cx, cy, cz, nx, ny) => (i === n - 1 && ny > 0.5 ? rgb(col || 0x2a2c31) : rgb(0x1a1c20))); };

  const a = PT.stall0 - PT.gap * 0.5 - 4, b = PT.stall0 + (PT.count - 1) * PT.gap + PT.gap * 0.5 + 4, ramp = PT.laneOut + 1.2, apr = Track.apronLat;
  const WHITE = rgb(0xf2f4f7), YEL = rgb(0xffd23f), RED = rgb(0xd62839), slabA = rgb(kind === 'kart' || kind === 'mower' ? 0x6a6d71 : 0x64676b), slabB = rgb(kind === 'kart' || kind === 'mower' ? 0x65686c : 0x5f6266);
  const DIRTY = Track.dirt || kind === 'derby' || kind === 'monster', SL = DIRTY ? [rgb(0x6d5a43), rgb(0x67553f)] : [slabA, slabB];
  const deepAt = (s) => (s > a && s < b ? PT.slabOut : Math.min(ramp, PT.laneOut + 1.2));

  // ---- dalle (béton, terre battue pour le derby et les monstres), bords de voie, lignes du limiteur
  band(PT.entryS - 2, PT.exitS + 2, apr, deepAt, 0.055, (i) => SL[((i / 2) | 0) & 1], 4);          // 5 mm au-dessus de la ligne jaune du bas-côté, qu'elle recouvre à l'entrée et à la sortie
  band(PT.laneStart, PT.laneEnd, PT.laneIn - 0.15, PT.laneIn + 0.15, 0.07, WHITE);                       // bord de voie côté piste
  band(PT.entryS, PT.laneStart, apr + 0.2, apr + 0.5, 0.07, WHITE); band(PT.laneEnd, PT.exitS, apr + 0.2, apr + 0.5, 0.07, WHITE);   // lignes d'entrée et de sortie (on ne les coupe pas)
  band(Math.max(PT.laneStart, a), Math.min(PT.laneEnd, b), PT.boxIn - 0.12, PT.boxIn + 0.12, 0.07, WHITE);   // voie rapide / boîtes
  for (const s of [PT.laneStart, PT.laneEnd]) band(s - 0.5, s + 0.5, PT.laneIn, PT.laneOut, 0.075, YEL, 1);                   // limiteur : début et fin
  band(a + 2, b - 2, PT.eqIn - 0.1, PT.eqIn + 0.1, 0.07, YEL);                                           // limite des boîtes (muret, garages, matériel)

  // ---- boîtes : séparations, fond, repère au sol aux couleurs de l'équipe
  const edge = PT.stall0 - PT.gap / 2;
  for (let k = 0; k <= PT.count; k++) band(edge + k * PT.gap - 0.1, edge + k * PT.gap + 0.1, PT.boxIn, PT.boxOut, 0.072, WHITE, 1);
  band(edge, edge + PT.count * PT.gap, PT.boxOut - 0.12, PT.boxOut + 0.12, 0.072, WHITE);
  for (let k = 0; k < PT.count; k++) { const sk = PT.stall0 + k * PT.gap; paint(k, 0, sk, PT.boxOut - 0.75, 0.085, Math.min(PT.gap * 0.7, 4.2), 0.03, 0.9); }

  // ---- barrière des bretelles (là où la voie passe derrière l'ancienne barrière), fermetures aux deux bouts
  /* longueur de chaque bloc mesurée à sa place (dans un virage, à l'intérieur, 2,5 m de piste font moins de 2,5 m de mur : les blocs
     se chevauchaient de 60 cm, rouge dans blanc, en rayures qui bougent) ; 5 cm de recouvrement seulement entre blocs de même couleur */
  const fA = {}, fB = {}, segLen = (sa, sb, lat) => { Track.frame(sa, fA); Track.frame(sb, fB); return Math.hypot(fB.x + fB.lx * lat - fA.x - fA.lx * lat, fB.z + fB.lz * lat - fA.z - fA.lz * lat); };
  /* dans une épingle serrée, le muret passe de l'autre côté du centre du virage et revient sur lui-même : un bloc dont le milieu tombe
     dans un bloc déjà posé (autre que son voisin) est sauté */
  const WS = [], inWS = (x, z, skip) => WS.some((b, k) => k !== skip && Math.abs((x - b[0]) * b[2] + (z - b[1]) * b[3]) < b[4] + 0.1 && Math.abs(-(x - b[0]) * b[3] + (z - b[1]) * b[2]) < 0.3);
  const wallSeg = (s0, s1, lat, h, colFn) => { const n = Math.max(1, Math.ceil((s1 - s0) / 2.5)); let last = -1; for (let i = 0; i < n; i++) { const sa = s0 + (s1 - s0) * i / n, sb = s0 + (s1 - s0) * (i + 1) / n, c = colFn(i), ov = i + 1 < n && colFn(i + 1) === c ? 0.05 : 0, L = segLen(sa, sb, lat + 0.15) + ov;
    const ax = fA.x + fA.lx * (lat + 0.15), az = fA.z + fA.lz * (lat + 0.15), bx = fB.x + fB.lx * (lat + 0.15), bz = fB.z + fB.lz * (lat + 0.15), cx = (ax + bx) / 2, cz = (az + bz) / 2, dl = Math.hypot(bx - ax, bz - az) || 1;
    if (inWS(cx, cz, last)) continue; const ux = (bx - ax) / dl, uz = (bz - az) / dl; WS.push([cx, cz, ux, uz, L / 2]); last = WS.length - 1;
    Q.setFromAxisAngle(Y, Math.atan2(-uz, ux)); const hb = h + 0.01 * (((i / 2) | 0) & 1); M.compose(V.set(cx + ux * ov / 2, hb / 2, cz + uz * ov / 2), Q, SC.set(L, hb, 0.3)); B.addGeo(BOX, M, () => c, 0); } };          // un groupe sur deux 1 cm plus haut (leurs coins se recouvrent dans les virages) ; posé sur la corde (au milieu de l'arc, il débordait sur son voisin là où la piste se met à tourner)
  const rw = (i) => (((i / 2) | 0) & 1 ? WHITE : RED);
  if (Math.abs(ramp - Track.infLat) > 0.3) { wallSeg(PT.entryS - 1, a, ramp, 0.9, rw); wallSeg(b, PT.exitS + 1, ramp, 0.9, rw); }
  const cap = (s, l0, l1, h) => { if (Math.abs(l1 - l0) < 0.2) return; put(BOX, s, (l0 + l1) / 2, (h + 0.02) / 2, 0.34, h + 0.02, Math.abs(l1 - l0) + 0.3, rgb(0xc9ced6)); };          // 2 cm plus haute que le muret qu'elle ferme, et 4 cm plus épaisse (en ville, le bout d'un mur de pneus touchait sa face)
  cap(a, PT.eqIn, ramp, 0.9); cap(b, PT.eqIn, ramp, 0.9);
  cap(PT.entryS - 1, Track.infLat, ramp, 0.9); cap(PT.exitS + 1, Track.infLat, ramp, 0.9);

  // ---- façade : ce qui arrête la voiture au fond des boîtes, selon le type
  const fa = a + 0.2, fb = b - 0.2, fl = PT.eqIn;
  if (kind === 'oval') {                                                                // muret des stands, chapeau aux couleurs de chaque équipe
    wallSeg(fa, fb, fl, 1.05, () => rgb(0xe9ecf1));
    for (let k = 0; k < PT.count; k++) paint(k, 0, PT.stall0 + k * PT.gap, fl + 0.15, 1.1, PT.gap - 0.3, 0.12, 0.36);
    if (rich) for (let k = 0; k < PT.count; k++) nom(k, PT.stall0 + k * PT.gap, fl - 0.02, 0.62, Math.min(PT.gap * 0.62, 4));
  } else if (kind === 'street' || kind === 'short') {                                   // muret bas et grillage
    wallSeg(fa, fb, fl, 0.75, () => rgb(0xb9bec6));
    if (rich) for (let s = fa; s <= fb; s += 2.5) put(BOX, s, fl + 0.15, 1.35, 0.07, 1.2, 0.07, rgb(0x8d949e));
    if (rich) { put(BOX, (fa + fb) / 2, fl + 0.15, 1.9, fb - fa, 0.06, 0.05, rgb(0x8d949e)); put(BOX, (fa + fb) / 2, fl + 0.15, 1.2, fb - fa, 0.05, 0.04, rgb(0x8d949e)); }
  } else if (kind === 'kart') {                                                          // blocs de plastique rouges et blancs
    for (let s = fa, i = 0; s < fb; s += 1.05, i++) put(BOX, s + 0.5, fl + 0.22, 0.32, 0.98, 0.64, 0.44, i & 1 ? WHITE : RED);
  } else if (kind === 'mower') {                                                         // bottes de paille
    const pf = {}, paille = (s, lat, h, n) => { Track.frame(Track.wrap(s), pf); Paille.bale(B, pf.x + pf.lx * lat, h * Paille.BH, pf.z + pf.lz * lat, Math.atan2(pf.lx, pf.lz), n, !h); };
    for (let s = fa, i = 0; s < fb; s += 1.16, i++) paille(s + 0.58, fl + 0.3, 0, i);
    if (rich) for (let s = fa, i = 0; s < fb; s += 2.32, i++) paille(s + 1.16, fl + 0.3, 1, i + 700);
  } else if (kind === 'derby' || kind === 'monster') {                                   // blocs de béton (jersey), plus hauts pour les monstres
    const h = kind === 'monster' ? 1.25 : 0.9;
    for (let s = fa, i = 0; s < fb; s += 3.05, i++) { put(BOX, s + 1.5, fl + 0.32, h / 2, 3, h, 0.64, rgb(0xb9bdc4)); if (i & 1) put(BOX, s + 1.5, fl - 0.01, h * 0.6, 2.4, 0.18, 0.02, YEL); }          // bande jaune 2 cm devant le bloc (avant : 5 mm)
  } else if (LV < 0 || !PitGarageDepth()) {                                              // garages en Ultra bas (ou trop peu profonds) : un simple bloc
    put(BOX, (fa + fb) / 2, (PT.eqIn + Math.max(PT.eqOut, PT.bldOut)) / 2, 2.2, fb - fa, 4.4, Math.max(PT.eqOut, PT.bldOut) - PT.eqIn, rgb(0x8d95a5));
  }

  // ---- matériel de chaque équipe, derrière la façade
  const e0 = PT.eqIn + 0.2, e1 = PT.eqOut, eqD = e1 - e0, gap = PT.gap;
  for (let k = 0; k < PT.count && LV >= 0; k++) {
    const sk = PT.stall0 + k * gap, h = hash2(k, 31);
    if (kind === 'oval') {
      if (eqD > 1.6) { paint(k, 0, sk - gap * 0.18, e0 + Math.min(1.1, eqD / 2), 0.62, 1.5, 1.0, Math.min(1.2, eqD - 0.4)); paint(k, 1, sk - gap * 0.18, e0 + Math.min(1.1, eqD / 2), 1.16, 1.55, 0.08, Math.min(1.25, eqD - 0.35)); }   // chariot d'équipe
      if (rich) { put(BOX, sk - gap * 0.18, e0 + 0.5, 2.6, 0.08, 3.6, 0.08, rgb(0x9aa3b2)); paint(k, 1, sk - gap * 0.18, e0 + 0.5, 4.45, 1.8, 0.1, 1.2); }          // mât et pare-soleil
      if (rich && eqD > 1.4) tyres(sk + gap * 0.25, e0 + 0.7, 4, 0.34);
    } else if (kind === 'street' || kind === 'short') {
      const w = Math.min(gap * 0.82, 5.5), dd = Math.max(1.6, Math.min(eqD - 0.3, 4)), lc = e0 + 0.15 + dd / 2, hh = kind === 'short' ? 2.4 : 2.7;
      paint(k, 0, sk, lc, hh, w, 0.12, dd);                                                                                    // toit de la tente
      if (rich) { paint(k, 1, sk, lc - dd / 2, hh - 0.2, w, 0.3, 0.04); nom(k, sk, lc - dd / 2 - 0.03, hh - 0.2, Math.min(w * 0.9, 2.3)); for (const ds of [-1, 1]) for (const dl of [-1, 1]) put(BOX, sk + ds * (w / 2 - 0.05), lc + dl * (dd / 2 - 0.05), hh / 2, 0.06, hh, 0.06, rgb(0xc9ced6)); }   // bandeau, pieds
      if (rich) { tyres(sk - w * 0.3, lc + dd * 0.2, kind === 'short' ? 3 : 4, 0.33); put(BOX, sk + w * 0.28, lc, 0.45, 0.9, 0.9, 0.5, rgb(0xc0392b)); }
    } else if (kind === 'kart') {
      if (rich) { put(BOX, sk, e0 + eqD * 0.55, 1.05, 0.05, 2.1, 0.05, rgb(0xdedede)); paint(k, 0, sk, e0 + eqD * 0.55, 2.1, 2.0, 0.1, 2.0); }   // parasol
      put(BOX, sk - gap * 0.22, e0 + 0.6, 0.3, 1.0, 0.6, 0.45, rgb(0x8d949e));                                               // chariot à kart
      if (rich) { for (let i = 0; i < 4; i++) put(CYL, sk + gap * 0.22 + (i & 1) * 0.32, e0 + 0.45 + (i >> 1) * 0.32, 0.07, 0.28, 0.14, 0.28, rgb(0x1a1c20)); put(BOX, sk + gap * 0.05, e0 + eqD - 0.5, 0.25, 0.45, 0.5, 0.45, rgb(0x2a7fd4)); }   // 4 pneus, chaise
    } else if (kind === 'mower') {
      if (!(k & 1)) { const w = Math.min(gap * 1.4, 4.2), dd = Math.max(1.4, eqD - 0.6), lc = e0 + 0.3 + dd / 2;                 // cabanon de jardin (un pour deux)
        put(BOX, sk + gap * 0.5, lc, 1.0, w, 2.0, dd, rgb(0x8a5a35)); put(BOX, sk + gap * 0.5, lc, 2.15, w + 0.4, 0.3, dd + 0.4, rgb(0x4a3326));
        paint(k, 0, sk + gap * 0.5, lc - dd / 2 - 0.02, 0.9, w * 0.35, 1.6, 0.05); numero(k, sk + gap * 0.5, lc - dd / 2 - 0.055, 1.2, Math.min(w * 0.3, 0.7)); }
      if (rich) { put(BOX, sk - gap * 0.3, e0 + 0.4, 0.3, 0.3, 0.45, 0.2, rgb(0xd63a2a)); if (h < 0.5) put(BOX, sk + gap * 0.1, e0 + 0.5, 0.3, 1.1, 0.35, 0.6, rgb(0x2f8f46)); }   // bidon, brouette
    } else if (kind === 'derby') {
      if (rich && (k % 3 === 0)) for (let i = 0; i < 4; i++) put(BOX, sk + (hash2(k, i) - 0.5) * gap, e0 + 0.6 + hash2(i, k) * Math.max(0.2, eqD - 1.4), 0.3 + i * 0.25, 1.4 + hash2(k + i, 3), 0.5, 0.9, rgb([0x7a4b2a, 0x5d636d, 0x8a3b2a, 0x4a4e57][i]), hash2(k, i + 9) * 3);   // tas de ferraille
      paint(k, 0, sk, e0 + 0.6, 0.75, 0.9, 1.5, 0.08); numero(k, sk, e0 + 0.55, 1.1, 0.72); put(BOX, sk, e0 + 0.6, 0.75, 0.08, 1.5, 0.08, rgb(0x6d737c));          // panneau d'équipe, derrière les blocs de béton (avant : planté dedans)
      if (rich) tyres(sk + gap * 0.3, e0 + 0.8, 3, 0.36);
    } else if (kind === 'monster') {
      if (rich) { tyres(sk - gap * 0.25, e0 + 1.1, 2, 0.85, 0x3a3c42); }
      paint(k, 0, sk + gap * 0.15, e0 + 0.6, 1.6, 2.2, 0.9, 0.12); nom(k, sk + gap * 0.15, e0 + 0.53, 1.6, 2.1); put(BOX, sk + gap * 0.15, e0 + 0.65, 0.8, 0.12, 1.6, 0.12, rgb(0x6d737c));   // panneau d'équipe
    }
  }
  // camions des équipes derrière les stands d'ovale ; grue des monstres ; dépanneuse du derby ; étage au-dessus des garages
  const mid = (a + b) / 2, bOut = PT.bldOut || PT.eqOut;
  if (kind === 'oval' && bOut > PT.eqOut + 2 && LV >= 0) for (let k = 0; k < PT.count; k += 2) {
    const sk = PT.stall0 + (k + 0.5) * gap, lc = PT.eqOut + 0.4 + (bOut - PT.eqOut - 0.6) / 2, dd = Math.min(2.6, bOut - PT.eqOut - 1);
    paint(k, 0, sk, lc, 2.1, Math.min(gap * 1.7, 14), 3.2, dd); if (rich) nom(k, sk, lc - dd / 2 - 0.02, 2.6, Math.min(gap * 1.4, 8)); put(BOX, sk + Math.min(gap * 0.85, 7) + 1.1, lc, 1.5, 2.2, 3.0, dd, rgb(0x3a4152));
  }
  if (kind === 'monster' && rich) { put(BOX, mid, e1 - 1.2, 3.5, 0.6, 7, 0.6, rgb(0xf2b134)); put(BOX, mid + 2.5, e1 - 1.2, 6.8, 5.6, 0.5, 0.5, rgb(0xf2b134)); put(BOX, mid, e1 - 1.2, 0.6, 2.4, 1.2, 2.2, rgb(0x2b2f36)); }
  if (kind === 'derby' && rich) { const lc = e1 - 1.4; put(BOX, mid, lc, 1.2, 5.5, 1.4, 2.2, rgb(0xe07b24)); put(BOX, mid - 1.6, lc, 2.3, 2, 1.2, 2.1, rgb(0xe07b24)); put(BOX, mid + 2, lc, 2.4, 0.15, 2.6, 0.15, rgb(0x30343b)); }
  if (kind === 'garage' && rich && PT.bldOut > PT.eqOut + 2) {                          // étage vitré au-dessus des garages
    const l0 = PT.eqIn, l1 = Math.max(PT.eqOut, PT.bldOut - 0.6);
    put(BOX, mid, (l0 + l1) / 2 + 0.6, 6.3, b - a - 6, 3.6, l1 - l0 - 1.2, (cx, cy, cz, nx, ny) => (ny > 0.5 ? rgb(0x2b3245) : Math.abs(ny) < 0.5 ? rgb(0x4d7fa8) : rgb(0x8d95a5)));
    /* montants, allège et garde-corps : la façade vitrée se lit comme un étage (avant : une longue bande bleue) */
    const fv = l0 + 1.2, vl = b - a - 6; for (const [y, h, d] of [[4.85, 0.7, 0.1], [7.95, 0.3, 0.12], [6.9, 0.08, 0.1]]) put(BOX, mid, fv - 0.03, y, vl, h, d, h > 0.5 ? rgb(0xd9dde4) : rgb(0xc3c9d2));
    for (let s = mid - vl / 2; s <= mid + vl / 2 + 0.1; s += full ? 3 : 6) put(BOX, s, fv - 0.04, 6.4, 0.14, 3.2, 0.14, rgb(0xc3c9d2));
    put(BOX, mid, (l0 + l1) / 2, 8.25, b - a - 4, 0.3, l1 - l0, rgb(0x2b3245));
    if (typeof Tribunes !== 'undefined') Tribunes.club(B, put, P, a, b, l0, l1, LV);          // audit 8 (lot F3) : club et terrasse sur le toit, selon le lieu
  }
  // ---- panneau du limiteur, juste avant la voie, derrière la barrière
  const sS = PT.laneStart - 3, sl = ramp + 2.6, sp = P(sS, sl, 0);
  for (const d of [-1.9, 1.9]) put(BOX, sS, sl + d, 1.7, 0.2, 3.4, 0.2, rgb(0x9aa3b2));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.4), new THREE.MeshBasicMaterial({ map: makePitSignTexture(K.kmh) }));
  Track.frame(sS, fr); sign.position.set(sp[0], 3.3, sp[2]); sign.rotation.y = fr.th + Math.PI; parent.add(sign);          // face aux voitures qui arrivent (avant : le texte se lisait à l'envers)
  put(BOX, sS + 0.15, sl, 3.3, 0.06, 2.4, 4.4, rgb(0x59606c));          // dos du panneau
  PitMarker.build(parent);
  return { sign };
}
