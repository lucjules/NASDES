'use strict';
/* =====================================================================
   5. VOITURE : état physique + visuel
   ===================================================================== */
const DIGITS = (() => {   // atlas 10x10 des numéros 0-99, généré par canvas (aucun asset externe)
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'), cell = 102.4;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 900 64px "Arial Black",Impact,Arial,sans-serif';
  g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#0a0d14'; g.fillStyle = '#ffffff';
  for (let n = 0; n < 100; n++) {
    const cx = (n % 10) * cell + cell / 2, cy = Math.floor(n / 10) * cell + cell / 2 + 3;
    g.strokeText(String(n), cx, cy); g.fillText(String(n), cx, cy);
  }
  return Miroir.suivi(c, AnisoTex.add(srgbTex(new THREE.CanvasTexture(c))), 10);
})();
/* numéros, logos et autocollants : éclairés comme la peinture qui les porte. Avant : une matière sans lumière, ils brillaient la nuit et à l'ombre
   off : qui passe devant l'autre (logo -2, autocollant -3, numéro -4) */
const decalSkin = (map, off, o) => new THREE.MeshLambertMaterial(Object.assign({ map, transparent: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off }, o));
const decalMat = decalSkin(DIGITS, -4);          // audit 8 (lot F) : devant les autocollants (-3), le numéro reste lisible (avant : -2, sous eux)
const carMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const blobTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  gr.addColorStop(0, 'rgba(0,0,0,.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return srgbTex(new THREE.CanvasTexture(c));
})();
const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
const blobGeo = new THREE.PlaneGeometry(2.9, 5.6);

function deform(geo, fn) {   // déforme les sommets d'un BoxGeometry (fn modifie le Vector3)
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  return geo;
}
/* abaissement d'une boîte en dégradé sur sa hauteur (hh : demi-hauteur) : `top` en haut, `bot` en bas.
   Avant, un saut à mi-hauteur (« p.y > 0 ? a : b ») faisait descendre les sommets du haut sous ceux du milieu dès que la boîte
   était subdivisée (niveaux Bas à Hyper Max) : le flanc se repliait sur lui-même, deux couches de couleurs au même endroit. */
const yDrop = (y, hh, top, bot) => (bot || 0) + (top - (bot || 0)) * clamp((y + hh) / (2 * hh), 0, 1);

/* taille de chaque véhicule pour les chocs (m) : longueur, largeur, masse minimale (kg, pilote compris), mesurées sur sa silhouette.
   Avant, tous les véhicules avaient la boîte d'une voiture (4,8 × 1,96 m) : 30 karts sur une piste de 12 m se percutaient sans cesse. */
/* emplacement du moteur (repère de la voiture : x vers la gauche, y vers le haut, z vers l'avant) : la fumée et le feu en sortent.
   Moteur avant par défaut ; arrière ou central pour les monoplaces et les prototypes ; à droite du pilote sur un kart */
const ENGINE_AT = { kart: [-0.37, 0.38, -0.35], mower: [0, 0.75, 0.55], f1: [0, 0.85, -1.3], fr: [0, 0.8, -1.05], fs: [0, 0.83, -1.2], indy: [0, 0.85, -1.3], fe: [0, 0.6, -1.1], hyper: [0, 0.95, -1.3], proto: [0, 0.95, -1.3],
  monster: [0, 2.2, 1.3], sprint: [0, 0.95, 0.88], midget: [0, 0.85, 0.78], mod: [0, 0.85, 1.0], legends: [0, 0.95, 1.1], smod: [-0.17, 0.87, 0.95], truck: [0, 1.3, 1.9], heavy: [0, 1.2, 0.4] };
const engineAt = (car) => (Modeles.get(car.kind, car.mdl) || {}).eng || ENGINE_AT[car.kind] || [0, 0.9, 1.7];          // un modèle peut avoir son moteur ailleurs (05s-modeles.js)
let WIPE_LOG = null, CABIN_LOG = null;          // essuie-glaces (axe, bout de la raclette, point plus haut sur la vitre) et habitacle ouvert de la carrosserie construite (05t-stockcar.js ; animés dans 15zb-vehicules.js)
let HEAD_LOG = null;          // position du casque du pilote, notée à la construction de la carrosserie (vue cockpit)
/* longueur, largeur (m) de la boîte de collision, masse minimale (kg). Refonte R14 : boîtes aux dimensions des fiches REAL (05m-reel.js) ;
   avant, la berline d'époque, la monoplace d'ovale, la voiture de drift et celle du derby prenaient la boîte par défaut (4,80 × 1,96 m) */
const VEH_DIM = { kart: [1.85, 1.4, 150], mower: [2.05, 1.25, 220], midget: [3.05, 1.65, 420], legends: [3.5, 1.95, 550], smod: [4.0, 2.1, 650], rx: [4.2, 1.9, 1000], mod: [4.3, 2.2, 900], sprint: [4.3, 1.96, 600], monster: [5.2, 3.6, 2000],
  vintage: [5.4, 2.0, 700], indy: [5.2, 1.97, 700], drift: [4.5, 1.95, 700], derby: [5.5, 2.0, 700], tour: [4.65, 1.95, 900], heavy: [5.7, 2.5, 4500] };
/* marche arrière la plus rapide (m/s) : avant, 43 km/h pour tous ; un kart n'en a pas en vrai (le pilote pousse) : on garde un petit recul */
const VEH_REV = { kart: 2.5, mower: 2.5, midget: 4, sprint: 4, smod: 4, monster: 5, heavy: 4 };
/* empattement (m) : un kart braque bien plus court qu'une voiture */
const VEH_WB = { kart: 1.05, mower: 1.3, midget: 1.9, legends: 1.85, sprint: 2.2,          // R14 : midget 76 pouces au plus, legends 73 pouces (avant 2,1 et 2,2 m)
  smod: 2.6, rx: 2.55, mod: 2.7, monster: 3.2, tour: 2.7, heavy: 3.6 };
function setVehDim(car, kind) { const e = Epoques.dim(kind), d = e || VEH_DIM[kind]; car.hl = (d ? d[0] : CFG.car.length) / 2; car.hw = (d ? d[1] : CFG.car.width) / 2; car.minMass = d ? d[2] : 700; car.revMax = VEH_REV[kind] || 7; car.wb = e ? e[3] : VEH_WB[kind] || CFG.car.wheelbase; if (car.fB) { car.wb = car.fB[4]; Fun.size(car); } }
const carInertia = (car) => car.mass * ((car.hl || CFG.car.length / 2) ** 2 + (car.hw || CFG.car.width / 2) ** 2) / 3;      // rectangle plein : m·(L² + l²)/12

const WHEEL_G = new THREE.CylinderGeometry(0.33, 0.33, 0.34, 10).rotateZ(Math.PI / 2), RIM_G = new THREE.CylinderGeometry(0.2, 0.2, 0.36, 8).rotateZ(Math.PI / 2), EXH_G = new THREE.CylinderGeometry(0.07, 0.07, 0.3, 6).rotateX(Math.PI / 2);
const brakeMat = new THREE.MeshBasicMaterial({ color: 0xff3a30 }), brakeGeo = (() => { const B = new GeoBuilder(), M = new THREE.Matrix4(); for (const sx of [-1, 1]) B.addGeo(new THREE.BoxGeometry(0.46, 0.14, 0.05), M.makeTranslation(sx * 0.6, 0.62, -2.445), () => [1, 1, 1], 0); return B.build(); })();
/* feux stop propres à chaque silhouette (x de chaque côté, hauteur, arrière, largeur, hauteur du feu), posés juste derrière ses feux arrière ;
   null : pas de feux stop (kart, monoplaces, sprint, tondeuse…). Avant, tous les véhicules avaient ceux de la voiture de série, à 2,45 m derrière le centre. */
const BRAKE_POS = { stock: [0.54, 0.74, -2.47, 0.44, 0.12], truck: [0.86, 1.06, -2.727, 0.13, 0.17], vintage: [0.55, 0.64, -2.606, 0.12, 0.11, [0.4, 0.55, 0.7], 0, 0.15], hyper: [0.68, 0.545, -2.395, 0.36, 0.03, 0, 0, 0.15],
  late: [0.63, 0.7, -2.275, 0.32, 0.09], gt: [0.56, 0.63, -2.254, 0.42, 0.045], proto: [0.715, 0.595, -2.292, 0.085, 0.085, [0.715], 1], rx: [0.735, 0.855, -2.055, 0.1, 0.2], legends: [0.44, 0.52, -1.64, 0.075, 0.075, [0.44], 1],
  drift: [0.545, 0.73, -2.165, 0.39, 0.085, 0, 0, 0.13], monster: [0.91, 2.37, -2.35, 0.13, 0.17], tour: [0.6, 0.82, -2.294, 0.36, 0.045], heavy: [0.92, 0.86, -2.855, 0.36, 0.16] };
const _brakeG = {};
function brakeGeoFor(kind, mdl) {
  const k = Modeles.key(kind, mdl); if (k === 'stock') return brakeGeo; if (k in _brakeG) return _brakeG[k];
  const b = mdl > 0 ? Modeles.get(kind, mdl).brake || BRAKE_POS[kind || 'stock'] : BRAKE_POS[k]; if (!b) return (_brakeG[k] = null);
  const B = new GeoBuilder(), M = new THREE.Matrix4(); for (const sx of [-1, 1]) for (const x of b[5] || [b[0]]) B.addGeo(b[6] ? new THREE.CylinderGeometry(b[3] / 2, b[3] / 2, 0.05, 18).rotateX(Math.PI / 2) : new THREE.BoxGeometry(b[3], b[4], 0.05).rotateY(-sx * (b[7] || 0)), M.makeTranslation(sx * x, b[1], b[2] + (b[7] || 0) * (x - b[0])), () => [1, 1, 1], 0);          // b[5] : plusieurs feux par côté ; b[6] : feux ronds ; b[7] : pente de la poupe arrondie, le feu tourne avec elle
  return (_brakeG[k] = B.build());
}
/* audit 8 (lot F, § 2.15) : hauteur du dessus d'une géométrie au point (x, z), dans son repère, pour poser les petites pièces
   (ouïes, volets, phares, mâts) sur une caisse déformée ; avant, elles étaient à hauteur fixe et flottaient ou s'enfonçaient dès
   que la forme changeait */
function topAt(g, x, z) {
  const P = g.attributes.position.array, I = g.index ? g.index.array : null, n = I ? I.length : P.length / 3; let best = -1e9;
  for (let t = 0; t + 2 < n; t += 3) {
    const a = (I ? I[t] : t) * 3, b = (I ? I[t + 1] : t + 1) * 3, c = (I ? I[t + 2] : t + 2) * 3, x1 = P[a], z1 = P[a + 2], x2 = P[b], z2 = P[b + 2], x3 = P[c], z3 = P[c + 2];
    const d = (z2 - z3) * (x1 - x3) + (x3 - x2) * (z1 - z3); if (Math.abs(d) < 1e-12) continue;
    const l1 = ((z2 - z3) * (x - x3) + (x3 - x2) * (z - z3)) / d, l2 = ((z3 - z1) * (x - x3) + (x1 - x3) * (z - z3)) / d, l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const y = l1 * P[a + 1] + l2 * P[b + 1] + l3 * P[c + 1]; if (y > best) best = y;
  }
  return best > -1e8 ? best : 0;
}
const DECAL_DIV = 4;                 // audit 7 : chaque numéro est une grille 4 × 4 (25 sommets) pour épouser les bosses de la carrosserie
/* numéros sur les portières et le toit (3 grilles, atlas partagé). Q (audit 8, lot F) : autres emplacements, [centre, vecteur droite
   (sens de lecture), vecteur haut du chiffre, taille] par grille ; l'avant de la face visible est r × u */
