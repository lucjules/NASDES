'use strict';
/* =====================================================================
   15zy. L'EMBRANCHEMENT COMPLET (plan 2027, lot 10 ; plan 02-histoire.md §6)
   - Après le championnat national (S3) : deux invitations par message, Inès Rocher (essai de monoplace à Vallon) et
     Marcel Aubry (soirée de Legends à Vieux béton). Le joueur choisit l'ordre des deux séances, ou n'en vit qu'une.
       · Vallon : Formule régionale, seul en piste, 9 tours dont 8 lancés ; Inès et Sam à la radio ; à l'arrivée, le
         meilleur tour, le temps trouvé entre le premier tour lancé et le meilleur, et l'écart moyen entre les tours.
       · Vieux béton : Legends, 16 voitures, de nuit, 12 tours, départ en 13e position ; Marcel à la radio (le spotter de
         l'ovale, 14b-audio2.js, parle pendant la course) ; à l'arrivée, places perdues au premier tour, places reprises.
   - La tendance (plan §6.5), invisible : des signaux pèsent vers l'ovale (o) ou la vitesse (v) pendant l'acte 1
     (dépassements dans un groupe de 3 voitures ou plus, contacts légers sans abandon, régularité au tour, essais libres
     facultatifs roulés, quelques réponses dans les scènes) puis dans les séances (ordre choisi, résultats).
     Elle ne choisit jamais : elle colore une réplique d'Odile au gala et pèse sur la première offre de la voie choisie
     (budget +5 % si elle va dans le même sens ; sinon Claire signale qu'une équipe de l'autre bord s'est renseignée).
   - Le gala, puis la question d'Odile : version indirecte par défaut, version directe par le réglage développeur
     « Question du gala » (Réglages > Général, visible avec ?debug=1). Puis la confirmation : « Oui » ou « Je réfléchis »
     (l'histoire attend à la question). L'histoire telle qu'elle était juste avant la question est gardée (st.fork) :
     pendant la première saison de la voie, la carte de l'histoire propose d'y revenir.
   - Le réveil de Téo (plan §6.8), trois jours après : un message selon la relation. Écart assumé avec le plan : Téo
     choisit toujours la vitesse (son père l'y pousse dès l'acte 1, et la voie Vitesse du lot 9 en fait le rival du Grand
     Prix). Si tu choisis l'ovale, il part à l'opposé, comme le plan le veut ; si tu choisis la vitesse, il te suit, et le
     duel pour le titre (plan §7.2) a lieu.
   ===================================================================== */

/* ---------- étapes ---------- */
HIST_SEASONS.s3.next = 'inv';
HIST_ORDER.splice(HIST_ORDER.indexOf('gala'), 0, 'inv');
HIST_STAGES.inv = HT('Les deux invitations', 'The two invitations');
const HIST_SESSIONS = {
  val: { k: 4, pre: 'ses_val_a', post: 'ses_val_b', flag: 'ses_val' },
  vb: { k: 5, pre: 'ses_vb_a', post: 'ses_vb_b', flag: 'ses_vb' }
};
const histSesSort = (o) => Object.fromEntries(Object.keys(HIST_SES).filter((k) => typeof o[k] === 'number').map((k) => [k, clamp(o[k], HIST_SES[k][0], HIST_SES[k][1])]));          // même ordre et mêmes bornes qu'au chargement (15zq : histSan)
const histInvQueue = (st) => (st.flags.inv_v1 ? ['val', 'vb'] : st.flags.inv_o1 ? ['vb', 'val'] : st.flags.inv_v ? ['val'] : st.flags.inv_o ? ['vb'] : []);

/* ---------- la tendance ---------- */
Hist.tend = function (st) { const t = st.tend || { o: 0, v: 0 }, d = (t.o || 0) - (t.v || 0); return { o: t.o || 0, v: t.v || 0, lean: d >= 4 ? 'O' : d <= -4 ? 'V' : '' }; };
/* réponses de l'acte 1 qui comptent (scène, numéro de la réponse, sens) */
for (const [sid, i, k] of [['s1_dinner', 1, 'tv'], ['s3_new', 0, 'tv'], ['s3_new', 1, 'to'], ['s3_help', 1, 'to']]) {
  const s = HIST_SCENES.find((x) => x.id === sid), c = s && s.cards.find((x) => x.ask), a = c && c.ask[i];
  if (a) a.fx = Object.assign({}, a.fx, { [k]: 1 });
}

