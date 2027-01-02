#!/usr/bin/env node
'use strict';
/* Banc des modes Kart fun, Élimination et Duels (docs/MODES.md). Usage : node tools/harness/modes.js [--only=menu|fun|objets|elim|duels|net] [--out=dossier]
   A. menu : six onglets, les deux défis réunis, derby et drift absents, tout tient à l'écran (ordinateur, téléphone), anglais traduit ;
   B. élimination : la dernière sort à l'heure dite, une par une ; joueur éliminé, joueur vainqueur, voiture détruite, flashback ;
   C. duels : tournoi gagné, perdu, repris après rechargement, adversaire hors course, sauvegarde abîmée refusée ;
   E. Kart fun : dérapage, turbo, tapis, raccourcis, étoiles et déblocages, circuit remis en état après ;
   J. objets (objets) : chacun des 21 fait ce qu'il dit, le bouclier et l'objet gardé protègent, le dérapage parfait, les pièces changent la conduite ;
   F. Kart fun en ligne (net) : salon réglé sur le mode, karts et dérapages vus chez l'autre, étoiles, retour au salon (seulement avec --only=net) ;
   G. Course fun (party) : un camion et un kart dans la même course avec objets, mêmes règles pour tous, aucun dégât, trois vitesses ;
   H. arène (arene) : ballons à crever, éliminés, classement ;
   I. Course fun en ligne (à la suite de net) : objets, pouvoirs et chocs vus chez l'autre ;
   K. idées (idees) : le jeu propre à chaque voiture ;
   D. les réglages de Course rapide reviennent intacts. Sortie 1 si un contrôle échoue. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', ''), fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
if (out) fs.mkdirSync(out, { recursive: true });
const shot = async (page, n) => { if (!out) return; await page.waitForTimeout(700); await page.screenshot({ path: path.join(out, n + '.png') }); };
const SAVE = (lang) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 2, qv: 3, lang: lang ? 2 : 1 }, meta: { tuto: 1 } }), 'ovalia.welcome.v1': '1' });
const Q = 'menu=0&fixedres=1&seed=5';
const go = (page, tab, set) => page.evaluate(([tab, set]) => { const G = NASDES.Game; G.showQuick(tab); Object.assign(Save.quick.last, set || {}); G.qFix(Save.quick.last); G.renderQuick(); G.quickAct('go'); }, [tab, set]);
const sim = async (page, s, o) => { await page.evaluate(() => { const G = NASDES.Game; if (G.paused) G.setPause(false); }); const r = await L.sim(page, s, Object.assign({ drawEvery: 0 }, o)); if (r.err) ok(false, r.err); return r; };
const green = async (page) => { for (let i = 0; i < 40 && (await page.evaluate(() => NASDES.Game.race.state)) !== 'green'; i++) await sim(page, 1, { auto: 1 }); };

async function menu(br) {
  for (const [nm, o, lang] of [['ordinateur', {}, 0], ['telephone', { viewport: { width: 390, height: 844 }, touch: true, mobile: true }, 0], ['paysage', { viewport: { width: 844, height: 390 }, touch: true, mobile: true }, 0], ['anglais', { locale: 'en-GB' }, 1]]) {
    const a = await L.open(br, Q, Object.assign({ storage: SAVE(lang) }, o)), p = a.page;
    await p.evaluate(() => NASDES.Game.goHome());
    for (const t of ['fun', 'elim', 'duel', 'week']) {
      const r = await p.evaluate((t) => {
        const G = NASDES.Game; G.showQuick(t, t === 'fun' ? 'cat' : ''); const b = document.querySelector('#quick .qgo').getBoundingClientRect(), n = document.querySelectorAll('#qkTabs .qtab').length, on = document.querySelectorAll('#qkTabs .qtab.on').length;
        const wide = [...document.querySelectorAll('#quick .qside *')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1).length;
        const rule = t === 'week' || document.querySelector('.qmrule').getBoundingClientRect().height > 10, txt = document.getElementById('quick').innerText; if (t === 'elim' || t === 'duel') G.quickAct('view:cat');
        return { n, on, wide, go: b.height > 20 && b.right <= innerWidth + 1 && (t === 'week' || b.bottom <= innerHeight + 1), rule, cats: [...document.querySelectorAll('[data-q^="cat:"]')].map((e) => e.dataset.q), txt };
      }, t);
      ok(r.n === (t === 'week' ? 2 : 4) && r.on === 1 && r.go && r.rule && !r.wide, nm + ', ' + t + ' : le fil des écrans, un allumé, règle et départ visibles');
      if (t === 'fun') ok(await p.evaluate(() => { const b = [...document.querySelectorAll('#quick .funp .qsb, #quick .funr .qsb')], q = document.querySelector('#quick .qside').getBoundingClientRect(); return b.length === 10 && document.querySelectorAll('#quick .funs i').length === 5 && b.slice(6).concat(b.slice(0, 6)).every((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }) && q.width > 0; }), nm + ', fun : choix du kart et de la tenue visibles');
      else if (t !== 'week') ok(r.cats.length > 15 && !r.cats.includes('cat:derby') && !r.cats.includes('cat:drift'), nm + ', ' + t + ' : sans derby ni drift');
      if (lang) ok(!/Freine|étoiles|Requin|dernier|pilotes|Gagne|Voitures|semaine\b/.test(r.txt), 'anglais, ' + t + ' : traduit');
      await shot(p, 'menu-' + nm + '-' + t);
    }
    ok(!a.errs.length, nm + ' : aucune erreur de page' + (a.errs[0] ? ' : ' + a.errs[0] : '')); await a.ctx.close();
  }
}

async function fun(br) {
  const a = await L.open(br, Q, { storage: SAVE(0), init: L.CLOCK }), p = a.page;
  await p.evaluate(() => { const q = Save.quick.last; q.cat = 'gp'; q.field = 16; NASDES.Game.showQuick('race'); }); const before = await p.evaluate(() => JSON.stringify(Save.quick.last));
  await p.evaluate(() => { const G = NASDES.Game; G.showQuick('fun', 'cat'); G.quickAct('karts:1'); }); ok(await p.evaluate(() => NASDES.Game.funSee === '1,0,0,0,0' && KartFun.own() === '0,0,0,0,0' && document.querySelectorAll('#quick .funp.lock').length === 1), 'kart pas encore gagné : on le regarde, on ne le prend pas');
  await go(p, 'fun', { track: 'kart3' });
  /* tracé : raccourcis et tapis sur les sept kartodromes, hors des murs */
  let r = await p.evaluate(() => { const L = KartFun.layout(), c = L.cuts[0], G = NASDES.Game; return { n: L.cuts.length, pads: L.pads.length, open: Math.abs(c.side > 0 ? Barriers.inner(c.s) : Barriers.outer(c.s)) - Track.HW, field: G.fieldN, laps: G.race.laps * lapRef(Track.def, G.curDisc) * FUN.pace, fk: G.cars.filter((x) => !x.absent && x !== G.player && x.fk).length }; });
  ok(r.n >= 2 && r.pads >= 5 && r.open > 3, 'raccourcis ouverts dans la ligne de pneus (' + r.n + '), tapis de turbo (' + r.pads + ')'); ok(r.field === 12 && Math.abs(r.laps - 180) < 30 && r.fk === 11, '12 karts, ' + Math.round(r.laps) + ' s de course, chaque adversaire a son style');
  await green(p); await sim(p, 3, { auto: 1 });
  /* dérapage du joueur, seul sur la piste : frein + volant, puis relâché ; un frein tout droit freine.
     Jeu en pause entre deux mesures : seul simStep avance, le résultat ne dépend plus de la vitesse de la machine */
  const step = (n, st, br, thr) => p.evaluate(([n, st, br, thr]) => { const G = NASDES.Game, c = G.player; c.ctrl = (x) => { x.ai = null; x.steer = st; x.brk = br; x.thr = thr; Input.state.brake = br; }; const v0 = c.vf; for (let i = 0; i < n; i++) G.simStep(1 / 60); return { d: c.fdir, ch: c.fch, t: c.fbT, v0, v: c.vf, yw: c.fyw, n: KartFun.run.drifts, w: c.w, hud: (G.funHud(), document.getElementById('funHud').className) }; }, [n, st, br, thr]);
  await p.evaluate(() => { const G = NASDES.Game, c = G.player; G.paused = true; for (const x of G.cars) if (x !== c) { x.gone = true; x.group.visible = false; } c.ai = null; c._autoOn = true; c.place(60, -3); c.vx = Math.sin(c.th) * 24; c.vz = Math.cos(c.th) * 24; c.fbT = 0; });
  await step(1, 0, 0, 1);          // un pas : la vitesse lue au départ (vf) est celle qu'on vient de donner, pas celle d'avant
  r = await step(12, 0, 1, 1); ok(!r.d && r.v < r.v0 - 2, 'frein tout droit : le kart freine');
  await p.evaluate(() => { const c = NASDES.Game.player, s = Track.wrap(KartFun.layout().cuts[0].s - 24); c.place(s, -2.5); c.vx = Math.sin(c.th) * 17; c.vz = Math.cos(c.th) * 17; c.w = 0; c.fbT = 0; });
  r = await step(45, 0.35, 1, 1); ok(r.d === 1 && r.w > 0.2 && r.yw > 0.25 && r.ch > 0.45 && /on/.test(r.hud), 'frein et volant : le kart dérape et la jauge monte'); await p.evaluate(() => NASDES.Game.render()); await shot(p, 'fun-derapage');
  r = await step(12, 0.3, 1, 1); r = await step(2, 0, 0, 1); ok(!r.d && r.t > 0.5 && r.n === 1 && /go/.test(r.hud), 'frein relâché : turbo'); const line = (t) => p.evaluate((t) => { const c = NASDES.Game.player; c.place(70, 0); c.vx = Math.sin(c.th) * 24; c.vz = Math.cos(c.th) * 24; c.w = 0; c.fbT = t; }, t);
  await line(0); const v0 = (await step(40, 0, 0, 1)).v; await line(1); r = await step(40, 0, 0, 1); ok(r.v > v0 + 3, 'le turbo accélère (' + v0.toFixed(1) + ' → ' + r.v.toFixed(1) + ' m/s)');
  /* tapis et raccourci */
  r = await p.evaluate(() => { const G = NASDES.Game, c = G.player, q = KartFun.layout().pads.find((x) => !x.cut); c.place(Track.wrap(q.s - 3), q.lat); c.vx = Math.sin(c.th) * 15; c.vz = Math.cos(c.th) * 15; c.fbT = 0; const n = KartFun.run.pads; c.ctrl = (x) => { x.steer = 0; x.thr = 1; x.brk = 0; Input.state.brake = 0; }; for (let i = 0; i < 12; i++) G.simStep(1 / 60);
    const k = KartFun.layout().cuts[0], o = { pad: KartFun.run.pads - n, t: c.fbT }; c.place(k.s, k.side * (Track.HW + 2)); c.vx = c.vz = 0; G.simStep(1 / 60); o.surf = c.surface; o.lat = Math.abs(c.pj.lat); return o; });
  ok(r.pad === 1 && r.t > 0.4, 'tapis : turbo'); ok(r.surf === 0 && r.lat > 4.5, 'raccourci : le sol porte comme la piste');
  /* arrivée : étoiles, déblocage, sauvegarde, réglages intacts, circuit remis en état */
  await p.evaluate(() => { const G = NASDES.Game, c = G.player; G.race.laps = Math.max(1, c.lapNo); c.dist += 40 * Track.total; c.ctrl = G.playerCtrl; G.race.greenTime -= 120; }); for (let i = 0; i < 60 && (await p.evaluate(() => !NASDES.Game.report)); i++) await sim(p, 2, { auto: 1 });
  r = await p.evaluate(() => { const G = NASDES.Game, F = G.report && G.report.fun && { stars: G.report.niv.st }; return { F, rank: G.report && G.report.rank, m: G.root.meta.fun }; }); ok(r.F && r.F.stars === [3, 2, 2][r.rank - 1] || (r.F && r.rank > 3 && r.F.stars === 1), 'arrivée ' + r.rank + 'e : ' + (r.F && r.F.stars) + ' étoile(s)');
  await sim(p, 6, { auto: 1 }); await shot(p, 'fun-resultats'); ok(await p.evaluate(() => /funres/.test(document.getElementById('resGains').innerHTML)), 'résultats : étoiles affichées');
  r = await p.evaluate(() => { const G = NASDES.Game; G.resultsBack(); const o = { tab: G.qTab }; G.root.meta.et = { t: 9, d: 0 }; G.funSee = ''; G.quickAct('karts:1'); G.quickAct('suits:1'); o.av = KartFun.own(); G.quickAct('funbuy:karts=1'); G.quickAct('funbuy:suits=1'); G.quickAct('funbuy:karts=2'); o.st = Progres.stars(G.root.meta); o.own = KartFun.own(); const s = {}; funSan({ fun: { st: 3, n: 1, k: 5, s: 'x' } }, s); o.san = JSON.stringify(s.fun); G.showQuick('race'); o.q = JSON.stringify(Save.quick.last); return o; });
  ok(r.tab === 'fun' && r.av === '0,0,0,0,0' && r.own === '1,1,0,0,0' && r.st === 3, 'retour à l\'onglet ; kart et tenue achetés avec les étoiles, le troisième refusé faute d\'étoiles'); ok(r.san === '{"st":3,"n":1,"k":0,"s":0,"ow":[3,1],"p":[0,0,0],"vu":0}', 'sauvegarde abîmée : remise en ordre'); ok(r.q === before, 'réglages et catégorie de Course rapide intacts');
  await go(p, 'race', { cat: 'kart', track: 'kart3' }); ok(await p.evaluate(() => { const G = NASDES.Game; return !G.qm && !KartFun.on && !G.player.fun && !G.cars.some((c) => c.fk) && Math.abs(Barriers.inner(400)) < Track.HW + 1.5; }), 'course normale ensuite : ni raccourci, ni turbo, ni déguisement');
  ok(!a.errs.length, 'Kart fun : aucune erreur de page' + (a.errs[0] ? ' : ' + a.errs[0] : '')); await a.ctx.close();
}

