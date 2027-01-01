'use strict';
/* =====================================================================
   Refonte F1 25, lot 7 · CE QUE LA COURSE T'A DONNÉ (écran d'arrivée d'une carrière ; docs/POINTS.md, « L'écran d'après-course »)
   À gauche des résultats, un seul bloc animé : ta place, puis les compteurs de 13r-compteurs.js qui montent l'un après l'autre. Chaque ligne dit
   combien, pourquoi, et à quoi ça sert ; un appui l'ouvre et montre le détail. Les chiffres viennent de Game.settleRace (report.career.cnt, photo des
   compteurs avant et après la course) : la somme du détail fait toujours le total affiché.
   ===================================================================== */
{
  const G = Game, STEP = 0.55, COUNT = 0.6;          // secondes entre deux lignes ; durée d'un compteur qui monte
  const g = (lab, val, cls) => '<div class="g' + (cls ? ' ' + cls : '') + '"><span>' + lab + '</span><em>' + val + '</em></div>', gm = (lab, n, cls) => g(lab, (n < 0 ? '−' : '+') + fmtMoney(Math.abs(n)), cls || (n < 0 ? 'neg' : ''));
  const sg = (n, d) => (n > 0 ? '+' : n < 0 ? '−' : '') + (d ? Math.abs(n).toFixed(d).replace('.', I18N.lang === 'en' ? '.' : ',') : fmtInt(Math.abs(n)));
  let t0 = null, key = '', open = {}, raf = 0;

  Object.assign(G, {
    /* toutes les lignes d'argent de la course ; « Autres » complète si une somme n'a pas la sienne */
    bilanMoney(r) {
      const c = r.career, b = c.boss, q = c.meta || {}, k = c.costs || {}, L = [], add = (t, n) => { if (n) L.push([t, Math.round(n)]); }, sal = !b && q.salary > 0 ? q.salary : 0;
      add(r.out ? T('Abandon') : T('Prime de la {r} place', { r: ord(r.rank) }), r.payPos); add(T('Salaire'), sal);
      if (r.passPay) add(T('Dépassements × {n}', { n: r.passes }) + (r.passes > CFG.eco.passCap ? ' ' + T('(plafonné)') : ''), r.passPay);
      for (const o of r.sponsors) if (o.done) add(escH(o.brand) + ' · ' + escH(o.text), o.reward);
      add(T('Rival ★ {n}', { n: escH(c.rival) }) + ' · ' + T('devancé'), r.rivalPay); add(T(b ? 'Sponsor principal' : 'Sponsor de saison'), c.spon); add(T('Produits dérivés'), c.merch);
      if (b) { add(T('Deuxième voiture') + ' · ' + (b.mate ? 'P' + b.mate : T('abandon')), b.car2); for (const p of b.part) add(escH(p.b) + (p.k === 'fix' ? '' : ' ' + (p.ok ? '✓' : '✗')), p.n); add(T('Primes de l\'équipe'), -b.prim); add(T('Salaires des pilotes'), -b.wage); }
      add(T('Salaire du coéquipier'), -(c.mate || 0)); add(T('Personnel'), -(q.wages || 0)); add(T('Inscription'), -(k.entry || 0)); add(T('Pneus et entretien'), -((k.tyres || 0) + (k.parts || 0))); add(T('Réparations'), -(k.repair || 0));
      if (c.sold && c.sold.length) add(T('Améliorations revendues'), c.sold.reduce((a, x) => a + x.back, 0));
      const net = c.cnt.m1 - c.cnt.m0; add(T('Autres'), net - L.reduce((a, x) => a + x[1], 0)); return { L, net };
    },
    /* une ligne de l'écran : symbole, nom, montant qui monte, raison ; dessous, le détail replié */
    bilanRow(i, id, val, o) {
      const cr = this.career, n = Compteurs.N[id];
      return '<div class="rb rb-' + id + (o.dim ? ' dim' : '') + '" style="--i:' + i + '" data-rb="' + id + '" role="button" tabindex="0" aria-expanded="' + !!open[id] + '">' + Compteurs.ic(id, 26) + '<div class="rbt"><span>' + T(n) + '</span><small>' + o.why + '</small>' + (o.bar != null ? '<i class="rbar"><u style="--v:' + clamp(o.bar[1], 0, 100) + '%;--v0:' + clamp(o.bar[0], 0, 100) + '%"></u></i>' : '') + '</div><div class="rbv"><b' + (o.neg ? ' class="neg"' : '') + ' data-n="' + (o.n || 0) + '" data-f="' + (o.f || '') + '">' + val + '</b><small>' + (o.tot || '') + '</small></div><s>▾</s></div>' +
        '<div class="rbd"' + (open[id] ? '' : ' hidden') + '>' + (o.det || '') + '<div class="note">' + Compteurs.why(cr, id) + '</div></div>';
    },
    bilanHtml(r) {
      const cr = this.career, c = r.career, X = c.cnt, p = this.player, own = X.key === 'fans', M = this.bilanMoney(r), P = (x) => (x ? 'P' + x : T('ABD')), up = c.before - c.after, gain = p.grid > 0 && r.rank ? p.grid - r.rank : 0; let i = 1;
      const pod = r.rank && r.rank <= 3 && isPod(r.rank) ? ' m' + r.rank : '';
      /* la place */
      if (!r.out && !r.tour) $('resSub').textContent = T(c.venue) + ' · ' + T('{n} pilotes', { n: this.order.length }) + ' · ' + T('temps {t}', { t: fmtTime(p.finishTime) });          // la place est juste dessous, en grand
      let h = '<div class="rbil"><div class="rbp' + pod + (r.out ? ' out' : '') + '" style="--i:0"><b>' + (r.out ? T('ABD') : ord(r.rank)) + '</b><div><span>' + T(r.out ? 'Abandon' : r.rank === 1 ? 'Victoire' : pod ? 'Podium' : 'Ta place') + '</span><small>' +
        (r.out ? T(c.pts > 0 ? 'Ici, même un abandon rapporte quelques points.' : 'Les points vont à ceux qui finissent.') : !(p.grid > 0) ? '' : gain > 0 ? T(gain > 1 ? 'Parti {a} : {n} places gagnées' : 'Parti {a} : {n} place gagnée', { a: ord(p.grid), n: gain }) : gain < 0 ? T(gain < -1 ? 'Parti {a} : {n} places perdues' : 'Parti {a} : {n} place perdue', { a: ord(p.grid), n: -gain }) : T('Parti {a} : place tenue', { a: ord(p.grid) })) + '</small></div></div>';
      /* les points */
      { const D = c.duel, det = (c.stagePts ? g(T('Dont points de manches'), '+' + c.stagePts) : '') + (D ? g(T('Duel avec {n}', { n: D.n }), P(D.a) + ' · ' + P(D.b), D.a && (!D.b || D.a < D.b) ? 'ok' : '') + (D.r ? g(T('Duel de la saison'), T('courses {a}-{b} · qualifs {c}-{d}', { a: D.r[0], b: D.r[1], c: D.q[0], d: D.q[1] })) : '') : '') + (c.ctr ? g(T(Meta.ctr(cr, 'Constructeurs')), ord(c.ctr)) : '') +
          (c.dnq ? '<div class="note">' + T('{n} pilotes non qualifiés pour cette course : ils sont classés derrière.', { n: c.dnq }) + '</div>' : '') + (c.coach ? '<div class="note">' + T('Adaptation : adversaires {n} % d\'allure.', { n: (c.coach > 0 ? '+' : '') + String(c.coach).replace('.', ',') }) + '</div>' : '');
        const pt = c.pts + (c.stagePts || 0); h += this.bilanRow(i++, 'points', '+' + fmtInt(pt), { n: pt, dim: !pt, why: T('Championnat : {r}', { r: ord(c.after) }) + (up > 0 ? ' <u class="up">▲' + up + '</u>' : up < 0 ? ' <u class="dn">▼' + -up + '</u>' : ''), tot: T('{n} en tout', { n: fmtInt(X.pts) }), det }); }
      /* les pièces (sous contrat), puis la note : l'écurie, ou les fans pour un patron */
      if (X.p1 != null && c.pil) {
        const n = X.p1 - X.p0; h += this.bilanRow(i++, 'pieces', '+' + fmtInt(n), { n, why: T(r.out ? 'Ta course et la prime de l\'écurie' : 'Ta {r} place et la prime de l\'écurie', { r: r.rank ? ord(r.rank) : '' }), tot: T('{n} en tout', { n: fmtInt(X.p1) }), det: g(r.out ? T('Course terminée trop tôt') : T('Ta {r} place', { r: ord(r.rank) }), '+' + c.pil.race) + g(T('Prime de l\'écurie : plus elle est mal classée, plus elle reçoit'), '+' + c.pil.grant) });
      }
      if (X.key && (c.pil || own || X.t1 !== X.t0)) {          // un sprint ne change pas la confiance
        const d = X.t1 - X.t0, dec = own ? 1 : 0, bm = c.bossMate, z = Math.abs(d) < (own ? 0.05 : 0.5);
        h += this.bilanRow(i++, X.key, z ? '=' : sg(d, dec), { n: d, f: own ? 'd1' : '', neg: d < 0 && !z, why: own ? T('Tes deux voitures : {a} et {b}', { a: P(r.out ? 0 : r.rank), b: P(bm && !bm.out ? bm.rank : 0) }) : T(d < 0 && this.orderLoss ? 'Une consigne ignorée' : d > 0 ? 'Une course qui rassure' : z ? 'Une course normale' : r.out ? 'Un abandon déçoit' : 'Elle attendait mieux'), tot: T('{n} sur 100', { n: Math.round(X.t1) }), bar: [X.t0, X.t1], det: own ? g(T('Prochain palier'), (() => { const nx = PATRON_FAN.find((q) => X.t1 < q.n); return nx ? nx.n + ' · ' + T(nx.t) : T('tout est ouvert'); })()) : g(T('Pour garder ton volant'), String(Pilote.KEEP)) + g(T('Pour la catégorie au-dessus'), '60') });
      }
      /* l'argent */
      { const miss = r.sponsors.filter((o) => !o.done);
        h += this.bilanRow(i++, 'argent', (M.net < 0 ? '−' : '+') + fmtMoney(Math.abs(M.net)), { n: M.net, f: 'eur', neg: M.net < 0, why: (() => { const L = M.L.filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]); return L.length ? T('Surtout : {t}', { t: L[0][0] }) : T('Rien gagné cette fois'); })(), tot: T('{m} en tout', { m: fmtMoney(X.m1) }), det: '<div class="rbm">' + M.L.map((x) => gm(x[0], x[1])).join('') + g(T('TOTAL'), (M.net < 0 ? '−' : '+') + fmtMoney(Math.abs(M.net)), 'tot') + '</div>' + (r.spent > 0 ? '<div class="note">' + T('Déjà payé aux stands') + ' : ' + fmtMoney(r.spent) + '</div>' : '') + miss.map((o) => '<div class="note">✗ ' + escH(o.brand) + ' · ' + escH(o.text) + '</div>').join('') }); }
      if (typeof Patron !== 'undefined' && Patron.ace(cr)) h += '<div class="coachnote">' + T('Tu conduisais {d}, ton pilote engagé : les points du championnat sont les siens, mais XP, fans et interviews restent tes compteurs personnels.', { d: escH(Patron.ace(cr)) }) + '</div>';          /* C34 v3 : explicite jusqu'au bilan (était dans bilanMoney, où cr et h n'existent pas : erreur à chaque bilan) */
      if (c.sold && c.sold.length) h += '<div class="coachnote">' + T('Pas assez d\'argent : {n} amélioration(s) revendue(s) à moitié prix.', { n: c.sold.length }) + '</div>';
      if (c.debt) h += '<div class="coachnote"><b>' + T('Dette : {m}. Si elle n\'est pas remboursée en fin de saison, pas de montée — ou une descente.', { m: fmtMoney(c.debt) }) + '</b></div>';
      if (c.aiLog && (c.aiLog.out || Object.keys(c.aiLog.strat).length)) h += '<div class="coachnote">' + T('Journal des adversaires : {n} abandon(s) · stratégies d\'arrêt {s}.', { n: c.aiLog.out, s: Object.keys(c.aiLog.strat).map((k) => T({ early: 'tôt', late: 'tard', two: 'deux pneus', save: 'économie', std: 'standard' }[k] || k) + ' ×' + c.aiLog.strat[k]).join(', ') }) + '</div>';
      if (c.meta && c.meta.record) h += '<div class="rbn" style="--i:' + i + '">★ ' + T('Record du circuit !') + '</div>';
      /* et maintenant ? ce qu'on peut s'offrir avec */
      for (const a of c.auto || []) h += '<div class="rbn auto" style="--i:' + i + '">' + T('Ton équipe s\'en sert déjà : {p}, prête le {d}', { p: escH(a.n), d: a.d }) + '</div>';
      if (c.done) h += '<div class="rbn" style="--i:' + i + '"><b>' + T('Dernière manche de la saison : le bilan arrive.') + '</b></div>';
      else { const n = this.bilanCan(cr); if (n) h += '<div class="rbn go" style="--i:' + i + '" data-rb="car" role="button" tabindex="0"><b>' + T(n > 1 ? '{n} améliorations à ta portée' : '{n} amélioration à ta portée', { n }) + '</b><span>' + T('Voir la voiture ▸') + '</span></div>'; }
      return h + '</div>';
    },
    /* améliorations qu'on peut lancer tout de suite */
    bilanCan(cr) { let n = 0; if (Dev.on(cr) && !(Career4.canDeleg(cr) && cr.deleg)) for (const s of Dev.shelves(cr)) for (const k of s.L) if (Dev.state(cr, k) === 'ok') n++; return n; },
    /* les lignes arrivent l'une après l'autre (CSS, --i) et leurs nombres montent ; tout est là d'un coup si les animations sont coupées */
    bilanRun(r) {
      const el = $('resGains').querySelector('.rbil'), id = this.career.id + ':' + r.career.cnt.m1 + ':' + this.profile.raceNo; if (!el) return;
      if (key !== id) { key = id; t0 = null; open = {}; }
      if (!$('results').classList.contains('on') || document.body.classList.contains('podium')) { el.classList.add('wait'); return; }
      el.classList.remove('wait');
      if (t0 == null) t0 = performance.now() / 1000 - (this.profile.opt.motion ? 99 : 0);
      const T1 = (el.querySelectorAll('.rb').length + 1) * STEP + COUNT, tick = () => {
        raf = 0; const e = $('resGains').querySelector('.rbil'), t = performance.now() / 1000 - t0; if (!e || !$('results').classList.contains('on')) return;
        if (t > T1 + 0.4) { e.classList.add('fin'); for (const b of e.querySelectorAll('.rbv b')) if (b._v) { b.textContent = b._v; b._v = ''; } return; }
        e.style.setProperty('--t', t.toFixed(2) + 's');
        e.querySelectorAll('.rb').forEach((q, j) => { const b = q.querySelector('.rbv b'), n = +b.dataset.n, u = clamp((t - (j + 1) * STEP) / COUNT, 0, 1), k = 1 - Math.pow(1 - u, 3); if (b._v == null) b._v = b.textContent; if (!n || !b._v) return; const v = n * k, f = b.dataset.f; const s = u >= 1 ? b._v : f === 'eur' ? (n < 0 ? '−' : '+') + fmtMoney(Math.abs(v)) : sg(v, f === 'd1' ? 1 : 0) || '0'; if (b.textContent !== s) b.textContent = s; if (u > 0 && !q._s) { q._s = 1; if (n > 0 && t < T1) Sound.beep(620 + 130 * j, 0.07, 0.1); } });
        raf = requestAnimationFrame(tick);
      };
      if (!raf && !el.classList.contains('fin')) tick();
    },
    /* un appui : la ligne s'ouvre (et l'animation est finie) ; « améliorations à ta portée » mène à la page Voiture */
    bilanTap(k) { t0 = performance.now() / 1000 - 99; if (k === 'car') { this.careerContinue(true); return; } open[k] = !open[k]; const b = $('resGains').querySelector('.rb[data-rb="' + k + '"]'); if (!b) return; b.setAttribute('aria-expanded', !!open[k]); b.nextElementSibling.hidden = !open[k]; $('resGains')._h = ''; this.drawResults(); }
  });
  const hit = (e) => { const x = e.target.closest ? e.target.closest('[data-rb]') : null; if (x) { e.preventDefault(); e.stopPropagation(); G.bilanTap(x.dataset.rb); } };
  $('resGains').addEventListener('click', hit); $('resGains').addEventListener('keydown', (e) => { if (e.key === ' ') hit(e); });
}
Object.assign(I18N.en, {
  'Prime de la {r} place': '{r} place prize', 'Améliorations revendues': 'Upgrades sold back', 'Autres': 'Other', 'Salaire du coéquipier': 'Teammate salary', 'devancé': 'beaten', 'Ta place': 'Your position', 'Les points vont à ceux qui finissent.': 'Points go to those who finish.', 'Ici, même un abandon rapporte quelques points.': 'Here, even a retirement earns a few points.',
  'Parti {a} : {n} places gagnées': 'Started {a}: {n} places gained', 'Parti {a} : {n} place gagnée': 'Started {a}: {n} place gained', 'Parti {a} : {n} places perdues': 'Started {a}: {n} places lost', 'Parti {a} : {n} place perdue': 'Started {a}: {n} place lost', 'Parti {a} : place tenue': 'Started {a}: place held',
  'Dont points de manches': 'Including stage points', 'Championnat : {r}': 'Championship: {r}', '{n} en tout': '{n} in total', '{m} en tout': '{m} in total', '{n} sur 100': '{n} out of 100', 'Ta course et la prime de l\'écurie': 'Your race and the team grant', 'Ta {r} place et la prime de l\'écurie': 'Your {r} place and the team grant',
  'Course terminée trop tôt': 'Race ended too early', 'Ta {r} place': 'Your {r} place', 'Prime de l\'écurie : plus elle est mal classée, plus elle reçoit': 'Team grant: the lower it ranks, the more it gets', 'Tes deux voitures : {a} et {b}': 'Your two cars: {a} and {b}', 'Une course qui rassure': 'A reassuring race', 'Une consigne ignorée': 'A team order ignored', 'Une course normale': 'A normal race', 'Un abandon déçoit': 'A retirement disappoints', 'Elle attendait mieux': 'It expected better',
  'Ton équipe s\'en sert déjà : {p}, prête le {d}': 'Your team is already using it: {p}, ready on {d}', '{n} pilotes': '{n} drivers', 'temps {t}': 'time {t}', 'Prochain palier': 'Next step', 'Pour garder ton volant': 'To keep your seat', 'Pour la catégorie au-dessus': 'For the category above', 'Surtout : {t}': 'Mostly: {t}', 'Rien gagné cette fois': 'Nothing earned this time',
  '{n} améliorations à ta portée': '{n} upgrades within reach', '{n} amélioration à ta portée': '{n} upgrade within reach', 'Voir la voiture ▸': 'See the car ▸'
});