/* ---------- les deux séances : courses spéciales (comme le prologue et les finales des voies) ---------- */
HIST_PRO[4] = {
  kind: 'session', t: HT('Essai à Vallon · Formule régionale', 'Vallon trial · Regional formula'), track: 'vallon', laps: 9, sec: 480, field: 1, sky: 'day', skill: 55, disc: 'freg',
  radio: [
    { lap: 2, w: 'ines', t: HT('Tour lancé. À partir de maintenant, tout compte.', 'Flying lap. From now on, everything counts.') },
    { lap: 3, w: 'ines', t: HT('Plus tard au freinage. Non, tu fermes trop vite.', 'Brake later. No, you\'re turning in too early.') },
    { lap: 5, w: 'sam', t: HT('Les pneus sont à température. Tu peux attaquer.', 'The tyres are up to temperature. You can push.') },
    { lap: 7, w: 'ines', t: HT('Même tour, encore. C\'est la régularité que je regarde.', 'Same lap, again. Consistency is what I\'m looking at.') },
    { last: 1, w: 'ines', t: HT('Dernier tour lancé. Fais-le comme le précédent.', 'Last flying lap. Make it like the one before.') }
  ],
  setup(Gm, st, p) { Rules.regrid(Gm, [p]); Gm.updateRanking(); Gm._ses = { k: 4, laps: [], start: 1, l1: 0 }; },
  result(st, r) {
    const L = (r.laps || []).filter((t) => isFinite(t) && t > 0), ses = st.ses || (st.ses = {}), rng = Hist.auto || Math.random;
    let vb, vg, vs, n;
    if (L.length >= 2) {
      vb = Math.min(...L); vg = Math.max(0, L[0] - vb); n = L.length;
      const m = L.reduce((a, b) => a + b, 0) / n; vs = Math.sqrt(L.reduce((a, b) => a + (b - m) * (b - m), 0) / n);
    } else if (!r.laps) { vb = 52 + 3 * rng(); vg = 0.05 + 0.6 * rng(); vs = 0.15 + 1.1 * rng(); n = 8; }          // pilote simulé (banc) : pas de tours
    else { vb = L[0] || 0; vg = 0; vs = 0; n = L.length; }
    ses.vb = Math.round(vb * 100); ses.vg = Math.round(vg * 100); ses.vs = Math.round(vs * 100); ses.vn = n; st.ses = histSesSort(ses);
    if (st.flags.ses_val) return;          // « RECOMMENCER » : les chiffres changent, la tendance ne compte qu'une fois
    st.flags.ses_val = 1;
    if (n >= 6 && vs <= 0.5) Hist.applyFx(st, { tv: 1 });          // régulier
    if (vg >= 0.3) Hist.applyFx(st, { tv: 1 });                     // a cherché, et trouvé, seul
  }
};
HIST_PRO[5] = {
  kind: 'session', t: HT('Soirée à Vieux béton · Legends', 'Night at Old Concrete · Legends'), track: 'oldcon', laps: 12, sec: 420, field: 16, sky: 'night', skill: 50, disc: 'legends',
  radio: [
    { lap: 1, w: 'marcel', t: HT('Libre à l\'intérieur… ne ferme pas la porte… voiture à l\'extérieur.', 'Clear inside… don\'t close the door… car outside.') },
    { lap: 3, w: 'marcel', t: HT('Le pare-chocs sert à pousser, pas à démolir.', 'The bumper is for nudging, not wrecking.') },
    { lap: 6, w: 'marcel', t: HT('Mi-course. Regarde la poussière : là où elle est grise, ça glisse.', 'Halfway. Watch the dust: where it\'s grey, it\'s slippery.') },
    { last: 1, w: 'marcel', t: HT('Dernier tour. Personne ne t\'attendra.', 'Last lap. Nobody will wait for you.') }
  ],
  setup(Gm, st, p) {
    const rest = Gm.cars.filter((c) => c !== p && !c.absent);
    for (const c of rest) if (c.ai) c.ai.skill = 0.42 + 0.3 * Career.skillOf(5, c.id);
    Rules.regrid(Gm, rest.slice(0, 12).concat([p], rest.slice(12))); Gm.updateRanking(); Gm._ses = { k: 5, laps: [], start: p.rank, l1: 0 };
  },
  result(st, r) {
    const ses = st.ses || (st.ses = {}), rng = Hist.auto || Math.random, sim = r.start == null;
    const start = sim ? 13 : r.start, fin = r.out ? 0 : r.rank || 0, l1 = sim ? clamp(start + Math.round((rng() - 0.4) * 6), 1, 16) : r.l1 || start;
    ses.os = start; ses.of = fin; ses.ol = Math.max(0, l1 - start); ses.og = fin ? l1 - fin : 0; st.ses = histSesSort(ses);
    if (st.flags.ses_vb) return;
    st.flags.ses_vb = 1;
    if (fin) Hist.applyFx(st, { to: 1 });                 // l'objectif : finir
    if (ses.og >= 3) Hist.applyFx(st, { to: 1 });         // a remonté le peloton
  }
};
/* données de la séance en cours : tours lancés (Vallon), place à la fin du premier tour (Vieux béton) */
{
  const G = Game;
  const ses = (Gm) => { const sp = Gm.special; return sp && sp.id === 'hist' && HIST_PRO[sp.idx] && HIST_PRO[sp.idx].kind === 'session' ? Gm._ses : null; };
  const opl = G.onPlayerLap;
  G.onPlayerLap = function (idx, lapTime, rank) { const S = ses(this); if (S) { if (idx === 1) S.l1 = rank; if (idx >= 2 && S.k === 4) S.laps.push(lapTime); } return opl.apply(this, arguments); };
  const pr = Hist.proResult;
  Hist.proResult = function (st, k, res) {
    const D = HIST_PRO[k], S = Game._ses;
    if (D && D.kind === 'session' && S && S.k === k && Game.special && Game.special.idx === k) { res = Object.assign({}, res, { laps: S.laps.slice(), start: S.start, l1: S.l1 || S.start }); Game._ses = null; }
    return pr.call(this, st, k, res);
  };
  /* écran d'arrivée d'une séance : ce que la séance mesure (pas de victoire à aller chercher) */
  const drr = G.drawResults;
  G.drawResults = function () {
    drr.call(this); const r = this.report, x = r && r.special && r.special.hist, D = x && HIST_PRO[x.k], rg0 = $('resGains');
    if (!D || D.kind !== 'session') { if (rg0) for (const el of rg0.children) el.style.display = ''; return; }          // ce qu'une séance a masqué revient pour les autres courses
    const st = Hist.get(this.special && this.special.sid), s = (st && st.ses) || {}, g = (a, b) => '<div class="g"><span>' + a + '</span><em>' + b + '</em></div>';
    let h = '<div class="g"><span>' + T(D.t) + '</span><em></em></div>';
    if (x.k === 4) h += g(T('Meilleur tour'), s.vb ? fmtTime(s.vb / 100) : '—') + g(T('Trouvé depuis le premier tour lancé'), secTxt(s.vg)) + g(T('Écart moyen entre les tours'), secTxt(s.vs)) + '<div class="note">' + T('Ni classement ni points : Inès regarde le chrono et la régularité.') + '</div>';
    else h += g(T('Départ · arrivée'), ord(s.os || 13) + ' · ' + (s.of ? ord(s.of) : T('abandon'))) + g(T('Places perdues au premier tour'), String(s.ol || 0)) + g(T('Places reprises ensuite'), String(Math.max(0, s.og || 0))) + '<div class="note">' + T('L\'objectif était de finir. Le reste, c\'est pour Marcel.') + '</div>';
    const rg = $('resGains'), b = rg && rg.querySelector('.hx'); if (b && b._h2 !== h) { b._h2 = h; b.innerHTML = h; }
    if (rg) for (const el of rg.children) if (el.tagName !== 'H3' && !el.classList.contains('hx')) el.style.display = 'none';          // ni médaille ni position : une séance ne se gagne pas
  };
}
const secTxt = (cs) => (cs == null ? '—' : I18N.lang === 'en' ? (cs / 100).toFixed(2) + ' s' : (cs / 100).toFixed(2).replace('.', ',') + ' s');
/* textes des scènes : chiffres des séances */
{
  const hp = Hist.params;
  Hist.params = function (st) {
    const o = hp.apply(this, arguments), s = st.ses || {}, pl = (n) => (n === 1 ? T('une place') : T('{n} places', { n }));
    return Object.assign(o, { vgain: secTxt(s.vg || 0), vsd: secTxt(s.vs || 0), vbest: s.vb ? fmtTime(s.vb / 100) : '—', olost: pl(s.ol || 0), ogain: pl(Math.max(0, s.og || 0)), ofin: s.of ? ord(s.of) : '—' });
  };
}