async function elim(br) {
  const a = await L.open(br, Q, { storage: SAVE(0), init: L.CLOCK }), p = a.page;
  const st = () => p.evaluate(() => { const G = NASDES.Game; return { t: G.time - G.race.greenTime, n: G.elimLive().length, rank: G.player.rank, s: G.race.state, last: (G.elimLive().pop() || {}).id }; });
  await p.evaluate(() => { const q = Save.quick.last; q.laps = 2; q.rules = 'full'; q.field = 16; }); const before = await p.evaluate(() => JSON.stringify(Save.quick.last));
  /* joueur vainqueur : placé en tête avant chaque élimination */
  await go(p, 'elim', { elN: 8 }); await green(p);
  const lead = () => p.evaluate(() => { const G = NASDES.Game, c = G.player, m = Math.max(...G.elimLive().map((x) => x.dist)); c.dist = Math.max(c.dist, m + 5); });
  let seen = [];
  for (let i = 0; i < 230; i++) { await lead(); await sim(p, 1, { auto: 1 }); const s = await st(); if (!seen.length || seen[seen.length - 1].n !== s.n) seen.push(s); if (i === 50) await shot(p, 'elimination'); if (s.s === 'finished') break; }
  ok(seen.map((s) => s.n).join() === '8,7,6,5,4,3,2,1', 'une élimination à la fois : ' + seen.map((s) => s.n).join(' '));
  ok(seen.slice(1).every((s, i) => Math.abs(s.t - (45 + 25 * i)) < 2), 'à l\'heure : ' + seen.slice(1).map((s) => Math.round(s.t)).join(' ') + ' s');
  let r = await p.evaluate(() => { const G = NASDES.Game; return { r: G.report.rank, w: G.root.meta.elim.wins, gone: G.cars.filter((c) => !c.absent && c.gone).length, pers: JSON.parse(localStorage.getItem(CFG.brand.key)).quick }; });
  ok(r.r === 1 && r.w === 1, 'dernier en piste : victoire comptée');
  const back = await p.evaluate(() => { NASDES.Game.resultsBack(); const G = NASDES.Game; return { tab: G.qTab, qm: G.qm, q: JSON.stringify(Object.assign({}, Save.quick.last, { elN: undefined })) }; });
  ok(back.tab === 'elim' && !back.qm && back.q === before, 'retour à l\'onglet, réglages de Course rapide intacts');
  ok(r.pers && r.pers.last.field === 16 && r.pers.last.rules === 'full', 'sauvegarde pendant la course : les réglages du joueur, pas ceux du mode');
  /* joueur dernier */
  await go(p, 'elim'); await green(p); await p.evaluate(() => { NASDES.Game.player.dist -= 3 * Track.total; }); let red = false;
  for (let i = 0; i < 80; i++) { await sim(p, 1, { auto: 1 }); const s = await st(); if (!red && s.t > 40) { red = await p.evaluate(() => { NASDES.Game.qmHud(); return document.getElementById('elimHud').className.includes('me'); }); await shot(p, 'dernier'); } if (s.s === 'finished') break; }
  ok(red, 'dernier : le compte à rebours passe au rouge');
  r = await p.evaluate(() => { const G = NASDES.Game; return { r: G.report.rank, o: G.player.out, n: G.order.length, t: G.player.finishTime }; });
  ok(r.r === r.n && !r.o && Math.abs(r.t - 45) < 1, 'dernier : éliminé le premier, à 45 s (' + r.r + 'e sur ' + r.n + ')');
  await sim(p, 6); await shot(p, 'elimine'); ok(await p.evaluate(() => /ÉLIMINÉ/.test(document.getElementById('resTitle').textContent)), 'résultats : « ÉLIMINÉ »');
  ok(await p.evaluate(() => !Podium.on && !Moments.list.some((m) => m.k === 'finish')), 'ni podium ni victoire annoncée');
  /* voiture adverse détruite ; joueur détruit */
  await go(p, 'elim'); await green(p); await sim(p, 3, { auto: 1 });
  await p.evaluate(() => { const c = NASDES.Game.order[0]; c.out = true; window.__o = c; }); await sim(p, 1, { auto: 1 }); ok(await p.evaluate(() => __o.elim === 1 && __o.rank === NASDES.Game.order.length), 'adversaire détruit : dernier du classement');
  await p.evaluate(() => { const G = NASDES.Game; G.retirePlayer(); }); r = await p.evaluate(() => { const G = NASDES.Game; return { out: G.report.out, rank: G.player.rank, n: G.order.length }; }); ok(r.out && r.rank === r.n - 1, 'abandon : classé devant les éliminés d\'avant (' + r.rank + 'e sur ' + r.n + ')');
  /* flashback : une élimination rembobinée est annulée */
  await go(p, 'elim'); await green(p); for (let i = 0; i < 44 && (await st()).t < 43; i++) { await lead(); await sim(p, 1, { auto: 1 }); }
  const cp = await p.evaluate(() => { const G = NASDES.Game; return { n: G.elimLive().length, next: G.qm.next }; }); for (let i = 0; i < 5 && (await st()).n === cp.n; i++) await sim(p, 1, { auto: 1 });
  const fb = await p.evaluate(() => { const G = NASDES.Game, after = G.elimLive().length; const why = Flashback.why(); Flashback.open(); if (!Flashback.on) return why; for (let i = 0; i < 400; i++) Flashback.frame(1 / 60); Flashback.resume(); G.updateRanking(); return { after, n: G.elimLive().length, next: G.qm.next }; });
  ok(fb && fb.after === cp.n - 1 && fb.n === cp.n && fb.next === cp.next, 'flashback : l\'élimination est rembobinée ' + JSON.stringify(fb));
  ok(!a.errs.length, 'élimination : aucune erreur de page' + (a.errs[0] ? ' : ' + a.errs[0] : '')); await a.ctx.close();
}

