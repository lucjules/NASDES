'use strict';
/* =====================================================================
   9s. PERSONNALISATION (OVALIA 3 · lot 5)
   Livrée en trois zones et dégradés (motifs dans 05d-livery.js), autocollants libres (jusqu'à 6, posés sur la coque),
   modèles de jantes, lettrage des pneus, néons sous la voiture, couleur des phares, casque et combinaison,
   position / contour / ombre du numéro, livrées enregistrées (une par catégorie + 5 emplacements), code de partage,
   variantes du son moteur (14-sound.js). Seule la voiture du joueur est concernée : sa livrée porte la marque `cust`.
   ===================================================================== */
const CUSTOM = {
  RIMST: ['Cinq branches', 'Multibranches', 'Disque plein', 'Six doubles', 'Trois branches', 'Rayons croisés', 'Turbine', 'Cinq en Y', 'Disque ajouré', 'Pétales'],          // pas « Pleine » : ce mot sert aussi à « Visibilité des commandes » (Full), une seule traduction par mot
  TYRE: ['Pneus noirs', 'Lettres blanches', 'Lettres jaunes', 'Flanc blanc'],
  NEON: [0x22e5ff, 0xff2bd6, 0x39ff6a, 0xff8a1a, 0x9b5cff, 0xff2a2a, 0x2a6bff, 0xffffff, -2],          // -2 : arc-en-ciel, qui change tout seul
  KIT: ['Kit d\'origine', 'Kit sport', 'Kit large', 'Kit de rue', 'Kit d\'endurance', 'Kit de rallye'],          // formes : 15q1-kits.js
  SMK: [['Fumée normale', null], ['Fumée blanche épaisse', 0xffffff], ['Rouge', 0xff2a2a], ['Orange', 0xff8a1a], ['Jaune', 0xffd923], ['Vert', 0x2fe060], ['Cyan', 0x22e5ff], ['Bleu', 0x2a6bff], ['Violet', 0x9b5cff], ['Rose', 0xff4fb4], ['Noir', 0x15161a], ['Arc-en-ciel', -2]],
  LAMP: [{ name: 'Blanc', c: null }, { name: 'Halogène jaune', c: 0xffd27a }, { name: 'Xénon bleuté', c: 0xc9dcff }, { name: 'LED', c: 0xf0f6ff }, { name: 'Ambre rétro', c: 0xffad42 }, { name: 'Couleur libre', c: -1 }],
  HPAT: ['Uni', 'Bande', 'Bicolore', 'Visière cerclée', 'Couronne', 'Damier', 'Zigzag', 'Flammes', 'Éclair', 'Étoiles', 'Chrome', 'Cristal de glace', 'Braises', 'Gazon', 'Sommets', 'Quatre as', 'Deux étages', 'Torsade', 'Grande vague', 'Pixels', 'Galaxie'],
  GST: ['Gants unis', 'Gants bicolores', 'Gants dorés', 'Gants argentés', 'Gants néon'],
  /* R11 : la collection. Ce qui se gagne en carrière (victoires, titres, défis, licences) ; kit_… : les casques de créateur, achetés avec l'argent du pilote (13n-argent.js) */
  NEED: { rimSt: [null, null, null, null, null, 'lic_a', null, null, 'niv_18', 'niv_28'], kit: [null, null, null, 'niv_5', 'niv_9', 'niv_7'], smk: [null, null, null, null, null, null, null, null, null, null, null, 'niv_12'], hpat: [null, null, null, null, 'champion', 'wins20', 'medals6', 'kit_flam', 'kit_eclair', 'kit_etoile', 'kit_chrome', 'kit_ep_glaces', 'kit_ep_terre', 'kit_ep_tondeuses', 'kit_ep_belvedere', 'kit_ep_as', 'kit_ep_etages', 'niv_6', 'niv_10', 'niv_20', 'niv_40'], gst: [null, 'podium10', 'div3', 'niv_2', 'niv_16'] },          // niv_… : niveau de joueur (13t-niveau.js)
  NPOS: ['Portières et toit', 'Portières', 'Toit'],
  NOUT: ['Contour fin', 'Contour épais', 'Sans contour'],
  SND: ['Standard', 'Grave', 'Rageur'],
  STK: ['Étoile', 'Rond', 'Éclair', 'Flamme', 'Cœur', 'Damier', 'Couronne', 'Ailes', 'Crâne', 'Patte', 'Fantôme', 'Trèfle', 'Grand soleil', 'Flèche', 'Dents de requin', 'Cible'],
  ZONES: ['Capot', 'Portières', 'Toit', 'Arrière'],
  SIZES: [0.2, 0.28, 0.38, 0.5, 0.64],
  FIELDS: { rimSt: [0, 9], tyre: [0, 3], neon: [-1, 8], kit: [0, 5], smk: [0, 11], lamp: [0, 5], hpat: [0, 20], npos: [0, 2], nout: [0, 2], nsh: [0, 1], snd: [0, 2], gst: [0, 4] },
  KEYS: ['c', 'a', 'pat', 'bc', 'ac', 'font', 'ncol', 'rim', 'wing', 'logo', 'z3', 'rimSt', 'tyre', 'neon', 'lamp', 'lampC', 'hc1', 'hc2', 'hpat', 'suit', 'glv', 'gst', 'npos', 'nout', 'nsh', 'snd', 'kit', 'smk', 'stk'],
  SLOTS: 5, MAXSTK: 6
};

/* ---------- bornage (sauvegarde, emplacements, code de partage) ---------- */
const _ci = (v, a, b, d) => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? d : clamp(Math.round(+v), a, b));
function custPaint(src, dst) {
  src = src && typeof src === 'object' ? src : {};
  dst.z3 = _ci(src.z3, -1, 0xffffff, -1); dst.lampC = _ci(src.lampC, 0, 0xffffff, 0xffffff);
  dst.hc1 = _ci(src.hc1, -1, 0xffffff, -1); dst.hc2 = _ci(src.hc2, -1, 0xffffff, -1); dst.suit = _ci(src.suit, -1, 0xffffff, -1); dst.glv = _ci(src.glv, -1, 0xffffff, -1);
  for (const k in CUSTOM.FIELDS) { const [a, b] = CUSTOM.FIELDS[k]; dst[k] = _ci(src[k], a, b, a < 0 ? -1 : 0); }
  dst.stk = Array.isArray(src.stk) ? src.stk.filter((s) => s && typeof s === 'object').slice(0, CUSTOM.MAXSTK).map((s) => ({ s: _ci(s.s, 0, CUSTOM.STK.length - 1, 0), c: _ci(s.c, 0, 0xffffff, 0xffffff), z: _ci(s.z, 0, 3, 0), u: _ci(s.u, -4, 4, 0), v: _ci(s.v, -4, 4, 0), r: _ci(s.r, 0, 4, 2), a: _ci(s.a, 0, 7, 0) })) : [];
  return dst;
}
/* livrée complète bornée ; avec `meta`, ce qui n'est pas débloqué revient au réglage de base */
function sanePaint(src, meta) {
  src = src && typeof src === 'object' ? src : {};
  const o = { c: _ci(src.c, 0, PAINTS.length - 1, 0), a: _ci(src.a, 0, ACCENTS.length - 1, 0), pat: _ci(src.pat, 0, LIVERY.PATTERNS.length - 1, 1), bc: _ci(src.bc, -1, 0xffffff, -1), ac: _ci(src.ac, -1, 0xffffff, -1),
    font: _ci(src.font, 0, LIVERY.FONTS.length - 1, 0), ncol: _ci(src.ncol, 0, LIVERY.NUMCOL.length - 1, 0), rim: _ci(src.rim, 0, LIVERY.RIMS.length - 1, 0), wing: _ci(src.wing, 0, LIVERY.WINGS.length - 1, 0), logo: _ci(src.logo, -1, MARQUES.length - 1, -1) };
  if (meta) {
    if (!Ach.paintOk(meta, o.c)) o.c = 0;
    if (!liveryOk(meta, LIVERY.PATTERNS[o.pat].need)) o.pat = 1;
    if (!liveryOk(meta, LIVERY.FONTS[o.font].need)) o.font = 0;
    if (!liveryOk(meta, LIVERY.WINGS[o.wing].need)) o.wing = 0;
    if (!liveryOk(meta, 'first_finish')) { o.bc = -1; o.ac = -1; }
  }
  custPaint(src, o);
  if (meta) for (const f in CUSTOM.NEED) if (!liveryOk(meta, CUSTOM.NEED[f][o[f] | 0])) o[f] = 0;          // R11 : casques, jantes et gants de la collection
  return o;
}
function custLivsSan(L) {
  const o = { cat: {}, slots: [] }; if (!L || typeof L !== 'object') return o;
  if (L.cat && typeof L.cat === 'object') for (const k of Object.keys(L.cat).slice(0, 40)) if (/^[a-z]{2,8}$/.test(k) && L.cat[k] && typeof L.cat[k] === 'object') o.cat[k] = sanePaint(L.cat[k]);
  if (Array.isArray(L.slots)) for (let i = 0; i < CUSTOM.SLOTS; i++) o.slots[i] = L.slots[i] && typeof L.slots[i] === 'object' ? sanePaint(L.slots[i]) : null;
  return o;
}
const custLivs = (m) => { if (!m.livs || typeof m.livs !== 'object') m.livs = { cat: {}, slots: [] }; if (!m.livs.cat) m.livs.cat = {}; if (!Array.isArray(m.livs.slots)) m.livs.slots = []; return m.livs; };
const custCopy = (P) => { const o = {}; for (const k of CUSTOM.KEYS) o[k] = k === 'stk' ? (P.stk || []).map((s) => Object.assign({}, s)) : P[k]; return o; };

