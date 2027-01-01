# Corrections de l'audit 6

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Après l'audit 6 (analyse seule, voir [`AUDIT_6.md`](AUDIT_6.md)), tu m'as dit : « Ok les modif maintenant ».

Voici ce que j'ai fait :

- j'ai corrigé les problèmes **dans l'ordre de gravité** : graves, puis importants, puis moyens et mineurs ;
- j'ai **vérifié chaque correction** en faisant rouler des courses complètes, avec les mêmes circuits, les mêmes règles et la même graine qu'à l'audit ;
- quand une correction faisait apparaître un nouveau défaut, je l'ai **mesuré et corrigé** avant de continuer (exemple en 3.3 : le karting) ;
- à la fin, je dis **ce que je n'ai pas corrigé, et pourquoi** (partie 9).

Les chiffres « avant » viennent de l'audit 6. Les chiffres « après » viennent des mêmes courses rejouées avec le jeu corrigé.

---

## 1. En bref

J'ai rejoué **41 courses** : toutes les catégories sauf le derby, avec les mêmes circuits et la même graine qu'à l'audit. Elles ont été rejouées avant les trois derniers réglages : le cercle d'adhérence (3.3), la prudence après relance (2.1) et les temps de référence (2.2). La partie 10 vérifie le jeu final sur 24 courses.

| Mesure | Avant | Après |
|---|---|---|
| Neutralisations (voiture de sécurité) | 58 | **19** |
| Drapeaux jaunes de tout type | 83 | **42** |
| Gros chocs (10 m/s ou plus) | 413 | **309** |
| … dont au 1er tour | 85 | **22** |
| Voitures à contresens | 175 | **84** |
| Voitures coincées | 41 | **26** |
| Voitures prises d'un tour | 269 | **188** |
| Pénalités données à l'IA | 0 | **58** |
| Lien talent / place à l'arrivée (médiane, de −1 à 1) | −0,02 | **0,33** |
| Courses où ce lien dépasse 0,5 | 1 sur 41 | **14 sur 41** |
| Durée réelle / durée annoncée (médiane) | 1,17 | **1,10** |
| Courses plus longues que 1,3 fois l'annonce | 13 sur 37 | **5 sur 38** |
| Écart entre le 1er et le 2e en Grand Prix | 0,00 à 0,02 s | **0,9 à 4,9 s** |

Les 15 problèmes les plus graves de l'audit :

| # | Problème | État |
|---|---|---|
| 1 | Les adversaires perdent du poids à chaque course | **Corrigé** |
| 2 | Les drapeaux jaunes mangent la course | **Corrigé**, sauf en super-speedway (voir 2.1) |
| 3 | Le talent ne compte presque pas | **Corrigé** |
| 4 | Le résultat dépend surtout de la catégorie | **Amélioré** |
| 5 | Le freinage ignore la pluie, la glace et l'herbe | **Corrigé** |
| 6 | Pas d'arrêt aux stands pour les joueurs 2 à 4 | **Corrigé** |
| 7 | L'IA n'est jamais pénalisée | **Corrigé** pour les limites de piste, le contact et la ligne jaune (voir 2.6) |
| 8 | Pas de copie de secours de la sauvegarde | **Corrigé** |
| 9 | Recharger la page pendant une course de carrière | **Corrigé** |
| 10 | Entrée relance la course sans confirmation | **Corrigé** |
| 11 | Ni cercle d'adhérence, ni appui, ni dévers | **Corrigé** |
| 12 | Le premier tour est un carnage | **Corrigé** |
| 13 | Des courses qui ne finissent jamais | **Corrigé** |
| 14 | Le code est un empilement de surcouches | **Pas corrigé** (voir 9) |
| 15 | Le niveau graphique le plus bas n'est plus léger | **Corrigé** |

---

## 2. Les courses

### 2.1 Drapeaux jaunes — Grave

**Avant :** chaque accrochage déclenchait la voiture de sécurité. En stock-car, camion, rétro et Indy, de 41 % à 80 % du temps de course se passait au pas.

**Ce que j'ai changé** (`js/15z-incidents.js`, `js/15-game.js`, `js/15c-rules.js`) :

- Sur ovale, la voiture de sécurité ne sort que pour :
  - un gros choc ;
  - une voiture arrêtée en piste depuis plus de 4 s ;
  - des débris sur la trajectoire.
