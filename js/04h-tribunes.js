'use strict';
/* =====================================================================
   4h. TRIBUNES (audit 8, lot F3, § 2.12) : dix types, choisis selon le genre du lieu
   Avant : la même tribune partout (marches de 1,8 × 1,15 m, contremarche de 45 cm avec un jour de 70 cm au-dessus) ;
   seules la couleur et la forme du toit changeaient avec le circuit. Maintenant, chaque zone de Track.stands reçoit un type :
     couverte (tribune principale : loges vitrées, toit du lieu) · béton (gradins à ciel ouvert, allées, mâts d'éclairage) ·
     tubes (tribune temporaire : planches, échafaudage, bâche) · virage (plus raide, toit à facettes et fermes) ·
     talus (herbe, parasols, couvertures, camping-cars) · étages (deux niveaux, promenoir, bandeau lumineux, écran géant) ·
     fer à cheval (sections de couleur, vomitoires, toit continu, pylônes d'éclairage) · façades (immeubles, balcons, auvents)
   et le lieu peut ajouter : un club au-dessus des stands (04f-pits.js), une fête foraine qui tourne, un pylône des positions
   en direct, une passerelle au-dessus de la piste, un écran géant.
   Le recul (lat0 = Track.standLat), les rangs et la longueur viennent du lieu : 02b-lieux.js.
   Emprise : une zone reste entre lat0 + 2,5 et lat0 − t × 1,8 − 6 (l'enveloppe que vérifient standsClear, le paysage, les arbres
   et les drapeaux). Le pylône, la passerelle et la fête foraine réservent leur place : le décor commun et celui du lieu n'y
   posent rien (GeoBuilder.zone, 04-world.js) ; le paysage les voit dans sa grille d'occupation.
   Banc : tools/audit/tribunes.js (catalogue, emprise, coût).
   ===================================================================== */
