'use strict';
/* =====================================================================
   15zw. MONOPLACES DE LA VOIE VITESSE (plan 2027 · lot 9)
   - Formule régionale : nouvelle catégorie, la petite sœur du Grand Prix (moins de puissance et d'appui, pas d'aileron
     mobile, une seule gomme) ; silhouette 'fr' dans 05f-gp.js ; fiche de réalité ci-dessous.
   - Taille des monoplaces : Grand Prix, Formule électrique et Formule régionale à la taille de leur fiche (VEH_DIM)
     et à leur empattement réel (VEH_WB : il règle le rayon de braquage à basse vitesse).
   ===================================================================== */

/* fiche : monoplace de formule régionale à moteur turbo de 1,8 L (châssis de 2018, 4,86 × 1,85 m, 270 ch, environ
   690 kg avec pilote, 260 km/h en pointe : relevés publiés des écuries et du constructeur du châssis) ; accélération,
   freinage et adhérence à 100 km/h sont des ordres de grandeur, entre le kart à boîte et la monoplace de Grand Prix */
REAL.freg = { v: 255, acc: [100, 3.6], brk: [100, 30], g: 1.6, m: 690, ch: 270, L: 4.86, l: 1.85, surf: 'asphalt', ref: 'monoplace de formule régionale (moteur turbo de 1,8 L, châssis de 2018)' };

DISCIPLINES.push({ id: 'freg', name: 'Formule régionale', desc: 'La petite sœur du Grand Prix : moins de puissance et d\'appui, pas d\'aileron mobile, une seule gomme.',
  tracks: ['vallon', 'roads', 'corniche', 'pont', 'urbain'], body: 'fr', start: 'standing',
  k: { vMax: 1.03, accel: 1.2, grip: 1.35, brake: 1.4, mass: -800, draft: 0.65, wear: 1 } });
DISC.freg = DISCIPLINES[DISCIPLINES.length - 1];

CATEGORIES.push({ id: 'freg', name: 'Formule régionale', disc: 'freg', open: true, eco: 0.6, col: '#5c7cfa', desc: 'La première marche des monoplaces : circuits routiers et rues, départ arrêté aux feux.' });
CAT.freg = CATEGORIES[CATEGORIES.length - 1];
Object.assign(AERO_OF, { freg: 0.3 });
Object.assign(LAP_K, { freg: 0.96 });          // tour seul en Arcade : 0,87 × le stock-car (Grand Prix 0,77), mesuré au Vallon et au routier court
Object.assign(SPD_K, { freg: 1.17 });
Object.assign(CAT_FAM, { freg: 'road' });
Object.assign(CAT_LIC, { freg: 1 });
CFG.career.venues.push({ id: 'ffreg', name: 'Finale régionale des monoplaces', track: 'corniche', laps: 8, sky: 'golden', weather: { rainP: 0.2, windMax: 6, temp: 24 }, grip: 1, wear: 1, mist: 1, pay: 1.3, pts: 1.5, note: 'Finale au bord de la mer · points ×1,5' });
FINALS.push('ffreg');
CAT_SEASON.freg = { races: 10, final: 'ffreg' };

/* taille (longueur, largeur, masse plancher) et empattement des monoplaces, d'après les fiches */
Object.assign(VEH_DIM, { f1: [5.6, 2.0, 700], fe: [5.0, 1.7, 700], fr: [4.86, 1.85, 600] });
Object.assign(VEH_WB, { f1: 3.6, fe: 2.97, fr: 2.75 });

/* ---------- pénalités en secondes (Grand Prix, Formule électrique, Formule régionale) ----------
   Au lieu d'un passage par les stands : 5 s (vitesse dans les stands, limites de piste, ligne jaune) ou 10 s (contact
   dangereux, dépassement sous drapeau jaune), cumulables. Elles se purgent à l'arrêt suivant (la voiture attend avant
   le travail des mécaniciens) ; celles qui restent à l'arrivée s'ajoutent au temps, et le classement en tient compte. */
