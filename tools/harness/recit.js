'use strict';
/* Banc du récit de carrière (refonte R6, js/13h-recit.js) : l'histoire fondue dans la carrière de pilote.
   A. Carrières de karting simulées par le jeu (QG, séances et course simulées, fin de saison, offres), les réponses tirées au sort
      (Hist.auto) ; dans trois d'entre elles, le pacte de la finale du Régional est rompu (dépassement de Téo forcé), dans une autre il est accepté sur la grille puis tenu : chaque scène de l'acte 1 (prologue, Coupe du club, Régional, coupe sur glace, National, rebond, gala) doit
      apparaître au moins une fois sur l'ensemble des carrières ; la file du récit se vide ; le récit passe la sauvegarde sans changer.
   B. Migration : les histoires en cours (fixtures/saves-v5-histoire, écrites par la version R5, et saves-v3/v4 histoire.json)
      deviennent des carrières ; drapeaux des choix, scènes vues, relations, licence et réputation gardés ; plus d'emplacement d'histoire.
   C. Jalons dans une autre catégorie (GT) : première victoire, premier podium, titre, mauvaise passe, coéquipier, transfert.
   D. Accueil : la porte CARRIÈRE remplace HISTOIRE, plus de hub Histoire, Entrée reprend la carrière (FR et EN).
   E. Voie Vitesse : le chapitre suit la catégorie courue (Formule régionale, Formule Espoirs, Grand Prix) ; un récit déjà dans la saison
      électrique la continue après passage par la sauvegarde, puis va au Grand Prix ; toutes les scènes de la saison jouées une fois.
   Usage : node tools/harness/recit.js [--skip=A,B,C,D,E] [--out=journal.txt] */
const fs = require('fs'), path = require('path');
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const SKIP = arg('skip', '').split(','), OUT = arg('out', ''), KEY = 'ovalia.save.v3', FIX = path.join(__dirname, 'fixtures');
let fails = 0; const log = []; const say = (m) => { console.log(m); log.push(m); }; const fail = (m) => { fails++; say('  ÉCHEC : ' + m); };
const SAVE0 = { [KEY]: JSON.stringify({ v: 3, meta: { tuto: 1 } }) };
const ACT1 = ['pro_a', 'pro_b', 'pro_c', 's1_new', 's1_lic', 's1_dinner', 's1_fam', 's2_new', 's2_lic', 's2_night', 's2_pact', 's2_grid', 's2_pact_ok', 's2_pact_ko',
  'ice_offer', 'ice_new', 's3_new', 's3_night', 's3_lic', 's3_help', 's3_letters', 's3_stands', 'reb', 'gala'];

