'use strict';
/* =====================================================================
   15zl. ACCUEIL · le garage éclairé (refonte R7)
   Derrière les tuiles de l'accueil, ta voiture (celle de la dernière carrière ou de la course rapide, avec sa livrée)
   tourne lentement dans un box de garage : sol clair et brillant, murs sombres, néons au plafond, servantes d'outils,
   pile de pneus, marquage au sol. Petite scène à part, dessinée à la place de la scène de course tant que l'accueil
   est ouvert (Game.render) : l'accueil s'ouvre sans attendre le circuit et coûte moins cher à dessiner.
   R6 : l'ancienne navigation du hub Histoire est retirée ; R7 : plus aucune surcouche dans ce fichier.
   ===================================================================== */
const Showroom = (() => {
  let sc = null, cam = null, car = null, sig = '', tag0 = '', spin = 0, last = 0;
  /* finitions 6 : le garage de l'écurie (sa voiture de carrière, ses couleurs, son nom, un écran de chrono) */
  let prev = null, signCv = null, signTex = null, tvCv = null, tvTex = null, dressSig = '', tier = '', tierSig = '';
  /* finitions, lot 2 (24 déc. 2026) : un vrai garage. Le décor (06f-garage.js) et les mécaniciens (06e-mecanos.js) sont détaillés, la lumière vient
     de projecteurs au plafond qui portent des ombres, la peinture reflète les néons, la voiture est vide (personne au volant) et, pour les
     stock-cars, sur chandelles avec une roue démontée que les mécaniciens posent et déposent.
     q : 0 matières mates (Bas), 1 reflets (Moyen), 2 ombres et vernis (Haut et plus) */
  let q = -1, D = null, crew = null, wheelM = null, rackI = null, carM = null, decoM = null, off = -1, spot = null; const ENV = {};
  /* le local de l'écurie (13s-local.js, 06l-locaux.js) : niv, son niveau de 1 à 5 (0 : pas de carrière à l'image, le lieu suit la catégorie) ; loc : ce qui a une texture
     ou une voiture à lui (panneaux, vitres, voitures exposées) ; foc : la pièce éclairée, où se trouve la caméra */
  let niv = 0, loc = null, park = [], foc = [0, 0], cupsL = [];
  let clock = null;          // heure imposée (s), pour les bancs de test et les captures
  /* en Auto, le garage se juge lui-même : plus de 36 ms par image (médiane de 8), il descend d'un cran (2 → 1 → 0) ; moins de 20 ms, il en essaie un
     de plus, une seule fois. Il part de 0 (la plus longue à construire est la qualité haute) et le résultat est gardé sur l'appareil. Sans cela, un appareil jamais mesuré (Auto part à « Haut »)
     gardait des menus lents. Un niveau choisi à la main est respecté.
     slow : même le plus bas n'est pas fluide, le décor n'est alors redessiné que 30 fois par seconde et laisse la machine au menu et au réseau */
  const CAPK = 'ovalia.garage';
  let cap = 0, seen = [], stamp = 0, skipN = 4, top = 2, slow = false, drawn = 0, drawnSig = ''; try { const v = localStorage.getItem(CAPK); if (/^[012]$/.test(v || '')) cap = +v; } catch (e) {}
  const setCap = (n) => { cap = n; skipN = 4; try { localStorage.setItem(CAPK, n); } catch (e) {} };
  const auto = (G) => !(G.profile && G.profile.opt && G.profile.opt.quality);
  const hq = (G) => { const l = G.lookLevel(), k = l >= 2 ? 2 : l >= 1 ? 1 : 0; return auto(G) ? Math.min(k, cap) : k; };
  function pace(G) {
    const t = performance.now(), d = t - stamp; stamp = t; if (slow || clock != null || !auto(G) || d > 3000) return;
    if (skipN > 0) { skipN--; return; }          // les premières images compilent les matières
    seen.push(d); if (seen.length < 8) return;
    const m = seen.sort((a, b) => a - b)[4]; seen = []; if (m > 36 && q > 0) { top = q - 1; setCap(top); } else if (m < 20 && q === cap && cap < top) setCap(cap + 1); else if (m >= 20 && !q) slow = true;
  }
  const mat = (c, r, m) => (q ? new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? 0.7 : r, metalness: m || 0 }) : new THREE.MeshLambertMaterial({ color: c }));
  /* reflets : une pièce sombre avec ses rampes de néons (ou la nuit du paddock) */
  function envOf(R, pd) {
    const k = pd ? 'out' : 'in'; if (ENV[k]) return ENV[k];
    const e = new THREE.Scene(), box = (w, h, d, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i || 1) })); m.position.set(x, y, z); e.add(m); };
    e.background = new THREE.Color(pd ? 0x0a0f1c : 0x39404d); box(24, 0.1, 24, 0, -2, 0, pd ? 0x1a1c22 : 0x5b616c);
    if (pd) { box(2.5, 1, 0.3, -9, 6, -8, 0xfff1c4, 14); box(2.5, 1, 0.3, 9, 5, 4, 0xfff1c4, 10); box(0.4, 0.2, 5, 0, 4, 0, 0xffffff, 8); }
    else { for (const x of [-4.2, 0, 4.2]) box(0.5, 0.1, 10, x, 5, 0, 0xffffff, 9); box(20, 4, 0.1, 0, 1, -9, 0x9aa3b0); box(0.1, 4, 20, -9, 1, 0, 0x7f8896); box(3, 5, 0.1, 6, 2, 9, 0xdfeaff, 2); }
    try { const pm = new THREE.PMREMGenerator(R); ENV[k] = pm.fromScene(e, 0.02).texture; pm.dispose(); } catch (er) { ENV[k] = null; }
    return ENV[k];
  }
  function free(o) { o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); for (const k of [].concat(m.material)) if (k.map && k.map !== signTex && k.map !== tvTex && k.map !== Marques.tex()) k.map.dispose(); } }); }
  /* le contexte graphique a été perdu, ou le niveau de graphismes a changé : tout est refait à la prochaine image */
  function reset() { gens(null); if (crew) for (const m of crew) Mecanos.habille(m, null); if (sc) { drop(); empty(); free(sc); } for (const k in ENV) { if (ENV[k]) ENV[k].dispose(); delete ENV[k]; } Paddock.vide(); sc = null; D = null; crew = null; tierSig = dressSig = ''; wheelM = rackI = null; }
  function build(G) {
    q = hq(G); sc = new THREE.Scene(); sc.background = new THREE.Color(0x0a0e1a); sc.fog = new THREE.Fog(0x0a0e1a, 26, 64);
    cam = cam || new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 120); D = { deco: null };
    D.hemi = new THREE.HemisphereLight(0xe4ebff, 0x4a4d55, LUX); sc.add(D.hemi);
    const lamp = (x, y, z, tx, tz, c, an) => { const l = new THREE.SpotLight(c, 1, 26, an, 0.75, 1.6); l.position.set(x, y, z); l.target.position.set(tx, 0.3, tz); sc.add(l, l.target); return l; };
    spot = lamp(3.6, 6.6, 4.2, 0, 0, 0xfff3e2, 0.66); D.l2 = lamp(-4.4, 6.4, 1.6, -0.6, -0.8, 0xeaf2ff, 0.72); D.l3 = lamp(1.0, 6.6, -3.4, 0.8, -5.2, 0xffffff, 0.95);
    if (q === 2) { spot.castShadow = D.l2.castShadow = true; for (const l of [spot, D.l2]) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.camera.near = 1; l.shadow.camera.far = 16; } }
    decoM = q ? CarFinish.patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 })) : new THREE.MeshLambertMaterial({ vertexColors: true });
    carM = q === 2 ? CarFinish.patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06 })) : q ? CarFinish.patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.15 })) : new THREE.MeshLambertMaterial({ vertexColors: true });
    D.floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), mat(0xffffff, 0.34, 0)); D.floor.rotation.x = -Math.PI / 2; D.floor.receiveShadow = true; sc.add(D.floor);
    /* ombre de contact sous la voiture (à tous les niveaux : elle ne flotte plus) */
    { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 18, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      D.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: q === 2 ? 0.4 : 0.6, depthWrite: false })); D.blob.rotation.x = -Math.PI / 2; D.blob.position.y = 0.006; sc.add(D.blob); }
    /* néons du plafond */
    D.neons = new THREE.Group(); sc.add(D.neons); const nM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.65, 1.75), toneMapped: false });
    for (const x of [-4.2, 0, 4.2]) for (const z of [-5.4, -2.2, 1.2]) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 2.6), nM); n.position.set(x, 6.55, z); D.neons.add(n); }
    /* enseigne au nom de l'écurie et écran de chrono (dessinés dans des toiles, redessinés quand la carrière ou la langue change) */
    const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return [c, t]; };
    if (!signCv) { [signCv, signTex] = cvs(1024, 160); [tvCv, tvTex] = cvs(1024, 576); }
    D.sign = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 0.578), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })); sc.add(D.sign);
    /* écran de chrono sur son bras au mur (sur un pied au paddock), tourné vers la caméra */
    const mon = D.mon = new THREE.Group(); sc.add(mon); const bez = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.08, 0.06), mat(0x0b0d12, 0.4)); bez.castShadow = true; mon.add(bez);
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.0125), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })); tv.position.z = 0.033; mon.add(tv);
    D.arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.5), mat(0x2a2f3a, 0.5, 0.6)); D.arm.position.z = -0.27; mon.add(D.arm);
    D.pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 12), mat(0x2a2f3a, 0.5, 0.6)); D.pole.position.set(0, -1.2, -0.05); mon.add(D.pole);
    /* écrans de télémétrie du garage d'usine */
    D.tele = new THREE.Group(); sc.add(D.tele); const tm = new THREE.MeshBasicMaterial({ map: teleTex(), toneMapped: false }); for (const x of [-3.05, -2.0, -0.95]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.93, 0.55), tm); s.position.set(x, 1.2, -6.575); D.tele.add(s); }
    D.stand = trolley(); D.stand.visible = false; sc.add(D.stand);
    /* les trois mécaniciens et ce qu'ils tiennent */
    const add = (m) => { m.castShadow = m.receiveShadow = q === 2; m.visible = false; sc.add(m); return m; };
    Mecanos.fine(q > 0); crew = [0, 1, 2].map((i) => { const m = Mecanos.make(mat, i); sc.add(m.root); return m; });
    D.gun = add(BoxDecor.gunMesh(decoM)); D.line = add(Mecanos.hose(mat(0xe06a10, 0.6))); D.rag = add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10).scale(0.16, 1, 1.25), mat(0xe9e4d6, 0.95)));
    D.pad = add(new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.012, 0.19), [0, 1, 2, 3, 4, 5].map((i) => (i === 2 ? new THREE.MeshBasicMaterial({ map: tm.map }) : mat(0x101216, 0.4))))); D.pad.visible = true;
  }
  function teleTex() {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 304; const x = cv.getContext('2d');
    x.fillStyle = '#060a12'; x.fillRect(0, 0, 512, 304); x.strokeStyle = 'rgba(120,140,170,.25)'; x.lineWidth = 1;
    for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 38); x.lineTo(512, i * 38); x.stroke(); x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 304); x.stroke(); }
    [['#ffd23f', 0.9, 0], ['#39d98a', 1.7, 1.3], ['#4da3ff', 2.6, 2.1], ['#ff5d73', 0.5, 0.7]].forEach(([c, f, ph], k) => {
      x.strokeStyle = c; x.lineWidth = 2.5; x.beginPath();
      for (let i = 0; i <= 128; i++) { const u = i / 128, y = 40 + k * 72 + Math.sin(u * 6.28 * f + ph) * 22 + Math.sin(u * 31 + k) * 6; i ? x.lineTo(u * 512, y) : x.moveTo(0, y); }
      x.stroke();
    });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  /* l'ambiance du garage selon la catégorie : paddock (kart, catégories pour rire), atelier (ovales, terre, rallycross), usine (circuits haut de gamme) */
  function tierOf(cat) { return !cat ? 'shop' : cat.fun || cat.id === 'kart' ? 'paddock' : cat.eco >= 1.3 ? 'factory' : 'shop'; }
  function setTier(R, t, ti, wk) {
    const S = car && car.userData.size, big = !!(S && S.y > 2.6), k = t + '|' + niv + (wk ? 'w' : '') + '|' + cupsL.join('') + '|' + (niv === 1 && S ? S.x.toFixed(1) + 'x' + S.z.toFixed(1) : '') + '|' + ti.acc + '|' + ti.body + '|' + (off >= 0) + '|' + (rackI ? 1 : 0) + '|' + big; if (k === tierSig) return; tierSig = k; tier = t;
    const pd = t === 'paddock', fx = t === 'factory';
    if (D.deco) { sc.remove(D.deco); D.deco.geometry.dispose(); } if (D.glow) { sc.remove(D.glow); D.glow.geometry.dispose(); D.glow = null; } empty();
    const lv = CarLOD.lv; CarLOD.lv = q === 2 ? Math.max(3, lv) : q ? 2 : 1; try { D.deco = new THREE.Mesh(BoxDecor.build(t, ti, { off: off >= 0, own: !!rackI, tall: big, size: S, lv: niv, works: wk, cups: cupsL }), decoM); } finally { CarLOD.lv = lv; }
    D.deco.castShadow = D.deco.receiveShadow = q === 2; sc.add(D.deco); if (D.deco.geometry.userData.glow) { D.glow = new THREE.Mesh(D.deco.geometry.userData.glow, glowM); sc.add(D.glow); }
    if (rackI) { const m = new THREE.Matrix4(), L = D.deco.geometry.userData.rack; rackI.count = L.length; L.forEach(([x, y], i) => rackI.setMatrixAt(i, m.makeRotationY(-Math.PI / 2).setPosition(x, y, BoxDecor.RACK.z))); rackI.instanceMatrix.needsUpdate = true; rackI.visible = !pd; }
    if (D.floor.material.map) D.floor.material.map.dispose(); D.floor.material.map = BoxDecor.floorTex(pd); D.floor.material.color.setHex(pd ? 0x6b6e76 : fx ? 0xaab1bd : 0x858c98); if (q) D.floor.material.roughness = pd ? 0.92 : fx ? 0.2 : 0.3; D.floor.material.needsUpdate = true;
    { const l = niv >= 3; D.floor.userData.k = ''; D.floor.visible = true; D.floor.scale.set(l ? 20.2 / 44 : 1, l ? 12.2 / 44 : 1, 1); D.floor.position.set(l ? 1 : 0, 0, l ? -1 : 0); if (l) D.floor.material.map.repeat.set(4.5 * 20.2 / 44, 4.5 * 12.2 / 44); }          // un bâtiment a ses murs : le sol s'arrête là
    const van = niv === 1 ? Locaux.van(S) : null; D.neons.visible = !pd; D.neons.position.y = niv === 2 ? -2.72 : 0; D.tele.visible = fx; D.pole.visible = pd; D.arm.visible = !pd;
    D.sign.position.set(pd ? 0 : 0.4, fx ? 2.35 : pd ? 2.02 : 2.42, pd ? -7.02 : -6.93); D.mon.position.set(pd ? -4.4 : -7.9, pd ? 1.9 : 2.7, pd ? -4.6 : -3.4); D.mon.rotation.y = pd ? 0.6 : 0.95; D.sign.rotation.y = 0; D.sign.scale.setScalar(1);
    if (van) { D.sign.scale.setScalar(0.82); van.put(D.sign, 0.95, 1.62, 0.98); D.mon.position.set(-3.3, 1.9, -1.9); D.mon.rotation.y = 0.8; } else if (niv === 2) D.mon.position.set(-5.1, 2.7, -2.9);
    D.hemi.intensity = LUX * (q ? (pd ? 0.22 : 0.3) : pd ? 0.6 : 0.75); const f = q ? 1 : 0.6; const g = fx ? 0.72 : 1; spot.intensity = LUX * (pd ? 30 : 34 * g) * f; D.l2.intensity = LUX * (pd ? 9 : 22 * g) * f; D.l3.intensity = LUX * (pd ? 7 : 13 * g) * f;
    if (pd) { spot.position.set(5.2, 4.6, 7.5); D.l2.position.set(-0.6, 2.98, 0.2); D.l2.angle = 1.15; D.l3.position.set(0.5, 2.9, -3.2); D.l3.angle = 1.2; } else { spot.position.set(3.6, 6.6, 4.2); D.l2.position.set(-4.4, 6.4, 1.6); D.l2.angle = 0.72; D.l3.position.set(1.0, 6.6, -3.4); D.l3.angle = 0.95; }
    sc.environment = q ? envOf(R, pd) : null; sc.environmentIntensity = pd ? 0.6 : 0.85;
    if (van) { D.hemi.intensity = LUX * (q ? 0.62 : 0.8); spot.position.set(5.2, 4.3, 7.5); D.l2.position.set(-0.4, 2.5, 0.3); D.l2.intensity = LUX * 16 * f; D.l3.position.set(1.4, 5.2, 2.2); D.l3.target.position.set(-1.6, 1.2, -4.2); D.l3.angle = 0.62; D.l3.intensity = LUX * 26 * f; } else D.l3.target.position.set(0.8, 0.3, -5.2);          // la tombée du jour : le ciel éclaire encore, une lampe donne sur la camionnette
    D.L0 = [spot, D.l2, D.l3].map((l) => [l, l.position.x, l.position.z, l.target.position.x, l.target.position.z]); foc = [0, 0]; shift(0, 0, 1);
    D.hemi0 = D.hemi.intensity; D.env0 = sc.environmentIntensity;
    sc.background.setHex(van ? 0x263250 : pd ? 0x060a14 : 0x0d1119); sc.fog.color.copy(sc.background); sc.fog.near = van ? 14 : 26; sc.fog.far = van ? 58 : 64; if (niv) furnish(ti, S);
  }
  /* la lumière suit la pièce où l'on se trouve : trois projecteurs pour tout le local */
  function shift(x, z, k) { foc[0] += (x - foc[0]) * k; foc[1] += (z - foc[1]) * k; for (const [l, a, b, c, d] of D.L0 || []) { l.position.x = a + foc[0]; l.position.z = b + foc[1]; l.target.position.x = c + foc[0]; l.target.position.z = d + foc[1]; } }
  /* ce que le maillage du décor ne sait pas porter : le nom sur le camion et dans le hall, l'écran du simulateur, la maquette de la soufflerie, les vitres */
  const glowM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); let glassM = null;
  function furnish(ti, S) {
    loc = new THREE.Group(); sc.add(loc); if (niv < 3) return; const P = Locaux.plan(niv), add = (m, x, y, z, r) => { m.position.set(x, y, z); if (r) m.rotation.y = r; loc.add(m); return m; }, name = (w, x, y, z, r) => add(new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.156), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })), x, y, z, r);
    glassM = glassM || new THREE.MeshStandardMaterial({ color: 0xbcd6ee, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }); const glass = (w, h, x, y, z, r) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassM), x, y, z, r); m.renderOrder = 3; return m; };
    for (const k in P) if (P[k].w && !['camion', 'terrasse', 'hall', 'vitrine', 'musee'].includes(k)) glass(1.9, 2.2, P[k].x0 - P[k].w, 2.1, -4.03, Math.PI / 2);
    if (P.camion) { const c = P.camion.cx - 0.3, s = Math.sin(0.05), k = Math.cos(0.05); name(5.6, c + 1.7 * k + 1.245 * s, 2.72, -4.3 - 1.7 * s + 1.245 * k, 0.05); }
    if (P.hall) name(3.9, P.hall.cx + 0.8, 2.75, -6.87); if (P.vitrine) glass(P.vitrine.w, 3.0, P.vitrine.cx, 1.65, 1.1); if (P.terrasse) { glass(P.terrasse.w, 0.8, P.terrasse.cx, 0.62, -5.4); }
    if (P.soufflerie) D.mq = add(new THREE.Mesh(new THREE.BufferGeometry(), mat(0xd4d8de, 0.55)), P.soufflerie.cx, 0.55, -4.35, Math.PI / 2);
    if (P.simulateur) { const g = new THREE.CylinderGeometry(2.1, 2.1, 1.95, 36, 1, true, Math.PI - 1.1, 2.2), t = simTex(); add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, toneMapped: false })), P.simulateur.cx, 1.58, -4.0); }
    model();
  }
  /* la maquette de la soufflerie : la voiture de la carrière, en gris, à l'échelle qui tient dans la veine */
  function model() { const m = D && D.mq; if (!m || !m.parent || !prev) return; m.geometry = prev.bodyMesh.geometry; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, k = Math.min(3.1 / (b.max.z - b.min.z), 1.35 / (b.max.y - b.min.y), 1.6 / (b.max.x - b.min.x)); m.scale.setScalar(k); m.position.y = 0.55 - b.min.y * k; }
  function simTex() {          // la route vue du simulateur : ciel, collines, piste, vibreurs, chrono
    const c = document.createElement('canvas'); c.width = 1024; c.height = 420; const x = c.getContext('2d'), W = 1024, H = 420, h = 190, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f86d6'); g.addColorStop(1, '#cfe4f5'); x.fillStyle = g; x.fillRect(0, 0, W, h); x.fillStyle = '#5d7f5c'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 32; i++) x.lineTo(i * 32, h - 14 - 16 * Math.sin(i * 0.7) - 9 * Math.sin(i * 1.9)); x.lineTo(W, h); x.fill(); x.fillStyle = '#3f7a35'; x.fillRect(0, h, W, H - h);
    const X = (u, v) => 512 + 150 * (1 - v) * (1 - v) + u * (18 + 760 * v), Y = (v) => h + (H - h) * v, strip = (a, b, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(X(a, i / 20), Y(i / 20)); for (let i = 20; i >= 0; i--) x.lineTo(X(b, i / 20), Y(i / 20)); x.fill(); };
    strip(-0.62, 0.62, '#4a4d55'); for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const a = Math.pow(i / 14, 2), b = Math.pow((i + 1) / 14, 2); x.fillStyle = i % 2 ? '#d23b3b' : '#f2f2f2'; x.beginPath(); x.moveTo(X(s * 0.62, a), Y(a)); x.lineTo(X(s * 0.7, a), Y(a)); x.lineTo(X(s * 0.7, b), Y(b)); x.lineTo(X(s * 0.62, b), Y(b)); x.fill(); } strip(-0.3, -0.24, 'rgba(60,220,120,.65)');
    x.fillStyle = 'rgba(6,10,18,.8)'; x.fillRect(30, 26, 230, 74); x.fillStyle = '#ffd23f'; x.font = 'bold 40px sans-serif'; x.fillText('1:18.402', 46, 78); x.fillStyle = 'rgba(6,10,18,.8)'; x.fillRect(790, 26, 200, 74); x.fillStyle = '#39d98a'; x.fillText('-0.214', 822, 78);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; return t;
  }
  /* les voitures exposées (vitrine de l'usine, musée du siège) : une par sport couru, la plus récente d'abord ; construites une par image, quand on visite */
  function expo(G, c, ti) {
    if (niv < 4 || !loc || !c) return; const P = Locaux.plan(niv), r = P.vitrine || P.musee, L = Local.sports(c).slice(0, 3), i = park.length; if (!r || i >= L.length) return;
    const kind = (DISC[CAT[L[i]].disc] || DISC.stock).body || 'stock', mdl = Patron.on(c) ? Modeles.own(G, kind) : Modeles.ofTeam(kind, c.team), F = Paquets.forme(kind, mdl); if (!Paquets.pret(F)) { Paquets.charge(F); return; }
    const old = CarLOD.lv; CarLOD.lv = q === 2 ? 2 : 1; CarLOD.park = { off: -1 }; let o = null;
    try { o = new Car({ num: c.driver && c.driver.num != null ? c.driver.num : 24, color: ti.body, accent: ti.acc }); if (prev && prev.spo) o.spoFix = prev.spo; rebuildCar(o, kind, Object.assign(G.playerLivery(kind), { mdl })); } catch (e) { console.warn('expo', e); park.push(null); return; } finally { CarLOD.lv = old; CarLOD.park = null; }
    o.brakeMesh.visible = false; o.bodyMesh.material = carM; const g = o.group, x = r.x0 - (i + 0.5) * r.w / 3; g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), m = b.getCenter(new THREE.Vector3()); g.position.set(-m.x, -b.min.y, -m.z); const h = new THREE.Group(); h.add(g); h.position.set(x, 0.17, -3.7); h.rotation.y = 0.42; loc.add(h); o.bodyMesh.castShadow = q === 2; o.hold = h; park.push(o);
  }
  function empty() {
    for (const o of park) if (o) { Pilotes.drop(o); if (o.hold) o.hold.removeFromParent(); o.bodyMesh.geometry.dispose(); o.decals.geometry.dispose(); if (o.glassMesh) o.glassMesh.geometry.dispose(); } park = []; if (D) D.mq = null;
    if (!loc) return; if (sc) sc.remove(loc); loc.traverse((m) => { if (m.isMesh && m.geometry && !(prev && m.geometry === prev.bodyMesh.geometry)) { m.geometry.dispose(); if (m.material !== glassM) { if (m.material.map && m.material.map !== signTex) m.material.map.dispose(); m.material.dispose(); } } }); loc = null;
  }
  /* ---------- l'écurie ---------- */
  const hx = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  const lumN = (n) => (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  function latest() { try { const L = Save.careers(); return L && L[0] && L[0].driver ? L[0] : null; } catch (e) { return null; } }
  function teamInfo(G, c) {
    /* un pilote de carrière court toujours pour une écurie, même en fin de contrat (avant d'en signer un autre) */
    const team = c && typeof TEAMS !== 'undefined' ? Ecuries.of(G.root, c) : null, P = G.root && G.root.meta && G.root.meta.paint;
    let body = P ? (P.bc >= 0 ? P.bc : PAINTS[P.c].c) : 0xffc400, acc = P ? (P.ac >= 0 ? P.ac : ACCENTS[P.a]) : 0x111827;
    if (team) { body = team.body; acc = team.acc; if (Math.abs(lumN(body) - lumN(acc)) < 0.3) acc = lumN(body) > 0.45 ? 0x161b2e : 0xf2f4f7; }
    const who = c && c.driver && c.driver.name ? c.driver.name : T('Toi');
    return { team, body, acc, crest: Blason.of(c), name: team ? team.name : c ? T('Écurie {n}', { n: who }) : 'OVALIA', cat: c ? CAT[c.cat] || CAT.stock : null };
  }
  function fit(x, s, w) { s = String(s); while (s.length > 1 && x.measureText(s).width > w) s = s.slice(0, -2) + '…'; return s; }
  function drawSign(ti) {
    const x = signCv.getContext('2d'), W = 1024, H = 160, col = hx(ti.body);
    x.fillStyle = '#10141f'; x.fillRect(0, 0, W, H);
    x.fillStyle = col; x.fillRect(0, 0, 26, H); x.fillRect(W - 26, 0, 26, H); x.fillRect(0, H - 10, W, 10);
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; { const w = W - (ti.crest ? 350 : 120), nm = ti.name.toUpperCase(); let f = 78; do { x.font = 'italic 900 ' + f + 'px sans-serif'; f -= 4; } while (f > 42 && x.measureText(nm).width > w); x.fillText(fit(x, nm, w), W / 2 + (ti.crest ? 50 : 0), 98); }
    if (ti.crest) Blason.draw(x, ti.crest.b, ti.crest.c1, ti.crest.c2, 44, 22, 112);
    if (ti.cat) { x.fillStyle = '#aab3c5'; x.font = 'bold 26px sans-serif'; x.fillText(T(ti.cat.name).toUpperCase(), W / 2, 138); }
    signTex.needsUpdate = true;
  }
  function drawTv(G, c, ti) {
    const x = tvCv.getContext('2d'), W = 512, H = 288; x.setTransform(2, 0, 0, 2, 0, 0); const ink = lumN(ti.body) > 0.55 ? '#0b1020' : '#ffffff';
    x.fillStyle = '#05070c'; x.fillRect(0, 0, W, H);
    x.fillStyle = hx(ti.body); x.fillRect(0, 0, W, 36);
    x.fillStyle = ink; x.textAlign = 'left'; x.font = 'italic 900 20px sans-serif'; x.fillText(fit(x, ti.name.toUpperCase(), 300), 14, 25);
    x.textAlign = 'right'; x.font = 'bold 15px sans-serif'; x.fillText(c ? T('SAISON {s}', { s: c.season }) : T('COURSE RAPIDE'), W - 14, 24);
    x.textAlign = 'left';
    if (c) {
      const n = Career.races(c);
      x.fillStyle = '#8f9bb0'; x.font = 'bold 13px sans-serif'; x.fillText(c.summary ? T('BILAN DE LA SAISON') : T('PROCHAINE COURSE'), 14, 60);
      let v = ''; try { v = c.summary ? '' : T(Career.venue(c).name); } catch (e) {}
      x.fillStyle = '#ffffff'; x.font = 'bold 26px sans-serif'; x.fillText(fit(x, v || T('Saison {s}', { s: c.season }), 340), 14, 90);
      x.textAlign = 'right'; x.fillStyle = '#ffd23f'; x.font = 'bold 15px sans-serif'; x.fillText(T('MANCHE {a}/{b}', { a: Math.min(c.round + 1, n), b: n }), W - 14, 88);
      /* classement : les cinq premiers, et le joueur s'il est plus loin */
      let st = []; try { st = Career.standings(c); } catch (e) {}
      const me = st.findIndex((r) => r.id === 0), rows = st.slice(0, 5).map((r, i) => [i, r]);
      if (me >= 5) rows.push([me, st[me]]);
      x.textAlign = 'left'; x.fillStyle = '#8f9bb0'; x.font = 'bold 13px sans-serif'; x.fillText(T('CHAMPIONNAT'), 14, 122);
      rows.forEach(([i, r], k) => {
        const y = 146 + k * 23, mine = r.id === 0, name = mine ? Career2.nameOf(c) : c.drivers && c.drivers[r.id] ? c.drivers[r.id].name : '#' + r.id;
        if (mine) { x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(8, y - 17, W - 16, 22); }
        x.fillStyle = mine ? hx(ti.body) : (Meta.team(Meta.teamOf(r.id, c)) || TEAMS[0]).col;          // audit 8 (lot A3) : couleur de l'écurie du pilote
        x.fillRect(48, y - 14, 5, 16);
        x.fillStyle = '#ffffff'; x.font = 'bold 15px sans-serif'; x.textAlign = 'right'; x.fillText(String(i + 1), 38, y);
        x.textAlign = 'left'; x.font = (mine ? 'bold ' : '') + '15px sans-serif'; x.fillText(fit(x, name, 300), 62, y);
        x.textAlign = 'right'; x.font = 'bold 15px sans-serif'; x.fillText(T('{p} pts', { p: r.p }), W - 16, y);
      });
    } else {
      const q = Save.quick && Save.quick.last; let tn = '', cn = '';
      try { tn = T(TRACKS[q.track].name); cn = T((CAT[q.cat] || CAT.stock).name); } catch (e) {}
      x.fillStyle = '#8f9bb0'; x.font = 'bold 13px sans-serif'; x.fillText(T('DERNIÈRE COURSE RAPIDE'), 14, 64);
      x.fillStyle = '#ffffff'; x.font = 'bold 28px sans-serif'; x.fillText(fit(x, tn, 480), 14, 100); x.fillStyle = '#ffd23f'; x.font = 'bold 18px sans-serif'; x.fillText(cn, 14, 130);
      x.fillStyle = '#8f9bb0'; x.font = '15px sans-serif'; x.fillText(T('Lance une carrière : ton écurie t\'attend ici.'), 14, 250);
    }
    tvTex.needsUpdate = true;
  }
  function dress(G, c, ti) {
    const s = I18N.lang + '|' + (ti.crest ? JSON.stringify(ti.crest) : '') + ti.name + '|' + ti.body + '|' + (c ? c.id + ':' + c.season + ':' + c.round + ':' + (c.summary ? 1 : 0) + ':' + JSON.stringify(c.table || {}).length : 'q:' + JSON.stringify(Save.quick && Save.quick.last ? [Save.quick.last.track, Save.quick.last.cat] : []));
    if (s === dressSig) return; dressSig = s;
    drawSign(ti); drawTv(G, c, ti);
  }
  /* course rapide : la catégorie choisie, à tes couleurs, ou à celles de l'écurie pour laquelle tu cours */
  function quickInfo(G) {
    const q = Save.quick.last, i = G.qTab === 'race' ? G.quickTeam() : -1, t = i >= 0 ? Meta.team(i) : null, ti = teamInfo(G, null);
    ti.cat = CAT[q.cat] || CAT.stock;
    if (t) { ti.team = t; ti.ti = i; ti.name = T(t.name); ti.body = t.body; ti.acc = Math.abs(lumN(t.body) - lumN(t.acc)) < 0.3 ? (lumN(t.body) > 0.45 ? 0x161b2e : 0xf2f4f7) : t.acc; }
    return ti;
  }
  function quickCar(G, ti) { build1(G, 'q|', (DISC[ti.cat.disc] || DISC.stock).body || 'stock', G.root.meta.paint.num, ti, ti.team ? ti.ti : -1); }
  /* création de l'écurie (15zzzo-creation.js) : le kart et le local tels que le joueur les choisit, étape par étape */
  function ncInfo(G, n) { const body = n.col, acc = Math.abs(lumN(n.col) - lumN(n.c2)) < 0.12 ? (lumN(body) > 0.45 ? 0x161b2e : 0xf2f4f7) : n.c2; return { team: null, body, acc, name: G.ncTeam(n), cat: CAT[n.cat], crest: { b: n.crest, c1: n.col, c2: n.c2, sig: G.ncSig(n) } }; }
  function ncCar(G, n, ti) {
    const lv = Object.assign(G.playerLivery('kart'), { pat: LIVERY.PATTERNS[n.pat].id, hc1: n.hc1, hc2: n.hc2, hpat: n.hpat, suit: n.suit, stk: [], logo: -1, mdl: Modeles.own(G, 'kart') });
    show(G, 'n', 'kart', n.drv.num, ti.body, ti.acc, lv, n.spon >= 0 && n._d ? Marques.signed(n._d, -1, n._d.team, 'kart') : null);
  }
  /* ---------- les personnages de l'atelier (06g-perso.js) : liste de { id, f : fiche, x, z, yaw, g : geste, vis : visage, voit : point regardé }.
     Le corps se charge à la première demande ; en attendant, ou sans lui, les mécaniciens d'avant et le pilote au volant restent à l'image ---------- */
  let gensOk = false, gensAsk = 0; const GENS = new Map(); let gensT = 0;
  const corps = () => { if (!gensAsk) { gensAsk = performance.now(); Perso.load().then((v) => { gensOk = !!v; if (!v) gensAsk = -1; }); } Perso.fin(q > 0); return gensOk; };
  function gens(L, dt, keep) {
    if (!L) { if (GENS.size) { for (const g of GENS.values()) g.p.dispose(); GENS.clear(); } return; }
    if (!corps()) return; if (!keep) { for (const m of crew) m.root.visible = false; D.gun.visible = D.rag.visible = D.line.visible = D.pad.visible = false; if (wheelM) wheelM.visible = false; }
    const seen = new Set(), t = performance.now(); let made = 0;
    for (const o of L) {
      seen.add(o.id); let g = GENS.get(o.id); const s = JSON.stringify(o.f) + q;
      if (!g || (g.s !== s && t - gensT > 140)) {          // un curseur qu'on fait glisser refait le corps sept fois par seconde au plus
        if (!g && made++) continue; gensT = t; const p = Perso.make(o.f, g ? { t: g.p.t } : null); if (g) g.p.dispose(); p.ombre(q === 2); sc.add(p.root); g = { p, s, g: '' }; GENS.set(o.id, g);
      }
      g.p.root.position.set(o.x, 0, o.z); g.p.root.rotation.y = o.yaw; if (g.g !== o.g) { g.g = o.g; g.p.geste(o.g, o.o); } g.p.visage(o.vis || {}); g.p.regarde(o.voit || null); g.p.update(dt);
    }
    for (const [id, g] of GENS) if (!seen.has(id)) { g.p.dispose(); GENS.delete(id); }
  }
  const face = (x, z, tx, tz) => Math.atan2((tx || 0) - x, (tz || 0) - z), EYE = new THREE.Vector3();
  /* qui est là, selon l'étape : toi seul, puis toi et Sam le mécano, et toute la famille devant la bâche */
  function ncGens(n, ti) {
    const S = car && car.userData.size, hw = S ? S.x / 2 : 0.7, hz = S ? S.z / 2 : 0.9, k = n.step, L = [], c = cam ? cam.position : EYE, kit = k === 0 && n.tab === 'kit' || k === 3;
    const me = Toi.fiche(n.look, n.age, { tenue: Toi.suit(n.suit, n.c2, n.spon >= 0 ? n._d : null), coiffe: kit ? { type: 'integral', c1: n.hc1, c2: n.hc2, motif: n.hpat, leve: 0 } : null });
    if (k === 7) {
      const u = n.shown ? 2 : n.pull ? 1 : 0, x = -hw - 0.95, ey = EYE.set(0, 0.7, 0);
      L.push({ id: 'moi', f: me, x: hw + 0.95, z: 0.55, yaw: face(hw + 0.95, 0.55), g: u === 2 ? 'mains_tete' : 'ecoute', vis: { sourire: u ? 0.9 : 0.3, haut: u ? 0.6 : 0.2 }, voit: ey }, { id: 'mere', f: Toi.mere(n.look), x, z: 0.75, yaw: face(x, 0.75), g: u === 2 ? 'applaudit' : 'main_coeur', vis: { sourire: u ? 1 : 0.4 }, voit: ey },
        { id: 'pere', f: Toi.pere(n.look), x: x - 0.3, z: 0.05, yaw: face(x - 0.3, 0.05), g: u === 2 ? 'acclame' : 'bras_croises', vis: { sourire: u ? 0.8 : 0.2 }, voit: ey }, { id: 'sam', f: Toi.sam(ti.body, ti.acc), x: 0.1, z: -hz - 1.0 - (n.pullX || 0), yaw: 0, g: u === 1 ? 'tient_devant' : u ? 'hanches' : 'mains_dos', vis: { sourire: 0.6 }, voit: ey });
      return L;
    }
    const X = k ? -hw - 0.55 : hw + 0.75, Z = k ? 0.6 : 0.45; L.push({ id: 'moi', f: me, x: X, z: Z, yaw: k ? face(X, Z, 0.4, 2.6) : face(X, Z, c.x, c.z), g: kit ? 'hanches' : k === 0 ? (n.tab === 'body' ? 'repos' : 'ecoute') : k === 5 ? 'bras_croises' : 'hanches', vis: { sourire: 0.35 }, voit: k ? null : c });
    if (k) L.push({ id: 'sam', f: Toi.sam(ti.body, ti.acc), x: -hw - 0.75, z: -0.55, yaw: face(-hw - 0.75, -0.55, 0.6, 1.2), g: k === 4 ? 'montre' : 'mains_dos', vis: { sourire: 0.3 } });
    return L;
  }
  /* la caméra de la création : le kart dans la place que laisse le panneau, plus près selon l'étape ; la bâche se regarde de face.
     NCN : recul en plus sur un écran étroit, pour garder tout le monde à l'image */
  const NCV = [[0.45, 1.02, 0.95], [0.62, 1.3, 0.9], [0.1, 1.9, 1.3], [0.72, 1.15, 0.85], [2.62, 1.0, 0.8], [0.8, 1.05, 0.7], [0.5, 1.02, 0.75], [0.3, 1.75, 1.0]], NCN = [1, 1.45, 1.2, 1.25, 1.1, 1.3, 1.45, 1.6]; let ncv = null, ncp = null;
  function ncCam(n, L, size, wide, a, dt, reduce) {
    const v = NCV[n.step] || NCV[0], k = ncv && !reduce ? 1 - Math.exp(-dt * 3.2) : 1; ncv = ncv || v.slice(); for (let i = 0; i < 3; i++) ncv[i] += (v[i] - ncv[i]) * k;
    const an = ncv[0] + (reduce ? 0 : 0.14 * Math.sin(spin * 1.6)), r = (L * 0.8 + 1.5) * ncv[1] * (wide ? 1 : NCN[n.step] || 1); cam.position.set(Math.sin(an) * r, 0.9 + ncv[1] * 0.45, Math.cos(an) * r); cam.lookAt(0, ncv[2], 0); cam.fov = wide ? 36 : 46;
    const g = gensOk && n.step === 0 && GENS.get('moi');          // étape « Toi » : le visage de près, puis le corps en pied
    if (g) { const H = g.p.H, near = n.tab === 'face', x = g.p.root.position.x, z = g.p.root.position.z, d = (near ? 1.25 : n.tab === 'kit' ? 2.3 : 3.9) * (wide ? 1 : near ? 1.05 : 1.5), w = [x + Math.sin(0.35) * d, near ? H * 0.95 : H * 0.72, z + Math.cos(0.35) * d, x, near ? H * 0.9 : n.tab === 'kit' ? H * 0.66 : H * (wide ? 0.5 : 0.58), z]; ncp = ncp || w; for (let i = 0; i < 6; i++) ncp[i] += (w[i] - ncp[i]) * k; cam.position.set(ncp[0], ncp[1], ncp[2]); cam.lookAt(ncp[3], ncp[4], ncp[5]); } else ncp = null;
    const p = document.querySelector('#newc .ncpan'), b = p && p.getBoundingClientRect(), W = Math.max(1, innerWidth), H = Math.max(1, innerHeight), full = !b || n.pull && !n.shown;
    if (full) cam.setViewOffset(size.x, size.y, 0, 0, size.x, size.y); else if (wide) cam.setViewOffset(size.x, size.y, size.x * b.width / W / 2, 0, size.x, size.y); else cam.setViewOffset(size.x, size.y, 0, size.y * (H - b.top) / H / 2, size.x, size.y);
  }
  /* la bâche de la présentation : une toile posée sur le kart (elle suit ses formes), que le mécano tire vers l'arrière et qui tombe au sol */
  const CLN = 44; let cloth = null;
  function clothOf() {
    const S = car.userData.size, n = 56, X0 = -S.x / 2 - 0.5, Z0 = -S.z / 2 - 0.5, W = S.x + 1, Z = S.z + 1, cv = new THREE.Vector3(), H = new Float32Array(n * n), P = prev.bodyMesh.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) { cv.fromBufferAttribute(P, i).applyMatrix4(prev.bodyMesh.matrixWorld); const a = Math.round((cv.x - X0) / W * (n - 1)), b = Math.round((cv.z - Z0) / Z * (n - 1)); if (a >= 0 && b >= 0 && a < n && b < n) H[b * n + a] = Math.max(H[b * n + a], cv.y + 0.07); }
    /* chaque point couvre aussi ses voisins : la maille de la toile est plus lâche que celle-ci, un bout de tube passerait entre deux points */
    { const H0 = H.slice(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { let m = 0; for (const o of [-n - 1, -n, -n + 1, -1, 0, 1, n - 1, n, n + 1]) m = Math.max(m, H0[j * n + i + o]); H[j * n + i] = m; } }
    /* la toile est tendue entre les points hauts : elle ne descend pas plus vite que sa pente */
    const sx = W / (n - 1), sz = Z / (n - 1), G2 = 2.6; for (let q = 0; q < 3; q++) for (const d of [1, -1]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = d > 0 ? i : n - 1 - i, b = d > 0 ? j : n - 1 - j, o = b * n + a; if (a - d >= 0 && a - d < n) H[o] = Math.max(H[o], H[o - d] - sx * G2); if (b - d >= 0 && b - d < n) H[o] = Math.max(H[o], H[o - d * n] - sz * G2); }
    const at = (x, z) => { const u = (x - X0) / W * (n - 1), v = (z - Z0) / Z * (n - 1); if (u < 0 || v < 0 || u >= n - 1 || v >= n - 1) return 0.02; const a = u | 0, b = v | 0, f = u - a, g = v - b, o = b * n + a; return Math.max(0.02, (H[o] * (1 - f) + H[o + 1] * f) * (1 - g) + (H[o + n] * (1 - f) + H[o + n + 1] * f) * g); };
    const g = new THREE.PlaneGeometry(S.x + 0.9, S.z + 0.9, CLN, CLN); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, q ? new THREE.MeshStandardMaterial({ color: 0xb9bec8, roughness: 0.85, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ color: 0xb9bec8, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = q === 2; m.frustumCulled = false; sc.add(m); return { m, at, p0: g.attributes.position.array.slice(), sig, Z: S.z + 0.9, t: -1 };
  }
  function uncover() { if (cloth) { sc.remove(cloth.m); cloth.m.geometry.dispose(); cloth.m.material.dispose(); cloth = null; } }
  function cover(G, n, dt, ti, t, reduce) {
    if (!n || n.step !== 7) { uncover(); return; }
    if (n.shown && !cloth) { crowd(G, ti, t, 1, reduce, cloth ? 0 : 2.5); return; }
    if (cloth && cloth.sig !== sig) uncover(); if (!cloth) cloth = clothOf();
    const T0 = 2.6; if (n.pull) cloth.t = cloth.t < 0 ? 0 : cloth.t + (reduce ? T0 : dt); const u = clamp(cloth.t / T0, 0, 1), e = u * u * (3 - 2 * u), off2 = e * (cloth.Z + 0.9), A = cloth.m.geometry.attributes.position, p = cloth.p0;
    if (cloth.u !== u || !cloth.done) {
      for (let i = 0; i < A.count; i++) {
        const x = p[i * 3], z = p[i * 3 + 2], s = z / cloth.Z + 0.5, z1 = z - off2 * (1 - 0.32 * s), h = cloth.at(x, z1), fold = Math.sin(x * 13 + z * 3) * 0.012 + Math.sin(z * 17 + x * 5) * 0.008, w = u > 0 && u < 1 ? Math.sin(z * 7 - cloth.t * 9) * 0.05 * (1 - Math.abs(2 * u - 1)) : 0;
        A.setXYZ(i, x * (1 - 0.35 * e), Math.max(0.015, h + fold * (h > 0.1 ? 1 : 0.6) + Math.max(0, w) + e * (0.05 + 0.05 * Math.sin(x * 5 + z * 2) * Math.sin(z * 4 - x * 3))), z1);
      }
      A.needsUpdate = true; cloth.m.geometry.computeVertexNormals(); cloth.u = u; cloth.done = true;
    }
    crowd(G, ti, t, u, reduce, off2); if (u >= 1 && n.pull) G.ncShown();
  }
  /* devant la bâche : le mécano la tire, la famille regarde, puis applaudit (le vrai corps des personnages vient de 06e-mecanos.js) */
  function crowd(G, ti, t, u, reduce, off2) {
    G.nc.pullX = Math.min(1.1, (off2 || 0) * 0.45); if (gensOk) return; const hz = car.userData.size.z / 2, hw = car.userData.size.x / 2, clap = u >= 0.75 && !reduce ? Math.abs(Math.sin(t * 9)) * 0.09 : 0.02; D.gun.visible = D.rag.visible = D.line.visible = false; D.pad.visible = false;
    Mecanos.stand(crew[0], { x: -0.2, z: -hz - 0.75 - Math.min(1.1, (off2 || 0) * 0.45), yaw: 0.1, lean: u > 0 && u < 1 ? -0.16 : 0, look: [0.05, 0], hands: u < 1 ? [[0.2, 0.98, 0.42], [-0.2, 0.98, 0.42]] : null, amp: u > 0 && u < 1 ? 0.5 : 0, dist: off2 || 0 }, t, reduce);
    const seen = [[crew[1], -hw - 1.15, 0.55, 0x3d5a80, 0x2b2d42], [crew[2], -hw - 1.35, -0.35, 0xb56576, 0x6d597a]]; for (const [m, x, z, a, b] of seen) { Mecanos.dress(m, a, b, -1); m.root.visible = true; Mecanos.stand(m, { x, z, yaw: Math.atan2(-x, -z), look: [0.05, 0], hands: u >= 0.75 ? [[0.05 + clap, 1.2, 0.32], [-0.05 - clap, 1.2, 0.32]] : null }, t + m.i, reduce); }
    crew[0].root.visible = true;
  }
  /* la voiture de la carrière en cours (sa catégorie, son numéro, les couleurs de l'écurie sous contrat) ; elle remplace la copie de la voiture de course */
  function careerCar(G, c, ti) {
    const kind = (DISC[(CAT[c.cat] || CAT.stock).disc] || DISC.stock).body || 'stock', num = c.driver && c.driver.num != null ? c.driver.num : 24;
    build1(G, 'c|' + c.id, kind, num, ti, Patron.on(c) ? -1 : c.team, Marques.signed(c, G.root.meta.paint.logo, c.team, kind));
  }
  /* team : l'écurie dont on montre le modèle (05s-modeles.js), −1 : la voiture du joueur */
  function build1(G, tag, kind, num, ti, team, spo) { show(G, tag, kind, num, ti.body, ti.acc, Object.assign(G.playerLivery(kind), { mdl: team >= 0 ? Modeles.ofTeam(kind, team) : Modeles.own(G, kind) }), spo || (team >= 0 ? Marques.team(team, kind) : null)); }
  /* la voiture du joueur, telle qu'il la peint (garage) ou telle qu'il a couru avec */
  function syncCar(G) { const p = G.player; if (p && p.group) show(G, 'p' + (p._paintSig || ''), p.kind || 'stock', p.num, p.color, p.accent, Object.assign({}, p.livery, { mdl: p.mdl }), p.spo); }
  /* garage, onglet « Mes voitures » : une voiture de carrière, ou le kart fun (15zzj1-mesvoitures.js) */
  function mienne(G, ti) { const v = Garage.V.show, c = v === 'fun' ? null : Save.careers().find((x) => 'c:' + x.id === v); if (c) careerCar(G, c, teamInfo(G, c)); else if (v === 'fun') build1(G, 'f|' + KartFun.mine(), 'kart', G.root.meta.paint.num, ti, -1); else syncCar(G); }
  /* construit la voiture montrée : personne au volant (sauf pour choisir le casque), détail d'au moins « Très haut » (elle est seule à l'image) */
  function show(G, tag, kind, num, col, acc, lv, spo) {
    const pn = Garage.on(G), drv = tag === 'n' && !gensOk && !(G.nc && G.nc.step === 7) || pn && Garage.V.view === 'helmet', of = !pn && kind === 'stock' && niv !== 1 ? 2 : -1,          /* sous la tente, pas de chandelles ni de râtelier */ s = [tag, kind, num, col, acc, drv, of, JSON.stringify(lv), spo].join('|');
    if (car && s === sig) return;
    /* la forme arrive (00a-paquets.js) : l'ancienne voiture reste en attendant ; cette fonction est appelée à chaque image */
    const P = [Paquets.forme(kind, lv && lv.mdl != null ? Modeles.any(kind, lv.mdl) : 0)].concat(of >= 0 ? ['caisse'] : []); if (!Paquets.pret(...P)) { Paquets.charge(...P); return; }
    drop(); sig = s; tag0 = tag; off = of; const old = CarLOD.lv; CarLOD.lv = q ? Math.max(G.lookLevel() >= 4 ? 4 : 3, old) : 2; CarLOD.park = drv ? null : { off: of };
    try {
      prev = new Car({ num, color: col, accent: acc }); if (spo) prev.spoFix = spo; rebuildCar(prev, kind, lv);
      if (of >= 0) spare(kind, lv, acc);
    } finally { CarLOD.lv = old; CarLOD.park = null; }
    prev.brakeMesh.visible = false; prev.bodyMesh.material = carM; car = prev.group; place(); model();
    car.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = q === 2 && (o === prev.bodyMesh || o === prev.glassMesh); }); if (prev.glassMesh) prev.glassMesh.castShadow = false;
  }
  /* la roue démontée, et ses sœurs au râtelier */
  function spare(kind, lv, acc) {
    CarFinish.begin(kind, 0); let g; try { const B = new GeoBuilder(), S = StockCar; S.wheel(B, 1, 0, 0.33, 0, 0.33, S.hub(lv, acc), CarLOD.lv); CarFinish.tyreBand(B, 0.165, 0.33, 0); g = B.build(); } finally { CarFinish.end(); }
    g.translate(0, -0.33, 0); CarFinish.prep(g); wheelM = new THREE.Mesh(g, decoM); rackI = new THREE.InstancedMesh(g, decoM, 8); rackI.frustumCulled = false; tierSig = '';          // le décor replace les roues au râtelier
    for (const m of [wheelM, rackI]) { m.castShadow = m.receiveShadow = q === 2; sc.add(m); }
  }
  /* sponsors de la voiture montrée sur le mur du fond, des deux côtés de l'enseigne */
  function wallAds() {
    const L = prev && prev.spo || [], s = tier + niv + '|' + L.slice(0, 5) + (niv === 1 ? tierSig : ''); if (s === D.adSig) return; D.adSig = s;
    if (D.ads) { sc.remove(D.ads); D.ads.geometry.dispose(); D.ads = null; } if (!L.length) return;
    const S = Marques.sheet(false), pd = tier === 'paddock', fx = tier === 'factory', z = pd ? -7.0 : -6.94;
    const put = (b, cx, cy, w) => S.q(b, [cx - w / 2, cy - w / 6, z], [cx + w / 2, cy - w / 6, z], [cx + w / 2, cy + w / 6, z], [cx - w / 2, cy + w / 6, z]);
    /* un bloc de largeur w : la principale, puis deux rangs de deux partenaires */
    const block = (cx, y, w) => { put(L[0], cx, y, w); L.slice(1, 5).forEach((b, i) => put(b, cx + ((i & 1) - 0.5) * w * 0.51, y - w * (i < 2 ? 0.265 : 0.44), w * 0.49)); };
    if (niv === 1) { L.slice(0, 4).forEach((b, i) => S.q(b, [-0.55 + i * 0.8, 0.98, 0], [0.19 + i * 0.8, 0.98, 0], [0.19 + i * 0.8, 1.227, 0], [-0.55 + i * 0.8, 1.227, 0])); D.ads = S.mesh('mur'); Locaux.van(car && car.userData.size).put(D.ads, 0, 0.02, 0.985); sc.add(D.ads); return; }          // sur le flanc de la camionnette
    if (niv === 2) block(-2.15, 2.72, 1.15); else if (pd) block(-2.75, 2.72, 1.5); else if (fx) block(-3.2, 2.98, 2.5); else block(-2.54, 2.78, 1.85);          // à gauche de l'enseigne : vu de l'accueil
    if (!pd && niv !== 2) block(5.4, 3.3, 3.2);          // à droite : vu en tournant autour de la voiture
    D.ads = S.mesh('mur'); D.ads.receiveShadow = q === 2; sc.add(D.ads);
  }
  function drop() {
    uncover(); if (D && D.mq) D.mq.geometry = new THREE.BufferGeometry();
    if (car) sc.remove(car); if (D) D.stand.visible = false;
    if (prev) { Pilotes.drop(prev); prev.bodyMesh.geometry.dispose(); prev.decals.geometry.dispose(); if (prev.glassMesh) prev.glassMesh.geometry.dispose(); prev = null; }
    if (wheelM) { sc.remove(wheelM); sc.remove(rackI); wheelM.geometry.dispose(); rackI.dispose(); wheelM = rackI = null; }
    car = null; sig = '';
  }
  function place() {
    sc.add(car); car.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(car), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), kart = prev.kind === 'kart', up = off >= 0 ? 0.13 : kart ? 0.46 : 0;
    car.position.set(-c.x, -box.min.y + up, -c.z); car.userData.L = Math.max(2.5, sz.length()); car.userData.size = sz; car.updateMatrixWorld(true);
    D.blob.scale.set(sz.x * 1.35, sz.z * 1.18, 1); D.stand.visible = kart;
    /* le moyeu où l'on travaille : la roue arrière gauche (la caméra tourne autour de l'avant gauche : ni le numéro ni le nez ne sont cachés) */
    let w = null; for (const o of prev.wheels || []) if (o.x > 0 && (!w || o.z < w.z)) w = o; const p = car.position;
    const hub = car.userData.hub = w ? { x: (off >= 0 ? 0.87 : w.x) + p.x, y: w.y + p.y, z: w.z + p.z } : null;
    /* bout de l'écrou (là où se pose la douille) et point le plus large de la roue (le mécanicien reste devant), lus sur la voiture elle-même */
    if (hub) {
      const own = off >= 0 && wheelM, P = (own ? wheelM : prev.bodyMesh).geometry.attributes.position, cy = own ? 0 : w.y, cz = own ? 0 : w.z; let nut = -9, face = -9;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), d = Math.hypot(P.getY(i) - cy, P.getZ(i) - cz); if (x < (own ? -9 : 0) || d > w.y) continue; if (d < 0.05 && x > nut) nut = x; if (x > face) face = x; }
      const x0 = own ? hub.x : p.x; hub.nut = nut > -9 ? nut + x0 : hub.x + 0.1; hub.face = face > -9 ? face + x0 : hub.nut;
    }
    /* un point de la carrosserie à essuyer, du côté opposé, vers l'avant */
    let hit = null; const ray = new THREE.Raycaster(), O = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0); for (const bas of [0.5, 0.25]) for (const zz of [0.2, 0.02, -0.12]) for (let y = Math.min(1.02, sz.y * 0.75 + up); y > (kart ? up + 0.08 : bas) && !hit; y -= 0.09) { ray.set(O.set(-4, y, sz.z * zz), X); hit = ray.intersectObject(prev.bodyMesh)[0] || null; if (hit && hit.point.x > -sz.x * 0.2) hit = null; }
    car.userData.rub = hit ? { x: hit.point.x, y: hit.point.y, z: hit.point.z } : null;
  }
  /* le chariot : au garage, un kart se pose à hauteur de main (deux longerons, quatre pieds croisés, quatre roulettes) */
  function trolley() {
    const g = new THREE.Group(), tube = mat(0x3a4150, 0.4, 0.7), rub = mat(0x14161b, 0.9), Y = new THREE.Vector3(0, 1, 0);
    const bar = (a, b, r, m) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), m); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(Y, d.normalize()); o.castShadow = q === 2; g.add(o); };
    for (const x of [-0.24, 0.24]) {
      bar([x, 0.47, -0.52], [x, 0.47, 0.5], 0.016, tube); bar([x, 0.49, -0.46], [x, 0.49, -0.3], 0.021, rub); bar([x, 0.49, 0.28], [x, 0.49, 0.44], 0.021, rub);
      bar([x, 0.1, -0.5], [x, 0.47, 0.42], 0.014, tube); bar([x, 0.1, 0.5], [x, 0.47, -0.42], 0.014, tube);
      for (const z of [-0.5, 0.5]) { bar([x - 0.016, 0.06, z], [x + 0.016, 0.06, z], 0.06, rub); bar([x, 0.06, z], [x, 0.12, z], 0.012, tube); }
    }
    for (const z of [-0.5, 0.5]) bar([-0.24, 0.12, z], [0.24, 0.12, z], 0.014, tube);
    bar([-0.24, 0.285, -0.04], [0.24, 0.285, -0.04], 0.014, tube);
    return g;
  }
  /* les trois mécaniciens, aux couleurs de l'écurie. Stock-car : l'un change la roue arrière gauche avec l'autre, qui va la chercher au râtelier ;
     ailleurs : l'un resserre les écrous, l'autre essuie la carrosserie. L'ingénieur lit sa tablette. Au garage (peinture), il est seul, à l'écart */
  function poseCrew(G, t, ti, reduce) {
    const U = car && car.userData, S = U && U.size, pn = Garage.on(G), hw = S ? S.x / 2 : 1, hl = S ? S.z / 2 : 2.3; const spo = prev && prev.spo || [], vrai = q > 0 && !G.newcOpen && (corps() || gensAsk > 0 && performance.now() - gensAsk < 4000); let fait = !gensOk;          // vrai : le vrai corps, une personne par image ; personne en attendant qu'il arrive, plutôt que des figures qui changent
    for (const m of crew) { if (!G.newcOpen && !(vrai && fait)) fait = Mecanos.habille(m, vrai ? Mecanos.fiche(ti.cat ? ti.cat.id : 'stock', m.i, ti.body, ti.acc, spo.slice(0, 2)) : null, q === 2); Mecanos.dress(m, ti.body, ti.acc, spo.length ? spo[0] : -1); m.root.visible = false; }
    const vide = vrai && crew.some((m) => !m.p); if (vide) reduce = true; D.gun.visible = D.rag.visible = D.line.visible = false; const air = BoxDecor.OUT[tier], line = D.line;
    if (!pn && U && U.hub && tag0 !== 'n') {
      if (wheelM) Mecanos.wheelJob(crew[0], crew[1], D.gun, wheelM, { hub: U.hub, side: 1, rack: BoxDecor.RACK, air, line }, t, reduce);
      else { Mecanos.tighten(crew[0], D.gun, { hub: U.hub, side: 1, air, line }, t, reduce); if (U.rub) Mecanos.polish(crew[1], D.rag, { p: U.rub, side: -1, w: hw }, t, reduce); }
    }
    const z = pn ? -hl - 0.8 : wheelM ? hl * 0.35 : -hl * 0.45, x = pn ? -hw - 2 : -hw - 0.75;
    Mecanos.engineer(crew[2], D.pad, { x, z, yaw: Math.atan2(-x, -z) + (wheelM ? 0.25 : 0) }, t, reduce);
    D.pad.visible = !vide; if (vide) { for (const m of crew) if (!m.p) m.root.visible = false; D.gun.visible = D.rag.visible = D.line.visible = false; }
  }
