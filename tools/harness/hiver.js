#!/usr/bin/env node
'use strict';
/* Banc du kart dans la carrière (js/15zzzq-hiver.js, docs/SALLES.md) :
   1 · la mini-course : dans une carrière qui commence, la scène d'après attend ; elle part en mini-kart avec sept pilotes dont Téo, elle finit, on revient au QG,
       la scène suit, le championnat est intact ; refusée, l'histoire continue aussi ;
   2 · l'hiver : pas de carte en première saison ; en deuxième, trois salles différentes ; une soirée entière rapporte son prix, une fois ; le reste est intact ;
   3 · un record de salle battu pendant l'hiver amène une offre (ou un chèque pour un patron) ; en course rapide, rien ;
   4 · la sauvegarde garde tout ; les textes existent en anglais.
   Usage : node tools/harness/hiver.js [--img=dossier]   Code de sortie 1 au moindre problème. */
const L = require('./lib.js'), IMG = (process.argv.find((a) => a.startsWith('--img=')) || '').slice(6);
let bad = 0; const check = (c, m, x) => { if (!c) bad++; console.log((c ? 'ok    ' : 'ÉCHEC ') + m + (c || x === undefined ? '' : ' : ' + JSON.stringify(x))); };
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 4, tvintro: 0, lang: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }), 'ovalia.welcome.v1': '1' };
const FN = `NASDES.Hist.auto = mulberry32(11);          // les scènes du récit se jouent toutes seules
window.neuve = (o) => { const G = NASDES.Game, c = Career.start(1, 4242, Object.assign({ cat: 'kart', skill: 40, seasonLen: 1, raceLen: 1, rules: {}, phys: 0 }, o && o.start)); G.root.careers = [c]; G.root.career = c; G.setMode('career'); G.linkCareer(); return c; };
window.fige = () => { const c = NASDES.Game.root.career; return JSON.stringify([c.table, c.round, c.season, c.up, c.car, c.dmg, c.totals, c.hist, c.contract]); };
window.pilote = () => { const G = NASDES.Game, P = G.player; P._autoOn = false; AI.make(P, G.rng, 0, false); P.ctrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, d, G); }; };`;
const shot = async (p, n) => { if (IMG) await p.screenshot({ path: IMG + '/' + n + '.png' }); };
const prete = (p) => p.waitForFunction(() => !Loader.busy && NASDES.Game.race.state !== 'menu', null, { timeout: 90000 });
(async () => {
  const br = await L.browser(), { page: p, errs } = await L.open(br, 'fixedres=1&seed=5', { storage: SAVE, init: L.CLOCK, viewport: { width: 1280, height: 720 } }); await p.evaluate(FN);
  /* 1 · la mini-course */
  const a = await p.evaluate(() => { const c = neuve(), G = NASDES.Game; G.enterHub(); const s = Object.keys(c.rc ? c.rc.seen : {}); G.renderHub(); return { rc: !!c.rc, s, due: Hiver.miniDue(c), q: c.rc && c.rc.q[0], txt: $('hubBody').innerText.replace(/\s+/g, ' '), hiver: Hiver.can(c) }; });
  check(a.rc && a.s.includes('pro_a') && a.s.includes('pro_b') && !a.s.includes('pro_c') && a.due, 'la scène d\'après attend la mini-course', a); check(/mini-course des Tilleuls/.test(a.txt) && /Courir : trois tours/.test(a.txt), 'sa carte est sur la page Course', a.txt.slice(0, 300)); check(!a.hiver, 'pas de soirée d\'hiver en première saison');
  await shot(p, 'mini-carte');
  await p.evaluate(() => { window.avant = fige(); NASDES.Game.hubAct('hiv:mini'); }); await prete(p); await p.evaluate(() => { Tele.skip(); pilote(); });
  const g = await p.evaluate(() => { const G = NASDES.Game, on = G.cars.filter((c) => !c.absent); return { trk: Track.def.id, era: G.curDisc.era, n: on.length, laps: G.race.laps, teo: on.some((c) => c.name === 'Téo Brandt') }; }); check(g.trk === 'kart2' && g.era === 'kmini' && g.n === 7 && g.laps === 3 && g.teo, 'sept mini-karts, trois tours, Téo est là', g);
  if (IMG) { await L.sim(p, 9, { dt: 1 / 60, drawEvery: 0, auto: false }); await p.evaluate(() => NASDES.Game.render()); await shot(p, 'mini-course'); }
  for (let i = 0; i < 30; i++) { const q = await L.sim(p, 20, { dt: 1 / 60, drawEvery: 0, auto: false }); if (q.err) { check(false, 'la course plante', q.err); break; } if (await p.evaluate(() => $('results').classList.contains('on'))) break; }
  await p.evaluate(() => { if (Podium.on) Podium.end(); }); await p.waitForTimeout(500); await shot(p, 'mini-resultat');
  const m = await p.evaluate(() => { const G = NASDES.Game, c = G.root.career, R = G.report && G.report.inv, beat = !!(R && R.beat), txt = $('results').innerText.replace(/\s+/g, ' '), rank = G.report && G.report.rank; G.onAgain(); return { mini: c.inv.mini, rank, beat, flag: !!c.rc.flags.p_beat, seen: !!c.rc.seen.pro_c, mode: G.mode, hub: G.hubOpen, same: fige() === avant, txt, due: Hiver.miniDue(c) }; });
  check(m.mini >= 1 && m.mini === m.rank && m.beat === m.flag && /Téo/.test(m.txt), 'la place est notée, et qui de toi ou de Téo a gagné (P' + m.rank + (m.beat ? ', devant lui' : ', derrière lui') + ')', m); check(m.mode === 'career' && m.hub && m.seen && m.same && !m.due, 'retour au QG : la scène suit, le championnat est intact', m);
  const n = await p.evaluate(() => { const c = neuve(), G = NASDES.Game; G.enterHub(); G.hubAct('hiv:minino'); return [c.inv.mini, !!c.rc.seen.pro_c, Hiver.miniDue(c)]; }); check(n[0] === 99 && n[1] && !n[2], 'refusée : l\'histoire continue', n);
  /* 2 · une soirée d'hiver */
  const h = await p.evaluate(() => { const c = neuve({ start: {} }), G = NASDES.Game; c.season = 2; c.round = 0; c.t = null; c.cupOffer = null; if (c.rc) c.rc.q = []; G.enterHub(); G.renderHub(); const H3 = Hiver.halls(c), H4 = (c.season = 3, Hiver.halls(c)); c.season = 2; return { can: Hiver.can(c), H3, H4, txt: $('hubBody').innerText.replace(/\s+/g, ' ') }; });
  check(h.can && new Set(h.H3.concat(h.H4)).size === 6 && /Les soirées d'hiver/.test(h.txt), 'trois salles cet hiver, les trois autres le suivant : ' + h.H3.join(', '), h); await shot(p, 'hiver-carte');
  await p.evaluate(() => { const c = NASDES.Game.root.career; window.avant = fige(); window.sous = c.money; NASDES.Game.hubAct('hiv:go1'); });
  for (let step = 0; step < 3; step++) {
    await p.waitForFunction(() => !Loader.busy, null, { timeout: 90000 });
    const r = await p.evaluate(() => { const G = NASDES.Game; let fini = 0, auto = 0; for (let i = 0; i < 60 * 520; i++) { if (!auto && G.race.state !== 'menu') { pilote(); auto = 1; } G.update(1 / 60); if (G.qresOpen) Qualy.go(G); if ((G.race.state === 'finished' || G.race.state === 'done') && ++fini > 420) break; } if (Podium.on) Podium.end(); if (Comptoir.on) Comptoir.end(); for (let i = 0; i < 90; i++) G.update(1 / 60); const seul = $('results').classList.contains('on'); if (!seul) G.finishRace && G.finishRace(); const R = G.report && G.report.soir; return R && { seul, step: R.step, over: R.over, rank: R.rank, car: R.car, trk: Track.id, again: $('againTxt').textContent }; });
    check(r && r.seul, 'soirée, étape ' + (step + 1) + ' : les résultats s\'ouvrent seuls', r); if (step === 2) { await p.waitForTimeout(300); await shot(p, 'hiver-ticket'); const f = await p.evaluate(() => { const c = NASDES.Game.root.career, G = NASDES.Game; G.onAgain(); return { r: Epreuves.get(c).hv.r, plus: c.money - sous, prix: Hiver.prize(c, Epreuves.get(c).hv.r[1] === 99 ? 0 : Epreuves.get(c).hv.r[1]), same: fige() === avant, mode: G.mode, hub: G.hubOpen, fin: c.fin }; }); check(r && r.over && r.car && r.trk === h.H3[1] && f.r[1] >= 1 && f.r[0] == null && f.plus > 0 && f.plus >= f.prix, 'la soirée se court en entier et rapporte ' + f.plus + ' €, une fois', [r, f]); check(f.same && f.mode === 'career' && f.hub, 'retour au QG, championnat intact', f); } else { if (!r || r.step !== step) check(false, 'manche ' + (step + 1), r); await p.evaluate(() => { NASDES.Game.player._autoOn = false; NASDES.Game.onAgain(); }); }
  }
  await shot(p, 'hiver-apres');
  /* 3 · le recruteur */
  const t = await p.evaluate(() => { const G = NASDES.Game, c = G.root.career; Epreuves.get(c).hv.r = []; c.inv.ct = {}; G.root.meta.soir.rec = {}; const m0 = c.money; G.hubAct('hiv:go0'); const ok = Soiree.lap(G, Soiree.record(Track.id).t - 0.3), again = Soiree.lap(G, Soiree.record(Track.id).t - 0.3), ct = Epreuves.contacts(c, c.season), pat = Patron.on(c); G.soir = null; G.invBack(); return { ok, ct, pat, plus: c.money - m0, up: Pilote.nextCat(c.cat, c) }; });
  check(t.ok && (t.pat ? t.plus > 0 && !t.ct.length : t.ct.length === 1 && t.ct[0] === t.up), 'record battu : ' + (t.pat ? 'un chèque de ' + t.plus + ' €' : 'offre en ' + t.ct), t);
  /* 4 · sauvegarde et anglais */
  const s = await p.evaluate(() => { const c = NASDES.Game.root.career; Epreuves.get(c).hv = { s: 2, r: [1, 99, null] }; c.inv.mini = 3; const x = Epreuves.san(JSON.parse(JSON.stringify(c.inv))), y = Epreuves.san(JSON.parse(JSON.stringify(x))); const T0 = ['kmini', 'kendu'].map((k) => Epoques.get('kart', k)).flatMap((e) => [e.name, e.tag, e.desc]).concat(KARTS.map((k) => k.desc), SALLES.map((k) => TRACKS[k].name), [EPREUVE.mini.name, EPREUVE.mini.txt, EPREUVE.mini.rule, EPREUVE.mini.when]); return { r: x.hv.r, m: x.mini, same: JSON.stringify(x) === JSON.stringify(y), miss: T0.filter((k) => !I18N.en[k]) }; });
  check(JSON.stringify(s.r) === '[1,99,null]' && s.m === 3 && s.same, 'la sauvegarde garde l\'hiver et la mini-course', s); check(!s.miss.length, 'tout est traduit', s.miss);
  check(!errs.length, 'aucune erreur de page', errs.slice(0, 2)); await br.close(); console.log(bad ? '\n' + bad + ' ÉCHEC(S)' : '\nTout est bon'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
