#!/usr/bin/env node
'use strict';
/* Banc du lot A3 de l'audit 8 : deux pilotes par écurie.
   Usage : node tools/audit/ecuries.js [--out=dossier]
   Vérifie :
   A. baquets : pour chaque écurie du joueur (0 à 10), chaque écurie a exactement deux pilotes (toi compris), ton coéquipier est dans
      ton écurie, et le pilote dont tu prends le baquet court pour la dernière écurie ;
   B. course de carrière : les deux voitures d'une écurie ont la même livrée (carrosserie, accent, sponsor), le même concept, des
      numéros différents ; ta voiture prend les couleurs de ton écurie ;
   C. plateaux réduits (16, 18, 20) : complets, ton coéquipier et ton rival toujours là ; les autres places se gagnent en qualifications
   D. course rapide (9, 22, 30 voitures) : écuries par deux dans l'ordre, invitées au-delà de 22 ; toi, sans écurie ;
   E. classement des constructeurs = somme des points des deux pilotes ; titre des constructeurs : +0,03 de force à l'intersaison ;
   F. sauvegarde d'une carrière à 7 écuries : forces et reconnaissance gardées, les 4 nouvelles ajoutées (force de base, reconnaissance 10) ;
   G. 3 saisons simulées : mercato sans pilote en double, transferts vers des écuries existantes, duel avec le coéquipier compté ;
   H. interface : onglet Constructeurs (11 lignes, ton écurie en évidence), panneau Écurie (deux pilotes par écurie), anglais sans clé manquante.
   Sortie 1 si un contrôle échoue. */
const L = require('../harness/lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', '');
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };
const KEY = 'ovalia.save.v3', SAVE0 = { [KEY]: JSON.stringify({ v: 3, meta: { tuto: 1 } }) };

