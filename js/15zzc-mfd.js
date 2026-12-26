'use strict';
/* =====================================================================
   Refonte R2 · Écran multifonction (MFD), ouvert en course sans lâcher le volant
   - clavier : U ouvre / ferme ; I et K choisissent la ligne ; J et L règlent ; O change de page (1 à 4 : page directe) ;
   - manette : L3 appuyé brièvement ouvre / ferme (L3 maintenu : classement plein écran, 15zzb) ; la croix choisit (↑ ↓) et règle (← →),
     LB / RB changent de page : tant que l'écran est ouvert, ces boutons ne dirigent plus la voiture ni ne passent les rapports ;
   - souris / doigt : onglets, flèches ‹ ›.
   Trois pages :
   1. Stratégie et arrêts : plans A / B / C de l'ingénieur (nombre d'arrêts, tours, gommes, carburant), plan du prochain arrêt
      (le même que celui du menu pause : G.plan / G.planAct, 15zj-strategie.js), fenêtre d'arrêt, durée et place estimée à la sortie ;
   2. Moteur et énergie : mode moteur, mélange, déploiement hybride (Grand Prix, Hypercars), mode attaque (Formule électrique), aileron mobile ;
   3. État de la voiture : 4 pneus (usure, température de surface et de cœur, pression), dégâts par zone, moteur, répartition de freinage ;
   4. Radio (R3, 15zzd-radio.js) : questions à l'ingénieur, écart à chaque tour, niveau de bavardage.
   Les effets sont dans la physique (05-car.js : PU ; 05b-mech.js : chauffe ; 15-game.js : consommation ; 15p-cats2.js : hybride ;
   15n-race.js : aileron mobile par zones) et s'appliquent aussi aux adversaires.
   ===================================================================== */
