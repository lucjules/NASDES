'use strict';
/* =====================================================================
   9zzzi3. OBJETS DU FUN : les quatorze objets ajoutés aux sept du moteur (docs/MOTEUR-FUN.md)
   - FUN_ITEMS : ce qu'on ramasse. aim : la voiture visée, décidée par celui qui lance · count : nombre de coups · road : seulement sur un circuit,
     pas en arène · def / held : tenu derrière soi, il protège (dessin de la chose FUN_THINGS[held]).
   - FUN_THINGS : ce qui est posé ou qui roule sur la piste. rs, rl : demi-longueur et demi-largeur · how : ce que reçoit celui qui le touche ·
     keep : il reste après un choc · safe : sans danger pour son lanceur · stop : il arrête un missile · hot : dangereux à cet instant seulement.
   - FUN_HURT : ce qu'une voiture subit. soft : une gêne, pas un choc (ni ballon crevé, ni dérapage perdu) · def : un objet en réserve l'arrête ·
     big : touche même un géant.
   Mêmes règles que le moteur : jamais de Math.random dans ce qui change la course, des données simples dans Fun.S.W.
   ===================================================================== */
const _ft = {};
const FUN_HURT = {
  banana: { def: 1, why: 'Banane ! Tu pars en toupie', wound: (c, V) => { c.fsT = c.fsD = 0.95 * V; c.fim = c.fsT + 1.6; } },          // fim : jamais deux chocs de suite
  proj: { def: 1, why: 'Touché par un missile !', wound: (c, V) => { c.fsT = c.fsD = 1.2 * V; c.fim = c.fsT + 1.6; } },
  wave: { why: 'Onde de choc !', wound: (c, V) => { c.fsT = c.fsD = 1.2 * V; c.fim = c.fsT + 1.6; } },
  pop: { why: 'Ballon crevé !', wound: (c, V) => { c.fsT = c.fsD = 1.2 * V; c.fim = c.fsT + 1.6; } },
  squash: { why: 'Écrasé !', wound: (c, V) => { c.fqT = 2.2 * V; c.fsT = 0.5; c.fsD = 0.5; c.fim = c.fqT + 1; } },
  bolt: { big: 1, why: 'Éclair : te voilà minuscule !', wound: (c, V) => { c.fgT = 0; c.fmT = 4.5 * V; c.fim = 1; c.fit = ''; c.fic = 0; } },
  clone: { def: 1, why: 'C\'était un clone ! Tu pars en toupie', wound: (c, V) => { c.fsT = c.fsD = 1.1 * V; c.fim = c.fsT + 1.6; } },
  ball: { def: 1, why: 'Un ballon sur la tête !', wound: (c, V) => { c.fqT = 1.1 * V; c.fim = c.fqT + 1.6; } },
  hole: { big: 1, why: 'Avalé par le trou noir !', wound: (c, V) => { c.fsT = c.fsD = 1.5 * V; c.fmT = Math.max(c.fmT, 2); c.fim = c.fsT + 2; } },
  wall: { def: 1, why: 'Un mur de pneus !', wound: (c) => { c.vx *= 0.25; c.vz *= 0.25; c.fbz = 0.35; c.fim = 2; } },
  bell: { why: 'DONG ! Arrêté net', wound: (c, V) => { c.fbz = 1.1 * V; c.fim = c.fbz + 1.6; } },
  oil: { def: 1, why: 'De l\'huile ! Ça glisse', wound: (c) => { c.fol = 1.5; c.fim = 2.6; c.w += (c.idx & 1 ? 1 : -1) * 0.9; } },
  ink: { soft: 1, big: 1, why: 'De l\'encre plein l\'écran !', wound: (c) => { c.fnk = 6; } },
  slow: { soft: 1, big: 1, why: 'Temps ralenti !', wound: (c, V) => { c.fsl = 3.2 * V; } },
  magnet: { soft: 1, big: 1, why: 'Un aimant te retient !', wound: (c) => { c.fmz = 2.4; } },
  steal: { soft: 1, big: 1, why: 'Un fantôme a volé ton objet !', wound: (c) => { c.fit = ''; c.fic = 0; } },
  /* pouvoirs des voitures (FUN_POWERS). une : respecte le répit après un choc · haut : attrape aussi ceux qui sautent */
  coupe: { soft: 1, big: 1, une: 1, why: 'Moteur coupé !', wound: (c, V) => { c.fcu = 2.6 * V; c.fim = c.fcu + 1; } },
  fumee: { soft: 1, big: 1, une: 1, why: 'De la fumée plein les yeux !', wound: (c) => { c.frl = 1.4; c.fec = 2.8; c.fek = 1; c.fim = 0.6; } },
  herbe: { soft: 1, big: 1, une: 1, why: 'De l\'herbe plein l\'écran !', wound: (c) => { c.frl = 1.4; c.fec = 2.8; c.fek = 2; c.fim = 0.6; } },
  tornade: { haut: 1, why: 'Emporté par la tornade !', wound: (c, V, F) => { F.hop(c, 7.5); c.vx *= 0.6; c.vz *= 0.6; c.fsT = c.fsD = 1.2; c.fim = 2.6; } },
  geyser: { why: 'Un geyser de boue !', wound: (c, V, F) => { F.hop(c, 8.5); c.vx *= 0.6; c.vz *= 0.6; c.fec = 2; c.fek = 3; c.fim = 2.6; } },
  caisse: { def: 1, why: 'Une caisse ! Tu pars en toupie', wound: (c, V) => { c.fsT = c.fsD = 0.95 * V; c.fim = c.fsT + 1.6; } },
  rebond: { why: 'Le sol a tremblé !', wound: (c, V) => { c.fsT = c.fsD = 1.2 * V; c.fim = c.fsT + 1.6; } },
  blinde: { why: 'Blindé ! Tu rebondis dessus', wound: (c, V) => { c.fsT = c.fsD = 1.2 * V; c.fim = c.fsT + 1.6; } },
  epave: { why: 'Aïe !', wound: (c, V) => { c.fsT = c.fsD = 1.2 * V; c.fim = c.fsT + 1.6; } }
};

