'use strict';
/* Audit 8 · Intersaison de carrière : ce que deviennent l'argent, les améliorations, la voiture et les écuries d'une saison à l'autre.
   Carrière pilote simulée par le jeu lui-même (comme tools/harness/pilote.js) : séances et courses simulées, fin de saison, offres.
   Deux profils : « fort » (forme au maximum, monte dès qu'une offre de la catégorie au-dessus arrive, prend une offre de 1er pilote,
   paie le préparateur, l'agent et des casques) et « moyen » (forme moyenne, reste, n'achète rien).
   Relevé au départ de chaque saison : argent, niveaux du garage, départements de R&D, points de développement, force de l'écurie,
   voiture du joueur face au plateau (vitesse de pointe, adhérence), avec et sans son garage. À la fin : bilan, comptes, règlement,
   génération, offres, et le texte des cinq écrans de l'intersaison, parcourus par de vrais clics (récit compris).
   Lot J : critères de réception (docs/AUDIT_8.md, § 2.16), affichés OK / ÉCHEC à la fin :
   - après 5 saisons, l'argent a encore un usage (le profil fort dépense encore, et il reste quelque chose à acheter) ;
   - aucune amélioration ne passe d'une catégorie à l'autre (en arrivant : la voiture que cette écurie avait déjà, R&D vide) ;
   Finitions, lot 4 (docs/ARGENT.md) :
   - le pilote sous contrat ne paie jamais la voiture ; le salaire est le premier de ses gains, sauf pour un pilote qui gagne tout ;
   - racheter la moins chère des écuries demande entre 2 et 6 bonnes saisons d'économies ;
   - à garage égal (garage retiré), la voiture du joueur n'a jamais plus de 2 % d'avance sur la meilleure IA ;
   - un champion reçoit au moins une offre de 1er pilote ;
   - une génération sur un cycle complet (annonce, puis nouvelle génération la saison suivante, voiture changée).
   Usage : node tools/audit/intersaison.js [--cats=gp,stock,gt,kart] [--seasons=6] [--screens=1] [--kinds=fort,moyen] [--par=4] [--vrai=1]  (6 saisons : un cycle de génération dure 3 à 5 saisons) */
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const CATS = arg('cats', 'gp,stock,gt,kart').split(','), NS = +arg('seasons', 6), SCREENS = arg('screens', '') === '1', KINDS = arg('kinds', 'fort,moyen').split(','), PAR = Math.max(1, +arg('par', 4));
const SAVE0 = { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, qv: 4 } }) };          // image au plus simple : on mesure des comptes, pas un décor
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };

