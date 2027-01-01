# Deuxième audit côté joueur

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Tu as trouvé un problème au départ en Grand Prix alors qu'on pensait que tout était bon. J'ai donc refait un tour complet, en jouant, avec trois questions :

1. **Ton problème** : pourquoi il arrive, et est-ce qu'il arrive ailleurs ?
2. **Le téléphone** : tout ce qui gêne quand on joue au doigt, sur un petit écran tenu à l'horizontale.
3. **Le reste** : ce qui m'a encore paru cassé, caché ou « pas fini ».

Puis j'ai ajouté ce que tu as demandé : **Hyper Max sur téléphone** et **plus de détails sur les voitures en Hyper Max**.

Les images avant / après sont dans `docs/audit-joueur-2/`. À gauche, le jeu avant ; à droite, le jeu après.

---

## 1. Le départ en Grand Prix (ton problème)

**Ce que tu as vu.** Tu as passé les qualifications. Les feux se sont allumés, mais les autres voitures étaient déjà lancées. Ensuite, elles se sont arrêtées net : plus d'accélération, plus de direction. Toi, tu ne pouvais pas bouger.

**La cause.** Après les qualifications, le jeu affiche la grille de départ (le tableau des temps). Pendant cet écran, la course n'était ni « en cours » ni « sur la grille ». Les IA n'étaient donc pas bloquées : elles **conduisaient pendant que tu lisais le tableau**. Quand tu cliquais sur « Départ », le jeu passait aux feux et bloquait tout le monde, mais les IA étaient déjà loin de leur case, en pleine vitesse.

**La correction.**
- Pendant l'écran de la grille, les IA et toi êtes bloqués.
- Au moment de passer aux feux, chaque voiture est **reposée à l'arrêt sur sa case** (dans l'ordre des qualifications).

![Départ Grand Prix avant / après](audit-joueur-2/depart-gp-avant-apres.jpg)

**Est-ce que ça arrivait ailleurs ? Oui.** Partout où il y a des qualifications : course rapide en règles « complètes », championnats, carrière, toutes les catégories. J'ai aussi trouvé **deux autres problèmes de départ** du même genre :

| Problème | Où | Correction |
|---|---|---|
| Avec un tour de formation après les qualifications, chacun revenait à **sa place d'avant les qualifications**. | Toutes les catégories avec tour de formation | Le tour de formation ramène chacun à sa place de qualification. |
| Au départ lancé (ovales, Monoplaces…), les IA **restaient 3 à 6 secondes sur place** alors que toi, tu pouvais déjà rouler. | Tous les départs lancés | Les IA partent en même temps que toi. |

J'ai vérifié en jouant : qualifications passées, qualifications roulées puis passées, tour de formation (80 secondes, retour à la grille puis feux), karting en file indienne, recommencer pendant les qualifications ou pendant les feux, retour au menu puis nouvelle course. Pendant les feux, la vitesse maximale des IA est maintenant 0.

---

## 2. Grand Prix ou Monoplaces ?

Tu ne savais pas la différence. C'est normal : l'explication n'était visible qu'en laissant la souris sur le bouton. Au doigt, on ne la voyait jamais.

- **Monoplaces** : monoplaces « à l'américaine ». Très rapides sur ovales comme sur circuits routiers, **départ lancé** derrière la voiture de sécurité, **pas d'aileron mobile**.
- **Grand Prix** : les monoplaces les plus pointues, **seulement sur circuits routiers**, **départ arrêté aux feux**, **aileron mobile (DRS)**, **deux types de pneus obligatoires** pendant la course.

Maintenant, la description de la catégorie choisie est **écrite sous la liste** dans la course rapide (image du n° 3 ci-dessous).

---

## 3. Le téléphone

Tout a été testé sur deux tailles de téléphone tenu à l'horizontale (667 × 375 et 844 × 390), au doigt.