const DECAL_STD = [[[0.99, 0.52, -0.15], [0, 0, -1], [0, 1, 0], 0.62], [[-0.99, 0.52, -0.15], [0, 0, 1], [0, 1, 0], 0.62], [[0, 1.325, -0.5], [0, 0, -1], [-1, 0, 0], 0.8]];          // portière gauche, portière droite, toit
function buildDecalGeometry(num, Q) {
  num = clamp(num | 0, 0, 99);
  const col = num % 10, row = Math.floor(num / 10), u0 = col / 10, u1 = u0 + 0.1, v1 = 1 - row / 10, v0 = v1 - 0.1;
  const pos = [], uv = [], idx = [], D = DECAL_DIV;
  const quad = (c, r, u, sz) => {   // centre, vecteur droite, vecteur haut, taille
    const b = pos.length / 3, h = sz / 2;
    for (let j = 0; j <= D; j++) for (let i = 0; i <= D; i++) {
      const a = i / D * 2 - 1, bb = j / D * 2 - 1;
      pos.push(c[0] + r[0] * a * h + u[0] * bb * h, c[1] + r[1] * a * h + u[1] * bb * h, c[2] + r[2] * a * h + u[2] * bb * h); uv.push(u0 + (u1 - u0) * i / D, v0 + (v1 - v0) * j / D);
    }
    for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) { const q = b + j * (D + 1) + i; idx.push(q, q + 1, q + D + 2, q, q + D + 2, q + D + 1); }
  };
  for (const q of Q || DECAL_STD) quad(q[0], q[1], q[2], q[3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/* un seul triangle, caché dans la piste : la place d'une carrosserie pas encore construite */
function carVide() { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(9), 3)); g.setIndex([0, 1, 2]); return g; }
class Car {
  constructor(opts) {
    this.id = opts.id || 0; this.num = opts.num == null ? 24 : opts.num;
    this.name = opts.name || 'Pilote'; this.color = opts.color || 0xffc400; this.accent = opts.accent || 0x111827;
    // état physique (repère monde, sol)
    this.x = 0; this.z = 0; this.th = 0; this.vx = 0; this.vz = 0; this.w = 0;
    setVehDim(this, 'stock'); this.mass = CFG.car.mass; this.inertia = carInertia(this);
    // commandes (remplies par le contrôleur : joueur ou IA)
    this.thr = 0; this.brk = 0; this.steer = 0;     // steer : +1 = gauche
    this.sb = 0; this.sd = 0;                       // glissade : angle de caisse et côté du dérapage (slideStep)
    this.ctrl = null;
    // caractéristiques mécaniques (améliorables : étape e)
    this.P = Object.assign({}, CFG.carBase);
    // suivi de piste
    this.pj = { s: 0, lat: 0, th: 0, lx: 0, lz: -1, bank: 0 };
    this.prevS = 0; this.dist = 0; this.lapIdx = -1; this.lapStart = 0; this.lastLap = NaN; this.bestLap = NaN; this.lapNo = 0;
    this.surface = 0; this.impact = 0; this.vf = 0; this.vl = 0; this.aLong = 0; this.aLat = 0;
    // course
    this.tag = opts.tag || 'TOI'; this.idx = 0; this.ai = null; this.rank = 0; this.draft = 0;
    this.finished = false; this.finishPos = 0; this.finishTime = NaN;
    // dégâts : par zone (avant, arrière, gauche, droite), total, dérive de direction, abandon (out) / retrait de la piste (gone)
    this.dz = { f: 0, r: 0, l: 0, rt: 0 }; this.dmg = 0; this.pull = 0; this.out = false; this.hs = false; this.gone = false; this.outT = 0; this.stillT = 0;
    this.vs = 0; this.scrapeSpd = 0; this.smokeAcc = 0; this.pend = []; this.dents = 0; this.hitCool = 0;
    this.pit = null; this.pitStops = 0; this.lastPitLap = -99; this.lastTyreLap = -99; this.retired = false; this.hold = false;   // stands ; hold : frein de parking
    this.tire = 0;                                    // usure des pneus 0 (neufs) .. 1 (lisses)
    this.comp = 1; this.tt = 90; this.ttF = 90; this.ttR = 90;          // A33 : températures avant/arrière (tt = moyenne, lue par le HUD et la radio)
    this.fuel = FUEL.tank; this.fuelPerLap = 0; this.S = null;   // gommes (index COMP), température des pneus (°C), carburant (L), consommation mesurée, réglages (joueur seulement)
    // visuel
    this.y = 0; this.vp = this.vb = 0; this.vr = 0; this.dp = 0; this.dr = 0; this.visInit = false;
    this.group = new THREE.Group(); this.group.rotation.order = 'YXZ';
    this.pivot = new THREE.Group(); this.pivot.rotation.order = 'YXZ'; this.group.add(this.pivot);
    this.vide = !!opts.vide || !Paquets.pret('caisse');          // carrosserie construite plus tard (Game.habille, rebuildCar)
    if (this.vide) this.geo = carVide(); else { CarFinish.begin('stock', this.comp); try { this.geo = CarFinish.prep(buildCarGeometry(this.color, this.accent)); } finally { CarFinish.end(); } }
    this.restPos = this.geo.attributes.position.array.slice(); this.baseCol = this.geo.attributes.color.array.slice();
    this.dentAmt = new Float32Array(this.geo.attributes.position.count);
    this.bodyMesh = new THREE.Mesh(this.geo, carMat);
    this.decals = new THREE.Mesh(buildDecalGeometry(this.num), decalMat);
    this.brakeMesh = new THREE.Mesh(brakeGeo, brakeMat); this.brakeMesh.visible = false;      // feux stop : une surface vive affichée au freinage
    this.pivot.add(this.bodyMesh, this.decals, this.brakeMesh);
  }
  /* pose la voiture sur la piste à (s, lat), à l'arrêt, dans le sens de la course */
  place(s, lat) {
    const f = Track.frame(s, {}); this.pj.s = Track.wrap(s);
    this.x = f.x + f.lx * lat; this.z = f.z + f.lz * lat; this.th = f.th;
    this.vx = this.vz = this.w = 0; this.sb = this.sd = this.lt = this.tx = 0; this.thr = this.brk = this.steer = 0; this.impact = 0;
    this.vf = this.vl = this.vs = this.aLong = this.aLat = 0; this.spool = 0;          // plan 2027, lot 2 : sinon l'IA et l'usure des pneus lisaient au départ la vitesse de la course précédente
    Track.project(this.x, this.z, this.pj, this.pj.s);
    this.prevS = this.pj.s; this.visInit = false;
    return this;
  }
  /* remet la carrosserie et la mécanique à neuf */
  resetDamage() {
    this.dz.f = this.dz.r = this.dz.l = this.dz.rt = 0; this.dmg = 0; this.pull = 0; this.out = false; this.hs = false; this.gone = false;
    this.outT = 0; this.stillT = 0; this.scrapeSpd = 0; this.smokeAcc = 0; this.pend.length = 0; this.dents = 0; this.hitCool = 0; this._dlog = []; this._slog = [];
    const pa = this.geo.attributes.position, ca = this.geo.attributes.color;
    pa.array.set(this.restPos); ca.array.set(this.baseCol); this.dentAmt.fill(0);
    pa.needsUpdate = ca.needsUpdate = true; CarFinish.normals(this.geo); this.geo.computeBoundingSphere(); overlayFollow(this);
    this.group.visible = true; this.decals.visible = true; Mech.reset(this); Pieces.reset(this);
  }
}

/* ---- physique d'une voiture sur un pas h (s) ---- */
const PH = CFG.phys;
const Caution = { cap: 0 };      // limiteur de vitesse sous drapeau jaune (m/s ; 0 = aucun)
const Impacts = [];              // chocs de l'image en cours, traités ensuite par Game.processImpacts

/* caractéristiques EFFECTIVES : base × dégâts × aspiration.
   Avant : radiateur => vitesse max. Arrière : transmission => accélération. Côtés : suspension/pneus => adhérence. */
const _perf = { vMax: 0, accel: 0, grip: 0, brake: 0 };
/* appui aérodynamique (audit 6) : pour les voitures à ailerons, l'adhérence (virage et freinage) grandit avec le carré de la vitesse ;
   neutre vers 145 km/h, plus faible dans les virages lents. a = coefficient de la discipline (AERO_OF, 05c-bodies.js) */
const AERO_REF = 0.33;
const TIRE_HEAT = 5;          // lot B : chaleur des pneus en virage (voir stepCar, température ; avant 6)
/* aide de stabilité du joueur (réglage « esp », lot B) : 1 moyenne, 2 complète ; même forme que STAB_OF ; sans effet sur SLIDE_DISC. Le gaz est aussi réduit en glissade (Assist.apply) */
const ESP_LV = [null, [1.2, 3.5, 0.95], [0.8, 2.5, 0.93]];
/* sur une voiture d'une époque qui glisse (P.loose, 05y-epoques.js), l'aide moyenne laisse plus de dérive avant d'agir ; la complète, non */
const espLv = (car) => { const e = ESP_LV[car.esp], l = car.P && car.P.loose; return e && l && car.esp === 1 ? [e[0] * l, e[1] * l, 1] : e; };
function aeroF(a, v) { if (!a) return 1; const x = Math.min(Math.abs(v), 91) / 70; return 1 + a * (x * x - AERO_REF); }
/* vitesse de passage d'un virage de rayon r : adhérence g0 (hors appui) × marge kk ; avec appui, l'adhérence dépend de la vitesse elle-même */
function cornerSpeed(kk, g0, a, r) {
  const kr = kk * kk * r * g0; if (!a) return Math.sqrt(kr);
  const vmax2 = kr * (1 + a * (1.69 - AERO_REF)), den = 1 - kr * a / 4900;
  return Math.sqrt(den < 0.08 ? vmax2 : Math.min(kr * (1 - AERO_REF * a) / den, vmax2));
}
/* refonte R2 · groupe propulseur, réglé depuis l'écran multifonction (15zzc-mfd.js) ; par défaut tout est neutre (facteur 1) :
   mode moteur (0 économie, 1 normal, 2 puissance), mélange (0 pauvre, 1 standard, 2 riche) : [vitesse max, accélération, consommation] ;
   déploiement hybride en Grand Prix et Hypercars (car.ers = batterie 0–100) : 0 récupération (pas d'assistance), 1 équilibré (neutre),
   2 dépassement (plus de poussée, batterie vidée ~2,7 fois plus vite) ; batterie vide = pas d'assistance. */
const HYBRID = new Set(['gp', 'hyper']), hasErs = (D) => (D && D.ers != null ? D.ers : !!D && HYBRID.has(D.id));
const PU = {
  ENG: [[0.985, 0.96, 0.93], [1, 1, 1], [1.012, 1.03, 1.08]],
  MIX: [[0.99, 0.97, 0.85], [1, 1, 1], [1.005, 1.015, 1.12]],
  fuelK(car) { return PU.ENG[car.eng == null ? 1 : car.eng][2] * PU.MIX[car.mix == null ? 1 : car.mix][2]; },
  perf(car, out) {
    const e = car.eng, m = car.mix;
    if (e != null && e !== 1) { const k = PU.ENG[e]; out.vMax *= k[0]; out.accel *= k[1]; }
    if (m != null && m !== 1) { const k = PU.MIX[m]; out.vMax *= k[0]; out.accel *= k[1]; }
    if (car.ers != null) { const d = car.ersMode == null ? 1 : car.ersMode; const q = car.P.ersK || 1; if (car.ers <= 0 || d === 0) { out.vMax *= 1 - 0.015 * q; out.accel *= 1 - 0.06 * q; } else if (d === 2) { out.vMax *= 1 + 0.015 * q; out.accel *= 1 + 0.06 * q; } }
  }
};
/* usure des pneus due aux réglages (1 = voiture neutre) : lue par la conduite et par l'écran des réglages.
   La chaleur suit le même sens : un pneu peu gonflé s'écrase, il accroche plus, chauffe et s'use (avant : il refroidissait, et la pression basse faisait perdre du temps) */