async function duels(br) {
  const a = await L.open(br, Q, { storage: SAVE(0), init: L.CLOCK }), p = a.page;
  const end = async (win) => { await green(p); await p.evaluate((win) => { const G = NASDES.Game, f = G.cars[G.qm.foe], w = win ? G.player : f; w.dist += 40 * Track.total; }, win); for (let i = 0; i < 30 && (await p.evaluate(() => NASDES.Game.race.state)) !== 'finished'; i++) await sim(p, 1, { auto: 1 }); if (!win) for (let i = 0; i < 200 && !(await p.evaluate(() => NASDES.Game.report)); i += 5) await sim(p, 5, { auto: 1 }); return p.evaluate(() => { const G = NASDES.Game; return { d: G.report.duel, n: G.order.length, lvl: G.cars[G.qm.foe].ai.skill, wins: G.root.stats ? G.root.stats.wins : 0, side: Save.quick.last.start }; }); };
  await go(p, 'duel', { cat: 'kart', track: 'kart1' }); const w0 = await p.evaluate(() => JSON.stringify(NASDES.Game.root.meta.duel.run.w[0]));
  let r = await end(true); ok(r.d.won && !r.d.over && r.n === 2 && r.lvl >= 0.3, 'quart gagné, deux voitures en piste');
  await sim(p, 6); await shot(p, 'duel-gagne');
  await p.evaluate(() => NASDES.Game.resultsBack()); ok(await p.evaluate(() => !document.getElementById('quick').classList.contains('stage') && document.querySelectorAll('#quick .dduel').length === 7 && document.querySelectorAll('#quick .dduel.next .me').length === 1), 'menu : tableau du tournoi, demi-finale marquée'); await shot(p, 'tournoi');
  const text = await p.evaluate(() => Save.exportText()), b = await L.open(br, Q, { storage: SAVE(0) });
  const re = await b.page.evaluate((t) => { Save.importText(t); const G = NASDES.Game, R = G.root.meta.duel && G.root.meta.duel.run; const o = {}; const san = (f) => { const m = JSON.parse(JSON.stringify({ duel: { titles: 2, run: R } })); f(m.duel); const x = {}; modes4San(m, x); return x.duel.run; };
    o.w = R && JSON.stringify(R.w[0]); o.r = R && R.r; o.good = !!san(() => {}); o.bad = [san((d) => { d.run.w[0][0] = 'x'; }), san((d) => { d.run.w[1] = [1, 2, 3, 4]; }), san((d) => { d.run.r = 2; }), san((d) => { d.run.w = null; }), san((d) => { d.run.w[0] = [0, 0, 1, 2, 3, 4, 5, 6]; })].every((x) => x === null); return o; }, text);
  ok(re.w === w0 && re.r === 1 && re.good, 'tournoi repris après rechargement'); ok(re.bad, 'tournoi abîmé dans la sauvegarde : écarté'); await b.ctx.close();
  await p.evaluate(() => NASDES.Game.quickAct('go')); const s1 = r.side; r = await end(true); ok(r.d.won && r.d.r === 1 && r.lvl >= 0.55 && r.side !== s1, 'demi-finale gagnée, adversaire plus fort, autre côté de la piste');
  await sim(p, 6); await p.evaluate(() => NASDES.Game.onEnter()); r = await end(true); ok(r.d.won && r.d.over && r.lvl >= 0.8 && r.wins === 0 && await p.evaluate(() => { const D = NASDES.Game.root.meta.duel; return D.titles === 1 && !D.run; }), 'finale par la touche Entrée : tournoi gagné et compté, statistiques de course inchangées');
  await sim(p, 6); await shot(p, 'tournoi-gagne');
  await p.evaluate(() => NASDES.Game.onAgain()); r = await end(false); ok(!r.d.won && r.d.over && r.d.win > 0 && r.d.w.length === 3, 'duel perdu : le tournoi se termine, un vainqueur est nommé');
  await go(p, 'duel', { cat: 'rx' }); await green(p); await p.evaluate(() => { const G = NASDES.Game, f = G.cars[G.qm.foe]; f.out = true; }); await sim(p, 1, { auto: 1 }); ok(await p.evaluate(() => NASDES.Game.race.laps === 1), 'adversaire hors course : dernier tour');
  await p.evaluate(() => NASDES.Game.retirePlayer()); ok(await p.evaluate(() => !NASDES.Game.report.duel.won), 'abandon : duel perdu');
  for (const c of ['endu', 'gp', 'fe', 'mower', 'monster']) { await p.evaluate(() => { NASDES.Game.root.meta.duel.run = null; }); await go(p, 'duel', { cat: c }); await green(p); await sim(p, 20, { auto: 1 }); ok(await p.evaluate(() => { const G = NASDES.Game; return G.order.length === 2 && G.order.every((x) => x.dist > 30 && !x.cls); }), 'duel en ' + c); }
  await p.evaluate(() => NASDES.Game.goHome()); ok(await p.evaluate(() => !NASDES.Game.qm && Save.quick.last.field === 0), 'accueil : plus de mode en cours');
  ok(!a.errs.length, 'duels : aucune erreur de page' + (a.errs[0] ? ' : ' + a.errs[0] : '')); await a.ctx.close();
}

