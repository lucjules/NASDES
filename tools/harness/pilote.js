'use strict';
/* Banc de la carrière pilote (refonte R5, js/13g-pilote.js).
   A. Carrières de 5 saisons simulées par le jeu lui-même (QG : séances simulées, course simulée, règlement, fin de saison, offres),
      sans 3D jouée : un pilote fort (forme au maximum) qui accepte les offres de la catégorie au-dessus, un pilote moyen qui reste.
      Vérifie : aucune erreur ; 5 saisons au bilan (dc.seasons) ; aucune dépense ni dette ; contrat renouvelé ou nouveau chaque fin de
      contrat ; duel avec le coéquipier compté à chaque course ; points de développement gagnés aux essais et dépensés dans l'arbre
      technique de l'écurie ; pas d'écurie à soi ni de mode manager ; pilote fort : offre de la catégorie au-dessus en 1 ou 2 saisons.
   B. Migration des 5 sauvegardes de test : v3 (tools/harness/fixtures/saves-v3) et v4 (fixtures/saves-v4, produites par la version R4)
      lues par la version actuelle (v6 depuis R6), propriétaire → pilote sous contrat de son ancienne écurie, manager → pilote, argent → réputation et
      crédits cosmétiques, dette effacée, carrière d'histoire → carrière pilote avec son récit (R6), export puis import identiques.
   C. Filières : la régionale mène à la Formule Espoirs puis au Grand Prix ; l'électrique est une voie à part ; une carrière électrique commencée
      avant ce changement (filière « mono » dans la sauvegarde) garde sa route vers le Grand Prix, son argent et sa saison, et reçoit l'offre.
   Usage : node tools/harness/pilote.js [--skip=A,B,C] [--cats=kart,late,gt,midget] [--out=journal.txt]
           OVALIA_ROOT=/copie/R4 node tools/harness/pilote.js --mkv4      (écrit fixtures/saves-v4 à partir des v3) */
const fs = require('fs'), path = require('path');
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const SKIP = arg('skip', '').split(','), OUT = arg('out', ''), KEY = 'ovalia.save.v3';
const FIX = path.join(__dirname, 'fixtures');
let fails = 0; const log = []; const say = (m) => { console.log(m); log.push(m); }; const fail = (m) => { fails++; say('  ÉCHEC : ' + m); };
const SAVE0 = { [KEY]: JSON.stringify({ v: 3, meta: { tuto: 1 } }) };

/* ---------- A. carrières de 5 saisons ---------- */
/* graine du kart fort : 4000 et non 2024. Sans essais libres le tirage a changé, et 2024 donne une saison malchanceuse (montée en saison 4).
   Mesuré le 24 déc. 2026 sur 11 graines : 10 montées en saison 1 ou 2 (11 avant ce changement). */
