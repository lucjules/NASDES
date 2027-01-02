'use strict';
/* Banc des qualifications en direct (js/15zzy-qualifs.js).
   A. Course rapide, « format de la série », pilote automatique : une séance par série (gp Q1/Q2/Q3, indy Q1/Fast 12/Fast 6, gt Q1/Hyperpole,
      stock deux manches d'un tour, kart Q1/Q2/Q3, dirt deux manches) : les parties dans l'ordre, un écran entre deux parties, les éliminés de
      chaque partie (nombre attendu), un tour par manche sur ovale, secteurs chronométrés et colorés (violet/vert/rouge), ligne d'élimination
      dans le tour de classement, classement final complet (places 1..n, temps croissants dans chaque groupe), aucune erreur.
   B. Carrière Formule régionale (course sprint à grille inversée) : l'écran montre le classement des qualifications dans l'ordre des temps,
      explique la grille inversée et donne la place de départ ; la grille posée = les 10 premiers dans l'ordre inverse.
   C. Joueur lent : éliminé en Q1, écran « Éliminé », la suite simulée (3 parties), le joueur classé parmi les éliminés de Q1.
   D. PASSER : sans temps en Q1, qualifications passées (place au milieu de la grille) ; avec un temps, la partie se termine.
   E. En anglais : textes du bandeau traduits, aucune clé de qualification sans traduction.
   F. Départ lancé : sur chaque circuit (4 séries), 2,5 s sans aucune commande après l'apparition : la voiture reste en piste, intacte.
   G. Grand Prix, garage et époques : une sortie use son train, le stock suit jusqu'au départ et à l'arrêt aux stands ; touche STANDS =
      rentrer ; format, sprint et points de chaque époque.
   Usage : node tools/harness/qualifs.js [--skip=A,B,C,D,E,F,G] [--cats=gp,stock] [--shots=dossier] */
const fs = require('fs');
const path = require('path');
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const SKIP = arg('skip', '').split(','), CATS = arg('cats', 'gp,indy,gt,stock,kart,dirt').split(',').filter(Boolean), SHOTS = arg('shots', '');
const SAVE = (o) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 3, qualy: 1, qualyFmt: 3 }, o || {}), meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) });
let fails = 0; const say = (m) => console.log(m); const fail = (m) => { fails++; say('  ÉCHEC : ' + m); };
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const shot = async (page, name) => { if (!SHOTS) return; await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };

/* fonctions de page : pilote automatique (l'IA attend à l'arrêt en qualifications : on lui présente la piste « en course » le temps de la
   commande), suivi de la séance seconde par seconde */
