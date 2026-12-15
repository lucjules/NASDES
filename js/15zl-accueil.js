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
  let sc = null, cam = null, car = null, sig = '', spin = 0, last = 0;
  const lam = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 });
  function build() {
    sc = new THREE.Scene(); sc.background = new THREE.Color(0x0a0e1a); sc.fog = new THREE.Fog(0x0a0e1a, 24, 60);
    cam = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 120);
    sc.add(new THREE.HemisphereLight(0xc8d4f0, 0x1a1d26, 0.55 * LUX));
    const key = new THREE.DirectionalLight(0xfff4e0, 0.9 * LUX); key.position.set(-5, 10, 7); sc.add(key);
    const rim = new THREE.DirectionalLight(0x6fa8ff, 0.45 * LUX); rim.position.set(6, 4, -8); sc.add(rim);
    const warm = new THREE.PointLight(0xffc870, 1.2 * LUX, 14, 2); warm.position.set(0, 4.2, 2.5); sc.add(warm);
    /* sol : béton peint clair, marquage jaune du box */
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), lam(0x3a4152)); floor.rotation.x = -Math.PI / 2; sc.add(floor);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 11), lam(0x566078)); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.005; sc.add(pad);
    for (const x of [-3.8, 3.8]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 11), lam(0xffc400, 0x3a2c00)); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.01, 0); sc.add(l); }
    /* murs du box : fond et côtés, plinthe sombre */
    const wall = lam(0x2b3552);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(22, 9), wall); back.position.set(0, 4.5, -7); sc.add(back);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), wall); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 9, 4.5, 0); sc.add(w); }
    const band = new THREE.Mesh(new THREE.PlaneGeometry(22, 0.3), lam(0xffc400, 0x2a2000)); band.position.set(0, 1.4, -6.98); sc.add(band);
    /* néons du plafond */
    for (const z of [-3, 0.5, 4]) { const n = new THREE.Mesh(new THREE.BoxGeometry(5, 0.08, 0.22), new THREE.MeshBasicMaterial({ color: 0xf4f7ff })); n.position.set(0, 7.2, z); sc.add(n); }
    /* servantes d'outils rouges, pile de pneus, cric */
    for (const x of [-6.6, -4.9]) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.7), lam(0xb3262c)); t.position.set(x, 0.55, -6.5); sc.add(t); const top = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 0.72), lam(0x9aa3b5)); top.position.set(x, 1.13, -6.5); sc.add(top); }
    const tire = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18), rub = lam(0x15171c);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(tire, rub); t.position.set(6.2, 0.15 + i * 0.31, -5.6); sc.add(t); }
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(tire, rub); t.position.set(7.1, 0.15 + i * 0.31, -4.6); sc.add(t); }
    for (const x of [-6, -2, 2, 6]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 4.2), new THREE.MeshBasicMaterial({ color: 0xdfe8ff })); p.position.set(x, 4.3, -6.96); sc.add(p); }          // panneaux lumineux du fond
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.1), new THREE.MeshBasicMaterial({ color: 0x141a2c })); sign.position.set(0, 5.6, -6.95); sc.add(sign);
  }
  /* la voiture du joueur, copiée (géométrie et livrée partagées) ; recopiée quand la livrée ou le véhicule change */
  function syncCar(G) {
    const p = G.player; if (!p || !p.group) return;
    const s = (p._paintSig || '') + '|' + (p.kind || 'stock') + '|' + p.num;
    if (car && s === sig) return;
    if (car) sc.remove(car);
    sig = s; car = p.group.clone(true); car.position.set(0, 0, 0); car.rotation.set(0, 0, 0);
    car.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } if (o === p.brakeMesh) o.visible = false; });
    /* R11 : une carrosserie à squelette (roues qui braquent, WheelRig) clonée garde les os de la voiture de course et se dessinerait là-bas :
       on remontre la carrosserie simple qu'elle remplace */
    const sk = []; car.traverse((o) => { if (o.isSkinnedMesh) sk.push(o); });
    for (const s of sk) { s.visible = false; const n = s.geometry.attributes.position.count; car.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.visible && o.geometry.attributes.position && o.geometry.attributes.position.count === n) o.visible = true; }); }
    if (car.children[0]) car.children[0].rotation.set(0, 0, 0);
    sc.add(car); car.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(car), c = box.getCenter(new THREE.Vector3());
    car.position.set(-c.x, -box.min.y + 0.02, -c.z); car.userData.L = Math.max(2.5, box.getSize(new THREE.Vector3()).length());
  }
  /* dessine le garage à la place de la scène de course ; vrai si dessiné */
  function render(G) {
    if (!(G.titleOpen || Garage.on(G)) || !G.renderer) return false;          // R11 : aussi derrière le garage (panneau Personnaliser)
    if (!sc) build();
    syncCar(G);
    const R = G.renderer, now = performance.now(), dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    const reduce = G.profile && G.profile.opt && G.profile.opt.motion;
    spin += dt * (reduce ? 0 : 0.18);
    const L = car ? car.userData.L : 4.5, a = 0.65 + 0.35 * Math.sin(spin), r = L * 1.75 + 3;          // va-et-vient lent, toujours de trois quarts avant
    const size = R.getSize(new THREE.Vector2()), asp = size.x / Math.max(1, size.y), wide = asp >= 1.2;
    if (Garage.on(G)) Garage.camera(cam, L, size, dt, reduce); else {
    cam.aspect = asp; cam.position.set(Math.sin(a) * r, 1.6 + L * 0.2, Math.cos(a) * r);
    cam.lookAt(0, 0.7, 0); cam.fov = wide ? 32 : 46;
    if (wide) cam.setViewOffset(size.x, size.y, -size.x * 0.16, size.y * 0.1, size.x, size.y); else cam.clearViewOffset();          // la voiture à droite, au-dessus des tuiles
    cam.updateProjectionMatrix(); }
    const sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(null); R.render(sc, cam); R.shadowMap.enabled = sh;
    return true;
  }
  return { render, get scene() { return sc; } };
})();
