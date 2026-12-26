# Public et stands vivants (lot 5 de la refonte)

Distance du public, rangs et ligne de départ selon le type de circuit : [LIEUX.md](LIEUX.md).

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
| Pistolet, roue, cric et bec d'essence flottaient devant les mains ; un pied passait sous la piste ; la roue restait sur la voiture pendant qu'on la changeait | Les mains vont sur l'objet (`hL`, `hR` dans `Fig.set`), le genou et le pied touchent le sol (`Fig.kneel`, `plant`), la roue démontée disparaît de la voiture (`car._whOff`), chaque pistolet a son tuyau |

- Humeurs : `humeur()`. Rôles : liste `ROLE` et `pose()`.
- Zone commune (moins de boîtes que de voitures) : les équipes sont neutres, aucune voiture ne leur est attribuée.

## Finitions des stands (lot 6)

| Avant | Maintenant |
|---|---|
| Enseignes vides | Nom de l'écurie et numéro de la voiture sur chaque stand, le muret, les remorques et les tentes ; repeints à chaque départ (`js/04i-enseignes.js`) |
| Écrans bleus unis | Classement en direct, plan du circuit, courbes, gommes, météo, secteurs, moteur |
| Pneus sans jante | Jante, écrous et bande de couleur de la gomme, au sol, sur les râteliers et dans les mains |
| Personnages en blocs | Corps arrondi, visage, gants, chaussures, combinaison à deux couleurs, casque ou casquette avec radio (`js/06c-figures.js`) |

- Tout tient en trois maillages (enseignes, écrans, roues) et deux images, quel que soit le nombre de stands.
- Les personnages à moins de 17 m de la caméra passent en version détaillée (18 au plus, à partir de Haut) ; les autres gardent une version légère. Le Grand Prix à 30 voitures reste dans le budget : 546 000 triangles en Haut, 1 082 000 en Hyper.
- Poser une enseigne : `Enseignes.name(k, matrice, largeur, face)`, avec au moins 1 cm d'écart avec la paroi (sinon elle scintille ; `chevauchements.js` le vérifie).

## Le podium (`js/15zf-extras.js`)

- Les pilotes sont sur les marches, lèvent leur coupe puis arrosent au champagne. Les mécaniciens applaudissent au pied.
- Les voitures sont garées devant, vides (`CarLOD.park`), construites une par une après l'arrivée (`Podium.parkStep`).
- Les autres fêtes (allée de la victoire, cloche, tas de ferraille, pelouse, camions monstres) ont aussi leur pilote avec sa coupe.

## Le décor (lot 6)

- **Arbres** : aucun arbre dans une tribune ni devant (`Tribunes.treeOk(x, z, rayon)`, `js/04h-tribunes.js`). Avant, 813 arbres étaient mal placés, sur 62 circuits de 71. Tout nouveau dessin d'arbre doit appeler `treeOk`. Les rochers ne sont plus posés dans les gradins (`Tribunes.dedans`).
- **Paille** (`js/04j-paille.js`) : vraies bottes avec brins, ficelles et arêtes usées, posées le long de la piste sans trou ; bottes rondes dans les prés, les fermes et sur le podium des tondeuses. `Paille.bale`, `Paille.pile`, `Paille.roll`, puis `Paille.flush` dans `buildWorld`. En Bas et Ultra bas : de simples boîtes.

## Contrôles

`node tools/harness/public.js` (option `--mesure` : temps par image). Le public et les équipes n'utilisent aucun tirage au sort de la course : le banc vérifie que l'arrivée est la même sans eux.
