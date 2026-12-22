#!/usr/bin/env node
'use strict';
/* Banc du lot R9 (refonte) : podium, célébrations et résultats télé.
   A. Une course rapide par famille de séries : la célébration de l'arrivée (style, durée), passée d'un appui (Entrée, bouton A),
      puis l'écran de résultats (classement complet, écarts, meilleur tour, pilote du jour).
   B. Gel d'image à l'arrivée : la page tourne en temps réel (boucle requestAnimationFrame du jeu) de 3 s avant la ligne
      jusqu'aux résultats ; on relève chaque intervalle entre deux images.
   Captures : --shots=dossier --prefix=apres. Usage : node tools/harness/podium.js [--shots=docs/refonte/R9] [--prefix=apres] [--out=fichier.txt] [--lang=fr|en] [--skip=A,B,C] [--only=gp,stock] */
const fs = require('fs'), path = require('path');
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const SKIP = arg('skip', '').split(','), SHOTS = arg('shots', ''), PREFIX = arg('prefix', 'apres'), OUT = arg('out', ''), LANG = arg('lang', 'fr'), ONLY = arg('only', ''), KEY = 'ovalia.save.v3';
const lines = [], fails = [];
const say = (s) => { lines.push(s); console.log(s); };
const fail = (s) => { fails.push(s); say('  ÉCHEC : ' + s); };
const storage = () => ({ [KEY]: JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, qualy: 0, tvintro: 0, tvgfx: 1, lang: LANG === 'en' ? 2 : 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) });
const PAD = () => {
  const gp = { b: new Array(17).fill(false), on: false }; window.__gp = gp;
  const mk = () => ({ id: 'manette simulée', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: gp.b.map((p) => ({ pressed: p, touched: p, value: p ? 1 : 0 })) });
  Object.defineProperty(navigator, 'getGamepads', { value: () => (gp.on ? [mk(), null, null, null] : [null, null, null, null]), configurable: true });
};
/* familles de séries : une course chacune */
const FAM = [
  { id: 'gp', name: 'Grand Prix', disc: 'gp', track: 'road', laps: 1 },
  { id: 'kart', name: 'Karting', disc: 'kart', track: 'kart1', laps: 2 },
  { id: 'stock', name: 'Stock-car', disc: 'stock', track: 'short', laps: 2 },
  { id: 'dirt', name: 'Terre (sprint cars)', disc: 'sprint', track: 'dirt', laps: 2 },
  { id: 'indy', name: 'Monoplaces d\'ovale', disc: 'indy', track: 'super', laps: 1 },
  { id: 'endu', name: 'Endurance (3 classes)', disc: 'hyper', track: 'road', laps: 3, endu: { st: ['me', 'me'], classes: [{ disc: 'proto', share: 0.3 }, { disc: 'gt', share: 0.35 }], mk: 0.89 } },
  { id: 'derby', name: 'Derby', disc: 'derby', track: 'eight', laps: 2 },
  { id: 'mower', name: 'Tondeuses', disc: 'mower', track: 'lawn', laps: 2 },
  { id: 'monster', name: 'Monster trucks', disc: 'monster', track: 'dirtlong', laps: 1 }
].filter((f) => !ONLY || ONLY.split(',').includes(f.id));