/* ---------- la tendance pendant l'acte 1 : mesurée en course, sans rien afficher ---------- */
{
  const G = Game;
  const act1 = (Gm) => { if (Gm.mode !== 'career' || Gm.special || Gm.practice) return null; const st = Hist.ofCareer(Gm.career), S = st && Hist.season(Gm.career); return st && S && !S.path ? st : null; };
  const sr = G.startRace;
  G.startRace = function () { const r = sr.apply(this, arguments); this._td = act1(this) ? { pack: 0, light: 0, laps: [] } : null; return r; };
  const dp = G.detectPasses;
  G.detectPasses = function () {
    const n0 = this.passes, r = dp.apply(this, arguments), T0 = this._td; if (!T0 || this.passes <= n0) return r;
    const p = this.player; let k = 0; for (const c of this.cars) if (c !== p && !c.gone && !c.out && !c.absent && Math.abs(c.dist - p.dist) < 30) k++;
    if (k >= 2) T0.pack += this.passes - n0;          // dépassement dans un groupe de 3 voitures ou plus
    return r;
  };
  const pi = G.processImpacts;
  G.processImpacts = function () {          // contact léger : un choc entre voitures sous 4 m/s ; un même contact sur plusieurs images ne compte qu'une fois (1 s)
    const T0 = this._td, p = this.player;
    if (T0 && this.time - (T0.lt || -9) > 1) for (const ev of Impacts) if (ev.b && (ev.a === p || ev.b === p) && ev.vn < 4) { T0.light++; T0.lt = this.time; break; }
    return pi.apply(this, arguments);
  };
  const opl = G.onPlayerLap;
  G.onPlayerLap = function (idx, lapTime) { const T0 = this._td; if (T0 && idx >= 2 && this.race.flag === 'green' && !this.player.pit && isFinite(lapTime)) T0.laps.push(lapTime); return opl.apply(this, arguments); };
  const sp = G.startPractice;
  if (sp) G.startPractice = function () {          // essais libres facultatifs roulés (une fois par manche)
    const st = act1(this); if (st && this._tdPr !== this.career.id + ':' + this.career.round) { this._tdPr = this.career.id + ':' + this.career.round; Hist.applyFx(st, { tv: 1 }); this.persist(); }
    return sp.apply(this, arguments);
  };
  const ar = Hist.afterRace;
  Hist.afterRace = function (cr, cs) {
    const x = ar.apply(this, arguments), st = Hist.ofCareer(cr), T0 = Game._td, S = Hist.season(cr);
    if (!st || !T0 || !S || S.path || Game.career !== cr) return x;
    const L = T0.laps, m = L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0, cv = L.length >= 3 && m > 0 ? Math.sqrt(L.reduce((a, b) => a + (b - m) * (b - m), 0) / L.length) / m : 1;
    const fx = { to: (T0.pack >= 2 ? 1 : 0) + (T0.light >= 3 && cs && cs.rank ? 1 : 0), tv: cv < 0.012 ? 1 : 0 };
    if (fx.to || fx.tv) Hist.applyFx(st, fx);
    Game._td = null;
    return x;
  };
}