const PAGE = () => {
  window.__q = {
    auto(thrCap) {
      const G = NASDES.Game, p = G.player; AI.make(p, mulberry32(9), 0, false); p.ai.skill = 1; p.ai.lineK = 1; p.ai.lOff = 0; p.ai.react = 0;
      p.ctrl = (c, d) => { const R = G.race, k = [R.state, R.t, R.greenTime]; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; try { AI.control(c, d, G); if (thrCap) c.thr = Math.min(c.thr, thrCap); } finally { [R.state, R.t, R.greenTime] = k; } };
      G.playerCtrl = p.ctrl;
    },
    begin(disc) { const G = NASDES.Game; if (G.qresOpen) Qualy.go(G); G.raceDiscId = disc; G.profile.opt.qualy = 1; G.startRace(3); if (G.race.state !== 'qualy') G.beginRace(); return G.race.state; },
    st: null,
    reset() { this.st = { segs: [], breaks: 0, brkTxt: [], laps: {}, cls: new Set(), cut: false, ko: false, run: false, err: null, maxSecs: 0 }; },
    /* sec secondes de jeu ; s'arrête à l'écran des résultats ou quand stop(Q) est vrai */
    step(sec, stop) {
      const G = NASDES.Game, S = this.st; let lastPh = S.lastPh === undefined ? null : S.lastPh;          // gardé d'un appel à l'autre : un appel qui finit pendant l'écran entre deux parties ne le compte pas deux fois
      for (let i = 0; i < sec * 60; i++) {
        const g = G.qualy; if (g && g.phase === 'garage' && !g.go && !S.stay) { if (!g.fix && (!g.best.has(G.player) || g.clock > 0.55 * g.D)) Qualy.out(G); else g.ff = true; }          // garage : une sortie au début, une seconde vers la fin
        try { G.update(1 / 60); } catch (e) { S.err = String(e.stack).split('\n').slice(0, 4).join(' | '); return 'err'; }
        const Q = G.qualy; if (!Q || !Q.segs) { if (G.qresOpen) return 'res'; continue; }
        const nm = Q.segs[Q.seg].name; if (S.segs[S.segs.length - 1] !== nm) S.segs.push(nm);
        if (Q.me) { S.laps[nm] = Math.max(S.laps[nm] || 0, Q.me.n); for (const c of Q.me.cls) if (c) S.cls.add(c); S.maxSecs = Math.max(S.maxSecs, Q.me.sec.length); }
        if (Q.phase === 'break' && lastPh !== 'break') { S.breaks++; const b = document.getElementById('qBreak'); S.brkTxt.push(b && b.classList.contains('on') ? b.querySelector('h3').textContent + ' / ' + b.querySelector('p').textContent + ' (' + b.querySelector('p').className + ')' : 'écran absent'); }
        lastPh = S.lastPh = Q.phase;
        if (i % 30 === 0) { const tw = document.getElementById('tower'); if (tw.querySelector('.cut')) S.cut = true; if (tw.querySelector('.row.q.ko')) S.ko = true; if (tw.querySelector('.row.q .rn') && /●/.test(tw.textContent)) S.run = true; }
        if (G.qresOpen) return 'res';
        if (stop && stop(Q)) return 'stop';
      }
      return 'time';
    },
    report() {
      const G = NASDES.Game, rows = G.qualyRes || [], S = this.st, I = G.qualyInfo || {};
      const groups = {}; for (const r of rows) (groups[r.segName || '-'] = groups[r.segName || '-'] || []).push(r);
      const sorted = Object.values(groups).every((g) => g.every((r, k) => k === 0 || !isFinite(r.t) || r.t >= g[k - 1].t - 1e-9));
      return Object.assign({}, S, { cls: [...S.cls], n: rows.length, pos: rows.map((r) => r.pos).join(), ids: new Set(rows.map((r) => r.id)).size, me: rows.find((r) => r.id === 0),
        groups: Object.fromEntries(Object.entries(groups).map(([k, g]) => [k, g.length])), sorted, info: I, list: document.getElementById('qrList').innerText.slice(0, 400) });
    }
  };
};