/* une carrière simulée dans la page : saisons jouées par le jeu, réponses tirées au sort ; pick(cr) choisit une offre (index ou -1) */
function simCareer(o) {
  const G = NASDES.Game, H = NASDES.Hist, out = { log: [], errs: [], qmax: 0 };
  const c0 = Career.start(1, o.seed, { cat: o.cat, skill: o.skill || 50, seasonLen: 0, raceLen: 0 }); G.root.career = c0; G.linkCareer();
  const cr = G.career, rng = mulberry32(o.seed ^ 0x2f), seenGrid = {};
  H.auto = mulberry32(o.seed);
  if (o.thinkPact) { const ap = H.autoPlay; H.autoPlay = function (st, s, r) { return ap.call(this, st, s, s.id === 's2_pact' ? () => 0.99 : s.id === 's2_grid' ? () => 0 : r); }; }          // « Je réfléchis », puis « D'accord » sur la grille : le pacte tenu (s2_grid, s2_pact_ok, s3_help) ne dépend plus du tirage
  if (o.breakPact) { const rr = G.recitRace; G.recitRace = function () { rr.call(this); if (this._hPact) { this._hPact.broke = true; out.broke = 1; } }; }          // le joueur dépasse Téo avant le dernier tour (une course simulée ne le fait jamais)
  const hub = () => { G.enterHub(); out.qmax = Math.max(out.qmax, cr.rc ? cr.rc.q.length : 0); };
  let guard = 0;
  while (cr.season <= o.seasons && guard++ < 400) {
    try {
      hub(); if (cr.summary) { G.hideSeason(); continue; }
      cr.coach.form = o.form.map((f) => Math.min(1, Math.max(0.05, f + (rng() - 0.5) * 0.2)));
      const P = Weekend.prog(cr), main = Weekend.mainIdx(P);
      Weekend.simUpTo(G, main); G.startRace(G.raceSeed()); G.race.state = 'menu';          // comme « Simuler » au QG : séances, scènes de grille, course simulée
      G.recitPlayDue('grid', cr.round + 1, () => G.wkSimRace());
      document.getElementById('results').classList.remove('on');
      if (cr.summary) {
        const sm = cr.summary, st = cr.rc;
        out.log.push('S' + sm.season + ' ' + cr.cat + ' P' + sm.rank + (st ? ' [' + (st.hist.length ? st.hist[st.hist.length - 1].k + (st.hist[st.hist.length - 1].ok ? ' réussie' : ' manquée') : '—') + ']' : ''));
        hub(); G.hideSeason(); hub();
        const pick = o.pick(cr);
        if (pick >= 0) { const of = cr.offers[pick]; Meta.acceptOffer(cr, pick); out.log[out.log.length - 1] += ' → ' + (of.cat || cr.cat); } else cr.offers = [];
      }
    } catch (e) { out.errs.push(String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); break; }
  }
  try { hub(); } catch (e) { out.errs.push(String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  H.auto = null;
  const st = cr.rc || {};
  Object.assign(out, { seen: Object.keys(st.seen || {}), flags: Object.keys(st.flags || {}), q: (st.q || []).slice(), path: st.path, lic: st.lic, rep: st.rep, rel: st.rel, cat: cr.cat });
  const a = Save.sanitize({ career: JSON.parse(JSON.stringify(cr)) }).career, b = Save.sanitize({ career: JSON.parse(JSON.stringify(a)) }).career;
  out.saved = !!a.rc && JSON.stringify(a.rc) === JSON.stringify(b.rc) && JSON.stringify(a.rc.flags) === JSON.stringify(st.flags) && JSON.stringify(a.rc.seen) === JSON.stringify(st.seen);
  return out;
}

async function partA(br) {
  say('A. Carrières de karting simulées : chaque scène de l\'acte 1 au moins une fois');
  const seen = {}, runs = [];
  /* fort : monte dès la fin du National ; moyen ; faible (saisons manquées → rebond) ; voie choisie : vitesse ou ovale */
  const CFG = [['fort V', 11, [1, 1, 1], 'freg'], ['fort O', 12, [1, 0.95, 1], 'late'], ['moyen', 13, [0.7, 0.65, 0.7], 'freg'], ['moyen 2', 14, [0.75, 0.7, 0.7], 'late'],
    ['faible', 15, [0.25, 0.3, 0.25], 'freg'], ['faible 2', 16, [0.35, 0.3, 0.35], 'late']];
  for (const [name, seed, form, up] of CFG) {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 }); await L.estimeSolo(page);
    const r = await page.evaluate(([fn, o]) => { const f = new Function('return ' + fn)(); o.pick = (cr) => { const d = Pilote.dcOf(cr); let i = cr.rc && cr.rc.flags.d_s3 ? cr.offers.findIndex((x) => x.cat === o.up) : -1; if (i < 0) i = cr.offers.findIndex((x) => x.renew); if (i < 0 && d.years <= 0) i = cr.offers.findIndex((x) => !x.cat || x.cat === cr.cat); if (i < 0 && d.years <= 0) i = 0; return i; }; return f(o); },
      [simCareer.toString(), { seed: 900 + seed, cat: 'kart', seasons: name.startsWith('faible') ? 6 : 4, form, up, breakPact: / O| 2/.test(name), thinkPact: name === 'faible' }]);
    runs.push(r);
    for (const id of r.seen) seen[id.split(':')[0]] = (seen[id.split(':')[0]] || 0) + 1;
    say('  ' + name.padEnd(9) + r.log.join(' · ') + ' · voie ' + (r.path || '—') + ' · licence ' + r.lic + ' · réputation ' + r.rep + ' · ' + r.seen.length + ' scènes' + (r.broke ? ' · pacte rompu en finale' : ''));
    if (r.errs.length) fail(name + ' : ' + r.errs[0]);
    if (errs.length) fail(name + ' : erreurs de page ' + errs.slice(0, 2).join(' / '));
    if (r.q.length) fail(name + ' : file du récit non vidée (' + r.q.join(',') + ')');
    if (!r.saved) fail(name + ' : récit changé par la sauvegarde');
    await ctx.close();
  }
  const miss = ACT1.filter((id) => !seen[id]);
  say('  acte 1 : ' + (ACT1.length - miss.length) + ' / ' + ACT1.length + ' scènes vues' + (miss.length ? ' · manquent ' + miss.join(', ') : '') + ' · voies : ' + [...new Set(runs.map((r) => r.path).filter(Boolean))].join(', '));
  for (const id of miss) fail('scène de l\'acte 1 jamais jouée : ' + id);
}