/* ---------- code de partage, sans serveur ----------
   R11 : « OVL2: » + JSON en base 64 (alphabet sûr pour les URL) + « . » + somme de contrôle (4 caractères) : toute la livrée et le numéro,
   une faute de copie est refusée au lieu de donner une autre voiture. Les anciens codes « OVL1: » (sans numéro ni contrôle) restent lus. */
const lvSum = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return (h >>> 0).toString(36).padStart(7, '0').slice(-4); };
function liveryCode(P) {
  const o = custCopy(P); o.num = _ci(P.num, 0, 99, 0);
  const b = btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return 'OVL2:' + b + '.' + lvSum(b);
}
/* lit un code ; avec `meta`, ce qui n'est pas encore gagné revient au réglage de base et la liste en est donnée dans `_locked` */
function readLiveryCode(txt, meta) {
  const s = String(txt || '').replace(/\s+/g, ''), m2 = /OVL2:([A-Za-z0-9_-]{8,6000})\.([0-9a-z]{4})/.exec(s), m1 = m2 ? null : /OVL1:([A-Za-z0-9+/_-]{8,4000})/.exec(s);
  if (!m2 && !m1) return null; if (m2 && lvSum(m2[1]) !== m2[2]) return null;
  try {
    let b = (m2 || m1)[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
    const o = JSON.parse(decodeURIComponent(escape(atob(b)))); if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    const full = sanePaint(o), out = sanePaint(o, meta); if (m2 && o.num != null) out.num = _ci(o.num, 0, 99, 0);
    const locked = []; if (meta) for (const k of CUSTOM.KEYS) if (k !== 'stk' && full[k] !== out[k]) locked.push(k);
    Object.defineProperty(out, '_locked', { value: locked, enumerable: false }); return out;
  } catch (e) { return null; }
}

/* ---------- construction : la livrée du joueur est visible par les motifs, les jantes et le casque ---------- */
{
  const bb = buildBody;
  buildBody = function (kind, bodyHex, accentHex, lv) {
    const prev = CUR_LV; CUR_LV = lv && lv.cust ? Object.assign({ _body: bodyHex, _acc: accentHex }, lv) : null;
    try { const n0 = WHEEL_LOG.length, g = bb(kind, bodyHex, accentHex, lv); if (lv && lv.kit) Kits.add(g, kind, lv.kit | 0, accentHex, WHEEL_LOG.slice(n0)); return g; } finally { CUR_LV = prev; }
  };
  /* jantes : 5 modèles (visibles dès le niveau de détail 2 pour le joueur) ; pneus : lettrage ou flanc blanc */
  const rs = rimSpokes;
  rimSpokes = function (B, M, x, y, z, r, col) {
    const L = CUR_LV; if (!L || CarLOD.lv < 2) return rs(B, M, x, y, z, r, col);
    const sx = Math.sign(x) || 1, R = new THREE.Matrix4(), Tm = new THREE.Matrix4(), st = L.rimSt | 0;
    const spokes = (n, w, off) => { for (let k = 0; k < n; k++) { R.makeRotationX(off + k * TAU / n).premultiply(Tm.makeTranslation(x + sx * 0.005, y, z)); B.addGeo(new THREE.BoxGeometry(0.03, r * 1.1, w).translate(0, r * 0.45, 0), R, () => col, 0); } };
    if (st === 2) { R.makeRotationZ(Math.PI / 2).premultiply(Tm.makeTranslation(x - sx * 0.004, y, z)); B.addGeo(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.024, 20), R, () => col, 0);
      R.makeRotationZ(Math.PI / 2).premultiply(Tm.makeTranslation(x + sx * 0.012, y, z)); B.addGeo(new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.02, 12), R, () => [0.12, 0.13, 0.15], 0); }
    else if (st === 1) spokes(10, 0.022, 0);
    else if (st === 3) { spokes(6, 0.026, -0.11); spokes(6, 0.026, 0.11); }
    else if (st === 4) spokes(3, 0.09, 0);
    else if (st === 5) { spokes(4, 0.03, 0.26); spokes(4, 0.03, -0.26); spokes(4, 0.016, Math.PI / 4); }          // R11 : rayons croisés
    else if (st === 6) { for (let k = 0; k < 9; k++) { R.makeRotationX(k * TAU / 9).multiply(Tm.makeTranslation(0, r * 0.52, 0)).multiply(new THREE.Matrix4().makeRotationX(sx * 0.55)).premultiply(Tm.makeTranslation(x + sx * 0.005, y, z)); B.addGeo(new THREE.BoxGeometry(0.03, r * 1.0, 0.045), R, () => col, 0); } }          // turbine : des pales penchées
    else if (st === 7) { for (let k = 0; k < 5; k++) { const a = k * TAU / 5; R.makeRotationX(a).premultiply(Tm.makeTranslation(x + sx * 0.005, y, z)); B.addGeo(new THREE.BoxGeometry(0.032, r * 0.55, 0.05).translate(0, r * 0.25, 0), R, () => col, 0);
      for (const d of [-1, 1]) { R.makeRotationX(a).multiply(Tm.makeTranslation(0, r * 0.48, 0)).multiply(new THREE.Matrix4().makeRotationX(d * 0.5)).premultiply(Tm.makeTranslation(x + sx * 0.005, y, z)); B.addGeo(new THREE.BoxGeometry(0.03, r * 0.56, 0.032).translate(0, r * 0.27, 0), R, () => col, 0); } } }          // cinq branches en Y
    else if (st === 8) { R.makeRotationZ(Math.PI / 2).premultiply(Tm.makeTranslation(x - sx * 0.004, y, z)); B.addGeo(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.024, 20), R, () => col, 0);
      for (let k = 0; k < 16; k++) { const a = k * TAU / 16, q = k & 1 ? 0.5 : 0.78; R.makeRotationZ(Math.PI / 2).premultiply(Tm.makeTranslation(x + sx * 0.011, y + Math.cos(a) * r * q, z + Math.sin(a) * r * q)); B.addGeo(new THREE.CylinderGeometry(r * (k & 1 ? 0.07 : 0.1), r * (k & 1 ? 0.07 : 0.1), 0.012, 10), R, () => [0.05, 0.055, 0.065], 0); } }          // disque percé de trous
    else if (st === 9) { for (let k = 0; k < 8; k++) { R.makeRotationX(k * TAU / 8).multiply(Tm.makeTranslation(0, r * 0.58, 0)).premultiply(Tm.makeTranslation(x + sx * 0.005, y, z)); B.addGeo(new THREE.SphereGeometry(1, 10, 6).scale(0.02, r * 0.42, r * 0.15), R, () => col, 0); } }          // huit pétales
    else spokes(5, 0.05, 0);
    const ty = L.tyre | 0; if (!ty) return;
    const xf = x - sx * 0.082, rr = y * 0.8, sc = y / 0.33, c = ty === 2 ? [1, 0.8, 0.12] : [0.95, 0.95, 0.93];
    const mark = (ang, w, h) => { R.makeRotationX(ang).premultiply(Tm.makeTranslation(xf, y + Math.cos(ang) * rr, z + Math.sin(ang) * rr)); B.addGeo(new THREE.BoxGeometry(0.012, h, w), R, () => c, 0); };
    if (ty === 3) { for (let k = 0; k < 30; k++) mark(k * TAU / 30, TAU * rr / 30 * 1.08, 0.05 * sc); return; }
    for (const a0 of [0, Math.PI]) for (let k = -3; k <= 3; k++) mark(a0 + k * 0.15, 0.024 * sc, 0.045 * sc * (k % 2 ? 0.8 : 1));      // deux mots en arc sur chaque flanc
  };
  /* casque (deux couleurs, 11 décors) et épaules dans la couleur de la combinaison */
  const hm = helmet;
  helmet = function (B, x, y, z, s, col) {
    const L = CUR_LV; if (!L || CarLOD.lv < 3 || CarLOD.park) return hm(B, x, y, z, s, col);
    const M = new THREE.Matrix4().makeScale(s, s, s).premultiply(new THREE.Matrix4().makeTranslation(x, y, z));
    B.addGeo(casqueForme(...helmSeg(CarLOD.lv >= 4 ? 28 : 20, 14), L.hpat | 0), M, helmTone(x, y, z, s, col), 0);
    if (B.arms) return;          // la carrosserie a déjà dessiné le buste, les bras et les gants (stock-car, 05t-stockcar.js)
    const suit = rgb(L.suit >= 0 ? L.suit : L._body != null ? L._body : 0x333a44);
    const S = new THREE.Matrix4().makeScale(s, s, s).premultiply(new THREE.Matrix4().makeTranslation(x, y - 0.24 * s, z - 0.02 * s));
    B.addGeo(new THREE.BoxGeometry(0.44, 0.22, 0.26), S, () => suit, 0);
    /* R11 : gants, les mains sur le volant (unis, bicolores, dorés, argentés, néon) */
    const gs = L.gst | 0, g1 = gs === 2 ? [0.92, 0.72, 0.18] : gs === 3 ? [0.8, 0.84, 0.9] : gs === 4 ? [0.2, 1, 0.35] : L.glv >= 0 ? rgb(L.glv) : suit, g2 = gs === 4 ? [1, 0.2, 0.7] : gs === 1 ? (L.hc2 >= 0 ? rgb(L.hc2) : [0.95, 0.96, 0.97]) : g1;
    for (const sx of [-1, 1]) {
      const H = new THREE.Matrix4().makeScale(s, s, s).premultiply(new THREE.Matrix4().makeTranslation(x + sx * 0.15 * s, y - 0.27 * s, z + 0.3 * s));
      B.addGeo(new THREE.BoxGeometry(0.085, 0.075, 0.11), H, (cx, cy, cz) => ((cz - z) / s > 0.31 ? g2 : g1), 0);
    }
  };
}

