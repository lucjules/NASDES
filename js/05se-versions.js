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

   Tracés (TRACES, 05sd-traces.js) : petit, grand, avec ou sans chicane. Une portion de la route est remplacée par une liaison ; les stands et la
   ligne d'arrivée ne bougent pas. « road_court », « road_court_inv »… Un repère du circuit d'origine (segment, part) est converti par def.conv ;
   s'il était sur la portion retirée, il disparaît du relief et se range au bord de la coupure pour le décor.

     def.lieuId   circuit d'origine (Track.lieuId) : tout ce qui dépend du lieu, pas du tracé, le lit
     def.trace    '' | court | long | chic | droit
     def.rev      boucle parcourue dans l'autre sens ; def.flip : image retournée
   ===================================================================== */
const Versions = (() => {
  const VER = { inv: { rev: 1, flip: 1 }, mir: { rev: 0, flip: 1 }, invmir: { rev: 1, flip: 0 } };
  const NOM = { '': 'À l\'endroit', inv: 'À l\'envers', mir: 'Miroir', invmir: 'À l\'envers et en miroir' }, PETIT = { inv: 'à l\'envers', mir: 'miroir', invmir: 'à l\'envers, miroir' };
  const own = (id) => Object.prototype.hasOwnProperty.call(TRACKS, id), base = (t) => { const d = typeof t === 'string' ? (own(t) ? TRACKS[t] : null) : t; return d ? d.lieuId || d.id : ''; };
  const TRA = { court: 'Petit tracé', long: 'Grand tracé', chic: 'Avec chicane', droit: 'Sans chicane' }, TRAC = { court: 'Petit', long: 'Grand', chic: 'Chicane', droit: 'Sans chicane' }, TRAP = { court: 'petit tracé', long: 'grand tracé', chic: 'avec chicane', droit: 'sans chicane' };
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
    if (d.rails && d.rails.zones) o.rails = Object.assign({}, d.rails, { zones: d.rails.zones.map(([a, b, ...r]) => [S(b), S(a), ...r]) });
    if (d.sea != null && d.sea !== false) o.sea = typeof d.sea === 'number' ? S(d.sea) : copie(d.sea);
    for (const k of ['pr', 'niveaux', 'hp']) if (d[k]) o[k] = d[k].map(([i, f, ...r]) => [S(i), u(f), ...r]);
    if (d.bridge) o.bridge = Object.assign({}, d.bridge, { up: d.bridge.up === 'B' ? 'A' : 'B' });
    if (d.sol) { let w = 0; o.sol = (x, z, i) => { if (!i) { const f = {}; let a = 1e9, b = -1e9; for (let s = 0; s < Track.total; s++) { Track.frame(s, f); a = Math.min(a, f.x); b = Math.max(b, f.x); } w = b - a; } return d.sol(w - x, z, i); }; }          // salle en pente
    return o;
  }

  /* un autre tracé du même lieu */
  function tracer(d, E) {
    const S = d.segs, lg = S.map(segLen), cum = []; const T0 = lg.reduce((a, l) => (cum.push(a), a + l), 0), h0 = lg[0] / 2, o = {}; let conv;
    if (E.e) { o.segs = S.map((q) => (q[0] === 'S' ? ['S', q[1] + E.e] : q.slice())); conv = (i, f) => [i, f, true]; }          // ovale aux droites plus longues ou plus courtes
    else {
      const [ia, ma] = E.a, [ib, mb] = E.b, n = E.s.length, lb = lg[ib] - mb, ua = cum[ia] + ma, ub = cum[ib] + mb;
      o.segs = S.slice(0, ia).map((q) => q.slice()).concat([['S', ma]], E.s.map((q) => (q[0] === 'A' ? [q[0], q[1], q[2], 0] : q.slice())), [['S', lb]], S.slice(ib + 1).map((q) => q.slice()));
      conv = (i, f) => { const u = cum[i] + f * lg[i]; if (u <= ua) return i < ia ? [i, f, true] : [ia, ma ? (u - cum[ia]) / ma : 0, true]; if (u >= ub) return i > ib ? [i - ib + ia + n + 1, f, true] : [ia + n + 1, lb ? (u - ub) / lb : 1, true]; return u < (ua + ub) / 2 ? [ia, 1, false] : [ia + n + 1, 0, false]; };
      o.ecart = h0 - segLen(o.segs[0]) / 2; if (E.m < T0 * 0.97 || E.m > T0 * 1.03) o.noLake = true;
    }
    const l1 = o.segs.map(segLen), c1 = []; const T1 = l1.reduce((a, l) => (c1.push(a), a + l), 0), h1 = l1[0] / 2;
    const U = (x) => { let a = (x * T0 + h0) % T0, i = S.length - 1; while (i && cum[i] > a) i--; const [j, f, ok] = conv(i, lg[i] ? (a - cum[i]) / lg[i] : 0), s = c1[j] + f * l1[j] - h1; return [(((s % T1) + T1) % T1) / T1, ok]; };
    const garde = (L, fn) => L.map(fn).filter(Boolean), rep = ([i, f, ...r]) => { const [j, g, ok] = conv(i, f); return ok ? [j, g, ...r] : null; }, duo = ([a, b]) => [U(a)[0], U(b)[0]];
    if (d.hills) o.hills = garde(d.hills, ([a, h, w]) => { const [b, ok] = U(a); return ok ? [b, h, w * T0 / T1] : null; });
    if (d.bumps) o.bumps = garde(d.bumps, ([a, h]) => { const [b, ok] = U(a); return ok ? [b, h] : null; });
    if (d.prof) o.prof = garde(d.prof, ([a, h]) => { const [b, ok] = U(a); return ok ? [b, h] : null; }).concat(E.h ? [[U((cum[E.a[0]] + E.a[1] - h0) / T0 - 1e-6)[0], E.h[0]], [U((cum[E.b[0]] + E.b[1] - h0) / T0 + 1e-6)[0], E.h[1]]] : []).sort((a, b) => a[0] - b[0]);
    if (d.mixed) o.mixed = d.mixed.map(duo);
    if (d.joker) { const [a, b] = duo([d.joker.u0, d.joker.u1]); o.joker = Object.assign({}, d.joker, { u0: a, u1: b }); }
    for (const k of ['pr', 'niveaux', 'hp', 'hl']) if (d[k]) o[k] = garde(d[k], rep);
    const J = (i, f) => conv(i, f)[0];
    if (d.mx) o.mx = [J(d.mx[0], 0), J(d.mx[1], 1)]; if (d.jk) o.jk = [J(d.jk[0], 0.5), d.jk[1], d.jk[2]];
    if (d.tunnels) o.tunnels = d.tunnels.map(([i, a, b]) => [J(i, 0.5), a, b]);
    if (d.gorge) o.gorge = Object.assign({}, d.gorge, { seg: J(d.gorge.seg, 0.5) }); if (typeof d.sea === 'number') o.sea = J(d.sea, 0.5);
    if (d.rails && d.rails.zones) o.rails = Object.assign({}, d.rails, { zones: garde(d.rails.zones, ([a, b, ...r]) => { const p = conv(a, 0.5), q = conv(b, 0.5); return p[2] || q[2] ? [p[0], q[0], ...r] : null; }) });
    o.conv = conv; o.len = T1; o.tourK = E.k; o.lapEst = (d.lapEst || 40) * E.k; return o;
  }

  const faire = (id, lieu, v, tr) => () => {
    if (memo.has(id)) return memo.get(id); let d = TRACKS[lieu]; const V = VER[v] || {}, nom = d.name; if (tr) d = Object.assign({}, d, tracer(d, TRACES[lieu].v[tr]));
    const o = Object.assign({}, d, V.rev ? envers(d) : null, { id, lieuId: lieu, ver: v, trace: tr, rev: !!V.rev, flip: !!V.flip });
    Object.defineProperty(o, 'name', { configurable: true, enumerable: true, get: () => [nom, TRAP[tr], PETIT[v]].filter(Boolean).map((x) => T(x)).join(' · ') });
    memo.set(id, o); return o;
  };
  /* une entrée par circuit du jeu et par version ; celles qui n'ont pas de sens ne sont pas proposées (why), mais un lien ou un replay les lit toujours */
  for (const lieu of Object.keys(TRACKS)) if (!TRACKS[lieu].user) for (const tr of [''].concat(TRACES[lieu] ? Object.keys(TRACES[lieu].v) : [])) for (const v of ['', 'inv', 'mir', 'invmir']) {
    const id = [lieu, tr, v].filter(Boolean).join('_'); if (id !== lieu) Object.defineProperty(TRACKS, id, { enumerable: false, configurable: true, get: faire(id, lieu, v, tr) });
  }

  /* la même boucle dans les deux sens (ovale régulier) : à l'envers et miroir donnent la même piste, une seule des deux est proposée */
  const sym = new Map(), pareil = (lieu) => { if (!sym.has(lieu)) { const s = TRACKS[lieu].segs, n = s.length, l = (q) => (q[0] === 'S' ? 'S' + q[1].toFixed(1) : 'A' + q[1].toFixed(1) + '/' + q[2].toFixed(1) + '/' + (q[3] || 0)); sym.set(lieu, s.every((q, i) => l(q) === l(s[i ? n - i : 0]))); } return sym.get(lieu); };
  const meta = () => (typeof Game !== 'undefined' && Game.root ? Game.root.meta : null), gagne = (lieu) => { const m = meta(); return !!(m && m.mir && m.mir[lieu]); };
  const WHY = { mir: 'Gagne une course ici pour l\'ouvrir' };

  /* versions d'un circuit : [{ id, name, short, locked, why }], la normale d'abord ; une seule : rien à choisir */
  function list(t, cat, tr) {
    const lieu = base(t), d = lieu && TRACKS[lieu], L = [{ id: '', name: T(NOM['']), short: T('Normal'), locked: false, why: '' }]; if (!d || d.user) return L;
    const ok = gagne(lieu), add = (id, locked) => L.push({ id, name: T(NOM[id]), short: T(id === 'invmir' ? 'Les deux' : NOM[id]), locked, why: locked ? T(WHY.mir) : '' });
    add('inv', false); if (!pareil(tr && own(lieu + '_' + tr) ? lieu + '_' + tr : lieu)) { add('mir', !ok); add('invmir', !ok); } return L;
  }
  /* tracés d'un circuit, celui d'origine d'abord */
  function traces(t) { const lieu = base(t), E = own(lieu) && TRACES[lieu]; return [{ id: '', name: T('D\'origine'), short: T('D\'origine'), locked: false, why: '' }].concat(E ? Object.keys(TRA).filter((k) => E.v[k]).map((k) => ({ id: k, name: T(TRA[k]), short: T(TRAC[k]), locked: false, why: '', len: E.v[k].m })) : []); }
  /* réglages d'une course → circuit à charger (tracé et sens ; celui d'origine si la version n'existe pas ou n'est pas encore gagnée) */
  function key(q) {
    const lieu = base(q && q.track) || (q && q.track), tr = q && q.trace && own(lieu + '_' + q.trace) && TRA[q.trace] ? q.trace : '', v = q && q.ver, b = tr ? lieu + '_' + tr : lieu;
    return v && own(b + '_' + v) && list(lieu, null, tr).some((x) => x.id === v && !x.locked) ? b + '_' + v : b;
  }
  /* une victoire ouvre le miroir de ce circuit ; renvoie vrai la première fois */
  function victoire(t) { const lieu = base(t), d = lieu && TRACKS[lieu], m = meta(), id = typeof t === 'string' ? t : t.id; if (!d || d.user || !m || pareil(TRACKS[id].trace ? lieu + '_' + TRACKS[id].trace : lieu) || gagne(lieu)) return false; (m.mir = m.mir || {})[lieu] = 1; return true; }

  /* ---------- pour le décor : repères du circuit d'origine → ceux de la version en cours ---------- */
  const ici = (k, f) => { const d = Track.def, c = d.conv ? d.conv(k, f) : [k, f]; return d.rev ? [c[0] ? d.segs.length - c[0] : 0, 1 - c[1]] : c; }, seg = (k) => ici(k, 0.5)[0];
  const S = (k, f) => { const [i, g] = ici(k, f); return segS(Track.def, i, g); };
  const _f = {}, pt = (x, z) => {          // les boucles sont recentrées sur leur boîte (03-track.js) : en miroir la symétrie est exacte ; un autre tracé se recale sur la ligne d'arrivée
    const d = Track.def; if (!d || !d.trace) return d && d.rev ? [-x, z] : [x, z]; const f0 = TRACES[d.lieuId].f0, k = d.rev ? -1 : 1; Track.frame(0, _f); return [_f.x + k * (x - f0[0] + (d.ecart || 0)), _f.z + z - f0[1]];
  };
  return { list, traces, key, base, victoire, gagne, pareil, envers, seg, S, pt, VER, IDS: ['', 'inv', 'mir', 'invmir'], TRA, vif: () => null, surfaces: () => [] };
})();
