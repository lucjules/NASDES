'use strict';
/* =====================================================================
   6m. LE MATÉRIEL DES ARRIVÉES : caisses, buvette, barrières, coupes, bouteilles… (docs/ARRIVEES.md)
   Un décor d'arrivée se pose sur la vraie piste, dans la vraie scène : même ciel, même heure, mêmes ombres. Repère local : l'origine est au
   sol, au milieu de la piste ; +z va vers la caméra, x en travers ; le circuit est derrière (z négatif). Mètres.
   Fete.kit() rend un atelier : K.box(…), K.cyl(…), K.sign(…)… ajoutent des formes ; K.done() les réunit, une par matière.
   Les 25 arrivées sont décrites dans 15zfb-arrivees.js et jouées par 15zfa-podium.js.
   ===================================================================== */
const Fete = (() => {
  const TX = {}, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(), V2 = (x, y) => new THREE.Vector2(x, y);
  const hx = (n) => (typeof n === 'string' ? n : '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6)), FT = '"Barlow Condensed","Arial Narrow",Impact,Arial,sans-serif';
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; Miroir.nu(() => f(c.getContext('2d'), w, h)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return Miroir.suivi(c, t); };
  const speck = (g, w, h, n, col, r) => { const R = mulberry32(n * 7 + w); for (let i = 0; i < n; i++) { g.fillStyle = col[(R() * col.length) | 0]; g.fillRect(R() * w, R() * h, r * (0.5 + R()), r * (0.5 + R())); } };
  /* ---------- les dessins répétés, une fois pour toutes ---------- */
  const DRAW = {
    bois(g, w, h) { const R = mulberry32(12); for (let k = 0; k < 4; k++) { const y = k * h / 4; g.fillStyle = ['#b98d58', '#a97c48', '#c09660', '#b08450'][k]; g.fillRect(0, y, w, h / 4); for (let i = 0; i < 34; i++) { g.strokeStyle = 'rgba(80,48,18,' + (0.06 + R() * 0.16) + ')'; g.lineWidth = 0.6 + R() * 1.6; const yy = y + R() * h / 4; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + R() * 8 - 4, w * 0.6, yy + R() * 8 - 4, w, yy); g.stroke(); } g.fillStyle = 'rgba(40,22,6,.7)'; g.fillRect(0, y, w, 3); for (const x of [14, w - 14]) { g.fillStyle = '#5a5148'; g.beginPath(); g.arc(x, y + h / 8, 3, 0, 7); g.fill(); } } },
    vieux(g, w, h) { DRAW.bois(g, w, h); g.fillStyle = 'rgba(92,84,74,.55)'; g.fillRect(0, 0, w, h); },
    damier(g, w, h) { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) & 1 ? '#15181f' : '#eceef2'; g.fillRect(i * w / 8, j * h / 8, w / 8, h / 8); } },
    vichy(g, w, h) { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(200,36,44,.55)'; for (let i = 0; i < 8; i += 2) { g.fillRect(i * w / 8, 0, w / 8, h); g.fillRect(0, i * h / 8, w, h / 8); } },
    tole(g, w, h) { g.fillStyle = '#8c929b'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.save(); g.translate((x + 0.5) * w / 8, (y + 0.5) * h / 8); g.rotate((x + y) & 1 ? 0.8 : -0.8); g.fillStyle = '#aab0b8'; g.fillRect(-w / 24, -h / 70, w / 12, h / 35); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-w / 24, h / 70, w / 12, h / 90); g.restore(); } },
    herbe(g, w, h) { g.fillStyle = '#4d7f35'; g.fillRect(0, 0, w, h); speck(g, w, h, 4000, ['#5c9440', '#3f6d2a', '#6aa44c', '#476f31'], 3); },
    boue(g, w, h) { g.fillStyle = '#6b5138'; g.fillRect(0, 0, w, h); speck(g, w, h, 3000, ['#7c6044', '#59422c', '#86694c', '#4d3925'], 5); },
    tapis(g, w, h) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, ['#f1f1f1', '#e6e6e6', '#ffffff'], 2); },
    rouille(g, w, h) { g.fillStyle = '#7d6552'; g.fillRect(0, 0, w, h); speck(g, w, h, 1600, ['#8f5530', '#6d4227', '#93877b', '#5c5148', '#a5663a'], 14); },
    foin(g, w, h) { g.fillStyle = '#c9a650'; g.fillRect(0, 0, w, h); const R = mulberry32(21); for (let i = 0; i < 2600; i++) { g.strokeStyle = ['#e3c877', '#a9832f', '#d8b75e', '#8f6d28', '#f0dc96'][(R() * 5) | 0]; g.lineWidth = 1 + R() * 2; const x = R() * w, y = R() * h, a = (R() - 0.5) * 0.9, l = 12 + R() * 34; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } },
    beton(g, w, h) { g.fillStyle = '#a7a9a8'; g.fillRect(0, 0, w, h); speck(g, w, h, 3000, ['#b2b4b3', '#9a9c9b', '#8f9190', '#bcbebd'], 4); },
    terre(g, w, h) { g.fillStyle = '#8a6240'; g.fillRect(0, 0, w, h); speck(g, w, h, 3400, ['#9a7049', '#75512f', '#a57b54', '#6a4828'], 5); g.strokeStyle = 'rgba(60,38,20,.55)'; const R = mulberry32(6); for (let i = 0; i < 60; i++) { let x = R() * w, y = R() * h; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 60; y += (R() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); } },
    pierre(g, w, h) { g.fillStyle = '#8b877f'; g.fillRect(0, 0, w, h); speck(g, w, h, 2600, ['#9a968d', '#77736b', '#a8a49a', '#6c675f'], 7); }
  };
  const tex = (k, u, v) => { const q = k + (u || 1) + '|' + (v || 1); if (!TX[q]) { const t = TX[q] = canvas(512, 512, DRAW[k]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(u || 1, v || 1); } return TX[q]; };
  /* toile à rayures (auvents) */
  const stripes = (a, b, n) => { const q = 'r' + a + b + n; if (!TX[q]) { const t = TX[q] = canvas(512, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = hx(i & 1 ? a : b); g.fillRect(i * w / n, 0, w / n + 1, h); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; } return TX[q]; };
  /* reflets : ceux de la peinture des voitures, donc le ciel du moment */
  const envNow = () => { const m = Game.player && Game.player.bodyMesh && Game.player.bodyMesh.material; return (m && m.envMap) || null; };

  function kit(fin) {
    const g = new THREE.Group(), mats = new Map(), bag = new Map(), own = [];
    const K = { g, fin };
    /* matière : couleur (ou dessin), rugosité, métal ; o : réglages en plus */
    K.mat = (c, r, m, o) => {
      if (m > 0.45 && Look.level < 4) m = 0.45;          // sans les reflets du vrai décor (Hyper Max), un métal pur reste noir
      const id = [c, r, m, o ? JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v)) : ''].join('|'); if (mats.has(id)) return mats.get(id); const q = Object.assign({}, o); if (typeof c === 'string' && DRAW[c]) q.map = tex(c, q.u, q.v); else if (c && c.isTexture) q.map = c; else q.color = c; delete q.u; delete q.v;
      const k = fin ? new THREE.MeshStandardMaterial(Object.assign({ roughness: r == null ? 0.8 : r, metalness: m || 0, envMap: envNow(), envMapIntensity: m ? 1.05 : 0.35 }, q)) : new THREE.MeshLambertMaterial(q); mats.set(id, k); return k;
    };
    const as = (m) => (m && m.isMaterial ? m : K.mat(m == null ? 0x888888 : m));
    /* ajoute une forme : place, angles, échelle ; group : une forme qui bouge à part (sinon tout est réuni par matière) */
    K.add = (geo, m, x, y, z, ry, rx, rz, sc, group) => {
      m = as(m); E.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(E); if (Array.isArray(sc)) S.set(sc[0], sc[1], sc[2]); else S.setScalar(sc || 1); M4.compose(P.set(x || 0, y || 0, z || 0), Q, S);
      if (group) { const k = new THREE.Mesh(geo, m); k.applyMatrix4(M4); k.castShadow = k.receiveShadow = true; group.add(k); own.push(geo); return k; }
      const q = geo.index ? geo.toNonIndexed() : geo.clone(); q.applyMatrix4(K.base ? K.base.clone().multiply(M4) : M4); geo.dispose(); if (!bag.has(m)) bag.set(m, []); bag.get(m).push(q); return null;
    };
    /* tout ce que fait f est posé dans un repère déplacé et tourné : un meuble se dessine une fois, se place n'importe où */
    K.at = (x, y, z, ry, f, rx) => { const old = K.base; E.set(rx || 0, ry || 0, 0); const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E), new THREE.Vector3(1, 1, 1)); K.base = old ? old.clone().multiply(m) : m; f(); K.base = old; };
    K.box = (w, h, d, x, y, z, m, ry, rx, rz, gr) => K.add(new THREE.BoxGeometry(w, h, d), m, x, y, z, ry, rx, rz, 1, gr);
    K.cyl = (a, b, h, x, y, z, m, rx, rz, n, gr) => K.add(new THREE.CylinderGeometry(a, b, h, n || (fin ? 24 : 12)), m, x, y, z, 0, rx, rz, 1, gr);
    K.ball = (r, x, y, z, m, sc, gr) => K.add(new THREE.SphereGeometry(r, fin ? 20 : 10, fin ? 14 : 7), m, x, y, z, 0, 0, 0, sc, gr);
    K.tor = (r, t, x, y, z, m, rx, ry, arc, gr) => K.add(new THREE.TorusGeometry(r, t, fin ? 12 : 6, fin ? 36 : 16, arc || TAU), m, x, y, z, ry, rx, 0, 1, gr);
    K.lathe = (pts, m, x, y, z, sc, gr) => K.add(new THREE.LatheGeometry(pts.map(([a, b]) => V2(a, b)), fin ? 36 : 14), m, x, y, z, 0, 0, 0, sc, gr);
    K.plane = (w, h, m, x, y, z, ry, rx, gr) => K.add(new THREE.PlaneGeometry(w, h), m, x, y, z, ry, rx, 0, 1, gr);
    K.bar = (a, b, r, m, gr) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(), c = new THREE.CylinderGeometry(r, r, l, fin ? 10 : 5), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()); c.applyQuaternion(q); A.addScaledVector(D, 0.5); return K.add(c, m, A.x, A.y, A.z, 0, 0, 0, 1, gr); };
    /* tissu qui pend entre deux points (fanions compris) */
    K.fanions = (a, b, n, sag, cols, h) => { const s = (h || 0.2), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), at = (u) => { const p = A.clone().lerp(B, u); p.y -= sag * 4 * u * (1 - u); return p; }; let q = at(0); for (let i = 0; i < n; i++) { const p = at((i + 1) / n), c = new THREE.BufferGeometry(), m = at((i + 0.5) / n); K.bar(q.toArray(), p.toArray(), 0.006, 0xe8e8e8); c.setAttribute('position', new THREE.Float32BufferAttribute([q.x, q.y, q.z, m.x, m.y - s, m.z + 0.03, p.x, p.y, p.z], 3)); c.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0.5, 1, 1, 0], 2)); c.computeVertexNormals(); K.add(c, K.mat(cols[i % cols.length], 0.9, 0, { side: THREE.DoubleSide })); q = p; } };
    /* texte peint : fond, couleur, taille ; le dessin est libre avec draw */
    K.sign = (w, h, x, y, z, ry, o, gr) => {
      const px = Math.min(1024, Math.round(w * 340 + 96)), py = Math.max(32, Math.round(px * h / w)), t = canvas(px, py, (c) => {
        if (o.bg != null) { c.fillStyle = hx(o.bg); c.fillRect(0, 0, px, py); } if (o.bord != null) { c.strokeStyle = hx(o.bord); c.lineWidth = py * 0.06; c.strokeRect(py * 0.05, py * 0.05, px - py * 0.1, py - py * 0.1); } if (o.draw) o.draw(c, px, py);
        const L = [].concat(o.txt == null ? [] : o.txt); L.forEach((s, i) => { let f = py * (o.k || 0.62) / L.length; c.font = (o.font || 'italic 900 ') + f + 'px ' + (o.ff || FT); const mw = px * 0.9, tw = c.measureText(s).width; if (tw > mw) { f *= mw / tw; c.font = (o.font || 'italic 900 ') + f + 'px ' + (o.ff || FT); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = hx([].concat(o.fg == null ? 0xffffff : o.fg)[i] || [].concat(o.fg == null ? 0xffffff : o.fg)[0]); c.fillText(s, px / 2, py * (i + 0.53) / L.length); });
      }); own.push(t);
      const m = fin ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, transparent: o.bg == null, alphaTest: o.bg == null ? 0.2 : 0, side: o.deux ? THREE.DoubleSide : THREE.FrontSide }) : new THREE.MeshLambertMaterial({ map: t, transparent: o.bg == null, side: o.deux ? THREE.DoubleSide : THREE.FrontSide }); if (o.lum) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = t; m.emissiveIntensity = o.lum; } mats.set(t.uuid, m); return K.plane(w, h, m, x, y, z, ry, 0, gr);
    };
    /* plaque d'une marque inventée du jeu */
    K.pub = (k, w, x, y, z, ry, cut) => K.sign(w, w / 3, x, y, z, ry, { bg: cut ? null : 0xffffff, draw: (c, a, b) => Marques.draw(c, ((k % Marques.N) + Marques.N) % Marques.N, 0, 0, a, b, !!cut) });
    K.done = () => {
      for (const [m, L] of bag) {
        let n = 0; for (const q of L) n += q.attributes.position.count; const o = new THREE.BufferGeometry(); for (const [a, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const A = new Float32Array(n * k); let i = 0; for (const q of L) { if (!q.attributes.normal) q.computeVertexNormals(); if (q.attributes[a]) A.set(q.attributes[a].array, i); i += q.attributes.position.count * k; } o.setAttribute(a, new THREE.BufferAttribute(A, k)); }
        for (const q of L) q.dispose(); const e = new THREE.Mesh(o, m); e.castShadow = !m.transparent && !m.userData.net; e.receiveShadow = true; g.add(e); own.push(o);
      } bag.clear(); return g;
    };
    K.group = (x, y, z) => { const q = new THREE.Group(); q.position.set(x || 0, y || 0, z || 0); g.add(q); return q; };
    K.dispose = () => { if (g.parent) g.parent.remove(g); for (const o of own) o.dispose(); for (const m of mats.values()) m.dispose(); };
    /* matière faite ailleurs (écran…) : rangée et rendue avec le reste */
    K.garde = (m, t) => { mats.set(m.uuid, m); if (t) own.push(t); return m; };
    return Object.assign(K, MEUBLES(K), ...LIEUX.map((f) => f(K)));
  }
  const LIEUX = [], CHOSES = {}, COUPES = {};          // complétés par 06n-fete-lieux.js et par les fiches

  /* ---------- le mobilier ---------- */
  const MEUBLES = (K) => ({
    /* caisse en planches, avec un numéro peint devant */
    caisse(w, h, d, x, y, z, n, col) {
      const m = K.mat('bois', 0.85); K.box(w - 0.04, h - 0.02, d - 0.04, x, y + h / 2, z, m); const t = 0.035, c = K.mat('vieux', 0.9);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(0.07, h, 0.07, x + sx * (w / 2 - 0.035), y + h / 2, z + sz * (d / 2 - 0.035), c); for (const yy of [0.035, h - 0.035]) { K.box(w, 0.07, t, x, y + yy, z + d / 2, c); K.box(w, 0.07, t, x, y + yy, z - d / 2, c); }
      K.box(w + 0.03, 0.035, d + 0.03, x, y + h - 0.0175, z, m); if (n) K.sign(h * 0.62, h * 0.62, x, y + h * 0.5, z + d / 2 + 0.024, 0, { txt: String(n), fg: col || 0xf4f1e6, k: 1.02, font: '900 ' });
    },
    pneus(x, y, z, n, r) { const k = K.mat(0x17181b, 0.95), R = r || 0.3; for (let i = 0; i < n; i++) K.tor(R * 0.72, R * 0.3, x + Math.sin(i * 7 + x) * 0.02, y + R * 0.3 + i * R * 0.56, z + Math.cos(i * 5) * 0.02, k, Math.PI / 2); },
    cone(x, z, s) { const o = K.mat(0xff5a14, 0.7); s = s || 1; K.box(0.34 * s, 0.03 * s, 0.34 * s, x, 0.015 * s, z, o); K.cyl(0.03 * s, 0.13 * s, 0.5 * s, x, 0.27 * s, z, o); K.cyl(0.066 * s, 0.085 * s, 0.1 * s, x, 0.3 * s, z, 0xf2f2f2); },
    /* barrière de foule en tube */
    barriere(x, z, ry, w) { K.at(x, 0, z, ry, () => { const m = K.mat(0xb4bac2, 0.4, 0.7), L = w || 2.2; for (const y of [0.18, 1.05]) K.bar([-L / 2, y, 0], [L / 2, y, 0], 0.02, m); for (const s of [-1, 1]) { K.bar([s * L / 2, 0.02, 0], [s * L / 2, 1.05, 0], 0.02, m); K.bar([s * L * 0.36, 0.015, -0.3], [s * L * 0.36, 0.015, 0.3], 0.018, m); K.bar([s * L * 0.36, 0.015, 0], [s * L * 0.36, 0.18, 0], 0.016, m); } const n = Math.round(L / 0.13); for (let i = 1; i < n; i++) K.bar([-L / 2 + i * L / n, 0.18, 0], [-L / 2 + i * L / n, 1.05, 0], 0.008, m); }); },
    /* barnum : quatre pieds, une toile à deux pentes, un lambrequin */
    barnum(x, z, ry, w, d, h, a, b, txt) {
      K.at(x, 0, z, ry, () => {
        const al = K.mat(0xd3d7dc, 0.4, 0.7), t = K.mat(a, 0.85, 0, { side: THREE.DoubleSide }), rs = K.mat(stripes(a, b, Math.round(w * 2.5) | 1), 0.85, 0, { side: THREE.DoubleSide });
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.bar([sx * w / 2, 0, sz * d / 2], [sx * w / 2, h, sz * d / 2], 0.025, al);
        const top = h + Math.min(w, d) * 0.28, p = [], uv = [], C = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]]; for (let i = 0; i < 4; i++) { const A = C[i], B = C[(i + 1) % 4]; p.push(A[0], h, A[1], B[0], h, B[1], 0, top, 0); uv.push(0, 0, 1, 0, 0.5, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); K.add(g, t);
        for (const [ww, xx, zz, r] of [[w, 0, d / 2, 0], [w, 0, -d / 2, Math.PI], [d, w / 2, 0, Math.PI / 2], [d, -w / 2, 0, -Math.PI / 2]]) K.plane(ww, 0.26, rs, xx, h - 0.12, zz, r); if (txt) K.sign(w * 0.9, 0.24, 0, h - 0.12, d / 2 + 0.012, 0, { bg: a, fg: 0xffffff, txt, k: 0.8 });
      });
    },
    /* comptoir de buvette, garni */
    buvette(x, z, ry, txt, menu) {
      this.barnum(x, z, ry, 2.9, 2.1, 2.25, 0xc8242c, 0xf4f1ea, txt);
      K.at(x, 0, z, ry, () => {
        const b = K.mat('bois', 0.85), R = mulberry32(5); K.box(2.6, 0.95, 0.5, 0, 0.475, 0.72, b); K.box(2.75, 0.05, 0.68, 0, 0.975, 0.74, K.mat('vieux', 0.8)); K.plane(2.62, 0.5, K.mat('vichy', 0.9, 0, { u: 5, v: 1 }), 0, 0.72, 0.985);
        for (let i = 0; i < 9; i++) K.cyl(0.036, 0.028, 0.1, -1.15 + i * 0.11 + R() * 0.03, 1.05, 0.62 + R() * 0.22, [0xf5f5f2, 0xd8322c, 0xf0c22a][i % 3]); for (let i = 0; i < 6; i++) { const X = 0.1 + i * 0.09; K.cyl(0.033, 0.033, 0.19, X, 1.095, 0.68, [0xff7a1a, 0x7cc53a, 0xd42a55][i % 3], 0, 0, 12); K.cyl(0.012, 0.03, 0.06, X, 1.22, 0.68, 0xe8e8e8, 0, 0, 10); }
        K.cyl(0.15, 0.15, 0.36, 0.86, 1.18, 0.66, K.mat(0xd5d8dc, 0.25, 0.9)); K.cyl(0.05, 0.15, 0.05, 0.86, 1.385, 0.66, K.mat(0xd5d8dc, 0.25, 0.9)); K.box(0.42, 0.12, 0.3, 1.14, 1.06, 0.75, 0xe9d7a8); for (let i = 0; i < 5; i++) K.cyl(0.085, 0.085, 0.014, 1.14, 1.13 + i * 0.013, 0.75, 0xd9a650);
        K.sign(0.8, 1.05, -1.95, 0.72, 0.95, 0.25, { bg: 0x23312b, bord: 0x9a6a3a, fg: [0xffe08a, 0xf2f2ee, 0xf2f2ee, 0xf2f2ee], txt: menu, font: '700 ', k: 0.62 }); K.bar([-2.3, 0, 0.92], [-2.2, 1.27, 0.86], 0.02, 0x7a5230); K.bar([-1.62, 0, 1.1], [-1.7, 1.27, 1.02], 0.02, 0x7a5230);
      });
    },
    /* table nappée */
    table(x, z, ry, w, nappe) { K.at(x, 0, z, ry, () => { const m = K.mat(nappe || 'vichy', 0.9, 0, typeof nappe === 'number' ? null : { u: 3, v: 2 }); K.box(w, 0.03, 0.75, 0, 0.75, 0, m); for (const s of [-1, 1]) { K.box(w, 0.32, 0.01, 0, 0.6, s * 0.375, m); K.box(0.01, 0.32, 0.75, s * w / 2, 0.6, 0, m); K.bar([s * w * 0.42, 0, -0.28], [s * w * 0.42, 0.74, -0.28], 0.018, 0x777d86); K.bar([s * w * 0.42, 0, 0.28], [s * w * 0.42, 0.74, 0.28], 0.018, 0x777d86); } }); },
    /* panier garni : osier, saucisson, confitures, pommes, pain */
    panier(x, y, z, s) {
      K.at(x, y, z, 0.2, () => { const o = K.mat(0xb07a3c, 0.9), k = s || 1; for (let i = 0; i < 5; i++) K.tor(0.17 * k + i * 0.012, 0.018 * k, 0, 0.02 + i * 0.03 * k, 0, o, Math.PI / 2); K.cyl(0.2 * k, 0.17 * k, 0.02, 0, 0.012, 0, o); K.tor(0.2 * k, 0.012 * k, 0, 0.14 * k, 0, o, 0, 0, Math.PI);
        for (let i = 0; i < 4; i++) K.ball(0.045 * k, Math.cos(i * 2.1) * 0.1 * k, 0.17 * k, Math.sin(i * 2.1) * 0.1 * k, i & 1 ? 0xc3271f : 0x8fb53a); K.cyl(0.028 * k, 0.028 * k, 0.24 * k, -0.02, 0.23 * k, -0.03, 0x7a2d22, 0.3, 0.5); K.cyl(0.035 * k, 0.035 * k, 0.1 * k, 0.09 * k, 0.2 * k, 0.03, 0x9c1f3a); K.cyl(0.038 * k, 0.038 * k, 0.02 * k, 0.09 * k, 0.26 * k, 0.03, 0xf0e2c0); K.cyl(0.035 * k, 0.03 * k, 0.4 * k, 0.02, 0.27 * k, -0.08 * k, 0xc98c42, 0.25, -0.7);});
    },
    /* chariot de karting et caisse à outils */
    outils(x, z, ry) { K.at(x, 0, z, ry, () => { const r = K.mat(0xc22026, 0.45, 0.3), a = K.mat(0xc9ced6, 0.35, 0.8); K.box(0.75, 0.62, 0.45, 0, 0.45, 0, r); for (let i = 0; i < 4; i++) { K.box(0.68, 0.012, 0.01, 0, 0.23 + i * 0.145, 0.228, 0x5a1013); K.box(0.4, 0.02, 0.02, 0, 0.3 + i * 0.145, 0.238, a); } K.box(0.8, 0.03, 0.5, 0, 0.775, 0, 0x22252b); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.cyl(0.06, 0.06, 0.04, sx * 0.3, 0.06, sz * 0.17, 0x17181b, 0, Math.PI / 2); }); },
    projecteur(x, z, h, ry) { const m = K.mat(0x2a2e36, 0.6, 0.4); for (const a of [0, 2.1, 4.2]) K.bar([x + Math.cos(a) * 0.5, 0, z + Math.sin(a) * 0.5], [x, 1.1, z], 0.02, m); K.bar([x, 0.9, z], [x, h, z], 0.028, m); K.box(0.9, 0.05, 0.05, x, h, z, m, ry); for (const s of [-1, 1]) K.at(x, h + 0.15, z, ry, () => { K.box(0.36, 0.26, 0.12, s * 0.28, 0, 0, m); K.plane(0.32, 0.22, K.mat(0xfff6df, 0.5, 0, { emissive: 0xfff0cc, emissiveIntensity: 2.2 }), s * 0.28, 0, 0.074); }); },
    /* tour de haut-parleurs */
    sono(x, z, ry, n) { K.at(x, 0, z, ry, () => { for (let i = 0; i < n; i++) { K.box(0.72, 0.62, 0.55, 0, 0.32 + i * 0.64, 0, K.mat(0x16181c, 0.8)); K.cyl(0.24, 0.24, 0.02, 0, 0.32 + i * 0.64, 0.28, 0x2c3037, Math.PI / 2); K.ball(0.09, 0, 0.32 + i * 0.64, 0.27, 0x0a0b0d, [1, 1, 0.5]); } }); }
  });

  /* ---------- les récompenses : chacune posée sur son pied (y = 0) ; userData.h : hauteur de prise, userData.l : demi-écart des mains ---------- */
  const OR = 0xe9b43a, ARGENT = 0xcfd5dd, BRONZE = 0xc07f45, METAL = [OR, ARGENT, BRONZE];
  function prize(kind, rank, fin, o) {
    const K = kit(fin), g = K.g, c = METAL[rank] || BRONZE, m = K.mat(c, 0.22, 1), s = 1 - rank * 0.12; o = o || {}; let h = 0.12, l = 0.12; const base = (r, y, col) => { K.cyl(r, r * 1.08, y, 0, y / 2, 0, col || K.mat(0x1d1a18, 0.35, 0.1)); K.sign(r * 1.3, y * 0.55, 0, y * 0.5, r * 1.06, 0, { bg: OR, fg: 0x2a1d08, txt: String(rank + 1), font: '900 ', k: 0.9 }); };
    const anses = (y, x, r) => { for (const e of [-1, 1]) K.add(new THREE.TorusGeometry(r, r * 0.17, 8, 20, Math.PI * 1.15), m, e * x, y, 0, 0, 0, e > 0 ? -Math.PI * 0.57 : Math.PI * 0.43); };
    const P = {
      /* petite coupe de club */
      petite() { base(0.055, 0.05, K.mat(0xf2f0ea, 0.4)); K.lathe([[0, 0.05], [0.035, 0.05], [0.012, 0.075], [0.011, 0.12], [0.028, 0.135], [0.062, 0.18], [0.075, 0.25], [0.07, 0.25], [0.055, 0.185], [0, 0.15]], m); anses(0.205, 0.07, 0.032); h = 0.16; l = 0.075; },
      coupe() { base(0.085, 0.09); K.lathe([[0, 0.09], [0.06, 0.09], [0.022, 0.13], [0.018, 0.21], [0.045, 0.235], [0.1, 0.31], [0.125, 0.43], [0.117, 0.43], [0.09, 0.315], [0, 0.26]], m); anses(0.35, 0.115, 0.05); h = 0.27; l = 0.115; },
      grande() { base(0.11, 0.12); const v = (o.seed || 0) % 4, T = [[[0, 0.12], [0.08, 0.12], [0.025, 0.18], [0.024, 0.32], [0.06, 0.36], [0.15, 0.47], [0.185, 0.64], [0.175, 0.64], [0.135, 0.48], [0, 0.4]], [[0, 0.12], [0.07, 0.12], [0.04, 0.16], [0.11, 0.3], [0.125, 0.42], [0.07, 0.56], [0.12, 0.68], [0.11, 0.68], [0.055, 0.56], [0, 0.5]], [[0, 0.12], [0.09, 0.12], [0.03, 0.2], [0.03, 0.4], [0.2, 0.5], [0.23, 0.56], [0.215, 0.565], [0.03, 0.46], [0, 0.46]], [[0, 0.12], [0.06, 0.12], [0.07, 0.3], [0.1, 0.5], [0.16, 0.68], [0.15, 0.68], [0.09, 0.5], [0, 0.42]]][v]; K.lathe(T, m); if (v === 0) anses(0.52, 0.17, 0.07); if (v !== 2) for (let i = 0; i < 3; i++) K.tor([0.13, 0.115, 0, 0.1][v] + 0.004, 0.005, 0, 0.44 + i * 0.03, 0, K.mat(o.col || 0xb01c24, 0.3, 0.6), Math.PI / 2); h = [0.33, 0.3, 0.32, 0.32][v]; l = [0.13, 0.12, 0.06, 0.08][v]; },
      verre() { base(0.1, 0.07); const q = K.mat(0xbfe9ff, 0.05, 0.1, { transparent: true, opacity: 0.62, emissive: o.col || 0x35c8ff, emissiveIntensity: 0.55 }); for (const [a, e] of [[0, 1], [2.1, 0.84], [4.2, 0.7]]) K.box(0.05, 0.42 * e, 0.12, Math.sin(a) * 0.05, 0.07 + 0.21 * e, Math.cos(a) * 0.05, q, a, 0.12); h = 0.2; l = 0.1; },
      vase() { base(0.16, 0.14); K.lathe([[0, 0.14], [0.13, 0.14], [0.07, 0.2], [0.06, 0.25], [0.15, 0.4], [0.2, 0.6], [0.17, 0.78], [0.11, 0.86], [0.17, 0.95], [0.155, 0.95], [0.09, 0.86], [0, 0.8]], K.mat(rank ? c : 0xdfe4ea, 0.16, 1)); for (const y of [0.42, 0.6, 0.76]) K.tor([0, 0.157, 0.203, 0.178][Math.round((y - 0.42) / 0.17) + 1] || 0.18, 0.008, 0, y, 0, m, Math.PI / 2); h = 0.42; l = 0.18; },
      volant() { base(0.1, 0.08, K.mat('bois', 0.6)); K.bar([0, 0.08, 0], [0, 0.24, 0], 0.02, m); K.tor(0.26, 0.026, 0, 0.5, 0, m); K.cyl(0.055, 0.055, 0.04, 0, 0.5, 0, m, Math.PI / 2); for (const a of [0.2, Math.PI - 0.2, -Math.PI / 2]) K.bar([0, 0.5, 0], [Math.cos(a) * 0.26, 0.5 + Math.sin(a) * 0.26, 0], 0.016, m); h = 0.5; l = 0.27; },
      geant() { const b = K.mat(0x1d1a18, 0.35, 0.1), H = o.haut || 1; K.box(0.36, 0.14, 0.26, 0, 0.07, 0, b); K.sign(0.3, 0.09, 0, 0.07, 0.131, 0, { bg: OR, fg: 0x2a1d08, txt: [T('VAINQUEUR'), T('DEUXIÈME'), T('TROISIÈME')][rank], font: '900 ' }); for (const e of [-1, 1]) { K.cyl(0.025, 0.025, 0.42 * H, e * 0.12, 0.14 + 0.21 * H, 0, K.mat(o.col || 0xb01c24, 0.25, 0.7)); K.cyl(0.04, 0.04, 0.02, e * 0.12, 0.15, 0, m); K.cyl(0.04, 0.04, 0.02, e * 0.12, 0.13 + 0.42 * H, 0, m); } K.box(0.34, 0.05, 0.2, 0, 0.165 + 0.42 * H, 0, b); const y = 0.19 + 0.42 * H; K.lathe([[0, y], [0.06, y], [0.02, y + 0.05], [0.02, y + 0.1], [0.09, y + 0.18], [0.13, y + 0.36], [0.12, y + 0.36], [0.08, y + 0.19], [0, y + 0.14]], m); anses(y + 0.27, 0.12, 0.055); h = y + 0.02; l = 0.15; },
      ceinture() { K.at(0, 0.16, 0, 0, () => { const cu = K.mat(0x1b1512, 0.6); K.box(0.8, 0.11, 0.012, 0, 0, 0, cu); K.cyl(0.125, 0.125, 0.02, 0, 0, 0.012, m, Math.PI / 2); K.sign(0.17, 0.17, 0, 0, 0.0235, 0, { bg: 0x8a1419, fg: 0xffe08a, bord: OR, txt: ['N°', String(rank + 1)], font: '900 ', k: 0.8 }); for (const e of [-1, 1]) { K.cyl(0.065, 0.065, 0.016, e * 0.23, 0, 0.01, m, Math.PI / 2); K.ball(0.022, e * 0.23, 0, 0.018, 0xb01c24); } }); h = 0.16; l = 0.33; },
      epoque() { base(0.09, 0.08, K.mat('bois', 0.5)); const lt = K.mat(rank ? c : 0xcaa25a, 0.4, 0.9); K.lathe([[0, 0.08], [0.06, 0.08], [0.02, 0.12], [0.018, 0.16], [0.09, 0.24], [0.1, 0.36], [0.07, 0.42], [0.085, 0.47], [0.08, 0.47], [0.06, 0.42], [0, 0.3]], lt); for (const e of [-1, 1]) K.add(new THREE.TorusGeometry(0.075, 0.009, 8, 20, Math.PI), lt, e * 0.095, 0.33, 0, 0, 0, e > 0 ? -Math.PI / 2 : Math.PI / 2); h = 0.22; l = 0.11; },
      plaque() { K.at(0, 0.17, 0, 0, () => { K.box(0.3, 0.34, 0.03, 0, 0, 0, K.mat('bois', 0.45)); K.box(0.22, 0.13, 0.006, 0, 0.06, 0.017, m); K.sign(0.2, 0.11, 0, 0.06, 0.021, 0, { bg: c, fg: 0x2a1d08, txt: [T('LEGENDS'), rank ? T('{n}e PLACE', { n: rank + 1 }) : T('VAINQUEUR')], font: '900 ' }); K.box(0.12, 0.035, 0.03, 0, -0.08, 0.03, K.mat(0x2b4f9a, 0.3, 0.3)); K.box(0.07, 0.03, 0.026, -0.005, -0.055, 0.03, 0x9fc4e8); }); h = 0.17; l = 0.17; },
      roue() { base(0.1, 0.09); K.tor(0.13, 0.05, 0, 0.27, 0, K.mat(0x17181b, 0.9)); K.cyl(0.1, 0.1, 0.07, 0, 0.27, 0, m, Math.PI / 2); for (let i = 0; i < 6; i++) K.ball(0.012, Math.cos(i * 1.047) * 0.05, 0.27 + Math.sin(i * 1.047) * 0.05, 0.038, 0x22252b); K.box(0.03, 0.06, 0.05, 0, 0.1, 0, m); h = 0.27; l = 0.18; },
      pneu() { K.tor(0.21, 0.085, 0, 0.3, 0, m); K.cyl(0.135, 0.135, 0.1, 0, 0.3, 0, K.mat(0x24272d, 0.4, 0.6), Math.PI / 2); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; K.bar([0, 0.3, 0.05], [Math.cos(a) * 0.13, 0.3 + Math.sin(a) * 0.13, 0.05], 0.014, K.mat(ARGENT, 0.3, 0.9)); } h = 0.3; l = 0.29; },
      parechocs() { const w = 1.15; K.at(0, 0.12, 0, 0, () => { K.box(w * 0.7, 0.13, 0.06, 0, 0, 0, m); for (const e of [-1, 1]) K.box(w * 0.2, 0.13, 0.06, e * w * 0.43, 0.02, -0.035, m, -e * 0.42, 0, e * 0.09); K.box(0.34, 0.1, 0.008, -0.12, -0.005, 0.036, 0xf2f2ee, 0, 0, 0.06); K.sign(0.32, 0.08, -0.12, -0.005, 0.042, 0, { bg: 0xf2f2ee, fg: 0x222222, txt: T('CASSE-1'), font: '900 ' }); }); h = 0.12; l = 0.42; },
      nain() { K.cyl(0.11, 0.12, 0.04, 0, 0.02, 0, K.mat(0x4d7f35, 0.9)); K.lathe([[0, 0.04], [0.09, 0.04], [0.105, 0.12], [0.08, 0.24], [0.045, 0.28], [0, 0.29]], m); K.ball(0.062, 0, 0.32, 0.005, m); K.ball(0.016, 0, 0.318, 0.066, m); K.add(new THREE.ConeGeometry(0.07, 0.2, 20), m, 0, 0.44, -0.01, 0, -0.12); K.add(new THREE.ConeGeometry(0.05, 0.13, 16), m, 0, 0.25, 0.045, 0, Math.PI - 0.15); for (const e of [-1, 1]) { K.bar([e * 0.08, 0.23, 0], [e * 0.1, 0.13, 0.05], 0.02, m); K.ball(0.035, e * 0.045, 0.055, 0.05, m, [1, 0.7, 1.4]); } h = 0.2; l = 0.11; },
      masse() { base(0.2, 0.2); const n = K.mat(c, 0.25, 1); K.tor(0.24, 0.12, 0, 0.6, 0, K.mat(0x17181b, 0.95)); for (let i = 0; i < 16; i++) { const a = i * TAU / 16; K.box(0.08, 0.05, 0.22, Math.cos(a) * 0.355, 0.6 + Math.sin(a) * 0.355, 0, 0x1d1e22, 0, 0, a); } K.cyl(0.15, 0.15, 0.2, 0, 0.6, 0, n, Math.PI / 2); K.box(0.12, 0.16, 0.12, 0, 0.27, 0, n); K.sign(0.2, 0.2, 0, 0.6, 0.102, 0, { bg: c, fg: 0x2a1d08, txt: String(rank + 1), font: '900 ' }); h = 0.5; l = 0.38; }
    }; if (COUPES[kind]) { const q = COUPES[kind](K, { rank, m, c, o, base, anses }); h = q.h; l = q.l; } else (P[kind] || P.coupe)(); if (kind !== 'geant' || !o.haut) g.scale.setScalar(s * (o.k || 1)); K.done(); g.userData = { h: h * g.scale.y, l: l * g.scale.x + 0.02, K }; return g;
  }
  /* bouteille : 'soda' (plastique orange), 'jus' (verre clair), 'champ' (champagne), 'eau' */
  function bottle(kind, fin) {
    const K = kit(fin), C = { soda: [0xff7a1a, 0xf4f4f0, 0xff5a1f], jus: [0xd9a63a, 0xe9c24a, 0x8a1f2b], champ: [0x1c4a2c, 0xe0b040, 0xf6efdc], eau: [0xa8d8ef, 0x2f7fd0, 0x2f7fd0] }[kind] || [0x1c4a2c, 0xe0b040, 0xf6efdc], gl = K.mat(C[0], 0.12, 0, kind === 'champ' ? null : { transparent: true, opacity: 0.86 }), big = kind === 'champ' || kind === 'jus';
    const pts = big ? [[0, 0], [0.043, 0], [0.045, 0.02], [0.045, 0.17], [0.017, 0.25], [0.017, 0.31], [0.02, 0.315], [0.02, 0.335], [0, 0.335]] : [[0, 0], [0.03, 0], [0.035, 0.015], [0.033, 0.07], [0.035, 0.14], [0.014, 0.2], [0.014, 0.22], [0, 0.22]]; K.lathe(pts, gl, 0, -0.12, 0); K.cyl(big ? 0.0465 : 0.036, big ? 0.0465 : 0.036, big ? 0.08 : 0.06, 0, big ? -0.02 : -0.02, 0, C[2]); if (big) K.cyl(0.021, 0.03, 0.09, 0, 0.165, 0, K.mat(C[1], 0.35, 0.7)); K.done(); K.g.userData = { top: big ? 0.215 : 0.1, K }; return K.g;
  }
  /* téléphone, micro, drapeau à damier, panneau de note, bouquet : objets tenus dans une main */
  function thing(kind, fin, o) {
    const K = kit(fin); o = o || {};
    if (kind === 'tel') { K.box(0.075, 0.15, 0.009, 0, 0, 0, K.mat(0x15171c, 0.3, 0.3)); K.plane(0.068, 0.14, K.mat(0x6fa8d8, 0.2, 0, { emissive: 0x4a7faa, emissiveIntensity: 0.6 }), 0, 0, -0.0055, Math.PI); K.ball(0.008, 0.02, 0.055, 0.005, 0x333840); }
    else if (kind === 'micro') { K.cyl(0.016, 0.012, 0.17, 0, 0, 0, 0x1a1c21); K.ball(0.028, 0, 0.1, 0, K.mat(0x33373f, 0.6, 0.5)); K.box(0.045, 0.045, 0.045, 0, 0.05, 0, o.col || 0xc8242c); }
    else if (kind === 'drapeau') { K.bar([0, -0.2, 0], [0, 1.0, 0], 0.012, 0xd8c79a); const f = new THREE.PlaneGeometry(0.85, 0.6, 14, 4), p = f.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.425; p.setZ(i, Math.sin(x * 9) * 0.06 * x * 1.6); p.setY(i, p.getY(i) - x * x * 0.12); } f.computeVertexNormals(); K.add(f, K.mat('damier', 0.9, 0, { side: THREE.DoubleSide }), 0.43, 0.68, 0); }
    else if (kind === 'note') { K.box(0.03, 0.34, 0.015, 0, 0.02, 0, 0xc9a66a); K.box(0.3, 0.3, 0.015, 0, 0.3, 0, 0x1d2028); K.sign(0.28, 0.28, 0, 0.3, 0.009, 0, { bg: 0xf5f5f0, fg: 0x15171c, txt: o.txt || '9', font: '900 ', k: 0.9 }); }
    else if (kind === 'gobelet') K.cyl(0.036, 0.027, 0.1, 0, 0, 0, o.col || 0xf2f2ee);
    else if (kind === 'fleurs') { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.028 * Math.sqrt(i); K.ball(0.026, Math.cos(a) * r, 0.2 + 0.02 * Math.cos(i), Math.sin(a) * r, [0xe83a5a, 0xffd23f, 0xffffff, 0xff8a3a][i % 4]); } K.cyl(0.1, 0.02, 0.26, 0, 0.05, 0, K.mat(0x4d8a3c, 0.9)); }
    else if (kind === 'chiffon') K.box(0.14, 0.1, 0.03, 0, 0, 0, 0xd9d2bd);
    else if (kind === 'enveloppe') { K.box(0.24, 0.13, 0.006, 0, 0.02, 0, 0xf3ecd8); K.sign(0.2, 0.09, 0, 0.02, 0.004, 0, { bg: 0xf3ecd8, fg: 0x2e7d32, txt: T('PRIME'), font: '900 ' }); }
    else if (kind === 'laurier') { const m = K.mat(0x2f7a3a, 0.8), R = mulberry32(8); for (let i = 0; i < 54; i++) { const a = i / 54 * TAU; K.add(new THREE.SphereGeometry(0.035, 6, 5), m, Math.cos(a) * 0.2, R() * 0.03, Math.sin(a) * 0.25, -a, 0.5, R(), [0.5, 0.35, 1.6]); if (i % 5 === 0) K.ball(0.026, Math.cos(a) * 0.205, 0.035, Math.sin(a) * 0.255, [0xffffff, 0xe83a5a, 0xffd23f][(i / 5) % 3]); } }
    else if (CHOSES[kind]) CHOSES[kind](K, o);
    K.done(); K.g.userData = { K }; return K.g;
  }
  /* un casque posé par terre ou sur une caisse : celui de la fiche (look.casque), origine au sol */
  function casque(o) { const g = new THREE.Group(), h = Coiffes.casque({ x: 0.078, z: 0.098, cz: 0, y: 0, top: 0.115 }, 1.06, Object.assign({ leve: 0.35 }, o)); h.position.y = o && o.type === 'ouvert' ? 0.075 : 0.165; g.add(h); return g; }
  return { kit, prize, bottle, thing, casque, stripes, tex, canvas, OR, ARGENT, METAL, LIEUX, CHOSES, COUPES };
})();
