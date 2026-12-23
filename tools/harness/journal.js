#!/usr/bin/env node
'use strict';
/* Banc du journal de carrière (docs/CARRIERE.md ; js/15zzzf-journal.js)
   A. Une saison simulée : une édition par manche, plus le bilan ; places, abandons et classement du journal = ceux de la carrière ; deux titres
      de suite jamais identiques.
   B. Faits au hasard, tous les genres de course : aucun champ vide ({x}, undefined, NaN), tout est traduit, FR et EN.
   C. Sauvegarde : rien ne change à l'aller-retour, une valeur cassée est réparée, la longueur est bornée.
   D. Dépassement au dernier tour, accident, moteur, disqualification : le bon genre de titre.
   E. Écrans : écran d'arrivée, écran principal, page Journal et ancienne édition, en trois tailles, FR et EN.
   Usage : node tools/harness/journal.js [--out=dossier]     Code de sortie 1 au moindre écart. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', '/tmp/journal-out'); let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) bad++; };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(), { page, errs } = await L.open(br, 'fixedres=1&seed=4', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, lang: 1 } }) } });

  const A = await page.evaluate(() => {
    const G = NASDES.Game, c = Career.start(1, 977, { cat: 'late', skill: 60, seasonLen: 1, raceLen: 1 }), N = Career.races(c), pb = []; let res = 0;
    G.root.career = c; G.linkCareer(); G.setMode('career');
    for (let i = 0; i < N; i++) {
      G.startRace(100 + i); G.race.state = 'menu'; Weekend.simUpTo(G, Weekend.mainIdx(Weekend.prog(c))); G.startRace(100 + i); G.race.state = 'menu'; G.wkSimRace();
      const e = c.jr.filter((x) => x.k === 'r').pop(), cs = G.report.career;
      if (!e || e.r !== i + 1 || e.p !== (cs.rank || 0) || !!e.out !== !!G.report.out) pb.push('manche ' + (i + 1) + ' ' + JSON.stringify([e && [e.r, e.p, e.out], cs.rank, G.report.out]));
      if (e && e.ca !== cs.after) pb.push('championnat ' + e.ca + '/' + cs.after);
      if (i === 0) { G.showResults && G.showResults(); G.drawResults(); res = document.querySelectorAll('#resGains .jline').length; }
    }
    window.JC = c; const J = c.jr, t = J.map((e) => Journal.title(c, e)); t.forEach((x, i) => { if (i && x === t[i - 1]) pb.push('titre répété : ' + x); });
    return { n: J.length, N, s: J.filter((e) => e.k === 's').length, pb, res, t, last: Journal.text(c, J[J.length - 1]), first: Journal.text(c, J[0]) };
  });
  ok(A.n === A.N + 1 && A.s === 1 && !A.pb.length, 'A. ' + A.N + ' manches et le bilan ' + A.pb.slice(0, 4).join(' ; ')); ok(A.res === 1, 'A. le titre sur l\'écran d\'arrivée'); console.log(A.t.join(' | ') + '\n' + A.first.join('\n') + '\n--\n' + A.last.join('\n'));

  const B = await page.evaluate(() => {
    const G = NASDES.Game, c = G.career, rng = mulberry32(7), I = (n) => Math.floor(rng() * n), pb = new Set(), kinds = new Set(), miss = new Set(), W = ['Dax Moreau', 'Ila Ferrand', ''], o = I18N.lang; let long = 0;
    for (const lang of ['fr', 'en']) { I18N.lang = lang; I18N.missing.clear();
      for (let i = 0; i < 4000; i++) {
        const n = 8 + I(30), out = rng() < 0.25 ? 1 + I(4) : 0, p = out ? 0 : rng() < 0.5 ? 1 + I(3) : 1 + I(n), b = () => W[I(3)];
        const e = i % 10 === 9 ? { k: 's', s: 1 + I(9), c: c.cat, d: 0, r: 1 + I(20), pt: I(900), res: I(3), ch: W[I(2)], n: 12, w: I(4), pd: I(6), o: I(3), bv: 'Circuit test', bp: I(20), bg: I(20), cg: I(40), cl: b(), fl: 1 }
          : { k: 'r', s: 1, r: 1 + I(12), c: c.cat, v: 'Circuit test', t: '', ev: ['', ...Object.keys(RDV)][I(8)], n, g: 1 + I(n), p, out, lap: 1 + I(40), w: p === 1 ? '' : W[I(2)], w2: p === 2 ? '' : W[I(2)], gap: p && p <= 2 ? I(rng() < 0.5 ? 60 : 900) : -1, near: p && p <= 2 ? W[I(2)] : '', ld: I(9), bp: I(12), lb: rng() < 0.3 ? b() : '', ll: rng() < 0.2 ? b() : '', hn: b(), ps: I(14), wet: I(2), sc: I(4), fl: I(2), rv: b(), rp: I(20), mt: b(), mp: I(20), pt: I(60), cb: 1 + I(20), ca: 1 + I(20), cg: I(90), cl: W[I(2)],
            mi: p === 1 ? ['', 'w1', 'w10', 'r50'][I(4)] : p && p <= 3 ? ['', 'p1', 'r100'][I(3)] : '', sw: p === 1 ? 1 + I(4) : 0, sp: p && p <= 3 ? 1 + I(5) : 0, nx: rng() < 0.2 ? '' : 'Circuit test', ne: ['', ...Object.keys(RDV)][I(8)] };
        e.q = i; e.x = I(5); e.gapless = 0; kinds.add(e.k + ':' + Journal.kind(e)); const x = [Journal.title(c, e), ...Journal.text(c, e)].join('\n'); long = Math.max(long, x.length);
        if (/de le |à le |undefined|NaN|null|\{\w+\}|\?|: ,| {2}|\(\)/.test(x)) pb.add(lang + ' ' + Journal.kind(e) + ' : ' + x.slice(0, 260));
      }
      if (lang === 'en') for (const m of I18N.missing) if (m !== 'Circuit test') miss.add(m);
    }
    I18N.lang = o; return { pb: [...pb].slice(0, 5), kinds: [...kinds], miss: [...miss], long };
  });
  ok(!B.pb.length, 'B. 8 000 articles sans trou (au plus ' + B.long + ' caractères) ' + B.pb.join('\n')); ok(!B.miss.length, 'B. tout est traduit ' + B.miss.slice(0, 5)); ok(B.kinds.length === 5 + 18, 'B. les ' + B.kinds.length + ' genres : ' + B.kinds.join(' '));

  const C = await page.evaluate(() => {
    const G = NASDES.Game, c = G.career, one = Save.sanitize({ career: JSON.parse(JSON.stringify(c)) }).career.jr, r = { same: JSON.stringify(one) === JSON.stringify(c.jr) };
    r.diff = c.jr.map((e, i) => Object.keys(e).filter((k) => one[i] && e[k] !== one[i][k]).map((k) => k + ':' + e[k] + '/' + one[i][k])).flat().slice(0, 5);
    const junk = Journal.san([null, 3, { k: 'z' }, { k: 'r', p: 'x', w: '<b>a</b>', ev: 'zz', t: 'zz', q: NaN, mi: 5 }, { k: 's', r: -4, bv: {} }]); r.junk = junk.length === 2 && junk[0].w === 'ba/b' && junk[0].t === '' && junk[1].r === 1; junk.forEach((e) => { Journal.title(c, e); Journal.text(c, e); });
    r.empty = Journal.san(undefined).length === 0; const d = { jr: [], driver: c.driver, season: 1, cat: c.cat };
    for (let i = 0; i < 200; i++) { const e = Object.assign({}, c.jr[0]); d.jr.push(e); } r.max = Journal.san(d.jr).length <= Journal.MAXR + Journal.MAXS; r.size = JSON.stringify(c.jr).length / c.jr.length; return r;
  });
  ok(C.same && C.junk && C.empty && C.max, 'C. sauvegarde ' + JSON.stringify(C));

  const D = await page.evaluate(() => {
    const G = NASDES.Game, c = Career.start(1, 31, { cat: 'gt', skill: 50, seasonLen: 1, raceLen: 1 }), r = {}; G.root.career = c; G.linkCareer(); G.setMode('career'); c.rr = [];
    const go = (f) => { G.startRace(9); const p = G.player, R = G.race, o = G.cars.filter((x) => x !== p && !x.absent); R.state = 'finished'; R.endT = 5; let n = 0; const fin = (x, t) => { x.finished = true; x.finishPos = ++n; x.finishTime = t; x.dist = 1e6 - n; }; Moments.reset(); const cs = f(p, o, R, fin); G.updateRanking(); const e = Journal.race(G, Object.assign({ pts: 10, before: 5, rank: p.finishPos }, cs)); return [Journal.kind(e), Journal.title(c, e), Journal.text(c, e)[0]]; };
    c.totals.wins = 4; c.totals.podiums = 6; const push = (m) => Moments.list.push(m);
    r.late = go((p, o, R, fin) => { fin(p, 100); o.forEach((x, i) => fin(x, 100.3 + i)); push({ k: 'lead', a: p.idx, b: o[0].idx, lap: R.laps, t: 90 }); });
    r.photo = go((p, o, R, fin) => { fin(o[0], 100); fin(p, 100.12); o.slice(1).forEach((x, i) => fin(x, 102 + i)); });
    r.crash = go((p, o, R, fin) => { o.forEach((x, i) => fin(x, 100 + i)); p.out = true; p.lapNo = 3; push({ k: 'crash', a: p.idx, cars: [p.idx, o[2].idx], me: true, lap: 3, t: 20 }); });
    r.mech = go((p, o, R, fin) => { o.forEach((x, i) => fin(x, 100 + i)); p.out = p.blown = true; }); r.dsq = go((p, o, R, fin) => { o.forEach((x, i) => fin(x, 100 + i)); p.dsq = true; }); return r;
  });
  ok(D.late[0] === 'winlate' && D.photo[0] === 'photo' && D.crash[0] === 'crash' && D.mech[0] === 'mech' && D.dsq[0] === 'dsq', 'D. ' + JSON.stringify(D, null, 1));

  for (const [w, h, lang] of [[1280, 720, 'fr'], [844, 390, 'en'], [390, 844, 'fr']]) {
    await page.setViewportSize({ width: w, height: h });
    const E = await page.evaluate(({ lang }) => {
      const G = NASDES.Game; G.jSel = null; G.race.state = 'menu'; for (const s of ['result', 'results']) { const x = document.getElementById(s); if (x) x.classList.remove('on'); }
      G.root.career = window.JC; window.JC.summary = null; window.JC.rc = null; G.linkCareer(); G.setMode('career'); G.enterHub(); if (G.storyOpen) { G.storyOpen = false; document.getElementById('story').classList.remove('on'); } Save.opt.lang = lang === 'en' ? 2 : 1; G.applyOptions(); G.resize(); G.hubGo('home'); const home = document.querySelector('.hbtn[data-ht="msgs"]').textContent; G.hubGo('msgs');
      const g = document.querySelector('.gaz'), q = document.querySelectorAll('.gze'); const f = g && g.querySelector('h2').textContent; if (q[1]) q[1].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      const g2 = document.querySelector('.gaz'), b = g2 && g2.getBoundingClientRect(); return { home, f, f2: g2 && g2.querySelector('h2').textContent, n: q.length, ink: g2 && getComputedStyle(g2.querySelector('h2')).color, over: g2 ? g2.scrollWidth - g2.clientWidth : 99, right: b && b.right };
    }, { lang });
    ok(E.f && E.home.includes(E.f) && E.n >= 2 && E.f2 && E.f2 !== E.f && E.ink === 'rgb(29, 26, 21)' && E.over <= 1 && E.right > 0 && E.right <= w + 1, 'E. ' + w + '×' + h + ' ' + lang + ' ' + JSON.stringify(E));
    await page.waitForTimeout(300); await L.shot(page, path.join(out, 'journal-' + w + '.png'));
  }
  ok(!errs.length, 'aucune erreur de page ' + errs.slice(0, 3).join(' ; '));
  console.log(bad ? bad + ' écart(s)' : 'Tout est bon'); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
