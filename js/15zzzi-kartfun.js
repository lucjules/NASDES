'use strict';
/* =====================================================================
   9zzzi. KART FUN : le mode de Course rapide inspiré des jeux de kart (docs/MODES.md)
   - Dérapage : frein + volant ; il charge en trois paliers (bleu, orange, violet), et relâcher le frein donne un turbo.
   - Pistes : tapis de turbo, et raccourcis de terre à l'intérieur de quelques virages (la ligne de pneus s'y écarte, 04g-barriers.js).
   - Courses d'environ 3 minutes à 12. Les adversaires dérapent et prennent les tapis aussi.
   - Des karts et des tenues s'achètent avec les étoiles du jeu (13t-niveau.js ; dessins : 05t-kart.js). Aucun ne va plus vite.
   Le mode court comme Élimination et Duels : Game.qm = { id: 'fun' } (15zzzh-modes4.js). Le karting de carrière n'en lit rien.
   Tout dépend de l'état de la course (jamais de Math.random dans la conduite) : même graine, même course, flashback compris.
   ===================================================================== */
const FUN = {
  sec: 180, pace: 0.85, field: 12, start: 8,          // pace : un tour dure 85 % de celui du karting de carrière (turbos, raccourcis)
  chg: [0.5, 1.1, 1.8], turbo: [0.7, 1.15, 1.7], pad: 0.8,          // secondes de dérapage pour chaque palier ; durée du turbo de chaque palier et d'un tapis
  col: [0x4db8ff, 0xffa02e, 0xc05cff],
  karts: [['Classique', 0], ['Requin', 2], ['Fusée', 8], ['Rétro', 18], ['Taureau', 32], ['Dragon', 50]],          // nom, prix en étoiles
  suits: [['Casque', 0], ['Crête', 4], ['Renard', 12], ['Couronne', 24], ['Viking', 40], ['Hélice', 60]]
};