- Un accrochage ou un tête-à-queue **dont on repart** donne un **drapeau jaune local** : on ralentit dans la zone, sans dépasser.
- Une neutralisation est plus courte dans une course courte.
- Les **manches** (stock-car, camion, rétro) ne neutralisent la course qu'à partir de **20 tours**. Avant, c'était dès 8 tours, ce qui ajoutait 2 neutralisations à une course de 8 tours.

**Temps passé sous drapeau jaune, mêmes courses que dans l'audit :**

| Course | Avant | Après |
|---|---|---|
| Stock-car, Ovale court | 56 % | **8 %** |
| Stock-car, Ovale moyen | 58 % | **29 %** |
| Stock-car, Tri-ovale | 53 % | **21 %** |
| Camions, Ovale moyen | 41 % | **10 %** |
| Rétro, Ovale moyen | 64 % | **10 %** |
| Late models, Ovale court | 29 % | **9 %** |
| GT, Routier long | 9 % | **0 %** |
| Indy, Super-ovale | 80 % | **29 à 62 %** selon la course |
| Stock-car, Super-ovale | 56 % | **34 à 55 %** selon la course |

**Ce qui reste : le Super-ovale.** Les courses n'y font que 6 ou 7 tours, et un tour derrière la voiture de sécurité y dure plus de 2 minutes. Une seule neutralisation prend donc une grosse part de la course. J'ai trouvé que la moitié des gros accidents arrivaient **10 à 30 s après une relance**. J'ai donc ajouté 20 s de prudence à l'IA après chaque relance, comme au départ (voir 2.4). Avec la même graine, le temps sous jaune est passé de 65 % à **29 %** en Indy et de 63 % à **34 %** en stock-car. Mais d'une course à l'autre, il peut encore dépasser 50 % (partie 10).

### 2.2 Durée annoncée — Important

**Avant :** la course durait en médiane 1,17 fois la durée annoncée, et jusqu'à 1,96 fois. Le départ lancé prenait 70 à 110 s.

**Ce que j'ai changé :**

- Moins de neutralisations (2.1).
- **Départ lancé plus court** (`js/15n-race.js`) : 32 à 42 s au lieu de 70 à 110 s.
- **Temps de référence recalé** pour les catégories que j'ai rééquilibrées (3.6) : camion +3 %, rétro +4 %, Legends +7 %, monster +22 % (`js/15c-rules.js`).

**Après :** 1,10 fois en médiane, 1,67 fois au plus. Les courses plus longues que 1,3 fois l'annonce passent de 13 sur 37 à 5 sur 38.

### 2.3 Le talent — Grave

**Avant :** le lien entre le niveau d'un pilote IA et sa place à l'arrivée valait 0,17. En Grand Prix, le 1er et le 2e finissaient à 0,04 s l'un de l'autre.

**Ce que j'ai changé :**

- L'écart de rythme entre le meilleur et le moins bon pilote IA passe de **5 % à 6,8 %** (`js/10-ai.js`).
- En course rapide, **la grille suit le niveau des pilotes**, comme après des qualifications (`js/15-game.js`). Avant, elle était tirée au hasard.
- Chaque IA anticipe son freinage **selon sa voiture et la piste** (voir 3.2).

**Après :** lien médian de **0,33**. Il dépasse 0,5 dans 14 courses sur 41, contre 1 sur 41 avant. En Grand Prix, l'écart entre le 1er et le 2e va maintenant de **0,9 à 4,9 s**.

**Le résultat dépend moins de la catégorie.** J'ai suivi la même IA au volant de ta voiture, partie au fond de la grille :

- **avant**, elle gagnait 7 courses sur 41 en prototypes, monster, Legends, GT, formule électrique et late models, mais finissait dernière ou presque en stock-car, camion, rétro et Grand Prix ;
- **après**, elle ne gagne plus depuis le fond, et finit en milieu de peloton presque partout. Par exemple : 13e à 18e en stock-car, 6e à 24e en rétro, 11e et 12e en prototypes, 3e à 11e en monster.

J'ai vérifié en karting que l'écart de 6,8 % compte vraiment. Toutes choses égales par ailleurs, en revenant à 5 %, les contacts entre karts passent de 76-96 à **104-128** par course, parce que tout le monde roule en paquet.

### 2.4 Le premier tour — Important

**Avant :** le 1er tour portait 30 % des chocs pour 11 % des tours roulés.

