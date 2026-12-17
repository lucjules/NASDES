#!/usr/bin/env node
'use strict';
/* Planchers des classements du monde (supabase/ovalia-3-anti-triche.sql) : pour chaque tableau de ovalia_refs (catégorie × circuit),
   le jeu calcule dans le navigateur, pour chaque niveau de physique (Arcade, Simulation, Réaliste) :
   - le tour parfait de la ligne idéale avec la voiture dans ses meilleurs réglages (gommes, réglages, moteur, batterie) ;
   - la vitesse de pointe la plus favorable ;
   - la longueur du circuit.
   Il en sort min_ms (85 % du tour parfait le plus rapide : en dessous, le temps est impossible), vmax (m/s) et len_m, en SQL.
   Usage : node tools/harness/planchers.js > /tmp/planchers.sql   (ou --json) */
const fs = require('fs'), path = require('path');
const L = require('./lib.js');
const SAVE0 = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'supabase', 'ovalia-1-en-ligne.sql'), 'utf8'), re = /\('([a-z0-9_]+:[a-z0-9_]+)',(\d+)\)/g;
const boards = []; { let m; while ((m = re.exec(sql))) boards.push([m[1], +m[2]]); }

function measure([cat, track]) {
  const G = Game, out = { opt: Infinity, vmax: 0, len: 0, n: 0 };
  for (const phys of [0, 1, 2]) {
    const q = Save.sanQCfg(Object.assign(Save.QUICK_DEF(), { cat, track, laps: 3, weather: 0, sky: 'day', phys, field: 1, rules: 'simple', start: 0, wear: 0, tyre: 0 }));
    Save.quick.last = q; G.hideQuick(); G.setMode('quick'); G.trackOverride = null; G.raceDiscId = null; G.champRun = false;
    G.startRace(1); G.race.state = 'menu';
    const c = G.player; if (!c || Track.id !== track) continue;
    Line.ensure();
    /* la voiture au mieux : rien d'usé, moteur et mélange au maximum, batterie pleine en dépassement, réglages extrêmes, meilleure gomme */
    const pr = Object.create(c), o = { vMax: 0, accel: 0, grip: 0, brake: 0 };
    Object.assign(pr, { dmg: 0, pz: null, tire: 0, fuel: 0, flat: 0, lost: 0, heat: 88, flip: null, boostT: 0, hold: false, capV: 0, grain: 0, sideD: 0, vl: 0, eng: 2, mix: 2, draft: 0, push: 0, tail: 0, surface: 0, th: 0 });
    if (c.ers != null) { pr.ers = 100; pr.ersMode = 2; } pr.attackT = c.energy != null ? 1 : 0;
    const SV = Object.assign(setupDefaults(), { df: -5, press: 5, gear: 5 }), SG = Object.assign(setupDefaults(), { df: 5, press: -5, camber: 5 });
    let best = { vMax: 0, accel: 0, grip: 0, brake: 0 };
    for (const vf of [20, 40, 60, 80, 100]) {
      pr.vf = vf;
      for (let k = 0; k < COMP.length; k++) {
        pr.comp = k; pr.tt = COMP[k].topt;
        for (const S of [SV, SG, setupDefaults()]) { pr.S = S; carPerf(pr, o); for (const key of ['vMax', 'accel', 'grip', 'brake']) best[key] = Math.max(best[key], o[key] / (key === 'grip' && c.P.aero ? aeroF(c.P.aero, vf) : 1)); }
      }
    }
    const P = { vMax: best.vMax, accel: best.accel, brake: best.brake, grip: best.grip, aero: c.P.aero || 0 };
    const t = Line.lapTime(P, 'line', 1);
    if (t > 0) { out.opt = Math.min(out.opt, t); out.n++; }
    out.vmax = Math.max(out.vmax, best.vMax); out.len = Track.total;
  }
  return out;
}

(async () => {
  const br = await L.browser();
  const X = await L.open(br, 'fixedres=1', { storage: SAVE0, viewport: { width: 320, height: 180 } });
  const rows = [];
  for (const [b, ref] of boards) {
    const [cat, track] = b.split(':');
    let r; try { r = await X.page.evaluate(measure, [cat, track]); } catch (e) { r = null; }
    if (!r || !r.n || !isFinite(r.opt)) { console.error('pas mesuré : ' + b); continue; }
    rows.push({ b, ref, min: Math.floor(r.opt * 0.85 * 1000), opt: +r.opt.toFixed(2), vmax: +r.vmax.toFixed(1), len: Math.round(r.len) });
    console.error(b.padEnd(20) + ' réf ' + (ref / 1000).toFixed(1) + ' s · parfait ' + r.opt.toFixed(1) + ' s · plancher ' + (r.opt * 0.85).toFixed(1) + ' s · pointe ' + (r.vmax * 3.6).toFixed(0) + ' km/h · ' + Math.round(r.len) + ' m');
  }
  if (X.errs.length) console.error('erreurs de page : ' + X.errs.slice(0, 3).join(' / '));
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows));
  else console.log('update public.ovalia_refs r set min_ms = v.m, vmax = v.v, len_m = v.l from (values\n  ' + rows.map((x) => "('" + x.b + "'," + x.min + ',' + x.vmax + ',' + x.len + ')').join(',\n  ') + '\n) as v(b, m, v, l) where r.board = v.b;');
  await X.ctx.close(); await br.close(); L.close(); process.exit(0);
})();
