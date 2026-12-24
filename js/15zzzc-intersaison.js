'use strict';
/* =====================================================================
   Audit 8 (lot J) · INTERSAISON (interface ; la logique est dans 13k-intersaison.js)
   Cinq écrans courts à la fin de chaque saison, qu'on peut tous passer :
   1. Bilan sportif : classements, duel avec le coéquipier, objectif de l'écurie, statut de 1er ou 2e pilote avant et après ;
   2. Bilan financier : recettes et dépenses de la saison, solde, comparaison avec la saison d'avant (le « TOTAL » des seules primes
      de fin de saison disparaît) ;
   puis le récit de fin de saison (« Les écuries s'intéressent à toi… » arrivait après les offres) ;
   3. Contrats : les offres d'écuries et le sponsor de saison sur le même écran, avec l'explication avant le choix ;
   4. Ce qui change : génération et règlement, nouvelle voiture, hiérarchie des écuries, retraites et nouveaux pilotes ;
   5. Pré-saison : la voiture, des essais d'hiver facultatifs, les objectifs.
   Et, au garage, ce que l'argent du pilote peut acheter : préparateur et simulateur, agent.
   ===================================================================== */
(() => {
  const G = Game, STEPS = ['Bilan sportif', 'Finances', 'Contrats', 'Ce qui change', 'Pré-saison'];
  const row = (a, b, cls) => '<div class="row2' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><em>' + b + '</em></div>';
  const card = (title, body, cls) => '<div class="pcard' + (cls ? ' ' + cls : '') + '">' + (title ? '<h3>' + title + '</h3>' : '') + body + '</div>';
  const note = (t) => '<div class="note">' + t + '</div>';
  const stars = (v, n) => { const k = Math.round(clamp(v, 0, 1) * n); return '<span class="star">' + '★'.repeat(k) + '<span style="opacity:.25">' + '★'.repeat(n - k) + '</span></span>'; };
  const money = (n) => (n < 0 ? '−' : '') + fmtMoney(Math.abs(n));
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtMoney(Math.abs(n));
  const stat = (s) => T(s === 1 ? '1er pilote' : '2e pilote');
  const KIND = { promo: 'Catégorie au-dessus', academy: 'Académie', alt: 'Autre discipline', renew: 'Renouvellement', champ: 'Offre de champion', agent: 'Par ton agent', seat: 'Volant payant', bossup: 'Engager ton écurie', bosssell: 'Vendre et signer' };
  const OUT = new Set(Inter.FIN_OUT);          // comptes qui sont des dépenses
  const catName = (id) => (CAT[id] ? T(CAT[id].name) : id);

  Object.assign(G, {
    /* ---------- les cinq écrans (Game.showSeason, 15-game.js, ouvre ; Game.afterSeason ferme) ----------
       l'étape en cours est gardée dans le résumé (m.ui) : un rechargement reprend au même écran, sans rejouer le récit */
    seUi(m) { if (!m.ui || typeof m.ui !== 'object') m.ui = { st: 0, mx: 0, sty: false, sg: '' }; return m.ui; },
    renderSeason() {
      const cr = this.career, m = cr.summary; if (!m) return;
      const u = this.seUi(m), i = clamp(u.st | 0, 0, STEPS.length - 1); u.mx = Math.max(u.mx | 0, i);
      $('seSteps').innerHTML = STEPS.map((s, k) => '<div class="chip' + (k === i ? ' on' : '') + (k > u.mx ? ' off' : '') + '" data-se="' + k + '" role="button">' + (k + 1) + ' · ' + T(s) + '</div>').join('');
      [this.seSport, this.seMoney, this.seDeals, this.seChanges, this.sePre][i].call(this, cr, m);
      $('seBack').style.visibility = i > 0 ? '' : 'hidden';
      $('seGo').textContent = i < STEPS.length - 1 ? T('SUIVANT') + ' ›' : T('COMMENCER LA SAISON {n}', { n: cr.season });
      $('seSkip').style.display = i < STEPS.length - 1 ? '' : 'none';
    },
    /* 1. bilan sportif */
    seSport(cr, m) {
      const C = CFG.career, dv = C.divs[m.div], dc = cr.dc || {}, last = (dc.seasons || []).filter((x) => x.season === m.season).pop();
      $('seTitle').textContent = T(m.res === 'promo' ? 'PROMOTION !' : m.res === 'releg' ? 'RELÉGATION' : m.rank === 1 ? 'CHAMPION !' : 'FIN DE SAISON');
      $('seSub').textContent = T('{d} · saison {s} · classement final : {r} avec {p} points', { d: T(dv.name), s: m.season, r: ord(m.rank), p: m.pts });
      let h = row(T('Classement final'), ord(m.rank) + ' · ' + T('{n} pts', { n: m.pts }));
      if (last) h += row(T('Victoires · podiums · pôles'), last.wins + ' · ' + last.pods + ' · ' + last.poles);
      if (m.teams && m.teams.length && m.mt >= 0) { const k = m.teams.findIndex((r) => r.t === m.mt); if (k >= 0) h += row(T('Ton écurie chez les constructeurs'), ord(k + 1)); }
      if (m.h2h) { const mate = cr.drivers[Meta.mateOf(cr)]; h += row(T('Duel avec {m}', { m: mate ? escH(mate.name) : T('ton coéquipier') }), T('qualifs {a}–{b} · courses {c}–{d}', { a: m.h2h.q[0], b: m.h2h.q[1], c: m.h2h.r[0], d: m.h2h.r[1] }), m.h2h.r[0] + m.h2h.q[0] * 0.5 > m.h2h.r[1] + m.h2h.q[1] * 0.5 ? 'ok' : 'no'); }
      if (m.goal) h += row((m.goal.ok ? '✓ ' : '✗ ') + T('Objectif de l\'écurie'), escH(Pilote.goalText(m.goal)), m.goal.ok ? 'ok' : 'no');
      if (m.status0) h += row(T('Statut'), m.status0 === m.status ? stat(m.status) : stat(m.status0) + ' → ' + stat(m.status), m.status < m.status0 ? 'ok' : m.status > m.status0 ? 'no' : '');
      if (m.cId) h += row((m.cOk ? '✓ ' : '✗ ') + T('Sponsor'), '<b>' + escH(T(m.cBrand)) + '</b> · ' + escH(Career.contractText(m.cId, m.cTarget)), m.cOk ? 'ok' : 'no');
      { const n = Journal.latest(cr); if (n && n.k === 's' && n.s === m.season) h += '<div class="jline" style="margin:10px 0 0"><small>' + T('La Gazette du paddock') + '</small><b>' + escH(Journal.title(cr, n)) + '</b></div>'; }          // le titre du journal ; l'article est dans la page Journal
      $('seInfo').innerHTML = card(T('TA SAISON'), h);
      $('seTable').innerHTML = '<h3 class="seh">' + T('CLASSEMENT FINAL') + '</h3>' + this.standRows(m.top.map((r) => ({ id: r.id, p: r.p, w: r.w })), { rival: -1 }, dv) +
        (m.teams && m.teams.length ? '<h3 class="seh">' + T('CONSTRUCTEURS') + '</h3>' + this.teamRows(m.teams, m.mt, 3) : '');
    },
    /* 2. bilan financier */
    seMoney(cr, m) {
      const C = CFG.career, nd = C.divs[cr.div], f = m.fin;
      $('seTitle').textContent = T('BILAN FINANCIER'); $('seSub').textContent = T('Saison {s} · ce que tu as gagné, ce que tu as dépensé', { s: m.season });
      let h;
      if (f) {
        const own = Patron.on(cr) || f.ctr || f.car2, ln = (k, lab) => (f[k] ? row(T(lab), signed(OUT.has(k) ? -f[k] : f[k])) : '');          // audit 8 (lot G) : la caisse du pilote-patron
        h = card(T('RECETTES'), ln('sal', 'Salaire') + ln('race', 'Gains en course') + ln('car2', 'Primes de la deuxième voiture') + ln('spon', 'Sponsors') + ln('part', 'Partenaires') + ln('merch', 'Produits dérivés') + ln('ctr', 'Prime des constructeurs') + ln('sale', 'Vente de l\'écurie') + (f.oth > 0 ? row(T('Autres rentrées (séries parallèles, presse, pièces revendues)'), signed(f.oth)) : '') +
          (f.prize ? row(T('Primes de fin de saison'), signed(f.prize)) + '<div class="note" style="margin:-2px 0 4px">' + T('classement {a} · objectif du sponsor {b} · promotion {c}', { a: fmtMoney(m.prize), b: fmtMoney(m.cOk ? m.cReward : 0), c: fmtMoney(m.promo) }) + '</div>' : '') +
          row(T('Total des recettes'), signed(f.inT), 'tot'));
        h += card(T('DÉPENSES'), (f.outT ? ln('garage', own ? 'Garage' : 'Garage de ton écurie') + ln('wage', 'Salaire du coéquipier') + ln('staff', 'Personnel') + ln('rd', 'R&D et pièces') + ln('fac', 'Usine') + ln('team', 'Achat d\'écurie et droits d\'entrée') + ln('prep', 'Préparateur et simulateur') + ln('agent', 'Agent') + ln('seat', 'Volant payant') + ln('costs', own ? 'Frais des deux voitures' : 'Frais de course') + (f.oth < 0 ? row(T('Autres dépenses'), signed(f.oth)) : '') : note(T('Aucune dépense cette saison.'))) + row(T('Total des dépenses'), signed(-f.outT), 'tot'));
        h += card(T('SOLDE'), row(T('Au début de la saison'), money(f.m0)) + row(T('À la fin'), money(f.m1)) + row(T('Différence'), signed(f.m1 - f.m0), f.m1 >= f.m0 ? 'ok' : 'no') +
          (m.finPrev ? note(T('Saison {s} : {a} de recettes, {b} de dépenses.', { s: m.finPrev.s, a: fmtMoney(m.finPrev.inT), b: fmtMoney(m.finPrev.outT) })) : note(T('Première saison comptée : la comparaison viendra l\'an prochain.'))));
      } else {          // résumé d'avant le lot J (sauvegarde ancienne) : les primes seules
        h = card(T('PRIMES DE FIN DE SAISON'), row(T('Prime de classement ({r})', { r: ord(m.rank) }), '+' + fmtMoney(m.prize)) + (m.cId ? row(T(m.cBrand), m.cOk ? '+' + fmtMoney(m.cReward) : '✗') : '') + (m.promo ? row(T('Prime de promotion'), '+' + fmtMoney(m.promo)) : '') + row(T('Solde'), fmtMoney(cr.money), 'tot'));
      }
      $('seInfo').innerHTML = h;
      $('seTable').innerHTML = card(T('SAISON SUIVANTE'), '<div class="big" style="color:' + nd.col + '">' + T(nd.name) + '</div>' + note(T(m.res === 'promo' ? 'Tu montes d\'une division : adversaires plus rapides, gains plus élevés.' : m.res === 'releg' ? 'Tu redescends d\'une division. Améliore la voiture et reviens plus fort.' : 'Tu restes dans la même division.'))) +
        card(T('À QUOI SERT TON ARGENT'), Patron.on(cr) ? '<ul class="seul"><li>' + T('L\'usine et le personnel : la force de ton écurie d\'une saison à l\'autre, donc celle de tes deux voitures.') + '</li><li>' + T('Le budget de R&D : les pièces de la saison.') + '</li><li>' + T('Le coéquipier : ses primes de course et ses points chez les constructeurs.') + '</li><li>' + T('Le garage : ta voiture. Les deux partagent l\'atelier : la moins bonne rattrape les deux tiers de son retard sur l\'autre.') + '</li><li>' + T('Le préparateur et le simulateur : de l\'expérience dans la compétence de ton choix (garage).') + '</li></ul>' : '<ul class="seul"><li>' + T('Le garage de ton écurie : la voiture garde {k} % de ses améliorations d\'une saison à l\'autre (moins lors d\'une nouvelle génération), et elles restent à l\'écurie si tu pars.', { k: Math.round(INTER_KEEP * 100) }) + '</li><li>' +
          T('Le préparateur et le simulateur : de l\'expérience dans la compétence de ton choix (garage).') + '</li><li>' + T('Un agent : de meilleures offres et une offre de plus (garage).') + '</li><li>' + T('Un volant payant : une place dans une écurie plus forte, contre un apport (contrats).') + '</li></ul>');
    },
    /* 3. contrats : offres d'écuries et sponsor de saison */
    seDeals(cr, m) {
      const dc = cr.dc || {}, t = TEAMS[dc.team != null ? dc.team : cr.team], dId = catDisc(cr).id;
      $('seTitle').textContent = T('CONTRATS');
      $('seSub').textContent = T('Les écuries te font leurs offres : signe celle qui te plaît, ou garde ton contrat. Choisis ensuite le sponsor de ta saison. Tu retrouveras les offres dans ÉCURIE.');
      const own = Patron.on(cr); if (own) $('seSub').textContent = T('Ton coéquipier, tes partenaires et ton sponsor pour la saison qui vient. Tout se retrouve ensuite dans l\'onglet Écurie du QG.');          // audit 8 (lot G)
      let h = own ? this.bossCards(cr, ['ident', 'mate', 'cands'], 'pcard') + (m.ui && m.ui.sg ? card('', note('✓ ' + escH(m.ui.sg))) : '') : card(T('TON CONTRAT'), '<div class="big" style="color:' + t.col + '">' + escH(T(t.name)) + '</div>' + row(T('Statut'), stat(dc.status)) + row(T('Contrat'), cr.contractLeft > 0 ? T(cr.contractLeft > 1 ? '{n} saisons restantes' : '{n} saison restante', { n: cr.contractLeft }) : T('à renouveler')) + row(T('Salaire par course'), fmtMoney(cr.salary)) +
        (m.ui && m.ui.sg ? note('✓ ' + escH(m.ui.sg)) : ''));
      if (cr.offers.length) h += '<h3 class="seh">' + T(own ? 'OCCASIONS' : 'OFFRES D\'ÉCURIES') + '</h3>' + cr.offers.map((o, i) => {
        if (o.kind === 'bossup') { const ok = cr.money >= o.price; return card('', '<div class="big">' + escH(catName(o.cat)) + '</div>' + note(T('Engage ton écurie dans la catégorie au-dessus : tu gardes ton équipe et ton coéquipier, tu repars en division Régionale avec du matériel à refaire (la moitié de la force acquise).')) + row(T('Droit d\'entrée'), fmtMoney(o.price), ok ? '' : 'no') + '<div class="btn' + (ok ? '' : ' alt') + '" data-offer="' + i + '" role="button" style="margin-top:6px">' + (ok ? T('S\'ENGAGER') : T('IL MANQUE {m}', { m: fmtMoney(o.price - cr.money) })) + '</div>'); }
        const q = TEAMS[o.team], seat = o.kind === 'seat', can = !seat || cr.money >= o.price;
        return card('', '<div class="big" style="color:' + q.col + '">' + escH(T(q.name)) + '</div>' + (o.kind || o.cat ? '<div class="note" style="margin:0 0 4px">' + T(KIND[o.kind] || KIND.promo) + (o.cat && o.cat !== cr.cat ? ' · ' + catName(o.cat) : '') + '</div>' : '') +
          row(T('Force de la voiture'), stars(cr.tr[o.team], 5)) + (Concept.on(dId) && !o.cat ? '<div class="cptl"><span>' + T('Voiture') + '</span>' + Concept.chips(Concept.forTeam(o.team, cr.seed), dId) + '</div>' : '') +
          row(T('Statut'), stat(o.status || 2)) + row(T('Durée'), T(o.years > 1 ? '{n} saisons' : '{n} saison', { n: o.years })) + row(T('Salaire par course'), seat ? T('aucun') : fmtMoney(o.salary)) + (o.kind === 'bosssell' ? row(T('Vente de ton écurie'), '+' + fmtMoney(Patron.value(cr)), 'ok') : '') + (seat ? row(T('Apport'), fmtMoney(o.price), can ? '' : 'no') : '') +
          (o.goal ? row(T('Objectif'), escH(Pilote.goalText(o.goal))) : '') +
          '<div class="btn' + (can ? '' : ' alt') + '" data-offer="' + i + '" role="button" style="margin-top:6px">' + (can ? T('SIGNER') : T('IL MANQUE {m}', { m: fmtMoney(o.price - cr.money) })) + '</div>');
      }).join('');
      else if (!own && !(m.ui && m.ui.sg)) h += note(T('Pas d\'offre cette fois : ton contrat continue. Les écuries te contactent en fin de saison quand ton contrat se termine, quand elles sont déçues, ou quand tu brilles.'));
      if (!own) h += this.bossMarket(cr, 'pcard');          // audit 8 (lot G) : racheter une écurie
      $('seInfo').innerHTML = h;
      const k = cr.contract;
      let s = card(T('SPONSOR DE LA SAISON'), k ? '<div class="big">' + escH(T(k.brand)) + '</div>' + note(escH(k.text) + ' · ' + T('prime {m}', { m: fmtMoney(k.reward) }) + (k.per ? ' · ' + T('{m} par course', { m: fmtMoney(k.per) }) : '')) : note(T('Aucun sponsor pour l\'instant.')));
      if (cr.sponsorOffers && cr.sponsorOffers.length) s += '<h3 class="seh">' + T('CHOISIS TON SPONSOR') + '</h3>' + note(T('Plus la prime est grosse, plus l\'objectif est difficile.')) + cr.sponsorOffers.map((o, i) => card('', '<div class="big" style="color:' + Ecuries.uiCol(parseInt(o.col.slice(1), 16) || 0) + '">' + escH(T(o.brand)) + '</div>' +
        row(T('Par course'), fmtMoney(o.per)) + row(T('Objectif'), escH(Career.contractText(o.id, o.target))) + row(T('Prime'), fmtMoney(o.reward)) + '<div class="btn" data-spon="' + i + '" role="button" style="margin-top:6px">' + T('CHOISIR') + '</div>')).join('');
      $('seTable').innerHTML = s + (own ? this.bossCards(cr, ['parts', 'budget'], 'pcard') : '');
    },
    /* 4. ce qui change */
    seChanges(cr, m) {
      const it = m.inter || null, sp = Inter.spec(cr), nx = Inter.next(cr);
      $('seTitle').textContent = T('CE QUI CHANGE'); $('seSub').textContent = T('Saison {s} · {k}', { s: cr.season, k: catName(cr.cat) });
      let r = sp ? '<div class="big">' + escH(Inter.label(sp)) + '</div>' + note(escH(T(sp.desc))) : '';
      if (it && it.kind === 'gen') r += row(T('Nouvelle génération'), T('cette saison'), 'ok') + note(T('Toutes les écuries repartent presque de zéro : ta voiture garde {k} % de son développement. La hiérarchie est rebattue.', { k: Math.round(it.keep * 100) }));
      else if (sp && nx && Inter.left(cr) === 1) {
        const pr = Inter.prep(cr);
        r += row(T('Dernière saison de cette génération'), '', 'no') + note(escH(T('La saison prochaine : {g}. {d}', { g: Inter.label(nx), d: T(nx.desc) }))) +
          '<div class="note" style="margin-top:4px">' + T('Part du travail de ton écurie consacrée à la prochaine voiture : moins de développement cette saison, plus d\'acquis gardé la suivante.') + '</div><div class="chips">' +
          [0, 0.25, 0.5].map((x) => '<div class="chip' + (Math.abs(pr - x) < 0.01 ? ' on' : '') + '" data-gprep="' + x + '" role="button">' + Math.round(x * 100) + ' % · ' + T('garde {k} %', { k: Math.round((INTER_KEEP_GEN + 0.8 * x) * 100) }) + '</div>').join('') + '</div>';
      } else if (sp) r += row(T('Règlement stable'), T('encore {n} saison(s)', { n: Math.max(1, Inter.left(cr)) })) + note(T('La nouvelle voiture garde {k} % du développement de l\'an dernier.', { k: Math.round(INTER_KEEP * 100) }));
      else r += note(T('Règlement stable : la nouvelle voiture garde {k} % du développement de l\'an dernier.', { k: Math.round(INTER_KEEP * 100) }));
      const rg = typeof Dev !== 'undefined' && Dev.regOf(cr); if (rg && m.reg && rg.id !== 'stable') r += row(T('Règlement'), escH(T(rg.name))) + note(escH(T(rg.desc)));
      let h = card(T('RÈGLEMENT'), r);
      const up = cr.up || {}, PARTS = [['engine', 'Moteur'], ['tires', 'Pneus et tenue de route'], ['body', 'Carrosserie'], ['crew', 'Équipe aux stands']];
      h += card(T('TA VOITURE · SAISON {s}', { s: cr.season }), PARTS.map(([k, n]) => row(T(n), T('niveau {n}', { n: up[k] | 0 }))).join('') +
        (it ? note(it.lost.up || it.lost.rd ? T('La nouvelle voiture garde {k} % : {a} niveau(x) d\'améliorations et {b} niveau(x) de R&D en moins.', { k: Math.round(it.keep * 100), a: it.lost.up, b: it.lost.rd }) : T('La nouvelle voiture garde {k} % : aucun niveau perdu.', { k: Math.round(it.keep * 100) })) : ''));
      $('seInfo').innerHTML = h;
      const now = cr.tr.map((v, i) => i).sort((a, b) => cr.tr[b] - cr.tr[a]), was = m.trBefore ? m.trBefore.map((v, i) => i).sort((a, b) => m.trBefore[b] - m.trBefore[a]) : null, me = cr.dc ? cr.dc.team : cr.team;
      let s = card(T('HIÉRARCHIE DES ÉCURIES'), now.map((i, k) => { const q = TEAMS[i], d = was ? was.indexOf(i) - k : 0;
        return '<div class="row2' + (i === me ? ' me' : '') + '"><span style="color:' + q.col + '">' + (k + 1) + '. ' + (i === me ? '▶ ' : '') + escH(T(q.name)) + (d ? ' <small class="' + (d > 0 ? 'up' : 'dn') + '">' + (d > 0 ? '▲' : '▼') + Math.abs(d) + '</small>' : '') + '</span><em>' + stars(cr.tr[i], 5) + '</em></div>'; }).join('') +
        note(T('Les écuries qui finissent mieux classées chez les constructeurs que leur voiture ne le laissait prévoir progressent.')));
      const nw = m.news || [];
      s += card(T('PILOTES'), nw.length ? nw.map((n) => row(T(n.age >= 34 ? '{o} prend sa retraite' : '{o} quitte la compétition', { o: escH(n.old) }), T('{a} ans · {t} titre(s)', { a: n.age, t: n.titles }))+ note(T('{n} arrive dans le championnat.', { n: escH(n.nu) }))).join('') : note(T('Pas de retraite cette saison : le même plateau repart.')));
      $('seTable').innerHTML = s;
    },
    /* 5. pré-saison */
    sePre(cr, m) {
      const dc = cr.dc || {}, me = dc.team != null ? dc.team : cr.team, it = m && m.inter, t = TEAMS[me], sp = Inter.spec(cr), dId = catDisc(cr).id;
      $('seTitle').textContent = T('PRÉ-SAISON'); $('seSub').textContent = T('Saison {s} · {k} · {d}', { s: cr.season, k: catName(cr.cat), d: T(CFG.career.divs[cr.div].name) });
      this.applyUpgrades(this.player); const P = this.player.P;
      let h = card(T('TA VOITURE'), '<div class="big" style="color:' + t.col + '">' + escH(T(t.name)) + '</div>' + (sp ? note(escH(Inter.label(sp))) : '') +
        row(T('Force de l\'écurie'), stars(cr.tr[me], 5)) + (Concept.on(dId) ? '<div class="cptl"><span>' + T('Voiture') + '</span>' + Concept.chips(Concept.forTeam(me, cr.seed), dId) + '</div>' : '') +
        row(T('Place de la voiture'), T('{r} sur {n} écuries', { r: ord(cr.tr.filter((x) => x > cr.tr[me]).length + 1), n: cr.tr.length })) + row(T('Vitesse de pointe'), Math.round(P.vMax * 3.6) + ' km/h') +
        (it && it.kind === 'gen' ? note(T('Nouvelle génération : tout le plateau découvre sa voiture, la hiérarchie peut changer dès la première course.')) : ''));
      const done = cr.wt === cr.season;
      h += card(T('ESSAIS D\'HIVER'), note(T('Une journée d\'essais avant la première manche : l\'écurie y gagne des points de développement.')) +
        (done ? row('✓ ' + T('Essais faits'), T('+{n} points', { n: 30 }), 'ok') : '<div class="btn" data-wt="1" role="button" style="margin-top:6px">' + T('FAIRE LES ESSAIS · +{n} POINTS', { n: 30 }) + '</div>'));
      if (Patron.on(cr)) h += this.bossCards(cr, ['car'], 'pcard');          // audit 8 (lot G)
      $('seInfo').innerHTML = h;
      const k = cr.contract, rv = this.cars[cr.rival];
      $('seTable').innerHTML = card(T('TES OBJECTIFS'), (dc.goal ? row(T('Écurie'), escH(Pilote.goalText(dc.goal))) : '') + (k ? row(T('Sponsor'), '<b>' + escH(T(k.brand)) + '</b> · ' + escH(k.text) + ' · ' + fmtMoney(k.reward)) : '') +
        (rv ? row(T('Rival'), '★ ' + escH(rv.name)) : '') + row(T('Manches'), String(Career.races(cr)))) + (Patron.on(cr) ? this.bossCards(cr, ['works'], 'pcard') : '');
    },
    seasonGo(i) {
      const cr = this.career, m = cr.summary; if (!m) return; const u = this.seUi(m);
      i = clamp(i | 0, 0, STEPS.length - 1);
      if (i >= 2 && !u.sty) {          // le récit de fin de saison (« les écuries s'intéressent à toi… ») passe avant les contrats
        u.sty = true; this.persist(); $('season').classList.remove('on');
        this.storyChain({ summary: m }, () => { u.st = i; this.persist(); if (this.career.summary === m && this.seasonOpen) { $('season').classList.add('on'); this.renderSeason(); } });
        return;
      }
      u.st = i; this.persist(); this.renderSeason(); const b = $('season').querySelector('.box'); if (b) b.scrollTop = 0;
    },
    seasonNext() { const m = this.career.summary; if (!m || this.storyOpen) return; /* Entrée pendant le récit : c'est le récit qui avance */ if ((this.seUi(m).st | 0) >= STEPS.length - 1) this.afterSeason(); else this.seasonGo((m.ui.st | 0) + 1); },
    seasonPrev() { const m = this.career.summary; if (m && !this.storyOpen && (this.seUi(m).st | 0) > 0) this.seasonGo(m.ui.st - 1); },
    seasonSkip() {          // tout passer : les offres et les sponsors restent dans ÉCURIE
      const cr = this.career, m = cr.summary; if (!m || this.storyOpen) return;
      if ((this.seUi(m).mx | 0) < 2 && (cr.offers.length || cr.sponsorOffers.length)) this.toast(T('Tes offres t\'attendent dans ÉCURIE'), 2200);
      this.afterSeason();
    },
    seasonClick(e) {
      const x = e.target.closest ? e.target.closest('[data-se],[data-offer],[data-spon],[data-gprep],[data-wt]') : null; if (!x) return;
      e.preventDefault(); const cr = this.career, d = x.dataset;
      if (d.se != null) { const i = +d.se; if (i <= (this.seUi(cr.summary).mx | 0)) this.seasonGo(i); return; }
      if (d.offer != null) {
        const o = cr.offers[+d.offer]; if (!o) return;
        if ((o.kind === 'seat' || o.kind === 'bossup') && cr.money < o.price) { this.toast(T('Pas assez d\'argent : il manque {m}', { m: fmtMoney(o.price - cr.money) }), 1800); return; }
        const cat = cr.cat, changed = Meta.acceptOffer(cr, +d.offer); if (changed) this.root.meta.ach.team_change = 1;
        if (cr.cat !== cat && cr.sponsorOffers.length) Career2.sponsorOffers(cr);          // nouvelle catégorie : les sponsors aussi
        cr.summary.ui.sg = o.kind === 'bossup' ? T('Écurie engagée en {k}', { k: catName(cr.cat) }) : T('Signé : {t}, {s}', { t: T(TEAMS[o.team].name), s: stat(Pilote.dcOf(cr).status) }); this.toast(cr.summary.ui.sg, 2000);
        this.applyUpgrades(this.player); this.persist(); this.renderSeason(); return;
      }
      if (d.spon != null) { const k = Career2.pickSponsor(cr, +d.spon); if (k) { this.toast(T('Sponsor de la saison : {b}', { b: T(k.brand) }), 1800); this.persist(); this.renderSeason(); } return; }
      if (d.gprep != null) { if (Inter.setPrep(cr, +d.gprep)) { this.persist(); this.renderSeason(); } return; }
      if (d.wt != null && cr.wt !== cr.season) { cr.wt = cr.season; const n = Pilote.practice(cr, 6, 'setup'); this.toast(T('Essais d\'hiver : +{n} points de développement', { n }), 2000); this.persist(); this.renderSeason(); }
    },
    /* ---------- au garage : l'argent du pilote ---------- */
    pilotCard() {
      const cr = this.career;
      const own = Patron.on(cr);          // audit 8 (lot G)
      let h = '<h3>' + T('TON PILOTE') + '</h3>' + note(own ? T('La voiture est à ton écurie : chaque saison, la nouvelle en garde {k} %. La moins bonne des deux rattrape les deux tiers de son retard sur l\'autre. Ton argent sert aussi à toi :', { k: Math.round(INTER_KEEP * 100) }) : T('La voiture appartient à ton écurie : ses améliorations y restent si tu pars, et chaque saison la nouvelle voiture en garde {k} %. Ton argent sert aussi à toi :', { k: Math.round(INTER_KEEP * 100) }));
      h += '<div class="pilp">' + SKILLS.map((s) => { const lv = Career2.skillLv(cr, s.id), max = lv >= XP_LV.length - 1, p = Inter.prepPrice(cr, s.id), can = !max && cr.money >= p;
        return '<div class="row2"><span><b>' + T(s.name) + '</b> · ' + T('niv. {l}/{m}', { l: lv, m: XP_LV.length - 1 }) + '</span><em>' + (max ? T('MAXIMUM') : '<span class="chip' + (can ? '' : ' off') + '" data-prep="' + s.id + '" role="button">+' + Inter.PREP_XP + ' XP · ' + fmtMoney(p) + '</span>') + '</em></div>'; }).join('') + '</div>';
      h += note(T('Préparateur physique et simulateur : chaque séance donne de l\'expérience dans la compétence choisie.'));
      if (!own) h += Inter.hasAgent(cr) ? row('✓ ' + T('Agent engagé pour la saison'), T('offres +15 %, une offre de plus'), 'ok')
        : '<div class="row2"><span><b>' + T('Agent') + '</b> · ' + T('offres +15 %, une offre de plus, ton nom circule') + '</span><em><span class="chip' + (cr.money >= Inter.agentPrice(cr) ? '' : ' off') + '" data-agent="1" role="button">' + T('ENGAGER') + ' · ' + fmtMoney(Inter.agentPrice(cr)) + '</span></em></div>';
      return '<div class="pcard pilc">' + h + '</div>';
    },
    pilotClick(e) {
      const x = e.target.closest ? e.target.closest('[data-prep],[data-agent]') : null; if (!x || this.mode !== 'career') return;
      e.preventDefault(); const cr = this.career;
      if (x.dataset.prep) {
        const r = Inter.buyPrep(cr, x.dataset.prep), s = SKILLS.find((q) => q.id === x.dataset.prep);
        if (!r) { this.toast(T('Pas assez d\'argent'), 1400); return; }
        this.toast(r.up ? T('{s} passe au niveau {l}', { s: T(s.name), l: r.lv }) : T('{s} : +{n} XP', { s: T(s.name), n: Inter.PREP_XP }), 1800);
      } else if (x.dataset.agent) { if (!Inter.buyAgent(cr)) { this.toast(T('Pas assez d\'argent'), 1400); return; } this.toast(T('Agent engagé : il négociera tes offres de fin de saison'), 2000); }
      this.applyUpgrades(this.player); this.persist(); this.renderGarage();
    }
  });
  $('season').addEventListener('pointerdown', (e) => G.seasonClick(e));
  const tap = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
  tap('seBack', () => G.seasonPrev()); tap('seSkip', () => G.seasonSkip());
  $('gSpons').addEventListener('pointerdown', (e) => G.pilotClick(e));
})();