const FUN_THINGS = (() => {
  const flat = (r, hex, op) => { const g = new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); };
  const own = (m) => { m.traverse((o) => { o.userData.own = 1; }); return m; };          // matière à lui : rendue avec la partie (Fun.wipe)
  const spin = (m, w, f, dt) => { m.rotation.y += dt * 3; };
  const G = {}, geo = (k, f) => G[k] || (G[k] = f()), lam = (hex, em) => new THREE.MeshLambertMaterial({ color: hex, emissive: em || 0 });
  return {
    banana: { y: 0.5, rs: 0.7, rl: 0.55, how: 'banana', stop: 1, pose: spin },
    proj: {
      y: 0.75, rs: 0.7, rl: 0.55, how: 'proj', safe: 1,
      step(F, w, g, dt) {
        const c = w.g >= 0 ? g.cars[w.g] : null; w.s = Track.wrap(w.s + w.v * dt); if (c && F.alive(c) && Math.abs(Track.wrapDelta(c.pj.s, w.s)) < 60) w.lat += clamp(c.pj.lat - w.lat, -8 * dt, 8 * dt); w.lat = clamp(w.lat, -Track.HW - 1, Track.HW + 1);
        if (c && c === g.player && Math.floor(w.t * 5) !== Math.floor((w.t + dt) * 5)) Sound.beep(1150, 0.05, 0.14);          // on l'entend venir
        for (const b of F.S.W) { const H = FUN_THINGS[b.k]; if (H && H.stop && b.t > 0 && Math.abs(Track.wrapDelta(b.s, w.s)) < 1.5 && Math.abs(b.lat - w.lat) < H.rl + 0.55) { b.t = 0; return true; } }          // banane, mur ou clone : il s'écrase dessus
        return false;
      },
      pose(m, w, f) { m.rotation.y = f.th + (w.v < 0 ? Math.PI : 0); if (w.id != null) FX.smoke(m.position.x, m.position.y, m.position.z, 0, 0.3, 0, 0.3, 0.25, 1, 0.5, 0.2, 0.7, 1); }
    },
    /* flaque d'huile : elle reste, plusieurs voitures peuvent y passer */
    oil: { y: 0.06, rs: 1.2, rl: 1.3, how: 'oil', keep: 1, high: 0.25, make: () => { const g = new THREE.Group(); for (const [x, z, r] of [[0, 0, 1.55], [1, 0.8, 0.7], [-1.1, -0.5, 0.8]]) { const m = flat(r, 0x0b0910, 0.88); m.position.set(x, 0, z); g.add(m); } const s = flat(0.55, 0x8a6cff, 0.4); s.position.set(-0.3, 0.01, 0.3); g.add(s); return own(g); }, pose(m, w, f) { m.rotation.y = f.th; } },
    /* mur de pneus : trois piles ; le premier qui le touche l'emporte */
    wall: {
      y: 0, rs: 0.5, rl: 2, how: 'wall', stop: 1,
      make() { const g = new THREE.Group(), t = geo('tyre', () => new THREE.TorusGeometry(0.34, 0.17, 7, 14).rotateX(Math.PI / 2)), M = [lam(0x20232a), lam(0xe23b3b), lam(0xf4f4f4)]; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(t, M[j === 1 ? 1 + (i & 1) : 0]); m.position.set((i - 2) * 0.9, 0.17 + j * 0.32, 0); g.add(m); } return own(g); },
      pose(m, w, f) { m.rotation.y = f.th; }
    },
    /* trou noir : il aspire tout le monde sauf son lanceur ; au milieu, on y passe */
    hole: {
      y: 0.5, rs: 0.9, rl: 1.1, how: 'hole', keep: 1, safe: 1, stop: 1,
      step(F, w, g, dt) {
        for (const c of g.cars) {
          if (c.idx === w.o || !F.alive(c) || !F.mine(c) || c.finished || c.fim > 0 || c.fgh > 0 || c.frk > 0 || c.fsh > 0) continue; const ds = Track.wrapDelta(w.s, c.pj.s), dl = w.lat - c.pj.lat, d = Math.hypot(ds, dl); if (d > 15 || d < 0.5) continue;
          const f = Track.frame(c.pj.s, _ft), a = 17 * (1 - d / 15) * dt, x = a * ds / d, y = a * dl / d; c.vx += Math.sin(f.th) * x + f.lx * y; c.vz += Math.cos(f.th) * x + f.lz * y;
        } return false;
      },
      make() { const g = new THREE.Group(); g.add(new THREE.Mesh(geo('ball', () => new THREE.SphereGeometry(1, 18, 14)), new THREE.MeshBasicMaterial({ color: 0x05030c }))); for (const [r, c, t] of [[1.7, 0xc05cff, 0.3], [2.5, 0xff8a3d, -0.2], [3.4, 0x6a3cff, 0.12]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.13, 5, 30), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8 })); m.rotation.x = Math.PI / 2 + t; g.add(m); } return own(g); },
      pose(m, w, f, dt) { const k = Math.min(1, w.t * 2, (6.5 - w.t) * 3); m.scale.setScalar(Math.max(0.05, k)); m.position.y += 0.6; m.rotation.y += dt * 5; }
    },
    /* clone : il suit son original de l'autre côté de la piste, prend le prochain coup à sa place et fait tomber qui le touche */
    clone: {
      y: 0, rs: 0.6, rl: 0.5, how: 'clone', safe: 1, stop: 1,
      step(F, w, g, dt) { const c = g.cars[w.o]; if (!c || !F.alive(c) || c.finished) return true; w.s = Track.wrap(c.pj.s - 3.2 * F.dirOf(c)); const L = Track.HW * 0.6, t = clamp(c.pj.lat > 0 ? c.pj.lat - 2.6 : c.pj.lat + 2.6, -L, L); w.lat += (t - w.lat) * (1 - Math.exp(-3 * dt)); return false; },
      make(F, w) { const g = new THREE.Group(), c = Game.cars[w.o]; try { if (c && c.group) { const k = c.group.clone(true); k.position.set(0, 0, 0); k.rotation.set(0, 0, 0); g.add(k); } } catch (e) { /* sans copie : la bulle seule */ } const b = new THREE.Mesh(geo('ball', () => new THREE.SphereGeometry(1, 18, 14)), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.22, depthWrite: false })); b.scale.setScalar(1.3); b.position.y = 0.5; b.userData.own = 1; g.add(b); return g; },
      pose(m, w) { const c = Game.cars[w.o]; if (c) m.rotation.y = c.th + (c.fyw || 0); m.visible = w.t > 1.5 || Math.floor(w.t * 8) % 2 === 0; }
    },
    /* ballon qui tombe du ciel : son ombre grandit, puis il s'écrase et rebondit */
    ball: {
      y: 0, rs: 1, rl: 1.1, how: 'ball', keep: 1, safe: 1, high: 3, hot: (w) => w.t < 0.5 && w.t > 0.25,
      make(F, w) { const g = new THREE.Group(), b = new THREE.Mesh(geo('ball', () => new THREE.SphereGeometry(1, 18, 14)), lam([0xff5c8a, 0x38d6ff, 0xffd23f, 0x7cfc6a][Math.round(w.n) % 4], 0x222222)), s = flat(1.5, 0x000000, 0.45); s.position.y = 0.07; b.scale.setScalar(1.25); g.add(s); g.add(b); g.userData.b = b; g.userData.s = s; return own(g); },
      pose(m, w) { const t = w.t - 0.5, b = m.userData.b, k = clamp(1 - t / 1.6, 0.15, 1); b.visible = t < 0.9; b.position.y = 1.2 + (t > 0 ? 24 * t + 9 * t * t : 9 * Math.sin(Math.min(1, -t / 0.5) * Math.PI) * 0.35); m.userData.s.scale.set(k, 1, k); }
    },
    /* la boule géante du paquet mystère : elle roule devant son lanceur et écrase tout */
    boule: {
      y: 2.1, rs: 1.9, rl: 2, how: 'squash', keep: 1, safe: 1, high: 3.5, stop: 1,
      step(F, w, g, dt) { w.s = Track.wrap(w.s + w.v * dt); w.lat = clamp(w.lat + Math.cos(w.t * 1.7) * 4 * dt, -Track.HW + 1.6, Track.HW - 1.6); return false; },
      make() { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 1), new THREE.MeshLambertMaterial({ color: 0xff7ad1, emissive: 0x401030, flatShading: true })); m.rotation.order = 'YXZ'; return own(m); },
      pose(m, w, f, dt) { m.rotation.y = f.th; m.rotation.x += w.v * dt / 2.1; }
    },
    /* choses laissées par les pouvoirs des voitures : caisses du pick-up, fumée noire, tornade */
    caisse: { y: 0.55, rs: 0.7, rl: 0.55, how: 'caisse', stop: 1, make: () => own(new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.1, 1.15), lam(0xb9834a, 0x2a1a0a))), pose() {} },
    nuage: { y: 0, rs: 2.5, rl: 2.35, how: 'fumee', keep: 1, make: () => new THREE.Group(), pose(m, w, f, dt) { const p = m.position; if (Math.random() < dt * 14) FX.smoke(p.x + (Math.random() - 0.5) * 4, p.y + 0.6, p.z + (Math.random() - 0.5) * 4, 0, 1.2, 0, 1.6, 1.5, 0.05, 0.05, 0.06, 0.8); } },
    tornade: {
      y: 0, rs: 2.6, rl: 2.45, how: 'tornade', keep: 1,
      step(F, w, g, dt) { w.s = Track.wrap(w.s + w.v * dt); w.lat = clamp(w.lat + Math.sin(w.t * 5) * 5 * dt, -Track.HW, Track.HW); return false; },
      make: () => own(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 0.5, 7, 12, 6, true).translate(0, 3.5, 0), new THREE.MeshBasicMaterial({ color: 0xe9d8f5, transparent: true, opacity: 0.5, wireframe: true }))), pose(m, w) { m.rotation.y = w.t * 11; }
    },
    shield: { y: 0.5, rs: 0, rl: 0, make: () => own(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 6).rotateX(Math.PI / 2), lam(0x38d6ff, 0x0c4a60))), pose: spin }          // seulement tenu derrière soi
  };
})();