const setupWear = (S, F, K) => (1 + 0.06 * S.camber * F.camber * K) * (1 - 0.05 * S.press * F.press * K) * (1 + 0.02 * S.stiff * F.stiff * K);
/* humidité de la piste sous une voiture ; sans position connue, celle de toute la piste */
const wetAt = (car) => (car.pj ? TrackState.wetAt(car.pj.s, car.pj.lat, car.wetRef) : Weather.wet);
function carPerf(car, out) {
  out = out || _perf;
  const P = car.P, dk = car.draft, tot = car.dmg / 100, Q = car.pz || Pieces.ZERO;
  /* chaque pièce a son effet (05o-pieces.js) : moteur → vitesse de pointe, boîte → reprises, suspensions et pontons → adhérence.
     Avant, un choc à l'avant coûtait 30 % de vitesse de pointe même quand le moteur était à l'arrière */
  const eng = Q.eng / 100, gbx = Q.gbx / 100, aero = (Q.fw + Q.rw) / 200, fl = Q.floor / 100, sus = (Q.sFL + Q.sFR + Q.sRL + Q.sRR) / 400, sd = (Q.sideL + Q.sideR) / 200;
  const dK = clamp(P.draftK || 1, 0.15, 1.35);          // aspiration propre à la catégorie (avant : jamais sous la moitié de celle du stock-car, même en tondeuse)
  out.vMax = P.vMax * clamp(1 - 0.24 * eng - 0.05 * aero - 0.05 * fl - 0.04 * sd - 0.12 * tot, 0.4, 1) * (1 + PH.draftV * dk * dK);
  out.accel = P.accel * clamp(1 - 0.22 * gbx - 0.14 * eng - 0.10 * tot, 0.35, 1) * (1 + PH.draftA * dk * dK) * (car.boostT > 0 ? 1 + (P.restartK || 0) : 1);          // volet C : draftK compte aussi en accélération, plafonné
  out.grip = P.grip * clamp(1 - 0.24 * sus - 0.08 * fl - 0.10 * sd - 0.05 * tot, 0.55, 1) * (1 - PH.draftGrip * dk * (P.dirty == null ? 1 : P.dirty)) * tireWearGrip(car.tire) * (car.tireF != null ? 1 - 0.04 * Math.abs(car.tireF - car.tireR) : 1) * Cond.grip;          // A33 : un essieu plus usé déséquilibre la voiture
  out.brake = P.brake * clamp(1 - 0.25 * tot, 0.6, 1);
  // --- gommes, météo, réglages de la voiture, carburant, vent
  const v = Math.abs(car.vf), vr = Math.min(v / 70, 1.3), C = COMP[car.comp | 0] || COMP[1], S = car.S, K = Phys.setupK, F = car.fx || SETUP_FX;          // F : poids de chaque réglage dans ce sport (05z-sports.js)
  let g = C.grip * (car._optTire ? 1.045 : 1), vm = 1, ac = 1, br = 1;          // train option stock-car (05z-trains.js) : plus tendre, plus d'adhérence
  const wet = Weather.wet > 0 ? wetAt(car) : 0;          // humidité sous la voiture : la trajectoire sèche avant le reste
  g *= compWet(C, wet, v, Phys.wetK, Phys.aqua, P.wetK || 1);
  if (Phys.temp) g *= tireTempGrip(car);
  if (car.gd || car.sf) g *= 1 - Phys.sale * (0.14 * (car.gd || 0) + 0.08 * (car.sf || 0));          // pneus salis par l'herbe, ou gomme brûlée par une glissade (stepCar)
  if (P.rainK) g *= 1 + P.rainK * wet;
  if (P.aero) g *= aeroF(P.aero, v);          // appui aérodynamique (avant : aucun, l'adhérence était la même à 60 et à 340 km/h)
  const gB = g;          // adhérence des pneus (gomme, pluie, température, appui) : elle limite aussi le freinage
  if (S) {
    const df = P.flat ? 0 : S.df * F.df;          // sans ailerons, pas de réglage d'appui
    g *= 1 + 0.018 * df * K * vr * vr + 0.008 * S.camber * F.camber * K - 0.006 * S.press * F.press * K;
    vm *= 1 - 0.012 * df * K + 0.004 * S.press * F.press * K + 0.008 * S.gear * F.gear * K; ac *= 1 - 0.025 * S.gear * F.gear * K; br *= 1 + 0.010 * S.bias * F.bias * K - 0.005 * S.camber * F.camber * K;
  }
  if (Phys.fuel) { const fm = car.fuel * FUEL.kg / 1500; vm *= 1 - 0.08 * fm; ac *= 1 - 0.9 * fm; br *= 1 - 0.6 * fm; g *= 1 - 0.35 * fm; }
  if (car.lest) { const fm = car.lest / 1500; vm *= 1 - 0.08 * fm; ac *= 1 - 0.9 * fm; br *= 1 - 0.6 * fm; g *= 1 - 0.35 * fm; }          // lest des vainqueurs (15o-rules2.js) : le même effet qu'un poids d'essence
  vm *= 1 - 0.0045 * Phys.windK * Weather.head(car);
  out.grip *= g * Track.gripK; out.vMax *= vm; out.accel *= ac; out.brake *= br * clamp(gB * (Track.dirt ? 0.8 : Track.gripK) * Cond.grip * tireWearGrip(car.tire), 0.25, 1.5);      // le freinage suit l'adhérence : pluie, glace, terre, pneus froids ou usés (avant : seule la terre battue comptait). L'IA et les aides le savent
  if (car.push || car.tail) out.vMax *= 1 + 0.028 * (car.push || 0) + 0.02 * Math.min(1, car.tail || 0);
  if (car.p2pT > 0) { out.vMax *= P.pushV || 1.035; out.accel *= P.pushA || 1.08; }          // push-to-pass des monoplaces d'ovale (audit 8, lot D, 15n-race.js)                                   // poussé par la voiture de derrière (poussette) : le duo va plus vite
  Mech.perf(car, out, vr); PU.perf(car, out);
  return out;
}

/* ---- glissade : la caisse en travers de la trajectoire ----
   car.sb : angle entre la caisse et la trajectoire (rad, positif = nez vers la gauche). stepCar calcule le mouvement dans l'axe de la
   trajectoire (car.th − car.sb), puis tourne la caisse : la voiture reste conduisible à 40° de dérive, et une vraie perte
   d'adhérence (car.vl) s'ajoute toujours par-dessus. Chocs, murs, caméra, traces et points lisent la vraie caisse (car.th).
   • Terre : l'angle vient avec la charge du virage ; les gaz l'ouvrent, lever le pied au braquage le lance.
   • Drift : volant + frein (ou volant à fond, gaz ouverts) lance le dérapage, car.sd garde son côté ; volant dans le virage = plus d'angle
     et plus serré, volant relâché = la voiture se remet droite toute seule, contre-braquage franc = la voiture repart de l'autre côté. */
const SL = { st: 0, brk: 0 };          // commandes rendues par slideStep : direction de la trajectoire et frein
const sideSpeed = (c) => c.vx * Math.cos(c.th) - c.vz * Math.sin(c.th);          // vitesse de travers réelle de la caisse (traces, fumée, son)
const glisse = (c) => Math.max(0, Math.abs(sideSpeed(c)) - 1.1 * ((c.P && c.P.apT) || 0) * Math.hypot(c.vx, c.vz));          // ce qui dépasse l'angle normal du pneu : la vraie glissade (m/s), celle qui fume et laisse des traces
function slideStep(car, h, v, grip, thr, brk, surf) {
  const A = car.P.slDeg * Math.PI / 180, dr = car.P.drift, st = clamp(car.steer, -1, 1); SL.st = car.steer; SL.brk = brk;
  const ok = v > 6 && !car.out && !car.flip && !car.pit && !car.hold && surf < 2 && (dr || Track.dirtAt(car.pj.s));
  let want = 0, tau = 0.24;
  if (ok) {
    const load = clamp((Math.abs(car.w) * v / grip - 0.3) / 0.6, 0, 1), side = Math.sign(car.w), fast = clamp((v - 6) / 6, 0, 1);
    if (dr && !car.ai) {
      if (!car.sd && v > 8 && Math.abs(st) > 0.3 && (brk > 0.2 || (thr > 0.7 && Math.abs(st) > 0.7 && load > 0.9))) car.sd = Math.sign(st);
      if (car.sd) {
        const k = st * car.sd, a = Math.abs(car.sb);
        if (k < -0.55 && a < 0.14) car.sd = -car.sd;          // appel contre-appel : elle bascule dans l'autre sens
        else {
          want = k < -0.55 ? 0 : car.sd * A * clamp(0.62 + 0.42 * k + 0.12 * brk - (brk > 0.2 ? 0 : 0.55 * (1 - thr)), 0, 1.1) * smooth01((k + 0.05) / 0.3); SL.brk = brk * 0.3;          // le frein sert de frein à main : il bloque l'arrière, il n'arrête pas la voiture
          SL.st = car.sd * clamp(0.52 + 0.55 * k, -0.25, 1);
          if (Math.abs(want) < 0.08 && a < 0.1) car.sd = 0;
        }
      }
    } else want = side * A * smooth01(load) * fast * (dr ? 0.9 : clamp(0.62 + 0.38 * thr + (thr < 0.2 || brk > 0.2 ? 0.45 * Math.abs(st) : 0), 0, 1.15));
  } else car.sd = 0;
  if (dr && want && want * car.sb < 0) tau = 0.17;          // la bascule est plus vive que la mise en travers
  car.sb += clamp((want - car.sb) * (1 - Math.exp(-h / tau)), -3.2 * h, 3.2 * h);
  if (!want && Math.abs(car.sb) < 0.002) car.sb = 0;
  return dr ? 2.4 * Math.abs(Math.sin(car.sb)) : 0;          // m/s² perdus en travers (gomme arrachée)
}

/* antipatinage : part de la puissance qui fait glisser l'arrière d'une voiture d'époque, avec l'aide complète, moyenne, sans aide */
const TC_PO = [0.45, 0.7, 1], aidOff = (car) => !!(car.P.slDeg || Track.dirt || car.fun);          // ABS et antipatinage : sans objet sur terre, en drift, en rallycross et en Kart fun
/* direction suivie par la voiture (rad). En virage, la caisse est toujours un peu tournée vers l'intérieur (l'angle du pneu, P.ap) : viser
   un point avec car.th ferait élargir ; au-delà de 14°, c'est un tête-à-queue, et le cap de la caisse compte de nouveau */