**Ce que j'ai changé** (`js/10-ai.js`) : pendant les **18 premières secondes**, l'IA garde plus de distance, freine plus tôt en cas de danger, ne tente un dépassement que si elle est nettement plus rapide, et ne bloque pas. Même chose, un peu moins fort, pendant **20 s après chaque relance**.

**Après :** gros chocs au 1er tour : **85 → 22**.

### 2.5 Courses qui ne finissent pas — Important

**Avant :** 9 courses sur 201 ne se terminaient jamais, parce que la course attendait le joueur coincé.

**Ce que j'ai changé** (`js/15-game.js`) : une fois que le vainqueur a passé la ligne, le joueur a **1,5 fois le meilleur tour du vainqueur, plus 20 s** (au moins 45 s) pour finir. Ensuite, il est classé à sa place du moment, et l'IA ramène sa voiture.

**Après :** les courses s'arrêtent. Exemple sur la Riviera en Grand Prix : le vainqueur passe la ligne, le temps limite est atteint 99 s plus tard, et la course se termine.

### 2.6 Pénalités pour l'IA — Important

**Avant :** 0 pénalité pour l'IA sur 201 courses. Seul le joueur était puni.

**Ce que j'ai changé** (`js/15c-rules.js`, `js/15o-rules2.js`) : ces règles valent maintenant pour tout le monde :

