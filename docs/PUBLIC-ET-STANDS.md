# Public et stands vivants (lot 5 de la refonte)

## Le public (`js/06d-public.js`)

| Avant | Maintenant |
|---|---|
| Des blocs de couleur qui sautillent toujours pareil | Assis sur leurs bancs, ils se lèvent là où il se passe quelque chose |
| Rien ne change avec la course | Passage du joueur et du meneur, bagarre, dépassement, gros choc, départ, dernier tour, arrivée |
| Tribunes pleines partout | Remplissage selon la catégorie (Grand Prix 100 %, karting 42 %), presque vides en essais |
| Couleurs au hasard | Une partie porte les couleurs des voitures en course ; les supporters du joueur sont groupés sur la grande tribune, plus nombreux avec la popularité en carrière |
| Aucun accessoire | Drapeaux agités, parapluies sous la pluie dans les tribunes sans toit, écrans de téléphone la nuit |
| – | Ola avant le départ et sous drapeau jaune |

- Tout le mouvement est calculé par la carte graphique (`PARS`, `ANIM`). `Foule.update` n'envoie que quelques nombres par image.
- Points chauds `uHot` : 0 joueur, 1 meneur, 2 bagarre, 3 événement (`Foule.evt`). Un choc arrive par `Game.hurt`.
- Aucun nouveau son : le murmure des tribunes enfle (`Sfx.gronde`).
- Remplissage d'une nouvelle catégorie : une ligne dans `FILL`.
- Moyen et Haut : silhouettes plates (deux bras en Haut). Très haut et plus : foule en 3D. Bas et Ultra bas : pas de public, comme avant.

## Les stands (`js/15s-pitlife.js`, `js/07-pit.js`)

| Avant | Maintenant |
|---|---|
| Du monde seulement dans les garages des circuits routiers | Dans tous les stands : mécanicien accoudé au muret, chef assis sur le chariot d'ovale, un autre aux pneus |
| Rien au muret de la piste | Un poste de chronométrage pour deux boîtes, avec écrans et ingénieurs (circuits routiers et de ville) |
| Équipes indifférentes (sauf en Hyper Max) | Dès Haut, chaque équipe suit sa voiture des yeux, applaudit une place gagnée, l'appelle quand elle entre aux stands, saute de joie à l'arrivée, se prend la tête en cas d'abandon |
| Après l'arrêt, les mécaniciens disparaissaient d'un coup | Ils lèvent le poing et regagnent le muret en courant |

- Humeurs : `humeur()`. Rôles : liste `ROLE` et `pose()`.
- Zone commune (moins de boîtes que de voitures) : les équipes sont neutres, aucune voiture ne leur est attribuée.

## Contrôles

`node tools/harness/public.js` (option `--mesure` : temps par image). Le public et les équipes n'utilisent aucun tirage au sort de la course : le banc vérifie que l'arrivée est la même sans eux.
