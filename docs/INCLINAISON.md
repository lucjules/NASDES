# Diriger en inclinant le téléphone

Demande du 23 décembre 2026 (question 12 : « Oui, vite »). Un interrupteur « expérimental » existait, caché en bas des réglages, avec plusieurs défauts.

## Pour jouer
- Réglages, Commandes, **Direction tactile : Inclinaison**. Le téléphone se tourne comme un volant ; tenu presque à plat, il se penche à droite ou à gauche.
- Le volant disparaît de l'écran. Frein sous le pouce gauche, gaz sous le pouce droit (l'inverse en « Gaucher »).
- Le point zéro se règle tout seul sur la grille de départ, selon ta façon de tenir le téléphone (25° au plus). Le bouton « téléphone » en haut de l'écran recentre pendant la course.
- La petite jauge en bas montre où en est la direction.
- **Amplitude** : 40°, 30° (au départ) ou 20° pour braquer à fond.
- Sur Android, le plein écran bloque l'image à l'horizontale. Sur iPhone, l'accord se demande au premier toucher, à chaque ouverture du jeu.

## Ce qui n'allait pas
| Avant | Maintenant |
|---|---|
| Sur Android, d'après la norme, la voiture partait du mauvais côté (l'accéléromètre a un signe opposé sur iPhone) | On lit l'orientation, qui a le même signe partout |
| Sur iPhone, la demande d'accord partait trop tôt et était refusée ; le réglage s'éteignait sans rien dire | Elle attend un vrai toucher ; le réglage reste |
| Téléphone presque à plat : direction folle | Réponse progressive dans toutes les positions |
| Lissage par image : plus lent à 30 images par seconde | Même réponse à 30 et à 120 |
| Le moindre tremblement dirigeait la voiture | Zone morte de 1,4°, plus de finesse autour du centre |
| Point zéro pris à l'allumage du réglage | Pris sur la grille |
| Le volant restait à l'écran pour rien | Caché dès que le capteur répond |

- Capteur absent ou refusé : le volant tactile reste, et un message le dit une fois.
- L'écran ne s'éteint plus en course à l'inclinaison ou à la manette (`navigator.wakeLock`).
- Une ancienne sauvegarde avec l'interrupteur allumé passe sur « Inclinaison » ; « Inverser » est remis à « Non », le sens étant corrigé.

## Dans le code
`js/08-input.js` (capteur, angle, états `Input.state.tilt`), `js/15zg-phone.js` (bouton, jauge, écran allumé), `Lay.apply` dans `js/15u-ui3.js` (place du frein).

Vérification : `node tools/harness/inclinaison.js` (téléphone simulé). Les sensations sur un vrai téléphone restent à essayer.
