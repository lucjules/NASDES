'use strict';
/* =====================================================================
   STRATÉGIE (OVALIA 5) : usure et carburant à l'échelle de la course, arrêts des adversaires, plan d'arrêt précis.
   Avant (simulation de 120 courses) : un train de pneus durait ~4 min et un plein ~5 min, quelle que soit la course ;
   une course de 7 min en Formule GP faisait 29 arrêts pour 20 voitures, une course « 25 % » une dizaine par voiture ;
   les adversaires ne rentraient jamais pour leurs pneus (seulement carburant, dégâts, météo) ; tout le monde ravitaillait,
   même en Formule GP ; le plan d'arrêt du joueur se limitait à la gomme, plein / ½ / rien et ± d'appui.
   Maintenant :
   · l'usure et la consommation suivent la longueur de la course (« Réalistes ») : pas d'arrêt obligatoire en course
     courte, 1 arrêt vers 10–20 min, 2 vers 20–40 min… (« Accélérés » garde l'ancien rythme, « Désactivés » coupe tout) ;
   · pas de ravitaillement là où il est interdit (formules, ovales courts, karting…) : on part avec de quoi finir ;
   · les adversaires rentrent dans leur fenêtre d'arrêt, avec le moins d'arrêts possible (pneus et carburant ; leur stratégie
     choisit le moment : tôt, au milieu, tard), profitent des neutralisations et montent la gomme qui tiendra jusqu'au bout ;
   · plan d'arrêt du joueur : 4 / 2 / 0 pneus, gomme, carburant au litre, réparations complètes / rapides / aucune,
     appui et pression de −2 à +2, avec la durée et le coût estimés ;
   · option « arrêt obligatoire » en course rapide (sinon une pénalité : ce que coûte un arrêt, plus 10 s ; audit 8, lot E).
   ===================================================================== */
const REFUEL_DISC = new Set(['stock', 'truck', 'retro', 'indy', 'gt', 'proto', 'hyper']);          // séries où l'on ravitaille en course (comme en vrai ; R14 : les anciennes aussi, aux bidons, comme dans les années 1970)
const canRefuel = (D) => (D.refuel == null ? REFUEL_DISC.has(D.id) : D.refuel);          // une époque peut avoir sa propre règle (05y-epoques.js)
const TYRE_CAP = 0.78;          // usure maximale d'un train : au-delà, la perte d'adhérence coûte plus qu'un arrêt (lot B : 0,86 avant la falaise d'usure, qui commence à 0,7)
const STRAT_WIN = { early: 0, two: 0.3, std: 0.5, save: 0.8, late: 0.88 };          // moment de l'arrêt dans la fenêtre : 0 dès qu'elle s'ouvre (« undercut »), 1 au dernier moment (« overcut »)
const STRAT_MARGIN = { early: 0.97, two: 0.95, std: 0.88, late: 0.82, save: 0.75 };          // part du train qu'on accepte d'user au relais suivant (choix de la gomme)
const TANK_SEC = FUEL.tank / FUEL.lps;          // ≈ durée d'un plein (la même dans toutes les catégories)
const TYRE_SEC = 235;          // ≈ temps pour user un train à 65 % au rythme de base

