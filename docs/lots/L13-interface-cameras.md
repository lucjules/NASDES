# Lot 13 · Interface, caméras, ralenti et photo

Ce que tu as demandé : remettre à niveau **tout** le jeu, lot par lot. Ce lot reprend ce qui entoure la course,
comme prévu par le plan (`08-feuille-de-route.md`, L13, et `07-interface-son-camera.md`) :
- **les caméras** : poursuite, cockpit et régie télé ;
- **le ralenti** et le **mode Photo** ;
- **le HUD** selon la catégorie, l'**habillage télé**, l'**écran de chargement** et le **podium**.

Le son est le lot 14.

## Ce qui a changé pour le joueur
### Caméras
- **Poursuite** : la caméra se place selon la taille de la voiture. Avant, elle était à la même distance et à la
  même hauteur pour un kart et pour un monster truck.
  - Kart : 6,5 m derrière et 2,4 m de haut, au lieu de 9,6 m et 3,5 m.
  - Monster truck : 5,2 m de haut au lieu de 3,6 m.
  - Stock-car et GT : presque rien ne change (à 2 % près).
- En virage, la caméra de poursuite **suit la moitié du roulis** de la caisse et du dévers, 4° au plus.
- **Cockpit** :
  - la tête tourne vers le point de la trajectoire 28 m devant, 12° au plus de chaque côté ;
  - elle se déplace sous les g : vers l'extérieur en virage, vers l'avant au freinage, avec un ressort lent (environ
    une seconde d'aller-retour) ;
  - avant, la vue était fixe dans l'axe de la voiture.
- Le réglage **« Réduire les mouvements »** coupe le roulis, la rotation de la tête et le déplacement sous les g.
- **Régie télé** (la caméra « TV ») :
  - la ligne de vue entre le poste et la voiture est vérifiée 10 fois par seconde, pendant le plan ;
  - avant, elle était calculée une fois pour chaque tranche de 30 m de piste ;
  - un nouveau poste n'est choisi que s'il garde la voiture à l'image au moins 2 s ;
  - si aucun poste ne la voit, l'hélicoptère prend le relais, et sous un tunnel c'est la caméra embarquée ;
  - le zoom du poste garde la voiture à peu près à la même taille ;
  - ce qui frôle l'objectif (un poteau, un grillage) n'est plus dessiné.

### Ralenti
- **Caméra automatique** : une régie suit ce qui se passe dans la course.
  - Elle repère les dépassements, les prises de la tête, les contacts, les tête-à-queue, les accidents, les abandons
    et les voitures arrêtées, et va filmer la voiture concernée un peu avant.
  - Elle filme sinon ta voiture, en alternant poursuite, télé et hélicoptère. Elle passe aussi sur une bagarre quand tu
    es seul depuis plus de 12 s.
  - Pas de plan de moins de 2 s, sauf quand la régie télé perd la voiture derrière le décor.
  - Avant, la caméra automatique suivait un cycle fixe de 8 s sur la voiture choisie, sans regarder ce qui se passait
    ailleurs.
- **Repères** :
  - de petits traits sous la barre de lecture marquent les moments forts : jaune pour un dépassement, orange pour un
    contact, rouge pour un incident, blanc pour le départ et l'arrivée ;
  - les boutons ◂◆ et ◆▸ sautent au repère précédent ou suivant, 2,5 s avant le moment ;
  - le nom du moment s'affiche en haut (« #17 Lindqvist passe #3 Dalton », « Accident : #5 Reyes »…).
- **Vitesses** : 0,1×, 0,25×, 0,5×, 1×, 2×, 4× et 8× (bouton de vitesse).
- **Meilleurs moments** : un résumé de la course en 30 s au plus.
  - Il montre le départ vu d'hélicoptère, puis les moments les plus forts, puis l'arrivée.
  - Un dépassement passe à vitesse normale ; un contact ou un accident passe au ralenti (0,5×), vu par la régie télé.
  - Il évite de montrer trois fois la même sorte de moment.
  - Le bouton passe à « ARRÊTER LE RÉSUMÉ » pendant le résumé. Changer de caméra ou de voiture l'arrête aussi.
- **Clavier**, sur un clavier français : `;` et `:` pour la vitesse, `^` et `$` pour les repères. Ce sont les touches
  `,` `.` `[` `]` d'un clavier anglais.
- **Habillage** : un bandeau « REDIFFUSION » en haut à gauche, et le numéro et le nom au-dessus des voitures en vue télé.

### Mode Photo
- **Format** :
  - **4K** : 3 840 pixels sur le grand côté, à la forme de l'écran ;
  - **ÉCRAN** : la taille de l'écran ;
  - sur téléphone, le format de départ est ÉCRAN.
- **Image lissée** : la photo additionne de 4 à 16 images décalées d'une fraction de pixel. Les bords des voitures et
  des lignes ne sont plus en escalier. Le nombre d'images dépend de la vitesse de l'appareil.
- **Filé** (pendant un ralenti) : le décor file sur 1/30 de seconde, la voiture visée reste nette.
- Pendant le calcul, un message « Développement de la photo… » s'affiche. À la fin, « Photo enregistrée : 3840 × 2160 »
  s'affiche, et le fichier PNG porte le nom du circuit, la date et la taille.

### HUD selon la catégorie
- Un nouveau modèle de HUD, **« Selon la catégorie »**, devient celui par défaut. Il montre ce qui sert dans la
  catégorie :

  | Famille | Classement | Carte | Écart au meilleur tour | Écarts autour de toi | Pneus | Rapport |
  |---|---|---|---|---|---|---|
  | Karting | non | non | non | non | non | non |
  | Ovale (stock-car, Legends, camions…) | oui | oui | non | non | oui | oui |
  | Terre (midget, sprint car…) | oui | oui | non | non | non | oui |
  | Monoplaces | oui | oui | oui | oui | oui | oui |
  | GT, prototypes, hypercars | oui | oui | oui | oui | oui | oui |
  | Drift | non | non | non | non | non | non |
  | Spéciales (derby, tondeuse…) | oui | oui | non | non | non | oui |

- Une catégorie d'ovale courue sur un circuit de terre prend le HUD de la terre.
- Monoplaces : le compte-tours devient une rampe de diodes.
- Si tu avais choisi un modèle ou déplacé un élément, ton HUD ne change pas.

### Habillage télé
- En vue télé ou avec le modèle de HUD « TV » :
  - un **bandeau de duel** apparaît quand deux voitures parmi les 12 premières sont à moins de 0,5 s l'une de l'autre :
    « Marchetti / Dalton · 0,09 s · 6 tours », ou « · dernier tour ». Ton duel passe en premier. Il n'apparaît pas sous
    drapeau jaune ;
  - des **étiquettes** au-dessus des voitures à moins de 170 m : la place et le nom (« P17 Lindqvist »), la tienne en
    jaune.
- Rien de cela en vue poursuite ou cockpit.

### Écran de chargement
- Le **tracé du circuit** tourne lentement, un tour en 24 s (il reste fixe avec « Réduire les mouvements »).
- Sous le tracé :
  - la longueur (« Longueur 2,93 km ») ;
  - le nombre de virages ;
  - l'inclinaison des virages, quand le circuit est relevé ;
  - ton record sur ce circuit.

### Podium
- Trois projecteurs éclairent les trois marches. La lumière d'ambiance baisse d'environ un quart, ce qui les fait
  ressortir.

### Lecteurs d'écran et anglais
- Les nouveaux boutons ont un nom lu par les lecteurs d'écran :
  - « Repère précédent », « Repère suivant » ;
  - « Voiture précédente », « Voiture suivante » ;
  - « Vitesse de lecture : 2× ».
- « Meilleurs moments » est annoncé comme activé ou non. Le nom du repère est lu quand il change.
- Tous les nouveaux textes existent en anglais.

## Défauts corrigés en chemin
- **Photo depuis un ralenti en vue télé** : le bas de l'image était coupé (vide). La photo gardait le plan proche du
  poste de télévision, réglé pour ne pas dessiner ce qui frôle l'objectif. Elle remet maintenant le plan proche à 0,3 m.

## Ce que j'ai mesuré
Navigateur sans affichage (Chromium, rendu logiciel), niveau graphique 1 sauf mention. Pour chaque mesure : la version
d'avant ce lot et celle d'après, sur la même course (même graine).

### Régie télé en direct
Course de l'IA, joueur piloté par l'IA, caméra télé, 82 à 88 s de drapeau vert. « Cachée » : la voiture filmée est
masquée par le décor (rayons tirés de la caméra vers le centre et un côté de la voiture, à chaque image).

| Circuit | Voiture cachée | Changements de plan par minute | Plans de moins de 2 s | Temps de calcul par image |
|---|---|---|---|---|
| Viaduc des Gorges | 15,6 % → 1,6 % | 16,1 → 16,1 | 4 → 3 | 1,33 → 1,68 ms |
| Quartier des Halles | 6,6 % → 1,8 % | 21,9 → 20,4 | 13 → 6 | 2,05 → 2,20 ms |
| Boucle Sauvage | 6,8 % → 3,4 % | 12,4 → 13,9 | 4 → 3 | 3,45 → 3,73 ms |
| Ville de nuit | 4,4 % → 2,8 % | 21,2 → 22,6 | 11 → 6 | 1,98 → 2,26 ms |
| Short track du Pré-Fleuri | 0,3 % → 0,1 % | 16,4 → 14,3 | 3 → 0 | 1,02 → 1,17 ms |
| Speedway du Plateau | 2,8 % → 0,8 % | 13,0 → 14,3 | 2 → 2 | 1,50 → 1,70 ms |
| Circuit des Collines | 0,4 % → 0,1 % | 12,2 → 10,8 | 2 → 0 | 1,95 → 2,07 ms |
| Docks du Levant | 2,4 % → 1,5 % | 19,0 → 16,8 | 5 → 2 | 2,08 → 2,29 ms |
| Saut-de-Mouton | 1,8 % → 0,7 % | 13,9 → 12,4 | 4 → 0 | 1,01 → 1,22 ms |
| Ovale des Grands-Champs | 0,1 % → 0,1 % | 12,3 → 11,6 | 1 → 0 | 1,22 → 1,37 ms |

- Le temps de calcul est celui de toute la mise à jour de la course (IA et physique comprises). Entre avant et après,
  il augmente de 0,12 à 0,35 ms par image.
- Un plan ne s'arrête avant 2 s que si la voiture est cachée par le décor depuis 0,3 s (c'est la règle du code) :
  couper vaut alors mieux que filmer un mur.
