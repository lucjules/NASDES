# Le circuit vivant

Le circuit change pendant la course, et c'est toujours annoncé à l'écran.

## Ce qui bouge

- **Barrière mobile.** Dans une ligne droite, une rangée de blocs rouges et blancs avance sur la route et en ferme une partie, d'un côté, puis de l'autre, puis plus rien. Deux panneaux à flèches et des feux orange montrent le côté libre. Une barrière par circuit, deux sur les circuits de plus de 3,2 km.
- **Pont levant.** Ports, bords de mer et gorges : c'est une moitié de la route qui se lève, avec l'eau dessous. Même règle que la barrière.
- **Raccourci.** À l'intérieur d'un virage serré à gauche, une barrière s'efface un peu avant la mi-course et un chemin de terre battue s'ouvre jusqu'à l'arrivée. Il porte comme la piste et n'est pas compté comme une sortie. Les adversaires ne le prennent pas : c'est un cadeau pour le joueur. Courses de 3 tours ou plus.

## Les règles

- Premier mouvement après un tour et demi, quand le peloton s'est étiré ; ensuite environ toutes les 50 secondes. Route ouverte pendant la fin du dernier tour.
- Tout suit le tour du meneur : même course, mêmes mouvements.
- Il reste toujours au moins 5,40 m (trois voitures ; 3,50 m en karting). Sur un ovale, 20 % de la largeur se ferme ; ailleurs, jusqu'à 36 %, moins si la ligne droite est courte.
- La route se rouvre sous drapeau jaune ou rouge, et aussi quand une voiture reste arrêtée devant (avant ce garde-fou, un bouchon pouvait durer jusqu'à la fin).
- C'est le vrai mur du circuit qui avance : mêmes chocs, mêmes étincelles. Les adversaires le voient venir environ 5 secondes avant et se rangent.
- Flashback : la barrière et le raccourci reviennent aussi en arrière.
- Éteint en ligne, en contre-la-montre, en duel, en derby, en monster truck, en drift, aux épreuves à points et dans les écoles.
- Réglages → Course → « Circuit vivant » pour l'éteindre.

## Où ça ne marche pas

Circuits sans mouvement : `halle serre stadium`. L'arène du stade est un simple anneau, et ces deux salles n'ont pas de ligne droite assez longue et dégagée. Dans les autres arènes de derby, rien ne bouge non plus pendant un derby.

## Dans le code

`js/05sf-vivant.js` (`Vif`). Les murs passent par `Vif.mur` (04g-barriers.js), les adversaires par `Vif.bornes` (10-ai.js), la terre du raccourci par `Vif.chemin` (05-car.js et 15o-rules2.js). Un nouveau circuit reçoit ses endroits tout seul. Banc : `node tools/harness/vivant.js`.
