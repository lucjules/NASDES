'use strict';
/* =====================================================================
   15zn. MATIÈRES ET ÉTAT DE LA PISTE (plan 2027, lot 4)
   1. Matières : une texture de détail calculée une fois par la carte graphique au premier affichage (rien à télécharger),
      répétable sans raccord, lue en coordonnées du monde par le shader du décor (MATFX dans 04d-look.js) :
        R : granulats de l'asphalte (cailloux d'un centimètre ; avant, 3 cm et des joints noirs : un dallage, vu du nez ou d'un kart)       G : mottes (terre, sable, herbe rase)
        B : taches et fissures (béton, murs, rochers)        A : brins d'herbe
      Le shader reconnaît la matière à sa couleur et mêle deux lectures tournées l'une par rapport à l'autre :
      aucun motif ne se répète à vue. Moyen et plus, avec le Rendu 2027 ; relief éclairé par le soleil en Haut et plus.
   2. État de la piste : une carte par circuit, dans les coordonnées de la piste (distance × position en travers) :
        gomme : la trajectoire est déjà marquée au départ (essais), elle fonce et accroche plus à mesure que les voitures passent ;
        gravillons : rejetés à l'extérieur des virages, à côté de la trajectoire ; les voitures qui y roulent les balaient.
      La même carte sert à l'image et à la physique : la gomme donne jusqu'à 3 % d'adhérence (sur le sec ; sous la pluie, la
      trajectoire gommée glisse au contraire), les gravillons en retirent jusqu'à 6 %. Toutes les voitures, IA comprises.
      3. eau : après l'averse, chaque passage chasse l'eau sous les roues ; une bande sèche naît sur la trajectoire et s'élargit, le reste
        sèche par plaques, le bas des virages relevés en dernier. La pluie remouille tout. Humidité ici = Weather.wet × (1 − séché).
      Elle repart de l'état « après les essais » à chaque course. La physique est la même à tous les niveaux graphiques.
   ===================================================================== */
const Mat = (() => {
  let rt = null;
  const GEN = 'varying vec2 vUv;\n' +
    'float hp(vec2 i, vec2 P, float s) { i = mod(i, P); return fract(sin(dot(i + s * 1.618, vec2(127.1, 311.7))) * 43758.5453); }\n' +
    'float vnP(vec2 p, vec2 P, float s) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hp(i, P, s), hp(i + vec2(1.0, 0.0), P, s), f.x), mix(hp(i + vec2(0.0, 1.0), P, s), hp(i + vec2(1.0, 1.0), P, s), f.x), f.y); }\n' +
    'float fbmP(vec2 u, vec2 P, float s, int oct) { float a = 0.5, sum = 0.0, n = 0.0; for (int o = 0; o < 6; o++) { if (o >= oct) break; sum += a * vnP(u * P, P, s + float(o) * 7.0); n += a; P *= 2.0; a *= 0.5; } return sum / n; }\n' +
    'vec2 worley(vec2 u, float C, float s) { vec2 p = u * C, i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0, id = 0.0;\n' +
    ' for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), c = i + g; vec2 o = vec2(hp(c, vec2(C), s), hp(c, vec2(C), s + 13.0)); vec2 r = g + o - f; float d = dot(r, r);\n' +
    '  if (d < d1) { d2 = d1; d1 = d; id = hp(c, vec2(C), s + 29.0); } else if (d < d2) d2 = d; }\n' +
    ' return vec2(sqrt(d2) - sqrt(d1), id); }\n' +
    'void main() {\n vec2 u = vUv;\n' +
    ' vec2 w = worley(u, 150.0, 1.0); float st = smoothstep(0.03, 0.14, w.x);\n' +
    ' vec2 w2 = worley(u, 330.0, 5.0); float st2 = smoothstep(0.03, 0.12, w2.x);\n' +
    ' float R = 0.42 + 0.34 * (w.y - 0.5) * st - 0.12 * (1.0 - st) + 0.14 * (w2.y - 0.5) * st2 - 0.05 * (1.0 - st2) + 0.12 * (fbmP(u, vec2(96.0), 3.0, 3) - 0.5);\n' +
    ' float G = fbmP(u, vec2(6.0), 11.0, 6);\n' +
    ' float rid = 1.0 - abs(2.0 * fbmP(u, vec2(4.0), 23.0, 5) - 1.0);\n' +
    ' float B = 0.25 + 0.6 * fbmP(u, vec2(3.0), 17.0, 5) + 0.15 * fbmP(u, vec2(48.0), 19.0, 3) - 0.22 * smoothstep(0.975, 0.995, rid);\n' +
    ' float A = 0.55 * vnP(u * vec2(150.0, 22.0), vec2(150.0, 22.0), 31.0) + 0.45 * vnP(u * vec2(22.0, 150.0), vec2(22.0, 150.0), 37.0);\n' +
    ' A = 0.7 * A + 0.3 * fbmP(u, vec2(40.0), 41.0, 3);\n' +
    ' gl_FragColor = vec4(clamp(vec4(R, G, B, A), 0.0, 1.0));\n}';
  /* la texture est calculée une seule fois, au premier besoin ; sa moyenne (par canal) sert de point neutre au shader :
     au loin, quand la texture se fond en sa moyenne, la couleur du décor est exactement celle d'avant */
  function texture(renderer) {
    if (rt && rt.texture.anisotropy === AnisoTex.n) return rt.texture;
    if (rt) rt.dispose();          // refonte R15 : autre niveau, autre filtrage (réglé à la création de la cible)
    const N = Gfx.touch() ? 512 : 1024;
    rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    rt.texture.anisotropy = AnisoTex.n;          // refonte R15 : selon le niveau (avant : 8 au plus, à tous les niveaux)
    draw(renderer); return rt.texture;
  }
  /* calcul de la texture sur la carte graphique ; refonte R15 : refait après une perte du contexte (regen) */
  function draw(renderer) {
    const N = rt.width;
    const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: GEN, depthTest: false, depthWrite: false, toneMapped: false });
    const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), old = renderer.getRenderTarget();
    renderer.setRenderTarget(rt); renderer.render(sc, cam);
    renderer.setRenderTarget(old);
    moyenne(renderer, sc, q, cam); m.dispose(); q.geometry.dispose();
  }
  /* moyenne de chaque canal. La valeur de départ (MATU, 04d-look.js) est celle mesurée une fois pour toutes ; la vraie arrive quelques images plus tard, lue sur une
     réduction de 32 × 32 sans attendre la carte graphique. Avant : 128 lectures d'affilée, qui bloquaient le premier lancement d'une course */
  function moyenne(renderer, sc, q, cam) {
    if (!renderer.readRenderTargetPixelsAsync) return;
    const n = 32, small = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false }), old = renderer.getRenderTarget(), px = new Uint8Array(n * n * 4), m0 = q.material;
    q.material = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture } }, vertexShader: m0.vertexShader, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = texture2D(t, vUv); }', depthTest: false, depthWrite: false, toneMapped: false });
    renderer.setRenderTarget(small); renderer.render(sc, cam); renderer.setRenderTarget(old); q.material.dispose(); q.material = m0;
    renderer.readRenderTargetPixelsAsync(small, 0, 0, n, n, px).then(() => {
      const s = [0, 0, 0, 0]; for (let i = 0; i < px.length; i++) s[i & 3] += px[i]; const k = 1 / (n * n * 255);
      if (s[0] + s[1] > 0) MATU.uMatMean.value.set(s[0] * k, s[1] * k, s[2] * k, s[3] * k);
    }).catch(() => {}).finally(() => small.dispose());
  }
  const regen = (renderer) => { if (rt) draw(renderer); };
  /* appelé par Look.apply à chaque changement de niveau ou du réglage Rendu 2027 */
  function apply(G, l) {
    const on = l >= 1;
    MATU.uMat.value = on ? 1 : 0; MATU.uMatRel.value = on && l >= 2 ? (l >= 4 ? 1 : 0.7) : 0;
    if (on && !(G.fond && !MATU.tMat.value) && (!MATU.tMat.value || MATU.tMat.value.anisotropy !== AnisoTex.n)) MATU.tMat.value = texture(G.renderer);
  }
  return { apply, texture, regen };
})();

