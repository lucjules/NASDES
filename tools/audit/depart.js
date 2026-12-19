'use strict';
/* Audit 8 · Départs arrêtés : le joueur part-il plus vite que les IA ?
   Le joueur passe par ses vraies commandes (Game.playerCtrl) : le banc force l'état du clavier (Input.state) à chaque image.
   Même course, même graine, même grille, joueur à la place --slot (1 = pole), roues droites pendant les 3 premières secondes :
   - ia        : le joueur est conduit par l'IA du jeu (référence) ;
   - tient     : feux assistés, accélérateur enfoncé pendant toute la procédure (ce que fait un joueur au clavier) ;
   - attend    : feux assistés, accélère 0,22 s après l'extinction (bon réflexe) ;
   - frein     : feux réalistes, frein + gaz pendant les feux, lâche le frein 0,22 s après l'extinction ;
   - impatient : feux réalistes, accélère 0,3 s avant l'extinction, sans frein (faux départ attendu).
   Relevé : temps de réaction affiché, premier mouvement, mètres d'avance sur la voiture la plus proche à 1, 2 et 3 s, faux départ.
   Usage : node tools/audit/depart.js [--pairs=gp:road,gt:road] [--seed=7] [--slot=1] */
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const PAIRS = arg('pairs', 'gp:road,gt:road').split(',').map((x) => x.split(':')), SEED = +arg('seed', 7), SLOT = +arg('slot', 1);
const MODES = ['ia', 'tient', 'attend', 'frein', 'impatient'];

(async () => {
  const br = await L.browser();
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) }, viewport: { width: 640, height: 360 }, timeout: 90000 });
  let bad = 0;
  for (const [d, t] of PAIRS) {
    console.log('\n' + d + ':' + t + ' · joueur ' + SLOT + 'e sur la grille');
    for (const mode of MODES) {
      const r = await page.evaluate(([d, t, mode, SEED, SLOT]) => {
        const N = window.NASDES, G = N.Game, AI = N.AI, R = G.race;
        G.profile.opt.startLock = mode === 'frein' || mode === 'impatient' ? 1 : 0;
        G.raceDiscId = d; G.trackOverride = t; G.startRace(SEED);
        const p = G.player;
        if (SLOT > 0) {          // le joueur prend la place SLOT (échange avec la voiture qui l'occupe)
          const o = G.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank)[SLOT - 1];
          if (o && o !== p) {
            const A = { s: p.dist, lat: p.pj.lat, k: p.rank }, B = { s: o.dist, lat: o.pj.lat, k: o.rank };
            p.place(B.s, B.lat); p.dist = B.s; p.prevS = p.pj.s; p.rank = B.k; o.place(A.s, A.lat); o.dist = A.s; o.prevS = o.pj.s; o.rank = A.k;
            if (o.ai) { o.ai.lat = A.lat; o.ai.baseLat = A.lat; }
            if (G.gridSlots) for (const g of G.gridSlots) { if (g.c === p) { g.s = B.s; g.lat = B.lat; g.k = B.k; } else if (g.c === o) { g.s = A.s; g.lat = A.lat; g.k = A.k; } }
          }
        }
        if (mode === 'ia') { AI.make(p, G.rng, p.pj.lat, false); p.ctrl = (c, dt) => AI.control(c, dt, G); }
        else { p.ctrl = G.playerCtrl; }
        const iu = Input.update, key = { thr: 0, brk: 0 };
        Input.update = function (dt) { iu.call(Input, dt); if (mode !== 'ia') { Input.state.throttle = key.thr; Input.state.brake = key.brk; Input.state.steer = 0; } };
        const live = () => G.cars.filter((c) => !c.absent && !c.gone);
        let goT = -1, moveT = null, d0 = {}, x0 = p.x, z0 = p.z, jumpSeen = false; const out = { at: {} };
        try {
          for (let i = 0; i < 60 * 40; i++) {
            const left = R.state === 'countdown' ? R.goTime - R.t : R.state === 'grid' ? 99 : -1, el = goT >= 0 ? G.time - goT : -1;
            key.thr = 0; key.brk = 0;
            if (mode === 'tient') key.thr = 1;
            else if (mode === 'attend') key.thr = el >= 0.22 ? 1 : 0;
            else if (mode === 'frein') { key.thr = 1; key.brk = el >= 0.22 ? 0 : 1; }
            else if (mode === 'impatient') key.thr = left <= 0.3 ? 1 : 0;
            G.update(1 / 60);
            if (p._jump || p._jumpT != null) jumpSeen = true;
            if (goT < 0 && R.state === 'green') { goT = G.time; for (const c of live()) d0[c.id] = c.dist; }
            if (goT >= 0) {
              const e2 = G.time - goT;
              if (moveT == null && Math.hypot(p.x - x0, p.z - z0) > 0.5) moveT = e2;
              for (const a of [1, 2, 3]) if (!out.at[a] && e2 >= a) {
                const g = (c) => c.dist - d0[c.id], others = live().filter((c) => c !== p), best = Math.max(...others.map(g));
                out.at[a] = +(g(p) - best).toFixed(1);
              }
              if (e2 > 3.1) break;
            }
          }
        } finally { Input.update = iu; }
        const rx = live().filter((c) => c !== p && c.ai).map((c) => c.ai.react);
        return { mode, rx: p._rx != null ? +p._rx.toFixed(2) : null, move: moveT != null ? +moveT.toFixed(2) : null, jump: jumpSeen, pen: !!(p.pen || p.penS || p.secPen), at: out.at, lock: G.profile.opt.startLock,
          aiReact: rx.length ? [Math.min(...rx), rx.reduce((a, b) => a + b, 0) / rx.length, Math.max(...rx)].map((x) => +x.toFixed(2)) : [], lights: !!document.querySelector('#lights') };
      }, [d, t, mode, SEED, SLOT]);
      if (mode === 'ia') console.log('  réaction des IA [min, moy, max] ' + JSON.stringify(r.aiReact) + ' s');
      console.log('  ' + mode.padEnd(10) + 'réaction ' + (r.rx == null ? '—' : r.rx + ' s') + ' · bouge à ' + r.move + ' s · avance sur la meilleure IA : 1 s ' + r.at[1] + ' m, 2 s ' + r.at[2] + ' m, 3 s ' + r.at[3] + ' m' + (r.jump ? ' · FAUX DÉPART' : '') + (r.pen ? ' (pénalité)' : ''));
      if (mode === 'tient' && r.at[2] > 4) { bad++; console.log('    ÉCHEC : accélérateur gardé pendant les feux = encore ' + r.at[2] + ' m d\'avance à 2 s'); }
      if (mode === 'impatient' && !r.jump) { bad++; console.log('    ÉCHEC : départ anticipé non vu'); }
      if ((mode === 'frein' || mode === 'attend') && r.jump) { bad++; console.log('    ÉCHEC : faux départ sur un départ propre'); }
    }
  }
  console.log(errs.length ? '\nERR ' + errs.slice(0, 3).join(' / ') : '\naucune erreur');
  console.log(bad ? bad + ' échec(s)' : 'banc des départs : OK');
  await ctx.close(); await br.close(); L.close();
  process.exit(bad || errs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