const capRoute = (car) => car.th - (car.sb || 0) + clamp(Math.atan2(car.vl || 0, Math.max(3, Math.abs(car.vf || 0))), -0.25, 0.25) * clamp((car.vf - 4) / 6, 0, 1);
function stepCar(car, h) {
  const pj = car.pj;
  if (car.hold) { car.vx = 0; car.vz = 0; car.w = 0; }          // frein de parking (arrêt aux stands) : immobile, même si on la pousse
  if (car.impact > 0) car.impact = Math.max(0, car.impact - 12 * h);          // un choc s'oublie en une demi-seconde (avant : jamais ; une touchette et le score de drift restait bloqué jusqu'à l'arrivée)
  if (car.sb && car.touchT > 0 && car.impact > 5) { car.w *= 0.8; car.sb = car.sd = 0; }          // gros choc en travers : l'angle devient une vraie perte d'adhérence, à rattraper
  car.th -= car.sb;          // axe de la trajectoire (voir slideStep) ; la caisse est remise en travers à l'intégration
  const sinT = Math.sin(car.th), cosT = Math.cos(car.th);
  let vf = car.vx * sinT + car.vz * cosT;          // vitesse selon l'axe de la voiture
  let vl = car.vx * cosT - car.vz * sinT;          // vitesse latérale (vers la gauche)
  const vfStart = vf;

  // surface sous la voiture, caractéristiques effectives
  let surf = Track.surfaceAt(pj.lat);
  if (surf === 2 && Track.inPit(pj.s, pj.lat)) surf = 0;     // dalle des stands
  else if (surf && ((car.fun && KartFun.lane(pj.s, pj.lat)) || Vif.chemin(pj.s, pj.lat))) surf = 0;          // raccourci du mode Kart fun, ou du circuit vivant
  else if (surf === 2 && Track.gravelAt && Track.gravelAt(pj.s, pj.lat)) surf = 3;          // bac à gravier : on s'y enfonce et on ralentit fort
  else if (surf === 2 && Track.def.rails && Barriers.runoff(pj.s, pj.lat) === 1) surf = 1;          // dégagement en asphalte (rambardes variables) : adhérence du bas-côté
  car.surface = surf;
  const P = car.P, kerb = surf < 2 && !car.fun && Track.kerbAt(pj.s, pj.lat);
  /* sol particulier du circuit (03-track.js, Track.solAt : neige, glace, boue, sable, gravier) : adhérence, freinage, résistance (m/s²), secousses, tendance à glisser */
  const sol = car.sol = Track.solAt && surf < 2 ? Track.solAt(pj.s, pj.lat) : null;
  const gripK = sol ? sol.grip : surf === 0 ? 1 : surf === 1 ? PH.gripApron : surf === 3 ? PH.gripGrass * 0.85 : PH.gripGrass;
  const pf = carPerf(car), vMax = pf.vMax, accel = pf.accel, grip = pf.grip * gripK * (kerb ? 1 - P.kerb * (0.6 + 0.4 * Math.sin(pj.s * 2.4)) : 1);          // vibreur : la roue saute de dent en dent (une tous les 2,6 m)

  // --- longitudinal ---
  const flip = !!car.flip, dead = car.out || car.hs, thr = dead || flip || (Phys.fuel && car.fuel <= 0) ? 0 : car.thr, brk0 = dead ? Math.max(car.brk, 0.35) : flip ? 0 : car.brk;
  SL.st = car.steer; SL.brk = brk0; if (car.P.slDeg || car.sb) vf = Math.max(Math.min(vf, 6), vf - h * slideStep(car, h, Math.hypot(vf, vl), grip, thr, brk0, surf));
  const brk = SL.brk;
  const gk = Gearbox.step(car, vf, h);                                              // boîte : 1 en automatique ; rupteur / sous-régime / embrayage en manuel   // une voiture hors d'usage (ou sans carburant) n'a plus de moteur
  let po = 0;          // part de l'adhérence arrière prise par la puissance (époques, 05y-epoques.js)
  if (P.lag) { const t0 = car.spool || 0; car.spool = t0 + (thr - t0) * (1 - Math.exp(-h / (thr > t0 ? 0.65 : 0.3))); }          // turbo : il lui faut du temps pour souffler
  if (thr > 0) {
    const k = clamp(vf / vMax, 0, 1.3);
    let ac = accel * thr * gk * (1 - Math.pow(k, PH.accelExp)); const sp = P.lag ? smooth01(car.spool) : 1;
    if (P.lag) ac *= 1 - P.lag * (1 - sp);
    if (P.pwr) {
      po = P.pwr * thr * sp * gk * (1 - Math.min(1, k));
      if (car.ai) { ac *= 1 - 0.6 * po * Math.min(1, Math.abs(car.aLat || 0) / Math.max(4, grip)); po = 0; }          // les adversaires dosent les gaz : ils perdent un peu de poussée au lieu de glisser
      else po *= TC_PO[car.tcOff | 0];          // antipatinage : il dose pour toi
    }
    /* sans antipatinage (réglage « tc », docs/AIDES.md) : trop de gaz en sortie de virage lent ou au départ, les roues arrière patinent :
       moins de poussée, et l'arrière s'échappe si la voiture tourne. Juste avant (70 à 85 % de gaz au départ), les pneus donnent tout : 2 % de poussée en plus */
    if (car.tcOff && !car.ai) {
      const lat = Math.min(1, Math.abs(car.aLat || 0) / Math.max(4, grip)), low = 1 - clamp(vf / (0.5 * P.vMax), 0, 1), u = gk * (0.55 + 0.65 * low) * clamp(accel / Math.max(4, grip) / 0.45, 0.5, 1.6);
      const live = surf < 2 && !aidOff(car) && !car.hold && vf > -1, want = live ? clamp((thr * u + 0.5 * lat * lat - 1) * 1.8, 0, 1) : 0, K = car.tcOff === 2 ? 1 : 0.35, top = live ? clamp((1 - 0.5 * lat * lat) / Math.max(0.1, u), 0.5, 1) : 1;          // top : les gaz qui suffisent
      car.spinK = (car.spinK || 0) + (want * K - (car.spinK || 0)) * (1 - Math.exp(-h / 0.1)); if (live) ac *= (1 + 0.02 * K) * lerp(1, Math.min(1 / top, 1 / thr), K) * (1 - 0.6 * car.spinK); po = Math.min(0.7, po + 0.55 * car.spinK * lat);
    }
    vf += ac * h;
  } else if (car.spinK) car.spinK = 0;
  if (car.drs && vf > 25 && vf < car.P.vMax * (car.drsCap || 1.06)) vf += (car.drsA || 1.5) * h;          // aileron mobile ouvert : moins de traînée (audit 8, lot D : réglable ; avant, surcouche de 15n-race.js)
  if (thr < 1) {   // résistance à l'avancement quand on lève le pied
    const c = (PH.coastA + PH.coastB * vf * vf) * (1 - thr) * h;
    vf = vf > 0 ? Math.max(0, vf - c) : Math.min(0, vf + c);
  }
  /* sans ABS (réglage « abs ») : pédale trop enfoncée, les roues avant se bloquent : on freine moins bien, la voiture tire tout droit et la gomme
     brûle. Le seuil baisse quand on tourne. Juste avant le blocage, on freine 3 % plus fort qu'avec l'ABS */
  let bk = 1; car.lockK = 0;
  if (car.absOff && !car.ai && brk > 0 && vf > 4 && surf < 2 && !dead && !aidOff(car)) {
    const lim = 0.88 - 0.25 * Math.min(1, Math.abs(car.aLat || 0) / Math.max(4, grip)), q = car.lockK = smooth01((brk - lim) / 0.1) * smooth01((vf - 4) / 5);
    bk = Math.min(brk * 1.2, 1.03) / brk * (1 - q) + 0.84 * q;
  }
  if (brk > 0) {
    if (vf > 0.3) vf = Math.max(0, vf - pf.brake * (sol ? sol.brake : gripK) * brk * bk * h);          // sur l'herbe ou le gravier, on freine aussi mal qu'on tourne
    else if (dead) vf = Math.min(0, vf + pf.brake * gripK * brk * h);          // épave : elle freine et s'arrête (avant : elle repartait toute seule en marche arrière)
    else if (thr <= 0) vf = Math.max(-(car.revMax || PH.revMax), vf - PH.revAccel * brk * h);   // marche arrière (vitesse propre au véhicule)
  }
  const cap = car.capV || (car.capFree ? 0 : Caution.cap);          // capFree : sous voiture virtuelle, le joueur tient lui-même l'allure (15zzzj-direction.js)
 
  if (cap > 0 && vf > cap + 1) vf = Math.max(cap + 1, vf - 9 * h);           // vitesse imposée sous neutralisation (voiture de sécurité)
  if ((Track.hasRelief || Track.bridge) && !car.hold) { const cr = Math.cos(car.th - pj.th); vf -= 9.81 * Track.slopeAt(pj.s) * cr * h; }          // pente (audit 6) : une montée freine, une descente lance la voiture (avant : décor seulement)
  /* l'herbe et le gravier freinent fort à haute vitesse, peu à basse vitesse : on ralentit, puis on repart (avant : une voiture y restait collée à 40 km/h) */
  if (surf >= 2) { const d = Math.exp(-PH.grassDrag * (surf === 3 ? 2.2 : 1) * Math.abs(vf) / (Math.abs(vf) + 14) * h); vf *= d; vl *= d; }
  if (car.fq > 0 && vf > 5) vf -= 9 * car.fq * Math.min(1, vf / 60) * h;          // l'eau retient la voiture (flaques, 15zn-matieres.js)
  if (sol && sol.drag) vf -= Math.sign(vf) * Math.min(Math.abs(vf), sol.drag * h);
  if (flip) { vf *= Math.exp(-0.9 * h); vl *= Math.exp(-0.7 * h); }               // tonneau : la voiture glisse et ralentit fort

  // --- direction : le taux de rotation visé est plafonné par l'adhérence (=> sous-virage, pas de tête-à-queue gratuit)
  const sp = Math.abs(vf);
  // nez contre une protection, gaz et volant : les roues avant font pivoter la voiture contre l'obstacle (avant, elle restait plantée)
  if (car.touchT > 0) car.touchT -= h;
  const spS = car.touchT > 0 && thr > 0.2 && sp < 2 ? Math.max(sp, 1.6 * thr) : sp;
  const wGeom = spS * Math.tan(PH.maxSteer) / (car.wb || CFG.car.wheelbase) * (spS > sp ? 1 : Math.sign(vf));
  const S = car.S, KS = Phys.setupK, F = car.fx || SETUP_FX, bal = (S ? S.bal * F.bal * KS : 0) + (car.kBal || 0), bias = (S ? S.bias * F.bias * KS : 0) + (car.kBias || 0), stiff = S ? S.stiff * F.stiff * KS : 0;      // kBal / kBias : propres au kart (15zo-karting.js)
  /* poids qui bascule (car.lt : -1 tout sur l'avant, 1 tout sur l'arrière) : il met un moment à passer, plus long sur une voiture lourde et souple.
     Freiner ou lever le pied charge l'avant, la voiture plonge vers l'intérieur ; plein gaz, le nez s'allège et elle élargit */
  car.lt = (car.lt || 0) + (clamp((car.aLong || 0) / Math.max(6, grip), -1, 0.7) - (car.lt || 0)) * (1 - Math.exp(-h / P.ltT));
  /* audit 8 (lot B) : seuil de décrochage de la discipline (P.stab, 05c-bodies.js) ou aide de stabilité du joueur (car.esp, la plus serrée des deux) :
     rien sur la terre battue ; en survirage, au-delà de b0 degrés de dérive, le plafond de rotation descend de 1,1 × l'adhérence vers cl × l'adhérence (atteint à b1).
     Avant, tout surplus de braquage devenait glisse : 19° de dérive au plein braquage pour un Grand Prix, quand l'IA ne passe jamais 1,5° */
  const dz = Track.dirt, sA = dz ? null : car.P.stab, sE = car.esp && !car.P.slide && !dz ? espLv(car) : null, sb = sA && sE ? (sE[0] < sA[0] ? sE : sA) : sA || sE, so = sb ? P.ap * (sb === sE ? (car.esp === 2 ? 0.75 : 0.95) : 1.05) : 0;          // so : ces seuils se comptent au-delà de l'angle normal du pneu
  const capK = sb && car.w * vl < 0 && vf > 1 ? lerp(1.1, sb[2], smooth01((Math.atan2(Math.abs(vl), vf) * 57.3 - so - sb[0]) / (sb[1] - sb[0]))) : 1.1;
  /* le nez décroche le premier : passé l'angle du pneu, garder le volant braqué ne fait presque plus tourner. La voiture glisse un peu, elle prévient, et
     elle ne part que si on insiste. Un adversaire corrige tout seul (plafond plus bas) */
  const nez = car.fun ? 1 : 1 - (car.ai ? 0.24 : 0.145) * smooth01((Math.abs(vl) / (P.apT * (sp + 1.5)) - 0.75) / 1.1) * (car.w * vl < 0 ? 1 : 0);
  const wCap = capK * nez * grip * (1 + 0.5 * po) / Math.max(sp, 4) * (1 + 0.012 * bal) * (1 - P.lt * car.lt) * (1 - 0.010 * Math.max(0, -bias) * brk) * (1 - 0.65 * car.lockK);      // équilibre : sur-vireur = la voiture tourne plus volontiers
  const st = flip ? 0 : clamp(SL.st + car.pull, -1, 1);        // `pull` : la direction dérive après un choc
  const shaped = Math.sign(st) * Math.pow(Math.abs(st), 1.25);
  const wTarget = shaped * Math.min(Math.abs(wGeom), wCap) * (vf >= 0 ? 1 : -1);
  // Quand la voiture dérape (cap ≠ trajectoire), les pneus ne guident plus : la rotation n'obéit plus au volant
  // et s'éteint lentement => un tête-à-queue dure plusieurs secondes au lieu d'être amorti en 0,1 s.
  const slip = Math.abs(vl) / (sp + 3), sl = smooth01((slip - (Math.max(0.1, P.apT * 1.6) - 0.012 * bal - 0.01 * bias * brk)) / 0.5);      // sur-vireur / freins arrière : la voiture décroche plus tôt ; freins avant : plus tard
  // les pneus ne peuvent changer la rotation que d'une quantité limitée par seconde (adhérence saturée) : un choc
  // qui lance la voiture en rotation à haute vitesse ne s'éteint donc pas en un instant, le glissement a le temps de s'installer
  const maxDw = (PH.yawAcc + PH.yawAccLow * (1 - Math.min(sp / 40, 1))) * P.yaw * h;
  // contre-braquage : quand le volant s'oppose à la rotation, les pneus gardent plus d'autorité => une glissade se rattrape
  const counter = Math.abs(car.w) > 0.05 && (wTarget - car.w) * car.w < 0;
  car.w += clamp((wTarget - car.w) * (1 - Math.exp(-h / (P.tau * (1 - 0.045 * stiff)))) * (1 - (counter ? PH.counterLoss : 0.92) * sl), -maxDw, maxDw);
  if (sl > 0) car.w *= Math.exp(-h * (0.4 + 0.5 * Math.min(sp / 30, 1)) * sl);

  // --- adhérence latérale : l'écart entre le cap et la trajectoire est « mangé » par les pneus (max = grip)
  /* ellipse d'adhérence (audit 6) : en freinant fort, il reste moins d'adhérence pour tourner (74 à 100 %), la voiture élargit.
     Le sens inverse (moins de freinage en plein virage) a été essayé puis retiré : l'IA ne le prévoyait pas et les accrochages
     doublaient (karting : 38 contacts entre karts par course sans lui, 76 à 96 avec) */
  /* courbe du pneu (grande refonte 1.1) : il lui faut un angle pour pousser (x = 1 à l'angle P.ap où il donne tout), la caisse se tourne donc un peu
     avant la limite ; au-delà, il perd doucement P.drop de son adhérence : il chante, la voiture glisse un peu, puis elle part. Avant : aucune
     dérive jusqu'à la limite, puis tout d'un coup */
  const tx = Math.abs(vl) / (P.apT * (1 + (sol ? sol.loose : 0)) * (sp + 1.5)), tf = tx < 1 ? tx * (3 - 3 * tx + tx * tx) : 1 - P.drop * smooth01((tx - 1) / 2.5);
  car.tx = tx;
  const dvMax = grip * tf * (1 - po) * (1 + 0.3 * P.lt * Math.min(0, car.lt)) * h * Math.sqrt(1 - 0.45 * brk * brk * (vf > 0.3 ? 1 : 0)), dv = clamp(-vl, -dvMax, dvMax);
  vl += dv;
  vf -= Math.abs(dv) * PH.scrub * (car.kScrub || 1) * Math.sign(vf);   // un virage serré coûte de la vitesse (kart : plus, tant que l'essieu rigide frotte)

  // --- intégration ---
  car.vx = vf * sinT + vl * cosT;
  car.vz = vf * cosT - vl * sinT;
  car.th += car.w * h + car.sb;
  car.x += car.vx * h; car.z += car.vz * h;

  // usure des pneus : charge latérale (virages), freinage et temps
  if (!car.hold) {
    const wet = Weather.wet > 0 ? wetAt(car) : 0;          // des pneus pluie s'épargnent en roulant dans l'humide, à côté de la trajectoire sèche
    const C = COMP[car.comp | 0] || COMP[1], load = Math.min(Math.abs(car.aLat) / 24, 1.4);
    let wm = C.wear * (car._optTire ? 1.55 : 1) * Phys.wearK * (S ? setupWear(S, F, KS) : 1);          // l'option s'use vite : c'est le prix de l'adhérence
    wm *= fond(C, wet);                                                       // pneus pluie sur le sec : ils fondent
    { const dw = CFG.tire.rate * RaceK.wear * (car.P.wear || 1) * Cond.wear * wm * (CFG.tire.base + Math.pow(load, 1.5) + 0.3 * brk + 3 * car.lockK + 1.5 * (car.spinK || 0)) * h;
      if (car.tireF == null || car.tire < car.tireF - 0.002 || car.tire < car.tireR - 0.002) { car.tireF = car.tire; car.tireR = car.tire; }          // A33 : usure par essieu (freinage devant, motricité et glisse derrière)
      car.tireF = Math.min(1, car.tireF + dw * (0.85 + 0.7 * brk + 1.2 * car.lockK)); car.tireR = Math.min(1, car.tireR + dw * (0.85 + 0.5 * (car.thr || 0) + 1.5 * (car.spinK || 0)));
      car.tire = Math.min(1, Math.max(car.tire + dw, (car.tireF + car.tireR) / 2)); }
    /* surface de la gomme, dans tous les modes : l'herbe et le gravier la salissent, elle se nettoie en 100 m (Facile) à 220 m (Réaliste) sur la piste ; une glissade la brûle,
       elle revient en quelques secondes. Rien sur la terre battue ni en drift, où l'on roule ainsi ; une voiture d'époque, qui glisse toujours, le sent moins */
    if (!Track.dirt && !car.fun && !car.P.slDeg) {
      if (surf >= 2) car.gd = Math.min(1, (car.gd || 0) + h * (sp > 3 ? (surf === 3 ? 1.6 : 0.9) : 0)); else if (car.gd) { car.gd -= sp * h / (220 * Phys.sale); if (car.gd < 0.01) car.gd = 0; }
      if (sl > 0.05 || car.sf) { car.sf = clamp((car.sf || 0) + h * ((surf < 2 && sp > 8 ? 1.1 * sl / (1 + (car.P.loose || 0)) : 0) - 0.28 * (car.sf || 0)), 0, 1); if (car.sf < 0.01) car.sf = 0; }
    }
    if (Phys.temp) {                                                                                           // température : les virages et les freinages chauffent, l'air refroidit (plus quand c'est mouillé)
      /* audit 8 (lot B) : moins de chaleur (avant 6 : 106 à 115 °C en Grand Prix comme en stock-car, loin au-dessus des tendres) ; une glissade
         chauffe ; la gomme a sa chaleur (hk) et sa masse thermique (tm) */
      /* A33 : l'avant chauffe au freinage (et au blocage), l'arrière à la motricité et à la glisse.
         Un changement de train pose car.tt de l'extérieur : les deux essieux repartent de là. */
      if (car.ttF == null || Math.abs(car.tt - (car.ttF + car.ttR) / 2) > 0.5) { car.ttF = car.tt; car.ttR = car.tt; }
      const kh = C.hk * (S ? 1 - 0.02 * S.press * F.press * KS + 0.02 * S.camber * F.camber * KS : 1), base = kh * TIRE_HEAT * Math.pow(load, 1.5);          // pression et carrossage jouent sur toute la chaleur, freinage et glisse compris
      const hF = base + kh * (3.4 * brk + 5 * car.lockK + 3 * sl), hR = base + kh * (2.2 * (car.thr || 0) * Math.min(1, sp / 40) + 9 * sl + 2 * (car.spinK || 0));
      const cF = (car.ttF - Weather.tTrack) * 0.045 * (0.4 + 0.6 * Math.min(sp / 70, 1)) * (1 + 1.4 * wet);
      const cR = (car.ttR - Weather.tTrack) * 0.045 * (0.4 + 0.6 * Math.min(sp / 70, 1)) * (1 + 1.4 * wet);
      car.ttF = clamp(car.ttF + (hF - cF) / (C.tm || 1) * h, 0, 160);
      car.ttR = clamp(car.ttR + (hR - cR) / (C.tm || 1) * h, 0, 160);
      car.tt = (car.ttF + car.ttR) / 2;
    }
  }
  collideWalls(car);
  Track.project(car.x, car.z, pj, pj.s);
  car.vf = vf; car.vl = vl;
  car.vs = car.vx * Math.sin(pj.th) + car.vz * Math.cos(pj.th);   // vitesse le long de la piste (≠ vf quand on dérape)
  car.aLong = h > 1e-6 ? (vf - vfStart) / h : 0;   // garde : un pas nul ne doit jamais produire de NaN
  car.aLat = vf * car.w;
}