/* G. Course fun : toutes les voitures ensemble (js/15zzzi1-moteur-fun.js). Aucune voiture n'a de code à elle : on ne regarde que ce qui est commun */
async function party(br) {
  const a = await L.open(br, Q, { storage: SAVE(0), init: L.CLOCK }), p = a.page;
  await p.evaluate(() => { const Q = Save.quick.last; window.__q0 = JSON.stringify(Q); }); await go(p, 'party', { cat: 'kart', track: 'kart3', fmix: 1, fspd: 1, fgrav: 0, fjeu: 0 }); await green(p);
  let r = await p.evaluate(() => { const G = NASDES.Game, v = G.cars.filter((c) => !c.absent); window.__n = { use: {}, pw: {}, hit: 0 }; for (const [T, o] of [[FUN_ITEMS, __n.use], [FUN_POWERS, __n.pw]]) for (const k in T) { const f = T[k].use; T[k].use = (...x) => { const c = x[1]; (o[c.kind] = o[c.kind] || {})[k] = 1; return f(...x); }; } const h = Fun.onHurt; Fun.onHurt = (...x) => { __n.hit++; if (h) h(...x); };
    return { me: G.player.kind, kinds: [...new Set(v.map((c) => c.kind))], all: v.every((c) => c.fun && FUN_POWERS[Fun.powerOf(c)]), box: Fun.layout().boxes.length, yellow: G.noCautions }; });
  ok(r.me === 'kart' && r.kinds.some((k) => /heavy|truck|monster/.test(k)) && r.kinds.length >= 11 && r.all, 'Course fun : mon kart, un camion et d\'autres voitures au même départ, chacune son pouvoir (' + r.kinds.join(', ') + ')'); ok(r.box >= 6 && r.yellow, 'des boîtes à objets sur la piste, pas de voiture de sécurité');
  for (let i = 0; i < 24 && (await p.evaluate(() => NASDES.Game.race.state)) !== 'finished'; i++) { await sim(p, 10, { auto: 1 }); if (i === 3) { await p.evaluate(() => NASDES.Game.render()); await shot(p, 'party'); } }
  r = await p.evaluate(() => { const G = NASDES.Game, v = G.cars.filter((c) => !c.absent), n = window.__n, all = new Set(Object.values(n.use).flatMap((o) => Object.keys(o))); return { st: G.race.state, t: Math.round(G.player.finishTime || 0), lap: v.map((c) => c.lapNo), dmg: Math.max(...v.map((c) => c.dmg || 0)), out: v.filter((c) => c.out).length, nan: v.some((c) => !isFinite(c.x + c.z + c.fh)), gros: ['heavy', 'truck', 'monster'].reduce((s, k) => s + Object.keys(n.use[k] || {}).length, 0), kart: Object.keys(n.use.kart || {}).length, n: all.size, hit: n.hit, stars: G.report && G.report.niv && G.report.niv.st }; });
  ok(r.st === 'finished' && !r.out && !r.nan && r.dmg === 0, 'la course va au bout, personne abandonné ni abîmé ' + JSON.stringify(r)); ok(r.gros && r.kart && r.n >= 5 && r.hit > 3, 'le camion et le kart ramassent et lancent des objets'); ok(r.stars >= 1, 'étoiles gagnées'); ok(r.t > 100 && r.t < 300, 'environ trois minutes (' + r.t + ' s)');
  /* les trois vitesses et la gravité se sentent ; une course normale ensuite n'en garde rien */
  const V = []; for (const s of [0, 1, 2]) { await go(p, 'party', { cat: 'gt', track: 'road', fspd: s, fgrav: s === 2 ? 1 : 0 }); V.push(await p.evaluate(() => { const c = NASDES.Game.player, o = { grip: 1, vMax: c.P.vMax, accel: 1, brake: 1 }; Fun.perf(c, o); return o.vMax; })); } ok(V[0] < V[1] * 0.9 && V[1] < V[2] * 0.9, 'tranquille, rapide, folle : ' + V.map((v) => Math.round(v * 3.6)).join(' < ') + ' km/h');
  r = await p.evaluate(() => { const G = NASDES.Game; G.endSpecial && G.endSpecial(); G.resultsBack && G.resultsBack(); return 1; }); await go(p, 'race', { cat: 'gt', track: 'road' }); ok(await p.evaluate(() => { const G = NASDES.Game; return [Fun.active(), G.cars.some((c) => c.fun), G.cars.some((c) => c.fh || c.fsz > 1), G.cars.some((c) => c.fB), G.curDisc.id !== 'gt', G.cars.some((c) => !c.absent && c.kind !== G.player.kind)].map(Number).join(''); }) === '000000', 'course normale après : rien du mode fun ne reste');
  ok(!a.errs.length, 'Course fun : aucune erreur de page' + (a.errs[0] ? ' : ' + a.errs[0] : '')); await a.ctx.close();
}
/* H. arène : les ballons à crever (js/15zzzi2-arene-fun.js) */
async function arene(br) {
  const a = await L.open(br, Q, { storage: SAVE(0), init: L.CLOCK }), p = a.page;
  await go(p, 'party', { cat: 'gt', fjeu: 1, fmix: 1, fspd: 1, fgrav: 0 }); await green(p);
  let r = await p.evaluate(() => { const G = NASDES.Game; return { on: Arene.on(), b: G.cars.filter((c) => !c.absent).every((c) => c.fbl === 3), len: Track.total }; }); ok(r.on && r.b && r.len < 800, 'arène : trois ballons chacun, petite piste (' + Math.round(r.len) + ' m)');
  await sim(p, 20, { auto: 1 }); await p.evaluate(() => NASDES.Game.render()); await shot(p, 'arene');
  for (let i = 0; i < 14 && (await p.evaluate(() => NASDES.Game.race.state)) !== 'finished'; i++) await sim(p, 10, { auto: 1 });
  r = await p.evaluate(() => { const G = NASDES.Game, v = G.order.filter((c) => !c.absent); return { st: G.race.state, b: v.map((c) => c.fbl), k: v.reduce((s, c) => s + c.fkl, 0), dmg: Math.max(...v.map((c) => c.dmg || 0)) }; });
  ok(r.st === 'finished' && r.k >= 3 && r.b.every((b, i) => !i || b <= r.b[i - 1]) && r.dmg === 0, 'arène : ballons crevés, classement par ballons restants, aucune voiture abîmée ' + JSON.stringify(r));
  ok(!a.errs.length, 'arène : aucune erreur de page' + (a.errs[0] ? ' : ' + a.errs[0] : '')); await a.ctx.close();
}

