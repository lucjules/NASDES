# Chaque réglage fait-il ce que dit sa phrase ?

> Mesuré en décembre 2026, avec les anciennes conduites. Depuis janvier 2027 il n'y en a que deux, Facile et Réaliste : [CONDUITE.md](CONDUITE.md).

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

## Lot 2 : la page « Course » de RÉGLAGES

Vingt options existaient sans qu'aucun écran ne les propose : feux au départ, tour de formation, format des qualifications, drapeau rouge, limites
de piste, DRS (un seul choix), push-to-pass, erreurs de l'IA, IA adaptative, adaptation automatique, ordres d'équipe, lest, grille inversée.
Elles ont leur page. Celles qui se choisissent déjà en course rapide et en carrière (durée, météo, dégâts…) n'y sont pas.

Effet mesuré en course, avant de les montrer :

| Option | Mesure |
|---|---|
| Tour de formation | un tour derrière la voiture de sécurité (Grand Prix, stock-car, kart, rallycross) ; aucun effet au drapeau : la phrase le dit |
| Feux réalistes, gaz pendant les feux | la voiture part, faux départ pénalisé ; assistés : elle attend, puis 0,3 s de retard |
| Format des qualifications | quatre formats différents, propres à la série en Grand Prix, ovale et GT |
| Drapeau rouge | cinq voitures arrêtées : course interrompue, ou neutralisée si l'option est coupée |
| Limites de piste | trois avertissements, puis 5 s |
| DRS | désactivé : jamais ouvert ; automatique : il s'ouvre seul ; à la touche : seulement quand tu le demandes |
| Erreurs de l'IA | fautes × 0,45, × 1 ou × 2,2. Sur deux courses par choix, l'écart d'abandons reste dans le bruit |
| Lest, grille inversée, ordres d'équipe, adaptations | voir le lot 3 |

En ligne et dans les épreuves à classement, `Save.raceOpt` donne les mêmes règles à tous (seul le DRS automatique ou à la touche reste au choix) :
sinon un réglage aurait donné un avantage.

Corrigé aussi : « Flou de vitesse » n'est plus proposé quand les effets de vitesse ou les mouvements sont coupés (il ne faisait rien) ;
la phrase de l'avant-course télé dit que la version longue est réservée à la carrière.

## Lot 3 : les options de carrière

| Option | Ce qui se passait | Maintenant |
|---|---|---|
| Lest des vainqueurs | 50 kg coûtaient 0,1 à 0,3 % au tour, et le joueur perdait son lest en passant par les réglages ou le garage avant le départ | le poids joue sur l'accélération, le freinage et l'adhérence : 0,4 à 0,7 % au tour pour cinq victoires. Le joueur le garde. Ramené à la taille de la voiture : 6 kg sur un kart |
| Grille inversée | la grille du QG était retournée, puis le départ la remettait à l'endroit : aucun effet en course | les 8 premiers de la course principale partent dans l'ordre inverse, avec ou sans qualifications ; le QG l'annonce |
| Ordres d'équipe | « {n} te laisse passer », mais il s'écartait sans ralentir et gardait sa place. La consigne au joueur tombait en sanction au bout de 12 s, même si l'autre s'arrêtait aux stands | il lève le pied et tu passes en une dizaine de secondes ; 20 s pour obéir, et la consigne s'annule s'il s'arrête, abandonne ou décroche |
| IA adaptative | juste : 3 points de niveau après un podium ou un dernier tiers de classement | la phrase donne les chiffres |
| Adaptation automatique | le résultat annonçait « adversaires +0,4 % d'allure », mais rien ne lisait ce chiffre | l'allure des adversaires change vraiment, de 2 % au plus |

Les grilles inversées des rendez-vous de carrière et des sprints se remettaient aussi à l'endroit quand la carrière n'a pas de qualifications : même correction.

En passant les tests : quand deux voitures passaient la ligne dans la même image, le bilan se faisait au passage du joueur. Reclassé juste après, il gardait les points de la place perdue. Le bilan attend maintenant que toutes les voitures de l'image soient classées, à l'instant de leur passage (`js/15-game.js`).
