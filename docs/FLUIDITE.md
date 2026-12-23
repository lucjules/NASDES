# Fluidité et bugs (lot 2 de la refonte)

Banc : `node tools/harness/fluidite.js` (et `--mesure` pour les durées). Les durées sont prises sans carte graphique : elles servent à
comparer avant et après, pas à annoncer des images par seconde sur un vrai ordinateur.

## Fluidité

| Défaut | Cause | Correction |
|---|---|---|
| L'image s'arrête à chaque gros choc | jusqu'à 4 carrosseries refaites dans la même image, et un code encore « froid » au premier choc | une ou deux par image, le reste aux images suivantes ; préparation derrière l'écran de chargement (`warmDents`, `js/05-car.js`) |
| Image floue avec la limite à 30 images/s ou l'économie de batterie | la résolution automatique visait toujours 60 | elle vise la limite choisie (`Pace.target`, `js/15m-perf.js`) |
| Limite à 60 sur un écran à 75 Hz : 37 images/s | attente d'un temps fixe | une image de l'écran sur n, toujours le même n (`Pace.go`) |
| La résolution change sans arrêt sur une machine à la limite | hausse retentée toutes les 5 s | attente de plus en plus longue après un échec (1 à 4 min) |
| La résolution baisse au départ de chaque course | l'écran de chargement comptait comme du jeu lent | il n'est plus compté |
| Effets préparés en pleine course en Hyper | programmes préparés pour l'écran, alors que la scène passe par une image de travail | préparés pour la bonne destination ; textures envoyées d'avance (`prepare`, `js/15zk-finitions.js`) |

Durée de l'image la plus longue, six voitures cabossées d'un coup, niveau Haut : Grand Prix 65 ms → 14 ms ; stock-car 49 ms → 21 ms.

## Bugs corrigés

- **Éditeur** : « Retour à l'éditeur » dans la pause ramenait à l'accueil.
- **Carrière** : la coupe d'intersaison et la série parallèle démarraient avec la manche et le classement des coupes de l'écran Défis.
  Même cause pour l'histoire. Règle : un lancement avec quelque chose avant ou après passe par `Game.loaded(fn)`.
- **Résultats** : place de départ décalée d'un rang ; après une course à grand plateau, le vainqueur d'avant pouvait être annoncé dans la
  suivante ; écarts dans le désordre pour les voitures encore en piste.
- **Leçons et contre-la-montre** : plus de « VICTOIRE ! 1er sur 22 », de pilote du jour, ni de « nouveau record » sans médaille.
- **Affichage** : bandeaux longs sur le classement et le chrono, « GO ! » derrière les feux, message par-dessus le bandeau, pastille hybride
  sur le rétroviseur.
- **Clavier** : changer de fenêtre met en pause (hors ligne) ; Ctrl (rétrograder) avec F, P ou D n'ouvre plus la recherche, l'impression
  ou les favoris ; Ctrl+W demande confirmation en course.
