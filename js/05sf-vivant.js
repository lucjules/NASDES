'use strict';
/* =====================================================================
   5sf. CIRCUIT VIVANT (docs/CIRCUIT-VIVANT.md)
   Le circuit change pendant la course, et c'est annoncé :
   - barrière mobile : dans une ligne droite, une rangée de blocs rouges et blancs sort du sol et ferme une partie de la route, d'un côté, puis de l'autre ;
   - pont levant : même règle, mais c'est une moitié de la route qui se lève (ports, bord de mer, gorges) ;
   - raccourci : à l'intérieur d'un virage, une barrière s'efface et un chemin de terre battue s'ouvre pour la fin de la course.
   Tout dépend du tour du meneur : même course, mêmes mouvements. Un mur qui avance est le vrai mur du circuit (Barriers.outer / inner passent par Vif.mur) :
   chocs, étincelles et frottement sont ceux des autres murs. Les adversaires lisent Vif.bornes : la place qui reste devant eux (10-ai.js).
   Réglage : « Circuit vivant » (profile.opt.vif). Jamais en ligne, en contre-la-montre, en derby, en drift ni pendant les écoles.
   ===================================================================== */
const Vif = (() => {
  const PONT = /^(port|riviera|sea|gorge|sables|alpine)$/, ROUGE = 0xd62839, BLANC_ = 0xf2f4f7;
  let on = false, S = [], cut = null, grp = null, dit = false, clock = 0, hot = false;
  const f = {}, o = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), U = new THREE.Vector3(1, 1, 1), C = new THREE.Color();
  const pit = (s) => { const PT = CFG.pit, x = Track.sSigned(s); return PT.K && !PT.none && x > PT.entryS - 40 && x < PT.exitS + 40; };
  const lisse = (s) => !(Track.cross && Track.nearCross(s, 60)) && !(Track.sauts || []).some((j) => Math.abs(Track.wrapDelta(j, s)) < 80) && !(Track.def.joker && (() => { const a = Track.sOfU(Track.def.joker.u0), b = Track.sOfU(Track.def.joker.u1), l = Track.wrap(b - a); return Track.wrap(s - a + 20) < l + 40; })());
  /* où : les lignes droites assez longues, loin des stands et du départ ; un endroit par circuit, deux s'il est grand */
  function sites() {
    const d = Track.def, v = clamp(d.speedGoal || 40, 18, 90), L = [], HW = Track.HW;
    (d.segs || []).forEach((g, i) => {
      if (!i || g[0] !== 'S' || g[1] < (v < 35 ? 34 : 44)) return; const s0 = segS(d, i, 0), rampe = Math.min(g[1] * 0.3, 1.15 * v), plat = clamp(g[1] - 2 * rampe - 16, 8, 40), c = Track.wrap(s0 + g[1] * 0.46), half = rampe + plat / 2;
      for (let u = -half - 15; u <= half + 15; u += 6) { const s = Track.wrap(c + u); if (pit(s) || !lisse(s) || Math.abs(Track.wrapDelta(s, 0)) < 60) return; }
      L.push({ s: c, half, rampe, l: g[1], prof: clamp((d.bankDeg > 3 ? 0.2 : 0.36 * clamp(rampe / (1.15 * v), 0.6, 1)) * 2 * HW, 1.8, 2 * HW - 5.4), pont: PONT.test(d.theme || '') && !d.salle, k: 0, cible: 0 });
    });
    L.sort((a, b) => b.l - a.l || a.s - b.s); const out = []; for (const q of L) if (out.length < (Track.total > 3200 ? 2 : 1) && out.every((x) => Math.abs(Track.wrapDelta(x.s, q.s)) > 400)) out.push(q); return out;
  }
  /* raccourci : intérieur d'un virage serré à gauche (le mur y est loin), là où l'herbe laisse la place */
  function raccourci() {
    const d = Track.def, HW = Track.HW; if (d.salle || KartFun.on || d.bankDeg > 3 || d.surf || d.surface) return null; let best = null;
    (d.segs || []).forEach((g, i) => {
      if (g[0] !== 'A' || g[1] < 60 || g[2] < 16 || g[2] > 90) return; const s0 = segS(d, i, 0), len = segLen(g), mid = Track.wrap(s0 + len / 2), half = len / 2 + 12; let D = Math.min(0.4 * g[2], 11);
      for (let u = -half; u <= half; u += 3) {
        const s = Track.wrap(mid + u); if (pit(s) || !lisse(s) || (Track.tunnels || []).length) return; D = Math.min(D, Barriers.inner(s) - HW - 1.6);
        Track.frame(s, f); const l = HW + D + 3; if (l < g[2] - 1) { Track.project(f.x + f.lx * l, f.z + f.lz * l, o); if (Math.abs(Track.wrapDelta(o.s, s)) > 60 && Math.abs(o.lat) < HW + 4) return; }
      }
      if (D < 3.6) return; const v = D * g[1]; if (!best || v > best.v) best = { s: mid, half, D, v, k: 1, ouvert: false };
    });
    return best;
  }
  /* 0 à 1 : avancée de la barrière au mètre s, rampes comprises */
  const forme = (q, s) => { const u = Math.abs(Track.wrapDelta(s, q.s)); return u >= q.half ? 0 : smooth01((q.half - u) / q.rampe); };
  const fond = (s) => { if (!cut) return 0; const u = Math.abs(Track.wrapDelta(s, cut.s)); return u >= cut.half ? 0 : cut.D * smooth01((cut.half - u) / 12); };
  /* le mur du circuit, avancé s'il le faut (04g-barriers.js). lat0 : sa place normale ; cote : −1 extérieur, 1 intérieur */
  function mur(s, lat0, cote) {
    for (const q of S) { const k = q.k * cote; if (k <= 0.02) continue; const a = forme(q, s); if (a <= 0) continue; const l = Track.HW - q.prof * a * k; if (a * k > 0.03) lat0 = cote < 0 ? Math.max(lat0, -l) : Math.min(lat0, l); }
    if (cut && cote > 0 && cut.k > 0.5) { const u = Track.wrapDelta(s, cut.s) + cut.half; if (u > 2 && u < 14) lat0 = Math.min(lat0, Track.HW + 0.8); }          // barrière fermée à l'entrée du raccourci
    return lat0;
  }
  const mat = (s, cote) => S.some((q) => q.k * cote > 0.05 && forme(q, s) > 0.03);
  /* place qui reste devant une voiture : B.lo et B.hi se resserrent (10-ai.js) ; vrai si la barrière est en vue */
  function bornes(s, v, B) {
    if (!on) return false; let vu = false; for (const q of S) {
      if (Math.abs(q.k) < 0.02 && !q.cible) continue; const d = Track.wrapDelta(q.s, s), loin = q.half + 5 * v + 20; if (d > loin || d < -q.half - 8) continue;
      const k = Math.abs(q.cible) > Math.abs(q.k) ? q.cible : q.k, l = Track.HW - q.prof * Math.abs(k) - 2.1; vu = true; if (d < -q.rampe * 0.4) continue;          // passé le plus étroit : la route se rouvre
      if (k < 0) B.lo = Math.max(B.lo, -l); else B.hi = Math.min(B.hi, l);
    } return vu;
  }
  const chemin = (s, lat) => !!cut && cut.ouvert && lat > Track.HW && lat < Track.HW + fond(s) + 0.6;          // sur le raccourci ouvert : il porte comme la piste, et les limites de piste n'y comptent pas

  function permis(G) {
    const D = G.curDisc || {}, sp = G.special; if (Fou.on() || !G.profile || !G.profile.opt.vif || G.mode === 'menu' || G.netRun || Tuto.on || (sp && !/^(cup|daily|endu)$/.test(sp.id)) || (G.qm && !/^(elim|fun|soir)$/.test(G.qm.id))) return false;
    return !D.scoring && !/^(derby|monster|drift)$/.test(D.id) && !!Track.def.segs;
  }
  function vide() { if (grp) { if (grp.parent) grp.parent.remove(grp); grp.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); if (x.isInstancedMesh) x.dispose(); }); grp = null; } }
  function stop() { on = false; S = []; cut = null; vide(); }
  function start(G) { stop(); dit = false; clock = 0; if (!permis(G)) return; S = sites(); cut = raccourci(); on = !!(S.length || cut); if (on) decor(G); pose(true); }

  /* ---------- le décor ---------- */
  const PAS = 2.5; let blocs = null, feux = null, tablier = null, chem = null, fleches = null;
  const y = (s, lat) => { Track.frame(s, f); return Track.heightAt(f.bank || 0, lat) + (Track.hasRelief || Track.bridge ? Track.elevAt(s) : 0); };
  function decor(G) {
    grp = new THREE.Group(); let n = 0; for (const q of S) { q.n = Math.ceil(2 * q.half / PAS); n += q.n; } if (cut) n += 5;
    blocs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 1.05, PAS * 0.96), new THREE.MeshLambertMaterial({ color: 0xffffff }), n); blocs.frustumCulled = false;
    feux = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), new THREE.MeshBasicMaterial({ color: 0xffa51e }), S.length * 4 + 1); feux.frustumCulled = false; grp.add(blocs, feux);
    for (let i = 0; i < n; i++) blocs.setColorAt(i, C.setHex(i & 1 ? ROUGE : BLANC_));
    fleches = []; const tri = () => { const g = new THREE.BufferGeometry(), p = [], c = [], q4 = (a, b, h, k, col) => { for (const t of [a, b, h, a, h, k]) { p.push(...t); c.push(...col); } }, N = rgb(0x14181f).map(lin), J = rgb(0xffd23f).map(lin), z = -0.05;
      q4([-1.5, 1.1, 0], [1.5, 1.1, 0], [1.5, 2.5, 0], [-1.5, 2.5, 0], N); for (const x of [-1.2, 1.12]) q4([x, -0.2, 0], [x + 0.08, -0.2, 0], [x + 0.08, 1.1, 0], [x, 1.1, 0], N);
      for (const x of [-1.0, -0.1]) { q4([x, 1.3, z], [x + 0.3, 1.3, z], [x + 0.9, 1.8, z], [x + 0.6, 1.8, z], J); q4([x + 0.6, 1.8, z], [x + 0.9, 1.8, z], [x + 0.3, 2.3, z], [x, 2.3, z], J); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); };
    for (const q of S) for (const sd of [-1, 1]) { const s = Track.wrap(q.s - q.half - 14), m = tri(), lat = sd < 0 ? Math.max(Barriers.outer(s) + 0.2, -Track.HW - 2.6) : Math.min(Barriers.inner(s) - 0.2, Track.HW + 2.6), h = y(s, lat); m.position.set(f.x + f.lx * lat, h, f.z + f.lz * lat); m.userData.th = Track.frame(s, {}).th; m.userData.q = q; fleches.push(m); grp.add(m); }
    tablier = S.filter((q) => q.pont).map((q) => {          // la moitié de route qui se lève : un tablier articulé sur le bord, l'eau noire dessous
      const L = Math.max(8, 2 * (q.half - q.rampe) - 2), W = q.prof - 0.7, g = new THREE.Group(), t = new THREE.Mesh(new THREE.BoxGeometry(W, 0.35, L).translate(W / 2, 0, 0), new THREE.MeshLambertMaterial({ color: 0x5c5e62 })), r = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.4, L).translate(W - 0.1, 0.03, 0), new THREE.MeshLambertMaterial({ color: 0xffd23f }));
      const e = new THREE.Mesh(new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2).translate(W / 2, 0, 0), new THREE.MeshBasicMaterial({ color: 0x0c2536, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); const a = new THREE.Group(); a.add(t, r); g.add(a, e); grp.add(g); return { q, g, a, e };
    });
    if (cut) {
      const p = [], c = [], A = rgb(0xa98560).map(lin), B = rgb(0x9c7a57).map(lin), n2 = Math.ceil(cut.half * 2 / 2), v = (s, lat) => { const h = y(s, lat) + 0.05; return [f.x + f.lx * lat, h, f.z + f.lz * lat]; };
      for (let i = 0; i < n2; i++) { const a = Track.wrap(cut.s - cut.half + i * 2 * cut.half / n2), b = Track.wrap(cut.s - cut.half + (i + 1) * 2 * cut.half / n2), l = Track.HW + 0.1, q = [v(a, l), v(b, l), v(b, l + fond(b)), v(a, l + fond(a))]; for (const t of [q[0], q[1], q[2], q[0], q[2], q[3]]) { p.push(...t); c.push(...(i % 4 < 2 ? A : B)); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
      chem = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); chem.receiveShadow = true; grp.add(chem);
    }
    G.envGroup.add(grp);
  }
  const met = (I, i, s, lat, up, k) => { Track.frame(s, f); const h = Track.heightAt(f.bank || 0, lat) + (Track.hasRelief || Track.bridge ? Track.elevAt(s) : 0) + up; Q.setFromEuler(E.set(0, f.th + (k || 0), 0)); I.setMatrixAt(i, M.compose(P.set(f.x + f.lx * lat, h, f.z + f.lz * lat), Q, U)); };
  /* place les pièces ; seulement quand quelque chose bouge (les feux clignotent à part) */
  function pose(tout) {
    if (!grp) return; let n = 0, j = 0; const HW = Track.HW;
    for (const q of S) {
      const sd = q.k < 0 ? -1 : 1, k = Math.abs(q.k), up = 0.47 - 1.15 * (1 - Math.min(1, k * 5));
      for (let i = 0; i < q.n; i++) { const s = Track.wrap(q.s - q.half + (i + 0.5) * PAS), a = forme(q, s), b = forme(q, Track.wrap(s + 1)); met(blocs, n++, s, sd * (HW + 0.25 - q.prof * a * k), a * k > 0.03 ? up : -3, -sd * Math.atan(q.prof * k * (b - a)) * -1); }
      for (const u of [-1, -0.34, 0.34, 1]) { const s = Track.wrap(q.s + u * (q.half - q.rampe * 0.75)); met(feux, j++, s, sd * (HW + 0.25 - q.prof * forme(q, s) * k), k > 0.05 ? up + 0.6 : -3); }
    }
    if (cut) { const k = clamp(cut.k, 0, 1); for (let i = 0; i < 5; i++) { const s = Track.wrap(cut.s - cut.half + 2 + (i + 0.5) * PAS); met(blocs, n++, s, HW + 1.05, 0.47 - 1.3 * (1 - k)); } }
    blocs.instanceMatrix.needsUpdate = true; feux.instanceMatrix.needsUpdate = true;
    for (const t of tablier) { const q = t.q, sd = q.k < 0 ? -1 : 1, k = Math.abs(q.k), lat = sd * (HW + 0.2); t.g.visible = k > 0.02; if (!t.g.visible) continue; const h = y(q.s, lat); t.g.position.set(f.x + f.lx * lat, h, f.z + f.lz * lat); t.g.rotation.y = f.th + (sd > 0 ? Math.PI : 0); t.a.rotation.z = k * 0.95; t.a.position.y = -0.12 - 0.1 * (1 - k); t.e.position.y = 0.05; t.e.scale.x = Math.max(0.01, k); }
    for (const m of fleches) { const q = m.userData.q, k = q.cible || q.k; m.visible = Math.abs(k) > 0.02; m.rotation.y = m.userData.th; m.scale.x = k > 0 ? -1 : 1; }
  }
  /* ---------- le temps : selon le tour du meneur ---------- */
  function tick(G, dt) {
    if (!on) return; const R = G.race; clock += dt; if (feux) feux.visible = clock % 0.8 < 0.45;
    if (R.state !== 'green' || R.rolling || R.formation) return; let lead = 0; for (const c of G.cars) if (!c.absent && !c.gone && c.dist > lead) lead = c.dist;
    const x = lead / Track.total, lap = lapRace(Track.def, G.curDisc), pas = Math.max(1, Math.ceil(50 / lap)), fin = R.laps - 0.6; let bouge = false;
    S.forEach((q, i) => {
      const n = Math.floor((x - 0.5 * i - 1.4) / pas), sens = (i + (Track.def.segs.length & 1)) & 1 ? 1 : -1, neutre = R.flag === 'yellow' || !!R.red;
      if (q.cible && q.vu !== n && G.cars.some((c) => !c.gone && !c.absent && !c.pit && Math.abs(c.vf) < 5 && Math.abs(Track.wrapDelta(c.pj.s, q.s)) < q.half + 25 && Math.abs(c.pj.lat) < Track.HW + 3)) { q.lent = (q.lent || 0) + dt; if (q.lent > 2) { q.vu = n; q.lent = 0; } } else q.lent = 0;          // une voiture arrêtée devant : la route se rouvre jusqu'au mouvement suivant
      const c = neutre || q.vu === n || x < 1.4 || x > fin || n < 0 ? 0 : [1, -1, 0][n % 3] * sens;
      if (c !== q.cible) { q.cible = c; if (c) dire(G, q, c); }
      if (q.k !== q.cible) { q.k += clamp(q.cible - q.k, -dt / 3.2, dt / 3.2); bouge = true; }
    });
    if (cut) {
      const ouvre = R.laps >= 3 && x > R.laps * 0.45 && R.flag !== 'yellow'; if (ouvre && !cut.ouvert) { cut.ouvert = true; G.toast(T('Un raccourci vient de s\'ouvrir : dans un virage, suis la terre'), 4200); }
      const k = cut.ouvert ? 0 : 1; if (cut.k !== k) { cut.k += clamp(k - cut.k, -dt / 2.5, dt / 2.5); bouge = true; }
    }
    if (bouge) pose();
  }
  /* on passe du côté qui reste libre ; l'image retournée en miroir change la gauche et la droite */
  function dire(G, q, c) {
    const libre = -c * Miroir.s > 0 ? 'gauche' : 'droite'; /* lat > 0 : à gauche dans les calculs */ const t = q.pont ? (libre === 'gauche' ? T('Le pont se lève : passe à gauche') : T('Le pont se lève : passe à droite')) : libre === 'gauche' ? T('La barrière bouge : passe à gauche') : T('La barrière bouge : passe à droite');
    if (!dit) { dit = true; G.toast(t, 3600); } else G.detail(t, 2600);
  }
  return { start, stop, tick, sonde: () => ({ S: sites(), cut: raccourci() }), mur, mat, bornes, chemin, vide, pose, permis, get on() { return on; }, get sites() { return S; }, get cut() { return cut; }, fbState: () => ({ S, cut }), fbSet() { pose(); } };          // flashback (15zzl-flashback.js)
})();