Object.assign(FUN_ITEMS, {
  oil: { n: 'Huile', d: 'Une flaque derrière toi : on y glisse longtemps', w: [2.6, 1.3, 0.3], col: '#8a6cff', def: 1, use: (F, c, id) => F.drop(c, id, 'oil', 18), ai: (F, c) => F.near(c, -22, -3) || c.fitT < -9 },
  triple: { n: 'Triple tir', d: 'Trois missiles tout droit, un par appui', w: [0.3, 1.6, 1.4], col: '#ff8a3d', count: 3, def: 1, held: 'proj', use: (F, c, id) => F.shoot(c, id, 1), ai: (F, c) => F.near(c, 4, 45) },
  magnet: { n: 'Aimant', d: 'Il retient la voiture devant toi et te tire vers elle', w: [0, 1.8, 1.4], col: '#ff4d6d', road: 1, aim: (F, c) => F.target(c, 80), use: (F, c) => { const o = Game.cars[c.ftg]; if (!o) { F.boost(c, 1); return; } c.fmg = 2.4; F.boost(c, 2.2); if (F.mine(o)) F.hurt(o, 'magnet', c); }, ai: (F, c) => F.near(c, 5, 75) },
  rocket: { n: 'Fusée', d: 'Elle te conduit toute seule, très vite, et rien ne t\'arrête', w: [0, 0.2, 1.8], col: '#ff5040', road: 1, use: (F, c) => { c.frk = 3.4; c.fmT = c.fqT = c.fsT = 0; F.boost(c, 3.8); }, ai: () => true },
  ink: { n: 'Encre', d: 'Elle salit l\'écran de tous ceux qui sont devant', w: [0, 1, 1.1], col: '#5b6cff', use: (F, c) => F.all(c, (o) => F.ahead(o, c), 'ink'), ai: (F, c) => c.fitT < -1 },
  wall: { n: 'Mur de pneus', d: 'Une barrière posée derrière toi', w: [2.2, 1, 0.2], col: '#c8ced8', def: 1, use: (F, c, id) => F.drop(c, id, 'wall', 20), ai: (F, c) => F.aimed(c) || F.near(c, -24, -4) || c.fitT < -9 },
  swap: { n: 'Échange', d: 'Tu prends la place de la voiture devant toi', w: [0, 0.6, 0.7], col: '#2fd6a3', road: 1, aim: (F, c) => F.target(c, 130, (o) => o.lapNo === c.lapNo && !(o.fsh > 0) && !(o.fsw > 0) && Math.sign(Track.sSigned(o.pj.s)) === Math.sign(Track.sSigned(c.pj.s))), use: (F, c) => { const o = Game.cars[c.ftg]; if (!o) { F.boost(c, 1.3); return; } F.swap(c, o); }, ai: (F, c) => F.near(c, 25, 120) },
  bell: { n: 'Cloche', d: 'DONG ! Tout ce qui est près de toi s\'arrête, missiles compris', w: [1.6, 1, 0.3], col: '#ffd23f', use: (F, c) => { F.all(c, (o) => Math.hypot(o.x - c.x, o.z - c.z) < 15, 'bell'); for (const w of F.S.W) if (w.o !== c.idx && Math.abs(Track.wrapDelta(w.s, c.pj.s)) < 28) w.t = 0; F.ring(c, '#ffd23f', 15); Sound.beep(196, 0.9, 0.35); Sound.beep(392, 0.6, 0.2); }, ai: (F, c) => F.aimed(c) || F.near(c, -9, 9) },
  ghost: { n: 'Fantôme voleur', d: 'Tu traverses tout, et tu voles un objet', w: [0.3, 1.3, 0.8], col: '#e6ecff', aim: (F, c) => { let g = -1, bd = 1e9; for (const o of Game.cars) { if (o === c || !F.alive(o) || o.finished || !o.fit || o.fsh > 0) continue; const d = Math.abs(F.gap(o, c)); if (d < bd) { bd = d; g = o.idx; } } return g; },
    use: (F, c) => { c.fgh = 5; const o = Game.cars[c.ftg]; if (!o || !o.fit) return; if (!c.net) { c.fit = o.fit; c.fic = o.net ? 1 : o.fic; c.fitT = 2; if (c === Game.player) Game.toast(T('Objet volé : {n} !', { n: T(FUN_ITEMS[c.fit].n) }), 1600); } if (F.mine(o)) F.hurt(o, 'steal', c); }, ai: (F, c) => F.near(c, -6, 20) || c.fitT < -6 },
  /* rares et fous */
  hole: { n: 'Trou noir', d: 'Il s\'ouvre loin devant et aspire tout le monde', w: [0, 0.35, 0.5], col: '#c05cff', rare: 1, use: (F, c, id) => F.put(c, 'hole', id, 55, { lat: 0, t: 6.5 }), ai: (F, c) => F.near(c, 35, 75) },
  clone: { n: 'Clone', d: 'Un double roule avec toi et prend le prochain coup', w: [0.8, 0.4, 0.2], col: '#ffe08a', rare: 1, use: (F, c, id) => F.put(c, 'clone', id, -3.2, { t: 14 }), ai: () => true },
  rain: { n: 'Pluie de ballons', d: 'Des ballons géants tombent devant : regarde les ombres', w: [0, 0.4, 0.5], col: '#ff5c8a', rare: 1, road: 1, use: (F, c, id) => { const A = Game.cars.filter((o) => F.alive(o) && !o.finished && F.ahead(o, c)).sort((a, b) => b.rank - a.rank); for (let i = 0; i < 10; i++) { const o = A[i % Math.max(1, A.length)] || c, h = hash2(id % 977 + i, 31); F.S.W.push({ k: 'ball', id: id + (i + 1) / 64, n: i, s: Track.wrap(o.pj.s + o.vf * (2.1 + 0.25 * i) * 0.85 + (h - 0.5) * 16), lat: (hash2(id % 977 + i, 57) - 0.5) * 1.7 * Track.HW, v: 0, o: c.idx, g: -1, t: 2.1 + 0.25 * i, gr: 0 }); } }, ai: (F, c) => c.fitT < -1 },
  slow: { n: 'Temps ralenti', d: 'Tout le monde ralentit, sauf toi', w: [0, 0.3, 0.6], col: '#7fd3ff', rare: 1, use: (F, c) => { F.all(c, () => true, 'slow'); F.ring(c, '#7fd3ff', 30); }, ai: () => true },
  mystery: { n: 'Paquet mystère géant', d: 'Boule géante, méga turbo ou super étoile : surprise !', w: [0.15, 0.35, 0.6], col: '#ff7ad1', rare: 1, road: 1, use: (F, c, id) => {
    const k = Math.floor(hash2(id % 977, 77) * 3); if (!k) F.put(c, 'boule', id, c.hl + 5, { v: F.dirOf(c) * clamp(Math.abs(c.vf) + 12, 28, 80), lat: 0, t: 7 }); else if (k === 1) { F.boost(c, 4.5); c.fgT = 4.5; c.fmT = 0; } else { c.fsh = 12; c.fim = 5; F.boost(c, 3); }
    if (c === Game.player) Game.toast(T(['Boule géante !', 'Méga turbo !', 'Super étoile !'][k]), 1600); }, ai: () => true }
});

