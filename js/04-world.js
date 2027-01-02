'use strict';
/* =====================================================================
   4. DÉCOR (une seule géométrie pour tout : circuit, murs, tribunes, collines...)
   ===================================================================== */
const CROWD = [0xe84b4b, 0xf2c14e, 0x4b9ce8, 0xf4f4f4, 0x6fcf97, 0xb36bd6, 0xff8f3f, 0x3d4a63, 0xe84b4b, 0xf4f4f4].map(rgb);
const CROWD_SKIN = [[0.93, 0.76, 0.62], [0.78, 0.57, 0.42], [0.55, 0.38, 0.26]];
const SPONSOR = [0xe63946, 0x1d6fd8, 0xf4b400, 0x2a9d5c, 0xffffff, 0xff7a1a].map(rgb);

function makeBannerTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  const fonds = ['#12182a', '#7a1420', '#0f4a34', '#123f7a', '#5a3410', '#3d1f5c', '#1b1d22']; g.fillStyle = fonds[[...String((Track.def && Track.lieuId) || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 3) % fonds.length]; g.fillRect(0, 0, 1024, 128);          // la toile du lieu, à sa couleur
  const n = 8, cs = 128 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = (i + j) & 1 ? '#fff' : '#111';
    g.fillRect(j * cs, i * cs, cs, cs); g.fillRect(1024 - (j + 1) * cs, i * cs, cs, cs);
  }
  /* le portique porte le nom du lieu, traduit (repris du lot 12) ; un circuit sans lieu (éditeur…) garde « OVALIA SPEEDWAY » */
  const d = typeof Track !== 'undefined' && Track.def, txt = d && d.theme && d.name ? T(d.name).toUpperCase() : CFG.brand.name + '  SPEEDWAY';
  let px = 78; g.textAlign = 'center'; g.textBaseline = 'middle';
  do { g.font = 'italic 900 ' + px + 'px "Arial Black",Impact,Arial,sans-serif'; if (g.measureText(txt).width <= 860) break; px -= 4; } while (px > 30);
  g.fillStyle = '#ffd23f'; g.fillText(txt, 512, 68);
  return Miroir.suivi(c, AnisoTex.add(srgbTex(new THREE.CanvasTexture(c))));
}

/* style du lieu : couleurs des murs, des barrières, des sièges et forme du toit des tribunes (avant : le même stade et les mêmes murs presque partout).
   roof : 0 auvent plat incliné · 1 auvent courbe · 2 toit ondulé */
