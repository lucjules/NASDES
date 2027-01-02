'use strict';
/* =====================================================================
   Refonte F1 25, lot 6 · CRÉER SON ÉCURIE (écran NOUVELLE CARRIÈRE ; docs/CARRIERE.md, « Créer son écurie »)
   Toute carrière commence en karting, dans la camionnette de l'écurie qu'on vient de créer. Huit étapes, l'atelier et le kart en vrai derrière :
   toi, ton passé, ton écurie, tes couleurs, ton moteur, ton châssis (à essayer sur la piste), ton premier partenaire, la présentation.
   L'état de l'écran est Game.nc ; la carrière n'est créée qu'à la fin (Game.startNewCareer). Une carrière d'essai, tirée de la même graine, sert à
   montrer les vraies offres et les vrais prix. Blason : le même dessin dans les menus (SVG) et dans l'atelier (toile).
   ===================================================================== */
const Blason = (() => {
  /* formes et symboles, dans un carré de 48 : le même tracé pour le SVG et pour Path2D */
  const SHAPES = [
    ['Écu', 'M5 5h38v19c0 11-8 17-19 21C13 41 5 35 5 24z'], ['Rond', 'M24 3a21 21 0 1 1 0 42a21 21 0 1 1 0-42z'], ['Losange', 'M24 2 46 24 24 46 2 24z'],
    ['Plaque', 'M10 6h28l6 6v24l-6 6H10l-6-6V12z'], ['Pointe', 'M4 6h40l-5 24-15 15L9 30z'], ['Engrenage', 'M20 3h8l1.5 5 4.4 1.8 4.6-2.5 5.6 5.6-2.5 4.6L43.4 22l4.6 1.5v8L43 33l-1.8 4.4 2.5 4.6-5.6 4.6-4.6-1.5L29 47h-9l-1.5-3-4.4-1.8-4.6 2.5-5.6-5.6 2.5-4.6L4.600 30 0 28.500v-8L5 19l1.800-4.400L4.300 10l5.600-5.600 4.600 2.500L19 5z']
  ];
  const MARKS = [
    ['Éclair', 'M27 8 14 27h8l-3 14 15-20h-9z'], ['Étoile', 'M24 9l4.500 10 10.800 1.100-8.100 7.300 2.300 10.600L24 32.500 14.500 38l2.300-10.600-8.100-7.300L19.500 19z'], ['Couronne', 'M11 34V17l7 6 6-10 6 10 7-6v17z'],
    ['Flamme', 'M24 8c2 7 10 10 10 20a10 10 0 0 1-20 0c0-4 2-6 4-9 1 3 2 4 4 5 2-5 0-10 2-16z'], ['Montagne', 'M7 36 19 15l6 9 4-6 12 18z'], ['Ailes', 'M24 18c-5-5-11-6-19-6 2 4 5 6 8 7-1 1-2 1-4 1 2 4 6 6 9 6l6 8 6-8c3 0 7-2 9-6-2 0-3 0-4-1 3-1 6-3 8-7-8 0-14 1-19 6z'],
    ['Clé', 'M31 8a9 9 0 0 0-8.500 12L10 32.500 15.500 38 28 25.500A9 9 0 0 0 39.500 14L33 20l-5-5 6-6.500a9 9 0 0 0-3-.5z'], ['Damier', 'M12 12h8v8h-8zM28 12h8v8h-8zM20 20h8v8h-8zM12 28h8v8h-8zM28 28h8v8h-8z']
  ];
  const CUTS = ['Uni', 'Coupé', 'Bande'];          // fond : une couleur, deux moitiés, une bande en travers
  const DEF = { s: 0, m: 0, k: 1 };
  const san = (b) => ({ s: _ci(b && b.s, 0, SHAPES.length - 1, 0), m: _ci(b && b.m, 0, MARKS.length - 1, 0), k: _ci(b && b.k, 0, CUTS.length - 1, 1) });
  const lum = (n) => 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  /* le symbole reste lisible sur le fond : clair sur sombre, sombre sur clair */
  const ink = (c1, c2, k) => { const l = k === 1 ? (lum(c1) + lum(c2)) / 2 : k === 2 ? lum(c2) : lum(c1); return l > 140 ? '#10141f' : '#ffffff'; };
  const HALF = 'M24 0h24v48H24z', BAND = 'M0 14h48v20H0z';
  let uid = 0;
  function svg(b, c1, c2, n) {
    const q = san(b), id = 'bl' + (++uid), sh = SHAPES[q.s][1], cut = q.k === 1 ? HALF : q.k === 2 ? BAND : '';
    return '<svg class="blason" viewBox="0 0 48 48" width="' + n + '" height="' + n + '" aria-hidden="true"><clipPath id="' + id + '"><path d="' + sh + '"/></clipPath><path d="' + sh + '" fill="' + hex6(c1) + '"/>' + (cut ? '<path d="' + cut + '" fill="' + hex6(c2) + '" clip-path="url(#' + id + ')"/>' : '') +
      '<path d="' + MARKS[q.m][1] + '" fill="' + ink(c1, c2, q.k) + '" stroke="' + (ink(c1, c2, q.k) === '#ffffff' ? '#10141f' : '#ffffff') + '" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"/><path d="' + sh + '" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg>';
  }
  /* le même, dans une toile : (x, y) coin haut gauche, n : côté */
  function draw(g, b, c1, c2, x, y, n) {
    const q = san(b), sh = new Path2D(SHAPES[q.s][1]), k = n / 48, i = ink(c1, c2, q.k);
    g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = hex6(c1); g.fill(sh);
    if (q.k) { g.save(); g.clip(sh); g.fillStyle = hex6(c2); g.fill(new Path2D(q.k === 1 ? HALF : BAND)); g.restore(); }
    const m = new Path2D(MARKS[q.m][1]); g.lineJoin = 'round'; g.strokeStyle = i === '#ffffff' ? '#10141f' : '#ffffff'; g.lineWidth = 1.6; g.stroke(m); g.fillStyle = i; g.fill(m); g.strokeStyle = '#ffffff'; g.lineWidth = 2.4; g.stroke(sh); g.restore();
  }
  /* le sigle : trois lettres, tirées du nom tant que le joueur n'en choisit pas */
  const clean = (s) => String(s || '').normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 3);
  function sigOf(name) {
    const W = String(name || '').normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().split(/\s+/).filter((w) => w && !/^(ECURIE|TEAM|RACING|LES|LE|LA|DE|DU|DES|ET)$/.test(w));
    const a = W.length >= 3 ? W[0][0] + W[1][0] + W[2][0] : W.length === 2 ? W[0].slice(0, 2) + W[1][0] : (W[0] || 'OVA'); return (a + 'XX').slice(0, 3);
  }
  const of = (c) => (c && c.boss && c.boss.crest ? { b: c.boss.crest, c1: c.boss.col, c2: c.boss.c2, sig: c.boss.sig } : null);          // écurie d'avant cette version : pas de blason
  const html = (c, n) => { const q = of(c); return q ? svg(q.b, q.c1, q.c2, n) : ''; };
  return { SHAPES, MARKS, CUTS, DEF, san, svg, draw, clean, sigOf, of, html };
})();