async function partA(br) {
  say('A. Course rapide, format de chaque série, pilote automatique');
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: SAVE(), timeout: 90000 });
  await page.evaluate(PAGE);
  for (const disc of CATS) {
    const t0 = Date.now();
    const pre = await page.evaluate((disc) => {
      const W = window.__q, st = W.begin(disc); if (st !== 'qualy') return { st };
      W.auto(); W.reset(); const Q = NASDES.Game.qualy;
      return { st, code: Q.code, segs: Q.segs.map((s) => s.name + (s.keep ? '>' + s.keep : '')), plan: Weekend.QPLAN[Q.code], n: Q.pool.length, laps: Q.laps, ref: +Q.ref.toFixed(1), split: Q.split.map((x) => +x.toFixed(3)) };
    }, disc);
    if (pre.st !== 'qualy') { fail(disc + ' : pas de qualifications (' + pre.st + ')'); continue; }
    let shotDone = false, end = null;
    for (let k = 0; k < 40 && end !== 'res' && end !== 'err'; k++) {
      end = await page.evaluate(() => window.__q.step(60));
      if (!shotDone && disc === CATS[0]) { shotDone = true; await shot(page, 'qualifs-' + disc + '-direct'); }
    }
    const r = await page.evaluate(() => window.__q.report());
    if (disc === CATS[0]) await shot(page, 'qualifs-' + disc + '-resultats');
    const secs = ((Date.now() - t0) / 1000).toFixed(0);
    say('  ' + disc.padEnd(6) + ' ' + pre.code.padEnd(5) + ' [' + pre.segs.join(' · ') + '] ' + pre.n + ' voitures, tour réf. ' + pre.ref + ' s, secteurs ' + pre.split.join('/') +
      ' → parties jouées ' + r.segs.join(', ') + ' · tours ' + JSON.stringify(r.laps) + ' · couleurs ' + r.cls.join(',') + ' · P' + (r.me ? r.me.pos : '?') + ' (' + (r.me ? r.me.segName : '') + ') · ' + secs + ' s');
    if (end !== 'res') fail(disc + ' : séance non terminée (' + end + ')' + (r.err ? ' ' + r.err : ''));
    const expSegs = pre.segs.map((s) => s.split('>')[0]);
    if (r.me && r.me.segName === expSegs[expSegs.length - 1] || !r.me || expSegs.length === 1) { if (r.segs.join() !== expSegs.join()) fail(disc + ' : parties ' + r.segs.join() + ' (attendu ' + expSegs.join() + ')'); }
    if (pre.plan && expSegs.length !== Math.min(pre.plan.length, expSegs.length)) fail(disc + ' : plan tronqué');
    /* un écran après chaque partie jouée : toutes sauf la dernière, ou jusqu'à celle de l'élimination (audit 8, lot A4 : le pilote
       automatique peut maintenant être éliminé avant la dernière partie ; l'ancienne règle comptait alors une partie de trop) */
    const myIdx = r.me ? expSegs.indexOf(r.me.segName) : expSegs.length - 1, expB = myIdx < 0 || myIdx >= expSegs.length - 1 ? expSegs.length - 1 : myIdx + 1;
    if (r.breaks !== expB) fail(disc + ' : ' + r.breaks + ' écrans entre parties pour ' + r.segs.length + ' parties (attendu ' + expB + ')');
    if (r.n !== pre.n || r.ids !== pre.n || r.pos !== Array.from({ length: pre.n }, (_, i) => i + 1).join()) fail(disc + ' : classement incomplet (' + r.n + '/' + pre.n + ')');
    if (!r.sorted) fail(disc + ' : temps non croissants dans un groupe ' + JSON.stringify(r.groups));
    let size = pre.n; for (let k = 0; k < pre.segs.length - 1; k++) { const keep = +pre.segs[k].split('>')[1], nm = expSegs[k]; if ((r.groups[nm] || 0) !== size - keep) fail(disc + ' : ' + (r.groups[nm] || 0) + ' éliminés en ' + nm + ' (attendu ' + (size - keep) + ')'); size = keep; }
    if (pre.laps === 1) for (const [nm, n] of Object.entries(r.laps)) if (n > 1) fail(disc + ' : ' + n + ' tours chronométrés en ' + nm + ' (un seul attendu)');
    if (!r.maxSecs || !r.cls.length || r.cls.some((c) => !['ob', 'pb', 'sl', 'bad'].includes(c))) fail(disc + ' : secteurs ' + r.maxSecs + ' · couleurs ' + r.cls.join(','));
    if (pre.segs.length > 1 && !(r.cut || r.ko)) fail(disc + ' : pas de ligne d\'élimination dans le tour de classement');
    if (!r.run) fail(disc + ' : aucun tour lancé signalé (●) dans le tour de classement');
    if (r.brkTxt.some((x) => x === 'écran absent')) fail(disc + ' : écran entre deux parties absent');
    if (r.brkTxt.length) say('         écrans : ' + r.brkTxt.join(' | '));
  }
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

