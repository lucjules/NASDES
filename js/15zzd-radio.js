'use strict';
/* =====================================================================
   Refonte R3 · Radio : l'observateur et l'ingénieur
   - observateur (spotter), pour toutes les séries : voiture à gauche / à droite (à l'intérieur / à l'extérieur sur un ovale), des deux côtés
     (trois de front), « dégagé », voiture arrêtée devant, drapeau bleu. Les côtés se lisent sur la piste (abscisse s, écart latéral lat > 0 = gauche),
     plus en direction de la voiture : en virage, la voiture d'à côté reste « à côté » ;
   - ingénieur : questions posées depuis le MFD (page 4 · RADIO) : écart devant et derrière, pneus, météo à venir, plan de stratégie,
     coéquipier, dégâts ; écart annoncé à chaque tour sur demande ; fenêtre d'arrêt et « box » d'après le plan (G.stratPlan, ou le plan A
     relevé au départ) ; alerte de surchauffe des pneus ;
   - tout passe par la file d'attente de Chatter (14b-audio2.js) : une seule voix à la fois, priorités, durée de validité et condition
     revérifiée au moment de parler (un message devenu faux n'est jamais dit). Niveau de bavardage : option « chat ».
   ===================================================================== */
const Radio = (() => {
  Object.assign(Chatter.RADIO, {
    wreck: ['Accident devant ! Voiture arrêtée {w}.', 'Attention, voiture arrêtée devant, {w} !'],
    blue: ['Drapeau bleu : laisse passer {n}.'],
    pitWin: ['Fenêtre d\'arrêt ouverte : on vise le tour {l}, en {c}.'],
    boxNow: ['Box, box ! Rentre aux stands à la fin de ce tour.'],
    tyreHot: ['Les pneus surchauffent ({t} °C) : ménage-les en sortie de virage.'],
    tyreCliff: ['Pneus à {w} % : la falaise arrive dans {n} tour(s), ensuite ils lâchent.', 'Les pneus approchent de la falaise ({w} %) : encore {n} tour(s) de bon.'],
    tyreGone: ['Les pneus sont passés de la falaise : tu perds du temps à chaque tour. Rentre dès que possible.']
  });
  const QUESTIONS = [
    { k: 'qGap', label: 'Écart devant et derrière' }, { k: 'qTyres', label: 'État des pneus' }, { k: 'qWeather', label: 'Météo à venir' },
    { k: 'qPlan', label: 'Plan de stratégie' }, { k: 'qMate', label: 'Rythme du coéquipier' }, { k: 'qDmg', label: 'Dégâts' }
  ];
  const LEVELS = ['Silencieux', 'Essentiel', 'Complet'];
  const OVL = 5.0, LAT0 = 1.5, LAT1 = 5.4;            // chevauchement : moins d'une longueur de voiture, à côté (pas devant ni derrière)
  let S = null, gapEach = false, answer = '';
  const fresh = () => ({ cs: Chatter.state, k: '', kT: 0, said: '', sayT: {}, clrT: 0, wreck: new Map(), blueT: -99, plan: null, planStops: 0, winFor: null, boxFor: null, hotT: 0, hot: false, hotSaid: -99, cliffFor: -1, goneFor: -1, lap: 0, mate: null, mateAh: null, mateT: -99 });
  const lapOk = (c) => (c && isFinite(c.lastLap) && c.lastLap > 0 && c.lastLap < 1e5 ? c.lastLap : 0);
  const lapT = (G, c) => lapOk(c) || lapRace(Track.def, G.curDisc);
  const vRef = (G, c) => Track.total / lapT(G, c);
  const compName = (k) => T(Tyres.info(k).name);
  const live = (c) => c && !c.gone && !c.absent && !c.finished && !c.pit;
  const level = () => { const l = Game.profile.opt.chat; return l == null ? 2 : l; };

  /* ---------- observateur ---------- */
  function sideK(G) {
    const p = G.player; let l = false, r = false;
    for (const c of G.cars) {
      if (c === p || !live(c)) continue;
      const ds = Track.wrapDelta(c.pj.s, p.pj.s); if (Math.abs(ds) > OVL) continue;
      const dl = Miroir.s * (c.pj.lat - p.pj.lat), a = Math.abs(dl); if (a < LAT0 || a > LAT1) continue;
      if (dl > 0) l = true; else r = true;
    }
    return l && r ? 'B' : l ? 'L' : r ? 'R' : '';
  }
  /* audit 8 : « dégagé » seulement si personne n'est à côté dans le repère de ta voiture non plus. Voiture en travers (glissade, sortie
     de virage), une voiture juste derrière dans l'axe de la piste peut être à côté de toi : le banc de la radio relevait « C'est libre »
     avec une voiture à 3 m derrière et 2 m sur le côté */
  function clearH(G) {
    const p = G.player, sn = Math.sin(p.th), cs = Math.cos(p.th);
    for (const c of G.cars) {
      if (c === p || !live(c)) continue;
      const rx = c.x - p.x, rz = c.z - p.z, fwd = rx * sn + rz * cs, lat = rx * cs - rz * sn;
      if (Math.abs(fwd) < OVL && Math.abs(lat) > 1.2 && Math.abs(lat) < LAT1) return false;
    }
    return true;
  }
  /* « à gauche », « à droite » : le côté doit aussi être le bon vu de ta voiture. En travers après un tête-à-queue, une voiture à droite de la piste
     peut être à ta gauche */
  function sideH(G, k) {
    const p = G.player, sn = Math.sin(p.th), cs = Math.cos(p.th); let l = false, r = false;
    for (const c of G.cars) {
      if (c === p || !live(c)) continue;
      const rx = c.x - p.x, rz = c.z - p.z, lat = Miroir.s * (rx * cs - rz * sn);
      if (Math.abs(rx * sn + rz * cs) < 6.5 && Math.abs(lat) > 0.8 && Math.abs(lat) < 6) { if (lat > 0) l = true; else r = true; }
    }
    return k === 'B' ? l && r : k === 'L' ? l : r;
  }
  const slow = (c) => Math.hypot(c.vx, c.vz) < 7;
  const aheadBy = (G, c) => Track.wrapDelta(c.pj.s, G.player.pj.s);
  function spotter(G, dt) {
    const p = G.player, ov = Line.ovalish(), go = Math.hypot(p.vx, p.vz) > 12 && !p.pit && !p.out && !p.finished;
    const k = go ? sideK(G) : '';
    if (k !== S.k) { S.k = k; S.kT = 0; } else S.kT += dt;
    if (k && S.kT >= 0.25 && k !== S.said && sideH(G, k) && S.t - (S.sayT[k] || -99) > (Game.profile.opt.msgs ? 3 : 10)) {
      const key = ov ? (k === 'B' ? 'spot3' : k === 'L' ? 'spotIn' : 'spotOut') : k === 'B' ? 'spotB' : k === 'L' ? 'spotL' : 'spotR';
      Chatter.radio(key, null, 3, { ttl: 1.2, still: () => sideK(G) === k && sideH(G, k), fact: { side: k }, onShow: () => { S.said = k; } }); S.sayT[k] = S.t;          // « dégagé » seulement après un appel vraiment dit
    }
    if (!k && S.said && S.kT >= 0.5 && clearH(G)) { Chatter.radio('spotClear', null, 3, { ttl: 1.5, still: () => sideK(G) === '' && clearH(G), fact: { side: '' } }); S.said = ''; }
    // voiture arrêtée devant (après le départ : sur la grille, tout le monde est à l'arrêt)
    const R = G.race;
    if (go && !p.fun && G.time - R.greenTime > 15) {
      for (const c of G.cars) {
        if (c === p || !live(c) || !slow(c)) continue;
        const ds = aheadBy(G, c); if (ds < 30 || ds > 350 || S.t - (S.wreck.get(c) || -99) < 30) continue;
        S.wreck.set(c, S.t);
        const w = T(Miroir.s * c.pj.lat > 2.2 ? 'à gauche' : Miroir.s * c.pj.lat < -2.2 ? 'à droite' : 'au milieu de la piste');
        Chatter.radio('wreck', { w }, 3, { ttl: 3, still: () => live(c) && slow(c) && aheadBy(G, c) > 10 && aheadBy(G, c) < 400, fact: { idx: c.idx } });
        break;
      }
    }
    // drapeau bleu (15n-race.js : p.blueBy, la voiture qui prend un tour ou d'une classe plus rapide)
    // audit 8 : p.blueBy n'est recalculé que tous les quarts de seconde ; au moment d'afficher, la voiture doit encore être derrière toi
    if (p.blueBy && S.t - S.blueT > 12) { const b = p.blueBy; S.blueT = S.t; Chatter.radio('blue', { n: b.name }, 3, { ttl: 3, still: () => p.blueBy === b && Track.wrapDelta(p.pj.s, b.pj.s) > 1, fact: { idx: b.idx } }); }
  }

  /* ---------- ingénieur : stratégie, alertes ---------- */
  function planOf(G) { return G.stratPlan || (Strat.cal.done ? S.plan : null); }          // avant la mesure du 2e tour, l'estimation d'essence est trop prudente : elle faisait dire « Box, box ! » dans une course sans arrêt
  function engineer(G, dt) {
    const p = G.player, R = G.race;
    if (!S.plan && R.laps >= 6) { try { const L = MFD.plans(G, p); S.plan = L[0] ? { laps: L[0].laps.slice(), comps: L[0].comps.slice() } : { laps: [], comps: [] }; } catch (e) { S.plan = { laps: [], comps: [] }; } S.planStops = p.pitStops; }
    if (S.plan && p.pitStops !== S.planStops) { S.planStops = p.pitStops; S.plan.laps.shift(); S.plan.comps.shift(); }
    const P = planOf(G), nx = P && P.laps && P.laps.length ? P.laps[0] : null;
    if (nx != null && !p.pit && !p.finished && nx < R.laps) {
      if (S.winFor !== nx && p.lapNo >= nx - 2 && p.lapNo < nx) { S.winFor = nx; Chatter.radio('pitWin', { l: nx, c: compName(P.comps[0]) }, 2, { ttl: 10, still: () => planOf(G) && planOf(G).laps[0] === nx && !p.pit && p.lapNo < nx, fact: { lap: nx } }); }
      if (S.boxFor !== nx && p.lapNo === nx && !G.pitReq) { S.boxFor = nx; Chatter.radio('boxNow', null, 3, { ttl: 8, still: () => p.lapNo === nx && !p.pit && planOf(G) && planOf(G).laps[0] === nx, fact: { lap: nx } }); }
    }
    if (Phys.temp && !p.pit) {
      const top = (COMP[p.comp] || COMP[1]).topt;
      S.hotT = p.tt > top + 14 ? S.hotT + dt : 0;
      if (S.hotT > 3 && !S.hot && S.t - S.hotSaid > 60) { S.hot = true; S.hotSaid = S.t; Chatter.radio('tyreHot', { t: Math.round(p.tt) }, 2, { ttl: 8, still: () => p.tt > top + 10, fact: { top } }); }
      else if (S.hot && p.tt < top + 6) S.hot = false;
    }
    // audit 8 (lot B) : la falaise d'usure (CFG.tire.cliff) annoncée un ou deux tours avant, puis quand les pneus l'ont passée (pas au dernier tour)
    if (!p.pit && !p.finished && !Tyres.rain(p.comp) && R.laps - p.lapNo >= 1) {
      const K = CFG.tire, w = p.tire || 0, wl = Strat.wl(p, p.comp), n = wl > 0 ? Math.max(1, Math.round((K.cliff - w) / wl)) : 0;
      if (S.cliffFor !== p.pitStops && wl > 0 && w < K.cliff && w > K.cliff - 1.6 * wl && R.laps - p.lapNo > n) { S.cliffFor = p.pitStops; Chatter.radio('tyreCliff', { w: Math.round(w * 100), n }, 2, { ttl: 12, still: () => !p.pit && (p.tire || 0) < K.cliff, fact: { w } }); }
      if (S.goneFor !== p.pitStops && w > K.cliff + 0.06 && R.laps - p.lapNo >= 2) { S.goneFor = p.pitStops; Chatter.radio('tyreGone', null, 2, { ttl: 10, still: () => !p.pit, fact: { w } }); }
    }
    // audit 8 (lot A3) : duel avec ton coéquipier (même écurie, c.tm) : il te passe, ou tu le passes
    if (p.tm >= 0 && R.state === 'green' && G.time - R.greenTime > 20 && !p.out && !p.finished) {
      if (!S.mate || S.mate.tm !== p.tm || S.mate.absent) S.mate = G.cars.find((c) => c !== p && !c.absent && c.tm === p.tm) || null;
      const m = S.mate;
      if (m && !m.out && !m.finished && !m.pit && !p.pit) {
        const ah = m.rank < p.rank;
        if (S.mateAh != null && ah !== S.mateAh && S.t - S.mateT > 25) { S.mateT = S.t; Chatter.radio(ah ? 'mateBy' : 'mateGone', { n: m.name }, 2, { ttl: 5, still: () => (m.rank < p.rank) === ah, fact: { idx: m.idx } }); }
        S.mateAh = ah;
      }
    }
    if (p.lapNo !== S.lap) { const was = S.lap; S.lap = p.lapNo; if (gapEach && was && p.lapNo > was && !p.finished && !p.out) ask(G, 'gapLap'); }
  }

  /* ---------- réponses ---------- */
  function gaps(G) {
    const p = G.player, o = G.order, a = p.rank > 1 ? o[p.rank - 2] : null, b = o[p.rank] || null, v = vRef(G, p);
    return { n: p.rank, a, b, ga: a ? Math.max(0, a.dist - p.dist) / v : 0, gb: b && !b.gone ? Math.max(0, p.dist - b.dist) / v : 0, lt: lapT(G, p) };
  }
  const gtxt = (g, lt) => (g >= lt * 0.98 ? T('un tour ou plus') : T('{g} s', { g: g.toFixed(1) }));
  const TYRE_STATE = ['Ils sont en bon état.', 'Ils tiendront encore quelques tours.', 'La falaise approche : il faut s\'arrêter bientôt.', 'Ils ont passé la falaise : rentre vite.'];
  const tyreState = (w) => TYRE_STATE[w > CFG.tire.cliff ? 3 : w > CFG.tire.cliff - 0.12 ? 2 : w > 0.35 ? 1 : 0];
  /* chaque réponse : t, le texte exact à l'écran ; say, ce que dit l'ingénieur (phrases enregistrées, nombres arrondis : Dire, 14d-voix.js) */
  const E = Dire.eng;
  function text(G, k) {
    const p = G.player, R = G.race, D = G.curDisc || {};
    if (k === 'qGap' || k === 'gapLap') {
      const g = gaps(G); let t = T('P{n}.', { n: g.n });
      t += ' ' + (g.a ? T('Devant, {x} : {g}.', { x: g.a.name, g: gtxt(g.ga, g.lt) }) : T('Tu mènes la course.'));
      if (g.b && !g.b.gone) t += ' ' + T('Derrière, {x} : {g}.', { x: g.b.name, g: gtxt(g.gb, g.lt) });
      return { t, fact: { a: g.a ? g.a.idx : -1, b: g.b ? g.b.idx : -1, ga: g.ga, gb: g.gb }, say: [g.a ? E('pos', g.n) : E('posLead'), g.a && Dire.gap('a', g.ga, g.lt), g.b && !g.b.gone && Dire.gap('b', g.gb, g.lt)] };
    }
    if (k === 'qTyres') {
      const w = p.tire || 0, n = Math.max(0, (p.lapNo || 1) - Math.max(1, p.lastTyreLap > -90 ? p.lastTyreLap : 1));
      let t = T('Pneus ({c}), {n} tour(s) : {w} % d\'usure.', { c: compName(p.comp), n, w: Math.round(w * 100) });
      if (Phys.temp) t += ' ' + T('Cœur à {t} °C, idéal {o} °C.', { t: Math.round(p.tt || 0), o: (COMP[p.comp] || COMP[1]).topt });
      t += ' ' + T(tyreState(w));          // lot B : la falaise d'usure
      const top = (COMP[p.comp] || COMP[1]).topt, dT = (p.tt || 0) - top;
      return { t, fact: { w }, say: [w < 0.05 ? E('wear0') : E('wear', Math.min(100, Math.max(10, 10 * Math.round(w * 10)))), Phys.temp && E(dT < -12 ? 'tCold' : dT > 12 ? 'tHot' : 'tOk'), { r: 'R', t: T(tyreState(w)) }] };
    }
    if (k === 'qWeather') {
      const P = Weather.plan, rt = R.state === 'green' ? G.time - (R.wxT0 != null ? R.wxT0 : R.greenTime) : 0, lt = lapT(G, p), inL = (s) => Math.max(1, Math.round(s / lt));
      const left = Math.max(0, R.laps - p.lapNo + 1) * lt; let t, v;
      if (Weather.rain > 0.08) { v = P.rainEnd > rt && P.rainEnd - rt < left ? E('wEnd', inL(P.rainEnd - rt), 'wEnd1') : E('wDur'); t = P.rainEnd > rt && P.rainEnd - rt < left ? T('Il pleut. L\'averse devrait cesser dans environ {n} tour(s).', { n: inL(P.rainEnd - rt) }) : T('Il pleut, et ça va durer jusqu\'au bout.'); }
      else if (Weather.fc().rainAt > rt && Weather.fc().rainAt - rt < left) { const n = inL(Weather.fc().rainAt - rt); v = E('wAt', n, n < 2 ? 'wAt1' : 'wAtL'); t = T('Pluie attendue dans environ {n} tour(s). Prépare-toi à passer en pneus pluie.', { n }); }
      else if (Weather.wet > 0.2) v = E('wDry'), t = T('La pluie a cessé : la piste sèche ({w} % d\'humidité).', { w: Math.round(Weather.lineWet() * 100) });
      else v = E('wNo'), t = T('Pas de pluie prévue avant l\'arrivée.');
      return { t: t + ' ' + T('Air {a} °C, piste {p} °C.', { a: Math.round(Weather.tAir), p: Math.round(Weather.tTrack) }), fact: { rainAt: Weather.fc().rainAt, rt }, say: [v] };
    }
    if (k === 'qPlan') {
      const P = planOf(G), say = [!P || !P.laps ? E('planNo') : !P.laps.length ? E('plan0') : E('planAt', P.laps[0], 'planAt0')]; let t;
      if (!P || !P.laps) t = T('Pas de plan d\'arrêt pour cette course.');
      else if (!P.laps.length) t = T('On va au bout sans s\'arrêter.');
      else t = T('Prochain arrêt au tour {l}, en {c}.', { l: P.laps[0], c: compName(P.comps[0]) }) + (P.laps.length > 1 ? ' ' + T('Puis {n} autre(s) arrêt(s).', { n: P.laps.length - 1 }) : '');
      if (G.stratPlan) t = T('Plan {p}.', { p: 'ABC'[G.stratPlan.i] || 'A' }) + ' ' + t;
      if (Phys.fuel && RaceK.fuel > 0 && !D.energy) { const per = Strat.lapFuel(G, p), m = (per > 0 ? p.fuel / per : 99) - Strat.left(G, p); say.push(E(m >= 0 ? 'fuelOk' : 'fuelNo')); t += ' ' + T('Carburant : marge de {m} tour(s) à l\'arrivée.', { m: (m >= 0 ? '+' : '') + m.toFixed(1) }); }
      return { t, fact: { lap: P && P.laps && P.laps.length ? P.laps[0] : null }, say };
    }
    if (k === 'qMate') {
      const m = p.tm >= 0 ? G.cars.find((c) => c !== p && !c.gone && !c.absent && c.tm === p.tm) : null;          // audit 8 (lot A3) : ton coéquipier, d'après l'écurie de chaque voiture
      if (!m) return { t: T('Pas de coéquipier dans cette course.'), fact: { idx: -1 }, say: [E('mateNo')] };
      let t = T('{n} est P{r}.', { n: m.name, r: m.rank });
      if (lapOk(m)) t += ' ' + T('Son dernier tour : {a}.', { a: fmtTime(m.lastLap) });
      if (lapOk(p)) t += ' ' + T('Le tien : {b}.', { b: fmtTime(p.lastLap) });
      const d = (m.dist - p.dist) / vRef(G, p); t += ' ' + T(d >= 0 ? 'Il est {g} s devant toi.' : 'Il est {g} s derrière toi.', { g: Math.abs(d).toFixed(1) });
      return { t, fact: { idx: m.idx }, say: [m.rank === 1 ? E('mateL') : E('mateP', m.rank), E(d >= 0 ? 'mateA' : 'mateB')] };
    }
    if (k === 'qDmg') {
      const z = p.dz || {}, lost = p.lost || 0, r = (v) => Math.round(v || 0);
      if ((p.dmg || 0) < 1 && !lost && !p.flat && Math.abs(p.pull || 0) < 0.02) return { t: T('Aucun dégât : la voiture est saine.'), fact: { dmg: p.dmg || 0 }, say: [E('dNo')] };
      /* les pièces les plus touchées (05o-pieces.js), et l'état du moteur, qui décide de la fumée et de la vitesse */
      const Q = p.pz || Pieces.ZERO, top = PIECES.filter((k) => Q[k] >= 5).sort((a, b) => Q[b] - Q[a]).slice(0, 3);
      let t = top.length ? T('Dégâts {n} % : {list}.', { n: r(p.dmg), list: top.map((k) => T(pieceName(p, k)).toLowerCase() + ' ' + r(Q[k]) + ' %').join(', ') }) : T('Dégâts {n} %.', { n: r(p.dmg) });
      if (Q.eng < 5) t += ' ' + T('Le moteur est intact.'); void z;
      if (lost & (1 << PART.wing)) t += ' ' + T('Aileron arrière perdu.');
      if (lost & (1 << PART.splitter)) t += ' ' + T('Lame avant perdue.');
      if (p.flat) t += ' ' + T('Crevaison !');
      if (Math.abs(p.pull || 0) >= 0.02) t += ' ' + T(p.pull > 0 ? 'La voiture tire à gauche.' : 'La voiture tire à droite.');
      if ((p.dmg || 0) >= 35) t += ' ' + T('On répare au prochain arrêt.');
      const d = p.dmg || 0, pl = p.pull || 0;
      return { t, fact: { dmg: d }, say: [E(d >= 70 ? 'dL' : d >= 35 ? 'dM' : 'dS'), Q.eng < 5 && E('dEng'), p.flat && E('dFlat'), Math.abs(pl) >= 0.02 && E(pl > 0 ? 'dPL' : 'dPR'), d >= 35 && E('dFix')] };
    }
    return null;
  }
  function ask(G, k) {
    if (!G.player || !S) return false;
    if (Chatter.queue.some((q) => q.key === k)) return false;
    const r = text(G, k); if (!r) return false; answer = r.t;
    return Chatter.radio(k, null, 2, { ask: true, text: r.t, ttl: 10, fact: r.fact, say: r.say, make: () => { const x = text(G, k); if (x) answer = x.t; return x; } });
  }

  /* ---------- page 4 du MFD ---------- */
  function rows(G) {
    const out = QUESTIONS.map((q) => ({ label: T(q.label), val: T('Demander'), dec: () => ask(G, q.k), inc: () => ask(G, q.k), hint: T('← ou → : poser la question à l\'ingénieur') }));
    out.push({ label: T('Écart à chaque tour'), val: T(gapEach ? 'OUI' : 'NON'), dec: () => { gapEach = false; }, inc: () => { gapEach = true; }, hint: T('L\'ingénieur annonce ta place et les écarts en passant la ligne') });
    const lv = level(), set = (v) => () => { Game.profile.opt.chat = clamp(v, 0, 2); if (Game.persist) Game.persist(); };
    out.push({ label: T('Bavardage radio'), val: T(LEVELS[lv]), dec: set(lv - 1), inc: set(lv + 1), hint: T('Silencieux : seulement tes questions · Essentiel : observateur, drapeaux, stands, alertes · Complet : tout') });
    return out;
  }
  function info(G) {
    const line = (a, b) => '<div class="mi"><span>' + a + '</span><b>' + b + '</b></div>', esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
    let h = '';
    if (answer) h += '<div class="ms">' + T('DERNIÈRE RÉPONSE') + '</div><div class="mqu">' + esc(answer) + '</div>';
    const J = Chatter.journal.filter((e) => e.ev === 'show' && e.ch === 'R').slice(-4).reverse();
    if (J.length) h += '<div class="ms">' + T('RADIO') + '</div>' + J.map((e) => line(fmtTime(e.t), esc(e.text))).join('');
    if (!Game.profile.opt.radio) h += line(T('Radio d\'équipe'), T('coupée dans les réglages'));
    return h;
  }

  /* chaque image (Game.update, juste après Chatter.update) */
  function update(G, dt) {
    if (!S || S.cs !== Chatter.state) { S = fresh(); answer = ''; }
    S.t = Chatter.state ? Chatter.state.t : 0;
    const R = G.race; if (R.state !== 'green' || R.rolling || G.special || G.derby) { S.k = ''; S.said = ''; return; }
    spotter(G, dt); engineer(G, dt);
  }
  const fbState = () => ({ S }), fbSet = (o) => { if (o.S) S = o.S; };          // flashback (15zzl-flashback.js) : ce que l'ingénieur croit avoir dit
  return { fbState, fbSet, update, ask, rows, info, sideK, text, QUESTIONS, TYRE_STATE, get gapEach() { return gapEach; }, set gapEach(v) { gapEach = !!v; }, get plan() { return S && planOf(Game); } };
})();
