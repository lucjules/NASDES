#!/usr/bin/env node
'use strict';
/* Banc de la salle des trophées (js/15zzze-trophees.js).
   Usage : node tools/harness/trophees.js [--out=dossier] [--quoi=ordinateur,debout,couche,clavier,reste]
   À partir de la carrière des fixtures, avec un palmarès écrit ici dans la sauvegarde (relue et contrôlée par le jeu comme une vraie) :
   - la pastille de l'accueil ouvre la salle (vrai clic, ou vrai toucher sur téléphone) ; RETOUR et Échap ramènent à l'accueil ; Entrée ne lance pas la carrière dessous ;
   - les coupes, trophées et records exposés sont ceux de la sauvegarde (attendus écrits dans le banc), et la visite n'y change rien ;
   - chaque objet, choisi avec ›, est entier dans la zone libre de l'écran ; toucher un objet le choisit ; glisser longe le mur ;
   - grand écran, téléphone debout et couché ; tout au clavier ; plusieurs pages de coupes ; sauvegarde sans aucune coupe ;
   - QG › Statistiques › Vitrine : le bouton ouvre la salle, le retour rend le même onglet ;
   - anglais sans clé manquante ; ouvrir et fermer dix fois ne garde rien en mémoire graphique ; aucune erreur de page. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', '/tmp/trophees-out');
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/saves-v4/carriere.json'), 'utf8'));
/* 60 courses et 20 victoires en stock-car, 40 et 17 en GT : trois trophées sur quatre dans ces deux catégories */
const CATT = 'c_stock_1 c_stock_2 c_stock_3 c_gt_1 c_gt_2 c_gt_3';
const ACHS = ['first_finish', 'first_win', 'wins5', 'wins20', 'podium10', 'champion', 'div3', 'fans10k'];
/* 7 saisons (5 sur le podium, dont 3 titres), 2 séries parallèles sur 3 au podium, 2 coupes de discipline, 2 catégories gagnées,
   un titre d'une carrière effacée : 5 + 2 + 2 + 2 + 1 = 12 coupes ; 3 chronos + 1 record de piste en carrière (l'autre est à un rival) = 4 records */
function save(o) {
  o = o || {}; const s = JSON.parse(JSON.stringify(base)), c = s.careers[0], m = s.meta;
  s.opt.quality = 2; s.opt.motion = 1; if (o.lang) s.opt.lang = o.lang; if (o.empty) return JSON.stringify(s);
  const ranks = o.many ? Array.from({ length: 40 }, () => 1) : [6, 3, 1, 2, 1, 9, 1];
  c.hist = ranks.map((rank, i) => ({ season: i + 1, div: Math.min(2, i >> 1), rank, pts: 100 + i, prize: 0, res: 'stay' })); c.season = ranks.length + 1;
  c.parHist = [{ s: 3, cat: 'kart', rank: 1 }, { s: 4, cat: 'rx', rank: 3 }, { s: 5, cat: 'gt', rank: 8 }];
  c.records = { inter: { t: 31.2, who: 'Alex', you: true, season: 2 }, paper: { t: 23.9, who: 'Reyes', you: false, season: 1 } };
  for (const a of ACHS) m.ach[a] = 1;
  m.medals = { 'cup:gp': 3, 'cup:kart': 1, 'ta:short': 3 }; m.cnt = { races: 212, wins: 37, podiums: 88, laps: 3120, passes: 1543, rival: 9, vmax: 80 };
  m.cs.stock = { races: 60, wins: 20, podiums: 41, natWins: 0, roadWins: 0, best: 1, titles: [0, 0, 0] }; for (const h of c.hist) if (h.rank === 1) m.cs.stock.titles[h.div]++;
  m.cs.gt = { races: 40, wins: 17, podiums: 22, natWins: 0, roadWins: 0, best: 1, titles: [0, 1, 0] };
  s.quick.tt = { 'stock:short': { t: 22.14, g: [] }, 'gt:road': { t: 84.3, g: [] }, 'kart:kart1': { t: 41.77, g: [] } };
  return JSON.stringify(s);
}
async function open(br, st, vp, touch) {
  const o = await L.open(br, 'fixedres=1&seed=4', { storage: { 'ovalia.save.v3': st }, viewport: vp || { width: 1280, height: 720 }, touch: !!touch, mobile: !!touch });
  await o.page.evaluate(() => { const G = NASDES.Game; if (G.m2Open) G.hideM2(); if (!G.titleOpen) G.showTitle(); }); await o.page.waitForSelector('#hbTro', { state: 'visible' }); return o;
}
const press = async (o, sel, touch) => { const b = await o.page.locator(sel).first().boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; if (touch) await o.page.touchscreen.tap(x, y); else await o.page.mouse.click(x, y); await L.frames(o.page, 2); };
/* où sont les objets du mur affiché : leur rectangle à l'écran, et la zone libre entre l'en-tête et la carte du bas ; walk : on les choisit l'un après l'autre
   avec › (image réduite pendant ce temps : la mise en place est la même, le dessin logiciel bien plus rapide) */
