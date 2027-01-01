# Sixième audit : tout ce qui ne va pas (analyse seule, sans correction)

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Tu m'as dit que tu étais déçu de l'audit 5, parce que je n'avais regardé que ce dont tu m'avais parlé, et un peu autour. Tu m'as demandé cette fois **un audit de TOUT**, très détaillé, et **seulement une analyse : aucune correction**.

Donc, dans ce rapport :

- **je n'ai modifié aucune ligne du jeu**. Le seul changement de ce commit est ce fichier, plus une ligne dans le README ;
- j'ai regardé **tout le jeu** : les courses de toutes les catégories sur tous leurs circuits, la conduite et la physique, l'IA, les règles, la stratégie, la carrière et l'argent, les modes (écran partagé, école, replay), l'éditeur, l'interface sur PC et téléphone en français et en anglais, les traductions, la sauvegarde, les graphismes, le son, la mémoire et le code ;
- chaque problème a **une gravité** et **une preuve** : un chiffre mesuré, une capture ou l'endroit du code (`fichier:ligne`).

Gravités :

| Gravité | Ce que ça veut dire |
|---|---|
| **Grave** | Fausse le jeu, casse un mode ou fait perdre des données. |
| **Important** | Se voit souvent, gêne vraiment ou est injuste. |
| **Moyen** | Se voit parfois, ou gêne un peu. |
| **Mineur** | Détail ou finition. |

---

## 1. Les 15 problèmes les plus graves

