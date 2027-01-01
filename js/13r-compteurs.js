'use strict';
/* =====================================================================
   13r. LES COMPTEURS DE LA CARRIÈRE (refonte F1 25, lot 7 ; docs/POINTS.md)
   Un seul nom et un seul symbole par chose, partout dans le jeu :
     points  « Points »                 championnat, gagnés à l'arrivée ;
     pieces  « Pièces à dépenser »      elles paient les améliorations de la voiture (dc.dev.pts) ; seulement sous contrat ;
     conf    « Confiance de l'écurie »  0 à 100, l'avis de l'écurie sur son pilote (dc.recog[équipe]) ; seulement sous contrat ;
     fans    « Cote auprès des fans »   0 à 100, dérivée du compteur unique c.fans (100·√(fans/plafond)) : le même public juge le pilote et son écurie ;
     argent  « Ton argent »             la caisse (career.money).
   Un patron n'a ni pièces ni confiance : son argent paie la voiture, ses fans ouvrent les sponsors.
   ===================================================================== */
const Compteurs = (() => {
  const IC = {
    points: '<path d="M4 3h12v2h3v3a4 4 0 0 1-4 4h-.6A5 5 0 0 1 11 14.500V17h3v3H6v-3h3v-2.500A5 5 0 0 1 5.600 12H5a4 4 0 0 1-4-4V5h3zM4 7H3v1a2 2 0 0 0 1.300 1.900A7 7 0 0 1 4 8zm12 0v1c0 .700-.100 1.300-.300 1.900A2 2 0 0 0 17 8V7z"/>',
    pieces: '<path fill-rule="evenodd" d="M10 1l8 4.600v8.800L10 19l-8-4.600V5.600zM10 6.300A3.700 3.700 0 1 0 10 13.700 3.700 3.700 0 1 0 10 6.300z"/>',
    conf: '<path d="M10 1l7.500 2.600v6c0 4.500-3 7.800-7.500 9.700C5.500 17.400 2.500 14.100 2.500 9.600v-6zm-1.200 12.200 5.400-5.600-1.500-1.500-3.900 4.100-1.700-1.700-1.500 1.500z"/>',
    fans: '<path d="M10 18S2 13 2 7.300A4.300 4.300 0 0 1 10 5a4.300 4.300 0 0 1 8 2.300C18 13 10 18 10 18z"/>',
    argent: '<path fill-rule="evenodd" d="M10 1a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.400 5.500-1.200 1.200A3 3 0 0 0 10.300 7c-1 0-1.700.500-2.100 1.300H11v1.200H7.800v1H11v1.200H8.200c.400.800 1.100 1.300 2.100 1.300.700 0 1.400-.300 1.900-.700l1.200 1.200a4.700 4.700 0 0 1-3.100 1.200c-2 0-3.500-1.200-4-3H5v-1.200h1.100v-1H5V8.300h1.300c.500-1.800 2-3 4-3 1.200 0 2.300.500 3.100 1.200z"/>'
  };
  const N = { points: 'Points', pieces: 'Pièces à dépenser', conf: 'Confiance de l\'écurie', fans: 'Cote auprès des fans', argent: 'Ton argent' };
  /* à quoi ça sert, en une phrase */
  const D = {
    points: 'Ils décident du titre.', pieces: 'Elles paient les améliorations de la voiture.', conf: 'Ton contrat en dépend. À 60, la catégorie au-dessus peut t\'ouvrir sa porte.',
    fans: 'Elle attire de plus gros sponsors et de meilleurs pilotes.', argent: 'Il est à toi : agent, essais, installations, puis ta propre écurie.', argentB: 'Il paie tout : améliorations, moteur, salaires, usine.'
  };
  const ic = (k, n) => '<svg class="cic c-' + k + '" viewBox="0 0 20 20" width="' + (n || 16) + '" height="' + (n || 16) + '" aria-hidden="true">' + IC[k] + '</svg>';
  const nPieces = (n) => T(Math.abs(n) > 1 ? '{n} pièces' : '{n} pièce', { n: fmtInt(n) });
  const why = (c, k) => T(D[k === 'argent' && Patron.on(c) ? 'argentB' : k]);
  /* ---------- la confiance : une seule note, celle de l'écurie pour son pilote, ou celle des fans pour un patron ---------- */
  const trustKey = (c) => (Patron.on(c) ? 'fans' : Pilote.on(c) ? 'conf' : '');
  const trust = (c) => { const k = trustKey(c), d = k === 'conf' ? Pilote.dcOf(c) : null; return k === 'fans' ? Career2.fanRating(c) : d ? d.recog[d.team] : c.sat; };
  function trustAdd(c, n) {
    if (!n) return; const k = trustKey(c);
    if (k === 'fans') Patron.fans(c, n); else if (k === 'conf') { const d = Pilote.dcOf(c); d.recog[d.team] = clamp(Math.round(d.recog[d.team] + n), 0, 100); } else c.sat = clamp(c.sat + n, 0, 100);
  }
  /* photo des compteurs, avant une course ; ce qui a changé se lit en comparant (Game.settle, écran d'après-course) */
  const snap = (c) => ({ pieces: Pilote.on(c) && !Patron.on(c) ? Pilote.dcOf(c).dev.pts : null, trust: trustKey(c) ? trust(c) : null, money: c.money });
  /* le bandeau du QG : ce qu'on a, avec son symbole ; un appui mène à la page où ça se dépense */
  function strip(c) {
    const k = trustKey(c), box = (id, v, go) => '<span class="cmpt" data-hx="go:' + go + '" role="button" title="' + escH(T(N[id]) + '. ' + why(c, id)) + '" aria-label="' + escH(T(N[id]) + ' : ' + v) + '"><b>' + ic(id, 18) + v + '</b><small>' + T(N[id]) + '</small></span>';
    return (k ? box(k, Math.round(trust(c)) + '<i>/100</i>', k === 'fans' ? 'money:svc' : 'money:contract') : '') + (k === 'conf' ? box('pieces', fmtInt(Pilote.dcOf(c).dev.pts), 'car:car') : '') + box('argent', fmtMoney(c.money), 'money:purse');
  }
  return { N, D, ic, why, nPieces, trustKey, trust, trustAdd, snap, strip };
})();
Object.assign(I18N.en, {
  'Points': 'Points', 'Pièces à dépenser': 'Tokens to spend', 'Confiance de l\'écurie': 'Team trust', 'Cote auprès des fans': 'Fan rating', '{n} pièce': '{n} token', '{n} pièces': '{n} tokens',
  'Ils décident du titre.': 'They decide the title.', 'Elles paient les améliorations de la voiture.': 'They pay for the car\'s upgrades.', 'Ton contrat en dépend. À 60, la catégorie au-dessus peut t\'ouvrir sa porte.': 'Your contract depends on it. At 60, the category above may open its door.',
  'Elle attire de plus gros sponsors et de meilleurs pilotes.': 'It attracts bigger sponsors and better drivers.', 'Il est à toi : agent, essais, installations, puis ta propre écurie.': 'It is yours: agent, testing, facilities, then your own team.', 'Il paie tout : améliorations, moteur, salaires, usine.': 'It pays for everything: upgrades, engine, wages, factory.'
});
