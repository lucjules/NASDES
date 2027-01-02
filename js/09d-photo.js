'use strict';
/* =====================================================================
   9d. MODE PHOTO (docs/PHOTO.md) : la course est arrêtée, en pause ou dans un replay.
   L'image est faite comme en vrai : la même scène est dessinée des dizaines de fois en bougeant l'objectif de quelques centimètres, et on
   garde la moyenne. Un seul calcul donne ainsi des contours parfaits, le flou d'arrière-plan (chaque image part d'un autre point de
   l'objectif, toutes visent la distance nette) et le flou de vitesse (chaque image est prise à un autre instant). L'image s'affine
   pendant qu'on la regarde ; dès qu'on bouge, elle repart de zéro. Aucun coût en course.
   Puis une passe pour la lumière, les couleurs, le filtre et le grain. Cadre, format et logo : la même fonction dessine l'aperçu et le fichier.
   Photo.begin seul (bancs d'images) : la caméra tourne autour de la voiture, l'image reste celle du jeu.
   ===================================================================== */
const Photo = (() => {
  /* réglages remis à zéro à chaque ouverture (la caméra) et gardés jusqu'à la fermeture du jeu (le goût) */
  const CAM = { yaw: 0.6, pitch: 0.22, dist: 11, fov: 55, haut: 0, cote: 0, roul: 0, nette: 0, file: 0 };
  const LOOK = { filtre: 'aucun', force: 100, lum: 0, con: 0, coul: 0, chal: 0, bord: -1, grain: 0, flou: -1, format: 'ecran', cadre: 'aucun', logo: 0, grand: 0 };          // −1 : comme dans le jeu (selon le niveau graphique)
  /* filtres : saturation, contraste, chaleur, teinte des ombres (ajoutée), teinte des lumières (multipliée), noirs relevés, noir et blanc, grain */
  const N3 = [0, 0, 0], U3 = [1, 1, 1], FILTRES = {
    aucun: ['Aucun', 1, 0, 0, N3, U3, 0, 0, 0],
    vif: ['Vif', 1.32, 0.22, 0.02, N3, U3, 0, 0, 0],
    cinema: ['Cinéma', 0.92, 0.26, 0.02, [-0.014, 0.012, 0.032], [1.05, 1, 0.9], 0.012, 0, 0.12],
    soleil: ['Soleil', 1.12, 0.12, 0.13, [0.02, 0.004, -0.008], [1.05, 1.01, 0.92], 0, 0, 0],
    glacial: ['Glacial', 0.78, 0.16, -0.12, [-0.008, 0.004, 0.024], [0.94, 1, 1.06], 0.01, 0, 0],
    nb: ['Noir et blanc', 1, 0.34, 0, N3, U3, 0, 1, 0.22],
    sepia: ['Sépia', 1, 0.14, 0, [0.02, 0.008, -0.01], [1.08, 0.97, 0.78], 0.03, 1, 0.3],
    pellicule: ['Pellicule', 0.76, 0.05, 0.06, [0.012, 0.018, 0.004], [1.05, 1, 0.88], 0.05, 0, 0.35],
    neon: ['Néon', 1.25, 0.24, -0.03, [0.026, -0.01, 0.045], [1.04, 0.95, 1.08], 0, 0, 0.1]
  };
  const FORMATS = { ecran: ['Écran', 0], cine: ['Cinéma', 2.39], large: ['16:9', 16 / 9], classique: ['4:3', 4 / 3], carre: ['Carré', 1], portrait: ['Portrait', 4 / 5], haut: ['Vertical', 9 / 16] };
  const CADRES = { aucun: 'Aucun', blanc: 'Blanc', noir: 'Noir', affiche: 'Affiche' };
  const P = Object.assign({ on: false, ui: false, shot: false, target: null }, CAM, LOOK);

  /* ---------- la caméra ---------- */
  const PJ = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 }, V = new THREE.Vector3(), V2 = new THREE.Vector2(), FW = new THREE.Vector3(), RT = new THREE.Vector3(), UP = new THREE.Vector3();
  /* hauteur du sol sous un point : la route de la voiture (bon étage, bon côté d'un pont), l'herbe à côté, puis le terrain. Avant : une hauteur fixe,
     et sur une portion de circuit sous zéro la caméra flottait trop haut */
  function sol(x, z, c) {
    Track.project(x, z, PJ, c && c.pj ? c.pj.s : null); const el = Track.elevAt(PJ.s), a = Math.abs(PJ.lat);
    if (a <= Track.HW + 1 || Track.etages) return el + Track.heightAt(PJ.bank || 0, PJ.lat);
    if (a < Track.HW + 14) return el;
    const g = typeof groundAt === 'function' ? groundAt(x, z) : 0; return isFinite(g) ? g + 0.32 : el;
  }
  const larg = (cam) => Math.tan(P.fov * Math.PI / 360) * P.dist * (cam.aspect || 1.7);
  function apply(cam) {
    const c = P.target; if (!c) return; if (P.ui) manette();
    const cp = Math.cos(P.pitch), dx = Math.sin(P.yaw) * cp, dy = Math.sin(P.pitch), dz = Math.cos(P.yaw) * cp, k = -Miroir.s * P.cote / 100 * larg(cam) * 0.8 / Math.max(0.05, cp);
    const ax = c.x + dz * k, ay = c.y + 0.9 + P.haut, az = c.z - dx * k, pos = cam.position.set(ax + dx * P.dist, ay + dy * P.dist, az + dz * P.dist);
    pos.y = Math.max(pos.y, sol(pos.x, pos.z, c) + 0.2); Plafonds.borne(pos, c); cam.lookAt(ax, ay, az); if (P.roul) cam.rotateZ(-Miroir.s * P.roul * Math.PI / 180);
    if (cam.near !== 0.3) { cam.near = 0.3; cam.userData.tvNear = false; cam.updateProjectionMatrix(); }          // la caméra télé d'un replay éloigne le plan proche jusqu'à 12 m : la photo coupait la voiture et la piste
    if (P.ui && Math.abs(cam.aspect - innerWidth / innerHeight) > 0.01) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }          // écran partagé : la photo reprend tout l'écran
    if (Math.abs(cam.fov - P.fov) > 0.01) { cam.fov = P.fov; cam.updateProjectionMatrix(); }
  }
  const mini = () => Math.max(1.6, ((P.target && P.target.hl) || 2.3) * 1.1);
  function orbit(dx, dy) { P.yaw -= Miroir.s * dx * 0.008; P.pitch = clamp(P.pitch + dy * 0.006, -0.3, 1.45); }
  function zoom(k) { P.dist = clamp(P.dist * k, mini(), 80); maj('dist'); }
  /* manette : stick droit pour tourner, gâchettes pour s'approcher ; la croix et A servent aux réglages (15zzg-nav.js) */
  let tPad = 0;
  function manette() {
    const t = performance.now(), dt = Math.min(0.05, (t - tPad) / 1000); tPad = t; const g = Input.firstPad && Input.firstPad(); if (!g) return;
    const z = (v) => (Math.abs(v || 0) > 0.18 ? v : 0), x = z(g.axes[2]), y = z(g.axes[3]), b = (i) => (g.buttons[i] ? g.buttons[i].value : 0), a = b(7) - b(6);
    if (x || y) orbit(x * dt * 260, y * dt * 260); if (Math.abs(a) > 0.1) zoom(Math.exp(-a * dt * 1.6));
  }

  /* ---------- l'image ---------- */
  const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  /* uHi : les lumières vives comptent davantage dans la moyenne, et retrouvent leur valeur à la fin : dans le flou, un phare fait un disque clair au lieu de s'éteindre */
  const FS_MOY = 'uniform sampler2D tNew; uniform sampler2D tOld; uniform float uK; uniform float uHi; varying vec2 vUv;\nvoid main() { vec3 c = texture2D(tNew, vUv).rgb; c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));\n' +
    ' c /= 1.0 - uHi * max(c.r, max(c.g, c.b)); if (uK < 1.0) c = mix(texture2D(tOld, vUv).rgb, c, uK); gl_FragColor = vec4(c, 1.0); }';
  const FS_VUE = 'uniform sampler2D tImg; uniform float uHi, uExpo, uShou, uSat, uCon, uWarm, uFade, uMono, uForce, fSat, fCon, fWarm, uBord, uGrain, uPas; uniform vec3 uOmb, uLum; uniform vec4 uCrop; varying vec2 vUv;\n' +
    'float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }\nfloat h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n' +
    'vec3 cont(vec3 c, float k) { vec3 p = sqrt(max(c, 0.0)); if (k > 0.0) p = mix(p, p * p * (3.0 - 2.0 * p), k); else p = mix(p, vec3(0.55), -k * 0.6); return p * p; }\n' +
    'vec3 chal(vec3 c, float w) { return c * vec3(1.0 + w, 1.0 + w * 0.25, 1.0 - w); }\n' +
    'void main() { vec3 c = texture2D(tImg, vUv).rgb; c /= 1.0 + uHi * max(c.r, max(c.g, c.b));\n' +
    ' c *= uExpo; if (uShou > 0.0) { vec3 s = mix(c, 0.75 + 0.25 * (1.0 - exp(-(c - 0.75) / 0.25)), step(0.75, c)); c = mix(c, s, uShou); }\n' +
    ' c = max(mix(vec3(lum(c)), c, uSat), 0.0); c = cont(c, uCon); c = chal(c, uWarm);\n' +
    ' if (uForce > 0.0) { vec3 f = max(mix(vec3(lum(c)), c, fSat), 0.0); if (uMono > 0.0) f = mix(f, vec3(dot(f, vec3(0.3, 0.56, 0.14))), uMono); f = cont(f, fCon); f = chal(f, fWarm); float l = sqrt(clamp(lum(f), 0.0, 1.0)); f = max(f * mix(vec3(1.0), uLum, l) + uOmb * (1.0 - l) * (1.0 - l), 0.0); f = f * (1.0 - uFade) + uFade * vec3(0.55, 0.5, 0.45); c = mix(c, f, uForce); }\n' +
    ' if (uBord > 0.0) { vec2 q = (vUv - uCrop.xy) / uCrop.zw - 0.5; c *= mix(1.0, smoothstep(1.0, 0.32, length(q * vec2(1.15, 1.0))), uBord); }\n' +
    ' c = clamp(c, 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));\n' +
    ' if (uGrain > 0.0) { vec2 g = floor(gl_FragCoord.xy / uPas); float n = h2(g) + h2(g + 71.7) - 1.0, l = lum(c); c += n * uGrain * (0.35 + 0.65 * 4.0 * l * (1.0 - l)); }\n' +
    ' gl_FragColor = vec4(c, 1.0); }';
  let sc = null, qd = null, oc = null, mM = null, mV = null, pris = null, A = null, B = null, C = null, w = 0, h = 0, n = 0, cC = '', cL = '', cV = '', garde = false, pas = 1, tI = 0, ratio0 = 0, t0 = 0, dev = false;
  function prep(R, W, H) {
    if (!sc) {
      const mk = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false }), u = (v) => ({ value: v });
      mM = mk(FS_MOY, { tNew: u(null), tOld: u(null), uK: u(1), uHi: u(0) });
      mV = mk(FS_VUE, { tImg: u(null), uHi: u(0), uExpo: u(1), uShou: u(0), uSat: u(1), uCon: u(0), uWarm: u(0), uFade: u(0), uMono: u(0), uForce: u(0), fSat: u(1), fCon: u(0), fWarm: u(0), uBord: u(0), uGrain: u(0), uPas: u(1), uOmb: u(new THREE.Vector3()), uLum: u(new THREE.Vector3(1, 1, 1)), uCrop: u(new THREE.Vector4(0, 0, 1, 1)) });
      sc = new THREE.Scene(); oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mM); qd.frustumCulled = false; sc.add(qd);
    }
    if (A && w === W && h === H) return;
    libere(); w = W; h = H; const fl = !Gfx.touch() && R.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType, o = (type) => ({ type, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    A = new THREE.WebGLRenderTarget(W, H, o(fl)); B = new THREE.WebGLRenderTarget(W, H, o(fl)); C = new THREE.WebGLRenderTarget(W, H, o(fl));
    pris = new THREE.FramebufferTexture(W, H); pris.minFilter = pris.magFilter = THREE.NearestFilter; pris.generateMipmaps = false; n = 0; cC = cL = cV = ''; garde = false;
  }
  function libere() { for (const t of [A, B, C, pris]) if (t) t.dispose(); A = B = C = pris = null; w = h = 0; n = 0; }
  const flou = () => (P.flou < 0 ? (Look.level >= 3 && Save.opt.fxDof ? 15 : 0) : P.flou), bord = () => (P.bord < 0 ? (Post.wanted(Game) && Save.opt.fxVig ? 35 : 0) : P.bord);
  const net = (cam) => { cam.getWorldDirection(FW); const c = P.target; return P.nette > 0 ? P.nette : Math.max(0.5, V.set(c.x, c.y + 0.7, c.z).sub(cam.position).dot(FW) - 0.3); };
  const cible = (live) => { const f = flou() > 0 || (P.file > 0 && !live), t = Gfx.touch(); return Photo.N || (live ? 40 : f ? (t ? 64 : 160) : t ? 8 : 16); };          // Photo.N : nombre d'images imposé (bancs, sans carte graphique)
  const fr = (x) => x - Math.floor(x);

  /* flou de vitesse : à chaque image, toutes les voitures (et la caméra, qui suit la sienne) sont placées un peu avant ou après l'instant de la photo.
     Leur place exacte est remise ensuite : rien ne reste dans la course */
  let vit = null;
  function mesureVit(G) { vit = G.cars.map((c) => (c.gone || c.absent ? null : Replay.on.v ? Replay.vitesse(c.idx) : [c.vx, c.vz])); }
  function instant(G, tau) {
    G.cars.forEach((c, i) => {
      const v = vit[i]; if (!v) return; if (!c._ph) c._ph = { x: c.x, z: c.z, pj: Object.assign({}, c.pj) };
      const o = c._ph; c.x = o.x + v[0] * tau; c.z = o.z + v[1] * tau; if (tau) Track.project(c.x, c.z, c.pj, o.pj.s); else Object.assign(c.pj, o.pj); syncCar(c, 0, G.blobs); if (!tau) c._ph = null;
    });
    G.blobs.instanceMatrix.needsUpdate = true; G.followView(0);
  }
  /* une image de plus dans la moyenne : i = son rang ; la première est prise du centre de l'objectif, à l'instant exact */
  function pose(G, i, live, f, r, T) {
    const R = G.renderer, cam = G.camera, M = cam.projectionMatrix, e = M.elements, p0 = V.copy(cam.position).clone();
    const rr = i ? Math.sqrt(fr(0.5 + i * 0.7548776662)) : 0, an = i * 0.5698402910 * Math.PI * 2, ox = Math.cos(an) * rr * r * f / e[0], oy = Math.sin(an) * rr * r * f / e[0];          // r : rayon du flou au loin, en part de la demi-largeur
    const tau = T && i ? (fr(0.5 + i * 0.8191725134) - 0.5) * T : 0, vt = T ? vit[P.target.idx] : null;
    if (T) instant(G, tau || 1e-9);
    cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(RT, UP, FW); cam.position.addScaledVector(RT, ox).addScaledVector(UP, oy); if (vt) { cam.position.x += vt[0] * tau; cam.position.z += vt[1] * tau; }
    const e8 = e[8], e9 = e[9]; e[8] = e8 - e[0] * ox / f + (i ? (fr(i * 0.7548776662) - 0.5) * 2 / w : 0); e[9] = e9 - e[5] * oy / f + (i ? (fr(i * 0.5698402910) - 0.5) * 2 / h : 0); cam.projectionMatrixInverse.copy(M).invert();
    Post.render(G, G.scene, cam); R.setRenderTarget(null); R.copyFramebufferToTexture(pris);
    e[8] = e8; e[9] = e9; cam.projectionMatrixInverse.copy(M).invert(); cam.position.copy(p0);
    const U = mM.uniforms; U.tNew.value = pris; U.tOld.value = A.texture; U.uK.value = 1 / (i + 1); U.uHi.value = r > 0.002 || T ? 0.85 : 0; qd.material = mM; R.setRenderTarget(B); R.render(sc, oc); R.setRenderTarget(null);
    const t = A; A = B; B = t;
  }
  /* la partie gardée de l'écran, selon le format : { x, y, w, h } en pixels, y compté du haut */
  function coupe(W, H) { const a = FORMATS[P.format][1]; if (!a) return { x: 0, y: 0, w: W, h: H }; const k = W / H > a, cw = Math.round(k ? H * a : W), ch = Math.round(k ? H : W / a); return { x: (W - cw) >> 1, y: (H - ch) >> 1, w: cw, h: ch }; }
  function montre(R) {
    const U = mV.uniforms, F = FILTRES[P.filtre] || FILTRES.aucun, k = P.filtre === 'aucun' ? 0 : P.force / 100, q = coupe(w, h);
    U.tImg.value = (garde ? C : A).texture; U.uHi.value = mM.uniforms.uHi.value; U.uExpo.value = Math.pow(2, P.lum / 60); U.uShou.value = clamp(P.lum / 30, 0, 1); U.uSat.value = 1 + P.coul / 100; U.uCon.value = P.con / 100; U.uWarm.value = P.chal / 100 * 0.22;
    U.uForce.value = k; U.fSat.value = F[1]; U.fCon.value = F[2]; U.fWarm.value = F[3]; U.uOmb.value.fromArray(F[4]); U.uLum.value.fromArray(F[5]); U.uFade.value = F[6]; U.uMono.value = F[7];
    U.uBord.value = bord() / 100; U.uGrain.value = Math.max(P.grain / 100, F[8] * k) * 0.17; U.uPas.value = Math.max(1, Math.round(Math.min(w, h) / 900)); U.uCrop.value.set(q.x / w, 1 - (q.y + q.h) / h, q.w / w, q.h / h);
    qd.material = mV; R.setRenderTarget(null); R.render(sc, oc);
  }
  /* à la place du dessin habituel (Game.render), quand le mode photo est ouvert par le joueur */
  function rendre(G) {
    const R = G.renderer, cam = G.camera, live = !!G.runPaused, now = performance.now(), dt = now - tI; tI = now; R.getDrawingBufferSize(V2); prep(R, V2.x, V2.y);
    if (P.shot && !dev) { dev = true; t0 = now; }
    const f = net(cam), r = Math.pow(flou() / 100, 1.5) * 0.045, T = live ? 0 : Math.pow(P.file / 100, 1.5) / 22, N = cible(live);
    const a = [P.yaw, P.pitch, P.dist, P.fov, P.haut, P.cote, P.roul, P.target.idx, G.time, Replay.P.t, cam.position.y].join(), b = [r, r ? f : 0, T].join(), v = [P.filtre, P.force, P.lum, P.con, P.coul, P.chal, bord(), P.grain, P.format].join();
    if (a !== cC) { n = 0; garde = false; } else if (b !== cL && n) { if (!garde) { const t = C; C = A; A = t; garde = true; } n = 0; }          // seul l'objectif change : l'ancienne image reste jusqu'à ce que la nouvelle soit lisse
    if (n >= N && !dev && v === cV) return; cC = a; cL = b; cV = v;
    pas = dt < 22 ? Math.min(3, pas + 1) : Math.max(1, pas - 1);
    if (n < N) { if (T) mesureVit(G); for (let k = live && dev ? N : pas; k > 0 && n < N; k--) pose(G, n++, live, f, r, T); if (T) instant(G, 0); if (n >= Math.min(N, 10)) garde = false; }
    montre(R);
    if (dev) { const el = $('phShot'), p = Math.min(1, n / N); if (n >= N || (now - t0 > 9000 && n >= 8)) { dev = false; save(R.domElement); el.style.removeProperty('--p'); if (P.grand) taille(G, false); } else el.style.setProperty('--p', Math.round(p * 100) + '%'); }
  }

  /* ---------- cadre, format et logo : aperçu par-dessus le jeu, puis le fichier ---------- */
  const police = (s, px) => s + ' ' + Math.round(px) + 'px "Barlow Condensed",sans-serif';
  function legende(G) {
    const D = G.curDisc, e = D && !Fun.active() ? Epoques.now(D.id) : null, c = P.target, m = Rejeux.now, d = m ? new Date(m.at) : new Date();
    return [T(Track.def.name), (Fun.active() ? T(Fun.party() ? 'Course fun' : 'Kart fun') : D ? T(D.name) : '') + (e && e.name ? ' · ' + T(e.name) : '') + ' · #' + c.num + ' ' + c.name, d.toLocaleDateString(I18N.lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })];
  }
  function ecris(g, t, x, y, st, px, max, al) { g.textAlign = al || 'left'; g.textBaseline = 'alphabetic'; g.font = police(st, px); const m = g.measureText(t).width; if (m > max) { px *= max / m; g.font = police(st, px); } g.fillText(t, x, y); return Math.min(m, max); }
  function cadre(g, q, G) {          // q : la partie gardée ; g : un dessin 2D dont elle remplit la place
    const u = Math.min(q.w, q.h), a = P.cadre === 'affiche', b = P.cadre === 'aucun' ? 0 : Math.round(u * 0.032), bas = a ? Math.round(u * 0.17) : b, fond = P.cadre === 'noir' ? '#07090f' : '#f5f2ea';
    if (b) { g.fillStyle = fond; g.fillRect(q.x, q.y, q.w, b); g.fillRect(q.x, q.y, b, q.h); g.fillRect(q.x + q.w - b, q.y, b, q.h); g.fillRect(q.x, q.y + q.h - bas, q.w, bas); }
    const nom = CFG.brand.name, x1 = q.x + q.w - b - u * 0.03, y1 = q.y + q.h - bas; let lg = 0;
    if (P.logo) {
      g.save(); g.font = police('italic 800', u * (a ? 0.075 : 0.07)); lg = g.measureText(nom).width + u * 0.05;
      if (!a) { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = u * 0.014; g.shadowOffsetY = u * 0.003; g.fillStyle = '#ffd23f'; } else g.fillStyle = '#10152a';
      ecris(g, nom, a ? x1 + u * 0.022 : x1, a ? y1 + bas * 0.6 : y1 - u * 0.032, 'italic 800', u * (a ? 0.075 : 0.07), q.w * 0.5, 'right'); g.restore();
      if (a) { g.fillStyle = '#ffc400'; g.fillRect(x1 + u * 0.022 - lg + u * 0.05, y1 + bas * 0.7, lg - u * 0.05, u * 0.006); }
    }
    if (a) { const [t, s, d] = legende(G), x = q.x + b + u * 0.012, m = q.w - b * 2 - u * 0.03 - lg; g.fillStyle = '#10152a'; ecris(g, t.toUpperCase(), x, y1 + bas * 0.46, '800', u * 0.066, m); g.fillStyle = '#4a5168'; ecris(g, s + ' · ' + d, x, y1 + bas * 0.76, '700', u * 0.034, m); }
  }
  let cv = null, sigCv = '';
  function apercu(G) {
    if (!cv) cv = $('phCv'); const k = Math.min(2, window.devicePixelRatio || 1), W = Math.round(innerWidth * k), H = Math.round(innerHeight * k), s = [W, H, P.format, P.cadre, P.logo, P.target.idx, I18N.lang, Track.id].join(); if (s === sigCv) return; sigCv = s;
    cv.width = W; cv.height = H; const g = cv.getContext('2d'), q = coupe(W, H); g.fillStyle = 'rgba(4,6,12,.82)';
    if (q.w < W) { g.fillRect(0, 0, q.x, H); g.fillRect(q.x + q.w, 0, W - q.x - q.w, H); } if (q.h < H) { g.fillRect(0, 0, W, q.y); g.fillRect(0, q.y + q.h, W, H - q.y - q.h); }
    cadre(g, q, G);
  }
  /* photo en grand : le côté le plus long de l'image gardée monte à 3 840 points, le temps de la prise */
  function taille(G, on) {
    const R = G.renderer, d = G.perf; if (!on) { R.setPixelRatio(d.ratio); G.resize(); return; }
    const q = coupe(innerWidth, innerHeight), k = Math.min(3840 / Math.max(q.w, q.h), Math.sqrt(9.5e6 / (innerWidth * innerHeight)), R.capabilities.maxTextureSize / Math.max(innerWidth, innerHeight)); if (k > d.ratio) { R.setPixelRatio(k); G.resize(); }
  }
  function prendre() { if (P.shot || !P.on) return; P.shot = true; dev = false; if (P.ui && P.grand) taille(Game, true); }
  function save(canvas) {                // juste après le dessin, dans la même image
    P.shot = false; let src = canvas;
    try {
      if (Miroir.on) { canvas = document.createElement('canvas'); canvas.width = src.width; canvas.height = src.height; canvas.getContext('2d').drawImage(src, 0, 0); Miroir.retourne(canvas); src = canvas; }
      if (P.ui) { const q = coupe(canvas.width, canvas.height); src = document.createElement('canvas'); src.width = q.w; src.height = q.h; const g = src.getContext('2d'); g.drawImage(canvas, q.x, q.y, q.w, q.h, 0, 0, q.w, q.h); cadre(g, { x: 0, y: 0, w: q.w, h: q.h }, Game); }
      const nom = (CFG.brand.slug || 'ovalia') + '-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + '.png'; Photo.last = { w: src.width, h: src.height, nom };
      src.toBlob((b) => {
        if (!b) { dit('Photo impossible sur cet appareil'); return; } const a = document.createElement('a'), u = URL.createObjectURL(b);
        a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); if (P.ui) { dit(T('Photo enregistrée : {w} × {h}', { w: src.width, h: src.height })); const e = $('phEclair'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
      }, 'image/png');
    } catch (e) { console.warn(e); dit('Photo impossible sur cet appareil'); }
  }

  /* ---------- les réglages ---------- */
  const sg = (v) => (v > 0 ? '+' + v : v < 0 ? '−' + -v : '0'), m = (v) => (v < 10 ? v.toFixed(1).replace('.', I18N.lang === 'en' ? '.' : ',') : Math.round(v)) + ' m', pc = (v) => v + ' %';
  /* clé : [nom, min, max, lecture, écriture, texte affiché] */
  const L = {
    zoom: ['Zoom', 0, 100, () => Math.round((95 - P.fov) / 0.85), (v) => { P.fov = 95 - v * 0.85; }, (v) => pc(v)],
    dist: ['Distance', 0, 100, () => Math.round(100 * Math.log(P.dist / mini()) / Math.log(80 / mini())), (v) => { P.dist = mini() * Math.pow(80 / mini(), v / 100); }, () => m(P.dist)],
    haut: ['Hauteur', -20, 100, () => Math.round(P.haut * 10), (v) => { P.haut = v / 10; }, () => sg(+P.haut.toFixed(1)).replace('.', I18N.lang === 'en' ? '.' : ',') + ' m'],
    cote: ['Voiture dans l\'image', -100, 100, () => P.cote, (v) => { P.cote = v; }, (v) => (v ? T(v < 0 ? 'à gauche' : 'à droite') : T('au centre'))],
    roul: ['Inclinaison', -45, 45, () => P.roul, (v) => { P.roul = v; }, (v) => sg(v) + '°'],
    flou: ['Flou de l\'arrière-plan', 0, 100, flou, (v) => { P.flou = v; }, pc],
    nette: ['Point net', 0, 100, () => (P.nette ? Math.round(100 * Math.log(P.nette / 1.5) / Math.log(200)) : Math.round(100 * Math.log(Math.max(1.5, P.dist) / 1.5) / Math.log(200))), (v) => { P.nette = 1.5 * Math.pow(200, v / 100); }, () => (P.nette ? m(P.nette) : T('la voiture'))],
    file: ['Flou de vitesse', 0, 100, () => P.file, (v) => { P.file = v; }, pc],
    force: ['Force du filtre', 0, 100, () => P.force, (v) => { P.force = v; }, pc],
    lum: ['Luminosité', -100, 100, () => P.lum, (v) => { P.lum = v; }, sg],
    con: ['Contraste', -100, 100, () => P.con, (v) => { P.con = v; }, sg],
    coul: ['Couleurs', -100, 100, () => P.coul, (v) => { P.coul = v; }, sg],
    chal: ['Chaleur', -100, 100, () => P.chal, (v) => { P.chal = v; }, sg],
    bord: ['Bords sombres', 0, 100, bord, (v) => { P.bord = v; }, pc],
    grain: ['Grain', 0, 100, () => P.grain, (v) => { P.grain = v; }, pc]
  };
  const PAGES = [['cam', 'Caméra', ['zoom', 'dist', 'haut', 'cote', 'roul']], ['net', 'Netteté', ['flou', 'nette', 'file']], ['img', 'Image', ['*filtre', 'force', 'lum', 'con', 'coul', 'chal', 'bord', 'grain']], ['cad', 'Cadre', ['*format', '*cadre', '*logo', '*grand']]];
  const CHOIX = { filtre: ['Filtre', () => Object.keys(FILTRES).map((k) => [k, FILTRES[k][0]])], format: ['Format', () => Object.keys(FORMATS).map((k) => [k, FORMATS[k][0]])], cadre: ['Cadre', () => Object.keys(CADRES).map((k) => [k, CADRES[k]])], logo: ['Logo du jeu', () => [[0, 'Non'], [1, 'Oui']]], grand: ['Taille du fichier', () => (Gfx.touch() ? [] : [[0, 'Écran'], [1, 'Grande (4K)']])] };
  let page = 'cam', tDit = 0;
  const AIDE = { cam: 'Glisse sur l\'image pour tourner, molette ou deux doigts pour t\'approcher.', net: 'Avec du flou, touche l\'image pour choisir ce qui est net. Le flou de vitesse demande une voiture qui roule.', img: '', cad: 'L\'image est affinée avant d\'être enregistrée : une à deux secondes.' };
  function peint() {
    const el = $('phPan'), pg = PAGES.find((x) => x[0] === page);
    el.innerHTML = '<div class="phTabs" role="tablist">' + PAGES.map((x) => '<div class="phTab' + (x[0] === page ? ' on' : '') + '" role="tab" aria-selected="' + (x[0] === page) + '" data-ph="tab:' + x[0] + '">' + T(x[1]) + '</div>').join('') + '</div><div class="phRows">' +
      pg[2].map((k) => {
        if (k[0] !== '*') { const d = L[k], v = d[3](); return '<label class="phR"' + (k === 'force' && P.filtre === 'aucun' ? ' hidden' : '') + '><span><b>' + T(d[0]) + '</b><em id="phv_' + k + '">' + d[5](v) + '</em></span><input type="range" min="' + d[1] + '" max="' + d[2] + '" step="1" value="' + v + '" data-pr="' + k + '" aria-label="' + T(d[0]) + '"></label>'; }
        const c = CHOIX[k = k.slice(1)], l = c[1](); return l.length ? '<div class="phC"><b>' + T(c[0]) + '</b><div class="chips">' + l.map((o) => '<span class="chip' + (P[k] === o[0] ? ' on' : '') + '" role="button" aria-pressed="' + (P[k] === o[0]) + '" data-ph="' + k + ':' + o[0] + '">' + T(o[1]) + '</span>').join('') + '</div></div>' : '';
      }).join('') + (AIDE[page] ? '<small>' + T(AIDE[page]) + '</small>' : '') + '<div class="btn sm alt" role="button" data-ph="zero">' + T('REMETTRE À ZÉRO') + '</div></div>';
    $('phName').textContent = '#' + P.target.num + ' ' + P.target.name;
  }
  /* un curseur a bougé (ou la molette) : son texte suit */
  function maj(k, v) { if (!P.ui) return; const d = L[k], e = $('phv_' + k); if (e) e.textContent = d[5](v == null ? d[3]() : v); if (v == null) { const i = document.querySelector('[data-pr="' + k + '"]'); if (i) i.value = d[3](); } if (k === 'dist' && !P.nette) maj('nette'); }
  function zero() { for (const k of PAGES.find((x) => x[0] === page)[2]) { if (k[0] === '*') P[k.slice(1)] = LOOK[k.slice(1)]; else if (k === 'zoom') P.fov = CAM.fov; else P[k] = k in CAM ? CAM[k] : LOOK[k]; } if (page === 'cam') { P.yaw = P.target.th + Math.PI * 0.75; P.pitch = CAM.pitch; } }
  function act(a) {
    const [k, v] = a.split(':');
    if (k === 'tab') page = v; else if (k === 'zero') zero(); else P[k] = isNaN(+v) ? v : +v;
    const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.ph; peint(); if (f && (Nav.dev === 'kb' || Nav.dev === 'pad')) { const e = document.querySelector('#phPan [data-ph="' + f + '"]'); if (e) Nav.focus(e, false); }
  }
  function dit(t) { const e = $('phTop'); e.textContent = T(t); e.classList.add('on'); clearTimeout(tDit); tDit = setTimeout(() => e.classList.remove('on'), 2600); }
  function cache(on) { document.body.classList.toggle('phnu', on); if (on) dit('Touche l\'image pour retrouver les réglages'); else $('phTop').classList.remove('on'); }
  /* le point net choisi sur l'image : une voiture, sinon le sol à cet endroit */
  function vise(x, y) {
    if (!flou()) return; const cam = Game.camera, o = cam.position, d = V.set(Miroir.s * (x / innerWidth * 2 - 1), 1 - y / innerHeight * 2, 0.5).unproject(cam).sub(o).normalize().clone(); cam.getWorldDirection(FW); let t = Infinity, qui = null;
    for (const c of Game.cars) { if (c.gone || c.absent) continue; const ax = c.x - o.x, ay = c.y + 0.6 - o.y, az = c.z - o.z, s = ax * d.x + ay * d.y + az * d.z, r = Math.max(1, (c.hl || 2.3) * 0.62); if (s > 0.5 && s < t && ax * ax + ay * ay + az * az - s * s < r * r) { t = s; qui = c; } }
    if (!qui) { t = 300; for (let s = 1; s < 300; s *= 1.03) if (o.y + d.y * s < sol(o.x + d.x * s, o.z + d.z * s, P.target)) { t = s; break; } }
    P.nette = qui === P.target ? 0 : clamp(t * d.dot(FW), 1.5, 300); if (page !== 'net') { page = 'net'; peint(); } else maj('nette');
    const e = $('phMire'); e.style.left = x + 'px'; e.style.top = y + 'px'; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
  }
  /* glisser = tourner ; molette ou pincement = s'approcher ; un simple appui = le point net, ou rendre les réglages cachés */
  function init() {
    const st = $('stage'), ptr = new Map(); let pinch = 0, tap = null;
    st.addEventListener('pointerdown', (e) => { if (!P.on) return; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch = 0; tap = ptr.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; try { st.setPointerCapture(e.pointerId); } catch (er) { /* pointeur déjà parti */ } });
    st.addEventListener('pointermove', (e) => {
      if (!P.on || !ptr.has(e.pointerId)) return; const o = ptr.get(e.pointerId), nx = e.clientX, ny = e.clientY; if (tap && Math.hypot(nx - tap.x, ny - tap.y) > 8) tap = null;
      if (ptr.size === 1 && !tap) orbit(nx - o.x, ny - o.y); o.x = nx; o.y = ny;
      if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom(pinch / d); pinch = d; }
    });
    const up = (e) => { if (P.on && P.ui && tap && e.type === 'pointerup' && ptr.has(e.pointerId) && e.timeStamp - tap.t < 450) { if (document.body.classList.contains('phnu')) cache(false); else vise(tap.x, tap.y); } tap = null; ptr.delete(e.pointerId); pinch = 0; };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('wheel', (e) => { if (!P.on) return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : 0.92); }, { passive: false });
    $('photo').addEventListener('pointerdown', (e) => { const b = e.target.closest ? e.target.closest('[data-ph]') : null; if (!b) return; e.preventDefault(); e.stopPropagation(); if (b.dataset.ph === 'cache') cache(true); else if (b.dataset.ph === 'shot') prendre(); else act(b.dataset.ph); });
    $('photo').addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.pr; if (!k) return; L[k][4](+e.target.value); maj(k, +e.target.value); });
    window.addEventListener('keydown', (e) => { if (P.ui && document.body.classList.contains('phnu')) { cache(false); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    window.addEventListener('resize', () => { n = 0; cC = ''; });
  }

  /* ---------- ouvrir, fermer ---------- */
  let cam0 = null;
  function begin(car) { P.on = true; P.target = car; Object.assign(P, CAM); P.yaw = car.th + Math.PI * 0.75; cam0 = Game.camera ? { near: Game.camera.near, fov: Game.camera.fov, tv: Game.camera.userData.tvNear } : null; document.body.classList.add('photo'); }
  function open(G, car) {
    begin(car); P.ui = true; P.shot = false; dev = false; sigCv = ''; page = 'cam'; ratio0 = G.perf.ratio;
    { const k = Math.max(G.perf.max, Math.min(window.devicePixelRatio || 1, 2)); if (k > ratio0) { G.perf.ratio = k; G.renderer.setPixelRatio(k); G.resize(); } }          // la course baisse la définition pour rester fluide ; la photo n'a pas cette contrainte : celle de l'écran, à tous les niveaux
    $('photo').classList.add('on'); peint(); if (document.fonts && document.fonts.load) for (const s of ['italic 800', '800', '700']) document.fonts.load(police(s, 40)).then(() => { sigCv = ''; }, () => {});
  }
  function end() {
    const G = Game; P.on = false; P.shot = false; dev = false; document.body.classList.remove('photo', 'phnu'); $('photo').classList.remove('on'); $('phShot').style.removeProperty('--p');
    if (P.ui) { P.ui = false; libere(); if (Math.abs(G.renderer.getPixelRatio() - ratio0) > 1e-3 || G.perf.ratio !== ratio0) { G.perf.ratio = ratio0; G.renderer.setPixelRatio(ratio0); G.resize(); } }
    if (cam0 && G.camera) { G.camera.near = cam0.near; G.camera.fov = cam0.fov; G.camera.userData.tvNear = cam0.tv; G.camera.updateProjectionMatrix(); cam0 = null; }
  }
  Object.defineProperties(P, { n: { get: () => n }, want: { get: () => cible(!!Game.runPaused) }, page: { get: () => page } });          // où en est l'image (bancs)
  return Object.assign(P, { N: 0, last: null, begin, open, end, orbit, zoom, apply, render(G) { rendre(G); apercu(G); }, save, prendre, init, act, peint, vise, sol, cache, FILTRES, FORMATS, CADRES, reg: L });
})();