async function partB(br) {
  say('B. Carrière Formule régionale : classement des qualifications et grille inversée de la course sprint');
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: SAVE(), timeout: 90000 });
  await page.evaluate(PAGE);
  const r = await page.evaluate(() => {
    const G = NASDES.Game, c = Career.start(1, 4242, { cat: 'freg', skill: 50, seasonLen: 0, raceLen: 0 }); c.round = 0;
    G.root.career = c; G.linkCareer(); G.enterHub(); G.profile.opt.qualy = 1;
    const P = Weekend.prog(G.career); const fp = P.find((s) => s.k === 'fp'); if (fp) G.career.wk = Object.assign(Weekend.state(G.career), { done: [fp.i] });
    G.beginRace(); if (G.race.state !== 'qualy') return { err: 'pas de qualifications : ' + G.race.state };
    window.__q.auto(); window.__q.reset();
    let end = null; for (let k = 0; k < 40 && end !== 'res' && end !== 'err'; k++) end = window.__q.step(60);
    if (end !== 'res') return { err: 'séance non terminée ' + end + ' ' + (window.__q.st.err || '') };
    const rows = G.qualyRes, grid = G.qualyGrid || [], note = document.querySelector('#qrList .qnote'), gr = document.querySelectorAll('#qrList .qrow .gr').length;
    const order = rows.map((x) => x.id), want = order.slice(0, 10).reverse().concat(order.slice(10)), me = rows.find((x) => x.id === 0);
    const placed = (G.gridSlots || []).slice().sort((a, b) => a.k - b.k).map((g) => g.c.id);          // cases de la grille (deux voitures côte à côte par rangée : le rang « sur la piste » ne départage pas)
    return { code: Weekend.prog(G.career).find((s) => s.k === 'q').f, note: note ? note.textContent : '', gr, gridOk: grid.join() === want.join(), placedOk: placed.join() === want.join(), qpos: me.pos, start: placed.indexOf(0) + 1,
      timesSorted: rows.filter((x) => x.segName === 'Q3').every((x, k, a) => k === 0 || x.t >= a[k - 1].t), head: document.querySelector('#qrList .qrow.head').textContent };
  });
  if (r.err) { fail('freg : ' + r.err); await ctx.close(); return; }
  say('  qualifications ' + r.code + ' · ' + r.head + ' · note « ' + r.note + ' » · qualifié P' + r.qpos + ', départ P' + r.start + ' · colonne grille ' + r.gr + ' lignes');
  if (r.code !== 'ko') fail('freg : format ' + r.code + ' (attendu ko)');
  if (!/inverse/.test(r.note) || !/Tu pars P\d+/.test(r.note)) fail('freg : la grille inversée n\'est pas expliquée');
  if (!r.gr) fail('freg : pas de colonne « grille »');
  if (!r.gridOk || !r.placedOk) fail('freg : grille posée ≠ 10 premiers inversés');
  if (!r.timesSorted) fail('freg : classement des qualifications pas dans l\'ordre des temps');
  if (r.qpos <= 10 && r.start !== 11 - r.qpos) fail('freg : qualifié P' + r.qpos + ' mais part P' + r.start);
  await shot(page, 'qualifs-freg-grille');
  await page.evaluate(() => Qualy.go(NASDES.Game));
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