/* ton passé : un seul avantage, simple à dire, valable dès le premier jour */
const PASTS = {
  meca: { n: 'Enfant de mécano', d: 'Tu as grandi sous les capots, les mains dans la graisse.', f: 'Tes améliorations coûtent 15 % de moins, toute ta carrière.', part: 0.85 },
  club: { n: 'Champion du club', d: 'Tout le karting du coin connaît ton casque.', f: 'Les fans et les autres écuries te connaissent déjà.', fan: 15, rec: 12 },
  comm: { n: 'Aidé par un commerçant', d: 'Le boulanger de ta rue croit en toi depuis le début.', f: 'Tu pars avec plus d\'argent.', cash: 0.35 }          // volet C : +2 W écrasait les deux autres passés
};
const Passe = {
  is: (v) => Object.prototype.hasOwnProperty.call(PASTS, v),
  partK: (c) => (c && c.past && PASTS[c.past] && PASTS[c.past].part) || 1,
  /* à la création, une fois l'écurie fondée */
  apply(c, id) {
    if (!Passe.is(id)) return; const p = PASTS[id]; c.past = id;
    if (p.fan) { Career2.setFanRating(c, clamp(Career2.fanRating(c) + p.fan, 0, 100)); const d = Pilote.dcOf(c); d.recog = d.recog.map((v) => clamp(v + p.rec, 0, 100)); }
    if (p.cash) c.money += Argent.round(p.cash * Patron.W(c));
  }
};

