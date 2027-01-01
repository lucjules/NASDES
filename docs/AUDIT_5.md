# Cinquième audit : simulation, réalisme, stratégie et ponts

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Tu m'as demandé un audit **ultra complet** d'OVALIA. Tu voulais que je cherche par la simulation ce qui est illogique, pas assez amusant ou pas assez détaillé. Tu m'as aussi demandé d'ajouter ce qui manque :

- des **ponts**, pour qu'un circuit passe au-dessus de lui-même, y compris dans l'éditeur ;
- de **meilleurs paramètres de course** ;
- des **modifications plus précises aux stands** ;
- plus de **réalisme** : la stratégie, la qualité visuelle et les animations.

J'ai fait tourner le vrai jeu dans un navigateur sans affichage, accéléré et piloté par l'IA du jeu, comme pour l'audit 4 :

- **des courses complètes en mode Simulation**, règles complètes : Grand Prix, stock-car, GT, prototypes et monoplaces, de 7 tours à 50 tours, avant et après les corrections ;
- **des courses sur le nouveau circuit à pont** et sur des circuits en 8 dessinés dans l'éditeur (à plat, en relief, avec un croisement rasant) ;
- **40 circuits tirés au hasard dans l'éditeur** (dessin à main levée et ancien format en pièces), puis une course d'IA sur chaque circuit accepté ;
- **des captures d'écran** du pont, des arrêts aux stands et des menus, en français et en anglais.

---

## 1. Ce que la simulation a montré

### 1.1 Les arrêts ne dépendaient pas de la longueur de la course

**Le problème.** Un plein durait environ 5 minutes et un train de pneus environ 4 minutes, quelle que soit la course. Résultat :

| Course simulée (avant) | Tours | Arrêts | Voitures arrêtées au moins une fois |
|---|---|---|---|
| Grand Prix, 7 minutes | 7 | 29 pour 20 voitures | 19 sur 20 |
| Grand Prix, 50 tours | 50 | 22 dans les 7 premières minutes | 19 sur 20 |
| Stock-car, 67 tours | 67 | 22 dans les 6 premières minutes | 21 sur 22 |
| Monoplaces ovales, 47 tours | 47 | 29 dans les 6 premières minutes | 29 sur 30 |

- Une course de 7 minutes avait déjà un arrêt par voiture, et parfois deux.
- Une course de 50 tours en aurait eu 8 par voiture.
- La stratégie ne servait à rien : tout le monde rentrait au même moment, pour la même raison.

### 1.2 Les adversaires ne changeaient jamais leurs pneus usés

**Le problème.** L'IA ne rentrait que pour le carburant, les dégâts ou la pluie. Elle ne rentrait jamais pour ses pneus :

- à l'arrêt, beaucoup de voitures avaient des pneus **usés à 100 %**, avec 22 % d'adhérence en moins ;
- elles roulaient ainsi parfois plusieurs tours, sans réagir.

### 1.3 Autres choses illogiques

- **Tout le monde ravitaillait**, y compris en Grand Prix, en karting et dans les séries où c'est interdit.
- **La gomme des adversaires était tirée au hasard** à chaque arrêt : des tendres pour un dernier relais très long, des dures pour 3 tours.
- **Les tours de formation coûtaient autant de carburant qu'un tour de course.** Derrière la voiture de sécurité, avant un départ lancé, une stock-car brûlait près de 20 litres. Son premier « tour » mesuré faussait ensuite tous les calculs.
- **Le plein « automatique » pouvait être trop juste.** Il était calculé sur la consommation mesurée au tour précédent. Après un tour sous drapeau jaune, cette consommation était basse, et le plein ne suffisait plus pour finir.
- **Des arrêts pour rien.** L'IA décide de rentrer à l'entrée des stands, en fin de tour, mais elle comptait le tour en cours comme un tour entier. Des voitures rentraient donc à l'avant-dernier tour avec assez de carburant pour finir. Les écuries « tôt » rentraient aussi dès qu'il leur restait 2,2 tours de carburant, souvent avant qu'un plein suffise pour finir : il leur fallait ensuite un second arrêt.
- **Le plan d'arrêt du joueur était pauvre** : la gomme, « plein / ½ / rien » et un cran d'appui ou de pression. Impossible de ne changer que deux pneus, de ne pas réparer ou de mettre 30 litres.
- **Le bandeau de l'arrêt affichait « Réparation »** même quand l'équipe ne changeait que les pneus.
- **L'équipe des stands était faite de boîtes qui sautillaient** pendant l'arrêt : pas de cric, pas de roue, pas de tuyau.
- **Un circuit ne pouvait pas passer au-dessus de lui-même.** Le seul croisement possible était le « 8 » à plat. L'éditeur refusait tout tracé qui se croise.

