'use strict';
/* =====================================================================
   15zm. RENDU 2027 (plan 2027, lot 3) : un rendu qui améliore tout ce qui existe déjà (circuits, voitures, décors),
   à tous les niveaux graphiques, sans aucune image à télécharger. Réglage « Rendu 2027 » (Réglages → Affichage), actif par défaut.
   - Ciel calculé pixel par pixel : dégradé du zénith à l'horizon (qui rejoint exactement le brouillard), soleil avec son
     halo et la lueur de l'horizon quand il est bas, nuages qui dérivent avec le vent (plus ou moins couverts selon le ciel
     et la pluie, éclairés du côté du soleil), étoiles et lune la nuit.
   - Le soleil est à la bonne hauteur pour l'heure : haut à midi, rasant à l'aube et au crépuscule (ombres longues),
     à l'est le matin, à l'ouest le soir ; la nuit, la lumière vient de la lune. Il suit le ciel qui évolue pendant la course.
   - Courbe de tons (neutre) : les blancs au soleil ne sont plus « brûlés », les couleurs moyennes ne bougent pas.
   - Haut et plus : reflets de la carrosserie, des vitres et des flaques calculés à partir du vrai ciel de la manche
     (avant : un ciel bleu fixe, même la nuit) ; vernis sur la peinture ; ombres adoucies, plus légères par temps couvert.
   - Hyper et plus : halo autour des lumières fortes (soleil, reflets, phares), réglage « Halo des lumières ».
   Tout se coupe avec le réglage : on retrouve exactement l'ancien rendu.
   ===================================================================== */
// hauteur (el) et direction (az) du soleil en degrés, part de nuit (nt), part du ciel couverte de nuages (cov)
const SKY_SUNPOS = {
  day: { el: 48, az: 0, nt: 0, cov: 0.34 }, hot: { el: 66, az: 12, nt: 0, cov: 0.14 }, grey: { el: 50, az: 0, nt: 0, cov: 0.93 },
  golden: { el: 17, az: 52, nt: 0, cov: 0.3 }, dusk: { el: 6, az: 64, nt: 0, cov: 0.36 }, dawn: { el: 8, az: -112, nt: 0, cov: 0.3 },
  night: { el: -16, az: 80, nt: 1, cov: 0.22 }
};
for (const k in SKY_SUNPOS) if (CFG.career.skies[k]) Object.assign(CFG.career.skies[k], SKY_SUNPOS[k]);

