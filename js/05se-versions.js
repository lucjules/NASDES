'use strict';
/* =====================================================================
   5se. VERSIONS D'UN CIRCUIT (docs/VERSIONS.md)
   Un même circuit se court à l'endroit, à l'envers, en miroir, à l'envers et en miroir ; chaque version est une vraie entrée de TRACKS,
   calculée à la première demande et non énumérable (aucune liste de circuits ne s'allonge) : « road_inv », « road_mir », « road_invmir ».

   Le miroir est une image retournée (02c-miroir.js) : même définition, plus flip: true.
   À l'envers : la boucle est relue depuis la ligne d'arrivée dans l'autre sens, puis symétrisée. Chaque virage garde ainsi son signe et
   les stands restent à gauche dans les calculs : conduite, adversaires, murs et décor n'ont rien à savoir. L'image retournée par-dessus
   redonne le vrai dessin du circuit, parcouru dans l'autre sens, stands à droite. Sans elle, on obtient « à l'envers et en miroir ».
   Repères : abscisse s → total − s ; part du tour u → 1 − u ; segment i → n − i (le 0 reste 0) ; position (x, z) → (−x, z) depuis la ligne.

     def.lieuId   circuit d'origine (Track.lieuId) : tout ce qui dépend du lieu, pas du tracé, le lit
     def.rev      boucle parcourue dans l'autre sens ; def.flip : image retournée
   ===================================================================== */