const Strat = {
  /* échelle de la course : nombre de relais selon sa durée, usure et consommation pour que chaque relais tienne */
  compute(G) {
    const R = G.race, D = G.curDisc, sp = G.special, q = typeof Save !== 'undefined' && Save.quick && Save.quick.last;
    const S = Sport.of(G), one = S.stops !== 'plan', w0 = G.mode === 'quick' && !sp && q ? q.wear | 0 : 0, mode = S.stops === 'none' && w0 === 1 ? 0 : w0;          // usure accélérée : pas dans un sport sans arrêt
    const sec = Math.max(60, (R.laps || 5) * lapRace(Track.def, D));
    const n = S.stops === 'repair' && !(D && D.energy) && sec > 900 ? (sec <= 2400 ? 2 : Math.ceil(sec / 1200))          // A24 : tourisme, formule régionale, petits ovales : dès 15 min, un train ne tient plus toute la course (électrique : pas d'arrêt, comme en vrai)
      : one || sec <= 460 ? 1 : sec <= 1200 ? 2 : sec <= 2400 ? 3 : Math.ceil(sec / 800);
    const sprint = !!(G.wkRun && G.wkRun.k === 'sprint');
    const mstop = S.stops !== 'none' && !(D && (D.energy || D.elec)) && !sp && !G.netRun && !sprint && (R.laps || 0) >= 4 && (G.mode === 'quick' ? sec >= 540 && !!q && !!q.mstop          // N-A2/N-A3 : jamais en électrique (pas d'arrêt, comme en vrai), jamais sous 4 tours (menu, IA et pénalité alignés) ; course rapide : le choix du menu (Oui par défaut), dès 9 min de course : en 5 ou 7 min, l'arrêt tombait sans prévenir, ou 25 s de pénalité à l'arrivée
      : !G.qm && (!(D && D.twoComp) || (typeof Weather !== 'undefined' && (Weather.lineWet() > 0.3 || Weather.rain > 0.1))) && sec >= 540 && (R.laps || 0) >= 6);          /* C41 v3 : sous la pluie, les deux gommes ne s'appliquent pas — l'arrêt obligatoire prend le relais en carrière longue */
    Object.assign(RaceK, { raceSec: sec, stints: n, mode, noRefuel: !!D && !canRefuel(D) && !(sec >= 1800 && /^(tour|heavy|freg)$/.test(D.id)), mstop });          // A26 : tourisme, camions et formule régionale ravitaillent en très longue course (30 min et plus)
    if (mode === 3) { RaceK.wear = 1; RaceK.fuel = RaceK.noRefuel ? clamp(0.8 * TANK_SEC / sec, 0.01, 1) : 1; }          // A25 « Durées réelles » : un train et un plein durent ce qu'ils durent, quelle que soit la course (arrêts en conséquence)
    else if (mode === 1) { RaceK.wear = clamp(2.4 * TYRE_SEC / sec, 1, 2.4); RaceK.fuel = clamp(1.8 * TANK_SEC / sec, 1, 1.8); }          // « même en course courte » : au moins un ou deux arrêts en 5 min (avant : le même rythme qu'en réaliste, aucun arrêt)
    else if (mode === 2) { RaceK.wear = 0; RaceK.fuel = 0; RaceK.noRefuel = true; }
    else { const stint = sec / n; RaceK.wear = clamp(TYRE_SEC / stint, D && (D.nostop || D.energy) ? 0.02 : 0.12, 1); RaceK.fuel = RaceK.noRefuel ? clamp(0.8 * TANK_SEC / sec, 0.01, 1) : clamp(TANK_SEC / (stint * (n > 1 ? 1.12 : 1.3)), 0.08, 1); }          // N-A9 : plancher carburant abaissé (0,04 rendait une course de plus de 2 h impossible sans ravitaillement) ; électrique : l'usure suit la durée, un seul relais          // avec ravitaillement : 12 % de marge par relais, 30 % si aucun arrêt n'est prévu (à 5 %, l'écran annonçait sur la grille moins de tours d'essence que de tours de course, sans arrêt prévu) ; sans : un plein couvre la course avec 20 % de marge ; à 14 %, le drift finissait sur la réserve (neutralisations, prolongation)
    if (mode === 1) RaceK.noRefuel = false;          // rythme d'avant : on ravitaille partout (sinon on ne finirait pas)
    if (D && (D.energy || D.elec)) { RaceK.fuel = 0; RaceK.noRefuel = true; }          // électrique : une batterie, pas d'essence
  },
  /* carburant pour tenir `sec` secondes (avec marge) */
  need(c, sec) { return Math.min(FUEL.tank, sec * FUEL.lps * RaceK.fuel * (c.P && c.P.fuelK || 1) * 1.06 + 2 * FUEL.k); },
  /* usure par tour (moyenne glissante), mise à jour quand la voiture boucle un tour */
  wearTrack(c) {
    if (c.lapNo < 2) { c._tw = null; return; }          // le 1er tour (départ, tours de formation) ne compte pas
    const w = c._tw; if (!w || w.lap > c.lapNo || w.stops !== c.svcStops || (w.y && c.lapNo > w.lap)) { c._tw = { lap: c.lapNo, tire: c.tire, stops: c.svcStops }; return; }          // un tour neutralisé (on y use peu) ne compte pas
    if (c.lapNo > w.lap) { const d = (c.tire - w.tire) / (c.lapNo - w.lap); if (d >= 0) c.wearLap = c.wearLap ? 0.6 * c.wearLap + 0.4 * d : d; w.lap = c.lapNo; w.tire = c.tire; }
  },
  /* tours qui restent vraiment (la décision se prend en fin de tour, à l'entrée des stands : compter le tour en cours entier faisait rentrer
     des voitures pour rien à l'avant-dernier tour) */
  left(G, c) { return Math.max(0, G.race.laps - (c.dist || 0) / Track.total); },
  /* arrêts encore nécessaires d'ici l'arrivée, pour les pneus et pour le carburant : « later » si l'on continue, « now » si l'on s'arrête
     maintenant (cet arrêt compris). Les pneus sont comptés en Medium (la gomme de référence du calibrage) avec la même limite d'usure
     pour tous : la stratégie de l'écurie choisit le moment de l'arrêt, pas le nombre d'arrêts */
  stops(G, c, left) {
    const E = 1e-6, wl = Strat.wl(c), o = { later: 0, now: 0, tyre: false, fuel: false, reach: 99 };
    if (RaceK.wear > 0 && wl > 0) {
      const wm = wl / (COMP[c.comp] || COMP[1]).wear, lc = Math.max(0, (TYRE_CAP - c.tire) / wl), rem = Math.max(0, left - lc);
      o.later = rem > E ? Math.ceil(rem * wm / TYRE_CAP - E) : 0; o.now = Math.ceil(left * wm / TYRE_CAP - E); o.tyre = o.later >= 1; if (o.tyre) o.reach = lc;
    }
    if (Phys.fuel && !RaceK.noRefuel && RaceK.fuel > 0) {
      const per = Strat.lapFuel(G, c), need = Strat.fuelNeed(G, c, left), T0 = FUEL.tank * 0.98, a = Math.ceil(Math.max(0, need - c.fuel) / T0 - E), b = Math.ceil(need / T0 - E);
      o.later = Math.max(o.later, a); o.now = Math.max(o.now, b); o.fuel = a >= 1; if (o.fuel) o.reach = Math.min(o.reach, c.fuel / per - 0.35);
    }
    o.now = Math.max(1, o.now); return o;
  },
  /* usure par tour de la voiture : sa mesure, bornée autour de celle du plateau une fois le calibrage fait (un seul tour mesuré, très chaud,
     pouvait faire croire à une écurie qu'il lui fallait un arrêt de plus) */
  wearLapM: 0,
  wl(c, comp = c.comp) {
    const w = c.wearLap || 0, e = Strat.wearLapM * (COMP[comp] || COMP[1]).wear * (c.P && c.P.wear || 1);
    return e > 0 ? (w > 0 ? clamp(w, e * 0.9, e * 1.35) : e) : w;          // pas encore de mesure (neutralisations à répétition) : celle du plateau          // la même voiture n'use guère moins que le plateau ; elle peut user bien plus (pilotage, dégâts)
  },
  /* carburant pour finir : 6 % et un demi-tour de marge (une voiture peut consommer un peu plus que le plateau ; un relais qui demande
     un plein entier laissait des voitures en panne sèche dans le dernier tour) */
  fuelNeed(G, c, left) { return (left * 1.06 + 0.5) * Strat.lapFuel(G, c); },
  /* consommation par tour au rythme de course (calibrée au 2e tour ; avant : estimation) — un tour neutralisé ne la fait pas baisser */
  perLap: 0,
  lapFuel(G, c) { const k = c.P && c.P.fuelK || 1, est = (Strat.perLap || FUEL.lps * RaceK.fuel * lapRace(Track.def, G.curDisc)) * k; return Math.max(est, Math.min(c.fuelPerLap || 0, est * 1.3)); },          // mesure de la voiture bornée : un tour anormal (départ) ne fausse pas tout
  withLapFuel(c, fn) { if (!Phys.fuel) return fn(); const keep = c.fuelPerLap; c.fuelPerLap = Strat.lapFuel(Game, c) * 1.04; try { return fn(); } finally { c.fuelPerLap = keep; } },
  /* calibrage dès le 2e tour : usure et consommation mesurées sur le temps de course au vert de chaque voiture (sans arrêt, drapeau jaune,
     tour de formation ni économie de carburant ; pas besoin d'un tour entier au vert : les neutralisations à répétition ne le bloquent pas),
     puis RaceK ajusté pour que ce qui reste couvre la fin de la course, quels que soient la catégorie, le circuit (même tracé maison) et le rythme */
  cal: { done: true, s: new Map() },
  calStep(G, dt) {
    const C = Strat.cal, R = G.race; if (C.done || R.state !== 'green' || R.formation || R.rolling) return;
    if (R.laps < 4 || RaceK.mode !== 0) { C.done = true; return; }
    const green = R.flag !== 'yellow', ts = [];
    let lead = 0;
    for (const c of G.cars) {
      if (c.absent || c.gone || c.out || c.finished) continue; lead = Math.max(lead, c.lapNo);
      let e = C.s.get(c); if (!e) { e = { t: 0, w: 0, f: 0, d: 0, tire: c.tire, fuel: c.fuel, comp: c.comp, dist: c.dist || 0 }; C.s.set(c, e); }
      if (green && !c.pit && !c.fuelSave && c.lapNo >= 2 && c.comp === e.comp) {
        const dW = c.tire - e.tire, dF = e.fuel - c.fuel, dD = (c.dist || 0) - e.dist;
        if (dW >= 0 && dF >= 0 && dD >= 0) { e.t += dt; e.w += dW / (COMP[c.comp].wear * fond(COMP[c.comp], Weather.wet > 0 ? wetAt(c) : 0)); e.f += dF; e.d += dD; }
      }
      e.tire = c.tire; e.fuel = c.fuel; e.comp = c.comp; e.dist = c.dist || 0; ts.push(e.t);
    }
    ts.sort((x, y) => x - y); const tm = ts.length ? ts[ts.length >> 1] : 0, L1 = lapRace(Track.def, G.curDisc);
    const late = Math.min(8, Math.max(3, Math.ceil(R.laps * 0.45)));          // course courte : on calibre avant la mi-course, même avec peu de mesures
    if (tm >= 1.2 * L1 || (lead >= late && tm >= 0.3 * L1) || lead >= Math.min(12, late + 2)) Strat.calApply(G);
  },
  calApply(G) {
    const C = Strat.cal, R = G.race; C.done = true;
    const L = [...C.s.values()].filter((e) => e.t > 2); if (L.length < 3) return;
    const med = (f) => { const a = L.map(f).sort((x, y) => x - y); return a[a.length >> 1]; };
    const bl = G.cars.filter((c) => !c.absent && isFinite(c.bestLap) && c.bestLap > 0).map((c) => c.bestLap).sort((x, y) => x - y);
    /* temps au tour au rythme de course : vitesse mesurée au vert (le meilleur tour ne suffit pas : si les premiers tours se courent sous drapeau jaune,
       il vaut le double et toute l'échelle était fausse) */
    const vg = med((e) => e.d / e.t), lapG = vg > 5 ? Track.total / vg : 0, lapB = bl.length >= 3 ? bl[bl.length >> 1] * 1.02 : 0;
    const n = Math.max(1, RaceK.stints), Ls = R.laps / n, lapT = lapG || lapB || lapRace(Track.def, G.curDisc), oldW = RaceK.wear, oldF = RaceK.fuel;
    RaceK.raceSec = R.laps * lapT;
    /* ce qui reste à couvrir, à partir de la voiture médiane : carburant dans le réservoir + pleins prévus, pneus actuels + trains prévus */
    const live = G.cars.filter((c) => !c.absent && !c.gone && !c.out && !c.finished), mid = (f) => { const a = live.map(f).sort((x, y) => x - y); return a[a.length >> 1]; };
    const rem = Math.max(1, R.laps - mid((c) => c.lapNo) + 1 - 0.5), done = R.laps - rem, stopsLeft = Math.max(0, n - 1 - Math.floor(done / Ls + 0.2));
    const dw = med((e) => e.w / e.t) * lapT / Math.max(1e-6, oldW);
    if (oldW > 0 && dw > 1e-5) { RaceK.wear = clamp(((stopsLeft + 1) * 0.65 - mid((c) => c.tire)) / (rem * dw), 0.06, 1.6); Strat.wearLapM = dw * RaceK.wear; }
    const df = med((e) => e.f / e.t) * lapT / Math.max(1e-6, oldF);
    if (Phys.fuel && oldF > 0 && df > 1e-3 * FUEL.k) {
      const fl = live.map((c) => c.fuel).sort((x, y) => x - y), F0 = fl[fl.length >> 2], sL = RaceK.noRefuel ? 0 : stopsLeft;          // le quart le moins chargé du plateau
      /* chaque relais doit tenir dans un plein avec la marge de Strat.fuelNeed, et la fenêtre d'arrêt durer un tour et demi
         (sinon un relais demandait un plein entier : le moindre écart coûtait un arrêt de plus, ou une panne sèche) */
      RaceK.fuel = clamp((sL * FUEL.tank * 0.98 + 1.06 * F0) / ((1.06 * (rem + 1.5) + 2.04) * df), 0.03, 1.2);
      Strat.perLap = df * RaceK.fuel;
    }
    for (const c of G.cars) { if (c.wearLap && oldW > 0) c.wearLap *= RaceK.wear / oldW; if (c.fuelPerLap && oldF > 0) c.fuelPerLap *= RaceK.fuel / oldF; }
    C.res = { lapT: Math.round(lapT * 10) / 10, dw: +dw.toFixed(4), df: +df.toFixed(2), wear: +RaceK.wear.toFixed(3), fuel: +RaceK.fuel.toFixed(3), n: L.length, lap: Math.max(...G.cars.map((c) => c.lapNo || 0)) };
  },
  /* gomme du prochain arrêt : tant que le joueur n'a rien choisi, l'équipe suit la piste (avant : elle remontait des slicks sous l'averse).
     Son choix tient (monter des pneus pluie avant l'averse, par exemple), sauf si le temps a changé depuis et qu'il est devenu le mauvais */
  autoComp(G) {
    const c = G.player, pl = G.plan; if (!pl || !c || c.finished || c.out || (c.pit && c.pit.stage === 'service')) return;
    if (Tyres.locked(G)) { pl.comp = c.comp; return; }
    const a = MFD.adv(G), ok = Tyres.rain(pl.comp) === a.wantWet && (!a.wantWet || pl.man != null || pl.comp === a.comp); if (ok || (pl.man != null && pl.man === a.wantWet)) return;
    pl.comp = a.comp; pl.man = null;
    if (G.pitReq) G.toast(T('Au stand : {c}', { c: T(Tyres.info(a.comp).name).toLowerCase() }), 2600);
  },
  litres(G) { const pl = G.plan; return pl.litres == null ? Math.round(FUEL.tank / 2) : pl.litres; },
  /* usure par tour en Medium : mesurée sur la voiture, sinon celle du plateau (arrêt dès les premiers tours), sinon celle prévue */
  wmOf(G, c, comp) {
    const w = Strat.wl(c, comp); if (w > 0 && COMP[comp] && !Tyres.rain(comp)) return w / COMP[comp].wear;
    const a = G.cars.filter((o) => o.wearLap > 0 && COMP[o.comp] && !Tyres.rain(o.comp)).map((o) => o.wearLap / COMP[o.comp].wear).sort((x, y) => x - y);
    return a.length >= 3 ? a[a.length >> 1] : 0.65 * Math.max(1, RaceK.stints) / Math.max(1, G.race.laps);
  },
  /* relais d'ici l'arrivée après un arrêt (pneus neufs, `fuel` litres dans le réservoir), `wm` : usure par tour en Medium ;
     pour les pneus, on compte avec les Dures (après un arrêt imprévu dès le début, l'équipe peut viser l'arrivée sans autre arrêt) */
  stintsAfter(G, c, left, wm, fuel) {
    let n = Math.max(1, Math.ceil(left * wm * COMP[Tyres.fold(2)].wear / TYRE_CAP - 1e-6));
    if (Phys.fuel && !RaceK.noRefuel && RaceK.fuel > 0) n = Math.max(n, 1 + Math.ceil(Math.max(0, Strat.fuelNeed(G, c, left) - fuel) / (FUEL.tank * 0.98) - 1e-6));
    return n;
  },
  /* gomme pour le relais qui commence (pneus neufs, plein fait) : la plus tendre qui tiendra jusqu'au prochain arrêt nécessaire,
     d'après l'usure mesurée de la voiture ; les écuries prudentes gardent plus de marge */
  pickNext(G, c, before, excl) {
    if (Weather.lineWet() > 0.3 || Weather.rain > 0.1) return null;
    if (!Tyres.free()) return 1;          // gomme unique
    if (RaceK.wear <= 0) return 0;
    const ks = [0, 1, 2].filter((k) => !excl || !excl.has(k)); if (!ks.length) return null;          // `excl` : gommes interdites (règle des deux gommes)
    const left = Strat.left(G, c), wm = Strat.wmOf(G, c, before), laps = left / Strat.stintsAfter(G, c, left, wm, c.fuel), m = STRAT_MARGIN[c.ai && c.ai.strat] || 0.88;
    for (const k of ks) if (laps * wm * COMP[k].wear <= TYRE_CAP * m) return k;
    return ks[ks.length - 1];
  },
  /* gomme pour un relais de `sec` secondes : tendres si court, dures si long (Medium entre les deux) ; selon la stratégie de l'écurie */
  pick(c, sec) {
    if (Weather.lineWet() > 0.3 || Weather.rain > 0.1) return null;
    if (!Tyres.free()) return 1;
    if (RaceK.wear <= 0) return 0;
    const S = RaceK.raceSec / Math.max(1, RaceK.stints), b = { early: -0.18, late: 0.15, save: 0.2, two: -0.05 }[c.ai && c.ai.strat] || 0;
    const r = sec / S + b + 0.12 * ((((c.idx | 0) * 53) % 7) / 6 - 0.5);
    return r <= 0.72 ? 0 : r <= 1.2 ? 1 : 2;
  }
};

