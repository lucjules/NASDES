# Chaque réglage fait-il ce que dit sa phrase ?

Recherche du 26 décembre 2026. Méthode : prendre chaque choix, chaque chiffre et chaque phrase affichés, puis mesurer ce qui se passe vraiment
(tours en solo dans chaque catégorie, en Arcade, Simulation et Réaliste ; courses entières pour les règles).
Banc : `node tools/harness/effets-reglages.js`.

## Lot 1 : la voiture, le moteur, la direction

| Réglage | Ce que disait la phrase | Ce qui se passait | Maintenant |
|---|---|---|---|
| Pression des pneus | basse : plus d'adhérence | en Simulation et Réaliste, elle refroidissait les pneus : plus lente dans la plupart des catégories (+2,4 % au tour en Grand Prix) | basse : plus d'adhérence, mais les pneus chauffent et s'usent. En Réaliste : 1 à 2 % plus vite au tour selon la catégorie, pour 25 % d'usure en plus ; sur un ovale rapide aux pneus déjà chauds, la haute reste meilleure |
| Conseil de Sam sur les pneus froids ou chauds | monter la pression s'ils sont froids | suivait l'ancien effet, inversé | baisser la pression s'ils sont froids, la monter s'ils sont chauds |
| Mode moteur « Puissance » | chauffe et casse plus facilement | rien en Arcade : un gain gratuit de 0,8 % au tour ; presque rien en Simulation | gain pendant 40 s environ, puis surchauffe (122 °C) et perte de vitesse, dans tous les modes. Il faut le laisser refroidir |
| Mode moteur « Préservation » | protège le moteur | plus lent, sans aucune protection | refroidit de 10 °C, deux fois moins de casses |
| Freins vers l'avant | conseillés pour la stabilité | freinaient moins, sans rien stabiliser | l'arrière décroche plus tard au freinage |
| Raideur souple | plus de confort | aucun confort dans le jeu | la phrase dit le vrai effet : réponse au volant et usure |
| Effet estimé | tous les effets | l'usure n'était pas montrée : le carrossage semblait gratuit | ligne « Usure des pneus » |
| Carburant au départ | moins d'essence, plus léger | proposé en Arcade, où il ne change rien | caché quand il ne compte pas |
| Préréglage « Qualif » | un réglage de voiture | laissait 30 % d'essence et des gommes tendres pour la course | ne touche ni à l'essence ni aux gommes |
| Sensibilité de la direction, de la manette | braque plus ou moins vite | sous 100 %, la voiture ne braquait plus à fond | braquage complet à chaque choix ; au clavier, la vitesse du braquage |
| Zone morte | ignore les petits mouvements | agissait sur le clavier et le volant tactile seulement | volant tactile, manette, volant et inclinaison ; pas le clavier |

Modes moteur mesurés au tour, moteur froid (Grand Prix) : Puissance −0,8 % de temps et +7 % de carburant ; Préservation +1,1 % et −6 % ;
mélange pauvre +0,8 % et −14 % ; riche −0,4 % et +12 % ; hybride Récupération +1,35 %, Dépassement −1,25 %.