{
  const G = Game;
  const STEPS = [
    ['Toi', 'Ton nom, ton casque, ta combinaison. On te verra partout avec.'], ['Ton passé', 'D\'où viens-tu ? Chaque départ donne un avantage.'],
    ['Ton écurie', 'Un nom, trois lettres, un blason. Ils seront sur ta camionnette et sur tes murs.'], ['Tes couleurs', 'Le kart se peint devant toi.'],
    ['Ton moteur', 'Il signe avec toi pour une ou deux saisons.'], ['Ton châssis', 'Ne signe pas à l\'aveugle : prends le volant et compare.'],
    ['Ton premier partenaire', 'Son autocollant va sur le kart. Plus il paie à la fin, plus il en demande.'], ['La présentation', 'Ta famille et ton mécano attendent devant la bâche.']
  ];
  const RETOUCHE = ['Ton pilote', 'Son visage et son corps. On te verra partout avec.'];
  const TRY_TRACK = 'kart2', PATS = [0, 1, 2, 9, 10, 11];          // motifs libres dès le départ (LIVERY.PATTERNS)
  const COLS = [0xd62828, 0xf97316, 0xffc400, 0x84cc16, 0x0f9d58, 0x06b6d4, 0x1d4ed8, 0x7c3aed, 0xec4899, 0xffffff, 0x9ca3af, 0x111827];
  const btn = (act, t, on, cls) => '<div class="chip' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-nc="' + act + '" role="button" tabindex="0">' + t + '</div>';
  const chips = (L) => '<div class="qchips">' + L.join('') + '</div>';
  const sw = (act, cur) => '<div class="ncsw">' + COLS.map((c) => '<i class="sw' + (c === cur ? ' on' : '') + '" style="background:' + hex6(c) + '" data-nc="' + act + ':' + c + '" role="button" aria-label="' + hex6(c) + '"></i>').join('') + '<label class="swp"><input type="color" data-ncc="' + act + '" value="' + hex6(cur) + '" aria-label="' + T('Autre couleur') + '"></label></div>';
  const h = (t) => '<div class="qh">' + T(t) + '</div>';
  const row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';

  Object.assign(G, {
    /* ---------- l'état de l'écran ---------- */
    ncNew() {
      const col = COLS[(Math.random() * 9) | 0], c2 = col === 0xffc400 || col === 0x84cc16 ? 0x111827 : 0xffffff, d = Career2.defaults().driver;
      /* « Et au volant ? » : un nouveau joueur part en « Je débute » ; qui a déjà une carrière ou touché à ses aides garde ses réglages (−1) */
      const o = this.root.opt, o0 = Save.sanOpt(null), LV = CFG.career.levels, lv = Save.careers().length || Object.keys(LV[1].opt).some((k) => o[k] !== o0[k]) ? -1 : 0;          // B22 : un nouveau profil débute (« Je débute »), pas « J'ai déjà joué »
      return { cat: 'kart', step: 0, tab: 'face', look: Toi.def((Math.random() * 1e9) | 0), age: 12, lv, skill: lv < 0 ? 50 : LV[lv].skill, seasonLen: 1, raceLen: 1, rules: Save.sanRules(null), phys: 0, seed: (Math.random() * 2147483000 + 1) | 0, past: 'meca', drv: { name: (typeof Online !== 'undefined' ? (Online.me && Online.me.name) || (Online.guest && Online.guest.name) || '' : ''), nat: d.nat, num: d.num }, hc1: col, hc2: c2, hpat: 1, suit: col,
        name: '', sig: '', crest: Object.assign({}, Blason.DEF, { s: (Math.random() * 5) | 0, m: (Math.random() * 8) | 0 }), col, c2, pat: 1, eng: '', ch: '', two: false, spon: -1, open: false, touched: false };
    },
    showNewc() {
      if (!this.nc) { this.nc = this.ncNew(); const d = Motoriste.DEF('kart'); this.nc.eng = d.id; this.nc.ch = d.ch; }
      this.hideTitle(); this.newcOpen = true; this.syncMenu(); $('newc').classList.add('on'); this.renderNewc();
    },
    ncTeam(n) { return Ecuries.clean(n.name, Ecuries.NAME) || Ecuries.clean(n.drv.name ? T('Écurie {n}', { n: n.drv.name }) : T('Ma petite écurie'), Ecuries.NAME); },
    ncSig(n) { return Blason.clean(n.sig).length === 3 ? Blason.clean(n.sig) : Blason.sigOf(this.ncTeam(n)); },
    /* la carrière telle qu'elle sera : la même graine donne les mêmes offres */
    ncMake(n) {
      const c = Career.start(1, n.seed, { boss: { name: this.ncTeam(n), sig: this.ncSig(n), crest: n.crest, col: n.col, c2: n.c2, cpt: -1, eng: { id: n.eng, ch: n.ch, two: n.two } }, past: n.past, cat: n.cat, skill: n.skill, seasonLen: n.seasonLen, raceLen: n.raceLen, rules: n.rules, phys: n.phys });
      Object.assign(c.driver, { name: n.drv.name, nat: n.drv.nat, num: n.drv.num, look: Toi.san(n.look), helmet: [n.hc1, n.hc2, n.hpat === 1 ? 1 : 0], suit: [n.suit, n.c2] });
      c.age = n.age; Career2.sponsorOffers(c, true); if (n.spon >= 0) Career2.pickSponsor(c, n.spon);
      return c;
    },
    ncDraft(n) { const s = JSON.stringify([n.seed, n.past, n.eng, n.ch, n.two, n.spon, n.skill, n.seasonLen, n.raceLen, n.rules]); if (!n._d || n._ds !== s) { n._d = this.ncMake(n); n._ds = s; n._of = n.spon >= 0 ? this.ncMake(Object.assign({}, n, { spon: -1 })).sponsorOffers : n._d.sponsorOffers; } return n._d; },

    /* ---------- l'écran ---------- */
    renderNewc() {
      const n = this.nc || (this.nc = this.ncNew()), k = n.step, S = n.edit ? RETOUCHE : STEPS[k], el = $('newc'); this.ncRead();
      el.classList.toggle('show8', k === 7); el.classList.toggle('done8', !!n.shown);
      $('ncSteps').innerHTML = n.edit ? '' : STEPS.map((s, i) => '<div class="ncst' + (i === k ? ' on' : i < k ? ' ok' : '') + '" data-nc="go:' + i + '" role="button" aria-label="' + T(s[0]) + '"' + (i === k ? ' aria-current="step"' : '') + '><i>' + (i + 1) + '</i><span>' + T(s[0]) + '</span></div>').join('');
      $('ncTitle').textContent = T(S[0]); $('ncSub').textContent = T(S[1]);
      const b = $('ncBody'), y = this._ncK === k ? b.scrollTop : 0; b.innerHTML = this['ncStep' + k](n); b.scrollTop = y; this._ncK = k;
      $('ncPrev').style.display = k ? '' : 'none'; if (n.edit) { $('ncGo').textContent = T('ENREGISTRER'); $('ncGo').classList.remove('wait'); $('ncNote').textContent = ''; return; }
      $('ncGo').textContent = T(k < 7 ? 'CONTINUER' : n.shown ? 'COMMENCER LA SAISON' : 'TIRER LA BÂCHE'); $('ncGo').classList.toggle('wait', !!n.pull && !n.shown);
      const c = k >= 1 ? this.ncDraft(n) : null; $('ncNote').textContent = k < 7 ? T('Étape {a} sur {b}', { a: k + 1, b: 8 }) + (c ? ' · ' + T('argent : {m}', { m: fmtMoney(c.money) }) : '') : n.shown ? T('« Alors, il te plaît ? On charge la camionnette à six heures. »') : '';
    },
    ncStep0(n) {
      const d = n.drv, l = n.look, tab = n.tab, tabs = '<div class="qchips nctabs">' + [['face', 'Visage'], ['body', 'Corps'], ['kit', 'Casque et combinaison']].slice(0, n.edit ? 2 : 3).map(([k, t]) => btn('tab:' + k, T(t), tab === k)).join('') + '</div>';
      const rg = (k, v, t, a, b) => '<label class="ncrg"><span>' + T(t) + '</span><input type="range" data-ncr="' + k + '" min="-1" max="1" step="0.1" value="' + v + '" aria-label="' + T(t) + '"><small>' + (a ? T(a) : '−') + '</small><small>' + (b ? T(b) : '+') + '</small></label>', L = (k, A, cur) => chips(A.map((x, i) => btn(k + ':' + i, T(typeof x === 'string' ? x : x[0]), cur === i)));
      if (tab === 'face') return tabs + (n.edit ? '' : '<div class="dform"><label>' + T('Nom du pilote') + '<input id="ncName" maxlength="20" autocomplete="off" value="' + escH(d.name) + '" placeholder="' + T('Ton nom') + '"></label><label>' + T('Nationalité') + '<select id="ncNat">' + NATS.map((x) => '<option value="' + x[0] + '"' + (x[0] === d.nat ? ' selected' : '') + '>' + T(x[1]) + '</option>').join('') + '</select></label><label>' + T('Numéro') + '<input id="ncNum" type="number" min="0" max="99" value="' + d.num + '"></label></div>') + h('Visage') + chips(Toi.VISAGES.map((x, i) => btn('lkv:' + i, String(i + 1), l.v === i)).concat([btn('lkr:1', T('Au hasard'))])) + h('Peau') + L('lkpeau', Toi.PEAUX, l.peau) + h('Cheveux') + L('lkcoupe', Toi.COUPES, l.coupe) + L('lkteinte', Toi.TEINTES, l.teinte) + h('Yeux') + L('lkoeil', Toi.YEUX, l.oeil) +
        '<div class="ncfold" data-nc="fine:1" role="button" tabindex="0" aria-expanded="' + !!n.fine + '"><b>' + T('Affiner les traits') + '</b><span></span><i>' + (n.fine ? '▴' : '▾') + '</i></div>' + (n.fine ? '<div class="ncrgs">' + Toi.TRAITS.map(([k, t]) => rg('t.' + k, l.t[k] || 0, t)).join('') + '</div>' : '');
      if (tab === 'body') return tabs + h('Silhouette') + chips([btn('lksexe:h', T(n.age < 18 ? 'Garçon' : 'Homme'), l.sexe === 'h'), btn('lksexe:f', T(n.age < 18 ? 'Fille' : 'Femme'), l.sexe === 'f')]) + h('Carrure') + L('lkcorps', Toi.CORPS, l.corps) + rg('taille', l.taille, 'Taille', 'petit gabarit', 'grand gabarit') + (n.edit ? '' : h('Âge au départ') + chips([10, 12, 14, 16, 18, 20].map((a) => btn('age:' + a, T('{n} ans', { n: a }), n.age === a)))) + '<div class="qnote">' + T(n.edit ? 'Ni la taille ni la carrure ne changent ta vitesse.' : 'Tu grandis à chaque saison. Ni la taille ni la carrure ne changent la vitesse du kart.') + '</div>';
      return tabs + h('Casque') + sw('hc1', n.hc1) + chips([0, 1, 2, 3].map((i) => btn('hpat:' + i, T(CUSTOM.HPAT[i]), n.hpat === i))) + (n.hpat ? h('Décor du casque') + sw('hc2', n.hc2) : '') + h('Combinaison') + sw('suit', n.suit);
    },
    ncStep1(n) { return Object.keys(PASTS).map((id) => '<div class="ncpast' + (n.past === id ? ' on' : '') + '" data-nc="past:' + id + '" role="button" tabindex="0"><b>' + T(PASTS[id].n) + '</b><p>' + T(PASTS[id].d) + '</p><em>' + T(PASTS[id].f) + (id === 'comm' ? ' (+' + fmtMoney(Argent.round(0.35 * Patron.W(this.ncDraft(n)))) + ')' : id === 'club' ? ' (+15 cote fans, +12 confiance)' : '') + '</em></div>').join('') +
      h('Et au volant ?') + chips(CFG.career.levels.map((l, i) => btn('lv:' + i, T(l.name), n.lv === i)).concat([btn('lv:-1', T('Mes réglages'), n.lv < 0)])) + '<div class="qnote">' + T(n.lv < 0 ? 'Tes aides à la conduite restent comme dans les Réglages.' : CFG.career.levels[n.lv].hint) + ' ' + T(n.lv < 0 ? 'Tout se change plus tard.' : 'Ces aides vaudront aussi hors carrière (course rapide). Tout se change plus tard dans Réglages.') + '</div>'; },          // B22 : l'effet global est dit
    /* le niveau choisi pose les aides dans les Réglages ; rend les valeurs d'avant (l'essai du châssis les remet en partant) */
    ncAids(n) { const L = CFG.career.levels[n.lv], o = this.root.opt, was = {}; if (L) for (const k in L.opt) { was[k] = o[k]; o[k] = L.opt[k]; } return was; },
    ncStep2(n) {
      const pick = (key, L, cur, f) => '<div class="ncbl">' + L.map((x, i) => '<div class="ncb' + (cur === i ? ' on' : '') + '" data-nc="' + key + ':' + i + '" role="button" aria-label="' + T(x[0].length > 1 ? x[0] : x) + '">' + f(i) + '</div>').join('') + '</div>', B = (o) => Blason.svg(Object.assign({}, n.crest, o), n.col, n.c2, 44);
      return '<div class="nccrest"><span id="ncCrest">' + Blason.svg(n.crest, n.col, n.c2, 92) + '</span><div class="dform two"><label>' + T('Nom de l\'écurie') + '<input id="ncTeam" maxlength="' + Ecuries.NAME + '" autocomplete="off" spellcheck="false" value="' + escH(n.name) + '" placeholder="' + escH(this.ncTeam(Object.assign({}, n, { name: '' }))) + '"></label><label>' + T('Sigle') + '<input id="ncSigI" maxlength="3" autocomplete="off" spellcheck="false" value="' + escH(n.sig) + '" placeholder="' + escH(this.ncSig(Object.assign({}, n, { sig: '' }))) + '"></label></div></div>' +
        h('Forme') + pick('cs', Blason.SHAPES, n.crest.s, (i) => B({ s: i })) + h('Fond') + pick('ck', Blason.CUTS.map((x) => [x]), n.crest.k, (i) => B({ k: i })) + h('Symbole') + pick('cm', Blason.MARKS, n.crest.m, (i) => B({ m: i })) + '<div class="qnote">' + T('Il prend les couleurs de ton écurie, à l\'étape suivante.') + '</div>';
    },
    ncStep3(n) { return h('Carrosserie') + sw('col', n.col) + h('Deuxième couleur') + sw('c2', n.c2) + h('Motif') + chips(PATS.map((i) => btn('pat:' + i, T(LIVERY.PATTERNS[i].name), n.pat === i))) + '<div class="ncrow">' + btn('suitlk', T('Casque et combinaison assortis')) + '</div><div class="qnote">' + T('Autocollants, numéro, jantes : tout le reste se règle au garage, quand tu veux.') + '</div>'; },
    ncStep4(n) { const S = Motoriste.setOf(n.cat); return this.engList(n.cat, 'a', n.eng, { act: 'beng', nc: true, cr: this.ncDraft(n) }) + h('Durée du contrat') + chips([btn('two:0', T('Une saison'), !n.two), btn('two:1', T('Deux saisons, 12 % moins cher'), n.two)]) + '<div class="qnote">' + T('Plus tu restes fidèle, plus il t\'aide. Un jour, il te donnera le moteur de son équipe d\'usine.') + '</div>'; },
    ncStep5(n) { return '<div class="qnote">' + T('Engagement : une saison, il se change à chaque intersaison.') + '</div>' + this.engList(n.cat, 'b', n.ch, { act: 'bcha', nc: true }) + (n.laps ? '<div class="nctry">' + h('Tes essais') + Object.keys(n.laps).map((id) => { const x = Motoriste.find(n.cat, 'b', id); return x ? row(T(x.n), fmtTime(n.laps[id])) : ''; }).join('') + '</div>' : '') + '<div class="btn alt" data-nc="try:1" role="button" tabindex="0">' + T('ESSAYER CE KART SUR LA PISTE') + '</div><div class="qnote">' + T('Trois tours, seul, avec ton moteur et ce châssis. Tu reviens ici après.') + '</div>'; },
    ncStep6(n) {
      this.ncDraft(n); return n._of.map((o, i) => '<div class="ncpast ncspo' + (n.spon === i ? ' on' : '') + '" data-nc="spon:' + i + '" role="button" tabindex="0">' + Marques.html(o.brand) + '<em class="rk">' + T(['Prudent', 'Équilibré', 'Ambitieux'][o.risk]) + '</em>' + row(T('Il demande'), escH(Career.contractText(o.id, o.target))) + row(T('Il paie par course'), fmtMoney(o.per)) + row(T('Prime si réussi'), fmtMoney(o.reward)) + row(T('Si raté'), T('pas de prime, le paiement par course reste')) + row(T('Engagement'), T('une saison')) + '</div>').join('');
    },
    ncStep7(n) {
      const c = this.ncDraft(n), e = Motoriste.find(n.cat, 'a', n.eng), f = Motoriste.find(n.cat, 'b', n.ch), DM = SETTINGS.find((s) => s.key === 'dmg');
      if (n.pull && !n.shown) return '';
      const seg = (key, list, cur) => chips(list.map(([v, t]) => btn(key + ':' + v, t, v === cur))), rule = CAREER_RULES.find((r) => r[0] === n.rules.rules) || CAREER_RULES[0];
      let o = '<div class="nccard"><div class="nccrest">' + Blason.svg(n.crest, n.col, n.c2, 60) + '<div><b>' + escH(this.ncTeam(n)) + '</b><small>' + escH(this.ncSig(n)) + ' · ' + T('Karting') + ' · ' + T('{n} manches', { n: Career.races(c) }) + '</small></div></div>' +
        row(T('Pilote'), '#' + n.drv.num + ' ' + escH(n.drv.name || T('Sans nom — à choisir à la première étape')) + ' · ' + T('{n} ans', { n: n.age })) + row(T('Passé'), T(PASTS[n.past].n)) + row(T('Niveau'), n.lv < 0 ? T('Mes réglages') : T(CFG.career.levels[n.lv].name)) + row(T('Moteur'), T(e.n) + ' · ' + T(n.two ? 'contrat deux saisons' : 'contrat une saison')) + row(T('Châssis'), T(f.n)) + row(T('Partenaire'), escH(c.contract.brand) + ' · ' + escH(Career.contractText(c.contract.id, c.contract.target))) + row(T('Ton argent'), fmtMoney(c.money)) + '</div>';
      if (n.shown) return o;
      /* réglages de la partie : repliés, les valeurs de départ conviennent à tout le monde */
      const sum = [skillName(n.skill), T(SEASON_LEN[n.seasonLen].name), T(rule[1])].join(' · ');
      o += '<div class="ncfold" data-nc="open:1" role="button" tabindex="0" aria-expanded="' + !!n.open + '"><b>' + T('Difficulté et règles') + '</b><span>' + sum + '</span><i>' + (n.open ? '▴' : '▾') + '</i></div>';
      if (n.open) {
        o += h('Niveau des adversaires') + '<b id="ncSkillV">' + n.skill + ' · ' + skillName(n.skill) + '</b><input type="range" id="ncSkill" class="qrange" min="0" max="100" step="1" value="' + n.skill + '" aria-label="' + T('Niveau des adversaires') + '"><div class="qnote">' + T('Modifiable entre deux courses. À ce niveau, les primes valent {p} % (plus dur, plus de gains).', { p: Math.round(diffFromSkill(n.skill).pay * 100) }) + '</div>' +
          h('Longueur de saison') + seg('season', SEASON_LEN.map((s, i) => [i, T(s.name)]), n.seasonLen) + '<div class="qnote">' + T('Une saison longue fait vieillir plus vite : l\'âge suit le nombre de manches.') + '</div>' + h('Durée des courses') + seg('race', RACE_LEN.map((s, i) => [i, T(s.name)]), n.raceLen) + '<div class="qnote">' + T('Les gains suivent la durée : courtes ×0,77, moyennes ×1, longues ×1,32. En karting, salaire de base {a}, victoire {b} par course.', { a: fmtMoney(Argent.SCALE.kart[0]), b: fmtMoney(Argent.SCALE.kart[1]) }) + '</div>' +
          h('Règles') + seg('rules', CAREER_RULES.map(([v, t]) => [v, T(t)]), n.rules.rules) + '<div class="qnote">' + T(rule[2]) + '</div>';
        if (n.rules.rules === 'custom') o += QUICK_RULE_ROWS.map(([q, t]) => '<div class="srow"><div class="sl"><b>' + T(t) + '</b></div>' + seg('rule-' + q, [[0, T('Non')], [1, T('Oui')]], n.rules[q]) + '</div>').join('');
        o += h('Dégâts') + seg('dmg', DM.opts.map((x, i) => [i, T(x)]), n.rules.dmg) + h('Mode de conduite') + seg('phys', PHYS_MODES.map((m, i) => [i, T(m.name)]), n.phys);
      }
      return o;
    },
    /* les champs de texte, lus sans redessiner */
    ncRead() {
      const n = this.nc, v = (id) => { const e = $(id); return e && this._ncK === n.step ? e.value : null; }; if (!n) return; let x;
      if ((x = v('ncName')) != null) n.drv.name = x.replace(/[<>]/g, '').trim().slice(0, 20); if ((x = v('ncNat')) != null) n.drv.nat = x; if ((x = v('ncNum')) != null) n.drv.num = clamp(Math.round(+x || 0), 0, 99);
      if ((x = v('ncTeam')) != null) n.name = Ecuries.clean(x, Ecuries.NAME); if ((x = v('ncSigI')) != null) n.sig = Blason.clean(x);
    },
    newcAct(a) {
      const n = this.nc, [k, v] = a.split(/:(.*)/); if (!n || (n.pull && !n.shown)) return; this.ncRead();
      if (n.edit && !/^(tab|fine|lk\w+)$/.test(k)) return;
      if (k === 'go') { this.ncGo(+v); return; }
      if (k === 'try') { this.essaiGo(); return; }
      if (k === 'tab') { n.tab = v; this._ncK = -1; } else if (k === 'fine') n.fine = !n.fine; else if (k === 'age') n.age = +v; else if (k === 'lksexe') { n.look.sexe = v; if (v === 'f' && n.look.coupe < 3) n.look.coupe = 5; } else if (k === 'lkv') { n.look.v = +v; n.look.t = {}; }
      else if (k === 'lkr') { const s = n.look; n.look = Object.assign(Toi.def((Math.random() * 1e9) | 0), { sexe: s.sexe, corps: s.corps, taille: s.taille }); for (const [q] of Toi.TRAITS) n.look.t[q] = Math.round((Math.random() * 1.2 - 0.6) * 10) / 10; if (s.sexe === 'f') n.look.coupe = 3 + ((Math.random() * 5) | 0); }
      else if (/^lk(peau|coupe|teinte|oeil|corps)$/.test(k)) n.look[k.slice(2)] = +v;
      else if (k === 'past') n.past = Passe.is(v) ? v : n.past; else if (k === 'beng') { if (Motoriste.find(n.cat, 'a', v)) n.eng = v; } else if (k === 'bcha') { if (Motoriste.find(n.cat, 'b', v)) n.ch = v; } else if (k === 'two') n.two = v === '1'; else if (k === 'lv') { n.lv = clamp(+v, -1, 2); if (n.lv >= 0) n.skill = CFG.career.levels[n.lv].skill; }
      else if (k === 'spon') n.spon = +v; else if (k === 'cs') n.crest.s = +v; else if (k === 'ck') n.crest.k = +v; else if (k === 'cm') n.crest.m = +v;
      else if (k === 'col' || k === 'c2') { const was = n[k]; n[k] = +v; if (k === 'col') { if (n.hc1 === was) n.hc1 = +v; if (n.suit === was) n.suit = +v; } else if (n.hc2 === was) n.hc2 = +v; }          // le casque et la combinaison suivent, tant qu'ils sont assortis
      else if (k === 'hc1' || k === 'hc2' || k === 'suit' || k === 'hpat' || k === 'pat') n[k] = +v; else if (k === 'suitlk') { n.hc1 = n.suit = n.col; n.hc2 = n.c2; }
      else if (k === 'open') n.open = !n.open; else if (k === 'season') n.seasonLen = +v; else if (k === 'race') n.raceLen = +v; else if (k === 'phys') n.phys = +v;
      else if (k === 'rules') n.rules.rules = v; else if (k === 'dmg') n.rules.dmg = +v; else if (k.startsWith('rule-')) n.rules[k.slice(5)] = +v;
      this.renderNewc();
    },
    ncGo(i) { const n = this.nc; if (!n || n.pull) return; this.ncRead(); if (i >= 7 && n.spon < 0) n.spon = 0; n.step = clamp(i, 0, 7); this.renderNewc(); },
    /* le grand bouton : étape suivante, puis la bâche, puis la première saison */
    ncNext() {
      const n = this.nc; if (!n) return;
      if (n.edit) { this.visageFin(true); return; }
      if (n.step < 7) { this.ncGo(n.step + 1); return; }
      if (n.shown) { this.startNewCareer(); return; }
      if (!n.pull) { n.pull = 1; if (typeof Sound !== 'undefined' && Sound.ui) Sound.ui('ok'); this.renderNewc(); }
    },
    ncBackStep() { const n = this.nc; if (n && n.edit) { this.visageFin(false); return; } if (n && n.pull && !n.shown) return; if (n && n.step > 0) { n.pull = n.shown = 0; this.ncRead(); n.step--; this.renderNewc(); return; } this._debut = false; this.hideNewc(); this.showCareers(); },
    /* ---------- retoucher son visage plus tard (Garage › Pilote) : la même étape « Toi », sur la carrière en cours ; rien ne change avant ENREGISTRER ---------- */
    visageGo() {
      const c = this.career, P = this.root.meta.paint; if (!c || !c.driver) return; const b = c.boss, c1 = P.suit >= 0 ? P.suit : b ? b.col : 0x1d4ed8, then = this.panelOpen ? this.panelThen : null, was = { hub: this.hubOpen, title: this.titleOpen, then };
      this.panelThen = null; if (this.panelOpen) this.closePanel(); $('hub').classList.remove('on');
      this.nc = Object.assign(this.ncNew(), { edit: was, look: Toi.san(Toi.look(c)), age: c.age, suit: c1, c2: b ? b.c2 : 0xffffff }); this.showNewc();
    },
    visageFin(ok) {
      const n = this.nc, w = n.edit, c = this.career; if (ok && c && c.driver) { c.driver.look = Toi.san(n.look); this.persist(); if (this.player) this.player._paintSig = null; this.toast(T('Ton pilote est à jour'), 1800); }
      this.nc = null; this.hideNewc(); if (w.hub) $('hub').classList.add('on'); if (w.title) this.showTitle(); this.openPanel('paint', w.then); Garage.act(this, 'g3.tab:pilot');
    },
    /* la bâche est tombée (Showroom) */
    ncShown() { const n = this.nc; if (!n || n.shown) return; n.shown = 1; if (this.newcOpen) this.renderNewc(); },

    /* ---------- la carrière commence ---------- */
    startNewCareer() {
      const n = this.nc || (this.showNewc(), this.nc); this.ncRead(); if (n.spon < 0) n.spon = 0; if (!n.drv.name) n.drv.name = (typeof Online !== 'undefined' ? (Online.me && Online.me.name) || (Online.guest && Online.guest.name) || '' : '') || T('Pilote'); this.ncAids(n);          // B6 : jamais « Toi » comme nom de pilote
      const c = this.ncMake(n), P = this.root.meta.paint; this.root.career = c; this.linkCareer(); const cr = this.career;
      Object.assign(P, { num: n.drv.num, bc: n.col, ac: n.c2, pat: n.pat, hc1: n.hc1, hc2: n.hc2, hpat: n.hpat, suit: n.suit }); if (this.root.meta.livs && this.root.meta.livs.cat) delete this.root.meta.livs.cat.kart;          // la livrée gardée pour le karting d'avant l'aurait recouverte
      this.nc = null; if (this.applyPaint) this.applyPaint();
      Career4.startRival(cr); if (Recit.on(cr)) Recit.teo(cr);          // en karting, le rival est toujours Téo
      Career2.mail(cr, cr.boss.name, 'Bienvenue chez toi', 'Une camionnette, un kart et un mécano : ton écurie est née. Dans la page Écurie et argent, recrute ton coéquipier avant la première course.');
      this.setMode('career'); this.persist(); this.hideNewc(); this.hubTab = 'home';
      if (this._debut) { this._debut = false; Tuto.start(this, true); } else this.enterHub();          // tout nouveau joueur : quelques tours pour apprendre, puis la carrière
    },

    /* ---------- essayer avant de signer : trois tours seul, sans record ni médaille ---------- */
    essaiGo() {
      const n = this.nc; this.ncRead(); this.hideNewc();
      this.endSpecial(); this.special = { id: 'ta', track: TRY_TRACK, disc: 'kart', gk: '', week: null, era: 'kart', essai: { eng: n.eng, ch: n.ch, was: this.ncAids(n) } };
      this.setMode('quick'); this.trackOverride = TRY_TRACK; this.raceDiscId = 'kart'; this.hideTitle(); if (typeof Ghost !== 'undefined') Ghost.hide();
      this.startRace(); const R = this.race; R.state = 'grid'; R.t = 0;
    },
    /* fin de l'essai, ou « Quitter » dans la pause : retour à l'étape du châssis, avec le meilleur tour */
    essaiBack() {
      const sp = this.special; if (!sp || !sp.essai) return false; Object.assign(this.root.opt, sp.essai.was); const t = this.player.bestLap, n = this.nc;
      if (n && isFinite(t) && t > 0) { n.laps = n.laps || {}; n.laps[sp.essai.ch] = Math.min(t, n.laps[sp.essai.ch] || Infinity); }
      $('results').classList.remove('on'); if (this.paused) this.setPause(false); this.endSpecial(); this.raceDiscId = null; this.startRace(); this.race.state = 'menu'; this.showNewc(); return true;
    }
  });
  $('newc').addEventListener('input', (e) => {
    const n = G.nc, t = e.target; if (!n) return;
    if (t.dataset.ncc) { G.newcAct(t.dataset.ncc + ':' + parseInt(t.value.slice(1), 16)); return; }
    if (t.dataset.ncr) { const k = t.dataset.ncr, v = +t.value; if (k === 'taille') n.look.taille = v; else n.look.t[k.slice(2)] = v; return; }
    if (t.id === 'ncTeam' || t.id === 'ncSigI') { G.ncRead(); const s = $('ncSigI'); if (s && t.id === 'ncTeam') s.placeholder = G.ncSig(Object.assign({}, n, { sig: '' })); }
    else if (t.id === 'ncName' || t.id === 'ncNum') G.ncRead();
  });
}

Object.assign(I18N.en, {
  'Sans nom — à choisir à la première étape': 'No name yet — pick one in the first step',
  'Ces aides vaudront aussi hors carrière (course rapide). Tout se change plus tard dans Réglages.': 'These assists will also apply outside career mode (quick race). Everything can be changed later in Settings.'
});          // B6/B22

Object.assign(I18N.en, { 'Engagement : une saison, il se change à chaque intersaison.': 'Commitment: one season; it can be changed each off-season.', 'Si raté': 'If missed', 'pas de prime, le paiement par course reste': 'no bonus, per-race pay stays', 'Engagement': 'Commitment', 'une saison': 'one season', 'Passé': 'Background', 'contrat deux saisons': 'two-season contract', 'contrat une saison': 'one-season contract' });