{
  const G = Game;
  /* économie de carburant (« lift and coast ») : quand ce qui reste ne suffit plus pour finir, on lève le pied avant les freinages ;
     les adversaires consomment ~28 % de moins en perdant un peu de vitesse, le joueur est prévenu par la radio et l'écran */
  /* tours de formation et derrière la voiture de sécurité au départ : on consomme peu ; sous drapeau jaune : nettement moins qu'en course */
  const fs = G.fuelStep; G.fuelStep = function (c, dt) {
    const f0 = c.fuel, R = this.race; fs.call(this, c, dt);
    const k = (R.formation || R.rolling || R.state !== 'green' ? 0.3 : R.flag === 'yellow' ? 0.55 : 1) * (c.fuelSave && c.ai && !c.pit ? 0.72 : 1);
    if (k < 1) c.fuel = f0 - (f0 - c.fuel) * k;
  };
  { const st = stepCar; stepCar = function (car, h) { if (!car.fuelSave || !car.ai || car.pit) return st(car, h); const t = car.thr; car.thr = Math.min(t, 0.86); st(car, h); car.thr = t; }; }
  Strat.saveCheck = function (G2, c) {
    const R = G2.race; if (!Phys.fuel || RaceK.fuel <= 0 || c.pit || c.finished || c.out || !Strat.cal.done) { c.fuelSave = false; return; }          // pas avant le calibrage : l'estimation de départ est prudente, et une voiture qui économise ne compte pas dans la mesure
    const per = Strat.lapFuel(G2, c), left = Math.max(0, R.laps - c.dist / Track.total), need = (left + 0.15) * per;
    if (!RaceK.noRefuel && c.ai && left > 2.5) { c.fuelSave = false; return; }          // avec ravitaillement : on rentre plutôt (sauf pour éviter un arrêt dans les derniers tours)
    const was = c.fuelSave; c.fuelSave = was ? c.fuel < need * 1.05 : c.fuel < need;
    if (c === G2.player && c.fuelSave && !was && !c._fsWarn) { c._fsWarn = true; G2.toast(T('Carburant juste : lève le pied avant les freinages pour finir'), 3200); }
  };
  /* départ : échelle de la course, compteurs d'arrêts, carburant de départ sans ravitaillement */
  G.stratStart = function () {          // refonte R14 : appelé par Game.startRace (ancienne surcouche)
    try {
      Strat.compute(this); Strat.cal = { done: false, s: new Map(), res: null }; Strat.perLap = 0; Strat.wearLapM = 0;
      Trains.openUS(this); if (this.tyreSets && !this.tyreSets.some((x) => x.on)) Trains.mount(this, this.player, 1);          // le train de départ du joueur compte dans son allocation, comme chez les IA (avant-course/qualifs l'ont déjà monté)
      for (const c of this.cars) { c._optTire = false; c._optUsed = false; Trains.aiOpen(this, c); }          // allocation de trains stock-car/camions, joueur et adversaires (05z-trains.js), dès le départ
      for (const c of this.cars) {
        c.svcStops = 0; c.wearLap = 0; c._tw = null; c._mstopChecked = false; c.fuelSave = false; c._fsWarn = false; c._cov = c._covN = c._ucLap = null;
        if (Duo.isHuman(c)) { c.fuel = this.player.fuel; c.fuelAtLap = c.fuel; }          // écran partagé : même carburant au départ pour chaque joueur
        else if (Phys.fuel && RaceK.fuel > 0 && (RaceK.noRefuel || (RaceK.stints === 1 && c !== this.player))) { c.fuel = Math.max(c.fuel, Strat.need(c, RaceK.raceSec)); c.fuelAtLap = c.fuel; }
        else if (Phys.fuel && RaceK.fuel > 0 && c !== this.player) { c.fuel = FUEL.tank; c.fuelAtLap = c.fuel; }          // plusieurs relais avec ravitaillement : les adversaires partent le plein fait          // sans ravitaillement (ou course d'un seul relais) : de quoi finir
      }
      /* gommes de départ : les adversaires selon la longueur de leur premier relais et leur stratégie ; le joueur selon l'option de course rapide */
      const q = this.mode === 'quick' && !this.special && Save.quick && Save.quick.last, S = RaceK.raceSec / Math.max(1, RaceK.stints);
      for (const c of this.cars) {
        if (c.absent) continue;
        let k = null;
        if (c === this.player) { if (q && q.tyre && Weather.lineWet() < 0.3 && Weather.rain <= 0.1) k = Tyres.fold(q.tyre - 1); }
        else if (Duo.has(c)) { k = this.player.comp; }          // écran partagé : même gomme de départ pour chaque joueur
        else { k = Strat.pick(c, S); if (q && c.ai) c.ai.aggr = q.aggr === 1 ? c.ai.aggr * 0.55 : q.aggr === 2 ? clamp(c.ai.aggr + 0.3, 0.05, 1) : c.ai.aggr; }
        if (k != null && k !== c.comp) { c.comp = k; c.tt = COMP[k].topt - 22 + 6 * (((c.idx | 0) * 37) % 10) / 10; c.compsUsed = new Set([k]); }
      }
      if (this.plan) { Object.assign(this.plan, { tyres: 4, rep: 0, litres: Math.round(FUEL.tank / 2) }); const k = !Tyres.rain(this.plan.comp) && this.player ? Strat.pick({ idx: 3 }, Math.min(S, RaceK.raceSec - S)) : null; if (k != null && RaceK.stints > 1) this.plan.comp = k; this.plan.comp = Tyres.fold(this.plan.comp); }
    } catch (e) { console.warn(e); }
  };
  /* adversaires : pneus, neutralisations, arrêt obligatoire */
  const ap = G.aiWantsPit; G.aiWantsPit = function (c) {
    if (Strat.withLapFuel(c, () => ap.call(this, c))) return true;
    const R = this.race; if (c === this.player || !c.ai || c.pit || c.finished || c.out || c.gone || R.state !== 'green' || R.formation) return false;
    Strat.wearTrack(c);
    const left = Strat.left(this, c), yellow = R.flag === 'yellow'; if (left < 1.2 || c.lapNo - c.lastPitLap < 2) return false;
    if (RaceK.mstop && R.laps >= 4 && !c.svcStops && (c.lapNo > R.laps * (0.3 + 0.35 * ((c.idx * 37) % 10) / 10) || (yellow && left >= 3 && c.lapNo - c.lastPitLap >= 3))) return true;          // arrêt obligatoire : chacun choisit son tour (ou profite d'une neutralisation)
    if (RaceK.wear <= 0) return false;
    const o = Strat.stops(this, c, left);
    if (o.later < 1) { c._win = null; return false; }          // pneus et carburant tiennent jusqu'au bout
    if (o.reach < 1.1) return true;          // ce train ou ce plein ne tiendra pas un tour de plus : on rentre
    if (!Strat.cal.done || o.now > o.later) return false;          // pas d'arrêt de stratégie avant le calibrage ; hors de la fenêtre, s'arrêter maintenant en ajouterait un
    /* dans la fenêtre : sous neutralisation, l'arrêt coûte peu ; au vert, chaque écurie choisit son moment (tôt : dès l'ouverture, tard : au bout) */
    let w = c._win; if (!w || w.k !== (c.svcStops | 0)) w = c._win = { k: c.svcStops | 0, r0: o.reach };
    if (yellow) {
      /* allocation : un plan « gardé » ne brûle pas un train neuf pour un arrêt de confort sous neutralisation
         s'il ne reste qu'un train frais ; un plan « tôt » profite de la neutralisation dès que les pneus ont vécu */
      const al = c._sets ? Trains.aiLeft(c) : null;
      if (al && c._optPlan === 'keep' && al.prime + al.opt <= 1 && c.tire < 0.55 && c.dmg < 25) return false;
      if (al && c._optPlan === 'early' && !c._optUsed && left >= 3 && c.lapNo - c.lastPitLap >= 3 && c.tire > 0.12) return true;
      return left >= 3 && c.lapNo - c.lastPitLap >= 3 && (c.tire > 0.2 || c.fuel < FUEL.tank * 0.75);
    }
    /* refonte R13 · undercut et overcut. Celui qui me suit à moins de 2,5 s vient de rentrer pour me passer au jeu des arrêts :
       je couvre au tour suivant (dans ma fenêtre). Les stratégies « tard » et « économie » laissent faire et jouent l'overcut.
       Cette fonction est appelée à chaque image : on ne marque qu'une fois, quand l'autre s'engage vraiment dans l'entrée des stands */
    if (c._cov != null && c.lapNo >= c._cov && c.lapNo - c._cov <= 1 && c.ai.strat !== 'late' && c.ai.strat !== 'save') { if (c._covN !== c._cov) { c._covN = c._cov; AI.aiSt(this).cover++; } return true; }
    const f = (STRAT_WIN[c.ai.strat] ?? 0.5) + 0.16 * (((c.idx * 37) % 10) / 9 - 0.5);
    const go = (w.r0 - o.reach) / Math.max(0.1, w.r0 - 1.1) >= f;
    const PT = CFG.pit, ss = Track.sSigned(c.pj.s);
    if (go && c._ucLap !== c.lapNo && ss >= PT.takeS && ss < PT.takeS + 70) {          // je m'engage : la voiture devant moi (à moins de 2,5 s) le verra
      c._ucLap = c.lapNo; const v = Math.max(15, Math.hypot(c.vx, c.vz)); let tg = null, best = 2.5 * v;
      for (const o of this.cars) { if (o === c || !o.ai || o === this.player || o.pit || o.out || o.gone || o.finished || o.absent) continue; const d = o.dist - c.dist; if (d > 0 && d < best) { best = d; tg = o; } }
      if (tg) { tg._cov = tg.lapNo; AI.aiSt(this).uc++; }
    }
    return go;
  };
  /* carburant : plan du joueur au litre */
  const fa = G.fuelAdd; G.fuelAdd = function (c) {
    if (c !== this.player && Phys.fuel && !RaceK.noRefuel) return clamp(Strat.fuelNeed(this, c, Strat.left(this, c)) + 0.4 * Strat.lapFuel(this, c) - c.fuel, 0, FUEL.tank - c.fuel);          // adversaires : de quoi finir, avec la marge
    if (c !== this.player || !Phys.fuel || RaceK.noRefuel) return Strat.withLapFuel(c, () => fa.call(this, c));
    const pl = this.plan, room = Math.max(0, FUEL.tank - c.fuel);
    if (pl.fuel === 2) return clamp(Strat.litres(this), 0, room);
    return Strat.withLapFuel(c, () => fa.call(this, c));
  };
  /* durée de l'arrêt du joueur : pneus (4 / 2 / 0), réparations (complètes / rapides / aucune), carburant en parallèle */
  G.planTime = function (c, add) {
    const pl = this.plan, L = Duo.on ? 0 : this.profile.up.crew, U = CFG.eco.up.crew, ty = Duo.on || pl.tyres == null ? 4 : pl.tyres, rp = Duo.on ? 0 : pl.rep | 0;          // écran partagé : 4 pneus et réparations pour tout le monde, comme les autres joueurs
    const tyresN = c.flat && ty === 0 ? 2 : ty, base = Math.max(1.2, CFG.pit.base - U.stop * L), per = Math.max(0.04, CFG.pit.perPct - U.perPct * L) * (c.P.repairK || 1);          // repairK : voie « Précision » de l'équipe (13c-career2.js)
    const tT = tyresN === 4 ? base : tyresN === 2 ? base * 0.6 : 0.8, rT = rp === 0 ? per * c.dmg : rp === 1 ? per * c.dmg * 0.35 : 0;
    return Math.max((tT + rT) * (c.P.pitK || 1), (add || 0) * FUEL.pitSec * (1 - 0.05 * L), pitMinOf(this.curDisc && this.curDisc.id));          // N-A4 : le minimum d'arrêt vaut aussi pour 2 ou 0 pneus, et dans les estimations
  };
  const sv = G.serviceTime; G.serviceTime = function (c) {
    if (c !== this.player) return sv.call(this, c);
    const t0 = sv.call(this, c), plain = (() => { const L = this.profile.up.crew, U = CFG.eco.up.crew; return Math.max(Math.max(1.2, CFG.pit.base - U.stop * L) + Math.max(0.04, CFG.pit.perPct - U.perPct * L) * (c.P.repairK || 1) * c.dmg, 0) * (c.P.pitK || 1); })();
    const extra = Math.max(0, t0 - Math.max(plain, this.fuelAdd(c) * FUEL.pitSec * (1 - 0.05 * this.profile.up.crew)));          // ce que les règles ajoutent (relais en endurance…)
    return Math.max(this.planTime(c, this.fuelAdd(c)) + extra, pitMinOf(this.curDisc && this.curDisc.id));
  };
  /* le joueur : ce que l'équipe fait vraiment selon le plan ; les adversaires : comme avant */
  const rp = G.repair; G.repair = function (c) {
    if (c !== this.player) {
      const prev = c.compsUsed ? new Set(c.compsUsed) : null, before = c.comp, two = this.twoTyres(c), D = this.curDisc, tireBefore = c.tire;
      rp.call(this, c); c.svcStops = (c.svcStops || 0) + 1; c._tw = null;
      if (Duo.has(c)) { if (c.compsUsed) c.compsUsed.add(c.comp); return; }          // écran partagé : la gomme montée est celle choisie par ce joueur (ou l'auto), pas celle de la stratégie IA ni l'allocation IA
      /* allocation IA : train monté selon le plan de l'écurie (option tôt/milieu/tard/gardée), usure du train
         démonté gardée, train le moins usé remonté quand il n'y a plus de neuf (05z-trains.js) */
      if ((D.id === 'stock' || D.id === 'truck') && c._sets && !Tyres.rain(c.comp)) { const w0 = Trains.aiMount(this, c, Strat.left(this, c), this.race.flag === 'yellow', two, tireBefore); if (w0 != null) c.tire = w0; }
      else if (c._optTire && !c._optUsed) c._optTire = false;
      /* gomme choisie pour le relais qui commence (au lieu du hasard) ; 2 pneus : on garde la même ; règle des deux gommes respectée */
      const need2 = Tyres.two(this) && prev && prev.size === 1, k = two ? before : Strat.pickNext(this, c, before, need2 ? prev : null);
      if (k != null && k !== c.comp && !(need2 && prev.has(k)) && !(Tyres.rain(c.comp) || Weather.lineWet() > 0.3)) {
        if (c.compsUsed && prev && !prev.has(c.comp)) c.compsUsed.delete(c.comp);
        c.comp = k; if (!two) c.tt = COMP[k].topt - 22; if (c.compsUsed) c.compsUsed.add(k);
      }
      if (c.wearLap && COMP[before] && COMP[c.comp] && before !== c.comp) c.wearLap *= COMP[c.comp].wear / COMP[before].wear;          // usure mesurée ramenée à la nouvelle gomme
      return;
    }
    if (c.ai && this.mgrRace && this.mgrRace() && this.plan && !Tyres.rain(this.plan.comp) && Weather.lineWet() <= 0.3) {          // course du manager (l'IA conduit ta voiture) : l'équipe choisit la gomme comme pour les autres, règle des deux gommes comprise
      const prev = c.compsUsed, need2 = Tyres.two(this) && prev && prev.size === 1, f0 = c.fuel;          // (sinon, en Grand Prix, la voiture rentrait tous les 3 tours avec la même gomme)
      c.fuel = Math.min(FUEL.tank, c.fuel + (c.pit && c.pit.fuelAdd || 0)); const k = Strat.pickNext(this, c, c.comp, need2 ? prev : null); c.fuel = f0;
      if (k != null) { this.plan.comp = k; this.plan.tyres = 4; }
    }
    const pl = this.plan, add = c.pit && c.pit.fuelAdd || 0, crewK = (1 - CFG.eco.up.crew.repair * this.profile.up.crew) * (c.P.repairK || 1);
    let ty = Duo.on || pl.tyres == null ? 4 : pl.tyres; const rmode = Duo.on ? 0 : pl.rep | 0; if (c.flat && ty === 0) ty = 2;          // une crevaison : on change au moins le train touché · écran partagé : comme les autres joueurs
    const fixed = rmode === 0 ? c.dmg : rmode === 1 ? c.dmg * 0.6 : 0, comp = ty === 4 && !Tyres.locked(this) ? Tyres.fold(Duo.on ? (Duo.nextComp(c) != null ? Duo.nextComp(c) : Duo.autoComp(c)) : pl.comp) : c.comp;
    const cost = Duo.on ? 0 : Math.round((fixed * CFG.eco.repairPerPct + CFG.eco.tireChange * ty / 4) * crewK) + Math.round(COMP[comp].price * ty / 4) + Math.round(add * FUEL.price);
    if (rmode === 0) c.resetDamage();
    else { if (rmode === 1) { const k = 0.4, sw = Pieces.toChange(c); c.dz.f *= k; c.dz.r *= k; c.dz.l *= k; c.dz.rt *= k; c.dmg *= k; c.pull *= k; Pieces.scale(c, k); for (const q of sw) c.pz[q] = 0; } const tole = c.lost | 0; Mech.reset(c); for (let b = 5; b <= 12; b++) if (tole >> b & 1) { if (rmode === 1) Pieces.restorePart(c, b); else c.lost |= 1 << b; } if (typeof DmgVis !== 'undefined') DmgVis.reset(c); }          // rapides : 60 % des dégâts ; aucune : la carrosserie reste comme elle est
    if (ty) c.gd = c.sf = 0;
    if (ty === 4) { c.comp = comp; const ow = pl.opt && !Tyres.rain(comp) ? Trains.mountOpt(this, c) : null; c.tire = ow != null ? ow : Trains.mount(this, c, c.comp); if (pl.opt && ow == null && this.tyreAlloc) this.toast(T('Plus de train option : train prime monté'), 2600); pl.opt = 0; c.tt = COMP[c.comp].topt - 22; } else if (ty === 2) { c.tire *= 0.5; c.tt = Math.max(c.tt - 8, COMP[c.comp].topt - 25); }
    if (!RaceK.noRefuel) { c.fuel = Math.min(FUEL.tank, c.fuel + add); c.fuelAtLap = c.fuel; }
    if (c.S) { c.S.df = clamp(c.S.df + (pl.df | 0), -5, 5); c.S.press = clamp(c.S.press + (pl.press | 0), -5, 5); } pl.df = pl.press = 0; pl.man = null;
    if (ty > 0) { c.lastTyreLap = c.lapNo; if (c.compsUsed) c.compsUsed.add(c.comp); }
    c.svcStops = (c.svcStops || 0) + (ty > 0 ? 1 : 0); c._tw = null;
    const paid = this.spend(Math.round(cost * this.pitK())); this.detail(paid > 0 ? T('Arrêt terminé · −{m}', { m: fmtMoney(paid) }) : T('Arrêt terminé'), 2400);
  };
  /* arrêt obligatoire (course rapide) : vérifié en entrant dans le dernier tour, comme la règle des deux gommes */
  G.stratStep = function (dt) {          // refonte R14 : appelé par Game.step (ancienne surcouche)
    const R = this.race;
    if (!Strat.cal.done) Strat.calStep(this, dt);
    if (R.flag === 'yellow' || R.formation || R.rolling) for (const c of this.cars) if (c._tw) c._tw.y = true;
    if (R.state === 'green' && (this._fsT = (this._fsT || 0) + dt) > 0.5) { this._fsT = 0; for (const c of this.cars) if (!c.gone && !c.absent) Strat.saveCheck(this, c); }
    if (R.state === 'green' && (this._acT = (this._acT || 0) + dt) > 0.5) { this._acT = 0; Strat.autoComp(this); }
    if (!RaceK.mstop || R.state !== 'green' || R.formation || R.laps < 4) return;
    for (const c of this.cars) {
      if (c.gone || c.out || c._mstopChecked || c.lapNo < R.laps || c.absent) continue; c._mstopChecked = true;
      if (!c.svcStops) Rules.penalize(this, c, 'mstop', { fin: true });          // audit 8 (lot E) : ce que coûte un arrêt, plus 10 s (avant : un tour entier)
    }
  };
  /* bandeau pendant l'arrêt du joueur : ce que fait l'équipe et le temps restant */
  G.pitLabel = function (pit) {
    const c = this.player, ty = PitCrew.tyresOf(c), bits = [T('Arrêt {s} s', { s: Math.max(0, pit.dur - pit.t).toFixed(1) })];
    if (ty) bits.push(T('{n} pneus', { n: ty })); if ((pit.fuelAdd || 0) > 0.5) bits.push(T('+{n} L', { n: Math.round(pit.fuelAdd) }));
    if (c.dmg > 3 && (this.plan.rep | 0) !== 2) bits.push(T((this.plan.rep | 0) === 1 ? 'réparation rapide' : 'réparations'));
    return bits.join(' · ');
  };
  /* type de départ choisi en course rapide (arrêté ou lancé), sinon celui de la catégorie */
  const sm = Starts.mode; Starts.mode = function (G2) {
    const m = sm.call(this, G2), q = Save.quick && Save.quick.last;
    if (m === 'grid' || !Sport.of(G2).laps || G2.mode !== 'quick' || G2.special || !q || !q.stype) return m;
    return q.stype === 1 ? (Save.opt.formation && !G2.qm ? 'formation' : 'standing') : (Save.opt.formation ? 'rollform' : 'rolling');
  };
  /* équipe des stands : nombre de roues changées (animation) ; l'équipe se tient prête quand la voiture arrive dans la voie */
  PitCrew.tyresOf = (c) => {
    if (c === G.player && G.plan) { const ty = G.plan.tyres == null ? 4 : G.plan.tyres; return c.flat && !ty ? 2 : ty; }
    return G.twoTyres(c) ? 2 : 4;
  };
  /* arrêt « 2 pneus » : seulement si le train à moitié neuf tiendra jusqu'au prochain arrêt nécessaire (sinon il en coûterait un de plus) */
  const tt = G.twoTyres; G.twoTyres = function (c) {
    if (!tt.call(this, c) || (this.curDisc && this.curDisc.twoComp)) return false;          // en Grand Prix, on change toujours les 4 pneus
    const wl = Strat.wl(c); if (RaceK.wear <= 0 || !wl || !this.race) return true;
    const left = Strat.left(this, c), wm = wl / (COMP[c.comp] || COMP[1]).wear, fuel = Math.min(FUEL.tank, Math.max(c.fuel, Strat.fuelNeed(this, c, left)));
    return c.tire * 0.5 + wl * left / Strat.stintsAfter(this, c, left, wm, fuel) <= TYRE_CAP * 0.95;
  };
  const upP = G.updatePits; G.updatePits = function (dt) {
    upP.call(this, dt); let any = false;
    for (const c of this.cars) { const p = c.pit; if (!p || p.stage !== 'in' || p.pass || p.queue || p.stall < 0 || c.gone) continue; const d = p.sStall - Track.sSigned(c.pj.s); if (d < 80) { PitCrew.ready(p.stall, c, d); any = true; } }
    if (any) PitCrew.flush();
  };
  G.planAct = function (a) {
    const [k, v] = a.split(':'), pl = this.plan;
    if (k === 'lit') { pl.litres = clamp(Strat.litres(this) + (+v), FUEL.step, FUEL.tank); pl.fuel = 2; }
    else if (k in pl || k === 'tyres' || k === 'rep') pl[k] = +v;
    if (k === 'comp') pl.man = MFD.adv(this).wantWet;          // choix du joueur, et le temps qu'il faisait alors (Strat.autoComp)
    /* audit 7 : changé pendant l'arrêt (pause dans la boîte) : le carburant et la durée sont recalculés (avant, seuls l'appui et la pression comptaient) */
    const c = this.player, p = c && c.pit;
    if (p && (p.stage === 'service' || p.stage === 'in') && p.dur != null) { const t = p.stage === 'service' ? p.t || 0 : 0; p.fuelAdd = this.fuelAdd(c); p.dur = Math.max(t + 0.3, this.serviceTime(c)); }
  };
}