/* J. les objets un par un, le dérapage parfait, les pièces (js/15zzzi3-objets-fun.js, 15zzzi-kartfun.js) */
async function objets(br) {
  const a = await L.open(br, Q, { storage: SAVE(0), init: L.CLOCK }), p = a.page; await go(p, 'fun', { track: 'kart3', weather: 0, fspd: 1 }); await green(p); await sim(p, 15, { auto: 1 });
  const r = await p.evaluate(() => {
    const G = NASDES.Game, c = G.player, out = {}, v = G.cars.filter((x) => !x.absent), K = ['fim', 'fsT', 'fqT', 'fgT', 'fmT', 'fsh', 'fgh', 'frk', 'fbz', 'fsl', 'fnk', 'fol', 'fbT', 'fmz', 'fh', 'fhv', 'fsw']; G.paused = true; if (!c.ai) AI.make(c, G.rng, 0, false);
    const lay = () => { Fun.S.W.length = 0; Fun.S.cd.fill(1e9); v.forEach((x, i) => { for (const k of K) x[k] = 0; x.fit = ''; x.fic = 0; x.fpw = 0; const q = x === c ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 9; x.place(Track.wrap(300 + q), (i % 3 - 1) * 1.5); x.vx = Math.sin(x.th) * 18; x.vz = Math.cos(x.th) * 18; x.w = 0; }); for (let i = 0; i < 4; i++) G.simStep(1 / 60); };
    for (const it of Object.keys(FUN_ITEMS)) {
      lay(); const o = v[Fun.target(Object.assign(c, { ftg: -1 }), 60)], q = { foe: !!o }; if (it === 'ghost') { o.fit = 'giant'; o.fic = 1; } c.fit = it; c.fic = FUN_ITEMS[it].count || 1; q.n = c.fic; const g0 = o ? Fun.gap(c, o) : 0; q.used = Fun.useItem(c); q.left = c.fit; q.W = Fun.S.W.map((w) => w.k).join(); q.me = {}; q.them = {};
      for (let i = 0; i < 150; i++) { for (const x of v) x.fpw = 0; G.simStep(1 / 60); if (i === 40 && o) q.gap = Fun.gap(c, o) - g0; for (const x of v) for (const k of K) if (x[k] > 0) (x === c ? q.me : q.them)[k] = 1; } q.nan = v.some((x) => !isFinite(x.x + x.z + x.vx)); out[it] = q;
    }
    /* protections : bouclier, objet gardé, clone */
    const B = {}; for (const [k, set] of [['bouclier', () => { c.fsh = 9; }], ['gardé', () => { c.fit = 'banana'; c.fic = 1; }], ['clone', () => Fun.put(c, 'clone', 5, -3)], ['rien', () => 0]]) { lay(); set(); B[k] = Fun.hurt(c, 'proj', v[3]) ? 1 : 0; }
    lay(); const o = v[3], n0 = o.vf; const H = {}; for (const [k, f] of [['oil', 'fol'], ['wall', 'fbz'], ['ball', 'fqT'], ['hole', 'fsT'], ['steal', 'fim']]) { o.fim = o.fsh = 0; o.fit = k === 'steal' ? 'giant' : ''; H[k] = Fun.hurt(o, k, c) && (k === 'steal' ? !o.fit : o[f] > 0) ? 1 : 0; for (const x of K) o[x] = 0; } return { out, B, H };
  });
  const O = r.out, t = (k, f) => O[k] && O[k].used && !O[k].nan && f(O[k]), E = { boost: (q) => q.me.fbT, shield: (q) => q.me.fsh, banana: (q) => /banana/.test(q.W), proj: (q) => /proj/.test(q.W) && q.them.fsT, spring: (q) => q.me.fh, bolt: (q) => q.them.fmT, giant: (q) => q.me.fgT, oil: (q) => /oil/.test(q.W), triple: (q) => q.n === 3 && q.left === 'triple', magnet: (q) => q.them.fmz && q.me.fbT, rocket: (q) => q.me.frk && !q.me.fsT, ink: (q) => q.them.fnk && !q.me.fnk, wall: (q) => /wall/.test(q.W), swap: (q) => q.gap > 5, bell: (q) => q.them.fbz && !q.me.fbz, ghost: (q) => q.left === 'giant' && q.me.fgh, hole: (q) => /hole/.test(q.W), clone: (q) => /clone/.test(q.W), rain: (q) => q.W.split('ball').length === 11, slow: (q) => q.them.fsl && !q.me.fsl, mystery: (q) => /boule/.test(q.W) || q.me.fgT || q.me.fsh };
  ok(Object.keys(O).length === 21 && Object.keys(E).length === 21, '21 objets'); const bad = Object.keys(E).filter((k) => !t(k, E[k])); ok(!bad.length, 'chaque objet fait ce qu\'il dit' + (bad.length ? ' ; ratés : ' + bad.map((k) => k + JSON.stringify(O[k])).join(' ') : ''));
  ok(Object.values(r.H).every(Boolean), 'huile, mur, ballon, trou noir et vol ont leur effet ' + JSON.stringify(r.H)); ok(r.B['bouclier'] === 0 && r.B['gardé'] === 0 && r.B.clone === 0 && r.B.rien === 1, 'bouclier, objet gardé et clone arrêtent un missile ' + JSON.stringify(r.B));
  const d = await p.evaluate(() => { const G = NASDES.Game, c = G.player; for (const x of G.cars) if (x !== c) x.gone = true; Fun.S.W.length = 0; c.ai = null; const one = (ch) => { c.place(70, 0); c.vx = Math.sin(c.th) * 20; c.vz = Math.cos(c.th) * 20; c.w = c.fbT = c.touchT = c.impact = 0; c.vf = 20; c.fsT = c.fh = c.fhv = 0; c.fdir = 1; c.fch = ch; c.fpc = 0; c.ctrl = (x) => { x.steer = 0; x.thr = 1; x.brk = 0; Input.state.brake = 0; }; G.simStep(1 / 60); return [c.fbT, c.fpc]; };
    const pf = one(FUN.chg[1] + 0.05), no = one(FUN.chg[1] + FUN.win + 0.1), P = []; for (const fk of ['0,0,0,0,0', '0,0,3,2,2', '0,0,1,3,1', 'x,9,9,-1,z']) { c.fk = ''; const s = KartFun.fkSan(fk); P.push([s, ...KartFun.pts(s)]); } return { pf, no, P, tot: ['chas', 'roue', 'mot'].map((g) => FUN[g].length).join() }; });
  ok(d.pf[1] === 1 && d.no[1] === 0 && d.pf[0] > d.no[0] * 1.2, 'relâcher dans la zone dorée : turbo parfait, plus long (' + d.pf[0].toFixed(2) + ' contre ' + d.no[0].toFixed(2) + ' s)'); ok(d.P[1][1] > 3 && d.P[2][2] > 3 && d.P[3][0] === '0,0,0,0,0' && d.tot === '5,5,5', 'pièces : vitesse ou accélération selon l\'assemblage, valeurs folles remises à zéro');
  ok(!a.errs.length, 'objets : aucune erreur de page' + (a.errs[0] ? ' : ' + a.errs[0] : '')); await a.ctx.close();
}

