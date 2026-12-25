'use strict';
/* =====================================================================
   5f. ÉDITEUR DE LIVRÉE : motifs, couleurs libres, police et couleur du numéro, jantes, aileron, logos de sponsors
   Le motif est « peint » triangle par triangle sur la carrosserie (couleurs de sommets) : aucun fichier image.
   ===================================================================== */
const LIVERY = {
  PATTERNS: [
    { id: 'none', name: 'Uni', need: null }, { id: 'stripe', name: 'Bandes de course', need: null }, { id: 'half', name: 'Bicolore', need: null },
    { id: 'fade', name: 'Dégradé', need: 'first_finish' }, { id: 'flame', name: 'Flammes', need: 'first_win' }, { id: 'bolt', name: 'Éclair', need: 'rain_win' },
    { id: 'chevron', name: 'Chevrons', need: 'podium10' }, { id: 'checker', name: 'Damier', need: 'wins5' }, { id: 'side', name: 'Flancs', need: 'promo1' },
    { id: 'zones3', name: 'Trois zones', need: null }, { id: 'fadeV', name: 'Dégradé vertical', need: null }, { id: 'fadeD', name: 'Dégradé diagonal', need: null }
  ],
  FONTS: [{ name: 'Course', f: 'italic 900 64px "Arial Black",Impact,Arial,sans-serif', need: null }, { name: 'Étroite', f: '900 70px Impact,"Arial Narrow",sans-serif', need: null },
    { name: 'Rétro', f: 'bold 68px Georgia,"Times New Roman",serif', need: 'medal_gold' }, { name: 'Pochoir', f: 'bold 66px "Courier New",monospace', need: 'medals6' },
    { name: 'Arrondie', f: 'bold 68px "Trebuchet MS",Verdana,sans-serif', need: 'sim_win' }, { name: 'Bloc', f: '900 74px "Arial Black",Arial,sans-serif', need: 'lic_a' }],          // R11 : deux polices de plus, gagnées en carrière
  NUMCOL: [0xffffff, 0x111827, 0xffd23f, 0xd62828, 0x1d4ed8, 0x16a34a],
  RIMS: [0x9ea3ad, 0x1b1d22, 0xd4a017, 0xf2f4f7, -1],                 // -1 : couleur d'accent
  WINGS: [{ name: 'Standard', need: null }, { name: 'Bas', need: null }, { name: 'Haut', need: 'medal_gold' }, { name: 'Aucun', need: 'champion' }],
  BRANDS: ['NITROX', 'VOLTA', 'NORDIK', 'KESTREL', 'TURBO', 'APEX', 'ORBIT', 'ZEPHYR'], BCOL: ['#e63946', '#1d6fd8', '#2a9d5c', '#f4b400', '#ff7a1a', '#7b4dd6', '#0ea5e9', '#111827']
};
let CUR_LV = null;          // livrée du joueur pendant la construction de sa carrosserie (zone 3, jantes, casque : voir 15q-custom.js)
const helmCol = (acc) => (CUR_LV && CUR_LV.hc1 >= 0 ? rgb(CUR_LV.hc1) : acc);          // casque des cockpits ouverts
/* le casque du joueur : deux couleurs et 11 décors (CUSTOM.HPAT), le même dessin sur toutes les voitures, cockpit ouvert ou fermé.
   Rend la couleur d'un point de la coque (centre x, y, z, taille s) ; hors livrée du joueur, la couleur unie. helmSeg : facettes, plus fines pour les décors de créateur */
