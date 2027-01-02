'use strict';
/* =====================================================================
   4a. LES MARQUES (docs/SPONSORS.md)
   Vingt-quatre marques inventées, chacune avec son activité, ses couleurs, sa lettre et son emblème dessiné. Une seule liste et une
   seule image pour tout le jeu : voitures, combinaisons, murs, panneaux, podium, cartes de contrat.
   - L'image a deux dessins par marque : la plaque (fond plein : murs, panneaux) et l'autocollant (détouré : voitures, tenues).
   - fam : familles de catégories où la marque court (famOf, 13f-career4.js) : o ovale, t terre, r route, k karting, d drift.
   ===================================================================== */
const MARQUES = [
  /* n : nom ; s : activité ; bg, fg, ac : fond, texte, emblème ; f : lettre (0 course, 1 bâton, 2 à empattements, 3 ronde, 4 machine) ; e : emblème */
  { n: 'Zourka', s: 'Boisson énergisante', bg: '#121212', fg: '#c8ff2e', ac: '#c8ff2e', f: 0, e: 'griffe', fam: 'otrkd' },
  { n: 'Voltigou', s: 'Batteries', bg: '#1257d6', fg: '#ffffff', ac: '#ffd21f', f: 0, e: 'eclair', fam: 'otrd' },
  { n: 'Ferroudin', s: 'Outils', bg: '#d3201f', fg: '#ffffff', ac: '#ffffff', f: 1, e: 'cle', fam: 'ot' },
  { n: 'Pneuvix', s: 'Pneus', bg: '#ffcc00', fg: '#141414', ac: '#141414', f: 1, e: 'pneu', fam: 'otrkd' },
  { n: 'Kolibao', s: 'Soda', bg: '#ff5a1f', fg: '#ffffff', ac: '#ffe08a', f: 3, e: 'bulles', fam: 'okd' },
  { n: 'Glissarol', s: 'Lubrifiants', bg: '#0c7a3d', fg: '#ffffff', ac: '#ffd21f', f: 0, e: 'goutte', fam: 'otrd' },
  { n: 'Allobrix', s: 'Téléphonie', bg: '#6a2bd9', fg: '#ffffff', ac: '#5ff0d0', f: 3, e: 'ondes', fam: 'ork' },
  { n: 'Volazur', s: 'Compagnie aérienne', bg: '#0b2a5b', fg: '#ffffff', ac: '#48b9ff', f: 0, e: 'aile', fam: 'or' },
  { n: 'Morvelle', s: 'Banque', bg: '#0f3d3a', fg: '#f3e7c4', ac: '#d9b45a', f: 2, e: 'colonnes', fam: 'or' },
  { n: 'Parapluche', s: 'Assurances', bg: '#ffffff', fg: '#143a8c', ac: '#e8304a', f: 3, e: 'parapluie', fam: 'otrk' },
  { n: 'Nuajix', s: 'Informatique', bg: '#e9f3ff', fg: '#12325c', ac: '#1f8fff', f: 3, e: 'nuage', fam: 'rd' },
  { n: 'Quandorel', s: 'Montres', bg: '#17181c', fg: '#e9c878', ac: '#e9c878', f: 2, e: 'montre', fam: 'r' },
  { n: 'Trakodor', s: 'Tracteurs', bg: '#2e8b2f', fg: '#ffe14a', ac: '#ffe14a', f: 1, e: 'tracteur', fam: 'ot' },
  { n: 'Gravelou', s: 'Carrières et chantiers', bg: '#f2a81d', fg: '#2a1d10', ac: '#2a1d10', f: 1, e: 'montagne', fam: 'ot' },
  { n: 'Kartoufle', s: 'Chips', bg: '#ffd84a', fg: '#c4161c', ac: '#c4161c', f: 3, e: 'chips', fam: 'okt' },
  { n: 'Frigolune', s: 'Glaces', bg: '#bfeaff', fg: '#14427a', ac: '#ff5c9a', f: 3, e: 'cornet', fam: 'k' },
  { n: 'Mouflandre', s: 'Vêtements', bg: '#7a1f2b', fg: '#ffffff', ac: '#f3d9b0', f: 2, e: 'cornes', fam: 'otr' },
  { n: 'Obrixa', s: 'Casques', bg: '#ffffff', fg: '#111111', ac: '#e4002b', f: 1, e: 'casque', fam: 'trkd' },
  { n: 'Manettix', s: 'Jeux vidéo', bg: '#1b1036', fg: '#ff4fd8', ac: '#35e0ff', f: 4, e: 'manette', fam: 'kdr' },
  { n: 'Nettoplouf', s: 'Lavage auto', bg: '#18b6d9', fg: '#ffffff', ac: '#ffffff', f: 0, e: 'vague', fam: 'okd' },
  { n: 'Kafélune', s: 'Café', bg: '#3b2116', fg: '#f6dfb8', ac: '#f6dfb8', f: 2, e: 'tasse', fam: 'ord' },
  { n: 'Demenajou', s: 'Déménagement', bg: '#ff7d00', fg: '#ffffff', ac: '#1b1b1b', f: 1, e: 'carton', fam: 'ot' },
  { n: 'Lunobex', s: 'Lunettes', bg: '#e4002b', fg: '#ffffff', ac: '#ffffff', f: 0, e: 'lunettes', fam: 'rdk' },
  { n: 'Sonobrik', s: 'Matériel audio', bg: '#0d0d12', fg: '#ffffff', ac: '#ff3d3d', f: 4, e: 'son', fam: 'drt' }
];
const Marques = (() => {
  const N = MARQUES.length, COL = 4, ROW = Math.ceil(N / COL), CW = 512, CH = 170, W = CW * COL, H = 2048;          // plaques en haut (ROW rangs), autocollants dessous
  const FONT = ['italic 900 100px "Barlow Condensed","Arial Black",Impact,sans-serif', '900 100px "Barlow Condensed","Arial Black",Impact,sans-serif', 'bold 100px Georgia,"Times New Roman",serif', '900 100px "Trebuchet MS",Barlow,Verdana,sans-serif', '900 100px "Courier New",Barlow,monospace'];
  const FAM = { oval: 'o', dirt: 't', road: 'r', kart: 'k', drift: 'd' };
  let cv = null, tx = null, mats = {}, ready = 0;          // ready : 1 une fois les lettres du jeu chargées

  /* ---------- emblèmes : dessinés dans un carré de 100, centré en 0 ; a : couleur de l'emblème, b : couleur du fond (découpes) ---------- */
  const poly = (g, P) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
  const bar = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r || 0); else g.rect(x, y, w, h); };
  const EMB = {
    griffe(g) { for (const [x, k] of [[-30, 0.8], [0, 1], [30, 0.8]]) { poly(g, [[x + 16, -46 * k], [x + 8, 2], [x - 16, 48 * k], [x - 8, -4]]); g.fill(); } },
    eclair(g) { poly(g, [[12, -50], [-32, 8], [-4, 8], [-14, 50], [34, -12], [4, -12]]); g.fill(); },
    cle(g, a, b) { g.save(); g.rotate(Math.PI / 4); bar(g, -9, -30, 18, 62, 4); g.fill(); disc(g, 0, -34, 22); g.fill(); disc(g, 0, 36, 18); g.fill(); g.fillStyle = b; bar(g, -8, -60, 16, 28, 2); g.fill(); disc(g, 0, 36, 8); g.fill(); g.restore(); },
    pneu(g, a, b) { disc(g, 0, 0, 48); g.fill(); g.fillStyle = b; for (let i = 0; i < 14; i++) { g.save(); g.rotate(i * Math.PI / 7); bar(g, -3, -50, 6, 11); g.fill(); g.restore(); } disc(g, 0, 0, 27); g.fill(); g.fillStyle = a; for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * Math.PI * 0.4); bar(g, -5, -27, 10, 27); g.fill(); g.restore(); } disc(g, 0, 0, 9); g.fill(); },
    bulles(g, a, b) { disc(g, -12, 12, 34); g.fill(); disc(g, 28, -22, 18); g.fill(); disc(g, 0, -42, 9); g.fill(); g.strokeStyle = b; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(-12, 12, 21, Math.PI, Math.PI * 1.5); g.stroke(); },
    goutte(g, a, b) { g.beginPath(); g.moveTo(0, -50); g.bezierCurveTo(10, -22, 36, -2, 36, 18); g.arc(0, 16, 36, 0.05, Math.PI - 0.05); g.bezierCurveTo(-36, -2, -10, -22, 0, -50); g.fill(); g.strokeStyle = b; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(0, 16, 22, 0.5, 1.7); g.stroke(); },
    ondes(g, a) { g.strokeStyle = a; g.lineWidth = 12; g.lineCap = 'round'; disc(g, -30, 30, 13); g.fill(); for (const r of [36, 62]) { g.beginPath(); g.arc(-30, 30, r, -Math.PI / 2, 0); g.stroke(); } },
    aile(g) { poly(g, [[-50, 10], [50, -44], [18, 6], [-14, 10]]); g.fill(); poly(g, [[-34, 24], [12, 18], [-10, 42], [-22, 40]]); g.fill(); },
    colonnes(g) { poly(g, [[-48, -18], [0, -48], [48, -18]]); g.fill(); for (const x of [-36, -7, 22]) { bar(g, x, -10, 14, 40); g.fill(); } bar(g, -48, 35, 96, 11); g.fill(); },
    parapluie(g, a, b) { g.beginPath(); g.arc(0, 0, 48, Math.PI, 0); g.closePath(); g.fill(); g.fillStyle = b; for (const x of [-32, 0, 32]) { g.beginPath(); g.ellipse(x, 1, 15, 9, 0, Math.PI, 0); g.fill(); } g.strokeStyle = a; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -46); g.lineTo(0, 34); g.arc(10, 34, 10, Math.PI, 0, true); g.stroke(); },
    nuage(g) { disc(g, -22, 10, 24); g.fill(); disc(g, 6, -10, 30); g.fill(); disc(g, 30, 12, 20); g.fill(); bar(g, -24, 8, 56, 26, 8); g.fill(); },
    montre(g, a, b) { bar(g, -16, -50, 32, 100, 6); g.fill(); disc(g, 0, 0, 35); g.fill(); g.fillStyle = b; disc(g, 0, 0, 26); g.fill(); g.strokeStyle = a; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -17); g.lineTo(0, 0); g.lineTo(12, 7); g.stroke(); },
    tracteur(g, a, b) { bar(g, -6, -8, 48, 24, 4); g.fill(); poly(g, [[-40, -40], [2, -40], [6, 14], [-40, 14]]); g.fill(); bar(g, 24, -34, 8, 28); g.fill(); g.fillStyle = b; bar(g, -31, -31, 24, 22, 2); g.fill(); disc(g, -22, 20, 31); g.fill(); disc(g, 34, 30, 20); g.fill(); g.fillStyle = a; disc(g, -22, 20, 26); g.fill(); disc(g, 34, 30, 15); g.fill(); g.fillStyle = b; disc(g, -22, 20, 10); g.fill(); disc(g, 34, 30, 5); g.fill(); },
    montagne(g, a, b) { poly(g, [[-50, 40], [-14, -34], [4, -2], [18, -22], [50, 40]]); g.fill(); g.fillStyle = b; poly(g, [[-14, -20], [-24, 4], [-13, -3], [-5, 5]]); g.fill(); },
    chips(g, a, b) { g.save(); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, 48, 34, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = b; g.lineWidth = 6; g.lineCap = 'round'; for (const y of [-14, 0, 14]) { g.beginPath(); g.moveTo(-26, y); g.quadraticCurveTo(-10, y - 12, 4, y); g.quadraticCurveTo(16, y + 10, 28, y - 2); g.stroke(); } g.restore(); },
    cornet(g, a, b) { disc(g, 0, -20, 29); g.fill(); disc(g, -20, -6, 13); g.fill(); disc(g, 20, -6, 13); g.fill(); g.fillStyle = '#c98b45'; poly(g, [[-25, 0], [25, 0], [0, 50]]); g.fill(); g.fillStyle = b; disc(g, -9, -28, 6); g.fill(); },
    cornes(g, a, b) { g.strokeStyle = a; g.lineWidth = 13; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 10, -14); g.bezierCurveTo(s * 34, -50, s * 58, -14, s * 40, 10); g.bezierCurveTo(s * 32, 20, s * 22, 10, s * 28, 0); g.stroke(); } poly(g, [[-18, -14], [18, -14], [11, 34], [0, 46], [-11, 34]]); g.fill(); g.fillStyle = b; disc(g, -7, 2, 3.5); g.fill(); disc(g, 7, 2, 3.5); g.fill(); },
    casque(g, a, b) { g.beginPath(); g.arc(-2, 0, 44, Math.PI * 0.8, Math.PI * 1.98); g.lineTo(44, 18); g.lineTo(30, 36); g.lineTo(-34, 36); g.closePath(); g.fill(); g.fillStyle = b; poly(g, [[0, -14], [46, -14], [46, 8], [8, 8]]); g.fill(); },
    manette(g, a, b) { bar(g, -48, -24, 96, 42, 21); g.fill(); disc(g, -32, 14, 18); g.fill(); disc(g, 32, 14, 18); g.fill(); g.fillStyle = b; bar(g, -34, -7, 22, 7); g.fill(); bar(g, -26.5, -14.5, 7, 22); g.fill(); disc(g, 18, 2, 5.5); g.fill(); disc(g, 31, -8, 5.5); g.fill(); },
    vague(g, a) { g.strokeStyle = a; g.lineWidth = 12; g.lineCap = 'round'; for (const y of [6, 32]) { g.beginPath(); g.moveTo(-44, y); g.quadraticCurveTo(-22, y - 26, 0, y); g.quadraticCurveTo(22, y + 26, 44, y); g.stroke(); } for (const [x, y, r] of [[-20, -32, 9], [10, -40, 6], [26, -22, 10]]) { disc(g, x, y, r); g.fill(); } },
    tasse(g, a) { g.beginPath(); g.moveTo(-38, -8); g.lineTo(26, -8); g.bezierCurveTo(26, 30, 12, 38, -6, 38); g.bezierCurveTo(-24, 38, -38, 30, -38, -8); g.fill(); g.strokeStyle = a; g.lineWidth = 9; g.beginPath(); g.arc(28, 8, 14, -1.4, 1.7); g.stroke(); g.save(); g.beginPath(); g.arc(-6, -31, 17, 0.6, Math.PI + 0.9); g.quadraticCurveTo(-14, -26, 8, -21.4); g.fill(); g.restore(); },
    carton(g, a, b) { poly(g, [[-42, -18], [0, -38], [42, -18], [42, 26], [0, 46], [-42, 26]]); g.fill(); g.strokeStyle = b; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-42, -18); g.lineTo(0, 2); g.lineTo(42, -18); g.moveTo(0, 2); g.lineTo(0, 46); g.moveTo(-21, -28); g.lineTo(21, -8); g.stroke(); },
    lunettes(g, a) { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(6, -16); g.lineTo(48, -20); g.bezierCurveTo(50, 12, 36, 24, 24, 22); g.bezierCurveTo(10, 20, 6, 4, 6, -16); g.fill(); g.restore(); } bar(g, -10, -17, 20, 8); g.fill(); },
    son(g) { [20, 46, 84, 58, 30].forEach((h, i) => { bar(g, -46 + i * 20, -h / 2, 12, h, 6); g.fill(); }); }
  };

  /* ---------- une marque dans un rectangle : emblème à gauche, nom à droite ---------- */
  function word(g, m, s) { g.font = FONT[m.f].replace('100px', s + 'px'); g.textAlign = 'left'; g.textBaseline = 'middle'; return m.f === 3 || m.f === 2 ? m.n : m.n.toUpperCase(); }
  function draw(g, k, x, y, w, h, cut) {
    const m = MARQUES[k], e = h * (cut ? 0.62 : 0.6), gap = h * 0.1, max = w - e - gap - h * (cut ? 0.34 : 0.3); let s = Math.round(h * 0.78);
    let t = word(g, m, s), tw = g.measureText(t).width; while (tw > max && s > 10) { s -= 2; t = word(g, m, s); tw = g.measureText(t).width; }
    const x0 = x + (w - e - gap - tw) / 2, cy = y + h / 2, ty = cy + s * (m.f === 2 || m.f === 3 ? 0.04 : 0.07), tX = x0 + e + gap;
    g.save(); if (Miroir.t < 0) { g.translate(2 * x + w, 0); g.scale(-1, 1); } g.lineJoin = 'round';
    if (cut) {          // autocollant découpé au contour : la couleur du fond dépasse tout autour du dessin
      const o = h * 0.2; g.strokeStyle = g.fillStyle = m.bg; bar(g, x0 - o * 0.45, cy - e * 0.56, e + gap + o * 0.6, e * 1.12, e * 0.25); g.fill(); word(g, m, s); g.lineWidth = o; g.strokeText(t, tX, ty); bar(g, x0 + e * 0.6, cy - s * 0.28, tw + e * 0.4 + gap, s * 0.56, 6); g.fill();
    } else {
      g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = m.bg; g.fillRect(x, y, w, h);
      g.fillStyle = m.ac; g.globalAlpha = 0.9; g.fillRect(x, y + h - h * 0.05, w, h * 0.05); g.globalAlpha = 1;
    }
    g.save(); g.translate(x0 + e / 2, cy - (cut ? 0 : h * 0.02)); g.scale(e / 100, e / 100); g.fillStyle = m.ac; EMB[m.e](g, m.ac, m.bg); g.restore();
    word(g, m, s); g.fillStyle = m.fg; g.fillText(t, tX, ty); g.restore();
  }

  /* ---------- l'image commune ; redessinée une fois quand la police du jeu est chargée ---------- */
  function paint() { const g = cv.getContext('2d'); g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.clearRect(0, 0, W, H); for (let k = 0; k < N; k++) { const x = (k % COL) * CW, y = Math.floor(k / COL) * CH; draw(g, k, x, y, CW, CH, false); draw(g, k, x + 4, y + ROW * CH + 4, CW - 8, CH - 8, true); } }
  function tex() {
    if (tx) return tx; const half = typeof Gfx !== 'undefined' && Gfx.touch && Gfx.touch() ? 0.5 : 1;
    cv = document.createElement('canvas'); cv.width = W * half; cv.height = H * half; tx = AnisoTex.add(srgbTex(new THREE.CanvasTexture(cv)));
    /* une seule peinture, avec la bonne police : avant, l'image était dessinée une première fois pendant la lecture du code, puis refaite. Sans réponse en 3 s : la police du système */
    const secours = setTimeout(() => { if (!ready) { paint(); tx.needsUpdate = true; } }, 3000);
    if (document.fonts && document.fonts.load) Promise.all(['italic 900 40px "Barlow Condensed"', '900 40px "Barlow Condensed"', '700 40px Barlow'].map((f) => document.fonts.load(f))).then(() => { ready = 1; clearTimeout(secours); paint(); tx.needsUpdate = true; cards.clear(); }).catch(() => {});
    return tx;
  }
  /* case de la marque k dans l'image : [u0, v0, u1, v1] ; cut : l'autocollant détouré */
  function uv(k, cut) { k = ((k % N) + N) % N; const u = (k % COL) / COL, v1 = 1 - (Math.floor(k / COL) + (cut ? ROW : 0)) * CH / H; return [u + 0.5 / W, v1 - (CH - 0.5) / H, u + 1 / COL - 0.5 / W, v1 - 0.5 / H]; }
  /* matières partagées : 'car' (autocollants des voitures), 'mur' (panneaux éclairés par la scène), 'net' (panneaux lumineux) */
  function mat(id) {
    if (mats[id]) return mats[id]; const map = tex();
    return (mats[id] = id === 'car' ? decalSkin(map, -2, { alphaTest: 0.3 }) : id === 'net' ? new THREE.MeshBasicMaterial({ map }) : new THREE.MeshLambertMaterial({ map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }
  /* plusieurs panneaux dans un seul maillage ; q(k, a, b, c, d) : coins bas gauche, bas droit, haut droit, haut gauche */
  function sheet(cut) {
    const p = [], t = [], ix = [];
    return { get n() { return p.length / 12; },
      q(k, a, b, c, d) { const n = p.length / 3, r = uv(k, cut); p.push(...a, ...b, ...c, ...d); t.push(r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); },
      mesh(id) { if (!ix.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere(); return new THREE.Mesh(g, mat(id || 'mur')); } };
  }
  /* un panneau prêt à poser, de largeur w (trois fois plus large que haut), tourné vers +z */
  function plane(k, w, id) { const s = sheet(false), h = w / 6; s.q(k, [-w / 2, -h, 0], [w / 2, -h, 0], [w / 2, h, 0], [-w / 2, h, 0]); return s.mesh(id || 'mur'); }

  /* ---------- qui porte quoi ---------- */
  const norm = (x) => String(x || '').toUpperCase().normalize('NFD').replace(/[^A-Z0-9]/g, '');
  const NAMES = MARQUES.map((m) => norm(m.n));
  /* rang d'une marque d'après son nom ; −1 sans nom. Un nom des anciennes sauvegardes tombe toujours sur la même marque nouvelle */
  function of(name) { const s = norm(name); if (!s) return -1; const i = NAMES.indexOf(s); if (i >= 0) return i; let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % N; }
  const clean = (name) => { const k = of(name); return k < 0 ? MARQUES[0].n : MARQUES[k].n; };          // nom d'une marque du jeu, quel que soit le nom reçu
  /* silhouette ou discipline → catégorie de même famille */
  const KIND = { dirt: 'mod', vintage: 'retro', proto: 'endu', freg: 'gp', fr: 'gp', fs: 'gp', f1: 'gp' };
  const pool = (cat) => { const f = FAM[famOf(KIND[cat] || cat)] || 'o', L = []; MARQUES.forEach((m, k) => { if (m.fam.includes(f)) L.push(k); }); return L; };
  const names = (fam) => MARQUES.filter((m) => m.fam.includes(FAM[fam] || 'o')).map((m) => m.n);
  /* les marques d'une écurie : la principale d'abord, puis ses partenaires, toujours les mêmes */
  function team(tm, cat, n) { const L = pool(cat), o = [], t = Math.abs(tm | 0); for (let i = 0; i < L.length && o.length < (n || 6); i++) o.push(L[(t * 5 + i * (1 + (t % 3) * 2) + (i ? (t >> 2) : 0)) % L.length]); return [...new Set(o)].concat(L.filter((k) => !o.includes(k))).slice(0, n || 6); }
  /* les marques d'une voiture. Joueur en carrière : son sponsor signé en premier, puis les partenaires de son écurie s'il en est le patron */
  function car(c, lv) {
    if (c.spoFix) return c.spoFix;          // voiture de présentation : les marques de son modèle
    const G = typeof Game !== 'undefined' ? Game : null, me = G && c === G.player, L = lv || c.livery, cat = KIND[c.kind || 'stock'] || (c.kind || 'stock'), cr = me && G.mode === 'career' && G.career && G.career.started ? G.career : null;
    return signed(cr, L && L.logo >= 0 ? L.logo : c.logoK != null && c.logoK >= 0 ? c.logoK : -1, c.tm != null && c.tm >= 0 ? c.tm : c.idx, cat);
  }
  /* logo choisi (−1 : aucun), sponsor signé, partenaires du patron, puis marques de l'écurie tm */
  function signed(cr, logo, tm, cat) {
    const first = logo >= 0 ? [logo % N] : []; if (cr && cr.contract) first.push(of(cr.contract.brand)); if (cr && cr.boss && cr.boss.part) for (const p of cr.boss.part) first.push(of(p.b));
    return [...new Set(first.concat(team(tm, KIND[cat] || cat)))].slice(0, 6);
  }
  /* ---------- le logo dans les menus : une image ---------- */
  const cards = new Map();
  function url(k) { if (cards.has(k)) return cards.get(k); const c = document.createElement('canvas'); c.width = 384; c.height = 128; Miroir.nu(() => draw(c.getContext('2d'), k, 0, 0, 384, 128, false)); const u = c.toDataURL('image/png'); cards.set(k, u); return u; }
  function html(name) { const k = typeof name === 'number' ? name : of(name); if (k < 0) return ''; tex(); return '<span class="mq"><img src="' + url(k) + '" alt="' + MARQUES[k].n + '" width="150" height="50"><i>' + T(MARQUES[k].s) + '</i></span>'; }
  Miroir.change(() => { if (tx) { paint(); tx.needsUpdate = true; } });
  return { N, tex, uv, mat, sheet, plane, draw, of, clean, names, pool, team, car, signed, html, get ready() { return ready; } };
})();
for (const m of MARQUES) I18N.en[m.n] = m.n;          // un nom de marque ne se traduit pas
