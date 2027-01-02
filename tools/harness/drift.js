#!/usr/bin/env node
'use strict';
/* Le drift (docs/DRIFT.md), conduit au clavier comme un débutant : il voit le virage avec un quart de seconde de retard, appuie à fond, garde les gaz,
   et ne fait que trois gestes : tourner, un coup de frein à main, lâcher.
   A. Facile : trois virages enchaînés en moins de 30 s, sans sortir ; au gaz seul aussi ; Réaliste : il y arrive aussi, avec des fautes.
   B. Volant lâché : la voiture est droite (6° au plus) en moins d'une seconde, et, en Facile, reste sur la route.
   C. Formats : solo 1 voiture, côte à côte 2, duel 2, équipe 4, parcours libre 1 ; chacun va au bout et dit son résultat ; l'adversaire marque.
   D. Leçon : ses quatre gestes se valident l'un après l'autre et elle ne revient pas.
   E. Une même course donne les mêmes points.
   Usage : node tools/harness/drift.js   Code de sortie 1 s'il y a un échec. */
const L = require('./lib.js');
const ROBOT = `window.Robot = (() => {
  const DT = 1 / 60, down = {}, key = (c, on) => { if (!!down[c] === on) return; down[c] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, bubbles: true })); };
  let Q = [], hand = 0, was = 0, i = 0;
  return { reset() { for (const k in down) key(k, false); Q = []; hand = was = i = 0; },
    pas(main) {
      const G = Game, p = G.player, v = Math.hypot(p.vx, p.vz), s = p.pj.s, f = {}, a = {}, b = {}; i++;
      Track.frame(s + 4 + 0.45 * v, a); Track.frame(s + 4 + v, b); const c = normAngle(b.th - a.th) / Math.max(4, 0.55 * v); let d = Math.abs(c) * v * v / 9 > 0.35 ? Math.sign(c) : 0;
      if (!d) { Track.frame(s + 8 + 0.8 * v, f); const e = normAngle(Math.atan2(f.x - p.x, f.z - p.z) - Math.atan2(p.vx, p.vz)); if (Math.abs(e) > 0.05) d = Math.sign(e) * (Math.abs(e) > 0.2 ? 0.9 : 0.5); }
      Q.push(d); const q = Q.length > (Robot.ret || 15) ? Q.shift() : 0, turn = Math.abs(q) === 1; if (turn && !was) hand = 0.35; was = turn; hand -= DT;
      const on = Math.abs(q) > 0.8 || (q && i % 18 < 7); key('KeyA', on && q > 0); key('KeyD', on && q < 0); key('KeyW', G.race.state === 'green'); key('Space', main && turn && hand > 0);
      Input.update(DT); G.update(DT);
    } };
})();`;
const meta = (l) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, phys: 0 }, meta: { tuto: 1, dr: { l, c: 0, n: {} } }, quick: { last: { cat: 'drift', track: 'drift', skill: 50 } } }) });
(async () => {
  const br = await L.browser(); let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t); }, all = [];
  const ouvre = async (l) => { const o = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: meta(l) }); await o.page.waitForFunction(() => !Game._loadHold, null, { timeout: 60000 }); await o.page.evaluate(ROBOT); all.push(o.errs); return o.page; };
  const un = async () => {
    const page = await ouvre(4), run = (phys, main) => page.evaluate(([phys, main]) => {
      const G = Game; G.profile.opt.phys = phys; G.raceDiscId = 'drift'; G.trackOverride = 'drift'; G.startRace(4); setPhysMode(phys); Robot.reset(); const p = G.player; let t3 = 0, off = 0, n = 0;
      for (let i = 0; i < 60 * 45; i++) { Robot.pas(main); if (G.race.state !== 'green') continue; n++; if (Math.abs(p.pj.lat) > Track.HW + 1) off++; if (p.dS.mul >= 3 && !t3) t3 = n / 60; }
      const ang = p.dS.angS / Math.max(0.1, p.dS.sec); Robot.reset(); return { t3: +t3.toFixed(1), off: +(off / 60).toFixed(1), ang: Math.round(ang), pts: Drift.total(p), note: Drift.note(p) };
    }, [phys, main]);
    const a = await run(0, true), b = await run(0, false), c = await run(1, true), d = await run(0, true), s = (o) => 'trois virages enchaînés en ' + o.t3 + ' s, ' + o.off + ' s dehors, angle moyen ' + o.ang + '°, ' + o.pts + ' points, note ' + o.note;
    ok(a.t3 > 0 && a.t3 < 30 && a.off < 2, 'A. Facile, frein à main : ' + s(a)); ok(b.t3 > 0 && b.t3 < 30, 'A. Facile, au gaz : ' + s(b)); ok(c.t3 > 0 && c.t3 < 45, 'A. Réaliste, frein à main : ' + s(c));
    ok(a.ang >= 30 && a.ang <= 60, 'A. angle moyen visible et tenable : ' + a.ang + '°'); ok(a.pts === d.pts, 'E. même course, mêmes points : ' + a.pts + ' et ' + d.pts);
    const r = await page.evaluate(() => {
      const G = Game, DT = 1 / 60, p = G.player, out = [];
      for (const phys of [0, 1]) { G.profile.opt.phys = phys; setPhysMode(phys); let n = 0, pire = 0, sort = 0;
        for (let u = 0.03; u < 1; u += 0.08) { const s = u * Track.total, r = Track.cornerRadius(s, 0), c = {}, d = {}; if (r > 200) continue; Track.frame(s, c); Track.frame(s + 8, d); const sg = Math.sign(normAngle(d.th - c.th)), v = Math.sqrt(p.P.grip * Math.min(r, 90)) * 0.85;
          p.resetDamage(); p.pit = null; p.hold = false; p.touchT = 0; p.place(s, 0); p.vx = Math.sin(p.th) * v; p.vz = Math.cos(p.th) * v; const go = (sec, st, hb) => { for (let i = 0; i < sec * 60; i++) { p.thr = 0.8; p.brk = 0; p.hb = hb; p.steer += (st - p.steer) * (1 - Math.exp(-DT / 0.09)); stepCar(p, DT); } };
          go(0.35, sg, 1); go(0.5, sg, 0); const a0 = Math.abs(Drift.angle(p)); go(1, 0, 0); n++; if (a0 > 20) pire = Math.max(pire, Math.abs(Drift.angle(p))); go(0.8, 0, 0); if (Math.abs(p.pj.lat) > Track.HW) sort++; }
        out.push({ n, pire: Math.round(pire), sort }); }
      p.hb = 0; return out;
    });
    r.forEach((o, i) => ok(o.pire <= 6 && (i || !o.sort), 'B. ' + (i ? 'Réaliste' : 'Facile') + ' : volant lâché dans ' + o.n + ' virages, ' + o.pire + '° au plus une seconde après, ' + o.sort + ' sortie(s)'));
  };
  const formats = async (F) => {
    const page = await ouvre(F ? 4 : 0);
    for (const f of F || [0]) {
      const r = await page.evaluate(async (f) => {
        const G = Game; if (f) Save.quick.last.drf = f; else delete Save.quick.last.drf; G.qTab = 'race'; G.quickGo(); for (let i = 0; i < 200 && (G.race.state === 'menu' || G._loadHold); i++) await new Promise((r) => setTimeout(r, 50)); Robot.reset();
        const p = G.player, n = G.fieldN, lec = new Set(), t = Save.quick.last.drf === 4 ? 30 : 280; for (let i = 0; i < 60 * t && !p.finished; i++) { Robot.pas(true); if (DriftJeu.state()) lec.add(DriftJeu.state().les); } const fin = p.finished; Robot.reset(); for (let i = 0; i < 60 * 12 && fin; i++) G.update(1 / 60);
        const q = { f, n, fin, lec: [...lec], rival: Math.max(0, ...G.cars.filter((c) => c !== p && !c.absent && !c.gone).map((c) => c.driftPts)), pts: Drift.total(p), titre: document.getElementById('resTitle').textContent, suite: document.getElementById('againTxt').textContent, dr: G.root.meta.dr, wins: G.profile.stats.wins };
        document.getElementById('results').classList.remove('on'); G.race.state = 'menu'; return q;
      }, f);
      const nom = ['solo', 'côte à côte', 'duel', 'équipe', 'parcours libre'][f], N = [1, 2, 2, 4, 1][f], txt = nom + ' : ' + r.n + ' voiture(s), ' + r.pts + ' points, adversaire ' + r.rival + (r.fin ? ', « ' + r.titre + ' »' : '');
      ok(r.n === N && r.pts > 300 && (N === 1 || r.rival > 300) && r.fin === (f !== 4), 'C. ' + txt);
      if (f === 0) { ok([0, 1, 2, 3, 4].every((k) => r.lec.includes(k)) && r.dr.l === 4, 'D. leçon : gestes validés ' + r.lec.join(', ')); ok(r.wins === 0 && r.dr.n.drift > 0, 'C. seul en piste : la note est gardée (' + r.dr.n.drift + '), et ce n\'est pas compté comme une victoire'); }
      if (f === 2) ok(/MANCHE 2/.test(r.suite), 'C. duel : la manche 2 est proposée');
    }
  };
  await Promise.all([un(), formats(null), formats([1, 2]), formats([3, 4])]);
  for (const e of all.flat()) { bad++; console.log('ÉCHEC  erreur de page : ' + e); }
  console.log(bad ? bad + ' échec(s)' : 'TOUT PASSE'); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
