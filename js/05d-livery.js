'use strict';
/* =====================================================================
   5f. ÉDITEUR DE LIVRÉE : motifs, couleurs libres, police et couleur du numéro, jantes, aileron (logos : 05db-logos.js)
   Le motif est « peint » triangle par triangle sur la carrosserie (couleurs de sommets) : aucun fichier image.
   ===================================================================== */
const LIVERY = {
  PATTERNS: [
    { id: 'none', name: 'Uni', need: null }, { id: 'stripe', name: 'Bandes de course', need: null }, { id: 'half', name: 'Bicolore', need: null },
    { id: 'fade', name: 'Dégradé', need: 'first_finish' }, { id: 'flame', name: 'Flammes', need: 'first_win' }, { id: 'bolt', name: 'Éclair', need: 'rain_win' },
    { id: 'chevron', name: 'Chevrons', need: 'podium10' }, { id: 'checker', name: 'Damier', need: 'wins5' }, { id: 'side', name: 'Flancs', need: 'promo1' },
    { id: 'zones3', name: 'Trois zones', need: null }, { id: 'fadeV', name: 'Dégradé vertical', need: null }, { id: 'fadeD', name: 'Dégradé diagonal', need: null },
    { id: 'jour24', name: 'Vingt-quatre heures', need: 'kit_ep_peupliers' }, { id: 'ovale500', name: 'Grand Ovale', need: 'kit_ep_ovale' }, { id: 'annees70', name: 'Années 70', need: 'kit_ep_anciennes' }, { id: 'routier', name: 'Grand routier', need: 'kit_ep_geants' }, { id: 'rafistole', name: 'Rafistolée', need: 'kit_ep_derby' },          // gagnées dans une épreuve sur invitation (13p-epreuves.js)
    { id: 'vague', name: 'Vague', need: 'niv_4' }, { id: 'eclats', name: 'Éclats', need: 'niv_8' }, { id: 'pixel', name: 'Pixels', need: 'niv_13' }, { id: 'rayons', name: 'Soleil levant', need: 'niv_25' }, { id: 'galaxie', name: 'Galaxie', need: 'niv_30' }, { id: 'diamant', name: 'Diamant', need: 'niv_50' },          // niveau de joueur (13t-niveau.js)
    { id: 'camo', name: 'Camouflage', need: null }, { id: 'zebre', name: 'Zébrures', need: null }, { id: 'losange', name: 'Grands losanges', need: null }, { id: 'diago', name: 'Rayures de biais', need: null }, { id: 'splash', name: 'Éclaboussures', need: null }, { id: 'nez', name: 'Nez peint', need: null },
    { id: 'toile', name: 'Toile d\'araignée', need: 'niv_15' }, { id: 'lave', name: 'Coulées de lave', need: 'niv_22' }, { id: 'ecaille', name: 'Écailles', need: 'niv_35' }, { id: 'arcenciel', name: 'Arc-en-ciel', need: 'niv_45' }          // fil 1.5
  ],
  FONTS: [{ name: 'Course', f: 'italic 900 64px "Arial Black",Impact,Arial,sans-serif', need: null }, { name: 'Étroite', f: '900 70px Impact,"Arial Narrow",sans-serif', need: null },
    { name: 'Rétro', f: 'bold 68px Georgia,"Times New Roman",serif', need: 'medal_gold' }, { name: 'Pochoir', f: 'bold 66px "Courier New",monospace', need: 'medals6' },
    { name: 'Arrondie', f: 'bold 68px "Trebuchet MS",Verdana,sans-serif', need: 'sim_win' }, { name: 'Bloc', f: '900 74px "Arial Black",Arial,sans-serif', need: 'lic_a' }],          // R11 : deux polices de plus, gagnées en carrière
  NUMCOL: [0xffffff, 0x111827, 0xffd23f, 0xd62828, 0x1d4ed8, 0x16a34a],
  RIMS: [0x9ea3ad, 0x1b1d22, 0xd4a017, 0xf2f4f7, -1, 0xb87333, 0xd62828, 0x1d5fd0],                 // -1 : couleur d'accent
  WINGS: [{ name: 'Standard', need: null }, { name: 'Bas', need: null }, { name: 'Haut', need: 'medal_gold' }, { name: 'Aucun', need: 'champion' }]
};
/* l'habillage d'une écurie adverse : motif et couleur des jantes, toujours les mêmes pour ses deux voitures. Avant : la même livrée à bandes et les mêmes
   jantes grises pour tout le plateau, dans toutes les catégories */
