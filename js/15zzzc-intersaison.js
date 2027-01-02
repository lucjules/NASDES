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
   5. Pré-saison : la voiture, le travail de l'hiver, les objectifs.
   Ce que l'argent du pilote peut acheter (agent, préparation, casques) est dans Contrat et argent (15zzzi-argent.js).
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
      const C = CFG.career, dv = Career.histDiv(cr, m), dc = cr.dc || {}, last = (dc.seasons || []).filter((x) => x.season === m.season).pop();
      $('seTitle').textContent = T(!dv.flat && m.res === 'promo' ? 'PROMOTION !' : !dv.flat && m.res === 'releg' ? 'RELÉGATION' : m.rank === 1 ? 'CHAMPION !' : 'FIN DE SAISON');
      $('seSub').textContent = T('{d} · saison {s} · classement final : {r} avec {p} points', { d: T(dv.name), s: m.season, r: ord(m.rank), p: m.pts });
      let h = row(T('Classement final'), ord(m.rank) + ' · ' + T('{n} pts', { n: m.pts }));
      if (last) h += row(T('Victoires · podiums · pôles'), last.wins + ' · ' + last.pods + ' · ' + last.poles);
      if (m.teams && m.teams.length && m.mt >= 0) { const k = m.teams.findIndex((r) => r.t === m.mt); if (k >= 0) h += row(T(Meta.ctr(cr, 'Ton écurie chez les constructeurs')), ord(k + 1)); }
      if (m.h2h) { const mate = cr.drivers[Meta.mateOf(cr)]; h += row(T('Duel avec {m}', { m: m.mate ? escH(m.mate) : mate ? escH(mate.name) : T('ton coéquipier') }), T('qualifs {a}–{b} · courses {c}–{d}', { a: m.h2h.q[0], b: m.h2h.q[1], c: m.h2h.r[0], d: m.h2h.r[1] }), m.h2h.r[0] + m.h2h.q[0] * 0.5 > m.h2h.r[1] + m.h2h.q[1] * 0.5 ? 'ok' : 'no'); }
      if (m.goal) h += row((m.goal.ok ? '✓ ' : '✗ ') + T('Objectif de l\'écurie'), escH(Pilote.goalText(m.goal)) + (m.goal.pay ? ' · +' + fmtMoney(m.goal.pay) : ''), m.goal.ok ? 'ok' : 'no');
      if (m.status0) h += row(T('Statut'), m.status0 === m.status ? stat(m.status) : stat(m.status0) + ' → ' + stat(m.status), m.status < m.status0 ? 'ok' : m.status > m.status0 ? 'no' : '');
      if (m.coach) h += '<div class="note">' + T('Adaptation : adversaires {n} % d\'allure.', { n: (m.coach > 0 ? '+' : '') + String(m.coach).replace('.', ',') }) + '</div>';          // le niveau ne change qu'ici (Career.coachEnd)
      if (m.cId) h += row((m.cOk ? '✓ ' : '✗ ') + T('Sponsor'), '<b>' + escH(T(m.cBrand)) + '</b> · ' + escH(Career.contractText(m.cId, m.cTarget)), m.cOk ? 'ok' : 'no');
      { const n = Journal.latest(cr); if (n && n.k === 's' && n.s === m.season) h += '<div class="jline" style="margin:10px 0 0"><small>' + T('La Gazette du paddock') + '</small><b>' + escH(Journal.title(cr, n)) + '</b></div>'; }          // le titre du journal ; l'article est dans la page Journal
      $('seInfo').innerHTML = card(T('TA SAISON'), h);
      $('seTable').innerHTML = '<h3 class="seh">' + T('CLASSEMENT FINAL') + '</h3>' + this.standRows(m.top.map((r) => ({ id: r.id, p: r.p, w: r.w, n: r.n })), { rival: -1 }, dv) +
        (m.teams && m.teams.length ? '<h3 class="seh">' + T(Meta.ctr(cr, 'CONSTRUCTEURS')) + '</h3>' + this.teamRows(m.teams, m.mt, 3) : '');
    },
    /* 2. bilan financier */
    seMoney(cr, m) {
      const C = CFG.career, nd = Career.divOf(cr.cat, cr.div), f = m.fin;
      $('seTitle').textContent = T('BILAN FINANCIER'); $('seSub').textContent = T('Saison {s} · ce que tu as gagné, ce que tu as dépensé', { s: m.season });
      let h;
      if (f) {
        h = card(T('RECETTES'), this.finLines(f, 'in') + (f.oth > 0 ? row(T('Autres rentrées (séries parallèles, presse, améliorations revendues)'), signed(f.oth)) : '') +
          (f.prize ? row(T('Primes de fin de saison'), signed(f.prize)) + '<div class="note" style="margin:-2px 0 4px">' + T('classement {a} · objectif du sponsor {b} · promotion {c}', { a: fmtMoney(m.prize), b: fmtMoney(m.cOk ? m.cReward : 0), c: fmtMoney(m.promo) }) + '</div>' : '') +
          row(T('Total des recettes'), signed(f.inT), 'tot'));
        h += card(T('DÉPENSES'), (f.outT ? this.finLines(f, 'out') + (f.oth < 0 ? row(T('Autres dépenses'), signed(f.oth)) : '') : note(T('Aucune dépense cette saison.'))) + row(T('Total des dépenses'), signed(-f.outT), 'tot'));
        h += card(T('SOLDE'), row(T('Au début de la saison'), money(f.m0)) + row(T('À la fin'), money(f.m1)) + row(T('Différence'), signed(f.m1 - f.m0), f.m1 >= f.m0 ? 'ok' : 'no') +
          (m.finPrev ? note(T('Saison {s} : {a} de recettes, {b} de dépenses.', { s: m.finPrev.s, a: fmtMoney(m.finPrev.inT), b: fmtMoney(m.finPrev.outT) })) : note(T('Première saison comptée : la comparaison viendra l\'an prochain.'))));
      } else {          // résumé d'avant le lot J (sauvegarde ancienne) : les primes seules
        h = card(T('PRIMES DE FIN DE SAISON'), row(T('Prime de classement ({r})', { r: ord(m.rank) }), '+' + fmtMoney(m.prize)) + (m.cId ? row(T(m.cBrand), m.cOk ? '+' + fmtMoney(m.cReward) : '✗') : '') + (m.promo ? row(T('Prime de promotion'), '+' + fmtMoney(m.promo)) : '') + row(T('Solde'), fmtMoney(cr.money), 'tot'));
      }
      $('seInfo').innerHTML = h;
      $('seTable').innerHTML = card(T('SAISON SUIVANTE'), '<div class="big" style="color:' + nd.col + '">' + T(nd.name) + '</div>' + note(T(nd.flat ? 'Même championnat, nouvelle saison : toutes les écuries ont travaillé pendant l\'intersaison.' : m.res === 'promo' ? 'Tu montes d\'une division : adversaires plus rapides, primes +{p} %.' : m.res === 'releg' ? 'Tu redescends d\'une division : primes {p} %. Améliore la voiture et reviens plus fort.' : 'Tu restes dans la même division.', { p: Math.round(((CFG.career.divs[cr.div] || CFG.career.divs[0]).pay / (CFG.career.divs[m.div] || CFG.career.divs[0]).pay - 1) * 100) })) + (m.bankrupt ? note('<b>' + T(m.bankrupt.team ? 'FAILLITE : {t} a été vendue d\'office pour {m}. Créanciers payés {p}, dette effacée {w}, prime de signature {b}. Tu restes premier pilote de l\'équipe : la carrière continue, tu pourras racheter une écurie plus tard.' : 'DETTE RESTRUCTURÉE : {w} effacés, il reste une demi-victoire à rembourser. La promotion reste bloquée jusque-là.', { t: escH(m.bankrupt.team), m: fmtMoney(m.bankrupt.sold), p: fmtMoney(m.bankrupt.paid), w: fmtMoney(m.bankrupt.writtenOff), b: fmtMoney(m.bankrupt.bonus) }) + '</b>')
        : m.bankruptWarn ? note('<b>' + T('DERNIÈRE SAISON POUR REDRESSER : dette {d} ({r} victoire), crise grave depuis {y} saison. Une deuxième fin de saison au niveau 2 ou plus, ou une dette au-delà de {l}, et c\'est la faillite : écurie vendue d\'office à 60 % (tu resteras pilote). Sorties : rembourser, vendre toi-même au prix plein, ou finir la saison sous le niveau 2.', { d: fmtMoney(m.bankruptWarn.debt), r: String(m.bankruptWarn.ratio).replace('.', ','), y: m.bankruptWarn.years, l: fmtMoney(m.bankruptWarn.limit) }) + '</b>')
        : m.crisis ? note(T(m.crisis >= 3 ? 'Crise financière niveau 3 : dette reportée au-delà d\'une victoire, sponsor principal −70 %, plafond de dépenses −45 %, un partenaire de moins, pas de montée de catégorie. Rembourse la dette dans Mon argent pour en sortir.' : m.crisis >= 2 ? 'Crise financière grave : dette reportée, sponsor principal −50 %, plafond de dépenses −30 %, un partenaire de moins, pas de montée de catégorie. Rembourse la dette dans Mon argent pour en sortir.' : 'Crise financière : dette reportée, sponsor principal −30 %, plafond de dépenses −15 %. Rembourse la dette dans Mon argent pour en sortir.')) : '') + (cr.souv ? note(T('Souvenir de saison du paddock : {t}.', { t: T(cr.souv) })) : '')) +
        card(T('À QUOI SERT TON ARGENT'), Patron.on(cr) ? '<ul class="seul"><li>' + T('L\'usine et le personnel : la force de ton écurie d\'une saison à l\'autre, donc celle de tes deux voitures.') + '</li><li>' + T('Les améliorations : tu les commandes dans la page Voiture, elles arrivent au fil des jours.') + '</li><li>' + T(Meta.ctr(cr, 'Le coéquipier : ses primes de course et ses points chez les constructeurs.')) + '</li><li>' + T('Les améliorations : ta voiture. Les deux partagent l\'atelier : la moins bonne rattrape les deux tiers de son retard sur l\'autre.') + '</li><li>' + T('Le préparateur et le simulateur : de l\'expérience dans la compétence de ton choix (Mon argent).') + '</li></ul>' : '<ul class="seul"><li>' + T('Mets de côté pour racheter une écurie : c\'est le grand but.') + '</li><li>' +
          T('Le préparateur et le simulateur : de l\'expérience dans la compétence de ton choix (Mon argent).') + '</li><li>' + T('Un agent : de meilleures offres et une offre de plus (Mon argent).') + '</li><li>' + T('La voiture ne te coûte rien, mais ton argent peut l\'aider : accélérer une amélioration, payer des essais, un mécanicien ou ton propre atelier.') + '</li></ul>');
    },
    /* 3. contrats : offres d'écuries et sponsor de saison */
    seDeals(cr, m) {
      const dc = cr.dc || {}, t = TEAMS[dc.team != null ? dc.team : cr.team], dId = catDisc(cr).id;
      $('seTitle').textContent = T('CONTRATS');
      $('seSub').textContent = T('Les écuries te font leurs offres : signe celle qui te plaît, ou garde ton contrat. Choisis ensuite le sponsor de ta saison. Tu retrouveras les offres dans Contrat et argent.');
      const own = Patron.on(cr); if (own) $('seSub').textContent = T('Ton coéquipier, tes partenaires et ton sponsor pour la saison qui vient. Tout se retrouve ensuite dans la page Écurie et argent.');          // audit 8 (lot G)
      let h = own ? this.bossCards(cr, ['ident', 'mate', 'cands'], 'pcard') + (m.ui && m.ui.sg ? card('', note('✓ ' + escH(m.ui.sg))) : '') : card(T('TON CONTRAT'), '<div class="big" style="color:' + t.col + '">' + escH(T(t.name)) + '</div>' + row(T('Statut'), stat(dc.status)) + row(T('Contrat'), cr.contractLeft > 0 ? T(cr.contractLeft > 1 ? '{n} saisons restantes' : '{n} saison restante', { n: cr.contractLeft }) : T('à renouveler')) + row(T('Salaire par course'), fmtMoney(cr.salary)) +
        (m.ui && m.ui.sg ? note('✓ ' + escH(m.ui.sg)) : '') + note(T('Seuils : confiance {a} pour être gardé, {b} pour viser le statut de 1er pilote, {c} pour une académie.', { a: Pilote.TH.keep, b: Pilote.TH.first, c: Pilote.TH.academy })));
      if (cr.offers.length) h += '<h3 class="seh">' + T(own ? 'OCCASIONS' : 'OFFRES D\'ÉCURIES') + '</h3>' + cr.offers.map((o, i) => {
        if (o.kind === 'bossup') { const ok = cr.money >= o.price; return card('', '<div class="big">' + escH(catName(o.cat)) + '</div>' + note(T('Engage ton écurie dans la catégorie au-dessus : tu gardes ton équipe et ton coéquipier, tu repars avec du matériel à refaire (la moitié de la force acquise).')) + row(T('Droit d\'entrée'), fmtMoney(o.price), ok ? '' : 'no') + row(T('Échelle là-bas (salaire / victoire)'), Argent.scaleLabel(cr, o)) + '<div class="btn' + (ok ? '' : ' alt') + '" data-offer="' + i + '" role="button" style="margin-top:6px">' + (ok ? T('S\'ENGAGER') : T('IL MANQUE {m}', { m: fmtMoney(o.price - cr.money) })) + '</div>'); }
        const q = TEAMS[o.team], seat = o.kind === 'seat', can = !seat || cr.money >= o.price;
        return card('', '<div class="big" style="color:' + q.col + '">' + escH(T(q.name)) + '</div>' + (o.kind || o.cat ? '<div class="note" style="margin:0 0 4px">' + T(KIND[o.kind] || KIND.promo) + (o.cat && o.cat !== cr.cat ? ' · ' + catName(o.cat) : '') + '</div>' : '') +
          row(T('Force de la voiture'), stars(cr.tr[o.team], 5)) + (Concept.on(dId) && !o.cat ? '<div class="cptl"><span>' + T('Voiture') + '</span>' + Concept.chips(Concept.forTeam(o.team, cr.seed), dId) + '</div>' : '') +
          row(T('Statut'), stat(o.status || 2)) + row(T('Durée'), T(o.years > 1 ? '{n} saisons' : '{n} saison', { n: o.years })) + row(T('Salaire par course'), seat ? T('aucun') : fmtMoney(o.salary)) + row(T(o.cat && o.cat !== cr.cat ? 'Échelle là-bas (salaire / victoire)' : 'Échelle de la catégorie (salaire / victoire)'), Argent.scaleLabel(cr, o)) + (o.kind === 'bosssell' ? row(T('Vente de ton écurie'), '+' + fmtMoney(Patron.canSell(cr) ? Patron.value(cr) : Math.round(Patron.value(cr) / 2)), 'ok') + (Patron.canSell(cr) ? '' : note(T('Vente anticipée : moitié prix, une saison complète n\'est pas écoulée.'))) : '') + (o.bonus ? row(T('Prime de signature'), '+' + fmtMoney(o.bonus), 'ok') : '') + (seat ? row(T('Apport'), fmtMoney(o.price), can ? '' : 'no') : '') +
          (o.goal ? row(T('Objectif'), escH(Pilote.goalText(o.goal))) : '') +
          (!o.neg && !seat && o.kind !== 'bosssell' ? '<div class="qchips" style="margin-top:6px"><div class="chip" data-counter="' + i + ':sal" role="button">' + T('Contre-offre : +10 % de salaire, −1 saison') + '</div>' + (o.years < 3 ? '<div class="chip" data-counter="' + i + ':long" role="button">' + T('+1 saison, −5 % de salaire') + '</div>' : '') + '<div class="chip" data-counter="' + i + ':bonus" role="button">' + T('Prime de signature, −5 % de salaire') + '</div></div>' : o.neg ? note(T('Contre-offre acceptée : à toi de signer.')) : '') +
          '<div class="btn' + (can ? '' : ' alt') + '" data-offer="' + i + '" role="button" style="margin-top:6px">' + (can ? T('SIGNER') : T('IL MANQUE {m}', { m: fmtMoney(o.price - cr.money) })) + '</div>');
      }).join('');
      else if (!own && !(m.ui && m.ui.sg)) h += note(T('Pas d\'offre cette fois : ton contrat continue. Les écuries te contactent en fin de saison quand ton contrat se termine, quand elles sont déçues, ou quand tu brilles.'));
      if (!own) h += this.bossMarket(cr, 'pcard');          // audit 8 (lot G) : racheter une écurie
      $('seInfo').innerHTML = h;
      const k = cr.contract;
      let s = card(T('SPONSOR DE LA SAISON'), k ? Marques.html(k.brand) + note(escH(k.text) + ' · ' + T('prime {m}', { m: fmtMoney(k.reward) }) + (k.per ? ' · ' + T('{m} par course', { m: fmtMoney(k.per) }) : '')) : note(T('Aucun sponsor pour l\'instant.')));
      if (cr.sponsorOffers && cr.sponsorOffers.length) s += '<h3 class="seh">' + T('CHOISIS TON SPONSOR') + '</h3>' + note(T('Plus la prime est grosse, plus l\'objectif est difficile.') + ' ' + T('Échelle de la catégorie (salaire / victoire) : {s}.', { s: Argent.scaleLabel(cr, {}) })) + cr.sponsorOffers.map((o, i) => card('', Marques.html(o.brand) +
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
      const up = cr.up || {}, PARTS = [['engine', 'Moteur'], ['tires', 'Pneus et tenue de route'], ['body', 'Carrosserie'], ['crew', 'Équipe aux stands']].filter((x) => Argent.upsOf(cr).includes(x[0]));
      h += card(T('TA VOITURE · SAISON {s}', { s: cr.season }), PARTS.map(([k, n]) => row(T(n), T('niveau {n}', { n: up[k] | 0 }))).join('') +
        (it ? note(it.lost.up || it.lost.rd ? T('La nouvelle voiture garde {k} % : {a} niveau(x) d\'améliorations et {b} niveau(x) de départements en moins.', { k: Math.round(it.keep * 100), a: it.lost.up, b: it.lost.rd }) : T('La nouvelle voiture garde {k} % : aucun niveau perdu.', { k: Math.round(it.keep * 100) })) : ''));
      $('seInfo').innerHTML = h;
      const now = cr.tr.map((v, i) => i).sort((a, b) => cr.tr[b] - cr.tr[a]), was = m.trBefore ? m.trBefore.map((v, i) => i).sort((a, b) => m.trBefore[b] - m.trBefore[a]) : null, me = cr.dc ? cr.dc.team : cr.team;
      let s = card(T('HIÉRARCHIE DES ÉCURIES'), now.map((i, k) => { const q = TEAMS[i], d = was ? was.indexOf(i) - k : 0;
        return '<div class="row2' + (i === me ? ' me' : '') + '"><span style="color:' + q.col + '">' + (k + 1) + '. ' + (i === me ? '▶ ' : '') + escH(T(q.name)) + (d ? ' <small class="' + (d > 0 ? 'up' : 'dn') + '">' + (d > 0 ? '▲' : '▼') + Math.abs(d) + '</small>' : '') + '</span><em>' + stars(cr.tr[i], 5) + '</em></div>'; }).join('') +
        note(T(Meta.ctr(cr, 'Les écuries qui finissent mieux classées chez les constructeurs que leur voiture ne le laissait prévoir progressent.'))));
      const nw = m.news || [];
      s += card(T('PILOTES'), nw.length ? nw.map((n) => row(T(n.age >= 34 ? '{o} prend sa retraite' : '{o} quitte la compétition', { o: escH(n.old) }), T('{a} ans · {t} titre(s)', { a: n.age, t: n.titles }))+ note(T('{n} arrive dans le championnat.', { n: escH(n.nu) }))).join('') : note(T('Pas de retraite cette saison : le même plateau repart.')));
      $('seTable').innerHTML = s;
    },
    /* 5. pré-saison */
    sePre(cr, m) {
      const dc = cr.dc || {}, me = dc.team != null ? dc.team : cr.team, it = m && m.inter, t = TEAMS[me], sp = Inter.spec(cr), dId = catDisc(cr).id;
      $('seTitle').textContent = T('PRÉ-SAISON'); $('seSub').textContent = [T('Saison {s} · {k}', { s: cr.season, k: catName(cr.cat) }), Career.divName(cr.cat, cr.div)].filter(Boolean).join(' · ');
      this.applyUpgrades(this.player); const P = this.player.P;
      let h = card(T('TA VOITURE'), '<div class="big" style="color:' + t.col + '">' + escH(T(t.name)) + '</div>' + (sp ? note(escH(Inter.label(sp))) : '') +
        row(T('Force de l\'écurie'), stars(cr.tr[me], 5)) + (Concept.on(dId) ? '<div class="cptl"><span>' + T('Voiture') + '</span>' + Concept.chips(Concept.forTeam(me, cr.seed), dId) + '</div>' : '') +
        row(T('Place de la voiture'), T('{r} sur {n} écuries', { r: ord(cr.tr.filter((x) => x > cr.tr[me]).length + 1), n: cr.tr.length })) + row(T('Vitesse de pointe'), Math.round(P.vMax * 3.6) + ' km/h') +
        (it && it.kind === 'gen' ? note(T('Nouvelle génération : tout le plateau découvre sa voiture, la hiérarchie peut changer dès la première course.')) : ''));
      if (Pilote.on(cr)) h += card(T('HIVER À L\'USINE'), row(T('Pièces à dépenser'), '+' + Pilote.WINTER, 'ok') + note(T('L\'écurie a travaillé pendant l\'intersaison : ces points servent dès maintenant.')));
      if (Patron.on(cr)) h += this.bossCards(cr, ['motorNow'].concat(Motoriste.canB(cr) ? ['motorA', 'motorB'] : []), 'pcard');          // audit 8 (lot G)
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
    seasonSkip() {          // tout passer : les offres et les sponsors restent dans Contrat et argent
      const cr = this.career, m = cr.summary; if (!m || this.storyOpen) return;
      if ((this.seUi(m).mx | 0) < 2 && (cr.offers.length || cr.sponsorOffers.length)) this.toast(T('Tes offres t\'attendent dans Contrat et argent'), 2200);
      this.afterSeason();
    },
    seasonClick(e) {
      const x = e.target.closest ? e.target.closest('[data-se],[data-offer],[data-spon],[data-gprep],[data-counter]') : null; if (!x) return;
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
      if (d.counter != null) { const [i, mode] = d.counter.split(':'), o = cr.offers[+i]; if (o && Pilote.counter(cr, o, mode)) { this.toast(T('Contre-offre acceptée'), 1600); this.persist(); this.renderSeason(); } return; }
      if (d.spon != null) { const k = Career2.pickSponsor(cr, +d.spon); if (k) { this.toast(T('Sponsor de la saison : {b}', { b: T(k.brand) }), 1800); this.persist(); this.renderSeason(); } return; }
      if (d.gprep != null) { if (Inter.setPrep(cr, +d.gprep)) { this.persist(); this.renderSeason(); } return; }
    }
  });
  $('season').addEventListener('pointerdown', (e) => G.seasonClick(e));
  const tap = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
  tap('seBack', () => G.seasonPrev()); tap('seSkip', () => G.seasonSkip());
})();
