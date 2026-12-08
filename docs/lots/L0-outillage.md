# Lot 0 · Outillage et état des lieux

But : pouvoir vérifier chaque lot suivant sans jouer à la main, et garder des chiffres de départ pour comparer.

## Ce qui a été fait
- **Banc d'essai** dans `tools/harness/` (mode d'emploi : [`tools/harness/README.md`](../../tools/harness/README.md)) :
  captures par niveau graphique avec statistiques de rendu, banc de courses complètes en pilote automatique,
  parcours de l'interface bouton par bouton (méthode de l'audit 7), inventaire des circuits.
- La simulation tourne **à pas fixe dans la page** (`G.update(1/60)` en boucle) : 60 s de course en 3,4 s, donc
  une course complète en quelques secondes, sans dépendre de la lenteur du rendu logiciel.

## Mesures de départ (avant toute modification du jeu)
Rendu logiciel (SwiftShader), 1280 × 720, au départ de la course.

| Circuit · catégorie | Niveau | Triangles | Appels de dessin | Géométries | Textures |
|---|---|---|---|---|---|
| Short track · stock-car | Ultra bas | 36 960 | 91 | 133 | 6 |
| Short track · stock-car | Moyen | 131 905 | 108 | 135 | 28 |
| Short track · stock-car | Hyper Max | 690 034 | 262 | 398 | 35 |
| Kartodrome des Tilleuls · kart | Ultra bas | 128 948 | 104 | 139 | 7 |
| Kartodrome des Tilleuls · kart | Moyen | 348 549 | 128 | 140 | 32 |
| Col des Aiguilles · GT | Ultra bas | 74 869 | 105 | 112 | 6 |
| Col des Aiguilles · GT | Moyen | 258 377 | 138 | 123 | 23 |

Inventaire : **51 circuits**, **21 disciplines**, **21 catégories** de voitures.

Banc de courses (2 tours, pilote automatique, une course par discipline × circuit) : lancé avant toute modification ;
ses résultats servent de référence « avant » dans le rapport du lot 2 (le premier lot qui touche à la course).

Ce que montrent les captures de départ : formes simples, couleurs plates par sommet, pas de texture sur la piste
ni sur l'herbe, un ciel en dégradé, aucune compression des hautes lumières (pas de « tone mapping »), voitures sans
reflets avant le niveau Haut. C'est le point de départ des lots 3 et 4 (rendu).

## Constats utiles pour la suite
- **51 appels à `Math.random`** dans 20 fichiers, dont certains dans la simulation (stands, incidents, pannes,
  barrières, règles) : deux courses avec la même graine ne sont pas identiques. À corriger au lot 2 (graine partout
  dans la simulation, `Math.random` gardé pour le son et les effets visuels seulement).
- Aucun « tone mapping » dans le rendu ; l'éclairage est un ciel + un soleil fixe ; les matériaux du décor sont
  `MeshLambertMaterial` : c'est ce qui donne l'aspect « arcade ». Traité au lot 3.
- Les circuits n'ont pas de coordonnées de texture (UV) : couleurs par sommet seulement. Traité au lot 4.

## Ce que je n'ai pas fait, et pourquoi
- **L'atelier de textures** (`tools/atelier/`, prévu en Python) n'est pas créé ici : il ne sert qu'à partir du lot 4
  (matières de piste). Il sera créé avec le lot qui s'en sert, pour ne pas laisser un dossier vide.
- **Pas de mesure d'images par seconde** : en rendu logiciel elles ne veulent rien dire. Les triangles et appels de
  dessin servent d'indicateur de coût ; la vraie mesure reste à faire sur un téléphone et un PC.
- **Pas de banc « 201 courses »** complet à chaque lot : trop long ici (le rendu logiciel ralentit tout). Le banc
  tourne sur 80 courses (toutes les disciplines, 2 tours) ; `--seeds=3` le porte à plus de 200 quand il le faut.