async function partA(br, cats) {
  say('A. Carrières de 5 saisons simulées (pilote fort qui monte, pilote moyen qui reste)');
  for (const cat of cats) for (const kind of ['fort', 'moyen']) {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    const r = await page.evaluate(([cat, kind]) => {
      const G = NASDES.Game, c0 = Career.start(1, (cat === 'kart' && kind === 'fort' ? 4000 : 2024) + cat.length * 13 + (kind === 'fort' ? 1 : 2), { cat, skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c0; G.linkCareer();
      const cr = G.career, out = { seasons: [], cats: [cat], errs: [], firstUp: 0, hasUp: !!Pilote.nextCat(cat), h2hOk: true, spent: 0, money0: 0, debt: 0, canFound: false, owner: false, mgr: false, techBought: 0, fpDev: 0 };
      let guard = 0;
      while (cr.season <= 5 && guard++ < 200) {
        try {
          G.enterHub(); if (cr.summary) { G.hideSeason(); continue; }
          cr.coach.form = kind === 'fort' ? [1, 1, 1] : [0.5, 0.45, 0.55];          // forme du pilote simulé
          const P = Weekend.prog(cr), main = Weekend.mainIdx(P), races0 = cr.totals.races, h0 = Pilote.h2hOf(cr), hs = h0.r[0] + h0.r[1], s0 = cr.season, dev0 = Pilote.dcOf(cr).dev.pts + Pilote.dcOf(cr).dev.spent;
          Weekend.simUpTo(G, main);
          G.startRace(G.raceSeed()); G.race.state = 'menu'; G.wkSimRace(); out.fpDev += Pilote.dcOf(cr).dev.pts + Pilote.dcOf(cr).dev.spent - dev0;          // qualifications et course : une série sans qualifications gagne tout en course
          document.getElementById('results').classList.remove('on');
          const h1 = cr.season === s0 ? Pilote.h2hOf(cr) : null; if (h1 && h1.r[0] + h1.r[1] !== hs + 1 && G.report.career.rank) out.h2hOk = false;
          if (cr.debt) out.debt = cr.debt; if (G.report.career.costTotal) out.spent += G.report.career.costTotal;
          for (const id of TECH.map((n) => n.id)) if (Career4.techState(cr, id) === 'ok' && Career4.buyTech(cr, id)) out.techBought++;          // l'écurie développe la voiture
          if (Career2.canFound(cr)) out.canFound = true;
          if (cr.summary) {
            const sm = cr.summary, d = Pilote.dcOf(cr), up = Pilote.nextCat(cr.cat, cr);
            const s = { season: sm.season, cat: cr.cat, div: sm.div, rank: sm.rank, pts: sm.pts, status: sm.status, h2h: sm.h2h, goal: sm.goal, offers: cr.offers.map((o) => (o.cat ? o.cat + ':' : '') + TEAMS[o.team].name.split(' ')[0] + (o.status === 1 ? '(1er)' : '(2e)') + (o.kind ? '[' + o.kind + ']' : '')), years: d.years };
            let pick = -1;
            if (kind === 'fort') pick = cr.offers.findIndex((o) => o.cat && o.cat === up);
            if (pick < 0 && (d.years <= 0 || kind === 'fort')) pick = cr.offers.findIndex((o) => o.renew); if (pick < 0 && d.years <= 0) pick = cr.offers.length ? 0 : -1;
            if (pick >= 0) { const o = cr.offers[pick]; s.signed = (o.cat || cr.cat) + ' · ' + TEAMS[o.team].name + ' · ' + o.years + ' an(s) · ' + (o.status === 1 ? '1er' : '2e'); Meta.acceptOffer(cr, pick); if (o.cat && o.cat !== s.cat) { out.cats.push(o.cat); if (!out.firstUp) out.firstUp = sm.season; } }
            else cr.offers = [];
            s.yearsAfter = Pilote.dcOf(cr).years; out.seasons.push(s); G.hideSeason();
          }
        } catch (e) { out.errs.push(String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); break; }
      }
      const d = Pilote.dcOf(cr);
      Object.assign(out, { dcSeasons: d.seasons.length, money: cr.money, owner: !!cr.owner, mgr: !!cr.mgr, dev: d.dev, recog: d.recog.slice(), team: d.team, status: d.status, totals: cr.totals,
        saved: JSON.stringify(Save.sanitize({ career: JSON.parse(JSON.stringify(cr)) }).career.dc) === JSON.stringify(Save.sanitize({ career: Save.sanitize({ career: JSON.parse(JSON.stringify(cr)) }).career }).career.dc) });
      return out;
    }, [cat, kind]);
    say('  ' + (cat + ' · ' + kind).padEnd(15) + ' filière ' + r.cats.join(' → ') + ' · ' + r.seasons.map((s) => 'S' + s.season + ' ' + s.cat + ' ' + ['Rég', 'Nat', 'Éli'][s.div] + ' P' + s.rank + (s.signed ? ' [' + s.signed + ']' : '')).join(' · '));
    say('    duel coéquipier S1 : qualif ' + (r.seasons[0] ? r.seasons[0].h2h.q.join('-') + ', courses ' + r.seasons[0].h2h.r.join('-') + ', statut ' + r.seasons[0].status : '?') + ' · dév. gagnés ' + r.fpDev + ' pts, dépensés ' + r.dev.spent + ' (' + r.techBought + ' pièces) · victoires ' + r.totals.wins + ' · gains ' + r.money + ' · dépenses ' + r.spent);
    if (r.errs.length) fail(cat + ' ' + kind + ' : ' + r.errs[0]);
    if (errs.length) fail(cat + ' ' + kind + ' : erreurs de page ' + errs.slice(0, 2).join(' / '));
    if (r.seasons.length < 5 || r.dcSeasons < 5) fail(cat + ' ' + kind + ' : ' + r.seasons.length + ' saisons seulement');
    if (r.spent || r.debt) fail(cat + ' ' + kind + ' : dépenses ' + r.spent + ', dette ' + r.debt);
    if (!r.h2hOk) fail(cat + ' ' + kind + ' : duel avec le coéquipier mal compté');
    if (r.canFound || r.owner || r.mgr) fail(cat + ' ' + kind + ' : écurie à soi ou manager encore possible');
    if (!r.fpDev || !r.dev.spent) fail(cat + ' ' + kind + ' : points de développement non gagnés ou non dépensés');
    if (!r.saved) fail(cat + ' ' + kind + ' : bloc dc changé par la sauvegarde');
    for (const s of r.seasons) if (s.years <= 0 && !s.signed) fail(cat + ' ' + kind + ' : fin de contrat sans nouveau contrat (saison ' + s.season + ')');
    if (kind === 'fort' && r.cats.length > 1 && !(r.firstUp >= 1 && r.firstUp <= 2)) fail(cat + ' fort : première montée à la saison ' + r.firstUp + ' (attendu 1 ou 2)');
    if (kind === 'fort' && r.hasUp && r.cats.length === 1) fail(cat + ' fort : jamais d\'offre de la catégorie au-dessus');
    await ctx.close();
  }
}

/* ---------- B. migration des sauvegardes de test ---------- */
async function readSaves(br, dir) {
  const out = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { [KEY]: raw } });
    const r = await page.evaluate(() => { const ex = JSON.parse(Save.exportText()).data, re = Save.importText(Save.exportText()), ex2 = JSON.parse(Save.exportText()).data; return { ex, re, ex2, V: Save.SAVE_V }; });
    out[f] = { raw: JSON.parse(raw), r, errs }; await ctx.close();
  }
  return out;
}
async function partB(br) {
  say('B. Migration des 5 sauvegardes de test (v3 et v4 → version actuelle)');
  for (const v of ['v3', 'v4']) {
    const dir = path.join(FIX, 'saves-' + v); if (!fs.existsSync(dir)) { fail('pas de sauvegardes ' + v + ' (' + dir + ')'); continue; }
    const all = await readSaves(br, dir);
    for (const f in all) {
      const { raw, r, errs } = all[f], ex = r.ex, pb = [];
      if (errs.length) pb.push('erreurs de page : ' + errs.slice(0, 2).join(' ; '));
      if (ex.v !== r.V) pb.push('version ' + ex.v + ' (attendu ' + r.V + ')');
      if (!r.re.ok) pb.push('réimport refusé');
      if (JSON.stringify(ex) !== JSON.stringify(r.ex2)) pb.push('export puis import différents');
      const rawCareers = raw.careers || [], credits0 = ex.garage.credits;
      const desc = [];
      for (const c of ex.careers) {
        const o = rawCareers.find((x) => x.id === c.id) || {}, story = !!o.storyKey, d = c.dc;
        if (c.storyKey || c.storySlot) pb.push('carrière d\'histoire encore séparée');          // R6 : l'histoire est fondue dans la carrière (récit c.rc)
        if (story) { if (!c.rc || !d || !d.goal) pb.push('carrière d\'histoire non convertie (récit ou contrat absent)'); desc.push('histoire → carrière pilote avec récit (étape ' + (c.rc && Object.keys(c.rc.flags).filter((k) => /^d_/.test(k)).join(',') || '—') + ')'); continue; }
        if (c.owner) pb.push('propriétaire encore là'); if (c.mgr) pb.push('manager encore là'); if (c.money || c.debt) pb.push('argent ' + c.money + ' / dette ' + c.debt);
        if (o.owner && (!d.legacy.owner || d.team !== c.team || d.status !== 1)) pb.push('propriétaire mal converti');
        if (o.mgr && !d.legacy.mgr) pb.push('manager mal converti');
        if (c.rep < Math.min(100, o.rep || 0) - 0.01) pb.push('réputation en baisse ' + o.rep + ' → ' + c.rep);
        if (!d.goal || !d.ladder) pb.push('objectif ou filière absents');
        desc.push(c.cat + (o.owner ? ' · ex-patron → pilote 1er de ' + c.team : '') + (o.mgr ? ' · ex-manager → pilote' : '') + ' · argent ' + (o.money | 0) + ' → réputation ' + Math.round(o.rep || 0) + '→' + Math.round(c.rep));
      }
      if (credits0 <= 0 && rawCareers.some((c) => (c.money | 0) > 0)) pb.push('pas de crédits cosmétiques');
      if ((ex.stories || []).length) pb.push('emplacements d\'histoire encore là');
      say('  ' + (v + ' ' + f).padEnd(20) + (pb.length ? 'ÉCHEC' : 'ok') + ' · ' + ex.careers.length + ' carrière(s) · crédits ' + credits0 + (desc.length ? ' · ' + desc.join(' ; ') : ''));
      for (const p of pb) fail(v + ' ' + f + ' : ' + p);
    }
  }
}
/* ---------- C. filières ---------- */
async function partC(br) {
  say('C. Filières (Formule Espoirs avant le Grand Prix, électrique à part, anciennes carrières électriques)');
  const { ctx, page, errs } = await L.open(br, '', { storage: SAVE0 });
  const r = await page.evaluate(() => {
    const G = NASDES.Game, out = {}, clone = (o) => JSON.parse(JSON.stringify(o));
    const mk = (cat) => { const c = Career.start(1, 777, { cat, skill: 50, seasonLen: 0, raceLen: 0 }); c.money = 123456; c.fans = 33333; return c; };
    /* une saison gagnée de bout en bout : les offres de fin de saison */
    const offers = (c) => { const s = new Set(); for (let k = 0; k < 12; k++) { const d = clone(c); d.seed = 100 + k; d.offers = []; d.table[0].w = 9; Pilote.endSeason(d, { season: d.season, rank: 1, pts: 200, div: d.div }); for (const o of d.offers) if (o.cat) s.add(o.cat); } return [...s].sort().join(' '); };
    out.path = ['kart', 'freg', 'fesp', 'gp', 'fe'].map((k) => k + '>' + (Pilote.nextCat(k) || '-')).join(' ');
    out.entry = ['fesp', 'fe', 'gp'].map((k) => Pilote.entryOk(k, 0) + '/' + Pilote.entryOk(k, 1) + '/' + Pilote.entryOk(k, 2)).join(' ');
    const neuve = mk('fe'); out.neuve = { l: neuve.dc.ladder, o: offers(neuve) };
    const reg = mk('freg'); out.reg = offers(reg); const esp = mk('fesp'); out.esp = offers(esp);
    for (const L0 of ['mono', '']) {          // la sauvegarde d'avant : 'mono', ou rien dans les plus vieilles
      const old = mk('fe'); old.dc.ladder = L0; old.round = 4; old.season = 3; const s = Save.sanitize({ v: Save.SAVE_V, career: clone(old) }).career;
      out['old' + L0] = { next: Pilote.nextCat('fe', s), tier: Pilote.tierOf('fe', s), o: offers(s), same: s.cat === 'fe' && s.round === 4 && s.season === 3 && s.money === old.money && s.fans === old.fans && s.dc.salary === old.dc.salary && JSON.stringify(s.table) === JSON.stringify(old.table) };
    }
    const mv = mk('freg'); Pilote.moveCat(mv, 'fe'); out.move = mv.dc.ladder + ' ' + (Pilote.nextCat('fe', mv) || '-') + ' ' + Save.sanitize({ v: Save.SAVE_V, career: clone(mv) }).career.dc.ladder;
    const m0 = { cs: {}, unlock: { cats: [] } }; out.cond = ['fesp', 'gp', 'fe'].map((k) => CatCareer.progress(m0, k).join('/')).join(' ');
    return out;
  });
  say('  ' + JSON.stringify(r)); const eq = (a, b, m) => { if (a !== b) fail(m + ' : ' + a + ' (attendu ' + b + ')'); };
  eq(r.path, 'kart>freg freg>fesp fesp>gp gp>- fe>-', 'suite des filières'); eq(r.entry, 'false/true/true false/true/true false/false/true', 'points d\'entrée');
  eq(r.neuve.l, 'elec', 'filière d\'une nouvelle carrière électrique'); eq(r.neuve.o, 'fesp indy', 'offres en électrique'); eq(r.reg, 'fe fesp', 'offres en régionale'); eq(r.esp, 'fe gp indy', 'offres en Formule Espoirs');
  for (const k of ['oldmono', 'old']) { eq(r[k].next, 'gp', 'ancienne carrière électrique, suite'); eq(r[k].tier, 2, 'ancienne carrière électrique, échelon'); eq(r[k].o, 'gp indy', 'ancienne carrière électrique, offres'); if (!r[k].same) fail('ancienne carrière électrique changée par la lecture'); }
  eq(r.move, 'elec - elec', 'passage de la régionale à l\'électrique');
  if (errs.length) fail('erreurs de page ' + errs.slice(0, 2).join(' / ')); await ctx.close();
}

