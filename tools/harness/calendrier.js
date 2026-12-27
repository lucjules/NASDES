#!/usr/bin/env node
'use strict';
/* Banc du calendrier et de la gestion en carrière (docs/CARRIERE.md ; js/13e-catcareer.js, js/13f-career4.js)
   A. Calendriers de 19 catégories, 20 carrières et 3 saisons chacune : mêmes manches à chaque lecture ; jamais deux fois de suite le même
      circuit ; un circuit revu a un week-end à part (ou un format sprint) dans 95 % des cas ; ni la finale ni la première course n'en sont un ;
      pas de pluie sur ovale, chaque série n'a que les siens ; pas deux fois de suite le même.
   B. Une saison commencée avec l'ancien calendrier le garde jusqu'au bout ; la suivante a le nouveau.
   C. Grille inversée : les 8 premiers des séances partent bien dans l'ordre inverse, une seule fois.
   D. Gestion confiée à l'écurie : études, pièces et sponsor choisis sans toucher à l'argent ; « Je décide de tout » ne touche à rien.
   E. Écran : le nom du week-end à part sur l'écran principal, le calendrier et la page Week-end (FR et EN).
   Usage : node tools/harness/calendrier.js [--out=dossier]     Code de sortie 1 au moindre écart. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', '/tmp/calendrier-out'); let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) bad++; };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(), { page, errs } = await L.open(br, 'fixedres=1&seed=4', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) } });

  const A = await page.evaluate(() => {
    const r = { n: 0, rdv: 0, pb: [], bare: 0, again: 0 };
    for (const k of CATEGORIES) if (!k.fun && k.disc) for (let sd = 1; sd <= 20; sd++) for (let s = 1; s <= 3; s++) {
      const c = Career.start(1, sd * 977, { cat: k.id, skill: 50, seasonLen: 1, raceLen: 1 }); c.season = s;
      const V = CatCareer.venues(c), at = k.id + ' carrière ' + sd + ' saison ' + s, D = catDisc(c).id;
      if (JSON.stringify(V) !== JSON.stringify(CatCareer.venues(c))) r.pb.push(at + ' : calendrier changeant');
      if (V.length !== Career.races(c)) r.pb.push(at + ' : ' + V.length + ' manches');
      V.forEach((v, i) => {
        const q = v.rdv && RDV[v.rdv], fin = i === V.length - 1; r.n++; if (q) r.rdv++;
        if (i && V[i - 1].track === v.track) r.pb.push(at + ' : ' + v.track + ' deux fois de suite');
        if (q && (fin || (i === 0 && s === 1))) r.pb.push(at + ' : week-end à part à la manche ' + (i + 1));
        if (q && ((q.cats && !q.cats.includes(k.id)) || (q.not && q.not.includes(k.id)))) r.pb.push(at + ' : ' + v.rdv + ' interdit');
        if (q && i && V[i - 1].rdv === v.rdv) r.pb.push(at + ' : ' + v.rdv + ' deux fois de suite');
        if (v.weather && v.weather.rainP > 0 && dryOnly(D, v.track)) r.pb.push(at + ' : pluie sur ' + v.track);
        if (!fin && V.slice(0, i).some((x) => x.track === v.track)) { r.again++; if (!q && !Weekend.isSprint(k.id, i, V.length)) r.bare++; }
        if (!(CatCareer.lapsOf(c, v) >= (k.id === 'drift' ? 2 : 3 /* drift : deux tours par duel, jusqu'à quatre duels */)) || !Number.isInteger(CatCareer.lapsOf(c, v))) r.pb.push(at + ' : tours ' + v.laps);
      });
    }
    return r;
  });
  ok(!A.pb.length, 'A. ' + A.n + ' manches, ' + Math.round(100 * A.rdv / A.n) + ' % de week-ends à part ' + A.pb.slice(0, 4).join(' ; '));
  ok(A.bare <= A.again * 0.05, 'A. circuits revus dans la saison : ' + A.again + ', dont ' + A.bare + ' sans rien de changé');

  const B = await page.evaluate(() => {
    const c = Career.start(1, 4242, { cat: 'mod', skill: 50, seasonLen: 1, raceLen: 1 }); delete c.calV; c.round = 3;
    const old = JSON.stringify(CatCareer.venues(c)), d = Save.sanitize({ career: JSON.parse(JSON.stringify(c)) }).career, same = JSON.stringify(CatCareer.venues(d)) === old;
    d.season++; d.round = 0; return { same, none: !/rdv/.test(old), next: CatCareer.venues(d).some((v) => v.rdv), v: d.calV };
  });
  ok(B.same && B.none && B.next && B.v === 2, 'B. saison commencée : ancien calendrier gardé, le nouveau à la saison suivante ' + JSON.stringify(B));

  const B2 = await page.evaluate(() => {
    const pb = []; let seen = 0; for (const k of CATEGORIES) if (!k.fun && k.disc) for (let sd = 1; sd <= 10; sd++) {
      const c = Career.start(1, sd * 977, { cat: k.id, skill: 50, seasonLen: 1, raceLen: 1 }), neuf = (x) => CatCareer.venues(x).some((v) => NEW_ROUNDS.has(k.disc + ':' + v.track)); if (neuf(c)) seen++;
      delete c.calC; delete c.calG; c.round = 2; const old = JSON.stringify(CatCareer.venues(c)), d = Save.sanitize({ career: JSON.parse(JSON.stringify(c)) }).career;
      if (neuf(c) || JSON.stringify(CatCareer.venues(d)) !== old || d.calC !== 2) pb.push(k.id + ' ' + sd);
    } return { pb, seen }; });
  ok(!B2.pb.length && B2.seen > 20, 'B. circuits ajoutés : dans ' + B2.seen + ' carrières neuves, jamais dans une saison commencée ' + B2.pb.slice(0, 4).join(', '));

  const C = await page.evaluate(() => {
    const G = NASDES.Game; for (let sd = 1; sd < 60; sd++) {
      const c = Career.start(1, sd * 31, { cat: 'late', skill: 50, seasonLen: 1, raceLen: 1 }), r = CatCareer.venues(c).findIndex((v) => v.inv); if (r < 0) continue;
      c.round = r; G.root.career = c; G.linkCareer(); G.setMode('career'); G.startRace(7); G.race.state = 'menu';
      const P = Weekend.prog(c), m = Weekend.mainIdx(P); Weekend.simUpTo(G, m); const w = c.wk.grid.slice();
      G.startRace(7); G.race.state = 'menu'; Weekend.go(G); G.updateRanking();
      const g = G.cars.filter((x) => !x.absent).sort((a, b) => a.rank - b.rank).map((x) => x.id);
      return { n: Career.venue(c).inv, w: w.slice(0, 10), g: g.slice(0, 10) };
    } return null;
  });
  const rows = (L) => JSON.stringify(L.map((x, i) => (i & 1 ? null : L.slice(i, i + 2).sort((p, q) => p - q))).filter(Boolean));          // départ lancé en double file : deux voitures côte à côte sont à la même distance, leur ordre ne veut rien dire
  ok(C && rows(C.g) === rows(C.w.slice(0, C.n).reverse().concat(C.w.slice(C.n))), 'C. grille inversée ' + JSON.stringify(C));

  const D = await page.evaluate(() => ['gp', 'stock', 'kart'].map((cat) => {
    const c = Career.start(1, 99, { cat, skill: 50, seasonLen: 1, raceLen: 1 }); Career2.sponsorOffers(c); c.money = 5000; Pilote.dcOf(c).dev.pts = 60; c.fit = 70; c.deleg = 0;
    const s0 = JSON.stringify(c); Career4.manage(c, true); const hands = JSON.stringify(c) === s0; c.deleg = 1; Career4.manage(c, true); const proj = c.rd.proj.length; Temps.toRace(c);
    return { cat, hands, money: c.money, proj, slots: Dev.slots(c), up: Object.values(c.up).reduce((a, x) => a + x, 0), spon: !c.sponsorOffers.length && c.contract.per > 0, fit: c.fit };
  }));
  ok(D.every((d) => d.hands && d.money === 5000 && d.proj > 1 && d.proj <= d.slots && d.up > 0 && d.spon && d.fit > 70), 'D. gestion confiée à l\'écurie ' + JSON.stringify(D));

  for (const lang of [1, 2]) for (const vp of [[1280, 720], [844, 390], [390, 844]]) {
    await page.setViewportSize({ width: vp[0], height: vp[1] });
    const E = await page.evaluate((lang) => {
      const G = NASDES.Game, c = Career.start(1, 4242, { cat: 'late', skill: 50, seasonLen: 1, raceLen: 1 }); c.round = CatCareer.venues(c).findIndex((v) => v.rdv); c.rc = null;
      G.root.career = c; G.linkCareer(); G.setMode('career'); Save.opt.lang = lang; G.enterHub(); G.applyOptions(); G.resize();
      if (G.storyOpen) { G.storyOpen = false; document.getElementById('story').classList.remove('on'); }
      const v = Career.venue(c), nm = T(RDV[v.rdv].name), r = { nm }; I18N.missing.clear();
      for (const t of ['cal', 'next', 'home']) { G.hubGo(t === 'cal' ? 'season' : t, t === 'cal' ? 'cal' : ''); const e = [...document.querySelectorAll('#hub .rdv')].filter((x) => x.offsetParent && x.textContent === nm)[0], b = e && e.getBoundingClientRect(); r[t] = !!b && b.width > 0 && (t !== 'home' || (b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight)); }
      r.miss = lang === 2 ? [...I18N.missing].filter((k) => !CFG.career.venues.some((x) => x.name === k)) : []; return r;
    }, lang);
    ok(E.home && E.cal && E.next && !E.miss.length, 'E. ' + (lang === 2 ? 'anglais' : 'français') + ' ' + vp.join('×') + ' ' + JSON.stringify(E));
    if (lang === 1) { await page.waitForTimeout(400); await L.shot(page, path.join(out, 'accueil-' + vp[0] + '.png')); await page.evaluate(() => NASDES.Game.hubGo('season', 'cal')); await L.shot(page, path.join(out, 'calendrier-' + vp[0] + '.png')); await page.evaluate(() => { NASDES.Game.hubGo('car'); }); await L.shot(page, path.join(out, 'voiture-' + vp[0] + '.png')); }
  }
  ok(!errs.length, 'aucune erreur de page ' + errs.slice(0, 2).join(' | '));
  console.log(bad ? bad + ' échec(s)' : 'Tout est bon'); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('ÉCHEC ' + (e && e.stack || e)); process.exit(1); });