/* refonte R14 : aussi les séries sans voie des stands (karting, rallycross, tondeuses, camions monstres), où la pénalité s'ajoute au temps ;
   avant, elles recevaient un passage par les stands impossible à faire, changé en tour de pénalité */
const SEC_PEN = new Set(['gp', 'freg', 'fe', 'kart', 'rx', 'mower', 'monster']);
const SEC_OF = { speed: 5, limits: 5, apron: 5, jump: 5, blue: 5, yellow: 10, contact: 10 };
const secPen = (G) => !!(G.curDisc && SEC_PEN.has(G.curDisc.id));
{
  const pz = Rules.penalize; Rules.penalize = function (G, car, why) {
    if (!secPen(G)) return pz.call(this, G, car, why);
    if ((G.noPen && why !== 'jump') || G.derby || G.race.state !== 'green') return;          // faux départ : puni même en règles simplifiées (15zk), ici en secondes et une seule fois
    const s = SEC_OF[why] || 5; car.penS = (car.penS || 0) + s; car.penTot = (car.penTot || 0) + s;
    G.penLog.push({ id: car.id, why, s });
    if (car === G.player) {
      G.flagBanner = { txt: T('+{s} S', { s }), cls: 'red', until: G.time + 2.2 };
      G.toast(T(CFG.pit.none || !CFG.pit.K ? 'Pénalité de {s} s ({w}) : ajoutée à ton temps' : 'Pénalité de {s} s ({w}) : purgée au prochain arrêt, sinon ajoutée à ton temps', { s, w: T(Rules.WHY[why] || why) }), 3600);
      if (typeof Chatter !== 'undefined' && Chatter.penalty) Chatter.penalty(G, car, why, s);
    }
  };
  /* arrêt : la pénalité en attente allonge l'immobilisation (une seule fois par arrêt, même si la durée est recalculée) */
  const sv = Game.serviceTime; Game.serviceTime = function (c) {
    let t = sv.call(this, c); const P = c.pit;
    if (P && P.stage === 'service') {
      if (!P.penS && c.penS > 0) { P.penS = c.penS; c.penS = 0; if (c === this.player) this.toast(T('Pénalité de {s} s purgée pendant l\'arrêt', { s: P.penS }), 2400); }
      if (P.penS) t += P.penS;
    } else if (c.penS > 0) t += c.penS;          // estimation affichée dans le plan d'arrêt
    return t;
  };
  /* arrivée : le temps de pénalité restant s'ajoute ; les voitures arrivées sont reclassées (même nombre de tours) */
  const pg = Game.progress; Game.progress = function (c, dt) {
    const was = c.finished, r = pg.call(this, c, dt);
    if (!was && c.finished && secPen(this)) {
      if (c.penS > 0) { c.finishTime += c.penS; c.penAdded = c.penS; c.penS = 0; if (c === this.player) this.toast(T('{s} s de pénalité ajoutées à ton temps', { s: c.penAdded }), 3000); }
      const fin = this.cars.filter((x) => x.finished && !x.absent), laps = (x) => Math.round((x.finishDist || 0) / Track.total);
      if (fin.some((x) => x.penAdded)) fin.sort((a, b) => laps(b) - laps(a) || a.finishTime - b.finishTime).forEach((x, i) => { x.finishPos = i + 1; });
    }
    return r;
  };
  Game.penReset = function () { for (const c of this.cars) { c.penS = 0; c.penTot = 0; c.penAdded = 0; } };          // refonte R14 : appelé au début de Game.startRace (ancienne surcouche)
  /* parc fermé : les qualifications et la course se suivent sans passage au garage ; on le dit, et seul l'appui se
     règle encore aux arrêts (comme l'aileron avant) */
  const qf = Qualy.finish; Qualy.finish = function (G, skipped) {
    const r = qf.call(this, G, skipped);
    if (secPen(G) && !skipped) G.toast(T('Parc fermé : réglages figés jusqu\'à l\'arrivée (seul l\'appui change aux arrêts)'), 3400);
    return r;
  };
}
