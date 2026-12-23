# Des courses plus agréables

Demande du 23 décembre 2026 : trop de vibrations en vue cockpit alors que les vibreurs ne font pas vibrer, pas assez de sensations, trop de
messages et de conférences de presse. La conduite elle-même (« très bien ») n'a pas changé : tout se passe dans l'image, la manette et les messages.

## Sensations
| | Avant | Maintenant |
|---|---|---|
| Cockpit à pleine vitesse, secousse d'une image à l'autre | 7 à 8 mm | 0,1 mm |
| Cockpit après un gros choc, plus grande secousse | environ 1 m | 3 cm |
| Cockpit sur un vibreur, mouvement du regard | presque rien (0,005°) | net (0,18°) |
| Manette sur un vibreur (réglage « Léger », 0 à 1) | 0,08 | 0,52 |

- Le tremblement était tiré au hasard à chaque image. Ce sont maintenant des ondes douces (`js/09-camera.js`).
- Vibreurs : la vue, la caisse, le volant et la manette tremblent tant que la roue est dessus. L'herbe et le gravier secouent plus lentement et plus fort.
- Cockpit : la tête plonge au freinage, se relève à l'accélération et part un peu en arrière quand un rapport monte.
- Poursuite : la voiture s'éloigne un peu à l'accélération et se rapproche au freinage.
- « Réduire les mouvements » coupe toutes les secousses de la caméra.
- Écran partagé : les joueurs partageaient les mêmes ressorts de caméra, chacun a les siens.
- Les ovales n'ont pas de vibreurs : c'est voulu.

## Messages
Trois courses de quatre tours (Grand Prix, stock-car, GT) : 109 messages avant, 27 maintenant.

- Réglages, Affichage, **Messages en course** : « Essentiels » (au départ, aussi pour les parties existantes) ou « Tous » (presque comme avant).
- « Essentiels » garde les pénalités, drapeaux, stands, pannes, départs et le dernier tour, et ne dit plus deux fois la même chose.
- L'observateur ne parle que sur les ovales. Sur les circuits routiers, les flèches au bord de l'écran suffisent.
- Les commentateurs se taisent, sauf pour un tonneau. Les réponses de l'ingénieur à tes questions passent toujours.
- Un trophée ou un contrat rempli n'est annoncé qu'une fois.

Dans le code : `Game.toast` pour ce qui compte, `Game.detail` pour le reste ; `ESS` dans `js/14b-audio2.js` liste ce que dit la radio.

## Interviews et conférences
- Réglages, Affichage, **Interviews et conférences** : « Jamais », « Grands moments » (au départ) ou « Souvent » (comme avant).
- « Grands moments » : première victoire de la saison ou duel chaud avec ton rival, jamais deux fois en quatre manches, et une seule conférence, avant la dernière manche.
- Toutes les interviews ont un bouton « Passer ». Passer ne coûte plus rien, une conférence non plus.

Vérification : `node tools/harness/confort.js`.
