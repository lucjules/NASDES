#!/usr/bin/env node
'use strict';
/* Banc des épreuves sur invitation (js/13p-epreuves.js, js/15zzzn-epreuves.js ; règles : docs/EPREUVES.md).
   Vérifie :
   1. le calendrier : un dimanche libre, jamais avant la première course ni juste avant la finale, pas plus que le réglage choisi, trois dimanches de suite pour un
      mini-championnat « weeks » ; une lettre ignorée ne coûte rien ; la sauvegarde garde tout ;
   2. les gains : coupe, casque ou livrée, contacts, classement d'un mini-championnat, manche et repêchage ;
   3. chaque épreuve en vraie course : elle part, elle finit, on revient au QG, le championnat et la voiture sont intacts, les réglages de Course rapide aussi ;
   4. la même saison courue deux fois, avec et sans l'épreuve : mêmes courses, même championnat, même voiture ; seuls l'argent, les supporters et le palmarès changent ;
   5. la lettre, la page « Invitations » et le jour de l'épreuve s'affichent, en français et en anglais ; aucune erreur de page.
   Usage : node tools/harness/epreuves.js [--ids=glaces,terre | --ids=temoin (partie 4 seule) | --ids=temoin:as+derby]   Code de sortie 1 au moindre problème. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const FIX = fs.readFileSync(path.join(__dirname, 'fixtures', 'saves-v4', 'carriere.json'), 'utf8'), arg = (process.argv.find((a) => a.startsWith('--ids=')) || '').slice(6);
let bad = 0; const fail = (m) => { bad++; console.log('  ✗ ' + m); }, ok = (m) => console.log('  ✓ ' + m), check = (c, m, x) => (c ? ok(m) : fail(m + (x === undefined ? '' : ' : ' + JSON.stringify(x))));

const FN = `window.poser = (id, o) => { const G = NASDES.Game, c = G.root.career; c.storyKey = null; c.mgr = null; c.t = null; c.season = 2; c.round = 2; Epreuves.get(c); c.inv.s = 2;
  c.inv.L = [Object.assign({ id, rs: [2], st: 'ask', cat: 0, min: 10, mini: 0, k: 0, p: 0, g: 0, pts: {}, res: [], seed: 5 }, o)]; Temps.get(c); G.career = c; return c.inv.L[0]; };
window.jour = (e) => { const c = NASDES.Game.root.career; for (let i = 0; i < 90 && Temps.get(c).d < Epreuves.day(c, e); i++) Temps.step(c); return Epreuves.today(c) === e; };
window.fige = () => { const c = NASDES.Game.root.career; return JSON.stringify([c.table, c.round, c.season, c.up, c.car, c.dmg, c.totals, c.hist, c.sat, c.rep, c.contract]); };`;
const page = async (br) => { const o = await L.open(br, 'fixedres=1&seed=1', { storage: { 'ovalia.save.v3': FIX } }); await o.page.evaluate(FN); return o; };

async function regles(br) {
  const { page: p, errs, ctx } = await page(br);
  const r = await p.evaluate(() => {
    const base = NASDES.Game.root.career, pb = [], seen = {}, n = {};
    for (const cat of ['kart', 'stock', 'gp', 'gt', 'mod', 'mower', 'indy', 'fe']) for (const q of [2, 4]) for (let s = 1; s <= 6; s++) {
      const c = JSON.parse(JSON.stringify(base)); Object.assign(c, { cat, season: s, round: 0, t: null, storyKey: null, mgr: null, div: Math.min(2, s >> 1), seed: 77 + s, inv: { q, s: 0, L: [], h: [], ct: {}, seen: {} } });
      const N = Career.races(c), id = cat + ' s' + s + ' q' + q, L = Epreuves.list(c); (n[cat + q] = n[cat + q] || []).push(L.length);
      if (L.length > q) pb.push(id + ' : trop de lettres'); if (s === 1) seen[cat + q] = L.map((e) => e.id);
      for (const e of L) {
        const d = Epreuves.day(c, e), R = e.rs[0]; if (R < 1 || R >= N - 1) pb.push(id + ' : manche ' + R + ' sur ' + N);
        if (d <= Temps.raceDay(c, R - 1) || d >= Temps.raceDay(c, R)) pb.push(id + ' : jour déjà pris'); if (new Date(Temps.dateOf(d)).getUTCDay() !== 0) pb.push(id + ' : pas un dimanche');
      }
      if (new Set(L.map((e) => e.rs[0])).size !== L.length || new Set(L.map((e) => e.id)).size !== L.length) pb.push(id + ' : deux fois la même');
      if (JSON.stringify(Epreuves.san(JSON.parse(JSON.stringify(c.inv)))) !== JSON.stringify(c.inv)) pb.push(id + ' : la sauvegarde change les invitations');
      if (q === 2 && s === 3) {          // une saison sans jamais répondre
        const m0 = c.money; let k = 0, ask = 0; for (let g = 0; g < N; g++) { for (let i = 0; i < 60 && Temps.left(c) > 0; i++) for (const ev of Temps.step(c)) { if (ev.k === 'inv') ask++; if (ev.k === 'evt') k++; } c.round++; }
        if (ask !== L.length || k || c.inv.h.length || L.some((e) => e.st !== 'no')) pb.push(id + ' : lettres ignorées ' + JSON.stringify([ask, k, L.map((e) => e.st)]));
      }
    }
    /* le calendrier : un pilote de kart reçoit d'abord les tondeuses et les glaces ; en six saisons, chaque épreuve finit par arriver ; « quatre par saison » en donne quatre, trois au pire */
    const vues = new Set(), dix = {}; let peu = 9; for (const cat of ['kart', 'stock', 'gt', 'indy']) for (const q of [2, 4]) { const vu = {}; for (let s = 1; s <= 6; s++) { const c = JSON.parse(JSON.stringify(base)); Object.assign(c, { cat, season: s, round: 0, t: null, storyKey: null, mgr: null, div: Math.min(2, s >> 1), seed: 77, inv: { q, s: 0, L: [], h: [], ct: {}, seen: Object.assign({}, vu) } }); const E = Epreuves.list(c); for (const e of E) { vu[e.id] = s; vues.add(e.id); } if (q === 4) peu = Math.min(peu, E.length); if (cat === 'kart' && s === 1 && q === 2) dix.kart = E.map((e) => e.id).sort().join(); } }
    const c = JSON.parse(JSON.stringify(base)); Object.assign(c, { round: 0, t: null, season: 2, storyKey: null, mgr: null }); Epreuves.get(c); Epreuves.setQ(c, 0); const zero = Epreuves.list(c).length;
    /* un mini-championnat sur trois dimanches, gagné, puis les gains */
    const e = window.poser('peupliers', { cat: 1 }), C = NASDES.Game.root.career; C.cat = 'stock'; const m0 = C.money; Epreuves.answer(C, e, 'mini'); const rs = e.rs.slice(), out = [];
    for (let i = 0; i < 3; i++) out.push(Epreuves.score(C, e, i === 1 ? 3 : 1, i === 1 ? [4, 9, 0] : [0, 4, 9]));
    const h = poser('terre', {}); h.st = 'yes'; const a = Epreuves.heat(h, 7), b = Epreuves.heat(h, 2), g = h.g, h2 = poser('terre', {}); h2.st = 'yes'; const a2 = Epreuves.heat(h2, 1);
    /* deux montées, puis le tableau des as : gagner trois fois, perdre au deuxième tour */
    const cl = poser('belvedere', {}), t1 = Epreuves.climb(cl, 60, 1, [66]), t2 = Epreuves.climb(cl, 60, 2, [66, 59]), as = poser('as', {}), w = [0, 1, 2].map((r) => Epreuves.bracket(as, r, true)), lo = Epreuves.bracket(as, 1, false);
    const kinds = { a: t1.length === 12 && t1.findIndex((x) => !x.id) > 3 && t1.every((x, i) => !i || x.t >= t1[i - 1].t), b: t2[0].id === 0 && t2[0].t === 59, c: w[2].map((x) => x.length).join() === '8,4,2,1' && w.every((x) => x.every((l) => l.includes(0) && new Set(l).size === l.length)), d: lo.length === 4 && !lo[2].includes(0) && lo[1].includes(0) };
    const names = EPREUVES.map((ev) => [ev.name, ev.txt, ev.rule, ev.when, ev.cup].concat(ev.mini ? ev.mini.name : [], ev.gift ? ev.gift.name : [], ev.tryTxt || [])).flat().filter((x) => !I18N.en[x]);
    const trk = EPREUVES.map((ev) => ev.tracks.concat(ev.cats.map(Epreuves.catId))).flat().filter((x) => !TRACKS[x] && !CAT[x]);
    return { cal: [vues.size, peu, dix.kart], kinds, pb: pb.slice(0, 8), n, zero, rs, last: out[2], pts: Epreuves.table(e)[0], pay: C.money > m0, ct: Epreuves.contacts(C, 2), heat: [a, b, g, a2, h2.g], names, trk, tot: EPREUVES.length };
  });
  console.log('1 et 2. Calendrier et gains'); console.log('    lettres par saison : ' + JSON.stringify(r.n));
  check(!r.pb.length, 'dimanches libres, jamais avant la finale, sauvegarde fidèle, lettres ignorées sans effet', r.pb);
  check(r.cal[0] === r.tot && r.cal[1] >= 3 && r.cal[2].split(',').every((k) => ['glaces', 'tondeuses', 'etages'].includes(k)), 'les ' + r.tot + ' épreuves arrivent toutes, le kart commence par ses propres épreuves (tondeuses, glaces, deux étages)', r.cal);
  check(r.zero === 0, 'réglage « Aucune » : aucune lettre'); check(r.rs.join() === '2,3,4', 'mini-championnat : trois dimanches de suite', r.rs);
  check(r.last.done && r.last.champ === 1 && r.last.cup === 1 && r.last.gift && r.pts.id === 0 && r.pts.p === 65 && r.pay, 'champion : coupe, livrée, argent', r.last); check(r.ct.length === 1, 'un patron t\'a remarqué', r.ct);
  check(r.heat[0] === 'rep' && r.heat[1] === 'final' && r.heat[2] > 8 && r.heat[3] === 'final' && r.heat[4] === 1, 'manche, repêchage, finale', r.heat);
  check(Object.values(r.kinds).every(Boolean), 'course de côte (meilleur des deux temps) et tableau des as', r.kinds);
  check(!r.names.length && !r.trk.length, 'textes traduits, circuits et catégories connus', [r.names, r.trk]);
  /* les circuits des mini-championnats : la course part bien là où l'épreuve l'annonce */
  const tr = await p.evaluate(() => { const G = NASDES.Game, bad = []; for (const ev of EPREUVES) if (ev.mini) for (const k of [1, 2]) { const e = poser(ev.id, { min: 3 }); Epreuves.answer(G.root.career, e, 'mini'); e.k = k; if (e.rs[k]) { G.root.career.round = e.rs[k]; G.root.career.t = null; } jour(e); if (Epreuves.today(G.root.career) !== e) bad.push(ev.id + ' ' + k + ' : pas de course ce jour-là'); G.qm = null; G.invGo(e, false); if (Track.def.id !== ev.tracks[k]) bad.push(ev.id + ' ' + k + ' : ' + Track.def.id); G.invBack(); } return bad; });
  check(!tr.length, 'mini-championnats : les trois circuits annoncés', tr);
  /* écrans */
  for (const en of [0, 1]) {
    const t = await p.evaluate((en) => {
      NASDES.Game.root.opt.lang = en ? 2 : 1; NASDES.Game.applyOpts && NASDES.Game.applyOpts(); setLang(en ? 'en' : 'fr'); const G = NASDES.Game, out = {}; const e = poser('glaces', {}); G.enterHub(); out.let = $('hubBody').innerText; G.hubTab = 'season'; out.page = G.invHtml().replace(/<[^>]+>/g, ' ');
      G.hubTab = 'home'; G.hubAct('inv:glaces:one'); out.st = e.st; jour(e); G.renderHub(); out.jour = $('hubBody').innerText + $('hubGo').innerText + $('hubCard').innerText; return out;
    }, en);
    check((en ? /The Ice Trophy[\s\S]*Just this race[\s\S]*No thanks/ : /Le Trophée des Glaces[\s\S]*Juste cette course[\s\S]*Non merci/).test(t.let) && t.st === 'yes' && (en ? /RACE THE EVENT/ : /COURIR L'ÉPREUVE/).test(t.jour) && (en ? /HOW MANY/ : /COMBIEN/).test(t.page), 'lettre, page et jour de l\'épreuve (' + (en ? 'anglais' : 'français') + ')', en ? t : t.jour.slice(0, 200));
  }
  /* chaque bouton de la lettre, appuyé pour de vrai : « mini » était lu comme une durée (« min »), et la course n'avait plus de nombre de tours */
  const btn = await p.evaluate(() => {
    const G = NASDES.Game, bad = [], laps = {}; let n = 0;
    for (const ev of EPREUVES) {
      const keys = (() => { const e = poser(ev.id, {}), d = document.createElement('div'); d.innerHTML = G.invLetter(G.root.career, e); return [...d.querySelectorAll('[data-hx^="inv:"]')].map((x) => x.dataset.hx); })();
      for (const end of keys.filter((k) => /:(one|mini|no)$/.test(k))) {
        const e = poser(ev.id, {}), how = end.split(':').pop();
        for (const k of keys.filter((x) => !/:(one|mini|no)$/.test(x)).concat(end)) { G.hubAct(k); n++; if (!Epreuves.DUR.includes(e.min) || !ev.cats[e.cat]) bad.push([k, e.min, e.cat]); }
        if (e.st !== (how === 'no' ? 'no' : 'yes') || !!e.mini !== (how === 'mini')) bad.push([end, e.st, e.mini]);
      }
      if (ev.dur !== false) ev.cats.forEach((x, i) => { const c = Epreuves.catId(x); for (const m of Epreuves.DUR) for (const t of ev.tracks) { const v = lapsForMin(m, t, c), s = raceSecs(v, t, c) / 60; if (!(v >= 3) || !(s > 0) || (v > 3 && Math.abs(s - m) > 2)) bad.push([ev.id, c, t, m, v, s]); (laps[ev.id + ' ' + c + ' ' + t] = laps[ev.id + ' ' + c + ' ' + t] || []).push(m + ' min = ' + v + ' tours'); } });
    }
    return { n, bad, laps };
  });
  check(btn.n > 12 && !btn.bad.length, 'chaque bouton de la lettre fait ce qu\'il dit (' + btn.n + ' appuis), et chaque durée donne un vrai nombre de tours', btn.bad.slice(0, 6));
  if (process.argv.includes('--tours')) console.log(JSON.stringify(btn.laps, null, 1));
  if (errs.length) fail('erreurs de page : ' + errs.slice(0, 2).join(' ; ')); await ctx.close();
}