async function partC(br) {
  say('C. Joueur lent : éliminé en Q1, la suite simulée');
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: SAVE(), timeout: 90000 });
  await page.evaluate(PAGE);
  let shotDone = false, r = null;
  await page.evaluate(() => { window.__q.begin('gp'); window.__q.auto(0.55); window.__q.reset(); });
  for (let k = 0; k < 30; k++) {
    const e = await page.evaluate(() => window.__q.step(30, (Q) => Q.phase === 'break'));
    if (e === 'stop' && !shotDone) { shotDone = true; await shot(page, 'qualifs-elimine'); await page.evaluate(() => { const G = NASDES.Game; G.onEnter(); }); }
    if (e === 'res' || e === 'err') break;
  }
  r = await page.evaluate(() => window.__q.report());
  say('  ' + r.brkTxt.join(' | ') + ' → P' + (r.me && r.me.pos) + ' (' + (r.me && r.me.segName) + ') · groupes ' + JSON.stringify(r.groups));
  if (!r.me || r.me.segName !== 'Q1') fail('éliminé : le joueur devrait être classé parmi les éliminés de Q1');
  if (!/Éliminé/.test(r.brkTxt[0] || '') || !/\(ko\)/.test(r.brkTxt[0] || '')) fail('éliminé : écran « Éliminé » absent');
  if (r.n !== Object.values(r.groups).reduce((a, b) => a + b, 0) || r.n < 20 || !r.groups.Q3 || !r.groups.Q2) fail('éliminé : la suite (Q2, Q3) n\'a pas été simulée');
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

async function partD(br) {
  say('D. PASSER');
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: SAVE(), timeout: 90000 });
  await page.evaluate(PAGE);
  const a = await page.evaluate(() => {
    const G = NASDES.Game, W = window.__q; W.begin('gp'); W.auto(); W.reset(); W.step(3);
    Qualy.finish(G, true); const back = G.qualy.phase; Qualy.finish(G, true); Qualy.finish(G, true);          // A5 : en piste RENTRER se conduit (inpit), PASSER = repli garage, puis PASSER au garage
    const me = G.qualyRes.find((r) => r.id === 0), qs = Save.quick && Save.quick.last ? Save.quick.last.start | 0 : -1, n = G.qualyRes.length;
    const want = qs > 0 ? Math.min(n, qs) : qs === 0 ? n : Math.round(CFG.race.playerSlot * n / 22) + 1;          // place de départ choisie dans le menu (0 : dernier), sinon au milieu
    return { back, open: !!G.qresOpen, pos: me.pos, want, t: me.t, n, head: document.querySelector('#qrList .qrow.head').textContent };
  });
  say('  sans temps : écran ' + (a.open ? 'ouvert' : 'FERMÉ') + ' · P' + a.pos + '/' + a.n + ' (attendu P' + a.want + ') · « ' + a.head + ' »');
  if (a.back !== 'inpit' && a.back !== 'garage') fail('RENTRER conduit : phase ' + a.back);          // garage si encore dans la voie (A5)          // A5
  if (!a.open || a.t != null && isFinite(a.t) || a.pos !== a.want) fail('PASSER sans temps : ' + JSON.stringify(a));
  const b = await page.evaluate(() => {
    const G = NASDES.Game, W = window.__q; W.begin('gp'); W.auto(); W.reset();
    W.step(200, (Q) => Q.best.has(G.player)); const seg = G.qualy.seg;
    Qualy.finish(G, true); if (G.qualy.phase === 'inpit') Qualy.finish(G, true); if (G.qualy.phase === 'garage') Qualy.finish(G, true); const Q = G.qualy;          // A5
    return { seg, ph: Q && Q.phase, seg2: Q && Q.seg };
  });
  say('  avec un temps en Q1 : la partie se termine (phase ' + b.ph + ')');
  if (b.ph !== 'break' && b.ph !== 'over') fail('PASSER avec un temps : phase ' + b.ph);
  if (b.ph === 'break') { const c = await page.evaluate(() => { const G = NASDES.Game; Qualy.finish(G, true); return { ph: G.qualy && G.qualy.phase, seg: G.qualy && G.qualy.seg }; });          // pendant l'écran : la suite
    if (!((c.ph === 'garage' && c.seg === b.seg + 1) || c.ph === 'over')) fail('PASSER pendant l\'écran : ' + JSON.stringify(c)); }          // qualifié : partie suivante ; éliminé : suite simulée
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