async function race(page, F, seed) {
  return page.evaluate(([F, seed]) => {
    const G = NASDES.Game; G.hideTitle && G.hideTitle(); G.endSpecial(); G.setMode('quick');
    if (F.endu && typeof Endu !== 'undefined') Endu.force(F.endu);
    G.trackOverride = F.track; G.raceDiscId = F.disc; G.startRace(seed); G.race.laps = F.laps; G.race.state = 'menu'; G.beginRace();
    if (typeof Tele !== 'undefined') Tele.skip();
    return { n: G.cars.filter((c) => !c.absent).length, disc: G.curDisc && G.curDisc.id };
  }, [F, seed]);
}
/* jusqu'à l'arrivée du joueur (pilote automatique), puis jusqu'à ce que l'écran d'arrivée se décide */
async function toFinish(page, maxSec) {
  for (let t = 0; t < maxSec; t += 5) { const s = await L.sim(page, 5, { drawEvery: 0, auto: true }); if (s.err) return { err: s.err }; if (s.state === 'finished') return s; }
  return { err: 'pas d\'arrivée en ' + maxSec + ' s' };
}
const podState = (page) => page.evaluate(() => {
  const G = NASDES.Game, P = typeof Podium !== 'undefined' ? Podium : null, res = document.getElementById('results');
  return { on: !!(P && P.on), style: P && P.style || '', t: P && P.t != null ? +(+P.t).toFixed(2) : null, res: !!(res && res.classList.contains('on')), endT: +G.race.endT.toFixed(2), title: (document.getElementById('podTitle') || {}).textContent || '' };
});

async function partA(br) {
  say('A. Célébrations d\'arrivée et résultats (' + LANG + ')');
  const styles = {};
  for (const F of FAM) {
    const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: storage(), init: PAD, locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
    await page.waitForTimeout(700);
    const r0 = await race(page, F, 21);
    const f = await toFinish(page, 600);
    if (f.err) { fail(F.name + ' : ' + f.err); await ctx.close(); continue; }
    /* la célébration commence peu après l'arrivée */
    let s = await podState(page), w = 0;
    while (!s.on && !s.res && w < 12) { await L.sim(page, 0.25, { drawEvery: 0, auto: true }); w += 0.25; s = await podState(page); }
    if (!s.on) { fail(F.name + ' : pas de célébration à l\'arrivée (résultats : ' + s.res + ')'); await ctx.close(); continue; }
    const st0 = s.style || 'podium'; styles[st0] = (styles[st0] || []).concat(F.id);
    /* quelques secondes de célébration, image rendue */
    await L.sim(page, 4.5, { drawEvery: 0, auto: true });
    if (SHOTS) { await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(SHOTS, PREFIX + '-podium-' + F.id + '.jpg'), type: 'jpeg', quality: 80 }); }
    const s2 = await podState(page);
    /* passée d'un appui : Entrée (bouton A pour la deuxième moitié des familles) */
    const byPad = FAM.indexOf(F) % 2 === 1, t0 = Date.now();
    /* bouton A tenu un vrai instant (150 ms) : le jeu lit aussi la manette entre deux images affichées, et une machine lente en sautait l'appui */
    if (byPad) { await page.evaluate(() => { window.__gp.on = true; window.__gp.b[0] = true; }); await L.sim(page, 0.05, { drawEvery: 0, auto: true }); await page.waitForTimeout(150); await page.evaluate(() => { window.__gp.b[0] = false; }); await L.sim(page, 0.05, { drawEvery: 0, auto: true }); await page.evaluate(() => { window.__gp.on = false; }); }
    else await page.keyboard.press('Enter');
    await page.waitForTimeout(50); await L.sim(page, 0.6, { drawEvery: 0, auto: true });
    const s3 = await podState(page);
    if (s3.on) fail(F.name + ' : « ' + (byPad ? 'bouton A' : 'Entrée') + ' » ne passe pas la célébration');
    if (!s3.res) fail(F.name + ' : pas d\'écran de résultats après la célébration');
    const R = await page.evaluate(() => {
      const G = NASDES.Game, l = document.getElementById('resList'), rows = l ? l.querySelectorAll('.row') : [];
      const d = document.querySelector('#results .dod');
      return { rows: l ? l.querySelectorAll('.row:not(.rhead)').length : 0, n: G.order.length, best: !!(l && l.querySelector('.row u.bl.fl')), dod: d ? [...d.children].map((e) => e.textContent).join(' · ') : '', head: !!(l && l.querySelector('.rhead')), mv: l ? l.querySelectorAll('.row .mv.up, .row .mv.dn').length : 0, pts: l ? l.querySelectorAll('.row:not(.rhead) small.pt').length : 0 };
    });
    if (R.rows < R.n) fail(F.name + ' : classement incomplet (' + R.rows + ' lignes pour ' + R.n + ' voitures)');
    if (SHOTS) { await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(SHOTS, PREFIX + '-resultats-' + F.id + '.jpg'), type: 'jpeg', quality: 80 }); }
    say('  ' + F.name.padEnd(24) + ' ' + r0.n + ' voitures · célébration « ' + st0 + ' » (' + s2.title + ') · passée ' + (byPad ? 'au bouton A' : 'à l\'Entrée') + ' (' + (Date.now() - t0) + ' ms) · résultats : ' + R.rows + ' lignes' + (R.head ? ', en-tête' : '') + (R.best ? ', meilleur tour marqué' : '') + (R.mv ? ', ' + R.mv + ' places gagnées ou perdues' : '') + (R.dod ? ' · ' + R.dod.replace(/\s+/g, ' ').trim() : ''));
    if (errs.length) fail(F.name + ' : erreurs de page : ' + errs.slice(0, 3).join(' ; '));
    await ctx.close();
  }
  say('  styles : ' + Object.entries(styles).map(([k, v]) => k + ' (' + v.join(', ') + ')').join(' · '));
  return styles;
}

