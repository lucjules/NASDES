#!/usr/bin/env node
'use strict';
/* Banc du lot R10 (refonte) : ralentis et temps forts.
   A. Dix courses (familles variées, erreurs de l'IA fréquentes) : le banc relève LUI-MÊME, à chaque pas, chaque accident
      (choc d'au moins 13 m/s, voiture hors d'usage, tonneau ; au derby : voiture éliminée) et chaque changement en tête (sauf au derby : on y compte les dégâts),
      puis vérifie que le résumé (Moments.plan) les montre tous, et qu'il dure de 30 à 60 s.
   B. Le résumé joué d'un bout à l'autre depuis l'écran de résultats (bouton RÉSUMÉ), extrait suivant, mode photo, Échap ;
      un temps fort de la liste rejoué dans le replay complet.
   C. Mémoire du replay : mesurée après chaque course, puis 30 min enregistrées pour 40 voitures (le tampon s'arrête à 25 min,
      ou plus tôt sous le plafond en octets de R15 : 19 min pour 40 voitures sur ordinateur).
   D. Ralenti instantané : accident provoqué sur ovale, neutralisation, proposition, T (puis bouton Vue de la manette) ;
      la course attend, puis reprend exactement où elle était (état des voitures identique) et l'arrivée est la même
      qu'une course sans ralenti.
   --avant : sur une version sans temps forts, seulement les captures « avant » (résultats, replay).
   Usage : node tools/harness/temps-forts.js [--shots=docs/refonte/R10] [--prefix=apres] [--out=f.txt] [--lang=fr|en] [--skip=A,B,C,D] [--only=gp,stock] [--avant] */
const path = require('path');
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const SKIP = arg('skip', '').split(','), SHOTS = arg('shots', ''), PREFIX = arg('prefix', 'apres'), OUT = arg('out', ''), LANG = arg('lang', 'fr'), ONLY = arg('only', ''), AVANT = process.argv.includes('--avant'), KEY = 'ovalia.save.v3';
const lines = [], fails = [];
const say = (s) => { lines.push(s); console.log(s); };
const fail = (s) => { fails.push(s); say('  ÉCHEC : ' + s); };
const storage = (x) => ({ [KEY]: JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 3, qualy: 0, tvintro: 0, tvgfx: 1, chaos: 2, lang: LANG === 'en' ? 2 : 1 }, x || {}), meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) });
const PAD = () => {
  const gp = { b: new Array(17).fill(false), on: false }; window.__gp = gp;
  const mk = () => ({ id: 'manette simulée', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: gp.b.map((p) => ({ pressed: p, touched: p, value: p ? 1 : 0 })) });
  Object.defineProperty(navigator, 'getGamepads', { value: () => (gp.on ? [mk(), null, null, null] : [null, null, null, null]), configurable: true });
};
const FAM = [
  { id: 'gp', name: 'Grand Prix', disc: 'gp', track: 'road', laps: 3 },
  { id: 'stock', name: 'Stock-car', disc: 'stock', track: 'short', laps: 8 },
  { id: 'indy', name: 'Monoplaces d\'ovale', disc: 'indy', track: 'super', laps: 3 },
  { id: 'kart', name: 'Karting', disc: 'kart', track: 'kart1', laps: 4 },
  { id: 'dirt', name: 'Terre (sprint cars)', disc: 'sprint', track: 'dirt', laps: 6 },
  { id: 'truck', name: 'Camions', disc: 'truck', track: 'short', laps: 6 },
  { id: 'gt', name: 'GT', disc: 'gt', track: 'road', laps: 3 },
  { id: 'derby', name: 'Derby', disc: 'derby', track: 'eight', laps: 3 },
  { id: 'mower', name: 'Tondeuses', disc: 'mower', track: 'lawn', laps: 3 },
  { id: 'monster', name: 'Monster trucks', disc: 'monster', track: 'dirtlong', laps: 2 }
].filter((f) => !ONLY || ONLY.split(',').includes(f.id));