- Sur les 10 circuits : 0 erreur.

### Poursuite et cockpit
| Voiture | Distance derrière | Hauteur |
|---|---|---|
| Kart | 9,63 → 6,52 m | 3,50 → 2,39 m |
| Stock-car | 10,04 → 10,17 m | 3,68 → 3,73 m |
| GT | 10,31 → 10,10 m | 3,83 → 3,75 m |
| Monster truck | 9,80 → 10,22 m | 3,57 → 5,21 m |

- Roulis de la caméra de poursuite : 3,8° au plus sur l'ovale relevé (0 avant).
- Cockpit, rotation de la tête : de −11,4° à +12° en kart, de −11,1° à +12° sur circuit routier (0 avant).
- Cockpit, déplacement de la tête : jusqu'à environ 6 cm (0 avant).

### Ralenti : caméra automatique
Le même ralenti, vu en entier avec la caméra automatique d'avant et celle d'après. « Moments filmés » : parmi les
moments forts de la course (dépassement du haut du classement ou qui te concerne, contact fort, incident), ceux où la
caméra filme la voiture concernée au moins la moitié du temps, d'une demi-seconde avant à une seconde après.

| Course | Plans | Par minute | Plans de moins de 2 s | Temps sur ta voiture | Moments filmés |
|---|---|---|---|---|---|
| Stock-car, Grands-Champs | 34 → 35 | 12,5 → 12,8 | 8 → 0 | 100 % → 79,2 % | 5 → 12 sur 20 |
| GT, Collines | 62 → 54 | 15,1 → 13,2 | 23 → 1 | 89,6 % → 82,7 % | 12 → 18 sur 41 |
| Derby, arène | 92 → 55 | 29,3 → 17,5 | 49 → 2 | 53,5 % → 47,0 % | 30 → 39 sur 124 |
| Karting, short | 29 → 33 | 12,4 → 14,1 | 6 → 1 | 100 % → 80,6 % | 4 → 10 sur 14 |

