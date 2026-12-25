'use strict';
/* =====================================================================
   3b. STANDS ADAPTÉS (OVALIA 4)
   Avant : un seul complexe de stands, aux mêmes distances partout (voie à 20 m de l'axe, boîtes à 27 m, garages à 35–39 m,
   22 boîtes quel que soit le plateau). Sur 23 circuits sur 41, la voie ou les boîtes tombaient derrière la barrière intérieure :
   entrée impossible, voitures bloquées contre un mur invisible, garages traversés.
   Maintenant la disposition est calculée pour chaque course :
   - selon le TYPE de véhicule et de circuit (8 types : garages permanents, stands de ville, stands d'ovale, petits ovales et terre,
     karting, tondeuses, derby, camions monstres) : largeur de voie, profondeur des boîtes, matériel, nombre de mécaniciens, limiteur ;
   - selon la PLACE réelle : distance libre côté intérieur mesurée sur le tracé (une autre portion de piste, un virage serré),
     longueur de la ligne droite (la voie peut commencer dans le virage s'il est assez large) ;
   - une boîte par voiture quand la place le permet, sinon une zone de service commune (on prend la première place libre,
     on attend son tour à l'entrée si tout est pris) ;
   - la barrière intérieure s'ouvre devant les stands : elle passe derrière les boîtes (muret ou façade des garages),
     on ne traverse plus ni garages ni matériel.
   ===================================================================== */
const PIT_KINDS = {
  //          voie  boîte matériel bâtiment écart km/h  mécaniciens
  garage:  { lane: 6.5, box: 7.0, eq: 5.0, bld: 8, gap: 10, kmh: 80, crew: 8, name: 'Garages permanents' },
  street:  { lane: 6.0, box: 7.0, eq: 4.0, bld: 0, gap: 9, kmh: 60, crew: 7, name: 'Stands de ville' },
  oval:    { lane: 6.5, box: 7.5, eq: 2.6, bld: 7, gap: 9, kmh: 72, crew: 6, name: 'Stands d\'ovale' },
  short:   { lane: 5.5, box: 6.5, eq: 4.0, bld: 0, gap: 7, kmh: 50, crew: 4, name: 'Stands de petit ovale' },
  kart:    { lane: 4.5, box: 5.5, eq: 3.0, bld: 0, gap: 6.2, kmh: 30, crew: 2, name: 'Zone de karting' },
  mower:   { lane: 4.5, box: 5.5, eq: 3.5, bld: 0, gap: 6.2, kmh: 25, crew: 2, name: 'Atelier de jardin' },
  derby:   { lane: 6.0, box: 7.0, eq: 4.0, bld: 0, gap: 7.5, kmh: 30, crew: 3, name: 'Parc des épaves' },
  monster: { lane: 8.0, box: 8.5, eq: 5.0, bld: 0, gap: 10, kmh: 30, crew: 4, name: 'Parc des monstres' }
};