/* l'échange de place : annoncé, puis fait au même instant chez tous ; chacun ne déplace que ses voitures */
Object.assign(Fun, {
  swap(c, o) {
    c.fsw = o.fsw = 0.45; Fun.swaps.push([c.idx, o.idx]); for (const x of [c, o]) Fun.ring(x, '#2fd6a3', 4);
    if (o === Game.player) Game.toast(T('Échange de place !'), 1600); Sound.beep(520, 0.12, 0.15); Sound.beep(780, 0.2, 0.15);
  },
  swapStep() {
    const S = Fun.swaps; for (let i = S.length - 1; i >= 0; i--) {
      const a = Game.cars[S[i][0]], b = Game.cars[S[i][1]]; if (!a || !b) { S.splice(i, 1); continue; } if (a.fsw > 0) continue; S.splice(i, 1); if (!Fun.alive(a) || !Fun.alive(b) || a.finished || b.finished) continue;
      const P = [a, b].map((c) => ({ x: c.x, z: c.z, th: c.th, vx: c.vx, vz: c.vz, s: c.pj.s }));
      [a, b].forEach((c, k) => { if (!Fun.mine(c)) { c.fsw = -1; return; } const q = P[1 - k], v = Math.max(Math.hypot(q.vx, q.vz), 0.8 * Math.hypot(P[k].vx, P[k].vz)); c.x = q.x; c.z = q.z; c.th = q.th; c.vx = Math.sin(q.th) * v; c.vz = Math.cos(q.th) * v; c.w = 0; c.fdir = c.fvs = c.fch = 0; c.fim = Math.max(c.fim, 1); Track.project(c.x, c.z, c.pj, q.s); });
    }
  },
  /* anneau de fumée qui s'ouvre (image seulement) */
  ring(c, hex, r) { const q = rgb(parseInt(hex.slice(1), 16)); for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * Math.PI; FX.smoke(c.x + Math.cos(a), c.y + 0.4, c.z + Math.sin(a), c.vx * 0.6 + Math.cos(a) * r * 1.6, 0.4, c.vz * 0.6 + Math.sin(a) * r * 1.6, 0.35, 0.5, q[0], q[1], q[2], 0.85, 1.6); } }
});

