'use strict';
/* =====================================================================
   Finitions, lot 4 · L'ARGENT DE LA CARRIÈRE (interface ; la logique est dans 13n-argent.js)
   - Contrat et argent → « Mon argent » : le compte de la saison, ce que rapporte une course, le grand but (racheter une écurie) et ce que
     le pilote s'offre : agent, préparation, casques ;
     et ce qui fait avancer la voiture dès la première saison : pièce accélérée, essais privés, mécanicien, installations.
   ===================================================================== */
(() => {
  const G = Game, OUT = new Set(Inter.FIN_OUT);
  const row = (a, b, cls) => '<div class="row2' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><em>' + b + '</em></div>';
  const card = (title, body, cls) => '<div class="hcard' + (cls ? ' ' + cls : '') + '"><h3>' + title + '</h3>' + body + '</div>';
  const note = (t) => '<div class="note">' + t + '</div>';
  const chip = (a, t, on, off) => '<div class="chip' + (on ? ' on' : '') + (off ? ' off' : '') + '" data-hx="' + a + '" role="button"' + (off ? ' aria-disabled="true"' : '') + '>' + t + '</div>';
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtMoney(Math.abs(n));
  /* les lignes d'un compte, dans l'ordre où on les lit ; own : la caisse d'un pilote-patron */
  const LINES = {
    in: [['sal', 'Salaire'], ['race', 'Primes de course'], ['goal', 'Objectif de l\'écurie tenu'], ['car2', 'Primes de la deuxième voiture'], ['spon', 'Sponsors'], ['part', 'Partenaires'], ['merch', 'Produits dérivés'], ['ctr', 'Prime des constructeurs'], ['sale', 'Vente de l\'écurie'], ['inv', 'Épreuves sur invitation'], ['bonus', 'Prime de signature']],
    out: [['garage', 'Améliorations de la voiture'], ['wage', 'Salaires des pilotes'], ['prim', 'Primes de l\'équipe'], ['share', 'Bénéfices partagés avec l\'équipe'], ['staff', 'Personnel'], ['fac', 'Usine'], ['team', 'Achat d\'écurie et droits d\'entrée'], ['prep', 'Préparateur et simulateur'], ['agent', 'Agent'], ['perso', 'Essais, mécanicien et installations'], ['kit', 'Casques'], ['seat', 'Volant payant'], ['costs', 'Frais de course']]
  };
  /* un achat du pilote : le nom, ce que ça change, le bouton avec son prix */
  const deal = (a, name, sub, price, money) => '<div class="wkstep moneyrow"><div><span>' + name + '</span><small>' + sub + '</small></div>' + chip(a, fmtMoney(price), false, money < price) + '</div>';
  const done = (name, sub) => '<div class="wkstep moneyrow"><div><span>✓ ' + name + '</span><small>' + sub + '</small></div></div>';

  Object.assign(G, {
    finLines(f0, way) { const f = Object.assign({}, f0); if (f.rd) { f.garage = (f.garage || 0) + f.rd; f.rd = 0; } return LINES[way].map(([k, t]) => (f[k] ? row(T(t), signed(OUT.has(k) ? -f[k] : f[k])) : '')).join(''); },
    /* ce que rapporte une course, d'après le contrat en cours */
    payCard(cr) {
      const N = Argent.next(cr), at = (r) => fmtMoney(N.at(r)), k = cr.contract, g = cr.dc.goal, sp = (n) => '+' + fmtMoney(Career.seasonPrize(cr, n));
      const pod = Math.min(3, N.last), low = N.last > 3 ? row(T('De la 4e à la {n}e place', { n: N.last }), '+' + at(N.last) + ' ' + T('à') + ' ' + at(4)) : '';
      return card(T('CE QUE RAPPORTE LA PROCHAINE COURSE'), row(T('Salaire, quoi qu\'il arrive'), '<b>' + fmtMoney(cr.salary) + '</b>') + row(T('Victoire'), '+' + at(1)) + (pod > 1 ? row(T('Podium'), pod > 2 ? '+' + at(3) + ' ' + T('à') + ' ' + at(2) : '+' + at(2)) : '') + low +
        row(T('Devancer ton rival'), '+' + fmtMoney(N.rival)) + row(T('Produits dérivés (fans)'), '+' + fmtMoney(Career2.merch(cr))) + (k && k.per ? row(T('Sponsor') + ' · ' + escH(T(k.brand)), '+' + fmtMoney(k.per)) : '') + (N.sprint ? note(T('Course sprint de ce week-end : {p} % de ces primes, quart de salaire.', { p: Math.round(N.sprint * 100) })) : '') +
        '<h4>' + T('EN FIN DE SAISON') + '</h4>' + (g ? row(escH(Pilote.goalText(g)), '+' + fmtMoney(Argent.goalPay(cr))) : '') + (k ? row(escH(k.text) + ' · ' + escH(T(k.brand)), '+' + fmtMoney(k.reward)) : '') + row(T('Classement final, du champion au dernier'), sp(1) + ' ' + T('à') + ' ' + sp(CFG.race.cars)) +
        note(T('Les réparations, les pneus et les améliorations sont payés par ton écurie.')));
    },
    purseHtml(meta) {
      const cr = this.career, own = Patron.on(cr), f = Inter.fin(cr), inT = Inter.tot(f, Inter.FIN_IN), outT = Inter.tot(f, Inter.FIN_OUT), oth = cr.money - (f.m0 + inT - outT);
      const none = !inT && !outT && !oth;
      let L = card(T('ARGENT · SAISON {s}', { s: cr.season }), '<div class="purse">' + fmtMoney(cr.money) + '</div>' + row(T('Au début de la saison'), fmtMoney(f.m0)) +
        (none ? note(T('Les lignes arrivent après ta première course.')) : this.finLines(f, 'in') + (oth > 0 ? row(T('Autres rentrées'), signed(oth)) : '') + this.finLines(f, 'out') + (oth < 0 ? row(T('Autres dépenses'), signed(oth)) : '')));
      if (!own) L += this.payCard(cr);
      L += card(T('COMMENT L\'ARGENT MARCHE'), note(T('Salaire et primes suivent la catégorie, la division, le niveau choisi (primes {d} %) et la durée des courses (×{k}). Un patron brasse environ {b} fois les primes d\'un pilote ; le sponsor de saison d\'un pilote pèse {s} fois. Seul l\'objectif sponsor le plus haut validé paie. En dette, pas de dépense discrétionnaire ; en crise (dette en fin de saison), le sponsor principal paie 30 % de moins, 50 % si la dette dépasse une demi-victoire, avec plafond de dépenses réduit d\'autant.', { d: Math.round(diffFromSkill(cr.skill).pay * 100), k: Argent.durK(cr).toFixed(2).replace('.', ','), b: Argent.BOSS, s: Argent.SEASON })) + (cr.debt > 0 ? note(T('Dette en cours : {m}. Les primes de fin de saison la rembourseront d\'abord, avec 10 % d\'intérêts sur le reste.', { m: fmtMoney(cr.debt) })) + '<div class="chips">' + chip('debt:1', T('Rembourser {m} maintenant', { m: fmtMoney(Math.min(cr.money, cr.debt)) }), false, !(cr.money > 0)) + '</div>' : '') + (cr.crisis ? note(T('Crise financière niveau {n} : sponsor principal ×{k}, plafond de dépenses −{p} %. Elle prend fin dès que la dette est à zéro.', { n: cr.crisis, k: String(Argent.crisisK(cr)).replace('.', ','), p: 15 * cr.crisis })) : '')
        + (() => { const r = Argent.bankruptRisk(cr); if (!(cr.debt > 0)) return '';
            let h = note(T('Risque de faillite : dette {d}, soit {x} victoire (une victoire = {u}). Faillite si la dette dépasse {l}, ou après deux fins de saison de suite en crise grave (niveau 2 ou plus) : tu en es à {y}.', { d: fmtMoney(r.debt), x: String(r.ratio).replace('.', ','), u: fmtMoney(r.unit), l: fmtMoney(r.limit), y: r.years }));
            if (own) h += note(T('Sorties : rembourser, finir la saison sous le niveau 2, ou vendre ton écurie toi-même au prix plein ({v}) à l\'intersaison — en faillite elle partirait à 60 % et tu resterais pilote.', { v: fmtMoney(Patron.value(cr)) }));
            return h; })()
        + (cr.repPen && cr.repPen.n ? note(T('Reports de pénalité en carrière : {n} retrait(s) marqué(s) dans ta sauvegarde{last}. Le temps de ces courses reste non classé.', { n: cr.repPen.n, last: cr.repPen.last ? T(' (dernier : saison {s}, manche {r})', { s: cr.repPen.last.season, r: cr.repPen.last.round + 1 }) : '' })) : ''));
      let R = '';
      const d = own ? null : Argent.dream(cr);
      if (d) R += card(T('LE GRAND BUT : TON ÉCURIE'), '<div class="bar2 dream"><i style="width:' + Math.round(100 * d.k) + '%"></i></div>' + row(fmtMoney(cr.money), fmtMoney(d.price)) +
        note(T('La moins chère en ce moment : {t}. Tu restes au volant et tu diriges tout : deux voitures, le personnel, l\'usine, le budget.', { t: '<b>' + escH(T(TEAMS[d.t].name)) + '</b>' }) + ' ' + T(d.open ? 'Le marché est ouvert : va dans Contrat.' : cr.season < 2 ? 'Le marché ouvre à la fin de ta première saison.' : 'Le marché ouvre entre deux saisons.')));
      let h = own ? '' : Inter.hasAgent(cr) ? done(T('Agent'), T('Engagé pour la saison : offres +15 %, une offre de plus')) : deal('agent:1', T('Agent'), T('Pour la saison : offres +15 %, une offre de plus, ton nom circule'), Inter.agentPrice(cr), cr.money);
      if (!own && Argent.pilot(cr)) {
        const J = Dev.jobs(cr).filter((p) => Dev.canRush(cr, p)), lv = (id) => Argent.persoLv(cr, id), mx = Argent.PERSO_MAX;
        R += card(T('POUR TA VOITURE'), J.map((p) => deal('dv:rush:' + p.d, T(p.tries ? 'Réparer : {p}' : 'Accélérer : {p}', { p: escH(Dev.nameOf(cr, p.d)) }), T('prête dans {n} jours au lieu de {m}', { n: p.tries ? 2 : Math.ceil(p.l / 2), m: p.l }), Dev.rushPrice(cr, p), cr.money)).join('') +
          (Argent.testOk(cr) ? deal('perso:test', T('Essais privés'), T('Une journée de piste : +{n} pièces à dépenser', { n: Argent.TEST_PTS }), Argent.testPrice(cr), cr.money) : done(T('Essais privés'), T('Une journée par course, au moins deux jours avant'))) +
          (Argent.hasMech(cr) ? done(T('Mécanicien personnel'), T('Engagé pour la saison')) : deal('perso:mech', T('Mécanicien personnel'), T('Pour la saison : améliorations prêtes 15 % plus vite, montages plus sûrs'), Argent.mechPrice(cr), cr.money)) +
          '<h4>' + T('TES INSTALLATIONS') + '</h4>' + Argent.PERSO.map((q) => { const n = T(q.name) + ' · ' + T('niv. {l}/{m}', { l: lv(q.id), m: mx }); return lv(q.id) >= mx ? done(n, T(q.fx)) : deal('perso:' + q.id, n, T(q.fx), Argent.persoPrice(cr, q.id), cr.money); }).join('') + note(T('Tes installations te suivent d\'une écurie à l\'autre. Prix fixe, le même dans toutes les catégories : les acheter tôt ne les rend pas moins chères.')));
      }
      R += card(T('POUR TOI'), h + '<h4>' + T('PRÉPARATEUR ET SIMULATEUR') + '</h4>' + SKILLS.map((s) => { const lv = Career2.skillLv(cr, s.id), mx = XP_LV.length - 1, n = T(s.name) + ' · ' + T('niv. {l}/{m}', { l: lv, m: mx }); const no = Career2.useless(cr, s.id); return lv >= mx ? done(n, T('Niveau maximal')) : no ? done(n, T(no)) : !Inter.prepOk(cr, s.id) ? done(n, T({ max: 'Niveau maximal', done: 'Stage déjà fait cette saison', cap: 'Trois stages déjà faits cette saison', debt: 'Dette en cours : stage impossible', off: 'Indisponible' }[Inter.prepWhy(cr, s.id)] || 'Stage déjà fait cette saison')) : deal('prep:' + s.id, n, '+' + Inter.PREP_XP + ' XP', Inter.prepPrice(cr, s.id), cr.money); }).join('') +
        '<h4>' + T('CASQUES DE CRÉATEUR') + '</h4>' + Argent.KIT.map((q) => (Argent.hasKit(meta, q.id) ? done(T(q.name), T('À toi, dans toutes tes carrières · se choisit dans Livrée')) : own ? done(T(q.name), T('Casque personnel : s\'achète en pilote sous contrat, pas avec la caisse')) : deal('kit:' + q.id, T(q.name), T('Gardé pour toutes tes carrières'), Argent.kitPrice(cr, q), cr.money))).join(''));
      return '<div class="hcols"><div class="hcol">' + L + '</div><div class="hcol">' + R + '</div></div>';
    },
    /* agent, préparation, casque ; vrai si l'action est la sienne */
    purseAct(k, v) {
      const cr = this.career, poor = () => this.toast(T(cr.debt > 0 ? 'Dette en cours : dépense impossible' : 'Pas assez d\'argent'), 1400);
      if (k === 'debt') { const paid = Argent.repayDebt(cr); this.toast(paid ? (cr.debt > 0 ? T('Dette remboursée en partie : il reste {m}', { m: fmtMoney(cr.debt) }) : T('Dette remboursée : la crise est terminée')) : T('Rien à rembourser pour le moment'), 2200); }
      else if (k === 'prep') {
        const r = Inter.buyPrep(cr, v), s = SKILLS.find((q) => q.id === v); if (!r) { this.toast(T(Inter.prepOk(cr, v) ? 'Pas assez d\'argent' : { max: 'Niveau maximal', done: 'Stage déjà fait cette saison', cap: 'Trois stages déjà faits cette saison', debt: 'Dette en cours : stage impossible' }[Inter.prepWhy(cr, v)] || 'Stage déjà fait cette saison'), 1400); return true; }
        this.toast(r.up ? T('{s} passe au niveau {l}', { s: T(s.name), l: r.lv }) : T('{s} : +{n} XP', { s: T(s.name), n: Inter.PREP_XP }), 1800);
      } else if (k === 'perso') {
        const ok = v === 'test' ? Argent.buyTest(cr) : v === 'mech' ? Argent.buyMech(cr) : Argent.buyPerso(cr, v); if (!ok) { poor(); return true; }
        const q = Argent.PERSO.find((x) => x.id === v); this.toast(v === 'test' ? T('Bonne journée d\'essais : +{n} pièces à dépenser', { n: Argent.TEST_PTS }) : v === 'mech' ? T('Mécanicien engagé pour la saison') : T('{s} : niveau {n}', { s: T(q.name), n: Argent.persoLv(cr, v) }), 2000);
      } else if (k === 'agent') { if (!Inter.buyAgent(cr)) { poor(); return true; } this.toast(T('Agent engagé : il négociera tes offres de fin de saison'), 2000); }
      else if (k === 'kit') {
        const q = Argent.buyKit(cr, this.root.meta, v); if (!q) { poor(); return true; }
        this.root.meta.paint.hpat = q.hpat; if (this.applyPaint) this.applyPaint(); this.toast(T('Casque « {n} » : il est déjà sur ta tête', { n: T(q.name) }), 2200);
      } else return false;
      Sound.chime(); this.applyUpgrades(this.player); this.persist(); this.renderHub(); return true;
    }
  });
})();

