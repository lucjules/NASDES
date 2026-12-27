# Arrivées : une scène d'après-course par sport (EN COURS, à ne pas fusionner)

Lots 9 et 10 du plan F1 25 (https://claude.ai/artifact/WYDksxx3RwSdgsNNuVgRpk, tableau « L'arrivée et la récompense »). But : 25 arrivées différentes, sur le vrai circuit de la course, à la même heure et sous le même ciel, avec la récompense propre à chaque sport. Hors des trois premiers : ta voiture rentre, ton équipe t'attend, une phrase sur ta course.

## Écrit

- `js/06k-fete.js` : matériel. `Fete.kit()` (formes, panneaux, buvette, barnum, barrières, projecteurs, sono), 16 récompenses `Fete.prize`, bouteilles, objets tenus. Seules la petite coupe et la bouteille de soda ont été vues à l'image.
- `js/15zfa-podium.js` : moteur, à la place de l'ancien podium de `15zf-extras.js` (retiré). Place sur la piste, rôles et suites de gestes, plans de caméra, particules, préparation par étapes, ombres resserrées, lumières de nuit.
- `js/15zfb-arrivees.js` : les fiches. Seule celle du kart existe ; format en tête du fichier. `RETOUR` : fin de course hors podium.
- Branché dans 15-game, 04d-look, 06-fx, 06b-night, 15l-ambiance, index.html, sw.js, style.css.
- `tools/harness/arrivees.js` : banc et images, sans courir la course. `node tools/harness/arrivees.js --only=kart --rang=1 --shots=/tmp/s` (1 min 30 en Hyper Max).

## Vu et pas vu

Kart gagné, de jour, en Hyper Max : regardé sur quatre images, bon dans l'ensemble. Jamais regardés : `RETOUR`, l'abandon, 2e et 3e place, la nuit, la pluie, le téléphone, l'anglais, le vieux navigateur sans `Perso`, l'enchaînement après une vraie course. Aucun autre banc du jeu n'a été lancé, sauf `statique.js`, qui passe.

## Défauts connus

1. La phrase (`#podSay`) est cachée derrière la bande du bas : remonter son `bottom` dans style.css.
2. Kart, plan de 6 s à 10 s : les parents passent devant les pilotes ; déplacer la caméra ou les parents.
3. Le banc `arrivees.js` finit en échec : il remplace `requestAnimationFrame`, ce qui déclenche l'anti-triche. Arrêter la boucle autrement.
4. Les 24 autres sports n'ont pas de fiche : ils prennent celle du kart (`ARRIVEES.defaut`). C'est pourquoi la branche ne doit pas être fusionnée telle quelle.
5. Les textes nouveaux n'ont pas d'anglais (`I18N.en`).

## Suite, dans l'ordre

1. Corriger 1 à 3, regarder le kart 2e, 9e et en abandon (`--rang=2,9,0`).
2. Écrire les 24 autres fiches d'après le tableau du plan, regarder chacune en Hyper Max, puis de nuit.
3. Reprendre la table « Profils » du chat des personnages, quand elle est sur main, à la place de `Gens`.
4. Anglais, `arrivees` dans `tout.js`, bancs `podium`, `flashback`, `modes`, `temps-forts`, puis fusion.

## Pièges

- `prepStep` crée un personnage par étape (30 à 80 ms) : jamais pendant la course, seulement sur la grille, au chargement ou après l'arrivée.
- L'écran des résultats attend `_podDone` : le mettre à vrai même quand il n'y a pas de scène.
- `gens(C)` est appelée deux fois (préparation, puis départ) : même nombre et même ordre à chaque fois.
- Le nombre de lumières ne doit pas changer pendant la scène, sinon tout est recompilé.
