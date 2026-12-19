'use strict';
/* Audit 8 · Intersaison de carrière : ce que deviennent l'argent, les améliorations, la voiture et les écuries d'une saison à l'autre.
   Carrière pilote simulée par le jeu lui-même (comme tools/harness/pilote.js) : séances et courses simulées, fin de saison, offres.
   Deux profils : « fort » (forme au maximum, monte dès qu'une offre de la catégorie au-dessus arrive, achète au garage dès qu'il peut)
   et « moyen » (forme moyenne, reste, n'achète rien).
   Relevé au départ de chaque saison : argent, niveaux du garage, départements de R&D, points de développement, force de l'écurie,
   voiture du joueur face au plateau (vitesse de pointe, adhérence). À la fin : bilan, règlement, offres, texte de l'écran de bilan.
   Usage : node tools/audit/intersaison.js [--cats=gp,stock,gt,kart] [--seasons=5] */
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const CATS = arg('cats', 'gp,stock,gt,kart').split(','), NS = +arg('seasons', 5);
const SAVE0 = { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) };

(async () => {
  const br = await L.browser();
  for (const cat of CATS) for (const kind of ['fort', 'moyen']) {
    const { page, errs, ctx } = await L.open(br, 'fixedres=1', { storage: SAVE0, viewport: { width: 1280, height: 720 }, timeout: 90000 });
    const r = await page.evaluate(([cat, kind, NS]) => {
      const N = window.NASDES, G = N.Game, c0 = Career.start(1, 4100 + cat.length * 17 + (kind === 'fort' ? 1 : 2), { cat, skill: 50, seasonLen: 0, raceLen: 0 });
      G.root.career = c0; G.linkCareer();
      const cr = G.career, out = { starts: [], ends: [], moves: [], errs: [], buys: 0, spentGarage: 0 };
      const perf = (c) => { const p = N.carPerf(c); return { v: p.vMax * 3.6, g: p.grip, a: p.accel }; };
      const snap = () => {
        const d = Pilote.dcOf(cr), tr = cr.tr || [], my = tr[d.team], rk = tr.filter((x) => x > my).length + 1;
        return { season: cr.season, cat: cr.cat, div: cr.div, money: cr.money, up: Object.assign({}, G.profile.up), rd: { aero: cr.rd.aero, chassis: cr.rd.chassis, engine: cr.rd.engine, rel: cr.rd.rel, fac: cr.rd.fac },
          devPts: d.dev.pts, devSpent: d.dev.spent, team: TEAMS[d.team].name, tr: +(my || 0).toFixed(2), trRank: rk, trSpread: tr.length ? +(Math.max(...tr) - Math.min(...tr)).toFixed(2) : 0, status: d.status, years: d.years, salary: d.salary };
      };
      let guard = 0, lastSeason = 0;
      while (cr.season <= NS && guard++ < 400) {
        try {
          G.enterHub(); if (cr.summary) { G.hideSeason(); continue; }
          cr.coach.form = kind === 'fort' ? [1, 1, 1] : [0.5, 0.45, 0.55];
          const s0 = cr.season, first = cr.round === 0 && s0 !== lastSeason;
          const P = Weekend.prog(cr), main = Weekend.mainIdx(P);
          Weekend.simUpTo(G, main);
          G.startRace(G.raceSeed());
          if (first) {          // départ de saison : voiture du joueur face au plateau, à la première course
            lastSeason = s0; const s = snap(), me = perf(G.player), ai = G.cars.filter((c) => c !== G.player && !c.absent).map(perf);
            const avg = (k) => ai.reduce((a, x) => a + x[k], 0) / ai.length, mx = (k) => Math.max(...ai.map((x) => x[k]));
            s.me = { v: Math.round(me.v), g: +me.g.toFixed(1) }; s.ai = { v: Math.round(avg('v')), vMax: Math.round(mx('v')), g: +avg('g').toFixed(1), gMax: +mx('g').toFixed(1) }; s.aiProgV = +AIProg.v.toFixed(2);
            out.starts.push(s);
          }
          G.race.state = 'menu'; G.wkSimRace();
          document.getElementById('results').classList.remove('on');
          if (kind === 'fort') {          // achète au garage le moins cher tant qu'il peut
            for (let k = 0; k < 30; k++) {
              const opts = ['engine', 'tires', 'body', 'crew'].filter((x) => G.profile.up[x] < CFG.eco.maxLevel).map((x) => [x, G.upPrice(x, G.profile.up[x])]).sort((a, b) => a[1] - b[1]);
              if (!opts.length || cr.money < opts[0][1]) break; const m0 = cr.money, l0 = G.profile.up[opts[0][0]]; G.buy(opts[0][0], 1); if (G.profile.up[opts[0][0]] === l0) break; out.buys++; out.spentGarage += m0 - cr.money;          // au niveau 3 : la première voie
            }
          }
          for (const id of TECH.map((n) => n.id)) if (Career4.techState(cr, id) === 'ok') Career4.buyTech(cr, id);          // l'écurie dépense les points de développement
          if (cr.summary) {
            const sm = cr.summary, before = snap();
            G.showSeason(); const scr = document.getElementById('season').innerText.replace(/\s+\n/g, '\n').trim();
            const e = { season: sm.season, cat: cr.cat, rank: sm.rank, pts: sm.pts, prize: sm.prize, cReward: sm.cOk ? sm.cReward : 0, promo: sm.promo, res: sm.res, reg: sm.reg || '', money: cr.money,
              offers: cr.offers.map((o) => (o.cat ? o.cat + ':' : '') + TEAMS[o.team].name.split(' ')[0] + (o.status === 1 ? '(1er)' : '(2e)') + ' ' + o.years + 'a ' + o.salary), sponsorOffers: (cr.sponsorOffers || []).length, screen: scr.slice(0, 900), mails: (cr.mail || cr.inbox || []).length };
            out.ends.push(e);
            const d = Pilote.dcOf(cr), up = Pilote.nextCat(cr.cat); let pick = -1;
            if (kind === 'fort') pick = cr.offers.findIndex((o) => o.cat && o.cat === up);
            if (pick < 0 && (d.years <= 0 || kind === 'fort')) pick = cr.offers.findIndex((o) => o.renew); if (pick < 0 && d.years <= 0) pick = cr.offers.length ? 0 : -1;
            if (pick >= 0) { const o = cr.offers[pick]; Meta.acceptOffer(cr, pick); if (o.cat && o.cat !== e.cat) { const after = snap(); out.moves.push({ season: sm.season, from: e.cat, to: o.cat, before, after }); } }
            else cr.offers = [];
            G.hideSeason();
          }
        } catch (err) { out.errs.push(String(err && err.stack || err).split('\n').slice(0, 3).join(' | ')); break; }
      }
      return out;
    }, [cat, kind, NS]);
    console.log('\n=== ' + cat + ' · ' + kind + ' ===');
    for (const s of r.starts) console.log('  départ S' + s.season + ' ' + s.cat + ' div' + s.div + ' · ' + s.team + ' (force ' + s.tr + ', ' + s.trRank + 'e/7, écart des écuries ' + s.trSpread + ') · argent ' + s.money +
      ' · garage ' + Object.values(s.up).join('') + ' · R&D a' + s.rd.aero + ' c' + s.rd.chassis + ' m' + s.rd.engine + ' f' + s.rd.rel + ' usine' + s.rd.fac + ' · pts dév ' + s.devPts +
      ' · joueur ' + s.me.v + ' km/h adh ' + s.me.g + ' | IA moy ' + s.ai.v + ' (max ' + s.ai.vMax + ') adh ' + s.ai.g + ' (max ' + s.ai.gMax + ') · AIProg.v ' + s.aiProgV);
    for (const e of r.ends) console.log('  fin S' + e.season + ' ' + e.cat + ' P' + e.rank + ' ' + e.pts + ' pts · prime ' + e.prize + ' + contrat ' + e.cReward + ' + promo ' + e.promo + ' (' + e.res + ') · règlement ' + (e.reg || '—') + ' · solde ' + e.money + ' · offres [' + e.offers.join(' ; ') + '] · sponsors ' + e.sponsorOffers);
    for (const m of r.moves) console.log('  changement S' + m.season + ' ' + m.from + ' → ' + m.to + ' · argent ' + m.before.money + ' → ' + m.after.money + ' · garage ' + Object.values(m.before.up).join('') + ' → ' + Object.values(m.after.up).join('') +
      ' · R&D ' + JSON.stringify(m.before.rd) + ' → ' + JSON.stringify(m.after.rd) + ' · pts dév ' + m.before.devPts + ' → ' + m.after.devPts);
    if (kind === 'fort') console.log('  achats au garage : ' + r.buys + ' pour ' + r.spentGarage);
    if (r.ends[0]) console.log('  écran de bilan S1 :\n    ' + r.ends[0].screen.split('\n').filter(Boolean).join('\n    '));
    if (r.errs.length) console.log('  ERREUR ' + r.errs[0]);
    if (errs.length) console.log('  erreurs de page : ' + errs.slice(0, 2).join(' / '));
    await ctx.close();
  }
  await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });
