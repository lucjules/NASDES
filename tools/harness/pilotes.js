#!/usr/bin/env node
'use strict';
/* Le pilote dans sa voiture (js/06k-pilotes.js, docs/PERSONNAGES.md) : pour chaque sport et chaque modèle (époques comprises), trois carrures, droit et braqué des deux côtés :
   - aucun morceau du corps ne sort de la carrosserie (la mesure est celle de tools/perso/studio.js : tôle entre l'os et la peau, point visible de dehors) ;
   - les jambes ne se voient pas de côté, sauf sur un kart et une tondeuse ;
   - après deux gros chocs, le corps suit le siège et le casque ;
   - la tête est dans le casque, les paumes sur le volant ; les adversaires ont leur corps figé, et tout est rendu quand la voiture est refaite.
   Usage : node tools/harness/pilotes.js [--disc=kart,sprint] [--detail] */
process.env.OVALIA_RAPIDE = process.env.OVALIA_RAPIDE || '2';
const L = require('./lib.js'), { PERCE } = require('../perso/studio.js'), arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const DETAIL = process.argv.includes('--detail'), MAX_PTS = 12, MAX_JAMBES = 70, OUVERT = ['kart', 'mower'];
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1, seen: { how: 1, intro: 1 } }, opt: { quality: 7, qv: 4 } }) }, viewport: { width: 640, height: 360 }, timeout: 120000 }); let bad = 0;
  const ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) bad++; }; ok(await page.evaluate(() => Perso.load()), 'le corps se charge'); await page.evaluate(PERCE);
  const D = arg('disc', '') ? arg('disc', '').split(',') : await page.evaluate(() => Pilotes.SPORTS());
  for (const d of D) {
    const r = await page.evaluate((d) => {
      const G = NASDES.Game; G.raceDiscId = d; G.trackOverride = DISCIPLINES.find((x) => x.id === d).tracks[0]; G.startRace(4242); const p = G.player, k = p.kind, out = [], v = new THREE.Vector3(), I = new THREE.Matrix4(), near = G.cars.filter((c) => c !== p && !c.absent), o = { k, riv: near.filter((c) => c.pil && c.pil.G).length, n: near.length };
      const nb = Modeles.count(k), tot = Math.max(nb, Modeles.any(k, 99) + 1);          // après les modèles d'aujourd'hui, les voitures d'époque : une seule carrure
      for (let m = 0; m < tot; m++) {
        rebuildCar(p, k, Object.assign({}, p.livery, { mdl: m })); if (!p.pil) { out.push({ m, corps: 0 }); continue; } const P = p.pil.P;
        for (const [nm, look] of [['joueur', {}], ['large', { corpulence: 1, muscle: 1, epaules: 1 }], ['fine', { sexe: 'f', age: 22, corpulence: -0.4 }]].slice(0, m < nb ? 3 : 1)) {
          Pilotes.attach(p, P, look); const q = p.pil.p, w = { m, nm, corps: 1, n: 0, max: 0, jambes: 0, ou: '' };
          for (const b of [0, 0.6, -0.6]) { q.o.braque = b; q.pose(Perso.GESTES.volant(1, q, q.o)); const e = window.__perce(p), n = Object.values(e.ou).reduce((a, x) => a + (x[1] > 0.01 ? x[0] : 0), 0); if (n > w.n) Object.assign(w, { n, max: e.max, ou: Object.entries(e.ou).filter(([, x]) => x[1] > 0.01).map(([a, x]) => a + ' ' + Math.round(x[1] * 100) + ' cm en ' + x.slice(2)).join(' ; ') }); w.jambes = Math.max(w.jambes, e.jambes);
            if (!b) { I.copy(p.pivot.matrixWorld).invert(); const s = q.G.skull; v.set(0, s.y, s.cz).applyMatrix4(q.head.matrixWorld).applyMatrix4(I); w.tete = +v.distanceTo(new THREE.Vector3(...P.head)).toFixed(3); w.main = 0; for (const h of ['L', 'R']) { q.paume(h, v).applyMatrix4(I); const y = (v.y - P.wheel[1]), z = v.z - P.wheel[2]; w.main = Math.max(w.main, +Math.abs(Math.hypot(v.x - P.wheel[0], y, z) - P.wheel[3]).toFixed(3)); } } }
          out.push(w);
        }
      }
      /* deux gros chocs de côté : le siège et le casque se déplacent, le corps doit suivre ; tôle remise à neuf : il revient */
      o.choc = [p, near.find((c) => c.pil && c.pil.G)].filter(Boolean).map((c) => {
        const q = c.pil, F = q.F, moy = (B) => { const R = c.restPos, m = [0, 0, 0]; let n = 0; for (let i = 0; i < R.length / 3; i++) if (Math.hypot(R[i * 3] - F.B[0], R[i * 3 + 1] - F.B[1], R[i * 3 + 2] - F.B[2]) < 0.17) { n++; for (let j = 0; j < 3; j++) m[j] += B[i * 3 + j]; } return new THREE.Vector3(...m).divideScalar(n || 1); };
        for (const [x, z] of [[1, 0.1], [0.7, 1]]) dentCar(c, { lx: x * c.hw, lz: z * c.hl, dx: -x, dz: -0.3 * z, amt: 34, seq: c.dents++ });
        const m0 = moy(c.restPos), m1 = moy(c.geo.attributes.position.array); Pilotes.suivre(c, q); const t = m0.clone().applyQuaternion(q.h.quaternion).add(q.h.position), e = { bouge: +m0.distanceTo(m1).toFixed(3), ecart: +t.distanceTo(m1).toFixed(3) };
        c.geo.attributes.position.array.set(c.restPos); c.geo.attributes.position.needsUpdate = true; c.dents = 0; Pilotes.suivre(c, q); e.retour = +q.h.position.length().toFixed(3); return e;
      });
      const a = p.pil; rebuildCar(p, k, p.livery); o.refait = !!p.pil && p.pil !== a && !(a && a.m && a.m.parent); o.out = out; return o;
    }, d);
    const W = r.out, pas = W.filter((w) => !w.corps), P = W.filter((w) => w.corps && w.n > MAX_PTS), J = OUVERT.includes(r.k) ? [] : W.filter((w) => w.jambes > MAX_JAMBES), T = W.filter((w) => w.tete > 0.05), H = W.filter((w) => w.main > 0.06), dire = (A, f) => A.slice(0, 3).map((w) => 'modèle ' + w.m + ' ' + w.nm + ' : ' + f(w)).join(' | ');
    ok(r.choc.length && r.choc.every((e) => e.ecart < 0.05 && e.retour < 0.01), d + ' : après un choc, le corps reste dans son siège et sous son casque ' + JSON.stringify(r.choc));
    ok(!pas.length && !P.length && !J.length && !T.length && !H.length && r.refait && r.riv === r.n, d + ' (' + r.k + ', ' + new Set(W.map((w) => w.m)).size + ' modèle(s), ' + r.riv + '/' + r.n + ' adversaires) ' + [pas.length && 'sans corps : modèle ' + pas.map((w) => w.m), P.length && 'ça dépasse, ' + dire(P, (w) => w.n + ' points, ' + w.ou), J.length && 'jambes visibles, ' + dire(J, (w) => w.jambes + ' points'), T.length && 'tête hors du casque, ' + dire(T, (w) => w.tete + ' m'), H.length && 'mains hors du volant, ' + dire(H, (w) => w.main + ' m'), !r.refait && 'l\'ancien corps reste'].filter(Boolean).join(' · '));
    if (DETAIL) for (const w of W) console.log('       ' + JSON.stringify(w));
  }
  ok(!errs.length, 'aucune erreur ' + errs.slice(0, 2).join(' | ')); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})();
