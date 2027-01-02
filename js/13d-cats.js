'use strict';
/* =====================================================================
   7e. CATÉGORIES (OVALIA 2) : la liste des 9 catégories, celles ouvertes au départ, la condition affichée sur
   le cadenas des autres, et l'échelle d'argent propre à chacune. Les déblocages sont communs à toutes les carrières.
   disc : discipline de course déjà jouable (05c-bodies.js) ; null = catégorie qui arrive avec le nouveau contenu.
   ===================================================================== */
const CATEGORIES = [
  { id: 'kart', name: 'Karting', disc: 'kart', open: true, eco: 0.25, col: '#22c4a6', desc: 'Petits, légers et nerveux : la porte d\'entrée de la course.' },
  { id: 'late', name: 'Late models', disc: 'late', open: true, eco: 0.4, col: '#1d6fd8', desc: 'L\'entrée en carrière : ovales courts, beaucoup de contact.' },
  { id: 'stock', name: 'Stock-car', disc: 'stock', open: true, eco: 1, col: '#ffd23f', desc: 'La catégorie reine : aspiration, pelotons serrés.' },
  { id: 'mod', name: 'Modifieds', disc: 'dirt', open: false, eco: 0.5, col: '#c2703d', desc: 'Légères, roues apparentes : faites pour glisser sur la terre.', cond: 'Top 10 d\'une saison de Late models' },
  { id: 'truck', name: 'Pick-up', disc: 'truck', open: false, eco: 0.8, col: '#7b8794', desc: 'Lourds et larges : bagarres au contact, freinages longs.', cond: '3 podiums en Late models ou en Stock-car' },
  { id: 'retro', name: 'Anciennes', disc: 'retro', open: false, eco: 0.7, col: '#b08d57', desc: 'Moins d\'adhérence et de freins, du chrome et du caractère.', cond: 'Gagner une course en division Nationale' },
  { id: 'sprint', name: 'Sprint cars', disc: 'sprint', open: false, eco: 0.7, col: '#e63946', desc: 'Très puissantes et légères, ailerons géants, sur la terre.', cond: 'Titre régional en Modifieds' },
  { id: 'gt', name: 'GT', disc: 'gt', open: false, eco: 1.3, col: '#2a9d5c', desc: 'Voitures de grand tourisme sur circuits routiers.', cond: 'Gagner une course sur un circuit routier' },
  { id: 'endu', name: 'Endurance', disc: 'proto', open: false, eco: 1.8, col: '#ff8c42', desc: 'Prototypes et GT sur la même piste : relais, nuit, trafic à gérer.', cond: 'Titre national en GT' },
  { id: 'indy', name: 'Monoplaces américaines', disc: 'indy', open: false, eco: 1.6, col: '#4da3ff', desc: 'Monoplaces à l\'américaine : très rapides sur ovales comme sur routiers, départ lancé derrière la voiture de sécurité, pas d\'aileron mobile.', cond: 'Titre national en Stock-car' },
  { id: 'gp', name: 'Grand Prix', disc: 'gp', open: false, eco: 2.2, col: '#e8173a', desc: 'Les monoplaces les plus pointues, seulement sur circuits routiers : départ arrêté aux feux, aileron mobile (DRS), deux gommes obligatoires.', cond: 'Titre national en Formule Espoirs ou en Monoplaces' },
  { id: 'hyper', name: 'Hypercars', disc: 'hyper', open: false, eco: 2.5, col: '#7b4dd6', desc: 'Énormément d\'appui : circuits routiers, longues courses.', cond: 'Titre Élite en GT ou en Monoplaces' },
  { id: 'legends', name: 'Legends', disc: 'legends', open: false, eco: 0.35, col: '#c99a5b', desc: 'Répliques de voitures des années 30 sur ovales courts.', cond: 'Courir une course de Late models' },
  { id: 'midget', name: 'Midgets', disc: 'midget', open: false, eco: 0.45, col: '#ff7a59', desc: 'Minuscules monoplaces de terre, très puissantes pour leur poids.', cond: 'Monter sur un podium en Late models' },
  { id: 'smod', name: 'Super-modifieds', disc: 'smod', open: false, eco: 0.75, col: '#9b5de5', desc: 'Aileron géant décalé, moteur énorme : les plus folles des ovales.', cond: 'Gagner une course de Sprint cars' },
  { id: 'rx', name: 'Rallycross', disc: 'rx', open: false, eco: 0.9, col: '#7cb518', desc: 'Terre et asphalte, départs à 6, tour joker obligatoire.', cond: 'Finir dans les 5 premiers d\'une saison de Modifieds' },
  { id: 'drift', name: 'Drift', disc: 'drift', open: false, eco: 0.9, col: '#f15bb5', desc: 'Classement aux points de glisse : angle, vitesse, enchaînements.', cond: 'Monter sur un podium en GT' },
  { id: 'fe', name: 'Formule électrique', disc: 'fe', open: false, eco: 1.4, col: '#00bbf9', desc: 'Gère ta batterie, déclenche le mode attaque au bon moment.', cond: 'Monter sur un podium en Formule régionale ou en Monoplaces' },
  { id: 'derby', name: 'Derby de démolition', disc: 'derby', open: true, fun: true, eco: 0.3, col: '#8d99ae', desc: 'Une arène, 3 minutes au plus : percute les autres, le dernier qui roule gagne.' },
  { id: 'mower', name: 'Tondeuses à gazon', disc: 'mower', open: true, fun: true, eco: 0.3, col: '#55a630', desc: 'Des tondeuses autoportées et beaucoup de sérieux.' },
  { id: 'monster', name: 'Camions monstres', disc: 'monster', open: true, fun: true, eco: 0.3, col: '#ef476f', desc: 'Roues géantes et bosses : ça saute et ça rebondit.' },
];
const CAT = Object.fromEntries(CATEGORIES.map((k) => [k.id, k]));
