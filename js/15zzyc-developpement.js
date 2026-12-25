'use strict';
/* =====================================================================
   DÉVELOPPEMENT PAR CATÉGORIE (finitions, chantier 8) : l'onglet « Recherche et développement » du QG.
   Atelier du karting, atelier course des ovales, bureau d'études des monoplaces et des GT, usine du Grand Prix (logique : 13i-dev.js).
   Pour chaque département : niveau, prochaine pièce, projet en cours (étude, fabrication, montage), boutons Lancer / Arrêter.
   Au-dessus : points de R&D, usine (niveau, amélioration), chance de réussite au montage, règlement de la saison.
   Le budget par course, le personnel et les bonus restent ceux d'avant (15b-meta-ui.js).
   ===================================================================== */
{
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const bar = (v, cls) => '<div class="bar2 ' + (cls || '') + '"><i style="width:' + Math.round(clamp(v, 0, 1) * 100) + '%"></i></div>';
  const row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';
  const pips = (n, m) => '<span class="dvpips">' + Array.from({ length: m }, (_, i) => '<i' + (i < n ? ' class="on"' : '') + '></i>').join('') + '</span>';
  const pct = (x) => Math.round(x * 100) + ' %';

  function devHtml(G, cr) {
    const P = Dev.prof(cr), fac = Dev.facLv(cr), reg = Dev.regOf(cr), gainNow = Math.round(10 * (1 + 0.25 * cr.staff.tech) * [0, 1, 2, 3.5][cr.rd.budget] * Dev.ptsMul(cr));
    let h = '<div class="pcard dvhead"><h3>' + T(P.lab).toUpperCase() + '</h3><div class="note" style="margin-top:0">' + T(P.desc) + '</div>' +
      row(T('Points de R&D par course'), '+' + gainNow + (cr.rd.pts >= 1 ? ' · ' + T('{n} en réserve', { n: Math.round(cr.rd.pts) }) : '')) +
      row(T('Projets en même temps'), (cr.rd.proj || []).length + ' / ' + P.slots) +
      (P.risk > 0 ? row(T('Réussite au montage'), pct(Dev.chance(cr))) : row(T('Montage'), T('immédiat et sûr'))) +
      row(T(P.lab) + ' · ' + T('niveau'), pips(fac, P.fac)) +
      (Dev.ownFac(cr) ? (fac < P.fac ? '<div class="btn' + (cr.money >= Dev.facPrice(cr) ? '' : ' alt') + '" style="margin-top:6px;padding:8px" data-pn="dvfac" role="button">' + T('AGRANDIR') + ' · ' + fmtMoney(Dev.facPrice(cr)) + '</div><div class="note">' + T('+15 % de points de R&D et des montages plus sûrs à chaque niveau.') + '</div>' : '')
        : '<div class="note">' + T('C\'est l\'usine de ton écurie : elle grandit avec la force de l\'écurie.') + '</div>') + '</div>';
    if (reg && cr.rd.reg.s === cr.season) h += '<div class="pcard dvreg"><h3>' + T('RÈGLEMENT DE LA SAISON') + '</h3><div class="big2">' + T(reg.name) + '</div><div class="note" style="margin:0">' + T(reg.desc) + '</div></div>';
    h += '<div class="pcard"><h3>' + T('DÉPARTEMENTS') + '</h3>' + P.depts.map((d) => {
      const D = DEV_DEPTS[d], lv = cr.rd[d] | 0, st = Dev.deptState(cr, d), pr = (cr.rd.proj || []).find((p) => p.d === d), nx = Dev.partName(cr, d, pr && pr.cp ? Dev.top(cr, d) : Dev.next(cr, d)), own = Patron.on(cr), who = (w) => (w ? ' <small class="dvw">' + esc(T('pour {m}', { m: Patron.drv(cr, w - 1).name })) + '</small>' : ''), ga = Dev.gap(cr, d);
      let line = '', act = '';
      if (pr && pr.ph === 'r') { line = T('Étude : {p}', { p: '<b>' + esc(T(nx)) + '</b>' }) + bar(pr.pts / pr.n) + '<small class="dvsm">' + Math.floor(pr.pts) + ' / ' + pr.n + ' ' + T('points') + who(pr.w) + (pr.tries ? ' · ' + T('nouvel essai') : '') + '</small>'; act = '<span class="chip" data-pn="dvstop:' + d + '" role="button">' + T('Arrêter') + '</span>'; }
      else if (pr && pr.ph === 'f') { line = pr.f > 0 ? T('Fabrication : {p}', { p: '<b>' + esc(T(nx)) + '</b>' }) + who(pr.w) + ' · ' + T(pr.f > 1 ? 'encore {n} courses' : 'encore {n} course', { n: pr.f }) : T('Montage de {p} après la prochaine course', { p: '<b>' + esc(T(nx)) + '</b>' }) + who(pr.w); }
      else if (st === 'gap') { const k = Patron.fabPrice(cr, d, 1); line = T('{p} : montée seulement sur la voiture de {m}', { p: esc(T(Dev.partName(cr, d, Dev.top(cr, d)))), m: esc(Patron.drv(cr, ga > 0 ? 0 : 1).name) }); act = '<span class="chip on' + (cr.money < k ? ' off' : '') + '" data-pn="dvcopy:' + d + '" role="button">' + T('La fabriquer pour {m}', { m: esc(Patron.drv(cr, ga > 0 ? 1 : 0).name) }) + ' · ' + fmtMoney(k) + '</span>'; }
      else if (st === 'max') line = T('Niveau maximal');
      else if (st === 'block') line = T('Bloqué par le règlement cette saison');
      else { line = T('Prochaine pièce : {p}', { p: esc(T(nx)) }) + ' · ' + T('{n} points', { n: Dev.need(cr, d) }) + (st === 'ok' && Dev.canOne(cr) ? '<div class="chips dvone">' + [1, 2].map((w) => '<span class="chip" data-pn="dvgo:' + d + ':' + w + '" role="button">' + T('Pour {m} seul', { m: esc(Patron.drv(cr, w - 1).name) }) + ' · ' + T('{n} points', { n: Dev.need(cr, d, 1) }) + '</span>').join('') + '</div>' : ''); act = st === 'ok' ? '<span class="chip on" data-pn="dvgo:' + d + '" role="button">' + T(Dev.canOne(cr) ? 'Pour les deux voitures' : 'Lancer l\'étude') + '</span>' : '<span class="chip off" title="' + esc(T('Tous les projets sont occupés')) + '">' + T('Complet') + '</span>'; }
      return '<div class="dvdept"><div class="row2"><span><b>' + T(D.name) + '</b> ' + pips(lv, RD_MAX) + (own && ga ? ' ' + pips(cr.boss.rd2[d] | 0, RD_MAX) : '') + '</span><em>' + act + '</em></div><div class="note" style="margin:0">' + T(D.fx) + '</div><div class="dvline">' + line + '</div></div>';
    }).join('') + (Dev.canOne(cr) ? '<div class="note">' + T('Pour les deux voitures : moins cher au total, mais plus long. Pour un seul pilote : prête plus tôt, et l\'autre le prend mal.') + '</div>' : '') + '<div class="note">' + T('Une pièce passe par l\'étude (points de R&D), la fabrication puis le montage. Les écuries rivales développent aussi : surveille tes messages.') + '</div></div>';
    return h;
  }

  const rp = Game.renderPanel;
  Game.renderPanel = function () {
    const r = rp.apply(this, arguments), cr = this.career;
    if (this.panelKind === 'mgmt' && cr && Dev.on(cr)) {
      const L = $('pnL'), cards = L ? L.querySelectorAll('.pcard') : [], keep = cards.length > 1 ? cards[cards.length - 1] : null;          // garde la carte du budget par course
      if (L) { L.innerHTML = devHtml(this, cr); if (keep) L.appendChild(keep); }
      $('pnTitle').textContent = T('DÉVELOPPEMENT') + ' · ' + T(Dev.prof(cr).lab);
    }
    return r;
  };
  const pa = Game.panelAct;
  Game.panelAct = function (a) {
    const cr = this.career;
    if (cr && /^dv(go|copy|stop|fac)\b/.test(a)) {
      const [k, v, w] = a.split(':');
      if (k === 'dvgo') { if (Dev.start(cr, v, +w || 0)) this.toast(T('Étude lancée : {p}', { p: T(Dev.partName(cr, v, Dev.next(cr, v))) }), 1800); }
      else if (k === 'dvcopy') { const n = Patron.fabPrice(cr, v, 1); if (Dev.copy(cr, v)) this.toast(T('Pièce commandée : montée après la prochaine course'), 1800); else { this.toast(cr.money < n ? T('Pas assez d\'argent : il manque {m}', { m: fmtMoney(n - cr.money) }) : T('Plafond de dépenses atteint : il reste {m} pour cette saison', { m: fmtMoney(Patron.room(cr)) }), 2000); return; } }
      else if (k === 'dvstop') Dev.stop(cr, v);
      else if (k === 'dvfac') { const pr = Dev.facPrice(cr); if (!Dev.buyFac(cr)) { this.toast(T('Pas assez d\'argent : il manque {m}', { m: fmtMoney(Math.max(0, pr - cr.money)) }), 1800); return; } this.toast(T('{lab} agrandi', { lab: T(Dev.prof(cr).lab) }), 1800); }
      this.persist(); this.renderPanel(); return;
    }
    return pa.apply(this, arguments);
  };
  /* messages : les valeurs (atelier, département, pièce, écurie) sont traduites à l'affichage */
  const tp = (p) => { const o = {}; for (const k in p || {}) o[k] = typeof p[k] === 'string' ? T(p[k]) : p[k]; return o; };
  const vals = (m) => m.from === '{lab}' || !!(m.p && (m.p.lab || m.p.d));
  const rp2 = Game.renderPanel;
  Game.renderPanel = function () {
    const r = rp2.apply(this, arguments), cr = this.career;
    if (this.panelKind === 'inbox' && cr && cr.inbox && cr.inbox.some(vals)) {
      const L = $('pnL'), els = L ? L.querySelectorAll('.pcard.mail') : [];
      cr.inbox.forEach((m, i) => { if (!vals(m) || !els[i]) return; const p = tp(m.p), e = els[i];
        const b = e.querySelector('b'), s2 = e.querySelector('.big2'), n = e.querySelector('.note'); if (b) b.textContent = T(m.from, p); if (s2) s2.textContent = T(m.subj, p); if (n) n.textContent = T(m.body, p); });
    }
    return r;
  };
}

