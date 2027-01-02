'use strict';
/* =====================================================================
   8d. TRAJECTOIRE AU SOL (réglage « rline », docs/AIDES.md)
   La ligne de course (Line, 10b-ligne.js) dessinée devant la voiture du joueur, en flèches posées sur la piste.
   Couleur d'une flèche : la vitesse d'aujourd'hui comparée à celle permise à cet endroit pour tenir le virage qui suit
   (adhérence et freins du moment : gommes, pluie, dégâts, appui). Vert : accélère · jaune : lève le pied · rouge : freine.
   1 : dans les virages et leurs freinages seulement · 2 : tout le tour. Jamais en rediffusion, en photo, aux stands ni à deux sur l'écran.
   ===================================================================== */
const LigneSol = (() => {
  const T = Track, STEP = 5, LEN = 4.2, N = 44, AHEAD = 18, A = {}, B = {}, pf = { vMax: 0, accel: 0, grip: 0, brake: 0 }, V = new Float32Array(N + AHEAD);
  const VS = 'attribute vec4 aCol; varying vec4 vC; varying vec2 vU; void main() { vC = aCol; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const FS = 'varying vec4 vC; varying vec2 vU; void main() { float x = abs(vU.x - 0.5) * 2.0, y = vU.y + x * 0.35; float a = smoothstep(0.32, 0.38, y) * (1.0 - smoothstep(0.94, 1.0, y)) * (1.0 - smoothstep(0.9, 1.0, x)); gl_FragColor = vec4(vC.rgb, vC.a * a); }';
  let mesh = null, pos = null, col = null;
  function build(G) {
    const g = new THREE.BufferGeometry(), uv = new Float32Array(N * 8), idx = [];
    pos = new THREE.BufferAttribute(new Float32Array(N * 12), 3); col = new THREE.BufferAttribute(new Float32Array(N * 16), 4); pos.setUsage(THREE.DynamicDrawUsage); col.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < N; i++) { uv.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); const o = i * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
    g.setAttribute('position', pos); g.setAttribute('aCol', col); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.name = 'ligneSol'; G.scene.add(mesh);
  }
  /* vitesses permises tous les 5 m à partir de s0 : virage par virage, puis en remontant depuis le plus loin avec le freinage du moment */
  function speeds(p, s0) {
    carPerf(p, pf); const a = p.P.aero || 0, gf = pf.grip / (pf.bankK || 1), g0 = a ? gf / aeroF(a, p.vf) : gf, rb = Phys.bank && !p.fun, n = V.length, dec = 0.8 * pf.brake;
    for (let i = 0; i < n; i++) { const s = s0 + i * STEP, r = Line.radiusAt(s, 0, true); V[i] = r === Infinity ? pf.vMax : Math.min(pf.vMax, cornerSpeed(1, rb ? g0 * Real.bankAt(g0, s) : g0, a, r)); }
    for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] * V[i + 1] + 2 * dec * STEP));
    return V;
  }
  let cbOf = -1, RGB = null; const colors = () => { if (cbOf !== UIC.m) { cbOf = UIC.m; RGB = UIC.pal[cbOf].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)); } return RGB; };          // les couleurs d'état du jeu, mode daltonien compris
  const shown = (G) => { const p = G.player, R = G.race, o = G.profile.opt; return !!o.rline && (R.state === 'green' || R.state === 'qualy') && !p.pit && !p.out && !p.gone && !p.finished && !p.flip && !Replay.on.v && !Photo.on && !Duo.on && T.def.theme !== 'scrap'; };
  function update(G) {
    if (!shown(G)) { if (mesh) mesh.visible = false; return; }
    if (!mesh) build(G); if (mesh.parent !== G.scene) G.scene.add(mesh); mesh.visible = true; Line.ensure();
    const p = G.player, k0 = Math.floor(p.pj.s / STEP) + 1, v = Math.max(0, p.vf), W = speeds(p, k0 * STEP), P = pos.array, C = col.array, all = G.profile.opt.rline === 2, K = colors();
    for (let i = 0; i < N; i++) {
      const s = (k0 + i) * STEP, o = i * 12, c = i * 16, d = s - p.pj.s, over = v - W[i], w = 0.62 + 0.007 * Math.max(0, d), turn = all ? 1 : smooth01((0.94 - Math.min(W[i], W[i + 10]) / pf.vMax) / 0.08);          // plus large au loin, où la piste est vue de profil ; « Virages » : montrée 50 m avant le freinage
      const la = Line.latAt(s), lb = Line.latAt(s + LEN), h = 0.065; T.frame(s, A); T.frame(s + LEN, B); const ya = T.elevAt(s) + h, yb = T.elevAt(s + LEN) + h;
      for (let q = 0; q < 2; q++) {
        const e = q ? -w : w, F = A, G2 = B; P[o + q * 3] = F.x + F.lx * (la + e); P[o + q * 3 + 1] = ya + T.heightAt(F.bank || 0, la + e); P[o + q * 3 + 2] = F.z + F.lz * (la + e);
        P[o + 6 + q * 3] = G2.x + G2.lx * (lb + e); P[o + 6 + q * 3 + 1] = yb + T.heightAt(G2.bank || 0, lb + e); P[o + 6 + q * 3 + 2] = G2.z + G2.lz * (lb + e);
      }
      const y = smooth01((over + 2) / 2.5), r = smooth01((over - 1.5) / 4), al = 0.95 * turn * clamp((d - 3) / 8, 0, 1) * clamp((N * STEP - d) / 60, 0, 1);          // vert → jaune → rouge
      for (let q = 0; q < 4; q++) { for (let j = 0; j < 3; j++) C[c + q * 4 + j] = lerp(lerp(K[0][j], K[1][j], y), K[2][j], r); C[c + q * 4 + 3] = al; }
    }
    pos.needsUpdate = col.needsUpdate = true;
  }
  return { update, speeds, get mesh() { return mesh; }, get step() { return STEP; } };
})();
Object.assign(I18N.en, {
  'Aide à la direction': 'Steering assist', 'Aide au freinage': 'Braking assist', 'Antipatinage': 'Traction control', 'Trajectoire au sol': 'Racing line', 'ABS': 'ABS', 'Direction et freinage assistés': 'Steering and braking assists',
  'Moyen': 'Medium', 'Complet': 'Full', 'Virages': 'Corners', 'Tout le tour': 'Full lap',
  'Garde ton couloir quand tu lâches la direction ; elle s\'efface dès que tu braques · Réduit aussi tes dégâts juste après le départ': 'Holds your lane when you let go of the steering; it fades as soon as you steer · Also reduces your damage right after the start',
  'Légère : coupe le gaz quand tu arrives trop vite dans un virage · Forte : freine aussi à ta place': 'Light: cuts the throttle when you reach a corner too fast · Strong: also brakes for you',
  'Sans : pédale à fond, les roues se bloquent, la voiture tire tout droit et use ses pneus ; juste avant, elle freine un peu plus fort. Pour une manette ou un pédalier · Sans effet sur terre, en drift et en rallycross': 'Off: with the pedal fully down the wheels lock, the car goes straight on and wears its tyres; just before that it brakes a little harder. For a gamepad or pedals · No effect on dirt, in drift and in rallycross',
  'Sans : trop de gaz au départ ou en sortie de virage lent, les roues patinent et l\'arrière s\'échappe ; bien dosée, la voiture relance un peu mieux. Pour une manette ou un pédalier · Sans effet sur terre, en drift et en rallycross': 'Off: too much throttle at the start or out of a slow corner spins the wheels and the rear steps out; with a careful foot the car accelerates a little better. For a gamepad or pedals · No effect on dirt, in drift and in rallycross',
  'La meilleure ligne, dessinée sur la piste : vert, accélère · jaune, lève le pied · rouge, freine. Suit ta vitesse, tes pneus et la pluie': 'The best line, drawn on the track: green, accelerate · yellow, lift · red, brake. Follows your speed, your tyres and the rain'
});
