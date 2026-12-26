'use strict';
/* Banc « chaque option fait ce que dit sa phrase » (docs/REGLAGES.md) : réglages de la voiture, modes moteur, direction.
   Usage : node tools/harness/effets-reglages.js   Code de sortie 1 si une phrase ment. */
const L = require('./lib.js');
(async () => {
  const br = await L.browser(); let bad = 0;
  const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) bad++; };
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3 }, meta: { tuto: 1 } }) } });

  /* 1. la voiture : même virage tenu deux minutes, un seul réglage change */
  const car = await page.evaluate(() => {
    const G = NASDES.Game, q = Save.quick.last, out = {};
    const go = (phys) => { Object.assign(q, { rules: 'simple', phys }); G.raceDiscId = 'gp'; G.trackOverride = DISC.gp.tracks[0]; G.startRace(6); return G.player; };
    const def = { df: 0, press: 0, camber: 0, bal: 0, stiff: 0, bias: 0, gear: 0 };
    for (const phys of [0, 2]) {
      const c = go(phys), one = (set) => {
        c.S = Object.assign({}, def, set); c.tire = 0; c.tt = COMP[1].topt; c.eng = c.mix = 1; c.heat = 88; const w = setupWear(c.S, c.fx || SETUP_FX, Phys.setupK), p = carPerf(c, {});
        return { w, g: p.grip, v: p.vMax, a: p.accel, b: p.brake };
      };
      const lo = one({ press: -5 }), hi = one({ press: 5 }), r = { press: lo.g > hi.g && lo.w > hi.w && lo.v < hi.v };
      const x = (k) => [one({ [k]: -5 }), one({ [k]: 5 })];
      let [a, b] = x('camber'); r.camber = b.g > a.g && b.w > a.w; [a, b] = x('stiff'); r.stiff = b.w > a.w; [a, b] = x('gear'); r.gear = b.v > a.v && b.a < a.a; [a, b] = x('bias'); r.bias = b.b > a.b;
      c.vf = 60; [a, b] = x('df'); r.df = b.v < a.v;
      /* freinage en glisse : vers l'avant, la voiture garde plus de cap que vers l'arrière */
      const slide = (bias) => { c.S = Object.assign({}, def, { bias }); const s0 = Track.wrap(40), f = Track.frame(s0, {}); c.place(s0, 0); c.vx = Math.sin(f.th) * 50 + Math.cos(f.th) * 7; c.vz = Math.cos(f.th) * 50 - Math.sin(f.th) * 7; c.w = 0; c.thr = 0; c.brk = 1; c.steer = 0.6; c.tt = COMP[1].topt; stepCar(c, 1 / 120); return Math.abs(c.w); };
      r.freins = slide(-5) !== slide(0) && slide(5) !== slide(0) && slide(-5) > slide(5);
      /* chaleur : la gomme peu gonflée chauffe plus */
      if (phys) { const heat = (press) => { c.S = Object.assign({}, def, { press }); c.tt = COMP[1].topt; for (let i = 0; i < 1200; i++) { const s0 = Track.wrap(40), f = Track.frame(s0, {}); c.place(s0, 0); c.vx = Math.sin(f.th) * 50; c.vz = Math.cos(f.th) * 50; c.thr = 0; c.brk = 1; c.steer = 0; stepCar(c, 1 / 120); } return c.tt; }; r.chaleur = heat(-5) > heat(5); }
      out[phys] = r;
    }
    return out;
  });
  for (const m in car) for (const k in car[m]) ok(car[m][k], (m === '0' ? 'Arcade' : 'Réaliste') + ', réglage « ' + k + ' » : l\'effet suit la phrase');

  /* 2. modes moteur : Puissance gagne d'abord, puis surchauffe ; Préservation refroidit et casse moins */
  const eng = await page.evaluate(() => {
    const G = NASDES.Game, q = Save.quick.last, out = {};
    for (const phys of [0, 1]) for (const e of [0, 1, 2]) {
      Object.assign(q, { rules: 'simple', phys }); G.raceDiscId = 'gp'; G.trackOverride = DISC.gp.tracks[0]; G.startRace(6);
      const c = G.player, v = {}; c.eng = e; c.heat = 88; c.vf = c.vx = 60; c.vz = 0; c.draft = 0;
      for (let i = 0; i <= 900; i++) { if (i === 200 || i === 900) v['t' + i / 10] = carPerf(c, {}).vMax; Mech.step(c, 0.1, true); }
      v.heat = c.heat; out[phys + '' + e] = v;
    }
    return out;
  });
  for (const p of [0, 1]) {
    const n = p ? 'Simulation' : 'Arcade', E = eng[p + '0'], N = eng[p + '1'], P = eng[p + '2'];
    ok(P['t20'] > N['t20'] && N['t20'] > E['t20'], n + ' : Puissance plus vite que Normal, Normal plus vite que Préservation');
    ok(P['t90'] < N['t90'], n + ' : Puissance laissée 90 s : le moteur surchauffe et perd sa force (' + P.heat.toFixed(0) + ' °C)');
    ok(E.heat < N.heat - 5, n + ' : Préservation refroidit (' + E.heat.toFixed(0) + ' °C)');
  }

  /* 3. direction : tous les choix gardent le braquage complet ; plus haut = plus vite */
  const dir = await page.evaluate(() => {
    const IN = Input.cfg, keep = Object.assign({}, IN), out = {}, b = []; for (let i = 0; i < 17; i++) b.push({ pressed: false, value: 0 });
    const pad = { id: 'pad de test', index: 0, connected: true, buttons: b, axes: [0, 0, 0, 0] }, gp = navigator.getGamepads; navigator.getGamepads = () => [pad];
    const at = (x) => { pad.axes[0] = x; for (let i = 0; i < 3; i++) Input.update(1 / 60); return Math.abs(Input.state.steer); };
    Object.assign(IN, { curve: 1, speedK: 0, padK: 1, dead: 0 });
    out.full = SENS.every((s) => { IN.sens = s; return at(1) > 0.999; }); IN.sens = 1; out.padFull = PADK.every((k) => { IN.padK = k; return at(1) > 0.999; }); IN.padK = 1;
    out.order = SENS.map((s) => { IN.sens = s; return at(0.5); }); IN.sens = 1; out.dead = DEADZ.map((d) => { IN.dead = d; return at(0.4); }); out.deadFull = at(1); IN.dead = 0; at(0);
    navigator.getGamepads = () => [];
    out.kb = SENS.map((s) => { IN.sens = s; Input.keys.left = false; for (let i = 0; i < 90; i++) Input.update(1 / 60); Input.keys.left = true; let n = 0; while (Math.abs(Input.state.steer) < 0.999 && n < 300) { Input.update(1 / 60); n++; } Input.keys.left = false; return n; });
    navigator.getGamepads = gp; Object.assign(IN, keep); return out;
  });
  const up = (a, s) => a.every((x, i) => !i || (x - a[i - 1]) * s > 0);
  ok(dir.full && dir.padFull && dir.deadFull > 0.999, 'manette : braquage complet possible à chaque choix');
  ok(up(dir.order, 1), 'manette : plus haut = braque plus vite (' + dir.order.map((x) => x.toFixed(2)).join(' ') + ')');
  ok(up(dir.dead, -1) && dir.dead[3] > 0, 'zone morte : elle agit sur la manette (' + dir.dead.map((x) => x.toFixed(2)).join(' ') + ')');
  ok(up(dir.kb, -1) && dir.kb[0] < 300, 'clavier : plus haut = braque plus vite, toujours à fond (' + dir.kb.join(' ') + ' images)');

  /* 4. écran des réglages : pas d'essence là où elle ne compte pas, les préréglages n'y touchent pas, l'usure est affichée */
  const ui = await page.evaluate(() => {
    const G = NASDES.Game, out = {}; G.raceDiscId = 'gt'; G.trackOverride = DISC.gt.tracks[0]; Object.assign(Save.quick.last, { rules: 'simple', phys: 0 }); G.startRace(6);
    const S = G.profile.setup, has = () => !!document.querySelector('#suRows [data-su^="fuel:"]');
    G.profile.opt.phys = 0; G.showSetup(); out.arcade = has(); G.closeSetup(); G.profile.opt.phys = 1; G.showSetup(); out.sim = has(); S.fuel = 7; S.comp = 2;
    out.presets = SETUP_PRESETS.every((p) => { G.setupAct('preset:' + p.id); return S.fuel === 7 && S.comp === 2; });
    G.setupAct('preset:balanced'); G.setupAct('camber:1'); out.wear = document.querySelector('#suSide').textContent.includes(T('Usure des pneus')); G.closeSetup(); return out;
  });
  ok(!ui.arcade && ui.sim, 'essence au départ : proposée seulement quand elle compte'); ok(ui.presets, 'préréglages : ni gommes ni essence changées'); ok(ui.wear, 'effet estimé : l\'usure des pneus est affichée');

  /* 5. chaque réglage se trouve dans un écran ; en ligne et dans les épreuves à classement, les règles sont communes */
  const all = await page.evaluate(() => {
    const G = NASDES.Game, seen = new Set(), out = {}, grab = () => document.querySelectorAll('[data-k]').forEach((e) => seen.add(e.dataset.k));
    G.setMode(null); G.titleOpen = true; Save.opt.drs = 2; G.showSettings(); for (const g of SET_GROUPS) { G.setGroup = g.id; G.renderSettings(); grab(); } G.closeSettings(); G.renderCalib(); grab();
    const ailleurs = new Set(['skill', 'phys', 'weather', 'disc', 'track', 'laps', 'qualy', 'stages', 'dmg', 'galaQ']);          // course rapide et carrière ; galaQ : jamais un réglage à l'écran
    out.miss = SETTINGS.filter((S) => !seen.has(S.key) && !ailleurs.has(S.key) && !['touch', 'pad', 'mouse', 'motion', 'post'].includes(S.only) && !S.dep).map((S) => S.key);
    const keep = Object.assign({}, Save.opt); Object.assign(Save.opt, { drsK: 2, drsGap: 4, p2p: 0, limits: 0, redflag: 0, chaos: 2, drs: 1 });
    const see = () => { const o = Save.raceOpt(G); return [o.drsK, o.drsGap, o.p2p, o.limits, o.redflag, o.chaos, o.drs].join(''); };
    out.solo = see(); G.netRun = true; out.net = see(); G.netRun = false; G.startSpecial('ta'); out.ta = see(); out.mist = Diff.mist; G.endSpecial(); Object.assign(Save.opt, keep); G.applyOptions(); out.mist1 = Diff.mist; return out;
  });
  ok(!all.miss.length, 'chaque réglage se trouve dans un écran' + (all.miss.length ? ' : manquent ' + all.miss.join(', ') : ''));
  ok(all.solo === '2400021' && all.net === '1211111' && all.ta === '1211111' && Math.abs(all.mist - all.mist1) < 1e-9, 'règles de course : les tiennes en solo, communes en ligne et en contre-la-montre (' + [all.solo, all.net, all.ta].join(' ') + ')');

  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(bad ? 'ÉCHEC' : 'TOUT PASSE'); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})();