const Tribunes = (() => {
  const TYPES = ['couverte', 'beton', 'tubes', 'virage', 'talus', 'etages', 'fer', 'facades', 'club', 'foire'];
  const api = { TYPES, last: null, dbg: null, debug: false, anim: null, spots: {}, runs: [], def: null };
  const BOX = new THREE.BoxGeometry(1, 1, 1), PYR = new THREE.ConeGeometry(0.5, 1, 4), CANOPY = new THREE.ConeGeometry(0.5, 1, 12), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), YV = new THREE.Vector3(0, 1, 0), DV = new THREE.Vector3();
  const sh = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
  const RES = [];          // places réservées (pylône, passerelle, fête foraine) : [cx, cz, cos, sin, demi-longueur, demi-largeur, rayon]
  let EY = null, EL = null;          // bord haut de chaque échantillon (drapeaux, 15zc-decor.js)

  /* type de chaque zone : la principale et les autres, selon le genre ; une zone qui tourne de plus de 0,5 rad est « en virage » */
  function plan() {
    const g = Track.lieu.genre, f = {}, zones = [], id0 = [...String(Track.lieuId)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);          // la tribune principale change d'un circuit routier à l'autre
    const turn = (a, b) => { Track.frame(a, f); const t0 = f.th; Track.frame(b, f); let dt = f.th - t0; while (dt > Math.PI) dt -= TAU; while (dt < -Math.PI) dt += TAU; return Math.abs(dt) > 0.5; };
    for (const [a, b, t, princ] of Track.stands || []) {
      const main = !!princ, cor = !main && turn(a, b);
      const h = (id0 * 2654435761 >>> 0) % 3, ty = { routier: main ? ['couverte', 'etages', 'virage'][h] : cor ? 'virage' : Track.total > 4000 ? 'etages' : 'beton', campagne: main ? 'couverte' : 'talus', speedway: main ? 'etages' : cor ? 'virage' : 'beton',
        ovale: main ? 'fer' : 'beton', terre: main ? 'beton' : 'tubes', foire: main ? 'tubes' : 'beton', rue: main ? 'tubes' : 'facades', kart: main ? 'tubes' : 'talus', rx: main ? 'tubes' : 'talus',
        glace: main ? 'tubes' : 'talus', event: main ? 'tubes' : 'beton', arene: 'fer' }[g];          // § 2.12 : fer à cheval pour les ovales courts, le derby et les arènes
      zones.push({ a, b, t, type: ty, main });
    }
    return { genre: g, zones, extras: [] };
  }

  /* ---- place réservée : rien du décor commun ni du lieu n'y est posé ---- */
  function reserve(cx, cz, yaw, hu, hv) { RES.push([cx, cz, Math.cos(yaw), Math.sin(yaw), hu, hv, Math.hypot(hu, hv)]); }
  function reserved(x, z) {
    for (let k = 0; k < RES.length; k++) { const r = RES[k], dx = x - r[0], dz = z - r[1]; if (dx * dx + dz * dz > r[6] * r[6]) continue;
      if (Math.abs(dx * r[2] - dz * r[3]) <= r[4] && Math.abs(dx * r[3] + dz * r[2]) <= r[5]) return true; }
    return false;
  }
  /* ---- emprise des tribunes, du mur de la piste à leur dos : aucun arbre dedans ni devant (avant : seule la place réservée aux
     accessoires était gardée, et des sapins ou des palmiers poussaient au milieu des gradins) ---- */
  const FOOT = new Set(), IN = new Set(), fkey = (x, z) => Math.floor(x / 2) * 100003 + Math.floor(z / 2);
  function footprint(zones, E, F) {
    const f = {};
    for (const z of zones) for (let s = z.a; s <= z.b; s += 1.5) { Track.frame(Track.wrap(s), f); for (let l = E; l > F - z.t * 1.8 - 7.5; l -= 1.5) { const k = fkey(f.x + f.lx * l, f.z + f.lz * l); FOOT.add(k); if (l < F) IN.add(k); } }
  }
  const dedans = (x, z) => IN.has(fkey(x, z));          // dans les gradins eux-mêmes
  /* un arbre de rayon r tient-il ici sans toucher une tribune ? */
  function treeOk(x, z, r) {
    if (!FOOT.size) return true; const q = Math.ceil(r / 2);
    for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) if (a * a + b * b <= (q + 0.5) * (q + 0.5) && FOOT.has(fkey(x + a * 2, z + b * 2))) { if (api.refus) api.refus.push([x, z, r]); return false; }
    return true;
  }
  /* banc : triangles et sommets construits, par étiquette */
  function rec(B, tag, from) { const D = api.dbg; if (!D) return; for (let q = from; q < B.p.length; q += 9) { for (let k = 0; k < 9; k++) D.pos.push(B.p[q + k]); D.tag.push(tag); } }
  function recMesh(m, tag) {
    const D = api.dbg; if (!D) return; m.updateMatrixWorld(true); const g = m.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, v = new THREE.Vector3();
    for (let k = 0; k < n; k++) { v.fromBufferAttribute(p, ix ? ix.getX(k) : k).applyMatrix4(m.matrixWorld); D.pos.push(v.x, v.y, v.z); if (k % 3 === 2) D.tag.push(tag); }
  }

  /* ---- tableaux en direct (pylône des positions, écran géant) : une texture de canevas, redessinée deux fois par seconde ---- */
  function board(w, h, pw, ph) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const tx = srgbTex(new THREE.CanvasTexture(c));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tx })); m.userData.board = { c, g: c.getContext('2d'), tx, key: '' }; Miroir.suivi(c, tx);
    return m;
  }
  function liveData(G) {
    const R = G && G.race, o = (G && G.order) || [];
    if (!R || R.state === 'menu' || !o.length) return { idle: true, key: 'idle' };
    const rows = o.slice(0, 10).map((c) => ({ n: c.num, me: c === G.player, col: c.color, name: c.name || '' }));
    const lap = Math.max(1, Math.min(R.laps || 1, ((o[0] && o[0].lapNo) || 1))), laps = R.laps || 0;
    return { rows, lap, laps, key: rows.map((r) => r.n + (r.me ? '*' : '')).join(',') + '|' + lap };
  }
  const hexC = (c) => '#' + ((c == null ? 0xffffff : c) >>> 0).toString(16).padStart(6, '0').slice(-6);
  function drawTower(b, D) {
    const { g, c } = b, W = c.width, H = c.height; g.fillStyle = '#0b0f18'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffd23f'; g.fillRect(8, 8, W - 16, 74); g.fillStyle = '#0b0f18'; g.font = '900 52px "Arial Black",Impact,Arial,sans-serif'; g.fillText(D.idle ? '—' : String(D.lap), W / 2, 47);
    const rows = D.idle ? [] : D.rows, rh = (H - 100) / 10;
    for (let k = 0; k < 10; k++) {
      const y = 100 + k * rh + rh / 2, r = rows[k];
      g.fillStyle = k & 1 ? '#141a28' : '#10141f'; g.fillRect(8, 100 + k * rh + 3, W - 16, rh - 6);
      if (!r) continue;
      g.fillStyle = hexC(r.col); g.fillRect(10, 100 + k * rh + 8, 10, rh - 16);
      g.fillStyle = r.me ? '#ffd23f' : '#f4f6fa'; g.font = '900 ' + Math.round(rh * 0.62) + 'px "Arial Black",Impact,Arial,sans-serif'; g.fillText(String(r.n), W / 2 + 6, y + 2);
    }
    Miroir.face(c); b.tx.needsUpdate = true;
  }
  function drawScreen(b, D) {
    const { g, c } = b, W = c.width, H = c.height; g.fillStyle = '#081020'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
    g.fillStyle = '#12305a'; g.fillRect(0, 0, W, 54); g.fillStyle = '#ffd23f'; g.textAlign = 'left'; g.font = 'italic 900 34px "Arial Black",Impact,Arial,sans-serif';
    const name = Track.def && Track.def.name ? T(Track.def.name).toUpperCase() : '';
    g.fillText(name.length > 26 ? name.slice(0, 25) + '…' : name, 16, 29);
    if (D.idle) { g.fillStyle = '#f4f6fa'; g.textAlign = 'center'; g.font = '900 64px "Arial Black",Impact,Arial,sans-serif'; g.fillText(CFG.brand ? CFG.brand.name : '', W / 2, 160); Miroir.face(c); b.tx.needsUpdate = true; return; }
    g.textAlign = 'right'; g.fillStyle = '#f4f6fa'; g.font = '900 30px "Arial Black",Impact,Arial,sans-serif'; g.fillText(T('Tour {n}', { n: D.lap + '/' + D.laps }), W - 16, 29);
    for (let k = 0; k < 5 && k < D.rows.length; k++) {
      const r = D.rows[k], y = 80 + k * 34;
      g.fillStyle = k & 1 ? '#0e1a30' : '#0b1526'; g.fillRect(10, y - 15, W - 20, 30);
      g.fillStyle = hexC(r.col); g.fillRect(12, y - 12, 8, 24);
      g.textAlign = 'left'; g.fillStyle = r.me ? '#ffd23f' : '#f4f6fa'; g.font = '900 24px "Arial Black",Impact,Arial,sans-serif'; g.fillText((k + 1) + '   #' + r.n, 30, y + 1);
      g.font = '700 22px Arial,sans-serif'; g.fillText(String(r.name).toUpperCase().slice(0, 22), 190, y + 1);
    }
    Miroir.face(c); b.tx.needsUpdate = true;
  }

  /* ======================================================================================================================
     build : appelé par buildWorld (04-world.js) à la place des anciens gradins. B : décor ; BC : spectateurs en aplats (Moyen,
     Haut) ; crowd : foule en 3D (Hyper) ; S : pt, ptf, lat0, LX, LZ, level… (comme le contexte du décor)
     ====================================================================================================================== */
  function build(B, BC, S, crowd, parent) {
    const P0 = plan(); api.last = P0; api.def = Track.def; api.dbg = api.debug ? { pos: [], tag: [] } : null; api.anim = null; api.spots = {}; api.runs = []; RES.length = 0;
    api._crowd = crowd; api._BC = BC; api.hold = []; api.rnd = []; api.toile = []; BC.skip = () => false;          // BC.skip : la zone interdite se vérifie une fois par spectateur (sinon une moitié de spectateur manquerait, et les suivants seraient décalés)
    const LV = S.level == null ? 2 : S.level, { N, ds, hh, lat0, LX, LZ, E } = S, F = lat0, STY = trackStyle(), UP = [0, 1, 0], DN = [0, -1, 0], PAL = Track.def.pal || {};
    EY = new Float32Array(N); EL = new Float32Array(N);
    FOOT.clear(); IN.clear(); if (LV < 0 || !P0.zones.length) return; footprint(P0.zones, E, F);          // Ultra bas : pas de gradins (comme avant)
    const wrapI = (i) => (i > N ? i - N : i < 0 ? i + N : i);
    /* socle : dans un virage relevé, le haut du mur est à plusieurs mètres du sol (4 à 9 m) ; posés par terre juste derrière, les premiers rangs
       ne voyaient que le talus. Le premier rang part du haut du mur ; tout ce qui est au sol (y = 0) y reste, et le soubassement monte jusqu'au
       socle. Pas pour les talus d'herbe ni les immeubles */
    const BH = new Float32Array(N + 1), up = (i, f, y) => (y <= 0.03 ? y : y + BH[i] + (f ? (BH[Math.min(i + 1, N)] - BH[i]) * f : 0));
    const pt = (i, lat, y) => S.pt(i, lat, up(i, 0, y)), ptf = (i, f, lat, y) => S.ptf(i, f, lat, up(i, f, y));
    const tw = (i) => [LX[i % N], 0, LZ[i % N]], aw = (i) => [-LX[i % N], 0, -LZ[i % N]], yawAt = (i) => Math.atan2(LX[i % N], LZ[i % N]);
    const tang = (i) => { const a = pt(Math.max(0, i - 1), F, 0), b = pt(Math.min(N, i + 1), F, 0), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dx / l, 0, dz / l]; };
    /* pièces de base, entre l'échantillon i et le suivant (elles suivent la courbe de la piste) */
    const flat = (i, la, lb, y, col, h) => B.quad(pt(i, la, y), pt(i, lb, y), pt(i + 1, lb, y), pt(i + 1, la, y), col, h || UP);
    const vert = (i, lat, y0, y1, col, dir) => B.quad(pt(i, lat, y0), pt(i, lat, y1), pt(i + 1, lat, y1), pt(i + 1, lat, y0), col, dir > 0 ? tw(i) : aw(i));
    const vertF = (i, f0, f1, lat, y0, y1, col, dir) => B.quad(ptf(i, f0, lat, y0), ptf(i, f0, lat, y1), ptf(i, f1, lat, y1), ptf(i, f1, lat, y0), col, dir > 0 ? tw(i) : aw(i));
    const slope = (i, la, ya, lb, yb, col, h) => B.quad(pt(i, la, ya), pt(i, lb, yb), pt(i + 1, lb, yb), pt(i + 1, la, ya), col, h || UP);
    const boxW = (x, y, z, sx, sy, sz, yaw, col) => { Q.setFromAxisAngle(YV, yaw); M.compose(V.set(x, y, z), Q, SC.set(sx, sy, sz)); B.addGeo(BOX, M, typeof col === 'function' ? col : () => col, 0); };
    const boxL = (i, f, lat, y, along, h, across, col) => { const p = S.ptf(i, f, lat, 0), b = up(i, f, 1) - 1, sol = b > 0 && y - h / 2 <= 0.06; boxW(p[0], y + p[1] + (sol ? b / 2 : b), p[2], along, sol ? h + b : h, across, yawAt(i), col); };          // y : centre ; un poteau posé au sol s'allonge du socle
    const beam = (a, b, w, col) => { DV.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = DV.length(); if (l < 0.01) return; Q.setFromUnitVectors(YV, DV.normalize()); M.compose(V.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, SC.set(w, l, w)); B.addGeo(BOX, M, () => col, 0); };
    /* pignon : colonnes [devant, derrière, haut, bas devant, bas derrière] dans le plan de l'échantillon i ; dir −1 au début d'une zone, +1 à la fin */
    const cap = (i, cols, dir, col) => { const t = tang(i), h = [t[0] * dir, 0, t[2] * dir]; for (const [la, lb, yt, ya, yb] of cols) B.quad(pt(i, la, ya || 0), pt(i, la, yt), pt(i, lb, yt), pt(i, lb, yb == null ? ya || 0 : yb), col, h); };
    const stairCols = (f0, D, H, n, yB, low) => { const out = []; for (let t = 0; t < n; t++) { const la = f0 - t * D, lb = la - D; out.push([la, lb, (yB || 0) + (t + 1) * H, low ? low(la) : yB || 0, low ? low(lb) : yB || 0]); } return out; };
    /* spectateurs : un par appel (foule 3D en Hyper ; aplats en Moyen : torse et tête, en Haut : avec deux bras ; en Bas : une frise peinte).
       Ils s'assoient, se lèvent et s'agitent dans js/06d-public.js ; air : tribune sans toit (parapluies sous la pluie) */
    let air = false; const HABITS = Foule.tenue().col.map(rgb);
    const one = (i, f, lat, y, hk, face) => {
      if (LV < 1) return; const q = ptf(i, f, lat, y); if (GeoBuilder.zone && GeoBuilder.zone(q[0], q[2])) return;
      if (LV >= 2) api.hold.push(q[0], q[1], q[2], yawAt(i) + (face ? Math.PI : 0), hk, air ? 1 : 0);
      if (LV >= 3) { crowd.push(q[0], q[1], q[2], yawAt(i) + (face ? Math.PI : 0), hk); return; }
      api.rnd.push(Foule.alea(hk)); const tt = face ? aw(i) : tw(i), w = (0.19 + hk * 0.05) / ds, hw = 0.1 / ds, yt = y + 0.44 + hk * 0.06;
      BC.quad(ptf(i, f - w, lat, y), ptf(i, f - w, lat, yt), ptf(i, f + w, lat, yt), ptf(i, f + w, lat, y), HABITS[(hk * 977 | 0) % HABITS.length], tt);
      BC.quad(ptf(i, f - hw, lat, yt + 0.03), ptf(i, f - hw, lat, yt + 0.25), ptf(i, f + hw, lat, yt + 0.25), ptf(i, f + hw, lat, yt + 0.03), CROWD_SKIN[(hk * 331 | 0) % 3], tt);
      if (LV >= 2) for (const s of [-1, 1]) BC.tri(ptf(i, f + s * w * 0.75, lat + 0.03, yt - 0.02), ptf(i, f + s * w * 1.05, lat + 0.03, yt - 0.1), ptf(i, f + s * w * 1.5, lat + 0.06, y + 0.86 + hk * 0.06), HABITS[(hk * 977 | 0) % HABITS.length], tt);          // main levée ; baissée au repos
    };
    /* une rangée : 2 places par échantillon en Hyper (12 % vides), 4 en Haut, 3 en Moyen (16 % vides), comme avant */
    const people = (i, lat, y, salt) => {
      if (LV === 0) { const a = pt(i, lat, y - 0.05), b = pt(i + 1, lat, y - 0.05); if (!(GeoBuilder.zone && GeoBuilder.zone(a[0], a[2]))) api.toile.push(a[0], a[1], a[2], a[0], a[1] + 0.95, a[2], b[0], b[1] + 0.95, b[2], b[0], b[1], b[2], hash2(i, salt)); return; }          // frise peinte (Foule.frise)
      if (LV >= 3) { for (let k = 0; k < 2; k++) { const hk = hash2(i * 2 + k, salt); if (hk >= 0.12) one(i, (k + 0.5) / 2, lat, y, hk); } return; }
      const nk = LV === 2 ? 4 : LV === 1 ? 3 : 0;
      for (let k = 0; k < nk; k++) { const hk = hash2(i * 4 + k, salt); if (hk < 0.16) continue; one(i, (k + 0.5 + (hash2(i * 4 + k, salt + 4) - 0.5) * 0.3) / nk, lat, y, hk); }
    };
    /* gradins : contremarche pleine jusqu'au rang suivant (avant : 45 cm, et un jour de 70 cm où l'on voyait à travers), marche,
       banc au fond de la marche (Haut et au-delà), spectateurs assis devant leur banc */
    const rows = (i, o) => {
      const { D, H, n } = o, f0 = o.F == null ? F : o.F, yB = o.yB || 0;
      for (let t = 0; t < n; t++) {
        const la = f0 - t * D, lb = la - D, y0 = yB + t * H, y1 = y0 + H, c = o.col(t, i);
        vert(i, la, t ? y0 : yB - (o.foot || 0), y1, c[0], 1);
        flat(i, la, lb, y1, c[1]);
        if (o.skip && o.skip(t)) continue;
        if (o.bench && LV >= 2) { flat(i, lb + 0.62, lb + 0.1, y1 + 0.42, c[2]); vert(i, lb + 0.62, y1, y1 + 0.42, sh(c[2], 0.8), 1); }
        if (o.people !== false) people(i, lb + (o.bench && LV >= 2 ? 0.48 : 0.7), y1 + (o.bench && LV >= 2 ? 0.42 : 0.02), t * 3 + 5);          // assis sur le banc (avant : posés par terre, devant)
      }
    };
    /* toit du lieu (repris de 04c-scenery.js) : 0 auvent incliné · 1 auvent courbe · 2 toit ondulé ; piliers tous les 8 échantillons */
    const ROOF = rgb(STY.roof), ROOF2 = ROOF.map((v) => v * 0.82), UNDER = rgb(0xd8dde6), PIL = rgb(0x8a92a3), RK = STY.roof3;
    /* dessous du toit : tôle claire (avant : presque noir, le toit ondulé avait l'air d'un drap noir au-dessus du public) */
    const wave = (i) => (RK === 2 ? 0.2 * (1 + Math.sin(i * 0.8)) : 0);
    const roofSTY = (i, la, lb, yf, yb) => {
      const w0 = wave(i), w1 = wave(i + 1), rc = RK === 2 && ((i >> 1) & 1) ? ROOF2 : ROOF;
      if (RK === 1) {
        const lm = la + (lb - la) * 0.35, ym = yf + 1.5;
        B.quad(pt(i, la, yf + 0.9), pt(i, lm, ym), pt(i + 1, lm, ym), pt(i + 1, la, yf + 0.9), ROOF, UP); B.quad(pt(i, lm, ym), pt(i, lb, yb), pt(i + 1, lb, yb), pt(i + 1, lm, ym), ROOF2, UP);
        B.quad(pt(i, la, yf + 0.75), pt(i + 1, la, yf + 0.75), pt(i + 1, lm, ym - 0.15), pt(i, lm, ym - 0.15), UNDER, DN); B.quad(pt(i, lm, ym - 0.15), pt(i + 1, lm, ym - 0.15), pt(i + 1, lb, yb - 0.15), pt(i, lb, yb - 0.15), UNDER, DN);
      } else {
        B.quad(pt(i, la, yf + w0), pt(i, lb, yb + w0 * 0.4), pt(i + 1, lb, yb + w1 * 0.4), pt(i + 1, la, yf + w1), rc, UP);
        B.quad(pt(i, la, yf - 0.15 + w0), pt(i + 1, la, yf - 0.15 + w1), pt(i + 1, lb, yb - 0.15 + w1 * 0.4), pt(i, lb, yb - 0.15 + w0 * 0.4), UNDER, DN);
      }
      if (i % 8 === 0) { const ph = yf + (RK === 1 ? 0.75 : w0); boxL(i, 0, la, ph / 2, 0.4, ph, 0.4, PIL); }
      return RK === 2 ? yb + w0 * 0.4 : yb;
    };
    const TOIT = -(Track.HW + 4.2);          // le bord d'un toit ne s'avance pas à moins de 4 m de la piste
    const S0 = rgb(STY.seat[0]), S1 = rgb(STY.seat[1]), BACKW = rgb(STY.back), CONC = rgb(0x9aa0a8), RAIL = rgb(0x6c7380), LAMP = rgb(0xfff4d0), HEAD = rgb(0x2b2f36), YEL = rgb(0xf2c230), WH = rgb(0xf2f4f7);
    const ACC = [rgb(STY.inner[1]), rgb(0x2f6fd6), rgb(0xf2c230), rgb(0xd62839), rgb(0x2e9e55)];

    /* ---- les huit types de zone (r : une suite d'échantillons de la même zone) ---- */
    const each = (r, fn) => { for (let j = 0; j < r.n; j++) fn((r.i0 + j) % N, j); };
    const ends = (r, cols, col) => { if (!r.prevSame) cap(r.i0, cols, -1, col); if (!r.nextSame) cap(wrapI(r.i0 + r.n), cols, 1, col); };
    const TY = {
      couverte(r) {          // tribune principale : loges vitrées derrière le dernier rang, toit du lieu, mur du fond
        const D = 1.8, H = 1.15, n = r.nT, top = n * H, lg = F - n * D, back = lg - (LV >= 1 ? 2.6 : 0.4), yf = top + 4.0, yb = yf + 1.3, GL = rgb(0x5d8db5), GL2 = rgb(0x8fb6d6), MUL = rgb(0x2b3245);
        each(r, (i) => {
          const sec = ((i / 14) | 0) % 7 === 3 ? 1.3 : 1;
          rows(i, { D, H, n, bench: true, col: (t) => [sh(t & 1 ? S1 : S0, 0.78), sh(t & 1 ? S0 : S1, sec), sh(t & 1 ? S1 : S0, sec * 1.15)] });
          if (LV >= 1) { flat(i, lg, back, top, CONC); vert(i, lg, top, top + 2.05, GL, 1); vert(i, lg, top + 2.05, top + 2.6, GL2, 1); if (LV >= 2) vertF(i, 0, 0.05, lg + 0.02, top, top + 2.6, MUL, 1); }
          vert(i, back, 0, yb, BACKW, -1); if (LV < 1) vert(i, back + 0.02, top, yb, sh(BACKW, 1.2), 1);
          EY[i] = roofSTY(i, Math.min(F + 2.5, TOIT), back - 0.3, yf, yb); EL[i] = back - 0.3;
        });
        ends(r, stairCols(F, D, H, n).concat(LV >= 1 ? [[lg, back, top + 2.6]] : []), CONC);
        return { D, H, top, back, front: F, roof: yb };
      },
      beton(r) {          // gradins de béton à ciel ouvert : allées à nez jaune, parapet à panneaux, garde-corps, mâts d'éclairage
        const D = 1.8, H = 1.0, n = r.nT, top = n * H, back = F - n * D - 0.3, CR = rgb(0x9ea3aa), CT = rgb(0xb9bdc3), CT2 = rgb(0xafb3b9), CB = rgb(0x8b9098);
        each(r, (i, j) => {
          const aisle = j % 8 === 4;
          rows(i, { D, H, n, bench: !aisle, people: !aisle, col: (t) => [CR, aisle ? sh(CT, 1.06) : t & 1 ? CT : CT2, t & 1 ? S1 : S0] });
          if (aisle && LV >= 1) for (let t = 0; t < n; t++) flat(i, F - t * D, F - t * D - 0.14, (t + 1) * H + 0.012, YEL);
          const pan = (i % 10) < 4 ? SPONSOR[(((i / 10) | 0) + STY.pan) % SPONSOR.length] : CB;
          vert(i, F + 0.25, 0, H + 0.95, pan, 1); vert(i, F + 0.05, H, H + 0.95, CB, -1); flat(i, F + 0.25, F + 0.05, H + 0.95, CB);
          vert(i, back, 0, top + 0.3, CB, -1); vert(i, back + 0.02, top, top + 0.3, CB, 1);
          if (LV >= 1) { for (const y of [top + 0.55, top + 1.05]) { vert(i, back + 0.12, y, y + 0.07, RAIL, 1); vert(i, back + 0.12, y, y + 0.07, RAIL, -1); } if (j % 2 === 0) boxL(i, 0, back + 0.12, top + 0.55, 0.06, 1.1, 0.06, RAIL); }
          if (LV >= 1 && j % 24 === 12) { const hp = top + 13; boxL(i, 0.5, back - 1.0, hp / 2, 0.5, hp, 0.5, RAIL); boxL(i, 0.5, back - 0.7, hp + 0.7, 3.4, 1.5, 0.7, HEAD); boxL(i, 0.5, back - 0.33, hp + 0.7, 3.0, 1.1, 0.06, LAMP); }
          if (LV >= 2 && j % 4 === 0) boxL(i, 0, back - 0.2, (top + 0.3) / 2, 0.35, top + 0.3, 0.4, sh(CB, 0.9));
          EL[i] = back + 0.12; EY[i] = top + 1.1;
        });
        ends(r, stairCols(F, D, H, n), CB);
        return { D, H, top, back, front: F };
      },
      tubes(r) {          // tribune temporaire : planches d'aluminium, sièges, contremarches sombres, dessous en échafaudage, bâche publicitaire
        const D = 1.6, H = 1.0, n = r.nT, top = n * H, back = F - n * D - 0.2, low = (lat) => clamp((F - lat) / (n * D), 0, 1) * (top - H) + 0.02;
        const AL = rgb(0xc3c8cf), AL2 = rgb(0xb3b8c0), DK = rgb(0x2a2e36), TUBE = rgb(0x9aa1ab), SOF = rgb(0x3a3f48), SC4 = [S0, ACC[0], ACC[1], ACC[2]];
        each(r, (i, j) => {
          const ban = SPONSOR[(((i / 8) | 0) + STY.pan) % SPONSOR.length], sc = SC4[((i / 12) | 0) % SC4.length];
          rows(i, { D, H, n, bench: true, col: (t) => [t ? DK : ban, t & 1 ? AL : AL2, sc] });
          slope(i, F, 0.02, back, top - H, SOF, [-LX[i], -1, -LZ[i]]);
          if (LV >= 1) { vert(i, F + 0.05, H + 0.8, H + 0.88, TUBE, 1); vert(i, F + 0.05, H + 0.8, H + 0.88, TUBE, -1); if (j % 2 === 0) boxL(i, 0, F + 0.05, H + 0.44, 0.05, 0.88, 0.05, TUBE);
            vert(i, back - 0.02, top - 1.4, top + 1.3, ban, -1); vert(i, back, top, top + 1.3, sh(ban, 0.8), 1); }
          if (LV >= 1 && j % 2 === 0) { boxL(i, 0, back + 0.1, (top + 1.3) / 2, 0.1, top + 1.3, 0.1, TUBE); const lm = F - n * D * 0.5; boxL(i, 0, lm, low(lm) / 2, 0.1, low(lm), 0.1, TUBE); }
          if (LV >= 2) { for (const y of [0.3, 0.62]) { vert(i, back + 0.14, (top - 1.4) * y, (top - 1.4) * y + 0.07, TUBE, 1); vert(i, back + 0.14, (top - 1.4) * y, (top - 1.4) * y + 0.07, TUBE, -1); }
            if (j % 2 === 0 && j + 2 <= r.n) beam(pt(i, back + 0.14, 0.1), pt(wrapI(i + 2), back + 0.14, (top - 1.4) * 0.9), 0.07, TUBE); }
          EL[i] = back; EY[i] = top + 1.3;
        });
        ends(r, stairCols(F, D, H, n, 0, low), DK);
        return { D, H, top, back, front: F };
      },
      virage(r) {          // tribune de virage : plus raide, sections de couleur, toit à facettes et fermes, façade arrière nervurée
        const D = 1.6, H = 1.3, n = r.nT, top = n * H, back = F - n * D - 0.4, yf = top + 3.4, yb = yf + 0.9, fr = Math.min(F + 1.8, TOIT), FAS = sh(ROOF, 0.75), BW2 = sh(BACKW, 0.8);
        const fin = (i) => { const t = tang(i), a = pt(i, fr, yf), b = pt(i, back - 0.2, yb), c = pt(i, back - 0.2, yb + 2.4); B.tri(a, b, c, HEAD, t); B.tri(a, b, c, HEAD, [-t[0], 0, -t[2]]); };
        each(r, (i, j) => {
          const sc = [S0, ACC[0], ACC[1]][((j / 10) | 0) % 3];
          rows(i, { D, H, n, bench: true, col: (t) => [sh(sc, 0.62), sh(sc, t & 1 ? 0.9 : 1), sh(sc, 1.15)] });
          vert(i, back, 0, yb, BACKW, -1); vert(i, back + 0.02, top, yb, sh(BACKW, 1.2), 1);
          if (LV >= 2 && j % 2 === 0) boxL(i, 0, back - 0.25, yb / 2, 0.45, yb, 0.5, BW2);
          if (j % 3 === 0) { const i3 = wrapI(i + Math.min(3, r.n - j));
            B.quad(pt(i, fr, yf), pt(i, back - 0.2, yb), pt(i3, back - 0.2, yb), pt(i3, fr, yf), ROOF, UP); B.quad(pt(i, fr, yf - 0.2), pt(i3, fr, yf - 0.2), pt(i3, back - 0.2, yb - 0.2), pt(i, back - 0.2, yb - 0.2), UNDER, DN);
            B.quad(pt(i, fr, yf - 0.55), pt(i, fr, yf), pt(i3, fr, yf), pt(i3, fr, yf - 0.55), FAS, tw(i));
            if (LV >= 1) fin(i); }
          EL[i] = back - 0.2; EY[i] = yb;
        });
        if (LV >= 1) fin(wrapI(r.i0 + r.n));
        ends(r, stairCols(F, D, H, n), BACKW);
        return { D, H, top, back, front: F, roof: yb };
      },
      talus(r) {          // talus d'herbe (de neige au Lac Gelé) : spectateurs assis, couvertures, parasols, camping-cars et tentes en haut
        const n = r.nT, Dk = 0.7 * n * 1.8, Ht = 0.42 * Dk, t0 = F - Dk, t1 = t0 - 4, back = t1 - Ht, snow = Track.def.surface === 'ice' || PAL.trees === 'snow';
        const G1 = snow ? rgb(0xeef2f6) : rgb(PAL.grass ? PAL.grass[0] : 0x3aa25b), G2 = snow ? rgb(0xe4e9ef) : rgb(PAL.grass ? PAL.grass[1] : 0x349655), FEN = rgb(0x8a6a48), camp = !snow && ['campagne', 'rx', 'kart'].includes(P0.genre);
        const k = (jb) => Math.min(1, jb / 3, (r.n - jb) / 3), hAt = (lat, h) => (lat >= F ? 0 : lat >= t0 ? (F - lat) / Dk * h : lat >= t1 ? h : Math.max(0, (lat - back) / Ht) * h);
        const BLK = [rgb(0xd62839), rgb(0x2f6fd6), rgb(0xf2c230), rgb(0xf4f4f4), rgb(0x2e9e55)];
        each(r, (i, j) => {
          const h0 = Ht * k(j), h1 = Ht * k(j + 1), hm = (h0 + h1) / 2, c = ((i / 6) | 0) & 1 ? G1 : G2;
          B.quad(pt(i, F, 0), pt(i, t0, h0), pt(i + 1, t0, h1), pt(i + 1, F, 0), c, UP);
          B.quad(pt(i, t0, h0), pt(i, t1, h0), pt(i + 1, t1, h1), pt(i + 1, t0, h1), sh(c, 1.05), UP);
          B.quad(pt(i, t1, h0), pt(i, back, 0), pt(i + 1, back, 0), pt(i + 1, t1, h1), sh(c, 0.85), UP);
          if (LV >= 1) { vert(i, F + 1, 0.85, 0.95, FEN, 1); vert(i, F + 1, 0.85, 0.95, FEN, -1); if (j % 2 === 0) boxL(i, 0, F + 1, 0.5, 0.08, 1.0, 0.08, FEN); }
          if (hm > 0.3) for (const [fl, salt] of [[0.3, 11], [0.62, 13]]) { const lat = F - Dk * fl; people(i, lat, hAt(lat, hm) - (LV >= 3 ? 0.05 : 0.1), salt); }
          if (LV >= 2 && hm > 0.5 && hash2(i, 95) < 0.25) { const la = F - Dk * (0.2 + 0.5 * hash2(i, 96)), lb = la - 1.3, cb = BLK[(hash2(i, 97) * 5) | 0];
            B.quad(ptf(i, 0.2, la, hAt(la, hm) + 0.03), ptf(i, 0.2, lb, hAt(lb, hm) + 0.03), ptf(i, 0.75, lb, hAt(lb, hm) + 0.03), ptf(i, 0.75, la, hAt(la, hm) + 0.03), cb, UP); }
          if (LV >= 2 && hm > 0.5 && hash2(i, 91) < 0.16) { const la = F - Dk * (0.3 + 0.4 * hash2(i, 93)), y = hAt(la, hm), p = ptf(i, 0.5, la, y), ca = BLK[(hash2(i, 94) * 5) | 0];
            boxW(p[0], y + 1.1, p[2], 0.05, 2.2, 0.05, 0, RAIL); Q.identity(); M.compose(V.set(p[0], y + 2.25, p[2]), Q, SC.set(2.3, 0.55, 2.3));
            B.addGeo(CANOPY, M, (cx, cy, cz) => ((((Math.atan2(cz - p[2], cx - p[0]) + Math.PI) / TAU * 8) | 0) & 1 ? ca : WH), 0); }
          if (camp && LV >= 1 && j % 3 === 1 && k(j) >= 1 && hash2(i, 98) < 0.4) { const lm = t0 - 2;
            if (hash2(i, 99) < 0.55) { boxL(i, 0.5, lm, h0 + 1.3, 5.8, 2.5, 2.2, WH); boxL(i, 0.5, lm, h0 + 1.0, 5.85, 0.25, 2.25, BLK[(hash2(i, 100) * 3) | 0]); boxL(i, 0.5, lm + 1.11, h0 + 1.75, 3.6, 0.6, 0.02, rgb(0x2c3e55)); }
            else { const p = ptf(i, 0.5, lm, h0); Q.setFromAxisAngle(YV, yawAt(i) + Math.PI / 4); M.compose(V.set(p[0], h0 + 0.9, p[2]), Q, SC.set(2.6, 1.8, 2.6)); B.addGeo(PYR, M, () => BLK[(hash2(i, 101) * 5) | 0], 0); } }
          EL[i] = t0 - 2; EY[i] = hm > 1 ? h0 : 0;
        });
        return { top: Ht, back, front: F };
      },
      etages(r) {          // deux niveaux : tribune basse, promenoir et buvettes, tribune haute en porte-à-faux (bandeau lumineux), toit
        const D = 1.8, H = 1.15, n = r.nT, nL = Math.ceil(n / 2), nU = n - nL + 2, yC = nL * H, yU = yC + 3.4, Fu = F - (nL - 2) * D, back = F - n * D - 0.4, topU = yU + nU * H, yf = topU + 3.4, yb = yf + 1.0;
        const SOF = rgb(0x2b3040), LED = [rgb(0x34e2ff), rgb(0xf4f6fa)], KIO = rgb(0xffc65a);
        each(r, (i, j) => {
          const sec = ((i / 14) | 0) % 6 === 2 ? 1.25 : 1;
          rows(i, { D, H, n: nL, bench: true, col: (t) => [sh(t & 1 ? S1 : S0, 0.78), sh(t & 1 ? S0 : S1, sec), sh(t & 1 ? S1 : S0, 1.15)] });
          flat(i, F - nL * D, back, yC, CONC); vert(i, back + 0.02, yC, yU, sh(BACKW, 1.25), 1);
          if (LV >= 2 && j % 4 === 1) vertF(i, 0.15, 0.85, back + 0.05, yC + 0.3, yC + 2.4, KIO, 1);
          flat(i, Fu, back, yU, SOF, DN);
          rows(i, { F: Fu, yB: yU, D, H, n: nU, bench: true, foot: 1.0, col: (t) => [t ? sh(t & 1 ? S1 : S0, 0.78) : LED[(j >> 1) & 1], sh(t & 1 ? S0 : S1, sec), sh(t & 1 ? S1 : S0, 1.15)] });
          vert(i, back, 0, yb, BACKW, -1);
          B.quad(pt(i, Fu + 1.5, yf), pt(i, back - 0.3, yb), pt(i + 1, back - 0.3, yb), pt(i + 1, Fu + 1.5, yf), ROOF, UP); B.quad(pt(i, Fu + 1.5, yf - 0.15), pt(i + 1, Fu + 1.5, yf - 0.15), pt(i + 1, back - 0.3, yb - 0.15), pt(i, back - 0.3, yb - 0.15), UNDER, DN);
          vert(i, Fu + 1.5, yf - 0.6, yf, sh(ROOF, 0.75), 1);
          if (i % 8 === 0) boxL(i, 0, back - 0.5, yb / 2, 0.5, yb, 0.5, PIL);
          EL[i] = back - 0.3; EY[i] = yb;
        });
        ends(r, stairCols(F, D, H, nL).concat([[F - nL * D, back, yU]], stairCols(Fu, D, H, nU, yU)), CONC);
        return { D, H, top: topU, back, front: F, roof: yb, yf, Fu };
      },
      fer(r) {          // fer à cheval : sections de couleur, vomitoires, toit continu à bandeau, colonnes au fond
        const D = 1.8, H = 1.15, n = r.nT, top = n * H, back = F - n * D - 0.6, yf = top + 4.4, yb = yf + 0.8, fr = Math.min(F + 2.2, TOIT), VOM = rgb(0x15181f), FAS = rgb(STY.inner[1]);
        const SECT = [S0, S1, sh(ACC[0], 0.85)];
        each(r, (i, j) => {
          const sc = SECT[((i / 12) | 0) % 3], vom = i % 12 === 6 && n >= 7, dark = (t) => vom && (t === 3 || t === 4);
          rows(i, { D, H, n, bench: true, skip: dark, col: (t) => (dark(t) ? [VOM, VOM, VOM] : [sh(sc, 0.7), sh(sc, t & 1 ? 0.92 : 1), sh(sc, 1.18)]) });
          vert(i, back, 0, yb, BACKW, -1); vert(i, back + 0.02, top, yb - 0.3, sh(BACKW, 1.2), 1);
          B.quad(pt(i, fr, yf), pt(i, back - 0.3, yb), pt(i + 1, back - 0.3, yb), pt(i + 1, fr, yf), ROOF, UP); B.quad(pt(i, fr, yf - 0.15), pt(i + 1, fr, yf - 0.15), pt(i + 1, back - 0.3, yb - 0.15), pt(i, back - 0.3, yb - 0.15), UNDER, DN);
          vert(i, fr, yf - 1.0, yf + 0.1, FAS, 1);
          if (LV >= 1 && j % 8 === 0) boxL(i, 0, back - 0.4, yb / 2, 0.5, yb, 0.5, PIL);
          EL[i] = back - 0.3; EY[i] = yb;
        });
        if (LV >= 1) for (const [has, i] of [[!r.prevSame, r.i0], [!r.nextSame, (r.i0 + r.n - 1) % N]]) if (has) {          // pylônes d'éclairage aux deux bouts du fer à cheval
          boxL(i, 0.5, back - 3, 16, 1.2, 32, 1.2, RAIL); boxL(i, 0.5, back - 2.6, 32.5, 7, 3.5, 0.8, HEAD); boxL(i, 0.5, back - 2.17, 32.5, 6.4, 3.0, 0.05, LAMP); }
        ends(r, stairCols(F, D, H, n), BACKW);
        return { D, H, top, back, front: F, roof: yb };
      },
      facades(r) {          // rue : immeubles de 2 à 5 étages au-dessus de boutiques, fenêtres, balcons avec du monde, auvents rayés
        const n = r.nT, fr = F + 1.4, back = fr - (n * 1.8 + 1.5), WALLS = [0xd9c9a8, 0xc77b58, 0xe8e0d0, 0x9fb0bf, 0xb8a07a, 0xd6b8a0].map(rgb), WIN = rgb(0x2c3e55), WINL = rgb(0xffd98a), SHOP = rgb(0x4a6a86);
        const AWN = [[0xd62839, 0xf4f4f4], [0x2e9e55, 0xf4f4f4], [0x2f6fd6, 0xf2c230], [0xf07a1e, 0xf4f4f4]].map((a) => a.map(rgb)), BAL = rgb(0x30343b);
        const bl = []; for (let j = 0; j < r.n;) { const w = Math.min(r.n - j, 3 + Math.floor(hash2(r.i0 + j, 101) * 4)), hk = hash2(r.i0 + j, 103), nf = 2 + Math.floor(hk * 4); bl.push({ j, w, nf, Hb: 4.2 + nf * 3.1, wc: WALLS[(hk * 61 | 0) % WALLS.length], aw: AWN[(hk * 37 | 0) % AWN.length] }); j += w; }
        bl.forEach((b, q) => {
          for (let m = 0; m < b.w; m++) {
            const i = (r.i0 + b.j + m) % N;
            vert(i, fr, 0, b.Hb, b.wc, 1); vert(i, back, 0, b.Hb, sh(b.wc, 0.8), -1); flat(i, fr - 0.25, back, b.Hb, sh(b.wc, 0.7));
            vert(i, fr, b.Hb, b.Hb + 0.6, sh(b.wc, 0.92), 1); vert(i, fr - 0.25, b.Hb, b.Hb + 0.6, sh(b.wc, 0.85), -1); flat(i, fr, fr - 0.25, b.Hb + 0.6, sh(b.wc, 0.8));
            vertF(i, 0.08, 0.92, fr + 0.02, 0.4, 3.2, SHOP, 1);
            if (LV >= 1) for (let st = 0; st < 4; st++) B.quad(ptf(i, st / 4, fr, 3.6), ptf(i, (st + 1) / 4, fr, 3.6), ptf(i, (st + 1) / 4, fr + 1.0, 3.0), ptf(i, st / 4, fr + 1.0, 3.0), b.aw[st & 1], [LX[i], 1, LZ[i]]);
            for (let fl = 0; fl < b.nf; fl++) {
              const y0 = 4.2 + fl * 3.1 + 0.7; vertF(i, 0.25, 0.75, fr + 0.02, y0, y0 + 1.6, hash2(i, fl + 7) < 0.12 ? WINL : WIN, 1);
              if (LV >= 1 && hash2(i, fl + 31) < 0.45) { boxL(i, 0.5, fr + 0.5, y0 - 0.62, 1.8, 0.14, 1.0, sh(b.wc, 0.8)); boxL(i, 0.5, fr + 1.0, y0 - 0.12, 1.8, 0.9, 0.05, BAL);
                const hk = hash2(i, fl + 51); if (hk < 0.75) one(i, 0.35 + hk * 0.3, fr + 0.45, y0 - 0.55, hk); }
            }
            EL[i] = fr - 0.15; EY[i] = b.Hb + 0.6;
          }
          const hp = q ? bl[q - 1].Hb : 0, hn = q < bl.length - 1 ? bl[q + 1].Hb : 0, ia = (r.i0 + b.j) % N, ib = wrapI(r.i0 + b.j + b.w);
          if ((q || !r.prevSame) && b.Hb > hp) cap(ia, [[fr, back, b.Hb + 0.6, hp]], -1, sh(b.wc, 0.88));
          if ((q < bl.length - 1 || !r.nextSame) && b.Hb > hn) cap(ib, [[fr, back, b.Hb + 0.6, hn]], 1, sh(b.wc, 0.88));
        });
        return { top: 4.2 + 2 * 3.1, back, front: fr };
      }
    };

    /* ---- entre le mur et le premier rang : une allée de béton (au niveau du socle) quand le public est tout près, sinon une voie de service ---- */
    function allee(runs) {
      const near = F - E > -10.5, C1 = rgb(0x8f949b), C2 = rgb(0x878c93), ROAD = rgb(0x50565f), snow = Track.def.surface === 'ice', dirt = Track.dirt, A = snow ? [rgb(0xe6ecf2), rgb(0xdde4eb)] : dirt ? [rgb(0x94806a), rgb(0x8b7862)] : [C1, C2];
      if (Track.lieuId === 'lawn' || LV < 0) return;
      for (const r of runs) for (let j = 0; j < r.n; j++) {
        const i = (r.i0 + j) % N; if (r.type === 'talus' && near && P0.genre === 'kart') continue;
        const b0 = BH[i], b1 = BH[i + 1], y = 0.05, q = (la, lb, c) => B.quad(S.pt(i, la, b0 + y), S.pt(i, lb, b0 + y), S.pt(i + 1, lb, b1 + y), S.pt(i + 1, la, b1 + y), c, UP);
        if (near) { q(E - 0.05, r.type === 'facades' ? F + 1.4 : F, A[(i >> 2) & 1]); if (b0 + b1 > 0.2) B.quad(S.pt(i, E - 0.05, b0 * 0.85), S.pt(i, E - 0.05, b0 + y), S.pt(i + 1, E - 0.05, b1 + y), S.pt(i + 1, E - 0.05, b1 * 0.85), C2, tw(i)); }
        else q(E - 2.5, E - 7, snow ? A[0] : ROAD);
      }
    }
    /* ---- suites d'échantillons de la même zone (la zone la plus haute qui couvre l'échantillon, comme standTiers) ---- */
    const zi = new Int16Array(N).fill(-1);
    for (let i = 0; i < N; i++) { const s = i * ds; let bt = 0; P0.zones.forEach((z, k) => { if (Track.wrap(s - z.a) <= z.b - z.a && z.t > bt) { bt = z.t; zi[i] = k; } }); }
    const runs = []; let c0 = 0; while (c0 < N && zi[c0] === zi[(c0 - 1 + N) % N]) c0++;
    if (c0 === N) { if (zi[0] >= 0) runs.push({ k: zi[0], i0: 0, n: N }); }
    else for (let c = 0; c < N;) { const i = (c0 + c) % N, k = zi[i]; let n = 1; while (c + n < N && zi[(c0 + c + n) % N] === k) n++; if (k >= 0) runs.push({ k, i0: i, n }); c += n; }
    const key = (k) => (k < 0 ? '' : P0.zones[k].type + P0.zones[k].t);
    for (const r of runs) { const z = P0.zones[r.k]; r.nT = z.t; r.type = z.type; r.prevSame = key(zi[(r.i0 - 1 + N) % N]) === key(r.k) && runs.length > 1; r.nextSame = key(zi[(r.i0 + r.n) % N]) === key(r.k) && runs.length > 1;
      if (runs.length === 1 && r.n === N) r.prevSame = r.nextSame = true; }
    for (const r of runs) if (r.type !== 'talus' && r.type !== 'facades') for (let j = 0; j <= r.n; j++) { const i = wrapI(r.i0 + j); BH[i] = Math.max(0, hh(i, -Track.HW)) * 1.12; if (i === N) BH[0] = BH[N]; else if (!i) BH[N] = BH[0]; }
    allee(runs);
    for (const r of runs) {
      air = r.type === 'beton' || r.type === 'tubes' || r.type === 'talus'; const t0 = B.p.length, pr = TY[r.type](r);
      rec(B, r.type, t0); if (BH[(r.i0 + (r.n >> 1)) % N] > 0) for (let j = 0; j < r.n; j++) { const i = (r.i0 + j) % N; if (EY[i] > 0) EY[i] += BH[i]; }
      const sm = (r.i0 + r.n / 2) * ds; api.runs.push({ type: r.type, a: r.i0 * ds, b: (r.i0 + r.n) * ds, sMid: sm, nT: r.nT, lat: (pr.front + pr.back) / 2, top: pr.top, depth: pr.front - pr.back, prof: pr, socle: BH[(r.i0 + (r.n >> 1)) % N], i0: r.i0, n: r.n, main: P0.zones[r.k].main });
    }

    /* ---- ajouts du lieu ---- */
    const mainRun = api.runs.filter((r) => r.main).sort((a, b) => b.n - a.n)[0], g = P0.genre;
    const PJ = { s: 0, lat: 0 }, pitZ = typeof pitFootprint === 'function' ? pitFootprint() : null;
    const roadGap = (x, z) => { Track.project(x, z, PJ); return Math.abs(PJ.lat) - Track.HW; };
    const lakeAt = (x, z) => { const d = Track.def; if (Track.lieuId === 'roval' || d.noLake || Track.lieuId === 'road') return false; const lr = clamp(Track.R1 * 0.3, 22, 60); return (x / (2.3 * lr)) ** 2 + (z / lr) ** 2 < 1.3; };
    /* place libre : loin de toute piste (m mètres au-delà du bord), hors des stands, hors du lac, hors d'une autre réserve ; carré de demi-côté h */
    const clearAt = (x, z, yaw, hu, hv, m) => { const c = Math.cos(yaw), s = Math.sin(yaw);
      for (let a = -1; a <= 1; a += 0.5) for (let b = -1; b <= 1; b += 0.5) { const px = x + c * a * hu + s * b * hv, pz = z - s * a * hu + c * b * hv; if (roadGap(px, pz) < m || (pitZ && pitZ(px, pz)) || lakeAt(px, pz) || reserved(px, pz)) return false; }
      return true; };
    const add = (tag, fn) => { const t0 = B.p.length; if (fn() === false) { B.p.length = t0; B.c.length = t0; B.m.length = t0 / 3; B.q.length = t0 / 3; if (B.mt) B.mt.length = t0 / 3; return; } rec(B, tag, t0); P0.extras.push(tag); };

    /* pylône des positions en direct, devant la tribune principale (routier, campagne, speedway) */
    if (mainRun && LV >= 1 && ['routier', 'campagne', 'speedway'].includes(g)) add('tour', () => {
      for (const jj of [6, 10, 3, 14]) {
        const i = (mainRun.i0 + Math.min(mainRun.n - 1, jj)) % N, lat = Math.min(E - Math.min(14, Math.max(3.2, Track.standGap * 0.5)), -(Track.HW + 5.5)), p = pt(i, lat, 0), yaw = yawAt(i), Hh = 19;
        if (!clearAt(p[0], p[2], yaw, 2, 1.4, 2.5)) continue;
        boxW(p[0], Hh / 2, p[2], 2.6, Hh, 1.6, yaw, HEAD); boxW(p[0], Hh + 0.25, p[2], 3.0, 0.5, 2.0, yaw, rgb(0xd8dce2)); boxW(p[0], 0.3, p[2], 3.6, 0.6, 2.6, yaw, CONC);
        const m = board(128, 1024, 2.2, 17.2); m.position.set(p[0] + LX[i] * 0.81, Hh / 2 + 0.55, p[2] + LZ[i] * 0.81); m.rotation.y = yaw; parent.add(m); recMesh(m, 'tour');
        const bk = new THREE.Mesh(m.geometry, m.material); bk.position.set(p[0] - LX[i] * 0.81, Hh / 2 + 0.55, p[2] - LZ[i] * 0.81); bk.rotation.y = yaw + Math.PI; parent.add(bk);          // lisible des deux côtés
        reserve(p[0], p[2], yaw, 3, 3); (api.anim = api.anim || { boards: [], t: 0 }).boards.push({ m, draw: drawTower });
        api.spots.tour = { s: i * ds, lat, y: Hh * 0.6 }; return true;
      }
      return false;
    });
    /* écran géant sur le toit de la tribune à étages (speedway) */
    const et = api.runs.find((r) => r.type === 'etages');
    if (et && LV >= 1 && (g === 'speedway' || et.main)) add('ecran', () => {
      const pr = et.prof, i = (et.i0 + Math.max(0, et.n - 12)) % N, lat = (pr.Fu + pr.back) / 2, base = pr.roof + 1.0, p = pt(i, lat, 0), yaw = yawAt(i), t = tang(i);
      for (const e of [-6.5, 6.5]) boxW(p[0] + t[0] * e - LX[i] * 0.8, (pr.yf - 1 + base + 9.6) / 2, p[2] + t[2] * e - LZ[i] * 0.8, 0.6, base + 9.6 - pr.yf + 1, 0.6, yaw, HEAD);
      boxW(p[0] - LX[i] * 0.35, base + 4.8, p[2] - LZ[i] * 0.35, 18.8, 9.8, 0.5, yaw, rgb(0x14171e));
      const m = board(512, 256, 18, 9); m.position.set(p[0] - LX[i] * 0.08, base + 4.8, p[2] - LZ[i] * 0.08); m.rotation.y = yaw; parent.add(m); recMesh(m, 'ecran');
      (api.anim = api.anim || { boards: [], t: 0 }).boards.push({ m, draw: drawScreen }); api.spots.ecran = { s: i * ds, lat, y: base + 4.8 }; return true;
    });
    /* passerelle au-dessus de la piste, sur une ligne droite loin des stands, des tribunes et des croisements (routier, campagne) */
    if (LV >= 1 && ['routier', 'campagne'].includes(g) && Track.def.theme !== 'country' && !Track.def.rails) add('pont', () => {
      const PT = CFG.pit, pitOn = PT.K && !PT.none, pm = (PT.entryS + PT.exitS) / 2, ph = Math.abs(PT.exitS - PT.entryS) / 2 + 60, tunnel = typeof trackTunnel === 'function' ? trackTunnel : () => false, brg = typeof trackBridge === 'function' ? trackBridge : () => false;
      const latO = Track.wallLat - 6, latI = Math.max(Track.infLat, Track.apronLat) + 6, f = {}, deckY = 7.6;
      for (let s = Track.total * 0.18; s < Track.total * 0.95; s += 20) {
        const ss = Track.sSigned ? Track.sSigned(s) : s;
        if (Math.abs(ss) < 120 || (pitOn && Math.abs(Track.wrapDelta(s, pm)) < ph)) continue;
        if (![-28, -14, 0, 14, 28].every((d) => !isFinite(Track.cornerRadius(s + d, 0)) && !tunnel(s + d) && !brg(s + d))) continue;
        if (Track.cross && Track.nearCross(s, 90)) continue;
        if ((Track.stands || []).some(([a, b]) => Track.wrap(s - a + 40) <= b - a + 80)) continue;
        if ((Track.gravel || []).some((gv) => Track.wrap(s - gv[0] + 20) <= gv[1] - gv[0] + 40)) continue;
        Track.frame(s, f); const yaw = Math.atan2(f.lx, f.lz), po = [f.x + f.lx * (latO - 2), f.z + f.lz * (latO - 2)], pi = [f.x + f.lx * (latI + 2), f.z + f.lz * (latI + 2)];
        if (!clearAt(po[0], po[1], yaw, 2.5, 2.5, 4.5) || !clearAt(pi[0], pi[1], yaw, 2.5, 2.5, 4.5)) continue;
        const BRW = rgb(0xd8dce2), STR = rgb(0x5b6270), GLA = rgb(0x7fa6c4), ban = SPONSOR[STY.pan % SPONSOR.length], L = latI - latO + 4, lc = (latO + latI) / 2, cx = f.x + f.lx * lc, cz = f.z + f.lz * lc;
        for (const p of [po, pi]) { boxW(p[0], (deckY + 3.2) / 2, p[1], 4, deckY + 3.2, 4, yaw, BRW); boxW(p[0], deckY + 3.35, p[1], 4.6, 0.3, 4.6, yaw, STR); boxW(p[0] + f.lx * 0.01, deckY * 0.5, p[1] + f.lz * 0.01, 1.0, deckY * 0.9, 4.05, yaw, GLA); }
        boxW(cx, deckY + 0.45, cz, 3.2, 0.9, L, yaw, STR);
        for (const e of [-1.55, 1.55]) { const ex = Math.sin(yaw + Math.PI / 2) * e, ez = Math.cos(yaw + Math.PI / 2) * e; boxW(cx + ex, deckY + 1.55, cz + ez, 0.12, 1.3, L, yaw, ban); }
        boxW(cx, deckY + 3.1, cz, 3.6, 0.2, L, yaw, BRW);
        reserve(po[0], po[1], yaw, 3, 3); reserve(pi[0], pi[1], yaw, 3, 3); api.spots.pont = { s, lat: lc, y: deckY + 1.5 };
        return true;
      }
      return false;
    });
    /* fête foraine derrière la tribune principale : grande roue et carrousel qui tournent, stands rayés, guirlandes (foire) */
    if (mainRun && g === 'foire') add('foire', () => fair(mainRun));

    function fair(run) {
      const pr = run.prof, im = (run.i0 + (run.n >> 1)) % N, f = {}; Track.frame(im * ds, f);
      const yaw = Math.atan2(f.lx, f.lz), tx = Math.cos(yaw), tz = -Math.sin(yaw), lx = f.lx, lz = f.lz;          // t : le long de la piste, l : vers la piste
      let hu = 0; const vc = pr.back - 14 - 26, ox = f.x + lx * vc, oz = f.z + lz * vc;
      for (const h of [52, 40, 30]) if (clearAt(ox, oz, yaw, h, 26, 22)) { hu = h; break; }
      if (!hu) return false;
      const W = (u, v, y) => [ox + tx * u + lx * v, y, oz + tz * u + lz * v], put = (geo, u, v, y, sx, sy, sz, rot, col) => { const p = W(u, v, y); Q.setFromAxisAngle(YV, yaw + (rot || 0)); M.compose(V.set(p[0], p[1], p[2]), Q, SC.set(sx, sy, sz)); B.addGeo(geo, M, typeof col === 'function' ? col : () => col, 0); };
      const PAD = [rgb(0xb9ab8f), rgb(0xb2a488)], CAB = [0xff5a5a, 0x4fa3ff, 0xffd23f, 0x5cd67a, 0xff8fd0, 0xffffff];
      for (let u = -hu; u < hu; u += 8) for (let v = -24; v < 24; v += 8) B.quad(W(u, v, 0.03), W(u + 8, v, 0.03), W(u + 8, v + 8, 0.03), W(u, v + 8, 0.03), PAD[((u + v) / 8) & 1], UP);
      /* grande roue (16 nacelles), dans un plan parallèle à la piste : on la voit de face en passant */
      const R = 13, uW = hu > 40 ? hu * 0.5 : hu * 0.42, hub = 15.2;
      for (const e of [-2.4, 2.4]) for (const d of [-1, 1]) { const a = W(uW + d * 6.5, e * 1.5, 0), b = W(uW, e, hub); beam(a, b, 0.45, rgb(0xe8e8ee)); }
      const WG = new GeoBuilder(), WM = new THREE.Matrix4(), RIM = rgb(0xf2f2f6), SPK = rgb(0xc9ced6);
      for (const z of [-1.1, 1.1]) WG.addGeo(new THREE.TorusGeometry(R, 0.28, 6, 48), WM.makeTranslation(0, 0, z), () => RIM, 0);
      for (let k = 0; k < 12; k++) { const a = k * TAU / 12; WM.compose(V.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0), Q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - Math.PI / 2), SC.set(0.16, R, 2.3)); WG.addGeo(BOX, WM, () => SPK, 0); }
      WG.addGeo(CYL, WM.compose(V.set(0, 0, 0), Q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), SC.set(1.6, 5.4, 1.6)), () => HEAD, 0);
      for (let k = 0; k < 24; k++) { const a = k * TAU / 24; for (const z of [-1.1, 1.1]) WG.addGeo(BOX, WM.compose(V.set(Math.cos(a) * R, Math.sin(a) * R, z), Q.identity(), SC.set(0.42, 0.42, 0.42)), () => [1, 0.85, 0.4], 0); }          // ampoules du cercle
      const wheel = new THREE.Mesh(WG.build(), new THREE.MeshLambertMaterial({ vertexColors: true })), hp = W(uW, 0, hub);
      wheel.position.set(hp[0], hp[1], hp[2]); wheel.rotation.order = 'YXZ'; wheel.rotation.y = yaw; parent.add(wheel); recMesh(wheel, 'foire');
      const GG = new GeoBuilder(); GG.addGeo(BOX, WM.compose(V.set(0, -1.05, 0), Q.identity(), SC.set(1.7, 1.5, 1.6)), () => [1, 1, 1], 1); GG.addGeo(BOX, WM.compose(V.set(0, -0.2, 0), Q.identity(), SC.set(1.9, 0.18, 1.8)), () => [0.85, 0.87, 0.9], 0);
      GG.addGeo(BOX, WM.compose(V.set(0, 0.25, 0), Q.identity(), SC.set(0.08, 0.8, 0.08)), () => [0.6, 0.62, 0.66], 0);
      const gon = new THREE.InstancedMesh(GG.build(), new THREE.MeshLambertMaterial({ vertexColors: true }), 16), Cc = new THREE.Color();
      for (let k = 0; k < 16; k++) gon.setColorAt(k, Cc.setHex(CAB[k % CAB.length]));
      gon.userData.noLift = true; gon.frustumCulled = false; parent.add(gon);
      /* carrousel : socle fixe, plateau tournant (chevaux sur leurs barres, toit rayé) */
      const uC = -uW * 0.9, vC = 4, base = W(uC, vC, 0);
      Q.identity(); M.compose(V.set(base[0], 0.35, base[2]), Q, SC.set(13, 0.7, 13)); B.addGeo(CYL, M, () => rgb(0x8a3b2f), 0);
      const CG = new GeoBuilder(), GOLD = [0.95, 0.8, 0.35], STRP = [rgb(0xd62839), WH];
      CG.addGeo(CYL, WM.compose(V.set(0, 2.1, 0), Q.identity(), SC.set(1.2, 4.2, 1.2)), () => GOLD, 0);
      Q.identity(); CG.addGeo(new THREE.ConeGeometry(6.8, 2.6, 16), WM.compose(V.set(0, 5.4, 0), Q, SC.set(1, 1, 1)), (cx, cy, cz) => STRP[(((Math.atan2(cz, cx) + Math.PI) / TAU * 16) | 0) & 1], 0);
      CG.addGeo(new THREE.CylinderGeometry(6.8, 6.8, 0.7, 16, 1, true), WM.compose(V.set(0, 3.8, 0), Q, SC.set(1, 1, 1)), (cx, cy, cz) => STRP[((((Math.atan2(cz, cx) + Math.PI) / TAU * 16) | 0) + 1) & 1], 0);
      for (let k = 0; k < 12; k++) { const a = k * TAU / 12, x = Math.cos(a) * 4.6, z = Math.sin(a) * 4.6, hy = 1.3 + (k & 1) * 0.5;
        CG.addGeo(BOX, WM.compose(V.set(x, 2.1, z), Q.identity(), SC.set(0.08, 3.4, 0.08)), () => GOLD, 0);
        CG.addGeo(BOX, WM.compose(V.set(x, hy, z), Q.setFromAxisAngle(YV, -a), SC.set(0.35, 0.7, 1.5)), () => [[1, 1, 1], [0.95, 0.85, 0.7], [0.35, 0.3, 0.28]][k % 3], 0); }
      const caro = new THREE.Mesh(CG.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); caro.position.set(base[0], 0.7, base[2]); parent.add(caro); recMesh(caro, 'foire');
      /* stands de jeux et de friandises, toile rayée, comptoir ; guirlandes d'ampoules */
      const ST = [[0xd62839, 0xf4f4f4], [0x2f6fd6, 0xf4f4f4], [0xf2c230, 0xd62839], [0x2e9e55, 0xf4f4f4], [0xff8fd0, 0xffffff]].map((a) => a.map(rgb));
      const nS = Math.max(3, Math.floor(hu * 0.9 / 5)), u0 = -nS * 2.5;
      for (let k = 0; k < nS; k++) { const u = u0 + k * 5 + 2.5, v = 17, cs = ST[k % ST.length];
        put(BOX, u, v + 0.6, 1.3, 4.2, 2.6, 2.4, 0, sh(cs[0], 0.7)); put(BOX, u, v - 0.75, 0.55, 4.2, 1.1, 0.4, 0, rgb(0xe9e4da));
        for (let st = 0; st < 6; st++) { const a = u - 2.1 + st * 0.7, b = a + 0.7; B.quad(W(a, v + 1.8, 2.9), W(b, v + 1.8, 2.9), W(b, v - 1.2, 2.35), W(a, v - 1.2, 2.35), cs[st & 1], UP); } }
      if (LV >= 2) { const LMP = [[1, 0.9, 0.5], [1, 0.5, 0.45], [0.55, 0.8, 1]];
        for (const v of [10, -10]) { for (const u of [-hu + 4, hu - 4]) put(BOX, u, v, 2.6, 0.12, 5.2, 0.12, 0, RAIL);
          for (let u = -hu + 4; u <= hu - 4; u += 1.6) { const k = (u + hu - 4) / (2 * hu - 8), y = 5.1 - 1.1 * Math.sin(k * Math.PI); put(BOX, u, v, y, 0.18, 0.18, 0.18, 0, LMP[Math.abs((u * 7) | 0) % 3]); } } }
      if (LV >= 3) for (let k = 0; k < 44; k++) { const u = (hash2(k, 7) * 2 - 1) * (hu - 3), v = (hash2(k, 9) * 2 - 1) * 9; if (Math.abs(u - uW) < 8 || Math.hypot(u - uC, v - vC) < 8) continue; const p = W(u, v, 0.03); crowd.push(p[0], p[1], p[2], hash2(k, 11) * TAU, 0.2 + hash2(k, 13) * 0.8); }
      reserve(ox, oz, yaw, hu + 2, 28);
      api.anim = api.anim || { boards: [], t: 0 }; Object.assign(api.anim, { wheel, gon, caro, R, spin: 0, tx, tz, yaw });
      api.spots.foire = { s: im * ds, lat: vc, y: 10 };
      return true;
    }
  }

  /* club au-dessus des stands (04f-pits.js) : terrasse sur le toit de l'étage vitré, pavillon en retrait, auvent, garde-corps de
     verre, parasols, invités. put : le poseur des stands (s, lat, y au centre, long, haut, large) ; P(s, lat, y) : point du monde */
  function club(B, put, P, a, b, l0, l1, LV) {
    const P0 = api.last; if (!P0 || api.def !== Track.def || !['routier', 'campagne'].includes(P0.genre) || LV < 1 || l1 - l0 < 6) return;
    const t0 = B.p.length, mid = (a + b) / 2, L = b - a - 4, y = 8.4, pl0 = l0 + 3.4, pl1 = l1 - 0.6, pL = L * 0.55;
    put(BOX, mid, (pl0 + pl1) / 2, y + 1.6, pL, 3.2, pl1 - pl0, (cx, cy, cz, nx, ny) => (ny > 0.5 ? rgb(0x2b3245) : Math.abs(ny) < 0.5 ? rgb(0x6f9cc4) : rgb(0x8d95a5)));
    put(BOX, mid, (pl0 + pl1) / 2 - 0.9, y + 3.35, pL + 3, 0.3, pl1 - pl0 + 2.6, rgb(0xe8ebef));
    put(BOX, mid, l0 + 0.15, y + 0.55, L, 1.1, 0.08, rgb(0x9fc4dd)); put(BOX, mid, l0 + 0.18, y + 1.13, L, 0.06, 0.14, rgb(0xd8dde4));
    for (const e of [-1, 1]) put(BOX, mid + e * L / 2, (l0 + l1) / 2, y + 0.55, 0.08, 1.1, l1 - l0, rgb(0x9fc4dd));
    const CA = [rgb(0xd62839), rgb(0x2f6fd6), rgb(0xf2c230), rgb(0x2e9e55)], WHc = rgb(0xf4f4f4), f = {};
    if (LV >= 2) for (let s = a + 5, k = 0; s < b - 5; s += 9, k++) { const p = P(s, l0 + 1.9, 0), ca = CA[k % 4];
      put(BOX, s, l0 + 1.9, y + 1.1, 0.06, 2.2, 0.06, rgb(0x6c7380)); Q.identity(); M.compose(V.set(p[0], y + 2.25, p[2]), Q, SC.set(2.6, 0.55, 2.6));
      B.addGeo(CANOPY, M, (cx, cy, cz) => ((((Math.atan2(cz - p[2], cx - p[0]) + Math.PI) / TAU * 8) | 0) & 1 ? ca : WHc), 0); }
    const crowd = api._crowd;
    for (let k = 0, s = a + 3; s < b - 3; s += 2.6, k++) { const hk = hash2(k, 77); if (hk < 0.35) continue; const lat = l0 + 0.7 + hash2(k, 79) * 1.8;
      Track.frame(s, f); const yaw = Math.atan2(f.lx, f.lz) + Math.PI;          // tournés vers la piste
      if (LV >= 3 && crowd) { const p = P(s, lat, y); crowd.push(p[0], p[1], p[2], yaw, hk); }
      else { put(BOX, s, lat, y + 0.5, 0.42, 0.62, 0.26, CROWD[(hk * 977 | 0) % CROWD.length]); put(BOX, s, lat, y + 0.93, 0.2, 0.22, 0.2, CROWD_SKIN[(hk * 331 | 0) % 3]); } }
    rec(B, 'club', t0); P0.extras.push('club'); api.spots.club = { s: mid, lat: (l0 + l1) / 2, y: y + 1.5 };
  }

  /* chaque image : la roue et le carrousel tournent, les tableaux suivent la course */
  const GV = new THREE.Vector3();
  function tick(G, dt) {
    const A = api.anim; if (!A) return;
    if (A.wheel) {
      A.spin += dt * 0.1; A.wheel.rotation.z = A.spin; const p = A.wheel.position;
      for (let k = 0; k < 16; k++) { const a = A.spin + k * TAU / 16, u = Math.cos(a) * A.R, y = Math.sin(a) * A.R; M.compose(GV.set(p.x + A.tx * u, p.y + y, p.z + A.tz * u), Q.setFromAxisAngle(YV, A.yaw), SC.set(1, 1, 1)); A.gon.setMatrixAt(k, M); }
      A.gon.instanceMatrix.needsUpdate = true;
    }
    if (A.caro) A.caro.rotation.y += dt * 0.5;
    if (A.boards.length) { A.t -= dt; if (A.t <= 0) { A.t = 0.5; const D = liveData(G); for (const bd of A.boards) { const b = bd.m.userData.board; if (b.key === D.key) continue; b.key = D.key; bd.draw(b, D); } } }
  }
  /* bord haut (lat, y) à l'abscisse s, pour les drapeaux (15zc-decor.js) ; null hors des tribunes */
  function edge(s) {
    if (!EY || api.def !== Track.def) return null; const N = EY.length, i = Math.floor((((s % Track.total) + Track.total) % Track.total) / (Track.total / N)) % N;
    return EY[i] > 0 ? { lat: EL[i], y: EY[i] } : null;
  }
  /* deux vues de chaque type (banc) : depuis la piste, puis de plus haut, de l'autre côté */
  function views(ty) {
    const run = api.runs.find((r) => r.type === ty), sp = api.spots[ty]; let s, lat, y;
    if (run) { s = run.sMid; lat = run.lat; y = run.top * 0.5 + run.socle; } else if (sp) ({ s, lat, y } = sp); else return [];
    const f = {}, at = (ss, l, yy) => { Track.frame(ss, f); const x = f.x + f.lx * l, z = f.z + f.lz * l, road = Math.abs(l) <= Track.HW ? Track.heightAt(f.bank, l) : 0; return [x, yy + road + (typeof decorLift === 'function' ? decorLift(x, z) : 0), z]; };          // sur la piste : à sa hauteur (virage relevé)
    const side = lat < 0 ? -1 : 1, look = at(s, lat, y);
    return [{ p: at(s - 30, side * (Track.HW - 1.5), 1.7), l: look }, { p: at(s - 75, -side * (Track.HW + 16), 26), l: look }];
  }
  return Object.assign(api, { plan, build, club, tick, edge, views, reserved, treeOk, dedans, count: () => RES.length });
})();