/* une épreuve en vraie course, de trois minutes (dix pour les 24 Heures : les quatre relais doivent tenir) */
async function course(br, id, cat, log) {
  const { page: p, errs, ctx } = await page(br), say = (c, m, x) => log.push([c, id + (cat ? ' (' + cat + ')' : '') + ' · ' + m, x]);
  const r0 = await p.evaluate(([id, cat]) => {
    const G = NASDES.Game, e = poser(id, { cat, min: id === 'peupliers' ? 10 : 3 }), c = G.root.career; c.rules.rules = 'custom'; c.rules.pitmode = 0; window.quick0 = JSON.stringify(Save.quick.last); Epreuves.answer(c, e, 'one'); const j = jour(e); G.enterHub(); window.avant = fige(); window.E1 = e;
    G.hubMain(); return { j, mode: G.mode, qm: !!G.qm };
  }, [id, cat]);
  await p.waitForFunction(() => !Loader.busy && NASDES.Game.race.state !== 'menu', null, { timeout: 90000 });
  const g = await p.evaluate(() => { const G = NASDES.Game, ev = EPREUVE[G.qm.ev]; return { trk: Track.def.id === ev.tracks[0], cat: G.curDisc.id, n: G.cars.filter((c) => !c.absent).length, laps: G.race.laps, cls: [...new Set(G.cars.filter((c) => !c.absent).map((c) => c.cls || 0))].length, st: Endu.on && Endu.on.st.length, toit: Salles.ferme(), deco: (ev.deco || []).length === Ambiances.list.length,
    rows: ev.rows === 3 ? (() => { const n = {}; for (const c of G.cars) if (!c.absent) n[Math.round(c.dist)] = (n[Math.round(c.dist)] || 0) + 1; return Object.values(n).every((k) => k === 3); })() : null }; });
  let q = null, i = 0, night = 0; for (; i < 60; i++) {
    q = await L.sim(p, 30, { dt: 1 / 30, drawEvery: 0 }); if (q.err) break;
    if (await p.evaluate(() => { const E = Endu.on; if (E && E.drv === 'mate') E.spd = 99; return $('results').classList.contains('on'); })) break;
    if (g.st) night = Math.max(night, await p.evaluate(() => { const G = NASDES.Game, E = Endu.on, h = E ? E.cfg.start + E.cfg.hours : 0; return (h > 22 ? G.look && G.look.night : Amb.progress(G) > 0.9) ? 1 : 0; }));          // six heures de tondeuses finissent au crépuscule, vingt-quatre passent par la nuit
  }
  if (q.err) { say(false, 'la course plante', q.err); await ctx.close(); return; }
  /* deux montées : la seconde se court aussi, et le meilleur temps donne la place */
  if (await p.evaluate(() => { const G = NASDES.Game, R = G.report && G.report.inv; if (!R || R.nx !== 'run') return false; window.T1 = E1.t[0]; G.invAgain(); return true; })) {
    await p.waitForFunction(() => !Loader.busy && NASDES.Game.race.state !== 'menu', null, { timeout: 90000 });
    for (i = 0; i < 30; i++) { q = await L.sim(p, 20, { dt: 1 / 30, drawEvery: 0 }); if (q.err || await p.evaluate(() => $('results').classList.contains('on'))) break; }
    const m = await p.evaluate(() => { const R = NASDES.Game.report.inv; return { t: R.runs, n: R.tab.length, me: R.tab.find((x) => !x.id).t }; }); say(m.t.length === 2 && m.t[0] === await p.evaluate(() => T1) && m.n === 12 && m.me === Math.min(...m.t), 'deux montées courues, la meilleure compte', m);
  }
  const e1 = await p.evaluate(() => { const G = NASDES.Game, R = G.report && G.report.inv; return { rank: G.report && G.report.rank, inv: R && { nx: R.nx, r: R.r && { done: R.r.done, money: R.r.money } }, st: E1.st, txt: $('results').innerText.slice(0, 60), pit: Endu.on && [Endu.on.n, Endu.on.mate], sky: Amb.progress(G) }; });
  const e2 = await p.evaluate(() => { const G = NASDES.Game; if (G.report && G.report.inv && G.report.inv.nx) { G.report.inv.nx = ''; G.invBack(); } else G.invBack(); return { mode: G.mode, hub: G.hubOpen, amb: Ambiances.list.length, same: fige() === avant, q: JSON.stringify(Save.quick.last) === quick0, qm: !!G.qm }; });
  say(r0.j && r0.mode === 'quick' && g.trk, 'elle part : ' + g.n + ' voitures, ' + g.laps + ' tours' + (g.st ? ', ' + g.st + ' relais, ' + g.cls + ' classes, ' + JSON.stringify(e1.pit) : ''), [r0, g]);
  say(g.deco, 'son ambiance est montée' + (g.rows ? ', et la grille est en rangs de trois' : ''), g); if (g.rows === false) say(false, 'rangs de trois', g);
  say(e1.inv && (e1.inv.nx || (e1.inv.r && e1.inv.r.done && e1.st === 'done')), 'elle finit : P' + e1.rank + ' en ' + Math.round(q.t) + ' s', e1);
  if (g.st) say(e1.pit && e1.pit[0] === g.st - 1, 'tous les relais sont faits', e1.pit);
  if (g.st && !g.toit) say(night && e1.sky > 0.9, 'le jour et la nuit défilent pendant la course', [night, e1.sky]);
  say(e2.mode === 'career' && e2.hub && !e2.amb && e2.same && e2.q && !e2.qm, 'retour au QG, carrière et Course rapide intactes', e2);
  say(!errs.length, 'aucune erreur de page', errs.slice(0, 2)); await ctx.close();
}