/* ---- contact avec une paroi : impulsion d'un corps rigide 2D (rebond + frottement + rotation) ----
   (rx,rz) : point de contact relatif au centre ; (nx,nz) : normale qui pointe vers la voiture.
   Convention : vitesse d'un point = v + ω·(rz, -rx) ; couple d'une impulsion J = rz·Jx - rx·Jz. */
function resolveContact(car, rx, rz, nx, nz, pen, e, mu, mat) {
  const pc = Math.min(pen, 0.5); car.x += nx * pc; car.z += nz * pc;          // au plus 50 cm par contact : une voiture trop enfoncée est repoussée en douceur, plus téléportée
  const w = car.w;
  let cvx = car.vx + w * rz, cvz = car.vz - w * rx;
  const vn = cvx * nx + cvz * nz;
  const tx = -nz, tz = nx, vt0 = Math.abs(cvx * tx + cvz * tz);
  if (vt0 > car.scrapeSpd) car.scrapeSpd = vt0;      // vitesse de frottement contre la paroi (étincelles, usure)
  if (vn >= 0) return 0;
  const invM = 1 / car.mass, invI = 1 / car.inertia;
  const rn = rz * nx - rx * nz;
  const ee = -vn > 1.5 ? e : 0;                      // pas de rebond pour les contacts rasants
  const j = -(1 + ee) * vn / (invM + rn * rn * invI);
  car.vx += j * nx * invM; car.vz += j * nz * invM; car.w += j * rn * invI;
  cvx = car.vx + car.w * rz; cvz = car.vz - car.w * rx;
  const vt = cvx * tx + cvz * tz, rt = rz * tx - rx * tz;
  const jt = clamp(-vt / (invM + rt * rt * invI), -mu * j, mu * j);
  car.vx += jt * tx * invM; car.vz += jt * tz * invM; car.w += jt * rt * invI;
  if (-vn > car.impact) car.impact = -vn;
  if (-vn > CFG.damage.free) Impacts.push({ a: car, b: null, vn: -vn, nx, nz, rx, rz, rbx: 0, rbz: 0, mat: mat || null });
  return -vn;
}

