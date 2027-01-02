#!/usr/bin/env node
'use strict';
/* Banc du menu rapide en course (écran multifonction, docs/ECRAN.md) et des commandes.
   Usage : node tools/harness/mfd.js [--out=dossier]
   Vérifie :
   - clavier : ZQSD conduit, une flèche ouvre le menu ; ↑ ↓ choisissent, ← → règlent chaque ligne de chaque page (et l'effet arrive dans la voiture ou le plan) ; en haut, ← → changent de page et ↑ ferme ;
   - E n'a plus le droit de demander un arrêt ; ↓ puis → suffisent ; les flèches choisies pour conduire gardent ce rôle, le menu passe à I K J L ;
   - manette (simulée) : la croix ouvre et navigue, sans diriger ni changer de rapport ; LB / RB passent les rapports ; Y : caméra, ou valider ; L3 bref / maintenu ;
   - radar : ce qu'il montre au tour choisi est ce que la météo fera ; schéma : une silhouette par catégorie ;
   - effets dans la physique : mode moteur, mélange, hybride (vitesse max, accélération, consommation, chauffe) ;
   - aileron mobile : ouvert seulement dans une zone, après une détection à moins d'une seconde, à partir du tour 3, pour l'IA comme pour le joueur ;
   - hybride : batterie bornée, l'IA utilise les trois modes ;
   - plans de l'ingénieur : A = le moins d'arrêts, l'application règle le plan d'arrêt ; temps perdu et place estimée plausibles ;
   - aucune erreur de page ; captures des 5 pages (Grand Prix ; la 5e, RADIO, depuis R3), de la page moteur en Formule électrique et de la page stratégie en Stock-car. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', 'mfd-out');
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };
/* manette simulée : window.__pad.buttons[i].pressed */
const PAD = () => { const b = []; for (let i = 0; i < 17; i++) b.push({ pressed: false, value: 0 }); window.__pad = { id: 'pad de test', index: 0, connected: true, buttons: b, axes: [0, 0, 0, 0], mapping: 'standard' }; navigator.getGamepads = () => [window.__pad]; };