async function race(page, F, seed) {
  return page.evaluate(([F, seed]) => {
    const G = NASDES.Game; G.hideTitle && G.hideTitle(); G.endSpecial(); G.setMode('quick');
    G.trackOverride = F.track; G.raceDiscId = F.disc; G.startRace(seed); G.race.laps = F.laps; G.race.state = 'menu'; G.beginRace();
    if (typeof Tele !== 'undefined') Tele.skip();
    if (F.cautions) G.noCautions = false;          // règles complètes (la course rapide « simple » n'a pas de drapeau jaune)
    return { n: G.cars.filter((c) => !c.absent).length };
  }, [F, seed]);
}
/* relevé indépendant, à chaque pas : accidents et changements en tête (le banc ne lit pas Moments pour ça) */
const TRUTH = () => {
  const G = window.NASDES.Game, W = window.__truth = { crash: [], lead: [], ld: -1 };
  const rec = () => { const R = G.race; return !G.qualy && !Replay.on.v && (R.state === 'green' || (R.state === 'finished' && R.endT <= 4)); };
  const derby = () => (G.curDisc || {}).id === 'derby';
  const pi = G.processImpacts; G.processImpacts = function (dt) { if (rec() && !derby()) for (const ev of Impacts) if (ev.vn >= 13) W.crash.push({ t: Replay.abs, id: ev.a.idx, why: 'choc ' + ev.vn.toFixed(0) }); return pi.apply(this, arguments); };
  const co = G.carOut; G.carOut = function (car) { if (rec()) W.crash.push({ t: Replay.abs, id: car.idx, why: 'hors d\'usage' }); return co.apply(this, arguments); };
  const om = G.onMech; G.onMech = function (car, kind) { if (kind === 'flip' && rec()) W.crash.push({ t: Replay.abs, id: car.idx, why: 'tonneau' }); return om.apply(this, arguments); };
  const ts = G.tickSystems; G.tickSystems = function () {
    const r = ts.apply(this, arguments), R = G.race;
    if (rec() && !derby() && R.state === 'green' && !R.rolling && !R.formation) { const ld = G.order.find((c) => !c.absent && !c.gone && !c.out); if (ld) { if (W.ld >= 0 && ld.idx !== W.ld) W.lead.push({ t: Replay.abs, id: ld.idx }); W.ld = ld.idx; } }
    return r;
  };
};
async function toFinish(page, maxSec) {
  for (let t = 0; t < maxSec; t += 5) { const s = await L.sim(page, 5, { drawEvery: 0, auto: true }); if (s.err) return { err: s.err }; if (s.state === 'finished') return s; }
  return { err: 'pas d\'arrivée en ' + maxSec + ' s' };
}
/* l'arrivée, puis la célébration passée d'Entrée : l'écran de résultats */
async function toResults(page) {
  for (let w = 0; w < 40; w++) {
    const s = await page.evaluate(() => ({ pod: typeof Podium !== 'undefined' && Podium.on, res: document.getElementById('results').classList.contains('on') }));
    if (s.res && !s.pod) return true;
    if (s.pod) { await page.keyboard.press('Enter'); await page.waitForTimeout(80); }
    await L.sim(page, 0.5, { drawEvery: 0, auto: true });
  }
  return false;
}
const shot = async (page, name) => { if (!SHOTS) return; await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(SHOTS, PREFIX + '-' + name + '.jpg'), type: 'jpeg', quality: 80 }); };