async function partE(br) {
  say('E. En anglais');
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=3&menu=0&lang=en', { storage: SAVE(), timeout: 90000, locale: 'en-US' });
  await page.evaluate(PAGE);
  const r = await page.evaluate(() => {
    if (I18N.lang !== 'en') setLang('en');
    const G = NASDES.Game, W = window.__q; W.begin('stock'); W.auto(); W.reset(); I18N.missing.clear();
    W.step(4); const bar = [...document.querySelectorAll('#qualy > *')].map((e) => e.textContent).join(' | ');
    let end = null; for (let k = 0; k < 10 && end !== 'res'; k++) end = W.step(60);
    const miss = [...I18N.missing].filter((s) => /[À-ÿ]|\b(les|des|pour|tour|partie|manche|pas|sans|temps|premiers)\b/i.test(s));          // textes déjà traduits puis remplis (« 31.9 · P1: through to… ») : pas des oublis
    return { bar, end, miss, res: document.querySelector('#qrList .qrow.head').textContent, seps: [...document.querySelectorAll('#qrList .qsep')].map((e) => e.textContent) };
  });
  say('  bandeau : ' + r.bar + ' · résultats : ' + r.res + ' ' + r.seps.join(', '));
  if (!/Out lap|ROUND 1/.test(r.bar)) fail('anglais : bandeau non traduit');
  if (r.miss.length) fail('anglais : sans traduction : ' + r.miss.slice(0, 8).join(' / '));
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

/* F. départ lancé : sur chaque circuit, pour quatre séries, la voiture posée pour sa séance roule 2,5 s SANS AUCUNE COMMANDE ; elle doit
   rester sur la piste et intacte (avant : posée à 35 % du tour à 60 % de sa vitesse maximale, souvent juste avant un virage : 776 départs
   sur 1 122 finissaient dans le mur ou hors piste faute de réflexe immédiat) */
async function partF(br) {
  say('F. Départ lancé des qualifications : sûr sans réflexe');
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: SAVE({ assist: 0 }), timeout: 90000 });
  const r = await page.evaluate(() => {
    const G = NASDES.Game, out = []; let n = 0;
    for (const id of ['gp', 'kart', 'stock', 'indy']) for (const tr of TRACK_ORDER) {
      if (G.qresOpen) Qualy.go(G);
      G.setMode('quick'); G.trackOverride = tr; G.raceDiscId = id; G.profile.opt.qualy = 1; G.startRace(3); if (G.race.state !== 'qualy') G.beginRace();
      if (G.race.state !== 'qualy' || !G.qualy) continue;
      const p = G.player; p.ctrl = (c) => { c.thr = 0; c.brk = 0; c.steer = 0; }; G.playerCtrl = p.ctrl;
      const d0 = p.dmg || 0; let off = 0; n++;
      for (let i = 0; i < 150; i++) { G.update(1 / 60); if (Math.abs(p.pj.lat || 0) > Track.HW + 0.5 && !Track.inPit(p.pj.s, p.pj.lat) && !G.qualy.pitOut) off++; }          // au stand : sortie conduite (A5), pas un départ lancé
      if (off || ((p.dmg || 0) > d0 && Math.hypot(p.vx, p.vz) > 4)) out.push(id + ':' + Track.id + ' (' + Math.round(Math.hypot(p.vx, p.vz) * 3.6) + ' km/h, ' + (off ? 'hors piste' : 'touché') + ')');
    }
    return { n, out };
  });
  say('  ' + r.n + ' départs lancés sans commande · ' + (r.out.length ? r.out.length + ' hors piste ou touchés' : 'tous restent en piste, intacts'));
  if (!r.n) fail('départ lancé : aucune séance lancée');
  if (r.out.length) fail('départ lancé dangereux : ' + r.out.slice(0, 6).join(' / '));
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

