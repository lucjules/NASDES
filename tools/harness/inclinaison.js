#!/usr/bin/env node
'use strict';
/* Banc de la direction à l'inclinaison (docs/INCLINAISON.md).
   Usage : node tools/harness/inclinaison.js [--out=dossier]
   Un téléphone simulé envoie de vrais événements deviceorientation. On vérifie le sens et l'angle, le point zéro, l'accord de l'iPhone,
   un capteur absent ou refusé, la place des pédales, les réglages, l'ancienne sauvegarde et l'anglais. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const out = (process.argv.find((x) => x.startsWith('--out=')) || '--out=/tmp/inclinaison-out').slice(6);
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };
const near = (a, b, e) => Math.abs(a - b) <= e;

/* dans la page : window.__or(β, γ) envoie une mesure ; __pose(angle vers la droite, recul du haut du téléphone) la calcule pour un téléphone à l'horizontale */
const HELP = `window.__or = (b, g) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: b, gamma: g }));
window.__angle = 90; Object.defineProperty(window, 'orientation', { get: () => window.__angle, configurable: true });
window.__pose = (deg, back) => { const R = Math.PI / 180, t = deg * R, p = (back || 0) * R, a = window.__angle * R, sx = -Math.sin(t) * Math.cos(p), sy = Math.cos(t) * Math.cos(p), sz = Math.sin(p);
  const ux = sx * Math.cos(a) + sy * Math.sin(a), uy = -sx * Math.sin(a) + sy * Math.cos(a); __or(Math.asin(uy) / R, Math.atan2(-ux, sz) / R); };
window.__steer = (n) => { for (let i = 0; i < (n || 60); i++) Input.update(1 / 60); return +Input.state.steer.toFixed(3); };`;
const IPHONE = (r) => `window.__ask = 0; DeviceOrientationEvent.requestPermission = () => { window.__ask++; return navigator.userActivation.isActive ? Promise.resolve('${r}') : Promise.reject(new Error('NotAllowedError')); };`;
const phone = (br, opt, init) => L.open(br, 'menu=0&fixedres=1&seed=4', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 2, qv: 4, assist: 0 }, opt), meta: { tuto: 1 } }) },
  viewport: { width: 844, height: 390 }, dpr: 2, touch: true, mobile: true, init: HELP + (init || 'delete DeviceOrientationEvent.requestPermission;') });          // sans init : téléphone Android

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser();

  /* 1 · sens, angle, point zéro, pédales, conduite */
  const conduite = async () => {
    const { ctx, page, errs } = await phone(br, { scheme: 4 });
    const a = await page.evaluate(() => { const t0 = Input.state.tilt, wheel0 = getComputedStyle(document.getElementById('wheel')).display; __or(30, -90); return { t0, wheel0, t1: Input.state.tilt }; });
    ok(a.t0 === 'wait' && a.wheel0 !== 'none' && a.t1 === 'ok', 'le volant reste tant que le capteur n\'a pas répondu ' + JSON.stringify(a));
    /* poses décrites par la norme, sans passer par __pose : steer négatif = droite */
    const n = await page.evaluate(() => {
      const r = {}; __pose(0); Input.recenterTilt(); __or(30, -90); r.droit = __steer(); __or(-30, -90); r.gauche = __steer();          // haut de l'appareil à gauche : β > 0 le relève, donc on tourne à droite
      __angle = -90; __or(-30, 90); r.retourne = __steer(); __angle = 0; __or(0, 30); r.plat = __steer(); __angle = 90; return r; });
    ok(n.droit < -0.9 && n.gauche > 0.9 && n.retourne < -0.9 && n.plat < -0.9, 'bon sens, écran dans les deux sens et téléphone à plat ' + JSON.stringify(n));
    const v = await page.evaluate(() => { const r = {}; __pose(0); Input.recenterTilt(); for (const [k, d, b] of [['zero', 0, 0], ['tremble', 1, 0], ['mi', 15, 0], ['mi45', 15, 45], ['mi75', 15, 75], ['fond', 32, 0], ['trop', 80, 0]]) { __pose(d, b); r[k] = __steer(); } return r; });
    ok(v.zero === 0 && v.tremble === 0, 'droit ou tremblement de 1° : tout droit');
    ok(v.mi < -0.3 && v.mi > -0.6 && near(v.mi, v.mi45, 0.08) && v.mi75 < -0.1, '15° : environ la moitié, droit ou couché à 45° ; presque à plat, ça répond encore ' + JSON.stringify(v));
    ok(v.fond < -0.98 && v.trop === -1, '30° : à fond, et plus loin aussi');
    const d = await page.evaluate(() => { const run = (n, dt) => { __pose(0); __steer(200); __pose(30); for (let i = 0; i < n; i++) Input.update(dt); return Input.state.steer; }; return [run(3, 1 / 30), run(12, 1 / 120)]; });
    ok(near(d[0], d[1], 0.02), 'même réponse à 30 et à 120 images par seconde ' + JSON.stringify(d));

    const z = await page.evaluate(() => {
      const G = NASDES.Game; G.setMode('quick'); G.trackOverride = 'road'; G.raceDiscId = 'tour'; G.startRace(4); const st0 = G.race.state;
      __pose(12); for (let i = 0; i < 200 && (G.race.state === 'grid' || G.race.state === 'countdown'); i++) G.update(1 / 60);
      const held = __steer(); __pose(60); Input.recenterTilt(); __pose(25); const cap = __steer(); __pose(0); Input.recenterTilt(); return { st0, held, cap, back: __steer() }; });
    ok(near(z.held, 0, 0.03), 'sur la grille, la façon de tenir le téléphone devient le point zéro ' + JSON.stringify(z));
    ok(near(z.cap, 0, 0.03) && z.back === 0, 'point zéro : jamais au-delà de 25°, bouton « Recentrer »');

    const drive = await page.evaluate(() => {
      const G = NASDES.Game, p = G.player; for (let i = 0; i < 3000 && G.race.state !== 'green'; i++) G.update(1 / 60);
      const go = (deg) => { p.vx = Math.sin(p.th) * 20; p.vz = Math.cos(p.th) * 20; __pose(deg); const th = p.th; for (let i = 0; i < 30; i++) G.update(1 / 60); return +(p.th - th).toFixed(3); };
      return { state: G.race.state, droite: go(25), gauche: go(-25) }; });
    ok(drive.state === 'green' && drive.droite < -0.02 && drive.gauche > 0.02, 'la voiture tourne du bon côté ' + JSON.stringify(drive));

    const box = () => page.evaluate(() => { const r = (id) => { const e = document.getElementById(id), b = e.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), on: b.width > 0 }; };
      return { brk: r('btnBrake'), gas: r('btnGas'), pit: r('btnPit'), wheel: r('wheel'), zero: r('tbZero'), bar: r('tiltBar') }; });
    await page.evaluate(() => { const G = NASDES.Game; G.startRace(4); __pose(0); for (let i = 0; i < 3000 && G.race.state !== 'green'; i++) G.update(1 / 60); Input.zone.g = true; for (let i = 0; i < 150; i++) G.update(1 / 60); Input.zone.g = false; __pose(14); __steer(); G.updateHud(0.3); });
    let b = await box(); const inside = (q) => q.x >= 0 && q.r <= 844 && q.y >= 0 && q.b <= 390;
    ok(!b.wheel.on && b.brk.r < 422 && b.gas.x > 422 && b.zero.on && b.bar.on && inside(b.brk) && inside(b.gas) && inside(b.zero), 'frein à gauche, gaz à droite, volant caché ' + JSON.stringify(b));
    await L.shot(page, path.join(out, 'inclinaison.png'));
    await page.evaluate(() => NASDES.Game.setOpt('hand', 1)); b = await box();
    ok(b.brk.x > 422 && b.gas.r < 422, 'gaucher : l\'inverse');
    await page.evaluate(() => { NASDES.Game.setOpt('hand', 0); NASDES.Game.setOpt('scheme', 0); }); b = await box();
    const off = await page.evaluate(() => { __pose(30); return { t: Input.state.tilt, s: __steer(), row: document.getElementById('btnBrake').parentNode.id, first: document.getElementById('pedalRow').firstElementChild.id }; });
    ok(b.wheel.on && off.t === 'off' && off.s === 0 && off.row === 'pedalRow' && off.first === 'btnBrake', 'retour au volant : tout reprend sa place ' + JSON.stringify(off));
    const free = await page.evaluate(() => { const G = NASDES.Game, T = Lay.data(G).touch; T.pos.btnBrake = [0.5, 0.9]; G.setOpt('scheme', 4); __pose(0); const p = document.getElementById('btnBrake').parentNode.id; T.pos = {}; Lay.apply(G); return [p, document.getElementById('btnBrake').parentNode.id]; });
    ok(free[0] === 'touchFree' && free[1] === 'steerZone', 'un frein placé à la main garde sa place ' + JSON.stringify(free));

    await page.evaluate(() => { const G = NASDES.Game; G.setPause(true); G.showSettings(); G.setGroup = 'ctrl'; G.renderSettings(); });
    const s = await page.evaluate(() => [...document.querySelectorAll('#setRows [data-k]')].reduce((o, e) => { (o[e.dataset.k] = o[e.dataset.k] || []).push(e.textContent); return o; }, {}));
    ok(s.scheme && s.scheme[4] === 'Inclinaison' && s.tiltk && !s.wheelang && !s.tilt, 'réglages : « Inclinaison » dans « Direction tactile », avec son amplitude ' + JSON.stringify(s.scheme));
    await page.evaluate(() => { const e = document.querySelector('#setRows [data-k="scheme"]'); e.scrollIntoView({ block: 'center' }); });
    await page.screenshot({ path: path.join(out, 'reglages.png') });
    ok(errs.length === 0, 'aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
    await ctx.close();
  };

  /* 2 · iPhone : la demande part au premier vrai toucher ; refus : le volant reste */
  const iphone = async (r) => {
    const { ctx, page, errs } = await phone(br, { scheme: 4 }, IPHONE(r));
    const a = await page.evaluate(() => ({ t: Input.state.tilt, n: window.__ask }));
    await page.touchscreen.tap(420, 200); await page.waitForTimeout(200);
    const b = await page.evaluate(() => { if (Input.state.tilt !== 'denied') __pose(0); return { t: Input.state.tilt, n: window.__ask, opt: NASDES.Game.profile.opt.scheme, wheel: getComputedStyle(document.getElementById('wheel')).display, msg: document.getElementById('toast').textContent }; });
    ok(a.t === 'ask' && a.n === 0 && b.n === 1 && b.opt === 4 && (r === 'granted' ? b.t === 'ok' && b.wheel === 'none' : b.t === 'denied' && b.wheel !== 'none' && /refusé/.test(b.msg)), 'iPhone, ' + r + ' ' + JSON.stringify([a, b]));
    ok(errs.length === 0, 'aucune erreur de page' + (errs.length ? ' : ' + errs[0] : '')); await ctx.close();
  };

  /* Chrome récent : la même fonction existe, mais les mesures arrivent sans accord */
  const chrome = async () => {
    const { ctx, page } = await phone(br, { scheme: 4 }, IPHONE('granted'));
    await page.evaluate(() => __pose(0)); await page.touchscreen.tap(420, 200); await page.waitForTimeout(200);
    const a = await page.evaluate(() => [Input.state.tilt, window.__ask]);
    ok(a[0] === 'ok' && a[1] === 0, 'Chrome récent : aucune demande si les mesures arrivent déjà ' + JSON.stringify(a)); await ctx.close();
  };

  /* 3 · ancienne sauvegarde (interrupteur expérimental), capteur absent, anglais */
  const ancienne = async () => {
    const { ctx, page, errs } = await phone(br, { tilt: 1, tiltinv: 1, lang: 2 });
    const a = await page.evaluate(() => { const o = NASDES.Game.profile.opt; return [o.scheme, o.tilt, o.tiltinv]; });
    ok(a.join() === '4,0,0', 'ancienne sauvegarde : l\'interrupteur devient le choix « Inclinaison » ' + JSON.stringify(a));
    await page.evaluate(() => __steer(200));          // un peu plus de trois secondes de jeu, sans attendre les images d'une machine lente
    const b = await page.evaluate(() => ({ wheel: getComputedStyle(document.getElementById('wheel')).display, msg: document.getElementById('toast').textContent }));
    ok(b.wheel !== 'none' && /does not report/.test(b.msg), 'sans capteur : le volant reste, et le jeu le dit ' + JSON.stringify(b));
    const miss = await page.evaluate(() => { const G = NASDES.Game; __pose(0); G.showSettings(); G.setGroup = 'ctrl'; G.renderSettings(); G.closeSettings(); G.showCalib(); G.closeCalib(); G.showHow(); G.closeHow(); T('Tourne dans le virage : incline le téléphone comme un volant.'); T('Capteur de mouvement refusé : le volant tactile reste affiché. Pour l\'autoriser, ferme le jeu puis rouvre-le.'); T('Recentrer l\'inclinaison'); return [...I18N.missing].filter((k) => !/^(Français|English|mph)$/.test(k)); });
    ok(miss.length === 0, 'anglais : aucune clé manquante ' + JSON.stringify(miss.slice(0, 6)));
    ok(errs.length === 0, 'aucune erreur de page' + (errs.length ? ' : ' + errs[0] : '')); await ctx.close();
  };
  await Promise.all([conduite(), iphone('granted').then(() => iphone('denied')).then(chrome), ancienne()]);
  await br.close(); L.close();
  console.log(fails.length ? '\n' + fails.length + ' contrôle(s) en échec' : '\nTOUT PASSE');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.log('ÉCHEC ' + String(e && e.message || e).split('\n')[0]); console.error(e); process.exit(1); });