/* ---------- numéro : contour, ombre portée ; position ---------- */
const _custAtl = {};
function custAtlas(font, col, out, sh) {
  const key = [font, col, out, sh].join('|'); if (_custAtl[key]) return _custAtl[key];
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), cell = 102.4;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = (LIVERY.FONTS[font] || LIVERY.FONTS[0]).f; g.lineJoin = 'round';
  const dark = (col >> 16 & 255) + (col >> 8 & 255) + (col & 255) < 300, lw = out === 1 ? 20 : 9;
  for (let n = 0; n < 100; n++) {
    const x = (n % 10) * cell + cell / 2, y = Math.floor(n / 10) * cell + cell / 2 + 3, t = String(n);
    if (sh) { g.fillStyle = g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = out < 2 ? lw : 2; g.strokeText(t, x + 5, y + 5); g.fillText(t, x + 5, y + 5); }
    if (out < 2) { g.lineWidth = lw; g.strokeStyle = dark ? '#f4f4f4' : '#0a0d14'; g.strokeText(t, x, y); }
    g.fillStyle = hex6(col); g.fillText(t, x, y);
  }
  const t = Miroir.suivi(c, AnisoTex.add(srgbTex(new THREE.CanvasTexture(c))), 10);
  return (_custAtl[key] = decalSkin(t, -4));          // devant les autocollants (-3), comme decalMat (audit 8, lot F)
}
function decalPos(car, npos) {          // 1 : portières seules · 2 : toit seul (les carrés retirés sont réduits à un point)
  const p = car.decals.geometry.attributes.position, V = 25; if (!npos || p.count % V) return;          // grilles de 25 sommets (05-car.js, audit 7) : 0 et 1 flancs, 2 dessus, 3 et 4 dérive (Hypercar, lot F ; avant, toujours trois)
  for (let q = 0; q < p.count / V; q++) { if (npos === 1 ? q !== 2 : q === 2) continue; const b = q * V; for (let k = 1; k < V; k++) p.setXYZ(b + k, p.getX(b), p.getY(b), p.getZ(b)); }
  p.needsUpdate = true; car.decals.geometry.userData.skin = null;
}

