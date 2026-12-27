'use strict';
/* =====================================================================
   13q. TOI, le personnage du joueur (refonte F1 25, lot 6 ; docs/PERSONNAGES.md, « Le joueur »)
   Le visage et le corps réglés à la création de la carrière (15zzzo-creation.js) sont rangés dans career.driver.look. Toute scène qui montre le joueur
   demande sa fiche ici : Perso.make(Toi.fiche(career, { … })). Il grandit et vieillit avec la carrière (career.age). Une carrière d'avant n'a pas de
   réglage : son visage est tiré de sa graine, toujours le même.
   ===================================================================== */
const Toi = (() => {
  const PEAUX = [['Claire', 'clair', 0], ['Mate', 'clair', 0xe0b48e], ['Brune', 'noir', 0xffe2c4], ['Noire', 'noir', 0], ['Dorée', 'asie', 0]];
  const YEUX = ['Bruns', 'Bleus', 'Verts', 'Noirs'], CORPS = [['Fin', -0.55, 0.15], ['Moyen', 0, 0.35], ['Costaud', 0.15, 1], ['Enveloppé', 0.65, 0.2]];
  const COUPES = [['Court', 'court'], ['Épais', 'epais'], ['Très court', 'ras'], ['Afro', 'afro'], ['Peigné', 'peigne'], ['Queue de cheval', 'queue'], ['Chignon', 'chignon'], ['Long', 'long']], TEINTES = [['Brun', 'brun'], ['Noir', 'noir'], ['Châtain', 'chatain'], ['Blond', 'blond'], ['Roux', 'roux']];
  /* visages de départ : chacun se retouche ensuite trait par trait */
  const VISAGES = [{ rond: 0.3, joues: 0.3 }, { fin: 0.5, nezPointe: 0.3, pommettes: 0.3 }, { carre: 0.5, machoire: 0.4, menton: 0.2 }, { rond: 0.2, nezLarge: 0.4, levres: 0.4 }, { fin: 0.2, nezLong: 0.4, sourcils: 0.4, oreilles: 0.3 }, { carre: 0.2, yeux: 0.4, joues: 0.4, nezPointe: -0.3 }];
  const TRAITS = [['joues', 'Joues'], ['nezLarge', 'Largeur du nez'], ['nezLong', 'Longueur du nez'], ['menton', 'Menton'], ['machoire', 'Mâchoire'], ['levres', 'Lèvres'], ['yeux', 'Taille des yeux'], ['sourcils', 'Sourcils'], ['oreilles', 'Oreilles']];
  const AGE = [10, 20];
  const def = (seed) => { const r = mulberry32((seed ^ 0x70e1) >>> 0 || 1), n = (k) => Math.floor(r() * k); return { sexe: 'h', peau: n(5), oeil: n(4), coupe: n(5), teinte: n(5), corps: 1, taille: 0, v: n(VISAGES.length), t: {} }; };
  function san(x) {
    if (!x || typeof x !== 'object') return null; const I = (v, b, d) => (Number.isInteger(v) && v >= 0 && v < b ? v : d), F = (v) => (typeof v === 'number' && isFinite(v) ? clamp(v, -1, 1) : 0), t = {};
    if (x.t && typeof x.t === 'object') for (const [k] of TRAITS) { const v = F(x.t[k]); if (v) t[k] = v; }
    return { sexe: x.sexe === 'f' ? 'f' : 'h', peau: I(x.peau, PEAUX.length, 0), oeil: I(x.oeil, YEUX.length, 0), coupe: I(x.coupe, COUPES.length, 0), teinte: I(x.teinte, TEINTES.length, 0), corps: I(x.corps, CORPS.length, 1), taille: F(x.taille), v: I(x.v, VISAGES.length, 0), t };
  }
  /* peau d'un parent : la même que celle du joueur */
  const SKIN = { clair: 'claire', noir: 'noire', asie: 'asief' }, skin = (l, sexe) => { const p = PEAUX[l.peau], o = { peau: sexe === 'f' ? SKIN[p[1]] : p[1] }; if (p[2]) o.teint = p[2]; return o; };
  /* fiche complète d'un réglage : l'âge, puis la tenue de course aux couleurs données */
  function fiche(l, age, o) {
    const b = CORPS[l.corps], f = l.sexe === 'f' ? 1 : 0;
    return Object.assign({ sexe: l.sexe, age, taille: Perso.tailleOf(age, f) * (1 + 0.07 * l.taille), corpulence: b[1], muscle: b[2], oeil: l.oeil, cheveux: COUPES[l.coupe][1], chev: TEINTES[l.teinte][1], visage: Object.assign({}, VISAGES[l.v], l.t) }, skin(l, l.sexe), o);
  }
  const look = (c) => (c.driver && c.driver.look) || def(c.seed | 0);
  const suit = (c1, c2, c) => ({ type: 'pilote', c1, c2, motif: 1, logos: c && c.contract ? [Marques.of(c.contract.brand)] : [] });
  /* le joueur d'une carrière : combinaison et casque de son garage, sauf demande contraire dans o */
  function of(c, o) { const P = Game.root.meta.paint, b = c.boss, c1 = P.suit >= 0 ? P.suit : b ? b.col : 0x1d4ed8; return fiche(look(c), clamp(c.age, AGE[0], 75), Object.assign({ tenue: suit(c1, b ? b.c2 : 0xffffff, c) }, o)); }
  /* les proches : ils ressemblent au joueur. Sam, le mécano du club, est toujours le même */
  const mere = (l) => Object.assign({ sexe: 'f', age: 41, corpulence: 0.1, oeil: l.oeil, cheveux: l.peau >= 2 && l.peau < 4 ? 'chignon' : 'long', chev: TEINTES[l.teinte][1], visage: { rond: 0.2 }, tenue: { type: 'veste', c1: 0x7a4a6a, c2: 0xd9c7a3 } }, skin(l, 'f'));
  const pere = (l) => Object.assign({ sexe: 'h', age: 44, corpulence: 0.35, oeil: l.oeil, cheveux: 'court', chev: TEINTES[l.teinte][1], barbe: 0.6, visage: { carre: 0.2 }, tenue: { type: 'chemise', c1: 0x3d5a80, c2: 0xe8e2d4 } }, skin(l, 'h'));
  const sam = (c1, c2) => ({ sexe: 'h', age: 34, muscle: 0.5, peau: 'noir', oeil: 0, cheveux: 'ras', chev: 'noir', barbe: 0.25, visage: { nezLarge: 0.2, levres: 0.2 }, tenue: { type: 'meca', c1, c2 }, coiffe: { type: 'casquette', c1: c2, envers: true } });
  return { PEAUX, YEUX, CORPS, COUPES, TEINTES, VISAGES, TRAITS, AGE, def, san, fiche, look, of, suit, mere, pere, sam };
})();
