'use strict';
/* =====================================================================
   LOT 7 · PHYSIQUE V2 (mode Réaliste seulement : Arcade et Simulation ne changent pas)
   - pneus : fenêtre de température asymétrique (des pneus froids accrochent nettement moins, des pneus trop chauds un peu moins) ;
     (la falaise d'usure, d'abord propre à ce mode, vaut pour tous depuis l'audit 8, lot B) ; en glissade, les pneus accrochent moins qu'à la limite
     (le frottement de glissement est plus faible que le frottement d'adhérence) ;
   - air sale : derrière une voiture, une voiture à appui perd de l'adhérence en virage, d'autant plus que l'appui compte pour elle ;
   - aspiration latérale : deux voitures côte à côte en ligne droite se freinent un peu l'une l'autre ;
   - la gomme de la piste (15zn-matieres.js) est posée dès le départ sur la ligne de course (10b-ligne.js).
   Tout passe par carPerf : l'IA (AI.gripOf, AI.speedLimit) voit les mêmes chiffres que la physique.
   ===================================================================== */
const Phys2 = (() => {
  const K = { on: true, cold: 0.7, hot: 1.05, temp: 0.09, slide: 0.1, dirty: 0.25, side: 0.008 };          // cold / hot : fenêtre de la gomme (COMP cw / hw) resserrée côté froid ; la falaise d'usure est pour tous les modes depuis le lot B (tireWearGrip)
  /* température : 1 dans la fenêtre ; le froid ferme la fenêtre plus vite que le chaud */
  const ttg = tireTempGrip;
  tireTempGrip = function (car) {
    if (!Phys.real || !K.on) return ttg(car);
    const C = COMP[car.comp | 0] || COMP[1], d = car.tt - C.topt, x = d < 0 ? d / (K.cold * C.cw) : d / (K.hot * C.hw);
    return 1 - K.temp * Math.min(x * x, 2.6);
  };
  /* usure, glissade, air sale, aspiration latérale */
  const cp = carPerf;
  carPerf = function (car, out) {
    const o = cp(car, out);
    if (!Phys.real || !K.on) return o;
    const slip = Math.abs(car.vl || 0) / (Math.abs(car.vf || 0) + 3); if (slip > 0.1) o.grip *= 1 - K.slide * smooth01((slip - 0.1) / 0.5);
    const a = car.P && car.P.aero || 0; if (a && car.draft > 0.05) o.grip *= 1 - K.dirty * a * Math.min(1, car.draft);
    if (car.sideD) o.vMax *= 1 - K.side * car.sideD;
    return o;
  };
  /* aspiration latérale : à côté (moins de 5 m en long, 1,8 à 3,6 m en travers), en ligne droite, au-dessus de 30 m/s */
  function side(G) {
    for (const c of G.cars) c.sideD = 0;
    if (!Phys.real || !K.on) return;
    for (const c of G.cars) {
      if (c.gone || c.absent || c.vf < 30 || isFinite(Track.cornerRadius(c.pj.s, 0))) continue;
      for (const o of G.cars) {
        if (o === c || o.gone || o.absent) continue;
        const ds = Math.abs(Track.wrapDelta(o.pj.s, c.pj.s)), dl = Math.abs(o.pj.lat - c.pj.lat);
        if (ds < 5 && dl > 1.8 && dl < 3.6) c.sideD = Math.max(c.sideD, (1 - ds / 5) * (1 - (dl - 1.8) / 1.8));
      }
    }
  }
  return { K, side };
})();

/* ---------- branchements ---------- */
{
  const G = Game;
  /* même graine = même course, aussi quand on enchaîne les courses dans la même page (reporté du lot 2) : les voitures sont réutilisées
     d'une course à l'autre et gardaient des états de la précédente (rapport engagé, régime, élan de relance, aspiration, sortie de piste,
     pénalité de vitesse, suspension, file de départ pour les relances, fenêtre d'arrêt aux stands…) ; la course suivante partait donc un peu différemment. On les remet comme sur une voiture neuve. */
  const GONE = ['boostT', '_inLane', '_offT', '_pop', '_pfc', 'lapPart', 'speedPen', 'lastZone', 'touchT', 'tsAcc', 'sideD', 'push', '_ahead', 'startLane', 'gd', 'sf', '_ersBtn', '_rk', '_gb', '_spT', '_win'];
  G.carReset = function () {          // refonte R14 : appelé au début de Game.startRace (ancienne surcouche, partie « avant »)
    for (const c of this.cars || []) { for (const k of GONE) delete c[k]; c.y = c.vp = c.vb = c.vr = c.dp = c.dr = 0; c._d = 0; c.tail = 0; c.gear = 1; c.rpm = 0.18; c._thrP = 0; c.shiftT = 0; c.surface = 0; }
  };
  G.physStart = function () {          // refonte R14 : appelé à la fin de Game.startRace (ancienne surcouche, partie « après »)
    for (const c of this.cars || []) { c._wpx = c.x; c._wpz = c.z; }
    if (FX.seed) FX.seed(((this.seed || 1) ^ 0x2545f491) >>> 0 || 1);          // débris de carrosserie : hasard de la graine (ils décident ensuite des drapeaux jaunes et de la voiture de sécurité)
  };
  const ud = G.updateDraft;
  G.updateDraft = function (dt) { const r = ud.apply(this, arguments); Phys2.side(this); return r; };
}