/* ---------- les invitations et les séances ---------- */
{
  const G = Game;
  G.histInv = function (st) {
    st.stage = 'inv'; this.persist();
    if (!st.seen.inv) return this.histPlay(st, Hist.scene('inv'), () => { this.persist(); this.histInv(st); });
    const q = histInvQueue(st);
    for (const id of q) {
      const S = HIST_SESSIONS[id];
      if (!st.flags[S.flag]) { const go = () => this.histRace(st, S.k); return st.seen[S.pre] ? go() : this.histPlay(st, Hist.scene(S.pre), go); }
      if (!st.seen[S.post]) return this.histPlay(st, Hist.scene(S.post), () => { this.persist(); this.histInv(st); });
    }
    if (q.length === 2) Hist.award('h_two');
    st.stage = 'gala'; this.persist(); return this.histGala(st);
  };
  const ha = G.histAdvance;
  G.histAdvance = function (st, key) { if (key === 'inv') { st.stage = 'inv'; return this.histInv(st); } return ha.apply(this, arguments); };
  const cs = G.continueStory;
  G.continueStory = function (id) {
    const st = Hist.get(id); if (!st || st.stage !== 'inv') return cs.apply(this, arguments);
    st.played = Date.now(); this.root.meta.paint.num = st.num; this.applyPaint && this.applyPaint(); this.persist();
    return this.histInv(st);
  };

  /* ----- la question du gala, la confirmation, le point de reprise, le réveil de Téo ----- */
  const snapshot = (st) => { const f = JSON.parse(JSON.stringify(Object.assign({}, st, { fork: null }))); f.stage = 'fork'; f.path = ''; f.cid = ''; return f; };
  G.histFork = function (st) {
    const back = () => { if (this.mode === 'career') this.setMode('quick'); this.showStory(); };
    st.stage = 'fork';
    if (!st.path) st.fork = snapshot(st);          // point de reprise : juste avant la question
    this.persist();
    this.histPlay(st, Hist.scene('fork'), () => {
      const nx = st.path && HIST_PATHS[st.path];
      if (!nx) { this.persist(); return back(); }          // « Je réfléchis » : l'histoire attend à la question
      this.histPlay(st, Hist.scene('teo_wake'), () => { st.att = 0; this.persist(); this.histAdvance(st, nx); });
    });
  };
  G.histWait = G.histFork;
  /* revenir à la question (pendant la première saison de la voie) : la saison en cours est effacée */
  Hist.canRewind = (st) => !!(st && st.fork && st.path && HIST_PATHS[st.path] === st.stage);
  Hist.rewind = function (st) {
    if (!Hist.canRewind(st)) return false;
    const f = st.fork, cr = Hist.careerOf(st); if (cr) Save.deleteCareer(cr.id);
    const keep = { id: st.id, name: st.name, num: st.num, diff: st.diff, created: st.created };
    for (const k of Object.keys(st)) delete st[k];
    Object.assign(st, JSON.parse(JSON.stringify(f)), keep, { fork: f, played: Date.now(), cid: '', stage: 'fork', path: '' });
    return true;
  };
  const scd = G.storyCards;
  G.storyCards = function () {
    let h = scd.apply(this, arguments);
    for (const st of Hist.list()) if (Hist.canRewind(st)) h = h.replace('<div class="chip danger" data-sh="h:del:' + st.id + '"', '<div class="chip" data-sh="h:fork:' + st.id + '" role="button">' + T('Revenir à la question du gala') + '</div><div class="chip danger" data-sh="h:del:' + st.id + '"');
    return h;
  };
  const sa = G.storyAct;
  G.storyAct = function (k, el) {
    if (!k.startsWith('h:fork:')) return sa.apply(this, arguments);
    const st = Hist.get(k.slice(7)); if (!st) return;
    if (el._t && performance.now() - el._t < 3000) { if (Hist.rewind(st)) { this.persist(); this.toast(T('Retour à la question du gala'), 1600); this.continueStory(st.id); } return; }
    el._t = performance.now(); el.classList.add('ask'); this.toast(T('Toucher encore : la saison en cours sera effacée'), 2200);
    setTimeout(() => { if (el.isConnected) { el._t = 0; el.classList.remove('ask'); } }, 3000);
  };
  /* message de Téo dans la boîte du QG, à la première saison de la voie */
  const mk = Hist.makeCareer;
  Hist.makeCareer = function (st, key) {
    const c = mk.apply(this, arguments);
    if (st.path && HIST_PATHS[st.path] === key && typeof Career2 !== 'undefined') { const w = histTeoWake(st); Career2.mail(c, 'Téo Brandt', w[0], w[1]); }
    if (st.flags['tb_' + key]) c.money = Math.round(c.money * 1.05 / 50) * 50;          // la tendance va dans le sens de la voie : budget +5 %
    return c;
  };
  /* la tendance pèse sur la première offre de la voie choisie (jamais sur le choix) */
  const off = Hist.offers;
  Hist.offers = function (st, e) {
    const o = off.apply(this, arguments); if (!o || !st.path || e.key !== HIST_PATHS[st.path] || st.flags.tend_said) return o;
    const lean = Hist.tend(st).lean; if (!lean) return o;
    st.flags.tend_said = 1;
    if (lean === st.path) st.flags['tb_' + e.next] = 1;
    o.cards.splice(1, 0, { w: 'claire', t: T(lean === st.path ? HT('Les écuries ont vu comment tu cours, et ça leur plaît. Ça se voit dans les budgets : cinq pour cent de plus pour la saison prochaine.', 'The teams have seen how you race, and they like it. It shows in the budgets: five percent more for next season.') : HT('Une équipe de l\'autre bord a demandé de tes nouvelles. Je leur ai dit que tu avais déjà une équipe. Pour l\'instant.', 'A team from the other side asked about you. I told them you already have a team. For now.')) });
    return o;
  };
}
/* message de Téo selon la relation (plan §6.8) : [sujet, texte] */
function histTeoWake(st) {
  const O = st.path === 'O', resp = st.rel.teo >= 2 || (st.rel.teo >= 1 && st.rel.riv < 3), riv = !resp && st.rel.riv >= 3;
  if (O) return resp ? [HT('Monoplace', 'Single-seaters'), HT('Je pars en monoplace. On se recroisera, j\'espère.', 'I\'m going into single-seaters. We\'ll cross paths again, I hope.')]
    : riv ? [HT('La vitesse', 'Speed'), HT('Je prends la vitesse. Tu verras de quel côté on gagne.', 'I\'m taking speed. You\'ll see which side wins.')]
      : [HT('Monoplace', 'Single-seaters'), HT('Mon père m\'a trouvé un volant en monoplace. Bonne chance avec tes ovales. Vraiment.', 'My dad found me a single-seater drive. Good luck with your ovals. Really.')];
  return resp ? [HT('Monoplace aussi', 'Single-seaters too'), HT('Monoplace aussi ? Alors on court dans la même catégorie. Ça me fait plaisir, en vrai. Ne le répète à personne.', 'Single-seaters too? Then we\'re racing in the same category. I\'m glad, honestly. Don\'t tell anyone.')]
    : riv ? [HT('Toi aussi', 'You too'), HT('Toi aussi, la vitesse ? Alors on se retrouve en monoplace. Cette fois, il n\'y aura qu\'une première place.', 'You too, speed? Then we meet in single-seaters. This time there\'s only one first place.')]
      : [HT('Monoplace aussi', 'Single-seaters too'), HT('Mon père dit que c\'est une bonne nouvelle, qu\'on va se pousser l\'un l\'autre. Moi, je dis qu\'on verra.', 'My dad says it\'s good news, that we\'ll push each other. I say we\'ll see.')];
}