const TRACK_STYLES = [
  { wall: 0xc9ced6, inner: [0xf2f4f7, 0xd62839], roof: 0xc4c9d3, back: 0x2a3350, seat: [0x3a4460, 0x323b55], roof3: 0, pan: 0 },
  { wall: 0xdfe3e8, inner: [0xf2f4f7, 0x2f6fd6], roof: 0x3d7fd9, back: 0x24324f, seat: [0x2c4f8a, 0x264676], roof3: 1, pan: 1 },
  { wall: 0xd8d2c4, inner: [0xf2f4f7, 0x2e9e55], roof: 0xe9e6dc, back: 0x3d4a3a, seat: [0x2f5a3a, 0x284f33], roof3: 2, pan: 2 },
  { wall: 0xb9bec6, inner: [0x222831, 0xf2c230], roof: 0x8a929e, back: 0x30343b, seat: [0x8a2f2f, 0x7a2828], roof3: 1, pan: 3 },
  { wall: 0xe8e4da, inner: [0xf2f4f7, 0xf07a1e], roof: 0xf2efe8, back: 0x5a4a3e, seat: [0x6a4f8a, 0x5d4579], roof3: 0, pan: 4 },
  { wall: 0xa9aeb6, inner: [0xf2f4f7, 0xd62839], roof: 0xb0423a, back: 0x3a2f2c, seat: [0x4a5060, 0x404656], roof3: 2, pan: 5 }
];
function trackStyle() { const id = (Track.def && Track.lieuId) || ''; let h = 0; for (let k = 0; k < id.length; k++) h = (h * 31 + id.charCodeAt(k)) >>> 0; return TRACK_STYLES[h % TRACK_STYLES.length]; }
/* une butte du désert (base y = 0, sommet y = 1, rayon 1) : éboulis au pied, falaise ravinée, dessus presque plat (avant : un prisme lisse à 7 côtés, comme découpé dans du carton) */
function mesaGeo(seed, S) {
  const pr = [[1, 0], [0.8, 0.2], [0.66, 0.36], [0.63, 0.62], [0.6, 0.66], [0.57, 0.95], [0.5, 1]], p = [], ix = [], K = pr.length, n = (a, f, s) => { const x = a / TAU * f, i = Math.floor(x), t = x - i; return lerp(hash2(i % f, s + seed * 7), hash2((i + 1) % f, s + seed * 7), t * t * (3 - 2 * t)); };
  for (let k = 0; k < K; k++) for (let j = 0; j < S; j++) { const a = j / S * TAU, big = 0.78 + 0.34 * n(a, 5, 1), rav = (n(a, 17, 2) - 0.5) * (k > 1 && k < 6 ? 0.2 : 0.1), r = pr[k][0] * (big + rav); p.push(Math.cos(a) * r, pr[k][1] * (k > 4 ? 0.94 + 0.08 * n(a, 7, 3) : 1), Math.sin(a) * r); }
  p.push(0, 1, 0); for (let k = 0; k < K - 1; k++) for (let j = 0; j < S; j++) { const a = k * S + j, b = k * S + (j + 1) % S; ix.push(a, a + S, b, b, a + S, b + S); } for (let j = 0; j < S; j++) ix.push((K - 1) * S + j, K * S, (K - 1) * S + (j + 1) % S);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/* une montagne bas-poly irrégulière (base y = 0, sommet y = 1, rayon 1) : 9 côtés, 4 étages, arêtes et creux, sommet décalé ;
   sharp = pic alpin, sinon colline arrondie. 8 variantes mises en cache */
const MOUNT_GEO = {};
function mountainGeo(v, sharp) {
  const key = v + (sharp ? 's' : 'h'); if (MOUNT_GEO[key]) return MOUNT_GEO[key];
  const S = 9, RINGS = [0, 0.22, 0.45, 0.7, 0.88], pos = [], idx = [], ox = (hash2(v, 41) - 0.5) * 0.3, oz = (hash2(v, 43) - 0.5) * 0.3;
  for (let k = 0; k < RINGS.length; k++) {
    const t = RINGS[k], base = sharp ? Math.pow(1 - t, 1.15) : Math.sqrt(Math.max(0, 1 - t * t)) * (1 - t * 0.35);
    for (let j = 0; j < S; j++) {
      const ang = (j / S) * Math.PI * 2 + (hash2(v * 13 + k, j) - 0.5) * 0.35, ridge = j & 1 ? 1.12 : 0.86, rr = base * (k ? ridge * (0.85 + hash2(v * 7 + k, j + 9) * 0.3) : 0.95 + hash2(v, j) * 0.1);
      const y = k ? t * (sharp ? 0.92 + hash2(v * 3 + k, j) * 0.16 : 1) : 0;
      pos.push(Math.cos(ang) * rr + ox * t, Math.min(y, 0.97), Math.sin(ang) * rr + oz * t);
    }
  }
  pos.push(ox, 1, oz); const top = RINGS.length * S;
  for (let k = 0; k < RINGS.length - 1; k++) for (let j = 0; j < S; j++) { const a = k * S + j, b = k * S + (j + 1) % S, c = (k + 1) * S + j, d = (k + 1) * S + (j + 1) % S; idx.push(a, c, b, b, c, d); }
  for (let j = 0; j < S; j++) idx.push((RINGS.length - 1) * S + j, top, (RINGS.length - 1) * S + (j + 1) % S);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return (MOUNT_GEO[key] = g);
}

/* décor lié à la piste : tout est ajouté à `parent` (un THREE.Group) pour pouvoir être jeté et reconstruit quand on change de circuit */
function buildWorld(parent) {
  if (Track.def.fou) return batirFou(parent);          // circuit du fun (05sg-circuits-fous.js)
  if (Track.def.salle) return Salles.world(parent);          // kart en salle : un bâtiment, pas un paysage (05sb-salles.js)
  const HW = Track.HW, B = new GeoBuilder(), LEVEL = typeof Game !== 'undefined' && Game.sceneryLevel ? Game.sceneryLevel() : 2; Game.worldLevel = LEVEL; Arbres.reset();
  const N = Math.round(Track.total / 2.5), ds = Track.total / N;
  const X = new Float32Array(N + 1), Z = new Float32Array(N + 1), LX = new Float32Array(N + 1), LZ = new Float32Array(N + 1), BK = new Float32Array(N + 1);
  const o = {};
  for (let i = 0; i <= N; i++) { Track.frame(i * ds, o); X[i] = o.x; Z[i] = o.z; LX[i] = o.lx; LZ[i] = o.lz; BK[i] = o.bank; }
  const UP = [0, 1, 0];
  // pont (05l-ponts.js) : près du croisement, la branche du dessus est montée ici ; ailleurs, bridgeLiftWorld relève tout le décor après coup
  const LF = new Float32Array(N + 1); if (Track.bridge) for (let i = 0; i <= N; i++) LF[i] = Track.bridgeLift(i * ds);
  const pt = (i, lat, y) => { const x = X[i] + LX[i] * lat, z = Z[i] + LZ[i] * lat; return [x, LF[i] && Track.bridgeZone(x, z) ? y + LF[i] : y, z]; };
  const hh = (i, lat) => Track.heightAt(BK[i], lat);
  const ptf = (i, f, lat, y) => { const x = X[i] + (X[i + 1] - X[i]) * f + (LX[i] + (LX[i + 1] - LX[i]) * f) * lat, z = Z[i] + (Z[i + 1] - Z[i]) * f + (LZ[i] + (LZ[i + 1] - LZ[i]) * f) * lat, l = LF[i] + (LF[i + 1] - LF[i]) * f;
    return [x, l && Track.bridgeZone(x, z) ? y + l : y, z]; };      // point intermédiaire entre deux échantillons

  /* ruban collé à la surface (suit le devers) entre deux écarts latéraux */
  const crossSkip = (i, latA, latB) => { if (!Track.cross) return false; const s = i * ds, road = Math.abs(latA) <= HW + 0.01 && Math.abs(latB) <= HW + 0.01; if (road) return Track.nearCross(s, HW, 'B') && Track.nearCross(s + ds, HW, 'B');          /* la branche coupée va jusqu'au bord de l'autre (avant : 3 m d'herbe en travers de la route) */ if (Track.nearCross(s, 36)) return true; const p = pt(i, (latA + latB) / 2, 0), q = pt(i, latA, 0), r = pt(i, latB, 0); return Track.onOtherRoad(p[0], p[2], s, 4) || Track.onOtherRoad(q[0], q[2], s, 4) || Track.onOtherRoad(r[0], r[2], s, 4); };
  /* la chaussée, ses lignes, ses vibreurs et ses bas-côtés portent leur place sur la piste : 1 + position en travers (0 à 1), distance (0 à 1).
     Le shader du décor y lit la carte de la piste qui sèche (04d-look.js) ; 0 partout ailleurs */
  B.tk = new Map(); const SURF = Math.max(HW + 2.5, Math.abs(Track.apronLat || 0), HW + (Track.def.apronOuter || 0)) + 0.01;
  const tag = (p, i, lat) => { p.push(1 + clamp((lat + HW) / (2 * HW), 0, 1), i / N); return p; };
  const tagG = (p, i, lat) => { p.push(-10 - Math.abs(lat), i * ds); return p; };          // gravier : place négative (écart, distance en mètres), pour ses sillons de râteau (04d-look.js)
  function strip(latA, latB, yOff, colFn, grav) {
    const on = Math.max(Math.abs(latA), Math.abs(latB)) <= SURF, P = grav ? (i, a) => tagG(pt(i, a, hh(i, a) + yOff), i, a) : on ? (i, a) => tag(pt(i, a, hh(i, a) + yOff), i, a) : (i, a) => pt(i, a, hh(i, a) + yOff);
    for (let i = 0; i < N; i++) {
      if (crossSkip(i, latA, latB)) continue;
      const col = colFn(i); if (!col) continue;
      /* piste relevée : là où l'inclinaison change, un carré de toute la largeur n'est plus plat et ses deux triangles s'écartaient
         de la vraie pente (jusqu'à 25 cm dans la Cuvette) ; il est alors coupé en bandes, à moins de 4 mm de la pente */
      const tw = Math.abs(hh(i, latA) - hh(i, latB) - hh(i + 1, latA) + hh(i + 1, latB)) / 4, k = Math.min(24, Math.max(1, Math.ceil(tw / 0.004)));
      for (let j = 0; j < k; j++) { const a = latA + (latB - latA) * j / k, b = latA + (latB - latA) * (j + 1) / k;
        B.quad(P(i, a), P(i, b), P(i + 1, b), P(i + 1, a), col, UP); }
    }
  }
  /* ruban à hauteurs explicites */
  function strip2(latA, yA, latB, yB, colFn) {
    for (let i = 0; i < N; i++) {
      if (crossSkip(i, latA, latB)) continue;
      const col = colFn(i); if (!col) continue;
      B.quad(pt(i, latA, yA(i)), pt(i, latB, yB(i)), pt(i + 1, latB, yB(i + 1)), pt(i + 1, latA, yA(i + 1)), col, UP);
    }
  }
  /* paroi verticale à écart latéral fixe, tournée vers `dir` (+1 = vers la gauche/intérieur) */
  function wall(lat, y0, hgt, dir, colFn) {
    for (let i = 0; i < N; i++) {
      if (Track.cross && (Track.nearCross(i * ds, 34) || (() => { const p = pt(i, lat, 0); return Track.onOtherRoad(p[0], p[2], i * ds, 5); })())) continue;      // circuit en 8 : ouverture des murs là où ils couperaient l'autre branche
      const col = colFn(i); if (!col) continue;
      const a = y0(i), b = y0(i + 1);
      B.quad(pt(i, lat, a), pt(i, lat, a + hgt), pt(i + 1, lat, b + hgt), pt(i + 1, lat, b), col, [LX[i] * dir, 0, LZ[i] * dir]);
    }
  }

  const PAL = Track.def.pal || {}, BRG = typeof trackBridge === 'function' ? (i) => trackBridge(i * ds) : () => false;          // couleurs du lieu ; sections en pont (OVALIA 3)
  const LIEU = Track.lieu, DIRT = Track.dirt, A1 = rgb(Track.def.asph ? Track.def.asph[0] : DIRT ? 0x86664a : 0x5c5e62), A2 = rgb(Track.def.asph ? Track.def.asph[1] : DIRT ? 0x806146 : 0x595b5f), D1 = rgb(0x86664a), D2 = rgb(0x806146), WHITE = rgb(0xf2f4f7), YELLOW = rgb(0xffd23f);
  const outerH = (i) => hh(i, -HW);
  // asphalte, bande plate jusqu'au mur, lignes
  // rallycross : portions de terre ; à la sortie de la terre, l'asphalte est sali par la terre projetée (avant : piste grise avec une simple tache de terre)
  const MIX = !!Track.def.mixed, mixA = (i, a, b) => [lerp(a[0], b[0], i), lerp(a[1], b[1], i), lerp(a[2], b[2], i)];
  const dirtK = (i) => { if (!MIX) return 0; const s = i * ds; if (Track.dirtAt(s)) return 1; let k = 0; for (let d = 4; d <= 36; d += 4) if (Track.dirtAt(s - d)) { k = Math.max(k, 0.55 * (1 - d / 40)); break; } return k; };
  strip(-HW, HW, 0, (i) => { const a = ((i / 12) | 0) & 1 ? A1 : A2, d = ((i / 12) | 0) & 1 ? D1 : D2, k = dirtK(i); return k >= 1 ? d : k > 0 ? mixA(k, a, d) : a; });
  const APR0 = rgb(PAL.apron || (Track.lieuId === 'lawn' ? 0x4c8a3a : DIRT ? 0x725840 : 0x6a6d71)), DAP = rgb(0x8c7054), APRf = (i) => { const k = dirtK(i); return k >= 1 ? DAP : k > 0 ? mixA(k, APR0, DAP) : APR0; };          // bas-côtés en terre sur les portions de terre
  const APR = APR0, AO = Track.def.apronOuter, G1o = rgb(PAL.grass ? PAL.grass[0] : 0x3aa25b), G2o = rgb(PAL.grass ? PAL.grass[1] : 0x349655);
  if (AO > 0) {                                                                  // bas-côté goudronné + herbe jusqu'au mur, côté extérieur
    strip(-HW - AO, -HW, 0, MIX ? APRf : () => APR); 
    strip(Track.wallLat, -HW - AO, 0, (i) => (BRG(i) ? rgb(0x8d929a) : ((i / 6) | 0) & 1 ? G1o : null));          // herbe : une bande sur deux 8 mm plus bas (elle se replie sur elle-même dans les épingles)
    strip(Track.wallLat, -HW - AO, -0.008, (i) => (!BRG(i) && !(((i / 6) | 0) & 1) ? G2o : null));
  } else strip2(Track.wallLat, outerH, -HW, outerH, () => A1);
  if (!DIRT) { const WL = (i) => (MIX && Track.dirtAt(i * ds) ? null : WHITE); strip(-HW + 0.3, -HW + 0.9, 0.05, WL); strip(HW - 0.9, HW - 0.3, 0.05, WL); }          // pas de ligne peinte sur la terre
  // accotement intérieur (ligne jaune sur les ovales goudronnés) + herbe striée
  strip(HW, Track.apronLat, 0, MIX ? APRf : () => APR);
  if (LIEU.jaune) strip(Track.apronLat - 0.5, Track.apronLat, 0.05, () => YELLOW);          // la ligne jaune est celle des ovales goudronnés
  if (Track.kerbW) {          // audit 8 (lot H) : vibreurs, aux couleurs du circuit (Track.kerbs)
    const KC = [[0xd0312d, 0xf2f4f7], [0xd0312d, 0xf2f4f7], [0x1f5fbf, 0xf2f4f7], [0xd0312d, 0xffc93c], [0x1d8a4e, 0xf2f4f7]][[...String(Track.lieuId)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 5].map(rgb), kw = Track.kerbW;
    for (const sd of [1, -1]) strip(sd > 0 ? HW - 0.28 : -HW - kw, sd > 0 ? HW + kw : -HW + 0.28, 0.056, (i) => (Track.kerbAt((i + 0.5) * ds, sd * HW, true) && !BRG(i) ? KC[i & 1] : null));
  }
  const G1 = rgb(PAL.grass ? PAL.grass[0] : 0x3aa25b), G2 = rgb(PAL.grass ? PAL.grass[1] : 0x349655);
  /* herbe un peu sous la piste (1 cm, et 8 mm de plus pour une bande sur deux) : sur les circuits serrés (karting, routier dans
     l'ovale), l'herbe d'une portion passe sur l'asphalte d'une autre, et la bande s'y replie sur elle-même dans les épingles ;
     à la même hauteur, l'image hésitait entre les deux (« double texture » qui scintille) */
  strip(Track.apronLat, Track.infLat, -0.01, (i) => (BRG(i) || !(((i / 6) | 0) & 1) ? null : G1));
  strip(Track.apronLat, Track.infLat, -0.018, (i) => (BRG(i) || (((i / 6) | 0) & 1) ? null : G2));
  if (Track.gravel && Track.gravel.length && LEVEL >= 0) {          // bacs à gravier à l'extérieur des virages (sable au désert)
    const sand = Track.def.theme === 'desert', neige = Track.def.surface === 'ice', GV = rgb(neige ? 0xd3dfe9 : sand ? 0xe0c691 : 0xc0b59d), EDGE = neige ? rgb(0xbfcedb) : sand ? rgb(0xcfb27c) : rgb(0xa99c82);          // sous la neige : poudreuse profonde
    for (const g of Track.gravel) {
      const on = (i) => Track.wrap(i * ds - g[0]) <= g[1] - g[0] && Track.wrap((i + 1) * ds - g[0]) <= g[1] - g[0] && !Track.inPit(i * ds, (g[2] + g[3]) / 2) && !BRG(i);
      strip(g[2], g[3], 0.03, (i) => (on(i) ? GV : null), true);
      strip(g[2] > 0 ? g[2] : g[3] - 0.35, g[2] > 0 ? g[2] + 0.35 : g[3], 0.04, (i) => (on(i) ? EDGE : null));          // bordure côté piste
    }
  }
  // barrière intérieure rouge/blanc
  const RAILS = !!Track.def.rails;          // rambardes variables (04g-barriers.js) : les protections sont dessinées sur leur ligne
  wall(Track.infLat, () => 0, 0.9, -1, (i) => (RAILS || BRG(i) || Track.innerAt(i * ds) !== Track.infLat || Track.innerAt((i + 1) * ds) !== Track.infLat ? null : ((i / 4) | 0) & 1 ? rgb(trackStyle().inner[0]) : rgb(trackStyle().inner[1])));     // ouverte devant les stands (04f-pits.js)
  // mur extérieur : béton + panneaux sponsors, et sa tranche
  const WALLC = rgb(trackStyle().wall);
  const panels = (i) => (RAILS && !Barriers.ouvrage(i * ds) ? null : WALLC);          // les marques sont posées dessus (04c-scenery.js)
  /* le mur du lieu (02b-lieux.js) : béton à panneaux ; muret bas de kartodrome ; clôture de bois autour du pré des tondeuses ; congère sur la glace */
  const MUR = RAILS ? 'beton' : LIEU.mur, WH2 = MUR === 'bas' ? 0.85 : 1.3, hw2 = (i) => outerH(i) + WH2;
  if (MUR === 'beton' || MUR === 'bas') { const WL = Track.wallLat - (RAILS ? 0.05 : 0);          // un rien derrière le rail, là où les deux se rejoignent
    wall(WL, outerH, WH2, +1, MUR === 'bas' ? () => WHITE : panels); strip2(WL, hw2, Track.wallLat - 0.5, hw2, (i) => (RAILS && !Barriers.ouvrage(i * ds) ? null : rgb(0x6c7380))); if (MUR === 'bas') wall(Track.wallLat - 0.5, outerH, WH2, -1, () => WALLC); }
  else if (MUR === 'neige') { const SN = [rgb(0xf4f8fc), rgb(0xe6edf5)], hn = (i) => 0.75 + 0.35 * hash2(i % N, 19), sn = (i) => SN[(i >> 1) & 1]; strip2(Track.wallLat + 0.7, () => 0, Track.wallLat, hn, sn); strip2(Track.wallLat, hn, Track.wallLat - 0.9, hn, sn); strip2(Track.wallLat - 0.9, hn, Track.wallLat - 2.2, () => 0, sn); }
  else if (MUR === 'bois') { const WD = rgb(0xf0ece2), PG = new THREE.BoxGeometry(0.14, 1.15, 0.14), PM = new THREE.Matrix4();
    for (const y of [0.45, 0.9]) for (const dir of [1, -1]) for (let i = 0; i < N; i++) B.quad(pt(i, Track.wallLat, y), pt(i, Track.wallLat, y + 0.13), pt(i + 1, Track.wallLat, y + 0.13), pt(i + 1, Track.wallLat, y), WD, [LX[i] * dir, 0, LZ[i] * dir]);
    for (let i = 0; i < N; i++) { const p = pt(i, Track.wallLat - 0.09, 0.57); B.addGeo(PG, PM.makeTranslation(p[0], p[1], p[2]), () => WD, 0); } }
  // talus extérieur + pelouse
  const E = Track.wallLat - 0.5;
  /* talus et pelouse sous la piste, pour la même raison. Leur bord loin du mur reste au sol : près d'un pont, un point de pelouse
     qui tombait dans la zone du pont montait avec la rampe et ressortait à travers la route du dessus. Chaque carré de pelouse est
     à plat (une bande sur deux 8 mm plus bas) : dans un virage serré, la pelouse se replie sur elle-même, et deux bandes en pente
     au même endroit se traversaient. Sur un circuit serré en relief (karting), la pelouse d'une portion s'étendait sur la piste
     d'une autre, en haut d'une butte : posée seulement par ses coins, elle passait au-dessus de l'asphalte. Elle s'arrête au bord
     de l'autre piste (par tranches de 7 m). Avec un sol en relief, plus loin, le décor descend sur le terrain (liftWorld,
     05e-content.js) et la pelouse s'y mêlait par plaques : le terrain, déjà vert, la remplace */
  const LAWN_END = Track.def.terrain ? -(HW + 18) : -1e9;
  const gnd = (i, lat, y) => [X[i] + LX[i] * lat, y, Z[i] + LZ[i] * lat], TAL = rgb(PAL.talus || 0x2f7f47), PJ = { s: 0, lat: 0 };
  const onRoad = (q, s) => { Track.project(q[0], q[2], PJ); return Math.abs(PJ.lat) < HW + 2 && Math.abs(Track.wrapDelta(PJ.s, s)) > 15; };
  const clear = (i, la, lb) => { const s = i * ds; for (let fi = 0; fi <= 4; fi++) for (let li = 0; li <= 4; li++) { const f = fi / 4, l = la + (lb - la) * li / 4; const x = X[i] + (X[i + 1] - X[i]) * f + (LX[i] + (LX[i + 1] - LX[i]) * f) * l, z = Z[i] + (Z[i + 1] - Z[i]) * f + (LZ[i] + (LZ[i + 1] - LZ[i]) * f) * l; if (onRoad([x, 0, z], s + f * ds)) return false; } return true; };
  /* un carré de pelouse tout entier sous le talus d'une autre portion (tracé serré) n'est pas posé : il affleurait le talus à 1 mm */
  const underTal = (q, s) => { Track.project(q[0], q[2], PJ); return PJ.lat < E + 0.5 && PJ.lat > E - 9.5 && Math.abs(Track.wrapDelta(PJ.s, s)) > 15; };
  const hidden = (i, la, lb) => { const s = i * ds; for (const j of [i, i + 1]) for (const l of [la, (la + lb) / 2, lb]) if (!underTal(gnd(j, l, 0), s)) return false; return true; };
  for (let i = 0; i < N; i++) {
    if (BRG(i)) continue;
    if (!crossSkip(i, E, E - 9) && clear(i, E, E - 9)) B.quad(pt(i, E, outerH(i) - 0.02), gnd(i, E - 9, -0.03), gnd(i + 1, E - 9, -0.03), pt(i + 1, E, outerH(i + 1) - 0.02), TAL, UP);
    if (crossSkip(i, E - 9, E - 30)) continue; const ly = -0.035 - 0.008 * (((i / 6) | 0) & 1), lc = ((i / 6) | 0) & 1 ? G1 : G2;
    const lawn = (la, lb) => { lb = Math.max(lb, LAWN_END); if (lb < la - 0.5 && !hidden(i, la, lb)) B.quad(gnd(i, la, ly), gnd(i, lb, ly), gnd(i + 1, lb, ly), gnd(i + 1, la, ly), lc, UP); };
    if (clear(i, E - 9, E - 30)) lawn(E - 9, E - 30); else for (let k = 0; k < 3; k++) if (clear(i, E - 9 - 7 * k, E - 16 - 7 * k)) lawn(E - 9 - 7 * k, E - 16 - 7 * k);
  }

  /* tribunes : dix types selon le genre du lieu (audit 8, lot F3 : js/04h-tribunes.js) ; avant, ici, les mêmes gradins partout,
     à contremarches de 45 cm ajourées au-dessus, et le même toit (04c-scenery.js) */
  const tierD = 1.8, tierH = 1.15, lat0 = Track.standLat;
  const standTiers = (s) => { let n = 0; for (const z of Track.stands) if (Track.wrap(s - z[0]) <= z[1] - z[0]) n = Math.max(n, z[2]); return n; };      // zones de tribunes définies par la piste
  const crowd = [], BC = new GeoBuilder();          // BC : spectateurs (Moyen, Haut), un maillage à part qui bouge
  Tribunes.build(B, BC, { N, ds, pt, ptf, hh, E, lat0, LX, LZ, level: LEVEL, standTiers }, crowd, parent);

  if (BC.p.length) parent.add(Foule.aplats(BC, LEVEL >= 2 ? 18 : 12, Tribunes.rnd)); if (Tribunes.toile && Tribunes.toile.length) parent.add(Foule.frise(Tribunes.toile, 0.84));          // public : js/06d-public.js
  const M = new THREE.Matrix4();

  // ---- complexe des stands, adapté à la catégorie et à la place disponible (04f-pits.js)
  Paille.reset(LEVEL); const pitArea = buildPitArea(B, LEVEL, parent);
  // ---- protections solides : pneus, paille, murs absorbants (04g-barriers.js)
  Barriers.build(PitLayout.want.disc); buildBarriers(B, LEVEL); Cones.reset();
  Decors.panneaux(B, parent, LEVEL);          // 200, 150, 100, 50 m avant les gros freinages (05pb-decors.js)
  Decors.jalons(B, parent, LEVEL);          // postes de commissaires, oriflammes, tours de télévision le long des lignes droites
  // damier de la ligne d'arrivée
  const cw = (2 * HW) / 16;
  if (Track.def.theme !== 'scrap') for (let c = 0; c < 16; c++) for (let r = 0; r < 2; r++) {          // une arène de derby n'a pas de ligne d'arrivée
    const la = -HW + c * cw, lb = la + cw, s0 = -1.5 + r * 1.5, s1 = s0 + 1.5;
    const col = (c + r) & 1 ? rgb(0x101010) : rgb(0xf4f4f4);
    const a = Track.frame(s0, {}), b = Track.frame(s1, {});
    B.quad([a.x + a.lx * la, 0.08, a.z + a.lz * la], [a.x + a.lx * lb, 0.08, a.z + a.lz * lb],
           [b.x + b.lx * lb, 0.08, b.z + b.lz * lb], [b.x + b.lx * la, 0.08, b.z + b.lz * la], col, UP);
  }

  Depart.build(B, parent, LEVEL);          // portique, arche, banderole ou nacelle du starter : 04k-depart.js
  // montagnes et collines, loin (estompées par le brouillard) : des reliefs irréguliers à arêtes, plus des pyramides à 5 faces
  // (sommet décalé, flancs creusés, épaulements) ; neige au-dessus d'une limite qui varie, rochers sur les pentes raides
  const MOUNTS = [];          // [x, z, rayon] : le paysage (05p-paysage.js) ne pose rien dessous
  /* finitions 5 (Très haut et au-delà) : montagnes lisses et détaillées au lieu des facettes de 9 côtés : crêtes et ravines, sommet
     décalé, forêt sombre au pied, roche sur les pentes raides, neige qui descend dans les creux ; une seule géométrie indexée
     (normales lissées) pour les 40 reliefs */
  const SMOOTH = LEVEL >= 3, MV = { p: [], i: [], of: [] }, MD = [];
  const smoothMount = (v, cx, cz, rot, r, h, y0, sharp) => {
    const S = WORLD_MAX ? 40 : 28, K = WORLD_MAX ? 15 : 10, b0 = MV.p.length / 3, ph = [0, 1, 2, 3, 4].map((q) => hash2(v * 5 + q, 51) * TAU);
    const ox = (hash2(v, 41) - 0.5) * 0.3, oz = (hash2(v, 43) - 0.5) * 0.3, cr = Math.cos(rot), sr = Math.sin(rot), m = MD.length - 1;
    const put = (lx, ly, lz) => { MV.p.push(cx + (lx * cr + lz * sr) * r, y0 + ly * h, cz + (-lx * sr + lz * cr) * r); MV.of.push(m); };
    for (let k = 0; k < K; k++) {
      const t = k / K, prof = sharp ? Math.pow(1 - t, 1.15) : Math.sqrt(Math.max(0, 1 - t * t)) * (1 - t * 0.35);
      for (let j = 0; j < S; j++) {
        const a = (j / S) * TAU, rd = 1 + (0.17 * Math.sin(3 * a + ph[0]) + 0.1 * Math.sin(5 * a + ph[1]) + 0.06 * Math.sin(9 * a + ph[2]) + 0.035 * Math.sin(17 * a + ph[3] + t * 4)) * (sharp ? 1.35 : 0.75) * Math.min(1, 0.25 + t * 2.5);
        const yy = k ? t * (1 + (sharp ? 0.07 : 0.03) * Math.sin(6 * a + ph[4]) * t) : 0;
        put(Math.cos(a) * prof * rd + ox * t, Math.min(yy, 0.985), Math.sin(a) * prof * rd + oz * t);
      }
    }
    put(ox, 1, oz);
    for (let k = 0; k < K - 1; k++) for (let j = 0; j < S; j++) { const a = b0 + k * S + j, b = b0 + k * S + (j + 1) % S, c = b0 + (k + 1) * S + j, d = b0 + (k + 1) * S + (j + 1) % S; MV.i.push(a, c, b, b, c, d); }
    for (let j = 0; j < S; j++) MV.i.push(b0 + (K - 1) * S + j, b0 + K * S, b0 + (K - 1) * S + (j + 1) % S);
  };
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU + hash2(i, 3) * 0.1, h = (70 + hash2(i, 7) * 130) * (PAL.peaks || 1), r = (150 + hash2(i, 9) * 200) * (PAL.mesa ? 0.7 : 1);
    /* sur un très long circuit (6 km), une montagne pouvait mordre le bord de la piste : elle est repoussée plus loin */
    let rad = 1250 + hash2(i, 5) * 500; for (let k = 0; k < 8; k++) { const q = Track.project(Math.cos(a) * rad, Math.sin(a) * rad, {}), need = r * 1.1 + HW + 60 - Math.abs(q.lat); if (need <= 0) break; rad += need; }
    MOUNTS.push([Math.cos(a) * rad, Math.sin(a) * rad, r]);
    const col = rgb((PAL.hills || [0x4a8f6a, 0x3f7f5f, 0x5a9a78, 0x35705a])[i & 3]);
    if (PAL.mesa) { const hm = h * 0.45, k0 = [0.86, 0.8, 0.78], ST = [1, 0.84, 1.1, 0.92, 1.04, 0.78]; B.addGeo(mesaGeo(i, LEVEL >= 2 ? 44 : 22), new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rad, -6, Math.sin(a) * rad), new THREE.Quaternion(), new THREE.Vector3(r * 0.62, hm, r * 0.62)), (cx, cy, cz, nx, ny) => { const t = (cy + 6) / hm, q = t < 0.36 ? 0.95 + 0.1 * ny : ST[Math.floor(t * 17 + i) % 6]; return ny > 0.75 && t > 0.9 ? col : [0, 1, 2].map((v) => Math.min(1, col[v] * k0[v] * q)); }); continue; }          // désert : buttes à sommet plat
    const sharp = PAL.snow || (PAL.peaks || 1) >= 1.5 || Track.def.scape === 'lava', g = mountainGeo(i & 7, sharp), y0 = -6, snowY = y0 + h * (0.56 + hash2(i, 13) * 0.14), rock = [col[0] * 0.8, col[1] * 0.78, col[2] * 0.76];
    if (SMOOTH) { MD.push({ col, rock: sharp ? [0.52, 0.5, 0.47].map((q, k) => q * 0.6 + rock[k] * 0.4) : rock, y0, h, snowY, sharp }); smoothMount(i, Math.cos(a) * rad, Math.sin(a) * rad, hash2(i, 11) * 6, r, h, y0, sharp); continue; }
    B.addGeo(g, new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rad, y0, Math.sin(a) * rad), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash2(i, 11) * 6), new THREE.Vector3(r, h, r)),
      (cx, cy, cz, nx, ny) => { const k = 0.9 + 0.1 * ny; if (PAL.snow && cy > snowY - (1 - ny) * h * 0.08) return [0.93 * k + 0.05, 0.95 * k + 0.04, 0.99 * k]; if (sharp && ny < 0.55) return rock; return [col[0] * k, col[1] * k, col[2] * k]; });
  }

  if (MV.i.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(MV.p, 3)); g.setIndex(MV.i); g.computeVertexNormals();
    const P = g.attributes.position, Nn = g.attributes.normal, C = new Float32Array(P.count * 3), SNOW = [0.93, 0.95, 0.99], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    for (let v = 0; v < P.count; v++) {
      const d = MD[MV.of[v]], x = P.getX(v), y = P.getY(v), z = P.getZ(v), ny = Nn.getY(v), t = (y - d.y0) / d.h, nz = Math.sin(x * 0.021 + Math.cos(z * 0.017) * 2) * Math.cos(z * 0.019 - x * 0.007);
      let c = mix(d.col, [d.col[0] * 0.62, d.col[1] * 0.74, d.col[2] * 0.66], (1 - smooth01((t - 0.12 + nz * 0.08) / 0.3)) * 0.75);          // forêt au pied
      c = mix(c, d.rock, smooth01(((d.sharp ? 0.7 : 0.6) - ny + nz * 0.06) / 0.2) * smooth01((t - 0.18) / 0.2) * (d.sharp ? 1 : 0.55));          // roche sur les pentes raides
      if (PAL.snow) c = mix(c, SNOW, smooth01((y - d.snowY + (1 - ny) * d.h * 0.12 * (nz - 0.4) - 0) / (d.h * 0.05)) * smooth01((ny - 0.2) / 0.25));          // neige : plus bas dans les creux, pas sur les à-pics
      const k = 0.88 + 0.12 * ny; C[v * 3] = lin(c[0] * k); C[v * 3 + 1] = lin(c[1] * k); C[v * 3 + 2] = lin(c[2] * k);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const mm = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); mm.userData.noLift = true; parent.add(mm);
  }

  const SCN = { N, ds, pt, ptf, hh, E, lat0, tierD, tierH, standTiers, M, UP, strip, outerH, LX, LZ, level: LEVEL, crowd };
  const pitZ = pitFootprint();
  const zone0 = Track.bridge ? (x, z) => Track.bridgeZone(x, z, 6) || (!!pitZ && pitZ(x, z)) : pitZ;
  const zoneR = RAILS ? (x, z) => Barriers.inRunoff(x, z) || (!!zone0 && zone0(x, z)) : zone0, RZ = Tribunes.reserved;
  GeoBuilder.zone = Tribunes.count() ? (x, z) => RZ(x, z) || (!!zoneR && zoneR(x, z)) : zoneR;          // ni sur les places réservées par les tribunes (pylône, passerelle, fête foraine)          // ni dans les dégagements des rambardes variables          // rien du décor (commun ou du lieu) dans les stands, ni sous le pont
  try { buildScenery(B, SCN, parent); if (typeof buildTheme === 'function') buildTheme(B, SCN, parent); } finally { GeoBuilder.zone = null; }          // décor commun, puis celui du lieu                // bandes de gomme, grillage, toits, arbres, panneaux, piles de pneus
  Paille.flush(parent);          // bottes de paille des rambardes, des stands et du lieu
  Paysage.mountains(MOUNTS); const scape = Paysage.prepare(B, SCN, parent);          // finitions 5 : la carte des places libres autour de la piste, une fois tout le décor posé
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const chunks = B.buildChunks(320), world = new THREE.Group();
  for (const g of chunks) world.add(new THREE.Mesh(g, mat));
  Cones.build(world);                                                                                           // cônes posés par le décor du lieu : ils se renversent                                                   // tuiles : seules celles qui sont à l'écran sont dessinées
  parent.add(world);

  // sol, lac de l'infield, bannière du portique
  /* refonte R15 : sol découpé en 16 × 16 (avant : deux triangles de 9 km) ; un triangle aussi grand, coupé par le plan proche, perdait en précision
     de profondeur sur certains pilotes graphiques (rendu logiciel, vieux mobiles) et le sol passait par-dessus la piste en Ultra bas */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 16, 16), new THREE.MeshLambertMaterial({ color: PAL.ground || 0x3a9b57 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = Track.def.terrain ? -1.6 : -0.4; parent.add(ground);
  if (scape) Paysage.tintGround(ground);
  if (Track.def.terrain && typeof buildTerrain === 'function') { buildTerrain(parent, LEVEL); trouerSol(ground); }          // sol en relief autour de la piste (OVALIA 3)   // bien sous la piste : pas de z-fighting
  if (Track.lieuId !== 'roval' && !Track.def.noLake && Track.lieuId !== 'road') {                                                       // lac de l'infield, proportionné à la piste
    Decors.lac(parent, LEVEL);          // 05pb-decors.js
  }
  if (scape) { Paysage.build(parent); Paille.flush(parent); }          // forêts, champs, villages, fermes, routes, parkings, éoliennes (sur le vrai sol : pas de liftWorld)
  void pitArea;

  Night.attach(parent);                                                              // projecteurs de nuit (cachés le jour)
  CROWD_GRP = null; if (crowd.length) parent.add(Foule.build3D(crowd));
  Foule.accessoires(parent, Tribunes.hold); Tribunes.hold = [];          // drapeaux, parapluies
  if (Track.hasRelief || hasTerrain()) liftWorld(parent);                            // relief (ou sol en relief autour d'une piste plate) : le décor suit la hauteur du sol
  Arbres.flush(parent, LEVEL);          // tous les arbres, une fois la hauteur du sol connue
  return { world };
}

/* ciel : dôme dégradé qui suit la caméra (indépendant de la piste) */
function buildSky(scene) {
  const sg = new THREE.SphereGeometry(2600, 24, 14), sc = [];
  const top = rgb(0x4a9be0), hor = rgb(0xcfe9f7);
  const sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) { const t = clamp(sp.getY(i) / 2600, 0, 1); const k = Math.pow(t, 0.6); sc.push(lerp(hor[0], top[0], k), lerp(hor[1], top[1], k), lerp(hor[2], top[2], k)); }
  sg.setAttribute('color', new THREE.BufferAttribute(linArr(sc), 3));
  const sky = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1; scene.add(sky);
  return sky;
}