const KartFun = (() => {
  const active = () => !!(Game.special && Game.special.id === 'rejeu' ? Game.special.fun : Game.qm ? Game.qm.id === 'fun' : Game.netRun && Game.netFun);          // course rapide, ou salon en ligne réglé sur Kart fun
  const run = { drifts: 0, pads: 0 };          // turbos du joueur dans la course
  let on = false;          // le circuit construit est-il celui du mode ? (Game.setTrack)

  /* ---------- le tracé : raccourcis et tapis, calculés une fois par circuit ---------- */
  const EDGE = 1.18, RAMP = 9;          // bord de piste → pneus ; longueur des biais d'entrée et de sortie
  let key = '', L = { cuts: [], pads: [] };
  function layout() {
    const d = Track.def, k = d.id + '|' + Track.total + '|' + (PitLayout.key || ''); if (k === key) return L;
    key = k; L = { cuts: [], pads: [] };
    const HW = Track.HW, PT = CFG.pit, f = {}, o = {}, cand = [];
    const pit = (s) => PT.K && !PT.none && Track.sSigned(s) > PT.entryS - 30 && Track.sSigned(s) < PT.exitS + 30;
    d.segs.forEach((g, i) => {
      if (d.salle) return;          // en salle, pas de terre à couper : des tapis seulement
      if (g[0] !== 'A' || Math.abs(g[1]) < 48 || g[2] < 11) return;
      const side = g[1] > 0 ? 1 : -1, D = Math.min(4.6, g[2] - HW - 3, side < 0 ? -Track.wallLat - HW - EDGE - 0.9 : 9), s0 = segS(d, i, 0), len = segLen(g), mid = Track.wrap(s0 + len / 2), half = len / 2 + RAMP; if (D < 1.8) return;
      for (let u = -half; u <= half; u += 2) {          // ni stands, ni autre portion de piste derrière
        const s = Track.wrap(mid + u); if (side > 0 && pit(s)) return;
        Track.frame(s, f); const l = side * (HW + EDGE + D + 4); if (Math.abs(l) < g[2] - 1) { Track.project(f.x + f.lx * l, f.z + f.lz * l, o); if (Math.abs(Track.wrapDelta(o.s, s)) > 40 && Math.abs(o.lat) < HW + 4) return; }
      }
      cand.push({ s: mid, half, side, D, v: D * Math.abs(g[1]) });
    });
    cand.sort((a, b) => b.v - a.v || a.s - b.s);
    for (const c of cand) if (L.cuts.length < 3 && L.cuts.every((q) => Math.abs(Track.wrapDelta(q.s, c.s)) > q.half + c.half + 25)) L.cuts.push(c);
    const at = []; let sg = 1;
    d.segs.forEach((g, i) => { if (g[0] === 'S' && g[1] >= 45) at.push([i ? segS(d, i, 0.3) : 45, g[1]]); });
    at.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    for (const [s] of at.slice(0, 5).sort((a, b) => a[0] - b[0])) { L.pads.push({ s: Track.wrap(s), lat: sg * (HW - 1.9) }); sg = -sg; }
    for (const c of L.cuts) L.pads.push({ s: c.s, lat: c.side * (HW + (EDGE + c.D) / 2), cut: 1 });
    return L;
  }
  const depth = (c, s) => { const u = Math.abs(Track.wrapDelta(s, c.s)); return u >= c.half ? 0 : c.D * smooth01((c.half - u) / RAMP); };
  /* recul de la ligne de pneus au mètre s (side : 1 intérieur de la boucle, −1 extérieur) ; lu par Barriers.build */
  function widen(s, side) { if (!on) return 0; let v = 0; for (const c of layout().cuts) if (c.side * side > 0) v = Math.max(v, depth(c, s)); return v; }
  /* le sol du raccourci porte comme la piste (stepCar) */
  function lane(s, lat) { if (!on || Math.abs(lat) <= Track.HW) return false; const sd = lat > 0 ? 1 : -1; for (const c of L.cuts) if (c.side === sd && depth(c, s) > 0.4) return true; return false; }

  /* ---------- le décor : terre, tapis, panneaux ---------- */
  let padM = null;
  function decor(parent) {
    padM = null; if (!on) return; layout();
    const f = {}, HW = Track.HW, G = () => ({ p: [], c: [] }), ground = G(), pads = G(), signs = G();
    const pt = (s, lat, up) => { Track.frame(Track.wrap(s), f); return [f.x + f.lx * lat, Track.heightAt(f.bank, lat) + (Track.hasRelief || Track.bridge ? Track.elevAt(Track.wrap(s)) : 0) + up, f.z + f.lz * lat]; };
    const quad = (o, a, b, c, d, col) => { for (const p of [a, b, c, a, c, d]) { o.p.push(p[0], p[1], p[2]); o.c.push(col[0], col[1], col[2]); } };
    const C = (h) => rgb(h).map(lin), SAND = C(0xb98a55), SAND2 = C(0xa87a48), YEL = C(0xffd23f), DARK = C(0x14181f), CY = C(0x38d6ff), POST = C(0x3a3f48);
    for (const c of L.cuts) {
      const n = Math.ceil(c.half * 2), sd = c.side, e = (s) => HW + 0.12 + Math.max(0, EDGE + depth(c, s) - 0.55);
      for (let i = 0; i < n; i++) {
        const a = c.s - c.half + i * 2 * c.half / n, b = c.s - c.half + (i + 1) * 2 * c.half / n, k = (x) => Math.max(HW + 0.12, x);
        const Q = [pt(a, sd * (HW + 0.12), 0.035), pt(a, sd * k(e(a)), 0.035), pt(b, sd * k(e(b)), 0.035), pt(b, sd * (HW + 0.12), 0.035)]; if (sd > 0) Q.reverse();          // la face éclairée vers le ciel des deux côtés
        quad(ground, Q[0], Q[1], Q[2], Q[3], i % 4 < 2 ? SAND : SAND2);
      }
      /* panneau « raccourci » : une flèche jaune, tournée vers les karts qui arrivent, derrière les pneus */
      const s = c.s - c.half - 1, l0 = sd * (HW + EDGE + 1.1), l1 = l0 + sd * 2.6, P = (u, y) => pt(s, l0 + (l1 - l0) * u, y);
      for (const u of [0.08, 0.92]) quad(signs, P(u - 0.02, 0), P(u + 0.02, 0), P(u + 0.02, 1.3), P(u - 0.02, 1.3), POST);
      quad(signs, P(0, 1.2), P(1, 1.2), P(1, 2.5), P(0, 2.5), DARK);
      { const q = (u, y) => pt(s - 0.04, l0 + (l1 - l0) * u, y);
        quad(signs, q(0.14, 1.72), q(0.6, 1.72), q(0.6, 1.98), q(0.14, 1.98), YEL); quad(signs, q(0.56, 1.42), q(0.9, 1.85), q(0.9, 1.85), q(0.56, 2.28), YEL); }
    }
    for (const p of L.pads) {
      const w = p.cut ? 0.95 : 1.25; quad(pads, pt(p.s - 1.8, p.lat - w, 0.05), pt(p.s - 1.8, p.lat + w, 0.05), pt(p.s + 1.8, p.lat + w, 0.05), pt(p.s + 1.8, p.lat - w, 0.05), DARK);
      for (let j = 0; j < 3; j++) { const s = p.s - 1.5 + j * 1.05, col = j === 1 ? YEL : CY;          // trois chevrons dans le sens de la course
        for (const m of [-1, 1]) quad(pads, pt(s, p.lat + m * w * 0.86, 0.062), pt(s + 0.4, p.lat + m * w * 0.86, 0.062), pt(s + 1, p.lat, 0.062), pt(s + 0.6, p.lat, 0.062), col); }
    }
    const mesh = (o, mat) => { if (!o.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = !!mat.isMeshLambertMaterial; m.userData.plain = !mat.isMeshLambertMaterial; parent.add(m); return m; };
    const po = { vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
    mesh(ground, new THREE.MeshLambertMaterial(po)); padM = mesh(pads, new THREE.MeshBasicMaterial(po)); mesh(signs, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  }

  /* ---------- la conduite ----------
     Sur chaque voiture : fdir (sens du dérapage du joueur, 0 sinon), fch (charge, s), fbT (turbo restant, s), fyw (angle montré), fvs (sens montré), fun (dans le mode) */
  const clear = (c) => { c.fun = 0; c.fdir = 0; c.fch = 0; c.fbT = 0; c.fyw = 0; c.fvs = 0; };
  const level = (ch) => (ch >= FUN.chg[2] ? 3 : ch >= FUN.chg[1] ? 2 : ch >= FUN.chg[0] ? 1 : 0);
  const boost = (c, t) => { if (t > c.fbT) c.fbT = t; };
  /* effets sur la voiture (appelé par KartDyn.perf, 15zo-karting.js) */
  function perf(c, o) {
    c.kBal = 0; c.kScrub = 0.8; o.grip *= c.fdir ? 1.3 : 1.06;          // un kart plus vif que celui de la carrière ; en dérapage, il tourne plus court
    if (c.fbT > 0) { o.vMax *= 1.24; o.accel *= 1.9; }
  }
  /* un pas, juste après les commandes (Game.simStep) */
  function step(G, dt) {
    const R = G.race, p = G.player, go = R.state === 'green', F = layout();
    if (padM) padM.material.color.setScalar(0.85 + 0.25 * Math.sin(G.time * 6));
    for (const c of G.cars) {
      if (c.gone || c.absent || !c.fun) continue;
      if (c.fbT > 0) c.fbT = Math.max(0, c.fbT - dt);
      if (c.net) far(c, dt); else if (!go || c.out || c.finished) { c.fdir = c.fvs = 0; c.fch = 0; } else {
        for (const q of F.pads) if (c.fbT < 0.4 && Math.abs(c.pj.lat - q.lat) < 1.5 && Math.abs(Track.wrapDelta(c.pj.s, q.s)) < 2.2 && c.vf > 3) { boost(c, FUN.pad * (q.cut ? 1.4 : 1)); if (c === p) { run.pads++; Sound.beep(520, 0.08, 0.2); Sound.beep(780, 0.16, 0.16); } }
        if (c === p && !c.ai) player(G, c, dt); else rival(c, dt);
      }
      const yw = c.fvs * 0.42; c.fyw += (yw - c.fyw) * (1 - Math.exp(-dt * (yw ? 9 : 7)));
      if (c.fbT > 0 || (c.fvs && level(c.fch))) sparks(c, dt);
    }
  }
  function player(G, c, dt) {
    const b = Input.state.brake > 0.35, st = c.steer, hit = c.touchT > 0.3 && c.impact > 5;
    if (!c.fdir) { if (b && Math.abs(st) > 0.22 && c.vf > 8 && c.surface < 2) { c.fdir = Math.sign(st); c.fch = 0; } }          // le frein seul freine ; avec le volant, il fait déraper
    if (!c.fdir) { c.fvs = 0; return; }
    if (hit || c.vf < 6 || c.surface >= 2) { c.fdir = c.fvs = 0; c.fch = 0; return; }
    if (!b) {          // relâché : le turbo du palier atteint
      const l = level(c.fch); if (l) { boost(c, FUN.turbo[l - 1]); run.drifts++; Sound.beep(440 + 160 * l, 0.1, 0.22); Sound.beep(660 + 240 * l, 0.2, 0.18); }
      c.fdir = c.fvs = 0; c.fch = 0; return;
    }
    const was = level(c.fch), k = st * c.fdir; c.fch = Math.min(FUN.chg[2] + 0.2, c.fch + dt * clamp(0.7 + 0.5 * k, 0.45, 1.2)); const l = level(c.fch);
    if (l > was) Sound.beep(380 + 170 * l, 0.07, 0.14);
    c.fvs = c.fdir; c.brk = 0; c.steer = c.fdir * clamp(0.55 + 0.55 * k, 0.12, 1);          // volant avec le dérapage : plus serré ; contre : plus large
  }
  /* adversaires : ils dérapent dans les vrais virages, et les meilleurs ont plus souvent le turbo à la sortie */
  function rival(c, dt) {
    const turn = Math.abs(c.w * c.vf) > 13 && c.vf > 8 ? Math.sign(c.w) : 0;
    if (turn && (!c.fvs || c.fvs === turn)) { c.fvs = turn; c.fch = Math.min(1.7, c.fch + dt); return; }
    if (c.fvs) { const l = level(c.fch), sk = c.ai ? c.ai.skill : 0.5; if (l && hash2(c.idx + 1, Math.floor(c.pj.s / 7) + 31 * c.lapNo) < 0.25 + 0.6 * sk) boost(c, FUN.turbo[l - 1] * 0.75); }
    c.fvs = 0; c.fch = 0;
  }
  /* voiture d'un autre joueur, en ligne : dérapage et turbo arrivent avec sa position (NetCodec) */
  function far(c, dt) {
    const f = c._nsOk && c._ns ? c._ns.f | 0 : 0; c.fvs = f & NetCodec.F_LEFT ? 1 : f & NetCodec.F_RIGHT ? -1 : 0; c.fbT = f & NetCodec.F_TURBO ? 0.2 : 0;
    c.fch = c.fvs ? Math.min(FUN.chg[2] + 0.2, c.fch + dt) : 0;
  }
  /* étincelles du palier aux roues arrière, flammes du turbo derrière le kart (pour l'image seulement) */
  function sparks(c, dt) {
    const sn = Math.sin(c.th + c.fyw), cs = Math.cos(c.th + c.fyw), n = c === Game.player ? 2 : 1; if (Math.random() > dt * 60) return;
    const col = rgb(c.fbT > 0 ? 0xffb040 : FUN.col[level(c.fch) - 1]);
    for (let i = 0; i < n; i++) {
      const x = c.fbT > 0 ? 0.3 * (Math.random() - 0.5) : (Math.random() < 0.5 ? 0.6 : -0.6), z = c.fbT > 0 ? -1 : -0.62, a = c.x + x * cs + z * sn, b = c.z - x * sn + z * cs;
      if (c.fbT > 0) FX.smoke(a, c.y + 0.28, b, c.vx * 0.72, 0.4, c.vz * 0.72, 0.22, 0.22, col[0], col[1] * (0.6 + 0.5 * Math.random()), col[2], 0.85, 1);
      else FX.smoke(a, c.y + 0.1, b, c.vx * 0.55 + (Math.random() - 0.5) * 3, 1.6 + Math.random() * 2, c.vz * 0.55 + (Math.random() - 0.5) * 3, 0.07 + 0.05 * Math.random(), 0.4, col[0], col[1], col[2], 1, 5);
    }
  }

  /* ---------- karts et tenues ---------- */
  const meta = () => Game.root.meta.fun || (Game.root.meta.fun = { st: 0, n: 0, k: 0, s: 0, ow: [1, 1] });          // ow : ce qu'on possède, un bit par kart et par tenue
  const has = (kind, i) => !!(meta().ow[kind === 'karts' ? 0 : 1] >> i & 1);
  /* acheter avec la bourse commune ; rend false s'il manque des étoiles */
  function buy(kind, i) { const x = FUN[kind][i]; if (!x || has(kind, i) || !Progres.pay(Game.root.meta, x[1])) return false; meta().ow[kind === 'karts' ? 0 : 1] |= 1 << i; meta()[kind === 'karts' ? 'k' : 's'] = i; return true; }
  const fkSan = (v) => { const a = String(v || '').split(','), n = (g, x) => { const i = +x; return Number.isInteger(i) && i >= 0 && i < FUN[g].length ? i : 0; }; return n('karts', a[0]) + ',' + n('suits', a[1]); };          // reçu d'un autre joueur
  const own = () => { const m = meta(); return (has('karts', m.k) ? m.k : 0) + ',' + (has('suits', m.s) ? m.s : 0); };
  const mine = () => (active() ? own() : Game.quickOpen && Game.qTab === 'fun' || Garage.on(Game) && Garage.V.show === 'fun' ? (Game.funSee || own()) : '');          // au menu : aussi ceux qu'on regarde sans les avoir
  const look = (c) => (active() ? Math.floor(hash2(c.id, 5) * FUN.karts.length) + ',' + Math.floor(hash2(c.id, 9) * FUN.suits.length) : '');          // un adversaire garde toujours son style
  /* le moins cher de ce qui reste : [genre, rang, étoiles] */
  const next = () => ['karts', 'suits'].flatMap((g) => FUN[g].map((x, i) => [g, i, x[1]])).filter((x) => !has(x[0], x[1])).sort((a, b) => a[2] - b[2])[0] || null;
  /* ce qu'on peut dire du prochain achat (déjà échappé), ou « tout est à toi » */
  const nextText = () => { const nx = next(), n = Progres.stars(Game.root.meta); return !nx ? T('Tout est débloqué !') : T(nx[2] <= n ? '{n} est à toi pour {s} étoiles' : '{n} à {s} étoiles', { n: escH(label(nx[0], nx[1])), s: nx[2] }); };
  const label = (g, i) => T(g === 'karts' ? 'Kart {n}' : 'Tenue {n}', { n: T(FUN[g][i][0]) });

  return { active, run, fkSan, get on() { return on; }, set on(v) { on = v; }, layout, widen, lane, decor, clear, level, boost, perf, step, meta, has, buy, own, mine, look, next, nextText, label };
})();

/* sauvegarde (appelé par 12-save.js) : courses, ce qui est acheté, kart et tenue choisis. st : étoiles d'avant la bourse commune ; elles ouvraient
   karts et tenues toutes seules, et ce qu'elles avaient ouvert reste à toi */
function funSan(m, o) {
  const F = m.fun; if (!F || typeof F !== 'object') return; const st = m3i(F.st, 0, 99999, 0), G = ['karts', 'suits'], all = (g) => (1 << FUN[g].length) - 1;
  const ow = G.map((g, j) => (Array.isArray(F.ow) ? m3i(F.ow[j], 0, 65535, 1) & all(g) : FUN[g].reduce((a, x, i) => (x[1] <= st ? a | 1 << i : a), 0)) | 1), pick = (j, v) => { const i = m3i(v, 0, FUN[G[j]].length - 1, 0); return ow[j] >> i & 1 ? i : 0; };
  o.fun = { st, n: m3i(F.n, 0, 99999, 0), k: pick(0, F.k), s: pick(1, F.s), ow };
}

Object.assign(Game, {
  funSee: '',
  /* flèches sous la voiture : kart ou tenue ; ceux qui ne sont pas à toi se regardent, et s'achètent d'un appui sur leur nom */
  funPick(g, d) {
    const m = KartFun.meta(), v = (this.funSee || KartFun.own()).split(',').map(Number), j = g === 'karts' ? 0 : 1, n = FUN[g].length;
    v[j] = (v[j] + d + n) % n; this.funSee = v.join(','); if (KartFun.has(g, v[j])) m[j ? 's' : 'k'] = v[j];
  },
  funBuy(g, i) {
    if (!FUN[g] || !FUN[g][i] || KartFun.has(g, i)) return; const ok = KartFun.buy(g, i);
    if (ok) { Sound.chime(); this.persist(); } this.toast(ok ? T('{n} : c\'est à toi !', { n: KartFun.label(g, i) }) : T('Il te manque {n} étoiles. Elles se gagnent dans toutes les courses, sauf en carrière.', { n: FUN[g][i][1] - Progres.stars(this.root.meta) }), 2600);
  },
  funPickHtml() {
    const v = (this.funSee || KartFun.own()).split(',').map(Number);
    const row = (g, i) => { const need = FUN[g][i][1], ok = KartFun.has(g, i); return '<div class="funp' + (ok ? '' : ' lock') + '"><div class="qsb" data-q="' + g + ':-1" role="button" aria-label="' + T(g === 'karts' ? 'Kart précédent' : 'Tenue précédente') + '">' + QARR[0] + '</div><div class="qpn"><b>' + escH(T(FUN[g][i][0])) + '</b>' + (ok ? '<small>' + T(g === 'karts' ? 'Kart' : 'Tenue') + '</small>' : '<div class="chip fbuy' + (Progres.stars(this.root.meta) >= need ? ' on' : '') + '" data-q="funbuy:' + g + '=' + i + '" role="button">' + T('Acheter') + ' ★ ' + need + '</div>') + '</div><div class="qsb" data-q="' + g + ':1" role="button" aria-label="' + T(g === 'karts' ? 'Kart suivant' : 'Tenue suivante') + '">' + QARR[1] + '</div></div>'; };
    return '<div class="qpick fun">' + row('karts', v[0]) + row('suits', v[1]) + '</div>';
  },
  /* règle du Kart fun, tes étoiles et le prochain cadeau */
  funNote() {
    return '<div class="qnote qmrule"><span class="qmlong">' + T('Freine en tournant pour déraper, relâche le frein : turbo ! Suis la terre pour couper les virages.') + '<br></span><b class="funst">★ ' + Progres.stars(this.root.meta) + '</b> ' + KartFun.nextText() + '</div>';
  },
  funGo() {
    const q = this.qmCopy(); this.funSee = ''; q.cat = 'kart'; q.field = FUN.field; q.start = FUN.start; q.same = 1; q.dmg = 0; q.phys = 0; q.tm = 0;
    this.qmRace({ id: 'fun' }, q);
  },
  funStart() {
    const f = KartFun.active(); KartFun.run.drifts = KartFun.run.pads = 0; for (const c of this.cars) { KartFun.clear(c); if (f && !c.absent) c.fun = 1; }
    if (f && KartFun.meta().n < 2) this.toast(T('Freine en tournant pour déraper, puis relâche : turbo !'), 5000);
  },
  /* jauge de dérapage : trois paliers, au-dessus du kart */
  funHud() {
    const el = $('funHud'), p = this.player, on = KartFun.active() && this.race.state === 'green' && !p.finished && !p.out && (p.fdir !== 0 || p.fbT > 0), l = on ? KartFun.level(p.fch) : 0;
    const k = on ? (p.fbT > 0 && !p.fdir ? 't' : l + '|' + Math.round(p.fch / FUN.chg[2] * 40)) : ''; if (el._k === k) return; el._k = k;
    el.className = on ? 'on l' + l + (p.fbT > 0 && !p.fdir ? ' go' : '') : ''; if (on) el.innerHTML = p.fbT > 0 && !p.fdir ? '<b>' + T('TURBO') + '</b>' : '<i style="width:' + Math.min(100, Math.round(p.fch / FUN.chg[2] * 100)) + '%"></i>';
  },
  /* fin de course (Game.settleQuick) ; les étoiles sont comptées pour tous les modes par Progres.settle (13t-niveau.js) */
  funSettle() { KartFun.meta().n++; this.report.fun = { drifts: KartFun.run.drifts, pads: KartFun.run.pads }; this.persist(); },
  funResults() {
    const F = this.report.fun, N = this.report.niv, st = N && N.st || 0, rg = $('resGains'); if (!this.netRun) $('btnGarage').textContent = T('KART FUN');
    const h = '<h3>' + T('ÉTOILES') + '</h3><div class="funres"><b>' + ('★'.repeat(Math.min(8, st)) || '–') + '</b><span>' + T('{n} en poche', { n: Progres.stars(this.root.meta) }) + '</span></div><div class="note">' + KartFun.nextText() + ' · ' + T('{n} turbos de dérapage', { n: F.drifts }) + '</div>';
    if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
  }
});