(async () => {
  const br = await L.browser(), all = [];
  const jobs = [].concat(...CATS.map((c) => KINDS.map((k) => [c, k])));
  const run = async ([cat, kind]) => {          // une carrière par page : elles sont indépendantes, donc jouées à plusieurs à la fois (--par)
    const lines = [], log = (t) => lines.push(t);
    const { page, errs, ctx } = await L.open(br, 'fixedres=1', { storage: SAVE0, viewport: { width: 1280, height: 720 }, timeout: 90000 });
    const r = await page.evaluate(async ([cat, kind, NS, vrai]) => {
      /* les tours de qualification des IA sont estimés d'après leur voiture et leur pilote : dix fois plus rapide, même hiérarchie (--vrai=1 : tours roulés) */
      if (!vrai) { const B0 = CFG.carBase; Qualy.solo = (g, c) => ({ t: 60 * (1 - 0.5 * (c.P.vMax / B0.vMax - 1) - 0.35 * (c.P.grip / B0.grip - 1) - 0.006 * ((c.ai ? c.ai.skill : 0.5) - 0.5)) }); }
      const N = window.NASDES, G = N.Game, c0 = Career.start(1, 4100 + cat.length * 17 + (kind === 'fort' ? 1 : 2), { cat, skill: 50, seasonLen: 0, raceLen: 0 });
      G.root.career = c0; G.linkCareer();
      N.Hist.auto = mulberry32(11);          // les scènes du récit (#hscene) se jouent sans écran, comme dans tools/harness/recit.js
      const cr = G.career, out = { starts: [], ends: [], moves: [], errs: [], spentPilot: 0 };
      const $ = (id) => document.getElementById(id), tap = (el) => el && el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      const perf = (c) => { const k = c.pj; c.pj = G.player.pj; const p = N.carPerf(c), r = { v: p.vMax * 3.6, g: p.grip, a: p.accel }; c.pj = k; return r; };          // au même endroit de la piste : l'adhérence y change d'une place de grille à l'autre (jusqu'à 2 %)
      const story = () => { for (let n = 0; n < 8 && $('story').classList.contains('on'); n++) tap($('stBtns').querySelector('[data-ch]')); };
      /* le dernier « SUIVANT » passe par l'écran de chargement (15zk-finitions.js : Loader.run), qui exécute Game.afterSeason deux images
         plus tard, le temps de peindre l'écran avant de construire la course suivante : on laisse passer ces images */
      const frames = () => new Promise((ok) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => ok()))), 0));
      const snap = () => {
        const d = Pilote.dcOf(cr), tr = cr.tr || [], my = tr[d.team], rk = tr.filter((x) => x > my).length + 1;
        return { season: cr.season, cat: cr.cat, div: cr.div, money: cr.money, up: Object.assign({}, G.profile.up), rd: { aero: cr.rd.aero, chassis: cr.rd.chassis, engine: cr.rd.engine, rel: cr.rd.rel, fac: cr.rd.fac },
          devPts: d.dev.pts, devSpent: d.dev.spent, team: TEAMS[d.team].name, tr: +(my || 0).toFixed(3), trRank: rk, nT: tr.length, trAll: tr.map((x) => +x.toFixed(2)), trSpread: tr.length ? +(Math.max(...tr) - Math.min(...tr)).toFixed(2) : 0,
          status: d.status, years: d.years, salary: d.salary, own: Argent.startUp(cr, d.team), gen: Inter.spec(cr) ? Inter.label(Inter.spec(cr)) : '' };
      };
      let guard = 0, lastSeason = 0;
      while (cr.season <= NS && guard++ < 400) {
        try {
          G.enterHub(); story(); if (cr.summary) { G.hideSeason(); continue; }
          cr.coach.form = kind === 'fort' ? [1, 1, 1] : [0.5, 0.45, 0.55];
          const s0 = cr.season, first = cr.round === 0 && s0 !== lastSeason;
          const P = Weekend.prog(cr), main = Weekend.mainIdx(P);
          Weekend.simUpTo(G, main);
          G.startRace(G.raceSeed());
          if (first) {          // départ de saison : voiture du joueur face au plateau, à la première course ; puis la même sans son garage
            lastSeason = s0; const s = snap(), me = perf(G.player), ai = G.cars.filter((c) => c !== G.player && !c.absent).map(perf);
            const avg = (k) => ai.reduce((a, x) => a + x[k], 0) / ai.length, mx = (k) => Math.max(...ai.map((x) => x[k]));
            const U = G.profile.up, keep = Object.assign({}, U); for (const k in U) U[k] = 0; G.applyUpgrades(G.player); const bare = perf(G.player); Object.assign(U, keep); G.applyUpgrades(G.player);
            s.me = { v: Math.round(me.v), g: +me.g.toFixed(1) }; s.bare = { v: +bare.v.toFixed(1), g: +bare.g.toFixed(2) };
            s.ai = { v: Math.round(avg('v')), vMax: +mx('v').toFixed(1), g: +avg('g').toFixed(1), gMax: +mx('g').toFixed(2) }; s.aiProgV = +AIProg.v.toFixed(2);
            s.edge = { v: +((bare.v / mx('v') - 1) * 100).toFixed(2), g: +((bare.g / mx('g') - 1) * 100).toFixed(2) };
            out.starts.push(s);
          }
          G.race.state = 'menu'; G.wkSimRace();
          $('results').classList.remove('on');
          if (kind === 'fort') {          // l'écurie paie la voiture ; lui s'offre le préparateur (compétence la plus basse), puis l'agent et un casque
            if (!cr.summary) {
              for (let n = 0; n < 12; n++) {          // des séances tant qu'il garde trois fois leur prix (la compétence la plus basse d'abord)
                const sk = SKILLS.map((s) => s.id).filter((id) => Career2.skillLv(cr, id) < XP_LV.length - 1).sort((a, b) => Career2.skillLv(cr, a) - Career2.skillLv(cr, b))[0];
                if (!sk || cr.money <= 3 * Inter.prepPrice(cr, sk)) break; const m0 = cr.money; if (!Inter.buyPrep(cr, sk)) break; out.spentPilot += m0 - cr.money; out.preps = (out.preps || 0) + 1;
              }
              if (!Inter.hasAgent(cr) && cr.money > 4 * Inter.agentPrice(cr)) { const m0 = cr.money; if (Inter.buyAgent(cr)) out.spentPilot += m0 - cr.money; }
              for (const q of Argent.KIT) if (!Argent.hasKit(G.root.meta, q.id) && cr.money > 5 * Argent.kitPrice(cr, q)) { const m0 = cr.money; Argent.buyKit(cr, G.root.meta, q.id); out.spentPilot += m0 - cr.money; }
            }
          }
          for (const id of TECH.map((n) => n.id)) if (Career4.techState(cr, id) === 'ok') Career4.buyTech(cr, id);          // l'écurie dépense les points de développement
          if (cr.summary) {
            const sm = cr.summary, before = snap(), screens = [];
            const e = { season: sm.season, cat: cr.cat, rank: sm.rank, pts: sm.pts, prize: sm.prize, cReward: sm.cOk ? sm.cReward : 0, promo: sm.promo, res: sm.res, reg: sm.reg || '', money: cr.money,
              inter: sm.inter ? sm.inter.kind + (sm.inter.kind === 'gen' ? ' (garde ' + Math.round(sm.inter.keep * 100) + ' %)' : '') : '', fin: sm.fin ? Object.assign({}, sm.fin) : null, dream: (Argent.dream(cr) || {}).price,
              offers: cr.offers.map((o) => (o.kind ? o.kind + ':' : '') + (o.cat ? o.cat + ':' : '') + TEAMS[o.team].name.split(' ')[0] + (o.status === 1 ? '(1er)' : '(2e)') + ' ' + o.years + 'a ' + o.salary + (o.price ? ' apport ' + o.price : '')),
              first: cr.offers.some((o) => o.status === 1 && !o.cat), sponsorOffers: (cr.sponsorOffers || []).length, news: (sm.news || []).length, steps: 0 };
            /* les cinq écrans, par de vrais clics ; le récit passe entre les finances et les contrats */
            G.showSeason();
            for (let k = 0; k < 5 && cr.summary; k++) {
              story();
              screens.push($('season').innerText.replace(/\s+\n/g, '\n').trim()); e.steps++;
              if (k === 2) {
                const d = Pilote.dcOf(cr), up = Pilote.nextCat(cr.cat, cr); let pick = -1;
                if (kind === 'fort') { pick = cr.offers.findIndex((o) => o.cat && o.cat === up); if (pick < 0) pick = cr.offers.findIndex((o) => o.status === 1 && !o.cat && o.kind !== 'seat'); }
                if (pick < 0 && (d.years <= 0 || kind === 'fort')) pick = cr.offers.findIndex((o) => o.renew); if (pick < 0 && d.years <= 0) pick = cr.offers.findIndex((o) => o.kind !== 'seat');
                if (pick >= 0) { const o = cr.offers[pick]; tap($('season').querySelector('[data-offer="' + pick + '"]')); if (o.cat && o.cat !== e.cat) out.moves.push({ season: sm.season, from: e.cat, to: o.cat, before, after: snap() }); e.signed = (o.kind || '') + ':' + TEAMS[o.team].name.split(' ')[0] + (o.status === 1 ? '(1er)' : '(2e)'); }
                if ((cr.sponsorOffers || []).length) tap($('season').querySelector('[data-spon="1"]'));
              }
              if (k === 3 && kind === 'fort') tap($('season').querySelector('[data-gprep="0.25"]'));
              if (k === 4) tap($('season').querySelector('[data-wt]'));
              tap($('seGo')); await frames(); story();
            }
            if (cr.summary) { e.stuck = 'étape ' + (sm.ui ? sm.ui.st : '?') + (G.storyOpen ? ', récit ouvert' : '') + ($('story').classList.contains('on') ? ' (affiché)' : '') + (G.seasonOpen ? '' : ', écrans fermés'); G.hideSeason(); } else cr.offers = [];
            e.screens = screens; out.ends.push(e);
          }
        } catch (err) { out.errs.push(String(err && err.stack || err).split('\n').slice(0, 3).join(' | ')); break; }
      }
      out.left = { skills: SKILLS.filter((s) => Career2.skillLv(cr, s.id) < XP_LV.length - 1).length, agent: !Inter.hasAgent(cr), prep: Inter.prepPrice(cr, SKILLS[0].id), agentPrice: Inter.agentPrice(cr), money: cr.money };
      return out;
    }, [cat, kind, NS, arg('vrai', '') === '1']);
    r.cat = cat; r.kind = kind; all.push(r);
    log('\n=== ' + cat + ' · ' + kind + ' ===');
    for (const s of r.starts) log('  départ S' + s.season + ' ' + s.cat + ' div' + s.div + ' · ' + s.team + ' (force ' + s.tr + ', ' + s.trRank + 'e/' + s.nT + ', écart des écuries ' + s.trSpread + ') · ' + (s.gen || 'sans génération') + ' · argent ' + s.money +
      ' · garage ' + Object.values(s.up).join('') + ' · R&D a' + s.rd.aero + ' c' + s.rd.chassis + ' m' + s.rd.engine + ' f' + s.rd.rel + ' · pts dév ' + s.devPts +
      ' · joueur ' + s.me.v + ' km/h adh ' + s.me.g + ' (sans garage ' + s.bare.v + ' / ' + s.bare.g + ', ' + (s.edge.v >= 0 ? '+' : '') + s.edge.v + ' % / ' + (s.edge.g >= 0 ? '+' : '') + s.edge.g + ' % sur la meilleure IA) | IA moy ' + s.ai.v + ' (max ' + s.ai.vMax + ') adh ' + s.ai.g + ' (max ' + s.ai.gMax + ') · AIProg.v ' + s.aiProgV);
    for (const e of r.ends) log('  fin S' + e.season + ' ' + e.cat + ' P' + e.rank + ' ' + e.pts + ' pts · primes ' + e.prize + ' + ' + e.cReward + ' + ' + e.promo + ' (' + e.res + ') · règlement ' + (e.reg || '—') + ' · génération : ' + (e.inter || '—') +
      (e.fin ? ' · recettes ' + e.fin.inT + ', dépenses ' + e.fin.outT + ' (salaires ' + e.fin.sal + ', courses ' + e.fin.race + ', objectif ' + e.fin.goal + ', sponsor ' + e.fin.spon + ', produits ' + e.fin.merch + ', fin ' + e.fin.prize + '), solde ' + e.fin.m0 + ' → ' + e.fin.m1 + ', écurie la moins chère ' + e.dream : '') + ' · offres [' + e.offers.join(' ; ') + ']' + (e.signed ? ' · signé ' + e.signed : '') + ' · retraites ' + e.news + ' · écrans ' + e.steps + (e.stuck ? ' · BLOQUÉ (' + e.stuck + ')' : ''));
    for (const m of r.moves) log('  changement S' + m.season + ' ' + m.from + ' → ' + m.to + ' · argent ' + m.before.money + ' → ' + m.after.money + ' · garage ' + Object.values(m.before.up).join('') + ' → ' + Object.values(m.after.up).join('') +
      ' · R&D ' + JSON.stringify(m.before.rd) + ' → ' + JSON.stringify(m.after.rd) + ' · pts dév ' + m.before.devPts + ' → ' + m.after.devPts);
    for (const s of r.starts) log('  forces S' + s.season + ' : ' + s.trAll.join(' '));
    if (kind === 'fort') { const e = r.ends[r.ends.length - 1], inc = e && e.fin ? e.fin.inT : 0; log('  préparateur (' + (r.preps || 0) + ' séances) et agent : ' + r.spentPilot + ' · argent final : ' + r.left.money + (inc > 0 ? ' (' + (r.left.money / inc).toFixed(1) + ' saison(s) de recettes)' : '')); }
    log('  reste à acheter : ' + r.left.skills + ' compétence(s) (séance ' + r.left.prep + ')' + (r.left.agent ? ', un agent (' + r.left.agentPrice + ')' : '') + ' · argent ' + r.left.money);
    if (SCREENS && r.ends[0]) r.ends[0].screens.forEach((t, i) => log('  écran ' + (i + 1) + ' (S' + r.ends[0].season + ') :\n    ' + t.split('\n').filter(Boolean).join('\n    ')));
    if (r.errs.length) log('  ERREUR ' + r.errs[0]);
    if (errs.length) log('  erreurs de page : ' + errs.slice(0, 2).join(' / '));
    r.pageErrs = errs.length;
    await ctx.close(); console.log(lines.join('\n'));
  };
  const queue = jobs.slice(), work = async () => { while (queue.length) await run(queue.shift()); };
  await Promise.all(Array.from({ length: PAR }, work));
  const at = (r) => jobs.findIndex((j) => j[0] === r.cat && j[1] === r.kind); all.sort((a, b) => at(a) - at(b));
  await br.close(); L.close();

  /* ---------- critères de réception (lot J) ---------- */
  console.log('\n— critères de réception');
  ok(all.every((r) => !r.errs.length && !r.pageErrs), 'aucune erreur (jeu et page)' + all.filter((r) => r.errs.length || r.pageErrs).map((r) => ' · ' + r.cat + '/' + r.kind + ' ' + (r.errs[0] || 'page')).join(''));
  ok(all.every((r) => r.ends.every((e) => e.steps === 5 && !e.stuck)), 'les cinq écrans de l\'intersaison se parcourent à chaque fin de saison');
  for (const r of all.filter((x) => x.kind === 'fort')) {
    const last = r.ends[r.ends.length - 1];
    ok(last && last.fin && last.fin.outT > 0 && (r.left.skills > 0 || r.left.agent), r.cat + ' · fort : après ' + r.ends.length + ' saisons, l\'argent a encore un usage (dépenses de la dernière saison ' + (last && last.fin ? last.fin.outT : '?') + ', reste ' + r.left.skills + ' compétence(s)' + (r.left.agent ? ' et un agent' : '') + ')');
  }
  for (const r of all) {
    const E = r.ends.filter((e) => e.fin), sum = (k) => E.reduce((a, e) => a + (e.fin[k] || 0), 0);
    ok(E.every((e) => !e.fin.garage && !e.fin.costs), r.cat + ' · ' + r.kind + ' : la voiture ne coûte rien au pilote');
    if (r.kind === 'moyen') ok(sum('sal') > sum('race') && sum('sal') > sum('spon') + sum('prize'), r.cat + ' · moyen : le salaire est le premier de ses gains (salaires ' + sum('sal') + ', courses ' + sum('race') + ')');
    const e = E[E.length - 1], n = e ? e.dream / Math.max(1, e.fin.inT) : 0; if (r.kind === 'fort') ok(n >= 1.5 && n <= 6, r.cat + ' · fort : la moins chère des écuries vaut ' + n.toFixed(1) + ' saison(s) de recettes');
  }
  const moves = [].concat(...all.map((r) => r.moves.map((m) => Object.assign({ who: r.cat + '/' + r.kind }, m))));
  ok(moves.every((m) => Object.values(m.after.up).every((x) => x === m.after.own) && ['aero', 'chassis', 'engine', 'rel'].every((k) => !m.after.rd[k])), 'aucune amélioration ne passe d\'une catégorie à l\'autre (' + moves.length + ' changement(s) : ' + moves.map((m) => m.from + '→' + m.to + ' garage ' + Object.values(m.after.up).join('')).join(', ') + ')');
  const edges = [].concat(...all.map((r) => r.starts.map((s) => ({ who: r.cat + '/' + r.kind + ' S' + s.season, v: s.edge.v, g: s.edge.g }))));
  const worst = edges.slice().sort((a, b) => Math.max(b.v, b.g) - Math.max(a.v, a.g))[0];
  ok(edges.every((x) => x.v <= 2 && x.g <= 2), 'à garage égal, la voiture du joueur n\'a jamais plus de 2 % d\'avance sur la meilleure IA (au pire ' + (worst ? worst.who + ' : ' + worst.v + ' % en pointe, ' + worst.g + ' % en adhérence' : '—') + ')');
  const champs = [].concat(...all.map((r) => r.ends.filter((e) => e.rank === 1).map((e) => ({ who: r.cat + '/' + r.kind + ' S' + e.season, first: e.first }))));
  ok(champs.length > 0 && champs.every((x) => x.first), 'un champion reçoit au moins une offre de 1er pilote (' + champs.length + ' titre(s)' + (champs.filter((x) => !x.first).length ? ', sans : ' + champs.filter((x) => !x.first).map((x) => x.who).join(', ') : '') + ')');
  for (const r of all.filter((x) => x.kind === 'moyen')) {
    const k = r.ends.map((e) => e.inter.split(' ')[0]), a = k.indexOf('ann'), g = k.indexOf('gen'), s0 = r.starts[g + 1], s1 = r.starts[g];
    ok(a >= 0 && g === a + 1 && s0 && s1 && s0.gen !== s1.gen, r.cat + ' · moyen : une génération sur un cycle complet (' + k.join(' ') + (s0 && s1 ? ' · ' + s1.gen + ' → ' + s0.gen + ', ' + s1.ai.vMax + ' → ' + s0.ai.vMax + ' km/h' : '') + ')');
  }
  console.log(fails ? fails + ' échec(s)' : 'TOUT PASSE');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