/* ---------- autocollants : atlas de 16 formes blanches, teintées par sommet, posées sur la coque par lancer de rayons ---------- */
const STICKERS = (() => {
  let mat = null;
  function material() {
    if (mat) return mat;
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
    const cellAt = (k) => [(k % 4) * 128 + 64, Math.floor(k / 4) * 128 + 64];
    const draw = (k, fn) => { const [x, y] = cellAt(k); g.save(); g.translate(x, y); g.beginPath(); fn(); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(10,12,18,0.85)'; g.stroke(); g.restore(); };
    draw(0, () => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 54; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } });
    draw(1, () => g.arc(0, 0, 50, 0, TAU));
    draw(2, () => { for (const [a, b] of [[12, -56], [-30, 6], [-4, 6], [-14, 56], [30, -8], [4, -8]]) g.lineTo(a, b); });
    draw(3, () => { g.moveTo(0, 56); g.bezierCurveTo(-46, 50, -44, 4, -18, -20); g.bezierCurveTo(-14, -2, -6, 4, -4, 8); g.bezierCurveTo(-8, -24, 6, -40, 4, -58); g.bezierCurveTo(30, -36, 46, 0, 36, 28); g.bezierCurveTo(30, 46, 16, 56, 0, 56); });
    draw(4, () => { g.moveTo(0, 50); g.bezierCurveTo(-60, 10, -50, -48, 0, -22); g.bezierCurveTo(50, -48, 60, 10, 0, 50); });
    { const [x, y] = cellAt(5); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) & 1 ? 'rgba(10,12,18,0.92)' : '#fff'; g.fillRect(x - 52 + i * 26, y - 52 + j * 26, 26, 26); } }
    draw(6, () => { for (const [a, b] of [[-50, 40], [-54, -30], [-26, 0], [0, -46], [26, 0], [54, -30], [50, 40]]) g.lineTo(a, b); });
    draw(7, () => { g.moveTo(-6, 12); g.bezierCurveTo(-30, -30, -50, -34, -60, -26); g.lineTo(-44, -16); g.lineTo(-56, -6); g.lineTo(-38, 0); g.lineTo(-48, 12); g.lineTo(-24, 14); g.lineTo(-6, 30);
      g.lineTo(6, 30); g.lineTo(24, 14); g.lineTo(48, 12); g.lineTo(38, 0); g.lineTo(56, -6); g.lineTo(44, -16); g.lineTo(60, -26); g.bezierCurveTo(50, -34, 30, -30, 6, 12); });
    /* dessins détaillés : une forme blanche, puis des trous sombres */
    const ink = (k, fn) => { const [x, y] = cellAt(k); g.save(); g.translate(x, y); g.fillStyle = 'rgba(10,12,18,0.92)'; fn(); g.restore(); }, disc = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b || a, 0, 0, TAU); g.fill(); };
    draw(8, () => { g.arc(0, -10, 42, Math.PI * 0.86, Math.PI * 2.14); g.lineTo(26, 30); g.lineTo(24, 52); g.lineTo(-24, 52); g.lineTo(-26, 30); }); ink(8, () => { disc(-17, -6, 12, 13); disc(17, -6, 12, 13); g.beginPath(); g.moveTo(0, 10); g.lineTo(-7, 24); g.lineTo(7, 24); g.fill(); for (const x of [-13, 0, 13]) g.fillRect(x - 1.5, 34, 3, 18); });
    draw(9, () => { g.moveTo(0, 2); g.bezierCurveTo(26, 2, 44, 34, 26, 48); g.bezierCurveTo(12, 56, 8, 44, 0, 44); g.bezierCurveTo(-8, 44, -12, 56, -26, 48); g.bezierCurveTo(-44, 34, -26, 2, 0, 2); }); { const [x, y] = cellAt(9); g.fillStyle = '#fff'; for (const [a, b] of [[-42, -6], [-17, -32], [17, -32], [42, -6]]) { g.beginPath(); g.ellipse(x + a, y + b, 12, 17, a * 0.008, 0, TAU); g.fill(); g.stroke(); } }
    draw(10, () => { g.arc(0, -12, 40, Math.PI, 0); g.lineTo(40, 50); g.lineTo(26, 36); g.lineTo(13, 52); g.lineTo(0, 36); g.lineTo(-13, 52); g.lineTo(-26, 36); g.lineTo(-40, 50); }); ink(10, () => { disc(-14, -10, 8, 12); disc(14, -10, 8, 12); disc(0, 14, 7, 9); });
    draw(11, () => { for (const a of [0, 1, 2, 3]) { const t = a * Math.PI / 2, c1 = Math.cos(t), s1 = Math.sin(t), q = (u, v) => [u * c1 - v * s1, u * s1 + v * c1]; g.lineTo(0, 0); g.bezierCurveTo(...q(-38, -22), ...q(-24, -60), ...q(0, -42)); g.bezierCurveTo(...q(24, -60), ...q(38, -22), 0, 0); } });
    draw(12, () => { for (let i = 0; i < 24; i++) { const a = i * TAU / 24, r = i % 2 ? 34 : 56; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } });
    draw(13, () => { for (const [a, b] of [[-54, -16], [8, -16], [8, -42], [56, 0], [8, 42], [8, 16], [-54, 16]]) g.lineTo(a, b); });
    draw(14, () => { g.moveTo(-58, -30); g.quadraticCurveTo(0, -6, 58, -30); g.lineTo(58, -10); for (let i = 0; i < 6; i++) { g.lineTo(58 - i * 19.3 - 9.6, 12 + 8 * Math.sin((i + 0.5) / 6 * Math.PI)); g.lineTo(58 - (i + 1) * 19.3, -12 + 10 * Math.sin((i + 1) / 6 * Math.PI)); } });
    draw(15, () => g.arc(0, 0, 54, 0, TAU)); ink(15, () => { g.lineWidth = 11; g.strokeStyle = 'rgba(10,12,18,0.92)'; g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.stroke(); disc(0, 0, 13); });
    const t = AnisoTex.add(srgbTex(new THREE.CanvasTexture(c)));
    return (mat = decalSkin(t, -3, { vertexColors: true, alphaTest: 0.3 }));
  }
  /* rayon vertical (axe y) ou latéral (axe x) contre la coque (masque 1, hors ailerons et rétroviseurs) : valeur la plus « extérieure » */
  function cast(P, mk, pt, ax, ia, ib, ta, tb, sign) {
    let best = -1e9;
    for (let o = 0, t = 0; o < P.length; o += 9, t++) {
      if ((mk && mk[t * 3] < 0.5) || (pt && pt[t * 3])) continue;
      const a1 = P[o + ia], b1 = P[o + ib], a2 = P[o + 3 + ia], b2 = P[o + 3 + ib], a3 = P[o + 6 + ia], b3 = P[o + 6 + ib];
      if (ta < Math.min(a1, a2, a3) || ta > Math.max(a1, a2, a3) || tb < Math.min(b1, b2, b3) || tb > Math.max(b1, b2, b3)) continue;
      const d = (b2 - b3) * (a1 - a3) + (a3 - a2) * (b1 - b3); if (Math.abs(d) < 1e-9) continue;
      const l1 = ((b2 - b3) * (ta - a3) + (a3 - a2) * (tb - b3)) / d, l2 = ((b3 - b1) * (ta - a3) + (a1 - a3) * (tb - b3)) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
      const v = (l1 * P[o + ax] + l2 * P[o + 3 + ax] + l3 * P[o + 6 + ax]) * sign; if (v > best) best = v;
    }
    return best > -1e8 ? best * sign : null;
  }
  function geometry(car, list) {
    const P = car.restPos, ud = car.geo.userData, mk = ud.mask, pt = ud.part; let zMin = 1e9, zMax = -1e9, xMax = 0;
    for (let i = 0; i < P.length; i += 3) { if (mk && mk[i / 3] < 0.5) continue; if (P[i + 2] < zMin) zMin = P[i + 2]; if (P[i + 2] > zMax) zMax = P[i + 2]; if (Math.abs(P[i]) > xMax) xMax = Math.abs(P[i]); }
    if (zMax < zMin) return null;
    const top = (x, z) => cast(P, mk, pt, 1, 0, 2, x, z, 1), side = (y, z, s) => cast(P, mk, pt, 0, 2, 1, z, y, s);
    let zr = null; const roof = () => { if (zr != null) return zr; let yr = -1e9; zr = 0; for (let z = zMin + 0.4; z < zMax - 0.4; z += 0.1) { const y = top(0, z); if (y != null && y > yr + 0.005) { yr = y; zr = z; } } return zr; };          // point le plus haut de la coque : le toit
    const K = (typeof NEW_BODIES !== 'undefined' && NEW_BODIES[car.kind]) || { truck: { y: 0.85 }, mod: { y: 0.62 }, vintage: { y: 0.52 }, hyper: { y: 0.42 } }[car.kind] || { y: 0.52 };
    /* audit 8 (lot F, § 2.13) : les autocollants contournent les numéros. Rectangles des numéros (après decalPos : une grille retirée
       est réduite à un point et ne compte pas) ; un autocollant qui en chevauche un glisse le long de la caisse, au plus près, ou
       rapetisse s'il n'y a pas la place. Avant, un grand autocollant posé sur la partie la plus bombée de la portière passait devant
       le numéro (livrée la plus chargée : 47 à 88 % du numéro visibles selon la carrosserie, tools/audit/numeros.js) */
    const NR = [];
    { const dp = car.decals && car.decals.geometry && car.decals.geometry.attributes.position;
      if (dp) for (let g0 = 0; g0 + 25 <= dp.count; g0 += 25) {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let i = g0; i < g0 + 25; i++) { const x = dp.getX(i), y = dp.getY(i), z = dp.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        const ex = x1 - x0, ey = y1 - y0, ez = z1 - z0; if (ez < 0.05) continue;
        if (ex < 0.5 * Math.min(ey, ez)) NR.push({ f: Math.sign(x0 + x1), a0: y0, a1: y1, z0, z1 }); else NR.push({ f: 0, a0: x0, a1: x1, z0, z1 });          // à plat ou en pente (plaque frontale du kart) : vu du dessus
      } }
    const clear = (f, a, z, hh) => !NR.some((r) => r.f === f && z + hh > r.z0 - 0.02 && z - hh < r.z1 + 0.02 && a + hh > r.a0 - 0.02 && a - hh < r.a1 + 0.02);
    const dodge = (f, a, z, h, ang, lo, hi) => {          // centre z et demi-taille de l'autocollant ; f : 1 ou -1 (portières, les deux en miroir), 0 (dessus)
      const k = Math.abs(Math.cos(ang)) + Math.abs(Math.sin(ang)), ok = (zz, hh) => zz >= lo && zz <= hi && clear(f, a, zz, hh * k) && (f === 0 || clear(-f, a, zz, hh * k));
      for (let hh = h; hh >= 0.06; hh *= 0.8) {
        if (ok(z, hh)) return [z, hh];
        const cs = []; for (const r of NR) if (r.f === f || (f !== 0 && r.f === -f)) cs.push(r.z1 + 0.02 + hh * k, r.z0 - 0.02 - hh * k);
        cs.sort((p, q) => Math.abs(p - z) - Math.abs(q - z)); for (const zz of cs) if (ok(zz, hh)) return [zz, hh];
      }
      return null;
    };
    const pos = [], uv = [], col = [], idx = [];
    const quad = (c, r, u, h, s) => {          // centre, vecteur droite, vecteur haut (unitaires), demi-taille, autocollant
      const ang = s.a * Math.PI / 4, ca = Math.cos(ang), sa = Math.sin(ang), R = [r[0] * ca + u[0] * sa, r[1] * ca + u[1] * sa, r[2] * ca + u[2] * sa], U = [u[0] * ca - r[0] * sa, u[1] * ca - r[1] * sa, u[2] * ca - r[2] * sa];
      const u0 = (s.s % 4) / 4, v1 = 1 - Math.floor(s.s / 4) / 4, u1 = u0 + 0.25, v0 = v1 - 0.25, C = rgb(s.c).map(lin), b = pos.length / 3;
      for (const [a, bb, uu, vv] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { for (let k = 0; k < 3; k++) pos.push(c[k] + R[k] * a * h + U[k] * bb * h); uv.push(uu, vv); col.push(C[0], C[1], C[2]); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    for (const s of list) {
      let h = CUSTOM.SIZES[s.r] / 2; const ang = s.a * Math.PI / 4;
      if (s.z === 1) {          // portières : les deux côtés, en miroir
        let z = clamp(0.45 + s.u * 0.12, zMin + 0.5, zMax - 0.5); const y = K.y + s.v * 0.08, dz = dodge(1, y, z, h, ang, zMin + 0.5, zMax - 0.5); if (!dz) continue; z = dz[0]; h = dz[1];
        for (const sg of [1, -1]) { let x = null; for (const dz of [-h, 0, h]) for (const dy of [-h, 0, h]) { const v = side(y + dy, z + dz, sg); if (v != null && (x == null || v * sg > x * sg)) x = v; } if (x == null) continue; quad([x + sg * 0.012, y, z], [0, 0, -sg], [0, 1, 0], h, s); }
        continue;
      }
      const x = -s.u * 0.12; let z = s.z === 0 ? zMax - 0.36 + s.v * 0.12 : s.z === 2 ? roof() + s.v * 0.12 : zMin + 0.55 + s.v * 0.12;          // vu de derrière, la droite de l'écran est du côté -x
      { const dz = dodge(0, x, z, h, ang, zMin + 0.3, zMax - 0.3); if (!dz) continue; z = dz[0]; h = dz[1]; }
      const yc = top(x, z), yf = top(x, z + h), yb = top(x, z - h); if (yc == null) continue;
      const sl = yf != null && yb != null ? clamp((yf - yb) / (2 * h), -1.2, 1.2) : 0, n = Math.hypot(1, sl), ym = yf != null && yb != null ? Math.max(yc, (yf + yb) / 2) : yc;          // posé dans la pente du capot ou du toit
      quad([x, ym + 0.014, z], [-1, 0, 0], [0, sl / n, 1 / n], h, s);
    }
    if (!pos.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  return { material, geometry, cast };
})();

/* ---------- néons : halo additif sous la voiture, plus fort de nuit ---------- */
const NEON_TEX = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.shadowColor = '#fff'; g.shadowBlur = 18; g.fillStyle = '#fff'; g.fillRect(16, 18, 32, 92); g.fillRect(16, 18, 32, 92); return (t = srgbTex(new THREE.CanvasTexture(c))); }; })();
function setNeon(car, idx) {
  if (car.neonMesh) { car.pivot.remove(car.neonMesh); car.neonMesh.geometry.dispose(); car.neonMesh.material.dispose(); car.neonMesh = null; }
  if (idx == null || idx < 0 || !CUSTOM.NEON[idx]) return;
  const bb = new THREE.Box3().setFromBufferAttribute(car.geo.attributes.position), w = bb.max.x - bb.min.x, l = bb.max.z - bb.min.z;
  const m = new THREE.MeshBasicMaterial({ map: NEON_TEX(), color: CUSTOM.NEON[idx] < 0 ? 0xffffff : CUSTOM.NEON[idx], transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.35, l * 1.15).rotateX(-Math.PI / 2), m); mesh.position.set(0, 0.05, (bb.max.z + bb.min.z) / 2); mesh.renderOrder = 1;
  mesh.onBeforeRender = () => { m.opacity = Night.on ? 0.9 : 0.32; if (CUSTOM.NEON[idx] < 0) m.color.setHSL(performance.now() / 4000 % 1, 1, 0.55); };
  car.neonMesh = mesh; car.pivot.add(mesh);
}
/* optiques avant teintées : triangles clairs (masque 0) tournés vers l'avant, au bout du nez */
function tintLamps(car, hex) {
  const g = car.geo, P = g.attributes.position.array, C = g.attributes.color.array, mk = g.userData.mask, t = rgb(hex).map(lin); let zMax = -1e9, n = 0;
  for (let i = 2; i < P.length; i += 3) if (P[i] > zMax) zMax = P[i];
  for (let o = 0, tr = 0; o < P.length; o += 9, tr++) {
    if (mk && mk[tr * 3] > 0.5) continue; if ((P[o + 2] + P[o + 5] + P[o + 8]) / 3 < zMax - 0.45) continue;
    if (!(C[o] > 0.7 && C[o + 1] > 0.55 && C[o + 2] > 0.3)) continue;
    const ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], wx = P[o + 6] - P[o], wy = P[o + 7] - P[o + 1], uz = P[o + 5] - P[o + 2], wz = P[o + 8] - P[o + 2];
    const nz = ux * wy - uy * wx, nl = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, nz) || 1; if (nz / nl < 0.5) continue;
    for (let k = 0; k < 3; k++) { C[o + k * 3] = car.baseCol[o + k * 3] = t[0]; C[o + k * 3 + 1] = car.baseCol[o + k * 3 + 1] = t[1]; C[o + k * 3 + 2] = car.baseCol[o + k * 3 + 2] = t[2]; } n++;
  }
  if (n) g.attributes.color.needsUpdate = true; return n;
}
{
  const rb = rebuildCar;
  rebuildCar = function (car, kind, lv) {
    rb(car, kind, lv);
    if (car.stkMesh) { car.pivot.remove(car.stkMesh); car.stkMesh.geometry.dispose(); car.stkMesh = null; }
    car.smk = (lv && lv.smk) | 0;          // fumée de couleur (FX.tyre), aussi pour les autres pilotes en ligne
    const L = lv && lv.cust ? lv : null; if (!L) { setNeon(car, -1); return; }
    const lc = (CUSTOM.LAMP[L.lamp | 0] || CUSTOM.LAMP[0]).c; car.lampCol = lc === -1 ? L.lampC : lc; car.sndVar = L.snd | 0;
    if (car.lampCol != null) tintLamps(car, car.lampCol);
    decalPos(car, L.npos | 0); if (L.npos) setLogos(car);          // un numéro déplacé : les logos lui laissent sa nouvelle place
    if (L.nout || L.nsh) car.decals.material = custAtlas(L.font | 0, L.ncol == null ? 0xffffff : L.ncol, L.nout | 0, L.nsh | 0);
    if (L.stk && L.stk.length) { const g = STICKERS.geometry(car, L.stk); if (g) { car.stkMesh = new THREE.Mesh(g, STICKERS.material()); car.pivot.add(car.stkMesh); } }
    setNeon(car, L.neon);
  };
}