| N° | Avant | Après |
|---|---|---|
| 1 | Aucun bouton pour mettre **pause**, changer de **caméra** ou passer en **plein écran**. | Une petite barre de 3 boutons en haut au milieu : **pause**, **caméra**, **plein écran**. On peut la déplacer dans l'éditeur de disposition. Bouton plein écran aussi sur l'accueil et dans la pause. En plein écran, le téléphone reste à l'horizontale (si le téléphone le permet). |
| 2 | Le témoin **DRS** était au milieu de l'écran, **juste devant ta voiture**. | Il est collé au compteur de vitesse (à droite du compteur, ou à gauche si tu as mis le compteur à droite). |
| 3 | La radio et les commentateurs étaient **en bas, par-dessus ta voiture**. Sur les petits écrans, deux messages se chevauchaient. | En haut, sous la barre de boutons, l'un sous l'autre. |
| 4 | En **Formule électrique**, la batterie était en haut au milieu, sous la radio. En **Drift**, les points aussi. | À côté du compteur (le texte passe à la ligne sur les petits écrans). Le bouton **ATTAQUE** est au-dessus de la pédale GAZ, à côté de STANDS, sous le pouce droit. |
| 5 | Écran de **pause** en désordre : boutons coupés, témoin DRS et radio par-dessus, texte « P pour reprendre » (il n'y a pas de touche P sur un téléphone). | Boutons rangés sur deux lignes, rien par-dessus, « Touche l'écran pour reprendre ». Nouveau bouton **REPLACER LA VOITURE** : avant, au doigt, impossible de se sortir d'un tonneau ou d'un mur (au clavier, c'est la touche R). |
| 6 | **Course rapide** : sur les écrans de moins de 760 px de large, la carte « Départ » recouvrait presque toutes les options. | Deux colonnes : les options à gauche, la carte à droite. Description de la catégorie sous la liste. |
| 7 | **Carrières** : le panneau des catégories cachait les carrières. | Tout l'écran défile. |
| 8 | **Podium** : un grand panneau cachait les voitures sur les marches. | Une barre fine en bas : on voit le podium. |
| 9 | **Résultats** : la radio et les boutons couvraient le tableau. | Rien par-dessus le tableau. |
| 10 | **Réglages** : Hyper et Hyper Max n'existaient pas sur téléphone. | Ils sont là (voir partie 4). |
| 11 | En revenant au menu, un message radio de la course restait affiché par-dessus l'accueil ou les réglages. | Les messages de course ne s'affichent plus dans les menus. |

![Course sur téléphone avant / après](audit-joueur-2/tel-course-avant-apres.jpg)

![Pause sur téléphone avant / après](audit-joueur-2/tel-pause-avant-apres.jpg)

![Formule électrique et Drift sur téléphone avant / après](audit-joueur-2/tel-fe-drift-avant-apres.jpg)

![Course rapide et réglages sur téléphone avant / après](audit-joueur-2/tel-menus-avant-apres.jpg)

![Podium et résultats sur téléphone avant / après](audit-joueur-2/tel-fin-avant-apres.jpg)

---

## 4. Hyper Max sur téléphone

**Pourquoi c'était bloqué.** Le jeu cachait Hyper et Hyper Max sur tous les écrans tactiles, par prudence : sur un vieux téléphone, ça saccade et ça chauffe.

**Maintenant.**
- Hyper et Hyper Max se choisissent à la main dans **Réglages → Graphismes**, sur téléphone comme sur ordinateur.
- La première fois, un message prévient : « Sur téléphone, Hyper et Hyper Max font chauffer et vident la batterie plus vite. Si ça saccade, reviens à Haut. »
- Sur téléphone, Hyper Max ne calcule pas l'image en plus grand que l'écran (le « suréchantillonnage ») : l'écran d'un téléphone est déjà très fin, et c'est ce qui coûtait le plus cher.
- **Auto** reste prudent : sur téléphone, le test de performance du premier lancement ne choisit jamais plus haut que **Haut**. C'est toi qui décides de monter.

Je n'ai pas de vrai téléphone ici : je ne peux pas te dire combien d'images par seconde tu auras. Essaie, et reviens à Haut si ça saccade.

---

## 5. Les voitures en Hyper Max

Toutes les voitures ont maintenant des détails en plus, **seulement en Hyper Max** et seulement pour les voitures proches de la caméra (à moins de 60 m, 35 m sur téléphone), pour ne pas ralentir le jeu.

| Détail | Sur quelles voitures |
|---|---|
| **Disque de frein percé** derrière les rayons de la jante (il tourne avec la roue) et **étrier peint** de la couleur d'accent de la voiture (rouge si cette couleur est trop sombre). Les étriers avant braquent avec les roues mais ne tournent pas. | Toutes, sauf karts et tondeuses (pas de vrais freins à disque), roues carénées, et jantes pleines choisies dans ta livrée. |
| **Écrou central** | Toutes (doré sur les monoplaces). |
| **Bande de couleur sur le pneu** : la couleur du pneu monté (tendre, medium, dur, pluie), comme en vrai. Elle change quand tu changes de pneus aux stands. | Grand Prix, Monoplaces, Formule électrique. |
| **Lettrage blanc** sur le flanc des pneus | Les autres (sauf si ta livrée a déjà un lettrage). |
| **Suspensions apparentes** (bras et biellette entre la caisse et la roue) | Voitures à roues découvertes : Grand Prix, Monoplaces, Formule électrique, Sprint cars, Midgets, Super-modifieds. |
| **Sorties d'échappement** | Toutes celles qui ont un moteur, sauf si la voiture a déjà ses tuyaux (Stock-cars…). |
| **Crochets de remorquage rouges** devant et derrière | Voitures fermées. |
| **Antenne** sur le toit | Stock-cars, Late models, GT, Camions, Rallycross, Drift, Derby, Legends, Modifieds. |
| **Diffuseur à ailettes** sous l'arrière | Grand Prix, Monoplaces, Formule électrique, prototypes, Hypercars, GT. |
| **Feu de pluie rouge** qui clignote sous la pluie | Grand Prix, Monoplaces, Formule électrique. |

Toutes les pièces sont placées en mesurant la forme de chaque voiture (pas de position écrite à la main pour chaque modèle). J'ai regardé les 21 catégories de près en mode photo.

**Deux défauts trouvés en chemin, corrigés :**
- Les **disques de frein qui rougissent** quand on freine fort (niveau Hyper) étaient dessinés **à l'intérieur de la jante pleine** : on ne les voyait jamais. Ils sont maintenant devant, derrière les rayons.

  ![Disques qui rougissent avant / après](audit-joueur-2/freins-rougissent-avant-apres.jpg)
- Sur la **Formule électrique**, les rayons des jantes arrière **traversaient le carénage** des roues. Le carénage est un peu plus épais.

![Détails des voitures en Hyper Max avant / après](audit-joueur-2/hypermax-details-avant-apres.jpg)

---

## 6. Ce que j'ai vérifié

- Le départ : les cas de la partie 1, plus une **course complète conduite par l'IA dans chacune des 21 catégories** (jusqu'au podium et aux résultats), le contre-la-montre, le défi du jour et le lancement d'une nouvelle carrière : aucune erreur.
- **En Hyper Max** : 30 secondes de course conduite par l'IA dans chacune des 21 catégories, caméra derrière la voiture : les détails apparaissent sur les voitures proches, aucune erreur. (Une course complète en Hyper Max dans chaque catégorie prendrait des heures sur ma machine de test, qui dessine sans carte graphique.)
- Le bouton REPLACER LA VOITURE : voiture envoyée dans l'herbe puis replacée au bord de la piste, à l'arrêt, dans 4 catégories.
- Le téléphone : chaque écran (accueil, course rapide, carrières, QG, course dans plusieurs catégories, pause, podium, résultats, réglages, éditeur de disposition) sur deux tailles, et chaque nouveau bouton au doigt.
- Hyper Max sur téléphone simulé : proposé dans les réglages, aucune erreur, pas de suréchantillonnage, détails des voitures seulement à moins de 35 m. Pause pendant les feux : rien ne bouge, puis le départ reprend normalement.
- La fluidité : je n'ai mesuré aucune différence entre l'ancienne et la nouvelle version en Hyper Max (ma machine de test dessine sans carte graphique, donc les chiffres absolus ne veulent rien dire).
- Les détails des voitures : les 21 catégories en mode photo, plusieurs angles (côté, roue, arrière), aucune erreur. Les tondeuses ont aussi l'écrou et le lettrage.
- Anglais : tous les nouveaux textes sont traduits.

**Ce que je ne peux pas vérifier ici** : un vrai téléphone (fluidité, chaleur, plein écran sur iPhone : Safari sur iPhone ne permet pas le plein écran, donc le bouton n'y apparaît pas ; si tu installes le jeu sur l'écran d'accueil, il s'ouvre déjà en plein écran).

---

## 7. Fichiers modifiés

| Fichier | Ce qui change |
|---|---|
| `js/10-ai.js` | Les IA sont bloquées pendant l'écran de la grille après les qualifications. |
| `js/15-game.js` | Le joueur aussi ; pas de suréchantillonnage sur téléphone. |
| `js/15c-rules.js` | Chaque voiture est reposée à l'arrêt sur sa case avant les feux. |
| `js/15n-race.js` | Tour de formation : retour à la place de qualification ; départ lancé : les IA partent avec toi. |
| `js/04e-gfx.js`, `js/14-sound.js` | Hyper et Hyper Max sur téléphone ; Auto reste prudent ; texte d'aide. |
| `js/13d-cats.js`, `js/15i-quick.js` | Descriptions de Grand Prix et Monoplaces plus claires, et écrites sous la liste. |
| `js/15zg-phone.js` (nouveau) | Barre pause / caméra / plein écran, plein écran sur l'accueil et dans la pause, REPLACER LA VOITURE, DRS / batterie / drift à côté du compteur, ATTAQUE avec les pédales, radio en haut, avertissement Hyper. |
| `js/15zh-details.js` (nouveau) | Détails des voitures en Hyper Max. |
| `js/15l-ambiance.js` | Disques de frein qui rougissent : enfin visibles. |
| `js/05g-cats2.js` | Carénage arrière de la Formule électrique. |
| `css/style.css` | Disposition du téléphone (pause, course rapide, carrières, podium, résultats, radio). |
| `js/00b-lang-en.js` | Traductions anglaises. |
| `index.html`, `sw.js` | Les deux nouveaux fichiers ; version du cache (v26) pour que le jeu installé se mette à jour. |
