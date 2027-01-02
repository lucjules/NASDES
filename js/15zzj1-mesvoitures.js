'use strict';
/* =====================================================================
   15zzj1. MES VOITURES : tout ce que tu possèdes, au même endroit (premier onglet du garage ; docs/MENUS.md)
   - Tes voitures de carrière (une par carrière, à ses vraies couleurs), ton kart fun et sa tenue, tes livrées.
   - Les éditions : une par catégorie, gagnée avec trois victoires en course rapide dans cette catégorie, ou achetée 15 étoiles. Une édition est un habillage complet
     (couleurs, motif, jantes, casque) : elle ne va jamais plus vite. Rien d'autre n'est fermé en course rapide.
   Gagnée une fois, gagnée pour toujours : meta.kit['ed_' + catégorie].
   ===================================================================== */
const Editions = (() => {
  const WIN = 3, PRICE = 15;
  /* catégorie : nom, carrosserie, deuxième couleur, motif (libre pour tous), jantes (LIVERY.RIMS), casque */
  const L = {
    stock: ['Minuit', 0x10162b, 0xff8a1e, 'stripe', 2, 0xff8a1e], truck: ['Sable chaud', 0xc98d4e, 0x3b2314, 'half', 1, 0x3b2314], mod: ['Vieux cuivre', 0x8a3f1d, 0xf2d9a8, 'stripe', 2, 0xf2d9a8], retro: ['Crème et cerise', 0xf3e6c8, 0xa3122a, 'half', 3, 0xa3122a],
    late: ['Argile', 0xa8512a, 0xf7f1e3, 'fadeD', 3, 0xf7f1e3], sprint: ['Feu de paille', 0xffc61a, 0xc2200e, 'fadeV', 2, 0xc2200e], midget: ['Coccinelle', 0xc8131f, 0x111318, 'half', 1, 0x111318], legends: ['Années folles', 0x0f4a3c, 0xe8c670, 'stripe', 2, 0xe8c670], smod: ['Orage d\'été', 0x3c4a63, 0xffe14d, 'fadeD', 1, 0xffe14d],
    indy: ['Comète', 0x0b2a6b, 0x6fe3ff, 'fadeV', 3, 0x6fe3ff], gp: ['Nuit blanche', 0xf4f6fa, 0x0b0d14, 'stripe', 1, 0xf4f6fa], freg: ['Menthe glacée', 0x8fe3c8, 0x12333a, 'stripe', 1, 0x12333a], fesp: ['Aurore', 0xff6a5e, 0x5b2a86, 'fadeV', 3, 0x5b2a86], fe: ['Courant vert', 0x0d1b1e, 0x39ff9f, 'fadeD', 4, 0x39ff9f],
    endu: ['Vingt-cinquième heure', 0x171a22, 0xe9443c, 'fadeD', 1, 0xe9443c], hyper: ['Améthyste', 0x4a1a7a, 0xd9b3ff, 'fadeV', 2, 0xd9b3ff], gt: ['Lagon', 0x0c8fa3, 0xfff3d6, 'stripe', 3, 0xfff3d6], tour: ['Citron pressé', 0xe9ef3a, 0x23303a, 'half', 1, 0x23303a], heavy: ['Grand Nord', 0xdfe9f2, 0x1d5fa8, 'fadeV', 3, 0x1d5fa8],
    rx: ['Boue fraîche', 0x5d6b2f, 0xf08a24, 'half', 2, 0xf08a24], drift: ['Néon', 0x15121f, 0xff3fa4, 'fadeD', 4, 0xff3fa4], kart: ['Bonbon', 0xff7ab8, 0x35c9ff, 'stripe', 3, 0x35c9ff], mower: ['Gazon anglais', 0x2f7d32, 0xf7f7ef, 'stripe', 2, 0xf7f7ef], derby: ['Rouille fière', 0x7a3b1c, 0x7ecbd1, 'half', 1, 0x7ecbd1], monster: ['Dragon', 0x16803c, 0xffb31a, 'fadeV', 2, 0xffb31a]
  };
  const has = (cat) => !!(Game.root.meta.kit && Game.root.meta.kit['ed_' + cat]), name = (cat) => T('Édition {n}', { n: T((L[cat] || ['Spéciale'])[0]) }), wins = (cat) => Math.min(WIN, QMem.total(cat).w);
  /* après une victoire (Game.settleQuick) : rend la catégorie dont l'édition vient d'être gagnée, ou '' */
  function check(G, cat) { if (!L[cat] || has(cat) || QMem.total(cat).w < WIN) return ''; const m = G.root.meta; (m.kit || (m.kit = {}))['ed_' + cat] = 1; G.persist(); return cat; }
  function buy(G, cat) { const m = G.root.meta; if (!L[cat] || has(cat) || !Progres.pay(m, PRICE)) return false; (m.kit || (m.kit = {}))['ed_' + cat] = 1; return true; }
  function wear(G, cat) {
    const e = L[cat], P = G.root.meta.paint; if (!e || !has(cat)) return false; Object.assign(P, { bc: e[1], ac: e[2], pat: LIVERY.PATTERNS.findIndex((p) => p.id === e[3]), rim: e[4], rimSt: 0, hc1: e[5], hc2: e[1], wing: 0, z3: -1 }); return true;
  }
  return { WIN, PRICE, L, has, name, wins, check, buy, wear, get n() { return CATEGORIES.filter((k) => has(k.id)).length; } };
})();