Object.assign(FUN_ART, (() => {
  const S = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + d + '</svg>', L = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"';
  return {
    oil: S('<path d="M12 2.500c3 4 4.500 6.400 4.500 8.500a4.500 4.500 0 0 1-9 0c0-2.100 1.500-4.500 4.500-8.500z"/><ellipse cx="12" cy="19.500" rx="10" ry="2.700"/>'),
    triple: S('<path d="M12 2l2.500 4v6h-5V6zM5 9l2.300 3.500V18H2.700v-5.500zM19 9l2.300 3.500V18h-4.600v-5.500zM10 14h4l-2 5z"/>'),
    magnet: S('<path d="M3 3h5v9a4 4 0 0 0 8 0V3h5v9a9 9 0 0 1-18 0z"/><path d="M3 3h5v3.500H3zM16 3h5v3.500h-5z" fill="#fff"/>'),
    rocket: S('<path d="M12 1.500c3.500 3 4.800 6.500 4.800 10L19.500 15v4l-4.500-2h-6l-4.500 2v-4l2.700-3.500c0-3.500 1.300-7 4.800-10zM12 7a2.200 2.200 0 1 0 0 4.400A2.200 2.200 0 0 0 12 7zM9.500 18.500h5L12 23z"/>'),
    ink: S('<path d="M12 3a7 7 0 0 0-7 7c0 2.300.9 3.700 1.600 4.700-.6 1.800-2 2.300-3.100 2.300.9 1.900 3.300 2 4.800.6 0 1.800-.5 2.800-1.300 3.700 2.300.2 3.700-1 4.200-2.800h1.600c.5 1.800 1.900 3 4.200 2.800-.8-.9-1.300-1.900-1.300-3.700 1.500 1.400 3.900 1.300 4.800-.6-1.100 0-2.500-.5-3.100-2.300.7-1 1.600-2.400 1.600-4.700a7 7 0 0 0-7-7zM9.500 9a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3zm5 0a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3z"/>'),
    wall: S('<g ' + L + '><circle cx="6" cy="17" r="3.500"/><circle cx="18" cy="17" r="3.500"/><circle cx="12" cy="7" r="3.500"/><path d="M12 14v6M9.500 17h5"/></g>'),
    swap: S('<path d="M7 3L2 8l5 5V9.500h9v-3H7zM17 11l5 5-5 5v-3.500H8v-3h9z"/>'),
    bell: S('<path d="M12 2a2 2 0 0 1 2 2c3 .9 4.500 3.400 4.500 6.500 0 4 1 5.500 2.500 6.500v1.500H3V17c1.500-1 2.500-2.500 2.500-6.500C5.500 7.400 7 4.900 10 4a2 2 0 0 1 2-2zM9.500 20h5a2.500 2.500 0 0 1-5 0z"/>'),
    ghost: S('<path d="M10 3a6.500 6.500 0 0 0-6.500 6.500V21l2.200-1.800L7.900 21l2.100-1.800 2.100 1.800 2.200-1.800 2.200 1.800V9.500A6.500 6.500 0 0 0 10 3zM7.800 8.200a1.400 1.600 0 1 1 0 3.200 1.400 1.600 0 0 1 0-3.200zm4.600 0a1.400 1.600 0 1 1 0 3.200 1.400 1.600 0 0 1 0-3.200z"/><path d="M18.500 11h4v4h-4z"/>'),
    hole: S('<circle cx="12" cy="12" r="4"/><g ' + L + '><path d="M4 12a8 8 0 0 1 13-6.200M20 12a8 8 0 0 1-13 6.200"/></g>'),
    clone: S('<circle cx="8" cy="7" r="4"/><path d="M1.500 20c0-5 2.500-7.500 6.500-7.500s6.500 2.500 6.500 7.500z"/><path d="M14 3.300a4 4 0 0 1 0 7.400M17 12.800c3.500.8 5.500 3.200 5.500 7.200h-4" ' + L + '/>'),
    rain: S('<circle cx="7" cy="7" r="4.500"/><circle cx="17" cy="10" r="4.500"/><ellipse cx="7" cy="19.500" rx="4" ry="1.600" opacity=".6"/><ellipse cx="17" cy="20.500" rx="4" ry="1.600" opacity=".6"/>'),
    slow: S('<path d="M5 2h14v3c0 3-2.500 5-4.500 7 2 2 4.500 4 4.500 7v3H5v-3c0-3 2.500-5 4.500-7C7.500 10 5 8 5 5zM12 13.500L8 19h8z"/>'),
    mystery: S('<path d="M3 8h18v4H3zM4.500 13.500h6.300V22H4.500zM13.200 13.500h6.300V22h-6.300zM12 7C9 7 6.500 6 6.500 4S9.500 1.500 12 5.500C14.500 1.500 17.500 2 17.500 4S15 7 12 7z"/>')
  };
})());