async function partA(br) {
  say('A. Temps forts et résumé sur ' + FAM.length + ' courses (erreurs de l\'IA fréquentes)');
  let maxN = 0, ok = 0;
  for (const F of FAM) {
    /* le relevé indépendant se pose avant la fin du chargement : l'anti-triche relève les fonctions du jeu au chargement (15zzz-arbitre.js,
       seal) ; posé après, il était vu comme une modification du jeu (« jeu modifié (fn:carOut) »), annulé, et chaque course échouait */
    const t0 = Date.now(), { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: storage(), init: '(' + PAD + ')();document.addEventListener("DOMContentLoaded",' + TRUTH + ');', locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
    await page.waitForTimeout(600);
    const r0 = await race(page, F, 7);
    const f = await toFinish(page, 900);
    if (f.err) { fail(F.name + ' : ' + f.err); await ctx.close(); continue; }
    await L.sim(page, 6, { drawEvery: 0, auto: true });          // la fin de l'enregistrement (4 s après l'arrivée)
    const R = await page.evaluate(() => {
      const G = NASDES.Game, W = window.__truth, cl = Moments.plan(G), B = Replay.base, len = Replay.length;
      const inside = (t) => cl.some((c) => t - B >= c.t0 - 1e-3 && t - B <= c.t1 + 1e-3);
      const by = {}; for (const m of Moments.list) by[m.k] = (by[m.k] || 0) + 1;
      const miss = (arr) => arr.filter((e) => e.t - B >= 0 && e.t - B <= len + 0.05 && !inside(e.t)).map((e) => ({ t: +(e.t - B).toFixed(2), id: e.id, why: e.why || '' }));
      return { len: +len.toFixed(1), dur: +cl.reduce((a, c) => a + (c.t1 - c.t0) / c.sp, 0).toFixed(1), clips: cl.length, slow: cl.filter((c) => c.sp < 1).length, by, n: Moments.count,
        crash: W.crash.length, lead: W.lead.length, missC: miss(W.crash), missL: miss(W.lead), bytes: Replay.bytes, cap: Replay.cap, cars: G.cars.length };
    });
    maxN = Math.max(maxN, R.n);
    const kinds = Object.keys(R.by).map((k) => k + ' ' + R.by[k]).join(', ');
    say('  ' + F.name.padEnd(22) + ' ' + r0.n + ' voitures · course enregistrée ' + R.len + ' s · temps forts : ' + kinds + ' · résumé ' + R.dur + ' s en ' + R.clips + ' extraits (' + R.slow + ' au ralenti)');
    say('  ' + ''.padEnd(22) + ' accidents montrés ' + (R.crash - R.missC.length) + '/' + R.crash + ' · changements en tête montrés ' + (R.lead - R.missL.length) + '/' + R.lead + ' · mémoire du replay ' + (R.bytes / 1048576).toFixed(2) + ' Mo (plafond ' + (R.cap / 1048576).toFixed(1) + ' Mo pour ' + R.cars + ' voitures) · ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    if (R.missC.length) fail(F.name + ' : accidents absents du résumé ' + JSON.stringify(R.missC.slice(0, 5)));
    if (R.missL.length) fail(F.name + ' : changements en tête absents du résumé ' + JSON.stringify(R.missL.slice(0, 5)));
    if (R.dur > 60.05) fail(F.name + ' : résumé de ' + R.dur + ' s (60 s au plus)');
    if (R.dur < Math.min(30, R.len) - 0.5) fail(F.name + ' : résumé de ' + R.dur + ' s (30 s au moins)');
    if (errs.length) fail(F.name + ' : erreurs ' + errs.slice(0, 2).join(' / '));
    if (!R.missC.length && !R.missL.length) ok++;
    await ctx.close();
  }
  say('  ' + ok + '/' + FAM.length + ' courses : tous les accidents et changements en tête sont dans le résumé · temps forts gardés au plus : ' + maxN + ' (plafond 300)');
}

async function partB(br) {
  say('B. Résumé depuis l\'écran de résultats, temps fort de la liste, mode photo');
  const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: storage(), init: PAD, locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  await page.waitForTimeout(600);
  await race(page, { disc: 'stock', track: 'short', laps: 8 }, 7);
  const f = await toFinish(page, 900); if (f.err) { fail('B : ' + f.err); await ctx.close(); return; }
  if (!(await toResults(page))) { fail('B : pas d\'écran de résultats'); await ctx.close(); return; }
  await L.sim(page, 0.3, { drawEvery: 0, auto: true });
  const card = await page.evaluate(() => { const b = document.querySelector('#resGains .hl'); return b ? { sum: (b.querySelector('[data-hl=sum]') || {}).textContent, rows: [...b.querySelectorAll('.hlr')].map((r) => r.textContent) } : null; });
  if (!card) { fail('B : pas de carte « temps forts » sur les résultats'); await ctx.close(); return; }
  say('  carte des résultats : « ' + card.sum + ' » · ' + card.rows.length + ' temps forts : ' + card.rows.map((r) => '« ' + r + ' »').join(' '));
  if (SHOTS) { await page.evaluate(() => { const b = document.querySelector('#resGains .hl'); if (b) b.scrollIntoView({ block: 'center' }); }); await shot(page, 'resultats-temps-forts'); }
  /* le résumé : bouton de la carte (appui simulé comme un toucher) */
  await page.evaluate(() => document.querySelector('#resGains [data-hl=sum]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  let s = await page.evaluate(() => ({ on: Replay.on.v, clips: Replay.P.clips ? Replay.P.clips.length : 0, body: document.body.className }));
  if (!s.on || !s.clips) { fail('B : le bouton RÉSUMÉ n\'ouvre pas le résumé'); await ctx.close(); return; }
  /* lecture d'un bout à l'autre (pas fixes) ; captures des trois premiers extraits */
  const seen = new Set(), caps = []; let sec = 0;
  while (sec < 200) {
    const q = await page.evaluate(() => ({ on: Replay.on.v, ci: Replay.P.ci, cap: (document.getElementById('hlCap') || {}).textContent || '', res: document.getElementById('results').classList.contains('on') }));
    if (!q.on) break;
    if (!seen.has(q.ci)) { seen.add(q.ci); if (q.cap) caps.push(q.cap); if (seen.size <= 3) { await L.sim(page, 1.2, { drawEvery: 0 }); sec += 1.2; await shot(page, 'resume-' + seen.size); continue; } }
    await L.sim(page, 0.5, { drawEvery: 0 }); sec += 0.5;
  }
  const back = await page.evaluate(() => ({ on: Replay.on.v, res: document.getElementById('results').classList.contains('on') }));
  say('  résumé joué : ' + seen.size + '/' + s.clips + ' extraits en ' + sec.toFixed(1) + ' s de jeu · bandeaux : ' + caps.slice(0, 4).map((c) => '« ' + c + ' »').join(' '));
  if (seen.size !== s.clips) fail('B : ' + seen.size + ' extraits joués sur ' + s.clips);
  if (back.on || !back.res) fail('B : la fin du résumé ne ramène pas aux résultats');
  /* extrait suivant (▶), mode photo, Échap */
  await page.evaluate(() => document.querySelector('#resGains [data-hl=sum]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await L.sim(page, 0.5, { drawEvery: 0 });
  await page.evaluate(() => document.getElementById('rpNext').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  const nx = await page.evaluate(() => Replay.P.ci);
  if (nx !== 1) fail('B : ▶ ne passe pas à l\'extrait suivant (' + nx + ')');
  await page.evaluate(() => document.getElementById('rpPhoto').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  const ph = await page.evaluate(() => ({ on: Photo.on, tgt: Photo.target && Photo.target.num }));
  if (!ph.on) fail('B : le bouton PHOTO du résumé n\'ouvre pas le mode photo'); else { await shot(page, 'resume-photo'); say('  mode photo depuis le résumé : voiture #' + ph.tgt); }
  await page.keyboard.press('Escape'); await L.sim(page, 0.1, { drawEvery: 0 });
  await page.keyboard.press('Escape'); await L.sim(page, 0.2, { drawEvery: 0 });
  const es = await page.evaluate(() => ({ ph: Photo.on, on: Replay.on.v, res: document.getElementById('results').classList.contains('on') }));
  if (es.ph || es.on || !es.res) fail('B : Échap ne referme pas photo puis résumé (' + JSON.stringify(es) + ')'); else say('  Échap : mode photo fermé, puis résumé fermé, retour aux résultats');
  /* un temps fort de la liste : le replay complet, à ce moment */
  const mv = await page.evaluate(() => { const r = document.querySelector('#resGains .hlr'); if (!r) return null; const id = +r.dataset.hl, m = Moments.list.find((x) => x.id === id); r.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return { on: Replay.on.v, clips: !!Replay.P.clips, t: +Replay.P.t.toFixed(2), want: +(m.t - Replay.base - Moments.WIN[m.k][0]).toFixed(2), k: m.k }; });
  if (!mv || !mv.on || mv.clips || Math.abs(mv.t - Math.max(0, mv.want)) > 0.1) fail('B : la ligne de temps fort n\'ouvre pas le replay au bon moment ' + JSON.stringify(mv));
  else { say('  ligne « ' + mv.k + ' » : replay complet ouvert à ' + mv.t + ' s (le temps fort moins ' + (mv.want < 0 ? 0 : '') + 'sa fenêtre)'); await L.sim(page, 1.5, { drawEvery: 0 }); await shot(page, 'replay-temps-fort'); }
  await page.evaluate(() => NASDES.Game.closeReplay());
  if (errs.length) fail('B : erreurs ' + errs.slice(0, 2).join(' / '));
  await ctx.close();
}

async function partC(br) {
  say('C. Mémoire du replay');
  const { ctx, page } = await L.open(br, 'fixedres=1&seed=1', { storage: storage(), locale: 'fr-FR' });
  await page.waitForTimeout(400);
  const m = await page.evaluate(() => {
    const G = NASDES.Game, cars = []; for (let i = 0; i < 40; i++) cars.push({ x: i, z: -i, th: 0.1 * i, gone: false, visRoll: 0, visLift: 0 });
    Replay.reset(cars); const out = []; const fps = 15, t0 = performance.now();
    for (let mn = 1; mn <= 30; mn++) { for (let k = 0; k < 60 * fps; k++) Replay.record(1 / fps, cars); if (mn % 5 === 0 || mn === 1) out.push({ mn, mb: +(Replay.bytes / 1048576).toFixed(2), len: +(Replay.length / 60).toFixed(1), base: +(Replay.base / 60).toFixed(1) }); }
    const M = Replay.mem(), r = { out, cap: +(Replay.cap / 1048576).toFixed(2), maxMin: M.maxMin, budget: +(M.budget / 1048576).toFixed(0), ms: Math.round(performance.now() - t0), heap: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null };
    Replay.reset(G.cars); return r;
  });
  say('  40 voitures, 30 min enregistrées (15 images/s) : ' + m.out.map((o) => o.mn + ' min → ' + o.mb + ' Mo (tampon ' + o.len + ' min, début à ' + o.base + ' min)').join(' · '));
  say('  plafond ' + m.cap + ' Mo (' + m.maxMin + ' min × 40 voitures × 6 valeurs × 4 octets ; 25 min au plus, et ' + m.budget + ' Mo au plus depuis R15) · enregistrement des 30 min : ' + m.ms + ' ms' + (m.heap != null ? ' · tas JS ' + m.heap + ' Mo' : ''));
  const last = m.out[m.out.length - 1];
  if (last.mb > m.cap + 0.01) fail('C : mémoire ' + last.mb + ' Mo au-delà du plafond ' + m.cap + ' Mo');
  /* refonte R16 : la durée gardée suit le plafond (25 min, ou moins avec un grand plateau : plafond en octets de R15) */
  if (m.maxMin > 25 || Math.abs(last.len - m.maxMin) > 0.1 || Math.abs(last.base - (30 - m.maxMin)) > 0.1) fail('C : tampon de ' + last.len + ' min, début à ' + last.base + ' min (attendu ' + m.maxMin + ' et ' + (30 - m.maxMin) + ')');
  await ctx.close();
}

/* course d'ovale, un accident provoqué à 40 s : la neutralisation, la proposition, le ralenti (ou rien), l'arrivée */
async function caution(br, how) {
  const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: storage({ chaos: 0 }), init: PAD, locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  await page.waitForTimeout(600); await page.evaluate(() => { running = false; });          // boucle d'affichage arrêtée : trois courses identiques au pas près
  await race(page, { disc: 'stock', track: 'short', laps: 14, cautions: 1 }, 11);
  await L.sim(page, 40, { drawEvery: 0, auto: true });
  await page.evaluate(() => { const G = NASDES.Game, c = G.order.filter((x) => x !== G.player && !x.absent)[3]; G.hurt(c, 1000, 0, 0, 1, 0, { a: c, vn: 30, nx: 1, nz: 0, rx: 0, rz: 0 }); window.__victim = c.num; });
  let st = null;
  for (let i = 0; i < 40; i++) { await L.sim(page, 0.25, { drawEvery: 0, auto: true }); st = await page.evaluate(() => ({ ask: !!Moments.asking, on: (document.getElementById('hlAsk') || {}).className === 'on', flag: NASDES.Game.race.flag, txt: (document.getElementById('hlAsk') || {}).textContent })); if (st.ask) break; }
  const r = { ask: st && st.ask, txt: st && st.txt, flag: st && st.flag, victim: await page.evaluate(() => window.__victim) };
  if (how && r.ask) {
    if (how === 'shot') await shot(page, 'ralenti-proposition');
    const sig = () => page.evaluate(() => JSON.stringify([NASDES.Game.time, NASDES.Game.carSnap()]));
    await page.evaluate(() => { const G = NASDES.Game, o = G.openReplay; G.openReplay = function () { window.__atOpen = JSON.stringify([G.time, G.carSnap()]); G.openReplay = o; return o.apply(this, arguments); }; });          // relevé du banc (instance seulement)
    if (how === 'pad') { await page.evaluate(() => { window.__gp.on = true; window.__gp.b[8] = true; }); await L.sim(page, 0.05, { drawEvery: 0 }); await page.evaluate(() => { window.__gp.b[8] = false; }); }
    else await page.keyboard.press('KeyT');
    await page.waitForTimeout(50);
    const before = await page.evaluate(() => window.__atOpen);          // l'état relevé juste avant l'ouverture du ralenti (à la manette, après le pas où le bouton est lu)
    const q = await page.evaluate(() => ({ on: Replay.on.v, keep: Replay.P.keep, clips: Replay.P.clips ? Replay.P.clips.length : 0, sp: Replay.P.speed, mirror: NASDES.Game.profile.opt.mirror }));
    r.open = q;
    if (how === 'pad') await page.evaluate(() => { window.__gp.on = false; });
    const t0 = await page.evaluate(() => NASDES.Game.time);
    /* pas à pas jusqu'à la fin du ralenti, sans un pas de plus (la course reprend juste après) */
    const run = (n) => page.evaluate((n) => { const G = NASDES.Game; let k = 0; while (Replay.on.v && k < n) { G.update(1 / 60); k++; } return k; }, n);
    let steps = await run(180); if (how === 'shot') { await page.waitForTimeout(450); await shot(page, 'ralenti'); }          // attente : le bandeau finit d'apparaître (animation CSS)
    steps += await run(60 * 30);
    r.sec = +(steps / 60).toFixed(1); r.frozen = (await page.evaluate(() => NASDES.Game.time)) === t0;
    /* état d'avant, champ par champ (le ralenti peut laisser un champ d'affichage de plus, sans effet sur la course) */
    const after = await sig(), A = JSON.parse(before), B = JSON.parse(after), d = [];
    if (A[0] !== B[0]) d.push('time'); A[1].forEach((x, i) => { for (const k in x) if (JSON.stringify(x[k]) !== JSON.stringify(B[1][i][k])) d.push(i + '.' + k); });
    r.same = !d.length; r.diff = d.slice(0, 12).join(' ') + (d.length > 12 ? ' … (' + d.length + ' valeurs, ' + new Set(d.map((x) => x.split('.')[0])).size + ' voiture(s))' : ''); r.nkeys = A[1].reduce((a, x) => a + Object.keys(x).length + Object.keys(x.pj$ || {}).length, 0);
  }
  /* l'arrivée */
  const f = await toFinish(page, 900);
  r.fin = f.err ? null : await page.evaluate(() => NASDES.Game.cars.filter((c) => c.finished).sort((a, b) => a.finishPos - b.finishPos).map((c) => c.num + ':' + c.finishTime.toFixed(3)).join(' '));
  r.err = f.err || (errs.length ? errs.slice(0, 2).join(' / ') : '');
  await ctx.close(); return r;
}
async function partD(br) {
  say('D. Ralenti instantané sous neutralisation (stock-car, ovale court, accident provoqué)');
  const ref = await caution(br, null), ref2 = await caution(br, null), kb = await caution(br, 'shot'), pad = await caution(br, 'pad');
  say('  proposition : ' + (kb.ask ? '« ' + kb.txt + ' » (drapeau ' + kb.flag + ', voiture #' + kb.victim + ')' : 'aucune'));
  if (!kb.ask) { fail('D : pas de proposition de ralenti à la neutralisation'); return; }
  for (const [n, r] of [['T (clavier)', kb], ['bouton Vue (manette)', pad]]) {
    const o = r.open || {};
    say('  ' + n + ' : ralenti ' + (o.on ? 'ouvert' : 'NON ouvert') + ' (vitesse ' + o.sp + '×, ' + o.clips + ' extrait) · fini seul en ' + r.sec + ' s · course figée pendant : ' + (r.frozen ? 'oui' : 'non') + ' · état des voitures identique après : ' + (r.same ? 'oui (' + r.nkeys + ' valeurs)' : 'non') + ' · rétroviseur inchangé : ' + (o.mirror === 0 ? 'oui' : 'non (' + o.mirror + ')'));
    if (!o.on || !o.keep) fail('D : ' + n + ' n\'ouvre pas le ralenti');
    if (!r.frozen) fail('D : ' + n + ' : la course a avancé pendant le ralenti');
    if (!r.same) fail('D : ' + n + ' : l\'état des voitures a changé après le ralenti (' + r.diff + ')');
    if (r.sec >= 30) fail('D : ' + n + ' : le ralenti ne se termine pas seul');
    if (r.err) fail('D : ' + n + ' : ' + r.err);
  }
  /* l'arrivée : comparable seulement si deux courses sans ralenti finissent pareil sur ce chemin (accident, drapeau jaune) */
  const base = ref.fin && ref.fin === ref2.fin, same = ref.fin && ref.fin === kb.fin && ref.fin === pad.fin;
  say('  deux courses sans ralenti, même graine : arrivée ' + (base ? 'identique' : 'différente') + ' · avec le ralenti : ' + (same ? 'identique' : 'différente'));
  say('    sans : ' + (ref.fin || '').split(' ').slice(0, 6).join(' ') + ' …'); say('    sans : ' + (ref2.fin || '').split(' ').slice(0, 6).join(' ') + ' …'); say('    T    : ' + (kb.fin || '').split(' ').slice(0, 6).join(' ') + ' …'); say('    Vue  : ' + (pad.fin || '').split(' ').slice(0, 6).join(' ') + ' …');
  if (base && !same) fail('D : l\'arrivée change avec le ralenti');
  if (!base) say('  (le chemin accident + drapeau jaune n\'est pas reproductible à l\'identique, même sans ralenti : le critère est l\'état des voitures, identique avant et après le ralenti)');
}

async function avant(br) {
  say('Captures « avant » (résultats, replay)');
  const { ctx, page } = await L.open(br, 'fixedres=1&seed=1', { storage: storage(), init: PAD, locale: 'fr-FR' });
  await page.waitForTimeout(600);
  await race(page, { disc: 'stock', track: 'short', laps: 8 }, 7);
  const f = await toFinish(page, 900); if (f.err) { fail(f.err); await ctx.close(); return; }
  if (!(await toResults(page))) { await page.evaluate(() => { if (typeof Podium !== 'undefined' && Podium.on) Podium.end(NASDES.Game); }); await L.sim(page, 1, { drawEvery: 0, auto: true }); }
  const res = await page.evaluate(() => document.getElementById('results').classList.contains('on')); if (!res) fail('avant : pas d\'écran de résultats');
  await shot(page, 'resultats-temps-forts');
  await page.evaluate(() => NASDES.Game.openReplay()); await L.sim(page, 20, { drawEvery: 0 }); await shot(page, 'resume-1');
  await ctx.close();
}

(async () => {
  const t0 = Date.now(), br = await L.browser();
  try {
    if (AVANT) await avant(br);
    else {
      if (!SKIP.includes('A')) await partA(br);
      if (!SKIP.includes('B')) await partB(br);
      if (!SKIP.includes('C')) await partC(br);
      if (!SKIP.includes('D')) await partD(br);
    }
  } catch (e) { fail('exception : ' + (e && e.stack || e)); }
  await br.close(); L.close();
  say((fails.length ? fails.length + ' ÉCHEC(S)' : 'TOUT PASSE') + ' · ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  if (OUT) require('fs').writeFileSync(OUT, lines.join('\n') + '\n');
  process.exit(fails.length ? 1 : 0);
})();
