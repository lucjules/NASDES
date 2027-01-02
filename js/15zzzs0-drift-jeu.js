'use strict';
/* =====================================================================
   9zzzr. LE DRIFT EN COURSE (grande refonte 2.6, docs/DRIFT.md) : formats, écran, leçon, duel, résultats
   La conduite et le barème des points sont dans 05cb-drift.js (Drift). Ici :
   - chaque voiture marque ses points (pas), le même barème pour tous ;
   - les formats de Course rapide : solo, côte à côte, duel (deux manches, rôles inversés), équipe (deux contre deux), parcours libre ;
   - la leçon : quatre gestes, montrés un par un au premier drift, puis plus jamais ;
   - l'écran : ton total, l'enchaînement en cours et l'angle (#driftHud), la consigne ou l'adversaire (#f2Hud, 15zzzs-fun2.js) ;
   - le duel de la carrière (tableau de 16, 15zze-weekend.js) lit g._driftRun, rempli à l'arrivée.
   ===================================================================== */
const DriftJeu = (() => {
  const OBJ = [40, 60, 75, 90], MED = ['Bronze', 'Argent', 'Or', 'Platine'], clamp01 = (x) => clamp(x, 0, 1);
  const medal = (n) => (n >= 90 ? 4 : n >= 75 ? 3 : n >= 60 ? 2 : n >= 40 ? 1 : 0);
  const on = (g) => Drift.isOn(g) && !g.netRun;          // en ligne : les points seulement, le salon garde ses règles
  const M = (g) => g.root.meta.dr || (g.root.meta.dr = { l: 0, c: 0, n: {} });
  const key = () => Track.id;          // le tracé vraiment couru (sens, variante)
  let S = null, series = null, seriesNext = false, specNext = null;
  const act = (g) => g.cars.filter((c) => !c.absent && !c.gone), rival = (g) => act(g).find((c) => c !== g.player) || null;

  /* ================= les points, à chaque pas de course ================= */
  function pas(g, dt) {
    const R = g.race; if (!Drift.isOn(g) || (R.state !== 'green' && R.state !== 'finished')) return;
    for (const c of g.cars) { if (c.absent || c.gone || c.net || c.finished || c.out) continue; Drift.tally(c, dt); c.driftPts = Drift.total(c); if (c === g.player) DriftScore.pts = c.driftPts; }
  }

  /* ================= départ ================= */
  /* rôles du duel : manche 1 tu mènes, manche 2 tu suis, belle : tu mènes */
  function roles(g) {
    const A = act(g), foe = rival(g); if (A.length !== 2 || !A.includes(g.player) || Drift.format(g) !== 'duel') return null;
    const leg = S.spec ? S.spec.leg : g.mode === 'career' ? (g.wkRun && g.wkRun.k === 'duels' && Weekend.on(g.career) ? Weekend.duel(g.career).leg || 0 : 0) : series ? series.runs.length : 0, me = leg % 2 === 0;
    return { leg, lead: me ? g.player : foe, chase: me ? foe : g.player, foe, spec: !!S.spec };
  }
  const pose = (c, s, lat, k) => { c.place(s, lat); c.dist = s; c.prevS = c.pj.s; c.rank = c.gpos = k; return { c, s, lat, k }; };
  function start(g) {
    S = { spec: specNext, roles: null, team: null, notes: null, counted: false, px: [0, 0, 0], cd: 0, pass: 0, end: 0, les: 0, lesT: 0, lesN: 0, best: 0, rec: 0, say: 0, crowd: 0 }; specNext = null; g._driftRun = null; DriftScore.pts = 0;
    if (!on(g)) return; for (const c of g.cars) c.capV = null;
    const A = act(g), p = g.player, f = Drift.format(g), s0 = Math.min(...A.map((c) => c.dist)), q = S.roles = roles(g); if (g.special || g.qm) return;
    if (q) {
      g.race.laps = S.spec ? 1 : Math.min(g.race.laps, 2); const lat = clamp(q.lead.pj.lat, -Track.HW + 2, Track.HW - 2);
      g.gridSlots = [pose(q.lead, s0, lat, 1), pose(q.chase, s0 - 9, lat, 2)];
      if (S.spec) { AI.make(p, g.rng, p.pj.lat, false); p.ai.skill = clamp(S.spec.skillA, 0.05, 0.98); p.ctrl = (c, dt) => AI.control(c, dt, g); if (q.foe.ai) q.foe.ai.skill = clamp(S.spec.skillB, 0.05, 0.98);
        g.toast('Spectateur : {a} contre {b}, manche {n} ({l} mène). Touche X pour passer', 4200, { a: S.spec.nameA, b: S.spec.nameB, n: S.spec.leg + 1, l: q.lead === p ? S.spec.nameA : S.spec.nameB }); }
      else g.toast(q.leg >= 2 ? 'LA BELLE : tu mènes, {f} te suit' : q.lead === p ? 'Manche {n} : tu mènes, {f} te suit. Marque le plus de points' : 'Manche {n} : suis {f} de tout près, chaque mètre gagné rapporte', 4200, { n: q.leg + 1, f: q.foe.name });          // traduit par toast()
    } else if (f === 'cote' || f === 'equipe') {
      const o = A.filter((c) => c !== p), x = Math.min(2.4, Track.HW * 0.4);
      if (f === 'equipe' && o.length === 3) { S.team = [[p, o[0]], [o[1], o[2]]]; g.gridSlots = [pose(p, s0, x, 1), pose(o[1], s0, -x, 2), pose(o[0], s0 - 9, x, 3), pose(o[2], s0 - 9, -x, 4)]; g.toast('Équipe : {n} roule avec toi, vos points s\'ajoutent', 4200, { n: o[0].name }); }
      else if (o.length === 1) { g.gridSlots = [pose(p, s0, x, 1), pose(o[0], s0, -x, 2)]; g.toast('Côte à côte : le plus de points gagne', 3600); }
    }
    g.startRank = p.rank; const m = M(g); S.les = Drift.seul(g) ? m.l : 4; if (S.les < 4) g.race.laps = Math.max(g.race.laps, 4);          // première fois : le temps d'apprendre
    S.rec = m.n[key()] | 0;
    if (S.les > 3 && f === 'solo') g.toast(S.rec ? 'Seul en piste. Ton record ici : {n}/100' : 'Seul en piste : vise la meilleure note des juges', 3600, { n: S.rec });
    else if (S.les > 3 && f === 'libre') g.toast('Parcours libre : roule tant que tu veux, pause pour arrêter', 3600);
  }

  /* ================= leçon : lancer, tenir, lâcher, enchaîner ================= */
  function consigne() {
    const I = Input.state, doigt = I.touch, n = S.les, a = doigt ? T('FREIN') : I.pad ? T('bouton B') : Input.keyLabel('hand');
    return n === 0 ? T(doigt ? '1/4 · Prends de la vitesse, tourne et touche {k}' : '1/4 · Prends de la vitesse, tourne et donne un coup de frein à main ({k})', { k: a }) : n === 1 ? T('2/4 · Garde le volant tourné et les gaz : tiens 2 secondes')
      : n === 2 ? T('3/4 · Lâche le volant : elle se remet droite toute seule') : T('4/4 · Enchaîne trois virages de suite : {n}/3', { n: clamp(S.lesN, 0, 3) });
  }
  function lecon(g, dt) {
    const c = g.player, D = Drift.etat(c), deg = D.deg, n = S.les; if (n > 3) return;
    let ok = false;
    if (n === 0) ok = !!c.sd && deg > 18; else if (n === 1) { S.lesT = D.calm === 0 && deg > 14 ? S.lesT + dt : 0; ok = S.lesT > 2; }
    else if (n === 2) { if (deg > 16) S.lesT = 1; ok = S.lesT === 1 && deg < 5 && Math.abs(c.pj.lat) < Track.HW + 1; } else { S.lesN = D.run > 0 ? D.mul : 0; ok = D.mul >= 3; }
    if (!ok) return;
    S.les++; S.lesT = 0; const m = M(g); m.l = Math.max(m.l, S.les); g.persist(); Sound.chime();
    if (S.les > 3) { g.toast(T('BRAVO ! Tu sais drifter : plus d\'angle, plus près des murs, et les points montent'), 5200); if (typeof Foule !== 'undefined' && Foule.evt) Foule.evt(g, c.pj.s, 1, 5); }
  }

  /* ================= duel : la voiture qui suit ================= */
  /* qualité de la poursuite (0 à 1) : 3 à 11 m derrière, le même angle, la même ligne ; rien devant, loin, ou si le meneur ne glisse pas */
  function proxQ(lead, chase) {
    const dist = Math.hypot(lead.x - chase.x, lead.z - chase.z), gapS = Track.wrapDelta(lead.pj.s, chase.pj.s), ld = Math.abs(Drift.angle(lead)), cd = Math.abs(Drift.angle(chase)), lv = Math.hypot(lead.vx, lead.vz), leadSlide = ld >= 14 && ld < 85 && lv >= 8;
    if (gapS < -2 || gapS > 45 || !leadSlide) return { q: 0, dist, gapS, leadSlide };
    const dq = dist < 3 ? 0.4 * dist / 3 : dist <= 11 ? 1 : clamp01(1 - (dist - 11) / 19), aq = clamp01(1 - Math.abs(ld - cd) / 55) * clamp01((cd - 8) / 14), lq = clamp01(1 - Math.abs(lead.pj.lat - chase.pj.lat) / Math.max(2, Track.HW * 1.1));
    return { q: dq * (0.35 + 0.65 * aq) * (0.5 + 0.5 * lq), dist, gapS, leadSlide };
  }
  function duel(g, dt) {
    const q = S.roles, c = q.chase, l = q.lead, D = Drift.etat(c), x = S.prox = proxQ(l, c); S.cd = Math.max(0, S.cd - dt);
    if (x.leadSlide) { S.px[0] += dt; S.px[1] += dt * x.q; }
    if (x.q > 0.1 && D.calm === 0) { Drift.bonus(c, dt * 90 * x.q); S.px[2] = x.q > 0.6 ? S.px[2] + dt : 0; if (S.px[2] > 1) { S.px[2] = -4; Drift.bonus(c, 0, 'mur', T('TOUT PRÈS')); } }
    S.pass = x.gapS < -5 && Math.hypot(l.vx, l.vz) > 8 ? S.pass + dt : 0;
    const hit = x.dist < 4.7 && Math.max(c.impact || 0, l.impact || 0) > 2.5; if (S.cd || !(hit || S.pass > 1)) return;
    S.cd = 3; S.pass = 0; Drift.faute(D, hit ? 'CONTACT' : 'DÉPASSEMENT');
  }
  /* adversaire : le meneur tient un rythme que l'on peut suivre ; celui qui suit garde la ligne du meneur, sans jamais le dépasser */
  function pilote(car, dt, g) {
    const q = S && S.roles; if (!q || !on(g) || g.race.state !== 'green' || !car.ai || (car === g.player && !q.spec) || q.lead.gone || q.chase.gone) return;
    if (car === q.lead) { car.capV = 24 + (car.ai.skill || 0.5) * 8; return; }
    if (car !== q.chase) return;
    const lead = q.lead, gap = Track.wrapDelta(lead.pj.s, car.pj.s), dist = Math.hypot(lead.x - car.x, lead.z - car.z), v = Math.hypot(car.vx, car.vz), lv = Math.hypot(lead.vx, lead.vz);
    car.ai.cool = Math.max(car.ai.cool || 0, 2); if (car.ai.mode === 'pass') { car.ai.mode = 'follow'; car.ai.passTarget = null; }
    car.ai.noLine = gap <= 16; car.ai.wob = 0; car.ai.baseLat = clamp(lead.pj.lat, -Track.HW + 1.5, Track.HW - 1.5);          // près : la ligne du meneur ; lâché : la ligne de course pour revenir
    if (gap < -2) { car.thr = 0; car.brk = v > 6 ? 0.4 : 0; car.capV = Math.max(8, lv - 3); return; }          // devant le meneur : on rend la place
    car.thr = Math.min(car.thr, gap > 10 ? 1 : gap > 7 ? 0.85 : gap > 4.5 ? 0.5 : 0.15);
    if ((dist < 5 && v > lv + 3) || gap < 2) car.brk = Math.max(car.brk, 0.55);
    if (v > lv + 5 && gap < 14) { car.thr = 0; car.brk = Math.max(car.brk, 0.45); }
    car.capV = gap < 70 ? Math.max(14, lv + clamp((gap - 7) * 0.9, 0, 24)) : 56;
    car.ai.lapK = gap > 24 ? 1.22 : gap > 14 ? 1.16 : gap > 9 ? 1.10 : 1.04;
  }

  /* ================= écran ================= */
  const somme = (L) => L.reduce((a, c) => a + (c.driftPts || 0), 0);
  function tick(g, dt, setHud) {
    const R = g.race, p = g.player; if (R.state !== 'green') return; if (S.roles) duel(g, dt); else if (!p.finished) lecon(g, dt);
    const D = Drift.etat(p); if (S.roles && !p.finished && !p.out) {
      S.end = S.roles.lead.finished || S.roles.chase.finished ? S.end + dt : 0;
      if (S.end > (S.spec ? 8 : 25) || g.time - R.greenTime > R.laps * Track.total / 10 + 90) { p.finished = true; p.finishPos = 2; p.finishTime = g.time - R.greenTime; g.toast(T('Manche terminée : les juges ont noté'), 3000); g.onPlayerFinish(); return; }
    }
    S.crowd = Math.max(0, S.crowd - dt); if (D.best > S.best) { S.best = D.best; if (D.best > 700 && !S.crowd) { S.crowd = 12; if (typeof Foule !== 'undefined' && Foule.evt) Foule.evt(g, p.pj.s, 0.95, 4.5); } const m = M(g); if (!S.spec && !p.ai && D.best > m.c) { if (m.c > 200 && D.best > 300) g.detail(T('Ton meilleur enchaînement : {n}', { n: fmtInt(D.best) }), 2000); m.c = D.best; g.persist(); } }
    if ((S.say -= dt) > 0) return; S.say = 0.15; const n = Drift.note(p), f = Drift.format(g), q = S.roles;
    if (S.les < 4) return setHud(consigne(), 2);
    if (q && q.spec) return setHud(T('SPECTATEUR') + ' · ' + S.spec.nameA + ' ' + n + ' – ' + Drift.note(q.foe) + ' ' + S.spec.nameB + ' · ' + T('X : passer'), S.prox.q > 0.72);
    if (q) return setHud(T(q.lead === p ? 'TU MÈNES' : 'TU SUIS') + ' · ' + T('NOTE {n}/100', { n }) + ' · ' + T('à {d} m', { d: Math.round(S.prox.dist) }), S.prox.q > 0.72);
    if (S.team) return setHud(T('TON ÉQUIPE {a} – {b}', { a: fmtInt(somme(S.team[0])), b: fmtInt(somme(S.team[1])) }), somme(S.team[0]) > somme(S.team[1]));
    if (f === 'libre') return setHud(T('Meilleur enchaînement {n}', { n: fmtInt(D.best) }), false);
    const k = medal(n); setHud(T('NOTE {n}/100', { n }) + (f === 'solo' && k < 4 ? ' · ' + T('{m} à {n}', { m: T(MED[k]), n: OBJ[k] }) : ''), k >= 3);
  }
  /* le compteur : total, enchaînement (points et multiplicateur), ce qui vient de se passer, aiguille de l'angle */
  function compteur(g) {
    const el = $('driftHud'), p = g.player; if (!el || el.hidden) return; const D = Drift.etat(p); if (!el._in) { el._in = true; el.innerHTML = '<b></b><span></span><i><u></u></i><em></em>'; }
    const [b, s, i, e] = el.children, set = (x, v) => { if (x._v !== v) { x._v = v; x.textContent = v; } };
    set(b, fmtInt(Drift.total(p)) + ' ' + T('pts')); set(s, D.run > 1 ? fmtInt(Math.round(D.run)) + (D.mul > 1 ? ' ×' + D.mul : '') : ''); set(e, D.labT > 0 ? D.lab : '');
    const ang = clamp(Drift.angle(p), -75, 75), q = Drift.qA(Math.abs(ang)), cls = (D.calm === 0 ? 'hot' : '') + (q >= 1 ? ' bon' : '') + (D.labT > 0 ? ' l' + D.labK : ''); if (el.className !== cls) el.className = cls;
    i.firstChild.style.transform = 'translateX(' + (-ang / 75 * 46).toFixed(1) + 'px)';
  }

  /* ================= arrivée et résultats ================= */
  function finish(g) {
    if (!S || !on(g) || S.notes) return; S.notes = new Map(); const p = g.player, q = S.roles;
    for (const c of act(g)) S.notes.set(c, c.out && !(S.spec && c === p) ? 0 : Drift.note(c));          // abandon : zéro (sauf une manche regardée)
    const px = Math.round(100 * (S.px[0] > 3 ? S.px[1] / S.px[0] : 0));
    if (q) g._driftRun = { leg: q.leg, spec: !!q.spec, me: S.notes.get(p) || 0, foe: S.notes.get(q.foe) || 0, meProx: q.chase === p ? px : 0, foeProx: q.chase === p ? 0 : px, meLead: q.lead === p };
  }
  /* classement de l'arrivée : les points ; en équipe, l'équipe d'abord */
  function ordre(g, rows) {
    const t = S && S.team, w = t ? t.map((L) => L.reduce((a, c) => a + ((rows.find((r) => r.c === c) || {}).pts || 0), 0)) : null, k = (r) => (t ? w[t[0].includes(r.c) ? 0 : 1] : 0);
    if (w) S.sum = w; return rows.sort((a, b) => k(b) - k(a) || b.pts - a.pts);
  }
  function settle(g) {
    if (!S || !on(g) || !S.notes || S.counted || S.spec) return; S.counted = true; const n = S.notes.get(g.player) || 0, foe = rival(g);
    if (series && S.roles && g.mode === 'quick') series.runs.push({ me: n, foe: foe ? S.notes.get(foe) || 0 : 0, foeName: foe ? foe.name : '' });
    if (Drift.format(g) === 'solo' && !g.player.out) { const m = M(g), k = key(), md = medal(n), mk = 'dr:' + k; S.neuf = n > (m.n[k] | 0) && n >= 20; if (S.neuf) m.n[k] = n; if (md > (g.root.meta.medals[mk] | 0)) g.root.meta.medals[mk] = md; g.persist(); }
  }
  const tot = () => (series ? series.runs.reduce((o, r) => ({ me: o.me + r.me, foe: o.foe + r.foe }), { me: 0, foe: 0 }) : { me: 0, foe: 0 });
  const serie = (g) => on(g) && g.mode === 'quick' && !g.special && !g.qm && series && Drift.format(g) === 'duel';
  const next = (g) => !!serie(g) && series.runs.length > 0 && (series.runs.length < 2 || (series.runs.length === 2 && Math.abs(tot().me - tot().foe) <= 2));
  function encore(g) {          // le duel n'est pas fini après cette manche (elle compte, même avant son règlement)
    if (!S || !S.notes || S.spec || !serie(g)) return false; if (S.counted) return next(g);
    const t = tot(), n = series.runs.length + 1, foe = rival(g); return n < 2 || (n === 2 && Math.abs(t.me + (S.notes.get(g.player) || 0) - t.foe - (foe ? S.notes.get(foe) || 0 : 0)) <= 2);
  }
  const row = (a, b, me) => '<div class="g' + (me ? ' tot' : '') + '"><span>' + a + '</span><em>' + b + '</em></div>';
  function results(g) {
    if (!S || !on(g) || !S.notes) return ''; const p = g.player, me = S.notes.get(p) || 0, D = Drift.etat(p), q = S.roles; let h = '';
    if (S.spec) return '<h3>' + T('DUEL REGARDÉ') + '</h3>' + row(escH(S.spec.nameA), me + '/100') + row(escH(S.spec.nameB), (q ? S.notes.get(q.foe) || 0 : 0) + '/100');
    h += '<h3>' + T('LES JUGES') + '</h3><div class="drn" data-g="' + Drift.grade(me) + '"><b>' + Drift.grade(me) + '</b><span>' + me + '<small>/100</small></span></div>'
      + row(T('Points'), fmtInt(Drift.total(p))) + row(T('Meilleur enchaînement'), fmtInt(D.best)) + row(T('Angle moyen'), (D.sec > 1 ? Math.round(D.angS / D.sec) : 0) + '°') + row(T('Fautes'), String(D.faults));
    if (q && q.chase === p) h += row(T('Poursuite, collé au meneur'), g._driftRun ? g._driftRun.meProx + ' %' : '–');
    if (Drift.format(g) === 'solo') { const k = medal(me), rec = M(g).n[key()] | 0; h += '<div class="note"><b>' + (S.neuf ? T('Nouveau record sur ce circuit !') : T('Ton record ici : {n}/100', { n: rec })) + '</b> ' + (k < 4 ? T('{m} à {n}', { m: T(MED[k]), n: OBJ[k] }) : '') + '</div>'; $('resTitle').textContent = k ? T('{m} !', { m: T(MED[k - 1]).toUpperCase() }) : T('PASSAGE TERMINÉ'); }
    if (S.team && S.sum) { const w = S.sum[0] > S.sum[1]; $('resTitle').textContent = T(w ? 'TON ÉQUIPE GAGNE !' : 'TON ÉQUIPE PERD'); h += '<h3>' + T('ÉQUIPES') + '</h3>' + S.team.map((L, i) => row(L.map((c) => escH(c.name)).join(' + '), fmtInt(S.sum[i]), i === 0)).join(''); }
    if (serie(g) && series.runs.length) {
      const t = tot(), n = series.runs.length, en = next(g); $('resTitle').textContent = en ? T('MANCHE {n} TERMINÉE', { n }) : T(t.me > t.foe ? 'DUEL GAGNÉ !' : 'DUEL PERDU');          // une manche n'est pas une victoire
      h += '<h3>' + T('LE DUEL') + '</h3>' + series.runs.map((r, i) => row(T('Manche {n} contre {f}', { n: i + 1, f: escH(r.foeName) }), r.me + ' – ' + r.foe)).join('') + row(T('Total du duel'), t.me + ' – ' + t.foe, true) + '<div class="note"><b>' + T(n < 2 ? 'Manche 2 : vous échangez, c\'est toi qui suis.' : en ? 'À 2 points près : on joue la belle !' : t.me > t.foe ? 'Tu gagnes le duel !' : 'Duel perdu : la revanche au prochain départ.') + '</b></div>';
    }
    return h;
  }
  function again(g) {
    if (next(g)) { seriesNext = true; $('results').classList.remove('on'); g.beginRace(); return true; }
    if (on(g) && g.mode === 'quick' && series) series = { runs: [] };          // duel terminé : le prochain départ repart de zéro
    return false;
  }
  /* course rapide : le choix du format, sa phrase, et ton record sur ce circuit */
  function menu(g, q) {
    const f = Drift.FORMATS[q.drf | 0], r = (g.root.meta.dr || { n: {} }).n[QMem.trackKey(q)] | 0, k = medal(r);
    return g.qSection(T('Format'), g.qChips('drf', Drift.FORMATS.map((x, i) => [i, T(x.n)]), q.drf | 0) + '<div class="qnote">' + T(f.d) + (f.id === 'solo' && r ? ' <b>' + T('Ton record ici : {n}/100', { n: r }) + (k ? ' · ' + T(MED[k - 1]) : '') + '</b>' : '') + '</div>');
  }
  /* sauvegarde (12-save.js) */
  function san(m, o) { const d = m.dr; if (!d || typeof d !== 'object') return; const int = (v, b) => (typeof v === 'number' && isFinite(v) ? clamp(Math.round(v), 0, b) : 0), n = {}; if (d.n && typeof d.n === 'object') for (const k of Object.keys(d.n).slice(0, 400)) if (/^[a-z0-9_]{2,44}$/.test(k)) n[k] = int(d.n[k], 100); o.dr = { l: int(d.l, 4), c: int(d.c, 1e7), n }; }

  return { on, pas, start, tick, compteur, pilote, finish, ordre, settle, encore, next, results, again, menu, san, proxQ, medal, OBJ,
    serie() { if (!seriesNext) series = { runs: [] }; seriesNext = false; }, spectate: (x) => { specNext = x; }, specFoe: () => (specNext ? specNext.z : null),
    get spec() { return S && S.spec; }, get series() { return series; }, state: () => S };
})();