Object.assign(I18N.en, {
  'Un bon coup d\'accélérateur': 'A good burst of speed', 'Il arrête le prochain objet qui te vise': 'It stops the next item aimed at you', 'Pose-la derrière toi, ou garde-la pour te protéger': 'Drop it behind you, or keep it as protection', 'Il suit la voiture devant toi': 'It follows the car ahead of you', 'Un saut par-dessus tout': 'A jump over everything', 'Tous ceux devant toi rapetissent': 'Everyone ahead of you shrinks', 'Tu grandis et tu écrases les autres': 'You grow and squash the others',
  'Huile': 'Oil', 'Une flaque derrière toi : on y glisse longtemps': 'A puddle behind you: others slide on it', 'Triple tir': 'Triple shot', 'Trois missiles tout droit, un par appui': 'Three straight missiles, one per press', 'Aimant': 'Magnet', 'Il retient la voiture devant toi et te tire vers elle': 'It holds back the car ahead and pulls you to it',
  'Elle te conduit toute seule, très vite, et rien ne t\'arrête': 'It drives for you, very fast, and nothing stops you', 'Encre': 'Ink', 'Elle salit l\'écran de tous ceux qui sont devant': 'It splashes the screen of everyone ahead', 'Mur de pneus': 'Tyre wall', 'Une barrière posée derrière toi': 'A barrier dropped behind you', 'Échange': 'Swap', 'Tu prends la place de la voiture devant toi': 'You take the place of the car ahead',
  'Cloche': 'Bell', 'DONG ! Tout ce qui est près de toi s\'arrête, missiles compris': 'DONG! Everything near you stops, missiles included', 'Fantôme voleur': 'Thieving ghost', 'Tu traverses tout, et tu voles un objet': 'You pass through everything and steal an item', 'Trou noir': 'Black hole', 'Il s\'ouvre loin devant et aspire tout le monde': 'It opens far ahead and sucks everyone in',
  'Clone': 'Clone', 'Un double roule avec toi et prend le prochain coup': 'A double drives with you and takes the next hit', 'Pluie de ballons': 'Balloon rain', 'Des ballons géants tombent devant : regarde les ombres': 'Giant balloons fall ahead: watch the shadows', 'Temps ralenti': 'Slow motion', 'Tout le monde ralentit, sauf toi': 'Everyone slows down, except you',
  'Paquet mystère géant': 'Giant mystery box', 'Boule géante, méga turbo ou super étoile : surprise !': 'Giant ball, mega turbo or super star: surprise!', 'Boule géante !': 'Giant ball!', 'Méga turbo !': 'Mega turbo!', 'Super étoile !': 'Super star!', 'Échange de place !': 'Places swapped!', 'Objet volé : {n} !': 'Item stolen: {n}!',
  'C\'était un clone ! Tu pars en toupie': 'It was a clone! You spin out', 'Un ballon sur la tête !': 'A balloon on your head!', 'Avalé par le trou noir !': 'Swallowed by the black hole!', 'Un mur de pneus !': 'A tyre wall!', 'DONG ! Arrêté net': 'DONG! Stopped dead', 'De l\'huile ! Ça glisse': 'Oil! It is slippery', 'De l\'encre plein l\'écran !': 'Ink all over the screen!', 'Temps ralenti !': 'Slow motion!', 'Un aimant te retient !': 'A magnet is holding you back!', 'Un fantôme a volé ton objet !': 'A ghost stole your item!', 'Ton clone a pris le coup !': 'Your clone took the hit!'
});
