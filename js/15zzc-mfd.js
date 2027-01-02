'use strict';
/* =====================================================================
   Menu rapide en course (docs/ECRAN.md), sans lâcher le volant
   - clavier : les flèches (ou E) l'ouvrent. ↑ ↓ choisissent, ← → règlent ; tout en haut, les onglets : ← → changent de page, ↑ ferme.
     Quatre touches suffisent ; Entrée suit le conseil de l'ingénieur ou valide, 1 à 5 vont droit à une page ;
   - manette : la même chose avec la croix, Y pour Entrée, L3 bref ouvre et ferme (L3 maintenu : classement plein écran, 15zzb) ;
   - doigt : le bouton MENU au-dessus du frein, puis de grandes touches ; la page défile.
   C'est le SEUL endroit où l'on demande un arrêt au stand (Game.pitAct, 15-game.js).
   Cinq pages :
   1. Arrêt : la demande, la fenêtre d'arrêt, la place à la sortie des stands, les plans A / B / C et tout ce que l'équipe fera (Game.plan) ;
   2. Météo : le radar, que l'on avance tour par tour ;
   3. Moteur et énergie ; 4. Voiture : schéma, pneus, dégâts, freins, flashback, replacer ; 5. Radio (15zzd-radio.js).
   Les effets sont dans la physique (05-car.js : PU ; 05b-mech.js : chauffe ; 15-game.js : consommation ; 15p-cats2.js : hybride ;
   15n-race.js : aileron mobile par zones) et s'appliquent aussi aux adversaires.
   ===================================================================== */