Object.assign(I18N.en, {
  'Solo': 'Solo', 'Seul en piste, pour la meilleure note des juges.': 'Alone on track, for the judges\' best score.', 'Côte à côte': 'Side by side', 'Deux voitures partent ensemble. Le plus de points gagne.': 'Two cars start together. Most points wins.',
  'Duel': 'Battle', 'L\'un mène, l\'autre le colle, puis on échange. La meilleure somme gagne.': 'One leads, the other sticks to them, then you swap. Best total wins.', 'Équipe': 'Team', 'Deux contre deux : les points des copains s\'ajoutent.': 'Two against two: your mates\' points add up.',
  'Parcours libre': 'Free run', 'Ni tours ni juges : tu roules, tu t\'entraînes, tu t\'arrêtes quand tu veux.': 'No laps, no judges: drive, practise, stop when you like.', 'Format': 'Format',
  'SORTIE DE PISTE': 'OFF TRACK', 'TÊTE-À-QUEUE': 'SPIN', 'CHOC': 'HIT', 'CONTACT': 'CONTACT', 'DÉPASSEMENT': 'OVERTAKE', 'ENCHAÎNÉ': 'LINKED', 'AU RAS DU MUR': 'WALL TAP', 'TOUT PRÈS': 'SO CLOSE',
  'Spectateur : {a} contre {b}, manche {n} ({l} mène). Touche X pour passer': 'Spectating: {a} vs {b}, run {n} ({l} leads). X to skip', 'LA BELLE : tu mènes, {f} te suit': 'DECIDER: you lead, {f} follows',
  'Manche {n} : tu mènes, {f} te suit. Marque le plus de points': 'Run {n}: you lead, {f} follows. Score as much as you can', 'Manche {n} : suis {f} de tout près, chaque mètre gagné rapporte': 'Run {n}: follow {f} closely, every metre closer pays',
  'Équipe : {n} roule avec toi, vos points s\'ajoutent': 'Team: {n} drives with you, your points add up', 'Côte à côte : le plus de points gagne': 'Side by side: most points wins',
  'Seul en piste. Ton record ici : {n}/100': 'Alone on track. Your best here: {n}/100', 'Seul en piste : vise la meilleure note des juges': 'Alone on track: aim for the judges\' best score', 'Parcours libre : roule tant que tu veux, pause pour arrêter': 'Free run: drive as long as you like, pause to stop',
  '{p} points': '{p} points',
  '1/4 · Prends de la vitesse, tourne et touche {k}': '1/4 · Gain speed, steer and touch {k}', '1/4 · Prends de la vitesse, tourne et donne un coup de frein à main ({k})': '1/4 · Gain speed, steer and tap the handbrake ({k})',
  '2/4 · Garde le volant tourné et les gaz : tiens 2 secondes': '2/4 · Keep steering and stay on the throttle: hold 2 seconds', '3/4 · Lâche le volant : elle se remet droite toute seule': '3/4 · Let go of the wheel: it straightens by itself', '4/4 · Enchaîne trois virages de suite : {n}/3': '4/4 · Link three corners in a row: {n}/3',
  'BRAVO ! Tu sais drifter : plus d\'angle, plus près des murs, et les points montent': 'WELL DONE! You can drift: more angle, closer to the wall, and the points climb',
  'Manche terminée : les juges ont noté': 'Run over: the judges have scored', 'Ton meilleur enchaînement : {n}': 'Your best link: {n}', 'X : passer': 'X: skip', 'TU MÈNES': 'YOU LEAD', 'TU SUIS': 'YOU FOLLOW', 'à {d} m': '{d} m away',
  'TON ÉQUIPE {a} – {b}': 'YOUR TEAM {a} – {b}', 'Meilleur enchaînement {n}': 'Best link {n}', '{m} à {n}': '{m} at {n}', 'DUEL REGARDÉ': 'BATTLE WATCHED', 'LES JUGES': 'THE JUDGES', 'Meilleur enchaînement': 'Best link', 'Angle moyen': 'Average angle', 'Fautes': 'Mistakes',
  'Poursuite, collé au meneur': 'Chase, glued to the leader', 'Nouveau record sur ce circuit !': 'New best on this track!', 'Ton record ici : {n}/100': 'Your best here: {n}/100', '{m} !': '{m}!', 'PASSAGE TERMINÉ': 'RUN COMPLETE',
  'TON ÉQUIPE GAGNE !': 'YOUR TEAM WINS!', 'TON ÉQUIPE PERD': 'YOUR TEAM LOSES', 'ÉQUIPES': 'TEAMS', 'MANCHE {n} TERMINÉE': 'RUN {n} DONE', 'LE DUEL': 'THE BATTLE', 'Manche {n} contre {f}': 'Run {n} vs {f}',
  'Manche 2 : vous échangez, c\'est toi qui suis.': 'Run 2: you swap, now you follow.', 'À 2 points près : on joue la belle !': 'Within 2 points: one more run decides it!', 'LA BELLE': 'DECIDER', 'MANCHE 2 : TU SUIS': 'RUN 2: YOU FOLLOW',
  'bouton B': 'B button', 'Frein à main (drift)': 'Handbrake (drift)'
});