const Versions = (() => {
  const VER = { inv: { rev: 1, flip: 1 }, mir: { rev: 0, flip: 1 }, invmir: { rev: 1, flip: 0 } };
  const NOM = { '': 'À l\'endroit', inv: 'À l\'envers', mir: 'Miroir', invmir: 'À l\'envers et en miroir' }, PETIT = { inv: 'à l\'envers', mir: 'miroir', invmir: 'à l\'envers, miroir' };
  const own = (id) => Object.prototype.hasOwnProperty.call(TRACKS, id), base = (t) => { const d = typeof t === 'string' ? (own(t) ? TRACKS[t] : null) : t; return d ? d.lieuId || d.id : ''; };
  const memo = new Map(), copie = (x) => (x && typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x);

  /* la boucle relue dans l'autre sens : tous les repères du circuit suivent */
  function envers(d) {
    const n = d.segs.length, S = (i) => (i ? n - i : 0), u = (x) => 1 - x, duo = ([a, b]) => [u(b), u(a)], o = {};
    o.segs = [d.segs[0]].concat(d.segs.slice(1).reverse()).map((q) => q.slice());
    if (d.hills) o.hills = d.hills.map(([a, h, w]) => [u(a), h, w]);
    if (d.bumps) o.bumps = d.bumps.map(([a, h]) => [u(a), h]);
    if (d.prof) o.prof = d.prof.map(([a, h]) => [u(a), h]).sort((a, b) => a[0] - b[0]);
    if (d.mixed) o.mixed = d.mixed.map(duo);
    if (d.joker) { const [a, b] = duo([d.joker.u0, d.joker.u1]); o.joker = Object.assign({}, d.joker, { u0: a, u1: b }); }
    if (d.mx) o.mx = [S(d.mx[1]), S(d.mx[0])];
    if (d.jk) o.jk = [S(d.jk[0]), u(d.jk[2]), u(d.jk[1])];
    if (d.hl) o.hl = d.hl.map(([i, f, h, w]) => [S(i), u(f), h, w]);
    if (d.tunnels) o.tunnels = d.tunnels.map(([i, a, b]) => [S(i), u(b), u(a)]);
    if (d.gorge) o.gorge = Object.assign({}, d.gorge, { seg: S(d.gorge.seg), f: u(d.gorge.f) });
    if (d.sea != null && d.sea !== false) o.sea = typeof d.sea === 'number' ? S(d.sea) : copie(d.sea);
    for (const k of ['pr', 'niveaux', 'hp']) if (d[k]) o[k] = d[k].map(([i, f, ...r]) => [S(i), u(f), ...r]);
    if (d.bridge) o.bridge = Object.assign({}, d.bridge, { up: d.bridge.up === 'B' ? 'A' : 'B' });
    if (d.sol) { let w = 0; o.sol = (x, z, i) => { if (!i) { const f = {}; let a = 1e9, b = -1e9; for (let s = 0; s < Track.total; s++) { Track.frame(s, f); a = Math.min(a, f.x); b = Math.max(b, f.x); } w = b - a; } return d.sol(w - x, z, i); }; }          // salle en pente
    return o;
  }

  const faire = (id, lieu, v) => () => {
    if (memo.has(id)) return memo.get(id); const d = TRACKS[lieu], V = VER[v], o = Object.assign({}, d, V.rev ? envers(d) : null, { id, lieuId: lieu, ver: v, rev: !!V.rev, flip: !!V.flip });
    Object.defineProperty(o, 'name', { configurable: true, enumerable: true, get: () => T(d.name) + ' · ' + T(PETIT[v]) });
    memo.set(id, o); return o;
  };
  /* une entrée par circuit du jeu et par version ; celles qui n'ont pas de sens ne sont pas proposées (why), mais un lien ou un replay les lit toujours */
  for (const lieu of Object.keys(TRACKS)) if (!TRACKS[lieu].user) for (const v in VER) Object.defineProperty(TRACKS, lieu + '_' + v, { enumerable: false, configurable: true, get: faire(lieu + '_' + v, lieu, v) });

  /* la même boucle dans les deux sens (ovale régulier) : à l'envers et miroir donnent la même piste, une seule des deux est proposée */
  const sym = new Map(), pareil = (lieu) => { if (!sym.has(lieu)) { const s = TRACKS[lieu].segs, n = s.length, l = (q) => (q[0] === 'S' ? 'S' + q[1].toFixed(1) : 'A' + q[1].toFixed(1) + '/' + q[2].toFixed(1) + '/' + (q[3] || 0)); sym.set(lieu, s.every((q, i) => l(q) === l(s[i ? n - i : 0]))); } return sym.get(lieu); };
  const meta = () => (typeof Game !== 'undefined' && Game.root ? Game.root.meta : null), gagne = (lieu) => { const m = meta(); return !!(m && m.mir && m.mir[lieu]); };
  const WHY = { mir: 'Gagne une course ici pour l\'ouvrir' };

  /* versions d'un circuit : [{ id, name, short, locked, why }], la normale d'abord ; une seule : rien à choisir */
  function list(t) {
    const lieu = base(t), d = lieu && TRACKS[lieu], L = [{ id: '', name: T(NOM['']), short: T('Normal'), locked: false, why: '' }]; if (!d || d.user) return L;
    const ok = gagne(lieu), add = (id, locked) => L.push({ id, name: T(NOM[id]), short: T(id === 'invmir' ? 'Envers + miroir' : NOM[id]), locked, why: locked ? T(WHY.mir) : '' });
    add('inv', false); if (!pareil(lieu)) { add('mir', !ok); add('invmir', !ok); } return L;
  }
  const traces = () => [{ id: '', name: T('D\'origine'), short: T('D\'origine'), locked: false, why: '' }];
  /* réglages d'une course → circuit à charger (celui d'origine si la version n'existe pas ou n'est pas encore gagnée) */
  function key(q) { const lieu = base(q && q.track) || (q && q.track), v = q && q.ver; return v && own(lieu + '_' + v) && list(lieu).some((x) => x.id === v && !x.locked) ? lieu + '_' + v : lieu; }
  /* une victoire ouvre le miroir de ce circuit ; renvoie vrai la première fois */
  function victoire(t) { const lieu = base(t), d = lieu && TRACKS[lieu], m = meta(); if (!d || d.user || !m || pareil(lieu) || gagne(lieu)) return false; (m.mir = m.mir || {})[lieu] = 1; return true; }

  /* ---------- pour le décor : repères du circuit d'origine → ceux de la version en cours ---------- */
  const seg = (k) => (Track.def && Track.def.rev && k ? Track.def.segs.length - k : k);
  const S = (k, f) => (Track.def.rev ? segS(Track.def, seg(k), 1 - f) : segS(Track.def, k, f));
  const pt = (x, z) => (Track.def && Track.def.rev ? [-x, z] : [x, z]);          // les deux boucles sont recentrées sur leur boîte (03-track.js) : la symétrie est exacte
  return { list, traces, key, base, victoire, gagne, pareil, envers, seg, S, pt, VER, IDS: ['', 'inv', 'mir', 'invmir'], vif: () => null, surfaces: () => [] };
})();
