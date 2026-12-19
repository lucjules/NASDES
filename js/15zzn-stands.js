/* ===================== stands : pièces changées pendant l'arrêt =====================
   Les mécaniciens changent l'aileron (ou la lame, le pare-chocs) trop abîmé ou perdu (05o-pieces.js, chorégraphie dans 07-pit.js).
   Cela prend du temps : environ 2,4 s par pièce, comptées dans la durée de l'arrêt et dans l'estimation du plan d'arrêt.
   « Aucune réparation » dans le plan : on ne touche à rien. */
{
  const G = Game, WING_T = 2.4;
  PitCrew.partsOf = (c) => (c === G.player && G.plan && (G.plan.rep | 0) === 2 ? [] : Pieces.toChange(c));
  const wings = (c) => PitCrew.partsOf(c).filter((k) => k === 'fw' || k === 'rw');
  const pt = G.planTime; if (pt) G.planTime = function (c) { return pt.apply(this, arguments) + WING_T * wings(c).length; };
  const sv = G.serviceTime; G.serviceTime = function (c) { const t = sv.apply(this, arguments); return c === this.player && this.planTime ? t : t + WING_T * wings(c).length; };          // le joueur : déjà compté par planTime
  /* fin de l'arrêt : la pièce changée est neuve, même si l'arrêt était trop court pour voir toute la pose (réparation partielle comprise) */
  const rp = G.repair; G.repair = function (c) {
    const sw = wings(c), r = rp.apply(this, arguments);
    for (const k of sw) Pieces.restorePart(c, k === 'fw' ? PART.splitter : PART.wing);
    if (c.pit) c.pit.wing = null;
    return r;
  };
}
