'use strict';
/* =====================================================================
   4c. RENDU PLUS RÉALISTE (selon la qualité) : grain procédural des surfaces (asphalte, herbe, terre), ombres portées des voitures,
   reflets sur la peinture (carte d'environnement calculée à partir du ciel). Aucune image : tout est généré.
   Niveau 0 : rien · 1 : grain · 2 : grain + ombres + reflets
   ===================================================================== */
const WET = { uWet: { value: 0 }, uWetR: { value: 0 }, uEnv: { value: null } };          // humidité de la piste et reflets (partagés par les matériaux du décor)
const Look = (() => {
  let level = -1, env = null, paintStd = null, shadowsOn = false;
  /* grain : bruit en coordonnées monde dans le shader des matériaux du décor (pas de coordonnées de texture nécessaires) */
  function grain(mat) {
    if (mat.userData.grain) return; mat.userData.grain = true; mat.userData.uGrain = { value: 1 }; mat.userData.uRelief = { value: 0 };
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uGrain = mat.userData.uGrain; sh.uniforms.uRelief = mat.userData.uRelief; sh.uniforms.uWet = WET.uWet; sh.uniforms.uWetR = WET.uWetR; sh.uniforms.uEnv = WET.uEnv;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uGrain; uniform float uRelief; uniform float uWet; uniform float uWetR; uniform samplerCube uEnv;\nfloat h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\nfloat vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }')
        .replace('#include <color_fragment>', '#include <color_fragment>\nif (uGrain > 0.0) { float g = h21(floor(vWP.xz * 6.0)) * 0.5 + vn(vWP.xz * 0.7) * 0.35 + vn(vWP.xz * 0.06) * 0.15; diffuseColor.rgb *= mix(1.0, 0.86 + 0.26 * g, min(uGrain, 1.0)); if (uGrain > 1.0) diffuseColor.rgb *= 0.94 + 0.12 * h21(floor(vWP.xz * 22.0)); }')
        .replace('#include <normal_fragment_maps>', RELIEF)
        .replace('#include <opaque_fragment>', WETFX + '\n#include <opaque_fragment>');
    };
    mat.needsUpdate = true;
  }
  /* Hyper Max : relief généré (granulat, fissures, gomme) en perturbant la normale d'après un bruit en coordonnées monde (pas de texture) */
  const RELIEF = '#include <normal_fragment_maps>\nif (uRelief > 0.0) { float hg = vn(vWP.xz * 9.0) * 0.55 + h21(floor(vWP.xz * 30.0)) * 0.3 + vn(vWP.xz * 2.2) * 0.15; float cr = 1.0 - abs(vn(vWP.xz * 0.45 + 7.0) * 2.0 - 1.0); hg -= smoothstep(0.965, 1.0, cr) * 0.5;\n  vec3 sp = -vViewPosition, dpx = dFdx(sp), dpy = dFdy(sp); float dhx = dFdx(hg), dhy = dFdy(hg); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);\n  vec3 gr = sign(det) * (dhx * r1 + dhy * r2); normal = normalize(abs(det) * normal - uRelief * (1.0 - 0.75 * uWet) * 0.06 * gr); }';          // l'eau lisse le relief
  /* piste mouillée : tout le décor fonce un peu ; en Hyper Max, les surfaces horizontales grises (asphalte, béton) reflètent la scène (cube de reflets) */
  const WETFX = 'if (uWet > 0.0) { float sat = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); outgoingLight *= 1.0 - 0.28 * uWet * (1.0 - 0.6 * clamp(sat * 4.0, 0.0, 1.0));\n' +
    '  if (uWetR > 0.0) { vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix); float up = smoothstep(0.82, 0.97, wn.y) * (1.0 - clamp(sat * 5.0, 0.0, 1.0)); if (up > 0.0) { vec3 rv = reflect(normalize(vWP - cameraPosition), wn); vec3 rc = textureCube(uEnv, rv).rgb; float fr = 0.25 + 0.75 * pow(1.0 - max(dot(-normalize(vWP - cameraPosition), wn), 0.0), 4.0); outgoingLight = mix(outgoingLight, rc, up * uWetR * fr); } } }';
  /* carte d'environnement : ciel en dégradé + sol vert, filtrée pour des reflets doux */
  function envMap(renderer) {
    if (env) return env;
    const sc = new THREE.Scene(), g = new THREE.SphereGeometry(50, 24, 12), cols = [], p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; const c = y > 0 ? new THREE.Color(0xcfe9f7).lerp(new THREE.Color(0x4a9be0), Math.pow(y, 0.6)) : new THREE.Color(0x3a8f4f).lerp(new THREE.Color(0x24502e), -y); cols.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff6dd })); sun.position.set(-25, 38, 18); sc.add(sun);
    try { const pm = new THREE.PMREMGenerator(renderer); env = pm.fromScene(sc, 0.03).texture; pm.dispose(); } catch (e) { env = null; }
    return env;
  }
  /* applique le niveau : l = 0, 1, 2 */
  function apply(G, l) {
    if (l === level) return; level = l;
    const world = []; G.envGroup.traverse((o) => { if (o.isMesh && o.material && o.material.vertexColors && !o.material.map) world.push(o); });
    for (const o of world) { grain(o.material); const u = o.material.userData; if (u.uGrain) u.uGrain.value = l >= 4 ? 1.25 : l >= 1 ? 1 : 0; if (u.uRelief) u.uRelief.value = l >= 4 ? 1 : 0; o.receiveShadow = l >= 2; o.castShadow = l >= 3; }
    // ombres portées (qualité haute)
    const R = G.renderer, sun = G.sun; shadowsOn = l >= 2;
    R.shadowMap.enabled = shadowsOn; R.shadowMap.type = THREE.PCFShadowMap; sun.castShadow = shadowsOn;
    if (shadowsOn) { const ms = l >= 4 ? 4096 : l >= 3 ? 2048 : 1024, ext = l >= 3 ? 115 : 70; if (sun.shadow.mapSize.x !== ms && sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } sun.shadow.mapSize.set(ms, ms); const c = sun.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = 10; c.far = 700; c.updateProjectionMatrix(); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; if (!sun.target.parent) G.scene.add(sun.target); }
    // reflets de la peinture (qualité haute)
    if (l >= 2 && !paintStd) { paintStd = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.28, roughness: 0.36, envMap: envMap(R), envMapIntensity: 0.9 }); }
    for (const c of G.cars.concat(PaceCar.car ? [PaceCar.car] : [])) { c.bodyMesh.material = l >= 2 && paintStd ? paintStd : carMat; c.bodyMesh.castShadow = shadowsOn; }
    G.blobs.visible = !shadowsOn;
    G.scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
  }
  /* le soleil suit le joueur pour que la carte d'ombres (petite) couvre la zone utile */
  function update(G) {
    if (!shadowsOn) return; const p = G.player, sun = G.sun, cam = G.camera;
    const fx = cam.position.x + (p.x - cam.position.x) * 0.6, fz = cam.position.z + (p.z - cam.position.z) * 0.6;
    sun.position.set(fx - 250, 400, fz + 180); sun.target.position.set(fx, 0, fz); sun.target.updateMatrixWorld();
  }
  const reapply = (G) => { const l = level; level = -1; apply(G, l); };
  return { apply, update, reapply, get level() { return level; }, get paint() { return paintStd; }, envMap };
})();