- les **limites de piste** ;
- le **contact** (et un choc ne compte qu'une fois, avant il comptait pour les deux voitures) ;
- le **passage sous la ligne jaune** des ovales pour gagner une place.

Le dépassement sous drapeau jaune n'est encore surveillé que pour toi (voir 9).

Si un adversaire te percute, un message te dit qu'il a reçu un avertissement ou une pénalité.

**Après :** **58 pénalités** pour l'IA sur 41 courses. En **derby**, il n'y a ni pénalité, ni arrêt aux stands : on est là pour se percuter.

### 2.7 Autres défauts de course

- **Relance en file indienne** en Grand Prix, formule électrique, endurance et GT (`js/15c-rules.js`). Le départ lancé reste en double file. Le message dit « Relance en file indienne : P5 ».
- **La place affichée ne clignote plus** : elle attend 0,6 s de stabilité avant de changer (`js/15-game.js`). Avant, sur Super-ovale, elle changeait 13 à 25 fois par minute.
- **La radio annonce un nouveau leader** seulement s'il tient la tête 3 s (`js/14b-audio2.js`).

---

## 3. Conduite et physique

### 3.1 Les adversaires perdent du poids — Grave

**Avant :** la masse des voitures IA n'était jamais remise à zéro. Après une course de karting, les stock-cars adverses pesaient 700 kg contre 1 500 kg pour toi.

**Ce que j'ai changé** (`js/15-game.js`) : la masse est **remise à la base** avant d'appliquer la catégorie, pour chaque voiture, à chaque course.

**Après :** même masse pour tout le monde, quelle que soit la course d'avant.

### 3.2 Le freinage — Grave

**Avant :** sous la pluie, tu perdais 25 % d'adhérence en virage, mais tu freinais aussi fort qu'au sec. Pareil sur glace et sur herbe.

**Ce que j'ai changé** (`js/05-car.js`) : le freinage suit maintenant l'adhérence des pneus. Il dépend :

- de la **pluie** et de la **glace** ;
- de la **terre** et de l'**herbe** ;
- de la **température** et de l'**usure des pneus** ;
- de l'**appui aérodynamique** (3.4).

L'IA et les aides à la conduite le savent. L'IA anticipe son freinage **avec sa propre voiture** (`js/10-ai.js`) : avant, toutes les IA freinaient comme si elles décéléraient à 12 m/s², même une Grand Prix sous la pluie.

### 3.3 Cercle d'adhérence — Important

**Ce que j'ai changé** (`js/05-car.js`) : quand tu freines fort, il te reste **74 à 100 %** de l'adhérence pour tourner. Si tu freines en plein virage, la voiture élargit.

**Un défaut trouvé en vérifiant :** j'avais aussi fait l'inverse (moins de freinage en plein virage). En karting, les contacts entre karts ont alors été **multipliés par 3 à 4** :

| Karting, Kartodrome 2 | Contacts entre karts | Chocs contre un mur |
|---|---|---|
| Avant les corrections | 12 à 28 | 53 à 81 |
| Avec les deux sens du cercle | 72 à 104 | 127 à 139 |
| Sans le cercle | 10 à 38 | 53 à 83 |
| **Gardé : freiner réduit le virage, pas l'inverse** | **38 à 42** | **37 à 81** |

L'IA ne prévoyait pas qu'elle freinerait moins bien en virage, et elle finissait dans le kart de devant. J'ai essayé de le lui apprendre : c'était pire (136 à 140 contacts). J'ai donc gardé seulement le sens le plus visible pour le joueur.

**Ce qui reste en karting :** il y a encore plus de contacts qu'avant (54 à 58 par course dans la vérification finale, contre 8 à 28). Mais ce ne sont pas les mêmes :

- avant, presque tous les contacts arrivaient **au 1er tour**, puis le peloton s'étirait et plus personne ne se battait ;
- maintenant, il y a moins de contacts au 1er tour, et **deux fois plus de dépassements après le 1er tour** ;
- le lien talent / place passe de 0,38 et −0,04 à **0,72 et 0,79** : le meilleur pilote gagne.

C'est donc surtout de la vraie bagarre, mais à surveiller.

### 3.4 Appui aérodynamique — Important

**Avant :** une monoplace tenait 3,8 g en virage, à 80 km/h comme à 340 km/h.

**Ce que j'ai changé** (`js/05-car.js`, `js/05c-bodies.js`) :

- Les voitures à ailerons ont de l'appui. Leur adhérence en virage et au freinage grandit avec le carré de la vitesse.
- Par catégorie, du plus au moins d'appui : Grand Prix, Hyper, prototypes, Indy, sprint, formule électrique, GT…
- L'IA et l'aide au freinage calculent la vitesse de passage des virages avec cet appui.

**Après, en Grand Prix :** environ **3,4 g à 80 km/h** et **6,1 g à 330 km/h**.

### 3.5 Dévers et pentes — Important

**Ce que j'ai changé :**

- **Dévers** : il aide sur **tous les ovales relevés** (`js/05h-tracks3.js`). Avant, seulement sur la Cuvette.
- **Pentes** : une montée freine et une descente lance la voiture (`js/05-car.js`). Avant, le relief était un simple décor.

### 3.6 Des chiffres loin du réel — Moyen

J'ai rééquilibré les catégories les plus éloignées du réel. Chiffres calculés à partir des nouveaux coefficients :

| Catégorie | Avant | Après |
|---|---|---|
| Monster truck : vitesse de pointe | 209 km/h | **environ 134 km/h** |
| Monster truck : 0 à 100 km/h | 3,2 s | **environ 3,8 s** |
| Legends : vitesse de pointe | 214 km/h | **environ 166 km/h** |
| Rétro : adhérence en virage | 2,05 g | **environ 1,72 g** |
| Camion : adhérence en virage | 2,27 g | **environ 2,03 g** (et moins d'accélération) |
| Derby : 0 à 100 km/h | 3,7 s | **environ 5,2 s** |

Les temps de référence et les objectifs de vitesse des sponsors suivent (`js/15c-rules.js`, voir 2.2).

### 3.7 Autres points de conduite

- **Rattrapage** en course rapide : il n'est plus caché.
  - Un voyant **⇡** s'allume à côté de ta place quand il agit.
  - Une option **Rattrapage** (oui / non) est dans la course rapide.
  - La note dit « Rattrapage coupé : à armes égales » quand il est coupé.
- **Usure des pneus** : le HUD dit maintenant « USURE PNEUS 6 % · M ». On sait que c'est l'usure.
- La gomme « Medium » s'appelle **« Moyennes »** en français, comme « Tendres » et « Dures ».

---

## 4. Carrière et argent

- **Recharger la page pendant une course de carrière** — Important.
  - La manche est notée « en cours » au départ.
  - Si la page est rechargée, **la manche est à refaire** et **l'argent dépensé pendant la course est rendu**, avec un message.
  - Avant : la course pouvait se refaire, mais l'argent dépensé aux stands restait dépensé.
- **Primes à la place** :
  - la place est ramenée à un plateau de 22 voitures (`js/15-game.js`) ;
  - avant, en drift, avec 2 voitures, on était toujours 1er ou 2e et on touchait la prime du vainqueur à chaque épreuve.
- **Rivaux du championnat** : seuls les pilotes qui ont marqué des points comptent (`js/13c-career2.js`). Avant, en drift, des IA qui n'avaient jamais couru repartaient avec 1 000 points.
- **Commentaires et contrats** (`js/01-config.js`) :
  - le commentaire parle maintenant de 12 manches et 3 divisions ;
  - les contrats sont écrits pour 3 divisions.

---

## 5. Les modes

### 5.1 Écran partagé — Grave

**Avant :** les joueurs 2 à 4 ne pouvaient pas s'arrêter aux stands. En course longue, la panne sèche était certaine.

**Ce que j'ai changé** (`js/15f-duo.js`) :

- Chaque joueur a une **touche stands** :
  - joueur 2 : **/** ou **Fin** ;
  - joueur 3 : **U** ;
  - joueur 4 : **0** ou **Entrée** du pavé numérique ;
  - manette : bouton **Y**.
- Un 2e appui annule la demande.
- Le pilote automatique entre dans les stands, s'arrête, ressort et **rend le volant**.
- L'arrêt est **automatique** en cas de crevaison, ou quand le carburant ne tient plus un tour.

**Vérifié :** le joueur 2 s'arrête au tour 12 avec 4,4 L, repart avec 88,8 L, et retrouve son volant. Il n'est jamais en panne sèche.

### 5.2 Entrée relance la course — Important

Il faut maintenant **appuyer deux fois sur Entrée** (en moins de 2,5 s). Après le 1er appui, un message dit « Appuie encore sur Entrée pour recommencer la course ». La barre d'aide dit « Entrée ×2 rejouer ».

### 5.3 École et tutoriel — Moyen

- Sur écran tactile, le tutoriel parle des **boutons à l'écran**, pas des touches du clavier (`js/15g-ui.js`).
- « limiteur (E) » s'affiche selon l'appareil : « E » au clavier, le bouton sur téléphone et à la manette (`pitKeyTxt()`, `js/15g-ui.js`).

### 5.4 Replay — Moyen

- Le replay garde les **25 dernières minutes**. Avant, il gardait les 25 premières, puis plus rien. L'arrivée d'une course longue est donc dans le replay.
- Il garde aussi les **400 derniers événements**, au lieu des 400 premiers.

---

## 6. L'éditeur de circuits

- **Estimation du temps au tour** :
  - elle est refaite avec la pointe, l'accélération, l'adhérence et le freinage de chaque catégorie (`js/15c-rules.js`) ;
  - en GT, stock-car et Grand Prix, elle tombe maintenant **à 3 à 7 %** du temps mesuré (avant : 18 à 22 % en GT) ;
  - en karting, une correction mesurée (×0,84) remplace l'erreur de 1,85 fois.
- **Ligne des stands trop courte** : l'éditeur dit **comment corriger** (allonger la ligne droite des stands), au lieu de refuser sans explication.
- **Codes de partage** :
  - j'ai refait le test sur 20 000 codes abîmés ;
  - les « codes abîmés acceptés » de l'audit étaient des modifications qui ne changeaient rien au circuit ;
  - aucun code abîmé n'a chargé un autre circuit.
  
  J'ai gardé le format `OVT2.` pour que les codes déjà partagés restent lisibles.
- **Sécurité** : un nom de circuit reçu par un code de partage est nettoyé des caractères `< > " &`. Il ne peut donc pas injecter de HTML dans la page.

---

## 7. L'interface

### 7.1 Téléphone

- **Onglets de la course rapide** : ils passent à la ligne sur petit écran. Aucun ne sort plus de l'écran, en français comme en anglais, à 844 × 390 comme à 640 × 360.
- **Menu pause** : toutes les cibles font au moins **44 px** au doigt (avant : 34 px).
- **Messages** : sur petit écran, ils passent en bas, entre le volant et les pédales. Ils ne recouvrent plus le classement ni la ligne de pénalité.
- **Texte « Medium oval · Stock car · 7 min »** : je l'ai mesuré à 640 × 360 et 844 × 390, en français et en anglais, sur les 4 onglets. Il n'est plus coupé.

### 7.2 PC et HUD

- **Vue cockpit** (`js/15zb-vehicules.js`) :
  - avant : le volant, les mains et la planche de bord existaient, mais ils étaient **sous le capot** de la carrosserie, donc invisibles ;
  - maintenant, l'habitacle est dessiné par-dessus l'image ;
  - on voit le volant qui tourne, les gants, les bras, la planche de bord et l'écran avec le rapport et la vitesse ;
  - vérifié en GT, stock-car, Grand Prix, karting et camion, et aussi en écran partagé pour le joueur 1.
- **Bandeau des qualifications** : il ne passe plus par-dessus le menu pause.
- **Message des stands** : il donne la bonne commande selon l'appareil.

### 7.3 Application installée — Mineur

- Un manifeste anglais (`manifest.en.webmanifest`) : le nom et la description de l'application sont en anglais quand le jeu est en anglais.
- La version hors ligne se calcule maintenant toute seule (8.3).

---

## 8. Sauvegarde, traductions, graphismes, son, code

### 8.1 Sauvegarde — Important

(`js/12-save.js`)

- À chaque lancement, une sauvegarde valide est d'abord **copiée en secours**.
- Une sauvegarde **abîmée** n'est plus effacée :
  - elle est gardée à part ;
  - la copie de secours est rechargée ;
  - un message le dit.
- Une sauvegarde d'une **ancienne version** est gardée à part, avec un message. Avant, elle était effacée sans rien dire.

### 8.2 Traductions — Moyen

- **80 clés en double** retirées de `js/00b-lang-en.js`. Il en reste 0, et 0 clé avec deux traductions différentes.
- **Titres de musique traduits**, avec les guillemets de la langue (`js/15u-ui3.js`). Avant : « Néon FM « Nuit à 300 » » en mode anglais.
- « Damier » est traduit (« Checkered »).
- Plusieurs nouveaux textes anglais pour les messages ajoutés par ces corrections.

### 8.3 Graphismes et performance — Moyen

- **Niveau le plus bas** :
  - les mécaniciens des stands ne sont plus dessinés au-delà de la dernière boîte occupée (`js/07-pit.js`) ;
  - au niveau 1, sur Super-ovale avec 30 voitures : **139 000 → 71 500 triangles** ;
  - c'est revenu au niveau de l'audit 4 (77 000).
- **Le niveau Auto remonte** :
  - après environ 1 minute fluide, il remonte d'un niveau (`js/15m-perf.js`) ;
  - il ne dépasse jamais le niveau trouvé par le test de performance ;
  - avant, il baissait mais ne remontait jamais.
- **Rétroviseur** :
  - la scène arrière est redessinée une image sur deux, sans recalculer les ombres (`js/09b-replay.js`) ;
  - avant, il redessinait toute la scène, ombres comprises, à chaque image.
- **Version hors ligne** :
  - un outil calcule la version du service worker à partir du contenu des fichiers ;
  - il vérifie aussi qu'aucun fichier ne manque.

  Avant chaque mise en ligne :

  ```bash
  node tools/sw-version.js
  ```

### 8.4 Son — Moyen

- La **voiture la plus proche** a son propre moteur (`js/14-sound.js`), avec :
  - l'**effet Doppler** : la note monte quand elle arrive et baisse quand elle s'éloigne ;
  - un **placement gauche/droite**.
- Avant, il n'y avait qu'un grondement pour tout le peloton.

### 8.5 Code — Mineur

- Code mort `if (0)` retiré (`js/15b-meta-ui.js`).
- Les commentaires de `js/01-config.js` sont remis à jour.

---

## 9. Ce que je n'ai pas corrigé, et pourquoi

| Problème | Pourquoi |
|---|---|
| **Le code en surcouches** (85 fonctions remplacées 178 fois) | Il faudrait réécrire une grande partie du jeu. Le risque de casser quelque chose est grand, et ça ne se voit pas en jouant. À faire à part, fichier par fichier, avec des tests. |
| **La trajectoire de l'IA** (corde, sortie large) | C'est un gros chantier. L'IA garde son couloir. Les autres corrections (appui, freinage par voiture, écart de rythme) suffisent déjà à faire compter le talent. |
| **79 `Math.random` hors de la graine de course** | Une même graine ne donne toujours pas deux fois la même course. Je l'ai vu moi-même en vérifiant. C'est gênant pour reproduire un bug, pas pour jouer. |
| **Super-ovale : encore beaucoup de drapeaux jaunes** | Voir 2.1 et 8. Les courses y sont très courtes (6-7 tours) : une seule neutralisation pèse lourd. |
| **Dépassement sous drapeau jaune et drapeau bleu : surveillés pour le joueur seulement** | L'IA ralentit déjà d'elle-même sous jaune et s'écarte pour laisser passer. La règle de « rendre la place » demande de suivre chaque paire de voitures : je l'ai laissée pour une prochaine fois. |
| **Boutons en `div`** (accessibilité) et 22 valeurs de `z-index` | Il faudrait reprendre toute l'interface. Pas de bug visible. |
| **Variables inutilisées, `catch` vides, 34 `!important`, 1,72 Mo de JavaScript non minifié** | Nettoyage sans effet pour le joueur. |
| **Zoom à deux doigts bloqué** | C'est voulu : en course, deux doigts servent à piloter. |
| **Tutoriel lancé en portrait** | Le message « Tourne ton téléphone » s'affiche déjà. Cas rare. |
| **Avertissement des virages pièges dans l'éditeur** | Il faudrait simuler l'IA pendant le dessin du circuit. |
| **« Parc des épaves » et « béton » en anglais** | Ce sont des noms internes : ils ne s'affichent jamais à l'écran. |
| **Protection des dégâts au départ réservée au joueur** | C'est une aide au joueur, réglable dans les options. L'IA a maintenant sa propre prudence au départ (2.4). |
| **Stock-car : de l'argent sans montée de division** | C'est un choix de jeu, pas un bug. |
| **Derby : temps de référence** | Pas recalé : la course de derby s'arrête au temps, pas au nombre de tours. |

---

## 10. Vérification finale

Après les dernières corrections (cercle d'adhérence, prudence après relance, temps de référence), j'ai refait **12 courses sensibles avec 2 graines**, sur l'ancienne version et sur la nouvelle. Ça fait 24 courses de chaque côté. Les courses : karting, Super-ovale en Indy et en stock-car, Tri-ovale, Grand Prix en ville et sur la Riviera, rallycross, monster, Legends, GT, stock-car et camion.

| Mesure (24 courses) | Avant | Après |
|---|---|---|
| Contacts entre voitures | 980 | **822** |
| Chocs contre un mur | 738 | **602** |
| Gros chocs | 271 | **221** |
| … au 1er tour | 51 | **22** |
| Neutralisations | 45 | **21** |
| Abandons | 10 | **7** |
| Courses qui ne se terminent pas | 2 | **0** |
| Lien talent / place (moyenne) | 0,14 | **0,22** |
| Erreurs JavaScript, valeurs cassées | 0 | **0** |

Temps sous drapeau jaune, même graine :

| Course | Avant | Après |
|---|---|---|
| Indy, Super-ovale | 71 % | **62 %** |
| Stock-car, Super-ovale | 74 % | **55 %** |
| Stock-car, Ovale moyen | 57 % | **25 %** |
| Camions, Ovale moyen | 45 % | **21 %** |
| Legends, Vieux bitume | 40 % | **17 %** |
| GT, Routier long | 32 % | **6 %** |
| Grand Prix, Riviera | 24 % | **0 %** |

**À surveiller :**

- **Super-ovale** : encore 55 à 62 % sous jaune dans certaines courses (voir 2.1).
- **Karting** : plus de contacts après le 1er tour (voir 3.3).
- **Abandons sur tout le balayage** : sur les 41 courses de la partie 1, les abandons passent de 13 à 22. Les voitures ont retrouvé leur vrai poids (3.1), donc les chocs abîment plus. Sur les 24 courses de la vérification finale, ils baissent au contraire (10 → 7). Les deux mesures se contredisent : c'est à surveiller.

---

## 11. Comment j'ai vérifié

- **Courses simulées** : navigateur sans affichage (Chromium + Playwright, rendu logiciel). La voiture du joueur est conduite par l'IA du jeu, avec les règles complètes. J'ai utilisé les mêmes circuits et la même graine qu'à l'audit 6.
- **Avant / après** : pour les cas douteux, j'ai fait rouler l'ancienne version (le commit de l'audit) et la nouvelle avec plusieurs graines. J'ai aussi testé des **variantes** pour trouver la cause d'un défaut (karting, 3.3).
- **Interface** : captures en français et en anglais, à 640 × 360 et 844 × 390 (onglets, menu pause, HUD, vue cockpit).
- **Code** : vérification de la syntaxe de tous les fichiers, 0 clé de traduction en double, manifestes valides, 0 erreur JavaScript pendant les courses.