/* B. gel d'image : boucle réelle de la page, de 3 s avant la ligne aux résultats */
async function partB(br) {
  say('B. Gel d\'image : de la grille aux 8 premières secondes de course (préparation de la célébration) et à l\'arrivée (temps réel, 960 × 540)');
  for (const F of FAM.filter((x) => ['gp', 'stock', 'indy', 'derby'].includes(x.id))) {
    const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: storage(), viewport: { width: 960, height: 540 } });
    await page.waitForTimeout(700);
    await race(page, F, 21);
    /* 1. en temps réel, de la grille à 8 s après le départ : la célébration se prépare sur la grille et pendant le décompte */
    const rp = await page.evaluate(() => new Promise((done) => {
      const G = NASDES.Game, R = G.race, out = []; let last = performance.now(), t8 = 0;
      const f = (now) => {
        const ph = R.state === 'green' && !R.rolling && !R.formation ? 'course' : 'grille'; out.push({ dt: now - last, ph, left: typeof Podium !== 'undefined' && Podium.pending ? Podium.pending(G) : false }); last = now;
        if (ph === 'course' && !t8) t8 = now + 8000;
        if (!(t8 && now > t8) && out.length < 6000) requestAnimationFrame(f); else done(out);
      };
      requestAnimationFrame(f);
    }));
    const rpG = rp.filter((o) => o.ph === 'grille'), rpC = rp.filter((o) => o.ph === 'course');
    const rpMax = Math.max(0, ...rpC.map((o) => o.dt)), rpBig = rpC.filter((o) => o.dt > 100).length, gMax = Math.max(0, ...rpG.map((o) => o.dt)), gBig = rpG.filter((o) => o.dt > 100).length;
    const leftAtGreen = rpC.length ? rpC[0].left : null;
    /* 2. simulé jusqu'à 3 s de la ligne d'arrivée */
    let near = false;
    for (let t = 0; t < 600 && !near; t += 0.5) {
      await L.sim(page, 0.5, { drawEvery: 0, auto: true });
      near = await page.evaluate(() => { const G = NASDES.Game, p = G.player, v = Math.max(8, Math.hypot(p.vx, p.vz)); return G.race.state === 'finished' || (G.race.laps * Track.total - p.dist) < v * 3; });
    }
    /* temps réel : on relève les images (boucle du jeu) */
    const r = await page.evaluate(() => new Promise((done) => {
      const G = NASDES.Game, out = []; let last = performance.now(), t0 = last, phase = 'course';
      const tag = () => { const res = document.getElementById('results'); return typeof Podium !== 'undefined' && Podium.on ? 'célébration' : res && res.classList.contains('on') ? 'résultats' : G.race.state === 'finished' ? 'arrivée' : 'course'; };
      const f = (now) => {
        const ph = tag(); if (ph !== phase) { out.push({ ev: ph, t: now - t0 }); phase = ph; }
        out.push({ dt: now - last, ph }); last = now;
        if (now - t0 < 16000 && !(ph === 'résultats' && out.filter((o) => o.ph === 'résultats').length > 30)) requestAnimationFrame(f); else done(out);
      };
      requestAnimationFrame(f);
    }));
    const prep = await page.evaluate(() => (typeof Podium !== 'undefined' && Podium.prepMs ? Podium.prepMs : []));
    const fr = r.filter((o) => o.dt != null), dts = fr.map((o) => o.dt).sort((a, b) => a - b), med = dts[Math.floor(dts.length / 2)] || 0;
    const big = fr.filter((o) => o.dt > 100), mx = fr.reduce((a, o) => (o.dt > a.dt ? o : a), { dt: 0, ph: '' });
    const seen = r.filter((o) => o.ev).map((o) => o.ev + ' ' + (o.t / 1000).toFixed(1) + ' s').join(' → ');
    say('  ' + F.name.padEnd(24) + ' ' + fr.length + ' images · médiane ' + med.toFixed(0) + ' ms · la plus longue ' + mx.dt.toFixed(0) + ' ms (' + mx.ph + ') · > 100 ms : ' + big.length + (big.length ? ' (' + big.map((o) => o.dt.toFixed(0) + ' ms ' + o.ph).slice(0, 4).join(', ') + ')' : '') + ' · ' + seen + (prep.length ? ' · préparation pendant la course : ' + prep.join(' + ') + ' ms de calcul, image la plus longue pendant cette phase ' + rpMax.toFixed(0) + ' ms' : ''));
    say('  ' + ''.padEnd(24) + ' grille, décompte, lancement : ' + rpG.length + ' images, la plus longue ' + gMax.toFixed(0) + ' ms, ' + gBig + ' de plus de 100 ms · 8 premières secondes de course : ' + rpC.length + ' images, la plus longue ' + rpMax.toFixed(0) + ' ms, ' + rpBig + ' de plus de 100 ms · préparation ' + (leftAtGreen ? 'pas finie' : 'finie') + ' au départ');
    /* un gel ne se juge que sur une machine rapide : pas sur GitHub (préparer un décor de célébration y prend 40 à 340 ms de compilation graphique, 2 à 11 ms ici), ni sous 25 images/s en course */
    const cs = rpC.map((o) => o.dt).sort((a, b) => a - b), mean = cs.reduce((a, b) => a + b, 0) / Math.max(1, cs.length);
    if (L.lente || mean > 40) say('  NON JUGÉ : ' + F.name + ' : gels d\'image (machine trop lente ; ' + (1000 / mean).toFixed(0) + ' images/s en course, ' + (rpBig + big.length) + ' image(s) de plus de 100 ms)');
    else {
    if (rpBig) fail(F.name + ' : ' + rpBig + ' image(s) de plus de 100 ms dans les 8 premières secondes de course');
    if (prep.some((x) => x > 100)) fail(F.name + ' : une étape de préparation de la célébration dépasse 100 ms (' + prep.join(', ') + ')');
    if (big.length) fail(F.name + ' : ' + big.length + ' image(s) de plus de 100 ms à l\'arrivée');
    }
    if (errs.length) fail(F.name + ' : erreurs de page : ' + errs.slice(0, 3).join(' ; '));
    await ctx.close();
  }
}