---

## 2. Les ponts

### 2.1 Un circuit qui passe au-dessus de lui-même

![Le pont du Saut-de-Mouton : vue extérieure, dessous, approche, et un 8 dessiné dans l'éditeur](audit-5/pont.jpg)

**Nouveau circuit : Saut-de-Mouton** (`js/05l-ponts.js`). C'est un circuit routier en collines, en forme de 8. Une branche monte sur un pont à 8 m, l'autre passe dessous.

- **Le tablier** est plat sur toute la largeur où les deux routes se croisent, puis les rampes descendent en douceur (courbe en cosinus sur 125 m).
- **La structure** : garde-corps des deux côtés, poutres et dessous du tablier, culées en béton avec joints et chaperon, mur de soutènement avec un bandeau bleu et une bande blanche.
- **L'ombre du tablier** tombe sur la route du dessous.
- **Le décor suit le pont.** Les bordures, l'herbe, les protections, les pneus et la paille montent avec la route du dessus. Sous le pont, l'herbe devient du béton et rien n'est posé (pas d'arbre, pas de tribune, pas de mât d'éclairage dans le tablier).
- **Les voitures roulent dessus pour de vrai** : la hauteur du sol, la pente (la gravité joue dans les rampes), les chocs et le replay savent sur quelle branche est chaque voiture.

Il est ajouté aux catégories GT, Grand Prix, prototypes, hypercars et stock-car, avec un Grand Prix du Saut-de-Mouton en 6 tours.

**Vérifié** : courses d'IA en GT, stock-car et Grand Prix. Les voitures du dessus restent à 8 m, celles du dessous près de 0 m. Aucun saut de hauteur, aucune voiture bloquée, aucune ne passe d'une branche à l'autre.

### 2.2 Les ponts dans l'éditeur

Avant, l'éditeur refusait tout tracé qui se croise. Maintenant (`js/15ze-editor2.js`) :

- **un tracé en 8 est accepté** : le croisement devient un pont ;
- **la branche la plus loin des stands passe dessus**, pour que la ligne droite des stands reste à plat ;
- l'éditeur vérifie que le pont est possible :
  - **un seul croisement** ;
  - un angle d'**au moins 30°** ;
  - assez de place pour les rampes (70 m au moins de chaque côté) ;
  - aucune autre partie de la piste trop près ;
- quand ce n'est pas possible, un message clair dit pourquoi. Par exemple : « Le tracé fait plusieurs boucles : un seul croisement (avec un pont) est possible. Défais une boucle. »
- un message prévient : « Croisement à 52° : un pont est construit, la branche la plus loin des stands passe dessus » ;
- sur la carte de l'éditeur, la branche du dessus est **dessinée en béton**, avec le mot **PONT**.

Le plat du tablier s'allonge pour les croisements en biais. Un croisement à 37° a un tablier plus long qu'un croisement à angle droit, pour que les deux routes passent entièrement l'une sous l'autre.

**Vérifié** : 8 dessinés à plat, en relief et avec un croisement rasant, puis une course d'IA sur chacun. Sur 40 circuits tirés au hasard : 25 acceptés et courus sans sortie bloquante, 15 refusés pour une vraie raison (ligne des stands trop courte, tracé qui se touche), **0 erreur**.

---

## 3. Une stratégie réaliste

Tout est dans `js/15zj-strategie.js`.

### 3.1 Les pneus et le plein durent selon la longueur de la course

Le jeu découpe la course en **relais** selon sa durée :

| Durée de la course | Relais | Arrêts prévus |
|---|---|---|
| jusqu'à 7 minutes | 1 | aucun (sauf dégâts, pluie, règles) |
| de 7 à 20 minutes | 2 | 1 |
| de 20 à 40 minutes | 3 | 2 |
| au-delà | 1 relais pour 13 minutes environ | … |

L'usure et la consommation sont réglées pour qu'un train de pneus Medium arrive à environ 65 % d'usure à la fin de son relais, et qu'un plein tienne un relais.

**Calibrage au 2e tour.** Une estimation ne suffit pas : selon la catégorie et le circuit, les pneus s'usent jusqu'à 2 fois plus vite (un Grand Prix sur circuit routier use bien plus qu'un stock-car sur ovale). Le jeu mesure donc l'usure et la consommation réelles sur un tour de course de chaque voiture (sans arrêt ni drapeau jaune). Puis il ajuste les deux pour que ce qui reste couvre la fin de la course :

- pour le carburant : ce qu'il y a dans le réservoir, plus les pleins prévus ;
- pour les pneus : l'usure du train monté, plus les trains prévus.

Le calcul tient compte du départ, qui consomme beaucoup (près de 20 litres au premier tour en stock-car). Ça marche aussi sur les circuits de l'éditeur.

Le rythme de course est mesuré lui aussi au vert, d'après la vitesse des voitures. Au début, j'utilisais le meilleur tour. Mais quand les premiers tours se couraient sous drapeau jaune, ce « meilleur tour » durait 60 secondes au lieu de 36. Tout le calcul était alors faussé : les voitures finissaient avec 45 litres de trop.

La consommation est réglée pour que **chaque relais tienne dans un plein**, avec une marge et une fenêtre d'arrêt d'un tour et demi. Au début, je visais seulement une marge sur toute la course. Mais en GT, un relais demandait alors un plein entier : le moindre écart de consommation coûtait un arrêt de plus, et dans une course, 3 voitures sont tombées en panne sèche dans le dernier tour.

Dans les options de course rapide, **Usure et carburant** propose :

- **Réalistes** (par défaut) : ce qui est décrit ci-dessus ;
- **Accélérés** : l'ancien rythme, beaucoup d'arrêts même en course courte ;
- **Désactivés** : ni usure ni consommation.

### 3.2 Pas de ravitaillement là où c'est interdit

On ne ravitaille plus en Grand Prix, en karting, ni dans les séries qui l'interdisent. Le ravitaillement reste en stock-car, camions, monoplaces ovales, GT, prototypes et hypercars.

- Sans ravitaillement, toutes les voitures partent avec **de quoi finir**, avec environ 12 % de marge pour les drapeaux jaunes et la prolongation.
- La ligne « Carburant » du plan d'arrêt le dit : « Pas de ravitaillement dans cette catégorie : on part avec de quoi finir ».

### 3.3 Économie de carburant

Les tours de formation et le lancement derrière la voiture de sécurité consomment maintenant environ 30 % d'un tour de course, et un tour sous drapeau jaune environ 55 %. Les neutralisations allongent donc vraiment un relais, comme en vrai.

Quand il ne reste plus assez de carburant pour finir, la voiture **lève le pied avant les freinages** :

- les adversaires consomment environ 28 % de moins et perdent un peu de vitesse ;
- toi, tu es prévenu : « Carburant juste : lève le pied avant les freinages pour finir ».

Avec ravitaillement, l'IA économise seulement dans les derniers tours, pour éviter un arrêt de plus.

Personne n'économise avant le calibrage. L'estimation de départ est prudente : en Grand Prix, sans ravitaillement, des voitures levaient le pied dès le 2e tour alors qu'elles avaient assez de carburant. Et comme une voiture qui économise ne compte pas dans la mesure, le calibrage ne s'est jamais fait dans une course de 7 tours.

### 3.4 Les adversaires ont une vraie stratégie

- **Ils rentrent pour leurs pneus et leur carburant, avec le moins d'arrêts possible.** Chaque voiture suit son usure et sa consommation par tour. Elle compte les arrêts qu'il lui faut encore d'ici l'arrivée. Pour les pneus, la limite est la même pour tout le monde : 86 % d'usure, car au-delà, la perte d'adhérence coûte plus cher qu'un arrêt.
- **La fenêtre d'arrêt.** Elle s'ouvre quand s'arrêter maintenant n'ajoute plus d'arrêt. Elle se ferme quand les pneus ou le carburant ne tiendraient pas un tour de plus. Dans cette fenêtre, la stratégie de l'écurie choisit seulement le moment :
  - « tôt » rentre dès l'ouverture (l'*undercut*) ;
  - « 2 pneus » rentre un peu avant le milieu ;
  - « normale » rentre au milieu ;
  - « économe » et « tard » rentrent vers la fin (l'*overcut*).

  Avant, chaque stratégie avait sa propre limite d'usure. Une écurie « tôt » comptait donc un arrêt de plus que les autres, et rentrait 3 fois dans une course prévue à 1 arrêt.
- **Ils comptent juste.** La décision se prend à l'entrée des stands, en fin de tour. Le jeu compte maintenant la distance qui reste vraiment, à partir de la position de la voiture. Avant, il comptait le tour en cours comme un tour entier. Des voitures rentraient donc pour rien à l'avant-dernier tour, avec assez de carburant pour finir. L'usure de chaque voiture est aussi bornée autour de celle du plateau, et les tours sous drapeau jaune ne comptent plus dans sa mesure (on y use peu). En prototypes, une voiture mesurée sur un seul tour très chaud croyait user 45 % de plus que les autres, et rentrait dès le 3e tour. D'autres, mesurées sur des tours neutralisés, croyaient user moins, montaient des Tendres et devaient rentrer une seconde fois.
- **Un arrêt « 2 pneus » seulement s'il tient.** L'écurie « 2 pneus » change deux pneus seulement si le train à moitié neuf tiendra jusqu'au prochain arrêt nécessaire. Sinon, elle en change quatre. Avant, elle gagnait 2 secondes à l'arrêt puis devait rentrer encore une fois.
- **Ils profitent des drapeaux jaunes.** Sous neutralisation, un arrêt coûte peu de temps. Une voiture dans sa fenêtre rentre à ce moment-là. Une voiture hors de sa fenêtre reste en piste, car cet arrêt en ajouterait un autre plus tard.
- **Ils choisissent leur gomme.** À l'arrêt, l'équipe monte la gomme la plus tendre qui tiendra jusqu'au prochain arrêt nécessaire, d'après l'usure mesurée de la voiture. Les écuries prudentes gardent plus de marge : une écurie « économe » finit souvent en Dures, une écurie « tôt » prend des Tendres pour un dernier relais court. Après un arrêt imprévu dès les premiers tours (dégâts, crevaison), l'équipe monte des Dures si elles permettent d'aller au bout sans autre arrêt. Un arrêt « 2 pneus » garde la même gomme. En Grand Prix, on change toujours les 4 pneus.
- **La règle des deux gommes du Grand Prix** est respectée sans hasard. Quand elle oblige à changer de gomme, l'équipe choisit la meilleure des gommes permises. Avant, la gomme était tirée au hasard : une voiture pouvait repartir en Tendres pour 12 tours, puis devoir rentrer encore.
- **Course du manager** (carrière) : quand l'IA conduit ta voiture, ton équipe choisit la gomme comme les autres, règle des deux gommes comprise. Avant, en Grand Prix, la voiture repartait avec la gomme déjà utilisée : la règle n'était jamais remplie, et elle rentrait tous les 3 tours (5 arrêts en 20 tours, contre 1 maintenant).
- **Leur gomme de départ** suit la longueur de leur premier relais.
- **Le plein automatique** est calculé sur la consommation en course, avec un tour de marge. Un tour neutralisé ne fausse plus le calcul.

### 3.5 Résultats

J'ai fait courir l'IA du jeu sur 5 courses types, avec les règles complètes, en lisant la raison de chaque arrêt. La première version de cette stratégie faisait encore beaucoup trop d'arrêts. Chaque défaut trouvé est corrigé (voir 3.1 à 3.4), puis j'ai refait toutes les courses avec la version finale.

| Course simulée | Arrêts prévus | Première version | Version finale |
|---|---|---|---|
| Stock-car, ovale moyen, 13 tours (8 min) | 1 | 47 arrêts pour 22 voitures, 9 voitures à 3 arrêts | 28 arrêts : 16 voitures à 1 arrêt ; les 6 autres étaient d'abord rentrées pour des dégâts dans les 5 premiers tours |
| GT, circuit routier long, 10 tours (12 min) | 1 | 32 arrêts, 11 voitures à 2 arrêts ; une autre fois, 3 pannes sèches | 26 arrêts : 18 voitures à 1 arrêt, 4 à 2 après une crevaison ou des dégâts, aucune panne sèche |
| Prototypes, Sarthe, 10 tours (20 min) | 1 | 38 arrêts, 14 voitures à 2 arrêts | 26 arrêts : 19 voitures sur 22 à 1 arrêt ; les 3 autres après une crevaison ou un moteur qui chauffe |
| Grand Prix, 20 tours (18 min), sans ravitaillement | 1 | 56 arrêts, jusqu'à 6 pour une voiture | 22 arrêts : 13 voitures à 1 arrêt, 3 abandons ; les arrêts en plus suivent tous une crevaison |
| Grand Prix, 7 tours, arrêt obligatoire | 1 (obligatoire) | 27 arrêts, 7 voitures à 2 arrêts | 24 arrêts : les 19 adversaires font leur arrêt, aucune pénalité ; les 4 arrêts en plus suivent une crevaison |

Dans la version finale :

- **Plus aucun arrêt sans raison.** Chaque arrêt en plus du nombre prévu suit un incident : crevaison, dégâts, moteur qui chauffe.
- **Les arrêts tombent dans la fenêtre**, à des tours différents selon la stratégie. En GT, par exemple, les arrêts prévus se font entre le 5e et le 6e tour.
- **Sous drapeau jaune, les voitures dans leur fenêtre rentrent ensemble.** En stock-car, un drapeau jaune au 6e tour, en plein dans la fenêtre, fait rentrer 17 voitures au même tour, comme en vrai.
- **L'arrêt obligatoire est étalé.** En Grand Prix, les adversaires le font chacun à leur tour, entre le 3e et le 5e tour. Une voiture qui a crevé au 1er tour a déjà changé ses pneus : son arrêt compte.
- **Personne ne tombe en panne sèche.** À l'arrivée, il reste 9 à 17 litres dans les réservoirs.
- **Les pneus restent sous la limite.** À l'arrivée, ils sont usés à 54–70 % en moyenne, jamais plus de 84 %.
- **Les gommes ont un sens.** En Grand Prix de 20 tours, la plupart finissent en Dures, car le dernier relais est long. Avec l'arrêt obligatoire dans une course de 7 tours, presque tous finissent en Tendres, car le dernier relais est court.

---

## 4. Des arrêts aux stands plus précis

![Le plan du prochain arrêt, dans la pause](audit-5/plan-arret.png)

Le **plan du prochain arrêt** (dans la pause) propose maintenant :

| Ligne | Choix |
|---|---|
| Pneus | 4 neufs · 2 neufs · Aucun |
| Gommes | Tendres · Medium · Dures · Pluie (avec 4 pneus neufs) |
| Carburant | Auto · Plein · − / + litres (5 L par 5 L) · Aucun |
| Réparations | Complètes · Rapides · Aucune |
| Appui | −2 à +2 |
| Pression | −2 à +2 |

En bas, une ligne estime **la durée de l'arrêt**, les litres ajoutés et, en carrière, **le coût**.

- **2 pneus neufs** : l'arrêt dure environ 60 % d'un arrêt 4 pneus. L'usure des pneus est divisée par deux et la gomme ne change pas. C'est le classique « arrêt 2 pneus » des ovales.
- **Aucun pneu** : l'arrêt le plus court. Avec une crevaison, l'équipe change quand même deux pneus.
- **Réparations rapides** : 60 % des dégâts réparés, en 35 % du temps.
- **Aucune réparation** : la carrosserie reste comme elle est.
- **En carrière, le coût suit le plan** : 2 pneus coûtent la moitié de 4, et une réparation rapide coûte moins cher.
- **Le carburant au litre** : par exemple « +30 L ». Le plein se fait en même temps que les pneus.

Le **bandeau pendant ton arrêt** dit ce que fait l'équipe : « Arrêt 2,4 s · 4 pneus · +30 L · réparations », au lieu de « Réparation » à chaque fois.

**Arrêt obligatoire** (option de course rapide) : chaque voiture doit faire au moins un arrêt avec changement de pneus. Sinon, elle reçoit un tour de pénalité au début du dernier tour. Les adversaires font leur arrêt chacun à un tour différent. La ligne d'estimation te rappelle « arrêt obligatoire à faire ».

---

## 5. De meilleurs paramètres de course

![Les nouvelles options avancées de la course rapide](audit-5/options-course.png)

Dans **Course rapide › Options avancées**, quatre nouvelles lignes (sauvegardées comme les autres) :

- **Usure et carburant** : Réalistes, Accélérés, Désactivés (voir 3.1).
- **Gommes au départ** : Auto (les mieux adaptées à la longueur du premier relais), Tendres, Medium, Dures.
- **Départ** : selon la catégorie, arrêté (feux, voitures arrêtées sur la grille), lancé (derrière la voiture de sécurité).
- **Combativité des adversaires** : normale, calme (ils laissent de la place et prennent moins de risques), agressive (ils attaquent, ferment la porte et se touchent plus).
- **Arrêt obligatoire** : non ou oui (voir 4).

---

## 6. Visuel et animations : une vraie équipe aux stands

![L'équipe des stands : prête quand la voiture arrive, au début de l'arrêt, pendant le changement de roues, au départ](audit-5/equipe-stands.jpg)

L'équipe des stands est refaite (`js/07-pit.js`).

- **Des silhouettes articulées** : jambes, bras, buste et casque. Les combinaisons ont la couleur de ta voiture.
- **L'équipe t'attend.** Quand la voiture arrive dans la voie des stands, les mécaniciens attendent au muret. Le porteur du panneau tend un panneau rouge au-dessus de ta boîte, et le cric avant est prêt devant.
- **Elle saute vers la voiture** quand tu t'arrêtes. Ils courent, jambes et bras en opposition.
- **Cric avant et arrière.** Le levier se baisse et **la voiture se soulève** de quelques centimètres. Elle redescend quand les roues sont posées.
- **Les changeurs travaillent à genoux.** Ils dévissent au pistolet, sortent la vieille roue, la couchent derrière eux, posent la neuve et revissent. Ils ne changent que les pneus prévus : 4, 2 (côté muret) ou aucun. En karting, deux mécaniciens font les deux côtés l'un après l'autre.
- **Le ravitailleur** branche son tuyau, qui descend de la potence du muret, et reste branché le temps du plein. Sans ravitaillement, il nettoie la calandre à la place.
- **Les réparations** : s'il reste des dégâts après les pneus, un mécanicien s'occupe de l'avant ou de l'arrière de la carrosserie.
- **Le départ** : le panneau se lève et passe du rouge au vert. Les mécaniciens côté voie s'écartent le long de la voiture pour libérer la sortie.

Le nombre de mécaniciens dépend des stands : 2 en karting, 4 sur un petit ovale, 6 sur un ovale, 8 aux garages permanents. Tout est dessiné en une poignée d'objets « instanciés », donc ça ne coûte presque rien à l'affichage.

---

## 7. Ce que j'ai vérifié

Tout a été testé dans le vrai jeu, dans Chromium sans affichage (rendu logiciel), comme pour l'audit 4.

- **Le pont** : une course d'IA complète sur Saut-de-Mouton. J'ai compté 110 passages sur le pont et 99 dessous. Aucune voiture n'a été placée au mauvais niveau, et il n'y a eu aucune erreur.
- **Les 8 de l'éditeur** : des 8 à plat, en relief et avec un croisement rasant deviennent des ponts, et l'IA y fait des tours complets.
- **L'éditeur au hasard** : 40 circuits tirés au hasard, dessinés à main levée ou dans l'ancien format en pièces. 25 ont été acceptés, 15 refusés avec un message clair, et il n'y a eu aucune erreur. L'IA a ensuite couru sur chaque circuit accepté.
- **La stratégie** : les courses de la partie 3.5, en lisant pour chaque arrêt sa raison (pneus, carburant, dégâts, crevaison, drapeau jaune, arrêt obligatoire), l'usure et le carburant de la voiture.
- **Les options de course** :
  - le départ arrêté ou lancé remplace bien celui de la catégorie ;
  - la combativité moyenne des adversaires passe de 0,55 (normale) à 0,26 (calme) et 0,79 (agressive) ;
  - la gomme de départ choisie est bien montée ;
  - avec « Désactivés », il n'y a plus ni usure ni consommation.
- **Le plan d'arrêt** : toutes les lignes en français et en anglais. Il ne manque aucune traduction. La durée et le coût estimés viennent du même calcul que ceux de l'arrêt réel. Seul le changement de pilote des courses en relais s'y ajoute.
- **L'équipe des stands** : des images fixes à différents moments de l'arrêt, sur les garages, un ovale et le karting. Les images sont dans `docs/audit-5/`.
- **Le code** : tous les fichiers passent la vérification de syntaxe. Le jeu démarre sans erreur, et le service hors ligne connaît le nouveau fichier.

## 8. Ce qui reste à voir

- **À la main** : la sensation des rampes du pont et de l'économie de carburant, sur de vrais appareils.
- **L'équilibre** de la stratégie avec de vrais joueurs (mesuré ici seulement avec l'IA du jeu).
- **Les carrières** : l'usure et la consommation « Réalistes » s'appliquent aussi en carrière. Les durées de course de carrière n'ont pas changé, donc le nombre d'arrêts y baisse surtout dans les courses courtes.
- **Les incidents du 1er tour** : en Grand Prix surtout, l'IA crève ou s'abîme souvent dès le départ (4 crevaisons au 1er tour dans une course de 20 voitures). Ce sont maintenant les seuls arrêts « en trop », mais c'est le comportement de l'IA au départ, pas la stratégie : à revoir dans un prochain audit. De même, en prototypes, un moteur peut chauffer dès le 1er tour dans le peloton, et la voiture rentre nettoyer sa calandre.
- **Les animations** ont été vérifiées sur des images fixes, à différents instants de l'arrêt. Elles n'ont pas été vérifiées en vidéo à 60 images par seconde.