const PitLayout = (() => {
  const GMIN = 6.2;                      // une voiture (4,8 m) + de quoi s'arrêter sans toucher la voisine
  const STREET = /^(city|urban|port|riviera)$/;
  /* type de stands : d'abord le véhicule, ensuite le circuit (une même catégorie n'a pas les mêmes stands sur ovale et en ville) */
  function kindFor(discId, d) {
    d = d || Track.def; const th = (d && d.theme) || '', street = STREET.test(th);
    const road = !!(d && d.segs && d.segs.some((s) => s[0] === 'A' && s[1] < 0)) && !(d.bankDeg > 0);      // virages à droite, sans devers : circuit routier
    switch (discId) {
      case 'kart': return 'kart';
      case 'mower': return 'mower';
      case 'derby': return 'derby';
      case 'monster': return 'monster';
      case 'gp': case 'freg': case 'fesp': case 'fe': case 'gt': case 'proto': case 'hyper': case 'tour': case 'heavy': return street ? 'street' : 'garage';
      case 'indy': return street ? 'street' : road ? 'garage' : 'oval';
      case 'stock': case 'truck': case 'retro': return street ? 'street' : road ? 'garage' : 'oval';
      case 'late': case 'legends': case 'midget': case 'sprint': case 'dirt': case 'smod': case 'rx': case 'drift': return 'short';
      default: return road ? 'garage' : 'oval';
    }
  }
  /* place libre côté intérieur le long de la ligne droite : on s'arrête dès qu'on rencontre une autre portion de la piste */
  function roomIn(h) {
    let best = 160; const f = {}, q = {};
    for (let s = -h; s <= h + 0.1; s += Math.max(8, h / 10)) {
      Track.frame(s, f);
      for (let lat = Track.HW + 2; lat < best; lat += 1) {
        const x = f.x + f.lx * lat, z = f.z + f.lz * lat; Track.project(x, z, q);
        if (Math.abs(Track.wrapDelta(q.s, s)) > 40 && Math.abs(q.lat) < Track.HW + 6) { best = lat; break; }
      }
    }
    return best;
  }
  const cache = {};
  function apply(discId, n) {
    const d = Track.def, PT = CFG.pit, kind = kindFor(discId, d), K = PIT_KINDS[kind];
    n = clamp(Math.round(n || CFG.race.cars), 1, CFG.race.maxCars);
    const seg0 = d.segs && d.segs[0], h = seg0 && seg0[0] === 'S' ? Track.L / 2 : 20, A = Track.apronLat;          // lot C : la ligne droite construite (raccordements)
    const ck = d.id + '|' + (d.len || Track.total) + '|' + h;
    const lim = cache[ck] != null ? cache[ck] : (cache[ck] = roomIn(h));
    // en largeur : voie, boîtes, matériel (muret, chariots, tentes, garages), bâtiment
    const laneIn = A + 0.5, laneOut = laneIn + K.lane, boxIn = laneOut, boxOut = boxIn + K.box;
    let eq = K.eq, bld = K.bld;
    if (boxOut + 0.3 + eq + bld + 4 > lim) bld = 0;
    if (boxOut + 0.3 + eq + 3 > lim) eq = Math.max(1.2, lim - boxOut - 3.3);
    const none = boxOut + 2 > lim;
    const eqIn = boxOut + 0.3, eqOut = eqIn + eq, bldOut = eqOut + (bld ? bld + 0.6 : 0);
    // en longueur : la voie commence dans le virage s'il est assez large de ce côté, sinon à la fin du virage
    const rIn = Track.cornerRadius(-h - 4, laneOut + 2), rOut = Track.cornerRadius(h + 4, laneOut + 2);
    const ramp = clamp(h * 0.45, 20, 85);
    const into = (r) => (isFinite(r) ? (r > 10 ? ramp * 0.45 : 2) : ramp * 0.45);
    // très longue ligne droite : la voie ne prend que la longueur utile (les boîtes + les bretelles), comme sur un vrai circuit
    const need = Math.max(140, (n - 1) * K.gap / 2 + 15 + ramp), short = h > need + 30;
    const entryS = short ? -need : -h - into(rIn), laneStart = entryS + ramp, exitS = short ? need : h + into(rOut), laneEnd = exitS - ramp;
    const s0 = laneStart + 5, s1 = laneEnd - 5, avail = Math.max(0, s1 - s0);
    let count, gap, pool = false;
    if (avail >= (n - 1) * K.gap) { count = n; gap = K.gap; }
    else if (avail >= (n - 1) * GMIN) { count = n; gap = avail / Math.max(1, n - 1); }
    else { pool = true; count = Math.max(2, Math.floor(avail / GMIN) + 1); gap = count > 1 ? Math.min(K.gap, avail / (count - 1)) : GMIN; }
    const mid = (s0 + s1) / 2, stall0 = mid - (count - 1) * gap / 2;
    Object.assign(PT, {
      kind, K, none, pool, n, count, gap, stall0, entryS, laneStart, laneEnd, exitS, endS: exitS + 60,
      takeS: short ? entryS - 170 : Math.min(-(h + Math.PI * Track.R1 * 0.48), entryS - 45),          // on se range côté stands assez tôt pour freiner
      limit: K.kmh / 3.6, crew: K.crew,
      lat: (laneIn + laneOut) / 2, laneIn, laneOut, boxIn, boxOut, stallLat: boxIn + Math.max(1.55, K.box * 0.3),          // la voiture s'arrête près de la voie : on ressort sans toucher la boîte d'à côté
      eqIn, eqOut, bldOut, slabOut: Math.max(eqOut, bldOut) + 0.4, room: lim
    });
    PitLayout.key = discId + '|' + d.id + '|' + n;
    return PT;
  }
  /* barrière intérieure à l'abscisse s : devant les boîtes, elle passe derrière elles (muret / façade) ; le long des bretelles,
     elle borde la voie ; ailleurs, la barrière du circuit */
  function innerAt(s) {
    const PT = CFG.pit; if (!PT.K || PT.none) return Track.infLat;
    const ss = Track.sSigned(s); if (ss < PT.entryS - 1 || ss > PT.exitS + 1) return Track.infLat;
    const a = PT.stall0 - PT.gap * 0.5 - 4, b = PT.stall0 + (PT.count - 1) * PT.gap + PT.gap * 0.5 + 4;
    if (ss > a && ss < b) return PT.eqIn;
    return PT.laneOut + 1.2;          // bretelles : la voie est bordée côté intérieur (on ne coupe plus par l'herbe)
  }
  /* attribution des boîtes en début de course : le joueur au milieu, les autres autour ; zone commune : rien d'attribué */
  function assign(G) {
    const PT = CFG.pit, act = G.cars.filter((c) => !c.absent);
    G.pitSpots = new Array(PT.count || 0).fill(null);
    for (const c of G.cars) { c.pitStall = null; c.pitSpot = null; }
    if (!PT.K || PT.none) return;
    if (act.length > PT.count) PT.pool = true;                // plateau plus grand que prévu : zone commune
    if (PT.pool) return;
    const mid = Math.floor((PT.count - 1) / 2), order = [mid]; for (let k = 0; k < PT.count; k++) if (k !== mid) order.push(k);
    const cars = [G.player, ...act.filter((c) => c !== G.player)];
    cars.forEach((c, i) => { c.pitStall = order[i % order.length]; });
  }
  /* zone commune : place libre la plus avancée (on ne passe pas devant les voitures arrêtées), -1 si tout est pris.
     Une place est tenue tant que sa voiture n'est pas dépannée et ne l'a pas rendue (c.pitSpot) */
  const held = (o, k) => !!o && !o.gone && o.pitSpot === k;
  function take(G, c) {
    const PT = CFG.pit; if (!PT.pool) return c.pitStall != null ? c.pitStall : 0;
    const S = G.pitSpots && G.pitSpots.length === PT.count ? G.pitSpots : (G.pitSpots = new Array(PT.count).fill(null));
    if (c.pitSpot != null && S[c.pitSpot] === c) return c.pitSpot;
    for (let k = S.length - 1; k >= 0; k--) if (!held(S[k], k)) { S[k] = c; c.pitSpot = k; return k; }
    return -1;
  }
  function free(G, c) { const S = G.pitSpots; if (S && c.pitSpot != null && S[c.pitSpot] === c) S[c.pitSpot] = null; c.pitSpot = null; }
  return { kindFor, apply, innerAt, assign, take, free, key: '', want: { disc: null, n: 22 } };
})();
/* chaque changement de circuit recalcule les stands pour la course demandée (catégorie et plateau : PitLayout.want, réglé par startRace).
   Track.sketch : tracé seul, pour dessiner les vignettes au chargement (15h-menus.js) ; la place des stands se calcule quand on y court */
{
  const cf = Track.configure;
  Track.configure = function (d) { const O = cf.apply(this, arguments); if (!Track.sketch) PitLayout.apply(PitLayout.want.disc, PitLayout.want.n); O.pit = CFG.pit; return O; };
  PitLayout.apply(null, 22);
}

/* la voiture est-elle dans la voie ou dans une boîte ? (la dalle de matériel et les garages ne comptent pas) */
Track.inPit = (s, lat) => {
  const PT = CFG.pit; if (PT.none || lat <= Track.apronLat || lat >= (PT.boxOut || PT.slabOut) + 0.6) return false;
  const ss = Track.sSigned(s); return ss > PT.entryS - 2 && ss < PT.exitS + 2;
};
Track.innerAt = PitLayout.innerAt;