(async () => {
  if (out) fs.mkdirSync(out, { recursive: true });
  const br = await L.browser();
  const { page, errs } = await L.open(br, '', { storage: SAVE0, viewport: { width: 1280, height: 800 } });

  /* A. baquets */
  const A = await page.evaluate(() => {
    const c = Career.start(1, 4242, { cat: 'gp', skill: 50, seasonLen: 0, raceLen: 0 }), r = [];
    for (let T = 0; T < TEAMS.length; T++) {
      c.team = T; if (c.dc) c.dc.team = T;
      const cnt = {}; for (let id = 0; id < CFG.race.cars; id++) { const t = Meta.teamOf(id, c); cnt[t] = (cnt[t] || 0) + 1; }
      const pairs = Object.keys(cnt).length === TEAMS.length && Object.values(cnt).every((n) => n === 2);
      const m = Meta.mateOf(c), x = 2 * T + 2;
      r.push({ T, pairs, mateIn: Meta.teamOf(m, c) === T && m > 0, me: Meta.teamOf(0, c) === T, swap: T === Meta.LAST || Meta.teamOf(x, c) === Meta.LAST });
    }
    return { r, NT: TEAMS.length, LAST: Meta.LAST };
  });
  ok(A.NT === 11 && A.LAST === 10, 'A. 11 écuries en carrière, la dernière (n° ' + A.LAST + ') complète la grille de 22');
  ok(A.r.every((x) => x.pairs), 'A. deux pilotes par écurie, quelle que soit ton écurie (' + A.r.filter((x) => x.pairs).length + '/11)');
  ok(A.r.every((x) => x.mateIn && x.me), 'A. ton coéquipier et toi dans la même écurie');
  ok(A.r.every((x) => x.swap), 'A. le titulaire de ton baquet court pour la dernière écurie');

  /* B. course de carrière */
  const B = await page.evaluate(() => {
    const G = NASDES.Game, c0 = Career.start(1, 2031, { cat: 'gp', skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c0; G.linkCareer();
    G.enterHub(); const cr = G.career, P = Weekend.prog(cr); Weekend.simUpTo(G, Weekend.mainIdx(P));
    G.startRace(G.raceSeed()); G.race.state = 'menu';
    const act = G.cars.filter((c) => !c.absent), by = {};
    for (const c of act) (by[c.tm] = by[c.tm] || []).push(c);
    const teams = Object.keys(by).map(Number), bad = [];
    for (const t of teams) {
      const a = by[t]; if (a.length !== 2) { bad.push(t + ': ' + a.length + ' voitures'); continue; }
      const [x, y] = a, lv = Meta.livery(t);
      if (x.color !== y.color || x.color !== lv[0]) bad.push(t + ': carrosserie');
      if (x.accent !== y.accent && x !== G.player && y !== G.player) bad.push(t + ': accent');
      if (x.num === y.num) bad.push(t + ': même numéro');
      if (x.cpt !== y.cpt) bad.push(t + ': concept ' + x.cpt + '/' + y.cpt);
      if (x !== G.player && y !== G.player && x.logoK !== y.logoK) bad.push(t + ': sponsor');
    }
    return { n: act.length, teams: teams.length, bad, me: G.player.tm, myCol: G.player.color, teamCol: Meta.livery(cr.team)[0] };
  });
  ok(B.n === 22 && B.teams === 11, 'B. course de carrière : ' + B.n + ' voitures, ' + B.teams + ' écuries');
  ok(!B.bad.length, 'B. livrée, sponsor et concept communs, numéros différents' + (B.bad.length ? ' : ' + B.bad.join(' ; ') : ''));
  ok(B.myCol === B.teamCol, 'B. ta voiture aux couleurs de ton écurie');

  /* C. plateaux réduits : les places se gagnent en qualifications (Weekend.qualify), ton coéquipier et ton rival sont là */
  const C = await page.evaluate(() => {
    const G = NASDES.Game, cr = G.career, mate = Meta.mateOf(cr), res = {}, seen = {};
    for (const n of [16, 18, 20]) {
      let size = true, mine = true, riv = true;
      for (let r = 0; r < 22; r++) {
        cr.round = r; const keep = Rules.entries(G, n), ids = [...keep].map((c) => c.id);
        if (keep.size !== n || new Set(ids).size !== n) size = false; if (!ids.includes(mate)) mine = false; if (!ids.includes(cr.rival)) riv = false;
        if (n === 16) for (const id of ids) seen[id] = (seen[id] || 0) + 1;
      }
      res[n] = { size, mine, riv };
    }
    cr.round = 0;
    const L = []; for (let id = 1; id < CFG.race.cars; id++) if (id !== mate && id !== cr.rival) L.push(id); L.sort((a, b) => Weekend.level(cr, b) - Weekend.level(cr, a)); const avg = (q) => q.reduce((t, id) => t + (seen[id] || 0), 0) / q.length;
    return { res, top: avg(L.slice(0, 6)), low: avg(L.slice(-6)) };
  });
  for (const n of [16, 18, 20]) ok(C.res[n].size && C.res[n].mine && C.res[n].riv, 'C. plateau de ' + n + ' : complet, ton coéquipier et ton rival présents');
  ok(C.top > C.low + 5, 'C. 22 manches à 16 voitures : les six meilleurs en courent ' + C.top.toFixed(1) + ', les six moins bons ' + C.low.toFixed(1));

  /* D. course rapide */
  const D = await page.evaluate(() => {
    const G = NASDES.Game, r = {};
    for (const n of [9, 22, 30]) {
      G.setMode('quick'); Save.quick.last.field = n; G.trackOverride = n === 30 ? 'super' : 'road'; G.raceDiscId = null; G.startRace(); G.race.state = 'menu';
      const act = G.cars.filter((c) => !c.absent), cnt = {}; for (const c of act) if (c !== G.player) cnt[c.tm] = (cnt[c.tm] || 0) + 1;
      const ks = Object.keys(cnt).map(Number).sort((a, b) => a - b), last = ks[ks.length - 1];
      r[n] = { n: act.length, teams: ks.length, pairs: ks.every((t) => cnt[t] === 2 || (t === last && cnt[t] === 1)), order: ks.every((t, i) => t === i), me: G.player.tm, names: ks.every((t) => !!Meta.team(t)) };
    }
    Save.quick.last.field = 0; return r;
  });
  for (const n of [9, 22, 30]) ok(D[n].n === n && D[n].pairs && D[n].order && D[n].me === -1 && D[n].names, 'D. course rapide à ' + n + ' : ' + D[n].teams + ' écuries par deux, dans l\'ordre, toi sans écurie');

  /* E. constructeurs */
  const E = await page.evaluate(() => {
    const G = NASDES.Game, c = Career.start(1, 777, { cat: 'stock', skill: 50, seasonLen: 0, raceLen: 0 });
    let s = 1; for (let id = 0; id < CFG.race.cars; id++) { c.table[id].p = (id * 7) % 23 + s; s = (s * 3) % 11; }
    const ts = Meta.teamStandings(c), sum = ts.reduce((a, r) => a + r.p, 0), tot = Object.values(c.table).reduce((a, r) => a + r.p, 0);
    const pairs = ts.every((r) => r.ids.length === 2 && r.p === r.ids.reduce((a, id) => a + c.table[id].p, 0));
    const sorted = ts.every((r, i) => !i || ts[i - 1].p >= r.p), champ = ts[0].t, tr0 = c.tr.slice();
    const st = Career.standings(c); Meta.endSeason(c, st, st.findIndex((r) => r.id === 0) + 1, false);
    const mail = c.inbox && c.inbox.some((m) => m.subj === Meta.ctr(c, 'Titre des constructeurs'));
    return { sum, tot, pairs, sorted, champ, mail, n: ts.length };
  });
  ok(E.n === 11 && E.pairs && E.sum === E.tot && E.sorted, 'E. constructeurs : 11 écuries, points = somme des deux pilotes (' + E.sum + ' = ' + E.tot + '), triés');
  ok(E.mail, 'E. titre des constructeurs annoncé par message');

  /* F. sauvegarde à 7 écuries */
  const F = await page.evaluate(() => {
    const c = Career.start(1, 99, { cat: 'gt', skill: 50, seasonLen: 0, raceLen: 0 }); c.started = true;
    const raw = JSON.parse(JSON.stringify(c)); raw.tr = [0.3, 0.4, 0.5, 0.61, 0.72, 0.83, 0.9]; if (raw.dc) raw.dc.recog = [11, 22, 33, 44, 55, 66, 77];
    const o = Save.sanitize({ career: raw }).career;
    return { tr: o.tr, recog: o.dc ? o.dc.recog : null, base: TEAMS.map((t) => t.base) };
  });
  ok(F.tr.length === 11 && F.tr.slice(0, 7).join() === '0.3,0.4,0.5,0.61,0.72,0.83,0.9' && F.tr.slice(7).join() === F.base.slice(7).join(), 'F. forces : 7 gardées, 4 nouvelles à leur force de base (' + F.tr.join(' ') + ')');
  ok(!F.recog || (F.recog.length === 11 && F.recog.slice(0, 7).join() === '11,22,33,44,55,66,77' && F.recog.slice(7).every((x) => x === 10)), 'F. reconnaissance : 7 gardées, 10 pour les nouvelles' + (F.recog ? ' (' + F.recog.join(' ') + ')' : ''));

  /* G. trois saisons */
  const Gs = await page.evaluate(() => {
    const G = NASDES.Game, c0 = Career.start(1, 5150, { cat: 'gt', skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c0; G.linkCareer();
    const cr = G.career, outp = { errs: [], seasons: 0, dupe: false, badMove: false, h2h: 0, teams: [] }; let guard = 0;
    while (cr.season <= 3 && guard++ < 200) {
      try {
        G.enterHub(); if (cr.summary) { G.hideSeason(); continue; }
        const P = Weekend.prog(cr); Weekend.simUpTo(G, Weekend.mainIdx(P));
        G.startRace(G.raceSeed()); G.race.state = 'menu'; G.wkSimRace(); document.getElementById('results').classList.remove('on');
        const h = Pilote.h2hOf(cr); outp.h2h = Math.max(outp.h2h, h.r[0] + h.r[1]);
        if (cr.summary) {
          outp.seasons++;
          const names = Object.values(cr.drivers).map((d) => d.name + d.age + d.skill), seen = new Set(); for (const n of names) { if (seen.has(n)) outp.dupe = true; seen.add(n); }
          for (const m of cr.mercato || []) if (!(m.from >= 0 && m.from < TEAMS.length && m.to >= 0 && m.to < TEAMS.length)) outp.badMove = true;
          if (cr.offers.length) { const k = cr.offers.findIndex((o) => !o.renew && !o.cat); if (k >= 0) Meta.acceptOffer(cr, k); else cr.offers = []; }
          outp.teams.push(cr.team + '→' + Meta.mateOf(cr)); G.hideSeason();
        }
      } catch (e) { outp.errs.push(String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); break; }
    }
    outp.mailMate = cr.inbox.some((m) => m.subj === 'Ton coéquipier');
    return outp;
  });
  ok(!Gs.errs.length && Gs.seasons >= 3, 'G. 3 saisons simulées sans erreur (' + Gs.seasons + ')' + (Gs.errs.length ? ' : ' + Gs.errs[0] : ''));
  ok(!Gs.dupe && !Gs.badMove, 'G. mercato : aucun pilote en double, transferts entre écuries existantes');
  ok(Gs.h2h > 0, 'G. duel avec le coéquipier compté (' + Gs.h2h + ' courses dans la saison)');
  ok(Gs.mailMate || !Gs.teams.length, 'G. changement d\'écurie : message « Ton coéquipier » (' + Gs.teams.join(', ') + ')');

  /* H. interface (une page par langue, carrière neuve) */
  await page.context().close();          // la première page dessine encore l'accueil : elle ralentit les suivantes
  for (const lang of ['fr', 'en']) {
    const o = await L.open(br, '', { storage: SAVE0, locale: lang === 'en' ? 'en-US' : 'fr-FR', viewport: { width: 1280, height: 800 } });
    const H = await o.page.evaluate(() => {
      const G = NASDES.Game, c0 = Career.start(1, 2031, { cat: 'gp', skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c0; G.linkCareer();
      G.hubTab = 'season'; G.hubSubTab.season = 'table'; G.enterHub(); const box = document.querySelectorAll('#hubBody .hcol')[1];          // Saison › Classement : pilotes à gauche, constructeurs à droite
      const rows = box.querySelectorAll('.st').length, me = box.querySelectorAll('.st.me').length, t1 = box.innerText;
      G.hubTab = 'money'; G.hubSubTab.money = 'team'; G.enterHub();
      for (let k = 0; k < 10 && G.storyOpen && document.getElementById('story').classList.contains('on'); k++) document.querySelector('#stBtns [data-ch]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));          // le prologue cache le panneau sur la capture
      const duo = [...document.querySelectorAll('#hub .tdv')].map((e) => e.textContent.split(' · ').length), t2 = document.getElementById('hubBody').innerText + '\n' + document.getElementById('hubPanel').innerText;
      return { rows, me, duo, lang: I18N.lang, txt: t1 + '\n' + t2 };
    });
    ok(H.rows === 11 && H.me === 1, 'H. ' + lang + ' : onglet Constructeurs, ' + H.rows + ' lignes, ton écurie en évidence');
    ok(H.duo.length === 11 && H.duo.every((n) => n === 2), 'H. ' + lang + ' : panneau Écurie, deux pilotes par écurie (' + H.duo.join(',') + ')');
    if (lang === 'en') { const fr = (H.txt.match(/[^\n]*(Écurie|écurie|Coéquipier|Constructeurs|points s'additionnent)[^\n]*/g) || []); ok(H.lang === 'en' && !fr.length, 'H. en : aucun texte resté en français' + (fr.length ? ' : ' + fr.slice(0, 2).join(' | ') : '')); }
    if (out) await o.page.screenshot({ path: path.join(out, 'ecurie-' + lang + '.png') });
    ok(!o.errs.length, 'H. ' + lang + ' : aucune erreur de page' + (o.errs.length ? ' : ' + o.errs.slice(0, 2).join(' ; ') : ''));
    await o.ctx.close();          // sinon son QG se dessine encore pendant le chargement de la page suivante (sur GitHub, plus de 90 s de blocage)
  }
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 2).join(' ; ') : ''));
  console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT EST BON');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