const where = (page, walk) => page.evaluate((walk) => {
  const G = NASDES.Game, R = G.renderer, pr = R.getPixelRatio(), v = new THREE.Vector3(), rect = (e) => e.getBoundingClientRect(), id = TrophyRoom.state.st, n = walk ? TrophyRoom.data[id].length : TrophyRoom.walls[id].box.P.length, L = [], off = () => (id === 'ach' ? TrophyRoom.data.achP.slice(0, TrophyRoom.state.page).reduce((a, p) => a + p[2].length, 0) : TrophyRoom.state.page * 24);
  if (walk) R.setPixelRatio(0.1); else G.render();
  for (let i = 0; i < n; i++) {
    if (walk) { TrophyRoom.act('step:1'); TrophyRoom.render(G); }
    const S = TrophyRoom.state, w = TrophyRoom.walls[id], p = w.box.P[walk ? S.sel : i], c = TrophyRoom.camera, X = [], Y = [], hw = p.h ? p.h * 0.38 : p.r * 0.9; c.updateMatrixWorld();
    for (const a of [-1, 1]) for (const b of [0, 1]) { v.set(p.x + a * hw, p.y + (p.h ? b * p.h : (b - 0.5) * p.r), p.z).applyMatrix4(w.g.matrixWorld).project(c); X.push((v.x + 1) / 2 * innerWidth); Y.push((1 - v.y) / 2 * innerHeight); }
    L.push({ i, l: Math.min(...X), r: Math.max(...X), t: Math.min(...Y), b: Math.max(...Y), top: rect(document.querySelector('#troom .scrhead')).bottom, bot: rect(document.getElementById('trFoot')).top, W: innerWidth, name: p.o.name, card: document.querySelector('.trcard').textContent, sel: off() + S.sel });
  }
  if (walk) R.setPixelRatio(pr); return L;
}, walk);
const inside = (q) => q.l >= 0 && q.r <= q.W && q.t >= q.top - 1 && q.b <= q.bot + 1;
const isOpen = (page) => page.evaluate(() => ({ room: TrophyRoom.open, title: NASDES.Game.titleOpen, vis: getComputedStyle(document.getElementById('title')).visibility }));