/* F. Kart fun en ligne : un hôte et un invité, reliés par le faux serveur */
async function net(br) {
  const port = await L.server(); await fetch('http://127.0.0.1:' + port + '/sb/__reset');
  const opts = (fun) => ({ storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 0, qv: 3, lang: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 }, fun } }) }, viewport: out && !L.lente ? { width: 1280, height: 720 } : { width: 480, height: 270 }, timeout: 180000 });          // deux jeux à la fois : petite image sur une machine lente (la page de l'invité ne s'ouvrait plus en 90 s)
  const A = await L.open(br, 'online=local&fixedres=1', opts({ st: 40, n: 5, k: 2, s: 1, p: [4, 0, 1] })), B = await L.open(br, 'online=local&fixedres=1', opts({ st: 60, n: 5, k: 5, s: 4, p: [1, 3, 2] }));
  const wait = (X, fn, a, ms) => X.page.waitForFunction(fn, a, { timeout: ms || 30000 }).then(() => true, () => false);
  await A.page.evaluate(async () => { await Online.register('Alice'); await NetRoom.create(false); }); await wait(A, () => NetRoom.on && !!NetRoom.code);
  await B.page.evaluate(async (c) => { await Online.register('Bob'); await NetRoom.join(c); }, await A.page.evaluate(() => NetRoom.code));
  ok(await wait(A, () => NetRoom.list.length === 2), 'en ligne : Bob est dans le salon d\'Alice');
  await A.page.evaluate(() => { Game.showM2('edit', () => Game.showM2('room')); document.querySelector('[data-m="efun:1"]').click(); }); await shot(A.page, 'fun-salon');
  ok(await A.page.evaluate(() => { const o = !document.querySelector('[data-m^="ecat:"]') && !document.querySelector('[data-m^="edmg:"]') && !document.querySelector('[data-m^="elaps:"]'); document.querySelector('[data-m="etrk:kart3"]').click(); document.querySelector('[data-m="eok"]').click(); return o; }), 'Modifier la course : Kart fun choisi, ni catégorie, ni durée, ni dégâts à régler');
  await B.page.evaluate(() => Game.showM2('room')); ok(await wait(B, () => NetRoom.cfg && NetRoom.cfg.fun === 1 && NetRoom.cfg.track === 'kart3' && /Kart fun/.test(document.querySelector('#m2Scr').textContent)), 'Bob voit « Kart fun » dans le salon');
  for (const X of [A, B]) await X.page.evaluate(() => { Game.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, Game.rng, c.pj.lat, false); return AI.control(c, d, Game); }; });
  await B.page.evaluate(() => { NetRoom.ready = true; NetRoom.hostPeer.send({ t: 'rdy', r: 1 }); }); await A.page.evaluate(() => NetRace.hostStart(Game));
  let g = true; for (const X of [A, B]) g = (await wait(X, () => NetRace.live && Game.race.state === 'green' && Arbitre.on, null, 60000)) && g; ok(g, 'départ commun');
  const look = (X, g) => X.page.evaluate((g) => { const c = Game.cars[NetRace.loc(g)]; return { on: KartFun.on, fun: Game.cars.every((x) => x.absent || x.fun === 1), foe: c.fk, me: KartFun.mine(), cuts: KartFun.layout().cuts.length, mode: document.getElementById('mode') ? document.getElementById('mode').textContent : '' }; }, g);
  const a = await look(A, 1), b = await look(B, 0);
  ok(a.on && b.on && a.fun && b.fun && a.cuts > 0 && a.cuts === b.cuts, 'raccourcis et règles du mode chez les deux'); ok(a.foe === '5,4,1,3,2' && b.foe === '2,1,4,0,1' && a.me === '2,1,4,0,1' && b.me === '5,4,1,3,2', 'chacun voit le kart et la tenue de l\'autre ' + JSON.stringify([a, b]));
  /* lu dans les positions reçues (1,5 s gardées), pas sur l'image : une machine lente en dessine trop peu */
  const sees = (X, g) => wait(X, (g) => { const c = Game.cars[NetRace.loc(g)], B = (NetRace.tr.get(g) || { buf: [] }).buf, S = window._sd = window._sd || {}; if (c.net && B.some((s) => s.f & (NetCodec.F_LEFT | NetCodec.F_RIGHT))) S.d = 1; if (c.net && B.some((s) => s.f & NetCodec.F_TURBO)) S.t = 1; return S.d && S.t && c.net; }, g, 120000);
  const [sa, sb] = await Promise.all([sees(A, 1), sees(B, 0)]); ok(sa && sb, 'dérapages et turbos de l\'autre joueur visibles des deux côtés'); await shot(B.page, 'fun-en-ligne');
  /* échange de place et fusée, lancés par l'invité : vus par l'hôte, et l'arbitre ne les prend pas pour une triche (contrôlé à l'arrivée) */
  const use = (it) => B.page.evaluate(async (it) => { for (let i = 0; i < 400; i++) { const c = Game.player; if (!c.fsT && !c.fqT && !(c.frk > 0) && (it !== 'swap' || FUN_ITEMS.swap.aim(Fun, c) >= 0)) { c.fit = it; c.fic = 1; const d = c.dist; if (Fun.useItem(c)) { const g = Game.cars[c.ftg]; await new Promise((r) => setTimeout(r, 1500)); return { it, g: g ? g.name : '', d: Math.round(Game.player.dist - d) }; } } await new Promise((r) => setTimeout(r, 100)); } return null; }, it);
  await A.page.evaluate(() => { window._fu = []; const h = Fun.hear; Fun.hear = (e) => { if (e.k === 'u') _fu.push(e.it); return h(e); }; }); const sw = await use('swap'), rk = await use('rocket'); ok(rk && (await A.page.evaluate(() => _fu.join())).includes('rocket'), 'échange et fusée de l\'invité vus par l\'hôte ' + JSON.stringify([sw, rk]));
  /* fin de course : la même arrivée, des étoiles chez chacun, sans rien signaler */
  for (const X of [A, B]) await X.page.evaluate(() => { Game.race.laps = 1; });
  let e = true; for (const X of [A, B]) e = (await wait(X, () => Game.report && Game.report.fun, null, 240000)) && e; const st = []; for (const X of [A, B]) st.push(await X.page.evaluate(() => ({ s: Game.report && Game.report.niv && Game.report.niv.st, st: Progres.stars(Game.root.meta), log: Arbitre.log.length, dsq: Game.cars.filter((c) => c.dsq).length })));
  ok(e && st[0].s >= 1 && st[0].st === 40 + st[0].s && st[1].st === 60 + st[1].s && !st[0].dsq && !st[1].dsq, 'arrivée : étoiles chez les deux, personne disqualifié ' + JSON.stringify(st));
  await wait(A, () => $('results').classList.contains('on') && /funres/.test($('resGains').innerHTML)); ok(await A.page.evaluate(() => { const t = $('btnGarage').textContent, r = /funres/.test($('resGains').innerHTML); Game.resultsBack(); return r && /SALON/.test(t) && !Game.netRun && !KartFun.active() && NetRoom.on; }), 'résultats : étoiles affichées, retour au salon');
  /* I. Course fun, dans le même salon : l'hôte choisit le mode, les camions et la vitesse folle */
  await B.page.evaluate(() => { if (Game.netRun) Game.resultsBack(); });
  await A.page.evaluate(() => { const q = (s) => document.querySelector('[data-m="' + s + '"]'); Game.showM2('edit', () => Game.showM2('room')); q('efun:2').click(); q('ecat:heavy').click(); q('efspd:2').click(); q('efmix:1').click(); }); await shot(A.page, 'party-salon'); await A.page.evaluate(() => document.querySelector('[data-m="eok"]').click());
  await B.page.evaluate(() => Game.showM2('room')); ok(await wait(B, () => NetRoom.cfg && NetRoom.cfg.fun === 2 && NetRoom.cfg.fspd === 2 && NetRoom.cfg.cat === 'heavy' && /Course fun/.test(document.querySelector('#m2Scr').textContent)), 'Bob voit « Course fun » et ses réglages dans le salon');
  await B.page.evaluate(() => { NetRoom.ready = true; NetRoom.hostPeer.send({ t: 'rdy', r: 1 }); }); await A.page.evaluate(() => NetRace.hostStart(Game));
  g = true; for (const X of [A, B]) g = (await wait(X, () => NetRace.live && Game.race.state === 'green' && Arbitre.on, null, 60000)) && g; ok(g, 'Course fun : départ commun');
  const [pa, pb] = await Promise.all([A, B].map((X) => X.page.evaluate(() => { window._fx = []; const h = Fun.hear; Fun.hear = (e) => { _fx.push(e.k); return h(e); }; return { sp: Fun.C.spd, box: Fun.layout().boxes.map((b) => Math.round(b.s)).join(), ram: Fun.layout().ramps.map((b) => Math.round(b.s)).join(), who: [...Array(Game.cars.length).keys()].map((g) => { const c = Game.cars[NetRace.loc(g)]; return c && !c.absent ? c.kind : ''; }).join() }; })));
  ok(pa.sp === 2 && JSON.stringify(pa) === JSON.stringify(pb), 'mêmes boîtes, mêmes tremplins, mêmes voitures chez les deux ' + pa.who);
  for (const X of [A, B]) await X.page.evaluate(() => { const c = Game.player; c.fit = 'giant'; c.fitT = 0; Fun.useItem(c); c.fpw = 1; Fun.usePower(c); });
  const big = (X, g) => wait(X, (g) => { const c = Game.cars[NetRace.loc(g)]; return c.net && c.fsz > 1.15 && _fx.includes('u') && _fx.includes('p'); }, g, 20000), [ba, bb] = await Promise.all([big(A, 1), big(B, 0)]); ok(ba && bb, 'l\'objet et le pouvoir d\'un joueur se voient chez l\'autre (voiture géante)'); await shot(B.page, 'party-en-ligne');
  for (const X of [A, B]) await X.page.evaluate(() => { Game.race.laps = 1; });
  e = true; for (const X of [A, B]) e = (await wait(X, () => Game.report && Game.report.fun, null, 240000)) && e; const sp = []; for (const X of [A, B]) sp.push(await X.page.evaluate(() => ({ dsq: Game.cars.filter((c) => c.dsq).length, log: Arbitre.log.length, r: Game.player.rank, o: [0, 1].map((g) => Game.cars[NetRace.loc(g)].rank).join() }))); ok(e && !sp[0].dsq && !sp[1].dsq && sp[0].o === sp[1].o, 'Course fun en ligne : même arrivée chez les deux, personne disqualifié ' + JSON.stringify(sp));
  for (const X of [A, B]) { ok(!X.errs.length, 'en ligne : aucune erreur de page' + (X.errs[0] ? ' : ' + X.errs[0] : '')); await X.ctx.close(); }
}