Object.assign(I18N.en, {
  'MODE PHOTO': 'PHOTO MODE', 'Caméra': 'Camera', 'Netteté': 'Focus', 'Image': 'Picture', 'Cadre': 'Frame', 'Zoom': 'Zoom', 'Voiture dans l\'image': 'Car in the picture', 'à gauche': 'on the left', 'à droite': 'on the right', 'au centre': 'centred', 'Inclinaison': 'Tilt',
  'Flou de l\'arrière-plan': 'Background blur', 'Point net': 'Focus point', 'la voiture': 'the car', 'Flou de vitesse': 'Motion blur', 'Force du filtre': 'Filter strength', 'Luminosité': 'Brightness', 'Contraste': 'Contrast', 'Couleurs': 'Colours', 'Chaleur': 'Warmth', 'Bords sombres': 'Dark edges', 'Grain': 'Grain',
  'Filtre': 'Filter', 'Format': 'Format', 'Logo du jeu': 'Game logo', 'Taille du fichier': 'File size', 'Grande (4K)': 'Large (4K)', 'Aucun': 'None', 'Vif': 'Vivid', 'Cinéma': 'Cinema', 'Soleil': 'Sunny', 'Glacial': 'Icy', 'Noir et blanc': 'Black and white', 'Sépia': 'Sepia', 'Pellicule': 'Film', 'Néon': 'Neon',
  'Écran': 'Screen', '4:3': '4:3', '16:9': '16:9', 'Carré': 'Square', 'Portrait': 'Portrait', 'Vertical': 'Vertical', 'Blanc': 'White', 'Noir': 'Black', 'Affiche': 'Poster', 'REMETTRE À ZÉRO': 'RESET', 'CACHER LES RÉGLAGES': 'HIDE SETTINGS', 'ENREGISTRER LA PHOTO': 'SAVE THE PHOTO', 'Voiture d\'avant': 'Previous car', 'Voiture d\'après': 'Next car',
  'Glisse sur l\'image pour tourner, molette ou deux doigts pour t\'approcher.': 'Drag on the picture to turn, wheel or two fingers to move closer.',
  'Avec du flou, touche l\'image pour choisir ce qui est net. Le flou de vitesse demande une voiture qui roule.': 'With some blur, tap the picture to choose what is sharp. Motion blur needs a moving car.',
  'L\'image est affinée avant d\'être enregistrée : une à deux secondes.': 'The picture is refined before it is saved: one or two seconds.',
  'Touche l\'image pour retrouver les réglages': 'Tap the picture to bring the settings back', 'Photo enregistrée : {w} × {h}': 'Photo saved: {w} × {h}', 'Photo impossible sur cet appareil': 'This device cannot save the photo'
});