const _wp = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
function collideWalls(car) {
  const hl = car.hl, hw = car.hw; if (car.fpg) return;          // dans un passage secret (05sg-circuits-fous.js)
  for (let it = 0; it < 3; it++) {
    const sinT = Math.sin(car.th), cosT = Math.cos(car.th);
    let worst = 0, nx = 0, nz = 0, rx = 0, rz = 0, mat = null;
    for (let k = 0; k < 4; k++) {   // 4 coins du rectangle orienté
      const a = (k & 1) ? hw : -hw, b = (k & 2) ? hl : -hl;
      const cx = a * cosT + b * sinT, cz = -a * sinT + b * cosT;
      Track.project(car.x + cx, car.z + cz, _wp, car.pj.s);
      let pen = 0, sg = 0;
      if (Track.cross && Track.nearCross(_wp.s, 28)) continue;                     // circuit en 8 : pas de mur dans le croisement
      // protections (04g-barriers.js) : mur, pneus, paille… ; côté intérieur, derrière les boîtes devant les stands (03b-pits.js)
      const ol = Barriers.outer(_wp.s);
      if (_wp.lat < ol) { pen = ol - _wp.lat; sg = 1; }
      else { const il = Barriers.inner(_wp.s); if (_wp.lat > il) { pen = _wp.lat - il; sg = -1; } }
      let dm = null; const dv = Barriers.divider(_wp.s);          // séparation entre la piste et la voie des stands : on ne coupe plus de l'une à l'autre (sauf une voiture qui va s'arrêter et qu'un choc a laissée côté piste : elle ne reste pas bloquée)
      if (dv === dv && !(car.pit && car.pit.stage === 'in' && car.pj.lat < dv)) { const DH = Barriers.dividerSpan().half; if (car.pj.lat < dv) { if (_wp.lat > dv - DH && _wp.lat - (dv - DH) > pen) { pen = _wp.lat - (dv - DH); sg = -1; dm = Barriers.dividerMat(); } } else if (_wp.lat < dv + DH && dv + DH - _wp.lat > pen) { pen = dv + DH - _wp.lat; sg = 1; dm = Barriers.dividerMat(); } }
      if (pen > worst) { worst = pen; nx = sg * _wp.lx; nz = sg * _wp.lz; rx = cx; rz = cz; mat = dm || (sg > 0 ? Barriers.outerMat(_wp.s) : Barriers.innerMat(_wp.s)); }
    }
    if (worst <= 0) break;
    car.touchT = 0.4;
    const m = mat || BARRIER_MATS.wall;
    if (!m.hard) car.scrapeSoft = true;
    const slow = car.thr > 0.2 && car.vx * car.vx + car.vz * car.vz < 6;          // presque arrêtée contre la protection, on remet les gaz : le nez glisse le long (sinon le frottement la bloquait sur place)
    const vIn = resolveContact(car, rx, rz, nx, nz, worst, m === BARRIER_MATS.wall ? PH.wallE : m.e, (m === BARRIER_MATS.wall ? PH.wallMu : m.mu) * (slow ? 0.12 : 1), m);
    if (m.soak && vIn > 2) { const kk = 1 - m.soak * Math.min(1, vIn / 18); car.vx *= kk; car.vz *= kk; car.w *= kk; }          // pneus, paille : la protection s'écrase et freine la voiture
  }
}

/* ---- collisions voiture / voiture : rectangles orientés (SAT) + impulsion avec masses et inerties ---- */
const _cc = { nx: 0, nz: 0, depth: 0, px: 0, pz: 0 };
function inObb(px, pz, c, tol) {
  const dx = px - c.x, dz = pz - c.z, s = Math.sin(c.th), co = Math.cos(c.th);
  return Math.abs(dx * s + dz * co) <= c.hl + tol && Math.abs(dx * co - dz * s) <= c.hw + tol;
}
/* teste a/b ; si elles se chevauchent : normale (de a vers b), profondeur et point de contact dans `o` */
function obbContact(a, b, o) {
  const sa = Math.sin(a.th), ca = Math.cos(a.th), sb = Math.sin(b.th), cb = Math.cos(b.th);
  const dx = b.x - a.x, dz = b.z - a.z;
  let minPen = 1e9, bx = 0, bz = 0;
  for (let i = 0; i < 4; i++) {                       // axes : avant/gauche de a, avant/gauche de b
    const ax = i === 0 ? sa : i === 1 ? ca : i === 2 ? sb : cb, az = i === 0 ? ca : i === 1 ? -sa : i === 2 ? cb : -sb;
    const ra = a.hl * Math.abs(sa * ax + ca * az) + a.hw * Math.abs(ca * ax - sa * az);
    const rb = b.hl * Math.abs(sb * ax + cb * az) + b.hw * Math.abs(cb * ax - sb * az);
    const dist = dx * ax + dz * az, pen = ra + rb - Math.abs(dist);
    if (pen <= 0) return false;
    if (pen < minPen) { minPen = pen; bx = dist >= 0 ? ax : -ax; bz = dist >= 0 ? az : -az; }
  }
  o.nx = bx; o.nz = bz; o.depth = minPen;
  // point de contact : moyenne des coins de chaque voiture situés dans l'autre
  let sx = 0, sz = 0, n = 0;
  for (let k = 0; k < 8; k++) {
    const c = k < 4 ? a : b, other = k < 4 ? b : a, kk = k & 3, sn = c === a ? sa : sb, cs = c === a ? ca : cb;
    const lx = (kk & 1) ? c.hw : -c.hw, lf = (kk & 2) ? c.hl : -c.hl;
    const px = c.x + lx * cs + lf * sn, pz = c.z - lx * sn + lf * cs;
    if (inObb(px, pz, other, 0.05)) { sx += px; sz += pz; n++; }
  }
  if (n) { o.px = sx / n; o.pz = sz / n; } else { o.px = (a.x + b.x) / 2; o.pz = (a.z + b.z) / 2; }
  return true;
}

function resolveCars(a, b, c) {
  const ia = 1 / a.mass, ib = 1 / b.mass;
  const corr = Math.max(c.depth - 0.01, 0) * 0.85 / (ia + ib);          // séparation répartie selon les masses
  a.x -= c.nx * corr * ia; a.z -= c.nz * corr * ia; b.x += c.nx * corr * ib; b.z += c.nz * corr * ib;
  let rax = c.px - a.x, raz = c.pz - a.z, rbx = c.px - b.x, rbz = c.pz - b.z;
  /* frotter est permis (grande refonte 1.1) : portière contre portière, les pneus tiennent le cap et le contact ne fait presque pas tourner les voitures. Avant, deux
     voitures collées s'empêchaient l'une l'autre de pivoter et filaient tout droit ensemble dans le mur. Un vrai choc, lui, envoie en tête-à-queue ;
     au pas (moins de 30 km/h), on se dégage en pivotant comme avant, sinon un derby finissait en tas */
  { const v = (b.vx - a.vx + b.w * rbz - a.w * raz) * c.nx + (b.vz - a.vz - b.w * rbx + a.w * rax) * c.nz, vit = clamp((Math.min(a.vx * a.vx + a.vz * a.vz, b.vx * b.vx + b.vz * b.vz) - 64) / 130, 0, 1), k = lerp(1, clamp((-v - 1) / 2, 0.15, 1), vit); rax *= k; raz *= k; rbx *= k; rbz *= k; }
  let rvx = (b.vx + b.w * rbz) - (a.vx + a.w * raz), rvz = (b.vz - b.w * rbx) - (a.vz - a.w * rax);
  const vn = rvx * c.nx + rvz * c.nz;
  const tx = -c.nz, tz = c.nx, vt0 = Math.abs(rvx * tx + rvz * tz);
  if (vt0 > a.scrapeSpd) a.scrapeSpd = vt0; if (vt0 > b.scrapeSpd) b.scrapeSpd = vt0;   // frottement carrosserie contre carrosserie
  if (vn >= 0) return;                                                    // elles s'écartent déjà
  const avx = a.vx, avz = a.vz, bvx = b.vx, bvz = b.vz, aw = a.w, bw = b.w;          // audit 8 (lot E) : vitesses (et lacet) d'avant le choc, pour les commissaires (Rules.fault)
  const ran = raz * c.nx - rax * c.nz, rbn = rbz * c.nx - rbx * c.nz;
  const e = -vn > 2 ? PH.carE : 0;
  const j = -(1 + e) * vn / (ia + ib + ran * ran / a.inertia + rbn * rbn / b.inertia);
  a.vx -= j * c.nx * ia; a.vz -= j * c.nz * ia; a.w -= j * ran / a.inertia;
  b.vx += j * c.nx * ib; b.vz += j * c.nz * ib; b.w += j * rbn / b.inertia;
  rvx = (b.vx + b.w * rbz) - (a.vx + a.w * raz); rvz = (b.vz - b.w * rbx) - (a.vz - a.w * rax);
  const vt = rvx * tx + rvz * tz, rat = raz * tx - rax * tz, rbt = rbz * tx - rbx * tz;
  const jt = clamp(-vt / (ia + ib + rat * rat / a.inertia + rbt * rbt / b.inertia), -PH.carMu * j, PH.carMu * j);
  a.vx -= jt * tx * ia; a.vz -= jt * tz * ia; a.w -= jt * rat / a.inertia;
  b.vx += jt * tx * ib; b.vz += jt * tz * ib; b.w += jt * rbt / b.inertia;
  if (-vn > a.impact) a.impact = -vn; if (-vn > b.impact) b.impact = -vn;
  if (-vn > CFG.damage.free) Impacts.push({ a, b, vn: -vn, nx: c.nx, nz: c.nz, rx: c.px - a.x, rz: c.pz - a.z, rbx: c.px - b.x, rbz: c.pz - b.z, avx, avz, bvx, bvz, aw, bw });
}

function collideCars(cars) {
  for (let i = 0; i < cars.length; i++) {
    const a = cars[i]; if (a.gone) continue;
    for (let j = i + 1; j < cars.length; j++) {
      const b = cars[j]; if (b.gone) continue;
      const fun = a.fun && b.fun, mx = fun ? 12 : 7, ml = fun ? 8 : 5.4, ds = Track.wrapDelta(a.pj.s, b.pj.s); if (ds > mx || ds < -mx) continue;          // géants du mode fun : on regarde plus loin
      const dl = a.pj.lat - b.pj.lat; if (dl > ml || dl < -ml || (fun && Fun.apart(a, b))) continue;
      if (a.ghostT > 0 || b.ghostT > 0) {          // voiture fantôme (juste remise en piste, touche R) : on se traverse ; le fantôme dure tant qu'elle touche une autre voiture
        if (obbContact(a, b, _cc)) { if (a.ghostT > 0) a.ghostT = Math.max(a.ghostT, 0.25); if (b.ghostT > 0) b.ghostT = Math.max(b.ghostT, 0.25); }
        continue;
      }
      if (obbContact(a, b, _cc)) { if (fun) Fun.touch(a, b); resolveCars(a, b, _cc); Track.project(a.x, a.z, a.pj, a.pj.s); Track.project(b.x, b.z, b.pj, b.pj.s); }          // en gardant sa branche (circuit en 8, pont)
    }
  }
}

/* ---- dégâts ---- */
const damageFor = (vn) => (vn > CFG.damage.free ? CFG.damage.coef * Math.pow(vn - CFG.damage.free, CFG.damage.exp) * Diff.dmg : 0);
/* vecteur monde -> repère de la voiture (x = gauche, z = avant, comme le maillage) */
const toLocalX = (car, wx, wz) => wx * Math.cos(car.th) - wz * Math.sin(car.th);
const toLocalZ = (car, wx, wz) => wx * Math.sin(car.th) + wz * Math.cos(car.th);

/* la voiture encaisse `amount` % de dégâts au point (rx,rz) (relatif, monde), poussée dans la direction (inx,inz) */
function hitCar(car, amount, rx, rz, inx, inz) {
  amount *= car.P.armor || 1;
  if (amount <= 0 || car.gone) return 0;
  if (car.hitCool > 0) amount *= CFG.damage.chain;   // une tôle déjà froissée dans la même seconde encaisse moins
  car.hitCool = 0.35;
  const lx = toLocalX(car, rx, rz), lz = toLocalZ(car, rx, rz);
  const zone = Math.abs(lz) / car.hl >= Math.abs(lx) / car.hw ? (lz > 0 ? 'f' : 'r') : (lx > 0 ? 'l' : 'rt'); car.lastZone = zone;
  car.dz[zone] = Math.min(100, car.dz[zone] + amount);
  car.dmg = Math.min(100, car.dz.f + car.dz.r + car.dz.l + car.dz.rt);
  // la direction dérive vers le côté abîmé (arrière : plus faiblement)
  const side = zone === 'l' ? 1 : zone === 'rt' ? -1 : (lx >= 0 ? 1 : -1) * (zone === 'r' ? 0.6 : 1);
  car.pull = clamp(car.pull + side * amount * 0.0035, -0.22, 0.22);
  car.pend.push({ lx, lz, dx: toLocalX(car, inx, inz), dz: toLocalZ(car, inx, inz), amt: amount, seq: car.dents++ });
  Pieces.hit(car, amount, lx, lz);          // pièces touchées selon le point d'impact (05o-pieces.js)
  if (car.dmg >= 100 && !Mech.limp(car)) car.out = true;          // Mech.limp : on peut finir la course (05b-mech.js)
  return amount;
}

