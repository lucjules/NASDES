'use strict';
/* Outils communs aux bancs : serveur local + Chromium sans écran (Playwright, installé dans l'environnement).
   Le rendu est logiciel (SwiftShader) : les COMPTES (triangles, appels de dessin) sont fiables, les TEMPS ne le sont pas.
   Mode rapide (docs/TESTS-RAPIDES.md), choisi banc par banc dans tout.js ou à la main, sans toucher au jeu :
     OVALIA_RAPIDE=1 : la carte graphique simulée ne dessine rien (tout le reste tourne : course, sons, menus, calculs de l'image) ;
     OVALIA_RAPIDE=2 : en plus, le décor du circuit n'est pas construit (serve.js). Les courses sont les mêmes au bit près (rapide.js le vérifie). */
const { chromium } = require('playwright');
const { start } = require('./serve.js');
const RAPIDE = +process.env.OVALIA_RAPIDE || 0;
/* les ordres de dessin ne font plus rien ; les textures, les programmes et la lecture d'une image restent vrais.
   generateMipmap aussi : une texture chargée pendant que rien ne se dessine doit rester bonne pour l'image d'après (sinon, logos noirs).
   window.__image = true (L.image) : le vrai dessin revient, le temps des images que le banc juge ou garde */
const SANS_DESSIN = () => {
  window.__image = false;
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C)
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer']) { const vrai = C.prototype[k]; if (vrai) C.prototype[k] = function (...a) { if (window.__image) return vrai.apply(this, a); }; }
};
let srv = null, ready = null;
function server() {          // une seule attente, partagée par les pages ouvertes en même temps
  return ready || (ready = new Promise((ok) => { srv = start(0, (s) => ok(s.address().port), require('./faux-serveur.js').hook); }));          // + faux serveur en ligne (?online=local)
}
async function browser() {
  /* pas de --use-angle=swiftshader : il fait aussi passer la page entière (menus, captures) par la carte graphique simulée, bien plus lent
     (docs/TESTS-RAPIDES.md). La 3D, elle, passe toujours par SwiftShader : il n'y a pas de carte graphique */
  return chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--no-proxy-server'] });          // bancs 100 % locaux : un proxy d'environnement sature les 246 scripts et fausse les temps
}
/* réglages de référence des bancs : ceux avec lesquels leurs attentes ont été mesurées. Les réglages de départ du joueur ont changé fin décembre 2026
   (tour de formation, essais libres, arrêt obligatoire, aides légères, tous les messages, règles complètes) : sans cela, un banc attend une course et
   voit un tour de formation. Un banc qui vérifie les réglages de départ passe opts.defauts ; ce qu'un banc écrit lui-même gagne toujours. */