async function partB(br) {
  say('B. Migration : histoires en cours → carrières, choix gardés');
  const files = fs.readdirSync(path.join(FIX, 'saves-v5-histoire')).filter((f) => f.endsWith('.json')).sort().map((f) => ['saves-v5-histoire', f]).concat([['saves-v3', 'histoire.json'], ['saves-v4', 'histoire.json']]);
  for (const [dir, f] of files) {
    const raw = fs.readFileSync(path.join(FIX, dir, f), 'utf8'), d0 = JSON.parse(raw), st0 = (d0.stories || [])[0];
    const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { [KEY]: raw } });
    const r = await page.evaluate((sid) => {
      const ex = JSON.parse(Save.exportText()).data, c = ex.careers.find((x) => x.dc && x.dc.legacy && x.dc.legacy.story === sid);
      const out = { v: ex.v, stories: (ex.stories || []).length, n: ex.careers.length, story: ex.careers.some((x) => x.storyKey || x.storySlot), c: c ? { id: c.id, cat: c.cat, season: c.season, round: c.round, rc: c.rc, name: c.driver && c.driver.name, cur: ex.cur === c.id } : null, errs: [] };
      if (c) {
        const G = NASDES.Game; NASDES.Hist.auto = mulberry32(3);
        try { G.openCareerId(c.id); out.stage = G.career.rc.stage; out.q = G.career.rc.q.slice(); out.seenAfter = Object.keys(G.career.rc.seen).length; out.hub = !!G.hubOpen; } catch (e) { out.errs.push(String(e.stack).split('\n').slice(0, 3).join(' | ')); }
        NASDES.Hist.auto = null;
      }
      return out;
    }, st0 ? st0.id : '');
    const pb = [];
    if (errs.length) pb.push('erreurs de page : ' + errs.slice(0, 2).join(' ; '));
    if (r.errs.length) pb.push(r.errs[0]);
    if (r.stories) pb.push('emplacements d\'histoire encore là'); if (r.story) pb.push('carrière d\'histoire encore séparée');
    let desc = '';
    if (st0) {
      const c = r.c; if (!c) pb.push('pas de carrière pour l\'histoire ' + st0.id);
      else {
        const rc = c.rc || {}, F = Object.keys(st0.flags || {}), S = Object.keys(st0.seen || {});
        const lostF = F.filter((k) => !rc.flags || !rc.flags[k]), lostS = S.filter((k) => !rc.seen || !rc.seen[k]), relD = Object.keys(st0.rel || {}).filter((k) => (rc.rel || {})[k] !== st0.rel[k]);
        if (lostF.length) pb.push('drapeaux perdus : ' + lostF.join(','));
        if (lostS.length) pb.push('scènes vues perdues : ' + lostS.join(','));
        if (relD.length) pb.push('relations changées : ' + relD.join(','));
        if (rc.lic !== st0.lic || rc.rep !== st0.rep || rc.pact !== st0.pact || rc.path !== st0.path) pb.push('licence / réputation / pacte / voie changés');
        if (c.name !== st0.name) pb.push('nom ' + c.name + ' ≠ ' + st0.name);
        if (!c.cur) pb.push('pas la carrière en cours');
        if (!r.hub) pb.push('QG non ouvert');
        desc = 'étape ' + st0.stage + ' → carrière ' + c.cat + ' saison ' + c.season + ' manche ' + (c.round + 1) + ' · ' + F.length + ' drapeaux, ' + S.length + ' scènes, relations gardés · au QG : étape « ' + (r.stage || '—') + ' », ' + r.seenAfter + ' scènes vues';
      }
    } else desc = 'aucune histoire';
    say('  ' + (dir.replace('saves-', '') + '/' + f).padEnd(28) + (pb.length ? 'ÉCHEC' : 'ok') + ' · v' + r.v + ' · ' + desc);
    for (const p of pb) fail(f + ' : ' + p);
    await ctx.close();
  }
}

