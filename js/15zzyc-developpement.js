'use strict';
/* =====================================================================
   PAGE « VOITURE » : UN SEUL ÉCRAN POUR AMÉLIORER LA VOITURE (logique : 13i-dev.js ; détail : docs/CARRIERE.md, « La voiture »).
   En haut, ce qu'on a à dépenser et les pièces en préparation avec leur date de fin ; dessous, quatre rayons (moteur, tenue de route,
   châssis, fiabilité et stands), où chaque pièce dit ce qu'elle coûte, quand elle sera prête et ce qu'elle change sur la piste ;
   puis l'équipe technique. Mêmes gestes pour un pilote (points de développement) et pour un patron (euros).
   ===================================================================== */
{
  const row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>', note = (t) => '<div class="note">' + t + '</div>';
  const pips = (n, m) => '<span class="dvpips">' + Array.from({ length: m }, (_, i) => '<i' + (i < n ? ' class="on"' : '') + '></i>').join('') + '</span>';
  const card = (t, h, cls) => '<div class="hcard' + (cls ? ' ' + cls : '') + '"><h3>' + t + '</h3>' + h + '</div>';
  const chip = (a, t, on, off) => '<div class="chip' + (on ? ' on' : '') + (off ? ' off' : '') + '" data-hx="' + a + '" role="button"' + (off ? ' aria-disabled="true"' : '') + '>' + t + '</div>';
  const nDays = (n) => T(n > 1 ? '{n} jours' : '{n} jour', { n });

  Object.assign(Game, {
    devMoney(cr, n) { return Dev.pts(cr) ? Compteurs.nPieces(n) : fmtMoney(n); },
    /* une pièce qui se prépare : barre, date de fin, accélérer, arrêter */
    devJob(cr, p) {
      const who = p.w ? ' <small>' + escH(T('pour {m}', { m: Patron.drv(cr, p.w - 1).name })) + '</small>' : '', can = Dev.canRush(cr, p), k = can ? Dev.rushPrice(cr, p) : 0;
      return '<div class="dvjob"><div class="dvh"><b>' + escH(Dev.nameOf(cr, p.d)) + '</b>' + who + (p.tries ? ' <span class="tg hot">' + T('à retravailler') + '</span>' : '') + '<em>' + T('prête le {d}', { d: Temps.endOf(cr, p) }) + ' · ' + nDays(p.l) + '</em></div>' +
        '<div class="bar2"><i style="width:' + Math.round(100 * clamp(1 - p.l / Math.max(1, p.n), 0.02, 1)) + '%"></i></div><div class="qchips">' +
        (can ? chip('dv:rush:' + p.d, T(p.tries ? 'Réparer en 2 jours' : 'Accélérer (moitié du temps)') + ' · ' + fmtMoney(k), false, cr.money < k) : p.r ? '<span class="tg">' + T('accélérée') + '</span>' : '') + chip('dv:stop:' + p.d, T('Arrêter') + (Dev.back(p) ? ' (+' + this.devMoney(cr, Dev.back(p)) + ')' : '')) + '</div></div>';
    },
    /* une pièce du rayon */
    devItem(cr, key) {
      const st = Dev.state(cr, key), u = key.slice(0, 2) === 'u:' ? key.slice(2) : '', t = key.slice(0, 2) === 't:' ? key.slice(2) : '', D = DEV_DEPTS[key];
      const lv = u ? cr.up[u] | 0 : D ? cr.rd[key] | 0 : 0, mx = u ? CFG.eco.maxLevel : D ? RD_MAX : 0, name = escH(Dev.nameOf(cr, key)) + (t ? ' <span class="tg">' + T('innovation') + '</span>' : ''), B = u ? BRANCHES[u] : null;
      const way = u && cr.br[u] ? note(escH(T('Voie : {w}', { w: T(B[cr.br[u] - 1].name) })) + ' ' + chip('dv:way:' + u, T('Passer à {w}', { w: escH(T(B[2 - cr.br[u]].name)) }))) : '';
      const head = (x) => '<div class="dvit' + (st === 'run' ? ' run' : '') + '"><div class="dvt"><b>' + name + '</b>' + (mx ? ' ' + pips(lv, mx) + (D && Dev.gap(cr, key) ? ' ' + pips(cr.boss.rd2[key] | 0, RD_MAX) : '') : '') + '<span>' + escH(Dev.fxOf(cr, key).join(' · ')) + '</span>' + x + '</div>';
      if (st === 'max') return '<div class="dvit"><div class="dvt"><b>' + (u ? escH(T(DEV_UP[u])) : D ? escH(T(D.name)) : name) + '</b> ' + pips(mx, mx) + '<span>' + T('Niveau maximal') + '</span>' + way + '</div></div>';
      if (st === 'run') { const p = Dev.job(cr, key); return head('<small>' + T('prête le {d}', { d: Temps.endOf(cr, p) }) + '</small>' + way) + '</div>'; }
      if (st === 'block') return head('<small>' + T('Bloqué par le règlement cette saison') + '</small>') + '</div>';
      if (st === 'lock') { const q = TECH.find((n) => n.id === t); return head('<small>' + T('Après : {p}', { p: escH([].concat(q.req || []).filter((r) => !Career4.owned(cr).includes(r)).map((r) => T(Career4.node(cr, r).name)).join(', ')) }) + '</small>') + '</div>'; }
      if (D && Dev.gap(cr, key)) {          // patron : une voiture a la pièce, l'autre pas encore
        const n = Patron.fabPrice(cr, key, 1), g = Dev.gap(cr, key); return '<div class="dvit"><div class="dvt"><b>' + escH(T(Dev.partName(cr, key, Dev.top(cr, key)))) + '</b><span>' + T('montée seulement sur la voiture de {m}', { m: escH(Patron.drv(cr, g > 0 ? 0 : 1).name) }) + '</span></div><div class="dvb">' + chip('dv:copy:' + key, T('Pour {m}', { m: escH(Patron.drv(cr, g > 0 ? 1 : 0).name) }) + ' · ' + fmtMoney(n), true, st !== 'gap') + '</div></div>';
      }
      const n = Dev.price(cr, key), why = st === 'full' ? T('atelier complet') : st === 'cash' ? Dev.pts(cr) ? T('il manque {n} pièces', { n: n - Pilote.dcOf(cr).dev.pts }) : T('il manque {m}', { m: fmtMoney(n - cr.money) }) : st === 'cap' ? T('plafond de dépenses atteint') : '', off = st !== 'ok';
      const when = '<small>' + nDays(Dev.days(cr, key)) + (why ? ' · <i class="neg">' + why + '</i>' : '') + '</small>', price = ' · ' + this.devMoney(cr, n);
      let b;
      if (u && lv === 2) b = B.map((o, i) => chip('dv:go:' + key + ':' + (i + 1), '<b>' + T(o.name) + '</b>' + price + '<small>' + escH(T(o.hint)) + (u === 'body' && !i && Career2.useless(cr, 'pass') ? '. ' + escH(T(Career2.useless(cr, 'pass'))) : '') + '</small>', false, off)).join('');
      else b = chip('dv:go:' + key, T(D && Dev.canOne(cr) ? 'Pour les deux voitures' : 'Lancer') + price, true, off) + (D && Dev.canOne(cr) ? [1, 2].map((w) => chip('dv:go:' + key + ':' + w, T('{m} seul', { m: escH(Patron.drv(cr, w - 1).name) }) + ' · ' + fmtMoney(Dev.price(cr, key, w)) + ' · ' + nDays(Dev.days(cr, key, w)), false, off)).join('') : '');
      return head(when + way) + '<div class="dvb">' + b + '</div></div>';
    },
    devHtml() {
      const cr = this.career, P = Dev.prof(cr), J = Dev.jobs(cr).slice().sort((a, b) => a.l - b.l), pts = Dev.pts(cr), own = Patron.on(cr), reg = Dev.regOf(cr), free = Dev.slots(cr) - J.length;
      /* ce qu'on a, qui décide, ce qui se prépare */
      let L = card(T(pts ? 'PIÈCES À DÉPENSER' : 'TON ARGENT'), '<div class="purse">' + Compteurs.ic(pts ? 'pieces' : 'argent', 26) + (pts ? fmtInt(Pilote.dcOf(cr).dev.pts) : fmtMoney(cr.money)) + '</div>' +
        note(T(pts ? 'Gagnées à chaque séance, plus si tu finis devant. Elles paient toutes les améliorations de la voiture.' : 'Il paie toutes les améliorations de la voiture.')) + (own ? row(T('Encore libre sous le plafond de la saison'), fmtMoney(Patron.room(cr))) : ''));
      if (Career4.canDeleg(cr)) {
        const has = Argent.upsOf(cr), p0 = cr.prio | 0;
        L += card(T('QUI CHOISIT LES AMÉLIORATIONS ?'), '<div class="qchips">' + chip('deleg:1', T('L\'écurie s\'en occupe'), !!cr.deleg) + chip('deleg:0', T('Je décide de tout'), !cr.deleg) + '</div>' + (cr.deleg ? '<h4>' + T('TA PRIORITÉ') + '</h4><div class="qchips">' + Argent.PRIO.map((q, i) => (q.k && !has.includes(q.k) ? '' : chip('prio:' + i, T(q.name), p0 === i))).join('') + '</div>' + note(T((Argent.PRIO[p0] || Argent.PRIO[0]).hint)) : '') +
          note(T(cr.deleg ? 'Ton écurie commande les améliorations avec ses pièces, s\'occupe de ta préparation physique et signe un sponsor si tu n\'en as pas choisi. Ton argent reste à toi.' : 'Tu commandes toi-même les améliorations, avec les pièces de l\'écurie, et tu choisis ton sponsor.')));
      }
      L += card(T('EN PRÉPARATION') + ' · ' + J.length + ' / ' + Dev.slots(cr), (J.length ? J.map((p) => this.devJob(cr, p)).join('') : note(T('L\'atelier est vide : choisis une amélioration.'))) + (J.length && free > 0 ? note(T(free > 1 ? 'Encore {n} places à l\'atelier.' : 'Encore {n} place à l\'atelier.', { n: free })) : ''));
      if (reg && cr.rd.reg.s === cr.season) L += card(T('RÈGLEMENT DE LA SAISON'), '<b>' + T(reg.name) + '</b>' + note(T(reg.desc)));
      /* l'équipe technique */
      const f = Dev.facLv(cr); let S = Local.mine(cr) ? row('<b>' + T('Ton local') + '</b> · ' + T(Local.name(Local.lv(cr))), pips(Local.lv(cr), Local.top(cr))) + note(T('Plus il est grand, moins les améliorations coûtent, et mieux elles se montent.')) + '<div class="qchips">' + chip('go:money:contract', T('Voir ton local ▸')) + '</div>' + (P.risk > 0 ? row(T('Réussite au montage'), Math.round(Dev.chance(cr) * 100) + ' %') : '') : P ? row('<b>' + T(P.lab) + '</b>', pips(f, P.fac)) + note(T('Améliorations des départements moins chères et montages plus sûrs à chaque niveau.') + (Dev.ownFac(cr) ? '' : ' ' + T('C\'est l\'usine de ton écurie : elle grandit avec la force de l\'écurie.'))) + (Dev.ownFac(cr) && f < P.fac ? '<div class="qchips">' + chip('dv:fac', T('Agrandir') + ' · ' + fmtMoney(Dev.facPrice(cr)), false, cr.money < Dev.facPrice(cr)) + '</div>' : '') +
        (P.risk > 0 ? row(T('Réussite au montage'), Math.round(Dev.chance(cr) * 100) + ' %') : '') : '';
      for (const p of ['eng', 'tech']) { const lv = cr.staff[p] | 0, n = this.staffPrice(cr, p); S += row('<b>' + T(STAFF[p].name) + '</b>', pips(lv, STAFF.max)) + note(T(STAFF[p].desc)) + (lv < STAFF.max ? '<div class="qchips">' + chip('dv:staff:' + p, T('Engager') + ' · ' + this.devMoney(cr, n), false, pts ? Pilote.dcOf(cr).dev.pts < n : cr.money < n) + '</div>' : ''); }
      const team = card(T('L\'ÉQUIPE TECHNIQUE'), S + (pts ? '' : note(T('Salaire du personnel : {m} par course.', { m: fmtMoney(own ? Patron.staffCost(cr) : (cr.staff.eng + cr.staff.tech) * 180) }))));
      const R = Dev.shelves(cr).map((x) => card(T(x.q.name).toUpperCase(), x.L.map((k) => this.devItem(cr, k)).join(''), 'dvshelf')).join('');
      return '<div class="hcols dvcols"><div class="hcol">' + R + team + '</div><div class="hcol">' + L + '</div></div>';
    },
    staffPrice(cr, p) { const lv = cr.staff[p] | 0; return Patron.on(cr) ? Patron.staffPrice(cr, p) : Dev.pts(cr) ? Argent.staffCost(lv) : STAFF[p].price * (lv + 1); },
    devAct(a) {
      const cr = this.career, [k, ...q] = a.split(':'), way = /^[12]$/.test(q[q.length - 1]) ? +q.pop() : 0, key = q.join(':'), say = (t) => this.toast(t, 2000), name = key && k !== 'staff' && k !== 'way' ? Dev.nameOf(cr, key) : '';
      const why = (n, st) => say(st === 'full' ? T('L\'atelier est complet : attends qu\'une amélioration soit prête') : st === 'cap' || !Patron.fits(cr, n) ? T('Plafond de dépenses atteint : il reste {m} pour cette saison', { m: fmtMoney(Patron.room(cr)) }) : Dev.pts(cr) && k !== 'rush' ? T('Il manque {n} pièces à dépenser', { n: Math.max(0, n - Pilote.dcOf(cr).dev.pts) }) : T('Pas assez d\'argent : il manque {m}', { m: fmtMoney(Math.max(0, n - cr.money)) }));
      if (k === 'go') { const st = Dev.state(cr, key, way), o = { w: way, br: way }; if (!Dev.start(cr, key, o)) { why(Dev.price(cr, key, DEV_DEPTS[key] ? way : 0), st); return; } say(T('Commandée : {p}, prête le {d}', { p: name, d: Temps.endOf(cr, Dev.job(cr, key)) })); }
      else if (k === 'copy') { const st = Dev.state(cr, key); if (!Dev.copy(cr, key)) { why(Patron.fabPrice(cr, key, 1), st); return; } say(T('Commandée : {p}, prête le {d}', { p: name, d: Temps.endOf(cr, Dev.job(cr, key)) })); }
      else if (k === 'rush') { const p = Dev.job(cr, key); if (!Dev.canRush(cr, p)) return; if (!Dev.rush(cr, key)) { why(Dev.rushPrice(cr, p)); return; } say(T('{p} : prête le {d}', { p: name, d: Temps.endOf(cr, p) })); }
      else if (k === 'stop') { if (!Dev.stop(cr, key)) return; say(T('Arrêtée : {p}', { p: name })); }
      else if (k === 'way') { if (!cr.br[key]) return; cr.br[key] = 3 - cr.br[key]; say(T('Voie : {w}', { w: T(BRANCHES[key][cr.br[key] - 1].name) })); }
      else if (k === 'fac') { const n = Dev.facPrice(cr); if (!Dev.buyFac(cr)) { why(n); return; } say(T('{lab} agrandi', { lab: T(Dev.prof(cr).lab) })); }
      else if (k === 'staff') {
        const n = this.staffPrice(cr, key), lv = cr.staff[key] | 0; if (lv >= STAFF.max) return;
        if (Patron.on(cr)) { if (!this.bossStaff(key)) return; }
        else if (Dev.pts(cr)) { const d = Pilote.dcOf(cr).dev; if (d.pts < n) { why(n); return; } d.pts -= n; d.spent += n; cr.staff[key]++; }
        else { if (cr.money < n) { why(n); return; } cr.money -= n; cr.staff[key]++; Inter.book(cr, 'staff', n); }
        say(T('{s} : niveau {n}', { s: T(STAFF[key].name), n: cr.staff[key] }));
      } else return;
      Sound.chime(); this.applyUpgrades(this.player); this.persist(); this.renderHub();
    }
  });
  /* messages : les valeurs (atelier, pièce, écurie) sont traduites à l'affichage, et l'effet d'une pièce est écrit à ce moment-là */
  const tp = (p) => { const o = {}; for (const k in p || {}) o[k] = k === 'fx' ? Dev.fxOf(Game.career, p[k]).join(', ') : typeof p[k] === 'string' ? T(p[k]) : p[k]; return o; };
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
  'Moteur et châssis d\'abord : sur la terre, la voiture doit glisser sans casser.': 'Engine and chassis first: on dirt, the car must slide without breaking.',
  'Sur les ovales : le châssis fait la différence, le moteur suit, l\'aéro est encadrée par les « packages » de la fédération.': 'On ovals: the chassis makes the difference, the engine follows, and aero is framed by the sanctioning body\'s "packages".',
  'Réussite au montage': 'Fitting success',
  'Montage': 'Fitting', 'niveau': 'level', 
  'C\'est l\'usine de ton écurie : elle grandit avec la force de l\'écurie.': 'This is your team\'s factory: it grows with the team\'s strength.',
  'RÈGLEMENT DE LA SAISON': 'THIS SEASON\'S REGULATIONS', 'points': 'points', 
  'Arrêter': 'Stop', 
  'Bloqué par le règlement cette saison': 'Blocked by the regulations this season',
 
  '{lab} agrandi': '{lab} expanded',
  
  'innovation': 'innovation', 'Améliorer': 'Upgrade', 'Ma voiture': 'My car', 'PIÈCES À DÉPENSER': 'TOKENS TO SPEND', 'TON ARGENT': 'YOUR MONEY', 'RÉGLAGES ET LIVRÉE': 'SETUP AND LIVERY',
  'Gagnées à chaque séance, plus si tu finis devant. Elles paient toutes les améliorations de la voiture.': 'Earned in every session, more if you finish ahead. They pay for every upgrade on the car.', 'Il paie toutes les améliorations de la voiture.': 'It pays for every upgrade on the car.',
  'Encore libre sous le plafond de la saison': 'Still free under the season cap', 'QUI CHOISIT LES AMÉLIORATIONS ?': 'WHO PICKS THE UPGRADES?',
  'Ton écurie commande les améliorations avec ses pièces, s\'occupe de ta préparation physique et signe un sponsor si tu n\'en as pas choisi. Ton argent reste à toi.': 'Your team orders the upgrades with its tokens, looks after your fitness and signs a sponsor if you have not picked one. Your money stays yours.',
  'Tu commandes toi-même les améliorations, avec les pièces de l\'écurie, et tu choisis ton sponsor.': 'You order the upgrades yourself, with the team\'s tokens, and you pick your sponsor.',
  'EN PRÉPARATION': 'IN PROGRESS', 'En préparation': 'In progress', 'L\'atelier est vide : choisis une amélioration.': 'The workshop is empty: pick an upgrade.', 'Encore {n} place à l\'atelier.': '{n} workshop slot left.', 'Encore {n} places à l\'atelier.': '{n} workshop slots left.',
  'L\'ÉQUIPE TECHNIQUE': 'THE TECHNICAL TEAM', 'Améliorations des départements moins chères et montages plus sûrs à chaque niveau.': 'Cheaper department upgrades and safer fitting with each level.',
  'Améliorations des départements moins chères (25 % de travail en plus par niveau) et toutes prêtes 6 % plus vite': 'Cheaper department upgrades (25% more work per level), and every upgrade ready 6% sooner',
  'Tenue de route': 'Handling', 'Châssis et carrosserie': 'Chassis and bodywork', 'Fiabilité et stands': 'Reliability and pit crew', 'MOTEUR': 'ENGINE', 'TENUE DE ROUTE': 'HANDLING', 'CHÂSSIS ET CARROSSERIE': 'CHASSIS AND BODYWORK', 'FIABILITÉ ET STANDS': 'RELIABILITY AND PIT CREW',
  'Moteur plus puissant': 'More powerful engine', 'Pneus et suspensions': 'Tyres and suspension', 'Carrosserie renforcée': 'Stronger bodywork', 'Équipe aux stands': 'Pit crew',
  'prête le {d}': 'ready on {d}', 'à retravailler': 'being reworked', 'accélérée': 'sped up', 'Réparer en 2 jours': 'Fix in 2 days', 'Accélérer (moitié du temps)': 'Speed up (half the time)', 'Voie : {w}': 'Path: {w}', 'Passer à {w}': 'Switch to {w}', 'Après : {p}': 'After: {p}', 'Lancer': 'Order',
  'montée seulement sur la voiture de {m}': 'only fitted to {m}\'s car', 'Pour {m}': 'For {m}', '{m} seul': '{m} only', 'atelier complet': 'workshop full', 'il manque {n} pièces': '{n} tokens short', 'il manque {m}': '{m} short', 'plafond de dépenses atteint': 'spending cap reached',
  'L\'atelier est complet : attends qu\'une amélioration soit prête': 'The workshop is full: wait for an upgrade to be ready', 'Commandée : {p}, prête le {d}': 'Ordered: {p}, ready on {d}', '{p} : prête le {d}': '{p}: ready on {d}', 'Arrêtée : {p}': 'Stopped: {p}',
  '+{n} km/h en pointe': '+{n} km/h top speed', '+{n} % d\'accélération': '+{n}% acceleration', '+{n} % d\'adhérence': '+{n}% grip', '+{n} % de freinage': '+{n}% braking', '−{n} % d\'usure des pneus': '−{n}% tyre wear', '−{n} % de dégâts': '−{n}% damage', '−{n} % de carburant': '−{n}% fuel', '+{n} % d\'aspiration': '+{n}% slipstream', 'arrêts au stand {n} s plus courts': 'pit stops {n} s shorter',
  'Montée sur la voiture : {fx}.': 'Fitted to the car: {fx}.', 'Montée sur la voiture de {m} : {fx}.': 'Fitted to {m}\'s car: {fx}.',
  'En piste, elle ne donne pas ce que prévoyaient les calculs : elle repart à l\'atelier pour {n} jours. Tu peux payer une réparation express.': 'On track it does not deliver what the numbers promised: it goes back to the workshop for {n} days. You can pay for an express fix.',
  'Un petit atelier : deux améliorations à la fois, vite prêtes.': 'A small workshop: two upgrades at a time, quickly ready.', 'Puissance et angle : deux améliorations à la fois.': 'Power and angle: two upgrades at a time.', 'Trois améliorations à la fois : l\'aéro compte beaucoup.': 'Three upgrades at a time: aero matters a lot.',
  'L\'usine complète : quatre améliorations à la fois, plus longues à fabriquer et parfois décevantes en piste. Un nouveau règlement chaque saison.': 'The full factory: four upgrades at a time, slower to build and sometimes disappointing on track. New regulations every season.', 'Trois améliorations à la fois ; la balance de performance rattrape les voitures trop en avance.': 'Three upgrades at a time; balance of performance reins in cars that are too far ahead.',
  'Monter huit améliorations sur ta voiture dans la même saison.': 'Fit eight upgrades to your car in the same season.',
  'Nouvelle pièce : {part}': 'New part: {part}', 'Nouvelle amélioration : {part}': 'New upgrade: {part}', 
  'Pièce décevante : {part}': 'Disappointing part: {part}', 'Amélioration décevante : {part}': 'Disappointing upgrade: {part}',
  'Rumeur du paddock': 'Paddock rumour', '{team} a apporté une évolution ({part}). Leur voiture semble plus rapide.': '{team} brought an upgrade ({part}). Their car looks faster.',
  'Règlement {s} : {name}': 'Season {s} rules: {name}',
  'Nouveau règlement aérodynamique': 'New aerodynamic regulations', 'Les évolutions aéro de l\'an dernier ne servent plus qu\'à moitié : tout le plateau repart presque de zéro en aéro.': 'Last year\'s aero upgrades are only half as useful: the whole grid almost starts again from scratch in aero.',
  'Moteurs gelés': 'Engine freeze', 'Aucune amélioration du moteur cette saison : il faut trouver du temps ailleurs.': 'No engine upgrades this season: time must be found elsewhere.',
  'Plafond budgétaire abaissé': 'Lower cost cap', 'Les améliorations coûtent 25 % de plus cette saison, pour tout le monde.': 'Upgrades cost 25% more this season, for everyone.',
  'Règlement stable': 'Stable regulations', 'Rien ne change : les écuries les mieux organisées prennent le large.': 'Nothing changes: the best-organised teams pull away.',
  'Nouveau package aéro': 'New aero package', 'Moins d\'appui pour tout le monde : les évolutions aéro perdent la moitié de leur effet.': 'Less downforce for everyone: aero upgrades lose half their effect.',
  'Voiture nouvelle génération': 'Next-generation car', 'Un châssis commun à tout le plateau : la moitié des évolutions châssis est perdue et les écarts se resserrent.': 'A common chassis for the whole field: half of the chassis upgrades are lost and the gaps close up.',
  'Moteurs bridés': 'Restricted engines', 'Une bride d\'admission pour tous : pas d\'amélioration du moteur cette saison.': 'An intake restrictor for everyone: no engine upgrades this season.',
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

Object.assign(I18N.en, {
  'Ton local': 'Your base', 'Voir ton local ▸': 'See your base ▸',
  'Plus il est grand, moins les améliorations coûtent, et mieux elles se montent.': 'The bigger it is, the cheaper upgrades are, and the better they fit.'
});          // B62