/* K. une idée par voiture (js/15zzzi3-idees.js, 15zzzi4-idees-jeux.js) : chacune part, sa règle agit, personne ne reste coincé, puis une course normale est propre.
   Quelques-unes seulement : --only=idees --voiture=gp,rx */
const AGIT = { freg: 'c.fi3 > 1', fesp: 'c.ffl > 4', gp: 'Math.abs(c.fro) > 1.5', fe: 'c.fi2 > 0', indy: 'c.fi1 > 6', tour: 'c.fpt > 10', gt: 'c.fi1 > 1', proto: 'c.feu < 0.8', hyper: 'c.fi2 > 0', stock: 'c.fi1 > 2', truck: 'c.fi1 > 1', late: 'c.fpt > 1', retro: 'c.fi1 > 0', legends: 'c.fi1 > 0.4', smod: 'c.fi2 > 0',
  dirt: 'c.fpt > 50', sprint: 'c.fpt > 5', midget: 'c.fi2 > 0', rx: 'c.fi2 > 0', drift: 'c.fpt > 50', heavy: 'c.fpt > 5', derby: 'c.fpt > 1', mower: 'c.fpt > 50', monster: 'c.fpt > 5' };
async function idees(br) {
  const a = await L.open(br, Q, { storage: SAVE(0), init: L.CLOCK }), p = a.page, une = arg('voiture', '');
  let r = await p.evaluate(() => { const D = CATEGORIES.map((k) => k.disc), I = D.map((d) => FUN_IDEES[d]), P = D.map((d) => FUN_POWER_OF[d]); return { n: D.length, i: new Set(I.map((x) => x && x.n)).size, d: new Set(I.map((x) => x && x.d)).size, p: new Set(P.filter((k) => FUN_POWERS[k])).size, j: D.filter((d) => d !== 'kart' && !Idees.J[d]), t: D.flatMap((d) => (FUN_IDEES[d].t || []).filter((t) => !TRACKS[t])) }; });
  ok(r.i === r.n && r.d === r.n && r.p === r.n && !r.j.length && !r.t.length, r.n + ' voitures : autant d\'idées et de pouvoirs, tous différents' + (r.j.length ? ', sans règle : ' + r.j : '') + (r.t.length ? ', circuit inconnu : ' + r.t : ''));
  for (const cat of await p.evaluate((une) => CATEGORIES.filter((k) => k.disc !== 'kart' && (!une || une.split(',').includes(k.id))).map((k) => k.id), une)) {
    await p.evaluate((cat) => { const G = Game; G.showQuick('party', 'idees'); G.ideeGo(Save.quick.last, cat); G.quickAct('go'); }, cat); for (let i = 0; i < 60 && !(await p.evaluate((cat) => Idees.id === CAT[cat].disc && Idees.E.t < 1, cat)); i++) await p.waitForTimeout(100); await green(p);
    await p.evaluate((A) => { const f = {}; for (const d in A) f[d] = new Function('c', 'return ' + A[d]); window.__id = { vu: 0, arret: {}, pire: 0, nan: 0 }; if (!window.__idS) { window.__idS = Idees.step; Idees.step = function (G, dt) { window.__idS.apply(this, arguments); const W = window.__id, t = f[Idees.id]; for (const c of G.cars) { if (c.absent || !t) continue; if (t(c)) W.vu++; if (!isFinite(c.x + c.z + c.fh + c.fpt + c.fi1 + c.fi2 + c.vx + c.vz)) W.nan++; const k = W.arret[c.idx] = Math.abs(c.vf) < 1.2 && G.race.state === 'green' ? (W.arret[c.idx] || 0) + dt : 0; if (k > W.pire) W.pire = k; } }; } }, AGIT);
    let n = 0; for (; n < 6; n++) { await sim(p, 10, { auto: 1 }); if (n > 2 && (await p.evaluate(() => window.__id.vu)) > 0) break; }
    if (out) { await p.evaluate(() => NASDES.Game.render()); await shot(p, 'idee-' + cat); }
    r = await p.evaluate((cat) => { const G = NASDES.Game; Idees.repeint(); return { id: Idees.id === CAT[cat].disc && Fun.powerOf(G.player) === FUN_POWER_OF[Idees.id], vu: window.__id.vu, nan: window.__id.nan, pire: window.__id.pire, d: Math.round(Math.max(...G.cars.map((c) => c.dist || 0))), hud: document.getElementById('ideeHud').className.includes('on'), w: Fun.powerOf(G.player) }; }, cat);
    if (cat === 'fesp') { const n = await p.evaluate(() => Fun.layout().boxes.filter((b) => b.h > 0).length / 2); ok(n > 2, 'fesp : ' + n + ' ponts sur le circuit'); }          // un portique de départ les chassait à plus d'un kilomètre
    ok(r.id && r.vu > 0 && !r.nan && r.hud && r.pire < 12, cat + ' : la règle agit (' + r.vu + ' fois), pouvoir ' + r.w + ', plus long arrêt ' + r.pire.toFixed(1) + ' s' + (r.nan ? ', nombres cassés : ' + r.nan : '') + (r.hud ? '' : ', panneau absent'));
  }
  if (!une || une.split(',').includes('late')) {          // une partie aux points va jusqu'au classement, et la course suivante n'en garde rien
    await p.evaluate(() => { const G = Game; G.showQuick('party', 'idees'); G.ideeGo(Save.quick.last, 'late'); G.quickAct('go'); }); await p.waitForTimeout(500); await green(p); for (let i = 0; i < 14 && (await p.evaluate(() => NASDES.Game.race.state)) !== 'finished'; i++) await sim(p, 10, { auto: 1 });
    r = await p.evaluate(() => { const G = NASDES.Game, L = G.cars.filter((c) => !c.absent).sort((a, b) => a.finishPos - b.finishPos); return { s: G.race.state, ord: L.every((c, i) => c.finishPos === i + 1 && (!i || Math.round(L[i - 1].fpt) >= Math.round(c.fpt))), m: L[0].fpt }; }); ok(r.s === 'finished' && r.ord && r.m > 3, 'couronne : deux minutes, classement aux points (meilleur : ' + Math.round(r.m) + ' s)');
    await go(p, 'race', { cat: 'gt', track: 'road' }); await green(p); r = await p.evaluate(() => { const G = NASDES.Game; return { id: Idees.id, d: !!G.derby, f: G.cars.some((c) => c.fun) }; }); ok(!r.id && !r.d && !r.f, 'course normale ensuite : plus rien de l\'idée');
  }
  ok(!a.errs.length, 'idées : aucune erreur de page' + (a.errs[0] ? ' : ' + a.errs[0] : '')); await a.ctx.close();
}

(async () => {
  const br = await L.browser();
  const P = { menu, fun, objets, elim, duels, party, arene, idees, net }, only = arg('only', '');
  const run = (k) => P[k](br).catch((e) => ok(false, e.stack.split('\n').slice(0, 3).join(' | '))), ks = Object.keys(P).filter((k) => (only ? k === only : k !== 'net'));
  /* machine lente (GitHub) : l'une après l'autre ; à trois pages qui dessinent ensemble, une quatrième ne s'ouvrait plus en 90 s */
  if (L.lente) for (const k of ks) await run(k); else await Promise.all(ks.map(run));
  await br.close(); console.log(fails.length ? fails.length + ' échec(s)' : 'Tout est bon'); process.exit(fails.length ? 1 : 0);
})();