async function partC(br) {
  say('C. Jalons dans une autre catégorie (GT)');
  const all = {};
  for (const [name, seed, form] of [['fort', 50, [1, 1, 1]], ['faible', 32, [0.2, 0.2, 0.2]], ['moyen', 33, [0.6, 0.55, 0.6]]]) {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 }); await L.estimeSolo(page);
    /* lot J : trois saisons pour le profil fort. En changeant d'écurie, la voiture (garage, R&D) reste à l'écurie qu'on quitte, et la
       hiérarchie suit les résultats : avec cette graine, le titre arrive à la 3e saison (P2, P4, P1). Lot 4 (argent) : graine 45 au lieu de 41, mesuré sur six graines avant et après : mêmes places partout, sauf la 41 qui finit 2e au lieu de 1re. PR 112 (vraies durées de course) : graine 48 au lieu de 45, mesuré sur six graines avant et après : écarts d'une ou deux places, titre gagné par la 48 dans les deux cas, plus par la 45. Graine changée avec le lot 1 des finitions : les
       essais libres retirés décalent les tirages, et l'ancienne graine finissait P2, P3, P3. Janvier 2027 : adversaires à 20 au lieu de 50 pour ce profil, à 50 le titre ne dépendait que de la graine (six graines : P2 à P4). Nouvelle conduite : graine 57 au lieu de 48, un titre en treize graines. Fiche des voitures (points forts et faibles) : graine 50 au lieu de 57, un titre en douze graines, comme avant */
    const r = await page.evaluate(([fn, o]) => { const f = new Function('return ' + fn)(); o.pick = (cr) => { const d = Pilote.dcOf(cr); let i = cr.offers.findIndex((x) => !x.renew && (!x.cat || x.cat === cr.cat)); if (i < 0 && d.years <= 0) i = 0; return i; }; return f(o); },
      [simCareer.toString(), { seed: 700 + seed, cat: 'gt', skill: name === 'fort' ? 20 : 50, seasons: name === 'fort' ? 3 : 2, form }]);
    const ms = r.seen.filter((x) => /^m_/.test(x)); for (const x of ms) all[x] = 1;
    say('  ' + name.padEnd(7) + r.log.join(' · ') + ' · jalons : ' + (ms.join(', ') || 'aucun'));
    if (r.errs.length) fail(name + ' : ' + r.errs[0]);
    if (errs.length) fail(name + ' : erreurs de page ' + errs.slice(0, 2).join(' / '));
    if (r.seen.some((x) => !/^m_/.test(x))) fail(name + ' : scène d\'histoire hors karting : ' + r.seen.filter((x) => !/^m_/.test(x)).join(','));
    if (r.q.length) fail(name + ' : file du récit non vidée');
    await ctx.close();
  }
  for (const m of ['m_win1', 'm_pod1', 'm_title', 'm_slump', 'm_mate', 'm_move']) if (!all[m]) fail('jalon jamais joué : ' + m);
}

async function partD(br) {
  say('D. Accueil : porte CARRIÈRE, plus de hub Histoire');
  for (const lang of [1, 2]) {
    const { page, errs, ctx } = await L.open(br, '', { storage: { [KEY]: JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { lang } }) } });
    const r = await page.evaluate(() => {
      const G = NASDES.Game, door = () => ['tContK', 'tContName', 'tContSub'].map((k) => document.getElementById(k).textContent).join(' · ');
      const o = { hubDom: !!document.getElementById('storyHub'), empty: door() };
      const c = Career.start(1, 55, { cat: 'kart', skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c; G.linkCareer(); G.persist(); G.showTitle();
      o.withCareer = door();
      NASDES.Hist.auto = mulberry32(1); G.titleEnter(); NASDES.Hist.auto = null; o.hub = !!G.hubOpen && G.hubTab === 'home'; Temps.toRace(c); G.hubGo('home'); o.card = !!document.querySelector('#hubBody .hstory');
      G.hideHub(); G.showTitle(); document.getElementById('tStory').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); o.list = !!G.careersOpen;
      return o;
    });
    say('  ' + (lang === 1 ? 'FR' : 'EN') + ' · sans carrière : « ' + r.empty + ' » · avec : « ' + r.withCareer + ' » · ' + 'QG ' + (r.hub ? 'ouvert' : 'fermé') + (r.card ? ' avec la carte du récit' : '') + ' · porte → liste ' + (r.list ? 'oui' : 'non'));
    if (r.hubDom) fail('hub Histoire encore dans la page');
    if (!/^(NOUVELLE CARRIÈRE|NEW CAREER)/.test(r.empty) || !/^(CONTINUER|CONTINUE)/.test(r.withCareer)) fail('porte principale : ' + r.empty + ' / ' + r.withCareer);
    if (!r.hub || !r.card) fail('Entrée ne reprend pas la carrière, ou carte du récit absente');
    if (!r.list) fail('la porte n\'ouvre pas la liste des carrières');
    if (errs.length) fail('erreurs de page ' + errs.slice(0, 2).join(' / '));
    await ctx.close();
  }
}