Object.assign(I18N.en, {
  'Aérodynamique': 'Aerodynamics', 'Châssis': 'Chassis', 'Moteur': 'Engine', 'Fiabilité': 'Reliability',
  'Adhérence en virage et freinage': 'Cornering grip and braking', 'Tenue de route, usure des pneus et solidité': 'Handling, tyre wear and toughness',
  'Vitesse de pointe et accélération': 'Top speed and acceleration', 'Solidité, usure et montages plus sûrs': 'Toughness, wear and safer fitting',
  'Atelier': 'Workshop', 'Atelier course': 'Race shop', 'Bureau d\'études': 'Design office', 'Usine': 'Factory',
  'Un atelier tout simple : une pièce à la fois, montée tout de suite.': 'A simple workshop: one part at a time, fitted straight away.',
  'Moteur et châssis d\'abord : sur la terre, la voiture doit glisser sans casser.': 'Engine and chassis first: on dirt, the car must slide without breaking.',
  'Puissance et angle : un projet à la fois.': 'Power and angle: one project at a time.',
  'Sur les ovales : le châssis fait la différence, le moteur suit, l\'aéro est encadrée par les « packages » de la fédération.': 'On ovals: the chassis makes the difference, the engine follows, and aero is framed by the sanctioning body\'s "packages".',
  'Trois départements, deux projets en même temps : l\'aéro compte beaucoup.': 'Three departments, two projects at a time: aero matters a lot.',
  'L\'usine complète : quatre départements, trois projets, des pièces longues à fabriquer et parfois décevantes en piste. Un nouveau règlement chaque saison.': 'The full factory: four departments, three projects, parts that take long to build and sometimes disappoint on track. New regulations every season.',
  'Quatre départements, deux projets ; la balance de performance rattrape les voitures trop en avance.': 'Four departments, two projects; balance of performance reins in cars that are too far ahead.',
  'Points de R&D par course': 'R&D points per race', '{n} en réserve': '{n} in reserve', 'Projets en même temps': 'Projects at once', 'Réussite au montage': 'Fitting success',
  'Montage': 'Fitting', 'immédiat et sûr': 'immediate and safe', 'niveau': 'level', 'AGRANDIR': 'EXPAND',
  '+15 % de points de R&D et des montages plus sûrs à chaque niveau.': '+15% R&D points and safer fitting with each level.',
  'C\'est l\'usine de ton écurie : elle grandit avec la force de l\'écurie.': 'This is your team\'s factory: it grows with the team\'s strength.',
  'RÈGLEMENT DE LA SAISON': 'THIS SEASON\'S REGULATIONS', 'DÉPARTEMENTS': 'DEPARTMENTS', 'Étude : {p}': 'Design: {p}', 'points': 'points', 'nouvel essai': 'second attempt',
  'Arrêter': 'Stop', 'Fabrication : {p}': 'Manufacturing: {p}', 'encore {n} course': '{n} more race', 'encore {n} courses': '{n} more races',
  'Montage de {p} après la prochaine course': '{p} fitted after the next race', 'Bloqué par le règlement cette saison': 'Blocked by the regulations this season',
  'Prochaine pièce : {p}': 'Next part: {p}', '{n} points': '{n} points', 'Lancer l\'étude': 'Start design', 'Tous les projets sont occupés': 'All project slots are busy', 'Complet': 'Full',
  'Une pièce passe par l\'étude (points de R&D), la fabrication puis le montage. Les écuries rivales développent aussi : surveille tes messages.': 'A part goes through design (R&D points), manufacturing, then fitting. Rival teams develop too: keep an eye on your messages.',
  'DÉVELOPPEMENT': 'DEVELOPMENT', 'Étude lancée : {p}': 'Design started: {p}', '{lab} agrandi': '{lab} expanded',
  'Pièce décevante : {p}': 'Disappointing part: {p}', 'lancée': 'started', 'retour à l\'étude': 'back to design', 'Points de R&D': 'R&D points',
  'Nouvelle pièce : {part}': 'New part: {part}', 'Montée sur la voiture et validée en piste : {dept} niveau {n}.': 'Fitted to the car and proven on track: {dept} level {n}.',
  'Pièce décevante : {part}': 'Disappointing part: {part}', 'En piste, elle ne donne pas ce que prévoyait la soufflerie : retour à l\'étude, une partie du travail est gardée.': 'On track it doesn\'t deliver what the wind tunnel promised: back to design, part of the work is kept.',
  'Rumeur du paddock': 'Paddock rumour', '{team} a apporté une évolution ({part}). Leur voiture semble plus rapide.': '{team} brought an upgrade ({part}). Their car looks faster.',
  'Règlement {s} : {name}': 'Season {s} rules: {name}',
  'Nouveau règlement aérodynamique': 'New aerodynamic regulations', 'Les évolutions aéro de l\'an dernier ne servent plus qu\'à moitié : tout le plateau repart presque de zéro en aéro.': 'Last year\'s aero upgrades are only half as useful: the whole grid almost starts again from scratch in aero.',
  'Moteurs gelés': 'Engine freeze', 'Aucun projet moteur cette saison : il faut trouver du temps ailleurs.': 'No engine projects this season: time must be found elsewhere.',
  'Plafond budgétaire abaissé': 'Lower cost cap', '20 % de points de R&D en moins cette saison, pour tout le monde.': '20% fewer R&D points this season, for everyone.',
  'Règlement stable': 'Stable regulations', 'Rien ne change : les écuries les mieux organisées prennent le large.': 'Nothing changes: the best-organised teams pull away.',
  'Nouveau package aéro': 'New aero package', 'Moins d\'appui pour tout le monde : les évolutions aéro perdent la moitié de leur effet.': 'Less downforce for everyone: aero upgrades lose half their effect.',
  'Voiture nouvelle génération': 'Next-generation car', 'Un châssis commun à tout le plateau : la moitié des évolutions châssis est perdue et les écarts se resserrent.': 'A common chassis for the whole field: half of the chassis upgrades are lost and the gaps close up.',
  'Moteurs bridés': 'Restricted engines', 'Une bride d\'admission pour tous : pas de projet moteur cette saison.': 'An intake restrictor for everyone: no engine projects this season.',
  'Même voiture que l\'an dernier : le travail de l\'atelier paie.': 'Same car as last year: the shop\'s work pays off.',
  'Nouvelle monoplace': 'New car', 'Le châssis change : la moitié des évolutions châssis est perdue.': 'The chassis changes: half of the chassis upgrades are lost.',
  'Aéro simplifiée': 'Simplified aero', 'Moins d\'appui pour suivre de près : un quart des évolutions aéro est perdu.': 'Less downforce to follow closely: a quarter of the aero upgrades are lost.',
  'Rien ne change cette saison.': 'Nothing changes this season.', 'Balance de performance': 'Balance of performance',
  'Les commissaires équilibrent les voitures : ton département le plus avancé perd un niveau.': 'The stewards balance the cars: your most advanced department loses a level.',
  'Aéro limitée': 'Limited aero', 'Un quart des évolutions aéro est perdu pour tout le monde.': 'A quarter of the aero upgrades are lost for everyone.',
  /* pièces */
  'Carburateur': 'Carburettor', 'Échappement': 'Exhaust', 'Allumage': 'Ignition', 'Rapport de chaîne': 'Chain ratio', 'Admission': 'Intake', 'Embrayage': 'Clutch', 'Préparation moteur': 'Engine tuning', 'Moteur préparé': 'Tuned engine',
  'Pneus plus tendres': 'Softer tyres', 'Réglage de voie': 'Track width setting', 'Châssis plus souple': 'More flexible chassis', 'Moyeux': 'Hubs', 'Siège ajusté': 'Fitted seat', 'Barre de torsion': 'Torsion bar', 'Pare-chocs': 'Bumpers', 'Châssis neuf': 'New chassis',
  'Arbre à cames': 'Camshaft', 'Refroidissement': 'Cooling', 'Culasse': 'Cylinder head', 'Moteur de course': 'Race engine', 'Ressorts': 'Springs', 'Amortisseurs': 'Dampers', 'Décalage des roues': 'Wheel offset', 'Allègement': 'Weight saving', 'Arceau': 'Roll cage', 'Pneus terre': 'Dirt tyres',
  'Filtre à air': 'Air filter', 'Radiateur': 'Radiator', 'Transmission': 'Driveline', 'Roulements': 'Bearings', 'Durites': 'Hoses', 'Câblage': 'Wiring', 'Pompe à huile': 'Oil pump', 'Moteur endurance': 'Endurance engine',
  'Turbo': 'Turbo', 'Cartographie': 'Engine mapping', 'Différentiel': 'Differential', 'Moteur gonflé': 'Boosted engine', 'Angle de braquage': 'Steering angle', 'Frein à main': 'Handbrake', 'Carrossage': 'Camber', 'Barre antiroulis': 'Anti-roll bar', 'Pneus arrière': 'Rear tyres',
  'Châssis de short track': 'Short-track chassis', 'Ressorts de piste': 'Track springs', 'Géométrie asymétrique': 'Asymmetric geometry', 'Freins de short track': 'Short-track brakes', 'Châssis de superspeedway': 'Superspeedway chassis',
  'Lubrification': 'Lubrication', 'Moteur de qualification': 'Qualifying engine', 'Becquet': 'Spoiler', 'Carrosserie lissée': 'Smoothed bodywork', 'Bas de caisse': 'Side skirts', 'Nez profilé': 'Shaped nose', 'Rétroviseurs profilés': 'Streamlined mirrors', 'Lunette arrière': 'Rear window', 'Jupes': 'Skirts', 'Package de superspeedway': 'Superspeedway package', 'Freins renforcés': 'Reinforced brakes',
  'Aileron avant': 'Front wing', 'Aileron arrière': 'Rear wing', 'Diffuseur': 'Diffuser', 'Dérives': 'Fins', 'Pontons': 'Sidepods', 'Écopes': 'Ducts', 'Paquet aéro': 'Aero package',
  'Électronique': 'Electronics', 'Boîte de vitesses': 'Gearbox', 'Moteur révisé': 'Revised engine', 'Suspension': 'Suspension', 'Freins': 'Brakes', 'Direction': 'Steering', 'Rigidité': 'Stiffness', 'Géométrie': 'Geometry', 'Châssis évolution': 'Chassis upgrade',
  'Aileron arrière basse traînée': 'Low-drag rear wing', 'Bords du fond': 'Floor edges', 'Écopes de freins': 'Brake ducts', 'Paquet aéro complet': 'Full aero package', 'Suspension avant': 'Front suspension', 'Rigidité de la coque': 'Monocoque stiffness', 'Suspension arrière': 'Rear suspension', 'Répartition des masses': 'Weight distribution', 'Châssis évolution B': 'B-spec chassis',
  'Récupération d\'énergie': 'Energy recovery', 'Injection': 'Injection', 'Batterie plus légère': 'Lighter battery', 'Combustion': 'Combustion', 'Moteur spécification 2': 'Spec 2 engine',
  'Boîte de vitesses renforcée': 'Reinforced gearbox', 'Refroidissement des freins': 'Brake cooling', 'Hydraulique': 'Hydraulics', 'Capteurs': 'Sensors', 'Pompe à carburant': 'Fuel pump', 'Joints': 'Seals', 'Banc d\'endurance': 'Endurance rig',
  'Lame avant': 'Front splitter', 'Ouïes': 'Louvres', 'Canards': 'Canards', 'Rétroviseurs': 'Mirrors', 'Kit aéro': 'Aero kit', 'Hybride': 'Hybrid', 'Moteur évolution': 'Engine upgrade',
  'Freins endurance': 'Endurance brakes', 'Radiateurs': 'Radiators', 'Phares de nuit': 'Night lights', 'Spécification 24 heures': '24-hour spec'
});