- Les 4 plans de moins de 2 s qui restent sont des changements de poste de la régie télé, pendant un plan télé.
- Repères relevés par course :
  - stock-car : 95 dépassements, 3 prises de la tête, 2 contacts ;
  - GT : 109 dépassements, 3 prises de la tête, 14 contacts, 7 accidents, 1 tête-à-queue, 1 sortie ;
  - derby : 113 dépassements, 9 prises de la tête, 89 contacts, 23 accidents, 21 tête-à-queue, 32 voitures arrêtées,
    14 abandons ;
  - karting : 81 dépassements, 1 prise de la tête.
- Traits sur la barre de lecture (moments forts seulement) : 22, 43, 157 et 16.
- Le bouton de vitesse fait bien le tour 2×, 4×, 8×, 0,1×, 0,25×, 0,5×, 1×.

### Ralenti : meilleurs moments
| Course | Extraits | Durée | Au ralenti | Contenu |
|---|---|---|---|---|
| Stock-car, Grands-Champs | 5 | 25,8 s | 0 | départ, 3 prises de la tête, arrivée |
| GT, Collines | 5 | 28,5 s | 2 | départ, prise de la tête, accident, contact, arrivée |
| Derby, arène | 5 | 27,5 s | 1 | départ, 2 prises de la tête, accident, arrivée |
| Karting, short | 5 | 25,8 s | 0 | départ, prise de la tête, 2 dépassements, arrivée |