const R2 = (() => {
  const AZ0 = Math.atan2(180, -250), D2R = Math.PI / 180;          // direction de l'ancien soleil (vu du sol), qui sert de « midi »
  const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const MOON = new THREE.Vector3(Math.cos(AZ0 - 0.9) * Math.cos(0.66), Math.sin(0.66), Math.sin(AZ0 - 0.9) * Math.cos(0.66)).normalize();
  const TOP = new THREE.Color(0x4a9be0), WHITE = new THREE.Color(1, 1, 1), C = new THREE.Color(), V = new THREE.Vector3(), LD = new THREE.Vector3(), LD0 = new THREE.Vector3();
  const U = {
    uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonDir: { value: MOON.clone() }, uCloudLit: { value: new THREE.Color() }, uCloudDark: { value: new THREE.Color() },
    uSun: { value: 1 }, uGlow: { value: 0 }, uNt: { value: 0 }, uCov: { value: 0.3 }, uEnv: { value: 0 }, uOct: { value: 4 }, uTime: { value: 0 }, uWind: { value: new THREE.Vector2() }
  };
  const VS = 'varying vec3 vDir;\nvoid main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const FS = 'varying vec3 vDir;\n' +
    'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uGround; uniform vec3 uSunCol; uniform vec3 uSunDir; uniform vec3 uMoonDir; uniform vec3 uCloudLit; uniform vec3 uCloudDark;\n' +
    'uniform float uSun; uniform float uGlow; uniform float uNt; uniform float uCov; uniform float uEnv; uniform float uOct; uniform float uTime; uniform vec2 uWind;\n' +
    'float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n' +
    'float h13(vec3 q) { q = fract(q * 0.1031); q += dot(q, q.zyx + 31.32); return fract((q.x + q.y) * q.z); }\n' +
    'float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), f.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), f.x), f.y); }\n' +
    'float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { if (float(i) >= uOct) break; s += a * vn(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }\n' +
    'void main() {\n' +
    ' vec3 d = normalize(vDir); float y = d.y, h = max(y, 0.0);\n' +
    ' vec3 col = mix(uHor, uTop, pow(h, 0.5));\n' +
    ' if (y < 0.0) col = mix(uHor, uGround, smoothstep(0.0, 0.25, -y) * uEnv);\n' +
    ' float mu = dot(d, uSunDir), mp = max(mu, 0.0), above = smoothstep(-0.03, 0.05, y);\n' +
    ' col += uSunCol * (pow(mp, 6.0) * 0.16 + pow(mp, 48.0) * 0.42) * uSun * above;\n' +
    ' col += uSunCol * pow(mp, 3.0) * pow(1.0 - h, 6.0) * uGlow * smoothstep(-0.02, 0.04, y);\n' +
    ' float cl = 0.0;\n' +
    ' if (uCov > 0.01 && y > 0.0) {\n' +
    '  vec2 q = d.xz / (y + 0.08) * 1.25 + uWind; float n = fbm(q), e = 0.74 - uCov * 0.58;\n' +
    '  cl = smoothstep(e - 0.04, e + 0.2, n) * smoothstep(0.0, 0.12, y);\n' +
    '  float lit = clamp(0.55 + (n - fbm(q + uSunDir.xz * 0.12)) * 3.0, 0.0, 1.0);\n' +
    '  vec3 cc = mix(uCloudDark, uCloudLit, lit) + uSunCol * pow(mp, 10.0) * 0.5 * uSun;\n' +
    '  col = mix(col, cc, cl * 0.95);\n' +
    ' }\n' +
    ' col += uSunCol * smoothstep(0.99986, 0.99993, mu) * uSun * (1.0 - cl) * above * 22.0;\n' +
    ' if (uNt > 0.01) {\n' +
    '  vec3 sp = d * 150.0, ce = floor(sp); float r = h13(ce);\n' +
    '  float st = step(0.994, r) * (1.0 - smoothstep(0.06, 0.3, length(fract(sp) - 0.5))) * (0.45 + 0.55 * h13(ce + 7.0)) * (0.75 + 0.25 * sin(uTime * 3.0 + r * 60.0));\n' +
    '  col += vec3(0.9, 0.95, 1.0) * st * uNt * smoothstep(0.02, 0.25, y) * (1.0 - cl) * 1.6;\n' +
    '  float mm = dot(d, uMoonDir); col += vec3(0.85, 0.9, 1.0) * (smoothstep(0.99955, 0.99965, mm) * 2.2 + pow(max(mm, 0.0), 200.0) * 0.25) * uNt * (1.0 - cl * 0.8);\n' +
    ' }\n' +
    ' gl_FragColor = vec4(col, 1.0);\n' +
    ' #include <tonemapping_fragment>\n #include <colorspace_fragment>\n' +
    '}';
  let mat = null, oldMat = null, installed = false, wasOn = null, envScene = null, envMat = null, envRT = null, pm = null, envAt = -99, envKey = null, lastLook = -1;
  const S = { el: 48, az: 0, nt: 0, cov: 0.3 };
  const on = (G) => !!(G && G.profile && G.profile.opt && !Gfx.conf(G.profile.opt).ultra);          // ciel calculé, courbe de tons, reflets : à tous les niveaux sauf Ultra bas (l'ancien réglage « Rendu 2027 » est fondu dans la qualité)
  function skyMat() {
    if (mat) return mat;
    mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false, fog: false });
    mat.color = new THREE.Color(1, 1, 1);          // le reste du jeu teinte le ciel par material.color (pluie, ciel qui évolue) : on garde ce point d'entrée
    return mat;
  }
  /* direction du soleil d'après sa hauteur et sa direction (degrés) */
  function sunDir(el, az, out) { const e = el * D2R, a = AZ0 + az * D2R; return out.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); }
  /* état du ciel de la manche (posé par applyScene et par le ciel qui évolue, 15l-ambiance.js) */
  function state(G) {
    const L = G.look || {}, k = CFG.career.skies.day;
    S.el = L.el != null ? L.el : k.el; S.az = L.az != null ? L.az : k.az; S.nt = L.nt != null ? L.nt : L.night ? 1 : 0; S.cov = L.cov != null ? L.cov : k.cov;
    return S;
  }
  function install(G) {
    if (installed) return; installed = true;
    if (!oldMat) oldMat = G.sky.material;
    const m = skyMat(); m.color.copy(oldMat.color); G.sky.material = m;
    if (G.clouds) G.clouds.visible = false;          // les nuages sont dans le ciel calculé
  }
  function uninstall(G) {
    if (!installed) return; installed = false;
    if (oldMat) { oldMat.color.copy(mat.color); G.sky.material = oldMat; }
    if (G.clouds) G.clouds.visible = true;
    G.renderer.toneMapping = THREE.NoToneMapping; G.renderer.toneMappingExposure = 1;
    Look.setSun(G, null); Look.setEnv(null); if (G.sun.shadow) { G.sun.shadow.intensity = 1; G.sun.shadow.radius = 1; }
    Look.reapply(G);
  }
  /* reflets : le vrai ciel de la manche (avec son soleil et un sol), filtré pour les surfaces lisses ou mates */
  function envBuild(G) {
    const R = G.renderer;
    if (!envScene) {
      envMat = skyMat().clone(); envMat.color = new THREE.Color();
      envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), envMat));
    }
    for (const k in U) { const a = U[k].value, b = envMat.uniforms[k]; if (a && a.copy) b.value.copy(a); else b.value = a; }
    envMat.uniforms.uEnv.value = 1; envMat.uniforms.uOct.value = 3;
    try {
      if (!pm) pm = new THREE.PMREMGenerator(R);
      const rt = pm.fromScene(envScene, 0, 0.1, 100); const old = envRT; envRT = rt; Look.setEnv(rt.texture);
      Amb.envRefresh(G);          // refonte R16 : peinture, vitrage et flaques passent au nouveau reflet avant que l'ancien soit libéré (jeu en pause : Amb.update ne le fait pas ; avant, les voitures restaient sombres après une perte du contexte)
      if (old) old.dispose();
    } catch (e) { Look.setEnv(null); }
  }
  /* chaque image : couleurs et soleil du ciel, lumière, courbe de tons */
  function frame(G, dt) {
    const want = on(G);
    if (want !== wasOn) { wasOn = want; if (want) { install(G); envAt = -99; Look.reapply(G); } else uninstall(G); }
    if (!want) return;
    if (G.sky.material !== mat) { installed = false; install(G); }
    const s = state(G), L = G.look || {}, rain = Weather.rain || 0, lv = Look.level, R = G.renderer;
    const tint = mat.color;
    U.uTop.value.copy(TOP).multiply(tint); U.uHor.value.copy(G.scene.fog.color);
    U.uSunCol.value.copy(G.sun.color);
    sunDir(s.el, s.az, U.uSunDir.value);
    const cov = clamp(s.cov + rain * 0.7, 0, 1), nt = clamp(s.nt, 0, 1);
    U.uCov.value = cov; U.uNt.value = nt; U.uOct.value = lv >= 3 ? 5 : lv >= 2 ? 4 : 3; U.uTime.value = G.time || 0;
    U.uSun.value = (1 - nt) * (1 - 0.85 * rain) * (1 - smoothstep(0.62, 0.97, cov));
    U.uGlow.value = (1 - nt) * (0.12 + 0.5 * (1 - smoothstep(4, 30, s.el))) * (1 - 0.7 * rain);
    const lk = clamp(((L.hemi || 0.78) + (L.sun || 0.62)) / 1.4, 0.12, 1.25) * (1 - 0.82 * nt) * (1 - 0.45 * rain);
    U.uCloudLit.value.copy(WHITE).lerp(G.sun.color, 0.35).multiplyScalar(lk);
    U.uCloudDark.value.copy(U.uHor.value).lerp(U.uTop.value, 0.3).multiplyScalar(0.72 * (1 - 0.35 * rain));
    U.uGround.value.copy(G.hemi.groundColor).multiplyScalar(0.3 * ((L.hemi || 0.78) + (L.sun || 0.62) * 0.6));
    const ws = 0.004 + (Weather.windSpd || 0) * 0.0015, wa = Weather.windX || Weather.windZ ? Math.atan2(Weather.windZ || 0, Weather.windX || 0) : 0.6;
    U.uWind.value.x += Math.cos(wa) * ws * (dt || 0); U.uWind.value.y += Math.sin(wa) * ws * (dt || 0);
    // lumière : le soleil (jamais plus bas que 4°, sinon le sol serait noir), puis la lune quand la nuit tombe
    sunDir(Math.max(4, s.el), s.az, LD); const mk = smoothstep(0.35, 0.65, nt); LD.lerp(MOON, mk).normalize();
    if (LD.distanceToSquared(LD0) > 2e-5) { LD0.copy(LD); Look.setSun(G, LD); }          // par pas d'un quart de degré : les ombres ne frémissent pas quand le ciel évolue
    // courbe de tons : rendu direct (la passe d'image d'Hyper l'applique elle-même), un peu plus d'exposition la nuit
    R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = (1 + 0.18 * nt) * (G._eye || 1);          // _eye : adaptation de l'œil dans les tunnels (15r)
    if (G.sun.shadow) { G.sun.shadow.intensity = 1 - 0.55 * smoothstep(0.55, 0.95, cov) - 0.25 * rain - 0.3 * nt; G.sun.shadow.radius = lv >= 3 ? 2.2 : 1.4; }
    // reflets : refaits au départ, quand le ciel a changé, et au plus toutes les 4 s
    if (lv >= 2) {
      const key = Math.round(s.el) + ':' + Math.round(s.az) + ':' + Math.round(nt * 10) + ':' + Math.round(cov * 10) + ':' + tint.getHexString() + ':' + G.scene.fog.color.getHexString();
      const now = performance.now() / 1000;
      if (key !== envKey && (envAt < 0 || now - envAt > 4 || lv !== lastLook)) { envKey = key; envAt = now; lastLook = lv; envBuild(G); }
    }
  }
  /* nouvelle manche : refaire les reflets tout de suite */
  function scene() { envKey = null; envAt = -99; }
  /* refonte R15 : après une perte du contexte WebGL, les reflets sont refaits tout de suite (même en pause : sinon l'image d'après
     la restauration montrerait des voitures sans reflets) ; le prochain calcul ordinaire vient 4 s plus tard */
  function rebuild(G) { envKey = null; envAt = performance.now() / 1000; if (wasOn && Look.level >= 2) { lastLook = Look.level; envBuild(G); } }
  return { frame, scene, rebuild, on, get mat() { return mat; }, sunDir, U };
})();

/* ---------- branchements ---------- */
{
  const G = Game;
  // ambiance de la manche : hauteur du soleil, nuit, nuages ; le ciel et les nuages prennent leur teinte tout de suite
  // (avant : la ligne qui teintait le ciel était restée dans un commentaire, la teinte n'arrivait qu'avec la météo)
  const oldScene = G.applyScene;
  G.applyScene = function (id) {
    oldScene.call(this, id);
    const k = CFG.career.skies[id] || CFG.career.skies.day;
    Object.assign(this.look, { el: k.el, az: k.az, nt: k.nt, cov: k.cov, id });
    if (this.sky && this.sky.material && this.sky.material.color) this.sky.material.color.setHex(k.tint);
    if (this.clouds) this.clouds.material.color.setHex(k.tint);
    R2.scene(this);
  };
  // chaque image
  const oldRender = G.render;
  let last = 0;
  G.render = function () {
    const now = performance.now() / 1000, dt = last ? Math.min(0.1, now - last) : 0; last = now;
    if (this.sky && this.renderer) R2.frame(this, this.paused ? 0 : dt);
    return oldRender.apply(this, arguments);
  };
}
