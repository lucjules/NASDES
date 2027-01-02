#!/usr/bin/env node
'use strict';
/* Banc du lot D de l'audit 8 : chronos et secteurs en course, DRS réglable, volet de l'aileron, push-to-pass.
   Usage : node tools/harness/secteurs-drs.js [--out=dossier] [--sec=600]
   Vérifie :
   - secteurs : pour chaque voiture, S1 + S2 + S3 du dernier tour = son dernier tour (à 0,02 s près) ; meilleurs secteurs de la course
     (R.sb) ≤ les meilleurs secteurs de chaque pilote ; meilleur tour (R.fl) = le plus petit meilleur tour ; couleurs figées (violet, vert,
     jaune) cohérentes ; tour idéal ≤ meilleur tour ;
   - affichage : encart des chronos visible en course (3 secteurs, meilleur tour, tour idéal), tes secteurs colorés sous ton chrono,
     tour de classement : dernier tour et secteurs ;
   - DRS : en Grand Prix seulement, jamais sur ovale ; un seul réglage (désactivé, automatique, à la touche) ; écart à la détection et tour
     d'ouverture respectés en course par l'IA ; époque 2026 : ailerons actifs, le mot DRS n'apparaît plus et la touche ne parle pas d'écart ;
   - DRS à la touche : autorisé en zone, il reste fermé tant que tu n'appuies pas ; il s'ouvre à l'appui et se referme au freinage ;
     automatique : il s'ouvre seul ; piste mouillée : fermé ;
   - gain en ligne droite (vitesse au bout de la plus longue zone, départ à 85 % de la vitesse de pointe) ;
   - volet : une centaine de sommets repérés sur la monoplace de Grand Prix, il s'ouvre (bord d'attaque plus haut) puis revient
     exactement au repos ;
   - push-to-pass (monoplaces d'ovale) : réserve calculée, l'appui l'active et la réserve baisse, l'IA s'en sert ;
   - aucune erreur de page. Sortie 1 si un contrôle échoue. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', 'secteurs-drs-out'), sec = +arg('sec', 600);
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };

async function race(br, disc, track, opt, field) {
  const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 3, hudv: 1, chrono: 1, laps: 2, weather: 0 }, opt || {}), meta: { tuto: 1 } }) };
  const o = await L.open(br, 'menu=0&fixedres=1&seed=11', { storage, viewport: { width: 1600, height: 900 } });
  await o.page.evaluate(([d, tr, n]) => { const G = NASDES.Game; G.setMode('quick'); G.profile.opt.weather = 0; /* la lecture d'une vieille sauvegarde remet « Variable » : une averse tirée au sort faussait le contrôle du DRS mouillé */ Save.quick.last.field = n; G.trackOverride = tr; G.raceDiscId = d; G.startRace(); }, [disc, track, field || 20]);
  return o;
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(), errs = [];

  /* 1 · Grand Prix suivi : secteurs, encart, DRS de l'IA */
  {
    const o = await race(br, 'gp', 'road');
    const start = await o.page.evaluate(() => { const G = NASDES.Game; return { on: G._drsOn, zones: Drs.zones().length, cfg: G._drsC }; });
    ok(start.on && start.zones >= 1 && start.zones <= 3, 'Grand Prix : DRS actif, ' + start.zones + ' zone(s) (réglages par défaut : ' + JSON.stringify(start.cfg) + ')');
    const log = { open: 0, bad: [], sum: new Set(), sumBad: [], chips: 0 };
    for (let k = 0; k < sec / 5; k++) {
      const r = await L.sim(o.page, 5, { drawEvery: 0 });
      if (r.err) { ok(false, 'simulation : ' + r.err); break; }
      const s = await o.page.evaluate(() => {
        const G = NASDES.Game, C = G._drsC, Z = Drs.zones(), bad = []; let n = 0;
        for (const c of G.cars) { if (!c.drs) continue; n++; const s = Track.wrap(c.pj.s); if (!Z.some((z) => Drs.inside(s, z.a, z.b)) || !(c.drsGap < C.gap) || c.lapNo < C.lap) bad.push([Math.round(s), c.drsGap, c.lapNo]); }
        /* S1 + S2 + S3 = dernier tour, pour chaque voiture dont les trois secteurs du dernier tour bouclé sont encore là */
        const sum = [], sumBad = [];
        for (const c of G.cars) {
          if (c.absent || !c.secLap) continue; const k = c.secLap, Lp = c.lapIdx - 1;
          if (k[0] === Lp && k[1] === Lp && k[2] === Lp && isFinite(c.lastLap)) { sum.push(c.id + ':' + Lp); const t = c.secLast[0] + c.secLast[1] + c.secLast[2]; if (Math.abs(t - c.lastLap) > 0.02) sumBad.push([c.tag, +t.toFixed(3), +c.lastLap.toFixed(3)]); }
        }
        Classement.chips(G); const chips = G.race.state === 'green' && G.player.lapNo >= 2 ? [...document.querySelectorAll('#lapSec i')].filter((i) => /\b(ob|pb|sl)\b/.test(i.className) && !/\bod\b/.test(i.className)).length : 0;
        return { n, bad, st: G.race.state, sum, sumBad, chips };
      });
      log.open += s.n; log.bad.push(...s.bad); for (const x of s.sum) log.sum.add(x); log.sumBad.push(...s.sumBad); log.chips += s.chips ? 1 : 0;
      if (s.st === 'finished') break;
    }
    ok(log.open > 0 && log.bad.length === 0, 'DRS de l\'IA : ouvert ' + log.open + ' relevés, toujours en zone, après détection sous l\'écart réglé, dès le tour réglé' + (log.bad.length ? ' : ' + JSON.stringify(log.bad.slice(0, 3)) : ''));
    const S = await o.page.evaluate(() => {
      const G = NASDES.Game, R = G.race, res = { sbBad: [], clsBad: [] };
      for (const c of G.cars) {
        if (c.absent || !c.secLast) continue;
        for (let j = 0; j < 3; j++) { if (isFinite(c.secBest[j]) && R.sb[j] && R.sb[j].t > c.secBest[j] + 1e-9) res.sbBad.push([c.tag, j]); if (c.secCls && c.secCls[j] && !/^(ob|pb|sl)$/.test(c.secCls[j])) res.clsBad.push([c.tag, j, c.secCls[j]]); }
      }
      let fl = Infinity; for (const c of G.cars) if (!c.absent && isFinite(c.bestLap)) fl = Math.min(fl, c.bestLap);
      res.fl = R.fl ? +R.fl.t.toFixed(3) : null; res.minBest = +fl.toFixed(3);
      res.ideal = R.sb.every(Boolean) ? +(R.sb[0].t + R.sb[1].t + R.sb[2].t).toFixed(3) : null;
      res.purple = R.sb.map((b) => b && b.c.secBest.indexOf(b.t) >= 0);
      G.towerT = 9; G.hudT = 9; G.update(1 / 60); G.drawTower();
      const ch = document.getElementById('chrono');
      res.chrono = { vis: ch.style.display, rows: ch.querySelectorAll('.cr').length, ob: ch.querySelectorAll('em.ob').length, txt: ch.textContent.slice(0, 160) };
      res.chips = [...document.querySelectorAll('#lapSec i')].map((i) => i.className + ':' + i.textContent);
      res.chipsVis = getComputedStyle(document.getElementById('lapSec')).display;
      const cols = {};
      for (const m of [2, 3]) { G.profile.opt.twGap = m; G.drawTower(); cols[m] = { hd: document.querySelector('#tower .hd span').textContent, cells: document.querySelectorAll(m === 2 ? '#tower .row em' : '#tower .row em.sc').length, col: document.querySelectorAll(m === 2 ? '#tower .row em.ob, #tower .row em.pb' : '#tower .row s.ob, #tower .row s.pb, #tower .row s.sl').length }; }
      G.profile.opt.twGap = 0; G.drawTower(); res.cols = cols;
      return res;
    });
    console.log('secteurs :', JSON.stringify({ tours: log.sum.size, fl: S.fl, minBest: S.minBest, ideal: S.ideal, chips: S.chips, chrono: S.chrono.txt }));
    ok(log.sum.size >= 20 && !log.sumBad.length, 'S1 + S2 + S3 = dernier tour sur ' + log.sum.size + ' tours relevés' + (log.sumBad.length ? ' : ' + JSON.stringify(log.sumBad.slice(0, 3)) : ''));
    ok(!S.sbBad.length && S.purple.every(Boolean), 'meilleurs secteurs de la course ≤ ceux de chaque pilote, et chacun est le meilleur de son auteur');
    ok(S.fl != null && Math.abs(S.fl - S.minBest) < 1e-3, 'meilleur tour de la course = le plus petit meilleur tour (' + S.fl + ')');
    ok(S.ideal != null && S.ideal <= S.fl + 1e-6, 'tour idéal ' + S.ideal + ' ≤ meilleur tour ' + S.fl);
    ok(!S.clsBad.length, 'couleurs des secteurs : violet, vert ou jaune');
    ok(S.chrono.vis === 'block' && S.chrono.rows >= 5 && S.chrono.ob >= 4, 'encart des chronos : ' + S.chrono.rows + ' lignes, ' + S.chrono.ob + ' temps en violet');
    ok(S.chipsVis !== 'none' && S.chips.length === 3 && S.chips.every((c) => /^(ob|pb|sl)/.test(c)) && log.chips >= 5, 'tes secteurs sous ton chrono : en couleur pendant la course (' + log.chips + ' relevés), le dernier tour à l\'arrivée (' + S.chips.join(' · ') + ')');
    ok(S.cols[2].cells >= 8 && S.cols[2].col > 0 && S.cols[3].cells >= 8 && S.cols[3].col > 0, 'tour de classement : « ' + S.cols[2].hd + ' » (' + S.cols[2].col + ' en couleur) et « ' + S.cols[3].hd + ' » (' + S.cols[3].col + ' barrettes en couleur)');
    await o.page.evaluate(() => { const G = NASDES.Game; G.profile.opt.twGap = 3; G.towerT = 9; G.update(1 / 60); G.render(); });
    await o.page.screenshot({ path: path.join(out, 'grand-prix-secteurs.png') });

    /* DRS à la touche, automatique, pluie : état posé à la main dans la plus longue zone, sans faire avancer la course */
    const K = await o.page.evaluate(() => {
      const G = NASDES.Game, p = G.player, R = G.race, z = Drs.zones()[0], C = G._drsC, res = { avant: [R.state, R.flag, !!R.formation, !!p.out, !!p.gone, +Weather.lineWet().toFixed(2)] };          // l'état où la course a laissé la voiture : elle a pu abandonner
      const keep = { out: p.out, gone: p.gone, form: R.formation, ai: p.ai, ctrl: p.ctrl, flag: R.flag, wet: Weather.wet, dry: Weather.dry, st: R.state };
      R.state = 'green'; R.flag = 'green'; p.ai = null; p.out = p.gone = false; R.formation = false; p.pit = null; p.lapNo = Math.max(p.lapNo, C.lap); p.brk = 0;
      const put = () => { const s = Track.wrap(z.a + 20); p.pj.s = s; p._drsS = s; p.drsZ = z; p.drsOk = true; };
      put(); p.drsArm = false; G.raceAids(1 / 60); res.before = p.drs; res.tagGo = document.getElementById('drsTag').className; res.hint = document.getElementById('toast').textContent;
      G.boost(); put(); G.raceAids(1 / 60); res.afterPress = p.drs;
      p.brk = 0.6; G.raceAids(1 / 60); res.afterBrake = p.drs; res.okAfterBrake = p.drsOk; p.brk = 0;
      C.mode = 1; put(); p.drsArm = false; G.raceAids(1 / 60); res.auto = p.drs;
      Weather.wet = 0.6; Weather.dry = 0; put(); G.raceAids(1 / 60); res.wet = p.drs;
      R.flag = 'yellow'; put(); G.raceAids(1 / 60); res.yellow = p.drs;
      C.mode = 2; Object.assign(R, { flag: keep.flag, state: keep.st, formation: keep.form }); p.out = keep.out; p.gone = keep.gone; Weather.wet = keep.wet; Weather.dry = keep.dry; p.ai = keep.ai; p.drs = false; p.drsArm = false;
      return res;
    });
    console.log('DRS à la touche :', JSON.stringify(K));
    ok(K.before === false && /\bgo\b/.test(K.tagGo) && K.afterPress === true, 'à la touche : autorisé en zone mais fermé sans appui (repère « ' + K.tagGo + ' »), ouvert à l\'appui');
    ok(/DRS autorisé : appuie sur X/.test(K.hint || ''), 'à la touche : le premier « autorisé » de la course dit quoi faire (« ' + (K.hint || '—') + ' »)');
    ok(K.afterBrake === false && K.okAfterBrake === false, 'à la touche : refermé au premier freinage, jusqu\'à la prochaine détection');
    ok(K.auto === true, 'automatique : ouvert sans appui');
    ok(K.wet === false && K.yellow === false, 'piste mouillée ou drapeau jaune : fermé');

    /* gain en ligne droite et volet */
    const V = await o.page.evaluate(() => {
      const G = NASDES.Game, c = G.cars.find((x) => x !== G.player && !x.absent && !x.out), z = Drs.zones()[0], res = { gain: [], len: Math.round(z.len) };
      const keep = { ctrl: c.ctrl, x: c.x, z: c.z, th: c.th, vx: c.vx, vz: c.vz, drs: c.drs, A: c.drsA, cap: c.drsCap, tire: c.tire, dmg: c.dmg, draft: c.draft };
      const run = (open, k) => {
        c.place(Track.wrap(z.a), 0); const v0 = 0.85 * c.P.vMax; c.vx = Math.sin(c.th) * v0; c.vz = Math.cos(c.th) * v0; c.draft = 0;
        c.drs = open; c.drsA = k[0]; c.drsCap = k[1]; c.thr = 1; c.brk = 0; c.steer = 0;
        const t = z.len / (0.95 * c.P.vMax); for (let i = 0; i < t * 120; i++) { c.thr = 1; c.brk = 0; c.steer = 0; stepCar(c, 1 / 120); }
        return Math.hypot(c.vx, c.vz) * 3.6;
      };
      for (const k of [[Drs.cfg(G).acc, Drs.cfg(G).cap]]) { const a = run(false, k), b = run(true, k); res.gain.push(+(b - a).toFixed(1)); }
      Object.assign(c, keep); c.drs = false;
      /* volet */
      const g = G.cars.find((x) => x !== G.player && x.kind === 'f1' && !x.absent) || c;
      if (!(g.lod >= 1)) { const lv0 = CarLOD.lv; CarLOD.lv = 1; rebuildCar(g, 'f1', g.livery); CarLOD.lv = lv0; }          // qualité basse : voiture reconstruite au détail normal (le volet n'existe pas au détail le plus bas)
      g.drs = true; for (let i = 0; i < 15; i++) syncCar(g, 1 / 60);
      const F = g._flap && g._flap.S[0], A = g.geo.attributes.position.array, Rp = g.restPos;
      res.flap = F ? { n: F.idx.length, a: +F.a.toFixed(2), lift: +Math.max(...Array.from(F.idx).map((i) => A[i * 3 + 1] - Rp[i * 3 + 1])).toFixed(3) } : null;
      g.drs = false; for (let i = 0; i < 15; i++) syncCar(g, 1 / 60);
      let e = 0; if (F) for (const i of F.idx) for (let k = 0; k < 3; k++) e = Math.max(e, Math.abs(A[i * 3 + k] - Rp[i * 3 + k]));
      res.closedErr = e;
      return res;
    });
    console.log('gain en bout de zone (' + V.len + ' m) :', V.gain.join(' / '), 'km/h · volet :', JSON.stringify(V.flap), 'écart au repos', V.closedErr.toExponential(1));
    ok(V.gain[0] > 1 && V.gain[0] < 30, 'gain du DRS : ' + V.gain[0] + ' km/h');
    ok(V.flap && V.flap.n >= 40 && V.flap.lift > 0.05 && V.flap.lift < 0.12 && V.closedErr < 1e-5, 'volet : ' + (V.flap ? V.flap.n : 0) + ' sommets, bord d\'attaque relevé de ' + (V.flap ? Math.round(V.flap.lift * 100) : 0) + ' cm, retour exact au repos');
    errs.push(...o.errs); await o.ctx.close();
  }

  /* 2 · quelles courses : jamais en GT ni sur ovale ; désactivé ; époque 2026 */
  {
    const o = await race(br, 'gt', 'road', {}, 8);
    const C = await o.page.evaluate(() => {
      const G = NASDES.Game, o = G.profile.opt, res = { gt: Drs.on(G) }; G.trackOverride = 'inter'; G.raceDiscId = 'stock'; G.startRace(3); res.oval = Drs.oval(); res.ov = Drs.on(G);
      const gp = (era) => { Save.quick.last.era = era; G.raceDiscId = 'gp'; G.trackOverride = 'road'; G.startRace(3); G.race.state = 'green'; G.race.greenTime = G.time - 60; G.player.lapNo = 4; };
      gp('gp26'); res.act = !!G.curDisc.active; res.on26 = Drs.on(G); G.player.ers = 5; G.player.p2pLeft = 0; G.player.p2pT = 0; G.raceAids(1 / 60); G.boost(); res.tag = document.getElementById('drsTag').textContent; res.msg = document.getElementById('toast').textContent;
      o.drs = 0; res.off26 = Drs.on(G); o.drs = 2; gp(''); res.gp = Drs.on(G); res.n = Drs.zones().length; o.drs = 0; res.off = Drs.on(G); o.drs = 2; return res;
    });
    console.log('courses :', JSON.stringify(C));
    ok(!C.gt && C.oval && !C.ov, 'ni en GT ni sur ovale'); ok(C.gp && C.n >= 1 && C.n <= 3 && !C.off && !C.off26, 'Grand Prix : ' + C.n + ' zones ; désactivé : aucune course');
    ok(C.act && C.on26 && !/DRS/.test(C.tag) && !/DRS|Infinity/.test(C.msg), 'époque 2026 : ailerons actifs, plus un mot de DRS (repère « ' + C.tag + ' », message « ' + C.msg + ' »)');
    errs.push(...o.errs); await o.ctx.close();
  }

  /* 3 · push-to-pass (monoplaces d'ovale) */
  {
    const o = await race(br, 'indy', 'super', {}, 16);
    const st = await o.page.evaluate(() => { const G = NASDES.Game; return { p2p: G._p2p, drs: G._drsOn, left: G.player.p2pLeft, laps: G.race.laps }; });
    ok(st.p2p && !st.drs && st.left >= 20 && st.left <= 200, 'push-to-pass : actif, réserve ' + st.left + ' s pour ' + st.laps + ' tours');
    let used = 0;
    for (let k = 0; k < 24; k++) {
      const r = await L.sim(o.page, 10, { drawEvery: 0 }); if (r.err) { ok(false, 'simulation (ovale) : ' + r.err); break; }
      used = await o.page.evaluate(() => { const G = NASDES.Game; let u = 0; for (const c of G.cars) { if (c === G.player || c.absent) continue; if (c._p2p0 == null) c._p2p0 = c.p2pLeft; u += c._p2p0 - c.p2pLeft; } return u; });
      if (await o.page.evaluate(() => NASDES.Game.race.state === 'finished')) break;
    }
    const P = await o.page.evaluate(() => {
      const G = NASDES.Game, p = G.player, R = G.race, keep = { st: R.state, flag: R.flag, out: p.out, gone: p.gone }, res = {};
      p.out = p.gone = false;          // course tirée au hasard : la voiture a pu abandonner avant la fin, et une voiture arrêtée n'a plus de push-to-pass
      R.state = 'green'; R.flag = 'green'; p.lapNo = Math.max(2, p.lapNo); p.pit = null; p.p2pLeft = Math.max(p.p2pLeft, 30); p.p2pT = 0;
      const l0 = p.p2pLeft, v0 = carPerf(p, {}).vMax; G.boost(); res.on = p.p2pT > 0; res.vk = +(carPerf(p, {}).vMax / v0).toFixed(3);
      for (let i = 0; i < 120; i++) G.p2pStep(1 / 60, true); res.spent = +(l0 - p.p2pLeft).toFixed(2);
      G.boost(); res.off = !(p.p2pT > 0); res.tag = document.getElementById('drsTag').textContent;
      Object.assign(R, { state: keep.st, flag: keep.flag }); Object.assign(p, { out: keep.out, gone: keep.gone }); return res;
    });
    console.log('push-to-pass :', JSON.stringify(P), 'secondes utilisées par l\'IA :', Math.round(used));
    ok(P.on && P.vk > 1.02 && Math.abs(P.spent - 2) < 0.05 && P.off, 'push-to-pass : l\'appui l\'active (vitesse de pointe ×' + P.vk + '), 2 s consommées en 2 s, second appui l\'arrête');
    ok(used > 5, 'push-to-pass : l\'IA s\'en sert (' + Math.round(used) + ' s au total)');
    errs.push(...o.errs); await o.ctx.close();
  }

  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' · ') : ''));
  await br.close(); L.close();
  console.log(fails.length ? '\n' + fails.length + ' contrôle(s) en échec' : '\ntout est bon');
  process.exit(fails.length ? 1 : 0);
})();
