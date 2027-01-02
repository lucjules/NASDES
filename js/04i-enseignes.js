'use strict';
/* =====================================================================
   4i. ENSEIGNES, ÉCRANS ET ROUES DES STANDS (finitions, lot 6 ; docs/PUBLIC-ET-STANDS.md)
   Avant : des enseignes vides, des écrans bleus unis, des pneus sans jante. Maintenant :
   - le nom de l'écurie (ou du pilote sans écurie) et le numéro de la voiture sur chaque stand, repeints à chaque départ ;
   - des écrans qui montrent la course : classement en direct, plan du circuit et voitures, courbes, gommes, météo, secteurs ;
   - une vraie face de roue (jante, écrous, bande de gomme) sur les pneus rangés.
   Trois images dessinées au lancement et trois maillages en tout, quel que soit le nombre de stands.
   Un rectangle est posé par une matrice : largeur selon x, hauteur selon y ; face = −1 : vu depuis la piste, +1 : vu depuis le fond.
   ===================================================================== */
const Enseignes = (() => {
  const CW = 512, CH = 64, NC = 4, W = CW * NC, H = 1024, NB = 128, NUM0 = 512;          // bandeaux 512 × 64 en haut, numéros 128 × 128 en bas
  const SW = 1024, SH = 640, CEL = 256, ROW = 160, WH0 = 320;          // écrans 256 × 160 (8 cases), puis trois faces de roue
  const V = new THREE.Vector3(), FONT = '"Barlow Condensed","Arial Narrow",Impact,Arial,sans-serif';
  let sig = null, scr = null, cSig = null, cScr = null, tSig = null, tScr = null, lv = -1, live = 0, map = null, center = null;
  const mk = () => ({ p: [], uv: [], ix: [] });
  function reset(LV) { sig = mk(); scr = mk(); sig.wheel = mk(); lv = LV; live = 0; map = null; center = null; }
  function quad(b, M, w, h, face, u0, v0, u1, v1) {
    const n = b.p.length / 3; for (const [a, c, u, v] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { V.set(a * face * w / 2, c * h / 2, 0).applyMatrix4(M); b.p.push(V.x, V.y, V.z); b.uv.push(u, v); }
    b.ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  /* nom de l'écurie de la boîte k, sur w mètres (huit fois plus long que haut) ; numéro de sa voiture, carré de côté w */
  function name(k, M, w, face) { if (sig && lv >= 0 && k < 32) { const x = (k % NC) * CW / W, y = 1 - Math.floor(k / NC) * CH / H; quad(sig, M, w, w * CH / CW, face, x, y - CH / H, x + CW / W, y); } }
  function num(k, M, w, face) { if (sig && lv >= 0 && k < 64) { const x = (k % 16) * NB / W, y = 1 - (NUM0 + Math.floor(k / 16) * NB) / H; quad(sig, M, w, w, face, x, y - NB / H, x + NB / W, y); } }
  /* écran n° i (0 classement, 1 plan, 2 courbes, 3 gommes, 4 météo, 5 secteurs, 6 vitesse, 7 moteur) */
  function screen(i, M, w, h, face) { if (scr && lv >= 1) { const x = (i % 4) / 4, y = 1 - Math.floor(i / 4) * ROW / SH; quad(scr, M, w, h, face, x, y - ROW / SH, x + 0.25, y); } }
  /* face de roue de rayon r ; axe z de la matrice ; c : gomme (0 tendre, 1 moyenne, 2 dure) */
  function wheel(c, M, r, face) {
    const b = sig && sig.wheel; if (!b || lv < 1) return; const n = b.p.length / 3, N = lv >= 2 ? 16 : 10, u = (c + 0.5) / 4, v = 1 - (WH0 + 128) / SH;
    V.set(0, 0, 0).applyMatrix4(M); b.p.push(V.x, V.y, V.z); b.uv.push(u, v);
    for (let i = 0; i < N; i++) { const a = i / N * TAU; V.set(Math.cos(a) * r * face, Math.sin(a) * r, 0).applyMatrix4(M); b.p.push(V.x, V.y, V.z); b.uv.push(u + Math.cos(a) * 0.123, v + Math.sin(a) * 126 / SH); b.ix.push(n, n + 1 + i, n + 1 + (i + 1) % N); }
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /* un texte écrit dans sa case, retourné quand l'image l'est (02c-miroir.js) */
  const ecrit = (g, t, x, y) => { if (Miroir.t > 0) { g.fillText(t, x, y); return; } g.save(); g.translate(x, y); g.scale(-1, 1); if (g.textAlign === 'left') g.textAlign = 'right'; g.fillText(t, 0, 0); g.restore(); };
  const tex = (c) => { const t = AnisoTex.add(srgbTex(new THREE.CanvasTexture(c))); return t; };
  function mesh(b, mat) {
    if (!b.ix.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setIndex(b.ix); g.computeVertexNormals(); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
  function build(parent) {
    if (!sig) return;
    if (!cSig) { cSig = canvas(W, H); tSig = tex(cSig); cScr = canvas(SW, SH); tScr = tex(cScr); wheels(cScr.getContext('2d')); }
    const s = mesh(sig, new THREE.MeshBasicMaterial({ map: tSig })), e = mesh(scr, new THREE.MeshBasicMaterial({ map: tScr })), w = mesh(sig.wheel, new THREE.MeshLambertMaterial({ map: tScr }));
    for (const m of [s, e, w]) if (m) parent.add(m);
    center = s ? s.geometry.boundingSphere.center.clone() : null; if (e) { screens(null); }
    sig = scr = null;          // les listes ne servent qu'à la construction
  }

  /* ---------- les enseignes ---------- */
  function fit(g, txt, x, y, w, size) { let s = size; do { g.font = '800 ' + s + 'px ' + FONT; s -= 3; } while (g.measureText(txt).width > w && s > 14); ecrit(g, txt, x, y); }
  /* nom affiché : l'écurie, sinon le pilote ; sans écurie, le joueur court pour « OVALIA » ; zone commune : une marque */
  function label(c, k) {
    if (!c) return MARQUES[k % MARQUES.length].n; const t = Meta.team(c.tm); if (t) return T(t.name);
    return typeof Game !== 'undefined' && c === Game.player ? 'OVALIA' : c.name;
  }
  function paint(by) {
    if (!cSig) return; const g = cSig.getContext('2d'), PT = CFG.pit; g.textBaseline = 'middle';
    for (let k = 0; k < Math.min(PT.count || 0, 64); k++) {
      const c = by[k], body = c ? c.color : [0x2a7fd4, 0xf2f4f7][k & 1], acc = c ? c.accent : 0x1c2433;
      if (k < 32) { const x = (k % NC) * CW, y = Math.floor(k / NC) * CH; g.fillStyle = hex6(acc); g.fillRect(x, y, CW, CH); const n = c ? String(c.num) : ''; let x0 = x + 16;
        if (n) { g.fillStyle = hex6(body); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 96, y); g.lineTo(x + 78, y + CH); g.lineTo(x, y + CH); g.fill(); g.fillStyle = hex6(acc); g.textAlign = 'center'; fit(g, n, x + 42, y + CH / 2 + 3, 66, 56); x0 = x + 104; }
        g.fillStyle = hex6(body); g.textAlign = 'center'; fit(g, label(c, k).toUpperCase(), (x0 + x + CW - 12) / 2, y + CH / 2 + 3, x + CW - 14 - x0, 52); }
      const x = (k % 16) * NB, y = NUM0 + Math.floor(k / 16) * NB; g.fillStyle = hex6(body); g.fillRect(x, y, NB, NB); g.fillStyle = hex6(acc); g.fillRect(x + 7, y + 7, NB - 14, NB - 14); g.fillStyle = hex6(body); g.textAlign = 'center'; fit(g, c ? String(c.num) : String(k + 1), x + NB / 2, y + NB / 2 + 6, 100, 104);
    }
    tSig.needsUpdate = true;
  }

  /* ---------- faces de roue ---------- */
  function wheels(g) {
    ['#ff4a4a', '#ffd23f', '#f2f4f7'].forEach((col, c) => {
      const x = c * CEL + 128, y = WH0 + 128, disc = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
      disc(128, '#17181b'); g.strokeStyle = '#26282d'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 116, 0, TAU); g.stroke();
      g.strokeStyle = col; g.lineWidth = 7; for (const a of [0.35, 0.35 + Math.PI]) { g.beginPath(); g.arc(x, y, 101, a, a + 2.45); g.stroke(); }
      disc(84, '#8f959e'); disc(77, '#1f2126');
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#b9bfc8'; g.beginPath(); g.moveTo(14, -9); g.lineTo(80, -5); g.lineTo(80, 5); g.lineTo(14, 9); g.fill(); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(16, 2, 64, 4); g.restore(); }
      disc(24, '#cfd4db'); disc(17, '#3a3e46'); disc(9, '#d9b13a');
    });
  }

  /* ---------- les écrans ---------- */
  function plan() {
    const P = [], f = {}; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < 120; i++) { Track.frame(i / 120 * Track.total, f); P.push([f.x, f.z]); x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z); }
    const k = Math.min(216 / (x1 - x0), 112 / (z1 - z0)), at = (x, z) => [128 + (x - (x0 + x1) / 2) * k, 86 + (z - (z0 + z1) / 2) * k]; return { P: P.map((q) => at(q[0], q[1])), at };
  }
  function screens(G) {
    const g = cScr.getContext('2d'), cars = G && G.order && G.order.length ? G.order.filter((c) => !c.absent) : [], seed = live; g.textBaseline = 'middle';
    const cell = (i, bg) => { const x = (i % 4) * CEL, y = Math.floor(i / 4) * ROW; g.save(); g.beginPath(); g.rect(x, y, CEL, ROW); g.clip(); g.translate(x, y); g.fillStyle = bg; g.fillRect(0, 0, CEL, ROW); g.fillStyle = '#e5353f'; g.fillRect(0, 0, CEL, 14); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(6, 5, 54 + i * 7, 4); };
    /* 0 : classement en direct */
    cell(0, '#0c1322'); g.textAlign = 'left'; for (let i = 0; i < 9; i++) { const c = cars[i], y = 26 + i * 15.4; g.fillStyle = i & 1 ? '#16203a' : '#111a2f'; g.fillRect(4, y - 7, 248, 14); g.fillStyle = c ? hex6(c.color) : '#4db5ff'; g.fillRect(26, y - 6, 5, 12); g.font = '700 14px ' + FONT; g.fillStyle = '#fff'; g.fillText(String(i + 1), 8, y + 1); g.fillText(c ? '#' + c.num + '  ' + c.tag : '---', 38, y + 1); g.fillStyle = i ? '#ffd23f' : '#3fd46a'; g.fillRect(150, y - 2, 88 - i * 6 - hash2(i, seed) * 14, 4); } g.restore();
    /* 1 : plan du circuit et voitures */
    cell(1, '#0a1a16'); if (!map) map = plan(); g.lineJoin = 'round'; for (const [w, c] of [[9, '#2f4b43'], [4, '#e9eef5']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); map.P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.stroke(); }
    for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i], p = map.at(c.x, c.z); g.fillStyle = '#000'; g.beginPath(); g.arc(p[0], p[1], 6, 0, TAU); g.fill(); g.fillStyle = hex6(c.color); g.beginPath(); g.arc(p[0], p[1], 4.6, 0, TAU); g.fill(); } g.restore();
    /* 2, 6 : courbes de télémétrie */
    for (const [i, cs] of [[2, ['#ffd23f', '#4db5ff', '#3fd46a']], [6, ['#ff7a1a', '#e9eef5']]]) { cell(i, '#0b0f1c'); g.strokeStyle = '#1e2740'; g.lineWidth = 1; for (let y = 30; y < 160; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
      cs.forEach((c, q) => { g.strokeStyle = c; g.lineWidth = 2.4; g.beginPath(); const h = 126 / cs.length; for (let x = 0; x <= 256; x += 4) { const u = x * 0.045 + seed * 0.35 + q * 2, y = 24 + q * h + h * (0.5 - 0.32 * Math.sin(u) - 0.16 * Math.sin(u * 2.7 + q)); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }); g.restore(); }
    /* 3 : température des quatre pneus */
    cell(3, '#101623'); for (let i = 0; i < 4; i++) { const x = i & 1 ? 158 : 58, y = i > 1 ? 94 : 26, t = hash2(i, 5 + (seed >> 2)); for (let b = 0; b < 3; b++) { g.fillStyle = ['#3fd46a', '#9bd43f', '#ffd23f', '#ff9a3f'][Math.min(3, Math.floor((t * 0.8 + b * 0.12) * 4))]; g.fillRect(x + b * 14, y, 12, 54); } } g.strokeStyle = '#8fa0bd'; g.lineWidth = 3; g.strokeRect(110, 40, 36, 96); g.restore();
    /* 4 : radar météo */
    cell(4, '#081a2c'); g.strokeStyle = '#1f4a6b'; g.lineWidth = 2; for (const r of [20, 42, 64]) { g.beginPath(); g.arc(128, 88, r, 0, TAU); g.stroke(); } for (let i = 0; i < 7; i++) { g.fillStyle = ['rgba(63,212,106,.6)', 'rgba(255,210,63,.6)', 'rgba(77,181,255,.55)'][i % 3]; g.beginPath(); g.ellipse(60 + hash2(i, 3) * 140 + (seed % 20), 50 + hash2(i, 9) * 80, 12 + hash2(i, 4) * 16, 8 + hash2(i, 6) * 9, i, 0, TAU); g.fill(); } g.fillStyle = '#fff'; g.fillRect(125, 85, 6, 6); g.restore();
    /* 5 : secteurs, 7 : jauges du moteur */
    cell(5, '#0c1322'); for (let i = 0; i < 8; i++) for (let s = 0; s < 3; s++) { const h = hash2(i * 3 + s, seed >> 1); g.fillStyle = h > 0.88 ? '#c05cff' : h > 0.55 ? '#3fd46a' : '#ffd23f'; g.fillRect(44 + s * 70, 24 + i * 16.5, 62, 10); g.fillStyle = '#e9eef5'; if (!s) g.fillRect(12, 25 + i * 16.5, 22, 8); } g.restore();
    cell(7, '#0f1420'); for (let i = 0; i < 6; i++) { const h = 40 + 60 * hash2(i, 2) + 14 * Math.sin(seed * 0.7 + i); g.fillStyle = '#1d2740'; g.fillRect(20 + i * 38, 28, 24, 118); g.fillStyle = h > 92 ? '#ff7a1a' : '#4db5ff'; g.fillRect(20 + i * 38, 146 - h, 24, h); } g.restore();
    tScr.needsUpdate = true;
  }
  /* les écrans suivent la course quand la caméra est près des stands (toutes les 2 s ; toutes les demi-secondes en Hyper Max) */
  let acc = 0;
  function update(G, dt, max) {
    if (!center || !cScr || lv < 2 || (acc += dt) < (max ? 0.5 : 2)) return; acc = 0;
    const c = G.camera.position; if ((c.x - center.x) ** 2 + (c.z - center.z) ** 2 > 200 * 200) return; live++; screens(G);
  }
  return { reset, name, num, screen, wheel, build, paint, update, get canvas() { return [cSig, cScr]; } };
})();
