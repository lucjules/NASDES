'use strict';
/* =====================================================================
   Audit 8 (lot G) · TON ÉCURIE et L'ÉDITEUR D'ÉCURIES (interface ; la logique est dans 13m-patron.js et 13l-ecuries.js)
   - Pilote-patron : des cartes (identité, budget d'une course, les deux pilotes, recrutement, partenaires, usine et personnel, concept de la
     voiture, histoire, vente) montrées au QG (onglet Écurie), à l'intersaison (écrans Contrats et Pré-saison) et dans « Nouvelle carrière ».
   - Pilote sous contrat : la carte « Racheter une écurie », à l'intersaison et au QG tant que la saison n'a pas commencé.
   - Éditeur : renommer et repeindre les écuries du jeu, renommer leurs pilotes, partager par code (panneau « teamed »).
   Boutons : data-bs="action:valeur" ; champs : data-bsi="champ". Les deux sont écoutés une seule fois, sur tout le document : les mêmes
   cartes servent dans plusieurs écrans.
   ===================================================================== */
(() => {
  const G = Game;
  const row = (a, b, cls) => '<div class="row2' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><em>' + b + '</em></div>';
  const note = (t) => '<div class="note">' + t + '</div>';
  const stars = (v) => { const k = Math.round(clamp(v, 0, 1) * 5); return '<span class="star">' + '★'.repeat(k) + '<span style="opacity:.25">' + '★'.repeat(5 - k) + '</span></span>'; };
  const chip = (act, t, on, off) => '<div class="chip' + (on ? ' on' : '') + (off ? ' off' : '') + '" data-bs="' + act + '" role="button">' + t + '</div>';
  const chips = (L) => '<div class="chips">' + L.join('') + '</div>';
  const bar = (v, bad, warn) => '<div class="bar2' + (v < bad ? ' bad' : v < warn ? ' warn' : '') + '"><i style="width:' + Math.round(clamp(v, 0, 1) * 100) + '%"></i></div>';
  const buy = (cr, act, t, price) => '<div class="chips bsbuy">' + chip(act, t + ' · ' + fmtMoney(price), cr.money >= price) + '</div>';
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtMoney(Math.abs(n));
  const color = (f, v, t) => '<label class="colpick">' + t + ' <input type="color" data-bsi="' + f + '" value="' + hex6(v) + '"></label>';
  const text = (f, v, t, n) => '<label class="bst"><span>' + t + '</span><input type="text" data-bsi="' + f + '" maxlength="' + n + '" value="' + escH(v) + '" autocomplete="off" spellcheck="false"></label>';
  /* une voiture vue de côté, aux deux couleurs de l'écurie : l'aperçu de l'éditeur */
  const flag = (a, b, id) => '<svg class="bsflag" viewBox="0 0 120 34" aria-hidden="true"' + (id ? ' id="' + id + '"' : '') + '><path class="a" d="M4 24q0-7 9-8l18-2q12-9 27-9h10q14 0 24 9l16 2q9 1 9 8v2q0 2-3 2H7q-3 0-3-2z" fill="' + hex6(a) + '" stroke="rgba(255,255,255,.4)"/><path class="b" d="M5 21h112v3H5z" fill="' + hex6(b) + '"/><path d="M37 14q9-6 21-6h9q12 0 19 6z" fill="#0b0f18"/><circle cx="28" cy="27" r="6.5" fill="#15171c"/><circle cx="93" cy="27" r="6.5" fill="#15171c"/><circle class="b" cx="28" cy="27" r="3" fill="' + hex6(b) + '"/><circle class="b" cx="93" cy="27" r="3" fill="' + hex6(b) + '"/></svg>';
  const paintFlag = (id, a, b) => { const s = $(id); if (!s) return; s.querySelectorAll('.a').forEach((e) => e.setAttribute('fill', hex6(a))); s.querySelectorAll('.b').forEach((e) => e.setAttribute('fill', hex6(b))); };
  /* usure du moteur : courses faites depuis la dernière révision */
  const wearRow = (cr) => { const e = cr.boss.eng, n = Motoriste.eng(cr).r, k = clamp(1 - e.u / n, 0, 1), l = Motoriste.late(cr); return row(T('Révision'), l > 0 ? '<b class="neg">' + T('à faire') + '</b>' : T('dans {n} course(s)', { n: Math.max(1, Math.ceil(n - e.u)) }), l > 0 ? 'no' : '') + bar(k, 0.15, 0.4); };
  const age = (d) => T('{n} ans', { n: d.age });

  /* ---------- les cartes du patron : chacune rend [titre, contenu] ---------- */
  const CARDS = {
    ident(cr) {
      const b = cr.boss, k = cr.tr.filter((x) => x > cr.tr[b.t]).length + 1, ct = Meta.teamStandings(cr), i = ct.findIndex((r) => r.t === b.t);
      let h = '<div class="bsid">' + flag(b.col, b.c2, 'bsFlag') + '<div><b style="color:' + Ecuries.uiCol(b.col) + '">' + escH(b.name) + '</b><small>' + T(b.how === 'buy' ? 'Rachetée saison {s}' : 'Fondée saison {s}', { s: b.since }) + '</small></div></div>' +
        row(T('Force de l\'écurie'), stars(cr.tr[b.t]) + ' ' + T('{r} sur {n} écuries', { r: ord(k), n: cr.tr.length })) + (cr.round > 0 && i >= 0 ? row(T(Meta.ctr(cr, 'Constructeurs')), ord(i + 1) + ' · ' + T('{n} pts', { n: ct[i].p })) : '') +
        note(T('La force suit d\'une saison à l\'autre ton usine, ton personnel, tes nouvelles pièces et tes résultats.'));
      if (this.bossEd) h += '<div class="bsed">' + text('b.name', b.name, T('Nom de l\'écurie'), Ecuries.NAME) + chips([color('b.col', b.col, T('Carrosserie')), color('b.c2', b.c2, T('Accent'))]) + '</div>';
      return [T('TON ÉCURIE'), h + chips([chip('edit', T(this.bossEd ? 'Terminé' : 'Nom et couleurs'), this.bossEd), chip('teamed', T('Les autres écuries ▸'))])];
    },
    budget(cr) {
      const b = Patron.budget(cr);
      const h = row(T('Sponsor principal'), signed(b.inn.spon), 'ok') + row(T('Partenaires (part fixe)'), signed(b.inn.part), 'ok') + row(T('Frais des deux voitures'), signed(-b.out.run), 'no') + row(T('Salaires des pilotes'), signed(-b.out.wage), 'no') +
        (b.out.staff ? row(T('Personnel'), signed(-b.out.staff), 'no') : '') + row(T('Avant les primes de course'), signed(b.fixed - b.spend), 'tot') +
        note(b.even >= Math.min(20, Meta.NT * 2 - 2) ? T('Même avec deux voitures au fond du classement, le compte est bon.') : b.even ? T('À l\'équilibre si tes deux voitures finissent autour de la {r} place. Une victoire rapporte {w}.', { r: ord(b.even), w: fmtMoney(b.win) }) : T('Même une victoire ne couvre pas ces dépenses : réduis le budget.')) + note(T('Une bonne place coûte aussi : les mécaniciens et les pilotes touchent leur part de la prime ({a} pour une victoire).', { a: fmtMoney(Patron.primAt(cr, 1)) })) + (b.inn.bonus ? note(T('Primes possibles des partenaires : {m} par course.', { m: '+' + fmtMoney(b.inn.bonus) })) : '');
      const cap = Patron.cap(cr), left = Patron.room(cr), capH = '<div class="bsl">' + T('Plafond de dépenses de la saison') + '</div>' + '<div class="bar2' + (left < cap * 0.15 ? ' warn' : '') + '"><i style="width:' + Math.round(100 * clamp(1 - left / cap, 0, 1)) + '%"></i></div>' + row(T('Dépensé'), fmtMoney(Patron.capUsed(cr))) + row(T('Réservé : personnel jusqu\'à la fin'), fmtMoney(Patron.capDue(cr))) + row('<b>' + T('Encore libre') + '</b>', '<b>' + fmtMoney(left) + '</b> / ' + fmtMoney(cap)) + note(T('Pièces, usine et personnel comptent dans le plafond. Les salaires des pilotes et les frais de course n\'y comptent pas.')) +
        note(T('En fin de saison, l\'écurie garde {a} de réserve et partage {p} % du reste avec l\'équipe : le moral des pilotes monte.', { a: fmtMoney(Patron.reserve(cr)), p: Math.round(PATRON_K.share * 100) }) + (Patron.shareDue(cr) ? ' ' + T('Avec la caisse d\'aujourd\'hui : {m}.', { m: fmtMoney(Patron.shareDue(cr)) }) : ''));
      return [T('BUDGET D\'UNE COURSE'), h + capH];
    },
    /* les deux pilotes, voiture par voiture : le bouton choisit celui que tu conduis */
    mate(cr) {
      const o = cr.boss.ord | 0, hh = Pilote.h2hOf(cr), free = Patron.canDrive(cr), P = Dev.prof(cr), nm = [Patron.drv(cr, 0).name, Patron.drv(cr, 1).name];
      const one = (k) => {
        const s = Patron.seatOf(cr, k), d = Patron.drv(cr, s), you = cr.boss.av === s, m = s ? cr.boss.mate : cr.boss.m0, id = s ? Patron.mid(cr) : 0, st = cr.table[id], mo = m ? m.mo : 60, up = P ? P.depts.filter((q) => Dev.gap(cr, q) * (s ? -1 : 1) > 0) : [];
        return '<div class="bspil' + (s ? '' : ' on') + '"><div class="bsc"><div><b>' + escH('#' + this.bossNum(cr, k) + ' ' + d.name) + '</b> <small>' + T('voiture n° {n}', { n: k + 1 }) + '</small><br>' + stars(d.skill) + ' <small>' + (you ? T('ton pilote, sans salaire') : age(d) + ' · ' + fmtMoney(Patron.wageOf(cr, s)) + ' ' + T('par course')) + '</small></div>' +
          chip('drive:' + k, T(s ? 'Je le conduis' : 'Tu le conduis'), !s, s && !free) + '</div>' +
          (cr.round > 0 && st ? row(T('Championnat'), ord(Career.rankOf(cr, id)) + ' · ' + st.p + ' ' + T('pts')) : '') +
          (you || !m ? '' : row(T('Contrat'), T(m.y > 1 ? '{n} saisons' : 'jusqu\'à la fin de la saison', { n: m.y })) + row(T('Moral'), T(mo >= 75 ? 'excellent' : mo >= 50 ? 'bon' : mo >= 25 ? 'fragile' : 'au plus bas')) + bar(mo / 100, 0.25, 0.5)) +
          (up.length ? row(T('Pièce en avance'), up.map((q) => T(DEV_DEPTS[q].name)).join(', '), 'ok') : '') + '</div>';
      };
      return [T('TES DEUX PILOTES'), one(0) + one(1) + (cr.round > 0 ? row(T('Courses') + ' · ' + escH(nm[0]) + ' – ' + escH(nm[1]), hh.r[0] + ' – ' + hh.r[1]) : '') + note(T(free ? 'Tu choisis avant chaque week-end qui tu conduis ; l\'autre court sans toi.' : 'Le week-end a commencé : tu changeras de voiture à la prochaine épreuve.')) +
        '<div class="bsl">' + T('Consigne d\'équipe') + '</div>' + chips(PATRON_ORD.map((x, i) => chip('ord:' + i, T(x.name), o === i))) + note(T(PATRON_ORD[o].desc))];
    },
    cands(cr) {
      if (!Patron.canHire(cr)) return [T('RECRUTER'), note(T('Le recrutement est fermé pendant la saison : il rouvre à l\'intersaison.'))];
      const L = Patron.cands(cr).sort((a, b) => b.d.skill - a.d.skill), nm = (s) => escH(Patron.drv(cr, s).name);
      const h = L.map((o) => {
        const no = o.st === 'no', t = o.team >= 0 ? Meta.team(o.team) : null;
        return '<div class="bsh' + (no ? ' no' : '') + '"><div class="bsc"><div><b>' + escH(o.d.name) + '</b> <small>' + age(o.d) + (o.d.rookie ? ' · ' + T('jeune talent') : t ? ' · <span style="color:' + t.col + '">' + escH(T(t.name)) + '</span>' : '') + '</small><br>' + stars(o.d.skill) + (o.d.rookie ? ' <small class="nw">' + T('potentiel {n}', { n: '' }) + stars(o.d.pot) + '</small>' : '') + '</div>' +
          '<div class="bsr"><small>' + (no ? T('Refuse : il vise plus haut') : fmtMoney(o.wage) + ' ' + T('par course') + (o.st === 'dear' ? '<br>' + T('demande plus que son prix') : '')) + '</small></div></div>' + (no ? '' : chips([1, 0].map((s) => chip('hire:' + o.i + ':' + s, T('À la place de {m}', { m: nm(s) }))))) + '</div>';
      }).join('');
      const me = cr.boss.av < 0 ? '<div class="bsh"><b>' + escH((cr.driver && cr.driver.name) || T('Toi')) + '</b> <small>' + T('ton pilote, sans salaire') + '</small>' + chips([1, 0].map((s) => chip('back:' + s, T('À la place de {m}', { m: nm(s) })))) + '</div>' : '';
      return [T('RECRUTER'), note(T(Meta.ctr(cr, 'Tes deux pilotes restent si tu ne choisis personne. Un meilleur pilote rapporte des primes de course et des points chez les constructeurs.'))) + me + h];
    },
    parts(cr) {
      const n = Patron.slots(cr), P = cr.boss.part, L = P.length < n ? Patron.partOffers(cr) : [], w = Patron.W(cr), $m = (x) => fmtMoney(Math.round(w * x / 10) * 10);
      const line = (o) => '<div><b>' + escH(o.b) + '</b><br>' + Marques.html(o.b) + '<br><small>' + T(PATRON_PART[o.k].t) + '</small></div><div class="bsr"><small>' + $m(o.p) + ' ' + T('par course') + (o.x ? '<br>' + T('prime {m}', { m: '+' + $m(o.x) }) : '') + '</small>';
      let h = note(T('Partenaires signés : {a} sur {b}. La cote auprès des fans ouvre les places suivantes.', { a: P.length, b: n })) + P.map((o) => '<div class="bsc on">' + line(o) + '</div></div>').join('');
      if (L.length) h += '<div class="bsl">' + T('Propositions pour cette saison') + '</div>' + L.map((o, i) => '<div class="bsc">' + line(o) + chip('part:' + i, T('Signer')) + '</div></div>').join('');
      return [T('PARTENAIRES'), h];
    },
    /* un service : l'équipe s'en occupe, ou toi */
    auto(cr, k) {
      const a = cr.boss.auto[k], D = { t: ['SERVICE TECHNIQUE', 'Pièces de la voiture, usine et personnel.'], p: ['SERVICE PILOTES', 'Un meilleur pilote est engagé quand le budget le permet, jamais à la place de celui que tu conduis.'], c: ['SERVICE COMMERCIAL', 'Partenaires et sponsor principal.'] }[k];
      return [T(D[0]), chips([chip('auto:' + k + ':1', T('L\'équipe s\'en occupe'), a), chip('auto:' + k + ':0', T('Je décide'), !a)]) + note(T(D[1]) + ' ' + T(a ? 'L\'équipe garde toujours de quoi courir trois courses, et te dit ce qu\'elle fait dans tes messages. Tu peux quand même agir.' : 'Rien ne se fait sans toi.'))];
    },
    autoT(cr) { return CARDS.auto.call(this, cr, 't'); }, autoP(cr) { return CARDS.auto.call(this, cr, 'p'); }, autoC(cr) { return CARDS.auto.call(this, cr, 'c'); },
    study(cr) { return Dev.on(cr) ? [T('PIÈCES'), row(T('En cours'), escH(this.hubStudy(cr))) + row(T('En préparation'), Dev.jobs(cr).length + ' / ' + Dev.slots(cr)) + chips([chip('go:car:car', T('Choisir les pièces ▸'), true)])] : null; },
    /* cote auprès des fans : ce qu'elle ouvre, et les distinctions de la saison */
    fans(cr) {
      const b = cr.boss, D = b.dis.s === cr.season ? b.dis : { n: {}, got: [] }, nx = PATRON_FAN.find((p) => b.fan < p.n);
      return [T('COTE AUPRÈS DES FANS'), row('<b>' + Math.round(b.fan) + '</b> / 100', nx ? T('prochain palier : {n}', { n: nx.n }) : T('tout est ouvert'), 'ok') + bar(b.fan / 100, 0, 0) +
        PATRON_FAN.map((p) => row((b.fan >= p.n ? '✓ ' : '') + T(p.t), String(p.n), b.fan >= p.n ? 'ok' : '')).join('') + '<div class="bsl">' + T('Distinctions de la saison') + '</div>' +
        PATRON_DIS.map((q) => { const g = D.got.includes(q.id); return row((g ? '✓ ' : '') + T(q.t), g ? '+4' : Math.min(D.n[q.id] | 0, q.n) + ' / ' + q.n, g ? 'ok' : ''); }).join('') + note(T('Les résultats des deux voitures font bouger la cote à chaque course.'))];
    },
    spon(cr) {
      const k = cr.contract, n = cr.sponsorOffers.length, lv = cr.boss.com;
      return [T('SPONSOR PRINCIPAL'), (k ? Marques.html(k.brand) + row(T('Par course'), fmtMoney(k.per || 0)) + row(T('Objectif'), escH(Career.contractText(k.id, k.target))) + row(T('Prime'), fmtMoney(k.reward)) : '') + (n ? note(T(n > 1 ? '{n} offres attendent ta réponse.' : 'Une offre attend ta réponse.', { n })) + chips([chip('go:money:sponsor', T('Voir les offres ▸'), true)]) : note(T('De nouvelles offres arrivent à l\'intersaison. La cote auprès des fans en ouvre de plus grosses.'))) +
        '<div class="bsl">' + T('Responsable commercial') + '</div>' + row(T('Sponsors et partenaires paient plus (+6 % par niveau), les fans viennent plus vite.'), T('niveau {n}/{m}', { n: lv, m: STAFF.max })) + (lv < STAFF.max ? buy(cr, 'staff:com', T(lv ? 'Améliorer' : 'Engager'), Patron.staffPrice(cr, 'com')) : '')];
    },
    works(cr) {
      const P = Dev.prof(cr), f = cr.rd.fac | 0, mx = Patron.facMax(cr), pips = (n, m) => '<span class="dvpips">' + Array.from({ length: m }, (_, i) => '<i' + (i < n ? ' class="on"' : '') + '></i>').join('') + '</span>';
      let h = P ? row('<b>' + T(P.lab) + '</b>', pips(f, mx)) + note(T('Pièces des départements moins chères et montages plus sûrs à chaque niveau.') + ' ' + T('C\'est aussi ce qui compte le plus pour la force de l\'écurie.')) + (f < mx ? buy(cr, 'fac', T('Agrandir'), Patron.facPrice(cr)) : '') : '';
      for (const p of ['eng', 'tech']) { const lv = cr.staff[p] | 0; h += row('<b>' + T(STAFF[p].name) + '</b>', pips(lv, STAFF.max)) + note(T(STAFF[p].desc)) + (lv < STAFF.max ? buy(cr, 'staff:' + p, T('Engager'), Patron.staffPrice(cr, p)) : ''); }
      return [T('USINE ET PERSONNEL'), h + note(T('Salaire du personnel : {m} par course.', { m: fmtMoney(Patron.staffCost(cr)) }))];
    },
    /* le moteur et le châssis (13p-moteurs.js) ; une écurie d'avant garde son concept tant qu'elle n'a pas choisi de moteur */
    car(cr) {
      const dId = catDisc(cr).id, ci = Concept.forTeam(cr.boss.t, cr.seed), S = Motoriste.setOf(cr.cat), on = Motoriste.on(cr), e = cr.boss.eng;
      const lab = on ? row(T(S.a.l), '<b>' + escH(T(Motoriste.eng(cr).n)) + '</b>') + row(T(S.b.l), '<b>' + escH(T(Motoriste.cha(cr).n)) + '</b>') : '<div class="cptl"><span>' + escH(T(CONCEPTS[ci] ? CONCEPTS[ci].name : '')) + '</span></div>';
      return [T('TES DEUX VOITURES'), lab + (Concept.on(dId) || on ? '<div class="cptl"><span></span>' + Concept.chips(ci, dId) + '</div>' : '') + (on ? wearRow(cr) + row(T('Contrat'), T(e.y > 1 ? '{n} saisons' : 'jusqu\'à la fin de la saison', { n: e.y })) : '') + chips([chip('go:car:motor', T('Moteur et châssis ▸'), true)])];
    },
    /* page Voiture, Moteur et châssis : ce que tu as, et ce que tu peux signer */
    motorNow(cr) {
      if (!Motoriste.on(cr)) return [T('TON MOTEUR'), note(T('Ton écurie roule encore avec la voiture de ses débuts. Choisis un motoriste avant la première séance d\'une saison : la voiture prendra ses qualités, et ses défauts.')) + CARDS.car.call(this, cr)[1]];
      const e = cr.boss.eng, x = Motoriste.eng(cr), dId = catDisc(cr).id, m = x.g ? x.gx : MOTEUR_K.loyalMax;
      return [T('TON MOTEUR'), '<div class="engbig">' + this.engBadge(x, 56) + '<div><b>' + escH(T(x.n)) + '</b><br><small>' + escH(T(Motoriste.cha(cr).n)) + (e.wk ? ' · ' + T('moteur d\'usine') : '') + '</small></div></div><div class="cptl"><span>' + T('Voiture') + '</span>' + Motoriste.chips(cr, dId) + '</div>' +
        wearRow(cr) + note(T(Motoriste.late(cr) > 0 ? 'La révision est dépassée : le moteur perd de la puissance et peut casser à chaque tour.' : 'Une révision est à faire toutes les {n} courses. Au-delà, il perd de la puissance et casse plus facilement.', { n: x.r })) +
        (e.u > 0 ? buy(cr, 'rev', T('Réviser les deux moteurs'), Motoriste.revPrice(cr)) : '') +
        row(T('Contrat'), T(e.y > 1 ? '{n} saisons' : 'jusqu\'à la fin de la saison', { n: e.y })) + row(T('Saisons ensemble'), String(e.fid)) + bar(Math.min(1, e.fid / m), 0, 0) +
        note(T(e.wk ? 'Le motoriste te confie le même moteur que son équipe d\'usine, tant que tu restes devant.' : x.g ? 'Ce motoriste apprend avec toi : il progresse beaucoup à chaque saison passée ensemble.' : 'Plus vous restez ensemble, mieux il te connaît. Après deux saisons et un championnat dans les trois premiers, il te confie un moteur d\'usine.'))];
    },
    motorA(cr) {
      const S = Motoriste.setOf(cr.cat).a, can = Motoriste.canA(cr), cur = Motoriste.on(cr) ? Motoriste.eng(cr).id : '', two = Motoriste.on(cr) && cr.boss.eng.two;
      return [T('CE QUE TU PEUX SIGNER'), can ? (cur ? chips([chip('two:0', T('Une saison'), !two), chip('two:1', T('Deux saisons, 12 % moins cher'), two)]) : '') + this.engList(cr.cat, 'a', cur, { act: 'eng', cr }) : note(T(Motoriste.canB(cr) ? 'Ton contrat court encore une saison.' : 'Le moteur se choisit à l\'intersaison, avant la première séance.'))];
    },
    motorB(cr) {
      const S = Motoriste.setOf(cr.cat).b, can = Motoriste.canB(cr);
      return [T(S.t).toUpperCase(), can ? this.engList(cr.cat, 'b', Motoriste.on(cr) ? Motoriste.cha(cr).id : '', { act: 'cha', cr }) : note(T('Il se change à chaque intersaison, avant la première séance.'))];
    },
    hist(cr) {
      const H = cr.boss.hist; if (!H.length) return null;
      return [T('HISTOIRE DE L\'ÉCURIE'), H.slice(-8).reverse().map((q) => row(T('Saison {s}', { s: q.s }) + ' · ' + escH(T(CAT[q.cat].name)) + (Career.divName(q.cat, q.div) ? ' · ' + Career.divName(q.cat, q.div) : ''), ord(q.r) + ' · ' + T('{n} pts', { n: q.p }) + (q.w ? ' · ' + T('{w} V', { w: q.w }) : ''))).join('')];
    },
    sell(cr) {
      if (!Patron.canSell(cr)) return null;
      const v = Patron.value(cr), ask = this.bossAsk;
      return [T('VENDRE L\'ÉCURIE'), note(T('Tu toucherais {m} et tu resterais premier pilote dans la même équipe, sous contrat pour une saison. L\'écurie reprendrait son ancien nom.', { m: fmtMoney(v) })) +
        '<div class="btn alt bsb" data-bs="sell" role="button">' + (ask ? T('CONFIRMER LA VENTE') : T('VENDRE')) + ' · ' + fmtMoney(v) + '</div>'];
    }
  };

  /* l'emblème d'un motoriste : une forme et une couleur à lui, tirées de son nom ; un dessin simple qui se lit en petit */
  const EMB = ['M24 3 43 14v20L24 45 5 34V14z', 'M24 3a21 21 0 1 0 0 42 21 21 0 0 0 0-42z', 'M6 6h36v22c0 9-9 14-18 17C15 42 6 37 6 28z', 'M24 2 46 24 24 46 2 24z'], ECOL = ['#e4572e', '#4d7ea8', '#2a9d5c', '#c99a2e', '#8b5fbf', '#d1495b', '#1f9e9e'];
  const hashS = (s) => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h >>> 0; };

  Object.assign(G, {
    engBadge(x, n) { const h = hashS(x.id), L = T(x.n).replace(/^(L'|Les |La |Le |Atelier du |Atelier |Moteurs |Maison |Garage |Moteur |Bloc |Coupé |Berline |Berlinette )/, '').charAt(0).toUpperCase(); return '<svg class="engb" viewBox="0 0 48 48" width="' + n + '" height="' + n + '" aria-hidden="true"><path d="' + EMB[h % 4] + '" fill="' + ECOL[h % 7] + '"/><path d="' + EMB[h % 4] + '" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><text x="24" y="33" text-anchor="middle" font-size="26" font-weight="900" font-style="italic" fill="#fff" font-family="sans-serif">' + escH(L) + '</text></svg>'; },
    /* les cartes d'un choix (moteur ou châssis) : emblème, phrase, jauges, prix. o : { act : nom de l'action, cr : carrière (prix réels), nc : dans « Nouvelle carrière » } */
    engList(cat, slot, cur, o) {
      const L = Motoriste.setOf(cat)[slot].L, dId = CAT[cat].disc, G4 = [['v', 'Vitesse'], ['tr', 'Reprise'], ['sol', 'Solidité']], at = o.nc ? 'data-nc' : 'data-bs';
      return '<div class="englist">' + L.map((x) => {
        const no = x.fan && (!o.cr || o.cr.boss.fan < x.fan), q = Motoriste.gauges(x), k = o.cr ? Patron.W(o.cr) : 0;
        const price = slot === 'a' ? (k ? fmtMoney(Math.round(k * 2 * PATRON_K.parts * MOTEUR_K.part * x.p / 10) * 10) + ' ' + T('par course') : '') : x.p === 1 ? '' : T(x.p < 1 ? 'moins cher' : 'plus cher');
        return '<div class="engc' + (x.id === cur ? ' on' : '') + (no ? ' off' : '') + '" ' + (no ? 'aria-disabled="true"' : at + '="' + o.act + ':' + x.id + '" role="button" tabindex="0"') + '>' + (slot === 'a' ? this.engBadge(x, 40) : '') + '<div class="engt"><b>' + escH(T(x.n)) + '</b>' + (price ? '<em>' + price + '</em>' : '') + '<p>' + escH(T(x.d)) + '</p>' +
          (slot === 'a' ? '<div class="engg">' + G4.map(([g, t]) => '<span>' + T(t) + '<i><u style="width:' + Math.round(q[g] * 100) + '%"></u></i></span>').join('') + '</div>' : Motoriste.chipsOf(x.s, dId)) + (no ? '<small>' + T('Cote auprès des fans demandée : {n}', { n: x.fan }) + '</small>' : '') + '</div></div>';
      }).join('') + '</div>';
    },
    bossEd: false, bossAsk: false, teSel: 0, teCode: '',
    bossCards(cr, list, cls) { return list.map((k) => { const x = CARDS[k].call(this, cr); return x ? '<div class="' + (cls || 'hcard') + ' bscard"><h3>' + x[0] + '</h3>' + x[1] + '</div>' : ''; }).join(''); },
    /* numéro peint sur la voiture k (0 : n° 1, 1 : n° 2) */
    bossNum(cr, k) { const c = this.cars[Patron.seatOf(cr, k) ? Patron.mid(cr) : 0]; return c && this.career === cr ? this.carNum(c) : k + 1; },
    /* accueil de la carrière : qui tu conduis ce week-end, et le choix en un appui */
    bossDuo(cr) {
      const free = Patron.canDrive(cr);
      return '<div class="hinfo hduo"><span>' + T('Tu conduis') + '</span><div class="chips">' + [0, 1].map((k) => { const s = Patron.seatOf(cr, k); return chip('drive:' + k, '#' + this.bossNum(cr, k) + ' ' + escH(Patron.drv(cr, s).name), !s, s && !free); }).join('') + '</div></div>';
    },
    /* pages Écurie et argent, sur deux colonnes : l'écurie, puis un service par page */
    bossHub(cr, k) {
      const [a, b] = { contract: [['ident', 'sell'], ['fans', 'hist']], svt: [['autoT', 'study', 'car'], ['works']], svp: [['mate'], ['autoP', 'cands']], svc: [['autoC', 'spon', 'parts'], ['budget']] }[k];
      return '<div class="hcols"><div class="hcol">' + (k === 'contract' ? this.bossSvcs(cr) : '') + this.bossCards(cr, a) + '</div><div class="hcol">' + this.bossCards(cr, b) + '</div></div>';
    },
    /* les trois services en un coup d'œil : qui s'en occupe, ce qui attend */
    bossSvcs(cr) {
      const N = { t: 'Technique', p: 'Pilotes', c: 'Commercial' };
      return '<div class="hcard bscard"><h3>' + T('LES TROIS SERVICES') + '</h3>' + ['t', 'p', 'c'].map((k) => { const d = this.bossTodo(cr, k)[0]; return '<div class="bsc"><div><b>' + T(N[k]) + '</b><br><small>' + (d ? escH(d) : T(cr.boss.auto[k] ? 'L\'équipe s\'en occupe' : 'Rien à décider')) + '</small></div>' + chip('go:money:sv' + k, T('Ouvrir ▸'), !!d) + '</div>'; }).join('') + '</div>';
    },
    /* ce qui attend une décision du patron (ici et sous le bouton Écurie de l'écran principal) */
    bossTodo(cr, svc) {
      const b = cr.boss, todo = [], my = (k) => !b.auto[k] && (!svc || svc === k);          // un service confié à l'équipe ne demande rien
      if (my('c') && cr.sponsorOffers.length && cr.round === 0) todo.push(T('un sponsor principal à choisir'));
      if (my('c') && b.part.length < Patron.slots(cr) && Patron.partOffers(cr).length) todo.push(T('un partenaire à signer'));
      if (my('p') && Patron.canHire(cr)) todo.push(T('le recrutement est ouvert'));
      if ((!svc || svc === 't') && (Motoriste.on(cr) ? cr.boss.eng.s === cr.season && Motoriste.canA(cr) && cr.season > 1 : Motoriste.canA(cr))) todo.push(T('le moteur de la saison à choisir'));
      if (my('t') && Motoriste.due(cr)) todo.push(T('les moteurs à réviser'));
      return todo;
    },
    /* QG, prochaine course : l'essentiel, et ce qui attend une décision */
    bossNext(cr) {
      const b = cr.boss, B = Patron.budget(cr), ct = Meta.teamStandings(cr).findIndex((r) => r.t === b.t) + 1, todo = this.bossTodo(cr);
      return '<div class="hcard bscard"><h3>' + T('TON ÉCURIE') + '</h3><div class="bsid">' + flag(b.col, b.c2) + '<div><b style="color:' + Ecuries.uiCol(b.col) + '">' + escH(b.name) + '</b><small>' + (cr.round > 0 && ct ? T(Meta.ctr(cr, '{r} chez les constructeurs'), { r: ord(ct) }) : T('Pilote-patron')) + '</small></div></div>' +
        [0, 1].map((k) => { const s = Patron.seatOf(cr, k), d = Patron.drv(cr, s); return row('#' + this.bossNum(cr, k) + ' ' + escH(d.name) + (s ? '' : ' · ' + T('tu le conduis')), stars(d.skill)); }).join('') + row(T('Avant les primes de course'), signed(B.fixed - B.spend), B.fixed >= B.spend ? 'ok' : 'no') +
        (todo.length ? note('<b>' + T('À décider :') + '</b> ' + todo.join(' · ')) : '') + chips([chip('tab', T('Diriger l\'écurie ▸'), true)]) + '</div>';
    },
    /* racheter une écurie : pour un pilote sous contrat, entre deux saisons */
    bossMarket(cr, cls) {
      const L = Patron.market(cr); if (!L.length) return '';
      const best = Math.min(...L.map((o) => o.price)), can = L.some((o) => o.ok), op = this.bossMk;
      return '<div class="' + (cls || 'hcard') + ' bscard"><h3>' + T('DEVENIR PATRON') + '</h3>' + note(T('Rachète une petite écurie : tu engages deux pilotes, tu choisis lequel tu conduis, et tu décides du budget et du développement.')) +
        (op ? L.map((o) => { const t = TEAMS[o.t]; return '<div class="bsc' + (o.ok ? '' : ' no') + '"><div><b style="color:' + t.col + '">' + escH(T(t.name)) + '</b><br>' + stars(o.tr) + ' <small>' + T('usine niveau {n}', { n: o.fac }) + '</small></div><div class="bsr"><small>' + fmtMoney(o.price) + (o.ok ? '' : '<br>' + T('il manque {m}', { m: fmtMoney(o.price - cr.money) })) + '</small>' + (o.ok ? chip('buy:' + o.t, T('Racheter')) : '') + '</div></div>'; }).join('')
          : row(T('À partir de'), fmtMoney(best), can ? 'ok' : 'no') + note(T('dont {m} de caisse pour démarrer', { m: fmtMoney(Argent.round(Patron.W(cr) * PATRON_K.cash)) })) + chips([chip('market', T('Voir les écuries à vendre ▸'))])) + '</div>';
    },
    /* ---------- nouvelle carrière : pilote sous contrat ou pilote-patron ---------- */
    bossForm(n) {
      const seg = (v, t) => '<div class="chip' + ((n.role === 'boss' ? 'boss' : 'drv') === v ? ' on' : '') + '" data-nc="role:' + v + '" role="button">' + t + '</div>';
      let h = '<div class="qsec"><div class="qh">' + T('Ton rôle') + '</div><div class="qchips">' + seg('drv', T('Pilote sous contrat')) + seg('boss', T('Pilote-patron')) + '</div><div class="qnote">' + T(n.role === 'boss' ? 'Tu fondes ton écurie : tu engages deux pilotes et tu choisis à chaque course lequel tu conduis. Tu gardes tout l\'argent, et tu paies tout.' : 'Une écurie t\'engage et paie tout ; tu touches un salaire. Tu pourras racheter une écurie plus tard.') + '</div>';
      if (n.role === 'boss') {
        const b = this.bossNc(n); if (!Motoriste.find(n.cat, 'a', b.eng.id)) b.eng.id = Motoriste.DEF(n.cat).id; if (!Motoriste.find(n.cat, 'b', b.eng.ch)) b.eng.ch = Motoriste.DEF(n.cat).ch;
        h += '<div class="bsed">' + flag(b.col, b.c2, 'ncFlag') + text('nc.name', b.name, T('Nom de l\'écurie'), Ecuries.NAME) + chips([color('nc.col', b.col, T('Carrosserie')), color('nc.c2', b.c2, T('Accent'))]) + '</div>';
for (const q of ['a', 'b']) h += '<div class="qh" style="margin-top:10px">' + T(Motoriste.setOf(n.cat)[q].t) + '</div>' + this.engList(n.cat, q, q === 'a' ? b.eng.id : b.eng.ch, { act: q === 'a' ? 'beng' : 'bcha', nc: true });
      }
      return h + '</div>';
    },
    bossNc(n) { if (!n.boss) { const P = this.root.meta.paint; n.boss = { name: '', col: P.bc >= 0 ? P.bc : PAINTS[P.c].c, c2: P.ac >= 0 ? P.ac : ACCENTS[P.a], cpt: -1, eng: { id: '', ch: '' } }; } return n.boss; },
    /* ---------- éditeur d'écuries (panneau) ---------- */
    teamEdPanel(L, R) {
      const N = Ecuries.count(this.root), i = clamp(this.teSel | 0, 0, Ecuries.NT - 1), v = Ecuries.view(this.root, i), cr = this.root.career, mine = cr && cr.started && Patron.on(cr) && cr.boss.t === i ? cr.boss : null, dId = (CAT[quickCfg().cat] || CAT.stock).disc;
      $('pnTitle').textContent = T('ÉDITEUR D\'ÉCURIES'); $('pnSub').textContent = T('Renomme les écuries et leurs pilotes, repeins leurs voitures. Ces réglages restent sur ton appareil ; un code permet de les partager.');
      const it = (k) => { const q = Ecuries.view(this.root, k); return '<div class="tei' + (k === i ? ' on' : '') + '" data-bs="tesel:' + k + '" role="button"><i class="tsw" style="background:' + hex6(q.body) + ';border-color:' + hex6(q.acc) + '"></i><span>' + escH(T(q.name)) + '</span>' + (q.mod ? '<small>' + T('modifiée') + '</small>' : '') + '</div>'; };
      let a = '', b = ''; for (let k = 0; k < Ecuries.NT; k++) if (k < Ecuries.N0) a += it(k); else b += it(k);
      L.innerHTML = '<div class="pcard"><h3>' + T('LES ÉCURIES') + '</h3><div class="tel">' + a + '</div><h3 style="margin-top:10px">' + T('INVITÉES (GRANDS PLATEAUX)') + '</h3><div class="tel">' + b + '</div></div>' +
        '<div class="pcard"><h3>' + T('CODE DE PARTAGE') + '</h3>' + chips([chip('tecode', T('Afficher et copier mon code'))]) + (this.teCode ? '<input class="lvcode" readonly value="' + escH(this.teCode) + '" aria-label="' + escH(T('Mon code')) + '">' : '') +
        '<textarea class="lvcode" id="teImp" rows="2" placeholder="' + escH(T('Colle un code OVE1:… ici')) + '" aria-label="' + escH(T('Code à importer')) + '"></textarea>' + chips([chip('teload', T('Importer les écuries'))]) + note(T('Importer remplace tous tes réglages d\'écuries.')) + '</div>' +
        (N ? '<div class="pcard">' + row(T('Écuries modifiées'), String(N)) + chips([chip('teall', T(this.teAsk ? 'Confirmer : tout remettre d\'origine' : 'Tout remettre d\'origine'))]) + '</div>' : '');
      let h = '<div class="pcard"><h3>' + T('IDENTITÉ') + '</h3><div class="bsed">' + flag(v.body, v.acc, 'teFlag') + text('t.n', v.name === v.def ? T(v.def) : v.name, T('Nom de l\'écurie'), Ecuries.NAME) + chips([color('t.c', v.body, T('Carrosserie')), color('t.a', v.acc, T('Accent'))]) + '</div>' +
        (mine ? note(T('Dans ta carrière, cette place est celle de {n} : son nom et ses couleurs se règlent au QG.', { n: '<b>' + escH(mine.name) + '</b>' })) : '') + (v.mod ? chips([chip('tereset', T('Remettre {n} d\'origine', { n: escH(T(v.def)) }))]) : '') + '</div>';
      if (v.drv[0]) h += '<div class="pcard"><h3>' + T('PILOTES') + '</h3><div class="bsed">' + text('t.d0', v.drv[0], T('Pilote n° 1'), 20) + (v.drv[1] ? text('t.d1', v.drv[1], T('Pilote n° 2'), 20) : '') + '</div>' + note(T('Ces noms servent en course rapide et dans tes prochaines carrières ; une carrière commencée garde ses pilotes.')) + '</div>';
      h += '<div class="pcard"><h3>' + T('SON HISTOIRE') + '</h3>' + row(T('Fondée en'), String(v.bio.y)) + note(escH(T(v.bio.t))) + (Concept.on(dId) && !v.guest ? '<div class="cptl"><span>' + T('Voiture') + '</span>' + Concept.chips(Concept.forTeam(i, 0), dId) + '</div>' : '') + '</div>';
      R.innerHTML = h;
    },
    /* ---------- actions ---------- */
    bossRefresh() { if (this.panelOpen) this.renderPanel(); else if (this.seasonOpen) this.renderSeason(); else if (this.hubOpen) this.renderHub(); },
    bossAct(a) {
      const cr = this.career, i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), v = i < 0 ? '' : a.slice(i + 1), on = Patron.on(cr); let regrid = false;
      const poor = (p) => this.toast(T('Pas assez d\'argent : il manque {m}', { m: fmtMoney(Math.max(0, p - cr.money)) }), 1800);
      if (k !== 'sell') this.bossAsk = false; if (k !== 'teall') this.teAsk = false;
      if (k === 'teamed') { this.openTeamEd(on && this.hubOpen ? null : undefined); return; }
      if (k === 'tesel') this.teSel = +v;
      else if (k === 'tereset') { Ecuries.reset(this.root, this.teSel); this.toast(T('Écurie remise d\'origine'), 1200); }
      else if (k === 'teall') { if (!this.teAsk) this.teAsk = true; else { this.teAsk = false; this.teCode = ''; Ecuries.reset(this.root); this.toast(T('Toutes les écuries sont d\'origine'), 1500); } }
      else if (k === 'tecode') { this.teCode = Ecuries.code(this.root); try { if (navigator.clipboard) navigator.clipboard.writeText(this.teCode).then(() => this.toast(T('Code copié'), 1200), () => {}); } catch (e) { /* presse-papiers indisponible : le code reste affiché */ } }
      else if (k === 'teload') { const t = $('teImp'), n = Ecuries.load(this.root, t && t.value); if (n < 0) { this.toast(T('Code d\'écuries invalide'), 1600); return; } this.teCode = ''; this.toast(T('Écuries importées : {n} modifiée(s)', { n }), 1800); }
      else if (k === 'market') this.bossMk = true;
      else if (k === 'buy') {
        if (!Patron.buy(cr, +v)) { this.toast(T('Pas assez d\'argent'), 1600); return; }
        this.bossMk = false; this.bossEd = true; this.root.meta.ach.team_change = 1; if (cr.summary && cr.summary.ui) cr.summary.ui.sg = T('{t} est à toi', { t: cr.boss.name }); this.toast(T('{t} est à toi', { t: cr.boss.name }), 2600); this.applyUpgrades(this.player);
      } else if (!on) return;
      else if (k === 'tab') { this.hubTab = 'money'; this.hubSubTab.money = 'contract'; }
      else if (k === 'go') { const [t, s] = v.split(':'); this.hubGo(t, s); return; }
      else if (k === 'auto') { const [s, o] = v.split(':'); if (!Patron.setAuto(cr, s, +o)) return; this.applyUpgrades(this.player); regrid = s === 'p' && !!+o; }
      else if (k === 'edit') this.bossEd = !this.bossEd;
      else if (k === 'ord') cr.boss.ord = clamp(+v | 0, 0, PATRON_ORD.length - 1);
      else if (k === 'hire') { const d = Patron.hire(cr, parseInt(v, 10), v.endsWith(':0') ? 0 : 1); if (!d) return; regrid = true; this.toast(T('{m} rejoint ton écurie', { m: d.name }), 2000); }
      else if (k === 'back') { if (!Patron.comeback(cr, +v)) return; regrid = true; }
      else if (k === 'drive') { if (cr.boss.car === +v) return; if (!Patron.drive(cr, +v)) { this.toast(T('Le week-end a commencé : tu changeras de voiture à la prochaine épreuve.'), 2200); return; } regrid = true; this.toast(T('Tu conduis {m} · voiture n° {n}', { m: Patron.drv(cr, 0).name, n: +v + 1 }), 1800); }
      else if (k === 'part') { const o = Patron.partOffers(cr)[+v]; if (!o || !Patron.signPart(cr, o.b)) return; this.toast(T('Partenaire signé : {b}', { b: o.b }), 1600); }
      else if (k === 'fac') { const p = Patron.facPrice(cr); if (!Patron.fits(cr, p)) { this.toast(T('Plafond de dépenses atteint : il reste {m} pour cette saison', { m: fmtMoney(Patron.room(cr)) }), 2200); return; } if (!Dev.buyFac(cr)) return poor(p); this.toast(T('{lab} agrandi', { lab: T(Dev.prof(cr).lab) }), 1800); }
      else if (k === 'staff') { if (!this.bossStaff(v)) return; }
      else if (k === 'eng' || k === 'cha') { const s = k === 'eng' ? 'a' : 'b'; if (!Motoriste.pick(cr, s, v)) return; Ecuries.sync(this.root); this.applyUpgrades(this.player); this.toast(T('Signé : {b}', { b: T(Motoriste.find(cr.cat, s, v).n) }), 1600); }
      else if (k === 'two') { if (!Motoriste.setTwo(cr, +v)) return; }
      else if (k === 'rev') { if (!Motoriste.service(cr)) return poor(Motoriste.revPrice(cr)); this.applyUpgrades(this.player); this.toast(T('Moteurs révisés : ils sont comme neufs.'), 1800); }
      else if (k === 'cpt') { if (!Patron.canCpt(cr) || !Patron.setCpt(cr, +v)) return; this.toast(T('Concept de la saison : {c}', { c: T(CONCEPTS[+v].name) }), 1800); this.applyUpgrades(this.player); }
      else if (k === 'sell') {
        if (!this.bossAsk) this.bossAsk = true;
        else { this.bossAsk = false; const n = Patron.sell(cr); if (!n) return; if (cr.summary && cr.summary.ui) cr.summary.ui.sg = T('Écurie vendue pour {m}', { m: fmtMoney(n) }); this.toast(T('Écurie vendue pour {m}', { m: fmtMoney(n) }), 2600); this.applyUpgrades(this.player); }
      }
      else return;
      this.persist(); if (regrid && this.hubOpen && !this.panelOpen) this.enterHub(); else this.bossRefresh();          // un pilote a changé : la grille du menu se refait
    },
    /* embaucher : le même prix et le même compte depuis la page Écurie et la page Voiture */
    bossStaff(p) {
      const cr = this.career, n = Patron.staffPrice(cr, p), r = Patron.staffUp(cr, p); if (r === 'max') return false;
      if (r !== 'ok') { this.toast(r === 'cap' ? T('Plafond de dépenses atteint : il reste {m} pour cette saison', { m: fmtMoney(Patron.room(cr)) }) : T('Pas assez d\'argent : il manque {m}', { m: fmtMoney(n - cr.money) }), 2000); return false; }
      this.applyUpgrades(this.player); this.toast(T('{s} : niveau {n}', { s: T(p === 'com' ? 'Responsable commercial' : STAFF[p].name), n: Patron.staffLv(cr, p) }), 1500); return true;
    },
    openTeamEd(then) {
      const cr = this.root.career; if (cr && cr.started && !Patron.on(cr) && TEAMS[cr.team] && !this.teSeen) this.teSel = cr.team; this.teSeen = true;
      if (this.quickOpen) { this.hideQuick(); this.openPanel('teamed', () => this.showQuick()); return; }
      const back = this.panelOpen ? this.panelKind : ''; if (back && back !== 'teamed') { const f = this.panelThen; this.panelThen = null; this.closePanel(); this.openPanel('teamed', () => { this.openPanel(back, f); }); return; }
      this.openPanel('teamed', then || null);
    },
    /* un champ : chaque frappe est gardée tout de suite (un bouton touché juste après ne perd rien) ; à la fin, l'écran est redessiné */
    bossInput(f, val, end) {
      const [s, k] = f.split('.'), num = parseInt(String(val).slice(1), 16) || 0, cr = this.career;
      if (s === 'nc' && this.nc) { const b = this.bossNc(this.nc); if (k === 'name') b.name = val; else b[k] = num; paintFlag('ncFlag', b.col, b.c2); return; }
      if (s === 'b' && Patron.on(cr)) { Patron.rename(cr, k === 'name' ? { name: val } : { [k]: num }); paintFlag('bsFlag', cr.boss.col, cr.boss.c2); }
      else if (s === 't') { const v = Ecuries.view(this.root, this.teSel); if (k === 'n' && val === T(v.def)) val = v.def; Ecuries.set(this.root, this.teSel, { [k]: k === 'c' || k === 'a' ? num : val }); const w = Ecuries.view(this.root, this.teSel); paintFlag('teFlag', w.body, w.acc); }
      else return;
      this.bossLive(s);
      if (end) { this.persist(); setTimeout(() => { const a = document.activeElement; if (!(a && a.dataset && a.dataset.bsi) || a.type === 'color') this.bossRefresh(); }, 0); }          // on passe d'un champ à l'autre : redessiner effacerait celui qu'on vient d'ouvrir
    },
    /* le nom et les couleurs suivent la frappe, sans redessiner l'écran */
    bossLive(s) {
      const cr = this.career;
      if (s === 'b') { for (const e of document.querySelectorAll('.bsid b')) { e.textContent = cr.boss.name; e.style.color = Ecuries.uiCol(cr.boss.col); } return; }
      const e = document.querySelector('.tei.on'), v = Ecuries.view(this.root, this.teSel); if (!e) return;
      e.querySelector('span').textContent = T(v.name); const w = e.querySelector('.tsw'); w.style.background = hex6(v.body); w.style.borderColor = hex6(v.acc);
    }
  });
  document.addEventListener('pointerdown', (e) => { const x = e.target.closest ? e.target.closest('[data-bs]') : null; if (!x || x.classList.contains('off')) return; e.preventDefault(); e.stopPropagation(); G.bossAct(x.dataset.bs); }, true);
  for (const ev of ['input', 'change']) document.addEventListener(ev, (e) => { const f = e.target && e.target.dataset ? e.target.dataset.bsi : null; if (f) G.bossInput(f, e.target.value, ev === 'change'); });
})();

/* les deux pilotes et leurs voitures (docs/CARRIERE.md, « Patron d'écurie ») */
Object.assign(I18N.en, {
  'La force suit d\'une saison à l\'autre ton usine, ton personnel, tes nouvelles pièces et tes résultats.': 'From season to season, strength follows your factory, your staff, your new parts and your results.', 'Réservé : personnel jusqu\'à la fin': 'Reserved: staff until the end',
  'Pièces, usine et personnel comptent dans le plafond. Les salaires des pilotes et les frais de course n\'y comptent pas.': 'Parts, factory and staff count towards the cap. Driver wages and race costs do not.',
  'TES DEUX PILOTES': 'YOUR TWO DRIVERS', 'voiture n° {n}': 'car {n}', 'ton pilote, sans salaire': 'your own driver, no salary', 'Je le conduis': 'Drive this one', 'Tu le conduis': 'You drive this one', 'tu le conduis': 'you drive this one', 'Tu conduis': 'You drive',
  'Pièce en avance': 'Newer parts', 'Tu choisis avant chaque week-end qui tu conduis ; l\'autre court sans toi.': 'Before each weekend you choose who you drive; the other one races without you.',
  'Le week-end a commencé : tu changeras de voiture à la prochaine épreuve.': 'The weekend has started: you can switch cars at the next event.', 'Tu conduis {m} · voiture n° {n}': 'You drive {m} · car {n}',
  'À la place de {m}': 'Instead of {m}', 'Tes deux pilotes restent si tu ne choisis personne. Un meilleur pilote rapporte des primes de course et des points chez les constructeurs.': 'Your two drivers stay if you pick nobody. A better driver earns race winnings and constructors\' points.',
  'Salaires des pilotes': 'Drivers\' salaries', 'En fin de saison, l\'écurie garde {a} de réserve et partage {p} % du reste avec l\'équipe : le moral des pilotes monte.': 'At the end of the season the team keeps {a} in reserve and shares {p}% of the rest with the crew: the drivers\' morale goes up.',
  'Rachète une petite écurie : tu engages deux pilotes, tu choisis lequel tu conduis, et tu décides du budget et du développement.': 'Buy a small team: you hire two drivers, choose which one you drive, and decide on the budget and development.',
  'Tu fondes ton écurie : tu engages deux pilotes et tu choisis à chaque course lequel tu conduis. Tu gardes tout l\'argent, et tu paies tout.': 'You found your own team: you hire two drivers and choose which one you drive at each race. You keep all the money, and you pay for everything.',
  'Époque de départ': 'Starting era', 'Le règlement change ensuite au fil des saisons.': 'The regulations then change over the seasons.', 'SERVICE TECHNIQUE': 'TECHNICAL', 'Pièces de la voiture, usine et personnel.': 'Car parts, factory and staff.', 'SERVICE PILOTES': 'DRIVERS', 'Un meilleur pilote est engagé quand le budget le permet, jamais à la place de celui que tu conduis.': 'A better driver is hired when the budget allows it, never instead of the one you drive.',
  'SERVICE COMMERCIAL': 'COMMERCIAL', 'Partenaires et sponsor principal.': 'Partners and main sponsor.', 'L\'équipe s\'en occupe': 'The team handles it', 'Je décide': 'I decide',
  'L\'équipe garde toujours de quoi courir trois courses, et te dit ce qu\'elle fait dans tes messages. Tu peux quand même agir.': 'The team always keeps enough to run three races, and tells you what it does in your messages. You can still step in.', 'Rien ne se fait sans toi.': 'Nothing happens without you.',
  'PIÈCES': 'PARTS', 'En cours': 'In progress', 'Choisir les pièces ▸': 'Choose parts ▸', 'La voiture ▸': 'The car ▸', 'COTE AUPRÈS DES FANS': 'FAN RATING', 'prochain palier : {n}': 'next level: {n}', 'tout est ouvert': 'everything unlocked', 'Distinctions de la saison': 'This season\'s accolades',
  'Les résultats des deux voitures font bouger la cote à chaque course.': 'Both cars\' results move the rating at every race.', 'SPONSOR PRINCIPAL': 'MAIN SPONSOR', '{n} offres attendent ta réponse.': '{n} offers are waiting for your answer.', 'Une offre attend ta réponse.': 'One offer is waiting for your answer.', 'Voir les offres ▸': 'See offers ▸',
  'De nouvelles offres arrivent à l\'intersaison. La cote auprès des fans en ouvre de plus grosses.': 'New offers arrive in the off-season. The fan rating unlocks bigger ones.', 'Responsable commercial': 'Commercial manager', 'Responsable commercial : niveau {n}.': 'Commercial manager: level {n}.', 'Sponsors et partenaires paient plus (+6 % par niveau), les fans viennent plus vite.': 'Sponsors and partners pay more (+6% per level), and fans come faster.', 'Améliorer': 'Upgrade',
  'Partenaires signés : {a} sur {b}. La cote auprès des fans ouvre les places suivantes.': 'Partners signed: {a} of {b}. The fan rating unlocks the next slots.', 'LES TROIS SERVICES': 'THE THREE DEPARTMENTS', 'Technique': 'Technical', 'Pilotes': 'Drivers', 'Commercial': 'Commercial', 'Rien à décider': 'Nothing to decide', 'Ouvrir ▸': 'Open ▸', 'un sponsor principal à choisir': 'a main sponsor to choose',
  'Un sponsor principal plus ambitieux': 'A more ambitious main sponsor', 'Un deuxième partenaire': 'A second partner', 'Un sponsor principal prestigieux': 'A prestigious main sponsor', 'Un troisième partenaire': 'A third partner', 'Les meilleurs pilotes acceptent plus facilement': 'Top drivers are easier to sign',
  'Gagner une course': 'Win a race', 'Trois podiums': 'Three podiums', 'Trois fois deux voitures dans les dix premiers': 'Both cars in the top ten, three times', 'Cinq courses finies avec les deux voitures': 'Five races finished with both cars', 'Deux nouvelles pièces': 'Two new parts',
  'Distinction': 'Accolade', '{d}. Les fans apprécient : la cote de l\'écurie monte.': '{d}. The fans love it: the team\'s rating goes up.', 'Ton équipe s\'en est occupée': 'Your team took care of it', 'Partenaire signé : {p}.': 'Partner signed: {p}.', 'Sponsor principal signé : {p}.': 'Main sponsor signed: {p}.', '{lab} : niveau {n}.': '{lab}: level {n}.',
  'pour {m}': 'for {m}', '{p} : montée seulement sur la voiture de {m}': '{p}: fitted only to {m}\'s car', 'La fabriquer pour {m}': 'Build it for {m}', 'Pour {m} seul': 'For {m} only', 'Pour les deux voitures': 'For both cars',
  'Pour les deux voitures : moins cher au total, mais plus long. Pour un seul pilote : prête plus tôt, et l\'autre le prend mal.': 'For both cars: cheaper overall, but slower. For one driver: ready sooner, and the other takes it badly.',
  'Pièce commandée : montée après la prochaine course': 'Part ordered: fitted after the next race', 'Montée sur la voiture de {m} et validée en piste : {dept} niveau {n}.': 'Fitted to {m}\'s car and proven on track: {dept} level {n}.',
  'Nouveau pilote': 'New driver', '{m} signe chez {t} pour {y} saisons.': '{m} signs with {t} for {y} seasons.', 'Un pilote s\'en va': 'A driver leaves', 'Un volant se libère': 'A seat opens up',
  '{o} quitte l\'écurie. {m} le remplace ; tu peux encore choisir quelqu\'un d\'autre avant la première course.': '{o} leaves the team. {m} replaces them; you can still choose someone else before the first race.',
  '{o} prend sa retraite. Tu reprends son volant ; tu peux engager quelqu\'un avant la première course.': '{o} retires. You take the seat back; you can hire someone before the first race.',
  '{o} quitte l\'écurie. Tu reprends son volant ; tu peux engager quelqu\'un avant la première course.': '{o} leaves the team. You take the seat back; you can hire someone before the first race.'
});