const MFD = (() => {
  const PAGES = ['ARRÊT', 'MÉTÉO', 'MOTEUR', 'VOITURE', 'RADIO'], KEYS_PG = ['strat', 'meteo', 'engine', 'car', 'radio'];
  const ICON = ['<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l3 3 5.5-5.500a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.500z"/>', '<path d="M7 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.500A3.3 3.3 0 0 1 17 15M9 18l-1 2M13 18l-1 2M17 18l-1 2"/>', '<path d="M13 3 6 13h5l-1 8 7-10h-5z"/>', '<path d="M4 15v-3l2-5h12l2 5v3zM4 12h16M7 15v2.500M17 15v2.5"/>', '<path d="M5 13v-1a7 7 0 0 1 14 0v1M5 13h3v5H5zM16 13h3v5h-3zM19 18c0 2-2 3-5 3"/>'];
  let open = false, page = 0, sel = [0, 0, 0, 0, 0], drawT = 9, prevY = false, scr = null, ahead = 0, tap = false;          // sel −1 : les onglets · ahead : tours d'avance du radar
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const sg = (d) => (d > 0 ? '+' + d : d < 0 ? '−' + (-d) : '0');
  const pct = (x) => fmtPct(clamp(x, 0, 1) * 100);          /* B61 */
  const lapOf = (x) => (x && isFinite(x.lastLap) && x.lastLap > 0 && x.lastLap < 1e6 ? x.lastLap : 0);
  const inRace = (G) => { const R = G.race; return !!(G.player && R && R.state !== 'menu' && (R.state !== 'qualy' || (G.qualy && (G.qualy.phase === 'out' || G.qualy.phase === 'lap'))) && !G.paused && !Replay.on.v && !Photo.on && !Flashback.on && !(G.overlayOpen && G.overlayOpen())); };
  const qu = (G) => G.race.state === 'qualy';          // qualifications : une seule page, ce qui sert pendant un tour lancé
  const compName = (k) => T(Tyres.info(k).name);
  const compTag = (k) => '<i class="mc" style="background:' + Tyres.info(k).col + '"></i>' + compName(k);

  /* ---------- stratégie : plans de l'ingénieur ---------- */
  function plans(G, c) {
    const R = G.race, D = G.curDisc || {}, left = Strat.left(G, c), wet = Weather.lineWet() > 0.3 || Weather.rain > 0.1;
    if (R.laps < 3 || left < 1.5 || !Strat.stops || (Sport.of(G).stops !== 'plan' && RaceK.mode !== 1 && !RaceK.mstop)) return [];          // sport sans arrêt prévu : pas de plan
    const st = Strat.stops(G, c, left), nMin = st.later, lapT = lapRace(Track.def, D), now = c.lapNo;
    const need2 = Tyres.twoDue(G, c) && !wet && !!c.compsUsed && c.compsUsed.size < 2, needStop = RaceK.mstop && R.laps >= 4 && !c.svcStops;          // N-A1/N-A5 : même règle que la pénalité, dès 5 tours
    const refuel = Phys.fuel && !RaceK.noRefuel && RaceK.fuel > 0, out = [], seen = new Set();
    for (let n of [nMin, nMin + 1, nMin + 2]) {
      if ((need2 || needStop) && n === 0) n = 1;          // jamais de plan « Sans arrêt » quand un arrêt est obligatoire
      if (n > 5 || seen.has(n)) continue; seen.add(n);
      if (n === 0) { out.push({ n: 0, laps: [], comps: [], litres: [] }); continue; }
      let first = left / (n + 1); if (st.reach < 99) first = Math.min(first, Math.max(1, st.reach - 0.5));
      const rem = left - first, laps = [], comps = [], litres = [];
      for (let k = 0; k < n; k++) laps.push(clamp(Math.round(now + first + rem * k / n), now, R.laps - 1));
      for (let k = 0; k < n; k++) {
        const stint = rem / n, ck = wet ? Tyres.best(Math.max(Weather.lineWet(), 0.5)) : Strat.pick(c, stint * lapT);
        comps.push(ck == null ? 1 : ck);
        if (refuel) litres.push(Math.round(Math.min(FUEL.tank, Strat.fuelNeed(G, c, (n - k) * stint) - (k === 0 ? Math.max(0, c.fuel - first * Strat.lapFuel(G, c)) : 0))));
      }
      if (need2 && comps.every((k) => c.compsUsed.has(k))) comps[comps.length - 1] = c.comp === 1 ? 2 : 1;          // règle des deux gommes
      out.push({ n, laps, comps, litres });
    }
    return out.slice(0, 3);
  }
  function planText(p) {
    if (!p.n) return T('Sans arrêt');
    return T(p.n > 1 ? '{n} arrêts' : '{n} arrêt', { n: p.n }) + ' · ' + p.laps.map((l, i) => T('tour {l} ({c})', { l, c: compName(p.comps[i]).toLowerCase() })).join(', ');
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
    const lane = Math.max(0, len / CFG.pit.limit - len / v) + 3, svc = G.serviceTime ? G.serviceTime(c) : G.planTime ? G.planTime(c, G.fuelAdd(c)) : CFG.pit.base, loss = lane + svc;          // N-A4 : estimation = durée réelle du service, minimum d'arrêt compris
    let pos = c.rank, fr = null, bk = null;          // fr, bk : les voitures juste devant et juste derrière à la sortie, et leur écart
    for (const o of G.order) {
      if (o === c || o.gone || o.out || o.finished) continue; const d = c.dist - o.dist, g = d / v - loss; if (d > 0 && g < 0) pos++;
      if (o.pit) continue; if (g < 0 && (!fr || -g < fr.g)) fr = { tag: o.tag, g: -g }; else if (g >= 0 && (!bk || g < bk.g)) bk = { tag: o.tag, g };
    }
    return { loss, svc, pos, fr, bk };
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
    const lw = W.lineWet(), wantWet = !Tyres.dry(D) && !Tyres.locked(G) && (Tyres.best(lw, D) != null || (W.rain > 0.3 && W.wet > 0.25) || rainSoon);          // humidité de la trajectoire : au-delà de Tyres.best, les pneus pluie (ou intermédiaires) sont plus rapides
    let comp = wantWet && Tyres.best(W.rain > 0.3 || rainSoon ? Math.max(lw, P.peak * 0.9) : lw, D) || 3;          // sous l'averse, l'eau monte encore : la gomme pour ce qui vient
    if (Tyres.locked(G)) comp = c.comp;
    else if (!wantWet) { const SP = G.stratPlan; comp = SP && SP.comps && SP.comps.length ? SP.comps[0] : Strat.pick ? Strat.pick(c, Math.max(1, left) * lt) : 1; if (comp == null || Tyres.rain(comp)) comp = 1; comp = Tyres.fold(comp); }
    const worn = (c.tire || 0) > 0.8 || !!c.flat, wrong = Tyres.locked(G) ? false : wantWet ? !Tyres.rain(c.comp) || (c.comp === 4 && comp === 3 && lw > 0.55) : Tyres.rain(c.comp) && lw < 0.17;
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
    if (!qu(G)) return lignes(G, pg); const Q = G.qualy, rows = lignes(G, 2).filter((r) => r.label !== T('Mélange carburant')).concat(lignes(G, 3)), back = () => { setOpen(G, false); Qualy.skip(G); };
    if (Q && Q.gar && Q.clock < Q.D) rows.unshift({ big: 1, label: T('Rentrer au garage'), val: T('RENTRER'), ok: back, dec: () => {}, inc: back }); for (const r of rows) { r.tip = null; r.take = null; } return rows;
  }
  function lignes(G, pg) {
    const c = G.player, D = G.curDisc || {}, pl = G.plan, rows = [], key = KEYS_PG[pg], a = adv(G);
    const act = (x) => () => { G.planAct(x); };
    const none = Sport.of(G).stops === 'none';          // sport sans arrêt prévu : on ne rentre que pour réparer
    const pitRow = () => tipped({ big: 1, on: G.pitReq, label: T(none ? 'Rentrer réparer' : 'S\'arrêter ce tour'), val: T(G.pitReq ? 'DEMANDÉ ✓' : 'DEMANDER'), ok: () => G.togglePit(), dec: () => { if (G.pitReq) G.togglePit(); }, inc: () => { if (!G.pitReq) G.togglePit(); } }, a.box && !G.pitReq ? T('rentre à ce tour') : null, () => { if (!G.pitReq) G.togglePit(); });
    if (pl.tyres == null) Object.assign(pl, { tyres: 4, rep: 0, litres: Math.round(FUEL.tank / 2) });
    if (key === 'meteo') {
      const n = clamp(G.race.laps - c.lapNo + 1, 1, 10); ahead = clamp(ahead, 0, n - 1);
      rows.push({ label: T('Avancer le radar'), val: ahead ? T(ahead > 1 ? 'dans {n} tours' : 'dans {n} tour', { n: ahead }) : T('maintenant'), dec: () => { ahead = Math.max(0, ahead - 1); }, inc: () => { ahead = Math.min(n - 1, ahead + 1); } });
      if (!Rules.pits() || Tyres.locked(G) || Tyres.list().length < 2) return rows;          // arène sans stands, pneus choisis sur la grille, pneu unique
      rows.push(tipped({ label: T('Gomme au prochain arrêt'), val: pl.tyres === 4 ? compTag(pl.comp) : T('pas de pneus'), dec: () => { if (pl.tyres !== 4) G.planAct('tyres:4'); else G.planAct('comp:' + Tyres.step(pl.comp, -1)); }, inc: () => { if (pl.tyres !== 4) G.planAct('tyres:4'); else G.planAct('comp:' + Tyres.step(pl.comp, 1)); }, hint: T(Tyres.inter() ? 'Intermédiaires au-dessus de 17 % d\'humidité, pluie au-dessus de 45 %. Sans choix de ta part, l\'équipe suit la piste' : 'Au-dessus de 30 % d\'humidité, les pneus pluie vont plus vite. Sans choix de ta part, l\'équipe suit la piste') },
        pl.tyres !== 4 || pl.comp !== a.comp ? compName(a.comp) : null, () => { if (pl.tyres !== 4) G.planAct('tyres:4'); G.planAct('comp:' + a.comp); }));
      return rows;
    }
    if (pg === 0) {
      const L = plans(G, c), P = G.stratPlan; let plan = null;
      if (L.length) plan = tipped({ label: T('Plan de l\'ingénieur'), val: P ? 'ABC'[P.i] : '—', dec: () => applyPlan(G, Math.max(0, (P ? P.i : 1) - 1)), inc: () => applyPlan(G, Math.min(L.length - 1, P ? P.i + 1 : 0)), hint: T('A : le moins d\'arrêts ; B et C : un arrêt de plus, gommes plus tendres') }, !P ? 'A' : null, () => applyPlan(G, 0));
      rows.push(pitRow()); if (plan) rows.push(plan);
      const TY = [4, 2, 0]; rows.push(opt(T('Pneus'), ['4 neufs', '2 neufs', 'Aucun'], Math.max(0, TY.indexOf(pl.tyres)), (i) => G.planAct('tyres:' + TY[i]), null, a.worn || a.wrong ? 0 : null));
      { const al = Trains.left(G); if (al) rows.push({ label: T('Allocation de trains'), val: T('{p} prime · {o} option', { p: al.prime, o: al.opt }) + (c._optTire ? ' · ' + T('option montée') : ''), dec: () => { pl.opt = 0; }, inc: () => { if (al.opt > 0) { pl.opt = 1; pl.tyres = 4; } }, hint: T('← train prime au prochain arrêt · → train option (plus tendre, s\'use plus vite). Allocation épuisée : on remonte le train le moins usé.') }); }          // volet D
      if (pl.tyres === 4 && Tyres.list().length > 1 && !Tyres.locked(G)) rows.push(tipped({ label: T('Gomme'), val: compTag(pl.comp) + (G.tyreSets ? ' · ' + Trains.state(G, pl.comp) : ''), dec: act('comp:' + Tyres.step(pl.comp, -1)), inc: act('comp:' + Tyres.step(pl.comp, 1)) }, pl.comp !== a.comp ? compName(a.comp) : null, act('comp:' + a.comp)));
      if (Phys.fuel && !RaceK.noRefuel && RaceK.fuel > 0) {
        rows.push(opt(T('Carburant'), ['Auto', 'Plein', 'Au litre', 'Aucun'], pl.fuel | 0, (i) => G.planAct('fuel:' + i)));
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
      if (D.energy && D.atk !== false) rows.push(tipped({ label: T('Mode attaque'), val: c.attackT > 0 ? T('ACTIF {s} s', { s: Math.ceil(c.attackT) }) : T('{n} restant(s)', { n: c.attacks | 0 }), dec: () => {}, inc: () => G.attack(), hint: T('→ : déclencher (45 s de puissance en plus)') }, (c.attacks | 0) > 0 && !(c.attackT > 0) && a.ahead < 1.2 ? T('Déclencher') : null, () => G.attack()));
    } else if (key === 'radio') {
      const L = Radio.rows(G), q = T('Demander'); for (const r of L) if (r.val === q) r.ok = r.inc;          // une question : un seul bouton
      return L;
    } else if (key === 'car') {
      if (c.S && Sport.of(G).bias) rows.push(tipped({ label: T('Répartition de freinage'), val: sg(c.S.bias | 0) + ' ' + T(c.S.bias > 0 ? '(arrière)' : c.S.bias < 0 ? '(avant)' : '(base)'), dec: () => { c.S.bias = clamp((c.S.bias | 0) - 1, -5, 5); }, inc: () => { c.S.bias = clamp((c.S.bias | 0) + 1, -5, 5); }, hint: T('Vers l\'arrière : plus de freinage, voiture plus instable') }, (c.S.bias | 0) !== (Weather.wet > 0.4 ? -1 : 0) ? sg(Weather.wet > 0.4 ? -1 : 0) + ' ' + T(Weather.wet > 0.4 ? '(avant)' : '(base)') : null, () => { c.S.bias = Weather.wet > 0.4 ? -1 : 0; }));
    }
    if (key === 'car' && G.race.state === 'green') {
      const go = (label, act, val) => ({ label, val, ok: act, dec: () => {}, inc: act });
      if (!Flashback.why()) rows.push(go(T('Flashback'), () => Flashback.open(), Flashback.left === Infinity ? T('revenir en arrière') : T('{n} restant(s)', { n: Flashback.left })));
      if (!c.out && !c.finished && !c.pit) rows.push(go(T('Voiture bloquée'), () => { setOpen(G, false); G.replacePlayer(); }, T('replacer')));
    }
    return rows;
  }

  /* ---------- la fenêtre d'arrêt : la course en une barre, avec le meilleur moment, la limite des pneus ou de l'essence, et ta voiture ---------- */
  function fenetre(G, c, L) {
    const R = G.race, P = G.stratPlan, nx = P ? P.laps[0] : L.length && L[0].n ? L[0].laps[0] : null, x = (l) => clamp((l - 1) / R.laps * 100, 0, 100).toFixed(1), me = 1 + (c.dist || 0) / Track.total;
    const o = Strat.stops(G, c, Strat.left(G, c)), end = o.reach < 99 ? me + o.reach : null; let a = 0, b = 0, h = '';
    if (nx != null) { a = Math.max(1, nx - 2); b = Math.min(R.laps - 1, nx + 2); if (end != null) b = Math.max(a, Math.min(b, Math.floor(end))); }
    h += '<div class="mfen" style="--ici:' + x(me) + '%">' + (nx != null ? '<i style="left:' + x(a) + '%;width:' + (x(b + 1) - x(a)).toFixed(1) + '%"></i>' : '') + (end != null ? '<b style="left:' + x(end) + '%"></b>' : '') + '<em style="left:' + x(me) + '%"></em></div>';
    const st = nx == null ? T('Aucun arrêt nécessaire') : c.lapNo < a ? T('Fenêtre : tours {a} à {b}', { a, b }) : c.lapNo <= b ? T('Fenêtre ouverte, jusqu\'au tour {b}', { b }) : T('Fenêtre dépassée : rentre vite');
    return h + '<div class="mfl"><span>' + T('T{l}', { l: 1 }) + '</span><b class="' + (nx == null ? '' : c.lapNo < a ? 'on' : c.lapNo <= b ? 'ok' : 'warn') + '">' + st + '</b><span>' + T('T{l}', { l: R.laps }) + '</span></div>';
  }
  /* coût estimé de l'arrêt en carrière */
  function planCost(G, c) {
    if (G.mode !== 'career') return 0; const pl = G.plan, ty = c.flat && !pl.tyres ? 2 : pl.tyres, fx = (pl.rep | 0) === 0 ? c.dmg : (pl.rep | 0) === 1 ? c.dmg * 0.6 : 0;
    return Math.round(G.pitK() * (Math.round((fx * CFG.eco.repairPerPct + CFG.eco.tireChange * ty / 4) * (1 - CFG.eco.up.crew.repair * G.profile.up.crew)) + Math.round(COMP[ty === 4 ? pl.comp : c.comp].price * ty / 4) + Math.round(G.fuelAdd(c) * FUEL.price)));
  }
  /* ---------- le radar : le circuit au centre, la pluie qui arrive avec le vent ; les distances sont des tours (l'anneau : 2 tours).
     Tout vient du plan de la météo (Weather.plan) : ce que le radar montre au tour choisi est ce qui tombera ---------- */
  let trk = null, trkDef = null;
  function radar(G, t) {
    if (trkDef !== Track.def || !trk) {
      trkDef = Track.def; const q = [], f = {}; for (let i = 0; i < 60; i++) { Track.frame(i * Track.total / 60, f); q.push([f.x, f.z]); }
      const xs = q.map((p) => p[0]), zs = q.map((p) => p[1]), x0 = (Math.min(...xs) + Math.max(...xs)) / 2, z0 = (Math.min(...zs) + Math.max(...zs)) / 2, k = 22 / Math.max(...q.map((p) => Math.hypot(p[0] - x0, p[1] - z0)));
      trk = q.map((p) => ((p[0] - x0) * k).toFixed(1) + ',' + ((p[1] - z0) * k).toFixed(1)).join(' ');
    }
    const W = Weather, P = W.plan, lt = lapOf(G.player) || lapRace(Track.def, G.curDisc), sp = Math.hypot(W.windX, W.windZ) || 1, ux = -W.windX / sp, uz = -W.windZ / sp, px = 15; let cl = '';
    if (P.rainAt >= 0 && P.rainEnd > t) {
      const a = Math.max(-70, (P.rainAt - t) / lt * px), b = Math.min(70, (P.rainEnd - t) / lt * px), rnd = mulberry32(7 + Math.round(P.peak * 1000)), off = Math.round(((P.rainAt - t) / lt * px) % 11);
      for (let s = P.rainAt - t < -4 * lt ? a + off : a; s < b; s += 11) for (let v = -63; v <= 63; v += 13) {
        const n = rnd(), r = 8 + 5 * n, d = Math.min(b - Math.min(r, (b - a) / 2), Math.max(a + Math.min(r, (b - a) / 2), s + 5 * rnd())), w = v + 6 * rnd(), I = P.peak * (0.75 + 0.4 * n);
        cl += '<circle cx="' + (ux * d - uz * w).toFixed(0) + '" cy="' + (uz * d + ux * w).toFixed(0) + '" r="' + r.toFixed(0) + '" fill="' + (I > 0.85 ? '#a45cff' : I > 0.6 ? '#2f7bff' : '#4db5ff') + '"/>';
      }
    }
    return '<svg class="mrad" viewBox="-62 -62 124 124" aria-hidden="true"><defs><clipPath id="mradC"><circle r="59"/></clipPath></defs><circle r="60" class="f"/><g clip-path="url(#mradC)" opacity=".62">' + cl + '</g><circle r="30" class="g"/><path d="M-60 0H60M0-60V60" class="g"/><polygon points="' + trk + '" class="t"/>' +
      (W.windSpd >= 0.5 ? '<path d="M-5 0h10m-4-4 4 4-4 4" class="w" transform="translate(' + (ux * 50).toFixed(0) + ' ' + (uz * 50).toFixed(0) + ') rotate(' + (Math.atan2(W.windZ, W.windX) * 57.3).toFixed(0) + ')"/>' : '') + '</svg>';
  }

  /* page Arrêt : ce qui décide de s'arrêter, juste sous la demande, visible sans défiler même au téléphone */
  function hautArret(G) {
    const c = G.player; let h = Sport.of(G).stops === 'plan' ? fenetre(G, c, plans(G, c)) : '';
    if (!c.pit) { const e = exitEst(G, c); h += '<div class="mi' + (e.pos > c.rank ? '' : ' ok') + '"><span>' + T('Si tu rentres maintenant') + '</span><b>P' + c.rank + ' → P' + e.pos + ' · −' + dec(e.loss, 1) + ' s</b></div>'; }
    return h;
  }

  /* ---------- informations ---------- */
  function infoOf(G, pg) {
    const c = G.player, D = G.curDisc || {}, R = G.race, key = KEYS_PG[pg]; let h = '';
    const line = (a, b, cls) => '<div class="mi' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><b>' + b + '</b></div>';
    if (qu(G)) return line(T('Pneus'), compName(c.comp) + ' · ' + pct(c.tire || 0) + (Phys.temp ? ' · ' + Math.round(c.tt || 0) + ' °C' : ''), (c.tire || 0) > 0.6 ? 'warn' : '') + (c.ers != null ? line(T('Batterie hybride'), fmtPct(c.ers), c.ers < 10 ? 'warn' : '') : '') + line(T('Piste'), T(Weather.lineWet() > 0.45 ? 'mouillée' : Weather.lineWet() > 0.15 ? 'humide' : 'sèche') + ' · ' + Math.round(Weather.tTrack) + ' °C');
    if (key === 'meteo') {
      const W = Weather, P = W.plan, rt = raceT(G), lt = lapOf(c) || lapRace(Track.def, D), n = clamp(R.laps - c.lapNo + 1, 1, 10), tv = Math.round((rt + ahead * lt) / 2) * 2;
      const at = (t) => (P.rainAt >= 0 && t >= P.rainAt && t < P.rainEnd ? P.peak : 0);
      h += '<div class="mwx">' + radar(G, tv) + '<div>';
      h += line(T('Pluie'), W.rain > 0.08 ? pct(W.rain) : T('aucune'), W.rain > 0.08 ? 'on' : '');
      h += line(T('Piste'), T(W.wet > 0.45 ? 'mouillée' : W.wet > 0.15 ? 'humide' : 'sèche') + ' · ' + pct(W.wet), W.wet > 0.45 ? 'warn' : '');
      if (W.wet > 0.05 && W.dry > 0.08) h += line(T('Trajectoire'), T(W.lineWet() > 0.45 ? 'mouillée' : W.lineWet() > 0.15 ? 'humide' : 'sèche') + ' · ' + pct(W.lineWet()), W.lineWet() < 0.2 ? 'on' : '');
      h += line(T('Air / piste'), Math.round(W.tAir) + ' °C / ' + Math.round(W.tTrack) + ' °C');
      h += line(T('Vent'), G.profile.opt.units ? Math.round(W.windSpd * 2.23694) + ' mph' : Math.round(W.windSpd * 3.6) + ' km/h') + '</div></div><div class="mw">';
      for (let k = 0; k < n; k++) { const r = k === 0 ? Math.max(W.rain, at(rt + lt * 0.5)) : at(rt + (k + 0.5) * lt); h += '<i data-mf="w:' + k + '" class="' + (k === ahead ? 'on' : '') + '"' + (r > 0.08 ? ' style="background:rgba(77,181,255,' + (0.3 + 0.7 * r).toFixed(2) + ')"' : '') + '>' + T('T{l}', { l: c.lapNo + k }) + '</i>'; }
      h += '</div>';
      if (hasEng(G) && Radio.text) { const x = Radio.text(G, 'qWeather'); if (x) h += '<div class="ms">' + T('INGÉNIEUR') + '</div><div class="mqu">' + esc(x.t) + '</div>'; }
      return h;
    }
    if (key === 'strat') {
      const L = plans(G, c), P = G.stratPlan;
      if (L.length) h += '<div class="ms">' + T('PLANS DE L\'INGÉNIEUR') + '</div>' + L.map((p, i) => line('<i class="mp' + (P && P.i === i ? ' on' : '') + '">' + 'ABC'[i] + '</i>', planText(p), P && P.i === i ? 'on' : '')).join('');
      else h += '<div class="ms">' + T(Sport.of(G).stops === 'plan' ? 'Course trop courte pour un plan d\'arrêts' : 'Pas d\'arrêt prévu dans cette catégorie : les stands servent à réparer') + '</div>';
      const svc = G.serviceTime ? G.serviceTime(c) : G.planTime(c, G.fuelAdd(c)), cost = planCost(G, c);
      if (!c.pit) {
        const e = exitEst(G, c), g = (x) => esc(x.tag) + ' ' + dec(x.g, 1) + ' s';
        h += '<div class="ms">' + T('SI TU RENTRES MAINTENANT') + '</div>';
        if (e.fr || e.bk) h += line(T('Autour de toi'), [e.fr ? T('devant {x}', { x: g(e.fr) }) : '', e.bk ? T('derrière {x}', { x: g(e.bk) }) : ''].filter(Boolean).join(' · '));
      }
      h += line(T('Durée de l\'arrêt'), dec(svc, 1) + ' s' + (cost > 0 ? ' · ' + fmtMoney(cost) : ''));
      if (RaceK.mstop && R.laps >= 4 && !c.svcStops) h += line(T('Règle'), T('arrêt obligatoire à faire'), 'warn');
      if (Tyres.twoDue(G, c) && c.compsUsed && c.compsUsed.size < 2) h += line(T('Règle'), T('deuxième gomme à monter'), 'warn');
    } else if (key === 'engine') {
      if (c.ers != null) h += line(T('Batterie hybride'), '<u class="mg"><i style="width:' + Math.round(c.ers) + '%"></i></u> ' + fmtPct(c.ers), c.ers < 10 ? 'warn' : '');
      if (D.energy && c.energy != null) h += line(T('Batterie'), '<u class="mg"><i style="width:' + Math.round(c.energy) + '%"></i></u> ' + fmtPct(c.energy), c.energy < 10 ? 'warn' : '');
      if (Phys.fuel && RaceK.fuel > 0 && !D.energy) {
        const per = Strat.lapFuel(G, c), left = Strat.left(G, c), can = per > 0 ? c.fuel / per : 99, m = can - left;
        h += line(T('Carburant'), T('{f} L · {n} tours', { f: FUEL.txt(c.fuel), n: dec(can, 1) }));
        h += line(T('Marge à l\'arrivée'), (m >= 0 ? '+' : '') + dec(m, 1) + ' ' + T('tour(s)'), m < 0 ? 'warn' : '');
      }
      if (G._drsOn && D.active) h += line(T('Ailerons'), T(c.drs ? 'mode ligne droite' : 'mode virage'), c.drs ? 'ok' : '');          // époque 2026
      else if (G._drsOn) {
        const C = G._drsC || Drs.cfg(G), st = c.drs ? T('OUVERT') : c.drsOk ? T(C.mode === 2 ? 'autorisé : appuie dans la zone' : 'disponible dans la zone') : c.lapNo < C.lap ? T('à partir du tour {n}', { n: C.lap }) : isFinite(c.drsGap) ? T('écart à la détection {g} s (il faut moins de {m} s)', { g: dec(c.drsGap, 2), m: C.gap }) : '—';
        h += line(T('Aileron mobile'), st, c.drs ? 'ok' : ''); h += line(T('Zones'), String(Drs.zones().length));
      }
      if (G._p2p) h += line(T(G._push ? G._push.lab : 'Push-to-pass'), c.p2pT > 0 ? T('ACTIF {s} s', { s: Math.ceil(c.p2pT) }) : T('{s} s de réserve', { s: Math.ceil(c.p2pLeft || 0) }), c.p2pT > 0 ? 'ok' : '');
      if (Phys.sim || c.eng === 2) h += line(T('Température moteur'), Math.round(c.heat || 88) + ' °C', (c.heat || 0) > 118 ? 'warn' : '');
    } else if (key === 'radio') {
      h += Radio.info(G);
    } else {
      const ty = typeof HudX !== 'undefined' && HudX.tyres ? Miroir.gd(HudX.tyres(c)) : [];
      h += '<div class="mcarr"><canvas class="mcar"></canvas><div><div class="ms">' + T('PNEUS (USURE)') + ' · ' + compName(c.comp) + ' · ' + ((n) => T(n > 1 ? '{n} tours' : '{n} tour', { n }))(Math.max(0, (c.lapNo || 1) - Math.max(1, c.lastTyreLap > -90 ? c.lastTyreLap : 1))) + (c.S ? ' · ' + T('pression {p}', { p: sg(c.S.press | 0) }) : '') + '</div><div class="mt">';
      for (const [n, w, temp] of ty) h += '<div class="' + (w > 0.75 ? 'warn' : '') + '"><small>' + T(n) + '</small><b>' + pct(w) + '</b><em>' + (Phys.temp ? Math.round(temp) + '°' : '') + '</em></div>';
      h += '</div>' + (Phys.temp ? line(T('Cœur des pneus'), Math.round(c.tt || 0) + ' °C · ' + T('idéal {t} °C', { t: (COMP[c.comp] || COMP[1]).topt })) : '');
      const lost = c.lost || 0, dm = (v) => fmtPct(v || 0);
      h += '<div class="ms">' + T('DÉGÂTS') + ' · ' + dm(c.dmg) + '</div>';
      /* pièce par pièce (05o-pieces.js) : l'avant, l'arrière et le moteur toujours, les autres dès qu'elles sont touchées */
      const Q = c.pz || Pieces.ZERO;
      for (const k of PIECES) {
        const v = Q[k], gone = (k === 'fw' && lost & (1 << PART.splitter)) || (k === 'rw' && lost & (1 << PART.wing));
        if (v < 5 && !gone && k !== 'fw' && k !== 'rw' && k !== 'eng') continue;
        h += line(T(pieceName(c, k)), gone ? T('perdu') : dm(v), v > 25 || gone ? 'warn' : '');
      }
      h += line(T('Suspension, alignement'), Math.abs(c.pull || 0) < 0.02 ? T('alignée') : T(c.pull * Miroir.s > 0 ? 'tire à gauche' : 'tire à droite'), Math.abs(c.pull || 0) >= 0.02 ? 'warn' : '');
      if (c.flat) h += line(T('Crevaison'), T('OUI'), 'warn');
      if (Phys.sim || c.eng === 2) h += line(T('Moteur'), Math.round(c.heat || 88) + ' °C' + ((c.grille || 0) > 0.05 ? ' · ' + T('calandre {p}', { p: pct(c.grille) }) : ''), (c.heat || 0) > 118 ? 'warn' : '');
      h += '</div></div>';
    }
    return h;
  }

  /* ---------- affichage ---------- */
  /* pas de page Radio dans les séries sans ingénieur à la radio */
  const hasEng = (G) => { const id = (G.curDisc || {}).id; return !RADIO_NONE.has(id) && !RADIO_ONEWAY.has(id); };
  const off = (G, i) => (KEYS_PG[i] === 'radio' && !hasEng(G)) || Sport.noPage(G, KEYS_PG[i]);
  function turn(G, d) { if (qu(G)) return; do page = (page + d + PAGES.length) % PAGES.length; while (off(G, page)); }
  const kl = (a) => Input.keyLabel(a);
  function put(e, h) { if (e._h !== h) { e._h = h; e.innerHTML = h; return true; } return false; }
  function draw(G, seen) {
    if (!el) return;
    for (let i = 0; i < PAGES.length && off(G, page); i++) page = (page + 1) % PAGES.length;
    const rows = rowsOf(G, page); sel[page] = clamp(sel[page], -1, Math.max(-1, rows.length - 1));
    const pad = !!(Input.state && Input.state.pad), touch = !pad && document.body.classList.contains('touch'), s = touch ? -2 : sel[page];
    put(head, (qu(G) ? '<span class="tab on"><em>' + T('QUALIFICATIONS') + '</em></span>' : '') + PAGES.map((p, i) => (qu(G) || off(G, i) ? '' : '<span class="tab' + (i === page ? ' on' : '') + (i === page && s === -1 ? ' cur' : '') + '" data-mf="p:' + i + '" role="button" aria-label="' + esc(T(p)) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[i] + '</svg><em>' + T(p) + '</em></span>')).join('') + '<span class="tab tx" data-mf="x:0" role="button" aria-label="' + esc(T('Fermer')) + '">✕</span>');
    let h = '';
    rows.forEach((r, i) => {
      const c = i === s ? ' sel' : '';
      if (r.big || r.ok) h += '<div class="mr mgo' + (r.big ? ' big' : '') + (r.on ? ' on' : '') + c + '" data-mf="k:' + i + '" role="button"><span>' + esc(r.label) + '</span><em>' + r.val + '</em><i class="mk' + (r.tip ? '' : ' off') + '">★</i></div>';
      else h += '<div class="mr' + c + '" data-mf="r:' + i + '"><span>' + esc(r.label) + '</span><b data-mf="d:' + i + '" role="button">‹</b><em>' + r.val + '</em><b data-mf="i:' + i + '" role="button">›</b><i class="mk' + (r.tip ? '' : ' off') + '"' + (r.tip ? ' data-mf="t:' + i + '" title="' + esc(T('Conseil de l\'ingénieur : {t}', { t: r.tip })) + '"' : '') + '>★</i></div>';
  if (i === 0 && KEYS_PG[page] === 'strat' && !qu(G)) h += hautArret(G);
    });
    const hr = rows[sel[page]];
    if (hr && hr.tip) h += '<div class="mhint mtip">★ ' + esc(T('Ingénieur : {t}', { t: hr.tip })) + ' · ' + esc(pad ? T('Y pour suivre') : touch ? T('touche ★ pour suivre') : T('{k} pour suivre', { k: kl('mOk') })) + '</div>';
    if (hr && hr.hint) h += '<div class="mhint">' + esc(hr.hint) + '</div>';
    const info = infoOf(G, page); h = page === 1 || page === 3 ? info + h : h + info;          // radar et voiture d'abord, l'image avant les réglages
    const y = corps.scrollTop, was = corps._pg; if (put(corps, h)) corps.scrollTop = was === page ? y : 0; corps._pg = page;
    if (page === 3 && !qu(G)) CarMap.paint(corps.querySelector('.mcar'));
    if (seen) { const e = corps.querySelector('.mr.sel'); if (e) e.scrollIntoView({ block: 'nearest' }); else corps.scrollTop = 0; }
    put(foot, pad ? T('Croix : choisir et régler · Y valider · L3 fermer') : T('{a} {b} choisir · {c} {d} régler · {k} valider · {e} fermer', { a: kl('mUp'), b: kl('mDown'), c: kl('mLeft'), d: kl('mRight'), k: kl('mOk'), e: kl('pit') }));
    /* ce que montre l'écran du volant en vue cockpit (15zb-vehicules.js) */
    const strip = (x) => String(x == null ? '' : x).replace(/<[^>]*>/g, '');
    scr = { page: qu(G) ? T('QUALIFICATIONS') : (page + 1) + ' · ' + T(PAGES[page]), label: hr ? hr.label : '', val: hr ? strip(hr.val) : '', tip: hr && hr.tip ? strip(hr.tip) : '' };
    scr.k = page + '|' + sel[page] + '|' + scr.val + '|' + scr.tip + '|' + scr.page;
  }
  function setOpen(G, v, pg) {
    const was = open; open = !!v && inRace(G); if (el) el.classList.toggle('on', open); document.body.classList.toggle('mfd', open); tap = false;
    if (open) { if (!was) ahead = 0; if (pg != null) { page = pg; sel[pg] = 0; } drawT = 9; draw(G, true); } else scr = null;
    if (open !== was && typeof Cockpit !== 'undefined' && Cockpit.press) Cockpit.press('open');
    return open;
  }
  /* la page utile en ce moment : l'arrêt si l'ingénieur le demande, le radar si la pluie arrive, sinon la dernière ouverte */
  function utile(G) {
    const a = adv(G), P = Weather.plan, d = P.rainAt - raceT(G); if (G.pitReq || a.box) return 0;
    return P.rainAt >= 0 && d > 0 && d < 2.5 * lapRace(Track.def, G.curDisc || {}) && !Tyres.rain(G.player.comp) ? 1 : page;
  }
  function nav(G, k, doigt) {
    const rows = rowsOf(G, page), s = sel[page], r = rows[s];
    if (k === 'up') { if (s < 0) { setOpen(G, false); return; } sel[page]--; }
    else if (k === 'down') sel[page] = Math.min(rows.length - 1, s + 1);
    else if (k === 'next' || k === 'prev' || (s < 0 && (k === 'left' || k === 'right'))) { turn(G, k === 'next' || k === 'right' ? 1 : -1); sel[page] = -1; }
    else if (k === 'left' && r) r.dec(); else if (k === 'right' && r) r.inc();
    else if (k === 'ok') { if (r && r.ok) r.ok(); else if (r && r.take) r.take(); else if (r && KEYS_PG[page] === 'radio') r.inc(); }
    if (typeof Cockpit !== 'undefined' && Cockpit.press) Cockpit.press(k);
    if (open) { drawT = 0; draw(G, !doigt); }
  }
  /* une touche du menu : fermé, elle l'ouvre ; vrai si elle a servi */
  function key(k) {
    const G = Game; if (!open) { if (k === 'ok' || Duo.on || !inRace(G)) return false; return setOpen(G, true, utile(G)); }
    nav(G, k); return true;
  }
  for (const [n, k] of [['menuUp', 'up'], ['menuDown', 'down'], ['menuLeft', 'left'], ['menuRight', 'right'], ['menuOk', 'ok']]) Input.on(n, () => key(k));
  /* chaque image (Game.updateHud) : bouton Y, rafraîchissement 4 fois par seconde, suivi du plan après un arrêt */
  function tick(G, dt) {
    follow(G);
    if (open && !inRace(G)) setOpen(G, false);
    if (!open) { prevY = true; return; }
    const g = Input.firstPad ? Input.firstPad() : null, y = !!(g && g.buttons[3] && g.buttons[3].pressed);
    if (y && !prevY && !G.pitCtx()) nav(G, 'ok'); prevY = y;
    drawT += dt; if (drawT >= 0.25 && !tap) { drawT = 0; draw(G); }          // pas pendant qu'un doigt est posé : la page qui défile ne saute pas
  }

  /* ---------- clavier, souris ---------- */
  window.addEventListener('keydown', (e) => {
    if (!open || e.repeat || e.altKey || e.ctrlKey || e.metaKey || Input.actionOf(e.code) || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    const d = /^Digit([1-5])$/.exec(e.code); if (!d || qu(Game) || off(Game, +d[1] - 1)) return; e.preventDefault(); page = +d[1] - 1; sel[page] = Math.max(0, sel[page]); drawT = 0; draw(Game, true);
  }, true);
  /* souris et doigt (08b-doigt.js : au doigt, l'appui n'arrive ici qu'une fois relevé sans avoir glissé ; glisser fait défiler la page) */
  document.addEventListener('pointerdown', (e) => {
    const t = open && e.target && e.target.closest ? e.target.closest('#mfd') : null; if (!t) return;
    e.stopPropagation(); const b = e.target.closest('[data-mf]'), G = Game; if (!b) return; e.preventDefault();
    const [k, v] = b.dataset.mf.split(':');
    if (k === 'x') { setOpen(G, false); return; }
    if (k === 'p') { page = +v; sel[page] = Math.max(0, sel[page]); } else if (k === 'w') ahead = +v;
    else { sel[page] = +v; if (k !== 'r') { nav(G, k === 'd' ? 'left' : k === 'i' ? 'right' : 'ok', true); return; } }
    drawT = 0; draw(G);
  }, true);
  Input.setCapture((i) => i === 3 && open && !Game.pitCtx());
  /* « Zones libres » au doigt : le bouton MENU n'existe pas toujours, un bouton rond de la barre du haut le remplace */
  const tbar = $('tBar');
  if (tbar) {
    const tb = document.createElement('div'); tb.id = 'btnMfd'; tb.className = 'tbb'; tb.setAttribute('role', 'button'); tb.dataset.lab = 'Menu rapide'; tb.setAttribute('aria-label', T('Menu rapide'));
    tb.innerHTML = '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2.2"/><path d="M7 9.5h6M7 12.8h10M9 21h6M12 17v4"/></svg>';
    tb.addEventListener('pointerdown', (e) => { if (document.body.classList.contains('layedit')) return; e.preventDefault(); e.stopPropagation(); setOpen(Game, !open, open ? null : utile(Game)); });
    tbar.insertBefore(tb, $('tbFs') || null);
  }
  const el = document.createElement('div'), head = document.createElement('div'), corps = document.createElement('div'), foot = document.createElement('div');
  el.id = 'mfd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T('Menu rapide')); head.className = 'mh'; corps.className = 'mcorps'; foot.className = 'mf'; el.append(head, corps, foot);
  el.addEventListener('touchstart', () => { tap = true; }, { passive: true }); for (const n of ['touchend', 'touchcancel']) el.addEventListener(n, () => { tap = false; }, { passive: true });
  document.body.appendChild(el);

  return { tick, plans, exitEst, adv, rowsOf, infoOf, screen: () => scr, toggle: (G, pg) => Duo.on && !open ? false : setOpen(G, !open, open ? null : pg == null ? utile(G) : pg),          /* écran partagé : chaque joueur a ses touches stand/pneus, pas de menu pour un seul */ close: (G) => setOpen(G, false), nav, get open() { return open; }, get page() { return page; }, set page(v) { page = clamp(v | 0, 0, PAGES.length - 1); }, PAGES };
})();

Object.assign(I18N.en, {
  'Intermédiaires au-dessus de 17 % d\'humidité, pluie au-dessus de 45 %. Sans choix de ta part, l\'équipe suit la piste': 'Intermediates above 17% dampness, wets above 45%. If you do not choose, the team follows the track'
});          // B62
