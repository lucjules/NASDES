# Les adversaires (refonte 2027, fil 1.2)

Demande : « trop lents, trop sages, ils me rentrent dedans, ils roulent en file, ils freinent trop tôt, ils ne font pas d'erreurs » (note : 1 sur 5).
Code : `js/10-ai.js`, règles dans `js/15c-rules.js`. Bancs : `tools/audit/attaque.js`, `tools/audit/caracteres.js`, `tools/audit/reprise.js`.

## Attaquer
- Avant de sortir de l'aspiration, l'IA calcule où elle en sera au prochain freinage (`gZ`, `gB`) et ce que lui coûte de quitter la ligne (`pathLoss`). Elle choisit : passer avant le virage, arriver à hauteur à l'intérieur, plonger au freinage, ou se lancer hors de l'aspiration avec son élan (`elan`). L'extérieur, seulement si elle sera presque devant.
- Feinte : de temps en temps, loin du freinage, un petit écart d'un côté avant de partir de l'autre.
- Deux voitures côte à côte se laissent la place d'une voiture (`bLo`, `bHi`).
- Un pilote sur cinq, trois au moins, est parmi les très rapides (`AI.front`) : la tête de course résiste même à une meilleure voiture. Pas d'élastique.

## Te voir
- Distance de sécurité : une IA derrière toi sait toujours s'arrêter si tu freines fort. Entre elles, seulement quand ça freine.
- Une voiture sortie large longe le bord au lieu de piler sur la piste ; une case de grille près du bord n'est plus prise pour une sortie de piste. Ces deux défauts arrêtaient tout un peloton devant toi.

## Se tromper
- Trois fois plus d'erreurs qu'avant : roues bloquées, sortie large, tête-à-queue. Plus du double sous la pluie. Un débutant se trompe plus qu'une légende.

## Te toucher exprès
- Une fois par course au plus : un pilote sanguin à qui tu as fait au moins deux mauvais coups, côte à côte, hors virage, à faible vitesse latérale. Toujours 10 secondes de pénalité, annoncées (« contact volontaire »). Jamais en ligne, ni dans un défi, ni sans commissaires.

## Niveaux
- Débutant, Amateur, Confirmé, Expert, Légende. Le curseur de 0 à 100 reste dans les options.
- Championnat rapide : après trois victoires de suite, le jeu propose de monter.
- Carrière : le niveau ne bouge qu'à la fin de la saison ; il dépend de la catégorie (`career.catLv` : facile en kart, dur en Grand Prix).

## Nombre de voitures
- Course rapide, « Auto » : la grille réelle de la discipline sur ordinateur, 60 % sur écran tactile, et jamais plus que le circuit ne peut en porter (`gridAuto`). La carrière garde ses plateaux.

## Mesures (2 janvier 2027)
| Mesure | Résultat |
|---|---|
| Voiture 3,5 % plus rapide, passe en 2 minutes | 42 duels sur 48 (88 %), huit catégories ; 15 sur 20 au banc, où les duels suivent d’autres courses |
| Courses avec un pilote humain simulé | 64, aucun choc de 8 m/s ou plus par l'arrière |
| Coup volontaire | 6 sur 6 punis et annoncés, 3,3 m/s au plus |

Le pilote simulé lève le pied et freine au hasard. Un choc par l'arrière compte quand l'IA arrivait plus vite que toi ; pas quand tu viens de te jeter devant elle ou d'emboutir la voiture de devant.

## Limites
- Un joueur parfait, à peine plus lent, qui ne laisse jamais de place, reste presque impossible à passer.
- Le Grand Prix est la catégorie où les duels échouent le plus (la moitié échoue environ).
- Les chiffres varient d'une graine à l'autre : comparer trois graines au moins.