/* la même saison, deux fois : une fois en disant non, une fois en courant l'épreuve. Tout ce qui suit (courses simulées jusqu'au bilan) doit être pareil,
   sauf ce que l'épreuve donne : l'argent, les supporters (et ce que les sponsors paient pour eux), le contact d'un patron, son palmarès, les compteurs du profil */
const HASARD = () => { let s = 1; window.graine = (n) => { s = n >>> 0 || 1; }; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const PERMIS = [/^career\.(money|fans|fansMax|played|inv\.|feed\.\d+\.l$|stats\.earned|fin(\.|$)|finPrev\.|summary\.fin|sponsorOffers\.\d+\.(reward|per$)|parTitles|xoffers\.)/, /^meta\.(cnt|cmd|champ|kit|ach)/];
async function temoin(br, id) {
  const run = async (yes) => {
    const { page: p, errs, ctx } = await L.open(br, 'fixedres=1&seed=1', { storage: { 'ovalia.save.v3': FIX }, init: HASARD }); await p.evaluate(FN); await L.estimeSolo(p);
    await p.evaluate(([id, yes]) => { const G = NASDES.Game, e = poser(id, { min: 3 }), c = G.root.career; graine(5); NASDES.Hist.auto = mulberry32(11); c.rules.rules = 'custom'; c.rules.pitmode = 0; Epreuves.answer(c, e, yes ? 'one' : 'no'); while (Temps.get(c).d < Epreuves.day(c, e)) Temps.step(c); G.enterHub(); if (yes) G.hubMain(); }, [id, yes]);
    if (yes) {
      for (let k = 0; k < 4; k++) {          // toutes les parties de l'épreuve : manche, repêchage, finale, deuxième montée
        await p.waitForFunction(() => !Loader.busy && NASDES.Game.race.state !== 'menu', null, { timeout: 90000 });
        for (let i = 0; i < 60; i++) { const q = await L.sim(p, 30, { dt: 1 / 30, drawEvery: 0 }); if (q.err || await p.evaluate(() => { const E = Endu.on; if (E && E.drv === 'mate') E.spd = 99; return $('results').classList.contains('on'); })) break; }
        if (!await p.evaluate(() => { const G = NASDES.Game, R = G.report && G.report.inv; if (!R || !R.nx) return false; G.invAgain(); return true; })) break;
      }
      await p.evaluate(() => NASDES.Game.invBack());
    }
    const o = await p.evaluate(() => {
      const G = NASDES.Game, c = G.career, s0 = c.season, out = [], snap = () => out.push(JSON.stringify({ career: G.root.career, meta: G.root.meta, opt: G.root.opt })); NASDES.Hist.auto = mulberry32(11); snap();
      const story = () => { for (let n = 0; n < 8 && $('story').classList.contains('on'); n++) $('stBtns').querySelector('[data-ch]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); };
      for (let g = 0; g < 30 && c.season === s0 && !c.summary; g++) { graine(100 + c.round); G.enterHub(); story(); Weekend.simUpTo(G, Weekend.mainIdx(Weekend.prog(c))); G.startRace(G.raceSeed()); G.race.state = 'menu'; G.wkSimRace(); $('results').classList.remove('on'); snap(); }
      return { out, end: c.summary && [c.summary.rank, c.summary.pts], inv: c.inv.h.length, fin: c.summary && c.summary.fin };
    });
    await ctx.close(); return Object.assign(o, { errs });
  };
  const [A, B] = await Promise.all([run(false), run(true)]), bad = new Set();
  const diff = (a, b, k) => { if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') for (const i of new Set(Object.keys(a).concat(Object.keys(b)))) diff(a[i], b[i], (k ? k + '.' : '') + i); else if (!PERMIS.some((r) => r.test(k))) bad.add(k + ' : ' + JSON.stringify(a) + ' → ' + JSON.stringify(b)); };
  A.out.forEach((a, i) => diff(JSON.parse(a), JSON.parse(B.out[i] || '{}'), ''));
  console.log('4. La même saison avec et sans l\'épreuve (' + id + ')'); check(A.inv === 0 && B.inv === 1 && A.end && A.out.length > 5, 'une saison sans, une saison avec, jusqu\'au bilan : ' + (A.out.length - 1) + ' courses, ' + A.end, [A.inv, B.inv, A.end]);
  check(!bad.size && JSON.stringify(A.end) === JSON.stringify(B.end), 'mêmes grilles, mêmes résultats, même championnat, même voiture, mêmes contrats', [...bad].slice(0, 8));
  check(B.fin && B.fin.inv > 0 && B.fin.oth === A.fin.oth, 'le prix a sa ligne dans les comptes de la saison', B.fin); check(!A.errs.length && !B.errs.length, 'aucune erreur de page', A.errs.concat(B.errs).slice(0, 2));
}

(async () => {
  const br = await L.browser(); let jobs = [];
  if (/^temoin/.test(arg)) { for (const id of (arg.split(':')[1] || 'glaces').split('+')) await temoin(br, id); await br.close(); process.exit(bad ? 1 : 0); }
  if (!arg) await regles(br);
  { const o = await page(br); jobs = await o.page.evaluate(() => EPREUVES.map((ev) => [ev.id, 0])); await o.ctx.close(); }
  if (arg) jobs = arg.split(',').map((x) => [x.split(':')[0], +x.split(':')[1] || 0]);
  console.log('3. Chaque épreuve en vraie course'); const log = [], N = Math.min(3, jobs.length);
  await Promise.all(Array.from({ length: N }, async () => { while (jobs.length) { const [id, cat] = jobs.shift(); try { await course(br, id, cat, log); } catch (e) { log.push([false, id + ' · ' + String(e).slice(0, 200)]); } } }));
  for (const [c, m, x] of log) check(c, m, x);
  if (!arg) await temoin(br, 'glaces');
  await br.close(); console.log(bad ? bad + ' problème(s)' : 'Tout est bon'); process.exit(bad ? 1 : 0);
})();