/* une taille d'écran : ouverture, contenu, chaque objet cadré, toucher, glisser, retour */
async function visit(br, name, vp, touch) {
  const o = await open(br, save(), vp, touch), { page, errs } = o, t = '[' + name + '] ';
  const before = await page.evaluate(() => JSON.stringify([NASDES.Game.root.meta, Save.careers(), Save.quick]));
  await press(o, '#hbTro', touch); let s = await isOpen(page); ok(s.room && s.vis === 'hidden', t + 'la pastille de l\'accueil ouvre la salle');
  const d = await page.evaluate(() => { const D = TrophyRoom.data; return { cups: D.cups.map((c) => c.metal + ' ' + c.name + ' / ' + c.sub), got: D.achP[0][2].filter((a) => a.ok).map((a) => a.id).sort(), all: D.achP[0][2].length, tot: D.ach.length, totOk: D.got, cat: D.ach.filter((a) => a.ok && /^c_/.test(a.id)).map((a) => a.id).join(' '), tout: document.getElementById('trAll').classList.contains('on') ? document.getElementById('trAll').textContent : '', ACH: ACH.length, laps: D.rec.filter((r) => !r.stat).map((r) => r.tr + ' ' + r.big).sort(), stats: D.rec.filter((r) => r.stat).map((r) => r.big.replace(/\s/g, ' ')), sub: document.getElementById('trSub').textContent }; });
  const want = [...new Set(ACHS.concat(Object.keys(base.meta.ach)))].sort(), gold = d.cups.filter((c) => /^3 Champion/.test(c)).length;
  ok(d.cups.length === 12 && gold === 4, t + 'douze coupes, dont quatre titres (un d\'une carrière effacée) : ' + d.cups.length + ', ' + gold);
  ok(d.all === d.ACH && JSON.stringify(d.got) === JSON.stringify(want), t + 'trophées : ' + d.got.length + ' gagnés sur ' + d.all + ', ceux de la sauvegarde');
  ok(d.cat === CATT && d.tot === d.ACH + 104 && d.totOk === want.length + CATT.split(' ').length, t + 'trophées de catégorie : ' + d.cat);
  ok(/NIVEAU DE JOUEUR/.test(d.tout) && /20 victoires en 60 courses/.test(d.tout) && /17 victoires en 40 courses/.test(d.tout), t + 'la salle s\'ouvre sur « Tout » : niveau, étoiles, une carte par catégorie');
  await page.screenshot({ path: path.join(out, name + '-tout.png') });
  ok(d.laps.join('|') === 'inter 0:31,2|kart1 0:41,8|road 1:24,3|short 0:22,1', t + 'records : ' + d.laps.join(', '));
  ok(d.stats.join() === '37,88,212,3 120,1 543,288 km/h', t + 'compteurs : ' + d.stats.join(' · '));
  ok(d.sub === '12 coupes · ' + d.totOk + ' trophées sur ' + d.tot + ' · 4 records', t + 'en-tête : ' + d.sub);
  for (const id of ['cups', 'ach', 'rec']) {
    await press(o, '[data-tr="tab:' + id + '"]', touch); await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(out, name + '-' + id + '.png') });
    const Q = await where(page, true), bad = Q.filter((q) => q.sel !== q.i || !q.card.includes(q.name) || !inside(q)).map((q) => q.name + ' ' + [q.sel, q.l, q.r, q.t, q.b, q.top, q.bot].map(Math.round).join(','));
    ok(!bad.length, t + id + ' : ' + Q.length + ' objets, chacun entier dans la zone libre avec sa carte' + (bad.length ? ' : ' + bad.slice(0, 4).join(' | ') : ''));
    /* un objet visible de la vue d'ensemble, touché pour de vrai */
    await press(o, '[data-tr="all"]', touch); const q = (await where(page)).filter(inside)[1], x = q && (q.l + q.r) / 2, y = q && (q.t + q.b) / 2;
    if (q) { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); }
    const sel = await page.evaluate(() => TrophyRoom.state.sel); ok(q && sel === q.i, t + id + ' : toucher un objet le choisit (' + sel + ', attendu ' + (q && q.i) + ')');
    await page.screenshot({ path: path.join(out, name + '-' + id + '-objet.png') }); await page.evaluate(() => TrophyRoom.act('all'));
  }
  if (vp && vp.width < 500) {          // le mur dépasse l'écran : on le longe
    await press(o, '[data-tr="tab:ach"]', touch); const [a] = await where(page), y = vp.height * 0.5;
    await page.mouse.move(300, y); await page.mouse.down(); await page.mouse.move(180, y, { steps: 4 }); await page.mouse.move(80, y, { steps: 4 }); await page.mouse.up(); const [b] = await where(page);
    ok(b.l < a.l - 150 && b.sel === -1, t + 'glisser longe le mur (' + Math.round(a.l) + ' → ' + Math.round(b.l) + ' px)');
  }
  await press(o, '#trBack', touch); s = await isOpen(page); ok(!s.room && s.title && s.vis === 'visible', t + 'RETOUR : l\'accueil');
  ok(before === await page.evaluate(() => JSON.stringify([NASDES.Game.root.meta, Save.careers(), Save.quick])), t + 'la visite ne change rien à la sauvegarde');
  ok(!errs.length, t + 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : '')); await o.ctx.close();
}
/* clavier seul, puis la vitrine du QG, puis la mémoire */
async function keys(br) {
  const o = await open(br, save()), { page, errs } = o, K = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(120); }, t = '[clavier] ';
  await page.evaluate(() => { Nav.setDev('kb'); Nav.focus(document.getElementById('hbTro')); }); await K('Enter'); ok((await isOpen(page)).room, t + 'Entrée sur la pastille ouvre la salle');
  await K('KeyE'); await K('KeyE'); ok(await page.evaluate(() => TrophyRoom.state.st === 'ach'), t + 'E deux fois : onglet des trophées');
  await page.evaluate(() => Nav.focus(document.querySelector('[data-tr="step:1"]'))); const choisi = (n) => page.waitForFunction((n) => TrophyRoom.state.sel === n, n, { timeout: 8000 }).then(() => L.frames(page, 3)).then(() => true, () => false);          // le vrai changement, pas un délai fixe : une machine chargée est plus lente
  await K('Enter'); await choisi(0); await K('Enter'); ok(await choisi(1), t + 'Entrée deux fois sur › : le deuxième trophée');
  await K('Escape'); let s = await isOpen(page); ok(!s.room && s.title, t + 'Échap : l\'accueil');
  await page.evaluate(() => { Nav.setDev('mouse'); TrophyRoom.show(NASDES.Game); }); await K('Enter'); s = await isOpen(page); ok(s.room && s.title, t + 'Entrée sans bouton choisi ne lance pas la carrière');
  await page.evaluate(() => TrophyRoom.close());
  const mem = await page.evaluate(() => { const G = NASDES.Game, I = G.renderer.info.memory, L = []; for (let i = 0; i < 11; i++) { TrophyRoom.show(G); for (const x of ['ach', 'rec', 'cups']) { TrophyRoom.act('tab:' + x); G.render(); } TrophyRoom.close(); G.render(); L.push(I.geometries + '/' + I.textures); } return L; });
  ok(mem[1] === mem[10], 'dix ouvertures : mémoire graphique stable (géométries/textures ' + mem[1] + ' → ' + mem[10] + ')');
  await page.evaluate(() => NASDES.Game.titleEnter()); await page.waitForFunction(() => { const l = document.getElementById('raceLoad'); return NASDES.Game.hubOpen && (!l || !l.classList.contains('on')); });
  await page.evaluate(() => { const G = NASDES.Game; if (G.histNow()) G.histStop(); G.hubTab = 'season'; G.hubSubTab.season = 'trophies'; G.renderHub(); }); await L.frames(page);
  await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity)); await page.screenshot({ path: path.join(out, 'vitrine.png') });
  await press(o, '[data-trdoor]'); ok((await isOpen(page)).room, '[QG] la vitrine ouvre la salle');
  await press(o, '#trBack'); ok(await page.evaluate(() => !TrophyRoom.open && NASDES.Game.hubOpen && NASDES.Game.hubTab === 'season' && getComputedStyle(document.getElementById('hub')).visibility === 'visible'), '[QG] RETOUR : la vitrine du QG');
  ok(!errs.length, '[clavier, QG] aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : '')); await o.ctx.close();
}
/* sauvegarde sans coupe, plusieurs pages, anglais */
async function rest(br) {
  const run = async (o) => o.page.evaluate(() => { const G = NASDES.Game; TrophyRoom.show(G); TrophyRoom.act('tab:all'); for (const x of ['ach', 'rec', 'cups']) { TrophyRoom.act('tab:' + x); G.render(); TrophyRoom.act('step:1'); G.render(); } });
  let o = await open(br, save({ empty: 1 })); await run(o);
  let r = await o.page.evaluate(() => ({ n: TrophyRoom.data.cups.length, card: document.querySelector('.trcard b').textContent })); ok(r.n === 0 && r.card === 'Ta première coupe' && !o.errs.length, 'aucune coupe : la place de la première est montrée (' + r.card + ')'); await o.page.screenshot({ path: path.join(out, 'vide.png') }); await o.ctx.close();
  o = await open(br, save({ many: 1 })); await run(o);
  r = await o.page.evaluate(() => { const n = TrophyRoom.data.cups.length, seen = new Set(), pg = new Set(); for (let i = 0; i < n; i++) { const S = TrophyRoom.state; seen.add(S.page * 24 + S.sel); pg.add(S.page); TrophyRoom.act('step:1'); } return { n, seen: seen.size, pg: pg.size, back: TrophyRoom.state }; });
  ok(r.n === 47 && r.seen === r.n && r.pg === 2 && r.back.page === 0 && r.back.sel === 0 && !o.errs.length, 'quarante titres : ' + r.n + ' coupes sur ' + r.pg + ' pages, toutes atteintes avec ›, puis retour à la première'); await o.ctx.close();
  o = await open(br, save({ lang: 2 })); await o.page.evaluate(() => I18N.missing.clear()); await run(o);          // les textes de la salle seulement, pas ceux de l'accueil
  r = await o.page.evaluate(() => { const all = []; for (const x of ['cups', 'ach', 'rec']) { TrophyRoom.act('tab:' + x); for (let i = 0; i < TrophyRoom.data[x].length; i++) TrophyRoom.act('step:1'); } return { t: document.getElementById('trTitle').textContent, m: [...I18N.missing] }; });
  ok(r.t === 'TROPHY ROOM' && !r.m.length && !o.errs.length, 'anglais : « ' + r.t + ' », aucune clé manquante ' + JSON.stringify(r.m.slice(0, 12))); await o.ctx.close();
}
(async () => {
  fs.mkdirSync(out, { recursive: true }); const br = await L.browser();
  const quoi = arg('quoi', ''), T = { ordinateur: () => visit(br, 'ordinateur', { width: 1280, height: 720 }), debout: () => visit(br, 'telephone-debout', { width: 390, height: 844 }, true), couche: () => visit(br, 'telephone-couche', { width: 844, height: 390 }, true), clavier: () => keys(br), reste: () => rest(br) };
  await Promise.all(Object.keys(T).filter((k) => !quoi || quoi.split(',').includes(k)).map((k) => T[k]()));          // --quoi=clavier,debout : une partie seulement
  await br.close(); L.close(); console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
