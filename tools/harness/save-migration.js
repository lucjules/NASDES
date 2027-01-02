#!/usr/bin/env node
'use strict';
/* Banc de migration de sauvegarde (refonte R0) : chaque sauvegarde de test (v3, tools/harness/fixtures/saves-v3) est chargée
   par la version actuelle du jeu. Vérifie :
   1. aucune erreur de page, aucune note de sauvegarde abîmée ;
   2. sans perte : la sauvegarde convertie, une fois retirés les blocs neufs (v, careers[].dc, careers[].wk, garage), est IDENTIQUE à la v3 nettoyée
      par l'ancienne version (champ par champ) ;
   3. la copie brute de la v3 est gardée sous la clé « .v3 » ;
   4. idempotence : exporter puis réimporter la sauvegarde convertie redonne exactement la même (v4 en R0, v5 depuis R5 :
      propriétaire, manager, argent, dette, réputation, salaire, contrat et écurie des carrières sont convertis exprès ; v6 depuis R6 : les
      emplacements d'histoire disparaissent, leurs carrières gardent le récit dans c.rc) ;
   5. les blocs neufs sont remplis (dc.team = team, legacy.owner / mgr / story selon la carrière).
   La référence « v3 nettoyée » est produite par l'ANCIENNE version (elle arrondit et complète certains champs à la lecture) :
     OVALIA_ROOT=/copie/v3 node tools/harness/save-migration.js --mkref     (écrit <dir>/ref/<nom>.json)
   Puis, avec la version actuelle : node tools/harness/save-migration.js [--dir=…]   Code de sortie 1 au moindre écart. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const dir = arg('dir', path.join(__dirname, 'fixtures', 'saves-v3')), KEY = 'ovalia.save.v3', mkref = process.argv.includes('--mkref');
const diff = (a, b, p, out) => {
  if (out.length > 8) return out;
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || (a === null) !== (b === null)) { out.push(p + ' : ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); return out; }
  if (a && typeof a === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, out); return out; }
  if (!Object.is(a, b)) out.push(p + ' : ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b));
  return out;
};
(async () => {
  const br = await L.browser(); let bad = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { [KEY]: raw }, defauts: true });
    if (mkref) {
      const ref = await page.evaluate(() => JSON.parse(Save.exportText()).data);
      fs.mkdirSync(path.join(dir, 'ref'), { recursive: true }); fs.writeFileSync(path.join(dir, 'ref', f), JSON.stringify(ref));
      console.log(f, 'référence écrite', errs.length ? '· erreurs : ' + errs.slice(0, 2).join(' ; ') : ''); await ctx.close(); continue;
    }
    const v3ref = JSON.parse(fs.readFileSync(path.join(dir, 'ref', f), 'utf8'));
    const r = await page.evaluate((k) => {
      const ex = JSON.parse(Save.exportText()).data, bak = localStorage.getItem(k + '.v3');
      const re = Save.importText(Save.exportText()), ex2 = JSON.parse(Save.exportText()).data;
      return { ex, bak, re, ex2, V: Save.SAVE_V, note: typeof Save.note === 'function' ? Save.note() : '', bases: TEAMS.map((t) => t.base), marques: MARQUES.map((m) => m.n) };
    }, KEY);
    const pb = [];
    if (errs.length) pb.push('erreurs de page : ' + errs.slice(0, 2).join(' ; '));
    if (r.ex.v !== r.V) pb.push('version ' + r.ex.v + ' (attendu ' + r.V + ')');
    if (r.bak !== raw) pb.push('copie .v3 absente ou différente');
    if (!r.re.ok) pb.push('réimport refusé : ' + r.re.error);
    pb.push(...diff(r.ex, r.ex2, 'idempotence', []));
    const strip = JSON.parse(JSON.stringify(r.ex)); delete strip.garage; strip.v = 3; for (const c of strip.careers) { delete c.dc; delete c.wk; delete c.rc; delete c.rr; delete c.aidsV; delete c.calV; delete c.calC; delete c.calS; delete c.calG; delete c.ecoV; delete c.prio; delete c.deleg; delete c.jr; delete c.past; delete c.inv; }          // R4 : week-end en cours (wk), R6 : récit (rc), R7 : résultats des manches (rr), aides d'histoire remises (aidsV), calendrier varié (calV), échelle de l'argent et priorité (ecoV, prio), gestion confiée (deleg), blocs neufs
    /* options ajoutées depuis la référence (R1 : tour, écarts ; R3 : radio) : valeurs par défaut, absentes de la v3 */
    for (const k of Object.keys(strip.opt || {})) if (v3ref.opt && !(k in v3ref.opt)) delete strip.opt[k];
    /* R5 : les carrières (hors histoire) deviennent des carrières de pilote ; ces champs changent exprès (vérifiés par tools/harness/pilote.js) */
    const CONV = ['owner', 'mgr', 'money', 'debt', 'rep', 'salary', 'contractLeft', 'team'], ref = JSON.parse(JSON.stringify(v3ref));
    for (const [i, c] of strip.careers.entries()) if (c.started) for (const k of CONV) { delete c[k]; if (ref.careers && ref.careers[i]) delete ref.careers[i][k]; }
    /* argent façon F1 25 (docs/ARGENT.md) : la prime du sponsor passe à la nouvelle échelle, jamais en dessous de l'ancienne */
    for (const [i, c] of strip.careers.entries()) { const a = c.contract, b = ref.careers && ref.careers[i] && ref.careers[i].contract; if (a && b && a.reward !== b.reward) { if (!(a.reward > b.reward && a.reward < b.reward * 40)) pb.push('prime du sponsor mal convertie : ' + b.reward + ' → ' + a.reward); delete a.reward; delete b.reward; } }
    /* sponsors (docs/SPONSORS.md) : l'ancienne marque du contrat est remplacée par une marque de la nouvelle liste ; tout autre nom reste une différence */
    for (const [i, c] of strip.careers.entries()) { const b = ref.careers && ref.careers[i] && ref.careers[i].contract; if (c.contract && b && !r.marques.includes(b.brand) && r.marques.includes(c.contract.brand)) b.brand = c.contract.brand; }
    /* R6 : plus d'emplacements d'histoire ; leurs carrières deviennent des carrières de pilote avec récit (vérifié par tools/harness/recit.js) */
    delete strip.stories; delete ref.stories; for (const c of ref.careers || []) { delete c.storySlot; delete c.storyKey; }
    /* R11 : gants (glv, gst) ajoutés à la livrée, à leur valeur par défaut, absents de la v3 ; une autre valeur reste une différence */
    const P11 = { glv: -1, gst: 0 }, sp = strip.meta && strip.meta.paint, rp = ref.meta && ref.meta.paint;
    if (sp) for (const [k, d] of Object.entries(P11)) if (!(rp && k in rp) && sp[k] === d) delete sp[k];
    /* chantier 1 : volumes en pourcentage (curseurs) ; l'ancien cran 0 à 3 devient 0, 30, 60 ou 100 % */
    { const VO = ['vol', 'veng', 'vfx', 'vmus', 'vvoice'], ro = ref.opt || {}; for (const k of VO) if (strip.opt && k in strip.opt && k in ro && typeof ro[k] === 'number' && ro[k] <= 3 && strip.opt[k] === [0, 30, 60, 100][ro[k]]) ro[k] = strip.opt[k]; if (strip.opt) delete strip.opt.vv; }
    /* chantier 8 : développement par catégorie (13i-dev.js) : fiabilité, projets, usine, règlement sont des blocs neufs de c.rd */
    for (const cs of (strip.careers || [])) if (cs && cs.rd) for (const k of ['rel', 'proj', 'fac', 'reg']) delete cs.rd[k];
    /* les jours et la monnaie unique (docs/CARRIERE.md) : jour de la saison (t) et installations (perso), neufs ; points et budget de R&D, innovations de la saison disparaissent */
    for (const [i, c] of (strip.careers || []).entries()) { const b = (ref.careers || [])[i] || {}; if (c.started && !(c.t && c.t.s === c.season)) pb.push('jour de la saison absent'); delete c.t; if (c.perso === null) delete c.perso; delete b.techSp; if (b.rd) { delete b.rd.pts; delete b.rd.budget; } }
    /* voix enregistrées : les commentateurs sur « Texte » (l'ancien réglage de départ) passent une fois sur « Texte + voix » ; « Coupés » reste coupé */
    { const ro = ref.opt || {}; if (strip.opt && ro.cast === 1 && ro.cv == null && strip.opt.cast === 2) ro.cast = 2; }
    /* chantier 4 : « Très haut » s'insère avant Hyper (échelle qv 3 → 4) : Hyper 5 → 6, Hyper Max 6 → 7 */
    { const ro = ref.opt || {}; if (strip.opt && ro.qv === 3 && strip.opt.qv === 4) { ro.qv = 4; for (const k of ['quality', 'autoLv', 'autoTop']) if (typeof ro[k] === 'number' && ro[k] >= 5) ro[k]++; } }
    /* écran de course (docs/ECRAN.md) : un seul classement, schéma des dégâts après un choc seulement ; les sept réglages fins du DRS ont disparu */
    { const ro = ref.opt || {}, so = strip.opt || {}; if (ro.relative === 1 && so.relative === 0) ro.relative = 0; if (ro.carmap === 2 && so.carmap === 1) ro.carmap = 1; for (const k of ['drsGap', 'drsLap', 'drsZones', 'drsMin', 'drsK', 'drsRain', 'drsCat']) delete ro[k]; }
    /* audit 8, lot 0 : feux réalistes (startLock 1) posés une fois pour toutes les sauvegardes (12-save.js, startV) */
    if (strip.opt && strip.opt.startLock === 1 && ref.opt && ref.opt.startLock !== 1) ref.opt.startLock = 1;
    /* audit 8, lot A2 : option « voitures identiques » de la course rapide (same), neuve, à sa valeur par défaut */
    for (const q of [strip.quick && strip.quick.last].concat(((strip.quick && strip.quick.favs) || []).map((f) => f.cfg))) if (q && q.same === 0) delete q.same;
    /* audit 8, lot G : écuries renommées (meta.teams), écurie et voiture choisies en course rapide (tm, seat), écurie du pilote-patron (boss) :
       neufs, à leur valeur par défaut ; une autre valeur reste une différence */
    if (strip.meta && strip.meta.teams && !Object.keys(strip.meta.teams).length) delete strip.meta.teams;
    /* menu rapide : avis « Nouvelles commandes » déjà montré (meta.cmd), neuf */
    if (strip.meta && !(ref.meta && 'cmd' in ref.meta)) delete strip.meta.cmd;
    /* cet avis enregistre la partie : la date de la dernière partie (played) avance ; elle ne doit jamais reculer */
    for (const [i, c] of (strip.careers || []).entries()) { const b = (ref.careers || [])[i]; if (b && c.played > b.played) c.played = b.played; }
    /* refonte, lot 5 : modèle de voiture choisi par catégorie (meta.mdl), neuf, vide au départ */
    if (strip.meta && strip.meta.kit && !Object.keys(strip.meta.kit).length) delete strip.meta.kit;          // casques achetés en carrière
    if (strip.meta && strip.meta.mdl && !Object.keys(strip.meta.mdl).length) delete strip.meta.mdl;
    /* refonte 1.5 : voitures secrètes trouvées (meta.sec), kit de carrosserie et fumée de la livrée, à leur valeur de départ */
    if (strip.meta && strip.meta.sec && !Object.keys(strip.meta.sec).length) delete strip.meta.sec;
    if (sp) for (const k of ['kit', 'smk']) if (!(rp && k in rp) && sp[k] === 0) delete sp[k];
    /* refonte, lot 5 : tourisme et poids lourds, deux catégories neuves ouvertes à tous dès le départ */
    { const u = strip.meta && strip.meta.unlock, ru = (ref.meta && ref.meta.unlock && ref.meta.unlock.cats) || []; if (u && u.cats) u.cats = u.cats.filter((k) => ru.includes(k) || (k !== 'tour' && k !== 'heavy')); }
    for (const q of [strip.quick && strip.quick.last].concat(((strip.quick && strip.quick.favs) || []).map((f) => f.cfg))) if (q) { if (q.tm === 0) delete q.tm; if (q.seat === 1) delete q.seat; }
    for (const c of (strip.careers || [])) if (c && c.boss === null) delete c.boss;
    /* audit 8, lot A3 : 7 → 11 écuries ; les forces des 7 premières sont gardées telles quelles, les nouvelles partent de leur force de base */
    for (const [i, c] of (strip.careers || []).entries()) { const rc = ref.careers && ref.careers[i]; if (c && rc && Array.isArray(c.tr) && Array.isArray(rc.tr) && c.tr.length > rc.tr.length && rc.tr.every((x, k) => x === c.tr[k]) && c.tr.slice(rc.tr.length).every((x, k) => x === r.bases[rc.tr.length + k])) c.tr = c.tr.slice(0, rc.tr.length); }
    /* finitions, lot 1 : l'école et ses licences ont disparu de la carrière */
    for (const c of ref.careers || []) { delete c.lessons; delete c.lic; }
    /* audit 8, lot J : blocs neufs de l'intersaison, à leur valeur de départ (garages par écurie, générations, comptes de la saison,
       agent ; génération de la course rapide) ; une autre valeur reste une différence */
    { const J0 = { garages: {}, cgen: {}, fin: null, finPrev: null, agent: 0 }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      for (const [i, c] of (strip.careers || []).entries()) { const rc = (ref.careers || [])[i] || {}; if (c) for (const [k, d] of Object.entries(J0)) if (!(k in rc) && same(c[k], d)) delete c[k]; }
      for (const q of [strip.quick && strip.quick.last].concat(((strip.quick && strip.quick.favs) || []).map((f) => f.cfg))) if (q && q.cgen === 0) delete q.cgen; }
    /* 31 déc. 2026 : champs neufs, à leur valeur de départ (réglage de chaque médaille, aide au freinage, tours de contre-la-montre,
       version de l'arrêt obligatoire, cote des fans réunie, crise) ; une autre valeur reste une différence */
    { const neuf = (o, r0, D) => { if (o) for (const [k, d] of Object.entries(D)) if (!(r0 && k in r0) && JSON.stringify(o[k]) === JSON.stringify(d)) delete o[k]; };
      neuf(strip.meta, ref.meta, { medalCfg: {} }); neuf(strip.quick, ref.quick, { cars: {}, rec: [], best: {}, ttOld: {}, cv: 2 }); neuf(strip.quick && strip.quick.last, ref.quick && ref.quick.last, { brakeA: -1, ttLaps: 5, mstopV: 1 });
      for (const f0 of (strip.quick && strip.quick.favs) || []) neuf(f0.cfg, null, { brakeA: -1, ttLaps: 5, mstopV: 1 });
      for (const [i, c] of (strip.careers || []).entries()) { const rc = (ref.careers || [])[i] || {}; neuf(c, rc, { fansV: 2, fanTier: 0, crisis: 0, crisisYears: 0, bankruptions: 0, repPen: { n: 0, last: null }, postHist: [], souvS: 0, souv: '', ageCarry: 0, prepN: null, postLast: null, ballast: {} }); neuf(c && c.aids, rc.aids, { brakeA: -1 }); } }
    /* la v3 de référence : la même sauvegarde lue puis exportée par l'ancienne version */
    /* refonte 1.3 : la pluie « variable » devient le réglage d'origine, une seule fois (docs/CIEL.md) */
    if (strip.quick && ref.quick && ref.quick.wxV == null) { if (strip.quick.wxV !== 1 || strip.quick.last.weather !== (ref.quick.last.weather || 1)) pb.push('météo d\'origine pas passée à Variable'); delete strip.quick.wxV; ref.quick.last.weather = strip.quick.last.weather; }
    /* v7 (docs/SAUVEGARDE.md) : palmarès des carrières arrêtées (vide), niveau de joueur, étoiles et comptes par catégorie, calculés sur ce qui a été joué ;
       et l'avis « une nouvelle carrière se prépare » en tête de la boîte de chaque carrière */
    { const m = strip.meta, c = m.cnt, w = Object.values(m.medals || {}).reduce((a, b) => a + b, 0); if (!Array.isArray(strip.hall) || strip.hall.length) pb.push('palmarès pas vide'); delete strip.hall;
      if (m.lv !== Math.round(c.races * 40 + c.wins * 30 + Object.keys(m.ach).length * 25 + w * 15)) pb.push('niveau de joueur faux : ' + m.lv); if (!m.et || m.et.d !== 0 || m.et.t < w) pb.push('étoiles fausses'); for (const k in m.cs) if (m.cs[k].races && !(m.ct[k] && m.ct[k][0] >= m.cs[k].races && m.ct[k][1] >= m.cs[k].wins)) pb.push('comptes de ' + k + ' faux'); delete m.lv; delete m.et; delete m.ct;
      for (const [i, q] of strip.careers.entries()) { if (q.rt) pb.push('ancienne carrière avec une route'); const b = (ref.careers || [])[i] || {}; if (q.inbox && q.inbox[0] && q.inbox[0].subj === 'Une nouvelle carrière se prépare') { q.inbox.shift(); if (b.inbox && b.inbox.length === 40) b.inbox.pop(); } else if (q.inbox) pb.push('fin des carrières pas annoncée'); } }
    pb.push(...diff(strip, ref, 'sans perte', []));
    for (const [i, c] of r.ex.careers.entries()) {
      const dc = c.dc, o = (v3ref.careers || [])[i] || c; if (!dc) { pb.push('carrière sans dc'); continue; }
      if (dc.team !== c.team) pb.push('dc.team ' + dc.team + ' ≠ team ' + c.team);
      if (!!dc.legacy.owner !== !!o.owner) pb.push('legacy.owner faux');
      if (dc.legacy.mgr !== !!o.mgr) pb.push('legacy.mgr faux');
      if (dc.legacy.story !== (o.storySlot || '')) pb.push('legacy.story faux');
      if (o.storyKey && !c.rc) pb.push('carrière d\'histoire sans récit');
    }
    const c0 = r.ex.careers[0];
    console.log(f.padEnd(15), pb.length ? 'ÉCHEC\n    ' + pb.join('\n    ') : 'ok', '·', r.ex.careers.length, 'carrière(s)', c0 ? '· dc ' + JSON.stringify({ team: c0.dc.team, years: c0.dc.years, recog: c0.dc.recog[c0.dc.team], legacy: c0.dc.legacy }) : '');
    if (pb.length) bad++;
    await ctx.close();
  }
  await br.close(); console.log(bad ? bad + ' sauvegarde(s) en échec' : 'toutes les sauvegardes passent'); process.exit(bad ? 1 : 0);
})();