async function race(br, disc, track, opts) {
  opts = opts || {};
  const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, phys: 1 }, opts.opt || {}), meta: { tuto: 1 } }) };
  const o = await L.open(br, 'menu=0&fixedres=1&seed=4', { storage, viewport: { width: 1600, height: 900 } });
  if (opts.pad) await o.page.evaluate(PAD);
  await o.page.evaluate(([disc, track, laps]) => { const G = NASDES.Game; G.setMode('quick'); Save.quick.last.field = 20; Save.quick.last.phys = 1; G.raceDiscId = disc; G.trackOverride = track; G.startRace(4); if (laps) G.race.laps = laps; }, [disc, track, opts.laps || 0]);
  return o;
}
const step = (page, n, dt) => page.evaluate(([n, dt]) => { const G = NASDES.Game; for (let i = 0; i < n; i++) G.update(dt); }, [n, dt || 1 / 60]);

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser();

  /* 1 · Grand Prix : course suivie (aileron mobile, hybride, IA) */
  let { ctx, page, errs } = await race(br, 'gp', 'road', { laps: 8 });
  const run = await page.evaluate(() => {
    const G = NASDES.Game, AI = NASDES.AI || window.AI, p = G.player; AI.make(p, G.rng, 0, false); p.ctrl = G.playerCtrl = (c, d) => AI.control(c, d, G);
    const Z = Drs.zones(), log = { open: 0, bad: [], ai: 0, me: 0, modes: [0, 0, 0], ersMin: 100, ersMax: 0 };
    for (let i = 0; i < 60 * 330; i++) {
      G.update(1 / 60);
      if (i % 15) continue;
      for (const c of G.cars) {
        if (c.absent || c.gone) continue;
        if (c.ers != null) { log.ersMin = Math.min(log.ersMin, c.ers); log.ersMax = Math.max(log.ersMax, c.ers); if (c.ai) log.modes[c.ersMode | 0]++; }
        if (!c.drs) continue; log.open++; if (c.ai) log.ai++; else log.me++;
        const s = Track.wrap(c.pj.s), inZ = Z.some((z) => Drs.inside(s, z.a, z.b));
        if (!inZ || !(c.drsGap < 1) || c.lapNo < 2) log.bad.push({ s: Math.round(s), inZ, gap: c.drsGap, lap: c.lapNo });
      }
    }
    return { zones: Z.map((z) => ({ a: Math.round(z.a), b: Math.round(z.b), d: Math.round(z.d), len: Math.round(z.len) })), total: Math.round(Track.total), log, lap: p.lapNo, state: G.race.state };
  });
  console.log('Grand Prix :', JSON.stringify({ zones: run.zones, total: run.total, lap: run.lap, open: run.log.open, ai: run.log.ai, me: run.log.me, bad: run.log.bad.length, modes: run.log.modes, ers: [run.log.ersMin, run.log.ersMax].map((x) => +x.toFixed(1)) }));
  ok(run.zones.length >= 1 && run.zones.length <= 3, 'zones d\'aileron mobile : ' + run.zones.length);
  ok(run.log.open > 0 && run.log.ai > 0, 'aileron ouvert pendant la course (IA ' + run.log.ai + ', joueur ' + run.log.me + ' relevés)');
  ok(run.log.bad.length === 0, 'aileron ouvert seulement en zone, après détection < 1 s, dès le tour 2' + (run.log.bad.length ? ' : ' + JSON.stringify(run.log.bad.slice(0, 3)) : ''));
  ok(run.log.ersMin >= 0 && run.log.ersMax <= 100 && run.log.modes[1] > 0 && run.log.modes[2] > 0 && (run.log.ersMin >= 12 || run.log.modes[0] > 0), 'hybride : batterie dans [0, 100], l\'IA équilibre et dépasse (et récupère si la batterie passe sous 12 %) ' + JSON.stringify(run.log.modes));

  /* effets dans la physique */
  const fx = await page.evaluate(() => {
    const G = NASDES.Game, p = G.player, keep = { eng: p.eng, mix: p.mix, m: p.ersMode, e: p.ers };
    const perf = () => { const o = NASDES.carPerf(p, {}); return { v: o.vMax, a: o.accel }; };
    const fuelRate = () => { const f0 = p.fuel, th = p.thr, vx = p.vx, vz = p.vz; p.thr = 1; p.fuel = 50; G.fuelStep(p, 1); const r = 50 - p.fuel; p.fuel = f0; p.thr = th; return r; };
    p.ers = 60; p.ersMode = 1; p.eng = 1; p.mix = 1; const base = perf(), fBase = fuelRate();
    const r = {};
    for (const [k, vals] of [['eng', [0, 2]], ['mix', [0, 2]], ['ersMode', [0, 2]]]) for (const v of vals) { p[k] = v; const q = perf(); r[k + v] = { v: +(q.v / base.v).toFixed(4), a: +(q.a / base.a).toFixed(4), f: +(fuelRate() / fBase).toFixed(3) }; p[k] = k === 'ersMode' ? 1 : 1; }
    p.ers = 0; const q = perf(); r.ersEmpty = { v: +(q.v / base.v).toFixed(4), a: +(q.a / base.a).toFixed(4) };
    Object.assign(p, { eng: keep.eng, mix: keep.mix, ersMode: keep.m, ers: keep.e });
    return r;
  });
  console.log('effets :', JSON.stringify(fx));
  ok(fx.eng2.v > 1 && fx.eng2.a > 1 && fx.eng2.f > 1 && fx.eng0.v < 1 && fx.eng0.f < 1, 'mode moteur : puissance plus rapide et plus gourmand, préservation l\'inverse');
  ok(fx.mix0.f < 0.9 && fx.mix0.v < 1 && fx.mix2.f > 1.05 && fx.mix2.v > 1, 'mélange : pauvre −15 % de carburant, riche +12 %');
  ok(fx.ersMode2.v > 1 && fx.ersMode2.a > 1 && fx.ersMode0.a < 1 && fx.ersEmpty.a < 1, 'hybride : dépassement pousse plus, récupération et batterie vide moins');

  /* plans de l'ingénieur, estimation d'arrêt */
  const pl = await page.evaluate(() => { const G = NASDES.Game, p = G.player; G.race.laps = Math.max(G.race.laps, p.lapNo + 25); RaceK.wear = Math.max(RaceK.wear, 0.6); const L = MFD.plans(G, p), e = MFD.exitEst(G, p); return { L, e, rank: p.rank, n: G.order.length }; });
  console.log('plans :', JSON.stringify(pl.L), 'arrêt :', JSON.stringify(pl.e));
  ok(pl.L.length >= 2 && pl.L.every((x, i) => i === 0 || x.n >= pl.L[0].n) && pl.L.every((x) => x.laps.length === x.n && x.comps.length === x.n), 'plans A/B/C : ' + pl.L.length + ' plans, A a le moins d\'arrêts');
  ok(pl.e.loss > 8 && pl.e.loss < 60 && pl.e.pos >= pl.rank && pl.e.pos <= pl.n, 'arrêt maintenant : ' + pl.e.loss.toFixed(1) + ' s perdues, ressortie P' + pl.e.pos + ' (P' + pl.rank + ' avant)');
  ok(errs.length === 0, 'Grand Prix : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
  await ctx.close();

  /* 2 · clavier, toutes les lignes, en Grand Prix (avec manette simulée branchée) */
  ({ ctx, page, errs } = await race(br, 'gp', 'road', { pad: true, laps: 30 }));
  await step(page, 60 * 40);
  /* conduire et ouvrir : aucune touche de conduite ne touche au menu, et l'inverse */
  const cmd = await page.evaluate(() => { const G = NASDES.Game, r = {}, K = (t, c) => window.dispatchEvent(new KeyboardEvent(t, { code: c, bubbles: true, cancelable: true }));
    K('keydown', 'KeyW'); K('keydown', 'KeyA'); r.drive = Input.keys.up && Input.keys.left && !MFD.open; K('keyup', 'KeyW'); K('keyup', 'KeyA');
    K('keydown', 'KeyE'); r.e = MFD.open && MFD.page === 0 && !G.pitReq; K('keydown', 'KeyE'); r.eClose = !MFD.open && !G.pitReq;
    K('keydown', 'ArrowDown'); r.arrow = MFD.open && !Input.keys.down; MFD.page = 0; MFD.close(G); MFD.toggle(G, 0); K('keydown', 'ArrowRight'); r.ask = G.pitReq; K('keydown', 'ArrowLeft'); r.cancel = !G.pitReq;
    K('keydown', 'ArrowUp'); K('keydown', 'ArrowRight'); r.tab = MFD.page === 1; K('keydown', 'ArrowUp'); r.close = !MFD.open;
    Input.setKeys({ left: 'ArrowLeft', right: 'ArrowRight', gas: 'ArrowUp', brake: 'ArrowDown' }); K('keydown', 'ArrowUp'); r.custom = Input.keys.up && !MFD.open; K('keyup', 'ArrowUp'); K('keydown', 'KeyK'); r.alt = MFD.open; MFD.close(G);
    Input.setKeys({ pit: 'KeyT' }); K('keydown', 'KeyT'); r.pitCustom = MFD.open && !G.pitReq; MFD.close(G); Input.setKeys({}); return r; });
  for (const k in cmd) ok(cmd[k], 'commandes : ' + k);
  await page.keyboard.press('KeyU');
  let st = await page.evaluate(() => ({ on: document.getElementById('mfd').classList.contains('on'), txt: document.querySelector('#mfd .mh').textContent }));
  ok(st.on, 'U : menu rapide ouvert (' + st.txt + ')');
  /* chaque ligne de chaque page : L puis J, on regarde si la valeur affichée ou l'état change */
  const rowsAll = [];
  for (const pg of [1, 2, 3, 4]) {
    await page.keyboard.press('Digit' + pg);
    const n = await page.evaluate(() => document.querySelectorAll('#mfd .mr').length);
    for (let r = 0; r < n; r++) {
      const act = await page.evaluate(([r, pg]) => { const G = NASDES.Game; MFD.close(G); MFD.toggle(G, pg - 1); for (let k = 0; k < r; k++) MFD.nav(G, 'down'); return document.querySelector('#mfd .mr.sel').classList.contains('mgo') && pg === 4; }, [r, pg]);
      if (act) continue;          // flashback, replacer : des actions, essayées plus bas
      const snap = () => page.evaluate(() => { const G = NASDES.Game, p = G.player, s = document.querySelector('#mfd .mr.sel'); return { lab: s.querySelector('span').textContent, val: s.querySelector('em').textContent, st: JSON.stringify([G.plan, p.eng, p.mix, p.ersMode, p.S && p.S.bias, G.pitReq, G.stratPlan && G.stratPlan.i, p.attacks, s.querySelector('em').textContent]) }; });
      const a = await snap(); await page.keyboard.press('KeyL'); const b = await snap(); await page.keyboard.press('KeyJ'); const c = await snap(); await page.keyboard.press('KeyJ'); const d = await snap();
      const moved = a.st !== b.st || b.st !== c.st || c.st !== d.st;
      rowsAll.push({ pg, lab: a.lab, moved, vals: [a.val, b.val, c.val, d.val].join(' → ') });
    }
  }
  for (const r of rowsAll) console.log('  page ' + r.pg + ' · ' + r.lab + ' : ' + r.vals);
  ok(rowsAll.length >= 10 && rowsAll.every((r) => r.moved), 'clavier : les ' + rowsAll.length + ' lignes se règlent avec J / L' + (rowsAll.some((r) => !r.moved) ? ' (immobiles : ' + rowsAll.filter((r) => !r.moved).map((r) => r.lab).join(', ') + ')' : ''));
  await page.keyboard.press('KeyU'); ok(!(await page.evaluate(() => document.getElementById('mfd').classList.contains('on'))), 'U : fermé');

  /* manette : L3 bref / maintenu, croix et LB/RB capturés */
  const pad = await page.evaluate(() => {
    const G = NASDES.Game, P = window.__pad.buttons, up = (n) => { for (let i = 0; i < n; i++) G.update(1 / 60); }, set = (i, v) => { P[i].pressed = v; P[i].value = v ? 1 : 0; };
    const r = {};
    set(10, true); up(6); set(10, false); up(2); r.tapOpen = MFD.open;
    const gear0 = G.player.gear; MFD.close(G); MFD.toggle(G, 0); set(13, true); up(2); set(13, false); up(2); r.sel = document.querySelector('#mfd .mr.sel span').textContent; r.gearSame = G.player.gear === gear0 || !G.player.manual; r.moved = r.sel !== 'S\'arrêter ce tour';
    set(14, true); up(3); r.steer = Input.padOut.steer; set(14, false); up(2);
    const cam0 = G.profile.opt.cam, rq = G.pitReq; MFD.close(G); MFD.toggle(G, 0); up(1); set(3, true); up(2); set(3, false); up(2); r.yOk = G.pitReq !== rq && G.profile.opt.cam === cam0; G.pitReq = false;
    set(10, true); up(6); set(10, false); up(2); r.tapClose = !MFD.open;
    set(14, true); up(2); r.cross = MFD.open && Input.padOut.steer === 0; set(14, false); up(2); MFD.close(G); up(2);
    const c1 = ChaseCam.mode; set(3, true); up(2); set(3, false); up(2); r.yCam = ChaseCam.mode !== c1 && !G.pitReq;
    const p = G.player; p.manual = true; const g1 = p.gear; set(4, true); up(1); set(4, false); up(1); r.lb = p.gear < g1 || g1 === 1; p.manual = false;
    set(10, true); up(30); r.held = document.getElementById('standings').classList.contains('on') && !MFD.open; set(10, false); up(2); r.heldOff = !document.getElementById('standings').classList.contains('on');
    return r;
  });
  console.log('manette :', JSON.stringify(pad));
  ok(pad.tapOpen && pad.tapClose, 'L3 bref : ouvre puis ferme l\'écran multifonction');
  ok(pad.steer === 0 && pad.cross && pad.moved, 'croix : ouvre et parcourt le menu, sans diriger');
  ok(pad.yOk && pad.yCam, 'Y : valide dans le menu, change de caméra quand il est fermé (jamais d\'arrêt)');
  ok(pad.lb, 'LB : rapport inférieur en boîte manuelle');
  /* radar : le tour montré pluvieux est celui où la météo fera pleuvoir ; replacer et flashback depuis la page Voiture */
  const rad = await page.evaluate(() => { const G = NASDES.Game, W = Weather, R = G.race, keep = Object.assign({}, W.plan), lt = lapRace(Track.def, G.curDisc), t = G.time - (R.wxT0 != null ? R.wxT0 : R.greenTime); Object.assign(W.plan, { rainAt: t + 3 * lt, rainEnd: t + 5 * lt, peak: 0.9 }); MFD.close(G); MFD.toggle(G, 1);
    const sous = () => [...document.querySelectorAll('#mfd .mrad g circle')].some((c) => Math.hypot(+c.getAttribute('cx'), +c.getAttribute('cy')) < +c.getAttribute('r')), out = []; for (let k = 0; k < 7; k++) { out.push(sous() ? 1 : 0); MFD.nav(G, 'right'); } Object.assign(W.plan, keep); MFD.close(G); return out.join(''); });
  ok(/^000[01]1[01]0$/.test(rad), 'radar : la pluie passe sur le circuit entre 3 et 5 tours, ni avant ni après (' + rad + ')');
  ok(pad.held && pad.heldOff, 'L3 maintenu : classement plein écran (et pas l\'écran multifonction)');
  /* pause : ferme */
  await page.keyboard.press('KeyU'); await page.evaluate(() => NASDES.Game.setPause(true));
  ok(!(await page.evaluate(() => MFD.open)), 'pause : l\'écran multifonction se ferme'); await page.evaluate(() => NASDES.Game.setPause(false));
  /* captures des trois pages */
  await page.keyboard.press('KeyU');
  for (const pg of [1, 2, 3, 4, 5]) { await page.keyboard.press('Digit' + pg); if (pg === 5) await page.keyboard.press('KeyL'); await page.evaluate(() => { const G = NASDES.Game; G.update(0.3); G.render(); }); await page.screenshot({ path: path.join(out, 'gp-page' + pg + '.png') }); }
  { const q = await page.evaluate(() => Chatter.journal.filter((e) => /^q/.test(e.key)).map((e) => e.key + ':' + e.ev)); ok(q.some((x) => /:post$/.test(x)), 'page 5 · RADIO : L pose la question choisie à l\'ingénieur (R3) ' + JSON.stringify(q.slice(0, 2))); }
  const sil = await page.evaluate(() => { const S = new Set(), G = NASDES.Game; for (const k of ['stock', 'gp', 'heavy', 'kart', 'monster', 'hyper']) { G.raceDiscId = k; G.trackOverride = null; G.startRace(4); const F = CarMap.shape(G.player); S.add(F.M.w + ':' + F.zone.reduce((a, b, i) => (a * 31 + b * (i % 97)) | 0, 7)); } return S.size; });
  ok(sil === 6, 'schéma : six véhicules, ' + sil + ' silhouettes');
  ok(errs.length === 0, 'clavier / manette : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
  await ctx.close();

  /* 3 · Formule électrique (mode attaque) et Stock-car (ravitaillement), en anglais pour la page stratégie */
  ({ ctx, page, errs } = await race(br, 'fe', 'city', { laps: 12 }));
  await step(page, 60 * 30);
  await page.keyboard.press('KeyU'); await page.keyboard.press('Digit3');
  const fe = await page.evaluate(() => { const G = NASDES.Game, p = G.player, a0 = p.attacks; const rows = [...document.querySelectorAll('#mfd .mr span')].map((x) => x.textContent); const i = rows.indexOf('Mode attaque'); MFD.close(G); MFD.toggle(G, 2); for (let k = 0; k < i; k++) MFD.nav(G, 'down'); MFD.nav(G, 'right'); const loin = p.attacks; /* hors de la zone d'activation : refusé */ p.place(Track.total * 0.6, Track.HW * 0.6); G.update(1 / 60); MFD.nav(G, 'right'); G.update(0.3); G.render(); return { rows, a0, loin, a1: p.attacks, t: p.attackT }; });
  console.log('Formule électrique :', JSON.stringify(fe));
  ok(fe.rows.includes('Mode attaque') && fe.loin === fe.a0 && fe.a1 === fe.a0 - 1 && fe.t > 0, 'Formule électrique : mode attaque déclenché depuis l\'écran');
  await page.screenshot({ path: path.join(out, 'fe-page3.png') });
  ok(errs.length === 0, 'Formule électrique : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
  await ctx.close();
  ({ ctx, page, errs } = await race(br, 'stock', 'inter', { laps: 40, opt: { lang: 2 } }));
  await step(page, 60 * 40);
  await page.keyboard.press('KeyU');
  await page.evaluate(() => { MFD.nav(NASDES.Game, 'right'); const G = NASDES.Game; G.update(0.3); G.render(); });
  /* (Game.toast retraduit un texte déjà traduit : « Plan A: … » n'est pas une clé) */
  /* lignes l'une sous l'autre et dans l'écran, sans couvrir les instruments (elles s'étaient rangées côte à côte, coupées, sans qu'aucun banc le voie) */
  const lay = await page.evaluate(() => { const r = [...document.querySelectorAll('#mfd .mr')].map((e) => e.getBoundingClientRect()), m = document.getElementById('mfd').getBoundingClientRect(), i = document.getElementById('spdBox').getBoundingClientRect(); return { n: r.length, col: r.every((b, k) => !k || b.top >= r[k - 1].bottom - 1), dans: r.every((b) => b.left >= m.left - 8 && b.right <= m.right + 8) && m.right <= innerWidth && m.top >= 0, libre: m.bottom <= i.top }; });
  ok(lay.n > 3 && lay.col && lay.dans && lay.libre, 'page rapide : lignes empilées, dans l\'écran, au-dessus des instruments ' + JSON.stringify(lay));
  const sc = await page.evaluate(() => ({ head: document.querySelector('#mfd .mh').textContent, txt: document.querySelector('#mfd .mcorps').textContent.slice(0, 160), missing: [...I18N.missing].filter((k) => /arrêt|plan|moteur|Mélange|hybride|Pneus|Carburant/i.test(k) && !/^Plan [ABC]: /.test(k)) }));
  console.log('Stock-car (anglais) :', JSON.stringify(sc));
  ok(/PIT STOP/.test(sc.head) && /WEATHER/.test(sc.head) && sc.missing.length === 0, 'anglais : en-têtes traduits, aucune clé manquante');
  await page.screenshot({ path: path.join(out, 'stock-page1-en.png') });
  ok(errs.length === 0, 'Stock-car : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
  await ctx.close();

  await br.close(); L.close();
  console.log(fails.length ? '\n' + fails.length + ' contrôle(s) en échec' : '\nTous les contrôles passent');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