const helmSeg = (w, h) => (CUR_LV && CUR_LV.hpat >= 7 && CarLOD.lv >= 2 ? (CarLOD.lv >= 3 ? [48, 32] : [32, 22]) : CUR_LV && CUR_LV.hpat > 0 && CarLOD.lv >= 2 ? [Math.max(w, 16), Math.max(h, 12)] : [w, h]);
function helmTone(x, y, z, s, col) {
  const L = CUR_LV, vis = [0.06, 0.07, 0.09], c1 = helmCol(col), c2 = L && L.hc2 >= 0 ? rgb(L.hc2) : [0.95, 0.96, 0.97], hp = L ? L.hpat | 0 : 0;
  return (cx, cy, cz, nx, ny, nz) => {
    const lx = (cx - x) / s, ly = (cy - y) / s; if (visorAt(lx, ly, (cz - z) / s)) return vis;          // 15l-ambiance.js
    if (hp === 1) return Math.abs(lx) < 0.035 ? c2 : c1;
    if (hp === 2) return ly > 0.01 ? c1 : c2;
    if (hp === 3) return nz > 0.15 && Math.abs(ny) < 0.62 ? c2 : c1;
    if (hp === 4) return ly > 0.085 ? (Math.abs(Math.sin(Math.atan2(lx, (cz - z) / s) * 5)) > 0.55 && ly > 0.11 ? [0.98, 0.78, 0.16] : [0.9, 0.68, 0.12]) : c1;          // couronne dorée
    if (hp === 5) return (Math.floor(lx * 22 + 10) + Math.floor(ly * 22 + 10)) & 1 ? c2 : c1;          // damier
    if (hp === 6) return Math.abs(ly - 0.035 * (2 * Math.abs(((lx * 9 + 10) % 2) - 1) - 1)) < 0.022 ? c2 : c1;          // zigzag
    if (hp === 7) { const a = Math.atan2(lx, (cz - z) / s), h = -0.045 + 0.07 * Math.abs(Math.sin(a * 4)) + 0.025 * Math.abs(Math.sin(a * 7 + 1)); return ly < h - 0.03 ? c2 : ly < h ? [c1[0] * 0.5 + c2[0] * 0.5, c1[1] * 0.5 + c2[1] * 0.5, c1[2] * 0.5 + c2[2] * 0.5] : c1; }          // flammes : elles montent du menton, avec un liseré
    if (hp === 8) { const q = (cz - z) / s; return Math.abs(q - (ly > 0.03 ? 0.05 - ly * 0.7 : ly > -0.02 ? 0.07 - ly * 2.4 : 0.02 - ly * 0.7)) < 0.026 ? c2 : c1; }          // éclair, sur les deux côtés
    if (hp === 9) { const a = Math.atan2(lx, (cz - z) / s) * 8 / TAU + 8, u = a - Math.floor(a) - 0.5, v = (ly - 0.045) * 9; return ly > 0.105 || Math.hypot(u, v) < 0.3 * (0.72 + 0.28 * Math.cos(5 * Math.atan2(v, u) - Math.PI / 2)) ? c2 : c1; }          // couronne d'étoiles
    if (hp === 10) { const k = 0.5 + 0.5 * Math.sin(ly * 26 + 0.6), g = 0.42 + 0.55 * k; return Math.abs(ly + 0.01) < 0.02 ? c1 : [g * 0.95, g * 0.98, Math.min(1, g * 1.06)]; }          // chrome : reflets clairs et sombres, un filet de couleur
    return c1;
  };
}
const suitCol = (def) => (CUR_LV ? rgb(CUR_LV.suit >= 0 ? CUR_LV.suit : CUR_LV._body) : def);          // combinaison
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/* fonction de couleur de la caisse selon le motif ; (cx,cy,cz) centre du triangle, (nx,ny,nz) normale */
function bodyColorFn(pat, body, acc, dark, yLo, yMid) {
  yLo = yLo == null ? 0.4 : yLo; yMid = yMid == null ? 0.61 : yMid;
  const base = (cx, cy, cz, nx, ny, nz) => (ny < -0.5 ? dark : Math.abs(nx) > 0.5 && cy < yLo ? dark : nz > 0.5 && cy < yLo + 0.1 ? dark : null);
  return (cx, cy, cz, nx, ny, nz) => {
    const b = base(cx, cy, cz, nx, ny, nz); if (b) return b;
    const top = ny > 0.5, side = Math.abs(nx) > 0.5, z3 = CUR_LV && CUR_LV.z3 >= 0 ? rgb(CUR_LV.z3) : mix3(body, dark, 0.55);
    switch (pat) {
      case 'zones3': return top ? body : cy > yMid ? acc : z3;          // toit et capot · bande haute · bas de caisse
      case 'fadeV': { const t = smooth01((yMid + 0.45 - cy) / 0.6); return t < 0.5 ? mix3(body, acc, t * 2) : mix3(acc, z3, t * 2 - 1); }
      case 'fadeD': return mix3(body, acc, smooth01((cz * 0.55 - cy * 1.1 + 1.6) / 3.0));
      case 'none': return body;
      case 'half': return cz > 0.1 ? body : acc;
      case 'fade': return mix3(body, acc, smooth01((-cz + 1.6) / 3.6));
      case 'flame': if (cz > -0.3 && (side ? cy < yLo + 0.12 + 0.2 * Math.abs(Math.sin(cz * 4.5)) : top && cz > 1.0 && Math.abs(cx) < 0.25 + 0.3 * Math.abs(Math.sin(cz * 6)))) return acc; return body;
      case 'bolt': if (side && Math.abs(cy - (yMid - 0.05 + 0.1 * Math.abs(((cz * 1.4) % 2) - 1))) < 0.06) return acc; if (top && Math.abs(cx) < 0.12) return acc; return body;
      case 'chevron': if (top && ((cz + Math.abs(cx) * 1.3 + 10) % 1.1) < 0.42) return acc; return body;
      case 'checker': if (top && ((Math.floor(cx * 3) + Math.floor(cz * 3)) & 1) && cz > 0.9) return acc; if (side && ((Math.floor(cz * 3) + Math.floor(cy * 6)) & 1) && cz < -1.2) return acc; return body;
      case 'side': return side ? acc : body;
      default: if (top) return Math.abs(cx) < 0.33 ? acc : body; if (side) return cy < yMid ? acc : body; return body;      // bandes de course (motif d'origine)
    }
  };
}
/* atlas des numéros dans une police et une couleur données (un par voiture personnalisée) */
const _digitCache = {};
function digitAtlas(font, col) {
  const key = font + '|' + col; if (_digitCache[key]) return _digitCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), cell = 102.4;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = LIVERY.FONTS[font] ? LIVERY.FONTS[font].f : LIVERY.FONTS[0].f; g.lineJoin = 'round'; g.lineWidth = 9;
  const dark = (col >> 16 & 255) + (col >> 8 & 255) + (col & 255) < 300; g.strokeStyle = dark ? '#f4f4f4' : '#0a0d14'; g.fillStyle = hex6(col);
  for (let n = 0; n < 100; n++) { const x = (n % 10) * cell + cell / 2, y = Math.floor(n / 10) * cell + cell / 2 + 3; g.strokeText(String(n), x, y); g.fillText(String(n), x, y); }
  const t = AnisoTex.add(srgbTex(new THREE.CanvasTexture(c)));
  return (_digitCache[key] = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));          // devant les autocollants, comme decalMat (audit 8, lot F)
}
/* logos de sponsors : un atlas de 8 marques, posés sur le capot et les ailes arrière */
const LOGOS = (() => {
  let mat = null;
  function material() {
    if (mat) return mat;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    LIVERY.BRANDS.forEach((b, k) => { const x = (k % 2) * 512, y = Math.floor(k / 2) * 128; g.fillStyle = LIVERY.BCOL[k]; g.beginPath(); g.roundRect ? g.roundRect(x + 8, y + 12, 496, 104, 26) : g.rect(x + 8, y + 12, 496, 104); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke(); g.fillStyle = '#fff'; g.font = 'italic 900 72px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b, x + 256, y + 68); });
    const t = AnisoTex.add(srgbTex(new THREE.CanvasTexture(c)));
    return (mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }
  /* quads : capot (centre, haut), ailes arrière gauche et droite */
  function geometry(brand, kind) {
    const u0 = (brand % 2) / 2, v1 = 1 - Math.floor(brand / 2) / 4, u1 = u0 + 0.5, v0 = v1 - 0.25, pos = [], uv = [], idx = [];
    const H = { stock: [0.89, 1.5, 0.99], vintage: [0.94, 1.5, 0.97], truck: [1.26, 2.0, 1.03] }[kind || 'stock'] || [0.89, 1.5, 0.99];          // lot F : « vintage » (avant « retro », le nom de la discipline : les anciennes n'avaient jamais de logos) ; rebuildCar pose ensuite chaque logo sur la coque
    const quad = (c, r, u, w, h) => { const b = pos.length / 3; for (const [a, bb, uu, vv] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { pos.push(c[0] + r[0] * a * w + u[0] * bb * h, c[1] + r[1] * a * w + u[1] * bb * h, c[2] + r[2] * a * w + u[2] * bb * h); uv.push(uu, vv); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    quad([0, H[0] - 0.06, H[1]], [1, 0, 0], [0, 0, -1], kind === 'truck' ? 0.34 : 0.42, kind === 'truck' ? 0.09 : 0.11);          // lisible de face, comme à la télévision (avant : à l'envers)
    const A = !kind || kind === 'stock' ? [0.825, 0.26, 0.065] : kind === 'truck' ? [1.1, 0.4, 0.1] : [0.86, 0.25, 0.062];          // stock-car, camion, ancienne : sur l'aile, au-dessus du passage de roue
    quad([H[2], A[0], -1.55], [0, 0, -1], [0, 1, 0], A[1], A[2]);
    quad([-H[2], A[0], -1.55], [0, 0, 1], [0, 1, 0], A[1], A[2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  return { material, geometry };
})();
/* ajoute ou met à jour les logos d'une voiture */
function setLogos(car, brand) {
  if (car.logoMesh) { car.pivot.remove(car.logoMesh); car.logoMesh.geometry.dispose(); car.logoMesh = null; }
  if (brand == null || brand < 0 || !['stock', 'vintage', 'truck'].includes(car.kind || 'stock')) return;
  car.logoMesh = new THREE.Mesh(LOGOS.geometry(brand % 8, car.kind || 'stock'), LOGOS.material()); car.pivot.add(car.logoMesh);
}
const brandIndex = (name) => { const s = String(name || '').toUpperCase(); const i = LIVERY.BRANDS.findIndex((b) => s.indexOf(b) === 0 || s.indexOf(b) >= 0); return i >= 0 ? i : (s.length ? s.charCodeAt(0) % 8 : -1); };
const liveryOk = (meta, need) => !need || (need.startsWith('kit_') ? !!(meta && meta.kit && meta.kit[need.slice(4)]) : !!(meta && meta.ach && meta.ach[need]));          // kit_… : acheté en carrière (13n-argent.js)
