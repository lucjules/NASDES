'use strict';
/* Audit 8 · Lot G : le pilote-patron (docs/AUDIT_8.md, § 2.10) sur plusieurs saisons, simulées par le jeu lui-même (comme
   tools/audit/intersaison.js : séances et courses simulées, fin de saison par de vrais clics).
   Quatre profils : « fort » (pilote au maximum, gestion prudente), « moyen » (forme moyenne, gestion prudente), « faible » (fond du
   plateau, gestion prudente) et « dépensier » (forme moyenne, achète tout ce qu'il peut, budget de R&D au maximum).
   Gestion prudente : le meilleur coéquipier qui accepte et que l'écurie peut payer, tous les partenaires possibles, une réserve de trois
   courses de dépenses avant tout achat (usine, personnel), un budget de R&D qui laisse le compte à l'équilibre à la place habituelle.
   Relevé par saison : caisse (début, minimum, fin), recettes et dépenses par poste, dettes, pièces revendues, places, force de l'écurie,
   voiture sans garage face à la meilleure IA, voiture du coéquipier face à celle du joueur.
   Une seule carrière tirée au sort peut tomber sur un plateau difficile : si le profil « fort » manque de peu la grande écurie, deux autres
   carrières de la même catégorie sont jouées, et les deux doivent y arriver (deux sur trois).
   Usage : node tools/audit/patron.js [--cats=gp,stock,gt,kart] [--kinds=fort,moyen,faible,depensier,delegue (les trois services confiés à l'équipe)] [--seasons=N : 5 par défaut, 7 pour le profil fort : avec le plafond de dépenses, une grande écurie se construit en six ou sept saisons] [--detail=1] [--vrai=1 : vrais tours des IA, beaucoup plus long] */
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const CATS = arg('cats', 'gp,stock,gt,kart').split(','), KINDS = arg('kinds', 'fort,moyen,faible,depensier,delegue').split(','), SEAS = +arg('seasons', 0), DETAIL = arg('detail', '') === '1';
const SAVE0 = { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, qv: 4 } }) };
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };

(async () => {
  const br = await L.browser(), all = []; await L.server();
  const jobs = []; for (const cat of CATS) for (const kind of KINDS) jobs.push([cat, kind]);
  const run = async ([cat, kind, sd = 0], to = all) => {
    const { page, errs, ctx } = await L.open(br, 'fixedres=1', { storage: SAVE0, viewport: { width: 1000, height: 600 }, timeout: 90000 });
    if (arg('vrai', '') !== '1') await L.estimeSolo(page);
    const r = await page.evaluate(async ([cat, kind, NS, sd]) => {
      const N = window.NASDES, G = N.Game, $ = (id) => document.getElementById(id), tap = (el) => el && el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      const c0 = Career.start(1, sd + 5200 + cat.length * 23 + kind.length, { cat, skill: 50, seasonLen: 0, raceLen: 0, boss: { name: 'Écurie Banc', col: 0x0b1c3a, c2: 0xffd23f, cpt: 2 } });
      G.root.career = c0; G.linkCareer(); N.Hist.auto = mulberry32(11);
      const cr = G.career, out = { ns: NS, S: [], errs: [], W0: Patron.W(cr), start: cr.money, tm: [TEAMS[cr.boss.t].name, TEAMS[cr.boss.t].col, TEAMS[cr.boss.t].cpt] };
      /* mêmes gommes (type, température, usure), même plein et même endroit de la piste pour tous : on compare les voitures. L'adhérence
         dépend de l'endroit (jusqu'à 2 % d'écart entre deux places de grille), ce qui faussait la comparaison */
      const perf = (c) => { const k = [c.comp, c.tt, c.tire, c.fuel, c.pj]; c.comp = 1; c.tt = COMP[1].topt; c.tire = 0; c.fuel = FUEL.tank; c.pj = G.player.pj; const p = N.carPerf(c), r = { v: p.vMax * 3.6, g: p.grip }; [c.comp, c.tt, c.tire, c.fuel, c.pj] = k; return r; };
      const story = () => { for (let n = 0; n < 8 && $('story').classList.contains('on'); n++) tap($('stBtns').querySelector('[data-ch]')); };
      const frames = () => new Promise((ok) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => ok()))), 0));
      const FORM = { fort: [1, 1, 1], moyen: [0.5, 0.45, 0.55], faible: [0.15, 0.2, 0.15], depensier: [0.5, 0.45, 0.55], delegue: [0.5, 0.45, 0.55] }[kind], big = kind === 'depensier', team = kind === 'delegue';
      let guard = 0, last = 0, avg = kind === 'fort' ? 6 : kind === 'faible' ? 17 : 11, cur = null;
      const manage = () => {          // avant la première course de la saison : coéquipier, partenaires
        const B = () => Patron.budget(cr), base = B();
        for (const o of Patron.partOffers(cr).sort((a, b) => (b.p + b.x * 0.4) - (a.p + a.x * 0.4))) if (cr.boss.part.length < Patron.slots(cr)) Patron.signPart(cr, o.b);
        const me = cr.drivers[Patron.mid(cr)], L = Patron.cands(cr).filter((o) => o.st !== 'no' && o.d.skill > me.skill + 0.04).sort((a, b) => b.d.skill - a.d.skill);
        for (const o of L) { const b = B(), extra = o.wage - b.out.wage, gain = (o.d.skill - me.skill) * 0.35 * b.win; if (big || (extra < gain && b.fixed + Patron.payAt(cr, avg) * 1.6 > b.spend + extra)) { if (Patron.hire(cr, o.i)) break; } }
        return base;
      };
      const setRd = () => { const b = Patron.budget(cr), rest = b.spend - b.out.rd; let q = 0; for (let k = 1; k <= 3; k++) if (big || b.fixed + b.inn.bonus * 0.4 + Patron.payAt(cr, Math.max(1, avg)) + Patron.payAt(cr, Math.min(21, avg + 3)) - rest - Patron.rdCost(cr, k) > 0) q = k; cr.rd.budget = 0; while (q && !Patron.setRd(cr, q)) q--; };
      const shop = () => {
        for (let n = 0; n < 12; n++) {
          const res = big ? 0 : 3 * Patron.budget(cr).spend, L = [];
          if (Dev.facPrice(cr) && (cr.rd.fac | 0) < Patron.facMax(cr)) L.push(['fac', Dev.facPrice(cr)]);
          for (const p of ['eng', 'tech']) if (cr.staff[p] < STAFF.max) L.push([p, Patron.staffPrice(cr, p)]);
          { const o = ['engine', 'tires', 'body', 'crew'].filter((x) => G.profile.up[x] < CFG.eco.maxLevel).map((x) => [x, G.upPrice(x, G.profile.up[x])]).sort((a, b) => a[1] - b[1])[0]; if (o) L.push(['garage', o[1], o[0]]); }
          { const F = L.filter((q) => Patron.fits(cr, q[1])); cur.capped = cur.capped || F.length < L.length; L.length = 0; L.push(...F); }          // plafond de dépenses de la saison
          if (kind === 'fort') L.sort((a, b) => (a[0] === 'garage') - (b[0] === 'garage') || a[1] - b[1]); else L.sort((a, b) => a[1] - b[1]);          // le fort investit d'abord dans l'écurie
          const x = kind === 'fort' && L[0] && L[0][0] !== 'garage' && cr.rd.fac < Patron.facMax(cr) ? (cr.money >= L[0][1] + res ? L[0] : null) : L.find((q) => cr.money >= q[1] + res); if (!x) break;
          if (x[0] === 'fac') { if (!Dev.buyFac(cr)) break; } else if (x[0] === 'garage') { const l0 = G.profile.up[x[2]]; G.buy(x[2], 1); if (G.profile.up[x[2]] === l0) break; cur.garage++; continue; } else { cr.money -= x[1]; Inter.book(cr, 'staff', x[1]); cr.staff[x[0]]++; } cur.buy.push(x[0]);
        }
        for (const d of Dev.prof(cr).depts) if (Dev.deptState(cr, d) === 'ok' || Dev.deptState(cr, d) === 'free') Dev.start(cr, d);          // projets de R&D
        for (const id of TECH.map((n) => n.id)) if (Career4.techState(cr, id) === 'ok') Career4.buyTech(cr, id);          // points de développement
      };
      while (cr.season <= NS && guard++ < 300) {
        try {
          G.enterHub(); story(); if (cr.summary) { G.hideSeason(); continue; }
          cr.boss.auto = team ? { t: 1, p: 1, c: 1 } : { t: 0, p: 0, c: 0 }; cr.coach.form = FORM.slice();
          const first = cr.round === 0 && cr.season !== last;
          if (first) { last = cr.season; cur = { s: cr.season, cat: cr.cat, div: cr.div, m0: cr.money, min: cr.money, ranks: [], mr: [], debt: 0, sold: 0, buy: [], garage: 0, W: Math.round(Patron.W(cr)) }; if (team) Career4.manage(cr, true); else { manage(); shop(); } }
          if (team) Career4.manage(cr, true); else setRd();
          if (first) { const b = Patron.budget(cr), m = Patron.mate(cr); cur.even = b.even; cur.mate = m.name + ' ' + m.skill.toFixed(2) + ' (' + Patron.mateWage(cr) + ')'; cur.tr = +cr.tr[cr.boss.t].toFixed(2); cur.trR = cr.tr.filter((x) => x > cr.tr[cr.boss.t]).length + 1; cur.fac = cr.rd.fac | 0; cur.rd = ['aero', 'chassis', 'engine', 'rel'].map((k) => cr.rd[k] | 0).join(''); cur.st = cr.staff.eng + '/' + cr.staff.tech; cur.parts = cr.boss.part.map((p) => p.k).join('+'); cur.spon = b.inn.spon; }
          const P = Weekend.prog(cr), main = Weekend.mainIdx(P); Weekend.simUpTo(G, main); G.startRace(G.raceSeed());
          if (first) {
            const me = G.player, mate = G.cars[Meta.mateOf(cr)], ai = G.cars.filter((c) => c !== me && !c.absent), mx = (k, L) => Math.max(...L.map((c) => perf(c)[k])), U = G.profile.up, keep = Object.assign({}, U);
            cur.mateIn = !mate.absent; cur.liv = [mate.color, mate.accent]; const full = perf(me); for (const k in U) U[k] = 0; G.applyUpgrades(me); const bare = perf(me); Object.assign(U, keep); G.applyUpgrades(me);
            cur.edge = [+((bare.v / mx('v', ai) - 1) * 100).toFixed(2), +((bare.g / mx('g', ai) - 1) * 100).toFixed(2)]; const av = (k) => ai.filter((c) => c !== mate).reduce((a, c) => a + perf(c)[k], 0) / (ai.length - 1); cur.gap = mate.absent ? null : [+((full.v / perf(mate).v - 1) * 100).toFixed(2), +((full.g / perf(mate).g - 1) * 100).toFixed(2)]; cur.vsAvg = [+((perf(mate).v / av('v') - 1) * 100).toFixed(2), +((perf(mate).g / av('g') - 1) * 100).toFixed(2)];
          }
          G.race.state = 'menu'; G.wkSimRace(); const rp = G.report, k = rp && rp.career; $('results').classList.remove('on');
          cur.ranks.push(rp.rank); if (k) { cur.mr.push(k.boss ? k.boss.mate : 0); if (k.debt) cur.debt = Math.max(cur.debt, k.debt); cur.sold += (k.sold || []).length; }
          const v = cur.ranks.filter(Boolean); avg = Math.round(v.reduce((a, x) => a + x, 0) / Math.max(1, v.length)) || avg;
          if (!cr.summary) { cur.min = Math.min(cur.min, cr.money); shop(); }
          else {
            const sm = cr.summary; cur.rank = sm.rank; cur.res = sm.res; cur.fin = sm.fin; { const f = sm.fin; cur.use = +((f.garage + f.rd + f.fac + f.staff) / (cur.W * Math.max(6, Career.races(cr)) * PATRON_K.cap)).toFixed(2); } cur.ctr = sm.boss; cur.m1 = sm.fin.m1; cur.broke = sm.broke; cur.offers = cr.offers.map((o) => o.kind + ':' + (o.cat || TEAMS[o.team].name)); cur.mood = Math.round(cr.boss.mate.mo);
            G.showSeason(); for (let i = 0; i < 5 && cr.summary; i++) { story(); if (i === 2 && (cr.sponsorOffers || []).length) tap($('season').querySelector('[data-spon="0"]')); tap($('seGo')); await frames(); story(); }
            if (cr.summary) { cur.stuck = true; G.hideSeason(); } else cr.offers = [];
            out.S.push(cur);
          }
        } catch (err) { out.errs.push(String(err && err.stack || err).split('\n').slice(0, 4).join(' | ')); break; }
      }
      out.end = { money: cr.money, fac: cr.rd.fac, facMax: Patron.facMax(cr), staff: cr.staff.eng + cr.staff.tech, on: Patron.on(cr), value: Patron.value(cr) };
      return out;
    }, [cat, kind, SEAS || (kind === 'fort' ? 7 : 5), sd]);
    r.cat = cat; r.kind = kind; r.pageErrs = errs.length; r.err0 = errs[0]; to.push(r); await ctx.close();
  };
  const q = jobs.slice(), worker = async () => { while (q.length) await run(q.shift()); };
  await Promise.all([worker(), worker()]); all.sort((a, b) => jobs.findIndex((j) => j[0] === a.cat && j[1] === a.kind) - jobs.findIndex((j) => j[0] === b.cat && j[1] === b.kind));
  const grows = (r) => { const a = r.S[0], z = r.S[r.S.length - 1]; return !!a && !!z && Math.min(...r.S.map((s) => s.trR)) <= 4 && z.trR < a.trR; };
  for (const r of all.filter((x) => x.kind === 'fort' && !grows(x))) { r.again = []; await Promise.all([101, 202].map((sd) => run([r.cat, r.kind, sd], r.again))); }
  await br.close(); L.close();
  const pc = (x, w) => Math.round(100 * x / w) / 100;
  for (const r of all) {
    console.log('\n=== ' + r.cat + ' · ' + r.kind + ' · W ' + Math.round(r.W0) + ' · départ ' + r.start + ' (' + pc(r.start, r.W0) + ' W) · ' + r.tm.join(' '));
    for (const s of r.S) {
      const f = s.fin, w = s.W;
      console.log('  S' + s.s + ' ' + s.cat + ' div' + s.div + ' · W ' + w + ' · caisse ' + pc(s.m0, w) + ' → ' + pc(s.m1, w) + ' (min ' + pc(s.min, w) + ') · toi ' + s.ranks.join(',') + ' · 2e ' + s.mr.join(',') + ' · champ. P' + s.rank + ' ' + s.res + ' · constr. ' + (s.ctr ? s.ctr.cr : '?') + ' · force ' + s.tr + ' (' + s.trR + 'e) · équilibre P' + s.even + ' · plafond ' + Math.round(s.use * 100) + ' %' + (s.capped ? ' (atteint)' : '') + (s.debt ? ' · DETTE ' + pc(s.debt, w) : '') + (s.sold ? ' · revendu ' + s.sold : '') + (s.broke ? ' · FAUCHÉ' : '') + (s.stuck ? ' · BLOQUÉ' : ''));
      if (DETAIL) console.log('      en W : ' + Object.keys(f).filter((k) => !['s', 'm0', 'm1', 'wp', 'wn'].includes(k) && f[k]).map((k) => k + ' ' + pc(f[k], w)).join(' · ') + '\n      coéquipier ' + s.mate + ' moral ' + s.mood + ' · partenaires ' + s.parts + ' · usine ' + s.fac + ' personnel ' + s.st + ' R&D ' + s.rd + ' · achats ' + s.buy.join(',') + ' garage ' + s.garage + ' · sans garage face à la meilleure IA ' + s.edge.join(' / ') + ' %, avec garage face au coéquipier ' + (s.gap ? s.gap.join(' / ') + ' %' : 'absent') + ', coéquipier face à la moyenne des IA ' + (s.vsAvg || []).join(' / ') + ' %' + ' · offres ' + (s.offers.join(' ; ') || '—'));
    }
    if (r.errs.length || r.pageErrs) console.log('  ERREUR ' + (r.errs[0] || r.err0));
  }
  console.log('\n— critères de réception');
  const S = [].concat(...all.map((r) => r.S.map((s) => Object.assign({ who: r.cat + '/' + r.kind + ' S' + s.s, kind: r.kind }, s)))), bad = (L) => (L.length ? ' : ' + L.slice(0, 6).map((s) => s.who).join(', ') : '');
  ok(all.every((r) => !r.errs.length && !r.pageErrs && r.S.length === r.ns && r.end.on), 'aucune erreur, ' + [...new Set(all.map((r) => r.ns))].join(' ou ') + ' saisons jouées jusqu\'au bout, l\'écurie est toujours là');
  { const b = S.filter((s) => s.stuck); ok(!b.length, 'l\'intersaison se parcourt toujours' + bad(b)); }
  { const b = S.filter((s) => (s.kind === 'moyen' || s.kind === 'fort') && (s.debt || s.broke)); ok(!b.length, 'gérée prudemment par un pilote moyen ou fort, l\'écurie n\'a jamais de dette' + bad(b)); }
  { const b = S.filter((s) => s.kind === 'faible' && s.broke), n = S.filter((s) => s.kind === 'faible').length; ok(b.length <= n * 0.25, 'même au fond du plateau, elle s\'en sort (saisons finies endettées : ' + b.length + ' / ' + n + ')' + bad(b)); }
  for (const r of all.filter((x) => x.kind === 'moyen')) { const a = r.S[0], z = r.S[r.S.length - 1]; if (a && z) ok(z.m1 / z.W < 14 && r.S.some((s) => s.buy.length + s.garage), r.cat + ' · moyen : l\'argent se gagne et se dépense (caisse finale ' + pc(z.m1, z.W) + ' W, achats écurie + garage par saison ' + r.S.map((s) => s.buy.length + '+' + s.garage).join(', ') + ')'); }
  for (const r of all.filter((x) => x.kind === 'fort')) {
    const tr = (x) => x.S.map((s) => s.trR + 'e').join(' '), two = r.again || [];
    ok(grows(r) || (two.length === 2 && two.every((x) => grows(x) && !x.errs.length && !x.pageErrs)), r.cat + ' · fort : l\'écurie devient une grande écurie (force saison par saison ' + tr(r) + two.map((x) => ' ; autre carrière ' + tr(x)).join('') + ' : un changement de génération rebat la hiérarchie, constructeurs ' + r.S.map((s) => s.ctr.cr).join(' ') + ')');
  }
  { const b = S.filter((s) => s.use > 1.1); ok(!b.length && (!KINDS.includes('depensier') || S.some((s) => s.kind === 'depensier' && s.capped)), 'le plafond de dépenses arrête le dépensier, et personne ne le dépasse (au plus ' + Math.max(...S.map((s) => Math.round(s.use * 100))) + ' %)' + bad(b)); }
  for (const r of all.filter((x) => x.kind === 'fort')) { const m = Math.max(...r.S.map((s) => s.m1 / s.W)), up = r.S.some((s) => s.cat === 'freg'); ok(up || m < 16, r.cat + ' · fort : même en gagnant souvent, la caisse ne s\'entasse pas (au plus ' + pc(m, 1) + ' W en fin de saison)'); }
  for (const r of all.filter((x) => x.kind === 'depensier')) ok(r.S.every((s) => !s.stuck) && r.end.on, r.cat + ' · dépensier : jamais bloqué, même à sec (dettes ' + r.S.filter((s) => s.debt).length + ' saison(s), pièces revendues ' + r.S.reduce((a, s) => a + s.sold, 0) + ')');
  { const b = S.filter((s) => s.edge && (s.edge[0] > 2 || s.edge[1] > 2)); ok(!b.length, 'sans garage, la voiture du patron n\'a jamais plus de 2 % d\'avance sur la meilleure IA (au pire ' + Math.max(...S.map((s) => Math.max(...s.edge))) + ' %)' + bad(b)); }
  { const b = S.filter((s) => s.gap && Math.max(Math.abs(s.gap[0]), Math.abs(s.gap[1])) > 3.5); ok(!b.length, 'les deux voitures de l\'écurie se valent (au pire ' + Math.max(...S.filter((s) => s.gap).map((s) => Math.max(Math.abs(s.gap[0]), Math.abs(s.gap[1])))) + ' % d\'écart)' + bad(b)); }
  { const b = S.filter((s) => !s.mateIn || s.liv[0] !== 0x0b1c3a || s.liv[1] !== 0xffd23f); ok(!b.length, 'le coéquipier court, aux couleurs de l\'écurie' + bad(b)); }
  console.log(fails ? fails + ' échec(s)' : 'TOUT PASSE'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