async function partE(br) {
  say('E. Voie Vitesse : Formule Espoirs, et récits commencés en électrique');
  const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
  const r = await page.evaluate(() => {
    const H = NASDES.Hist, out = {}, rng = mulberry32(5), clone = (o) => JSON.parse(JSON.stringify(o));
    const mk = (cat, flags, seen, ladder) => {          // une carrière de la voie Vitesse, acte 1 et saisons d'avant faits
      const c = Career.start(1, 909, { cat, skill: 50, seasonLen: 0, raceLen: 0 }); if (ladder != null) c.dc.ladder = ladder; Recit.init(c); c.rc.path = 'V';
      for (const k of ['s1', 's2', 's3'].concat(flags)) c.rc.flags['d_' + k] = 1; for (const k of seen || []) c.rc.seen[k] = 1; return c;
    };
    const play = (c, from) => {          // les manches jusqu'à la fin de la saison : scènes dues, résultats, bilan
      const n = Career.races(c);
      for (let k = from; k < n; k++) { c.round = k; Recit.autoAll(c, rng); Recit.afterRace(c, { rank: 1, beat: 1 }, null); }
      const key = Recit.sync(c).stage; c.round = 0; Recit.endSeason(c, { rank: 1, pts: 200, season: c.season, div: c.div }); Recit.autoAll(c, rng); return key;
    };
    const miss = (c, key) => HIST_SCENES.filter((s) => s.k === key && !Object.keys(c.rc.seen).some((x) => x === s.id || x.startsWith(s.id + ':'))).map((s) => s.id);
    out.stages = [['freg', []], ['fesp', ['b1']], ['fe', ['b1']], ['gp', ['b1', 'b2s']], ['gp', ['b1', 'b2a']]].map(([k, f]) => k + '>' + Recit.sync(mk(k, f)).stage).join(' ');
    const a = mk('fesp', ['b1']); out.esp = { key: play(a, 0), miss: miss(a, 'b2s'), done: !!a.rc.flags.d_b2s, q: a.rc.q.length, ach: !!(NASDES.Game.root.meta.sflags || {}).h_espoirs };
    a.cat = 'gp'; a.div = 0; out.esp.next = Recit.sync(a).stage; out.esp.seenEl = Object.keys(a.rc.seen).filter((k) => k.startsWith('b2a')).length;
    /* sauvegarde d'avant : quatre manches de la saison électrique déjà courues, filière 'mono' */
    const o = mk('fe', ['b1'], ['b2a_new', 'b2a_attack', 'b2a_spon', 'b2a_regen'], 'mono'); o.round = 4; o.rc.cur = { n: 4, teo: 1, w: 2, pod: 3 };
    const b = Save.sanitize({ v: Save.SAVE_V, career: clone(o) }).career; out.old = { stage: Recit.sync(b).stage, cur: JSON.stringify(b.rc.cur) === JSON.stringify(o.rc.cur), seen: Object.keys(o.rc.seen).every((k) => b.rc.seen[k]) };
    Object.assign(out.old, { key: play(b, 4), miss: miss(b, 'b2a') }); b.cat = 'gp'; b.div = 0; out.old.next = Recit.sync(b).stage;
    return out;
  });
  say('  ' + JSON.stringify(r)); const eq = (x, y, m) => { if (x !== y) fail(m + ' : ' + x + ' (attendu ' + y + ')'); };
  eq(r.stages, 'freg>b1 fesp>b2s fe>b2a gp>b3r gp>b3r', 'chapitre de chaque catégorie');
  eq(r.esp.key + ' ' + r.esp.next + ' ' + r.esp.done + ' ' + r.esp.ach, 'b2s b3r true true', 'saison de Formule Espoirs'); eq(r.esp.miss.join(), '', 'scènes de Formule Espoirs jamais jouées'); eq(r.esp.seenEl, 0, 'scènes électriques vues en Formule Espoirs'); eq(r.esp.q, 0, 'file du récit');
  eq(r.old.stage + ' ' + r.old.key + ' ' + r.old.next, 'b2a b2a b3r', 'récit déjà en électrique'); eq(r.old.miss.join(), '', 'scènes électriques jamais jouées'); eq(r.old.cur && r.old.seen, true, 'récit déjà en électrique changé par la lecture');
  if (errs.length) fail('erreurs de page ' + errs.slice(0, 2).join(' / ')); await ctx.close();
}

(async () => {
  const br = await L.browser(), t0 = Date.now();
  try {
    if (!SKIP.includes('A')) await partA(br);
    if (!SKIP.includes('B')) await partB(br);
    if (!SKIP.includes('C')) await partC(br);
    if (!SKIP.includes('D')) await partD(br);
    if (!SKIP.includes('E')) await partE(br);
  } catch (e) { fail('banc : ' + (e && e.stack || e)); }
  say((fails ? fails + ' ÉCHEC(S)' : 'TOUT PASSE') + ' · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  if (OUT) fs.writeFileSync(OUT, log.join('\n') + '\n');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();
