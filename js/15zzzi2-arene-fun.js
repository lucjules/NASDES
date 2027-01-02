'use strict';
/* =====================================================================
   9zzzi2. ARÈNES DU FUN : ballons à crever (docs/MOTEUR-FUN.md)
   Chaque voiture porte trois ballons. Un objet reçu, un choc d'une voiture en turbo ou l'écrasement par un géant en crève un ; plus de ballon,
   plus de course. À la fin du temps, celui à qui il en reste le plus gagne ; à égalité, celui qui en a crevé le plus.
   Aucune conduite ni aucun objet ici : tout vient du moteur du fun (Fun.onHurt, Fun.onTouch). Le déroulement (élimination, temps, classement)
   est celui du derby (15zd-modes.js), avec Game.derby.fun = 1. Un autre jeu d'arène se fait de la même façon.
   Sur chaque voiture : fbl ballons restants · fkl ballons crevés chez les autres.
   ===================================================================== */
const Arene = (() => {
  const N = 3, TIME = 120, LIEUX = ['derbyarena', 'stadium', 'lawn', 'dirt3', 'derbyneige'];          // petites arènes : on se croise tout le temps
  const on = () => !!(Game.derby && Game.derby.fun === 1);
  const lieu = () => { const L = LIEUX.filter((t) => TRACKS[t]), q = Save.quick.last.track; return L[Math.floor(Math.random() * L.length)] || q; };
  let grp = null, sets = new Map(), geo = null;
  const COL = [0xff4d6d, 0xffd23f, 0x38d6ff];
  function clear() { if (grp) Game.scene.remove(grp); grp = null; sets.clear(); Fun.onHurt = Fun.onTouch = Fun.onStep = null; }
  /* départ (Game.funStart) : rien si la course n'est pas une arène */
  function start(G) {
    clear(); for (const c of G.cars) { c.fbl = 0; c.fkl = 0; } if (!on()) return;
    if (!geo) geo = { b: new THREE.SphereGeometry(0.34, 12, 10), s: new THREE.CylinderGeometry(0.012, 0.012, 1, 4), m: COL.map((c) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 })), l: new THREE.MeshBasicMaterial({ color: 0xdfe6f0 }) };
    grp = new THREE.Group(); G.scene.add(grp);
    for (const c of G.cars) if (c.fun) {
      c.fbl = N; const g = new THREE.Group(); for (let i = 0; i < N; i++) { const b = new THREE.Mesh(geo.b, geo.m[i]), s = new THREE.Mesh(geo.s, geo.l), x = (i - 1) * 0.55, y = i === 1 ? 1.5 : 1.25; b.position.set(x, y, 0); b.scale.y = 1.15; s.position.set(x / 2, y / 2 - 0.2, 0); s.rotation.z = -Math.atan2(x, y); g.add(b); g.add(s); } grp.add(g); sets.set(c.idx, g);
    }
    Fun.onHurt = hit; Fun.onTouch = ram; Fun.onStep = draw; G.toast(T('Crève les ballons des autres : objets, ou un bon choc en turbo !'), 4200);
  }
  function hit(c, how, by) {
    if (how === 'bolt' || !(c.fbl > 0) || Game.derby.done) return; c.fbl--; if (by && by !== c) by.fkl++;
    for (let i = 0; i < 8; i++) FX.smoke(c.x, c.y + 2, c.z, c.vx * 0.5 + (i % 3 - 1) * 4, 2 + i % 4, c.vz * 0.5 + (i % 4 - 1.5) * 3, 0.16, 0.5, 1, 0.3 + 0.2 * (i % 3), 0.45, 0.9, 1);
    const p = Game.player; if (c === p || by === p) Sound.beep(c === p ? 300 : 1200, 0.06, 0.25); if (c === p && c.fbl) Game.detail(T(c.fbl > 1 ? 'Il te reste {n} ballons' : 'Dernier ballon !', { n: c.fbl }), 1600);
  }
  /* un choc d'une voiture en turbo crève un ballon de l'autre */
  function ram(a, b) { for (const [x, y] of [[a, b], [b, a]]) if (!y.net && x.fbT > 0 && !(y.fbT > 0) && Math.hypot(x.vx - y.vx, x.vz - y.vz) > 5) Fun.hurt(y, 'pop', x); }
  function draw(G) {
    for (const c of G.cars) { const g = sets.get(c.idx); if (!g) continue; g.visible = !c.gone && !c.out && c.fbl > 0; if (!g.visible) continue; if (c.net && c._ns && c._nsOk) c.fbl = c._ns.bl | 0;
      const k = 0.8 + 0.35 * (c.hl / 2), H = (c.head ? c.head[1] : 1.1) * (c.fbs || 1) * (c.fsz || 1); g.position.set(c.x, c.y + H, c.z); g.rotation.set(0, c.th, Math.sin(G.time * 2.2 + c.idx) * 0.12 - clamp((c.aLat || 0) * 0.02, -0.4, 0.4)); g.scale.setScalar(k);
      for (let i = 0; i < N; i++) { const v = i < c.fbl; g.children[2 * i].visible = g.children[2 * i + 1].visible = v; } }
  }
  /* adversaire sans objet : la boîte la plus proche devant lui, sauf s'il tient déjà sa proie */
  const _t = { x: 0, z: 0, vx: 0, vz: 0 }, _f = {};
  function cible(c, prey) {
    if (c.fit || (prey && Math.hypot(prey.x - c.x, prey.z - c.z) < 11)) return null; const B = Fun.layout().boxes; let best = null, bd = 70;
    for (let i = 0; i < B.length; i++) { const b = B[i]; if (Fun.S.cd[i] > 0) continue; const e = Math.abs(Track.wrapDelta(b.s, c.pj.s)) + 0.5 * Math.abs(b.lat - c.pj.lat); if (e > 90 || e >= bd) continue; Track.frame(b.s, _f); const x = _f.x + _f.lx * b.lat - c.x, z = _f.z + _f.lz * b.lat - c.z, d = Math.hypot(x, z), q = d * (1.6 - 0.6 * (x * Math.sin(c.th) + z * Math.cos(c.th)) / Math.max(1, d)); if (q < bd) { bd = q; best = b; _t.x = x + c.x; _t.z = z + c.z; } }
    return best ? _t : null;
  }
  const gap = (c) => (c.out || c.derbyOut ? T('ÉLIMINÉ') : '●'.repeat(c.fbl));
  return { on, lieu, start, cible, gap, LIEUX, N, TIME };
})();

Object.assign(I18N.en, {
  'Jeu': 'Game', 'Course': 'Race', 'Ballons à crever': 'Balloon battle', 'BALLONS': 'BALLOONS', 'EN JEU {a}/{b}': 'IN PLAY {a}/{b}',
  'Crève les ballons des autres : objets, ou un bon choc en turbo !': 'Pop the others\' balloons: items, or a good hit at turbo speed!',
  'Il te reste {n} ballons': '{n} balloons left', 'Dernier ballon !': 'Last balloon!', 'Ballon crevé !': 'Balloon popped!', 'Plus de ballon : éliminé !': 'No balloon left: you are out!',
  'FIN DE LA PARTIE': 'GAME OVER', 'plus de ballon': 'no balloon left', '{n} ballon(s) gardé(s), {k} crevé(s)': '{n} balloon(s) kept, {k} popped',
  'Arène : trois ballons chacun, deux minutes. L\'arène change à chaque partie.': 'Arena: three balloons each, two minutes. The arena changes every game.', '{n} voitures · 2 min': '{n} cars · 2 min', 'Dernier en jeu : victoire !': 'Last one standing: victory!', 'Temps écoulé : tu termines {r}': 'Time is up: you finish {r}'
});