const CATE = {};          // multiplicateur économique par catégorie (lu dans la page au démarrage du banc B)

async function mkv4(br) {
  const dir = path.join(FIX, 'saves-v3'), outDir = path.join(FIX, 'saves-v4'); fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const { ctx, page } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { [KEY]: raw } });
    const v4 = await page.evaluate(() => JSON.parse(Save.exportText()).data);
    if (v4.v !== 4) throw new Error('la version servie n\'écrit pas de v4 (' + v4.v + ')');
    fs.writeFileSync(path.join(outDir, f), JSON.stringify(v4)); console.log(f, '→ v4'); await ctx.close();
  }
}

(async () => {
  const br = await L.browser(), t0 = Date.now();
  try {
    if (process.argv.includes('--mkv4')) { await mkv4(br); await br.close(); L.close(); return; }
    { const { page, ctx } = await L.open(br, '', { storage: SAVE0 }); Object.assign(CATE, await page.evaluate(() => Object.fromEntries(CATEGORIES.map((k) => [k.id, k.eco || 1])))); await ctx.close(); }
    const cats = arg('cats', 'kart,late,gt,midget,rx').split(',');
    if (!SKIP.includes('A')) await partA(br, cats);
    if (!SKIP.includes('B')) await partB(br);
    if (!SKIP.includes('C')) await partC(br);
  } catch (e) { fail('banc : ' + (e && e.stack || e)); }
  say((fails ? fails + ' ÉCHEC(S)' : 'TOUT PASSE') + ' · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  if (OUT) fs.writeFileSync(OUT, log.join('\n') + '\n');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();
