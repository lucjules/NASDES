#!/usr/bin/env node
'use strict';
/* Banc des règles propres à chaque sport (js/05z-sports.js, docs/REGLES-PAR-SPORT.md).
   A. fiche : toutes les disciplines en ont une, sans clé inconnue.
   B. contresens : panneau, pénalité, voiture remise dans le bon sens, drapeau noir à la 3e fois ; rien en derby ni pour qui roule bien.
   C. foncer dans les autres pendant 45 s : puni en kart, jamais en camion monstre ni en derby.
   D. écrans : pages multifonction, réglages d'atelier, options de course rapide, contrats, gommes, qualifications, résultats.
   Usage : node tools/harness/regles.js [--only=A,B,C,D] */
const L = require('./lib.js');
const arg = process.argv.find((x) => x.startsWith('--only=')), only = arg ? arg.slice(7).split(',') : ['A', 'B', 'C', 'D'];
const STORE = { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, qv: 3 } }) } };
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) bad++; };

/* conduite d'essai dans la page : « normal » (le pilote automatique, vu comme un joueur), « wrong » (à l'envers), « ram » (vise la plus proche devant) */
function drive([id, how, sec, near = 14]) {
  const G = window.NASDES.Game, q = Save.quick.last; q.rules = 'full'; q.wear = 0; q.start = how === 'wrong' ? 0 : 8;
  G.raceDiscId = id; G.trackOverride = DISC[id].tracks[0]; G.startRace(3);
  const p = G.player, ai = (c, d) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, d, G); }; G.playerCtrl = p.ctrl = ai;
  let qualy = false; for (let i = 0; i < 7200 && !(G.race.state === 'green' && !G.race.rolling); i++) { G.update(1 / 60); if (G.race.state === 'qualy') { qualy = true; if (G.qresOpen) Qualy.go(G); } }
  for (let i = 0; i < 60 * (how === 'ram' ? 8 : 4); i++) G.update(1 / 60);
  const prof = p.ai; if (how !== 'normal') p.ai = null;
  G.playerCtrl = p.ctrl = (c, d) => {
    if (how === 'normal') { c.ai = prof; AI.control(c, d, G); c.ai = null; return; }
    const f = {}; let b = null, bd = near;          // cible proche : de loin, le kart coupe le virage et finit dans le mur sans toucher personne
   
    if (how === 'ram') for (const o of G.cars) { if (o === c || o.gone || o.absent || o.out) continue; const ds = Track.wrapDelta(o.pj.s, c.pj.s); if (ds > 0 && ds < bd) { bd = ds; b = o; } }
    if (how === 'ram' && !b) { c.ai = prof; AI.control(c, d, G); c.ai = null; return; }          // personne à portée : il roule normalement jusqu'à sa cible (pied au plancher, un kart sort large et ne rattrape plus personne)
    if (b) { f.x = b.x; f.z = b.z; } else Track.frame(c.pj.s - 14, f);
    const e = normAngle(Math.atan2(f.x - c.x, f.z - c.z) - c.th), cap = how === 'ram' ? 99 : Math.abs(e) > 1 ? 6 : 12;          // demi-tour : il ralentit d'abord, sinon il finit le nez dans le mur
    c.steer = how === 'wrong' && Math.abs(e) > 1 && c.vf > 7 ? 0 : clamp(e * 2, -1, 1); c.thr = c.vf < cap ? 1 : 0; c.brk = c.vf > cap + 3 ? 0.6 : 0;
  };
  let sign = 0, back = 0; const dir = () => Math.cos(p.th - p.pj.th);          // replacé : l'avant passe de l'arrière à l'avant d'une image à l'autre
  for (let i = 0; i < 60 * sec && G.race.state === 'green' && !p.out; i++) { const d0 = dir(); if (how === 'wrong') { p.dmg = 0; for (const z in p.dz) if (typeof p.dz[z] === 'number') p.dz[z] = 0; }          // réparé à chaque image : un choc de face le mettrait hors course avant la fin de l'essai
    G.update(1 / 60); if (d0 < -0.3 && dir() > 0.8) back++; if (document.querySelector('#wrongWay.on')) sign++; }
  const r = { sign: sign / 60, back, qualy, dsq: p.dsq || '', pens: G.penLog.filter((e) => e.id === p.id).map((e) => e.why) };
  for (let i = 0; i < 400; i++) G.update(1 / 60);
  r.title = document.getElementById('resTitle').textContent; return r;
}
/* écrans d'une discipline */
function screens(id) {
  const G = window.NASDES.Game, tx = (s) => { const e = document.querySelector(s); return e ? e.textContent : ''; }, q = Save.quick.last, S = SPORTS[id];
  q.rules = 'full'; q.cat = CATEGORIES.find((k) => k.disc === id).id; q.track = DISC[id].tracks[0]; G.showQuick('race'); G.qAdv = true; G.qView = 'opt'; G.renderQuick();
  const opt = tx('#quick'); G.hideQuick();
  G.raceDiscId = id; G.trackOverride = DISC[id].tracks[0]; G.profile.opt.qualy = 1; G.startRace(3); if (G.race.state === 'grid') G.beginRace();
  const qualy = G.race.state === 'qualy'; G.profile.opt.qualy = 0;
  { G.trackOverride = DISC[id].tracks[0]; G.raceDiscId = id; G.startRace(3); for (let i = 0; i < 7200 && G.race.state !== 'green'; i++) G.update(1 / 60); }
  MFD.toggle(G); const tabs = document.querySelectorAll('#mfd .tab').length; const names = [...document.querySelectorAll('#mfd .tab')].map((e) => e.textContent).join(' '); let mfd = ''; for (let i = 0; i < tabs; i++) { mfd += tx('#mfd') + ' '; MFD.nav(G, 'next'); } MFD.close(G);
  G.showSetup(); const su = document.querySelectorAll('#suRows .stp').length, wing = /Appui/.test(tx('#suRows')); G.closeSetup();
  const sp = new Set(); for (let k = 1; k < 80; k++) for (const o of pickSponsors(k % 9 + 1, mulberry32(k), { lap: 30, speed: 50, disc: id, field: DISC[id].field })) sp.add(o.id + (o.id === 'pass' ? o.target : ''));
  G.resTable(); return { opt, qualy, tabs, names, mfd, su, wing, sp: [...sp], tyre: Tyres.info(1).name, head: tx('#resList .rhead'), S: { quali: S.quali, laps: S.laps, chrono: S.chrono, stops: S.stops, df: S.setup.includes('df'), n: S.setup.length, obj: S.obj }, field: G.cars.filter((c) => !c.absent).length };
}
(async () => {
  const br = await L.browser();
  const session = async (fn) => { const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=3', STORE); await fn(page); ok(!errs.length, 'aucune erreur dans la page' + (errs.length ? ' : ' + errs[0] : '')); await ctx.close(); };
  const jobs = [];
  if (only.includes('A')) jobs.push(() => session(async (page) => {
    const r = await page.evaluate(() => ({ no: DISCIPLINES.filter((D) => !SPORTS[D.id]).map((D) => D.id), key: Object.keys(SPORTS).filter((k) => !DISC[k] || Object.keys(SPORTS[k]).some((x) => !(x in SPORT_BASE))), su: Object.keys(SPORTS).filter((k) => SPORTS[k].setup.some((s) => !SETUP_DEF.some((d) => d.key === s)) || SPORTS[k].obj.some((o) => !OBJ[o])) }));
    ok(!r.no.length, 'A. une fiche par discipline ' + r.no); ok(!r.key.length, 'A. aucune clé inconnue ' + r.key); ok(!r.su.length, 'A. réglages et contrats connus ' + r.su);
    const f = await page.evaluate(() => { const G = window.NASDES.Game, o = {}, S = Object.assign({}, G.profile.setup); const at = (id) => { const D = G.curDisc; G.curDisc = DISC[id]; Object.assign(G.profile.setup, { df: 5, press: 0, camber: 0, bal: 0, stiff: 0, bias: 0, gear: 0 }); const e = G.setupEffects(); G.curDisc = D; return e.v; }; for (const id of ['gp', 'gt', 'tour', 'kart']) o[id] = at(id); Object.assign(G.profile.setup, S); return { o, cap: Object.keys(SPORTS).filter((k) => ['df', 'press', 'camber', 'bias', 'gear'].some((x) => SPORTS[k].fx[x] > 1)) }; });
    ok(f.o.gp < f.o.gt && f.o.gt < f.o.tour && f.o.kart === 0, 'A. +5 d\'appui en km/h : ' + Object.keys(f.o).map((k) => k + ' ' + f.o[k].toFixed(1)).join(', ')); ok(!f.cap.length, 'A. aucun réglage plus fort que la référence de l\'anti-triche ' + f.cap);
  }));
  if (only.includes('B')) jobs.push(() => session(async (page) => {
    for (const id of ['kart', 'monster']) {
      const r = await page.evaluate(drive, [id, 'wrong', 60]);
      ok(r.sign > 5 && r.pens.includes('wrong') && r.back >= 1, `B. ${id} à contresens : panneau ${r.sign.toFixed(0)} s, ${r.pens.filter((x) => x === 'wrong').length} pénalité(s), replacé ${r.back} fois`);
      if (id === 'kart') ok(r.dsq === 'flag' && r.title === 'DISQUALIFIÉ', 'B. kart : 3e fois, « ' + r.title + ' »');
    }
    const d = await page.evaluate(drive, ['derby', 'wrong', 20]); ok(!d.sign && !d.pens.length, 'B. derby : pas de sens de marche');
    for (const id of ['gt', 'rx']) { const r = await page.evaluate(drive, [id, 'normal', 60]); ok(!r.sign && !r.back && !r.dsq, `B. ${id} dans le bon sens : ni panneau ni sanction`); }
  }));
  if (only.includes('C')) jobs.push(() => session(async (page) => {
    let k; for (const near of [14, 8, 25]) { k = await page.evaluate(drive, ['kart', 'ram', 45, near]); if (k.pens.length) break; }          // selon la course, il peut ne toucher personne : trois essais
    ok(k.pens.length > 0, 'C. kart en bélier : ' + (k.pens.join(' ') || 'rien'));
    for (const id of ['monster', 'derby']) { const r = await page.evaluate(drive, [id, 'ram', 30]); ok(!r.pens.length && !r.dsq, `C. ${id} en bélier : ${r.pens.join(' ') || 'aucune pénalité'}`); }
  }));
  if (only.includes('D')) for (const ids of [['kart', 'mower', 'monster', 'derby', 'drift'], ['gt', 'stock', 'sprint', 'rx']]) jobs.push(() => session(async (page) => {
    for (const id of ids) {
      const r = await page.evaluate(screens, id), S = r.S, no = S.stops === 'none', e = [];
      if (r.qualy !== S.quali) e.push('qualifications ' + r.qualy); if (r.wing !== S.df || r.su < S.n) e.push(`réglages ${r.su}, appui ${r.wing}`);
      if (S.stops !== 'plan' && /[12] arrêts?/.test(r.mfd)) e.push('plan d\'arrêts'); if (no && /Stratégie|Moteur/.test(r.names)) e.push('page Stratégie ou Moteur');
      if (/Arrêt obligatoire/.test(r.opt) === no) e.push('option « Arrêt obligatoire »'); if (/Place de départ/.test(r.opt) !== (S.laps && id !== 'drift')) e.push('option « Place de départ »');
      const ban = r.sp.filter((o) => S.obj.includes(o.replace(/\d+$/, ''))); if (ban.length) e.push('contrats ' + ban); const ps = Math.max(0, ...r.sp.filter((o) => /^pass/.test(o)).map((o) => +o.slice(4))); if (ps > r.field - 2) e.push(`doubler ${ps} voitures sur ${r.field}`);
      if (/Meilleur tour/.test(r.head) !== S.chrono) e.push('colonne « Meilleur tour »'); if ((r.tyre === 'Slicks') !== ['kart', 'gt', 'stock'].includes(id)) e.push('gomme « ' + r.tyre + ' »');
      ok(!e.length, `D. ${id} : ${r.tabs} pages, ${r.su} réglages, ${r.tyre}` + (e.length ? ' · ' + e.join(' ; ') : ''));
    }
  }));
  await Promise.all(jobs.map((j) => j())); await br.close(); L.close();
  console.log(bad ? bad + ' échec(s)' : 'Tout est bon'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