/* ---------- réglage développeur : la question du gala (indirecte par défaut, directe) ---------- */
SETTINGS.push({ key: 'galaQ', g: /[?&]debug=1/.test(location.search) ? 'gen' : 'dev', label: 'Question du gala (développeur)', hint: 'Histoire : la question d\'Odile au gala, indirecte (par défaut) ou directe', opts: ['Indirecte', 'Directe'] });
const histDirect = () => !!(Save.opt && Save.opt.galaQ);

/* ---------- scènes ---------- */
/* le gala : plus d'« À suivre » ; Marcel et Inès parlent des séances ; Odile prend le micro (la question suit, scène « fork ») */
{
  const g = HIST_SCENES.find((s) => s.id === 'gala');
  if (g) {
    g.cards = g.cards.filter((c) => !/^(Il va falloir choisir|À suivre)/.test(c.t || ''));
    const ti = g.cards.findIndex((c) => c.w === 'teo' && /^Où que tu ailles/.test(c.t || ''));          // Téo part toujours en monoplace (voir l'en-tête)
    if (ti >= 0) g.cards[ti] = Object.assign({}, g.cards[ti], { t: HT('Mon père a déjà choisi pour moi : les monoplaces. Toi, fais ce que tu veux. Mais si on se recroise, je ne ferai pas de cadeau.', 'My dad has already chosen for me: single-seaters. You do what you want. But if we meet again, I won\'t go easy on you.') });
    const mi = g.cards.findIndex((c) => c.w === 'marcel'), ii = g.cards.findIndex((c) => c.w === 'ines');
    if (mi >= 0) g.cards[mi] = Object.assign({}, g.cards[mi], { if: (st) => !st.flags.ses_vb });
    if (ii >= 0) g.cards[ii] = Object.assign({}, g.cards[ii], { if: (st) => !st.flags.ses_val });
    g.cards.splice(Math.max(mi, ii) + 1, 0,
      { if: (st) => !!st.flags.ses_vb, w: 'marcel', t: HT('Marcel lève son verre depuis le fond de la salle. Il a encore de la poussière de Vieux béton sous les ongles.', 'Marcel raises his glass from the back of the room. He still has Old Concrete dust under his nails.') },
      { if: (st) => !!st.flags.ses_val, w: 'ines', t: HT('Inès Rocher. J\'ai encore tes tours de Vallon sur mon ordinateur. Je les regarde le soir. C\'est un compliment.', 'Inès Rocher. I still have your Vallon laps on my laptop. I look at them in the evenings. That\'s a compliment.') },
      { t: HT('Odile se lève. Quelqu\'un lui tend le micro.', 'Odile stands up. Someone hands her the microphone.') });
  }
}
/* la question : remplace la version courte du lot 8 */
{
  const i = HIST_SCENES.findIndex((s) => s.id === 'fork'); if (i >= 0) HIST_SCENES.splice(i, 1);
  const confirm = (P) => [
    { w: 'odile', t: HT('C\'est ton dernier mot ? Ce n\'est pas un contrat à vie : si une équipe de l\'autre bord te veut un jour, elle saura te trouver. Mais on ne fait pas demi-tour pour rien.', 'Is that your final answer? It\'s not a lifetime contract: if a team from the other side wants you one day, they\'ll find you. But you don\'t turn back for nothing.') },
    { w: 'hero', ask: [
      P === 'O' ? { t: HT('Oui. L\'ovale.', 'Yes. Ovals.'), fx: { path: 'O', marcel: 1, join: 'aubry', flag: 'fork_ok' }, then: [
        { w: 'odile', t: HT('Bien. Marcel est un vieux grincheux. Tu vas l\'adorer.', 'Good. Marcel is an old grump. You\'ll love him.') },
        { w: 'marcel', at: 'garage', t: HT('Le garage ouvre à sept heures. Le café est mauvais, mais il est chaud.', 'The garage opens at seven. The coffee is bad, but it\'s hot.') }] }
        : { t: HT('Oui. La vitesse.', 'Yes. Speed.'), fx: { path: 'V', ines: 1, join: 'rocher', flag: 'fork_ok' }, then: [
          { w: 'odile', t: HT('Bien. Inès parle peu. Écoute-la quand même : chez elle, chaque mot sert.', 'Good. Inès doesn\'t say much. Listen anyway: with her, every word counts.') },
          { w: 'ines', at: 'paddock', t: HT('Lundi, à l\'atelier. On commence par le siège : il sera moulé sur toi. Le reste, on le règle au dixième.', 'Monday, at the workshop. We start with the seat: it gets moulded to you. The rest we tune to the tenth.') }] },
      { t: HT('Je réfléchis.', 'I\'m thinking it over.'), fx: { flag: 'fork_wait' }, then: [{ w: 'odile', t: HT('Prends ton temps. La question ne va pas s\'envoler. Quand tu sauras, reviens me voir.', 'Take your time. The question isn\'t going anywhere. When you know, come and see me.') }] }
    ] }
  ];
  HIST_SCENES.push(
    { id: 'fork', k: 'fork', on: 'go', at: 'gala', again: 1, cards: [
      { if: (st) => !st.flags.fork_in, fx: { flag: 'fork_in' }, t: HT('Odile monte sur la scène. Elle tient le micro comme une clé à bougie.', 'Odile climbs onto the stage. She holds the microphone like a spark-plug wrench.') },
      { if: (st) => !!st.flags.fork_in, at: 'tilleuls', t: HT('Quelques jours plus tard, à l\'atelier des Tilleuls. Odile n\'a pas reposé la question. Elle attend.', 'A few days later, at the Les Tilleuls workshop. Odile hasn\'t asked again. She\'s waiting.') },
      { if: (st) => Hist.tend(st).lean === 'O', w: 'odile', t: HT('Trois ans que je te regarde. Dans un peloton, tu ne recules jamais d\'un centimètre.', 'Three years I\'ve been watching you. In a pack, you never give up an inch.') },
      { if: (st) => Hist.tend(st).lean === 'V', w: 'odile', t: HT('Trois ans que je te regarde. Quand la piste est vide, tu refais le même tour au centimètre près.', 'Three years I\'ve been watching you. When the track is empty, you repeat the same lap to the inch.') },
      { if: (st) => !Hist.tend(st).lean, w: 'odile', t: HT('Trois ans que je te regarde, et je ne sais toujours pas ce que tu vas répondre. C\'est bon signe.', 'Three years I\'ve been watching you, and I still don\'t know what you\'ll answer. That\'s a good sign.') },
      { if: () => !histDirect(), w: 'odile', t: HT('Les gens diront que l\'un tourne en rond et que l\'autre va vite. Ils ont tort sur les deux. Alors dis-moi seulement : qu\'est-ce qui te donne des frissons ?', 'People will say one goes round in circles and the other goes fast. They\'re wrong about both. So just tell me: what gives you chills?') },
      { if: () => histDirect(), w: 'odile', t: HT('Question simple. Tu préfères aller en rond… ou aller vite ?', 'Simple question. Would you rather go round in circles… or go fast?') },
      { if: () => !histDirect(), w: 'hero', ask: [
        { t: HT('Roue contre roue, à vingt centimètres de trente pare-chocs.', 'Wheel to wheel, eight inches from thirty bumpers.'), then: confirm('O') },
        { t: HT('Le chrono, la limite, un virage que personne ne prend aussi vite.', 'The clock, the limit, a corner nobody takes as fast.'), then: confirm('V') }
      ] },
      { if: () => histDirect(), w: 'hero', ask: [
        { t: HT('En rond. Avec trente voitures autour.', 'Round in circles. With thirty cars around me.'), then: confirm('O') },
        { t: HT('Vite. Avec le chrono pour témoin.', 'Fast. With the clock as my witness.'), then: confirm('V') }
      ] }
    ] },
    /* les invitations (annoncées par les deux lettres de l'acte 1, scène s3_letters) et l'ordre des séances */
    { id: 'inv', k: 'inv', on: 'x', at: 'maison', cards: [
      { t: HT('Le mercredi après la finale. Les deux lettres sont toujours sur le frigo, sous un aimant. Le téléphone sonne deux fois en dix minutes.', 'The Wednesday after the final. The two letters are still on the fridge, under a magnet. The phone rings twice in ten minutes.') },
      { w: 'ines', t: HT('L\'essai à Vallon, c\'est jeudi ou samedi. Un pilote, un chrono, un ingénieur. Je ne promets rien. Si tu viens, viens pour apprendre.', 'The Vallon test is Thursday or Saturday. One driver, one stopwatch, one engineer. I promise nothing. If you come, come to learn.') },
      { w: 'marcel', t: HT('La soirée à Vieux béton, c\'est vendredi. Pas de chrono. Du bruit, de la poussière, seize voitures qui se touchent. Viens voir.', 'The Old Concrete night is Friday. No stopwatch. Noise, dust, sixteen cars rubbing. Come and see.') },
      { w: 'odile', t: HT('La finale est faite. Maintenant, les lettres. Rien ne t\'oblige à y aller ; si tu y vas, choisis l\'ordre. Le premier essai, on s\'en souvient toujours.', 'The final is done. Now, the letters. Nothing says you have to go; if you do, pick the order. You always remember the first test.') },
      { w: 'hero', ask: [
        { t: HT('Vallon jeudi, Vieux béton vendredi.', 'Vallon on Thursday, Old Concrete on Friday.'), fx: { flag: 'inv_v1', tv: 1 }, then: [{ w: 'odile', t: HT('Le chrono d\'abord, le bruit ensuite. Bonne idée.', 'The stopwatch first, the noise after. Good idea.') }] },
        { t: HT('Vieux béton vendredi, Vallon samedi.', 'Old Concrete on Friday, Vallon on Saturday.'), fx: { flag: 'inv_o1', to: 1 }, then: [{ w: 'odile', t: HT('La poussière d\'abord, le chrono ensuite. Pourquoi pas.', 'The dust first, the stopwatch after. Why not.') }] },
        { t: HT('Seulement Vallon.', 'Only Vallon.'), fx: { flag: 'inv_v', tv: 2 }, then: [{ w: 'odile', t: HT('Marcel ne t\'en voudra pas. Enfin, pas longtemps.', 'Marcel won\'t hold it against you. Well, not for long.') }] },
        { t: HT('Seulement Vieux béton.', 'Only Old Concrete.'), fx: { flag: 'inv_o', to: 2 }, then: [{ w: 'odile', t: HT('Inès ne dira rien. Elle notera, c\'est tout.', 'Inès won\'t say anything. She\'ll just take note.') }] }
      ] }
    ] },
    /* Vallon */
    { id: 'ses_val_a', k: 'inv', on: 'x', at: 'paddock', cards: [
      { t: HT('Vallon, au petit matin. Une monoplace bleue sous une tente, et personne d\'autre sur la piste.', 'Vallon, early morning. A blue single-seater under a tent, and nobody else on track.') },
      { w: 'ines', t: HT('Neuf tours. Le premier pour chauffer les pneus, les huit autres sont chronométrés. Je regarde ton meilleur tour, et l\'écart entre tes tours.', 'Nine laps. The first to warm the tyres, the other eight are timed. I look at your best lap, and the spread between your laps.') },
      { w: 'sam', t: HT('J\'ai demandé à venir. Les ailerons, c\'est simple : plus d\'appui, plus d\'adhérence en virage, moins de vitesse en ligne droite. Ici, on en met beaucoup.', 'I asked to come along. Wings are simple: more downforce, more grip in the corners, less speed on the straights. Here, we run a lot.') },
      { w: 'ines', t: HT('Pas de victoire à aller chercher. Personne à doubler. Juste toi et le chrono.', 'No win to chase. Nobody to pass. Just you and the clock.') }
    ] },
    { id: 'ses_val_b', k: 'inv', on: 'x', at: 'paddock', cards: [
      { t: HT('Inès regarde la télémétrie sur un ordinateur posé sur une caisse à outils.', 'Inès studies the telemetry on a laptop balanced on a toolbox.') },
      { if: (st) => (st.ses && st.ses.vg || 0) >= 30, w: 'ines', t: HT('Tu as trouvé {vgain} entre ton premier tour lancé et ton meilleur, sans personne pour te montrer. C\'est rare.', 'You found {vgain} between your first flying lap and your best, with nobody to show you. That\'s rare.') },
      { if: (st) => (st.ses && st.ses.vg || 0) < 30, w: 'ines', t: HT('Ton meilleur tour ressemble à ton premier. Tu n\'as pas encore trouvé où chercher. Ça viendra.', 'Your best lap looks like your first. You haven\'t found where to look yet. It will come.') },
      { if: (st) => (st.ses && st.ses.vs || 0) <= 50, w: 'ines', t: HT('Écart moyen entre tes tours : {vsd}. Pour un premier essai, c\'est très régulier.', 'Average spread between your laps: {vsd}. For a first test, that\'s very consistent.') },
      { if: (st) => (st.ses && st.ses.vs || 0) > 50, w: 'ines', t: HT('Écart moyen entre tes tours : {vsd}. Trop. Un tour rapide ne sert à rien s\'il reste unique.', 'Average spread between your laps: {vsd}. Too much. One fast lap is useless if it stays the only one.') },
      { w: 'ines', t: HT('Tu veux voir où tu as perdu du temps ?', 'Do you want to see where you lost time?') },
      { w: 'hero', ask: [
        { t: HT('Oui, montre-moi.', 'Yes, show me.'), fx: { ines: 1, tv: 1 }, then: [{ w: 'ines', t: HT('Là, à la sortie du virage lent : tu remets les gaz trop tôt, la voiture glisse, tu perds un dixième. Huit fois.', 'There, out of the slow corner: you get on the throttle too early, the car slides, you lose a tenth. Eight times.') }] },
        { t: HT('Non, je sais où.', 'No, I know where.'), fx: { flag: 'val_proud' }, then: [{ w: 'ines', t: HT('Alors tu le sauras aussi la prochaine fois. Je vérifierai.', 'Then you\'ll know next time too. I\'ll check.') }] }
      ] }
    ] },
    /* Vieux béton */
    { id: 'ses_vb_a', k: 'inv', on: 'x', at: 'ovale', cards: [
      { t: HT('Vieux béton, vendredi soir. Les projecteurs grésillent, les tribunes sentent la frite. Seize Legends au bout de la ligne droite.', 'Old Concrete, Friday night. The floodlights buzz, the stands smell of chips. Sixteen Legends at the end of the straight.') },
      { w: 'marcel', t: HT('Tu pars treizième. Pas de chrono ce soir. L\'objectif : finir. Si tu remontes, c\'est cadeau.', 'You start thirteenth. No stopwatch tonight. The target: finish. If you move up, that\'s a bonus.') },
      { w: 'marcel', t: HT('Je serai en haut de la tribune, à la radio. Je te dirai où sont les autres. Toi, tu écoutes et tu tournes à gauche.', 'I\'ll be at the top of the stand, on the radio. I\'ll tell you where the others are. You listen and turn left.') }
    ] },
    { id: 'ses_vb_b', k: 'inv', on: 'x', at: 'ovale', cards: [
      { t: HT('Marcel descend de la tribune, de la poussière sur les mains.', 'Marcel comes down from the stand, dust on his hands.') },
      { if: (st) => !!(st.ses && st.ses.of) && st.ses.ol >= 1 && st.ses.og >= 1, w: 'marcel', t: HT('Au premier tour, tu as perdu {olost}. Ensuite, tu as repris {ogain}. C\'est ça, l\'ovale : personne ne t\'attend.', 'On the first lap, you lost {olost}. Then you took back {ogain}. That\'s ovals: nobody waits for you.') },
      { if: (st) => !!(st.ses && st.ses.of) && !(st.ses.ol >= 1) && st.ses.og >= 1, w: 'marcel', t: HT('Tu as gagné {ogain} depuis le fond. Personne ne t\'a fait de cadeau, et tu n\'en as fait à personne.', 'You gained {ogain} from the back. Nobody gave you anything, and you gave nothing away.') },
      { if: (st) => !!(st.ses && st.ses.of) && !(st.ses.og >= 1), w: 'marcel', t: HT('Arrivée {ofin}. Ce soir, l\'objectif, c\'était de finir. L\'ovale, ça s\'apprend en tournant.', 'Finished {ofin}. Tonight the target was to finish. Ovals are learned by lapping them.') },
      { if: (st) => !(st.ses && st.ses.of), w: 'marcel', t: HT('Pas de drapeau à damier ce soir. Ça arrive à tout le monde, une fois. L\'important, c\'est de revenir.', 'No chequered flag tonight. It happens to everyone, once. What matters is coming back.') },
      { w: 'marcel', t: HT('Alors, ça t\'a plu ?', 'So, did you like it?') },
      { w: 'hero', ask: [
        { t: HT('J\'ai adoré. Le bruit, les coups, tout.', 'I loved it. The noise, the hits, all of it.'), fx: { to: 1, marcel: 1 }, then: [{ w: 'marcel', t: HT('Je m\'en doutais. Ça se voyait dans tes rétroviseurs.', 'I figured. It showed in your mirrors.') }] },
        { t: HT('C\'était dur. Je ne sais pas encore.', 'It was hard. I don\'t know yet.'), then: [{ w: 'marcel', t: HT('C\'est la bonne réponse. Ceux qui savent tout de suite, je m\'en méfie.', 'That\'s the right answer. The ones who know straight away, I don\'t trust.') }] }
      ] }
    ] },
    /* trois jours après : le message de Téo */
    { id: 'teo_wake', k: 'fork', on: 'x', at: 'maison', cards: [
      { t: HT('Trois jours plus tard, un message de Téo.', 'Three days later, a message from Téo.') },
      { w: 'teo', t: '{teowake}' },
      { if: (st) => st.path === 'O', w: 'odile', at: 'tilleuls', t: HT('Téo a pris l\'autre voie. Vous vous retrouverez : les bons pilotes finissent toujours par se croiser.', 'Téo took the other path. You\'ll meet again: good drivers always end up crossing paths.') },
      { if: (st) => st.path === 'V', w: 'odile', at: 'tilleuls', t: HT('Téo te suit. Ou c\'est toi qui le suis. Dans un an, on saura lequel des deux.', 'Téo is following you. Or you\'re following him. In a year, we\'ll know which.') }
    ] }
  );
}
/* le message de Téo dans la scène (selon la voie et la relation) */
{
  const hp = Hist.params;
  Hist.params = function (st) { const o = hp.apply(this, arguments); o.teowake = st.path ? T(histTeoWake(st)[1]) : ''; return o; };
}

/* textes d'écran (anglais : 00c-lang-en-2027.js) */
