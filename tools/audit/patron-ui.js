'use strict';
/* Audit 8 · Lot G : ton écurie et l'éditeur d'écuries, par de vrais clics (docs/AUDIT_8.md, § 2.10 et 2.11).
   Création en pilote-patron, onglet Écurie du QG, passage d'un champ à l'autre, éditeur et code de partage, course rapide pour une écurie
   (volant n° 1 et n° 2), sauvegarde et rechargement, vente, rachat, entrée dans la catégorie au-dessus, écran d'arrivée en portrait, textes
   anglais. Les courses sont simulées par le jeu (l'économie se mesure avec tools/audit/patron.js).
   Usage : node tools/audit/patron-ui.js [--shots=dossier] */
const L = require('../harness/lib.js'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const SHOTS = arg('shots', ''), KEY = 'ovalia.save.v3', save0 = (lang, ex) => ({ [KEY]: JSON.stringify({ v: 3, meta: Object.assign({ tuto: 1 }, ex), opt: { quality: 1, qv: 4, lang } }) });
let fails = 0; const out = {};
const mk = (tag) => { const L2 = (out[tag] = []); return (c, m) => { L2.push((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; }; };

(async () => {
  const br = await L.browser(); await L.server();
  const open = async (lang, vp, storage) => {
    const o = await L.open(br, 'fixedres=1', { viewport: vp || { width: 1280, height: 800 }, storage: storage || save0(lang), timeout: 90000 }), p = o.page;
    o.ev = (f, a) => p.evaluate(f, a); o.shot = async (n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
    o.tap = async (s) => { const e = await p.$(s); if (!e) throw new Error('introuvable : ' + s); await e.dispatchEvent('pointerdown'); await p.waitForTimeout(90); };
    o.has = async (s) => !!(await p.$(s));
    o.story = async () => { for (let i = 0; i < 12 && await o.ev(() => NASDES.Game.storyOpen); i++) { await o.tap('#stBtns [data-ch]'); await p.waitForTimeout(160); } };
    await o.ev(() => { const G = NASDES.Game; if (G.hideTitle) G.hideTitle(); });
    return o;
  };
  /* une saison simulée par le jeu, par le même chemin que le bouton « Simuler » */
  const season = (o, form) => o.ev((form) => {
    const G = NASDES.Game, cr = G.career, B0 = CFG.carBase, $ = (id) => document.getElementById(id); Qualy.solo = (g, c) => ({ t: 60 * (1 - 0.5 * (c.P.vMax / B0.vMax - 1) - 0.35 * (c.P.grip / B0.grip - 1)) });
    const st = () => { for (let n = 0; n < 9 && G.storyOpen; n++) { const x = $('stBtns').querySelector('[data-ch]'); if (x) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } };
    const R = []; for (let n = 0; n < 40 && !cr.summary; n++) { G.enterHub(); st(); cr.coach.form = form.slice(); Weekend.simUpTo(G, Weekend.mainIdx(Weekend.prog(cr))); G.startRace(G.raceSeed()); G.race.state = 'menu'; G.wkSimRace(); R.push(G.report.rank); $('results').classList.remove('on'); }
    if (G.podiumOpen || $('podBar')) document.body.classList.remove('podium');
    return { R, season: cr.season, sum: !!cr.summary };
  }, form);
  const winter = async (o) => {          // l'intersaison, écran par écran, avec le bouton
    await o.ev(() => NASDES.Game.showSeason()); await o.page.waitForTimeout(150); let n = 0; const seen = [];
    for (; n < 8 && await o.ev(() => NASDES.Game.seasonOpen); n++) { await o.story(); seen.push(await o.ev(() => document.getElementById('seTitle').textContent)); if (seen[seen.length - 1] && o.at) await o.at(seen.length - 1); await o.tap('#seGo'); await o.page.waitForTimeout(160); await o.story(); }
    return seen;
  };

  /* 1. création, QG, éditeur, course rapide */
  const one = async () => {
    const ok = mk('1 · création, QG, éditeur, course rapide'), o = await open(1), { ev, tap, page, has } = o;
    /* époque de départ : proposée dans les catégories à époques seulement, gardée dans la sauvegarde */
    await ev(() => { if (!Inter.eraOf) { Inter.eraOf = (c) => c.era; window.eraStub = 1; } NASDES.Game.showNewc(); }); const e0 = await ev(() => { const G = NASDES.Game, k = G.nc.cat; G.nc.cat = 'late'; G.renderNewc(); const r = !!document.querySelector('#ncEra'); G.nc.cat = k; G.renderNewc(); return r; }), e1 = await ev(() => { const G = NASDES.Game; G.nc.cat = 'gp'; G.renderNewc(); return document.querySelectorAll('#ncEra .chip').length === Epoques.list('gp').length && document.querySelector('#ncEra .chip.on').dataset.nc; });
    await tap('[data-nc="era:gp80"]'); await o.shot('epoque'); ok(!e0 && e1 === 'era:gp22' && await ev(() => { const G = NASDES.Game, c = Career.start(1, 5, { cat: 'gp', era: G.nc.era }), s = Save.sanCareer ? Save.sanCareer(JSON.parse(JSON.stringify(c))) : c; G.nc = null; if (window.eraStub) delete Inter.eraOf; return c.era === 'gp80' && s.era === 'gp80'; }), 'époque de départ : dans les catégories à époques seulement, enregistrée dans la carrière');
    await ev(() => NASDES.Game.showNewc()); await tap('[data-nc="role:boss"]'); await page.fill('[data-bsi="nc.name"]', 'Écurie Tempête'); await ev(() => { for (const [f, v] of [['nc.col', '#103a6b'], ['nc.c2', '#ffd23f']]) { const e = document.querySelector('[data-bsi="' + f + '"]'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } });
    await tap('[data-nc="bcpt:2"]'); await tap('#ncGo'); await page.waitForTimeout(400); await o.story();
    const c = await ev(() => { const c = NASDES.Game.career; return { on: Patron.on(c), n: c.boss.name, t: TEAMS[c.boss.t].name, col: c.boss.col, c2: c.boss.c2, cpt: c.boss.cpt, m: c.money, w: Patron.W(c), sal: c.salary, tr: c.tr[c.boss.t] <= Math.min(...c.tr) }; });
    ok(c.on && c.n === 'Écurie Tempête' && c.t === c.n && c.col === 0x103a6b && c.c2 === 0xffd23f && c.cpt === 2 && c.sal === 0 && c.tr, 'création : nom, couleurs, concept, dernière force du plateau, pas de salaire (' + JSON.stringify(c) + ')');
    await tap('#hubTabs [data-ht="money"]'); const sub = async (k) => { await tap('[data-hs="money:' + k + '"]'); }; ok(await has('[data-bs="go:money:svt"]') && await has('[data-bs="go:money:svp"]') && await has('[data-bs="go:money:svc"]') && !await has('[data-bs="sell"]'), 'onglet Écurie : les cartes sont là, la vente attend une saison complète');
    ok(!await ev(() => Patron.sell(NASDES.Game.career)), 'vendre dès la création : refusé (l\'argent de départ serait gratuit)');
    await sub('svc'); await o.shot('commercial'); await tap('[data-bs="auto:c:0"]'); await tap('[data-bs^="part:"]'); await tap('[data-bs="rd:2"]'); await sub('svp'); await tap('[data-bs="ord:1"]');
    const m0 = await ev(() => NASDES.Game.career.boss.mate.n); if (await has('[data-bs^="hire:"]')) await tap('[data-bs^="hire:"]');
    const h = await ev(() => { const c = NASDES.Game.career; return { p: c.boss.part.length, rd: c.rd.budget, o: c.boss.ord, m: Patron.mate(c).name, w: Patron.mateWage(c) }; });
    ok(h.p === 1 && h.rd === 2 && h.o === 1 && h.m !== m0 && h.w > 0, 'partenaire signé, budget de R&D, consigne et coéquipier changés (' + m0 + ' → ' + h.m + ')');
    { const f = await ev(() => { const c = NASDES.Game.career; c.money = 1e6; NASDES.Game.hubGo('money', 'svt'); return [c.rd.fac | 0, c.staff.eng | 0, Patron.facPrice(c), Patron.staffPrice(c, 'eng')]; }); await tap('[data-bs="fac"]'); await tap('[data-bs="staff:eng"]'); const g = await ev(() => { const c = NASDES.Game.career; return [c.rd.fac | 0, c.staff.eng | 0, 1e6 - c.money, c.fin.fac, c.fin.staff]; }); ok(g[0] === f[0] + 1 && g[1] === f[1] + 1 && g[2] === f[2] + f[3] && g[3] === f[2] && g[4] === f[3], 'usine et ingénieur : un niveau de plus, au prix affiché, noté dans les comptes (' + g.join(' ') + ')'); }
    await o.shot('technique'); await tap('[data-bs="auto:t:0"]'); ok(await ev(() => { const a = NASDES.Game.career.boss.auto; return !a.t && !a.p && !a.c; }), 'chaque service se reprend en main'); await sub('contract');
    await tap('[data-bs="edit"]'); await page.click('[data-bsi="b.name"]'); await page.fill('[data-bsi="b.name"]', 'Tempête Racing'); await ev(() => NASDES.Game.persist());
    ok(await ev(() => NASDES.Game.career.boss.name === 'Tempête Racing' && document.querySelector('.bsid b').textContent === 'Tempête Racing'), 'renommer : le nom suit la frappe'); await tap('[data-bs="edit"]');
    await o.shot('qg'); await tap('[data-bs="teamed"]'); await tap('[data-bs="tesel:3"]');
    await page.click('[data-bsi="t.n"]'); await page.keyboard.press('Control+A'); await page.keyboard.type('Les Goélands'); await page.click('[data-bsi="t.d0"]'); await page.waitForTimeout(80); await page.keyboard.press('Control+A'); await page.keyboard.type('Ana Rivière'); await page.waitForTimeout(80);
    ok(await ev(() => TEAMS[3].name === 'Les Goélands' && LIVERIES[6][3] === 'Ana Rivière'), 'éditeur : passer d\'un champ à l\'autre ne perd rien');
    await ev(() => { const e = document.querySelector('[data-bsi="t.c"]'); e.value = '#22aa66'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(60);
    await tap('[data-bs="tecode"]'); const code = await ev(() => NASDES.Game.teCode); await o.shot('editeur'); const before = await ev(() => JSON.stringify([TEAMS, LIVERIES.map((l) => l[3])]));
    await tap('[data-bs="teall"]'); await tap('[data-bs="teall"]'); const reset = await ev(() => [Ecuries.count(NASDES.Game.root), TEAMS[3].name]);
    await page.fill('#teImp', 'OVE1:abcd.1234'); await tap('[data-bs="teload"]'); const bad = await ev(() => Ecuries.count(NASDES.Game.root)); await page.fill('#teImp', '  ' + code + '\n'); await tap('[data-bs="teload"]'); const after = await ev(() => JSON.stringify([TEAMS, LIVERIES.map((l) => l[3])]));
    ok(reset[0] === 0 && reset[1] !== 'Les Goélands' && bad === 0 && after === before && /^OVE1:/.test(code), 'code de partage : aller-retour identique, code faux refusé (' + code.length + ' caractères)');
    await tap('#pnBack'); await page.waitForTimeout(100); ok(await ev(() => NASDES.Game.hubOpen && !NASDES.Game.panelOpen), 'retour au QG');
    /* l'autre voiture : tout change de main, puis tout revient */
    const two = () => ev(() => { const G = NASDES.Game, c = G.career, m = Patron.mid(c); return { car: c.boss.car, me: Career2.nameOf(c), p0: c.table[0].p, p1: c.table[m].p, r0: c.rd.aero | 0, r1: c.boss.rd2.aero | 0, n0: G.player.num, n1: G.cars[m].num, a: G.cars[m].name, w: Patron.wages(c), open: G.hubOpen, h: Pilote.h2hOf(c).r.join() }; });
    await ev(() => { const c = NASDES.Game.career; c.table[0].p = 30; c.table[Patron.mid(c)].p = 12; c.rd.aero = 2; c.boss.rd2.aero = 1; Pilote.h2hOf(c).r = [3, 1]; });
    await ev(() => NASDES.Game.hubGo('money', 'svp')); const u = await two(); await tap('[data-bs="drive:1"]'); await o.story(); const w = await two(); await o.shot('pilotes');
    ok(u.car === 0 && w.car === 1 && w.open && w.p0 === 12 && w.p1 === 30 && w.r0 === 1 && w.r1 === 2 && w.n0 === u.n1 && w.n1 === u.n0 && w.me === u.a && w.a === u.me && w.w === u.w && w.h === '1,3', 'conduire l\'autre voiture : points, pièces, numéro et nom changent de main (' + JSON.stringify(w) + ')');
    await tap('[data-bs="drive:0"]'); await o.story(); const x = await two(); ok(JSON.stringify(x) === JSON.stringify(u), 'revenir : tout est comme avant');
    await ev(() => { const c = NASDES.Game.career; c.table[0].p = c.table[Patron.mid(c)].p = 0; c.rd.aero = c.boss.rd2.aero = 0; Pilote.h2hOf(c).r = [0, 0]; const q = quickCfg(); q.cat = c.cat; q.tm = c.boss.t + 1; q.seat = 2; NASDES.Game.hideHub(); NASDES.Game.showQuick('race'); NASDES.Game.quickAct('view:opt'); }); await page.waitForTimeout(100); await o.shot('rapide');
    const race = async (tm, seat, field) => { await ev((x) => { const q = Save.quick.last; q.field = x; q.same = 0; }, field); await tap('[data-q="tm:' + tm + '"]'); if (seat) await tap('[data-q="seat:' + seat + '"]'); await tap('[data-q="go"]'); await page.waitForFunction((x) => { const G = NASDES.Game, l = document.getElementById('raceLoad'); return !G.quickOpen && !(l && l.classList.contains('on')) && G.cars.filter((c) => !c.absent).length <= x + 1; }, field); await page.waitForTimeout(300); const r = await ev((t) => { const G = NASDES.Game, me = G.player, a = 2 * t + 1, m = G.cars.find((c) => c.id === a), L = (c) => [c.color, c.accent].join(); return { n: G.cars.filter((c) => !c.absent).length, tm: me.tm, mate: m && !m.absent && m.tm === t ? m.name : '', liv: m && L(m) === L(me), clones: G.cars.filter((c) => c !== me && !c.absent && c.tm === t).length }; }, tm - 1); await ev(() => { const G = NASDES.Game; G.race.state = 'menu'; G.showQuick('race'); G.qStep = 3; G.renderQuick(); }); await page.waitForTimeout(60); return r; };
    const r1 = await race(4, 1, 22), r2 = await race(4, 2, 22), r3 = await race(9, 1, 8), n = await ev(() => [LIVERIES[7][3], LIVERIES[6][3], LIVERIES[17][3]]);
    ok(r1.tm === 3 && r1.liv && r1.mate === n[0] && r1.clones === 1, 'course rapide, volant n° 1 : ton coéquipier est le pilote n° 2, même livrée (' + JSON.stringify(r1) + ')');
    ok(r2.tm === 3 && r2.liv && r2.mate === n[1] && r2.clones === 1, 'volant n° 2 : ton coéquipier est le pilote n° 1, même livrée (' + r2.mate + ')');
    ok(r3.liv && r3.mate === n[2] && r3.clones === 1, 'petit plateau (' + r3.n + ' voitures) : le coéquipier est quand même au départ');
    ok(!o.errs.length, 'aucune erreur' + (o.errs[0] ? ' : ' + o.errs[0].slice(0, 300) : '')); await o.ctx.close();
  };

  /* 2. saison, intersaison, sauvegarde, vente, rachat, catégorie au-dessus */
  const two = async () => {
    const ok = mk('2 · saison, intersaison, sauvegarde, vente et rachat'), o = await open(1), { ev, tap, page, has } = o;
    const start = (cat) => ev((cat) => { const G = NASDES.Game; G.root.career = Career.start(1, 777, { cat, skill: 45, seasonLen: 0, raceLen: 0, boss: { name: 'Écurie Banc', col: 0x0b1c3a, c2: 0x101828, cpt: 1 } }); G.linkCareer(); NASDES.Hist.auto = mulberry32(5); for (const x of Patron.partOffers(G.career)) if (G.career.boss.part.length < Patron.slots(G.career)) Patron.signPart(G.career, x.b); }, cat);
    await start('gt'); const s1 = await season(o, [1, 1, 1]); ok(s1.sum && s1.season === 2, 'une saison simulée jusqu\'au bout (places ' + s1.R.join(' ') + ')');
    const fin = await ev(() => { const f = NASDES.Game.career.summary.fin; return { f, tot: Object.keys(f).length, dif: f.m0 + f.inT - f.outT - f.m1 }; });
    ok(Math.abs(fin.dif) < 1 && !fin.f.oth, 'comptes de la saison : début + recettes − dépenses = fin (écart ' + fin.dif + ' €, non classé ' + fin.f.oth + ' €)');
    let cards = [];
    o.at = async (i) => { cards.push(await ev(() => document.querySelectorAll('#season .bscard').length)); await o.shot('hiver' + i); if (i === 2 && await has('#season [data-spon="0"]')) await tap('#season [data-spon="0"]'); };
    const seen = await winter(o); o.at = null; ok(seen.length === 5 && cards[2] >= 3 && cards[4] >= 2, 'intersaison : cinq écrans, cartes de l\'écurie aux Contrats et à la Pré-saison (' + seen.join(' › ') + ')');
    const snap = () => ev(() => { const c = NASDES.Game.career; return JSON.stringify([c.boss, c.money, c.tr.map((x) => +x.toFixed(3)), c.staff, c.rd, c.fin, Patron.budget(c), TEAMS]); }), a = await snap(), raw = await ev((K) => { NASDES.Game.persist(); return localStorage.getItem(K); }, KEY);
    const p2 = await open(1, null, { [KEY]: raw }), b = await p2.ev(() => { const G = NASDES.Game; G.setMode('career'); const c = G.career; return JSON.stringify([c.boss, c.money, c.tr.map((x) => +x.toFixed(3)), c.staff, c.rd, c.fin, Patron.budget(c), TEAMS]); }); ok(a === b, 'sauvegarde puis rechargement : écurie, caisse, budget et noms identiques' + (a === b ? '' : ' : ' + (() => { let i = 0; while (a[i] === b[i]) i++; return a.slice(Math.max(0, i - 60), i + 60) + ' / ' + b.slice(Math.max(0, i - 60), i + 60); })())); await p2.ctx.close();
    await ev(() => { const G = NASDES.Game; G.enterHub(); }); await o.story(); await ev(() => { const G = NASDES.Game; G.hubTab = 'money'; G.hubSubTab.money = 'contract'; G.renderHub(); });
    const v = await ev(() => [NASDES.Game.career.money, Patron.value(NASDES.Game.career), NASDES.Game.career.boss.t]); await tap('[data-bs="sell"]'); const mid = await ev(() => Patron.on(NASDES.Game.career)); await tap('[data-bs="sell"]');
    const s = await ev(() => { const c = NASDES.Game.career; return { on: Patron.on(c), m: c.money, t: c.team, sal: c.salary, n: TEAMS[c.team].name, off: !!document.querySelector('[data-bs="market"]') }; });
    ok(mid && !s.on && s.m === v[0] + v[1] && s.t === v[2] && s.sal > 0 && s.n !== 'Écurie Banc' && s.off, 'vente : deux appuis, ' + v[1] + ' € reçus, sous contrat dans la même équipe (' + s.n + ', ' + s.sal + ' € par course)');
    await ev(() => { NASDES.Game.career.money = 5e6; NASDES.Game.renderHub(); }); await tap('[data-bs="market"]'); const pr = await ev(() => Patron.market(NASDES.Game.career)[0]); await tap('[data-bs="buy:' + pr.t + '"]'); await o.story();
    const q = await ev(() => { const c = NASDES.Game.career; return [Patron.on(c), c.boss && c.boss.how, 5e6 - c.money, c.boss && c.boss.t, Math.round(Patron.W(c) * PATRON_K.cash / 50) * 50]; }); ok(q[0] && q[1] === 'buy' && q[2] === pr.price - q[4] && q[3] === pr.t, 'rachat d\'une écurie au prix affiché, avec sa caisse de départ (' + q.join(' ') + ')');
    ok(!await ev(() => Patron.sell(NASDES.Game.career)), 'revendre aussitôt : refusé');
    /* catégorie au-dessus */
    await start('late'); let up = null; for (let k = 0; k < 3 && !up; k++) { await season(o, [1, 1, 1]); up = await ev(() => { const c = NASDES.Game.career, i = c.offers.findIndex((x) => x.kind === 'bossup'); return i < 0 ? null : { i, cat: c.offers[i].cat, price: c.offers[i].price, n: c.boss.name, mate: Patron.mate(c).name }; }); if (!up) await winter(o); }
    if (!up) ok(false, 'aucune occasion de monter de catégorie en trois saisons gagnées');
    else {
      o.at = async (i) => { if (i !== 2) return; await ev(() => { NASDES.Game.career.money = 10; NASDES.Game.renderSeason(); }); await tap('#season [data-offer="' + up.i + '"]'); up.poor = await ev(() => NASDES.Game.career.cat); await ev(() => { NASDES.Game.career.money = 1e6; NASDES.Game.renderSeason(); }); await tap('#season [data-offer="' + up.i + '"]'); await o.shot('categorie'); };
      await winter(o); o.at = null; const z = await ev(() => { const c = NASDES.Game.career; return { cat: c.cat, div: c.div, on: Patron.on(c), n: c.boss && c.boss.name, paid: 1e6 - c.money, mate: Patron.mate(c).name }; });
      ok(up.poor === 'late' && z.on && z.cat === up.cat && z.div === 0 && z.n === up.n && z.paid === up.price, 'catégorie au-dessus : refusée sans argent, puis l\'écurie s\'y engage en Régionale (' + JSON.stringify(z) + ')');
      const s2 = await season(o, [0.5, 0.5, 0.5]); ok(s2.sum, 'la saison suivante se joue dans la nouvelle catégorie');
    }
    ok(!o.errs.length, 'aucune erreur' + (o.errs[0] ? ' : ' + o.errs[0].slice(0, 300) : '')); await o.ctx.close();
  };

  /* 3. téléphone en portrait et anglais */
  const three = async () => {
    const ok = mk('3 · portrait et anglais'), o = await open(2, { width: 390, height: 844 }), { ev, tap, page } = o;
    await ev(() => NASDES.Game.showNewc()); await tap('[data-nc="role:boss"]'); await tap('#ncGo'); await page.waitForTimeout(300); await o.story(); const wide = [], chk = async (n) => { await page.waitForTimeout(60); const w = await ev(() => { const bad = [...document.querySelectorAll('.bscard,.bsc,.chip,.btn,.bst input,.tei')].filter((e) => e.offsetParent && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.className + ' ' + e.textContent.slice(0, 24)); return bad; }); if (w.length) wide.push(n + ' : ' + w.slice(0, 3).join(' | ')); await o.shot('p-' + n); };
    await tap('#hubTabs [data-ht="money"]'); await tap('[data-bs="edit"]'); await chk('ecurie'); await tap('[data-bs="teamed"]'); await tap('[data-bs="tesel:5"]'); await chk('editeur'); await tap('#pnBack');
    await ev(() => { const G = NASDES.Game, cr = G.career; Qualy.solo = (g, c) => ({ t: 60 + c.id * 0.01 }); cr.coach.form = [1, 1, 1]; Weekend.simUpTo(G, Weekend.mainIdx(Weekend.prog(cr))); G.startRace(G.raceSeed()); G.race.state = 'menu'; G.wkSimRace(); });
    /* le podium s'ouvre à l'image suivante : on attend que le jeu l'ait décidé, pas un délai fixe (une image peut durer plus d'une seconde sur GitHub) */
    await page.waitForFunction(() => NASDES.Game._podDone);
    const mid = (id) => ev((id) => { const g = document.getElementById(id), R = g.getBoundingClientRect(), q = document.createRange(); q.selectNodeContents(g); const t = q.getBoundingClientRect(); return Math.abs((t.top - R.top) - (R.bottom - t.bottom)); }, id);
    if (await ev(() => document.body.classList.contains('podium'))) { ok((await mid('podGo')) <= 4, 'podium : texte du bouton « Résultats » centré'); await tap('#podGo'); }
    await page.waitForFunction(() => document.querySelectorAll('#resList .row:not(.rhead) span').length > 5 && document.getElementById('btnAgain').getBoundingClientRect().width > 0);
    const r = await ev(() => { const w = [...document.querySelectorAll('#resList .row:not(.rhead) span')].map((e) => e.getBoundingClientRect().width), b = document.getElementById('btnAgain').getBoundingClientRect(); return { min: Math.round(Math.min(...w)), n: w.length, right: Math.round(b.right), W: innerWidth }; }); await o.shot('p-arrivee');
    ok(r.n > 5 && r.min >= 70 && r.right <= r.W, 'écran d\'arrivée en portrait : noms des pilotes visibles (' + r.min + ' px au moins), bouton entier (' + r.right + ' / ' + r.W + ')');
    await ev(() => { document.getElementById('results').classList.remove('on'); NASDES.Game.enterHub(); }); await o.story(); ok((await mid('hubGo')) <= 4, 'QG : texte du gros bouton centré'); await ev(() => NASDES.Game.hubGo('home')); await chk('accueil'); for (const k of ['contract', 'svt', 'svp', 'svc']) { await ev((k) => NASDES.Game.hubGo('money', k), k); await chk(k); } await ev(() => NASDES.Game.hubGo('season', 'inbox')); await chk('messages'); await ev(() => { const G = NASDES.Game; G.hideHub(); G.showQuick('race'); G.quickAct('view:opt'); }); await tap('[data-q="tm:4"]'); await chk('rapide');
    ok(!wide.length, 'rien ne dépasse de l\'écran (390 px)' + (wide.length ? ' : ' + wide.join(' ; ') : ''));
    const miss = await ev(() => { const I = [...I18N.missing], fr = /[àâçéèêëîïôùûœ]|\b(le|la|les|de|des|du|une?|ton|tes|pour|avec|sur|par)\b/i; return I.filter((s) => fr.test(s)); }); ok(!miss.length, 'aucun texte français en anglais' + (miss.length ? ' : ' + miss.slice(0, 6).join(' | ') : ''));
    ok(!o.errs.length, 'aucune erreur' + (o.errs[0] ? ' : ' + o.errs[0].slice(0, 300) : '')); await o.ctx.close();
  };
  await Promise.all([one, two, three].map((f) => f().catch((e) => { fails++; (out.erreurs = out.erreurs || []).push('ÉCHEC  ' + f.name + ' interrompu : ' + String(e && e.message || e).split('\n')[0]); })));
  await br.close(); L.close();
  for (const k of Object.keys(out).sort()) console.log('\n' + k + '\n' + out[k].join('\n'));
  console.log('\n' + (fails ? fails + ' échec(s)' : 'TOUT PASSE')); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