const MFD = (() => {
  /* Finitions 9 : cinq pages (la Météo s'ajoute), noms courts dans les onglets ; les conseils de l'ingénieur (★) se suivent avec Entrée (Y à la manette) */
  const PAGES = ['STRATÉGIE', 'MÉTÉO', 'MOTEUR', 'VOITURE', 'RADIO'], KEYS_PG = ['strat', 'meteo', 'engine', 'car', 'radio'], TABS = ['STRAT.', 'MÉTÉO', 'MOTEUR', 'VOITURE', 'RADIO'];
  const PAD_CAP = new Set([3, 4, 5, 12, 13, 14, 15]);
  let open = false, page = 0, sel = [0, 0, 0, 0, 0], drawT = 9, prevPad = {}, scr = null;
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const sg = (d) => (d > 0 ? '+' + d : d < 0 ? '−' + (-d) : '0');
  const pct = (x) => Math.round(clamp(x, 0, 1) * 100) + ' %';
  const lapOf = (x) => (x && isFinite(x.lastLap) && x.lastLap > 0 && x.lastLap < 1e6 ? x.lastLap : 0);
  const inRace = (G) => { const R = G.race; return !!(G.player && R && R.state !== 'menu' && R.state !== 'qualy' && !G.paused && !(G.overlayOpen && G.overlayOpen())); };
  const compName = (k) => T(Tyres.info(k).name);
  const compTag = (k) => '<i class="mc" style="background:' + Tyres.info(k).col + '"></i>' + compName(k);

  /* ---------- stratégie : plans de l'ingénieur ---------- */
  function plans(G, c) {
    const R = G.race, D = G.curDisc || {}, left = Strat.left(G, c), wet = Weather.lineWet() > 0.3 || Weather.rain > 0.1;
    if (R.laps < 3 || left < 1.5 || !Strat.stops || (Sport.of(G).stops !== 'plan' && RaceK.mode !== 1 && !RaceK.mstop)) return [];          // sport sans arrêt prévu : pas de plan
    const st = Strat.stops(G, c, left), nMin = st.later, lapT = lapRace(Track.def, D), now = c.lapNo;
    const need2 = Tyres.two(G) && !wet && !(G.maxWet > 0.3) && !!c.compsUsed && c.compsUsed.size < 2 && R.laps >= 6;
    const refuel = Phys.fuel && !RaceK.noRefuel && RaceK.fuel > 0, out = [], seen = new Set();
    for (let n of [nMin, nMin + 1, nMin + 2]) {
      if (need2 && n === 0) n = 1;
      if (n > 5 || seen.has(n)) continue; seen.add(n);
      if (n === 0) { out.push({ n: 0, laps: [], comps: [], litres: [] }); continue; }
      let first = left / (n + 1); if (st.reach < 99) first = Math.min(first, Math.max(1, st.reach - 0.5));
      const rem = left - first, laps = [], comps = [], litres = [];
      for (let k = 0; k < n; k++) laps.push(clamp(Math.round(now + first + rem * k / n), now, R.laps - 1));
      for (let k = 0; k < n; k++) {
        const stint = rem / n, ck = wet ? 3 : Strat.pick(c, stint * lapT);
        comps.push(ck == null ? 3 : ck);
        if (refuel) litres.push(Math.round(Math.min(FUEL.tank, Strat.fuelNeed(G, c, (n - k) * stint) - (k === 0 ? Math.max(0, c.fuel - first * Strat.lapFuel(G, c)) : 0))));
      }
      if (need2 && comps.every((k) => c.compsUsed.has(k))) comps[comps.length - 1] = c.comp === 1 ? 2 : 1;          // règle des deux gommes
      out.push({ n, laps, comps, litres });
    }
    return out.slice(0, 3);
  }
  function planText(p) {
    if (!p.n) return T('Sans arrêt');
    return T(p.n > 1 ? '{n} arrêts' : '{n} arrêt', { n: p.n }) + ' · ' + p.laps.map((l, i) => T('T{l}', { l }) + ' ' + Tyres.info(p.comps[i]).letter).join(', ');
  }
  function applyPlan(G, i) {
    const c = G.player, L = plans(G, c), p = L[i]; if (!p) return;
    G.stratPlan = { i, n: p.n, laps: p.laps.slice(), comps: p.comps.slice(), litres: p.litres.slice(), stops: c.pitStops };
    if (p.n) { G.plan.tyres = 4; G.plan.comp = p.comps[0]; if (p.litres.length && Phys.fuel && !RaceK.noRefuel) { G.plan.fuel = 2; G.plan.litres = clamp(p.litres[0], FUEL.step, FUEL.tank); } }
    if (G.toast) G.toast(T('Plan {p} : {t}', { p: 'ABC'[i], t: planText(p) }), 2400);
  }
  /* après un arrêt : le plan suivi passe au relais suivant */
  function follow(G) {
    const c = G.player, P = G.stratPlan; if (!P) return;
    if (P.stops == null) P.stops = c.pitStops;          // R3 : le compteur d'arrêts est porté par le plan (un plan posé d'ailleurs n'est pas décalé à tort)
    if (c.pitStops === P.stops) return;
    P.stops = c.pitStops; P.laps.shift(); P.comps.shift(); (P.litres || []).shift(); P.n = P.laps.length;
    if (P.n) { G.plan.tyres = 4; G.plan.comp = P.comps[0]; if (P.litres.length && Phys.fuel && !RaceK.noRefuel) { G.plan.fuel = 2; G.plan.litres = clamp(P.litres[0], FUEL.step, FUEL.tank); } }
  }
  /* temps perdu par un arrêt maintenant, et place estimée à la sortie */
  function exitEst(G, c) {
    const D = G.curDisc, v = Track.total / (lapOf(c) || lapRace(Track.def, D)), len = Math.max(120, CFG.pit.exitS - CFG.pit.entryS);
    const lane = Math.max(0, len / CFG.pit.limit - len / v) + 3, svc = G.planTime ? G.planTime(c, G.fuelAdd(c)) : CFG.pit.base, loss = lane + svc;
    let pos = c.rank;
    for (const o of G.order) { if (o === c || o.gone || o.out || o.finished) continue; const d = c.dist - o.dist; if (d > 0 && d / v < loss) pos++; }
    return { loss, svc, pos };
  }

  /* ---------- conseils de l'ingénieur (★) : ce qu'il choisirait à ta place, d'après la course ---------- */
  const raceT = (G) => { const R = G.race; return R.state === 'green' ? G.time - (R.wxT0 != null ? R.wxT0 : R.greenTime) : 0; };
  function adv(G) {
    const c = G.player, D = G.curDisc || {}, W = Weather, P = W.plan, lt = lapOf(c) || lapRace(Track.def, D), v = Track.total / lt;
    let ahead = 99, behind = 99;
    for (const o of G.order) { if (o === c || o.gone || o.out || o.finished || o.pit) continue; const d = (o.dist - c.dist) / v; if (d > 0 && d < ahead) ahead = d; else if (d < 0 && -d < behind) behind = -d; }
    const left = Strat.left(G, c), fuelOn = Phys.fuel && RaceK.fuel > 0 && !D.energy;
    let m = null; if (fuelOn) { const per = Strat.lapFuel(G, c); m = (per > 0 ? c.fuel / per : 99) - left; }
    const heat = c.heat || 88, eng = (c.pz || Pieces.ZERO).eng || 0, rt = raceT(G);
    const rainSoon = P.rainAt > rt && P.rainAt - rt < lt * 1.2 && P.peak > 0.6;
    const lw = W.lineWet(), wantWet = lw > 0.45 || (W.rain > 0.3 && W.wet > 0.25) || rainSoon;          // humidité de la trajectoire : c'est elle qui choisit la gomme
    let comp = 3;
    if (!wantWet) { const SP = G.stratPlan; comp = SP && SP.comps && SP.comps.length ? SP.comps[0] : Strat.pick ? Strat.pick(c, Math.max(1, left) * lt) : 1; if (comp == null || comp === 3) comp = 1; comp = Tyres.fold(comp); }
    const worn = (c.tire || 0) > 0.8 || !!c.flat, wrong = wantWet ? c.comp !== 3 : c.comp === 3 && lw < 0.2;
    const SP = G.stratPlan, planNow = !!(SP && SP.laps && SP.laps.length && SP.laps[0] <= c.lapNo);
    const box = !c.pit && left > 1.2 && (worn || wrong || planNow || (c.dmg || 0) > 45);
    return { ahead, behind, m, heat, eng, comp, box, worn, wrong, wantWet };
  }
  /* ---------- lignes réglables ---------- */
  const opt = (label, names, cur, set, hint, tip) => {
    const r = { label, val: T(names[cur]), dec: () => set(Math.max(0, cur - 1)), inc: () => set(Math.min(names.length - 1, cur + 1)), hint };
    if (tip != null && tip !== cur) { r.tip = T(names[tip]); r.take = () => set(tip); }
    return r;
  };
  const tipped = (r, tip, take) => { if (tip != null) { r.tip = tip; r.take = take; } return r; };
  function rowsOf(G, pg) {
    const c = G.player, D = G.curDisc || {}, pl = G.plan, rows = [], key = KEYS_PG[pg], a = adv(G);
    const act = (x) => () => { G.planAct(x); };
    const pitRow = () => tipped({ label: T('Arrêt ce tour'), val: T(G.pitReq ? 'DEMANDÉ' : 'NON'), dec: () => { if (G.pitReq) G.togglePit(); }, inc: () => { if (!G.pitReq) G.togglePit(); } }, a.box && !G.pitReq ? T('DEMANDÉ') : null, () => { if (!G.pitReq) G.togglePit(); });
    if (pl.tyres == null) Object.assign(pl, { tyres: 4, rep: 0, litres: Math.round(FUEL.tank / 2) });
    if (key === 'meteo') {
      if (!Rules.pits()) return rows;          // arène sans stands
      rows.push(pitRow());
      rows.push(tipped({ label: T('Gomme au prochain arrêt'), val: pl.tyres === 4 ? compTag(pl.comp) : T('pas de pneus'), dec: () => { if (pl.tyres !== 4) G.planAct('tyres:4'); else G.planAct('comp:' + Tyres.step(pl.comp, -1)); }, inc: () => { if (pl.tyres !== 4) G.planAct('tyres:4'); else G.planAct('comp:' + Tyres.step(pl.comp, 1)); }, hint: T('Pneus pluie conseillés au-dessus de 45 % d\'humidité de la piste') },
        pl.tyres !== 4 || pl.comp !== a.comp ? compName(a.comp) : null, () => { if (pl.tyres !== 4) G.planAct('tyres:4'); G.planAct('comp:' + a.comp); }));
      return rows;
    }
    if (pg === 0) {
      const L = plans(G, c), P = G.stratPlan;
      if (L.length) rows.push(tipped({ label: T('Plan de l\'ingénieur'), val: P ? 'ABC'[P.i] : '—', dec: () => applyPlan(G, Math.max(0, (P ? P.i : 1) - 1)), inc: () => applyPlan(G, Math.min(L.length - 1, P ? P.i + 1 : 0)), hint: T('A : le moins d\'arrêts ; B et C : un arrêt de plus, gommes plus tendres') }, !P ? 'A' : null, () => applyPlan(G, 0)));
      rows.push(pitRow());
      const TY = [4, 2, 0]; rows.push(opt(T('Pneus'), ['4 neufs', '2 neufs', 'Aucun'], Math.max(0, TY.indexOf(pl.tyres)), (i) => G.planAct('tyres:' + TY[i]), null, a.worn || a.wrong ? 0 : null));
      if (pl.tyres === 4) rows.push(tipped({ label: T('Gomme'), val: compTag(pl.comp) + (G.tyreSets ? ' · ' + Trains.state(G, pl.comp) : ''), dec: act('comp:' + Tyres.step(pl.comp, -1)), inc: act('comp:' + Tyres.step(pl.comp, 1)) }, pl.comp !== a.comp ? compName(a.comp) : null, act('comp:' + a.comp)));
      if (Phys.fuel && !RaceK.noRefuel && RaceK.fuel > 0) {
        rows.push(opt(T('Carburant'), ['Auto', 'Plein', 'Au litre'], pl.fuel | 0, (i) => G.planAct('fuel:' + i)));
        if (pl.fuel === 2) rows.push({ label: T('Litres à ajouter'), val: T('+{n} L', { n: Strat.litres(G) }), dec: act('lit:-' + FUEL.step), inc: act('lit:' + FUEL.step) });
      }
      rows.push(opt(T('Réparations'), ['Complètes', 'Rapides', 'Aucune'], pl.rep | 0, (i) => G.planAct('rep:' + i), null, (c.dmg || 0) > 35 || c.lost ? 0 : (c.dmg || 0) > 8 ? 1 : 2));
      if (c.S) {
        if (Sport.of(G).setup.includes('df')) rows.push({ label: T('Appui (à l\'arrêt)'), val: sg(pl.df | 0), dec: act('df:' + Math.max(-2, (pl.df | 0) - 1)), inc: act('df:' + Math.min(2, (pl.df | 0) + 1)) });
        rows.push({ label: T('Pression (à l\'arrêt)'), val: sg(pl.press | 0), dec: act('press:' + Math.max(-2, (pl.press | 0) - 1)), inc: act('press:' + Math.min(2, (pl.press | 0) + 1)) });
      }
    } else if (key === 'engine') {
      const save = a.heat > 112 || a.eng > 40 || (a.m != null && a.m < -0.3), fight = a.ahead < 1 || a.behind < 0.6;
      if (!D.energy && Sport.of(G).maps) rows.push(opt(T('Mode moteur'), ['Préservation', 'Normal', 'Puissance'], c.eng == null ? 1 : c.eng, (i) => { c.eng = i; }, T('Puissance : plus vite pendant 40 s environ, puis le moteur surchauffe et perd sa force. Préservation : il refroidit et casse moins'), save ? 0 : fight && a.heat < 104 && (a.m == null || a.m > 0.6) ? 2 : 1));
      if (!D.energy && Sport.of(G).maps && Phys.fuel && RaceK.fuel > 0) rows.push(opt(T('Mélange carburant'), ['Pauvre', 'Standard', 'Riche'], c.mix == null ? 1 : c.mix, (i) => { c.mix = i; }, T('Pauvre : 15 % de carburant en moins, un peu moins de puissance'), a.m == null ? null : a.m < -0.15 ? 0 : a.m > 1.5 && a.ahead < 1.5 ? 2 : 1));
      if (c.ers != null) rows.push(opt(T('Déploiement hybride'), ['Récupération', 'Équilibré', 'Dépassement'], c.ersMode == null ? 1 : c.ersMode, (i) => { c.ersMode = i; }, T('Dépassement : plus de poussée, la batterie se vide vite'), c.ers < 15 ? 0 : fight && c.ers > 30 ? 2 : 1));
      if (D.energy) rows.push(tipped({ label: T('Mode attaque'), val: c.attackT > 0 ? T('ACTIF {s} s', { s: Math.ceil(c.attackT) }) : T('{n} restant(s)', { n: c.attacks | 0 }), dec: () => {}, inc: () => G.attack(), hint: T('→ : déclencher (45 s de puissance en plus)') }, (c.attacks | 0) > 0 && !(c.attackT > 0) && a.ahead < 1.2 ? T('Déclencher') : null, () => G.attack()));
    } else if (key === 'radio') {
      return Radio.rows(G);
    } else if (key === 'car') {
      if (c.S && Sport.of(G).bias) rows.push(tipped({ label: T('Répartition de freinage'), val: sg(c.S.bias | 0) + ' ' + T(c.S.bias > 0 ? '(arrière)' : c.S.bias < 0 ? '(avant)' : '(base)'), dec: () => { c.S.bias = clamp((c.S.bias | 0) - 1, -5, 5); }, inc: () => { c.S.bias = clamp((c.S.bias | 0) + 1, -5, 5); }, hint: T('Vers l\'arrière : plus de freinage, voiture plus instable') }, (c.S.bias | 0) !== (Weather.wet > 0.4 ? -1 : 0) ? sg(Weather.wet > 0.4 ? -1 : 0) + ' ' + T(Weather.wet > 0.4 ? '(avant)' : '(base)') : null, () => { c.S.bias = Weather.wet > 0.4 ? -1 : 0; }));
    }
    return rows;
  }

  /* ---------- informations ---------- */
  function infoOf(G, pg) {
    const c = G.player, D = G.curDisc || {}, R = G.race, key = KEYS_PG[pg]; let h = '';
    const line = (a, b, cls) => '<div class="mi' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><b>' + b + '</b></div>';
    if (key === 'meteo') {
      /* radar : la pluie des prochains tours (d'après le plan de la météo), conditions, et ce qu'en dit l'ingénieur */
      const W = Weather, P = W.plan, rt = raceT(G), lt = lapOf(c) || lapRace(Track.def, D), n = clamp(R.laps - c.lapNo + 1, 1, 10);
      h += '<div class="ms">' + T('RADAR') + '</div><div class="mw">';
      for (let k = 0; k < n; k++) {
        const t = rt + (k + 0.5) * lt, r = k === 0 ? W.rain : P.rainAt >= 0 && t >= P.rainAt && t < P.rainEnd ? P.peak : 0;
        h += '<i' + (r > 0.08 ? ' style="background:rgba(77,181,255,' + (0.3 + 0.7 * r).toFixed(2) + ')"' : '') + '>' + T('T{l}', { l: c.lapNo + k }) + '</i>';
      }
      h += '</div>';
      h += line(T('Pluie'), W.rain > 0.08 ? pct(W.rain) : T('aucune'), W.rain > 0.08 ? 'on' : '');
      h += line(T('Piste'), T(W.wet > 0.45 ? 'mouillée' : W.wet > 0.15 ? 'humide' : 'sèche') + ' · ' + pct(W.wet), W.wet > 0.45 ? 'warn' : '');
      if (W.wet > 0.05 && W.dry > 0.08) h += line(T('Trajectoire'), T(W.lineWet() > 0.45 ? 'mouillée' : W.lineWet() > 0.15 ? 'humide' : 'sèche') + ' · ' + pct(W.lineWet()), W.lineWet() < 0.2 ? 'on' : '');
      h += line(T('Air / piste'), Math.round(W.tAir) + ' °C / ' + Math.round(W.tTrack) + ' °C');
      h += line(T('Vent'), Math.round(W.windSpd * 3.6) + ' km/h');
      if (hasEng(G) && Radio.text) { const x = Radio.text(G, 'qWeather'); if (x) h += '<div class="ms">' + T('INGÉNIEUR') + '</div><div class="mq">' + esc(x.t) + '</div>'; }
      return h;
    }
    if (key === 'strat') {
      const L = plans(G, c), P = G.stratPlan;
      if (L.length) h += '<div class="ms">' + T('PLANS DE L\'INGÉNIEUR') + '</div>' + L.map((p, i) => line('<i class="mp' + (P && P.i === i ? ' on' : '') + '">' + 'ABC'[i] + '</i>', planText(p), P && P.i === i ? 'on' : '')).join('');
      else h += '<div class="ms">' + T(Sport.of(G).stops === 'plan' ? 'Course trop courte pour un plan d\'arrêts' : 'Pas d\'arrêt prévu dans cette catégorie') + '</div>';
      const nx = P && P.laps.length ? P.laps[0] : null;
      if (nx != null) h += line(T('Fenêtre d\'arrêt'), T('tours {a} à {b}', { a: Math.max(c.lapNo, nx - 2), b: Math.min(R.laps - 1, nx + 2) }));
      if (!c.pit) { const e = exitEst(G, c); h += line(T('Arrêt maintenant'), T('{s} s perdues · ressortie P{p}', { s: e.loss.toFixed(1), p: e.pos })); }
      if (RaceK.mstop && !c.svcStops) h += line(T('Règle'), T('arrêt obligatoire à faire'), 'warn');
      if (Tyres.two(G) && c.compsUsed && c.compsUsed.size < 2 && !(G.maxWet > 0.3)) h += line(T('Règle'), T('deuxième gomme à monter'), 'warn');
    } else if (key === 'engine') {
      if (c.ers != null) h += line(T('Batterie hybride'), '<u class="mg"><i style="width:' + Math.round(c.ers) + '%"></i></u> ' + Math.round(c.ers) + ' %', c.ers < 10 ? 'warn' : '');
      if (D.energy && c.energy != null) h += line(T('Batterie'), '<u class="mg"><i style="width:' + Math.round(c.energy) + '%"></i></u> ' + Math.round(c.energy) + ' %', c.energy < 10 ? 'warn' : '');
      if (Phys.fuel && RaceK.fuel > 0 && !D.energy) {
        const per = Strat.lapFuel(G, c), left = Strat.left(G, c), can = per > 0 ? c.fuel / per : 99, m = can - left;
        h += line(T('Carburant'), T('{f} L · {n} tours', { f: FUEL.txt(c.fuel), n: can.toFixed(1) }));
        h += line(T('Marge à l\'arrivée'), (m >= 0 ? '+' : '') + m.toFixed(1) + ' ' + T('tour(s)'), m < 0 ? 'warn' : '');
      }
      if (G._drsOn) {          // audit 8 (lot D) : réglages du DRS (tour d'ouverture, écart, mode)
        const C = G._drsC || Drs.cfg(G), z = Drs.zones(), st = c.drs ? T('OUVERT') : c.drsOk ? T(C.mode === 2 ? 'autorisé : appuie dans la zone' : 'disponible dans la zone') : c.lapNo < C.lap ? T('à partir du tour {n}', { n: C.lap }) : isFinite(c.drsGap) ? T('écart à la détection {g} s (il faut moins de {m} s)', { g: c.drsGap.toFixed(2), m: C.gap }) : '—';
        h += line(T('Aileron mobile'), st, c.drs ? 'ok' : ''); h += line(T('Zones'), String(z.length));
      }
      if (G._p2p) h += line(T(G._push ? G._push.lab : 'Push-to-pass'), c.p2pT > 0 ? T('ACTIF {s} s', { s: Math.ceil(c.p2pT) }) : T('{s} s de réserve', { s: Math.ceil(c.p2pLeft || 0) }), c.p2pT > 0 ? 'ok' : '');
      if (Phys.sim || c.eng === 2) h += line(T('Température moteur'), Math.round(c.heat || 88) + ' °C', (c.heat || 0) > 118 ? 'warn' : '');
    } else if (key === 'radio') {
      h += Radio.info(G);
    } else {
      const ty = typeof HudX !== 'undefined' && HudX.tyres ? HudX.tyres(c) : [];
      h += '<div class="ms">' + T('PNEUS (USURE)') + ' · ' + compName(c.comp) + ' · ' + T('{n} tours', { n: Math.max(0, (c.lapNo || 1) - Math.max(1, c.lastPitLap)) }) + (c.S ? ' · ' + T('pression {p}', { p: sg(c.S.press | 0) }) : '') + '</div><div class="mt">';
      for (const [n, w, temp] of ty) h += '<div class="' + (w > 0.75 ? 'warn' : '') + '"><small>' + T(n) + '</small><b>' + pct(w) + '</b><em>' + (Phys.temp ? Math.round(temp) + '°' : '') + '</em></div>';
      h += '</div>' + (Phys.temp ? line(T('Cœur des pneus'), Math.round(c.tt || 0) + ' °C · ' + T('idéal {t} °C', { t: (COMP[c.comp] || COMP[1]).topt })) : '');
      const z = c.dz || {}, lost = c.lost || 0, dm = (v) => Math.round(v || 0) + ' %';
      h += '<div class="ms">' + T('DÉGÂTS') + ' · ' + dm(c.dmg) + '</div>';
      /* pièce par pièce (05o-pieces.js) : l'avant, l'arrière et le moteur toujours, les autres dès qu'elles sont touchées */
      const Q = c.pz || Pieces.ZERO;
      for (const k of PIECES) {
        const v = Q[k], gone = (k === 'fw' && lost & (1 << PART.splitter)) || (k === 'rw' && lost & (1 << PART.wing));
        if (v < 5 && !gone && k !== 'fw' && k !== 'rw' && k !== 'eng') continue;
        h += line(T(pieceName(c, k)), gone ? T('perdu') : dm(v), v > 25 || gone ? 'warn' : '');
      }
      void z;
      h += line(T('Suspension, alignement'), Math.abs(c.pull || 0) < 0.02 ? T('alignée') : T(c.pull > 0 ? 'tire à gauche' : 'tire à droite'), Math.abs(c.pull || 0) >= 0.02 ? 'warn' : '');
      if (c.flat) h += line(T('Crevaison'), T('OUI'), 'warn');
      if (Phys.sim || c.eng === 2) h += line(T('Moteur'), Math.round(c.heat || 88) + ' °C' + ((c.grille || 0) > 0.05 ? ' · ' + T('calandre {p}', { p: pct(c.grille) }) : ''), (c.heat || 0) > 118 ? 'warn' : '');
    }
    return h;
  }

  /* ---------- affichage ---------- */
  /* pas de page Radio dans les séries sans ingénieur à la radio */
  const hasEng = (G) => { const id = (G.curDisc || {}).id; return !RADIO_NONE.has(id) && !RADIO_ONEWAY.has(id); };
  const off = (G, i) => (KEYS_PG[i] === 'radio' && !hasEng(G)) || Sport.noPage(G, KEYS_PG[i]);
  function turn(G, d) { do page = (page + d + PAGES.length) % PAGES.length; while (off(G, page)); }
  function draw(G) {
    const el = $('mfd'); if (!el) return;
    for (let i = 0; i < PAGES.length && off(G, page); i++) page = (page + 1) % PAGES.length;
    const rows = rowsOf(G, page); sel[page] = clamp(sel[page], 0, Math.max(0, rows.length - 1));
    const pad = !!(Input.state && Input.state.pad), touch = !pad && document.body.classList.contains('touch');
    let h = '<div class="mh">' + TABS.map((p, i) => off(G, i) ? '' : '<span class="tab' + (i === page ? ' on' : '') + '" data-mf="p:' + i + '">' + (i + 1) + ' ' + T(p) + '</span>').join('') + (document.body.classList.contains('touch') ? '<span class="tab tx" data-mf="x:0" aria-label="' + esc(T('Fermer')) + '">✕</span>' : '') + '</div><div class="mcorps">';
    rows.forEach((r, i) => { h += '<div class="mr' + (i === sel[page] ? ' sel' : '') + '" data-mf="r:' + i + '"><span>' + esc(r.label) + '</span><b data-mf="d:' + i + '">‹</b><em>' + r.val + '</em><b data-mf="i:' + i + '">›</b><i class="mk' + (r.tip ? '' : ' off') + '"' + (r.tip ? ' data-mf="t:' + i + '" title="' + esc(T('Conseil de l\'ingénieur : {t}', { t: r.tip })) + '"' : '') + '>★</i></div>'; });
    const hr = rows[sel[page]];
    if (hr && hr.tip) h += '<div class="mhint mtip">★ ' + esc(T('Ingénieur : {t}', { t: hr.tip })) + ' · ' + esc(T(pad ? 'Y pour suivre' : touch ? 'touche ★ pour suivre' : 'Entrée pour suivre')) + '</div>';
    if (hr && hr.hint) h += '<div class="mhint">' + esc(hr.hint) + '</div>';
    h += infoOf(G, page) + '</div><div class="mf">' + T(pad ? 'Croix ↑↓ choisir · ←→ régler · Y conseil · LB RB page · L3 fermer' : touch ? 'Touche ‹ › pour régler · ★ pour suivre l\'ingénieur · ✕ pour fermer' : 'I K choisir · J L régler · Entrée conseil · O page · U fermer') + '</div>';
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
    /* ce que montre l'écran du volant en vue cockpit (15zb-vehicules.js) */
    const strip = (x) => String(x == null ? '' : x).replace(/<[^>]*>/g, '');
    scr = { page: (page + 1) + ' · ' + T(PAGES[page]), label: hr ? hr.label : '', val: hr ? strip(hr.val) : '', tip: hr && hr.tip ? strip(hr.tip) : '' };
    scr.k = page + '|' + sel[page] + '|' + scr.val + '|' + scr.tip + '|' + scr.page;
  }
  function setOpen(G, v) {
    const was = open; open = !!v && inRace(G); const el = $('mfd'); if (el) el.classList.toggle('on', open); document.body.classList.toggle('mfd', open);
    if (open) { drawT = 9; draw(G); } else scr = null;
    if (open !== was && typeof Cockpit !== 'undefined' && Cockpit.press) Cockpit.press('open');
  }
  function nav(G, k) {
    const rows = rowsOf(G, page), r = rows[sel[page]];
    if (k === 'up') sel[page] = Math.max(0, sel[page] - 1);
    else if (k === 'down') sel[page] = Math.min(rows.length - 1, sel[page] + 1);
    else if (k === 'left' && r) r.dec(); else if (k === 'right' && r) r.inc();
    else if (k === 'next') turn(G, 1); else if (k === 'prev') turn(G, -1);
    else if (k === 'ok') { if (r && r.take) r.take(); else if (r && KEYS_PG[page] === 'radio') r.inc(); }
    if (typeof Cockpit !== 'undefined' && Cockpit.press) Cockpit.press(k);
    drawT = 9; draw(G);
  }
  /* chaque image (Game.updateHud) : manette, rafraîchissement 4 fois par seconde, suivi du plan après un arrêt */
  function tick(G, dt) {
    follow(G);
    if (open && !inRace(G)) setOpen(G, false);
    if (!open) { prevPad = {}; return; }
    const g = Input.firstPad ? Input.firstPad() : null;
    if (g) {
      const map = { 12: 'up', 13: 'down', 14: 'left', 15: 'right', 4: 'prev', 5: 'next', 3: 'ok' };
      for (const i in map) { const on = !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5)); if (on && !prevPad[i]) nav(G, map[i]); prevPad[i] = on; }
    }
    drawT += dt; if (drawT >= 0.25) { drawT = 0; draw(G); }
  }

  /* ---------- clavier, souris ---------- */
  const typing = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  const KEYS = { KeyI: 'up', KeyK: 'down', KeyJ: 'left', KeyL: 'right', KeyO: 'next' };
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || typing(e) || Input.actionOf(e.code)) return;
    const G = Game;
    if (e.code === 'KeyU' && !e.repeat) { if (open || inRace(G)) { e.preventDefault(); setOpen(G, !open); } return; }
    if (!open) return;
    if (KEYS[e.code]) { e.preventDefault(); nav(G, KEYS[e.code]); return; }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); nav(G, 'ok'); return; }
    const d = /^Digit([1-5])$/.exec(e.code); if (d && !e.repeat) { e.preventDefault(); if (off(G, +d[1] - 1)) return; page = +d[1] - 1; drawT = 9; draw(G); }
  }, true);
  document.addEventListener('pointerdown', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('#mfd [data-mf]') : null; if (!t || !open) return;
    e.preventDefault(); e.stopPropagation(); const [k, v] = t.dataset.mf.split(':'), G = Game;
    if (k === 'p') { page = +v; drawT = 9; draw(G); return; }
    if (k === 'x') { setOpen(G, false); return; }
    sel[page] = +v; if (k === 'd') nav(G, 'left'); else if (k === 'i') nav(G, 'right'); else if (k === 't') nav(G, 'ok'); else { drawT = 9; draw(G); }
  }, true);
  Input.setCapture((i) => open && PAD_CAP.has(i));
  /* écran tactile (finitions 9) : un bouton rond dans la barre du haut en course (pause, caméra, flashback…) ouvre et ferme l'écran */
  const tbar = $('tBar');
  if (tbar) {
    const tb = document.createElement('div'); tb.id = 'btnMfd'; tb.className = 'tbb'; tb.setAttribute('role', 'button'); tb.dataset.lab = 'Écran multifonction'; tb.setAttribute('aria-label', T('Écran multifonction'));
    tb.innerHTML = '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2.2"/><path d="M7 9.5h6M7 12.8h10M9 21h6M12 17v4"/></svg>';
    tb.addEventListener('pointerdown', (e) => { if (document.body.classList.contains('layedit')) return; e.preventDefault(); e.stopPropagation(); setOpen(Game, !open); });
    tbar.insertBefore(tb, $('tbFs') || null);
  }
  const el = document.createElement('div'); el.id = 'mfd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'MFD'); document.body.appendChild(el);

  return { tick, plans, exitEst, adv, rowsOf, screen: () => scr, toggle: (G) => setOpen(G, !open), close: (G) => setOpen(G, false), nav, get open() { return open; }, get page() { return page; }, set page(v) { page = clamp(v | 0, 0, PAGES.length - 1); }, PAGES };
})();
