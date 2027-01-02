# Les voitures : plusieurs modèles par catégorie

Avant, toute la grille d'une catégorie avait la même carrosserie. Dans les séries où plusieurs constructeurs s'affrontent en vrai, chaque écurie engage maintenant un modèle. Code : `js/05s-modeles.js`. Banc : `node tools/harness/modeles.js`.

Chaque voiture a un point fort et un point faible, et certaines sont secrètes : voir [FICHE-VOITURES.md](FICHE-VOITURES.md).

## Les modèles

Constructeurs et noms inventés, partagés entre les catégories : Morvane, Valdoro, Rheinau, Redstone, Kitano, Halcyon, Ironwood.

| Catégorie | Modèle | Ce qui le distingue | Moteur |
|---|---|---|---|
| GT | Morvane Tempête (d'origine) | long capot | V8 à l'avant |
| GT | Valdoro Vespro | berlinette basse, lames sur le moteur | V10 au milieu |
| GT | Rheinau Habicht | toit rond, phares ronds, hanches larges | six cylindres à plat à l'arrière |
| GT | Redstone Bison | haute et carrée, grosse calandre | gros V8 à l'avant |
| Hypercars | Morvane Zénith (d'origine) | dérive dorsale, grand aileron | V12 |
| Hypercars | Valdoro Ombra | pas d'aileron, deux petites dérives | V6 turbo |
| Hypercars | Kitano Raijin | ailes carrées, prise d'air de toit, aileron en pont | V8 turbo |
| Drift | Kitano Sora (d'origine) | coupé à malle | six cylindres turbo |
| Drift | Kitano Hachi | petit coupé à hayon, phares escamotables | quatre cylindres |
| Drift | Rheinau Kombi | un break de famille | V8 |
| Rallycross | Morvane Cigale (d'origine) | compacte haute | turbo |
| Rallycross | Valdoro Puce | toute petite, toute ronde | turbo |
| Rallycross | Kitano Yama | berline à malle, prise d'air de capot | turbo |
| Stock-car | Redstone Grizzly (d'origine) | haute et carrée | V8 |
| Stock-car | Halcyon Breaker | nez plongeant, toit fuyant | V8 |
| Stock-car | Ironwood Rapid | grande calandre droite, vraie malle | V8 |
| Camions | Redstone Hauler (d'origine) | tout en angles | V8 |
| Camions | Ironwood Timber | double cabine moderne | V8 |
| Camions | Halcyon Drover | vieux pick-up rond, ailes séparées | V8 |
| Anciennes | Redstone Sultan (d'origine) | coupé rond | V8 |
| Anciennes | Halcyon Condor | nez en pointe, aileron géant | V8 |
| Anciennes | Ironwood Baron | longue berline carrée, phares superposés | V8 |
| Late models | Redstone Flint (d'origine) | caisse en coin | V8 |
| Late models | Ironwood Splinter | nez au sol, poupe très haute | V8 |
| Derby | Redstone Grizzly 78 (d'origine) | berline cabossée | V8 |
| Derby | Ironwood Familiale | long break cabossé | V8 |
| Camions monstres | Redstone Goliath (d'origine) | pick-up | V8 |
| Camions monstres | Ironwood Mammouth | fourgon | V8 |
| Voitures de tourisme | Morvane Bourrasque | berline à malle, grand aileron | quatre cylindres turbo |
| Voitures de tourisme | Valdoro Lesto | compacte à hayon, aileron au bout du toit | quatre cylindres turbo, plus aigu |
| Voitures de tourisme | Kitano Hayai | nez bas, toit fuyant, bandeau de feux | quatre cylindres turbo, plus grave |
| Poids lourds | Rheinau Kolossal | cabine avancée, haute et carrée | six cylindres diesel |
| Poids lourds | Redstone Convoy | long nez, chromes, deux grandes cheminées | six cylindres diesel |
| Poids lourds | Morvane Cyclope | cabine ronde, pare-brise géant | six cylindres diesel |

Les séries à voiture unique (Formule Espoirs, Formule régionale, Formule électrique, karting…) gardent une seule voiture, comme en vrai. Dans les séries américaines, tous les modèles d'une catégorie ont le même V8, donc le même son : c'est ainsi en vrai.

Stock-cars et camions sont dessinés un peu plus longs, puis raccourcis à leur taille réelle (`FIT_Z`, `js/15zu-ovales.js`) : `lamp` et `brake` se donnent à la taille finale.

## Règles

- **Un modèle ne change ni la vitesse, ni la tenue de route, ni la taille pour les chocs.** Il change la carrosserie, l'emplacement du moteur (fumée, feu), les feux et le son. Les vraies séries font pareil avec l'équivalence des performances. Ce sont les écuries (`js/13j-concepts.js`) qui rendent une voiture meilleure en ligne droite ou en virage. Les records, les fantômes et la course en ligne restent donc comparables.
- **Les deux voitures d'une écurie ont le même modèle**, toujours le même d'une course à l'autre (`Modeles.ofTeam`).
- **Le joueur conduit la voiture de l'écurie qui l'emploie**, en carrière comme en course rapide pour une écurie. Sans écurie, ou pilote-patron, il choisit la sienne : flèches sous la voiture en course rapide, ou onglet Voiture du garage. Le pilote-patron impose son choix à son écurie.
- « Voitures identiques » (options avancées) : toute la grille a le modèle du joueur.
- En ligne, chacun voit le modèle choisi par les autres.
- Le choix est gardé dans `meta.mdl`, une valeur par silhouette ; une valeur inconnue revient à la voiture d'origine.

## Ajouter un modèle

1. Une ligne dans `MODELES` : nom, description, puis si besoin moteur (`eng`), phares (`lamp`), feux stop (`brake`), cheminées (`stack`) et place de la vue Capot (`hood` : hauteur, avant), en mètres depuis le centre.
2. Un dessin dans `DRAW` (par exemple `gt4`). Les roues restent où elles sont sur la voiture d'origine.
3. Un moteur du même nom dans `js/14c-moteurs.js` si le son change.
4. La traduction de la description dans `js/00c-lang-en-2027.js`.
5. Le banc, puis `tools/audit/silhouettes.js` et `tools/audit/numeros.js` si la silhouette d'origine a changé.

## La stock-car (finitions, lot 2)

`js/05t-stockcar.js` dessine les trois modèles : une carrosserie creuse, décrite par quelques courbes (`SPEC`), au lieu d'un bloc plein.

- Portières, capot, malle et joints ; passages de roues garnis ; phares doubles et feux dans leur logement ; lame avant sur ses tirants ; essuie-glaces.
- Les roues tiennent dans la caisse (avant : 5 cm dehors). La limite des deux couleurs suit la carrosserie et passe par la face avant.
- Dès le détail 3 (Très haut), les vitres sont transparentes : arceau, baquet, harnais, planche de bord, volant, pilote. En dessous, vitres teintées.
- Triangles par voiture : 1 440 (Bas), 2 400 (Moyen), 6 800 (Haut), 14 400 (Très haut), 21 000 (Hyper Max).
- `CarLOD.park`, le temps d'une construction : voiture au garage, sans pilote (toutes les catégories) ; `off` : numéro de la roue démontée (stock-car).
- Pour voir une voiture de près sans lancer de course : l'accueil et la page « Course » de la carrière la montrent toujours au moins au détail 3.

## Les monoplaces (finitions, lot 5)

`js/05u-monoplaces.js` dessine le Grand Prix (`f1`), la Formule Espoirs (`fs`), la Formule régionale (`fr`), les monoplaces d'ovale (`indy`), la Formule électrique (`fe`) et les super-modifieds (`smod`).

- Coque, capot moteur, pontons et fond plat sont des surfaces décrites section par section (`SPEC`) : pour changer une forme, on change une ligne de nombres.
- Le cockpit est un vrai trou, avec son bourrelet, son baquet, son volant et son pilote (bras, gants, harnais). Entrées d'air creuses, ouïes, diffuseur, suspensions, écopes de frein.
- Ailerons profilés à plusieurs éléments, dérives découpées. Le volet mobile du Grand Prix (`FLAP`) est lu par `drsFlap` (`js/05f-gp.js`) : le déplacer se fait à un seul endroit.
- Roues : jante creuse, disque derrière les rayons. `WHEEL_LOG` porte `own` (la roue dessine déjà son disque : `15zh-details.js` n'en ajoute pas) et `gx` (place du disque, pour la lueur au freinage).
- Le ponton s'arrête dans l'épaisseur de la coque (`xin`), sinon il traverse le cockpit.
- Super-modified : moteur V8 à l'air décalé à droite, cage, aileron géant.
- Tailles, essieux, place du casque et performances n'ont pas changé.
- Triangles par voiture (Bas, Moyen, Haut, Très haut, Hyper Max), Grand Prix : 1 950, 3 800, 7 400, 16 100, 27 800 ; super-modified : 1 100, 2 600, 5 800, 13 600, 20 700. Les autres sont entre les deux.
- Budget (`rendu.js --budget`, 30 Grand Prix en piste) : tenu en Moyen et Haut ; en Très haut et Hyper, 13 % à 50 % au-dessus (Très haut l'était déjà avant). La vraie grille compte 20 voitures.

## Les époques du Grand Prix

Une carrosserie par époque ([EPOQUES.md](EPOQUES.md)), dans `js/05u-epoques.js`. `gp22` garde sa forme dans `SPEC.f1` (`js/05u-monoplaces.js`). Tout le plateau a la même : le modèle d'une monoplace de Grand Prix (`car.mdl`) est le rang de l'époque dans `EPOQUES_F1`. Ce rang ne sert qu'à l'affichage, il n'est jamais enregistré.

| Époque | Longueur × largeur | Ce qui la fait reconnaître |
| --- | --- | --- |
| `gp60` | 4,07 × 1,75 m | cigare sans aileron, pneus étroits, moteur et longs échappements à nu, ressorts dehors |
| `gp70` | 4,39 × 2,15 m | pontons larges à jupes, énormes pneus arrière, petit aileron arrière sur un mât |
| `gp80` | 4,47 × 2,15 m | très basse, capot effilé, turbos dans les pontons, aileron arrière large à ailettes |
| `gp00` | 4,55 × 1,81 m | nez haut, pneus rainurés, déflecteurs, cheminées, aileron arrière à trois lames |
| `gp10` | 4,98 × 1,87 m | nez à marche, aileron avant très large, aileron arrière étroit et haut |
| `gp18` | 5,53 × 2,06 m | large et longue, halo, gros déflecteurs, longue dérive |
| `gp22` | 5,54 × 1,99 m | grandes roues à arceaux, aileron arrière arrondi, tunnels |
| `gp26` | 5,12 × 1,91 m | plus courte, fond plat, aileron avant simple dont le volet bouge |

- Une forme se décrit par des nombres (coque, capot, pontons, fond, ailerons, roues) ; `extra` ajoute les pièces propres à l'époque (moteur à nu, trompettes, cheminées).
- Volets mobiles : `flaps` dans la forme. Arrière seul pour `gp10`, `gp18` et `gp22`, avant et arrière pour `gp26`. Tous s'ouvrent avec `car.drs` (`drsFlap`, `js/05f-gp.js`).
- Vue cockpit : volant rond et compteurs à aiguilles jusqu'à `gp80`, premier volant à écran pour `gp00`, volant moderne ensuite ; halo à partir de `gp18`.
- Contrôle : `carrosserie.js --only=f1` (aucune pièce détachée, neuve ou cabossée) et `chevauchements.js --skip=B,C --kinds=f1` passent les huit époques.

## Les époques du stock-car, de l'endurance et du rallycross

Seize voitures dans `js/05xa-epoques-fermees.js` (`ERA_BODIES`), deux par époque. Leur numéro de modèle (`car.mdl`) suit ceux des voitures d'aujourd'hui : à partir de 3. Il n'est jamais enregistré ; la sauvegarde garde seulement « première ou deuxième voiture ». Les écuries se partagent les deux.

| Époque | Voitures | Ce qui les fait reconnaître |
| --- | --- | --- |
| `sk70` | Halcyon Faucon, Redstone Sultan 500 | nez pointu et aileron géant ; coupé fuyant, pare-chocs chromés |
| `sk87` | Ironwood Regent, Halcyon Zéphyr | trois boîtes à angles droits ; première coque arrondie |
| `sk03` | Redstone Comète, Ironwood Vaillant | un galet ; coque lisse, phares en autocollants, béquet plat |
| `en70` | Rheinau Zwölf, Valdoro Dodici | toute ronde, poupe relevée et ronds blancs ; barquette sans toit, douze trompettes |
| `en88` | Rheinau Komet, Kitano Shinden | longue queue, roues arrière cachées ; coin bas, aileron à trois étages |
| `en14` | Morvane Éclair, Rheinau Volta | nez détaché entre deux ailes séparées, grande dérive |
| `rx86` | Morvane Fureur, Rheinau Sturm | ailerons devant et derrière, phares longue portée ; pelle géante |
| `rxe` | Kitano Raiden, Morvane Luciole | un seul volume, face pleine, jantes carénées, bandeaux de lumière |

- `Modeles.eras(kind)` donne les numéros de l'époque en cours, `Modeles.get(kind, i)` la fiche, `Modeles.snd(kind, i)` le moteur. Tout passe par là : grille, garage, course rapide.
- Une forme se règle comme celles d'aujourd'hui (`StockCar.shell`, `js/05t-stockcar.js`). La longueur, pare-chocs compris, doit rester à 8 % de la fiche (`js/05y-epoques.js`).
- Vue cockpit : volant nu et aiguilles pour `sk70`, `en70`, `en88` et `rx86` (`volant`).
- Contrôle : `carrosserie.js`, `chevauchements.js --skip=B,C --kinds=` et `tools/audit/numeros.js --only=` avec `stock`, `hyper` ou `rx` passent aussi les voitures d'époque.

## Le kart (finitions, lot 5)

`js/05t-kart.js` dessine le kart et son pilote, pièce par pièce. Les roues et la taille n'ont pas changé.

- Carénages en coque : nez et prises d'air, plaque frontale galbée, pontons, pare-chocs arrière. Numéros sur les côtés, la plaque et l'arrière (`DECAL_AT.kart`, `js/05c-bodies.js`).
- Mécanique : tubes du châssis, direction, freins, essieu, chaîne, moteur, boîte à air, pot, radiateur, réservoir, pédales.
- Pilote aux bonnes proportions, mains sur le volant, casque à visière. Au garage (`CarLOD.park`), le casque est posé dans le baquet.
- Caméra de course plus proche et plus basse (`js/09-camera.js`). En vue cockpit, le plan proche est à 0,6 m pour cacher le volant de la carrosserie : celui de l'habitacle est dessiné à part.
- Triangles par kart : 1 420 (Bas), 3 900 (Moyen), 8 600 (Haut), 13 800 (Très haut), 21 100 (Hyper Max).
- Au garage de l'accueil, le kart est posé sur un chariot (`trolley`, 15zl-accueil.js) : les mécaniciens travaillent à hauteur de main.

## GT, tourisme et camions (finitions, lot 3)

La coque de la stock-car est devenue commune : `StockCar.shell(réglages, …)` (`js/05t-stockcar.js`, réglages expliqués au-dessus de la fonction). Les dix modèles sont dans `js/05u-fermees.js`.

- Un modèle : quelques courbes et trois dessins, `front` (nez), `rear` (poupe), `trim` (capot, flancs). Phares, grilles et ouïes sont posés sur la tôle avec `skin` et en suivent la courbe.
- Propre à ces voitures : capot creusé entre les ailes (`cen`, `hx`), cabine resserrée vers l'arrière (`xbR`, `xrR`, `yrR`), lunette bombée ou en partie pleine (`arch`, `bg`), vitres de portières (`win`), nez arrondi (`bow`), aileron en col de cygne, extracteur.
- Triangles : environ 1 500 (Bas), 3 700 (Moyen), 6 100 à 7 300 (Haut), 16 000 (Très haut), 26 000 (Hyper Max). Course de 30 GT en détail Haut, rendu logiciel : environ 8 % de temps d'image en plus.
- Toit des GT à 1,20 m (avant 1,04 m, trop bas pour un pilote casqué) : le seuil de `tools/audit/silhouettes.js` a suivi.
- `brake` (feux stop) accepte plusieurs feux par côté et des feux ronds : `[x, y, z, largeur, hauteur, [x de chaque feu], rond]`.

## Hypercars, prototype, anciennes et drift (finitions, lot 5)

Les dix modèles sont dans `js/05w-endurance.js`, sur la même coque creuse (`StockCar.shell`). Les outils de dessin viennent de `js/05u-fermees.js` (`Fermees.T` : `skin`, `mouth`, `splitter`, `diffuser`…). Les anciens blocs pleins ont été retirés.

- Hypercars et prototype : nez bas entre deux ailes hautes, cabine en goutte, dérive dorsale, ouïes au-dessus des roues, vrai extracteur. Longueur : 4,93 à 5,12 m.
- Anciennes : chromes, pare-chocs, logos sur les ailes hors des roues, sangles et attaches de capot.
- Drift : élargisseurs d'ailes rivetés, échangeur dans la prise d'air, arceau. La Hachi garde ses phares escamotables.
- `brake` accepte une huitième valeur : l'inclinaison du feu, pour suivre un arrière penché.
- Capot moteur très étroit (`xbR` sous 0,33) : les rangées du pont arrière gardent toutes le même nombre de points, sinon la maille se déchire.
- Suspension (`js/15zzyb-chassis.js`) : une voiture dont le passage de roue est fermé par une paroi n'a pas de bras dessinés. Ils traversaient l'aile et ressortaient sur le capot.

## Vue cockpit et essuie-glaces (finitions, lot 3)

`js/15zb-vehicules.js`.

- Carrosserie creuse (`car.cabin`) : on voit les vrais montants, l'arceau et le toit ; seuls le volant, les bras et la planche de bord sont dessinés par-dessus.
- Planche de bord : profil arrondi, casquette des compteurs, aérateurs, interrupteurs à voyant, coupe-circuit, plaque au nom de la voiture.
- Mains gantées fermées sur la jante et bras à coude (`HAND`, `limb`), pour toutes les catégories ; avant, des boîtes.
- `Wipers` : sous la pluie, les bras balaient le pare-brise du joueur et des trois voitures les plus proches (moins de 22 m), à partir du détail Haut. Ils se couchent quand la pluie s'arrête. Les gouttes sur l'écran ne sont dessinées qu'en vue extérieure ou capot, pas dans l'habitacle.

## Les voitures de terre à châssis tubulaire (finitions, lot 5)

La sprint car, la midget et la modified sont dessinées par `js/05v-terre.js` (`Terre.build`). `buildBody`, `contentBody` et `cats2Body` lui passent la main dès leur première ligne quand `Terre.has(kind)` est vrai : il n'y a plus d'ancienne version de ces trois voitures ailleurs.

- **Ce qu'on voit** : arceau et châssis en tubes, poste de pilotage creux avec baquet, harnais, volant et compteurs, moteur à cornets, échappements, suspensions, pneus à pavés, jantes à anneau, grillage devant le pilote. Rien ne traverse les roues.
- **Outils** (`Terre.kit`) : `tube`, `pod` (coque arrondie), `paint` (deux couleurs, avec une hauteur entre 0 et 1), `shock`, `wing`, `driver`, `wheel`.
- **Numéros** : `DECAL_AT` (`05c`). Ceux de l'aileron du haut demandent un aileron presque plat, sinon ils sont coupés.
- **Flammes d'échappement** : `Terre.EXH` donne la sortie, lue par `15zf-extras.js`.
- **Pas de phares** sur ces trois voitures : elles courent sous les projecteurs.
- **Triangles** (détail Bas à Hyper Max) : sprint 1 630 à 25 892, midget 1 438 à 19 700, modified 1 544 à 21 290. La stock-car va de 1 476 à 21 336.

À relancer après un changement : `carrosserie.js --only=sprint,midget,mod`, `chevauchements.js --skip=B,C --kinds=mod` et `tools/audit/numeros.js`.

La tondeuse est dans le même fichier (`mower`) : capot étroit, plateau de coupe, garde-boue roulés, siège bas, pilote à califourchon. Moteur deux cylindres apparent, pare-chocs, pilote articulé (jambes, bottes, gants).

Ajouts du 27 décembre 2026, visibles dès le niveau 2 : pilote de `Terre.kit` à combinaison deux tons, harnais et vrai casque ; cache-culbuteurs, fils de bougie, persiennes, disques de frein, nervures et vérins d'aileron. La super modified (`05u-monoplaces.js`) reçoit les mêmes pièces.

## Le détail des monoplaces et du kart (27 décembre 2026)

- **Outil** : `K.skin` (`05u-monoplaces.js`) pose un joint (`seam`), une vis (`dot`) ou une ouïe exactement sur une nappe déjà dessinée. Les détails communs aux monoplaces, époques comprises, sont dans le bloc « détails » de `build`, à partir du niveau 2.
- **Reconnaître la catégorie de derrière** : Grand Prix, joues arrondies avec deux bandes de feux ; Formule Espoirs, aileron de requin et joues en carbone ; Formule régionale, aileron bas ; ovale, carénages peints derrière les roues arrière ; électrique, roues arrière carénées et barre de feu.
- **Jantes** : `rim`, `hub`, `hub2` dans `SPEC` (couronne ajourée, disque plein, branches par deux). Le choix du joueur passe avant.
- **Kart** : ailettes du cylindre, colliers, supports, maillons de chaîne, casque et combinaison plus fins dès le niveau 2.
- **Triangles** : monoplaces 7 000 à 8 200 au niveau 2, 16 000 à 18 500 au niveau 3 ; kart 10 000 et 16 000. Mesuré avec 22 voitures en Hyper : Grand Prix 980 000, kart 967 000 (limite 1 200 000).
- **Banc réparé** : `chevauchements.js` rejouait la voiture d'aujourd'hui à la place de chaque époque, parce que `startRace` relit l'époque dans la dernière course rapide. `--kinds=gp26` contrôle une seule époque.

## Les poids lourds

`js/05va-lourds.js` (`Lourds.build`) dessine les trois tracteurs, à partir des outils de `Terre.kit`.

- **Ce qu'on voit** : cabine creuse à coins arrondis, tableau de bord, arceau, pilote, essuie-glaces, calandre à barres, sellette, réservoirs, flexibles, roues jumelées à écrous, cheminées à pare-chaleur, feux de gabarit.
- **Numéros** : un modèle peut avoir sa propre place avec `decal` dans `MODELES`, sinon c'est `DECAL_AT`.
- **Triangles** : environ 12 500 au niveau 2, 23 000 au niveau 3. La grille est de 16 camions : 450 000 triangles en Très haut, 930 000 en Hyper, dans les limites. À 30 camions, la limite serait dépassée.
- **Piège** : le plancher et l'arceau suivent l'arrondi de la cabine (`rc`), sinon ils percent les coins.
- **À relancer** : `carrosserie.js --only=heavy,heavy1,heavy2`, puis `chevauchements.js --skip=B,C --kinds=heavy --mdl=0` (1, 2).

Pour juger une forme d'un coup d'œil : `node tools/audit/planche.js --cars=heavy,mower --views=av,ar,cote --lv=2`.

## Rallycross, late models, legends, derby et camions monstres (finitions, lot 5)

Les dix modèles sont dans `js/05x-terre-fermees.js`, ajoutés à `Fermees.ALL` : même coque creuse que la stock-car, mêmes outils de détail que les GT (`Fermees.T`).

- **Rallycross** : ailes carrées, sabot, bavettes, prise d'air de toit, double aileron sur mâts.
- **Late models** : caisse en coin, becquet sur jambes de force, phares en autocollant. Au-dessus des roues avant, l'aile doit rester à 0,765 m au moins, sinon le pneu la traverse.
- **Legends** : ailes rondes, calandre en écu, phares sur pied.
- **Derby** : réglage `bare` (ni vitres, ni essuie-glaces, ni rétroviseurs), barreaux de pare-brise, chaînes de capot. `crush` froisse la tôle.
- **Camions monstres** : réglage `rolling: false`. La coque est dessinée à hauteur de pick-up, puis `rig` (`after`) la monte de 1,30 m et dessine le châssis en tubes, les ponts, les bras, les amortisseurs et les pneus. Un compresseur trop haut bouche la vue cockpit.
- **Triangles** (Très haut) : tondeuse 10 800, late 13 900, derby 14 100, rallycross 15 000 à 18 100, legends 15 200, camions monstres 17 200 à 18 100.
- Phares et feux stop : `LAMPS` (`06b-night.js`), `BRAKE_POS` (`05-car.js`), `lamp` et `brake` (`05s-modeles.js`), à recaler si le dessin bouge.

## Vue de derrière, livrées et jantes

En course, le joueur voit surtout l'arrière des voitures.

- Le bas du bouclier remonte derrière les roues (`up`) et ses coins sont échancrés (`rc`) : les pneus arrière se voient. `rc: 0` pour les voitures à pare-chocs droit (pick-up, legends, derby).
- L'extracteur (`diffuser`) tient entre les pneus arrière.
- Chaque écurie adverse a son motif et ses jantes (`teamLook`, `js/05d-livery.js`), les mêmes pour ses deux voitures. Une livrée choisie par le joueur passe avant.
- Lettrage des pneus selon la catégorie (`LETTERS`, `js/05n-finition.js`) : jaune en stock-car, pick-up et late, bleu en tourisme, flancs blancs en legends, rien en derby.

Options de `StockCar.shell` ajoutées : `spy` (sans toit), `xc` (colonnes du capot creusé), `fan` (1 : jante carénée, 2 : jante en tôle), `hd` (sans poignée d'origine), `up`, `rc`.

## Voir toutes les voitures d'un coup

`node tools/audit/planche.js --cars=hyper,gt:1 --views=av,ar,dos,loin --lv=3 --out=/tmp/planche.jpg` : une image, une ligne par voiture. `--lv` est le niveau de détail (1 : Moyen, 2 : Haut, 3 : Très haut).

## Détail selon le réglage

`CarLOD.of(car)` : en Moyen (réglage Auto du téléphone) et en Haut, la voiture du joueur est au détail 3 ; en Moyen, les autres sont au détail 2 de près et 1 de loin. Avant, tout le plateau était au détail 1 en Moyen : des formes nues, sans joints ni vraies jantes.

## Voitures lointaines

Aux niveaux Moyen et plus, une voiture loin de la caméra est dessinée avec une carrosserie allégée (`FarBody`, `js/15zzp-ombres.js`) :
la même silhouette, construite à un niveau de détail plus bas.

- Distance : 22 m en Moyen, 50 m en Haut, 40 m en Très haut et Hyper, 70 m en Hyper Max. Avec un téléobjectif, c'est plus loin ; sur téléphone, un peu moins.
- Les voitures de même livrée partagent la forme. Elle est préparée derrière l'écran de chargement.
- Les roues tournent et les salissures suivent. Le joueur, une voiture personnalisée et une voiture abîmée gardent leur vraie carrosserie.
- Mesure : 30 GT sur `road` en Hyper, 1 418 000 triangles avant, 1 186 000 après (budget 1 200 000) :
  `node tools/harness/rendu.js --levels=6 --discs=gt:road --cars=30 --budget --noshots`.