Object.assign(I18N.en, {
  'POUR TA VOITURE': 'FOR YOUR CAR', 'Réparer : {p}': 'Fix: {p}', 'Accélérer : {p}': 'Speed up: {p}', 'prête dans {n} jours au lieu de {m}': 'ready in {n} days instead of {m}', 'Essais privés': 'Private testing', 'Une journée de piste : +{n} pièces à dépenser': 'A day on track: +{n} tokens to spend', 'Une journée par course, au moins deux jours avant': 'One day per race, at least two days before',
  'Mécanicien personnel': 'Personal mechanic', 'Engagé pour la saison': 'Hired for the season', 'Pour la saison : améliorations prêtes 15 % plus vite, montages plus sûrs': 'For the season: upgrades ready 15% sooner, safer fitting', 'TES INSTALLATIONS': 'YOUR FACILITIES', 'Tes installations te suivent d\'une écurie à l\'autre.': 'Your facilities follow you from team to team.',
  'Simulateur à la maison': 'Home simulator', '+2 pièces à dépenser par course à chaque niveau': '+2 tokens to spend per race with each level', 'Atelier personnel': 'Personal workshop', 'Améliorations prêtes 5 % plus vite à chaque niveau': 'Upgrades ready 5% sooner with each level', 'Salle de sport': 'Gym', 'Compétences du pilote : 20 % d\'expérience en plus à chaque niveau': 'Driver skills: 20% more experience with each level',
  'Bonne journée d\'essais : +{n} pièces à dépenser': 'Good test day: +{n} tokens to spend', 'Mécanicien engagé pour la saison': 'Mechanic hired for the season', 'Essais, mécanicien et installations': 'Testing, mechanic and facilities', 'Améliorations de la voiture': 'Car upgrades', 'Améliorations': 'Upgrades',
  'Départ : côte à côte, un contre un': 'Start: side by side, one on one', '{n} tours par duel': '{n} laps per battle', 'Huitième de finale': 'Round of 16', 'Quart de finale': 'Quarter-final', 'Demi-finale': 'Semi-final', 'Finale': 'Final',
  'HUITIÈME DE FINALE': 'ROUND OF 16', 'QUART DE FINALE': 'QUARTER-FINAL', 'DEMI-FINALE': 'SEMI-FINAL', 'FINALE': 'FINAL',
  'DUEL GAGNÉ': 'BATTLE WON', '{n} est éliminé': '{n} is out', 'LE TABLEAU': 'THE BRACKET', 'ÉLIMINÉ': 'ELIMINATED', '{n} est battu : l\'épreuve est à toi': '{n} is beaten: the event is yours', 'battu par {n} · {r} de l\'épreuve sur {k}': 'beaten by {n} · {r} of {k} in the event',
  'Les points et l\'argent arrivent à la fin du tableau : plus tu vas loin, plus ils montent.': 'Points and money come at the end of the bracket: the further you go, the bigger they get.',
  '{n} pilotes non qualifiés pour cette course : ils sont classés derrière.': '{n} drivers did not qualify for this race: they are classified behind.',
  'Course sprint simulée': 'Simulated sprint race', '{r} de la course sprint : prime de {m}.': '{r} in the sprint race: {m} bonus.',
  'Mon argent': 'My money', 'Comptes': 'Accounts', 'Primes de course': 'Race bonuses', 'Objectif de l\'écurie tenu': 'Team target met', 'Casques': 'Helmets',
  'Podium': 'Podium', 'CE QUE RAPPORTE LA PROCHAINE COURSE': 'WHAT THE NEXT RACE PAYS', 'Devancer ton rival': 'Beating your rival', 'Course sprint de ce week-end : {p} % de ces primes, sans salaire.': 'This weekend\'s sprint race: {p}% of these bonuses, no salary.', 'Classement final, du champion au dernier': 'Final standings, from champion to last', 'Salaire, quoi qu\'il arrive': 'Salary, whatever happens', 'De la 4e à la {n}e place': '4th to {n}th place', 'à': 'to', 'EN FIN DE SAISON': 'AT THE END OF THE SEASON',
  'ÉTUDES À CHAQUE COURSE': 'STUDIES AT EVERY RACE', 'Plus de points = des pièces plus vite. Ils sont pris sur ceux de l\'écurie : il en reste moins pour améliorer la voiture.': 'More points = parts sooner. They come out of the team\'s own points: less is left to upgrade the car.',
  'Les réparations, les pneus et les améliorations sont payés par ton écurie.': 'Repairs, tyres and upgrades are paid for by your team.',
  'ARGENT · SAISON {s}': 'MONEY · SEASON {s}', 'Les lignes arrivent après ta première course.': 'Entries appear after your first race.', 'Autres rentrées': 'Other income',
  'LE GRAND BUT : TON ÉCURIE': 'THE BIG GOAL: YOUR OWN TEAM', 'La moins chère en ce moment : {t}. Tu restes au volant et tu diriges tout : deux voitures, le personnel, l\'usine, le budget.': 'The cheapest right now: {t}. You keep driving and run everything: two cars, staff, factory, budget.',
  'Le marché est ouvert : va dans Contrat.': 'The market is open: go to Contract.', 'Le marché ouvre à la fin de ta première saison.': 'The market opens at the end of your first season.', 'Le marché ouvre entre deux saisons.': 'The market opens between seasons.',
  'Engagé pour la saison : offres +15 %, une offre de plus': 'Hired for the season: offers +15%, one extra offer', 'Pour la saison : offres +15 %, une offre de plus, ton nom circule': 'For the season: offers +15%, one extra offer, your name gets around',
  'POUR TOI': 'FOR YOU', 'PRÉPARATEUR ET SIMULATEUR': 'TRAINER AND SIMULATOR', 'CASQUES DE CRÉATEUR': 'DESIGNER HELMETS', 'À toi, dans toutes tes carrières · se choisit dans Livrée': 'Yours, in all your careers · pick it in Livery', 'Gardé pour toutes tes carrières': 'Kept for all your careers',
  'Casque « {n} » : il est déjà sur ta tête': '“{n}” helmet: already on your head', 'Flammes': 'Flames', 'Éclair': 'Lightning', 'Étoiles': 'Stars', 'Chrome': 'Chrome', 'à acheter en carrière (Mon argent)': 'buy it in career mode (My money)',
  '{v} fans': '{v} fans',
  'Rivalité {v}': 'Rivalry {v}',
  'Sans effet ici : cette série ne court pas sous la pluie.': 'No effect here: this series does not race in the rain.',
  'Sans effet ici : l\'essence ne compte pas dans ce mode de conduite.': 'No effect here: fuel does not count in this driving mode.',
  'Sans effet ici : le plein suffit toujours pour finir la course.': 'No effect here: a full tank always lasts the race.',
  'Sans effet ici : on n\'y roule pas dans l\'aspiration.': 'No effect here: there is no slipstreaming.',
  'Mini-jeu des mécanos plus facile, réparations plus rapides': 'Easier pit crew mini-game, faster repairs',
  'Vitesse max {v} km/h · accélération {a} %': 'Top speed {v} km/h · acceleration {a}%',
  'Adhérence {g} % · usure {w} % · freinage {b} %': 'Grip {g}% · wear {w}% · braking {b}%',
  'Dégâts {d} % · masse +{m} kg (pousse mieux)': 'Damage {d}% · mass +{m} kg (pushes harder)',
  'Arrêt −{s} s': 'Stop −{s} s',
  'Un sponsor te propose un contrat risqué : {a} tout de suite, mais ton écurie attend des résultats. Ou un accord prudent à {b} sans pression.': 'A sponsor offers you a risky deal: {a} right now, but your team expects results. Or a safe deal at {b} with no pressure.',
  'Contrat risqué (+{a}, pression de l\'écurie)': 'Risky deal (+{a}, pressure from the team)',
  'Accord prudent (+{b})': 'Safe deal (+{b})',
  'Avoir ta propre écurie.': 'Own your own team.',
  'Patron gagnant': 'Winning boss',
  'Gagner une course avec ta propre écurie.': 'Win a race with your own team.',
  'Patron champion': 'Champion boss',
  'Remporter un titre avec ta propre écurie.': 'Win a title with your own team.',
  'Atteindre 150 000 fans.': 'Reach 150,000 fans.',
  'DÉVELOPPEMENT DE LA VOITURE': 'CAR DEVELOPMENT', 'Points de l\'écurie': 'Team points', 'TA PRIORITÉ': 'YOUR PRIORITY', 'Équilibré': 'Balanced', 'max': 'max', 'Voir le détail ▸': 'See details ▸',
  'La partie la plus en retard passe d\'abord.': 'The part furthest behind goes first.', 'Vitesse de pointe et accélération.': 'Top speed and acceleration.', 'Adhérence, freinage et usure des pneus.': 'Grip, braking and tyre wear.', 'Moins de dégâts dans les contacts.': 'Less damage in contacts.', 'Des arrêts plus courts.': 'Shorter pit stops.',
  'L\'écurie paie avec ses points, jamais avec ton argent. Elle en gagne à chaque séance, et la fédération en donne davantage aux écuries mal classées.': 'The team pays with its points, never with your money. It earns some in every session, and the federation gives more to lower-ranked teams.',
  'Nouvelle amélioration': 'New upgrade', '{p} : niveau {n}. L\'écurie l\'a payée avec ses points de développement.': '{p}: level {n}. The team paid for it with its development points.',
  'Ton écurie choisit les études, les pièces, les améliorations (selon ta priorité), la préparation physique et le sponsor si tu n\'en as pas signé. Ton argent reste à toi.': 'Your team picks the projects, the parts, the upgrades (following your priority), the fitness training and the sponsor if you have not signed one. Your money stays yours.',
  'Tu lances toi-même les études, les pièces et les améliorations, avec les points de l\'écurie, et tu choisis ton sponsor.': 'You start projects, parts and upgrades yourself, with the team\'s points, and you pick your sponsor.',
  'Sous contrat : ton écurie te fournit les voitures débloquées et paie leurs améliorations.': 'Under contract: your team provides the unlocked cars and pays for their upgrades.',
  'Prime d\'une victoire': 'Win bonus', 'Objectif tenu': 'Target met', '{n} points de l\'écurie': '{n} team points', 'Il manque {n} pièces à dépenser': '{n} tokens short', 'Prime de résultat': 'Result bonus', 'Dotation et séances': 'Allowance and sessions',
  'Écurie : pneus, réparations et améliorations à sa charge. Ta prime pour une victoire à la prochaine course : {a}.': 'Your team covers tyres, repairs and upgrades. Your bonus for winning the next race: {a}.',
  'Plafond de dépenses de la saison': 'Season spending cap', 'encore {m}': '{m} left', 'Plafond de dépenses atteint : il reste {m} pour cette saison': 'Spending cap reached: {m} left for this season',
  'Primes de l\'équipe': 'Team bonuses', 'Une bonne place coûte aussi : les mécaniciens et les pilotes touchent leur part de la prime ({a} pour une victoire).': 'A good result costs too: mechanics and drivers get their share of the prize ({a} for a win).',
  'Bénéfices partagés avec l\'équipe': 'Profits shared with the team',
  'En fin de saison, l\'écurie garde {a} de réserve et partage {p} % du reste avec l\'équipe : le moral du coéquipier monte.': 'At the end of the season, the team keeps {a} in reserve and shares {p}% of the rest with the crew: your team-mate\'s morale goes up.',
  'Avec ton argent d\'aujourd\'hui : {m}.': 'With today\'s money: {m}.',
  'Dépensé': 'Spent', 'Réservé : R&D et personnel jusqu\'à la fin': 'Set aside: R&D and staff to the end', 'Encore libre': 'Still free',
  'Garage, R&D, usine et personnel comptent dans le plafond. Les salaires des pilotes et les frais de course n\'y comptent pas.': 'Garage, R&D, factory and staff count towards the cap. Driver salaries and race costs do not.',
  'dont {m} pour démarrer': 'including {m} to get started', 'objectif de l\'écurie {m}': 'team target {m}',
  'Ton salaire tombe à chaque course : c\'est l\'essentiel de tes gains. Plus l\'écurie est forte, plus il est gros.': 'Your salary comes with every race: it is most of your income. The stronger the team, the bigger it is.',
  'Mets de côté pour racheter une écurie : c\'est le grand but.': 'Save up to buy a team: that is the big goal.', 'Un agent : de meilleures offres et une offre de plus (Mon argent).': 'An agent: better offers and one extra offer (My money).',
  'Le préparateur et le simulateur : de l\'expérience dans la compétence de ton choix (Mon argent).': 'The trainer and simulator: experience in the skill of your choice (My money).',
  'La voiture ne te coûte rien : l\'écurie l\'améliore avec ses pièces.': 'The car costs you nothing: the team upgrades it with its tokens.',
  'Une saison au sommet (top 2, ou podium en division Élite), ou l\'objectif tenu avec une place dans les six premiers et une confiance de 60, attire la catégorie au-dessus. L\'argent n\'y change rien.': 'A top season (top 2, or a podium in the Elite division), or the target met with a top-six finish and a trust of 60, attracts the category above. Money makes no difference.',
  'Presque tout se gagne en course : victoires, titres, défis et licences. Seuls quatre casques s\'achètent, avec l\'argent d\'une carrière. Aucune livrée ne change les performances.': 'Almost everything is earned on track: wins, titles, challenges and licences. Only four helmets are bought, with a career\'s money. No livery changes performance.'
});