/* ---------- interface : la suite des cartes du garage ---------- */
{
  const G = Game;
  Object.assign(G, {
    stkSel: 0, lvCode: '',
    custCat() { return this.mode === 'career' && this.career && this.career.started ? this.career.cat : typeof quickCfg === 'function' ? quickCfg().cat : 'stock'; },
    custCards() {
      const m = this.root.meta, P = m.paint, S = P.stk || [], sel = clamp(this.stkSel | 0, 0, Math.max(0, S.length - 1));
      const chip = (on, pn, t, st) => '<div class="chip' + (on ? ' on' : '') + '" data-pn="' + pn + '" role="button"' + (st ? ' style="' + st + '"' : '') + '>' + t + '</div>';
      const sw = (on, pn, bg, t) => '<div class="sw' + (on ? ' on' : '') + '" style="background:' + bg + '" data-pn="' + pn + '" role="button" aria-label="' + escH(t) + '"></div>';
      const pick = (f, v, t) => '<label class="colpick">' + t + ' <input type="color" data-col="' + f + '" value="' + hex6(v) + '"></label>';
      const card = (h, b) => '<div class="pcard" data-gs="' + SEC[h] + '"><h3>' + T(h) + '</h3>' + b + '</div>', note = (t) => '<div class="note">' + t + '</div>';
      const lk = (f, i, html) => { const nd = CUSTOM.NEED[f] && CUSTOM.NEED[f][i]; return !nd || liveryOk(m, nd) ? html : html.replace('class="chip', 'class="chip lock').replace('role="button"', 'role="button" title="' + escH(T('Débloqué par : {a}', { a: Garage.achName(nd) })) + '"'); };          // R11 : élément de la collection pas encore gagné
      const SEC = { 'ZONES ET DÉGRADÉS': 'color', AUTOCOLLANTS: 'stick', 'MODÈLE DE JANTES ET PNEUS': 'parts', 'NÉONS': 'parts', 'KIT DE CARROSSERIE': 'parts', 'FUMÉE DES PNEUS': 'parts', PHARES: 'parts', 'TON PILOTE': 'pilot', 'CASQUE ET COMBINAISON': 'pilot', 'NUMÉRO : POSITION ET STYLE': 'num', 'SON DU MOTEUR': 'parts', 'LIVRÉES ENREGISTRÉES': 'save', 'CODE DE PARTAGE': 'save' };          // l'onglet du garage de chaque carte
      const body = P.bc >= 0 ? P.bc : PAINTS[P.c].c, acc = P.ac >= 0 ? P.ac : ACCENTS[P.a];
      let h = Garage.bar() + MesVoitures.html(this) + Garage.cars(this) + Garage.card(this) + card('ZONES ET DÉGRADÉS', '<div class="chips">' + pick('z3', P.z3 >= 0 ? P.z3 : 0x333a44, T('Zone 3 (bas de caisse)')) + chip(P.z3 < 0, 'cu.auto:z3', T('Auto')) + '</div>' + note(T('Motifs « Trois zones », « Dégradé vertical » et « Dégradé diagonal » : carrosserie en haut, accent au milieu, zone 3 en bas.')));
      let sb = S.length ? '<div class="chips">' + S.map((s, i) => chip(i === sel, 'cu.stksel:' + i, '<i class="stkdot" style="background:' + hex6(s.c) + '"></i>' + T(CUSTOM.STK[s.s]) + ' · ' + T(CUSTOM.ZONES[s.z]))).join('') + '</div>' : '';
      if (S.length) {
        const s = S[sel];
        sb += '<div class="stkedit"><div class="chips">' + CUSTOM.ZONES.map((n, i) => chip(s.z === i, 'cu.stkz:' + i, T(n))).join('') + '</div><div class="chips">' +
          chip(false, 'cu.stkmv:-1,0', '◀') + chip(false, 'cu.stkmv:1,0', '▶') + chip(false, 'cu.stkmv:0,1', '▲') + chip(false, 'cu.stkmv:0,-1', '▼') + chip(false, 'cu.stksz:-1', '−') + chip(false, 'cu.stksz:1', '+') + chip(false, 'cu.stkrot:1', '↻') +
          '<label class="colpick">' + T('Couleur') + ' <input type="color" data-stk="' + sel + '" value="' + hex6(s.c) + '"></label>' + chip(false, 'cu.stkdel:' + sel, T('Retirer')) + '</div></div>';
      }
      if (S.length < CUSTOM.MAXSTK) sb += '<div class="chips">' + CUSTOM.STK.map((n, i) => chip(false, 'cu.stkadd:' + i, '+ ' + T(n))).join('') + '</div>';
      h += card('AUTOCOLLANTS', sb + note(T('Jusqu\'à {n} autocollants sur la coque : capot, portières (des deux côtés), toit ou arrière. Flèches pour les déplacer, − et + pour la taille, ↻ pour tourner.', { n: CUSTOM.MAXSTK })));
      h += card('MODÈLE DE JANTES ET PNEUS', '<div class="chips">' + CUSTOM.RIMST.map((n, i) => lk('rimSt', i, chip((P.rimSt | 0) === i, 'cu.set:rimSt=' + i, T(n)))).join('') + '</div><div class="chips">' + CUSTOM.TYRE.map((n, i) => chip((P.tyre | 0) === i, 'cu.set:tyre=' + i, T(n))).join('') + '</div>' + note(T('Jantes et lettrage visibles de près à partir du niveau Haut.')));
      h += card('KIT DE CARROSSERIE', '<div class="chips">' + CUSTOM.KIT.map((n, i) => lk('kit', i, chip((P.kit | 0) === i, 'cu.set:kit=' + i, T(n)))).join('') + '</div>' + note(Kits.ok(Garage.kind(this)) ? T('Le kit se pose sur toutes les voitures fermées, dans toutes les catégories. Il ne change rien à la conduite, et il s\'arrache dans les chocs.') : T('Cette voiture n\'a pas de carrosserie fermée : le kit se verra sur tes autres voitures.')));
      h += card('FUMÉE DES PNEUS', '<div class="chips">' + CUSTOM.SMK.map((q, i) => lk('smk', i, chip((P.smk | 0) === i, 'cu.set:smk=' + i, '<i class="stkdot" style="background:' + (q[1] === -2 ? 'conic-gradient(red,yellow,lime,cyan,blue,magenta,red)' : hex6(q[1] == null ? 0xb9bec6 : q[1])) + '"></i>' + T(q[0])))).join('') + '</div>' + note(T('Elle sort quand les pneus glissent ou se bloquent sur le bitume.')));
      h += card('NÉONS', '<div class="swatches">' + sw(P.neon < 0, 'cu.set:neon=-1', 'repeating-linear-gradient(45deg,#2a2f3a 0 6px,#4a5160 6px 12px)', T('Aucun')) + CUSTOM.NEON.map((c, i) => sw(P.neon === i, 'cu.set:neon=' + i, c < 0 ? 'conic-gradient(red,yellow,lime,cyan,blue,magenta,red)' : hex6(c), T(c < 0 ? 'Néon arc-en-ciel' : 'Néon'))).join('') + '</div>' + note(T('Lumière sous la voiture, surtout visible de nuit.')));
      h += card('PHARES', '<div class="chips">' + CUSTOM.LAMP.map((q, i) => chip((P.lamp | 0) === i, 'cu.set:lamp=' + i, T(q.name), 'box-shadow:inset 0 -3px 0 ' + hex6(q.c == null ? 0xfff4d6 : q.c < 0 ? (P.lampC == null ? 0xffffff : P.lampC) : q.c))).join('') + '</div><div class="chips">' + pick('lampC', P.lampC == null ? 0xffffff : P.lampC, T('Couleur libre')) + '</div>' + note(T('Optiques, faisceaux et halos de nuit. Les feux arrière restent rouges.')));
      if (this.career && this.career.driver && !NetRoom.on) h += card('TON PILOTE', '<div class="chips">' + chip(false, 'g3.face:1', T('Visage et corps')) + '</div>' + note(T('Peau, cheveux, yeux, traits, carrure et taille : ton pilote change partout dans le jeu.')));
      h += card('CASQUE ET COMBINAISON', '<div class="chips">' + pick('hc1', P.hc1 >= 0 ? P.hc1 : acc, T('Casque')) + pick('hc2', P.hc2 >= 0 ? P.hc2 : 0xf2f4f7, T('Décor')) + pick('suit', P.suit >= 0 ? P.suit : body, T('Combinaison')) + chip(P.hc1 < 0 && P.hc2 < 0 && P.suit < 0, 'cu.auto:helmet', T('Auto')) + '</div><div class="chips">' + CUSTOM.HPAT.map((n, i) => lk('hpat', i, chip((P.hpat | 0) === i, 'cu.set:hpat=' + i, T(n)))).join('') + '</div><div class="chips">' + pick('glv', P.glv >= 0 ? P.glv : P.suit >= 0 ? P.suit : body, T('Gants')) + CUSTOM.GST.map((n, i) => lk('gst', i, chip((P.gst | 0) === i, 'cu.set:gst=' + i, T(n)))).join('') + '</div>' + note(T('Le pilote se voit à travers les vitres à partir du niveau Hyper.')));
      h += card('NUMÉRO : POSITION ET STYLE', '<div class="chips">' + CUSTOM.NPOS.map((n, i) => chip((P.npos | 0) === i, 'cu.set:npos=' + i, T(n))).join('') + '</div><div class="chips">' + CUSTOM.NOUT.map((n, i) => chip((P.nout | 0) === i, 'cu.set:nout=' + i, T(n))).join('') + chip(!!P.nsh, 'cu.set:nsh=' + (P.nsh ? 0 : 1), T('Ombre portée')) + '</div>');
      h += card('SON DU MOTEUR', '<div class="chips">' + CUSTOM.SND.map((n, i) => chip((P.snd | 0) === i, 'cu.set:snd=' + i, T(n))).join('') + '</div>' + note(T('Variante du son de ta voiture, dans toutes les catégories. Touche une variante pour l\'écouter.')));
      const L = custLivs(m), cat = this.custCat(), dot = (s) => '<i class="lvdot" style="background:' + hex6(s.bc >= 0 ? s.bc : PAINTS[s.c].c) + ';border-color:' + hex6(s.ac >= 0 ? s.ac : ACCENTS[s.a]) + '"></i>';
      let lb = '<div class="lvslot"><span>' + (L.cat[cat] ? dot(L.cat[cat]) : '') + T('Catégorie : {k}', { k: T((CAT[cat] || CAT.stock).name) }) + '</span><span class="chips">' + chip(false, 'cu.save:cat', T('Enregistrer')) + (L.cat[cat] ? chip(false, 'cu.load:cat', T('Charger')) + chip(false, 'cu.clr:cat', '✕') : '') + '</span></div>';
      for (let i = 0; i < CUSTOM.SLOTS; i++) { const s = L.slots[i]; lb += '<div class="lvslot"><span>' + (s ? dot(s) : '') + T('Emplacement {n}', { n: i + 1 }) + (s ? '' : ' · ' + T('vide')) + '</span><span class="chips">' + chip(false, 'cu.save:' + i, T('Enregistrer')) + (s ? chip(false, 'cu.load:' + i, T('Charger')) + chip(false, 'cu.clr:' + i, '✕') : '') + '</span></div>'; }
      h += card('LIVRÉES ENREGISTRÉES', lb + note(T('La livrée d\'une catégorie s\'applique toute seule quand tu cours dans cette catégorie. Ton numéro ne change pas.')));
      h += card('CODE DE PARTAGE', '<div class="chips">' + chip(false, 'cu.code', T('Afficher et copier mon code')) + '</div>' + (this.lvCode ? '<input class="lvcode" readonly value="' + escH(this.lvCode) + '" aria-label="' + escH(T('Mon code')) + '">' : '') +
        '<textarea class="lvcode" id="lvImp" rows="2" placeholder="' + escH(T('Colle un code OVL2:… ici')) + '" aria-label="' + escH(T('Code à importer')) + '"></textarea><div class="chips">' + chip(false, 'cu.imp', T('Importer la livrée')) + '</div>' + note(T('Les éléments pas encore débloqués reviennent au réglage de base.')));
      return h;
    }
  });
  const rp = G.renderPanel;
  G.renderPanel = function () { rp.call(this); if (this.panelKind === 'paint') { $('pnR').innerHTML = this.custCards(); Garage.tabs(); } else $('pnTabs').innerHTML = ''; };
  const pa = G.panelAct;
  G.panelAct = function (a) {
    if (!/^cu\./.test(a)) return pa.call(this, a);
    const m = this.root.meta, P = m.paint, i = a.indexOf(':'), op = i < 0 ? a.slice(3) : a.slice(3, i), v = i < 0 ? '' : a.slice(i + 1); if (!Array.isArray(P.stk)) P.stk = [];
    const S = P.stk, sel = clamp(this.stkSel | 0, 0, Math.max(0, S.length - 1)), s = S[sel], L = custLivs(m), slot = (x) => (x === 'cat' ? null : clamp(+x | 0, 0, CUSTOM.SLOTS - 1));
    switch (op) {
      case 'set': { const [f, x] = v.split('='), F = CUSTOM.FIELDS[f]; if (!F) break; const k = clamp(+x | 0, F[0], F[1]), nd = CUSTOM.NEED[f] && CUSTOM.NEED[f][k];
        if (nd && !liveryOk(m, nd)) { this.toast(T('Pas encore débloqué : {a}', { a: Garage.achName(nd) }), 1800); return; } P[f] = k; if (f === 'snd') { const c = CATEGORIES.find((q) => q.id === this.custCat()), D = DISC[c ? c.disc : this.custCat()]; const kd = D ? D.body : 'stock'; Sound.rev(Modeles.key(kd, Modeles.own(this, kd)), k); } break; }          // audit 8 (lot H) : on l'entend tout de suite
      case 'look': { const q = Kits.look(+v | 0); if (!q) break; if (!liveryOk(m, 'first_finish')) { this.toast(T('Termine une première course pour ouvrir les looks.'), 2000); return; }
        const o = sanePaint(Object.assign(custCopy(P), q), m), miss = ['pat', 'rimSt', 'kit', 'smk'].filter((k) => o[k] !== q[k]), n = T(Kits.LOOKS[+v | 0][0]); Object.assign(P, o); this.stkSel = 0;
        this.toast(miss.length ? T('Look posé : {n}. Une partie se gagne encore : {l}', { n, l: miss.map((k) => T(Garage.fieldName(k))).join(', ') }) : T('Look posé : {n}', { n }), miss.length ? 3200 : 1400); break; }
      case 'auto': if (v === 'helmet') { P.hc1 = -1; P.hc2 = -1; P.suit = -1; } else if (v === 'z3') P.z3 = -1; break;
      case 'stkadd': if (S.length < CUSTOM.MAXSTK) { S.push({ s: clamp(+v | 0, 0, CUSTOM.STK.length - 1), c: 0xffffff, z: 0, u: 0, v: 0, r: 2, a: 0 }); this.stkSel = S.length - 1; } break;
      case 'stksel': this.stkSel = clamp(+v | 0, 0, S.length - 1); break;
      case 'stkz': if (s) { s.z = clamp(+v | 0, 0, 3); s.u = 0; s.v = s.z === 2 && (P.npos | 0) !== 1 ? 3 : 0; } break;          // sur le toit : devant le numéro
      case 'stkmv': if (s) { const [dx, dy] = v.split(',').map(Number); s.u = clamp(s.u + (dx | 0), -4, 4); s.v = clamp(s.v + (dy | 0), -4, 4); } break;
      case 'stksz': if (s) s.r = clamp(s.r + (+v | 0), 0, 4); break;
      case 'stkrot': if (s) s.a = (s.a + 1) % 8; break;
      case 'stkdel': S.splice(clamp(+v | 0, 0, S.length - 1), 1); this.stkSel = Math.max(0, sel - 1); break;
      case 'save': { const c = custCopy(P); if (v === 'cat') L.cat[this.custCat()] = c; else L.slots[slot(v)] = c; this.toast(T('Livrée enregistrée'), 1200); break; }
      case 'load': { const c = v === 'cat' ? L.cat[this.custCat()] : L.slots[slot(v)]; if (!c) return; Object.assign(P, sanePaint(c, m)); this.stkSel = 0; this.toast(T('Livrée chargée'), 1200); break; }
      case 'clr': if (v === 'cat') delete L.cat[this.custCat()]; else L.slots[slot(v)] = null; break;
      case 'code': this.lvCode = liveryCode(P); try { if (navigator.clipboard) navigator.clipboard.writeText(this.lvCode).then(() => this.toast(T('Code copié'), 1200), () => {}); } catch (e) { /* presse-papiers indisponible : le code reste affiché */ } break;
      case 'imp': { const ta = $('lvImp'), o = readLiveryCode(ta && ta.value, m); if (!o) { this.toast(T('Code de livrée invalide'), 1600); return; } Object.assign(P, o); this.stkSel = 0;
        const lk = o._locked || []; this.toast(lk.length ? T('Livrée importée · {n} élément(s) pas encore débloqué(s), remis au réglage de base : {l}', { n: lk.length, l: lk.map((k) => T(Garage.fieldName(k))).join(', ') }) : T('Livrée importée'), lk.length ? 3600 : 1400); break; }
      default: return;
    }
    this.applyPaint(); this.persist(); this.renderPanel();
  };
  const pl = G.playerLivery;
  G.playerLivery = function (kind) {
    const lv = pl.call(this, kind), M = this.root.meta.paint, n = (x, d) => (x == null ? d : x), P = this.mode === 'career' && !this.special && Patron.ace(this.career) ? Object.assign({}, M, { hc1: -1, hc2: -1, hpat: 0, suit: -1 }) : M;          // pilote engagé : pas ton casque ni ta combinaison
    return Object.assign(lv, { cust: 1, z3: n(P.z3, -1), rimSt: P.rimSt | 0, tyre: P.tyre | 0, neon: n(P.neon, -1), lamp: P.lamp | 0, lampC: n(P.lampC, 0xffffff), hc1: n(P.hc1, -1), hc2: n(P.hc2, -1), hpat: P.hpat | 0, suit: n(P.suit, -1),
      glv: n(P.glv, -1), gst: P.gst | 0, npos: P.npos | 0, nout: P.nout | 0, nsh: P.nsh | 0, snd: P.snd | 0, kit: P.kit | 0, smk: P.smk | 0, stk: (P.stk || []).map((s) => Object.assign({}, s)) }, kind === 'kart' && KartFun.mine() ? { fk: KartFun.mine() } : null);          // Kart fun : ton kart et ta tenue (15zzzi-kartfun.js)
  };
  /* livrée enregistrée pour la catégorie : appliquée au départ de chaque course de cette catégorie (R4 : appelée au début de Game.startRace) */
  G.catLivery = function () {
    const m = this.root && this.root.meta, c = m && m.livs && m.livs.cat ? m.livs.cat[this.custCat()] : null;
    if (c && !this.special) Object.assign(m.paint, sanePaint(c, m));
  };
  /* une retouche faite dans le panneau met aussi à jour la livrée enregistrée de la catégorie en cours (sinon elle l'écraserait au départ suivant) */
  const ap = G.applyPaint;
  G.applyPaint = function () {
    ap.apply(this, arguments);
    const m = this.root && this.root.meta; if (!m || !this.panelOpen || this.panelKind !== 'paint' || !m.livs || !m.livs.cat) return;
    const id = this.custCat(); if (m.livs.cat[id]) m.livs.cat[id] = custCopy(m.paint);
  };
  const bm = G.bindMeta;
  G.bindMeta = function () {
    bm.call(this);
    $('panel').addEventListener('input', (e) => {
      const t = e.target, P = this.root.meta.paint; if (!t || !t.dataset) return;
      if (t.dataset.stk != null && P.stk && P.stk[+t.dataset.stk]) { P.stk[+t.dataset.stk].c = parseInt(t.value.slice(1), 16) || 0; this.applyPaint(); this.persist(); }
      else if (t.dataset.col === 'lampC' && (P.lamp | 0) !== 5) { P.lamp = 5; this.applyPaint(); this.persist(); }
    });
    window.addEventListener('keydown', (e) => { const t = e.target; if (t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && /^(text|search)$/.test(t.type)))) e.stopImmediatePropagation(); }, true);          // on tape un code : les touches ne pilotent pas la voiture
  };
}