/* champ de déformation d'un choc : le même pour TOUTE la voiture (tôle, ailerons, suspensions, halo, vitres, roues).
   Avant, seule la tôle bougeait : après quelques gros chocs, ailerons, roues, rétroviseurs et vitres restaient à leur place
   à côté d'une caisse enfoncée de 50 cm (« des pièces qui volent »). Le froissé dépend seulement de la position (bruit lissé
   à mailles de 12 cm) : deux points confondus de la tôle et des vitres bougent exactement pareil ; les pièces rigides plient
   avec le même champ, sans le froissé (quelques centimètres d'écart au plus avec la tôle qui les porte), rien ne se détache. */
const DentField = (() => {
  const C = 1 / 0.12;
  const h = (i, j, k, s) => hash2((i * 73856093) ^ (k * 19349663) ^ s, (j * 83492791) ^ (s * 31));
  function vn(x, y, z, s) {          // bruit de valeur lissé, entre 0 et 1
    x *= C; y *= C; z *= C;
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const a = h(i, j, k, s), b = h(i + 1, j, k, s), c = h(i, j + 1, k, s), d = h(i + 1, j + 1, k, s), e = h(i, j, k + 1, s), f = h(i + 1, j, k + 1, s), g = h(i, j + 1, k + 1, s), q = h(i + 1, j + 1, k + 1, s);
    const x0 = a + (b - a) * u, x1 = c + (d - c) * u, x2 = e + (f - e) * u, x3 = g + (q - g) * u, y0 = x0 + (x1 - x0) * v, y1 = x2 + (x3 - x2) * v;
    return y0 + (y1 - y0) * w;
  }
  function pre(ev) {
    const sig = 0.6 + 0.8 * Math.min(1, ev.amt / 40), dl = Math.hypot(ev.dx, ev.dz) || 1, dx = ev.dx / dl, dz = ev.dz / dl;
    return { lx: ev.lx, lz: ev.lz, inv: 1 / (2 * sig * sig), mag: ev.amt * 0.021, amt: ev.amt, dx, dz, tx: -dz, tz: dx, s: (ev.seq * 131) | 0, w: 0, jit: 1, ox: 0, oy: 0, oz: 0 };
  }
  /* point (x, y, z) ; dent[di] : enfoncement déjà subi (plafonné à 85 cm). Écrit E.w (poids), E.jit (froissé), E.ox/oy/oz (déplacement) ; false : trop loin.
     smooth : true pour une pièce rigide peu découpée (aileron, bras, barre, roue) : elle plie sans se froisser (froissée, elle partait en
     grands éclats pointus) ; un nombre entre 0 et 1 pour la tôle autour d'un point de fixation (15zzyb-chassis.js) : de moins en moins froissée */
  function at(x, y, z, dent, di, E, smooth) {
    const d2 = (x - E.lx) * (x - E.lx) + (z - E.lz) * (z - E.lz) + (y - 0.6) * (y - 0.6) * 0.35, w = Math.exp(-d2 * E.inv);
    if (w < 0.03) return false;
    const r = smooth === true ? 1 : +smooth || 0;          // r : 1 lisse, 0 froissé, entre les deux près d'un point de fixation
    const jit = r >= 1 ? 1 : 1 + (Math.min(1.6, Math.max(0.4, 1 + (vn(x, y, z, E.s) - 0.5) * 1.8)) - 1) * (1 - r), side = r >= 1 ? 0 : Math.min(0.55, Math.max(-0.55, (vn(z + 3.1, x - 1.7, y + 0.4, E.s ^ 0x5bd1) - 0.5) * 1.8)) * (1 - r);
    E.w = w; E.jit = jit; E.ox = E.oy = E.oz = 0;
    const room = 0.85 - dent[di];
    if (room > 0) {
      const disp = Math.min(room, E.mag * w * jit); E.ox = E.dx * disp + E.tx * disp * side * 0.9; E.oz = E.dz * disp + E.tz * disp * side * 0.9; dent[di] += disp;
      /* affaissement : pas là où les roues portent la voiture (à moins de 55 cm d'une roue : la fusée restait collée à la roue qui, elle,
         ne s'enfonce pas), et jamais sous la piste */
      let sag = 1; const S = E.sup; if (S) { let m = 0.3025; for (let k = 0; k < S.length; k += 2) { const a = x - S[k], b = z - S[k + 1], d = a * a + b * b; if (d < m) m = d; } if (m < 0.3025) sag = Math.sqrt(m) / 0.55; }
      E.oy = Math.max(-disp * 0.45 * sag, Math.min(0, 0.02 - y));
    }
    return true;
  }
  return { vn, pre, at };
})();
/* déforme la voiture : les sommets près de l'impact sont repoussés vers l'intérieur, écrasés, froissés dans tous les sens,
   puis noircis (suie) avec des éraflures de métal nu. Toute la voiture suit le même champ (DentField) ; roues et casque
   bougent d'un bloc (ils restent ronds), vitres comprises (15zzyb-chassis.js) ; une pièce arrachée (repliée sur elle-même) ne bouge plus. */
function dentCar(car, ev) {
  if (car._dlog) car._dlog.push(ev);          // flashback (15zzl-flashback.js) : bosses dans l'ordre, pour reconstruire la tôle
  const K = typeof Chassis !== 'undefined' ? Chassis.prep(car) : null;          // blocs rigides, état des vitres (avant d'appliquer le choc)
  const geo = car.geo, pos = geo.attributes.position, col = geo.attributes.color, mask = geo.userData.mask, part = geo.userData.part, dent = car.dentAmt, blk = K ? K.id : null, lost = car.lost | 0;
  const arr = pos.array, ca = col.array, mv = car._mv && car._mv.length === pos.count ? car._mv.fill(0) : (car._mv = new Uint8Array(pos.count));          // R12 : sommets déplacés (normales refaites autour d'eux seulement)
  const E = DentField.pre(ev);
  if (car.wheels && car.wheels.length) { const W = car.wheels, S = car._sup && car._sup.length === W.length * 2 ? car._sup : (car._sup = new Float32Array(W.length * 2)); for (let k = 0; k < W.length; k++) { S[k * 2] = W[k].x; S[k * 2 + 1] = W[k].z; } E.sup = S; }          // roues : appuis (pas d'affaissement)
  for (let i = 0, n = pos.count; i < n; i++) {
    const rigid = mask[i] < 0.5;
    if (rigid && (!blk || blk[i] >= 0 || (part && part[i] && (lost >> part[i]) & 1))) continue;          // roue, casque : d'un bloc plus bas (15zzyb-chassis.js) ; pièce arrachée : rien
    const o = i * 3;
    if (!DentField.at(arr[o], arr[o + 1], arr[o + 2], dent, i, E, rigid || (K ? K.rho[i] : 0))) continue;
    mv[i] = 1; arr[o] += E.ox; arr[o + 1] += E.oy; arr[o + 2] += E.oz;
    const w = E.w, k = Math.min(0.7, w * ev.amt * 0.016);
    ca[o] *= 1 - k; ca[o + 1] *= 1 - k * 1.05; ca[o + 2] *= 1 - k * 1.1;
    if (w > 0.4 && E.jit > 1.15) { const m = 0.55 * w; ca[o] += (0.6 - ca[o]) * m; ca[o + 1] += (0.6 - ca[o + 1]) * m; ca[o + 2] += (0.62 - ca[o + 2]) * m; }   // métal nu
  }
  if (K) Chassis.after(car, K, E, mv);
  car.dentN = (car.dentN | 0) + 1;
  pos.needsUpdate = true; col.needsUpdate = true; CarFinish.normals(geo, mv); geo.computeBoundingSphere();          // R12 : normales lissées (mêmes groupes de sommets)
}
/* décors posés sur la coque (numéros, logos, autocollants) : chaque sommet suit les sommets de carrosserie les plus proches.
   Audit 7 : ils restaient à leur place quand la tôle s'enfonçait, et le numéro flottait au-dessus de la bosse (ou passait dessous). */
const OVL_K = 4;
/* sommets de tôle au repos rangés dans une grille (mailles de 15 cm) : la recherche des plus proches ne parcourt plus toute la caisse */
function overlayGrid(car) {
  const g = car.geo, G0 = g.userData.ovlG; if (G0 && G0.rp === car.restPos) return G0;
  const R = car.restPos, mask = g.userData.mask, part = g.userData.part, nb = R.length / 3, C = 0.15, map = new Map();
  for (let j = 0; j < nb; j++) {
    if ((mask && mask[j] < 0.5) || (part && part[j])) continue;          // pas sur une pièce détachable (un aileron arraché se replie sur lui-même)
    const key = ((Math.floor(R[j * 3] / C) + 512) * 1024 + Math.floor(R[j * 3 + 1] / C) + 512) * 1024 + Math.floor(R[j * 3 + 2] / C) + 512;
    const l = map.get(key); if (l) l.push(j); else map.set(key, [j]);
  }
  return (g.userData.ovlG = { rp: R, map, C });
}
function overlayBind(car, mesh) {
  const g = mesh.geometry, sk = g.userData.skin; if (sk && sk.body === car.geo && sk.n === g.attributes.position.count) return sk;
  const p = g.attributes.position, n = p.count, rest = p.array.slice(), id = new Int32Array(n * OVL_K), w = new Float32Array(n * OVL_K);
  const R = car.restPos, GR = overlayGrid(car), C = GR.C, bd = new Float32Array(OVL_K);
  for (let i = 0; i < n; i++) {
    const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2], cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C); bd.fill(1e9);
    for (const rr of [1, 4]) {          // les mailles voisines d'abord ; plus loin (jusqu'à 60 cm) seulement si ça ne suffit pas
      if (rr > 1 && bd[OVL_K - 1] <= C * C) break;
      for (let a = -rr; a <= rr; a++) for (let b = -rr; b <= rr; b++) for (let c = -rr; c <= rr; c++) {
        if (rr > 1 && Math.abs(a) <= 1 && Math.abs(b) <= 1 && Math.abs(c) <= 1) continue;          // déjà vues
        const l = GR.map.get(((cx + a + 512) * 1024 + cy + b + 512) * 1024 + cz + c + 512); if (!l) continue;
        for (const j of l) {
          const dx = R[j * 3] - x, dy = R[j * 3 + 1] - y, dz = R[j * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz;
          if (d >= bd[OVL_K - 1]) continue;
          let k = OVL_K - 1; while (k > 0 && bd[k - 1] > d) { bd[k] = bd[k - 1]; id[i * OVL_K + k] = id[i * OVL_K + k - 1]; k--; }
          bd[k] = d; id[i * OVL_K + k] = j;
        }
      }
    }
    let s = 0; for (let k = 0; k < OVL_K; k++) { const ww = bd[k] < 0.36 ? 1 / (bd[k] + 0.004) : 0; w[i * OVL_K + k] = ww; s += ww; }          // à plus de 60 cm de la tôle : rien à suivre
    for (let k = 0; k < OVL_K; k++) w[i * OVL_K + k] = s > 0 ? w[i * OVL_K + k] / s : 0;
  }
  return (g.userData.skin = { body: car.geo, n, rest, id, w });
}
/* décors et pièces posées à part sur la caisse : numéros, logos, autocollants, feux stop, détails Hyper Max (échappements, crochets,
   antenne, diffuseur, feu de pluie) ; les vitres suivent le champ des chocs directement (15zzyb-chassis.js) */