const REF_OPT = { formation: 0, practice: 0, assist: 0, brakeA: 0, msgs: 0, flash: 5 }, REF_QUICK = { mstop: 0, rules: 'simple' };
const KEY_SAVE = 'ovalia.save.v3';
function reference(storage) {
  if (!storage || !storage[KEY_SAVE]) return storage;
  try { const d = JSON.parse(storage[KEY_SAVE]); d.opt = Object.assign({}, REF_OPT, d.opt); const q = d.quick && d.quick.last; if (q) d.quick.last = Object.assign({}, REF_QUICK, q); return Object.assign({}, storage, { [KEY_SAVE]: JSON.stringify(d) }); } catch (e) { return storage; }
}
/* ouvre le jeu ; q : paramètres d'URL ; errs : tableau qui reçoit les erreurs de la page */
async function tryOpen(br, q, opts) {
  opts = opts || {};
  const p = await server();
  const ctx = await br.newContext({ viewport: opts.viewport || { width: 1280, height: 720 }, deviceScaleFactor: opts.dpr || 1, locale: opts.locale || 'fr-FR', hasTouch: !!opts.touch, isMobile: !!opts.mobile, serviceWorkers: 'block' });
  if (RAPIDE) await ctx.addInitScript(SANS_DESSIN);
  if (opts.init) await ctx.addInitScript(opts.init);          // R3 : script injecté avant le jeu (ex. synthèse vocale simulée)
  if (opts.storage) await ctx.addInitScript((s) => { try { for (const k in s) localStorage.setItem(k, s[k]); } catch (e) {} }, opts.defauts ? opts.storage : reference(opts.storage));
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(120000);          // captures, clics et attentes : une machine de GitHub est deux à trois fois plus lente
  page.on('pageerror', (e) => errs.push('pageerror: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)));
  /* le banc n'atteint pas toujours le vrai serveur en ligne (machine sans réseau) : le refus de connexion du navigateur vers lui
     n'est pas une erreur du jeu (le menu Multijoueur écoute les salons publics en direct) */
  const offline = (t) => /^WebSocket connection to 'wss:\/\/[a-z0-9]+\.supabase\.co\/realtime\//.test(t) && /failed/.test(t);
  page.on('console', (m) => { if (m.type() === 'error' && !offline(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  if (+process.env.OVALIA_LENT > 1) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.OVALIA_LENT });          // OVALIA_LENT=3 : rejouer ici ce que voit une machine trois fois plus lente (GitHub)
  /* un chargement qui se bloque (vu sur GitHub seulement) : on note ce qui manque, et open() recommence une fois dans une page neuve */
  const wait = new Set(); page.on('request', (r) => wait.add(r)); for (const e of ['requestfinished', 'requestfailed']) page.on(e, (r) => wait.delete(r));
  const t0 = Date.now(), lim = (opts.timeout || 90000);
  /* le faux serveur en ligne du banc (faux-serveur.js), sauf demande contraire : un banc ne parle jamais au vrai serveur du jeu */
  if (!/(^|&)online=/.test(q || '')) q = (q ? q + '&' : '') + 'online=local';
  try {
    await page.goto('http://127.0.0.1:' + p + '/index.html' + (q ? '?' + q : ''), { waitUntil: 'domcontentloaded', timeout: lim });          // pas 'load' : une ressource lente (voix, SW) bloquait des bancs alors que le jeu était prêt (vérifié juste après)          // R15 : opts.timeout (le niveau Hyper Max charge lentement en rendu logiciel)
    await page.waitForFunction(() => window.NASDES && window.NASDES.Game && window.NASDES.Game.cars && window.NASDES.Game.cars.length > 0, null, { timeout: 120000 });
    if (opts.paquets !== 0) await page.evaluate(async () => { if (typeof Paquets === 'undefined') return; await Paquets.tout(); Game.complete(); Loader.hide(Game); });          // l'écran de chargement de l'ouverture est retiré : il retenait les courses avancées à la main ; tous les fichiers à la demande d'un coup (00a-paquets.js), la piste et les voitures du menu construites (Game.complete) ; paquets: 0 : le jeu tel qu'il s'ouvre (demarrage.js)
    if (!opts.defauts) await page.evaluate(([O, Q, save]) => {
      const G = window.NASDES.Game, o = G.profile && G.profile.opt, d = save ? JSON.parse(save) : {};
      if (o && !save) Object.assign(o, O);
      if (typeof Save !== 'undefined' && Save.quick && !(d.quick && d.quick.last)) Object.assign(Save.quick.last, Q);
    }, [REF_OPT, REF_QUICK, (opts.storage && opts.storage[KEY_SAVE]) || '']);
  } catch (e) {
    const st = await Promise.race([page.evaluate(() => document.readyState + ', ' + document.scripts.length + ' scripts, jeu ' + (window.NASDES ? 'lancé' : 'absent')), new Promise((r) => setTimeout(() => r('page figée'), 5000))]).catch((x) => String(x.message || x).split('\n')[0]);
    e.load = Math.round((Date.now() - t0) / 1000) + ' s ; ' + st + ' ; en attente : ' + ([...wait].slice(0, 4).map((r) => r.url().split('/').pop()).join(', ') || 'rien') + (errs.length ? ' ; ' + errs[0].slice(0, 160) : '');
    await Promise.race([ctx.close(), new Promise((r) => setTimeout(r, 5000))]).catch(() => {}); throw e;
  }
  return { ctx, page, errs };
}
async function open(br, q, opts) {
  const tries = Math.min(2, Math.max(0, (opts && opts.retries) == null ? 1 : opts.retries | 0));          // réessais bornés : 1 par défaut, 2 au plus, jamais en boucle
  for (let i = 0; ; i++) {
    try { return await tryOpen(br, q, opts); } catch (e) {
      if (!e.load || i >= tries) throw e;
      console.log('CHARGEMENT RELANCÉ (' + (i + 1) + '/' + tries + ') : ' + e.load);
    }
  }
}
/* fait avancer la simulation de `sec` secondes par pas fixes (sans attendre l'affichage) ; dessine une image toutes les `drawEvery` étapes */
/* horloge qui suit la simulation (opts.init: CLOCK) : sans elle, sim() fait avancer le jeu plus vite que le temps réel, et sur une machine lente
   l'anti-triche du contre-la-montre a le temps de le voir (« jeu accéléré ») et n'envoie plus rien */
const CLOCK = `(() => { const R = performance.now.bind(performance); let skew = 0, v = null; performance.now = () => (v != null ? v : R() + skew);
  window.__horloge = { start() { v = R() + skew; }, step(dt) { v += dt * 1000; }, stop() { skew = v - R(); v = null; } }; })();`;
async function sim(page, sec, opt) {
  opt = opt || {};
  return page.evaluate(([sec, dt, drawEvery, auto]) => {
    const G = window.NASDES.Game, AI = window.NASDES.AI || window.AI;
    if (auto && G.player && !G.player._autoOn) { G.player._autoOn = true; AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; G.playerCtrl = G.player.ctrl; }
    const n = Math.round(sec / dt), K = window.__horloge; let err = null; if (K) K.start();
    for (let i = 0; i < n; i++) {
      if (K) K.step(dt);
      try { if (!G.paused) G.update(dt); if (drawEvery && i % drawEvery === 0) G.render(); } catch (e) { err = String(e && e.stack || e).split('\n').slice(0, 4).join(' | '); break; }
    }
    if (K) K.stop();
    const p = G.player, R = G.race;
    return { err, state: R.state, t: +R.t.toFixed(1), lap: p.lapNo, rank: p.rank, dist: Math.round(p.dist), laps: R.laps, finished: !!p.finished, best: p.bestLap, cars: G.cars.filter((c) => !c.absent).length, outs: G.cars.filter((c) => c.out && !c.absent).length };
  }, [sec, opt.dt || 1 / 60, opt.drawEvery == null ? 30 : opt.drawEvery, opt.auto !== false]);
}
/* tour seul en piste des adversaires (qualifications) : une estimation (pointe, adhérence, talent) au lieu du vrai tour piloté, qui prend quatre
   secondes par course à lui seul. Pour les bancs qui simulent des saisons entières et mesurent l'argent ou l'histoire, pas l'allure */
async function estimeSolo(page) {
  await page.evaluate(() => { const B0 = CFG.carBase; Qualy.solo = (g, c) => ({ t: 60 * (1 - 0.5 * (c.P.vMax / B0.vMax - 1) - 0.35 * (c.P.grip / B0.grip - 1) - 0.006 * ((c.ai ? c.ai.skill : 0.5) - 0.5)) }); });
}
/* laisse passer n images du jeu : un appui simulé doit durer assez d'images pour être vu, quelle que soit la machine */
const frames = (page, n = 3) => page.evaluate((n) => new Promise((ok) => { let k = 0; const f = () => (++k >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
/* allume (ou éteint) le vrai dessin en mode rapide ; sans effet en jeu complet */
const image = (page, on = true) => page.evaluate((on) => { window.__image = on; }, on);
async function shot(page, file) { await page.evaluate(() => window.NASDES.Game.render()); await page.screenshot({ path: file }); }
function close() { if (srv) srv.close(); srv = null; }
/* machine qui ne dit rien de la vitesse du jeu : GitHub (pas de carte graphique, programmes graphiques longs à compiler), ou ralentie exprès */
const lente = !!process.env.GITHUB_ACTIONS || +process.env.OVALIA_LENT > 1;
/* un moment de STORY (13b-meta.js) monté sans attendre sa condition : essaiMoment(carrière, id, choix), pour le montrer (scenes/planche.js) et le contrôler (scenes.js) */
const MOMENT = `window.essaiMoment = (c, id, choix) => { const b = STORY.find((q) => q.id === id), ids = Object.keys(c.drivers).map(Number).filter((i) => i > 0), nu = c.drivers[ids[6]].name;
  const q = Object.assign({}, c, { news: [{ k: 'retire', p: { old: 'Hugo Moreau', nu, titles: 2, age: 41 } }], offers: [1, 2, 3] }, /boss/.test(id) ? { boss: { name: 'Écurie Zéphyr', hist: [], how: 'new', t: 0 } } : {});
  const x = { last: { rank: 1, venue: 'Grand Ovale', wet: 0, sky: 'day' }, grudge: ids[4], summary: { rank: 1, res: 'promo' } }; return storyScene(b, storyView(b, q, x), q, x, choix || (() => {})); }; 0`;
module.exports = { MOMENT, lente, server, browser, open, sim, estimeSolo, frames, image, shot, close, CLOCK };
