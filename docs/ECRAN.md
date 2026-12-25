# L'écran de course

Sur ordinateur, la disposition est celle d'une retransmission :

| Coin | Contenu |
| --- | --- |
| Haut gauche | classement : écart, gomme de chacun, âge du train, arrêts |
| Haut droite | place, tour, chronos, météo |
| Bas gauche | carte du circuit |
| Bas droite | rapport, vitesse, régime, batterie, aileron mobile, usure, dégâts ; à côté, la voiture vue de dessus, pièce par pièce |
| Au-dessus des instruments | voitures voisines, ou la page rapide quand elle est ouverte (touche U, L3 à la manette) |

Au doigt, les coins du bas sont sous les pouces : la vitesse et la carte restent en haut (`Lay.dock`, `js/15u-ui3.js`).

- Batterie : bleu, orange quand on la dépense à fond, vert quand on recharge, rouge quand elle est vide.
- L'encart des meilleurs secteurs est retiré par défaut (Réglages, Affichage, « Meilleurs secteurs »).
- Pendant la présentation avant la course, ni feux, ni consignes, ni radio par-dessus les images. Sur l'écran d'arrivée, l'écran de course disparaît.

## Piège

La classe `.mb` est celle de la barre du menu. La page rapide l'utilisait aussi : ses lignes se rangeaient côte à côte et sortaient de l'écran.
Elle utilise maintenant `.mcorps`, et `mfd.js` vérifie que les lignes sont l'une sous l'autre et dans l'écran.