Aucun extrait ne sort de l'enregistrement. Durée prévue et durée vue diffèrent de 0,1 s au plus.

### Photo
Le rendu logiciel est bien plus lent qu'une vraie carte graphique : les temps ci-dessous ne valent que pour comparer
entre eux.

| Réglage | Niveau 1 | Niveau 5 (effets d'image actifs) |
|---|---|---|
| Écran, 1 image | 273 ms | 369 ms |
| Écran, 16 images | 4 010 ms | 5 880 ms |
| 4K (3 840 × 2 160), 4 images | 8 428 ms | 11 528 ms |

- Fichier 4K : 10,6 Mo.
- Effet du lissage sur la même vue : on compte les contours nets (écart de luminosité de plus de 60 entre deux pixels
  voisins) et les pixels de transition à côté. Avec 1 image : 1 295 contours et 646 pixels de transition (50 %). Avec
  16 images : 1 071 contours et 697 pixels de transition (65 %). Écart moyen entre les deux images : 1,1 sur 255.
- Ralenti net et filé, 16 images chacun : le filé étire le décor, la voiture visée reste nette.
- 0 erreur.

### HUD, habillage, chargement
- Les 7 familles du tableau plus haut ont été vérifiées à l'écran : chaque élément est affiché ou caché comme prévu.
  Un camion sur un circuit de terre prend bien le HUD de la terre.
- Bandeau de duel en GT aux Collines : « Marchetti / Dalton · 0,09 s · 6 tours » (en anglais : « · 0.09s · 6 laps »).
- Étiquettes : 6 voitures étiquetées en vue télé, 0 en vue poursuite.
- Écran de chargement :
  - Collines : « Longueur 2,93 km · Virages 9 · Record — » ;
  - Grands-Champs : 2,30 km, 4 virages, 8°.
- Téléphone à l'horizontale (844 × 390) : les commandes du ralenti tiennent sur 2 rangées sans se chevaucher, la barre
  de la photo sur une rangée.
- En anglais : tous les boutons du ralenti et de la photo ont un nom. Textes non traduits relevés par le jeu :
  - « DRS » (c'est le même mot en anglais) ;
  - « Karting: track replaced by Kart Arena », un texte déjà en anglais qu'on fait traduire une seconde fois (antérieur
    à ce lot ; noté pour l'audit final).
- 0 erreur de page dans toutes ces vérifications.

### Boutons et lecteurs d'écran
Banc des boutons (`tools/harness/ui.js` : il clique chaque bouton visible, sur deux niveaux de menus) :
- en français : 197 clics, 0 chemin en erreur, 0 bouton sans nom ;
- en anglais : 197 clics, 0 chemin en erreur, 0 bouton sans nom.

## Images
Captures en 1280 × 720. Elles ne sont pas dans le dépôt ; voici ce qu'on y voit.
- **Vue télé, départ en GT aux Collines** :
  - au centre en haut, le bandeau sombre « Marchetti / Dalton · 0,09 s · 6 tours », souligné de jaune à gauche ;
  - au-dessus de six voitures, une étiquette à la couleur de l'écurie : « P20 Rossi », « P18 Petrov », « P16 Keller »,
    « P17 Lindqvist », « P15 Sutter », et « P19 Toi » en jaune ;
  - le reste du HUD est en place : vitesse, classement, carte, pneus.
- **Écran de chargement des Collines** :
  - sur fond bleu nuit, « Circuit des Collines » ;
  - en dessous, le tracé blanc du circuit, incliné, avec un point jaune pour la ligne de départ ;
  - sous le tracé : « Longueur 2,93 km · Virages 9 · Record — », la barre de chargement et une astuce.
- **Ralenti** :
  - en haut à gauche, « ● REDIFFUSION » ;
  - les voitures portent « #24 Toi », « #42 Petrov », « #8 Keller »… ;
  - en bas, la ligne « REPLAY · 0:18.5 / 0:41.1 · #24 Toi », puis la barre de lecture entre ◂◆ et ◆▸, avec ses
    petits traits jaunes, et le bouton « 1× » ;
  - dernière rangée : « CAMÉRA : AUTO », ◀, ▶, « MEILLEURS MOMENTS », « PHOTO », « FERMER ».
- **Podium** : les trois voitures sur les marches 2, 1 et 3. Les marches et les voitures sont éclairées, le fond reste
  sombre. Derrière : les panneaux de marques inventées et la bande à damier « PODIUM ». Des confettis.
- **Photo en filé pendant un ralenti** : la voiture visée est nette ; le décor derrière elle est étiré dans le sens de
  la course.

## Où c'est dans le code
- **`js/15zzd-cameras.js`** (nouveau) :
  - la régie télé en direct (ligne de vue, durée de plan, tunnel), qui remplace le choix du poste de `BCam` ;
  - la poursuite à la taille de la voiture et son roulis ;
  - le cockpit (tête et g), en enveloppant `ChaseCam.update`.
  - `BCam.stats` et `ChaseCam.head` servent aux bancs.
- **`js/15zze-replay2.js`** (nouveau) :
  - les repères (`MK`), relevés pendant la course : dépassements à partir du classement, contacts depuis `Replay.evt`,
    incidents depuis `G.incident`, tête-à-queue d'après l'angle entre la voiture et sa vitesse ;
  - la régie du ralenti (`pick`), branchée sur `Replay.update` et `Replay.seek` ;
  - les meilleurs moments (`highlights`) ;
  - les vitesses, les sauts de repère, le clavier, les traits de la barre de lecture ;
  - la photo lissée et la 4K (`Photo.capture`), qui passe par `Post.render` ;
  - tout est rangé dans `Replay.dir`, pour les bancs.
- **`js/15zzf-habillage.js`** (nouveau) :
  - les familles de HUD (`FAM`) et le modèle « Selon la catégorie », ajouté à `HUD_PRESETS` ;
  - `laySan` adopte ce modèle pour les sauvegardes qui n'ont jamais touché au HUD ;
  - le bandeau de duel, les étiquettes et le bandeau « REDIFFUSION » ;
  - le tracé et les chiffres de l'écran de chargement (`Loader`) ;
  - les projecteurs du podium.
- **`js/15zf-extras.js`** : le podium donne accès à sa scène (`Podium.scene`), pour les projecteurs.
- **`index.html`** : les boutons de repère, de résumé, de format et de filé, les noms pour les lecteurs d'écran.
- **`js/00c-lang-en-2027.js`** : les textes en anglais.
- La sauvegarde reste en version 3 : le HUD « Selon la catégorie » passe par le nettoyage existant (`laySan`).

## Ce que je n'ai pas fait, et pourquoi
- **Caméras** (`07-interface-son-camera.md` §3) :
  - la vue capot n'a pas été retouchée ;
  - pas de montant de pare-brise ni de flou en cockpit ;
  - pas de caméra d'épaule, de nez ni de rétroviseur dessiné dans le cockpit ;
  - les postes de télévision restent placés par le calcul, pas à la main circuit par circuit ;
  - pas de drone ;
  - pas de ralenti automatique d'un dépassement pendant la course.

  J'ai d'abord corrigé ce qui gênait (voiture cachée, plans trop courts, caméra mal placée pour un kart ou un monster
  truck). Le reste ajoute des vues ; il peut venir sans toucher à ce qui est fait.
- **HUD** :
  - pas d'écran de volant complet (DRS, énergie, mode moteur) ;
  - pas d'indicateur de poussière sur la terre, ni d'angle de dérive en drift ;
  - pas de compteur à aiguille ;
  - pas de secteurs ni de rotation sur la carte ;
  - pas de mode à fort contraste.

  Le HUD par famille règle déjà le trop-plein d'informations en karting et en drift. Ces éléments sont des ajouts ;
  chacun demande un dessin à lui.
- **Habillage télé** :
  - pas de points de couleur des pneus dans le classement ;
  - pas de temps de course dans la barre d'informations ;
  - les étiquettes n'ont pas de réglage pour les cacher et passent devant le décor.
- **Grille de départ** : pas d'écran avec les portraits des pilotes.
- **Menus** : pas de décor en 3D derrière les menus ni de transitions animées.
- **Astuces** : elles ne sont pas encore attribuées aux personnages de l'histoire (Sam, Odile…).
- **Podium et résultats** : pas de portraits sur le podium, pas de résultats animés, pas de télémétrie.

  Ces points touchent les menus et l'histoire plus que la course. Je les ai laissés pour garder ce lot centré sur ce
  qu'on voit en course et au ralenti.
- **Photo** :
  - les images sont additionnées sur les couleurs de l'écran, pas sur la lumière réelle. Sur un bord très contrasté, le
    lissage est un peu moins doux qu'il pourrait l'être ;
  - la 4K n'a pas été mesurée sur une vraie carte graphique ni sur un téléphone. Les téléphones démarrent donc en
    format ÉCRAN ;
  - le nombre d'images est choisi d'après le temps de la première, entre 4 et 16.