function overlayFollow(car) {
  if (typeof Chassis !== 'undefined') Chassis.sync(car);
  const B = car.geo.attributes.position.array, R = car.restPos, D = car.det, pan = car.lost >> 5 ? Panneaux.tag(car) : null;          // pan : tôle arrachée, ce qui était collé dessus est parti avec elle
  for (const m of [car.decals, car.logoMesh, car.stkMesh, car.brakeMesh, D && D.body, D && D.rain]) {
    if (!m || !m.geometry || !m.geometry.attributes.position) continue;
    const lp = car.lost && m === car.logoMesh ? m.geometry.userData.part : null;          // pièce arrachée : ses logos partent avec elle
    const dented = car.dents > 0 || lp || pan || (m.geometry.userData.skin && m.geometry.userData.skin.moved);
    if (!dented) continue;
    if (m === car.brakeMesh && !m.geometry.userData.own) { const c = m.geometry.clone(); c.userData = { own: 1 }; m.geometry = c; }          // feux stop : forme partagée par toute la discipline, copiée pour cette voiture
    const sk = overlayBind(car, m), a = m.geometry.attributes.position.array;
    for (let i = 0; i < sk.n; i++) {
      if (lp && lp[i] && (car.lost >> lp[i]) & 1) { a[i * 3] = a[i * 3 + 2] = 0; a[i * 3 + 1] = -0.5; continue; }
      let dx = 0, dy = 0, dz = 0;
      for (let k = 0; k < OVL_K; k++) { const ww = sk.w[i * OVL_K + k]; if (!ww) continue; const j = sk.id[i * OVL_K + k] * 3; dx += ww * (B[j] - R[j]); dy += ww * (B[j + 1] - R[j + 1]); dz += ww * (B[j + 2] - R[j + 2]); }
      a[i * 3] = sk.rest[i * 3] + dx; a[i * 3 + 1] = sk.rest[i * 3 + 1] + dy; a[i * 3 + 2] = sk.rest[i * 3 + 2] + dz;
    }
    if (pan && m !== car.brakeMesh) { const ix = m.geometry.index, nt = (ix ? ix.count : sk.n) / 3; for (let t = 0; t < nt; t++) { let out = 0; for (let q = 0; q < 3; q++) { const i = ix ? ix.getX(t * 3 + q) : t * 3 + q; if ((car.lost >> pan[sk.id[i * OVL_K]]) & 1 && pan[sk.id[i * OVL_K]]) out++; } if (out > 1) for (let q = 0; q < 3; q++) { const i = ix ? ix.getX(t * 3 + q) : t * 3 + q; a[i * 3] = a[i * 3 + 2] = 0; a[i * 3 + 1] = -0.5; } } }
    sk.moved = car.dents > 0 || !!lp || !!pan; m.geometry.attributes.position.needsUpdate = true; m.geometry.computeBoundingSphere();
  }
}
/* derrière l'écran de chargement : décors de chaque voiture rattachés à sa tôle, et trois bosses sur une copie pour que le navigateur ait
   déjà préparé ce code (avant : le premier choc de la course arrêtait l'image 30 à 80 ms) */
function warmDents(cars) {
  let c0 = null;
  for (const c of cars) {
    if (c.absent || c.vide || !c.geo || !c.restPos || c.dents > 0) continue; c0 = c0 || c;
    if (typeof Chassis !== 'undefined') Chassis.prep(c);
    for (const m of [c.decals, c.logoMesh, c.stkMesh]) if (m && m.geometry && m.geometry.attributes.position) overlayBind(c, m);
  }
  if (!c0) return;
  const g = c0.geo.clone(); g.userData = Object.assign({}, c0.geo.userData, { cfs: null, ovlG: null });
  const t = Object.assign(Object.create(Object.getPrototypeOf(c0)), { geo: g, restPos: c0.restPos, dentAmt: c0.dentAmt.slice(), wheels: c0.wheels, head: c0.head, hl: c0.hl, hw: c0.hw, lost: 0, dents: 1, pend: [] });
  for (let i = 0; i < 3; i++) dentCar(t, { lx: 0.3 - i * 0.3, lz: c0.hl * (1 - i), dx: 0.2, dz: i - 1 || 0.1, amt: 14, seq: i });
  g.dispose();
}
function flushDents(car, budget) {       // applique au plus `budget` déformations en attente ; renvoie le nombre appliqué
  let n = 0;
  while (n < budget && car.pend.length) { dentCar(car, car.pend.shift()); n++; }
  if (n) overlayFollow(car);
  if (car.pend.length > 6) car.pend.length = 6;
  return n;
}

/* souplesse des suspensions : [roulis, plongée] en degrés par g (avant : les mêmes pour toutes, 0,9 et 2,2 ; un kart plongeait comme un camion) */
const SUSP = { kart: [0.25, 0.12], f1: [0.35, 0.45], fs: [0.45, 0.5], fr: [0.45, 0.5], fe: [0.45, 0.5], indy: [0.4, 0.45], hyper: [0.55, 0.6], proto: [0.6, 0.7], gt: [0.9, 1], tour: [1.5, 1.5], stock: [1.8, 1.6], late: [2, 1.5], mod: [2, 1.6], smod: [1.2, 1.2],
  sprint: [2, 1.6], midget: [2, 1.6], legends: [2, 1.8], rx: [2.6, 2.4], drift: [2, 1.8], derby: [3, 2.6], vintage: [3, 2.6], truck: [2, 1.8], heavy: [2.4, 1.8], monster: [4, 3.4], mower: [2.5, 2] };
/* ---- synchronise le maillage avec l'état physique (pose sur le devers + roulis/tangage) ---- */
const _bm = new THREE.Matrix4(), _bl = new THREE.Matrix4().makeTranslation(0, 0.1, 0).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
const _zero = new THREE.Matrix4().makeScale(0, 0, 0);
function syncCar(car, dt, blobs) {
  if (car.gone) { car.group.visible = false; if (blobs) blobs.setMatrixAt(car.idx, _zero); return; }
  const pj = car.pj, onTrack = Math.abs(pj.lat) <= Track.HW;
  const tb = onTrack ? Math.tan(pj.bank) : 0;
  const sinT = Math.sin(car.th), cosT = Math.cos(car.th);
  const sF = -tb * (pj.lx * sinT + pj.lz * cosT), sL = -tb * (pj.lx * cosT - pj.lz * sinT);
  /* relief : la voiture est posée sur ses deux essieux, sa pente et sa hauteur viennent des deux mêmes points de la route (avant : la hauteur suivait
     tout de suite et la pente avec un dixième de seconde de retard ; à pleine vitesse la voiture montait à plat, comme un ascenseur) */
  let ry = 0, rp = 0;
  if (Track.hasRelief || Track.bridge) { const e = Math.max(0.6, (car.hl || 2.4) * 0.6), d = e * (pj.lx * cosT - pj.lz * sinT), a = Track.elevAt(pj.s + d), b = Track.elevAt(pj.s - d); ry = (a + b) / 2; rp = -Math.atan((a - b) / (2 * e)); }
  const tp = -Math.atan(sF), tr = Math.atan(sL);
  const k = car.visInit ? 1 - Math.exp(-dt * 10) : 1;
  car.vb += (tp - car.vb) * k; car.vr += (tr - car.vr) * k;
  // dynamique de caisse : roulis vers l'extérieur du virage, cabrage à l'accélération
  const su = SUSP[car.kind] || SUSP.stock, dr = clamp(car.aLat / 9.81, -2.5, 2.5) * su[0] * Math.PI / 180, dp = clamp(-car.aLong / 9.81, -2.5, 2.5) * su[1] * Math.PI / 180;          // la caisse seule : les roues restent au sol (WheelRig.place, 15zb-vehicules.js)
  const calme = car === Game.player && !!(Game.profile && Game.profile.opt.motion);          // « Réduire les mouvements » : ma caisse ne rebondit pas, rien ne la secoue
  /* la caisse est posée sur ses ressorts : elle dépasse un peu, revient, et une voiture souple balance plus longtemps (avant : elle glissait vers sa place, sans poids) */
  if (!car.visInit || !isFinite(car.drV)) { car.dr = dr; car.dp = dp; car.drV = car.dpV = 0; }
  else if (calme) { const kd = 1 - Math.exp(-dt * 8); car.dr += (dr - car.dr) * kd; car.dp += (dp - car.dp) * kd; car.drV = car.dpV = 0; }
  else { const wn = 13 / (1 + 0.3 * su[0]), z = 0.72 - 0.08 * Math.min(3, su[0]); let r = Math.min(dt, 0.1); const ch = car.impact > 4 && !(car.chV > car.impact) ? Math.min(1, car.impact / 18) * (0.25 + 0.2 * su[0]) : 0; car.chV = car.impact || 0; if (ch) { car.dpV -= ch * Math.sign(car.aLong || 1); car.drV += ch * (car.id & 1 ? 1 : -1); }
    for (; r > 1e-5; r -= 1 / 120) { const q = Math.min(r, 1 / 120); car.drV += (wn * wn * (dr - car.dr) - 2 * z * wn * car.drV) * q; car.dr += car.drV * q; car.dpV += (wn * wn * (dp - car.dp) - 2 * z * wn * car.dpV) * q; car.dp += car.dpV * q; }
    car.dr = clamp(car.dr, -0.2, 0.2); car.dp = clamp(car.dp, -0.2, 0.2); }
  if (!isFinite(car.dr)) car.dr = 0;
  if (!isFinite(car.dp)) car.dp = 0;
  if (!isFinite(car.vb)) car.vb = 0;
  car.vp = car.vb + rp;          // vb : part du dévers, adoucie ; rp : pente de la route, sans retard
  if (!isFinite(car.vr)) car.vr = 0;
  car.visInit = true;
  car.y = Track.heightAt(pj.bank, pj.lat) + ry;
  car.brakeMesh.visible = car.brk > 0.15 && car.vf > 3 && !car.noBrakeLt;
  // tonneau (animation) ou voiture sur le toit ; en replay, valeurs enregistrées
  let roll = 0, lift = 0;
  if (car.ovRoll != null) { roll = car.ovRoll; lift = car.ovLift; }
  else if (car.flip) { const F = car.flip, u = clamp(F.t / F.dur, 0, 1); roll = F.roll * smooth01(u); lift = F.lift * 4 * u * (1 - u) + (F.roof ? 1.3 * smooth01((u - 0.6) / 0.4) : 0); }
  else if (car.roof) { roll = Math.PI; lift = 1.3; }
  car.visRoll = roll; car.visLift = lift;
  car.group.position.set(car.x, car.y + lift, car.z);
  car.group.rotation.set(car.vp, car.th, car.vr + roll);
  /* vibreur ou herbe : la caisse sautille (à l'image seulement, la physique n'y touche pas) */
  let hop = 0; const vk = Math.hypot(car.vx, car.vz);
  if (vk > 8 && !car.air && !lift && (pj.lat > Track.HW - 0.75 || pj.lat < 0.75 - Track.HW)) { const soft = car.surface >= 2; if (soft || Track.kerbAt(pj.s, pj.lat)) { car.hopT = ((car.hopT || 0) + dt * (soft ? 6 : 13)) % 1; hop = Math.sin(car.hopT * 2 * Math.PI) * clamp(vk / 30, 0.3, 1) * (calme ? 0 : soft ? 0.009 : 0.0085); } }
  /* grain de la route : une caisse dure sautille vite et peu, une caisse molle ondule */
  if (vk > 15 && !car.air && !lift && !calme) hop += Math.sin(pj.s * 0.9) * Math.sin(pj.s * 0.37 + 1) * 0.0016 * Math.min(1, vk / 60) * (1 + 0.3 * su[0]);
  car.pivot.rotation.set(car.dp + hop, 0, car.dr + hop * 0.8);
  if (blobs) { car.group.updateMatrixWorld(true); _bm.multiplyMatrices(car.group.matrixWorld, _bl); blobs.setMatrixAt(car.idx, Fou.ombre(_bm)); }
  if (car._bandComp !== car.comp) CarFinish.band(car);          // R12 : la bande des pneus suit la gomme montée
  if ((car.kind === 'f1' || car.kind === 'fs') && (car.drs || car._flap)) drsFlap(car, dt);          // audit 8 (lot D) : le volet de l'aileron s'ouvre avec le DRS (05f-gp.js)
}