let stv = null;          // place de la voiture à l'écran Course : centre (x, y) et angle de la caméra
  /* page « Course » de la carrière : largeur prise à droite par les cartes ; le garage se centre dans la place qui reste */
  const hcards = (w) => { const e = document.querySelector('#hub .hinfo'); return e && e.offsetParent ? Math.max(0, innerWidth - e.getBoundingClientRect().left) / Math.max(1, innerWidth) * w : w * 0.26; };
  /* vu du paddock, le sol du garage s'arrête à ses murs, et la caméra voit jusqu'aux collines */
  function dehors(on) {
    if (cam.far !== (on ? 420 : 120)) { cam.far = on ? 420 : 120; cam.updateProjectionMatrix(); } const f = D.floor, pd = tier === 'paddock', k = (on ? 'o' : '') + (pd ? 'p' : ''); if (niv >= 3 || f.userData.k === k) return; f.userData.k = k; const t = f.material.map;
    if (pd) { f.visible = !on; return; } const w = on ? (niv === 2 ? 12.4 : 20.4) : 44, d = on ? (niv === 2 ? 9 : 13) : 44; f.scale.set(w / 44, d / 44, 1); f.position.set(on && niv !== 2 ? 1 : 0, 0, on ? (niv === 2 ? -2.5 : -0.5) : 0); if (t) t.repeat.set(4.5 * w / 44, 4.5 * d / 44);
  }
  /* dessine le garage à la place de la scène de course ; vrai si dessiné */
  const montre = (G) => !!(G.newcOpen && G.nc || Visite.on(G) || G.titleOpen || (G.quickOpen && !Garage.on(G)) || (!G.newcOpen && G.hubOpen && G.hubTab === 'home') || (G.m2Open && G.m2Scr === 'multi') || Garage.on(G));          // c'est le garage que l'on voit, pas la piste
  function render(G) {
    const qk = G.quickOpen && !Garage.on(G), hb = !G.newcOpen && G.hubOpen && G.hubTab === 'home' && !Garage.on(G), ml = G.m2Open && G.m2Scr === 'multi' && !Garage.on(G), nc = G.newcOpen && G.nc ? G.nc : null, ed = nc && nc.edit, vs = !nc && !Garage.on(G) && Visite.on(G);          // ed : le joueur retouche son pilote, dans le garage de sa carrière
    if (!(nc || vs || G.titleOpen || qk || hb || ml || Garage.on(G)) || !G.renderer) return false;          // R11 : aussi derrière le garage (panneau Personnaliser) ; derrière la course rapide, l'écran principal de la carrière et le menu En ligne (ta livrée, celle que voient les autres)
    if (sc) pace(G); if (sc && q !== hq(G)) reset(); if (!sc) build(G);
    const R = G.renderer, now = clock == null ? performance.now() : clock * 1000, dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    const reduce = G.profile && G.profile.opt && G.profile.opt.motion;
    /* à l'accueil : la voiture de la dernière carrière ; au garage (Personnaliser) : la voiture qu'on modifie */
    const pad = Paddock.lieu(G), cr = ed ? G.career : pad ? latest() : nc || Garage.on(G) || qk || ml ? null : hb || vs ? G.career : latest(), ti = nc && !ed ? ncInfo(G, nc) : qk && !pad ? quickInfo(G) : teamInfo(G, cr);          // pad : le lieu du paddock où la caméra se pose (06m-paddock.js)
    niv = nc && !ed ? 1 : cr ? Local.lv(cr) : 0; cupsL = cr ? Local.cups(cr) : []; const wk = !!cr && !!Local.works(cr); if (wheelM) wheelM.visible = true;
    if (nc && !ed) ncCar(G, nc, ti); else if (qk && !pad) quickCar(G, ti); else if (cr) careerCar(G, cr, ti); else if (Garage.on(G) && Garage.V.show) mienne(G, ti); else syncCar(G);
    const ql = Save.quick && Save.quick.last;
    setTier(R, Garage.on(G) ? 'shop' : niv ? (niv === 1 ? 'paddock' : niv < 4 ? 'shop' : 'factory') : tierOf(ql && CAT[ql.cat]), ti, wk); if (vs) expo(G, cr, ti);
    dress(G, cr, ti); wallAds(); poseCrew(G, now / 1000, ti, reduce);
    gens(nc ? ncGens(nc, ti) : vs ? Visite.gens(G, cr, ti, car, niv) : hb && wk ? Visite.ouvriers(niv, car) : null, dt, hb); cover(G, nc, dt, ti, now / 1000, reduce);
    if (D.hemi0 != null) { const u = nc && nc.step === 0 ? 1 : 0; D.hemi.intensity = D.hemi0 * (1 + 1.7 * u); sc.environmentIntensity = D.env0 * (1 + 0.7 * u); }          // étape « Toi » : le visage est éclairé de face, comme devant un miroir
    D.mon.visible = !hb && !nc && !vs && !(wk && niv === 2);          // page « Course » : l'écran passerait derrière le nom de l'écurie, et la page dit déjà tout
    spin += dt * (reduce ? 0 : 0.18);
    const L = car ? car.userData.L : 4.5, a = 0.65 + 0.35 * Math.sin(spin), r = L * (hb ? 1.3 : 1.45) + 2.6;          // va-et-vient lent, toujours de trois quarts avant
    const size = R.getSize(new THREE.Vector2()), asp = size.x / Math.max(1, size.y), wide = asp >= 1.2;
    if (vs) { const f = Visite.camera(G, cam, size, dt, reduce, niv, car); shift(f[0], f[1], reduce ? 1 : 1 - Math.exp(-dt * 4)); D.hemi.intensity = D.hemi0 * f[2]; }
    if (niv) { sc.background.setHex(niv === 1 ? 0x263250 : vs && niv > 2 ? 0x2b3957 : 0x0d1119); sc.fog.color.copy(sc.background); sc.fog.far = niv === 1 ? 58 : vs ? 90 : 64; }          // la visite sort du bâtiment : on voit le soir
    if (!vs && !pad && (foc[0] || foc[1])) shift(0, 0, 1);
    let vu = false;
    if (pad) {
      const o = { sc, q, lv: niv, tier, ti, deco: decoM, car: carM, glow: glowM, sign: signTex }; Paddock.pose(o); const calme = Paddock.camera(cam, pad, size, dt, reduce), P = Paddock.plan(niv), fx = P[pad] || 0; Paddock.garer(G, o, dt, calme);
      shift(fx, fx ? 2.5 : 0, reduce ? 1 : 1 - Math.exp(-dt * 3.5)); D.hemi.intensity = D.hemi0 * 2; sc.background.setHex(0x2c2440); sc.fog.color.setHex(0x3a2c48); sc.fog.near = 40; sc.fog.far = 190; vu = true;
    } else if (vs); else if (Garage.on(G)) Garage.camera(cam, L, size, dt, reduce); else {
    cam.aspect = asp; cam.position.set(Math.sin(a) * r, 1.6 + L * 0.2, Math.cos(a) * r);
    cam.lookAt(0, 0.7, 0); cam.fov = wide ? 32 : 46;
    /* Course : la voiture tient dans la place que l'écran lui laisse (.qstg), et y glisse quand l'écran change */
    const st = qk && document.querySelector('#quick .qstg');
    if (st) {
      const b = st.getBoundingClientRect(), pk = document.querySelector('#quick .qpick:not(.none),#quick .qera'), y1 = pk ? Math.min(b.bottom, pk.getBoundingClientRect().top) : b.bottom, W = Math.max(1, innerWidth), H = Math.max(1, innerHeight), rw = Math.max(0.1, b.width / W), rh = Math.max(0.1, (y1 - b.top) / H);
      const w = [(b.left + b.width / 2) / W, (b.top + y1) / 2 / H, clamp(2 * Math.atan(Math.max(L * 1.02 / (rw * asp), L * 0.46 / rh) / (2 * r)) * 180 / Math.PI, 22, 84)], k = stv && !reduce ? 1 - Math.exp(-dt * 7) : 1; stv = stv || w; for (let i = 0; i < 3; i++) stv[i] += (w[i] - stv[i]) * k;
      cam.fov = stv[2]; cam.setViewOffset(size.x, size.y, size.x * (0.5 - stv[0]), size.y * (0.5 - stv[1]), size.x, size.y);
    } else { stv = null; cam.setViewOffset(size.x, size.y, wide && hb ? hcards(size.x) * 0.47 : 0, size.y * (wide ? (hb ? 0.09 : 0.07) : hb ? 0 : 0.04), size.x, size.y); }          // un peu au-dessus du milieu : la barre et les boutons sont en bas
    if (nc) ncCam(nc, L, size, wide, a, dt, reduce);
    cam.updateProjectionMatrix(); }
    if (!pad) vu = Paddock.quitte(cam, dt, reduce) && !vs && !nc; Paddock.visible = vu; dehors(vu);
    { const t = performance.now(); if (slow && !q && clock == null && sig === drawnSig && t - drawn < 30 && !Garage.on(G)) return true; drawn = t; drawnSig = sig; }          // l'image d'avant reste à l'écran
    const sh = R.shadowMap.enabled, tm = R.toneMapping, ex = R.toneMappingExposure; R.shadowMap.enabled = q === 2; R.toneMapping = q ? THREE.NeutralToneMapping : THREE.NoToneMapping; R.toneMappingExposure = 1;
    if (vs) Visite.voile(sc, dt, reduce, mat); R.setRenderTarget(null); R.render(sc, cam); R.shadowMap.enabled = sh; R.toneMapping = tm; R.toneMappingExposure = ex;
    return true;
  }
  return { render, montre, reset, set clock(t) { clock = t; }, set turn(a) { spin = a; }, get tools() { return D && { gun: D.gun, line: D.line, rag: D.rag, pad: D.pad, wheel: wheelM }; }, get scene() { return sc; }, get car() { return car; }, get crew() { return crew; }, get tier() { return tier; }, get niveau() { return niv; }, get people() { return GENS; }, get expose() { return park.filter(Boolean).length; }, get sig() { return sig; }, tierOf, teamOf: teamInfo, info: (G) => teamInfo(G, latest()) };
})();
