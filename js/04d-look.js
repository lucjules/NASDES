'use strict';
/* Garde contre les valeurs infinies ou invalides (NaN). Une seule, sur un seul pixel et selon la carte graphique, suffisait : le halo des lumières l'étalait en gros
   carré noir (ciel de nuit), et les reflets la répandaient sur toutes les voitures, noires avec un halo blanc. Vérifiée sur les bits : isnan() est
   supprimé par certains pilotes. Posée dans les morceaux communs à tous les matériaux, avant la première compilation */
const GARDE = (v, n) => '{ uvec' + n + ' gb = floatBitsToUint(' + v + ') & 0x7f800000u; ' + v + ' = vec' + n + '(' + ['x', 'y', 'z', 'w'].slice(0, n).map((c, i) => 'gb.' + c + ' == 0x7f800000u ? ' + (i === 3 ? '1.0' : '0.0') + ' : clamp(' + v + '.' + c + ', 0.0, ' + (i === 3 ? '1.0' : '400.0') + ')').join(', ') + '); }\n';
{
  const K = THREE.ShaderChunk; K.colorspace_fragment = GARDE('gl_FragColor', 4) + K.colorspace_fragment;
  K.envmap_physical_pars_fragment = K.envmap_physical_pars_fragment.replace(/return (PI \* )?envMapColor/g, (m) => GARDE('envMapColor', 4) + m);          // reflets : une carte contaminée ne noircit plus la voiture
}
/* =====================================================================
   4c. RENDU PLUS RÉALISTE (selon la qualité) : grain procédural des surfaces (asphalte, herbe, terre), ombres portées des voitures,
   reflets sur la peinture (carte d'environnement calculée à partir du ciel). Aucune image : tout est généré.
   Niveau 0 : rien · 1 : grain · 2 : grain + ombres + reflets
   ===================================================================== */
