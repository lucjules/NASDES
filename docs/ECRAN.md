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

## Une place pour chaque chose

Avant, chaque message avait une position fixe, choisie sans savoir ce qui était déjà affiché. Exemples trouvés : la barre des secteurs des qualifications
posée sur le rétroviseur, les boutons du haut sur le rétroviseur au téléphone, les pneus sur le classement, la radio sur le schéma de la voiture.

`js/15zzzk-place.js` range l'écran juste avant chaque image, seulement si quelque chose est apparu, a disparu ou a changé de taille :

- les compteurs et les commandes ne bougent pas (`FIXES`) ;
- le reste passe dans l'ordre d'importance (`RESTE`, puis `PASSE` pour les messages) : place habituelle si elle est libre, sinon la place libre la plus proche, en évitant le milieu de la route ;
- petit écran : l'essentiel (feux, contresens, qualifications, arrêt aux stands) fait s'effacer le confort (météo, pneus, schéma, commentateurs) le temps du message ;
- rien de libre : l'élément attend, caché ; un message court est gardé jusqu'à ce qu'il ait été vu (six secondes au plus) ;
- un élément placé à la main dans l'éditeur de disposition n'est jamais déplacé ;
- au téléphone, si les compteurs du haut descendent sur les commandes, l'affichage rapetisse.

Nouvel élément affiché en course : l'ajouter à `FIXES`, `RESTE` ou `PASSE`. Pas de règle CSS du type « si A est affiché, descendre B ».

La taille de l'affichage et la taille du texte se multiplient (`hudScale`). Avant, « Texte 130 % » effaçait « Affichage : Petit ».

## Contrôle

`node tools/harness/superpositions.js` joue de vraies courses et mesure toutes les demi-secondes ce qui est peint à l'écran, sans liste à la main.
Échec si deux éléments se touchent, si un texte en recouvre un autre, si quelque chose sort de l'écran, ou si un élément essentiel a dû être caché.
Le tirage passe aussi par le flashback, le ralenti, le résumé et le mode photo : le compteur d'images s'y cache, leur barre du bas prend sa place.

Pourquoi les recherches d'avant l'avaient raté : elles regardaient chaque élément seul, ou des images prises au hasard, jamais tout ce qui s'affiche ensemble.