async function partG(br) {
  say('G. Garage, trains de pneus, époques');
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: SAVE(), timeout: 90000 });
  await page.evaluate(PAGE);
  const r = await page.evaluate(() => {
    const G = NASDES.Game, W = window.__q, o = {}, p = G.player; W.begin('gp'); W.auto(); W.reset();
    o.start = G.qualy.phase; o.n = G.tyreSets.length; o.gone = p.gone;
    Qualy.out(G); o.out = G.qualy.phase; o.on = G.tyreSets.filter((s) => s.on).length; o.comp = p.comp;
    W.step(200, (Q) => Q.best.has(p)); G.togglePit(); o.inpit = G.qualy.phase; W.step(180, (Q) => Q.phase === 'garage'); o.back = G.qualy.phase; o.used = G.tyreSets.filter((s) => s.w > 0.005).length; o.ai = [...G.qualy.runs.values()].filter((x) => x.next || x.n > 0).length;
    for (let k = 0; k < 40 && !G.qresOpen; k++) W.step(60);          // jusqu'à 40 min, comme la partie B : avec 12, une séance où le joueur passe en dernière partie n'était pas finie (une fois sur trois)
    o.res = !!G.qresOpen; o.gone2 = p.gone; o.usedEnd = G.tyreSets.filter((s) => s.w > 0.005).length;
    const b = document.querySelector('#qrList [data-st="0"]'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); o.st = [p.comp, p.tire, Trains.of(G, 0)[0].w];
    /* arrêt : le train démonté garde son usure, le suivant vient du stock */
    p.tire = 0.6; G.plan.tyres = 4; G.plan.comp = 1; G.repair(p); o.pit = [p.comp, p.tire, G.tyreSets.filter((s) => s.k === 0 && s.w >= 0.6).length];
    o.era = Epoques.list('gp').map((e) => { Epoques.set('gp', e.id); return [e.id, Weekend.program('gp', 0, 20)[0].f, Weekend.isSprint('gp', 2, 20) ? 1 : 0, Weekend.points('gp', 'race', 1), Weekend.points('gp', 'race', 7)].join(':'); });
    Epoques.set('gp', 'gp22'); return o;
  });
  say('  ' + JSON.stringify(r));
  if (r.start !== 'garage' || !r.gone || r.n !== 15 || r.out !== 'out' || r.on !== 1 || r.comp !== 0) fail('garage : départ ' + JSON.stringify(r));
  if (r.inpit !== 'inpit' || r.back !== 'garage' || r.used !== 1) fail('garage : touche STANDS, rentrée conduite ou usure du train ' + JSON.stringify(r));          // A5
  if (!r.res || r.gone2 || r.usedEnd < 2) fail('garage : fin de séance');
  if (r.st[0] !== 0 || Math.abs(r.st[1] - r.st[2]) > 1e-9) fail('garage : gomme du départ');
  if (r.pit[0] !== 1 || r.pit[1] !== 0 || r.pit[2] < 1) fail('garage : arrêt aux stands ' + r.pit);
  const want = 'gp60:time:0:9:0,gp70:time:0:9:0,gp80:time:0:9:0,gp00:one:0:10:2,gp10:ko:0:25:6,gp18:ko:0:25:6,gp22:ko:1:25:6,gp26:ko:1:25:6';
  if (r.era.join() !== want) fail('époques : ' + r.era.join());
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

(async () => {
  const br = await L.browser();
  try {
    if (!SKIP.includes('A')) await partA(br);
    if (!SKIP.includes('B')) await partB(br);
    if (!SKIP.includes('C')) await partC(br);
    if (!SKIP.includes('D')) await partD(br);
    if (!SKIP.includes('E')) await partE(br);
    if (!SKIP.includes('F')) await partF(br);
    if (!SKIP.includes('G')) await partG(br);
  } catch (e) { fail('exception : ' + (e && e.stack || e)); }
  await br.close(); L.close();
  say(fails ? fails + ' échec(s)' : 'Tout est bon.');
  process.exit(fails ? 1 : 0);
})();
