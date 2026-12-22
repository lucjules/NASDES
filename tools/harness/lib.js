'use strict';
/* Outils communs aux bancs : serveur local + Chromium sans écran (Playwright, installé dans l'environnement).
   Le rendu est logiciel (SwiftShader) : les COMPTES (triangles, appels de dessin) sont fiables, les TEMPS ne le sont pas. */
const { chromium } = require('playwright');
const { start } = require('./serve.js');
let srv = null, ready = null;
function server() {          // une seule attente, partagée par les pages ouvertes en même temps
  return ready || (ready = new Promise((ok) => { srv = start(0, (s) => ok(s.address().port), require('./faux-serveur.js').hook); }));          // + faux serveur en ligne (?online=local)
}
async function browser() {
  return chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
}
/* ouvre le jeu ; q : paramètres d'URL ; errs : tableau qui reçoit les erreurs de la page */
async function open(br, q, opts) {
  opts = opts || {};
  const p = await server();
  const ctx = await br.newContext({ viewport: opts.viewport || { width: 1280, height: 720 }, deviceScaleFactor: opts.dpr || 1, locale: opts.locale || 'fr-FR', hasTouch: !!opts.touch, isMobile: !!opts.mobile, serviceWorkers: 'block' });
  if (opts.init) await ctx.addInitScript(opts.init);          // R3 : script injecté avant le jeu (ex. synthèse vocale simulée)
  if (opts.storage) await ctx.addInitScript((s) => { try { for (const k in s) localStorage.setItem(k, s[k]); } catch (e) {} }, opts.storage);
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)));
  /* le banc n'atteint pas toujours le vrai serveur en ligne (machine sans réseau) : le refus de connexion du navigateur vers lui
     n'est pas une erreur du jeu (le menu Multijoueur écoute les salons publics en direct) */
  const offline = (t) => /^WebSocket connection to 'wss:\/\/[a-z0-9]+\.supabase\.co\/realtime\//.test(t) && /failed/.test(t);
  page.on('console', (m) => { if (m.type() === 'error' && !offline(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto('http://127.0.0.1:' + p + '/index.html' + (q ? '?' + q : ''), { waitUntil: 'load', timeout: opts.timeout || 30000 });          // R15 : opts.timeout (le niveau Hyper Max charge lentement en rendu logiciel)
  await page.waitForFunction(() => window.NASDES && window.NASDES.Game && window.NASDES.Game.cars && window.NASDES.Game.cars.length > 0, null, { timeout: 60000 });
  return { ctx, page, errs };
}
/* fait avancer la simulation de `sec` secondes par pas fixes (sans attendre l'affichage) ; dessine une image toutes les `drawEvery` étapes */
async function sim(page, sec, opt) {
  opt = opt || {};
  return page.evaluate(([sec, dt, drawEvery, auto]) => {
    const G = window.NASDES.Game, AI = window.NASDES.AI || window.AI;
    if (auto && G.player && !G.player._autoOn) { G.player._autoOn = true; AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; G.playerCtrl = G.player.ctrl; }
    const n = Math.round(sec / dt); let err = null;
    for (let i = 0; i < n; i++) {
      try { if (!G.paused) G.update(dt); if (drawEvery && i % drawEvery === 0) G.render(); } catch (e) { err = String(e && e.stack || e).split('\n').slice(0, 4).join(' | '); break; }
    }
    const p = G.player, R = G.race;
    return { err, state: R.state, t: +R.t.toFixed(1), lap: p.lapNo, rank: p.rank, dist: Math.round(p.dist), laps: R.laps, finished: !!p.finished, best: p.bestLap, cars: G.cars.filter((c) => !c.absent).length, outs: G.cars.filter((c) => c.out && !c.absent).length };
  }, [sec, opt.dt || 1 / 60, opt.drawEvery == null ? 30 : opt.drawEvery, opt.auto !== false]);
}
async function shot(page, file) { await page.evaluate(() => window.NASDES.Game.render()); await page.screenshot({ path: file }); }
function close() { if (srv) srv.close(); srv = null; }
module.exports = { server, browser, open, sim, shot, close };