/* C. manche de carrière : points de la manche et mouvement au championnat dans le classement */
async function partC(br) {
  say('C. Résultats d\'une manche de carrière (stock-car, championnat déjà entamé)');
  const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: storage(), locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  await page.waitForTimeout(700);
  const r = await page.evaluate(() => {
    const G = NASDES.Game, AI = NASDES.AI, c = Career.start(1, 4242, { cat: 'stock', skill: 50, seasonLen: 0, raceLen: 0 }); c.round = 2;
    for (const id in c.table) c.table[id].p = (37 * id + 11) % 61;          // championnat entamé
    G.root.career = c; G.linkCareer(); G.enterHub();
    const auto = (car, d) => { const R = G.race; if (!car.ai) AI.make(car, G.rng, car.pj.lat, false); if (R.state !== 'qualy') return AI.control(car, d, G); const k = [R.state, R.t, R.goTime, R.greenTime]; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; try { return AI.control(car, d, G); } finally { [R.state, R.t, R.goTime, R.greenTime] = k; } };
    G.playerCtrl = auto; G.player.ctrl = auto;
    const ses = Weekend.runSes(G.career); G.beginRace(); if (typeof Tele !== 'undefined') Tele.skip();
    const run = (sec, stop) => { for (let i = 0; i < sec * 60; i++) { G.paused = false; G.update(1 / 60); if (stop()) return true; } return false; };
    if (G.race.state === 'qualy') { run(700, () => G.qresOpen); if (G.qresOpen) Qualy.go(G); if (typeof Tele !== 'undefined') Tele.skip(); }
    G.race.laps = Math.min(G.race.laps, 3);
    run(1500, () => G.race.state === 'finished' && G.report);
    run(5, () => typeof Podium !== 'undefined' && Podium.on); if (typeof Podium !== 'undefined' && Podium.on) Podium.end();
    run(4, () => document.getElementById('results').classList.contains('on')); G.resT = 9; G.update(1 / 60);
    const l = document.getElementById('resList'), d = document.querySelector('#results .dod');
    return { ses: ses && ses.k, rows: l.querySelectorAll('.row:not(.rhead)').length, pts: [...l.querySelectorAll('.row:not(.rhead) small.pt')].filter((e) => e.textContent).length, up: l.querySelectorAll('small.ch s.up').length, dn: l.querySelectorAll('small.ch s.dn').length, head: l.querySelector('.rhead') ? [...l.querySelector('.rhead').children].map((e) => e.textContent).filter(Boolean).join(' | ') : '', dod: d ? [...d.children].map((e) => e.textContent).join(' · ') : '', res: document.getElementById('results').classList.contains('on') };
  });
  if (!r.res) fail('carrière : pas d\'écran de résultats');
  if (!r.pts) fail('carrière : aucun point de manche dans le classement');
  if (!(r.up + r.dn)) fail('carrière : aucun mouvement au championnat');
  if (SHOTS) { await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(SHOTS, PREFIX + '-resultats-carriere.jpg'), type: 'jpeg', quality: 80 }); }
  say('  séance « ' + r.ses + ' » · ' + r.rows + ' lignes · colonnes : ' + r.head.replace(/\s+/g, ' ') + ' · ' + r.pts + ' voitures marquent des points · championnat : ' + r.up + ' montées, ' + r.dn + ' descentes · ' + r.dod);
  if (errs.length) fail('carrière : erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  await ctx.close();
}

(async () => {
  const br = await L.browser(), t0 = Date.now();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    if (!SKIP.includes('A')) await partA(br);
    if (!SKIP.includes('B')) await partB(br);
    if (!SKIP.includes('C')) await partC(br);
  } catch (e) { fail('banc : ' + (e && e.stack || e)); }
  say((fails.length ? fails.length + ' ÉCHEC(S)' : 'TOUT PASSE') + ' · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  if (OUT) fs.writeFileSync(OUT, lines.join('\n') + '\n');
  await br.close(); L.close(); process.exit(fails.length ? 1 : 0);
})();