const WET = { uWet: { value: 0 }, uWetR: { value: 0 }, uEnv: { value: null }, tTrk: { value: null }, uWetA: { value: 0 } };          // humidité de la piste et reflets (partagés par les matériaux du décor)
const MATU = { uMat: { value: 0 }, uMatRel: { value: 0 }, tMat: { value: null }, uMatMean: { value: new THREE.Vector4(0.3840, 0.5218, 0.6210, 0.4964) } };          // matières (plan 2027, lot 4 : 15zn-matieres.js)
const Look = (() => {
  let level = -1, env = null, envBase = null, paintStd = null, shadowsOn = false, shHi = false;
  /* grain : bruit en coordonnées monde dans le shader des matériaux du décor (pas de coordonnées de texture nécessaires) */
  function grain(mat) {
    if (mat.userData.grain) return; mat.userData.grain = true; mat.userData.uGrain = { value: 1 }; mat.userData.uRelief = { value: 0 };
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uGrain = mat.userData.uGrain; sh.uniforms.uRelief = mat.userData.uRelief; sh.uniforms.uWet = WET.uWet; sh.uniforms.uWetR = WET.uWetR; sh.uniforms.uEnv = WET.uEnv; sh.uniforms.tTrk = WET.tTrk; sh.uniforms.uWetA = WET.uWetA; sh.uniforms.uMat = MATU.uMat; sh.uniforms.uMatRel = MATU.uMatRel; sh.uniforms.tMat = MATU.tMat; sh.uniforms.uMatMean = MATU.uMatMean;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aTk; varying vec2 vTk; varying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTk = aTk; vWP = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTk; uniform sampler2D tTrk; uniform float uWetA; float wL;\nvarying vec3 vWP; uniform float uGrain; uniform float uRelief; uniform float uWet; uniform float uWetR; uniform samplerCube uEnv; uniform float uMat; uniform float uMatRel; uniform sampler2D tMat; uniform vec4 uMatMean; float mH;\nfloat h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\nfloat vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }')
        .replace('#include <color_fragment>', '#include <color_fragment>\nwL = uWet; float wV = uWet; if (uWet > 0.0 && vTk.x > 0.5) { float wq = 1.0 - texture2D(tTrk, vec2(vTk.x - 1.0, vTk.y)).b; wL *= wq; wV = (1.0 - exp(-6.0 * wL)) * wq; }\nif (uGrain > 0.0 && uMat < 0.5) { float g = h21(floor(vWP.xz * 6.0)) * 0.5 + vn(vWP.xz * 0.7) * 0.35 + vn(vWP.xz * 0.06) * 0.15; diffuseColor.rgb *= mix(1.0, 0.86 + 0.26 * g, min(uGrain, 1.0)); if (uGrain > 1.0) diffuseColor.rgb *= 0.94 + 0.12 * h21(floor(vWP.xz * 22.0)); }\n' + GRASS + MATFX + GRAVIER)
        .replace('#include <normal_fragment_maps>', RELIEF + MATREL)
        .replace('#include <opaque_fragment>', WETFX + '\n#include <opaque_fragment>\nif (uWetA > 0.0 && vTk.x > 0.5) gl_FragColor.a = clamp(wL / max(uWet, 0.01), 0.0, 1.0);');
    };
    mat.needsUpdate = true;
  }
  /* herbe : touffes plus claires ou plus sombres, brins allongés près de la caméra, un peu de jaune par endroits (avant : un vert uni, sans relief ni brins).
     Ne touche que les surfaces nettement vertes, et ni la chaussée (vTk : une peinture verte n'est pas de l'herbe) ni les parois (gUp : un siège, un bandeau ou un camion vert non plus) ; s'efface au loin pour ne pas scintiller. En Hyper Max, les brins sont plus marqués */
  const GRASS = 'float gUp = vTk.x > 0.5 ? 0.0 : smoothstep(0.3, 0.55, abs(inverseTransformDirection(normalize(vNormal), viewMatrix).y));\nif (uGrain > 0.0) { float gm = gUp * clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 7.0 - 0.25, 0.0, 1.0); if (gm > 0.0) {\n' +
    '  float dc = length(vWP - cameraPosition), fd = 1.0 - smoothstep(18.0, 95.0, dc), cl = vn(vWP.xz * 0.23 + 3.1), cl2 = vn(vWP.xz * 1.1 + 9.7);\n' +
    '  vec2 bp = vec2(vWP.x * 11.0 + vn(vWP.xz * 1.7) * 5.0, vWP.z * 11.0 + vn(vWP.zx * 1.9) * 5.0); float bl = h21(floor(bp)) * 0.6 + vn(bp * 0.5) * 0.4;\n' +
    '  float t = (cl - 0.5) * 0.26 + (cl2 - 0.5) * 0.12 + (bl - 0.5) * 0.34 * fd * min(uGrain, 1.3);\n' +
    '  diffuseColor.rgb *= 1.0 + t * gm; diffuseColor.r += max(0.0, cl - 0.62) * 0.07 * gm; } }';
  /* Hyper Max : relief généré (granulat ; les fissures et les reprises d'enrobé suivent la piste : 15zn-matieres.js) en perturbant la normale d'après un bruit en coordonnées monde (pas de texture) */
  /* relief fin (Hyper et Hyper Max) : bruits lisses seulement, effacés quand un pixel couvre leur maille. Un bruit en marches (h21(floor(…))) y semait des points noirs sur toute la piste et l'herbe */
  const RELIEF = '#include <normal_fragment_maps>\nif (uRelief > 0.0) { float fp = max(length(dFdx(vWP.xz)), length(dFdy(vWP.xz))); float hg = vn(vWP.xz * 9.0) * 0.55 * (1.0 - smoothstep(0.25, 0.7, fp * 9.0)) + vn(vWP.xz * 30.0) * 0.12 * (1.0 - smoothstep(0.25, 0.7, fp * 30.0)) + vn(vWP.xz * 2.2) * 0.15;\n  vec3 sp = -vViewPosition, dpx = dFdx(sp), dpy = dFdy(sp); float dhx = dFdx(hg), dhy = dFdy(hg); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);\n  vec3 gr = sign(det) * (dhx * r1 + dhy * r2), nb = abs(det) * normal - uRelief * (1.0 - 0.75 * wL) * 0.06 * gr; float nd = dot(nb, nb); if (nd > 1e-24) normal = nb * inversesqrt(nd); }';          // l'eau lisse le relief ; finitions 5 : det nul (normale du sommet perpendiculaire à la face) -> normalize(0) = NaN, que le cube de reflets (demi-flottants) étalait sur toute la carrosserie : voitures noires
  /* wL : humidité ici ; wV : ce que l'œil en voit (un film d'eau suffit à mouiller l'asphalte, mais chaque passage de voiture le ternit : la bande se voit tôt).
     La chaussée mouillée renvoie un peu de ciel en vue rasante, la partie sèche reste mate.
     Flaques (pu) : aux bords de la piste, de forme irrégulière ; elles rétrécissent en séchant (avant : 34 ovales posés par-dessus les lignes). Sur la chaussée (vTk, posé par 04-world.js), la carte de la piste (canal bleu, 15zn-matieres.js) dit ce qui a déjà séché.
     uWetA : en Hyper Max, l'humidité va dans l'opacité de l'image, pour que les reflets s'arrêtent à la partie sèche (15l-ambiance.js) */
  /* piste mouillée : tout le décor fonce un peu ; en Hyper Max, les surfaces horizontales grises (asphalte, béton) reflètent la scène (cube de reflets) */
  /* matières (Rendu 2027, Moyen et plus ; 15zn-matieres.js) : la matière se reconnaît à sa couleur (vert : herbe ; chaud : terre, sable ;
     gris sombre : asphalte ; gris clair : béton, murs, rochers, neige ; les peintures vives ne sont pas touchées).
     Texture de détail lue en coordonnées du monde : vue de dessus pour le sol, de côté pour les murs ; deux lectures tournées l'une par
     rapport à l'autre, mêlées selon un motif de 20 m, pour qu'aucune répétition ne se voie ; taches de 40 m (réparations, usure).
     Herbe : ramenée vers un vert naturel (avant : un vert vif qui tirait sur le bleu), plaques plus sèches, bandes de tonte sur le plat (effacées au-delà de 110 à 280 m : vues de loin, elles faisaient des rayures sur tout le pays). (les pentes rocheuses du terrain sont posées à sa construction, 05h-tracks3.js). mH : relief de la matière (lu plus bas, en Haut et plus) */
  const MATFX = '\nmH = 0.0;\nif (uMat > 0.0) {\n' +
    '  vec3 mc = diffuseColor.rgb; float mx = max(mc.r, max(mc.g, mc.b)), mn = min(mc.r, min(mc.g, mc.b)), msat = (mx - mn) / max(mx, 1e-3), mlum = dot(mc, vec3(0.2126, 0.7152, 0.0722));\n' +
    '  vec3 mwn = inverseTransformDirection(normalize(vNormal), viewMatrix); float mup = abs(mwn.y), mtop = smoothstep(0.55, 0.8, mup), mdc = length(vWP - cameraPosition), mnear = 1.0 - smoothstep(90.0, 260.0, mdc);\n' +
    '  float wG = gUp * clamp((mc.g - max(mc.r, mc.b)) / max(mx, 1e-3) * 4.0 - 0.3, 0.0, 1.0);\n' +
    '  float wD = clamp((mc.r - mc.b) / max(mx, 1e-3) * 2.2 - 0.6, 0.0, 1.0) * (1.0 - wG) * smoothstep(0.2, 0.35, mc.g / max(mc.r, 1e-3)) * (1.0 - smoothstep(0.35, 0.55, mlum) * smoothstep(0.8, 0.9, msat));\n' +
    '  float wGr = (1.0 - wG) * (1.0 - wD) * (1.0 - smoothstep(0.45, 0.7, msat)), wA = wGr * (1.0 - smoothstep(0.13, 0.2, mlum)), wC = wGr - wA;\n' +
    '  vec2 mP = vWP.xz, mS = mix(vWP.xy, vWP.zy, step(abs(mwn.z), abs(mwn.x)));\n' +
    '  float mwb = smoothstep(0.3, 0.7, vn(mP * 0.05 + 17.0));\n' +
    '  vec4 ta = texture2D(tMat, mP * 0.5), tb = texture2D(tMat, vec2(0.8253 * mP.x - 0.5646 * mP.y, 0.5646 * mP.x + 0.8253 * mP.y) * 0.4262 + 0.37);\n' +
    '  vec4 tt = uMatMean + (mix(ta, tb, mwb) - uMatMean) / sqrt(mwb * mwb + (1.0 - mwb) * (1.0 - mwb));\n' +
    '  vec4 mt = mix(texture2D(tMat, mS * 0.5 + 0.5), tt, mtop) - uMatMean; float mbig = texture2D(tMat, mP * 0.026 + 0.11).g - uMatMean.g;\n' +
    '  float bl = 1.0 - smoothstep(12.0, 60.0, mdc);\n' +
    '  float mk = 1.0 + wA * (0.75 * mt.r + 0.3 * mt.b + 0.45 * mbig) + wC * (0.45 * mt.b + 0.06 * mt.r + 0.25 * mbig) + wD * (0.85 * mt.g + 0.5 * mt.r + 0.3 * mbig) + wG * (0.6 * mt.a * bl * mtop + 0.7 * mt.g);\n' +
    '  float mmow = smoothstep(-0.25, 0.25, sin(dot(vWP.xz, vec2(0.6, 0.8)) * 0.42)) - 0.5;\n' +
    '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(mlum) * mix(vec3(0.72, 1.17, 0.3), vec3(1.2, 1.0, 0.5), smoothstep(0.02, 0.2, mbig)), wG * 0.62);\n' +
    '  diffuseColor.rgb *= mix(1.0, max(mk, 0.25), mnear) * (1.0 + wG * (0.9 * mbig + 0.3 * mmow * smoothstep(0.96, 0.995, mup) * (1.0 - smoothstep(110.0, 280.0, mdc))));\n' +
    '  mH = (wA * 0.006 * mt.r + wC * 0.008 * mt.b + wD * 0.02 * mt.g + wG * 0.012 * mt.a * mtop) * (1.0 - smoothstep(25.0, 70.0, mdc));\n' +
    '}';
  /* gravier des bacs (lot 12) : sillons du râteau le long de la piste, cailloux de près, creux et bosses, quelques traces de roues qui le traversent (avant : une nappe beige unie) */
  const GRAVIER = '\nif (vTk.x < -5.0) { float gl = -vTk.x, gs = vTk.y, gpx = fwidth(gl), gp2 = max(length(dFdx(vWP.xz)), length(dFdy(vWP.xz))), gw = (vn(vec2(gs * 0.13, gl * 0.35)) - 0.5) * 0.9, gn = 1.0 - smoothstep(0.03, 0.09, gp2);\n' +
    '  float ra = sin((gl + gw) * 15.0) * (1.0 - smoothstep(0.08, 0.22, gpx)), lo = vn(vWP.xz * 0.33 + 7.0) - 0.5, pb = (h21(floor(vWP.xz * 12.0)) - 0.5) * gn, gk = floor(gs / 46.0), gz = (h21(vec2(gk, 5.0)) - 0.5) * 30.0, gt = (fract(gs / 46.0) - 0.5) * 46.0 - gz * 0.4 - (gl - 20.0) * (1.4 + 2.2 * h21(vec2(gk, 9.0)));\n' +
    '  float tr = step(0.45, h21(vec2(gk, 2.0))) * (1.0 - smoothstep(0.12, 0.3 + gpx * 2.0, abs(abs(gt) - 1.6))) * (1.0 - smoothstep(0.3, 0.9, gpx));\n' +
    '  diffuseColor.rgb *= (1.0 + 0.15 * ra * (1.0 - tr) + 0.24 * lo + 0.34 * pb) * (1.0 - 0.24 * tr); mH += (0.03 * ra * (1.0 - tr) - 0.03 * tr + 0.012 * pb) * (1.0 - smoothstep(20.0, 60.0, length(vWP - cameraPosition))); }\n';
  const MATREL = '\nif (uMatRel > 0.0 && uMat > 0.0) { vec3 msp = -vViewPosition, mpx = dFdx(msp), mpy = dFdy(msp); float mhx = dFdx(mH), mhy = dFdy(mH); vec3 mr1 = cross(mpy, normal), mr2 = cross(normal, mpx); float mdet = dot(mpx, mr1);\n' +
    '  vec3 mgr = sign(mdet) * (mhx * mr1 + mhy * mr2), mnb = abs(mdet) * normal - uMatRel * (1.0 - 0.7 * wL) * mgr; float mnd = dot(mnb, mnb); if (mnd > 1e-24) normal = mnb * inversesqrt(mnd); }';          // même garde que RELIEF (NaN)
  const WETFX = 'if (uWet > 0.0) { float sat = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); outgoingLight *= 1.0 - 0.28 * wV * (1.0 - 0.6 * clamp(sat * 4.0, 0.0, 1.0));\n' +
    '#ifdef USE_FOG\n  if (vTk.x > 0.5) { vec3 gv = normalize(cameraPosition - vWP); float gz = 1.0 - clamp(gv.y, 0.0, 1.0); outgoingLight += fogColor * wV * (0.055 + 0.42 * gz * gz * gz) * (0.65 + 0.4 * vn(vWP.xz * 0.35) + 0.3 * vn(vWP.xz * 1.7));\n    float ta = texture2D(tTrk, vec2(vTk.x - 1.0, vTk.y)).a, pu = ta > 0.68 ? smoothstep(0.25, 0.6, (1.0 - ta) * 3.19 + 0.16 * (vn(vWP.xz * 1.1) - 0.5)) * smoothstep(0.3, 0.6, wL) : 0.0; outgoingLight = mix(outgoingLight, fogColor * 0.9, pu * (0.35 + 0.55 * gz * gz * gz)); }\n#endif\n' +
    '  if (uWetR > 0.0) { vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix); float up = smoothstep(0.82, 0.97, wn.y) * (1.0 - clamp(sat * 5.0, 0.0, 1.0)); if (up > 0.0) { vec3 rv = reflect(normalize(vWP - cameraPosition), wn); vec3 rc = textureCube(uEnv, rv).rgb; float fr = 0.25 + 0.75 * pow(1.0 - max(dot(-normalize(vWP - cameraPosition), wn), 0.0), 4.0); outgoingLight = mix(outgoingLight, rc, up * uWetR * (wL / uWet) * fr); } } }';
  /* carte d'environnement : ciel en dégradé + sol vert, filtrée pour des reflets doux */
  function envMap(renderer) {
    if (env) return env; if (envBase) { env = envBase; return env; }
    const sc = new THREE.Scene(), g = new THREE.SphereGeometry(50, 24, 12), cols = [], p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; const c = y > 0 ? new THREE.Color(0xcfe9f7).lerp(new THREE.Color(0x4a9be0), Math.pow(y, 0.6)) : new THREE.Color(0x3a8f4f).lerp(new THREE.Color(0x24502e), -y); cols.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff6dd })); sun.position.set(-25, 38, 18); sc.add(sun);
    if (!envBase) { try { const pm = new THREE.PMREMGenerator(renderer); envBase = pm.fromScene(sc, 0.03).texture; pm.dispose(); } catch (e) { envBase = null; } }
    env = envBase; return env;
  }
  /* applique le niveau : l = 0, 1, 2 */
  function apply(G, l) {
    /* ombres fines (carte 2048, le décor projette aussi ses ombres) : Hyper et plus, et Très haut (finitions : GFX_LV.sh) */
    const hi = l >= 3 || !!(G.profile && G.profile.opt && typeof Gfx !== 'undefined' && Gfx.conf(G.profile.opt).sh >= 3);
    if (G.fond || (l === level && hi === shHi)) return; level = l;          // derrière un menu, rien de tout cela ne se voit : fait au lancement (Game.startRace)
     shHi = hi;
    const world = []; G.envGroup.traverse((o) => { if (o.isMesh && o.material && o.material.vertexColors && !o.material.map && !o.userData.plain) world.push(o); });
    for (const o of world) { grain(o.material); const u = o.material.userData; if (u.uGrain) u.uGrain.value = l >= 4 ? 1.25 : l >= 1 ? 1 : 0; if (u.uRelief) u.uRelief.value = l >= 4 ? 1 : 0; o.receiveShadow = l >= 2; o.castShadow = hi; }
    // ombres portées (qualité haute)
    const R = G.renderer, sun = G.sun; shadowsOn = l >= 2;
    R.shadowMap.enabled = shadowsOn; R.shadowMap.type = THREE.PCFShadowMap; sun.castShadow = shadowsOn;
    if (shadowsOn) { const ms = l >= 4 ? 4096 : hi ? 2048 : 1024, ext = hi ? 115 : 70; if (sun.shadow.mapSize.x !== ms && sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } sun.shadow.mapSize.set(ms, ms); const c = sun.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = 10; c.far = 700; c.updateProjectionMatrix(); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; if (!sun.target.parent) G.scene.add(sun.target); }
    // reflets de la peinture (qualité haute)
    if (l >= 2 && !paintStd) { paintStd = CarFinish.patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.28, roughness: 0.36, envMap: envMap(R), envMapIntensity: 0.9 })); }          // R12 : matières par sommet (05n-finition.js)
    if (paintStd) { const cc = l >= 2 ? 1 : 0; if (paintStd.clearcoat !== cc) { paintStd.clearcoat = cc; paintStd.clearcoatRoughness = 0.05; paintStd.metalness = cc ? 0.2 : 0.28; paintStd.roughness = cc ? 0.44 : 0.36; } }          // Rendu 2027 : vernis sur la peinture (couche brillante par-dessus une base plus douce)
    const cm = l >= 2 && paintStd ? paintStd : l >= 1 ? CarFinish.midMat(R) : carMat; CarFinish.env(env || envMap(R));          // R12 : Moyen a la peinture à reflets
    for (const c of G.cars.concat(PaceCar.car ? [PaceCar.car] : [])) { c.bodyMesh.material = cm; c.bodyMesh.castShadow = shadowsOn; }
    G.blobs.visible = !shadowsOn;
    if (typeof Mat !== 'undefined') Mat.apply(G, l);          // matières du décor (15zn-matieres.js)
    G.scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
  }
  /* le soleil suit le joueur pour que la carte d'ombres (petite) couvre la zone utile ;
     le centre avance par pas d'un texel de la carte d'ombres (dans le plan du soleil) : les bords des ombres ne « grouillent » plus en roulant */
  const SD = new THREE.Vector3(250, -400, -180).normalize(), SX = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SD.clone().negate()).normalize(), SY = new THREE.Vector3().crossVectors(SD.clone().negate(), SX), SC = new THREE.Vector3();
  const SOFF0 = new THREE.Vector3(-250, 400, 180), SOFF = SOFF0.clone(), UPV = new THREE.Vector3(0, 1, 0);
  /* direction du soleil (Rendu 2027 : selon l'heure de la manche) ; null : la direction d'origine */
  function setSun(G, d) {
    if (d) SOFF.copy(d).normalize().multiplyScalar(SOFF0.length()); else SOFF.copy(SOFF0);
    SD.copy(SOFF).negate().normalize(); SX.crossVectors(UPV, SOFF).normalize(); SY.crossVectors(SOFF, SX).normalize();
    if (G && G.sun && !shadowsOn) { G.sun.position.copy(G.sun.target.position).add(SOFF); G.sun.updateMatrixWorld(); }
  }
  /* reflets : une autre carte d'environnement (Rendu 2027 : le ciel de la manche) ; null : le ciel fixe d'origine */
  function setEnv(t) { env = t || envBase; if (typeof CarFinish !== 'undefined') CarFinish.env(env); }
  function update(G) {
    if (!shadowsOn) return; const p = Podium.scene ? Podium.focus : Replay.on.v && Replay.P.fcar || G.player, sun = G.sun, cam = G.camera, c = sun.shadow.camera;
    const k = Podium.scene ? 1 : 0.6, fx = cam.position.x + (p.x - cam.position.x) * k, fz = cam.position.z + (p.z - cam.position.z) * k;
    const tx = (c.right - c.left) / sun.shadow.mapSize.x; SC.set(fx, 0, fz);
    const u = SC.dot(SX), v = SC.dot(SY); SC.addScaledVector(SX, Math.round(u / tx) * tx - u).addScaledVector(SY, Math.round(v / tx) * tx - v);
    sun.position.set(SC.x + SOFF.x, SC.y + SOFF.y, SC.z + SOFF.z); sun.target.position.copy(SC); sun.target.updateMatrixWorld();
  }
  const reapply = (G) => { const l = level; level = -1; apply(G, l); };
  /* refonte R15 : après une perte du contexte WebGL, la carte d'environnement (calculée sur la carte graphique) est vide : on la refait
     et on la remet partout où l'ancienne servait */
  function regen(G) {
    if (!envBase) return; const old = envBase, cur = env; envBase = null; env = null; envMap(G.renderer); if (cur && cur !== old) env = cur;
    if (paintStd && paintStd.envMap === old) { paintStd.envMap = envBase; paintStd.needsUpdate = true; }
    G.scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.envMap === old) { m.envMap = envBase; m.needsUpdate = true; } });
    if (typeof CarFinish !== 'undefined') CarFinish.env(env); old.dispose();
  }
  return { apply, update, reapply, regen, setSun, setEnv, get level() { return level; }, get paint() { return paintStd; }, envMap };
})();