const TrackState = (() => {
  const NL = 16;                       // cases en travers de la piste
  let ns = 0, ds = 2, hw = 6, cw = 0.75, Ab = null, Rb = null, Mb = null, Db = null, Eb = null, K = null, Cb = null, cushBuild = 0.55, wetOn = false, row = 0, best = 0,  tex = null, mesh = null, key = '', dirty = false, upT = 0;          // Cb : cushion de terre (bande meuble en haut des virages)
  const F = {}, Fa = {}, Fb = {};
  /* lissage circulaire (moyenne glissante sur ±h cases) */
  function box(A, h) {
    const n = A.length, out = new Float32Array(n); h = Math.max(1, Math.round(h)); let acc = 0;
    for (let j = -h; j <= h; j++) acc += A[((j % n) + n) % n];
    for (let i = 0; i < n; i++) { out[i] = acc / (2 * h + 1); acc += A[(i + h + 1) % n] - A[((i - h) % n + n) % n]; }
    return out;
  }
  /* courbure vers la gauche (1/m) et trajectoire de référence : à l'extérieur avant le virage, à la corde au milieu, à l'extérieur en sortie */
  function geometry() {
    K = new Float32Array(ns); const h = 4;
    for (let i = 0; i < ns; i++) {
      const s = i * ds; Track.frame(s, F); Track.frame(s + h, Fa); Track.frame(s - h, Fb);
      K[i] = ((Fa.x - 2 * F.x + Fb.x) * F.lx + (Fa.z - 2 * F.z + Fb.z) * F.lz) / (h * h);
    }
    const Kn = box(box(K, 15 / ds), 15 / ds), Kw = box(box(K, 60 / ds), 60 / ds), L = new Float32Array(ns);
    for (let i = 0; i < ns; i++) L[i] = clamp((1.5 * Kn[i] - Kw[i]) / Math.max(Math.abs(Kn[i]), Math.abs(Kw[i]), 1 / 300), -1, 1);
    const line = box(L, 8 / ds); for (let i = 0; i < ns; i++) line[i] *= Math.max(0, hw - 1.5);
    K = Kn; return line;
  }
  /* état « après les essais » : trajectoire gommée (plus dans les virages), gravillons à l'extérieur des virages et le long des bords */
  function reset(G) {
    const T = Track.total; ds = Math.max(2, T / 2048); ns = Math.max(8, Math.ceil(T / ds)); ds = T / ns; hw = Track.HW; cw = 2 * hw / NL;
    Rb = new Float32Array(ns * NL); Mb = new Float32Array(ns * NL); Db = new Float32Array(ns * NL); Cb = Track.dirt ? new Float32Array(ns * NL) : null; cushBuild = 0.55; wetOn = false; row = 0; best = 0; soak(); abris();
    const line = geometry();
    if (typeof Line !== 'undefined') { Line.ensure(); for (let i = 0; i < ns; i++) line[i] = Line.latAt(i * ds); }          // lot 7 : la gomme suit la vraie ligne de course
    for (let i = 0; i < ns; i++) {
      const c = clamp(Math.abs(K[i]) * 140, 0, 1), out = K[i] >= 0 ? -1 : 1;
      for (let j = 0; j < NL; j++) {
        const lat = -hw + (j + 0.5) * cw, d = lat - line[i], k = i * NL + j;
        Rb[k] = 0.06 + 0.42 * (0.65 + 0.35 * c) * Math.exp(-(d * d) / (1.3 * 1.3));
        Mb[k] = 0.3 * c * clamp((out * d - 2.4) / 2.2, 0, 1) + 0.12 * clamp(1 - (hw - Math.abs(lat)) / 1.2, 0, 1);
        /* cushion (terre) : la terre repoussée s'accumule en haut du virage, côté extérieur (lat négatif sur un ovale
           qui tourne à gauche) ; bande meuble d'environ 3 m, plus forte au cœur du virage, absente en ligne droite.
           Elle se voit (Mb : bande sombre et motteuse) et elle accroche (gripAt), au prix d'un peu de traînée. */
        if (Cb) { const ctr = out * (hw - 1.9); Cb[k] = c * Math.exp(-((lat - ctr) * (lat - ctr)) / (1.5 * 1.5)); Mb[k] = Math.max(Mb[k], 0.8 * Cb[k]); }
      }
    }
    if (!tex || tex.image.height !== ns) { if (tex) tex.dispose(); tex = new THREE.DataTexture(new Uint8Array(NL * ns * 4), NL, ns, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping; }
    Ab = null; if (Track.def.mixed) { Ab = new Uint8Array(ns); for (let i = 0; i < ns; i++) Ab[i] = Track.dirtAt(i * ds) ? 0 : 255; }          // rallycross : ni joints ni reprises d'asphalte sur les portions de terre
    flaques(); upload(); key = Track.id + ':' + T;
    buildMesh(G);
  }
  /* salle ouverte sur dehors (05sd-serre-hangar.js) : la piste sous le toit ne reçoit pas la pluie ; les roues y ramènent un peu d'eau sur les dix premiers mètres.
     Hb : part sèche garantie de chaque rangée ; Weather.dry en tient compte dès le départ, donc le choix des gommes aussi */
  let Hb = null;
  function abris() {
    Hb = null; const S = Track.def.salle; if (!S || !S.porte) { Weather.dry = 0; return; } Hb = new Float32Array(ns); let n = 0;
    for (let i = 0; i < ns; i++) { Track.frame(i * ds, F); const p = Salles.prof(F.x); Hb[i] = p <= 0 ? 0 : 0.55 + 0.45 * smooth01(p / 10); n += Hb[i]; }
    Weather.dry = n / ns; for (let i = 0; i < ns; i++) Db.fill(Hb[i], i * NL, (i + 1) * NL);
  }
  /* vitesse à laquelle chaque case sèche seule : par plaques, plus lentement en bas du dévers, où l'eau descend */
  function soak() {
    Eb = new Float32Array(ns * NL); const rng = mulberry32((Track.total * 977) | 0), n1 = Math.max(4, Math.round(Track.total / 45)), G1 = new Float32Array(n1 * 5); for (let i = 0; i < G1.length; i++) G1[i] = rng();
    for (let i = 0; i < ns; i++) {
      Track.frame(i * ds, F); const x = i / ns * n1, x0 = Math.floor(x), fx = smooth01(x - x0), sl = Track.heightAt(F.bank || 0, hw) - Track.heightAt(F.bank || 0, -hw);
      for (let j = 0; j < NL; j++) {
        const y = j / (NL - 1) * 3.999, y0 = Math.floor(y), fy = smooth01(y - y0), g = (a, b) => G1[(a % n1) * 5 + b];
        const v = lerp(lerp(g(x0, y0), g(x0 + 1, y0), fx), lerp(g(x0, y0 + 1), g(x0 + 1, y0 + 1), fx), fy), up = clamp(sl / 2, -1, 1) * (j / (NL - 1) - 0.5);
        Eb[i * NL + j] = clamp(1.7 * smooth01((v - 0.2) / 0.6) + 0.9 * up, 0, 2);
      }
    }
  }
  /* flaques (grande refonte 1.1) : l'eau reste aux mêmes endroits sur un circuit donné, environ une tous les 45 m. En virage, à l'écart de la ligne idéale ;
     en ligne droite, parfois en plein dessus : il faut regarder où ça brille. Rien sur la terre, la glace, ni sur une piste très relevée, d'où l'eau s'écoule */
  let Pb = null;
  function flaques() {
    Pb = new Float32Array(ns * NL); if (Track.dirt || Track.def.surface === 'ice' || Track.def.mixed) return;
    const rng = mulberry32((Track.total * 1301) | 0), n = Math.round(Track.total / 45);
    for (let q = 0; q < n; q++) {
      const s0 = (q + 0.15 + 0.7 * rng()) * Track.total / n, i0 = Math.round(s0 / ds) % ns, kp = K[i0], sg = Math.sign(kp) || 1, L0 = Line.ready ? Line.latAt(s0) : 0, l = 4 + 6 * rng(), w = 1.1 + 0.9 * rng(), u = rng(), side = rng() < 0.5 ? -1 : 1, deep = 0.6 + 0.4 * rng();
      let c = (2 * u - 1) * (hw - 1); if (Math.abs(kp) > 1 / 500 && Math.abs(c - L0) < w + 1.6) c = L0 + (Math.abs(L0) > hw / 3 ? -Math.sign(L0) : side) * (w + 1.6 + u);
      Track.frame(s0, F); if (Math.abs(F.bank || 0) > 0.12) continue; if (Math.abs(c) > hw - 0.4) c = -Math.sign(c) * (hw - 0.6);
      for (let d = -Math.ceil(l / ds); d <= Math.ceil(l / ds); d++) for (let j = 0; j < NL; j++) {
        const e = Math.hypot(d * ds / l, (-hw + (j + 0.5) * cw - c - 0.3 * sg * Math.sin(d)) / w), k = ((i0 + d + ns) % ns) * NL + j; if (e < 1) Pb[k] = Math.max(Pb[k], deep * smooth01((1 - e) / 0.5)); }
    }
  }
  /* profondeur d'eau au point (s, lat), de 0 à 1 : la flaque se remplit sous l'averse et disparaît quand l'endroit sèche */
  function flaqueAt(s, lat) {
    if (!Pb || Weather.wet < 0.3 || Math.abs(lat) > hw) return 0; const u = clamp((lat + hw) / cw - 0.5, 0, NL - 1.001), j = Math.floor(u), k = (((Math.floor(s / ds) % ns) + ns) % ns) * NL + j, p = lerp(Pb[k], Pb[k + 1], u - j);
    return p > 0 ? p * smooth01((wetAt(s, lat) - 0.3) / 0.35) : 0;
  }
  function upload() {
    const D = tex.image.data;
    for (let k = 0; k < ns * NL; k++) { D[k * 4] = Rb[k] * 255; D[k * 4 + 1] = Mb[k] * 255; D[k * 4 + 2] = Db[k] * 255; D[k * 4 + 3] = Ab ? Ab[(k / NL) | 0] : 255 - 80 * Pb[k]; }          // opacité : 255 asphalte, 0 terre ; entre 175 et 255, profondeur de la flaque
    tex.needsUpdate = true; dirty = false;
  }
  /* image : un ruban sur toute la largeur de la piste, qui multiplie la couleur du revêtement (gomme : plus sombre ; gravillons : grains sombres) */
  const VS = 'varying vec2 vUv; varying vec3 vWP; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const FS = 'uniform sampler2D tState; uniform float uSrgb; uniform float uWet; uniform float uGrain; uniform float uSol; uniform vec2 uTrk; varying vec2 vUv; varying vec3 vWP;\n' +
    'float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n' +
    'float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }\n' +
    'float trait(float d, float w, float px) { return (1.0 - smoothstep(w, w + max(px, 0.01), abs(d))) * min(1.0, w * 2.0 / max(px, 0.001)); }\n' +
    'void main() { vec4 st = texture2D(tState, vUv); float d = length(vWP - cameraPosition), fade = 1.0 - smoothstep(160.0, 320.0, d);\n' +
    /* gravillons : des miettes de gomme de 1 à 2 cm, allongées, chacune dans son sens, par plaques (avant : des ronds noirs de 4 cm partout, un tissu à pois vu du nez) ; aucun sur la terre */
    ' vec2 gp = vWP.xz * 27.0, gc = floor(gp), go = 0.3 + 0.4 * vec2(h21(gc + 3.1), h21(gc + 7.7)); float gz = 0.12 + 0.2 * h21(gc + 5.3), ga = 6.28 * h21(gc + 9.1); vec2 gd = mat2(cos(ga), -sin(ga), sin(ga), cos(ga)) * (gp - gc - go) * vec2(0.9, 2.1);\n' +
    ' float gr = uGrain * step(0.66, h21(gc)) * (1.0 - smoothstep(gz * 0.6, gz, length(gd))) * smoothstep(0.04, 0.45, st.g) * smoothstep(0.35, 0.65, vn(vWP.xz * 1.3)) * (1.0 - smoothstep(9.0, 25.0, d));\n' +
    /* vie de l'enrobé (refonte F1 25, lot 12), dans les coordonnées de la piste : x en travers, y le long (m). Bandes posées par la machine et leurs
       joints, reprises de chantier, fissures bouchées au goudron, stries de gomme dans le sens de la marche, traces de freinage sur la trajectoire */
    ' float asp = 0.0; if (uGrain > 0.0 && st.a > 0.5) { vec2 q = vec2((vUv.x - 0.5) * uTrk.x, vUv.y * uTrk.y), px = vec2(max(fwidth(q.x), 0.002), 0.0); px.y = min(fwidth(vWP.x) + fwidth(vWP.z), 4.0);\n' +
    '  float lw = uTrk.x / 3.0, ln = floor(vUv.x * 3.0), wob = (vn(vec2(q.y * 0.09, 3.0)) - 0.5) * 0.1, dj = (fract(vUv.x * 3.0 + 0.5) - 0.5) * lw + wob; dj = ln < 0.5 && vUv.x < 0.1 ? 9.0 : vUv.x > 0.9 ? 9.0 : dj;\n' +
    '  float bay = floor(q.y / 62.0 + ln * 0.37), hb = h21(vec2(bay, ln + 2.0)); asp += 0.1 * (hb - 0.3) + 0.16 * trait(dj, 0.025, px.x) * step(0.25, h21(vec2(floor(q.y / 23.0), 4.0)));\n' +
    '  float yb = (fract(q.y / 62.0 + ln * 0.37) - 0.5) * 62.0; asp += 0.18 * trait(31.0 - abs(yb), 0.04, px.y) * step(0.45, hb);\n' +
    '  vec2 pc = vec2(ln, floor(q.y / 37.0)); float hp = h21(pc + 11.0); if (hp > 0.8) { vec2 c = vec2((ln - 1.0) * lw + (h21(pc + 1.0) - 0.5) * lw * 0.3, (pc.y + 0.5) * 37.0), e = vec2(lw * (0.25 + 0.2 * h21(pc + 2.0)), 2.0 + 9.0 * h21(pc + 5.0)), a = abs(q - c) - e; float ins = max(a.x, a.y); asp += 0.17 * (1.0 - smoothstep(-0.03, 0.03 + px.x, ins)) + 0.2 * trait(ins, 0.03, max(px.x, px.y * 0.5)); }\n' +
    '  float zc = smoothstep(0.6, 0.72, vn(q.yx * vec2(0.021, 0.12) + 40.0)), c1 = q.x + (vn(vec2(q.y * 0.16, 9.0)) - 0.5) * 7.0 + (vn(vec2(q.y * 1.3, 2.0)) - 0.5) * 0.7 + (vn(vec2(q.y * 5.0, 6.0)) - 0.5) * 0.16; asp += 0.24 * zc * trait(c1, 0.013, px.x);\n' +
    '  float c2 = mod(q.y + (vn(vec2(q.x * 0.5, floor(q.y / 9.0))) - 0.5) * 2.4 + (vn(q * 1.7) - 0.5) * 0.3, 9.0) - 4.5; asp += 0.18 * zc * trait(c2, 0.012, px.y) * step(0.4, h21(vec2(floor(q.y / 9.0), 8.0)));\n' +
    '  float st1 = vn(vec2(q.x * 7.0, q.y * 0.05)) * 0.6 + vn(vec2(q.x * 19.0, q.y * 0.11)) * 0.4; asp += (0.1 + 0.6 * st.r) * (st1 - 0.5) * (1.0 - smoothstep(0.05, 0.2, px.x)) * 0.55;\n' +
    '  float bf = smoothstep(0.24, 0.42, st.r) * step(0.62, h21(vec2(floor(q.y / 27.0), 21.0))), yy = fract(q.y / 27.0), sk = h21(vec2(floor(q.y / 27.0), 5.0)) * 1.2 - 0.6; for (int k = 0; k < 2; k++) { float xs = (vUv.x - 0.5) * uTrk.x - (h21(vec2(floor(q.y / 27.0), 31.0)) - 0.5) * 3.0 - sk * yy + (k == 0 ? 0.75 : -0.75); asp += 0.26 * bf * trait(xs, 0.1, px.x) * smoothstep(0.0, 0.25, yy) * (1.0 - smoothstep(0.75, 1.0, yy)) * (0.6 + 0.4 * vn(vec2(q.x * 30.0, q.y * 0.4))); }\n' +
    '  asp *= (1.0 - 0.7 * uWet); }\n' +
    /* terre (saules, fougères et sols, lot 12) : ornières le long de la piste, traces de pneus à crampons, mottes et cailloux de près, plaques humides ;
       glace : longues rayures des clous et bandes polies par les pneus. Avant : un aplat flou, sans rien pour sentir la vitesse */
    ' vec3 teinte = vec3(1.0); float terre = uSol > 1.5 ? 0.0 : uSol > 0.5 ? 1.0 : 1.0 - smoothstep(0.35, 0.65, st.a); if (terre > 0.0 || uSol > 1.5) { vec2 q = vec2((vUv.x - 0.5) * uTrk.x, vUv.y * uTrk.y); float px = max(fwidth(q.x), 0.002), py = min(fwidth(vWP.x) + fwidth(vWP.z), 4.0), n1 = 1.0 - smoothstep(0.08, 0.3, px), wob = (vn(vec2(q.y * 0.035, 7.0)) - 0.5) * 2.4;\n' +
    '  if (terre > 0.0) { float o1 = vn(vec2((q.x + wob) * 1.5, q.y * 0.022)), o2 = vn(vec2((q.x + wob * 0.6) * 5.2, q.y * 0.07)), o3 = vn(vec2(q.x * 15.0, q.y * 0.3)); float so = 0.34 * smoothstep(0.5, 0.85, o1) + n1 * (0.3 * smoothstep(0.45, 0.8, o2) + 0.18 * o3) + 0.16 * smoothstep(0.45, 0.8, vn(q * vec2(0.22, 0.07) + 30.0));\n' +
    '   for (int k = 0; k < 4; k++) { float K = float(k), xs = (q.x - (h21(vec2(K, 3.0)) - 0.5) * uTrk.x * 0.7 - (vn(vec2(q.y * 0.016 + K * 9.0, K)) - 0.5) * 5.0), a = abs(abs(xs) - 0.8), on = smoothstep(0.42, 0.6, vn(vec2(q.y * 0.02, K * 5.0 + 60.0))), cr = 0.55 + 0.45 * step(0.0, sin(q.y * 34.0 + abs(a) * 26.0)) * (1.0 - smoothstep(0.03, 0.12, py)); so += 0.3 * on * trait(a, 0.13, px) * cr; }\n' +
    '   vec2 mq = vWP.xz * 7.0, mc = floor(mq), mo = 0.28 + 0.44 * vec2(h21(mc + 1.7), h21(mc + 9.1)), md = mq - mc - mo; float mr = 0.08 + 0.2 * h21(mc + 4.4), pr = 1.0 - smoothstep(10.0, 34.0, d), bord = smoothstep(0.25, 0.48, abs(vUv.x - 0.5)); so += pr * step(0.72 - 0.35 * bord, h21(mc + 2.0)) * (0.42 * (1.0 - smoothstep(mr * 0.7, mr, length(md + vec2(0.05, 0.05)))) - 0.3 * (1.0 - smoothstep(mr * 0.5, mr * 0.75, length(md))));\n' +
    '   so += 0.42 * smoothstep(0.25, 0.8, st.g); so = 0.55 * (1.0 - exp(-1.9 * so)); asp += terre * so * (1.0 - 0.6 * uWet); teinte = mix(teinte, mix(vec3(1.0), vec3(0.94, 0.97, 1.06), clamp(so, 0.0, 1.0)), terre); }\n' +
    '  if (uSol > 1.5) { float so = 0.1 * smoothstep(0.4, 0.8, vn(vec2((q.x + wob) * 1.1, q.y * 0.03))); for (int k = 0; k < 3; k++) { float K = float(k), s = 2.2 + K * 1.7, a = q.x * s + (vn(vec2(q.y * 0.05, K + 3.0)) - 0.5) * (5.0 + 3.0 * K), c = floor(a); so += 0.14 * step(0.55, h21(vec2(c, floor(q.y / 40.0 + h21(vec2(c, K)))))) * trait((fract(a) - 0.5) / s, 0.012 + 0.012 * K, px); }\n' +
    '   vec2 g = vWP.xz * 0.45 + (vn(vWP.xz * 1.3) - 0.5) * 0.6; float cr = abs(vn(g) - 0.5); so += 0.22 * (1.0 - smoothstep(0.004, 0.012 + px * 0.25, cr)) * (1.0 - smoothstep(0.02, 0.1, px)); asp += so; teinte = mix(teinte, vec3(0.8, 0.93, 1.06), clamp(so * 1.6, 0.0, 1.0)); } }\n' +
    ' float pu = st.a > 0.68 ? smoothstep(0.25, 0.6, (1.0 - st.a) * 3.19 + 0.16 * (vn(vWP.xz * 1.1) - 0.5)) * smoothstep(0.3, 0.6, uWet * (1.0 - st.b)) : 0.0; asp = asp * (1.0 - pu) + 0.34 * pu; teinte = mix(teinte, vec3(0.89, 0.97, 1.05), pu);\n' +
    ' float f = 1.0 - (asp + 0.5 * st.r * (1.0 - 0.75 * (1.0 - exp(-6.0 * uWet)) * (1.0 - st.b)) + 0.1 * st.g + 0.4 * gr) * fade;\n' +
    ' f = clamp(f, 0.12, 1.0); f = mix(f, pow(f, 1.0 / 2.2), uSrgb); gl_FragColor = vec4(min(vec3(f) * teinte, 1.0), 1.0); }';
  let mat = null;
  function buildMesh(G) {
    if (mesh) { if (mesh.parent) mesh.parent.remove(mesh); mesh.geometry.dispose(); }
    if (!mat) mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { tState: { value: tex }, uSrgb: { value: 1 }, uWet: { value: 0 }, uGrain: { value: 1 }, uSol: { value: 0 }, uTrk: { value: new THREE.Vector2(12, 4000) } }, transparent: true, depthWrite: false, fog: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendEquation: THREE.AddEquation, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    mat.uniforms.tState.value = tex; mat.uniforms.uGrain.value = Track.dirt || Track.def.surface === 'ice' ? 0 : 1; mat.uniforms.uSol.value = Track.def.surface === 'ice' ? 2 : Track.dirt ? 1 : 0; mat.uniforms.uTrk.value.set(2 * hw, Track.total);          // 1 : terre, 2 : glace ; rallycross : la carte (canal alpha) dit où est la terre
    /* mêmes rangées que l'asphalte (04-world.js, un pas de 2,5 m) et, sur une piste relevée, assez de colonnes pour rester à plat
       là où l'inclinaison change : avant (pas de 4 m, 4 colonnes), la couche passait par endroits sous l'asphalte ou sous les
       traces de gomme (jusqu'à 20 cm dans la Cuvette), et la gomme disparaissait par triangles */
    const T = Track.total, nr = Math.round(T / 2.5), F2 = {}; let tw = 0;
    for (let i = 0; i < nr; i++) { Track.frame((i / nr) * T, F); Track.frame(((i + 1) / nr) * T, F2); tw = Math.max(tw, Math.abs(Math.tan(F.bank || 0) - Math.tan(F2.bank || 0)) * 2 * hw / 4); }
    const C = 1 + Math.min(32, Math.max(4, Math.ceil(tw / 0.003))), pos = new Float32Array((nr + 1) * C * 3), uv = new Float32Array((nr + 1) * C * 2), idx = [];
    for (let i = 0; i <= nr; i++) {
      const s = (i / nr) * T; Track.frame(s, F); const y0 = Track.elevAt(s);
      for (let j = 0; j < C; j++) {
        const lat = -hw + (2 * hw * j) / (C - 1), o = i * C + j;
        pos[o * 3] = F.x + F.lx * lat; pos[o * 3 + 2] = F.z + F.lz * lat;
        pos[o * 3 + 1] = Track.heightAt(F.bank || 0, lat) + y0 + 0.04;          // au-dessus des traces de gomme du décor (3 cm), sous les lignes blanches (5 cm)
        uv[o * 2] = j / (C - 1); uv[o * 2 + 1] = s / T;
      }
    }
    for (let i = 0; i < nr; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.visible = false; mesh.name = 'trackState'; G.envGroup.add(mesh);
  }
  const at = (s, lat) => { const i = ((Math.floor(s / ds) % ns) + ns) % ns, j = clamp(Math.floor((lat + hw) / cw), 0, NL - 1); return i * NL + j; };
  /* l'eau : la pluie remouille, les cases sèchent seules (un trentième de la piste par pas, la carte entière en une demi-seconde) ;
     best : ce qui a séché sur le meilleur passage de chaque rangée, en moyenne sur le tour (Weather.dry) */
  function water(dt) {
    const w = Weather.wet, r = Weather.rain;
    if (w <= 0) { if (wetOn) { Db.fill(0); wetOn = false; row = 0; best = 0; dirty = true; abris(); } return; }
    wetOn = true;
    const T = 30 * dt, wash = Math.exp(-T * r / 4), dry = r > 0.08 ? 0 : 1 - Math.exp(-T * Weather.dryRate()), i1 = Math.min(ns, row + Math.ceil(ns / 30));
    for (let i = row; i < i1; i++) {
      let m = 0, a = 0, b = 0; const h = Hb ? Hb[i] : 0;
      for (let j = 0; j < NL; j++) { const k = i * NL + j, d = Math.max(h, (Db[k] + dry * Eb[k] * (1 - Db[k])) * wash); Db[k] = d; if (j > 1 && a + b + d > m) m = a + b + d; a = b; b = d; }
      best += m / 3;
    }
    row = i1; if (row >= ns) { Weather.dry = clamp(best / ns, 0, 1); row = 0; best = 0; }
    dirty = true;
  }
  /* humidité au point (s, lat), entre deux cases ; ref : l'arbitre du jeu en ligne prend la valeur la plus favorable, sa carte n'est pas
     exactement celle de l'autre joueur */
  function wetAt(s, lat, ref) {
    const w = Weather.wet; if (!Db || !(wetOn || Hb) || w <= 0) return w; if (ref) return Math.max(0, w * (1 - Math.max(Weather.dry, Math.abs(lat) > hw ? 0 : Db[at(s, lat)])) - 0.2);
    if (Math.abs(lat) > hw) return Hb ? w * (1 - Hb[((Math.floor(s / ds) % ns) + ns) % ns]) : w;
    const u = clamp((lat + hw) / cw - 0.5, 0, NL - 1.001), j = Math.floor(u), i = ((Math.floor(s / ds) % ns) + ns) % ns, k = i * NL + j;
    return w * (1 - lerp(Db[k], Db[k + 1], u - j));
  }
  /* simulation : chaque voiture gomme sa trajectoire, balaie les gravillons sous ses roues et en rejette à l'extérieur des virages */
  function step(G, dt) {
    if (!Rb || G.race.state === 'menu') return;
    if (Cb) { let ml = 0; for (const c of G.cars) if (!c.absent && !c.gone) ml = Math.max(ml, c.lapNo || 1); cushBuild = clamp(0.55 + 0.06 * ml, 0.55, 1); }          // le cushion se construit au fil des tours (terre rejetée en haut) : plein vers le 8e tour
    water(dt); const blow = wetOn ? 0.075 * clamp(1 - Weather.rain / 0.25, 0, 1) : 0;          // eau chassée par passage : la trajectoire est presque sèche après une trentaine de voitures
    for (const c of G.cars) {
      if (!c || c.absent || c.gone || c.out || !c.pj) continue;
      const v = Math.abs(c.vf || 0), lat = c.pj.lat; if (v < 3 || Math.abs(lat) > hw) continue;
      const pass = v * dt / ds, i = ((Math.floor(c.pj.s / ds) % ns) + ns) % ns, u = (lat + hw) / cw - 0.5, j0 = Math.floor(u), fr = u - j0;
      for (let q = 0; q < 2; q++) {
        const j = j0 + q; if (j < 0 || j >= NL) continue; const w = q ? fr : 1 - fr, k = i * NL + j;
        Rb[k] += 0.003 * pass * w * (1 - Rb[k]); Mb[k] -= 0.03 * pass * w * Mb[k];
      }
      if (blow > 0) {          // sur la largeur de la voiture et un peu à côté
        const h = (c.hw || 0.95) + 0.25, ja = Math.max(0, Math.ceil((lat - h - 0.6 + hw) / cw - 0.5)), jb = Math.min(NL - 1, Math.floor((lat + h + 0.6 + hw) / cw - 0.5)), b = blow * pass * clamp(v / 25, 0.2, 1);
        for (let j = ja; j <= jb; j++) { const d = Math.abs(-hw + (j + 0.5) * cw - lat), k = i * NL + j; Db[k] += b * clamp((h + 0.6 - d) / 0.6, 0, 1) * (1 - Db[k]); }
      }
      const a = v * v * Math.abs(K[i]);          // accélération latérale : les pneus s'usent et rejettent des gravillons vers l'extérieur
      if (a > 4) { const jm = Math.floor((lat + (K[i] >= 0 ? -2.4 : 2.4) + hw) / cw); if (jm >= 0 && jm < NL) { const k = i * NL + jm; Mb[k] += 0.0035 * pass * Math.min(1, a / 12) * (1 - Mb[k]); if (Cb) Cb[k] = Math.min(1, Cb[k] + 0.002 * pass * Math.min(1, a / 12)); } }
      if (Cb && cushionAt(c.pj.s, lat) > 0.4) { const k = at(c.pj.s, lat); Cb[k] = Math.max(0.25, Cb[k] - 0.0015 * pass); }          // rouler dedans le tasse un peu : il faut le mériter à chaque tour
      dirty = true;
    }
  }
  /* cushion au point (s, lat) : 0 hors bande, ~1 au cœur de la bande en haut d'un virage de terre, une fois construit */
  function cushionAt(s, lat) { return Cb && Math.abs(lat) <= hw ? Cb[at(s, lat)] * cushBuild : 0; }
  /* adhérence au point (s, lat) : multiplie celle des pneus ; sur la terre, la trajectoire tassée n'accroche pas plus.
     Terre : le cushion accroche (+7,5 % au cœur, on s'appuie sur la terre meuble), le bas du virage se polit et
     glisse un peu quand la piste sèche, et passer PAR-DESSUS le cushion (tout en haut, contre le mur) fait perdre
     l'appui d'un coup : trajectoire haute viable, mais risquée. */
  function gripAt(s, lat) {
    if (!Rb) return 1;
    if (Cb && Math.abs(lat) > hw - 0.5) { const top = cushionAt(s, Math.sign(lat) * (hw - 1.9)); if (top > 0.3 && Math.sign(lat) === -Math.sign(K[((Math.floor(s / ds) % ns) + ns) % ns] || 1)) return 1 - 0.13 * top; }          // sauté par-dessus le cushion : plus rien pour s'appuyer
    if (Math.abs(lat) > hw) return 1; const k = at(s, lat), w = wetAt(s, lat);
    if (Cb) { const cu = cushionAt(s, lat), turn = cushionAt(s, -(hw - 1.9)) + cushionAt(s, hw - 1.9), sgK = Math.sign(K[((Math.floor(s / ds) % ns) + ns) % ns] || 1), low = lat * sgK > hw - 4.5 ? 0.035 * Rb[k] * Math.min(1, turn * 1.6) : 0; return 1 + 0.075 * cu - 0.06 * Mb[k] * (1 - cu) - low; }
    return 1 + (Track.dirt ? 0 : 0.03 * Rb[k] * (1 - 4 * clamp(w * 2, 0, 1))) - 0.06 * Mb[k];          // mouillée, la gomme devient une patinoire (jusqu'à -4 %) : ça accroche mieux à côté de la trajectoire
  }
  function frame(G, dt) {
    WET.tTrk.value = tex; WET.uWetA.value = Look.level >= 4 && Post.wanted(G) && Weather.wet > 0 ? 1 : 0;
    if (dirty && (upT += dt) > (wetOn ? 0.5 : 1)) { upT = 0; upload(); }
    if (!mesh) return; const on = Look.level >= 1 && G.race.state !== 'menu';
    if (on && mesh.parent !== G.envGroup) G.envGroup.add(mesh);          // décor reconstruit après le départ
    mesh.visible = on; if (!on) return;
    mat.uniforms.uSrgb.value = Post.wanted(G) ? 0 : 1; mat.uniforms.uWet.value = Weather.wet || 0;
  }
  /* lot 10 : état gardé d'une course à l'autre de la même soirée (soirée de terre, 15zx : manches, repêchage, finale A) */
  const snap = () => (Rb ? { key, Rb: Rb.slice(), Mb: Mb.slice(), cb: cushBuild } : null);
  function load(sv) { if (!sv || !Rb || sv.key !== key || sv.Rb.length !== Rb.length) return false; Rb.set(sv.Rb); Mb.set(sv.Mb); if (sv.cb) cushBuild = clamp(sv.cb, 0.55, 1); upload(); return true; }
  return { reset, step, gripAt, cushionAt, wetAt, flaqueAt, frame, snap, load, get cushBuild() { return cushBuild; }, get key() { return key; }, get mesh() { return mesh; }, cell: (s, lat) => (Rb ? [Rb[at(s, lat)], Mb[at(s, lat)], Db[at(s, lat)]] : null) };
})();

/* ---------- branchements ---------- */
{
  const G = Game;
  G.trackStateStart = function () { try { TrackState.reset(this); } catch (e) { console.error(e); } };          // refonte R14 : appelé par Game.startRace (ancienne surcouche)
  G.trackStateStep = function (dt) { if (!Replay.on.v) TrackState.step(this, dt); };          // refonte R14 : appelé par Game.step (ancienne surcouche)
  const oldRender = G.render;
  let last = 0;
  G.render = function () { const now = performance.now() / 1000, d = last ? Math.min(0.1, now - last) : 0; last = now; TrackState.frame(this, this.paused ? 0 : d); return oldRender.apply(this, arguments); };
  const cp = carPerf;
  carPerf = function (car, out) { const o = cp(car, out); if (car.pj) { o.grip *= TrackState.gripAt(car.pj.s, car.pj.lat); const cu = TrackState.cushionAt(car.pj.s, car.pj.lat); if (cu > 0) { o.accel *= 1 - 0.07 * cu; o.vMax *= 1 - 0.025 * cu; }
      /* flaque : à partir de 80 km/h les pneus montent sur l'eau, la voiture flotte (jusqu'à -55 % en slicks, -20 % en pneus pluie) ; un adversaire lâche les gaz à temps */
      const q = car.fq = Weather.wet > 0 ? TrackState.flaqueAt(car.pj.s, car.pj.lat) : 0; if (q > 0) { const C = COMP[car.comp | 0] || COMP[1], k = q * smooth01((Math.abs(car.vf) - 22) / 30) * (C.sat ? 0.36 + 1.6 * C.aqua : 1) * Phys.aqua * (car.P.wetK || 1) * (car.ai ? 0.4 : 1); car.aqK = k; o.grip *= 1 - 0.55 * k; o.brake *= 1 - 0.4 * k; } else car.aqK = 0; } return o; };          // cushion : adhérence en plus, traînée de la terre meuble en échange
}
