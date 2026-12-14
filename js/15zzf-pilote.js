'use strict';
/* =====================================================================
   Refonte R5 · Carrière pilote : écrans (QG, offres, bilan des saisons)
   La logique est dans 13g-pilote.js (Pilote) ; ici, seulement l'affichage.
   ===================================================================== */
Object.assign(Game, {
  /* QG, prochaine course : contrat, coéquipier, filière, développement, reconnaissance */
  pilotCards() {
    const cr = this.career, d = Pilote.dcOf(cr), t = TEAMS[d.team], mid = Pilote.mateOf(cr), m = this.cars[mid], h = Pilote.h2hOf(cr), L = Pilote.ladderOf(cr.cat), tier = Pilote.tierOf(cr.cat);
    const row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';
    let h1 = '<div class="hcard"><h3>' + T('TON CONTRAT') + '</h3><div><b style="color:' + t.col + '">' + escH(T(t.name)) + '</b> · ' + T(d.status === 1 ? '1er pilote' : '2e pilote') + '</div>' +
      row(T('Durée'), d.years > 0 ? T(d.years > 1 ? '{n} saisons restantes' : '{n} saison restante', { n: d.years }) : T('à renouveler en fin de saison')) + row(T('Salaire par course'), fmtMoney(d.salary)) +
      (d.goal ? row(T('Objectif de l\'écurie'), Pilote.goalProgress(cr)) + '<div class="note">' + escH(Pilote.goalText(d.goal)) + '</div>' : '') + '</div>';
    h1 += '<div class="hcard"><h3>' + T('COÉQUIPIER') + '</h3><div><b>' + escH(m ? '#' + m.num + ' ' + m.name : '—') + '</b></div>' +
      row(T('Qualifications'), h.q[0] + ' – ' + h.q[1]) + row(T('Courses'), h.r[0] + ' – ' + h.r[1]) + row(T('Championnat'), cr.table[0].p + ' – ' + (cr.table[mid] ? cr.table[mid].p : 0) + ' ' + T('pts')) +
      '<div class="note">' + T(d.status === 1 ? 'Premier pilote : l\'écurie te donne la priorité (consignes en ta faveur).' : 'Deuxième pilote : bats ton coéquipier pour devenir premier pilote la saison prochaine.') + '</div></div>';
    const top = TEAMS.map((q, i) => ({ i, r: d.recog[i] })).filter((o) => o.i !== d.team).sort((a, b) => b.r - a.r).slice(0, 3);
    h1 += '<div class="hcard"><h3>' + T('FILIÈRE') + ' · ' + escH(T(L.name).toUpperCase()) + '</h3><div class="note">' + (L.flat ? T('Discipline à part : pas de catégorie au-dessus.') : L.cats.map((k, i) => (i === tier ? '<b>▶ ' : '') + escH(T(CAT[k].name)) + (i === tier ? '</b>' : '')).join(' → ')) + '</div>' +
      (Pilote.nextCat(cr.cat) ? '<div class="note">' + T('Une saison au sommet (top 2, ou podium en division Élite) attire les écuries de la catégorie au-dessus.') + '</div>' : '') +
      row(T('Points de développement'), d.dev.pts + ' · ' + T('dépensés : {n}', { n: d.dev.spent })) + row(T('Reconnaissance de ton écurie'), d.recog[d.team] + ' / 100') +
      top.map((o) => row(escH(T(TEAMS[o.i].name)), o.r + ' / 100' + (o.r >= 70 ? ' · ' + T('académie') : ''))).join('') + '</div>';
    return h1;
  },
  /* panneau des offres : statut, objectif, catégorie au-dessus, académie */
  offerExtra(cr, o) {
    const row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';
    return row(T('Statut'), T(o.status === 1 ? '1er pilote' : '2e pilote')) + (o.goal ? row(T('Objectif'), escH(Pilote.goalText(o.goal))) : '') +
      (o.cat && o.cat !== cr.cat && CAT[o.cat] ? row(T('Catégorie'), '<b>' + escH(T(CAT[o.cat].name)) + '</b> · ' + T(o.kind === 'alt' ? 'autre voie' : 'montée dans la filière')) : '') +
      (o.kind === 'academy' ? '<div class="note">' + T('Offre de l\'académie : l\'écurie te suit depuis longtemps.') + '</div>' : '');
  },
  /* bilan saison par saison et totaux (onglet Pilote) */
  pilotSeasonsHtml() {
    const cr = this.career, d = Pilote.dcOf(cr), t = cr.totals;
    const rows = d.seasons.slice().reverse().map((s) => '<div class="row2"><span>' + T('Saison {s}', { s: s.season }) + ' · ' + escH(T(CAT[s.cat] ? CAT[s.cat].name : s.cat)) + ' · ' + escH(T(TEAMS[s.team] ? TEAMS[s.team].name : '')) + '</span><em>' + ord(s.rank) + ' · ' + s.pts + ' ' + T('pts') + ' · ' + T('{w} V · {p} P', { w: s.wins, p: s.pods }) + '</em></div>').join('');
    return '<div class="pcard"><h3>' + T('CARRIÈRE') + '</h3><div class="row2"><span>' + T('Courses') + '</span><em>' + t.races + '</em></div><div class="row2"><span>' + T('Victoires') + '</span><em>' + t.wins + '</em></div><div class="row2"><span>' + T('Podiums') + '</span><em>' + t.podiums + '</em></div><div class="row2"><span>' + T('Titres') + '</span><em>' + t.titles + '</em></div>' +
      (rows ? '<h3 class="sech">' + T('SAISON PAR SAISON') + '</h3>' + rows : '<div class="note">' + T('Ta première saison s\'écrit maintenant.') + '</div>') + '</div>';
  }
});