const TEAM_LOOK = [['stripe', 0], ['side', 1], ['none', 2], ['spine', 3], ['zones3', 1], ['fade', 0], ['belt', 1], ['half', 0], ['stripe', 1], ['spine', 2], ['side', 0], ['belt', 3]];
function teamLook(car) { const t = car.tm >= 0 ? car.tm * 5 + 1 : (car.id | 0) * 7, [pat, rim] = TEAM_LOOK[t % TEAM_LOOK.length]; return { pat, rim: LIVERY.RIMS[rim] }; }
let CUR_LV = null;          // livrée du joueur pendant la construction de sa carrosserie (zone 3, jantes, casque : voir 15q-custom.js)
const helmCol = (acc) => (CUR_LV && CUR_LV.hc1 >= 0 ? rgb(CUR_LV.hc1) : acc);          // casque des cockpits ouverts
/* le casque du joueur : deux couleurs et 11 décors (CUSTOM.HPAT), le même dessin sur toutes les voitures, cockpit ouvert ou fermé.
   Rend la couleur d'un point de la coque (centre x, y, z, taille s) ; hors livrée du joueur, la couleur unie. helmSeg : facettes, plus fines pour les décors de créateur */
const helmSeg = (w, h) => (CUR_LV && CUR_LV.hpat >= 7 && CarLOD.lv >= 2 ? (CarLOD.lv >= 3 ? (CUR_LV.hpat >= 13 ? [88, 56] : [48, 32]) : [32, 22]) : CUR_LV && CUR_LV.hpat > 0 && CarLOD.lv >= 2 ? [Math.max(w, 16), Math.max(h, 12)] : [w, h]);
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
    if (hp === 11) { const a = Math.atan2(lx, (cz - z) / s) * 5 / Math.PI + ly * 14, b = Math.atan2(lx, (cz - z) / s) * 5 / Math.PI - ly * 14, k = Math.floor(a) * 7 + Math.floor(b) * 13, f = Math.abs(Math.sin(k * 12.9898) * 43758.5) % 1; return Math.min(a - Math.floor(a), b - Math.floor(b)) < 0.1 ? [0.97, 0.99, 1] : [0.3 + 0.5 * f, 0.62 + 0.34 * f, 0.86 + 0.14 * f]; }          // cristal de glace : facettes bleutées
    if (hp === 12) { const q = (cz - z) / s, h = clamp((ly + 0.09) / 0.2 + 0.18 * Math.sin(q * 42 + lx * 30) * Math.sin(lx * 51), 0, 1); return h < 0.33 ? mix3([1, 0.86, 0.3], [0.96, 0.4, 0.08], h * 3) : h < 0.66 ? mix3([0.96, 0.4, 0.08], [0.4, 0.06, 0.05], h * 3 - 1) : mix3([0.4, 0.06, 0.05], [0.05, 0.04, 0.05], h * 3 - 2); }          // braises : du jaune au menton au noir du sommet
    if (hp === 13) { const a = Math.atan2(lx, (cz - z) / s), h = 0.012 + 0.05 * Math.abs(Math.sin(a * 9)) + 0.03 * Math.abs(Math.sin(a * 23 + 1)), k = Math.floor(a * 14) * 7 + Math.floor(ly * 55) * 13; return ly < h - 0.05 ? [0.36, 0.23, 0.12] : ly < h + 0.05 ? (Math.abs(Math.sin(k * 12.9898) * 43758.5) % 1 > 0.93 ? [1, 0.95, 0.75] : [0.3, 0.68, 0.2]) : c1; }          // gazon : la terre au menton, l'herbe et ses pâquerettes, puis ta couleur
    if (hp === 14) { const a = Math.atan2(lx, (cz - z) / s), h = 0.018 + 0.075 * Math.abs(((a * 1.6 + 9) % 1) - 0.5) * 2 * (0.6 + 0.4 * Math.abs(Math.sin(a * 2.3))); return ly > h + 0.02 ? mix3(c1, [0.75, 0.88, 1], clamp((0.16 - ly) / 0.14, 0, 1) * 0.55) : ly > h - 0.022 ? [0.97, 0.98, 1] : [0.2, 0.24, 0.32]; }          // sommets : une chaîne de montagnes, la neige sur les crêtes, ta couleur en ciel
    if (hp === 15) { const a = Math.atan2(lx, (cz - z) / s) * 4 / Math.PI + 8, k = Math.floor(a), u = a - k - 0.5, v = (ly - 0.03) * 8.5; return Math.abs(u) * 1.25 + Math.abs(v) < 0.42 ? (k & 1 ? [0.82, 0.1, 0.14] : [0.06, 0.06, 0.08]) : ly > 0.118 ? c1 : ly < -0.06 ? c1 : [0.96, 0.96, 0.94]; }          // quatre as : des carreaux rouges et noirs sur une bande blanche
    if (hp === 16) { const a = Math.atan2(lx, (cz - z) / s), r = -0.03 + 0.055 * smooth01((Math.abs(a) - 0.7) / 1.1), NE = [0.24, 1, 0.75]; return Math.abs(ly - r) < 0.0085 || Math.abs(ly - 0.1) < 0.0065 ? NE : ly > r ? (ly > 0.1 ? c1 : (Math.floor(a * 6 + 20) & 1 ? [0.16, 0.18, 0.21] : [0.22, 0.25, 0.29])) : Math.abs(((a * 7 + ly * 60 + 60) % 2) - 1) < 0.5 && ly < -0.055 ? [0.95, 0.72, 0.1] : [0.07, 0.08, 0.1]; }          // deux étages : le noir et jaune du bas, un néon vert qui monte vers l'arrière, les piliers du haut
    if (hp === 17) { const a = Math.atan2(lx, (cz - z) / s) * 3 + ly * 20; return Math.abs(((a + 40) % 2) - 1) < 0.45 ? c2 : c1; }          // torsade : des bandes qui montent en vrille
    if (hp === 18) { const a = Math.atan2(lx, (cz - z) / s), h = 0.03 + 0.03 * Math.sin(a * 3 + 1); return ly > h ? c1 : ly > h - 0.018 ? [0.97, 0.99, 1] : mix3(c2, c1, 0.15 + 0.3 * Math.abs(Math.sin(a * 6 + ly * 40))); }          // grande vague et son écume
    if (hp === 19) { const a = Math.floor(Math.atan2(lx, (cz - z) / s) * 5 + 20), b = Math.floor(ly * 28 + 10); return Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5) % 1 < clamp(0.75 - ly * 5, 0.06, 1) ? c2 : c1; }          // pixels : serrés au menton, épars au sommet
    if (hp === 20) { const q = (cz - z) / s, n = 0.5 + 0.5 * Math.sin(lx * 22 + q * 17 + 1.6 * Math.sin(ly * 30)), st = Math.abs(Math.sin(lx * 913.7 + q * 471.3 + ly * 631.1) * 43758.5) % 1; return st > 0.96 ? [1, 1, 1] : n < 0.5 ? mix3([0.04, 0.03, 0.14], [0.3, 0.1, 0.5], n * 2) : mix3([0.3, 0.1, 0.5], c1, (n - 0.5) * 1.6); }          // galaxie, à ta couleur
    return c1;
  };
}
const suitCol = (def) => (CUR_LV ? rgb(CUR_LV.suit >= 0 ? CUR_LV.suit : CUR_LV._body) : def);          // combinaison
/* motifs dont les bords sont recoupés finement (GeoBuilder.fineTri) : seulement ceux du garage, jamais ceux des adversaires */
const FINE_PAT = new Set(['camo', 'zebre', 'losange', 'diago', 'splash', 'nez', 'toile', 'lave', 'ecaille', 'vague', 'flame', 'bolt', 'rayons']);
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/* fonction de couleur de la caisse selon le motif ; (cx,cy,cz) centre du triangle, (nx,ny,nz) normale */
function bodyColorFn(pat, body, acc, dark, yLo, yMid) {
  yLo = yLo == null ? 0.4 : yLo; yMid = yMid == null ? 0.61 : yMid;
  const base = (cx, cy, cz, nx, ny, nz) => (ny < -0.5 ? dark : Math.abs(nx) > 0.5 && cy < yLo ? dark : nz > 0.5 && cy < yLo + 0.1 ? dark : null);
  const fn = (cx, cy, cz, nx, ny, nz) => {
    const b = base(cx, cy, cz, nx, ny, nz); if (b) return b;
    const top = ny > 0.5, side = Math.abs(nx) > 0.5, z3 = CUR_LV && CUR_LV.z3 >= 0 ? rgb(CUR_LV.z3) : mix3(body, dark, 0.55);
    switch (pat) {
      case 'zones3': return top ? body : cy > yMid ? acc : z3;          // toit et capot · bande haute · bas de caisse
      case 'fadeV': { const t = smooth01((yMid + 0.45 - cy) / 0.6); return t < 0.5 ? mix3(body, acc, t * 2) : mix3(acc, z3, t * 2 - 1); }
      case 'fadeD': return mix3(body, acc, smooth01((cz * 0.55 - cy * 1.1 + 1.6) / 3.0));
      case 'jour24': { const t = clamp((1.9 - cz) / 3.8, 0, 1), n = [0.05, 0.07, 0.2], d = [0.98, 0.62, 0.22]; if (side && cy > yMid - 0.07 && cy < yMid - 0.01) return acc; return t < 0.35 ? mix3(body, d, t / 0.35) : t < 0.6 ? mix3(d, n, (t - 0.35) / 0.25) : (Math.sin(cx * 91.7 + cz * 47.3) * 43758.5 % 1 > 0.93 ? [0.95, 0.96, 1] : n); }          // le jour devant, le couchant au milieu, la nuit et ses étoiles derrière
      case 'ovale500': { const W = [0.97, 0.97, 0.95]; if (cz > 1.3) return W; if (cz < -1.5) return acc; if (top) return Math.abs(cx) < 0.2 ? acc : Math.abs(cx) < 0.42 ? W : body; return side && cy < yMid ? (cy > yMid - 0.1 ? W : acc) : body; }          // nez blanc, double bande bordée de blanc, arrière à ta seconde couleur
      case 'annees70': { const u = side ? (cy - yLo) * 3.4 - cz * 0.22 + 0.35 : top ? 2.2 - Math.abs(cx) * 4.2 : -1, C = [[0.42, 0.18, 0.09], [0.86, 0.34, 0.08], [0.98, 0.72, 0.18]], k = Math.floor(u / 0.42); return u > 0 && k < 3 ? C[k] : side && cy < yMid - 0.1 && u <= 0 ? mix3(body, [0.42, 0.18, 0.09], 0.15) : body; }          // brun, orange, jaune : trois bandes qui remontent vers l'arrière
      case 'routier': { const ch = 0.55 + 0.4 * Math.abs(Math.sin(cy * 23)); if (side && cy < yMid - 0.06) return [ch * 0.94, ch * 0.97, ch]; if (side && cy < yMid + 0.02) return acc; if (top && Math.abs(cx) > 0.5 && Math.abs(cx) < 0.62) return acc; return cz < -1.2 ? mix3(body, dark, 0.45) : body; }          // bas chromé, filet à ta seconde couleur, arrière assombri
      case 'rafistole': { const i = side ? Math.floor((cz + 3) / 0.95) : top ? 20 + Math.floor((cz + 3) / 1.3) * 2 + (cx > 0 ? 1 : 0) : 40 + (cz > 0 ? 1 : 0), h = Math.abs(Math.sin(i * 12.9898 + 3.1) * 43758.5) % 1; return h < 0.34 ? body : h < 0.56 ? acc : h < 0.74 ? [0.62, 0.65, 0.68] : h < 0.88 ? [0.52, 0.27, 0.14] : z3; }          // des panneaux de récupération : ta couleur, l'autre, de l'apprêt gris et de la rouille
      case 'vague': { const h = yMid - 0.1 + 0.11 * Math.sin(cz * 2.6) + 0.04 * Math.sin(cz * 5.3 + 1), W = mix3(acc, [1, 1, 1], 0.55); if (side) return cy < h - 0.05 ? acc : cy < h + 0.05 ? W : body; return top && Math.abs(cx - 0.18 * Math.sin(cz * 2.6)) < 0.14 ? acc : body; }          // une vague sur les flancs, son écume, et une bande qui ondule sur le dessus
      case 'eclats': { const u = cz * 1.5 + (side ? cy * 2.6 : cx * 1.9), v = cz * 1.5 - (side ? cy * 2.6 : cx * 1.9), h = Math.abs(Math.sin(Math.floor(u) * 12.9898 + Math.floor(v) * 78.233) * 43758.5) % 1, t = clamp((1.4 - cz) / 3.2, 0, 1); return h < t * 0.85 ? (h < t * 0.3 ? z3 : acc) : body; }          // des éclats de verre, de plus en plus serrés vers l'arrière
      case 'pixel': { const h = Math.abs(Math.sin(Math.floor(cz * 5) * 12.9898 + Math.floor((side ? cy : cx) * 7) * 78.233) * 43758.5) % 1, t = clamp((1.7 - cz) / 3.4, 0, 1); return h < t ? acc : body; }          // des carrés qui envahissent la voiture depuis l'arrière
      case 'rayons': { const a = side ? Math.atan2(cy - yLo + 0.05, cz + 1.9) * 9 : Math.atan2(cx, cz + 2.4) * 15; return Math.floor(a + 60) & 1 ? acc : body; }          // des rayons qui partent de l'arrière
      case 'galaxie': { const n = 0.5 + 0.5 * Math.sin(cz * 1.9 + cx * 2.3 + 1.4 * Math.sin(cy * 5 + cz)), st = Math.abs(Math.sin(cx * 91.7 + cz * 47.3 + cy * 63.1) * 43758.5) % 1; return st > 0.95 ? [1, 1, 1] : n < 0.5 ? mix3([0.05, 0.03, 0.16], mix3(body, [0.25, 0.08, 0.45], 0.5), n * 2) : mix3(mix3(body, [0.25, 0.08, 0.45], 0.5), acc, (n - 0.5) * 1.5); }          // nuit violette, nuages à tes couleurs, étoiles
      case 'diamant': { const u = cz * 1.3 + (side ? cy * 2.2 : cx * 1.6) + 20, v = cz * 1.3 - (side ? cy * 2.2 : cx * 1.6) + 20, fu = u % 1, fv = v % 1; return mix3(fu < 0.5 ? (fv < 0.5 ? body : mix3(body, [1, 1, 1], 0.45)) : fv < 0.5 ? acc : mix3(acc, [1, 1, 1], 0.45), [1, 1, 1], fu < 0.08 || fv < 0.08 ? 0.6 : 0); }          // des facettes taillées, à tes deux couleurs
      case 'camo': { const v = side ? cy * 1.5 : cx, a = Math.sin(cz * 2.3 + 1.3 * Math.sin(v * 3.1 + 0.7)) + Math.sin(v * 4.3 - cz * 1.7 + 1.1 * Math.sin(cz * 2.9)); return a > 0.75 ? acc : a < -0.7 ? z3 : body; }          // trois teintes en grandes taches
      case 'zebre': { const v = side ? cy * 1.3 : Math.abs(cx); return Math.sin(cz * 8.5 + 1.5 * Math.sin(v * 5.5 + cz * 0.8) + v * 2) > 0.28 ? acc : body; }
      case 'losange': { const v = side ? cy * 1.6 : cx, u = cz * 1.25 + v * 1.9 + 30, w = cz * 1.25 - v * 1.9 + 30; return (Math.floor(u) + Math.floor(w)) & 1 ? body : (Math.floor(u) & 1) ? acc : mix3(body, acc, 0.45); }
      case 'diago': { const u = (cz * 1.05 + (side ? cy * 1.5 : Math.abs(cx) * 0.8) + 30) % 1.5; return u < 0.5 ? acc : u < 0.62 || u > 1.38 ? z3 : body; }
      case 'splash': { const v = side ? cy * 1.6 + 9 : cx, U = cz * 1.6 + 40, V = v * 1.6 + 40; let c = body, dm = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = Math.floor(U) + i, b = Math.floor(V) + j, h = Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5) % 1, k = Math.abs(Math.sin(a * 39.3 + b * 11.1) * 24634.6) % 1, px = U - a - 0.5 - (h - 0.5) * 0.7, py = V - b - 0.5 - (k - 0.5) * 0.7, d = Math.hypot(px, py) / (0.22 + 0.4 * h * (0.8 + 0.3 * Math.sin(5 * Math.atan2(py, px) + h * 6))); if (d < 1 && d < dm) { dm = d; c = k < 0.5 ? acc : z3; } } return c; }          // des gouttes de deux peintures
      case 'nez': return cz > 1.45 ? acc : cz > 1.3 ? [0.97, 0.97, 0.95] : cz > 1.18 ? acc : body;          // le nez peint et son filet, comme autrefois
      case 'toile': { const px = side ? cz - 1.9 : cz - 2.1, py = side ? (cy - yMid) * 1.6 : cx, r = Math.hypot(px, py), a = Math.atan2(py, px) * (side ? 9 : 5) / Math.PI + 40, fa = Math.abs(a - Math.round(a)), rr = r * 2.1 + 0.35 * Math.cos((a - Math.round(a)) * TAU), q = Math.abs(rr - Math.round(rr)); return fa * r < 0.07 || q < 0.1 ? acc : body; }          // elle part du nez
      case 'lave': { const v = side ? cy * 1.5 : cx, a = Math.abs(Math.sin(cz * 2.2 + 1.8 * Math.sin(v * 2.9)) + 0.6 * Math.sin(v * 5.1 - cz * 3.3)), K = mix3(dark, body, 0.25); return a < 0.13 ? [1, 0.86, 0.3] : a < 0.34 ? [1, 0.42, 0.07] : a < 0.5 ? [0.55, 0.1, 0.04] : K; }          // la roche sombre se fend
      case 'ecaille': { const v = side ? cy * 3.6 : cx * 3, j = Math.floor(v), u = cz * 1.9 + (j & 1) * 0.5 + 40, d = Math.hypot(u - Math.floor(u) - 0.5, (v - j) * 0.75); return d > 0.56 ? z3 : d > 0.4 ? acc : body; }          // des écailles en rangées décalées
      case 'arcenciel': { const h = (((1.9 - cz) / 4.2 + (side ? cy * 0.12 : 0)) * 6 + 12) % 6, k = (n) => { const t = (n + h) % 6; return 0.12 + 0.85 * clamp(Math.abs(t - 3) - 1, 0, 1); }; return [k(0), k(4), k(2)]; }
      case 'none': return body;
      case 'half': return cz > 0.1 ? body : acc;
      case 'fade': return mix3(body, acc, smooth01((-cz + 1.6) / 3.6));
      case 'flame': if (cz > -0.3 && (side ? cy < yLo + 0.12 + 0.2 * Math.abs(Math.sin(cz * 4.5)) : top && cz > 1.0 && Math.abs(cx) < 0.25 + 0.3 * Math.abs(Math.sin(cz * 6)))) return acc; return body;
      case 'bolt': if (side && Math.abs(cy - (yMid - 0.05 + 0.1 * Math.abs(((cz * 1.4) % 2) - 1))) < 0.06) return acc; if (top && Math.abs(cx) < 0.12) return acc; return body;
      case 'chevron': if (top && ((cz + Math.abs(cx) * 1.3 + 10) % 1.1) < 0.42) return acc; return body;
      case 'checker': if (top && ((Math.floor(cx * 3) + Math.floor(cz * 3)) & 1) && cz > 0.9) return acc; if (side && ((Math.floor(cz * 3) + Math.floor(cy * 6)) & 1) && cz < -1.2) return acc; return body;
      case 'side': return side ? acc : body;
      case 'spine': return top && Math.abs(cx) < 0.33 ? acc : body;          // bande centrale seule
      case 'belt': return side && cy > yMid ? acc : body;          // haut des flancs seul
      default: if (top) return Math.abs(cx) < 0.33 ? acc : body; if (side) return cy < yMid ? acc : body; return body;      // bandes de course (motif d'origine)
    }
  };
  if (FINE_PAT.has(pat) && CarLOD.lv > 1) fn.fine = CarLOD.lv > 3 ? 2 : 1;
  return fn;
}
/* atlas des numéros dans une police et une couleur données (un par voiture personnalisée) */
const _digitCache = {};
function digitAtlas(font, col) {
  const key = font + '|' + col; if (_digitCache[key]) return _digitCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), cell = 102.4;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = LIVERY.FONTS[font] ? LIVERY.FONTS[font].f : LIVERY.FONTS[0].f; g.lineJoin = 'round'; g.lineWidth = 9;
  const dark = (col >> 16 & 255) + (col >> 8 & 255) + (col & 255) < 300; g.strokeStyle = dark ? '#f4f4f4' : '#0a0d14'; g.fillStyle = hex6(col);
  for (let n = 0; n < 100; n++) { const x = (n % 10) * cell + cell / 2, y = Math.floor(n / 10) * cell + cell / 2 + 3; g.strokeText(String(n), x, y); g.fillText(String(n), x, y); }
  const t = Miroir.suivi(c, AnisoTex.add(srgbTex(new THREE.CanvasTexture(c))), 10);
  return (_digitCache[key] = decalSkin(t, -4));          // devant les autocollants, comme decalMat (audit 8, lot F)
}
const liveryOk = (meta, need) => !need || (need.startsWith('niv_') ? Progres.level(meta) >= +need.slice(4) : need.startsWith('kit_') ? !!(meta && meta.kit && meta.kit[need.slice(4)]) : !!(meta && meta.ach && meta.ach[need]));          // kit_… : acheté en carrière (13n-argent.js) ; kit_ep_… : gagné dans une épreuve sur invitation (13p-epreuves.js)
/* comment obtenir un élément verrouillé, en quelques mots (déjà traduit) */
function needText(id) {
  if (id.startsWith('kit_ep_')) { const ev = EPREUVE[id.slice(7)]; return T('à gagner dans l\'épreuve « {n} »', { n: ev ? T(ev.name) : '' }); }
  if (id.startsWith('niv_')) return T('niveau de joueur {n}', { n: id.slice(4) });
  if (id.startsWith('kit_')) return T('à acheter en carrière (Mon argent)'); const a = ACH.find((q) => q.id === id); return a ? T(a.name) : id;
}
