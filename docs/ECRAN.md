# L'écran de course

Sur ordinateur, la disposition est celle d'une retransmission :

| Coin | Contenu |
| --- | --- |
| Haut gauche | classement : écart, gomme de chacun, âge du train, arrêts |
| Haut droite | place, tour, chronos, météo |
| Bas gauche | carte du circuit |
| Bas droite | rapport, vitesse, régime, batterie, aileron mobile, usure, dégâts ; à côté, la voiture vue de dessus, pièce par pièce |
| Au-dessus des instruments | voitures voisines, ou le menu rapide quand il est ouvert (flèches, croix de la manette) |

Au doigt, les coins du bas sont sous les pouces : la vitesse et la carte restent en haut (`Lay.dock`, `js/15u-ui3.js`).

- Batterie : bleu, orange quand on la dépense à fond, vert quand on recharge, rouge quand elle est vide.
- L'encart des meilleurs secteurs est retiré par défaut (Réglages, Affichage, « Meilleurs secteurs »).
- Pendant la présentation avant la course, ni feux, ni consignes, ni radio par-dessus les images. Sur l'écran d'arrivée, l'écran de course disparaît.

## Le menu rapide (`js/15zzc-mfd.js`)

C'est le seul endroit où l'on demande un arrêt au stand et où l'on prépare ce que fera l'équipe. Cinq pages :

| Page | Contenu |
| --- | --- |
| Arrêt | demande ; juste dessous, sans défiler, la course en une barre avec la fenêtre d'arrêt (vert) et la limite des pneus ou de l'essence (rouge), et la place à la sortie ; puis plan de l'ingénieur, pneus, essence, réparations, voitures autour, durée et coût |
| Météo | radar : le circuit au centre, la pluie qui arrive avec le vent ; on l'avance tour par tour. Il lit `Weather.plan`, donc il dit vrai. L'anneau : 2 tours |
| Moteur | modes moteur, mélange, hybride, mode attaque |
| Voiture | schéma, pneus, dégâts, freins, flashback, replacer |
| Radio | questions à l'ingénieur |

| | Ouvrir | Choisir, régler | Valider | Fermer |
| --- | --- | --- | --- | --- |
| Clavier | une flèche, E ou U | flèches | Entrée | E, ou ↑ depuis les onglets |
| Manette | croix ou L3 | croix | Y | L3 |
| Doigt | MENU | touches ‹ ›, glisser pour défiler | toucher | ✕ |

- Il s'ouvre à la page utile : Arrêt si l'ingénieur le conseille, Météo si la pluie arrive, sinon la dernière.
- La commande E / Y / MENU change de rôle dans la voie : limiteur (stands pilotés), puis mini-jeu des mécanos (`Game.pitCtx`). En course, elle ne demande jamais un arrêt.
- Exceptions : en qualifications E ramène au garage ; en écran partagé E demande l'arrêt, faute de place pour un menu par joueur.
- `noPage` (`js/05z-sports.js`) retire les pages sans objet : pas de page Arrêt en derby ; en kart ou en rallycross elle ne sert qu'à réparer.

## Les touches (`js/08-input.js`)

- Conduite : ZQSD, flèches pour le menu. Les codes désignent une place : c'est WASD sur un clavier anglais. `Input.label(code)` donne le nom écrit sur le clavier du joueur ; ne jamais écrire une lettre en dur.
- Une touche choisie par le joueur passe toujours avant celles d'origine. S'il conduit aux flèches (un bouton dans les réglages des touches), le menu passe à I K J L.
- Replacer la voiture : Retour arrière (R était entre E et la direction). Rétroviseur : O.
- Manette : LB / RB rapports, Y caméra, X DRS ou attaque.

## Le schéma des dégâts (`js/15zzm-schema.js`)

La silhouette est la vraie voiture 3D vue de dessus, photographiée une fois par course : chaque catégorie, modèle et époque a la sienne sans dessin à faire.
Les pièces sont découpées d'après les ailerons (`PART`), les roues (`car.wheels`) et l'emplacement du moteur (`Pieces.layout`).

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