| # | Problème | Gravité | Section |
|---|---|---|---|
| 1 | **Les adversaires perdent du poids à chaque course.** Leur masse n'est jamais remise à zéro : après une course de karting, les stock-cars adverses pèsent 700 kg contre 1 500 kg pour toi. Dans les contacts, tu les pousses comme des jouets. | Grave | 3.1 |
| 2 | **Les drapeaux jaunes mangent la course.** En stock-car, camion, rétro et Indy, de 41 % à 80 % du temps de course se passe derrière la voiture de sécurité. | Grave | 2.1 |
| 3 | **Le talent ne compte presque pas.** Le lien entre le niveau d'un pilote IA et sa place à l'arrivée est très faible (0,17 sur 1). En Grand Prix, 12 courses sur 15 finissent avec moins de 0,5 s entre le 1er et le 2e. | Grave | 2.3 |
| 4 | **Le résultat dépend surtout de la catégorie.** La même IA, au volant de ta voiture et partie dernière, gagne 10 courses sur 14 en prototypes, mais 0 sur 56 en stock-car, camion, rétro et Grand Prix. | Important | 2.4 |
| 5 | **Le freinage ignore la pluie, la glace et l'herbe.** Sous la pluie, tu perds 25 % d'adhérence en virage, mais tu freines exactement aussi fort qu'au sec. | Grave | 3.2 |
| 6 | **En écran partagé, les joueurs 2 à 4 ne peuvent pas s'arrêter aux stands.** Dans une course longue, la panne sèche est certaine. | Grave | 5.1 |
| 7 | **L'IA n'est jamais pénalisée.** Limites de piste, contact, drapeau jaune, drapeau bleu : seul le joueur est puni. Sur 201 courses, l'IA a reçu 0 pénalité. | Important | 2.8 |
| 8 | **La sauvegarde n'a aucune copie de secours.** Une sauvegarde abîmée est effacée à la première écriture. Une ancienne version est effacée sans aucun message. | Important | 8 |
| 9 | **Recharger la page pendant une course de carrière** permet de la refaire (triche possible), mais l'argent dépensé aux stands reste dépensé. | Important | 4.2 |
| 10 | **La touche Entrée relance la course rapide en cours, sans confirmation.** Un appui par erreur, et ta course est perdue. | Important | 5.4 |
| 11 | **Il n'y a ni cercle d'adhérence, ni appui aérodynamique, ni effet du dévers.** Une monoplace tient 3,8 g en virage à 80 km/h comme à 340 km/h. | Important | 3.3 à 3.5 |
| 12 | **Le premier tour est un carnage.** Il concentre 30 % des chocs pour 11 % des tours roulés. | Important | 2.5 |
| 13 | **9 courses sur 201 ne se terminent jamais**, parce que la voiture du joueur (pilotée par l'IA) reste coincée et que la course attend le joueur. En derby sur Pelouse, le bouchon est permanent. | Important | 2.6, 2.7 |
| 14 | **Le code est un empilement de surcouches.** 85 fonctions du jeu sont remplacées 178 fois ; `startRace` est enveloppée dans 18 fichiers. | Important | 12 |
| 15 | **Le niveau graphique le plus bas n'est plus léger** : 139 000 triangles, contre 77 000 à l'audit 4. | Moyen | 10.1 |

---

## 2. Les courses

J'ai fait rouler **201 courses complètes** : toutes les catégories sur tous leurs circuits, règles complètes, avec la voiture du joueur pilotée par l'IA du jeu. Hors derby, cela fait 195 courses, 3 828 départs de voiture et 1 748 tours.

Bon point : **0 erreur JavaScript** et **0 valeur cassée (NaN)** sur les 201 courses.

### 2.1 Les drapeaux jaunes prennent la moitié de la course — Grave

J'ai mesuré la part du temps de course passée sous drapeau jaune, derrière la voiture de sécurité :

| Course | Temps sous jaune | Détail |
|---|---|---|
| Stock-car, Ovale court | **56 %** | 6 neutralisations en 18 tours ; 9,3 min au lieu des 5,4 min annoncées |
| Stock-car, Ovale moyen | **58 %** | 5 neutralisations en 10 tours ; 9,9 min au lieu de 6,2 min |
| Stock-car, Super-ovale | **56 %** | 4 neutralisations en 6 tours |
| Stock-car, Roval | **59 %** | 5 neutralisations en 9 tours |
| Stock-car, Tri-ovale | **53 %** | 4 neutralisations en 9 tours |
| Camions, Ovale moyen | **41 %** | 4 neutralisations |
| Indy, Super-ovale | **80 %** | 6 neutralisations en 7 tours ; 12,9 min au lieu de 6,1 min |
| Rétro, Ovale moyen | **64 %** | 8 neutralisations en 15 tours ; 14,8 min |
| Late models, Ovale court | 29 % | 3 neutralisations |
| GT, Routier long | 9 % | 1 neutralisation |
| Grand Prix, Routier | 0 % | — |

Moyenne du balayage : 2,2 neutralisations par course en stock-car, 2,6 en camions et en rétro, 2,0 en modifieds et 1,1 en Indy, même dans des courses de 6 à 10 tours.

**Pourquoi :**
- Chaque accident déclenche une neutralisation (`js/15-game.js:442`).
- En stock-car, camions et rétro, la règle des **manches** ajoute 2 neutralisations à 25 % et 50 % de la course. Elle s'applique dès 8 tours (`js/15c-rules.js:100-117`).
- Dans une vraie course NASCAR de 400 tours, une neutralisation dure 4 à 6 tours, soit environ 1 % de la course. Ici, sur 10 tours, elle en mange la moitié.

**Effet :** tu passes plus de temps à rouler au pas qu'à faire la course, et la durée annoncée est fausse.

### 2.2 La durée annoncée est fausse — Important

- Sur 192 courses finies, la durée réelle vaut en médiane **1,17 fois** la durée annoncée, et jusqu'à **1,96 fois**.
- **51 courses** durent plus de 1,3 fois la durée annoncée.
- Causes : les neutralisations (2.1), la grille, et le **départ lancé**. Grille plus tour de formation prennent environ **70 s**, même pour une course annoncée à 5 min.

### 2.3 Le talent ne compte presque pas — Grave

- **Niveau du pilote IA contre place à l'arrivée** : la corrélation médiane (Spearman) vaut **0,17**, sur une échelle de 0 à 1. Seules **18 courses sur 191** dépassent 0,5. Un très bon pilote IA finit donc à peu près n'importe où.
- **Place sur la grille contre place à l'arrivée** : 0,17 aussi.
- **Grand Prix** : l'écart entre le 1er et le 2e à l'arrivée vaut **0,04 s** en médiane, et **12 courses sur 15** finissent avec moins de 0,5 s d'écart. En vraie F1, une victoire se joue le plus souvent à plusieurs secondes.
- **Capture d'écran en Grand Prix** : après un tour complet, le 17e est à **1,0 s** du leader. Les 20 monoplaces roulent collées comme un train. En vrai, le peloton est déjà étalé sur 15 à 25 s après un tour.
- Sur toutes les catégories, l'écart entre le premier et le dernier à l'arrivée ne représente que **12,5 %** de la durée de course, en médiane.

**Pourquoi :**
- En course rapide, **tout le monde a la même voiture** (réglage « égal », annoncé dans une note de `js/15b-meta-ui.js:96`).
- L'IA ne suit **pas de trajectoire**. Elle roule dans un couloir fixe avec une ondulation en sinus (voir 3.7), si bien que les bons pilotes ne peuvent pas aller plus vite que les autres en virage.
- L'aspiration recolle tout le monde.

### 2.4 Le même pilote gagne tout dans une catégorie et rien dans une autre — Important

La voiture du joueur, pilotée par l'IA et partie en fond de grille (place médiane 21), a gagné :

| Catégorie | Victoires | Podiums |
|---|---|---|
| Prototypes | **10 / 14** | 12 |
| Karting | 5 / 7 | 7 |
| Midgets | 5 / 6 | 5 |
| Formule électrique | 5 / 7 | 5 |
| GT | 7 / 19 | 10 |
| Indy | 5 / 13 | 5 |
| Stock-car | **0 / 20** | 0 |
| Camions | 0 / 12 | 0 |
| Rétro | 0 / 9 | 0 |
| Grand Prix | **0 / 15** | 1 |

**Pourquoi :**
- **Rattrapage caché en course rapide** : quand tu es derrière, ta voiture gagne jusqu'à **+2,5 % de vitesse de pointe et d'accélération** (`js/15i-quick.js:21-31`). C'est énorme quand toutes les voitures sont identiques, et ce n'est dit nulle part en course, seulement dans une note.
- **En prototypes**, ta voiture est dans la classe la plus rapide (vitesse max 89,4 m/s, contre 85,6 en moyenne pour les IA, de 80,5 à 89,4), mais tu pars derrière les voitures plus lentes.
- **Sur ovale et en Grand Prix**, le train de voitures (2.3) empêche de remonter, même avec le rattrapage.

**Effet :** la difficulté ne dépend pas de ton niveau mais de la catégorie choisie.

**Attention :** dans mon balayage, les courses s'enchaînaient dans la même page. Le défaut de masse (3.1) a donc pu jouer aussi : selon la course précédente, ta voiture était parfois plus lourde que les autres.

### 2.5 Le premier tour est un carnage — Important

Hors derby :

| Mesure | Total | Au 1er tour |
|---|---|---|
| Contacts entre voitures | 10 476 | — |
| Chocs contre un mur | 6 335 | — |
| Gros chocs (10 m/s ou plus) | 1 730 | 383 |
| Crevaisons | 186 | 32 |
| Abandons | 40 | — |

- Le **1er tour** porte environ **30 % des chocs** alors qu'il ne représente que **11 % des tours** roulés.
- **257 voitures** ont plus de 5 % de dégâts à la fin du 1er tour, et **113** en ont plus de 20 %.
- **216 arrêts aux stands** ont lieu dans les tours 1 et 2.
- Causes des abandons : dégâts à 100 % (28), choc (6), débris (5), autre (16).
- **Protection du départ réservée au joueur** : selon l'aide choisie, tes dégâts sont réduits de 50 % pendant 6 s ou de 75 % pendant 10 s après le départ. Les adversaires n'ont pas cette protection (`js/01-config.js:28`, `js/15-game.js:367`). Gravité : Mineur, car c'est voulu, mais c'est caché.

### 2.6 Sorties de piste, demi-tours, voitures coincées — Important

Hors derby :

- **1 576 sorties de piste.**
- **401 épisodes à contresens**, soit 604 s au total à rouler dans le mauvais sens.
- **53 voitures coincées.**

Circuits où l'IA sort le plus (sorties par voiture et par course) :

| Circuit | Sorties |
|---|---|
| Glace | **8** |
| Drift | 3 |
| Forêt | 2,75 |
| Rallycross 1 | 2,54 |
| Riviera | 2,53 |
| Viaduc | 2,0 |
| Ring | 1,64 |

Sur ces circuits, l'IA ne sait pas tenir la piste. C'est le même défaut qu'aux audits 4 et 5 : il n'est toujours pas réglé.

### 2.7 Des courses qui ne finissent jamais — Important

**9 courses sur 201** n'étaient pas finies après 14 minutes simulées :

- Sprint sur Terre longue
- Stock-car à la Montagne
- Rétro à la Briqueterie
- Hyper au Col, en Forêt et au Viaduc
- Sprint sur Ovale de nuit
- Indy sur l'Ovale moyen
- Grand Prix au Vallon

À chaque fois, c'est la voiture du joueur, pilotée par l'IA, qui n'arrivait pas au bout : demi-tours, voiture coincée ou sortie. La course ne se termine que quand le joueur passe la ligne ou abandonne (`js/15-game.js:1138`, `js/15-game.js:1171`), donc elle attend sans fin.

Au Vallon (Grand Prix), j'ai compté **76 demi-tours**, 21 blocages et 5 sorties dans la même course. Relancée seule, la même course a fini avec 2 épisodes seulement : le problème est **aléatoire**.

Pour un humain, ça veut dire qu'il n'y a **aucune limite de temps**. Si tu restes bloqué, les autres attendent après l'arrivée et la course ne se ferme pas d'elle-même.

**Derby :**
- **Pelouse** (piste de 10 m de large) : bouchon permanent vers s ≈ 100 m. Des voitures restent arrêtées plus de **110 s**. Le meilleur tour fait **132 s**, contre 15 s prévues.
- **Arène de derby** : **14 voitures sur 20** hors course.
- **Derby sur terre** : meilleur tour de 54 s, contre 36,75 s prévues.

### 2.8 L'IA n'est jamais pénalisée — Important

Les règles ne s'appliquent qu'au joueur :

| Pénalité | Qui | Code |
|---|---|---|
| Limites de piste | joueur seulement | `js/15o-rules2.js:34` |
| Contact | joueur seulement | `js/15c-rules.js:217` |
| Dépassement par le tablier | joueur seulement | `js/15c-rules.js:180` |
| Dépassement sous drapeau jaune | joueur seulement | `js/15c-rules.js:192`, `js/15z-incidents.js:208` |
| Drapeau bleu ignoré | joueur seulement (l'IA s'écarte toujours) | `js/15n-race.js:72-79` |
| Vitesse dans la voie des stands | tout le monde | `js/15c-rules.js:168` |

Sur 201 courses, l'IA a eu **0 pénalité**, alors qu'il y a eu plus de 10 000 contacts. Pour le joueur, c'est injuste : l'IA qui te percute ne risque rien.

### 2.9 Autres défauts de course

- **Relance en deux files partout**, même en Grand Prix et en monoplaces (`js/15c-rules.js:133`, message « Relance : file extérieure »). En F1 et en formules, on repart en file indienne. **Mineur.**
- **DRS en train** : tout le monde roule à moins d'une seconde du suivant (2.3), donc tout le monde a le DRS sur chaque ligne droite, et l'avantage s'annule. **Mineur.**
- **Drapeau jaune dès le 1er tour en Grand Prix** (capture sur petit téléphone, 1 min après le départ). Avec un départ arrêté et 20 voitures collées, c'est fréquent. **Moyen.**
- **Dépassements** : le classement du joueur change **13 à 25 fois par minute** sur Super-ovale et Tri-ovale. Le HUD clignote sans arrêt et la radio annonce des changements sans intérêt. **Moyen.**
- Les changements de leader à la ligne restent raisonnables : 3 à 12 par course.

---

## 3. Conduite et physique

### 3.1 Les adversaires perdent du poids d'une course à l'autre — Grave

J'ai mesuré la masse des voitures au départ de plusieurs courses à la suite, dans la même partie, sans recharger la page :

| Course (dans l'ordre) | Ta voiture | Voitures IA |
|---|---|---|
| 1. Stock-car | 1 500 kg | 1 500 kg |
| 2. Stock-car | 1 500 kg | 1 500 kg |
| 3. Karting | 170 kg | 170 kg |
| 4. **Stock-car** | 1 500 kg | **700 kg** |
| 5. Camions | 2 200 kg | **1 400 kg** |
| 6. Grand Prix | 950 kg | **850 kg** |
| 7. Grand Prix | 950 kg | **700 kg** |

**Pourquoi :**
- La discipline ajoute son écart de masse **à la masse actuelle** de la voiture : `car.mass = max(minMass, car.mass + k.mass)` (`js/05c-bodies.js:24`, même chose dans `js/15n-race.js:39`).
- Ta masse est remise à zéro à chaque course (`js/15-game.js:683`), mais pas celle des IA. Leur masse baisse donc de course en course, jusqu'au minimum de la carrosserie.

**Effet :**
- Les chocs utilisent la masse (`js/05-car.js:395`, `js/15-game.js:391`). Après quelques courses, tu pèses **deux fois plus** qu'un stock-car adverse : tu le pousses, il rebondit, et tu prends moins de dégâts.
- Ça dépend de l'ordre des courses jouées dans la partie, donc **personne ne joue avec les mêmes conditions**.
- Je l'ai mesuré en course rapide. La carrière utilise le même code (`applyDiscipline`), donc les catégories plus légères que le stock-car y sont sûrement touchées aussi, mais je ne l'ai pas vérifié en carrière.

### 3.2 Le freinage ignore la pluie et la surface — Grave

`carPerf` (`js/05-car.js:192-217`) modifie l'adhérence en virage selon la pluie, la surface et l'état de la piste. Le **freinage**, lui, ne dépend que des dégâts, des réglages, du carburant et de la saleté.

| Mesure | Sec | Pluie |
|---|---|---|
| Adhérence en virage | 100 % | **75 %** |
| Freinage | 100 % | **100 %** |

Pareil sur la glace, l'herbe et la terre : tu freines aussi fort que sur le bitume sec. C'est le contraire de la réalité, où la distance de freinage est **à peu près doublée** sur route mouillée.

### 3.3 Pas de cercle d'adhérence — Important

- Le freinage et le virage puisent dans deux réserves séparées. Tu peux freiner à 100 % **et** tourner à 100 % en même temps.
- En vrai, un pneu partage son adhérence entre freinage et virage : freiner fort en plein virage fait partir la voiture.
- **Effet :** pas de « freinage dégressif » à apprendre, et on ne sort jamais de piste en freinant trop tard dans un virage.

### 3.4 Pas d'appui aérodynamique — Important

- L'adhérence est la même à 60 km/h et à 340 km/h. Le seul appui qui existe vient du réglage d'aileron (`g *= 1 + 0.018*S.df*K*vr*vr`).
- **Grand Prix** : je mesure **3,82 g** en virage et **3,9 g** au freinage, **constants** quelle que soit la vitesse. En vraie F1, on monte à 5 ou 6 g à haute vitesse et on descend vers 2 g dans les virages lents.
- **Perdre l'aileron fait perdre de l'adhérence** avec la vitesse (`js/05b-mech.js:101`), alors que l'aileron n'en donne pas tant qu'il est là. C'est incohérent.

### 3.5 Le dévers et les pentes ne font rien — Important

- Le **dévers** (l'inclinaison des virages) n'a aucun effet sur l'adhérence. Seule la **Cuvette** a un bonus (`bankBonus`, `js/05h-tracks3.js:86-93`).
- Les **pentes** ne changent pas la vitesse : l'altitude est seulement dessinée.
- Les dévers sont aussi **trop faibles** par rapport aux vrais circuits :

| Circuit du jeu | Dévers | Vrai circuit comparable |
|---|---|---|
| Super-ovale | 12° | Daytona 31°, Talladega 33° |
| Ovale moyen | 8° | Charlotte 24° |
| Ovale court | 6° | Bristol 24 à 28°, Martinsville 12° |
| Tri-ovale | 14° | Pocono 14° (correct) |
| Cuvette | 30° | seul circuit où le dévers aide |

**Effet :** sur ovale, le dévers est un décor. On ne sent pas la voiture plaquée dans le virage.

### 3.6 Des chiffres loin du réel — Moyen

Mesuré en jeu, voiture de base :

| Catégorie | Vitesse max | 0 à 100 km/h | Virage | Ce qui cloche |
|---|---|---|---|---|
| Stock-car | 268 km/h | 2,9 s | 2,39 g | un vrai Cup fait environ 3,5 s au 0 à 100 |
| Camions | 241 km/h | 3,5 s | 2,27 g | très haut pour un camion de 2,2 t |
| Rétro | 236 km/h | 3,4 s | 2,05 g | une voiture des années 60-70 tient environ 1 g |
| Grand Prix | 348 km/h | 1,9 s | 3,82 g | constant (voir 3.4) |
| Monster truck | **209 km/h** | 3,2 s | — | un vrai monster truck plafonne vers 100-110 km/h |
| Legends | 214 km/h | 3,1 s | — | un vrai Legends car plafonne vers 160 km/h |
| Derby | — | **3,7 s** | — | des épaves plus rapides qu'une sportive |
| Karting | 121 km/h | 4,2 s | — | correct |

### 3.7 L'IA conduit dans un couloir, sans trajectoire — Important

- La cible latérale de l'IA vaut `baseLat + wob × sin(0,35 t + phase)` : un **couloir fixe** avec une ondulation de 0,5 à 1,3 m. Il n'y a **pas de corde**, pas de sortie large, et pas de ligne de course.
- **Freinage anticipé identique pour toutes les catégories** : l'IA prévoit ses freinages à **12 m/s²** (`js/10-ai.js:26`, `ABRAKE = 12`), en regardant 260 m devant. Une Grand Prix freine pourtant à 38 m/s² : l'IA freine bien trop tôt avec les voitures rapides.
- **Effet :** courses en train (2.3), dépassements surtout au hasard des contacts, et sorties de piste sur les circuits sinueux (2.6).

### 3.8 Autres points de conduite

- **Rattrapage caché** en course rapide, +2,5 % (voir 2.4). **Moyen.**
- **Usure des pneus affichée de façon ambiguë** : le HUD dit « PNEUS 6 % M ». On ne sait pas si c'est l'usure ou ce qui reste. Voir 7.2. **Moyen.**

---

## 4. Carrière et argent

### 4.1 L'argent coule à flots, et très inégalement selon la catégorie — Important

J'ai simulé des carrières sans aucun achat :

| Carrière | Argent gagné | Remarque |
|---|---|---|
| Stock-car, très bon pilote | **974 762 €** en 5 saisons | 232 000 fans |
| Stock-car, pilote moyen | 100 650 € | **12e chaque saison, jamais promu** |
| Stock-car, faible pilote | 41 740 € | — |
| Grand Prix, pilote moyen | 214 280 € | — |
| Karting, pilote moyen | **18 420 €** | — |
| Drift, pilote moyen | **303 879 €** en 3 saisons | voir plus bas |

- **Entre catégories, l'écart est énorme** : un pilote moyen gagne 16 fois plus en drift qu'en karting.
- Un pilote moyen gagne 100 000 € en stock-car **sans jamais monter de division**. L'argent ne sert à rien s'il n'y a rien à acheter pour progresser.
- **Drift** : chaque épreuve ne met que **2 voitures** en piste (ta place : « 1/2 » aux 24 épreuves). Pourtant, le classement montre 4 IA à **1 000 points** chacune, qui n'ont jamais couru.

### 4.2 Recharger la page pendant une course de carrière — Important

- Si tu recharges (ou fermes l'onglet) pendant une course de carrière, la manche n'est pas comptée : la course est à refaire (manche toujours à 0). **Tu peux donc refaire une course ratée.**
- Par contre, l'argent dépensé aux stands **reste dépensé** : 2 500 € → 2 000 € dans mon test. `spend` sauvegarde tout de suite (`js/15-game.js:577`, `js/15zj-strategie.js:271`).
- C'est à la fois une triche possible et une injustice : tu repaies tes arrêts.

### 4.3 Commentaires et règles qui ne collent plus — Mineur

- `js/01-config.js:63-64` parle de « saisons de 6 manches », de « 4 divisions » et d'« une seule piste physique ». Ce n'est plus vrai : il y a 3 divisions et des dizaines de circuits.
- Les contrats `[10, 8, 6, 5]` sont écrits pour 4 divisions alors qu'il n'y en a que 3.

---

## 5. Les modes

### 5.1 Écran partagé — Grave

Les joueurs 2 à 4 (`js/15f-duo.js:38`, `car.ai = null`) :

- **n'ont aucun moyen de s'arrêter aux stands** : pas de touche, pas de bouton, pas d'arrêt automatique ;
- n'ont pas d'aide au pilotage ;
- n'ont pas de calibrage de la manette, et leur zone morte est fixée à 0,12.

Dans une course longue :

| Longueur | Tours | Relais nécessaires |
|---|---|---|
| 4 | 27 | 2 |
| 6 | 134 | 6 |

En mode Simulation, le joueur 2 tombe donc **forcément en panne sèche**.

### 5.2 École et tutoriel — Moyen

- **Textes clavier sur téléphone** : le tutoriel dit « Accélère : ↑ / Z / W, gâchette droite ou pédale GAZ » (`js/15g-ui.js:65`), même sur un écran tactile sans clavier.
- **« limiteur (E) »** est affiché sur téléphone et à la manette (`js/15-game.js:496`, `js/15e-modes.js:17`, `js/14-sound.js:133`).

### 5.3 Replay — Moyen

- **25 minutes au maximum**, puis plus rien n'est enregistré (`js/09b-replay.js:65`, `js/09b-replay.js:72`). L'arrivée d'une course longue **n'est pas dans le replay**.
- **400 événements au maximum.**

### 5.4 Entrée relance la course — Important

- En course rapide, la touche **Entrée** relance la course en cours **tout de suite, sans confirmation** (`js/15-game.js:1111`, `js/08-input.js:49`).
- Seule la carrière est protégée (`js/15-game.js:1110`).
- La barre d'aide en bas de l'écran l'annonce (« Entrée rejouer »), mais un appui par erreur, par exemple en voulant valider un message, efface ta course.

---

## 6. L'éditeur de circuits

J'ai dessiné **24 circuits au hasard** :

- **16 circuits fermés, 8 refusés.**
- Les refus viennent surtout de la règle « ligne des stands de 150 m » : des circuits avec **136 m et 138 m** de ligne droite sont refusés sans aide pour corriger. Les autres refus : circuit qui se croise, ou croisement trop près des stands (il faut 130 m de chaque côté). **Moyen.**

**L'estimation du temps au tour est fausse** — Moyen :

| Catégorie | Estimé | Mesuré | Écart |
|---|---|---|---|
| GT | 55 s | 45,3 s | **18 % plus rapide** |
| GT | 54 s | 42,3 s | **22 % plus rapide** |
| Stock-car | 39 s | 36,9 s | 5 % plus rapide |
| Stock-car | 34 s | 31,4 s | 8 % plus rapide |
| Karting (grand circuit) | 49 s | **90,8 s** | **1,85 fois plus lent** |

La durée de course annoncée dans l'éditeur est donc fausse aussi.

**Autres défauts de l'éditeur :**
- **Codes de partage** : 200 sur 200 font l'aller-retour sans erreur. Mais **4 codes abîmés sur 2 000** sont acceptés, parce que la somme de contrôle est faible : un code mal copié peut charger un autre circuit sans prévenir. **Mineur.**
- **Pas d'avertissement sur les virages pièges** : sur un circuit dessiné, l'IA est sortie **23 fois en 1 à 2 tours**, et l'éditeur n'a rien signalé. **Moyen.**

---

## 7. L'interface

### 7.1 Téléphone

- **Onglets de la course rapide hors de l'écran** en anglais. **Important.**
  - Téléphone à l'horizontale (844 × 390) : « Story » et « Championship » finissent à 863-907 px, donc hors écran.
  - Petit téléphone (640 × 360) : « Weekly challenges » finit à 708-739 px et « Daily challenge » à 650 px.
- **Texte coupé** : « Medium oval · Stock car · 7 min » est coupé sur petit écran. **Mineur.**
- **HUD trop chargé sur petit téléphone en course** (capture à 640 × 360) : **Moyen.**
  - Les blocs couvrent une grande partie de l'écran.
  - « PÉNALITÉ : STANDS AVANT LE TOUR 5 » chevauche la ligne météo.
  - Le message « Relance : file extérieure, P16 » passe par-dessus le classement.
  - Le volant touche presque le classement.
- **Cibles tactiles trop petites** : les choix du menu pause font **34 px de haut**, sous les 44 px recommandés. **Moyen.**
- **Zoom à deux doigts bloqué.** **Mineur.**
- **Portrait** : en course, un écran « Tourne ton téléphone » met la partie en pause (`css/style.css:940`). C'est voulu et clair. Mais le tutoriel peut se lancer en portrait et se retrouve aussitôt caché. **Mineur.**

### 7.2 PC et HUD

- **« PNEUS 6 % M »** : on ne sait pas si 6 % est l'usure ou ce qui reste. **Moyen.**
- **Vue cockpit** (capture GT) : il n'y a ni volant, ni tableau de bord, ni mains. On voit un gros bloc noir flottant à gauche (le rétroviseur extérieur ?) et un montant de pare-brise très épais. **Moyen.**
- **Barre d'aide clavier** toujours affichée en bas, avec « Entrée rejouer » (voir 5.4). **Mineur.**

### 7.3 Accessibilité — Moyen

- **55 éléments `div role="button"` dans `index.html` et 168 créés en JS**, contre **2 vrais `<button>`**. Les lecteurs d'écran et le clavier les gèrent moins bien que de vrais boutons.
- **22 valeurs différentes de `z-index`**, de 1 à 9999 : les superpositions sont difficiles à prévoir (voir le chevauchement du HUD en 7.1).

### 7.4 Application installée (PWA) — Mineur

- Le manifeste est **en français seulement** (`"lang": "fr"`) : en anglais, le nom et la description de l'application installée restent en français.
- L'orientation « paysage » du manifeste est cohérente, puisque la course se joue à l'horizontale.

---

## 8. La sauvegarde — Important

- **Une seule clé** (`ovalia.save.v3`), **réécrite en entier** à chaque sauvegarde, **sans aucune copie de secours**.
- **Sauvegarde abîmée** (JSON illisible) :
  - le jeu affiche « Sauvegarde indisponible », ce qui est faux : le stockage marche ;
  - la première écriture **efface** l'ancienne sauvegarde (9 178 → 2 126 octets) ;
  - tu perds tout, sans moyen de récupérer.
- **Ancienne version (v1 ou v2)** : elle est **effacée au démarrage sans aucun message** (`js/12-save.js:206`). Seul l'import d'un fichier dit « ancienne version » (`js/12-save.js:253`).
- **Course de carrière interrompue** : voir 4.2.

---

## 9. Les traductions — Moyen

- **60 clés en double** dans `js/00b-lang-en.js`, dont **6 avec deux traductions différentes**. La dernière gagne sans prévenir. Les clés concernées : « Abandon », « REJOUER », « Contre-la-montre », « {n} ans », « Départ », « Finale · points ×1,5… ».
- **Restés en français en mode anglais** :
  - les titres de musique (`js/14b-audio2.js:196-201`) : « Néon FM « Nuit à 300 » » s'affiche en anglais (`js/15u-ui3.js:121`) ;
  - « Parc des épaves » (`js/03b-pits.js:25`) ;
  - « béton » (`js/04g-barriers.js:19`).
- **En français**, la gomme « **Medium** » reste en anglais (`js/04b-phys.js:17`), à côté de « Tendres », « Dures » et « Pluie ». **Mineur.**
- Bon point : **0 clé `T()` manquante.**

---

## 10. Graphismes et animations

### 10.1 Le niveau le plus bas n'est plus léger — Moyen

Mesure sur le Super-ovale avec 30 voitures :

| Niveau | Appels de dessin | Triangles |
|---|---|---|
| 1 (le plus bas) | 132 | **139 000** (77 000 à l'audit 4) |
| 4 | 136 | 317 000 |

- Le niveau le plus bas dessine **80 % de triangles en plus** qu'à l'audit 4.
- Le nombre d'appels de dessin ne baisse presque pas entre les niveaux (132 contre 136). Or c'est ce qui coûte le plus sur un téléphone.
- Sur les captures, le niveau « ultra bas » et le niveau « haut » se ressemblent beaucoup.

### 10.2 Autres points

- **Le niveau Auto ne remonte jamais** : il baisse quand le jeu rame (`js/15m-perf.js:13`), mais ne remonte pas quand ça va mieux. **Moyen.**
- **Le rétroviseur redessine toute la scène**, ombres comprises (`Mirror.render`, `js/09b-replay.js`). Il peut presque doubler le coût du rendu. Je n'ai pas pu le mesurer : c'est une lecture du code. **Moyen.**
- **Le départ lancé dure environ 70 s** avant le drapeau vert. C'est long pour une course de 5 min. **Moyen.**
- **Style très simple** (formes à facettes) : c'est un choix, mais le cockpit est vide (voir 7.2).

---

## 11. Le son — Moyen

- Les autres voitures n'ont **pas chacune leur moteur** : il n'y a qu'un grondement général (`rumble`, `js/14-sound.js:25`, `js/14-sound.js:38-56`).
- Pas d'effet Doppler quand une voiture te dépasse.
- Un peloton de 30 voitures sonne comme une seule.

---

## 12. Le code

### 12.1 Un empilement de surcouches — Important

- **85 fonctions de `Game` sont remplacées 178 fois**, sur le modèle `const ap = G.x; G.x = function…`.
- Les plus enveloppées :

| Fonction | Nombre d'enveloppes |
|---|---|
| `startRace` | 18 fichiers |
| `update` | 15 |
| `drawResults` | 7 |
| `updateHud` | 6 |
| `resultsBack` | 5 |
| `Track.configure` | 5 |
| `P.draftK` | 5 |

- **Effet :**
  - le comportement dépend de l'ordre de chargement des 79 fichiers ;
  - un bug est très difficile à suivre ;
  - le défaut de masse (3.1) est typique : une valeur modifiée à plusieurs endroits (`js/05c-bodies.js:24`, `js/15n-race.js:39`, `js/15-game.js:683`) et remise à zéro pour le joueur seulement.

### 12.2 Autres défauts du code

- **79 `Math.random`** qui ne passent pas par le générateur de la course : une course **ne peut pas être rejouée à l'identique** avec la même graine, ce qui empêche de reproduire un bug. **Moyen.**
- **118 variables locales jamais utilisées**, dont 23 dans `05i-tracks4.js`, 8 dans `15-game.js` et 7 dans `05g-cats2.js` et `14b-audio2.js`. **Mineur.**
- **19 blocs `catch` vides**, qui cachent les erreurs. **Moyen.**
- **Code mort** : `if (0)` en `js/15b-meta-ui.js:96`. **Mineur.**
- **119 `addEventListener` pour 1 seul `removeEventListener`.** Ce n'est pas grave tant que les éléments sont permanents, mais c'est fragile. **Mineur.**
- **115 affectations `innerHTML`.** Je n'ai pas vérifié une par une si un texte venu d'un code partagé, comme un nom de circuit, peut y passer sans échappement. **À vérifier.**
- **CSS : 34 `!important`.** **Mineur.**
- **Chargement : 79 scripts, 1,72 Mo de JavaScript non minifié.** Le premier chargement peut être lent sur un téléphone en 4G. **Moyen.**
- **Version du service worker changée à la main** (`sw.js:5`, `ovalia-v30`). Un oubli, et les joueurs gardent l'ancienne version. **Moyen.**

---

## 13. Ce qui manque

Ce sont des choses absentes, pas des bugs :

- une **ligne de course** pour l'IA (corde, sortie large) ;
- un **cercle d'adhérence**, l'**appui aérodynamique** et l'**effet du dévers et des pentes** ;
- des **pénalités pour l'IA** ;
- les **arrêts aux stands en écran partagé** ;
- une **limite de temps** après l'arrivée du vainqueur ;
- une **confirmation** avant de relancer une course ;
- une **copie de secours** de la sauvegarde ;
- un **moteur par voiture** dans le son ;
- un **tutoriel adapté au tactile** ;
- un **cockpit** avec volant et tableau de bord ;
- un **départ en file indienne** pour les monoplaces.

---

## 14. Ce qui marche bien

- **0 erreur JavaScript** sur 201 courses, 6 carrières et 4 explorations au hasard de l'interface (PC, téléphone, petit écran ; français et anglais).
- **0 valeur cassée (NaN)** en course.
- **Pas de fuite de mémoire** après 18 courses enchaînées : 26 à 36 textures, 101 à 179 géométries, mémoire entre 50 et 120 Mo.
- **Hors ligne** : la liste des fichiers du service worker est complète.
- **Codes de partage** : 200 sur 200 font l'aller-retour.
- **Carrières de 5 saisons** jouées sans erreur.
- **Changements de leader** raisonnables : 3 à 12 par course.
- **Traductions** : aucune clé manquante dans le code.

---

## 15. Ce que je n'ai pas pu vérifier

- **De vrais appareils** : iPhone avec Safari, Android, vraies manettes, vraie carte graphique. Toutes mes mesures sont faites avec un rendu logiciel.
- **Le son** à l'écoute (je n'ai que le code).
- **La sensation de conduite d'un humain** : mes pilotes sont l'IA du jeu.
- **Le coût réel du rétroviseur** : la mesure a échoué.
- **Les sessions de plus d'une heure.**
- **Un lecteur d'écran.**

---

## 16. Comment j'ai testé

Le vrai jeu tournait dans Chromium sans affichage (Playwright, rendu logiciel), accéléré à 30 images par seconde simulées. Pour les mesures, la voiture du joueur était pilotée par l'IA du jeu.

| Essai | Ce que j'ai fait |
|---|---|
| Balayage | 201 courses, toutes catégories × tous leurs circuits, règles complètes : contacts, sorties, demi-tours, arrêts, abandons, écarts, durée |
| Neutralisations | 11 courses suivies seconde par seconde : temps sous jaune, changements de leader à la ligne |
| Physique | vitesse max, 0 à 100 km/h, freinage et virage, au sec et sous la pluie, pour chaque catégorie ; masse joueur contre IA sur 7 courses enchaînées |
| Carrières | 6 carrières simulées sur 3 à 5 saisons, sans achat |
| Sauvegarde | sauvegarde abîmée, ancienne version, rechargement en pleine course de carrière |
| Éditeur | 24 circuits dessinés au hasard, roulés ; 2 000 codes de partage abîmés |
| Écran partagé | courses longues à 2 joueurs |
| Mémoire | 18 courses enchaînées, appels de dessin et triangles par niveau graphique |
| Interface | 4 explorations au hasard (« singe ») en français et en anglais, sur PC, téléphone, petit téléphone et portrait ; captures d'écran en course |
| Code | ESLint, recherche des surcouches, des doublons de traduction et des textes non traduits |

Aucune ligne du jeu n'a été modifiée.
