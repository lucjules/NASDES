'use strict';
/* =====================================================================
   TON GARAGE EN QUALIFICATIONS (docs/QUALIFICATIONS.md) : fin du lot 11 de la refonte
   Avant : au garage, un panneau posé sur un virage vide. Maintenant on voit ta voiture, ton pilote assis dedans et quelques mécaniciens :
   - circuit avec de vrais garages : dans TON box, celui du décor (15s-pitlife.js), ouvert sur la vraie voie des stands ;
   - ailleurs : à ta place dans les stands, sous la tente du club, devant la remorque ou la camionnette, selon la fiche du sport (Sport.of(G).abri).
   Tout est posé dans le monde de la course : même heure, même ciel, même pluie. Un écran donne le classement de la séance.
   La voiture est une copie (Podium.construit) : la tienne reste hors de la simulation. Rien ici ne touche aux chronos ni aux tirages au sort.
   Repère : z vers l'avant de la voiture (la voie des stands), x vers sa gauche ; m : miroir, pour que +x·m suive le sens de la course.
   ===================================================================== */
const BoxQ = (() => {
  const HP = Math.PI / 2, v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), DUREE = 11;
  let on = false, stage = null, C = null, A = [], KIT = null, VOI = null, EC = null, pas = 0, t = 0, plan = -1, tp = 0, tE = 0, regard = true;

  /* ---------- où : le box du joueur ---------- */
  function lieu(G) {
    const PT = CFG.pit; if (!PT.K || PT.none || !PT.count) return null;
    const k = G.player.pitStall != null ? G.player.pitStall : Math.floor((PT.count - 1) / 2), sk = PT.stall0 + k * PT.gap, d = PitGarageDepth(), c = G.player;
    const dedans = d >= 2 * c.hl + 1.2 && G.sceneryLevel() >= 0, f = Track.frame(dedans ? PT.stall0 : sk, {}), a = dedans ? k * PT.gap : 0, lat = dedans ? PT.eqIn + Math.max(3.1, c.hl + 0.35) : Math.min(PT.boxIn + c.hl + 0.7, PT.boxOut - c.hl - 0.15);
    const x = f.x + Math.sin(f.th) * a + f.lx * lat, z = f.z + Math.cos(f.th) * a + f.lz * lat, yaw = Math.atan2(-f.lx, -f.lz);
    return { k, x, z, y: dedans ? 0.12 : Track.elevAt(sk) + Track.heightAt(f.bank || 0, lat), yaw, m: Math.sign(Math.cos(yaw) * Math.sin(f.th) - Math.sin(yaw) * Math.cos(f.th)) || 1, dedans, gap: PT.gap, fond: dedans ? lat - PT.eqIn - d : lat - PT.eqIn, seuil: dedans ? lat - PT.eqIn : lat - PT.boxIn };
  }

  /* ---------- l'écran des temps : la séance, ta place, les premiers ---------- */
  function ecran(K, x, y, z, ry, w) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const M = K.mat(tx, 0.5, 0, { emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.75 }), h = w * 0.625, n = 0x15171b;
    K.at(x, y, z, ry, () => { K.box(w + 0.07, h + 0.07, 0.05, 0, 0, 0, n); K.plane(w, h, M, 0, 0, 0.027, 0); K.plane(w, h, M, 0, 0, -0.027, Math.PI); K.cyl(0.03, 0.03, y - h / 2, 0, -h / 2 - (y - h / 2) / 2, 0, K.mat(0x8c939e, 0.4, 0.7)); K.box(0.62, 0.05, 0.5, 0, -y + 0.05, 0, n); });
    EC = { cv, tx, k: '' }; Miroir.suivi(cv, tx);
  }
  function peint(G) {
    if (!EC || !G.qualy) return; const B = Qualy.board(G); if (!B) return; const R = B.rows, i0 = R.findIndex((r) => r.c === G.player), L = R.slice(0, 7); if (i0 > 6) L[6] = R[i0]; const k = B.name + B.clock + L.map((r) => r.pos + r.txt + (r.run ? 1 : 0)).join(); if (k === EC.k) return; EC.k = k;
    const g = EC.cv.getContext('2d'), F = (s, b) => (b || '800 ') + s + 'px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillStyle = '#0a1020'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#' + (C ? C.c1 : 0xffd23f).toString(16).padStart(6, '0'); g.fillRect(0, 0, 512, 6); g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = F(34); g.textAlign = 'left'; g.fillText(B.name, 16, 32); g.textAlign = 'right'; g.fillStyle = '#ffd23f'; g.fillText(B.clock, 496, 32);
    L.forEach((r, i) => { const y = 74 + i * 36, me = r.c === G.player; if (me) { g.fillStyle = '#ffd23f'; g.fillRect(8, y - 17, 496, 34); } g.fillStyle = me ? '#10131a' : r.run ? '#7fe3ff' : '#e6eaf2'; g.font = F(27); g.textAlign = 'right'; g.fillText(r.pos, 44, y + 1); g.textAlign = 'left'; g.fillText('#' + r.c.num + ' ' + (me ? T('Toi') : r.c.name), 60, y + 1, 280); g.textAlign = 'right'; g.fillText(r.txt, 496, y + 1); });
    Miroir.face(EC.cv); EC.tx.needsUpdate = true;
  }

  /* ---------- les abris des sports sans garage ---------- */
  const pneus = (K, x, z, r, w, n) => { for (let i = 0; i < n; i++) { K.cyl(r, r, w * 0.94, x, w * (i + 0.5), z, K.mat(0x1b1c20, 0.92)); K.cyl(r * 0.56, r * 0.56, w * 0.96, x, w * (i + 0.5), z, K.mat(0xb4bac4, 0.35, 0.7)); } };
  const caisse = (K, x, z, c) => { K.box(0.8, 0.82, 0.5, x, 0.5, z, c); K.box(0.82, 0.04, 0.52, x, 0.93, z, 0x22262d); for (let i = 0; i < 4; i++) K.box(0.7, 0.015, 0.012, x, 0.26 + i * 0.17, z + 0.255, 0xd6dae0); for (const a of [-0.32, 0.32]) K.cyl(0.05, 0.05, 0.06, x + a, 0.05, z, 0x17181b, 0, HP, 10); };
  const plaque = (K, w, h, x, y, z, ry) => K.sign(w, h, x, y, z, ry, { bg: C.c1, fg: C.clair ? 0x15181f : 0xffffff, txt: '#' + C.num });
  const toile = (K, w, d, y) => {          // tente pliante : quatre pieds, un toit à quatre pans, une bande peinte
    const c = K.mat(C.c1, 0.85, 0, { side: THREE.DoubleSide }), p = K.mat(0xd9dde3, 0.4, 0.6), W = w / 2, D = d / 2, g = new THREE.BufferGeometry(), P = [], q = [[-W, y, -D], [W, y, -D], [W, y, D], [-W, y, D]], S = [0, y + 0.75, 0];
    for (let i = 0; i < 4; i++) P.push(...q[i], ...S, ...q[(i + 1) % 4]); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2)); g.computeVertexNormals(); K.add(g, c);
    for (const [x, , z] of q) { K.cyl(0.028, 0.028, y, x, y / 2, z, p); K.box(0.16, 0.03, 0.16, x, 0.015, z, p); } for (const s of [-1, 1]) { K.box(w, 0.24, 0.02, 0, y - 0.1, s * D, c); K.box(0.02, 0.24, d, s * W, y - 0.1, 0, c); }
    plaque(K, 0.7, 0.2, 0, y - 0.1, D + 0.015, 0); plaque(K, 0.7, 0.2, 0, y - 0.1, -D - 0.015, Math.PI); K.pub(C.br, 0.6, w * 0.3, y - 0.1, D + 0.015, 0);
  };
  const roue = (K, x, y, z, r, w) => { K.cyl(r, r, w, x, y, z, K.mat(0x17181b, 0.95), 0, HP, 20); K.cyl(r * 0.55, r * 0.55, w + 0.02, x, y, z, K.mat(0xc2c8d0, 0.35, 0.7), 0, HP, 14); };
  const ABRI = {
    tente(K, c, m) { const w = Math.max(3, 2 * c.hw + 1.9), d = Math.max(3, 2 * c.hl + 0.3); toile(K, w, d, 2.75); const x = m * (w / 2 + 0.75); caisse(K, x, -0.9, C.c1); pneus(K, x, 0.1, C.rr, C.rw, 4); K.box(0.36, 0.44, 0.26, x + m * 0.1, 0.22, 0.85, 0xc8242c); },
    remorque(K, c, m) {          // remorque fermée : la porte de côté ouverte, un auvent tendu vers la voiture
      const x = m * (c.hw + 3.2), blanc = 0xe9ecf0, L = 6.2, n = 0x1b1d22; K.box(2.3, 2.25, L, x, 1.62, -0.3, blanc); K.box(2.32, 0.42, L + 0.02, x, 1.05, -0.3, C.c1); K.box(2.32, 0.1, L + 0.02, x, 1.36, -0.3, C.c2); K.box(2.3, 0.08, L, x, 2.79, -0.3, 0xb9bfc8); for (const z of [-1.1, -0.2]) for (const s of [-1, 1]) roue(K, x + s * 1.08, 0.34, z, 0.34, 0.24); K.box(0.12, 0.12, 1.3, x, 0.45, L / 2 + 0.3, n);
      const f = x - m * 1.157; K.box(0.02, 1.85, 0.85, f, 1.48, 1.6, n); K.box(0.85, 1.85, 0.05, f - m * 0.42, 1.48, 2.05, blanc); K.box(0.6, 0.16, 0.8, f - m * 0.3, 0.3, 1.6, 0x5a606a); plaque(K, 1.5, 0.75, f - m * 0.006, 2.05, -0.5, -m * HP); K.pub(C.br, 1.3, f - m * 0.006, 2.1, -2.2, -m * HP);
      const t0 = [f, 2.7], t1 = [f - m * 1.5, 2.4], c1 = K.mat(C.c1, 0.85, 0, { side: THREE.DoubleSide }); K.box(Math.hypot(1.5, 0.3), 0.03, 5.0, (t0[0] + t1[0]) / 2, 2.55, -0.5, c1, 0, 0, m * Math.atan(0.3 / 1.5)); for (const z of [-2.95, 1.95]) K.cyl(0.025, 0.025, 2.4, t1[0], 1.2, z, K.mat(0xd9dde3, 0.4, 0.6));
      caisse(K, f - m * 0.55, -0.6, C.c1); pneus(K, f - m * 0.5, -1.7, C.rr, C.rw, 4);
    },
    camionnette(K, c, m) {          // le fourgon, portes arrière ouvertes vers la voie
      const x = m * (c.hw + 2.9), b = K.mat(0xdfe3e8, 0.4, 0.2), n = K.mat(0x1b1d22, 0.6), v = K.mat(0x223040, 0.15, 0.3); K.box(1.95, 0.5, 5.0, x, 0.68, -0.4, b); K.box(0.06, 1.5, 3.5, x - 0.95, 1.65, 0.35, b); K.box(0.06, 1.5, 3.5, x + 0.95, 1.65, 0.35, b); K.box(1.95, 0.07, 3.6, x, 2.42, 0.32, b); K.box(1.86, 1.5, 0.05, x, 1.65, -1.4, n); K.box(1.84, 0.02, 3.4, x, 0.95, 0.35, 0x4b5059);
      K.box(1.9, 0.75, 1.25, x, 1.25, -2.15, b); K.box(1.72, 0.72, 0.9, x, 1.95, -1.9, v); K.box(1.8, 0.06, 0.95, x, 2.33, -1.88, b); for (const s of [-1, 1]) { for (const z of [-2.0, 1.25]) roue(K, x + s * 0.88, 0.36, z, 0.36, 0.24); K.box(0.05, 1.45, 0.92, x + s * 1.02, 1.66, 2.55, b, s * 0.12); K.box(0.02, 0.2, 3.4, x + s * 0.985, 1.3, 0.35, C.c1); }
      plaque(K, 1.1, 0.55, x - m * 0.985, 1.85, 0.5, -m * HP); caisse(K, x - m * 1.6, -0.5, C.c1); pneus(K, x + 0.45, 1.4, C.rr, C.rw * 0.9, 1); K.box(0.7, 0.4, 0.5, x - 0.45, 1.16, 1.5, 0xc8242c); pneus(K, x - m * 1.55, 0.6, C.rr, C.rw, 4);
    }
  };

  /* ---------- les gens : trois ou quatre vrais personnages, chacun sa suite de gestes ---------- */
  const DIT = { tablette: 1, radio: 1, montre: 1 };
  function equipe(G) {
    const sp = C.sport, E = Profils.E[Profils.cle(sp)] || [], pal = { c1: C.c1, c2: C.c2, logos: C.br >= 0 ? [C.br] : [] }, chef = Math.max(0, E.findIndex((r) => DIT[r[2]])), mec = Math.max(0, E.findIndex((r) => !DIT[r[2]])), c = C.c, m = C.L.m, z0 = c.head ? c.head[2] : 0, w = (av) => { let b = null; for (const q of c.wheels || []) if (q.z * av > 0 && (!b || Math.abs(q.z) > Math.abs(b.z))) b = q; return b || { x: c.hw, y: 0.33, z: av * c.hl * 0.6 }; }, av = w(1), ar = w(-1), fl = c.head && c.head[1] < 1 ? Grille.flanc(c) : c.hw;
    const L = [
      { f: [sp, chef], x: m * (fl + 0.52), z: z0 + 0.35, vx: 0, vz: z0, oeil: 1, suite: [[7, chef || DIT[(E[0] || [])[2]] ? E[chef][2] : 'parle'], [5, 'parle', { dit: 1 }], [4, 'ecoute'], [3, 'pouce']] },
      { f: [sp, mec], x: -m * (Math.abs(av.x) + 0.62), z: av.z, vx: 0, vz: av.z, suite: [[9, 'genou'], [5, 'accroupi']] },
      { f: [sp, mec + 7], x: m * (Math.abs(ar.x) + 0.95), z: ar.z - 0.25, vx: 0, vz: ar.z + 0.6, plus: 1, suite: [[8, 'bras_croises'], [6, 'essuie'], [5, 'ecoute']] }
    ];
    if (C.L.dedans) L.push({ f: [sp, chef + 5], x: m * (Math.abs(ar.x) + 1.15), z: ar.z - 1.35, vx: m * Math.abs(ar.x), vz: ar.z + 0.4, plus: 1, suite: [[9, 'tablette'], [6, 'radio'], [6, 'hanches']] });
    void G; return L.map((q) => Object.assign(q, { look: () => Object.assign(Profils.equipe(q.f[0], q.f[1], pal)) }));
  }

  /* ---------- la construction, une étape par image ---------- */
  function etape(G) {
    if (!C) {
      const L = lieu(G), c = G.player; if (!L) return false; const w = (c.wheels || [])[0], c1 = c.color == null ? 0x3b6fd8 : c.color, q = new THREE.Color(c1);
      C = { L, c, G, sport: (G.curDisc && G.curDisc.id) || 'stock', c1, c2: c.accent == null ? 0xf0f2f5 : c.accent, clair: q.r * 0.3 + q.g * 0.6 + q.b * 0.1 > 0.5, br: (c.spo || [-1])[0], num: c.num, rr: clamp(w ? w.y : 0.33, 0.13, 0.5), rw: clamp(w && w.w ? w.w : 0.28, 0.13, 0.4), fin: G.lookLevel() >= 2, disc: G.raceDiscId, id: Track.id };
      if (!stage) { stage = new THREE.Group(); stage.name = 'garage de qualifications'; G.scene.add(stage); } stage.position.set(L.x, L.y, L.z); stage.rotation.set(0, L.yaw, 0); C.gens = equipe(G); pas = 0; return true;
    }
    const n = pas; if (n === 0) { pas++; VOI = Podium.construit(C.c, true); if (VOI) { VOI.group.position.set(0, 0, 0); VOI.group.rotation.set(0, 0, 0); stage.add(VOI.group); } return true; }
    if (n === 1) {
      if (!Paquets.pret('fete')) { Paquets.charge('fete'); return false; }
      pas++; KIT = Fete.kit(C.fin); const c = C.c, m = C.L.m; if (!C.L.dedans) (ABRI[Sport.of(G).abri] || ABRI.tente)(KIT, c, m); const dz = Math.min(c.hl + 0.1, C.L.seuil - 0.5);
      ecran(KIT, m * (c.hw + 1.3), 1.5, dz, Math.PI + m * 0.35, 1.0); KIT.done(); stage.add(KIT.g); return true;
    }
    if (!Perso.ok) return false; if (n - 2 < C.gens.length) { const q = C.gens[pas++ - 2]; if (G.sceneryLevel() < 0 || (q.plus && G.sceneryLevel() < 2)) return true; Perso.fin(C.fin); const p = Perso.make(q.look()); p.lod(C.fin && q.oeil ? 1 : 2); stage.add(p.root); p.root.position.set(q.x, 0, q.z); p.root.rotation.y = Math.atan2(q.vx - q.x, q.vz - q.z); A.push(Object.assign({ p, i: -1, fin: 0 }, q)); return true; }
    return false;
  }
  function vide() {
    for (const a of A) a.p.dispose(); A = []; if (KIT) { KIT.dispose(); KIT = null; } if (EC) EC.tx.dispose(); EC = null;
    if (VOI) { stage.remove(VOI.group); if (VOI.pil) Pilotes.drop(VOI); if (VOI.wRig) VOI.wRig.mesh.skeleton.dispose(); VOI.group.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); VOI = null; }
    if (stage) stage.visible = false; C = null; pas = 0; on = false; Garages.cede = -1;
  }

  /* ---------- la caméra : trois plans qui se relaient ; le sujet reste à gauche, le panneau est à droite ---------- */
  function plans() {
    const { L, c } = C, m = L.m, h = Math.max(0.55, Math.min(1.5, (c.head ? c.head[1] : 1) * 0.8)), k = Math.max(1, c.hl / 2.4), z0 = c.head ? c.head[2] : 0, H = h + 0.75;
    if (L.dedans) return [
      { de: [-m * 2.9, 2.05, Math.max(L.fond + 1.1, -c.hl - 3.1)], a: [-m * 2.3, 1.95, Math.max(L.fond + 1.4, -c.hl - 2.5)], vers: [0.1, h * 0.8, 1.2], fov: 56 },
      { de: [-m * 3.0, 1.35, L.seuil + 3.2], a: [-m * 2.2, 1.3, L.seuil + 2.8], vers: [0, h * 0.85, 0], fov: 46 },
      { de: [-m * 0.95, H + 0.12, z0 + 2.7], a: [-m * 0.6, H + 0.05, z0 + 2.5], vers: [m * 0.15, h + 0.1, z0 - 0.1], fov: 42 }
    ];
    return [
      { de: [-m * 2.3 * k, 1.75, c.hl + 3.9], a: [-m * 1.7 * k, 1.65, c.hl + 3.5], vers: [m * 0.7, h * 0.6 + 0.6, 0], fov: 50 },
      { de: [-m * 1.5, 2.15, Math.max(L.fond + 0.45, -c.hl - 2.1)], a: [-m * 1.1, 2.05, Math.max(L.fond + 0.6, -c.hl - 1.9)], vers: [m * 0.2, h * 0.75, 1.0], fov: 58 },
      { de: [-m * 0.95, H + 0.12, z0 + 2.7], a: [-m * 0.6, H + 0.05, z0 + 2.5], vers: [m * 0.15, h + 0.05, z0], fov: 42 }
    ];
  }
  /* appelée par ChaseCam.update ; faux : pas de garage ici, la retransmission reste */
  function filme(cam) {
    if (!on || !C || pas < 2 || !regard) return false; const L = plans(), n = Math.floor(tp / DUREE) % L.length, q = L[n], u = smooth01((tp % DUREE) / DUREE); plan = n; stage.updateMatrixWorld(true);
    const calme = !!(Game.profile && Game.profile.opt.motion), k = calme ? 0.5 : u; v1.set(lerp(q.de[0], q.a[0], k), lerp(q.de[1], q.a[1], k), lerp(q.de[2], q.a[2], k)); v2.set(...q.vers); stage.localToWorld(v1); stage.localToWorld(v2);
    const as = cam.aspect || 1.78, bas = as >= 1.2 && innerHeight < 480, f = as < 1.5 ? Math.min(76, Math.atan(Math.tan(q.fov * Math.PI / 360) * 1.6 / as) * 360 / Math.PI) : q.fov * (bas ? 1.12 : 1);          // bas : petit écran, le panneau prend toute la moitié du bas
    cam.position.copy(v1); cam.up.set(0, 1, 0); cam.lookAt(v2);
    if (as >= 1.2) cam.rotateY(-f * (bas ? -0.04 : 0.06) * Math.PI / 180); cam.rotateX(-f * (bas ? 0.24 : as >= 1.2 ? 0.07 : 0.16) * Math.PI / 180); if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } return true;
  }

  /* ---------- à chaque image (Tele.tick) ---------- */
  const peut = (G) => !!lieu(G) && !G.netRun && !(typeof Duo !== 'undefined' && Duo.on);
  function tick(G, dt) {
    const Q = G.qualy, ph = Q && G.race.state === 'qualy' ? Q.phase : ''; if (!Q || ph === 'over' || !ph) { if (C || on) vide(); return; }
    const veut = (ph === 'garage' || ph === 'break') && peut(G); if (veut !== on) { on = veut; tp = 0; if (C && (C.c.num !== C.num || C.disc !== G.raceDiscId || C.id !== Track.id)) vide(), on = veut; if (on && !C) { etape(G); etape(G); etape(G); } if (stage) stage.visible = on; Garages.cede = on && C && C.L.dedans ? C.L.k : -1; }
    if (!on || !C) return; etape(G); t += dt; tp += dt; tE -= dt; if (tE <= 0) { tE = 0.4; peint(G); }
    for (const a of A) {
      if (t >= a.fin) { a.i = (a.i + 1) % a.suite.length; const [d, g, o] = a.suite[a.i]; a.fin = t + d; a.p.geste(g, Object.assign({ fondu: 0.4 }, o)); a.p.parle(o && o.dit ? 1 : 0); a.p.visage({ sourire: o && o.dit ? 0.45 : 0.25 }); }
      if (a.oeil && VOI && VOI.head) a.p.regarde(stage.localToWorld(v2.set(...VOI.head))); a.p.update(dt);
    }
  }
  return { tick, filme, peut, vide, lieu, get on() { return on && regard; }, get la() { return on; }, get plan() { return plan; }, set temps(x) { tp = x; }, get voit() { return regard; }, set voit(x) { regard = x; }, get gens() { return A; }, get voiture() { return VOI; }, get pret() { return !!C && pas >= C.gens.length + 2; }, get stage() { return stage; }, get C() { return C; } };
})();