const MesVoitures = (() => {
  const chip = (a, t, on, cls) => '<div class="chip' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-pn="g3.' + a + '" role="button">' + t + '</div>', two = (a, b) => '<i class="tsw" style="background:linear-gradient(135deg,' + hex6(a) + ' 55%,' + hex6(b) + ' 55%)"></i>';
  /* les cartes de l'onglet ; V.show dit ce que la 3D montre : 'c:<carrière>', 'fun', ou rien (ta livrée) */
  function html(G) {
    const V = Garage.V, C = Save.careers(), P = G.root.meta.paint, body = P.bc >= 0 ? P.bc : PAINTS[P.c].c, acc = P.ac >= 0 ? P.ac : ACCENTS[P.a];
    const line = (sw, b, s, btn, on) => '<div class="mvl' + (on ? ' on' : '') + '">' + sw + '<span><b>' + b + '</b><small>' + s + '</small></span><span class="chips">' + btn + '</span></div>';
    let h = '<div class="pcard" data-gs="mine"><h3>' + T('COURSE RAPIDE') + '</h3>' + line(two(body, acc), '#' + P.num + ' · ' + T('Ta livrée'), escH(T((CAT[G.custCat()] || CAT.stock).name)), chip('see:', T('Voir'), !V.show) + chip('tab:color', T('Peindre')), !V.show) +
      '<div class="note">' + T('Toutes les catégories sont ouvertes. Le modèle de chaque catégorie se choisit dans l\'onglet Modèles.') + '</div></div>';
    h += '<div class="pcard" data-gs="mine"><h3>' + T('CARRIÈRE') + '</h3>' + (C.length ? C.map((c) => { const t = Showroom.teamOf(G, c), k = CAT[c.cat] || CAT.stock, id = 'c:' + c.id; return line(two(t.body, t.acc), '#' + (c.driver && c.driver.num != null ? c.driver.num : 24) + ' · ' + escH(t.name), escH(T(k.name) + ' · ' + T('Saison {s}', { s: c.season })), chip('see:' + id, T('Voir'), V.show === id) + (G.hubOpen || NetRoom.on ? '' : chip('drive:' + c.id, T('Y aller'))), V.show === id); }).join('') : '<div class="note">' + T('Pas encore de carrière : elle commence en kart, avec ta propre écurie.') + '</div>') + '</div>';
    const v = (G.funSee || KartFun.own()).split(',').map(Number), purse = Progres.stars(G.root.meta), [vk, vs] = v, lock = !KartFun.has('karts', vk) ? ['karts', vk] : !KartFun.has('suits', vs) ? ['suits', vs] : null, set = (g, j) => '<div class="chips">' + FUN[g].map((x, i) => { const ok = KartFun.has(g, i); return chip('fun:' + g + '=' + i, escH(T(x[0])) + (ok ? '' : ' <small>★ ' + x[1] + '</small>'), v[j] === i, ok ? '' : 'lock'); }).join('') + '</div>';
    h += '<div class="pcard" data-gs="mine"><h3>' + T('KART FUN') + ' · ★ ' + purse + '</h3><div class="mvs">' + T('Kart') + '</div>' + set('karts', 0) + '<div class="mvs">' + T('Tenue') + '</div>' + set('suits', 1) + G.funParts((g, j, n) => '<div class="mvs">' + n + '</div>' + '<div class="chips">' + FUN[g].map((x, i) => chip('fun:' + g + '=' + i, escH(T(x.n)), v[j + 2] === i)).join('') + '</div>') + (lock && V.show === 'fun' ? '<div class="chips">' + chip('buy:' + lock.join('='), T('Acheter') + ' ' + escH(KartFun.label(lock[0], lock[1])) + ' ★ ' + FUN[lock[0]][lock[1]][1], purse >= FUN[lock[0]][lock[1]][1]) + '</div>' : '<div class="note">' + KartFun.nextText() + '</div>') + '</div>';
    const K = CATEGORIES.filter((k) => Editions.L[k.id]).sort((a, b) => Editions.has(b.id) - Editions.has(a.id) || Editions.wins(b.id) - Editions.wins(a.id));
    h += '<div class="pcard" data-gs="mine"><h3>' + T('ÉDITIONS À GAGNER') + ' · ' + Editions.n + '/' + K.length + '</h3><div class="note">' + T('Trois victoires en course rapide avec une catégorie, et son édition est à toi ; ou achète-la {n} étoiles. Elle se porte sur toutes tes voitures et ne va pas plus vite.', { n: Editions.PRICE }) + '</div>' +
      K.map((k) => { const e = Editions.L[k.id], ok = Editions.has(k.id); return line(two(e[1], e[2]), escH(Editions.name(k.id)), escH(T(k.name)), ok ? chip('wear:' + k.id, T('Porter')) : '<em>' + Editions.wins(k.id) + '/' + Editions.WIN + '</em>' + chip('edbuy:' + k.id, '★ ' + Editions.PRICE, false, purse < Editions.PRICE ? 'lock' : '')); }).join('') + '</div>';
    return h;
  }
  function act(G, op, v) {
    const V = Garage.V;
    if (op === 'see') { V.show = v; V.kind = null; G.funSee = ''; } else if (op === 'drive') { G.closePanel(); G.openCareerId(v); return; }
    else if (op === 'fun') { const [g, i] = v.split('='), m = KartFun.meta(), s = (G.funSee || KartFun.own()).split(',').map(Number), pj = KartFun.PARTS.indexOf(g), j = pj >= 0 ? pj + 2 : g === 'karts' ? 0 : 1; if (!FUN[g] || !FUN[g][+i]) return; s[j] = +i; if (pj >= 0) { m.p[pj] = +i; G.persist(); } G.funSee = s.join(','); if (pj < 0 && KartFun.has(g, +i)) { m[j ? 's' : 'k'] = +i; G.persist(); } V.show = 'fun'; }
    else if (op === 'buy') { const [g, i] = v.split('='); G.funBuy(g, +i); }
    else if (op === 'edbuy') { const ok = Editions.buy(G, v); if (ok) { Sound.chime(); G.persist(); } G.toast(ok ? T('{n} : c\'est à toi !', { n: Editions.name(v) }) : T('Il te manque {n} étoiles. Elles se gagnent dans toutes les courses, sauf en carrière.', { n: Editions.PRICE - Progres.stars(G.root.meta) }), 2600); }
    else if (op === 'wear') { if (!Editions.wear(G, v)) return; V.show = ''; G.applyPaint(); G.persist(); G.toast(T('{n} : c\'est mis !', { n: Editions.name(v) }), 1600); }
    G.renderPanel();
  }
  return { html, act };
})();
Object.assign(I18N.en, {
  'Mes voitures': 'My cars', 'Modèles': 'Models', 'Ta livrée': 'Your livery', 'Voir': 'View', 'Peindre': 'Paint', 'Y aller': 'Go there', 'Porter': 'Wear', 'ÉDITIONS À GAGNER': 'EDITIONS TO WIN', 'Édition {n}': '{n} Edition', 'Spéciale': 'Special',
  'Toutes les catégories sont ouvertes. Le modèle de chaque catégorie se choisit dans l\'onglet Modèles.': 'Every category is open. Pick each category\'s model in the Models tab.', 'Pas encore de carrière : elle commence en kart, avec ta propre écurie.': 'No career yet: it starts in karts, with your own team.',
  'Trois victoires en course rapide avec une catégorie, et son édition est à toi ; ou achète-la {n} étoiles. Elle se porte sur toutes tes voitures et ne va pas plus vite.': 'Win three quick races in a category and its edition is yours, or buy it for {n} stars. Wear it on any of your cars; it is never faster.', '{n} : c\'est mis !': '{n}: you\'re wearing it!', 'Livrée gagnée : {n}. Elle t\'attend au garage.': 'Livery won: {n}. It is waiting in the garage.',
  'Crée ton pilote et ton écurie, puis fais quelques tours en kart pour apprendre à conduire. Tu peux aussi passer : tout est déjà ouvert en course rapide.': 'Create your driver and your team, then take a few kart laps to learn to drive. You can also skip: everything is already open in quick race.', 'CRÉER MON PILOTE': 'CREATE MY DRIVER', 'JUSTE APPRENDRE': 'JUST TEACH ME', 'PASSER': 'SKIP',
  'Maintenant, un tour complet. Freine en ligne droite, tourne, puis accélère à la sortie.': 'Now a full lap. Brake in a straight line, turn, then accelerate out.',
  'Copie hors ligne, crédits, remise à zéro': 'Offline copy, credits, reset', 'Voix, mises à jour, journal technique, tout effacer': 'Voices, updates, technical log, erase everything', 'Aides une par une': 'Assists one by one', 'Freinage, ABS, antipatinage, stabilité, gaz automatique': 'Braking, ABS, traction control, stability, auto throttle', 'Départ et qualifications': 'Start and qualifying', 'Procédure de départ, essais, relais': 'Start procedure, practice, driver change',
  'À gagner ici': 'To win here', 'Encore {n} victoire(s) en course rapide : un habillage complet, jamais plus rapide.': '{n} more quick race win(s): a full livery, never faster.', 'Elle est à toi : tu la portes depuis le garage.': 'It\'s yours: wear it from the garage.',
  'Minuit': 'Midnight', 'Sable chaud': 'Warm Sand', 'Vieux cuivre': 'Old Copper', 'Crème et cerise': 'Cream and Cherry', 'Argile': 'Clay', 'Feu de paille': 'Straw Fire', 'Coccinelle': 'Ladybird', 'Années folles': 'Roaring Twenties', 'Orage d\'été': 'Summer Storm', 'Comète': 'Comet', 'Nuit blanche': 'White Night', 'Menthe glacée': 'Iced Mint', 'Aurore': 'Dawn', 'Courant vert': 'Green Current',
  'Vingt-cinquième heure': 'Twenty-Fifth Hour', 'Améthyste': 'Amethyst', 'Lagon': 'Lagoon', 'Citron pressé': 'Lemonade', 'Grand Nord': 'Far North', 'Boue fraîche': 'Fresh Mud', 'Néon': 'Neon', 'Bonbon': 'Candy', 'Gazon anglais': 'English Lawn', 'Rouille fière': 'Proud Rust', 'Dragon': 'Dragon'
});
